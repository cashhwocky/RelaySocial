package com.relay.next.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.relay.next.data.Profile

/** Relay Violet: dark gray, one violet accent, red for Flicks, blue for chats. */
object RC {
    val Bg = Color(0xFF1C1C1E)
    val Surface = Color(0xFF2C2C2E)
    val Raised = Color(0xFF2C2C2E)
    val Pressed = Color(0xFF3A3A3C)
    val Line = Color(0xFF2C2C2E)
    val Text = Color(0xFFFFFFFF)
    val Muted = Color(0xFF9A9AA0)
    val Faint = Color(0xFF6E6E73)
    val Accent = Color(0xFFA78BFA)
    val OnAccent = Color(0xFF111111)
    val Flick = Color(0xFFFF3B5C)
    val Chat = Color(0xFF2F9BFF)
    val Mine = Accent
    val Spark = Color(0xFFFFB547)
    val Ring = Brush.sweepGradient(listOf(Color(0xFFA78BFA), Color(0xFFFF3B5C), Color(0xFFFFB547), Color(0xFFA78BFA)))
}

@Composable
fun RelayTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = RC.Accent, onPrimary = RC.OnAccent, background = RC.Bg, surface = RC.Bg,
            onBackground = RC.Text, onSurface = RC.Text, secondary = RC.Accent, surfaceContainerLow = RC.Surface,
        ),
        typography = Typography(
            headlineLarge = TextStyle(fontSize = 28.sp, fontWeight = FontWeight.Black),
            titleMedium = TextStyle(fontSize = 16.sp, fontWeight = FontWeight.SemiBold),
            bodyMedium = TextStyle(fontSize = 15.sp),
            labelSmall = TextStyle(fontSize = 12.sp),
        ),
        content = content,
    )
}

fun avatarColor(p: Profile?): Color = try {
    val s = p?.avatar?.optString("background").orEmpty()
    if (Regex("^#[0-9a-fA-F]{6}$").matches(s)) Color(android.graphics.Color.parseColor(s)) else RC.Accent
} catch (_: Exception) { RC.Accent }

/** The person's real Relay avatar. */
@Composable
fun Avatar(p: Profile?, size: Dp, modifier: Modifier = Modifier, ring: Boolean = false, seenRing: Boolean = false) {
    val ctx = LocalContext.current
    val px = with(LocalDensity.current) { size.roundToPx() }.coerceAtLeast(24)
    val key = (p?.avatar?.toString() ?: "{}")
    val img by produceState<ImageBitmap?>(Avatars.cached(key, px), key, px) { if (value == null) value = Avatars.bitmap(ctx, p?.avatar, px) }
    val inner = @Composable {
        Box(Modifier.size(size).clip(CircleShape).background(avatarColor(p))) {
            val bmp = img
            if (bmp != null) Image(bmp, p?.name, Modifier.size(size))
            else SimpleFace(p, size)
        }
    }
    when {
        ring -> Box(modifier.border(2.5.dp, RC.Ring, CircleShape).padding(3.5.dp)) { inner() }
        seenRing -> Box(modifier.border(2.dp, RC.Pressed, CircleShape).padding(3.5.dp)) { inner() }
        else -> Box(modifier) { inner() }
    }
}

@Composable
private fun SimpleFace(p: Profile?, size: Dp) {
    val a = p?.avatar
    fun c(k: String, d: Long) = try { val s = a?.optString(k).orEmpty(); if (Regex("^#[0-9a-fA-F]{6}$").matches(s)) Color(android.graphics.Color.parseColor(s)) else Color(d) } catch (_: Exception) { Color(d) }
    val skin = c("skin", 0xFFC68E6A); val hair = c("hair", 0xFF332424); val shirt = c("shirt", 0xFFA68DF2)
    Canvas(Modifier.size(size)) {
        val w = this.size.width
        drawOval(shirt, Offset(w * 0.14f, w * 0.72f), Size(w * 0.72f, w * 0.6f))
        drawCircle(skin, w * 0.25f, Offset(w * 0.5f, w * 0.46f))
        drawArc(hair, 180f, 180f, true, Offset(w * 0.24f, w * 0.18f), Size(w * 0.52f, w * 0.42f))
        drawCircle(Color(0xFF231B22), w * 0.025f, Offset(w * 0.42f, w * 0.48f))
        drawCircle(Color(0xFF231B22), w * 0.025f, Offset(w * 0.58f, w * 0.48f))
    }
}

/** Snapchat-style status icon: square for received, triangle for sent; filled when new. */
@Composable
fun StatusIcon(color: Color, sent: Boolean, filled: Boolean, size: Dp = 12.dp) {
    Canvas(Modifier.size(size)) {
        val w = this.size.width
        if (sent) {
            val path = Path().apply { moveTo(w * 0.1f, w * 0.05f); lineTo(w * 0.95f, w * 0.5f); lineTo(w * 0.1f, w * 0.95f); close() }
            if (filled) drawPath(path, color) else drawPath(path, color, style = Stroke(w * 0.16f))
        } else {
            val inset = if (filled) 0f else w * 0.08f
            if (filled) drawRoundRect(color, cornerRadius = androidx.compose.ui.geometry.CornerRadius(w * 0.2f))
            else drawRoundRect(color, Offset(inset, inset), Size(w - inset * 2, w - inset * 2), androidx.compose.ui.geometry.CornerRadius(w * 0.2f), style = Stroke(w * 0.16f))
        }
    }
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
