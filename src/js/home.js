/* =====================================================================
   الصفحة الأولى
   ===================================================================== */
const DEMO = [['kitchen', 'k1'], ['bedroom', 'r1'], ['living', 'l1'], ['bathroom', 'b5'], ['outdoor', 'o2']];
const H = { i: 0, l: 'hi', n: 3, found: [], t: 0 };
const demoStep = (i, l) => { const [r, id] = DEMO[i], t = taskOf(r, id); return { room: r, ic: t[1], txt: tr(t, l), sub: roomName(r, l) }; };
const EX = [['sunrise', 'صباح عادي', 'A normal morning', 'اغسلي الصحون ورتبي السرير، نظفي الحمام 3 مرات في الأسبوع، اسقي الزرع كل جمعة', 'wash the dishes and make the bed, clean the bathroom 3 times a week, water the plants every friday'],
  ['car', 'يوم السائق', 'Driver day', 'وصل العيال للمدرسة 6:45، وصل الوالد للدوام 7:30، رجع العيال من المدرسة 12:00', 'take the kids to school 6:45, drive dad to work 7:30, bring the kids from school 12:00'],
  ['dallah', 'قبل الضيوف', 'Before guests', 'جهزي القهوة والتمر، بخري المجلس، غيري المناشف، لا تلمسي طقم الضيافة', 'prepare coffee and dates, burn incense in the majlis, change the towels, do not touch the guest tea set']];

function logo() { return '<a class="logo" href="#home">' + pic('house') + '<b>' + L('أهلا', 'Ahlan') + '</b></a>'; }
function topbar(on) {
  return '<header class="top"><div class="wrap">' + logo() + '<nav><a href="#files"' + (on === 'files' ? ' aria-current="page"' : '') + '>' + (S.profiles.length > 1 ? L('ملفاتي', 'My files') + '<i>' + S.profiles.length + '</i>' : L('ملفي', 'My file')) + '</a><button type="button" data-a="big" aria-label="' + L('تكبير الخط', 'Larger text') + '">' + L('ع+', 'A+') + '</button><button type="button" data-a="flip" lang="' + (S.lang === 'ar' ? 'en' : 'ar') + '">' + L('English', 'العربية') + '</button><button type="button" class="btn small" data-a="new">' + L('صمم ملفك', 'Make your file') + '</button></nav></div></header>';
}
function footer() { return '<footer class="foot"><div class="wrap">' + logo() + '<p>' + L('أنت تقولها بالعربي وحنا نفهمهم', 'You say it your way. They get it in theirs') + '</p><nav>' + (cloudy() ? '<button type="button" data-a="plans">' + L('الباقات', 'Plans') + '</button>' : '') + '<button type="button" data-a="help">' + L('مساعدة', 'Help') + '</button><button type="button" data-a="privacy">' + L('الخصوصية', 'Privacy') + '</button><button type="button" data-a="terms">' + L('الشروط', 'Terms') + '</button><button type="button" data-a="credits">' + L('الحقوق', 'Credits') + '</button><a href="mailto:' + HELP.mail + '">' + L('راسلنا', 'Email us') + '</a></nav></div></footer>'; }

const faq = () => [
  ...(cloudy() ? [] : [[L('أحتاج أسجل دخول؟', 'Do I need to sign in?'), L('لا. تفتح وتبدأ وكل شي ينحفظ على جهازك', 'No. Open it and start. Everything is kept on your device')]]),
  [L('العامل يحتاج تطبيق أو حساب؟', 'Do they need an app or an account?'), L('لا. يضغط الرابط أو يصور الباركود ويفتح على طول', 'No. They tap the link or scan the code and it opens')],
  [L('وإذا غيرت المهام؟', 'What if I change the tasks?'), cloudy() ? L('يتحدث عنده نفس الملف. الرابط والباركود ما يتغيرون', 'The same file updates for them. The link and code stay the same') : L('أرسل له الملف من جديد وخلاص', 'Send the file again and that is it')],
  [L('وإذا جاء عامل ثاني بلغة ثانية؟', 'And if someone new speaks another language?'), L('نفس الملف يفتح بتسع لغات. يختار لغته ويبدأ', 'The same file opens in nine languages. They pick theirs and start')],
  [L('أحد يقدر يقرأ ملف بيتي؟', 'Can anyone read my home file?'), cloudy() ? L('الملف يتشفر على جهازك والمفتاح داخل الرابط. حتى حنا ما نقدر نفتحه', 'It is encrypted on your device and the key is inside the link. Not even we can open it') : L('ملفك على جهازك أنت. يفتحه فقط من ترسله له', 'The file is on your own device. Only people you send it to can open it')]
];
function pageHome() {
  return topbar('home') + '<main>'
    + '<section class="hero"><div class="wrap"><div class="hero-t"><h1>' + L('أنت تقولها بالعربي<br>وحنا نفهمهم', 'You say it your way<br>They get it in theirs') + '</h1><p>' + L('ما تحتاج تتعب وتشرح. صمم ملف لبيتك مرة وحدة ويوصل للعامل بلغته', 'No more explaining. Make one file for your home and they read it in their language') + '</p><div class="cta"><button type="button" class="btn big" data-a="new">' + L('صمم ملف بيتك', 'Make your home file') + '</button><button type="button" class="btn soft big" data-a="demo">' + UIC.play + L('شوفه بعين العامل', 'See what they see') + '</button></div></div>'
    + '<div class="villa"><img src="' + src('r-villa') + '" width="1300" height="1121" alt="' + L('فيلا أمامها شخصان، أحدهما يقرأ الترجمة على الجوال', 'A villa with two people, one reading the translation on a phone') + '"><p class="say me" dir="auto" id="bMe"></p><p class="say you" id="bYou"></p></div></div></section>'

    + '<section class="tool" id="tool"><div class="wrap two"><div><h2>' + L('قل اللي تبغاه<br>ويصير ملف', 'Say what you want<br>It becomes a file') + '</h2><div class="cmd"><textarea id="cmd" rows="3" maxlength="900" aria-label="' + L('اكتب المهام بكلامك', 'Write the tasks in your own words') + '"></textarea><div class="cmd-b"><button type="button" class="hear" id="cmdMic" data-mic hidden aria-label="' + L('تكلم', 'Speak') + '">' + UIC.mic + '</button><span id="cmdN"></span></div></div><div class="tries">' + EX.map((e, i) => '<button type="button" data-a="ex" data-v="' + i + '">' + pic(e[0]) + '<span>' + L(e[1], e[2]) + '</span></button>').join('') + '</div></div>'
    + '<div class="got"><ul id="got"></ul><button type="button" class="btn big wide" data-a="got" id="gotGo">' + L('حوله إلى ملف', 'Turn it into a file') + '</button></div></div></section>'

    + '<section class="see"><div class="wrap two"><div class="phone" id="fone"></div><div><h2>' + L('صورة وصوت<br>وزر واحد', 'A picture, a voice<br>and one button') + '</h2><p>' + L('حتى اللي ما يقرأ يعرف المطلوب. جرب اللغات', 'Even someone who cannot read knows what to do. Try the languages') + '</p><div class="lgs">' + WLANGS.map(k => '<button type="button" data-a="dl" data-v="' + k + '" lang="' + k + '"><b>' + LN[k] + '</b>' + (S.lang === 'ar' ? '<small>' + LNA[k] + '</small>' : '') + '</button>').join('') + '</div></div></div></section>'

    + '<section class="keep"><div class="wrap two"><div><h2>' + L('عامل يروح وعامل يجي<br>وبيتك يشرح نفسه', 'People come and go<br>Your home explains itself') + '</h2><p>' + L('الملف دائم. حط الباركود على الثلاجة والعامل يصوره ويدخل، أو أرسله واتساب. حتى بدون ما تقابله', 'The file stays. Put the QR code on the fridge and they scan it, or send it on WhatsApp. You do not even have to meet') + '</p><button type="button" class="btn big" data-a="new">' + L('جهز ملف بيتك', 'Prepare your home file') + '</button></div><div class="door"><div class="note-qr">' + demoQR() + '<b>' + L('صور وادخل', 'Scan to enter') + '</b></div>' + art('three', 'crew') + '</div></div></section>'

    + '<section class="trio"><div class="wrap"><h2>' + L('كل يوم واضح<br>له ولك', 'Every day is clear<br>For them and for you') + '</h2><div class="tri">'
    + '<article style="--t:#FFF2CC"><h3>' + L('كم مرة في الأسبوع؟', 'How many times a week?') + '</h3>' + art('bathroom', 'wk0') + '<div id="week"></div></article>'
    + '<article style="--t:#D8ECFB"><h3>' + L('تسولفون وكل واحد بلغته', 'Chat, each in your own language') + '</h3><div class="mini"><p class="a">' + esc(tr(PHRASES.f[1] || PHRASES.f[0], S.lang)) + '</p><p class="b" lang="hi" dir="ltr">' + esc(tr(PHRASES.w[2], 'hi')) + '<small dir="auto">' + esc(tr(PHRASES.w[2], S.lang)) + '</small></p></div><button type="button" class="btn" data-a="chat0">' + L('جرب المحادثة', 'Try the chat') + '</button></article>'
    + (cloudy() ? '<article style="--t:#D9F2E6"><h3>' + L('تعرف وين وصل وأنت بعيد', 'Know how it is going from anywhere') + '</h3><div class="mfol"><div class="mfol-h"><b>' + L('خلص 2 من 3', '2 of 3 done') + '</b><span class="bar"><i style="width:67%"></i></span></div><ul>' + [[0, 1], [1, 1], [2, 0]].map(x => { const s = demoStep(x[0], S.lang); return '<li class="' + (x[1] ? 'on' : '') + '">' + pic(s.ic) + '<b>' + esc(s.txt) + '</b><i class="ck">' + UIC.ok + '</i></li>'; }).join('') + '</ul></div></article>' : '')
    + '</div></div></section>'

    + '<section class="spots"><div class="wrap"><h2>' + L('كل أماكنك<br>في ملف واحد', 'All your places<br>in one file') + '</h2><div class="places">' + UNITS.map(placeCard).join('') + '</div></div></section>'

    + (cloudy() ? '<section class="price"><div class="wrap"><h2>' + L('ابدأ مجانا<br>وكبر لما تحتاج', 'Start free<br>Upgrade any time') + '</h2><div id="plans">' + plansHTML() + '</div></div></section>' : '')

    + '<section class="end"><div class="wrap two"><div><h2>' + L('أسئلة سريعة', 'Quick answers') + '</h2><div class="faq">' + faq().map(q => '<details name="faq"><summary>' + q[0] + '</summary><p>' + q[1] + '</p></details>').join('') + '</div></div><div class="end-a">' + art('villa') + '<button type="button" class="btn big" data-a="new">' + L('صمم ملف بيتك الآن', 'Make your home file now') + '</button></div></div></section>'
    + '</main>' + footer() + helpFab();
}
const placeCard = k => '<button type="button" class="place" data-a="start" data-v="' + k + '" style="--t:' + (TINT[PLACES[k].art] || '#DDEFFC') + '">' + art(PLACES[k].art) + '<b>' + L(PLACES[k].ar, PLACES[k].en) + '</b></button>';
/* رمز حقيقي: يفتح صفحة الموقع نفسها */
function qrImg(text, size, level) { const d = document.createElement('div'); new QRCode(d, { text, width: size, height: size, colorDark: '#14304F', colorLight: '#FFFFFF', correctLevel: QRCode.CorrectLevel[level || 'L'] }); return d.querySelector('canvas').toDataURL('image/png'); }
function demoQR() { try { return '<img alt="QR" src="' + qrImg(online() ? here() : 'Ahlan', 320, 'M') + '">'; } catch (e) { return ''; } }

function homeInit() {
  const ta = $('#cmd'); ta.value = L(EX[0][3], EX[0][4]); ta.oninput = homeCmd; micInput($('#cmdMic'), ta, homeCmd);
  houseInit(); homeCmd(); homeDemo(); homeWeek(); clearInterval(H.t);
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) H.t = setInterval(() => { if (S.page !== 'home') return clearInterval(H.t); if (document.hidden || H.hold || Date.now() - lastTouch < 1500 || $('.sheet')) return; const o = ['hi', 'tl', 'id', 'am', 'bn', 'ur', 'sw']; H.i = (H.i + 1) % DEMO.length; H.l = o[(o.indexOf(H.l) + 1) % o.length]; homeDemo(); }, 4200);
  $('#fone').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; H.hold = 1; const a = b.dataset.p; if (a === 'say') speak(demoStep(H.i, H.l).txt, H.l, b); else { H.i = (H.i + (a === 'ok' ? 1 : DEMO.length - 1)) % DEMO.length; homeDemo(); } };
}
function homeDemo() {
  const s = demoStep(H.i, H.l), me = demoStep(H.i, S.lang === 'ar' ? 'ar' : 'en'), y = $('#bYou'); $('#bMe').textContent = me.txt; y.textContent = H.l === S.lang ? demoStep(H.i, 'hi').txt : s.txt; y.lang = H.l; y.dir = dirOf(H.l);
  $('#fone').innerHTML = stepHTML(s, H.i, DEMO.length, DEMO.map((_, j) => j < H.i), H.l, true);
  document.querySelectorAll('.lgs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === H.l));
}
ACT.dl = l => { H.l = l; H.hold = 1; homeDemo(); speak(demoStep(H.i, l).txt, l, $('#fone .hear')); };
function homeWeek() {
  const t = taskOf('bathroom', 'b7'), d = H.n > 6 ? DAY_ORDER : FQN[H.n];
  $('#week').innerHTML = '<div class="wk1">' + pic('tub') + '<b>' + L(t[2], t[3]) + '<small>' + (H.n > 6 ? w('d_everyday', S.lang) : fqShort(d, S.lang)) + '</small></b><span class="step"><button type="button" data-a="wn" data-v="-1" aria-label="-"' + (H.n < 2 ? ' disabled' : '') + '>' + UIC.minus + '</button><button type="button" data-a="wn" data-v="1" aria-label="+"' + (H.n > 6 ? ' disabled' : '') + '>' + UIC.plus + '</button></span></div><div class="days">' + DAY_ORDER.map(x => '<i class="' + (d.includes(x) ? 'y' : '') + '">' + dayShort(x, S.lang) + '</i>').join('') + '</div>';
}
ACT.wn = v => { H.n = Math.max(1, Math.min(7, H.n + +v)); homeWeek(); };
ACT.ex = i => { $('#cmd').value = L(EX[i][3], EX[i][4]); homeCmd(); };
function homeCmd() {
  const ta = $('#cmd'), f = H.found = parseCmd(ta.value), n = f.length; ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, 260) + 'px';
  $('#cmdN').textContent = !n ? '' : S.lang === 'ar' ? (n === 1 ? 'مهمة واحدة' : n === 2 ? 'مهمتين' : n < 11 ? n + ' مهام' : n + ' مهمة') : n + (n === 1 ? ' task' : ' tasks');
  $('#got').innerHTML = n ? f.map(x => '<li style="--t:' + (TINT[x.room] || TINT.driver) + '">' + pic(cmdIcon(x)) + '<b dir="auto">' + esc(cmdLabel(x, S.lang)) + '<small>' + (x.room === 'trip' ? (x.time ? clock(x.time, S.lang) : '') : roomName(x.room, S.lang) + (x.time ? ' · ' + clock(x.time, S.lang) : '')) + '</small></b>' + (x.days ? '<em>' + (x.days.length === 1 ? L('كل ' + dayName(x.days[0], 'ar').replace(/^ال/, ''), 'Every ' + dayName(x.days[0], 'en')) : fqShort(x.days, S.lang)) + '</em>' : '') + '</li>').join('') : '<li class="none">' + L('اكتب جملة وتظهر المهام هنا', 'Type a sentence and tasks appear here') + '</li>';
  $('#gotGo').disabled = !n;
}
ACT.got = () => {
  const f = H.found, had = !!mainFile(), trip = x => x.room === 'trip', home = f.some(x => !trip(x)), drv = f.some(trip); if (!f.length) return;
  const p = oneFile(''); if (!p) return; if (!had) Object.keys(p.tasks.rooms).forEach(r => { p.tasks.rooms[r] = home && p.tasks.rooms[r] ? [] : null; });
  if (home && had) addUnit(p, 'villa'); if (drv) addUnit(p, 'driver'); f.forEach(x => cmdApply(trip(x) ? view(p, 'driver') : p, x)); E.unit = home ? 'villa' : 'driver'; save(); go('edit');
  toast(had ? L('أضفناها إلى ملفك', 'Added to your file') : home && drv ? L('ملفك جاهز وفيه البيت والسائق', 'Your file is ready with the home and the driver') : L('ملفك جاهز كمل عليه أو أرسله', 'Your file is ready. Add to it or send it'));
};
ACT.demo = () => {
  const p = make('villa'); p.name = L('ملف تجريبي', 'Sample file'); p.home.people = ['baby', 'elder'].filter(k => KNOW.people[k]); p.appliances.allowed = ['washer', 'iron', 'vacuum']; p.products.allowed = ['soap', 'glass', 'multi']; p.products.forbidden = ['bleach'];
  const it = Object.keys(KNOW.items), sp = Object.keys(KNOW.spots); p.home.places = {}; it.slice(0, 4).forEach((k, i) => { p.home.places[k] = sp[i % sp.length]; });
  p.tasks.rooms.bathroom = ['b7', 'b5', 'b4']; p.tasks.rooms.majlis = ['m1', 'm3', 'm4']; p.tasks.rooms.laundry = ['w1', 'w3', 'w4']; p.tasks.freq = { bathroomb7: FQN[3], outdooro2: ['fri'] };
  preview(p, H.l === 'ar' ? 'hi' : H.l);
};
/* المعاينة خطوة في سجل المتصفح: زر الرجوع في الجوال يخرج منها */
function preview(p, l) { closeAll(); clearInterval(H.t); S.peek = 1; history.pushState({ peek: 1 }, ''); showWorker(p, l, { guest: true }); }
ACT.unpeek = () => { if (S.peek && history.state && history.state.peek) history.back(); else route(); };
ACT.chat0 = () => { const p = cur(); openChat(p, (p && p.chatL) || 'hi', 'f'); };
ACT.big = () => { const b = !document.documentElement.classList.contains('big'); document.documentElement.classList.toggle('big', b); store.set('ahlan_big', b ? '1' : ''); };
ACT.flip = () => { S.lang = S.lang === 'ar' ? 'en' : 'ar'; keepLocal(); if (location.pathname === '/en/' && S.lang === 'ar') history.replaceState(null, '', '/' + location.hash); route(true); };
const points = (h, a) => sheet('<h2>' + h + '</h2><ul class="plain">' + a.filter(Boolean).map(x => '<li>' + x + '</li>').join('') + '</ul><button class="btn" data-close>' + L('تمام', 'Got it') + '</button>', 'small');
ACT.privacy = () => points(L('خصوصيتك', 'Your privacy'), [
  cloudy() ? L('ملفك يتشفر على جهازك قبل ما ينحفظ عندنا. المفتاح داخل رابطك فقط وما نقدر نقرأ ملفك', 'Your file is encrypted on your device before we store it. The key is only in your link, so we cannot read your file') : L('ملفاتك محفوظة على جهازك أنت وليس عندنا نسخة منها. بدون حساب ولا إعلانات ولا تتبع', 'Your files are kept on your own device and we hold no copy. No account, no ads, no tracking'),
  !cloudy() && L('إذا ضاع الجهاز أو حذفت التطبيق ضاعت الملفات. احفظ نسخة احتياطية من الخيارات', 'If the device is lost or the app is removed, the files go with it. Save a backup from Options'),
  cloudy() && L('نحفظ مع الملف المشفر وقت آخر فتح وعدد الزيارات بدون أسماء', 'With the encrypted file we keep the time it was last opened, and visit counts with no names'),
  cloudy() && L('بريدك أو جوالك في الحساب يتحول إلى رمز. ما نحفظه مقروءا إلا إذا وافقت تستقبل جديدنا. ومعه بصمة لشبكتك تحمي حسابك من التخمين', 'The email or phone on your account is turned into a code. We only store it readable if you agree to hear from us. We also keep a code of your network to guard against password guessing'),
  L('النص اللي تكتبه بنفسك يرسل إلى خدمة ترجمة خارجية حتى نترجمه. المهام الجاهزة مترجمة عندنا ولا ترسل', 'Text you type yourself is sent to an outside translation service. Ready-made tasks are already translated and never sent'),
  cloudy() ? L('رسائل المحادثة مشفرة وتنحذف بعد 30 يوما من آخر رسالة', 'Chat messages are encrypted and deleted 30 days after the last one') : L('رسائل المحادثة عن بعد مشفرة وتمر عبر خدمة ntfy.sh والمفتاح داخل ملفك فقط', 'Remote chat messages are encrypted and pass through ntfy.sh. The key is only inside your file'),
  L('من عنده الرابط أو الباركود يقدر يفتح الملف فلا تنشره للعامة', 'Anyone with the link or QR code can open the file, so do not post it in public'),
  !API && online() && '<a target="_blank" rel="noopener" href="' + siteBase() + 'privacy.html">' + L('سياسة الخصوصية كاملة', 'Full privacy policy') + '</a>',
  cloudy() && L('إذا انتهى عمل العامل أوقف الرابط القديم من صفحة الإرسال. وتقدر تحذف ملفك أو حسابك في أي وقت', 'When someone leaves, stop the old link from the Send page. You can delete a file or your account at any time')]);
ACT.terms = () => points(L('الشروط', 'Terms'), [
  L('أهلا أداة ترتب المهام وتترجمها. الاتفاق مع العامل ومعاملته مسؤوليتك', 'Ahlan organises and translates tasks. Your agreement with the worker and how you treat them is your responsibility'),
  L('ما تكتبه بنفسك يترجم آليا وقد يخطئ. راجع التعليمات المهمة مثل الأدوية والغاز بنفسك', 'What you type is machine translated and can be wrong. Check important instructions such as medicine and gas yourself'),
  L('أرقام الطوارئ للسعودية. في الخطر اتصل مباشرة ولا تعتمد على الموقع', 'Emergency numbers are for Saudi Arabia. In danger call directly and do not rely on the site'),
  cloudy() && L('الباقة سنة من يوم التفعيل ولا تتجدد تلقائيا. ملفاتك تبقى تفتح بعد انتهائها', 'A plan lasts one year from activation and does not renew by itself. Your files still open after it ends'),
  L('لا تضع في الملف صورا لأشخاص بدون إذنهم ولا كلمات سر', 'Do not add photos of people without their permission, or any passwords')]);
ACT.credits = async () => { const e = $('#s-lic'), t = e.dataset.src ? await fetch(e.dataset.src).then(r => r.text()).catch(() => '') : e.textContent; sheet('<h2>' + L('الحقوق', 'Credits') + '</h2><div class="lic" dir="ltr">' + t.split('\n\n').map(x => '<p>' + esc(x) + '</p>').join('') + '</div><button class="btn" data-close>' + L('إغلاق', 'Close') + '</button>', 'small'); };
