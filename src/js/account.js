/* =====================================================================
   الحساب والباقات
   ===================================================================== */
/* ---------- الحساب: كلمة المرور تفتح خزنة مشفرة فيها مفاتيح ملفاتك ---------- */
const normId = v => { v = plain(String(v)).trim().toLowerCase(); return v.includes('@') ? v : waNum(v); };
async function deriveAcct(id, pass) { const n = normId(id), k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: new TextEncoder().encode('ahlan-account:' + n) }, k, 512)); return { u: hexOf(await digest('ahlan-user:' + n)), auth: lvB(b.slice(0, 32)), ek: lvB(b.slice(32, 48)) }; }
const takePlan = r => { if (r && r.plan !== undefined) { S.user.plan = r.plan; S.user.until = r.until; S.user.pass = r.pass || (r.plan ? S.user.pass : ''); } };
const keepUser = () => store.set('ahlan_user', JSON.stringify(S.user));
const markGone = id => { const U = S.user; if (U && U.auth) { U.gone = (U.gone || []).filter(x => x !== id).concat(id).slice(-300); keepUser(); } };
const vaultOf = () => ({ v: 1, files: S.profiles.filter(p => p.cloud && p.cloud.w).map(p => ({ id: p.cloud.id, k: p.cloud.k, w: p.cloud.w, o: p.cloud.own ? 1 : 0 })), gone: ((S.user || {}).gone || []).slice(-300), brand: (S.user && S.user.brand) || null });
function vaultSoon() { if (!S.user || !S.user.auth) return; clearTimeout(CL.vt); CL.vt = setTimeout(() => vaultSync().then(c => c && redraw()), 1500); }
let vaultRun = null;
function vaultSync() { return vaultRun || (vaultRun = vaultDo().catch(() => false).finally(() => { vaultRun = null; })); }
async function vaultDo() {
  const U = S.user; if (!cloudy() || !U || !U.auth) return false; let changed = false; for (const p of S.profiles.slice()) if (!p.cloud) await syncOne(p);
  let r = await call('POST', '/a/in', { b: { u: U.u, auth: U.auth } }); if (r.e) { if (r.e === 'bad' || r.e === 'none') { delete U.auth; keepUser(); toast(L('كلمة المرور تغيرت ادخل من جديد', 'Your password changed. Sign in again')); } return false; }
  for (let i = 0; i < 3; i++) {
    if (S.user !== U) return false; takePlan(r); const t = await unseal(U.ek, r.vault), gone = new Set([...(t.gone || []), ...(U.gone || [])]); U.gone = [...gone].slice(-300);
    if (t.brand && (!U.brand || (t.brand.t || 0) > (U.brand.t || 0))) U.brand = t.brand; keepUser();
    const n0 = S.profiles.length; S.profiles = S.profiles.filter(p => { const x = p.cloud && gone.has(p.cloud.id); if (x) store.del(baseKey(p)); return !x; }); if (n0 !== S.profiles.length) changed = true;
    for (const f of t.files || []) if (!gone.has(f.id) && !S.profiles.some(p => p.cloud && p.cloud.id === f.id)) { const x = await call('GET', '/f/' + f.id, { tok: f.w }); if (x.e === 'gone') { markGone(f.id); continue; } if (x.e) continue; const p = { id: uid(), cloud: { id: f.id, k: f.k, w: f.w, rev: x.rev, own: f.o ? 1 : 0 } }; adopt(p, await unseal(f.k, x.d)); if (!p.type) continue; store.set(baseKey(p), JSON.stringify(strip(p))); S.profiles.push(p); changed = true; }
    keepLocal(); const mine = vaultOf(); if (canon(mine) === canon({ v: 1, files: t.files || [], gone: t.gone || [], brand: t.brand || null })) return changed;
    r = await call('POST', '/a/save', { b: { u: U.u, auth: U.auth, vault: await seal(U.ek, mine), rev: r.rev } }); if (r.e !== 'old') { if (!r.e) { takePlan(r); keepUser(); } return changed; }
  }
  return changed;
}

/* ---------- نافذة الحساب ---------- */
const fail = e => ({ none: L('ما لقينا حسابا بهذا البريد أو الرقم. اختر حساب جديد', 'No account with that email or phone. Choose New account'), bad: L('كلمة المرور غير صحيحة', 'Wrong password'), taken: L('عندك حساب بهذا البريد أو الرقم. اختر دخول', 'You already have an account. Choose Sign in'), wait: L('محاولات كثيرة. جرب بعد دقائق', 'Too many tries. Wait a few minutes'), net: L('ما فيه اتصال بالإنترنت', 'No internet connection'), code: L('الكود غير صحيح. انسخه كما وصلك', 'That code is not right. Copy it as you received it'), used: L('هذا الكود مستخدم من قبل', 'This code was already used'), same: L('هذا الكود مفعل على حسابك', 'This code is already active on your account') }[e] || L('صار خطأ جرب مرة ثانية', 'Something went wrong. Try again'));
const planName = k => (k ? L('بريميوم', 'Premium') : L('مجاني', 'Free'));
ACT.account = (v, b, e, next) => {
  closeAll(); CL.next = next || null; const U = S.user;
  if (!cloudy()) return;
  if (U && U.auth) {
    const k = planNow(), d = new Date(U.until || 0);
    return sheet('<h2 dir="ltr">' + esc(U.id) + '</h2><button type="button" class="planrow" data-a="plans">' + pic(k ? 'sparkle' : 'house') + '<span><b>' + planName(k) + '</b><small>' + (k ? L('حتى ', 'until ') + d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear() : L('ترقية', 'Upgrade')) + '</small></span></button>' + menuHTML([['redeem', 'key', L('عندي كود تفعيل', 'I have an activation code')], ['passNew', 'lock', L('غير كلمة المرور', 'Change password')], ['logout', 'door', L('تسجيل الخروج', 'Sign out')], ['delAcct', 'bin', L('احذف حسابي وملفاتي من الخادم', 'Delete my account and server files')]]), 'small');
  }
  signSheet(U || store.get('ahlan_had') ? 'in' : 'new', U ? U.id : '');
};
function signSheet(mode, id) {
  const el = sheet('<div id="sg"></div>', 'small'), draw = () => {
    const nw = mode === 'new', keep = $('[name=u]', el) ? $('[name=u]', el).value : id || '';
    $('#sg', el).innerHTML = '<div class="setup">' + pic('lock') + '<h2>' + (nw ? L('ملفاتك معك في كل جهاز', 'Your files on every device') : L('أهلا بعودتك', 'Welcome back')) + '</h2></div><div class="seg"><button type="button" data-m="new" aria-pressed="' + nw + '">' + L('حساب جديد', 'New account') + '</button><button type="button" data-m="in" aria-pressed="' + !nw + '">' + L('دخول', 'Sign in') + '</button></div><form data-s="signGo" data-v="' + mode + '"><input class="in" name="u" dir="ltr" autocomplete="username" inputmode="email" aria-label="' + L('البريد أو الجوال', 'Email or phone') + '" placeholder="name@mail.com / 05X XXX XXXX" value="' + esc(keep) + '"><span class="pw"><input class="in" name="p" type="password" dir="ltr" minlength="8" autocomplete="' + (nw ? 'new-password' : 'current-password') + '" aria-label="' + L('كلمة المرور', 'Password') + '" placeholder="' + (nw ? L('كلمة مرور من 8 خانات أو أكثر', 'Password, 8 characters or more') : L('كلمة المرور', 'Password')) + '"><button type="button" class="round" data-eye aria-label="' + L('أظهر كلمة المرور', 'Show password') + '">' + UIC.eye + '</button></span>'
      + (nw ? '<label class="tick"><input type="checkbox" name="ok"><span>' + L('أرسلوا لي جديد أهلا وعروضه', 'Send me Ahlan news and offers') + '</span></label>' : '') + '<p class="err" role="alert" hidden></p><button class="btn wide">' + (nw ? L('أنشئ الحساب', 'Create account') : L('دخول', 'Sign in')) + '</button></form><p class="mut">' + (nw ? L('كلمة المرور تقفل ملفاتك وما نعرفها ولا نقدر نرجعها. احفظها في مكان آمن', 'Your password locks your files. We never see it and cannot recover it, so keep it safe') : L('نسيتها؟ افتح أهلا في جهاز أنت داخل فيه وغيرها من الحساب', 'Forgot it? Open Ahlan on a device where you are signed in and change it there')) + '</p>'; };
  draw(); el.addEventListener('click', e => { const m = e.target.closest('[data-m]'); if (m) { mode = m.dataset.m; draw(); } if (e.target.closest('[data-eye]')) { const i = $('[name=p]', el); i.type = i.type === 'password' ? 'text' : 'password'; } }); const i = $('input', el); if (i) i.focus({ preventScroll: true });
}
const goodId = v => { const mail = v.includes('@'), d = plain(v).replace(/\D/g, ''); return mail ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) : d.length >= 8 && d.length <= 15; };
const formErr = (f, m) => { const e = $('.err', f); if (e) { e.textContent = m; e.hidden = !m; } else if (m) toast(m); };
async function busy(f, fn) { const b = $('.btn', f); if (b.disabled) return; b.disabled = true; b.classList.add('wip'); try { return await fn(); } finally { b.disabled = false; b.classList.remove('wip'); } }
ACT.signGo = f => busy(f, async () => {
  const id = f.u.value.trim(), ps = f.p.value, nw = f.dataset.v === 'new'; formErr(f, ''); if (!goodId(id)) return formErr(f, L('اكتب بريدا أو رقم جوال صحيحا', 'Enter a valid email or phone')); if (ps.length < 8) return formErr(f, L('كلمة المرور من 8 خانات أو أكثر', 'Use 8 characters or more'));
  const a = await deriveAcct(id, ps), box = { v: 1, files: [], gone: [], brand: null }, r = await call('POST', nw ? '/a/new' : '/a/in', { b: { u: a.u, auth: a.auth, ...(nw ? { vault: await seal(a.ek, box), ...(f.ok.checked ? { contact: id } : {}) } : {}) } }); if (r.e) return formErr(f, fail(r.e));
  const guest = S.user && S.user.auth ? [] : S.profiles, from = boxKey(); S.user = { id, type: id.includes('@') ? 'email' : 'phone', since: Date.now(), u: a.u, auth: a.auth, ek: a.ek }; takePlan(r); keepUser(); store.set('ahlan_had', '1');
  const lang = S.lang, wl = S.wl; S.profiles = []; S.cur = null; load(); S.lang = lang; S.wl = wl; const have = new Set(S.profiles.map(p => p.id)); guest.forEach(p => { if (!have.has(p.id) && !(p.cloud && S.profiles.some(x => x.cloud && x.cloud.id === p.cloud.id))) S.profiles.push(p); }); keepLocal(); if (from !== boxKey()) store.del(from);
  const nx = CL.next; CL.next = null; closeAll(); toast(nw ? L('حسابك جاهز', 'Your account is ready') : L('أهلا بك', 'Welcome back')); go('files', true); vaultSync().then(() => { if (S.page === 'files' && !$('.sheet')) route(true); pullAll(S.profiles.filter(p => p.cloud).slice(-15)); }); if (nx) nx();
});
ACT.logout = async () => {
  closeAll(); const U = S.user; keepLocal();
  if (U && U.auth) { await vaultSync(); for (const p of S.profiles) await cloudSync(p); await vaultSync(); /* لا نمسح نسخة الجهاز إلا إذا وصل كل شيء */ if (S.user === U && S.profiles.every(p => p.cloud && store.get(baseKey(p)) === JSON.stringify(strip(p)))) { S.profiles.forEach(p => { if (p.cloud) store.del(baseKey(p)); }); store.del(boxKey()); } }
  store.del('ahlan_user'); S.user = null; S.profiles = []; S.cur = null; load(); go('home', true);
};
ACT.passNew = () => { closeAll(); sheet('<h2>' + L('كلمة مرور جديدة', 'New password') + '</h2><form data-s="passGo"><input class="in" name="p" type="password" dir="ltr" minlength="8" autocomplete="new-password" aria-label="' + L('كلمة المرور', 'Password') + '" autofocus><p class="err" role="alert" hidden></p><button class="btn wide">' + L('حفظ', 'Save') + '</button></form>', 'small'); };
ACT.passGo = f => busy(f, async () => { const U = S.user, ps = f.p.value; if (ps.length < 8) return formErr(f, L('كلمة المرور من 8 خانات أو أكثر', 'Use 8 characters or more')); await vaultSync(); const a = await deriveAcct(U.id, ps), r0 = await call('POST', '/a/in', { b: { u: U.u, auth: U.auth } }); if (r0.e) return formErr(f, fail(r0.e)); const v = await unseal(U.ek, r0.vault), r = await call('POST', '/a/save', { b: { u: U.u, auth: U.auth, next: a.auth, vault: await seal(a.ek, v), rev: r0.rev } }); if (r.e) return formErr(f, fail(r.e)); U.auth = a.auth; U.ek = a.ek; keepUser(); closeAll(); toast(L('تغيرت كلمة المرور', 'Password changed')); });
ACT.delAcct = () => { closeAll(); ask(L('نحذف حسابك وملفاتك من الخادم وتوقف روابطها. وتبقى نسختك على هذا الجهاز', 'We delete your account and files from the server, and their links stop working. Your copy stays on this device'), L('احذف الكل', 'Delete all'), async () => { const U = S.user, r = await call('POST', '/a/del', { b: { u: U.u, auth: U.auth, contact: U.id } }); if (r.e) return toast(fail(r.e)); const list = S.profiles; store.del(boxKey()); store.del('ahlan_user'); S.user = null; list.forEach(p => dropCloud(p)); await dropQueue(); S.profiles = []; load(); const have = new Set(S.profiles.map(p => p.id)); S.profiles.push(...list.filter(p => !have.has(p.id))); keepLocal(); go('files', true); toast(L('حذفنا حسابك', 'Your account is deleted')); }); };

/* ---------- الباقات ---------- */
const money = n => Number(n).toLocaleString('en-US');
function plansHTML(why) {
  const c = CL.cfg || { plus: 149, free: 0 }, k = planNow(), li = a => '<ul>' + a.filter(Boolean).map(t => '<li>' + UIC.ok + '<span>' + t + '</span></li>').join('') + '</ul>', yr = '<small>' + L('ريال في السنة', 'SAR a year') + '</small>', on = L('باقتك الحالية', 'Your plan');
  const card = (id, ic, name, price, list, btn) => '<article class="plan ' + id + '">' + art(ic) + '<h3>' + name + '</h3><p class="pr"><b>' + price + '</b>' + (price === '0' ? '<small>' + L('ريال', 'SAR') + '</small>' : yr) + '</p>' + li(list) + btn + '</article>';
  return '<div class="plans">'
    + (why ? '' : card('p0', 'villa', planName(''), '0', [L('ملف واحد لكل أماكنك والسائق', 'One file for all your places and the driver'), L('9 لغات بالصور والصوت', '9 languages with pictures and voice'), L('واتساب وباركود وطباعة', 'WhatsApp, QR code and print'), cloudy() && L('تتابع المهام المنجزة', 'See which tasks are done')], '<button type="button" class="btn soft wide" data-a="new">' + L('ابدأ مجانا', 'Start free') + '</button>'))
    + card('p1', 'three', planName('plus'), money(c.plus), [L('كل مزايا المجاني', 'Everything in Free'), L('صورك ومقاطعك داخل الرابط', 'Your photos and videos inside the link'), L('بدون علامة أهلا', 'No Ahlan mark')], k === 'plus' ? '<p class="on">' + on + '</p>' : '<button type="button" class="btn wide" data-a="buy">' + L('اشترك', 'Subscribe') + '</button>') + '</div>'
    + (cloudy() ? '<p class="center"><button type="button" class="lnk" data-a="redeem">' + L('عندي كود تفعيل', 'I have an activation code') + '</button></p>' : '');
}
ACT.plans = why => { closeAll(); sheet('<header class="sh-h"><h2>' + (why === 'files' ? L('ملفك المجاني مستخدم', 'Your free file is in use') : why === 'media' ? L('الصور داخل الرابط مع بريميوم', 'Photos inside the link come with Premium') : L('الباقات', 'Plans')) + '</h2><button type="button" class="round" data-close aria-label="×">' + UIC.x + '</button></header>' + plansHTML(why), 'wide'); };
ACT.buy = () => { const c = CL.cfg || {}, t = L('أبغى باقة بريميوم من أهلا', 'I would like Ahlan Premium'); if (c.shop) window.open(c.shop, '_blank', 'noopener'); else if (HELP.wa) window.open('https://wa.me/' + HELP.wa + '?text=' + encodeURIComponent(t), '_blank', 'noopener'); else { const a = document.createElement('a'); a.href = 'mailto:' + HELP.mail + '?subject=' + encodeURIComponent(t); a.click(); toast(HELP.mail); } };
ACT.redeem = () => { if (!S.user || !S.user.auth) return ACT.account(0, 0, 0, () => ACT.redeem()); closeAll(); sheet('<div class="setup">' + pic('key', 'huge') + '<h2>' + L('كود التفعيل', 'Activation code') + '</h2></div><form data-s="redeemGo"><input class="in code" name="c" dir="ltr" maxlength="40" autocomplete="off" autocapitalize="characters" placeholder="AHLN-XXXX-XXXX-XXXX-XXXX" aria-label="' + L('الكود', 'Code') + '" autofocus><p class="err" role="alert" hidden></p><button class="btn wide">' + L('فعل', 'Activate') + '</button></form>', 'small'); };
ACT.redeemGo = f => busy(f, async () => { const r = await call('POST', '/a/code', { b: { u: S.user.u, auth: S.user.auth, code: f.c.value } }); if (r.e) return formErr(f, fail(r.e)); takePlan(r); keepUser(); closeAll(); route(true); sheet('<div class="setup">' + pic('party', 'huge') + '<h2>' + L('تفعلت باقة ' + planName(planNow()), planName(planNow()) + ' is active') + '</h2><button type="button" class="btn" data-close>' + L('تمام', 'Got it') + '</button></div>', 'small'); S.profiles.forEach(p => { if (p.cloud) cloudSync(p); }); });
