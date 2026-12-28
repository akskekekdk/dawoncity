package com.xmastree.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;

/**
 * 글자로 피어나는 크리스마스 트리.
 * assets/index.html(순수 HTML/JS 애니메이션)을 WebView 전체화면으로 띄우고,
 * GitHub 릴리즈(xmas-v*) 기반의 '앱 내 업데이트' 기능을 제공한다.
 */
public class MainActivity extends Activity {

    private WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private volatile boolean updating = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(true);
        // 글자 크기는 앱 안의 설정(보통·크게·아주 크게)이 맡는다. 처음에는 휴대폰 설정을 따라 고른다(js/textsize.js)
        s.setTextZoom(100);
        web.setWebChromeClient(new WebChromeClient());
        web.setBackgroundColor(0xFF070B18);
        web.addJavascriptInterface(new Bridge(), "AndroidApp");

        // 에셋을 https://appassets.androidplatform.net 로 제공 → 보안 컨텍스트에서 WebCrypto 복호화 가능
        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            /** 앱이 뒤에 있는 동안 메모리가 모자라 화면 담당 프로세스가 꺼지면, 앱이 통째로 죽지 않고 화면만 새로 연다. */
            @Override
            public boolean onRenderProcessGone(WebView view, android.webkit.RenderProcessGoneDetail detail) {
                if (view != web) return true;
                try { ((android.view.ViewGroup) web.getParent()).removeView(web); web.destroy(); } catch (Exception ignore) {}
                web = null;
                recreate();
                return true;
            }
        });

        setContentView(withKeyboardRoom(web));
        web.loadUrl("https://appassets.androidplatform.net/assets/index.html");

        hideSystemUi();

        // 설치 세션이 이 액티비티를 새로 띄우며 상태를 넘겨줄 수 있다
        handleInstallStatus(getIntent());

        // 실행할 때마다 조용히 새 버전 확인 (있으면 안내)
        ui.postDelayed(() -> checkForUpdate(false), 2500);
    }

    // ---------- 키보드 ----------
    /**
     * 전체 화면 앱에서는 키보드가 올라와도 창이 줄지 않아 아래쪽 입력 칸이 가려진다.
     * 키보드 높이만큼 아래를 비워 화면(웹)이 남은 자리에 맞게 다시 그려지게 한다.
     */
    private View withKeyboardRoom(View content) {
        final android.widget.FrameLayout box = new android.widget.FrameLayout(this);
        box.setBackgroundColor(android.graphics.Color.BLACK);
        box.addView(content, new android.widget.FrameLayout.LayoutParams(
                android.widget.FrameLayout.LayoutParams.MATCH_PARENT,
                android.widget.FrameLayout.LayoutParams.MATCH_PARENT));
        final int min = Math.round(100 * getResources().getDisplayMetrics().density); // 이보다 낮으면 내비게이션 막대
        box.setOnApplyWindowInsetsListener((v, ins) -> {
            boolean r = android.os.Build.VERSION.SDK_INT >= 30;
            int kb = r ? ins.getInsets(android.view.WindowInsets.Type.ime()).bottom : ins.getSystemWindowInsetBottom();
            if (kb < min) kb = 0;
            if (v.getPaddingBottom() != kb) {
                v.setPadding(0, 0, 0, kb);
                if (kb == 0) hideSystemUi(); // 키보드가 닫힌 뒤 위·아래 막대가 남지 않게
            }
            // 웹뷰가 같은 높이를 한 번 더 빼지 않게 키보드 몫은 여기서 쓴 것으로 한다
            if (r) return new android.view.WindowInsets.Builder(ins)
                    .setInsets(android.view.WindowInsets.Type.ime(), android.graphics.Insets.NONE).build();
            return kb > 0 ? ins.replaceSystemWindowInsets(ins.getSystemWindowInsetLeft(), ins.getSystemWindowInsetTop(),
                    ins.getSystemWindowInsetRight(), 0) : ins;
        });
        return box;
    }

    // ---------- 웹 → 앱 다리 ----------
    private final class Bridge {
        /** 휴대폰 설정의 글자 크기 배율(1.0 = 보통) */
        @JavascriptInterface
        public float fontScale() {
            return getResources().getConfiguration().fontScale;
        }

        @JavascriptInterface
        public String appVersion() {
            return currentVersion();
        }

        /** 1인칭 운전 화면: 가로로 돌리기(true) / 세로로 되돌리기(false) */
        @JavascriptInterface
        public void setLandscape(final boolean on) {
            ui.post(() -> {
                try {
                    setRequestedOrientation(on
                            ? android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                            : android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
                    hideSystemUi();
                } catch (Exception ignore) {}
            });
        }

        /**
         * 게임에서 찍은 사진을 휴대폰 갤러리(사진/다윤마을)에 저장한다.
         * 웹뷰는 a[download] 로 받기를 하지 못하므로 앱이 직접 써 준다. 안드로이드 10 이상은 따로 권한이 필요 없다.
         * 돌려주는 값: "ok" 저장됨 · "old" 안드로이드 9 이하라 지원하지 않음 · 그 밖은 실패
         */
        @JavascriptInterface
        public String saveImage(String dataUrl, String name) {
            if (android.os.Build.VERSION.SDK_INT < 29) return "old";
            if (dataUrl == null || !dataUrl.startsWith("data:image/")) return "bad";
            int c = dataUrl.indexOf(',');
            if (c < 0) return "bad";
            android.content.ContentResolver cr = getContentResolver();
            android.net.Uri uri = null;
            try {
                byte[] b = android.util.Base64.decode(dataUrl.substring(c + 1), android.util.Base64.DEFAULT);
                boolean png = dataUrl.startsWith("data:image/png");
                String n = (name == null ? "" : name).replaceAll("[^0-9A-Za-z_-]", "");
                android.content.ContentValues v = new android.content.ContentValues();
                v.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, (n.isEmpty() ? "town_" + System.currentTimeMillis() : n) + (png ? ".png" : ".jpg"));
                v.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, png ? "image/png" : "image/jpeg");
                v.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, android.os.Environment.DIRECTORY_PICTURES + "/다윤마을");
                v.put(android.provider.MediaStore.MediaColumns.IS_PENDING, 1);
                uri = cr.insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                if (uri == null) return "fail";
                try (java.io.OutputStream o = cr.openOutputStream(uri)) {
                    if (o == null) throw new java.io.IOException("no stream");
                    o.write(b);
                }
                v.clear();
                v.put(android.provider.MediaStore.MediaColumns.IS_PENDING, 0);
                cr.update(uri, v, null, null);
                return "ok";
            } catch (Exception e) {
                if (uri != null) try { cr.delete(uri, null, null); } catch (Exception ignore) {}
                return "fail";
            }
        }

        @JavascriptInterface
        public void checkUpdate() {
            ui.post(() -> {
                Toast.makeText(MainActivity.this, "업데이트 확인 중…", Toast.LENGTH_SHORT).show();
                checkForUpdate(true);
            });
        }
    }

    private String currentVersion() {
        try {
            PackageManager pm = getPackageManager();
            return pm.getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "1.0";
        }
    }

    // ---------- 업데이트 ----------
    private void checkForUpdate(final boolean manual) {
        if (updating) return;
        new Thread(() -> {
            try {
                final Updater.Release r = Updater.fetchLatest();
                final String cur = currentVersion();
                ui.post(() -> {
                    if (r != null && Updater.compareVersions(r.version, cur) > 0) {
                        notifyWeb("onUpdateAvailable", r.version);
                        promptUpdate(r, cur);
                    } else {
                        notifyWeb("onUpToDate", cur);
                        if (manual) {
                            Toast.makeText(this, "최신 버전이에요 (v" + cur + ")", Toast.LENGTH_SHORT).show();
                        }
                    }
                });
            } catch (Exception e) {
                if (manual) ui.post(() ->
                        Toast.makeText(this, "업데이트 확인 실패: " + e.getMessage(), Toast.LENGTH_LONG).show());
            }
        }).start();
    }

    /** 웹(index.html)에 업데이트 가능 여부를 알려 버튼 노출을 제어한다. */
    private void notifyWeb(final String fn, final String arg) {
        if (web == null) return;
        final String a = arg == null ? "" : arg.replaceAll("[^0-9A-Za-z._-]", "");
        try { web.evaluateJavascript("window." + fn + "&&window." + fn + "('" + a + "')", null); }
        catch (Exception ignore) {}
    }

    private void promptUpdate(final Updater.Release r, String cur) {
        String notes = r.notes == null ? "" : r.notes.trim();
        if (notes.length() > 900) notes = notes.substring(0, 900) + "…";
        String msg = "현재 v" + cur + " → 새 버전 v" + r.version + "\n\n" + (notes.isEmpty() ? "수정 내용이 등록되지 않았어요." : notes);
        new AlertDialog.Builder(this)
                .setTitle("🎄 새 버전이 있어요")
                .setMessage(msg)
                .setNegativeButton("나중에", null)
                .setPositiveButton("지금 업데이트", (d, w) -> startDownload(r))
                .show();
    }

    private void startDownload(final Updater.Release r) {
        if (updating) return;
        updating = true;

        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        int pad = (int) (20 * getResources().getDisplayMetrics().density);
        box.setPadding(pad, pad, pad, pad);
        final TextView tv = new TextView(this);
        tv.setText("다운로드 중… 0%");
        tv.setGravity(Gravity.CENTER);
        final ProgressBar bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(100);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = pad / 2;
        box.addView(tv);
        box.addView(bar, lp);

        final AlertDialog dlg = new AlertDialog.Builder(this)
                .setTitle("다윤의 숲 v" + r.version)
                .setView(box)
                .setCancelable(false)
                .create();
        dlg.show();

        new Thread(() -> {
            try {
                File apk = Updater.download(this, r, (got, total) -> {
                    final int pct = total > 0 ? (int) (got * 100 / total) : 0;
                    ui.post(() -> {
                        bar.setProgress(pct);
                        tv.setText("다운로드 중… " + pct + "%");
                    });
                });
                ui.post(() -> {
                    tv.setText("설치를 준비하고 있어요…");
                    bar.setProgress(100);
                });
                Updater.install(this, apk);
                ui.post(() -> {
                    if (dlg.isShowing()) dlg.dismiss();
                    updating = false;
                });
            } catch (Exception e) {
                ui.post(() -> {
                    if (dlg.isShowing()) dlg.dismiss();
                    updating = false;
                    Toast.makeText(this, "업데이트 실패: " + e.getMessage(), Toast.LENGTH_LONG).show();
                });
            }
        }).start();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleInstallStatus(intent);
    }

    /** PackageInstaller 세션의 상태 처리 (onCreate / onNewIntent 양쪽에서 호출) */
    private void handleInstallStatus(Intent intent) {
        if (intent == null || !Updater.ACTION_INSTALL_STATUS.equals(intent.getAction())) return;
        int status = intent.getIntExtra(
                android.content.pm.PackageInstaller.EXTRA_STATUS,
                android.content.pm.PackageInstaller.STATUS_FAILURE);
        if (status == android.content.pm.PackageInstaller.STATUS_PENDING_USER_ACTION) {
            // 시스템 설치 확인 화면을 띄운다
            Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirm != null) {
                try { startActivity(confirm); } catch (Exception ignore) {}
            }
        } else if (status == android.content.pm.PackageInstaller.STATUS_SUCCESS) {
            Toast.makeText(this, "업데이트가 완료됐어요 🎉", Toast.LENGTH_SHORT).show();
        } else if (status == android.content.pm.PackageInstaller.STATUS_FAILURE_ABORTED) {
            // 사용자가 취소 — 조용히 무시
        } else if (status != android.content.pm.PackageInstaller.STATUS_FAILURE) {
            String m = intent.getStringExtra(android.content.pm.PackageInstaller.EXTRA_STATUS_MESSAGE);
            Toast.makeText(this, "설치 실패: " + (m == null ? status : m), Toast.LENGTH_LONG).show();
        }
    }

    private void hideSystemUi() {
        Window w = getWindow();
        w.getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
            try { web.evaluateJavascript("window.__resumeAudio&&window.__resumeAudio()", null); } catch (Exception ignore) {}
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        // 앱을 끄거나 백그라운드로 가면 소리를 확실히 멈춘다
        if (web != null) {
            try { web.evaluateJavascript("window.__pauseAudio&&window.__pauseAudio()", null); } catch (Exception ignore) {}
            web.onPause();
        }
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (web != null) {
            try { web.evaluateJavascript("window.__pauseAudio&&window.__pauseAudio()", null); } catch (Exception ignore) {}
            web.onPause();
            web.pauseTimers();
        }
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (web != null) web.resumeTimers();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            try { web.loadUrl("about:blank"); web.onPause(); web.destroy(); } catch (Exception ignore) {}
            web = null;
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        // 게임이 먼저 한 단계 나오게 한다(js/backkey.js). 게임이 대답하지 않으면(로딩 중 등) 앱을 닫는다.
        if (web == null) { super.onBackPressed(); return; }
        final boolean[] answered = {false};
        web.evaluateJavascript("(window.__onBack?window.__onBack():0)", v -> {
            if (answered[0]) return;
            answered[0] = true;
            if (!"1".equals(v)) finish();
        });
        ui.postDelayed(() -> {
            if (answered[0]) return;
            answered[0] = true;
            finish();
        }, 2500);
    }
}
