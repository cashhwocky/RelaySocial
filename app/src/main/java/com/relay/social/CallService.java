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
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.os.IBinder;
import java.lang.ref.WeakReference;
import org.json.JSONObject;

/** Keeps an active call alive while Relay is in the background and shows it as a system call (green call chip). */
public final class CallService extends Service {
    static final String CHANNEL = "relay_ongoing_call";
    static final int ID = 7101;
    static final String ACTION_START = "com.relay.social.CALL_START", ACTION_HANGUP = "com.relay.social.CALL_HANGUP", ACTION_STOP = "com.relay.social.CALL_STOP";
    static WeakReference<MainActivity> activity = new WeakReference<>(null);
    static volatile String activeCallId;
    private long startedAt;
    private AudioManager audio;
    private int oldMode = AudioManager.MODE_NORMAL;

    static void start(Context c, String json) {
        Intent i = new Intent(c, CallService.class).setAction(ACTION_START).putExtra("call", json);
        try { c.startForegroundService(i); } catch (Exception ignored) {}
    }

    static void stop(Context c) {
        activeCallId = null;
        c.stopService(new Intent(c, CallService.class));
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? null : intent.getAction();
        if (ACTION_HANGUP.equals(action)) { hangUp(); return START_NOT_STICKY; }
        if (ACTION_STOP.equals(action) || intent == null) { stopSelf(); return START_NOT_STICKY; }
        String title = "Relay call", mode = "voice";
        try {
            JSONObject o = new JSONObject(intent.getStringExtra("call"));
            title = o.optString("title", title);
            mode = o.optString("mode", mode);
            activeCallId = o.optString("id", null);
        } catch (Exception ignored) {}
        if (startedAt == 0) startedAt = System.currentTimeMillis();
        Notification n = build(title, mode);
        int type = 0;
        if (Build.VERSION.SDK_INT >= 29) {
            type = ServiceInfo.FOREGROUND_SERVICE_TYPE_PHONE_CALL;
            if (Build.VERSION.SDK_INT >= 30 && checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED)
                type |= ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE;
        }
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(ID, n, type); else startForeground(ID, n);
        } catch (Exception e) {
            try { if (Build.VERSION.SDK_INT >= 29) startForeground(ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_PHONE_CALL); else startForeground(ID, n); }
            catch (Exception e2) { stopSelf(); return START_NOT_STICKY; }
        }
        enterCallAudio("video".equals(mode));
        holdLocks();
        return START_NOT_STICKY;
    }

    private Notification build(String title, String mode) {
        NotificationManager nm = getSystemService(NotificationManager.class);
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Ongoing calls", NotificationManager.IMPORTANCE_DEFAULT);
        ch.setSound(null, null);
        ch.enableVibration(false);
        nm.createNotificationChannel(ch);
        PendingIntent open = PendingIntent.getActivity(this, 1, new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent hang = PendingIntent.getService(this, 2, new Intent(this, CallService.class).setAction(ACTION_HANGUP), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_relay_monochrome)
                .setContentTitle(title)
                .setContentText("video".equals(mode) ? "Relay video call" : "Relay voice call")
                .setContentIntent(open)
                .setOngoing(true)
                .setCategory(Notification.CATEGORY_CALL)
                .setUsesChronometer(true)
                .setWhen(startedAt)
                .setColor(0xFFB79CFF);
        if (Build.VERSION.SDK_INT >= 31) {
            Person p = new Person.Builder().setName(title).setImportant(true).build();
            b.setStyle(Notification.CallStyle.forOngoingCall(p, hang));
            b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        } else {
            b.addAction(new Notification.Action.Builder(null, "Hang up", hang).build());
        }
        return b.build();
    }

    private void enterCallAudio(boolean speaker) {
        try {
            if (audio == null) { audio = getSystemService(AudioManager.class); oldMode = audio.getMode(); }
            audio.setMode(AudioManager.MODE_IN_COMMUNICATION);
            setSpeaker(this, speaker);
        } catch (Exception ignored) {}
    }

    private android.os.PowerManager.WakeLock cpu;
    private android.net.wifi.WifiManager.WifiLock wifi;
    private void holdLocks() {
        try { if (cpu == null) { cpu = getSystemService(android.os.PowerManager.class).newWakeLock(android.os.PowerManager.PARTIAL_WAKE_LOCK, "relay:call"); cpu.setReferenceCounted(false); } cpu.acquire(4 * 60 * 60 * 1000L); } catch (Exception ignored) {}
        try { if (wifi == null) { wifi = ((android.net.wifi.WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE)).createWifiLock(Build.VERSION.SDK_INT >= 29 ? android.net.wifi.WifiManager.WIFI_MODE_FULL_LOW_LATENCY : android.net.wifi.WifiManager.WIFI_MODE_FULL_HIGH_PERF, "relay:call"); wifi.setReferenceCounted(false); } wifi.acquire(); } catch (Exception ignored) {}
    }
    private void dropLocks() {
        try { if (cpu != null && cpu.isHeld()) cpu.release(); } catch (Exception ignored) {}
        try { if (wifi != null && wifi.isHeld()) wifi.release(); } catch (Exception ignored) {}
    }

    static void setSpeaker(Context c, boolean on) {
        try {
            AudioManager a = c.getSystemService(AudioManager.class);
            if (Build.VERSION.SDK_INT >= 31) {
                if (!on) { a.clearCommunicationDevice(); return; }
                for (AudioDeviceInfo d : a.getAvailableCommunicationDevices())
                    if (d.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) { a.setCommunicationDevice(d); return; }
            } else {
                legacySpeaker(a, on);
            }
        } catch (Exception ignored) {}
    }

    @SuppressWarnings("deprecation")
    private static void legacySpeaker(AudioManager a, boolean on) { a.setSpeakerphoneOn(on); }

    private void hangUp() {
        MainActivity a = activity.get();
        if (a != null && !a.isDestroyed()) a.hangUpFromSystem();
        else leaveRemotely(this, activeCallId);
        stopSelf();
    }

    /** Best-effort server hang-up used when the WebView is gone. */
    static void leaveRemotely(Context c, String callId) {
        if (callId == null) return;
        final Context app = c.getApplicationContext();
        new Thread(() -> {
            try { SessionStore.api(app, "POST", "/rest/v1/rpc/leave_call", new JSONObject().put("p_call", callId).put("p_state", "left").toString()); }
            catch (Exception ignored) {}
        }).start();
    }

    @Override public void onTaskRemoved(Intent rootIntent) {
        // Swiping Relay away from Recents destroys the WebView that carries the audio; end the call cleanly.
        leaveRemotely(this, activeCallId);
        stopSelf();
    }

    @Override public void onDestroy() {
        dropLocks();
        activeCallId = null;
        try {
            if (audio != null) {
                if (Build.VERSION.SDK_INT >= 31) audio.clearCommunicationDevice(); else legacySpeaker(audio, false);
                audio.setMode(oldMode == AudioManager.MODE_IN_COMMUNICATION ? AudioManager.MODE_NORMAL : oldMode);
            }
        } catch (Exception ignored) {}
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }

}
