package com.orvia.game;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.net.Uri;
import android.content.Intent;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.Locale;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ENTRY = "https://" + HOST + "/index.html";
    private WebView view;
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().requestFeature(Window.FEATURE_NO_TITLE);
        if (android.os.Build.VERSION.SDK_INT >= 28) {
            android.view.WindowManager.LayoutParams attrs=getWindow().getAttributes();
            attrs.layoutInDisplayCutoutMode=android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_NEVER;
            getWindow().setAttributes(attrs);
        }
        view=new WebView(this);
        view.setBackgroundColor(0xff102228);
        setContentView(view);
        WebSettings s=view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBuiltInZoomControls(false);
        s.setSupportZoom(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setBlockNetworkLoads(true);
        view.setOverScrollMode(View.OVER_SCROLL_NEVER);
        view.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest request) {
                Uri uri=request.getUrl();
                String p=uri.getPath();
                if (!"GET".equals(request.getMethod()) || !"https".equals(uri.getScheme()) || !HOST.equals(uri.getHost()) ||
                    p==null || !p.matches("/[a-zA-Z0-9_./-]+") || p.contains("..") || p.contains("//")) return missing();
                try {
                    String mime=mime(p);
                    return new WebResourceResponse(mime, mime.startsWith("text/") ? "UTF-8" : null,
                       200,"OK",Collections.singletonMap("X-Content-Type-Options","nosniff"),getAssets().open("orvia"+p));
                } catch(IOException err) {return missing();}
            }
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest req) {
                Uri uri=req.getUrl();
                if("https".equals(uri.getScheme())&&HOST.equals(uri.getHost())) return false;
                if(req.isForMainFrame() && req.hasGesture() && "https".equals(uri.getScheme()) &&
                   ("kenney.nl".equals(uri.getHost())||"quaternius.com".equals(uri.getHost()))) {
                     try {startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(android.content.ActivityNotFoundException ignored){}
                }
                return true;
            }
        });
        immersive();
        view.loadUrl(ENTRY);
    }
    private void immersive(){getWindow().getDecorView().setSystemUiVisibility(5894);}
    @Override public void onWindowFocusChanged(boolean focused){super.onWindowFocusChanged(focused);if(focused)immersive();}
    @Override protected void onPause(){if(view!=null)view.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume();if(view!=null)view.onResume();}
    @Override public void onBackPressed(){if(view!=null&&view.canGoBack())view.goBack();else super.onBackPressed();}
    private static WebResourceResponse missing(){return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));}
    private static String mime(String path){
        path=path.toLowerCase(Locale.ROOT);
        if(path.endsWith(".html"))return "text/html";if(path.endsWith(".css"))return "text/css";
        if(path.endsWith(".mjs")||path.endsWith(".js"))return "text/javascript";
        if(path.endsWith(".glb"))return "model/gltf-binary";if(path.endsWith(".png"))return "image/png";
        return "text/plain";
    }
}
