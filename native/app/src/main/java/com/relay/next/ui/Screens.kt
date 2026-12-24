package com.relay.next.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.relay.next.data.Store

@Composable
fun CameraScreen(store: Store) {
    Box(Modifier.fillMaxSize().background(Brush.radialGradient(listOf(Color(0xFF3A4652), Color(0xFF0D1115)))), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Box(Modifier.size(84.dp).clip(CircleShape).background(Color(0x22FFFFFF)))
            Spacer(Modifier.height(18.dp))
            Text("Camera + Flicks", color = RC.Text, fontWeight = FontWeight.Bold, fontSize = 18.sp)
            Text("Coming in the next build", color = RC.Muted, fontSize = 14.sp)
        }
    }
}

@Composable
fun StoriesScreen(store: Store, onMe: () -> Unit) {
    Column(Modifier.fillMaxSize()) {
        TopBar("Stories", store, onMe)
        if (store.stories.isEmpty()) {
            Text("No stories in the last 24 hours.", color = RC.Muted, modifier = Modifier.padding(20.dp))
            return
        }
        LazyVerticalGrid(GridCells.Fixed(2), contentPadding = PaddingValues(12.dp, 6.dp, 12.dp, 110.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            items(store.stories) { (p, n) ->
                Column(
                    Modifier.clip(RoundedCornerShape(22.dp)).background(RC.Surface).padding(vertical = 18.dp).fillMaxWidth(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Avatar(p, 76.dp, ring = true)
                    Text(p.name, color = RC.Text, fontWeight = FontWeight.Bold, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp))
                    Text("$n new", color = RC.Muted, fontSize = 12.sp)
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MeSheet(store: Store, onDismiss: () -> Unit) {
    ModalBottomSheet(onDismissRequest = onDismiss, containerColor = RC.Surface) {
        Column(Modifier.fillMaxWidth().padding(24.dp, 0.dp, 24.dp, 36.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Avatar(store.me, 96.dp)
            Text(store.me?.name ?: "", color = RC.Text, fontSize = 24.sp, fontWeight = FontWeight.Black, modifier = Modifier.padding(top = 12.dp))
            Text("@" + (store.me?.username ?: ""), color = RC.Muted)
            Spacer(Modifier.height(10.dp))
            Text("This is the new Relay (beta). Chats are end-to-end encrypted, same as before. Texts sent before you set up this phone stay locked on it.",
                color = RC.Muted, fontSize = 13.sp, textAlign = TextAlign.Center)
            Spacer(Modifier.height(22.dp))
            Button(onClick = { onDismiss(); store.logout() }, modifier = Modifier.fillMaxWidth().height(50.dp), shape = RoundedCornerShape(25.dp),
                colors = ButtonDefaults.buttonColors(containerColor = RC.Raised, contentColor = RC.Flick)) { Text("Log out", fontWeight = FontWeight.Bold) }
        }
    }
}
