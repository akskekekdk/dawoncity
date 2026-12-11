/* wings.js — 모든 방(RoomKit.shell 사용)을 앞쪽(카메라 쪽)으로 넓힌다.
 *  기존 방(깊이 5.2, z -1.4~3.8)은 그대로 두고, 앞쪽에 깊이 2.6짜리 "현관 라운지"(z -4.0~-1.4)를 붙인다.
 *  라운지는 방마다 다른(색 시드) 가구·창문·그림·조명으로 자동 구성. 출구는 라운지 맨 앞으로 이동.
 *  플레이어 이동 한계는 index.html updateRoom3, 카메라 후퇴는 engine.js 가 window.ROOM_WIDE[roomId] 로 처리.
 */
(function(){
'use strict';
var RK=window.RoomKit, T=window.THREE||(window.G3&&G3.THREE);
if(!RK||!RK.shell||!T) return;
var WINGS=window.WINGS={}; window.ROOM_WIDE=window.ROOM_WIDE||{};
var orig=RK.shell, WALL_X=2.78, WING=2.42, DOOR0=0.35, DOOR1=2.25;
WINGS.WALL_X=WALL_X;

function mat(c,o){ return RK.mat(c,o||{roughness:0.9}); }
function bx(g,w,h,d,c,x,y,z,o){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c,o)); m.position.set(x,y,z); g.add(m); return m; }
function cyl(g,rt,rb,h,c,x,y,z){ var m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,12),mat(c)); m.position.set(x,y,z); g.add(m); return m; }
function sph(g,r,c,x,y,z,sx,sy,sz){ var m=new T.Mesh(new T.SphereGeometry(r,10,8),mat(c)); m.position.set(x,y,z); m.scale.set(sx||1,sy||1,sz||1); g.add(m); return m; }
function emi(c,i){ var m=G3.mat(c,{roughness:0.5}); m.emissive=new T.Color(c); m.emissiveIntensity=i; return m; }
function rng(seed){ var s=seed>>>0; return function(){ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }
function shade(c,k){ var r=(c>>16&255)*k, g=(c>>8&255)*k, b=(c&255)*k; r=Math.max(0,Math.min(255,r)); g=Math.max(0,Math.min(255,g)); b=Math.max(0,Math.min(255,b)); return (r<<16)|(g<<8)|b; }

/* ───────── 가구 ───────── */
var BOOK=[0xc8553a,0x4a78b0,0xe0b040,0x5a9a6a,0x8a5ab0,0xe8e0d0,0x3a3a48,0xd8805a];
function shelf(g,x,z,ry,w,r,col){ var u=new T.Group(); u.position.set(x,0,z); u.rotation.y=ry; g.add(u);
  bx(u,w,1.9,0.34,col,0,0.95,0); for(var s=0;s<4;s++){ bx(u,w-0.1,0.04,0.3,shade(col,1.25),0,0.35+s*0.45,0.02);
    var cx=-w/2+0.12; while(cx<w/2-0.12){ var bw=0.06+r()*0.08, bh=0.22+r()*0.14; bx(u,bw,bh,0.22,BOOK[(r()*BOOK.length)|0],cx+bw/2,0.37+s*0.45+bh/2,-0.04); cx+=bw+0.012; } } return u; }
function table(g,x,z,col,rr){ var u=new T.Group(); u.position.set(x,0,z); g.add(u); cyl(u,rr,rr,0.06,col,0,0.62,0); cyl(u,0.05,0.05,0.6,shade(col,0.7),0,0.3,0); cyl(u,rr*0.55,rr*0.55,0.03,shade(col,0.75),0,0.02,0);
  for(var i=0;i<3;i++){ var a=i*2.1+x; var s=new T.Group(); s.position.set(Math.cos(a)*(rr+0.25),0,Math.sin(a)*(rr+0.25)); u.add(s); cyl(s,0.15,0.15,0.05,shade(col,1.1),0,0.38,0); cyl(s,0.03,0.03,0.36,0x6a5a4a,0,0.19,0); }
  var cup=cyl(u,0.05,0.04,0.09,0xf4f0e8,0.1,0.69,0.1); return u; }
function sofa(g,x,z,ry,col){ var u=new T.Group(); u.position.set(x,0,z); u.rotation.y=ry; g.add(u); bx(u,1.5,0.4,0.7,col,0,0.2,0); bx(u,1.5,0.5,0.18,shade(col,0.88),0,0.55,0.26); bx(u,0.16,0.3,0.7,shade(col,0.88),-0.67,0.45,0); bx(u,0.16,0.3,0.7,shade(col,0.88),0.67,0.45,0);
  bx(u,0.4,0.28,0.1,shade(col,1.3),-0.35,0.5,0.1).rotation.z=0.2; return u; }
function plantP(g,x,z,s){ var u=new T.Group(); u.position.set(x,0,z); g.add(u); cyl(u,0.2*s,0.15*s,0.3*s,0xc98a5a,0,0.15*s,0); for(var i=0;i<6;i++){ var l=sph(u,0.16*s,[0x5a9a5a,0x6aaa6a,0x4a8a4a][i%3],Math.sin(i)*0.1*s,(0.45+(i%3)*0.16)*s,Math.cos(i)*0.1*s,0.5,1.3,0.4); l.rotation.z=Math.sin(i*1.7)*0.4; } return u; }
function lamp(g,x,z,wc){ var u=new T.Group(); u.position.set(x,0,z); g.add(u); cyl(u,0.1,0.12,0.05,0x4a3a2a,0,0.03,0); cyl(u,0.02,0.02,1.4,0x4a3a2a,0,0.72,0); var sh=new T.Mesh(new T.CylinderGeometry(0.16,0.24,0.28,12),emi(0xffe8b8,0.9)); sh.position.y=1.5; u.add(sh); return u; }
function windowP(g,x,y,z,ry,w,h){ var u=new T.Group(); u.position.set(x,y,z); u.rotation.y=ry||0; g.add(u); bx(u,w+0.14,h+0.14,0.06,0xf4f0e8,0,0,0); var gl=new T.Mesh(new T.PlaneGeometry(w,h),emi(0xbfe0f8,0.55)); gl.position.z=-0.04; gl.rotation.y=PI; u.add(gl); bx(u,0.04,h,0.02,0xf4f0e8,0,0,-0.045); bx(u,w,0.04,0.02,0xf4f0e8,0,0,-0.045); return u; }
var PI=Math.PI;
function painting(g,x,y,z,ry,w,h,r){ var u=new T.Group(); u.position.set(x,y,z); u.rotation.y=ry; g.add(u); bx(u,w+0.1,h+0.1,0.05,0x8a6a44,0,0,0); var cols=[0x8ac0e8,0xf0c880,0x9ad0a0,0xf0a0b0,0xc0a8e8]; var base=cols[(r()*cols.length)|0]; bx(u,w,h,0.02,base,0,0,-0.03); bx(u,w*0.9,h*0.3,0.02,shade(base,0.8),0,-h*0.28,-0.04); sph(u,0.09,0xffe8a0,w*0.2,h*0.2,-0.05,1,1,0.2); return u; }
function crate(g,x,z,s,col){ var u=new T.Group(); u.position.set(x,0,z); g.add(u); bx(u,0.5*s,0.4*s,0.5*s,col,0,0.2*s,0); bx(u,0.52*s,0.05*s,0.52*s,shade(col,0.7),0,0.4*s,0); return u; }
function bench(g,x,z,ry,col){ var u=new T.Group(); u.position.set(x,0,z); u.rotation.y=ry; g.add(u); bx(u,1.1,0.08,0.4,col,0,0.42,0); [-0.45,0.45].forEach(function(s){ bx(u,0.06,0.4,0.36,shade(col,0.7),s,0.2,0); }); for(var i=0;i<3;i++) bx(u,0.2+i*0.0,0.14,0.22,BOOK[(i+x*3|0)&7],-0.3+i*0.3,0.55,0); return u; }
function display(g,x,z,r,col){ var u=new T.Group(); u.position.set(x,0,z); g.add(u); bx(u,1.2,0.7,0.6,col,0,0.35,0); bx(u,1.25,0.04,0.65,shade(col,1.25),0,0.72,0); for(var i=0;i<5;i++){ var c=BOOK[(r()*BOOK.length)|0]; if(i%2) sph(u,0.09,c,-0.45+i*0.22,0.83,0,1,1,1); else bx(u,0.14,0.16,0.14,c,-0.45+i*0.22,0.82,0); } return u; }

/* ───────── 현관 라운지 ───────── */
function buildFoyer(g,fc,wc,opt,r,floorMat,wallMat,sideMat){
  var W=new T.Group(); g.add(W); var Z0=-1.4, FD=2.6, zc=Z0-FD/2;
  var floor=new T.Mesh(new T.PlaneGeometry(5.6,FD+0.02),floorMat); floor.rotation.x=-PI/2; floor.position.set(0,0,zc); W.add(floor);
  [-1,1].forEach(function(sd){ var w=new T.Mesh(new T.BoxGeometry(0.16,2.9,FD),sideMat); w.position.set(sd*WALL_X,1.45,zc); W.add(w); });
  var base=opt.base||0xd8cbb6; [-1,1].forEach(function(sd){ bx(W,0.2,0.18,FD,base,sd*(WALL_X-0.08),0.09,zc); });
  var l=new T.PointLight(0xfff0d8,0.8,8,1.5); l.position.set(0,2.4,zc); W.add(l);
  var rug=[0xe8b0b8,0xa8c8e0,0xd8c890,0xb8d8b0][(r()*4)|0]; bx(W,2.4,0.02,1.6,rug,0,0.015,zc); bx(W,2.5,0.02,0.1,shade(rug,0.8),0,0.02,zc+0.85); bx(W,2.5,0.02,0.1,shade(rug,0.8),0,0.02,zc-0.85);
  if(opt.foyer==='cave'||opt.foyer==='sea'){   // 테마 라운지(동굴: 수정·종유석·버섯 / 바다: 수조 벤치·산호)
    var cave=opt.foyer==='cave', cols=cave?[0x7ad8ff,0xc88aff,0x7affc0,0xff8ac8]:[0xff8a7a,0xffc84a,0x8affd0,0xc88aff];
    for(var i=0;i<9;i++){ var sd=i%2?1:-1, px=sd*(0.7+r()*1.7), pz=Z0-0.25-r()*(FD-0.6), c=cols[(r()*4)|0], h=0.35+r()*0.55;
      if(cave){ var cr=new T.Mesh(new T.CylinderGeometry(0,0.09+r()*0.06,h,6),emi(c,0.9)); cr.position.set(px,h/2,pz); cr.rotation.z=(r()-0.5)*0.4; W.add(cr); if(i%3===0){ var pl=new T.PointLight(c,0.45,3,1.5); pl.position.set(px,0.5,pz); W.add(pl); } }
      else { var co=new T.Mesh(new T.CylinderGeometry(0.05,0.12,h,7),emi(c,0.35)); co.position.set(px,h/2,pz); W.add(co); sph(W,0.12,c,px,h+0.05,pz,1,0.8,1); } }
    for(i=0;i<3;i++){ var sd2=i%2?1:-1; if(cave){ cyl(W,0,0.25,1.0,0x5a5560,sd2*(WALL_X-0.4),0.5,zc+(i-1)*0.8); } else bench(W,sd2*(WALL_X-0.45),zc+(i-1)*0.85,sd2>0?-PI/2:PI/2,0x2a6a9a); }
    if(cave){ [-1,1].forEach(function(sd){ sph(W,0.1,0x6affc8,sd*1.4,0.1,Z0-0.5,1,0.7,1).material=emi(0x6affc8,0.9); }); }
    return W; }
  var layouts=[(r()*4)|0,(r()*4)|0];
  [-1,1].forEach(function(sd,k){ var lay=layouts[k], xs=sd*(WALL_X-0.55), ry=sd>0?-PI/2:PI/2, zA=zc+0.65, zB=zc-0.65;
    windowP(W,sd*(WALL_X-0.1),1.55,zc,sd>0?-PI/2:PI/2,0.9,1.0);
    if(lay===0){ shelf(W,sd*(WALL_X-0.25),zA+0.05,ry,1.1,r,0x8a6a44); shelf(W,sd*(WALL_X-0.25),zB-0.05,ry,1.1,r,0x7a5a38); }
    else if(lay===1){ sofa(W,sd*(WALL_X-0.55),zc,ry,[0xd08a7a,0x7aa0c8,0x9ac08a,0xd8b068][(r()*4)|0]); plantP(W,sd*(WALL_X-0.4),zA+0.6,1.1); lamp(W,sd*(WALL_X-0.4),zB-0.5,wc); }
    else if(lay===2){ display(W,sd*(WALL_X-0.65),zA,r,0xa88a64); display(W,sd*(WALL_X-0.65),zB,r,0xb89a74); painting(W,sd*(WALL_X-0.1),2.2,zc+1.0,ry,0.8,0.6,r); }
    else { bench(W,sd*(WALL_X-0.4),zc,ry,0xb08a58); crate(W,sd*(WALL_X-0.45),zA+0.5,1.0,0xc9a070); plantP(W,sd*(WALL_X-0.4),zB-0.5,1.0); }
  });
  table(W,0,zc-0.1,0xc9a070,0.36); lamp(W,1.0,Z0-0.4,wc); plantP(W,-1.0,Z0-0.35,1.1);
  // 입구 매트 + 안내
  bx(W,1.4,0.02,0.7,0x8a6a58,0,0.02,Z0-FD+0.55);
  return W; }

/* ───────── shell 래핑 ───────── */
RK.shell=function(fc,wc,opt){
  var g=orig.apply(this,arguments); opt=opt||{};
  try{
    var floor=null, sideMat=null, wallMat=null;
    g.children.forEach(function(m){ var gm=m.geometry; if(!gm) return;
      if(gm.type==='PlaneGeometry'&&!floor&&Math.abs(gm.parameters.width-5.6)<0.01) floor=m;
      if(gm.type==='BoxGeometry'&&Math.abs(gm.parameters.width-0.16)<0.01&&Math.abs(gm.parameters.depth-5.2)<0.01) sideMat=m.material;
      if(gm.type==='BoxGeometry'&&Math.abs(gm.parameters.width-5.6)<0.01&&Math.abs(gm.parameters.height-2.9)<0.01) wallMat=m.material; });
    if(!floor||!sideMat) return g;
    var r=rng((fc*31+wc*17)>>>0);
    buildFoyer(g,fc,wc,opt,r,floor.material,wallMat||sideMat,sideMat);
    g.userData.wings=true;
  }catch(e){ console.warn('[wings]',e); }
  return g; };
WINGS.has=function(o){ if(!o) return false; if(o.userData&&o.userData.wings) return true; var ch=o.children||[]; for(var i=0;i<ch.length;i++){ if(ch[i].userData&&ch[i].userData.wings) return true; if(ch[i].type==='Group'&&ch[i].children.length&&WINGS.has(ch[i])) return true; } return false; };
WINGS.MINZ=-3.6;
})();
