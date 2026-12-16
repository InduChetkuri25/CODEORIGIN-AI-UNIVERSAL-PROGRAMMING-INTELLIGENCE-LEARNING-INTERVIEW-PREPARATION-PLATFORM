package io.github.induchetkuri25.codeorigin;

import android.app.Activity;
import android.content.Intent;
import android.content.ClipboardManager;
import android.content.ClipData;
import android.provider.MediaStore;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;

// No network or general storage permission. Assets have a secure origin for
// IndexedDB, Web Crypto, WebAssembly and workers, even on a first offline run.
public final class MainActivity extends Activity {
    private static final String HOME = "https://appassets.androidplatform.net/";
    private WebView web;
    private ValueCallback<Uri[]> selection;
    private String export;

    private static String mime(String path) {
        if (path.endsWith(".js") || path.endsWith(".mjs")) return "text/javascript";
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".json")) return "application/json";
        if (path.endsWith(".wasm")) return "application/wasm";
        if (path.endsWith(".woff2")) return "font/woff2";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".png")) return "image/png";
        return "application/octet-stream";
    }

    private class Assets extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (request.isForMainFrame() && request.hasGesture() &&
                    request.getUrl().toString().equals("https://induchetkuri25.github.io/CODEORIGIN-AI-UNIVERSAL-PROGRAMMING-INTELLIGENCE-LEARNING-INTERVIEW-PREPARATION-PLATFORM/app/#/import")) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl())); }
                catch (RuntimeException e) { Toast.makeText(MainActivity.this, "Open the CodeOrigin site in Chrome", Toast.LENGTH_LONG).show(); }
                return true;
            }
            return !request.getUrl().toString().startsWith(HOME);
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri.toString().startsWith(HOME) && request.getMethod().equals("GET")) {
                String path = uri.getPath().substring(1);
                if (path.isEmpty()) path = "index.html";
                if (!path.contains("..") && !path.startsWith("/")) {
                    try {
                        String type = mime(path);
                        return new WebResourceResponse(type, type.startsWith("text/") ? "UTF-8" : null,
                                getAssets().open(path));
                    } catch (IOException ignored) { }
                }
            }
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null,
                    new ByteArrayInputStream(new byte[0]));
        }
    }

    private class Documents extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> result, FileChooserParams params) {
            if (selection != null) selection.onReceiveValue(null);
            selection = result;
            for (String type : params.getAcceptTypes()) {
                if (type.contains("application/x-codeorigin-clipboard")) {
                    Uri image = null;
                    try {
                        ClipData clip = getSystemService(ClipboardManager.class).getPrimaryClip();
                        if (clip != null && clip.getItemCount() > 0) {
                            Uri uri = clip.getItemAt(0).getUri();
                            if (uri != null && "content".equals(uri.getScheme())) {
                                String mime = getContentResolver().getType(uri);
                                if (mime != null && mime.startsWith("image/")) image=uri;
                            }
                        }
                    } catch (SecurityException denied) { image=null; }
                    if (image==null) Toast.makeText(MainActivity.this,"No readable image. Choose a screenshot from Files.",Toast.LENGTH_LONG).show();
                    selection=null;
                    result.onReceiveValue(image==null ? null : new Uri[]{image});
                    return true;
                }
            }
            if(params.isCaptureEnabled()) {
                PhotoProvider.file(MainActivity.this).delete();
                Intent capture=new Intent(MediaStore.ACTION_IMAGE_CAPTURE)
                    .putExtra(MediaStore.EXTRA_OUTPUT,PhotoProvider.PHOTO)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                capture.setClipData(ClipData.newRawUri("Photo",PhotoProvider.PHOTO));
                try { startActivityForResult(capture,3); return true; }
                catch(RuntimeException error) {
                    Toast.makeText(MainActivity.this,"Camera unavailable. Choose an image instead.",Toast.LENGTH_SHORT).show();
                }
            }
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
            try { startActivityForResult(intent, 1); }
            catch (RuntimeException e) { selection = null; return false; }
            return true;
        }

        @Override public boolean onJsPrompt(WebView view, String url, String prompt, String value, JsPromptResult result) {
            String prefix = "CodeOrigin:save:";
            if (url == null || !url.startsWith(HOME) || !prompt.startsWith(prefix) || export != null) {
                result.cancel();
                return true;
            }
            String name = prompt.substring(prefix.length()).replaceAll("[^a-zA-Z0-9._-]", "_");
            String mime = name.endsWith(".json") ? "application/json" : name.endsWith(".ics") ? "text/calendar" : "text/plain";
            export = value;
            try {
                startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(mime).putExtra(Intent.EXTRA_TITLE, name), 2);
                result.confirm("ok");
            } catch (RuntimeException e) {
                export = null;
                result.cancel();
                Toast.makeText(MainActivity.this, "File picker unavailable", Toast.LENGTH_LONG).show();
            }
            return true;
        }
    }

    @Override protected void onActivityResult(int request, int code, Intent data) {
        super.onActivityResult(request, code, data);
        if (request == 3) {
            revokeUriPermission(PhotoProvider.PHOTO,Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            boolean captured = code == RESULT_OK && PhotoProvider.file(this).length()>0;
            if(selection!=null) selection.onReceiveValue(captured ? new Uri[]{PhotoProvider.PHOTO} : null);
            selection=null;
            if (!captured) PhotoProvider.file(this).delete();
        } else if (request == 1 && selection != null) {
            Uri[] files = WebChromeClient.FileChooserParams.parseResult(code, data);
            if (code == RESULT_OK && data != null && data.getClipData() != null) {
                files = new Uri[data.getClipData().getItemCount()];
                for (int i=0; i<files.length; i++) files[i] = data.getClipData().getItemAt(i).getUri();
            }
            if (files != null) for (Uri uri: files) {
                if (uri == null || !"content".equals(uri.getScheme())) { files = null; break; }
            }
            selection.onReceiveValue(files);
            selection = null;
        } else if (request == 2 && export != null) {
            final String text = export;
            export = null;
            if (code != RESULT_OK || data == null || data.getData() == null) return;
            final Uri uri = data.getData();
            if (!"content".equals(uri.getScheme())) return;
            new Thread(() -> {
                try (OutputStream output = getContentResolver().openOutputStream(uri, "wt")) {
                    if (output == null) throw new IOException("Unavailable");
                    output.write(text.getBytes(StandardCharsets.UTF_8));
                } catch (Exception e) {
                    runOnUiThread(() -> Toast.makeText(this, "Could not save file", Toast.LENGTH_LONG).show());
                }
            }).start();
        }
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new Assets());
        web.setWebChromeClient(new Documents());
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            web.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets margin = insets.getInsets(android.view.WindowInsets.Type.systemBars()
                        | android.view.WindowInsets.Type.displayCutout() | android.view.WindowInsets.Type.ime());
                view.setPadding(margin.left, margin.top, margin.right, margin.bottom);
                return android.view.WindowInsets.CONSUMED;
            });
        }
        setContentView(web);
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        web.saveState(state);
    }

    @Override protected void onDestroy() {
        if (isFinishing()) PhotoProvider.file(this).delete();
        super.onDestroy();
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
