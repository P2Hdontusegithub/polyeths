package vn.polyeths.game;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * Vỏ Android: chạy game HTML (assets/www) trong WebView toàn màn hình, nằm ngang.
 * Nút Back: tạm dừng / tiếp tục game; ở menu thì thoát ứng dụng.
 */
public class MainActivity extends Activity {
    private static final String EXIT_TITLE = "__polyeths_exit__";
    // View.SYSTEM_UI_FLAG_* (ghi số để biên dịch được với android.jar cũ)
    private static final int IMMERSIVE = 0x00000002 | 0x00000004 | 0x00000100 | 0x00000200 | 0x00000400 | 0x00001000;

    private WebView web;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        web = new WebView(this);
        web.setBackgroundColor(0xFF05070B);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);   // localStorage: lưu map đã mở khoá
        s.setDatabaseEnabled(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setUserAgentString(s.getUserAgentString() + " PolyethsApp/1.0");
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onReceivedTitle(WebView view, String title) {
                if (EXIT_TITLE.equals(title)) finish();
            }
        });
        setContentView(web);
        hideSystemUI();
        if (saved != null) web.restoreState(saved);
        else web.loadUrl("file:///android_asset/www/index.html");
    }

    private void hideSystemUI() {
        getWindow().getDecorView().setSystemUiVisibility(IMMERSIVE);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUI();
    }

    @Override
    public void onBackPressed() {
        // Ở menu: đổi title để báo thoát; còn lại: giả lập phím Esc (tạm dừng / tiếp tục / về menu)
        web.loadUrl("javascript:(function(){var g=window.__polyeths;"
                + "if(!g||g.mode==='menu'){document.title='" + EXIT_TITLE + "';return;}"
                + "window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}));})()");
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
        web.pauseTimers();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        web.resumeTimers();
        hideSystemUI();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
