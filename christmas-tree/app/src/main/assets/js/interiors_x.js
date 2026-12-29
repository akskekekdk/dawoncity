/* interiors_x.js — 공간 확장 제너레이터 + 공용 키트(window.XKIT)
 * 기존 모든 방(ROOM_BUILDERS)에 계단(위층)/문(뒷방) 포털을 달고, `${id}__up` / `${id}__back` 하위 방을 건물 종류별 테마로 생성한다.
 * 포털 API: window.ROOM_PORTALS[roomId]=[{x,z,r,to,label}], window.ROOM_META[subId]={parent,spawn,backAt}
 * 키트(XKIT)는 lab.js 도 사용한다(빌더는 입장 시 지연 호출되므로 로드 순서 무관).
 */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T) return;
window.ROOM_BUILDERS=window.ROOM_BUILDERS||{};
window.ROOM_PORTALS=window.ROOM_PORTALS||{};
window.ROOM_META=window.ROOM_META||{};
window.STORIES=window.STORIES||{};
var R=window.ROOM_BUILDERS, G=null;
var GC={}, MC={};
var FONT='"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic","Noto Color Emoji",system-ui,sans-serif';
var XK=window.XKIT={};

/* ───────── 기본 도우미 ───────── */
function gc(k,f){return GC[k]||(GC[k]=f());}
function BOXG(w,h,d){return gc('b'+w+'_'+h+'_'+d,function(){return new T.BoxGeometry(w,h,d);});}
function CYLG(a,b,h,s){s=s||12;return gc('c'+a+'_'+b+'_'+h+'_'+s,function(){return new T.CylinderGeometry(a,b,h,s);});}
function SPHG(r){return gc('s'+r,function(){return new T.SphereGeometry(r,12,9);});}
function TORG(r,t,a){return gc('t'+r+'_'+t+'_'+a,function(){return new T.TorusGeometry(r,t,6,16,a);});}
function MAT(c,o){var k=c+'|'+(o?JSON.stringify(o):'');return MC[k]||(MC[k]=G.mat(c,o||{}));}
function EMI(c,e,i){var k='E'+c+'|'+e+'|'+i;if(MC[k])return MC[k];var m=G.mat(c,{roughness:.6});m.emissive=new T.Color(e==null?c:e);m.emissiveIntensity=i==null?.6:i;return (MC[k]=m);}
function M(g,m,p,x,y,z){var o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);if(p)p.add(o);return o;}
function bx(p,w,h,d,c,x,y,z,o){return M(BOXG(w,h,d),MAT(c,o),p,x,y,z);}
function cy(p,a,b,h,c,x,y,z,o,s){return M(CYLG(a,b,h,s),MAT(c,o),p,x,y,z);}
function sp(p,r,c,x,y,z,sx,sy,sz,o){var m=M(SPHG(r),MAT(c,o),p,x,y,z);if(sx)m.scale.set(sx,sy,sz);return m;}
function eb(p,w,h,d,c,x,y,z,i){return M(BOXG(w,h,d),EMI(c,c,i),p,x,y,z);}
function es(p,r,c,x,y,z,i){return M(SPHG(r),EMI(c,c,i),p,x,y,z);}
function grp(p,x,y,z,ry){var g=new T.Group();g.position.set(x||0,y||0,z||0);if(ry)g.rotation.y=ry;if(p)p.add(g);return g;}
function light(g,c,i,x,y,z,d){var l=new T.PointLight(c,i,d||9,1.5);l.position.set(x,y,z);g.add(l);return l;}
function turn(a,b,k){var d=((b-a+PI)%(2*PI)+2*PI)%(2*PI)-PI;return a+d*Math.min(1,k);}
var _s=7;function rn(){_s=(_s*1664525+1013904223)>>>0;return _s/4294967296;}
function hsh(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0);}
function hex(c){return '#'+('000000'+c.toString(16)).slice(-6);}
XK.init=function(g3){G=g3;};
XK.M=M;XK.bx=bx;XK.cy=cy;XK.sp=sp;XK.eb=eb;XK.es=es;XK.grp=grp;XK.light=light;XK.MAT=MAT;XK.EMI=EMI;XK.TORG=TORG;XK.BOXG=BOXG;XK.CYLG=CYLG;XK.SPHG=SPHG;

/* ───────── 캔버스 스프라이트(이름표·말풍선·이모지·간판판) ───────── */
function cv(w,h,draw){var c=document.createElement('canvas');c.width=w;c.height=h;var x=c.getContext('2d');draw(x,w,h);
  var t=new T.CanvasTexture(c);if(T.sRGBEncoding)t.encoding=T.sRGBEncoding;return t;}
function rrect(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
function sprite(t,sw,sh){var m=new T.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false});var s=new T.Sprite(m);s.scale.set(sw,sh,1);s.renderOrder=999;return s;}
XK.cv=cv;XK.rrect=rrect;XK.FONT=FONT;XK.hex=hex;XK.rn=rn;XK.sprite=sprite;
XK.tag=function(name,sub,col){
  var t=cv(360,104,function(x,W,H){x.fillStyle='rgba(20,24,36,.78)';rrect(x,4,4,W-8,H-8,26);x.fill();x.strokeStyle=col||'#ffd86a';x.lineWidth=5;x.stroke();
    x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.font='900 '+(sub?46:54)+'px '+FONT;x.fillText(name,W/2,sub?40:H/2,W-40);
    if(sub){x.fillStyle=col||'#ffd86a';x.font='700 24px '+FONT;x.fillText(sub,W/2,80,W-40);}});
  return sprite(t,1.08,.31);};
XK.bubble=function(text){
  var t=cv(480,150,function(x,W,H){var f=40;x.font='800 '+f+'px '+FONT;while(x.measureText(text).width>W-60&&f>20){f-=2;x.font='800 '+f+'px '+FONT;}
    x.fillStyle='#fff';rrect(x,4,4,W-8,H-40,30);x.fill();x.beginPath();x.moveTo(W/2-18,H-37);x.lineTo(W/2,H-6);x.lineTo(W/2+18,H-37);x.fill();
    x.strokeStyle='#2a2a3a';x.lineWidth=4;rrect(x,4,4,W-8,H-40,30);x.stroke();
    x.fillStyle='#1c1c28';x.textAlign='center';x.textBaseline='middle';x.fillText(text,W/2,(H-40)/2+4,W-50);});
  return sprite(t,1.55,.485);};
XK.emoji=function(ch,s){var t=cv(128,128,function(x,W,H){x.font='92px '+FONT;x.textAlign='center';x.textBaseline='middle';x.fillText(ch,W/2,H/2+6);});return sprite(t,s||.34,s||.34);};
/* 벽/바닥에 붙이는 간판 판(카메라 쪽을 향함: ry=PI 이면 뒷벽) */
XK.board=function(p,w,h,lines,o,x,y,z,ry){o=o||{};
  var t=cv(Math.round(w*220),Math.round(h*220),function(c,W,H){c.fillStyle=o.bg||'#2a3a4a';c.fillRect(0,0,W,H);
    if(o.bd){c.strokeStyle=o.bd;c.lineWidth=8;c.strokeRect(5,5,W-10,H-10);}
    c.textAlign='center';c.textBaseline='middle';var n=lines.length,hh=H/n;
    for(var i=0;i<n;i++){var L=lines[i];c.font=(L[3]||'800')+' '+Math.round(hh*L[1])+'px '+FONT;c.fillStyle=L[2]||'#fff';c.fillText(L[0],W/2,hh*(i+.52),W-24);}});
  var m=G.curveMat(new T.MeshStandardMaterial({map:t,roughness:.85,side:T.DoubleSide}));
  if(o.glow){m.emissive=new T.Color(0xffffff);m.emissiveMap=t;m.emissiveIntensity=o.glow;}
  var me=M(new T.PlaneGeometry(w,h),m,p,x,y,z);me.rotation.y=ry||0;return me;};

/* ───────── 치비 사람 (표정/분위기 지원) ───────── */
function person(o){
  o=o||{};var g=new T.Group(),P={legs:[],arms:[]};g.userData.P=P;
  var skin=o.skin||0xf4d3b5,top=o.top||0x8fb0d8,bot=o.bot||0x5d6b86,hair=o.hair||0x4b3828,shoe=o.shoe||0x6b5646;
  [-1,1].forEach(function(s){var l=grp(g,s*.07,.25,0);cy(l,.062,.056,.23,bot,0,-.12,0,0,8);sp(l,.072,shoe,0,-.235,.03,1,.62,1.5);P.legs.push(l);});
  var up=P.up=grp(g,0,0,0);
  cy(up,.115,.15,.3,top,0,.4,0,0,12);sp(up,.15,top,0,.53,0,1,.38,.9);
  if(o.coat){cy(up,.155,.2,.34,o.coat,0,.3,0,0,12);}
  [-1,1].forEach(function(s){var a=grp(up,s*.178,.53,0);a.rotation.z=s*.09;cy(a,.047,.041,.22,o.coat||top,0,-.11,0,0,8);sp(a,.045,skin,0,-.235,0);P.arms.push(a);});
  var h=P.head=grp(up,0,.73,0);
  sp(h,.21,skin,0,0,0,1,.96,1);
  P.eyes=[];[-1,1].forEach(function(s){P.eyes.push(sp(h,.027,0x2d2420,s*.075,-.005,.19,1,1.15,.5));sp(h,.034,0xff9d98,s*.125,-.058,.165,1,.7,.4,{roughness:1});});
  var mood=o.mood||'';
  /* 입 */
  if(mood==='angry'){P.mouth=sp(h,.05,0x6a1a1a,0,-.075,.19,1.5,.9,.5);}
  else if(mood==='cry'){P.mouth=sp(h,.045,0x6a2a2a,0,-.08,.19,1.3,1.0,.5);}
  else if(mood==='annoyed'){P.mouth=M(TORG(.04,.009,PI),MAT(0x8a3f3a),h,0,-.085,.198);}
  else {var mm=M(TORG(.04,.009,PI),MAT(0x8a3f3a),h,0,-.045,.198);mm.rotation.z=PI;P.mouth=mm;}
  /* 눈썹 */
  if(mood==='angry'||mood==='annoyed'||mood==='cry'){
    var sz=mood==='angry'?1.5:1;
    [-1,1].forEach(function(s){var b=bx(h,.1*sz,.026*sz,.014,0x2a1a14,s*.08,.068,.205);
      b.rotation.z=(mood==='cry')?-s*.45:s*(mood==='angry'?.6:.28);});}
  var hs=o.hs||'short';
  if(hs!=='bald'){M(gc('cap',function(){return new T.SphereGeometry(.228,14,8,0,PI*2,0,PI*.47);}),MAT(hair),h,0,.035,-.012);}
  if(hs==='long')sp(h,.2,hair,0,-.09,-.1,1.05,1.45,.75);
  if(hs==='bun')sp(h,.085,hair,0,.22,-.03);
  if(hs==='twin'){sp(h,.07,hair,-.2,-.03,-.03,.7,1.5,.7);sp(h,.07,hair,.2,-.03,-.03,.7,1.5,.7);}
  if(o.hat==='chef'){cy(h,.13,.15,.14,0xffffff,0,.26,0);sp(h,.15,0xffffff,0,.34,0,1,.7,1);}
  if(o.hat==='gat'){cy(h,.12,.1,.13,0x1c1c20,0,.27,0);cy(h,.21,.21,.012,0x1c1c20,0,.205,0);}
  if(o.hat==='cap'){M(gc('cap2',function(){return new T.SphereGeometry(.232,14,8,0,PI*2,0,PI*.5);}),MAT(o.hatc||0x2f5fa8),h,0,.03,-.01);bx(h,.2,.02,.15,o.hatc||0x2f5fa8,0,.04,.24);}
  if(o.hat==='net'){M(gc('cap2',function(){return new T.SphereGeometry(.232,14,8,0,PI*2,0,PI*.5);}),MAT(0xcfe8f0),h,0,.03,-.01);}
  if(o.glasses){[-1,1].forEach(function(s){M(TORG(.05,.008,PI*2),MAT(0x2a2a2a),h,s*.075,-.005,.2);});bx(h,.04,.01,.01,0x2a2a2a,0,0,.205);}
  if(o.mask){bx(h,.2,.11,.03,0xbfe3ee,0,-.07,.19);}
  if(o.apron)bx(up,.22,.25,.03,o.apron,0,.38,.14);
  if(o.pack)bx(up,.24,.28,.1,o.pack,0,.42,-.16);
  if(o.bow){bx(up,.05,.04,.02,0xc03a3a,-.035,.57,.15);bx(up,.05,.04,.02,0xc03a3a,.035,.57,.15);}
  if(o.scarf)cy(up,.13,.13,.05,o.scarf,0,.6,0);
  if(o.s)g.scale.setScalar(o.s);
  g.userData.hs=o.s||1;
  return g;
}
function idleP(P,t,ph){ph=ph||0;P.up.position.y=Math.sin(t*2.2+ph)*.006;P.head.rotation.z=Math.sin(t*.9+ph)*.06;P.head.rotation.y=Math.sin(t*.5+ph)*.18;
  P.legs[0].rotation.x=P.legs[1].rotation.x=0;P.arms[0].rotation.x=Math.sin(t*1.5+ph)*.04;P.arms[1].rotation.x=-Math.sin(t*1.5+ph)*.04;P.arms[0].rotation.z=-.09;P.arms[1].rotation.z=.09;}
function walkP(P,t,v){var s=Math.sin(t*v*7);P.legs[0].rotation.x=s*.7;P.legs[1].rotation.x=-s*.7;P.arms[0].rotation.x=-s*.55;P.arms[1].rotation.x=s*.55;P.arms[0].rotation.z=-.09;P.arms[1].rotation.z=.09;P.up.position.y=Math.abs(s)*.02;P.head.rotation.y=0;P.head.rotation.z=0;}
XK.person=person;XK.idleP=idleP;XK.walkP=walkP;

var PRE={
 chef:{top:0xffffff,bot:0x3a3a48,hat:'chef',apron:0xe8c08a},
 kid:{top:0xf0a85a,bot:0x4a6a9a,hs:'twin',s:.82,hair:0x7a4a2a},
 kidb:{top:0x6ab0e0,bot:0x5a5a6a,hs:'short',hat:'cap',hatc:0xe8c050,s:.82},
 old:{top:0x8a7a9a,bot:0x5a4a4a,hs:'bun',hair:0xdcdcdc,glasses:1},
 sailor:{top:0x3a5a8a,bot:0xe8e8e8,hat:'cap',hatc:0x1f3a6a},
 farmer:{top:0x6a9a5a,bot:0x6a5a3a,hat:'cap',hatc:0xd8c070},
 student:{top:0xf0f0f0,bot:0x3a4258,pack:0x2a2a30,glasses:1,hair:0x2a1c14},
 worker:{top:0xe0a030,bot:0x3a3a48,hat:'cap',hatc:0xf0c030},
 nurse:{top:0xffffff,bot:0xe8f0f4,hs:'bun',hair:0x4a3a2a,coat:0xffffff},
 artist:{top:0xd86a8a,bot:0x4a4a68,hs:'bun',apron:0xe8d8c0,hair:0x6a3a28},
 guard:{top:0x2a3a5a,bot:0x2a2a38,hat:'cap',hatc:0x2a3a5a},
 clerk:{top:0xe0d0f0,bot:0x4a4a68,hs:'long',bow:1,hair:0x5a3a28},
 scholar:{top:0x5a6a8a,bot:0x3a3a48,hat:'gat',glasses:1},
 traveler:{top:0xd88a4a,bot:0x4a5a3a,pack:0x8a5a3a,scarf:0xc0392b},
 musician:{top:0xa070d0,bot:0x2a2a38,hs:'long',hair:0x2a2a40},
 athlete:{top:0xd8453a,bot:0x2a2a38,hat:'cap',hatc:0xd8453a},
 waiter:{top:0xffffff,bot:0x2a2a30,apron:0x2a2a30},
 monk:{top:0xd8b060,bot:0x8a5a3a,hs:'bald'},
 pastor:{top:0x2a2a30,bot:0x2a2a30,hs:'short',hair:0x9a9a9a},
 vendor:{top:0xe05a4a,bot:0x3a3a48,hat:'cap',hatc:0xe05a4a,apron:0xffffff},
 sci:{top:0xffffff,bot:0x4a5a6a,coat:0xffffff,glasses:1,hair:0x2a2a2a},
 sleepy:{top:0x9ab0d8,bot:0x6a7ab8,hs:'short',hair:0x8a6a4a}
};
XK.PRE=PRE;

/* ───────── 배회 군중(웨이포인트 + 겹침 방지 + 말풍선) ─────────
 * actors: [{g(person), label, sub, lines[], sp, fx(a,t,moving,dt), x,z, still}] ; B={x0,x1,z0,z1,obs:[[x,z,r]]}
 */
XK.crowd=function(parent,actors,B){
  var t=0;
  actors.forEach(function(a,i){
    a.P=a.g.userData.P;a.root=grp(parent,0,0,0);a.root.add(a.g);if(!a.still)a.root.userData.npc=1; /* 걸어 다니는 사람은 가구로 치지 않는다: 처음 섰던 자리가 보이지 않는 벽으로 남지 않게 */
    var hs=a.g.userData.hs||1;
    a.tagS=XK.tag(a.label,a.sub,a.col);a.tagS.position.set(0,1.2*hs+.14,0);a.root.add(a.tagS);
    a.bub=(a.lines||[]).map(function(l){var s=XK.bubble(l);s.position.set(0,1.2*hs+.62,0);s.visible=false;a.root.add(s);return s;});
    a.bi=0;a.bt=1.5+rn()*3+i*1.3;a.show=-1;a.wait=rn()*1.5;a.sp=a.sp||.5;a.ry=PI;a.ph=i*1.7;
    a.x=a.x==null?(B.x0+B.x1)/2:a.x;a.z=a.z==null?(B.z0+B.z1)/2:a.z;a.tx=a.x;a.tz=a.z;a.root.position.set(a.x,0,a.z);
    if(a.init)a.init(a);
  });
  function pick(a){for(var k=0;k<8;k++){var x=B.x0+rn()*(B.x1-B.x0),z=B.z0+rn()*(B.z1-B.z0),ok=true;
      for(var j=0;j<actors.length;j++){var b=actors[j];if(b===a)continue;if(Math.hypot(x-b.tx,z-b.tz)<.8){ok=false;break;}}
      if(ok&&B.obs){for(j=0;j<B.obs.length;j++){var o=B.obs[j];if(Math.hypot(x-o[0],z-o[1])<o[2]+.2){ok=false;break;}
        var sx=x-a.x,sz=z-a.z,sl=sx*sx+sz*sz||1e-6,u=Math.max(0,Math.min(1,((o[0]-a.x)*sx+(o[1]-a.z)*sz)/sl));
        if(Math.hypot(a.x+sx*u-o[0],a.z+sz*u-o[1])<o[2]+.45&&k<7){ok=false;break;}}}
      if(ok){a.tx=x;a.tz=z;return;}}}
  /* 주인공 일행과 겹치지 않게 물러서고, 주인공 바로 앞(카메라 쪽)을 가리고 서면 옆으로 비켜 준다 */
  /* 이름표·말풍선이 주인공 얼굴을 덮으면 흐려진다 */
  function veil(a,P,dt){ var cam=window.G3&&G3.camera; if(!P||!cam) return; var c=cam.position, fz=P.pz-a.z, hs=a.g.userData.hs||1, near=fz>-.05&&fz<2.6, k=near?(P.pz-c.z)/Math.max(.5,a.z-c.z):0;
    function one(s,h,w){ if(!s) return; var over=false; if(near){ var x=c.x+(a.x-c.x)*k, y=c.y+(h-c.y)*k; over=Math.abs(x-P.px)<w&&y>-.1&&y<1.35; } var m=s.material, o=m.opacity, t=over?.16:1; if(o!==t) m.opacity=Math.abs(o-t)<.03?t:o+(t-o)*Math.min(1,dt*7); }
    one(a.tagS,1.2*hs+.14,.72); if(a.show>=0) one(a.bub[a.show],1.2*hs+.62,.85); }
  function yieldTo(a,ps,dt){ for(var j=0;j<ps.length;j++){ var p=ps[j]; if(!p||!isFinite(p.px)) continue; var ex=a.x-p.px, ez=a.z-p.pz, d=Math.hypot(ex,ez), m=j===2?.3:.44; if(d<m){ if(d<1e-3){ ex=.01; d=.01; } var k=Math.min(1.4*dt,(m-d)); a.x+=ex/d*k; a.z+=ez/d*k; a.wait=Math.max(a.wait,.25); } }
    var P=ps[0]; if(!P) return; var fz=P.pz-a.z; if(fz>.12&&fz<1.35){ var lx=P.px*(a.z+8.5)/(P.pz+8.5), dx=a.x-lx; if(Math.abs(dx)<.64){ var sd=dx>=0?1:-1; if(lx+sd*.64>B.x1+.05||lx+sd*.64<B.x0-.05) sd=-sd; a.x+=sd*Math.min(.95*dt,.5); a.tx=a.x+sd*.15; a.tz=a.z; } } }
  return function(dt){
    dt=Math.min(dt||.016,.05);t+=dt; var st0=window.G3&&G3.state?G3.state():null, ps=st0?[st0.P,st0.M3,st0.D3]:[], SI=window.SOLIDFILL&&SOLIDFILL.inside;
    for(var i=0;i<actors.length;i++){var a=actors[i],moving=false,hx=0,hz=0,xs=a.x,zs=a.z;
      if(!a.still){
        if(a.wait>0){a.wait-=dt;}
        else{var dx=a.tx-a.x,dz=a.tz-a.z,d=Math.hypot(dx,dz);
          if(d<.07){a.wait=.8+rn()*2.2;pick(a);}
          else{var st=Math.min(d,a.sp*dt),ox0=a.x,oz0=a.z;a.x+=dx/d*st;a.z+=dz/d*st;moving=true;hx=dx;hz=dz;a._o0=ox0;a._z0=oz0;a._st=st;}}
        for(var j=0;j<actors.length;j++){if(j===i)continue;var b=actors[j],ex=a.x-b.x,ez=a.z-b.z,dd=Math.hypot(ex,ez);
          if(dd<.62&&dd>1e-4){var k=(.62-dd)*.5/dd;a.x+=ex*k;a.z+=ez*k;}}
        if(B.obs)for(j=0;j<B.obs.length;j++){var o=B.obs[j],ox=a.x-o[0],oz=a.z-o[1],od=Math.hypot(ox,oz),m=o[2]+.25;if(od<m&&od>1e-4){a.x=o[0]+ox/od*m;a.z=o[1]+oz/od*m;}}
        yieldTo(a,ps,dt);
        a.x=Math.max(B.x0,Math.min(B.x1,a.x));a.z=Math.max(B.z0,Math.min(B.z1,a.z));
        if(SI&&SI(a.x,a.z,.13)&&!SI(xs,zs,.13)){ if(!SI(a.x,zs,.13)) a.z=zs; else if(!SI(xs,a.z,.13)) a.x=xs; else { a.x=xs; a.z=zs; } }   /* 가구 속으로 걷지 않는다 */
        else if(SI&&SI(a.x,a.z,.1)){ /* 처음부터 의자 모서리에 걸쳐 섰으면 가까운 빈 곳으로 비켜선다 */ for(var R=.08,fo=0;R<.7&&!fo;R+=.08) for(var h8=0;h8<12;h8++){ var fx=a.x+Math.cos(h8*.5236)*R, fz=a.z+Math.sin(h8*.5236)*R; if(fx<B.x0||fx>B.x1||fz<B.z0||fz>B.z1||SI(fx,fz,.14)) continue; var fk=Math.min(1,.9*dt/R); a.x+=(fx-a.x)*fk; a.z+=(fz-a.z)*fk; fo=1; break; } }
        if(!moving&&Math.hypot(a.x-xs,a.z-zs)>.25*dt){moving=true;hx=a.x-xs;hz=a.z-zs;a._st=0;}
        if(moving&&a._st>0){if(Math.hypot(a.x-a._o0,a.z-a._z0)<a._st*.4){a.sk=(a.sk||0)+dt;if(a.sk>.5){a.sk=0;a.wait=.3;pick(a);moving=false;}}else a.sk=0;}
      }
      a.root.position.set(a.x,a.y||0,a.z);
      veil(a,ps[0],dt);
      var want=moving?Math.atan2(hx,hz):(a.face==null?PI:a.face);a.ry=turn(a.ry,want,dt*7);a.g.rotation.y=a.ry;
      if(moving)walkP(a.P,t,a.sp*1.7);else idleP(a.P,t,a.ph);
      if(a.fx)a.fx(a,t,moving,dt);
      /* 말풍선 */
      a.bt-=dt;if(a.bt<=0&&a.bub.length){if(a.show>=0)a.bub[a.show].visible=false;a.show=a.bi%a.bub.length;a.bi++;a.bub[a.show].visible=true;a.bt=5+rn()*5;a.hide=2.8;}
      if(a.show>=0&&a.hide>0){a.hide-=dt;if(a.hide<=0){a.bub[a.show].visible=false;a.show=-1;}}
    }
  };
};

/* ───────── 포털 시각물 ───────── */
function ptag(g,text,x,z,y,col){var s=XK.tag(text,null,col);s.position.set(x,y||1.75,z);s.scale.set(1.0,.29,1);g.add(s);}
XK.stairs=function(g,x,z0,col,label,pulse){
  var sc=col||0xc8a070;
  for(var i=0;i<6;i++){var h=(i+1)*.14;bx(g,.86,h,.22,i%2?sc:(sc-0x101010),x,h/2,z0+i*.22+.11);}
  bx(g,.06,.9,1.4,0x7a5a3a,x-.46,.45,z0+.7);bx(g,.06,.9,1.4,0x7a5a3a,x+.46,.45,z0+.7);
  var disc=M(CYLG(.4,.4,.03,20),EMI(0xffe08a,0xffd060,.9),g,x,.02,z0-.38);pulse&&pulse.push(disc);
  ptag(g,label,x,z0-.2,1.6);
  return {x:x,z:z0-.38,r:.42};};
XK.door=function(g,side,z,col,label,pulse){ // side=-1 왼쪽벽, +1 오른쪽벽
  var wx=side*2.7;
  bx(g,.1,1.9,.9,0x6a4a30,wx,.95,z);bx(g,.05,1.7,.7,col||0x9a7040,wx-side*.05,.85,z);sp(g,.04,0xe0c060,wx-side*.1,.9,z+.25);
  var disc=M(CYLG(.4,.4,.03,20),EMI(0x8ae0ff,0x60c8ff,.9),g,wx-side*.7,.02,z);pulse&&pulse.push(disc);
  ptag(g,label,wx-side*.75,z,1.75);
  return {x:wx-side*.7,z:z,r:.42};};
XK.pulser=function(list){var t=0;return function(dt){t+=dt;for(var i=0;i<list.length;i++){var s=1+Math.sin(t*3+i)*.1;list[i].scale.set(s,1,s);}};};

/* ───────── 소품 라이브러리 (로컬 앞면 = -z) ───────── */
var BK=[0xc85a4a,0x4a7ac0,0x5aa070,0xe0b040,0x8a5ab0,0xd8803a,0x3a8a9a];
var PR={
 bookshelf:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,1.3,1.9,.1,0x6a4a30,0,.95,.16);bx(u,.07,1.9,.36,0x7a5a3a,-.65,.95,0);bx(u,.07,1.9,.36,0x7a5a3a,.65,.95,0);
  for(var r=0;r<4;r++){bx(u,1.3,.05,.36,0x7a5a3a,0,.1+r*.5,0);for(var i=0;i<6;i++)bx(u,.12,.3+rn()*.08,.22,BK[(i+r*2)%7],-.5+i*.2,.3+r*.5,0);}bx(u,1.36,.06,.4,0x7a5a3a,0,1.9,0);return u;},
 counter:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,1.5,.85,.5,c||0xa87a50,0,.43,0);bx(u,1.6,.07,.58,0xe8d8b8,0,.88,0);cy(u,.1,.1,.14,0xe8e0d0,-.4,.99,0);bx(u,.28,.2,.2,0x4a4a58,.4,1.0,.0);es(u,.03,0x6ae8a0,.4,1.08,-.11,.8);bx(u,.2,.1,.3,0xf0e6c8,.1,.95,-.05);return u;},
 table:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);cy(u,.5,.5,.06,c||0xc8a070,0,.72,0,0,16);cy(u,.06,.06,.7,0x6a4a30,0,.36,0);cy(u,.25,.25,.03,0x6a4a30,0,.02,0);
  [-1,1].forEach(function(s){cy(u,.17,.17,.05,0x8a6a48,s*.62,.4,0);cy(u,.03,.03,.4,0x6a4a30,s*.62,.2,0,0,6);});cy(u,.07,.06,.09,0xffffff,.1,.79,.05);return u;},
 bed:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,.9,.3,1.6,0x7a5a3a,0,.15,0);bx(u,.82,.16,1.5,0xf4f0e8,0,.38,0);bx(u,.84,.1,.9,c||0x6a8ac0,0,.47,-.3);bx(u,.5,.1,.3,0xffffff,0,.5,.55);bx(u,.9,.7,.08,0x7a5a3a,0,.55,.8);return u;},
 desk:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,1.3,.07,.6,0xa07a50,0,.76,0);bx(u,.07,.76,.55,0x7a5a3a,-.6,.38,0);bx(u,.07,.76,.55,0x7a5a3a,.6,.38,0);
  bx(u,.5,.32,.04,0x20242c,0,1.05,.1);eb(u,.44,.26,.01,0x6ac0ff,0,1.05,.075,.7);bx(u,.06,.14,.06,0x3a3a40,0,.86,.1);bx(u,.34,.02,.12,0x2a2a30,0,.8,-.12);
  cy(u,.17,.17,.05,0x4a4a58,0,.46,-.55,0,10);cy(u,.03,.03,.4,0x3a3a40,0,.22,-.55,0,6);bx(u,.34,.4,.06,0x4a4a58,0,.7,-.72);return u;},
 plant:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);cy(u,.2,.15,.3,0xc98a5a,0,.15,0);for(var i=0;i<5;i++){var l=sp(u,.17,c||0x5aa070,Math.sin(i*1.9)*.1,.55+(i%3)*.12,Math.cos(i*1.9)*.1,.55,1.25,.45);l.rotation.z=(i-2)*.2;}return u;},
 barrels:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);cy(u,.3,.3,.7,0x8a5a38,-.3,.35,0,0,12);cy(u,.31,.31,.05,0x4a4a50,-.3,.18,0,0,12);cy(u,.31,.31,.05,0x4a4a50,-.3,.55,0,0,12);cy(u,.27,.27,.6,0x9a6a40,.35,.3,.05,0,12);bx(u,.5,.4,.5,0xb08a58,.05,.2,.55);return u;},
 crates:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,.6,.5,.6,0xb08a58,-.35,.25,0);bx(u,.6,.5,.6,0xa07a48,.35,.25,0);bx(u,.55,.45,.55,0xc09a68,0,.72,0);sp(u,.1,0xd84a3a,-.35,.55,0);sp(u,.1,0xe8c040,.4,.55,.05);return u;},
 easel:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);[-1,0,1].forEach(function(s){var l=bx(u,.04,1.5,.04,0x8a6a44,s*.3,.75,s?.2:-.1);l.rotation.z=s*.12;});bx(u,.8,.6,.04,0xfff8e8,0,1.1,-.02);bx(u,.3,.2,.05,0xe85a5a,-.15,1.15,-.05);bx(u,.28,.22,.05,0x5a9ae0,.18,1.05,-.05);sp(u,.1,0xf0c040,0,1.25,-.05,1,.8,.3);return u;},
 aquarium:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,1.2,.5,.5,0x5a4a3a,0,.25,0);M(BOXG(1.1,.6,.42),MAT(0x7ac8e8,{transparent:true,opacity:.55}),u,0,.8,0);
  [0xf08a3a,0xf0d040,0xe85a8a].forEach(function(cc,i){sp(u,.05,cc,-.3+i*.3,.7+i*.08,0,1.5,1,.8);});sp(u,.08,0x5aa070,.4,.52,.1,1,.7,1);return u;},
 telescope:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);for(var i=0;i<3;i++){var l=cy(u,.025,.025,1.1,0x6a6a72,Math.sin(i*2.1)*.3,.55,Math.cos(i*2.1)*.3,0,6);l.rotation.z=Math.sin(i*2.1)*.25;l.rotation.x=-Math.cos(i*2.1)*.25;}
  var t=cy(u,.09,.07,.9,0xe8e8f0,0,1.2,0,0,12);t.rotation.x=-.9;cy(u,.1,.1,.06,0x4a4a58,0,1.55,.4,0,12).rotation.x=-.9;return u;},
 piano:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,1.3,.95,.55,0x2a2a30,0,.48,0);bx(u,1.2,.05,.2,0xffffff,0,.98,-.2);for(var i=0;i<7;i++)bx(u,.03,.05,.12,0x111111,-.5+i*.17,1.02,-.17);bx(u,1.3,.5,.1,0x2a2a30,0,1.2,.22);cy(u,.15,.15,.05,0x8a5a38,0,.4,-.6,0,10);return u;},
 stove:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,.9,.85,.6,0x8a8a92,0,.43,0);bx(u,.9,.06,.6,0x2a2a30,0,.88,0);cy(u,.14,.12,.2,0xb0b0b8,-.2,1.0,0,0,12);cy(u,.1,.1,.14,0xd85a3a,.2,.97,0,0,12);cy(u,.06,.06,1.2,0x5a5a62,.35,1.5,.2,0,8);es(u,.04,0xff7a2a,-.2,.35,-.31,.8);return u;},
 loom:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,1.2,.07,.6,0xc8a070,0,.7,0);[-1,1].forEach(function(s){bx(u,.06,.7,.5,0x8a6a44,s*.55,.35,0);});bx(u,.3,.25,.25,0xe8e8f0,-.3,.88,0);cy(u,.02,.02,.2,0x888,-.3,1.1,0,0,5);
  [0xd85a8a,0x5a9ae0,0xe8c040].forEach(function(cc,i){var r=cy(u,.09,.09,.5,cc,.1+i*.17,.95,.1,0,10);r.rotation.z=PI/2;});return u;},
 jars:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,1.2,1.6,.1,0x7a5a3a,0,.8,.15);for(var r=0;r<3;r++){bx(u,1.2,.05,.32,0x8a6a48,0,.35+r*.5,0);for(var i=0;i<4;i++){var cc=[0xe85a5a,0xe8c040,0x5ac07a,0x6a9ae0,0xc07ae8][(i+r)%5];cy(u,.09,.09,.22,cc,-.42+i*.28,.49+r*.5,0,{transparent:true,opacity:.8},10);}}return u;},
 rack:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);cy(u,.025,.025,1.2,0x9a9aa2,-.55,.6,0,0,6);cy(u,.025,.025,1.2,0x9a9aa2,.55,.6,0,0,6);var b=cy(u,.02,.02,1.1,0x9a9aa2,0,1.2,0,0,6);b.rotation.z=PI/2;
  for(var i=0;i<6;i++)bx(u,.12,.6+rn()*.1,.3,[0xe85a8a,0x5a9ae0,0xe8c040,0x7ac07a,0xf0f0f0,0x9a6ac0][i],-.42+i*.17,.9,0);return u;},
 tv:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,1.1,.4,.5,0x6a4a30,0,.2,0);bx(u,.8,.5,.06,0x1a1a20,0,.7,0);eb(u,.72,.42,.01,c||0x6ac0ff,0,.7,-.04,.8);return u;},
 sofa:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,1.3,.35,.6,c||0xc86a6a,0,.2,0);bx(u,1.3,.5,.14,c||0xc86a6a,0,.55,.24);bx(u,.14,.5,.6,c||0xc86a6a,-.65,.3,0);bx(u,.14,.5,.6,c||0xc86a6a,.65,.3,0);bx(u,.3,.28,.1,0xf0e0a0,-.3,.5,.1);return u;},
 fireplace:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,1.3,1.1,.45,0x9a8a7a,0,.55,.1);bx(u,.7,.6,.2,0x2a1a14,0,.4,-.05);if(window.FIRE){bx(u,.5,.08,.1,0x5a3a24,0,.16,-.12);es(u,.06,0xff6a1a,-.1,.17,-.13,1);es(u,.05,0xff8a2a,.12,.17,-.13,1);FIRE.add({obj:u,y:.17,z:-.12,s:.5});}else{es(u,.1,0xff8a2a,0,.3,-.02,1);es(u,.07,0xffd060,.1,.28,-.04,1);}bx(u,1.5,.08,.5,0x7a6a5a,0,1.15,.1);return u;},
 workbench:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,1.4,.08,.6,0xb08a58,0,.8,0);[-1,1].forEach(function(s){bx(u,.08,.8,.5,0x8a6a44,s*.62,.4,0);});bx(u,.4,.04,.1,0x9a9aa2,-.3,.86,0);bx(u,.07,.07,.3,0x8a5a38,.2,.86,0);bx(u,.12,.08,.12,0xd8a050,.4,.88,-.1);bx(u,1.4,.6,.06,0x8a6a44,0,1.4,.28);bx(u,.07,.5,.02,0xb0b0b8,-.4,1.4,.24);bx(u,.07,.3,.02,0xb0b0b8,0,1.45,.24);return u;},
 hay:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,.8,.5,.6,0xe0c060,-.4,.25,0);bx(u,.8,.5,.6,0xd8b850,.4,.25,0);bx(u,.8,.5,.6,0xe8cc70,0,.75,0);cy(u,.03,.03,1.1,0x8a6a44,.7,.55,.3,0,5);return u;},
 wheel:function(p,x,z,ry,c){var u=grp(p,x,1.5,z,ry);var r=M(TORG(.4,.05,PI*2),MAT(0x8a5a38),u,0,0,.1);for(var i=0;i<4;i++){var s=bx(u,.04,.8,.04,0x8a5a38,0,0,.1);s.rotation.z=i*PI/4;}sp(u,.07,0xe0c060,0,0,.1);return u;},
 window:function(p,x,z,ry,c){var u=grp(p,x,1.55,z,ry);bx(u,1.1,.9,.06,0x6a4a30,0,0,.15);eb(u,.96,.76,.02,c||0x9ad8ff,0,0,.11,.5);bx(u,.04,.76,.03,0x6a4a30,0,0,.09);bx(u,.96,.04,.03,0x6a4a30,0,0,.09);return u;},
 fossil:function(p,x,z,ry,c){var u=grp(p,x,0,z,ry);bx(u,1.2,.2,.7,0x5a4a3a,0,.1,0);sp(u,.18,0xeee4cc,-.4,.6,0,1.4,.9,.9);for(var i=0;i<6;i++){var r=M(TORG(.28,.035,PI),MAT(0xeee4cc),u,-.1+i*.14,.55,0);r.rotation.z=0;r.rotation.y=PI/2;}cy(u,.03,.03,.9,0xeee4cc,.2,.55,0,0,6).rotation.z=PI/2;return u;},
 lanterns:function(p,x,z,ry,c){var u=grp(p,0,0,0);for(var i=0;i<3;i++){var lx=-1.3+i*1.3;cy(u,.01,.01,.5,0x333,lx,2.62,1.6,0,4);es(u,.14,c||0xffc060,lx,2.3,1.6,.9);}return u;}
};
XK.PR=PR;

/* ───────── 하위 방 슬롯(벽면) ───────── */
var SLOTS=[[0,3.3,0],[-1.65,3.3,0],[1.65,3.3,0],[-2.3,2.5,-PI/2],[2.3,2.5,PI/2],[-2.3,1.4,-PI/2],[2.3,1.4,PI/2]];
function shellOf(Kit,f,w,b,r){return Kit.shell(f,w,{side:w,base:b,rug:r});}

/* ───────── 테마 표 ─────────
 * S(제목,바닥,벽,걸레받이,러그,조명색,[소품],[[이름표,종류,대사1,대사2]...]) */
function S(t,f,w,b,r,L,props,npcs){return {t:t,f:f,w:w,b:b,r:r,L:L,p:props,n:npcs};}
function N(l,k,a,b){return {l:l,k:k,s:[a,b].filter(Boolean)};}
var TH={
 bakery:{u:S('반죽 다락',0xd9b98a,0xfbefd8,0xc08a58,0xe8a86a,0xffd9a0,['counter','jars','barrels','window','plant','crates'],[N('제빵사 보리','chef','반죽이 아주 잘 부풀었어!','오븐 열기 조심!'),N('견습생 몽이','kid','밀가루가 코에 묻었어요','크루아상 접는 중~')]),
  b:S('오븐 저장고',0xb08a68,0xe8d4b0,0x8a5a38,0xd88a50,0xffa860,['stove','barrels','crates','jars','workbench'],[N('오븐지기 달수','worker','치직— 빵 익는 소리','장작 더 넣어야겠다'),N('배달 꼬마 콩이','kidb','따끈할 때 배달 가야 해요!')])},
 cafe:{u:S('로스팅 라운지',0x9a7a5a,0xf0e0cc,0x6a4a30,0xa8784a,0xffd8a0,['sofa','table','bookshelf','lanterns','plant','window'],[N('바리스타 하루','waiter','오늘의 원두는 케냐예요','라떼 아트 연습 중..'),N('단골 손님 민호','student','노트북 자리 최고야','조용해서 좋다')]),
  b:S('원두 창고',0x8a6a4a,0xdcc8a8,0x5a3a20,0x8a5a38,0xffb870,['barrels','crates','jars','desk'],[N('로스터 대니','old','향이 아주 좋군','로스팅은 인내야'),N('견습 보라','clerk','자루가 너무 무거워요')])},
 flower:{u:S('꽃 온실 다락',0xc8d8a8,0xfdf0f4,0x7aa070,0xf0a8c0,0xfff0d8,['plant','plant','jars','window','table','plant'],[N('플로리스트 하나','artist','장미는 아침에 가장 예뻐요','꽃말을 알려줄까요?'),N('정원사 두리','farmer','물을 줄 시간이네')]),
  b:S('화분 정원',0x9ac080,0xe0f0d0,0x5a8a50,0x7ab070,0xe8ffd0,['plant','plant','plant','barrels','table'],[N('정원지기 솔','farmer','흙냄새 좋다~','지렁이도 식구야'),N('나비 아이 포포','kid','나비가 내 머리에 앉았어!')])},
 post:{u:S('우편 분류실',0xb8a888,0xf0e8d8,0x7a6a58,0xd05a4a,0xfff0c8,['crates','desk','bookshelf','counter','window'],[N('집배원 우진','guard','편지 242통 분류 중','도장 쾅!'),N('견습 우체부 나래','clerk','이 편지 주소가 흐려요')]),
  b:S('편지 보관소',0x9a8a78,0xe0d8c8,0x6a5a48,0xb0503a,0xffe0a0,['bookshelf','bookshelf','crates','desk'],[N('보관소 할머니','old','오래된 편지는 향기가 나지','100년 된 엽서도 있단다')])},
 civic:{u:S('회의실',0x8a8a98,0xeceff4,0x5a5a6a,0x6a7ab0,0xe8f0ff,['desk','table','bookshelf','tv','window','plant'],[N('시장 보좌관 나리','clerk','회의는 언제 끝나죠..','안건 3번입니다'),N('민원인 아저씨','old','번호표 17번인데요')]),
  b:S('문서고',0x7a7a88,0xd8dce4,0x4a4a58,0x5a6a98,0xdce8ff,['bookshelf','bookshelf','bookshelf','crates','desk'],[N('문서고 관리인','guard','쉿! 서류가 자고 있어요'),N('서기 도현','student','도장이 어디 갔지?')])},
 school:{u:S('2층 교실',0xc8b080,0xfaf4e0,0x8a6a40,0x7ab0d0,0xfffbe8,['desk','desk','bookshelf','window','plant','table'],[N('담임 선생님','scholar','자, 교과서 펴세요~','숙제는 내일까지!'),N('학생 지후','kidb','선생님, 질문이요!','졸려요..')]),
  b:S('체육 창고',0xb0a080,0xe0d8c0,0x6a5a40,0xd8803a,0xfff0c8,['crates','barrels','hay','workbench'],[N('체육 선생님','athlete','준비운동 하나 둘!','공 좀 가져와라'),N('학생 서아','kid','피구 하고 싶어요!')])},
 library:{u:S('열람실',0xb89a6a,0xf4ecd8,0x6a4a30,0x8a5ab0,0xffe8b8,['bookshelf','bookshelf','bookshelf','table','desk','window'],[N('사서 은서','clerk','조용히 해주세요~','대출 기간은 2주예요'),N('책벌레 도윤','student','한 권만 더...','이 책 결말이 궁금해')]),
  b:S('지하 서고',0x8a7a5a,0xd8c8a8,0x4a3a28,0x6a3a8a,0xffd890,['bookshelf','bookshelf','bookshelf','crates','desk'],[N('서고지기 할아버지','old','희귀본은 장갑을 끼고!','쿨럭.. 먼지가..'),N('조교 가람','scholar','분류 번호가 헷갈려요')])},
 pharmacy:{u:S('조제실',0xdfe8e8,0xf4fbfb,0x6aa090,0x7ac0b0,0xe8fff8,['jars','jars','desk','bookshelf','plant','table'],[N('약사 서윤','nurse','알약은 식후 30분!','쓴 약엔 사탕을 줄게요'),N('약초상 할머니','old','쑥차가 최고야')]),
  b:S('약재 창고',0xb8c0a0,0xe4ecd8,0x6a7a58,0x6a9a70,0xe8ffd8,['barrels','crates','jars','plant'],[N('약초꾼 진수','farmer','이 뿌리는 감기에 좋지'),N('조수 새롬','kid','도라지 냄새 쓰다!')])},
 shop:{u:S('재고 다락',0xb8a078,0xf0e6d0,0x7a6040,0xc8a050,0xffe8c0,['crates','rack','barrels','jars','window'],[N('점장 철수','vendor','재고 정리 중이야','신상 입고!'),N('알바생 유리','clerk','이거 어디에 놓죠?')]),
  b:S('물건 창고',0x9a8868,0xe0d4b8,0x5a4a30,0xa88848,0xffe0b0,['crates','crates','barrels','workbench'],[N('창고지기 만수','worker','상자 쌓다 허리가..','검수 완료!'),N('배송 기사 미나','traveler','오늘 배송이 많네요')])},
 tailor:{u:S('리폼 공방',0xe8d8c8,0xfff4ee,0xa07a5a,0xe8a0c0,0xfff0e8,['loom','rack','loom','window','table','plant'],[N('디자이너 마벨','artist','이 원단 어때요?','수줍지만 열심히 만들었어요'),N('점원 라벨','clerk','흥, 마음에 들면 사든가','..새 옷 나왔어')]),
  b:S('원단 창고',0xc8b8a8,0xeee0d4,0x8a6a4a,0xd88aaa,0xffe8e0,['rack','crates','barrels','loom'],[N('재단사 고로','old','가위는 날카롭게!'),N('견습 소라','kid','실패 어디 갔어요?')])},
 museum:{u:S('미술관 2층',0xf0ece4,0xfffdf8,0xc8c0b0,0x9a6ab0,0xffffff,['easel','easel','easel','sofa','plant','window'],[N('큐레이터 다람','clerk','작품은 눈으로만 감상하세요','이 그림은 달밤을 담았어요'),N('관람객 곰돌','old','오오.. 예술이야')]),
  b:S('화석 지하관',0x6a5a48,0xb0a088,0x3a2a1a,0x7a5a38,0xffc070,['fossil','fossil','crates','desk','lanterns'],[N('관장 블래더스','old','호오... 화석이로구나','쿨... 졸리다'),N('화석 마니아 곰','traveler','이 뼈는 진짜야!')])},
 observatory:{u:S('돔 전망대',0x2a3258,0x3a4478,0x1a2040,0x5a6ac0,0x9ab0ff,['telescope','telescope','table','window','sofa'],[N('천문학자 달이','scholar','오늘 밤 유성우가 와요','목성 위성이 보여!'),N('별지기 소년','kidb','별이 쏟아질 것 같아')]),
  b:S('장비실',0x3a4060,0x5a6488,0x20283a,0x4a5aa0,0x9ab8ff,['desk','crates','telescope','bookshelf'],[N('엔지니어 기범','worker','렌즈 닦는 중'),N('조수 은하','student','궤도 계산이 안 맞아요')])},
 church:{u:S('성가대석',0xd8c8a8,0xf8f0e0,0x8a6a48,0xb04a4a,0xfff0c8,['piano','bookshelf','sofa','window','plant'],[N('성가대 지휘자','musician','솔— 라— 시—','목을 푸세요~'),N('성가대 소녀','kid','아아아~')]),
  b:S('지하 휴게실',0xb8a888,0xe8dcc4,0x6a5a40,0x8a6a4a,0xffe0a8,['table','sofa','stove','bookshelf'],[N('신부님','pastor','차 한 잔 하시죠'),N('봉사자 영희','old','쿠키 구웠어요')])},
 campus:{u:S('동아리방',0x8a9a8a,0xeef4ea,0x2c6446,0x35785a,0xf0ffe8,['sofa','tv','bookshelf','desk','table','plant'],[N('동아리 회장','student','우리 동아리 들어올래?','MT 가자!'),N('신입생 지안','kidb','선배님 안녕하세요!')]),
  b:S('지하 실습실',0x7a8a8a,0xdce6e4,0x2a4a3a,0x2a6a5a,0xd8ffee,['desk','desk','bookshelf','crates','tv'],[N('조교 승훈','scholar','실습 보고서 내세요'),N('대학원생 서린','sci','밤샘 3일째...')])},
 cinema:{u:S('상영관',0x3a2a38,0x4a3a4a,0x201820,0xa03a4a,0xff9ab8,['sofa','sofa','tv','lanterns'],[N('영사기사 필름','old','영화는 필름이지!','팝콘 냄새 좋다'),N('관객 소녀','kid','무서운 장면이야?')]),
  b:S('영사실',0x2a2a38,0x3a3a4a,0x181820,0x4a4a8a,0x9aa8ff,['desk','crates','tv','workbench'],[N('프로젝터 담당','worker','릴을 갈아야 해'),N('매점 알바 도리','vendor','팝콘 한 통 갑니다!')])},
 farm:{u:S('건초 다락',0xc8a868,0xe8d8a8,0x8a6a38,0xd8c060,0xfff0b0,['hay','hay','crates','window','barrels'],[N('농부 박씨','farmer','올해도 풍년이야','건초 더미에서 한숨 잘까'),N('목장 소녀 달래','kid','송아지가 보고 싶어요')]),
  b:S('지하 저장고',0x7a6a4a,0xc8b890,0x4a3a20,0x8a6a38,0xffd890,['barrels','barrels','crates','jars','hay'],[N('저장고지기','old','감자 200개 확인!'),N('배달 청년','worker','수레가 무거워요')])},
 sea:{u:S('전망 갑판',0x9a8a6a,0xdcecf4,0x5a6a7a,0x4a8ab0,0xe0f4ff,['wheel','telescope','barrels','window','crates'],[N('선원 장수','sailor','바람이 좋군!','고래다 고래!'),N('낚시 소년','kidb','월척이에요!')]),
  b:S('선구 창고',0x7a6a52,0xc8bca0,0x4a3a28,0x3a6a8a,0xffe0b0,['barrels','crates','crates','workbench','wheel'],[N('선장님','old','닻을 올려라!','럼 대신 우유다'),N('갑판원 해리','sailor','밧줄이 엉켰어요')])},
 transit:{u:S('대합실 2층',0xa8aeb8,0xe8eef4,0x5a6678,0x3a6ab0,0xeef6ff,['sofa','sofa','tv','desk','plant'],[N('역무원 한결','guard','열차가 곧 도착합니다','승차권 확인하겠습니다'),N('통학생 하린','student','지각이다 지각!')]),
  b:S('사무실',0x8a909a,0xd8dee8,0x4a5668,0x4a5a8a,0xe0eaff,['desk','desk','bookshelf','crates'],[N('관제사 용준','scholar','4번 선로 정상'),N('청소 아주머니','old','발 조심하세요')])},
 market:{u:S('먹자 2층',0x6a3a3a,0x2a1a2a,0xa02a2a,0xe85a5a,0xffa070,['table','table','lanterns','counter','stove','crates'],[N('사부 왕','vendor','한 입 먹어봐~ 맛있어!','줄 서세요~'),N('손님 메이','kid','탕후루 먹고 싶어요')]),
  b:S('재료 창고',0x5a3a3a,0x3a2a2e,0x8a2a2a,0xc84a4a,0xffb080,['barrels','crates','crates','stove','jars'],[N('주방장 천','chef','웍을 흔들어라!','불 조절이 생명이야'),N('설거지 소년','kidb','접시가 산더미예요')])},
 camp:{u:S('다락',0xb89a70,0xf0e0c0,0x7a5a38,0xd8803a,0xffe0b0,['bed','table','plant','window','crates'],[N('캠퍼 지수','traveler','별 보는 밤이야~','마시멜로 구울까?'),N('다람쥐 친구 도토리','kid','도토리 줍기!')]),
  b:S('뒤뜰',0x8aae70,0xcfe6c0,0x5a7a48,0x6a9a58,0xf0ffd8,['barrels','plant','plant','table','hay'],[N('장작꾼 동철','worker','장작 팬다!'),N('산책하는 할머니','old','공기가 참 좋구나')])},
 inn:{u:S('객실',0xc8a888,0xf8ece0,0x8a6a48,0xc86a6a,0xffe8c8,['bed','bed','desk','window','plant','rack'],[N('여관 주인','old','편히 쉬다 가세요','조식은 7시예요'),N('투숙객 해든','traveler','푹 잤다!')]),
  b:S('지하 주방',0x9a7a5a,0xe0cca8,0x5a3a20,0xa8683a,0xffc890,['stove','barrels','crates','table','jars'],[N('요리사 순덕','chef','수프가 끓는다~'),N('심부름 소년','kidb','손님 상 나갑니다!')])}
};
var ROLES=['painter','musician','gardener','scientist','bookworm','gamer','chef','fisher','sleepy','collector','tailor','athlete'];
var HOME={
 painter:S('다락 아틀리에',0xd8c0a0,0xfff4e8,0x8a6a48,0xe8708a,0xfff0d8,['easel','easel','table','window','plant'],[N('화가 집주인','artist','색이 안 맞아...','영감이 떠올랐어!')]),
 musician:S('연습실',0xb89a78,0xf4e8f4,0x7a5a50,0x9a6ac0,0xffe8f8,['piano','sofa','bookshelf','window','plant'],[N('음악가 집주인','musician','도레미~ 파솔라~','새 곡을 썼어요')]),
 gardener:S('온실 다락',0xb8d098,0xeef8e0,0x6a8a58,0x7ab070,0xf0ffe0,['plant','plant','plant','table','window'],[N('정원사 집주인','farmer','토마토가 열렸어요')]),
 scientist:S('실험 다락',0xcfd8dc,0xeaf2f4,0x6a8a96,0x5a9ab0,0xe8fbff,['desk','jars','bookshelf','table','window'],[N('과학자 집주인','sci','가설을 세워보자','부글부글~')]),
 bookworm:S('서재',0xb8986a,0xf4e8d0,0x6a4a30,0x6a5ab0,0xffe8b8,['bookshelf','bookshelf','bookshelf','desk','sofa'],[N('독서가 집주인','scholar','3권째 읽는 중','방해하지 마..')]),
 gamer:S('게임방',0x2a3048,0x3a4058,0x181c2c,0x5a3ab0,0x9aa8ff,['tv','sofa','desk','desk','lanterns'],[N('게이머 집주인','kidb','한 판만 더!','레벨 99 달성!')]),
 chef:S('요리 다락',0xe0c8a0,0xfff0dc,0xa07a50,0xe86a3a,0xffe0b0,['stove','counter','jars','table','window'],[N('요리사 집주인','chef','간 좀 봐줘요','레시피는 비밀!')]),
 fisher:S('낚시 창고',0xa8a088,0xe0ecf0,0x5a6a70,0x4a8ab0,0xe0f4ff,['barrels','crates','wheel','aquarium','window'],[N('낚시꾼 집주인','sailor','입질이 온다!','월척이야~')]),
 sleepy:S('낮잠방',0xc8c0e0,0xf0ecfa,0x7a70a0,0x8a7ac0,0xe8e0ff,['bed','bed','sofa','window','plant'],[N('잠꾸러기 집주인','sleepy','zzz... 5분만 더','하암~')]),
 collector:S('수집품 방',0xb8a888,0xf4ecd8,0x7a6a48,0xc8a050,0xfff0c8,['jars','jars','bookshelf','fossil','table'],[N('수집가 집주인','old','이건 희귀품이야','진열 순서가 중요해')]),
 tailor:S('재봉방',0xe8d0d8,0xfff0f4,0xa07a8a,0xe08aaa,0xfff0f0,['loom','rack','loom','window','table'],[N('재단사 집주인','artist','바늘에 찔렸다!','새 원피스 완성')]),
 athlete:S('운동방',0xc0a888,0xf0e8d8,0x7a5a38,0xd8453a,0xfff0d0,['crates','barrels','tv','desk','window'],[N('운동선수 집주인','athlete','스쿼트 100개!','한 세트 더!')])
};
var HOME_B=S('지하 창고',0x8a7a5a,0xd0c4a4,0x4a3a28,0x8a6a38,0xffe0b0,['barrels','crates','crates','workbench','jars'],[N('집지킴이 고양이집사','old','지하는 조금 으스스해','쥐가 나왔나?')]);
function themeOf(id){
  var m;
  if((m=/^home(\d+)$/.exec(id))){var r=HOME[ROLES[(+m[1]-1)%12]];return {u:r,b:HOME_B};}
  if(/^(bakery|tlj|farmstand|booth4)$/.test(id))return TH.bakery;
  if(/cafe/.test(id)||id==='teahouse')return TH.cafe;
  if(/^(flower|booth5|stall3|greenhouse)$/.test(id))return TH.flower;
  if(/^(post|booth2)$/.test(id))return TH.post;
  if(/^(info|gatehouse|booth3|townhall)$/.test(id))return TH.civic;
  if(id==='school')return TH.school;
  if(id==='library')return TH.library;
  if(id==='pharmacy')return TH.pharmacy;
  if(id==='tailor')return TH.tailor;
  if(id==='museum')return TH.museum;
  if(id==='observatory')return TH.observatory;
  if(id==='church')return TH.church;
  if(/^(studentunion|skku|skkuhall|hanok|cjtower|cjpark)$/.test(id))return TH.campus;
  if(id==='cgv')return TH.cinema;
  if(/^(farmhouse|barn|silo\d*|windmill|coop|stable|watertower)$/.test(id))return TH.farm;
  if(/^(lighthouse|crane|boathouse|boat\d|fish|surfshop)$/.test(id))return TH.sea;
  if(/^(dongtan|skkustation|busstop2?|bus|taxi\d|skkutrain|srt|balloon)$/.test(id))return null; // 탈것/역은 정거장 구조 유지
  if(/^(nightmarket|nm_hall|nmstall\d+)$/.test(id))return TH.market;
  if(/^(inn|manor)$/.test(id))return TH.inn;
  if(/^(camp|lodge|tent\d+|hut\d+|cabin\d*|cabin_cj|pagoda|clocktower|gazebo)$/.test(id))return TH.camp;
  if(/^(store|booth1|booth6|oliveyoung|stall\d)$/.test(id))return TH.shop;
  return TH.shop;
}
/* 역/정류장은 승강장 구조를 해치지 않도록 사무실/대합실만 */
function transitTheme(id){return /^(dongtan|skkustation|busstop2?)$/.test(id)?TH.transit:null;}

/* ───────── 하위 방 생성 ───────── */
function nameOf(id){var L=window.BLD_REG||[];for(var i=0;i<L.length;i++)if(L[i].id===id)return L[i].name;return '';}
function buildSub(pid,kind,sp){
  return function(G3,Kit){
    G=G3;var g=new T.Group(),upd=[],Pu=[];
    g.add(shellOf(Kit,sp.f,sp.w,sp.b,sp.r));
    light(g,sp.L,.8,0,2.4,1.6,9);
    var pn=nameOf(pid)||pid;
    XK.board(g,3.2,.62,[[pn,.5,'#fff','900'],[sp.t+(kind==='u'?' · 위층':' · 뒷공간'),.3,hex(sp.L),'700']],{bg:hex(sp.b),bd:hex(sp.L)},0,2.52,3.56,PI);
    var order=[0,1,2,3,4,5,6],used=0;
    sp.p.forEach(function(name){
      if(name==='lanterns'){PR.lanterns(g,0,0,0,sp.L);return;}
      var s=SLOTS[order[used++%7]];
      var isWall=name==='window'||name==='wheel';
      if(isWall){s=SLOTS[(used++)%3];PR[name](g,s[0],3.45,0,sp.L);return;}
      PR[name]&&PR[name](g,s[0],s[1],s[2],hsh(pid+name)%2?sp.r:null);
    });
    /* 돌아가는 길 표지 */
    var ex=M(CYLG(.4,.4,.03,20),EMI(0xffe08a,0xffd060,.7),g,0,.02,-.05);ex.scale.set(1.2,1,1.2);
    var fl=XK.tag('▼ 아래로 나가기',null,'#9ae0ff');fl.position.set(0,.55,-.05);fl.scale.set(.95,.27,1);g.add(fl);
    /* 사람들 */
    var acts=sp.n.map(function(n,i){var o=Object.assign({},PRE[n.k]||PRE.student);
      return {g:person(o),label:n.l.split(' ').slice(-1)[0],sub:n.l.split(' ').slice(0,-1).join(' ')||sp.t,lines:n.s,sp:.35+rn()*.2,x:-.9+i*1.8,z:1.2+rn()*.6,ph:i};});
    var crowd=XK.crowd(g,acts,{x0:-1.3,x1:1.3,z0:.55,z1:2.0});
    g.userData.update=function(dt){crowd(dt);};
    var st=sp.n.map(function(n){return n.l+': “'+n.s[0]+'”';}).join('<br>');
    window.STORIES[pid+(kind==='u'?'__up':'__back')]={t:pn+' · '+sp.t,s:st};
    return g;
  };
}

/* ───────── 부모 방 래핑(포털 시각물 추가) ───────── */
var SKIP={photo:1,letter:1,jai:1,xmas:1};
function wrap(id){
  if(SKIP[id]||/__/.test(id)||/^lab/.test(id)||/^(bus|taxi\d|skkutrain|srt|balloon)$/.test(id)) return;
  var th=themeOf(id);if(!th)th=transitTheme(id);if(!th)return;
  var orig=R[id];if(typeof orig!=='function'||orig._xw)return;
  var hasU=!!th.u,hasB=!!th.b;
  var ports=[];
  if(hasU){var uid=id+'__up';R[uid]=buildSub(id,'u',th.u);
    window.ROOM_META[uid]={parent:id,spawn:[0,.9],backAt:[-1.35,1.5]};ports.push({x:-2.0,z:1.85,r:.42,to:uid,label:th.u.t});}
  if(hasB){var bid=id+'__back';R[bid]=buildSub(id,'b',th.b);
    window.ROOM_META[bid]={parent:id,spawn:[0,.9],backAt:[1.35,1.5]};ports.push({x:2.0,z:1.9,r:.42,to:bid,label:th.b.t});}
  window.ROOM_PORTALS[id]=(window.ROOM_PORTALS[id]||[]).concat(ports);
  var w=function(G3,Kit){
    G=G3;var g=orig(G3,Kit),pulse=[];
    try{
      if(hasU)XK.stairs(g,-2.0,2.25,0xc8a070,'▲ '+th.u.t,pulse);
      if(hasB)XK.door(g,1,1.9,0x9a7040,'◀ '+th.b.t,pulse);
      var pf=XK.pulser(pulse),old=g.userData.update;
      g.userData.update=function(dt,G3b){if(old)old(dt,G3b);pf(dt||.016);};
    }catch(e){console.warn('[interiors_x] wrap '+id,e);}
    return g;};
  w._xw=1;R[id]=w;
}
function wrapAll(){Object.keys(R).slice().forEach(wrap);}
XK.wrapAll=wrapAll;
if(document.readyState==='complete')setTimeout(wrapAll,0);
else window.addEventListener('load',function(){setTimeout(wrapAll,0);});
})();
