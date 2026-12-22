package com.relay.social;

import android.content.Context;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;

import java.io.File;
import java.io.FileInputStream;
import java.util.Locale;

/** Speaks Bob's lines with the phone's own text-to-speech, low and slow, into a WAV the call can play. */
final class BobVoice {
    private final Context context;
    private TextToSpeech tts;
    private boolean ready;
    private String doneId = "", audio = "", failedId = "";

    BobVoice(Context c) {
        context = c.getApplicationContext();
        tts = new TextToSpeech(context, status -> {
            synchronized (BobVoice.this) {
                ready = status == TextToSpeech.SUCCESS;
                if (ready) {
                    try { tts.setLanguage(Locale.US); } catch (Exception ignored) {}
                    tts.setPitch(0.62f);
                    tts.setSpeechRate(0.82f);
                    tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        @Override public void onStart(String id) {}
                        @Override public void onDone(String id) { finish(id, true); }
                        @Override public void onError(String id) { finish(id, false); }
                    });
                }
            }
        });
    }

    private File file(String id) { return new File(context.getCacheDir(), "bob-" + id.replaceAll("[^A-Za-z0-9-]", "") + ".wav"); }

    private void finish(String id, boolean ok) {
        String data = "";
        File f = file(id);
        if (ok) {
            try (FileInputStream in = new FileInputStream(f)) {
                byte[] b = new byte[(int) Math.min(f.length(), 8_000_000)];
                int n = 0; for (int r; n < b.length && (r = in.read(b, n, b.length - n)) > 0; ) n += r;
                data = Base64.encodeToString(b, 0, n, Base64.NO_WRAP);
            } catch (Exception e) { ok = false; }
        }
        f.delete();
        synchronized (this) { if (ok) { doneId = id; audio = data; } else failedId = id; }
    }

    synchronized boolean speak(String id, String text) {
        if (!ready || tts == null || id == null || id.length() > 60 || text == null || text.trim().isEmpty()) return false;
        doneId = ""; audio = ""; failedId = "";
        Bundle p = new Bundle();
        return tts.synthesizeToFile(text.length() > 400 ? text.substring(0, 400) : text, p, file(id), id) == TextToSpeech.SUCCESS;
    }

    /** Base64 WAV when done, "error" if it failed, "" while still working. */
    synchronized String result(String id) {
        if (id.equals(failedId)) return "error";
        if (id.equals(doneId)) { String a = audio; audio = ""; doneId = ""; return a; }
        return "";
    }

    synchronized void shutdown() { if (tts != null) { tts.shutdown(); tts = null; } ready = false; }
}
