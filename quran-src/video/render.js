/* FROM=ثانية node render.js مجلد_مطلق fps [ثوانٍ…]: يصوّر الفيلم إطارا إطارا في أربع نوافذ.
   في لحظات الحركة السريعة تُصوَّر ثماني لقطات للإطار الواحد (0001_0…7) ثم يدمجها blur.py فتظهر ضبابية حركة طبيعية */
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const [d,fps,...ts]=process.argv.slice(2);fs.copyFileSync(__dirname+'/film.html',d+'/film.html');fs.rmSync(d+'/f',{recursive:true,force:true});fs.mkdirSync(d+'/f');
const D=JSON.parse(fs.readFileSync(d+'/data.js','utf8').slice(11).replace(/;\s*$/,'')),fast=t=>t<D.w[0][2]+.2||D.cues.slice(1,6).some(c=>Math.abs(t-c[0]+.12)<.44),job=[];
if(ts.length)ts.forEach((t,i)=>job.push([+t,`${d}/t-${String(i).padStart(2,0)}.jpg`]));else for(let i=Math.round((process.env.FROM||0)*fps);i<D.dur*fps;i++){const n=String(i).padStart(4,0),t=i/fps;if(fast(t))for(let k=0;k<8;k++)job.push([t+k/8*.6/fps,`${d}/f/${n}_${k}.jpg`]);else job.push([t,`${d}/f/${n}.jpg`])}
const b=await chromium.launch();let j=0;await Promise.all([0,1,2,3].map(async()=>{const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.error(e.message));await p.goto('file://'+d+'/film.html');await p.evaluate(()=>ready);
while(j<job.length){const [t,path]=job[j++];await p.evaluate(t=>seek(t),t);await p.screenshot({path,type:'jpeg',quality:ts.length?70:95})}}));await b.close()})()
