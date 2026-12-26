/* =====================================================================
   ملفاتي: كل مكان بطاقة. والحساب والنسخ الاحتياطي
   ===================================================================== */
const taskTotal = p => (isDriver(p) ? p.trips.length + p.errands.length : roomKeys(p).reduce((n, r) => n + roomCount(p, r), 0));
const artOf = p => placeOf(p).art;
const countText = (n, one, two, few, many, en) => (S.lang === 'ar' ? (n === 0 ? 'لا ' + few + ' بعد' : n === 1 ? one : n === 2 ? two : n + ' ' + (n < 11 ? few : many)) : n + ' ' + en + (n === 1 ? '' : 's'));
const tasksText = p => (isDriver(p) ? countText(p.trips.length, 'مشوار واحد', 'مشوارين', 'مشاوير', 'مشوار', 'trip') : countText(taskTotal(p), 'مهمة واحدة', 'مهمتين', 'مهام', 'مهمة', 'task'));

function pageFiles() {
  const a = S.profiles;
  return topbar('files') + '<main class="wrap page"><div class="page-h"><h1>' + L('ملفاتي', 'My files') + '</h1><div class="tools"><button type="button" class="lnk" data-a="account">' + (S.user ? esc(S.user.id) : L('تسجيل الدخول', 'Sign in')) + '</button><button type="button" class="round" data-a="menu" aria-label="' + L('خيارات', 'Options') + '">' + UIC.dots + '</button></div></div>'
    + (a.length ? '<div class="files">' + a.map(fileCard).join('') + '<button type="button" class="file add" data-a="new"><span>' + UIC.plus + '</span><b>' + L('ملف جديد', 'New file') + '</b></button></div>'
      : '<section class="empty"><h2>' + L('وش أول مكان تبي تصممه؟', 'Which place first?') + '</h2><div class="places">' + Object.keys(PLACES).map(placeCard).join('') + '</div></section>')
    + '</main>' + footer() + helpFab();
}
function fileCard(p) {
  const m = meter(p), c = placeOf(p);
  return '<article class="file"><button type="button" class="file-a" data-a="open" data-v="' + esc(p.id) + '" style="--t:' + (TINT[c.art] || '#DDEFFC') + '">' + art(c.art) + '<h2 dir="auto">' + esc(p.name) + '</h2><p>' + L(c.ar, c.en) + ' · ' + tasksText(p) + '</p><span class="bar"><i style="width:' + m.pc + '%"></i></span></button><div class="file-b"><button type="button" class="btn small" data-a="send" data-v="' + esc(p.id) + '">' + L('أرسله', 'Send') + '</button><button type="button" class="btn soft small" data-a="open" data-v="' + esc(p.id) + '">' + L('عدل', 'Edit') + '</button><button type="button" class="round" data-a="fileMenu" data-v="' + esc(p.id) + '" aria-label="' + L('خيارات', 'Options') + '">' + UIC.dots + '</button></div></article>';
}
/* اكتمال الملف يدل على الناقص التالي */
function meter(p) {
  const e = p.emergency || {}, q = isDriver(p)
    ? [[p.trips.length, 'trips', L('المشاوير', 'trips')], [p.driver.vehicle || p.driver.plate, 'car', L('السيارة', 'the car')], [e.headPhone || e.spousePhone, 'call', L('رقمك', 'your number')]]
    : [[taskTotal(p), roomKeys(p)[0] || 'rooms', L('المهام', 'tasks')], [(p.appliances.allowed || []).length || (p.products.allowed || []).length, 'tools', L('الأدوات', 'tools')], ...(isOffice(p) ? [[p.hospitality, 'hosp', L('الضيافة', 'hospitality')]] : [[Object.keys(p.home.places || {}).length > 2, 'home', L('أماكن الأشياء', 'where things are')]]), [(p.rules.forbiddenAreas || []).length || (p.products.forbidden || []).length, 'rules', L('الممنوع', 'what is not allowed')], [e.headPhone || e.spousePhone, 'call', L('رقمك', 'your number')]];
  const n = q.filter(x => x[0]).length, x = q.find(z => !z[0]); return { pc: Math.round(n / q.length * 100), next: x ? x[1] : '', name: x ? x[2] : '' };
}
const byId = id => S.profiles.find(p => p.id === id);
ACT.open = id => { S.cur = id; save(); go('edit'); };
ACT.send = id => { if (id) S.cur = id; save(); go('share'); };
ACT.new = () => { const el = sheet('<header class="sh-h"><h2>' + L('وش تبي تصمم؟', 'What do you want to set up?') + '</h2><button type="button" class="round" data-close aria-label="×">' + UIC.x + '</button></header><div class="places">' + Object.keys(PLACES).map(placeCard).join('') + '</div><button type="button" class="lnk" data-a="code">' + L('عندي كود ملف', 'I have a file code') + '</button>', 'wide'); return el; };
const closeAll = () => document.querySelectorAll('.sheet').forEach(x => x.close());
ACT.start = k => { closeAll(); const p = make(k), n = S.profiles.filter(x => x.name.startsWith(p.name)).length; if (n) p.name += ' ' + (n + 1); S.profiles.push(p); S.cur = p.id; save(); go('edit'); };
const menuHTML = a => '<div class="menu">' + a.map(x => '<button type="button" data-a="' + x[0] + '"' + (x[3] ? ' data-v="' + esc(x[3]) + '"' : '') + '>' + pic(x[1]) + '<span>' + x[2] + '</span></button>').join('') + '</div>';
ACT.fileMenu = id => { const p = byId(id); sheet('<h2 dir="auto">' + esc(p.name) + '</h2>' + menuHTML([['peek', 'phone', L('شوفه بعين العامل', 'See what they see'), id], ['rename', 'pen', L('غير الاسم', 'Rename'), id], ['copy', 'docs', L('انسخه لمكان ثاني', 'Copy it for another place'), id], ['del', 'bin', L('احذف الملف', 'Delete'), id]]), 'small'); };
ACT.menu = () => sheet('<h2>' + L('خيارات', 'Options') + '</h2>' + menuHTML([['code', 'key', L('افتح ملفا بالكود', 'Open a file with a code')], ['backup', 'box', L('احفظ نسخة احتياطية', 'Save a backup')], ['restore', 'folder', L('استرجع نسخة', 'Restore a backup')], ['account', 'lock', S.user ? L('الحساب', 'Account') : L('تسجيل الدخول', 'Sign in')]]), 'small');
ACT.peek = id => { closeAll(); const p = byId(id) || cur(); if (p) preview(p, S.wl); };
ACT.rename = id => { closeAll(); const p = byId(id), el = sheet('<h2>' + L('اسم الملف', 'File name') + '</h2><form data-s="renameOk" data-v="' + esc(id) + '"><input class="in" name="n" maxlength="60" value="' + esc(p.name) + '" autofocus><button class="btn wide">' + L('حفظ', 'Save') + '</button></form>', 'small'); $('input', el).focus(); };
ACT.renameOk = f => { const v = f.n.value.trim(), p = byId(f.dataset.v); if (v) { p.name = v; save(); } closeAll(); route(true); };
ACT.copy = id => { closeAll(); const p = JSON.parse(JSON.stringify(byId(id))); p.id = uid(); delete p.chat; p.name += L(' نسخة', ' copy'); S.profiles.push(p); save(); route(true); toast(L('نسخنا الملف عدل عليه براحتك', 'Copied. Edit it freely')); };
ACT.del = id => { closeAll(); ask(L('حذف الملف نهائيا؟', 'Delete this file for good?'), L('احذف', 'Delete'), () => { const p = byId(id); Object.values(p.media || {}).forEach(a => a.forEach(m => { if (m.vid && !S.profiles.some(x => x !== p && JSON.stringify(x.media || {}).includes(m.vid))) IDB.del(m.vid); })); S.profiles = S.profiles.filter(x => x !== p); if (S.cur === id) S.cur = null; save(); go('files', true); }); };

/* نقل ملف بالكود */
ACT.code = () => { closeAll(); sheet('<h2>' + L('الصق الكود أو الرابط', 'Paste the code or link') + '</h2><form data-s="codeOk"><textarea class="in" name="c" rows="4" dir="ltr" autofocus></textarea><button class="btn wide">' + L('أضفه إلى ملفاتي', 'Add to my files') + '</button></form>', 'small'); };
ACT.codeOk = f => { const v = f.c.value.trim(), m = v.match(/[#&]w=([^&\s]+)/); let p = null; try { p = unpack(m ? m[1] : v); } catch (e) { p = null; } if (!p) return toast(L('الكود غير مكتمل انسخه كاملا', 'The code is not complete. Copy all of it')); p.id = uid(); S.profiles.push(p); S.cur = p.id; save(); closeAll(); go('files', true); toast(L('أضفناه إلى ملفاتك', 'Added to your files')); };

/* النسخة الاحتياطية */
function download(name, data, type) { const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000); }
ACT.backup = () => { closeAll(); download('ahlan-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ profiles: S.profiles, exportedAt: new Date().toISOString(), app: 'ahlan', v: 2 }, null, 2), 'application/json'); toast(L('حفظنا النسخة عندك', 'Backup saved')); };
ACT.restore = () => { closeAll(); const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.id = 'restoreIn'; i.hidden = true; document.body.appendChild(i); i.onchange = async () => { try { const d = JSON.parse(await i.files[0].text()); if (d.app !== 'ahlan' || !Array.isArray(d.profiles)) throw 0; const ok = d.profiles.map(x => { try { const id = x && x.id, p = clean(x); if (p) p.id = id && !byId(id) ? String(id) : uid(); return p; } catch (e) { return null; } }).filter(Boolean); if (!ok.length) throw 0; S.profiles.push(...ok); save(); go('files', true); toast(L('استرجعنا ' + ok.length + ' ملف', ok.length + ' files restored')); } catch (e) { toast(L('هذا ليس ملف نسخة من أهلا', 'This is not an Ahlan backup file')); } i.remove(); }; i.click(); };

/* الدخول: يفصل ملفات كل شخص على هذا الجهاز */
ACT.account = () => { closeAll();
  if (S.user) return sheet('<h2 dir="ltr">' + esc(S.user.id) + '</h2><p>' + L('ملفاتك محفوظة على هذا الجهاز تحت هذا الحساب', 'Your files are kept on this device under this account') + '</p><button type="button" class="btn soft wide" data-a="logout">' + L('تسجيل الخروج', 'Sign out') + '</button>', 'small');
  sheet('<h2>' + L('تسجيل الدخول', 'Sign in') + '</h2><p>' + L('بريدك أو جوالك حتى تكون لك ملفاتك الخاصة على هذا الجهاز', 'Your email or phone keeps your files separate on this device') + '</p><form data-s="login"><input class="in" id="loginId" name="u" dir="ltr" autocomplete="username" inputmode="email" placeholder="name@mail.com / 05X XXX XXXX" autofocus><button class="btn wide">' + L('دخول', 'Sign in') + '</button></form><button type="button" class="lnk" data-close>' + L('أكمل بدون حساب', 'Continue without an account') + '</button>', 'small'); };
ACT.login = f => { const v = f.u.value.trim(), mail = v.includes('@'), d = plain(v).replace(/\D/g, ''); if (mail ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) : d.length < 8) return toast(L('اكتب بريدا أو رقم جوال صحيحا', 'Enter a valid email or phone')); const g = S.user ? [] : S.profiles; S.user = { id: v, type: mail ? 'email' : 'phone', since: Date.now() }; store.set('ahlan_user', JSON.stringify(S.user)); S.profiles = []; S.cur = null; load();
  if (g.length && !S.profiles.length) S.profiles = JSON.parse(JSON.stringify(g)); save(); closeAll(); go('files', true); toast(L('أهلا بك', 'Welcome')); };
ACT.logout = () => { save(); store.del('ahlan_user'); S.user = null; S.profiles = []; S.cur = null; load(); closeAll(); go('home', true); };
