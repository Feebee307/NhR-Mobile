package de.notenhubreworked.mobile;

import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final String VERSION_URL = "https://notenhubreworked.lovable.app/";
    private static final String PREFS_NAME = "nhr_version_cache";
    private static final String DEFAULT_VERSION = "1.8.6";
    private static final String DEFAULT_RELEASE = "REBRANDING";
    private static final int CONNECT_TIMEOUT_MS = 3500;
    private static final int READ_TIMEOUT_MS = 3500;
    private static final int MAX_HTML_BYTES = 262144;

    private volatile WebView activeWebView;

    private static final class VersionInfo {
        final String version;
        final String release;

        VersionInfo(String version, String release) {
            this.version = version;
            this.release = release;
        }
    }

    @Override
    protected void load() {
        bridgeBuilder.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView webView) {
                activeWebView = webView;
                VersionInfo cached = readCachedVersion();
                String url = webView.getUrl();

                if (isNhRWebsite(url)) {
                    injectWebsiteOverlay(webView, cached);
                } else {
                    webView.evaluateJavascript(buildVersionUpdateScript(cached), null);
                }
            }
        });

        // Start the remote lookup while the native splash page is loading.
        // The request runs off the UI thread and never delays app startup.
        new Thread(this::refreshVersionFromWebsite, "nhr-version-check").start();
        super.load();
    }

    private boolean isNhRWebsite(String url) {
        return url != null && url.startsWith(VERSION_URL);
    }

    private VersionInfo readCachedVersion() {
        return new VersionInfo(
            getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
                .getString("version", DEFAULT_VERSION),
            getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
                .getString("release", DEFAULT_RELEASE)
        );
    }

    private void refreshVersionFromWebsite() {
        HttpURLConnection connection = null;
        try {
            String requestUrl = VERSION_URL + (VERSION_URL.contains("?") ? "&" : "?")
                + "nhr-check=" + System.currentTimeMillis();
            connection = (HttpURLConnection) new URL(requestUrl).openConnection();
            connection.setRequestMethod("GET");
            connection.setConnectTimeout(CONNECT_TIMEOUT_MS);
            connection.setReadTimeout(READ_TIMEOUT_MS);
            connection.setUseCaches(false);
            connection.setInstanceFollowRedirects(true);
            connection.setRequestProperty("Cache-Control", "no-cache, no-store");
            connection.setRequestProperty("Pragma", "no-cache");
            connection.setRequestProperty("Accept", "text/html");

            if (connection.getResponseCode() != HttpURLConnection.HTTP_OK) {
                return;
            }

            String html;
            try (InputStream input = connection.getInputStream();
                 ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[4096];
                int count;
                int total = 0;
                while ((count = input.read(buffer)) != -1) {
                    total += count;
                    if (total > MAX_HTML_BYTES) {
                        return;
                    }
                    output.write(buffer, 0, count);
                }
                html = output.toString(StandardCharsets.UTF_8.name());
            }

            String version = readMetaContent(html, "nhr-version");
            String release = readMetaContent(html, "nhr-release");
            if (!isValidValue(version, 64) || !isValidValue(release, 100)) {
                return;
            }

            VersionInfo latest = new VersionInfo(version, release);
            getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
                .edit()
                .putString("version", latest.version)
                .putString("release", latest.release)
                .apply();

            runOnUiThread(() -> {
                WebView webView = activeWebView;
                if (webView != null) {
                    webView.evaluateJavascript(buildVersionUpdateScript(latest), null);
                }
            });
        } catch (Exception ignored) {
            // Keep the last cached values; an unavailable network must not block startup.
        } finally {
            if (connection != null) {
                connection.disconnect();
            }
        }
    }

    private String readMetaContent(String html, String wantedName) {
        Matcher tags = Pattern.compile("(?is)<meta\\b[^>]*>").matcher(html);
        while (tags.find()) {
            String tag = tags.group();
            String name = readAttribute(tag, "name");
            if (wantedName.equalsIgnoreCase(name)) {
                return readAttribute(tag, "content");
            }
        }
        return null;
    }

    private String readAttribute(String tag, String attribute) {
        String expression = "(?is)\\b" + Pattern.quote(attribute)
            + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))";
        Matcher matcher = Pattern.compile(expression).matcher(tag);
        if (!matcher.find()) {
            return null;
        }
        for (int i = 1; i <= 3; i++) {
            if (matcher.group(i) != null) {
                return matcher.group(i).trim();
            }
        }
        return null;
    }

    private boolean isValidValue(String value, int maxLength) {
        return value != null && !value.trim().isEmpty() && value.length() <= maxLength;
    }

    private String buildVersionUpdateScript(VersionInfo info) {
        String version = JSONObject.quote(info.version);
        String release = JSONObject.quote(info.release);
        return "(function(){"
            + "var info={version:" + version + ",release:" + release + "};"
            + "window.__NHR_VERSION_INFO__=info;"
            + "var block=document.querySelector('.version');"
            + "if(block){block.textContent='NhR · Version '+info.version+'\\n'+info.release;"
            + "block.style.whiteSpace='pre-line';}"
            + "if(typeof window.__NHR_UPDATE_VERSION__==='function'){"
            + "window.__NHR_UPDATE_VERSION__();}"
            + "})();";
    }

    private void injectWebsiteOverlay(WebView webView, VersionInfo info) {
        try (InputStream input = getAssets().open("nhr-overlay.js");
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[4096];
            int count;
            while ((count = input.read(buffer)) != -1) {
                output.write(buffer, 0, count);
            }
            String overlayScript = new String(output.toByteArray(), StandardCharsets.UTF_8);
            webView.evaluateJavascript(
                buildVersionUpdateScript(info) + "\\n" + overlayScript,
                null
            );
        } catch (Exception ignored) {
            // The website remains fully usable if the optional cover cannot be injected.
        }
    }
}
