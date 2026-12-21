package com.relay.social;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.view.WindowInsets;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.ArrayList;
import java.util.List;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

public final class MainActivity extends Activity {
    private static final String APP_HOST="appassets.androidplatform.net";
    private static final String APP_URL="https://"+APP_HOST+"/assets/index.html";
    private static final int MEDIA_PERMISSIONS=42, FILE_PICKER=43;
    private WebView web;
    private PermissionRequest pendingMedia;
    private ValueCallback<Uri[]> pendingFile;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        Window w=getWindow();
        w.setStatusBarColor(Color.rgb(16,14,23));
        w.setNavigationBarColor(Color.rgb(16,14,23));
        if(Build.VERSION.SDK_INT>=30) w.setDecorFitsSystemWindows(false);
        FrameLayout root=new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(16,14,23));
        web=new WebView(this);
        web.setBackgroundColor(Color.rgb(16,14,23));
        root.addView(web,new FrameLayout.LayoutParams(-1,-1));
        root.setOnApplyWindowInsetsListener((v,insets)->{
            if(Build.VERSION.SDK_INT>=30){
                android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(bars.left,bars.top,bars.right,bars.bottom);
            } else {
                v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            }
            return insets;
        });
        setContentView(root);
        root.requestApplyInsets();
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSafeBrowsingEnabled(true);
        WebView.setWebContentsDebuggingEnabled(false);
        web.addJavascriptInterface(new NativeSession(),"RelayNative");
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest r){
                return !isTrusted(r.getUrl());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
                Uri u=request.getUrl();
                if(!APP_HOST.equals(u.getHost()))return null;
                if(!isTrusted(u)) return denied();
                String path=u.getPath().substring("/assets/".length());
                if(path.contains("..")||path.contains("\\")||path.startsWith("/")||path.length()>120)return denied();
                String mime=path.endsWith(".html")?"text/html":path.endsWith(".js")?"application/javascript":path.endsWith(".css")?"text/css":"application/octet-stream";
                try{
                    InputStream data=getAssets().open(path);
                    return new WebResourceResponse(mime,"UTF-8",data);
                }catch(Exception e){return denied();}
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public void onPermissionRequest(PermissionRequest r){
                runOnUiThread(()->{
                    if(!isTrustedOrigin(r.getOrigin())){r.deny();return;}
                    List<String> needed=new ArrayList<>();
                    for(String resource:r.getResources()){
                        if(PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)&&checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED)needed.add(Manifest.permission.CAMERA);
                        if(PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)&&checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED)needed.add(Manifest.permission.RECORD_AUDIO);
                    }
                    if(needed.isEmpty()){ grantMedia(r); return; }
                    if(pendingMedia!=null)pendingMedia.deny();
                    pendingMedia=r;
                    requestPermissions(needed.toArray(new String[0]),MEDIA_PERMISSIONS);
                });
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest r){if(pendingMedia==r) pendingMedia=null;}
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(!isTrusted(Uri.parse(v.getUrl())))return false;
                if(pendingFile!=null)pendingFile.onReceiveValue(null);
                pendingFile=callback;
                Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/*","video/*","audio/*"});
                try{startActivityForResult(intent,FILE_PICKER);return true;}catch(Exception e){pendingFile=null;callback.onReceiveValue(null);return false;}
            }
        });
        web.loadUrl(APP_URL);
    }
    private boolean isTrustedOrigin(Uri u){return u!=null&&"https".equals(u.getScheme())&&APP_HOST.equals(u.getHost());}
    private boolean isTrusted(Uri u){return isTrustedOrigin(u)&&u.getPath()!=null&&u.getPath().startsWith("/assets/");}
    private WebResourceResponse denied(){return new WebResourceResponse("text/plain","UTF-8",403,"Denied",java.util.Collections.emptyMap(),new ByteArrayInputStream("Denied".getBytes(StandardCharsets.UTF_8)));}
    private void grantMedia(PermissionRequest r){
        List<String> allowed=new ArrayList<>();
        for(String x:r.getResources()){
            if(PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x)&&checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED)allowed.add(x);
            if(PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x)&&checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED)allowed.add(x);
        }
        if(allowed.isEmpty())r.deny();else r.grant(allowed.toArray(new String[0]));
    }
    @Override public void onRequestPermissionsResult(int code,String[] perms,int[] grants){
        super.onRequestPermissionsResult(code,perms,grants);
        if(code==MEDIA_PERMISSIONS&&pendingMedia!=null){PermissionRequest r=pendingMedia;pendingMedia=null;grantMedia(r);}
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==FILE_PICKER&&pendingFile!=null){
            Uri[] values=result==RESULT_OK&&data!=null&&data.getData()!=null?new Uri[]{data.getData()}:null;
            pendingFile.onReceiveValue(values);pendingFile=null;
        }
    }
    @Override public void onBackPressed(){if(web!=null)web.evaluateJavascript("window.RelayBack ? window.RelayBack() : false",value->{if("false".equals(value))finish();});else finish();}
    @Override protected void onDestroy(){
        if(pendingMedia!=null)pendingMedia.deny();
        if(pendingFile!=null)pendingFile.onReceiveValue(null);
        if(web!=null){web.removeJavascriptInterface("RelayNative");web.destroy();}
        super.onDestroy();
    }
    // Keystore-backed encrypted session; never store passwords or invite codes.
    private final class NativeSession {
        private final String KEY="relay_session_v1";
        private SharedPreferences prefs(){return getSharedPreferences("relay_secure",MODE_PRIVATE);}
        private SecretKey key() throws Exception {
            KeyStore store=KeyStore.getInstance("AndroidKeyStore");store.load(null);
            if(store.containsAlias(KEY))return (SecretKey)store.getKey(KEY,null);
            KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
            gen.init(new KeyGenParameterSpec.Builder(KEY,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build());
            return gen.generateKey();
        }
        @JavascriptInterface public synchronized boolean saveSession(String value){
            if(value==null||value.length()>30000)return false;
            try{
                Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.ENCRYPT_MODE,key());
                byte[] iv=cipher.getIV(),ct=cipher.doFinal(value.getBytes(StandardCharsets.UTF_8));
                String packed=Base64.encodeToString(iv,Base64.NO_WRAP)+"."+Base64.encodeToString(ct,Base64.NO_WRAP);
                return prefs().edit().putString("session",packed).commit();
            }catch(Exception e){return false;}
        }
        @JavascriptInterface public synchronized String loadSession(){
            String packed=prefs().getString("session",null);
            if(packed==null)return "";
            try{String[] parts=packed.split("\\.",2);Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Base64.decode(parts[0],Base64.NO_WRAP)));
                return new String(cipher.doFinal(Base64.decode(parts[1],Base64.NO_WRAP)),StandardCharsets.UTF_8);
            }catch(Exception e){clearSession();return "";}
        }
        @JavascriptInterface public synchronized void clearSession(){prefs().edit().remove("session").commit();}
    }
}

