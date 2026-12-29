/* =====================================================================
   الرابط القصير: نرسل ما يختلف عن الملف الافتراضي فقط
   ===================================================================== */
function pkDiff(a, b) {
  const o = {}; let n = 0;
  Object.keys(a).forEach(k => {
    const x = a[k], y = b ? b[k] : undefined, ob = z => z && typeof z === 'object' && !Array.isArray(z);
    if (JSON.stringify(x) === JSON.stringify(y)) return;
    if (ob(x) && ob(y)) { const d = pkDiff(x, y); if (d) { o[k] = d; n++; } } else { o[k] = x === undefined ? null : x; n++; }
  });
  return n ? o : null;
}
function pkMerge(b, d) {
  Object.keys(d || {}).forEach(k => {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
    const x = d[k], ob = z => z && typeof z === 'object' && !Array.isArray(z);
    if (ob(x) && ob(b[k])) pkMerge(b[k], x); else b[k] = x;
  });
  return b;
}
function pack(p, l) {
  const q = JSON.parse(JSON.stringify(p)), b = blank('', p.type); [q, b].forEach(x => { ['id', 'media', 'cloud', 'track', 'nm'].forEach(k => delete x[k]); }); if (q.brand) q.brand = { n: q.brand.n, tel: q.brand.tel };
  /* الرابط الطويل يحمل لغة العامل والعربية والإنجليزية فقط */
  if (l) { const few = o => { if (o) Object.keys(o).forEach(k => { if (!['_src', 'ar', 'en', l].includes(k)) delete o[k]; }); }; [q].concat(Object.values(q.units || {})).forEach(z => { Object.values(z).forEach(x => { if (x && x.notesI18n) few(x.notesI18n); }); Object.values((z.tasks || {}).customI18n || {}).forEach(r => Object.values(r || {}).forEach(few)); }); }
  return '2.' + LZString.compressToEncodedURIComponent(JSON.stringify([p.type, pkDiff(q, b) || {}]));
}
function unpack(code) {
  code = String(code || '').trim().split('|')[0]; let o;
  if (code.slice(0, 2) === '2.') { const a = JSON.parse(LZString.decompressFromEncodedURIComponent(code.slice(2))), b = blank('', String(a[0])); delete b.id; o = pkMerge(b, a[1]); }
  else o = JSON.parse(LZString.decompressFromEncodedURIComponent(code));
  return clean(o);
}
const hashOf = () => { const h = location.hash, g = r => (h.match(r) || [])[1]; return { w: g(/[#&]w=([^&]+)/), t: g(/[#&]t=([^&]+)/), l: g(/[#&]l=([a-z]{2})/), r: g(/[#&]r=([a-z_]+)/), u: g(/[#&]u=([a-z_]+)/), c: /[#&]c=1/.test(h) }; };
/* يفتح ملف العامل من الرابط */
function openShared() {
  const h = hashOf(); if (!h.w) return false;
  let p = null; try { p = unpack(h.w); } catch (e) { p = null; }
  if (!p) return false;
  const l = LANGS.includes(h.l) ? h.l : 'ar', ok = h.r && partsOf(p, h.u).some(v => roomKeys(v).includes(h.r));
  showWorker(p, l, { lock: h.u, ...(ok ? { tab: 'house', room: h.r } : {}) });
  if (h.c && p.chat) openChat(p, l === 'ar' ? 'hi' : l, 'w');
  return true;
}
