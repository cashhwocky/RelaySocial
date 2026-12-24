package com.relay.next.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CameraAlt
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.relay.next.data.Store
import kotlinx.coroutines.delay

enum class Tab { Chats, Camera, Stories }

@Composable
fun RelayApp(store: Store) {
    RelayTheme {
        if (!store.signedIn) { LoginScreen(store); return@RelayTheme }
        var tab by rememberSaveable { mutableStateOf(Tab.Chats) }
        var openChat by rememberSaveable { mutableStateOf<String?>(null) }
        var showMe by remember { mutableStateOf(false) }

        LaunchedEffect(store.signedIn) {
            while (store.signedIn) { store.loadHome(); delay(if (openChat == null) 5000 else 15000) }
        }

        Box(Modifier.fillMaxSize().background(RC.Bg)) {
            AnimatedContent(
                targetState = openChat,
                transitionSpec = {
                    if (targetState != null) (slideInHorizontally(tween(260)) { it } + fadeIn()) togetherWith fadeOut(tween(180))
                    else fadeIn(tween(200)) togetherWith (slideOutHorizontally(tween(240)) { it } + fadeOut())
                }, label = "chat",
            ) { cid ->
                if (cid != null) {
                    BackHandler { openChat = null }
                    ChatScreen(store, cid) { openChat = null }
                } else {
                    Box(Modifier.fillMaxSize()) {
                        when (tab) {
                            Tab.Chats -> ChatsScreen(store, onOpen = { openChat = it }, onMe = { showMe = true })
                            Tab.Camera -> CameraScreen(store)
                            Tab.Stories -> StoriesScreen(store, onMe = { showMe = true })
                        }
                        if (tab != Tab.Chats) BackHandler { tab = Tab.Chats }
                        Pill(tab, Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = 14.dp)) { tab = it }
                    }
                }
            }
            if (showMe) MeSheet(store) { showMe = false }
        }
    }
}

/** D layout: the three sections live in a small floating pill. */
@Composable
fun Pill(tab: Tab, modifier: Modifier = Modifier, onSelect: (Tab) -> Unit) {
    Row(
        modifier.shadow(18.dp, RoundedCornerShape(30.dp)).clip(RoundedCornerShape(30.dp)).background(Color16).padding(6.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically,
    ) {
        for (t in Tab.entries) {
            val on = t == tab
            Box(
                Modifier.clip(RoundedCornerShape(24.dp)).background(if (on) RC.Text else RC.Bg.copy(alpha = 0f))
                    .clickable(remember { MutableInteractionSource() }, null) { onSelect(t) }
                    .padding(horizontal = if (t == Tab.Camera) 18.dp else 18.dp, vertical = 10.dp),
                contentAlignment = Alignment.Center,
            ) {
                if (t == Tab.Camera) Icon(Icons.Rounded.CameraAlt, "Camera", tint = if (on) RC.Bg else RC.Muted, modifier = Modifier.size(20.dp))
                else Text(t.name, color = if (on) RC.Bg else RC.Muted, fontWeight = FontWeight.Bold, fontSize = 14.sp)
            }
        }
    }
}

private val Color16 = androidx.compose.ui.graphics.Color(0xFF161618)
