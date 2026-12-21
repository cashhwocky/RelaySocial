package com.relay.social;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.os.Build;

/** Receives PackageInstaller status: shows the system "Update this app?" screen, or reports a failure to the page. */
public final class UpdateReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        int status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = Build.VERSION.SDK_INT >= 33 ? i.getParcelableExtra(Intent.EXTRA_INTENT, Intent.class) : legacy(i);
            if (confirm != null) { confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); try { c.startActivity(confirm); } catch (Exception ignored) {} }
            return;
        }
        if (status == PackageInstaller.STATUS_SUCCESS) return;
        String msg = status == PackageInstaller.STATUS_FAILURE_CONFLICT || status == PackageInstaller.STATUS_FAILURE_INCOMPATIBLE
                ? "This update is signed differently from the version you have. Uninstall Relay once, install the new APK from GitHub, and future updates will work in-app."
                : status == PackageInstaller.STATUS_FAILURE_ABORTED ? "Update cancelled." : "Update couldn't be installed.";
        MainActivity a = CallService.activity.get();
        if (a != null) a.runJs("window.RelayUpdateError&&window.RelayUpdateError(" + org.json.JSONObject.quote(msg) + ")");
    }
    @SuppressWarnings("deprecation") private static Intent legacy(Intent i) { return i.getParcelableExtra(Intent.EXTRA_INTENT); }
}
