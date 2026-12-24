package com.relay.next

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.mutableStateOf
import com.relay.next.data.Store
import com.relay.next.ui.RelayApp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val app = application as RelayApplication
        handle(intent)
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 7)
        setContent { RelayApp(app.store, app.openChat) }
    }

    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); handle(intent) }

    private fun handle(i: Intent?) { i?.getStringExtra("chat")?.let { (application as RelayApplication).openChat.value = it } }

    override fun onResume() {
        super.onResume(); visible = true
        val app = application as RelayApplication
        if (app.store.signedIn && getSharedPreferences("relay-settings", MODE_PRIVATE).getBoolean("notify", true)) RelayService.start(this)
    }
    override fun onPause() { super.onPause(); visible = false }

    companion object { @Volatile var visible = false }
}

class RelayApplication : android.app.Application() {
    val store by lazy { Store(this) }
    val openChat = mutableStateOf<String?>(null)
}
