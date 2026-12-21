package com.relay.social;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

/** Keystore-encrypted session shared by the WebView client and the native call services. */
final class SessionStore {
    private static final String KEY = "relay_session_v1";
    private static final Object LOCK = new Object();
    private static String baseUrl, apiKey;

    private SessionStore() {}

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("relay_secure", Context.MODE_PRIVATE); }
    static SharedPreferences settings(Context c) { return c.getSharedPreferences("relay_settings", Context.MODE_PRIVATE); }

    private static SecretKey key() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if (store.containsAlias(KEY)) return (SecretKey) store.getKey(KEY, null);
        KeyGenerator gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        gen.init(new KeyGenParameterSpec.Builder(KEY, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build());
        return gen.generateKey();
    }

    static boolean save(Context c, String value) {
        if (value == null || value.length() > 30000) return false;
        synchronized (LOCK) {
            try {
                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                cipher.init(Cipher.ENCRYPT_MODE, key());
                byte[] iv = cipher.getIV(), ct = cipher.doFinal(value.getBytes(StandardCharsets.UTF_8));
                String packed = Base64.encodeToString(iv, Base64.NO_WRAP) + "." + Base64.encodeToString(ct, Base64.NO_WRAP);
                return prefs(c).edit().putString("session", packed).commit();
            } catch (Exception e) { return false; }
        }
    }

    static String load(Context c) {
        synchronized (LOCK) {
            String packed = prefs(c).getString("session", null);
            if (packed == null) return "";
            try {
                String[] parts = packed.split("\\.", 2);
                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, Base64.decode(parts[0], Base64.NO_WRAP)));
                return new String(cipher.doFinal(Base64.decode(parts[1], Base64.NO_WRAP)), StandardCharsets.UTF_8);
            } catch (Exception e) { return ""; }
        }
    }

    static void clear(Context c) { synchronized (LOCK) { prefs(c).edit().remove("session").commit(); } }

    static JSONObject session(Context c) {
        try { String s = load(c); return s.isEmpty() ? null : new JSONObject(s); } catch (Exception e) { return null; }
    }

    static String userId(Context c) {
        JSONObject s = session(c);
        return s == null ? null : s.optJSONObject("user") == null ? null : s.optJSONObject("user").optString("id", null);
    }

    /** Reads the public Supabase URL and publishable key from the packaged config.js. */
    private static void config(Context c) throws Exception {
        if (baseUrl != null) return;
        try (InputStream in = c.getAssets().open("config.js")) {
            String js = new String(readAll(in), StandardCharsets.UTF_8);
            Matcher u = Pattern.compile("\"url\"\\s*:\\s*\"(https://[^\"]+)\"").matcher(js);
            Matcher k = Pattern.compile("\"publishableKey\"\\s*:\\s*\"([^\"]+)\"").matcher(js);
            if (!u.find() || !k.find()) throw new IllegalStateException("Relay config missing");
            baseUrl = u.group(1).replaceAll("/$", "");
            apiKey = k.group(1);
        }
    }

    private static byte[] readAll(InputStream in) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        return out.toByteArray();
    }

    static final class Response { final int code; final String body; Response(int c, String b) { code = c; body = b; } }

    private static Response raw(String method, String path, String token, String body) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(baseUrl + path).openConnection();
        h.setConnectTimeout(10000);
        h.setReadTimeout(15000);
        h.setRequestMethod(method);
        h.setRequestProperty("apikey", apiKey);
        if (token != null) h.setRequestProperty("Authorization", "Bearer " + token);
        if (body != null) {
            h.setDoOutput(true);
            h.setRequestProperty("Content-Type", "application/json");
            try (OutputStream o = h.getOutputStream()) { o.write(body.getBytes(StandardCharsets.UTF_8)); }
        }
        int code = h.getResponseCode();
        InputStream in = code >= 400 ? h.getErrorStream() : h.getInputStream();
        String text = in == null ? "" : new String(readAll(in), StandardCharsets.UTF_8);
        h.disconnect();
        return new Response(code, text);
    }

    private static boolean invalidRefresh(Response r) {
        if (r.code != 400 && r.code != 401 && r.code != 403) return false;
        try {
            JSONObject j = new JSONObject(r.body);
            String code = j.optString("error_code", j.optString("error"));
            return code.matches("refresh_token_not_found|refresh_token_already_used|session_not_found|session_expired|invalid_grant|user_banned|user_not_found")
                    || j.optString("msg").toLowerCase(java.util.Locale.ROOT).contains("invalid refresh token");
        } catch (Exception e) { return false; }
    }

    /** Serialize refreshes by the exact access token used by the caller.
     * The background service and WebView must never reuse an already rotated refresh token. */
    static String refreshExpected(Context c, String expected) throws Exception {
        config(c);
        synchronized (LOCK) {
            JSONObject s = session(c);
            if (s == null || s.optString("refresh_token").isEmpty()) return "invalid";
            if (!s.optString("access_token").equals(expected)) return "ok";
            Response r = raw("POST", "/auth/v1/token?grant_type=refresh_token", null,
                    new JSONObject().put("refresh_token", s.getString("refresh_token")).toString());
            if (invalidRefresh(r)) return "invalid";
            if (r.code >= 300) return "retry";
            JSONObject n = new JSONObject(r.body);
            if (n.optString("access_token").isEmpty() || n.optString("refresh_token").isEmpty()
                    || n.optJSONObject("user") == null || s.optJSONObject("user") == null
                    || !n.optJSONObject("user").optString("id").equals(s.optJSONObject("user").optString("id"))) return "retry";
            if (!n.has("expires_at")) n.put("expires_at", System.currentTimeMillis() / 1000 + n.optLong("expires_in", 3600));
            return save(c, n.toString()) ? "ok" : "retry";
        }
    }

    /** Valid access token; refresh only if near expiry. */
    static String token(Context c, boolean force) throws Exception {
        config(c);
        synchronized (LOCK) {
            JSONObject s = session(c);
            if (s == null || s.optString("access_token").isEmpty()) return null;
            if (!force && s.optLong("expires_at", 0)*1000 > System.currentTimeMillis() + 60000) return s.getString("access_token");
            String status = refreshExpected(c, s.getString("access_token"));
            if ("invalid".equals(status)) return null;
            if (!"ok".equals(status)) throw new IllegalStateException("refresh unavailable");
            JSONObject latest = session(c); return latest == null ? null : latest.optString("access_token", null);
        }
    }

    /** Authenticated REST call. Returns null when signed out. */
    static Response api(Context c, String method, String path, String body) throws Exception {
        String t = token(c, false);
        if (t == null) return null;
        Response r = raw(method, path, t, body);
        if (r.code == 401) {
            if (!"ok".equals(refreshExpected(c,t))) return null;
            JSONObject latest = session(c); t = latest == null ? null : latest.optString("access_token",null);
            if (t == null) return null;
            r = raw(method, path, t, body);
        }
        return r;
    }
}
