/* luxury_ext.js — 💎 명품·보석 상점 외관: 가게 성격마다 건물 위·앞에 상징 조형물(거대한 시계·향수병·하이힐·반지·보석 …), 전용 로고 간판,
 *  레드카펫·기둥·조명을 얹는다. 상호는 실제 브랜드를 그대로 쓰고, 마크·간판은 BRANDMARK(fashion.js, 직접 그린 캔버스 벡터)로 그린다.
 *  밤에는 간판·조형물이 은은하게 빛난다. */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.BLD_REG) return;
var COL=window.COL||{circle:function(){}};
var anim=[], glows=[], clock=null;
function gy(x,z){ return window.GH?window.GH(x,z):0; }
var mc={}; function M(c,o){ var k=c+(o?JSON.stringify(o):''); return mc[k]||(mc[k]=G3.mat(c,o)); }
function GLOW(c,i){ var m=G3.mat(c,{roughness:0.35}); m.emissive=new T.Color(c); m.emissiveIntensity=i||0.5; glows.push([m,i||0.5]); return m; }
function add(g,geo,mat,x,y,z,rx,ry,rz){ var m=new T.Mesh(geo,mat); m.position.set(x,y,z); if(rx||ry||rz) m.rotation.set(rx||0,ry||0,rz||0); g.add(m); return m; }
function box(g,w,h,d,c,x,y,z,o){ return add(g,new T.BoxGeometry(w,h,d),typeof c==='object'?c:M(c,o),x,y,z); }
function cyl(g,rt,rb,h,c,x,y,z,seg,o){ return add(g,new T.CylinderGeometry(rt,rb,h,seg||16),typeof c==='object'?c:M(c,o),x,y,z); }
function sph(g,r,c,x,y,z,sx,sy,sz,o){ var m=add(g,new T.SphereGeometry(r,16,12),typeof c==='object'?c:M(c,o),x,y,z); m.scale.set(sx||1,sy||1,sz||1); return m; }
function torus(g,r,t,c,x,y,z,rx,ry,rz){ return add(g,new T.TorusGeometry(r,t,10,28),typeof c==='object'?c:M(c),x,y,z,rx,ry,rz); }
function cone(g,r,h,c,x,y,z,seg){ return add(g,new T.ConeGeometry(r,h,seg||8),typeof c==='object'?c:M(c),x,y,z); }
function cv(w,h,draw){ var c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); var t=new T.CanvasTexture(c); t.anisotropy=4; return t; }
function planeTex(g,tex,w,h,x,y,z,ry){ var m=new T.Mesh(new T.PlaneGeometry(w,h),G3.curveMat(new T.MeshBasicMaterial({map:tex,transparent:true}))); m.position.set(x,y,z); if(ry) m.rotation.y=ry; g.add(m); return m; }
var FONT='"Noto Serif KR","Noto Sans KR","Apple SD Gothic Neo",serif';
/* 로고 간판 텍스처: 상호 + 부제 + 고유 엠블럼 */
function logoTex(name,sub,bg,fg,emblem){ return cv(512,160,function(g,w,h){ g.fillStyle=bg; g.fillRect(0,0,w,h); g.strokeStyle=fg; g.lineWidth=5; g.strokeRect(8,8,w-16,h-16); g.lineWidth=1.5; g.strokeRect(16,16,w-32,h-32);
  var ex=70; if(emblem) emblem(g,ex,h/2,46,fg); g.fillStyle=fg; g.textAlign='center'; g.textBaseline='middle'; g.font='900 46px '+FONT; g.fillText(name,w/2+38,h/2-12,w-170); g.font='700 20px '+FONT; g.fillText(sub,w/2+38,h/2+36,w-170); }); }
var EMB={
 cc:function(g,x,y,r,c){ g.strokeStyle=c; g.lineWidth=9; [-1,1].forEach(function(sd){ g.beginPath(); g.arc(x+sd*r*0.32,y,r*0.62,sd<0?0.35*PI:-0.65*PI,sd<0?1.65*PI:0.65*PI,sd>0); g.stroke(); }); },
 lv:function(g,x,y,r,c){ g.fillStyle=c; g.font='900 40px serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('LV',x,y); g.beginPath(); for(var i=0;i<8;i++){ var a=i*PI/4, rr=i%2?r*0.18:r*0.3; g.lineTo(x+Math.cos(a)*rr,y+r*0.95+Math.sin(a)*rr*0.8); } g.fill(); },
 cd:function(g,x,y,r,c){ g.fillStyle=c; g.font='italic 900 44px serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('CD',x,y); },
 clover:function(g,x,y,r,c){ g.strokeStyle=c; g.lineWidth=4; [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ g.beginPath(); g.arc(x+q[0]*r*0.45,y+q[1]*r*0.45,r*0.42,0,7); g.stroke(); }); },
 cart:function(g,x,y,r,c){ g.strokeStyle=c; g.lineWidth=4; g.beginPath(); g.arc(x-r*0.35,y+r*0.35,r*0.35,0,7); g.arc(x+r*0.6,y+r*0.35,r*0.28,0,7); g.stroke(); g.strokeRect(x-r*0.7,y-r*0.5,r*1.4,r*0.55); g.beginPath(); g.moveTo(x-r*0.9,y-r*0.5); g.lineTo(x+r*1.0,y-r*0.9); g.stroke(); },
 star:function(g,x,y,r,c){ g.fillStyle=c; g.beginPath(); for(var i=0;i<10;i++){ var a=-PI/2+i*PI/5, rr=i%2?r*0.42:r; g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr); } g.closePath(); g.fill(); },
 mono:function(g,x,y,r,c){ g.strokeStyle=c; g.lineWidth=5; g.beginPath(); g.arc(x,y,r,0,7); g.stroke(); g.fillStyle=c; g.font='900 40px serif'; g.textAlign='center'; g.fillText('R·A',x,y+1); },
 clock:function(g,x,y,r,c){ g.strokeStyle=c; g.lineWidth=5; g.beginPath(); g.arc(x,y,r,0,7); g.stroke(); g.lineWidth=4; g.beginPath(); g.moveTo(x,y); g.lineTo(x,y-r*0.7); g.moveTo(x,y); g.lineTo(x+r*0.5,y+r*0.2); g.stroke(); },
 rose:function(g,x,y,r,c){ g.strokeStyle=c; g.lineWidth=4; for(var i=0;i<3;i++){ g.beginPath(); g.arc(x,y,r*(0.35+i*0.3),i*1.2,i*1.2+5); g.stroke(); } },
 heel:function(g,x,y,r,c){ g.strokeStyle=c; g.lineWidth=8; g.lineCap='round'; g.beginPath(); g.moveTo(x-r,y-r*0.6); g.lineTo(x-r*0.4,y+r*0.5); g.lineTo(x+r,y+r*0.5); g.moveTo(x-r*0.4,y+r*0.5); g.lineTo(x-r*0.5,y+r); g.stroke(); },
 glasses:function(g,x,y,r,c){ g.fillStyle=c; g.beginPath(); g.ellipse(x-r*0.55,y,r*0.5,r*0.38,0,0,7); g.ellipse(x+r*0.55,y,r*0.5,r*0.38,0,0,7); g.fill(); g.fillRect(x-r*0.1,y-4,r*0.2,5); },
 crown:function(g,x,y,r,c){ g.fillStyle=c; g.beginPath(); g.moveTo(x-r,y+r*0.6); g.lineTo(x-r,y-r*0.4); g.lineTo(x-r*0.45,y+r*0.1); g.lineTo(x,y-r*0.7); g.lineTo(x+r*0.45,y+r*0.1); g.lineTo(x+r,y-r*0.4); g.lineTo(x+r,y+r*0.6); g.closePath(); g.fill(); },
 ring:function(g,x,y,r,c){ g.strokeStyle=c; g.lineWidth=7; g.beginPath(); g.arc(x,y+r*0.25,r*0.7,0,7); g.stroke(); g.fillStyle=c; g.beginPath(); g.moveTo(x,y-r*0.95); g.lineTo(x+r*0.35,y-r*0.55); g.lineTo(x,y-r*0.2); g.lineTo(x-r*0.35,y-r*0.55); g.closePath(); g.fill(); },
 heart:function(g,x,y,r,c){ g.fillStyle=c; g.beginPath(); g.moveTo(x,y+r*0.8); g.bezierCurveTo(x-r*1.3,y-r*0.1,x-r*0.5,y-r*1.1,x,y-r*0.35); g.bezierCurveTo(x+r*0.5,y-r*1.1,x+r*1.3,y-r*0.1,x,y+r*0.8); g.fill(); },
 pendant:function(g,x,y,r,c){ g.strokeStyle=c; g.lineWidth=3; g.beginPath(); g.arc(x,y-r*0.2,r*0.9,0.15*PI,0.85*PI); g.stroke(); g.fillStyle=c; g.beginPath(); g.moveTo(x,y+r*0.25); g.quadraticCurveTo(x+r*0.5,y+r*0.7,x,y+r); g.quadraticCurveTo(x-r*0.5,y+r*0.7,x,y+r*0.25); g.fill(); },
 drop:function(g,x,y,r,c){ g.fillStyle=c; [-1,1].forEach(function(s){ g.beginPath(); g.arc(x+s*r*0.5,y-r*0.45,4,0,7); g.fill(); g.beginPath(); g.moveTo(x+s*r*0.5,y-r*0.3); g.quadraticCurveTo(x+s*r*0.95,y+r*0.5,x+s*r*0.5,y+r*0.9); g.quadraticCurveTo(x+s*r*0.05,y+r*0.5,x+s*r*0.5,y-r*0.3); g.fill(); }); },
 gem:function(g,x,y,r,c){ g.strokeStyle=c; g.lineWidth=4; g.beginPath(); g.moveTo(x-r,y-r*0.2); g.lineTo(x-r*0.55,y-r*0.7); g.lineTo(x+r*0.55,y-r*0.7); g.lineTo(x+r,y-r*0.2); g.lineTo(x,y+r*0.85); g.closePath(); g.moveTo(x-r,y-r*0.2); g.lineTo(x+r,y-r*0.2); g.stroke(); },
 pearl:function(g,x,y,r,c){ g.fillStyle=c; for(var i=0;i<5;i++){ g.beginPath(); g.arc(x-r*0.9+i*r*0.45,y+Math.sin(i*PI/4)*r*0.5-r*0.2,r*0.2,0,7); g.fill(); } },
 gold:function(g,x,y,r,c){ g.fillStyle=c; g.beginPath(); g.moveTo(x-r,y+r*0.5); g.lineTo(x-r*0.6,y-r*0.4); g.lineTo(x+r*0.6,y-r*0.4); g.lineTo(x+r,y+r*0.5); g.closePath(); g.fill(); g.fillStyle='rgba(255,255,255,.45)'; g.fillRect(x-r*0.45,y-r*0.2,r*0.9,r*0.14); },
 tower:function(g,x,y,r,c){ g.fillStyle=c; g.fillRect(x-r*0.3,y-r,r*0.6,r*2); g.fillRect(x-r*0.7,y-r*0.2,r*0.4,r*1.2); g.fillRect(x+r*0.3,y,r*0.4,r) }
};

/* ── 공통 외관: 로고 간판 · 기둥 · 레드카펫 · 조명 ── */
function common(g,B,o){ var hw=B.hw, hd=B.hd, H=B.H;
  var BM=window.BRANDMARK, tex=(BM&&o.bk&&BM.has(o.bk))?BM.tex(o.bk,'sign',1024,320):logoTex(o.name,o.sub,o.bg,o.fg,EMB[o.emb]); planeTex(g,tex,Math.min(2*hw+0.4,5.4),1.7,0,2.9,hd+0.06,0);   // 로고 간판
  box(g,Math.min(2*hw+0.5,5.6),0.12,0.35,o.trim,0,2.02,hd+0.18); box(g,Math.min(2*hw+0.5,5.6),0.12,0.35,o.trim,0,3.78,hd+0.18);                 // 간판 테두리
  [-1,1].forEach(function(s){ cyl(g,0.12,0.14,3.7,o.trim,s*(hw-0.1),1.85,hd+0.45,12); sph(g,0.17,o.trim,s*(hw-0.1),3.75,hd+0.45); box(g,0.34,0.14,0.34,o.trim,s*(hw-0.1),0.07,hd+0.45); });  // 기둥
  box(g,1.3,0.03,3.2,o.carpet,0,0.05,hd+2.0);                                                                                                  // 카펫
  [-1,1].forEach(function(s){ for(var i=0;i<3;i++){ cyl(g,0.05,0.05,0.7,o.trim,s*0.95,0.35,hd+1.0+i*1.0,8); sph(g,0.09,o.trim,s*0.95,0.75,hd+1.0+i*1.0); } box(g,0.03,0.03,2.0,o.trim,s*0.95,0.68,hd+2.0); });   // 줄 기둥
  var lamp=GLOW(0xfff0c8,0.9); [-1,1].forEach(function(s){ add(g,new T.SphereGeometry(0.13,10,8),lamp,s*(hw-0.1),3.98,hd+0.45); }); }

/* ── 측면·후면 장식: 브랜드 패턴 패널 · 창 조명 · 지붕 난간/조명 띠 · 정면 클래딩 ── */
function sides(g,B,o,bhw,bhd){ var H=B.H, pat=cv(256,256,function(c,w,h){ c.fillStyle=o.bg; c.fillRect(0,0,w,h); c.strokeStyle=o.fg; c.globalAlpha=0.35; c.lineWidth=2; for(var i=-4;i<8;i++){ c.beginPath(); c.moveTo(i*40,0); c.lineTo(i*40+h,h); c.stroke(); c.beginPath(); c.moveTo(i*40+h,0); c.lineTo(i*40,h); c.stroke(); } c.globalAlpha=0.7; c.fillStyle=o.fg; c.font='900 30px serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText((o.name||'').charAt(0),64,64); c.fillText((o.name||'').charAt(0),192,192); }); if(window.BRANDMARK&&o.bk&&BRANDMARK.has(o.bk)){ pat=BRANDMARK.pat(o.bk).clone(); pat.needsUpdate=true; } pat.wrapS=pat.wrapT=T.RepeatWrapping; pat.repeat.set(2,1.5);
  var pm=new T.MeshBasicMaterial({map:pat}); function panel(w,h,x,y,z,ry){ var m=new T.Mesh(new T.PlaneGeometry(w,h),pm); m.position.set(x,y,z); m.rotation.y=ry; g.add(m); }
  var ph=Math.min(H*0.55,2.4), ex=o.ext||[bhw,bhw,bhd]; [-1,1].forEach(function(sd){ panel(2*bhd-0.6,ph,sd*(ex[sd>0?0:1]+0.04),ph/2+0.3,0,sd*PI/2); });  panel(2*bhw-0.6,ph,0,ph/2+0.3,-(ex[2]+0.04),PI);   /* ex: 실제 외벽까지(건물 메시 레이캐스트) — REG 상자보다 벽이 바깥이면 패널이 벽 속에 묻혀 안 보였다 */
  // 창 조명(측면 쇼윈도)
  var wl=GLOW(0xfff0c8,0.8); [-1,1].forEach(function(sd){ for(var k=-1;k<=1;k+=1){ var w=box(g,0.04,0.7,0.8,wl,sd*(bhw+0.06),H*0.55,k*(bhd*0.55)); } });
  // 지붕 난간 + 조명 띠
  var rim=GLOW(o.trim,0.6); box(g,2*bhw+0.3,0.1,0.1,rim,0,H+0.05,bhd+0.1); box(g,2*bhw+0.3,0.1,0.1,rim,0,H+0.05,-bhd-0.1); [-1,1].forEach(function(sd){ box(g,0.1,0.1,2*bhd+0.3,rim,sd*(bhw+0.1),H+0.05,0); });
  for(var i=-3;i<=3;i++){ box(g,0.05,0.35,0.05,o.trim,i*(bhw*0.3),H+0.22,bhd+0.1); box(g,0.05,0.35,0.05,o.trim,i*(bhw*0.3),H+0.22,-bhd-0.1); }
  box(g,2*bhw+0.3,0.05,0.05,o.trim,0,H+0.42,bhd+0.1); box(g,2*bhw+0.3,0.05,0.05,o.trim,0,H+0.42,-bhd-0.1);
  // 정면 클래딩(문 위 얇은 패널 두 장)
  [-1,1].forEach(function(sd){ var cl=box(g,Math.max(0.3,bhw-0.9),H*0.5,0.05,pm,sd*(bhw*0.5+0.45),H*0.3+0.9,B.hd-0.02); }); }

/* ── 상점별 상징 조형물 (로컬 좌표: 문 방향이 +z, 지붕 높이 H) ── */
var ART={
 lux_1:function(g,B){ // 샤넬: 흑백 줄무늬 차양 + 맞물린 C 조형물
   var H=B.H, hw=B.hw, hd=B.hd; for(var i=0;i<8;i++){ var x=-hw+0.15+i*((2*hw-0.3)/7); box(g,(2*hw-0.3)/8,0.1,1.3,i%2?0xf4f4f0:0x232328,x,2.0-0.12,hd+0.65).rotation.x=0.35; }
   var cc=new T.Group(); cc.position.set(0,H+1.7,0); g.add(cc); [-1,1].forEach(function(sd){ var gm=new T.TorusGeometry(1.0,0.2,10,32,PI*1.5); var m=new T.Mesh(gm,GLOW(0xf4f0e8,0.35)); m.position.x=sd*0.5; m.rotation.z=sd<0?PI*0.25:-PI*1.25; cc.add(m); }); anim.push(function(t){ cc.rotation.y=Math.sin(t*0.6)*0.5; });
   cyl(g,0.12,0.12,1.2,0xc9a640,0,H+0.5,0,8); },
 lux_2:function(g,B){ // 루이비통: 모노그램 체커 패널 + 지붕 위 거대한 트렁크
   var H=B.H, hw=B.hw, hd=B.hd; var pat=cv(128,128,function(c,w,h){ c.fillStyle='#6b4226'; c.fillRect(0,0,w,h); c.fillStyle='#c9a15a'; c.font='900 38px serif'; c.textAlign='center'; c.textBaseline='middle'; for(var y=0;y<2;y++) for(var x=0;x<2;x++){ c.fillText(['L','V','◆','✦'][(x+y*2)%4],x*64+32,y*64+32); } }); if(window.BRANDMARK){ pat=BRANDMARK.pat('lv').clone(); pat.needsUpdate=true; } pat.wrapS=pat.wrapT=T.RepeatWrapping; pat.repeat.set(4,3);
   [-1,1].forEach(function(s){ var p=new T.Mesh(new T.PlaneGeometry(1.2,H*0.7),new T.MeshBasicMaterial({map:pat})); p.position.set(s*(hw-0.55),H*0.4,hd+0.04); g.add(p); });
   var tr=new T.Group(); tr.position.set(0,H+0.6,0); g.add(tr); box(tr,2.6,1.0,1.4,0x6b4226,0,0,0); box(tr,2.7,0.12,1.5,0xc9a640,0,0.52,0); [-1,1].forEach(function(s){ box(tr,0.12,1.05,1.5,0xc9a640,s*0.9,0,0); }); box(tr,0.3,0.25,0.12,0xf0d060,0,0.1,0.75); torus(tr,0.32,0.05,0xc9a640,0,0.78,0,PI/2,0,0); },
 lux_3:function(g,B){ // 롤렉스: 건물 정면 거대한 시계 (실제로 시간이 감)
   var H=B.H, hd=B.hd; var face=cv(256,256,function(c,w,h){ c.fillStyle='#f6f1e0'; c.beginPath(); c.arc(128,128,124,0,7); c.fill(); c.strokeStyle='#1d3a2e'; c.lineWidth=8; c.stroke(); c.fillStyle='#1d3a2e'; for(var i=0;i<12;i++){ var a=i*PI/6; c.fillRect(128+Math.sin(a)*100-4,128-Math.cos(a)*100-9,8,i%3?14:20); } });
   var cl=new T.Group(); cl.position.set(0,H+1.5,hd-0.3); g.add(cl); cyl(cl,1.5,1.5,0.35,0xc9a640,0,0,0,32).rotation.x=PI/2; planeTex(cl,face,2.8,2.8,0,0,0.19,0); var hh=box(cl,0.1,0.8,0.05,0x1d3a2e,0,0.4,0.22), mm=box(cl,0.07,1.15,0.05,0x1d3a2e,0,0.57,0.25); hh.geometry.translate(0,0.4,0); mm.geometry.translate(0,0.57,0); hh.position.y=0; mm.position.y=0;
   sph(cl,0.1,0xc9a640,0,0,0.28); anim.push(function(t){ var d=new Date(), m=d.getMinutes()+d.getSeconds()/60, h=(d.getHours()%12)+m/60; mm.rotation.z=-m/60*PI*2; hh.rotation.z=-h/12*PI*2; }); box(g,B.hw*2,1.2,0.5,0x1d3a2e,0,H+0.6,hd-0.2); },
 lux_4:function(g,B){ // 디올: 지붕 위 거대한 향수병
   var H=B.H; var bt=new T.Group(); bt.position.set(0,H,0); g.add(bt); var gl=M(0xf4a8c0,{transparent:true,opacity:0.62,roughness:0.1}); box(bt,1.8,1.7,1.0,gl,0,0.85,0); box(bt,1.4,1.3,0.7,0xfad0dc,0,0.85,0,{transparent:true,opacity:0.5}); cyl(bt,0.28,0.28,0.35,0xc9a640,0,1.88,0,12); sph(bt,0.55,GLOW(0xd8a840,0.4),0,2.4,0); cyl(bt,0.05,0.05,0.8,0xc9a640,0.5,2.55,0,6).rotation.z=-0.9; sph(bt,0.14,0xe8506a,0.85,2.9,0);
   anim.push(function(t){ bt.rotation.y=Math.sin(t*0.6)*0.5; }); for(var i=0;i<6;i++){ var r=sph(g,0.12,GLOW(0xf4a8c0,0.5),(i-2.5)*0.5,H+3+((i*7)%3)*0.4,0.3); anim.push((function(r,i){ return function(t){ r.position.y=H+3+((i*7)%3)*0.4+Math.sin(t*1.3+i)*0.25; }; })(r,i)); } },
 lux_5:function(g,B){ // 루부탱: 붉은 밑창 하이힐 조형물
   var H=B.H; var sh=new T.Group(); sh.position.set(0,H+0.2,0); g.add(sh); var blk=0x1c1c20, red=0xd8302a;
   box(sh,1.6,0.18,0.62,red,0.2,0.1,0); box(sh,1.55,0.22,0.6,blk,0.2,0.3,0); box(sh,0.7,0.7,0.58,blk,-0.45,0.6,0).rotation.z=-0.35; box(sh,0.5,0.14,0.5,red,-0.55,0.2,0); cyl(sh,0.07,0.04,0.9,0xc9a640,-0.7,0.1+0.4,0,8).rotation.z=0.15; box(sh,0.35,0.7,0.6,blk,0.88,0.7,0).rotation.z=0.7; anim.push(function(t){ sh.rotation.y=t*0.7; }); },
 lux_6:function(g,B){ // 레이밴: 거대한 선글라스
   var H=B.H; var gg=new T.Group(); gg.position.set(0,H+1.0,B.hd-0.2); g.add(gg); [-1,1].forEach(function(s){ var l=cyl(gg,0.8,0.8,0.14,M(0x15151b,{transparent:true,opacity:0.92,roughness:0.15}),s*0.95,0,0,24); l.rotation.x=PI/2; torus(gg,0.82,0.07,0xc9a640,s*0.95,0,0.02); box(gg,0.1,0.1,1.2,0xc9a640,s*1.8,0.1,-0.5); }); box(gg,0.35,0.09,0.1,0xc9a640,0,0.15,0); },
 lux_7:function(g,B){ // 그랑 명품관: 열주 + 박공 + 유리 돔 + 깃발
   var H=B.H, hw=B.hw, hd=B.hd; for(var i=0;i<6;i++){ var x=-hw+0.5+i*((2*hw-1)/5); cyl(g,0.16,0.18,H-0.6,0xefe8d8,x,(H-0.6)/2+0.2,hd+0.7,14); } box(g,2*hw+0.8,0.35,1.3,0xe6dcc6,0,H-0.2,hd+0.6); var tri=new T.Mesh(new T.CylinderGeometry(1,1,2*hw+0.6,3),M(0xe6dcc6)); tri.rotation.set(0,0,PI/2); tri.rotation.order='ZYX'; tri.scale.set(0.55,1,1.0); tri.position.set(0,H+0.55,hd+0.6); tri.rotation.set(PI/2,0,0); tri.rotation.z=0; g.add(tri);
   var dome=new T.Mesh(new T.SphereGeometry(1.6,20,12,0,PI*2,0,PI/2),M(0xbfe0f0,{transparent:true,opacity:0.5,roughness:0.1})); dome.position.set(0,H,0); g.add(dome); torus(g,1.6,0.06,0xc9a640,0,H+0.02,0,PI/2,0,0); sph(g,0.22,GLOW(0xf0c040,0.6),0,H+1.75,0);
   [-1,1].forEach(function(s){ cyl(g,0.04,0.04,2.6,0xcfcfcf,s*(hw+0.1),H+1.3,hd,6); box(g,0.9,0.5,0.03,s>0?0xd8302a:0x232328,s*(hw+0.1)+s*0.45,H+2.3,hd); }); },
 lux_8:function(g,B){ // 티파니: 하늘색 선물상자 + 흰 리본 + 솔리테어 반지
   var H=B.H, bx=new T.Group(); bx.position.set(0,H+0.7,0); g.add(bx); var blue=M(0x81d8d0,{roughness:0.5}), wh=M(0xffffff,{roughness:0.4}); box(bx,2.8,1.4,2.0,blue,0,0,0); box(bx,0.34,1.44,2.04,wh,0,0,0); box(bx,2.84,1.44,0.34,wh,0,0,0).visible=false; box(bx,0.34,0.06,2.04,wh,0,0.72,0); for(var s=-1;s<=1;s+=2){ var lp=new T.Mesh(new T.TorusGeometry(0.34,0.09,8,16),wh); lp.position.set(s*0.36,0.95,0); lp.rotation.y=PI/2; lp.scale.set(1,1.2,1); bx.add(lp); }
   var r=new T.Group(); r.position.set(0,H+3.0,0); g.add(r); torus(r,0.9,0.12,GLOW(0xe8e8f0,0.3),0,0,0,0,0,0); var dm=new T.Mesh(new T.OctahedronGeometry(0.5),M(0xcfefff,{roughness:0.05,transparent:true,opacity:0.9})); dm.position.y=1.15; r.add(dm); anim.push(function(t){ r.rotation.y=t*0.9; dm.rotation.y=t*1.5; }); },
 lux_9:function(g,B){ // 프로포즈 반지 공방: 하트 아치 + 반지함
   var H=B.H, hh=new T.Group(); hh.position.set(0,H+1.2,0); g.add(hh); var pk=GLOW(0xf06a96,0.45); [-1,1].forEach(function(s){ sph(hh,0.78,pk,s*0.62,0.5,0); box(hh,1.0,1.0,0.7,pk,s*0.62,0.55,0).visible=false; }); var hc=cone(hh,0.0,0,pk,0,0,0); hc.visible=false; var tip=new T.Mesh(new T.ConeGeometry(1.2,1.6,4),pk); tip.rotation.set(PI,0,PI/4); tip.scale.set(1,1,0.55); tip.position.set(0,-0.55,0); hh.add(tip); anim.push(function(t){ var s=1+Math.sin(t*3)*0.06; hh.scale.set(s,s,s); });
   var bx=new T.Group(); bx.position.set(0,H+0.15,B.hd-0.9); g.add(bx); box(bx,1.0,0.4,0.8,0x7a1f3a,0,0.2,0); var lid=box(bx,1.0,0.12,0.4,0x8a2a48,0,0.45,-0.35); lid.rotation.x=-1.1; torus(bx,0.2,0.04,0xe8c050,0,0.5,0.05,PI/2,0,0); },
 lux_10:function(g,B){ // 커플링 맞춤: 맞물린 두 개의 반지
   var H=B.H, r=new T.Group(); r.position.set(0,H+1.5,0); g.add(r); var a=torus(r,0.95,0.14,GLOW(0xe8c050,0.4),-0.5,0,0,0,0.4,0), b=torus(r,0.95,0.14,GLOW(0xd8d8e0,0.3),0.5,0,0,0,-0.4,0); anim.push(function(t){ r.rotation.y=t*0.7; r.rotation.z=Math.sin(t)*0.1; }); },
 lux_11:function(g,B){ // 펜던트 하우스: 정면을 가로지르는 거대한 목걸이
   var hw=B.hw, hd=B.hd, H=B.H, n=14; for(var i=0;i<=n;i++){ var u=i/n*2-1, x=u*(hw+0.3), y=H-0.2-(1-u*u)*1.1; sph(g,0.1,GLOW(0xe8c050,0.4),x,y,hd+0.15); }
   var pd=new T.Mesh(new T.OctahedronGeometry(0.42),GLOW(0x6ad8e8,0.55)); pd.scale.set(0.8,1.4,0.5); pd.position.set(0,H-1.9,hd+0.18); g.add(pd); anim.push(function(t){ pd.rotation.y=Math.sin(t*1.2)*0.6; }); },
 lux_12:function(g,B){ // 이어 드롭: 지붕 모서리에 매달린 거대한 귀걸이
   var hw=B.hw, hd=B.hd, H=B.H; [-1,1].forEach(function(s,k){ var e=new T.Group(); e.position.set(s*(hw-0.2),H+0.4,hd-0.2); g.add(e); torus(e,0.2,0.04,0xe8c050,0,0,0,0,0,0); cyl(e,0.03,0.03,0.9,0xe8c050,0,-0.65,0,6); var dr=new T.Mesh(new T.SphereGeometry(0.4,14,12),GLOW(0xf4a8d0,0.5)); dr.scale.y=1.7; dr.position.y=-1.7; e.add(dr); anim.push(function(t){ e.rotation.z=Math.sin(t*1.5+k*2)*0.12; }); }); },
 lux_13:function(g,B){ // 블루 다이아 갤러리: 푸른 보석 + 크리스털 지붕
   var H=B.H, gm=new T.Mesh(new T.IcosahedronGeometry(1.1,0),new T.MeshStandardMaterial({color:0x3a8ae8,emissive:0x1a5ac8,emissiveIntensity:0.6,roughness:0.08,metalness:0.4,flatShading:true})); gm.position.set(0,H+1.6,0); gm.scale.y=1.2; g.add(gm); glows.push([gm.material,0.6]); anim.push(function(t){ gm.rotation.y=t*0.8; gm.rotation.x=Math.sin(t*0.5)*0.2; });
   for(var i=0;i<6;i++){ var c=new T.Mesh(new T.OctahedronGeometry(0.3),M(0xbfe6ff,{transparent:true,opacity:0.85})); c.position.set(Math.cos(i)*1.8,H+0.4+((i*5)%3)*0.2,Math.sin(i)*0.6); c.scale.y=1.6; g.add(c); } },
 lux_14:function(g,B){ // 펄 앤 펄: 진주 돔 + 진주 줄
   var H=B.H, hw=B.hw, hd=B.hd, pm=M(0xfaf4ee,{roughness:0.2}); var d=sph(g,1.3,pm,0,H+0.2,0,1,0.75,1); for(var i=0;i<=12;i++){ var u=i/12*2-1; sph(g,0.14,pm,u*(hw+0.2),H-0.3-(1-u*u)*0.9,hd+0.15); } sph(g,0.3,GLOW(0xe8e0f4,0.35),0,H-1.4,hd+0.2); },
 lux_15:function(g,B){ // 황금당: 금빛 기와 지붕 + 금괴
   var H=B.H, hw=B.hw, hd=B.hd, gold=GLOW(0xe0b030,0.35); var rf=new T.Mesh(new T.CylinderGeometry(0.4,Math.max(hw,hd)*1.35,1.2,4),gold); rf.rotation.y=PI/4; rf.position.set(0,H+0.6,0); g.add(rf); [-1,1].forEach(function(s){ cone(g,0.12,0.5,gold,s*(hw+0.5),H+0.3,hd+0.5,4); });
   var ig=new T.Group(); ig.position.set(0,H+1.7,0); g.add(ig); var t=new T.Mesh(new T.CylinderGeometry(0.55,0.9,0.55,4),gold); t.rotation.y=PI/4; t.scale.set(1.5,1,0.8); ig.add(t); anim.push(function(tm){ ig.rotation.y=tm*0.6; }); },
 lux_16:function(g,B){ // 에르메스: 오렌지 박스 타워 + 갈색 리본
   var H=B.H, hw=B.hw, hd=B.hd; box(g,2*hw-0.6,5.5,2*hd-0.6,M(0xf37a22,{roughness:0.5}),0,H+2.75,0); box(g,0.5,5.52,2*hd-0.58,M(0x5a2a10),0,H+2.75,0); for(var i=0;i<5;i++) box(g,2*hw-0.5,0.08,2*hd-0.5,GLOW(0x7a3a10,0.3),0,H+0.7+i*1.1,0); },
 lux_17:function(g,B){ // 까르띠에: 크리스털 프리즘 타워
   var H=B.H; var cr=new T.Mesh(new T.CylinderGeometry(0.6,1.4,5,6),new T.MeshStandardMaterial({color:0xbfe6ff,emissive:0x6aa8e8,emissiveIntensity:0.45,transparent:true,opacity:0.82,roughness:0.05,metalness:0.3,flatShading:true})); cr.position.set(0,H+2.5,0); g.add(cr); glows.push([cr.material,0.45]); anim.push(function(t){ cr.rotation.y=t*0.4; }); var tip=cone(g,0.6,1.2,M(0xe8f6ff),0,H+5.6,0,6); }
};

/* ── 진열장(쇼케이스): 입구 양옆에 유리 진열장 + 대표 상품 (가게 종류별) ── */
var BAGC={lux_1:[0x15151a,'chanel'],lux_2:[0x6b4226,'lv'],lux_7:[0x6a1a2a,'galleria'],lux_16:[0xf37a22,'hermes']};
function mk2(g,key,hex,w,h,x,y,z,rx){ var BM=window.BRANDMARK; if(!BM||!BM.has(key)) return; var t=BM.patch(key,hex); if(!t) return; var m=planeTex(g,t,w,h,x,y,z,0); if(rx) m.rotation.x=rx; }
function item(g,kind,y,id){ var key=BMK[id], gold=M(0xe0b030,{roughness:0.3,metalness:0.4});
  if(kind==='dress'){ cyl(g,0.04,0.05,0.5,0xdddddd,0,y+0.25,0,6); cone(g,0.28,0.6,0xb0203a,0,y+0.55,0,14); sph(g,0.1,0xf4e8e0,0,y+0.95,0); }
  else if(kind==='bag'){ var bc=(BAGC[id]||[0x6b4226])[0]; box(g,0.46,0.32,0.2,bc,0,y+0.18,0); if(window.BRANDMARK&&key==='lv'){ var pt=BRANDMARK.pat('lv').clone(); pt.needsUpdate=true; pt.wrapS=pt.wrapT=T.RepeatWrapping; pt.repeat.set(2,1.4); planeTex(g,pt,0.44,0.3,0,y+0.18,0.102); } else mk2(g,key,bc,0.2,0.2,0,y+0.22,0.102); torus(g,0.13,0.025,gold,0,y+0.42,0); box(g,0.12,0.08,0.03,gold,0,y+0.26,0.11); }
  else if(kind==='watch'){ mk2(g,key,0xf6f1e0,0.16,0.16,0,y+0.3,0.026); torus(g,0.15,0.04,gold,0,y+0.3,0); cyl(g,0.12,0.12,0.04,0xf6f1e0,0,y+0.3,0,20).rotation.x=PI/2; box(g,0.1,0.4,0.03,0x1d3a2e,0,y+0.3,-0.02); }
  else if(kind==='perfume'){ mk2(g,key,0xf4a8c0,0.2,0.2,0,y+0.22,0.095); box(g,0.3,0.4,0.18,0xf4a8c0,0,y+0.22,0,{transparent:true,opacity:0.7}); cyl(g,0.06,0.06,0.1,gold,0,y+0.47,0,8); sph(g,0.05,0xe8506a,0.18,y+0.5,0); }
  else if(kind==='shoe'){ box(g,0.5,0.1,0.18,0xd8302a,0,y+0.08,0); box(g,0.48,0.14,0.17,0x1c1c20,0,y+0.18,0); box(g,0.22,0.3,0.17,0x1c1c20,-0.15,y+0.3,0).rotation.z=-0.4; cyl(g,0.025,0.015,0.32,gold,-0.22,y+0.17,0,6); }
  else if(kind==='glasses'){ [-1,1].forEach(function(sd){ cyl(g,0.12,0.12,0.03,0x15151b,sd*0.14,y+0.28,0,16).rotation.x=PI/2; }); box(g,0.08,0.02,0.02,gold,0,y+0.3,0); }
  else if(kind==='ring'){ torus(g,0.12,0.025,gold,0,y+0.18,0,0,0,0); var d=new T.Mesh(new T.OctahedronGeometry(0.07),M(0xcfefff,{roughness:0.05})); d.position.set(0,y+0.34,0); g.add(d); anim.push(function(t){ d.rotation.y=t*2; }); }
  else if(kind==='necklace'){ for(var i=0;i<=8;i++){ var u=i/8*2-1; sph(g,0.03,gold,u*0.24,y+0.5-(1-u*u)*0.2,0); } var p=new T.Mesh(new T.OctahedronGeometry(0.08),M(0x6ad8e8)); p.position.set(0,y+0.2,0); p.scale.y=1.5; g.add(p); }
  else if(kind==='earring'){ [-1,1].forEach(function(sd){ cyl(g,0.012,0.012,0.2,gold,sd*0.12,y+0.45,0,5); var dr=sph(g,0.07,M(0xf4a8d0),sd*0.12,y+0.28,0,1,1.6,1); }); }
  else if(kind==='diamond'){ var gm=new T.Mesh(new T.IcosahedronGeometry(0.17,0),new T.MeshStandardMaterial({color:0x3a8ae8,emissive:0x1a5ac8,emissiveIntensity:0.5,flatShading:true,roughness:0.1})); gm.position.set(0,y+0.28,0); g.add(gm); anim.push(function(t){ gm.rotation.y=t*1.2; }); }
  else if(kind==='pearl'){ for(var j=0;j<4;j++) sph(g,0.09,M(0xfaf4ee,{roughness:0.2}),-0.15+j*0.1,y+0.12+(j%2)*0.1,0); }
  else if(kind==='gold'){ var t=new T.Mesh(new T.CylinderGeometry(0.1,0.17,0.12,4),M(0xe0b030,{metalness:0.5,roughness:0.25})); t.rotation.y=PI/4; t.scale.set(1.6,1,0.8); t.position.y=y+0.1; g.add(t); var t2=t.clone(); t2.position.set(0.05,y+0.22,0); t2.scale.set(1.3,1,0.7); g.add(t2); } }
var JB={ring:1,necklace:1,earring:1,diamond:1,pearl:1,gold:1};
var KIND={ lux_1:'bag',lux_2:'bag',lux_3:'watch',lux_4:'perfume',lux_5:'shoe',lux_6:'glasses',lux_7:'bag',lux_8:'ring',lux_9:'ring',lux_10:'ring',lux_11:'necklace',lux_12:'earring',lux_13:'diamond',lux_14:'pearl',lux_15:'gold',lux_16:'bag',lux_17:'diamond' };
function vitrines(g,B,id){ var F=B.hd, kind=KIND[id]||'ring'; [-1,1].forEach(function(sd){ var v=new T.Group(); v.position.set(sd*(Math.min(B.hw,3)+0.2)*0.78,0,F+1.2); g.add(v); box(v,0.95,0.55,0.55,0x232328,0,0.28,0); box(v,0.98,0.04,0.58,0xc9a640,0,0.57,0);
    box(v,0.9,1.0,0.5,0xbfe6f4,0,1.1,0,{transparent:true,opacity:0.22,roughness:0.05}); [-1,1].forEach(function(a){ [-1,1].forEach(function(b){ box(v,0.04,1.0,0.04,0xc9a640,a*0.45,1.1,b*0.25); }); }); box(v,0.98,0.04,0.58,0xc9a640,0,1.62,0);
    var sp=GLOW(0xfff4d0,0.8); add(v,new T.SphereGeometry(0.06,8,6),sp,0,1.55,0); var it=new T.Group(); it.position.set(0,0.6,0); v.add(it); item(it,kind,0,id); if(JB[kind]&&BMK[id]&&STYLE[id]){ var bxc=parseInt(STYLE[id][1].slice(1),16)||0x222222; box(it,0.16,0.1,0.16,bxc,0.3,0.05,0); mk2(it,BMK[id],bxc,0.13,0.13,0.3,0.102,0,-PI/2); } try{ COL.circle(g.position.x+Math.sin(g.rotation.y)*(F+1.2)+Math.cos(g.rotation.y)*sd*(Math.min(B.hw,3)+0.2)*0.78,g.position.z+Math.cos(g.rotation.y)*(F+1.2)-Math.sin(g.rotation.y)*sd*(Math.min(B.hw,3)+0.2)*0.78,0.5); }catch(e){} }); }
/* ── 도어맨 ── */
function doorman(g,B){ var F=B.hd, d=new T.Group(); d.position.set(1.15,0,F+0.5); d.rotation.y=-0.3; g.add(d); cyl(d,0.15,0.2,0.75,0x1c1c26,0,0.55,0,10); sph(d,0.14,0xf0c8a0,0,1.13,0); cyl(d,0.15,0.16,0.07,0x1c1c26,0,1.28,0,12); box(d,0.2,0.02,0.1,0x1c1c26,0,1.26,0.14); box(d,0.05,0.45,0.05,0x1c1c26,-0.23,0.7,0); box(d,0.05,0.45,0.05,0x1c1c26,0.23,0.7,0); box(d,0.1,0.18,0.02,0xc9a640,0,0.7,0.2); cyl(d,0.07,0.08,0.45,0x14141a,-0.1,0.2,0,8); cyl(d,0.07,0.08,0.45,0x14141a,0.1,0.2,0,8); anim.push(function(t){ d.position.y=Math.sin(t*1.5)*0.01; }); try{ COL.circle(g.position.x+Math.sin(g.rotation.y)*(F+0.5)+Math.cos(g.rotation.y)*1.15,g.position.z+Math.cos(g.rotation.y)*(F+0.5)-Math.sin(g.rotation.y)*1.15,0.3); }catch(e){} }
var BMK={lux_1:'chanel',lux_2:'lv',lux_3:'rolex',lux_4:'dior',lux_5:'louboutin',lux_6:'rayban',lux_7:'galleria',lux_8:'tiffanyco',lux_9:'debeers',lux_10:'pandorab',lux_11:'vca',lux_12:'bvlgari',lux_13:'hw',lux_14:'mikimoto',lux_15:'ctf',lux_16:'hermes',lux_17:'cartier'};
var STYLE={ // 상호별 로고 간판 정보: [부제, 배경, 글자색, 장식색, 카펫, 엠블럼]
 lux_1:['CHANEL','#0f0f12','#ffffff',0xf4f4f0,0x111114,'cc'], lux_2:['LOUIS VUITTON','#6b4226','#e8c878',0xc9a15a,0x3a1a10,'lv'],
 lux_3:['ROLEX','#0b4a2e','#f2d36a',0xc9a640,0x0b4a2e,'crown'], lux_4:['Dior','#e4e6ea','#16161a',0x9a9ea8,0x3a3a44,'cd'],
 lux_5:['Christian Louboutin','#d8202a','#ffffff',0x1c1c20,0x1c1c20,'heel'], lux_6:['Ray-Ban','#c8102e','#ffffff',0x1c1c20,0x1c1c20,'glasses'],
 lux_7:['GALLERIA','#f4efe6','#6a1a2a',0xc9a640,0x8a1a2a,'crown'], lux_8:['TIFFANY & CO.','#81d8d0','#ffffff',0xffffff,0x4aa89e,'gem'],
 lux_9:['De Beers','#14141a','#efe4c0',0xe0c070,0x2a2a32,'gem'], lux_10:['PANDORA','#f6efe8','#3a3a3a',0xd6a58a,0xd6a58a,'heart'],
 lux_11:['Van Cleef & Arpels','#0e4a3e','#f2d878',0xe0c060,0x0e3a30,'clover'], lux_12:['BVLGARI','#111114','#e0bc66',0xe0bc66,0x2a2a2a,'ring'],
 lux_13:['HARRY WINSTON','#0f2448','#cfe8ff',0xcfe8ff,0x1a3a7a,'gem'], lux_14:['MIKIMOTO','#f4f0ec','#5a4a5a',0xcfc6d0,0x8a7a8a,'pearl'],
 lux_15:['周大福 CHOW TAI FOOK','#a21e18','#f6d060',0xe0b030,0x7a1a14,'gold'], lux_16:['HERMÈS','#f37a22','#ffffff',0xffffff,0x7a3a10,'cart'], lux_17:['Cartier','#a01c2c','#f2d878',0xe0c060,0x6a1220,'gem'] };

/* 문 방향은 늦은 회전 패스(layout_roads)가 끝난 뒤에야 확정되므로, 장식(로고 간판·카펫·좌우후면 패널)은 첫 프레임들이 지난 뒤(update n=14)에 현재 문 방향으로 짓는다 */
function mkAll(G,root){
  var bk=G.scene.children.find(function(c){ return c.name==='bld_kit'; }), rc=new T.Raycaster(), made=0; if(bk) bk.updateMatrixWorld(true);
  (window.BLD_REG||[]).forEach(function(B){ if(!/^lux_\d+$/.test(B.id)||!B.door) return; var st=STYLE[B.id], art=ART[B.id]; if(!st||!art) return;
    var H=4.5; try{ if(bk){ rc.set(new T.Vector3(B.x,40,B.z),new T.Vector3(0,-1,0)); var h=rc.intersectObject(bk,true); if(h[0]) H=h[0].point.y; } }catch(e){}
    var fx=B.door.x-B.x, fz=B.door.z-B.z, ang=Math.atan2(fx,fz), alongX=Math.abs(fx)>Math.abs(fz), lhw=alongX?B.hd:B.hw, lhd=alongX?B.hw:B.hd, g=new T.Group(); g.position.set(B.x,gy(B.x,B.z),B.z); g.rotation.y=ang; root.add(g);
    var ca0=Math.cos(ang), sa0=Math.sin(ang), ext=[lhw,lhw,lhd]; try{ if(bk){ [[1,0],[-1,0],[0,-1]].forEach(function(lv,ix){ var wxv=lv[0]*ca0+lv[1]*sa0, wzv=-lv[0]*sa0+lv[1]*ca0, far=14; rc.set(new T.Vector3(B.x+wxv*far,1.2,B.z+wzv*far),new T.Vector3(-wxv,0,-wzv)); var hh=rc.intersectObject(bk,true); if(hh.length){ var off=far-hh[0].distance; if(off>0.5&&off<Math.max(B.hw,B.hd)+2.5) ext[ix]=off; } }); } }catch(e){}
    var o={bk:BMK[B.id],ext:ext,name:st[0],sub:B.name,bg:st[1],fg:st[2],trim:st[3],carpet:st[4],emb:st[5]}, info={hw:lhw,hd:Math.hypot(fx,fz)+0.1,H:H};   // 정면 기준면 = 문 앞(건물 외벽보다 살짝 앞)
    try{ common(g,info,o); art(g,info); sides(g,info,o,lhw,lhd); vitrines(g,info,B.id); doorman(g,info); made++;
      try{ (window.SIGN_REG||[]).forEach(function(r){ var m=r.m; if(!m||m.userData.luxLow||!m.parent) return; var wp=new T.Vector3(); m.getWorldPosition(wp); if(Math.abs(wp.y-2.2)<.05&&Math.hypot(wp.x-B.door.x,wp.z-B.door.z)<.7){ m.position.y-=1.15; m.userData.luxLow=1; } else if(wp.y>3.5&&Math.hypot(wp.x-B.door.x,wp.z-B.door.z)<1.6&&!m.userData.luxLow){ m.visible=false; m.userData.luxLow=2; r.hid=1; } }); }catch(e){}   /* 지붕 위 일반 간판은 브랜드 조형물에 가려지므로 숨김(브랜드 로고 간판이 대신함) */   /* 문 안내판이 차양 뒤에 가려지지 않게 낮춤 */
      var ca=Math.cos(ang), sa=Math.sin(ang); function lc(lx,lz,r){ try{ COL.circle(B.x+lx*ca+lz*sa,B.z-lx*sa+lz*ca,r); }catch(e){} }
      [-1,1].forEach(function(sd){ lc(sd*(lhw-0.1),info.hd+0.35,0.26); var vx=sd*(Math.min(lhw,3)+0.2)*0.78; lc(vx-0.25,info.hd+1.2,0.38); lc(vx+0.25,info.hd+1.2,0.38); }); }catch(e){ console.warn('[luxury_ext] '+B.id,e); } });
  window.__luxExt={made:made}; }
G3.register('luxury_ext',{ build:function(G){ var root=new T.Group(); root.name='luxury_ext'; G.scene.add(root); this._r=root; this._n=0; },

 update:function(dt,G){ if(!this._made){ if(++this._n<14) return; this._made=1; try{ mkAll(G,this._r); }catch(e){ console.warn('[luxury_ext]',e); } } if(!this._fx){ this._fx=1; try{ window.BLDVAR&&BLDVAR.fixDup(); }catch(e){} } if(!this._r) return; var hub=G.state().MODE==='hub'; this._r.visible=hub; if(!hub) return; var t=performance.now()/1000, n=G.night(), k=0.4+1.1*Math.max(0,Math.min(1,(n-0.2)/0.5));
  for(var i=0;i<anim.length;i++) anim[i](t); for(i=0;i<glows.length;i++) glows[i][0].emissiveIntensity=glows[i][1]*k; }
});
})();
