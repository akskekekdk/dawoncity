/* life.js — 생활감 모듈: 주민(NPC)·동물·탈것·하늘/분위기
 * G3.register('life', {build, update}). STYLE_GUIDE.md 부록의 구역 설계도/성능 예산을 따른다.
 * 모든 메시는 정점색 병합 지오메트리 + G3.mat(곡면 셰이더). 흩어진 군집은 InstancedMesh/Points.
 * 동물 모델은 로컬 +z 가 앞, NPC 는 -z 가 앞(카메라 쪽 얼굴).
 */
(function(){
'use strict';
var CL=window.COL||null;
var T, G, life, Pp, ents=[], built=false, frame=0, clock=0;
var seed=20241225;
function rnd(){ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }
function rr(a,b){ return a+(b-a)*rnd(); }
function pick(a){ return a[(rnd()*a.length)|0]; }
function wrapv(v,w){ return v-w*Math.floor(v/w+0.5); }
function angd(a){ return Math.atan2(Math.sin(a),Math.cos(a)); }

/* ───────── 월드 지식: 물/장애물 ───────── */
var LAKE_X=-4, LAKE_Z=58, LAKE_R=11;
var RV=[[-4,47],[6,38],[16,30],[27,26]];
function segD(x,z,a,b){ var ax=b[0]-a[0], az=b[1]-a[1], l=ax*ax+az*az, u=((x-a[0])*ax+(z-a[1])*az)/l; u=u<0?0:(u>1?1:u);
  var dx=x-(a[0]+ax*u), dz=z-(a[1]+az*u); return Math.sqrt(dx*dx+dz*dz); }
function riverD(x,z){ var m=1e9; for(var i=0;i<RV.length-1;i++){ var d=segD(x,z,RV[i],RV[i+1]); if(d<m) m=d; } return m; }
function water(x,z){
  if(x>25.6) return true;
  var dx=x-LAKE_X, dz=z-LAKE_Z;
  if(dx*dx+dz*dz<(LAKE_R+0.8)*(LAKE_R+0.8) && Math.abs(x)>1.5) return true;
  if(riverD(x,z)<2.1){
    var a=(x-6)*(x-6)+(z-38)*(z-38), b=(x-16)*(x-16)+(z-30)*(z-30);
    if(a>7.8 && b>7.8) return true;
  }
  return false;
}
var OBS=[], OB=[];
function blocked(x,z,r){ for(var i=0;i<OB.length;i++){ var o=OB[i], dx=x-o[0], dz=z-o[1], q=o[2]+r; if(dx*dx+dz*dz<q*q) return true; } return false; }
/* 솔리드/물 인지: COL(나무·건물·울타리·물) + 레거시 근사. leg=false 면 레거시 근사 원 무시(주민용) */
var settled=false, RC={};
/* 찻길 위인가(가게 앞 포장 마당은 아님). 길 찾기가 느려서 1칸(1m)마다 한 번만 재어 둔다 */
function onRoad(x,z){ if(!window.T2||!T2.pave||T2.pave(x,z)!==1) return false; var k=Math.round(x)*4096+Math.round(z), v=RC[k]; if(v===undefined){ v=true; try{ var r=window.TRAFFIC&&TRAFFIC.nearestRoad&&TRAFFIC.nearestRoad(x,z,null,16); v=!!r&&Math.hypot(r.x-x,r.z-z)<(r.rt&&r.rt.w?r.rt.w/2+.9:3.9); }catch(_){} RC[k]=v; } return v; }
function bad(x,z,r,leg){
  if(settled?onRoad(x,z):water(x,z)) return true;   /* 배치가 끝나면 옛 물 근사(x>25.6 은 모두 바다)는 쓰지 않는다 — 동쪽 사람·동물이 한 발짝도 못 걸었다 */
  if(CL){ if(CL.inWater(x,z)) return true; var p=CL.resolve(x,z,r), dx=p[0]-x, dz=p[1]-z; if(dx*dx+dz*dz>0.0009) return true; }
  return leg!==false && blocked(x,z,r);
}
function lineOK(x0,z0,x1,z1,r,leg){ var dx=x1-x0, dz=z1-z0, n=Math.ceil(Math.sqrt(dx*dx+dz*dz)/0.35)+1;
  for(var i=1;i<=n;i++){ var u=i/n; if(bad(x0+dx*u,z0+dz*u,r,leg)) return false; } return true; }
function scanBuildings(){
  var bg=G.scene.getObjectByName('buildings'); OB=OBS.slice(); if(!bg||(CL&&CL.count().solids>30)) return;
  var box=new T.Box3(), sz=new T.Vector3(), c=new T.Vector3();
  function visit(o,depth){ for(var i=0;i<o.children.length;i++){ var ch=o.children[i];
    if(ch.isInstancedMesh||ch.isLight||ch.isPoints) continue;
    box.setFromObject(ch); if(box.isEmpty()) continue; box.getSize(sz);
    if(sz.x<=10 && sz.z<=10){ if(sz.y>0.7){ box.getCenter(c); OB.push([c.x,c.z,Math.max(sz.x,sz.z)*0.46]); } }
    else if(depth<2) visit(ch,depth+1); } }
  visit(bg,0);
}

/* ───────── 지오메트리 빌더(정점색 병합) ───────── */
function NI(g){ var n=g.toNonIndexed(); g.dispose(); return n; }
var S,CY,CO,BX,TOR,ARC;
var _o, _col, _v, _nm;
function Builder(){ this.p=[]; this.n=[]; this.c=[]; }
Builder.prototype.add=function(geo,color,x,y,z,sx,sy,sz,rx,ry,rz){
  _o.position.set(x||0,y||0,z||0); _o.scale.set(sx,sy,sz); _o.rotation.set(rx||0,ry||0,rz||0); _o.updateMatrix();
  _nm.getNormalMatrix(_o.matrix);
  var pa=geo.attributes.position.array, na=geo.attributes.normal.array, fn=(typeof color==='function');
  if(!fn) _col.setHex(color);
  for(var i=0;i<pa.length;i+=3){
    _v.set(pa[i],pa[i+1],pa[i+2]);
    if(fn) _col.setHex(color(pa[i],pa[i+1],pa[i+2]));
    this.c.push(_col.r,_col.g,_col.b);
    _v.applyMatrix4(_o.matrix); this.p.push(_v.x,_v.y,_v.z);
    _v.set(na[i],na[i+1],na[i+2]).applyMatrix3(_nm).normalize(); this.n.push(_v.x,_v.y,_v.z);
  }
  return this;
};
Builder.prototype.sp=function(col,x,y,z,sx,sy,sz,rx,ry,rz){ return this.add(S,col,x,y,z,sx,sy===undefined?sx:sy,sz===undefined?sx:sz,rx,ry,rz); };
Builder.prototype.cy=function(col,x,y,z,rx,h,rz,a,b,c){ return this.add(CY,col,x,y,z,rx,h,rz===undefined?rx:rz,a,b,c); };
Builder.prototype.co=function(col,x,y,z,rx,h,rz,a,b,c){ return this.add(CO,col,x,y,z,rx,h,rz===undefined?rx:rz,a,b,c); };
Builder.prototype.bx=function(col,x,y,z,sx,sy,sz,a,b,c){ return this.add(BX,col,x,y,z,sx,sy,sz,a,b,c); };
Builder.prototype.tri=function(col,ax,ay,az,bx,by,bz,cx,cy,cz){
  var ux=bx-ax,uy=by-ay,uz=bz-az, vx=cx-ax,vy=cy-ay,vz=cz-az, nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;
  _col.setHex(col); nx/=l; ny/=l; nz/=l;
  this.p.push(ax,ay,az,bx,by,bz,cx,cy,cz);
  for(var i=0;i<3;i++){ this.n.push(nx,ny,nz); this.c.push(_col.r,_col.g,_col.b); }
  return this;
};
Builder.prototype.geo=function(){ var g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3)); g.computeBoundingSphere(); return g; };
var MV, MVD;       // 정점색 재질(단면/양면)
function mesh(b,dbl){ var m=new T.Mesh(b.geo(), dbl?MVD:MV); return m; }

/* ───────── 엔티티 공통 ───────── */
function addEnt(e,R){ if(e.leg===undefined) e.leg=true; var RR=Math.min(120,(R||45)*2.2); e.R2=RR*RR; life.add(e.g); ents.push(e); return e; }
function randIn(rc){ return [rr(rc[0],rc[1]), rr(rc[2],rc[3])]; }
function spawnPt(rc,r,leg){ for(var i=0;i<40;i++){ var p=randIn(rc); if(!bad(p[0],p[1],r,leg)) return p; } return randIn(rc); }

/* ───────── 주민 NPC ───────── */
var SKINS=[0xf2c9a6,0xe8bf9c,0xd9a77f,0xc58c63,0x9c6b4a,0xf6d5b8];
var HAIRS=[0x4a3a2e,0x35302d,0x7a5540,0xb0583a,0xe0c070,0xc8c8c8,0x8a6a44,0xe79ab0];
var TOPS=[0xe79ab0,0x7a9ccf,0xf0d86a,0x8bbf86,0xd98b7a,0xb99be0,0xf3e7d6,0x79b38a,0x9fd4d8,0xe8c06a];
var BOTS=[0x4a6aa0,0x6a5a4a,0x8a7a9a,0x5a7a68,0xc69f68,0x7a6a8a,0x9a7a8a];
var limbCache={};
function limbMesh(len,rad,col,endc){ var k=len+'|'+rad+'|'+col+'|'+endc, g=limbCache[k];
  if(!g){ var b=new Builder(); b.cy(col,0,-len/2,0,rad,len,rad); b.sp(endc,0,-len,0,rad*1.25,rad*1.05,rad*1.3); g=limbCache[k]=b.geo(); }
  return new T.Mesh(g,MV); }
function npcBody(o){
  var b=new Builder(), skin=o.skin;
  b.sp(o.top,0,0.44,0,0.2,0.256,0.172);
  b.sp(o.bot,0,0.27,0,0.175,0.12,0.155);
  b.cy(skin,0,0.655,0,0.065,0.07,0.065);
  b.sp(skin,0,0.83,0,0.21);
  // 얼굴: 눈 두 점 + 작은 미소 + 볼
  b.sp(0x3a2c28,-0.07,0.85,-0.19,0.026,0.032,0.018); b.sp(0x3a2c28,0.07,0.85,-0.19,0.026,0.032,0.018);
  b.add(ARC,0x8a4a40,0,0.785,-0.2,0.045,0.045,0.03,0,0,Math.PI);
  b.sp(0xf0a0a0,-0.125,0.8,-0.16,0.03,0.02,0.012); b.sp(0xf0a0a0,0.125,0.8,-0.16,0.03,0.02,0.012);
  // 머리카락
  var hc=o.hair, hs=o.hs;
  if(hs!==3 && o.hat!==2){ b.sp(hc,0,0.865,0.085,0.22,0.22,0.21); b.sp(hc,0,0.985,-0.1,0.15,0.07,0.1); }
  if(hs===3 && o.hat===0){ b.sp(hc,0,0.88,0.09,0.2,0.18,0.2); }
  if(hs===1){ b.sp(hc,0,1.08,0.05,0.085); }
  if(hs===2){ b.sp(hc,-0.2,0.78,0.1,0.075); b.sp(hc,0.2,0.78,0.1,0.075); }
  if(hs===4){ b.sp(hc,0,0.7,0.17,0.2,0.2,0.1); }   // 긴 머리
  // 모자
  if(o.hat===1){ b.cy(0xe8c878,0,0.995,0,0.33,0.025,0.33); b.sp(0xe8c878,0,1.0,0,0.18,0.14,0.18); b.cy(o.hatc,0,1.03,0,0.186,0.035,0.186); }
  if(o.hat===2){ b.sp(o.hatc,0,1.0,0.02,0.225,0.15,0.225); b.sp(0xf3e7d6,0,1.17,0.02,0.05); b.cy(o.hatc,0,0.9,0.03,0.222,0.06,0.222); }
  if(o.hat===3){ b.sp(o.hatc,0,1.0,0.02,0.22,0.14,0.22); b.sp(o.hatc,0,0.97,-0.2,0.13,0.025,0.1); }
  // 액세서리
  if(o.scarf){ b.add(TOR,o.scarf,0,0.63,0,0.13,0.13,0.13,Math.PI/2,0,0); b.bx(o.scarf,0.06,0.5,-0.15,0.07,0.2,0.03,0.1,0,0); }
  if(o.pack){ b.sp(o.pack,0,0.46,0.19,0.15,0.2,0.1); b.sp(0xf3e7d6,0,0.52,0.28,0.09,0.06,0.04); }
  if(o.basket){ b.cy(0xc69f68,0.26,0.28,-0.1,0.09,0.09,0.09); b.add(TOR,0x8a6a44,0.26,0.33,-0.1,0.09,0.09,0.09,Math.PI/2,0,0); b.sp(0xe79ab0,0.26,0.35,-0.1,0.05,0.03,0.05); }
  if(o.rod){ b.cy(0x8a6a44,0.24,0.89,-0.57,0.012,1.3,0.012,-0.927,0,0); b.cy(0xdddddd,0.24,0.78,-1.09,0.004,1.0,0.004); b.sp(0xd98b7a,0.24,0.28,-1.09,0.025); }
  if(o.extra) o.extra(b);
  return b;
}
var npcs=[];
function makeNPC(o){
  var g=new T.Group(), rig=new T.Group(); g.add(rig);
  var body=new T.Mesh(npcBody(o).geo(),MV); rig.add(body);
  var legL=limbMesh(0.24,0.055,o.bot,o.shoe||0x6a5a4a), legR=limbMesh(0.24,0.055,o.bot,o.shoe||0x6a5a4a);
  legL.position.set(-0.075,0.24,0); legR.position.set(0.075,0.24,0); rig.add(legL); rig.add(legR);
  var armL=limbMesh(0.24,0.042,o.top,o.skin), armR=limbMesh(0.24,0.042,o.top,o.skin);
  armL.position.set(-0.185,0.555,0); armR.position.set(0.185,0.555,0); armL.rotation.z=0.18; armR.rotation.z=-0.18; rig.add(armL); rig.add(armR);
  g.scale.setScalar(o.sc||1);
  var e={g:g,rig:rig,legL:legL,legR:legR,armL:armL,armR:armR,upd:npcUpd,x:0,z:0,yaw:0,ty:0,mode:0,timer:rr(0.5,4),tx:0,tz:0,spd:rr(0.5,0.8),ph:rr(0,6),amp:0,
    rect:o.rect,step:o.step||9,fixed:!!o.fixed,wave:0,wcool:rr(2,10),leader:null,buddy:null,ox:0,oz:0,seed:rnd()*10,sc:o.sc||1};
  var p=spawnPt(o.rect,0.4,true); e.x=e.tx=p[0]; e.z=e.tz=p[1]; e.yaw=e.ty=rnd()*6.28;
  if(o.fixed){ e.x=e.tx=o.fx; e.z=e.tz=o.fz; e.yaw=e.ty=o.fyaw; armL.rotation.x=1.0; armR.rotation.x=1.15; armL.rotation.z=0.05; armR.rotation.z=-0.05; }
  g.position.set(e.x,0,e.z); g.rotation.y=e.yaw;
  npcs.push(e); return addEnt(e,44);
}
function npcPick(e){
  for(var i=0;i<8;i++){ var a=rnd()*6.283, d=rr(2.5,e.step), x=e.x+Math.sin(a)*d, z=e.z+Math.cos(a)*d, rc=e.rect;
    if(x<rc[0]||x>rc[1]||z<rc[2]||z>rc[3]) continue;
    if(bad(x,z,0.35,true)||!lineOK(e.x,e.z,x,z,0.35,true)) continue;
    e.tx=x; e.tz=z; e.mode=1; return; }
  e.timer=rr(1,3);
}
function npcUpd(e,dt,t){
  var L=e.leader, P=Pp;
  if(L && !e.fixed){ var gx=L.tx+e.ox, gz=L.tz+e.oz; if(Math.abs(gx-e.tx)+Math.abs(gz-e.tz)>0.05){ if(!bad(gx,gz,0.3,true)&&lineOK(e.x,e.z,gx,gz,0.3,true)){ e.tx=gx; e.tz=gz; } else { e.tx=L.tx; e.tz=L.tz; } e.mode=1; } }
  if(e.mode===1){
    var dx=e.tx-e.x, dz=e.tz-e.z, d=Math.sqrt(dx*dx+dz*dz);
    if(d<0.12){ e.mode=0; e.timer=rr(3,8); }
    else { var st=Math.min(d,e.spd*(L?1.08:1)*dt); e.x+=dx/d*st; e.z+=dz/d*st; e.ph+=dt*e.spd*9; e.ty=Math.atan2(-dx,-dz); }
  } else if(!L && !e.fixed){ e.timer-=dt; if(e.timer<=0) npcPick(e); }
  e.amp+=((e.mode===1?1:0)-e.amp)*Math.min(1,dt*8);
  if(e.mode===0 && !e.fixed){
    var px=P.px-e.x, pz=P.pz-e.z, pd=px*px+pz*pz; e.wcool-=dt;
    if(e.wave<=0 && e.wcool<=0 && pd<42 && pd>2.5){ e.wave=2.2; e.wcool=rr(14,26); }
    if(e.wave>0){ e.ty=Math.atan2(-px,-pz); }
    else if(e.buddy){ e.ty=Math.atan2(-(e.buddy.x-e.x),-(e.buddy.z-e.z)); }
  }
  if(!e.fixed){ e.yaw+=angd(e.ty-e.yaw)*Math.min(1,dt*7); }
  var g=e.g; g.position.x=e.x; g.position.z=e.z; g.rotation.y=e.yaw;
  var rig=e.rig;
  if(e.fixed){ rig.rotation.x=Math.sin(t*0.9+e.seed)*0.03; rig.position.y=Math.sin(t*1.6+e.seed)*0.005; e.armL.rotation.x=1.0+Math.sin(t*0.9+e.seed)*0.08; e.armR.rotation.x=1.15+Math.sin(t*0.9+e.seed)*0.08; return; }
  var sw=Math.sin(e.ph)*0.75*e.amp;
  e.legL.rotation.x=sw; e.legR.rotation.x=-sw; e.armL.rotation.x=-sw*0.9; e.armR.rotation.x=sw*0.9; e.armR.rotation.z=-0.18;
  rig.position.y=Math.abs(Math.sin(e.ph))*0.03*e.amp+Math.sin(t*2+e.seed)*0.005*(1-e.amp);
  rig.rotation.z=Math.sin(e.ph)*0.04*e.amp;
  if(e.mode===0){
    if(e.buddy){ e.armL.rotation.x=Math.sin(t*3.1+e.seed)*0.3; e.armR.rotation.x=-0.5+Math.sin(t*2.3+e.seed)*0.3; rig.rotation.z=Math.sin(t*2.2+e.seed)*0.03; }
    if(e.wave>0){ e.wave-=dt; e.armR.rotation.x=0; e.armR.rotation.z=2.55+Math.sin(t*11)*0.35; }
  }
}
var NPC_ZONES=[
  {rect:[-8,8,-2.6,3.2],n:3,kind:'stroll'},
  {rect:[-7,7,16.5,21.5],n:3,kind:'stroll'},
  {rect:[-9,9,25,39],n:8,kind:'stroll'},
  {rect:[12,23,0,24],n:3,kind:'stroll'},
  {rect:[-32,-23,-4,10],n:3,kind:'farm'},
  {rect:[-32,-16,20,36],n:2,kind:'farm'},
  {rect:[14,32,44,76],n:3,kind:'hike'},
  {rect:[-32,-14,44,76],n:3,kind:'hike'},
  {rect:[-21,-12,46,56],n:2,kind:'kid'},
  {rect:[12,21,46,56],n:2,kind:'kid'}
];
function npcCfg(kind,rect){
  var o={rect:rect,skin:pick(SKINS),hair:pick(HAIRS),top:pick(TOPS),bot:pick(BOTS),hs:(rnd()*5)|0,hat:0,hatc:pick(TOPS),sc:rr(0.92,1.08)};
  if(kind==='stroll'){ if(rnd()<0.3) o.hat=1+((rnd()*3)|0); if(rnd()<0.3) o.scarf=pick(TOPS); if(rnd()<0.2) o.pack=pick(BOTS); }
  if(kind==='farm'){ o.hat=1; o.hatc=pick([0xd98b7a,0x7a9ccf,0xe79ab0]); o.basket=rnd()<0.6; o.top=pick([0xf3e7d6,0x8bbf86,0xe8c06a,0x7a9ccf]); o.bot=pick([0x6a5a4a,0x4a6aa0]); o.step=12; }
  if(kind==='hike'){ o.hat=(rnd()<0.5)?2:3; o.pack=pick([0xd98b7a,0x79b38a,0xe8c06a]); o.scarf=rnd()<0.5?pick(TOPS):0; o.spdm=1; o.step=14; }
  if(kind==='kid'){ o.sc=rr(0.7,0.78); o.hs=(rnd()<0.5)?2:1; if(rnd()<0.4){ o.hat=2; } o.step=6; }
  return o;
}

/* ───────── 동물 모델 ───────── */
function mkSheep(){ var b=new Builder(), W=0xf6f1e6, D=0x6b5a50;
  b.sp(W,0,0.36,0,0.24,0.22,0.32); b.sp(W,0.12,0.44,0.1,0.15,0.14,0.16); b.sp(W,-0.12,0.44,-0.1,0.15,0.14,0.16); b.sp(W,0,0.52,0,0.17,0.13,0.2);
  b.sp(D,0,0.4,0.32,0.1,0.11,0.12); b.sp(W,0,0.5,0.28,0.09,0.05,0.07);
  b.sp(D,0.11,0.44,0.3,0.07,0.03,0.04,0,0,0.4); b.sp(D,-0.11,0.44,0.3,0.07,0.03,0.04,0,0,-0.4);
  b.sp(0x2a2220,0.045,0.42,0.41,0.016); b.sp(0x2a2220,-0.045,0.42,0.41,0.016);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ b.cy(D,q[0]*0.1,0.1,q[1]*0.15,0.032,0.2,0.032); });
  b.sp(W,0,0.38,-0.3,0.07); return b; }
function mkCow(){ var b=new Builder(), W=0xf7f2ea, B=0x7a5a44;
  b.sp(W,0,0.52,0,0.27,0.27,0.46); b.sp(B,0.14,0.6,0.1,0.14,0.12,0.15); b.sp(B,-0.16,0.5,-0.22,0.12,0.12,0.14); b.sp(B,0.2,0.46,-0.18,0.08,0.09,0.09);
  b.sp(W,0,0.58,0.5,0.15,0.14,0.17); b.sp(B,0.08,0.66,0.46,0.07,0.06,0.07); b.sp(0xe8a8a0,0,0.52,0.64,0.1,0.075,0.07);
  b.sp(0x2a2220,0.07,0.6,0.62,0.02); b.sp(0x2a2220,-0.07,0.6,0.62,0.02);
  b.co(0xf3e7d6,0.1,0.73,0.46,0.03,0.1,0.03,0,0,-0.4); b.co(0xf3e7d6,-0.1,0.73,0.46,0.03,0.1,0.03,0,0,0.4);
  b.sp(B,0.17,0.62,0.45,0.08,0.035,0.05,0,0,0.3); b.sp(W,-0.17,0.62,0.45,0.08,0.035,0.05,0,0,-0.3);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ b.cy(W,q[0]*0.13,0.17,q[1]*0.27,0.045,0.34,0.045); b.cy(0x5a4636,q[0]*0.13,0.03,q[1]*0.27,0.048,0.06,0.048); });
  b.sp(0xe8a8a0,0,0.3,-0.12,0.08,0.06,0.09); b.cy(W,0,0.5,-0.5,0.014,0.32,0.014,0.4,0,0); b.sp(B,0,0.34,-0.57,0.04,0.07,0.04); return b; }
function mkPig(){ var b=new Builder(), P=0xf2b6b4;
  b.sp(P,0,0.3,0,0.22,0.2,0.3); b.sp(P,0,0.34,0.3,0.15,0.14,0.14); b.cy(0xe89a9a,0,0.31,0.43,0.065,0.06,0.065,Math.PI/2,0,0);
  b.sp(0x8a4a4a,0.02,0.31,0.465,0.012); b.sp(0x8a4a4a,-0.02,0.31,0.465,0.012);
  b.co(0xe89a9a,0.09,0.46,0.3,0.05,0.09,0.05,0,0,-0.5); b.co(0xe89a9a,-0.09,0.46,0.3,0.05,0.09,0.05,0,0,0.5);
  b.sp(0x2a2220,0.06,0.37,0.42,0.016); b.sp(0x2a2220,-0.06,0.37,0.42,0.016);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ b.cy(0xe89a9a,q[0]*0.1,0.07,q[1]*0.17,0.04,0.14,0.04); });
  b.add(TOR,0xe89a9a,0,0.36,-0.31,0.06,0.06,0.06,0,0,0); return b; }
function mkChicken(){ var b=new Builder(), W=0xfbf6ea;
  b.sp(W,0,0.2,0,0.12,0.12,0.16); b.sp(W,0,0.33,0.12,0.065); b.co(0xf0a850,0,0.325,0.19,0.025,0.06,0.025,Math.PI/2,0,0);
  b.sp(0xd9564a,0,0.405,0.12,0.03,0.035,0.045); b.sp(0xd9564a,0,0.29,0.18,0.015,0.03,0.015);
  b.sp(0x2a2220,0.04,0.34,0.15,0.011); b.sp(0x2a2220,-0.04,0.34,0.15,0.011);
  b.sp(W,0,0.26,-0.15,0.04,0.1,0.08,-0.5,0,0); b.sp(0xe8d8b8,0.1,0.21,0,0.03,0.07,0.11); b.sp(0xe8d8b8,-0.1,0.21,0,0.03,0.07,0.11);
  b.cy(0xf0a850,0.04,0.06,0,0.01,0.12,0.01); b.cy(0xf0a850,-0.04,0.06,0,0.01,0.12,0.01); return b; }
function mkRabbit(c){ var b=new Builder(), W=c||0xece4da;
  b.sp(W,0,0.14,0,0.12,0.11,0.16); b.sp(W,0,0.21,0.15,0.085); b.sp(W,0.035,0.37,0.13,0.03,0.12,0.022,0.2,0,-0.15); b.sp(W,-0.035,0.37,0.13,0.03,0.12,0.022,0.2,0,0.15);
  b.sp(0xe8a8a8,0.036,0.36,0.14,0.016,0.08,0.01,0.2,0,-0.15); b.sp(0xe8a8a8,-0.036,0.36,0.14,0.016,0.08,0.01,0.2,0,0.15);
  b.sp(0x2a2220,0.04,0.23,0.22,0.013); b.sp(0x2a2220,-0.04,0.23,0.22,0.013); b.sp(0xe8a8a8,0,0.2,0.235,0.015);
  b.sp(0xffffff,0,0.15,-0.17,0.055); b.sp(W,0.07,0.04,0.08,0.04,0.04,0.09); b.sp(W,-0.07,0.04,0.08,0.04,0.04,0.09); return b; }
function mkDeer(){ var b=new Builder(), T1=0xc9966a, L=0xf3e7d6;
  b.sp(T1,0,0.66,0,0.2,0.2,0.38); b.sp(L,0,0.58,0.1,0.14,0.1,0.22);
  b.cy(T1,0,0.92,0.32,0.07,0.38,0.07,0.55,0,0); b.sp(T1,0,1.08,0.42,0.095,0.09,0.15);
  b.sp(0x5a4636,0,1.05,0.55,0.04); b.sp(0x2a2220,0.06,1.11,0.48,0.015); b.sp(0x2a2220,-0.06,1.11,0.48,0.015);
  b.sp(T1,0.09,1.17,0.36,0.04,0.07,0.025,0,0,-0.6); b.sp(T1,-0.09,1.17,0.36,0.04,0.07,0.025,0,0,0.6);
  b.cy(0xe6d2a8,0.05,1.27,0.34,0.012,0.2,0.012,0,0,-0.4); b.cy(0xe6d2a8,-0.05,1.27,0.34,0.012,0.2,0.012,0,0,0.4);
  [[0.07,0.3],[-0.07,0.3],[0.07,-0.3],[-0.07,-0.3]].forEach(function(q){ b.cy(T1,q[0]*1.4,0.26,q[1]*0.9,0.032,0.52,0.032); b.cy(0x5a4636,q[0]*1.4,0.02,q[1]*0.9,0.034,0.05,0.034); });
  [[0.1,0.76,0.05],[-0.12,0.74,-0.12],[0.14,0.7,-0.2],[-0.08,0.8,0.12]].forEach(function(q){ b.sp(L,q[0],q[1],q[2],0.03,0.02,0.03); });
  b.sp(L,0,0.7,-0.4,0.05); return b; }
function mkCat(c,sit){ var b=new Builder(), D=0xfaf4ea;
  if(sit){
    b.sp(c,0,0.18,0,0.12,0.17,0.12); b.sp(c,0,0.38,0.03,0.1,0.09,0.09); b.co(c,0.055,0.47,0.03,0.035,0.07,0.03,0,0,-0.2); b.co(c,-0.055,0.47,0.03,0.035,0.07,0.03,0,0,0.2);
    b.sp(0x2a2220,0.04,0.395,0.105,0.012); b.sp(0x2a2220,-0.04,0.395,0.105,0.012); b.sp(0xe8a8a8,0,0.37,0.115,0.012);
    b.sp(D,0,0.14,0.1,0.07,0.1,0.04); b.add(TOR,c,0.06,0.07,-0.1,0.13,0.13,0.13,Math.PI/2,0,0);
  } else {
    var K=new T.Color(c).multiplyScalar(.72).getHex();
    b.sp(c,0,0.205,0,0.082,0.085,0.17); b.sp(c,0,0.21,0.12,0.078,0.088,0.09); b.sp(c,0,0.212,-0.12,0.084,0.092,0.095); b.sp(c,0,0.265,0.18,0.05,0.07,0.06,0.5,0,0); b.sp(c,0,0.325,0.225,0.08,0.072,0.074);
    b.co(c,0.048,0.402,0.215,0.03,0.062,0.024,0,0,-0.2); b.co(c,-0.048,0.402,0.215,0.03,0.062,0.024,0,0,0.2); b.co(0xe8a8a8,0.047,0.396,0.226,0.017,0.04,0.012,0,0,-0.2); b.co(0xe8a8a8,-0.047,0.396,0.226,0.017,0.04,0.012,0,0,0.2);
    b.sp(D,0,0.302,0.285,0.036,0.026,0.026); b.sp(0xe07a80,0,0.314,0.31,0.009,0.007,0.006); b.sp(0x2a2220,0.034,0.337,0.289,0.011,0.014,0.008); b.sp(0x2a2220,-0.034,0.337,0.289,0.011,0.014,0.008);
    b.sp(D,0,0.17,0.15,0.055,0.055,0.06); [-.13,-.05,.03].forEach(function(z){ b.sp(K,0,0.262,z,0.05,0.036,0.014); });
    [[0.275,-0.215,-0.95,0.022],[0.345,-0.262,-0.35,0.019],[0.42,-0.263,0.35,0.017],[0.478,-0.225,0.95,0.014]].forEach(function(q,i){ b.cy(i===3?K:c,0,q[0],q[1],q[3],0.1,q[3],q[2],0,0); b.sp(i===3?K:c,0,q[0]+Math.cos(q[2])*.05,q[1]+Math.sin(q[2])*.05,q[3]); });
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ b.cy(c,q[0]*0.05,0.09,q[1]*0.125,0.021,0.18,0.021); b.sp(D,q[0]*0.05,0.018,q[1]*0.125+0.012,0.026,0.018,0.034); });
  } return b; }
function mkSquirrel(){ var b=new Builder(), C=0xb5703a;
  b.sp(C,0,0.15,0,0.07,0.09,0.1,0.4,0,0); b.sp(C,0,0.25,0.07,0.06); b.sp(0xf3e7d6,0,0.12,0.08,0.05,0.06,0.04);
  b.sp(C,0.035,0.31,0.06,0.02,0.035,0.015); b.sp(C,-0.035,0.31,0.06,0.02,0.035,0.015);
  b.sp(0x2a2220,0.03,0.26,0.12,0.01); b.sp(0x2a2220,-0.03,0.26,0.12,0.01);
  b.sp(C,0,0.27,-0.13,0.06,0.17,0.07,-0.25,0,0); b.sp(0xd9965a,0,0.3,-0.14,0.04,0.12,0.045,-0.25,0,0); return b; }
function mkCrab(){ var b=new Builder(), R=0xe0705a;
  b.sp(R,0,0.07,0,0.11,0.06,0.08); b.sp(R,0.04,0.13,0.05,0.016,0.035,0.016); b.sp(R,-0.04,0.13,0.05,0.016,0.035,0.016);
  b.sp(0x2a2220,0.04,0.16,0.05,0.012); b.sp(0x2a2220,-0.04,0.16,0.05,0.012);
  b.sp(R,0.15,0.09,0.08,0.05,0.04,0.05); b.sp(R,-0.15,0.09,0.08,0.05,0.04,0.05); b.cy(R,0.12,0.08,0.06,0.012,0.08,0.012,0,0,-1.2); b.cy(R,-0.12,0.08,0.06,0.012,0.08,0.012,0,0,1.2);
  for(var i=0;i<3;i++){ var zz=-0.04+i*0.04; b.cy(0xc85a48,0.13,0.04,zz,0.008,0.1,0.008,0,0,-0.9); b.cy(0xc85a48,-0.13,0.04,zz,0.008,0.1,0.008,0,0,0.9); }
  return b; }
function mkDuck(m){ var b=new Builder(), W=m?0xb89a78:0xfbf6e8, H=m?0x4f9a7a:0xfbf6e8;
  b.sp(W,0,0.09,0,0.1,0.08,0.13); b.sp(W,0,0.13,-0.12,0.05,0.04,0.06,-0.5,0,0); b.sp(m?0x9a7a58:0xece4d4,0.085,0.11,-0.01,0.025,0.06,0.09); b.sp(m?0x9a7a58:0xece4d4,-0.085,0.11,-0.01,0.025,0.06,0.09);
  b.sp(H,0,0.21,0.1,0.06); b.sp(0xf0a850,0,0.2,0.17,0.04,0.016,0.04);
  b.sp(0x2a2220,0.04,0.225,0.14,0.011); b.sp(0x2a2220,-0.04,0.225,0.14,0.011); return b; }
function mkSwan(){ var b=new Builder(), W=0xfdfaf2;
  b.sp(W,0,0.17,0,0.17,0.12,0.24); b.sp(W,0,0.25,-0.16,0.08,0.07,0.1,-0.4,0,0); b.sp(W,0.15,0.23,-0.02,0.04,0.09,0.2,0,0,-0.2); b.sp(W,-0.15,0.23,-0.02,0.04,0.09,0.2,0,0,0.2);
  b.sp(W,0,0.3,0.2,0.055); b.sp(W,0,0.42,0.23,0.045); b.sp(W,0,0.53,0.22,0.042); b.sp(W,0,0.6,0.24,0.05);
  b.sp(0xf0a060,0,0.59,0.31,0.03,0.022,0.045); b.sp(0x2a2220,0,0.6,0.28,0.025,0.012,0.012); return b; }
function mkFish(c,s){ var b=new Builder();
  b.sp(c,0,0,0,0.05*s,0.06*s,0.14*s); b.co(c,0,0,-0.16*s,0.05*s,0.1*s,0.012*s,-Math.PI/2,0,0); b.sp(0xffffff,0.03*s,0.02*s,0.08*s,0.01*s); b.sp(0xffffff,-0.03*s,0.02*s,0.08*s,0.01*s); return b; }
function mkGull(){ var b=new Builder(), W=0xfbfbf8;
  b.sp(W,0,0.14,0,0.07,0.07,0.13); b.sp(0xb8c0c8,0.065,0.16,-0.03,0.022,0.05,0.1); b.sp(0xb8c0c8,-0.065,0.16,-0.03,0.022,0.05,0.1);
  b.sp(W,0,0.24,0.1,0.05); b.co(0xf0b050,0,0.235,0.17,0.016,0.06,0.016,Math.PI/2,0,0); b.sp(0x2a2220,0.03,0.255,0.13,0.01); b.sp(0x2a2220,-0.03,0.255,0.13,0.01);
  b.sp(0xb8c0c8,0,0.16,-0.15,0.04,0.02,0.06); b.cy(0xf0b050,0.03,0.04,0,0.007,0.08,0.007); b.cy(0xf0b050,-0.03,0.04,0,0.007,0.08,0.007); return b; }
function mkBoat(sail){ var b=new Builder(), H=sail?0xf3e7d6:0xa6744a;
  b.sp(H,0,0.04,0,0.5,0.2,1.25); b.sp(sail?0xd98b7a:0xc9a070,0,0.14,0,0.4,0.08,1.05);
  if(sail){ b.cy(0x8a6a44,0,1.2,0.1,0.035,2.2,0.035); b.tri(0xfdfaf2,0,2.2,0.1,0,0.35,0.1,0,0.35,-0.9); b.tri(sail===2?0xe8c06a:0x9fc4e8,0,2.05,0.18,0,0.35,0.18,0,0.35,1.0); b.sp(0xd98b7a,0,2.25,0.1,0.07); }
  else { b.cy(0x8a6a44,0.45,0.18,0.1,0.015,1.0,0.015,0,0,1.0); b.cy(0x8a6a44,-0.45,0.18,0.1,0.015,1.0,0.015,0,0,-1.0);
    b.sp(0x7a9ccf,0,0.3,-0.1,0.17,0.2,0.14); b.sp(0xf2c9a6,0,0.56,-0.1,0.12); b.sp(0xe8c878,0,0.64,-0.1,0.2,0.04,0.2); b.sp(0x8a4a40,0,0.56,-0.215,0.02); }
  return b; }
function mkKite(c1,c2){ var b=new Builder();
  b.tri(c1,0,0.6,0,0.4,0,0,0,-0.1,0.05); b.tri(c1,0,0.6,0,-0.4,0,0,0,-0.1,0.05); b.tri(c2,0,-0.1,0.05,0.4,0,0,0,-0.9,0.1); b.tri(c2,0,-0.1,0.05,-0.4,0,0,0,-0.9,0.1);
  for(var i=0;i<5;i++){ b.sp(i%2?0xe79ab0:0xf0d86a,Math.sin(i*1.3)*0.08,-1.1-i*0.28,0.1,0.07,0.1,0.02); } return b; }
function mkBalloon(){ var b=new Builder(), cols=[0xd98b7a,0xf3e7d6,0x7a9ccf,0xe8c06a,0x79b38a,0xf3e7d6];
  b.sp(function(x,y,z){ var a=Math.atan2(x,z); var k=Math.floor((a+Math.PI)/(Math.PI*2)*12)%6; return cols[(k+6)%6]; },0,1.9,0,1.5,1.8,1.5);
  b.co(0xd98b7a,0,0.35,0,0.5,0.5,0.5,Math.PI,0,0);
  b.bx(0xa6744a,0,-0.55,0,0.5,0.4,0.5); b.bx(0x8a6a44,0,-0.34,0,0.55,0.05,0.55);
  [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(function(q){ b.cy(0x8a6a44,q[0]*0.2,-0.05,q[1]*0.2,0.008,0.75,0.008,q[1]*0.15,0,-q[0]*0.15); });
  b.sp(0xf0a040,0,0.12,0,0.07,0.1,0.07); return b; }

/* ───────── 걷는 동물 일반 ───────── */
function walkPick(e){
  for(var i=0;i<8;i++){ var a=rnd()*6.283, d=rr(e.d0,e.d1), x=e.x+Math.sin(a)*d, z=e.z+Math.cos(a)*d, rc=e.rect;
    if(x<rc[0]||x>rc[1]||z<rc[2]||z>rc[3]) continue;
    if(bad(x,z,e.rad,e.leg)||!lineOK(e.x,e.z,x,z,e.rad,e.leg)) continue;
    e.tx=x; e.tz=z; e.moving=true; return; }
  e.timer=rr(1,2);
}
function walkUpd(e,dt,t){
  if(e.moving){
    var dx=e.tx-e.x, dz=e.tz-e.z, d=Math.sqrt(dx*dx+dz*dz);
    if(d<0.1){ e.moving=false; e.timer=rr(e.p0,e.p1); }
    else { var sp=e.spd; if(e.hop) sp*=0.1+Math.abs(Math.sin(e.ph))*1.1; var st=Math.min(d,sp*dt); e.x+=dx/d*st; e.z+=dz/d*st; e.ph+=dt*e.ps; if(!e.side) e.ty=Math.atan2(dx,dz); }
  } else { e.timer-=dt; if(e.timer<=0) walkPick(e); }
  e.yaw+=angd(e.ty-e.yaw)*Math.min(1,dt*6);
  var g=e.g, rig=e.rig; g.position.x=e.x; g.position.z=e.z; g.rotation.y=e.yaw;
  if(e.moving){
    if(e.hop){ var s=Math.sin(e.ph); rig.position.y=Math.abs(s)*e.hh; rig.rotation.x=-Math.cos(e.ph)*0.25; }
    else { rig.position.y=Math.abs(Math.sin(e.ph))*0.02*e.sc; rig.rotation.z=Math.sin(e.ph)*0.07; rig.rotation.x=0; }
  } else {
    rig.position.y=0; rig.rotation.z=0;
    if(e.idle===1) rig.rotation.x=0.32*(Math.sin(t*0.6+e.seed)*0.5+0.5);
    else if(e.idle===2) rig.rotation.x=0.55*Math.max(0,Math.sin(t*8+e.seed*3))*(Math.sin(t*0.9+e.seed)>0?1:0);
    else if(e.idle===3) rig.rotation.x=Math.sin(t*1.2+e.seed)*0.05;
    else rig.rotation.x=0;
  }
}
function addWalker(builder,rc,o){
  var g=new T.Group(), rig=new T.Group(); g.add(rig); rig.add(mesh(builder));
  var sc=o.sc||1; g.scale.setScalar(sc);
  var e={g:g,rig:rig,upd:walkUpd,rect:rc,x:0,z:0,yaw:rnd()*6.28,ty:0,tx:0,tz:0,moving:false,timer:rr(0,4),ph:rnd()*6,ps:o.ps||6,spd:o.spd||0.4,
    hop:!!o.hop,hh:o.hh||0.12,side:!!o.side,idle:o.idle||0,d0:o.d0||1.5,d1:o.d1||5,p0:o.p0||2,p1:o.p1||6,rad:o.rad||0.35,seed:rnd()*10,sc:sc,y0:0,leg:o.leg!==false};
  var p=spawnPt(rc,e.rad,e.leg); e.x=e.tx=p[0]; e.z=e.tz=p[1]; e.ty=e.yaw; if(o.yaw!==undefined) e.ty=e.yaw=o.yaw;
  g.position.set(e.x,o.y0||0,e.z); g.rotation.y=e.yaw; return addEnt(e,o.R||42);
}
function addStatic(builder,x,y,z,yaw,upd,R,sc){
  var g=new T.Group(), rig=new T.Group(); g.add(rig); rig.add(mesh(builder)); g.position.set(x,y,z); g.rotation.y=yaw; if(sc) g.scale.setScalar(sc);
  return addEnt({g:g,rig:rig,upd:upd,x:x,z:z,yaw:yaw,seed:rnd()*10,y0:y,ox:x,oz:z},R||42);
}

/* ───────── 물새/물고기/보트(타원·궤도 이동) ───────── */
var RVL=[], RVT=0;
function rvPoint(s,out){ var d=s*RVT; for(var i=0;i<RVL.length;i++){ if(d<=RVL[i]||i===RVL.length-1){ var a=RV[i], b=RV[i+1], u=Math.min(1,d/RVL[i]); out[0]=a[0]+(b[0]-a[0])*u; out[1]=a[1]+(b[1]-a[1])*u; return; } d-=RVL[i]; } }
var _rp=[0,0];
/* 부두·다리를 뚫고 지나가지 않게: 타원 뱃길에서 몸집만큼 둘레가 모두 물인 가장 긴 구간만 오간다 */
function wet(x,z,p){ for(var i=-1;i<8;i++){ var a=i*.785, q=i<0?0:p, X=x+Math.cos(a)*q, Z=z+Math.sin(a)*q; if(!CL.inWater(X,Z)||CL.onBridge&&CL.onBridge(X,Z)) return false; } return true; }
function arcOf(at,p){ var N=96, ok=[], i, j, b=0, bi=0; for(i=0;i<N;i++) ok[i]=wet.apply(null,at(i/N*6.2832).concat(p)); if(ok.every(function(v){ return v; })) return null; for(i=0;i<N;i++){ if(!ok[i]||ok[(i+N-1)%N]) continue; for(j=0;j<N&&ok[(i+j)%N];j++); if(j>b){ b=j; bi=i; } } return b<5?false:[bi/N*6.2832,(bi+b-1)/N*6.2832]; }
function sail(e,dt,at,p,ease){ if(e.arc===undefined){ if(!settled||!CL){ e.a+=dt*e.w; return; } var A=false, k; for(k=0;k<6&&!A&&A!==null;k++){ e.k=[1,.8,1.15,.62,1.3,.45][k]; A=arcOf(at,p); } e.arc=A; if(A===false){ e.R2=-1; e.g.visible=false; } else if(A){ var a=((e.a-A[0])%6.2832+6.2832)%6.2832+A[0]; e.a=a>A[1]?A[0]+rnd()*(A[1]-A[0]):a; } e.cw=e.w; }
  if(e.arc){ if(e.a>e.arc[1]) e.w=-Math.abs(e.w); else if(e.a<e.arc[0]) e.w=Math.abs(e.w); } e.cw+=(e.w-e.cw)*Math.min(1,dt*ease); e.a+=dt*e.cw; if(e.arc) e.a=Math.max(e.arc[0]-.04,Math.min(e.arc[1]+.04,e.a)); }
function lakeFowlUpd(e,dt,t){
  sail(e,dt,function(a){ var r=e.r*(e.k||1); return [LAKE_X+Math.cos(a)*r,LAKE_Z+Math.sin(a)*r*.95]; },1.35,1.5); var r=e.r*(e.k||1)+Math.sin(t*0.2+e.seed)*.7, ca=Math.cos(e.a), sa=Math.sin(e.a);
  var nx=LAKE_X+ca*r, nz=LAKE_Z+sa*r*0.95; var dx=nx-e.x, dz=nz-e.z; e.x=nx; e.z=nz;
  if(dx*dx+dz*dz>1e-8) e.ty=Math.atan2(dx,dz);
  e.yaw+=angd(e.ty-e.yaw)*Math.min(1,dt*5);
  e.g.position.set(e.x,e.wy+Math.sin(t*2+e.seed)*0.012,e.z); e.g.rotation.y=e.yaw; e.rig.rotation.z=Math.sin(t*1.5+e.seed)*0.04;
  if(e.dive){ e.rig.rotation.x=0.5*Math.max(0,Math.sin(t*0.5+e.seed*2)-0.6)*2.5; }
}
function riverDuckUpd(e,dt,t){
  e.s+=dt*e.v*e.dir; if(e.s>0.97){ e.s=0.97; e.dir=-1; } if(e.s<0.05){ e.s=0.05; e.dir=1; }
  rvPoint(e.s,_rp); var nx=_rp[0]+e.lane, nz=_rp[1]; var dx=nx-e.x, dz=nz-e.z; e.x=nx; e.z=nz;
  if(dx*dx+dz*dz>1e-9) e.ty=Math.atan2(dx,dz); e.yaw+=angd(e.ty-e.yaw)*Math.min(1,dt*3);
  e.g.position.set(e.x,e.wy+Math.sin(t*2.2+e.seed)*0.012,e.z); e.g.rotation.y=e.yaw;
}
function boatUpd(e,dt,t){
  sail(e,dt,function(a){ var k=e.k||1; return [e.cx+Math.cos(a)*e.rx*k,e.cz+Math.sin(a)*e.rz*k]; },1.7,.6); var kk=e.k||1, ca=Math.cos(e.a), sa=Math.sin(e.a), nx=e.cx+ca*e.rx*kk, nz=e.cz+sa*e.rz*kk, dx=(nx-e.x), dz=(nz-e.z); e.x=nx; e.z=nz;
  if(dx*dx+dz*dz>1e-9) e.ty=Math.atan2(dx,dz)*1; e.yaw+=angd(e.ty-e.yaw)*Math.min(1,dt*(e.arc?1.3:3));
  e.g.position.set(nx,e.wy+Math.sin(t*1.3+e.seed)*0.03,nz); e.g.rotation.y=e.yaw; e.rig.rotation.z=Math.sin(t*0.9+e.seed)*0.06; e.rig.rotation.x=Math.sin(t*0.7+e.seed*2)*0.03;
}
var rings=[], ringI=0;
function splash(x,z,s){ var r=rings[ringI]; ringI=(ringI+1)%rings.length; r.age=0; r.sz=s; r.m.position.set(x,r.wy,z); r.m.visible=true; r.m.scale.setScalar(0.2); r.m.material.opacity=0.7; }
function fishUpd(e,dt,t){
  e.timer-=dt;
  if(e.state===0){ if(e.timer<=0){ e.state=1; e.u=0; var a=rnd()*6.28; e.vx=Math.sin(a); e.vz=Math.cos(a); e.sx=e.hx+rr(-e.hr,e.hr); e.sz=e.hz+rr(-e.hr,e.hr); if(CL&&![0,.25,.5,.75,1].every(function(u){ return wet(e.sx+e.vx*e.len*u,e.sz+e.vz*e.len*u,.45); })){ e.state=0; e.timer=rr(.4,1.5); e.g.visible=false; return; }   /* 부두·물가로 튀어 오르지 않게 */ e.g.visible=true; e.g.rotation.y=Math.atan2(e.vx,e.vz); splash(e.sx,e.sz,e.big?1.6:1); } else { e.g.visible=false; } return; }
  e.u+=dt/e.dur; var u=e.u;
  if(u>=1){ e.state=0; e.timer=rr(e.t0,e.t1); splash(e.sx+e.vx*e.len,e.sz+e.vz*e.len,e.big?1.6:1); e.g.visible=false; return; }
  e.g.position.set(e.sx+e.vx*e.len*u,e.wy+e.H*4*u*(1-u),e.sz+e.vz*e.len*u); e.g.rotation.x=-(1-2*u)*0.9; e.g.rotation.y=Math.atan2(e.vx,e.vz);
}

/* ───────── 조립: 군집/배경/인스턴스 ───────── */
var inst={};       // 인스턴스 시스템 상태
var _D, _M4, _c4;
var SMN=11, _Qz, _Zx;
function mkInst(geo,mat,n,colored){ var m=new T.InstancedMesh(geo,mat,n); m.frustumCulled=false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); life.add(m); return m; }
function setM(m,i,x,y,z,rx,ry,rz,sx,sy,sz){ _D.position.set(x,y,z); _D.rotation.set(rx,ry,rz); _D.scale.set(sx,sy,sz); _D.updateMatrix(); m.setMatrixAt(i,_D.matrix); }
function skyY(d,a){ return 7.2+0.009*d*d-a*d; }

function wingBird(col,bodyc){ var b=new Builder();
  b.sp(bodyc,0,0,0,0.1,0.09,0.2); b.sp(col,-0.3,0.04,0,0.3,0.025,0.1,0,0,0.35); b.sp(col,0.3,0.04,0,0.3,0.025,0.1,0,0,-0.35); b.sp(bodyc,0,0.02,0.2,0.06); return b; }
function wingInsect(c1){ var b=new Builder();
  b.sp(0x3a2c28,0,0,0,0.035,0.035,0.11); b.sp(c1,-0.16,0.05,0,0.17,0.012,0.13,0,0,0.3); b.sp(c1,0.16,0.05,0,0.17,0.012,0.13,0,0,-0.3); return b; }
function bee(){ var b=new Builder(); b.sp(0xf0c040,0,0,0,0.05,0.05,0.08); b.sp(0x3a2c28,0,0,-0.04,0.052,0.052,0.02); b.sp(0x3a2c28,0,0,0.02,0.053,0.053,0.015); b.sp(0xffffff,-0.06,0.05,0,0.06,0.01,0.04,0,0,0.3); b.sp(0xffffff,0.06,0.05,0,0.06,0.01,0.04,0,0,-0.3); return b; }
function dragonfly(){ var b=new Builder(); b.cy(0x4ab0c0,0,0,-0.1,0.018,0.5,0.018,Math.PI/2,0,0); b.sp(0x3a8aa0,0,0,0.17,0.04); b.sp(0xe8f4f8,-0.1,0.02,0.1,0.11,0.006,0.035,0,0,0.1); b.sp(0xe8f4f8,0.1,0.02,0.1,0.11,0.006,0.035,0,0,-0.1); b.sp(0xe8f4f8,-0.1,0.02,0.04,0.11,0.006,0.035,0,0,0.1); b.sp(0xe8f4f8,0.1,0.02,0.04,0.11,0.006,0.035,0,0,-0.1); return b; }

function glowTex(){ var c=document.createElement('canvas'); c.width=c.height=32; var x=c.getContext('2d'), g=x.createRadialGradient(16,16,0,16,16,16);
  g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(0.35,'rgba(255,255,255,0.55)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,32,32); return new T.CanvasTexture(c); }

var FL_CL=[[0,-4,12],[-8,6,3],[8,6,3],[0,66,26],[-4,58,12],[-24,24,8],[-22,2,8],[20,10,7],[22,48,10],[-22,50,10],[0,32,9],[-24,66,6],[24,66,6]];
var BF_CL=[[0,-4,10],[-3,6,3],[3,13,4],[-22,10,8],[-20,30,8],[20,14,5],[16,46,8],[-18,46,8],[0,32,8],[-4,50,10]];

/* ───────── 신규 동물/소품 모델 ───────── */
var MVF;   // 모닥불 빛을 받는 재질(밤에 emissive)
function cylTo(b,col,x1,y1,z1,x2,y2,z2,r){ var dx=x2-x1,dy=y2-y1,dz=z2-z1,l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-4; dx/=l; dy/=l; dz/=l;
  b.cy(col,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,r,l,r,Math.atan2(dz,dy),0,-Math.asin(Math.max(-1,Math.min(1,dx)))); }
function mkDog(C,PT,sit){ var b=new Builder(), N=0x3a2c28, L=0xfaf4ea;
  if(sit){
    b.sp(C,0,0.2,-0.02,0.13,0.17,0.13); b.sp(L,0,0.17,0.08,0.08,0.11,0.05);
    b.sp(C,0,0.4,0.06,0.115,0.105,0.105); b.sp(L,0,0.375,0.15,0.055,0.045,0.06); b.sp(N,0,0.395,0.2,0.022,0.018,0.018);
    b.sp(PT,0.1,0.4,0.04,0.035,0.085,0.05,0,0,0.25); b.sp(PT,-0.1,0.4,0.04,0.035,0.085,0.05,0,0,-0.25);
    b.sp(N,0.045,0.42,0.15,0.014); b.sp(N,-0.045,0.42,0.15,0.014);
    b.sp(C,0.07,0.04,0.09,0.04,0.04,0.07); b.sp(C,-0.07,0.04,0.09,0.04,0.04,0.07);
    b.sp(C,0.11,0.07,-0.1,0.07,0.07,0.1); b.sp(C,-0.11,0.07,-0.1,0.07,0.07,0.1); b.sp(C,0,0.04,-0.2,0.04,0.04,0.09);
  } else {
    b.sp(C,0,0.27,0,0.12,0.12,0.25); b.sp(L,0,0.22,0.12,0.09,0.07,0.1); b.sp(PT,0.02,0.32,-0.08,0.1,0.07,0.1);
    b.sp(C,0,0.38,0.26,0.1,0.1,0.1); b.sp(L,0,0.35,0.35,0.055,0.045,0.06); b.sp(N,0,0.37,0.41,0.022,0.018,0.018);
    b.sp(PT,0.095,0.38,0.24,0.035,0.08,0.05,0,0,0.25); b.sp(PT,-0.095,0.38,0.24,0.035,0.08,0.05,0,0,-0.25);
    b.sp(N,0.045,0.4,0.34,0.013); b.sp(N,-0.045,0.4,0.34,0.013);
    b.cy(C,0,0.4,-0.27,0.025,0.22,0.025,-0.5,0,0);
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ b.cy(C,q[0]*0.07,0.1,q[1]*0.16,0.03,0.2,0.03); b.sp(L,q[0]*0.07,0.02,q[1]*0.16+0.01,0.035,0.025,0.045); });
  } return b; }
function mkHorse(){ var b=new Builder(), h=new Builder(), C=0xc9966a, M=0x7a5a44, L=0xf3e7d6, N=0x3a2c28;
  b.sp(C,0,0.58,0,0.2,0.2,0.36); b.sp(L,0,0.5,0.1,0.15,0.1,0.2); b.cy(C,0,0.78,0.26,0.09,0.34,0.09,0.55,0,0);
  for(var i=0;i<4;i++) b.sp(M,0,0.82-i*0.04,0.18-i*0.07,0.035,0.06,0.05);
  b.sp(M,0,0.62,-0.38,0.05,0.2,0.07,-0.4,0,0);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ b.cy(C,q[0]*0.11,0.2,q[1]*0.22,0.04,0.4,0.04); b.sp(0x5a4636,q[0]*0.11,0.02,q[1]*0.22,0.045,0.03,0.045); });
  h.sp(C,0,0.12,0.12,0.1,0.11,0.16); h.sp(L,0,0.07,0.26,0.07,0.075,0.09); h.sp(N,0.03,0.06,0.33,0.014); h.sp(N,-0.03,0.06,0.33,0.014);
  h.sp(N,0.07,0.17,0.2,0.016); h.sp(N,-0.07,0.17,0.2,0.016);
  h.co(C,0.06,0.28,0.05,0.035,0.1,0.03); h.co(C,-0.06,0.28,0.05,0.035,0.1,0.03); h.sp(M,0,0.27,0.08,0.035,0.06,0.05);
  return [b,h]; }
function mkOwl(){ var b=new Builder(), C=0x9a7a5a, L=0xf3e7d6, N=0x3a2c28;
  b.sp(C,0,0.17,0,0.1,0.15,0.09); b.sp(L,0,0.14,-0.06,0.07,0.1,0.04); b.sp(C,0,0.34,0,0.115,0.1,0.1);
  b.sp(L,0.05,0.35,0.07,0.055,0.055,0.02); b.sp(L,-0.05,0.35,0.07,0.055,0.055,0.02); b.sp(N,0.05,0.35,0.085,0.022); b.sp(N,-0.05,0.35,0.085,0.022);
  b.sp(0xe8a850,0,0.32,0.1,0.018,0.025,0.02); b.co(C,0.08,0.43,0,0.03,0.06,0.03); b.co(C,-0.08,0.43,0,0.03,0.06,0.03);
  b.sp(0x7a5a44,0.1,0.18,0,0.025,0.1,0.07); b.sp(0x7a5a44,-0.1,0.18,0,0.025,0.1,0.07); return b; }
function mkBirdS(C,W,beak){ var b=new Builder(), N=0x2a2220;
  b.sp(C,0,0.09,0,0.065,0.06,0.1); b.sp(C,0,0.17,0.06,0.048); b.co(beak||0xf0b050,0,0.165,0.11,0.014,0.04,0.014,Math.PI/2,0,0);
  b.sp(N,0.028,0.185,0.09,0.009); b.sp(N,-0.028,0.185,0.09,0.009);
  b.sp(W,0.06,0.1,-0.01,0.02,0.045,0.08); b.sp(W,-0.06,0.1,-0.01,0.02,0.045,0.08); b.sp(W,0,0.09,-0.13,0.03,0.02,0.07,0.3,0,0);
  b.cy(0xe8a070,0.02,0.025,0,0.005,0.05,0.005); b.cy(0xe8a070,-0.02,0.025,0,0.005,0.05,0.005); return b; }
function pCart(){ var b=new Builder();
  b.bx(0xc9a070,0,0.4,0,0.9,0.1,0.5); b.bx(0xa8785a,0,0.18,0,0.8,0.2,0.4); b.bx(0xd98b7a,0,0.62,-0.2,0.9,0.04,0.12,-0.5,0,0);
  [[-0.3,0.12],[0.3,0.12]].forEach(function(p){ b.add(TOR,0x8a6a44,p[0]*1.5,0.13,0.27,0.12,0.12,0.12,0,0,0); b.add(TOR,0x8a6a44,p[0]*1.5,0.13,-0.27,0.12,0.12,0.12,0,0,0); });
  for(var i=0;i<5;i++){ b.sp(0xe0a860,-0.3+i*0.15,0.5,0.0,0.07,0.05,0.1); } b.sp(0xe8b878,0,0.55,0.12,0.09,0.05,0.07); b.sp(0xd9965a,0.15,0.55,-0.1,0.08,0.05,0.06); return b; }
function pCrates(){ var b=new Builder(), W=0xc9a070, D=0xa8785a;
  b.bx(W,-0.28,0.16,0,0.5,0.32,0.5); b.bx(D,-0.28,0.33,0,0.52,0.03,0.52); b.bx(W,0.28,0.16,0,0.5,0.32,0.5); b.bx(D,0.28,0.33,0,0.52,0.03,0.52);
  b.bx(W,0,0.5,0,0.5,0.32,0.5); b.bx(D,0,0.67,0,0.52,0.03,0.52); b.sp(0xd98b7a,-0.28,0.4,0,0.07); b.sp(0xe8c06a,0.3,0.4,0.05,0.07); return b; }
function pTrough(){ var b=new Builder(); b.bx(0xa8785a,0,0.25,0,1.0,0.1,0.34); b.bx(0x8a6a44,0,0.32,0.15,1.0,0.22,0.04); b.bx(0x8a6a44,0,0.32,-0.15,1.0,0.22,0.04); b.bx(0x8fc7d8,0,0.36,0,0.92,0.03,0.26);
  b.bx(0x8a6a44,-0.42,0.12,0,0.05,0.25,0.3); b.bx(0x8a6a44,0.42,0.12,0,0.05,0.25,0.3); b.sp(0xdcc88a,0.65,0.1,0,0.22,0.12,0.2); return b; }
function pPost(){ var b=new Builder(); b.cy(0x8a6a44,0,0.5,0,0.07,1.0,0.07); b.cy(0xa8785a,0,1.02,0,0.11,0.05,0.11); b.bx(0xc9a070,0.14,0.9,0,0.2,0.04,0.04,0,0,0.1); return b; }
function pLog(len,col){ var b=new Builder(); b.cy(col||0x8a6238,0,0.15,0,0.14,len,0.14,0,0,Math.PI/2); b.cy(0xc9a070,len/2,0.15,0,0.12,0.02,0.12,0,0,Math.PI/2); b.cy(0xc9a070,-len/2,0.15,0,0.12,0.02,0.12,0,0,Math.PI/2); return b; }
function pSwingFrame(){ var b=new Builder(), W=0xd98b7a; b.cy(W,0,1.55,0,0.04,1.8,0.04,0,0,Math.PI/2);
  [-0.9,0.9].forEach(function(x){ cylTo(b,W,x,1.55,0,x,0,0.55,0.04); cylTo(b,W,x,1.55,0,x,0,-0.55,0.04); }); return b; }
function pSwingSeat(){ var b=new Builder(); b.cy(0xdddddd,-0.3,-0.55,0,0.012,1.1,0.012); b.cy(0xdddddd,0.3,-0.55,0,0.012,1.1,0.012); b.bx(0x7a9ccf,0,-1.1,0,0.7,0.05,0.26); return b; }
function pFlag(c){ var b=new Builder(); b.cy(0x8a6a44,0,0.55,0,0.012,1.2,0.012); b.tri(c,0,1.12,0,0,0.78,0,0.38,0.95,0); b.tri(c,0,1.12,0,0.38,0.95,0,0,0.78,0); return b; }
function pCan(){ var b=new Builder(); b.cy(0x7a9ccf,0,-0.31,-0.05,0.07,0.12,0.07); b.cy(0x7a9ccf,0,-0.3,-0.12,0.012,0.14,0.012,1.0,0,0); b.add(TOR,0x7a9ccf,0,-0.28,-0.02,0.055,0.055,0.055,0,0,0); return b; }
function pBroom(){ var b=new Builder(); b.cy(0x8a6a44,0,-0.35,-0.08,0.012,0.9,0.012,0.3,0,0); b.co(0xdcc88a,0,-0.72,-0.2,0.07,0.16,0.07,Math.PI+0.3,0,0); return b; }
function pTape(){ var b=new Builder(); b.cy(0xf0d86a,0,-0.2,-0.13,0.012,0.4,0.012,1.2,0,0); return b; }
function pBag(){ var b=new Builder(); b.bx(0xf3e7d6,0,-0.28,-0.05,0.14,0.1,0.02); return b; }

/* 건물 앞 울타리 우리 */
function penFence(pts,gapIdx){ var b=new Builder(); var W=0xc9a070;
  for(var i=0;i<pts.length;i++){ var a=pts[i], c=pts[(i+1)%pts.length]; b.cy(0xa8785a,a[0],0.22,a[1],0.04,0.44,0.04);
    if(i===gapIdx) continue;
    var dx=c[0]-a[0], dz=c[1]-a[1], l=Math.sqrt(dx*dx+dz*dz), ry=Math.atan2(-dz,dx);
    b.bx(W,(a[0]+c[0])/2,0.34,(a[1]+c[1])/2,l,0.045,0.04,0,ry,0); b.bx(W,(a[0]+c[0])/2,0.2,(a[1]+c[1])/2,l,0.045,0.04,0,ry,0);
    if(CL) CL.fence(a[0],a[1],c[0],c[1],0.1); }
  return b; }

/* ───────── 이모트 풀 ───────── */
var emoP=[];
function emoteGeo(kind){ var b=new Builder();
  if(kind===0){ b.sp(0xffffff,0,0,0,0.17,0.15,0.04); b.co(0xffffff,0,-0.17,0,0.05,0.1,0.03,Math.PI,0,0); b.cy(0xd9564a,0,0.03,-0.045,0.028,0.12,0.012); b.sp(0xd9564a,0,-0.07,-0.045,0.03,0.03,0.012); }
  else { b.sp(0xe8708a,-0.065,0.04,0,0.075,0.075,0.04); b.sp(0xe8708a,0.065,0.04,0,0.075,0.075,0.04); b.co(0xe8708a,0,-0.045,0,0.13,0.14,0.04,Math.PI,0,0); }
  return b.geo(); }
function emote(e,kind){
  var best=null, bt=9;
  for(var i=0;i<emoP.length;i++){ var m=emoP[i]; if(m.k!==kind) continue; if(m.t<=0){ best=m; break; } if(m.t<bt){ bt=m.t; best=m; } }
  if(best){ best.t=2.0; best.e=e; best.m.visible=true; } }
function emoUpd(dt,t){
  for(var i=0;i<emoP.length;i++){ var m=emoP[i]; if(m.t<=0) continue; m.t-=dt; var e=m.e, a=2.0-m.t;
    if(m.t<=0||!e||!e.g.visible){ m.t=0; m.m.visible=false; continue; }
    var s=Math.min(1,a*6)*Math.min(1,m.t*4)*(1.1+Math.sin(a*9)*0.08)*1.15;
    m.m.position.set(e.x,(e.y0||0)+(e.eh||1.45)+Math.sin(a*5)*0.04,e.z); m.m.scale.setScalar(Math.max(0.01,s)); } }

/* ───────── 주민(사람) ───────── */
var resEnts=[], resProps=[], BR_USED=null, resFallback=false, campList=[], campEnts=[], pending=0;
function armSt(b,side,rx,rz,top,skin){ var sx=side*0.185, sy=0.555, len=0.24, dx=Math.sin(rz), dy=-Math.cos(rz)*Math.cos(rx), dz=-Math.cos(rz)*Math.sin(rx);
  b.cy(top,sx+dx*len/2,sy+dy*len/2,dz*len/2,0.042,len,0.042,rx,0,rz); b.sp(skin,sx+dx*len,sy+dy*len,dz*len,0.052,0.044,0.055); }
function resPick(e){
  if(e.chase){ var c=e.chase, a=rnd()*6.28, x=c.x+Math.sin(a)*0.5, z=c.z+Math.cos(a)*0.5;
    if(!bad(x,z,0.25,false)&&lineOK(e.x,e.z,x,z,0.25,false)){ e.tx=x; e.tz=z; e.mode=1; return; } }
  if(e.route){ e.ri=(e.ri+1)%e.route.length; e.tx=e.route[e.ri][0]; e.tz=e.route[e.ri][1]; e.mode=1; return; }
  for(var i=0;i<8;i++){ var a2=rnd()*6.283, d=rr(1,e.step), x2=e.x+Math.sin(a2)*d, z2=e.z+Math.cos(a2)*d, rc=e.rect;
    if(x2<rc[0]||x2>rc[1]||z2<rc[2]||z2>rc[3]) continue;
    if(bad(x2,z2,0.28,false)||!lineOK(e.x,e.z,x2,z2,0.28,false)) continue;
    e.tx=x2; e.tz=z2; e.mode=1; return; }
  e.timer=rr(1,2);
}
function resUpd(e,dt,t){
  var P=Pp, px=P.px-e.x, pz=P.pz-e.z, pd=px*px+pz*pz, near=pd<30, w=t+e.seed, moving=false;
  if(near&&!e.wasN&&e.ecool<=0){ emote(e,0); e.ecool=9; if(e.wcool<=0){ e.wave=2.4; e.wcool=10; } }
  e.wasN=near; e.ecool-=dt; e.wcool-=dt;
  if(e.wand){
    if(e.mode===1){ var dx=e.tx-e.x, dz=e.tz-e.z, d=Math.sqrt(dx*dx+dz*dz);
      if(d<0.12){ e.mode=0; e.timer=rr(e.p0,e.p1); }
      else { var st=Math.min(d,e.spd*dt); e.x+=dx/d*st; e.z+=dz/d*st; e.ph+=dt*e.spd*9; e.ty=Math.atan2(-dx,-dz); moving=true; }
    } else { e.timer-=dt; if(e.timer<=0) resPick(e); }
  }
  e.amp+=((moving?1:0)-e.amp)*Math.min(1,dt*8);
  if(!moving&&!e.noturn){ e.ty=(near&&e.faceP)?Math.atan2(-px,-pz):e.fy; }
  if(!e.noturn) e.yaw+=angd(e.ty-e.yaw)*Math.min(1,dt*7);
  var g=e.g, rig=e.rig, aR=e.armR, an=e.an;
  g.position.x=e.x; g.position.z=e.z; g.rotation.y=e.yaw; g.position.y=e.y0;
  var rx=0, rz=0, ry=0, ax=0.1*Math.sin(w*0.9), az=-0.18;
  if(an===1){ var kk=Math.sin(w*6); ax=0.9+kk*0.35; rx=0.06+kk*0.03; }                 // knead
  else if(an===2){ ax=0.85+Math.sin(w*1.1)*0.15; az=-0.25; rz=Math.sin(w*0.7)*0.03; }  // water
  else if(an===3){ ax=1.0+Math.max(0,Math.sin(w*2.2))*0.9; rx=-0.03; }                // serve
  else if(an===4){ az=-2.5-Math.sin(w*6)*0.35; ax=0; }                                  // wave
  else if(an===5){ ax=0.5+Math.sin(w*2.4)*0.45; rz=Math.sin(w*2.4)*0.05; }             // sweep
  else if(an===6){ ax=1.35; ry=Math.sin(w*0.35)*0.5; rx=-0.04; }                        // scope
  else if(an===7){ ax=1.3+Math.sin(w*1.4)*0.15; az=-0.8; }                             // measure
  else if(an===8){ az=-1.9+Math.sin(w*3)*0.2; ax=0.2; rz=Math.sin(w*1.5)*0.04; }        // flag
  else if(an===9){ var ph=Math.sin(w*0.8); ax=1.3+Math.max(0,ph-0.5)*2.2; rx=-Math.max(0,ph-0.5)*0.3; } // camera
  else if(an===10){ ax=0.95+Math.max(0,Math.sin(w*3.1))*0.45; }                        // bell
  else if(an===11){ ax=0.8+Math.max(0,Math.sin(w*0.5))*1.6*(Math.sin(w*0.5)>0.7?1:0); rz=Math.sin(w*1.3)*0.025; } // sit/sip
  else if(an===12){ ax=0.5+Math.sin(w*9)*0.5; az=-0.4; }                               // play(run)
  else if(an===13){ ax=0.7+Math.sin(w*2)*0.7*(Math.sin(w*0.6)>0?1:0.3); rx=0.08*Math.sin(w*2); } // feed
  else if(an===14){ ax=2.1; rx=-0.06; ry=Math.sin(w*0.3)*0.25; }                        // admire(hand at chin)
  else if(an===15){ ax=1.4; rx=0.1; rz=Math.sin(w*0.8)*0.02; }                           // read
  else if(an===16){ ax=0.9+Math.sin(w*2.5)*0.4; az=-0.6; ry=Math.sin(w*1.2)*0.1; }       // pat/hello
  else if(an===17){ ax=1.0+Math.sin(w*4)*0.5; }                                          // type/count
  if(e.wave>0){ e.wave-=dt; ax=0; az=-2.55-Math.sin(t*11)*0.35; }
  aR.rotation.x=ax; aR.rotation.z=az;
  if(e.legL){ var sw=Math.sin(e.ph)*0.75*e.amp; e.legL.rotation.x=sw; e.legR.rotation.x=-sw; if(moving) aR.rotation.x=-sw*0.9; }
  rig.rotation.x=rx; rig.rotation.y=ry; rig.rotation.z=rz+Math.sin(e.ph)*0.04*e.amp;
  rig.position.y=Math.abs(Math.sin(e.ph))*0.03*e.amp+Math.sin(t*2+e.seed)*0.004;
  if(e.swing){ var sa=Math.sin(t*1.7+e.seed)*0.6, S=e.swing, dd=Math.sin(sa)*1.1; S.pend.rotation.x=-sa;
    g.position.set(S.x+Math.sin(S.ry)*dd,S.y-Math.cos(sa)*1.1+0.04-0.27*e.sc,S.z+Math.cos(S.ry)*dd); rig.rotation.x=sa*0.3; e.x=S.x; e.z=S.z; }
}
var H_SKIN=0xf2c9a6;
function makeRes(o){
  var L=o.look||{}; L.skin=L.skin||pick(SKINS); L.hair=(L.hair===undefined)?pick(HAIRS):L.hair; L.top=L.top||pick(TOPS); L.bot=L.bot||pick(BOTS);
  L.hs=(L.hs===undefined)?((rnd()*5)|0):L.hs; L.hat=L.hat||0; L.hatc=L.hatc||pick(TOPS); L.sc=o.sc||1;
  var g=new T.Group(), rig=new T.Group(); g.add(rig);
  var b=npcBody(L), walk=!!o.walk, sk=L.skin, bt=L.bot, sh=L.shoe||0x6a5a4a;
  if(o.sit){ [-1,1].forEach(function(s){ b.cy(bt,s*0.075,0.3,-0.14,0.06,0.3,0.06,Math.PI/2,0,0); b.cy(bt,s*0.075,0.15,-0.29,0.055,0.26,0.055); b.sp(sh,s*0.075,0.02,-0.3,0.06,0.04,0.08); }); }
  else if(!walk){ [-1,1].forEach(function(s){ b.cy(bt,s*0.075,0.12,0,0.055,0.24,0.055); b.sp(sh,s*0.075,0.01,-0.015,0.06,0.04,0.08); }); }
  var lp=o.lp||[0.18,0.18]; armSt(b,-1,lp[0],lp[1],L.top,sk);
  var body=new T.Mesh(b.geo(),o.fire?MVF:MV); rig.add(body);
  var legL=null, legR=null;
  if(walk){ legL=limbMesh(0.24,0.055,bt,sh); legR=limbMesh(0.24,0.055,bt,sh); legL.position.set(-0.075,0.24,0); legR.position.set(0.075,0.24,0); rig.add(legL); rig.add(legR); }
  var armR=limbMesh(0.24,0.042,L.top,sk); armR.position.set(0.185,0.555,0); armR.rotation.z=-0.18; rig.add(armR);
  if(o.propR){ var pm=new T.Mesh(o.propR().geo(),MV); armR.add(pm); }
  g.scale.setScalar(L.sc);
  var e={g:g,rig:rig,armR:armR,legL:legL,legR:legR,upd:resUpd,res:true,leg:false,kind:o.kind||'npc',sit:!!o.sit,x:o.x,z:o.z,yaw:o.yaw,ty:o.yaw,fy:o.yaw,y0:o.y0||0,an:o.an||0,seed:rnd()*10,ph:rnd()*6,amp:0,
    faceP:o.faceP!==false,wasN:false,ecool:rr(0,3),wcool:rr(0,4),wave:0,wand:!!(o.walk||o.wander),rect:o.rect,step:o.step||3,spd:o.spd||0.5,p0:o.p0||2,p1:o.p1||6,mode:0,timer:rr(0.5,3),
    tx:o.x,tz:o.z,route:o.route||null,ri:0,noturn:!!o.noturn,sc:L.sc,eh:1.5*L.sc,swing:o.swing||null,chase:null};
  g.position.set(e.x,e.y0,e.z); g.rotation.y=e.yaw;
  addEnt(e,50); resEnts.push(e); return e;
}
/* 건물 로컬 좌표: lx = 건물 오른쪽(가로), yd = 정면에서 바깥으로 거리(abs 면 중심 기준) */
function wp(B,lx,yd,abs){ var lf=abs?yd:(B.hd+yd); return [B.x+B.ox*lf+B.rx*lx, B.z+B.oz*lf+B.rz*lx]; }
function fyaw(B,flx,flf){ var dx=B.rx*flx+B.ox*flf, dz=B.rz*flx+B.oz*flf; return Math.atan2(-dx,-dz); }
function H(B,lx,yd,o){ var p=wp(B,lx,yd,o.abs), x=p[0], z=p[1];
  if(!o.sit&&!o.swing&&CL){ var q=CL.resolve(x,z,0.25); x=q[0]; z=q[1];
    if(bad(x,z,0.15,false)){ var bx0=p[0], bz0=p[1], ok=false; for(var rr2=0.7;rr2<3.1&&!ok;rr2+=0.7) for(var kk=0;kk<8&&!ok;kk++){ var aa=kk*0.785, tx=bx0+Math.cos(aa)*rr2, tz=bz0+Math.sin(aa)*rr2; if(!bad(tx,tz,0.25,false)){ x=tx; z=tz; ok=true; } } } }
  var f=o.face||[0,1]; o.x=x; o.z=z; o.yaw=fyaw(B,f[0],f[1]);
  if(o.walk||o.wander){ var w=o.wr||2.2, c1=wp(B,lx-w,yd,o.abs), c2=wp(B,lx+w,yd+(o.wd||1.2),o.abs); o.rect=[Math.min(c1[0],c2[0]),Math.max(c1[0],c2[0]),Math.min(c1[1],c2[1]),Math.max(c1[1],c2[1])]; }
  return makeRes(o); }
function setRoute(e,B,pts,abs){ var r=[]; for(var i=0;i<pts.length;i++){ var p=wp(B,pts[i][0],pts[i][1],abs); if(!bad(p[0],p[1],0.25,false)) r.push(p); } if(r.length>=2){ e.route=r; e.ri=0; e.mode=0; e.timer=rr(0.5,2); } else e.route=null; }

/* 동물 주민 */
function petReact(e,dt,t){ var dx=Pp.px-e.x, dz=Pp.pz-e.z, nr=dx*dx+dz*dz<25;
  if(nr&&!e.wasN&&e.ecool<=0){ e.hopT=0.6; e.ecool=9; emote(e,1); } e.wasN=nr; e.ecool-=dt;
  if(e.hopT>0){ e.hopT-=dt; e.g.position.y=(e.y0||0)+Math.abs(Math.sin(e.hopT*10))*0.12*e.sc; } else e.g.position.y=e.y0||0; }
function resAnimal(builder,x,z,o){ o=o||{};
  if(o.wr){ var rc=[x-o.wr,x+o.wr,z-(o.wd||o.wr),z+(o.wd||o.wr)]; var e=addWalker(builder,rc,{spd:o.spd||0.3,ps:o.ps||6,idle:o.idle||0,p0:o.p0||2,p1:o.p1||6,sc:o.sc||1,d0:0.6,d1:o.d1||2.2,rad:o.rad||0.25,hop:o.hop,hh:o.hh,R:50,y0:0,leg:false}); }
  else { var e2=addStatic(builder,x,o.y||0,z,o.yaw||0,o.upd||sway,50,o.sc); e=e2; e.sc=o.sc||1; }
  e.res=true; e.leg=false; e.pet=true; e.kind=o.kind||'animal'; e.eh=(o.eh||0.8)*(o.sc||1); e.ecool=rr(0,3); e.wasN=false; e.hopT=0; e.y0=o.y||0; resEnts.push(e); e.g.position.y=e.y0; return e; }
function sway(e,dt,t){ e.rig.rotation.y=Math.sin(t*0.5+e.seed)*0.15; e.rig.rotation.x=Math.sin(t*1.7+e.seed)*0.015; }
function bob(e,dt,t){ e.rig.rotation.x=0.4*Math.max(0,Math.sin(t*2.2+e.seed))*(Math.sin(t*0.3+e.seed)>0?1:0); e.rig.rotation.y=Math.sin(t*0.4+e.seed)*0.3; }
function owlU(e,dt,t){ e.rig.rotation.y=Math.sin(t*0.3+e.seed)*0.9*(Math.sin(t*0.17)>-0.3?1:0.2); }
function hornU(e,dt,t){ e.rig.rotation.z=Math.sin(t*0.6+e.seed)*0.02; if(e.head){ e.head.rotation.x=0.55*(Math.sin(t*0.5+e.seed)>-0.2?Math.abs(Math.sin(t*1.9+e.seed))*0.4+0.45:0)+Math.sin(t*0.8)*0.04; } }
function hopU(e,dt,t){ }

function addProp(builder,x,z,yaw,sc,dbl){ var p=addStatic(builder,x,0,z,yaw||0,function(){},45,sc); p.res=true; p.leg=false; resProps.push(p); return p; }
function WP(B,lx,yd,abs){ return wp(B,lx,yd,abs); }

/* 건물별 주민 */
var C_CATS=[0xe0a060,0x9aa0a8,0xf3e7d6,0x5a4a42,0xd9965a];
function aCat(B,lx,yd,o){ var p=wp(B,lx,yd,o&&o.abs); o=o||{}; o.kind='cat'; if(o.wr) return resAnimal(mkCat(pick(C_CATS),false),p[0],p[1],o); o.yaw=o.yaw!==undefined?o.yaw:fyaw(B,0,1)+Math.PI; return resAnimal(mkCat(pick(C_CATS),true),p[0],p[1],o); }
var RESM={
  bakery:function(B){
    var p=wp(B,0.9,1.5); addProp(pCart(),p[0],p[1],fyaw(B,0,1));
    H(B,-0.7,1.3,{kind:'baker',an:1,look:{hat:0,hs:0,hair:0x7a5540,top:0xf3e7d6,bot:0x9a7a8a,extra:function(b){ b.cy(0xfdfaf2,0,1.06,0,0.18,0.1,0.18); b.sp(0xfdfaf2,0,1.2,0,0.22,0.14,0.22); b.sp(0xfdfaf2,0.1,1.15,0,0.1); b.sp(0xfdfaf2,-0.1,1.15,0,0.1); b.bx(0xfdfaf2,0,0.4,-0.175,0.32,0.34,0.03); b.bx(0xe79ab0,0,0.52,-0.19,0.22,0.03,0.01); }}});
    aCat(B,2.0,1.1,{});
  },
  flower:function(B){
    H(B,-1.0,1.4,{kind:'florist',an:2,propR:pCan,look:{hat:1,hatc:0xe79ab0,hs:4,hair:0xb0583a,top:0xf3a8bc,bot:0x79b38a,extra:function(b){ b.bx(0x8bbf86,0,0.4,-0.175,0.3,0.32,0.03); b.sp(0xf0d86a,0.08,0.5,-0.2,0.035); }}});
    BF_CL.push([wp(B,0,1.8)[0],wp(B,0,1.8)[1],1.8]); BF_CL.push([wp(B,1,1.8)[0],wp(B,1,1.8)[1],1.5]);
  },
  post:function(B){
    var e=H(B,0,1.5,{kind:'postman',walk:true,wr:0,an:0,spd:0.55,faceP:false,look:{hat:0,hs:0,hair:0x4a3a2e,top:0x7a9ccf,bot:0x4a6aa0,extra:function(b){ b.sp(0x7a9ccf,0,1.0,0.02,0.225,0.13,0.225); b.bx(0x7a9ccf,0,0.97,-0.24,0.28,0.025,0.1); b.sp(0xe8c06a,0,1.04,-0.2,0.03); b.bx(0x8a6a44,-0.2,0.36,0.04,0.12,0.22,0.22); b.bx(0x8a6a44,0.03,0.56,-0.04,0.45,0.03,0.04,0,0,-0.7); }}});
    e.rect=[B.x-4,B.x+4,B.z-4,B.z+4]; setRoute(e,B,[[-2.2,1.8],[-0.4,1.7],[2.4,1.8],[0.5,2.2]]); e.p0=1.5; e.p1=4;
    var p=wp(B,2.2,1.3); resAnimal(mkBirdS(0x9aa0a8,0x7a8490),p[0],p[1],{yaw:rr(0,6),upd:bob,kind:'pigeon',eh:0.45,sc:1.5});
    p=wp(B,-2.4,1.6); resAnimal(mkBirdS(0xaab0b8,0x8a909a),p[0],p[1],{wr:0.8,idle:2,ps:10,spd:0.35,kind:'pigeon',eh:0.45,sc:1.5});
  },
  pharmacy:function(B){
    H(B,1.3,1.3,{kind:'pharmacist',an:16,look:{hat:0,hs:4,hair:0x35302d,top:0xf3f8f3,bot:0x79b38a,extra:function(b){ b.sp(0x79b38a,0,1.0,0.0,0.22,0.12,0.22); b.bx(0xffffff,0,1.04,-0.2,0.1,0.028,0.012); b.bx(0xffffff,0,1.04,-0.2,0.028,0.1,0.012); b.bx(0xffffff,0,0.36,-0.17,0.34,0.4,0.03); }}});
  },
  cafe:function(B){
    H(B,0.7,1.0,{kind:'barista',abs:true,an:3,look:{hat:0,hs:2,hair:0x7a5540,top:0xe8c06a,bot:0x6a5a4a,extra:function(b){ b.bx(0x8a6a44,0,0.4,-0.18,0.32,0.34,0.03); }}});
    var tA=wp(B,-1.35,1.35,true), tB=wp(B,1.44,1.26,true), fa=[1,0], fb=[-1,0];
    H(B,-1.35,1.35,{kind:'guest',abs:true,sit:true,an:11,y0:0.27,face:fa,look:{hat:1,hatc:0xe79ab0,hs:4}});
    H(B,1.44,1.26,{kind:'guest',abs:true,sit:true,an:11,y0:0.27,face:fb,look:{hs:1}});
    var p=wp(B,0.2,1.55,true); resAnimal(mkDog(0xe8c690,0xb88a5a,true),p[0],p[1],{yaw:fyaw(B,0,1)+Math.PI+rr(-0.4,0.4),upd:sway,kind:'dog'});
  },
  store:function(B){
    H(B,-1.2,1.3,{kind:'shopkeeper',an:17,look:{hat:3,hatc:0xd98b7a,hs:0,hair:0x4a3a2e,top:0x8bbf86,bot:0x6a5a4a,extra:function(b){ b.bx(0xf3e7d6,0,0.4,-0.175,0.3,0.32,0.03); }}});
    var p=wp(B,1.4,1.3); addProp(pCrates(),p[0],p[1],fyaw(B,0,1)+Math.PI); var c=resAnimal(mkCat(pick(C_CATS),true),p[0]+B.rx*0.1,p[1]+B.rz*0.1,{y:0.7,yaw:fyaw(B,0,1)+Math.PI,upd:sway,kind:'cat'});
  },
  fish:function(B){
    H(B,-1.0,1.5,{kind:'fishmonger',an:5,look:{hat:3,hatc:0xe8c06a,hs:0,hair:0x4a3a2e,top:0xf3e7d6,bot:0x4a6aa0,shoe:0x8a6a44,extra:function(b){ b.bx(0x9fd4d8,0,0.4,-0.175,0.3,0.4,0.03); }}});
    var p=wp(B,1.5,1.3); addProp(pCrates(),p[0],p[1],fyaw(B,0,1));
    resAnimal(mkGull(),p[0],p[1],{y:0.7,yaw:fyaw(B,0,1)+rr(-0.5,0.5),upd:bob,kind:'gull',eh:0.5,sc:1.2});
    p=wp(B,-2.4,1.6); resAnimal(mkGull(),p[0],p[1],{wr:0.8,idle:2,ps:10,spd:0.3,kind:'gull',eh:0.5,sc:1.2});
    aCat(B,2.6,2.0,{wr:1.0,spd:0.35,ps:8,idle:3,rad:0.25});
  },
  inn:function(B){
    H(B,-1.1,1.4,{kind:'innkeeper',an:4,look:{hat:0,hs:3,hair:0xc8c8c8,top:0xd98b7a,bot:0x6a5a4a,extra:function(b){ b.bx(0xf3e7d6,0,0.4,-0.175,0.3,0.32,0.03); b.sp(0xc8c8c8,0,0.72,-0.17,0.12,0.06,0.05); }}});
    var p=wp(B,2.6,1.6), yw=fyaw(B,1,0)+Math.PI; addProp(pTrough(),p[0],p[1],fyaw(B,0,1));
    var hb=mkHorse(); var q=wp(B,2.6,2.3); var he=addStatic(hb[0],q[0],0,q[1],fyaw(B,0,1),hornU,50,1.0);
    var hm=new T.Mesh(hb[1].geo(),MV); hm.position.set(0,0.8,0.3); he.rig.add(hm); he.head=hm; he.res=true; he.leg=false; he.pet=true; he.kind='horse'; he.eh=1.3; he.ecool=1; he.wasN=false; he.hopT=0; he.y0=0; resEnts.push(he);
  },
  tailor:function(B){ H(B,0.7,1.3,{kind:'tailor',an:7,propR:pTape,look:{hat:0,hs:4,hair:0x35302d,top:0xb99be0,bot:0x7a6a8a,scarf:0xf0d86a,extra:function(b){ b.add(TOR,0xf0d86a,0,0.63,0,0.13,0.13,0.13,Math.PI/2,0,0); b.bx(0xf0d86a,0.07,0.5,-0.15,0.05,0.22,0.03,0.1,0,0); }}}); },
  info:function(B){ H(B,0.8,1.4,{kind:'guide',an:8,propR:function(){ return pFlag(0xe79ab0); },look:{hat:3,hatc:0xe8c06a,hs:1,hair:0x8a6a44,top:0x79b38a,bot:0x6a5a4a}}); },
  corecafe:function(B){ H(B,0.8,1.3,{kind:'barista',an:3,look:{hat:0,hs:2,hair:0xb0583a,top:0xf0d86a,bot:0x6a5a4a,extra:function(b){ b.bx(0x8a6a44,0,0.4,-0.18,0.32,0.34,0.03); }}}); aCat(B,-1.3,1.4,{}); },
  school:function(B){
    H(B,1.2,1.3,{kind:'teacher',an:4,look:{hat:0,hs:4,hair:0x7a5540,top:0xb99be0,bot:0x5a7a68,extra:function(b){ b.add(TOR,0x35302d,-0.07,0.86,-0.21,0.045,0.045,0.03,0,0,0); b.add(TOR,0x35302d,0.07,0.86,-0.21,0.045,0.045,0.03,0,0,0); }}});
    var sp=wp(B,3.6,2.2), sx=sp[0], sz=sp[1], ry=fyaw(B,0,1);
    var fr=addProp(pSwingFrame(),sx,sz,ry); var pend=new T.Mesh(pSwingSeat().geo(),MV); pend.position.set(0,1.55,0); fr.g.add(pend);
    var kid=H(B,3.6,2.2,{kind:'kid',sit:true,an:11,swing:{x:sx,y:1.55,z:sz,pend:pend,ry:ry},face:[0,1],sc:0.72,look:{hs:2,top:0xf3a8bc,bot:0x4a6aa0}});
    kid.yaw=kid.ty=kid.fy=ry; kid.noturn=true; kid.y0=0; kid.g.rotation.y=ry;
    // 술래잡기
    var k1=H(B,-0.6,2.6,{kind:'kid',walk:true,wr:2.6,wd:1.8,an:12,spd:1.1,step:5,p0:0.3,p1:1.2,faceP:false,sc:0.72,look:{hs:1,hat:2,hatc:0x7a9ccf,top:0xf0d86a,bot:0x6a5a4a}});
    var k2=H(B,0.6,2.8,{kind:'kid',walk:true,wr:2.6,wd:1.8,an:12,spd:1.0,step:5,p0:0.3,p1:1.0,faceP:false,sc:0.7,look:{hs:2,top:0x8bbf86,bot:0x4a6aa0}});
    k2.chase=k1; k1.p0=0.2; k1.p1=0.8;
    var dg=wp(B,1.4,2.0); resAnimal(mkDog(0xfaf4ea,0xb88a5a,false),dg[0],dg[1],{wr:2.6,wd:1.6,spd:0.5,ps:9,idle:3,p0:1,p1:3,kind:'dog',eh:0.7});
  },
  library:function(B){
    H(B,1.3,1.3,{kind:'librarian',an:15,lp:[1.4,0.1],look:{hat:0,hs:4,hair:0x8a6a44,top:0xa98bb5,bot:0x5a7a68,extra:function(b){ b.add(TOR,0x35302d,-0.07,0.86,-0.21,0.045,0.045,0.03,0,0,0); b.add(TOR,0x35302d,0.07,0.86,-0.21,0.045,0.045,0.03,0,0,0); b.bx(0xd98b7a,0.0,0.62,-0.27,0.22,0.03,0.16,0.7,0,0); b.bx(0xf3e7d6,0,0.64,-0.27,0.2,0.02,0.14,0.7,0,0); }}});
    var p=wp(B,-1.5,1.4); addProp(pPost(),p[0],p[1],0); resAnimal(mkOwl(),p[0],p[1],{y:1.05,upd:owlU,yaw:fyaw(B,0,1)+Math.PI,kind:'owl',eh:0.65,sc:1.1});
  },
  townhall:function(B){
    H(B,-1.3,1.4,{kind:'mayor',an:4,look:{hat:0,hs:0,hair:0xc8c8c8,top:0x7a5a68,bot:0x4a6aa0,scarf:0xd98b7a,extra:function(b){ b.cy(0x4a3a40,0,1.06,0,0.14,0.14,0.14); b.cy(0x4a3a40,0,1.0,0,0.24,0.02,0.24); b.add(TOR,0xe8c06a,0,1.02,0,0.15,0.15,0.15,Math.PI/2,0,0); }}});
    var p=wp(B,1.6,1.4); resAnimal(mkBirdS(0x7a9ccf,0x5a7ab0,0xe8a850),p[0],p[1],{wr:1.2,idle:2,ps:11,spd:0.4,hop:true,hh:0.06,kind:'bird',eh:0.45,sc:1.6});
  },
  church:function(B){
    H(B,-1.4,1.5,{kind:'priest',an:5,propR:pBroom,look:{hat:0,hs:0,hair:0x6a5a4a,top:0x6a6572,bot:0x6a6572,extra:function(b){ b.bx(0xffffff,0,0.6,-0.19,0.08,0.05,0.02); }}});
    for(var i=0;i<3;i++){ var p=wp(B,1.0+i*0.7,1.4+((i&1)?0.4:0)); resAnimal(mkBirdS(0xfdfaf2,0xe8e4da,0xf0a850),p[0],p[1],{wr:0.9,idle:2,ps:10,spd:0.3,kind:'dove',eh:0.45,sc:1.6,p0:1,p1:4}); }
  },
  museum:function(B){
    H(B,-1.0,1.4,{kind:'curator',an:16,look:{hat:0,hs:0,hair:0x35302d,top:0xd98b7a,bot:0x5a7a68,extra:function(b){ b.add(TOR,0x35302d,-0.07,0.86,-0.21,0.045,0.045,0.03,0,0,0); b.add(TOR,0x35302d,0.07,0.86,-0.21,0.045,0.045,0.03,0,0,0); b.bx(0x7a5a68,0,0.4,-0.175,0.3,0.34,0.03); }}});
    H(B,2.0,2.0,{kind:'visitor',an:14,face:[-0.5,0.5],look:{hat:1,hatc:0x7a9ccf,hs:4,hair:0xe0c070}});
  },
  farmhouse:function(B){
    H(B,-1.6,1.5,{kind:'farmer',an:13,look:{hat:1,hatc:0xd98b7a,hs:0,hair:0x8a6a44,top:0xe8c06a,bot:0x4a6aa0,extra:function(b){ b.bx(0x4a6aa0,0,0.46,-0.17,0.2,0.24,0.03); b.bx(0x4a6aa0,-0.07,0.62,-0.16,0.025,0.16,0.02); b.bx(0x4a6aa0,0.07,0.62,-0.16,0.025,0.16,0.02); }}});
    var p=wp(B,1.5,1.6); resAnimal(mkDog(0xc99a6a,0x7a5a44,false),p[0],p[1],{wr:2.2,wd:1.5,spd:0.45,ps:9,idle:3,p0:1,p1:4,kind:'dog',eh:0.7});
  },
  barn:function(B){
    /* 우리는 헛간에 딸린 울타리(buildings.js) 하나만 쓴다: 두 겹이 겹쳐 동물 여덟 마리가 두 칸짜리 구석에 몰려 있었다 */
    var K=(B.hw||1.5)/1.5, x0=(B.hw||1.5)+1.0, pa=wp(B,3.65*K,1.05*K,true), pb=wp(B,5.35*K,3.35*K,true);
    var cx=(pa[0]+pb[0])/2, cz=(pa[1]+pb[1])/2, PW=Math.abs(pb[0]-pa[0])/2, PD=Math.abs(pb[1]-pa[1])/2;
    function pen(builder,o){ return resAnimal(builder,cx+rr(-0.4,0.4),cz+rr(-0.4,0.4),{wr:PW,wd:PD,spd:0.2,ps:4,idle:1,p0:3,p1:8,rad:o.rad||0.3,sc:o.sc||1,d1:1.8,kind:o.k,eh:o.eh||0.9}); }
    pen(mkCow(),{k:'cow',rad:0.4,eh:1.0,wr:1.0,wd:1.1}); pen(mkCow(),{k:'cow',rad:0.4,eh:1.0,wr:1.0,wd:1.1}); pen(mkSheep(),{k:'sheep',rad:0.3}); pen(mkSheep(),{k:'sheep',rad:0.3});
    pen(mkPig(),{k:'pig',rad:0.3}); for(var i=0;i<3;i++) resAnimal(mkChicken(),cx+rr(-0.5,0.5),cz+rr(-0.5,0.5),{wr:PW,wd:PD,spd:0.45,ps:12,idle:2,p0:1,p1:3,rad:0.15,d1:1.4,kind:'chicken',eh:0.5});
    H(B,x0-1.15,2.7,{abs:true,kind:'farmer',an:13,face:[1,0],look:{hat:1,hatc:0xe79ab0,hs:1,hair:0x6a4a30,top:0x79b38a,bot:0x4a6aa0}});
  },
  lighthouse:function(B){
    H(B,-1.1,1.5,{kind:'keeper',an:6,look:{hat:3,hatc:0x7a9ccf,hs:0,hair:0xc8c8c8,top:0xf3e7d6,bot:0x4a6aa0,scarf:0xd98b7a}});
    var p=wp(B,1.6,1.2); resAnimal(mkGull(),p[0],p[1],{y:0.0,yaw:fyaw(B,0,1)+rr(-0.4,0.4),upd:bob,kind:'gull',eh:0.5,sc:1.2});
    p=wp(B,2.4,1.9); resAnimal(mkGull(),p[0],p[1],{wr:0.8,idle:2,ps:10,spd:0.3,kind:'gull',eh:0.5,sc:1.2});
  },
  observatory:function(B){
    H(B,1.6,1.8,{kind:'astronomer',an:6,face:[0.3,1],noturn:false,faceP:false,look:{hat:0,hs:4,hair:0x6a5a8a,top:0x7a6a9a,bot:0x4a5a7a,extra:function(b){ b.sp(0x7a6a9a,0,1.02,0.02,0.2,0.14,0.2); b.co(0x7a6a9a,0,1.2,0.04,0.16,0.3,0.16,0.15,0,0); b.sp(0xf0d86a,0.0,1.38,0.0,0.035);
      cylTo(b,0x8a6a44,0,0.4,-0.7,0,0.0,-0.95,0.02); cylTo(b,0x8a6a44,0,0.4,-0.7,0.18,0.0,-0.55,0.02); cylTo(b,0x8a6a44,0,0.4,-0.7,-0.18,0.0,-0.55,0.02);
      cylTo(b,0xe8e4da,0,0.45,-0.65,0,1.0,-1.1,0.06); cylTo(b,0x7a9ccf,0,0.98,-1.08,0,1.2,-1.2,0.075); }}});
  },
  lodge:function(B){
    H(B,-1.3,1.4,{kind:'hiker',an:16,look:{hat:2,hatc:0xd98b7a,hs:1,hair:0x8a6a44,top:0x79b38a,bot:0x6a5a4a,pack:0xe8c06a,scarf:0xf0d86a}});
    var p=wp(B,1.6,2.2); resAnimal(mkDeer(),p[0],p[1],{wr:2.2,wd:1.8,spd:0.28,ps:4,idle:1,p0:4,p1:9,rad:0.5,sc:0.95,kind:'deer',eh:1.4});
  },
  photo:function(B){ H(B,0.55,1.4,{kind:'photographer',an:9,lp:[1.2,0.15],look:{hat:3,hatc:0xf3a8bc,hs:1,hair:0x4a3a2e,top:0xf0d86a,bot:0x6a5a4a,extra:function(b){ b.bx(0x6a6572,0,0.62,-0.29,0.2,0.13,0.1); b.add(TOR,0xdddddd,0,0.62,-0.345,0.05,0.05,0.05,0,0,0); }}}); },
  letter:function(B){ H(B,-0.55,1.4,{kind:'reader',an:15,lp:[1.4,0.1],look:{hat:0,hs:2,hair:0xe0c070,top:0x7a9ccf,bot:0x6a5a4a,extra:function(b){ b.bx(0xfdfaf2,0,0.63,-0.27,0.2,0.02,0.14,0.8,0,0); b.sp(0xe79ab0,0.07,0.66,-0.31,0.03); }}}); },
  jai:function(B){ H(B,0.55,1.4,{kind:'concierge',an:10,look:{hat:0,hs:0,hair:0x35302d,top:0xd98b7a,bot:0x4a3a40,extra:function(b){ b.cy(0xd98b7a,0,1.04,0,0.15,0.12,0.15); b.cy(0xe8c06a,0,0.98,0,0.17,0.02,0.17); b.sp(0xe8c06a,0.1,0.38,-0.15,0.025); b.sp(0xe8c06a,0.1,0.3,-0.15,0.025); b.sp(0xe8c06a,0.1,0.46,-0.15,0.025);
      b.sp(0xe8c06a,0.2,0.58,-0.32,0.06,0.04,0.06); }}}); },
  xmas:function(B){ H(B,-0.55,1.4,{kind:'elf',an:4,sc:0.9,look:{hat:0,hs:2,hair:0xb0583a,top:0x79b38a,bot:0xd98b7a,extra:function(b){ b.co(0xd9564a,0.04,1.17,0,0.19,0.34,0.19,0,0,-0.3); b.add(TOR,0xfdfaf2,0,1.03,0,0.2,0.2,0.2,Math.PI/2,0,0); b.sp(0xfdfaf2,0.1,1.33,0,0.05); }}}); }
};
var FALLBACK_B=[
  {id:'bakery',x:-8.5,z:25.8,to:[0,32],hd:0.8},{id:'flower',x:-8.6,z:29.8,to:[0,32],hd:0.8},{id:'post',x:-8.6,z:33.8,to:[0,32],hd:0.8},{id:'pharmacy',x:-8.5,z:37.6,to:[0,34],hd:0.8},
  {id:'cafe',x:8.3,z:25.6,to:[0,29],hd:0.86},{id:'store',x:8.5,z:30.0,to:[0,32],hd:0.8},
  {id:'lighthouse',x:24.6,z:3.6,to:[24.6,-3],hd:0.9},{id:'fish',x:21.2,z:5.8,to:[32,5.8],hd:1.0},
  {id:'inn',x:22.4,z:45.6,to:[22.4,36],hd:0.9},
  {id:'farmhouse',x:-17.5,z:9.0,to:[-17.5,0],hd:0.95},{id:'barn',x:-24.5,z:7.0,to:[-24.5,-3],hd:1.65},
  {id:'school',x:-26.0,z:47.0,to:[-26,36],hd:0.95},{id:'townhall',x:-18.6,z:47.8,to:[-18.6,36],hd:1.1},{id:'church',x:-22.4,z:58.6,to:[-22.4,48],hd:1.4},{id:'library',x:-30.4,z:57.0,to:[-30,46],hd:0.95},
  {id:'observatory',x:-28.6,z:69.4,to:[-28.6,60],hd:1.5},{id:'lodge',x:-33.0,z:51.6,to:[-30,45],hd:1.2},
  {id:'tailor',x:-4.4,z:5.2,to:[-4.4,-3],hd:0.8},{id:'corecafe',x:4.4,z:5.2,to:[4.4,-3],hd:0.8},{id:'info',x:-5.6,z:12.5,to:[-5.6,5],hd:0.8},{id:'museum',x:5.6,z:12.8,to:[5.6,5],hd:1.0},
  {id:'xmas',x:-2.6,z:7.6,to:[-2.6,0],hd:0.85},{id:'photo',x:-0.86,z:7.6,to:[-0.86,0],hd:0.85},{id:'jai',x:0.86,z:7.6,to:[0.86,0],hd:0.85},{id:'letter',x:2.6,z:7.6,to:[2.6,0],hd:0.85}
];
var FALLBACK_C=[[-31.0,41.8],[12.4,66.2],[33.0,57.6]];
function normB(b){ var dx=0, dz=-1, hd=b.hd||0.9;
  if(b.door&&b.door.x!==undefined){ dx=b.door.x-b.x; dz=b.door.z-b.z; var dl=Math.sqrt(dx*dx+dz*dz); if(!b.hd&&dl>0.8) hd=Math.max(0.6,dl-0.55); }
  else if(b.to){ dx=b.to[0]-b.x; dz=b.to[1]-b.z; }
  var l=Math.sqrt(dx*dx+dz*dz)||1; dx/=l; dz/=l;
  return {id:b.id||'',key:String(b.id||b.theme||'').replace(/[_\-]?\d+$/,''),theme:b.theme||'',x:b.x,z:b.z,ox:dx,oz:dz,rx:-dz,rz:dx,hd:hd,hw:b.hw||0}; }
function clearRes(){
  for(var i=ents.length-1;i>=0;i--){ if(ents[i].res||ents[i].camp){ life.remove(ents[i].g); ents.splice(i,1); } }
  for(i=0;i<resProps.length;i++) if(resProps[i].pene) life.remove(resProps[i].g);
  resEnts.length=0; resProps.length=0; campEnts.length=0; campList.length=0; camps.length=0;
}
function buildResidents(){
  var reg=window.BLD_REG, list=null, camps=[], i;
  if(reg&&reg.length){ list=[]; for(i=0;i<reg.length;i++){ var r=reg[i]; if(r.kind==='campfire'||/^campfire/.test(r.id||'')) camps.push([r.x,r.z]); else list.push(r); } } if(window.CAMPFIRES) window.CAMPFIRES.forEach(function(c){ camps.push([c.x,c.z]); });
  resFallback=!(list&&list.length); BR_USED=resFallback?null:reg.length;
  if(resFallback) list=FALLBACK_B;
  if(!camps.length) camps=FALLBACK_C;
  var used={}, lodgeN=0;
  for(i=0;i<list.length;i++){ var B=normB(list[i]), f=RESM[B.key]||RESM[B.theme]||RESM[B.id]; if(!f) continue;
    if(f===RESM.lodge&&++lodgeN>3) continue; if(used[B.id]) continue; used[B.id]=1;
    try{ f(B); }catch(er){ if(window.console) console.warn('[life] res',B.id,er&&er.message); } }
  for(i=0;i<camps.length;i++){ try{ buildCamp(camps[i][0],camps[i][1],i); }catch(er2){ if(window.console) console.warn('[life] camp',er2&&er2.message); } }
}

/* ───────── 캠프파이어 기타리스트(흰 강아지) ───────── */
var noteM1, noteM2, noteD=[], camps=[];
var noteG1=null,noteG2=null;
function mkGuitar(){ var b=new Builder(), W=0xc98a4a, D=0x4a3020;
  b.sp(W,-0.05,0,0,0.11,0.11,0.045); b.sp(W,0.07,0,0,0.085,0.085,0.045); b.sp(0xe0a868,-0.05,0,0.03,0.095,0.095,0.02); b.sp(0xe0a868,0.07,0,0.03,0.07,0.07,0.02);
  b.sp(D,0.0,0,0.048,0.04,0.04,0.012); b.bx(D,-0.1,0,0.05,0.07,0.015,0.015);
  b.bx(0x8a5a38,0.27,0,0,0.32,0.035,0.03); b.bx(0x4a3228,0.27,0,0.018,0.32,0.026,0.012); b.bx(0x6a4a30,0.47,0,0,0.08,0.055,0.028);
  for(var i=0;i<3;i++) b.sp(0xe8e4da,0.46+i*0.0,-0.02+i*0.02,-0.02,0.01);
  for(var k=-1;k<=1;k++) b.bx(0xf3e7d6,0.17,k*0.008,0.056,0.62,0.004,0.004);
  return b; }
function mkWhiteDogParts(){ var N=0x3a2c28, C=0xfaf4e6, C2=0xefe3cf, bd=new Builder(), hd=new Builder();
  // 몸(앉은 자세, +z 가 앞)
  bd.sp(C,0,0.24,-0.02,0.16,0.21,0.15); bd.sp(0xfffaf0,0,0.22,0.08,0.1,0.13,0.06);
  bd.sp(C,0.11,0.09,-0.07,0.09,0.09,0.12); bd.sp(C,-0.11,0.09,-0.07,0.09,0.09,0.12);
  bd.sp(C,0.08,0.03,0.12,0.045,0.035,0.08); bd.sp(C,-0.08,0.03,0.12,0.045,0.035,0.08);
  bd.sp(C,0,0.08,-0.2,0.05,0.05,0.07); bd.sp(C,0,0.14,-0.26,0.045,0.07,0.05,-0.5,0,0);
  // 목도리
  bd.add(TOR,0xd9564a,0,0.4,0.03,0.12,0.12,0.12,Math.PI/2,0,0); bd.bx(0xd9564a,-0.05,0.3,0.14,0.05,0.2,0.025,0.2,0,0.1); bd.bx(0xf3e7d6,-0.05,0.21,0.145,0.05,0.025,0.026,0.2,0,0.1);
  // 오른팔(스트럼 반대=왼팔) 고정: 어깨(0.11,0.34,0.05) → 기타 넥
  cylTo(bd,C,0.11,0.34,0.05,0.27,0.37,0.23,0.036); bd.sp(C,0.27,0.37,0.24,0.048,0.042,0.05);
  // 머리: 피벗 = 목 (0,0.42,0.02)
  hd.sp(C,0,0.14,0.04,0.15,0.135,0.14); hd.sp(0xfffaf0,0,0.085,0.15,0.075,0.06,0.075); hd.sp(N,0,0.11,0.222,0.03,0.022,0.02);
  hd.sp(C2,0.135,0.12,0.0,0.05,0.115,0.075,0,0,0.3); hd.sp(C2,-0.135,0.12,0.0,0.05,0.115,0.075,0,0,-0.3); hd.sp(0xf3d8c8,0.135,0.1,0.01,0.03,0.08,0.05,0,0,0.3); hd.sp(0xf3d8c8,-0.135,0.1,0.01,0.03,0.08,0.05,0,0,-0.3);
  hd.add(ARC,N,0.065,0.17,0.17,0.036,0.036,0.03,0,0,0); hd.add(ARC,N,-0.065,0.17,0.17,0.036,0.036,0.03,0,0,0);
  hd.add(ARC,0x8a4a40,0,0.062,0.205,0.03,0.025,0.02,0,0,Math.PI);
  hd.sp(0xf4b0a8,0.1,0.11,0.15,0.028,0.018,0.012); hd.sp(0xf4b0a8,-0.1,0.11,0.15,0.028,0.018,0.012);
  hd.sp(C,0,0.26,0.05,0.04,0.03,0.04);
  return [bd,hd]; }
function buildCamp(fx,fz,idx){
  var parts=mkWhiteDogParts(), dx=0, dz=1.45, X=fx+dx, Z=fz+dz;
  var lg=addStatic(pLog(1.1,0x8a6238),X,0,Z,0,function(){},50); lg.rig.children[0].material=MVF; lg.camp=true; lg.leg=false; campEnts.push(lg);
  // 개: 앉은 몸 + 머리 + 기타 + 스트럼 팔
  var g=new T.Group(), rig=new T.Group(); g.add(rig);
  rig.add(new T.Mesh(parts[0].geo(),MVF));
  var head=new T.Mesh(parts[1].geo(),MVF); head.position.set(0,0.42,0.02); rig.add(head);
  var gt=new T.Mesh(mkGuitar().geo(),MVF); gt.position.set(0.02,0.2,0.2); gt.rotation.z=0.6; rig.add(gt);
  var arm=limbMesh(0.27,0.036,0xfaf4e6,0xfaf4e6); arm.material=MVF; arm.position.set(-0.11,0.34,0.05); arm.rotation.set(-0.93,0,0.5); rig.add(arm);
  g.scale.setScalar(1.35); g.position.set(X,0.27,Z); g.rotation.y=Math.PI;
  var e={g:g,rig:rig,head:head,arm:arm,gt:gt,upd:dogUpd,camp:true,leg:false,kind:'whitedog',x:X,z:Z,fx:fx,fz:fz,yaw:Math.PI,y0:0.27,seed:rnd()*10,idx:idx,sc:1.35,pet:false,eh:1.2};
  addEnt(e,55); campEnts.push(e); camps.push(e);
  // 청중: 고양이, 토끼, 사슴, 하이커
  var a;
  a=addStatic(mkCat(0xe0a060,true),fx+Math.cos(0.4)*1.3,0.3,fz+Math.sin(0.4)*1.3,Math.atan2(-Math.cos(0.4),-Math.sin(0.4)),listenU,50); setCamp(a);
  a=addStatic(mkRabbit(0xece4da),fx+Math.cos(5.4)*1.05,0,fz+Math.sin(5.4)*1.05,Math.atan2(-Math.cos(5.4),-Math.sin(5.4)),listenU,50); setCamp(a);
  a=addStatic(mkDeer(),fx+Math.cos(4.55)*2.1,0,fz+Math.sin(4.55)*2.1,Math.atan2(-Math.cos(4.55),-Math.sin(4.55)),listenU,50,0.9); setCamp(a);
  var hx=fx+Math.cos(2.5)*1.3, hz=fz+Math.sin(2.5)*1.3;
  var hk=makeRes({kind:'hiker',x:hx,z:hz,yaw:Math.atan2(-(fx-hx),-(fz-hz)),sit:true,fire:true,an:11,y0:0.15,noturn:true,faceP:false,look:{hat:2,hatc:0x79b38a,hs:1,hair:0x8a6a44,top:0xd98b7a,bot:0x6a5a4a,pack:0xe8c06a}});
  hk.res=false; hk.camp=true; var ri=resEnts.indexOf(hk); if(ri>=0) resEnts.splice(ri,1); campEnts.push(hk); setCampUpd(hk);
}
function setCamp(a){ a.rig.children[0].material=MVF; a.camp=true; a.leg=false; a.sc=a.sc||1; campEnts.push(a); a.eh=0.8; }
function setCampUpd(h){ var o=h.upd; h.upd=function(e,dt,t){ o(e,dt,t); e.rig.rotation.z+=Math.sin(t*3.9+e.seed)*0.03; }; }
function listenU(e,dt,t){ var ph=Math.sin(t*3.9+e.seed*0.0); e.rig.rotation.z=Math.sin(t*3.9)*0.05; e.rig.rotation.y=Math.sin(t*0.5+e.seed)*0.1; }
function dogUpd(e,dt,t){
  var ph=t*7.8, s1=Math.sin(ph), s2=Math.sin(ph*2);
  e.arm.rotation.x=-0.93+s1*0.3+s2*0.08; e.arm.rotation.z=0.5+Math.sin(ph*0.5)*0.05;
  e.head.rotation.z=Math.sin(t*1.95)*0.12; e.head.rotation.x=0.05+Math.sin(t*3.9)*0.04;
  e.gt.rotation.z=0.6+Math.sin(ph)*0.015; e.rig.position.y=Math.abs(Math.sin(t*3.9))*0.006; e.rig.rotation.z=Math.sin(t*1.95)*0.025;
}
function notesUpd(dt,t,night){
  var i, k, n1=0, n2=0, P=Pp;
  MVF.emissive.setRGB(0.5*night,0.22*night,0.04*night);
  for(i=0;i<camps.length;i++){ var c=camps[i], dx=c.x-P.px, dz=c.z-P.pz, far=(dx*dx+dz*dz>3025);
    for(k=0;k<6;k++){ var u=((t*0.35+k/6+c.seed)%1), M=(k&1)?noteM2:noteM1, ii=(k&1)?n2++:n1++, s=far?0:Math.sin(u*3.1416)*1.6;
      setM(M,i*3+(ii),c.x+Math.sin(u*5+k*2+c.seed)*0.35+0.2,0.7+u*2.2,c.z-0.2-u*0.4,0,Math.sin(t*1.5+k)*0.3,Math.sin(u*4+k)*0.25,s,s,s); } n1=n2=0; }
  noteM1.instanceMatrix.needsUpdate=true; noteM2.instanceMatrix.needsUpdate=true;
}

/* ───────── build ───────── */
function build(Gx){
  G=Gx; T=G.THREE; Pp=G.state().P;
  _o=new T.Object3D(); _col=new T.Color(); _v=new T.Vector3(); _nm=new T.Matrix3(); _D=new T.Object3D(); _Qz=new T.Quaternion(); _Zx=new T.Vector3(0,0,1);
  S=NI(new T.SphereGeometry(1,10,8)); CY=NI(new T.CylinderGeometry(1,1,1,8)); CO=NI(new T.ConeGeometry(1,1,8)); BX=NI(new T.BoxGeometry(1,1,1));
  TOR=NI(new T.TorusGeometry(1,0.2,6,14)); ARC=NI(new T.TorusGeometry(1,0.17,5,10,Math.PI));
  MV=G.mat(0xffffff); MV.vertexColors=true;
  MVD=G.mat(0xffffff); MVD.vertexColors=true; MVD.side=T.DoubleSide;
  life=new T.Group(); life.name='life'; G.scene.add(life);

  // 장애물(코어): 건물/조경
  var st=G.state(), i;
  (st.BUILDINGS||[]).forEach(function(b){ OBS.push([b.px,b.pz,1.0]); });
  (st.DECOR||[]).forEach(function(d){ OBS.push([d.px,d.pz,1.2]); });
  var SR={tree:0.55,palm:0.45,bush:0.4,rock:0.5,table:0.55,lamp:0.25,bench:0.7,snowman:0.45,pond:1.5,fence:0.6};
  (st.SCENERY||[]).forEach(function(s){ if(SR[s.t]) OBS.push([s.px,s.pz,SR[s.t]]); });
  OB=OBS.slice();
  var tl=0; for(i=0;i<RV.length-1;i++){ var l=Math.hypot(RV[i+1][0]-RV[i][0],RV[i+1][1]-RV[i][1]); RVL.push(l); tl+=l; } RVT=tl;
  var WY=0.1;

  /* 스플래시 링 */
  var rg=new T.RingGeometry(0.28,0.4,20); rg.rotateX(-Math.PI/2);
  for(i=0;i<8;i++){ var rm=G.mat(0xffffff,{transparent:true,opacity:0.7}); rm.depthWrite=false; var r=new T.Mesh(rg,rm); r.visible=false; life.add(r); rings.push({m:r,age:9,sz:1,wy:WY+0.03}); }

  /* NPC */
  NPC_ZONES.forEach(function(z){
    var made=[];
    for(var k=0;k<z.n;k++){ var o=npcCfg(z.kind,z.rect); made.push(makeNPC(o)); }
    if(made.length>=2){ made[1].leader=made[0]; made[0].buddy=made[1]; made[1].buddy=made[0]; made[1].ox=0.95; made[1].oz=0.25; made[1].x=made[0].x+0.95; made[1].z=made[0].z+0.25; made[1].tx=made[1].x; made[1].tz=made[1].z; }
  });
  // 낚시꾼(해변/강가)
  [[24.4,8],[24.4,19]].forEach(function(p){ makeNPC({rect:[p[0]-1,p[0]+1,p[1]-1,p[1]+1],fixed:true,fx:p[0],fz:p[1],fyaw:-Math.PI/2,skin:pick(SKINS),hair:pick(HAIRS),top:pick(TOPS),bot:0x4a6aa0,hs:1,hat:3,hatc:0x7a9ccf,rod:true,sc:1}); });
  makeNPC({rect:[11,14,34,38],fixed:true,fx:12.5,fz:35.7,fyaw:Math.atan2(0.6,1),skin:pick(SKINS),hair:pick(HAIRS),top:0xe8c06a,bot:0x6a5a4a,hs:0,hat:1,hatc:0x79b38a,rod:true,sc:1});

  /* 호수 새 */
  for(i=0;i<5;i++){ var d=addStatic(mkDuck(i%2),LAKE_X+6,WY,LAKE_Z,0,lakeFowlUpd,52); d.a=rnd()*6.28; d.w=(i%2?1:-1)*rr(0.06,0.11); d.r=rr(5.5,9); d.wy=WY; d.ty=0; d.dive=true; }
  for(i=0;i<3;i++){ var sw=addStatic(mkSwan(),LAKE_X+7,WY,LAKE_Z,0,lakeFowlUpd,52,1.1); sw.a=rnd()*6.28; sw.w=0.05*(i%2?1:-1); sw.r=rr(6,9); sw.wy=WY; sw.ty=0; }
  for(i=0;i<4;i++){ var rd=addStatic(mkDuck(i%2===0),RV[1][0],WY,RV[1][1],0,riverDuckUpd,50); rd.s=rr(0.1,0.9); rd.v=rr(0.012,0.02); rd.dir=i%2?1:-1; rd.lane=rr(-0.4,0.4); rd.wy=WY; rd.ty=0; }
  /* 보트 */
  [[40,10,6,12,0.05,1],[44,30,5,10,-0.045,2],[36,-2,4,8,0.06,1]].forEach(function(c){ var bt=addStatic(mkBoat(c[5]),c[0],WY,c[1],0,boatUpd,60); bt.cx=c[0]; bt.cz=c[1]; bt.rx=c[2]; bt.rz=c[3]; bt.w=c[4]; bt.a=rnd()*6.28; bt.wy=WY; bt.ty=0; bt.g.scale.setScalar(1.15); });
  var rb=addStatic(mkBoat(0),LAKE_X-1,WY,LAKE_Z,0,boatUpd,50); rb.cx=LAKE_X+2; rb.cz=LAKE_Z+1; rb.rx=5.5; rb.rz=5; rb.w=0.07; rb.a=1; rb.wy=WY; rb.ty=0;
  var lsb=addStatic(mkBoat(2),LAKE_X-4,WY,LAKE_Z,0,boatUpd,50,0.7); lsb.cx=LAKE_X; lsb.cz=LAKE_Z; lsb.rx=7.5; lsb.rz=7; lsb.w=-0.05; lsb.a=3; lsb.wy=WY; lsb.ty=0;
  /* 점프하는 물고기 */
  function addFish(hx,hz,hr,c,s,big,t0,t1){ var f=addStatic(mkFish(c,s),hx,WY,hz,0,fishUpd,55); f.state=0; f.timer=rr(0,t1); f.hx=hx; f.hz=hz; f.hr=hr; f.wy=WY; f.H=big?1.1:0.55; f.dur=big?1.3:0.8; f.len=big?3.4:1.8; f.big=big; f.t0=t0; f.t1=t1; f.g.visible=false; f.u=0; f.vx=0; f.vz=1; f.sx=hx; f.sz=hz; }
  for(i=0;i<5;i++) addFish(LAKE_X+rr(-2,2),LAKE_Z+rr(-7,7),3,pick([0xf0a05a,0xe8d070,0xf08a7a]),1.3,false,3,9);
  for(i=0;i<2;i++) addFish(rr(32,44),rr(2,34),4,0x8aa6c0,2.6,true,7,16);
  for(i=0;i<2;i++) addFish(rr(31,40),rr(0,30),3,0xf0a05a,1.4,false,4,10);

  /* 갈매기(서있는) */
  [[24.6,2],[25.0,10],[24.2,15.5],[24.9,22],[24.5,30]].forEach(function(p,idx){ var gl=addStatic(mkGull(),p[0],0,p[1],Math.PI/2+rr(-0.5,0.5),function(e,dt,t){ e.rig.rotation.y=Math.sin(t*0.4+e.seed)*0.5*(Math.sin(t*0.13+e.seed)>0.2?1:0); e.rig.rotation.x=0.2*Math.max(0,Math.sin(t*1.3+e.seed)-0.8)*5; },46); });

  /* 농장 동물 */
  for(i=0;i<7;i++) addWalker(mkSheep(),[-31,-22,-3,9],{spd:0.22,ps:5,idle:1,p0:3,p1:9,sc:rr(0.9,1.1),d1:3.5});
  for(i=0;i<4;i++) addWalker(mkCow(),[-32,-24,12,22],{spd:0.2,ps:4,idle:1,p0:4,p1:10,sc:rr(1,1.1),d1:4,rad:0.6});
  for(i=0;i<7;i++) addWalker(mkChicken(),[-22,-15,6,14],{spd:0.5,ps:12,idle:2,p0:1,p1:4,sc:rr(0.85,1.05),d0:0.8,d1:2.5,rad:0.2});
  for(i=0;i<3;i++) addWalker(mkPig(),[-31,-25,26,34],{spd:0.25,ps:6,idle:3,p0:3,p1:8,sc:rr(0.9,1.1),d1:3});
  /* 고양이 */
  [[0xe0a060],[0x9aa0a8],[0xf3e7d6]].forEach(function(c,k){ if(k<2) addWalker(mkCat(c[0]),[-9,9,24,40],{spd:0.45,ps:8,idle:3,p0:4,p1:10,sc:1,d1:5,rad:0.25}); });
  var sc=st.SCENERY||[], bench=null, fence=null; sc.forEach(function(s){ if(s.t==='bench'&&!bench) bench=s; if(s.t==='fence'&&!fence) fence=s; });
  if(bench) addStatic(mkCat(0xe0a060,true),bench.px,0.4,bench.pz,Math.PI,function(e,dt,t){ e.rig.rotation.y=Math.sin(t*0.5+e.seed)*0.15; e.rig.scale.y=1+Math.sin(t*1.8)*0.01; },30);
  if(fence) addStatic(mkCat(0xb0b6bc,true),fence.px,0.46,fence.pz,Math.PI,function(e,dt,t){ e.rig.rotation.y=Math.sin(t*0.4+e.seed)*0.2; },30);
  addStatic(mkCat(0x5a4a42,true),7.7,0,3.4,Math.PI,function(e,dt,t){ e.rig.rotation.y=Math.sin(t*0.45)*0.2; },30);
  /* 토끼/사슴/다람쥐/게 */
  [[-12,12,-7,-1.2],[-12,12,-7,-1.2],[-12,12,-7,-1.2],[-30,-14,40,48],[14,30,38,46],[14,30,38,46]].forEach(function(rc,k){ addWalker(mkRabbit(k%2?0xc8b8a8:0xece4da),rc,{spd:0.8,ps:9,hop:true,hh:0.14,idle:3,p0:2,p1:6,d0:1,d1:3.5,rad:0.2}); });
  [[-26,-10,66,74],[-26,-10,66,74],[10,28,64,74],[10,28,64,74]].forEach(function(rc){ addWalker(mkDeer(),rc,{spd:0.3,ps:4,idle:1,p0:4,p1:10,sc:rr(0.95,1.1),d1:4,rad:0.5,R:48}); });
  addWalker(mkSquirrel(),[-6.4,-3.0,10.4,13.6],{spd:0.9,ps:10,hop:true,hh:0.08,p0:1,p1:3,d0:0.6,d1:2,rad:0.2,sc:1.1});
  for(i=0;i<6;i++){ var cr=addWalker(mkCrab(),[23.2,25.2,0,34],{spd:0.3,ps:14,side:true,yaw:Math.PI/2,p0:1,p1:5,d0:0.5,d1:2.2,rad:0.15,sc:1}); }

  /* 주민 · 캠프파이어 */
  MVF=G.mat(0xffffff); MVF.vertexColors=true;
  (function(){ var ge=emoteGeo(0), gh=emoteGeo(1); for(var q=0;q<4;q++){ var m=new T.Mesh(q<2?ge:gh,MVD); m.visible=false; m.frustumCulled=false; life.add(m); emoP.push({m:m,k:q<2?0:1,t:0,e:null}); }
    var n1=new Builder(), n2=new Builder(); n1.sp(0xe8708a,0,0,0,0.07,0.05,0.025,0,0,0.4); n1.bx(0xe8708a,0.06,0.12,0,0.018,0.22,0.018); n1.sp(0xe8708a,0.1,0.21,0,0.05,0.025,0.012,0,0,-0.6);
    n2.sp(0x6aa0d8,0,0,0,0.07,0.05,0.025,0,0,0.4); n2.sp(0x6aa0d8,0.17,-0.03,0,0.07,0.05,0.025,0,0,0.4); n2.bx(0x6aa0d8,0.06,0.12,0,0.018,0.22,0.018); n2.bx(0x6aa0d8,0.23,0.09,0,0.018,0.22,0.018); n2.bx(0x6aa0d8,0.145,0.225,0,0.2,0.04,0.016,0,0,-0.15);
    noteM1=mkInst(n1.geo(),MVD,18); noteM2=mkInst(n2.geo(),MVD,18); noteM1.instanceMatrix.setUsage(T.DynamicDrawUsage); })();
  buildResidents();
  window.__lifeDebug={ents:ents,bad:bad,camps:camps,res:resEnts};

  /* 하늘 새(V자 편대) + 갈매기(바다 위) */
  inst.birds=mkInst(wingBird(0x6a7488,0x5a6478).geo(),MV,14,false); inst.birds.name='bird_flock';
  inst.gulls=mkInst(wingBird(0xfbfbf8,0xfbfbf8).geo(),MV,8,false); inst.gulls.name='bird_gulls';
  /* 구름 */
  var cmat=G.mat(0xffffff,{transparent:true,opacity:0.92}); cmat.fog=false; cmat.emissive.setRGB(0.8,0.8,0.8); cmat.depthWrite=false; inst.cloudMat=cmat;
  var CN=34; inst.cloud=mkInst(S,cmat,CN*4,false); inst.cl=[]; inst.cloud.name='cloud_puffs'; window.GFX=window.GFX||{}; GFX.cloudMesh=inst.cloud;
  for(i=0;i<CN;i++){ var cl={x:rr(-150,150),z:rr(46,125),a:rr(0.37,0.5),s:rr(3.5,6.5),w:rr(0.25,0.7),p:[]}; for(var k=0;k<4;k++) cl.p.push([(k-1.5)*cl.s*0.8,rr(-0.2,0.3)*cl.s,(k%2?1:-1)*rr(0,0.4)*cl.s,cl.s*rr(0.65,1.0)*(k===1||k===2?1.15:0.85)]); inst.cl.push(cl); }
  /* 나비/벌/잠자리 */
  var BFN=22; inst.bf=mkInst(wingInsect(0xffffff).geo(),MV,BFN,true); inst.bfd=[]; var bf0=BF_CL.length;
  var bcols=[0xe79ab0,0xf0d86a,0x9fd4f0,0xf0a070,0xb99be0,0xffffff];
  for(i=0;i<BFN;i++){ var cc=(i>=18&&BF_CL.length>10)?BF_CL[10+((i-18)%(BF_CL.length-10))]:pick(BF_CL.slice(0,10)); inst.bf.setColorAt(i,_col.setHex(pick(bcols))); inst.bfd.push({c:cc,a:rnd()*6.28,w:rr(0.4,0.9),h:rr(0.5,1.4),r:rr(0.4,1)*cc[2],s:rnd()*10}); }
  inst.bee=mkInst(bee().geo(),MV,10,false); inst.beed=[];
  for(i=0;i<10;i++){ var c2=pick(BF_CL); inst.beed.push({c:c2,a:rnd()*6.28,w:rr(0.8,1.6),h:rr(0.4,1.0),r:rr(0.3,0.8)*c2[2],s:rnd()*10}); }
  inst.dfly=mkInst(dragonfly().geo(),MV,7,false); inst.dfd=[];
  for(i=0;i<7;i++){ var rp=[0,0]; if(i<4){ var an=rnd()*6.28; rp=[LAKE_X+Math.cos(an)*(LAKE_R+0.5),LAKE_Z+Math.sin(an)*(LAKE_R+0.5)]; } else rvPoint(rr(0.1,0.9),rp); inst.dfd.push({x:rp[0],z:rp[1],a:rnd()*6.28,w:rr(0.5,1.1),r:rr(1.2,2.6),h:rr(0.6,1.2),s:rnd()*10}); }
  inst.dfly.count=0; inst.dfly.visible=false; inst.bee.count=0; inst.bee.visible=false;   // 잠자리·벌(날파리) 제거
  /* 굴뚝 연기 */
  /* 실제 굴뚝(buildings·bld_kit·district_x·home 이 window.CHIMS 에 적는다) 가운데 가까운 12곳에서만 피어오른다 */
  (function(){ var c=document.createElement('canvas'); c.width=c.height=64; var g=c.getContext('2d'); [[32,33,30,.55],[24,27,17,.35],[41,29,17,.35],[33,41,18,.3]].forEach(function(q){ var r=g.createRadialGradient(q[0],q[1],1,q[0],q[1],q[2]); r.addColorStop(0,'rgba(255,255,255,'+q[3]+')'); r.addColorStop(.5,'rgba(255,255,255,'+q[3]*.55+')'); r.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=r; g.fillRect(0,0,64,64); });
    inst.smat=G.curveMat(new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0xffffff,transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide})); inst.smesh=mkInst(new T.PlaneGeometry(2,2),inst.smat,12*SMN,false); inst.smesh.name='chimney_smoke'; inst.smesh.renderOrder=2; inst.sm=[]; inst.smT=0; for(var k=0;k<12*SMN;k++) inst.sm.push({c:null,o:(k%SMN)/SMN,sp:rr(0.115,0.13),d:rr(0.85,1.2),a:rnd()*6,r:rnd()*6}); })();
  /* 풍선/연 */
  var bal=new T.Group(); bal.add(mesh(mkBalloon())); bal.scale.setScalar(1.7); life.add(bal); inst.bal=bal;
  inst.kites=[]; [[0xe79ab0,0xf0d86a,-16,34],[0x7a9ccf,0xf3e7d6,18,42]].forEach(function(k){ var kg=new T.Group(), kr=new T.Group(); kg.add(kr); kr.add(mesh(mkKite(k[0],k[1]),true)); kg.scale.setScalar(1.6); life.add(kg); inst.kites.push({g:kg,r:kr,x:k[2],d:k[3],s:rnd()*9}); });
  /* 별/유성/반딧불/낙엽 */
  var n,pos,col;
  n=90; pos=new Float32Array(n*3); inst.stars=pos;
  var sg=new T.BufferGeometry(); sg.setAttribute('position',new T.BufferAttribute(pos,3));
  var smt=G.curveMat(new T.PointsMaterial({color:0xfff6d8,size:2.4,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,fog:false}));
  inst.starp=new T.Points(sg,smt); inst.starp.frustumCulled=false; life.add(inst.starp);
  inst.starb=[]; for(i=0;i<n;i++) inst.starb.push([rr(-110,110),rr(55,130),rr(0.36,0.5)]);
  var sstar=new T.Mesh(S,G.curveMat(new T.MeshBasicMaterial({color:0xfff6d0,transparent:true,opacity:0,fog:false}))); sstar.scale.set(3.2,0.12,0.12); sstar.visible=false; sstar.frustumCulled=false; life.add(sstar);
  inst.shoot={m:sstar,t:-1,cool:rr(6,12),x:0,d:0,a:0,dir:1};
  var glow=glowTex();
  n=72; pos=new Float32Array(n*3); col=new Float32Array(n*3); inst.ffp=pos; inst.ffc=col;
  var fg=new T.BufferGeometry(); fg.setAttribute('position',new T.BufferAttribute(pos,3)); fg.setAttribute('color',new T.BufferAttribute(col,3));
  inst.ffm=G.curveMat(new T.PointsMaterial({map:glow,size:0.5,vertexColors:true,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending}));
  inst.ff=new T.Points(fg,inst.ffm); inst.ff.frustumCulled=false; inst.ff.visible=false; life.add(inst.ff);
  inst.ffd=[]; for(i=0;i<n;i++){ var fc=pick(FL_CL); inst.ffd.push({c:fc,a:rnd()*6.28,w:rr(0.2,0.6),r:rr(0.2,1)*fc[2],h:rr(0.3,1.8),s:rnd()*10}); }
  n=110; pos=new Float32Array(n*3); col=new Float32Array(n*3); inst.lfp=pos; inst.lfc=col; inst.lfd=[];
  var lcs=[0xd98b7a,0xe8c06a,0xf3a8bc,0xe8c06a,0xc98a5a,0xffffff];
  for(i=0;i<n;i++){ inst.lfd.push({x:rr(-14,14),z:rr(-5,22),y:rr(0,9),s:rnd()*10,v:rr(0.35,0.7)}); _col.setHex(pick(lcs)); col[i*3]=_col.r; col[i*3+1]=_col.g; col[i*3+2]=_col.b; }
  var lg=new T.BufferGeometry(); lg.setAttribute('position',new T.BufferAttribute(pos,3)); lg.setAttribute('color',new T.BufferAttribute(col,3));
  inst.lfm=G.curveMat(new T.PointsMaterial({map:glow,alphaTest:0.05,size:0.26,vertexColors:true,transparent:true,opacity:0.9,depthWrite:false}));
  inst.lf=new T.Points(lg,inst.lfm); inst.lf.frustumCulled=false; life.add(inst.lf);
  built=true;
}

/* ───────── update ───────── */
var _tmpA=0;
function update(dt,Gx){
  if(!built||!life.visible) return;
  if(dt>0.1) dt=0.1; clock+=dt; frame++; var t=clock, P=Pp, px=P.px, pz=P.pz, i, night=Gx.night();
  if(frame===40&&CL){ try{ ents.forEach(function(e){ if(!e.res||e.camp||e.sit||e.swing||e.y0>0.01||e.kind==='guest') return; var q=CL.resolve(e.x,e.z,0.22); if(Math.abs(q[0]-e.x)+Math.abs(q[1]-e.z)>0.05){ e.x=q[0]; e.z=q[1]; e.tx=q[0]; e.tz=q[1]; e.mode=0; e.g.position.x=q[0]; e.g.position.z=q[1]; } }); }catch(er){} }
  if(frame===40){ try{ scanBuildings(); ents.forEach(function(e){ if(e.upd===npcUpd||e.upd===walkUpd){ if(bad(e.x,e.z,0.3,e.leg)){ var rc=e.rect, p=spawnPt(rc,0.4,e.leg); e.x=e.tx=p[0]; e.z=e.tz=p[1]; e.moving=false; e.mode=0; } } }); }catch(er){} }

  if(!settled&&window.SOLIDFILL&&SOLIDFILL.done){ try{ LIFE.moved=settle(); }catch(er){ console.warn('[life]',er); } }
  if(resFallback&&clock<8&&window.BLD_REG&&window.BLD_REG.length){ clearRes(); buildResidents(); }
  /* 엔티티 */
  for(i=0;i<ents.length;i++){ var e=ents[i], dx=e.x-px, dz=e.z-pz;
    if(dx*dx+dz*dz>e.R2){ if(e.g.visible && e.upd!==fishUpd) e.g.visible=false; continue; }
    if(!e.g.visible && e.upd!==fishUpd) e.g.visible=true;
    var ox0=e.x, oz0=e.z, wk=(e.upd===npcUpd||e.upd===walkUpd||e.upd===resUpd);
    e.upd(e,dt,t); if(e.pet) petReact(e,dt,t);
    /* 걷는 동안 발은 늘 땅에: 포장 마당(+0.17)과 잔디를 오가도 뜨거나 묻히지 않는다 */
    if(wk&&settled&&!e.legL&&(e.y0||0)<.5&&!e.swing&&!e.camp&&(e.x!==ox0||e.z!==oz0)){ var hy=window.GH(e.x,e.z); if(hy>-.3&&hy<.6){ var ny=(e.y0||0)+(hy-(e.y0||0))*Math.min(1,dt*10); e.y0=ny; if(!e.pet||!(e.hopT>0)) e.g.position.y=ny; } }
    /* 건물·모형 통과 금지: 이동 후 솔리드 안이면 이전 위치로 되돌리고 목적지를 취소(이미 안에 있으면 밖으로 밀어냄) */
    if(wk&&CL&&(e.x!==ox0||e.z!==oz0)&&bad(e.x,e.z,0.2,e.leg)){
      if(!bad(ox0,oz0,0.2,e.leg)){ e.x=ox0; e.z=oz0; e.mode=0; e.moving=false; e.timer=rr(0.6,1.6); e.tx=ox0; e.tz=oz0; }
      else { var qq=CL.resolve(e.x,e.z,0.3); if(!CL.inWater(qq[0],qq[1])){ e.x=qq[0]; e.z=qq[1]; } e.mode=0; e.moving=false; e.timer=rr(0.6,1.6); e.tx=e.x; e.tz=e.z; } } }
  emoUpd(dt,t); notesUpd(dt,t,night);
  /* 링 */
  for(i=0;i<rings.length;i++){ var r=rings[i]; if(r.age<1){ r.age+=dt; var u=r.age/1.0; r.m.scale.setScalar((0.3+u*2.6)*r.sz); r.m.material.opacity=0.7*(1-u); if(u>=1) r.m.visible=false; } }

  /* 새 V 편대: 플레이어 상대 좌표, 하늘 띠에 맞춰 y */
  var bm=inst.birds, k, f, base, d;
  for(f=0;f<2;f++){ var dir=f?-1:1, cx=wrapv(t*(2.2+f)*dir*1+f*70-px*0.2,300)*0.6, rz=52+f*18, ad=rz+6.2, yy=skyY(ad,0.44-f*0.03);
    for(k=0;k<7;k++){ var row=k===0?0:((k+1)>>1), side=(k&1)?1:-1; if(k===0) side=0;
      var bx=cx-dir*row*1.6, bz=rz+row*1.2*side*1.0, flap=0.55+0.45*Math.sin(t*7+k*0.7+f);
      setM(bm,f*7+k,px+bx,yy+Math.sin(t*0.8+k)*0.3-(row*0.02),pz+bz,0,dir>0?Math.PI/2:-Math.PI/2,0,1.6,flap*1.6,1.6); } }
  bm.instanceMatrix.needsUpdate=true;
  var gm=inst.gulls;
  for(k=0;k<8;k++){ var gcx=k<4?38:36, gcz=k<4?10:30, ga=t*(0.5+(k%4)*0.07)+k*1.7, rad=5+(k%4)*1.5, gx=gcx+Math.cos(ga)*rad, gzz=gcz+Math.sin(ga)*rad;
    setM(gm,k,gx,7+Math.sin(t*0.7+k)*0.8+(k%3),gzz,0.0,Math.atan2(-Math.sin(ga),Math.cos(ga)),Math.sin(t*0.9+k)*0.1,1.2,(0.5+0.5*Math.sin(t*6+k*2))*1.3+0.3,1.2); }
  gm.instanceMatrix.needsUpdate=true;
  /* 구름 */
  var cm=inst.cloud, ci=0; if(window.GFX&&GFX.cloudsHidden){ cm.visible=false; } else { cm.visible=true;
  inst.cloudMat.color.setRGB(1-night*0.78,1-night*0.74,1-night*0.5); inst.cloudMat.emissive.setScalar(0.8*(1-night*0.9));
  for(i=0;i<inst.cl.length;i++){ var cl=inst.cl[i], cxx=wrapv(cl.x+t*cl.w-px*0.15,320), cd=cl.z+6.2, cy=skyY(cd,cl.a);
    for(k=0;k<4;k++){ var q=cl.p[k]; setM(cm,ci++,px+cxx+q[0],cy+q[1],pz+cl.z+q[2],0,0,0,q[3]*1.1,q[3]*0.55,q[3]*0.9); } }
  cm.instanceMatrix.needsUpdate=true; }
  /* 나비/벌/잠자리 */
  var SN=window.T2&&T2.season?T2.season():'summer', wxk=window.WEATHER&&WEATHER.kind, bfOn=SN!=='winter'&&night<.5&&wxk!=='rain'&&wxk!=='snow'&&wxk!=='storm', GY=window.GH||function(){ return 0; };   /* 나비는 봄~가을 맑은 낮에만 */
  var bf=inst.bf; bf.visible=bfOn;
  var b, far;
  if(bfOn) for(i=0;i<bf.count;i++){ b=inst.bfd[i]; b.a+=dt*b.w*0.5; var xx=b.c[0]+Math.cos(b.a+b.s)*b.r+Math.sin(t*0.7+b.s)*0.8, zz=b.c[1]+Math.sin(b.a*1.3+b.s)*b.r, yy2=GY(xx,zz)+0.5+b.h+Math.sin(t*1.3+b.s)*0.3; if(!b.nb&&window.SOLIDFILL&&SOLIDFILL.done) b.nb=(window.BLD_REG||[]).filter(function(q){ return q.hw&&Math.abs(q.x-b.c[0])<q.hw+b.r+2&&Math.abs(q.z-b.c[1])<q.hd+b.r+2; }); if(b.nb) for(k=0;k<b.nb.length;k++){ var bq=b.nb[k], ex=bq.hw+.3-Math.abs(xx-bq.x), ez=bq.hd+.3-Math.abs(zz-bq.z); if(ex>0&&ez>0){ if(ex<ez) xx+=(xx<bq.x?-ex:ex); else zz+=(zz<bq.z?-ez:ez); } } /* 벽을 뚫지 않고 벽을 타고 돈다 */
    var hd=Math.atan2(-Math.sin(b.a+b.s)*b.r, Math.cos(b.a*1.3+b.s)*1.3*b.r);
    far=(xx-px)*(xx-px)+(zz-pz)*(zz-pz)>2025?0:1;
    setM(bf,i,xx,yy2,zz,0,hd,Math.sin(t*3+b.s)*0.15,(0.45+0.5*Math.abs(Math.sin(t*13+b.s)))*far,0.9*far,0.9*far); }
  bf.instanceMatrix.needsUpdate=true; if(bf.instanceColor) bf.instanceColor.needsUpdate=true;
  var be=inst.bee;
  for(i=0;i<be.count;i++){ b=inst.beed[i]; b.a+=dt*b.w; var bx2=b.c[0]+Math.cos(b.a+b.s)*b.r, bz2=b.c[1]+Math.sin(b.a*1.2+b.s)*b.r;
    far=(bx2-px)*(bx2-px)+(bz2-pz)*(bz2-pz)>2025?0:1;
    setM(be,i,bx2,0.4+b.h+Math.sin(t*3+b.s)*0.12,bz2,0,Math.atan2(-Math.sin(b.a+b.s),Math.cos(b.a*1.2+b.s)*1.2),0,far,(0.8+0.4*Math.sin(t*40+b.s))*far,far); }
  be.instanceMatrix.needsUpdate=true;
  var df=inst.dfly;
  for(i=0;i<df.count;i++){ var q2=inst.dfd[i], ph=t*q2.w+q2.s, ox=Math.sin(ph)*q2.r+Math.sin(ph*2.7)*0.4, oz=Math.cos(ph*0.8)*q2.r;
    far=(q2.x-px)*(q2.x-px)+(q2.z-pz)*(q2.z-pz)>1600?0:1.3;
    setM(df,i,q2.x+ox,0.45+q2.h+Math.sin(ph*3)*0.15,q2.z+oz,0,Math.atan2(Math.cos(ph)*q2.r,-Math.sin(ph*0.8)*q2.r*0.8),0,far,far*(0.8+0.4*Math.sin(t*50+i)),far); }
  df.instanceMatrix.needsUpdate=true;
  /* 굴뚝 연기 */
  var sm=inst.smesh;
  if((inst.smT-=dt)<=0){ inst.smT=2; var CS=[]; (window.CHIMS||[]).forEach(function(q,qi){ var o=q.o, w=q.w||(q.w=new T.Vector3()); if(o){ for(var a=o;a&&a!==G3.scene;a=a.parent) if(!a.visible) return; if(!a) return; w.copy(q.v); o.localToWorld(w); } else w.copy(q.v);
      if(SN==='summer'&&qi%3) return; var d=Math.hypot(w.x-px,w.z-pz); if(d<85) CS.push([d,q]); }); CS.sort(function(a,b){ return a[0]-b[0]; }); for(i=0;i<inst.sm.length;i++) inst.sm[i].c=CS[(i/SMN)|0]?CS[(i/SMN)|0][1]:null; sm.visible=CS.length>0; }
  var lum=1-night*.72; inst.smat.color.setRGB(.93*lum,.92*lum,.92*lum+night*.03); var cq=G3.camera.quaternion;
  if(sm.visible) for(i=0;i<inst.sm.length;i++){ var s=inst.sm[i], c=s.c; if(!c){ setM(sm,i,0,-90,0,0,0,0,.001,.001,.001); continue; } var u2=(t*s.sp+s.o)%1, sz=Math.min(1,u2*6,(1-u2)*2.6)*(0.20+u2*0.62)*s.d*c.s;
    _D.position.set(c.w.x+(u2*u2*1.7+u2*.2)*c.s+Math.sin(u2*7+s.a)*0.06,c.w.y+(u2*2.7+.06)*c.s,c.w.z+Math.sin(u2*5+s.a)*.08); _D.quaternion.copy(cq).multiply(_Qz.setFromAxisAngle(_Zx,s.r+u2*.9)); _D.scale.set(sz,sz,sz); _D.updateMatrix(); sm.setMatrixAt(i,_D.matrix); }
  sm.instanceMatrix.needsUpdate=true;
  /* 풍선/연 */
  var bal=inst.bal, bd=60, byy=skyY(bd+6.2,0.43); bal.position.set(px+Math.sin(t*0.035)*26-8,byy+Math.sin(t*0.4)*0.4,pz+bd+Math.cos(t*0.021)*6); bal.rotation.y=t*0.05; bal.rotation.z=Math.sin(t*0.3)*0.03;
  for(i=0;i<inst.kites.length;i++){ var kt=inst.kites[i], kd=kt.d, ky=skyY(kd+6.2,0.40);
    kt.g.position.set(px+kt.x+Math.sin(t*0.5+kt.s)*2.5,ky+Math.sin(t*0.9+kt.s)*0.5,pz+kd); kt.g.rotation.y=Math.sin(t*0.4+kt.s)*0.4+Math.PI; kt.r.rotation.z=Math.sin(t*1.3+kt.s)*0.25; kt.r.rotation.x=-0.5+Math.sin(t*1.7+kt.s)*0.12; }
  /* 별/유성 */
  var sp=inst.stars; inst.starp.material.opacity=Math.max(0,(night-0.25)*1.4);
  if(inst.starp.material.opacity>0.01){ inst.starp.visible=true;
    for(i=0;i<inst.starb.length;i++){ var sb=inst.starb[i], sd=sb[1]+6.2; sp[i*3]=px+sb[0]+(-px*0.02); sp[i*3+1]=skyY(sd,sb[2]); sp[i*3+2]=pz+sb[1]; }
    inst.starp.geometry.attributes.position.needsUpdate=true; } else inst.starp.visible=false;
  var sh=inst.shoot;
  if(night>0.5){ if(sh.t<0){ sh.cool-=dt; if(sh.cool<=0){ sh.t=0; sh.x=rr(-40,40); sh.d=rr(55,80); sh.a=rr(0.42,0.5); sh.dir=rnd()<0.5?1:-1; sh.cool=rr(9,22); sh.m.visible=true; } } }
  if(sh.t>=0){ sh.t+=dt; var su=sh.t/0.9; if(su>=1){ sh.t=-1; sh.m.visible=false; } else {
    var sx=px+sh.x-sh.dir*su*34*1.0+sh.dir*0, sy=skyY(sh.d+6.2,sh.a)-su*3; sh.m.position.set(px+sh.x+sh.dir*(su-0.5)*40,sy+2,pz+sh.d); sh.m.rotation.z=-sh.dir*0.07; sh.m.material.opacity=Math.sin(su*3.1416); } }
  /* 반딧불 */
  if(false){ inst.ff.visible=true; inst.ffm.opacity=Math.min(1,night*1.3); var fp=inst.ffp, fc=inst.ffc;
    for(i=0;i<inst.ffd.length;i++){ var o=inst.ffd[i], a=o.a+t*o.w; fp[i*3]=o.c[0]+Math.cos(a)*o.r+Math.sin(t*0.6+o.s)*0.5; fp[i*3+1]=o.h+Math.sin(t*0.9+o.s)*0.35; fp[i*3+2]=o.c[1]+Math.sin(a*1.3)*o.r;
      var br=0.15+0.85*Math.max(0,Math.sin(t*1.7+o.s*3)); fc[i*3]=0.85*br; fc[i*3+1]=1.0*br; fc[i*3+2]=0.35*br; }
    inst.ff.geometry.attributes.position.needsUpdate=true; inst.ff.geometry.attributes.color.needsUpdate=true; } else inst.ff.visible=false;
  /* 낙엽/꽃잎: 플레이어 주변 래핑 */
  /* 봄 꽃잎 · 여름 꽃가루 · 가을 낙엽 · 겨울 눈가루 */ if(inst.lfs!==SN){ inst.lfs=SN; var LC={spring:[0xf3a8bc,0xffd0dc,0xffffff],summer:[0xf4f8d8,0xdff0b0,0xffffff],autumn:[0xd98b7a,0xe8c06a,0xc98a5a,0xd9713a],winter:[0xffffff,0xeaf4ff]}[SN]; for(i=0;i<inst.lfd.length;i++){ _col.setHex(LC[i%LC.length]); inst.lfc[i*3]=_col.r; inst.lfc[i*3+1]=_col.g; inst.lfc[i*3+2]=_col.b; } inst.lf.geometry.attributes.color.needsUpdate=true; inst.lf.geometry.setDrawRange(0,SN==='summer'?35:SN==='winter'?60:inst.lfd.length); }
  var lp=inst.lfp; inst.lfm.opacity=0.95-night*0.6;
  for(i=0;i<inst.lfd.length;i++){ var l=inst.lfd[i]; l.y-=dt*l.v; if(l.y<0) l.y+=9; l.x+=dt*0.25;
    lp[i*3]=px+wrapv(l.x+Math.sin(t*0.8+l.s)*0.7-px,28); lp[i*3+1]=l.y+0.05; lp[i*3+2]=pz+6+wrapv(l.z+Math.cos(t*0.6+l.s)*0.7-pz-6,28); }
  inst.lf.geometry.attributes.position.needsUpdate=true;
}

/* 배치가 다 끝난 뒤 한 번: ① 보도가 올라온 만큼 발·물건을 올린다(가게 앞 사람들의 다리가 땅에 묻혀 있었다) ② 나중에 난 찻길에 서 있던 사람·동물을 길 밖으로 옮긴다 */
function settle(){ settled=true; var up=[], n=[0,0,0], gh=window.GH; if(!gh) return n; function P(e){ return e.g&&e.g.position; }
  var road=onRoad;
  ents.forEach(function(e){ if(!e.g||e.wy!=null||e.camp||e.swing) return; if(e.upd!==npcUpd&&e.upd!==walkUpd&&e.upd!==resUpd&&!e.res) return; if(resProps.indexOf(e)>=0||!road(e.x,e.z)||e.y0>.3) return;
    for(var r=.8;r<9;r+=.6) for(var i=0;i<16;i++){ var a=i*.3927+(e.seed||0), x=e.x+Math.cos(a)*r, z=e.z+Math.sin(a)*r; if(bad(x,z,.3,e.leg)||road(x+.5,z)||road(x-.5,z)||road(x,z+.5)||road(x,z-.5)) continue; if(ents.some(function(o){ return o!==e&&o.g&&Math.hypot(o.x-x,o.z-z)<.6; })) continue; var dx=x-e.x, dz=z-e.z; e.x=x; e.z=z; e.tx=x; e.tz=z; e.moving=false; e.mode=0; if(e.rect){ e.rect=[Math.min(e.rect[0],x-1),Math.max(e.rect[1],x+1),Math.min(e.rect[2],z-1),Math.max(e.rect[3],z+1)]; } e.route=null; e.g.position.x=x; e.g.position.z=z; n[0]++; return; } });
  /* 울타리·건초 속에 낀 채 굳어 있던 동물: 제 구역 안 빈자리로, 서로 떨어뜨려서 */
  ents.forEach(function(e){ if(e.upd!==walkUpd||!e.rect||!bad(e.x,e.z,Math.min(.3,e.rad),e.leg)&&!ents.some(function(o){ return o!==e&&o.upd===walkUpd&&Math.hypot(o.x-e.x,o.z-e.z)<.45; })) return; for(var k=0;k<60;k++){ var x=rr(e.rect[0],e.rect[1]), z=rr(e.rect[2],e.rect[3]); if(bad(x,z,Math.min(.3,e.rad),e.leg)) continue; if(k<45&&ents.some(function(o){ return o!==e&&o.g&&Math.hypot(o.x-x,o.z-z)<(k<25?.9:.6); })) continue; e.x=e.tx=x; e.z=e.tz=z; e.moving=false; e.g.position.x=x; e.g.position.z=z; n[3]=(n[3]||0)+1; return; } });
  function lift(e){ var p=P(e); if(!p||e.wy!=null||e.up||e.legL) return;   /* 사람 키높이는 events.js 가 맞춘다 */ var h=gh(p.x,p.z), y=e.y0!=null?e.y0:p.y; if(p.y<.03&&p.y>-.03&&h-p.y>.05&&h<.6){ e.up=h-p.y; p.y+=e.up; e.y0=y+e.up; up.push([p.x,p.z,e.up]); n[1]++; } }
  ents.forEach(lift); resProps.forEach(lift);
  ents.concat(resProps).forEach(function(e){ var p=P(e); if(!p||e.wy!=null||e.up||e.legL||p.y<.3||p.y>2.6) return; var q=up.filter(function(u){ return Math.hypot(u[0]-p.x,u[1]-p.z)<3; })[0]; if(!q) return; e.up=q[2]; p.y+=q[2]; if(e.y0!=null) e.y0+=q[2]; n[2]++; });
  return n; }
window.LIFE={settle:settle,ents:ents,props:resProps,npcUpd:npcUpd,resUpd:resUpd,bad:bad,lineOK:lineOK};
G3.register('life',{build:build,update:update});
})();
