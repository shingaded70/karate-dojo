package com.shingaded70.karatedojo;

import android.app.Activity;
import android.content.Intent;
import android.content.ClipData;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import android.widget.FrameLayout;
import android.view.WindowManager;
import androidx.webkit.WebViewAssetLoader;
import androidx.core.content.FileProvider;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.OutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

public class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String HOME = ORIGIN + "/assets/index.html";
    private static final int OPEN = 41, SAVE = 42;
    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private byte[] pendingFile;
    private String pendingType;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        deleteExpiredReports();
        // Insets belong to the native container, not to the WebView's HTML padding.
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        else getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        getWindow().setStatusBarColor(0xff16243b);
        getWindow().setNavigationBarColor(0xff16243b);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xff16243b);
        web = new WebView(this);
        web.setBackgroundColor(0xff16243b);
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            }
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                         insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        setContentView(root);
        root.requestApplyInsets();
        WebView.setWebContentsDebuggingEnabled(false);
        WebSettings ws = web.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setAllowFileAccess(false);
        ws.setAllowContentAccess(true);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        ws.setSupportMultipleWindows(false);
        ws.setJavaScriptCanOpenWindowsAutomatically(false);
        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                WebResourceResponse response = loader.shouldInterceptRequest(r.getUrl());
                return response != null ? response : new WebResourceResponse("text/plain", "utf-8", 403, "Blocked", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (!request.isForMainFrame()) return true;
                if (HOME.equals(u.toString()) || (ORIGIN.equals(u.getScheme() + "://" + u.getHost()) && "/assets/index.html".equals(u.getPath()))) return false;
                String scheme = u.getScheme();
                if ("https".equals(scheme) || "sms".equals(scheme) || "smsto".equals(scheme) || "tel".equals(scheme)) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); }
                    catch (Exception ignored) { toast("No compatible app found."); }
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE);
                intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/json", "text/plain", "application/octet-stream"});
                try { startActivityForResult(intent, OPEN); } catch (Exception ignored) { chooser.onReceiveValue(null); chooser = null; toast("File picker unavailable."); }
                return true;
            }
        });
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, "DojoAndroid", Collections.singleton(ORIGIN), (v, message, source, main, reply) -> {
                if (!main || !"https".equals(source.getScheme()) || !"appassets.androidplatform.net".equals(source.getHost()) || (source.getPort() != -1 && source.getPort() != 443)) return;
                try {
                    String data = message.getData();
                    if (data == null || data.length() > 24000000) throw new IllegalArgumentException();
                    JSONObject json = new JSONObject(data);
                    String type = json.getString("type"), name = json.getString("name");
                    if (!name.matches("[A-Za-z0-9_.-]{1,150}") || (!"application/json".equals(type) && !"application/pdf".equals(type))) throw new IllegalArgumentException();
                    byte[] bytes = "application/pdf".equals(type) ? Base64.decode(json.getString("content"), Base64.DEFAULT) : json.getString("content").getBytes(StandardCharsets.UTF_8);
                    if (bytes.length > 16000000 || pendingFile != null) throw new IllegalArgumentException();
                    if ("share".equals(json.optString("action")) && "application/pdf".equals(type)) {
                        shareReport(name, bytes);
                        return;
                    }
                    pendingFile = bytes; pendingType = type;
                    Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, name);
                    startActivityForResult(intent, SAVE);
                } catch (Exception ignored) { pendingFile = null; pendingType = null; toast("Export could not start. Try again."); }
            });
        }
        web.loadUrl(HOME);
    }
    private void deleteExpiredReports() {
        File dir = new File(getCacheDir(), "shared-reports");
        File[] files = dir.listFiles();
        if (files == null) return;
        long cutoff = System.currentTimeMillis() - 24L * 60 * 60 * 1000;
        for (File child : files) {
            if (child.isDirectory() && child.lastModified() < cutoff) {
                File[] reports = child.listFiles();
                if (reports != null) for (File report : reports) report.delete();
                child.delete();
            }
        }
    }
    private void shareReport(String name, byte[] bytes) throws Exception {
        if (!name.endsWith(".pdf") || bytes.length < 5 ||
            bytes[0] != '%' || bytes[1] != 'P' || bytes[2] != 'D' || bytes[3] != 'F' || bytes[4] != '-')
            throw new IllegalArgumentException("Not a PDF");
        File folder = new File(new File(getCacheDir(), "shared-reports"), java.util.UUID.randomUUID().toString());
        if (!folder.mkdirs()) throw new IllegalStateException("Cannot prepare report");
        File report = new File(folder, name);
        try (OutputStream out = new FileOutputStream(report)) { out.write(bytes); }
        Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".reports", report);
        Intent send = new Intent(Intent.ACTION_SEND).setType("application/pdf");
        send.putExtra(Intent.EXTRA_STREAM, uri);
        send.setClipData(ClipData.newRawUri("Progress report", uri));
        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        startActivity(Intent.createChooser(send, "Share student progress PDF"));
    }
    private void toast(String msg) { Toast.makeText(this, msg, Toast.LENGTH_LONG).show(); }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == OPEN && chooser != null) {
            chooser.onReceiveValue(result == RESULT_OK && data != null && data.getData() != null ? new Uri[]{data.getData()} : null);
            chooser = null;
        } else if (request == SAVE) {
            boolean ok = false;
            if (result == RESULT_OK && data != null && data.getData() != null && pendingFile != null) {
                try (OutputStream out = getContentResolver().openOutputStream(data.getData(), "w")) {
                    if (out == null) throw new IllegalStateException();
                    out.write(pendingFile); ok = true;
                } catch (Exception ignored) { ok = false; }
            }
            String type = pendingType; pendingFile = null; pendingType = null;
            toast(ok ? "File saved." : "File was not saved.");
            if (ok && "application/json".equals(type)) web.evaluateJavascript("window.dojoExportComplete && window.dojoExportComplete()", null);
        }
    }
    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
