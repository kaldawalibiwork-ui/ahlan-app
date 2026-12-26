/* =====================================================================
   التنقل والتشغيل. زر الرجوع في الجوال يعمل لأن كل صفحة لها عنوان
   ===================================================================== */
const PAGES = { home: [pageHome, homeInit], files: [pageFiles], edit: [pageEdit, editInit], share: [pageShare, shareInit] };
function go(p, force) { if (location.hash === '#' + p) { if (force || S.page !== p) route(force); } else location.hash = p; }
function route(stay) {
  if (hashOf().w) { if (openShared()) { S.page = 'worker'; return; } toast(L('الرابط غير مكتمل اطلب إرساله مرة ثانية', 'The link is not complete. Ask for it again')); }
  let k = location.hash.slice(1); if (!PAGES[k]) k = 'home'; if ((k === 'edit' || k === 'share') && !cur()) k = 'files';
  closeAll(); hush(); clearInterval(H.t); V.p = null; const y = stay === true && S.page === k ? scrollY : 0; S.page = k; document.body.dataset.page = k; document.documentElement.lang = S.lang; document.documentElement.dir = dirOf(S.lang);
  $('#app').innerHTML = PAGES[k][0](); if (PAGES[k][1]) PAGES[k][1](); hydrate(); window.scrollTo(0, y);
}
addEventListener('hashchange', () => { S.peek = 0; route(); }); addEventListener('popstate', () => { if (S.peek) { S.peek = 0; route(); } }); load(); if (store.get('ahlan_big')) document.documentElement.classList.add('big');
route(); setTimeout(() => { if (!hashOf().w && lvCan()) S.profiles.filter(p => p.chat).slice(-3).forEach(p => lvWatch(p.chat, 'f')); }, 1500);
if (window.speechSynthesis) speechSynthesis.getVoices();
