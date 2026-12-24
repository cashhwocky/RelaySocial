package com.relay.next.ui

import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.PersonAdd
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.relay.next.data.Store
import kotlinx.coroutines.launch

@Composable
fun StoriesScreen(store: Store, nav: Nav) {
    val groups = store.storiesByAuthor()
    Column(Modifier.fillMaxSize()) {
        TopBar("Stories", store, nav) { RoundIcon(Icons.Rounded.PersonAdd, "Add friends", store.requests.size) { nav.addFriends = true } }
        LazyVerticalGrid(GridCells.Fixed(2), contentPadding = PaddingValues(12.dp, 6.dp, 12.dp, 110.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                Column(
                    Modifier.clip(RoundedCornerShape(22.dp)).background(RC.Surface).clickable { nav.camera() }.padding(vertical = 22.dp).fillMaxWidth(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Box {
                        Avatar(store.me, 76.dp)
                        Box(Modifier.align(Alignment.BottomEnd).size(26.dp).clip(CircleShape).background(RC.Accent), contentAlignment = Alignment.Center) {
                            Icon(Icons.Rounded.Add, null, tint = RC.OnAccent, modifier = Modifier.size(18.dp))
                        }
                    }
                    Text("Add to Story", color = RC.Text, fontWeight = FontWeight.Bold, fontSize = 14.sp, modifier = Modifier.padding(top = 10.dp))
                }
            }
            items(groups, key = { it.first.id }) { (p, list) ->
                val unseen = list.any { it.id !in store.seenStories }
                Column(
                    Modifier.clip(RoundedCornerShape(22.dp))
                        .background(Brush.verticalGradient(listOf(avatarColor(p).copy(alpha = if (unseen) 0.35f else 0.12f), RC.Surface)))
                        .clickable { nav.story = p.id }.padding(vertical = 22.dp).fillMaxWidth(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Avatar(p, 76.dp, ring = unseen, seenRing = !unseen)
                    Text(if (p.id == store.uid) "My Story" else p.name, color = RC.Text, fontWeight = FontWeight.Bold, fontSize = 14.sp, modifier = Modifier.padding(top = 10.dp), maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(ago(list.last().createdAt) + " · " + list.size + (if (list.size == 1) " snap" else " snaps"), color = RC.Muted, fontSize = 12.sp)
                }
            }
            if (groups.isEmpty()) item(span = { GridItemSpan(2) }) {
                Text("No stories right now. Post one!", color = RC.Muted, textAlign = TextAlign.Center, modifier = Modifier.padding(24.dp))
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MeSheet(store: Store, nav: Nav, onDismiss: () -> Unit) {
    ModalBottomSheet(onDismissRequest = onDismiss, containerColor = RC.Bg) {
        Column(Modifier.fillMaxWidth().navigationBarsPadding().padding(24.dp, 0.dp, 24.dp, 24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Avatar(store.me, 130.dp)
            Text(store.me?.name ?: "", color = RC.Text, fontSize = 26.sp, fontWeight = FontWeight.Black, modifier = Modifier.padding(top = 12.dp))
            Text("@" + (store.me?.username ?: ""), color = RC.Muted)
            if (!store.me?.bio.isNullOrBlank()) Text(store.me!!.bio, color = RC.Text, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 8.dp))
            Row(Modifier.padding(top = 18.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Stat("${store.friends.size}", "Friends", Modifier.weight(1f))
                Stat("${store.chats.count { it.sparkDays > 0 }}", "Sparks 🔥", Modifier.weight(1f))
                Stat("${store.stories.count { it.authorId == store.uid }}", "Stories", Modifier.weight(1f))
            }
            Spacer(Modifier.height(18.dp))
            Button({ onDismiss(); nav.addFriends = true }, Modifier.fillMaxWidth().height(50.dp), shape = CircleShape,
                colors = ButtonDefaults.buttonColors(containerColor = RC.Accent, contentColor = RC.OnAccent)) { Text("Add friends", fontWeight = FontWeight.Bold) }
            Spacer(Modifier.height(8.dp))
            Button({ onDismiss(); store.logout() }, Modifier.fillMaxWidth().height(50.dp), shape = CircleShape,
                colors = ButtonDefaults.buttonColors(containerColor = RC.Surface, contentColor = RC.Flick)) { Text("Log out", fontWeight = FontWeight.Bold) }
            Text("Relay beta · chats are end-to-end encrypted", color = RC.Faint, fontSize = 12.sp, modifier = Modifier.padding(top = 14.dp))
        }
    }
}

@Composable
private fun Stat(value: String, label: String, modifier: Modifier) {
    Column(modifier.clip(RoundedCornerShape(18.dp)).background(RC.Surface).padding(vertical = 14.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, color = RC.Text, fontWeight = FontWeight.Black, fontSize = 22.sp)
        Text(label, color = RC.Muted, fontSize = 12.sp)
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AddFriendsSheet(store: Store, nav: Nav, onDismiss: () -> Unit) {
    val scope = rememberCoroutineScope()
    val ctx = LocalContext.current
    var name by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var note by remember { mutableStateOf<String?>(null) }
    ModalBottomSheet(onDismissRequest = onDismiss, containerColor = RC.Bg) {
        Column(Modifier.fillMaxWidth().navigationBarsPadding().padding(bottom = 20.dp)) {
            Text("Add friends", color = RC.Text, fontSize = 22.sp, fontWeight = FontWeight.Black, modifier = Modifier.padding(horizontal = 20.dp))
            Row(Modifier.padding(top = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.weight(1f)) { SearchField(name, "Username") { name = it.lowercase().trim() } }
                Button({
                    busy = true; note = null
                    scope.launch { try { note = "Request sent to " + store.addFriend(name); name = "" } catch (e: Exception) { note = e.message }; busy = false }
                }, enabled = !busy && name.length >= 3, modifier = Modifier.padding(end = 14.dp), shape = CircleShape,
                    colors = ButtonDefaults.buttonColors(containerColor = RC.Accent, contentColor = RC.OnAccent)) { Text("Add", fontWeight = FontWeight.Bold) }
            }
            note?.let { Text(it, color = RC.Muted, modifier = Modifier.padding(horizontal = 20.dp, vertical = 6.dp)) }
            if (store.requests.isNotEmpty()) {
                Text("ADDED ME", color = RC.Faint, fontSize = 12.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(20.dp, 16.dp, 20.dp, 6.dp))
                store.requests.forEach { r ->
                    val p = store.profile(r.from)
                    Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                        Avatar(p, 46.dp)
                        Column(Modifier.weight(1f).padding(start = 12.dp)) {
                            Text(p?.name ?: "Someone", color = RC.Text, fontWeight = FontWeight.SemiBold)
                            Text("@" + (p?.username ?: ""), color = RC.Muted, fontSize = 13.sp)
                        }
                        TextButton({ scope.launch { try { store.respond(r, false) } catch (_: Exception) {} } }) { Text("Ignore", color = RC.Muted) }
                        Button({ scope.launch { try { store.respond(r, true); Toast.makeText(ctx, "You're now friends 🎉", Toast.LENGTH_SHORT).show() } catch (e: Exception) { note = e.message } } },
                            shape = CircleShape, colors = ButtonDefaults.buttonColors(containerColor = RC.Accent, contentColor = RC.OnAccent)) { Text("Accept", fontWeight = FontWeight.Bold) }
                    }
                }
            }
            val suggestions = store.profiles.values.filter { it.id != store.uid && it.id !in store.friends && it.id !in store.outgoing && store.requests.none { r -> r.from == it.id } }.take(12)
            if (suggestions.isNotEmpty()) {
                Text("PEOPLE ON RELAY", color = RC.Faint, fontSize = 12.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(20.dp, 16.dp, 20.dp, 6.dp))
                suggestions.forEach { p ->
                    Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                        Avatar(p, 42.dp)
                        Column(Modifier.weight(1f).padding(start = 12.dp)) {
                            Text(p.name, color = RC.Text, fontWeight = FontWeight.SemiBold)
                            Text("@" + p.username, color = RC.Muted, fontSize = 13.sp)
                        }
                        TextButton({ scope.launch { try { note = "Request sent to " + store.addFriend(p.username) } catch (e: Exception) { note = e.message } } }) {
                            Text("+ Add", color = RC.Accent, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
    }
}

/** Hold a chat (or tap the header) for their card: big avatar, streak, quick actions. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FriendCardSheet(store: Store, nav: Nav, id: String, onDismiss: () -> Unit) {
    val p = store.profile(id)
    val scope = rememberCoroutineScope()
    val chat = store.chats.firstOrNull { it.otherId == id }
    ModalBottomSheet(onDismissRequest = onDismiss, containerColor = RC.Bg) {
        Column(Modifier.fillMaxWidth().navigationBarsPadding().padding(24.dp, 0.dp, 24.dp, 24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Box(Modifier.fillMaxWidth().height(150.dp).clip(RoundedCornerShape(28.dp)).background(Brush.verticalGradient(listOf(avatarColor(p), RC.Bg))), contentAlignment = Alignment.BottomCenter) {
                Avatar(p, 120.dp, Modifier.offset(y = 30.dp))
            }
            Spacer(Modifier.height(34.dp))
            Text(p?.name ?: "", color = RC.Text, fontSize = 26.sp, fontWeight = FontWeight.Black)
            Text("@" + (p?.username ?: ""), color = RC.Muted)
            if (!p?.bio.isNullOrBlank()) Text(p!!.bio, color = RC.Text, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 8.dp))
            if ((chat?.sparkDays ?: 0) > 0) Text("🔥 ${chat!!.sparkDays} day Spark" + if (chat.sparkEnding) " · ⏳ ending soon" else "", color = if (chat.sparkEnding) RC.Flick else RC.Spark,
                fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 10.dp))
            Row(Modifier.padding(top = 20.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Button({ scope.launch { try { val cid = store.chatWith(id); onDismiss(); nav.chat = cid } catch (_: Exception) {} } }, Modifier.weight(1f).height(50.dp), shape = CircleShape,
                    colors = ButtonDefaults.buttonColors(containerColor = RC.Accent, contentColor = RC.OnAccent)) { Text("Chat", fontWeight = FontWeight.Bold) }
                Button({ scope.launch { try { val cid = store.chatWith(id); onDismiss(); nav.camera(cid) } catch (_: Exception) {} } }, Modifier.weight(1f).height(50.dp), shape = CircleShape,
                    colors = ButtonDefaults.buttonColors(containerColor = RC.Surface, contentColor = RC.Text)) { Text("Send Flick", fontWeight = FontWeight.Bold) }
            }
            if (store.stories.any { it.authorId == id }) TextButton({ onDismiss(); nav.story = id }, Modifier.padding(top = 6.dp)) { Text("View story", color = RC.Accent, fontWeight = FontWeight.Bold) }
        }
    }
}

/** New chat or group: pick friends; 2+ people makes a group with a name. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NewChatSheet(store: Store, nav: Nav, onDismiss: () -> Unit) {
    val scope = rememberCoroutineScope()
    val picked = remember { mutableStateListOf<String>() }
    var name by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    ModalBottomSheet(onDismissRequest = onDismiss, containerColor = RC.Bg) {
        Column(Modifier.fillMaxWidth().navigationBarsPadding().padding(bottom = 12.dp)) {
            Text(if (picked.size > 1) "New group" else "New chat", color = RC.Text, fontSize = 22.sp, fontWeight = FontWeight.Black, modifier = Modifier.padding(horizontal = 20.dp))
            if (picked.size > 1) Field(name, "Group name (like the boys 🐐)", Modifier.padding(16.dp, 10.dp)) { name = it.take(40) }
            if (store.friends.isEmpty()) Text("Add friends first.", color = RC.Muted, modifier = Modifier.padding(20.dp))
            androidx.compose.foundation.lazy.LazyColumn(Modifier.heightIn(max = 420.dp)) {
                items(store.friends.size) { i ->
                    val id = store.friends[i]; val p = store.profile(id); val on = id in picked
                    Row(Modifier.fillMaxWidth().clickable { if (on) picked.remove(id) else picked.add(id) }.padding(horizontal = 20.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                        Avatar(p, 44.dp)
                        Text(p?.name ?: "", color = RC.Text, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f).padding(start = 12.dp))
                        Box(Modifier.size(24.dp).clip(CircleShape).background(if (on) RC.Accent else RC.Surface))
                    }
                }
            }
            error?.let { Text(it, color = RC.Flick, modifier = Modifier.padding(horizontal = 20.dp)) }
            Button({
                busy = true; error = null
                scope.launch {
                    try {
                        val cid = if (picked.size == 1) store.chatWith(picked.first()) else store.createGroup(name.ifBlank { "Group" }, picked.toList())
                        onDismiss(); nav.chat = cid
                    } catch (e: Exception) { error = e.message }
                    busy = false
                }
            }, enabled = picked.isNotEmpty() && !busy, modifier = Modifier.fillMaxWidth().padding(16.dp).height(52.dp), shape = CircleShape,
                colors = ButtonDefaults.buttonColors(containerColor = RC.Accent, contentColor = RC.OnAccent)) {
                Text(if (picked.size > 1) "Create group (${picked.size})" else "Chat", fontWeight = FontWeight.Bold)
            }
        }
    }
}
