/* هجوم على نسخة محلية من خادم أهلا. لا يعمل إلا على localhost.
   npx wrangler dev --local --port 8790      ثم      node tools/attack-server.mjs http://localhost:8790 مفتاح_الإدارة_المحلي */
import { createHash, randomBytes } from 'node:crypto';
import http from 'node:http';
const B = process.argv[2] || 'http://localhost:8790', KEY = process.argv[3] || '';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(B)) { console.error('localhost only'); process.exit(2); }
const sha = (t) => createHash('sha256').update(t).digest('hex'), tok = () => randomBytes(24).toString('base64url'), res = [];
let n = 0; const ip = () => `198.51.${(++n >> 8) & 255}.${n & 255}`;
const ok = (name, pass, got = '') => { res.push(pass); console.log((pass ? '  ok   ' : '  HOLE ') + name + (pass ? '' : '   -> ' + String(got).slice(0, 160))); };
/* http.request لأن fetch لا يسمح بتزوير بعض الترويسات */
const go = (m, p, { b, t, h = {}, from = ip(), raw } = {}) => new Promise((done) => {
  const u = new URL(p, B), d = raw ?? (b === undefined ? null : JSON.stringify(b));
  const q = http.request({ host: u.hostname, port: u.port, path: p, method: m, headers: { 'cf-connecting-ip': from, ...(t ? { authorization: 'Bearer ' + t } : {}), ...(d != null && !h['transfer-encoding'] ? { 'content-length': Buffer.byteLength(d) } : {}), ...h } }, (r) => { const c = []; r.on('data', (x) => c.push(x)); r.on('end', () => { const s = Buffer.concat(c).toString(); let j = {}; try { j = JSON.parse(s); } catch { /* ليس JSON */ } done({ s: r.statusCode, h: r.headers, t: s, j }); }); });
  q.on('error', (e) => done({ s: 0, h: {}, t: e.message, j: {} })); q.on('upgrade', (r, sk) => { sk.destroy(); done({ s: 101, h: r.headers, t: '', j: {} }); }); if (d != null) q.write(d); q.end();
});
const file = async (o = {}) => { const w = tok(), r = tok(), x = await go('POST', '/api/f', { b: { d: 'AAAA', wh: sha(w), rh: sha(r) }, ...o }); return { w, r, id: x.j.id, s: x.s }; };
const acct = async (id = 'u' + tok() + '@x.test', o = {}) => { const a = { u: sha('ahlan-user:' + id.toLowerCase()), auth: tok(), id }; const x = await go('POST', '/api/a/new', { b: { u: a.u, auth: a.auth, vault: 'VVVV', ...o } }); return { ...a, s: x.s }; };

/* 3, 4: الإدارة والدخول */
for (const p of ['stats', 'contacts', 'codes']) { const m = p === 'codes' ? 'POST' : 'GET', b = p === 'codes' ? { kind: 'P', n: 1 } : undefined; const a = await go(m, '/api/admin/' + p, { b }), c = await go(m, '/api/admin/' + p, { b, t: 'undefined' }); ok('admin/' + p + ' without the key', a.s === 403 && c.s === 403, a.s + ' ' + c.s); }
{ const x = ip(), r = []; for (let i = 0; i < 40; i++) r.push((await go('GET', '/api/admin/stats', { t: 'guess' + i, from: x })).s); ok('guessing the admin key is stopped', r.includes(429), r.join()); }
{ const pre = '2001:db8:1:2:', r = []; for (let i = 1; i < 60; i++) r.push((await go('GET', '/api/admin/stats', { t: 'g' + i, from: pre + i.toString(16) + '::1' })).s); ok('changing the IPv6 address inside one network does not reset the limit', r.includes(429), 'never stopped'); }
if (KEY) { const x = await go('GET', '/api/admin/stats', { t: KEY, h: { origin: 'https://attacker.example' } }); ok('admin from another site', x.s === 403, x.s); }
if (KEY) { const x = await go('POST', '/api/admin/codes', { t: KEY, b: { kind: 'constructor', n: 1 } }); ok('admin code of an unknown kind', x.s === 400, x.s + x.t); }

/* 5: بيانات الغير */
const A = await file(), Z = await file();
ok('read a file without its key', (await go('GET', '/api/f/' + A.id)).s === 403);
ok('read a file with the key of another', (await go('GET', '/api/f/' + A.id, { t: Z.w })).s === 403);
ok('write with the read key', (await go('PUT', '/api/f/' + A.id, { t: A.r, b: { d: 'BBBB', rev: 1 } })).s === 403);
ok('delete with the read key', (await go('DELETE', '/api/f/' + A.id, { t: A.r })).s === 403);
ok('read the worker reports with the read key', (await go('GET', '/api/f/' + A.id + '/r', { t: A.r })).s === 403);
ok('upload with the read key', [402, 403].includes((await go('PUT', '/api/f/' + A.id + '/m/abcdefgh/1', { t: A.r, raw: 'x' })).s));
ok('upload without a plan, or with a forged pass', (await go('PUT', '/api/f/' + A.id + '/m/abcdefgh/1', { t: A.w, raw: 'x' })).s === 402 && (await go('PUT', '/api/f/' + A.id + '/m/abcdefgh/1', { t: A.w, raw: 'x', h: { 'x-pass': (Date.now() + 9e7) + '.' + '0'.repeat(40) } })).s === 402);

/* السباق: طلبات في اللحظة نفسها */
{ const r = await Promise.all(Array.from({ length: 12 }, (_, i) => go('PUT', '/api/f/' + Z.id, { t: Z.w, b: { d: 'W' + i, rev: 1 } }))), w = r.filter((x) => x.s === 200).length; ok('twelve saves at once: one wins, none is lost silently', w === 1, w + ' accepted'); }
{ const a = await acct(), r = await Promise.all(Array.from({ length: 40 }, () => go('POST', '/api/a/in', { b: { u: a.u, auth: tok() }, from: '203.0.113.9' }))), t = r.filter((x) => x.s === 401).length; ok('forty password guesses at once stop after eight', t <= 8, t + ' guesses were answered'); }
{ const a = await acct(), r = await Promise.all(Array.from({ length: 10 }, () => go('POST', '/api/a/save', { b: { u: a.u, auth: a.auth, vault: 'QQ', rev: 1 }, from: '203.0.113.10' }))), t = r.filter((x) => x.s === 200).length; ok('ten vault saves at once: one wins', t === 1, t + ' accepted'); }
if (KEY) {
  const code = (await go('POST', '/api/admin/codes', { t: KEY, b: { kind: 'P', n: 1 } })).j.list[0], L = await Promise.all(Array.from({ length: 6 }, () => acct()));
  const r = await Promise.all(L.map((a) => go('POST', '/api/a/code', { b: { u: a.u, auth: a.auth, code } }))); ok('one code on six accounts at once works once', r.filter((x) => x.s === 200).length === 1, r.map((x) => x.s).join());
  const me = L[r.findIndex((x) => x.s === 200)], pass = r.find((x) => x.s === 200).j.pass, F = await file(), part = Buffer.alloc(1000000, 97).toString();
  const s = []; for (let k = 0; k < 6; k++) s.push(...(await Promise.all(Array.from({ length: 10 }, (_, i) => go('PUT', `/api/f/${F.id}/m/abcdefg${k}/${i}`, { t: F.w, raw: part, h: { 'x-pass': pass } })))).map((x) => x.s)); const put = s.filter((x) => x === 200).length;
  ok('more than 40 MB of pictures in one file', put <= 40, put + ' MB accepted'); ok('the pass of one plan is not refused to its owner', !!me && put > 0);
  ok('a changed code', (await go('POST', '/api/a/code', { b: { u: me.u, auth: me.auth, code: code.slice(0, -1) + (code.endsWith('A') ? 'B' : 'A') } })).s === 400);
}

/* هل يعرف الغريب من عنده حساب؟ */
{ const a = await acct(), x = await go('POST', '/api/a/in', { b: { u: a.u, auth: tok() } }), y = await go('POST', '/api/a/in', { b: { u: sha('nobody' + tok()), auth: tok() } }); ok('sign-in does not tell a stranger who has an account', x.s === y.s && x.t === y.t, x.t + ' / ' + y.t); }
if (KEY) {
  const a = await acct('real' + tok() + '@x.test'); await acct('liar@x.test', { contact: 'victim@x.test' }); await acct('liar2@x.test', { contact: '=cmd|1' }); await new Promise((r) => setTimeout(r, 300));
  const l = (await go('GET', '/api/admin/contacts', { t: KEY })).j.list.map((x) => x.c); ok('the marketing list takes only the address of the account itself', !l.includes('victim@x.test') && !l.includes('=cmd|1'), l.join()); void a;
  const id = 'keep' + tok().toLowerCase() + '@x.test'; await acct(id, { contact: id }); const q = await acct('q' + tok() + '@x.test'); await go('POST', '/api/a/del', { b: { u: q.u, auth: q.auth, contact: id } }); await new Promise((r) => setTimeout(r, 300));
  const m = (await go('GET', '/api/admin/contacts', { t: KEY })).j.list.map((x) => x.c); ok('a stranger cannot remove an address from the list', m.includes(id), 'removed');
}

/* 6: مدخلات خبيثة */
for (const [k, o] of Object.entries({ 'not json': { raw: '{{{' }, 'null': { raw: 'null' }, 'array': { raw: '[]' }, 'number': { raw: '7' }, 'html in the file': { b: { d: '<script>', wh: sha('a'), rh: sha('b') } }, 'same key twice': { b: { d: 'AA', wh: sha('a'), rh: sha('a') } }, 'too big': { b: { d: 'A'.repeat(400001), wh: sha('a'), rh: sha('b') } } })) { const x = await go('POST', '/api/f', o); ok('new file: ' + k, x.s === 400, x.s + x.t); }
for (const p of ['/api/f/' + A.id, '/api/f/' + A.id + '/r', '/api/a/in', '/api/a/save', '/api/a/new']) for (const raw of ['null', '[]', '{"__proto__":{"x":1}}', '{"u":{},"auth":[],"d":7,"rev":"1","who":{}}']) { const x = await go(p.endsWith(A.id) ? 'PUT' : 'POST', p, { raw, t: A.w }); if (x.s !== 400) ok(p.replace(A.id, 'ID') + ' ' + raw, false, x.s + x.t); }
for (const p of ['/api/f/..%2f..%2fadmin', '/api/f/' + "a'%20OR%201=1", '/api/%00', '/api/f/' + A.id + '/m/../1', '/api//admin//stats', '/api/__proto__', '/api/constructor/x']) { const x = await go('GET', p, { t: A.w }); ok('odd path ' + p.replace(A.id, 'ID'), [400, 403, 404, 405].includes(x.s) && !/ at |Error|stack/i.test(x.t), x.s + x.t); }
for (const p of ['/g/constructor/abcdefghij', '/g/__proto__/abcdefghij', '/g/%22%3E%3Cscript%3Ealert(1)%3C%2Fscript%3E/a', '/own/%0d%0aset-cookie:x=1/a']) { const x = await go('GET', p, { h: { accept: 'text/html' } }); ok('page ' + p, x.s === 200 && !x.h['set-cookie'] && !/alert\(1\)|<script>alert| at .*worker/.test(x.t) && !/lang="(constructor|__proto__)"/.test(x.t), x.s + ' ' + x.t); }
{ const mb = 'A'.repeat(1 << 20); let sent = 0; const u = new URL(B), r = await new Promise((done) => { const q = http.request({ host: u.hostname, port: u.port, path: '/api/f', method: 'POST', headers: { 'cf-connecting-ip': ip(), 'transfer-encoding': 'chunked' } }, (x) => { x.resume(); done(x.statusCode); }); q.on('error', () => done('cut')); const f = async () => { q.write('{"d":"'); for (let i = 0; i < 90 && !q.destroyed; i++) { q.write(mb); sent++; await new Promise((z) => setTimeout(z, 5)); } q.end('"}'); }; f(); }); ok('90 MB without a declared size is refused before it all arrives', (r === 400 || r === 413 || r === 'cut') && sent < 60, r + ' after ' + sent + ' MB'); }

/* 8، 9، 10 */
{ const x = ip(), r = await Promise.all(Array.from({ length: 80 }, () => file({ from: x }))); ok('making files without end is stopped', r.some((y) => y.s === 429), 'never'); }
for (const o of ['https://attacker.example', 'null', B + '.attacker.example']) { const x = await go('GET', '/api/config', { h: { origin: o } }), y = await go('OPTIONS', '/api/f', { h: { origin: o, 'access-control-request-method': 'POST' } }); ok('another site: ' + o, x.s === 403 && y.s === 403 && !x.h['access-control-allow-origin'], x.s + ' ' + y.s); }
{ const h = { upgrade: 'websocket', connection: 'Upgrade', 'sec-websocket-key': randomBytes(16).toString('base64'), 'sec-websocket-version': '13' }, c = '/api/c/' + randomBytes(16).toString('hex'); ok('chat from another site', (await go('GET', c, { h: { ...h, origin: 'https://attacker.example' } })).s === 403); ok('chat from the site itself opens', (await go('GET', c, { h })).s === 101); }
for (const p of ['/', '/admin/', '/api/config', '/api/none', '/g/ar/abcdefghij']) { const x = await go('GET', p, { h: { accept: 'text/html' } }), miss = ['content-security-policy', 'x-content-type-options', 'x-frame-options', 'referrer-policy', 'strict-transport-security'].filter((k) => !x.h[k]); ok('headers on ' + p, !miss.length, miss.join()); }
for (const p of ['/.dev.vars', '/.env', '/worker.js', '/server/worker.js', '/wrangler.jsonc', '/_headers', '/.git/config']) { const x = await go('GET', p); ok('private file ' + p, x.s === 404 && !/ADMIN_KEY|class_name/.test(x.t), x.s); }

const bad = res.filter((x) => !x).length; console.log(`\n${res.length} attacks, ${bad} got through`); process.exit(bad ? 1 : 0);
