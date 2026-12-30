'use strict';
/* =====================================================================
   الأساس: لغات، صور، تخزين، شكل الملف، المهام، الرابط القصير
   ===================================================================== */
const LANGS = ['ar', 'en', 'hi', 'am', 'tl', 'id', 'bn', 'ur', 'sw'];
const WLANGS = ['hi', 'tl', 'id', 'am', 'bn', 'ur', 'sw', 'en', 'ar'];
const LN = { ar: 'العربية', en: 'English', hi: 'हिंदी', am: 'አማርኛ', tl: 'Filipino', id: 'Indonesia', bn: 'বাংলা', ur: 'اردو', sw: 'Kiswahili' };
const LNA = { ar: 'عربي', en: 'إنجليزي', hi: 'هندي', am: 'أمهري', tl: 'فلبيني', id: 'إندونيسي', bn: 'بنغالي', ur: 'أردو', sw: 'سواحيلي' };
/* إعدادات النشر: فارغة في الملف الواحد، ومعبأة في نسخة الويب */
const CFG = (() => { try { return JSON.parse(document.getElementById('s-cfg').textContent) || {}; } catch (e) { return {}; } })();
const SITE = CFG.site || (CFG.api ? location.origin : ''), API = CFG.api ? SITE + '/api' : '';
const S = { lang: 'ar', user: null, profiles: [], cur: null, wl: 'hi' };

/* الصف يحمل ست لغات، والباقي في جدول مفتاحه العبارة الإنجليزية */
const MOREX = {}; MORE.forEach(r => { MOREX[r[0]] = r; });
const tr = (a, l) => { const i = LANGS.indexOf(l), en = a[a.length - 5]; return (i < 6 ? a[a.length - 6 + i] : (MOREX[en] || [])[i - 5]) || en; };
const w = (k, l) => tr(W[k] || ['', '', '', '', '', ''], l);
const L = (ar, en) => (S.lang === 'ar' ? ar : en);
const dirOf = l => (l === 'ar' || l === 'ur' ? 'rtl' : 'ltr');
const $ = (s, r) => (r || document).querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return e; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* التخزين محجوب */ } }
};

/* ---------- الصور: نص مضغوط واحد يتحول إلى روابط داخلية عند الحاجة ---------- */
const IMG = JSON.parse(document.getElementById('s-img').textContent);
const imgURL = {};
let srcLog = null;
const isURL = v => v && v[0] === '/';
const raw = n => { const v = IMG[n] || IMG['i-list']; return isURL(v) ? location.origin + v : 'data:image/webp;base64,' + v; };
function src(n) {
  if (srcLog) srcLog.add(n);
  if (imgURL[n]) return imgURL[n];
  if (!IMG[n]) n = 'i-list';
  if (isURL(IMG[n])) return IMG[n];
  const b = atob(IMG[n]), u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return (imgURL[n] = URL.createObjectURL(new Blob([u], { type: 'image/webp' })));
}
const pic = (n, c) => '<img class="ic' + (c ? ' ' + c : '') + '" alt="" src="' + src('i-' + n) + '">';
const art = (n, c) => '<img class="' + (c || '') + '" alt="" src="' + src('r-' + n) + '">';

const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const UIC = {
  hear: svg('<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.500 8.500a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"/>'),
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.500v15q0 1.500 1.300.7l11.500-7.300q1.200-.9 0-1.800L8.300 3.800Q7 3 7 4.500z"/></svg>',
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'), ok: svg('<path d="M5 12.500l4.500 4.500L19 7.500" stroke-width="3"/>'),
  back: svg('<path d="M9 5l7 7-7 7"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'), minus: svg('<path d="M5 12h14"/>'),
  cam: svg('<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.500"/>'),
  mic: svg('<rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21"/>'),
  send: svg('<path d="M4 12l16-8-5 16-3.500-6.500z"/>'), eye: svg('<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>'),
  trash: svg('<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13"/>'), dots: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  cal: svg('<rect x="4" y="5.500" width="16" height="14.500" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>'),
  wa: '<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.700 14.900L2 22l5.200-1.400A10 10 0 1 0 12 2zm5.500 12.400c-.3-.2-1.700-.9-2-1-.2-.1-.4-.1-.6.2l-.9 1.100c-.2.2-.3.2-.6.1a8 8 0 0 1-4-3.500c-.3-.5.3-.5.8-1.600.1-.2 0-.4 0-.5l-.9-2.200c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.9.900-1.200 2.200-.7 3.500a11 11 0 0 0 5.900 5.700c2 .8 2.800.7 3.700.5.600-.1 1.700-.7 2-1.400.2-.6.2-1.200.1-1.300z"/></svg>',
  help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .8-1 1.700M12 16.800v.1"/>')
};

/* ---------- التنبيه والنوافذ ---------- */
let toastT = 0;
function toast(m) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200);
}
function sheet(html, cls, onclose) {
  const el = document.createElement('div'), prev = document.activeElement;
  el.className = 'sheet ' + (cls || ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = '<div class="sheet-in">' + html + '</div>';
  const key = e => { if (e.key === 'Escape') el.close(); };
  el.close = () => {
    if (!el.isConnected) return;
    el.remove(); document.removeEventListener('keydown', key);
    if (!$('.sheet')) document.body.classList.remove('lock');
    if (onclose) onclose(); if (prev && prev.focus) prev.focus({ preventScroll: true });
  };
  el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-close]')) el.close(); });
  document.addEventListener('keydown', key); document.body.classList.add('lock'); document.body.appendChild(el);
  const o = $('#toast'); if (o) o.classList.remove('on');
  const f = el.querySelector('[autofocus],button,input'); if (f) f.focus({ preventScroll: true });
  return el;
}
function ask(q, yes, fn) {
  const el = sheet('<h2>' + esc(q) + '</h2><div class="row2"><button class="btn" data-y>' + esc(yes) + '</button><button class="btn soft" data-close>' + L('تراجع', 'Cancel') + '</button></div>', 'small');
  $('[data-y]', el).onclick = () => { el.close(); fn(); };
}

/* ---------- توزيع الأحداث: لا توجد أوامر داخل الوسوم ---------- */
const ACT = {}, SET = {};
/* الآيفون يبلع الضغطة إذا تغير شيء في الصفحة لحظة اللمس. إن رفع الإصبع مكانه ولم تصل الضغطة نفذناها مرة واحدة */
let lastTouch = 0, eaten = 0;
['pointerdown', 'pointerup'].forEach(k => addEventListener(k, () => { lastTouch = Date.now(); }, { capture: true, passive: true }));
if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))) {
  addEventListener('click', e => { if (e.isTrusted && Date.now() < eaten) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  addEventListener('pointerdown', d => {
    const b = d.target.closest && d.target.closest('button,a'), y = scrollY, off = new AbortController(), on = (k, f) => addEventListener(k, f, { capture: true, passive: true, signal: off.signal }), stop = () => off.abort();
    if (!b || d.pointerType !== 'touch' || !d.isPrimary) return;
    const lost = u => { if (u.timeStamp - d.timeStamp > 600) return stop(); setTimeout(() => { if (off.signal.aborted || document.hidden || scrollY !== y || !b.isConnected || b.disabled) return; stop(); eaten = Date.now() + 800; b.click(); }, 350); };
    on('pointermove', m => { if (Math.hypot(m.clientX - d.clientX, m.clientY - d.clientY) > 8) stop(); }); ['scroll', 'click', 'pointerdown'].forEach(k => on(k, stop)); on('pointerup', lost); on('pointercancel', lost);
  }, { capture: true, passive: true });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && ACT[b.dataset.a] && !b.disabled) ACT[b.dataset.a](b.dataset.v, b, e); });
document.addEventListener('change', e => { const b = e.target.closest('[data-c]'); if (b && ACT[b.dataset.c]) ACT[b.dataset.c](b, e); });
document.addEventListener('submit', e => { const f = e.target.closest('[data-s]'); if (f) { e.preventDefault(); ACT[f.dataset.s](f, e); } });

/* =====================================================================
   شكل الملف. تنبيه: القيم الافتراضية جزء من صيغة الرابط رقم 2
   أي تغيير فيها يفسد الروابط القديمة
   ===================================================================== */
const HOME_ROOMS = ['majlis', 'living', 'kitchen', 'bathroom', 'bedroom', 'laundry', 'outdoor', 'pool', 'garage'];
const OFFICE_ROOMS = ['reception', 'meeting_room', 'private_office', 'pantry', 'archive'];
const TINT = { living: '#FFE8DC', kitchen: '#FFF2CC', bathroom: '#DBF1FB', bedroom: '#EAE5FD', outdoor: '#E0F3D6', garage: '#E6EBF6', majlis: '#FBEAD3', laundry: '#DAF4E6', pool: '#D9F0FA', reception: '#E0EBFC', meeting_room: '#DDF3EB', private_office: '#EBE7FC', pantry: '#FFE9DA', archive: '#E9EDF4', driver: '#DDEBFA' };
const DAY_ORDER = Object.keys(DAYS);
const isDriver = p => p.type === 'driver', isOffice = p => p.type === 'office';

function blank(name, type) {
  if (type === 'driver') return blankDriver(name);
  return {
    id: uid(), name, type,
    home: { floors: 1, bedrooms: 2, bathrooms: 2, residents: 4, facilities: [], notes: '' },
    schedule: { workStart: '06:00', workEnd: '22:00', breakfast: '07:30', lunch: '13:30', dinner: '20:00', fajr: '05:00', dhuhr: '12:15', asr: '15:30', maghrib: '18:00', isha: '19:30', middayRest: '14:00', bedtime: '22:30', wakeup: '05:30', prayerBreaks: true, notes: '' },
    tasks: { rooms: { living: ['l1', 'l2', 'l3', 'l4'], kitchen: ['k1', 'k2', 'k3', 'k4', 'k5'], bathroom: ['b1', 'b2', 'b3', 'b6'], bedroom: ['r1', 'r3', 'r4'], outdoor: ['o2'] }, custom: { living: [], kitchen: [], bathroom: [], bedroom: [], outdoor: [] }, aiCustom: { living: [], kitchen: [], bathroom: [], bedroom: [], outdoor: [] }, order: 'priority' },
    appliances: { allowed: [], washPrograms: [], notes: '' },
    products: { storage: null, allowed: [], forbidden: [], notes: '' },
    rules: { forbiddenAreas: [], phoneAllowed: false, visitorsAllowed: false, outsideAllowed: false, tvAllowed: false, foodAllowed: true, notes: '' },
    offdays: { weekly: 'friday', restStart: '14:00', restEnd: '16:00', annual: ['eid_fitr', 'eid_adha', 'national'], notes: '' },
    emergency: { headPhone: '', spousePhone: '', neighborPhone: '', address: '' },
    media: {}
  };
}
function blankDriver(name) {
  return {
    id: uid(), name, type: 'driver',
    driver: { driverName: '', vehicle: '', plate: '', fuel: '95', notes: '' }, trips: [], errands: [],
    driverRules: { phone: true, smoking: true, extra: true, seatbelt: true, speed: true, clean: true, fuel: true, notes: '' },
    emergency: { headPhone: '', spousePhone: '', neighborPhone: '', roadside: '', address: '' }, media: {}
  };
}
const OFFICE_DEF = { reception: ['or1', 'or2', 'or3', 'or4'], meeting_room: ['om1', 'om2', 'om3'], private_office: ['op1', 'op2', 'op4'], pantry: ['ok1', 'ok3', 'ok5'], archive: ['oa1', 'oa2'] };
/* قوالب البداية: المكان يحدد غرفه */
const PLACES = {
  villa: { ar: 'بيت', en: 'Home', my: ['بيتي', 'My home'], art: 'villa', ic: 'house' },
  rest_house: { ar: 'استراحة', en: 'Rest house', my: ['الاستراحة', 'Rest house'], art: 'majlis', ic: 'umbrella', rooms: { majlis: ['m1', 'm2', 'm3', 'm4', 'm5'], living: null, bedroom: null, outdoor: ['o1', 'o2', 'o3', 'o4'] } },
  chalet: { ar: 'شاليه', en: 'Chalet', my: ['الشاليه', 'Chalet'], art: 'pool', ic: 'swim', rooms: { pool: ['p1', 'p2', 'p3', 'p4'], outdoor: ['o1', 'o2'] } },
  office: { ar: 'مكتب', en: 'Office', my: ['المكتب', 'Office'], art: 'private_office', ic: 'office' },
  driver: { ar: 'سائق', en: 'Driver', my: ['السائق', 'Driver'], art: 'driver', ic: 'car' }
};
const placeOf = p => PLACES[p.type] || PLACES.villa;
/* الملف واحد ويشمل كل الوحدات: البيت هو الملف نفسه، والباقي داخل p.units */
const UNITS = ['villa', 'rest_house', 'chalet', 'office', 'driver'];
const UNAME = { villa: ['البيت', 'Home', 'घर', 'ቤት', 'Bahay', 'Rumah'], rest_house: ['الاستراحة', 'Rest house', 'विश्राम घर', 'የእረፍት ቤት', 'Rest house', 'Rumah istirahat'], chalet: ['الشاليه', 'Chalet', 'शैले', 'ሻሌ', 'Chalet', 'Chalet'], office: ['المكتب', 'Office', 'ऑफ़िस', 'ቢሮ', 'Opisina', 'Kantor'], driver: ['السائق', 'Driver', 'ड्राइवर', 'ሹፌር', 'Driver', 'Sopir'] };
const unitName = (u, l) => tr(UNAME[u], l), unitKey = v => v.u || (UNITS.includes(v.type) ? v.type : 'villa');
/* وحدة داخل الملف بشكل ملف مستقل: تشترك معه في الأرقام والأوقات والقواعد، وتعديل ما بداخلها يعدل الملف */
const view = (p, u) => { const x = p.type === 'villa' && u !== 'villa' && (p.units || {})[u]; return x ? Object.assign({}, p, x, { type: u, u, base: p, units: undefined }) : p; };
const inFile = (p, u) => (p.type !== 'villa' ? u === p.type : u === 'villa' ? roomKeys(p).length > 0 : !!(p.units || {})[u]);
function views(p) { if (p.u || p.type !== 'villa') return [p]; const a = UNITS.filter(u => inFile(p, u)).map(u => view(p, u)).filter(v => isDriver(v) || roomKeys(v).some(r => roomCount(v, r))); return a.length ? a : [p]; }
function addUnit(p, u) {
  if (inFile(p, u)) return; const n = make(u);
  if (u === 'villa') { p.tasks.rooms = n.tasks.rooms; return; }
  p.units = p.units || {}; if (u === 'driver') { p.units.driver = { driver: n.driver, trips: [], errands: [], driverRules: n.driverRules }; return; }
  if (u === 'office') { p.units.office = { tasks: { rooms: {}, officeRooms: n.tasks.officeRooms, custom: {}, aiCustom: {}, customI18n: {} }, hospitality: {} }; return; }
  const t = n.tasks; Object.keys(t.rooms).forEach(r => { if (!t.rooms[r]) delete t.rooms[r]; }); p.units[u] = { tasks: { rooms: t.rooms, custom: {}, aiCustom: {}, customI18n: {} } };
}
function emptyHome(p) { Object.keys(p.tasks.rooms).forEach(r => { p.tasks.rooms[r] = null; delete p.tasks.custom[r]; delete p.tasks.aiCustom[r]; }); }
/* صور كل وحدة لها مفتاحها حتى لا يختلط مطبخ البيت بمطبخ الاستراحة */
const mk = (p, k) => (p.u && /^(task|driver)/.test(k) ? p.u + '~' + k : k);
function make(type) {
  const c = PLACES[type], p = shape(blank(L(c.my[0], c.my[1]), type));
  if (c.rooms) Object.assign(p.tasks.rooms, JSON.parse(JSON.stringify(c.rooms)));
  if (isOffice(p)) p.tasks.officeRooms = JSON.parse(JSON.stringify(OFFICE_DEF));
  return p;
}

/* يقبل أي ملف قديم أو قادم من رابط، ويعيده بشكل آمن ومكتمل */
function shape(p) {
  const list = (x, k, ok) => { if (x[k] == null) return; x[k] = Array.isArray(x[k]) ? x[k].filter(ok) : []; };
  const str = z => typeof z === 'string', obj = z => z && typeof z === 'object' && !Array.isArray(z), day = z => str(z) && Object.prototype.hasOwnProperty.call(DAYS, z);
  const text = (x, ks) => ks.forEach(k => { if (x[k] != null && !str(x[k])) x[k] = String(x[k]); });
  const o = (x, k, d) => { if (!x[k] || typeof x[k] !== 'object') x[k] = d; return x[k]; };
  const driverShape = p => { o(p, 'driver', {}); o(p, 'driverRules', {}); if (!Array.isArray(p.trips)) p.trips = []; if (!Array.isArray(p.errands)) p.errands = [];
    p.trips = p.trips.filter(obj); p.errands = p.errands.filter(obj);
    p.trips.forEach(x => { text(x, ['id', 'time', 'ret', 'from', 'to', 'passengers', 'notes']); list(x, 'days', day); });
    p.errands.forEach(x => { text(x, ['id', 'time', 'place', 'notes']); list(x, 'items', str); if (x.day && !day(x.day)) x.day = ''; }); };
  const taskShape = p => {
    ['rooms', 'custom', 'aiCustom', 'customI18n'].forEach(k => o(p.tasks, k, {}));
    ['rooms', 'officeRooms', 'custom', 'aiCustom'].forEach(k => { const g = p.tasks[k]; if (obj(g)) Object.keys(g).forEach(r => list(g, r, k === 'aiCustom' ? obj : str)); }); };
  o(p, 'emergency', {}); o(p, 'media', {});
  if (isDriver(p)) { driverShape(p); delete p.units; return p; }
  ['home', 'schedule', 'appliances', 'products', 'rules', 'offdays', 'tasks'].forEach(k => o(p, k, {}));
  taskShape(p);
  list(p.rules, 'forbiddenAreas', str); list(p.products, 'forbidden', str); list(p.home, 'people', str);
  if (isOffice(p) && !p.tasks.officeRooms) p.tasks.officeRooms = JSON.parse(JSON.stringify(OFFICE_DEF));
  if (p.units && !p.u) { const g = p.type === 'villa' && obj(p.units) ? p.units : {}; Object.keys(g).forEach(u => { if (u === 'villa' || !UNITS.includes(u) || !obj(g[u])) delete g[u]; else if (u === 'driver') driverShape(g[u]); else { if (!obj(g[u].tasks)) g[u].tasks = {}; taskShape(g[u]); if (u === 'office') { if (!obj(g[u].tasks.officeRooms)) g[u].tasks.officeRooms = {}; if (!obj(g[u].hospitality)) g[u].hospitality = {}; } } }); if (Object.keys(g).length) p.units = g; else delete p.units; }
  return p;
}
function clean(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  let n = 0;
  const walk = (x, d) => {
    if (++n > 20000 || d > 9) throw new Error('too big');
    if (typeof x === 'string') return x.slice(0, 2000);
    if (Array.isArray(x)) return x.slice(0, 300).map(v => walk(v, d + 1));
    if (x && typeof x === 'object') { const o = {}; Object.keys(x).forEach(k => { if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') o[k] = walk(x[k], d + 1); }); return o; }
    return typeof x === 'number' || typeof x === 'boolean' ? x : null;
  };
  const m = p.media, br = p.brand; delete p.media; delete p.brand; delete p.cloud;
  const q = walk(p, 0); q.media = {};
  if (br && typeof br === 'object' && br.n) q.brand = { n: String(br.n).slice(0, 60), tel: String(br.tel || '').slice(0, 20), logo: /^data:image\/(png|jpeg|webp);base64,[\w+/=]{1,80000}$/.test(br.logo || '') ? br.logo : '' };
  Object.keys(m || {}).forEach(k => { const a = (Array.isArray(m[k]) ? m[k] : []).filter(z => z && (z.vid || /^data:(image\/(png|jpe?g|webp|gif)|video\/[\w.+-]+)[;,]/i.test(z.data || ''))).map(z => ({ type: z.type === 'video' ? 'video' : 'image', vid: z.vid ? String(z.vid) : undefined, data: z.data, ...(/^[\w-]{8,32}$/.test(z.mid || '') ? { mid: z.mid, n: Math.min(60, Math.max(1, z.n | 0)), mime: /^(image|video)\/[\w.+-]+$/.test(z.mime || '') ? z.mime : 'image/jpeg' } : {}) })); if (a.length) q.media[k] = a; });
  q.type = q.type === 'driver' || q.type === 'office' || PLACES[q.type] ? q.type : 'villa';
  q.name = String(q.name || '').slice(0, 80);
  if (q.type !== 'driver' && (!q.home || typeof q.home !== 'object')) return null;
  return shape(q);
}

/* ---------- الحفظ ---------- */
const boxKey = () => (S.user && S.user.id ? 'ahlan_' + S.user.id : 'ahlan_guest');
function keepLocal() {
  const r = store.set(boxKey(), JSON.stringify({ profiles: S.profiles, lastProfileId: S.cur, savedAt: Date.now(), v: 2 }));
  store.set('ahlan_prefs', JSON.stringify({ userLang: S.lang, workerLang: S.wl }));
  if (r !== true && r && r.name === 'QuotaExceededError') toast(L('مساحة المتصفح امتلأت احذف ملفا لا تحتاجه', 'Browser storage is full. Delete a file you do not need'));
}
/* بدون خادم لا يوجد حساب: كل شيء على الجهاز. والملفات التي حفظت قديما تحت بريد أو جوال نجمعها هنا مرة واحدة */
/* نطلب من المتصفح ألا يمسح الملفات إذا ضاقت مساحة الجهاز */
let safeAsked = 0; function keepSafe() { if (safeAsked || !S.profiles.length) return; safeAsked = 1; try { navigator.storage.persist().catch(() => 0); } catch (e) { /* غير مدعوم */ } }
function joinOld() {
  if (API) return; let old = []; S.user = null;
  try { old = Object.keys(localStorage).filter(k => /^ahlan_(?!guest$|prefs$)/.test(k)).map(k => { let d = null; try { d = JSON.parse(store.get(k)); } catch (e) { d = null; } return d && Array.isArray(d.profiles) ? { k, d } : null; }).filter(Boolean).sort((a, b) => (+b.d.savedAt || 0) - (+a.d.savedAt || 0)); } catch (e) { return; }
  if (old.length) {
    const at = (() => { try { return +JSON.parse(store.get('ahlan_guest')).savedAt || 0; } catch (e) { return 0; } })();
    old.forEach(({ d }) => d.profiles.filter(p => p && typeof p === 'object').map(shape).forEach(p => { const i = S.profiles.findIndex(x => x.id === p.id); if (i < 0) S.profiles.push(p); else if (+d.savedAt > at) S.profiles[i] = p; }));
    if (store.set('ahlan_guest', JSON.stringify({ profiles: S.profiles, lastProfileId: S.cur, savedAt: Date.now(), v: 2 })) !== true) return;
    old.forEach(x => store.del(x.k));
  }
  store.del('ahlan_user');
}
/* كل حفظ محلي يخبر السحابة إن وجدت */
function save() { keepLocal(); keepSafe(); if (V.saved) V.saved(); }
function load() {
  try { S.user = API ? JSON.parse(store.get('ahlan_user')) : null; } catch (e) { S.user = null; }
  try { const d = JSON.parse(store.get(boxKey())); if (d) { S.profiles = (Array.isArray(d.profiles) ? d.profiles : []).filter(p => p && typeof p === 'object').map(shape); S.cur = d.lastProfileId || null; } } catch (e) { /* ملف تالف: نبدأ فارغين */ }
  joinOld();
  try { const q = JSON.parse(store.get('ahlan_prefs')); if (CFG.lang === 'en') S.lang = 'en'; if (q) { if (q.userLang === 'en') S.lang = 'en'; if (LANGS.includes(q.workerLang) && q.workerLang !== 'ar') S.wl = q.workerLang; } } catch (e) { /* افتراضي */ }
}
const cur = () => S.profiles.find(p => p.id === S.cur) || null;

/* ---------- الصور والمقاطع: تحفظ في قاعدة الجهاز لا في الذاكرة الصغيرة ---------- */
const IDB = {
  db: null,
  open() { return new Promise((ok, no) => { if (IDB.db) return ok(IDB.db); if (!window.indexedDB) return no(new Error('idb')); const r = indexedDB.open('ahlan_media', 1); r.onupgradeneeded = () => r.result.createObjectStore('blobs'); r.onsuccess = () => ok(IDB.db = r.result); r.onerror = () => no(r.error); }); },
  async run(mode, fn) { const db = await IDB.open(); return new Promise((ok, no) => { const t = db.transaction('blobs', mode), q = fn(t.objectStore('blobs')); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); }); },
  put: (k, b) => IDB.run('readwrite', s => s.put(b, k)), get: k => IDB.run('readonly', s => s.get(k)), del: k => IDB.run('readwrite', s => s.delete(k)).catch(() => 0)
};
const vidURL = {};
const media = (m, c) => { const a = ' class="' + (c || '') + '" ' + (m.vid ? 'data-vid="' + esc(m.vid) + '"' : 'src="' + esc(m.data) + '"'); return m.type === 'video' ? '<video controls playsinline preload="metadata"' + a + '></video>' : '<img alt=""' + a + '>'; };
const blobURL = t => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(t); });
function dataBlob(d) { const i = d.indexOf(','), b = atob(d.slice(i + 1)), u = new Uint8Array(b.length); for (let j = 0; j < b.length; j++) u[j] = b.charCodeAt(j); return new Blob([u], { type: d.slice(5, i).split(';')[0] }); }
const getBlob = async m => (m.data ? dataBlob(m.data) : await IDB.get(m.vid).catch(() => null) || (V.fetch && await V.fetch(m.vid)) || null);
/* الصور القديمة كانت داخل الذاكرة الصغيرة: ننقلها إلى قاعدة الجهاز، ولا نحذف الأصل إلا بعد نجاح النقل */
async function moveMedia(list) {
  let n = 0;
  for (const p of list) for (const a of Object.values(p.media || {})) for (const m of a) if (m.data && !m.vid) { try { const id = 'img_' + uid(); await IDB.put(id, dataBlob(m.data)); m.vid = id; delete m.data; n++; } catch (e) { return n; } }
  return n;
}
async function hydrate(root) {
  for (const el of (root || document).querySelectorAll('[data-vid]:not([src])')) {
    const k = el.dataset.vid;
    try { if (!vidURL[k]) { const b = await getBlob({ vid: k }); if (!b) continue; vidURL[k] = URL.createObjectURL(b); } el.src = vidURL[k]; } catch (e) { /* غير متاح على هذا الجهاز */ }
  }
}

/* ---------- الغرف والمهام ---------- */
const tasksOf = p => (isOffice(p) ? p.tasks.officeRooms : p.tasks.rooms) || {};
const roomKeys = p => (isDriver(p) ? [] : (isOffice(p) ? OFFICE_ROOMS : HOME_ROOMS).filter(r => tasksOf(p)[r]));
const roomName = (r, l) => tr(ROOM[r], l);
const roomTitle = (p, r, l) => (p.u ? unitName(p.u, l) + ' · ' : '') + roomName(r, l);
const roomCount = (p, r) => (tasksOf(p)[r] || []).length + (p.tasks.custom[r] || []).length + (p.tasks.aiCustom[r] || []).length;
const taskOf = (r, id) => (TASKS[r] || []).find(t => t[0] === id);
const shot = (p, r, id) => ((p.media || {})[mk(p, 'taskmedia_' + r + '_' + id)] || [])[0];
const FQN = { 1: ['sat'], 2: ['sun', 'wed'], 3: ['sun', 'tue', 'thu'], 4: ['sun', 'mon', 'wed', 'thu'], 5: ['sun', 'mon', 'tue', 'wed', 'thu'], 6: ['sat', 'sun', 'mon', 'tue', 'wed', 'thu'] };
const fqKey = (r, c, x) => r + c + ':' + x;
const dayName = (d, l) => tr(DAYS[d], l);
const dayShort = (d, l) => dayName(d, l).replace(/^ال/, '');
function fqDays(p, k) { const a = (p.tasks.freq || {})[k]; if (!Array.isArray(a)) return null; const d = DAY_ORDER.filter(x => a.includes(x)); return d.length && d.length < 7 ? d : null; }
const fqShort = (d, l) => (l === 'ar' ? (d.length === 1 ? 'مرة' : d.length === 2 ? 'مرتين' : d.length + ' مرات') + ' ' + w('aweek', l) : d.length + '× ' + w('aweek', l));
const fqText = (d, l) => (d.length === 7 ? w('d_everyday', l) : d.map(x => dayName(x, l)).join(l === 'ar' ? ' و' : ', '));
const custText = (p, r, t, l) => { const m = (p.tasks.customI18n[r] || {})[t]; return (m && m[l]) || trPhrase(t, l, srcLang(t)) || t; };
const noteText = (p, s, l) => { const x = p[s] || {}, n = String(x.notes || '').trim(); return n && ((x.notesI18n && x.notesI18n._src === n && x.notesI18n[l]) || n); };
const mapURL = v => { v = String(v || '').trim(); return !v ? '' : /^https?:\/\//i.test(v) ? v : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v); };
function clock(t, l) { if (!/^\d\d?:\d\d/.test(t || '')) return ''; const [h, m] = t.split(':'), n = +h; return (n % 12 || 12) + ':' + m.slice(0, 2) + ' ' + (l === 'ar' ? (n < 12 ? 'ص' : 'م') : n < 12 ? 'AM' : 'PM'); }

/* مهمة كتبها المالك بيده: نختار لها صورة من معناها حتى يفهمها من لا يقرأ */
const HINT = [['no', /(^|\s)(لا|ممنوع|don'?t|do not|never)\s/], ['fridge', /ثلاج|فريزر|fridge|freezer/], ['oven', /فرن|غاز|oven|stove|gas/], ['pot', /طبخ|كبس|رز|شورب|غدا|عشا|cook|rice|soup|lunch|dinner/], ['egg', /فطور|بيض|breakfast|egg/], ['dallah', /قهو|دله|coffee/], ['tea', /شاي|\btea\b/], ['mabkhara', /بخ[ور]|incense/], ['bear', /لعب|العاب|toy/], ['book', /كتاب|كتب|واجب|book|homework/], ['iron', /كو[يى]|اكو|iron/], ['shirt', /ملابس|ثياب|شماغ|عباي|clothes|shirt/], ['car', /سيار|موتر|\bcar\b/], ['wcan', /زرع|سق[يا]|نبات|plant|water the/], ['window', /نواف|شباك|زجاج|window|glass/], ['door', /باب|door/], ['bin', /زبال|قمام|trash|garbage/], ['cat', /قط|cat\b/], ['baby', /رضيع|بيبي|baby/], ['child', /طفل|اطفال|عيال|kids|child/], ['cart', /سوق|مقاض|اشتر|buy|shop/], ['pill', /دوا|علاج|medicine|pill/], ['ac', /مكيف|\bac\b|air ?con/], ['fire', /حريق|fire/], ['shelf', /رف|مكتب[هة]|shel/], ['wardrobe', /دولاب|خزان|closet|wardrobe/], ['towels', /مناشف|فوط|towel/], ['bed', /سرير|فراش|bed/], ['sofa', /كنب|sofa/], ['vacuum', /كنس|مكنس|سجاد|vacuum|carpet/], ['mop', /مسح|ارضي|mop|floor/], ['bulb', /نور|لمب|اضاء|light|lamp/], ['wrench', /صلح|اصلاح|fix|repair/]];
const hintPic = t => { const s = String(t).toLowerCase().replace(/[أإآ]/g, 'ا'), h = HINT.find(x => x[1].test(s)); return h ? h[0] : 'list'; };

/* قائمة موحدة لكل ما على العامل فعله، لكل أنواع الملفات */
function steps(p, l) {
  const at = p.u ? p.u + '~' : '';
  if (isDriver(p)) return p.trips.slice().sort((a, b) => (a.time || '99').localeCompare(b.time || '99')).map(x => { const k = TRIPS[x.kind] || TRIPS.custom; return { k: at + 't' + x.id, room: 'driver', ic: k[0], txt: tr(k, l), sub: x.to || '', days: x.days && x.days.length && x.days.length < 7 ? x.days : null, time: clock(x.time, l), map: mapURL(x.toMap || x.to), trip: x }; });
  const out = [];
  roomKeys(p).forEach(r => {
    const on = tasksOf(p)[r] || [], sub = roomTitle(p, r, l);
    (TASKS[r] || []).forEach(t => { if (on.includes(t[0])) { const m = shot(p, r, t[0]); out.push({ room: r, k: at + r + t[0], ic: t[1], img: m && m.type === 'image' ? m : null, vid: m && m.type === 'video' ? m : null, txt: tr(t, l), sub, days: fqDays(p, r + t[0]) }); } });
    (p.tasks.custom[r] || []).forEach((c, i) => out.push({ room: r, k: at + r + 'c' + i, ic: hintPic(c), txt: custText(p, r, c, l), src: c, sub, days: fqDays(p, fqKey(r, 'c', c)) }));
    (p.tasks.aiCustom[r] || []).forEach((x, i) => out.push({ room: r, k: at + r + 'a' + i, ic: hintPic(x.ar || x.en), txt: (l === 'id' ? x.id2 || x.en : x[l]) || x.en || x.ar || '', sub, days: fqDays(p, fqKey(r, 'a', x.ar || x.en)) }));
  });
  return out;
}
/* مهام اليوم لكل وحدات الملف، أو لوحدة واحدة إذا خصص الرابط لها */
const partsOf = (p, u) => (u && inFile(p, u) ? [view(p, u)] : views(p));
const todayAll = (p, l, u) => partsOf(p, u).flatMap(v => today(v, l));
const today = (p, l) => { const d = DAY_ORDER[new Date().getDay()]; return steps(p, l).filter(s => !s.days || s.days.includes(d)); };
function dayEvents(p, l) {
  const s = p.schedule || {}, q = [['wakeup', 'wakeup', 'clock'], ['workStart', 'work_start', 'sunrise'], ['breakfast', 'breakfast', 'egg'], ['lunch', 'lunch', 'plate'], ['middayRest', 'midday_rest', 'bed'], ['dinner', 'dinner', 'salad'], ['workEnd', 'work_end', 'sunset'], ['bedtime', 'bedtime', 'moon']];
  if (s.prayerBreaks) ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(k => q.push([k, k, 'mosque']));
  const v = m => (m < '04' ? '3' + m : m);
  return q.filter(e => s[e[0]]).map(e => ({ key: e[0], m: v(s[e[0]]), at: s[e[0]], time: clock(s[e[0]], l), lb: w(e[1], l), ic: e[2] })).sort((a, b) => a.m.localeCompare(b.m));
}

/* ---------- ما أنجزه العامل اليوم ---------- */
const doneKey = p => { const d = new Date(); return 'ahlan_fx_' + (p.id || p.name || '') + '_' + d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const doneOf = p => { try { return JSON.parse(store.get(doneKey(p))) || {}; } catch (e) { return {}; } };
const doneSet = (p, o) => { store.set(doneKey(p), JSON.stringify(o)); if (V.sync && V.p === p) V.sync(); };
