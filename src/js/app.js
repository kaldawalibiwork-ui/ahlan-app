/* =====================================================================
   التنقل والتشغيل. زر الرجوع في الجوال يعمل لأن كل صفحة لها عنوان
   ===================================================================== */
const PAGES = { home: [pageHome, homeInit], files: [pageFiles, filesInit], edit: [pageEdit, editInit], share: [pageShare, shareInit] };
function go(p, force) { if (location.hash === '#' + p) { if (force || S.page !== p) route(force); } else { S.nav = 1; location.hash = p; } }
function route(stay) {
  const g = pathOf(); if (g) { closeAll(); hush(); clearInterval(H.t); S.peek = 0; return g.t === 'g' ? openGuide(g) : openGift(g); }
  if (hashOf().t) { let p = null; try { p = unpack(hashOf().t); } catch (e) { p = null; } if (p) { closeAll(); return giftPage(p, false); } }
  if (hashOf().w) { if (openShared()) { S.page = 'worker'; return; } toast(L('الرابط غير مكتمل اطلب إرساله مرة ثانية', 'The link is not complete. Ask for it again')); }
  let k = location.hash.slice(1); if (!PAGES[k]) k = 'home'; if ((k === 'edit' || k === 'share') && !cur()) k = 'files';
  closeAll(); hush(); clearInterval(H.t); V.p = V.sync = V.pick = null; CL.pull = null; const y = stay === true && S.page === k ? scrollY : 0; S.page = k; document.body.dataset.page = k; document.documentElement.lang = S.lang; document.documentElement.dir = dirOf(S.lang);
  $('#app').innerHTML = PAGES[k][0](); if (PAGES[k][1]) PAGES[k][1](); hydrate(); window.scrollTo(0, y);
}
/* زر الرجوع والنافذة مفتوحة: يقفل النافذة ويبقيك في صفحتك */
addEventListener('hashchange', e => { const top = S.nav ? null : [...document.querySelectorAll('.sheet')].pop(); S.nav = 0; if (top) { top.close(); history.pushState(null, '', e.oldURL); return; } S.peek = 0; route(); });
 addEventListener('popstate', () => { if (S.peek) { S.peek = 0; route(); } }); load(); if (store.get('ahlan_big')) document.documentElement.classList.add('big');
/* العامل ثبت التطبيق على شاشته: نفتح له آخر دليل */
const solo = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
if (API && /[?&]app\b/.test(location.search)) { const u = store.get('ahlan_last_w'); if (u && !S.profiles.length) location.replace(u); else history.replaceState(null, '', '/' + location.hash); }
let askInstall = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); askInstall = e; });
/* الموقع بدون خادم يثبت على الشاشة أيضا ويفتح بلا إنترنت */
const pages = !API && !CFG.app && location.protocol === 'https:';
if (pages) { [['manifest', 'pwa/manifest.webmanifest'], ['apple-touch-icon', 'pwa/apple-touch-icon.png']].forEach(x => { const l = document.createElement('link'); l.rel = x[0]; l.href = x[1]; document.head.append(l); }); if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => 0)); }
const canInstall = () => (!!CFG.api || pages) && !solo() && (!!askInstall || /iphone|ipad|ipod/i.test(navigator.userAgent));
ACT.install = async () => { closeAll(); if (askInstall) { askInstall.prompt(); askInstall = null; return; } sheet('<div class="setup">' + pic('phone', 'huge') + '<h3>' + L('أضف أهلا إلى شاشتك', 'Add Ahlan to your screen') + '</h3><p>' + L('من سفاري اضغط زر المشاركة ثم إضافة إلى الشاشة الرئيسية', 'In Safari tap Share, then Add to Home Screen') + '</p>' + (pages && S.profiles.length ? '<p class="mut">' + L('للأيقونة تخزين خاص بها. احفظ نسخة احتياطية قبل، ثم استرجعها من داخلها', 'The icon keeps its own storage. Save a backup first, then restore it inside') + '</p>' : '') + '<button class="btn" data-close>' + L('تمام', 'Got it') + '</button></div>', 'small'); };
/* تنظيف علامات الإنجاز القديمة */
try { const k0 = '_' + dayId(Date.now()), k1 = '_' + dayId(Date.now() - 864e5); Object.keys(localStorage).forEach(k => { if (k.startsWith('ahlan_fx_') && !k.endsWith(k0) && !k.endsWith(k1)) store.del(k); }); } catch (e) { /* التخزين محجوب */ }
route(); moveMedia(S.profiles).then(n => { if (n) { keepLocal(); if (S.page === 'edit') hydrate(); } });
if (cloudy()) { loadCfg().then(() => { const b = $('#plans'); if (b) b.innerHTML = plansHTML(); const f = $('.fabs'); if (f) f.outerHTML = helpFab(); }); setTimeout(() => wake(1), 600); }
if (CFG.sw && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => 0));
setTimeout(() => { if (!hashOf().w && S.page !== 'worker' && lvCan()) S.profiles.filter(p => p.chat).slice(-3).forEach(p => lvWatch(p.chat, 'f')); }, 1500);
if (window.speechSynthesis) speechSynthesis.getVoices();
