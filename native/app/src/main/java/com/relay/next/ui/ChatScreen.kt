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
import androidx.compose.material.icons.rounded.Image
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
import androidx.compose.ui.graphics.asImageBitmap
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
    var selected by remember { mutableStateOf<Message?>(null) }
    var replyTo by remember { mutableStateOf<Message?>(null) }
    val pickPhoto = androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) scope.launch {
            try {
                val bytes = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { shrinkPhoto(ctx, uri) }
                store.sendPhoto(cid, bytes, "image/jpeg")
            } catch (e: Exception) { error = e.message }
        }
    }

    LaunchedEffect(cid) {
        while (true) {
            try { store.loadChat(cid); error = null } catch (e: Exception) { error = if (e.message == "DEVICE_LIMIT") null else e.message }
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
                SnapMessage(store, nav, m, showName, theirColor) { selected = m }
                if (m.id == lastMine) {
                    val seen = readAt != null && readAt >= m.createdAt
                    Text(if (seen) "Opened" else "Delivered", color = RC.Faint, fontSize = 11.sp, modifier = Modifier.padding(start = 16.dp, top = 2.dp))
                }
            }
            if (typers.isNotEmpty()) item { TypingPeek(store, typers.first()) }
        }
        error?.let { Text(it, color = RC.Flick, fontSize = 12.sp, modifier = Modifier.padding(horizontal = 16.dp)) }
        replyTo?.let { r ->
            Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp).clip(RoundedCornerShape(12.dp)).background(RC.Surface).padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.width(3.dp).height(30.dp).background(RC.Accent))
                Column(Modifier.weight(1f).padding(start = 8.dp)) {
                    Text("Replying to " + (if (r.senderId == store.uid) "yourself" else store.profile(r.senderId)?.name ?: ""), color = RC.Accent, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    Text(quoteText(r), color = RC.Muted, fontSize = 13.sp, maxLines = 1)
                }
                Text("✕", color = RC.Muted, modifier = Modifier.clickable { replyTo = null }.padding(8.dp))
            }
        }
        Row(Modifier.fillMaxWidth().navigationBarsPadding().padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(44.dp).clip(CircleShape).background(RC.Surface).clickable { nav.camera(cid) }, contentAlignment = Alignment.Center) {
                Icon(Icons.Rounded.CameraAlt, "Send a Flick", tint = RC.Text, modifier = Modifier.size(20.dp))
            }
            Spacer(Modifier.width(6.dp))
            Box(Modifier.size(44.dp).clip(CircleShape).background(RC.Surface).clickable { pickPhoto.launch(androidx.activity.result.PickVisualMediaRequest(androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia.ImageOnly)) }, contentAlignment = Alignment.Center) {
                Icon(Icons.Rounded.Image, "Send a photo", tint = RC.Text, modifier = Modifier.size(20.dp))
            }
            Spacer(Modifier.width(8.dp))
            Box(Modifier.weight(1f).clip(RoundedCornerShape(22.dp)).background(RC.Surface).padding(horizontal = 16.dp, vertical = 12.dp)) {
                if (draft.isEmpty()) Text("Send a chat", color = RC.Muted, fontSize = 15.sp)
                BasicTextField(draft, { draft = it.take(4000) }, Modifier.fillMaxWidth(),
                    textStyle = TextStyle(color = RC.Text, fontSize = 15.sp), cursorBrush = SolidColor(RC.Accent), maxLines = 5,
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
                    keyboardActions = KeyboardActions(onSend = { doSend(store, cid, withReply(store, replyTo, draft), scope, { draft = ""; replyTo = null }) { error = it } }))
            }
            AnimatedVisibility(draft.isNotBlank(), enter = fadeIn() + androidx.compose.animation.scaleIn(), exit = fadeOut() + androidx.compose.animation.scaleOut()) {
                Row {
                    Spacer(Modifier.width(8.dp))
                    Box(Modifier.size(44.dp).clip(CircleShape).background(RC.Accent).clickable { doSend(store, cid, withReply(store, replyTo, draft), scope, { draft = ""; replyTo = null }) { error = it } }, contentAlignment = Alignment.Center) {
                        Icon(Icons.AutoMirrored.Rounded.Send, "Send", tint = RC.OnAccent, modifier = Modifier.size(19.dp))
                    }
                }
            }
        }
    }
    selected?.let { m -> ReactionMenu(store, m, onReply = { replyTo = m }) { selected = null } }
}

@Composable
private fun ReactionMenu(store: Store, m: Message, onReply: () -> Unit, onClose: () -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    Box(Modifier.fillMaxSize().background(Color(0xAA000000)).clickable(onClick = onClose), contentAlignment = Alignment.Center) {
        Column(Modifier.padding(24.dp).fillMaxWidth()) {
            Text(quoteText(m), color = RC.Text, fontSize = 15.sp, maxLines = 4, modifier = Modifier.clip(RoundedCornerShape(16.dp)).background(RC.Surface).padding(14.dp))
            Spacer(Modifier.height(10.dp))
            Row(Modifier.fillMaxWidth().clip(CircleShape).background(RC.Surface).padding(horizontal = 10.dp, vertical = 6.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                for (e in listOf("❤️", "😂", "👍", "😮", "😢", "🔥")) {
                    val mine = store.reactions[m.id]?.get(store.uid) == e
                    Text(e, fontSize = 28.sp, modifier = Modifier.clip(CircleShape).background(if (mine) RC.Pressed else Color.Transparent).clickable {
                        scope.launch { try { store.react(m, e) } catch (_: Exception) {} }; onClose()
                    }.padding(6.dp))
                }
            }
            Spacer(Modifier.height(10.dp))
            Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(RC.Surface)) {
                MenuRow("↩  Reply") { onReply(); onClose() }
                if (m.kind == "text" && !m.locked) MenuRow("📋  Copy") {
                    (ctx.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText("message", m.body))
                    Toast.makeText(ctx, "Copied", Toast.LENGTH_SHORT).show(); onClose()
                }
            }
        }
    }
}

@Composable
private fun MenuRow(label: String, onClick: () -> Unit) {
    Text(label, color = RC.Text, fontWeight = FontWeight.SemiBold, fontSize = 15.sp, modifier = Modifier.fillMaxWidth().clickable(onClick = onClick).padding(16.dp, 14.dp))
}

private fun quoteText(m: Message): String = when {
    m.flick -> "📸 Flick"; m.kind == "image" -> "🖼 Photo"; m.kind == "video" -> "🎬 Video"; m.kind == "audio" -> "🎤 Voice note"
    else -> splitReply(m.body).second
}

/** Replies are sent as a quote line so every Relay app can read them: "↩ Name: snippet" then the text. */
private fun withReply(store: Store, r: Message?, text: String): String {
    if (r == null || text.isBlank()) return text
    val who = if (r.senderId == store.uid) "Me" else store.profile(r.senderId)?.name ?: "Them"
    return "↩ " + who + ": " + quoteText(r).replace("\n", " ").take(60) + "\n" + text
}

fun splitReply(body: String): Pair<String?, String> =
    if (body.startsWith("↩ ") && body.contains('\n')) body.substringBefore('\n').removePrefix("↩ ") to body.substringAfter('\n') else null to body

private fun shrinkPhoto(ctx: Context, uri: android.net.Uri): ByteArray {
    val src = ctx.contentResolver.openInputStream(uri)?.use { android.graphics.BitmapFactory.decodeStream(it) } ?: throw IllegalStateException("Couldn't open that photo.")
    val scale = minOf(1f, 1600f / maxOf(src.width, src.height))
    val bmp = if (scale < 1f) android.graphics.Bitmap.createScaledBitmap(src, (src.width * scale).toInt(), (src.height * scale).toInt(), true) else src
    return java.io.ByteArrayOutputStream().also { bmp.compress(android.graphics.Bitmap.CompressFormat.JPEG, 85, it) }.toByteArray()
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
    scope.launch { try { store.sendText(cid, text) } catch (e: Exception) { fail(if (e.message == "DEVICE_LIMIT") "Remove an old device to send encrypted chats" else e.message ?: "Couldn't send.") } }
}

/** Snapchat-style message: name label, then text beside a thin colored line. */
@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun SnapMessage(store: Store, nav: Nav, m: Message, showName: Boolean, theirColor: Color, onHold: () -> Unit) {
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
                m.kind == "text" -> Column(Modifier.combinedClickable(onClick = {}, onLongClick = { haptic.performHapticFeedback(HapticFeedbackType.LongPress); onHold() })) {
                    val (quote, text) = splitReply(m.body)
                    if (quote != null) Text(quote, color = RC.Muted, fontSize = 12.5.sp, maxLines = 1,
                        modifier = Modifier.padding(top = 2.dp).clip(RoundedCornerShape(8.dp)).background(RC.Surface).padding(horizontal = 8.dp, vertical = 5.dp))
                    Text(text, color = if (m.locked) RC.Faint else RC.Text.copy(alpha = if (m.pending) 0.55f else 1f), fontSize = 15.5.sp,
                        fontStyle = if (m.locked) FontStyle.Italic else FontStyle.Normal, lineHeight = 21.sp, modifier = Modifier.padding(vertical = 2.dp))
                }
                m.kind == "image" -> PhotoThumb(store, m, Modifier.combinedClickable(onClick = { nav.flick = m.copy(flick = false) }, onLongClick = { onHold() }))
                else -> MediaChip(store, nav, m)
            }
        }
        val rx = store.reactions[m.id]
        if (!rx.isNullOrEmpty()) {
            val counts = rx.values.groupingBy { it }.eachCount()
            Row(Modifier.padding(start = 12.dp, top = 3.dp).clip(CircleShape).background(RC.Surface).clickable(onClick = onHold).padding(horizontal = 9.dp, vertical = 4.dp)) {
                counts.forEach { (e, n) -> Text(e + (if (n > 1) " $n" else "") + "  ", fontSize = 13.sp, color = RC.Text) }
            }
        }
    }
}

@Composable
private fun PhotoThumb(store: Store, m: Message, modifier: Modifier) {
    var img by remember(m.id) { mutableStateOf<androidx.compose.ui.graphics.ImageBitmap?>(null) }
    LaunchedEffect(m.mediaPath) {
        val path = m.mediaPath ?: return@LaunchedEffect
        img = try { kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
            val f = store.media(path)
            val o = android.graphics.BitmapFactory.Options().apply { inSampleSize = 4 }
            android.graphics.BitmapFactory.decodeFile(f.absolutePath, o)?.asImageBitmap()
        } } catch (_: Exception) { null }
    }
    Box(modifier.padding(vertical = 3.dp).size(200.dp, 240.dp).clip(RoundedCornerShape(16.dp)).background(RC.Surface), contentAlignment = Alignment.Center) {
        val b = img
        if (b != null) androidx.compose.foundation.Image(b, "Photo", Modifier.fillMaxSize(), contentScale = androidx.compose.ui.layout.ContentScale.Crop)
        else Text("🖼", fontSize = 28.sp)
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
