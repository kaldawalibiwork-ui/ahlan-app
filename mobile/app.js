/* ——— نسخة التطبيق: تذكير يومي، ونسخة ثانية من التقدم، وزر الرجوع، وحواف الشاشة ——— */
const Cap=window.Capacitor,nat=!!Cap?.isNativePlatform?.(),call=(p,m,o={})=>nat?Cap.nativePromise(p,m,o):Promise.reject(new Error('web'));
const quietly=p=>p.catch(()=>null);

/* التقدم يُحفظ مرتين: في الصفحة، وفي ذاكرة الجهاز. النظام قد يمسح الأولى إذا ضاقت المساحة */
let mt=0,remSig='';
const mirror=()=>{clearTimeout(mt);mt=setTimeout(()=>quietly(call('Preferences','set',{key:KEY,value:JSON.stringify(S)})),400)};
const save0=save;
save=()=>{save0();mirror();planRem()};
async function restore(){
  const r=await quietly(call('Preferences','get',{key:KEY}));if(!r?.value)return;
  try{const o=JSON.parse(r.value);if(valid(o)&&(o.at||0)>(S.at||0)){S=tidy(o);try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}applyMode();if(!ses)draw()}}catch(e){}
}

/* التذكير: ثلاثون يومًا مقبلة تتجدد عند كل فتح، ولا يأتي في يوم أتممت درسه */
const REMT={'بعد الفجر':'05:30','بعد الظهر':'12:45','بعد العصر':'16:00','بعد المغرب':'18:45','بعد العشاء':'20:30','قبل النوم':'22:00'};
const REMX=['درس اليوم ينتظرك. عشر دقائق تكفي.','آيات قليلة اليوم، تتلوها وتفهمها وتعمل بها.','أرض اليوم تنتظر بذرتها.','أحب الأعمال أدومها وإن قل. نكمل اليوم؟','موعدك مع القرآن الآن.'];
const remT=()=>/^([01]\d|2[0-3]):[0-5]\d$/.test(S.remT)?S.remT:REMT[S.when]||'20:30';
/* الموعد كائن تاريخ لا نص: الآيفون يعد النص بلا موعد، فيرسل التذكيرات كلها فورًا */
const remList=(now=new Date())=>{const [h,m]=remT().split(':').map(Number),out=[];
  for(let i=0;out.length<30&&i<32;i++){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i,h,m);
    if(d<=now||i===0&&doneToday())continue;
    out.push({id:1001+out.length,title:'عشر دقائق مع القرآن',body:REMX[(d.getDate()+d.getMonth())%REMX.length],isExactNotification:false,schedule:{at:d,allowWhileIdle:true}})}
  return out};
let remBusy=Promise.resolve();
function planRem(force){if(!nat)return remBusy;
  const s=[!!S.rem,remT(),day(),doneToday()].join();if(s===remSig&&!force)return remBusy;remSig=s;
  return remBusy=remBusy.then(async()=>{
    const p=await call('LocalNotifications','getPending'),old=p.notifications.map(n=>({id:n.id}));
    if(old.length)await call('LocalNotifications','cancel',{notifications:old});
    if(S.rem)await call('LocalNotifications','schedule',{notifications:remList()});
  }).catch(()=>{remSig=''})}
let remMsg='';
async function setRem(on){remMsg='';
  if(on){const r=await quietly(call('LocalNotifications','requestPermissions'));
    if(r?.display!=='granted'){on=false;remMsg='الإشعارات موقوفة لهذا التطبيق. فعّلها من إعدادات الجهاز، ثم عد وفعّل التذكير هنا.'}}
  S.rem=on;save();await planRem(true)}
const remBox=()=>`<div class="rem st" style="gap:8px"><label class="row" style="flex-wrap:nowrap"><input type="checkbox" id="rem" ${S.rem?'checked':''}><span>ذكّرني بالدرس كل يوم</span></label>${S.rem?`<div class="row sb"><label for="remt">وقت التذكير</label><input type="time" id="remt" value="${remT()}"></div>`:''}<p class="mute" role="status">${remMsg||'لا يأتيك في اليوم الذي أتممت درسه.'}</p></div>`;
const panel0=panel;
panel=()=>{panel0();const y=dlg.scrollTop;dlg.querySelector('#when').closest('.row').insertAdjacentHTML('afterend',remBox());dlg.scrollTop=y};
const redrawRem=()=>{const e=dlg.querySelector('.rem');if(e)e.outerHTML=remBox()};
dlg.addEventListener('change',async e=>{const t=e.target;
  if(t.id==='rem'){await setRem(t.checked);redrawRem();dlg.querySelector('#rem')?.focus({preventScroll:true})}
  if(t.id==='remt'&&t.value){S.remT=t.value;save()}
  if(t.id==='when'){delete S.remT;save();redrawRem()}});
dlg.addEventListener('close',()=>{remMsg=''});

/* بعد أول درس نعرض التذكير مرة واحدة */
function askRem(){if(!nat||S.remAsk||S.rem)return;S.remAsk=1;save();
  dlg.innerHTML=`<div class="st mid"><h2>هل نذكّرك غدًا؟</h2><p>أحب الأعمال أدومها. نرسل لك تذكيرًا واحدًا في اليوم، ولا يأتيك في يوم أتممت درسه.</p><div class="row sb"><label for="remt">الوقت</label><input type="time" id="remt" value="${remT()}" class="rt"></div><button class="go wide" data-remon>ذكّرني</button><button class="b wide" data-close>ليس الآن</button></div>`;dlg.classList.add('rem');dlg.showModal()}
dlg.addEventListener('close',()=>dlg.classList.remove('rem'));
dlg.addEventListener('click',async e=>{if(!e.target.closest('[data-remon]'))return;e.stopImmediatePropagation();await setRem(true);if(remMsg){const m=remMsg;panel();dlg.querySelector('.rem p').textContent=m;dlg.querySelector('.rem').scrollIntoView({block:'center'})}else dlg.close()},true);
app.addEventListener('click',e=>{const b=e.target.closest('[data-exit]');if(b&&!ses&&nDone()&&doneToday())askRem()});

/* زر الرجوع في أندرويد: يغلق ما هو مفتوح، ثم يعود إلى اليوم، ثم يخرج */
function goBack(){
  if(dlg.open)return dlg.close();
  const hit=s=>{const b=app.querySelector(s);if(!b||b.disabled)return false;b.click();return true};
  if(ses){if(ses.step>7||!hit('[data-back]'))hit('[data-exit]');return}
  if(tl)return void hit('[data-tlx]');
  if(rv)return void(hit('[data-rvx]')||(rv=null,draw()));
  if(pick){pick=0;setRoll(0);return draw()}
  if(quiet)return void hit('[data-quiet=""]');
  if(tab!=='today'){tab='today';stop();setRoll(0);tick='';scrollTo(0,0);return draw()}
  return quietly(call('App','minimizeApp'))}

/* لون شريط الحالة: فاتح فوق اللوحات، وبلون الورق عند التمرير */
const sb=document.createElement('div');sb.id='sbar';document.body.append(sb);let sbS='';
const scr=matchMedia('(prefers-color-scheme:dark)');
/* محرك أندرويد قبل 140 لا يصل إلى حواف الشاشة، فيبقى الشريطان بلون التطبيق الداكن وأيقوناتهما فاتحة */
const droid=Cap?.getPlatform?.()==='android',framed=droid&&+(/Chrome\/(\d+)/.exec(navigator.userAgent)?.[1]||0)<140;
function bars(){if(framed){if(!sbS){sbS='DARK';quietly(call('SystemBars','setStyle',{style:'DARK'}))}return}
  const dark=mode()==='dark'||mode()==='night'||mode()==='auto'&&scr.matches,h=app.querySelector('.hero,.stage'),over=h&&!app.querySelector('.les>.top')&&h.getBoundingClientRect().bottom>60;
  sb.classList.toggle('on',!over);const s=over||dark?'DARK':'LIGHT';if(s!==sbS){sbS=s;quietly(call('SystemBars','setStyle',{style:s,bar:'StatusBar'}))}
  /* الآيفون لا يميز بين الشريطين، فالأمر الثاني يلغي الأول */
  const n=dark?'DARK':'LIGHT';if(droid&&n!==bars.n){bars.n=n;quietly(call('SystemBars','setStyle',{style:n,bar:'NavigationBar'}))}}
addEventListener('scroll',bars,{passive:true});scr.addEventListener?.('change',bars);
new MutationObserver(()=>requestAnimationFrame(bars)).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['data-mode']});

/* العودة إلى التطبيق: يوم جديد يعني درسًا جديدًا */
let seenDay=day();
const wake=()=>{if(document.hidden){stop();setRoll(0);quietly(call('Preferences','set',{key:KEY,value:JSON.stringify(S)}));return}
  applyMode();planRem();if(day()!==seenDay){seenDay=day();if(!ses&&!tl&&!rv)draw()}};
document.addEventListener('visibilitychange',wake);
if(nat){
  Cap.addListener('App','backButton',goBack);
  Cap.addListener('LocalNotifications','localNotificationActionPerformed',()=>{if(!ses){tab='today';tl=null;rv=null;draw()}});
  /* شاشة البداية تنتظر استعادة التقدم وحدها، لا جدولة التذكير */
  restore().finally(()=>quietly(call('SplashScreen','hide'))).then(()=>planRem());
}
window.__app={get S(){return S},remList,goBack,panel,nat};
