/* يرسم أيقونة التطبيق وشاشة البدء وصور المتجر من شعار الموقع:  node art.mjs */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, rmSync, existsSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const H = new URL('.', import.meta.url).pathname, b = await chromium.launch();
const t = readFileSync(H + 'www/index.html', 'utf8'), g = await b.newPage();
await g.route('**/*', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: t })); await g.goto('http://x.localhost/');
const logo = await g.evaluate(() => document.querySelector('.brand svg').outerHTML);
const font = t.match(/@font-face\{font-family:KU;.*?\}/s)[0];
const BG = 'radial-gradient(circle at 50% 38%,#5d7d51,#3c5733 78%)';
async function shot(file, w, h, body, clear) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<style>${font}*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;display:grid;place-items:center;overflow:hidden;${clear ? '' : 'background:' + BG}}svg{display:block}</style>${body}`);
  await p.evaluate(() => document.fonts.ready); mkdirSync(file.replace(/\/[^/]*$/, ''), { recursive: true });
  await p.screenshot({ path: file, omitBackground: !!clear }); await p.close();
}
/* قرص ورقي خلف الشعار ليظهر الكتاب الأخضر على الخلفية الخضراء */
const mark = (d, k = 0.7) => `<div style="width:${d}px;height:${d}px;border-radius:50%;background:#f3f5e6;display:grid;place-items:center"><div style="width:${d * k}px;height:${d * k}px;margin-top:${-d * 0.03}px">${logo.replace('<svg', '<svg width="100%" height="100%"')}</div></div>`;
const R = H + 'android/app/src/main/res/';
for (const [n, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  await shot(`${R}mipmap-${n}/ic_launcher.png`, 48 * k, 48 * k, `<div style="width:100%;height:100%;border-radius:22%;background:${BG};display:grid;place-items:center">${mark(37 * k)}</div>`, 1);
  await shot(`${R}mipmap-${n}/ic_launcher_round.png`, 48 * k, 48 * k, `<div style="width:100%;height:100%;border-radius:50%;background:${BG};display:grid;place-items:center">${mark(36 * k)}</div>`, 1);
  await shot(`${R}mipmap-${n}/ic_launcher_foreground.png`, 108 * k, 108 * k, mark(58 * k), 1);
  /* أيقونة الإشعار: ورقتان بيضاوان على شفاف */
  await shot(`${R}drawable-${n}/ic_stat_leaf.png`, 24 * k, 24 * k, '<svg width="100%" height="100%" viewBox="4 6 40 40"><g fill="#fff"><path d="M24 24C23 13 15 8 7 9.500C8 19 15 25 24 24Z"/><path d="M24 30C25 19 33 14 41 15.500C40 25 33 31 24 30Z"/><path d="M22.400 22h3.200v21h-3.200z"/></g></svg>', 1);
}
const I = H + 'ios/App/App/Assets.xcassets/';
await shot(I + 'AppIcon.appiconset/AppIcon-512@2x.png', 1024, 1024, mark(770));
for (const n of ['', '-1', '-2']) await shot(`${I}Splash.imageset/splash-2732x2732${n}.png`, 2732, 2732, `<div style="position:absolute;inset:0;background:#26362b"></div><div style="position:relative">${mark(520)}</div>`);
await shot(H + 'store/icon-512.png', 512, 512, mark(385));
await shot(H + 'store/feature-1024x500.png', 1024, 500, `<div style="display:flex;direction:rtl;align-items:center;gap:56px">${mark(270)}<div style="font:700 84px/1.25 KU;color:#f6f8eb">عشر دقائق<br>مع القرآن<div style="font-size:36px;color:#eab65c;margin-top:14px">تتلوها وتفهمها وتعمل بها</div></div></div>`);
await b.close();
