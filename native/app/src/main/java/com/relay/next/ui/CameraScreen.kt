package com.relay.next.ui

import android.Manifest
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.view.LifecycleCameraController
import androidx.camera.view.PreviewView
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import com.relay.next.data.Store
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import java.io.File

@Composable
fun CameraScreen(store: Store, nav: Nav) {
    val ctx = LocalContext.current
    var granted by remember { mutableStateOf(ContextCompat.checkSelfPermission(ctx, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) }
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted = it }
    LaunchedEffect(Unit) { if (!granted) ask.launch(Manifest.permission.CAMERA) }
    var shot by remember { mutableStateOf<Bitmap?>(null) }

    Box(Modifier.fillMaxSize().background(Color.Black)) {
        if (!granted) {
            Column(Modifier.align(Alignment.Center).padding(30.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Text("Relay needs the camera for Flicks", color = RC.Text, fontWeight = FontWeight.Bold)
                TextButton({ ask.launch(Manifest.permission.CAMERA) }) { Text("Allow camera", color = RC.Accent, fontWeight = FontWeight.Bold) }
            }
        } else if (shot == null) {
            LiveCamera(store, nav) { shot = it }
        } else {
            ShotPreview(store, nav, shot!!) { shot = null }
        }
    }
}

@Composable
private fun LiveCamera(store: Store, nav: Nav, onShot: (Bitmap) -> Unit) {
    val ctx = LocalContext.current
    val owner = LocalLifecycleOwner.current
    val controller = remember { LifecycleCameraController(ctx).apply { setEnabledUseCases(LifecycleCameraController.IMAGE_CAPTURE) } }
    var front by remember { mutableStateOf(false) }
    var flash by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    val press by animateFloatAsState(if (busy) 0.85f else 1f, label = "shutter")
    LaunchedEffect(front) { controller.cameraSelector = if (front) CameraSelector.DEFAULT_FRONT_CAMERA else CameraSelector.DEFAULT_BACK_CAMERA }
    LaunchedEffect(flash) { controller.imageCaptureFlashMode = if (flash) ImageCapture.FLASH_MODE_ON else ImageCapture.FLASH_MODE_OFF }
    DisposableEffect(owner) { controller.bindToLifecycle(owner); onDispose { controller.unbind() } }

    Box(Modifier.fillMaxSize()) {
        AndroidView({ PreviewView(it).apply { this.controller = controller; scaleType = PreviewView.ScaleType.FILL_CENTER } }, Modifier.fillMaxSize())
        Row(Modifier.fillMaxWidth().statusBarsPadding().padding(14.dp), verticalAlignment = Alignment.Top) {
            Avatar(store.me, 36.dp, Modifier.clip(CircleShape).clickable { nav.me = true })
            Spacer(Modifier.weight(1f))
            nav.cameraFor?.let { cid ->
                val title = store.chats.firstOrNull { it.id == cid }?.title ?: ""
                Text("Flick to $title", color = RC.Text, fontWeight = FontWeight.Bold, fontSize = 14.sp,
                    modifier = Modifier.clip(CircleShape).background(Color(0x66000000)).padding(horizontal = 14.dp, vertical = 8.dp))
                Spacer(Modifier.weight(1f))
            }
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                CamTool(Icons.Rounded.Cameraswitch, "Flip camera") { front = !front }
                CamTool(if (flash) Icons.Rounded.FlashOn else Icons.Rounded.FlashOff, "Flash") { flash = !flash }
            }
        }
        Box(
            Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = 96.dp).scale(press).size(82.dp)
                .border(6.dp, Color.White, CircleShape).clip(CircleShape)
                .clickable(enabled = !busy) {
                    busy = true
                    val f = File(ctx.cacheDir, "shot.jpg")
                    controller.takePicture(ImageCapture.OutputFileOptions.Builder(f).build(), ContextCompat.getMainExecutor(ctx),
                        object : ImageCapture.OnImageSavedCallback {
                            override fun onImageSaved(r: ImageCapture.OutputFileResults) {
                                busy = false
                                val bmp = decodeUpright(f, front)
                                if (bmp != null) onShot(bmp)
                            }
                            override fun onError(e: ImageCaptureException) { busy = false }
                        })
                },
        )
    }
}

private fun decodeUpright(f: File, mirror: Boolean): Bitmap? = try {
    val opts = BitmapFactory.Options().apply { inSampleSize = 2 }
    val raw = BitmapFactory.decodeFile(f.absolutePath, opts)
    val exif = androidx.exifinterface.media.ExifInterface(f.absolutePath)
    val deg = exif.rotationDegrees
    val m = Matrix().apply { postRotate(deg.toFloat()); if (mirror) postScale(-1f, 1f) }
    Bitmap.createBitmap(raw, 0, 0, raw.width, raw.height, m, true)
} catch (_: Throwable) { null }

@Composable
private fun CamTool(icon: ImageVector, desc: String, onClick: () -> Unit) {
    Box(Modifier.size(40.dp).clip(CircleShape).background(Color(0x55000000)).clickable(onClick = onClick), contentAlignment = Alignment.Center) {
        Icon(icon, desc, tint = Color.White, modifier = Modifier.size(21.dp))
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ShotPreview(store: Store, nav: Nav, bmp: Bitmap, onDiscard: () -> Unit) {
    val scope = rememberCoroutineScope()
    var picking by remember { mutableStateOf(false) }
    var sending by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val selected = remember { mutableStateListOf<String>().apply { nav.cameraFor?.let { add(it) } } }
    var toStory by remember { mutableStateOf(false) }
    var filter by remember { mutableIntStateOf(0) }
    var caption by remember { mutableStateOf("") }
    var editingText by remember { mutableStateOf(false) }
    var captionY by remember { mutableFloatStateOf(0.62f) }
    val ctx = LocalContext.current
    fun render(): Bitmap = burn(bmp, FILTERS[filter].second, caption, captionY)

    fun send() {
        sending = true; error = null
        scope.launch {
            try {
                val bytes = withContext(Dispatchers.Default) { ByteArrayOutputStream().also { render().compress(Bitmap.CompressFormat.JPEG, 86, it) }.toByteArray() }
                store.sendMedia(bytes, "image/jpeg", selected.toList(), toStory)
                picking = false; onDiscard(); nav.cameraFor = null; nav.tab = Tab.Chats
            } catch (e: Exception) { error = e.message }
            sending = false
        }
    }

    Box(Modifier.fillMaxSize()) {
        val cm = FILTERS[filter].second
        Image(bmp.asImageBitmap(), null, Modifier.fillMaxSize().pointerInput(Unit) {
            var acc = 0f
            detectHorizontalDragGestures(onDragStart = { acc = 0f }, onDragEnd = {
                if (kotlin.math.abs(acc) > 80f) filter = (filter + (if (acc < 0) 1 else -1) + FILTERS.size) % FILTERS.size
            }) { _, d -> acc += d }
        }, contentScale = ContentScale.Crop,
            colorFilter = cm?.let { androidx.compose.ui.graphics.ColorFilter.colorMatrix(androidx.compose.ui.graphics.ColorMatrix(it)) })
        if (caption.isNotBlank() || editingText) {
            BoxWithConstraints(Modifier.fillMaxSize()) {
                val h = constraints.maxHeight.toFloat()
                Box(Modifier.fillMaxWidth().offset(y = with(androidx.compose.ui.platform.LocalDensity.current) { (h * captionY).toDp() })
                    .background(Color(0x99000000)).pointerInput(Unit) { detectVerticalDragGestures { _, d -> captionY = (captionY + d / h).coerceIn(0.08f, 0.88f) } }
                    .clickable { editingText = true }.padding(vertical = 10.dp, horizontal = 16.dp), contentAlignment = Alignment.Center) {
                    if (editingText) {
                        val focus = remember { androidx.compose.ui.focus.FocusRequester() }
                        LaunchedEffect(Unit) { focus.requestFocus() }
                        androidx.compose.foundation.text.BasicTextField(caption, { caption = it.take(80) }, Modifier.fillMaxWidth().focusRequester(focus),
                            textStyle = androidx.compose.ui.text.TextStyle(color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.SemiBold, textAlign = androidx.compose.ui.text.style.TextAlign.Center),
                            cursorBrush = androidx.compose.ui.graphics.SolidColor(Color.White), singleLine = true,
                            keyboardActions = androidx.compose.foundation.text.KeyboardActions(onDone = { editingText = false }))
                    } else Text(caption, color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.SemiBold)
                }
            }
        }
        Row(Modifier.statusBarsPadding().padding(14.dp)) {
            CamTool(Icons.Rounded.Close, "Discard", onDiscard)
            Spacer(Modifier.weight(1f))
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                CamTool(Icons.Rounded.TextFields, "Add text") { editingText = !editingText }
                CamTool(Icons.Rounded.Download, "Save") {
                    scope.launch { val ok = withContext(Dispatchers.IO) { saveToGallery(ctx, render()) }; android.widget.Toast.makeText(ctx, if (ok) "Saved to Photos" else "Couldn't save", android.widget.Toast.LENGTH_SHORT).show() }
                }
            }
        }
        Text(FILTERS[filter].first, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp,
            modifier = Modifier.align(Alignment.TopCenter).statusBarsPadding().padding(top = 22.dp).clip(CircleShape).background(Color(0x55000000)).padding(horizontal = 12.dp, vertical = 6.dp))
        Row(Modifier.align(Alignment.BottomStart).navigationBarsPadding().padding(16.dp, 0.dp, 16.dp, 104.dp)) {
            Text("Story +", color = Color.White, fontWeight = FontWeight.Bold, modifier = Modifier.clip(CircleShape).background(if (toStory) RC.Accent else Color(0x66000000)).clickable { toStory = !toStory }.padding(horizontal = 16.dp, vertical = 12.dp))
        }
        Row(Modifier.align(Alignment.BottomEnd).navigationBarsPadding().padding(16.dp, 0.dp, 16.dp, 96.dp), verticalAlignment = Alignment.CenterVertically) {
            Row(Modifier.clip(CircleShape).background(RC.Accent).clickable { if ((selected.isNotEmpty() || toStory) && !picking) send() else picking = true }.padding(horizontal = 20.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(if (selected.isNotEmpty()) "Send" else "Send to", color = RC.OnAccent, fontWeight = FontWeight.Bold)
                Spacer(Modifier.width(8.dp))
                Icon(Icons.AutoMirrored.Rounded.Send, null, tint = RC.OnAccent, modifier = Modifier.size(18.dp))
            }
        }
    }
    if (picking) ModalBottomSheet({ picking = false }, containerColor = RC.Bg) {
        Column(Modifier.fillMaxWidth().navigationBarsPadding()) {
            Text("Send to…", color = RC.Text, fontWeight = FontWeight.Bold, fontSize = 18.sp, modifier = Modifier.padding(horizontal = 20.dp, vertical = 6.dp))
            LazyColumn(Modifier.heightIn(max = 460.dp)) {
                item {
                    PickRow(on = toStory, onClick = { toStory = !toStory }) {
                        Box(Modifier.size(42.dp).clip(CircleShape).background(RC.Accent), contentAlignment = Alignment.Center) { Icon(Icons.Rounded.AutoAwesome, null, tint = RC.OnAccent) }
                        Spacer(Modifier.width(12.dp)); Text("My Story", color = RC.Text, fontWeight = FontWeight.SemiBold)
                    }
                }
                items(store.chats, key = { it.id }) { c ->
                    PickRow(on = c.id in selected, onClick = { if (c.id in selected) selected.remove(c.id) else selected.add(c.id) }) {
                        Avatar(store.profile(c.otherId), 42.dp)
                        Spacer(Modifier.width(12.dp)); Text(c.title, color = RC.Text, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
            error?.let { Text(it, color = RC.Flick, modifier = Modifier.padding(horizontal = 20.dp)) }
            Button({ send() }, enabled = !sending && (selected.isNotEmpty() || toStory), modifier = Modifier.fillMaxWidth().padding(16.dp).height(52.dp),
                shape = CircleShape, colors = ButtonDefaults.buttonColors(containerColor = RC.Accent, contentColor = RC.OnAccent)) {
                Text(if (sending) "Sending…" else "Send" + (if (selected.size + (if (toStory) 1 else 0) > 0) " (${selected.size + if (toStory) 1 else 0})" else ""), fontWeight = FontWeight.Bold)
            }
        }
    }
}

/** Lenses: color filters you swipe through on a Flick. */
private val FILTERS: List<Pair<String, FloatArray?>> = listOf(
    "Normal" to null,
    "Warm" to floatArrayOf(1.12f, 0f, 0f, 0f, 12f, 0f, 1.02f, 0f, 0f, 4f, 0f, 0f, 0.88f, 0f, -8f, 0f, 0f, 0f, 1f, 0f),
    "Cool" to floatArrayOf(0.9f, 0f, 0f, 0f, -6f, 0f, 1f, 0f, 0f, 2f, 0f, 0f, 1.15f, 0f, 12f, 0f, 0f, 0f, 1f, 0f),
    "Mono" to floatArrayOf(0.33f, 0.59f, 0.11f, 0f, 0f, 0.33f, 0.59f, 0.11f, 0f, 0f, 0.33f, 0.59f, 0.11f, 0f, 0f, 0f, 0f, 0f, 1f, 0f),
    "Vivid" to floatArrayOf(1.35f, -0.17f, -0.17f, 0f, 0f, -0.17f, 1.35f, -0.17f, 0f, 0f, -0.17f, -0.17f, 1.35f, 0f, 0f, 0f, 0f, 0f, 1f, 0f),
    "Vintage" to floatArrayOf(0.62f, 0.32f, 0.1f, 0f, 18f, 0.35f, 0.62f, 0.08f, 0f, 10f, 0.27f, 0.27f, 0.45f, 0f, 0f, 0f, 0f, 0f, 1f, 0f),
    "Violet" to floatArrayOf(1.05f, 0f, 0.08f, 0f, 10f, 0f, 0.92f, 0f, 0f, 0f, 0.1f, 0f, 1.18f, 0f, 18f, 0f, 0f, 0f, 1f, 0f),
)

private fun burn(src: Bitmap, matrix: FloatArray?, caption: String, y: Float): Bitmap {
    if (matrix == null && caption.isBlank()) return src
    val out = Bitmap.createBitmap(src.width, src.height, Bitmap.Config.ARGB_8888)
    val c = android.graphics.Canvas(out)
    val p = android.graphics.Paint(android.graphics.Paint.FILTER_BITMAP_FLAG)
    if (matrix != null) p.colorFilter = android.graphics.ColorMatrixColorFilter(android.graphics.ColorMatrix(matrix))
    c.drawBitmap(src, 0f, 0f, p)
    if (caption.isNotBlank()) {
        val ts = src.width * 0.052f
        val top = src.height * y
        c.drawRect(0f, top, src.width.toFloat(), top + ts * 2.1f, android.graphics.Paint().apply { color = 0x99000000.toInt() })
        val tp = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { color = android.graphics.Color.WHITE; textSize = ts; textAlign = android.graphics.Paint.Align.CENTER; isFakeBoldText = true }
        c.drawText(caption, src.width / 2f, top + ts * 1.42f, tp)
    }
    return out
}

private fun saveToGallery(ctx: android.content.Context, bmp: Bitmap): Boolean = try {
    val values = android.content.ContentValues().apply {
        put(android.provider.MediaStore.Images.Media.DISPLAY_NAME, "Relay_${System.currentTimeMillis()}.jpg")
        put(android.provider.MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
        if (android.os.Build.VERSION.SDK_INT >= 29) put(android.provider.MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Relay")
    }
    val uri = ctx.contentResolver.insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)!!
    ctx.contentResolver.openOutputStream(uri)!!.use { bmp.compress(Bitmap.CompressFormat.JPEG, 92, it) }
    true
} catch (_: Exception) { false }

@Composable
private fun PickRow(on: Boolean, onClick: () -> Unit, content: @Composable RowScope.() -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).padding(horizontal = 20.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        content()
        Spacer(Modifier.weight(1f))
        Box(Modifier.size(24.dp).clip(CircleShape).background(if (on) RC.Accent else RC.Surface), contentAlignment = Alignment.Center) {
            if (on) Icon(Icons.Rounded.Check, null, tint = RC.OnAccent, modifier = Modifier.size(16.dp))
        }
    }
}
