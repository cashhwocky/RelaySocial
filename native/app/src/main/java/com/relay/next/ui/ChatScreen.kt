package com.relay.next.ui

import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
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
import androidx.compose.material.icons.rounded.Videocam
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalContext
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

@Composable
fun ChatScreen(store: Store, cid: String, onBack: () -> Unit) {
    val row = store.chats.firstOrNull { it.id == cid }
    val list = store.messages[cid].orEmpty()
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var draft by remember { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }
    val listState = rememberLazyListState()

    LaunchedEffect(cid) {
        while (true) {
            try { store.loadChat(cid); error = null } catch (e: Exception) { error = e.message }
            delay(2500)
        }
    }
    LaunchedEffect(list.size) { if (list.isNotEmpty()) listState.animateScrollToItem(list.size - 1) }

    Column(Modifier.fillMaxSize().background(RC.Bg).imePadding()) {
        Row(Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 8.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(40.dp).clip(CircleShape).clickable(onClick = onBack), contentAlignment = Alignment.Center) {
                Icon(Icons.AutoMirrored.Rounded.ArrowBack, "Back", tint = RC.Text)
            }
            Avatar(store.profile(row?.otherId), 38.dp)
            Spacer(Modifier.width(10.dp))
            Column(Modifier.weight(1f)) {
                Text(row?.title ?: "Chat", color = RC.Text, fontWeight = FontWeight.Bold, fontSize = 16.sp, maxLines = 1)
                if ((row?.sparkDays ?: 0) > 0) Text("⚡ ${row!!.sparkDays} day Spark", color = RC.Spark, fontSize = 12.sp)
            }
            val soon = { Toast.makeText(ctx, "Calls are coming in the next build", Toast.LENGTH_SHORT).show() }
            RoundIcon(Icons.Rounded.Call, "Voice call", soon)
            Spacer(Modifier.width(8.dp))
            RoundIcon(Icons.Rounded.Videocam, "Video call", soon)
        }
        Box(Modifier.fillMaxWidth().height(1.dp).background(RC.Line))
        LazyColumn(Modifier.weight(1f).fillMaxWidth(), state = listState, contentPadding = PaddingValues(vertical = 10.dp)) {
            items(list, key = { it.id }) { m -> Bubble(store, m) }
        }
        error?.let { Text(it, color = RC.Flick, fontSize = 12.sp, modifier = Modifier.padding(horizontal = 16.dp)) }
        Row(Modifier.fillMaxWidth().navigationBarsPadding().padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.weight(1f).clip(RoundedCornerShape(24.dp)).background(RC.Raised).padding(horizontal = 16.dp, vertical = 13.dp)) {
                if (draft.isEmpty()) Text("Message", color = RC.Muted, fontSize = 15.sp)
                BasicTextField(draft, { draft = it.take(4000) }, Modifier.fillMaxWidth(),
                    textStyle = TextStyle(color = RC.Text, fontSize = 15.sp), cursorBrush = SolidColor(RC.Text), maxLines = 5,
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
                    keyboardActions = KeyboardActions(onSend = { send(store, cid, draft, scope, { draft = "" }) { error = it } }))
            }
            if (draft.isNotBlank()) {
                Spacer(Modifier.width(8.dp))
                Box(Modifier.size(46.dp).clip(CircleShape).background(RC.Text).clickable { send(store, cid, draft, scope, { draft = "" }) { error = it } }, contentAlignment = Alignment.Center) {
                    Icon(Icons.AutoMirrored.Rounded.Send, "Send", tint = RC.Bg, modifier = Modifier.size(20.dp))
                }
            }
        }
    }
}

private fun send(store: Store, cid: String, text: String, scope: kotlinx.coroutines.CoroutineScope, clear: () -> Unit, fail: (String) -> Unit) {
    if (text.isBlank()) return
    clear()
    scope.launch { try { store.sendText(cid, text) } catch (e: Exception) { fail(e.message ?: "Couldn't send.") } }
}

@Composable
private fun Bubble(store: Store, m: Message) {
    val mine = m.senderId == store.uid
    val text = when {
        m.kind == "text" -> m.body
        m.flick -> if (mine) "📸 You sent a Flick" else "📸 Flick — open it in the current Relay app for now"
        m.kind == "image" -> "🖼 Photo"
        m.kind == "video" -> "🎬 Video"
        m.kind == "audio" -> "🎤 Voice note"
        else -> m.body.ifBlank { m.kind }
    }
    val special = text.startsWith("⟦")
    Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 3.dp), horizontalArrangement = if (mine) Arrangement.End else Arrangement.Start) {
        Box(
            Modifier.widthIn(max = 290.dp)
                .clip(RoundedCornerShape(20.dp, 20.dp, if (mine) 6.dp else 20.dp, if (mine) 20.dp else 6.dp))
                .background(if (mine) RC.Mine.copy(alpha = if (m.pending) 0.6f else 1f) else RC.Raised)
                .padding(horizontal = 14.dp, vertical = 9.dp),
        ) {
            Text(if (special) "🎮 Game or extra — open in the current Relay app" else text, color = if (m.locked) RC.Muted else RC.Text, fontSize = 15.sp,
                fontStyle = if (m.locked || special) FontStyle.Italic else FontStyle.Normal)
        }
    }
}
