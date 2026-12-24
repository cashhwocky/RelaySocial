package com.relay.next.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.relay.next.RelayService
import com.relay.next.data.Store

data class Trophy(val emoji: String, val name: String, val earned: Boolean)

fun trophies(store: Store): List<Trophy> {
    val maxSpark = store.chats.maxOfOrNull { it.sparkDays } ?: 0
    return listOf(
        Trophy("👋", "First friend", store.friends.isNotEmpty()),
        Trophy("🔥", "3-day Spark", maxSpark >= 3),
        Trophy("💯", "30-day Spark", maxSpark >= 30),
        Trophy("📸", "Story poster", store.stories.any { it.authorId == store.uid }),
        Trophy("🎉", "5 friends", store.friends.size >= 5),
        Trophy("👑", "Squad (group chat)", store.chats.any { it.kind == "group" }),
        Trophy("🦋", "Social butterfly", store.friends.size >= 15),
        Trophy("🏆", "100-day Spark", maxSpark >= 100),
    )
}

/** Best friends = your longest Sparks, with Snapchat-style friend emojis. */
fun bestFriends(store: Store): List<Pair<String, String>> =
    store.chats.filter { it.otherId != null && it.sparkDays > 0 }.sortedByDescending { it.sparkDays }.take(3)
        .mapIndexed { i, c -> c.otherId!! to listOf("💛", "😊", "😎")[i] }

@Composable
fun ProfileScreen(store: Store, nav: Nav, onClose: () -> Unit) {
    BackHandler(onBack = onClose)
    val me = store.me
    val bg = avatarColor(me)
    Box(Modifier.fillMaxSize().background(RC.Bg)) {
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
            Box(Modifier.fillMaxWidth().height(230.dp).background(Brush.verticalGradient(listOf(bg, RC.Bg)))) {
                Avatar(me, 128.dp, Modifier.align(Alignment.BottomCenter).offset(y = 40.dp).border(5.dp, RC.Bg, CircleShape))
            }
            Spacer(Modifier.height(48.dp))
            Text(me?.name ?: "", color = RC.Text, fontSize = 28.sp, fontWeight = FontWeight.Black, modifier = Modifier.align(Alignment.CenterHorizontally))
            Text("@" + (me?.username ?: "") + "  ·  🔥 " + store.chats.count { it.sparkDays > 0 } + " Sparks", color = RC.Muted, modifier = Modifier.align(Alignment.CenterHorizontally))
            if (!me?.bio.isNullOrBlank()) Text(me!!.bio, color = RC.Text, textAlign = TextAlign.Center, modifier = Modifier.padding(24.dp, 8.dp).align(Alignment.CenterHorizontally))
            Row(Modifier.padding(16.dp, 14.dp, 16.dp, 0.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Stat2("${store.friends.size}", "Friends", Modifier.weight(1f))
                Stat2("${store.chats.maxOfOrNull { it.sparkDays } ?: 0}", "Best 🔥", Modifier.weight(1f))
                Stat2("${store.stories.count { it.authorId == store.uid }}", "Stories", Modifier.weight(1f))
            }
            Row(Modifier.padding(16.dp, 12.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Button({ nav.editProfile = true }, Modifier.weight(1f).height(48.dp), shape = CircleShape,
                    colors = ButtonDefaults.buttonColors(containerColor = RC.Accent, contentColor = RC.OnAccent)) { Text("Edit avatar & profile", fontWeight = FontWeight.Bold) }
                Box(Modifier.size(48.dp).clip(CircleShape).background(RC.Surface).clickable { nav.settings = true }, contentAlignment = Alignment.Center) {
                    Icon(Icons.Rounded.Settings, "Settings", tint = RC.Text)
                }
            }
            Section("TROPHIES")
            Row(Modifier.padding(horizontal = 16.dp).fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                trophies(store).take(8).chunked(4).let { rows ->
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        rows.forEach { r ->
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                r.forEach { t ->
                                    Column(Modifier.width(80.dp).clip(RoundedCornerShape(16.dp)).background(RC.Surface).padding(vertical = 10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                                        Text(if (t.earned) t.emoji else "🔒", fontSize = 26.sp)
                                        Text(t.name, color = if (t.earned) RC.Text else RC.Faint, fontSize = 10.sp, textAlign = TextAlign.Center, maxLines = 2, modifier = Modifier.padding(horizontal = 4.dp))
                                    }
                                }
                            }
                        }
                    }
                }
            }
            val best = bestFriends(store)
            if (best.isNotEmpty()) {
                Section("BEST FRIENDS")
                Row(Modifier.padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                    best.forEach { (id, emoji) ->
                        Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.clickable { nav.friendCard = id }) {
                            Box { Avatar(store.profile(id), 60.dp); Text(emoji, fontSize = 18.sp, modifier = Modifier.align(Alignment.BottomEnd)) }
                            Text(store.profile(id)?.name ?: "", color = RC.Text, fontSize = 12.sp, modifier = Modifier.padding(top = 4.dp))
                        }
                    }
                }
            }
            Spacer(Modifier.height(120.dp))
        }
        Box(Modifier.statusBarsPadding().padding(8.dp).size(42.dp).clip(CircleShape).background(RC.Bg.copy(alpha = 0.5f)).clickable(onClick = onClose), contentAlignment = Alignment.Center) {
            Icon(Icons.AutoMirrored.Rounded.ArrowBack, "Back", tint = RC.Text)
        }
    }
}

@Composable
private fun Section(t: String) = Text(t, color = RC.Faint, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp, modifier = Modifier.padding(16.dp, 18.dp, 16.dp, 8.dp))

@Composable
private fun Stat2(value: String, label: String, modifier: Modifier) {
    Column(modifier.clip(RoundedCornerShape(18.dp)).background(RC.Surface).padding(vertical = 12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, color = RC.Text, fontWeight = FontWeight.Black, fontSize = 22.sp)
        Text(label, color = RC.Muted, fontSize = 11.sp)
    }
}

@Composable
fun SettingsScreen(store: Store, onClose: () -> Unit) {
    BackHandler(onBack = onClose)
    val ctx = LocalContext.current
    val prefs = remember { ctx.getSharedPreferences("relay-settings", android.content.Context.MODE_PRIVATE) }
    var notify by remember { mutableStateOf(prefs.getBoolean("notify", true)) }
    Column(Modifier.fillMaxSize().background(RC.Bg).verticalScroll(rememberScrollState())) {
        Row(Modifier.statusBarsPadding().padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClose) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, "Back", tint = RC.Text) }
            Text("Settings", color = RC.Text, fontWeight = FontWeight.Bold, fontSize = 18.sp)
        }
        Group("NOTIFICATIONS") {
            SRow("Chats and Flicks", if (notify) "On · Relay stays connected in the background" else "Off") {
                Switch(notify, { notify = it; prefs.edit().putBoolean("notify", it).apply(); if (it) RelayService.start(ctx) else RelayService.stop(ctx) },
                    colors = SwitchDefaults.colors(checkedTrackColor = RC.Accent))
            }
        }
        Group("ACCOUNT") {
            SRow("Username", "@" + (store.me?.username ?: "")) {}
            SRow("Encryption", "Chats are end-to-end encrypted on this phone") {}
        }
        Group("ABOUT") {
            SRow("Relay", "Beta · made by Alex Desrosier") {}
        }
        TextButton({ RelayService.stop(ctx); store.logout(); onClose() }, Modifier.padding(16.dp)) { Text("Log out", color = RC.Flick, fontWeight = FontWeight.Bold, fontSize = 16.sp) }
    }
}

@Composable
private fun Group(title: String, content: @Composable ColumnScope.() -> Unit) {
    Text(title, color = RC.Faint, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp, modifier = Modifier.padding(20.dp, 16.dp, 20.dp, 6.dp))
    Column(Modifier.padding(horizontal = 14.dp).clip(RoundedCornerShape(18.dp)).background(RC.Surface), content = content)
}

@Composable
private fun SRow(title: String, sub: String, trailing: @Composable () -> Unit) {
    Row(Modifier.fillMaxWidth().padding(16.dp, 12.dp), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(title, color = RC.Text, fontWeight = FontWeight.SemiBold)
            Text(sub, color = RC.Muted, fontSize = 13.sp)
        }
        trailing()
    }
}
