/* =====================================================================
   يفهم الكلام العادي ويحوله إلى مهام ورحلات، على الجهاز نفسه
   ===================================================================== */
const plain = s => String(s).toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const CMD = [
  ['trip', 'school_in', /(رجع|ارجاع|يرجع|جيب|اعاده|bring|pick).*(مدرس|school)|(مدرس|school).*(رجع|عوده)/], ['trip', 'school_out', /مدرس|روضه|school/],
  ['trip', 'airport', /مطار|airport/], ['trip', 'work_in', /(رجع|يرجع|bring|pick).*(دوام|عمل|مكتب|work|office)/], ['trip', 'work_out', /(وصل|ود|توصيل|drive|take|drop).*(دوام|عمل|مكتب|شركه|work|office)/],
  ['trip', 'market', /سوق|بقال|سوبرماركت|مقاضي|market|grocer/],
  ['pool', 'p3', /(مناشف|فوط|towel).*(مسبح|pool)/], ['pool', 'p1', /مسبح|بركه السباحه|\bpool\b/],
  ['majlis', 'm3', /قهوه و?ال?تمر|(جهز|سو|اعمل|prepare|make).*(قهوه|دله|coffee)|coffee and dates/], ['majlis', 'm4', /بخر|بخور|مبخر|incense/], ['majlis', 'm5', /فناجين|فناجيل|coffee cups/], ['majlis', 'm2', /(كنس|سجاد|vacuum).*(مجلس|majlis)/], ['majlis', 'm1', /مجلس|majlis/],
  ['laundry', 'w3', /اكو[يو]|كو[يى]|يكوي|\biron\b/], ['laundry', 'w2', /(نشف|جفف|انشر).*(ملابس|غسيل|ثياب)|dry.*(clothes|laundry)/], ['laundry', 'w4', /(طوي|طي|اطو).*(ملابس|غسيل|ثياب)|fold/], ['laundry', 'w1', /(غسل|اغسل|غسيل).*(ملابس|ثياب|هدوم)|(ملابس|ثياب).*غسل|wash.*clothes|laundry/],
  ['garage', 'g1', /(غسل|اغسل|غسيل|نظف).*(سيار|موتر)|wash.*car/], ['garage', 'g2', /كراج|garage/],
  ['kitchen', 'k1', /صحون|مواعين|اطباق|dish/], ['kitchen', 'k2', /موقد|فرن|شوايه|بوتاجاز|stove|oven/], ['kitchen', 'k6', /(ارضي|كنس|مسح|floor|mop).*(مطبخ|kitchen)|(مطبخ|kitchen).*(ارضي|floor)/],
  ['outdoor', 'o2', /سق|زرع|نبات|water.*(plant|garden)|plants/], ['outdoor', 'o1', /حوش|فناء|yard/],
  ['kitchen', 'k4', /قمام|زباله|نفاي|trash|garbage/],
  ['bathroom', 'b5', /مناشف|فوط|towel/], ['bathroom', 'b4', /مرا[يه]|مرايا|mirror/], ['bathroom', 'b3', /دش|بانيو|shower|bath ?tub/], ['bathroom', 'b2', /مغسل|sink/], ['bathroom', 'b1', /مرحاض|toilet/], ['bathroom', 'b7', /حمام|bathroom/],
  ['bedroom', 'r2', /ملا[يء]|شراشف|مفارش|sheet/], ['bedroom', 'r5', /خزان|دولاب|closet|wardrobe/], ['bedroom', 'r1', /سرير|سراير|اسره|\bbeds?\b/], ['bedroom', 'r3', /(كنس|ارضي|vacuum|sweep).*(نوم|bedroom)/], ['bedroom', 'r6', /غرف.*نوم|bedroom/],
  ['kitchen', 'k3', /(طاول|سطح|counter|table).*(مطبخ|kitchen)/], ['kitchen', 'k7', /مطبخ|kitchen/],
  ['living', 'l4', /وساد|كنب|مخد|cushion|pillow|sofa/], ['living', 'l5', /تلفزيون|اجهزه|\btv\b|electronic/], ['living', 'l3', /طاول|ارفف|رفوف|غبار|table|shel[fv]|dust/], ['living', 'l2', /ممسح|مسح|امسح|mop/], ['living', 'l1', /كنس|مكنس|شفط|ارضي|vacuum|sweep|floor/], ['living', 'l6', /صاله|living/]
];
const GUESS = [['kitchen', /ثلاج|غاز|طبخ|اطبخ|كبسه|رز|قهوه|شاي|عشاء|غداء|فطور|fridge|cook|dinner|lunch|tea|coffee/], ['bathroom', /دوره المياه|صابون|شامبو|soap/], ['laundry', /ملابس|ثياب|شماغ|غتره|clothes/], ['bedroom', /اغراض العيال|غرفه|bedroom/], ['outdoor', /سطح|سياره|مدخل|شارع|حديقه|car|roof|garden/]];
const NEG = /(^|\s)(لا|ممنوع|don'?t|do not|never)\s/;
function fqParse(raw){
  const N={'مره':1,'مرتين':2,'ثلاث':3,'اربع':4,'خمس':5,'ست':6,once:1,twice:2,three:3,four:4,five:5,six:6},DW={sun:'[اأ]حد|sundays?',mon:'[اإ]ثنين|mondays?',tue:'ثلاثاء?|tuesdays?',wed:'[اأ]ربعاء?|wednesdays?',thu:'خميس|thursdays?',fri:'جمع[ةه]|fridays?',sat:'سبت|saturdays?'};
  let s=String(raw).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)),days=null;
  const r=/(?:([1-7])\s*(?:مرات|times)|(مرتين|twice|once)|(ثلاث|[أا]ربع|خمس|ست)\s*مرات|(three|four|five|six)\s*times|(مر[ةه]))\s*(?:واحد[ةه]\s*)?(?:في\s*|كل\s*|بال|ب|a\s*|per\s*|every\s*)?(?:ال)?(?:[أا]سبوع|week)(?:يا)?/i,m=s.match(r);
  if(m){const w=(m[2]||m[3]||m[4]||m[5]||'').toLowerCase().replace(/أ/g,'ا').replace(/ة/g,'ه'),n=m[1]?+m[1]:N[w];days=(FQN[n]||[]).slice();s=s.replace(m[0],' ');}
  const w=/(^|\s)([أا]سبوعي[اة]?|weekly)(?=\s|$)/i;if(!m&&w.test(s)){days=FQN[1].slice();s=s.replace(w,' ');}
  const got=[];Object.keys(DW).forEach(k=>{const q=new RegExp('(?:(?:^|\\s)و?(?:(?:كل|يوم|[أا]يام|every|on)\\s+(?:يوم\\s+)?(?:ال)?|ال)|^)(?:'+DW[k]+')(?=\\s|$)','i');if(q.test(s)){got.push(k);s=s.replace(q,' ');}});
  if(got.length)days=got;
  const ev=/(^|\s)(كل\s*يوم|يوميا?|daily|every\s*day)(?=\s|$)/i;if(ev.test(s))s=s.replace(ev,' ');
  return {days:days&&days.length?days:null,rest:s.replace(/\s+/g,' ').trim()};
}
/* المهام التي تحتمل النفي تبقى بنصها حتى لا ينقلب المعنى */
function parseCmd(text) {
  const out = [], seen = {};
  text.split(/[،,؛;.\n](?!\d)|\s+(?:ثم|وبعدين|بعدها|and then|then|and(?! dates))\s+|\s+و(?!صل|دي|دّ|جب|قت|سا|رق|لد|احد|التمر|الوالد)(?=\S{3,})/i).forEach(c => {
    const fr = fqParse(c), rawT = fr.rest.replace(/^(و?السائق|و?العامله|و?العاملة|the driver|driver)\s+/i, '').trim(), n = plain(fr.rest);
    if (rawT.length < 3) { const la = out[out.length - 1]; if (fr.days && la) la.days = (la.days || []).concat(fr.days); return; }
    const tm = n.match(/(\d{1,2})[:٫](\d{2})/) || n.match(/(?:الساعه|ساعه|at)\s*(\d{1,2})()/); let time = '';
    if (tm) { let h = +tm[1]; const m = tm[2] || '00'; if (/(مساء|عصر|pm)/.test(n) && h < 12) h += 12; if (h < 24 && +m < 60) time = ('0' + h).slice(-2) + ':' + m; }
    const r = !NEG.test(' ' + n) && CMD.find(x => x[2].test(n) && (x[0] === 'trip' || taskOf(x[0], x[1])));
    if (r) { const k = r[0] + r[1]; if (!seen[k]) { seen[k] = 1; out.push({ room: r[0], id: r[1], time, days: fr.days }); } }
    else { const g = CMD.find(x => x[0] !== 'trip' && x[2].test(n)), z = GUESS.find(x => x[1].test(n)); out.push({ room: z ? z[0] : g ? g[0] : 'living', custom: rawT.slice(0, 160), time, days: fr.days }); }
  });
  return out.slice(0, 24);
}
const cmdIcon = x => (x.room === 'trip' ? TRIPS[x.id][0] : x.custom ? hintPic(x.custom) : taskOf(x.room, x.id)[1]);
const cmdLabel = (x, l) => x.custom || (x.room === 'trip' ? tr(TRIPS[x.id], l) : tr(taskOf(x.room, x.id), l));
/* يضيف مهمة مفهومة إلى ملف، ويعيد اسم الغرفة التي ذهبت إليها */
function cmdApply(p, x, room) {
  if (x.room === 'trip') { if (!isDriver(p)) return null; p.trips.push({ id: uid(), kind: x.id, time: x.time, from: '', to: '', days: x.days || (x.id === 'airport' ? [] : ['sun', 'mon', 'tue', 'wed', 'thu']), passengers: '', ret: '', notes: '' }); return 'trips'; }
  let r = room || x.room; const T0 = tasksOf(p), known = isOffice(p) ? OFFICE_ROOMS : HOME_ROOMS; if (isDriver(p)) return null; if (!known.includes(r)) r = roomKeys(p)[0] || known[0];
  if (!T0[r]) T0[r] = [];
  if (!x.custom && taskOf(r, x.id)) { if (!T0[r].includes(x.id)) T0[r].push(x.id); if (x.days) fqSet(p, r + x.id, x.days); return r; }
  const t = (x.custom || cmdLabel(x, S.lang)) + (x.time && !/[\d٠-٩]/.test(x.custom || '') ? ' (' + x.time + ')' : ''), a = p.tasks.custom[r] = p.tasks.custom[r] || []; if (!a.includes(t)) a.push(t); if (x.days) fqSet(p, fqKey(r, 'c', t), x.days); return r;
}
function fqSet(p, k, d) { const f = p.tasks.freq = p.tasks.freq || {}; if (d && d.length && d.length < 7) f[k] = DAY_ORDER.filter(x => d.includes(x)); else delete f[k]; if (!Object.keys(f).length) delete p.tasks.freq; }

/* الإملاء: يظهر الزر فقط إذا كان المتصفح يدعمه */
function micInput(btn, field, done) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR || !btn) return; btn.hidden = false; let rec = null;
  btn.onclick = () => {
    if (rec) return rec.stop(); let base = field.value.trim(); if (EX.some(e => e[3] === base || e[4] === base)) base = '';
    rec = new SR(); rec.lang = L('ar-SA', 'en-US'); rec.interimResults = true; btn.classList.add('playing');
    rec.onresult = e => { const t = Array.from(e.results).map(x => x[0].transcript).join(' '); field.value = base ? base + L('، ', ', ') + t : t; done(); };
    rec.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') toast(L('المايك ما اشتغل اسمح به من المتصفح أو اكتب', 'The microphone did not work. Allow it in the browser or type')); };
    rec.onend = () => { rec = null; btn.classList.remove('playing'); done(); };
    try { rec.start(); } catch (x) { rec = null; btn.classList.remove('playing'); }
  };
}
