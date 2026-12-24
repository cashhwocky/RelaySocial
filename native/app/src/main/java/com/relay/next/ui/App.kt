package com.relay.next.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CameraAlt
import androidx.compose.material.icons.rounded.Place
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.relay.next.data.Message
import com.relay.next.data.Store
import kotlinx.coroutines.delay

enum class Tab { Map, Chats, Camera, Stories }

/** App-wide navigation state, so any screen can open a chat, viewer or sheet. */
class Nav {
    var tab by mutableStateOf(Tab.Chats)
    var chat by mutableStateOf<String?>(null)
    var flick by mutableStateOf<Message?>(null)
    var story by mutableStateOf<String?>(null)
    var cameraFor by mutableStateOf<String?>(null)
    var me by mutableStateOf(false)
    var addFriends by mutableStateOf(false)
    var friendCard by mutableStateOf<String?>(null)
    var editProfile by mutableStateOf(false)
    var settings by mutableStateOf(false)
    var newChat by mutableStateOf(false)
    fun camera(forChat: String? = null) { cameraFor = forChat; chat = null; tab = Tab.Camera }
}

@Composable
fun RelayApp(store: Store, openChat: MutableState<String?> = mutableStateOf(null)) {
    RelayTheme {
        if (!store.signedIn) { LoginScreen(store); return@RelayTheme }
        val nav = remember { Nav() }
        val haptic = LocalHapticFeedback.current
        val pending = openChat.value
        LaunchedEffect(pending) { if (pending != null) { nav.chat = pending; openChat.value = null } }

        LaunchedEffect(store.signedIn) {
            while (store.signedIn) { store.loadHome(); delay(if (nav.chat == null) 5000 else 15000) }
        }

        Box(Modifier.fillMaxSize().background(RC.Bg)) {
            AnimatedContent(
                targetState = nav.chat,
                transitionSpec = {
                    if (targetState != null) (slideInHorizontally(tween(280)) { it } + fadeIn(tween(200))) togetherWith fadeOut(tween(160))
                    else fadeIn(tween(200)) togetherWith (slideOutHorizontally(tween(260)) { it } + fadeOut(tween(200)))
                }, label = "chat",
            ) { cid ->
                if (cid != null) {
                    BackHandler { nav.chat = null }
                    ChatScreen(store, nav, cid)
                } else {
                    Box(Modifier.fillMaxSize()) {
                        AnimatedContent(nav.tab, transitionSpec = { fadeIn(tween(180)) togetherWith fadeOut(tween(120)) }, label = "tab") { t ->
                            when (t) {
                                Tab.Map -> MapScreen(store, nav)
                                Tab.Chats -> ChatsScreen(store, nav)
                                Tab.Camera -> CameraScreen(store, nav)
                                Tab.Stories -> StoriesScreen(store, nav)
                            }
                        }
                        if (nav.tab != Tab.Chats) BackHandler { nav.tab = Tab.Chats; nav.cameraFor = null }
                        Pill(nav.tab, store.unread, Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = 14.dp), overCamera = nav.tab == Tab.Camera || nav.tab == Tab.Map) {
                            if (it != nav.tab) haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                            if (it != Tab.Camera) nav.cameraFor = null
                            nav.tab = it
                        }
                    }
                }
            }
            AnimatedVisibility(nav.flick != null, enter = fadeIn() + scaleIn(initialScale = 0.92f), exit = fadeOut() + scaleOut(targetScale = 0.96f)) {
                nav.flick?.let { m -> FlickViewer(store, m) { nav.flick = null } }
            }
            AnimatedVisibility(nav.story != null, enter = fadeIn() + scaleIn(initialScale = 0.92f), exit = fadeOut()) {
                nav.story?.let { a -> StoryViewer(store, a, onNext = { next -> nav.story = next }) { nav.story = null } }
            }
            AnimatedVisibility(nav.me, enter = slideInHorizontally { -it } + fadeIn(), exit = slideOutHorizontally { -it } + fadeOut()) { ProfileScreen(store, nav) { nav.me = false } }
            AnimatedVisibility(nav.editProfile, enter = androidx.compose.animation.slideInVertically { it } + fadeIn(), exit = androidx.compose.animation.slideOutVertically { it } + fadeOut()) { ProfileEditor(store) { nav.editProfile = false } }
            AnimatedVisibility(nav.settings, enter = slideInHorizontally { it } + fadeIn(), exit = slideOutHorizontally { it } + fadeOut()) { SettingsScreen(store) { nav.settings = false; if (!store.signedIn) nav.me = false } }
            if (nav.newChat) NewChatSheet(store, nav) { nav.newChat = false }
            if (store.deviceLimit) DevicesSheet(store) { store.deviceLimit = false }
            if (nav.addFriends) AddFriendsSheet(store, nav) { nav.addFriends = false }
            nav.friendCard?.let { id -> FriendCardSheet(store, nav, id) { nav.friendCard = null } }
        }
    }
}

/** D layout: Chats · Camera · Stories in a floating pill with a sliding highlight. */
@Composable
fun Pill(tab: Tab, unread: Int, modifier: Modifier = Modifier, overCamera: Boolean = false, onSelect: (Tab) -> Unit) {
    val widths = mapOf(Tab.Map to 52.dp, Tab.Chats to 104.dp, Tab.Camera to 60.dp, Tab.Stories to 92.dp)
    val spec = spring<androidx.compose.ui.unit.Dp>(dampingRatio = 0.75f, stiffness = Spring.StiffnessMediumLow)
    val offset by animateDpAsState(when (tab) { Tab.Map -> 0.dp; Tab.Chats -> 54.dp; Tab.Camera -> 160.dp; Tab.Stories -> 222.dp }, spec, label = "pill")
    val width by animateDpAsState(widths.getValue(tab), spec, label = "pillw")
    Box(
        modifier.shadow(20.dp, RoundedCornerShape(30.dp)).clip(RoundedCornerShape(30.dp))
            .background(if (overCamera) Color(0x99000000) else RC.Surface).padding(5.dp),
    ) {
        Box(Modifier.offset(x = offset).width(width).height(42.dp).clip(RoundedCornerShape(22.dp)).background(RC.Accent))
        Row(horizontalArrangement = Arrangement.spacedBy(2.dp), verticalAlignment = Alignment.CenterVertically) {
            for (t in Tab.entries) {
                val on = t == tab
                Box(
                    Modifier.width(widths.getValue(t)).height(42.dp).clip(RoundedCornerShape(22.dp))
                        .clickable(remember { MutableInteractionSource() }, null) { onSelect(t) },
                    contentAlignment = Alignment.Center,
                ) {
                    val c = if (on) RC.OnAccent else Color(0xFFAEAEB2)
                    if (t == Tab.Camera) Icon(Icons.Rounded.CameraAlt, "Camera", tint = c, modifier = Modifier.size(21.dp))
                    else if (t == Tab.Map) Icon(Icons.Rounded.Place, "Map", tint = c, modifier = Modifier.size(21.dp))
                    else Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(t.name, color = c, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        if (t == Tab.Chats && unread > 0) Box(Modifier.padding(start = 5.dp).size(17.dp).clip(androidx.compose.foundation.shape.CircleShape).background(RC.Flick), contentAlignment = Alignment.Center) {
                            Text("$unread", color = Color.White, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
    }
}
