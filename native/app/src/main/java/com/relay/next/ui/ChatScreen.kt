package com.relay.next.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.widget.Toast
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.*
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.CameraAlt
import androidx.compose.material.icons.rounded.Videocam
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.relay.next.data.Message
import com.relay.next.data.Store
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.time.ZoneId
import java.time.format.DateTimeFormatter

@Composable
fun ChatScreen(store: Store, nav: Nav, cid: String) {
    val row = store.chats.firstOrNull { it.id == cid }
    val list = store.messages[cid].orEmpty()
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var draft by remember { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }
    val listState = rememberLazyListState()
    val typers = store.typing[cid].orEmpty()

    LaunchedEffect(cid) {
        while (true) {
            try { store.loadChat(cid); error = null } catch (e: Exception) { error = e.message }
            delay(2000)
        }
    }
    LaunchedEffect(list.size, typers.size) { if (list.isNotEmpty()) listState.animateScrollToItem(list.size + (if (typers.isEmpty()) 0 else 1)) }
    LaunchedEffect(draft) { if (draft.isNotBlank()) store.setTyping(cid, true) }

    val other = store.profile(row?.otherId)
    val theirColor = avatarColor(other).let { if (it == RC.Accent) RC.Flick else it }

    Column(Modifier.fillMaxSize().background(RC.Bg).imePadding()) {
        Row(Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 8.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(40.dp).clip(CircleShape).clickable { nav.chat = null }, contentAlignment = Alignment.Center) {
                Icon(Icons.AutoMirrored.Rounded.ArrowBack, "Back", tint = RC.Text)
            }
            Row(Modifier.weight(1f).clip(RoundedCornerShape(20.dp)).clickable { row?.otherId?.let { nav.friendCard = it } }.padding(4.dp), verticalAlignment = Alignment.CenterVertically) {
                Avatar(other, 38.dp)
                Spacer(Modifier.width(10.dp))
                Column {
                    Text(row?.title ?: "Chat", color = RC.Text, fontWeight = FontWeight.Bold, fontSize = 16.sp, maxLines = 1)
                    val sub = when {
                        typers.isNotEmpty() -> "typing…"
                        (row?.sparkDays ?: 0) > 0 -> "🔥 ${row!!.sparkDays} day Spark"
                        else -> "@" + (other?.username ?: "")
                    }
                    Text(sub, color = if (typers.isNotEmpty()) RC.Accent else RC.Muted, fontSize = 12.sp)
                }
            }
            val soon = { Toast.makeText(ctx, "Calls are coming in the next build", Toast.LENGTH_SHORT).show() }
            RoundIcon(Icons.Rounded.Call, "Voice call", onClick = soon)
            Spacer(Modifier.width(8.dp))
            RoundIcon(Icons.Rounded.Videocam, "Video call", onClick = soon)
        }
        Box(Modifier.fillMaxWidth().height(1.dp).background(RC.Line))
        val readAt = store.othersRead[cid]
        val lastMine = list.lastOrNull { it.senderId == store.uid && !it.pending }?.id
        LazyColumn(Modifier.weight(1f).fillMaxWidth(), state = listState, contentPadding = PaddingValues(top = 6.dp, bottom = 12.dp)) {
            if (list.isEmpty()) item {
                Column(Modifier.fillMaxWidth().padding(top = 60.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Avatar(other, 120.dp)
                    Text("Say hi to ${row?.title ?: "your friend"} 👋", color = RC.Muted, modifier = Modifier.padding(top = 14.dp))
                }
            }
            itemsIndexed(list, key = { _, m -> m.id }) { i, m ->
                val prev = list.getOrNull(i - 1)
                val newDay = prev == null || day(prev) != day(m)
                if (newDay) DayLabel(m)
                val showName = newDay || prev?.senderId != m.senderId || java.time.Duration.between(prev.createdAt, m.createdAt).toMinutes() > 20
                SnapMessage(store, nav, m, showName, theirColor)
                if (m.id == lastMine) {
                    val seen = readAt != null && readAt >= m.createdAt
                    Text(if (seen) "Opened" else "Delivered", color = RC.Faint, fontSize = 11.sp, modifier = Modifier.padding(start = 16.dp, top = 2.dp))
                }
            }
            if (typers.isNotEmpty()) item { TypingPeek(store, typers.first()) }
        }
        error?.let { Text(it, color = RC.Flick, fontSize = 12.sp, modifier = Modifier.padding(horizontal = 16.dp)) }
        Row(Modifier.fillMaxWidth().navigationBarsPadding().padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(44.dp).clip(CircleShape).background(RC.Surface).clickable { nav.camera(cid) }, contentAlignment = Alignment.Center) {
                Icon(Icons.Rounded.CameraAlt, "Send a Flick", tint = RC.Text, modifier = Modifier.size(20.dp))
            }
            Spacer(Modifier.width(8.dp))
            Box(Modifier.weight(1f).clip(RoundedCornerShape(22.dp)).background(RC.Surface).padding(horizontal = 16.dp, vertical = 12.dp)) {
                if (draft.isEmpty()) Text("Send a chat", color = RC.Muted, fontSize = 15.sp)
                BasicTextField(draft, { draft = it.take(4000) }, Modifier.fillMaxWidth(),
                    textStyle = TextStyle(color = RC.Text, fontSize = 15.sp), cursorBrush = SolidColor(RC.Accent), maxLines = 5,
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
                    keyboardActions = KeyboardActions(onSend = { doSend(store, cid, draft, scope, { draft = "" }) { error = it } }))
            }
            AnimatedVisibility(draft.isNotBlank(), enter = fadeIn() + androidx.compose.animation.scaleIn(), exit = fadeOut() + androidx.compose.animation.scaleOut()) {
                Row {
                    Spacer(Modifier.width(8.dp))
                    Box(Modifier.size(44.dp).clip(CircleShape).background(RC.Accent).clickable { doSend(store, cid, draft, scope, { draft = "" }) { error = it } }, contentAlignment = Alignment.Center) {
                        Icon(Icons.AutoMirrored.Rounded.Send, "Send", tint = RC.OnAccent, modifier = Modifier.size(19.dp))
                    }
                }
            }
        }
    }
}

private fun day(m: Message) = m.createdAt.atZone(ZoneId.systemDefault()).toLocalDate()

@Composable
private fun DayLabel(m: Message) {
    val d = day(m)
    val today = java.time.LocalDate.now()
    val label = when (d) { today -> "TODAY"; today.minusDays(1) -> "YESTERDAY"; else -> d.format(DateTimeFormatter.ofPattern("EEE, MMM d")).uppercase() }
    Text(label, color = RC.Faint, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp,
        modifier = Modifier.fillMaxWidth().padding(top = 14.dp, bottom = 4.dp), textAlign = androidx.compose.ui.text.style.TextAlign.Center)
}

private fun doSend(store: Store, cid: String, text: String, scope: kotlinx.coroutines.CoroutineScope, clear: () -> Unit, fail: (String) -> Unit) {
    if (text.isBlank()) return
    clear()
    scope.launch { try { store.sendText(cid, text) } catch (e: Exception) { fail(e.message ?: "Couldn't send.") } }
}

/** Snapchat-style message: name label, then text beside a thin colored line. */
@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun SnapMessage(store: Store, nav: Nav, m: Message, showName: Boolean, theirColor: Color) {
    val mine = m.senderId == store.uid
    val color = if (mine) RC.Accent else theirColor
    val ctx = LocalContext.current
    val haptic = LocalHapticFeedback.current
    Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp)) {
        if (showName) Text(if (mine) "ME" else (store.profile(m.senderId)?.name ?: "FRIEND").uppercase(), color = color,
            fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 0.6.sp, modifier = Modifier.padding(top = 10.dp, bottom = 3.dp))
        Row(Modifier.height(IntrinsicSize.Min)) {
            Box(Modifier.width(2.dp).fillMaxHeight().background(color.copy(alpha = 0.55f)))
            Spacer(Modifier.width(10.dp))
            when {
                m.flick -> FlickChip(m, mine) { if (!mine && !m.openedByMe) nav.flick = m }
                m.kind == "text" && m.body.startsWith("⟦") -> Text("🎮 A game or extra from the old app", color = RC.Muted, fontStyle = FontStyle.Italic, fontSize = 15.sp, modifier = Modifier.padding(vertical = 2.dp))
                m.kind == "text" -> Text(m.body, color = if (m.locked) RC.Faint else RC.Text.copy(alpha = if (m.pending) 0.55f else 1f), fontSize = 15.5.sp,
                    fontStyle = if (m.locked) FontStyle.Italic else FontStyle.Normal, lineHeight = 21.sp,
                    modifier = Modifier.padding(vertical = 2.dp).combinedClickable(onClick = {}, onLongClick = {
                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        (ctx.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText("message", m.body))
                        Toast.makeText(ctx, "Copied", Toast.LENGTH_SHORT).show()
                    }))
                else -> MediaChip(store, nav, m)
            }
        }
    }
}

@Composable
private fun FlickChip(m: Message, mine: Boolean, onOpen: () -> Unit) {
    val red = RC.Flick
    val unopened = !mine && !m.openedByMe
    val pulse = rememberInfiniteTransition(label = "flick")
    val s by pulse.animateFloat(1f, if (unopened) 1.04f else 1f, infiniteRepeatable(tween(900), RepeatMode.Reverse), label = "s")
    Row(
        Modifier.padding(vertical = 3.dp).scale(s).clip(RoundedCornerShape(12.dp)).background(RC.Surface).clickable(enabled = unopened, onClick = onOpen)
            .padding(horizontal = 14.dp, vertical = 11.dp), verticalAlignment = Alignment.CenterVertically,
    ) {
        StatusIcon(red, sent = mine, filled = unopened || mine, size = 13.dp)
        Spacer(Modifier.width(9.dp))
        Text(when { mine -> "You sent a Flick"; unopened -> "Tap to view"; else -> "Opened" }, color = if (unopened) RC.Text else RC.Muted, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
    }
}

@Composable
private fun MediaChip(store: Store, nav: Nav, m: Message) {
    val label = when (m.kind) { "image" -> "🖼  Photo"; "video" -> "🎬  Video"; "audio" -> "🎤  Voice note"; else -> m.kind }
    Row(Modifier.padding(vertical = 3.dp).clip(RoundedCornerShape(12.dp)).background(RC.Surface)
        .clickable(enabled = m.kind == "image" || m.kind == "video") { nav.flick = m.copy(flick = false) }
        .padding(horizontal = 14.dp, vertical = 11.dp)) {
        Text(label, color = RC.Text, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
    }
}

/** Their avatar pops up at the bottom with a bouncing bubble while they type. */
@Composable
private fun TypingPeek(store: Store, who: String) {
    val t = rememberInfiniteTransition(label = "typing")
    Row(Modifier.padding(start = 14.dp, top = 10.dp), verticalAlignment = Alignment.Bottom) {
        Avatar(store.profile(who), 34.dp)
        Spacer(Modifier.width(6.dp))
        Row(Modifier.clip(RoundedCornerShape(16.dp)).background(RC.Surface).padding(horizontal = 12.dp, vertical = 10.dp)) {
            for (i in 0..2) {
                val y by t.animateFloat(0f, -4f, infiniteRepeatable(tween(420, delayMillis = i * 140), RepeatMode.Reverse), label = "d$i")
                Box(Modifier.offset(y = y.dp).padding(horizontal = 2.dp).size(6.dp).clip(CircleShape).background(RC.Muted))
            }
        }
    }
}
