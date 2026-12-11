/* interiors_f.js — 실내 디오라마 F: studentunion / hanok / cjtower / cgv / oliveyoung / tlj / cjcafe / busstop / busstop2 / nm_hall
 * window.ROOM_BUILDERS[id]=function(G3,Kit){ return THREE.Group }. 치비 NPC/동물 키트 자체 포함. 방당 메시 ≤ 400. */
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


/* ───────── F 전용 도우미 ───────── */
var _s=11;function rn(){_s=(_s*16807)%2147483647;return (_s-1)/2147483646;}
function sgn(p,w,h,lines,o,x,y,z,ry,glow){return PL(p,SIGN(Math.max(160,Math.round(w*380)),Math.max(80,Math.round(h*380)),lines,o),w,h,x,y,z,ry,glow);}
function POST(bg,fg,t1,t2,acc,w,h){return CV(w||200,h||280,function(x,W,H){x.fillStyle=bg;x.fillRect(0,0,W,H);x.fillStyle=acc;x.beginPath();x.arc(W*.68,H*.28,W*.3,0,7);x.fill();
  x.fillStyle='rgba(255,255,255,.25)';x.fillRect(W*.1,H*.12,W*.3,H*.08);x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';
  x.font='900 '+Math.round(H*.13)+'px '+FONT;x.fillText(t1,W/2,H*.6,W*.9);x.font='700 '+Math.round(H*.075)+'px '+FONT;x.fillText(t2,W/2,H*.78,W*.9);x.fillRect(W*.15,H*.88,W*.7,H*.025);});}
function stool(p,x,z,c,h,r){h=h||.32;r=r||.14;cy(p,r,r,.04,c,x,h,z,0,12);cy(p,.035,.05,h,0x777b84,x,h/2,z,0,8);cy(p,r*.85,r*.85,.015,0x555a62,x,.008,z,0,10);}
function laptop(p,x,y,z,ry,col){var l=grp(p,x,y,z,ry);col=col||0xc6cad2;bx(l,.3,.016,.21,col,0,.008,0);bx(l,.2,.004,.09,0x8a8f98,0,.018,.04);
  var s=grp(l,0,.016,-.1);s.rotation.x=-.28;bx(s,.3,.2,.012,col,0,.1,0);eb(s,.27,.17,.006,0x9ad0ff,0x6ab0ff,.9,0,.1,.008);return l;}
function mug(p,x,y,z,c){cy(p,.035,.03,.07,c||0xffffff,x,y+.035,z,0,10);}
function pend(p,x,y,z,c,e,r){cy(p,.006,.006,2.9-y,0x222222,x,y+(2.9-y)/2,z,0,4);return es(p,r||.1,c,e,1.1,x,y,z,1,.8,1);}
function bag(p,x,z,col,r){r=r||.32;sp(p,r,col,x,r*.72,z,1,.75,1);sp(p,r*.5,col,x+r*.15,r*1.2,z,1,.6,1);}
function seatArms(P,t,k,type){var e=Math.sin(t*(k||9));P.arms[0].rotation.x=-1.25-Math.max(0,e)*.12;P.arms[1].rotation.x=-1.25-Math.max(0,-e)*.12;}
function guitar(P,col){var gt=grp(P.up,.02,.34,.16);gt.rotation.z=.55;sp(gt,.1,col,0,0,0,1,1,.32);sp(gt,.07,col,0,.11,0,1,1,.32);cy(gt,.02,.02,.04,0x222222,0,0,.04,0,8);bx(gt,.035,.36,.025,0x4a3020,0,.31,0);bx(gt,.06,.07,.03,0x3a2a20,0,.52,0);return gt;}
function shelf(p,x,z,w,rows,ry,body,back,gap,topc){var u=grp(p,x,0,z,ry),H=rows*gap+.2;bx(u,w,H,.03,back,0,H/2,-.16);bx(u,.04,H,.34,body,-w/2,H/2,0);bx(u,.04,H,.34,body,w/2,H/2,0);bx(u,w+.06,.06,.38,topc||body,0,H,0);for(var r=0;r<=rows;r++)bx(u,w,.03,.34,body,0,.1+r*gap,0);return u;}
function bench(p,x,z,w,ry,c1,c2){var b=grp(p,x,0,z,ry);bx(b,w,.05,.38,c1,0,.38,0);bx(b,w,.4,.04,c1,0,.62,-.19);[-1,1].forEach(function(s){bx(b,.05,.38,.34,c2,s*(w/2-.08),.19,0);});return b;}

/* ═════════ 1. studentunion (성균관대 학생회관) ═════════ */
R.studentunion=function(G3,Kit){
  G=G3;var g=new T.Group(),A=rig(g);
  g.add(Kit.shell(0x6c7482,0xefe7d2,{side:0xe6ddc6,base:0x2c6446,rug:0x35785a}));
  light(g,0xfff0d0,.75,0,2.4,1.6,9);
  bx(g,5.4,.8,.04,0x2c6446,0,.4,3.59);bx(g,5.4,.04,.06,0xe0b84a,0,.82,3.58);
  sgn(g,2.9,.62,[['성균관대학교 학생회관',.46,'#ffffff','900'],['SKKU STUDENT UNION · 成均館大學',.19,'#f4dc8a','700']],{bg:'#0b4a2e',bd:'#e0b84a',bw:8},0,2.52,3.56,PI,.25);
  // 게시판 2개
  var pl=[['#f0c850','#1d3a2a','동아리 박람회','CLUB FAIR','#ff7a5a'],['#2c6446','#ffffff','밴드 공연','BAND NIGHT','#ffd24a'],['#2c3e75','#ffffff','신입생 환영','WELCOME 新生','#6ae8ff'],['#f4e6d0','#8a2a2a','봉사 동아리','VOLUNTEER','#f6a0a0'],['#222831','#ffe27a','영화 상영회','MOVIE CLUB','#c03a3a'],['#d0e8c8','#1d3a2a','학술제','ACADEMIC','#e0b84a']].map(function(a){return POST(a[0],a[1],a[2],a[3],a[4]);});
  [[-1.5,1.5],[1.55,1.5]].forEach(function(b,bi){bx(g,1.5,1.0,.05,0xc8995a,b[0],b[1],3.57);
    [[-.62,1.0],[1.0,1.0]].forEach(function(){});
    bx(g,1.6,.05,.06,0x7a5230,b[0],b[1]+.52,3.56);bx(g,1.6,.05,.06,0x7a5230,b[0],b[1]-.52,3.56);bx(g,.05,1.0,.06,0x7a5230,b[0]-.78,b[1],3.56);bx(g,.05,1.0,.06,0x7a5230,b[0]+.78,b[1],3.56);
    for(var i=0;i<6;i++){var px=b[0]+(i%3-1)*.48,py=b[1]+(i<3?.24:-.24);var m=PL(g,pl[(i+bi*2)%6],.38,.42,px,py,3.53,PI);m.rotation.z=(rn()-.5)*.14;
      es(g,.018,0xe04a4a,0xff3030,.5,px,py+.19,3.5);}
  });
  sgn(g,1.15,.5,[['동아리 연합회',.3,'#ffffff','900'],['CLUB ASSEMBLY',.16,'#e8d8a0','700']],{bg:'#2c6446'},0,1.55,3.55,PI,.2);
  // 왼쪽 벽 큰 포스터
  PL(g,POST('#f0c850','#1d3a2a','동아리 박람회','CLUB FAIR 3.2~3.6','#ff7a5a',300,420),.9,1.25,-2.69,1.6,.5,PI/2);
  sgn(g,1.3,.4,[['학생식당 → ',.3,'#fff','900'],['STUDENT CAFETERIA',.16,'#cfe','700']],{bg:'#a8321e'},-2.69,2.4,1.9,PI/2,.3);
  sgn(g,1.3,.4,[['총학생회실 301',.3,'#fff','900'],['SKKU 学生会',.16,'#dfe','700']],{bg:'#0b4a2e'},2.69,2.4,1.5,-PI/2,.3);
  PL(g,POST('#2c3e75','#ffffff','신입생 환영','WELCOME 新生','#6ae8ff',300,420),.9,1.25,2.69,1.6,.5,-PI/2);
  // 자판기 2대 (오른쪽 벽)
  function vend(x,z,body,lab){var v=grp(g,x,0,z,-PI/2);bx(v,.62,1.55,.5,body,0,.78,0);bx(v,.5,.9,.02,0x1c2430,-.0,1.0,.26);
    eb(v,.46,.86,.01,0xfff5d8,0xfff0c0,.55,0,1.0,.272);
    for(var r=0;r<4;r++)for(var c=0;c<5;c++)bx(v,.07,.12,.03,[0xe04a4a,0x4a8ae0,0xf0c030,0x4ab05a,0xe08a3a][(r+c)%5],-.18+c*.09,1.33-r*.2,.285);
    bx(v,.5,.12,.04,0x15181f,0,.28,.26);eb(v,.5,.1,.01,0xffffff,0xffffff,.6,0,1.56,.26);
    sgn(v,.5,.12,[[lab,.8,'#fff','900']],{bg:body===0xd8302a?'#8a1a14':'#1d4f9a'},0,1.57,.265,0,.5);return v;}
  vend(2.5,2.0,0xd8302a,'COLA ZERO');vend(2.5,2.68,0x2b6fd0,'아이스커피');
  // 빈백 (왼쪽 벽) + 쿠션
  bag(g,-2.3,1.2,0xe8a23a);bag(g,-2.28,1.85,0x4aa0d8,.3);bag(g,-2.0,.6,0xd0505a,.31);
  // 중앙 뒤 라운지: 낮은 테이블 + 화분
  bx(g,.8,.04,.5,0xd8c8a8,0,.3,3.2);[[-.34,.2],[.34,.2],[-.34,-.2],[.34,-.2]].forEach(function(q){cy(g,.025,.025,.3,0x5a4630,q[0],.15,3.2+q[1],0,6);});
  mug(g,-.2,.32,3.15,0xffffff);mug(g,.15,.32,3.25,0xe8a0a0);bx(g,.2,.02,.14,0xe0b84a,.05,.33,3.18);
  g.add(potPlant(g,.0,3.4,.9,0xe8e0d0));
  // 밴드 무대 (왼쪽 뒤)
  var st=grp(g,-1.5,.0,3.08);bx(st,1.95,.1,.95,0x3c3248,0,.05,0);bx(st,1.97,.02,.97,0xe0b84a,0,.1,0);
  var amp=grp(st,-.78,.1,.3);bx(amp,.32,.38,.2,0x20242c,0,.19,0);bx(amp,.24,.22,.02,0x888c94,0,.19,-.11);es(amp,.02,0xff4040,0xff2020,1,.1,.34,-.11);
  // 드럼
  var dk=grp(st,.62,.1,.0);cy(dk,.19,.19,.2,0xc03a2a,0,.22,.05,0,16).rotation.x=PI/2;cy(dk,.12,.12,.06,0xf0f0f0,-.2,.5,-.0,0,14);cy(dk,.09,.09,.1,0xc03a2a,-.1,.55,.18,0,12);cy(dk,.1,.1,.1,0xc03a2a,.12,.55,.18,0,12);
  [[-.3,.7,.1],[.28,.72,.14]].forEach(function(q){cy(dk,.012,.012,.7,0x888,q[0],.35,q[2],0,5);});
  var cym1=cy(dk,.14,.14,.01,0xe8c050,-.3,.72,.1,0,16),cym2=cy(dk,.13,.13,.01,0xe8c050,.28,.74,.14,0,16);
  var sn=cy(dk,.1,.1,.08,0xf0f0f0,.2,.46,-.2,0,14);
  var dr=person({top:0xd84a3a,bot:0x2a2d3a,hs:'short',hair:0x2a2018,glasses:1,s:.9});dr.position.set(.62,.1,.0);dr.rotation.y=PI;st.add(dr);sitP(dr,.42);
  cy(st,.12,.12,.04,0x2a2d3a,.62,.35,-.0,0,12);
  A(function(t){var P=dr.userData.P,b=Math.sin(t*9);idleP(P,t,0,true);P.arms[0].rotation.x=-1.0-Math.max(0,b)*.65;P.arms[1].rotation.x=-1.0-Math.max(0,-b)*.65;P.head.rotation.x=Math.sin(t*4.5)*.08;
    cym1.rotation.z=Math.max(0,-b)*.15;cym2.rotation.z=-Math.max(0,b)*.15;cym1.rotation.x=cym2.rotation.x=Math.sin(t*18)*.03*Math.max(0,Math.sin(t*2));});
  // 기타
  var gt=person({top:0x2f6bb0,bot:0x2a2d3a,hs:'short',hair:0x3a2418,s:.92});gt.position.set(-.95,.1,-.1);gt.rotation.y=PI-.3;st.add(gt);guitar(gt.userData.P,0xd0602a);
  A(function(t){var P=gt.userData.P;idleP(P,t,1);P.arms[1].rotation.x=-.9+Math.sin(t*9)*.35;P.arms[0].rotation.x=-.8;P.up.rotation.z=Math.sin(t*4.5)*.05;P.head.rotation.x=Math.sin(t*4.5)*.1;});
  // 보컬
  var vo=person({top:0xf0c0d0,bot:0x4a4a68,hs:'long',hair:0x5a3a28,s:.92});vo.position.set(-.3,.1,-.12);vo.rotation.y=PI+.15;st.add(vo);
  cy(st,.01,.01,1.0,0x222,-.17,.6,-.3,0,5);es(st,.035,0x222222,0xff9a3a,.3,-.17,1.12,-.3);cy(st,.12,.12,.02,0x222,-.17,.11,-.3,0,10);
  A(function(t){var P=vo.userData.P;idleP(P,t,2);P.arms[0].rotation.x=-1.7;P.arms[1].rotation.x=-.2+Math.sin(t*3)*.3;P.arms[1].rotation.z=-.4;P.head.rotation.x=-.05+Math.sin(t*3)*.12;P.up.position.y=Math.abs(Math.sin(t*4.5))*.02;});
  // 노트북 학생 2명 (오른쪽 뒤)
  var tb=grp(g,1.55,0,3.0);bx(tb,1.5,.05,.62,0xc8a878,0,.52,0);[[-.68,.25],[.68,.25],[-.68,-.25],[.68,-.25]].forEach(function(q){cy(tb,.025,.025,.5,0x6a5a48,q[0],.26,q[1],0,6);});
  laptop(tb,-.35,.545,-.05,0,0xd8dce4);laptop(tb,.4,.545,-.05,0,0x9aa2b0);mug(tb,.05,.545,.1,0xffffff);mug(tb,.72,.545,.1,0xd8a050);
  bx(tb,.2,.03,.28,0xf0e6c8,-.7,.565,.1).rotation.y=.3;bx(tb,.18,.05,.24,0x4a8ae0,.15,.565,.14);
  var s1=person({top:0xf08a3a,bot:0x3a4258,hs:'bun',hair:0x2a1c14,glasses:1,pack:0x2a2a30,s:.9});s1.position.set(1.2,0,3.38);s1.rotation.y=PI;g.add(s1);sitP(s1,.34);stool(g,1.2,3.4,0x8a8f9a,.3);
  var s2=person({top:0x6a9a5a,bot:0x3a3a48,hs:'short',hair:0x1a1410,hat:'cap',hatc:0x2c6446,s:.9});s2.position.set(1.95,0,3.38);s2.rotation.y=PI;g.add(s2);sitP(s2,.34);stool(g,1.95,3.4,0x8a8f9a,.3);
  A(function(t){var P=s1.userData.P;idleP(P,t,3,true);seatArms(P,t,11);P.head.rotation.x=.18;P.head.rotation.y=0;});
  A(function(t){var P=s2.userData.P;idleP(P,t,4,true);P.arms[0].rotation.x=-1.25;P.arms[1].rotation.x=-1.2-Math.max(0,Math.sin(t*.8))*.9;P.head.rotation.x=.12;});
  // 캠퍼스 고양이 (빈백 위)
  var ck=cat({c:0xd08a48,c2:0xf8ead0,dk:0x8a5628});ck.position.set(-2.3,.38,1.2);ck.rotation.y=PI/2+.4;g.add(ck);loafCat(ck);
  A(function(t){catIdle(ck.userData.A,t,1);});
  // 포스터 입간판 + 소품
  var ra=grp(g,.55,0,3.45);bx(ra,.4,1.0,.03,0x2c6446,0,.8,0);sgn(ra,.36,.9,[['SKKU',.1,'#f4dc8a','900'],['동아리',.1,'#fff','900'],['모집중',.1,'#fff','900']],{bg:'#2c6446'},0,.8,-.02,PI,.2);cy(ra,.12,.12,.03,0x333,0,.01,0,0,10);cy(ra,.02,.02,.3,0x333,0,.15,0,0,5);
  return g;
};

/* ═════════ 2. hanok (명륜당 한옥 강학실) ═════════ */
R.hanok=function(G3,Kit){
  G=G3;var g=new T.Group(),A=rig(g);
  g.add(Kit.shell(0x7a4e2c,0xf1e5c8,{side:0xe9dab6,base:0x3d2414}));
  light(g,0xffd9a0,.85,0,2.3,1.8,9);
  // 마루판 무늬
  var pk=CV(256,256,function(x,W,H){x.fillStyle='rgba(60,30,10,.0)';x.clearRect(0,0,W,H);for(var i=0;i<8;i++){x.fillStyle=i%2?'rgba(50,25,8,.28)':'rgba(255,220,160,.16)';x.fillRect(i*32,0,32,H);x.fillStyle='rgba(30,12,2,.5)';x.fillRect(i*32,0,3,H);}});
  pk.t.wrapS=pk.t.wrapT=T.RepeatWrapping;pk.t.repeat.set(1,1);var fl=M(new T.PlaneGeometry(5.6,5.2),TM(pk.t,0,1),g,0,.006,1.2);fl.rotation.x=-PI/2;
  // 기둥 + 보 + 서까래
  [-2.62,2.62].forEach(function(x){cy(g,.1,.11,2.9,0x8a2e1c,x,1.45,3.5,0,12);cy(g,.15,.15,.12,0x4a2418,x,.06,3.5,0,12);});
  bx(g,5.6,.2,.24,0x6a2a18,0,2.76,3.45);bx(g,5.6,.1,.16,0x2e1a10,0,2.6,3.5);
  for(var i=0;i<12;i++)bx(g,.08,.1,.5,0x5a2a18,-2.5+i*.455,2.84,3.3);
  // 격자창 (창호지)
  var lat=CV(256,256,function(x,W,H){x.fillStyle='#f6ecd0';x.fillRect(0,0,W,H);x.strokeStyle='#5a3418';x.lineWidth=5;for(var i=0;i<=6;i++){x.beginPath();x.moveTo(i*W/6,0);x.lineTo(i*W/6,H);x.stroke();x.beginPath();x.moveTo(0,i*H/6);x.lineTo(W,i*H/6);x.stroke();}x.lineWidth=14;x.strokeRect(0,0,W,H);});
  [[-2.0,3.56,PI],[2.0,3.56,PI]].forEach(function(q){bx(g,.95,1.5,.05,0x5a3418,q[0],1.4,3.6);PL(g,lat,.85,1.4,q[0],1.4,q[1],q[2],.55);});
  [[-2.69,PI/2,1.9],[2.69,-PI/2,1.9],[-2.69,PI/2,.6],[2.69,-PI/2,.6]].forEach(function(q){PL(g,lat,.95,1.5,q[0],1.4,q[2],q[1],.5);bx(g,.05,1.6,1.05,0x5a3418,q[0]*1.004,1.4,q[2]);PL(g,lat,.95,1.5,q[0]*.99,1.4,q[2],q[1],.5);});
  // 현판 明倫堂
  bx(g,2.0,.62,.06,0x15100c,0,2.28,3.58);bx(g,2.1,.72,.04,0x7a5a20,0,2.28,3.6);
  sgn(g,1.9,.52,[['明倫堂',.7,'#e8c860','900']],{bg:'#15100c'},0,2.28,3.545,PI,.35);
  // 병풍 (스승 뒤)
  var scr=CV(512,256,function(x,W,H){x.fillStyle='#ecdcb4';x.fillRect(0,0,W,H);for(var i=0;i<4;i++){x.fillStyle='rgba(120,100,80,.5)';x.beginPath();x.moveTo(i*128,H);x.lineTo(i*128+40+i*12,H*.35+i*10);x.lineTo(i*128+128,H);x.fill();x.fillStyle='rgba(70,110,80,.6)';x.beginPath();x.arc(i*128+80,H*.3,22,0,7);x.fill();x.strokeStyle='#5a3418';x.lineWidth=6;x.strokeRect(i*128,0,128,H);}});
  PL(g,scr,2.0,1.1,0,1.0,3.54,PI);bx(g,2.1,.06,.1,0x5a3418,0,1.58,3.56);bx(g,2.1,.06,.1,0x5a3418,0,.44,3.56);
  // 족자 論語
  [[-1.35,'學而時習之','不亦說乎'],[1.35,'有朋自遠方','不亦樂乎']].forEach(function(q){bx(g,.5,1.5,.03,0x8a2e1c,q[0],1.1,3.58);
    PL(g,CV(150,420,function(x,W,H){x.fillStyle='#f4ead0';x.fillRect(0,0,W,H);x.fillStyle='#1a1410';x.textAlign='center';x.textBaseline='middle';x.font='900 '+W*.42+'px '+FONT;
      var s=(q[1]+q[2]);for(var i=0;i<s.length;i++)x.fillText(s[i],W/2,26+i*(H-40)/s.length);x.fillStyle='#c0301e';x.fillRect(W*.7,H-40,22,22);}),.4,1.38,q[0],1.12,3.55,PI);cy(g,.02,.02,.56,0x3a2010,q[0],1.83,3.56,0,6).rotation.z=PI/2;});
  sgn(g,.6,.22,[['論語',.8,'#1a1410','900']],{bg:'#e9d8a8',bd:'#8a2e1c',bw:4},-1.35,1.95,3.54,PI,.15);
  // 사이드 족자
  PL(g,CV(256,380,function(x,W,H){x.fillStyle='#f0e4c4';x.fillRect(0,0,W,H);x.fillStyle='#1a1410';x.textAlign='center';x.textBaseline='middle';x.font='900 '+W*.34+'px '+FONT;x.fillText('孝悌忠信',W/2,H*.3);x.fillText('禮義廉恥',W/2,H*.62);x.font='700 '+W*.13+'px '+FONT;x.fillText('명륜당 · 성균관 Myeongnyundang',W/2,H*.9,W*.9);}),.8,1.2,-2.69,1.4,3.0,PI/2);
  // 한지 등
  [[-1.5,2.2,3.15],[1.5,2.2,3.15],[0,2.15,2.0]].forEach(function(q){cy(g,.006,.006,.7,0x222,q[0],2.58,q[2],0,4);es(g,.17,0xfff0cf,0xffd890,1.2,q[0],q[1]+.05,q[2],1,1.2,1);cy(g,.1,.1,.02,0xb04a2a,q[0],q[1]+.25,q[2],0,10);});
  // 선생님 책상 + 문방사우
  var td=grp(g,0,0,3.05);bx(td,1.1,.06,.52,0x6a3c1c,0,.3,0);[[-.5,.2],[.5,.2],[-.5,-.2],[.5,-.2]].forEach(function(q){bx(td,.06,.28,.06,0x4a2a12,q[0],.14,q[1]);});
  bx(td,.42,.012,.3,0xf6f0e0,-.25,.336,.0);bx(td,.14,.03,.1,0x222428,.1,.345,.12);bx(td,.1,.02,.08,0x15161a,.1,.365,.12);cy(td,.03,.03,.09,0x7a8a8a,.32,.375,.1,0,8);
  [-.01,0,.01].forEach(function(o,i){cy(td,.006,.004,.22,0x7a5a2a,.32+o*2,.45,.1+o,0,4).rotation.z=(i-1)*.12;});
  bx(td,.26,.05,.18,0x3a5a8a,.38,.36,-.12);bx(td,.24,.04,.16,0x8a3a2a,.38,.405,-.12);bx(td,.2,.035,.14,0xe0d4b0,.38,.44,-.12);
  cy(td,.05,.05,.06,0xdcd4c0,-.45,.36,.15,0,10);cy(td,.012,.012,.1,0x2a2a2a,-.45,.39,.15,0,5);
  var tc=person({top:0xf4efe2,bot:0xd8d2c0,hair:0xe8e8e8,hat:'gat',sash:0x2a3a6a,s:1.0});tc.position.set(0,0,3.42);tc.rotation.y=PI;g.add(tc);sitP(tc,.2);cy(g,.26,.26,.07,0xa83a2a,0,.035,3.42,0,16);
  var hh=tc.userData.P.head;sp(hh,.075,0xf2f2f2,0,-.17,.12,1,1.5,.6);
  A(function(t){var P=tc.userData.P;idleP(P,t,0,true);P.arms[0].rotation.x=-1.3;var w=Math.sin(t*2.2);P.arms[1].rotation.x=-1.4+w*.12;P.arms[1].rotation.z=-.15+Math.sin(t*1.1)*.2;P.head.rotation.x=.12+Math.sin(t*.7)*.06;});
  // 학생 책상 (양쪽 2개씩)
  function deskS(x,z,side){var d=grp(g,x,0,z);bx(d,.5,.05,.9,0x7a4a24,0,.28,0);[[-.2,.38],[.2,.38],[-.2,-.38],[.2,-.38]].forEach(function(q){bx(d,.05,.26,.05,0x4a2a12,q[0],.13,q[1]);});
    bx(d,.2,.03,.28,0xf4ecd6,0,.315,.1).rotation.y=.12;bx(d,.14,.04,.2,0x3a5a8a,.1,.34,-.2);cy(d,.025,.025,.08,0x222,-.1,.34,-.25,0,6);return d;}
  [[-2.5,1.85],[-2.5,2.8],[2.5,1.85],[2.5,2.8]].forEach(function(q){deskS(q[0],q[1]);cy(g,.2,.2,.06,0x2a4a7a,q[0]+(q[0]<0?.5:-.5),.03,q[1],0,14);});
  var sA=person({top:0xe8e4d2,bot:0x3a4a7a,hs:'short',hair:0x1a1410,s:.92});sA.position.set(-2.0,0,1.85);sA.rotation.y=-PI/2;g.add(sA);sitP(sA,.14);
  var sB=person({top:0xdfe8d8,bot:0x7a3a3a,hs:'twin',hair:0x2a1c14,s:.92});sB.position.set(2.0,0,2.8);sB.rotation.y=PI/2;g.add(sB);sitP(sB,.14);
  A(function(t){var P=sA.userData.P;idleP(P,t,1,true);P.arms[0].rotation.x=-1.3;P.arms[1].rotation.x=-1.25+Math.sin(t*3.2)*.1;P.head.rotation.x=.35+Math.sin(t*.9)*.08;});
  A(function(t){var P=sB.userData.P;idleP(P,t,2,true);P.arms[0].rotation.x=-1.25;P.arms[1].rotation.x=-1.2;P.head.rotation.x=.28+Math.max(0,Math.sin(t*.8))*.2;P.head.rotation.y=Math.sin(t*.4)*.3;});
  // 화로·항아리
  var br=grp(g,2.3,0,3.3);cy(br,.22,.16,.2,0x2e2a28,0,.1,0,0,14);cy(br,.18,.18,.02,0x1a1816,0,.21,0,0,14);es(br,.09,0xff6a2a,0xff4a10,1.2,0,.21,0,1.4,.3,1.4);puffs(A,br,0,.25,0,3,0xffffff,.4,.3,.05);
  var jar=grp(g,-2.3,0,3.3);sp(jar,.26,0xe8e2d4,0,.3,0,1,1.1,1);cy(jar,.12,.2,.1,0xe8e2d4,0,.58,0,0,12);sp(jar,.1,0x3a5a8a,0,.3,.2,1,1.4,.3);
  g.add(potPlant(g,-2.55,2.9,.8,0xc8b090));
  var ck=cat({c:0xc8c0b0,c2:0xf4efe4,dk:0x8a8478});ck.position.set(-2.4,0,1.1);ck.rotation.y=PI/2+.2;g.add(ck);loafCat(ck);cy(g,.22,.22,.05,0xa83a2a,-2.4,.025,1.1,0,14);ck.position.y=.05;
  A(function(t){catIdle(ck.userData.A,t,0);ck.userData.A.tail.rotation.y=Math.sin(t*.8)*.3;});
  return g;
};

/* ═════════ 3. cjtower (CJ 타워 로비·K-컬처 전시) ═════════ */
R.cjtower=function(G3,Kit){
  G=G3;var g=new T.Group(),A=rig(g);
  g.add(Kit.shell(0x7e8696,0xf2f2f4,{side:0xe8ebf0,base:0xd4202c}));
  light(g,0xfff4e6,.8,0,2.4,1.5,9);
  // 바닥 CJ 원형 로고
  var fl=CV(256,256,function(x,W,H){x.fillStyle='#e2001a';x.beginPath();x.arc(W/2,H/2,W*.48,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(W/2,H/2,W*.38,0,7);x.fill();x.fillStyle='#e2001a';x.textAlign='center';x.textBaseline='middle';x.font='900 '+W*.34+'px '+FONT;x.fillText('CJ',W/2,H/2+4);});
  var fm=M(new T.CircleGeometry(.85,28),TM(fl.t,0,1),g,0,.01,1.1);fm.rotation.x=-PI/2;fm.rotation.z=PI;
  // 로고 월
  bx(g,5.4,.9,.04,0xe2001a,0,.45,3.59);
  var logo=CV(1024,420,function(x,W,H){x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#e2001a';x.textAlign='center';x.textBaseline='middle';x.font='900 '+H*.62+'px '+FONT;x.fillText('CJ',W*.3,H*.5);
    x.font='900 '+H*.2+'px '+FONT;x.textAlign='left';x.fillText('ONLY ONE',W*.5,H*.32);x.fillStyle='#333';x.font='700 '+H*.11+'px '+FONT;x.fillText('문화로 세상을 더 즐겁게',W*.5,H*.58,W*.46);x.fillText('生活文化 · Culture · Food · Bio',W*.5,H*.76,W*.46);});
  bx(g,2.7,1.0,.05,0xe2001a,0,2.28,3.6);PL(g,logo,2.56,.86,0,2.28,3.555,PI,.3);
  sgn(g,2.6,.34,[['CJ제일제당 · ENM · CGV · 올리브영 · 뚜레쥬르 · 대한통운',.55,'#ffffff','800']],{bg:'#e2001a'},0,.55,3.56,PI,.25);
  sgn(g,1.2,.42,[['K-CULTURE',.38,'#fff','900'],['한류 체험관 · 韓流',.2,'#ffe0e0','700']],{bg:'#2a2d3c',bd:'#e2001a',bw:6},-2.0,2.3,3.55,PI,.4);
  sgn(g,1.2,.42,[['欢迎光临',.38,'#fff','900'],['환영합니다 · Welcome',.2,'#ffe0e0','700']],{bg:'#2a2d3c',bd:'#e2001a',bw:6},2.0,2.3,3.55,PI,.4);
  // 전시 4개 (뒷벽 앞 받침대)
  var screens=[];
  function ped(x,col,lab,sub,kind){var p=grp(g,x,0,3.17);cy(p,.34,.38,.46,0xfafafa,0,.23,0,0,18);cy(p,.36,.36,.03,col,0,.47,0,0,18);cy(p,.385,.39,.05,col,0,.06,0,0,18);
    sgn(p,.5,.2,[[lab,.5,'#fff','900'],[sub,.26,'#ffe','700']],{bg:'#'+('000000'+col.toString(16)).slice(-6)},0,.28,-.385,PI,.4);
    var it=grp(p,0,.49,0);
    if(kind==='tv'){bx(it,.46,.34,.2,0xffb347,0,.2,0);bx(it,.36,.26,.02,0x1a1a22,0,.2,-.11);var sc=eb(it,.34,.24,.01,0x66d0ff,0x66d0ff,1.1,0,.2,-.122);screens.push(sc);
      cy(it,.01,.01,.22,0x222,-.08,.45,0,0,4).rotation.z=.5;cy(it,.01,.01,.22,0x222,.08,.45,0,0,4).rotation.z=-.5;sp(it,.025,0xe2001a,0,.04,-.12);}
    if(kind==='music'){bx(it,.22,.3,.18,0x2a2d3c,-.12,.15,0);cy(it,.07,.07,.02,0x888,-.12,.1,-.095,0,14).rotation.x=PI/2;cy(it,.04,.04,.02,0x888,-.12,.24,-.095,0,12).rotation.x=PI/2;
      var hp=M(TOR(.1,.018,PI),MAT(0xe2001a),it,.17,.27,0);hp.rotation.z=0;cy(it,.04,.04,.05,0xe2001a,.07,.18,0,0,10).rotation.z=PI/2;cy(it,.04,.04,.05,0xe2001a,.27,.18,0,0,10).rotation.z=PI/2;
      A.notes=[];for(var i=0;i<3;i++){var n=es(p,.035,[0xffd24a,0xff7ab0,0x6ae8ff][i],[0xffd24a,0xff7ab0,0x6ae8ff][i],1,0,0,0,1,1,.5);bx(n,.012,.08,.012,0xffffff,.03,.05,0);screens.push(n);n.userData.ph=i/3;n.userData.x=-.1+i*.1;}}
    if(kind==='food'){cy(it,.17,.1,.09,0xd04a2a,0,.06,0,0,18);cy(it,.15,.15,.02,0xfff4e0,0,.115,0,0,18);
      [[0xf0b04a,-.07,.0],[0x66b050,.07,.0],[0xe0503a,0,-.07],[0xd8c8a0,0,.07],[0x8a5a30,0,0]].forEach(function(q){sp(it,.05,q[0],q[1],.13,q[2],1,.55,1);});sp(it,.03,0xfff6d0,0,.17,0,1,.6,1);
      bx(it,.012,.2,.012,0xc8a060,.12,.22,.02).rotation.z=.25;bx(it,.012,.2,.012,0xc8a060,.14,.22,.0).rotation.z=.25;}
    if(kind==='film'){bx(it,.34,.2,.03,0x1a1a22,0,.22,0);var cl=bx(it,.34,.07,.03,0xf4f4f4,0,.37,0);for(var i=0;i<4;i++)bx(it,.06,.07,.032,0x1a1a22,-.13+i*.085,.37,0);
      cy(it,.11,.11,.03,0x333,-.0,.12,.1,0,18).rotation.x=PI/2;cy(it,.11,.11,.03,0x333,.2,.2,.0,0,18).rotation.x=PI/2;es(it,.03,0xffd24a,0xffd24a,1,0,.12,.12);screens.push(cl);}
    return p;}
  ped(-1.9,0xd4202c,'DRAMA 드라마','電視劇','tv');ped(-.65,0x7a4fc0,'K-POP 음악','音樂','music');ped(.65,0xe08a1c,'K-FOOD 음식','美食','food');ped(1.9,0x1f6fb0,'FILM 영화','電影','film');
  // 벽 스크린 4
  var scr=[0,1,2,3].map(function(i){var c=CV(256,160,function(x,W,H){});c.i=i;return c;});
  function drawScr(c,t){var x=c.x,W=c.w,H=c.h,i=c.i,cols=[['#ff9a3a','#d4202c'],['#a26af0','#2a1060'],['#ffd24a','#e0501a'],['#4ab0ff','#0a2a60']][i];
    var gr=x.createLinearGradient(0,0,W,H);gr.addColorStop(0,cols[0]);gr.addColorStop(1,cols[1]);x.fillStyle=gr;x.fillRect(0,0,W,H);
    x.fillStyle='rgba(255,255,255,.85)';for(var k=0;k<5;k++){var xx=(k*63+t*40*(1+i*.2))%(W+40)-20;x.beginPath();x.arc(xx,H*.5+Math.sin(t*2+k+i)*H*.22,10+k*2,0,7);x.fill();}
    x.fillStyle='#fff';x.font='900 '+H*.2+'px '+FONT;x.textAlign='center';x.textBaseline='middle';x.fillText(['드라마 K-DRAMA','K-POP LIVE','한식 K-FOOD','영화 K-FILM'][i],W/2,H*.82,W*.92);c.t.needsUpdate=true;}
  [-1.9,-.65,.65,1.9].forEach(function(x,i){bx(g,.98,.62,.06,0x15161c,x,1.55,3.58);PL(g,scr[i],.9,.55,x,1.55,3.54,PI,1.0);drawScr(scr[i],0);});
  var fr=0;A(function(t){fr++;if(fr%4===0)for(var i=0;i<4;i++)drawScr(scr[i],t);
    screens.forEach(function(s,i){if(s.userData.x!==undefined){var ph=(t*.5+s.userData.ph)%1;s.position.set(s.userData.x,.7+ph*.7,-.0);s.scale.setScalar(Math.sin(ph*PI)*1.1+.01);}else if(s.material&&s.material.emissiveIntensity>=1&&s.geometry.parameters&&s.geometry.parameters.width===.34&&s.geometry.parameters.height===.24){s.material.emissiveIntensity=1+Math.sin(t*5)*.15;}});});
  // 인포 데스크 (왼쪽)
  var ds=grp(g,-2.5,0,1.3,PI/2);bx(ds,1.7,.78,.42,0xf4f4f6,0,.39,0);bx(ds,1.76,.05,.5,0xe2001a,0,.8,0);bx(ds,1.7,.1,.02,0xe2001a,0,.5,-.22);
  sgn(ds,1.0,.3,[['안내 INFORMATION 服務台',.4,'#e2001a','900']],{bg:'#fff'},0,.58,-.222,PI,.2);laptop(ds,.3,.825,.0,PI,0xdcdee4);es(ds,.04,0xe2001a,0xe2001a,1,-.6,.85,0);
  // 오른쪽 비비고 선반
  var sh=grp(g,2.52,0,1.9,-PI/2);bx(sh,1.7,1.5,.3,0xfafafa,0,.75,-.05);bx(sh,1.72,.14,.34,0xe2001a,0,1.5,-.05);
  sgn(sh,1.2,.14,[['K-FOOD 비비고 · 햇반 · 백설',.8,'#fff','900']],{bg:'#e2001a'},0,1.51,.125,0,.3);
  for(var r=0;r<3;r++)for(var c=0;c<6;c++){bx(sh,.18,.2,.12,[0xe2001a,0xf0a020,0x2f8f4a,0xfafafa,0x1f6fb0,0xb02060][(r+c)%6],-.65+c*.26,.25+r*.4,.1);}
  [0,1,2].forEach(function(r){bx(sh,1.6,.02,.3,0xcccccc,0,.12+r*.4,.0);});
  // 조명 띠 + 화분 + 안내판
  [-1.4,1.4].forEach(function(x){eb(g,1.6,.04,.24,0xffffff,0xfff4e6,.9,x,2.85,2.2);});
  g.add(potPlant(g,-2.45,3.3,.95,0xffffff));g.add(potPlant(g,2.45,3.3,.95,0xffffff));
  // 주민: 안내원 / 로봇 / 강아지 / 방문객
  var st=person({top:0x23283c,bot:0x23283c,hs:'bun',hair:0x2a1c14,scarf:0xe2001a,lan:0xe2001a,s:.95});st.position.set(-1.7,0,2.55);st.rotation.y=PI*.8;g.add(st);
  A(function(t){var P=st.userData.P;idleP(P,t,0);P.arms[1].rotation.x=-1.3+Math.sin(t*1.8)*.25;P.arms[1].rotation.z=-.3;P.head.rotation.y=Math.sin(t*.5)*.4;});
  var rb=robot();rb.scale.setScalar(.95);g.add(rb);var wr=walker(rb,[[-.8,1.8,1.2,PI],[.9,1.8,1.4,PI],[.9,.9,1.0,-.5],[-.9,.9,1.0,.5]],.35);
  A(function(t,dt){wr(t,dt);var a=rb.userData.A;a.head.rotation.y=Math.sin(t*1.3)*.4;a.arms[1].rotation.x=Math.sin(t*3)*.5;a.eyes.forEach(function(e){e.scale.y=Math.sin(t*.9)>.96?.1:1.2;});});
  var dg=dog({c:0xf6f0e6,c2:0xffffff,ear:0xe8dcc8,harness:0xe2001a});dg.position.set(1.7,0,2.3);dg.rotation.y=PI*.8;g.add(dg);sitDog(dg);
  A(function(t){var D=dg.userData.A;D.tail.rotation.y=Math.sin(t*8)*.6;D.head.rotation.y=Math.sin(t*1.0)*.5;D.head.rotation.x=-.1+Math.sin(t*2)*.08;});
  var vs=person({top:0x6aa0e0,bot:0x4a4a68,hs:'twin',hair:0x2a1c14,s:.8});g.add(vs);var wv=walker(vs,[[1.2,1.2,3,PI],[1.5,2.6,2,PI*.9],[-.2,2.6,2.5,PI]],.3);A(function(t,dt){wv(t,dt);});
  return g;
};

/* ═════════ 4. cgv (CGV 영화관 로비) ═════════ */
R.cgv=function(G3,Kit){
  G=G3;var g=new T.Group(),A=rig(g);
  g.add(Kit.shell(0x3a2830,0x1d1519,{side:0x6a1520,base:0x0e0a0c}));
  light(g,0xffb090,.7,0,2.4,1.5,9);
  var cp=CV(256,256,function(x,W,H){x.fillStyle='#4a1a24';x.fillRect(0,0,W,H);for(var i=0;i<8;i++)for(var j=0;j<8;j++){x.fillStyle=(i+j)%2?'#5a2230':'#34121a';x.fillRect(i*32,j*32,32,32);x.fillStyle='#e8c060';x.fillRect(i*32+14,j*32+14,4,4);}});
  cp.t.wrapS=cp.t.wrapT=T.RepeatWrapping;cp.t.repeat.set(3,3);var fl=M(new T.PlaneGeometry(5.5,5.1),TM(cp.t),g,0,.006,1.2);fl.rotation.x=-PI/2;
  var rr2=M(new T.PlaneGeometry(1.5,3.2),MAT(0xc0202e,{roughness:1}),g,0,.012,1.8);rr2.rotation.x=-PI/2;
  // 스크린관 입구 (뒷벽 가운데)
  bx(g,1.9,2.0,.12,0x0a0709,0,1.0,3.62);bx(g,1.7,1.7,.06,0x050305,0,.95,3.56);
  var mv=CV(512,300,function(x,W,H){var gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#1a2a5a');gr.addColorStop(.6,'#e0703a');gr.addColorStop(1,'#ffcf6a');x.fillStyle=gr;x.fillRect(0,0,W,H);
    x.fillStyle='#fff';for(var i=0;i<30;i++)x.fillRect((i*97)%W,(i*53)%(H*.5),2,2);x.fillStyle='#ffe9a0';x.beginPath();x.arc(W*.7,H*.55,36,0,7);x.fill();x.fillStyle='#120a10';x.beginPath();x.moveTo(0,H);x.lineTo(0,H*.8);x.lineTo(W*.3,H*.65);x.lineTo(W*.55,H*.82);x.lineTo(W*.8,H*.7);x.lineTo(W,H*.85);x.lineTo(W,H);x.fill();
    x.fillStyle='#fff';x.font='900 36px '+FONT;x.textAlign='center';x.fillText('SCREEN 7 · 상영중 NOW SHOWING',W/2,40,W*.9);});
  PL(g,mv,1.5,.88,0,1.35,3.5,PI,1.2);
  for(var r=0;r<3;r++)for(var s=-2;s<=2;s++)sp(g,.1,0x1a0e14,s*.28,.52+r*.0,3.46-r*.0,1,1.1,.5).position.y=.3+r*.0+(s%2?0:.0);
  bx(g,1.5,.06,.1,0xe8c060,0,.22,3.45);
  [-1,1].forEach(function(s){var cu=bx(g,.28,1.9,.1,0xa01828,s*.88,1.05,3.52);cu.rotation.z=s*.04;for(var i=0;i<5;i++)bx(g,.03,1.85,.11,0x7a1020,s*.88+(i-2)*.05,1.05,3.52);});
    eb(g,2.1,.05,.1,0xffe9a0,0xffe0a0,1.1,0,2.12,3.5);
  // CGV 네온
  sgn(g,1.9,.84,[['CGV',.56,'#ff2a3a','900'],['4DX · IMAX · SCREENX',.14,'#ffd0d0','700']],{bg:'#0c0709',neon:1,bd:'#ff2a3a',bw:6},-.2,2.55,3.55,PI,1.0);
  // 포스터 라이트박스 (왼쪽 뒤)
  var pp=[['#1f2a5a','#ffe27a','한밤의 별','MIDNIGHT STAR','#ff7ab0'],['#5a1a2a','#fff','크리스마스 기적','XMAS MIRACLE 聖誕','#ffd24a'],['#1a4a3a','#ffffff','고양이 탐정','CAT DETECTIVE','#ffe27a'],['#3a2a60','#fff','우주 대전','SPACE WAR 星際','#6ae8ff'],['#7a4a1a','#fff','맛있는 인생','DELICIOUS LIFE','#ffe0a0']].map(function(a){return POST(a[0],a[1],a[2],a[3],a[4],200,300);});
  [[-1.9,1.55],[-1.2,1.55]].forEach(function(q,i){bx(g,.66,.96,.06,0x15101a,q[0],q[1],3.58);PL(g,pp[i],.58,.88,q[0],q[1],3.54,PI,.8);});
  [[1.2,1.8],[2.05,1.8]].forEach(function(q,i){bx(g,.66,.96,.06,0x15101a,q[0],q[1]+.0,3.58);PL(g,pp[i+2],.58,.88,q[0],q[1],3.54,PI,.8);});
  [0,1,2].forEach(function(i){var z=.7+i*.85;bx(g,.06,.96,.66,0x15101a,-2.72,1.7,z);PL(g,pp[(i+1)%5],.58,.88,-2.68,1.7,z,PI/2,.8);});
  [0,1].forEach(function(i){var z=.9+i*1.0;bx(g,.06,.96,.66,0x15101a,2.72,1.7,z);PL(g,pp[(i+3)%5],.58,.88,2.68,1.7,z,-PI/2,.8);});
  // 매점 카운터 (오른쪽 뒤)
  var ct=grp(g,1.65,0,3.08);bx(ct,1.9,.9,.55,0x9a1a28,0,.45,0);bx(ct,2.0,.05,.62,0x15101a,0,.92,0);bx(ct,1.9,.06,.02,0xe8c060,0,.6,-.28);
  // 팝콘 머신
  var pm=grp(ct,-.45,.95,0);bx(pm,.62,.08,.46,0x15101a,0,.04,0);bx(pm,.6,.55,.02,0xffffff,0,.37,.2,{transparent:true,opacity:.3});bx(pm,.6,.55,.02,0xffffff,0,.37,-.2,{transparent:true,opacity:.3});
  bx(pm,.02,.55,.4,0xffffff,-.3,.37,0,{transparent:true,opacity:.3});bx(pm,.02,.55,.4,0xffffff,.3,.37,0,{transparent:true,opacity:.3});
  for(var i=0;i<26;i++)sp(pm,.05+rn()*.025,0xfff0b8,(rn()-.5)*.5,.12+rn()*.28,(rn()-.5)*.28,1,.85,1);
  M(gc('pcone',function(){return new T.ConeGeometry(.4,.2,4);}),MAT(0xc0202e),pm,0,.75,0).rotation.y=PI/4;bx(pm,.64,.06,.48,0xc0202e,0,.66,0);
  eb(pm,.5,.12,.02,0xffffff,0xfff0c0,1.0,0,.55,.23);sgn(pm,.5,.12,[['POPCORN 팝콘',.7,'#c0202e','900']],{bg:'#fff4d0'},0,.55,.24,0,.4);
  var pts=[];for(var i=0;i<4;i++)pts.push(es(pm,.04,0xfff0b8,0xffe090,.5,0,0,0));
  A(function(t){for(var i=0;i<4;i++){var ph=(t*.8+i/4)%1;pts[i].position.set(Math.sin(i*5+t)*.15,.5+Math.sin(ph*PI)*.18,Math.cos(i*3)*.1);pts[i].scale.setScalar(ph<.5?1:.01);}});
  // 팝콘 버킷 + 음료
  [.12,.32].forEach(function(x,i){cy(ct,.07,.055,.14,0xc0202e,x,1.0,.1,0,12);cy(ct,.05,.05,.01,0xffffff,x,1.075,.1,0,12);sp(ct,.06,0xfff0b8,x,1.1,.1,1,.7,1);});
  [.6,.72,.84].forEach(function(x){cy(ct,.035,.03,.1,0x4aa0e0,x,.97,.1,0,10);cy(ct,.03,.03,.01,0xffffff,x,1.03,.1,0,10);});
  [.2,.6,.9].forEach(function(x,i){bx(ct,.04,.1,.02,i%2?0xf0c030:0xe04a4a,x-.2,1.5,-.0);});
  // 메뉴보드
  sgn(g,1.5,.6,[['팝콘 콤보 9,000원',.22,'#ffe27a','900'],['爆米花套餐 · Cola · Nachos',.17,'#ffffff','700'],['카라멜 팝콘 +1,000원',.15,'#ffb0b0','700']],{bg:'#15101a',bd:'#c0202e',bw:6},1.85,1.95,3.54,PI,.8);
  // 키오스크 (왼쪽 벽)
  [1.5,2.4].forEach(function(z){var k=grp(g,-2.45,0,z,PI/2);bx(k,.5,1.3,.3,0x20242e,0,.65,0);bx(k,.5,.1,.32,0xc0202e,0,1.32,0);bx(k,.44,.34,.03,0x0c1018,0,1.0,.16).rotation.x=-.2;
    var sc=eb(k,.4,.28,.01,0x66aaff,0x4a8aff,.95,0,1.0,.185);sc.rotation.x=-.2;bx(k,.16,.04,.04,0xffffff,0,.7,.17);bx(k,.2,.05,.02,0xf0f0f0,0,.55,.15);
    sgn(k,.42,.1,[['TICKET 티켓 발권',.8,'#fff','900']],{bg:'#c0202e'},0,1.32,.165,0,.5);});
  // 주민
  var us=person({top:0x8a1020,bot:0x1d1519,hs:'short',hair:0x1a1410,hat:'cap',hatc:0x8a1020,bow:1,s:.97});us.position.set(-.95,0,3.2);us.rotation.y=PI;g.add(us);
  A(function(t){var P=us.userData.P;idleP(P,t,0);P.arms[1].rotation.x=-.5-Math.max(0,Math.sin(t*1.2))*1.0;P.head.rotation.y=Math.sin(t*.6)*.35;});
  sgn(g,.3,.12,[['STAFF',.8,'#fff','900']],{bg:'#8a1020'},-.95,.9,3.04,PI,.3);
  var cl=person({top:0xc0202e,bot:0x1d1519,hs:'long',hair:0x2a1c14,hat:'cap',hatc:0xc0202e,s:.95});cl.position.set(1.95,0,3.42);cl.rotation.y=PI;g.add(cl);
  A(function(t){var P=cl.userData.P;idleP(P,t,1);P.arms[0].rotation.x=-.9+Math.sin(t*2)*.2;P.arms[1].rotation.x=-.8+Math.cos(t*2)*.2;P.head.rotation.x=.12;});
  function kid(col,hair,hs,pts2,v){var k=person({top:col,bot:0x3a4a78,hs:hs,hair:hair,s:.68});g.add(k);var P=k.userData.P;
    var bk=grp(P.up,0,.34,.17);cy(bk,.06,.045,.1,0xc0202e,0,0,0,0,12);cy(bk,.062,.062,.02,0xffffff,0,.04,0,0,12);sp(bk,.05,0xfff0b8,0,.07,0,1,.7,1);P.arms[0].rotation.x=-1.1;
    var w=walker(k,pts2,v);A(function(t,dt){w(t,dt);P.arms[0].rotation.x=-1.1;P.arms[0].rotation.z=.2;});return k;}
  kid(0xf0c040,0x2a1c14,'twin',[[-.5,1.9,2.5,PI],[.3,.9,1.5,0],[-.7,.7,2,PI]],.28);
  kid(0x4aa0e0,0x3a2418,'short',[[.3,1.8,2.5,PI],[.7,.7,1.5,PI],[-.2,1.2,2,PI]],.3);
  var ck=cat({c:0x3a3a42,c2:0xe8e8ee,dk:0x22222a,eye:0xe8c030});ck.position.set(-2.0,0,.35);ck.rotation.y=PI*.55;g.add(ck);loafCat(ck);ck.userData.A.rig.position.y=.05;
  A(function(t){catIdle(ck.userData.A,t,2);});
  [-2.5,2.5].forEach(function(x){bx(g,.1,.3,.22,0xe8c060,x*1.0,2.0,3.5).rotation.z=0;es(g,.08,0xfff0c8,0xffd890,1.2,x,2.0,3.42);});
  return g;
};

/* ═════════ 5. oliveyoung (올리브영) ═════════ */
R.oliveyoung=function(G3,Kit){
  G=G3;var g=new T.Group(),A=rig(g);
  g.add(Kit.shell(0xa8bf98,0xe6f2da,{side:0xeef6e4,base:0x6fb53a}));
  light(g,0xffffff,.75,0,2.4,1.5,9);
  var ck=CV(256,256,function(x,W,H){for(var i=0;i<4;i++)for(var j=0;j<4;j++){x.fillStyle=(i+j)%2?'#b4cca4':'#d6e6c8';x.fillRect(i*64,j*64,64,64);}});
  ck.t.wrapS=ck.t.wrapT=T.RepeatWrapping;ck.t.repeat.set(3,3);var fl=M(new T.PlaneGeometry(5.5,5.1),TM(ck.t),g,0,.006,1.2);fl.rotation.x=-PI/2;
  var cols=[0xff8aa8,0xffc84a,0x7acb5a,0x6ac0e8,0xc890e8,0xff6a5a,0xf4f0e0,0xffa86a,0x5ad0b0];
  function row(p,x,y,z,w,n,ry){var r=grp(p,x,y,z,ry);for(var i=0;i<n;i++){var c=cols[Math.floor(rn()*cols.length)],px=-w/2+(i+.5)*w/n,k=Math.floor(rn()*4);
    if(k===0)cy(r,.035,.04,.16,c,px,.08,0,0,8);else if(k===1)bx(r,w/n*.7,.15+rn()*.05,.1,c,px,.09,0);else if(k===2){cy(r,.04,.04,.1,c,px,.05,0,0,8);cy(r,.015,.015,.07,0xffffff,px,.14,0,0,6);}else bx(r,w/n*.6,.2,.07,c,px,.1,0);}
    return r;}
  function unit(p,x,z,w,ry,rows){var u=shelf(p,x,z,w,rows,ry,0xfdfdf8,0xdfeed2,.36,0x6fb53a);
    for(var r=0;r<rows;r++)row(u,0,.115+r*.36,.0,w-.12,Math.round(w*4.5),0);return u;}
  // 뒷벽 선반
  unit(g,-1.78,3.45,1.9,PI,5);unit(g,1.78,3.45,1.9,PI,5);
  // 사이드 선반
  unit(g,-2.58,1.9,1.8,PI/2,4);unit(g,2.58,1.9,1.8,-PI/2,4);
  // 중앙 뒤 계산대
  var ct=grp(g,0,0,3.15);bx(ct,1.5,.85,.5,0x6fb53a,0,.43,0);bx(ct,1.6,.05,.58,0xfdfdf8,0,.88,0);bx(ct,1.5,.3,.02,0xfdfdf8,0,.55,-.26);
  sgn(ct,1.3,.28,[['OLIVE YOUNG',.55,'#6fb53a','900']],{bg:'#fdfdf8'},0,.55,-.268,PI,.3);
  bx(ct,.3,.2,.2,0x2a2d34,.4,.995,.05);eb(ct,.26,.12,.01,0x9ad0ff,0x6ab0ff,.9,.4,1.0,-.056);
  [-.35,-.2].forEach(function(x,i){bx(ct,.22,.04,.15,[0xff8aa8,0xc890e8][i],x,.93,.0);});
  // 올영세일 간판
  var sale0=0,sale=CV(512,200,function(x,W,H){x.fillStyle='#fff200';x.fillRect(0,0,W,H);x.fillStyle='#e8212a';x.beginPath();x.moveTo(0,0);x.lineTo(W*.35,0);x.lineTo(W*.27,H);x.lineTo(0,H);x.fill();
    x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font='900 '+H*.46+'px '+FONT;x.fillText('올영',W*.14,H*.52);x.fillStyle='#e8212a';x.font='900 '+H*.7+'px '+FONT;x.fillText('세일',W*.6,H*.5);x.fillStyle='#222';x.font='900 '+H*.2+'px '+FONT;x.fillText('~70% OFF 大特價',W*.66,H*.88,W*.6);});
  bx(g,2.5,.9,.06,0x6fb53a,0,2.4,3.6);PL(g,sale,2.4,.86,0,2.4,3.56,PI,.5);
  sgn(g,1.7,.34,[['OLIVE YOUNG',.5,'#fff','900'],['올리브영 · K-Beauty 美妝',.2,'#e8ffd0','700']],{bg:'#6fb53a'},0,1.78,3.55,PI,.4);
  PL(g,CV(256,380,function(x,W,H){x.fillStyle='#fff200';x.fillRect(0,0,W,H);x.fillStyle='#e8212a';x.textAlign='center';x.textBaseline='middle';x.font='900 '+W*.34+'px '+FONT;x.fillText('올영세일',W/2,H*.3,W*.9);x.fillStyle='#222';x.font='900 '+W*.22+'px '+FONT;x.fillText('1+1',W/2,H*.55);x.font='700 '+W*.11+'px '+FONT;x.fillText('마스크팩 · 립 · 선크림',W/2,H*.75,W*.9);x.fillText('今日限定',W/2,H*.88);}),.9,1.3,-2.69,2.25,2.7,PI/2,.3);
  PL(g,CV(256,380,function(x,W,H){x.fillStyle='#e8212a';x.fillRect(0,0,W,H);x.fillStyle='#fff200';x.textAlign='center';x.textBaseline='middle';x.font='900 '+W*.3+'px '+FONT;x.fillText('SALE',W/2,H*.3);x.fillStyle='#fff';x.font='900 '+W*.2+'px '+FONT;x.fillText('올영세일',W/2,H*.52);x.font='700 '+W*.11+'px '+FONT;x.fillText('1+1 · 2+1 · 쿠폰 받기',W/2,H*.75,W*.9);}),.9,1.3,2.69,2.1,1.6,-PI/2,.3);
  
  // 바구니 쌓기 + 카트
  [0,1,2].forEach(function(i){bx(g,.4,.14,.28,0x6fb53a,-1.0,.08+i*.15,3.3).rotation.y=i*.1;bx(g,.36,.04,.24,0x4a8a28,-1.0,.17+i*.15,3.3);});
  var bk=grp(g,.95,0,3.0);bx(bk,.4,.2,.28,0x6fb53a,0,.1,0);cy(bk,.012,.012,.4,0x4a8a28,0,.24,0,0,5).rotation.z=PI/2;bx(bk,.1,.08,.1,0xff8aa8,-.1,.24,0);
  // 장식: 중앙 상단 줄 배너
  
  // 주민
  var sf=person({top:0xffffff,bot:0x2a2d34,hs:'long',hair:0x4a2c1c,apron:0x6fb53a,lan:0x6fb53a,s:.95});sf.position.set(0,0,3.45);sf.rotation.y=PI;g.add(sf);
  A(function(t){var P=sf.userData.P;idleP(P,t,0);P.arms[1].rotation.x=-1.1+Math.sin(t*2.4)*.15;P.arms[0].rotation.x=-.9;P.head.rotation.y=Math.sin(t*.6)*.3;P.head.rotation.x=.1;});
  function shopper(top,hair,hs,pts2,v,basket){var k=person({top:top,bot:0x3a4a78,hs:hs,hair:hair,s:.92});g.add(k);var P=k.userData.P;
    if(basket){var b=grp(P.up,.2,.3,.1);bx(b,.18,.1,.14,0x6fb53a,0,0,0);bx(b,.14,.06,.1,0xff8aa8,0,.06,0);bx(b,.16,.01,.01,0x4a8a28,0,.12,0);}
    var w=walker(k,pts2,v);A(function(t,dt){w(t,dt);});return k;}
  shopper(0xf0a8b8,0x2a1c14,'long',[[-1.3,.9,.1,PI],[-1.3,2.3,3,-PI/2-.3,function(P,t){P.arms[0].rotation.x=-1.0;P.head.rotation.y=-.4;}],[-.3,1.2,.2,PI],[-.3,.5,.1,PI]],.28,true);
  shopper(0x4a8ae0,0x1a1410,'short',[[1.4,2.3,3.5,PI/2+.3,function(P,t){P.arms[1].rotation.x=-1.0-Math.sin(t*2)*.2;}],[1.3,.8,1,PI],[.6,1.5,.1,PI]],.28,true);
  var dg=dog({c:0xfaf3e4,c2:0xffffff,ear:0xe8d6b4,harness:0x6fb53a});g.add(dg);var wd=walker(dg,[[-.4,.2,2,PI],[.9,.6,1.8,-.3],[.5,1.8,2.2,PI],[-.9,1.2,1.5,.5]],.25);A(function(t,dt){wd(t,dt);});
  return g;
};

/* ═════════ 6. tlj (뚜레쥬르) ═════════ */
R.tlj=function(G3,Kit){
  G=G3;var g=new T.Group(),A=rig(g);
  g.add(Kit.shell(0xb59a6e,0xf7ecd2,{side:0xf0e2c0,base:0x2f7d4a}));
  light(g,0xffe2b0,.85,0,2.4,1.6,9);
  var ck=CV(256,256,function(x,W,H){for(var i=0;i<4;i++)for(var j=0;j<4;j++){x.fillStyle=(i+j)%2?'#a8906a':'#c8b088';x.fillRect(i*64,j*64,64,64);}});
  ck.t.wrapS=ck.t.wrapT=T.RepeatWrapping;ck.t.repeat.set(3,3);var fl=M(new T.PlaneGeometry(5.5,5.1),TM(ck.t),g,0,.006,1.2);fl.rotation.x=-PI/2;
  bx(g,5.4,.9,.04,0x2f7d4a,0,.45,3.59);bx(g,5.4,.05,.06,0xf4e6c0,0,.9,3.58);
  // 빵 선반 (왼쪽 뒤)
  function bread(p,x,y,z,k){var b=grp(p,x,y,z);
    if(k===0){cy(b,.03,.03,.3,0xd89a4a,0,.04,0,0,8).rotation.z=PI/2;cy(b,.03,.03,.3,0xe0a85a,0,.04,.08,0,8).rotation.z=PI/2;}
    if(k===1){sp(b,.08,0xd8924a,-.1,.05,0,1,.65,1);sp(b,.08,0xe0a458,.1,.05,0,1,.65,1);sp(b,.07,0xc8843a,0,.05,.1,1,.65,1);}
    if(k===2){[-.1,.0,.1].forEach(function(o){var c=sp(b,.06,0xe8b25a,o,.05,0,1.2,.7,.8);c.rotation.y=o*4;});}
    if(k===3){[-.1,.1].forEach(function(o){M(TOR(.06,.025,PI*2),MAT(0xe8a050),b,o,.04,0).rotation.x=PI/2;});sp(b,.02,0xff7ab0,-.1,.07,.03);sp(b,.02,0x8a4a2a,.1,.07,.03);}
    if(k===4){bx(b,.2,.08,.1,0xe8c070,-.08,.05,0);bx(b,.18,.08,.1,0xd8a050,.12,.05,.0);bx(b,.18,.02,.1,0xfff2d0,-.08,.1,0);}
    return b;}
  var rk=shelf(g,-1.65,3.45,1.9,4,PI,0x9a6a3a,0x5a3a1e,.45,0x7a4e28);
  for(var r=0;r<4;r++){bx(rk,1.7,.015,.28,0xf0e4cc,0,.12+r*.45,-.0);for(var c=0;c<4;c++)bread(rk,-.6+c*.4,.125+r*.45,0,(r+c)%5);
    sgn(rk,.44,.1,[[['바게트','크루아상','단팥빵','도넛'][r],.7,'#2f7d4a','900']],{bg:'#fdf6e4'},.7,.04+r*.45,.19,0,.2);}
  // 로고 배너
  var lg=CV(900,300,function(x,W,H){x.fillStyle='#2f7d4a';x.fillRect(0,0,W,H);x.fillStyle='#fdf6e4';x.textAlign='center';x.textBaseline='middle';x.font='900 '+H*.38+'px '+FONT;x.fillText('TOUS les JOURS',W/2,H*.34);x.font='900 '+H*.26+'px '+FONT;x.fillText('뚜레쥬르',W/2,H*.7);
    x.fillStyle='#f0b030';x.beginPath();x.ellipse(W*.09,H*.5,W*.04,H*.26,.5,0,7);x.fill();x.beginPath();x.ellipse(W*.91,H*.5,W*.04,H*.26,-.5,0,7);x.fill();});
  bx(g,1.7,.72,.06,0x1f5a34,.5,2.35,3.6);PL(g,lg,1.6,.62,.5,2.35,3.56,PI,.4);
  sgn(g,1.4,.34,[['갓 구운 빵 · 新鮮',.5,'#2f7d4a','900']],{bg:'#fdf6e4',bd:'#2f7d4a',bw:6},.5,1.75,3.55,PI,.3);
  // 오븐 (가운데)
  var ov=grp(g,.05,0,3.42);bx(ov,1.1,1.1,.4,0x8a8f98,0,.55,0);bx(ov,.8,.5,.02,0x1a1410,0,.62,-.21);eb(ov,.7,.4,.02,0xff8a2a,0xff6a10,1.1,0,.62,-.215);bx(ov,.9,.04,.04,0xd0d4dc,0,.9,-.22);
  bx(g,.9,.04,.3,0x333,.05,.0,3.2);
  // 케이크 쇼케이스 (오른쪽 뒤)
  var cc=grp(g,1.75,0,3.12);bx(cc,1.7,.55,.62,0xfdf6e4,0,.28,0);bx(cc,1.7,.04,.62,0x2f7d4a,0,.0+.56,0);bx(cc,1.62,.5,.02,0xffffff,0,.85,-.3,{transparent:true,opacity:.25});bx(cc,1.62,.5,.02,0xffffff,0,.85,.3,{transparent:true,opacity:.25});bx(cc,1.7,.03,.64,0xd8d0b8,0,1.12,0);
  bx(cc,.02,.5,.6,0xffffff,-.8,.85,0,{transparent:true,opacity:.25});bx(cc,.02,.5,.6,0xffffff,.8,.85,0,{transparent:true,opacity:.25});bx(cc,1.6,.02,.5,0xe8e0cc,0,.86,0);
  function cake(x,y,c1,c2,k){var c=grp(cc,x,y,0);cy(c,.13,.13,.1,c1,0,.05,0,0,16);cy(c,.135,.135,.02,c2,0,.08,0,0,16);sp(c,.03,0xe03a4a,0,.13,0);sp(c,.02,0xe03a4a,.06,.12,.02);sp(c,.02,0x2f7d4a,-.06,.12,-.02);return c;}
  cake(-.6,.6,0xfff0e0,0xff9ab0);cake(-.2,.6,0x6a3a24,0x8a5a3a);cake(.2,.6,0xfff6d0,0xe85a3a);cake(.6,.6,0xe8d0f0,0xc890e8);cake(-.4,.88,0xe85a6a,0xfff);cake(.4,.88,0x2f7d4a,0xfff0d0);cake(0,.88,0xfff0e0,0xe03a4a);
  sgn(cc,1.2,.2,[['크리스마스 케이크 聖誕蛋糕',.55,'#c0202e','900']],{bg:'#fdf6e4',bd:'#2f7d4a',bw:5},0,1.3,-.31,PI,.3);
  bx(cc,.3,.2,.2,0x2a2d34,.55,1.22,.0);eb(cc,.26,.12,.01,0x9ad0ff,0x6ab0ff,.8,.55,1.24,-.1);
  // 왼쪽 벽 창 + 고양이 의자, 오른쪽 벽 선물 선반
  bx(g,.06,1.3,1.4,0x7a5a3a,-2.7,1.45,1.5);PL(g,CV(256,256,function(x,W,H){var gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#bfe0f8');gr.addColorStop(1,'#f8f0d8');x.fillStyle=gr;x.fillRect(0,0,W,H);x.fillStyle='rgba(255,255,255,.8)';x.beginPath();x.arc(80,70,30,0,7);x.arc(120,64,24,0,7);x.fill();x.fillStyle='#8aa88a';x.fillRect(0,H*.75,W,H*.25);x.strokeStyle='#7a5a3a';x.lineWidth=8;x.strokeRect(0,0,W,H);x.beginPath();x.moveTo(W/2,0);x.lineTo(W/2,H);x.stroke();}),1.2,1.1,-2.66,1.45,1.5,PI/2,.5);
  bx(g,.3,.05,1.5,0x7a5a3a,-2.62,.74,1.5);
  var gs=grp(g,2.55,0,1.6,-PI/2);bx(gs,1.5,1.3,.3,0x9a6a3a,0,.65,0);for(var r=0;r<3;r++){bx(gs,1.45,.03,.3,0x6a4220,0,.2+r*.38,.0);for(var c=0;c<5;c++)bx(gs,.18,.2,.12,[0xe8c070,0xfdf6e4,0x2f7d4a,0xe8a0b0,0xc89050][(r+c)%5],-.55+c*.27,.31+r*.38,.1);}
  sgn(gs,1.2,.2,[['선물 세트 Gift · 禮盒',.6,'#fdf6e4','900']],{bg:'#2f7d4a'},0,1.45,.16,0,.3);
  // 계산대(왼쪽 앞쪽) 트레이/집게
  var tb=grp(g,-.55,0,2.75);bx(tb,.7,.06,.4,0x9a6a3a,0,.62,0);cy(tb,.03,.03,.62,0x6a4220,-.3,.31,.15,0,6);cy(tb,.03,.03,.62,0x6a4220,.3,.31,.15,0,6);bx(tb,.3,.025,.2,0xd0d4dc,0,.655,0);bread(tb,0,.66,0,1).scale.setScalar(.7);
  // 주민
  var bk=person({top:0xfdfdfd,bot:0x3a3a40,hat:'chef',apron:0x2f7d4a,hs:'short',hair:0x3a2418,s:.95});bk.position.set(1.0,0,3.46);bk.rotation.y=PI;g.add(bk);
  A(function(t){var P=bk.userData.P;idleP(P,t,0);P.arms[0].rotation.x=-1.2+Math.sin(t*3)*.2;P.arms[1].rotation.x=-1.0+Math.cos(t*3)*.25;P.head.rotation.x=.25;});
  function cus(top,hair,hs,pts2,v){var k=person({top:top,bot:0x4a5a78,hs:hs,hair:hair,s:.92});g.add(k);var P=k.userData.P;
    var tr=grp(P.up,.2,.32,.1);bx(tr,.2,.015,.14,0x2f7d4a,0,0,0);bread(tr,0,.01,0,1).scale.setScalar(.7);bx(tr,.02,.1,.01,0xd0d4dc,.12,.05,0);
    var w=walker(k,pts2,v);A(function(t,dt){w(t,dt);});return k;}
  cus(0xe8708a,0x2a1c14,'long',[[-1.0,1.5,.2,PI],[-1.5,2.65,3,PI-.05,function(P){P.arms[0].rotation.x=-.9;P.head.rotation.x=.2;}],[-.2,1.2,.1,PI],[-1.0,.6,.1,PI]],.27);
  cus(0x5a8ad0,0x1a1410,'short',[[.5,2.0,.1,PI],[.2,2.3,2,PI],[1.6,1.8,3,PI-.2],[1.0,.7,.1,PI]],.27);
  var ct=cat({c:0xe8e0d0,c2:0xffffff,dk:0xb8a890,eye:0x6a9a50});ct.position.set(-2.55,.78,1.5);ct.rotation.y=PI/2+.3;g.add(ct);loafCat(ct);ct.userData.A.rig.position.y=.05;ct.scale.setScalar(.95);
  A(function(t){catIdle(ct.userData.A,t,.5);});
  g.add(potPlant(g,-2.45,3.0,.8,0xf4e6c0));
  return g;
};

/* ═════════ 7. cjcafe (CJ 카페) ═════════ */
R.cjcafe=function(G3,Kit){
  G=G3;var g=new T.Group(),A=rig(g);
  g.add(Kit.shell(0x5a4230,0xd2c4a0,{side:0xc8b890,base:0x3a2818,rug:0x8a3b2a}));
  light(g,0xffd8a0,.85,0,2.3,1.7,9);
  bx(g,5.4,.9,.04,0x6a4a30,0,.45,3.59);
  // 에스프레소 바 (오른쪽 뒤)
  var cb=grp(g,1.3,0,3.15);bx(cb,2.4,.92,.55,0x4a3220,0,.46,0);bx(cb,2.5,.06,.62,0xd8cdb8,0,.95,0);bx(cb,2.3,.5,.02,0x3a2818,0,.5,-.28);
  for(var i=0;i<9;i++)bx(cb,.04,.4,.02,0x5a4230,-1.0+i*.25,.5,-.29);
  var em=grp(cb,-.55,.98,.05);bx(em,.7,.3,.34,0xc0c4cc,0,.2,0);bx(em,.72,.06,.36,0x2a2d34,0,.38,0);bx(em,.5,.04,.2,0x2a2d34,0,.02,-.0);cy(em,.04,.04,.12,0x2a2d34,-.2,.08,-.19,0,8);cy(em,.04,.04,.12,0x2a2d34,.2,.08,-.19,0,8);es(em,.025,0x66ff88,0x33ff66,1.2,.28,.3,-.18);
  var grd=grp(cb,.35,.98,.05);bx(grd,.2,.34,.2,0x2a2d34,0,.17,0);cy(grd,.08,.1,.14,0xffffff,0,.4,0,{transparent:true,opacity:.5},12);sp(grd,.06,0x4a2a14,0,.4,0,1,.8,1);
  [.0,.2,.35].forEach(function(x,i){cy(cb,.04,.033,.06,[0xffffff,0x3a5a8a,0xe8c050][i],.75+x,1.0,-.05,0,10);});
  bx(cb,.28,.04,.2,0xe8c070,1.0,.99,.1);sp(cb,.06,0xe8b050,.95,1.04,.1,1,.8,1);sp(cb,.06,0xc87a3a,1.05,1.04,.1,1,.8,1);
  var stm=puffs(A,cb,-.75,1.45,.0,3,0xffffff,.4,.4,.05);
  // 메뉴 칠판
  var mn=CV(640,420,function(x,W,H){x.fillStyle='#1e2a24';x.fillRect(0,0,W,H);x.strokeStyle='#c8a050';x.lineWidth=10;x.strokeRect(5,5,W-10,H-10);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font='900 '+H*.15+'px '+FONT;x.fillText('CJ CAFE 咖啡',W/2,H*.12);
    x.font='700 '+H*.095+'px '+FONT;x.textAlign='left';[['아메리카노 Americano','4,500'],['카페라떼 Latte 拿鐵','5,000'],['크리스마스 라떼 ★','5,800'],['딸기 케이크 Cake','6,500']].forEach(function(r,i){x.fillStyle=i===2?'#ffb0a0':'#f4ead0';x.textAlign='left';x.fillText(r[0],40,H*(.3+i*.17),W*.6);x.textAlign='right';x.fillText(r[1],W-40,H*(.3+i*.17));});});
  bx(g,1.9,1.1,.06,0x5a3a20,1.4,1.95,3.6);PL(g,mn,1.8,1.0,1.4,1.95,3.56,PI,.45);
  sgn(g,1.4,.42,[['CJ CAFE',.52,'#ffd890','900'],['커피 · 디저트 · Coffee',.17,'#ffe8c0','700']],{bg:'#2a1e14',neon:1,bd:'#c8a050',bw:6},-.6,2.3,3.55,PI,1.0);
  // 책장 (왼쪽 뒤)
  var bs=shelf(g,-1.75,3.45,1.6,4,PI,0x6a4a30,0x4a3220,.45);for(var r=0;r<4;r++){for(var c=0;c<9;c++){var h=.22+rn()*.12;bx(bs,.1,h,.2,[0xa83a3a,0x2f6b8a,0xe0b04a,0x4a7a4a,0xf0e4cc,0x7a4a8a][(c+r)%6],-.65+c*.15,.115+r*.45+h/2,.0);}}
  bx(bs,.1,.2,.08,0xf4c070,.4,2.0,.0);es(bs,.08,0xfff0c0,0xffd890,1.1,-.5,2.05,.05);
  // 소파 2 (왼쪽 벽), 사이드 테이블
  function sofa(x,z,ry,c){var s=grp(g,x,0,z,ry);bx(s,.8,.3,1.2,c,0,.2,0);bx(s,.2,.5,1.2,c,-.3,.45,0);[-1,1].forEach(function(k){bx(s,.8,.4,.14,c,0,.35,k*.6);});bx(s,.5,.1,.5,0xf0e0c0,.1,.42,.3).rotation.y=.2;bx(s,.5,.1,.4,0xe0a050,.1,.42,-.3);return s;}
  sofa(-2.35,1.6,PI/2,0x8a4a3a);sofa(-2.35,2.75,PI/2,0x4a6a58);
  cy(g,.18,.18,.04,0x5a3a20,-2.55,.5,2.2,0,14);cy(g,.03,.03,.5,0x3a2818,-2.55,.25,2.2,0,6);mug(g,-2.55,.52,2.2,0xffffff);
  // 오른쪽 바 + 스툴
  var bar=grp(g,2.5,0,1.3);bx(bar,.4,.05,1.8,0x6a4a30,0,.95,0);bx(bar,.08,.95,1.8,0x4a3220,.16,.48,0);
  stool(g,2.05,.7,0x8a3b2a,.6,.15);stool(g,2.05,1.5,0x8a3b2a,.6,.15);stool(g,2.05,2.3,0x8a3b2a,.6,.15);
  // 펜던트 램프
  [-1.9,1.9].forEach(function(x,i){pend(g,x,2.25,-.3+i*.4,0xe8c070,0xffc060,.13);});
  [[-1.0,3.35],[.0,3.35]].forEach(function(q,i){g.add(potPlant(g,q[0]-(i?-.5:.0)+(i?0:1.5)+(i?0:0),q[1],.85,0xd8c8a8));});
  // 주민
  var bz=person({top:0x2f2f36,bot:0x2f2f36,apron:0x8a3b2a,hat:'cap',hatc:0x2f2f36,hs:'short',hair:0x2a1c14,s:.95});bz.position.set(1.3,0,3.5);bz.rotation.y=PI;g.add(bz);
  A(function(t){var P=bz.userData.P;idleP(P,t,0);var k=Math.sin(t*.8);P.arms[0].rotation.x=-.7-Math.max(0,k)*.9;P.arms[1].rotation.x=-1.0+Math.sin(t*2.4)*.2;P.head.rotation.y=-.3+Math.sin(t*.5)*.4;});
  var w1=person({top:0xe8d0b0,bot:0x3a4258,hs:'bun',hair:0x2a1c14,glasses:1,s:.92});w1.position.set(-2.1,0,1.6);w1.rotation.y=-PI/2;g.add(w1);sitP(w1,.3);laptop(g,-1.95,.46,1.65,-PI/2,0xc6cad2).scale.setScalar(.9);
  A(function(t){var P=w1.userData.P;idleP(P,t,1,true);seatArms(P,t,12);P.head.rotation.x=.2;P.head.rotation.y=0;});
  var w2=person({top:0x4a7a9a,bot:0x2f3646,hs:'short',hair:0x1a1410,s:.92});w2.position.set(2.05,0,2.3);w2.rotation.y=PI/2;g.add(w2);sitP(w2,.6);laptop(g,2.4,.98,2.3,PI/2,0x9aa2b0).scale.setScalar(.9);
  mug(g,2.4,.98,1.9,0xffffff);
  A(function(t){var P=w2.userData.P;idleP(P,t,2,true);P.arms[0].rotation.x=-1.25;var d=Math.sin(t*.45);P.arms[1].rotation.x=-1.25-Math.max(0,d*3-1.5)*.5;P.head.rotation.x=.15;P.head.rotation.y=Math.sin(t*.3)*.3;});
  var dg=dog({c:0xc88a4a,c2:0xf0dcb8,ear:0x8a5a2a});dg.position.set(-.5,0,2.45);dg.rotation.y=.6;g.add(dg);var Ad=dg.userData.A;Ad.rig.position.y=.12;Ad.legs.forEach(function(l){l.rotation.x=1.2;});Ad.head.position.set(0,.04,.36);Ad.head.rotation.x=.2;cy(g,.5,.5,.025,0x8a3b2a,-.5,.012,2.45,0,20).material=MAT(0x7a3a2a);
  A(function(t){Ad.rig.scale.y=1+Math.sin(t*1.6)*.025;Ad.tail.rotation.y=Math.sin(t*.7)*.2;});
  return g;
};

/* ═════════ 8·9. busstop / busstop2 (버스 정류장 대기실) ═════════ */
function busRoom(G3,Kit,V){
  G=G3;var g=new T.Group(),A=rig(g);
  g.add(Kit.shell(V.floor,V.wall,{side:V.side,base:V.base}));
  light(g,0xe8f0ff,.8,0,2.4,1.5,9);
  // 바깥 풍경 창 (움직이는 버스)
  var win=CV(512,230,function(){});
  function drawWin(t){var x=win.x,W=win.w,H=win.h;var gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,V.sky[0]);gr.addColorStop(1,V.sky[1]);x.fillStyle=gr;x.fillRect(0,0,W,H);
    x.fillStyle='rgba(140,160,180,.6)';[[20,90,50],[90,60,60],[170,100,44],[250,70,64],[330,95,46],[410,66,58]].forEach(function(b){x.fillRect(b[0],H-b[1]-40,b[2],b[1]);});
    x.fillStyle='#5a606c';x.fillRect(0,H-40,W,40);x.fillStyle='#f0e068';x.fillRect(0,H-22,W,3);
    var bxp=((t*60)%(W+380))-300;x.fillStyle=V.bus;x.fillRect(bxp,H-98,260,66);x.fillStyle='#bfe4ff';for(var i=0;i<5;i++)x.fillRect(bxp+14+i*46,H-90,36,26);x.fillStyle='#222';x.beginPath();x.arc(bxp+50,H-32,15,0,7);x.arc(bxp+210,H-32,15,0,7);x.fill();
    x.fillStyle='#fff';x.font='900 20px '+FONT;x.textAlign='center';x.fillText(V.bn,bxp+130,H-42);win.t.needsUpdate=true;}
  drawWin(0);var wx=V.winX;
  bx(g,2.0,1.2,.08,0xd0d8e0,wx,1.5,3.6);PL(g,win,1.9,.96,wx,1.5,3.55,PI,.6);bx(g,.05,1.2,.1,0xaab4c0,wx,1.5,3.57);
  var fr=0;A(function(t){fr++;if(fr%3===0)drawWin(t);});
  // 노선 전광판
  var brd=CV(1024,420,function(){});
  function drawBrd(t){var x=brd.x,W=brd.w,H=brd.h;x.fillStyle='#07101c';x.fillRect(0,0,W,H);x.fillStyle=V.hd;x.fillRect(0,0,W,64);x.fillStyle='#fff';x.textBaseline='middle';x.textAlign='left';x.font='900 42px '+FONT;x.fillText(V.title,18,34);x.textAlign='right';x.font='700 34px '+FONT;x.fillText('BUS INFO · 公車資訊',W-18,34);
    V.rows.forEach(function(r,i){var y=112+i*74;x.font='900 38px '+FONT;x.textAlign='left';x.fillStyle=r[3];x.fillText(r[0],22,y,230);x.fillStyle='#ffffff';x.font='700 36px '+FONT;x.fillText(r[1],260,y,500);
      var m=r[2],blink=Math.floor(t*1.5)%2===0;x.textAlign='right';x.font='900 44px '+FONT;x.fillStyle=(m<=3&&!blink)?'#7a3a00':'#ffd24a';x.fillText(m<=1?'곧 도착':m+'분',W-22,y);});
    x.fillStyle='#8cffa8';x.font='700 30px '+FONT;x.textAlign='left';x.fillText(V.foot,22,H-24,W-40);brd.t.needsUpdate=true;}
  drawBrd(0);var bxX=V.brdX;
  bx(g,2.0,1.0,.07,0x12151c,bxX,V.brdY,3.58);eb(g,1.9,.92,.02,0x0a1018,0x0a1018,.1,bxX,V.brdY,3.545);PL(g,brd,1.84,.76,bxX,V.brdY,3.53,PI,1.1);
  var bf=0;A(function(t){bf++;if(bf%20===0)drawBrd(t);});
  sgn(g,.9,.3,[['버스정류장 BUS STOP',.34,'#fff','900'],['公車站 · 대기실',.2,'#dff','700']],{bg:V.hd},V.signX,2.5,3.55,PI,.5);
  // 벤치
  bench(g,V.benchX,3.3,1.7,PI,V.benchC,0x3a4250);
  // 난방기
  var ht=grp(g,V.heatX,0,3.25);bx(ht,.4,1.2,.3,0xe0e4ea,0,.6,0);bx(ht,.3,.7,.02,0x2a2d34,0,.65,-.16);for(var i=0;i<7;i++)eb(ht,.28,.03,.015,0xff7a2a,0xff5a10,1.2,0,.4+i*.09,-.17);bx(ht,.12,.06,.02,0xff4a2a,0,1.1,-.16);
  puffs(A,ht,0,1.2,-.1,3,0xffd8b0,.5,.3,.05);
  // 시간표 포스터, 노선도, 쓰레기통, 광고
  PL(g,POST(V.pc[0],'#ffffff',V.pt[0],V.pt[1],V.pc[1],200,300),.4,.6,V.postX,1.5,3.54,PI,.3);
  sgn(g,1.3,.9,[['노선도 ROUTE MAP',.12,'#0a1a3a','900'],['동탄역 ━ 성균관대',.1,'#1a4a9a','800'],['오산대 ━ 수원역',.1,'#c03a2a','800'],['人 환승 Transfer',.09,'#1a6a3a','700'],['▪ 현재 위치',.09,'#c03a3a','900']],{bg:'#f4f0e0',bd:V.hd,bw:8},-2.69,1.5,1.8,PI/2,.15);
  var tr=grp(g,V.binX,0,3.3);cy(tr,.14,.12,.5,0x3a6a4a,0,.25,0,0,12);cy(tr,.15,.15,.03,0x2a4a34,0,.5,0,0,12);
  // 좌석 표시 라인 바닥 + 안전선
  bx(g,5.4,.012,.08,0xf0d040,0,.01,-.3);
  // 소품: 자판기 · 광고 라이트박스 · 시계 · 우산꽂이
  var vm=grp(g,V.vmX,0,2.2,V.vmX>0?-PI/2:PI/2);bx(vm,.6,1.55,.5,V.hd==='#1a4a9a'?0xd8302a:0xf0a020,0,.78,0);bx(vm,.5,.9,.02,0x1c2430,0,1.0,.26);eb(vm,.46,.86,.01,0xfff5d8,0xfff0c0,.55,0,1.0,.272);
  for(var r=0;r<4;r++)for(var c=0;c<5;c++)bx(vm,.07,.12,.03,[0xe04a4a,0x4a8ae0,0xf0c030,0x4ab05a,0xe08a3a][(r+c)%5],-.18+c*.09,1.33-r*.2,.285);bx(vm,.5,.12,.04,0x15181f,0,.28,.26);
  PL(g,POST(V.pc[1]==='#ffd24a'?'#f4f0e0':'#fff0c8','#1a2a4a','서울 · 동탄 · 오산','TAIWAN 台灣 TRAVEL','#6ae8ff',300,420),.8,1.1,-V.vmX*1.075,1.5,.8,V.vmX>0?PI/2:-PI/2,.8);
  var ck=grp(g,V.brdX,2.45,3.52);cy(ck,.16,.16,.04,0xf4f4f4,0,0,0,0,20).rotation.x=PI/2;eb(ck,.01,.1,.01,0x222222,0x222222,0,0,.04,.03);cy(ck,.14,.14,.01,0xfdfdf8,0,0,-.03,0,20).rotation.x=PI/2;
  var hd1=bx(ck,.012,.1,.01,0x222,0,.05,-.04),hd2=bx(ck,.012,.07,.01,0x222,.03,0,-.04);hd2.rotation.z=-PI/2;A(function(t){hd1.rotation.z=-t*.1;});
  cy(g,.1,.09,.4,0x2a3a5a,V.binX+.4,.2,3.3,0,12);[0,1].forEach(function(i){cy(g,.015,.015,.5,[0xe04a4a,0xf0c030][i],V.binX+.37+i*.06,.55,3.3,0,5).rotation.z=(i-.5)*.2;});
  return {g:g,A:A};
}
R.busstop=function(G3,Kit){
  var V={vmX:2.5,floor:0x66707e,wall:0xc4d2de,side:0xb4c4d2,base:0x4a5668,sky:['#9ac8f0','#e8f0f8'],bus:'#2a6ac0',bn:'1007',winX:-1.1,brdX:1.45,brdY:1.7,signX:-1.1,benchX:-1.1,benchC:0x2f6ab0,heatX:2.35,postX:.22,pc:['#2a6ac0','#ffd24a'],pt:['첫차 5:30','시간표 TIMETABLE'],binX:.5,hd:'#1a4a9a',title:'동탄 1007 · 성균관대',foot:'↑ 다음 정류장: 성균관대 SKKU · 北上',
    rows:[['1007','동탄 → 성균관대 · 수원',3,'#6ae8ff'],['M5438','동탄 → 서울역 · 광역',8,'#ff9a6a'],['1112','오산대 · 동탄역',12,'#8cffa8'],['9','동탄역 ↔ 병점',17,'#ffe27a']]};
  var o=busRoom(G3,Kit,V),g=o.g,A=o.A;
  var cm=person({top:0x2a3a58,bot:0x3a3a42,hs:'short',hair:0x1a1410,pack:0x2a2a30,glasses:1,s:.95});cm.position.set(-1.45,0,3.38);cm.rotation.y=PI;g.add(cm);sitP(cm,.38);
  var ph=bx(cm.userData.P.up,.08,.14,.01,0x15151c,.1,.38,.2);eb(cm.userData.P.up,.07,.12,.005,0x9ad0ff,0x6ab0ff,1,.1,.38,.208);
  A(function(t){var P=cm.userData.P;idleP(P,t,0,true);P.arms[0].rotation.x=-1.3;P.arms[1].rotation.x=-1.25;P.head.rotation.x=.3+Math.sin(t*.8)*.05;P.head.rotation.y=Math.sin(t*.35)*.15;});
  var c2=person({top:0xd85a6a,bot:0x3a3a52,hs:'long',hair:0x3a2418,scarf:0xf0e0c0,s:.92});c2.position.set(.5,0,2.4);c2.rotation.y=PI*.1;g.add(c2);
  var wk=walker(c2,[[.5,2.4,5,.9],[1.0,2.6,3,.3],[.1,2.4,4,1.2]],.18);A(function(t,dt){wk(t,dt);});
  var pg=pigeon();g.add(pg);var wp=walker(pg,[[-.4,1.4,1.2,PI],[.4,1.1,1.2,PI*.7],[.9,1.7,.8,-.4],[-.6,.9,1.0,PI]],.2);
  A(function(t,dt){wp(t,dt);var a=pg.userData.A;a.head.rotation.x=Math.max(0,Math.sin(t*5))*.5;a.legs[0].rotation.x=Math.sin(t*9)*.4;a.legs[1].rotation.x=-Math.sin(t*9)*.4;});
  return g;
};
R.busstop2=function(G3,Kit){
  var V={vmX:-2.5,floor:0x7a8270,wall:0xd8e0c4,side:0xc8d4b0,base:0x5a6a48,sky:['#f4c890','#fce8c8'],bus:'#2f9a5a',bn:'1112',winX:1.1,brdX:-1.4,brdY:1.7,signX:1.1,benchX:1.1,benchC:0x2f8a5a,heatX:-2.35,postX:-.15,pc:['#2f9a5a','#fff0a0'],pt:['등하교 셔틀','SCHOOL BUS 學生'],binX:-.6,hd:'#2f7a4a',title:'동탄역 ↔ 오산대 · 1112',foot:'오늘도 안전하게 · 교통카드 태그 Tap Card',
    rows:[['1112','오산대 · 동탄역 방면',2,'#8cffa8'],['셔틀5','성균관대 캠퍼스 순환',6,'#6ae8ff'],['9','동탄역 · 병점 · 호수공원',11,'#ffe27a'],['G6000','광역 · 강남 · 판교',19,'#ff9a6a']]};
  var o=busRoom(G3,Kit,V),g=o.g,A=o.A;
  var kd=person({top:0xf0d040,bot:0x2f3a68,hs:'twin',hair:0x2a1c14,hat:'cap',hatc:0xf0d040,pack:0xe85a3a,s:.78});kd.position.set(1.45,0,3.38);kd.rotation.y=PI;g.add(kd);sitP(kd,.38);
  A(function(t){var P=kd.userData.P;idleP(P,t,0,true);P.arms[0].rotation.x=-.9;P.arms[1].rotation.x=-.9;P.legs[0].rotation.x=-1.3+Math.sin(t*3)*.35;P.legs[1].rotation.x=-1.3-Math.sin(t*3)*.35;P.head.rotation.y=Math.sin(t*.6)*.4;});
  var ct=cat({c:0x2f2f36,c2:0xffffff,dk:0x15151a,eye:0xe8c030});ct.position.set(.5,0,2.9);ct.rotation.y=PI*.8;g.add(ct);loafCat(ct);ct.userData.A.rig.position.y=.05;
  A(function(t){catIdle(ct.userData.A,t,1);});
  var dd=person({top:0x7a8aa0,bot:0x3a3a42,hs:'short',hair:0x3a3a3a,pack:0x4a3a2a,s:.95});dd.position.set(-.6,0,2.2);dd.rotation.y=PI*.4;g.add(dd);var wk=walker(dd,[[-.6,2.2,4,.9],[-1.2,2.0,3,PI*.6],[-.3,1.9,3,.3]],.18);A(function(t,dt){wk(t,dt);});
  bx(g,.3,.03,.3,0xe85a3a,.9,.01,3.0);
  return g;
};

/* ═════════ 10. nm_hall (야시장 간식 홀, 2층 구조) ═════════ */
R.nm_hall=function(G3,Kit){
  G=G3;var g=new T.Group(),A=rig(g);
  g.add(Kit.shell(0x4a3e58,0x2e2240,{side:0x2a1e3a,base:0x1a1228}));
  light(g,0xffa860,.85,0,2.3,1.7,9);
  [[-1.3,2.0,.7,.45,0xffb05a],[1.0,.9,.6,.4,0xff6a5a]].forEach(function(q){var m=M(new T.CircleGeometry(.5,16),MAT(q[4],{roughness:.2,transparent:true,opacity:.25}),g,q[0],.012,q[1]);m.rotation.x=-PI/2;m.scale.set(q[2],q[3],1);});
  // 2층 중이층
  bx(g,4.9,.8,1.05,0x3a2a30,0,.4,3.1);bx(g,4.9,.06,1.05,0x7a5a40,0,.8,3.1);bx(g,4.9,.14,.04,0xd8302a,0,.7,2.57);
  // 난간 + 등
  for(var i=0;i<11;i++)cy(g,.02,.02,.3,0xd8a93a,-2.4+i*.48,.95,2.6,0,5);cy(g,.025,.025,4.9,0xd8a93a,0,1.1,2.6,0,6).rotation.z=PI/2;
  // 계단 (오른쪽)
  [0,1,2,3].forEach(function(i){bx(g,.5,.2*(i+1),.28,i%2?0x6a4a38:0x7a5a40,2.52,.1*(i+1),1.45+i*.3);});
  // 네온 간판
  sgn(g,2.6,.8,[['士林夜市',.58,'#ff5a5a','900'],['SHILIN NIGHT MARKET · 야시장 간식 홀',.17,'#ffe27a','700']],{bg:'#170e1e',neon:1,bd:'#ff5a5a',bw:8},0,2.5,3.56,PI,1.0);
  sgn(g,1.0,.34,[['火鍋 훠궈',.52,'#ff9a4a','900'],['HOT POT',.22,'#ffe0c0','700']],{bg:'#170e1e',neon:1},-1.8,1.85,3.55,PI,.9);
  sgn(g,1.0,.34,[['蚵仔煎 굴전',.48,'#9aff7a','900'],['OYSTER OMELET',.22,'#e0ffe0','700']],{bg:'#10200f',neon:1},1.8,1.85,3.55,PI,.9);
  sgn(g,1.5,.42,[['珍珠奶茶',.52,'#6ae8ff','900'],['버블티 바 BUBBLE TEA',.2,'#d6f6ff','700']],{bg:'#0e1a22',neon:1,bd:'#6ae8ff',bw:5},2.69,2.2,.9,-PI/2,.9);
  sgn(g,1.5,.4,[['共同餐桌',.5,'#ffd24a','900'],['공용 테이블 · Share',.2,'#fff0c0','700']],{bg:'#1a1024',neon:1},-2.69,2.2,1.4,PI/2,.9);
  // 홍등 줄
  var lant=[];[2.0].forEach(function(z,ri){cy(g,.012,.012,5.4,0x2a2a2a,0,2.66,z,0,5).rotation.z=PI/2;
    [-2.4,-1.9,-1.4,1.4,1.9,2.4].forEach(function(x,i){var sw=grp(g,x,2.66-.08*(1-Math.pow(x/2.6,2)),z),red=(i+ri)%2===0;es(sw,.12,red?0xd8302a:0xf3b73a,red?0xff3a2a:0xffb020,.85,0,-.14,0,1,.88,1);cy(sw,.05,.05,.03,0xd8a93a,0,-.03,0,0,8);lant.push([sw,i+ri*2]);});});
  A(function(t){for(var i=0;i<lant.length;i++)lant[i][0].rotation.z=Math.sin(t*1.4+lant[i][1])*.07;});
  // 중이층 위: 훠궈 테이블
  var ht=grp(g,0,.83,3.0);bx(ht,3.2,.05,.62,0x8a5a38,0,.45,0);[[-1.5,.25],[1.5,.25],[-1.5,-.25],[1.5,-.25]].forEach(function(q){bx(ht,.07,.44,.07,0x4a2a18,q[0],.22,q[1]);});
  [-.9,.9].forEach(function(x,i){var p=grp(ht,x,.48,0);cy(p,.2,.17,.12,0xc0c4cc,0,.06,0,0,18);cy(p,.17,.17,.02,i?0xd8302a:0xe8a030,0,.12,0,0,18);for(var k=0;k<6;k++)sp(p,.035,[0x4a8a3a,0xf0c0c0,0xe05a3a,0xfff0c0][k%4],Math.cos(k)*.09,.14,Math.sin(k)*.09,1,.6,1);es(p,.05,0xff4a1a,0xff3a10,.9,0,.02,0,1.6,.3,1.6);puffs(A,p,0,.15,0,4,0xffffff,.55,.35,.06);});
  [-.2,.2,.5].forEach(function(x,i){cy(ht,.06,.05,.05,0xf4f0e8,x,.49,-.15+(i%2)*.3,0,10);});[-1.4,0,1.4].forEach(function(x){cy(ht,.05,.05,.025,0xd8302a,x,.5,.18,0,10);});
  [-1.35,-.45,.45,1.35].forEach(function(x){bx(ht,.3,.04,.22,0x9a6a40,x,.34,.5);});
  // 1층: 왼쪽 공용 긴 테이블
  var lt=grp(g,-2.5,0,1.5);bx(lt,.55,.05,2.0,0xb08050,0,.52,0);[[-.2,.9],[-.2,-.9],[.2,.9],[.2,-.9]].forEach(function(q){bx(lt,.06,.5,.06,0x6a4a30,q[0],.26,q[1]);});
  bx(lt,.55,.012,2.0,0xd8302a,0,.55,0);[-.7,0,.7].forEach(function(z,i){cy(lt,.07,.05,.07,0xf4f0e8,.0,.6,z,0,10);bx(lt,.1,.1,.1,[0xf0a030,0x9a3a2a,0x4a8a3a][i],-.1,.6,z+.25);cy(lt,.03,.03,.1,0xff9ac0,.15,.6,z-.25,0,8);});
  [.0,.9,1.8].forEach(function(z,i){stool(g,-2.05,.65+z,[0xe8c030,0x3aa6d8,0xd8483a][i],.32,.13);});
  // 오른쪽 버블티 바
  var bb=grp(g,2.34,0,.85);bx(bb,.38,.9,1.5,0x6a3a8a,0,.45,0);bx(bb,.46,.05,1.58,0xf0e6d0,0,.93,0);bx(bb,.3,.2,1.4,0xb98ac9,.0,.75,0).material=EMI(0xb98ac9,0xb98ac9,.4);
  for(var i=0;i<7;i++){var z=-.6+i*.2;cy(bb,.05,.04,.14,0xf3e2c8,.0,1.03,z,{roughness:.3,transparent:true,opacity:.85},10);cy(bb,.036,.036,.05,0x3a2418,0,.98,z,0,10);cy(bb,.052,.052,.012,[0xff9ac0,0x6ae8ff,0xffd24a][i%3],0,1.11,z,0,10);bx(bb,.012,.1,.012,0xff7aa8,0,1.2,z);}
  cy(bb,.12,.1,.16,0xefefe8,.0,1.0,.78,0,14);bx(bb,.18,.16,.14,0xa0a8b8,0,1.02,-.78);
  bx(g,1.7,.06,.06,0x6a3a8a,2.5,1.85,.85).rotation.y=PI/2;
  // 상자/통
  bx(g,.3,.25,.3,0xc9a066,-2.4,.125,.05);bx(g,.3,.2,.3,0xd8b078,-2.45,.35,.05);cy(g,.17,.15,.4,0xd8483a,2.45,.2,3.0,0,12);
  // 주민
  var vd=person({top:0xfff0d0,bot:0x4a3a2a,apron:0x6a3a8a,hat:'cap',hatc:0x6a3a8a,hs:'short',hair:0x2a1c14,s:.9});vd.position.set(2.62,0,.85);vd.rotation.y=-PI/2;g.add(vd);
  A(function(t){var P=vd.userData.P;idleP(P,t,0);var k=Math.sin(t*5);P.arms[0].rotation.x=-1.2-Math.max(0,k)*.5;P.arms[1].rotation.x=-1.2-Math.max(0,-k)*.5;P.head.rotation.y=-.2+Math.sin(t*.5)*.4;});
  var d1=person({top:0xe85a6a,bot:0x3a4a78,hs:'twin',hair:0x2a1c14,s:.92});d1.position.set(-2.05,0,.65);d1.rotation.y=-PI/2;g.add(d1);sitP(d1,.34);
  A(function(t){var P=d1.userData.P;idleP(P,t,1,true);P.arms[0].rotation.x=-1.25;var e=Math.sin(t*1.6);P.arms[1].rotation.x=-1.25-Math.max(0,e)*.7;P.head.rotation.x=Math.max(0,e)*.12;});
  var d2=person({top:0x4a9a7a,bot:0x2a3040,hs:'short',hair:0x1a1410,glasses:1,s:.92});d2.position.set(-2.05,0,2.45);d2.rotation.y=-PI/2;g.add(d2);sitP(d2,.34);
  A(function(t){var P=d2.userData.P;idleP(P,t,2,true);P.arms[0].rotation.x=-1.25;P.arms[1].rotation.x=-1.3+Math.sin(t*2.4)*.15;P.head.rotation.y=Math.sin(t*.5)*.4;});
  var d3=person({top:0xf0b040,bot:0x3a3a52,hs:'bun',hair:0x2a1c14,s:.92});d3.position.set(-.9,.83,3.38);d3.rotation.y=PI;g.add(d3);sitP(d3,.34);d3.position.y=.83+.09;
  A(function(t){var P=d3.userData.P;idleP(P,t,3,true);P.arms[0].rotation.x=-1.25;var e=Math.sin(t*1.3);P.arms[1].rotation.x=-1.25-Math.max(0,e)*.8;P.head.rotation.x=Math.max(0,e)*.1;});
  var d4=person({top:0x5a7ad0,bot:0x2a3040,hs:'short',hair:0x3a2418,s:.92});d4.position.set(.9,.83,3.38);d4.rotation.y=PI;g.add(d4);sitP(d4,.34);d4.position.y=.83+.09;
  A(function(t){var P=d4.userData.P;idleP(P,t,4,true);P.arms[1].rotation.x=-1.25;P.arms[0].rotation.x=-1.2-Math.max(0,Math.sin(t*1.1+1))*.8;P.head.rotation.y=Math.sin(t*.6)*.35;});
  var dg=dog({c:0xe0b070,c2:0xfff0d8});dg.position.set(-1.7,0,1.55);dg.rotation.y=-PI/2+.4;g.add(dg);sitDog(dg);
  A(function(t){var D=dg.userData.A;D.tail.rotation.y=Math.sin(t*9)*.6;D.head.rotation.x=Math.sin(t*2)*.12-.1+(Math.sin(t*.7)>.6?.3:0);});
  var ck=cat({c:0xb8b0a8,c2:0xf2efe8,dk:0x8a8580});ck.position.set(1.3,.83,2.72);ck.rotation.y=PI*.9;g.add(ck);loafCat(ck);ck.userData.A.rig.position.y=.05;
  A(function(t){catIdle(ck.userData.A,t,2);});
  return g;
};

})();
