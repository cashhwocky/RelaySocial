package com.relay.next.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CameraAlt
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.PersonAdd
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.*
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.relay.next.data.ChatRow
import com.relay.next.data.StatusKind
import com.relay.next.data.Store
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

@Composable
fun TopBar(title: String, store: Store, nav: Nav, actions: @Composable RowScope.() -> Unit = {}) {
    Box(Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 14.dp, vertical = 8.dp)) {
        Text(title, fontSize = 19.sp, fontWeight = FontWeight.Bold, color = RC.Text, textAlign = TextAlign.Center, modifier = Modifier.align(Alignment.Center))
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Avatar(store.me, 36.dp, Modifier.clip(CircleShape).clickable { nav.me = true })
            Spacer(Modifier.weight(1f))
            actions()
        }
    }
}

@Composable
fun RoundIcon(icon: ImageVector, desc: String, badge: Int = 0, onClick: () -> Unit) {
    Box {
        Box(Modifier.size(36.dp).clip(CircleShape).background(RC.Surface).clickable(onClick = onClick), contentAlignment = Alignment.Center) {
            Icon(icon, desc, tint = RC.Text, modifier = Modifier.size(19.dp))
        }
        if (badge > 0) Box(Modifier.align(Alignment.TopEnd).offset(4.dp, (-3).dp).size(17.dp).clip(CircleShape).background(RC.Flick), contentAlignment = Alignment.Center) {
            Text("$badge", color = RC.Text, fontSize = 10.sp, fontWeight = FontWeight.Bold)
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChatsScreen(store: Store, nav: Nav) {
    val scope = rememberCoroutineScope()
    var refreshing by remember { mutableStateOf(false) }
    var query by remember { mutableStateOf<String?>(null) }
    Column(Modifier.fillMaxSize()) {
        TopBar("Chats", store, nav) {
            RoundIcon(Icons.Rounded.Search, "Search") { query = if (query == null) "" else null }
            Spacer(Modifier.width(8.dp))
            RoundIcon(Icons.Rounded.PersonAdd, "Add friends", store.requests.size) { nav.addFriends = true }
            Spacer(Modifier.width(8.dp))
            RoundIcon(Icons.Rounded.Edit, "New chat") { nav.newChat = true }
        }
        query?.let { q ->
            SearchField(q, "Search chats") { query = it }
        }
        if (!store.homeLoaded) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                val err = store.homeError
                if (err != null) Text(err, color = RC.Muted, modifier = Modifier.padding(24.dp))
                else CircularProgressIndicator(color = RC.Accent, strokeWidth = 2.dp)
            }
            return
        }
        PullToRefreshBox(refreshing, { refreshing = true; scope.launch { store.loadHome(); refreshing = false } }, Modifier.fillMaxSize()) {
            val rows = store.chats.filter { query.isNullOrBlank() || it.title.contains(query!!, ignoreCase = true) }
            LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 110.dp)) {
                val byAuthor = store.storiesByAuthor()
                if (byAuthor.isNotEmpty() && query == null) item {
                    LazyRow(contentPadding = PaddingValues(horizontal = 12.dp), horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.padding(top = 4.dp, bottom = 10.dp)) {
                        items(byAuthor, key = { it.first.id }) { (p, list) ->
                            val unseen = list.any { it.id !in store.seenStories }
                            Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.width(68.dp).clip(CircleShape).clickable { nav.story = p.id }) {
                                Avatar(p, 54.dp, ring = unseen, seenRing = !unseen)
                                Text(if (p.id == store.uid) "You" else p.name, color = if (unseen) RC.Text else RC.Muted, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 4.dp))
                            }
                        }
                    }
                }
                if (rows.isEmpty()) item {
                    Column(Modifier.fillMaxWidth().padding(40.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("👋", fontSize = 40.sp)
                        Text(if (query != null) "No chats match." else "No chats yet", color = RC.Text, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 8.dp))
                        if (query == null) TextButton({ nav.addFriends = true }) { Text("Add friends", color = RC.Accent, fontWeight = FontWeight.Bold) }
                    }
                }
                items(rows, key = { it.id }) { c -> ChatRowView(store, nav, c) }
            }
        }
    }
}

@Composable
fun SearchField(value: String, hint: String, onChange: (String) -> Unit) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 4.dp).clip(CircleShape).background(RC.Surface).padding(horizontal = 14.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        Icon(Icons.Rounded.Search, null, tint = RC.Muted, modifier = Modifier.size(18.dp))
        Spacer(Modifier.width(8.dp))
        Box(Modifier.weight(1f)) {
            if (value.isEmpty()) Text(hint, color = RC.Muted, fontSize = 15.sp)
            androidx.compose.foundation.text.BasicTextField(value, onChange, singleLine = true,
                textStyle = androidx.compose.ui.text.TextStyle(color = RC.Text, fontSize = 15.sp),
                cursorBrush = androidx.compose.ui.graphics.SolidColor(RC.Accent), modifier = Modifier.fillMaxWidth())
        }
    }
}

/** One chat. Swipe right to reply with the camera, hold for their card. */
@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun ChatRowView(store: Store, nav: Nav, c: ChatRow) {
    val haptic = LocalHapticFeedback.current
    val scope = rememberCoroutineScope()
    val drag = remember { Animatable(0f) }
    val threshold = 180f
    Box(Modifier.fillMaxWidth()) {
        Row(Modifier.matchParentSize().padding(start = 22.dp).alpha((drag.value / threshold).coerceIn(0f, 1f)), verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Rounded.CameraAlt, null, tint = RC.Accent)
            Text("  Reply with a Flick", color = RC.Accent, fontWeight = FontWeight.Bold, fontSize = 14.sp)
        }
        Column(
            Modifier.offset { IntOffset(drag.value.roundToInt(), 0) }.background(RC.Bg)
                .pointerInput(c.id) {
                    detectHorizontalDragGestures(
                        onDragEnd = {
                            scope.launch {
                                if (drag.value > threshold) { haptic.performHapticFeedback(HapticFeedbackType.LongPress); nav.camera(c.id) }
                                drag.animateTo(0f)
                            }
                        },
                        onHorizontalDrag = { _, d -> scope.launch { drag.snapTo((drag.value + d).coerceIn(0f, threshold * 1.4f)) } },
                    )
                }
                .combinedClickable(
                    onClick = { nav.chat = c.id },
                    onLongClick = { haptic.performHapticFeedback(HapticFeedbackType.LongPress); if (c.otherId != null) nav.friendCard = c.otherId },
                ),
        ) {
            Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                Avatar(store.profile(c.otherId), 50.dp)
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f)) {
                    Text(c.title, color = RC.Text, fontWeight = FontWeight.SemiBold, fontSize = 16.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 3.dp)) {
                        val color = if (c.flick) RC.Flick else RC.Chat
                        when (c.status) {
                            StatusKind.None -> {}
                            StatusKind.NewFlick, StatusKind.NewChat -> StatusIcon(color, sent = false, filled = true)
                            StatusKind.Received -> StatusIcon(color, sent = false, filled = false)
                            StatusKind.Delivered -> StatusIcon(color, sent = true, filled = true)
                            StatusKind.Opened -> StatusIcon(color, sent = true, filled = false)
                        }
                        if (c.status != StatusKind.None) Spacer(Modifier.width(6.dp))
                        Text(c.label, color = if (c.isNew) color else RC.Muted, fontSize = 13.sp, fontWeight = if (c.isNew) FontWeight.Bold else FontWeight.Normal)
                        if (c.at != null) Text(" · " + ago(c.at), color = RC.Faint, fontSize = 13.sp)
                    }
                }
                if (c.sparkDays > 0) Text((if (c.sparkEnding) "⏳" else "🔥") + c.sparkDays, color = if (c.sparkEnding) RC.Flick else Color16, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
            }
            Box(Modifier.padding(start = 78.dp).fillMaxWidth().height(1.dp).background(RC.Line))
        }
    }
}

private val Color16 = androidx.compose.ui.graphics.Color(0xFFD1D1D6)
