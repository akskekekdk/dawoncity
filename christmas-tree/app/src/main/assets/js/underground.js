/* underground.js — 동굴 · 해저터널 (입구는 마을 바깥, 안은 여러 방)
 *  ① 수정 동굴(cave_crystal)  : 광장 → 지하 호수(__back) → 수정 심장실(__up)
 *  ② 옛 광산 동굴(cave_mine)  : 갱도 입구 → 지하 물길(__back) → 박쥐 굴(__up)
 *  ③ 해저터널(tunnel_sea)      : 입구 홀 → 유리 터널(__back) → 전망 돔(__up)   — 바다 가장자리에 입구
 *  입구는 땅이 비어 있는 곳을 찾아 자동 배치(건물·물·비탈 피함). 방은 입장 시 1회 생성되고 XKIT 키트를 재사용한다.
 */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL) return;
window.ROOM_BUILDERS=window.ROOM_BUILDERS||{}; window.ROOM_PORTALS=window.ROOM_PORTALS||{}; window.ROOM_META=window.ROOM_META||{}; window.STORIES=window.STORIES||{};
window.WORLD_RESERVE=window.WORLD_RESERVE||[]; window.BLD_REG=window.BLD_REG||[];
var R=window.ROOM_BUILDERS;
function GHf(x,z){ return window.GH?GH(x,z):0; }
function K(){ var X=window.XKIT; X.init(window.G3); return X; }
function rnd(s){ var a=s; return function(){ a=(a*1664525+1013904223)>>>0; return a/4294967296; }; }
function hexs(c){ return '#'+('000000'+c.toString(16)).slice(-6); }

/* ───────── 입구 정의 ───────── */
var DEF=[
 {id:'cave_crystal',name:'수정 동굴',sub:'CRYSTAL CAVE · 빛나는 보석의 방',anchor:[26,14],at:[86,8],kind:'cave',rock:0x7a7480,glow:0x7ad8ff,sg:['#1a2a48','#9ae8ff']},
 {id:'cave_mine',name:'옛 광산 동굴',sub:'OLD MINE · 갱도와 박쥐',anchor:[-36,200],kind:'cave',rock:0x8a7a62,glow:0xffc060,sg:['#3a2a18','#ffd890']},
 {id:'tunnel_sea',name:'해저터널',sub:'SEA TUNNEL · 바다 밑을 걸어요',anchor:null,kind:'tunnel',rock:0xb8c4cc,glow:0x66d0ff,sg:['#0e3a5a','#bff0ff']}
];
window.UG_ENTRANCES=DEF;

function roadGap(x,z){ var m=99; (window.ROADS2||[]).concat(window.ROADS||[]).forEach(function(q){ for(var i=0;i<q.pts.length;i++){ var p=q.pts[i], dx=p[0]-x, dz=p[1]-z; if(dx>24||dx<-24||dz>24||dz<-24) continue; m=Math.min(m,Math.hypot(dx,dz)-q.w/2); } }); return m; }   // 차도 가장자리까지
function free(x,z,r){ if(roadGap(x,z)<5.5) return false; var q=COL.resolve(x,z,r); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.05) return false; if(COL.inWater(x,z)) return false;
  var h=GHf(x,z); for(var a=0;a<8;a++){ var px=x+Math.cos(a*PI/4)*r, pz=z+Math.sin(a*PI/4)*r; if(COL.inWater(px,pz)) return false; if(Math.abs(GHf(px,pz)-h)>0.9) return false; }
  var T0=G3.state().TOWN; if(x<T0.minX+6||x>T0.maxX-6||z<T0.minZ+6||z>T0.maxZ-6) return false; if(window.LAYOUT&&LAYOUT.near(x,z+1,2.4,1.6)) return false; return true; }
function findSpot(ax,az){ for(var rad=0;rad<=110;rad+=2.5) for(var k=0;k<(rad?16:1);k++){ var an=k/16*PI*2+rad*0.3, x=ax+Math.cos(an)*rad, z=az+Math.sin(an)*rad; if(free(x,z,4.2)&&!(Math.abs(x+60)<9&&z>232&&z<306)) return [x,z]; } return null; }
function findCoast(){ // 바다(물) 가장자리 중 땅이 넓은 곳
  var best=null; for(var z=6;z<=120&&!best;z+=6) for(var x=10;x<=66;x+=1){ if(!COL.inWater(x+2.5,z)&&!COL.inWater(x+4,z)) continue; if(COL.inWater(x,z)) break; if(free(x-3,z,4.2)){ best=[x-3,z]; break; } }
  return best; }

/* ───────── 외관 ───────── */
function mat(c,o){ return G3.mat(c,o||{roughness:0.95}); }
function ext(d,x,z){
  var g=new T.Group(), rk=mat(d.rock), rk2=mat(d.rock-0x101010>0?d.rock-0x101010:d.rock), rr=rnd(x*13+z*7|0), y0=GHf(x,z);
  g.position.set(x,y0,z);
  if(d.kind==='cave'&&window.CAVEMOUTH){ CAVEMOUTH(g,/mine/.test(d.id)?'mine':'crystal',/mine/.test(d.id)?27:26,d.rock); }
  else if(d.kind==='cave'){
    // 바위 언덕 + 아치형 입구
    for(var i=0;i<16;i++){ var a=rr()*PI+PI*0.0, s=0.9+rr()*1.5, m=new T.Mesh(new T.DodecahedronGeometry(s,0),i%3?rk:rk2); var ang=i/16*PI*1.1-0.05*PI; m.position.set(Math.cos(ang)*(2.3+rr()*0.9),s*0.55+rr()*1.8,Math.abs(Math.sin(ang))*(1.8+rr()*0.8)); m.rotation.set(rr()*3,rr()*3,rr()*3); g.add(m); }
    var top=new T.Mesh(new T.DodecahedronGeometry(2.6,0),rk); top.position.set(0,2.4,1.6); top.scale.set(1.3,1,1); g.add(top);
    var hole=new T.Mesh(new T.CircleGeometry(1.05,20,0,PI),new T.MeshBasicMaterial({color:0x05050a,side:T.DoubleSide})); hole.position.set(0,0.6,-0.6); g.add(hole);
    var sq=new T.Mesh(new T.PlaneGeometry(2.1,1.2),new T.MeshBasicMaterial({color:0x05050a,side:T.DoubleSide})); sq.position.set(0,0.6,-0.6); g.add(sq);
    [-1,1].forEach(function(s){ var p=new T.Mesh(new T.BoxGeometry(0.34,1.5,0.4),mat(0x6a4a2e)); p.position.set(s*1.12,0.75,-0.55); g.add(p); }); var bm=new T.Mesh(new T.BoxGeometry(2.8,0.34,0.4),mat(0x6a4a2e)); bm.position.set(0,1.6,-0.55); g.add(bm);
    var gl=new T.Mesh(new T.SphereGeometry(0.16,8,6),new T.MeshBasicMaterial({color:d.glow})); gl.position.set(0,0.9,-0.4); g.add(gl);
    for(i=0;i<4;i++){ var cr=new T.Mesh(new T.ConeGeometry(0.16,0.7,5),new T.MeshBasicMaterial({color:d.glow})); cr.position.set(-2.4+i*1.6+(rr()-0.5)*0.4,0.35,-0.9-rr()*0.5); cr.rotation.z=(rr()-0.5)*0.5; g.add(cr); }
  } else {
    // 해저터널: 콘크리트 반원 + 푸른 유리관이 바다로 이어짐
    var cc=mat(0xc8d0d8,{roughness:0.7}), arch=new T.Mesh(new T.CylinderGeometry(2.0,2.0,3.4,20,1,true,0,PI),new T.MeshStandardMaterial({color:0xaab6c0,side:T.DoubleSide,roughness:0.6})); arch.rotation.set(PI/2,0,PI/2); arch.position.set(0,0,1.2); g.add(arch);
    var wall=new T.Mesh(new T.BoxGeometry(5.2,2.6,0.5),cc); wall.position.set(0,1.3,-0.3); g.add(wall);
    var dk=new T.Mesh(new T.PlaneGeometry(2.0,1.9),new T.MeshBasicMaterial({color:0x04223a,side:T.DoubleSide})); dk.position.set(0,0.95,-0.6); g.add(dk);
    var tube=new T.Mesh(new T.CylinderGeometry(1.4,1.4,8,16,1,true,0,PI),new T.MeshStandardMaterial({color:0x66d0ff,transparent:true,opacity:0.35,side:T.DoubleSide,emissive:0x2a8ac0,emissiveIntensity:0.5})); tube.rotation.set(PI/2,0,PI/2); tube.position.set(0,0.05,5.6); g.add(tube);
    for(i=0;i<5;i++){ var lt=new T.Mesh(new T.SphereGeometry(0.1,8,6),new T.MeshBasicMaterial({color:0xbff0ff})); lt.position.set(-2.1+i*1.05,2.7,-0.6); g.add(lt); } }
  // 간판
  var cv=document.createElement('canvas'); cv.width=512; cv.height=150; var c=cv.getContext('2d'); c.fillStyle=d.sg[0]; c.fillRect(0,0,512,150); c.strokeStyle=d.sg[1]; c.lineWidth=8; c.strokeRect(5,5,502,140);
  c.fillStyle=d.sg[1]; c.textAlign='center'; c.textBaseline='middle'; c.font='900 62px "Noto Sans KR",system-ui,sans-serif'; c.fillText(d.name,256,60); c.font='700 26px "Noto Sans KR",system-ui,sans-serif'; c.fillText(d.sub.split('·')[0].trim(),256,118);
  var tx=new T.CanvasTexture(cv), sg=new T.Mesh(new T.PlaneGeometry(2.6,0.76),G3.curveMat(new T.MeshBasicMaterial({map:tx}))); sg.position.set(0,d.kind==='cave'?(window.CAVEMOUTH?2.86:2.15):3.1,d.kind==='cave'&&window.CAVEMOUTH?-1.04:-0.78); sg.rotation.y=PI; g.add(sg);
  return g; }

/* ───────── 방 공통 도우미 ───────── */
function titleBoard(g,X,main,sub,bg,col){ X.board(g,3.3,.62,[[main,.5,'#fff','900'],[sub,.3,col,'700']],{bg:bg,bd:col},0,2.52,3.56,PI); }
function crystal(X,g,x,z,c,h,ph,list){ var u=X.grp(g,x,0,z), n=3+((x*7+z*3)|0)%3; for(var i=0;i<n;i++){ var hh=(h||0.7)*(0.6+i*0.28%0.9), m=X.M(X.CYLG(0,0.1+0.03*i,hh,6),X.EMI(c,c,0.9),u,(i-n/2)*0.13,hh/2,(i%2)*0.1); m.rotation.z=(i-n/2)*0.18; m.rotation.x=(i%2?0.1:-0.1); }
  X.es(u,0.07,0xffffff,0,0.04,0,1); var l=X.light(u,c,0.55,0,0.5,0,3.2); if(list) list.push({l:l,ph:ph||0}); return u; }
function stalag(X,g,x,z,s,c){ var u=X.grp(g,x,0,z); X.M(X.CYLG(0,0.16*s,0.9*s,7),X.MAT(c||0x5a5560),u,0,0.45*s,0); X.M(X.CYLG(0,0.1*s,0.55*s,6),X.MAT((c||0x5a5560)+0x080808),u,0.16*s,0.27*s,0.06); return u; }
function mush(X,g,x,z,c,s){ var u=X.grp(g,x,0,z); X.M(X.CYLG(0.03*s,0.04*s,0.16*s,6),X.MAT(0xe8e0d0),u,0,0.08*s,0); var cap=X.sp(u,0.1*s,c,0,0.18*s,0,1,0.6,1,{}); cap.material=X.EMI(c,c,0.8); return u; }
function fish(X,g,col,s){ var u=X.grp(g,0,0,0); var b=X.sp(u,0.16*s,col,0,0,0,1.6,0.8,0.5); X.M(X.CYLG(0,0.1*s,0.2*s,4),X.MAT(col),u,-0.27*s,0,0).rotation.z=PI/2; X.es(u,0.025*s,0x101010,0.15*s,0.04*s,0.07*s,0.1); return u; }
function bat(X,g){ var u=X.grp(g,0,0,0); X.sp(u,0.05,0x2a2230,0,0,0,1,1.2,1); var l=X.grp(u,-0.03,0,0), r=X.grp(u,0.03,0,0); X.bx(l,0.24,0.01,0.1,0x3a2f44,-0.12,0,0); X.bx(r,0.24,0.01,0.1,0x3a2f44,0.12,0,0); u.userData.l=l; u.userData.r=r; return u; }
function npcs(X,list){ return list.map(function(n,i){ var o=Object.assign({},X.PRE[n.k]||X.PRE.student,n.o||{}); return {g:X.person(o),label:n.n,sub:n.s,lines:n.l,sp:.3+(i%3)*.06,x:-.9+i*.9,z:1.0+(i%2)*.5,ph:i,col:n.c||'#ffe0a0'}; }); }

/* 방 생성기: spec = {f,w,b,r,L, title, sub, decor(X,g,anim), npcs, up:{t}, back:{t}, isSub} */
function mkRoom(spec){
  return function(G3b,Kit){
    var X=K(), g=new T.Group(), anim=[], pulse=[];
    g.add(Kit.shell(spec.f,spec.w,{side:spec.w,base:spec.b,rug:spec.r,foyer:spec.sea?'sea':'cave'})); X.light(g,spec.L,.85,0,2.4,1.6,9);
    var bd=new T.Mesh(new T.SphereGeometry(45,16,10),new T.MeshBasicMaterial({color:spec.sea?0x03263e:0x05060d,side:T.BackSide,fog:false})); bd.position.set(0,2,1); g.add(bd);   // 지하는 하늘이 보이지 않게
    titleBoard(g,X,spec.title,spec.sub,hexs(spec.b),hexs(spec.L));
    if(spec.decor) spec.decor(X,g,anim,G3b);
    if(spec.up) X.stairs(g,-2.0,2.25,0xc8a070,'▲ '+spec.up.t,pulse);
    if(spec.back) X.door(g,1,1.9,0x9a7040,'◀ '+spec.back.t,pulse);
    if(spec.isSub){ var ex=X.M(X.CYLG(.4,.4,.03,20),X.EMI(0xffe08a,0xffd060,.7),g,0,.02,-.05); ex.scale.set(1.2,1,1.2); var fl=X.tag('▼ 아래로 나가기',null,'#9ae0ff'); fl.position.set(0,.55,-.05); fl.scale.set(.95,.27,1); g.add(fl); }
    var crowd=X.crowd(g,npcs(X,spec.npcs||[]),{x0:-1.3,x1:1.3,z0:.55,z1:2.0,obs:spec.obs||[]});
    var pf=X.pulser(pulse), t=0;
    g.userData.update=function(dt){ dt=dt||.016; t+=dt; crowd(dt); pf(dt); for(var i=0;i<anim.length;i++) anim[i](t,dt); };
    return g; }; }

/* ═══════════ 수정 동굴 ═══════════ */
var CRY=[0x7ad8ff,0xc88aff,0x7affc0,0xff8ac8];
var SPECS={
 cave_crystal:{ f:0x3a3640,w:0x2a2630,b:0x1a1822,r:0x24202e,L:0x9ad8ff,title:'수정 동굴',sub:'CRYSTAL CAVE · 빛나는 보석의 방',
  decor:function(X,g,anim){ var lights=[];
    [[-2.2,3.0],[-1.5,3.35],[0.2,3.4],[1.6,3.3],[2.3,2.4],[-2.3,1.4],[2.35,0.9],[0.9,0.1]].forEach(function(p,i){ crystal(X,g,p[0],p[1],CRY[i%4],0.55+(i%3)*0.3,i,lights); });
    [[-1.0,3.2],[0.9,3.0],[2.0,2.9],[-2.2,2.4]].forEach(function(p,i){ stalag(X,g,p[0],p[1],0.8+i*0.2); });
    [[-1.7,0.3],[1.5,1.2],[-0.6,2.8]].forEach(function(p,i){ mush(X,g,p[0],p[1],[0x6affc8,0xff8ad8,0x8ac8ff][i],1.3); });
    // 중앙 웅덩이
    var pl=X.M(X.CYLG(.9,.9,.03,24),X.EMI(0x2a7ac8,0x1a5aa0,.55),g,0.2,.03,1.6); pl.scale.set(1.2,1,0.8); pl.material.transparent=true; pl.material.opacity=.8;
    anim.push(function(t){ for(var i=0;i<lights.length;i++){ lights[i].l.intensity=.45+Math.sin(t*1.6+lights[i].ph*1.7)*.2; } pl.scale.x=1.2+Math.sin(t*1.3)*.03; });
    // 박쥐 2마리
    for(var b=0;b<3;b++){ (function(b){ var bt=bat(X,g); g.add(bt); anim.push(function(t){ var a=t*0.9+b*2.1; bt.position.set(Math.sin(a)*1.9,2.0+Math.sin(a*2.2)*0.3,2.2+Math.cos(a*0.8)*1.0); bt.rotation.y=-a+PI/2; var f=Math.sin(t*12+b)*0.7; bt.userData.l.rotation.z=f; bt.userData.r.rotation.z=-f; }); })(b); }
    // 물방울
    var dr=X.es(g,.025,0x9ad8ff,-1.0,2.8,3.0,.9); anim.push(function(t){ var u=(t*0.7)%1; dr.position.y=2.8-u*2.7; dr.visible=u<0.97; }); },
  npcs:[{n:'지질학자 석영',s:'탐사대',k:'scholar',l:['이 수정은 천 년에 1cm씩 자라요','소리 내지 마요, 박쥐가 깨요','헬멧은 꼭 쓰세요!']},{n:'탐험가 루미',s:'동굴 마니아',k:'traveler',l:['어둠 속에서 더 반짝여요','저 안쪽 호수가 진짜예요']}],
  up:{t:'수정 심장실'}, back:{t:'지하 호수'} },
 'cave_crystal__back':{ f:0x1a2a44,w:0x141e34,b:0x0e1424,r:0x1a3a6a,L:0x7ac8ff,title:'수정 동굴 · 지하 호수',sub:'UNDERGROUND LAKE · 잔잔한 어둠',isSub:true,
  decor:function(X,g,anim){ var lake=X.M(X.CYLG(2.0,2.0,.03,32),X.EMI(0x1a5aa8,0x1a6ac0,.55),g,0,.03,2.3); lake.scale.set(1.2,1,.85); lake.material.transparent=true; lake.material.opacity=.85;
    var jf=[]; for(var i=0;i<6;i++){ var j=X.grp(g,0,0,0); X.sp(j,.1,0xa8e8ff,0,0,0,1,.7,1,{}).material=X.EMI(0xa8e8ff,0xa8e8ff,.9); for(var k=0;k<3;k++) X.M(X.CYLG(.006,.006,.3,4),X.EMI(0xa8e8ff,0xa8e8ff,.7),j,(k-1)*.04,-.18,0); jf.push(j); }
    anim.push(function(t){ jf.forEach(function(j,i){ var a=t*.35+i*1.1; j.position.set(Math.sin(a)*1.6+(i-3)*.1,.5+Math.sin(t*1.4+i)*.15,2.3+Math.cos(a*1.3)*.9); }); });
    [[-2.2,2.9,0],[2.2,3.1,1],[-1.2,3.4,2]].forEach(function(p,i){ crystal(X,g,p[0],p[1],CRY[(i+1)%4],0.8,i); });
    // 작은 나룻배
    var bt=X.grp(g,1.3,.05,1.6); X.bx(bt,.5,.1,.9,0x8a6a44,0,.1,0); X.bx(bt,.04,.5,.04,0x6a4a2e,0,.4,.2); anim.push(function(t){ bt.position.y=.06+Math.sin(t*1.2)*.02; bt.rotation.z=Math.sin(t*.9)*.05; }); },
  npcs:[{n:'뱃사공 하늘',s:'지하 호수 사공',k:'sailor',l:['노 젓는 소리 말고는 조용하죠','호수 깊이는 아무도 몰라요']}] },
 'cave_crystal__up':{ f:0x3a2a58,w:0x2a1e44,b:0x180e2c,r:0x4a3278,L:0xd8a8ff,title:'수정 동굴 · 수정 심장실',sub:'CRYSTAL HEART · 가장 큰 보석',isSub:true,
  decor:function(X,g,anim){ var h=X.grp(g,0,0,2.3); var c=[]; for(var i=0;i<6;i++){ var m=X.M(X.CYLG(0,0.28-i*0.02,1.6-(i%3)*0.3,6),X.EMI(CRY[i%4],CRY[i%4],.85),h,Math.sin(i*1.05)*0.4,0.8-(i%3)*0.15,Math.cos(i*1.05)*0.3); m.rotation.z=Math.sin(i*1.05)*0.3; m.rotation.x=Math.cos(i*1.05)*0.25; c.push(m); }
    var l=X.light(g,0xd8a8ff,1.1,0,1.5,2.3,5); anim.push(function(t){ l.intensity=.9+Math.sin(t*1.8)*.35; h.rotation.y=Math.sin(t*.25)*.2; });
    [[-2.2,3.0],[2.2,3.0],[-2.3,1.2],[2.3,1.2]].forEach(function(p,i){ crystal(X,g,p[0],p[1],CRY[i],0.6,i); }); },
  npcs:[{n:'수정의 수호자',s:'전설',k:'hermit',l:['심장이 뛰는 소리가 들리나요?','이 방은 달빛 아래서 가장 예뻐요']}] },
 /* ═══════════ 옛 광산 ═══════════ */
 cave_mine:{ f:0x5a4a38,w:0x3a2e22,b:0x2a2018,r:0x4a3a28,L:0xffc060,title:'옛 광산 동굴',sub:'OLD MINE · 갱도와 박쥐',
  decor:function(X,g,anim){
    // 갱목 + 광차 레일
    for(var i=0;i<4;i++){ var z=0.4+i*0.85; X.bx(g,.16,1.9,.16,0x6a4a2e,-1.6,.95,z); X.bx(g,.16,1.9,.16,0x6a4a2e,1.6,.95,z); X.bx(g,3.4,.14,.16,0x6a4a2e,0,1.9,z); }
    X.bx(g,.06,.04,3.4,0x6a6a70,-.3,.03,1.8); X.bx(g,.06,.04,3.4,0x6a6a70,.3,.03,1.8); for(i=0;i<9;i++) X.bx(g,.8,.03,.08,0x4a3320,0,.02,.3+i*.38);
    var cart=X.grp(g,0,0,2.4); X.bx(cart,.7,.4,.8,0x6a6a72,0,.35,0); X.bx(cart,.62,.1,.72,0x3a3a40,0,.58,0); for(i=0;i<9;i++) X.sp(cart,.07,[0x8ac8e8,0xe8c040,0xc8c8d0][i%3],-.25+(i%3)*.25,.64,-.25+((i/3)|0)*.25,1,.8,1,{});
    [[-2.2,3.1],[2.2,3.1],[-2.3,1.5]].forEach(function(p,i){ crystal(X,g,p[0],p[1],0xffc060,0.5,i); });
    var lan=[[-1.6,1.9,0.9],[1.6,1.9,0.9],[-1.6,1.9,2.6],[1.6,1.9,2.6]]; lan.forEach(function(p,i){ var l=X.light(g,0xffb050,.55,p[0],p[1]-.2,p[2],4); X.es(g,.07,0xffd890,p[0],p[1]-.2,p[2],1); anim.push(function(t){ l.intensity=.5+Math.sin(t*7+i*2)*.12; }); });
    [[-2.2,2.6],[2.2,2.3]].forEach(function(p,i){ stalag(X,g,p[0],p[1],1+i*.3,0x6a5a44); });
    for(i=0;i<3;i++){ (function(b){ var bt=bat(X,g); g.add(bt); anim.push(function(t){ var a=t*1.0+b*2.0; bt.position.set(Math.sin(a)*1.3,2.2+Math.sin(a*2)*0.25,1.8+Math.cos(a*0.7)*0.9); bt.rotation.y=-a+PI/2; var f=Math.sin(t*13+b)*0.7; bt.userData.l.rotation.z=f; bt.userData.r.rotation.z=-f; }); })(i); } },
  npcs:[{n:'광부 돌쇠',s:'노장 광부',k:'worker',l:['곡괭이 소리가 들리면 조심해!','이 광산엔 은이 조금 나왔어','헬멧 불은 껐다 켜면 오래가']},{n:'어린 견습생',s:'견습',k:'kidb',l:['제 첫 광석이에요!','어두운 건 하나도 안 무서워요..']}],
  up:{t:'박쥐 굴'}, back:{t:'지하 물길'} },
 'cave_mine__back':{ f:0x2a3a3a,w:0x1e2a2e,b:0x121e22,r:0x1a3a46,L:0x8ae8d8,title:'옛 광산 · 지하 물길',sub:'UNDERGROUND STREAM · 졸졸졸',isSub:true,
  decor:function(X,g,anim){ var st=X.bx(g,1.2,.03,3.8,0x2a7aa8,0,.03,1.9); st.material=X.EMI(0x2a7aa8,0x1a6aa0,.55); st.material.transparent=true; st.material.opacity=.85;
    var fl=[]; for(var i=0;i<4;i++){ var f=fish(X,g,[0xf0a040,0xe8e8f0,0xf06a6a,0xa0d8f0][i],1); g.add(f); fl.push(f); }
    anim.push(function(t){ fl.forEach(function(f,i){ var u=((t*.25+i*.27)%1); f.position.set(Math.sin(t*1.3+i)*.35,.12,.2+u*3.4); f.rotation.y=PI/2-0.0; f.rotation.z=Math.sin(t*6+i)*.15; }); });
    for(i=0;i<6;i++) X.M(X.SPHG(.12+(i%3)*.05),X.MAT(0x5a5a60),g,(i%2?-1:1)*(0.9+(i%3)*.5),.1,.5+i*.6).scale.set(1,.6,1);
    [[-2.2,3.0],[2.2,2.8]].forEach(function(p,i){ crystal(X,g,p[0],p[1],0x8ae8d8,.6,i); }); mush(X,g,-1.4,1.4,0x6affc8,1.4); mush(X,g,1.5,2.2,0x8ac8ff,1.2); },
  npcs:[{n:'낚시꾼 하천',s:'지하 낚시',k:'sailor',l:['눈 없는 물고기가 잡혀요','월척이다... 라고 믿고 싶어요']}] },
 'cave_mine__up':{ f:0x3a3030,w:0x2a2020,b:0x1a1212,r:0x3a2a2a,L:0xff9a7a,title:'옛 광산 · 박쥐 굴',sub:'BAT CAVE · 천장 가득 박쥐',isSub:true,
  decor:function(X,g,anim){ for(var i=0;i<14;i++){ (function(b){ var bt=bat(X,g); g.add(bt); var hang=b<9; var hx=-2+b*0.33, hz=1.2+((b*37)%10)*0.18; anim.push(function(t){ if(hang){ bt.position.set(hx,2.5,hz); bt.rotation.x=PI; var f=Math.sin(t*0.8+b)*0.05; bt.userData.l.rotation.z=f; bt.userData.r.rotation.z=-f; } else { var a=t*1.2+b*1.4; bt.position.set(Math.sin(a)*1.9,1.9+Math.sin(a*2)*.3,2.0+Math.cos(a*.9)*1.1); bt.rotation.y=-a+PI/2; var f=Math.sin(t*13+b)*.7; bt.userData.l.rotation.z=f; bt.userData.r.rotation.z=-f; } }); })(i); }
    [[-2.2,3.0],[2.2,3.0],[-1.0,3.4],[1.2,3.4]].forEach(function(p,i){ stalag(X,g,p[0],p[1],1.1+i*.15,0x4a3a38); }); },
  npcs:[{n:'박쥐 연구가 밤이',s:'생태학자',k:'scholar',l:['박쥐는 하루에 모기 천 마리를 먹어요','쉿, 낮잠 시간이에요']}] },
 /* ═══════════ 해저터널 ═══════════ */
 tunnel_sea:{ f:0xb8c0c8,w:0x6a9ab8,b:0x2a5a7a,r:0x4a8ac0,L:0xbff0ff,sea:true,title:'해저터널 입구',sub:'SEA TUNNEL · 바다 밑으로 내려가요',
  decor:function(X,g,anim){ X.bx(g,2.2,.9,.5,0x2a5a7a,-1.2,.45,3.3); X.board(g,2.0,.5,[['매표소 · 안내',.3,'#fff','900'],['길이 480m · 수심 18m',.2,'#bff0ff','700']],{bg:'#0e3a5a',bd:'#bff0ff'},-1.2,1.2,3.5,PI);
    X.board(g,2.2,1.5,[['오늘 만날 친구들',.2,'#ffe28a','900'],['가오리 · 상어 · 해파리',.17,'#fff','700'],['쥐치 · 도미 · 바다거북',.17,'#bff0ff','700']],{bg:'#14304a',bd:'#bff0ff',glow:.2},1.5,1.6,3.5,PI);
    for(var i=0;i<5;i++){ X.es(g,.05,0xbff0ff,-2.0+i*1.0,2.2,3.4,.9); }
    var fl=[]; for(i=0;i<4;i++){ var f=fish(X,g,[0xf0a040,0x6ac8f0,0xe8e8f0,0xf0d040][i],.9); g.add(f); fl.push(f); }
    anim.push(function(t){ fl.forEach(function(f,i){ var u=((t*.12+i*.25)%1); f.position.set(-2.3+u*4.6,1.9+Math.sin(t+i)*.15,3.4-0.05); f.rotation.y=0; f.rotation.z=Math.sin(t*6+i)*.12; }); }); },
  npcs:[{n:'안내원 파랑',s:'해저터널 가이드',k:'clerk',l:['터널은 480m, 천천히 걸으세요','천장을 올려다보세요!','헤엄치는 친구들이 보일 거예요']},{n:'관람객 소라',s:'여행자',k:'traveler',l:['어서 들어가 봐요!','가오리가 진짜 커요']}],
  up:{t:'전망 돔'}, back:{t:'유리 터널'} },
 'tunnel_sea__back':{ f:0x6aa0c0,w:0x1a5a8a,b:0x0e3a5a,r:0x2a7ab0,L:0x66d0ff,sea:true,title:'해저터널 · 유리 터널',sub:'GLASS TUNNEL · 머리 위로 바다',isSub:true,
  decor:function(X,g,anim){ // 뒷벽 = 큰 수조 창
    var win=X.bx(g,5.2,2.5,.05,0x0e5a9a,0,1.45,3.55); win.material=X.EMI(0x0e5a9a,0x1a7ac8,.7);
    var rays=X.bx(g,1.2,2.5,.02,0xbff0ff,.8,1.45,3.5); rays.material=X.MAT(0xbff0ff,{transparent:true,opacity:.12});
    var sh=X.grp(g,0,0,3.45), body=X.sp(sh,.5,0x6a7a8a,0,0,0,2.4,.7,.6); X.M(X.CYLG(0,.35,.5,4),X.MAT(0x6a7a8a),sh,-1.3,0,0).rotation.z=PI/2; X.M(X.CYLG(0,.18,.35,3),X.MAT(0x6a7a8a),sh,0,.4,0); X.sp(sh,.04,0x101010,.9,.1,.28,1,1,1);
    var ray=X.grp(g,0,0,3.4); X.sp(ray,.5,0xc8a888,0,0,0,1.7,.15,1.5); X.M(X.CYLG(.01,.02,1.2,4),X.MAT(0xc8a888),ray,0,0,-.9).rotation.x=PI/2;
    var turtle=X.grp(g,0,0,3.35); X.sp(turtle,.3,0x6a8a4a,0,0,0,1.2,.5,1); X.sp(turtle,.1,0x8aaa6a,.4,0,0,1,1,1); X.sp(turtle,.1,0x6a8a4a,0,-.12,.3,1.4,.4,.6); X.sp(turtle,.1,0x6a8a4a,0,-.12,-.3,1.4,.4,.6);
    var small=[]; for(var i=0;i<14;i++){ var f=fish(X,g,[0xf0a040,0xe8e8f0,0xf06a6a,0xa0d8f0,0xf0d040][i%5],.65+(i%3)*.15); g.add(f); small.push(f); }
    var jel=[]; for(i=0;i<5;i++){ var j=X.grp(g,0,0,3.3); var bell=X.sp(j,.18,0xffa8d8,0,0,0,1,.7,1,{}); bell.material=X.EMI(0xffa8d8,0xff7ac0,.8); for(var k=0;k<4;k++) X.M(X.CYLG(.006,.006,.4,4),X.EMI(0xffa8d8,0xff7ac0,.6),j,(k-1.5)*.07,-.25,0); jel.push(j); }
    anim.push(function(t){ sh.position.set(-2.8+((t*.16)%1)*6.2,1.9+Math.sin(t*.6)*.15,3.45); ray.position.set(2.8-((t*.1+.4)%1)*5.8,1.4+Math.sin(t*.7)*.2,3.4); ray.rotation.z=Math.sin(t*2)*.08; turtle.position.set(-2.6+((t*.07+.2)%1)*5.4,.9+Math.sin(t*.8)*.1,3.35);
      small.forEach(function(f,i){ var sp=.1+(i%4)*.03, u=((t*sp+i*.17)%1), dir=i%2?1:-1; f.position.set(dir>0?-2.5+u*5:2.5-u*5,.7+(i%5)*.4+Math.sin(t*2+i)*.1,3.38); f.rotation.y=dir>0?0:PI; f.rotation.z=Math.sin(t*8+i)*.12; });
      jel.forEach(function(j,i){ j.position.set(-2.2+i*1.1+Math.sin(t*.5+i)*.25,1.1+((t*.12+i*.2)%1)*1.4,3.3); j.scale.y=1+Math.sin(t*3+i)*.1; }); }); },
  npcs:[{n:'다이버 오션',s:'수중 촬영',k:'sailor',l:['저 상어는 순해요, 진짜로요','가오리 배 쪽이 웃는 얼굴이에요']},{n:'꼬마 관람객',s:'초등학생',k:'kidb',l:['우와 거북이다!','저 해파리 만져 보고 싶어요']}] },
 'tunnel_sea__up':{ f:0xa8c0d0,w:0x2a5a8a,b:0x143a5a,r:0x6aa8d0,L:0xe0f4ff,sea:true,title:'해저터널 · 전망 돔',sub:'SEA DOME · 파도 아래 휴게실',isSub:true,
  decor:function(X,g,anim){ X.bx(g,3.4,.4,.9,0x4a7a9a,0,.2,3.1); X.bx(g,3.2,.06,.8,0xf0e8d0,0,.43,3.1); [-1.2,0,1.2].forEach(function(x,i){ X.bx(g,.5,.3,.4,[0xf0a040,0xe8e8f0,0xf06a6a][i],x,.58,3.1); });
    var bub=[]; for(var i=0;i<12;i++){ var b=X.sp(g,.05+(i%3)*.02,0xbff0ff,0,0,0,1,1,1,{transparent:true,opacity:.5}); bub.push(b); }
    anim.push(function(t){ bub.forEach(function(b,i){ var u=((t*.18+i*.083)%1); b.position.set(-2.2+(i*.4)%4.4+Math.sin(t+i)*.1,.3+u*2.6,3.4); b.material.opacity=.5*(1-u); }); }); },
  npcs:[{n:'휴게실 이모',s:'매점',k:'chef',l:['따뜻한 코코아 어때요?','터널 한 바퀴 돌고 오셨죠?']},{n:'잠든 아빠',s:'관람객',k:'sleepy',l:['쿨... 아직 터널이에요?','5분만...']}] }
};

/* ───────── 등록 ───────── */
function registerRooms(){
  DEF.forEach(function(d){
    ['','__back','__up'].forEach(function(suf){ var id=d.id+suf, sp=SPECS[id]; if(!sp) return; R[id]=mkRoom(sp); R[id]._xw=1;
      if(suf){ window.ROOM_META[id]={parent:d.id,spawn:[0,.9],backAt:suf==='__up'?[-1.35,1.5]:[1.35,1.5]}; window.STORIES[id]={t:d.name+' · '+sp.title.split('·').pop().trim(),s:(sp.npcs||[]).map(function(n){ return n.n+': “'+n.l[0]+'”'; }).join('<br>')}; } });
    var main=SPECS[d.id], ports=[];
    if(main.up) ports.push({x:-2.0,z:1.87,r:.42,to:d.id+'__up',label:main.up.t}); if(main.back) ports.push({x:2.0,z:1.9,r:.42,to:d.id+'__back',label:main.back.t});
    window.ROOM_PORTALS[d.id]=(window.ROOM_PORTALS[d.id]||[]).concat(ports);
    window.STORIES[d.id]={t:d.name,s:d.kind==='cave'?'마을 밖 산비탈에 입을 벌린 동굴. 안쪽으로 들어갈수록 빛과 소리가 달라져요.':'바닷가에서 바다 밑으로 이어진 480m 길. 머리 위로 물고기들이 헤엄쳐요.'}; }); }

var placed=[];
G3.register('underground',{
  build:function(G3b){ registerRooms(); var X=K();
    DEF.forEach(function(d){
      var p=d.at?[d.at[0],d.at[1]]:d.anchor?findSpot(d.anchor[0],d.anchor[1]):findCoast(); if(!p&&d.anchor) p=findSpot(d.anchor[0]+14,d.anchor[1]+10); if(!p&&d.anchor&&window.LAYOUT){ var ap=LAYOUT.annexSpot(2.4,1.6,'ug',d.id); if(ap) p=[ap[0],ap[1]-1]; } if(!p) return;
      var g=ext(d,p[0],p[1]); G3b.scene.add(g); placed.push({g:g,d:d,x:p[0],z:p[1]});
      var hw=2.4, hd=1.6; COL.box(p[0],p[1]+1.0,hw,hd); var dz=p[1]-1.0; COL.door({id:d.id,room:d.id,x:p[0],z:dz,r:0.6});
      window.WORLD_RESERVE.push([p[0],p[1],7]); window.BLD_REG.push({id:d.id,name:d.name,x:p[0],z:p[1]+1,hw:hw,hd:hd,door:{x:p[0],z:dz},theme:'landmark'});
      d.at=p; });
    window.UG_PLACED=placed; },
  update:function(dt,G3b){ var P=G3b.state().P; for(var i=0;i<placed.length;i++){ var o=placed[i]; o.g.visible=Math.abs(o.x-P.px)<190&&Math.abs(o.z-P.pz)<190; } }
});
})();
