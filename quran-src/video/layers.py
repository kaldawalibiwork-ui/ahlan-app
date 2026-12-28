"""python3 layers.py مجلد_الخرج: يرسم طبقات الفيلم، ويصوّر شاشات التطبيق الحقيقية من quran.html"""
import base64, io, os, subprocess, sys
import numpy as np
from PIL import Image, ImageFilter
D = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.abspath(sys.argv[1]); os.makedirs(OUT, exist_ok=True)
JS = r'''
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const [d,out]=process.argv.slice(2),b=await chromium.launch(),r=f=>fs.readFileSync(d+'/'+f,'utf8');
const src=r('../paint/brush.js').replace('const W=1200,H=800;','const W=1080,H=1920;')+r('../paint/scenes.js')+r('../paint/stories.js')+r('../paint/majlis.js')+'\n{'+r('layers.js')+'}';
const p=await b.newPage();p.on('pageerror',e=>console.error(e.message));await p.setContent('<script>'+src+'</script>');
const paint=(async()=>{for(const k of await p.evaluate(()=>keys))fs.writeFileSync(`${out}/${k}.png`,Buffer.from((await p.evaluate(k=>go(k),k)).split(',')[1],'base64'))})();
const html=r('../../quran.html').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,'').replace(/applyMode\(\);draw\(\);\n\}\n<\/script>/,m=>'window.__e=s=>eval(s);'+m);
const g=await(await b.newContext({viewport:{width:390,height:800},deviceScaleFactor:2,reducedMotion:'reduce'})).newPage();await g.goto('file://'+d+'/../../security/check.py').catch(()=>{});await g.setContent(html);
await g.addStyleTag({content:'*{animation:none!important;transition:none!important}'});
const e=s=>g.evaluate(s=>__e(s),s),shot=async n=>{await g.waitForTimeout(250);await g.screenshot({path:`${out}/app-${n}.png`})};
await e("S.seen=true;S.min=10;S.mode='day';applyMode();0");
await e("(()=>{const i=L.findIndex(l=>l.id==='94-1');for(let j=0;j<i;j++)0;open(i)})()");
for(const [n,st,c] of [['read',1,0],['und',2,0],['nzl',4,0],['tdb',4,1],['hfz',6,0],['act',7,0]]){if(n==='nzl')await e("ses=null;open(L.findIndex(l=>l.id==='93-1'));0");if(n==='tdb')await e("ses=null;open(L.findIndex(l=>l.id==='94-1'));0");await e(`ses.rn=0;ses.step=${st};ses.c=${c};draw();0`);await g.evaluate(()=>scrollTo(0,0));if(n==='hfz')await g.locator('[data-lvl="2"]').click().catch(()=>{});await shot(n)}
fs.writeFileSync(out+'/svg.json',JSON.stringify(await e("({g:[0,1,2,3,4,5].map(s=>plant(s,3)),w:[0,1,2,3,4,5,6].map(k=>plant(5,k)),i:Object.fromEntries(['brand','read','und','tdb','hfz','act'].map(k=>[k,ART[k]]))})")));
await e("ses=null;tab='today';S.prog=null;draw();0");await g.evaluate(()=>scrollTo(0,0));await shot('today');
await e("panel();0");await shot('goal');fs.writeFileSync(out+'/goal.json',JSON.stringify(await g.evaluate(()=>{const b=document.querySelector('dialog [data-min="10"]').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})));
await paint;await b.close()})()'''
open(OUT + '/r.js', 'w').write(JS)
subprocess.run(['node', OUT + '/r.js', D, OUT], check=True)
rng = np.random.default_rng(7); Hh, Ww = 1920, 1080
base = rng.normal(0, 1, (Hh, Ww))
soft = lambda r: np.asarray(Image.fromarray(((base * 40) + 128).clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), float) - 128
nm = lambda a: a / a.std()
paper = nm(soft(1.2)) * 1.6 + nm(soft(5)) * 1.8
dx, dy = nm(soft(7)), nm(np.roll(soft(7), 311, 1)[::-1]); yy, xx = np.mgrid[0:Hh, 0:Ww]
ix = ((yy + dy).round().clip(0, Hh - 1).astype(int), (xx + dx).round().clip(0, Ww - 1).astype(int))
for f in sorted(os.listdir(OUT)):
    if not f.endswith('.png') or f.startswith('app-') or f.startswith('t-'): continue
    a = np.asarray(Image.open(f'{OUT}/{f}').convert('RGBA'), float)[ix]
    a[..., :3] += paper[..., None]
    Image.fromarray(a.clip(0, 255).astype('uint8')).save(f'{OUT}/{f}', compress_level=1)
print(sorted(x for x in os.listdir(OUT) if x.endswith('.png')))
