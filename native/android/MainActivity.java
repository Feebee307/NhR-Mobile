package de.notenhubreworked.mobile;

import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends BridgeActivity {
    @Override
    protected void load() {
        bridgeBuilder.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView webView) {
                String url = webView.getUrl();
                if (url == null || !url.startsWith("https://notenhubreworked.lovable.app")) {
                    return;
                }
                try (InputStream input = getAssets().open("nhr-overlay.js");
                     ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                    byte[] buffer = new byte[4096];
                    int count;
                    while ((count = input.read(buffer)) != -1) {
                        output.write(buffer, 0, count);
                    }
                    String script = new String(output.toByteArray(), StandardCharsets.UTF_8);
                    webView.evaluateJavascript(script, null);
                } catch (Exception ignored) {
                    // The website remains fully usable if the optional cover cannot be injected.
                }
            }
        });
        super.load();
    }
}
