/* FROM=ثانية node render.js مجلد fps [ثوانٍ…]: يصوّر الفيلم إطارا إطارا في أربع نوافذ */
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const [d,fps,...ts]=process.argv.slice(2);fs.copyFileSync(__dirname+'/film.html',d+'/film.html');fs.mkdirSync(d+'/f',{recursive:true});
const b=await chromium.launch(),n=4,dur=JSON.parse(fs.readFileSync(d+'/data.js','utf8').slice(11).replace(/;\s*$/,'')).dur,N=ts.length||Math.round(dur*fps);
await Promise.all([...Array(n)].map(async(_,k)=>{const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.error(e.message));await p.goto('file://'+d+'/film.html');await p.evaluate(()=>ready);
for(let i=k+n*Math.floor((process.env.FROM||0)*fps/n);i<N;i+=n){await p.evaluate(t=>seek(t),ts.length?+ts[i]:i/fps);await p.screenshot({path:ts.length?`${d}/t-${String(i).padStart(2,0)}.jpg`:`${d}/f/${String(i).padStart(4,0)}.jpg`,type:'jpeg',quality:ts.length?70:95})}}));await b.close()})()
