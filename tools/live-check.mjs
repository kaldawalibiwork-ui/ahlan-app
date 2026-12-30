/* بعد كل نشر: الموقع المنشور هو نفسه الملف الذي هوجم، ويعمل من الجوال وبلا إنترنت، ولا يظهر غيره.
   node tools/live-check.mjs https://الموقع/     يحتاج playwright */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const U = process.argv[2], root = new URL('../', import.meta.url); let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; process.stdout.write((c ? '  ok   ' : '  FAIL ') + n + (c ? '' : '  -> ' + String(x).slice(0, 300)) + '\n'); };
const get = (p) => fetch(U + p + '?t=' + Date.now(), { redirect: 'follow' });
let same = false; for (let i = 0; i < 40 && !same; i++) { same = (await (await get('')).text()) === readFileSync(new URL('index.html', root), 'utf8'); if (!same) await new Promise((r) => setTimeout(r, 15000)); }
ok('the live page is the tested file', same);
for (const p of ['privacy.html', 'sw.js', 'pwa/manifest.webmanifest']) ok(p, (await get(p)).status === 200);
for (const p of ['mobile/package.json', 'mobile/app.js', 'src/js/core.js', 'server/worker.js', 'build.py', 'CLAUDE.md', 'wrangler.jsonc', 'tools/security-check.mjs', '.git/config', '.env']) { const s = (await get(p)).status; ok('not published: ' + p, s === 404, s); }
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'ar-SA' }), p = await c.newPage(), e = [], out = new Set();
p.on('pageerror', (x) => e.push(x.message)); p.on('console', (m) => m.type() === 'error' && e.push(m.text())); p.on('request', (r) => { if (/^http/.test(r.url())) out.add(new URL(r.url()).host); });
await p.goto(U); ok('opens', await p.locator('.hero').isVisible()); ok('no sign in', (await p.locator('[data-a=account],[data-a=plans],[type=password]').count()) === 0);
await p.waitForSelector('.villa.ready', { timeout: 20000 }).catch(() => 0); ok('the house turns', (await p.locator('.villa.ready canvas').count()) === 1); await p.locator('.hero [data-a=new]').tap(); await p.waitForSelector('.room'); await p.locator('.room[data-a=panel]').first().tap(); await p.waitForSelector('.sheet'); await p.screenshot({ path: 'live-room.png' });
const link = await p.evaluate(() => linkOf(cur(), 'hi')); ok('link starts with the site', link.startsWith(U + '#w='), link.slice(0, 80));
const w = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'hi-IN' })).newPage(); w.on('pageerror', (x) => e.push('worker ' + x.message)); await w.goto(link); ok('the worker opens it on another phone', (await w.locator('.wk').count()) === 1); await w.screenshot({ path: 'live-worker.png' });
if (U.startsWith('https')) { await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(2500); await c.setOffline(true); await p.reload(); ok('opens with no internet and keeps the file', (await p.evaluate(() => S.profiles.length)) === 1); await c.setOffline(false); }
ok('talks to its own address only', out.size === 1, [...out]); ok('no errors', !e.filter((x) => !/ERR_INTERNET/.test(x)).length, e.join(' | '));
const h = (await get('')).headers; process.stdout.write('headers: ' + ['strict-transport-security', 'x-content-type-options', 'x-frame-options', 'referrer-policy'].map((k) => k + '=' + (h.get(k) || 'none')).join(', ') + '\n');
await b.close(); process.exit(bad ? 1 : 0);
