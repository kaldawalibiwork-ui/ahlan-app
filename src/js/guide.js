/* الملف التفاعلي المرسل: يفتح شاشة العامل مباشرة */
const GUIDE = document.getElementById('s-guide');
if (GUIDE) { const g = JSON.parse(GUIDE.textContent); load(); S.profiles = []; showWorker(clean(g.p), g.l, { lock: g.u }); }
