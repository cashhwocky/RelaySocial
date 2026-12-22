package com.relay.social;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.app.NotificationManager;
import android.provider.Settings;
import java.lang.ref.WeakReference;
import org.json.JSONObject;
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
import java.util.ArrayList;
import java.util.List;

public final class MainActivity extends Activity {
    private static final String APP_HOST="appassets.androidplatform.net";
    private static final String APP_URL="https://"+APP_HOST+"/assets/index.html";
    private static final int MEDIA_PERMISSIONS=42, FILE_PICKER=43, NOTIFY_PERMISSION=44;
    static volatile boolean isVisible=false;
    private volatile String pendingChat="";
    private volatile String pendingOAuth="";
    private volatile String pendingCall="";
    private boolean pageReady;
    private int safeTop,safeBottom;
    private boolean keyboardOpen;
    private boolean pendingUpdateOpen;
    private void openUpdateScreen(){pendingUpdateOpen=false;Updater.check(this,true,this::runJs);runJs("window.RelayOpenUpdate&&window.RelayOpenUpdate()");}
    private void pushInsets(){if(web!=null)web.evaluateJavascript("(function(s){s.setProperty('--sat','"+safeTop+"px');s.setProperty('--sab','"+safeBottom+"px');})(document.documentElement.style);window.RelayKeyboardChanged&&window.RelayKeyboardChanged("+keyboardOpen+")",null);}
    @SuppressWarnings("deprecation")
    private static void legacyEdgeToEdge(Window w){w.getDecorView().setSystemUiVisibility(android.view.View.SYSTEM_UI_FLAG_LAYOUT_STABLE|android.view.View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|android.view.View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);}
    private void haptic(String kind){
        if(web==null)return;
        int c;
        switch(kind==null?"":kind){
            case "confirm":c=Build.VERSION.SDK_INT>=30?android.view.HapticFeedbackConstants.CONFIRM:android.view.HapticFeedbackConstants.VIRTUAL_KEY;break;
            case "reject":c=Build.VERSION.SDK_INT>=30?android.view.HapticFeedbackConstants.REJECT:android.view.HapticFeedbackConstants.LONG_PRESS;break;
            case "long":c=android.view.HapticFeedbackConstants.LONG_PRESS;break;
            case "tick":c=android.view.HapticFeedbackConstants.CLOCK_TICK;break;
            default:c=android.view.HapticFeedbackConstants.KEYBOARD_TAP;
        }
        web.performHapticFeedback(c);
    }
    private WebView web;
    private GemmaEngine gemma;
    private synchronized GemmaEngine gemma(){if(gemma==null)gemma=new GemmaEngine(this);return gemma;}
    private BobVoice bobVoice;
    private synchronized BobVoice bobVoice(){if(bobVoice==null)bobVoice=new BobVoice(this);return bobVoice;}
    private PermissionRequest pendingMedia;
    private ValueCallback<Uri[]> pendingFile;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        Window w=getWindow();
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        if(Build.VERSION.SDK_INT>=29){w.setNavigationBarContrastEnforced(false);w.setStatusBarContrastEnforced(false);}
        if(Build.VERSION.SDK_INT>=30) w.setDecorFitsSystemWindows(false);
        else legacyEdgeToEdge(w);
        FrameLayout root=new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(15,8,24));
        web=new WebView(this){
            // Keep Chromium treating the page as visible during a call, so the mic, camera and call timers keep running in the background.
            @Override protected void onWindowVisibilityChanged(int v){super.onWindowVisibilityChanged(v!=android.view.View.VISIBLE&&CallService.activeCallId!=null?android.view.View.VISIBLE:v);}
            @Override protected void onVisibilityChanged(android.view.View changed,int v){super.onVisibilityChanged(changed,v!=android.view.View.VISIBLE&&CallService.activeCallId!=null?android.view.View.VISIBLE:v);}
        };
        web.setBackgroundColor(Color.rgb(15,8,24));
        root.addView(web,new FrameLayout.LayoutParams(-1,-1));
        root.setOnApplyWindowInsetsListener((v,insets)->{
            float d=getResources().getDisplayMetrics().density;
            int top,bottom,left,right,ime;
            if(Build.VERSION.SDK_INT>=30){
                android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
                top=bars.top;bottom=bars.bottom;left=bars.left;right=bars.right;ime=insets.getInsets(WindowInsets.Type.ime()).bottom;
            } else {
                top=insets.getSystemWindowInsetTop();bottom=insets.getStableInsetBottom();left=insets.getSystemWindowInsetLeft();right=insets.getSystemWindowInsetRight();ime=Math.max(0,insets.getSystemWindowInsetBottom()-bottom);
            }
            boolean keyboard=ime>bottom;
            keyboardOpen=keyboard;
            v.setPadding(left,0,right,keyboard?ime:0);
            safeTop=Math.round(top/d);safeBottom=keyboard?0:Math.round(bottom/d);
            pushInsets();
            return insets;
        });
        setContentView(root);
        root.requestApplyInsets();
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        web.setOverScrollMode(android.view.View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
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
            @Override public void onPageFinished(WebView view,String url){pageReady=true;pushInsets();Updater.check(MainActivity.this,false,MainActivity.this::runJs);if(pendingUpdateOpen)openUpdateScreen();}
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
        s.setGeolocationEnabled(true);
        web.setWebChromeClient(new WebChromeClient(){
            // One-time "send my location" in chats. Only the app's own page can ask.
            @Override public void onGeolocationPermissionsShowPrompt(String origin,android.webkit.GeolocationPermissions.Callback cb){
                if(!isTrustedOrigin(Uri.parse(origin))){cb.invoke(origin,false,false);return;}
                if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==android.content.pm.PackageManager.PERMISSION_GRANTED||checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==android.content.pm.PackageManager.PERMISSION_GRANTED){cb.invoke(origin,true,false);return;}
                geoOrigin=origin;geoCallback=cb;requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION},GEO_PERMISSION);
            }
            @Override public Bitmap getDefaultVideoPoster(){
                Bitmap poster=Bitmap.createBitmap(1,1,Bitmap.Config.ARGB_8888);
                poster.eraseColor(Color.BLACK);
                return poster;
            }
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
        if(Build.VERSION.SDK_INT>=26)web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT,false);
        CallService.activity=new WeakReference<>(this);
        Updater.schedule(this);
        handleCallIntent(getIntent());
        web.loadUrl(APP_URL);
    }
    @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);handleCallIntent(intent);}
    @Override protected void onResume(){super.onResume();isVisible=true;RingService.dismissForegroundAlerts(this);askNextCallPermission();RingService.ensure(this);if(pageReady)Updater.check(this,false,this::runJs);if(Updater.awaitingPermission){Updater.awaitingPermission=false;runJs("window.RelayUpdatePermission&&window.RelayUpdatePermission("+Updater.canInstall(this)+")");}}
    @Override protected void onPause(){isVisible=false;super.onPause();}
    private void handleCallIntent(Intent i){
        if(i==null)return;
        Uri d=i.getData();
        if(d!=null&&"relaysocial".equals(d.getScheme())&&"auth".equals(d.getHost())){
            String code=d.getQueryParameter("code"),err=d.getQueryParameter("error_description");
            pendingOAuth=code!=null&&code.matches("^[A-Za-z0-9._~-]{8,256}$")?code:"error:"+(err==null?"":err.replaceAll("[^A-Za-z0-9 .,'-]","").trim());
            i.setData(null);
            if(pageReady)runJs("window.RelayOAuth&&window.RelayOAuth()");
        }
        String chatId=i.getStringExtra("relay_chat_id");
        if(chatId!=null&&chatId.matches("^[0-9a-fA-F-]{36}$")){
            i.removeExtra("relay_chat_id");pendingChat=chatId;
            if(pageReady)runJs("window.RelayOpenChat&&window.RelayOpenChat()");
        }
        if(i.getBooleanExtra("relay_open_update",false)){i.removeExtra("relay_open_update");pendingUpdateOpen=true;if(pageReady)openUpdateScreen();}
        String action=i.getStringExtra("relay_call_action"),id=i.getStringExtra("relay_call_id");
        if(action==null||id==null||!id.matches("^[0-9a-fA-F-]{36}$"))return;
        i.removeExtra("relay_call_action");
        if("ring".equals(action)&&Build.VERSION.SDK_INT>=27){setShowWhenLocked(true);setTurnScreenOn(true);}
        if("accept".equals(action)){RingService.send(this,RingService.ACTION_DISMISS,id);if(Build.VERSION.SDK_INT>=27){setShowWhenLocked(true);setTurnScreenOn(true);}}
        try{pendingCall=new JSONObject().put("action",action).put("id",id).toString();}catch(Exception e){return;}
        if(pageReady&&web!=null)web.evaluateJavascript("window.RelayIncoming&&window.RelayIncoming()",null);
    }
    void runJs(String js){runOnUiThread(()->{if(web!=null&&pageReady)web.evaluateJavascript(js,null);});}
    void hangUpFromSystem(){runOnUiThread(()->{if(web!=null)web.evaluateJavascript("window.RelayHangup&&window.RelayHangup()",null);});}
    /** One prompt per resume, each asked once: notifications, full-screen ringing, then battery. */
    private void askNextCallPermission(){
        android.content.SharedPreferences st=SessionStore.settings(this);
        if(SessionStore.userId(this)==null||!RingService.enabled(this))return;
        try{
            if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){
                if(!st.getBoolean("asked_notify",false)){st.edit().putBoolean("asked_notify",true).apply();requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},NOTIFY_PERMISSION);}
                return;
            }
            if(RingService.ringerEnabled(this)&&Build.VERSION.SDK_INT>=34&&!getSystemService(NotificationManager.class).canUseFullScreenIntent()&&!st.getBoolean("asked_fsi",false)){
                st.edit().putBoolean("asked_fsi",true).apply();
                startActivity(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,Uri.parse("package:"+getPackageName())));return;
            }
            PowerManager pm=getSystemService(PowerManager.class);
            if(!pm.isIgnoringBatteryOptimizations(getPackageName())&&!st.getBoolean("asked_battery",false)){
                st.edit().putBoolean("asked_battery",true).apply();
                startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,Uri.parse("package:"+getPackageName())));
            }
        }catch(Exception ignored){}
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
        if(code==NOTIFY_PERMISSION){RingService.ensure(this);askNextCallPermission();}
        if(code==GEO_PERMISSION&&geoCallback!=null){boolean ok=false;for(int g:grants)ok|=g==android.content.pm.PackageManager.PERMISSION_GRANTED;geoCallback.invoke(geoOrigin,ok,false);geoCallback=null;geoOrigin=null;}
    }
    private static final int GEO_PERMISSION=8807;
    private String geoOrigin;
    private android.webkit.GeolocationPermissions.Callback geoCallback;
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==FILE_PICKER&&pendingFile!=null){
            Uri[] values=result==RESULT_OK&&data!=null&&data.getData()!=null?new Uri[]{data.getData()}:null;
            pendingFile.onReceiveValue(values);pendingFile=null;
        }
    }
    private android.window.OnBackInvokedCallback registeredBack;
    private boolean backMotion=true;
    private void resetBackProgress(){if(web!=null){web.setTranslationX(0f);web.setScaleX(1f);web.setScaleY(1f);}}
    private void setPredictiveBack(boolean canGoBack,boolean motion){
        backMotion=motion;
        if(Build.VERSION.SDK_INT<33)return;
        if(!canGoBack){if(registeredBack!=null){getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(registeredBack);registeredBack=null;}resetBackProgress();return;}
        if(registeredBack!=null)return;
        if(Build.VERSION.SDK_INT>=34){
            registeredBack=new android.window.OnBackAnimationCallback(){
                @Override public void onBackStarted(android.window.BackEvent event){resetBackProgress();}
                @Override public void onBackProgressed(android.window.BackEvent event){
                    if(!backMotion||web==null)return;
                    float progress=Math.max(0f,Math.min(1f,event.getProgress()));
                    float direction=event.getSwipeEdge()==android.window.BackEvent.EDGE_LEFT?1f:-1f;
                    web.setTranslationX(direction*progress*web.getWidth()*.11f);
                    web.setScaleX(1f-progress*.055f);web.setScaleY(1f-progress*.055f);
                }
                @Override public void onBackCancelled(){
                    if(web!=null)web.animate().translationX(0f).scaleX(1f).scaleY(1f).setDuration(140).start();
                }
                @Override public void onBackInvoked(){resetBackProgress();onBackPressed();}
            };
        }else registeredBack=()->onBackPressed();
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,registeredBack);
    }
    @Override public void onBackPressed(){if(web!=null)web.evaluateJavascript("window.RelayBack ? window.RelayBack() : false",value->{if("false".equals(value))finish();});else finish();}
    @Override protected void onDestroy(){
        if(gemma!=null)gemma.shutdown();
        if(bobVoice!=null)bobVoice.shutdown();
        if(Build.VERSION.SDK_INT>=33&&registeredBack!=null){getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(registeredBack);registeredBack=null;}
        if(pendingMedia!=null)pendingMedia.deny();
        if(pendingFile!=null)pendingFile.onReceiveValue(null);
        if(CallService.activity.get()==this){CallService.activity=new WeakReference<>(null);if(CallService.activeCallId!=null&&isFinishing()){CallService.leaveRemotely(this,CallService.activeCallId);CallService.stop(this);}}
        if(web!=null){web.removeJavascriptInterface("RelayNative");web.destroy();}
        super.onDestroy();
    }
    // Keystore-backed encrypted session (shared with the call services); never store passwords.
    private final class NativeSession {
        @JavascriptInterface public void openGemmaTerms(boolean policy){
            runOnUiThread(()->{try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(policy?"https://ai.google.dev/gemma/prohibited_use_policy":"https://ai.google.dev/gemma/terms")));}catch(Exception ignored){}});
        }
        @JavascriptInterface public String gemmaStatus(){return gemma().status();}
        @JavascriptInterface public boolean installGemma(boolean accepted){return gemma().install(accepted);}
        @JavascriptInterface public boolean askGemma(String requestId,String question){return gemma().ask(requestId,question);}
        @JavascriptInterface public boolean bobSpeak(String id,String text){return bobVoice().speak(id,text);}
        @JavascriptInterface public String bobSpeech(String id){return bobVoice().result(id);}
        @JavascriptInterface public boolean askBob(String requestId,String prompt){return gemma().ask(requestId,prompt,true);}
        @JavascriptInterface public boolean removeGemma(){return gemma().remove();}
        @JavascriptInterface public void clearGemmaResult(){if(gemma!=null)gemma.clearResult();}
        @JavascriptInterface public void setCanGoBack(boolean canGoBack,boolean motion){runOnUiThread(()->setPredictiveBack(canGoBack,motion));}
        @JavascriptInterface public boolean saveSession(String value){boolean ok=SessionStore.save(MainActivity.this,value);if(ok)runOnUiThread(()->{askNextCallPermission();RingService.ensure(MainActivity.this);});return ok;}
        @JavascriptInterface public String loadSession(){return SessionStore.load(MainActivity.this);}
        @JavascriptInterface public void refreshSession(String requestId,String expectedToken){
            if(requestId==null||!requestId.matches("[0-9a-fA-F-]{36}")||expectedToken==null||expectedToken.length()>20000)return;
            new Thread(()->{
                String status="retry";try{status=SessionStore.refreshExpected(MainActivity.this,expectedToken);}catch(Exception ignored){}
                final String js="window.RelayRefreshResult&&window.RelayRefreshResult("+JSONObject.quote(requestId)+","+JSONObject.quote(status)+")";
                runOnUiThread(()->{if(web!=null)web.evaluateJavascript(js,null);});
            },"relay-refresh").start();
        }
        @JavascriptInterface public void clearSession(){SessionStore.clear(MainActivity.this);RingService.send(MainActivity.this,RingService.ACTION_STOP,null);}
        @JavascriptInterface public void callActive(String json){CallService.start(MainActivity.this,json);RingService.send(MainActivity.this,RingService.ACTION_DISMISS,null);}
        @JavascriptInterface public void haptic(String kind){runOnUiThread(()->MainActivity.this.haptic(kind));}
        @JavascriptInterface public void checkUpdate(){Updater.check(MainActivity.this,true,MainActivity.this::runJs);}
        @JavascriptInterface public void installUpdate(){runOnUiThread(()->Updater.install(MainActivity.this,MainActivity.this::runJs));}
        @JavascriptInterface public boolean canInstallUpdates(){return Updater.canInstall(MainActivity.this);}
        @JavascriptInterface public void allowUpdateInstalls(){runOnUiThread(()->Updater.requestPermission(MainActivity.this));}
        @JavascriptInterface public int buildNumber(){return Updater.installedBuild(MainActivity.this);}
        @JavascriptInterface public void callEnded(){CallService.stop(MainActivity.this);}
        @JavascriptInterface public void setSpeaker(boolean on){CallService.setSpeaker(MainActivity.this,on);}
        @JavascriptInterface public String takePendingCall(){String p=pendingCall;pendingCall="";return p;}
        @JavascriptInterface public void dismissRinging(String id){RingService.send(MainActivity.this,RingService.ACTION_DISMISS,id);}
        @JavascriptInterface public void openReleasePage(){runOnUiThread(()->{try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://github.com/cashhwocky/RelaySocial/releases/latest")));}catch(Exception ignored){}});}
        @JavascriptInterface public String takeOAuth(){String p=pendingOAuth;pendingOAuth="";return p;}
        @JavascriptInterface public boolean openAuth(String url){
            Uri u;try{u=Uri.parse(url);}catch(Exception e){return false;}
            if(u==null||!"https".equals(u.getScheme())||u.getHost()==null||!u.getHost().endsWith(".supabase.co")||!"/auth/v1/authorize".equals(u.getPath())||!"google".equals(u.getQueryParameter("provider")))return false;
            runOnUiThread(()->{try{startActivity(new Intent(Intent.ACTION_VIEW,u).addCategory(Intent.CATEGORY_BROWSABLE));}catch(Exception ignored){}});
            return true;
        }
        @JavascriptInterface public String takePendingChat(){String p=pendingChat;pendingChat="";return p;}
        @JavascriptInterface public boolean typingNotificationsEnabled(){return RingService.typingEnabled(MainActivity.this);}
        @JavascriptInterface public void setTypingNotifications(boolean on){
            SessionStore.settings(MainActivity.this).edit().putBoolean("typing_notifications",on).apply();
            runOnUiThread(()->{
                if(on&&Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},NOTIFY_PERMISSION);
                if(RingService.enabled(MainActivity.this))RingService.ensure(MainActivity.this);
                else RingService.send(MainActivity.this,RingService.ACTION_STOP,null);
            });
        }
        @JavascriptInterface public boolean chatNotificationsEnabled(){return RingService.chatEnabled(MainActivity.this);}
        @JavascriptInterface public void setChatNotifications(boolean on){
            SessionStore.settings(MainActivity.this).edit().putBoolean("chat_notifications",on).apply();
            runOnUiThread(()->{
                if(on&&Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},NOTIFY_PERMISSION);
                if(RingService.enabled(MainActivity.this))RingService.ensure(MainActivity.this);
                else RingService.send(MainActivity.this,RingService.ACTION_STOP,null);
            });
        }
        @JavascriptInterface public boolean ringerEnabled(){return RingService.ringerEnabled(MainActivity.this);}
        @JavascriptInterface public void setRinger(boolean on){
            SessionStore.settings(MainActivity.this).edit().putBoolean("ring_in_background",on).apply();
            if(RingService.enabled(MainActivity.this))runOnUiThread(()->{askNextCallPermission();RingService.ensure(MainActivity.this);});else RingService.send(MainActivity.this,RingService.ACTION_STOP,null);
        }
    }
}
