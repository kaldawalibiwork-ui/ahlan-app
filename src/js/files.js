/* =====================================================================
   ملفاتي: كل مكان بطاقة. والحساب والنسخ الاحتياطي
   ===================================================================== */
const taskTotal = p => views(p).reduce((z, v) => z + (isDriver(v) ? v.trips.length + v.errands.length : roomKeys(v).reduce((n, r) => n + roomCount(v, r), 0)), 0);
const artOf = p => placeOf(p).art;
const countText = (n, one, two, few, many, en) => (S.lang === 'ar' ? (n === 0 ? 'لا ' + few + ' بعد' : n === 1 ? one : n === 2 ? two : n + ' ' + (n < 11 ? few : many)) : n + ' ' + en + (n === 1 ? '' : 's'));
const tasksText = p => (isDriver(p) ? countText(p.trips.length, 'مشوار واحد', 'مشوارين', 'مشاوير', 'مشوار', 'trip') : countText(taskTotal(p), 'مهمة واحدة', 'مهمتين', 'مهام', 'مهمة', 'task'));

function pageFiles() {
  const a = S.profiles;
  return topbar('files') + '<main class="wrap page"><div class="page-h"><h1>' + (a.length > 1 ? L('ملفاتي', 'My files') : L('ملفي', 'My file')) + '</h1><div class="tools">' + (cloudy() ? '<button type="button" class="lnk" data-a="account">' + (S.user && S.user.auth ? '<bdi>' + esc(S.user.id) + '</bdi>' : L('تسجيل الدخول', 'Sign in')) + '</button>' : '<span class="mut local">' + pic('lock') + L('محفوظ على جهازك', 'Kept on this device') + '</span>') + '<button type="button" class="round" data-a="menu" aria-label="' + L('خيارات', 'Options') + '">' + UIC.dots + '</button></div></div>'
    + (a.length > 8 ? '<label class="quick find-f">' + pic('folder') + '<input id="ff" type="search" placeholder="' + L('ابحث باسم الملف', 'Search files') + '" aria-label="' + L('ابحث', 'Search') + '"></label>' : '')
    + (a.length ? '<div class="files">' + a.map(fileCard).join('') + (mainFile() ? '' : '<button type="button" class="file add" data-a="new"><span>' + UIC.plus + '</span><b>' + L('ملف يشمل كل الوحدات', 'One file for everything') + '</b></button>') + '</div>'
      : '<section class="empty"><h2>' + L('ملف واحد لكل أماكنك<br>بأيها تبدأ؟', 'One file for all your places<br>Where do you start?') + '</h2><div class="places">' + UNITS.map(placeCard).join('') + '</div></section>')
    + '</main>' + footer() + helpFab();
}
function filesInit() {
  followDraw(); if (Date.now() - (CL.fAt || 0) > 15000) { CL.fAt = Date.now(); pullAll(S.profiles.filter(p => p.cloud && p.cloud.w).slice(-15)); }
  const f = $('#ff'); if (f) f.oninput = () => { const q = trNorm(f.value); document.querySelectorAll('.file[data-id]').forEach(c => { c.hidden = !!q && !trNorm(byId(c.dataset.id).name).includes(q); }); };
}
function fileCard(p) {
  const m = meter(p), c = placeOf(p);
  return '<article class="file" data-id="' + esc(p.id) + '"><button type="button" class="file-a" data-a="open" data-v="' + esc(p.id) + '" style="--t:' + (TINT[c.art] || '#DDEFFC') + '">' + art(c.art) + '<h2 dir="auto">' + esc(p.name) + '</h2><p>' + views(p).map(v => L(placeOf(v).ar, placeOf(v).en)).join(L(' و', ', ')) + ' · ' + tasksText(p) + '</p><p class="fl" data-fl="' + esc(p.id) + '" hidden></p>' + (m.name ? '<p class="need">' + L('ناقصه ', 'Still needs ') + m.name + '</p>' : '') + '</button><div class="file-b"><button type="button" class="btn small" data-a="send" data-v="' + esc(p.id) + '">' + L('أرسله', 'Send') + '</button><button type="button" class="btn soft small" data-a="open" data-v="' + esc(p.id) + '">' + L('عدل', 'Edit') + '</button><button type="button" class="round" data-a="fileMenu" data-v="' + esc(p.id) + '" aria-label="' + L('خيارات', 'Options') + '">' + UIC.dots + '</button></div></article>';
}
/* اكتمال الملف يدل على الناقص التالي */
function meter(p) {
  const vs = views(p); if (vs.length === 1) p = vs[0]; const e = p.emergency || {}, q = isDriver(p)
    ? [[p.trips.length, 'trips', L('المشاوير', 'trips')], [p.driver.vehicle || p.driver.plate, 'car', L('السيارة', 'the car')], [e.headPhone || e.spousePhone, 'call', L('رقمك', 'your number')]]
    : [[taskTotal(p), roomKeys(p)[0] || 'rooms', L('المهام', 'tasks')], [(p.appliances.allowed || []).length || (p.products.allowed || []).length, 'tools', L('الأدوات', 'tools')], ...(isOffice(p) ? [[Object.keys(p.hospitality || {}).length, 'hosp', L('الضيافة', 'hospitality')]] : [[Object.keys(p.home.places || {}).length > 2, 'home', L('أماكن الأشياء', 'where things are')]]), [(p.rules.forbiddenAreas || []).length || (p.products.forbidden || []).length, 'rules', L('الممنوع', 'what is not allowed')], [e.headPhone || e.spousePhone, 'call', L('رقمك', 'your number')]];
  const n = q.filter(x => x[0]).length, x = q.find(z => !z[0]); return { pc: Math.round(n / q.length * 100), next: x ? x[1] : '', name: x ? x[2] : '' };
}
const byId = id => S.profiles.find(p => p.id === id);
ACT.open = id => { S.cur = id; save(); go('edit'); };
ACT.send = id => { if (id) S.cur = id; save(); go('share'); };
/* ملف واحد فقط: إذا كان موجودا نفتحه ولا ننشئ غيره */
const mainFile = () => { const a = S.profiles.filter(p => p.type === 'villa' && !(p.cloud && !p.cloud.own)); return a.find(p => p.id === S.cur) || a[0] || null; };
function oneFile(u) { let p = mainFile(); if (!p) { if (!canAdd()) return null; p = make('villa'); if (u && u !== 'villa') emptyHome(p); S.profiles.push(p); } if (u) addUnit(p, u); S.cur = E.pid = p.id; E.unit = u || unitKey(views(p)[0]); return p; }
ACT.new = () => ACT.start('');
const closeAll = () => document.querySelectorAll('.sheet').forEach(x => x.close());
ACT.start = u => { closeAll(); if (!oneFile(u)) return; save(); go('edit', true); };
const menuHTML = a => '<div class="menu">' + a.map(x => '<button type="button" data-a="' + x[0] + '"' + (x[3] ? ' data-v="' + esc(x[3]) + '"' : '') + '>' + pic(x[1]) + '<span>' + x[2] + '</span></button>').join('') + '</div>';
ACT.fileMenu = id => { const p = byId(id); sheet('<h2 dir="auto">' + esc(p.name) + '</h2>' + menuHTML([['peek', 'phone', L('شوفه بعين العامل', 'See what they see'), id], ['rename', 'pen', L('غير الاسم', 'Rename'), id], ...(cloudy() ? [['family', 'three', L('خل أهلك يعدلون معك', 'Let your family edit with you'), id]] : []), ...(online() ? [['gift', 'heart', L('أهد ترتيبك لصديق', 'Give your setup to a friend'), id]] : []), ['del', 'bin', L('احذف الملف', 'Delete'), id]]), 'small'); };
ACT.menu = () => sheet('<h2>' + L('خيارات', 'Options') + '</h2>' + menuHTML([...(canInstall() ? [['install', 'phone', L('ثبت أهلا على جوالك', 'Add Ahlan to your phone')]] : []), ...(cloudy() ? [['plans', 'sparkle', L('الباقات', 'Plans')], ['redeem', 'key', L('عندي كود تفعيل', 'I have an activation code')]] : []), ['code', 'link', L('افتح ملفا برابط أو كود', 'Open a file with a link or code')], ['backup', 'box', L('احفظ نسخة احتياطية', 'Save a backup')], ['restore', 'folder', L('استرجع نسخة', 'Restore a backup')], cloudy() ? ['account', 'lock', S.user && S.user.auth ? L('الحساب', 'Account') : L('تسجيل الدخول', 'Sign in')] : ['wipe', 'bin', L('امسح كل بياناتي من هذا الجهاز', 'Erase all my data from this device')]]), 'small');
ACT.peek = id => { closeAll(); const p = byId(id) || cur(); if (p) preview(p, S.wl); };
ACT.rename = id => { closeAll(); const p = byId(id), el = sheet('<h2>' + L('اسم الملف', 'File name') + '</h2><form data-s="renameOk" data-v="' + esc(id) + '"><input class="in" name="n" maxlength="60" value="' + esc(p.name) + '" autofocus><button class="btn wide">' + L('حفظ', 'Save') + '</button></form>', 'small'); $('input', el).focus(); };
ACT.renameOk = f => { const v = f.n.value.trim(), p = byId(f.dataset.v); if (v) { p.name = v; save(); } closeAll(); route(true); };
ACT.del = id => { closeAll(); const c0 = byId(id).cloud; ask(c0 && c0.own ? L('حذف الملف نهائيا؟ يتوقف رابطه وباركوده', 'Delete this file for good? Its link and QR code stop working') : L('حذف الملف نهائيا؟', 'Delete this file for good?'), L('احذف', 'Delete'), () => { const p = byId(id); Object.values(p.media || {}).forEach(a => a.forEach(m => { if (m.vid && !S.profiles.some(x => x !== p && JSON.stringify(x.media || {}).includes(m.vid))) IDB.del(m.vid); })); S.profiles = S.profiles.filter(x => x !== p); dropCloud(p); if (S.cur === id) S.cur = null; save(); go('files', true); }); };

/* نقل ملف بالكود */
ACT.code = () => { closeAll(); sheet('<h2>' + L('الصق الكود أو الرابط', 'Paste the code or link') + '</h2><form data-s="codeOk"><textarea class="in" name="c" rows="4" dir="ltr" autofocus></textarea><button class="btn wide">' + L('أضفه إلى ملفاتي', 'Add to my files') + '</button></form>', 'small'); };
ACT.codeOk = f => { const v = f.c.value.trim(), sh = v.match(/\/(g|own|take)\/(?:[a-z]{2}\/)?([0-9A-Za-z]{10})#([\w-]{22})(?:\.([\w-]+))?/); if (sh && cloudy()) { closeAll(); CL.gift = null; return openGift({ t: sh[1] === 'own' ? 'own' : 'take', id: sh[2], k: sh[3], w: sh[4] }); } if (!canAdd()) return; const m = v.match(/[#&][wt]=([^&\s]+)/); let p = null; try { p = unpack(m ? m[1] : v); } catch (e) { p = null; } if (!p) return toast(L('الكود غير مكتمل انسخه كاملا', 'The code is not complete. Copy all of it')); p.id = uid(); S.profiles.push(p); S.cur = p.id; save(); closeAll(); go('files', true); toast(L('أضفناه إلى ملفاتك', 'Added to your files')); };

/* مسح كل ما حفظه أهلا على الجهاز */
ACT.wipe = () => { closeAll(); ask(L('نمسح كل ملفاتك وصورك من هذا الجهاز ولا يمكن استرجاعها بدون نسخة احتياطية', 'This erases all your files and photos from this device. Without a backup they cannot be recovered'), L('امسح الكل', 'Erase all'), wipeAll); };
async function wipeAll() { S.profiles = []; S.cur = null; try { Object.keys(localStorage).filter(k => k.startsWith('ahlan_')).forEach(store.del); } catch (e) { /* التخزين محجوب */ } await IDB.run('readwrite', s => s.clear()).catch(() => 0); go('home', true); toast(L('مسحنا كل شيء', 'Everything is erased')); setTimeout(() => location.reload(), 1500); }
/* النسخة الاحتياطية */
function download(name, data, type) { const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000); }
ACT.backup = async () => { closeAll(); const all = JSON.parse(JSON.stringify(S.profiles)); for (const p of all) for (const a of Object.values(p.media || {})) for (const m of a) { const b = await getBlob(m).catch(() => null); if (b && b.size < 12e6) { m.data = await blobURL(b).catch(() => undefined); if (m.data) delete m.vid; } }
  if (await download('ahlan-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ profiles: all, exportedAt: new Date().toISOString(), app: 'ahlan', v: 2 }, null, 2), 'application/json') !== false) toast(L('حفظنا النسخة عندك', 'Backup saved')); };
ACT.restore = () => { closeAll(); const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.id = 'restoreIn'; i.hidden = true; document.body.appendChild(i); i.onchange = async () => { try { const d = JSON.parse(await i.files[0].text()); if (d.app !== 'ahlan' || !Array.isArray(d.profiles)) throw 0; const ok = d.profiles.map(x => { try { const id = x && x.id, c = x && x.cloud, p = clean(x); if (!p) return null; p.id = id && !byId(id) ? String(id) : uid(); if (c && /^[0-9A-Za-z]{10}$/.test(c.id) && /^[\w-]{22}$/.test(c.k) && /^[\w-]{20,64}$/.test(c.w || '') && !S.profiles.some(z => z.cloud && z.cloud.id === c.id)) p.cloud = { id: c.id, k: c.k, w: c.w, rev: 0, own: c.own ? 1 : 0 }; Object.values(p.media).flat().forEach(m => { delete m.mid; }); return p; } catch (e) { return null; } }).filter(Boolean); if (!ok.length) throw 0; S.profiles.push(...ok); save(); moveMedia(ok).then(n => { if (n) keepLocal(); }); go('files', true); toast(L('استرجعنا ' + ok.length + ' ملف', ok.length + ' files restored')); } catch (e) { toast(L('هذا ليس ملف نسخة من أهلا', 'This is not an Ahlan backup file')); } i.remove(); }; i.click(); };
