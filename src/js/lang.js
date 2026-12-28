/* =====================================================================
   الترجمة: عبارات مراجعة أولا، ثم توضيح اللهجة، ثم ترجمة الجملة كاملة
   ===================================================================== */
const SAP=[['ما عليك امر','من فضلك'],['ما عليك أمر','من فضلك'],['لو سمحتي','من فضلك'],['لا هنتي','من فضلك'],['الله يعافيك','من فضلك'],['على طول','فورا'],['غرفة الضيوف','غرفة استقبال الضيوف'],['طقم الضيافة','أواني تقديم الضيافة'],['شوي شوي','بهدوء']];
const SAD={عيال:'أطفال',بزران:'أطفال',بزر:'طفل',ورعان:'أطفال',مواعين:'أطباق',صحون:'أطباق',حوش:'فناء',كنب:'أرائك',كنبة:'أريكة',شراشف:'ملاءات السرير',ملايات:'ملاءات السرير',مفارش:'ملاءات السرير',دولاب:'خزانة',دواليب:'خزائن',زبالة:'قمامة',فوط:'مناشف',مقاضي:'مشتريات',دوام:'عمل',جوال:'هاتف',موية:'ماء',مويه:'ماء',دلة:'إبريق القهوة',فناجيل:'فناجين القهوة',دريشة:'نافذة',شبابيك:'نوافذ',مخدات:'وسائد',سطل:'دلو',كراتين:'صناديق',كلوركس:'مبيض الغسيل',بقالة:'متجر',عقب:'بعد',بكرة:'غدا',بكره:'غدا',الحين:'الآن',دحين:'الآن',هالحين:'الآن',ليش:'لماذا',وش:'ما',ايش:'ما',وين:'أين',ابغى:'أريد',ابغا:'أريد',أبغى:'أريد',ابي:'أريد',أبي:'أريد',ابيك:'أريدك أن',أبغاك:'أريدك أن',ابغاك:'أريدك أن',تبين:'هل تريدين',تبغين:'هل تريدين',مو:'ليس',مب:'ليس',مافي:'لا يوجد',مافيه:'لا يوجد',شوي:'قليلا',كويس:'جيد',خلاص:'انتهى',روحي:'اذهبي',جيبي:'أحضري',جيب:'أحضر',شيلي:'أزيلي',شيل:'أزل',حطي:'ضعي',حط:'ضع',سوي:'أعدي',طفي:'أطفئي',سكري:'أغلقي',صكي:'أغلقي',فكي:'افتحي',نشفي:'جففي',لمي:'اجمعي',كبي:'تخلصي من',ضبطي:'رتبي',عدلي:'رتبي',قومي:'استيقظي',لاتنسين:'لا تنسي',تنسين:'تنسي',اللي:'التي',عشان:'لكي',علشان:'لكي',برا:'في الخارج',داخل:'في الداخل'};
function smartAr(x){
  let s=String(x).replace(/[\u064B-\u0652\u0640]/g,'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g,' ').trim();
  SAP.forEach(a=>{s=s.split(a[0]).join(a[1]);});
  s=s.replace(/(^|\s)(و?)(?:ال)?حمامات(?=\s|$|[،,.])/g,'$1$2دورات المياه').replace(/(^|\s)(و?)الحمام(?=\s|$|[،,.])/g,'$1$2دورة المياه').replace(/(^|\s)(و?)للحمام(?=\s|$|[،,.])/g,'$1$2لدورة المياه');
  s=s.replace(/(^|\s)ودي(?=\s+ال)/g,'$1خذي').replace(/(^|\s)ود(?=\s+ال)/g,'$1خذ');
  const ve=/^(روحي|جيبي?|شيلي?|حطي?|سوي|طفي|سكري|صكي|فكي|نشفي|لمي|كبي|ضبطي|عدلي|قومي|تبين|تبغين|تنسين|مو|مب|وش|ايش|وين|ليش|عقب|شوي|داخل|برا|اللي|عشان|علشان|خلاص)$/,at=k=>Object.prototype.hasOwnProperty.call(SAD,k)?SAD[k]:null;
  return s.replace(/[\u0621-\u064A]+/g,w=>{
    if(at(w))return at(w);let m;
    if((m=w.match(/^و(.{2,})$/))&&at(m[1]))return 'و'+at(m[1]);
    if((m=w.match(/^(و?)لل(.{2,})$/))&&at(m[2]))return m[1]+'لل'+at(m[2]);
    if((m=w.match(/^(و?[بكف]?)ال(.{2,})$/))&&at(m[2])&&!ve.test(m[2])){const v=at(m[2]),i=v.indexOf(' ');return m[1]+(i>0?v:'ال'+v);}
    return w;});
}
function trNorm(x){return String(x||'').toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[.؟?!।።،,]/g,' ').replace(/\s+/g,' ').trim();}
const srcLang = t => (/[ٹڈڑںے]/.test(t) ? 'ur' : /[\u0600-\u06FF]/.test(t) ? 'ar' : /[\u0980-\u09FF]/.test(t) ? 'bn' : /[\u0900-\u097F]/.test(t) ? 'hi' : /[\u1200-\u137F]/.test(t) ? 'am' : 'en');
let phraseMap = null;
function trPhrase(x, to, from) {
  if (!phraseMap) {
    phraseMap = {};
    const put = a => { const s = a.slice(-6); LANGS.forEach(l => { const k = trNorm(tr(s, l)); if (k && !phraseMap[l + '|' + k]) phraseMap[l + '|' + k] = s; }); };
    PHRASES.f.concat(PHRASES.w).forEach(put); Object.values(TASKS).forEach(r => r.forEach(put));
    ['people', 'items', 'spots'].forEach(g => Object.values(KNOW[g]).forEach(put));
  }
  const s = phraseMap[from + '|' + trNorm(x)]; return s ? tr(s, to) : null;
}
const TRC = {};
async function getJSON(u) { const c = new AbortController(), t = setTimeout(() => c.abort(), 8000); try { const q = await fetch(u, { signal: c.signal }); return q.ok ? await q.json() : null; } catch (e) { return null; } finally { clearTimeout(t); } }
async function trWeb(text, to, from) {
  const k = from + '>' + to + '|' + text; if (TRC[k]) return TRC[k];
  if (API && TRC.srv) { try { const q = await fetch(API + '/t', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: text, from, to }) }); if (q.ok) { const o = (await q.json()).t; if (o) return (TRC[k] = o); } } catch (e) { /* نكمل بالبديل */ } }
  const g = await getJSON('https://translate.googleapis.com/translate_a/single?client=gtx&sl=' + from + '&tl=' + to + '&dt=t&q=' + encodeURIComponent(text));
  let o = g && g[0] ? g[0].map(x => (x && x[0]) || '').join('').trim() : '';
  if (!o) {
    const mm = async (x, a, b) => { const d = await getJSON('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(x) + '&langpair=' + a + '|' + b), v = d && d.responseData && d.responseData.translatedText; return v && !/MYMEMORY WARNING|INVALID/i.test(v) ? v.trim() : ''; };
    if (from !== 'en' && to !== 'en') { const en = await mm(text, from, 'en'); o = en && await mm(en, 'en', to); } else o = await mm(text, from, to);
  }
  if (o) TRC[k] = o; return o || null;
}
async function translate(text, to, from) {
  text = String(text || '').trim(); if (!text) return null; from = from || srcLang(text); if (from === to) return text;
  const ready = trPhrase(text, to, from); if (ready) return ready;
  const q = from === 'ar' ? smartAr(text) : text, parts = [];
  (q.match(/[^.؟?!।።\n]+[.؟?!।።\n]*/g) || [q]).forEach(s => { while (s.length > 420) { let c = s.lastIndexOf(' ', 420); if (c < 200) c = 420; parts.push(s.slice(0, c)); s = s.slice(c); } const l = parts.length - 1; if (l >= 0 && parts[l].length + s.length < 420) parts[l] += s; else parts.push(s); });
  const out = await Promise.all(parts.map(s => trWeb(s, to, from)));
  return out.every(Boolean) ? out.join(' ').trim() : null;
}
/* يترجم اللغات الناقصة فقط. وما لم يترجم يترجمه جهاز العامل عند العرض */
async function translateAll(text, have) {
  const from = srcLang(text), o = Object.assign({}, have); o[from] = text;
  await Promise.all(LANGS.filter(l => l !== from && !o[l]).map(async l => { const x = await translate(text, l, from).catch(() => null); if (x) o[l] = x; }));
  return Object.keys(o).length > 1 ? o : null;
}
/* يترجم كل ما كتبه المالك بيده قبل الإرسال */
async function translateProfile(p) {
  const jobs = [], less = m => LANGS.some(l => !m[l]); let n0 = 0; const U = p.units || {};
  ['home', 'schedule', 'appliances', 'products', 'rules', 'offdays', 'driver', 'driverRules', 'hospitality'].map(k => p[k]).concat(U.driver ? [U.driver.driver, U.driver.driverRules] : [], U.office ? [U.office.hospitality] : []).forEach(x => { const n = x && String(x.notes || '').trim(); if (!n) return; const h = x.notesI18n && x.notesI18n._src === n ? x.notesI18n : null; if (!h || less(h)) jobs.push(translateAll(n, h).then(o => { if (o && (!h || Object.keys(o).length > Object.keys(h).length)) { o._src = n; x.notesI18n = o; n0++; } })); });
  [p].concat(Object.values(U)).forEach(({ tasks: k }) => { if (k) Object.keys(k.custom).forEach(r => (k.custom[r] || []).forEach(t => { const m = k.customI18n[r] = k.customI18n[r] || {}; if (!m[t] || less(m[t])) jobs.push(translateAll(t, m[t]).then(o => { if (o && Object.keys(o).length > Object.keys(m[t] || {}).length) { m[t] = o; n0++; } })); })); });
  if (jobs.length) { await Promise.all(jobs); if (n0 && S.profiles.includes(p)) save(); }
  return p;
}

/* =====================================================================
   الصوت: أفضل صوت مثبت، والضغطة الثانية أبطأ
   ===================================================================== */
const VOICE = { ar: 'ar-SA', en: 'en-US', hi: 'hi-IN', am: 'am-ET', tl: 'fil-PH', id: 'id-ID', bn: 'bn-BD', ur: 'ur-PK', sw: 'sw-KE' };
function pickVoice(l) {
  const v = VOICE[l] || 'en-US', c = v.split('-')[0], all = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
  const ok = all.filter(x => { const a = x.lang.replace('_', '-').toLowerCase().split('-')[0]; return a === c || (c === 'fil' && a === 'tl') || (c === 'id' && a === 'in'); });
  const sc = x => (x.lang.replace('_', '-') === v ? 2 : 0) + (/natural|neural|premium|enhanced|siri/i.test(x.name) ? 5 : 0) + (/google|online/i.test(x.name) ? 3 : 0) - (/compact|espeak/i.test(x.name) ? 4 : 0);
  return { any: all.length > 0, v: ok.sort((a, b) => sc(b) - sc(a))[0] || null };
}
const SP = { id: 0, last: {}, told: {} };
function speak(text, l, btn, done) {
  const end = () => { if (btn) btn.classList.remove('playing'); if (done) done(); }, sy = window.speechSynthesis, ui = document.body.dataset.page === 'worker' ? l : S.lang;
  text = String(text || '').trim(); if (!text) return end();
  if (!sy) { toast(w('novoice', ui)); return end(); }
  const pv = pickVoice(l); sy.cancel(); document.querySelectorAll('.playing').forEach(b => { if (!('mic' in b.dataset)) b.classList.remove('playing'); });
  if (pv.any && !pv.v) { if (btn || !SP.told[l] || Date.now() - SP.told[l] > 30000) { SP.told[l] = Date.now(); toast(w('novoice', ui)); } return end(); }
  const slow = SP.last.t === text && Date.now() - SP.last.at < 9000 && !SP.last.slow, id = ++SP.id; SP.last = { t: text, at: Date.now(), slow };
  const parts = (text.match(/[^.؟?!।።\n]+[.؟?!।።\n]*/g) || [text]).map(x => x.trim()).filter(Boolean); if (btn) btn.classList.add('playing');
  parts.forEach((x, i) => { const u = new SpeechSynthesisUtterance(x); u.lang = VOICE[l] || 'en-US'; if (pv.v) u.voice = pv.v; u.rate = slow ? 0.6 : 0.92; if (i === parts.length - 1) u.onend = u.onerror = () => { if (SP.id === id) end(); else if (btn) btn.classList.remove('playing'); }; sy.speak(u); });
}
const hush = () => { if (window.speechSynthesis) speechSynthesis.cancel(); };
ACT.say = (v, b) => speak(v || b.dataset.t, b.dataset.l || S.wl, b);
const hearBtn = (t, l, c) => '<button type="button" class="hear ' + (c || '') + '" data-a="say" data-t="' + esc(t) + '" data-l="' + l + '" aria-label="' + esc(w('listen', l)) + '">' + UIC.hear + '</button>';

/* =====================================================================
   المحادثة عن بعد: رسائل مشفرة، والمفتاح داخل ملف البيت فقط
   ===================================================================== */
const RELAY = 'https://ntfy.sh', LV = {};
function lvCan(){return !!(window.crypto&&crypto.subtle&&window.EventSource&&window.WebSocket);}
function lvB(a){let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray?a.subarray(i,i+8192):a.slice(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function lvU(s){return Uint8Array.from(atob(String(s).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));}
function lvNew(){return lvB(crypto.getRandomValues(new Uint8Array(16)));}
async function lvOpen(code){
  if(LV[code])return LV[code].ready;const c=LV[code]={log:[],seen:{},on:null,up:false,unread:0};
  c.ready=(async()=>{const raw=lvU(code),h=new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array([...raw,97])));
    c.topic='ahl'+Array.from(h.slice(0,16)).map(b=>('0'+b.toString(16)).slice(-2)).join('');c.key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
    try{const s=JSON.parse(localStorage.getItem('ahlan_ch_'+c.topic));if(s){c.log=s.log||[];c.last=s.last;c.log.forEach(m=>c.seen[m.id]=1);}}catch(e){}
    return c;})();
  return c.ready;
}
function lvSave(c){try{localStorage.setItem('ahlan_ch_'+c.topic,JSON.stringify({log:c.log.slice(-80),last:c.last}));}catch(e){}}
async function lvPost(c,m){
  const enc=async to=>{const iv=crypto.getRandomValues(new Uint8Array(12)),d=new TextEncoder().encode(JSON.stringify({id:m.id,s:m.s,q:m.q,from:m.from,fl:m.fl,to:to,tl:m.tl,t:m.t})),e=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},c.key,d)),all=new Uint8Array(12+e.length);
  all.set(iv);all.set(e,12);return lvB(all);};
  let b=await enc(m.to);if(API)return lvSend(c,b);if(b.length>3900)b=await enc('');const r=await fetch(RELAY+'/'+c.topic,{method:'POST',body:b});if(!r.ok)throw new Error('relay '+r.status);
}
async function lvWatch(code,side){
  if(!lvCan()||!code)return null;let c;try{c=await lvOpen(code);}catch(e){delete LV[code];return null;}c.side=side;if(c.es)return c;if(API){lvSock(c);return c;}
  const es=c.es=new EventSource(RELAY+'/'+c.topic+'/sse?since='+(c.last||'12h')),st=v=>{if(c.up!==v){c.up=v;if(c.on)c.on();}};
  es.onopen=()=>st(true);es.onerror=()=>st(false);
  es.onmessage=ev=>{try{const n=JSON.parse(ev.data);if(n.event==='message')lvGot(c,n.message,n.id);}catch(e){}};
  return c;
}
/* خادمنا: قناة مفتوحة واحدة، وتعود وحدها إذا انقطعت */
function lvSock(c){
  const s=c.es=new WebSocket(API.replace(/^http/,'ws')+'/c/'+c.topic.slice(3)+'?s='+(+c.last||0)),st=v=>{if(c.up!==v){c.up=v;if(c.on)c.on();}};let k=0;
  s.onopen=()=>{c.tries=0;st(true);k=setInterval(()=>{try{s.send('p');}catch(e){}},45000);};
  s.onmessage=ev=>{if(ev.data==='p')return;try{const n=JSON.parse(ev.data);if(c.wait&&c.wait[n.m]){c.wait[n.m]();delete c.wait[n.m];}lvGot(c,n.m,n.i);}catch(e){}};
  s.onclose=()=>{clearInterval(k);st(false);c.es=null;c.tries=(c.tries||0)+1;setTimeout(()=>{if(!c.es)lvSock(c);},Math.min(30000,800*2**c.tries));};
}
function lvSend(c,b){return new Promise((ok,no)=>{const s=c.es;if(!s||s.readyState!==1)return no(new Error('off'));c.wait=c.wait||{};c.wait[b]=ok;s.send(b);setTimeout(()=>{if(c.wait[b]){delete c.wait[b];no(new Error('late'));}},8000);});}
async function lvGot(c,msg,mid){
  const side=c.side;try{const a=lvU(msg),m=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},c.key,a.slice(12))));
    c.last=mid;if(typeof m.id!=='string'||c.seen[m.id]||(m.s!=='f'&&m.s!=='w')||!LANGS.includes(m.fl)||!LANGS.includes(m.tl)){lvSave(c);return;}
    c.seen[m.id]=1;c.log.push({id:m.id,s:m.s,q:Number.isInteger(m.q)?m.q:null,from:String(m.from||'').slice(0,400),fl:m.fl,to:String(m.to||'').slice(0,600),tl:m.tl,t:+m.t||Date.now(),ok:1});c.log.sort((x,y)=>x.t-y.t);lvSave(c);
    if(m.s!==c.side){if(c.on)c.on(m);else{c.unread++;document.body.classList.add('chnew');toast(tr(['وصلتك رسالة في المحادثة','New message in the chat','नया संदेश आया है','አዲስ መልእክት ደርሷል','May bagong mensahe','Ada pesan baru'],side==='w'?S.wl:S.lang));}}else if(c.on)c.on();
  }catch(e){}
}
