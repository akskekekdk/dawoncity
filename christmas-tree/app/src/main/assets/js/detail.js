/* detail.js — 모든 지역·실내에 소품 디테일을 더하는 마감 모듈 (나무는 줄이고 대신 이것저것 채움)
 *  ① 지역 소품: 마을/광장/농장/해안/언덕마을/호수/캠퍼스/동탄/DSR/여수/산악·사막·메사·화산·계단밭 별로 어울리는 소품
 *  ② 건물 입구 디테일: 현관 매트·화분·벤치·우체통·자전거 (BLD_REG 전 건물)
 *  ③ 도로 가로등·표지 말뚝, 지역 표지판(한글), 물가 갈대·연잎·페달보트
 *  ④ 실내 디테일: 모든 ROOM_BUILDERS 방에 몰딩·걸레받이·액자·창문+커튼·벽등·선반·마루결을 자동 추가
 *  ⑤ 나비(낮)·반딧불(밤)
 *  정적 소품은 24×24 청크별 병합 메시 1개(정점색) + 발광 메시 → 드로우콜 최소, 프러스텀 컬링 동작.
 */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL) return;
var COL=window.COL;
var _s=90210; function rnd(){ _s=(_s*1664525+1013904223)>>>0; return _s/4294967296; }
function rr(a,b){ return a+(b-a)*rnd(); } function pick(a){ return a[(rnd()*a.length)|0]; }
function GHf(x,z){ return window.GH?window.GH(x,z):0; }
function hashStr(s){ var h=2166136261; for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }

/* ───────── 기본 지오메트리(저폴리) ───────── */
var GB=new T.BoxGeometry(1,1,1), GC=new T.CylinderGeometry(1,1,1,6,1), GCs=new T.CylinderGeometry(1,1,1,4,1),
    GS=new T.SphereGeometry(1,6,4), GK=new T.ConeGeometry(1,1,6,1), GT=new T.TorusGeometry(1,0.12,4,9), GO=new T.OctahedronGeometry(1,0);

/* ───────── 병합 빌더 ───────── */
function MB(){ this.p=[]; this.n=[]; this.c=[]; this.i=[]; this.cnt=0; }
var _m=new T.Matrix4(), _q=new T.Quaternion(), _e=new T.Euler(), _v=new T.Vector3(), _s3=new T.Vector3(), _n3=new T.Matrix3(), _c=new T.Color(), _p3=new T.Vector3();
MB.prototype.add=function(geo,color,m){
  var pos=geo.attributes.position, nor=geo.attributes.normal, idx=geo.index, base=this.p.length/3, k;
  _n3.getNormalMatrix(m); _c.setHex(color);
  for(k=0;k<pos.count;k++){ _v.fromBufferAttribute(pos,k).applyMatrix4(m); this.p.push(_v.x,_v.y,_v.z);
    _v.fromBufferAttribute(nor,k).applyMatrix3(_n3).normalize(); this.n.push(_v.x,_v.y,_v.z); this.c.push(_c.r,_c.g,_c.b); }
  if(idx){ for(k=0;k<idx.count;k++) this.i.push(base+idx.getX(k)); } else { for(k=0;k<pos.count;k++) this.i.push(base+k); }
  this.cnt++;
};
MB.prototype.mesh=function(mat){
  if(!this.cnt) return null;
  var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3)); g.setIndex(this.i); g.computeBoundingSphere();
  var o=new T.Mesh(g,mat); return o;
};

/* 현재 그룹 변환 + 부품 추가 API (프롭 함수들이 사용) */
var GM=new T.Matrix4(), CUR=null, GLOW=null, CH={}, UP=new T.Vector3(0,1,0);
var GLOWS={ warm:0xffd27a, red:0xff5a4a, lava:0xff7a2a, blue:0x7ad8ff, pink:0xff9ac8, green:0x9affb0, sky:0xcfe8f5 };
function chunkOf(x,z){ var k=Math.floor(x/24)+','+Math.floor(z/24); return CH[k]||(CH[k]={mb:new MB(),gl:{}}); }
function begin(x,y,z,yaw,s){ CUR=chunkOf(x,z); s=s||1; _q.setFromAxisAngle(UP,yaw||0); GM.compose(_p3.set(x,y,z),_q,_s3.set(s,s,s)); }
function put(mb,geo,col,x,y,z,sx,sy,sz,rx,ry,rz){
  _e.set(rx||0,ry||0,rz||0); _q.setFromEuler(_e); _m.compose(_p3.set(x,y,z),_q,_s3.set(sx,sy,sz)); _m.premultiply(GM); mb.add(geo,col,_m); }
function box(c,x,y,z,w,h,d,rx,ry,rz){ put(CUR.mb,GB,c,x,y,z,w,h,d,rx,ry,rz); }
function cyl(c,x,y,z,r,h,rx,ry,rz){ put(CUR.mb,GC,c,x,y,z,r,h,r,rx,ry,rz); }
function cyl5(c,x,y,z,r,h,rx,ry,rz){ put(CUR.mb,GCs,c,x,y,z,r,h,r,rx,ry,rz); }
function sph(c,x,y,z,a,b,d,rx,ry,rz){ put(CUR.mb,GS,c,x,y,z,a,b==null?a:b,d==null?a:d,rx,ry,rz); }
function cone(c,x,y,z,r,h,rx,ry,rz){ put(CUR.mb,GK,c,x,y,z,r,h,r,rx,ry,rz); }
function oct(c,x,y,z,a,b,d){ put(CUR.mb,GO,c,x,y,z,a,b==null?a:b,d==null?a:d); }
function tor(c,x,y,z,r,rx,ry,rz){ put(CUR.mb,GT,c,x,y,z,r,r,r,rx,ry,rz); }
function glb(cls,x,y,z,w,h,d){ var mb=CUR.gl[cls]||(CUR.gl[cls]=new MB()); put(mb,GB,0xffffff,x,y,z,w,h,d); }
function gls(cls,x,y,z,r){ var mb=CUR.gl[cls]||(CUR.gl[cls]=new MB()); put(mb,GS,0xffffff,x,y,z,r,r,r); }

/* ───────── 배치 조건 ───────── */
var doors=[], ROADS=window.ROADS||[], taken={};
function tk(x,z){ return Math.floor(x/1.6)+','+Math.floor(z/1.6); }
function isTaken(x,z,r){ var n=Math.ceil(r/1.6), cx=Math.floor(x/1.6), cz=Math.floor(z/1.6); for(var i=-n;i<=n;i++) for(var j=-n;j<=n;j++){ var l=taken[(cx+i)+','+(cz+j)]; if(l) for(var q=0;q<l.length;q++){ var o=l[q]; if(Math.hypot(o[0]-x,o[1]-z)<o[2]+r) return true; } } return false; }
function mark(x,z,r){ var k=tk(x,z); (taken[k]||(taken[k]=[])).push([x,z,r]); }
function roadD(x,z){ var best=99; for(var r=0;r<ROADS.length;r++){ var P=ROADS[r].pts, hw=ROADS[r].w/2;
  for(var i=0;i<P.length-1;i++){ var ax=P[i][0], az=P[i][1], bx=P[i+1][0]-ax, bz=P[i+1][1]-az, L2=bx*bx+bz*bz||1e-6, t=Math.max(0,Math.min(1,((x-ax)*bx+(z-az)*bz)/L2)), d=Math.hypot(x-ax-bx*t,z-az-bz*t)-hw; if(d<best) best=d; } } return best; }
function nearDoor(x,z,r){ for(var i=0;i<doors.length;i++){ var d=doors[i]; if(Math.hypot(d.x-x,d.z-z)<r+(d.r||1)) return true; } return false; }
var NPCSEG=[];
function lmSegs(){ NPCSEG=[]; var N=window.LM_NPC; if(!N) return; N.H.concat(N.A).forEach(function(h){ var r=h.route; if(r&&r.length>1){ for(var i=0;i<r.length;i++){ var a=r[i], b=r[(i+1)%r.length]; NPCSEG.push([a[0],a[1],b[0],b[1]]); } } else NPCSEG.push([h.x,h.z,h.x,h.z]); }); }
function nearNpc(x,z,d){ for(var i=0;i<NPCSEG.length;i++){ var s=NPCSEG[i], bx=s[2]-s[0], bz=s[3]-s[1], L2=bx*bx+bz*bz||1e-6, t=Math.max(0,Math.min(1,((x-s[0])*bx+(z-s[1])*bz)/L2)); if(Math.hypot(x-s[0]-bx*t,z-s[1]-bz*t)<d) return true; } return false; }
function free(x,z,r,o){ o=o||{}; r=r||0.35;
  if(COL.inWater(x,z)) return false;
  var q=COL.resolve(x,z,r); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.02) return false;
  if(!o.door && nearDoor(x,z,1.5)) return false;
  if(NPCSEG.length && nearNpc(x,z,1.4+r)) return false;
  if(!o.road && roadD(x,z)<(o.rm||2.4)) return false;
  if(!o.hill && GHf(x,z)>9) return false;
  if(!o.over && isTaken(x,z,r)) return false;
  return true; }
var PLACED=0, STAT={}, PREC=[];
function place(fn,x,z,yaw,s,r,o){ if(!free(x,z,r==null?0.35:r,o)) return false; var y=GHf(x,z); if(o&&o.y!=null) y+=o.y;
  begin(x,y,z,yaw==null?rr(0,PI*2):yaw,s||1); var v0=CUR.mb.p.length, _ck=CUR, _g0={}; Object.keys(_ck.gl).forEach(function(k){ _g0[k]=_ck.gl[k].p.length; }); fn(); var _pr; { var _g1={}; Object.keys(_ck.gl).forEach(function(k){ _g1[k]=[_g0[k]||0,_ck.gl[k].p.length]; }); PREC.push(_pr=[x,z,(r==null?0.35:r)*(s||1),_ck,v0/3,_ck.mb.p.length/3,_g1,0,[]]); } (STAT[fn.name||'anon']=STAT[fn.name||'anon']||[0,0]); STAT[fn.name||'anon'][0]++; STAT[fn.name||'anon'][1]+=(CUR.mb.p.length-v0)/3; mark(x,z,(r==null?0.35:r)*(s||1)); if(o&&o.col) _pr[8].push(COL.circle(x,z,o.col*(s||1))); if(o&&o.box) _pr[8].push(COL.box(x,z,o.box[0]*(s||1),o.box[1]*(s||1))); PLACED++; return true; }
function scatter(rect,n,fn,o){ o=o||{}; if(!fn.name) n=Math.max(1,Math.round(n*0.65)); var ok=0, tr=0; while(ok<n&&tr<n*14){ tr++; var x=rr(rect[0],rect[1]), z=rr(rect[2],rect[3]);
  if(o.circ){ if(Math.hypot(x-o.circ[0],z-o.circ[1])>o.circ[2]) continue; }
  if(place(fn,x,z,o.yaw,o.s?o.s():1,o.r,o)) ok++; } return ok; }

/* ═════════════ 프롭 라이브러리 ═════════════ */
var FL_PALS={ meadow:[0xe85d75,0xf7d44c,0xf5a3c7,0xffffff,0xb99be0], warm:[0xf0d86a,0xf2b48a,0xf3e7d6,0xe79ab0], cool:[0xb9a4e0,0x9ec1e8,0xf3e7d6,0xc9a8f0], alpine:[0xffffff,0x9ec1e8,0xd8e6f8], sea:[0xf5a3c7,0xf3e7d6,0xffd27a], red:[0xe85d75,0xff8a6a,0xffd27a] };
function pFlower(pal){ return function(){ var sd=(rnd()*10)|0;
  sph(0x78b866,0,0.03,0,0.36,0.06,0.32);
  for(var k=0;k<5;k++){ var a=k*2.4+sd, r=0.08+((k*37+sd*13)%10)/10*0.28, x=Math.cos(a)*r, z=Math.sin(a)*r, h=0.14+((k*13)%5)*0.035;
    if(k%3===0) cyl5(0x5f9e50,x,h/2,z,0.012,h); oct(pal[k%pal.length],x,h+0.02,z,0.065,0.05,0.065); } }; }
function pTuft(){ for(var k=0;k<4;k++){ var a=k*1.6; cone(k%2?0x7fb86a:0x6aa65a,Math.cos(a)*0.07,0.1,Math.sin(a)*0.07,0.035,0.22,Math.sin(a)*0.25,0,Math.cos(a)*0.25); } }
function pFern(){ for(var k=0;k<4;k++){ var a=k/4*PI*2; sph(0x5f9a58,Math.cos(a)*0.18,0.1,Math.sin(a)*0.18,0.07,0.025,0.2,0.5,-a+PI/2,0); } cyl5(0x4f8a48,0,0.05,0,0.03,0.1); }
function pMush(){ for(var k=0;k<3;k++){ var x=rr(-0.2,0.2), z=rr(-0.2,0.2), s=rr(0.7,1.3); cyl5(0xf3e7d6,x,0.06*s,z,0.03*s,0.12*s); sph(k%2?0xe0584a:0xd98b7a,x,0.13*s,z,0.07*s,0.04*s,0.07*s); sph(0xffffff,x+0.02*s,0.16*s,z,0.015*s,0.01*s,0.015*s); } }
function pPebble(){ for(var k=0;k<4;k++) sph(pick([0xa8a49a,0x9aa0a8,0xb8b0a0]),rr(-0.2,0.2),0.03,rr(-0.2,0.2),rr(0.04,0.09),0.04,rr(0.04,0.08)); }
function pMossRock(){ var s=rr(0.8,1.5); sph(0x9aa0a8,0,0.18*s,0,0.32*s,0.22*s,0.28*s); sph(0x7fae6e,0,0.3*s,0,0.24*s,0.08*s,0.2*s); sph(0xa8a49a,0.3*s,0.1*s,0.1,0.16*s,0.1*s,0.14*s); }
function pStump(){ cyl(0x8a6a44,0,0.14,0,0.22,0.28); cyl(0xc8a878,0,0.285,0,0.19,0.02); sph(0x7fae6e,0.12,0.28,0.05,0.09,0.03,0.07); pMush(); }
function pLog(){ cyl(0x8a6a44,0,0.16,0,0.15,1.2,0,0,PI/2); cyl(0xc8a878,0.6,0.16,0,0.13,0.02,0,0,PI/2); sph(0x7fae6e,-0.1,0.3,0,0.3,0.05,0.1); }
function pHay(){ cyl(0xe6c46a,0,0.34,0,0.34,0.6,PI/2,0,0); cyl(0xc9a24a,0,0.34,0.14,0.345,0.04,PI/2,0,0); cyl(0xc9a24a,0,0.34,-0.14,0.345,0.04,PI/2,0,0); }
function pScare(){ cyl5(0x8a6a44,0,0.7,0,0.04,1.4); box(0x8a6a44,0,1.05,0,0.9,0.05,0.05); box(0x6a8ac8,0,0.92,0,0.34,0.4,0.16); sph(0xe6d2a8,0,1.38,0,0.14,0.15,0.14); cone(0xb98a56,0,1.58,0,0.26,0.12); cyl(0xb98a56,0,1.5,0,0.22,0.03); sph(0xe6c46a,0.5,1.0,0,0.07,0.1,0.05); sph(0xe6c46a,-0.5,1.0,0,0.07,0.1,0.05); sph(0x3a2c28,-0.05,1.4,-0.13,0.02); sph(0x3a2c28,0.05,1.4,-0.13,0.02); }
function pTrough(){ box(0x9c7a4e,0,0.2,0,1.3,0.3,0.45); box(0x7ab8d8,0,0.34,0,1.15,0.04,0.32); [-0.55,0.55].forEach(function(x){ box(0x7a5a38,x,0.08,0,0.1,0.16,0.5); }); }
function pBarrow(){ box(0xd98b7a,0,0.34,0,0.6,0.2,0.42,0.2); cyl(0x3a3a3a,0.35,0.15,0,0.15,0.08,0,0,PI/2); box(0x9c7a4e,-0.4,0.28,0.18,0.5,0.04,0.04,0,0,-0.2); box(0x9c7a4e,-0.4,0.28,-0.18,0.5,0.04,0.04,0,0,-0.2); sph(0x6fae5e,0,0.5,0,0.2,0.1,0.15); }
function pMilk(){ [[0,0],[0.3,0.08],[0.12,-0.28]].forEach(function(p){ cyl(0xc4ccd4,p[0],0.2,p[1],0.12,0.4); cyl(0x9aa0a8,p[0],0.42,p[1],0.09,0.06); cyl(0x9aa0a8,p[0],0.28,p[1],0.125,0.04); }); }
function pCoop(){ box(0xd98b7a,0,0.4,0,1.2,0.8,0.9); box(0xb7745a,-0.32,0.95,0,0.8,0.05,1.05,0,0,0.5); box(0xb7745a,0.32,0.95,0,0.8,0.05,1.05,0,0,-0.5); box(0x6a4a30,0,0.28,-0.46,0.28,0.4,0.02); box(0x9c7a4e,0.62,0.12,-0.2,0.04,0.5,0.4,0.9); sph(0xfff4e0,0.9,0.14,-0.5,0.1,0.09,0.12); sph(0xe8a05a,-0.9,0.14,-0.4,0.1,0.09,0.12); sph(0xd9453a,0.93,0.24,-0.55,0.03,0.02,0.03); }
function pWell(){ cyl(0xb0b6bc,0,0.35,0,0.55,0.7); cyl(0x4a7a9a,0,0.66,0,0.42,0.04); box(0x7a5a38,-0.5,1.0,0,0.07,1.3,0.07); box(0x7a5a38,0.5,1.0,0,0.07,1.3,0.07); box(0xd98b7a,-0.3,1.78,0,0.8,0.05,1.0,0,0,0.5); box(0xd98b7a,0.3,1.78,0,0.8,0.05,1.0,0,0,-0.5); cyl5(0x6a4a30,0,1.5,0,0.025,0.9,0,0,PI/2); cyl(0x9c7a4e,0.2,1.2,0,0.08,0.12); }
function pGnome(){ cone(0xd9453a,0,0.46,0,0.1,0.28); sph(0xf5d2b4,0,0.3,-0.04,0.05); sph(0xffffff,0,0.25,-0.06,0.07,0.06,0.04); cyl(0x4a7ac8,0,0.14,0,0.1,0.22); }
function pBench(c1,c2){ c1=c1||0x9c7a4e; c2=c2||0x7a5a38; return function(){ box(c1,0,0.42,0,1.3,0.06,0.42); box(c1,0,0.72,0.2,1.3,0.28,0.05,-0.15); box(c2,-0.55,0.2,0,0.07,0.4,0.36); box(c2,0.55,0.2,0,0.07,0.4,0.36); box(c2,-0.55,0.55,0.2,0.07,0.34,0.06); box(c2,0.55,0.55,0.2,0.07,0.34,0.06); }; }
function pMail(c){ return function(){ cyl5(0x7a5a38,0,0.45,0,0.04,0.9); box(c||0x4a7ac8,0,0.98,0,0.34,0.22,0.22); sph(c||0x4a7ac8,0,1.09,0,0.17,0.08,0.11); box(0xd9453a,0.2,1.08,0,0.02,0.16,0.04); }; }
function pBin(){ cyl(0x5f9a6f,0,0.28,0,0.2,0.56); cyl(0x4a7a58,0,0.58,0,0.22,0.05); cyl(0x4a7a58,0,0.4,0,0.205,0.03); }
function pBike(col){ return function(){ if(window.RIDEMODEL&&RIDEMODEL.lite){ var g=RIDEMODEL.lite(col), c=g.attributes.color, mb=CUR.mb, b=mb.c.length; _m.makeTranslation(0,.06,0); _m.premultiply(GM); mb.add(g,col,_m); for(var i=0;i<c.count*3;i++) mb.c[b+i]=c.array[i]; return; } tor(0x3a3a3a,0,0.22,-0.4,0.22,0,PI/2,0); tor(0x3a3a3a,0,0.22,0.4,0.22,0,PI/2,0); box(col,0,0.42,0,0.04,0.04,0.8); box(col,0,0.54,0.15,0.04,0.2,0.04,0.4); box(0x3a3a3a,0,0.66,0.2,0.1,0.04,0.2); box(0x9aa0a8,0,0.62,-0.38,0.3,0.03,0.04); }; }
function pRack(){ box(0x9aa0a8,0,0.04,0,1.8,0.04,0.3); for(var k=0;k<4;k++) tor(0x9aa0a8,-0.65+k*0.43,0.22,0,0.2,0,PI/2,0); }
function pVend(c){ return function(){ box(c||0xd9453a,0,0.7,0,0.8,1.4,0.7); glb('sky',0,0.85,-0.36,0.55,0.8,0.02); box(0x3a3a3a,0,0.18,-0.36,0.5,0.14,0.02); box(0xf3e7d6,0,1.42,0,0.82,0.06,0.72); }; }
function pPot(c){ return function(){ cyl(0xc98a5a,0,0.15,0,0.16,0.3); cyl(0xb97a4a,0,0.3,0,0.18,0.04); sph(0x6fae5e,0,0.42,0,0.2,0.16,0.2); var pal=c||FL_PALS.meadow; for(var k=0;k<4;k++){ var a=k*1.6; sph(pal[k%pal.length],Math.cos(a)*0.1,0.52+k%2*0.04,Math.sin(a)*0.1,0.05); } }; }
function pMat(c1,c2){ return function(){ box(c1,0,0.015,0,1.1,0.03,0.7); box(c2,0,0.032,0,0.9,0.01,0.5); box(c1,0,0.04,0,0.5,0.01,0.1); }; }
function pLamp(){ cyl(0x4a4a52,0,1.05,0,0.04,2.1); cyl(0x4a4a52,0,0.06,0,0.1,0.12); box(0x4a4a52,0.18,2.1,0,0.4,0.04,0.04); sph(0x4a4a52,0.36,2.12,0,0.12,0.04,0.12); glb('warm',0.36,2.0,0,0.14,0.16,0.14); }
function pPost(){ cyl5(0xf3e7d6,0,0.35,0,0.05,0.7); cyl5(0xd9453a,0,0.7,0,0.052,0.12); }
function pBollard(){ cyl(0x3a4048,0,0.25,0,0.08,0.5); sph(0xd9453a,0,0.52,0,0.08,0.04,0.08); }
function pLantern(){ cyl5(0x6a4a30,0,0.9,0,0.03,1.8); box(0x6a4a30,0.2,1.7,0,0.4,0.03,0.03); cyl5(0x6a4a30,0.4,1.62,0,0.01,0.12); gls('red',0.4,1.45,0,0.14); box(0x6a4a30,0.4,1.62,0,0.12,0.02,0.12); }
function pCairn(){ var s=rr(0.9,1.3); sph(0x9aa0a8,0,0.1*s,0,0.28*s,0.1*s,0.24*s); sph(0xa8a49a,0,0.24*s,0,0.2*s,0.08*s,0.18*s); sph(0x8a8f96,0.01,0.34*s,0,0.13*s,0.07*s,0.12*s); sph(0xb0b6bc,0,0.43*s,0,0.08*s,0.05*s,0.07*s); }
function pMarker(){ cyl5(0x8a6a44,0,0.5,0,0.05,1.0); cyl5(0xd9453a,0,0.85,0,0.052,0.14); cyl5(0xf3e7d6,0,0.7,0,0.052,0.12); cyl5(0xd9453a,0,0.55,0,0.052,0.12); }
function pSnow(){ sph(0xeef3f8,0,0.04,0,rr(0.4,0.8),0.1,rr(0.4,0.7)); }
function pCactus(){ var h=rr(0.8,1.5); cyl5(0x5f9a58,0,h/2,0,0.14,h); sph(0x5f9a58,0,h,0,0.14,0.1,0.14); if(rnd()<0.8){ cyl5(0x5f9a58,0.24,h*0.55,0,0.07,0.28,0,0,PI/2); cyl5(0x5f9a58,0.34,h*0.55+0.14,0,0.07,0.3); sph(0x5f9a58,0.34,h*0.55+0.29,0,0.07,0.05,0.07); } if(rnd()<0.6){ cyl5(0x5f9a58,-0.24,h*0.4,0,0.07,0.28,0,0,PI/2); cyl5(0x5f9a58,-0.34,h*0.4+0.14,0,0.07,0.26); sph(0x5f9a58,-0.34,h*0.4+0.27,0,0.07,0.05,0.07); } sph(0xf5a3c7,0,h+0.1,0,0.05); }
function pDry(){ for(var k=0;k<5;k++){ var a=k*1.3; cone(0xb89a5a,Math.cos(a)*0.1,0.14,Math.sin(a)*0.1,0.03,0.3,Math.sin(a)*0.5,0,Math.cos(a)*0.5); } }
function pRipple(){ box(0xd9b46a,0,0.012,0,rr(1.2,2.4),0.02,0.1,0,rr(-0.3,0.3),0); }
function pPillar(){ var cs=[0xc9683f,0xb5532f,0xd98b5f,0xb5532f,0xc9683f], y=0; for(var k=0;k<5;k++){ var h=0.55+((k*7)%3)*0.1, r=(k===3?0.34:0.46-k*0.05); cyl(cs[k],0,y+h/2,0,r,h); y+=h; } sph(0xb7d46a,0,y+0.02,0,0.3,0.06,0.3); }
function pLava(){ var s=rr(0.8,1.5); sph(0x4a3f3a,0,0.18*s,0,0.34*s,0.24*s,0.3*s); sph(0x6a5a50,0.2*s,0.1*s,0.1,0.18*s,0.12*s,0.16*s); gls('lava',0,0.3*s,-0.12*s,0.09*s); gls('lava',0.14*s,0.2*s,-0.2*s,0.06*s); }
function pSmoke(){ sph(0xaaa49c,0,0,0,0.7,0.5,0.7); sph(0xb8b2aa,0.5,0.5,0.2,0.5,0.4,0.5); sph(0xc4beb6,0.9,1.1,0.4,0.4,0.3,0.4); }
function pRice(){ for(var k=0;k<3;k++){ var a=k*1.3; cone(0xb7d46a,Math.cos(a)*0.08,0.13,Math.sin(a)*0.08,0.025,0.28,Math.sin(a)*0.35,0,Math.cos(a)*0.35); sph(0xe6d26a,Math.cos(a)*0.14,0.27,Math.sin(a)*0.14,0.025,0.03,0.025); } }
function pShell(){ sph(pick([0xf5c9c9,0xf3e7d6,0xf4d9a0]),0,0.03,0,0.09,0.04,0.07); box(0xf0e0c0,0.03,0.02,0.02,0.02,0.015,0.1,0,0.5,0); }
function pStar(){ for(var k=0;k<5;k++){ var a=k/5*PI*2; box(0xe8704a,Math.cos(a)*0.08,0.02,Math.sin(a)*0.08,0.18,0.03,0.045,0,-a,0); } sph(0xf09070,0,0.03,0,0.04,0.02,0.04); }
function pCastle(){ cyl(0xe0c890,0,0.15,0,0.45,0.3); cyl(0xe0c890,0,0.42,0,0.26,0.25); cone(0xd9453a,0,0.7,0,0.14,0.28); cyl(0xe0c890,0.4,0.12,0.1,0.14,0.22); cone(0x4a7ac8,0.4,0.34,0.1,0.1,0.2); box(0xf3e7d6,-0.3,0.35,-0.1,0.02,0.4,0.02); box(0xf5a3c7,-0.3,0.5,-0.1,0.02,0.1,0.14); }
function pBall(){ sph(0xffffff,0,0.2,0,0.2); sph(0xe85d75,0,0.2,0,0.202,0.2,0.202,0,0,0); box(0x4a7ac8,0,0.2,0,0.41,0.06,0.41,0,0,0.6); }
function pTowel(){ var c=pick([0xf5a3c7,0x7ac8e8,0xf0d86a]); box(c,0,0.012,0,0.9,0.02,1.6); for(var k=-2;k<=2;k++) box(0xffffff,0,0.024,k*0.3,0.9,0.005,0.08); }
function pDrift(){ cyl5(0xb8a888,0,0.1,0,0.08,1.4,0,rr(0,1),PI/2); cyl5(0xa89878,0.25,0.2,0.05,0.04,0.5,0,0.4,PI/2.5); }
function pReed(){ for(var k=0;k<4;k++){ var x=rr(-0.15,0.15), z=rr(-0.15,0.15), h=rr(0.8,1.4); cyl5(0x7fa05a,x,h/2,z,0.018,h,rr(-0.1,0.1),0,rr(-0.1,0.1)); if(k%2===0) cyl5(0x7a4a30,x,h+0.06,z,0.035,0.2); } }
function pLily(){ cyl(0x5fa65a,0,0.01,0,rr(0.3,0.42),0.02); box(0x5fa65a,0.32,0.012,0,0.2,0.012,0.04); if(rnd()<0.4){ sph(0xf5a3c7,0,0.06,0,0.08,0.05,0.08); sph(0xffd27a,0,0.08,0,0.03); } }
function pSwan(){ sph(0xffffff,0,0.2,0,0.5,0.28,0.8); sph(0xffffff,0,0.7,-0.52,0.12,0.35,0.12,0.3,0,0); sph(0xffffff,0,0.98,-0.7,0.14,0.12,0.18); box(0xf09040,0,0.96,-0.88,0.08,0.04,0.12); sph(0x3a2c28,0.08,1.0,-0.76,0.02); sph(0x3a2c28,-0.08,1.0,-0.76,0.02); sph(0xf5a3c7,0.4,0.28,0.4,0.18,0.08,0.18); sph(0x7ac8e8,-0.4,0.28,0.4,0.18,0.08,0.18); sph(0xf5f5f5,0,0.3,0.55,0.35,0.15,0.2); }
function pRowboat(){ sph(0x9c7a4e,0,0.12,0,0.4,0.16,1.0); sph(0x4a7a9a,0,0.2,0,0.3,0.06,0.85); box(0xb7905c,0,0.24,0.1,0.5,0.03,0.12); cyl5(0x7a5a38,0.45,0.28,0.1,0.02,0.9,0.3,0,PI/2.4); }
function pCrates(){ box(0xb98a56,0,0.2,0,0.5,0.4,0.4); box(0xa87a46,0.5,0.15,0.1,0.4,0.3,0.4,0,0.3,0); box(0xc99a66,0.2,0.55,0.05,0.4,0.3,0.36,0,-0.2,0); box(0x8f6a40,0,0.2,-0.21,0.46,0.04,0.02); }
function pFloats(){ [0xd9453a,0xffffff,0xf0c040,0xd9453a,0x4a7ac8].forEach(function(c,i){ sph(c,Math.cos(i*1.3)*0.22,0.1,Math.sin(i*1.3)*0.22,0.1); }); tor(0xc8b078,0,0.03,0,0.34,PI/2,0,0); }
function pPot2(){ sph(0x8a6a44,0,0.2,0,0.3,0.22,0.3); tor(0x6a4a30,0,0.34,0,0.2,PI/2,0,0); box(0x6a4a30,0,0.04,0,0.5,0.06,0.5); }
function pRope(){ tor(0xc8b078,0,0.07,0,0.3,PI/2,0,0); tor(0xc8b078,0,0.15,0,0.27,PI/2,0,0); tor(0xc8b078,0,0.23,0,0.24,PI/2,0,0); }
function pMoor(){ cyl(0x3a4048,0,0.22,0,0.11,0.44); sph(0x3a4048,0,0.46,0,0.14,0.07,0.14); tor(0xc8b078,0,0.2,0,0.14,PI/2,0,0); }
function pPicnic(){ var c=pick([0xe85d75,0x4a7ac8,0x6fae5e]); box(c,0,0.012,0,1.5,0.02,1.5); for(var i=-1;i<=1;i++) for(var j=-1;j<=1;j++) if((i+j)%2===0) box(0xffffff,i*0.45,0.024,j*0.45,0.45,0.005,0.45); box(0xc9955a,0.3,0.12,-0.2,0.34,0.2,0.26); tor(0xa97a44,0.3,0.24,-0.2,0.14,PI/2,0.2,0); sph(0xe85d75,-0.3,0.08,0.3,0.06); }
function pFlagPole(c){ return function(){ cyl5(0xdcdcdc,0,1.6,0,0.03,3.2); sph(0xf0c040,0,3.24,0,0.06); box(c,0.4,2.9,0,0.8,0.5,0.03); box(0xffffff,0.4,2.9,0,0.8,0.1,0.035); }; }
function pHedge(len){ return function(){ box(0x5f9a58,0,0.28,0,len,0.56,0.5); for(var k=0;k<len/0.5;k++) sph(0x6fae6a,-len/2+0.25+k*0.5,0.56,0,0.3,0.15,0.28); }; }
function pTotem(){ box(0xdfe6ee,0,0.12,0,0.8,0.24,0.8); box(0xc4ccd4,0,0.75,0,0.34,1.3,0.34); glb('blue',0,0.95,-0.18,0.2,0.9,0.02); glb('blue',0,0.95,0.18,0.2,0.9,0.02); box(0xdfe6ee,0,1.44,0,0.4,0.05,0.4); }
function pPlanter(){ box(0xd8cdb8,0,0.2,0,0.9,0.4,0.9); box(0x7a5a38,0,0.4,0,0.8,0.04,0.8); sph(0x6fae5e,0,0.55,0,0.36,0.2,0.36); sph(0xf5a3c7,0.15,0.7,0.1,0.07); sph(0xffd27a,-0.12,0.68,-0.08,0.06); sph(0xffffff,0.05,0.72,-0.2,0.06); }
function pPave(){ var c=pick([0xd8cdb8,0xcfc4ae,0xe0d6c0]); box(c,0,0.015,0,rr(0.5,0.8),0.03,rr(0.4,0.7),0,rr(0,1),0); }
function pShrine(){ box(0xb0b6bc,0,0.1,0,0.5,0.2,0.5); cyl(0xa8aeb4,0,0.45,0,0.08,0.5); box(0xb0b6bc,0,0.78,0,0.4,0.18,0.4); glb('warm',0,0.78,0,0.2,0.1,0.42); box(0xa8aeb4,0,0.95,0,0.54,0.06,0.54); cone(0xa8aeb4,0,1.12,0,0.36,0.3); }
function pWall(){ for(var k=0;k<6;k++) sph(pick([0xa8a49a,0xb0b6bc,0x9a948a]),-1.0+k*0.4,0.14+(k%2)*0.04,0,0.26,0.14,0.2); for(var j=0;j<4;j++) sph(pick([0xa8a49a,0xb0b6bc]),-0.8+j*0.4,0.34,0,0.24,0.12,0.18); }
function pBoard(){ cyl5(0x7a5a38,-0.5,0.6,0,0.04,1.2); cyl5(0x7a5a38,0.5,0.6,0,0.04,1.2); box(0xc9a878,0,0.9,0,1.2,0.7,0.05); box(0xfff4e0,-0.3,0.95,-0.03,0.3,0.25,0.01); box(0xf5c9c9,0.2,1.0,-0.03,0.3,0.2,0.01); box(0xcfe8f5,0.1,0.78,-0.03,0.25,0.18,0.01); box(0x9c7a4e,0,1.28,0,1.3,0.06,0.12); }
function pPalmSmall(){ cyl5(0x9c7a4e,0,0.5,0,0.05,1.0,0.1,0,0.1); for(var k=0;k<5;k++){ var a=k/5*PI*2; sph(0x6fae5e,Math.cos(a)*0.3,1.0,Math.sin(a)*0.3,0.3,0.03,0.08,0,-a,0.3); } }
function pSandBag(){ sph(0xe6d2a8,0,0.1,0,0.22,0.12,0.16); sph(0xd9c498,0.3,0.08,0.1,0.18,0.1,0.14); }
function pBuoy(){ cyl(0xd9453a,0,0.3,0,0.2,0.4); cyl(0xffffff,0,0.4,0,0.205,0.12); cone(0xd9453a,0,0.68,0,0.12,0.2); gls('red',0,0.8,0,0.05); }
function pNet(){ cyl5(0x7a5a38,-0.8,0.7,0,0.04,1.4); cyl5(0x7a5a38,0.8,0.7,0,0.04,1.4); box(0xc8c0a0,0,0.9,0,1.6,0.9,0.015); for(var k=0;k<5;k++) box(0xa8a088,0,0.5+k*0.2,0,1.6,0.012,0.02); sph(0xd9453a,-0.5,0.5,0,0.05); sph(0xf0c040,0.4,0.5,0,0.05); }
function pLamp2(){ cyl(0x4a4a52,0,0.9,0,0.05,1.8); sph(0x4a4a52,0,1.84,0,0.2,0.1,0.2); glb('warm',0,1.7,0,0.2,0.2,0.2); }

/* ═════════════ 건물 입구 디테일 ═════════════ */
var MATC=[[0xc26a7a,0xe8c0a8],[0x6a8ac8,0xdfe6ee],[0x6fae6a,0xe8e0c0],[0xd9a35c,0xf3e7d6],[0x9a6a50,0xe8d8b8]];
function buildDoorDetails(){
  var L=window.BLD_REG||[];
  L.forEach(function(b,i){ if(!b.door) return; var h=hashStr(b.id||String(i)), dx=b.door.x, dz=b.door.z, mc=MATC[h%MATC.length];
    doors.push({x:dx,z:dz,r:1.2});
    place(pMat(mc[0],mc[1]),dx,dz+0.15,0,1,0.1,{door:1,road:1,over:1,hill:1});
    var pc=FL_PALS[['meadow','warm','cool','red'][(h>>3)%4]];
    [-1,1].forEach(function(s){ place(pPot(pc),dx+s*Math.min(1.55,b.hw*0.55+0.5),dz+0.55,0,1,0.22,{door:1,road:1,hill:1}); });
    var side=((h>>5)&1)?1:-1, bx=b.x+side*(b.hw+0.9), bz=b.z-b.hd+0.2;
    var th=b.theme||'';
    if(h%3===0) place(pBench(),bx,bz,0,1,0.6,{col:0,box:[0.7,0.28]});
    else if(h%5===1) place(pMail([0x4a7ac8,0xd9453a,0x6fae6a][h%3]),b.x-side*(b.hw+0.7),bz-0.2,0,1,0.2,{col:0.15});
    if(/campus/.test(th)&&h%2===0){ place(pRack,b.x+side*(b.hw+1.3),b.z-b.hd-0.2,0,1,0.9,{}); place(pBike([0xd9453a,0x4a7ac8,0xf0c040][h%3]),b.x+side*(b.hw+1.3),b.z-b.hd-0.2,rr(-0.3,0.3),1,0.4,{over:1}); }
    if(h%7===2) place(pBin,b.x-side*(b.hw+0.5),bz+0.2,0,1,0.25,{col:0.2});
    if(h%9===4) place(pLantern,dx+side*1.9,dz+0.8,0,1,0.3,{col:0.12});
    if(h%6===3) place(pGnome,b.x+side*(b.hw*0.5),b.z-b.hd-0.5,rr(-0.5,0.5),1,0.2,{});
  });
}

/* ═════════════ 도로 가로등·말뚝 ═════════════ */
function buildRoadProps(){
  ROADS.forEach(function(r,ri){ var P=r.pts, side=1, acc=0, step=15, nextL=6, nextP=3;
    for(var i=0;i<P.length-1;i++){ var ax=P[i][0], az=P[i][1], bx=P[i+1][0], bz=P[i+1][1], L=Math.hypot(bx-ax,bz-az), nx=-(bz-az)/L, nz=(bx-ax)/L, t=0;
      while(t<L){ var d=acc+t; var x=ax+(bx-ax)*t/L, z=az+(bz-az)*t/L;
        if(d>=nextL){ nextL+=step; side=-side; var o=r.w/2+1.2; place(pLamp,x+nx*o*side,z+nz*o*side,(side>0?0:PI),1,0.25,{road:1,col:0.12}); }
        if(d>=nextP){ nextP+=7.5; var o2=r.w/2+0.55; place(pPost,x+nx*o2,z+nz*o2,0,1,0.1,{road:1}); place(pPost,x-nx*o2,z-nz*o2,0,1,0.1,{road:1}); }
        t+=1.5; }
      acc+=L; } });
}

/* ═════════════ 지역별 소품 ═════════════ */
function buildRegions(){
  var pm=function(k){ return pFlower(FL_PALS[k]); };
  // ── 마을 코어 ──
  scatter([-12,12,-4,24],26,pm('meadow'),{r:0.45});
  scatter([-12,12,-4,24],14,pTuft,{r:0.2}); scatter([-12,12,-4,24],4,pPebble,{r:0.25});
  place(pWell,-8,18,0,1,0.8,{col:0.65}); place(pGnome,-7,16,0.6,1,0.2); place(pMail(0xd9453a),9,2,PI,1,0.2,{col:0.15});
  place(pBench(),-8,9.5,0,1,0.6,{box:[0.7,0.28]}); place(pBench(0xd98b7a),8,11,PI,1,0.6,{box:[0.7,0.28]});
  place(pLamp,-6,14,0,1,0.25,{col:0.12}); place(pLamp,6.5,16,PI,1,0.25,{col:0.12});
  // ── 광장·상점가 (z 24..40) ──
  scatter([-10,10,24,40],40,pPave,{r:0.3,over:1,road:1}); scatter([-10,10,24,40],8,pPlanter,{r:0.55,col:0.45});
  place(pFlagPole(0xd9453a),-9.5,25,0,1,0.3,{col:0.1}); place(pFlagPole(0x4a7ac8),9.5,25,0,1,0.3,{col:0.1}); place(pFlagPole(0xffffff),0,24.6,0,1,0.3,{col:0.1});
  scatter([-10,10,24,40],4,pBikeRackWithBikes,{r:1.0}); scatter([-10,10,24,40],3,pBin,{r:0.25,col:0.2}); scatter([-10,10,24,40],5,pBench(0xd98b7a),{r:0.7});
  scatter([-10,10,24,40],2,pLamp,{r:0.3,col:0.12}); scatter([-10,10,24,40],3,pVend,{r:0.6,col:0.4});
  // ── 농장 지대 ──
  var farm=[-34,-12,-6,40];
  scatter(farm,10,pHay,{r:0.6,col:0.3}); scatter(farm,4,pScare,{r:0.5,col:0.12}); scatter(farm,3,pTrough,{r:0.8,col:0.5});
  scatter(farm,2,pBarrow,{r:0.5}); scatter(farm,3,pMilk,{r:0.45,col:0.3}); scatter(farm,2,pCoop,{r:1.0,col:0.7});
  scatter(farm,18,pm('warm'),{r:0.45}); scatter(farm,20,pTuft,{r:0.2}); scatter(farm,4,pStump,{r:0.35}); scatter(farm,3,pLog,{r:0.7});
  // ── 동쪽 해안 마을·해변 ──
  var coast=[10,26,-6,34];
  scatter(coast,16,pm('sea'),{r:0.45}); scatter(coast,4,pBuoy,{r:0.3,col:0.2}); scatter(coast,3,pNet,{r:0.9}); scatter(coast,5,pCrates,{r:0.6,col:0.4});
  scatter(coast,3,pRope,{r:0.35}); scatter(coast,3,pPot2,{r:0.35}); scatter(coast,3,pMoor,{r:0.2,col:0.14}); scatter(coast,2,pBench(0x7ab8d8,0x5a8aa8),{r:0.7});
  var beach=[21.5,27,-6,84];
  scatter(beach,26,pShell,{r:0.15,over:1}); scatter(beach,10,pStar,{r:0.15,over:1}); scatter(beach,8,pCastle,{r:0.55,col:0.3});
  scatter(beach,6,pBall,{r:0.25}); scatter(beach,7,pTowel,{r:0.8,over:1}); scatter(beach,10,pDrift,{r:0.5}); scatter(beach,5,pSandBag,{r:0.3});
  scatter(beach,4,pBuoy,{r:0.3,col:0.2}); scatter(beach,3,pPalmSmall,{r:0.4,col:0.12}); scatter(beach,4,pLamp2,{r:0.3,col:0.12});
  // ── 언덕 마을 (z 42..80) ──
  [[-34,-10,42,80],[10,34,42,80]].forEach(function(R,ri){
    scatter(R,28,pm(ri?'cool':'warm'),{r:0.45}); scatter(R,10,pTuft,{r:0.2}); scatter(R,6,pWall,{r:1.1}); scatter(R,3,pShrine,{r:0.5,col:0.3});
    scatter(R,3,pBoard,{r:0.7,col:0.5}); scatter(R,4,pBench(),{r:0.7}); scatter(R,4,pLantern,{r:0.3,col:0.12}); scatter(R,5,pMossRock,{r:0.45,col:0.3}); scatter(R,3,pGnome,{r:0.2}); });
  // ── 신도시 중심·북쪽 숲 가장자리 (z 60..100) ──
  scatter([-34,34,60,100],24,pFern,{r:0.3}); scatter([-34,34,60,100],14,pMush,{r:0.3}); scatter([-34,34,60,100],8,pStump,{r:0.35}); scatter([-34,34,60,100],6,pLog,{r:0.7});
  scatter([-34,34,60,100],18,pm('cool'),{r:0.45}); scatter([-34,34,60,100],10,pMossRock,{r:0.45,col:0.3});
  // ── 성균관대 + 연구실 캠퍼스 ──
  var cam=[-34,-6,100,168];
  scatter(cam,22,pm('red'),{r:0.45}); scatter(cam,5,pRack,{r:0.9}); scatter(cam,5,pBench(0x6a8ac8,0x4a6a98),{r:0.7}); scatter(cam,4,pBoard,{r:0.7,col:0.5});
  scatter(cam,3,pVend,{r:0.6,col:0.4}); scatter(cam,5,pBin,{r:0.25,col:0.2}); scatter(cam,4,pLamp,{r:0.3,col:0.12}); scatter(cam,12,pPave,{r:0.3,over:1,road:1});
  scatter([-58,-34,96,124],14,pm('cool'),{r:0.45}); scatter([-58,-34,96,124],4,pBench(0x6a8ac8,0x4a6a98),{r:0.7}); scatter([-58,-34,96,124],3,pRack,{r:0.9}); scatter([-58,-34,96,124],3,pLamp,{r:0.3,col:0.12});
  // ── 신도시 동쪽·분수 둘레(캠퍼스 맞은편, x 6..34, z 100..170) ──
  var eastc=[8,34,100,172];
  scatter(eastc,24,pm('sea'),{r:0.45}); scatter(eastc,4,pBench(0xd98b7a),{r:0.7}); scatter(eastc,3,pLamp,{r:0.3,col:0.12}); scatter(eastc,3,pPlanter,{r:0.55,col:0.45}); scatter(eastc,4,pBin,{r:0.25,col:0.2});
  // ── 동탄 호수공원 ──
  var dt=[38,67,86,170];
  scatter(dt,34,pm('meadow'),{r:0.45}); scatter(dt,8,pPicnic,{r:1.0,over:1}); scatter(dt,6,pBench(0x9c7a4e),{r:0.7}); scatter(dt,6,pRack,{r:0.9}); scatter(dt,5,pBin,{r:0.25,col:0.2});
  scatter(dt,6,pLamp,{r:0.3,col:0.12}); scatter(dt,4,pFlagPole(0x7ac8e8),{r:0.3,col:0.1}); scatter(dt,10,pTuft,{r:0.2}); scatter(dt,4,pPlanter,{r:0.55,col:0.45}); scatter(dt,3,pVend,{r:0.6,col:0.4});
  // ── 삼성 DSR 캠퍼스 (원형 r 29) ──
  var dsr={circ:[13,184,30],r:0.5};
  scatter([-18,44,154,216],8,pHedge(2.4),{circ:dsr.circ,r:1.3,col:0}); scatter([-18,44,154,216],8,pPlanter,{circ:dsr.circ,r:0.55,col:0.45});
  scatter([-18,44,154,216],6,pTotem,{circ:dsr.circ,r:0.7,col:0.5}); scatter([-18,44,154,216],5,pFlagPole(0x1428a0),{circ:dsr.circ,r:0.3,col:0.1});
  scatter([-18,44,154,216],5,pRack,{circ:dsr.circ,r:0.9}); scatter([-18,44,154,216],6,pBench(0xdfe6ee,0x9aa0a8),{circ:dsr.circ,r:0.7}); scatter([-18,44,154,216],8,pBollard,{circ:dsr.circ,r:0.2,col:0.1});
  scatter([-18,44,154,216],6,pLamp,{circ:dsr.circ,r:0.3,col:0.12}); scatter([-18,44,154,216],16,pm('cool'),{circ:dsr.circ,r:0.45}); scatter([-18,44,154,216],4,pBin,{circ:dsr.circ,r:0.25,col:0.2}); scatter([-18,44,154,216],3,pVend,{circ:dsr.circ,r:0.6,col:0.4});
  // ── 여수 항구·포차거리 ──
  var ys=[8,52,200,300];
  scatter(ys,24,pm('sea'),{r:0.45}); scatter(ys,8,pCrates,{r:0.6,col:0.4}); scatter(ys,6,pFloats,{r:0.4}); scatter(ys,4,pNet,{r:0.9}); scatter(ys,5,pPot2,{r:0.35});
  scatter(ys,6,pRope,{r:0.35}); scatter(ys,6,pMoor,{r:0.2,col:0.14}); scatter(ys,8,pBuoy,{r:0.3,col:0.2}); scatter(ys,10,pLantern,{r:0.3,col:0.12}); scatter(ys,5,pBench(0x7ab8d8,0x5a8aa8),{r:0.7});
  scatter(ys,6,pBin,{r:0.25,col:0.2}); scatter(ys,6,pLamp,{r:0.3,col:0.12}); scatter(ys,3,pBoard,{r:0.7,col:0.5}); scatter(ys,2,pBikeRackWithBikes,{r:1.0});
  // ── 서쪽 가장자리/남쪽 숲 바닥 ──
  [[-66,-36,-12,100],[-66,-36,130,200],[-40,60,-14,-8]].forEach(function(R){ scatter(R,22,pFern,{r:0.3}); scatter(R,12,pMush,{r:0.3}); scatter(R,8,pMossRock,{r:0.45,col:0.3}); scatter(R,5,pStump,{r:0.35}); scatter(R,4,pLog,{r:0.7}); scatter(R,16,pm('cool'),{r:0.45}); });
  // ── 호수(마을 호수) 둘레 ──
  scatter([-18,12,44,74],16,pm('cool'),{r:0.45}); scatter([-18,12,44,74],5,pBench(0x7ab8d8,0x5a8aa8),{r:0.7}); scatter([-18,12,44,74],4,pLamp2,{r:0.3,col:0.12});
}
var pBikeRackWithBikes=function(){ pRack(); [0xd9453a,0x4a7ac8,0xf0c040].forEach(function(c,i){ if(i===1&&rnd()<0.4) return; var save=GM.clone(); _m.makeTranslation(-0.65+i*0.65,0,0.0); GM.multiply(_m); pBike(c)(); GM.copy(save); }); };

/* ═════════════ 산·사막·메사·화산·계단밭 ═════════════ */
function buildMountains(){
  var M=(window.WORLD_EXT&&window.WORLD_EXT.mountains)||[];
  function inEll(H,f){ var a=rr(0,PI*2), d=Math.sqrt(rnd())*f; return [H.x+Math.cos(a)*d*H.rx, H.z+Math.sin(a)*d*H.rz]; }
  function sc(H,n,fn,f,o){ var ok=0, tr=0; o=o||{}; o.hill=1; while(ok<n&&tr<n*12){ tr++; var p=inEll(H,f); if(place(fn,p[0],p[1],o.yaw,1,o.r||0.35,o)) ok++; } }
  M.forEach(function(H){
    var big=H.rx*H.rz;
    if(H.t===2){ sc(H,7,pCactus,0.8,{r:0.4,col:0.18}); sc(H,12,pDry,0.9,{r:0.2}); sc(H,16,pRipple,0.9,{r:0.1,over:1}); sc(H,4,pMossRock,0.8,{r:0.4,col:0.3}); sc(H,3,pm2('red'),0.7,{r:0.4}); return; }
    if(H.t===1){ sc(H,4,pPillar,0.95,{r:0.6,col:0.4}); sc(H,5,pCactus,0.8,{r:0.4,col:0.18}); sc(H,8,pDry,0.9,{r:0.2}); return; }
    if(H.t===4){ for(var k=0;k<12;k++){ var a=k/12*PI*2+rr(-0.1,0.1), f=rr(0.3,0.42); place(pLava,H.x+Math.cos(a)*f*H.rx,H.z+Math.sin(a)*f*H.rz,0,1,0.4,{hill:1,col:0.3}); }
      sc(H,8,pLava,0.9,{r:0.4,col:0.3}); sc(H,6,pDry,0.9,{r:0.2}); begin(H.x,GHf(H.x,H.z)+H.h*0.7,H.z,0,1); pSmoke(); return; }
    if(H.t===3){ sc(H,60,pRice,0.85,{r:0.2,over:1}); sc(H,2,pScare,0.5,{r:0.5,col:0.12}); sc(H,4,pHay,0.8,{r:0.6,col:0.3}); sc(H,4,pLantern,0.8,{r:0.3,col:0.12}); return; }
    sc(H,Math.min(10,3+(big/60)|0),pCairn,0.85,{r:0.4,col:0.25}); sc(H,Math.min(14,4+(big/50)|0),pMarker,0.9,{r:0.15,col:0.06});
    sc(H,Math.min(16,4+(big/40)|0),pm2('alpine'),0.9,{r:0.4}); sc(H,Math.min(8,2+(big/90)|0),pMossRock,0.8,{r:0.45,col:0.3});
    if(H.h>=8){ for(var q=0;q<10;q++){ var p=inEll(H,rr(0.05,0.5)); place(pSnow,p[0],p[1],0,1,0.5,{hill:1,over:1}); } }
    if(H.h>=12){ place(pCairn,H.x+1.4,H.z-0.4,0,1.6,0.5,{hill:1,over:1}); place(pLantern,H.x-1.3,H.z-0.6,0,1,0.3,{hill:1,over:1}); }
  });
}
function pm2(k){ return pFlower(FL_PALS[k]); }

/* ═════════════ 물가: 갈대·연잎·보트·조약돌 ═════════════ */
function buildWater(){
  var N=0;
  for(var x=-66;x<=70;x+=1.8) for(var z=-14;z<=338;z+=1.8){
    if(rnd()>0.55) continue; var px=x+rr(-0.5,0.5), pz=z+rr(-0.5,0.5);
    if(COL.inWater(px,pz)) continue;
    var wet=COL.inWater(px+2.2,pz)||COL.inWater(px-2.2,pz)||COL.inWater(px,pz+2.2)||COL.inWater(px,pz-2.2); if(!wet) continue;
    var sea=(px>=20&&pz<86&&px<32)||(pz>196&&px>8);
    if(sea){ var r=rnd(); if(r<0.4) place(pShell,px,pz,0,1,0.12,{over:1,road:1,hill:1}); else if(r<0.55) place(pStar,px,pz,0,1,0.12,{over:1,road:1,hill:1}); else if(r<0.72) place(pPebble,px,pz,0,1,0.2,{over:1,road:1,hill:1}); else if(r<0.82) place(pDrift,px,pz,0,1,0.4,{road:1,hill:1}); else if(r<0.9&&pz>196) place(pMoor,px,pz,0,1,0.2,{road:1,hill:1,col:0.14}); else place(pReed,px,pz,0,1,0.2,{road:1,hill:1}); }
    else { var r2=rnd(); if(r2<0.6) place(pReed,px,pz,0,1,0.2,{road:1,hill:1}); else if(r2<0.85) place(pPebble,px,pz,0,1,0.2,{over:1,road:1,hill:1}); else place(pFlower(FL_PALS.cool),px,pz,0,1,0.3,{road:1,hill:1}); }
    N++; }
  // 연잎 + 보트: 호수 위(물인 곳 + 사방이 물)
  function deep(x,z){ return COL.inWater(x,z)&&COL.inWater(x+1.8,z)&&COL.inWater(x-1.8,z)&&COL.inWater(x,z+1.8)&&COL.inWater(x,z-1.8); }
  function onWater(rect,n,fn,o){ var ok=0,tr=0; while(ok<n&&tr<n*40){ tr++; var x=rr(rect[0],rect[1]), z=rr(rect[2],rect[3]); if(!deep(x,z)||isTaken(x,z,o.r)) continue; begin(x,o.y,z,rr(0,PI*2),1); fn(); mark(x,z,o.r); ok++; } }
  onWater([-16,8,46,70],34,pLily,{r:0.7,y:0.15}); onWater([-16,8,46,70],2,pRowboat,{r:1.4,y:0.1});
  onWater([44,64,98,160],40,pLily,{r:0.7,y:0.15}); onWater([44,64,98,160],5,pSwan,{r:1.6,y:0.1}); onWater([44,64,98,160],2,pRowboat,{r:1.4,y:0.1});
}

/* ═════════════ 지역 표지판 ═════════════ */
function signTex(l1,l2,bg){
  var c=document.createElement('canvas'); c.width=512; c.height=224; var g=c.getContext('2d');
  g.fillStyle=bg; g.fillRect(0,0,512,224); g.strokeStyle='rgba(255,255,255,0.85)'; g.lineWidth=8; g.strokeRect(10,10,492,204);
  g.fillStyle='#fff'; g.textAlign='center'; g.textBaseline='middle';
  var f='"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
  var fs=l1.length>9?62:(l1.length>6?76:92); g.font='900 '+fs+'px '+f; g.fillText(l1,256,96);
  g.fillStyle='#ffe9a8'; g.font='700 34px '+f; g.fillText(l2,256,170);
  var t=new T.CanvasTexture(c); if(T.sRGBEncoding) t.encoding=T.sRGBEncoding; return t; }
var SIGNS=[
 ['마을 광장','VILLAGE PLAZA',3.4,23.2,'#4a7a6a'],['동쪽 해안 마을','COAST VILLAGE',11.5,5,'#3a78a8'],['농장 지대','FARMLAND',-12.6,5,'#8a6a3a'],
 ['언덕 마을','HILL TOWN',-8,43,'#7a5a8a'],['성균관대학교','SKKU',-4.4,100.4,'#2a7a5c',['skkuhall','skku']],
['동탄 호수공원','DONGTAN LAKE PARK',33.2,90,'#2a8aa0',['dongtan_info','dongtan_waterctl']],['삼성 DSR','SAMSUNG DSR',6,171,'#1c3a8a',['dsr_dsr','dsr_a']],
 ['산악 지대','MOUNTAIN TRAIL',-31,178,'#6a5a3a'],['여수 항구','YEOSU PORT',19.4,246,'#c0503a'],['모래 언덕','DUNES',-44,28,'#b08a3a'],
 ['붉은 메사','RED MESA',-46,84,'#a8502f'],['화산','VOLCANO',-53,108,'#7a2a1a'],['계단 논밭','TERRACE FIELDS',-12,283,'#5a8a3a'],['해변','BEACH',20.6,15,'#2a9ab8']
];
/* 구역 이름판. 대상 건물이 신시가지 필지로 옮겨 갔으면(S[5]=BLD_REG id 후보) 옛 자리에 두지 않고 그 건물 입구 앞 길가에 세워
 * 건물 쪽에서 읽히게 한다(정면 f = 중심→문 방향을 90° 단위로). 대상이 아직 없으면(레지스트리에 없음) 원래 좌표를 쓴다. */
function subjectSpot(S){
  var ids=S[5]; if(!ids||!window.BLD_REG) return null;
  for(var i=0;i<ids.length;i++){ var b=null; for(var j=0;j<BLD_REG.length;j++) if(BLD_REG[j].id===ids[i]){ b=BLD_REG[j]; break; } if(!b||!b.door) continue;
    var dx=b.door.x-b.x, dz=b.door.z-b.z, f=Math.abs(dx)>Math.abs(dz)?[dx>0?1:-1,0]:[0,dz>0?1:-1], pp=[-f[1],f[0]], off=Math.max(b.hw,b.hd)+2.2;
    return {x:b.door.x+f[0]*4.2+pp[0]*off, z:b.door.z+f[1]*4.2+pp[1]*off, f:f}; }
  return null; }
function buildSigns(grp){
  SIGNS.forEach(function(S){
    var sp=subjectSpot(S), f=sp?sp.f:[0,-1], tx=sp?sp.x:S[2], tz=sp?sp.z:S[3], ok=false, k=0;
    for(;k<40&&!ok;k++){ var a=k*2.4, d=k*0.28; var x=tx+Math.cos(a)*d, z=tz+Math.sin(a)*d; if(free(x,z,0.6,{road:0,rm:1.8,hill:1})){ tx=x; tz=z; ok=true; } }
    if(!ok) return; var y=GHf(tx,tz), yaw=Math.atan2(-f[0],-f[1]), cs=Math.cos(yaw), sn=Math.sin(yaw);
    begin(tx,y,tz,yaw,1); cyl5(0x7a5a38,-0.8,0.8,0,0.05,1.6); cyl5(0x7a5a38,0.8,0.8,0,0.05,1.6); box(0x6a4a30,0,0.2,0,1.9,0.06,0.1);
    var m=new T.Mesh(new T.PlaneGeometry(1.9,0.83),G3.curveMat(new T.MeshStandardMaterial({map:signTex(S[0],S[1],S[4]),roughness:0.9,side:T.DoubleSide})));
    m.rotation.y=yaw+PI; m.position.set(tx+f[0]*0.07,y+1.25,tz+f[1]*0.07); grp.add(m);
    var fr=new T.Mesh(new T.BoxGeometry(2.0,0.93,0.08),G3.mat(0x6a4a30)); fr.rotation.y=yaw; fr.position.set(tx,y+1.25,tz); grp.add(fr);
    mark(tx,tz,0.9); COL.circle(tx-0.8*cs,tz+0.8*sn,0.08); COL.circle(tx+0.8*cs,tz-0.8*sn,0.08);
  });
}

/* ═════════════ 나비·반딧불 ═════════════ */
var BF=null, FF=null, PO=[];
function buildFlyers(grp){
  var wing=new T.PlaneGeometry(0.14,0.1), m=G3.mat(0xffffff,{roughness:0.8}); m.side=T.DoubleSide;
  BF=new T.InstancedMesh(wing,m,22); BF.frustumCulled=false; var cc=new T.Color(), pal=[0xf7a8c4,0xffd27a,0x9ec1e8,0xffffff,0xf0884a];
  for(var i=0;i<22;i++) BF.setColorAt(i,cc.setHex(pal[i%pal.length]));
  FF=new T.InstancedMesh(new T.SphereGeometry(0.05,5,4),new T.MeshBasicMaterial({color:0xd8ff7a,transparent:true,opacity:0.95,fog:true}),34); FF.frustumCulled=false; G3.curveMat(FF.material);
  grp.add(BF); grp.add(FF);
  for(var j=0;j<56;j++) PO.push({a:rnd()*PI*2,d:3+rnd()*14,y:0.5+rnd()*1.4,ph:rnd()*9,sp:0.3+rnd()*0.6,r:rnd()*PI*2});
}
var _d=new T.Object3D();
function updateFlyers(dt,G3){
  if(!BF) return; var st=G3.state(), P=st.P, na=G3.night(), t=performance.now()/1000;
  var sn=window.T2&&T2.season?T2.season():'summer', wk=window.WEATHER&&WEATHER.kind, wet=wk==='rain'||wk==='snow'||wk==='storm'; BF.visible=na<=.45&&sn!=='winter'&&!wet; FF.visible=na>.35&&sn==='summer'&&!wet;   /* 나비는 봄~가을 낮, 반딧불이는 여름밤 */
  if(BF.visible) for(var i=0;i<22;i++){ var o=PO[i]; o.ph+=dt*o.sp*2; o.a+=dt*0.15*o.sp; var x=P.px+Math.cos(o.a+i)*o.d, z=P.pz+Math.sin(o.a+i)*o.d*0.8+2, y=GHf(x,z)+o.y+Math.sin(o.ph)*0.15;
    var sc=na>0.45?0:1; _d.position.set(x+Math.sin(o.ph*0.7)*0.4,y,z); _d.rotation.set(-0.5,o.r+o.ph*0.1,Math.sin(t*14+i)*0.9); _d.scale.set(sc,sc,sc); _d.updateMatrix(); BF.setMatrixAt(i,_d.matrix); }
  BF.instanceMatrix.needsUpdate=true;
  if(FF.visible) for(var k=0;k<34;k++){ var f=PO[22+k]; f.ph+=dt*f.sp; f.a+=dt*0.1*f.sp; var fx=P.px+Math.cos(f.a+k*1.7)*f.d*1.1, fz=P.pz+Math.sin(f.a+k*1.7)*f.d+2, fy=GHf(fx,fz)+0.5+f.y*0.8+Math.sin(f.ph*1.3)*0.25;
    var s2=na>0.35?(0.7+0.3*Math.sin(t*3+k*2)):0; _d.position.set(fx,fy,fz); _d.rotation.set(0,0,0); _d.scale.set(s2,s2,s2); _d.updateMatrix(); FF.setMatrixAt(k,_d.matrix); }
  FF.instanceMatrix.needsUpdate=true;
}

/* ═════════════ 실내 디테일 자동 추가 ═════════════ */
var IGEO={ b:GB, c:GC, s:GS };
var SKIP_ROOM=/^(bus|taxi\d*|skkutrain|srt|balloon|dongtan|skkustation|busstop2?|photo|letter|jai|xmas|car\d*|boat\d*|cablecar\w*|ktx\w*)$/;
var ROOM_PAL=[
 {crown:0xf6efe2,base:0xd8cbb6,frame:0x9c7a4e,curt:0xe8a8a0,wall:0xf2e6d2}, {crown:0xf3ede0,base:0xcfc4ae,frame:0x7a5a38,curt:0x9ec1e8,wall:0xe6dcc8},
 {crown:0xfff4e0,base:0xd9c9a8,frame:0xb98a56,curt:0xa8d0a0,wall:0xf0e2c8}, {crown:0xf0ece8,base:0xc8c0b4,frame:0x5a4a3a,curt:0xd8b0e0,wall:0xe8e0d4}
];
function art(mb,s,x,y,z,seed){   // 벽 그림 (side s: -1 왼쪽벽, 1 오른쪽벽 / 벽에 평행)
  var w=0.34+(seed%3)*0.08, h=0.44+(seed%2)*0.1;
  IB(mb,0x8a6a44,x,y,z,0.05,h+0.08,w+0.08); IB(mb,0xf8f2e4,x-s*0.026,y,z,0.02,h,w);
  var sky=[0xcfe8f5,0xf5d0c0,0xd8e8c8,0xe0d0f0][seed%4]; IB(mb,sky,x-s*0.04,y+h*0.12,z,0.01,h*0.6,w*0.9);
  IB(mb,[0x8fbf86,0xd9a090,0x7fae9a,0xc0a0d0][seed%4],x-s*0.045,y-h*0.22,z,0.01,h*0.3,w*0.9);
  IS(mb,0xffe08a,x-s*0.05,y+h*0.18,z+w*0.2,0.05,0.05,0.05);
}
var _rm=new T.Matrix4(), _rq=new T.Quaternion(), _re=new T.Euler(), _rp=new T.Vector3(), _rs=new T.Vector3();
function IPUT(mb,geo,c,x,y,z,sx,sy,sz,rx,ry,rz){ _re.set(rx||0,ry||0,rz||0); _rq.setFromEuler(_re); _rm.compose(_rp.set(x,y,z),_rq,_rs.set(sx,sy,sz)); mb.add(geo,c,_rm); }
function IB(mb,c,x,y,z,w,h,d,rx,ry,rz){ IPUT(mb,GB,c,x,y,z,w,h,d,rx,ry,rz); }
function IC(mb,c,x,y,z,r,h,rx,ry,rz){ IPUT(mb,GC,c,x,y,z,r,h,r,rx,ry,rz); }
function IS(mb,c,x,y,z,a,b,d){ IPUT(mb,GS,c,x,y,z,a,b,d); }
var RMAT=null, RGLOW={}, RFLOOR=null;
function roomMats(){ if(RMAT) return; RMAT=G3.mat(0xffffff,{roughness:0.9}); RMAT.vertexColors=true;
  Object.keys(GLOWS).forEach(function(k){ var m=G3.mat(GLOWS[k],{roughness:0.5}); m.emissive=new T.Color(GLOWS[k]); m.emissiveIntensity=0.85; RGLOW[k]=m; });
  RFLOOR=G3.mat(0x000000,{transparent:true,opacity:0.07}); RFLOOR.depthWrite=false; RFLOOR.polygonOffset=true; RFLOOR.polygonOffsetFactor=-2; RFLOOR.polygonOffsetUnits=-2; }
function decorateRoom(g,id){
  if(!g||!g.isObject3D||g.userData.__dd||SKIP_ROOM.test(id)) return; g.userData.__dd=1; roomMats();
  var h=hashStr(id), pal=ROOM_PAL[h%ROOM_PAL.length], mb=new MB(), gl={}, fl=new MB();
  function G(k){ return gl[k]||(gl[k]=new MB()); }
  // 몰딩 + 걸레받이
  IB(mb,pal.crown,0,2.84,3.575,5.4,0.09,0.09); [-1,1].forEach(function(s){ IB(mb,pal.crown,s*2.66,2.84,1.1,0.09,0.09,5.0); IB(mb,pal.base,s*2.675,0.08,1.2,0.05,0.16,5.0); });
  IB(mb,pal.base,0,0.03,3.6,5.4,0.06,0.04);
  // 벽 그림 (좌우 벽 2점씩, 방마다 위치 변주)
  [-1,1].forEach(function(s,si){ var x=s*2.69; art(mb,s,x,1.78,0.7+((h>>(si*3))%3)*0.15,h+si); if((h>>2)%2===si) art(mb,s,x,1.62,2.5,h+si+1); else IB(mb,0xf8f0dc,x-s*0.03,1.7,2.5,0.03,0.34,0.34); });
  // 창문 + 커튼 (한쪽 벽)
  var ws=((h>>4)&1)?1:-1, wx=ws*2.68, wz=1.55;
  IB(mb,0xf4ead8,wx,1.62,wz,0.05,1.04,0.84); G('sky').add(GB,0xffffff,(function(){ _re.set(0,0,0); _rq.setFromEuler(_re); return _rm.compose(_rp.set(wx-ws*0.03,1.62,wz),_rq,_rs.set(0.01,0.88,0.7)); })());
  IB(mb,0xf4ead8,wx-ws*0.03,1.62,wz,0.02,0.03,0.74); IB(mb,0xf4ead8,wx-ws*0.03,1.62,wz,0.02,0.92,0.03);
  IB(mb,pal.curt,wx-ws*0.07,1.62,wz-0.46,0.05,1.1,0.22); IB(mb,pal.curt,wx-ws*0.07,1.62,wz+0.46,0.05,1.1,0.22); IB(mb,0x8a6a44,wx-ws*0.07,2.2,wz,0.04,0.04,1.2);
  IB(mb,0xf4ead8,wx-ws*0.12,1.06,wz,0.18,0.04,0.96);
  // 창턱 화분
  IC(mb,0xc98a5a,wx-ws*0.15,1.14,wz-0.2,0.05,0.1); IS(mb,0x6fae5e,wx-ws*0.15,1.24,wz-0.2,0.08,0.07,0.08); IS(mb,[0xf5a3c7,0xffd27a,0xb99be0][h%3],wx-ws*0.15,1.3,wz-0.2,0.03,0.03,0.03);
  // 벽등
  [-1,1].forEach(function(s,si){ var z=(si?2.2:0.1)+((h>>6)%2)*0.15; if(ws===s&&Math.abs(z-wz)<0.8) z=wz+((z<wz)?-0.9:0.9); IB(mb,0x6a5a48,s*2.66,2.12,z,0.05,0.14,0.05); IB(mb,0x6a5a48,s*2.63,2.06,z,0.1,0.03,0.04); G('warm').add(GS,0xffffff,(function(){ _re.set(0,0,0); _rq.setFromEuler(_re); return _rm.compose(_rp.set(s*2.6,2.18,z),_rq,_rs.set(0.075,0.09,0.075)); })()); });
  // 벽 선반 + 소품 (한쪽 벽 안쪽 코너)
  var ss=-ws, sx=ss*2.62;
  IB(mb,0x9c7a4e,sx,1.35,2.95,0.16,0.04,0.8); IB(mb,0xb98a56,sx+ss*0.02,1.13,2.95,0.04,0.2,0.04);
  IB(mb,0xd9453a,sx,1.43,2.7,0.1,0.12,0.12); IB(mb,0x4a7ac8,sx,1.45,2.82,0.1,0.16,0.08); IB(mb,0x6fae6a,sx,1.42,2.92,0.1,0.1,0.1); IC(mb,0xe8c06a,sx,1.45,3.15,0.05,0.12); IC(mb,0xc98a5a,sx,1.43,3.28,0.05,0.1); IS(mb,0x6fae5e,sx,1.53,3.28,0.07,0.07,0.07);
  // 장식 줄전구 (일부 방)
  if(h%3!==0){ var cl=['warm','pink','blue','green']; for(var k=0;k<11;k++){ var x=-2.4+k*0.48, y=2.66-Math.sin(k/10*PI)*0.15; G(cl[(k+h)%4]).add(GS,0xffffff,(function(){ _re.set(0,0,0); _rq.setFromEuler(_re); return _rm.compose(_rp.set(x,y,3.52),_rq,_rs.set(0.035,0.035,0.035)); })()); } IC(mb,0x6a5a48,0,2.7,3.54,0.008,5.0,0,0,PI/2); }
  // 뒷벽 하단 줄무늬 띠(벽지 느낌)
  IB(mb,pal.wall,0,0.55,3.585,5.4,0.02,0.02); IB(mb,pal.base,0,1.0,3.58,5.4,0.03,0.03);
  // 바닥 마루결(반투명)
  for(var fz=-1.2;fz<3.5;fz+=0.5) IB(fl,0x000000,0,0.004,fz,5.5,0.002,0.012); for(var fx=-2.6,fi=0;fx<2.7;fx+=0.9,fi++){ IB(fl,0x000000,fx+(fi%2?0.3:0),0.004,0.8,0.012,0.002,0.5); }
  var m1=mb.mesh(RMAT); if(m1){ m1.userData.detail=1; g.add(m1); }
  Object.keys(gl).forEach(function(k){ var o=gl[k].mesh(RGLOW[k]); if(o){ g.add(o); } });
  var m2=fl.mesh(RFLOOR); if(m2){ m2.renderOrder=1; g.add(m2); }
}
function wrapRoom(id){ var R=window.ROOM_BUILDERS; var fn=R[id]; if(typeof fn!=='function'||fn.__dw||SKIP_ROOM.test(id)) return;
  var w=function(G3b,Kit){ var g=fn.apply(this,arguments); try{ decorateRoom(g,id); }catch(e){ console.warn('[detail] room '+id,e); } return g; };
  Object.keys(fn).forEach(function(k){ w[k]=fn[k]; }); w.__dw=1; R[id]=w; }
function wrapAllRooms(){ var R=window.ROOM_BUILDERS||{}; Object.keys(R).forEach(wrapRoom); }

/* ═════════════ 등록 ═════════════ */
var GR=null, GMATS={}, solidMat=null, tAcc=0, wrapT=0;
G3.register('detail',{
  build:function(G3){
    GR=new T.Group(); GR.name='life'; G3.scene.add(GR);
    lmSegs();
    (COL.doors?COL.doors():[]).forEach(function(d){ doors.push({x:d.x,z:d.z,r:d.r||1}); });
    var steps=[buildDoorDetails,buildRoadProps,buildRegions,buildMountains,buildWater,function(){ buildSigns(GR); }];
    steps.forEach(function(f){ try{ f(); }catch(e){ console.warn('[detail] '+(f.name||'step'),e); } });
    solidMat=G3.mat(0xffffff,{roughness:0.92}); solidMat.vertexColors=true;
    Object.keys(GLOWS).forEach(function(k){ var m=G3.mat(GLOWS[k],{roughness:0.5}); m.emissive=new T.Color(GLOWS[k]); m.emissiveIntensity=0.2; GMATS[k]=m; });
    var verts=0;
    Object.keys(CH).forEach(function(key){ var c=CH[key], o=c.mb.mesh(solidMat); if(o){ o.userData.spread=1; GR.add(o); verts+=c.mb.p.length/3; } c.obj=o; c.gobj={};
      Object.keys(c.gl).forEach(function(k){ var q=c.gl[k].mesh(GMATS[k]); if(q){ q.userData.spread=1; /* 여러 소품을 묶은 것: 땅을 고를 때 한 덩어리로 옮기지 않게 */ GR.add(q); c.gobj[k]=q; } }); c.mb=c.gl=null; /* 다 구웠으니 원본 배열은 놓아 준다 */ });
    window.DETAIL_CLEAR=function(test,soft){ var n=0, dirty=[]; function kill(mesh,a,b){ if(!mesh) return; var pa=mesh.geometry.attributes.position, arr=pa.array; if(b*3>arr.length) return; var x0=arr[a*3],y0=arr[a*3+1],z0=arr[a*3+2]; for(var i=a;i<b;i++){ arr[i*3]=x0; arr[i*3+1]=y0; arr[i*3+2]=z0; } if(dirty.indexOf(pa)<0) dirty.push(pa); }
      PREC.forEach(function(r){ if(r[7]||soft&&r[8].length||!test(r[0],r[1],r[2])) return; r[7]=1; n++; r[8].forEach(function(q){ if(q) q.dead=true; }); var c=r[3]; kill(c.obj,r[4],r[5]); Object.keys(r[6]).forEach(function(k){ var m=c.gobj&&c.gobj[k]; if(m&&r[6][k][1]>r[6][k][0]) kill(m,r[6][k][0]/3,r[6][k][1]/3); }); });
      dirty.forEach(function(pa){ pa.needsUpdate=true; }); return n; };
    try{ buildFlyers(GR); }catch(e){ console.warn('[detail] flyers',e); }
    wrapAllRooms();
    try{ var E=window.engine3d, oe=E&&E.enterRoom; if(oe&&!oe.__dw){ E.enterRoom=function(){ try{ wrapAllRooms(); }catch(e){} return oe.apply(this,arguments); }; E.enterRoom.__dw=1; } }catch(e){}
    if(window.DETAIL_DEBUG) window.DETAIL_STAT=STAT; console.log('[detail] props '+PLACED+' · verts '+verts+' · chunks '+Object.keys(CH).length);
  },
  update:function(dt,G3){
    var na=G3.night(); var warm=0.15+0.85*na;
    GMATS.warm.emissiveIntensity=warm; GMATS.red.emissiveIntensity=0.3+0.7*na; GMATS.pink.emissiveIntensity=warm; GMATS.sky.emissiveIntensity=0.5+0.2*na;
    GMATS.lava.emissiveIntensity=0.7+0.4*Math.sin(performance.now()/400); GMATS.blue.emissiveIntensity=0.35+0.6*na; GMATS.green.emissiveIntensity=warm;
    wrapT+=dt; if(wrapT>1.5){ wrapT=0; try{ wrapAllRooms(); }catch(e){} }
    try{ updateFlyers(dt||0.016,G3); }catch(e){}
  }
});
})();
