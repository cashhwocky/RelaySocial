package com.relay.next.ui

import android.graphics.BitmapFactory
import android.net.Uri
import android.widget.VideoView
import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import com.relay.next.data.Message
import com.relay.next.data.Store
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

/** Loads a private media file and shows it full screen (photo or video). */
@Composable
private fun MediaView(store: Store, path: String?, kind: String?, onReady: () -> Unit = {}) {
    var file by remember(path) { mutableStateOf<File?>(null) }
    var img by remember(path) { mutableStateOf<ImageBitmap?>(null) }
    var failed by remember(path) { mutableStateOf<String?>(null) }
    LaunchedEffect(path) {
        if (path == null) { failed = "Nothing to show"; return@LaunchedEffect }
        try {
            val f = store.media(path)
            file = f
            if (kind != "video") img = withContext(Dispatchers.Default) { BitmapFactory.decodeFile(f.absolutePath)?.asImageBitmap() }
            onReady()
        } catch (e: Exception) { failed = e.message }
    }
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        when {
            failed != null -> Text(failed!!, color = RC.Muted)
            kind == "video" && file != null -> AndroidView({ c -> VideoView(c).apply { setVideoURI(Uri.fromFile(file)); setOnPreparedListener { it.isLooping = true; start() } } }, Modifier.fillMaxSize())
            img != null -> Image(img!!, null, Modifier.fillMaxSize(), contentScale = ContentScale.Fit)
            else -> CircularProgressIndicator(color = RC.Accent, strokeWidth = 2.dp)
        }
    }
}

@Composable
fun FlickViewer(store: Store, m: Message, onClose: () -> Unit) {
    BackHandler(onBack = onClose)
    LaunchedEffect(m.id) { if (m.flick) store.openFlick(m) }
    Box(Modifier.fillMaxSize().background(Color.Black).pointerInput(m.id) { detectTapGestures { onClose() } }) {
        MediaView(store, m.mediaPath, m.kind)
        Row(Modifier.statusBarsPadding().padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            Avatar(store.profile(m.senderId), 34.dp)
            Spacer(Modifier.width(10.dp))
            Column {
                Text(store.profile(m.senderId)?.name ?: "", color = Color.White, fontWeight = FontWeight.Bold)
                Text(ago(m.createdAt), color = Color(0xCCFFFFFF), fontSize = 12.sp)
            }
        }
        if (m.flick) Text("Tap to close", color = Color(0x99FFFFFF), fontSize = 12.sp, modifier = Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(20.dp))
    }
}

/** Stories: progress bars on top, tap right/left to skip, 5 seconds each, then the next friend. */
@Composable
fun StoryViewer(store: Store, authorId: String, onNext: (String) -> Unit, onClose: () -> Unit) {
    BackHandler(onBack = onClose)
    val groups = store.storiesByAuthor()
    val gi = groups.indexOfFirst { it.first.id == authorId }
    if (gi < 0) { LaunchedEffect(Unit) { onClose() }; return }
    val (author, list) = groups[gi]
    var index by remember(authorId) { mutableIntStateOf(list.indexOfFirst { it.id !in store.seenStories }.coerceAtLeast(0)) }
    val progress = remember(authorId, index) { Animatable(0f) }
    var ready by remember(authorId, index) { mutableStateOf(false) }
    val story = list.getOrNull(index)
    fun advance(d: Int) {
        val n = index + d
        when {
            n < 0 -> {}
            n < list.size -> index = n
            gi + 1 < groups.size -> onNext(groups[gi + 1].first.id)
            else -> onClose()
        }
    }
    LaunchedEffect(story?.id, ready) {
        if (story == null) return@LaunchedEffect
        store.viewStory(story)
        if (!ready && story.mediaPath != null) return@LaunchedEffect
        progress.animateTo(1f, tween(5000, easing = LinearEasing))
        advance(1)
    }
    Box(Modifier.fillMaxSize().background(Color.Black).pointerInput(authorId, index) {
        detectTapGestures { o -> if (o.x < size.width / 3f) advance(-1) else advance(1) }
    }) {
        if (story != null) {
            if (story.mediaPath != null) MediaView(store, story.mediaPath, story.mediaKind) { ready = true }
            else Box(Modifier.fillMaxSize().background(avatarColor(author)), contentAlignment = Alignment.Center) {
                Text(story.body, color = Color.White, fontSize = 28.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(30.dp))
            }
            if (story.body.isNotBlank() && story.mediaPath != null) Text(story.body, color = Color.White, fontSize = 17.sp, fontWeight = FontWeight.SemiBold,
                modifier = Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = 60.dp).clip(RoundedCornerShape(12.dp)).background(Color(0x88000000)).padding(horizontal = 14.dp, vertical = 8.dp))
        }
        Column(Modifier.statusBarsPadding().padding(10.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                list.forEachIndexed { i, _ ->
                    Box(Modifier.weight(1f).height(3.dp).clip(RoundedCornerShape(2.dp)).background(Color(0x55FFFFFF))) {
                        val f = when { i < index -> 1f; i == index -> progress.value; else -> 0f }
                        Box(Modifier.fillMaxHeight().fillMaxWidth(f).background(Color.White))
                    }
                }
            }
            Row(Modifier.padding(top = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                Avatar(author, 34.dp)
                Spacer(Modifier.width(10.dp))
                Text(if (author.id == store.uid) "My Story" else author.name, color = Color.White, fontWeight = FontWeight.Bold)
                Text("  " + ago(story?.createdAt), color = Color(0xBBFFFFFF), fontSize = 12.sp)
            }
        }
    }
}
