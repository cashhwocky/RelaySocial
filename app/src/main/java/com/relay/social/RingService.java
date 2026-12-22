package com.relay.social;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Person;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import java.net.URLEncoder;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Listens for incoming Relay calls while the app is closed and rings like a phone call.
 * There is no push server, so this keeps a quiet foreground notification and checks Relay every few seconds.
 */
public final class RingService extends Service {
    static final String CHANNEL_IDLE = "relay_call_listener", CHANNEL_RING = "relay_incoming_calls_v1";
    static final String CHANNEL_CHAT = "relay_chats_v1";
    static final int ID_CHAT = 7203;
    static final String CHANNEL_TYPING = "relay_typing_v1";
    static final int ID_TYPING = 7204;
    private final Set<String> postedTyping = java.util.concurrent.ConcurrentHashMap.newKeySet();
    private final java.util.Map<String, String> nameCache = new java.util.concurrent.ConcurrentHashMap<>();
    static final int ID_IDLE = 7201, ID_RING = 7202;
    static final String ACTION_DECLINE = "com.relay.social.RING_DECLINE", ACTION_DISMISS = "com.relay.social.RING_DISMISS", ACTION_STOP = "com.relay.social.RING_STOP";
    private static final long FAST = 4000, SLOW = 20000, RING_FOR = 45000;
    private HandlerThread thread;
    private Handler worker;
    private final Set<String> handled = new HashSet<>();
    private final Set<String> postedChats = java.util.concurrent.ConcurrentHashMap.newKeySet();
    private String ringingId;
    private long ringStarted;
    private Ringtone ringtone;
    private Vibrator vibrator;

    static void dismissForegroundAlerts(Context c){
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        for(android.service.notification.StatusBarNotification n:nm.getActiveNotifications()){
            if(n.getId()==ID_CHAT||n.getId()==ID_TYPING)nm.cancel(n.getTag(),n.getId());
        }
    }

    static boolean ringerEnabled(Context c) { return SessionStore.settings(c).getBoolean("ring_in_background", true); }
    static boolean chatEnabled(Context c) { return SessionStore.settings(c).getBoolean("chat_notifications", true); }
    static boolean typingEnabled(Context c) { return SessionStore.settings(c).getBoolean("typing_notifications", true); }
    static boolean enabled(Context c) { return ringerEnabled(c) || chatEnabled(c) || typingEnabled(c); }

    static void ensure(Context c) {
        if (!enabled(c) || SessionStore.userId(c) == null) return;
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
        try { c.startForegroundService(new Intent(c, RingService.class)); } catch (Exception ignored) {}
    }

    static void send(Context c, String action, String callId) {
        try { c.startService(new Intent(c, RingService.class).setAction(action).putExtra("id", callId)); } catch (Exception ignored) {}
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public void onCreate() {
        super.onCreate();
        channels();
        thread = new HandlerThread("relay-ring");
        thread.start();
        worker = new Handler(thread.getLooper());
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? null : intent.getAction();
        String id = intent == null ? null : intent.getStringExtra("id");
        goForeground();
        if (ACTION_STOP.equals(action)) { clearChatNotices(); clearTyping(); stopRinging(); stopSelf(); return START_NOT_STICKY; }
        if (ACTION_DISMISS.equals(action)) { if (id != null) handled.add(id); if (id == null || id.equals(ringingId)) stopRinging(); return START_STICKY; }
        if (ACTION_DECLINE.equals(action) && id != null) {
            handled.add(id);
            stopRinging();
            worker.post(() -> {
                try { SessionStore.api(this, "POST", "/rest/v1/rpc/leave_call", new JSONObject().put("p_call", id).put("p_state", "declined").toString()); }
                catch (Exception ignored) {}
            });
            return START_STICKY;
        }
        worker.removeCallbacksAndMessages(null);
        worker.post(this::check);
        return START_STICKY;
    }

    private void goForeground() {
        PendingIntent open = PendingIntent.getActivity(this, 10, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(this, CHANNEL_IDLE)
                .setSmallIcon(R.drawable.ic_relay_monochrome)
                .setContentTitle("Relay notifications")
                .setContentText("Listening for enabled chat and call alerts")
                .setContentIntent(open)
                .setOngoing(true)
                .setShowWhen(false)
                .build();
        try {
            if (Build.VERSION.SDK_INT >= 34) startForeground(ID_IDLE, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            else startForeground(ID_IDLE, n);
        } catch (Exception e) { stopSelf(); }
    }

    private void channels() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        NotificationChannel idle = new NotificationChannel(CHANNEL_IDLE, "Relay background listener", NotificationManager.IMPORTANCE_MIN);
        idle.setDescription("Keeps Relay able to ring for calls. You can hide this notification.");
        idle.setShowBadge(false);
        nm.createNotificationChannel(idle);
        NotificationChannel ring = new NotificationChannel(CHANNEL_RING, "Incoming calls", NotificationManager.IMPORTANCE_HIGH);
        ring.setSound(null, null); // the service plays the looping ringtone itself
        ring.enableVibration(false);
        ring.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(ring);
        NotificationChannel chat = new NotificationChannel(CHANNEL_CHAT, "Chat messages", NotificationManager.IMPORTANCE_HIGH);
        chat.setDescription("New text, Flick and media notifications from your private chats");
        chat.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
        chat.enableVibration(true);
        nm.createNotificationChannel(chat);
        NotificationChannel typing = new NotificationChannel(CHANNEL_TYPING, "Friend is typing", NotificationManager.IMPORTANCE_HIGH);
        typing.setDescription("A quick heads-up when a friend starts typing to you");
        typing.setSound(null, null);
        typing.enableVibration(true);
        typing.setVibrationPattern(new long[]{0, 18});
        typing.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
        nm.createNotificationChannel(typing);
    }

    private static String iso(long ms) {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US);
        f.setTimeZone(TimeZone.getTimeZone("UTC"));
        return f.format(new Date(ms));
    }

    private static String q(String v) throws Exception { return URLEncoder.encode(v, "UTF-8"); }

    private void check() {
        long next = FAST;
        try {
            String me = SessionStore.userId(this);
            if (me == null || !enabled(this)) { stopRinging(); stopSelf(); return; }
            Updater.notifyIfNew(this);
            if (chatEnabled(this)) { checkChats(me); checkMentions(me); checkSparks(me); }
            else clearChatNotices();
            if (typingEnabled(this)) checkTyping(me);
            else clearTyping();
            if (!ringerEnabled(this)) { stopRinging(); return; }
            SessionStore.Response r = SessionStore.api(this, "GET", "/rest/v1/calls?select=id,conversation_id,creator,mode,created_at&ended_at=is.null&creator=neq." + q(me)
                    + "&created_at=gte." + q(iso(System.currentTimeMillis() - 60000)) + "&order=created_at.desc&limit=5", null);
            if (r == null) { stopRinging(); stopSelf(); return; }
            if (r.code >= 300) { next = SLOW; return; }
            JSONArray calls = new JSONArray(r.body);
            Set<String> live = new HashSet<>();
            JSONObject incoming = null;
            for (int i = 0; i < calls.length(); i++) {
                JSONObject c = calls.getJSONObject(i);
                String id = c.getString("id");
                live.add(id);
                if (incoming == null && !handled.contains(id) && !id.equals(CallService.activeCallId)) incoming = c;
            }
            if (ringingId != null && (!live.contains(ringingId) || System.currentTimeMillis() - ringStarted > RING_FOR || CallService.activeCallId != null)) {
                handled.add(ringingId);
                stopRinging();
            }
            if (incoming != null && ringingId == null && CallService.activeCallId == null) {
                String id = incoming.getString("id");
                SessionStore.Response m = SessionStore.api(this, "GET", "/rest/v1/call_members?select=state&call_id=eq." + q(id) + "&user_id=eq." + q(me), null);
                if (m != null && m.code < 300 && new JSONArray(m.body).length() > 0) { handled.add(id); }
                else ring(incoming, title(incoming));
            }
        } catch (Exception e) {
            next = SLOW;
        } finally {
            if (worker != null && thread.isAlive()) { worker.removeCallbacksAndMessages(null); worker.postDelayed(this::check, next); }
        }
    }

    private void clearTyping() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        for (String id : postedTyping) nm.cancel("relay-typing-" + id, ID_TYPING);
        postedTyping.clear();
    }

    private String nameOf(String userId) {
        String cached = nameCache.get(userId);
        if (cached != null) return cached;
        try {
            SessionStore.Response r = SessionStore.api(this, "GET", "/rest/v1/profiles?select=display_name,username&id=eq." + q(userId), null);
            if (r != null && r.code < 300) {
                JSONArray a = new JSONArray(r.body);
                if (a.length() > 0) {
                    JSONObject p = a.getJSONObject(0);
                    String n = p.optString("display_name", "");
                    if (n.isEmpty() || "null".equals(n)) n = p.optString("username", "");
                    if (!n.isEmpty() && !"null".equals(n)) { nameCache.put(userId, n); return n; }
                }
            }
        } catch (Exception ignored) {}
        return "A friend";
    }

    /** Typing presence lives ~7 seconds server-side; show a short-lived notice per chat while it's live. */
    private void checkTyping(String me) {
        try {
            SessionStore.Response r = SessionStore.api(this, "GET", "/rest/v1/chat_typing_alerts?select=conversation_id,user_id,started_at&user_id=neq." + q(me) + "&limit=20", null);
            if (r == null || r.code >= 300 || !me.equals(SessionStore.userId(this))) return;
            JSONArray rows = new JSONArray(r.body);
            NotificationManager nm = getSystemService(NotificationManager.class);
            Set<String> live = new HashSet<>();
            for (int j = 0; j < rows.length(); j++) {
                JSONObject row = rows.getJSONObject(j);
                String cid = row.optString("conversation_id"), who = row.optString("user_id");
                if (!cid.matches("[0-9a-fA-F-]{36}") || !who.matches("[0-9a-fA-F-]{36}")) continue;
                live.add(cid);
                if (MainActivity.isVisible || postedTyping.contains(cid)) continue;
                Intent open = new Intent(this, MainActivity.class)
                        .setAction("com.relay.social.OPEN_CHAT." + cid)
                        .putExtra("relay_chat_id", cid)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                PendingIntent pi = PendingIntent.getActivity(this, ("t" + cid).hashCode(), open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
                Notification publicNotice = new Notification.Builder(this, CHANNEL_TYPING)
                        .setSmallIcon(R.drawable.ic_relay_monochrome).setContentTitle("Relay Social")
                        .setContentText("Someone is typing…").setVisibility(Notification.VISIBILITY_PUBLIC).build();
                Notification n = new Notification.Builder(this, CHANNEL_TYPING)
                        .setSmallIcon(R.drawable.ic_relay_monochrome).setContentTitle(nameOf(who))
                        .setContentText("is typing…").setContentIntent(pi).setAutoCancel(true)
                        .setCategory(Notification.CATEGORY_STATUS).setOnlyAlertOnce(true)
                        .setTimeoutAfter(12000).setVisibility(Notification.VISIBILITY_PRIVATE)
                        .setPublicVersion(publicNotice).build();
                if(MainActivity.isVisible)continue;
                nm.notify("relay-typing-" + cid, ID_TYPING, n);
                if(MainActivity.isVisible)nm.cancel("relay-typing-" + cid,ID_TYPING);
                postedTyping.add(cid);
            }
            for (String id : new HashSet<>(postedTyping)) if (!live.contains(id) || MainActivity.isVisible) {
                nm.cancel("relay-typing-" + id, ID_TYPING); postedTyping.remove(id);
            }
        } catch (Exception ignored) {}
    }

    private void clearChatNotices() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        for (String id : postedChats) nm.cancel("relay-chat-" + id, ID_CHAT);
        postedChats.clear();
    }

    /** Poll summaries with the signed-in session; don't store or show private message content. */
    static final int ID_MENTION = 7205;
    /** "@you" alerts. Texts are encrypted, so the sender's app records mentions in message_mentions. */
    private void checkMentions(String me) {
        try {
            SessionStore.Response r = SessionStore.api(this, "GET", "/rest/v1/message_mentions?select=id,conversation_id,sender_id,everyone,created_at&mentioned=eq." + q(me) + "&order=created_at.desc&limit=10", null);
            if (r == null || r.code >= 300 || !me.equals(SessionStore.userId(this))) return;
            JSONArray rows = new JSONArray(r.body);
            android.content.SharedPreferences st = SessionStore.settings(this);
            String key = "mention_seen_" + me, seen = st.getString(key, "");
            if (rows.length() == 0) { if (seen.isEmpty()) st.edit().putString(key, "0").apply(); return; }
            String newest = rows.getJSONObject(0).optString("created_at");
            if (seen.isEmpty()) { st.edit().putString(key, newest).apply(); return; }
            NotificationManager nm = getSystemService(NotificationManager.class);
            for (int j = rows.length() - 1; j >= 0; j--) {
                JSONObject row = rows.getJSONObject(j);
                String at = row.optString("created_at"), cid = row.optString("conversation_id"), who = row.optString("sender_id"), id = row.optString("id");
                if (at.compareTo(seen) <= 0 || !cid.matches("[0-9a-fA-F-]{36}") || !who.matches("[0-9a-fA-F-]{36}")) continue;
                if (MainActivity.isVisible) continue;
                Intent open = new Intent(this, MainActivity.class).setAction("com.relay.social.OPEN_CHAT." + cid)
                        .putExtra("relay_chat_id", cid).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                PendingIntent pi = PendingIntent.getActivity(this, ("m" + id).hashCode(), open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
                boolean all = row.optBoolean("everyone", false);
                Notification publicNotice = new Notification.Builder(this, CHANNEL_CHAT).setSmallIcon(R.drawable.ic_relay_monochrome)
                        .setContentTitle("Relay Social").setContentText("You were mentioned").setVisibility(Notification.VISIBILITY_PUBLIC).build();
                Notification n = new Notification.Builder(this, CHANNEL_CHAT).setSmallIcon(R.drawable.ic_relay_monochrome)
                        .setContentTitle(nameOf(who) + (all ? " pinged @everyone" : " mentioned you"))
                        .setContentText("Tap to open the chat").setContentIntent(pi).setAutoCancel(true)
                        .setCategory(Notification.CATEGORY_MESSAGE).setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(publicNotice).build();
                nm.notify("relay-mention-" + id, ID_MENTION, n);
            }
            st.edit().putString(key, newest).apply();
        } catch (Exception ignored) {}
    }

    static final int ID_SPARK = 7206;
    private long sparksAt = 0;
    /** Streak saver: warn once a day per chat when a Spark is about to end. */
    private void checkSparks(String me) {
        long now = System.currentTimeMillis();
        if (now - sparksAt < 20 * 60 * 1000L) return;
        sparksAt = now;
        try {
            SessionStore.Response r = SessionStore.api(this, "POST", "/rest/v1/rpc/my_sparks", "{}");
            if (r == null || r.code >= 300 || !me.equals(SessionStore.userId(this))) return;
            JSONArray rows = new JSONArray(r.body);
            android.content.SharedPreferences st = SessionStore.settings(this);
            String day = new java.text.SimpleDateFormat("yyyyMMdd", java.util.Locale.US).format(new java.util.Date());
            NotificationManager nm = getSystemService(NotificationManager.class);
            for (int j = 0; j < rows.length(); j++) {
                JSONObject row = rows.getJSONObject(j);
                String cid = row.optString("conversation_id");
                if (!row.optBoolean("ends_soon", false) || !cid.matches("[0-9a-fA-F-]{36}")) continue;
                String key = "spark_warn_" + cid;
                if (day.equals(st.getString(key, ""))) continue;
                st.edit().putString(key, day).apply();
                Intent open = new Intent(this, MainActivity.class).setAction("com.relay.social.OPEN_CHAT." + cid)
                        .putExtra("relay_chat_id", cid).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                PendingIntent pi = PendingIntent.getActivity(this, ("s" + cid).hashCode(), open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
                Notification n = new Notification.Builder(this, CHANNEL_CHAT).setSmallIcon(R.drawable.ic_relay_monochrome)
                        .setContentTitle("⏳ Your " + row.optInt("days", 0) + "-day Spark is about to end")
                        .setContentText("Send a Flick to keep it going").setContentIntent(pi).setAutoCancel(true)
                        .setCategory(Notification.CATEGORY_REMINDER).build();
                nm.notify("relay-spark-" + cid, ID_SPARK, n);
            }
        } catch (Exception ignored) {}
    }

    private void checkChats(String me) {
        try {
            SessionStore.Response r = SessionStore.api(this, "POST", "/rest/v1/rpc/chat_notices_v2", "{}");
            if(r!=null && (r.code==404 || r.code==400)) r=SessionStore.api(this, "POST", "/rest/v1/rpc/chat_notices", "{}");
            if (r == null || r.code >= 300 || !me.equals(SessionStore.userId(this))) return;
            JSONArray rows = new JSONArray(r.body);
            android.content.SharedPreferences st = SessionStore.settings(this);
            android.content.SharedPreferences.Editor edit = st.edit();
            boolean initialized = st.getBoolean("chat_notice_initialized_" + me, false);
            Set<String> live = new HashSet<>();
            NotificationManager nm = getSystemService(NotificationManager.class);
            for (int j = 0; j < rows.length(); j++) {
                JSONObject row = rows.getJSONObject(j);
                String cid = row.optString("conversation_id"), mid = row.optString("message_id");
                if (!cid.matches("[0-9a-fA-F-]{36}") || !mid.matches("[0-9a-fA-F-]{36}")) continue;
                live.add(cid);
                String key = "chat_notice_" + me + "_" + cid;
                String previous = st.getString(key, "");
                edit.putString(key, mid);
                String mention=row.optString("mention_id",""), mentionKey="chat_mention_"+me+"_"+cid;
                boolean mentioned=mention.matches("[0-9a-fA-F-]{36}")&&!mention.equals(st.getString(mentionKey,""));
                edit.putString(mentionKey,mention);
                // Do not alert about old backlog on first enable or when the chat app is visible.
                if (!initialized || (mid.equals(previous)&&!mentioned) || MainActivity.isVisible) continue;
                if (!me.equals(SessionStore.userId(this))) return;
                Intent open = new Intent(this, MainActivity.class)
                        .setAction("com.relay.social.OPEN_CHAT." + cid)
                        .putExtra("relay_chat_id", cid)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                PendingIntent pi = PendingIntent.getActivity(this, cid.hashCode(), open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
                int count = Math.max(1, row.optInt("unread_count", 1));
                String title = row.optString("title", "Relay friend");
                Notification publicNotice = new Notification.Builder(this, CHANNEL_CHAT)
                        .setSmallIcon(R.drawable.ic_relay_monochrome).setContentTitle("Relay Social")
                        .setContentText("New chat").setVisibility(Notification.VISIBILITY_PUBLIC).build();
                Notification n = new Notification.Builder(this, CHANNEL_CHAT)
                        .setSmallIcon(R.drawable.ic_relay_monochrome).setContentTitle(title)
                        .setContentText(mentioned ? "You were @mentioned" : count == 1 ? "New chat message" : count + " unread messages")
                        .setContentIntent(pi).setAutoCancel(true).setCategory(Notification.CATEGORY_MESSAGE)
                        .setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(publicNotice)
                        .setNumber(count).build();
                if(MainActivity.isVisible)continue;
                nm.notify("relay-chat-" + cid, ID_CHAT, n);
                if(MainActivity.isVisible)nm.cancel("relay-chat-" + cid,ID_CHAT);
                postedChats.add(cid);
            }
            for (String id : new HashSet<>(postedChats)) if (!live.contains(id) || MainActivity.isVisible) {
                nm.cancel("relay-chat-" + id, ID_CHAT); postedChats.remove(id);
            }
            edit.putBoolean("chat_notice_initialized_" + me, true).apply();
        } catch (Exception ignored) {}
    }

    private String title(JSONObject call) {
        try {
            SessionStore.Response c = SessionStore.api(this, "GET", "/rest/v1/conversations?select=kind,name&id=eq." + q(call.getString("conversation_id")), null);
            if (c != null && c.code < 300) {
                JSONArray a = new JSONArray(c.body);
                if (a.length() > 0 && "group".equals(a.getJSONObject(0).optString("kind")) && !a.getJSONObject(0).optString("name").isEmpty())
                    return a.getJSONObject(0).optString("name");
            }
            SessionStore.Response p = SessionStore.api(this, "GET", "/rest/v1/profiles?select=display_name,username&id=eq." + q(call.getString("creator")), null);
            if (p != null && p.code < 300) {
                JSONArray a = new JSONArray(p.body);
                if (a.length() > 0) {
                    String d = a.getJSONObject(0).optString("display_name");
                    return d.isEmpty() ? "@" + a.getJSONObject(0).optString("username") : d;
                }
            }
        } catch (Exception ignored) {}
        return "Relay";
    }

    private synchronized void ring(JSONObject call, String who) throws Exception {
        String id = call.getString("id");
        boolean video = "video".equals(call.optString("mode"));
        ringingId = id;
        ringStarted = System.currentTimeMillis();
        Intent accept = new Intent(this, MainActivity.class).setAction("com.relay.social.ACCEPT." + id)
                .putExtra("relay_call_action", "accept").putExtra("relay_call_id", id)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        Intent full = new Intent(this, MainActivity.class).setAction("com.relay.social.RING." + id)
                .putExtra("relay_call_action", "ring").putExtra("relay_call_id", id)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent acceptPi = PendingIntent.getActivity(this, 20, accept, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent fullPi = PendingIntent.getActivity(this, 21, full, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent declinePi = PendingIntent.getService(this, 22, new Intent(this, RingService.class).setAction(ACTION_DECLINE).putExtra("id", id), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = new Notification.Builder(this, CHANNEL_RING)
                .setSmallIcon(R.drawable.ic_relay_monochrome)
                .setContentTitle(who)
                .setContentText(video ? "Incoming Relay video call" : "Incoming Relay voice call")
                .setCategory(Notification.CATEGORY_CALL)
                .setOngoing(true)
                .setAutoCancel(false)
                .setContentIntent(fullPi)
                .setFullScreenIntent(fullPi, true)
                .setDeleteIntent(declinePi)
                .setColor(0xFFB79CFF)
                .setVisibility(Notification.VISIBILITY_PUBLIC);
        if (Build.VERSION.SDK_INT >= 31) {
            Person caller = new Person.Builder().setName(who).setImportant(true).build();
            b.setStyle(Notification.CallStyle.forIncomingCall(caller, declinePi, acceptPi).setIsVideo(video));
        } else {
            b.addAction(new Notification.Action.Builder(null, "Decline", declinePi).build());
            b.addAction(new Notification.Action.Builder(null, "Answer", acceptPi).build());
        }
        getSystemService(NotificationManager.class).notify(ID_RING, b.build());
        startAlert();
    }

    private void startAlert() {
        try {
            Uri uri = RingtoneManager.getActualDefaultRingtoneUri(this, RingtoneManager.TYPE_RINGTONE);
            if (uri == null) uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            ringtone = RingtoneManager.getRingtone(this, uri);
            if (ringtone != null) {
                ringtone.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
                if (Build.VERSION.SDK_INT >= 28) ringtone.setLooping(true);
                ringtone.play();
            }
        } catch (Exception ignored) {}
        try {
            if (Build.VERSION.SDK_INT >= 31) vibrator = getSystemService(VibratorManager.class).getDefaultVibrator();
            else vibrator = legacyVibrator();
            if (vibrator != null) vibrator.vibrate(VibrationEffect.createWaveform(new long[]{0, 800, 1200}, 0),
                    new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).build());
        } catch (Exception ignored) {}
    }

    @SuppressWarnings("deprecation")
    private Vibrator legacyVibrator() { return (Vibrator) getSystemService(Context.VIBRATOR_SERVICE); }

    private synchronized void stopRinging() {
        ringingId = null;
        try { if (ringtone != null) ringtone.stop(); } catch (Exception ignored) {}
        ringtone = null;
        try { if (vibrator != null) vibrator.cancel(); } catch (Exception ignored) {}
        vibrator = null;
        try { getSystemService(NotificationManager.class).cancel(ID_RING); } catch (Exception ignored) {}
    }

    @Override public void onDestroy() {
        clearChatNotices(); clearTyping();
        stopRinging();
        if (thread != null) thread.quitSafely();
        worker = null;
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }
}
