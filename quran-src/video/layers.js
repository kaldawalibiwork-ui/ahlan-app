/* طبقات الفيلم: لوحات طولية 1080×1920 بمحرك الرسم نفسه، كل طبقة شفافة لتتحرك وحدها */
const ground=(y,cs,s,o={})=>ridge(y,o.amp||26,cs,s,{hz:.25,n:150,...o});
const L={
night(){wash('night',1750);X.save();X.globalAlpha=.55;X.fillStyle=lg(0,1100,['#0c1e40','#0c1e4000']);X.fillRect(0,0,W,1100);X.restore();stars(320,1250);cres(880,215,62)},
dawn(){wash('dawn',1500);sun(770,820,70);cloud(250,420,1,['#fff6e6','#f9cbb0'],.75);cloud(860,250,.8,['#fff6e6','#f9cbb0'],.7);cloud(140,900,.7,['#fff6e6','#f9cbb0'],.55)},
dusk(){wash('dusk',1900);X.save();X.globalAlpha=.75;X.fillStyle=lg(0,1300,['#33264f','#33264f00']);X.fillRect(0,0,W,1300);X.restore();stars(120,700);sun(540,1010,60)},
hillsp(){ground(1420,'#a98aa5',7,{haze:'#f0b7a0',amp:50});ground(1540,'#7a5f86',4,{haze:'#a98aa5',amp:46});ground(1690,'#4f3d63',9,{haze:'#33264f',hz:.6})},
hillsn(){ground(1330,'#6f93a0',2,{haze:'#a9c0ba',amp:60});ground(1440,'#4f7a8c',5,{haze:'#86a7a8',amp:50});ground(1570,'#33597a',8,{haze:'#1d3557',hz:.6})},
mushaf(){glow(540,800,520,'#ffe6a6',.75);shade(540,1130,380,36,.35);quran(540,930,1.75)},
hillsd(){ground(1130,'#bcc4b2',3,{amp:54});ground(1220,'#93b890',6,{amp:34})},
village(){ground(1290,'#e6cda4',4,{haze:'#cfa886',amp:24,hz:.5});palm(210,1330,1.25);palm(330,1318,.95);palm(905,1326,1.3);palm(790,1312,.9);house(90,1370,250,170);house(310,1392,210,130,['#f2d5aa','#d3a27d']);house(640,1376,280,190,['#efcf9f','#c99770']);house(850,1402,240,140,['#e6c08f','#c08d6a']);palm(560,1400,1.1);palm(20,1450,1.45);palm(1050,1460,1.5);bush(440,1420,.7);bush(620,1424,.6)},
soil(){const p=P(`M0 1320Q540 1280 ${W} 1320V${H}H0Z`);paint(p,['#a06f52','#6d4636'],[0,1300,W,620],{n:120});X.save();X.clip(p);for(let i=0;i<16;i++){const y=1335+i*i*2.6;X.strokeStyle=i%2?'rgba(255,214,170,.20)':'rgba(60,30,30,.22)';X.lineWidth=6+i*1.8;X.beginPath();X.moveTo(-20,y+14);X.quadraticCurveTo(540,y-26,W+20,y+14);X.stroke()}X.restore();grass(1306,1330,90,undefined,26)},
trees(){palm(70,1330,1.25);palm(1015,1330,1.3);cyp(190,1318,.62);cyp(900,1318,.6);tree(270,1318,.62,undefined,'#f0a052');tree(805,1318,.6,undefined,'#ee8f7a')},
blooms(){flowers(1330,1900,260)}
};
window.go=k=>{const c=document.createElement('canvas');c.width=W;c.height=H;X=c.getContext('2d');sd=[...k].reduce((a,x)=>a*31+x.charCodeAt(0)|0,7)&0xffffff|1;L[k]();return c.toDataURL('image/png')};window.keys=Object.keys(L);
