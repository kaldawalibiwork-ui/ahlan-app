/* يرسم أيقونة التطبيق وشاشة البدء وصور المتجر:  node art.mjs */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const H = new URL('.', import.meta.url).pathname, b = await chromium.launch(), b64 = (f) => readFileSync(H + '../src/' + f).toString('base64');
const SKY = 'linear-gradient(#A6D6F8,#E2F1FC)', font = `@font-face{font-family:A;font-weight:100 900;src:url(data:font/woff2;base64,${b64('font/alexandria-arabic-wght-normal.woff2')})}`;
/* نفس بيت الموقع برسم يكبر بلا تشويش */
const house = (d) => `<svg width="${d}" height="${d}" viewBox="0 0 200 200"><defs><linearGradient id="r" x2="0" y2="1"><stop stop-color="#F0622F"/><stop offset="1" stop-color="#D8322C"/></linearGradient><linearGradient id="w" x2="1" y2="1"><stop stop-color="#F6CFA6"/><stop offset="1" stop-color="#E4B082"/></linearGradient><linearGradient id="g" x2="0" y2="1"><stop stop-color="#7CD0FB"/><stop offset="1" stop-color="#2F9BE6"/></linearGradient></defs>
<rect x="37" y="22" width="24" height="60" rx="6" fill="#C98F55"/><path d="M30 92 100 34l70 58v78H30Z" fill="url(#w)"/><path d="M30 92 100 34l70 58v14L100 50 30 106Z" fill="#B9804F" opacity=".28"/>
<path d="M18 101 100 33l82 68" fill="none" stroke="url(#r)" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M50 170v-53a9 9 0 0 1 9-9h31a9 9 0 0 1 9 9v53Z" fill="#6B4338"/><circle cx="90" cy="142" r="3.600" fill="#E9B25F"/><rect x="116" y="108" width="36" height="35" rx="6" fill="url(#g)"/><path d="M134 108v35M116 125.500h36" stroke="#fff" stroke-width="3.500"/>
<rect x="12" y="166" width="176" height="17" rx="8.500" fill="#2FAE66"/></svg>`;
async function shot(file, w, h, body, bg) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<style>${font}*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;display:grid;place-items:center;overflow:hidden;${bg ? 'background:' + bg : ''}}svg{display:block}</style>${body}`);
  await p.evaluate(() => document.fonts.ready); mkdirSync(file.replace(/\/[^/]*$/, ''), { recursive: true }); await p.screenshot({ path: file, omitBackground: !bg }); await p.close();
}
const R = H + 'android/app/src/main/res/', I = H + 'ios/App/App/Assets.xcassets/', tile = (d, r) => `<div style="width:${d}px;height:${d}px;border-radius:${r};background:${SKY};display:grid;place-items:center">${house(d * 0.66)}</div>`;
for (const [n, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  await shot(`${R}mipmap-${n}/ic_launcher.png`, 48 * k, 48 * k, tile(48 * k, '22%'));
  await shot(`${R}mipmap-${n}/ic_launcher_round.png`, 48 * k, 48 * k, tile(48 * k, '50%'));
  await shot(`${R}mipmap-${n}/ic_launcher_foreground.png`, 108 * k, 108 * k, house(52 * k));
}
await shot(I + 'AppIcon.appiconset/AppIcon-512@2x.png', 1024, 1024, house(700), SKY);
for (const n of ['', '-1', '-2']) await shot(`${I}Splash.imageset/splash-2732x2732${n}.png`, 2732, 2732, house(520), '#CBE7FB');
await shot(H + 'store/icon-512.png', 512, 512, house(350), SKY);
await shot(H + 'store/feature-1024x500.png', 1024, 500, `<div style="display:flex;direction:rtl;align-items:center;gap:20px"><div style="font:800 64px/1.3 A;color:#14304F">أهلا<div style="font-weight:600;font-size:34px;margin-top:10px">أنت تقولها بالعربي<br>وحنا نفهمهم</div></div><img height="430" src="data:image/webp;base64,${b64('img/r-villa.webp')}"></div>`, '#CBE7FB');
/* صور شاشات المتجر: صفحات حقيقية من التطبيق */
if (process.argv[2] === 'screens') {
  const html = readFileSync(H + 'www/index.html', 'utf8');
  for (const [dir, w, h, s] of [['phone', 430, 932, 3], ['tablet', 1032, 1376, 2]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: s, locale: 'ar-SA', reducedMotion: 'reduce' }), p = await c.newPage(); await c.route('**/*', (r) => (r.request().url() === 'http://a.localhost/' ? r.fulfill({ contentType: 'text/html; charset=utf-8', body: html }) : r.request().url().startsWith('blob') ? r.continue() : r.abort())); await p.goto('http://a.localhost/'); await p.addStyleTag({ content: ':root{--safe-area-inset-top:26px}.fabs{display:none!important}' });
    const snap = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: `${H}store/${dir}/${n}.png` }); };
    await snap(1); await p.evaluate(() => ACT.start('villa')); await snap(2); await p.locator('.room[data-a=panel]').first().click(); await snap(3); await p.evaluate(() => { [...document.querySelectorAll('.sheet')].forEach((e) => e.close()); go('share', true); }); await snap(4); await p.evaluate(() => preview(cur(), 'hi')); await snap(5); await p.locator('.go').first().click(); await snap(6); await c.close();
  }
}
await b.close();
