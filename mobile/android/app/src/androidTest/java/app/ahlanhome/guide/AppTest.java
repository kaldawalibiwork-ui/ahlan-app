package app.ahlanhome.guide;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import android.accessibilityservice.AccessibilityService;
import android.webkit.WebView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

/** يشغل التطبيق نفسه على جهاز محاكى، ويتأكد من الجسر الأصلي لا من محاكاته. */
@RunWith(AndroidJUnit4.class)
public class AppTest {

    private ActivityScenario<MainActivity> app;

    private String js(String code) throws Exception {
        String[] out = new String[1];
        CountDownLatch done = new CountDownLatch(1);
        app.onActivity(a -> {
            WebView w = a.getBridge().getWebView();
            w.evaluateJavascript("(()=>{try{return String(" + code + ")}catch(e){return 'ERR '+e}})()", v -> {
                out[0] = v;
                done.countDown();
            });
        });
        assertTrue("لا رد من الصفحة", done.await(20, TimeUnit.SECONDS));
        return out[0].replaceAll("^\"|\"$", "");
    }

    private void until(String code, int seconds) throws Exception {
        String last = "";
        for (int i = 0; i < seconds * 4; i++) {
            last = js(code);
            if ("true".equals(last)) return;
            Thread.sleep(250);
        }
        throw new AssertionError(code + " => " + last + " | " + js("document.body.innerText.slice(0,200)") + " | " + js("navigator.userAgent"));
    }

    private void open() throws Exception {
        app = ActivityScenario.launch(MainActivity.class);
        until("!!(window.__app&&document.querySelector('#app .top'))", 60);
        Thread.sleep(700);
    }

    private static final String WIPE_PAGE = "(localStorage.clear(),__app.IDB.run('readwrite',s=>s.clear()).then(()=>window.__w=1),1)";

    @Before
    public void clean() throws Exception {
        open();
        js("(Capacitor.nativePromise('Preferences','clear',{}),Capacitor.nativePromise('Filesystem','rmdir',{path:'media',directory:'LIBRARY',recursive:true}).catch(()=>0)," + WIPE_PAGE + ",1)");
        Thread.sleep(800);
        app.close();
        open();
        until("__app.S.profiles.length===0", 10);
    }

    private boolean front() {
        boolean[] f = new boolean[1];
        app.onActivity(a -> f[0] = a.hasWindowFocus());
        return f[0];
    }

    private void waitFront(boolean want, String why) throws Exception {
        for (int i = 0; i < 240 && front() != want; i++) Thread.sleep(250);
        assertEquals(why, want, front());
    }

    private void press() throws Exception {
        InstrumentationRegistry.getInstrumentation().getUiAutomation().performGlobalAction(AccessibilityService.GLOBAL_ACTION_BACK);
        Thread.sleep(900);
    }

    /** زر الرجوع يذهب إلى النافذة التي في الواجهة، والهاتف حديث الإقلاع قد يضع فوقنا نافذة غيرنا. */
    private void back() throws Exception {
        waitFront(true, "نافذة التطبيق ليست في الواجهة");
        press();
    }

    /** نافذة من النظام فتحت فوقنا: نقفلها بزر الرجوع. */
    private void closeSystemWindow(String what) throws Exception {
        waitFront(false, "لم تفتح نافذة " + what);
        Thread.sleep(1500);
        /* النافذة قد تتأخر في الاختفاء. ضغطة زائدة تصغر التطبيق نفسه */
        for (int i = 0; i < 4 && !front(); i++) {
            press();
            for (int k = 0; k < 24 && !front(); k++) Thread.sleep(250);
        }
        waitFront(true, "لم تقفل نافذة " + what);
    }

    @Test
    public void filesAndPhotosSurviveAnEmptyPageMemory() throws Exception {
        assertEquals("true", js("__app.nat"));
        js("document.querySelector('[data-a=start][data-v=villa]').click()");
        until("__app.S.page==='edit'", 10);
        js("(__app.IDB.put('img_test_1',new Blob(['hello'],{type:'image/png'})).then(()=>window.__p=1),1)");
        until("window.__p===1", 10);
        Thread.sleep(2500);
        js(WIPE_PAGE);
        until("window.__w===1", 10);
        app.close();
        open();
        until("__app.S.profiles.length===1", 10);
        js("(__app.IDB.get('img_test_1').then(b=>window.__g=b?b.size+b.type:'none'),1)");
        until("window.__g==='5image/png'", 10);
    }

    @Test
    public void backButtonClosesThenGoesHome() throws Exception {
        js("document.querySelector('[data-a=start][data-v=villa]').click()");
        until("__app.S.page==='edit'", 10);
        js("document.querySelector('.room[data-a=panel]').click()");
        until("!!document.querySelector('.sheet')", 8);
        back();
        until("!document.querySelector('.sheet')&&__app.S.page==='edit'", 8);
        back();
        until("__app.S.page==='files'", 8);
        back();
        until("__app.S.page==='home'", 8);
    }

    @Test
    public void shareSheetGetsTheFile() throws Exception {
        js("(navigator.share({files:[new File(['<b>x</b>'],'\\u0628\\u064a\\u062a\\u064a 1.html',{type:'text/html'})]}).then(()=>window.__s='ok').catch(e=>window.__s=e.name),1)");
        closeSystemWindow("المشاركة");
        until("window.__s==='ok'||window.__s==='AbortError'", 15);
    }

    @Test
    public void userPicksWhereToSave() throws Exception {
        js("(__app.download('ahlan-qr.png',new Blob(['x'],{type:'image/png'}),'image/png').then(r=>window.__d=String(r)),1)");
        closeSystemWindow("الحفظ");
        until("window.__d==='false'", 15);
        assertEquals("false", js("/ما قدرنا/.test(document.body.innerText)"));
        /* لا يقرأ ملفا من خارج مجلده المؤقت */
        js("(Capacitor.nativePromise('AhlanDevice','save',{uri:'file:///data/data/app.ahlanhome.guide/shared_prefs/CapacitorStorage.xml',name:'x'}).then(()=>window.__x='HOLE').catch(e=>window.__x=e.message),1)");
        until("window.__x==='bad file'", 10);
    }

    @Test
    public void paperOpensInThePrinterWindow() throws Exception {
        js("(__app.showDoc('<!DOCTYPE html><meta charset=utf-8><h1>\\u0623\\u0647\\u0644\\u0627</h1><script>document.title=1</script>','Ahlan'),1)");
        closeSystemWindow("الطباعة");
        assertEquals("false", js("/ما قدرنا/.test(document.body.innerText)"));
    }

    @Test
    public void voiceAnswers() throws Exception {
        js("(Capacitor.nativePromise('AhlanDevice','voices',{}).then(r=>window.__v=r.list.join()),1)");
        until("typeof window.__v==='string'", 60);
        js("(()=>{const u=new SpeechSynthesisUtterance('hello');u.lang='en-US';u.onend=()=>window.__e='end';u.onerror=()=>window.__e='error';speechSynthesis.speak(u);return 1})()");
        until("window.__e==='end'||window.__e==='error'", 60);
        if (js("window.__v").contains("en-US")) assertEquals("صوت الجوال موجود ولم ينطق", "end", js("window.__e"));
    }

    @Test
    public void layoutStaysInsideTheScreen() throws Exception {
        until("document.querySelector('.villa.ready')?true:'still '+document.querySelector('.villa').dataset.still", 40);
        js("document.querySelector('[data-a=start][data-v=villa]').click()");
        for (String t : new String[] { "edit", "share", "files", "home" }) {
            js("(location.hash='" + t + "',1)");
            until("__app.S.page==='" + t + "'", 10);
            Thread.sleep(400);
            assertEquals(t, "true", js("document.documentElement.scrollWidth<=innerWidth+1"));
            assertEquals(t, "true", js("document.querySelector('.top a,.bar-top a').getBoundingClientRect().top>=(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top'))||0)"));
        }
    }
}
