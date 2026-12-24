package com.relay.next

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.relay.next.data.Store
import com.relay.next.ui.RelayApp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val store = (application as? RelayApplication)?.store ?: Store(applicationContext)
        setContent { RelayApp(store) }
    }
}

class RelayApplication : android.app.Application() {
    val store by lazy { Store(this) }
}
