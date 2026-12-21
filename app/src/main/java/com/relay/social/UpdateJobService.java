package com.relay.social;

import android.app.job.JobParameters;
import android.app.job.JobService;

/** Checks GitHub for a newer Relay build about once an hour and posts an update notification. */
public class UpdateJobService extends JobService {
    @Override public boolean onStartJob(JobParameters params) {
        new Thread(() -> {
            try { Updater.notifyIfNew(getApplicationContext()); } catch (Exception ignored) {}
            jobFinished(params, false);
        }).start();
        return true;
    }
    @Override public boolean onStopJob(JobParameters params) { return true; }
}
