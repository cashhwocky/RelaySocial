package com.relay.next.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.relay.next.data.Profile

object RC {
    val Bg = Color(0xFF000000)
    val Surface = Color(0xFF121214)
    val Raised = Color(0xFF1C1C1F)
    val Line = Color(0xFF232327)
    val Text = Color(0xFFFFFFFF)
    val Muted = Color(0xFF8E8E93)
    val Accent = Color(0xFFB79CFF)
    val Flick = Color(0xFFFF4F7A)
    val Chat = Color(0xFF4C9BFF)
    val Mine = Color(0xFF3B82F6)
    val Spark = Color(0xFFFFB547)
    val Ring = Brush.linearGradient(listOf(Color(0xFFFF4F7A), Color(0xFFFFB547)))
}

@Composable
fun RelayTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = RC.Text, onPrimary = RC.Bg, background = RC.Bg, surface = RC.Surface,
            onBackground = RC.Text, onSurface = RC.Text, secondary = RC.Accent,
        ),
        typography = Typography(
            headlineLarge = TextStyle(fontSize = 28.sp, fontWeight = FontWeight.Black),
            titleMedium = TextStyle(fontSize = 16.sp, fontWeight = FontWeight.Bold),
            bodyMedium = TextStyle(fontSize = 15.sp),
            labelSmall = TextStyle(fontSize = 12.sp),
        ),
        content = content,
    )
}

private fun hexColor(s: String?, fallback: Color): Color = try {
    if (s != null && Regex("^#[0-9a-fA-F]{6}$").matches(s)) Color(android.graphics.Color.parseColor(s)) else fallback
} catch (_: Exception) { fallback }

/** The person's Relay avatar colors, drawn as a simple face. */
@Composable
fun Avatar(p: Profile?, size: Dp, modifier: Modifier = Modifier, ring: Boolean = false) {
    val a = p?.avatar
    val bg = hexColor(a?.optString("background"), Color(0xFF594674))
    val skin = hexColor(a?.optString("skin"), Color(0xFFC68E6A))
    val hair = hexColor(a?.optString("hair"), Color(0xFF332424))
    val shirt = hexColor(a?.optString("shirt"), Color(0xFFA68DF2))
    val inner = @Composable {
        Canvas(Modifier.size(size).clip(CircleShape).background(bg)) {
            val w = this.size.width
            drawOval(shirt, Offset(w * 0.14f, w * 0.72f), Size(w * 0.72f, w * 0.6f))
            drawCircle(skin, w * 0.25f, Offset(w * 0.5f, w * 0.46f))
            drawArc(hair, 180f, 180f, true, Offset(w * 0.24f, w * 0.18f), Size(w * 0.52f, w * 0.42f))
            drawCircle(Color(0xFF231B22), w * 0.025f, Offset(w * 0.42f, w * 0.48f))
            drawCircle(Color(0xFF231B22), w * 0.025f, Offset(w * 0.58f, w * 0.48f))
            drawArc(Color(0xFF7A3B3B), 20f, 140f, false, Offset(w * 0.42f, w * 0.48f), Size(w * 0.16f, w * 0.1f), style = Stroke(w * 0.025f))
        }
    }
    if (ring) Box(modifier.border(2.5.dp, RC.Ring, CircleShape).padding(4.dp)) { inner() }
    else Box(modifier) { inner() }
}

fun ago(i: java.time.Instant?): String {
    if (i == null) return ""
    val s = (System.currentTimeMillis() - i.toEpochMilli()) / 1000
    return when {
        s < 60 -> "now"
        s < 3600 -> "${s / 60}m"
        s < 86400 -> "${s / 3600}h"
        s < 7 * 86400 -> "${s / 86400}d"
        else -> "${s / (7 * 86400)}w"
    }
}
