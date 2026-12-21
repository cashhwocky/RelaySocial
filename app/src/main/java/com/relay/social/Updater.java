package com.relay.social;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/** Checks GitHub Releases for a newer Relay build and installs it through the system package installer. */
final class Updater {
    static final String LATEST = "https://api.github.com/repos/cashhwocky/RelaySocial/releases/latest";
    interface Js { void run(String script); }
    private static volatile String apkUrl;
    private static volatile int latestBuild;
    private static volatile boolean busy;
    private static long lastCheck;

    static int installedBuild(Context c) {
        try {
            PackageInfo pi = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            return Build.VERSION.SDK_INT >= 28 ? (int) pi.getLongVersionCode() : legacyCode(pi);
        } catch (Exception e) { return 0; }
    }
    @SuppressWarnings("deprecation") private static int legacyCode(PackageInfo pi) { return pi.versionCode; }

    private static String get(String url) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        h.setConnectTimeout(10000); h.setReadTimeout(15000);
        h.setRequestProperty("Accept", "application/vnd.github+json");
        h.setRequestProperty("User-Agent", "RelaySocial-Android");
        try (InputStream in = h.getInputStream()) {
            ByteArrayOutputStream out = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int n;
            while ((n = in.read(b)) > 0) out.write(b, 0, n);
            return out.toString("UTF-8");
        } finally { h.disconnect(); }
    }

    /** Latest release info if it is newer than what is installed, else null. Throws on network errors. */
    static JSONObject fetchNewer(Context c) throws Exception {
        JSONObject r = new JSONObject(get(LATEST));
        Matcher m = Pattern.compile("(\\d+)$").matcher(r.optString("tag_name"));
        int build = m.find() ? Integer.parseInt(m.group(1)) : 0;
        String url = null;
        JSONArray assets = r.optJSONArray("assets");
        for (int i = 0; assets != null && i < assets.length(); i++) {
            String u = assets.getJSONObject(i).optString("browser_download_url");
            if (u.endsWith(".apk") && u.startsWith("https://github.com/cashhwocky/RelaySocial/")) { url = u; break; }
        }
        int mine = installedBuild(c);
        if (build <= mine || url == null) return null;
        apkUrl = url; latestBuild = build;
        return new JSONObject().put("build", build).put("current", mine).put("name", r.optString("name")).put("notes", r.optString("body")).put("size", assets == null ? 0 : sizeOf(assets, url));
    }
    private static long sizeOf(JSONArray a, String url) { for (int i = 0; i < a.length(); i++) { JSONObject o = a.optJSONObject(i); if (o != null && url.equals(o.optString("browser_download_url"))) return o.optLong("size"); } return 0; }

    /** manual=true always reports a result to the page; otherwise at most every 6 hours and only when an update exists. */
    static void check(Context c, boolean manual, Js js) {
        long now = System.currentTimeMillis();
        if (!manual && now - lastCheck < 20 * 60_000L) return;
        lastCheck = now;
        final Context app = c.getApplicationContext();
        new Thread(() -> {
            try {
                JSONObject info = fetchNewer(app);
                if (info != null) js.run("window.RelayUpdateAvailable&&window.RelayUpdateAvailable(" + info + ")");
                else if (manual) js.run("window.RelayUpdateNone&&window.RelayUpdateNone(" + installedBuild(app) + ")");
            } catch (Exception e) {
                if (manual) js.run("window.RelayUpdateError&&window.RelayUpdateError(" + JSONObject.quote("Couldn't check for updates. Check your connection.") + ")");
            }
        }).start();
    }

    static final int JOB_ID = 7310;
    /** Hourly background update check that runs even when call/chat listeners are off. */
    static void schedule(Context c) {
        try {
            android.app.job.JobScheduler js = c.getSystemService(android.app.job.JobScheduler.class);
            if (js == null || js.getPendingJob(JOB_ID) != null) return;
            js.schedule(new android.app.job.JobInfo.Builder(JOB_ID, new android.content.ComponentName(c, UpdateJobService.class))
                    .setRequiredNetworkType(android.app.job.JobInfo.NETWORK_TYPE_ANY)
                    .setPeriodic(60 * 60_000L).setPersisted(true).build());
        } catch (Exception ignored) {}
    }
    static final String CHANNEL = "relay_updates_v2";
    /** Background check (from the call listener): posts one notification per new build. */
    static void notifyIfNew(Context c) {
        android.content.SharedPreferences st = SessionStore.settings(c);
        long now = System.currentTimeMillis();
        if (now - st.getLong("update_bg_check", 0) < 50 * 60_000L) return;
        st.edit().putLong("update_bg_check", now).apply();
        try {
            JSONObject info = fetchNewer(c);
            if (info == null) return;
            int build = info.getInt("build");
            if (st.getInt("update_notified", 0) >= build) return;
            if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) return;
            android.app.NotificationManager nm = c.getSystemService(android.app.NotificationManager.class);
            nm.createNotificationChannel(new android.app.NotificationChannel(CHANNEL, "App updates", android.app.NotificationManager.IMPORTANCE_HIGH));
            PendingIntent open = PendingIntent.getActivity(c, 90, new Intent(c, MainActivity.class).setAction("com.relay.social.OPEN_UPDATE").putExtra("relay_open_update", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            android.app.Notification n = new android.app.Notification.Builder(c, CHANNEL)
                    .setSmallIcon(R.drawable.ic_relay_monochrome)
                    .setContentTitle("Relay update required")
                    .setContentText("Build " + build + " is ready. Tap to update.")
                    .setColor(0xFFFF6A3D).setAutoCancel(true).setContentIntent(open).build();
            nm.notify(7301, n);
            st.edit().putInt("update_notified", build).apply();
        } catch (Exception ignored) {}
    }

    static boolean canInstall(Context c) { return Build.VERSION.SDK_INT < 26 || c.getPackageManager().canRequestPackageInstalls(); }
    static volatile boolean awaitingPermission;
    static void requestPermission(Activity a) {
        awaitingPermission = true;
        try { a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.getPackageName()))); } catch (Exception ignored) {}
    }

    static void install(Activity a, Js js) {
        if (busy) return;
        final String url = apkUrl;
        if (url == null) { js.run("window.RelayUpdateError&&window.RelayUpdateError(" + JSONObject.quote("No update found. Check again.") + ")"); return; }
        if (!canInstall(a)) { js.run("window.RelayUpdatePermission&&window.RelayUpdatePermission(false)"); return; }
        busy = true;
        final Context app = a.getApplicationContext();
        new Thread(() -> {
            PackageInstaller.Session session = null;
            try {
                PackageInstaller pi = app.getPackageManager().getPackageInstaller();
                PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                params.setAppPackageName(app.getPackageName());
                int id = pi.createSession(params);
                session = pi.openSession(id);
                HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
                h.setInstanceFollowRedirects(true);
                h.setRequestProperty("User-Agent", "RelaySocial-Android");
                h.setConnectTimeout(15000); h.setReadTimeout(30000);
                long total = h.getContentLengthLong(), done = 0; int lastPct = -1;
                try (InputStream in = h.getInputStream(); OutputStream out = session.openWrite("relay.apk", 0, total > 0 ? total : -1)) {
                    byte[] b = new byte[65536]; int n;
                    while ((n = in.read(b)) > 0) {
                        out.write(b, 0, n); done += n;
                        int pct = total > 0 ? (int) (done * 100 / total) : -1;
                        if (pct != lastPct && pct % 5 == 0) { lastPct = pct; js.run("window.RelayUpdateProgress&&window.RelayUpdateProgress(" + pct + ")"); }
                    }
                    session.fsync(out);
                } finally { h.disconnect(); }
                Intent cb = new Intent(app, UpdateReceiver.class).setAction("com.relay.social.UPDATE_STATUS");
                int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                session.commit(PendingIntent.getBroadcast(app, 77, cb, flags).getIntentSender());
                session.close(); session = null;
                js.run("window.RelayUpdateProgress&&window.RelayUpdateProgress(100)");
                app.getSystemService(android.app.NotificationManager.class).cancel(7301);
            } catch (Exception e) {
                if (session != null) session.abandon();
                js.run("window.RelayUpdateError&&window.RelayUpdateError(" + JSONObject.quote("Update download failed. Try again.") + ")");
            } finally { busy = false; }
        }).start();
    }

    static String readAll(InputStream in) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream(); byte[] b = new byte[4096]; int n;
        while ((n = in.read(b)) > 0) out.write(b, 0, n);
        return new String(out.toByteArray(), StandardCharsets.UTF_8);
    }
}
