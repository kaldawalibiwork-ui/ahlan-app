/* =====================================================================
   نسخة التطبيق: نسخة ثانية من الملفات في ذاكرة الجوال، والمشاركة والحفظ
   والطباعة والصوت من النظام نفسه، وزر الرجوع. تضاف قبل app.js
   ===================================================================== */
const Cap = window.Capacitor, nat = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform()), droid = nat && Cap.getPlatform() === 'android';
const sys = (p, m, o) => (nat ? Cap.nativePromise(p, m, o || {}) : Promise.reject(new Error('web'))), quiet = p => p.catch(() => null);

/* ---------- الملفات تحفظ مرتين: في الصفحة وفي ذاكرة الجوال. النظام قد يمسح الأولى إذا ضاقت المساحة ---------- */
const KEEP = /^ahlan_(guest|prefs|big|who|ch_)/, BOX = 'ahlan';
let mirrorT = 0, ready = false;
const copyOut = () => { const o = {}; Object.keys(localStorage).filter(k => KEEP.test(k)).forEach(k => { o[k] = localStorage.getItem(k); }); return o; };
const savedAt = t => { try { return +JSON.parse(t).savedAt || 0; } catch (e) { return 0; } };
function mirrorNow() { clearTimeout(mirrorT); mirrorT = 0; if (!ready || !store.get('ahlan_guest')) return Promise.resolve(); return quiet(sys('Preferences', 'set', { key: BOX, value: JSON.stringify(copyOut()) })); }
const keepPage = keepLocal;
keepLocal = () => { keepPage(); clearTimeout(mirrorT); mirrorT = setTimeout(mirrorNow, 400); };
async function restoreBox() {
  const r = await quiet(sys('Preferences', 'get', { key: BOX })); ready = true; if (!r || !r.value) return;
  let o = null; try { o = JSON.parse(r.value); } catch (e) { return; }
  if (!o || typeof o !== 'object' || savedAt(o.ahlan_guest) <= savedAt(store.get('ahlan_guest'))) return;
  Object.keys(o).filter(k => KEEP.test(k) && typeof o[k] === 'string').forEach(k => store.set(k, o[k]));
  S.profiles = []; S.cur = null; load(); if (store.get('ahlan_big')) document.documentElement.classList.add('big'); route(true);
}

/* الصور والمقاطع: ملف لكل واحدة. نكتبها باسم مؤقت أولا حتى لا يبقى نصف ملف */
const LIB = 'LIBRARY', TMP = 'CACHE', mPath = k => (/^[\w-]{1,60}$/.test(k) ? 'media/' + k : null);
async function writeText(path, directory, text) {
  const N = 1 << 20; let uri = (await sys('Filesystem', 'writeFile', { path, directory, data: text.slice(0, N), encoding: 'utf8', recursive: true })).uri;
  for (let i = N; i < text.length; i += N) await sys('Filesystem', 'appendFile', { path, directory, data: text.slice(i, i + N), encoding: 'utf8' }); return uri;
}
const put0 = IDB.put, get0 = IDB.get, del0 = IDB.del;
IDB.put = async (k, b) => {
  let page = true; try { await put0(k, b); } catch (e) { page = false; if (!nat) throw e; }
  const p = mPath(k), keep = async () => { const t = await blobURL(b); await writeText(p + '.tmp', LIB, t); await quiet(sys('Filesystem', 'deleteFile', { path: p, directory: LIB })); await sys('Filesystem', 'rename', { from: p + '.tmp', to: p, directory: LIB, toDirectory: LIB }); };
  if (nat && p) { if (page) quiet(keep()); else await keep(); }
};
IDB.get = async k => {
  const b = await get0(k).catch(() => null), p = mPath(k); if (b || !nat || !p) return b || undefined;
  const r = await quiet(sys('Filesystem', 'readFile', { path: p, directory: LIB, encoding: 'utf8' })); if (!r || !/^data:(image|video)\/[\w.+-]+[;,]/.test(r.data || '')) return undefined;
  const x = dataBlob(r.data); put0(k, x).catch(() => 0); return x;
};
IDB.del = async k => { const p = mPath(k); if (nat && p) quiet(sys('Filesystem', 'deleteFile', { path: p, directory: LIB })); return del0(k); };
const wipePage = wipeAll;
wipeAll = async () => { clearTimeout(mirrorT); ready = false; await quiet(sys('Preferences', 'remove', { key: BOX })); await quiet(sys('Filesystem', 'rmdir', { path: 'media', directory: LIB, recursive: true })); await quiet(sys('Filesystem', 'rmdir', { path: 'out', directory: TMP, recursive: true })); return wipePage(); };

/* ---------- المشاركة والحفظ والطباعة ---------- */
const rawText = b => blobURL(b).then(t => t.slice(t.indexOf(',') + 1));
async function outFile(name, blob) {
  await quiet(sys('Filesystem', 'rmdir', { path: 'out', directory: TMP, recursive: true }));
  const path = 'out/' + (name.replace(/[\\/:*?"<>|#%\x00-\x1f]+/g, ' ').trim() || 'ahlan'), directory = TMP, t = await rawText(blob), N = 1 << 20;
  await sys('Filesystem', 'writeFile', { path, directory, data: t.slice(0, N), recursive: true });
  for (let i = N; i < t.length; i += N) await sys('Filesystem', 'appendFile', { path, directory, data: t.slice(i, i + N) });
  return (await sys('Filesystem', 'getUri', { path, directory })).uri;
}
if (nat) {
  Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
  Object.defineProperty(navigator, 'share', { configurable: true, value: async o => {
    const uri = await outFile(o.files[0].name, o.files[0]);
    try { await sys('Share', 'share', { files: [uri], dialogTitle: L('أرسل', 'Send') }); } catch (e) { const x = new Error('share'); x.name = /cancel/i.test(e.message || '') ? 'AbortError' : 'ShareError'; throw x; }
  } });
  const savePage = download;
  download = async (name, data, type) => {
    try { const r = await sys('AhlanDevice', 'save', { uri: await outFile(name, data instanceof Blob ? data : new Blob([data], { type })), name, type: type || 'application/octet-stream' }); return !!(r && r.saved); } catch (e) { toast(L('ما قدرنا نحفظ الملف', 'Could not save the file')); return false; }
  };
  const showPage = showDoc;
  showDoc = (h, title) => sys('AhlanDevice', 'print', { html: h, name: title || 'Ahlan' }).catch(() => toast(L('ما قدرنا نفتح الطباعة', 'Could not open printing')));
  /* الإملاء من لوحة مفاتيح الجوال نفسها، فلا نطلب إذن المايك */
  ['SpeechRecognition', 'webkitSpeechRecognition'].forEach(k => { try { Object.defineProperty(window, k, { configurable: true, value: undefined }); } catch (e) { /* غير موجود */ } });
}

/* ---------- الصوت في أندرويد: صفحة التطبيق لا تنطق، فننطق بصوت الجوال بنفس الأوامر ---------- */
if (droid) {
  let vs = [], q = [], n = 0;
  window.SpeechSynthesisUtterance = function (t) { this.text = String(t); };
  const end = (u, bad) => { const f = bad ? u.onerror : u.onend; if (f) f({}); };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
    getVoices: () => vs, addEventListener() {},
    speak(u) { u.id = 'u' + (++n); q.push(u); sys('AhlanDevice', 'speak', { id: u.id, text: u.text, lang: u.lang || 'en-US', rate: u.rate || 1 }).catch(() => { if (q.includes(u)) { q = q.filter(x => x !== u); end(u, 1); } }); },
    cancel() { const old = q; q = []; if (old.length) quiet(sys('AhlanDevice', 'hush')); old.forEach(u => end(u, 1)); }
  } });
  Cap.addListener('AhlanDevice', 'spoken', e => { const u = q.find(x => x.id === e.id); if (u) { q = q.filter(x => x !== u); end(u, e.bad); } });
  quiet(sys('AhlanDevice', 'voices')).then(r => { vs = ((r && r.list) || []).map(l => ({ lang: l, name: l })); });
}

/* ---------- زر الرجوع: يقفل المفتوح ثم يرجع خطوة ثم يخرج ---------- */
function goBack() {
  const top = [...document.querySelectorAll('.sheet')].pop(); if (top) return top.close();
  if (S.peek) return ACT.unpeek();
  if (S.page === 'share') return go('edit'); if (S.page === 'edit') return go('files'); if (S.page !== 'home') return go('home');
  return quiet(sys('App', 'minimizeApp'));
}
/* لون أيقونات شريط الحالة: فاتحة فوق الشريط الكحلي وداكنة في الباقي */
let barS = '';
/* محرك أندرويد قبل 140 لا يصل إلى حواف الشاشة، فيبقى الشريطان بلون الإطار الفاتح وأيقوناتهما داكنة دائما */
const framed = droid && +(/Chrome\/(\d+)/.exec(navigator.userAgent)?.[1] || 0) < 140;
function bars() { const s = !framed && document.querySelector('.peek') && !document.querySelector('.sheet.full') ? 'DARK' : 'LIGHT'; if (s !== barS) { barS = s; quiet(sys('SystemBars', 'setStyle', { style: s, ...(droid ? { bar: 'StatusBar' } : {}) })); } }
if (nat) {
  Cap.addListener('App', 'backButton', goBack);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); mirrorNow(); } });
  new MutationObserver(() => requestAnimationFrame(bars)).observe(document.body, { childList: true, subtree: true });
  addEventListener('DOMContentLoaded', () => { restoreBox().finally(() => { ready = true; mirrorNow(); quiet(sys('SplashScreen', 'hide')); }); });
}
/* الآيفون يلغي أحيانا لمسة في أول ثوان بعد الفتح. إن ألغيت وحدها بسرعة والإصبع لم يتحرك نفذنا الزر مرة واحدة */
const early = new AbortController(); setTimeout(() => early.abort(), 15000);
if (nat && !droid) addEventListener('pointerdown', d => {
  const b = d.target.closest && d.target.closest('button,a'), y = scrollY, off = new AbortController(), on = (e, f) => addEventListener(e, f, { capture: true, passive: true, signal: off.signal }), stop = () => off.abort();
  if (!b || d.pointerType !== 'touch') return;
  on('pointermove', m => { if (Math.hypot(m.clientX - d.clientX, m.clientY - d.clientY) > 8) stop(); }); on('scroll', stop); on('click', stop); on('pointerdown', stop);
  on('pointercancel', c => c.timeStamp - d.timeStamp > 450 ? stop() : setTimeout(() => { if (!off.signal.aborted && !document.hidden && scrollY === y && b.isConnected && !b.disabled) { stop(); b.click(); } }, 300));
}, { capture: true, passive: true, signal: early.signal });
window.__app = { get S() { return S; }, goBack, nat, mirrorNow, IDB, cur, linkOf, download: (...a) => download(...a), showDoc: (...a) => showDoc(...a) };
