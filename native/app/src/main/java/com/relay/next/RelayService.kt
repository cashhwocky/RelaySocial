package com.relay.next

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.os.Build
import android.os.IBinder
import androidx.compose.ui.graphics.asAndroidBitmap
import com.relay.next.data.Api
import com.relay.next.data.objects
import com.relay.next.data.str
import com.relay.next.ui.Avatars
import kotlinx.coroutines.*
import org.json.JSONObject
import java.time.Instant

/** Keeps Relay connected in the background and posts Snapchat-style "New Chat from X" notifications. */
class RelayService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private lateinit var api: Api
    private val names = HashMap<String, Pair<String, JSONObject?>>()

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        api = Api(this)
        channels(this)
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val n = Notification.Builder(this, QUIET).setSmallIcon(R.drawable.ic_stat_relay).setContentTitle("Relay is connected")
            .setContentText("So you get chats and Flicks right away").setContentIntent(open).setOngoing(true).build()
        if (Build.VERSION.SDK_INT >= 34) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE) else startForeground(1, n)
        scope.launch { loop() }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int = START_STICKY

    override fun onDestroy() { scope.cancel(); super.onDestroy() }

    private suspend fun loop() {
        val prefs = getSharedPreferences("relay-notify", MODE_PRIVATE)
        var since = prefs.getString("since", null) ?: Instant.now().toString()
        while (scope.isActive) {
            try {
                if (api.session == null) { stopSelf(); return }
                val me = api.uid
                val rows = api.get("messages", mapOf("select" to "id,conversation_id,sender_id,flick,kind,created_at",
                    "sender_id" to "neq.$me", "created_at" to "gt.$since", "order" to "created_at.asc", "limit" to "25")).objects()
                if (rows.isNotEmpty()) {
                    since = rows.last().str("created_at"); prefs.edit().putString("since", since).apply()
                    if (!MainActivity.visible) for (m in rows) notifyMessage(m)
                }
            } catch (_: Exception) {}
            delay(if (MainActivity.visible) 20000 else 12000)
        }
    }

    private suspend fun who(id: String): Pair<String, JSONObject?> {
        names[id]?.let { return it }
        val p = api.get("profiles", mapOf("select" to "display_name,username,avatar", "id" to "eq.$id", "limit" to "1")).objects().firstOrNull()
        val v = (p?.str("display_name")?.ifBlank { p.str("username") } ?: "Someone") to p?.optJSONObject("avatar")
        names[id] = v
        return v
    }

    private suspend fun notifyMessage(m: JSONObject) {
        val (name, avatar) = who(m.str("sender_id"))
        val cid = m.str("conversation_id")
        val flick = m.optBoolean("flick")
        val text = when { flick -> "📸 New Flick"; m.str("kind") == "image" -> "🖼 Sent a photo"; m.str("kind") == "audio" -> "🎤 Voice note"; else -> "💬 New Chat" }
        val open = PendingIntent.getActivity(this, cid.hashCode(),
            Intent(this, MainActivity::class.java).putExtra("chat", cid).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val large = try { Avatars.bitmap(this, avatar, 192)?.asAndroidBitmap()?.let(::circle) } catch (_: Throwable) { null }
        val b = Notification.Builder(this, CHATS).setSmallIcon(R.drawable.ic_stat_relay).setContentTitle(name).setContentText(text)
            .setContentIntent(open).setAutoCancel(true).setCategory(Notification.CATEGORY_MESSAGE).setColor(0xFFA78BFA.toInt())
        if (large != null) b.setLargeIcon(large)
        getSystemService(NotificationManager::class.java).notify(cid, 2, b.build())
    }

    private fun circle(src: Bitmap): Bitmap {
        val out = Bitmap.createBitmap(src.width, src.height, Bitmap.Config.ARGB_8888)
        val c = Canvas(out); val p = Paint(Paint.ANTI_ALIAS_FLAG)
        c.drawCircle(src.width / 2f, src.height / 2f, src.width / 2f, p)
        p.xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC_IN); c.drawBitmap(src, 0f, 0f, p)
        return out
    }

    companion object {
        const val CHATS = "chats"
        const val QUIET = "connection"
        fun channels(c: Context) {
            val nm = c.getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(NotificationChannel(CHATS, "Chats and Flicks", NotificationManager.IMPORTANCE_HIGH))
            nm.createNotificationChannel(NotificationChannel(QUIET, "Background connection", NotificationManager.IMPORTANCE_MIN).apply { setShowBadge(false) })
        }
        fun start(c: Context) {
            try { c.startForegroundService(Intent(c, RelayService::class.java)) } catch (_: Exception) {}
        }
        fun stop(c: Context) { c.stopService(Intent(c, RelayService::class.java)) }
    }
}
