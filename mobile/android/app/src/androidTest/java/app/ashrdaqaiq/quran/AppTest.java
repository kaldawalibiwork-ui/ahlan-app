package app.ashrdaqaiq.quran;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import android.Manifest;
import android.accessibilityservice.AccessibilityService;
import android.app.NotificationManager;
import android.content.Context;
import android.os.Build;
import android.webkit.WebView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.rule.GrantPermissionRule;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.runner.RunWith;

/** يشغّل التطبيق نفسه على جهاز محاكى، ويتأكد من الجسر الأصلي لا من محاكاته. */
@RunWith(AndroidJUnit4.class)
public class AppTest {

    @Rule
    public GrantPermissionRule perms = Build.VERSION.SDK_INT >= 33
        ? GrantPermissionRule.grant(Manifest.permission.POST_NOTIFICATIONS, Manifest.permission.RECORD_AUDIO)
        : GrantPermissionRule.grant(Manifest.permission.RECORD_AUDIO);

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
        until("!!(window.__app&&document.querySelector('#app .hero'))", 60);
    }

    @Before
    public void clean() throws Exception {
        open();
        js("(Capacitor.nativePromise('Preferences','clear',{}),localStorage.clear(),1)");
        Thread.sleep(800);
        app.close();
        open();
    }

    @Test
    public void lessonIsSavedAndRestored() throws Exception {
        assertEquals("true", js("__app.nat"));
        js("document.querySelector('.hero [data-hello]').click()");
        js("document.querySelector('.hero [data-open]').click()");
        until("!!document.querySelector('.les')", 10);
        js("document.querySelector('.foot [data-next]').click()");
        Thread.sleep(1500);
        js("(localStorage.clear(),1)");
        app.close();
        open();
        until("__app.S.prog&&__app.S.prog.step>=1", 10);
    }

    @Test
    public void reminderReachesTheSystem() throws Exception {
        js("document.querySelector('.hero [data-hello]').click()");
        js("__app.panel()");
        js("document.getElementById('rem').click()");
        until("!!document.getElementById('remt')", 15);
        js("(window.__p=0,Capacitor.nativePromise('LocalNotifications','getPending',{}).then(r=>window.__p=r.notifications.length),1)");
        for (int i = 0; i < 20 && !"30".equals(js("window.__p")); i++) {
            js("(Capacitor.nativePromise('LocalNotifications','getPending',{}).then(r=>window.__p=r.notifications.length),1)");
            Thread.sleep(300);
        }
        assertEquals("30", js("window.__p"));
        js("(Capacitor.nativePromise('LocalNotifications','schedule',{notifications:[{...__app.remList()[0],id:7,schedule:{at:new Date(Date.now()+5000).toISOString(),allowWhileIdle:true}}]}).catch(e=>window.__e=e.message),1)");
        NotificationManager nm = (NotificationManager) InstrumentationRegistry.getInstrumentation()
            .getTargetContext()
            .getSystemService(Context.NOTIFICATION_SERVICE);
        for (int i = 0; i < 150 && nm.getActiveNotifications().length == 0; i++) Thread.sleep(1000);
        assertEquals("لم يصل الإشعار " + js("window.__e"), 1, nm.getActiveNotifications().length);
        nm.cancelAll();
    }

    @Test
    public void backButtonClosesThenGoesHome() throws Exception {
        js("document.querySelector('.hero [data-hello]').click()");
        js("document.querySelector('nav [data-tab=map]').click()");
        js("__app.panel()");
        back();
        until("!document.getElementById('dlg').open", 8);
        back();
        until("document.querySelector('nav [aria-current]').dataset.tab==='today'", 8);
    }

    private void back() throws Exception {
        InstrumentationRegistry.getInstrumentation().getUiAutomation().performGlobalAction(AccessibilityService.GLOBAL_ACTION_BACK);
        Thread.sleep(700);
    }

    @Test
    public void microphoneRecords() throws Exception {
        js(
            "(window.__m='',navigator.mediaDevices.getUserMedia({audio:true}).then(s=>{const r=new MediaRecorder(s);r.ondataavailable=e=>window.__m='ok '+(e.data.size>0);r.start();setTimeout(()=>{r.stop();s.getTracks().forEach(t=>t.stop())},1200)}).catch(e=>window.__m=e.name),1)"
        );
        until("window.__m==='ok true'||window.__m==='NotFoundError'", 20);
    }

    @Test
    public void layoutStaysInsideTheScreen() throws Exception {
        js("document.querySelector('.hero [data-hello]').click()");
        for (String t : new String[] { "map", "read", "rev", "me", "today" }) {
            js("document.querySelector('nav [data-tab=" + t + "]').click()");
            Thread.sleep(300);
            assertEquals(t, "true", js("document.documentElement.scrollWidth<=innerWidth+1"));
            assertEquals(t, "true", js("document.querySelector('nav button').getBoundingClientRect().bottom<=innerHeight"));
        }
    }
}
