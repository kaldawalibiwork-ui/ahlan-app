/* يفحص صفحة التطبيق مع جسر مقلد:  python3 ../build.py ثم node test.mjs
   الحفظ والاسترجاع، والمشاركة والحفظ والطباعة والصوت، وزر الرجوع، وحواف الشاشة. الجهاز الحقيقي في android و ios-tests */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import http from 'node:http';
const { chromium } = createRequire(import.meta.url)('playwright');
const H = new URL('.', import.meta.url).pathname, SHOTS = process.argv[2] || '';
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(readFileSync(H + 'www/index.html')); }).listen(0); await new Promise((k) => srv.once('listening', k));
const U = `http://localhost:${srv.address().port}/`, b = await chromium.launch(); let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + n + (c ? '' : '  -> ' + String(x).slice(0, 300))); }; // security-ok: أداة فحص لا تنشر
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64');

function phone(os) { /* ذاكرة الجوال تبقى خارج الصفحة */
  const d = { pref: {}, file: {}, log: [], cancelShare: false, noFile: false };
  d.native = async (p, m, o) => {
    const k = `${o.directory}/${o.path}`;
    if (m === 'writeFile') { if (d.noFile) throw new Error('no space'); d.file[k] = o.data; return { uri: 'file:///x/' + k }; }
    if (m === 'appendFile') { d.file[k] += o.data; return {}; }
    if (m === 'readFile') { if (!(k in d.file)) throw new Error('missing'); return { data: d.file[k] }; }
    if (m === 'deleteFile') { if (!(k in d.file)) throw new Error('missing'); delete d.file[k]; return {}; }
    if (m === 'rename') { const f = `${o.directory}/${o.from}`; d.file[`${o.toDirectory}/${o.to}`] = d.file[f]; delete d.file[f]; return {}; }
    if (m === 'rmdir') { for (const z of Object.keys(d.file)) if (z.startsWith(k + '/')) delete d.file[z]; return {}; }
    if (m === 'getUri') return { uri: 'file:///x/' + k };
    if (p === 'Preferences') { if (m === 'get') return { value: d.pref[o.key] ?? null }; if (m === 'set') d.pref[o.key] = o.value; if (m === 'remove') delete d.pref[o.key]; return {}; }
    d.log.push([p + '.' + m, o]); if (m === 'share' && d.cancelShare) throw new Error('Share canceled');
    return m === 'save' ? { saved: true } : m === 'voices' ? { list: ['ar-SA', 'en-US', 'hi-IN'] } : {};
  };
  d.did = (n) => d.log.filter((x) => x[0] === n).map((x) => x[1]); d.os = os; return d;
}
const errs = [];
async function open(d, w = 390, h = 844, x = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'ar-SA', hasTouch: true, ...x }), p = await c.newPage(); p.setDefaultTimeout(8000);
  await c.route((u) => !String(u).startsWith(U) && !/^(blob|data):/.test(String(u)), (r) => r.abort());
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) errs.push(m.text()); });
  await c.exposeFunction('__native', async (a, m, o) => { try { return { v: await d.native(a, m, o || {}) }; } catch (e) { return { e: e.message }; } });
  await c.addInitScript((os) => {
    const L = {}; window.__fire = (p, e, x) => (L[p + e] || []).forEach((f) => f(x || {})); if (os === 'android') delete window.speechSynthesis;
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => os, addListener: (p, e, f) => { (L[p + e] = L[p + e] || []).push(f); }, nativePromise: async (p, m, o) => { const r = await window.__native(p, m, JSON.parse(JSON.stringify(o || {}))); if (r.e) throw new Error(r.e); return r.v; } };
    addEventListener('DOMContentLoaded', () => { const s = document.documentElement.style; s.setProperty('--safe-area-inset-top', '47px'); s.setProperty('--safe-area-inset-bottom', '34px'); });
  }, d.os);
  await p.goto(U); await p.waitForTimeout(250); return p;
}
const back = (p) => p.evaluate(() => __fire('App', 'backButton')).then(() => p.waitForTimeout(120));
const over = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);

for (const os of ['android', 'ios']) {
  console.log(os); const d = phone(os); let p = await open(d); // security-ok: أداة فحص لا تنشر
  await p.waitForTimeout(400); ok('splash hidden once, soon', d.did('SplashScreen.hide').length === 1);
  ok('no sign in, no prices', await p.evaluate(() => !document.querySelector('[data-a=account],[data-a=plans],.price') && !/تسجيل دخولك|ريال/.test(document.body.innerText)));
  await p.click('[data-a=start][data-v=villa]'); await p.waitForTimeout(700);
  ok('file kept in the phone', JSON.parse(JSON.parse(d.pref.ahlan).ahlan_guest).profiles.length === 1);
  /* صورة، ثم نمسح ذاكرة الصفحة كلها كما يفعل النظام */
  await p.locator('.room[data-a=panel]').first().click(); await p.locator('.sheet input[data-c=shot]').first().setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG }); await p.waitForTimeout(500);
  ok('photo kept as a file', Object.keys(d.file).filter((k) => /^LIBRARY\/media\/[\w-]+$/.test(k)).length === 1, Object.keys(d.file));
  await back(p); ok('back closes the sheet', await p.evaluate(() => !document.querySelector('.sheet') && __app.S.page === 'edit'));
  await p.waitForTimeout(500); await p.context().close(); p = await open(d);
  ok('all back after the page memory is lost', await p.evaluate(async () => { const f = __app.S.profiles[0], m = f && Object.values(f.media).flat()[0]; const x = m && await __app.IDB.get(m.vid); return !!x && x.size > 50 && /^image\//.test(x.type); }));
  /* المشاركة: ملف كامل يفتح وحده */
  await p.evaluate(() => { location.hash = 'share'; }); await p.waitForTimeout(400);
  ok('links open from the public site', await p.evaluate(() => __app.linkOf(__app.cur(), 'hi').startsWith('https://kaldawalibiwork-ui.github.io/ahlan-app/#w=')));
  await p.click('#shGo'); await p.waitForTimeout(900); const gk = Object.keys(d.file).find((k) => /^CACHE\/out\/.+\.html$/.test(k)), g = gk ? Buffer.from(d.file[gk], 'base64').toString('utf8') : '';
  ok('guide goes to the share sheet', d.did('Share.share').length === 1 && g.startsWith('<!DOCTYPE html>') && !/unsafe-inline'[^;]*; style/.test(g.slice(0, 900)) && !g.includes('nativePromise'), gk);
  { const c = await b.newContext({ viewport: { width: 390, height: 800 } }), q = await c.newPage(); q.on('pageerror', (e) => errs.push('guide ' + e.message)); await q.route('http://g.localhost/', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: g })); await q.goto('http://g.localhost/'); await q.waitForTimeout(400); ok('the sent file works alone', (await q.locator('.wk').count()) === 1); await c.close(); }
  d.cancelShare = true; await p.click('#shGo'); await p.waitForTimeout(700); ok('closing the share sheet is not an error', await p.evaluate(() => !/ما قدرنا|حفظنا/.test(document.querySelector('#toast')?.textContent || '') && !document.querySelector('#shGo').disabled)); d.cancelShare = false;
  await p.evaluate(() => __app.S.profiles[0] && Object.keys(__app.S.profiles[0].media).forEach((k) => delete __app.S.profiles[0].media[k]));
  await p.evaluate(() => { document.querySelector('[data-a=qr]').click(); }); await p.waitForTimeout(400);
  if (await p.locator('[data-a=qrSave]').count()) { await p.click('[data-a=qrSave]'); await p.waitForTimeout(400); const s = d.did('AhlanDevice.save').pop(); ok('code picture saved where the user picks', s && s.name === 'ahlan-qr.png' && s.type === 'image/png'); }
  await back(p); const docs = await p.evaluate(() => [...document.querySelectorAll('[data-a]')].map((e) => e.dataset.a).filter((a) => /doc|print|paper|card/i.test(a)));
  for (const a of new Set(docs)) { await p.evaluate((a) => document.querySelector(`[data-a=${a}]`).click(), a); await p.waitForTimeout(500); }
  const pr = d.did('AhlanDevice.print'); ok('printing goes to the phone, ' + pr.length + ' papers', pr.length >= 1 && pr.every((x) => x.html.startsWith('<!DOCTYPE') && !/<script/i.test(x.html)), docs);
  while (await p.locator('.sheet').count()) await back(p);
  d.noFile = true; await p.evaluate(() => __app.download('a.txt', 'x', 'text/plain')); ok('a full phone gets a clear message', await p.evaluate(() => /ما قدرنا/.test(document.querySelector('#toast.on')?.textContent || ''))); d.noFile = false;
  if (os === 'android') {
    await p.evaluate(() => { speak('صباح الخير. كيف الحال', 'ar', null, () => { window.__done = 1; }); }).catch(() => 0); await p.waitForTimeout(200);
    const sp = d.did('AhlanDevice.speak'); ok('the phone speaks', sp.length === 2 && sp[0].lang === 'ar-SA', JSON.stringify(sp)); await p.evaluate((ids) => ids.forEach((id) => __fire('AhlanDevice', 'spoken', { id })), sp.map((x) => x.id)); ok('and says when it ends', await p.evaluate(() => window.__done === 1));
    await p.evaluate(() => speak('नमस्ते', 'hi')); await p.waitForTimeout(100); await p.evaluate(() => speak('x', 'am')); ok('a missing voice is said clearly', await p.evaluate(() => !!document.querySelector('#toast.on')));
  }
  await back(p); ok('back: send, file', await p.evaluate(() => __app.S.page === 'edit')); await back(p); ok('back: files', await p.evaluate(() => __app.S.page === 'files')); await back(p); ok('back: home', await p.evaluate(() => __app.S.page === 'home')); await back(p); ok('back: leaves', d.did('App.minimizeApp').length === 1);
  await p.evaluate(() => { location.hash = 'files'; }); await p.waitForTimeout(200); await p.evaluate(() => wipeAll()); await p.waitForTimeout(2200);
  ok('erase removes everything', await p.evaluate(() => __app.S.profiles.length === 0 && !localStorage.getItem('ahlan_guest')) && !d.pref.ahlan && !Object.keys(d.file).some((k) => /media/.test(k)), Object.keys(d.file) + ' ' + d.pref.ahlan);
  await p.context().close();
}
{ /* الآيفون يبلع بعض الضغطات: تنفذ مرة واحدة، ولا تتكرر، ولا تنفذ عند التمرير */
  const p = await open(phone('ios'), 440, 956, { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148', isMobile: true });
  await p.evaluate(() => { window.__n = 0; ACT.probe = () => { window.__n++; }; const b = document.createElement('button'); b.dataset.a = 'probe'; b.id = 'pb'; document.body.append(b); });
  const touch = (list) => p.evaluate(async (l) => { window.__n = 0; const b = document.getElementById('pb'); for (const [k, x, w] of l) { if (k === 'click') b.click(); else b.dispatchEvent(new PointerEvent(k, { bubbles: true, isPrimary: true, pointerType: 'touch', clientX: x, clientY: 5 })); await new Promise((r) => setTimeout(r, w || 20)); } await new Promise((r) => setTimeout(r, 900)); return window.__n; }, list);
  ok('tap: swallowed click runs once', await touch([['pointerdown', 5], ['pointerup', 5]]) === 1); ok('tap: normal click runs once', await touch([['pointerdown', 5], ['pointerup', 5], ['click']]) === 1);
  ok('tap: cancelled touch runs once', await touch([['pointerdown', 5], ['pointercancel', 5]]) === 1); ok('tap: a swipe runs nothing', await touch([['pointerdown', 5], ['pointermove', 40], ['pointerup', 40]]) === 0); ok('tap: a long press runs nothing', await touch([['pointerdown', 5, 750], ['pointerup', 5]]) === 0);
  await p.locator('.hero [data-a=new]').tap(); await p.waitForTimeout(700); ok('tap: real touch opens the file once', await p.evaluate(() => __app.S.page === 'edit' && __app.S.profiles.length === 1)); await p.context().close();
}
console.log('screen edges'); // security-ok: أداة فحص لا تنشر
for (const [w, h] of [[360, 740], [390, 844], [430, 932], [820, 1180], [844, 390]]) {
  const d = phone('ios'), p = await open(d, w, h), r = [];
  const look = async (n) => { await p.waitForTimeout(160); const o = await over(p); if (o > 1) r.push(n + ' wide ' + o); const t = await p.evaluate(() => { const T = [...document.querySelectorAll('.sheet')].pop() || document, out = []; T.querySelectorAll('button,a,input').forEach((e) => { const q = e.getBoundingClientRect(), s = getComputedStyle(e); if (q.width && q.height && s.visibility !== 'hidden' && q.top < 46 && q.bottom > 2 && scrollY === 0 && !e.closest('[hidden]')) out.push((e.dataset.a || e.className || e.tagName) + ' ' + Math.round(q.top)); }); return out; }); if (t.length) r.push(n + ' under the clock: ' + t.slice(0, 3)); if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: `${SHOTS}/${w}-${n}.png` }); } };
  await look('home'); await p.evaluate(() => document.querySelector('[data-a=start][data-v=villa]').click()); await look('edit'); await p.evaluate(() => document.querySelector('.room[data-a=panel]').click()); await look('room'); await back(p);
  await p.evaluate(() => { location.hash = 'share'; }); await look('share'); await p.evaluate(() => document.querySelector('[data-a=qr]').click()); await look('code'); await back(p); await p.evaluate(() => ACT.help()); await look('help'); await back(p);
  await p.evaluate(() => { location.hash = 'files'; }); await look('files'); await p.evaluate(() => preview(__app.S.profiles[0], 'hi')); await look('worker'); await p.evaluate(() => { const g = document.querySelector('.go,[data-a=play]'); if (g) g.click(); }); await look('player'); while (await p.locator('.sheet').count()) await back(p); await back(p); ok(`${w}x${h}`, !r.length, r.join(' | ')); await p.context().close();
}
ok('no errors', !errs.length, [...new Set(errs)].join(' | ')); await b.close(); srv.close(); console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0); // security-ok: أداة فحص لا تنشر
