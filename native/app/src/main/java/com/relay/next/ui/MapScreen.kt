package com.relay.next.ui

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.location.Location
import android.location.LocationManager
import android.util.LruCache
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.MyLocation
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.ColorMatrix
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.relay.next.data.Store
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL
import kotlin.math.*

private object Tiles {
    val cache = LruCache<String, ImageBitmap>(80)
    suspend fun get(z: Int, x: Int, y: Int): ImageBitmap? {
        val n = 1 shl z
        val xx = ((x % n) + n) % n
        if (y < 0 || y >= n) return null
        val key = "$z/$xx/$y"
        cache.get(key)?.let { return it }
        return withContext(Dispatchers.IO) {
            try {
                val c = URL("https://tile.openstreetmap.org/$key.png").openConnection() as HttpURLConnection
                c.setRequestProperty("User-Agent", "RelaySocial/1.0 (Android; github.com/cashhwocky/RelaySocial)")
                c.connectTimeout = 10000; c.readTimeout = 15000
                val bmp = c.inputStream.use { BitmapFactory.decodeStream(it) }?.asImageBitmap()
                if (bmp != null) cache.put(key, bmp)
                bmp
            } catch (_: Exception) { null }
        }
    }
}

private fun worldX(lng: Double, z: Int) = (lng + 180.0) / 360.0 * 256.0 * (1 shl z)
private fun worldY(lat: Double, z: Int): Double {
    val r = Math.toRadians(lat)
    return (1.0 - ln(tan(r) + 1.0 / cos(r)) / PI) / 2.0 * 256.0 * (1 shl z)
}

/** Darkened map tiles so it matches the app. */
private val DarkMap = ColorFilter.colorMatrix(ColorMatrix(floatArrayOf(
    -0.55f, -0.25f, -0.05f, 0f, 255f * 0.62f,
    -0.25f, -0.55f, -0.05f, 0f, 255f * 0.64f,
    -0.20f, -0.20f, -0.45f, 0f, 255f * 0.70f,
    0f, 0f, 0f, 1f, 0f,
)))

@SuppressLint("MissingPermission")
private fun lastLocation(ctx: Context): Location? {
    val lm = ctx.getSystemService(Context.LOCATION_SERVICE) as LocationManager
    return listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER, LocationManager.PASSIVE_PROVIDER)
        .mapNotNull { p -> try { lm.getLastKnownLocation(p) } catch (_: Exception) { null } }.maxByOrNull { it.time }
}

@Composable
fun MapScreen(store: Store, nav: Nav) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    fun hasPerm() = ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
    var granted by remember { mutableStateOf(hasPerm()) }
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { granted = hasPerm() }
    val prefs = remember { ctx.getSharedPreferences("relay-settings", Context.MODE_PRIVATE) }
    var ghost by remember { mutableStateOf(prefs.getBoolean("ghost", true)) }
    var zoom by remember { mutableIntStateOf(13) }
    var center by remember { mutableStateOf<Pair<Double, Double>?>(null) } // world px at current zoom

    LaunchedEffect(granted, ghost) {
        while (true) {
            if (granted) lastLocation(ctx)?.let { loc ->
                if (center == null) center = worldX(loc.longitude, zoom) to worldY(loc.latitude, zoom)
                try { store.shareSpot(loc.latitude, loc.longitude, !ghost) } catch (_: Exception) {}
            }
            try { store.loadSpots() } catch (_: Exception) {}
            delay(60000)
        }
    }
    LaunchedEffect(Unit) { if (!granted) ask.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)) }

    val mine = store.spots.firstOrNull { it.userId == store.uid }
    if (center == null && store.spots.isNotEmpty()) {
        val s = mine ?: store.spots.first()
        center = worldX(s.lng, zoom) to worldY(s.lat, zoom)
    }
    BoxWithConstraints(Modifier.fillMaxSize().background(Color(0xFF15181C))) {
        val density = LocalDensity.current
        val wPx = constraints.maxWidth.toFloat(); val hPx = constraints.maxHeight.toFloat()
        val (cx, cy) = center ?: (worldX(-73.9, zoom) to worldY(40.7, zoom))
        Box(Modifier.fillMaxSize().pointerInput(zoom) {
            detectDragGestures { _, d -> val c = center ?: (cx to cy); center = (c.first - d.x) to (c.second - d.y) }
        }) {
            // tiles
            val left = cx - wPx / 2; val top = cy - hPx / 2
            val tx0 = floor(left / 256).toInt(); val ty0 = floor(top / 256).toInt()
            val tx1 = floor((left + wPx) / 256).toInt(); val ty1 = floor((top + hPx) / 256).toInt()
            val tileDp = with(density) { 256f.toDp() }
            for (tx in tx0..tx1) for (ty in ty0..ty1) {
                key(zoom, tx, ty) {
                    val img by produceState<ImageBitmap?>(Tiles.cache.get("$zoom/${((tx % (1 shl zoom)) + (1 shl zoom)) % (1 shl zoom)}/$ty"), zoom, tx, ty) { if (value == null) value = Tiles.get(zoom, tx, ty) }
                    val ox = (tx * 256 - left).toFloat(); val oy = (ty * 256 - top).toFloat()
                    img?.let { Image(it, null, Modifier.offset { IntOffset(ox.roundToInt(), oy.roundToInt()) }.size(tileDp), contentScale = ContentScale.FillBounds, colorFilter = DarkMap) }
                }
            }
            // people
            store.spots.filter { it.sharing || it.userId == store.uid }.forEach { s ->
                val p = store.profile(s.userId) ?: return@forEach
                val x = (worldX(s.lng, zoom) - left).toFloat(); val y = (worldY(s.lat, zoom) - top).toFloat()
                val me = s.userId == store.uid
                Column(Modifier.offset { IntOffset((x - with(density) { 32.dp.toPx() }).roundToInt(), (y - with(density) { 40.dp.toPx() }).roundToInt()) }.width(64.dp)
                    .clickable { if (!me) nav.friendCard = s.userId }, horizontalAlignment = Alignment.CenterHorizontally) {
                    Avatar(p, if (me) 46.dp else 54.dp, Modifier.border(3.dp, if (me) RC.Accent else Color.White, CircleShape))
                    Text(if (me) (if (ghost) "You 👻" else "You") else p.name + " · " + ago(s.at), color = Color.White, fontSize = 10.sp, fontWeight = FontWeight.Bold, maxLines = 1,
                        modifier = Modifier.padding(top = 3.dp).clip(CircleShape).background(Color(0xCC1C1C1E)).padding(horizontal = 7.dp, vertical = 3.dp))
                }
            }
        }
        // top bar
        Row(Modifier.fillMaxWidth().statusBarsPadding().padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            Avatar(store.me, 36.dp, Modifier.clip(CircleShape).clickable { nav.me = true })
            Spacer(Modifier.width(10.dp))
            Text(if (ghost) "👻 Ghost mode on" else "📍 Sharing with friends", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp,
                modifier = Modifier.clip(CircleShape).background(if (ghost) RC.Surface else RC.Accent.copy(alpha = 0.85f)).clickable {
                    ghost = !ghost; prefs.edit().putBoolean("ghost", ghost).apply()
                    scope.launch { try { store.setGhost(ghost) } catch (_: Exception) {} }
                }.padding(horizontal = 14.dp, vertical = 9.dp))
        }
        if (!granted) Text("Allow location to see yourself on the map", color = Color.White, fontWeight = FontWeight.SemiBold,
            modifier = Modifier.align(Alignment.Center).clip(CircleShape).background(RC.Surface).clickable { ask.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)) }.padding(16.dp, 12.dp))
        Column(Modifier.align(Alignment.CenterEnd).padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            MapBtn(Icons.Rounded.Add) { if (zoom < 18) { center = center?.let { it.first * 2 to it.second * 2 }; zoom++ } }
            MapBtn(Icons.Rounded.Remove) { if (zoom > 3) { center = center?.let { it.first / 2 to it.second / 2 }; zoom-- } }
            MapBtn(Icons.Rounded.MyLocation) { (mine ?: return@MapBtn).let { center = worldX(it.lng, zoom) to worldY(it.lat, zoom) } }
        }
        Text("© OpenStreetMap", color = Color(0x88FFFFFF), fontSize = 9.sp, modifier = Modifier.align(Alignment.BottomEnd).navigationBarsPadding().padding(8.dp, 0.dp, 8.dp, 80.dp))
    }
}

@Composable
private fun MapBtn(icon: androidx.compose.ui.graphics.vector.ImageVector, onClick: () -> Unit) {
    Box(Modifier.size(44.dp).clip(CircleShape).background(RC.Surface).clickable(onClick = onClick), contentAlignment = Alignment.Center) {
        Icon(icon, null, tint = Color.White, modifier = Modifier.size(20.dp))
    }
}
