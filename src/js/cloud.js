/* =====================================================================
   السحابة: ملف البيت يشفر على الجهاز ثم يحفظ عندنا مقفلا
   المفتاح في الرابط بعد علامة # ولا يصل إلى الخادم
   ===================================================================== */
const CL = { cfg: null, rep: {}, run: {}, t: {}, vt: 0, err: '' };
const cloudy = () => !!API && !!(window.crypto && crypto.subtle);
const online = () => /^https?:$/.test(location.protocol) || !!SITE;
const homePath = () => (/^\/(g|own|take)\//.test(location.pathname) ? '/' : location.pathname), siteBase = () => (SITE ? SITE + '/' : location.origin + homePath());
const rnd64 = n => lvB(crypto.getRandomValues(new Uint8Array(n)));
const digest = async x => new Uint8Array(await crypto.subtle.digest('SHA-256', typeof x === 'string' ? new TextEncoder().encode(x) : x));
const hexOf = b => Array.from(b).map(x => ('0' + x.toString(16)).slice(-2)).join('');
const keyIn = k => crypto.subtle.importKey('raw', lvU(k), 'AES-GCM', false, ['encrypt', 'decrypt']);
const readTok = async k => lvB(await digest('ahlan-read:' + k));
async function lock(k, bytes) { const iv = crypto.getRandomValues(new Uint8Array(12)), e = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyIn(k), bytes)), o = new Uint8Array(12 + e.length); o.set(iv); o.set(e, 12); return o; }
async function unlock(k, b) { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await keyIn(k), b.slice(12))); }
const seal = async (k, o) => lvB(await lock(k, LZString.compressToUint8Array(JSON.stringify(o))));
const unseal = async (k, s) => JSON.parse(LZString.decompressFromUint8Array(await unlock(k, lvU(s))));

async function call(m, path, o = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), o.ms || 15000);
  try {
    const h = {}; if (o.tok) h.authorization = 'Bearer ' + o.tok; if (o.pass) h['x-pass'] = o.pass; if (o.b) h['content-type'] = 'application/json';
    const r = await fetch(API + path, { method: m, headers: h, body: o.b ? JSON.stringify(o.b) : o.raw, signal: c.signal });
    if (o.bin && r.ok) return new Uint8Array(await r.arrayBuffer()); const j = await r.json().catch(() => ({})); return r.ok ? j : { e: 'err', ...j };
  } catch (e) { return { e: 'net' }; } finally { clearTimeout(t); }
}

/* ---------- الباقة ---------- */
async function loadCfg() { if (CL.cfg || !cloudy()) return CL.cfg; const c = await call('GET', '/config'); if (!c.e) { CL.cfg = c; TRC.srv = c.tr; if (c.wa) HELP.wa = c.wa; } return CL.cfg; }
const planNow = () => (S.user && S.user.until > Date.now() ? S.user.plan : '');
const isPlus = () => !!planNow(), isBiz = () => planNow() === 'biz';
const gated = () => !!(CL.cfg && CL.cfg.free > 0) && !isPlus();
/* الملفات التي يشاركك فيها أهلك لا تحسب عليك */
const ownCount = () => S.profiles.filter(p => !(p.cloud && !p.cloud.own)).length;
function canAdd() { if (!gated() || ownCount() < CL.cfg.free) return true; closeAll(); ACT.plans('files'); return false; }
const brandOf = p => (S.user && isBiz() && S.profiles.includes(p) && S.user.brand && S.user.brand.n ? S.user.brand : p && p.brand && p.brand.n ? p.brand : null);

/* ---------- ما يحفظ من الملف ---------- */
function strip(p) {
  const q = JSON.parse(JSON.stringify(p)); delete q.id; delete q.cloud; delete q.track; const b = brandOf(p); if (b) q.brand = b; else delete q.brand; delete q.nm; if (isPlus() && S.profiles.includes(p)) q.nm = 1;
  q.media = {}; Object.keys(p.media || {}).forEach(k => { const a = p.media[k].filter(m => m.mid && m.up === (p.cloud || {}).id).map(m => ({ type: m.type, mid: m.mid, vid: m.mid, n: m.n, mime: m.mime })); if (a.length) q.media[k] = a; }); return q;
}
/* تصريح رفع الصور من الحساب. مدته يومان ويتجدد وحده */
async function passFor() { const U = S.user; if (!U || !U.auth || !isPlus()) return ''; if (U.pass && +U.pass.split('.')[0] > Date.now() + 6e5) return U.pass; const r = await call('POST', '/a/in', { b: { u: U.u, auth: U.auth } }); if (!r.e && S.user === U) { takePlan(r); keepUser(); } return U.pass || ''; }
async function pushMedia(p) {
  if (!CL.cfg || gated()) return; const ps = await passFor(); const c = p.cloud;
  for (const a of Object.values(p.media || {})) for (const m of a) {
    if (m.mid && m.up === c.id) continue; let b = null; try { b = await getBlob(m); } catch (e) { b = null; } if (!b) continue; if (b.size > 28e6) { if (!m.big) { m.big = 1; toast(L('مقطع أكبر من 28 ميجا ما يدخل في الرابط', 'A video over 28 MB does not fit in the link')); } continue; }
    CL.up = p.id; shText(); const u = new Uint8Array(await b.arrayBuffer()), id = lvB(await digest(c.k + hexOf(await digest(u)))).slice(0, 22), n = Math.max(1, Math.ceil(u.length / 9e5)); let ok = true;
    for (let i = 0; i < n && ok; i++) { const r = await call('PUT', '/f/' + c.id + '/m/' + id + '/' + i, { tok: c.w, pass: ps, raw: await lock(c.k, u.subarray(i * 9e5, (i + 1) * 9e5)), ms: 60000 }); ok = !r.e; if (r.e === 'big') toast(L('وصلت الحد الأعلى للصور والمقاطع في هذا الملف', 'This file reached its photo and video limit')); }
    if (ok) Object.assign(m, { mid: id, up: c.id, n, mime: b.type || (m.type === 'video' ? 'video/mp4' : 'image/jpeg') });
  }
  if (CL.up) { CL.up = ''; shText(); }
}
/* تنزيل صورة أو مقطع من السحابة وحفظه على الجهاز */
async function fetchPart(c, m) { const tok = await readTok(c.k), parts = []; for (let i = 0; i < m.n; i++) { const r = await call('GET', '/f/' + c.id + '/m/' + m.mid + '/' + i, { tok, bin: 1, ms: 60000 }); if (r.e) return null; parts.push(await unlock(c.k, r)); } return new Blob(parts, { type: m.mime }); }
V.fetch = async vid => {
  const p = [V.p, (CL.gift || {}).p, ...S.profiles].find(x => x && x.cloud && Object.values(x.media || {}).some(a => a.some(m => m.vid === vid && m.mid))); if (!p) return null;
  const b = await fetchPart(p.cloud, Object.values(p.media).flat().find(x => x.vid === vid && x.mid)); if (b) IDB.put(vid, b).catch(() => 0); return b;
};

/* ---------- دمج تعديلين على نفس الملف: لا يضيع تعديل أحد ---------- */
const canon = x => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(z => [z, v[z]])) : v));
function merge3(b, m, t) {
  if (canon(m) === canon(b)) return t; if (canon(t) === canon(b) || canon(t) === canon(m)) return m; const ob = z => z && typeof z === 'object' && !Array.isArray(z);
  if (ob(m) && ob(t)) { const o = {}; new Set([...Object.keys(t), ...Object.keys(m)]).forEach(k => { const v = merge3(ob(b) ? b[k] : undefined, m[k], t[k]); if (v !== undefined) o[k] = v; }); return o; }
  if (Array.isArray(m) && Array.isArray(t)) {
    const ba = Array.isArray(b) ? b : []; if (m.concat(t).every(z => typeof z === 'string')) { const o = t.filter(z => m.includes(z) || !ba.includes(z)); m.forEach(z => { if (!o.includes(z) && !ba.includes(z)) o.push(z); }); return o; }
    if (m.concat(t).every(z => ob(z) && z.id)) { const f = (a, id) => a.find(z => z.id === id), o = []; new Set(t.concat(m).map(z => z.id)).forEach(id => { const v = merge3(f(ba, id), f(m, id), f(t, id)); if (v) o.push(v); }); return o; }
  }
  return m;
}
const baseKey = p => 'ahlan_b_' + p.cloud.id;
function adopt(p, doc) { const keep = { id: p.id, cloud: p.cloud }, vids = {}; Object.values(p.media || {}).flat().forEach(m => { if (m.mid) vids[m.mid] = m; }); const q = clean(JSON.parse(JSON.stringify(doc))); if (!q) return; Object.values(q.media).flat().forEach(m => { const o = vids[m.mid]; if (o) Object.assign(m, o); else { m.vid = m.mid; m.up = p.cloud.id; } }); Object.keys(p).forEach(k => delete p[k]); Object.assign(p, q, keep); }

/* مزامنة ملف واحد. ترجع true إذا تغير الملف من جهاز آخر */
function cloudSync(p) { if (!cloudy() || !p) return Promise.resolve(false); const k = p.id; return (CL.run[k] = (CL.run[k] || Promise.resolve()).then(() => syncOne(p)).catch(() => false)); }
async function syncOne(p) {
  await loadCfg(); if (Date.now() - (CL.trAt || 0) > 60000) { const t0 = Date.now(); await Promise.race([translateProfile(p).catch(() => 0), new Promise(ok => setTimeout(ok, 6000))]); if (Date.now() - t0 > 5000) CL.trAt = Date.now(); }
  if (!p.cloud) {
    const c = { id: '', k: rnd64(16), w: rnd64(24), rev: 0 }, doc = strip(p), r = await call('POST', '/f', { b: { d: await seal(c.k, doc), wh: hexOf(await digest(c.w)), rh: hexOf(await digest(await readTok(c.k))) } }); if (r.e) { CL.err = r.e; return false; }
    if (!S.profiles.includes(p)) return false; CL.err = ''; c.id = r.id; c.rev = r.rev; c.own = 1; p.cloud = c; if (S.page === 'share' && cur() === p) shLang(); store.set(baseKey(p), JSON.stringify(doc)); keepLocal(); vaultSoon();
  }
  if (S.profiles.includes(p) && !Object.values(p.media || {}).flat().every(m => m.vid)) { if (await moveMedia([p])) keepLocal(); }
  const c = p.cloud; if (!c.w) return false; await pushMedia(p); let now = JSON.stringify(strip(p)), base = store.get(baseKey(p)), changed = false;
  for (let i = 0; i < 3; i++) {
    if (now === base) { const r = await call('GET', '/f/' + c.id + '?rev=' + c.rev, { tok: c.w }); if (r.e) { CL.err = r.e; if (r.e === 'gone') { delete p.cloud; keepLocal(); } return changed; } CL.err = ''; if (r.same) return changed; const doc = await unseal(c.k, r.d); c.rev = r.rev; adopt(p, doc); store.set(baseKey(p), JSON.stringify(strip(p))); keepLocal(); return true; }
    const doc = JSON.parse(now), r = await call('PUT', '/f/' + c.id, { tok: c.w, b: { d: await seal(c.k, doc), rev: c.rev, keep: Object.values(doc.media).flat().map(m => m.mid) } });
    if (!r.e) { CL.err = ''; c.rev = r.rev; store.set(baseKey(p), now); keepLocal(); return changed; }
    if (r.e !== 'old') { CL.err = r.e; if (r.e === 'gone') { delete p.cloud; keepLocal(); } return changed; }
    const theirs = await unseal(c.k, r.d); c.rev = r.rev; adopt(p, merge3(base ? JSON.parse(base) : {}, JSON.parse(JSON.stringify(strip(p))), theirs)); store.set(baseKey(p), JSON.stringify(theirs)); changed = true; now = JSON.stringify(strip(p)); base = JSON.stringify(theirs);
  }
  return changed;
}
/* كل حفظ محلي يتبعه حفظ سحابي بعد لحظة، للملفات المرسلة أو لمن عنده حساب */
const wantCloud = p => !!(p.cloud || (S.user && S.user.auth));
function afterSave() { if (!cloudy()) return; const p = cur(); if (!p || !wantCloud(p)) return; clearTimeout(CL.t[p.id]); CL.t[p.id] = setTimeout(async () => { if (await cloudSync(p)) redraw(p); saved(); }, 1400); }
V.saved = afterSave;
function saved() { const e = $('#sync'); if (e) { e.textContent = CL.err ? L('محفوظ على جهازك', 'Saved on this device') : L('محفوظ', 'Saved'); e.classList.add('on'); clearTimeout(CL.st); CL.st = setTimeout(() => e.classList.remove('on'), 2200); } }
function redraw(p) { if ($('.sheet') || S.peek || !['files', 'edit', 'share'].includes(S.page)) return; if (!p || S.page === 'files' || cur() === p) { route(true); if (S.page === 'edit') toast(L('وصل تعديل من جهاز ثاني', 'Updated from another device')); } }

/* ---------- متابعة العامل ---------- */
async function pullReports(p) {
  if (!cloudy() || !p.cloud || !p.cloud.w) return null; const r = await call('GET', '/f/' + p.cloud.id + '/r', { tok: p.cloud.w }); if (r.e) return CL.rep[p.id] || null; const o = [];
  for (const x of r.list) { try { const z = await unseal(p.cloud.k, x.d); o.push({ who: x.who, at: x.at, first: x.first, l: LANGS.includes(z.l) ? z.l : 'hi', n: Math.max(0, z.n | 0), t: Math.max(0, z.t | 0), d: String(z.d || ''), k: Array.isArray(z.k) ? z.k.map(String) : [] }); } catch (e) { /* تقرير تالف */ } }
  return (CL.rep[p.id] = o);
}
const dayId = t => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function agoText(t) { const d = new Date(t), c = clock(('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2), S.lang), y = new Date(Date.now() - 864e5); return dayId(t) === dayId(Date.now()) ? L('اليوم ', 'today ') + c : dayId(t) === dayId(y) ? L('أمس ', 'yesterday ') + c : d.getDate() + '/' + (d.getMonth() + 1); }
const isNow = r => r.d === dayId(Date.now());
const pullAll = async list => { await Promise.all(list.map(p => pullReports(p).catch(() => 0))); followDraw(); };
function followDraw() { document.querySelectorAll('[data-fl]').forEach(e => { const p = byId(e.dataset.fl), t = p ? followLine(p) : ''; e.textContent = t; e.hidden = !t; const r = p && (CL.rep[p.id] || [])[0]; e.classList.toggle('y', !!(r && isNow(r) && r.t && r.n >= r.t)); }); const b = $('#shFol'); if (b && cur()) b.innerHTML = followBox(cur()); }
/* صفحة الإرسال: آخر من فتح الملف ووين وصل */
function followBox(p) {
  const a = CL.rep[p.id]; if (!p.cloud || !p.cloud.w || !a) return ''; if (!a.length) return '<div class="fol0">' + pic('sparkle') + '<p>' + L('أول ما يفتح الملف تشوف هنا وين وصل في مهامه', 'Once they open the file you will see their progress here') + '</p></div>';
  return '<h2 class="sub">' + L('وين وصل؟', 'How is it going?') + '</h2><div class="fol">' + a.slice(0, 6).map((r, i) => { const n = isNow(r) ? r.n : 0, t = isNow(r) ? r.t : 0; return '<button type="button" data-a="follow" data-v="' + i + '">' + pic(isNow(r) && t && n >= t ? 'party' : 'phone') + '<span><b>' + (S.lang === 'ar' ? 'جوال ' + LNA[r.l] : LN[r.l] + ' phone') + '</b><small>' + L('فتحه ', 'opened ') + agoText(r.at) + '</small>' + (t ? '<span class="bar"><i style="width:' + Math.round(n / t * 100) + '%"></i></span>' : '') + '</span>' + (t ? '<em>' + n + '/' + t + '</em>' : '') + '</button>'; }).join('') + '</div>';
}
ACT.follow = i => { const p = cur(), r = (CL.rep[p.id] || [])[i]; if (!r) return; const st = today(p, S.lang), k = isNow(r) ? r.k : []; sheet('<header class="sh-h"><h2>' + L('مهام اليوم', 'Tasks today') + '</h2><button type="button" class="round" data-close aria-label="×">' + UIC.x + '</button></header><p class="mut">' + L('آخر فتح ', 'Last opened ') + agoText(r.at) + '</p><ul class="fl-l">' + st.map(s => '<li class="' + (k.includes(s.k) ? 'on' : '') + '">' + pic(s.ic) + '<span><b dir="auto">' + esc(s.txt) + '</b><small>' + esc(s.sub || '') + '</small></span><i class="ck">' + UIC.ok + '</i></li>').join('') + '</ul>', 'small'); };
/* يوقف الرابط القديم: مناسب عند انتهاء عمل العامل */
ACT.relink = () => ask(L('نوقف الرابط والباركود القديم ونعطيك رابطا جديدا؟', 'Stop the old link and QR code and get a new one?'), L('جدد الرابط', 'New link'), async () => { const p = cur(); if (!p.cloud || !p.cloud.own) return; dropCloud(p); delete CL.rep[p.id]; if (p.chat) p.chat = lvNew(); keepLocal(); route(true); toast(L('توقف الرابط القديم', 'The old link has stopped')); });
function followLine(p) { const r = (CL.rep[p.id] || [])[0]; if (!p.cloud) return ''; if (!r) return CL.rep[p.id] ? L('ما فتحه أحد بعد', 'Not opened yet') : ''; return isNow(r) && r.t ? L('خلص ' + r.n + ' من ' + r.t + ' اليوم', r.n + ' of ' + r.t + ' done today') : L('آخر فتح ', 'Last opened ') + agoText(r.at); }

/* ---------- جهة العامل: يفتح الرابط القصير ---------- */
const pathOf = () => { const m = location.pathname.match(/^\/(g|own|take)\/(?:([a-z]{2})\/)?([0-9A-Za-z]{10})\/?$/), h = location.hash.slice(1).split('&')[0]; if (!m || !cloudy()) return null; const [k, w2] = h.split('.'); return /^[\w-]{22}$/.test(k) || (m[1] === 'g' && !PAGES[h]) ? { t: m[1], l: m[2], id: m[3], k, w: w2, r: (location.hash.match(/&r=([a-z_]+)/) || [])[1], c: /&c=1/.test(location.hash) } : null; };
const waitBox = (l, txt, btn) => '<div class="wait" dir="' + dirOf(l) + '" lang="' + l + '">' + art('villa') + '<p>' + esc(w(txt, l)) + '</p>' + (btn ? '<button type="button" class="btn" data-a="again">' + esc(w('g_again', l)) + '</button>' : '<span class="dots"><i></i><i></i><i></i></span>') + '</div>';
ACT.again = () => route();
const gonePage = l => { $('#app').innerHTML = waitBox(l, 'g_gone'); $('.dots').remove(); };
function openGuide(g) {
  const own = S.profiles.some(x => x.cloud && x.cloud.id === g.id), lk = 'ahlan_l_' + g.id, pick = (store.get(lk) || '').split('>'), l = pick[0] === g.l && LANGS.includes(pick[1]) ? pick[1] : LANGS.includes(g.l) ? g.l : 'hi', ck = 'ahlan_w_' + g.id;
  document.body.dataset.page = 'worker'; S.page = 'worker'; document.documentElement.lang = l; document.documentElement.dir = dirOf(l);
  if (!/^[\w-]{22}$/.test(g.k)) return gonePage(l);
  let have = null; try { have = JSON.parse(store.get(ck)); } catch (e) { have = null; } if (have && have.k !== g.k) have = null;
  const show = (doc, again) => { const p = clean(JSON.parse(JSON.stringify(doc))); if (!p) return false; p.id = g.id; p.cloud = { id: g.id, k: g.k }; if (!own) p.track = 1; V.sync = own ? null : () => reportSoon(p, g.k); V.pick = x => store.set(lk, g.l + '>' + x); showWorker(p, again ? V.l : l, again ? { tab: V.tab, room: V.room } : g.r && roomKeys(p).includes(g.r) ? { tab: 'house', room: g.r } : {}); return true; };
  if (have) { try { if (!show(have.doc)) have = null; } catch (e) { have = null; } } if (!have) $('#app').innerHTML = waitBox(l, 'g_open');
  if (!own) store.set('ahlan_last_w', location.pathname + '#' + g.k);
  const pull = CL.pull = async first => {
    const r = await call('GET', '/f/' + g.id + '?rev=' + (have ? have.rev : 0), { tok: await readTok(g.k) }); if (S.page !== 'worker' || CL.pull !== pull) return;
    if (r.e) { if (r.e === 'gone' || r.e === 'no') { store.del(ck); have = null; closeAll(); gonePage(l); } else if (!have) $('#app').innerHTML = waitBox(l, 'g_net', 1); return; }
    if (!r.same) { let doc = null; try { doc = await unseal(g.k, r.d); } catch (e) { doc = null; } if (!doc) return gonePage(l); const was = !!have; have = { k: g.k, rev: r.rev, doc }; store.set(ck, JSON.stringify(have)); if ($('.sheet')) CL.late = doc; else { const y = scrollY; show(doc, was); if (was) { window.scrollTo(0, y); toast(w('g_new', V.l)); } } }
    if (!V.p) return; if (V.p.track) reportSoon(V.p, g.k, 1); keepOffline(V.p); if (first && g.c && V.p.chat) openChat(V.p, V.l === 'ar' ? 'hi' : V.l, 'w');
  };
  CL.day = dayId(Date.now()); pull(1);
}
function reportSoon(p, k, now) {
  clearTimeout(CL.rt); CL.rt = setTimeout(async () => { let who = store.get('ahlan_who'); if (!who) store.set('ahlan_who', who = rnd64(9)); const st = today(p, 'en'), o = doneOf(p), ks = st.filter(s => o[s.k]).map(s => s.k); await call('POST', '/f/' + p.cloud.id + '/r', { tok: await readTok(k), b: { who, d: await seal(k, { l: V.l, n: ks.length, t: st.length, d: dayId(Date.now()), k: ks }) } }); }, now ? 300 : 1500);
}
/* ننزل صور الملف مسبقا حتى يفتح غدا بلا إنترنت */
function keepOffline(p) { setTimeout(() => { try { usedImages(p).forEach(n => { if (isURL(IMG[n])) new Image().src = IMG[n]; }); } catch (e) { /* ليس ضروريا */ } }, 1500); }

/* ---------- دعوة للتعديل، أو ملف جاهز للنسخ ---------- */
async function openGift(g) {
  if (CL.gift && CL.gift.id === g.id) return giftPage(CL.gift.p, CL.gift.own);
  S.page = 'gift'; document.body.dataset.page = 'gift'; $('#app').innerHTML = waitBox(S.lang, 'g_open'); await loadCfg();
  const r = await call('GET', '/f/' + g.id, { tok: g.w || await readTok(g.k) }); let p = null; try { p = r.e ? null : clean(await unseal(g.k, r.d)); } catch (e) { p = null; } if (S.page !== 'gift') return;
  if (!p) { $('#app').innerHTML = waitBox(S.lang, r.e === 'net' ? 'g_net' : 'g_gone', r.e === 'net'); $('.dots') && $('.dots').remove(); return; }
  p.cloud = { id: g.id, k: g.k }; Object.values(p.media).flat().forEach(m => { if (m.mid) m.vid = m.mid; }); if (g.t === 'own' && g.w) { p.cloud.w = g.w; p.cloud.rev = r.rev; } giftPage(p, g.t === 'own' && !!g.w);
}
function giftPage(p, own) {
  S.page = 'gift'; document.body.dataset.page = 'gift'; CL.gift = { p, own, id: (p.cloud || {}).id }; const rs = roomKeys(p), b = p.brand;
  $('#app').innerHTML = '<header class="top"><div class="wrap">' + logo() + '</div></header><main class="wrap gift"><div class="gift-a" style="--t:' + (TINT[artOf(p)] || '#DDEFFC') + '">' + art(artOf(p)) + '</div><div>' + (b ? '<p class="brand">' + brandHTML(b) + '</p>' : '') + '<h1>' + (own ? L('تعال عدل معي', 'Edit this with me') : L('ملف جاهز لك', 'A ready file for you')) + '</h1><p><b><bdi>' + esc(p.name) + '</bdi></b> · ' + tasksText(p) + '</p><p>' + (own ? L('أي تعديل منك يوصل للكل على طول', 'Every change you make reaches everyone at once') : L('خذه وعدله على كيفك. نسختك مستقلة وما يشوفها أحد', 'Take it and make it yours. Your copy is separate and private')) + '</p>' + (rs.length ? '<div class="gift-r">' + rs.slice(0, 6).map(r => '<span style="--t:' + TINT[r] + '">' + art(r) + '</span>').join('') + '</div>' : '') + '<div class="cta"><button type="button" class="btn big" data-a="giftOk">' + L('أضفه إلى ملفاتي', 'Add to my files') + '</button><button type="button" class="btn soft big" data-a="giftSee">' + UIC.play + L('شوفه بعين العامل', 'See what they see') + '</button></div></div></main>';
}
ACT.giftSee = () => preview(CL.gift.p, S.wl);
ACT.giftOk = () => {
  if (!CL.gift) return; const { p, own } = CL.gift, was = own && S.profiles.find(x => x.cloud && x.cloud.id === p.cloud.id); if (!was) { if (!own && !canAdd()) return; p.id = uid(); Object.values(p.media || {}).flat().forEach(m => { m.vid = m.mid; m.up = own ? p.cloud.id : ''; });
    if (!own) { const c = p.cloud; delete p.cloud; delete p.chat; if (c && hasMedia(p)) grab(c, JSON.parse(JSON.stringify(p.media))); } CL.gift = null; S.profiles.push(p); if (own) { store.set(baseKey(p), JSON.stringify(strip(p))); vaultSoon(); } S.cur = p.id; } else S.cur = was.id;
  history.replaceState(null, '', homePath() + '#files'); save(); route(); toast(L('أضفناه إلى ملفاتك', 'Added to your files'));
};
/* ننسخ صور الملف المهدى إلى جهاز المستلم */
async function grab(c, media) { for (const m of Object.values(media).flat()) { try { if (await IDB.get(m.vid)) continue; const b = await fetchPart(c, m); if (b) await IDB.put(m.vid, b); } catch (e) { /* صورة لم تصل */ } } hydrate(); }

/* نسخة بلا أرقام ولا عناوين ولا أسماء */
function anon(p) {
  const q = JSON.parse(JSON.stringify(p)); ['id', 'cloud', 'chat', 'chatL', 'brand', 'track'].forEach(k => delete q[k]); q.media = {}; q.emergency = {}; q.name = L(placeOf(p).my[0], placeOf(p).my[1]);
  ['home', 'schedule', 'appliances', 'products', 'rules', 'offdays', 'hospitality', 'driver', 'driverRules'].forEach(k => { if (q[k]) { delete q[k].notes; delete q[k].notesI18n; } }); if (q.home) { q.home.places = {}; q.home.people = []; }
  if (isDriver(q)) { q.driver = { driverName: '', vehicle: '', plate: '', fuel: '95' }; q.trips.forEach(x => { x.from = x.to = x.passengers = x.notes = ''; delete x.toMap; }); q.errands.forEach(x => { x.place = x.notes = ''; delete x.placeMap; }); } return shape(q);
}
async function giftLink(q) {
  if (cloudy()) {
    await loadCfg(); const c = { id: '', k: rnd64(16), w: rnd64(24) }, t = JSON.parse(JSON.stringify(q)), b = brandOf(q); delete t.cloud; delete t.chat; if (b) t.brand = b;
    const send = async (m, path, x) => call(m, path, { tok: m === 'PUT' ? c.w : '', b: Object.assign({ d: await seal(c.k, strip(t)) }, x) }), r = await send('POST', '/f', { wh: hexOf(await digest(c.w)), rh: hexOf(await digest(await readTok(c.k))) });
    if (!r.e) { c.id = r.id; t.cloud = c; if (hasMedia(t) && !gated()) { const src = V.p; V.p = q; await pushMedia(t); V.p = src; const z = strip(t); await send('PUT', '/f/' + c.id, { rev: r.rev, keep: Object.values(z.media).flat().map(m => m.mid) }); } return SITE + '/take/' + c.id + '#' + c.k; }
  }
  return siteBase() + '#t=' + pack(q);
}
function sendSheet(ic, h, txt, mk) {
  const el = sheet('<div class="setup">' + pic(ic, 'huge') + '<h3>' + h + '</h3><p>' + txt + '</p><button type="button" class="btn wide" disabled>' + L('نجهز الرابط', 'Preparing the link') + '</button><button type="button" class="lnk" hidden>' + L('انسخ الرابط', 'Copy the link') + '</button></div>', 'small');
  mk().then(m => { const b = $('.btn', el), c = $('.lnk', el); if (!m) { b.textContent = L('ما قدرنا الحين جرب بعد شوي', 'Could not do it now. Try again soon'); return; } b.disabled = false; b.innerHTML = UIC.wa + L('أرسله واتساب', 'Send on WhatsApp'); b.onclick = () => wa(m.t + '\n' + m.u); c.hidden = false; c.onclick = () => copy(m.u, L('نسخنا الرابط', 'Link copied')); });
}
ACT.gift = id => { closeAll(); const p = byId(id) || cur(); if (!online()) return ACT.qr(); sendSheet('heart', L('أهد ترتيبك لصديق', 'Give your setup to a friend'), L('يوصله نفس الغرف والمهام. بدون أرقامك ولا عناوينك ولا صورك', 'They get the same rooms and tasks. Without your numbers, addresses or photos'), async () => ({ t: L('رتبت بيتي على أهلا وهذا ملفي جاهز، خذه وعدله لبيتك', 'I set up my home on Ahlan. Here is my file, make it yours'), u: await giftLink(anon(p)) })); };
ACT.hand = id => { closeAll(); const p = byId(id) || cur(); sendSheet('three', L('سلم الملف لعميلك', 'Hand the file to your client'), L('ياخذ نسخة كاملة مستقلة باسم مكتبك. بعدها ما تشوف تعديلاته', 'They get a full separate copy with your office name. You will not see their changes'), async () => ({ t: L('هذا ملف جاهز لعاملك بلغته، أضفه وعدله', 'A ready guide for your worker in their language. Add it and adjust it'), u: await giftLink(p) })); };
ACT.family = id => { closeAll(); const p = byId(id) || cur(); sendSheet('three', L('خل أهلك يعدلون معك', 'Let your family edit with you'), L('أي واحد عنده هذا الرابط يقدر يعدل الملف. لا ترسله للعامل', 'Anyone with this link can edit the file. Do not send it to the worker'), async () => { await cloudSync(p); return p.cloud && p.cloud.w ? { t: L('عدل معي ملف البيت', 'Edit our home file with me'), u: SITE + '/own/' + p.cloud.id + '#' + p.cloud.k + '.' + p.cloud.w } : null; }); };

/* عند الفتح والرجوع للتبويب: نجلب الجديد */
async function wake(force) {
  if (!cloudy() || S.page === 'worker' || S.page === 'gift' || (!force && Date.now() - (CL.woke || 0) < 20000)) return; CL.woke = Date.now(); await loadCfg(); await dropQueue(); let c = await vaultSync();
  const a = S.profiles.filter(x => x.cloud && x.cloud.w).slice(-15); await Promise.all(a.map(async p => { if (await cloudSync(p)) c = true; })); if (c) redraw(); await pullAll(a);
}
/* حذف لم يصل إلى الخادم بسبب انقطاع الشبكة: نعيده لاحقا */
const dropLater = c => { let q = []; try { q = JSON.parse(store.get('ahlan_del')) || []; } catch (e) { q = []; } q.push({ id: c.id, w: c.w }); store.set('ahlan_del', JSON.stringify(q.slice(-200))); };
async function dropQueue() { let q = []; try { q = JSON.parse(store.get('ahlan_del')) || []; } catch (e) { q = []; } if (!q.length) return; const left = []; for (const c of q) { const r = await call('DELETE', '/f/' + c.id, { tok: c.w }); if (r.e === 'net' || r.e === 'wait' || r.e === 'err') left.push(c); } if (left.length) store.set('ahlan_del', JSON.stringify(left)); else store.del('ahlan_del'); }
/* الملف الذي أنشأته يحذف من الخادم أيضا، فيتوقف رابطه وباركوده */
function dropCloud(p) { const c = p.cloud; if (!c) return; clearTimeout(CL.t[p.id]); store.del(baseKey(p)); markGone(c.id); if (c.own && c.w) { dropLater(c); dropQueue(); } delete p.cloud; vaultSoon(); }
/* رجع الاتصال: نكمل ما توقف، ومنه تجهيز الرابط القصير */
addEventListener('online', () => { const p = cur(); wake(1).then(() => { if (S.page === 'share' && p && !p.cloud && !$('.sheet')) route(true); }); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return; if (S.page !== 'worker') return void wake();
  /* العامل ترك الصفحة مفتوحة من أمس: نعرض يومه الجديد وآخر تعديل */
  if (V.p && !$('.sheet') && CL.day && CL.day !== dayId(Date.now())) { CL.day = dayId(Date.now()); V.tab = 'today'; drawWorker(); } if (CL.pull && pathOf() && Date.now() - (CL.seen || 0) > 60000) { CL.seen = Date.now(); CL.pull(); }
});
