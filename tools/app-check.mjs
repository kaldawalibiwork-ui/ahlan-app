#!/usr/bin/env node
// Walks the real user journey on a phone-sized screen: make a file, share it, open it as the worker in all languages.
//   node tools/app-check.mjs                         the single-file version (served from this folder)
//   node tools/app-check.mjs http://localhost:8787   a local server (npx wrangler dev). It creates test files, so do not aim it at the live site
//   SHOTS=folder                                     also saves screenshots
// Needs Playwright with Chromium. Exit code 1 when something is broken.
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)('playwright');
const TYPES = ['villa', 'rest_house', 'chalet', 'office', 'driver'];
const NOTE = 'ملاحظة <img src=x onerror="window.hacked=1"> & "اختبار"', PHONE = '0500000000';
const bad = [], good = [];
const check = (name, problem) => (problem ? bad.push(name + ': ' + problem) : good.push(name));
const read = f => readFileSync(join(root, f), 'utf8');

// The two built files must match src/. With a server, wrangler has already built them
if (!process.argv[2]) {
const before = [read('index.html'), read('ahlan.html')];
execFileSync('python3', [join(root, 'build.py')], { cwd: root, stdio: 'ignore', env: { ...process.env, AHLAN_SITE: '' } });
check('built files match src/', before[0] === read('index.html') && before[1] === read('ahlan.html') ? '' : 'they were out of date. build.py has now rebuilt them, commit the result');
}

let base = process.argv[2], server;
if (base) base = new URL(base).origin;
else {
  const html = read('index.html');
  server = createServer((q, r) => { const ok = q.url === '/'; r.writeHead(ok ? 200 : 404, { 'content-type': 'text/html; charset=utf-8' }); r.end(ok ? html : ''); });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); base = 'http://127.0.0.1:' + server.address().port;
}
if (process.env.SHOTS) mkdirSync(process.env.SHOTS, { recursive: true });

const browser = await chromium.launch(), errors = [];
// Each context is a separate phone with its own storage. Outside services are cut off so results do not depend on them
async function phone(who) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: process.env.SHOTS ? 2 : 1 });
  await c.route(u => u.origin !== base && /^http/.test(u.protocol), r => r.abort());
  const p = await c.newPage(); p.setDefaultTimeout(15000);
  p.on('pageerror', e => errors.push(who + ': ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errors.push(who + ': ' + m.text()); });
  return p;
}
const shot = (p, n) => (process.env.SHOTS ? p.screenshot({ path: join(process.env.SHOTS, n + '.png') }) : null);
const wide = p => p.evaluate(() => { const d = document.documentElement; return d.scrollWidth > d.clientWidth + 1 ? 'wider than the screen by ' + (d.scrollWidth - d.clientWidth) + 'px' : ''; });

try {
  const owner = await phone('owner');
  await owner.goto(base + '/#files'); await owner.waitForSelector('.places');
  check('files page fits the phone', await wide(owner)); await shot(owner, 'files');
  const langs = await owner.evaluate(() => LANGS);
  await owner.goto(base + '/#home'); await owner.waitForSelector('main'); check('home page fits the phone', await wide(owner)); await shot(owner, 'home');

  // Types run side by side, each on a fresh phone: the free plan allows one file
  await Promise.all(TYPES.map(async type => {
    const o = await phone('owner ' + type);
    await o.goto(base + '/#files'); await o.click('.place[data-v=' + type + ']'); await o.waitForFunction(() => S.page === 'edit');
    check(type + ' editor fits the phone', await wide(o)); await shot(o, type + '-edit');
    const want = await o.evaluate(([note, tel]) => {
      const p = cur(); p.emergency.headPhone = tel; p.name = note;
      if (isDriver(p)) { p.driver.notes = note; p.trips.push({ id: 't1', time: '07:00', ret: '', from: note, to: 'المدرسة', passengers: '', notes: note, days: Object.keys(DAYS) }); } else p.schedule.notes = note;
      save(); go('share'); return steps(p, 'en').length;
    }, [NOTE, PHONE]);
    await o.waitForSelector('#shGo:not([disabled])'); check(type + ' share page fits the phone', await wide(o)); await shot(o, type + '-share');
    check(type + ' has tasks', want ? '' : 'none');
    const saved = await o.evaluate(() => { const id = cur().id; load(); return !!S.profiles.find(p => p.id === id); });
    check(type + ' is saved on the phone', saved ? '' : 'gone after reload');
    if (process.argv[2]) check(type + ' gets a short link', await o.evaluate(() => (cur().cloud ? '' : 'the server did not save it')));

    for (const l of langs) {
      const url = await o.evaluate(x => linkOf(cur(), x), l), w = await phone('worker ' + type + ' ' + l), name = type + ' in ' + l;
      await w.goto(url);
      const opened = await w.waitForSelector('.wk', { timeout: 15000 }).then(() => true, () => false);
      check(name + ' opens from the link', opened ? '' : 'worker screen did not appear'); if (!opened) { await w.context().close(); continue; }
      const got = await w.evaluate(x => ({ n: steps(V.p, x).length, lang: document.documentElement.lang, dir: document.documentElement.dir, want: dirOf(x), empty: steps(V.p, x).filter(s => !s.txt || /undefined|null|\[object/.test(s.txt)).length, name: V.p.name }), l);
      check(name + ' language and direction', got.lang === l && got.dir === got.want ? '' : JSON.stringify(got));
      check(name + ' keeps every task and the name', got.n === want && !got.empty && got.name === NOTE ? '' : JSON.stringify({ want, ...got }));
      for (const tab of await w.locator('.dock [data-v]').evaluateAll(a => a.map(x => x.dataset.v))) {
        await w.click('.dock [data-v=' + tab + ']'); const e = await wide(w); if (e) check(name + ' ' + tab + ' fits the phone', e);
        if (tab === 'call') check(name + ' shows the owner number', (await w.$('a[href="tel:' + PHONE + '"]')) ? '' : 'missing');
        if (type === 'villa') await shot(w, 'worker-' + l + '-' + tab);
      }
      await w.click('.dock [data-v=today]');
      if (await w.$('.go')) {
        await w.click('.go'); await w.click('[data-p=ok]'); await w.click('[data-p=x]'); await w.reload(); await w.waitForSelector('.wk');
        check(name + ' remembers a finished task', await w.evaluate(() => (Object.keys(doneOf(V.p)).length === 1 ? '' : 'lost after reload')));
      } else check(name + ' has a start button', 'missing');
      check(name + ' runs no code from the owner text', await w.evaluate(() => (window.hacked ? 'the text ran as code' : '')));
      await w.context().close();
    }
    await o.context().close();
  }));
  const x = await phone('broken link'); await x.goto(base + '/#w=2.broken&l=hi'); await x.waitForSelector('main');
  check('a broken link still opens the site', await x.evaluate(() => (document.querySelector('.wk') ? 'it shows a worker screen' : '')));
} catch (e) { bad.push('the journey stopped: ' + e.message.split('\n').slice(0, 3).join(' ')); }
check('no script errors', [...new Set(errors)].slice(0, 8).join('\n        '));
await browser.close(); if (server) server.close();

for (const b of bad) console.log('  FIX  ' + b);
console.log(`\n${good.length} ok, ${bad.length} to fix  (${base})`);
console.log('Not covered: real iPhone and Android, voices, online translation, translation quality.');
process.exit(bad.length ? 1 : 0);
