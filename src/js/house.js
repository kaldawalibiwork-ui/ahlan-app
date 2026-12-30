/* البيت يدور: 48 صورة لدورة كاملة في ملف واحد، تنزل بعد فتح الصفحة. وإن لم تنزل بقيت الصورة الثابتة */
const SPIN = { n: 48, im: null, a: 0, job: 0 };
function spinLoad() {
  if (!CFG.spin || location.protocol === 'file:') return Promise.reject(Error('still'));
  return SPIN.job || (SPIN.job = fetch(CFG.spin).then(r => { if (!r.ok) throw Error('still'); return r.arrayBuffer(); }).then(b => {
    const size = new DataView(b), im = []; let at = 4 * SPIN.n;
    for (let i = 0; i < SPIN.n; i++) { const len = size.getUint32(i * 4, true), m = new Image(); if (!len || at + len > b.byteLength) throw Error('still'); m.src = URL.createObjectURL(new Blob([new Uint8Array(b, at, len)], { type: 'image/webp' })); im.push(m); at += len; }
    /* لا نفكها كلها معا: ذاكرة الجوال لا تتسع. المتصفح يفك ما نرسمه فقط */
    return Promise.all(im.map(m => new Promise((ok, no) => { if (m.complete && m.naturalWidth) ok(); else { m.onload = ok; m.onerror = () => no(Error('picture')); } }))).then(() => (SPIN.im = im));
  }).catch(e => { SPIN.job = 0; throw e; }));
}
function houseInit() {
  const box = $('.villa'); if (!box) return;
  SPIN.a = 0;
  const go = () => spinLoad().then(() => { if (box.isConnected) houseReady(box); }).catch(e => { box.dataset.still = e.message; }), soon = () => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 2000 }) : setTimeout(go, 400));
  document.readyState === 'complete' ? soon() : addEventListener('load', soon, { once: true });
}
function houseReady(box) {
  const n = SPIN.n, cv = document.createElement('canvas'), ctx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let shown = -1, last = 0, raf = 0, v = 0, drag = null;
  cv.width = SPIN.im[0].naturalWidth; cv.height = SPIN.im[0].naturalHeight; box.querySelector('img').after(cv);
  box.insertAdjacentHTML('beforeend', '<p class="turn">' + svg('<path d="M4 12c0-2.200 3.600-4 8-4s8 1.800 8 4-3.600 4-8 4"/><path d="M14.500 13L12 16l3 2.500"/>') + L('اسحب البيت ودوره', 'Drag to turn the house') + '</p>');
  Object.entries({ tabindex: 0, role: 'slider', 'aria-label': L('دور البيت', 'Turn the house'), 'aria-valuemin': 0, 'aria-valuemax': 359 }).forEach(x => box.setAttribute(x[0], x[1]));
  const draw = () => { const f = ((Math.round(SPIN.a) % n) + n) % n; if (f === shown) return; shown = f; ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(SPIN.im[f], 0, 0); SPIN.im[(f + (SPIN.a < last ? n - 1 : 1)) % n].decode().catch(() => 0); last = SPIN.a; box.classList.toggle('on', f !== 0); box.classList.toggle('away', f > 1 && f < n - 1); box.setAttribute('aria-valuenow', Math.round(f * 360 / n)); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; }, seen = () => { stop(); box.classList.add('ready', 'used'); };
  /* تكمل الحركة قليلا بعد رفع الإصبع */
  const glide = t0 => { let t = t0; const step = now => { const dt = Math.min(40, now - t); t = now; SPIN.a += v * dt; v *= Math.pow(.995, dt); draw(); raf = Math.abs(v) > .002 && box.isConnected ? requestAnimationFrame(step) : 0; }; raf = requestAnimationFrame(step); };
  box.onpointerdown = e => { if (e.button) return; seen(); drag = { x: e.clientX, a: SPIN.a, t: e.timeStamp }; v = 0; try { box.setPointerCapture(e.pointerId); } catch (x) { /* المتصفح ترك المؤشر */ } box.classList.add('hold'); };
  box.onpointermove = e => { if (!drag) return; const a = drag.a + (e.clientX - drag.x) / Math.min(box.clientWidth, 520) * n * .6, dt = Math.max(1, e.timeStamp - drag.t); v = v * .6 + (a - SPIN.a) / dt * .4; drag.t = e.timeStamp; SPIN.a = a; draw(); };
  box.onpointerup = box.onpointercancel = e => { if (!drag) return; const rest = e.timeStamp - drag.t > 90; drag = null; box.classList.remove('hold'); v = Math.max(-.05, Math.min(.05, v)); if (!calm && !rest) glide(performance.now()); };
  box.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d && e.key !== 'Home') return; e.preventDefault(); seen(); SPIN.a = d ? Math.round(SPIN.a) + d : 0; draw(); };
  box.querySelector('img').draggable = false; box.classList.add('ready'); draw();
  /* لفة تعريفية مرة واحدة */
  if (calm || SPIN.hello || box.getBoundingClientRect().top > innerHeight * .8) return; SPIN.hello = 1;
  let t0 = 0; const intro = now => { t0 = t0 || now; const k = Math.min(1, (now - t0) / 5200); SPIN.a = n * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)); if (k === 1) SPIN.a = 0; draw(); raf = k < 1 && box.isConnected ? requestAnimationFrame(intro) : 0; }; raf = requestAnimationFrame(intro);
}
