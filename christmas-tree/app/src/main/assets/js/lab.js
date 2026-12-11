/* lab.js — 퇴행성체계면역질환연구실 (성균관대 캠퍼스 서쪽)
 * 외관: G3.register('labbuilding') / 내부: ROOM_BUILDERS.lab (+ lab_2f, lab_cell, lab_animal)
 * 내부 사람 4명(시영·수빈·하형·승석)이 이름표를 달고 연구실을 돌아다닌다. 공용 키트는 interiors_x.js 의 window.XKIT.
 */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3) return;
window.ROOM_BUILDERS=window.ROOM_BUILDERS||{};
window.ROOM_PORTALS=window.ROOM_PORTALS||{};
window.ROOM_META=window.ROOM_META||{};
window.STORIES=window.STORIES||{};
var R=window.ROOM_BUILDERS;
var LX=-46, LZ=118, HW=4.2, HD=3.4;
var DOORZ=LZ-HD-0.95;
var FONT='"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';

/* ═════════════ 외관 ═════════════ */
var ext={g:null,wins:[],helix:[],t:0};
G3.register('labbuilding',{
  build:function(G3){
    var g=new T.Group(); g.name='lm_lab'; g.position.set(LX,0,LZ); ext.g=g;
    function M(geo,col,x,y,z,o){ var m=new T.Mesh(geo,G3.mat(col,o||{})); m.position.set(x,y,z); g.add(m); return m; }
    function B(w,h,d,col,x,y,z,o){ return M(new T.BoxGeometry(w,h,d),col,x,y,z,o); }
    function glow(w,h,d,col,x,y,z,i){ var m=G3.mat(col,{roughness:.4}); m.emissive=new T.Color(col); m.emissiveIntensity=i; var me=new T.Mesh(new T.BoxGeometry(w,h,d),m); me.position.set(x,y,z); g.add(me); return me; }
    // 광장 바닥
    B(11.5,.08,9.6,0xdfe3df,0,.04,-1.2); B(3.4,.1,6.0,0xc8d6d4,0,.05,-HD-2.6);
    // 본체(2층) + 띠
    B(HW*2,6.0,HD*2,0xe9f0ed,0,3.0,0); B(HW*2+.3,.34,HD*2+.3,0x2f9a94,0,3.1,0); B(HW*2+.4,.32,HD*2+.4,0x5a6a70,0,6.15,0);
    B(2.2,.8,2.0,0xcfd8d6,-2.4,6.7,.5); B(1.4,.5,1.4,0xcfd8d6,2.6,6.55,-.4);
    var vt=M(new T.CylinderGeometry(.22,.22,1.0,10),0x9aa6a8,-1.0,6.9,1.2); M(new T.CylinderGeometry(.16,.16,.8,10),0x9aa6a8,0.1,6.8,1.4);
    // 창문(앞/좌/우), 밤에 발광
    var wm=G3.mat(0x9fd6e6,{roughness:.2}); wm.emissive=new T.Color(0xfff0b8); wm.emissiveIntensity=0;
    function win(x,y,z,w,h,ry){ var m=new T.Mesh(new T.BoxGeometry(w,h,.1),wm); m.position.set(x,y,z); if(ry)m.rotation.y=ry; g.add(m); B(w+.16,h+.16,.06,0xffffff,x,y,z+(ry?0:.0)); }
    var fz=-HD-.04;
    [-2.8,2.8,-1.2*0].forEach(function(x,i){ if(i<2) win(x,1.6,fz,1.7,1.5); });
    [-3.0,-1.0,1.0,3.0].forEach(function(x){ win(x,4.5,fz,1.4,1.4); });
    [-1.5,1.5].forEach(function(z){ [1.6,4.5].forEach(function(y){ win(HW+.04,y,z,1.2,1.3,PI/2); win(-HW-.04,y,z,1.2,1.3,PI/2); }); });
    ext.wm=wm;
    // 입구: 유리문 + 캐노피
    B(1.7,2.4,.1,0x3a5a6a,0,1.2,-HD-.06); B(.06,2.4,.12,0xffffff,0,1.2,-HD-.07);
    B(3.4,.16,1.4,0x2f9a94,0,2.75,-HD-.7); [-1.5,1.5].forEach(function(x){ B(.14,2.7,.14,0xdfe8e6,x,1.35,-HD-1.3); });
    // 문 앞 발광 패드
    var pad=glow(1.5,.05,1.3,0xffe08a,0,.1,DOORZ+.25,.8);
    // 큰 간판(지붕 위 + 현관 위)
    function sign(w,h,lines,bg,x,y,z,ry,gl){
      var cvs=document.createElement('canvas'); cvs.width=Math.round(w*180); cvs.height=Math.round(h*180); var t=new T.CanvasTexture(cvs); if(T.sRGBEncoding)t.encoding=T.sRGBEncoding; (function(c,W,H){ c.fillStyle=bg; c.fillRect(0,0,W,H); c.strokeStyle='#ffe08a'; c.lineWidth=8; c.strokeRect(6,6,W-12,H-12);
        c.textAlign='center'; c.textBaseline='middle'; var n=lines.length; for(var i=0;i<n;i++){ var L=lines[i]; c.font=L[3]+' '+Math.round(H/n*L[1])+'px '+FONT; c.fillStyle=L[2]; c.fillText(L[0],W/2,H/n*(i+.52),W-30); } })(cvs.getContext('2d'),cvs.width,cvs.height);
      var m=G3.curveMat(new T.MeshStandardMaterial({map:t,roughness:.8,side:T.DoubleSide})); m.emissive=new T.Color(0xffffff); m.emissiveMap=t; m.emissiveIntensity=gl;
      var me=new T.Mesh(new T.PlaneGeometry(w,h),m); me.position.set(x,y,z); me.rotation.y=ry; g.add(me); return me; }
    B(8.0,1.5,.3,0x233a3a,0,7.1,-HD-.02);
    sign(7.6,1.3,[['퇴행성체계면역질환연구실',.62,'#ffffff','900'],['Degenerative Systemic Immune Disease Lab · 生命科學',.26,'#9ae8de','700']],'#14363a',0,7.1,-HD-.2,PI,.5);
    sign(3.0,.5,[['生命科學 · 연구동',.7,'#ffe08a','800']],'#2f9a94',0,3.15,-HD-1.42,PI,.4);
    // 측면 간판
    sign(3.6,.7,[['퇴행성체계면역질환연구실',.6,'#fff','900']],'#14363a',HW+.2,4.1,0,-PI/2,.35);
    // DNA 나선 조형물 (문 옆)
    var hx=3.6, hz=-HD-1.9; B(1.0,.25,1.0,0xc8d6d4,hx,.12,hz);
    for(var i=0;i<22;i++){ var a=ext.helix; var o1=M(new T.SphereGeometry(.11,8,6),0x3ac0b0,0,.5+i*.17,0); var o2=M(new T.SphereGeometry(.11,8,6),0xff8aa8,0,.5+i*.17,0); o1.position.x=hx; o2.position.x=hx; o1.position.z=hz; o2.position.z=hz; a.push([o1,o2,i]); }
    // 화분/벤치
    [[-3.6,-HD-1.6],[-4.6,-HD-.8]].forEach(function(p){ M(new T.CylinderGeometry(.3,.24,.5,10),0xc98a5a,p[0],.3,p[1]); M(new T.SphereGeometry(.4,10,8),0x5aa070,p[0],.9,p[1]); });
    B(1.6,.12,.5,0x8a6a44,-3.2,.5,-HD-3.2); B(.1,.5,.4,0x6a4a30,-3.9,.25,-HD-3.2); B(.1,.5,.4,0x6a4a30,-2.5,.25,-HD-3.2);
    COL.box(LX,LZ,HW-.1,HD-.1);
    COL.door({id:'lab',room:'lab',x:LX,z:DOORZ,r:.55});
    COL.circle(LX+hx,LZ+hz,.5);
    window.BLD_REG=window.BLD_REG||[]; window.BLD_REG.push({id:'lab',name:'퇴행성체계면역질환연구실',x:LX,z:LZ,hw:HW,hd:HD,door:{x:LX,z:DOORZ},theme:'campus'});
    G3.scene.add(g);
  },
  update:function(dt,G3){
    var g=ext.g; if(!g) return; var P=G3.state().P; var d=Math.hypot(P.px-LX,P.pz-LZ); g.visible=d<180; if(!g.visible) return;
    ext.t+=dt; var na=G3.night(); if(ext.wm) ext.wm.emissiveIntensity=na*.9;
    for(var i=0;i<ext.helix.length;i++){ var h=ext.helix[i], a=ext.t*1.4+h[2]*.55; h[0].position.x=LX*0+3.6+Math.cos(a)*.34; h[0].position.z=-HD-1.9+Math.sin(a)*.34; h[1].position.x=3.6-Math.cos(a)*.34; h[1].position.z=-HD-1.9-Math.sin(a)*.34; }
  }
});

/* ═════════════ 내부 ═════════════ */
function K(){ return window.XKIT; }
function board(g,X,w,h,draw,x,y,z,ry,glow){
  var t=X.cv(Math.round(w*200),Math.round(h*200),draw);
  var m=G3.curveMat(new T.MeshStandardMaterial({map:t,roughness:.85,side:T.DoubleSide})); if(glow){ m.emissive=new T.Color(0xffffff); m.emissiveMap=t; m.emissiveIntensity=glow; }
  var me=new T.Mesh(new T.PlaneGeometry(w,h),m); me.position.set(x,y,z); me.rotation.y=ry; g.add(me); return me; }
function titleBoard(g,X,main,sub,bg,col,y){ X.board(g,3.3,.62,[[main,.5,'#fff','900'],[sub,.3,col,'700']],{bg:bg,bd:col},0,y||2.52,3.56,PI); }
function exitMark(g,X,txt){ var d=X.M(X.CYLG(.4,.4,.03,20),X.EMI(0xffe08a,0xffd060,.7),g,0,.02,-.05); d.scale.set(1.2,1,1.2); var f=X.tag(txt||'▼ 아래로 나가기',null,'#9ae0ff'); f.position.set(0,.55,-.05); f.scale.set(.95,.27,1); g.add(f); }

/* 소품 */
function microscope(X,p,x,y,z){ var u=X.grp(p,x,y,z); X.bx(u,.3,.04,.26,0x30343c,0,.02,0); X.bx(u,.06,.4,.06,0x30343c,0,.22,.1); X.cy(u,.04,.04,.3,0xdfe3ea,0,.4,-.02,0,8).rotation.x=.5; X.cy(u,.025,.025,.1,0x20242c,0,.25,-.1,0,8); X.es(u,.03,0xffe08a,0,.08,-.02,.8); return u; }
function centrifuge(X,p,x,y,z){ var u=X.grp(p,x,y,z); X.cy(u,.22,.24,.2,0xe8ecf0,0,.1,0,0,16); X.cy(u,.21,.21,.04,0x5a6a78,0,.22,0,0,16); X.es(u,.025,0x6ae8a0,.12,.12,-.2,.9); return u; }
function flask(X,p,x,y,z,col){ var u=X.grp(p,x,y,z); X.cy(u,.03,.09,.16,col,0,.08,0,{transparent:true,opacity:.75},10); X.cy(u,.03,.03,.08,0xdfe8f0,0,.2,0,{transparent:true,opacity:.7},8); return u; }
function monitor(X,p,x,y,z,col){ var u=X.grp(p,x,y,z); X.bx(u,.36,.26,.03,0x20242c,0,.2,0); X.eb(u,.32,.22,.01,col||0x6ac0ff,0,.2,-.02,.8); X.bx(u,.05,.1,.05,0x30343c,0,.05,0); return u; }
function whiteboard(g,X,x,y,z,ry){
  board(g,X,1.9,1.15,function(c,W,H){ c.fillStyle='#fbfcfc'; c.fillRect(0,0,W,H); c.strokeStyle='#b8c0c8'; c.lineWidth=8; c.strokeRect(4,4,W-8,H-8);
    c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#1a3a8a'; c.font='900 '+H*.11+'px '+FONT; c.fillText('퇴행성 면역질환 가설',W/2,H*.12);
    function box(x,y,w,h,t,col){ c.fillStyle=col; c.fillRect(x,y,w,h); c.fillStyle='#222'; c.font='800 '+H*.075+'px '+FONT; c.fillText(t,x+w/2,y+h/2,w-10); }
    function arrow(x1,y1,x2,y2){ c.strokeStyle='#c0392b'; c.lineWidth=6; c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke(); var a=Math.atan2(y2-y1,x2-x1); c.beginPath(); c.moveTo(x2,y2); c.lineTo(x2-18*Math.cos(a-.5),y2-18*Math.sin(a-.5)); c.lineTo(x2-18*Math.cos(a+.5),y2-18*Math.sin(a+.5)); c.fill(); c.fillStyle='#c0392b'; }
    c.fillStyle='#c0392b'; box(W*.05,H*.28,W*.28,H*.18,'대식세포 활성','#ffd8c8'); arrow(W*.34,H*.37,W*.42,H*.37); box(W*.43,H*.28,W*.26,H*.18,'IL-6 · TNF-α ↑','#ffe8a8'); arrow(W*.7,H*.37,W*.76,H*.37);
    box(W*.77,H*.28,W*.2,H*.18,'염증','#f4b8b8'); arrow(W*.55,H*.47,W*.55,H*.58); box(W*.38,H*.59,W*.34,H*.18,'미세아교세포 이상','#c8e4f8'); arrow(W*.5,H*.78,W*.3,H*.86); box(W*.05,H*.82,W*.4,H*.14,'신경세포 손상 ✖','#d8c8f0');
    c.fillStyle='#2a8a3a'; c.font='800 '+H*.07+'px '+FONT; c.fillText('치료 표적?? →  ???',W*.75,H*.9); },x,y,z,ry,0); }

/* 사람 효과(분위기) */
function mkAngry(X,a){ var P=a.P,g=a.g; a.puff=[0,1,2].map(function(i){ var m=new T.Mesh(X.SPHG(.07),X.MAT(0xffffff,{transparent:true,opacity:.7})); a.root.add(m); return m; });
  a.icon=X.emoji('💢',.4); a.icon.position.set(.28,1.12,0); a.root.add(a.icon);
  a.fx=function(a,t,mv,dt){ var P=a.P; P.arms[0].rotation.x=-2.1+Math.sin(t*19)*.35; P.arms[1].rotation.x=-2.1+Math.cos(t*19)*.35; P.arms[0].rotation.z=-.45; P.arms[1].rotation.z=.45;
    P.head.rotation.z=Math.sin(t*23)*.07; P.head.rotation.x=.12; a.root.position.y=Math.abs(Math.sin(t*(mv?9:7)))*.035; if(!mv) P.legs[0].rotation.x=Math.max(0,Math.sin(t*7))*.7;
    if(P.mouth) P.mouth.scale.y=.9+Math.abs(Math.sin(t*10))*.9;
    for(var i=0;i<3;i++){ var u=((t*.8+i*.33)%1), s=a.puff[i]; s.position.set((i-1)*.2,1.02+u*.45,0); s.scale.setScalar(.5+u*1.3); s.material.opacity=.7*(1-u); }
    var k=1+Math.sin(t*12)*.2; a.icon.scale.set(.4*k,.4*k,1); a.icon.position.y=1.12+Math.sin(t*6)*.03; }; }
function mkCry(X,a){ var P=a.P; a.tears=[]; for(var i=0;i<4;i++){ var m=new T.Mesh(X.SPHG(.026),X.EMI(0x8ad4ff,0x5ab8ff,.8)); P.head.add(m); a.tears.push(m); }
  a.fx=function(a,t,mv,dt){ var P=a.P; P.arms[0].rotation.x=-2.35; P.arms[1].rotation.x=-2.35; P.arms[0].rotation.z=.35; P.arms[1].rotation.z=-.35; P.head.rotation.x=.32; P.head.rotation.z=Math.sin(t*11)*.05;
    P.up.rotation.z=Math.sin(t*13)*.035; P.up.position.y+=Math.sin(t*13)*.012;
    for(var i=0;i<4;i++){ var u=((t*1.1+i*.27)%1), side=i%2?1:-1; a.tears[i].position.set(side*.075,-.03-u*.42,.2+u*.05); a.tears[i].scale.setScalar(1.2-u*.6); } }; }
function mkAnnoyed(X,a){ a.sigh=X.emoji('💨',.36); a.sigh.position.set(.18,.95,0); a.sigh.visible=false; a.root.add(a.sigh); a.sigT=2;
  a.fx=function(a,t,mv,dt){ var P=a.P; P.arms[0].rotation.x=-1.15; P.arms[1].rotation.x=-1.15; P.arms[0].rotation.z=.85; P.arms[1].rotation.z=-.85; P.head.rotation.z=.12+Math.sin(t*.7)*.04;
    if(!mv) P.legs[1].rotation.x=Math.max(0,Math.sin(t*8))*.4;
    a.sigT-=dt; if(a.sigT<0){ a.sigT=5+Math.random()*3; a.sigU=0; } if(a.sigU!=null){ a.sigU+=dt*.7; if(a.sigU>1){ a.sigU=null; a.sigh.visible=false; } else { a.sigh.visible=true; a.sigh.position.set(.2+a.sigU*.35,.98+a.sigU*.2,0); a.sigh.scale.setScalar(.3+a.sigU*.2); } } }; }
function mkGamer(X,a){ var P=a.P; var d=X.grp(P.up,0,.4,.2); X.bx(d,.22,.11,.025,0x2a2a34,0,0,0); X.eb(d,.17,.08,.01,0x7aff9a,0,0,-.015,.9); X.bx(d,.03,.03,.03,0xff4a6a,-.09,.0,-.02); X.bx(d,.03,.03,.03,0x4a8aff,.09,.0,-.02);
  a.icon=X.emoji('🎮',.34); a.icon.position.set(.22,1.0,0); a.root.add(a.icon);
  a.fx=function(a,t,mv,dt){ var P=a.P; P.arms[0].rotation.x=-1.3+Math.sin(t*21)*.05; P.arms[1].rotation.x=-1.3+Math.cos(t*17)*.05; P.arms[0].rotation.z=.3; P.arms[1].rotation.z=-.3; P.head.rotation.x=.5; P.head.rotation.y=0;
    a.icon.position.y=1.0+Math.sin(t*5)*.04; var k=1+Math.sin(t*9)*.1; a.icon.scale.set(.34*k,.34*k,1); }; }

/* ── 메인 연구실 ── */
R.lab=function(G3b,Kit){
  var X=K(); X.init(G3b); var g=new T.Group(),upd=[],pulse=[];
  g.add(Kit.shell(0xdfe6ea,0xeaf2f0,{side:0xe0ecea,base:0x6fb3b0,rug:0x9ad0cc}));
  X.light(g,0xf4fbff,.95,0,2.5,1.6,10);
  [-1.2,1.2].forEach(function(x){ X.eb(g,1.1,.04,.22,0xffffff,x,2.78,1.2,1); });
  titleBoard(g,X,'퇴행성체계면역질환연구실','Degenerative Systemic Immune Disease Lab','#14363a','#9ae8de');
  // 뒷벽: 냉동고 / 시약장 / 흄후드 / 계단 / 모니터 책상
  var fr=X.grp(g,-2.2,0,3.3); X.bx(fr,.7,1.85,.6,0xd8dee4,0,.93,0); X.bx(fr,.04,1.0,.04,0x7a828a,.28,1.0,-.32); X.eb(fr,.3,.12,.02,0xff3a3a,0,1.62,-.31,1); X.board(fr,.4,.2,[['-80℃',.9,'#ff7a7a','900']],{bg:'#111'},0,1.62,-.32,PI);
  var rc=X.grp(g,-1.3,0,3.35); X.bx(rc,.85,1.8,.4,0x9aa6aa,0,.9,.1); X.bx(rc,.8,1.7,.03,0xbfe0ee,0,.9,-.12,{transparent:true,opacity:.4});
  for(var r=0;r<4;r++){ X.bx(rc,.8,.03,.34,0xe8eef0,0,.3+r*.4,.02); for(var i=0;i<4;i++) X.cy(rc,.05,.05,.18,[0xe85a5a,0x5ac07a,0xe8c040,0x6a9ae0][(i+r)%4],-.28+i*.19,.4+r*.4,.0,{transparent:true,opacity:.85},8); }
  var hd=X.grp(g,-.3,0,3.3); X.bx(hd,1.2,.85,.6,0xdfe4e8,0,.43,0); X.bx(hd,1.2,.05,.62,0x30343c,0,.88,0);
  X.bx(hd,1.2,1.0,.04,0xbfe8f0,0,1.4,-.28,{transparent:true,opacity:.35}); X.bx(hd,1.2,.05,.6,0x9aa6aa,0,1.92,0); X.bx(hd,.04,1.0,.55,0x9aa6aa,-.6,1.4,0); X.bx(hd,.04,1.0,.55,0x9aa6aa,.6,1.4,0); X.cy(hd,.12,.12,.9,0x9aa6aa,0,2.35,.2,0,10);
  var fk=flask(X,hd,-.25,.9,0,0x6aff8a); var bub=X.es(hd,.04,0x9affb0,-.25,1.1,0,.8); flask(X,hd,.25,.9,0,0xff8ac0); X.cy(hd,.02,.02,.2,0x7a828a,0,1.0,.1,0,6);
  var st=X.stairs(g,.85,2.3,0xc8c8cc,'▲ 2층 교수실·세미나실',pulse);
  var dk=X.PR.desk(g,2.15,3.15,0,0xa07a50); monitor(X,dk,.3,.78,.0,0x7affc8);
  // 오른쪽 벽: 동물실 문 + 화이트보드 + PCR 벤치
  var d1=X.door(g,1,.9,0x8ac0d0,'◀ 동물실',pulse); whiteboard(g,X,2.69,1.75,2.15,-PI/2);
  var pc=X.grp(g,2.35,0,2.2,PI/2); X.bx(pc,1.1,.85,.5,0xc0c8cc,0,.43,0); X.bx(pc,1.15,.05,.55,0x30343c,0,.88,0); X.bx(pc,.4,.2,.34,0xeef0f2,-.2,1.0,0); X.bx(pc,.34,.05,.3,0x4a8ac0,-.2,1.12,0); X.es(pc,.02,0x6aff9a,-.05,1.0,-.18,1); X.bx(pc,.3,.18,.04,0x20242c,.3,1.0,.1); X.eb(pc,.26,.14,.01,0x6ac0ff,.3,1.0,.075,.8);
  // 왼쪽 벽: 세포배양실 문 + 현미경 벤치 + 포스터
  var d2=X.door(g,-1,.9,0x7ad8c8,'▶ 세포배양실',pulse);
  var lb=X.grp(g,-2.35,0,2.35,-PI/2); X.bx(lb,1.5,.85,.55,0xc8a878,0,.43,0); X.bx(lb,1.55,.06,.6,0x30343c,0,.88,0); microscope(X,lb,-.5,.91,0); centrifuge(X,lb,.1,.91,0); flask(X,lb,.5,.91,0,0xffd860); flask(X,lb,.62,.91,.1,0x6ad0ff); monitor(X,lb,-.1,.91,.2,0xb8ffd8);
  X.board(g,.8,1.1,[['⚠',.5,'#ffcc00','900'],['BIO',.2,'#fff','900'],['HAZARD',.18,'#fff','900']],{bg:'#a8321e',bd:'#ffcc00'},-2.69,1.9,1.2,PI/2);
  X.board(g,.8,1.0,[['안전수칙',.22,'#fff','900'],['가운 착용',.14,'#cfe','700'],['장갑 · 보안경',.14,'#cfe','700']],{bg:'#2f6a8a'},-2.69,1.9,.2,PI/2);
  // 벽시계
  X.cy(g,.2,.2,.03,0xffffff,1.5,2.5,3.55,0,16).rotation.x=PI/2;
  // 사람들
  var A=[];
  function add(name,sub,opt,lines,fxk,sp0,x,z){ var o=Object.assign({},X.PRE.sci,opt); var a={g:X.person(o),label:name,sub:sub,lines:lines,sp:sp0,x:x,z:z}; A.push(a); return a; }
  var a1=add('시영','엄청 화남',{skin:0xf07a6a,hair:0x2a1a14,mood:'angry',top:0xd84a3a},['실험이 또 망했어!!','누가 내 피펫 가져갔어?!','데이터가 왜 이래!!','다시 해! 처음부터!!'],0,.62,-1.0,1.4); a1.col='#ff7a6a'; a1.init=function(){ mkAngry(X,a1); };
  var a2=add('수빈','우는 중',{hair:0x3a2a28,hs:'long',mood:'cry',top:0x8ab0e0},['흑흑 샘플이...','엉엉.. 배양이 또 오염됐어요','훌쩍.. 결과가 안 나와요','교수님한테 어떡해..ㅠㅠ'],0,.4,.9,.9); a2.col='#8ad4ff'; a2.init=function(){ mkCry(X,a2); };
  var a3=add('하형','짜증남',{hair:0x1a1a22,mood:'annoyed',top:0x6a7a8a},['하... 진짜','아 또 이거야?','어휴.. 누가 시약 안 채웠냐','하.. 퇴근하고 싶다'],0,.5,1.0,.6); a3.col='#c0c8d0'; a3.init=function(){ mkAnnoyed(X,a3); };
  var a4=add('승석','게임 중',{hair:0x5a3a28,mood:'',top:0x6aa88a},['한 판만 더','아 잠깐, 보스전이야','포션 부족..','연구도 게임이면 좋겠다'],0,.45,-.3,.4); a4.col='#7aff9a'; a4.init=function(){ mkGamer(X,a4); };
  var crowd=X.crowd(g,A,{x0:-1.35,x1:1.35,z0:.35,z1:1.9});
  var pf=X.pulser(pulse),t=0;
  g.userData.update=function(dt){ dt=dt||.016; t+=dt; crowd(dt); pf(dt); bub.position.y=1.1+Math.abs(Math.sin(t*4))*.3; };
  return g; };
window.ROOM_PORTALS.lab=[{x:.85,z:1.92,r:.42,to:'lab_2f',label:'2층 교수실·세미나실'},{x:-2.0,z:.9,r:.42,to:'lab_cell',label:'세포배양실'},{x:2.0,z:.9,r:.42,to:'lab_animal',label:'동물실'}];
window.ROOM_META.lab_2f={parent:'lab',spawn:[0,.9],backAt:[.85,1.35]};
window.ROOM_META.lab_cell={parent:'lab',spawn:[0,.9],backAt:[-1.45,.9]};
window.ROOM_META.lab_animal={parent:'lab',spawn:[0,.9],backAt:[1.45,.9]};
window.STORIES.lab={t:'퇴행성체계면역질환연구실',s:'생명과학 연구실. 시영은 오늘도 폭발 직전, 수빈은 배양이 또 오염돼 울고, 하형은 짜증이 한가득, 승석은 걸어 다니면서 게임 중이에요.<br>2층 교수실, 세포배양실, 동물실도 둘러보세요.'};
window.STORIES.lab_2f={t:'교수실 · 세미나실',s:'교수님은 세미나 슬라이드를 넘기며 연구실을 지켜보고 있어요. 방금 시영의 목소리가 아래층에서 들렸어요.'};
window.STORIES.lab_cell={t:'세포배양실',s:'청록빛 클린룸. 오염은 곧 재앙이라 모두 조용히 움직여요.'};
window.STORIES.lab_animal={t:'동물실',s:'쥐들은 오늘도 건강해요. 사육사가 밥시간을 알려요.'};

/* ── 하위 방 공용 ── */
function subRoom(Kit,f,w,b,r,L){ var g=new T.Group(); g.add(Kit.shell(f,w,{side:w,base:b,rug:r})); K().light(g,L,.85,0,2.4,1.6,9); return g; }
function npcOf(X,name,sub,col,opt,lines,mk,x,z){ var a={g:X.person(opt),label:name,sub:sub,lines:lines,sp:.32,x:x,z:z,col:col}; if(mk) a.init=function(){ mk(X,a); }; return a; }

R.lab_2f=function(G3b,Kit){
  var X=K(); X.init(G3b); var g=subRoom(Kit,0xb8956a,0xf4ecd8,0x6a4a30,0x7a5a9a,0xfff0d0);
  titleBoard(g,X,'교수실 · 세미나실','2F · 퇴행성체계면역질환연구실','#3a2a1a','#ffd890');
  X.PR.bookshelf(g,-1.7,3.3,0); X.PR.bookshelf(g,1.7,3.3,0); X.PR.desk(g,0,3.2,0);
  board(g,X,1.7,1.0,function(c,W,H){ c.fillStyle='#f4f6fa'; c.fillRect(0,0,W,H); c.fillStyle='#1a3a8a'; c.textAlign='center'; c.textBaseline='middle'; c.font='900 '+H*.13+'px '+FONT; c.fillText('Weekly Seminar',W/2,H*.2); c.fillStyle='#222'; c.font='800 '+H*.09+'px '+FONT; c.fillText('신경염증과 퇴행성 면역질환',W/2,H*.45,W-20); c.fillText('발표: 대학원생 · 발표 15분',W/2,H*.65,W-20); c.fillStyle='#c0392b'; c.fillText('Q&A: 교수님 질문 폭탄 주의',W/2,H*.85,W-20); },0,2.2,3.5,PI,.0);
  X.PR.table(g,-2.3,2.0,-PI/2); X.PR.plant(g,2.3,2.6,0,0x5aa070); X.PR.plant(g,-2.3,3.1,0,0x5aa070);
  X.PR.sofa(g,2.3,1.5,PI/2,0x6a7a9a);
  exitMark(g,X);
  var A=[ npcOf(X,'교수님','연구실 책임자','#ffd890',Object.assign({},X.PRE.sci,{hair:0xd0d0d0,hs:'short',top:0x5a4a6a}),['실험은 잘 되고 있나요?','논문은 언제 나오나요?','다들 어디 갔지?'],null,-.6,1.4),
          npcOf(X,'다온','대학원생','#9ae8de',Object.assign({},X.PRE.student,{hs:'bun',hair:0x5a3a2a}),['발표 준비 중이에요..','슬라이드가 안 넘어가요','교수님 질문이 무서워요'],null,.8,1.2) ];
  var crowd=X.crowd(g,A,{x0:-1.2,x1:1.2,z0:.5,z1:1.9}); g.userData.update=function(dt){ crowd(dt); }; return g; };

R.lab_cell=function(G3b,Kit){
  var X=K(); X.init(G3b); var g=subRoom(Kit,0xcfe0e0,0xc8ecec,0x3a8a8a,0x6ac8c0,0x7ef0e0);
  titleBoard(g,X,'세포배양실','CELL CULTURE · CLEAN ROOM','#0e3a3a','#7ef0e0');
  [-1.5,1.5].forEach(function(x,i){ var h=X.grp(g,x,0,3.25); X.bx(h,1.3,.85,.6,0xdfe8e8,0,.43,0); X.bx(h,1.3,.06,.62,0x9aa6aa,0,.88,0); X.bx(h,1.3,.8,.04,0x9ae8f0,0,1.35,-.3,{transparent:true,opacity:.35}); X.bx(h,1.3,.05,.6,0x9aa6aa,0,1.77,0); X.eb(h,1.1,.04,.3,0xbffcff,0,1.7,0,1); flask(X,h,-.2,.91,-.05,0xff7aa0); flask(X,h,.15,.91,-.05,0xffd860); X.bx(h,.3,.04,.2,0xffffff,.4,.91,-.1); });
  for(var i=0;i<2;i++){ var inc=X.grp(g,i?2.3:-2.3,0,1.6+i*0,i?PI/2:-PI/2); X.bx(inc,.7,1.5,.7,0xe8eef0,0,.75,0); X.bx(inc,.5,.9,.03,0x9ae8f0,0,.8,-.36,{transparent:true,opacity:.5}); X.eb(inc,.3,.1,.02,0x7aff9a,0,1.42,-.36,1); X.board(inc,.3,.12,[['CO₂ 5%',.8,'#7aff9a','900']],{bg:'#111'},0,1.42,-.37,PI); }
  var m=X.grp(g,0,.0,3.3); X.bx(m,.8,.8,.5,0xb0b8bc,0,.4,0); microscope(X,m,-.15,.8,0); monitor(X,m,.2,.8,0,0xff9ad8);
  exitMark(g,X);
  var a=npcOf(X,'가온','연구원','#7ef0e0',Object.assign({},X.PRE.nurse,{mask:1,hat:'net'}),['오염되면 처음부터 다시야...','세포가 잘 자라고 있어요','쉿, 먼지 조심!'],null,0,1.3);
  var crowd=X.crowd(g,[a],{x0:-1.0,x1:1.0,z0:.6,z1:1.8}); g.userData.update=function(dt){ crowd(dt); }; return g; };

R.lab_animal=function(G3b,Kit){
  var X=K(); X.init(G3b); var g=subRoom(Kit,0xcfd2da,0xdce0ea,0x5a6a8a,0x6a7ab0,0xb8d0ff);
  titleBoard(g,X,'동물실','ANIMAL FACILITY · SPF','#1a2a4a','#b8d0ff');
  var rats=[];
  [-1.2,1.2].forEach(function(x){ var rk=X.grp(g,x,0,3.3); X.bx(rk,1.7,1.9,.5,0x9aa2b0,0,.95,.1);
    for(var r=0;r<3;r++)for(var c=0;c<2;c++){ var cg=X.grp(rk,-.4+c*.8,.35+r*.55,-.15); X.bx(cg,.7,.4,.4,0xdfe8f4,0,0,0,{transparent:true,opacity:.45}); X.bx(cg,.7,.03,.4,0x9ac8e8,0,.2,0);
      var rt=X.grp(cg,0,-.12,0); X.sp(rt,.09,0xf4f0ea,0,0,0,1.4,.8,.9); X.sp(rt,.05,0xf4f0ea,.12,.02,0); X.sp(rt,.03,0xf0a8b0,.15,.02,-.04); X.cy(rt,.008,.008,.18,0xf0b8c0,-.15,0,0,0,4).rotation.z=PI/2; rats.push(rt); } });
  X.PR.crates(g,-2.3,2.0,-PI/2); X.PR.table(g,2.3,2.0,PI/2);
  exitMark(g,X);
  var a=npcOf(X,'해든','사육사','#b8d0ff',Object.assign({},X.PRE.nurse,{mask:1,hat:'net',hs:'short',hair:0x3a2a1a,coat:0x9ac0e0,top:0x9ac0e0}),['쥐들 밥 시간이야~','새 케이지로 옮기자','오늘도 다들 건강하네'],null,0,1.3);
  var crowd=X.crowd(g,[a],{x0:-1.0,x1:1.0,z0:.6,z1:1.8}); var t=0;
  g.userData.update=function(dt){ dt=dt||.016; t+=dt; crowd(dt); for(var i=0;i<rats.length;i++){ rats[i].rotation.y=Math.sin(t*1.5+i)*.5; rats[i].position.x=Math.sin(t*.8+i*2)*.05; } }; return g; };
})();
