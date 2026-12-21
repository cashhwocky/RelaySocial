package com.relay.social;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Restarts the call listener after a reboot or app update so calls ring without opening Relay first. */
public final class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        String a = i == null ? null : i.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) { RingService.ensure(c); Updater.schedule(c); }
    }
}
