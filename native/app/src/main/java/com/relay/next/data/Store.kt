package com.relay.next.data

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.util.UUID

data class Profile(val id: String, val username: String, val displayName: String, val avatar: JSONObject?) {
    val name: String get() = displayName.ifBlank { username }
}

data class Message(
    val id: String, val conversationId: String, val senderId: String, val kind: String,
    val body: String, val createdAt: Instant, val mediaPath: String?, val flick: Boolean, val locked: Boolean,
    val pending: Boolean = false,
)

data class ChatRow(
    val id: String, val kind: String, val title: String, val otherId: String?,
    val status: String, val statusKind: StatusKind, val at: Instant?, val sparkDays: Int, val sparkEnding: Boolean,
)

enum class StatusKind { NewFlick, NewChat, Received, Sent, Opened, None }

fun JSONObject.str(k: String): String = if (isNull(k)) "" else optString(k)
fun parseTime(s: String): Instant = try { Instant.parse(s) } catch (_: Exception) { try { java.time.OffsetDateTime.parse(s).toInstant() } catch (_: Exception) { Instant.EPOCH } }
fun JSONArray.objects(): List<JSONObject> = (0 until length()).map { getJSONObject(it) }

class Store(context: Context) {
    val api = Api(context)
    private val keys = TextKeys(context, api)

    var signedIn by mutableStateOf(api.session != null)
    var me by mutableStateOf<Profile?>(null)
    var chats by mutableStateOf<List<ChatRow>>(emptyList())
    var homeError by mutableStateOf<String?>(null)
    var homeLoaded by mutableStateOf(false)
    var stories by mutableStateOf<List<Pair<Profile, Int>>>(emptyList())
    val profiles = mutableStateMapOf<String, Profile>()
    val messages = mutableStateMapOf<String, List<Message>>()
    private val directories = HashMap<String, Pair<Long, TextKeys.Directory>>()
    private var myReads = HashMap<String, Instant>()

    val uid get() = api.uid

    fun profile(id: String?): Profile? = id?.let { profiles[it] }

    private fun toProfile(j: JSONObject) = Profile(j.getString("id"), j.str("username"), j.str("display_name"), j.optJSONObject("avatar"))

    suspend fun login(u: String, p: String) { api.login(u, p); signedIn = true }
    suspend fun register(u: String, p: String, d: String, age: Boolean) { api.register(u, p, d, age); login(u, p) }
    fun logout() { api.logout(); signedIn = false; me = null; chats = emptyList(); messages.clear(); profiles.clear(); directories.clear(); homeLoaded = false }

    suspend fun loadHome() = coroutineScope {
        val owner = uid
        try {
            val meQ = async { api.get("profiles", mapOf("select" to "*", "id" to "eq.$owner", "limit" to "1")) }
            val profQ = async { api.get("profiles", mapOf("select" to "id,username,display_name,avatar", "limit" to "400")) }
            val convQ = async { api.get("conversations", mapOf("select" to "*", "order" to "created_at.desc", "limit" to "200")) }
            val memQ = async { api.get("conversation_members", mapOf("select" to "*", "limit" to "1000")) }
            val ownQ = async { api.get("conversation_members", mapOf("select" to "*", "user_id" to "eq.$owner", "limit" to "1000")) }
            val sparkQ = async { try { JSONArray(api.rpc("my_sparks")) } catch (_: Exception) { JSONArray() } }
            val postsQ = async { try { api.get("posts", mapOf("select" to "id,author_id,kind,created_at", "kind" to "eq.moment", "order" to "created_at.desc", "limit" to "80")) } catch (_: Exception) { JSONArray() } }
            val meRow = meQ.await().objects().firstOrNull() ?: throw ApiError("Could not load your profile.")
            me = toProfile(meRow)
            profQ.await().objects().forEach { val p = toProfile(it); profiles[p.id] = p }
            profiles[owner] = me!!
            val convs = convQ.await().objects()
            val members = memQ.await().objects().filter { it.str("user_id") != owner } + ownQ.await().objects()
            val mine = members.filter { it.str("user_id") == owner && it.str("status") == "accepted" }
            val allowed = convs.filter { c -> mine.any { it.str("conversation_id") == c.str("id") } }
            myReads = HashMap(mine.associate { it.str("conversation_id") to parseTime(it.str("last_read_at")) })
            val sparks = sparkQ.await().objects().associateBy { it.str("conversation_id") }
            val ids = allowed.map { it.str("id") }
            val recent = if (ids.isEmpty()) emptyList() else api.get("messages", mapOf(
                "select" to "id,conversation_id,sender_id,kind,created_at,flick", "conversation_id" to "in.(" + ids.joinToString(",") + ")",
                "order" to "created_at.desc", "limit" to "200")).objects()
            val latest = HashMap<String, JSONObject>()
            recent.forEach { m -> latest.putIfAbsent(m.str("conversation_id"), m) }
            chats = allowed.map { c ->
                val cid = c.str("id")
                val others = members.filter { it.str("conversation_id") == cid && it.str("user_id") != owner && it.str("status") == "accepted" }
                val other = if (c.str("kind") == "direct") others.firstOrNull()?.str("user_id") else null
                val title = c.str("name").ifBlank {
                    if (other != null) profile(other)?.name ?: "Friend" else others.mapNotNull { profile(it.str("user_id"))?.name }.take(3).joinToString(", ").ifBlank { "Group" }
                }
                val m = latest[cid]
                val at = m?.let { parseTime(it.str("created_at")) }
                val fromMe = m?.str("sender_id") == owner
                val read = myReads[cid] ?: Instant.EPOCH
                val flick = m?.optBoolean("flick") == true
                val (status, kind) = when {
                    m == null -> "Say hi 👋" to StatusKind.None
                    !fromMe && at!! > read -> (if (flick) "New Flick" else "New chat") to (if (flick) StatusKind.NewFlick else StatusKind.NewChat)
                    fromMe -> "Sent" to StatusKind.Sent
                    else -> "Received" to StatusKind.Received
                }
                val sp = sparks[cid]
                ChatRow(cid, c.str("kind"), title, other, status, kind, at, sp?.optInt("days") ?: 0, sp?.optBoolean("ends_soon") == true)
            }.sortedWith(compareByDescending<ChatRow> { it.statusKind == StatusKind.NewFlick || it.statusKind == StatusKind.NewChat }.thenByDescending { it.at ?: Instant.EPOCH })
            val cutoff = Instant.now().minusSeconds(24 * 3600)
            stories = postsQ.await().objects().filter { parseTime(it.str("created_at")) > cutoff }
                .groupBy { it.str("author_id") }.mapNotNull { (author, list) -> profile(author)?.let { it to list.size } }
            homeError = null
            homeLoaded = true
        } catch (e: ApiError) {
            if (e.status == 401) logout() else homeError = e.message
        }
    }

    private suspend fun directory(cid: String, force: Boolean = false): TextKeys.Directory {
        val cached = directories[cid]
        if (!force && cached != null && System.currentTimeMillis() - cached.first < 60000) return cached.second
        val d = keys.directory(cid)
        directories[cid] = System.currentTimeMillis() to d
        return d
    }

    suspend fun loadChat(cid: String) {
        val rows = api.get("messages", mapOf("select" to "*", "conversation_id" to "eq.$cid", "order" to "created_at.desc", "limit" to "150")).objects()
        var dir: TextKeys.Directory? = null
        if (rows.any { it.optJSONObject("e2ee") != null }) {
            dir = try { directory(cid) } catch (_: Exception) { null }
            if (dir != null && rows.any { m -> m.optJSONObject("e2ee") != null && !dir!!.senders.containsKey(m.str("e2ee_sender")) })
                dir = try { directory(cid, force = true) } catch (_: Exception) { dir }
        }
        val list = rows.reversed().map { m ->
            val enc = m.optJSONObject("e2ee") != null
            val body = if (enc) dir?.let { keys.open(m, it) } else m.str("body")
            Message(m.str("id"), cid, m.str("sender_id"), m.str("kind"),
                body ?: "🔒 Sent before you set up this phone", parseTime(m.str("created_at")),
                m.str("media_path").ifBlank { null }, m.optBoolean("flick"), enc && body == null)
        }
        val pending = messages[cid].orEmpty().filter { p -> p.pending && list.none { it.id == p.id } }
        messages[cid] = list + pending
        val newest = list.lastOrNull { it.senderId != uid }
        if (newest != null && newest.createdAt > (myReads[cid] ?: Instant.EPOCH)) {
            myReads[cid] = Instant.now()
            try { api.rpc("mark_read", JSONObject().put("p_conversation", cid)) } catch (_: Exception) {}
        }
    }

    suspend fun sendText(cid: String, text: String) {
        val body = text.trim()
        if (body.isEmpty() || body.length > 4000) return
        val id = UUID.randomUUID().toString()
        messages[cid] = messages[cid].orEmpty() + Message(id, cid, uid, "text", body, Instant.now(), null, false, false, pending = true)
        try {
            var dir = directory(cid)
            if (dir.missing.isNotEmpty()) dir = directory(cid, force = true)
            if (dir.missing.isNotEmpty()) throw ApiError("Someone in this chat needs to update Relay first.")
            val row = JSONObject().put("id", id).put("conversation_id", cid).put("sender_id", uid).put("kind", "text")
                .put("body", "Encrypted message").put("e2ee_sender", dir.device.id).put("e2ee", keys.seal(id, cid, body, dir))
                .put("mention_ids", JSONArray())
            api.insert("messages", row)
            loadChat(cid)
        } catch (e: Exception) {
            messages[cid] = messages[cid].orEmpty().filter { it.id != id }
            throw e
        }
    }
}
