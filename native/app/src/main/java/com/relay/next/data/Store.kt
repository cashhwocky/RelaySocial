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
import java.io.File
import java.time.Instant
import java.util.UUID

data class Profile(val id: String, val username: String, val displayName: String, val avatar: JSONObject?, val bio: String = "") {
    val name: String get() = displayName.ifBlank { username }
}

data class Message(
    val id: String, val conversationId: String, val senderId: String, val kind: String,
    val body: String, val createdAt: Instant, val mediaPath: String?, val flick: Boolean, val locked: Boolean,
    val pending: Boolean = false, val openedByMe: Boolean = false,
)

enum class StatusKind { NewFlick, NewChat, Received, Delivered, Opened, None }

data class ChatRow(
    val id: String, val kind: String, val title: String, val otherId: String?,
    val status: StatusKind, val flick: Boolean, val at: Instant?, val sparkDays: Int, val sparkEnding: Boolean,
) {
    val label: String get() = when (status) {
        StatusKind.NewFlick -> "New Flick"; StatusKind.NewChat -> "New Chat"; StatusKind.Received -> "Received"
        StatusKind.Delivered -> "Delivered"; StatusKind.Opened -> "Opened"; StatusKind.None -> "Tap to chat"
    }
    val isNew get() = status == StatusKind.NewFlick || status == StatusKind.NewChat
}

data class Story(val id: String, val authorId: String, val mediaPath: String?, val mediaKind: String?, val body: String, val createdAt: Instant)

data class FriendReq(val id: String, val from: String)

fun JSONObject.str(k: String): String = if (isNull(k)) "" else optString(k)
fun parseTime(s: String): Instant = try { Instant.parse(s) } catch (_: Exception) { try { java.time.OffsetDateTime.parse(s).toInstant() } catch (_: Exception) { Instant.EPOCH } }
fun JSONArray.objects(): List<JSONObject> = (0 until length()).map { getJSONObject(it) }

class Store(private val context: Context) {
    val api = Api(context)
    private val keys = TextKeys(context, api)

    var signedIn by mutableStateOf(api.session != null)
    var me by mutableStateOf<Profile?>(null)
    var chats by mutableStateOf<List<ChatRow>>(emptyList())
    var homeError by mutableStateOf<String?>(null)
    var homeLoaded by mutableStateOf(false)
    var stories by mutableStateOf<List<Story>>(emptyList())
    var seenStories by mutableStateOf<Set<String>>(emptySet())
    var friends by mutableStateOf<List<String>>(emptyList())
    var requests by mutableStateOf<List<FriendReq>>(emptyList())
    var outgoing by mutableStateOf<Set<String>>(emptySet())
    val profiles = mutableStateMapOf<String, Profile>()
    val messages = mutableStateMapOf<String, List<Message>>()
    val typing = mutableStateMapOf<String, Set<String>>()
    val othersRead = mutableStateMapOf<String, Instant>()
    val reactions = mutableStateMapOf<String, Map<String, String>>() // messageId -> (userId -> emoji)
    private val directories = HashMap<String, Pair<Long, TextKeys.Directory>>()
    private var myReads = HashMap<String, Instant>()
    private val opened = HashSet<String>()

    val uid get() = api.uid

    fun profile(id: String?): Profile? = id?.let { profiles[it] }

    private fun toProfile(j: JSONObject) = Profile(j.getString("id"), j.str("username"), j.str("display_name"), j.optJSONObject("avatar"), j.str("bio"))

    suspend fun login(u: String, p: String) { api.login(u, p); signedIn = true }
    suspend fun register(u: String, p: String, d: String, age: Boolean) { api.register(u, p, d, age); login(u, p) }
    fun logout() { api.logout(); signedIn = false; me = null; chats = emptyList(); messages.clear(); profiles.clear(); directories.clear(); homeLoaded = false }

    fun storiesByAuthor(): List<Pair<Profile, List<Story>>> =
        stories.groupBy { it.authorId }.mapNotNull { (a, l) -> profile(a)?.let { it to l.sortedBy { s -> s.createdAt } } }
            .sortedBy { (p, l) -> if (p.id == uid) 0 else if (l.all { it.id in seenStories }) 2 else 1 }

    suspend fun loadHome() = coroutineScope {
        val owner = uid
        try {
            val meQ = async { api.get("profiles", mapOf("select" to "*", "id" to "eq.$owner", "limit" to "1")) }
            val profQ = async { api.get("profiles", mapOf("select" to "id,username,display_name,avatar,bio", "limit" to "400")) }
            val convQ = async { api.get("conversations", mapOf("select" to "*", "order" to "created_at.desc", "limit" to "200")) }
            val memQ = async { api.get("conversation_members", mapOf("select" to "*", "limit" to "1000")) }
            val ownQ = async { api.get("conversation_members", mapOf("select" to "*", "user_id" to "eq.$owner", "limit" to "1000")) }
            val friendQ = async { api.get("friendships", mapOf("select" to "*", "order" to "created_at.desc", "limit" to "300")) }
            val sparkQ = async { try { JSONArray(api.rpc("my_sparks")) } catch (_: Exception) { JSONArray() } }
            val postsQ = async { try { api.get("posts", mapOf("select" to "id,author_id,kind,body,media_path,media_kind,created_at", "kind" to "eq.moment", "order" to "created_at.desc", "limit" to "80")) } catch (_: Exception) { JSONArray() } }
            val viewQ = async { try { api.get("post_views", mapOf("select" to "post_id", "viewer" to "eq.$owner", "limit" to "500")) } catch (_: Exception) { JSONArray() } }
            val meRow = meQ.await().objects().firstOrNull() ?: throw ApiError("Could not load your profile.")
            val meP = toProfile(meRow)
            me = meP
            profQ.await().objects().forEach { val p = toProfile(it); profiles[p.id] = p }
            profiles[owner] = meP
            val fr = friendQ.await().objects()
            friends = fr.filter { it.str("status") == "accepted" }.map { if (it.str("requester") == owner) it.str("recipient") else it.str("requester") }.distinct()
            requests = fr.filter { it.str("status") == "pending" && it.str("recipient") == owner }.map { FriendReq(it.str("id"), it.str("requester")) }
            outgoing = fr.filter { it.str("status") == "pending" && it.str("requester") == owner }.map { it.str("recipient") }.toSet()
            val convs = convQ.await().objects()
            val members = memQ.await().objects().filter { it.str("user_id") != owner } + ownQ.await().objects()
            val mine = members.filter { it.str("user_id") == owner && it.str("status") == "accepted" }
            val allowed = convs.filter { c -> mine.any { it.str("conversation_id") == c.str("id") } }
            myReads = HashMap(mine.associate { it.str("conversation_id") to parseTime(it.str("last_read_at")) })
            for (c in allowed) {
                val cid = c.str("id")
                val reads = members.filter { it.str("conversation_id") == cid && it.str("user_id") != owner && it.str("status") == "accepted" }.map { parseTime(it.str("last_read_at")) }
                othersRead[cid] = reads.maxOrNull() ?: Instant.EPOCH
            }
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
                val at = m?.let { parseTime(it.str("created_at")) } ?: Instant.EPOCH
                val fromMe = m?.str("sender_id") == owner
                val flick = m?.optBoolean("flick") == true
                val status = when {
                    m == null -> StatusKind.None
                    fromMe -> if ((othersRead[cid] ?: Instant.EPOCH) >= at) StatusKind.Opened else StatusKind.Delivered
                    at > (myReads[cid] ?: Instant.EPOCH) -> if (flick) StatusKind.NewFlick else StatusKind.NewChat
                    else -> StatusKind.Received
                }
                val sp = sparks[cid]
                ChatRow(cid, c.str("kind"), title, other, status, flick, if (m == null) null else at, sp?.optInt("days") ?: 0, sp?.optBoolean("ends_soon") == true)
            }.sortedWith(compareByDescending<ChatRow> { it.isNew }.thenByDescending { it.at ?: Instant.EPOCH })
            val cutoff = Instant.now().minusSeconds(24 * 3600)
            stories = postsQ.await().objects().map { Story(it.str("id"), it.str("author_id"), it.str("media_path").ifBlank { null }, it.str("media_kind").ifBlank { null }, it.str("body"), parseTime(it.str("created_at"))) }
                .filter { it.createdAt > cutoff }
            seenStories = viewQ.await().objects().map { it.str("post_id") }.toSet() + seenStories
            homeError = null
            homeLoaded = true
        } catch (e: ApiError) {
            if (e.status == 401) logout() else homeError = e.message
        }
    }

    private suspend fun directory(cid: String, force: Boolean = false): TextKeys.Directory {
        val cached = directories[cid]
        if (!force && cached != null && System.currentTimeMillis() - cached.first < 60000) return cached.second
        val d = try { keys.directory(cid) } catch (e: ApiError) { if (e.message == "DEVICE_LIMIT") deviceLimit = true; throw e }
        directories[cid] = System.currentTimeMillis() to d
        return d
    }

    suspend fun loadChat(cid: String) = coroutineScope {
        val typingQ = async { try { api.get("chat_typing", mapOf("select" to "user_id", "conversation_id" to "eq.$cid", "user_id" to "neq.$uid")) } catch (_: Exception) { JSONArray() } }
        val readQ = async { try { api.get("conversation_members", mapOf("select" to "user_id,last_read_at", "conversation_id" to "eq.$cid", "user_id" to "neq.$uid")) } catch (_: Exception) { JSONArray() } }
        val rows = api.get("messages", mapOf("select" to "*", "conversation_id" to "eq.$cid", "order" to "created_at.desc", "limit" to "150")).objects()
        val flickIds = rows.filter { it.optBoolean("flick") }.map { it.str("id") }
        if (flickIds.isNotEmpty()) try {
            api.get("flick_opens", mapOf("select" to "message_id", "user_id" to "eq.$uid", "message_id" to "in.(" + flickIds.joinToString(",") + ")")).objects().forEach { opened.add(it.str("message_id")) }
        } catch (_: Exception) {}
        var dir: TextKeys.Directory? = null
        if (rows.any { it.optJSONObject("e2ee") != null }) {
            dir = try { directory(cid) } catch (e: Exception) { if (e.message == "DEVICE_LIMIT") deviceLimit = true; null }
            val d0 = dir
            if (d0 != null && rows.any { m -> m.optJSONObject("e2ee") != null && !d0.senders.containsKey(m.str("e2ee_sender")) })
                dir = try { directory(cid, force = true) } catch (_: Exception) { d0 }
        }
        val list = rows.reversed().map { m ->
            val enc = m.optJSONObject("e2ee") != null
            val body = if (enc) dir?.let { keys.open(m, it) } else m.str("body")
            Message(m.str("id"), cid, m.str("sender_id"), m.str("kind"),
                body ?: "Sent before you set up this phone", parseTime(m.str("created_at")),
                m.str("media_path").ifBlank { null }, m.optBoolean("flick"), enc && body == null, openedByMe = m.str("id") in opened)
        }
        val ids = list.takeLast(80).filter { !it.pending }.map { it.id }
        if (ids.isNotEmpty()) try {
            val rx = api.get("message_reactions", mapOf("select" to "message_id,user_id,emoji", "message_id" to "in.(" + ids.joinToString(",") + ")")).objects()
            val grouped = rx.groupBy { it.str("message_id") }.mapValues { (_, l) -> l.associate { it.str("user_id") to it.str("emoji") } }
            ids.forEach { id -> val g = grouped[id]; if (g == null) reactions.remove(id) else reactions[id] = g }
        } catch (_: Exception) {}
        val pending = messages[cid].orEmpty().filter { p -> p.pending && list.none { it.id == p.id } }
        messages[cid] = list + pending
        typing[cid] = typingQ.await().objects().map { it.str("user_id") }.toSet()
        othersRead[cid] = readQ.await().objects().map { parseTime(it.str("last_read_at")) }.maxOrNull() ?: Instant.EPOCH
        val newest = list.lastOrNull { it.senderId != uid && !it.flick }
        if (newest != null && newest.createdAt > (myReads[cid] ?: Instant.EPOCH)) {
            myReads[cid] = Instant.now()
            try { api.rpc("mark_read", JSONObject().put("p_conversation", cid)) } catch (_: Exception) {}
            chats = chats.map { if (it.id == cid && it.status == StatusKind.NewChat) it.copy(status = StatusKind.Received) else it }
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
            setTyping(cid, false)
            loadChat(cid)
        } catch (e: Exception) {
            messages[cid] = messages[cid].orEmpty().filter { it.id != id }
            throw e
        }
    }

    private var typingSentAt = 0L
    suspend fun setTyping(cid: String, on: Boolean) {
        val now = System.currentTimeMillis()
        if (on && now - typingSentAt < 2500) return
        typingSentAt = if (on) now else 0L
        try { api.rpc("set_chat_typing", JSONObject().put("p_conversation", cid).put("p_typing", on)) } catch (_: Exception) {}
    }

    /** Send a photo/video as a Flick to chats, and/or post it to your Story. */
    suspend fun sendMedia(bytes: ByteArray, mime: String, chatIds: List<String>, story: Boolean, caption: String = "") {
        val ext = when (mime) { "image/jpeg" -> "jpg"; "image/png" -> "png"; "video/mp4" -> "mp4"; else -> throw ApiError("That file type isn't supported.") }
        val kind = mime.substringBefore('/')
        for (cid in chatIds) {
            val path = "chat/$cid/$uid/${UUID.randomUUID()}.$ext"
            api.upload(path, bytes, mime)
            api.insert("messages", JSONObject().put("conversation_id", cid).put("sender_id", uid).put("kind", kind)
                .put("body", "").put("media_path", path).put("flick", true))
        }
        if (story) {
            val path = "post/$uid/${UUID.randomUUID()}.$ext"
            api.upload(path, bytes, mime)
            api.insert("posts", JSONObject().put("author_id", uid).put("kind", "moment").put("body", caption.take(200))
                .put("media_path", path).put("media_kind", kind))
        }
        loadHome()
    }

    suspend fun openFlick(m: Message) {
        opened.add(m.id)
        messages[m.conversationId] = messages[m.conversationId].orEmpty().map { if (it.id == m.id) it.copy(openedByMe = true) else it }
        try { api.rpc("open_flick", JSONObject().put("p_message", m.id)) } catch (_: Exception) {}
        try { api.rpc("mark_read", JSONObject().put("p_conversation", m.conversationId)) } catch (_: Exception) {}
        chats = chats.map { if (it.id == m.conversationId && it.status == StatusKind.NewFlick) it.copy(status = StatusKind.Received) else it }
    }

    suspend fun viewStory(s: Story) {
        if (s.id in seenStories) return
        seenStories = seenStories + s.id
        try { api.rpc("view_post", JSONObject().put("p_post", s.id)) } catch (_: Exception) {}
    }

    private val mediaDir by lazy { File(context.cacheDir, "media").apply { mkdirs() } }
    suspend fun media(path: String): File {
        val f = File(mediaDir, path.replace('/', '_'))
        if (f.exists() && f.length() > 0) return f
        val bytes = api.download(path)
        f.writeBytes(bytes)
        return f
    }

    suspend fun addFriend(username: String): String {
        val name = username.trim().lowercase().removePrefix("@")
        val found = profiles.values.firstOrNull { it.username == name }
            ?: api.get("profiles", mapOf("select" to "id,username,display_name,avatar,bio", "username" to "eq.$name", "limit" to "1")).objects().firstOrNull()?.let { toProfile(it).also { p -> profiles[p.id] = p } }
            ?: throw ApiError("No one named @$name.")
        if (found.id == uid) throw ApiError("That's you 😅")
        api.rpc("request_friend", JSONObject().put("p_target", found.id))
        loadHome()
        return found.name
    }

    suspend fun respond(req: FriendReq, accept: Boolean) {
        api.rpc("respond_friend", JSONObject().put("p_id", req.id).put("p_accept", accept))
        loadHome()
    }

    val unread: Int get() = chats.count { it.isNew }

    data class TextDevice(val id: String, val label: String, val createdAt: Instant)
    var deviceLimit by mutableStateOf(false)
    var devices by mutableStateOf<List<TextDevice>>(emptyList())

    suspend fun loadDevices() {
        devices = api.get("relay_text_devices", mapOf("select" to "id,label,created_at", "user_id" to "eq.$uid", "revoked_at" to "is.null", "order" to "created_at.asc")).objects()
            .map { TextDevice(it.str("id"), it.str("label"), parseTime(it.str("created_at"))) }
    }

    /** Removes an old phone/browser from future encrypted texts so this phone can be added. */
    suspend fun removeDevice(id: String) {
        api.rpc("revoke_text_device", JSONObject().put("p_id", id))
        directories.clear()
        loadDevices()
        if (devices.size < 4) deviceLimit = false
    }

    data class Spot(val userId: String, val lat: Double, val lng: Double, val at: Instant, val sharing: Boolean)
    var spots by mutableStateOf<List<Spot>>(emptyList())

    suspend fun loadSpots() {
        spots = api.get("user_locations", mapOf("select" to "*", "limit" to "300")).objects()
            .map { Spot(it.str("user_id"), it.optDouble("lat"), it.optDouble("lng"), parseTime(it.str("updated_at")), it.optBoolean("sharing", true)) }
    }

    suspend fun shareSpot(lat: Double, lng: Double, sharing: Boolean) {
        api.upsert("user_locations", JSONObject().put("user_id", uid).put("lat", lat).put("lng", lng).put("sharing", sharing).put("updated_at", Instant.now().toString()), "user_id")
        loadSpots()
    }

    suspend fun setGhost(ghost: Boolean) {
        if (ghost) api.patch("user_locations", mapOf("user_id" to "eq.$uid"), JSONObject().put("sharing", false))
        else api.patch("user_locations", mapOf("user_id" to "eq.$uid"), JSONObject().put("sharing", true))
        loadSpots()
    }

    suspend fun react(m: Message, emoji: String) {
        val mine = reactions[m.id]?.get(uid)
        val next = (reactions[m.id] ?: emptyMap()).toMutableMap()
        if (mine == emoji) {
            next.remove(uid); reactions[m.id] = next
            api.delete("message_reactions", mapOf("message_id" to "eq.${m.id}", "user_id" to "eq.$uid"))
        } else {
            next[uid] = emoji; reactions[m.id] = next
            api.upsert("message_reactions", JSONObject().put("message_id", m.id).put("user_id", uid).put("emoji", emoji), "message_id,user_id")
        }
    }

    suspend fun updateProfile(display: String, bio: String, avatar: JSONObject?) {
        val row = JSONObject().put("display_name", display.trim().take(40)).put("bio", bio.trim().take(150))
        if (avatar != null) row.put("avatar", avatar)
        api.patch("profiles", mapOf("id" to "eq.$uid"), row)
        loadHome()
    }

    suspend fun createGroup(name: String, members: List<String>): String {
        val arr = JSONArray(); members.forEach { arr.put(it) }
        val id = api.rpc("create_chat", JSONObject().put("p_users", arr).put("p_name", name.trim().take(40))).trim().trim('"')
        loadHome()
        return id
    }

    suspend fun sendPhoto(cid: String, bytes: ByteArray, mime: String) {
        val ext = if (mime == "image/png") "png" else "jpg"
        val path = "chat/$cid/$uid/${UUID.randomUUID()}.$ext"
        api.upload(path, bytes, mime)
        api.insert("messages", JSONObject().put("conversation_id", cid).put("sender_id", uid).put("kind", "image").put("body", "").put("media_path", path).put("flick", false))
        loadChat(cid)
    }

    suspend fun chatWith(friend: String): String {
        chats.firstOrNull { it.kind == "direct" && it.otherId == friend }?.let { return it.id }
        val id = api.rpc("create_chat", JSONObject().put("p_users", JSONArray().put(friend)).put("p_name", "")).trim().trim('"')
        loadHome()
        return id
    }
}
