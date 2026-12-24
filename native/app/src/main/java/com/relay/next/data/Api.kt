package com.relay.next.data

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

object Config {
    const val URL = "https://czvuyxdbbzradtpfhojr.supabase.co"
    const val KEY = "sb_publishable_saiAjPyZf4yrkxq2r3Z2vQ_HapEtMYT"
}

class ApiError(message: String, val status: Int = 0) : Exception(message)

data class Session(val access: String, val refresh: String, val expiresAt: Long, val userId: String)

/** Supabase REST + auth over plain HttpURLConnection. Same backend as the web app. */
class Api(context: Context) {
    private val prefs = context.getSharedPreferences("relay-session", Context.MODE_PRIVATE)
    private val refreshLock = Mutex()

    var session: Session? = load()
        private set

    val uid: String get() = session?.userId ?: ""

    private fun load(): Session? {
        val a = prefs.getString("access", null) ?: return null
        val r = prefs.getString("refresh", null) ?: return null
        val u = prefs.getString("user", null) ?: return null
        return Session(a, r, prefs.getLong("expires", 0), u)
    }

    private fun save(s: Session?) {
        session = s
        if (s == null) prefs.edit().clear().apply()
        else prefs.edit().putString("access", s.access).putString("refresh", s.refresh)
            .putLong("expires", s.expiresAt).putString("user", s.userId).apply()
    }

    private fun adopt(j: JSONObject) {
        val access = j.optString("access_token")
        val refresh = j.optString("refresh_token")
        val user = j.optJSONObject("user")?.optString("id").orEmpty()
        if (access.isEmpty() || refresh.isEmpty() || user.isEmpty()) throw ApiError("Login failed.")
        val exp = if (j.has("expires_at")) j.getLong("expires_at") else System.currentTimeMillis() / 1000 + j.optLong("expires_in", 3600)
        save(Session(access, refresh, exp, user))
    }

    private fun raw(method: String, path: String, body: String?, token: String?, prefer: String? = null): Pair<Int, String> {
        val c = URL(Config.URL + path).openConnection() as HttpURLConnection
        try {
            c.requestMethod = method
            c.connectTimeout = 15000
            c.readTimeout = 20000
            c.setRequestProperty("apikey", Config.KEY)
            if (token != null) c.setRequestProperty("Authorization", "Bearer $token")
            if (prefer != null) c.setRequestProperty("Prefer", prefer)
            if (body != null) {
                c.doOutput = true
                c.setRequestProperty("Content-Type", "application/json")
                c.outputStream.use { it.write(body.toByteArray()) }
            }
            val code = c.responseCode
            val stream = if (code >= 400) c.errorStream else c.inputStream
            val text = stream?.bufferedReader()?.use { it.readText() } ?: ""
            return code to text
        } catch (e: java.io.IOException) {
            throw ApiError("Can't connect to Relay. Check your connection.")
        } finally {
            c.disconnect()
        }
    }

    private fun errorOf(code: Int, text: String): ApiError {
        val msg = try {
            val j = JSONObject(text)
            j.optString("error_description").ifEmpty { j.optString("message") }.ifEmpty { j.optString("msg") }.ifEmpty { j.optString("error") }
        } catch (_: Exception) { "" }
        return ApiError(msg.ifEmpty { "Request failed ($code)" }, code)
    }

    suspend fun login(username: String, password: String) = withContext(Dispatchers.IO) {
        val name = username.trim().lowercase()
        if (!Regex("^[a-z0-9_.]{3,24}$").matches(name)) throw ApiError("Use your Relay username.")
        val body = JSONObject().put("email", "$name@relay-social.invalid").put("password", password).toString()
        val (code, text) = raw("POST", "/auth/v1/token?grant_type=password", body, null)
        if (code >= 300) throw errorOf(code, text)
        adopt(JSONObject(text))
    }

    suspend fun register(username: String, password: String, displayName: String, ageConfirmed: Boolean) = withContext(Dispatchers.IO) {
        val body = JSONObject().put("username", username.trim().lowercase()).put("password", password).put("display_name", displayName.trim()).put("age_confirmed", ageConfirmed).toString()
        val (code, text) = raw("POST", "/functions/v1/register", body, null)
        if (code >= 300) throw errorOf(code, text)
    }

    fun logout() = save(null)

    private suspend fun refresh(old: Session) = refreshLock.withLock {
        val cur = session ?: throw ApiError("Sign in again.", 401)
        if (cur.access != old.access) return@withLock
        val (code, text) = raw("POST", "/auth/v1/token?grant_type=refresh_token", JSONObject().put("refresh_token", cur.refresh).toString(), null)
        if (code in 400..403) { save(null); throw ApiError("Sign in again.", 401) }
        if (code >= 300) throw errorOf(code, text)
        adopt(JSONObject(text))
    }

    /** Authenticated request with one refresh-and-retry. Returns the response body. */
    suspend fun call(method: String, path: String, body: String? = null, prefer: String? = null): String = withContext(Dispatchers.IO) {
        var s = session ?: throw ApiError("Sign in again.", 401)
        if (s.expiresAt * 1000 < System.currentTimeMillis() + 30000) { refresh(s); s = session ?: throw ApiError("Sign in again.", 401) }
        var (code, text) = raw(method, path, body, s.access, prefer)
        if (code == 401) {
            refresh(s)
            val n = session ?: throw ApiError("Sign in again.", 401)
            val r = raw(method, path, body, n.access, prefer); code = r.first; text = r.second
        }
        if (code >= 300) throw errorOf(code, text)
        text
    }

    private fun query(params: Map<String, String>) = params.entries.joinToString("&") { (k, v) -> k + "=" + URLEncoder.encode(v, "UTF-8").replace("+", "%20") }

    suspend fun get(table: String, params: Map<String, String>): JSONArray {
        val t = call("GET", "/rest/v1/$table?" + query(params))
        return if (t.isBlank()) JSONArray() else JSONArray(t)
    }

    suspend fun rpc(fn: String, args: JSONObject = JSONObject()): String = call("POST", "/rest/v1/rpc/$fn", args.toString())

    /** Upload raw bytes to relay-media. */
    suspend fun upload(path: String, bytes: ByteArray, mime: String) = withContext(Dispatchers.IO) {
        var s = session ?: throw ApiError("Sign in again.", 401)
        if (s.expiresAt * 1000 < System.currentTimeMillis() + 30000) { refresh(s); s = session ?: throw ApiError("Sign in again.", 401) }
        val c = URL(Config.URL + "/storage/v1/object/relay-media/" + path).openConnection() as HttpURLConnection
        try {
            c.requestMethod = "POST"; c.doOutput = true; c.connectTimeout = 20000; c.readTimeout = 60000
            c.setRequestProperty("apikey", Config.KEY); c.setRequestProperty("Authorization", "Bearer " + s.access)
            c.setRequestProperty("Content-Type", mime); c.setRequestProperty("x-upsert", "false")
            c.setFixedLengthStreamingMode(bytes.size)
            c.outputStream.use { it.write(bytes) }
            val code = c.responseCode
            if (code >= 300) throw errorOf(code, c.errorStream?.bufferedReader()?.use { it.readText() } ?: "")
        } catch (e: java.io.IOException) { throw ApiError("Upload failed. Check your connection.") } finally { c.disconnect() }
    }

    /** Download a private media file (Flicks, photos, stories). */
    suspend fun download(path: String): ByteArray = withContext(Dispatchers.IO) {
        var s = session ?: throw ApiError("Sign in again.", 401)
        if (s.expiresAt * 1000 < System.currentTimeMillis() + 30000) { refresh(s); s = session ?: throw ApiError("Sign in again.", 401) }
        val c = URL(Config.URL + "/storage/v1/object/authenticated/relay-media/" + path.split("/").joinToString("/") { URLEncoder.encode(it, "UTF-8").replace("+", "%20") }).openConnection() as HttpURLConnection
        try {
            c.connectTimeout = 15000; c.readTimeout = 60000
            c.setRequestProperty("apikey", Config.KEY); c.setRequestProperty("Authorization", "Bearer " + s.access)
            val code = c.responseCode
            if (code >= 300) throw ApiError("Couldn't load that ($code).", code)
            c.inputStream.use { it.readBytes() }
        } catch (e: java.io.IOException) { throw ApiError("Couldn't load that. Check your connection.") } finally { c.disconnect() }
    }

    suspend fun patch(table: String, params: Map<String, String>, row: JSONObject) { call("PATCH", "/rest/v1/$table?" + query(params), row.toString(), "return=minimal") }
    suspend fun delete(table: String, params: Map<String, String>) { call("DELETE", "/rest/v1/$table?" + query(params), null, "return=minimal") }
    suspend fun upsert(table: String, row: JSONObject, conflict: String) {
        call("POST", "/rest/v1/$table?on_conflict=" + conflict, row.toString(), "resolution=merge-duplicates,return=minimal")
    }

    suspend fun insert(table: String, row: JSONObject): JSONArray {
        val t = call("POST", "/rest/v1/$table", row.toString(), "return=representation")
        return if (t.isBlank()) JSONArray() else JSONArray(t)
    }
}
