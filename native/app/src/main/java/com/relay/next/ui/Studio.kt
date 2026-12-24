package com.relay.next.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.relay.next.data.Profile
import com.relay.next.data.Store
import kotlinx.coroutines.launch
import org.json.JSONObject

private val PALETTES = mapOf(
    "skin" to listOf("#ffe0c7", "#f4d4b3", "#e5b28b", "#c68e6a", "#a66847", "#8d5a3b", "#70452e", "#4b3026"),
    "hair" to listOf("#17151a", "#332424", "#5a3a22", "#704434", "#a45e39", "#d7b884", "#f1e3c3", "#c0c0c8", "#ff6a3d", "#ff3d8b", "#7c4dff", "#3c8cff", "#2fe07f"),
    "eyeColor" to listOf("#2b222b", "#5a3a22", "#3c6cf0", "#2f8f5f", "#8a6a3a", "#6b6f7a"),
    "shirt" to listOf("#ff6a3d", "#ff3d8b", "#7c4dff", "#3c8cff", "#2fe07f", "#ffc93c", "#f4eee6", "#32303d", "#a68df2", "#85cbb1"),
    "background" to listOf("#ff8a65", "#ff3d8b", "#7c4dff", "#3c8cff", "#2f6f62", "#ffc93c", "#594674", "#30293e", "#a5573a", "#2d3d6b", "#a78bfa", "#8ef0b0"),
    "hatColor" to listOf("#ff6a3d", "#ff3d8b", "#7c4dff", "#3c8cff", "#2fe07f", "#ffc93c", "#f4eee6", "#17151a"),
)
private val OPTIONS = mapOf(
    "faceShape" to listOf("round", "oval", "square", "heart"),
    "hairStyle" to listOf("wave", "crop", "bun", "curls", "side", "buzz", "long", "afro", "braids", "spiky", "ponytail", "bald"),
    "eyes" to listOf("normal", "happy", "wink", "sleepy", "lashes", "wide"),
    "brows" to listOf("soft", "bold", "raised", "none"),
    "mouth" to listOf("smile", "grin", "open", "smirk", "neutral", "tongue"),
    "facialHair" to listOf("none", "stubble", "mustache", "beard", "goatee"),
    "glasses" to listOf("none", "round", "square", "sunnies", "star"),
    "hat" to listOf("none", "cap", "beanie", "bucket", "headband", "crown"),
    "earrings" to listOf("none", "studs", "hoops"),
    "outfit" to listOf("tee", "hoodie", "jacket", "jersey", "turtleneck"),
)
private val TABS = listOf(
    "Face" to listOf("skin" to "Skin", "faceShape" to "Face shape", "freckles" to "Freckles", "blush" to "Blush"),
    "Hair" to listOf("hairStyle" to "Style", "hair" to "Color"),
    "Eyes" to listOf("eyes" to "Eyes", "eyeColor" to "Eye color", "brows" to "Brows", "glasses" to "Glasses"),
    "Mouth" to listOf("mouth" to "Mouth", "facialHair" to "Facial hair"),
    "Outfit" to listOf("outfit" to "Outfit", "shirt" to "Color"),
    "Extras" to listOf("hat" to "Hat", "hatColor" to "Hat color", "earrings" to "Earrings", "background" to "Background"),
)

/** Full-screen profile + avatar editor with a live preview. */
@Composable
fun ProfileEditor(store: Store, onClose: () -> Unit) {
    BackHandler(onBack = onClose)
    val me = store.me ?: return
    val scope = rememberCoroutineScope()
    var cfg by remember { mutableStateOf(JSONObject((me.avatar ?: JSONObject()).toString())) }
    var name by remember { mutableStateOf(me.displayName) }
    var bio by remember { mutableStateOf(me.bio) }
    var tab by remember { mutableIntStateOf(0) }
    var saving by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    fun set(k: String, v: Any) { cfg = JSONObject(cfg.toString()).put(k, v) }
    val preview = me.copy(avatar = cfg)

    Column(Modifier.fillMaxSize().background(RC.Bg)) {
        Row(Modifier.fillMaxWidth().statusBarsPadding().padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClose) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, "Back", tint = RC.Text) }
            Text("Edit profile", color = RC.Text, fontWeight = FontWeight.Bold, fontSize = 18.sp, modifier = Modifier.weight(1f))
            Button({
                saving = true; error = null
                scope.launch { try { store.updateProfile(name.ifBlank { me.username }, bio, cfg); onClose() } catch (e: Exception) { error = e.message }; saving = false }
            }, enabled = !saving, shape = CircleShape, colors = ButtonDefaults.buttonColors(containerColor = RC.Accent, contentColor = RC.OnAccent)) {
                Text(if (saving) "Saving…" else "Save", fontWeight = FontWeight.Bold)
            }
        }
        Box(Modifier.fillMaxWidth().padding(vertical = 8.dp), contentAlignment = Alignment.Center) { Avatar(preview, 170.dp) }
        error?.let { Text(it, color = RC.Flick, modifier = Modifier.padding(horizontal = 16.dp)) }
        Row(Modifier.padding(horizontal = 14.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Field(name, "Display name", Modifier.weight(1f)) { name = it.take(40) }
        }
        Field(bio, "Bio", Modifier.padding(14.dp, 8.dp)) { bio = it.take(150) }
        LazyRow(contentPadding = PaddingValues(horizontal = 12.dp), horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.padding(vertical = 6.dp)) {
            items(TABS.size) { i ->
                val on = i == tab
                Text(TABS[i].first, color = if (on) RC.OnAccent else RC.Text, fontWeight = FontWeight.Bold, fontSize = 13.sp,
                    modifier = Modifier.clip(CircleShape).background(if (on) RC.Accent else RC.Surface).clickable { tab = i }.padding(horizontal = 14.dp, vertical = 8.dp))
            }
        }
        Column(Modifier.weight(1f).fillMaxWidth()) {
            LazyVerticalGrid(GridCells.Fixed(4), contentPadding = PaddingValues(12.dp, 4.dp, 12.dp, 24.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                for ((key, label) in TABS[tab].second) {
                    item(span = { androidx.compose.foundation.lazy.grid.GridItemSpan(4) }) {
                        Text(label.uppercase(), color = RC.Faint, fontSize = 11.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 8.dp))
                    }
                    when {
                        key == "freckles" || key == "blush" -> items(listOf(false, true)) { v ->
                            Choice(cfg.optBoolean(key) == v, { set(key, v) }) { Text(if (v) "On" else "Off", color = RC.Text, fontWeight = FontWeight.SemiBold) }
                        }
                        PALETTES.containsKey(key) -> items(PALETTES.getValue(key)) { c ->
                            val on = cfg.optString(key) == c
                            Box(Modifier.aspectRatio(1f).clip(CircleShape).background(hex(c)).then(if (on) Modifier.border(3.dp, RC.Text, CircleShape) else Modifier).clickable { set(key, c) })
                        }
                        else -> items(OPTIONS.getValue(key)) { opt ->
                            Choice(cfg.optString(key, OPTIONS.getValue(key).first()) == opt, { set(key, opt) }) {
                                Avatar(preview.copy(avatar = JSONObject(cfg.toString()).put(key, opt)), 64.dp)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun Choice(on: Boolean, onClick: () -> Unit, content: @Composable BoxScope.() -> Unit) {
    Box(
        Modifier.aspectRatio(1f).clip(RoundedCornerShape(16.dp)).background(RC.Surface)
            .then(if (on) Modifier.border(2.dp, RC.Accent, RoundedCornerShape(16.dp)) else Modifier).clickable(onClick = onClick),
        contentAlignment = Alignment.Center, content = content,
    )
}

@Composable
fun Field(value: String, hint: String, modifier: Modifier = Modifier, onChange: (String) -> Unit) {
    Box(modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(RC.Surface).padding(horizontal = 14.dp, vertical = 12.dp)) {
        if (value.isEmpty()) Text(hint, color = RC.Muted, fontSize = 15.sp)
        BasicTextField(value, onChange, Modifier.fillMaxWidth(), textStyle = TextStyle(color = RC.Text, fontSize = 15.sp), cursorBrush = SolidColor(RC.Accent))
    }
}

private fun hex(s: String) = try { Color(android.graphics.Color.parseColor(s)) } catch (_: Exception) { Color.Gray }
