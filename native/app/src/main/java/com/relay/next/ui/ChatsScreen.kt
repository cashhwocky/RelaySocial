package com.relay.next.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.relay.next.data.ChatRow
import com.relay.next.data.StatusKind
import com.relay.next.data.Store

@Composable
fun TopBar(title: String, store: Store, onMe: () -> Unit, actions: @Composable RowScope.() -> Unit = {}) {
    Row(Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Avatar(store.me, 36.dp, Modifier.clip(CircleShape).clickable(onClick = onMe))
        Spacer(Modifier.width(12.dp))
        Text(title, fontSize = 26.sp, fontWeight = FontWeight.Black, color = RC.Text, modifier = Modifier.weight(1f))
        actions()
    }
}

@Composable
fun RoundIcon(icon: ImageVector, desc: String, onClick: () -> Unit) {
    Box(Modifier.size(38.dp).clip(CircleShape).background(RC.Raised).clickable(onClick = onClick), contentAlignment = Alignment.Center) {
        Icon(icon, desc, tint = RC.Text, modifier = Modifier.size(20.dp))
    }
}

@Composable
fun ChatsScreen(store: Store, onOpen: (String) -> Unit, onMe: () -> Unit) {
    Column(Modifier.fillMaxSize()) {
        TopBar("Chats", store, onMe) {
            RoundIcon(Icons.Rounded.Search, "Search") {}
            Spacer(Modifier.width(8.dp))
            RoundIcon(Icons.Rounded.Add, "New chat") {}
        }
        if (!store.homeLoaded) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                if (store.homeError != null) Text(store.homeError!!, color = RC.Muted, modifier = Modifier.padding(24.dp))
                else CircularProgressIndicator(color = RC.Text, strokeWidth = 2.dp)
            }
            return
        }
        LazyColumn(contentPadding = PaddingValues(bottom = 110.dp)) {
            if (store.stories.isNotEmpty()) item {
                LazyRow(contentPadding = PaddingValues(horizontal = 12.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.padding(vertical = 6.dp)) {
                    items(store.stories) { (p, _) ->
                        Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.width(66.dp)) {
                            Avatar(p, 54.dp, ring = true)
                            Text(p.name, color = RC.Muted, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 4.dp))
                        }
                    }
                }
            }
            if (store.chats.isEmpty()) item {
                Text("No chats yet. Add friends to start.", color = RC.Muted, modifier = Modifier.padding(24.dp))
            }
            items(store.chats, key = { it.id }) { c -> ChatRowView(store, c) { onOpen(c.id) } }
        }
    }
}

@Composable
private fun ChatRowView(store: Store, c: ChatRow, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).padding(horizontal = 16.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        Avatar(store.profile(c.otherId), 50.dp)
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(c.title, color = RC.Text, fontWeight = FontWeight.Bold, fontSize = 15.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 2.dp)) {
                val color = when (c.statusKind) { StatusKind.NewFlick -> RC.Flick; StatusKind.NewChat -> RC.Chat; else -> RC.Muted }
                val bold = c.statusKind == StatusKind.NewFlick || c.statusKind == StatusKind.NewChat
                if (bold) Box(Modifier.size(11.dp).clip(RoundedCornerShape(3.dp)).background(color))
                if (bold) Spacer(Modifier.width(6.dp))
                Text(c.status + (if (c.at != null) " · " + ago(c.at) else ""), color = color, fontSize = 13.sp,
                    fontWeight = if (bold) FontWeight.Bold else FontWeight.Normal, maxLines = 1)
            }
        }
        if (c.sparkDays > 0) Text((if (c.sparkEnding) "⏳ " else "⚡") + c.sparkDays, color = if (c.sparkEnding) RC.Flick else RC.Spark, fontSize = 13.sp, fontWeight = FontWeight.Bold)
    }
}

val Transparent = Color(0x00000000)
