/* =====================================================================
   المساعدة: إجابات فورية بلا إنترنت، ثم إنسان عبر البريد أو واتساب
   ===================================================================== */
const HELP = {
  wa: '', /* رقم واتساب الدعم بصيغة دولية مثل 9665XXXXXXXX. الزر يظهر بعد كتابته */
  mail: 'k.aldawalibi.work@gmail.com',
  qa: [
    [/ما هو|ماهو|وش هو|ايش هو|تعريف|what|about/, 'وش هو أهلا؟', 'What is Ahlan?', 'تصمم ملفا لبيتك مرة وحدة، والعامل يفتحه بلغته ويشوف مهامه بالصور والصوت. يبقى معك لأي عامل يجي بعده', 'You make one file for your home. The worker opens it in their language with pictures and voice. It stays ready for anyone who comes next'],
    [/انش|اصمم|ابدا|ملف جديد|اسوي|اعمل|create|start|new/, 'كيف أبدأ؟', 'How do I start?', 'اكتب المهام بكلامك في الصفحة الأولى أو اضغط صمم ملفك واختر المكان. الغرف جاهزة بمهامها وأنت تعدل', 'Type the tasks in your own words on the first page, or tap Make your file and pick a place. Rooms come ready and you adjust'],
    [/شارك|ارسل|باركود|qr|رابط|share|send|link/, 'كيف أرسله؟', 'How do I send it?', 'من صفحة الملف اضغط أرسله. تختار لغته ثم واتساب، أو تطبع الباركود وتعلقه على الثلاجة', 'Open the file and tap Send. Pick their language, then WhatsApp, or print the QR code for the fridge'],
    [/لغ|ترجم|language|translat/, 'وش اللغات؟', 'Which languages?', 'العربية والإنجليزية والهندية والأمهرية والفلبينية والإندونيسية. واللي تكتبه بنفسك نترجمه تلقائيا', 'Arabic, English, Hindi, Amharic, Filipino and Indonesian. What you type yourself is translated automatically'],
    [/كم مره|تكرار|اسبوع|مرات|often|week|repeat/, 'مهمة مو كل يوم؟', 'A task that is not daily?', 'افتح الغرفة واضغط كل يوم تحت المهمة وحدد عدد المرات أو الأيام. وتقدر تكتب نظف الحمام 3 مرات في الأسبوع', 'Open the room and tap Every day under the task, then set the number of times or days. You can also type clean the bathroom 3 times a week'],
    [/محادث|دردش|اتكلم|chat|talk/, 'كيف المحادثة الحية؟', 'How does the live chat work?', 'من صفحة الإرسال افتح محادثة معه وأرسل له الدعوة. تكتب بالعربي ويقرأ بلغته ويرد عليك', 'On the Send page open a chat and send the invitation. You write in your language, they read in theirs and reply'],
    [/انترنت|نت|offline|internet/, 'يشتغل بدون إنترنت؟', 'Does it work offline?', 'الملف التفاعلي يشتغل كامل بدون إنترنت. الإنترنت مطلوب لترجمة نص جديد وللمحادثة عن بعد', 'The interactive file works fully offline. You need internet to translate new text and for remote chat'],
    [/صور|فيديو|مقطع|photo|video/, 'أضيف صور بيتي؟', 'Can I add my own photos?', 'نعم. تحت كل مهمة زر صورة. وعند وجود صور يوصل العامل ملف واحد فيه كل شي', 'Yes. There is a photo button under each task. With photos, the worker gets one file with everything'],
    [/سائق|سياق|driver/, 'عندي سائق', 'I have a driver', 'اختر سائق وأضف المشاوير بأوقاتها ومواقعها وقائمة المقاضي', 'Pick Driver, then add trips with times and places, and the shopping list'],
    [/صوت|يقرا|voice|sound/, 'الصوت ما يطلع', 'No sound', 'الصوت يعتمد على الأصوات المثبتة في الجوال. من إعدادات الجوال أضف صوت اللغة المطلوبة', 'Voice depends on the voices installed on the phone. Add the language voice in the phone settings'],
    [/سعر|كم|مجان|اشتراك|price|free|cost/, 'بكم؟', 'How much?', 'التصميم والمشاركة مجانا الآن', 'Making and sharing files is free for now'],
    [/خصوص|امان|بيانات|privacy|safe/, 'ملفاتي آمنة؟', 'Are my files safe?', 'ملفاتك على جهازك فقط. ومن عنده الرابط أو الباركود يقدر يفتح الملف فلا تنشره', 'Your files stay on your device. Anyone with the link or QR code can open the file, so keep it private'],
    [/ما يفتح|لا يفتح|ما يشتغل|مشكل|خطا|error|open|problem/, 'ما يفتح عنده', 'It does not open for them', 'خله يفتحه في كروم أو سفاري وليس داخل تطبيق ثاني. وإذا استمرت أرسل له الملف التفاعلي', 'Ask them to open it in Chrome or Safari, not inside another app. If it still fails, send the interactive file']
  ]
};
const helpFab = () => '<div class="fabs">' + (HELP.wa ? '<a class="fab wa" target="_blank" rel="noopener" href="https://wa.me/' + HELP.wa + '" aria-label="WhatsApp">' + UIC.wa + '</a>' : '') + '<button type="button" class="fab" data-a="help" aria-label="' + L('مساعدة', 'Help') + '">' + UIC.help + '</button></div>';
ACT.help = () => {
  const el = sheet('<header class="sh-h">' + pic('house') + '<h2>' + L('كيف نساعدك؟', 'How can we help?') + '</h2><button type="button" class="round" data-close aria-label="×">' + UIC.x + '</button></header><div class="log" id="hl"></div><div class="quick" id="hq2">' + HELP.qa.map((q, i) => '<button type="button" data-h="' + i + '"><span>' + L(q[1], q[2]) + '</span></button>').join('') + '</div><form class="say"><input maxlength="200" placeholder="' + L('اكتب سؤالك', 'Type your question') + '" aria-label="' + L('سؤالك', 'Your question') + '"><button class="btn" aria-label="OK">' + UIC.send + '</button></form><p class="mut mail">' + L('أو راسلنا', 'Or email us') + ' <a href="mailto:' + HELP.mail + '?subject=' + encodeURIComponent(L('سؤال عن أهلا', 'A question about Ahlan')) + '" dir="ltr">' + HELP.mail + '</a></p>', 'chat'), log = $('#hl', el);
  const put = (t, me) => { const d = document.createElement('div'); d.className = 'msg ' + (me ? 'a' : 'b'); d.innerHTML = '<div><b dir="auto">' + esc(t) + '</b></div>'; log.appendChild(d); log.scrollTop = log.scrollHeight; };
  put(L('اختر سؤالا أو اكتبه', 'Pick a question or type it'));
  el.addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (b) { const q = HELP.qa[b.dataset.h]; put(L(q[1], q[2]), 1); put(L(q[3], q[4])); } });
  $('form', el).onsubmit = e => { e.preventDefault(); const i = $('form input', el), v = i.value.trim(); if (!v) return; i.value = ''; put(v, 1); const q = HELP.qa.find(x => x[0].test(plain(v))); put(q ? L(q[3], q[4]) : L('ما عندي جواب مؤكد لهذا. راسلنا على البريد ونرد عليك', 'I do not have a sure answer for that. Email us and we will reply')); };
};
