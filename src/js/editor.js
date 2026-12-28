/* =====================================================================
   المحرر: محرر واحد لكل الأماكن. بطاقات مصورة ولوحة جانبية
   ===================================================================== */
const E = { open: null, q: 0, unit: 'villa', pid: null };
/* الوحدة المفتوحة في المحرر */
const ed = () => { const p = cur(); return p && view(p, E.unit); };
const PANELS = { day: ['clock', 'اليوم والراحة', 'The day'], tools: ['spray', 'الأدوات', 'Tools'], rules: ['no', 'الممنوع', 'Not allowed'], home: ['key', 'أماكن الأشياء', 'Where things are'], hosp: ['dallah', 'الضيافة', 'Hospitality'], call: ['call', 'الأرقام', 'Numbers'], car: ['car', 'السيارة', 'The car'], drules: ['no', 'القواعد', 'Rules'] };
const panelsOf = p => (isDriver(p) ? ['car', 'drules', 'call'] : isOffice(p) ? ['hosp', 'day', 'tools', 'rules', 'call'] : p.u ? ['day', 'tools', 'rules', 'call'] : ['day', 'home', 'tools', 'rules', 'call']);

function pageEdit() {
  const b = cur(); if (!b) return pageFiles(); shape(b); if (E.pid !== b.id) { E.pid = b.id; E.unit = unitKey(views(b)[0]); }
  const p = ed(), on = inFile(b, E.unit);
  return '<header class="bar-top"><div class="wrap"><a class="round" href="#files" aria-label="' + L('رجوع', 'Back') + '">' + UIC.back + '</a><input class="name" id="pname" maxlength="60" value="' + esc(p.name) + '" aria-label="' + L('اسم الملف', 'File name') + '"><span id="sync" role="status"></span><button type="button" class="round" data-a="peek" data-v="' + esc(p.id) + '" aria-label="' + L('شوفه بعين العامل', 'See what they see') + '">' + UIC.eye + '</button><button type="button" class="btn small" data-a="send">' + L('أرسله', 'Send') + '</button></div></header>'
    + '<main class="wrap page ed"><div class="meter" id="meter"></div>'
    + (b.type === 'villa' ? '<div class="units" role="group" aria-label="' + L('وحدات الملف', 'Parts of the file') + '">' + UNITS.map(u => '<button type="button" data-a="unit" data-v="' + u + '" aria-pressed="' + (u === E.unit) + '">' + pic(PLACES[u].ic) + '<b>' + L(PLACES[u].ar, PLACES[u].en) + '</b><small>' + (inFile(b, u) ? tasksText(u === 'villa' ? { ...b, units: undefined } : view(b, u)) : L('أضفه', 'Add')) + '</small></button>').join('') + '</div>' : '')
    + (b.type === 'villa' && !on ? '<section class="setup unit0">' + art(PLACES[E.unit].art) + '<h2>' + unitName(E.unit, S.lang) + '</h2><p>' + (E.unit === 'driver' ? L('المشاوير والمقاضي والسيارة داخل نفس الملف', 'Trips, shopping and the car, in the same file') : L('غرفه جاهزة بمهامها وتعدلها على كيفك', 'Rooms come with their tasks and you adjust them')) + '</p><button type="button" class="btn big" data-a="unitOn">' + UIC.plus + L('أضف ' + unitName(E.unit, 'ar') + ' إلى الملف', 'Add to the file') + '</button></section></main>' : '')
    + (b.type === 'villa' && !on ? '' : '<form class="quick" data-s="quick">' + pic(isDriver(p) ? 'car' : 'sparkle') + '<input id="quick" maxlength="300" autocomplete="off" placeholder="' + (isDriver(p) ? L('وصل العيال للمدرسة 6:45', 'Take the kids to school 6:45') : isOffice(p) ? L('قل أو اكتب أي مهمة ونحطها في مكانها', 'Say or type a task and we put it in place') : L('اسقي الزرع كل جمعة', 'For example water the plants every friday')) + '" aria-label="' + L('أضف مهمة بكلامك', 'Add a task in your own words') + '"><button type="button" class="hear" id="qMic" data-mic hidden aria-label="' + L('تكلم', 'Speak') + '">' + UIC.mic + '</button><button class="btn small">' + L('أضف', 'Add') + '</button></form>'
    + '<div id="grid"></div><h2 class="sub">' + (isDriver(p) ? L('السائق والسيارة', 'Driver and car') : p.u && !isOffice(p) ? L('مشترك بين كل الوحدات', 'Shared by the whole file') : L('عن المكان', 'About the place')) + '</h2><div class="cards" id="cards"></div>' + (b.type === 'villa' && UNITS.filter(u => inFile(b, u)).length > 1 ? '<button type="button" class="lnk red" data-a="unitOff">' + L('أزل ' + unitName(E.unit, 'ar') + ' من الملف', 'Remove this part from the file') + '</button>' : '') + '</main>');
}
ACT.unit = u => { E.unit = u; route(true); const b = $('.units [data-v=' + u + ']'); if (b) b.focus({ preventScroll: true }); };
ACT.unitOn = () => { addUnit(cur(), E.unit); save(); route(true); };
ACT.unitOff = () => ask(L('إزالة ' + unitName(E.unit, 'ar') + ' ومهامه من الملف؟', 'Remove this part and its tasks from the file?'), L('أزل', 'Remove'), () => {
  const p = cur(), u = E.unit, m = p.media, mine = k => (u === 'villa' ? /^task/.test(k) : k.startsWith(u + '~'));
  Object.keys(m).filter(mine).forEach(k => { m[k].forEach(z => freeBlob(p, z)); delete m[k]; });
  if (u === 'villa') emptyHome(p); else { delete p.units[u]; if (!Object.keys(p.units).length) delete p.units; }
  E.unit = unitKey(views(p)[0]); save(); route(true);
});
function editInit() {
  const p = cur(); if (!p) return; $('#pname').oninput = e => { p.name = e.target.value.trim() || L(placeOf(p).my[0], placeOf(p).my[1]); save(); };
  if (!$('#quick')) return; micInput($('#qMic'), $('#quick'), () => 0); editGrid(); preTranslate(p);
}
/* نترجم في الخلفية، ثم نعيد الترجمة إلى لغة المالك حتى يرى كيف ستفهم مهمته */
const BK = {};
const preTranslate = p => { clearTimeout(E.q); E.q = setTimeout(async () => {
  try { await translateProfile(p.base || p); let n = 0; for (const v of views(p.base || p)) for (const r of roomKeys(v)) for (const t of v.tasks.custom[r] || []) { const m = (v.tasks.customI18n[r] || {})[t]; if (m && !BK[t]) { BK[t] = await translate(m[S.wl], S.lang, S.wl) || ''; n++; } }
    if (n && ROOM[E.open] && !($('#addT') || {}).value) paint(); } catch (e) { /* بلا إنترنت: تترجم عند العرض */ } }, 1200); };
const und = t => (BK[t] ? '<small class="und">' + L('يفهمها ', 'They read ') + esc(BK[t]) + '</small>' : '');
function editGrid() {
  const p = ed(), g = $('#grid'); if (!g || !p) return;
  const m = meter(cur()); $('#meter').innerHTML = '<span class="bar"><i style="width:' + m.pc + '%"></i></span>' + (m.next ? '<button type="button" class="lnk" data-a="panel" data-v="' + m.next + '">' + L('باقي ', 'Next: ') + m.name + '</button>' : '<b>' + L('ملفك مكتمل', 'Your file is complete') + '</b>');
  if (isDriver(p)) g.innerHTML = '<div class="cards two-up"><section class="box"><h2>' + L('المشاوير اليومية', 'Daily trips') + '</h2><div class="rows">' + p.trips.slice().sort((a, b) => (a.time || '99').localeCompare(b.time || '99')).map(x => { const k = TRIPS[x.kind] || TRIPS.custom; return '<button type="button" class="row" data-a="trip" data-v="' + esc(x.id) + '">' + pic(k[0]) + '<span><b>' + esc(tr(k, S.lang)) + '</b><small dir="auto">' + esc(x.to || (x.days && x.days.length ? fqText(DAY_ORDER.filter(d => x.days.includes(d)), S.lang) : '')) + '</small></span><time>' + (clock(x.time, S.lang) || '') + '</time></button>'; }).join('') + '</div><h3>' + L('أضف مشوارا', 'Add a trip') + '</h3><div class="picks w">' + Object.keys(TRIPS).filter(k => k !== 'market').map(k => '<button type="button" data-a="tripAdd" data-v="' + k + '">' + pic(TRIPS[k][0]) + '<b>' + esc(tr(TRIPS[k], S.lang)) + '</b></button>').join('') + '</div></section>'
    + '<section class="box"><h2>' + L('السوق والمقاضي', 'Market and shopping') + '</h2><div class="rows">' + p.errands.map(x => '<button type="button" class="row" data-a="errand" data-v="' + esc(x.id) + '">' + pic('cart') + '<span><b dir="auto">' + esc(x.place || L('السوق', 'Market')) + '</b><small>' + esc((x.items || []).slice(0, 4).join(L('، ', ', '))) + '</small></span><time>' + (x.freq === 'daily' ? w('d_daily', S.lang) : DAYS[x.day] ? dayName(x.day, S.lang) : '') + '</time></button>').join('') + '</div><button type="button" class="btn soft wide" data-a="errandAdd">' + UIC.plus + L('أضف قائمة مقاضي', 'Add a shopping list') + '</button></section></div>';
  else g.innerHTML = '<div class="rooms" style="--c:' + (n => (n % 4 && !(n % 3) ? 3 : n % 4 && !(n % 5) ? 5 : 4))(roomKeys(p).length + ((isOffice(p) ? OFFICE_ROOMS : HOME_ROOMS).some(r => !tasksOf(p)[r]) ? 1 : 0)) + '">' + roomKeys(p).map(r => { const n = roomCount(p, r); return '<button type="button" class="room" data-a="panel" data-v="' + r + '" style="--t:' + TINT[r] + '">' + art(r) + '<b>' + esc(roomName(r, S.lang)) + '</b><small class="' + (n ? 'y' : '') + '">' + (n ? countText(n, 'مهمة', 'مهمتين', 'مهام', 'مهمة', 'task') : L('اختر المهام', 'Pick tasks')) + '</small></button>'; }).join('') + ((isOffice(p) ? OFFICE_ROOMS : HOME_ROOMS).some(r => !tasksOf(p)[r]) ? '<button type="button" class="room add" data-a="addRoom"><span>' + UIC.plus + '</span><b>' + (isOffice(p) ? L('أضف قسما', 'Add an area') : L('أضف مكانا', 'Add a room')) + '</b></button>' : '') + '</div>';
  $('#cards').innerHTML = panelsOf(p).map(k => '<button type="button" class="card" data-a="panel" data-v="' + k + '">' + pic(PANELS[k][0]) + '<span><b>' + L(PANELS[k][1], PANELS[k][2]) + '</b><small>' + esc(panelSum(p, k)) + '</small></span></button>').join('');
}
function panelSum(p, k) {
  const c = (n, a) => (n ? countText(n, ...a) : L('لم تضف شيئا', 'Nothing yet')), e = p.emergency || {};
  if (k === 'day') return p.schedule.workStart ? clock(p.schedule.workStart, S.lang) + ' – ' + clock(p.schedule.workEnd, S.lang) : '';
  if (k === 'tools') return c((p.appliances.allowed || []).length + (p.products.allowed || []).length, ['أداة', 'أداتين', 'أدوات', 'أداة', 'tool']);
  if (k === 'rules') return c(Object.keys(RULES).filter(x => !p.rules[x + 'Allowed']).length + (p.rules.forbiddenAreas || []).length + (p.products.forbidden || []).length, ['ممنوع واحد', 'ممنوعين', 'ممنوعات', 'ممنوعا', 'rule']);
  if (k === 'home') return c(Object.keys(p.home.places || {}).length, ['مكان', 'مكانين', 'أماكن', 'مكانا', 'place']);
  if (k === 'hosp') { const h = p.hospitality || {}; return ['water', 'coffeeType'].filter(x => HOSP[x].o[h[x]]).map(x => tr(HOSP[x].o[h[x]], S.lang)).join(L(' و', ', ')) || L('لم تضف شيئا', 'Nothing yet'); }
  if (k === 'call') return e.headPhone || e.spousePhone || L('أضف رقمك', 'Add your number');
  if (k === 'car') return [p.driver.vehicle, p.driver.plate].filter(Boolean).join(' · ') || L('النوع واللوحة', 'Make and plate');
  return c(Object.keys(DRULES).filter(x => p.driverRules[x]).length, ['قاعدة', 'قاعدتين', 'قواعد', 'قاعدة', 'rule']);
}
/* أضف مهمة بكلامك: نفهمها ونضعها في غرفتها */
ACT.quick = f => {
  const b = cur(), i = $('#quick'), a = parseCmd(i.value.trim()); if (!a.length) return; const to = [];
  a.forEach(x => {
    const u = x.room === 'trip' ? 'driver' : E.unit; if (b.type === 'villa') addUnit(b, u); const p = b.type === 'villa' ? view(b, u) : b; let r = cmdApply(p, x);
    if (!r && isDriver(p)) { p.trips.push({ id: uid(), kind: 'custom', time: x.time, from: '', to: '', days: x.days || [], passengers: '', ret: '', notes: x.custom || cmdLabel(x, S.lang) }); r = 'trips'; } else if (!r) { r = cmdApply(p, { room: 'outdoor', custom: cmdLabel(x, S.lang), time: x.time, days: x.days }); }
    const t = r === 'trips' ? L('المشاوير', 'trips') : roomTitle(p, r, S.lang); if (r && !to.includes(t)) to.push(t);
  });
  i.value = ''; save(); route(true); $('#quick').focus({ preventScroll: true }); toast(L('أضفناها إلى ', 'Added to ') + to.join(L(' و', ' and ')));
};
ACT.addRoom = () => { const p = ed(); sheet('<header class="sh-h"><h2>' + L('أي مكان تضيف؟', 'Which room?') + '</h2><button type="button" class="round" data-close aria-label="×">' + UIC.x + '</button></header><div class="rooms">' + (isOffice(p) ? OFFICE_ROOMS : HOME_ROOMS).filter(r => !tasksOf(p)[r]).map(r => '<button type="button" class="room" data-a="roomOn" data-v="' + r + '" style="--t:' + TINT[r] + '">' + art(r) + '<b>' + esc(roomName(r, S.lang)) + '</b></button>').join('') + '</div>', 'wide'); };
ACT.roomOn = r => { const p = ed(); tasksOf(p)[r] = TASKS[r].slice(0, 3).map(t => t[0]); save(); closeAll(); editGrid(); openPanel(r); };
ACT.roomOff = r => ask(L('إزالة هذا المكان من الملف؟', 'Remove this room from the file?'), L('أزله', 'Remove'), () => { const p = ed(); tasksOf(p)[r] = null; delete p.tasks.custom[r]; delete p.tasks.aiCustom[r]; save(); closeAll(); editGrid(); });

/* ---------- اللوحة الجانبية ---------- */
ACT.panel = k => { const b = cur(); if (b.type === 'villa' && !E.el) { if (k === 'hosp' && E.unit !== 'office') ACT.unit('office'); else if ((k === 'trips' || k === 'car') && E.unit !== 'driver') ACT.unit('driver'); else if ((ROOM[k] || k === 'rooms' || k === 'home') && E.unit === 'driver') ACT.unit('villa'); } return k === 'trips' ? ACT.tripAdd('school_out') : k === 'rooms' ? ACT.addRoom() : openPanel(k); };
function openPanel(k) {
  if (E.el) E.el.close(); E.open = k;
  E.el = sheet('<div id="pb"></div><div class="done"><button type="button" class="btn wide" data-close>' + L('تم', 'Done') + '</button></div>', 'side', () => { E.el = null; E.open = null; fqTidy(ed()); save(); editGrid(); preTranslate(ed()); }); paint();
}
function paint() {
  const b = $('#pb'), p = ed(), k = E.open; if (!b || !k) return; const sc = b.parentNode.scrollTop;
  b.innerHTML = ROOM[k] ? pRoom(p, k) : { day: pDay, tools: pTools, rules: pRules, home: pHome, hosp: pHosp, call: pCall, car: pCar, drules: pDrules, trip: pTrip, errand: pErrand }[k](p);
  b.parentNode.scrollTop = sc; hydrate(b); if (!$('.sheet-in', E.el).contains(document.activeElement)) $('button', E.el).focus({ preventScroll: true });
}
const pHead = (t, i, x) => '<header class="sh-h">' + (i ? pic(i) : '') + '<h2>' + esc(t) + '</h2>' + (x || '') + '<button type="button" class="round" data-close aria-label="' + L('إغلاق', 'Close') + '">' + UIC.x + '</button></header>';
const setPath = (path, v) => { const p = ed(), q = path.split('.'), k = q.pop(); let o = p; q.forEach(x => { o = o[x] = o[x] || {}; }); o[k] = v; save(); };
ACT.set = (v, b) => { setPath(b.dataset.k, v === 'true' ? true : v === 'false' ? false : v); paint(); };
ACT.field = b => { setPath(b.dataset.k, b.type === 'checkbox' ? b.checked : b.value.trim()); if (b.dataset.r) paint(); };
document.addEventListener('input', e => { const b = e.target.closest('[data-c=field]'); if (b && b.type !== 'checkbox' && b.type !== 'time' && b.tagName !== 'SELECT') setPath(b.dataset.k, b.value); });
ACT.flipIn = (v, b) => { const p = ed(), q = b.dataset.k.split('.'), o = p[q[0]] = p[q[0]] || {}, a = o[q[1]] || []; o[q[1]] = a.includes(v) ? a.filter(x => x !== v) : a.concat(v); save(); paint(); };
const picks = (p, path, keys, D, c) => { const q = path.split('.'), a = (p[q[0]] || {})[q[1]] || []; return '<div class="picks ' + (c || '') + '">' + keys.map(k => '<button type="button" data-a="flipIn" data-k="' + path + '" data-v="' + k + '" aria-pressed="' + a.includes(k) + '">' + pic(D[k][0]) + '<b>' + esc(tr(D[k], S.lang)) + '</b></button>').join('') + '</div>'; };
const inp = (k, lb, v, x) => '<label class="fld"><span>' + lb + '</span><input class="in" data-c="field" data-k="' + k + '" value="' + esc(v || '') + '" ' + (x || '') + '></label>';
const noteBox = (p, s) => { const v = (p[s] || {}).notes || ''; return '<details class="nt"' + (v ? ' open' : '') + '><summary>' + L('ملاحظة', 'Note') + '</summary><textarea class="in" rows="3" data-c="field" data-k="' + s + '.notes" placeholder="' + L('اكتبها بكلامك ونترجمها', 'Write it your way, we translate it') + '">' + esc(v) + '</textarea></details>'; };

function pRoom(p, r) {
  const on = tasksOf(p)[r] || [], all = TASKS[r] || [], cs = p.tasks.custom[r] || [], ai = p.tasks.aiCustom[r] || [], mr = mk(p, 'tasks_' + r), md = (p.media || {})[mr] || [];
  return '<div class="rmhead" style="--t:' + TINT[r] + '"><button type="button" class="round" data-close aria-label="' + L('إغلاق', 'Close') + '">' + UIC.x + '</button>' + art(r) + '<h2>' + esc(roomName(r, S.lang)) + '</h2></div>'
    + '<ul class="pickl">' + all.map(t => { const y = on.includes(t[0]), m = shot(p, r, t[0]); return '<li class="' + (y ? 'on' : '') + '"><button type="button" class="pk" data-a="task" data-v="' + t[0] + '" aria-pressed="' + y + '">' + (m ? media(m, 'ph') : pic(t[1])) + '<b>' + esc(L(t[2], t[3])) + '</b><i class="ck">' + UIC.ok + '</i></button>' + (y ? '<span class="opt">' + fqChip(p, r + t[0]) + (m ? '<button type="button" class="mini-b" data-a="shotDel" data-v="' + t[0] + '">' + UIC.x + L('الصورة', 'Photo') + '</button>' : '<label class="mini-b">' + UIC.cam + L('صورة', 'Photo') + '<input type="file" accept="image/*,video/*" data-c="shot" data-k="' + mk(p, 'taskmedia_' + r + '_' + t[0]) + '"></label>') + '</span>' : '') + (E.fq === r + t[0] ? fqBox(p, r + t[0]) : '') + '</li>'; }).join('')
    + cs.map((c, i) => { const k = fqKey(r, 'c', c); return '<li class="on"><div class="pk">' + pic(hintPic(c)) + '<b dir="auto">' + esc(c) + und(c) + '</b><button type="button" class="del" data-a="custDel" data-v="' + i + '" aria-label="' + L('حذف', 'Delete') + '">' + UIC.trash + '</button></div><span class="opt">' + fqChip(p, k) + '</span>' + (E.fq === k ? fqBox(p, k) : '') + '</li>'; }).join('')
    + ai.map((x, i) => { const k = fqKey(r, 'a', x.ar || x.en); return '<li class="on"><div class="pk">' + pic(hintPic(x.ar || x.en)) + '<b dir="auto">' + esc(x[S.lang] || x.ar || x.en) + '</b><button type="button" class="del" data-a="aiDel" data-v="' + i + '" aria-label="' + L('حذف', 'Delete') + '">' + UIC.trash + '</button></div><span class="opt">' + fqChip(p, k) + '</span>' + (E.fq === k ? fqBox(p, k) : '') + '</li>'; }).join('') + '</ul>'
    + '<form class="quick" data-s="custAdd"><input id="addT" maxlength="160" autocomplete="off" placeholder="' + L('مهمة ثانية اكتبها', 'Another task') + '" aria-label="' + L('مهمة ثانية', 'Another task') + '"><button class="btn small">' + L('أضف', 'Add') + '</button></form>'
    + '<div class="ups">' + md.map((m, i) => '<span>' + media(m) + '<button type="button" class="round" data-a="mediaDel" data-k="' + mr + '" data-v="' + i + '" aria-label="' + L('حذف', 'Delete') + '">' + UIC.x + '</button></span>').join('') + '<label class="up">' + pic('cam') + '<b>' + L('صورة أو مقطع من بيتك', 'Your own photo or video') + '</b><input type="file" accept="image/*,video/*" multiple data-c="shot" data-k="' + mr + '"></label></div>'
    + '<button type="button" class="lnk red" data-a="roomOff" data-v="' + r + '">' + L('إزالة هذا المكان', 'Remove this room') + '</button>';
}
const fqChip = (p, k) => { const d = fqDays(p, k); return '<button type="button" class="mini-b' + (d ? ' y' : '') + '" data-a="fq" data-v="' + esc(k) + '" aria-expanded="' + (E.fq === k) + '">' + UIC.cal + (d ? fqShort(d, S.lang) : w('d_everyday', S.lang)) + '</button>'; };
const fqBox = (p, k) => { const d = fqDays(p, k) || DAY_ORDER, n = d.length; return '<div class="fqb"><span class="step"><button type="button" data-a="fqN" data-v="-1" aria-label="-"' + (n < 2 ? ' disabled' : '') + '>' + UIC.minus + '</button><b>' + n + '</b><button type="button" data-a="fqN" data-v="1" aria-label="+"' + (n > 6 ? ' disabled' : '') + '>' + UIC.plus + '</button></span><div class="days">' + DAY_ORDER.map(x => '<button type="button" data-a="fqD" data-v="' + x + '" aria-pressed="' + d.includes(x) + '">' + dayShort(x, S.lang) + '</button>').join('') + '</div></div>'; };
ACT.fq = k => { E.fq = E.fq === k ? null : k; paint(); };
ACT.fqN = v => { const p = ed(), n = Math.max(1, Math.min(7, (fqDays(p, E.fq) || DAY_ORDER).length + +v)); fqSet(p, E.fq, n > 6 ? null : FQN[n]); save(); paint(); };
ACT.fqD = x => { const p = ed(), d = fqDays(p, E.fq) || DAY_ORDER.slice(), a = d.includes(x) ? d.filter(z => z !== x) : d.concat(x); if (!a.length) return; fqSet(p, E.fq, a); save(); paint(); };
function fqTidy(p) { if (!p || isDriver(p) || !p.tasks.freq) return; const ok = {}; roomKeys(p).forEach(r => { (tasksOf(p)[r] || []).forEach(i => { ok[r + i] = 1; }); (p.tasks.custom[r] || []).forEach(c => { ok[fqKey(r, 'c', c)] = 1; }); (p.tasks.aiCustom[r] || []).forEach(x => { ok[fqKey(r, 'a', x.ar || x.en)] = 1; }); }); Object.keys(p.tasks.freq).forEach(k => { if (!ok[k]) delete p.tasks.freq[k]; }); if (!Object.keys(p.tasks.freq).length) delete p.tasks.freq; }
ACT.task = id => { const p = ed(), r = E.open, a = tasksOf(p)[r] || []; tasksOf(p)[r] = a.includes(id) ? a.filter(x => x !== id) : a.concat(id); save(); paint(); };
ACT.custAdd = () => { const p = ed(), r = E.open, i = $('#addT'), v = i.value.trim(); if (!v) return; const f = fqParse(v), t = f.rest || v, a = p.tasks.custom[r] = p.tasks.custom[r] || []; if (!a.includes(t)) a.push(t); if (f.days) fqSet(p, fqKey(r, 'c', t), f.days); save(); paint(); preTranslate(p); $('#addT').focus(); };
ACT.custDel = i => { const p = ed(), r = E.open, t = p.tasks.custom[r][i]; p.tasks.custom[r].splice(i, 1); if (p.tasks.customI18n[r]) delete p.tasks.customI18n[r][t]; save(); paint(); };
ACT.aiDel = i => { ed().tasks.aiCustom[E.open].splice(i, 1); save(); paint(); };
ACT.shotDel = id => { const p = ed(), k = mk(p, 'taskmedia_' + E.open + '_' + id); dropMedia(p, k, 0); };
ACT.mediaDel = (i, b) => dropMedia(ed(), b.dataset.k, +i);
const freeBlob = (p, m) => { if (m && m.vid && !S.profiles.some(x => x.id !== p.id && JSON.stringify(x.media || {}).includes(m.vid))) IDB.del(m.vid); };
function dropMedia(p, k, i) { freeBlob(p, p.media[k][i]); p.media[k].splice(i, 1); if (!p.media[k].length) delete p.media[k]; save(); paint(); }
ACT.shot = async b => {
  const p = ed(), k = b.dataset.k, one = k.includes('taskmedia_'), out = [];
  for (const f of b.files) {
    if (f.type.startsWith('video')) { if (f.size > 60 * 1048576) { toast(L('المقطع كبير الحد 60 ميجا', 'Video too large, 60 MB at most')); continue; } const id = 'vid_' + uid(); try { await IDB.put(id, f); out.push({ type: 'video', vid: id }); } catch (e) { toast(L('المتصفح منع حفظ المقطع', 'The browser blocked saving the video')); } }
    else { try { const u = URL.createObjectURL(f), im = await loadImg(u), s = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const bl = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .78)), id = 'img_' + uid(); try { await IDB.put(id, bl); out.push({ type: 'image', vid: id }); } catch (e) { out.push({ type: 'image', data: c.toDataURL('image/jpeg', .7) }); } URL.revokeObjectURL(u); } catch (e) { toast(L('ما قدرنا نقرأ الصورة', 'Could not read that image')); } }
  }
  if (!out.length) return; p.media[k] = one ? out.slice(0, 1) : (p.media[k] || []).concat(out); save(); paint();
};

const DAYK = { wakeup: ['clock', 'wakeup'], workStart: ['sunrise', 'work_start'], breakfast: ['egg', 'breakfast'], lunch: ['plate', 'lunch'], middayRest: ['bed', 'midday_rest'], dinner: ['salad', 'dinner'], workEnd: ['sunset', 'work_end'], bedtime: ['moon', 'bedtime'] };
const PRAY = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const timeRow = (k, i, t, v) => '<li>' + pic(i) + '<b>' + esc(t) + '</b><input type="time" class="in" data-c="field" data-k="' + k + '" value="' + esc(v || '') + '" aria-label="' + esc(t) + '"></li>';
function pDay(p) {
  const s = p.schedule, o = p.offdays;
  return pHead(L('اليوم والراحة', 'The day'), 'clock') + '<ul class="times">' + Object.keys(DAYK).map(k => timeRow('schedule.' + k, DAYK[k][0], w(DAYK[k][1], S.lang), s[k])).join('') + '</ul>'
    + '<label class="sw">' + pic('mosque') + '<b>' + L('أوقات الصلاة', 'Prayer times') + '</b><input type="checkbox" data-c="field" data-r="1" data-k="schedule.prayerBreaks"' + (s.prayerBreaks ? ' checked' : '') + '><i></i></label>' + (s.prayerBreaks ? '<ul class="times">' + PRAY.map(k => timeRow('schedule.' + k, 'mosque', w(k, S.lang), s[k])).join('') + '</ul>' : '')
    + '<h3>' + w('weekly_off', S.lang) + '</h3><div class="chips">' + ['friday', 'saturday', 'sunday', 'flexible'].map(k => '<button type="button" data-a="set" data-k="offdays.weekly" data-v="' + k + '" aria-pressed="' + (o.weekly === k) + '">' + w(k, S.lang) + '</button>').join('') + '</div>'
    + '<h3>' + w('daily_rest', S.lang) + '</h3><div class="row2"><input type="time" class="in" data-c="field" data-k="offdays.restStart" value="' + esc(o.restStart || '') + '" aria-label="' + L('من', 'From') + '"><input type="time" class="in" data-c="field" data-k="offdays.restEnd" value="' + esc(o.restEnd || '') + '" aria-label="' + L('إلى', 'To') + '"></div>' + noteBox(p, 'schedule');
}
const OKP = Object.keys(PROD).filter(k => !['bleach', 'ammonia', 'strong_fragrance', 'acid'].includes(k)), BADP = ['bleach', 'ammonia', 'strong_fragrance', 'acid'];
const pTools = p => pHead(L('الأدوات', 'Tools'), 'spray') + '<h3>' + L('أجهزة يستخدمها', 'Appliances they may use') + '</h3>' + picks(p, 'appliances.allowed', Object.keys(APPL), APPL) + '<h3>' + L('منظفات يستخدمها', 'Cleaners they may use') + '</h3>' + picks(p, 'products.allowed', OKP, PROD) + noteBox(p, 'appliances');
function pRules(p) {
  return pHead(L('الممنوع والمسموح', 'Allowed or not'), 'no') + '<p class="mut">' + L('المس البطاقة وتنقلب', 'Tap a card to flip it') + '</p><div class="flips">' + Object.keys(RULES).map(k => { const y = !!p.rules[k + 'Allowed']; return '<button type="button" class="' + (y ? 'y' : 'n') + '" data-a="set" data-k="rules.' + k + 'Allowed" data-v="' + !y + '" aria-pressed="' + y + '">' + pic(RULES[k]) + '<b>' + esc(ruleName(k, S.lang)) + '</b><em>' + (y ? L('مسموح', 'Allowed') : L('ممنوع', 'Not allowed')) + '</em></button>'; }).join('') + '</div><h3>' + L('أماكن ما يدخلها', 'Places to stay out of') + '</h3>' + picks(p, 'rules.forbiddenAreas', Object.keys(FAREA), FAREA, 'r') + '<h3>' + L('منظفات ممنوعة', 'Banned cleaners') + '</h3>' + picks(p, 'products.forbidden', BADP, PROD, 'r') + noteBox(p, 'rules');
}
function pHome(p) {
  const h = p.home, pl = h.places || {}, md = (p.media || {}).home_general || [];
  return pHead(L('أماكن الأشياء', 'Where things are'), 'key') + '<ul class="times wh">' + Object.keys(KNOW.items).map(k => '<li>' + pic(KNOW.items[k][0]) + '<b>' + esc(tr(KNOW.items[k], S.lang)) + '</b><select class="in" data-c="where" data-k="' + k + '" aria-label="' + esc(tr(KNOW.items[k], S.lang)) + '"><option value="">' + L('أين؟', 'Where?') + '</option>' + Object.keys(KNOW.spots).map(s => '<option value="' + s + '"' + (pl[k] === s ? ' selected' : '') + '>' + esc(tr(KNOW.spots[s], S.lang)) + '</option>').join('') + '</select></li>').join('') + '</ul>'
    + '<h3>' + L('من في البيت؟', 'Who lives here?') + '</h3>' + picks(p, 'home.people', Object.keys(KNOW.people), KNOW.people)
    + '<h3>' + L('حجم البيت', 'Size') + '</h3><ul class="times">' + [['floors', 'house', L('الأدوار', 'Floors')], ['bedrooms', 'bed', L('غرف النوم', 'Bedrooms')], ['bathrooms', 'tub', L('الحمامات', 'Bathrooms')], ['residents', 'three', L('السكان', 'People')]].map(x => '<li>' + pic(x[1]) + '<b>' + x[2] + '</b><span class="step"><button type="button" data-a="cnt" data-k="' + x[0] + '" data-v="-1" aria-label="-">' + UIC.minus + '</button><b>' + (+h[x[0]] || 1) + '</b><button type="button" data-a="cnt" data-k="' + x[0] + '" data-v="1" aria-label="+">' + UIC.plus + '</button></span></li>').join('') + '</ul>'
    + noteBox(p, 'home') + '<div class="ups">' + md.map((m, i) => '<span>' + media(m) + '<button type="button" class="round" data-a="mediaDel" data-k="home_general" data-v="' + i + '" aria-label="' + L('حذف', 'Delete') + '">' + UIC.x + '</button></span>').join('') + '<label class="up">' + pic('cam') + '<b>' + L('صور عامة للبيت', 'Photos of the home') + '</b><input type="file" accept="image/*,video/*" multiple data-c="shot" data-k="home_general"></label></div>';
}
ACT.where = b => { const h = ed().home, o = h.places = h.places || {}; if (b.value) o[b.dataset.k] = b.value; else delete o[b.dataset.k]; save(); };
ACT.cnt = (v, b) => { const h = ed().home, k = b.dataset.k; h[k] = Math.max(1, Math.min(20, (+h[k] || 1) + +v)); save(); paint(); };
function pHosp(p) { const h = p.hospitality || {}; return pHead(L('الضيافة', 'Hospitality'), 'dallah') + Object.keys(HOSP).map(k => '<h3>' + esc(tr(HOSP[k].t, S.lang)) + '</h3><div class="chips">' + Object.keys(HOSP[k].o).map(o => '<button type="button" data-a="set" data-k="hospitality.' + k + '" data-v="' + o + '" aria-pressed="' + (h[k] === o) + '">' + esc(tr(HOSP[k].o[o], S.lang)) + '</button>').join('') + '</div>').join('') + inp('hospitality.staffCount', tr(STAFF, S.lang), h.staffCount, 'type="number" min="1" max="500" inputmode="numeric"') + noteBox(p, 'hospitality'); }
function pCall(p) { const e = p.emergency, t = 'type="tel" inputmode="tel" dir="ltr" placeholder="05X XXX XXXX"'; return pHead(L('الأرقام', 'Numbers'), 'call') + inp('emergency.headPhone', w('head', S.lang), e.headPhone, t) + inp('emergency.spousePhone', w('spouse', S.lang), e.spousePhone, t) + inp('emergency.neighborPhone', w('neighbor', S.lang), e.neighborPhone, t) + (isDriver(p) ? inp('emergency.roadside', w('d_roadside', S.lang), e.roadside, t) : '') + inp('emergency.address', L('العنوان أو رابط الموقع', 'Address or map link'), e.address, 'dir="auto"') + '<p class="mut">' + L('أرقام الإسعاف والشرطة والدفاع المدني موجودة تلقائيا', 'Ambulance, police and fire numbers are already there') + '</p>'; }
function pCar(p) { const d = p.driver, md = (p.media || {})[mk(p, 'driver_vehicle')] || []; return pHead(L('السائق والسيارة', 'Driver and car'), 'car') + inp('driver.driverName', L('اسم السائق', 'Driver name'), d.driverName) + inp('driver.vehicle', L('السيارة', 'Car'), d.vehicle, 'placeholder="' + L('تويوتا كامري بيضاء', 'White Toyota Camry') + '"') + inp('driver.plate', L('اللوحة', 'Plate'), d.plate) + '<h3>' + L('الوقود', 'Fuel') + '</h3><div class="chips">' + [['91', '91'], ['95', '95'], ['diesel', L('ديزل', 'Diesel')]].map(x => '<button type="button" data-a="set" data-k="driver.fuel" data-v="' + x[0] + '" aria-pressed="' + ((d.fuel || '95') === x[0]) + '">' + x[1] + '</button>').join('') + '</div>' + noteBox(p, 'driver') + '<div class="ups">' + md.map((m, i) => '<span>' + media(m) + '<button type="button" class="round" data-a="mediaDel" data-k="' + mk(p, 'driver_vehicle') + '" data-v="' + i + '" aria-label="' + L('حذف', 'Delete') + '">' + UIC.x + '</button></span>').join('') + '<label class="up">' + pic('cam') + '<b>' + L('صورة السيارة', 'Photo of the car') + '</b><input type="file" accept="image/*,video/*" multiple data-c="shot" data-k="' + mk(p, 'driver_vehicle') + '"></label></div>'; }
const pDrules = p => pHead(L('القواعد', 'Rules'), 'no') + '<ul class="times">' + Object.keys(DRULES).map(k => '<li><label class="sw">' + pic(DRULES[k][1]) + '<b>' + esc(tr(DRULES[k], S.lang)) + '</b><input type="checkbox" data-c="field" data-k="driverRules.' + k + '"' + (p.driverRules[k] ? ' checked' : '') + '><i></i></label></li>').join('') + '</ul>' + noteBox(p, 'driverRules');

/* ---------- المشاوير والمقاضي ---------- */
ACT.tripAdd = k => { const p = ed(), id = uid(); p.trips.push({ id, kind: k, time: { school_out: '06:45', school_in: '12:00', work_out: '07:30', work_in: '16:00' }[k] || '', from: '', to: '', days: k === 'airport' ? [] : ['sun', 'mon', 'tue', 'wed', 'thu'], passengers: '', ret: '', notes: '' }); save(); ACT.trip(id); };
ACT.trip = id => { E.id = id; openPanel('trip'); };
ACT.errandAdd = () => { const p = ed(), id = uid(); p.errands.push({ id, place: '', freq: 'weekly', day: 'sat', time: '', items: [], notes: '' }); save(); ACT.errand(id); };
ACT.errand = id => { E.id = id; openPanel('errand'); };
const itemOf = () => { const p = ed(); return (E.open === 'trip' ? p.trips : p.errands).find(x => x.id === E.id) || {}; };
ACT.item = b => { itemOf()[b.dataset.k] = b.value.trim(); save(); if (b.dataset.r) paint(); };
document.addEventListener('input', e => { const b = e.target.closest('[data-c=item]'); if (b && b.tagName !== 'SELECT' && b.type !== 'time') itemOf()[b.dataset.k] = b.value; });
ACT.itemSet = (v, b) => { itemOf()[b.dataset.k] = v; save(); paint(); };
ACT.itemDay = d => { const x = itemOf(), a = x.days || []; x.days = a.includes(d) ? a.filter(z => z !== d) : a.concat(d); save(); paint(); };
ACT.itemDel = () => { const p = ed(), k = E.open === 'trip' ? 'trips' : 'errands'; p[k].splice(p[k].findIndex(x => x.id === E.id), 1); save(); E.el.close(); };
const fi = (k, lb, v, x) => '<label class="fld"><span>' + lb + '</span><input class="in" data-c="item" data-k="' + k + '" value="' + esc(v || '') + '" ' + (x || 'dir="auto"') + '></label>';
const delBtn = () => '<button type="button" class="lnk red" data-a="itemDel">' + L('حذف', 'Delete') + '</button>';
function pTrip() {
  const x = itemOf(), k = TRIPS[x.kind] || TRIPS.custom;
  return pHead(tr(k, S.lang), k[0]) + '<div class="picks">' + Object.keys(TRIPS).map(z => '<button type="button" data-a="itemSet" data-k="kind" data-v="' + z + '" aria-pressed="' + (z === x.kind) + '">' + pic(TRIPS[z][0]) + '<b>' + esc(tr(TRIPS[z], S.lang)) + '</b></button>').join('') + '</div><div class="row2">' + fi('time', L('وقت الذهاب', 'Leaves at'), x.time, 'type="time"') + fi('ret', L('وقت الرجوع', 'Back at'), x.ret, 'type="time"') + '</div>' + fi('from', L('من', 'From'), x.from) + fi('to', L('إلى', 'To'), x.to) + fi('toMap', L('رابط الموقع في الخرائط', 'Map link'), x.toMap, 'dir="ltr" inputmode="url"') + fi('passengers', L('الركاب', 'Passengers'), x.passengers) + '<h3>' + L('الأيام', 'Days') + '</h3><div class="days">' + DAY_ORDER.map(d => '<button type="button" data-a="itemDay" data-v="' + d + '" aria-pressed="' + (x.days || []).includes(d) + '">' + dayShort(d, S.lang) + '</button>').join('') + '</div>' + fi('notes', L('ملاحظة', 'Note'), x.notes) + delBtn();
}
function pErrand() {
  const x = itemOf();
  return pHead(L('المقاضي', 'Shopping'), 'cart') + fi('place', L('المكان', 'Place'), x.place, 'dir="auto" placeholder="' + L('سوق التميمي', 'Tamimi Market') + '"') + '<div class="chips">' + ['daily', 'weekly', 'monthly'].map(f => '<button type="button" data-a="itemSet" data-k="freq" data-v="' + f + '" aria-pressed="' + (x.freq === f) + '">' + w('d_' + f, S.lang) + '</button>').join('') + '</div>' + (x.freq !== 'daily' ? '<div class="days">' + DAY_ORDER.map(d => '<button type="button" data-a="itemSet" data-k="day" data-v="' + d + '" aria-pressed="' + (x.day === d) + '">' + dayShort(d, S.lang) + '</button>').join('') + '</div>' : '') + fi('time', L('الوقت', 'Time'), x.time, 'type="time"') + '<h3>' + L('القائمة', 'The list') + '</h3><ul class="buyl">' + (x.items || []).map((t, i) => '<li dir="auto">' + esc(t) + '<button type="button" data-a="buyDel" data-v="' + i + '" aria-label="' + L('حذف', 'Delete') + '">' + UIC.x + '</button></li>').join('') + '</ul><form class="quick" data-s="buyAdd"><input id="buy" maxlength="80" placeholder="' + L('حليب', 'Milk') + '" aria-label="' + L('صنف', 'Item') + '"><button class="btn small">' + L('أضف', 'Add') + '</button></form>' + fi('placeMap', L('رابط الموقع في الخرائط', 'Map link'), x.placeMap, 'dir="ltr" inputmode="url"') + fi('notes', L('ملاحظة', 'Note'), x.notes) + delBtn();
}
ACT.buyAdd = () => { const x = itemOf(), v = $('#buy').value.trim(); if (!v) return; x.items = (x.items || []).concat(v.split(/[،,]/).map(s => s.trim()).filter(Boolean)); save(); paint(); $('#buy').focus(); };
ACT.buyDel = i => { itemOf().items.splice(i, 1); save(); paint(); };
