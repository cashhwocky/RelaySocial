package com.relay.next.data

import android.content.Context
import android.util.Base64
import com.relay.next.crypto.RelayCrypto
import org.json.JSONArray
import org.json.JSONObject
import java.security.KeyPair
import java.util.UUID

/** This phone's encryption device and the trust-on-first-use key pins, same rules as the web app. */
class TextKeys(context: Context, private val api: Api) {
    private val prefs = context.getSharedPreferences("relay-text-keys", Context.MODE_PRIVATE)
    private var registeredFor: String? = null

    class Device(val id: String, val userId: String, val publicHex: String, val pair: KeyPair?)
    class Directory(val device: Device, val active: List<Device>, val senders: Map<String, Device>, val missing: List<String>)

    suspend fun device(): Device {
        val owner = api.uid
        if (owner.isEmpty()) throw ApiError("Sign in to Relay")
        val key = "device:$owner"
        val saved = prefs.getString(key, null)
        val d = if (saved != null) {
            val j = JSONObject(saved)
            val pub = j.getString("pub")
            Device(j.getString("id"), owner, pub, KeyPair(RelayCrypto.publicFromRaw(hex(pub)), RelayCrypto.privateFromPkcs8(Base64.decode(j.getString("pk8"), Base64.NO_WRAP))))
        } else {
            val pair = RelayCrypto.generate()
            val dev = Device(UUID.randomUUID().toString(), owner, hex(RelayCrypto.rawPublic(pair.public)), pair)
            prefs.edit().putString(key, JSONObject().put("id", dev.id).put("pub", dev.publicHex)
                .put("pk8", Base64.encodeToString(pair.private.encoded, Base64.NO_WRAP)).toString()).commit()
            dev
        }
        if (registeredFor != owner) {
            try {
                api.rpc("register_text_device", JSONObject().put("p_id", d.id).put("p_public_key", d.publicHex).put("p_label", "Android (new app)"))
            } catch (e: ApiError) {
                if (e.message?.contains("Device limit", ignoreCase = true) == true) throw ApiError("DEVICE_LIMIT", 409)
                throw e
            }
            registeredFor = owner
        }
        return d
    }

    suspend fun directory(cid: String): Directory {
        val owner = api.uid
        val me = device()
        val rows = api.get("conversation_members", mapOf("select" to "user_id,status", "conversation_id" to "eq.$cid", "status" to "eq.accepted", "limit" to "9"))
        val ids = (0 until rows.length()).map { rows.getJSONObject(it).getString("user_id") }.distinct()
        if (owner !in ids) throw ApiError("Conversation unavailable")
        val all = api.get("relay_text_devices", mapOf("select" to "id,user_id,public_key,revoked_at", "user_id" to "in.(" + ids.joinToString(",") + ")", "limit" to "250"))
        val devices = (0 until all.length()).map { all.getJSONObject(it) }
        val active = devices.filter { it.isNull("revoked_at") }.map { Device(it.getString("id"), it.getString("user_id"), it.getString("public_key"), null) }
        if (active.none { it.id == me.id && it.publicHex == me.publicHex }) throw ApiError("This encryption device has been removed. Sign out and back in.")
        val known = HashMap<String, String>()
        for (user in ids) {
            val pinKey = "pins:$owner:$user"
            val previous = prefs.getString(pinKey, null)?.let { JSONObject(it) }
            val current = active.filter { it.userId == user }.associate { it.id to it.publicHex }
            if (previous != null && previous.length() > 0) {
                for (id in previous.keys()) {
                    val pub = current[id]
                    if (pub != null && pub != previous.getString(id)) throw ApiError("A known encryption key changed unexpectedly. Sending is blocked.")
                }
                previous.keys().forEach { known[it] = previous.getString(it) }
            }
            val merged = JSONObject(previous?.toString() ?: "{}")
            current.forEach { (k, v) -> merged.put(k, v); known[k] = v }
            prefs.edit().putString(pinKey, merged.toString()).apply()
        }
        val senders = devices.map { Device(it.getString("id"), it.getString("user_id"), it.getString("public_key"), null) }
            .filter { known[it.id] == it.publicHex }.associateBy { it.id }
        val missing = ids.filter { u -> active.none { it.userId == u } }
        return Directory(me, active, senders, missing)
    }

    /** Decrypts one message row. Returns null if this phone has no key for it. */
    fun open(m: JSONObject, dir: Directory): String? {
        val payload = m.optJSONObject("e2ee") ?: return null
        val boxes = payload.optJSONArray("boxes") ?: return null
        var box: JSONObject? = null
        for (i in 0 until boxes.length()) if (boxes.getJSONObject(i).optString("d") == dir.device.id) box = boxes.getJSONObject(i)
        box ?: return null
        val senderDev = m.optString("e2ee_sender")
        val sender = dir.senders[senderDev] ?: return null
        if (sender.userId != m.optString("sender_id")) return null
        return try {
            val aad = RelayCrypto.fields(m.getString("id"), m.getString("conversation_id"), m.getString("sender_id"), senderDev, dir.device.id)
            String(RelayCrypto.open(dir.device.pair, RelayCrypto.publicFromRaw(hex(sender.publicHex)), RelayCrypto.INFO,
                hex(box.getString("enc")), Base64.decode(box.getString("ct"), Base64.NO_WRAP), aad), Charsets.UTF_8)
        } catch (_: Exception) { null }
    }

    fun seal(id: String, cid: String, text: String, dir: Directory): JSONObject {
        val me = dir.device
        val pt = text.toByteArray(Charsets.UTF_8)
        val boxes = JSONArray()
        for (r in dir.active.take(32)) {
            val aad = RelayCrypto.fields(id, cid, me.userId, me.id, r.id)
            val b = RelayCrypto.seal(RelayCrypto.publicFromRaw(hex(r.publicHex)), me.pair, RelayCrypto.INFO, pt, aad)
            boxes.put(JSONObject().put("d", r.id).put("enc", hex(b.enc)).put("ct", Base64.encodeToString(b.ct, Base64.NO_WRAP)))
        }
        return JSONObject().put("v", 1).put("boxes", boxes)
    }

    companion object {
        fun hex(b: ByteArray): String = b.joinToString("") { "%02x".format(it) }
        fun hex(s: String): ByteArray = ByteArray(s.length / 2) { s.substring(it * 2, it * 2 + 2).toInt(16).toByte() }
    }
}
