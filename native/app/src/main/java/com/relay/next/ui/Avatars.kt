package com.relay.next.ui

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.util.LruCache
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.javascriptengine.JavaScriptIsolate
import androidx.javascriptengine.JavaScriptSandbox
import com.caverock.androidsvg.SVG
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.guava.await
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONObject

/**
 * Draws the real Relay avatar by running the same avatar code as the web app (assets/avatar.js)
 * in Android's JavaScript sandbox, then rendering the SVG. Falls back to the simple face if the
 * phone's WebView is too old for the sandbox.
 */
object Avatars {
    private val lock = Mutex()
    private var isolate: JavaScriptIsolate? = null
    private var failed = false
    private val svgs = LruCache<String, String>(200)
    private val bitmaps = LruCache<String, ImageBitmap>(120)

    fun cached(json: String, px: Int): ImageBitmap? = bitmaps.get("$px|$json")

    private suspend fun js(context: Context): JavaScriptIsolate? {
        if (failed) return null
        isolate?.let { return it }
        return try {
            if (!JavaScriptSandbox.isSupported()) { failed = true; return null }
            val sandbox = JavaScriptSandbox.createConnectedInstanceAsync(context.applicationContext).await()
            val iso = sandbox.createIsolate()
            val code = context.assets.open("avatar.js").bufferedReader().use { it.readText() }
            iso.evaluateJavaScriptAsync(code + ";'ok'").await()
            isolate = iso
            iso
        } catch (_: Throwable) { failed = true; null }
    }

    suspend fun bitmap(context: Context, avatar: JSONObject?, px: Int): ImageBitmap? {
        val json = (avatar ?: JSONObject()).toString()
        bitmaps.get("$px|$json")?.let { return it }
        val svg = svgs.get(json) ?: lock.withLock {
            svgs.get(json) ?: run {
                val iso = js(context) ?: return null
                try {
                    val arg = JSONObject.quote(json)
                    val out = iso.evaluateJavaScriptAsync("avatarSvg2(normalizeAvatar(JSON.parse($arg)))").await()
                    svgs.put(json, out); out
                } catch (_: Throwable) { return null }
            }
        }
        return withContext(Dispatchers.Default) {
            try {
                val doc = SVG.getFromString(svg)
                doc.documentWidth = px.toFloat(); doc.documentHeight = px.toFloat()
                val bmp = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888)
                doc.renderToCanvas(Canvas(bmp))
                val img = bmp.asImageBitmap()
                bitmaps.put("$px|$json", img)
                img
            } catch (_: Throwable) { null }
        }
    }
}
