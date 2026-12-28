/* =====================================================================
   ما يراه العامل: اليوم، البيت، الممنوع، الاتصال. وخطوة واحدة في كل شاشة
   ===================================================================== */
const V = { p: null, l: 'hi', tab: 'today', room: null, guest: false };
const waNum = v => { let n = String(v || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').replace(/^00/, ''); if (/^05\d{8}$/.test(n)) n = '966' + n.slice(1); else if (/^5\d{8}$/.test(n)) n = '966' + n; return n; };
const waOwner = m => { const e = V.p.emergency || {}; return 'https://wa.me/' + waNum(e.headPhone || e.spousePhone) + '?text=' + encodeURIComponent(m); };
const hasPhone = p => !!((p.emergency || {}).headPhone || (p.emergency || {}).spousePhone);
const langRow = l => '<div class="langs" role="group">' + [l].concat(WLANGS.filter(k => k !== l)).map(k => '<button type="button" data-a="wLang" data-v="' + k + '" lang="' + k + '" aria-pressed="' + (k === l) + '">' + LN[k] + '</button>').join('') + '</div>';
const noteHTML = (p, s, l) => { const n = noteText(p, s, l); if (!n) return ''; const src = p[s].notes.trim(), live = n === src && srcLang(src) !== l; return '<div class="note"><h3>' + esc(w('notes', l)) + hearBtn(n, l) + '</h3><p dir="auto"' + (live ? ' data-tr="' + esc(src) + '"' : '') + '>' + esc(n) + '</p></div>'; };
const mediaHTML = (p, k) => { const a = (p.media || {})[mk(p, k)] || []; return a.length ? '<div class="shots">' + a.map(m => media(m)).join('') + '</div>' : ''; };
const tile = (i, b, extra, c) => '<div class="tile ' + (c || '') + '">' + pic(i) + '<b>' + esc(b) + '</b>' + (extra || '') + '</div>';

function showWorker(p, l, opt) {
  const o = opt || {}; V.f = shape(p); V.lock = o.lock && inFile(p, o.lock) ? o.lock : ''; V.vs = partsOf(p, V.lock); V.p = V.vs.find(v => unitKey(v) === o.unit) || V.vs[0];
  V.l = S.wl = LANGS.includes(l) ? l : 'hi'; V.tab = o.tab || 'today'; V.room = o.room || null; V.guest = !!o.guest;
  document.body.dataset.page = 'worker'; drawWorker(); window.scrollTo(0, 0);
  if (p.chat && !S.profiles.includes(p)) lvWatch(p.chat, 'w');
}
function drawWorker() {
  const p = V.p, l = V.l, d = dirOf(l), app = $('#app'), drv = isDriver(p);
  document.documentElement.dir = d; document.documentElement.lang = l;
  const tabs = [['today', 'sun', w('w_today', l)], drv ? ['errands', 'cart', w('d_list', l)] : ['house', isOffice(p) ? 'office' : 'house', isOffice(p) ? tr(['المكتب', 'Office', 'ऑफ़िस', 'ቢሮ', 'Opisina', 'Kantor'], l) : w('w_house', l)], ['no', 'no', w('w_no', l)], ['call', 'call', w('w_call', l)]];
  if (!tabs.some(t => t[0] === V.tab)) V.tab = 'today';
  app.innerHTML = (V.guest ? '<div class="peek"><span>' + L('هكذا يراه العامل', 'This is what they see') + '</span><button type="button" class="btn small" data-a="unpeek">' + L('رجوع', 'Back') + '</button></div>' : '')
    + '<main class="wk"><header class="wk-h"><div>' + (p.brand ? '<p class="brand">' + brandHTML(p.brand) + '</p>' : '') + '<h1>' + esc(w('welcome', l)) + '</h1><p><bdi>' + esc(p.name) + '</bdi></p></div>' + langRow(l) + '</header>' + (V.vs.length > 1 ? '<div class="units" role="group">' + V.vs.map(v => { const u = unitKey(v); return '<button type="button" data-a="wUnit" data-v="' + u + '" aria-pressed="' + (v === p) + '">' + pic(PLACES[u].ic) + '<b>' + esc(unitName(u, l)) + '</b></button>'; }).join('') + '</div>' : '')
    + { today: wkToday, house: wkHouse, no: wkRules, call: wkCall, errands: wkErrands }[V.tab](p, l) + (p.brand || p.nm ? '' : '<p class="mark">' + (SITE ? '<a href="' + esc(SITE) + '/" target="_blank" rel="noopener">' + pic('house') + '<bdi>أهلا Ahlan</bdi></a>' : pic('house') + '<bdi>أهلا Ahlan</bdi>') + '</p>') + '</main>'
    + '<nav class="dock">' + tabs.map(t => '<button type="button" data-a="wTab" data-v="' + t[0] + '"' + (V.tab === t[0] ? ' aria-current="page"' : '') + '>' + pic(t[1]) + '<span>' + esc(t[2]) + '</span></button>').join('') + '</nav>';
  hydrate(app); liveTr(app, l);
}
/* اسم وشعار من سلم الملف: للملفات القديمة */
const brandHTML = b => (b.logo ? '<img alt="" src="' + esc(b.logo) + '">' : '') + '<b><bdi>' + esc(b.n) + '</bdi></b>';
/* نص كتبه المالك ولم يترجم بعد: نترجمه عند العرض */
async function liveTr(root, l) { for (const el of root.querySelectorAll('[data-tr]')) { const t = await translate(el.dataset.tr, l).catch(() => null); if (t && el.isConnected && V.l === l) el.textContent = t; } }

const OTHER_DAYS = ['أيام ثانية', 'Other days', 'दूसरे दिन', 'ሌሎች ቀናት', 'Ibang araw', 'Hari lain'];
function wkToday(p, l) {
  const st = today(p, l), ok = doneOf(p), n = st.filter(s => ok[s.k]).length, next = st.find(s => !ok[s.k]) || st[0], pc = st.length ? Math.round(n / st.length * 100) : 0;
  let h = ''; const dn = DAY_ORDER[new Date().getDay()];
  if (next) h += '<button type="button" class="go" data-a="play" style="--t:' + (TINT[next.room] || TINT.living) + '">' + art(next.room, 'go-r') + '<span class="go-t"><b>' + esc(w(n && n === st.length ? 'f_welldone' : 'f_start', l)) + '</b><span class="bar"><i style="width:' + pc + '%"></i></span><small>' + n + ' / ' + st.length + '</small></span><span class="go-p">' + (n === st.length ? UIC.ok : UIC.play) + '</span></button>' + (p.track ? '<p class="seen">' + UIC.eye + esc(w(isOffice(p) ? 'g_seen_o' : 'g_seen', l)) + '</p>' : '');
  if (isDriver(p)) {
    const off = s => !!(s.days && !s.days.includes(dn)), all = steps(p, l);
    const row = s => { const x = s.trip; return '<article class="trip' + (off(s) ? ' off' : '') + '">' + pic(s.ic) + '<div><time>' + s.time + '</time><b>' + esc(s.txt) + '</b>' + (x.from || x.to ? '<p><bdi>' + [x.from, x.to].filter(Boolean).map(esc).join(l === 'ar' ? '</bdi> إلى <bdi>' : '</bdi> → <bdi>') + '</bdi></p>' : '') + (x.ret ? '<p>' + esc(w('d_ret', l)) + ' ' + clock(x.ret, l) + '</p>' : '') + (x.passengers ? '<p><bdi>' + esc(x.passengers) + '</bdi></p>' : '') + (x.days && x.days.length ? '<p class="mut">' + esc(fqText(DAY_ORDER.filter(z => x.days.includes(z)), l)) + '</p>' : '') + (x.notes ? '<p><bdi data-tr="' + esc(x.notes) + '">' + esc(x.notes) + '</bdi></p>' : '') + '</div><span class="acts">' + hearBtn([s.time, s.txt, x.to].filter(Boolean).join('. '), l) + (s.map ? '<a class="hear" target="_blank" rel="noopener" href="' + esc(s.map) + '" aria-label="' + esc(w('f_map', l)) + '">' + pic('pin') + '</a>' : '') + '</span></article>'; };
    const grp = (t, a) => (a.length ? '<section><h2>' + esc(t) + '</h2><div class="trips">' + a.map(row).join('') + '</div></section>' : '');
    return h + grp(w('d_trips', l), all.filter(s => !off(s))) + grp(tr(OTHER_DAYS, l), all.filter(off)) + carHTML(p, l);
  }
  if (p.chat) h += '<button type="button" class="talk" data-a="wChat">' + pic('talk') + '<b>' + esc(w('c_t2', l)) + '</b></button>';
  const ev = dayEvents(p, l), dt = new Date(), hm = ('0' + dt.getHours()).slice(-2) + ':' + ('0' + dt.getMinutes()).slice(-2), now = hm < '04' ? '3' + hm : hm, ni = ev.findIndex(e => e.m > now), o = p.offdays || {};
  h += '<section><h2>' + esc(w('schedule', l)) + hearBtn(ev.map(e => e.time + ' ' + e.lb).join('. '), l) + '</h2><ol class="day">' + ev.map((e, i) => '<li class="' + (ni < 0 || i < ni ? 'past' : i === ni ? 'now' : '') + '">' + pic(e.ic) + '<b>' + esc(e.lb) + '</b><time>' + e.time + '</time></li>').join('') + '</ol>' + noteHTML(p, 'schedule', l) + '</section>'
    + '<section><h2>' + esc(w('offdays', l)) + '</h2><div class="tiles">' + tile('cal', w('weekly_off', l), W[o.weekly] ? '<span>' + esc(w(o.weekly, l)) + '</span>' : '') + (o.restStart ? tile('bed', w('daily_rest', l), '<span>' + clock(o.restStart, l) + ' – ' + clock(o.restEnd, l) + '</span>') : '') + '</div>' + noteHTML(p, 'offdays', l) + '</section>';
  return h;
}
const carHTML = (p, l) => { const d = p.driver || {}; return d.vehicle || d.plate ? '<section><h2>' + esc(w('d_vehicle', l)) + '</h2><div class="tiles">' + tile('car', d.vehicle || w('d_vehicle', l), d.plate ? '<span dir="ltr">' + esc(d.plate) + '</span>' : '') + tile('fuel', { 91: '91', 95: '95', diesel: 'Diesel' }[d.fuel] || d.fuel || '95') + '</div>' + mediaHTML(p, 'driver_vehicle') + noteHTML(p, 'driver', l) + '</section>' : noteHTML(p, 'driver', l); };

const taskRow = (p, s, l, ok) => { const off = s.days && !s.days.includes(DAY_ORDER[new Date().getDay()]); return '<li class="tk' + (ok[s.k] ? ' y' : '') + (off ? ' off' : '') + '"><button type="button" class="tk-b" data-a="tick" data-v="' + esc(s.k) + '" aria-pressed="' + !!ok[s.k] + '">' + (s.img ? media(s.img, 'ph') : pic(s.ic)) + '<span><b><bdi' + (s.src && s.txt === s.src && srcLang(s.src) !== l ? ' data-tr="' + esc(s.src) + '"' : '') + '>' + esc(s.txt) + '</bdi></b>' + (s.days ? '<small>' + esc(fqText(s.days, l)) + '</small>' : '') + '</span><i class="ck">' + UIC.ok + '</i></button>' + hearBtn(s.txt, l) + '</li>' + (s.vid ? '<li class="shots">' + media(s.vid) + '</li>' : ''); };
function wkHouse(p, l) {
  const st = steps(p, l), ok = doneOf(p), rs = roomKeys(p).filter(r => st.some(s => s.room === r)); if (!rs.includes(V.room)) V.room = rs[0];
  const r = V.room, mine = st.filter(s => s.room === r), al = (p.appliances.allowed || []).filter(k => APPL[k]), pr = (p.products.allowed || []).filter(k => PROD[k]), h = p.u ? {} : p.home || {}, pe = (h.people || []).filter(k => KNOW.people[k]), pl = Object.keys(h.places || {}).filter(k => KNOW.items[k] && KNOW.spots[h.places[k]]);
  return '<div class="rmbar">' + rs.map(k => '<button type="button" data-a="wRoom" data-v="' + k + '" aria-pressed="' + (k === r) + '" style="--t:' + TINT[k] + '">' + art(k) + '<b>' + esc(roomName(k, l)) + '</b></button>').join('') + '</div>'
    + (r ? '<section class="rmview" style="--t:' + TINT[r] + '"><div class="rmart">' + art(r) + '<h2>' + esc(roomTitle(p, r, l)) + hearBtn([roomTitle(p, r, l)].concat(mine.map(s => s.txt)).join('. '), l) + '</h2></div><ul class="tks">' + mine.map(s => taskRow(p, s, l, ok)).join('') + '</ul>' + mediaHTML(p, 'tasks_' + r) + '</section>' : '')
    + (isOffice(p) ? hospHTML(p, l) : '')
    + (al.length || pr.length ? '<section><h2>' + esc(w('w_tools', l)) + '</h2><div class="tiles">' + al.map(k => tile(APPL[k][0], tr(APPL[k], l))).join('') + pr.map(k => tile(PROD[k][0], tr(PROD[k], l))).join('') + '</div>' + mediaHTML(p, 'appliances') + noteHTML(p, 'appliances', l) + noteHTML(p, 'products', l) + '</section>' : '')
    + (pe.length ? '<section><h2>' + esc(tr(KNOW.who, l)) + '</h2><div class="tiles">' + pe.map(k => tile(KNOW.people[k][0], tr(KNOW.people[k], l))).join('') + '</div></section>' : '')
    + (pl.length ? '<section><h2>' + esc(tr(KNOW.where, l)) + '</h2><ul class="find">' + pl.map(k => '<li>' + pic(KNOW.items[k][0]) + '<b>' + esc(tr(KNOW.items[k], l)) + '</b><span>' + pic(KNOW.spots[h.places[k]][0]) + esc(tr(KNOW.spots[h.places[k]], l)) + '</span></li>').join('') + '</ul></section>' : '')
    + (!p.u && (((p.media || {}).home_general || []).length || h.notes) ? '<section>' + mediaHTML(p, 'home_general') + noteHTML(p, 'home', l) + '</section>' : '');
}
const HOSP = {
  water: { t: ['الماء', 'Water', 'पानी', 'ውሃ', 'Tubig', 'Air'], ic: 'water', o: { cold: ['بارد', 'Cold', 'ठंडा', 'ቀዝቃዛ', 'Malamig', 'Dingin'], hot: ['ساخن', 'Hot', 'गर्म', 'ሙቅ', 'Mainit', 'Panas'], both: ['بارد وساخن', 'Cold and hot', 'ठंडा और गर्म', 'ቀዝቃዛና ሙቅ', 'Malamig at mainit', 'Dingin dan panas'] } },
  morning: { t: ['ضيافة الصباح', 'Morning drink', 'सुबह का पेय', 'የጠዋት መጠጥ', 'Inumin sa umaga', 'Minuman pagi'], ic: 'cup', o: { coffee: ['قهوة', 'Coffee', 'कॉफ़ी', 'ቡና', 'Kape', 'Kopi'], tea: ['شاي', 'Tea', 'चाय', 'ሻይ', 'Tsaa', 'Teh'], both: ['قهوة وشاي', 'Coffee and tea', 'कॉफ़ी और चाय', 'ቡናና ሻይ', 'Kape at tsaa', 'Kopi dan teh'], none: ['لا شيء', 'Nothing', 'कुछ नहीं', 'ምንም', 'Wala', 'Tidak ada'] } },
  coffeeType: { t: ['نوع القهوة', 'Coffee', 'कॉफ़ी', 'የቡና ዓይነት', 'Uri ng kape', 'Jenis kopi'], ic: 'dallah', o: { arabic: ['عربية', 'Arabic', 'अरबी', 'አረብኛ', 'Arabic', 'Arab'], turkish: ['تركية', 'Turkish', 'तुर्की', 'ቱርክ', 'Turkish', 'Turki'], filter: ['سريعة', 'Instant', 'इंस्टेंट', 'ፈጣን', 'Instant', 'Instan'], espresso: ['إسبريسو', 'Espresso', 'एस्प्रेसो', 'ኤስፕሬሶ', 'Espresso', 'Espresso'] } }
};
const STAFF = ['عدد الأشخاص', 'Number of people', 'लोगों की संख्या', 'የሰዎች ብዛት', 'Bilang ng tao', 'Jumlah orang'];
const hospHTML = (p, l) => { const x = p.hospitality || {}, a = Object.keys(HOSP).filter(k => HOSP[k].o[x[k]]); return a.length || x.staffCount || x.notes ? '<section><h2>' + esc(tr(['الضيافة', 'Hospitality', 'मेहमाननवाज़ी', 'መስተንግዶ', 'Pagtanggap', 'Jamuan'], l)) + '</h2><div class="tiles">' + a.map(k => tile(HOSP[k].ic, tr(HOSP[k].t, l), '<span>' + esc(tr(HOSP[k].o[x[k]], l)) + '</span>')).join('') + (x.staffCount ? tile('three', tr(STAFF, l), '<span>' + (+x.staffCount || 0) + '</span>') : '') + '</div>' + noteHTML(p, 'hospitality', l) + '</section>' : ''; };
const RULES = { phone: 'phone', visitors: 'three', outside: 'door', tv: 'tv', food: 'fridge', trash: 'bin' };
const ruleName = (k, l) => (k === 'trash' ? w('w_trash', l) : w(k, l));
function wkRules(p, l) {
  if (isDriver(p)) { const on = Object.keys(DRULES).filter(k => (p.driverRules || {})[k]), g = t => on.filter(k => DRULES[k][0] === t).map(k => tile(DRULES[k][1], tr(DRULES[k], l), '', t === 'dont' ? 'x' : 'v')).join(''); return '<section><h2>' + esc(w('d_rules', l)) + '</h2><div class="tiles">' + g('dont') + g('do') + '</div>' + noteHTML(p, 'driverRules', l) + '</section>'; }
  const R = p.rules || {}, ks = Object.keys(RULES), no = ks.filter(k => !R[k + 'Allowed']), yes = ks.filter(k => R[k + 'Allowed']), air = (p.tasks.aiCustom || {}).rules_section || [];
  return '<section><h2>' + esc(w('w_no', l)) + '</h2><div class="tiles">' + no.map(k => tile(RULES[k], ruleName(k, l), '', 'x')).join('') + (R.forbiddenAreas || []).filter(k => FAREA[k]).map(k => tile(FAREA[k][0], tr(FAREA[k], l), '', 'x')).join('') + (p.products.forbidden || []).filter(k => PROD[k]).map(k => tile(PROD[k][0], tr(PROD[k], l), '', 'x')).join('') + '</div></section>'
    + (yes.length ? '<section><h2>' + esc(w('w_can', l)) + '</h2><div class="tiles">' + yes.map(k => tile(RULES[k], ruleName(k, l), '', 'v')).join('') + '</div></section>' : '')
    + (air.length ? '<section><div class="tiles">' + air.map(x => tile('list', (l === 'id' ? x.id2 : x[l]) || x.en || x.ar)).join('') + '</div></section>' : '') + noteHTML(p, 'rules', l);
}
function wkErrands(p, l) {
  return '<section><h2>' + esc(w('d_errands', l)) + '</h2>' + (p.errands.length ? '<div class="trips">' + p.errands.map(x => '<article class="trip">' + pic('cart') + '<div><b><bdi>' + esc(x.place || w('d_list', l)) + '</bdi></b><p>' + esc([w('d_' + (x.freq || 'weekly'), l), x.freq === 'weekly' && DAYS[x.day] ? dayName(x.day, l) : '', clock(x.time, l)].filter(Boolean).join(' · ')) + '</p><ul class="buy">' + (x.items || []).map(i => '<li dir="auto" data-tr="' + esc(i) + '">' + esc(i) + '</li>').join('') + '</ul>' + (x.notes ? '<p><bdi data-tr="' + esc(x.notes) + '">' + esc(x.notes) + '</bdi></p>' : '') + '</div>' + (x.place ? '<span class="acts"><a class="hear" target="_blank" rel="noopener" href="' + esc(mapURL(x.placeMap || x.place)) + '" aria-label="' + esc(w('f_map', l)) + '">' + pic('pin') + '</a></span>' : '') + '</article>').join('') + '</div>' : '<p class="mut">—</p>') + '</section>';
}
function wkCall(p, l) {
  const e = p.emergency || {}, a = (n, b, i, c) => '<a class="tel ' + (c || '') + '" href="tel:' + esc(String(n).replace(/[^\d+٠-٩]/g, '')) + '">' + pic(i) + '<b>' + esc(b) + '</b><span dir="ltr">' + esc(n) + '</span></a>';
  return '<section><h2>' + esc(w('w_call', l)) + '</h2><button type="button" class="talk" data-a="wChat">' + pic('talk') + '<b>' + esc(w('c_t2', l)) + '</b></button><div class="tels">' + (e.headPhone ? a(e.headPhone, w('head', l), 'house') : '') + (e.spousePhone ? a(e.spousePhone, w('spouse', l), 'house') : '') + (e.neighborPhone ? a(e.neighborPhone, w('neighbor', l), 'villa2') : '') + (e.roadside ? a(e.roadside, w('d_roadside', l), 'wrench') : '') + '</div></section><section><h2>' + esc(w('emergency', l)) + '</h2><div class="tels">' + a('911', w('unified', l), 'siren', 'sos') + a('997', w('ambulance', l), 'amb', 'sos') + a('999', w('police', l), 'police', 'sos') + a('998', w('civil_def', l), 'fire', 'sos') + '</div>' + (e.address ? '<a class="tel wide" target="_blank" rel="noopener" href="' + esc(mapURL(e.address)) + '">' + pic('pin') + '<b><bdi>' + esc(e.address) + '</bdi></b></a>' : '') + '</section>';
}
ACT.wLang = l => { hush(); V.l = S.wl = l; if (!V.p) return; if (V.pick) V.pick(l); drawWorker(); if (V.sync) V.sync(); };
ACT.wTab = t => { hush(); V.tab = t; drawWorker(); window.scrollTo(0, 0); };
ACT.wUnit = u => { hush(); V.p = V.vs.find(v => unitKey(v) === u) || V.p; V.room = null; drawWorker(); const b = $('.units [data-v=' + u + ']'); if (b) b.focus({ preventScroll: true }); };
ACT.wRoom = r => { hush(); V.room = r; const x = $('.rmbar'), y = x ? x.scrollLeft : 0; drawWorker(); $('.rmbar').scrollLeft = y; };
ACT.tick = (k, b) => { const o = doneOf(V.p); if (o[k]) delete o[k]; else o[k] = 1; doneSet(V.p, o); b.closest('.tk').classList.toggle('y', !!o[k]); b.setAttribute('aria-pressed', !!o[k]); };
ACT.wChat = () => openChat(V.f, V.l === 'ar' ? 'hi' : V.l, 'w');
ACT.play = () => playDay(V.p, V.l);

/* ---------- مشغل المهام: صورة كبيرة وصوت وزر واحد ---------- */
function stepHTML(s, i, n, ok, l, demo) {
  return '<div class="st" style="--t:' + (TINT[s.room] || TINT.living) + '" dir="' + dirOf(l) + '" lang="' + l + '"><div class="st-top">' + (demo ? '' : '<button type="button" class="round" data-p="x" aria-label="×">' + UIC.x + '</button>') + '<div class="segs">' + Array.from({ length: n }, (_, j) => '<i class="' + (ok[j] ? 'y' : j === i ? 'n' : '') + '"></i>').join('') + '</div><span>' + (i + 1) + '/' + n + '</span></div>'
    + '<div class="st-art">' + art(s.room, 'st-room') + '<span class="st-pic">' + (s.img ? media(s.img) : pic(s.ic)) + '</span></div>'
    + '<div class="st-txt">' + (s.time ? '<time>' + esc(s.time) + '</time>' : '') + (s.sub ? '<small dir="auto">' + esc(s.sub) + '</small>' : '') + '<h2 dir="auto"' + (s.src && s.txt === s.src && srcLang(s.src) !== l ? ' data-tr="' + esc(s.src) + '"' : '') + '>' + esc(s.txt) + '</h2><button type="button" class="hear big" data-p="say" aria-label="' + esc(w('listen', l)) + '">' + UIC.hear + '</button>' + (s.map ? '<a class="btn soft small" target="_blank" rel="noopener" href="' + esc(s.map) + '">' + pic('pin') + esc(w('f_map', l)) + '</a>' : '') + (s.ask && !demo ? '<a class="lnk" target="_blank" rel="noopener" href="' + esc(waOwner(s.ask)) + '">' + esc(w('w_ask', l)) + '</a>' : '') + '</div>'
    + '<div class="st-act"><button type="button" class="btn soft" data-p="back"' + (i ? '' : ' disabled') + '>' + esc(w('f_back', l)) + '</button><button type="button" class="btn go-ok" data-p="ok">' + UIC.ok + esc(w('f_done', l)) + '</button></div></div>';
}
function playDay(p, l) {
  const st = today(p, l); if (!st.length) return; let ok = doneOf(p), i = st.findIndex(s => !ok[s.k]); if (i < 0) i = 0, ok = {};
  if (hasPhone(p)) { const a = today(p, 'ar'); st.forEach((s, j) => { if (a[j]) s.ask = 'عندي سؤال عن: ' + a[j].txt + (a[j].sub ? ' (' + a[j].sub + ')' : ''); }); }
  const el = sheet('', 'full', () => { hush(); drawWorker(); }), box = $('.sheet-in', el);
  const say = () => speak((st[i].time ? st[i].time + '. ' : '') + st[i].txt, l, $('[data-p=say]', box));
  const draw = q => {
    if (i >= st.length) { box.innerHTML = '<div class="st end" style="--t:#E0F3D6" dir="' + dirOf(l) + '"><div class="st-art">' + pic('party', 'huge') + '</div><div class="st-txt"><h2>' + esc(w('f_welldone', l)) + '</h2></div><div class="st-act one">' + (hasPhone(p) ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(waOwner('انتهيت من مهام اليوم: ' + st.length + ' من ' + st.length)) + '">' + UIC.wa + esc(w('w_tell', l)) + '</a>' : '') + '<button type="button" class="btn soft" data-p="x">' + UIC.ok + '</button></div></div>'; return; }
    box.innerHTML = stepHTML(st[i], i, st.length, st.map(s => ok[s.k]), l); hydrate(box); liveTr(box, l); const f = $('[data-p=ok]', box); f.focus({ preventScroll: true }); if (!q) say();
  };
  box.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; const a = b.dataset.p; if (a === 'x') el.close(); else if (a === 'say') say(); else if (a === 'back') { if (i) i--; draw(); } else { ok[st[i].k] = 1; doneSet(p, ok); i++; draw(); } });
  draw();
}

/* =====================================================================
   المحادثة: عن بعد بين جوالين، أو وجها لوجه على جوال واحد
   ===================================================================== */
function openChat(p, wl, side, live) {
  const own = side === 'f', OL = own ? S.lang : 'ar', mineP = S.profiles.includes(p); let L2 = own && p && p.chatL ? p.chatL : wl; if (L2 === OL) L2 = 'hi';
  let mode = (own || !mineP) && (live || (p && p.chat)) ? 'live' : 'face', me = own ? 'f' : 'w', log = [], rec = null, auto = false, ch = null, interim = '', gone = false;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, mine = () => (me === 'f' ? OL : L2), his = () => (me === 'f' ? L2 : OL), X = k => esc(w(k, mine()));
  const el = sheet('', 'chat', () => { gone = true; auto = false; if (rec) rec.abort(); if (ch) ch.on = null; hush(); }), box = $('.sheet-in', el), q = s => $(s, box), list = () => (mode === 'live' ? (ch ? ch.log : []) : log);
  const view = m => { /* ما يقرأه صاحب هذا الجوال */
    if (mode !== 'live') return { big: m.to || '…', bl: m.tl, sm: m.err ? w('c_fail2', m.fl) : m.from, sl: m.fl, say: m.to, sy: m.tl };
    const my = mine(), f = m.q != null && PHRASES[m.s][m.q]; if (m.s === me) return { big: f ? tr(f, my) : m.from, bl: f ? my : m.fl, sm: f ? tr(f, m.tl) : m.to || '', sl: m.tl, say: f ? tr(f, m.tl) : m.to, sy: m.tl };
    const b = f ? tr(f, my) : m.tl === my && m.to ? m.to : m.loc || m.from; return { big: b, bl: f || m.tl === my || m.loc ? my : m.fl, sm: f ? tr(f, m.fl) : m.from, sl: m.fl, say: b, sy: my }; };
  const thread = () => { const c = q('.log'); if (!c) return; const ls = list(); c.innerHTML = (ls.length ? ls.map((m, i) => { const v = view(m), f = m.q != null && PHRASES[m.s][m.q]; return '<div class="msg ' + (m.s === (mode === 'live' ? me : 'f') ? 'a' : 'b') + '">' + (f ? pic(f[0]) : '') + '<div><b dir="' + dirOf(v.bl) + '" lang="' + v.bl + '">' + esc(v.big) + '</b><small dir="' + dirOf(v.sl) + '">' + esc(v.sm) + '</small>' + (m.bk ? '<em>' + (OL === 'ar' ? 'يفهمها هكذا ' : 'They read ') + esc(m.bk) + '</em>' : '') + (m.bad ? '<button type="button" class="lnk" data-re="' + i + '">' + X('c_retry') + '</button>' : '') + '</div><button type="button" class="hear" data-h="' + i + '" aria-label="' + esc(w('listen', mine())) + '">' + UIC.hear + '</button></div>'; }).join('') : '<p class="mut">' + X(mode === 'live' ? 'c_none' : 'c_empty2') + '</p>') + (interim ? '<p class="mut" dir="' + dirOf(mine()) + '">' + esc(interim) + '</p>' : ''); c.scrollTop = c.scrollHeight; const s = q('.stat'); if (s) { s.classList.toggle('y', !!(ch && ch.up)); s.textContent = w(ch && ch.up ? 'c_on' : 'c_off', mine()); } };
  const say = (m, done) => { const v = view(m); if (v.say) speak(v.say, v.sy, null, done); else if (done) done(); };
  const setup = () => (lvCan() ? '<div class="setup">' + pic('talk', 'huge') + '<h3>' + L('محادثة بين جوالك وجوال العامل', 'Chat from your phone to theirs') + '</h3><p>' + L('تكتب بالعربي ويقرأها بلغته ويرد عليك', 'You write, they read it in their language and reply') + '</p><button type="button" class="btn" data-on>' + L('تفعيل المحادثة', 'Turn on the chat') + '</button><small>' + (API ? L('الرسائل مشفرة ولا يقرأها إلا من عنده ملف البيت', 'Messages are encrypted. Only people with your house file can read them') : L('الرسائل مشفرة وتمر عبر خدمة ntfy.sh ولا يقرأها إلا من عنده ملف البيت', 'Messages are encrypted. They pass through ntfy.sh and only people with your house file can read them')) + '</small></div>' : '<div class="setup">' + pic('warn', 'huge') + '<p>' + L('هذا المتصفح لا يدعم المحادثة عن بعد افتح الموقع في كروم أو سفاري', 'This browser does not support remote chat. Open the site in Chrome or Safari') + '</p></div>');
  const draw = () => { const v = q('input') ? q('input').value : '', need = mode === 'live' && !(p && p.chat); box.dir = dirOf(mine());
    box.innerHTML = '<header class="sh-h"><h2>' + X('c_t2') + (mode === 'live' && !need ? '<span class="stat"></span>' : '') + '</h2><button type="button" class="round" data-close aria-label="×">' + UIC.x + '</button></header>'
      + (own || (p && p.chat && !mineP) ? '<div class="seg"><button type="button" data-md="live" aria-pressed="' + (mode === 'live') + '">' + X('c_live') + '</button><button type="button" data-md="face" aria-pressed="' + (mode === 'face') + '">' + X('c_face') + '</button></div>' : '')
      + (own && (mode === 'face' || need) ? '<div class="langs">' + LANGS.filter(k => k !== OL).map(k => '<button type="button" data-l2="' + k + '" lang="' + k + '" aria-pressed="' + (k === L2) + '">' + LN[k] + '</button>').join('') + '</div>' : '')
      + (need ? setup() : (mode === 'live' && own ? '<div class="inv"><button type="button" class="btn small" data-inv>' + UIC.wa + L('أرسل الدعوة', 'Send the invitation') + '</button><button type="button" class="lnk" data-off>' + L('إيقاف', 'Turn off') + '</button></div>' : '')
      + '<div class="log" aria-live="polite"></div>' + (mode === 'face' ? '<div class="seg"><button type="button" data-me="f" aria-pressed="' + (me === 'f') + '">' + LN[OL] + '</button><button type="button" data-me="w" aria-pressed="' + (me === 'w') + '">' + LN[L2] + '</button></div>' : '')
      + '<div class="quick">' + PHRASES[me].map((f, i) => '<button type="button" data-q="' + i + '">' + pic(f[0]) + '<span>' + esc(tr(f, mine())) + '</span></button>').join('') + '</div>'
      + (SR && mode === 'face' ? '<button type="button" class="auto" data-auto aria-pressed="' + auto + '">' + X('c_auto') + '</button>' : '')
      + '<form class="say"><input maxlength="300" placeholder="' + X('c_ph2') + '" aria-label="' + X('c_ph2') + '">' + (SR ? '<button type="button" class="hear' + (rec ? ' playing' : '') + '" data-mic aria-label="mic">' + UIC.mic + '</button>' : '') + '<button class="btn" aria-label="OK">' + UIC.send + '</button></form>'); const i = q('input'); if (i) i.value = v; thread(); };
  const post = async m => { m.bad = 0; try { await lvPost(ch, m); m.ok = 1; } catch (e) { m.bad = 1; } lvSave(ch); if (!gone) thread(); };
  const back = async m => { if (m.s !== 'f' || m.err || !m.to || !own) return; const b = await translate(m.to, m.fl, m.tl).catch(() => null); if (b && trNorm(b) !== trNorm(m.from)) { m.bk = b; if (!gone) thread(); } };
  const push = async (o, done) => { const m = Object.assign({ id: uid() + uid(), s: me, fl: mine(), tl: his(), to: '', t: Date.now() }, o), lv = mode === 'live'; if (lv) { if (!ch) return; ch.seen[m.id] = 1; ch.log.push(m); } else log.push(m); thread();
    if (!m.to) { const r = await translate(m.from, m.tl, m.fl).catch(() => null); if (r) m.to = r; else m.err = 1; if (gone) return; thread(); if (!m.err) back(m); }
    if (lv) { if (m.err) m.to = ''; await post(m); if (done) done(); } else if (m.err) { if (done) done(); } else say(m, done); };
  const listen = () => { if (!SR || gone) return; hush(); const r = rec = new SR(); let last = ''; r.lang = VOICE[mine()] || 'ar-SA'; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = e => { last = Array.from(e.results).map(x => x[0].transcript).join(' '); interim = last; thread(); }; r.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') { auto = false; toast(w('c_mic', mine())); } };
    r.onend = () => { if (rec !== r) return; rec = null; interim = ''; if (gone) return; const x = last.trim(); if (x) push({ from: x }, () => { if (auto && !gone) { me = me === 'f' ? 'w' : 'f'; draw(); listen(); } }); else auto = false; draw(); };
    interim = w('c_hear', mine()); try { r.start(); } catch (z) { rec = null; interim = ''; auto = false; } draw(); };
  const local = async g => { if (g.s !== me && g.q == null && !g.loc && !(g.tl === mine() && g.to)) g.loc = await translate(g.from, mine(), g.fl).catch(() => null); };
  const attach = async () => { if (ch) { ch.on = null; ch = null; } if (mode !== 'live' || !p || !p.chat || !lvCan()) return; const code = p.chat, c = await lvWatch(code, own ? 'f' : 'w'); if (gone || mode !== 'live' || p.chat !== code || !c) return; ch = c; c.unread = 0; document.body.classList.remove('chnew');
    c.on = async m => { if (m) { if (own && m.s === 'w' && m.fl !== OL && L2 !== m.fl) { L2 = m.fl; p.chatL = L2; save(); draw(); } const g = c.log.find(x => x.id === m.id); if (g) await local(g); if (gone) return; thread(); if (g) say(g); } else if (!gone) thread(); }; thread(); for (const g of c.log.slice(-20)) { await local(g); if (gone) return; } thread(); };
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.md) { mode = d.md; auto = false; if (rec) rec.abort(); me = own ? 'f' : 'w'; draw(); attach(); } else if (d.l2) { L2 = d.l2; if (own && p) { p.chatL = L2; save(); } if (mode === 'face') log = []; draw(); }
    else if (d.me) { me = d.me; draw(); } else if (d.h) say(list()[d.h]); else if (d.re) post(list()[d.re]);
    else if ('on' in d) { if (!p && !(p = oneFile(''))) return; S.cur = p.id; if (!p.chat) p.chat = lvNew(); p.chatL = L2; save(); draw(); attach(); }
    else if ('off' in d) ask(L('إيقاف المحادثة؟ لن تعمل الدعوة السابقة', 'Turn off the chat? The old invitation will stop working'), L('إيقاف', 'Turn off'), () => { const c = LV[p.chat]; if (c && c.es) c.es.close(); if (c) store.del('ahlan_ch_' + c.topic); delete LV[p.chat]; delete p.chat; save(); ch = null; draw(); });
    else if ('inv' in d) invite(p, L2, el); else if (d.q) { const f = PHRASES[me][d.q]; push({ q: +d.q, from: tr(f, mine()), to: tr(f, his()) }); }
    else if ('auto' in d) { auto = !auto; if (auto) listen(); else { if (rec) rec.abort(); draw(); } } else if ('mic' in d) { if (rec) rec.stop(); else listen(); } });
  box.addEventListener('submit', e => { e.preventDefault(); const i = q('input'), v = i.value.trim(); if (!v) return; i.value = ''; push({ from: v }); });
  draw(); attach(); return el;
}
