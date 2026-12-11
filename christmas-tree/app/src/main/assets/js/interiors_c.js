/* interiors_c.js — 실내 디오라마 C: nightmarket / dongtan / skkustation / skku / skkuhall / cjpark
 * window.ROOM_BUILDERS[id]=function(G3,Kit){ return THREE.Group }  (rooms.js 가 입장 시 1회 호출)
 * 이 파일 안에 치비 NPC/동물 키트(person/dog/cat/pigeon/robot)를 자체 포함. 모든 재질 G3.mat. 방당 메시 ≤ 400.
 */
(function(){
'use strict';
var R=(window.ROOM_BUILDERS=window.ROOM_BUILDERS||{});
var T=window.THREE, G=null, PI=Math.PI;
var GC={}, MC={};
var FONT='"Noto Sans KR","Noto Sans CJK KR","Noto Sans CJK TC","Noto Sans TC","Apple SD Gothic Neo","Malgun Gothic","Microsoft JhengHei","PingFang TC",system-ui,sans-serif';

/* ───────── 기본 도우미 ───────── */
function gc(k,f){return GC[k]||(GC[k]=f());}
function SPH(r){return gc('s'+r,function(){return new T.SphereGeometry(r,14,10);});}
function BOX(w,h,d){return gc('b'+w+'_'+h+'_'+d,function(){return new T.BoxGeometry(w,h,d);});}
function CYL(a,b,h,s){s=s||14;return gc('c'+a+'_'+b+'_'+h+'_'+s,function(){return new T.CylinderGeometry(a,b,h,s);});}
function CONE(r,h){return gc('n'+r+'_'+h,function(){return new T.ConeGeometry(r,h,10);});}
function TOR(r,t,a){return gc('t'+r+'_'+t+'_'+a,function(){return new T.TorusGeometry(r,t,6,16,a);});}
function MAT(c,o){var k=c+'|'+(o?JSON.stringify(o):'');return MC[k]||(MC[k]=G.mat(c,o||{}));}
function EMI(c,e,i){var k='E'+c+'|'+e+'|'+i;if(MC[k])return MC[k];var m=G.mat(c,{roughness:.6});m.emissive=new T.Color(e);m.emissiveIntensity=i;return (MC[k]=m);}
function M(g,m,p,x,y,z){var o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);if(p)p.add(o);return o;}
function bx(p,w,h,d,c,x,y,z,o){return M(BOX(w,h,d),MAT(c,o),p,x,y,z);}
function cy(p,a,b,h,c,x,y,z,o,s){return M(CYL(a,b,h,s),MAT(c,o),p,x,y,z);}
function sp(p,r,c,x,y,z,sx,sy,sz,o){var m=M(SPH(r),MAT(c,o),p,x,y,z);if(sx)m.scale.set(sx,sy,sz);return m;}
function eb(p,w,h,d,c,e,i,x,y,z){return M(BOX(w,h,d),EMI(c,e,i),p,x,y,z);}
function es(p,r,c,e,i,x,y,z,sx,sy,sz){var m=M(SPH(r),EMI(c,e,i),p,x,y,z);if(sx)m.scale.set(sx,sy,sz);return m;}
function grp(p,x,y,z,ry){var g=new T.Group();g.position.set(x||0,y||0,z||0);if(ry)g.rotation.y=ry;if(p)p.add(g);return g;}
function turn(a,b,k){var d=((b-a+PI)%(2*PI)+2*PI)%(2*PI)-PI;return a+d*Math.min(1,k);}
function light(g,c,i,x,y,z,d){var l=new T.PointLight(c,i,d||9,1.5);l.position.set(x,y,z);g.add(l);return l;}

/* 캔버스 텍스처 */
function CV(w,h,draw){var c=document.createElement('canvas');c.width=w;c.height=h;var x=c.getContext('2d');draw(x,w,h);
  var t=new T.CanvasTexture(c);if(T.sRGBEncoding)t.encoding=T.sRGBEncoding;t.anisotropy=4;return {c:c,x:x,t:t,w:w,h:h,d:draw};}
function RD(o){o.d(o.x,o.w,o.h);o.t.needsUpdate=true;}
function TM(t,glow,tr){var m=new T.MeshStandardMaterial({map:t,roughness:.85,side:T.DoubleSide,transparent:!!tr});
  if(glow){m.emissive=new T.Color(0xffffff);m.emissiveMap=t;m.emissiveIntensity=glow;}return G.curveMat(m);}
function PL(p,tex,w,h,x,y,z,ry,glow,tr){var m=M(new T.PlaneGeometry(w,h),TM(tex.t||tex,glow,tr),p,x,y,z);if(ry)m.rotation.y=ry;return m;}
/* 간판 텍스처: lines=[[text,sizeFrac,color,weight],...] */
function SIGN(w,h,lines,o){o=o||{};return CV(w,h,function(x,W,H){
  x.fillStyle=o.bg||'#222';x.fillRect(0,0,W,H);
  if(o.bd){x.strokeStyle=o.bd;x.lineWidth=o.bw||8;x.strokeRect((o.bw||8)/2,(o.bw||8)/2,W-(o.bw||8),H-(o.bw||8));}
  x.textAlign='center';x.textBaseline='middle';
  var n=lines.length,tot=0,i;for(i=0;i<n;i++)tot+=lines[i][1];
  var y=H*(.5-(o.shift||0))-tot*H/2+0;y=(H-tot*H*1.18)/2;
  for(i=0;i<n;i++){var L=lines[i],s=L[1]*H;y+=s*.59;x.font=(L[3]||'700')+' '+s+'px '+FONT;
    if(o.neon){x.shadowColor=L[2];x.shadowBlur=s*.35;}x.fillStyle=L[2];x.fillText(L[0],W/2,y,W*.94);x.shadowBlur=0;y+=s*.59;}
});}
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
function ginkgo(x,cx,cy,s,col){x.fillStyle=col;x.beginPath();x.moveTo(cx,cy+s);x.lineTo(cx-1.1*s,cy-.2*s);
  x.quadraticCurveTo(cx-.6*s,cy-.95*s,cx-.05*s,cy-.55*s);x.lineTo(cx,cy-.42*s);x.lineTo(cx+.05*s,cy-.55*s);
  x.quadraticCurveTo(cx+.6*s,cy-.95*s,cx+1.1*s,cy-.2*s);x.closePath();x.fill();}
function stripeTex(c1,c2){return CV(128,32,function(x,W,H){for(var i=0;i<8;i++){x.fillStyle=i%2?c2:c1;x.fillRect(i*16,0,16,H);}});}

/* 액터(애니메이션) 큐 */
function rig(g){var acts=[],t=0;g.userData.update=function(dt){t+=Math.min(dt||.016,.05);for(var i=0;i<acts.length;i++)acts[i](t,Math.min(dt||.016,.05));};
  return function(f){acts.push(f);};}

/* ───────── 치비 사람 ───────── */
function person(o){
  o=o||{};var g=new T.Group(),P={legs:[],arms:[]};g.userData.P=P;
  var skin=o.skin||0xf4d3b5,top=o.top||0x8fb0d8,bot=o.bot||0x5d6b86,hair=o.hair||0x4b3828,shoe=o.shoe||0x6b5646;
  [-1,1].forEach(function(s){var l=grp(g,s*.07,.25,0);cy(l,.062,.056,.23,bot,0,-.12,0,0,8);sp(l,.072,shoe,0,-.235,.03,1,.62,1.5);P.legs.push(l);});
  var up=P.up=grp(g,0,0,0);
  cy(up,.115,.15,.3,top,0,.4,0,0,12);
  sp(up,.15,top,0,.53,0,1,.38,.9);
  [-1,1].forEach(function(s){var a=grp(up,s*.178,.53,0);a.rotation.z=s*.09;cy(a,.047,.041,.22,top,0,-.11,0,0,8);sp(a,.045,skin,0,-.235,0);P.arms.push(a);});
  var h=P.head=grp(up,0,.73,0);
  sp(h,.21,skin,0,0,0,1,.96,1);
  [-1,1].forEach(function(s){sp(h,.027,0x2d2420,s*.075,-.005,.19,1,1.15,.5);sp(h,.034,0xff9d98,s*.125,-.058,.165,1,.7,.4,{roughness:1});});
  var m=M(TOR(.04,.009,PI),MAT(0x8a3f3a),h,0,-.045,.198);m.rotation.z=PI;
  var hs=o.hs||'short';
  if(hs!=='bald'){M(gc('cap',function(){return new T.SphereGeometry(.228,14,8,0,PI*2,0,PI*.47);}),MAT(hair),h,0,.035,-.012);}
  if(hs==='long')sp(h,.2,hair,0,-.09,-.1,1.05,1.45,.75);
  if(hs==='bun')sp(h,.085,hair,0,.22,-.03);
  if(hs==='twin'){sp(h,.07,hair,-.2,-.03,-.03,.7,1.5,.7);sp(h,.07,hair,.2,-.03,-.03,.7,1.5,.7);}
  if(hs==='gray'){}
  if(o.hat==='chef'){cy(h,.13,.15,.14,0xffffff,0,.26,0);sp(h,.15,0xffffff,0,.34,0,1,.7,1);}
  if(o.hat==='gat'){cy(h,.12,.1,.13,0x1c1c20,0,.27,0);cy(h,.21,.21,.012,0x1c1c20,0,.205,0);}
  if(o.hat==='grad'){bx(h,.42,.025,.42,0x1d1d2c,0,.27,0);cy(h,.12,.12,.07,0x1d1d2c,0,.225,0);bx(h,.02,.12,.02,0xe8c050,.18,.2,.18);}
  if(o.hat==='cap'){M(gc('cap2',function(){return new T.SphereGeometry(.232,14,8,0,PI*2,0,PI*.5);}),MAT(o.hatc||0x2f5fa8),h,0,.03,-.01);bx(h,.2,.02,.15,o.hatc||0x2f5fa8,0,.04,.24);}
  if(o.glasses){[-1,1].forEach(function(s){M(TOR(.05,.008,PI*2),MAT(0x2a2a2a),h,s*.075,-.005,.2);});bx(h,.04,.01,.01,0x2a2a2a,0,0,.205);}
  if(o.apron)bx(up,.22,.25,.03,o.apron,0,.38,.14);
  if(o.pack)bx(up,.24,.28,.1,o.pack,0,.42,-.16);
  if(o.lan){bx(up,.014,.2,.01,o.lan,0,.43,.155);bx(up,.07,.09,.012,0xffffff,0,.31,.16);}
  if(o.bow){bx(up,.05,.04,.02,0xc03a3a,-.035,.57,.15);bx(up,.05,.04,.02,0xc03a3a,.035,.57,.15);}
  if(o.scarf)cy(up,.13,.13,.05,o.scarf,0,.6,0);
  if(o.sash)bx(up,.3,.04,.3,o.sash,0,.34,0);
  if(o.s)g.scale.setScalar(o.s);
  return g;
}
function idleP(P,t,ph,sit){ph=ph||0;P.up.position.y=Math.sin(t*2.2+ph)*.006;P.head.rotation.z=Math.sin(t*.9+ph)*.06;P.head.rotation.y=Math.sin(t*.5+ph)*.18;
  if(!sit){P.legs[0].rotation.x=P.legs[1].rotation.x=0;}
  P.arms[0].rotation.x=Math.sin(t*1.5+ph)*.04;P.arms[1].rotation.x=-Math.sin(t*1.5+ph)*.04;}
function walkP(P,t,v){var s=Math.sin(t*v*7);P.legs[0].rotation.x=s*.7;P.legs[1].rotation.x=-s*.7;P.arms[0].rotation.x=-s*.55;P.arms[1].rotation.x=s*.55;P.up.position.y=Math.abs(s)*.02;P.head.rotation.y=0;P.head.rotation.z=0;}
function sitP(g,seatY){var P=g.userData.P;P.legs[0].rotation.x=P.legs[1].rotation.x=-PI*.48;g.position.y=seatY-.25;}

/* ───────── 치비 동물 ───────── */
function dog(o){
  o=o||{};var c=o.c||0xdca565,c2=o.c2||0xf6e6c8,ear=o.ear||0xb87b43;
  var g=new T.Group(),A={legs:[]};g.userData.A=A;
  var r=A.rig=grp(g,0,.2,0);
  sp(r,.15,c,0,.04,.14,.85,.78,1.5);
  sp(r,.1,c2,0,-.02,.24,.8,.7,.9);
  var hd=A.head=grp(r,0,.17,.38);
  sp(hd,.135,c,0,0,0);sp(hd,.065,c2,0,-.04,.11,1,.85,1.05);sp(hd,.024,0x2a2020,0,-.012,.18);
  [-1,1].forEach(function(s){sp(hd,.02,0x2a2020,s*.055,.035,.115);var e=sp(hd,.06,ear,s*.115,.05,-.02,.45,1,.7);e.rotation.z=s*.35;A.ear=e;});
  var tg=A.tail=grp(r,0,.1,-.1);tg.rotation.x=-.6;sp(tg,.04,c,0,.05,-.02,.6,1.6,.6);
  [[-.07,.27],[.07,.27],[-.07,.02],[.07,.02]].forEach(function(p,i){var l=grp(r,p[0],0,p[1]);cy(l,.04,.034,.2,i<2?c:c2,0,-.1,0,0,8);sp(l,.045,c2,0,-.2,.015,1,.6,1.3);A.legs.push(l);});
  if(o.harness){cy(r,.155,.155,.06,o.harness,0,.05,.2,0,12);}
  if(o.s)g.scale.setScalar(o.s);return g;
}
function sitDog(g){var A=g.userData.A;A.rig.rotation.x=-.75;A.rig.position.y=.13;A.legs[0].rotation.x=A.legs[1].rotation.x=.75;A.legs[0].scale.y=A.legs[1].scale.y=1.5;A.legs[2].scale.y=A.legs[3].scale.y=.35;A.sit=true;}
function walkA(A,t,v){var s=Math.sin(t*v*9);A.legs[0].rotation.x=s*.6;A.legs[3].rotation.x=s*.6;A.legs[1].rotation.x=-s*.6;A.legs[2].rotation.x=-s*.6;A.rig.position.y=.2+Math.abs(s)*.012;if(A.tail)A.tail.rotation.y=Math.sin(t*9)*.5;}
function standA(A,t){for(var i=0;i<4;i++)A.legs[i].rotation.x=0;A.rig.position.y=.2;if(A.tail)A.tail.rotation.y=Math.sin(t*6)*.45;}

function cat(o){
  o=o||{};var c=o.c||0xe9a45d,c2=o.c2||0xfbeed9,dk=o.dk||0xc27b3a;
  var g=new T.Group(),A={legs:[]};g.userData.A=A;
  var r=A.rig=grp(g,0,.14,0);
  A.body=sp(r,.11,c,0,.03,.1,.85,.8,1.55);
  [-.04,0,.04].forEach(function(z){sp(r,.035,dk,0,.1,.1+z*2,1.4,.3,.6);});
  var hd=A.head=grp(r,0,.13,.27);
  sp(hd,.1,c,0,0,0,1.05,.95,1);sp(hd,.045,c2,0,-.035,.075,1.1,.7,.8);sp(hd,.016,0xe58a8a,0,-.012,.115);
  [-1,1].forEach(function(s){var e=M(CONE(.045,.085),MAT(c),hd,s*.062,.1,-.01);e.rotation.z=-s*.22;
    sp(hd,.017,o.eye||0x3b6a30,s*.045,.02,.088,1,A.closed?.2:1.2,.5);});
  var tg=A.tail=grp(r,0,.05,-.1);tg.rotation.x=-.4;
  sp(tg,.03,c,0,.0,-.04);var t2=grp(tg,0,0,-.05);sp(t2,.03,c,0,.04,-.03);var t3=grp(t2,0,.05,-.03);sp(t3,.028,dk,0,.04,-.01);A.tail2=t2;A.tail3=t3;
  [[-.06,.2],[.06,.2],[-.06,.0],[.06,.0]].forEach(function(p){var l=grp(r,p[0],0,p[1]);cy(l,.03,.027,.14,c,0,-.07,0,0,8);sp(l,.035,c2,0,-.14,.012,1,.6,1.3);A.legs.push(l);});
  if(o.s)g.scale.setScalar(o.s);return g;
}
function loafCat(g){var A=g.userData.A;A.legs.forEach(function(l){l.visible=false;});A.rig.position.y=.05;A.head.position.set(0,.09,.24);A.body.scale.set(1,.9,1.35);A.loaf=true;}
function catIdle(A,t,ph){ph=ph||0;if(A.loaf){var b=1+Math.sin(t*1.8+ph)*.03;A.body.scale.y=.9*b;}
  A.tail.rotation.y=Math.sin(t*1.6+ph)*.5;A.tail2.rotation.y=Math.sin(t*1.6+ph-.8)*.6;A.tail3.rotation.y=Math.sin(t*1.6+ph-1.6)*.6;A.head.rotation.y=Math.sin(t*.4+ph)*.25;}

function pigeon(){
  var g=new T.Group(),A={legs:[]};g.userData.A=A;
  var r=A.rig=grp(g,0,.07,0);
  sp(r,.08,0x9aa0ae,0,.04,0,.95,.9,1.35);sp(r,.055,0x7a88b8,0,.09,.07,1,.9,1);
  var h=A.head=grp(r,0,.14,.1);sp(h,.045,0xa7adbb,0,0,0);M(CONE(.014,.04),MAT(0xe8a24a),h,0,-.006,.06).rotation.x=PI/2;sp(h,.01,0x20202a,.028,.012,.032);sp(h,.01,0x20202a,-.028,.012,.032);
  [-1,1].forEach(function(s){var w=sp(r,.06,0x858c9c,s*.075,.05,-.01,.35,.8,1.4);w.rotation.z=s*.2;});
  bx(r,.05,.015,.08,0x6e7484,0,.035,-.12);
  [-1,1].forEach(function(s){var l=grp(r,s*.03,-.0,0);cy(l,.008,.008,.07,0xe08a5a,0,-.035,0,0,5);bx(l,.04,.008,.05,0xe08a5a,0,-.07,.012);A.legs.push(l);});
  return g;
}
function robot(){
  var g=new T.Group(),A={};g.userData.A=A;
  cy(g,.12,.13,.06,0x4a4f5e,0,.05,0,0,14);
  var b=A.body=grp(g,0,0,0);
  cy(b,.15,.19,.3,0xf3f5f7,0,.24,0,0,16);cy(b,.16,.16,.025,0xe6354a,0,.18,0,0,16);
  eb(b,.09,.07,.02,0xe6354a,0xff3045,.8,0,.32,.175);
  var h=A.head=grp(b,0,.52,0);sp(h,.17,0xf3f5f7,0,0,0,1.12,.92,1);sp(h,.14,0x1f2b45,0,0,.07,1,.78,.62);
  A.eyes=[-1,1].map(function(s){return es(h,.028,0x66e8ff,0x66e8ff,1.4,s*.058,.015,.15,1,1.2,.5);});
  var m=M(TOR(.04,.009,PI),EMI(0x66e8ff,0x66e8ff,1.2),h,0,-.02,.148);m.rotation.z=PI;
  [-1,1].forEach(function(s){sp(h,.03,0xffb3c0,s*.11,-.03,.12,1,.7,.4);});
  cy(h,.008,.008,.12,0xaab,0,.2,0,0,6);es(h,.025,0xe6354a,0xff3045,1,0,.27,0);
  A.arms=[-1,1].map(function(s){var a=grp(b,s*.2,.33,0);a.rotation.z=s*.25;cy(a,.032,.028,.16,0xf3f5f7,0,-.08,0,0,8);sp(a,.04,0xe6354a,0,-.17,0);return a;});
  return g;
}

/* 걷기 컨트롤러 pts: [x,z,wait,faceY,fn(P,t,dt)] */
function walker(g,pts,v,kind){
  var i=1%pts.length,arr=false,w=0;g.position.x=pts[0][0];g.position.z=pts[0][1];
  return function(t,dt){var p=pts[i],dx=p[0]-g.position.x,dz=p[1]-g.position.z,d=Math.hypot(dx,dz),st=v*dt;
    var P=g.userData.P,A=g.userData.A;
    if(d>0.03){arr=false;g.rotation.y=turn(g.rotation.y,Math.atan2(dx,dz),dt*9);
      if(d<st){g.position.x=p[0];g.position.z=p[1];}else{g.position.x+=dx/d*st;g.position.z+=dz/d*st;}
      if(P)walkP(P,t,v);else if(A)walkA(A,t,v);
    }else{if(!arr){arr=true;w=p[2]||0;}
      if(p[3]!==undefined)g.rotation.y=turn(g.rotation.y,p[3],dt*7);
      if(P)idleP(P,t,i);else if(A)standA(A,t);
      if(p[4])p[4](P||A,t,dt);
      w-=dt;if(w<=0){i=(i+1)%pts.length;arr=false;}}
  };
}

/* 공통 소품 */
function arch(p,z,col,r,h,y){var m=M(gc('arch'+r,function(){return new T.TorusGeometry(r,.035,6,32,PI);}),MAT(col),p,0,y||2.88,z);m.scale.y=h/r;return m;}
function puffs(add,p,x,y,z,n,col,h,spd,r){var ms=[],m=MAT(col,{roughness:1,transparent:true,opacity:.55});
  for(var i=0;i<n;i++)ms.push(M(SPH(r||.05),m,p,x,y,z));
  add(function(t){for(var i=0;i<n;i++){var ph=(t*(spd||.5)+i/n)%1,k=Math.sin(ph*PI);ms[i].position.set(x+Math.sin(t*2+i*2.3)*.03,y+ph*h,z);ms[i].scale.setScalar(.12+k*1.0);}});}
function potPlant(p,x,z,s,c){var g=grp(p,x,0,z);s=s||1;cy(g,.16*s,.12*s,.26*s,c||0xf2efe8,0,.13*s,0,0,12);
  cy(g,.02*s,.03*s,.5*s,0x7a5a3a,0,.5*s,0,0,6);[[0,.9,0,.22],[.1,.72,.04,.15],[-.1,.76,-.03,.16],[0,1.08,.03,.14]].forEach(function(q){sp(g,q[3]*s,0x7fbf7f,q[0]*s,q[1]*s,q[2]*s,1,.9,1);});return g;}

/* ═════════ 1. nightmarket (士林夜市) ═════════ */
R.nightmarket=function(G3,Kit){
  G=G3;var g=new T.Group(),A=rig(g);
  var sh=Kit.shell(0x514c5a,0x3a2e48,{side:0x33283f,base:0x2a2030});g.add(sh);
  // 젖은 바닥 반사 느낌 판 + 색 웅덩이
  [[-1.3,2.3,.55,.38,0xffb05a],[1.2,1.4,.6,.4,0xff6a5a],[0,-.6,.8,.5,0xffd06a]].forEach(function(q){var m=M(new T.CircleGeometry(.5,16),MAT(q[4],{roughness:.2,transparent:true,opacity:.25}),g,q[0],.012,q[1]);m.rotation.x=-PI/2;m.scale.set(q[2],q[3],1);});
  light(g,0xffb15a,.8,0,2.3,1.6,9);light(g,0xff5a4a,.45,1.8,2.2,2.6,7);
  // 네온 간판
  var big=SIGN(640,200,[['士林夜市',.58,'#ff5a5a','900'],['SHILIN NIGHT MARKET',.2,'#ffe27a','700']],{bg:'#170e1e',neon:1,bd:'#ff5a5a',bw:8});
  PL(g,big,2.5,.78,0,2.45,3.56,PI,1.0);
  PL(g,SIGN(320,110,[['小籠包',.55,'#ff7ad0','900'],['XLB 샤오룽바오',.25,'#ffd6f4','700']],{bg:'#170e1e',neon:1}),1.0,.34,-1.6,2.05,3.56,PI,.9);
  PL(g,SIGN(320,110,[['珍珠奶茶',.55,'#6ae8ff','900'],['BUBBLE TEA',.25,'#d6f6ff','700']],{bg:'#0e1a22',neon:1}),1.0,.34,1.6,2.05,3.56,PI,.9);
  PL(g,SIGN(512,128,[['夜市 야시장',.5,'#ffe27a','900'],['台灣小吃 Taiwan Eats',.28,'#ff9a6a','700']],{bg:'#1a1024',neon:1}),1.5,.38,2.69,2.3,1.5,-PI/2,.9);
  PL(g,SIGN(512,128,[['臭豆腐 · 蚵仔煎',.45,'#9aff7a','900'],['OPEN 營業中',.3,'#ff6a6a','700']],{bg:'#10200f',neon:1}),1.5,.38,-2.69,2.3,1.6,PI/2,.9);
  // 홍등/노란 등 줄
  var lant=[];
  [0.1,1.3,2.5].forEach(function(z,ri){
    cy(g,.012,.012,5.4,0x2a2a2a,0,2.62,z,0,5).rotation.z=PI/2;
    for(var i=0;i<7;i++){var x=-2.4+i*.8,sw=grp(g,x,2.62-.1*(1-Math.pow(x/2.6,2)),z);
      var red=(i+ri)%2===0;es(sw,.12,red?0xd8302a:0xf3b73a,red?0xff3a2a:0xffb020,.85,0,-.14,0,1,.88,1);
      cy(sw,.05,.05,.03,0xd8a93a,0,-.03,0,0,8);cy(sw,.012,.012,.1,red?0xffd24a:0xff6a3a,0,-.3,0,0,5);lant.push([sw,i+ri*2]);}
  });
  A(function(t){for(var i=0;i<lant.length;i++)lant[i][0].rotation.z=Math.sin(t*1.4+lant[i][1])*.07;});
  // 백열전구 줄(뒷벽)
  
  // 노점
  var NM={xlb:{n:['小籠包','샤오룽바오 · Xiaolongbao'],bg:'#b3261e',fg:'#ffe9a8',body:0xcf5b44},
    tofu:{n:['臭豆腐','초두부 · Stinky Tofu'],bg:'#2d6a4f',fg:'#fff3c4',body:0x4f8d6b},
    boba:{n:['珍珠奶茶','버블티 · Bubble Tea'],bg:'#7a4fa0',fg:'#ffe8f4',body:0xb98ac9},
    chick:{n:['大雞排','대왕 닭튀김 · Giant Chicken'],bg:'#c9791b',fg:'#fff4d0',body:0xe0a24a},
    fry:{n:['鹽酥雞','옌수지 · Salty Chicken'],bg:'#a83232',fg:'#fff0c0',body:0xd36a5a},
    oyster:{n:['蚵仔煎','굴전 · Oyster Omelet'],bg:'#1f5f85',fg:'#e8fbff',body:0x5aa0c4},
    saus:{n:['烤香腸','스린 소시지 · Sausage'],bg:'#8b2a1a',fg:'#ffe2a0',body:0xc8613f}};
  function stall(x,z,ry,w,kind){
    var s=grp(g,x,0,z,ry),D=NM[kind];
    bx(s,w,.55,.28,D.body,0,.275,0);bx(s,w+.05,.04,.33,0xe9dcc4,0,.57,.01);
    [-1,1].forEach(function(k){cy(s,.02,.02,1.5,0x7d6a58,k*(w/2),.75,.16,0,6);bx(s,.04,1.45,.04,0x7d6a58,k*(w/2),.73,-.14);});
    var aw=M(BOX(w+.16,.05,.62),TM(stripeTex(D.bg,'#fff4e0').t),s,0,1.5,.06);aw.rotation.x=.22;
    PL(s,SIGN(512,160,[[D.n[0],.52,D.fg,'900'],[D.n[1],.2,D.fg,'600']],{bg:D.bg,bd:D.fg,bw:7}),w*.95,.3,0,1.25,.3,0,.45);
    es(s,.04,0xfff0c0,0xffd890,1.5,0,1.34,.2);
    var y=.6;
    if(kind==='xlb'){[-.3,.3].forEach(function(px,k){for(var i=0;i<3;i++)cy(s,.15,.15,.07,i%2?0xcfa35a:0xe0bd78,px,y+.04+i*.075,0,0,16);
        var lid=cy(s,.02,.16,.1,0xe0bd78,px,y+.3,0,0,16);if(k===0)A.lid=lid;});
      puffs(A,s,-.3,y+.35,0,4,0xffffff,.45,.35,.06);puffs(A,s,.3,y+.3,0,4,0xffffff,.45,.4,.06);
      cy(s,.07,.07,.1,0xb0b4bc,.0,y+.05,-.08,0,10);}
    if(kind==='tofu'){cy(s,.2,.16,.16,0x2b2b30,-.28,y+.09,0,0,16);cy(s,.17,.17,.02,0xe0a030,-.28,y+.15,0,0,16);
      for(var i=0;i<6;i++)bx(s,.07,.05,.07,0xd99a3a,.12+(i%3)*.1,y+.04+Math.floor(i/3)*.05,.0+(i%2)*.04);
      cy(s,.04,.04,.1,0xd8303a,.42,y+.05,.04,0,8);bx(s,.2,.025,.14,0xe9e2d0,.25,y+.012,.02);
      puffs(A,s,-.28,y+.2,0,4,0xe8e8e8,.5,.4,.06);}
    if(kind==='boba'){for(var i=0;i<5;i++){var cx=-.4+i*.14;cy(s,.045,.035,.13,0xf3e2c8,cx,y+.07,.03,{roughness:.3,transparent:true,opacity:.8},10);
        cy(s,.034,.034,.05,0x3a2418,cx,y+.03,.03,0,10);bx(s,.012,.1,.012,i%2?0xff7aa8:0x66d4a8,cx+.01,y+.2,.03);cy(s,.047,.047,.015,0xff9ac0,cx,y+.14,.03,0,10);}
      cy(s,.11,.1,.14,0xefefe8,.38,y+.08,-.02,0,14);for(var i=0;i<6;i++)sp(s,.018,0x2a1a10,.33+(i%3)*.05,y+.155,-.03+Math.floor(i/3)*.04);
      bx(s,.14,.1,.12,0xa0a8b8,-.45,y+.05,-.07);}
    if(kind==='chick'){for(var i=0;i<3;i++){var c=sp(s,.12,0xe3a14a,-.3+i*.3,y+.1+i*.0,.0,1,.18,.8);c.rotation.z=(i-1)*.25;sp(s,.07,0xc9791b,-.3+i*.3+(i-1)*.03,y+.13,.02,1,.15,.7);}
      bx(s,.12,.14,.05,0xf4ecd8,.4,y+.07,.07);bx(s,.1,.12,.05,0xf4ecd8,.3,y+.06,.1);es(s,.05,0xffc060,0xffa030,1.2,-.4,y+.35,-.08);}
    if(kind==='fry'){bx(s,.5,.14,.22,0x2d2d34,-.2,y+.07,0);bx(s,.44,.02,.16,0xf0b030,-.2,y+.15,0);
      for(var i=0;i<3;i++){bx(s,.12,.02,.12,0x888e98,-.34+i*.14,y+.19,0);bx(s,.015,.1,.015,0x555a66,-.34+i*.14,y+.24,.05);}
      puffs(A,s,-.2,y+.2,0,4,0xf2f2f2,.45,.5,.05);
      cy(s,.1,.08,.1,0xe8dcc0,.36,y+.05,.04,0,12);for(var i=0;i<6;i++)sp(s,.032,0xe2a444,.31+(i%3)*.04,y+.11+Math.floor(i/3)*.03,.04);sp(s,.03,0x5fa04a,.4,y+.12,.07,1,.3,1);}
    if(kind==='oyster'){cy(s,.26,.26,.03,0x2e2e34,-.15,y+.03,0,0,20);cy(s,.2,.2,.012,0xf3d48a,-.15,y+.05,0,0,20);
      for(var i=0;i<4;i++)sp(s,.03,0xffc23a,-.25+(i%2)*.18,y+.065,-.05+Math.floor(i/2)*.1,1,.3,1);sp(s,.05,0x66b25a,-.1,y+.06,.05,1.2,.3,1);
      cy(s,.03,.03,.14,0xd8303a,.3,y+.07,.06,0,8);bx(s,.2,.02,.03,0xc8ccd4,.08,y+.05,.1);
      puffs(A,s,-.15,y+.08,0,3,0xffffff,.4,.4,.05);}
    if(kind==='saus'){bx(s,.6,.1,.22,0x333338,-.1,y+.05,0);bx(s,.54,.02,.16,0xff6a2a,-.1,y+.105,0).material=EMI(0xff6a2a,0xff5a1a,1.1);
      for(var i=0;i<6;i++){var sg=M(CYL(.025,.025,.13,8),MAT(i%2?0x8a3b2a:0xa04a34),s,-.3+i*.1,y+.14,0);sg.rotation.x=PI/2;}
      for(var i=0;i<3;i++)sp(s,.035,0xf4efe2,.32+i*.06,y+.04,.05,1,.9,1);
      puffs(A,s,-.1,y+.2,0,4,0xc8c8cc,.5,.45,.05);}
    return s;
  }
  stall(-1.6,3.05,PI,1.3,'xlb');stall(0,3.05,PI,1.3,'tofu');stall(1.6,3.05,PI,1.3,'boba');
  stall(-2.55,.55,PI/2,1.0,'chick');stall(-2.55,2.0,PI/2,1.0,'fry');
  stall(2.55,.55,-PI/2,1.0,'oyster');stall(2.55,2.0,-PI/2,1.0,'saus');
  // 의자/테이블
  function table(x,z,cloth){var t=grp(g,x,0,z);cy(t,.3,.3,.04,cloth,0,.5,0,0,16);cy(t,.035,.05,.5,0x8a8f9a,0,.25,0,0,8);cy(t,.16,.16,.02,0x8a8f9a,0,.01,0,0,10);
    cy(t,.05,.05,.1,0xffe9c0,0,.58,0,0,8);return t;}
  function stool(x,z,c){var s=grp(g,x,0,z);cy(s,.14,.14,.04,c,0,.32,0,0,12);cy(s,.1,.11,.3,c,0,.15,0,0,10);return s;}
  table(-1.7,-.95,0xd8483a);stool(-2.1,-.95,0x3aa6d8);stool(-1.3,-.95,0xe8c030);stool(-1.7,-.55,0x3aa6d8);
  table(1.7,-.95,0xf0d048);stool(2.1,-.95,0xd8483a);stool(1.3,-.95,0x3aa6d8);stool(1.7,-.55,0xe8c030);
  [[-1.55,-.92,0xfff6e0],[1.65,-.92,0xfff6e0]].forEach(function(q){cy(g,.07,.06,.05,q[2],q[0],.55,q[1],0,10);});
  // 간이 상자/물건
  bx(g,.3,.25,.3,0xc9a066,-2.2,.125,1.3);bx(g,.3,.2,.3,0xd8b078,-2.25,.35,1.3);
  cy(g,.18,.16,.4,0x4f7fd0,2.25,.2,1.3,0,12);cy(g,.17,.17,.02,0x3a68b8,2.25,.41,1.3,0,12);
  // 주민
  var v1=person({top:0xffffff,bot:0x3a3f52,apron:0xd8483a,hat:'chef',hs:'short',s:.86});v1.position.set(-1.6,0,3.42);v1.rotation.y=PI;g.add(v1);
  A(function(t){var P=v1.userData.P;idleP(P,t,0);P.arms[1].rotation.x=-1.0+Math.sin(t*2.2)*.55;P.arms[0].rotation.x=-.5-Math.sin(t*2.2+1)*.3;P.head.rotation.x=.12;});
  var v2=person({top:0xf0e4c8,bot:0x4a3a2a,apron:0x8a2a1a,hat:'cap',hatc:0xd8483a,hs:'short',skin:0xe9c29e,s:.9});v2.position.set(2.46,0,2.7);v2.rotation.y=-PI/2-.4;g.add(v2);
  A(function(t){var P=v2.userData.P;idleP(P,t,1);P.arms[0].rotation.x=-1.1+Math.sin(t*3)*.4;P.arms[1].rotation.x=-.8;});
  var c1=person({top:0xe8836a,bot:0x4a5a8a,hs:'twin',hair:0x2a1c14,s:.95});c1.position.set(-1.7,0,-.55);c1.rotation.y=PI;g.add(c1);sitP(c1,.33);
  A(function(t){var P=c1.userData.P;idleP(P,t,2,true);var e=Math.sin(t*2.6);P.arms[1].rotation.x=-1.7-Math.max(0,e)*.5;P.arms[0].rotation.x=-1.0;P.head.rotation.x=Math.max(0,e)*.12;});
  var ck=cat({c:0xb8b0a8,c2:0xf2efe8,dk:0x8a8580});ck.position.set(-2.25,0,1.75);ck.rotation.y=PI/2+.3;g.add(ck);loafCat(ck);
  A(function(t){catIdle(ck.userData.A,t,0);});
  var dg=dog({c:0xe0b070,c2:0xfff0d8});dg.position.set(2.08,0,2.35);dg.rotation.y=PI/2+.5;g.add(dg);sitDog(dg);
  A(function(t){var D=dg.userData.A;D.tail.rotation.y=Math.sin(t*9)*.6;D.head.rotation.x=Math.sin(t*2)*.12-.1;D.legs[0].rotation.x=.75+Math.max(0,Math.sin(t*4))*.7;D.legs[1].rotation.x=.75+Math.max(0,Math.sin(t*4+1.6))*.7;});
  return g;
};

/* ═════════ 2. dongtan (동탄역) ═════════ */
R.dongtan=function(G3,Kit){
  G=G3;var g=new T.Group(),A=rig(g);
  // 바닥(타일)
  var ft=CV(256,256,function(x,W,H){x.fillStyle='#dfe3ea';x.fillRect(0,0,W,H);x.strokeStyle='#c4cad4';x.lineWidth=3;x.strokeRect(0,0,W,H);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(0,0,W/2,H/2);x.fillRect(W/2,H/2,W/2,H/2);});
  ft.t.wrapS=ft.t.wrapT=T.RepeatWrapping;ft.t.repeat.set(5,5);
  var fl=M(new T.PlaneGeometry(5.6,5.2),TM(ft.t),g,0,0,1.2);fl.rotation.x=-PI/2;
  var rug=M(new T.PlaneGeometry(1.4,3.6),MAT(0xc8d4e6,{roughness:1}),g,0,.008,1.0);rug.rotation.x=-PI/2;
  // 벽/유리
  bx(g,.16,2.9,5.2,0xeef1f5,-2.78,1.45,1.2);bx(g,.16,2.9,5.2,0xeef1f5,2.78,1.45,1.2);
  bx(g,5.6,.5,.16,0x8f9bb0,0,.25,3.7);bx(g,5.6,.8,.16,0xeef1f5,0,2.5,3.7);
  M(new T.PlaneGeometry(5.6,1.6),MAT(0xbfe4ff,{roughness:.15,transparent:true,opacity:.14}),g,0,1.3,3.66);
  [-2.2,-1.1,0,1.1,2.2].forEach(function(x){bx(g,.06,1.6,.08,0xdde3ec,x,1.3,3.64);});bx(g,5.6,.06,.08,0xdde3ec,0,1.3,3.64);
  // 승강장 바깥 + 하늘
  var skyT=CV(256,128,function(x,W,H){var gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#b9dcf5');gr.addColorStop(1,'#f7efe0');x.fillStyle=gr;x.fillRect(0,0,W,H);x.fillStyle='rgba(150,170,190,.55)';[[10,60,40],[60,50,50],[130,64,36],[190,56,52]].forEach(function(b){x.fillRect(b[0],H-b[2]-20,34,b[2]+20);});});
  PL(g,skyT,9,4,0,2.1,6.0,PI);
  var pf=M(new T.PlaneGeometry(6,2.4),MAT(0xbcc2cc,{roughness:1}),g,0,.004,4.95);pf.rotation.x=-PI/2;
  bx(g,5.6,.012,.08,0xf2c83a,0,.01,3.88);
  // 아치 리브 + 조명
  [0.5,1.9,3.3].forEach(function(z){arch(g,z,0xe9edf3,2.74,.95,2.86);});
  
  light(g,0xfff0d8,.7,0,2.5,1.4,9);
  // 열차(SRT 느낌: 흰 몸+네이비/파랑 띠)
  var tr=grp(g,0,0,4.55);
  bx(tr,5.8,1.5,.9,0xf2f5f8,0,.85,0);M(CYL(.45,.45,5.8,16),MAT(0xf2f5f8),tr,0,1.6,0).rotation.z=PI/2;
  bx(tr,5.8,.15,.02,0x1f3f7a,0,.5,-.46);bx(tr,5.8,.06,.02,0x4aa8e8,0,.62,-.46);bx(tr,5.8,.3,.02,0x24334f,0,1.28,-.46,{roughness:.3});
  [-2.5,-1.8,-.7,.7,1.8,2.5].forEach(function(x){eb(tr,.5,.22,.02,0x333f58,0xffe7b0,.35,x,1.28,-.472);});
  var doors=[];
  [-1.25,0,1.25].forEach(function(x){
    eb(tr,.6,1.0,.02,0xffe8b8,0xffe0a0,.9,x,.82,-.465);
    var l=bx(tr,.3,1.0,.03,0x2d58a8,x-.15,.82,-.485),r=bx(tr,.3,1.0,.03,0x2d58a8,x+.15,.82,-.485);
    bx(tr,.1,.06,.02,0xf0f0f0,x,1.4,-.47);doors.push([l,r,x]);});
  PL(tr,SIGN(256,96,[['SRT',.62,'#ffffff','900']],{bg:'#7a2a5a'}),.5,.19,-2.3,1.42,-.47);
  PL(tr,SIGN(256,96,[['SRT 수서행',.5,'#ffffff','700']],{bg:'#1f3f7a'}),.8,.15,2.2,1.43,-.47);
  A(function(t){var ph=(t%12)/12,open=ph>.18&&ph<.62?1:0,k=Math.sin(Math.min(1,Math.max(0,(ph<.4?(ph-.18)/.1:(.62-ph)/.1)))*PI/2);if(!open)k=0;
    for(var i=0;i<doors.length;i++){doors[i][0].position.x=doors[i][2]-.15-.24*k;doors[i][1].position.x=doors[i][2]+.15+.24*k;}});
  // 출발 전광판
  var board=CV(1024,300,function(x,W,H){x.fillStyle='#0a1426';x.fillRect(0,0,W,H);x.fillStyle='#1d3c78';x.fillRect(0,0,W,60);
    x.textBaseline='middle';x.font='700 38px '+FONT;x.fillStyle='#fff';x.textAlign='left';x.fillText('동탄  DONGTAN',18,32);x.textAlign='right';x.fillText('출발 Departures',W-18,32);
    var rows=[['SRT 313','수서 Suseo','14:05','1번','#6ae8ff'],['GTX-A','동탄→수서','14:12','2번','#ffd24a'],['SRT 327','부산 Busan','14:30','1번','#6ae8ff'],['GTX-A','수서→동탄','14:18','2번','#ffd24a']];
    rows.forEach(function(r,i){var y=100+i*54;x.font='700 34px '+FONT;x.textAlign='left';x.fillStyle=r[4];x.fillText(r[0],20,y);x.fillStyle='#fff';x.fillText(r[1],250,y);
      x.textAlign='center';x.fillStyle='#ffe27a';x.fillText(r[2],720,y);x.fillStyle='#8cffa8';x.fillText(r[3],860,y);
      var on=(Math.floor((window.__dtT||0)*1.2)%2)===0||i!==1;x.fillStyle=on?'#8cffa8':'#2a5a38';x.beginPath();x.arc(970,y,10,0,7);x.fill();});
  });
  eb(g,2.84,.8,.06,0x14161c,0x101010,.1,0,2.5,3.5);PL(g,board,2.7,.76,0,2.5,3.46,PI,.95);
  var bt=0;A(function(t){bt+=1;window.__dtT=t;if(bt%45===0)RD(board);});
  PL(g,SIGN(320,160,[['승강장',.34,'#fff','900'],['PLATFORM 1·2',.2,'#cfe','700'],['➜ 수서 · 부산',.22,'#ffe27a','700']],{bg:'#1f4a8c'}),.85,.45,-2.05,2.45,3.6,PI,.5);
  PL(g,SIGN(320,160,[['출구 EXIT',.3,'#fff','900'],['화장실 Restroom',.2,'#dfe','700'],['⬅ 1·2번 출구',.2,'#ffe27a','700']],{bg:'#2a7a4f'}),.85,.45,2.05,2.45,3.6,PI,.5);
  // 개찰구
  for(var i=0;i<5;i++){var x=-1.3+i*.65;bx(g,.2,.7,.55,0xe3e7ee,x,.35,3.28);bx(g,.24,.04,.6,0x9aa6ba,x,.72,3.28);eb(g,.12,.02,.2,0x1f9d55,0x33ff88,1.1,x,.75,3.2);bx(g,.02,.2,.04,0x5aa0ff,x+(i%2?-.1:.1),.82,3.05);}
  [-.975,-.325,.325,.975].forEach(function(x){bx(g,.015,.35,.15,0x6aa8ff,x-.07,.5,3.08,{transparent:true,opacity:.6});bx(g,.015,.35,.15,0x6aa8ff,x+.07,.5,3.08,{transparent:true,opacity:.6});});
  // 발매기(좌)
  [.8,1.55,2.3].forEach(function(z){var k=grp(g,-2.5,0,z,PI/2);bx(k,.34,.85,.3,0x2c5fa8,0,.425,0);bx(k,.32,.06,.34,0x1f4a88,0,.88,0);bx(k,.26,.2,.02,0x0e1a2e,0,.6,.16);
    eb(k,.24,.18,.02,0x7ae8d8,0x7ae8d8,.8,0,.6,.165);bx(k,.2,.06,.02,0xffffff,0,.4,.16);bx(k,.1,.02,.03,0x101010,0,.3,.16);es(k,.025,0xffd24a,0xffc030,1,.1,.8,.16);});
  PL(g,SIGN(256,80,[['승차권 발매기 TICKET',.45,'#fff','700']],{bg:'#2c5fa8'}),1.4,.3,-2.69,1.4,1.55,PI/2,.4);
  // 벤치(우) + 시계 기둥
  [.8,2.2].forEach(function(z){var b=grp(g,2.5,0,z,-PI/2);bx(b,1.1,.05,.34,0xc9a06a,0,.28,0);bx(b,1.1,.28,.04,0xc9a06a,0,.5,-.16).rotation.x=-.15;bx(b,.04,.28,.3,0x50586a,-.5,.14,0);bx(b,.04,.28,.3,0x50586a,.5,.14,0);});
  cy(g,.06,.06,1.5,0x6a7488,2.52,.75,1.5,0,8);var clk=CV(128,128,function(x,W,H){x.fillStyle='#fff';x.fillRect(0,0,W,H);x.strokeStyle='#223';x.lineWidth=6;x.beginPath();x.arc(64,64,56,0,7);x.stroke();x.lineWidth=5;x.beginPath();x.moveTo(64,64);x.lineTo(64,28);x.moveTo(64,64);x.lineTo(90,70);x.stroke();});
  M(CYL(.2,.2,.05,20),MAT(0xffffff),g,2.5,1.65,1.5).rotation.x=PI/2;PL(g,clk,.38,.38,2.5,1.65,1.47,PI,0);
  // 분리수거함/화분
  bx(g,.3,.55,.3,0x7aa6a0,-2.55,.275,0.0);bx(g,.3,.55,.3,0xd8a050,-2.55,.275,-.35);
  potPlant(g,2.5,3.2,1,0xf2efe8);potPlant(g,-2.5,3.25,1.1,0xf2efe8);
  // 승객/직원/동물
  var cm=person({top:0x5a7a9a,bot:0x3a3f4c,hs:'short',pack:0x2a2a30,glasses:true,s:1.04});g.add(cm);
  var sc=bx(cm,.22,.3,.12,0xc03a4a,.3,.17,-.12);bx(sc,.02,.18,.02,0x888,0,.22,0);cy(cm,.012,.012,.4,0x777,.3,.25,.0,0,5).rotation.x=.5;
  A(walker(cm,[[-1.9,1.4,.6,PI],[-.325,2.6,.1],[-.325,3.2,.8],[-.325,2.4,.1],[1.8,1.4,1.0,PI],[1.5,.2,.4,PI]],.55));
  var stf=person({top:0x1e3a6a,bot:0x2a2f42,hat:'cap',hatc:0x1e3a6a,hs:'short',lan:0xe8c030,s:1.0});g.add(stf);
  A(walker(stf,[[-2.0,2.55,1.5,PI*.85,function(P,t){P.arms[1].rotation.x=-2.2+Math.sin(t*3)*.12;}],[-.2,2.55,1.2,PI,function(P,t){P.arms[0].rotation.x=-1.2;P.arms[1].rotation.x=-.3;}]],.5));
  var sd=dog({c:0xe6bd78,c2:0xfff0d8,harness:0xd83a3a});g.add(sd);
  A(walker(sd,[[-1.65,2.4,1.5,PI],[.15,2.4,1.5,PI]],.5));
  var rd=person({top:0xd8a0b0,bot:0x4a4a5a,hs:'long',hair:0x2a1c14,s:.96});rd.position.set(2.48,0,2.2);rd.rotation.y=-PI/2-.25;g.add(rd);sitP(rd,.3);
  A(function(t){var P=rd.userData.P;idleP(P,t,3,true);P.arms[0].rotation.x=-1.25;P.arms[1].rotation.x=-1.3;P.head.rotation.x=.3;});
  var pg=pigeon();g.add(pg);
  A(walker(pg,[[1.5,.2,.5],[.6,-.3,.8],[1.2,-.9,1.0],[2.0,-.1,.5]],.35));
  A(function(t){var a=pg.userData.A;a.head.position.z=.1+Math.max(0,Math.sin(t*5))*.03;a.head.rotation.x=Math.max(0,Math.sin(t*5))*.5;
    a.legs[0].rotation.x=Math.sin(t*10)*.5;a.legs[1].rotation.x=-Math.sin(t*10)*.5;});
  return g;
};

/* ═════════ 3. skkustation (성균관대역 1호선) ═════════ */
R.skkustation=function(G3,Kit){
  G=G3;var g=new T.Group(),A=rig(g);
  var ft=CV(256,256,function(x,W,H){x.fillStyle='#cfd3da';x.fillRect(0,0,W,H);x.strokeStyle='#b7bcc6';x.lineWidth=3;x.strokeRect(0,0,W,H);x.fillStyle='rgba(255,255,255,.3)';x.fillRect(0,0,W/2,H/2);});
  ft.t.wrapS=ft.t.wrapT=T.RepeatWrapping;ft.t.repeat.set(5,4);
  var fl=M(new T.PlaneGeometry(5.6,4.4),TM(ft.t),g,0,0,.8);fl.rotation.x=-PI/2;
  bx(g,5.6,.012,.14,0xf2c83a,0,.012,2.94);bx(g,5.6,.01,.34,0xe8ca58,0,.008,2.76,{roughness:1});
  for(var i=0;i<28;i++)bx(g,.08,.014,.08,0xd9a82a,-2.65+i*.2,.014,2.76);
  // 선로 구덩이
  bx(g,5.6,.02,.8,0x3a3d46,0,-.55,3.4);bx(g,5.6,.55,.04,0xb4bac4,0,-.28,3.02);
  [3.2,3.55].forEach(function(z){bx(g,5.6,.03,.04,0x9aa0aa,0,-.5,z);});
  for(var i=0;i<12;i++)bx(g,.1,.03,.6,0x6a5a48,-2.5+i*.45,-.53,3.4);
  // 벽
  bx(g,5.6,2.9,.16,0xb9bdc6,0,1.45,3.7);bx(g,5.6,.5,.02,0x2f5fa8,0,.3,3.6);
  bx(g,.16,2.9,5.2,0xe9ecf1,-2.78,1.45,1.2);bx(g,.16,2.9,5.2,0xe9ecf1,2.78,1.45,1.2);
  bx(g,.02,.18,5.2,0x2f6db5,-2.68,1.0,1.2);bx(g,.02,.18,5.2,0x2f6db5,2.68,1.0,1.2);
  light(g,0xfff4e0,.65,0,2.5,1.5,9);
  // 열차(코레일 1호선: 은백색 + 파란 띠)
  var tr=grp(g,0,0,3.4);
  bx(tr,5.8,1.7,.5,0xe4e8ee,0,.6,.0);M(CYL(.3,.3,5.8,16),MAT(0xe4e8ee),tr,0,1.45,0).rotation.z=PI/2;
  bx(tr,5.8,.22,.02,0x1060b8,0,.45,-.26);bx(tr,5.8,.05,.02,0x9ad0ff,0,.62,-.26);bx(tr,5.8,.3,.02,0x24334f,0,1.0,-.26,{roughness:.3});
  [-2.5,-1.8,-.9,.9,1.8,2.5].forEach(function(x){eb(tr,.55,.24,.02,0x333f58,0xfff0c8,.3,x,1.0,-.272);});
  var doors=[];[-1.3,0,1.3].forEach(function(x){eb(tr,.62,1.1,.02,0xfff0cc,0xffe8b0,.8,x,.55,-.262);
    var l=bx(tr,.32,1.1,.03,0x3a6fb8,x-.16,.55,-.282),r=bx(tr,.32,1.1,.03,0x3a6fb8,x+.16,.55,-.282);doors.push([l,r,x]);
    eb(tr,.16,.2,.02,0x8ec4ff,0x8ec4ff,.3,x-.16,.9,-.3);eb(tr,.16,.2,.02,0x8ec4ff,0x8ec4ff,.3,x+.16,.9,-.3);});
  PL(tr,SIGN(256,80,[['1',.7,'#fff','900']],{bg:'#0052a4'}),.2,.2,-2.2,1.35,-.27);
  A(function(t){var ph=((t+3)%12)/12,k=ph>.2&&ph<.65?Math.min(1,Math.min(ph-.2,.65-ph)*14):0;for(var i=0;i<3;i++){doors[i][0].position.x=doors[i][2]-.16-.26*k;doors[i][1].position.x=doors[i][2]+.16+.26*k;}});
  // 역명판
  var nm=SIGN(768,200,[['성균관대  成均館大',.3,'#fff','900'],['Sungkyunkwan Univ.',.2,'#cfe8ff','700']],{bg:'#0052a4',bd:'#fff',bw:8});
  PL(g,nm,2.4,.62,0,2.45,3.6,PI,.35);
  [-2.0,2.0].forEach(function(x){PL(g,SIGN(512,180,[['◀ 의왕',.3,'#fff','700'],['성균관대',.3,'#ffe27a','900'],['화서 ▶',.3,'#fff','700']],{bg:'#0e3f80'}),x<0?.9:.9,.5,x,2.1,3.6,PI,.3);});
  // 기둥 + 사인
  [-2.45,2.45].forEach(function(x){bx(g,.3,2.9,.3,0xd6dae2,x,1.45,3.2);bx(g,.31,.3,.31,0x0052a4,x,1.15,3.2);
    PL(g,SIGN(256,120,[['성균관대',.4,'#fff','900'],['Sungkyunkwan Univ.',.17,'#cfe8ff','700']],{bg:'#0052a4'}),.5,.24,x,1.15,3.04,PI,.2);
    PL(g,SIGN(256,200,[['⚠',.4,'#222','900'],['안전선 안쪽',.22,'#222','900'],['Mind the gap',.16,'#222','700']],{bg:'#f2c83a'}),.4,.3,x,.5,3.04,PI,0);});
  // 노선도(좌측 벽)
  var map=CV(1024,256,function(x,W,H){x.fillStyle='#f4f6fa';x.fillRect(0,0,W,H);x.fillStyle='#0052a4';x.fillRect(0,0,W,50);x.font='700 30px '+FONT;x.fillStyle='#fff';x.textAlign='left';x.textBaseline='middle';x.fillText('1호선 노선도 Line 1 Route Map',16,26);
    x.strokeStyle='#0052a4';x.lineWidth=14;x.beginPath();x.moveTo(40,150);x.lineTo(W-40,150);x.stroke();
    var st=['군포','당정','의왕','성균관대','화서','수원','세류'];st.forEach(function(s,i){var px=90+i*140,cur=i===3;x.fillStyle=cur?'#ff4a4a':'#fff';x.strokeStyle='#0052a4';x.lineWidth=7;x.beginPath();x.arc(px,150,cur?22:14,0,7);x.fill();x.stroke();
      x.fillStyle=cur?'#d02a2a':'#223';x.font=(cur?'900 36px ':'700 30px ')+FONT;x.textAlign='center';x.fillText(s,px,i%2?205:100);if(cur){x.font='700 22px '+FONT;x.fillText('Sungkyunkwan Univ.',px,235);}});
    x.font='700 24px '+FONT;x.fillStyle='#667';x.textAlign='left';x.fillText('◀ 서울·인천',20,240);x.textAlign='right';x.fillText('수원·병점 ▶',W-20,240);});
  bx(g,.04,1.0,3.4,0x1f3a66,-2.69,1.65,1.4);PL(g,map,3.3,.86,-2.665,1.65,1.4,PI/2,.15);
  // 자판기(우)
  var vm=grp(g,2.5,0,1.7,-PI/2);bx(vm,.52,1.0,.34,0xd8453a,0,.5,0);
  var vt=CV(128,256,function(x,W,H){x.fillStyle='#fff';x.fillRect(0,0,W,H);var cols=['#e8453a','#3aa6e8','#f2c83a','#58b868','#a868d8','#f08a3a'];for(var r=0;r<4;r++)for(var c=0;c<3;c++){x.fillStyle=cols[(r*3+c)%6];rr(x,10+c*38,10+r*50,26,40,6);x.fill();}x.fillStyle='#223';x.fillRect(10,215,108,28);});
  PL(vm,vt,.3,.62,-.06,.66,.175,0,.5);bx(vm,.34,.1,.02,0x222,-.0,.18,.175);es(vm,.02,0x66ff88,0x66ff88,1,.2,.3,.18);bx(vm,.52,.06,.36,0xf2f2f2,0,1.02,0);
  PL(vm,SIGN(256,60,[['Drinks 음료',.6,'#fff','900']],{bg:'#a82a22'}),.44,.1,0,.97,.176);
  // 벤치
  var bn=grp(g,-2.5,0,1.0,PI/2);bx(bn,1.1,.05,.34,0x2f6db5,0,.28,0);bx(bn,1.1,.3,.04,0x2f6db5,0,.5,-.16);bx(bn,.04,.28,.3,0x555e6e,-.5,.14,0);bx(bn,.04,.28,.3,0x555e6e,.5,.14,0);
  bx(g,.3,.5,.3,0x6a7484,2.55,.25,.5);cy(g,.12,.1,.4,0x7a8494,2.55,.2,2.5,0,10);
  // 주민
  var s1=person({top:0xf0b8c0,bot:0x4a5a7a,hs:'long',hair:0x3a2a20,pack:0x3a7a9a,s:.98});g.add(s1);
  A(walker(s1,[[-1.9,1.2,.5,PI],[-.4,1.6,1.4,PI,function(P,t){P.arms[0].rotation.x=-1.25;P.arms[1].rotation.x=-1.3;P.head.rotation.x=.3;}],[1.3,1.0,.6,PI],[.2,.4,1.0,PI]],.5));
  var s2=person({top:0x6a8f6a,bot:0x3a4050,hs:'short',hair:0x2a2a2a,glasses:true,pack:0xe0a030,s:1.04});s2.position.set(.9,0,2.45);s2.rotation.y=PI;g.add(s2);
  A(function(t){var P=s2.userData.P;idleP(P,t,1);P.arms[0].rotation.x=-1.0;P.arms[1].rotation.x=-.7;P.head.rotation.y=Math.sin(t*.7)*.5;P.head.rotation.x=Math.sin(t*3.5)*.06;P.up.rotation.z=Math.sin(t*3.5)*.03;});
  var s3=person({top:0xd8d048,bot:0x4a4a60,hs:'bun',hair:0x6a4a38,s:.94});s3.position.set(-2.46,0,.45);s3.rotation.y=PI/2;g.add(s3);sitP(s3,.3);
  A(function(t){var P=s3.userData.P;idleP(P,t,2,true);P.arms[0].rotation.x=-1.35;P.arms[1].rotation.x=-1.35;P.head.rotation.x=.35;});
  var ct=cat({c:0x8a8f9a,c2:0xeeeeee,dk:0x666a74,eye:0xd8b040});ct.position.set(-2.45,.33,1.4);ct.rotation.y=PI/2;g.add(ct);loafCat(ct);ct.scale.setScalar(1.15);
  A(function(t){catIdle(ct.userData.A,t,1);});
  return g;
};

/* ═════════ 4. skku (도서관/강의실) ═════════ */
R.skku=function(G3,Kit){
  G=G3;var g=new T.Group(),A=rig(g);
  g.add(Kit.shell(0xc9a674,0xf0e8d6,{side:0xe8dfca,base:0x6b4a30,rug:0x2f6a4a}));
  light(g,0xffe2b0,.7,0,2.4,1.6,9);
  var GR=0x0b4d33;
  // 책 텍스처
  var bkT=CV(512,320,function(x,W,H){x.fillStyle='#7a5a38';x.fillRect(0,0,W,H);var cols=['#d8584a','#4a7ac8','#e8c050','#4aa880','#a868c8','#e88a4a','#f0e8d0','#2f6a8a','#c85a8a','#6aa84a'];
    for(var r=0;r<5;r++){var y0=r*64+6;x.fillStyle='#caa070';x.fillRect(0,y0+52,W,10);var xx=6;while(xx<W-14){var w=10+Math.random()*16,h=36+Math.random()*16;x.fillStyle=cols[Math.floor(Math.random()*cols.length)];x.fillRect(xx,y0+52-h,w,h);x.fillStyle='rgba(255,255,255,.4)';x.fillRect(xx+2,y0+52-h+6,w-4,3);xx+=w+1;}}});
  [[-1,-2.52,PI/2],[1,2.52,-PI/2]].forEach(function(q){var c=grp(g,q[1],0,1.55,q[2]);
    bx(c,2.9,2.3,.3,0x6b4a30,0,1.15,-.0);bx(c,3.0,.08,.34,0x8a6240,0,2.32,0);PL(c,bkT,2.8,2.1,0,1.15,.155,0,.0);
    for(var i=0;i<6;i++)bx(c,2.9,.04,.3,0x8a6240,0,.05+i*.42,.0);}
  );
  // 이동식 사다리(좌)
  [[-.3,0],[.3,0]].forEach(function(q){bx(g,.04,2.0,.04,0x8a6a44,-2.38,1.0,.6+q[0]);});for(var i=0;i<7;i++)bx(g,.04,.03,.6,0x8a6a44,-2.38,.25+i*.28,.6);
  // 후면: 스크린/칠판/게시판/배너
  var slide=SIGN(640,360,[['동양고전 강독',.17,'#0b4d33','900'],['東洋古典 · Classical Readings',.11,'#444','700'],['論語  學而時習之',.16,'#b0702a','900'],['不亦說乎  ·  Week 7',.1,'#666','500']],{bg:'#fbf8ec',bd:'#0b4d33',bw:10});
  bx(g,1.9,1.15,.04,0x333,.0,1.65,3.58);PL(g,slide,1.8,1.05,0,1.65,3.555,PI,.25);
  bx(g,2.0,.04,.06,0x555,0,2.26,3.54);
  var bd=SIGN(512,320,[['오늘의 강의',.14,'#f4f0d8','900'],['고전 읽기 · 11시',.11,'#cfe','500'],['〈논어〉 ch.1',.11,'#cfe','500'],['과제: 독서노트',.1,'#ffe27a','700']],{bg:'#2d4a3a',bd:'#8a6a44',bw:14});
  PL(g,bd,.9,.6,-1.85,1.75,3.58,PI,0);
  var cork=SIGN(512,320,[['스터디 모집!',.14,'#a83a2a','900'],['SKKU Library 24h',.11,'#245','700'],['학생 환영 學',.12,'#333','700'],['동아리 박람회 ▶',.1,'#6a2a8a','700']],{bg:'#d8b078',bd:'#8a6a44',bw:12});
  PL(g,cork,.9,.6,1.85,1.75,3.58,PI,0);
  [[-2.4,.55],[2.4,.55]].forEach(function(q){bx(g,.5,1.25,.03,GR,q[0],2.2,3.57);bx(g,.5,.05,.05,0xd8c070,q[0],2.84,3.57);
    PL(g,CV(256,600,function(x,W,H){x.fillStyle='#0b4d33';x.fillRect(0,0,W,H);ginkgo(x,W/2,110,70,'#f2c24a');x.fillStyle='#f4f0d8';x.textAlign='center';x.textBaseline='middle';
      var tx='成均館大學校';for(var i=0;i<tx.length;i++){x.font='900 52px '+FONT;x.fillText(tx[i],W/2,230+i*56);}x.font='700 24px '+FONT;x.fillStyle='#f2c24a';x.fillText('SKKU 1398',W/2,H-34);}),.46,1.1,q[0],2.2,3.55,PI);});
  // 긴 열람 책상 + 노트북 학생
  bx(g,3.2,.05,.34,0x9c7a4e,0,.55,3.22);[-1.5,1.5].forEach(function(x){bx(g,.06,.55,.3,0x7a5a38,x,.275,3.22);});
  [-.9,.1,1.1].forEach(function(x,i){bx(g,.28,.02,.2,0xcfd3da,x,.575,3.2);var lid=bx(g,.28,.2,.015,0xb8bcc6,x,.67,3.3);lid.rotation.x=-.2;eb(g,.24,.16,.01,0x9ad0ff,0x8ec4ff,.6,x,.67,3.29).rotation.x=-.2;
    var ch=grp(g,x,0,3.48);bx(ch,.3,.04,.28,0x2f6a4a,0,.3,0);bx(ch,.3,.26,.04,0x2f6a4a,0,.46,.14);bx(ch,.04,.3,.04,0x555,-.12,.15,-.1);bx(ch,.04,.3,.04,0x555,.12,.15,-.1);});
  [0xfff0c0].forEach(function(c){var lp=grp(g,1.45,.57,3.22);cy(lp,.04,.05,.02,0x555,0,0,0,0,8);cy(lp,.008,.008,.3,0x555,0,.15,0,0,5);es(lp,.07,c,0xffd890,1.1,0,.32,0,1,.6,1);});
  // 은행나무 화분 + 지구본
  var gk=grp(g,-2.4,0,3.3);cy(gk,.2,.15,.28,0xd8b080,0,.14,0,0,12);cy(gk,.04,.06,.9,0x7a5a3a,0,.7,0,0,8);[[0,1.35,0,.32],[.2,1.1,.05,.22],[-.2,1.15,-.05,.24],[0,1.6,.04,.2]].forEach(function(q){sp(gk,q[3],0xf2c24a,q[0],q[1],q[2],1,.85,1);});
  for(var i=0;i<6;i++)M(gc('lf',function(){return new T.CircleGeometry(.05,6);}),MAT(0xf2c24a),g,-2.2+Math.sin(i*2.1)*.35,.012,3.0-i*.04).rotation.x=-PI/2;
  var gl=grp(g,2.4,0,3.3);cy(gl,.08,.1,.05,0x6b4a30,0,.025,0,0,10);cy(gl,.02,.02,.6,0x6b4a30,0,.3,0,0,6);sp(gl,.2,0x4a7ac8,0,.78,0);var ring=M(TOR(.24,.012,PI*2),MAT(0xd8c070),gl,0,.78,0);ring.rotation.y=.7;
  // 시계
  M(CYL(.16,.16,.04,20),MAT(0xffffff),g,0,2.5,3.57).rotation.x=PI/2;
  PL(g,CV(128,128,function(x,W,H){x.strokeStyle='#223';x.lineWidth=6;x.beginPath();x.arc(64,64,56,0,7);x.stroke();x.lineWidth=5;x.beginPath();x.moveTo(64,64);x.lineTo(64,26);x.moveTo(64,64);x.lineTo(92,76);x.stroke();}),.3,.3,0,2.5,3.54,PI,0,true);
  // 전경 스터디 데스크(좌) + 고양이 책더미(우)
  var d1=grp(g,-1.65,0,-.95);bx(d1,1.0,.05,.5,0x9c7a4e,0,.5,0);[-.45,.45].forEach(function(x){bx(d1,.05,.5,.45,0x7a5a38,x,.25,0);});
  bx(d1,.3,.02,.22,0xcfd3da,0,.535,.0);var lid1=bx(d1,.3,.22,.015,0xb8bcc6,0,.65,.12);lid1.rotation.x=.2;eb(d1,.26,.18,.01,0x9ad0ff,0x8ec4ff,.6,0,.65,.112).rotation.x=.2;
  bx(d1,.2,.05,.14,0xd8584a,-.35,.55,0);bx(d1,.18,.05,.13,0x4a7ac8,-.35,.6,0);
  var d2=grp(g,1.65,0,-.95);bx(d2,1.0,.05,.5,0x9c7a4e,0,.5,0);[-.45,.45].forEach(function(x){bx(d2,.05,.5,.45,0x7a5a38,x,.25,0);});
  [[-.2,0xd8584a],[-.2,0x4aa880],[-.2,0x4a7ac8]].forEach(function(q,i){bx(d2,.3-i*.02,.06,.22,q[1],q[0],.56+i*.06,0);});bx(d2,.2,.02,.28,0xf0e8d0,.3,.535,0);
  // 주민
  var pf=person({top:0x6a4a5a,bot:0x3a3a48,hs:'bald',glasses:true,bow:true,s:1.1});pf.userData.P.head.children.length;g.add(pf);
  // 교수 흰머리: 옆머리 구
  sp(pf.userData.P.head,.06,0xdedede,-.2,-.04,-.02,.6,1.2,.8);sp(pf.userData.P.head,.06,0xdedede,.2,-.04,-.02,.6,1.2,.8);sp(pf.userData.P.head,.15,0xdedede,0,.05,-.1,1,.6,.9);
  var ptr=cy(pf.userData.P.arms[1],.012,.012,.42,0x8a5a2a,0,-.3,.06,0,5);ptr.rotation.x=PI/2.4;
  A(walker(pf,[[-1.85,2.7,2.0,PI,function(P,t){P.arms[1].rotation.x=-1.4+Math.sin(t*2)*.25;P.head.rotation.y=Math.sin(t*1)*.3;}],[-.6,2.6,1.6,PI,function(P,t){P.arms[1].rotation.x=-2.0;P.arms[0].rotation.x=-.5+Math.sin(t*3)*.2;}],[1.2,2.7,1.2,PI]],.4));
  [[-.9,0xf0a0a8,'long'],[.1,0x8ab0d8,'short'],[1.1,0xb8d878,'bun']].forEach(function(q,i){var st=person({top:q[1],bot:0x4a5068,hs:q[2],hair:i===1?0x2a2a2a:0x5a3a28,s:.84,glasses:i===1});st.position.set(q[0],0,3.47);st.rotation.y=PI;g.add(st);sitP(st,.3);
    A(function(t){var P=st.userData.P;idleP(P,t,i*2,true);var k=Math.sin(t*(3+i)+i);P.arms[0].rotation.x=-1.35+k*.08;P.arms[1].rotation.x=-1.35-k*.08;P.head.rotation.x=.2+Math.max(0,Math.sin(t*.7+i))*.1;});});
  var sd=person({top:0x4a8a8a,bot:0x3a3f50,hs:'short',hair:0x3a2a20,s:.95,pack:0xd8584a});sd.position.set(-1.65,0,-.55);sd.rotation.y=PI;g.add(sd);sitP(sd,.3);
  A(function(t){var P=sd.userData.P;idleP(P,t,5,true);P.arms[0].rotation.x=-1.5+Math.sin(t*5)*.06;P.arms[1].rotation.x=-1.5-Math.sin(t*5)*.06;P.head.rotation.x=.25;});
  var ct=cat({c:0xe9a45d,c2:0xfbeed9,dk:0xc27b3a});ct.position.set(1.95,.76,-.95);ct.rotation.y=PI*1.1;g.add(ct);loafCat(ct);
  A(function(t){catIdle(ct.userData.A,t,2);});
  return g;
};

/* ═════════ 5. skkuhall (본관/기념관 로비) ═════════ */
R.skkuhall=function(G3,Kit){
  G=G3;var g=new T.Group(),A=rig(g);
  var fl=CV(256,256,function(x,W,H){x.fillStyle='#b98a5c';x.fillRect(0,0,W,H);x.strokeStyle='#a3764a';x.lineWidth=2;for(var i=0;i<8;i++){x.beginPath();x.moveTo(0,i*32);x.lineTo(W,i*32);x.stroke();}for(i=0;i<8;i++){x.beginPath();x.moveTo((i*53)%W,(i%2)*32);x.lineTo((i*53)%W,(i%2)*32+32);x.stroke();}});
  fl.t.wrapS=fl.t.wrapT=T.RepeatWrapping;fl.t.repeat.set(3,3);
  var fp=M(new T.PlaneGeometry(5.6,5.2),TM(fl.t),g,0,0,1.2);fp.rotation.x=-PI/2;
  var cp=M(new T.PlaneGeometry(1.5,5.0),MAT(0x9a2a30,{roughness:1}),g,0,.008,1.2);cp.rotation.x=-PI/2;[-.7,.7].forEach(function(x){var b=M(new T.PlaneGeometry(.06,5.0),MAT(0xd8b050,{roughness:1}),g,x,.01,1.2);b.rotation.x=-PI/2;});
  bx(g,5.6,2.9,.16,0xf0e4cf,0,1.45,3.7);bx(g,.16,2.9,5.2,0xe8d8bc,-2.78,1.45,1.2);bx(g,.16,2.9,5.2,0xe8d8bc,2.78,1.45,1.2);
  bx(g,5.6,.18,.2,0x5a3a26,0,.09,3.63);
  light(g,0xffe4b8,.8,0,2.4,1.6,9);
  // 한옥 보/기둥/단청
  var dan=CV(1024,64,function(x,W,H){x.fillStyle='#1f6a5a';x.fillRect(0,0,W,H);for(var i=0;i<16;i++){var X=i*64;x.fillStyle='#2f8a6a';x.fillRect(X+4,6,56,H-12);x.fillStyle='#c0392b';x.beginPath();x.arc(X+32,32,16,0,7);x.fill();x.fillStyle='#f2c24a';x.beginPath();x.arc(X+32,32,7,0,7);x.fill();x.fillStyle='#2a5aa8';x.fillRect(X+4,H-12,56,6);}});
  bx(g,5.6,.2,.26,0x5a3a26,0,2.78,3.52);PL(g,dan,5.5,.2,0,2.55,3.55,PI,.15);bx(g,5.6,.12,.3,0x4a2e1e,0,2.4,3.5);
  for(var i=0;i<9;i++)bx(g,.16,.1,.12,0x6b4a2e,-2.4+i*.6,2.88,3.45);
  [-2.55,-1.6,1.6,2.55].forEach(function(x){cy(g,.1,.11,2.9,0x7a3f2a,x,1.45,3.42,0,12);bx(g,.3,.16,.3,0x4a2e1e,x,2.7,3.42);cy(g,.15,.15,.1,0x4a2e1e,x,.05,3.42,0,12);});
  bx(g,.26,.2,5.2,0x5a3a26,-2.6,2.78,1.2);bx(g,.26,.2,5.2,0x5a3a26,2.6,2.78,1.2);
  PL(g,dan,5.0,.2,-2.64,2.5,1.2,PI/2,.1);PL(g,dan,5.0,.2,2.64,2.5,1.2,-PI/2,.1);
  // 현판/엠블럼
  var plq=SIGN(1024,300,[['成均館大學校',.25,'#f2d070','900'],['성균관대학교',.25,'#fff6d8','900'],['SUNGKYUNKWAN UNIVERSITY · 1398',.13,'#f2d070','700']],{bg:'#0b4d33',bd:'#d8b050',bw:14});
  bx(g,2.9,.86,.08,0x4a2e1e,0,2.0,3.56);PL(g,plq,2.7,.76,0,2.0,3.51,PI,.35);
  var emb=CV(256,256,function(x,W,H){x.fillStyle='#0b4d33';x.beginPath();x.arc(128,128,124,0,7);x.fill();x.strokeStyle='#f2c24a';x.lineWidth=10;x.beginPath();x.arc(128,128,108,0,7);x.stroke();ginkgo(x,128,112,62,'#f2c24a');x.fillStyle='#fff6d8';x.font='900 30px '+FONT;x.textAlign='center';x.fillText('SKKU',128,196);x.font='700 18px '+FONT;x.fillText('1398',128,224);},true);
  var em=M(new T.CircleGeometry(.36,24),TM(emb.t,.3),g,0,1.2,3.54);em.rotation.y=PI;
  // 초상화(양벽)
  var por=function(seed){return CV(160,220,function(x,W,H){x.fillStyle=seed%2?'#e8dcc0':'#d8e0d0';x.fillRect(0,0,W,H);x.fillStyle='#2a2a30';x.beginPath();x.ellipse(80,150,56,70,0,0,7);x.fill();x.fillStyle='#f0d4b4';x.beginPath();x.arc(80,86,30,0,7);x.fill();
    x.fillStyle='#1c1c20';x.fillRect(46,52,68,10);x.fillRect(62,28,36,30);x.fillStyle='#222';x.fillRect(64,84,6,6);x.fillRect(92,84,6,6);x.fillRect(70,104,22,3);x.fillStyle='#d8b050';x.fillRect(0,H-12,W,12);});};
  [.5,1.5,2.5].forEach(function(z,i){[[-2.68,PI/2],[2.68,-PI/2]].forEach(function(q,j){bx(g,.06,.62,.46,0x6b4a2e,q[0]*.998,1.75,z);PL(g,por(i+j),.36,.5,q[0]*.985,1.75,z,q[1]);});});
  // 장식함/트로피
  function trophy(p,x,y,z,c){cy(p,.05,.07,.02,0x3a2a1a,x,y,z,0,10);cy(p,.015,.015,.1,c,x,y+.06,z,0,6);var cup=cy(p,.07,.035,.1,c,x,y+.15,z,0,12);[-1,1].forEach(function(s){sp(p,.03,c,x+s*.08,y+.15,z,.5,1,.5);});return cup;}
  function tcase(x,z,ry){var k=grp(g,x,0,z,ry);bx(k,.9,.5,.4,0x5a3a26,0,.25,0);bx(k,.9,.04,.44,0x3a2418,0,.52,0);M(BOX(.86,.8,.38),MAT(0xbfe4ff,{roughness:.1,transparent:true,opacity:.25}),k,0,.94,0);
    bx(k,.9,.04,.4,0x5a3a26,0,1.36,0);bx(k,.84,.02,.36,0xf0e8d6,0,.55,0);trophy(k,-.25,.57,0,0xe8c050);trophy(k,.05,.57,0,0xd4d8de);sp(k,.07,0xf4f4ee,.3,.63,0);bx(k,.4,.02,.2,0x0b4d33,0,.9,.0);es(k,.04,0xf2c24a,0xf2c24a,.8,-.2,.95,0);es(k,.04,0xe8e8f0,0xffffff,.5,0,.95,0);
    PL(k,SIGN(256,64,[['우승 트로피 Trophies',.5,'#f2d070','700']],{bg:'#0b4d33'}),.5,.12,0,1.28,.2);return k;}
  tcase(-.95,3.25,PI);tcase(2.5,1.6,-PI/2);
  // 동상(유생)
  var st=grp(g,-2.25,0,3.2);cy(st,.3,.34,.26,0x8a8a90,0,.13,0,0,14);cy(st,.22,.26,.1,0x9a9aa2,0,.31,0,0,14);
  var bz=0x8a6a40;cy(st,.1,.24,.55,bz,0,.62,0,0,14);sp(st,.18,bz,0,.82,0,1,.7,1);sp(st,.12,bz,0,1.05,0);cy(st,.07,.06,.1,0x2a2218,0,1.2,0,0,10);cy(st,.2,.2,.012,0x2a2218,0,1.15,0,0,14);
  var bk=bx(st,.2,.04,.14,0xd8c8a0,.0,.72,.2);bk.rotation.x=.3;
  PL(st,SIGN(256,64,[['유생상 Scholar',.5,'#f2d070','700']],{bg:'#2a2218'}),.34,.09,0,.3,.34,0,0);
  // 안내 데스크
  var ds=grp(g,1.5,0,3.18);bx(ds,1.7,.55,.3,0x6b4a2e,0,.275,0);bx(ds,1.76,.04,.36,0xc9a066,0,.57,0);bx(ds,.3,.03,.2,0xcfd3da,.4,.595,0);bx(ds,.3,.18,.015,0xb8bcc6,.4,.7,-.06).rotation.x=-.2;
  PL(ds,SIGN(512,96,[['안내 INFORMATION',.5,'#f2d070','700']],{bg:'#0b4d33',bd:'#d8b050',bw:5}),1.2,.22,0,.3,.155);
  PL(g,SIGN(256,100,[['안내 Info',.45,'#fff','900'],['STUDENT SERVICE',.2,'#ffe27a','700']],{bg:'#0b4d33'}),.8,.32,1.9,1.55,3.58,PI);
  // 깃발
  [-1.9,0].forEach(function(x,i){if(i===1)return;});
  var fp1=grp(g,-2.5,0,.1);cy(fp1,.02,.02,1.8,0x8a6a44,0,.9,0,0,6);var fg=PL(fp1,CV(128,200,function(x,W,H){x.fillStyle='#0b4d33';x.fillRect(0,0,W,H);ginkgo(x,64,80,40,'#f2c24a');x.fillStyle='#fff';x.font='700 22px '+FONT;x.textAlign='center';x.fillText('SKKU',64,160);}),.34,.5,.2,1.5,0,PI/2);
  A(function(t){fg.rotation.y=PI/2+Math.sin(t*1.6)*.15;});
  // 주민
  var gd=person({top:0x0b4d33,bot:0x2a2f3a,hs:'long',hair:0x2a1c14,sash:0xf2c24a,s:.86,lan:0xf2c24a});gd.position.set(1.0,0,3.5);gd.rotation.y=PI;g.add(gd);
  A(function(t){var P=gd.userData.P;idleP(P,t,0);P.arms[1].rotation.x=-2.3+Math.sin(t*3.4)*.35;P.arms[1].rotation.z=-.25;P.arms[0].rotation.x=-.5;});
  var sd=person({top:0xd8a0b8,bot:0x4a5068,hs:'twin',hair:0x3a2418,pack:0x4a7ac8,s:.95});g.add(sd);
  A(walker(sd,[[-1.9,1.3,.6,PI],[1.7,1.2,.5,PI],[1.7,2.5,.6,PI],[-1.6,2.5,.8,PI]],.5));
  var sv=person({top:0x6a8aa8,bot:0x3a3f50,hs:'short',hair:0x2a2a2a,glasses:true,s:1.03});sv.position.set(2.0,0,1.55);sv.rotation.y=-PI/2;g.add(sv);
  A(function(t){var P=sv.userData.P;idleP(P,t,3);P.arms[1].rotation.x=-1.5+Math.sin(t*1.2)*.1;P.head.rotation.x=Math.sin(t*.8)*.1;P.head.rotation.y=-.2+Math.sin(t*.6)*.2;});
  var gr=person({top:0x14281c,bot:0x14281c,hs:'long',hair:0x3a2418,hat:'grad',sash:0xf2c24a,s:1.0});gr.position.set(-1.2,0,1.6);gr.rotation.y=PI;g.add(gr);
  var hat=bx(gr,.38,.025,.38,0x1d1d2c,0,0,0);hat.visible=false;
  A(function(t){var P=gr.userData.P;idleP(P,t,1);var k=(t%4)/4;P.arms[0].rotation.x=-2.8*Math.min(1,k*5)*(k<.4?1:0);P.arms[0].rotation.z=-.3;
    var hd=P.head.children;});
  var dg=dog({c:0xd8a060,c2:0xf8e8c8});g.add(dg);
  A(walker(dg,[[-.8,.2,1.5,PI],[.4,.9,1.2,PI*.6],[1.0,-.1,1.4,PI*.3],[-.2,-.5,1.0,PI]],.5));
  return g;
};

/* ═════════ 6. cjpark (CJ 블로썸파크) ═════════ */
R.cjpark=function(G3,Kit){
  G=G3;var g=new T.Group(),A=rig(g);
  var fl=CV(256,256,function(x,W,H){x.fillStyle='#ecebe6';x.fillRect(0,0,W,H);x.strokeStyle='#d6d4cd';x.lineWidth=3;x.strokeRect(0,0,W,H);x.fillStyle='rgba(255,255,255,.5)';x.fillRect(0,0,W/2,H/2);});
  fl.t.wrapS=fl.t.wrapT=T.RepeatWrapping;fl.t.repeat.set(5,5);
  var fp=M(new T.PlaneGeometry(5.6,5.2),TM(fl.t),g,0,0,1.2);fp.rotation.x=-PI/2;
  var wd=M(new T.PlaneGeometry(1.6,.8),MAT(0xd8b48a,{roughness:.8}),g,1.55,.008,-.95);wd.rotation.x=-PI/2;
  bx(g,5.6,2.9,.16,0xf5f4f0,0,1.45,3.7);bx(g,.16,2.9,5.2,0xf2f1ec,-2.78,1.45,1.2);bx(g,.16,2.9,5.2,0xf2f1ec,2.78,1.45,1.2);bx(g,5.6,.18,.2,0xd8d6cf,0,.09,3.63);
  light(g,0xfff2dc,.7,0,2.5,1.6,9);
  // 유리 아트리움(뒷벽 좌)
  var sky=CV(256,256,function(x,W,H){var gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#9fd0f2');gr.addColorStop(1,'#eaf6ff');x.fillStyle=gr;x.fillRect(0,0,W,H);x.fillStyle='rgba(255,255,255,.8)';[[40,60,50],[150,40,60],[190,110,40]].forEach(function(c){x.beginPath();x.ellipse(c[0],c[1],c[2],c[2]*.4,0,0,7);x.fill();});x.fillStyle='rgba(120,150,170,.5)';x.fillRect(20,170,30,86);x.fillRect(70,150,40,106);x.fillRect(140,180,36,76);x.fillRect(190,160,50,96);});
  PL(g,sky,2.8,2.1,-1.25,1.65,3.58,PI,.35);
  for(var i=0;i<5;i++)bx(g,.05,2.1,.06,0xffffff,-2.65+i*.7,1.65,3.54);[.6,1.65,2.7].forEach(function(y){bx(g,2.8,.05,.06,0xffffff,-1.25,y,3.54);});
  // 아치/트러스
  [0.3,1.7,3.1].forEach(function(z){arch(g,z,0xffffff,2.74,.85,2.86);});
  // CJ 로고벽(좌측 벽)
  var logo=CV(768,420,function(x,W,H){x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#e6002d';x.font='900 250px '+FONT;x.textAlign='center';x.textBaseline='middle';x.fillText('CJ',W/2,170);
    x.font='900 54px '+FONT;x.fillStyle='#222';x.fillText('BLOSSOM PARK',W/2,320);x.font='700 40px '+FONT;x.fillStyle='#e6002d';x.fillText('CJ 블로썸파크',W/2,382);});
  bx(g,.06,1.7,3.2,0xe6002d,-2.7,1.6,1.7);PL(g,logo,3.0,1.55,-2.665,1.6,1.7,PI/2,.2);
  PL(g,SIGN(512,200,[['CJ',.5,'#e6002d','900'],['BLOSSOM PARK 블로썸파크',.17,'#333','900']],{bg:'#fff',bd:'#e6002d',bw:6}),1.3,.5,1.5,2.5,3.56,PI,.2);
  // 카페 카운터(뒷벽 우)
  var cc=grp(g,1.55,0,3.15);bx(cc,2.1,.55,.3,0x4a3a2e,0,.275,0);bx(cc,2.16,.05,.36,0xf0e8dc,0,.575,0);bx(cc,2.1,.2,.02,0xe6002d,0,.3,-.16);
  PL(cc,SIGN(512,80,[['CAFE  카페  咖啡',.5,'#fff','900']],{bg:'#4a3a2e'}),1.1,.17,0,.25,-.17,PI);
  // 에스프레소 머신
  bx(cc,.4,.2,.22,0xaab0ba,.6,.69,.0);bx(cc,.4,.04,.24,0x6a7080,.6,.8,0);[-.1,.1].forEach(function(x){cy(cc,.02,.02,.08,0x333,.6+x,.62,-.05,0,6);});cy(cc,.04,.03,.06,0xffffff,.6,.62,.0,0,8);
  // 빵 진열장
  M(BOX(.6,.22,.24),MAT(0xcfe8f4,{roughness:.1,transparent:true,opacity:.35}),cc,-.5,.7,0);bx(cc,.6,.03,.24,0xe8d8b8,-.5,.6,0);[-.7,-.55,-.4,-.3].forEach(function(x,i){sp(cc,.05,i%2?0xd8a050:0xe8b868,x,.65,.02,1.2,.7,1);});
  cy(cc,.09,.09,.02,0xe8e0d0,-.05,.6,.05,0,14);sp(cc,.07,0xf0d4d8,-.05,.64,.05,1,.8,1);es(cc,.025,0xe6002d,0xe6002d,.8,.95,.7,0);
  [0,.3,.55].forEach(function(x,i){cy(cc,.035,.03,.07,0xfff6e8,.1+x*.5,.62,.1,0,8);});
  PL(g,SIGN(512,320,[['MENU',.14,'#fff','900'],['아메리카노  4,500',.12,'#ffe8c8','700'],['카페라떼  5,000',.12,'#ffe8c8','700'],['블로썸 에이드  5,500',.12,'#ffe8c8','700'],['美式咖啡 · Latte',.1,'#c8e0ff','700']],{bg:'#2a2a2e',bd:'#e6002d',bw:8}),1.1,.7,1.55,1.5,3.58,PI,.2);
  // 펜던트
  [1.0,1.55,2.1].forEach(function(x){cy(g,.006,.006,.35,0x333,x,2.3,2.85,0,4);es(g,.1,0xfff0d0,0xffd890,1.3,x,2.12,2.85,1,.8,1);});
  // 방문객 키오스크(좌측)
  var ks=grp(g,-2.45,0,.45,PI/2);cy(ks,.2,.22,.05,0x4a4f5e,0,.025,0,0,16);cy(ks,.05,.05,.7,0xe8eaee,0,.4,0,0,10);
  var sc=bx(ks,.46,.34,.05,0xf4f5f8,0,.88,.0);sc.rotation.x=-.25;var scr=eb(ks,.4,.28,.02,0x9ad8ff,0x8ec4ff,.9,0,.885,.03);scr.rotation.x=-.25;
  PL(ks,SIGN(256,64,[['방문객 Visitor',.55,'#fff','900']],{bg:'#e6002d'}),.4,.1,0,1.12,0);
  // 소파(우측) + 화분
  [.7,2.2].forEach(function(z,i){var s=grp(g,2.45,0,z,-PI/2);bx(s,1.2,.22,.5,0x6a8a9a,0,.2,0);bx(s,1.2,.34,.12,0x5a7a8a,0,.42,-.2);bx(s,.12,.3,.5,0x5a7a8a,-.6,.3,0);bx(s,.12,.3,.5,0x5a7a8a,.6,.3,0);bx(s,.4,.1,.38,i?0xe8c080:0xf0e0d0,.25,.36,.0);});
  [[-2.45,3.25,1.3],[2.45,3.28,1.15]].forEach(function(q){potPlant(g,q[0],q[1],q[2],0xffffff);});
  potPlant(g,2.5,1.45,.9,0xf2efe8);
  // 전경 카페 테이블
  var tb=grp(g,1.55,0,-.95);cy(tb,.28,.28,.04,0xf0e8dc,0,.5,0,0,16);cy(tb,.035,.05,.5,0x555,0,.25,0,0,8);cy(tb,.15,.15,.02,0x555,0,.01,0,0,10);cy(tb,.05,.04,.07,0xffffff,.1,.56,.05,0,8);cy(tb,.05,.04,.07,0xe6002d,-.1,.56,-.05,0,8);
  [-.38,.38].forEach(function(x){var c=grp(g,1.55+x,0,-.95);cy(c,.13,.13,.04,0xe6002d,0,.3,0,0,12);cy(c,.02,.02,.3,0x444,0,.15,0,0,5);});
  // 주민
  var bs=person({top:0xffffff,bot:0x2a2a30,apron:0x2a2a30,hs:'bun',hair:0x3a2418,lan:0xe6002d,s:.86});bs.position.set(1.5,0,3.5);bs.rotation.y=PI;g.add(bs);
  A(function(t){var P=bs.userData.P;idleP(P,t,0);P.arms[0].rotation.x=-1.2+Math.sin(t*2.4)*.25;P.arms[1].rotation.x=-1.0;P.head.rotation.x=.1;});
  var vs=person({top:0x6a9a7a,bot:0x4a5060,hs:'short',hair:0x2a2a2a,glasses:true,s:1.04});vs.position.set(-2.0,0,.5);vs.rotation.y=PI/2;g.add(vs);
  A(function(t){var P=vs.userData.P;idleP(P,t,1);P.arms[1].rotation.x=-1.4+Math.max(0,Math.sin(t*2.5))*.3;P.head.rotation.x=.12;});
  var vd=dog({c:0xf3efe6,c2:0xffffff,ear:0xe0d4bc});vd.position.set(-2.0,0,.05);vd.rotation.y=PI/2;g.add(vd);sitDog(vd);
  A(function(t){var D=vd.userData.A;D.tail.rotation.y=Math.sin(t*7)*.5;D.head.rotation.y=Math.sin(t*.9)*.3;});
  var st=person({top:0xe6002d,bot:0x2a2a30,hs:'short',hair:0x3a2418,lan:0xffffff,s:1.0,hat:null});g.add(st);
  A(walker(st,[[-1.4,2.3,.6,PI],[-.2,.6,1.0,PI*.5],[1.5,1.8,.8,PI]],.5));
  var rb=robot();g.add(rb);
  A(walker(rb,[[.7,1.6,1.4,PI,function(P,t){var a=P.arms[1];a.rotation.z=-1.6+Math.sin(t*6)*.3;}],[-.8,2.5,1.2,PI],[.4,.2,.8,PI]],.42));
  A(function(t){var a=rb.userData.A;a.head.rotation.y=Math.sin(t*1.2)*.3;a.body.position.y=Math.sin(t*3)*.01;a.eyes.forEach(function(e){e.scale.y=(Math.sin(t*.9)>.96)?.1:1.2;});var s=Math.sin(t*3.0);a.arms[0].rotation.z=-.25-s*.05;});
  var ct=cat({c:0xf4efe6,c2:0xffffff,dk:0xb0a898,eye:0x4a8ac8});ct.position.set(2.45,.42,.95);ct.rotation.y=-PI/2;g.add(ct);loafCat(ct);ct.rotation.y=-PI/2+.3;
  A(function(t){catIdle(ct.userData.A,t,3);});
  return g;
};

})();
