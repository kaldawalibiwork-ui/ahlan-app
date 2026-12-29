/* =====================================================================
   خادم أهلا
   يحفظ ملفات البيوت مشفرة. مفتاح الفتح في الرابط بعد علامة # ولا يصل إلى هنا أبدا
   ===================================================================== */
import { DurableObject } from 'cloudflare:workers';

/* الخادم لموقعنا فقط. لفتحه لموقع آخر ضع عنوانه في CORS_ORIGINS */
const CORS = { vary: 'origin', 'access-control-allow-headers': 'authorization,content-type,x-pass', 'access-control-allow-methods': 'GET,PUT,POST,DELETE,OPTIONS', 'access-control-max-age': '86400' };
const SAFE = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'", 'strict-transport-security': 'max-age=31536000' };
const allowed = (env, url, o) => !o || o === url.origin || String(env.CORS_ORIGINS || '').split(',').map(x => x.trim()).includes(o);
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const AB = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const rnd = (n, set) => { let o = ''; while (o.length < n) for (const x of crypto.getRandomValues(new Uint8Array(n * 2))) if (x < 256 - (256 % set.length) && o.length < n) o += set[x % set.length]; return o; };
const day = () => new Date(Date.now() + 108e5).toISOString().slice(0, 10); /* توقيت الرياض */
const isTok = t => typeof t === 'string' && /^[\w-]{20,64}$/.test(t), isBlob = (t, max) => typeof t === 'string' && t.length > 0 && t.length <= max && /^[\w-]+$/.test(t);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
/* المشترك في IPv6 يملك شبكة /64 كاملة، فنعدها عنوانا واحدا وإلا تجاوز كل حد بتغيير آخر العنوان */
const net = ip => { if (!ip.includes(':') || /^::ffff:\d+\./i.test(ip)) return ip; const [a, b] = ip.split('::'), x = a ? a.split(':') : [], y = b ? b.split(':') : []; return (b === undefined ? x : [...x, ...Array(Math.max(0, 8 - x.length - y.length)).fill('0'), ...y]).slice(0, 4).map(z => z.replace(/^0+(?=.)/, '').toLowerCase()).join(':'); };
const MAX_FILE = 400000, MAX_PART = 1000000, MAX_MEDIA = 40000000;

/* ---------- ملف بيت واحد. كل ملف كائن مستقل فلا يزدحم الخادم مهما زاد العدد ---------- */
export class HomeFile extends DurableObject {
  /* البصمة قبل القراءة: لا ينتظر شيء بين القراءة والكتابة فلا يدخل طلب آخر بينهما */
  async who(t) { const h = await sha(t || ''), f = await this.ctx.storage.get('f'); if (!f) return { e: 'gone' }; return h === f.wh ? { f, w: true } : h === f.rh ? { f, w: false } : { e: 'no' }; }
  async create(d, wh, rh) { if (await this.ctx.storage.get('f')) return false; await this.ctx.storage.put('f', { d, wh, rh, rev: 1, at: Date.now(), m: {} }); return true; }
  async read(t, rev) { const a = await this.who(t); if (a.e) return a; return a.f.rev === rev ? { rev, same: 1 } : { rev: a.f.rev, d: a.f.d, at: a.f.at }; }
  async write(t, d, rev, keep) {
    const a = await this.who(t); if (a.e) return a; if (!a.w) return { e: 'no' }; if (a.f.rev !== rev) return { e: 'old', rev: a.f.rev, d: a.f.d };
    a.f.d = d; a.f.rev++; a.f.at = Date.now();
    if (Array.isArray(keep)) { for (const k of Object.keys(a.f.m)) if (!keep.includes(k.split(':')[0])) { await this.ctx.storage.delete('m:' + k); delete a.f.m[k]; } }
    await this.ctx.storage.put('f', a.f); return { rev: a.f.rev };
  }
  async remove(t) { const a = await this.who(t); if (a.e) return a; if (!a.w) return { e: 'no' }; await this.ctx.storage.deleteAll(); return { ok: 1 }; }
  async mput(t, id, n, b) { const a = await this.who(t); if (a.e) return a; if (!a.w) return { e: 'no' }; a.f.m[id + ':' + n] = b.byteLength; if (Object.values(a.f.m).reduce((x, y) => x + y, 0) > MAX_MEDIA) return { e: 'big' }; await this.ctx.storage.put('m:' + id + ':' + n, b); await this.ctx.storage.put('f', a.f); return { ok: 1 }; }
  async mget(t, id, n) { const a = await this.who(t); if (a.e) return a; const b = await this.ctx.storage.get('m:' + id + ':' + n); return b ? { b } : { e: 'gone' }; }
  /* تقرير الجهاز: متى فتح وما الذي أنجزه. المحتوى مشفر أيضا */
  async report(t, who, d) {
    const a = await this.who(t); if (a.e) return a; const k = 'r:' + who, o = await this.ctx.storage.get(k), now = Date.now();
    if (!o) { const l = [...(await this.ctx.storage.list({ prefix: 'r:' }))]; if (l.length >= 30) await this.ctx.storage.delete(l.sort((x, y) => x[1].at - y[1].at)[0][0]); }
    const fresh = !o || now - o.at > 36e5; await this.ctx.storage.put(k, { d, first: o ? o.first : now, at: now }); return { ok: 1, fresh };
  }
  async reports(t) { const a = await this.who(t); if (a.e) return a; if (!a.w) return { e: 'no' }; return { list: [...(await this.ctx.storage.list({ prefix: 'r:' }))].map(([k, v]) => ({ who: k.slice(2), ...v })).sort((x, y) => y.at - x.at) }; }
}

/* ---------- الحساب: خزنة مشفرة فيها مفاتيح الملفات ---------- */
export class Account extends DurableObject {
  /* الحظر لكل شبكة على حدة، حتى لا يقدر أحد يقفل حساب غيره بمحاولات خاطئة.
     ومن ليس له حساب يعد بالطريقة نفسها ويأخذ الرد نفسه، فلا يعرف الغريب من عنده حساب */
  async check(auth, ip) {
    const h = await sha(auth), real = await this.ctx.storage.get('a'), at = real ? 'a' : 'g', r = real || (await this.ctx.storage.get('g')) || {}, now = Date.now(), f = r.f || {}, x = f[ip] || { n: 0, t: 0 }, all = f['*'] || { n: 0, t: 0 }; if (now - all.t > 36e5) all.n = 0;
    const lock = x.n >= 8 ? x.t + Math.min(60, 2 ** (x.n - 8)) * 60000 : 0; if (lock > now) return { e: 'wait', s: Math.ceil((lock - now) / 1000) }; const mine = (r.k || []).includes(ip); if (all.n >= 300 && !mine) return { e: 'wait', s: 3600 };
    if (real && h === r.ah) { if (f[ip] || !mine) { delete f[ip]; r.f = f; if (!mine) r.k = [ip, ...(r.k || [])].slice(0, 12); await this.ctx.storage.put('a', r); } return { r }; }
    f[ip] = { n: x.n + 1, t: now }; f['*'] = { n: all.n + 1, t: all.n ? all.t : now }; const k = Object.keys(f); if (k.length > 60) k.filter(z => z !== '*').sort((a, b) => f[a].t - f[b].t).slice(0, 20).forEach(z => delete f[z]); r.f = f; await this.ctx.storage.put(at, r); if (!real) await this.ctx.storage.setAlarm(now + 36e5); return { e: 'bad' };
  }
  out(r) { const on = r.plus > Date.now(); return { vault: r.vault, rev: r.rev, plan: on ? 'plus' : '', until: on ? r.plus : 0 }; }
  async alarm() { if (!(await this.ctx.storage.get('a'))) await this.ctx.storage.deleteAll(); }
  async create(auth, vault) { const ah = await sha(auth); if (await this.ctx.storage.get('a')) return { e: 'taken' }; await this.ctx.storage.delete('g'); const r = { ah, vault, rev: 1, at: Date.now(), plus: 0, f: {} }; await this.ctx.storage.put('a', r); return this.out(r); }
  async enter(auth, ip) { const c = await this.check(auth, ip); return c.e ? c : this.out(c.r); }
  async save(auth, ip, vault, rev, next) { const nh = next && await sha(next), c = await this.check(auth, ip); if (c.e) return c; if (c.r.rev !== rev) return { e: 'old', ...this.out(c.r) }; c.r.vault = vault; c.r.rev++; if (nh) c.r.ah = nh; await this.ctx.storage.put('a', c.r); return this.out(c.r); }
  async grant(auth, ip, plan, months) { const c = await this.check(auth, ip); if (c.e) return c; const r = c.r, d = new Date(Math.max(Date.now(), r[plan] || 0)); d.setUTCMonth(d.getUTCMonth() + months); r[plan] = d.getTime(); await this.ctx.storage.put('a', r); return this.out(r); }
  async remove(auth, ip) { const c = await this.check(auth, ip); if (c.e) return c; await this.ctx.storage.deleteAll(); return { ok: 1 }; }
}

/* ---------- المحادثة: رسائل مشفرة تصل فورا وتحذف بعد 30 يوما بلا كلام ---------- */
export class Chat extends DurableObject {
  constructor(c, e) { super(c, e); c.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'p')); }
  async fetch(req) {
    const since = +new URL(req.url).searchParams.get('s') || 0, { 0: c, 1: s } = new WebSocketPair(); if (this.ctx.getWebSockets().length >= 20) return json({ e: 'full' }, 429);
    this.ctx.acceptWebSocket(s); for (const m of (await this.ctx.storage.get('log')) || []) if (m.i > since) s.send(JSON.stringify(m)); return new Response(null, { status: 101, webSocket: c });
  }
  async webSocketMessage(ws, m) {
    if (!isBlob(m, 8000)) return ws.close(1008, 'bad');
    const a = ws.deserializeAttachment() || { t: 0, n: 0 }, now = Date.now(); if (now - a.t > 10000) { a.t = now; a.n = 0; } if (++a.n > 20) return ws.close(1008, 'fast'); ws.serializeAttachment(a);
    const log = (await this.ctx.storage.get('log')) || [], x = { i: (log.length ? log[log.length - 1].i : 0) + 1, m }; log.push(x); while (log.length > 100 || (log.length > 1 && JSON.stringify(log).length > 1500000)) log.shift();
    await this.ctx.storage.put('log', log); await this.ctx.storage.setAlarm(now + 30 * 864e5); for (const w of this.ctx.getWebSockets()) try { w.send(JSON.stringify(x)); } catch (e) { /* خرج */ }
  }
  webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) { /* مغلق */ } }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

/* ---------- العدادات والأكواد وقائمة التواصل ---------- */
export class Meta extends DurableObject {
  async hit(k) { const d = 'd:' + day(), a = (await this.ctx.storage.get(d)) || {}, t = (await this.ctx.storage.get('t')) || {}; a[k] = (a[k] || 0) + 1; t[k] = (t[k] || 0) + 1; await this.ctx.storage.put({ [d]: a, t }); }
  async sum() { return { t: (await this.ctx.storage.get('t')) || {}, d: Object.fromEntries([...(await this.ctx.storage.list({ prefix: 'd:', reverse: true, limit: 30 }))].map(([k, v]) => [k.slice(2), v])) }; }
  /* حد يومي: يأخذ n من الرصيد، ويمسح نفسه بعد يوم */
  async take(n, max) { const d = day(), q = await this.ctx.storage.get('q'), u = q && q.d === d ? q.u : 0; if (u + n > max) return false; await this.ctx.storage.put('q', { d, u: u + n }); if (!u) await this.ctx.storage.setAlarm(Date.now() + 864e5); return true; }
  async alarm() { await this.ctx.storage.delete('q'); }
  async claim(by) { const u = await this.ctx.storage.get('u'); if (u) return u.by === by ? 'same' : 'used'; await this.ctx.storage.put('u', { by, at: Date.now() }); return 'ok'; }
  async release() { await this.ctx.storage.deleteAll(); }
  async contact(c) { await this.ctx.storage.put('c:' + await sha(c), { c, at: Date.now() }); }
  async forget(c) { await this.ctx.storage.delete('c:' + await sha(c)); }
  async contacts(after) { const l = [...(await this.ctx.storage.list({ prefix: 'c:', limit: 1000, ...(after ? { startAfter: 'c:' + after } : {}) }))]; return { list: l.map(x => x[1]), next: l.length === 1000 ? l[999][0].slice(2) : '' }; }
}

const by = (ns, name) => ns.get(ns.idFromName(name));
const count = (env, ctx, k) => ctx.waitUntil(by(env.META, 'n' + (Math.random() * 8 | 0)).hit(k).catch(() => 0));
const bad = r => json({ e: r.e, ...(r.s ? { s: r.s } : {}), ...(r.d ? { d: r.d, rev: r.rev } : {}), ...(r.vault ? { vault: r.vault, rev: r.rev, plan: r.plan, until: r.until, pass: r.pass } : {}) }, { gone: 404, none: 404, no: 403, bad: 401, wait: 429, old: 409, taken: 409, big: 413 }[r.e] || 400);
const reply = r => (r.e ? bad(r) : json(r));
/* نقف عند الحد أثناء القراءة، فلا يملأ أحد الذاكرة بطلب لا يذكر حجمه */
async function bytes(req, max) {
  if (+(req.headers.get('content-length') || 0) > max || !req.body) return null; const rd = req.body.getReader(), l = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.byteLength; if (n > max) { rd.cancel().catch(() => 0); return null; } l.push(value); }
  const o = new Uint8Array(n); let i = 0; for (const x of l) { o.set(x, i); i += x.byteLength; } return o.buffer;
}
const body = async (req, max) => { try { const b = await bytes(req, max), o = b && JSON.parse(new TextDecoder().decode(b)); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } };
const secret = env => env.CODE_SECRET || env.ADMIN_KEY || '';

/* كود التفعيل: رقم عشوائي وتوقيع، فلا يمكن تخمينه، ويعمل مرة واحدة */
const KINDS = { P: ['plus', 12], M: ['plus', 1] };
async function sign(env, s) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode('ahlan-code:' + secret(env)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), b = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(s))); return [...b.slice(0, 9)].map(x => AB[x & 31]).join(''); }
async function makeCode(env, kind) { const s = rnd(6, AB) + kind, c = s + await sign(env, s); return 'AHLN-' + c.match(/.{4}/g).join('-'); }
async function readCode(env, t) { const c = String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^AHLN(?=.{16}$)/, '').replace(/O/g, '0').replace(/[IL]/g, '1'); if (c.length !== 16 || !secret(env)) return null; const s = c.slice(0, 7); return own(KINDS, s[6]) && c.slice(7) === await sign(env, s) ? { id: s, plan: KINDS[s[6]][0], months: KINDS[s[6]][1] } : null; }

/* تصريح المشترك: موقع من الخادم ومدته يومان، يثبت الباقة عند رفع الصور بدون ربط الملف بالحساب */
async function hmac(env, s) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode('ahlan-pass:' + secret(env)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(s))).slice(0, 40); }
async function withPass(env, r) { if (r.e || !r.plan || !secret(env)) return r; const x = String(Math.min(r.until, Date.now() + 1728e5)); return { ...r, pass: x + '.' + await hmac(env, x) }; }
async function passOk(env, t) { const [x, s] = String(t || '').split('.'); return /^\d{13}$/.test(x) && +x > Date.now() && await sha(s || '') === await sha(await hmac(env, x)); }

async function api(req, env, ctx, p, url) {
  const m = req.method, ip = net(req.headers.get('cf-connecting-ip') || '0'), tok = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const over = async (rl, k) => env[rl] && !(await env[rl].limit({ key: k })).success;
  /* حد يومي لكل شبكة، والرقم واسع لأن شركات الجوال تجمع مشتركين كثيرا خلف عنوان واحد */
  const spent = async (k, n, max) => !(await by(env.META, 'q:' + (await sha('ahlan-net:' + k)).slice(0, 24)).take(n, max));
  if (p[0] === 'config') return json({ free: +(env.FREE_FILES || 0), shop: env.SHOP_URL || '', wa: env.SUPPORT_WA || '', plus: +(env.PRICE_PLUS || 149), codes: !!secret(env), tr: !!env.TRANSLATE_KEY }, 200, { 'cache-control': 'public, max-age=300' });

  if (await over('RLG', ip)) return json({ e: 'wait' }, 429);
  if (p[0] === 'f') {
    if (!p[1]) {
      if (m !== 'POST') return json({ e: 'no' }, 405); if (await over('RLN', 'n' + ip)) return json({ e: 'wait' }, 429);
      const b = await body(req, MAX_FILE + 500); if (!b || !isBlob(b.d, MAX_FILE) || !/^[0-9a-f]{64}$/.test(b.wh || '') || !/^[0-9a-f]{64}$/.test(b.rh || '') || b.wh === b.rh) return json({ e: 'bad' }, 400);
      if (await spent('f' + ip, 1, 1000)) return json({ e: 'wait' }, 429); for (let i = 0; i < 4; i++) { const id = rnd(10, B62); if (await by(env.FILE, id).create(b.d, b.wh, b.rh)) { count(env, ctx, 'new'); return json({ id, rev: 1 }); } } return json({ e: 'busy' }, 503);
    }
    if (!/^[0-9A-Za-z]{10}$/.test(p[1]) || !isTok(tok)) return json({ e: 'no' }, 403); const f = by(env.FILE, p[1]);
    if (!p[2]) {
      if (m === 'GET') return reply(await f.read(tok, +url.searchParams.get('rev') || 0)); if (await over('RL', 'w' + p[1])) return json({ e: 'wait' }, 429);
      if (m === 'PUT') { const b = await body(req, MAX_FILE + 9000); return b && isBlob(b.d, MAX_FILE) && Number.isInteger(b.rev) ? reply(await f.write(tok, b.d, b.rev, Array.isArray(b.keep) ? b.keep.map(String).slice(0, 200) : null)) : json({ e: 'bad' }, 400); }
      if (m === 'DELETE') return reply(await f.remove(tok));
    }
    if (p[2] === 'm' && /^[\w-]{8,32}$/.test(p[3] || '') && /^\d{1,2}$/.test(p[4] || '')) {
      if (m === 'GET') { const r = await f.mget(tok, p[3], p[4]); return r.e ? bad(r) : new Response(r.b, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'private, max-age=31536000, immutable' } }); }
      if (m === 'PUT') {
        if (await over('RL', 'm' + p[1])) return json({ e: 'wait' }, 429); if (+(env.FREE_FILES || 0) > 0 && !(await passOk(env, req.headers.get('x-pass')))) return json({ e: 'plan' }, 402);
        const b = await bytes(req, MAX_PART); return b && b.byteLength ? reply(await f.mput(tok, p[3], p[4], b)) : json({ e: 'big' }, 413);
      }
    }
    if (p[2] === 'r') {
      if (m === 'GET') return reply(await f.reports(tok));
      if (m === 'POST') { if (await over('RL', 'r' + p[1])) return json({ e: 'wait' }, 429); const b = await body(req, 9000); if (!b || !/^[\w-]{8,24}$/.test(b.who || '') || !isBlob(b.d, 8000)) return json({ e: 'bad' }, 400); const r = await f.report(tok, b.who, b.d); if (r.fresh) count(env, ctx, 'open'); return r.e ? bad(r) : json({ ok: 1 }); }
    }
    return json({ e: 'no' }, 405);
  }

  if (p[0] === 'a' && m === 'POST') {
    const b = await body(req, 400000); if (!b || !/^[0-9a-f]{64}$/.test(b.u || '') || !isTok(b.auth)) return json({ e: 'bad' }, 400);
    if (await over('RLA', 'a' + ip)) return json({ e: 'wait', s: 60 }, 429); const a = by(env.ACCT, b.u), ih = (await sha('ip:' + ip)).slice(0, 12);
    /* لا نحفظ في قائمة التواصل ولا نحذف منها إلا عنوان صاحب الحساب نفسه */
    const contact = typeof b.contact === 'string' && /^(\d{8,15}|[^\s@"'<>=,;|]{1,64}@[a-z0-9.-]{3,60})$/.test(b.contact) && await sha('ahlan-user:' + b.contact) === b.u ? b.contact : '';
    if (p[1] === 'new') { if (await over('RLN', 'a' + ip)) return json({ e: 'wait', s: 60 }, 429); if (!isBlob(b.vault, 300000)) return json({ e: 'bad' }, 400); if (await spent('a' + ip, 1, 500)) return json({ e: 'wait', s: 3600 }, 429); const r = await a.create(b.auth, b.vault); if (!r.e) { count(env, ctx, 'acct'); if (contact) ctx.waitUntil(by(env.META, 'contacts').contact(contact)); } return reply(r); }
    if (p[1] === 'in') return reply(await withPass(env, await a.enter(b.auth, ih)));
    if (p[1] === 'save') return isBlob(b.vault, 300000) && Number.isInteger(b.rev) && (!b.next || isTok(b.next)) ? reply(await withPass(env, await a.save(b.auth, ih, b.vault, b.rev, b.next))) : json({ e: 'bad' }, 400);
    if (p[1] === 'del') { const r = await a.remove(b.auth, ih); if (!r.e && contact) ctx.waitUntil(by(env.META, 'contacts').forget(contact)); return reply(r); }
    if (p[1] === 'code') {
      const c = await readCode(env, b.code); if (!c) return json({ e: 'code' }, 400); const pre = await a.enter(b.auth, ih); if (pre.e) return bad(pre);
      const g = by(env.META, 'code:' + c.id), u = await g.claim(b.u); if (u !== 'ok') return json({ e: u }, 409); const r = await a.grant(b.auth, ih, c.plan, c.months); if (r.e) await g.release(); else count(env, ctx, c.plan); return reply(await withPass(env, r));
    }
  }

  if (p[0] === 'c' && /^[0-9a-f]{32}$/.test(p[1] || '')) { if (req.headers.get('upgrade') !== 'websocket') return json({ e: 'ws' }, 426); if (await over('RL', 'c' + ip)) return json({ e: 'wait' }, 429); return by(env.CHAT, p[1]).fetch(req); }

  /* ترجمة رسمية مدفوعة. تعمل فقط إذا وضع صاحب الموقع مفتاحه، ولها سقف حروف يومي حتى لا يصرف أحد رصيده */
  if (p[0] === 't' && m === 'POST' && env.TRANSLATE_KEY) {
    if (await over('RL', 't' + ip)) return json({ e: 'wait' }, 429); const b = await body(req, 4000); if (!b || typeof b.q !== 'string' || !/^[a-z]{2}$/.test(b.from) || !/^[a-z]{2}$/.test(b.to)) return json({ e: 'bad' }, 400);
    if (await spent('t' + ip, b.q.length, 20000) || await spent('t*', b.q.length, +(env.TRANSLATE_DAY || 200000))) return json({ e: 'wait' }, 429);
    const r = await fetch('https://translation.googleapis.com/language/translate/v2', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.TRANSLATE_KEY }, body: JSON.stringify({ q: b.q, source: b.from, target: b.to, format: 'text' }) }).catch(() => null), d = r && r.ok ? await r.json() : null, t = d && d.data && d.data.translations[0].translatedText; return t ? json({ t }) : json({ e: 'tr' }, 502);
  }

  if (p[0] === 'admin') {
    if (await over('RLS', 'admin' + ip)) return json({ e: 'wait' }, 429); if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 12 || await sha(tok) !== await sha(env.ADMIN_KEY)) return json({ e: 'no' }, 403);
    if (p[1] === 'stats') { const t = {}, d = {}; for (const s of await Promise.all(Array.from({ length: 8 }, (_, i) => by(env.META, 'n' + i).sum()))) { for (const k in s.t) t[k] = (t[k] || 0) + s.t[k]; for (const x in s.d) for (const k in s.d[x]) (d[x] = d[x] || {})[k] = (d[x][k] || 0) + s.d[x][k]; } return json({ t, d }); }
    if (p[1] === 'contacts') return json(await by(env.META, 'contacts').contacts((url.searchParams.get('after') || '').replace(/[^0-9a-f]/g, '')));
    if (p[1] === 'codes' && m === 'POST') { const b = await body(req, 200), n = b && Math.min(500, Math.max(1, b.n | 0)); if (!b || typeof b.kind !== 'string' || !own(KINDS, b.kind)) return json({ e: 'bad' }, 400); return json({ list: await Promise.all(Array.from({ length: n }, () => makeCode(env, b.kind))) }); }
  }
  return json({ e: 'no' }, 404);
}

/* معاينة الرابط في واتساب بلغة العامل */
const CARD = {
  ar: ['دليلك في المكان', 'اضغط وافتح. بالصور والصوت وبدون تطبيق'], en: ['Your guide to the place', 'Tap to open. Pictures and voice, no app needed'], hi: ['इस जगह की आपकी गाइड', 'खोलने के लिए दबाएँ। तस्वीरें और आवाज़, ऐप की ज़रूरत नहीं'],
  am: ['የቦታው መመሪያዎ', 'ለመክፈት ይጫኑ። በምስልና በድምፅ፣ ያለ መተግበሪያ'], tl: ['Ang gabay mo sa lugar', 'Pindutin para buksan. May larawan at boses, walang app'], id: ['Panduan Anda di tempat ini', 'Ketuk untuk membuka. Gambar dan suara, tanpa aplikasi'],
  bn: ['এই জায়গার জন্য আপনার গাইড', 'খুলতে চাপুন। ছবি ও শব্দসহ, অ্যাপ লাগবে না'], ur: ['اس جگہ کی آپ کی گائیڈ', 'کھولنے کے لیے دبائیں۔ تصویر اور آواز، ایپ کی ضرورت نہیں'], sw: ['Mwongozo wako wa mahali hapa', 'Gusa kufungua. Picha na sauti, bila programu']
};
/* قناة المحادثة تحتاج عنوان wss صريحا في سفاري القديم */
const secure = (h, url) => { const c = h.get('content-security-policy'); if (c) h.set('content-security-policy', c.replace("connect-src 'self'", "connect-src 'self' " + url.origin.replace(/^http/, 'ws'))); return h; };
async function page(req, env, url, p) {
  const l = own(CARD, p[1] || '') ? p[1] : 'ar', c = p[0] === 'g' ? CARD[l] : p[0] === 'own' ? ['دعوة لتعديل ملف معك', 'افتحها وأضف الملف إلى أهلا'] : ['ملف جاهز لبيتك', 'خذه وعدله على كيفك'];
  const r = await env.ASSETS.fetch(new Request(url.origin + '/shell', { headers: { accept: 'text/html' } })), set = v => ({ element(e) { e.setAttribute('content', v); } });
  const o = new HTMLRewriter().on('html', { element(e) { e.setAttribute('lang', l); e.setAttribute('dir', l === 'ar' || l === 'ur' ? 'rtl' : 'ltr'); } }).on('title', { element(e) { e.setInnerContent(c[0]); } }).on('link[rel=canonical],link[rel=alternate]', { element(e) { e.remove(); } }).on('meta[property="og:title"]', set(c[0])).on('meta[property="og:description"]', set(c[1])).on('meta[name=description]', set(c[1])).on('meta[property="og:image"]', set(url.origin + '/og-guide.jpg')).on('meta[property="og:url"]', { element(e) { e.remove(); } }).on('link[rel=manifest]', { element(e) { if (p[0] === 'g') e.remove(); } }).transform(r);
  const h = new Headers(o.headers); h.set('x-robots-tag', 'noindex'); h.set('cache-control', 'no-cache'); h.delete('etag'); return new Response(o.body, { status: 200, headers: secure(h, url) });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), p = url.pathname.split('/').filter(Boolean);
    if (p[0] === 'api') { 
      const o = req.headers.get('origin'), cross = !!o && o !== url.origin; if (!allowed(env, url, o) || (cross && p[1] === 'admin')) return json({ e: 'no' }, 403, SAFE);
      let r; if (req.method === 'OPTIONS') r = new Response(null, { headers: CORS }); else try { r = await api(req, env, ctx, p.slice(1), url); } catch (e) { console.error(e && e.stack); r = json({ e: 'err' }, 500); }
      if (r.status === 101) return r; const h = new Headers(r.headers); for (const k in SAFE) h.set(k, SAFE[k]); if (cross) { h.set('access-control-allow-origin', o); h.append('vary', 'origin'); } return new Response(r.body, { status: r.status, headers: h });
    }
    if (p[0] === 'robots.txt') return new Response('User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin/\nSitemap: ' + url.origin + '/sitemap.xml\n', { headers: { 'cache-control': 'public, max-age=86400' } });
    if (p[0] === 'sitemap.xml') return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' + ['/', '/en/'].map(x => '<url><loc>' + url.origin + x + '</loc><xhtml:link rel="alternate" hreflang="ar" href="' + url.origin + '/"/><xhtml:link rel="alternate" hreflang="en" href="' + url.origin + '/en/"/></url>').join('') + '</urlset>', { headers: { 'content-type': 'application/xml', 'cache-control': 'public, max-age=86400' } });
    if (url.pathname === '/' || url.pathname === '/en/') { const abs = (s, a) => [s, { element(e) { const v = e.getAttribute(a) || ''; if (v[0] === '/') e.setAttribute(a, url.origin + v); } }]; return new HTMLRewriter().on(...abs('meta[property="og:image"]', 'content')).on(...abs('meta[property="og:url"]', 'content')).on(...abs('link[rel=canonical]', 'href')).on(...abs('link[rel=alternate]', 'href')).transform(await env.ASSETS.fetch(req).then(r => new Response(r.body, { status: r.status, headers: secure(new Headers(r.headers), url) }))); }
    if (p[0] === 'g' || p[0] === 'own' || p[0] === 'take') return page(req, env, url, p);
    return env.ASSETS.fetch(req);
  }
};
