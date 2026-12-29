"""يرسم لوحات البرنامج: python3 render.py [اسم …]. يكتب ../../quran-pics/<اسم>.webp"""
import base64, io, json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageFilter
D = os.path.dirname(os.path.abspath(__file__))
JS = r'''
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch(),d=process.argv[2],want=process.argv.slice(3);
const src=fs.readFileSync(d+'/brush.js','utf8')+fs.readFileSync(d+'/scenes.js','utf8')+fs.readFileSync(d+'/stories.js','utf8')+fs.readFileSync(d+'/majlis.js','utf8')+fs.readdirSync(d).filter(f=>/^batch.*\.js$/.test(f)).sort().map(f=>fs.readFileSync(d+'/'+f,'utf8')).join('\n')+';window.go=k=>{const c=document.createElement("canvas");c.width=W;c.height=H;X=c.getContext("2d");sd=[...k].reduce((a,x)=>a*31+x.charCodeAt(0)|0,7)&0xffffff|1;S[k]();return c.toDataURL("image/png")};window.keys=Object.keys(S)';
const n=4,pg=await Promise.all([...Array(n)].map(async()=>{const p=await b.newPage();p.on('pageerror',e=>console.error(e.message));await p.setContent('<script>'+src+'</script>');return p}));
const ks=want.length?want:(await pg[0].evaluate(()=>keys)).filter(k=>k!=='scale');
await Promise.all(pg.map(async(p,i)=>{for(let j=i;j<ks.length;j+=n){try{fs.writeFileSync(process.env.OUT+'/'+ks[j]+'.png',Buffer.from((await p.evaluate(k=>go(k),ks[j])).split(',')[1],'base64'))}catch(e){console.error(ks[j],e.message.split('\n')[0])}}}));await b.close()})()'''
os.makedirs(os.path.join(D, '..', '..', 'quran-pics'), exist_ok=True)
out = os.environ.setdefault('OUT', '/tmp/quran-paint')
os.makedirs(out, exist_ok=True)
for f in os.listdir(out): os.remove(os.path.join(out, f))
open(out + '.js', 'w').write(JS)
subprocess.run(['node', out + '.js', D, *sys.argv[1:]], check=True)
rng = np.random.default_rng(7)
base = rng.normal(0, 1, (800, 1200))
soft = lambda r: np.asarray(Image.fromarray(((base * 40) + 128).clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), float) - 128
paper = soft(1.2) / soft(1.2).std() * 1.6 + soft(5) / soft(5).std() * 1.8
dx, dy = soft(7), np.roll(soft(7), 311, 1)[::-1]
yy, xx = np.mgrid[0:800, 0:1200]
warp = lambda q: ((yy + dy / dy.std() * q).round().clip(0, 799).astype(int), (xx + dx / dx.std() * q).round().clip(0, 1199).astype(int))
total = 0
for f in sorted(os.listdir(out)):
    a = np.asarray(Image.open(os.path.join(out, f)).convert('RGB').filter(ImageFilter.MedianFilter(5)), float)
    a = a[warp(1.0)] + paper[..., None]          # حواف مرسومة باليد وملمس ورق
    im = Image.fromarray(a.clip(0, 255).astype('uint8')).resize((960, 640), Image.LANCZOS)
    p = os.path.join(D, '..', '..', 'quran-pics', f[:-4] + '.webp')
    im.save(p, quality=74, method=6)
    total += os.path.getsize(p)
print(len(os.listdir(out)), total // 1024, 'KB')
