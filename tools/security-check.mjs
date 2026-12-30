#!/usr/bin/env node
// Security check for any of our sites. No dependencies.
//   node tools/security-check.mjs                     checks this repository and its whole Git history
//   node tools/security-check.mjs https://site.com    also checks the live site
// A line with "security-ok: <reason>" is skipped. Exit code 1 when something must be fixed.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const bad = [], warn = [], good = [];
const sh = (c, a) => { try { return execFileSync(c, a, { encoding: 'utf8', maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return e.stdout || ''; } };
const check = (name, problems, list = bad) => (problems.length ? list.push(`${name}\n${[...new Set(problems)].slice(0, 12).map((x) => '      ' + x).join('\n')}`) : good.push(name));

const files = sh('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard']).split('\0').filter((f) => f && existsSync(f) && statSync(f).isFile());
const isText = (f) => /\.(m?js|cjs|ts|tsx|jsx|html?|css|json|jsonc|toml|ya?ml|md|tsv|py|sh|php|env.*)$|(^|\/)\.env/i.test(f) && statSync(f).size < 8e6;
const text = Object.fromEntries(files.filter(isText).map((f) => [f, readFileSync(f, 'utf8')]));
// Old pages kept but never published are listed in .security-archive, one per line. Keys are still searched in them.
const archive = existsSync('.security-archive') ? readFileSync('.security-archive', 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && l[0] !== '#') : [];
if (archive.length) warn.push('13 old pages kept, do not publish: ' + archive.join(', '));
const own = Object.entries(text).filter(([f]) => !archive.includes(f) && !/package-lock|LICENSE|tools\/security-check|\.min\.|(^|\/)(vendor|node_modules)\//i.test(f));
// Bundled libraries are marked <script data-lib>: npm audit and the policy cover them, not these text rules.
const noLib = (t) => t.replace(/<script data-lib[^>]*>[\s\S]*?<\/script>/g, (m) => '\n'.repeat(m.split('\n').length - 1));
const find = (re, only = () => true) => own.filter(([f]) => only(f)).flatMap(([f, t]) => noLib(t).split('\n').flatMap((l, i) => (re.test(l) && !/security-ok:/.test(l) ? [`${f}:${i + 1}`] : [])));

// 1, 2, 17: keys, env files, history
const SECRET = /AIza[\w-]{35}|sk-ant-[\w-]{30,}|sk-(?:proj-)?[A-Za-z0-9]{32,}|[rs]k_live_\w{16,}|gh[pousr]_\w{36}|github_pat_\w{40,}|AKIA[0-9A-Z]{16}|xox[baprs]-[\w-]{20,}|\b\d{8,10}:AA[\w-]{33}\b|-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|eyJ[\w-]{20,}\.eyJ[\w-]{20,}\.[\w-]{20,}/;
const fake = (l) => /x{8,}|your[_-]?key|example/i.test(l);
check('1  no keys in the code', Object.entries(text).filter(([f]) => !/tools\/security-check/.test(f)).flatMap(([f, t]) => t.split('\n').flatMap((l, i) => (SECRET.test(l) && !fake(l) ? [`${f}:${i + 1}`] : []))));
check('2  no .env file in Git, and .gitignore covers it', [...files.filter((f) => /(^|\/)(\.env(?!\.example)[^/]*|\.dev\.vars)$/.test(f)), ...(/^\.env/m.test(text['.gitignore'] ?? (existsSync('.gitignore') ? readFileSync('.gitignore', 'utf8') : '')) ? [] : ['.gitignore has no .env line'])]);
if (sh('git', ['rev-parse', '--is-shallow-repository']).trim() === 'true') warn.push('17 history is shallow here: fetch all of it for a full scan');
let commit = ''; const hist = [];
for (const l of sh('git', ['log', '--all', '-p', '--no-textconv', '--format=commit %h']).split('\n')) { if (l.startsWith('commit ')) commit = l.slice(7); else if (l[0] === '+' && l.length < 20000 && SECRET.test(l) && !fake(l)) hist.push('commit ' + commit); }
check('17 no keys anywhere in Git history (a leaked key must be revoked, not only deleted)', hist);

// 11, 13, 14: debug code, leftovers, published files
const server = (f) => /(^|\/)(server|api|functions|tools|scripts)\//.test(f);
check('11 no debug code sent to visitors', find(/\bdebugger\b|console\.(log|debug|table)\(|sourceMappingURL=/, (f) => /\.(m?js|html)$/.test(f) && !server(f)));
const PUB = ['dist', 'public', 'build', 'out'].filter((d) => existsSync(d));
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
check('14 nothing private in the published folder', PUB.flatMap(walk).filter((f) => /\.(env.*|map|sql|sqlite|db|bak|old|orig|log|pem|key|zip|tar|gz|md|ya?ml|toml)$|(^|\/)(\.git|\.env|\.DS_Store|package(-lock)?\.json|node_modules)/i.test(f)));

// 7, 10: injection and headers
check('7  no eval or document.write', find(/\beval\(|new Function\(|document\.write\(/, (f) => /\.(m?js|html)$/.test(f)));
check('7  outside scripts carry an integrity hash', own.filter(([f]) => /\.html$/.test(f)).flatMap(([f, t]) => (t.match(/<script[^>]+src=["']https?:[^>]*>/g) || []).filter((s) => !/integrity=/.test(s)).map((s) => f + ' ' + s.slice(0, 110))));
check('7  model or user Markdown is sanitized', own.filter(([, t]) => /marked\.parse\(/.test(t) && !/DOMPurify\.sanitize/.test(t)).map(([f]) => f));
check('10 a content security policy exists', own.some(([, t]) => /Content-Security-Policy/i.test(t)) ? [] : ['none found']);
check('10 every stand-alone page has a policy of its own', own.filter(([f, t]) => /^[^/]+\.html$/.test(f) && /<script/i.test(t) && !/http-equiv=["']Content-Security-Policy/i.test(t)).map(([f]) => f), warn);

// 9, 16: CORS, password hashing
check('9  the API is not open to every site', find(/access-control-allow-origin['"]?\s*[:,]\s*['"]\*/i));
check('16 no weak password hashing', find(/createHash\(['"](md5|sha1)['"]\)|\bmd5\(/i));

// 12: libraries
const locks = ['.', 'mobile'].filter((d) => existsSync(join(d, 'package-lock.json')));
for (const d of locks) {
  let v = null; try { v = JSON.parse(sh('npm', ['audit', '--json', '--package-lock-only', '--prefix', d])).metadata.vulnerabilities; } catch { /* no network */ }
  if (!v) warn.push(`12 npm audit did not run (${d})`); else check(`12 no known holes in the libraries (${d})`, v.total ? [JSON.stringify(v)] : []);
}
if (!locks.length) good.push('12 no npm libraries');

// Live site
const url = process.argv[2];
if (url) {
  const base = new URL(url).origin, get = (p, o = {}) => fetch(base + p, { redirect: 'manual', signal: AbortSignal.timeout(15000), ...o }).catch(() => null);
  const h = await get('/');
  if (!h) bad.push('live site did not answer');
  else {
    const local = /^(localhost|127\.)/.test(new URL(url).hostname);
    check('10 live headers', ['content-security-policy', 'x-content-type-options', 'referrer-policy', 'x-frame-options', ...(local ? [] : ['strict-transport-security'])].filter((k) => !h.headers.get(k)).map((k) => 'missing ' + k));
    check('10 live site hides its software', ['x-powered-by'].filter((k) => h.headers.get(k)));
    const home = await h.text(), open = [];
    for (const p of ['/.env', '/.git/config', '/.git/HEAD', '/.dev.vars', '/package.json', '/wrangler.jsonc', '/server/index.js', '/server/worker.js', '/backup.sql', '/_headers']) { const r = await get(p); if (r && r.status === 200 && (await r.text()) !== home) open.push(p); }
    check('14 private paths are closed on the live site', open);
    const c = await get('/api/health', { headers: { origin: 'https://attacker.example' } }), a = c && c.headers.get('access-control-allow-origin');
    check('9  live API refuses other sites', a === '*' || a === 'https://attacker.example' ? [a] : []);
    if (!local) { const r = await fetch(base.replace('https', 'http'), { redirect: 'manual' }).catch(() => null); if (r && r.status < 300) bad.push('10 http is not sent to https'); }
  }
}

for (const x of good) console.log('  ok   ' + x);
for (const x of warn) console.log('  look ' + x);
for (const x of bad) console.log('  FIX  ' + x);
console.log(`\n${good.length} ok, ${warn.length} to look at, ${bad.length} to fix`);
console.log('By hand: 3 admin routes, 4 sign-in, 5 own data only, 6 input limits, 8 rate limits, 15 database access.');
process.exit(bad.length ? 1 : 0);
