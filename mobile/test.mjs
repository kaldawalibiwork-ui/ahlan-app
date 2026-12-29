/* اختبار نسخة التطبيق في متصفح مع جسر أصلي مُحاكى:  node test.mjs
   يمشي في الدروس كلها، ويجرب التذكير والرجوع واستعادة التقدم وحواف الشاشة. */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import http from 'node:http';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const page0 = readFileSync(new URL('./www/index.html', import.meta.url));
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(q.url === '/' ? page0 : ''); }).listen(0);
await new Promise((r) => srv.once('listening', r));
const URL0 = `http://localhost:${srv.address().port}/`;
const b = await chromium.launch(), done = [];

const mock = ({ saved, deny }) => {
  const cb = {}, log = [], st = { pending: [], pref: saved || null };
  window.__n = { log, st, cb };
  window.Capacitor = { isNativePlatform: () => true, addListener: (p, e, f) => { cb[p + '.' + e] = f; }, nativePromise: async (p, m, o) => {
    log.push([p, m, o]);
    if (p === 'Preferences') { if (m === 'get') return { value: st.pref }; st.pref = o.value; return; }
    if (p === 'LocalNotifications') {
      if (m === 'requestPermissions') return { display: deny ? 'denied' : 'granted' };
      if (m === 'getPending') return { notifications: st.pending };
      if (m === 'cancel') { const x = o.notifications.map((n) => n.id); st.pending = st.pending.filter((n) => !x.includes(n.id)); return; }
      if (m === 'schedule') { st.pending.push(...o.notifications); return { notifications: o.notifications }; }
    }
    return {};
  } };
};
async function open(opt = {}, ctx = {}) {
  const c = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, locale: 'ar-SA', timezoneId: 'Asia/Riyadh', reducedMotion: 'reduce', ...ctx });
  await c.route(/everyayah/, (r) => r.abort());
  const p = await c.newPage(); p.errs = [];
  p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text()) && p.errs.push(m.text()));
  if (!opt.web) await p.addInitScript(mock, opt);
  if (opt.seed) await p.addInitScript((s) => { if (!localStorage.getItem('ashr-v1')) localStorage.setItem('ashr-v1', s); }, JSON.stringify(opt.seed));
  await p.goto(URL0); await p.waitForSelector('#app *'); return p;
}
const base = (o = {}) => ({ done: {}, cards: {}, notes: {}, acts: {}, mins: {}, rec: 'Husary_128kbps', fs: 1, at: 1, mode: 'auto', eve: false, dim: 0, rs: 1, goal: 5, min: 10, hif: {}, when: '', seen: true, ...o });
const fine = (p, n) => { assert.deepEqual(p.errs, [], n); done.push(n); };
const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);

const tests = {
  async first() {
    const p = await open({}, { reducedMotion: 'no-preference' });
    await p.locator('.hero [data-hello]').click(); await p.locator('.hero [data-open]').first().click(); await p.waitForSelector('.les');
    assert.ok(await p.evaluate(() => __n.log.some((x) => x[0] === 'SplashScreen' && x[1] === 'hide')));
    fine(p, 'أول فتح');
  },
  async reminder() {
    const p = await open({ seed: base({ when: 'بعد الفجر' }) });
    await p.locator('.hero [data-panel]').first().click(); await p.locator('#rem').check(); await p.waitForSelector('#remt');
    let r = await p.evaluate(() => __n.st.pending.map((n) => ({ ...n.schedule, b: n.body, id: n.id, ex: n.isExactNotification })));
    assert.equal(r.length, 30); assert.equal(new Set(r.map((x) => x.id)).size, 30); assert.ok(r.every((x) => x.at instanceof Date && x.at > new Date() && x.ex === false));
    assert.ok(r.every((x) => new Date(x.at).toLocaleTimeString('en-GB', { timeZone: 'Asia/Riyadh' }) === '05:30:00'));
    await p.locator('#remt').fill('21:15'); await p.waitForTimeout(200);
    r = await p.evaluate(() => __n.st.pending.map((n) => n.schedule.at));
    assert.equal(r.length, 30); assert.ok(r.every((x) => new Date(x).toLocaleTimeString('en-GB', { timeZone: 'Asia/Riyadh' }) === '21:15:00'));
    assert.equal(await p.locator('#remt').inputValue(), '21:15');
    await p.locator('#rem').uncheck(); await p.waitForTimeout(200); assert.equal(await p.evaluate(() => __n.st.pending.length), 0);
    fine(p, 'التذكير: تفعيل وتغيير وقت وإيقاف');
  },
  async denied() {
    const p = await open({ deny: 1, seed: base() }); await p.locator('.hero [data-panel]').first().click(); await p.locator('#rem').click();
    await p.waitForFunction(() => /موقوفة/.test(document.querySelector('.rem').textContent)); assert.equal(await p.locator('#rem').isChecked(), false); assert.equal(await p.evaluate(() => __n.st.pending.length), 0);
    fine(p, 'التذكير مع رفض الإذن');
  },
  async restore() {
    const p = await open({ saved: JSON.stringify(base({ at: 9, done: { '1-1': '2026-01-01' } })) });
    await p.waitForFunction(() => __app.S.done['1-1']); assert.ok(await p.evaluate(() => localStorage.getItem('ashr-v1').includes('1-1')));
    const q = await open({ saved: '{"bad":1' }); await q.waitForTimeout(200); assert.ok(await q.locator('.hero').count());
    const z = await open({ saved: JSON.stringify(base({ at: 5 })), seed: base({ at: 50, done: { '1-1': '2026-01-01', '1-5': '2026-01-02' } }) }); await z.waitForTimeout(200);
    assert.equal(await z.evaluate(() => Object.keys(__app.S.done).length), 2);
    fine(p, 'استعادة التقدم من ذاكرة الجهاز'); fine(q, 'نسخة تالفة لا تكسر التطبيق'); fine(z, 'الأحدث لا يُستبدل بالأقدم');
  },
  async back() {
    const p = await open({ seed: base() }), back = () => p.evaluate(() => { __n.cb['App.backButton'](); }), min = () => p.evaluate(() => __n.log.filter((x) => x[1] === 'minimizeApp').length);
    for (const t of ['map', 'read', 'rev', 'me']) { await p.locator(`nav [data-tab=${t}]`).click(); await back(); assert.equal(await p.locator('nav [aria-current]').getAttribute('data-tab'), 'today'); }
    await p.locator('.hero [data-panel]').first().click(); await back(); assert.equal(await p.evaluate(() => document.getElementById('dlg').open), false);
    await p.locator('.hero [data-open]').first().click(); await p.locator('[data-next]').click(); await back(); await back(); assert.equal(await p.locator('.les').count(), 0);
    await p.locator('nav [data-tab=read]').click(); await p.locator('[data-quiet="1"]').click(); await p.locator('.ay').first().click(); assert.equal(await p.locator('.sheet').count(), 1);
    await back(); assert.equal(await p.locator('.sheet').count(), 0); await back(); assert.equal(await p.locator('nav').count(), 1);
    assert.equal(await min(), 0); await back(); await back(); assert.ok(await min() >= 1);
    fine(p, 'زر الرجوع');
  },
  async ask() {
    const p = await open({ seed: base() }); await p.locator('.hero [data-open]').first().click();
    for (let i = 0; i < 60 && !(await p.locator('.foot [data-exit]').count()); i++) await p.locator('.foot [data-next]').click();
    await p.locator('.foot [data-exit]').click(); await p.waitForSelector('[data-remon]'); await p.locator('[data-remon]').click(); await p.waitForFunction(() => __n.st.pending.length === 30);
    assert.equal(await p.evaluate(() => document.getElementById('dlg').open), false);
    const f = await p.evaluate(() => __n.st.pending.map((n) => n.schedule.at).sort((a, b) => a - b)[0]);
    const d = (x) => new Date(x).toLocaleDateString('en-CA', { timeZone: 'Asia/Riyadh' }); assert.notEqual(d(f), d(Date.now()));
    fine(p, 'عرض التذكير بعد أول درس، ولا تذكير في يوم أُنجز');
  },
  async colours() {
    for (const [scheme, mode, bg] of [['light', 'auto', 'rgb(236, 239, 223)'], ['dark', 'auto', 'rgb(21, 27, 20)'], ['dark', 'day', 'rgb(236, 239, 223)'], ['light', 'dark', 'rgb(21, 27, 20)'], ['light', 'night', 'rgb(23, 17, 11)']]) {
      const p = await open({ seed: base({ mode }) }, { colorScheme: scheme }); assert.equal(await p.evaluate(() => getComputedStyle(document.body).backgroundColor), bg, scheme + mode); fine(p, `الألوان ${scheme}/${mode}`); await p.context().close();
    }
  },
  async audio() {
    const p = await open({ seed: base() }); await p.locator('.hero [data-open]').first().click(); await p.locator('[data-play]').click();
    await p.waitForFunction(() => /تحتاج التلاوة إلى الإنترنت/.test(document.querySelector('.les').textContent)); fine(p, 'رسالة الصوت بلا إنترنت');
  },
  async edges() {
    const p = await open({ seed: base() });
    await p.evaluate(() => { for (const [k, v] of [['top', 40], ['bottom', 34]]) document.documentElement.style.setProperty('--safe-area-inset-' + k, v + 'px'); });
    for (const t of ['today', 'map', 'read', 'rev', 'me']) {
      await p.locator(`nav [data-tab=${t}]`).click(); await p.evaluate(() => scrollTo(0, 0));
      const top = await p.evaluate(() => Math.min(...[...document.querySelectorAll('#app button,#app h1,#app h2,#app p')].filter((e) => e.offsetParent && e.getBoundingClientRect().height).map((e) => e.getBoundingClientRect().top)));
      assert.ok(top >= 40, `${t}: ${top}`); assert.ok(await p.evaluate(() => Math.max(...[...document.querySelectorAll('nav button')].map((e) => e.getBoundingClientRect().bottom)) <= innerHeight - 34), t);
    }
    await p.locator('nav [data-tab=today]').click(); await p.locator('.hero [data-open]').first().click();
    assert.ok(await p.evaluate(() => document.querySelector('.les .top button').getBoundingClientRect().top >= 40 && document.querySelector('.foot [data-next]').getBoundingClientRect().bottom <= innerHeight - 34));
    fine(p, 'حواف الشاشة');
  },
  async csp() {
    const p = await open({ seed: base({ notes: { '1-1': '<img src=x onerror="window.__x=1">' } }) }); await p.locator('nav [data-tab=me]').click(); await p.waitForTimeout(150);
    assert.equal(await p.evaluate(() => window.__x), undefined);
    assert.equal(await p.evaluate(() => new Promise((r) => { const s = document.createElement('script'); s.textContent = 'window.__y=1'; document.body.append(s); setTimeout(() => r(window.__y), 100); })), undefined); done.push('منع الحقن');
  },
};
/* الدروس الأربعة والستون: كل محطة وكل بطاقة، بأربع حالات للشاشة والخط */
const all = (fs, w, h, mode, from, to) => async () => {
  const p = await open({ seed: base({ fs, mode }) }, { viewport: { width: w, height: h } });
  const n = await p.evaluate(async ([from, to]) => {
    const T = () => new Promise((r) => setTimeout(r)), $ = (s) => document.querySelector(s), bad = []; let cards = 0;
    for (let i = from; i < to; i++) {
      $('nav [data-tab=map]').click(); const o = $(`#app [data-open="${i}"]`) || $('#app [data-open]'); const x = document.createElement('button'); x.dataset.open = i; x.dataset.at = 1; o.closest('#app').append(x); x.click();
      for (let k = 0; k < 90; k++) {
        const W = document.documentElement.scrollWidth - innerWidth; if (W > 1) bad.push([i, k, W]); cards++;
        if (/undefined|NaN|\[object/.test($('#app').innerText)) bad.push([i, k, 'نص']);
        const f = $('.foot [data-exit]'); if (f) { f.click(); $('#dlg').open && $('#dlg').close(); break; }
        const e = $('.stg .opt button:not([disabled])'), a = $('.foot [data-nx]'), m = $('.bank:not(.slot) button');
        if (a) a.click(); else if (e) e.click(); else if (m) m.click(); else { const l = [...document.querySelectorAll('.mt [data-ml]:not([disabled])')][0]; if (l) { l.click(); for (const r of document.querySelectorAll('.mt [data-mr]:not([disabled])')) { if (!$('.mt [aria-pressed=true]')) $('.mt [data-ml]:not([disabled])')?.click(); const id = r.dataset.mr; $(`.mt [data-mr="${id}"]:not([disabled])`)?.click(); } if (++window.__g > 40) { window.__g = 0; $('.foot [data-next]').click(); } } else $('.foot [data-next]').click(); }
        if (k === 89) bad.push([i, 'لم يكتمل']); if (k % 10 === 0) await T();
      }
    }
    return { cards, bad, done: Object.keys(__app.S.done).length };
  }, [from, to]);
  assert.deepEqual(n.bad, []); assert.equal(n.done, to - from); fine(p, `الدروس ${from + 1}-${to}، خط ${fs}، عرض ${w}، ${n.cards} شاشة`);
};
for (const [i, [fs, w, h, m]] of [[1, 390, 844, 'day'], [1.45, 320, 568, 'dark'], [1.2, 820, 1180, 'night']].entries()) for (let k = 0; k < 64; k += 32) tests[`all${i}-${k}`] = all(fs, w, h, m, k, k + 32);

const res = await Promise.allSettled(Object.entries(tests).map(async ([k, f]) => { try { await f(); } catch (e) { throw new Error(k + ': ' + (e.message || e)); } }));
await b.close(); srv.close();
process.stdout.write(done.map((d) => '  سليم  ' + d).join('\n') + '\n');
const f = res.filter((r) => r.status === 'rejected'); f.forEach((r) => process.stdout.write('  خطأ  ' + r.reason.message.slice(0, 900) + '\n'));
process.stdout.write(`${done.length} فحصًا سليمًا، ${f.length} خطأ\n`); process.exit(f.length ? 1 : 0);
