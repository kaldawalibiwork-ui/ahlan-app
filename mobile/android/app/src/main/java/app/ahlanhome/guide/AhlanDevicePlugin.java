package app.ahlanhome.guide;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** ما لا تقدر عليه صفحة التطبيق في أندرويد: النطق والحفظ والطباعة. */
@CapacitorPlugin(name = "AhlanDevice")
public class AhlanDevicePlugin extends Plugin {

    private static final String[] LANGS = { "ar-SA", "en-US", "hi-IN", "ur-PK", "bn-BD", "am-ET", "sw-KE", "fil-PH", "id-ID" };
    private TextToSpeech tts;
    private int state = 0; // 0 لم يبدأ، 1 يبدأ، 2 جاهز، 3 لا يوجد
    private final List<Runnable> waiting = new ArrayList<>();
    private WebView paper;

    /* ---------- الصوت ---------- */
    private synchronized void whenReady(Runnable r) {
        if (state >= 2) {
            r.run();
            return;
        }
        waiting.add(r);
        if (state == 1) return;
        state = 1;
        tts = new TextToSpeech(getContext(), status -> {
            synchronized (AhlanDevicePlugin.this) {
                state = status == TextToSpeech.SUCCESS ? 2 : 3;
                if (state == 2) tts.setOnUtteranceProgressListener(listener);
                List<Runnable> all = new ArrayList<>(waiting);
                waiting.clear();
                for (Runnable x : all) x.run();
            }
        });
    }

    private final UtteranceProgressListener listener = new UtteranceProgressListener() {
        @Override
        public void onStart(String id) {}

        @Override
        public void onDone(String id) {
            spoken(id, false);
        }

        @Override
        public void onError(String id) {
            spoken(id, true);
        }
    };

    private void spoken(String id, boolean bad) {
        JSObject o = new JSObject();
        o.put("id", id);
        if (bad) o.put("bad", true);
        notifyListeners("spoken", o);
    }

    @PluginMethod
    public void voices(PluginCall call) {
        whenReady(() -> {
            JSArray list = new JSArray();
            if (state == 2) for (String l : LANGS) {
                if (tts.isLanguageAvailable(Locale.forLanguageTag(l)) >= TextToSpeech.LANG_AVAILABLE) list.put(l);
            }
            call.resolve(new JSObject().put("list", list));
        });
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", ""), id = call.getString("id", "u"), lang = call.getString("lang", "en-US");
        float rate = call.getFloat("rate", 1f);
        whenReady(() -> {
            if (state != 2 || tts.setLanguage(Locale.forLanguageTag(lang)) < TextToSpeech.LANG_AVAILABLE) {
                call.reject("no voice");
                return;
            }
            tts.setSpeechRate(Math.max(0.3f, Math.min(1.5f, rate)));
            int max = TextToSpeech.getMaxSpeechInputLength() - 1;
            int ok = tts.speak(text.length() > max ? text.substring(0, max) : text, TextToSpeech.QUEUE_ADD, null, id);
            if (ok == TextToSpeech.SUCCESS) call.resolve();
            else call.reject("no voice");
        });
    }

    @PluginMethod
    public void hush(PluginCall call) {
        if (state == 2) tts.stop();
        call.resolve();
    }

    /* ---------- الحفظ: المستخدم يختار المكان، فلا نحتاج إذن الملفات ---------- */
    @PluginMethod
    public void save(PluginCall call) {
        if (source(call) == null) {
            call.reject("bad file");
            return;
        }
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("type", "application/octet-stream"))
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "ahlan"));
        try {
            startActivityForResult(call, i, "picked");
        } catch (Exception e) {
            call.reject("no picker");
        }
    }

    /** لا نقرأ إلا من مجلد out المؤقت. */
    private File source(PluginCall call) {
        try {
            String path = Uri.parse(call.getString("uri", "")).getPath();
            if (path == null) return null;
            File f = new File(path).getCanonicalFile(), dir = new File(getContext().getCacheDir(), "out").getCanonicalFile();
            return f.isFile() && dir.equals(f.getParentFile()) ? f : null;
        } catch (Exception e) {
            return null;
        }
    }

    @ActivityCallback
    private void picked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri to = result.getResultCode() == Activity.RESULT_OK && result.getData() != null ? result.getData().getData() : null;
        if (to == null) {
            call.resolve(new JSObject().put("saved", false));
            return;
        }
        File from = source(call);
        new Thread(() -> {
            try (InputStream in = new FileInputStream(from); OutputStream out = getContext().getContentResolver().openOutputStream(to, "wt")) {
                byte[] b = new byte[65536];
                for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
                call.resolve(new JSObject().put("saved", true));
            } catch (Exception e) {
                call.reject("write failed");
            }
        })
            .start();
    }

    /* ---------- الطباعة: صفحة منفصلة بلا سكربت ولا إنترنت ---------- */
    @PluginMethod
    public void print(PluginCall call) {
        String html = call.getString("html", ""), name = call.getString("name", "Ahlan");
        getActivity()
            .runOnUiThread(() -> {
                WebView w = new WebView(getActivity());
                WebSettings s = w.getSettings();
                s.setJavaScriptEnabled(false);
                s.setAllowFileAccess(false);
                s.setAllowContentAccess(false);
                s.setBlockNetworkLoads(true);
                w.setWebViewClient(
                    new WebViewClient() {
                        private boolean done;

                        @Override
                        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                            return true;
                        }

                        @Override
                        public void onPageFinished(WebView v, String url) {
                            if (done) return;
                            done = true;
                            try {
                                PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                                pm.print(name, v.createPrintDocumentAdapter(name), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                                call.resolve();
                            } catch (Exception e) {
                                call.reject("no printing");
                            }
                        }
                    }
                );
                paper = w; // يبقى حيا حتى تنتهي الطباعة
                w.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
            });
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) tts.shutdown();
        paper = null;
    }
}
