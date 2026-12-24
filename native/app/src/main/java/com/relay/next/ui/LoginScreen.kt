package com.relay.next.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.relay.next.data.Store
import kotlinx.coroutines.launch

@Composable
fun LoginScreen(store: Store) {
    var register by remember { mutableStateOf(false) }
    var username by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var display by remember { mutableStateOf("") }
    var age by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = RC.Text, unfocusedBorderColor = RC.Line, focusedContainerColor = RC.Surface, unfocusedContainerColor = RC.Surface,
    )
    Column(
        Modifier.fillMaxSize().background(RC.Bg).systemBarsPadding().imePadding().padding(24.dp),
        verticalArrangement = Arrangement.Center,
    ) {
        Text("Relay", fontSize = 44.sp, fontWeight = FontWeight.Black, color = RC.Text)
        Text(if (register) "Make an account" else "Welcome back", color = RC.Muted, fontSize = 16.sp)
        Spacer(Modifier.height(28.dp))
        OutlinedTextField(username, { username = it.lowercase().trim() }, Modifier.fillMaxWidth(), label = { Text("Username") },
            singleLine = true, shape = RoundedCornerShape(16.dp), colors = fieldColors)
        if (register) {
            Spacer(Modifier.height(10.dp))
            OutlinedTextField(display, { display = it.take(40) }, Modifier.fillMaxWidth(), label = { Text("Display name") },
                singleLine = true, shape = RoundedCornerShape(16.dp), colors = fieldColors)
        }
        Spacer(Modifier.height(10.dp))
        OutlinedTextField(password, { password = it }, Modifier.fillMaxWidth(), label = { Text("Password") },
            singleLine = true, visualTransformation = PasswordVisualTransformation(),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password), shape = RoundedCornerShape(16.dp), colors = fieldColors)
        if (register) {
            Row(Modifier.padding(top = 8.dp).clickable { age = !age }, verticalAlignment = Alignment.CenterVertically) {
                Checkbox(age, { age = it })
                Text("I'm 13 or older", color = RC.Muted)
            }
        }
        error?.let { Text(it, color = RC.Flick, modifier = Modifier.padding(top = 12.dp)) }
        Spacer(Modifier.height(20.dp))
        Button(
            onClick = {
                busy = true; error = null
                scope.launch {
                    try {
                        if (register) store.register(username, password, display.ifBlank { username }, age) else store.login(username, password)
                    } catch (e: Exception) { error = e.message ?: "Something went wrong." }
                    busy = false
                }
            },
            enabled = !busy && username.length >= 3 && password.isNotEmpty() && (!register || age),
            modifier = Modifier.fillMaxWidth().height(54.dp), shape = RoundedCornerShape(27.dp),
            colors = ButtonDefaults.buttonColors(containerColor = RC.Text, contentColor = RC.Bg),
        ) { Text(if (busy) "…" else if (register) "Create account" else "Log in", fontWeight = FontWeight.Bold, fontSize = 16.sp) }
        TextButton({ register = !register; error = null }, Modifier.align(Alignment.CenterHorizontally).padding(top = 6.dp)) {
            Text(if (register) "I already have an account" else "New here? Make an account", color = RC.Muted)
        }
    }
}
