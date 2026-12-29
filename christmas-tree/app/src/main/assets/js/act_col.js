/* act_col.js — 🧱 액티비티 공용 충돌·지형·물 헬퍼 (전역 ACTCOL)
 *  열기구·헬기·활공기 같은 '비행형'은 (x,y,z) 3D 로, 보트·제트스키는 물 위에서만, 짚라인·모노레일·케이블 같은 '고정 코스'는 빌드 시점에 코스 전체를 검사한다.
 *  · 건물·구조물 높이: 첫 사용 때 씬의 메시를 2m 격자 '높이맵'으로 한 번 굽는다(건물이 옮겨져도 런타임에 다시 읽으므로 하드코딩 없음).
 *      ACTCOL.ensure()                      높이맵 준비(이미 있으면 즉시 반환) → 준비되면 true
 *      ACTCOL.top(x,z,r)                    반경 r 안 장애물 최대 높이(지형 GH 포함)
 *      ACTCOL.blocked3(x,y,z,r,hb)          (x,y,z)에 반경 r 구가 들어가면 true. hb = 탈것 아래쪽 여유
 *      ACTCOL.slide(o,nx,ny,nz,r,hb)        (o.x,o.y,o.z)→(nx,ny,nz) 이동을 벽·지붕·지면에 맞게 보정, {x,y,z,hit,floor} 반환(통과 안 함, 미끄러짐)
 *      ACTCOL.maxTopAlong(x1,z1,x2,z2,r)    두 점을 잇는 선 아래 최대 장애물 높이
 *      ACTCOL.bldHeight(b)                  BLD_REG 항목 높이(발자국 안 최대 높이, 층수 정보 없어도 메시로 산출)
 *      ACTCOL.routeClear(path,opt)          코스 점 샘플(1m) 검사 → {n,bad,first}.  opt.mode='air'|'ground'|'water', r, hb, step
 *  · 지상·수상: ACTCOL.groundOK / waterOK / waterMove / landSpot / findLand / footDist / roadDist
 *  · 물길: ACTCOL.initWater(cb) 로 5m 격자 물 지도를 만들고 waterPath(...) 로 물길 경로를 얻는다. */
(function(){
'use strict';
if(!window.THREE||!window.G3||!window.COL) return;
var T=window.THREE, COL=window.COL, CELL=1, A=window.ACTCOL={ready:false,sites:[],water:null};
var Hh=null, FLo=null, FHi=null, OWN=null, OWNL=null, curOwn=0, X0=0, Z0=0, NX=0, NZ=0, TW=null, scanMs=0;
function gh(x,z){ return window.GH?window.GH(x,z):0; }
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function town(){ if(!TW){ try{ TW=G3.state().TOWN; }catch(e){} } return TW||{minX:-70,maxX:70,minZ:-16,maxZ:340}; }
A.town=town;
A.inTown=function(x,z,m){ var t=town(); m=m||0; return x>t.minX+m&&x<t.maxX-m&&z>t.minZ+m&&z<t.maxZ-m; };

/* ───────── 높이맵 ───────── */
function fillRect(x0,x1,z0,z1,top){
  var i0=Math.floor((x0-X0)/CELL), i1=Math.floor((x1-X0)/CELL), j0=Math.floor((z0-Z0)/CELL), j1=Math.floor((z1-Z0)/CELL);
  if(i1<0||j1<0||i0>=NX||j0>=NZ) return; if(i0<0) i0=0; if(j0<0) j0=0; if(i1>=NX) i1=NX-1; if(j1>=NZ) j1=NZ-1;
  for(var j=j0;j<=j1;j++){ var row=j*NX; for(var i=i0;i<=i1;i++){ if(Hh[row+i]<top){ Hh[row+i]=top; if(OWN) OWN[row+i]=curOwn; } } }
}
var FLOAT_MIN=45, curLo=0, curLand=false;   // 지면에서 이만큼 떠 있는 부분(공중 구조물·비행선)은 기둥으로 굽지 않고 [아래,위] 구간으로 따로 기록 → 그 밑으로는 지나갈 수 있다
function fillFloat(x0,x1,z0,z1,lo,hi){ if(!FLo){ FLo=new Float32Array(NX*NZ).fill(1e9); FHi=new Float32Array(NX*NZ); }
  var i0=Math.floor((x0-X0)/CELL), i1=Math.floor((x1-X0)/CELL), j0=Math.floor((z0-Z0)/CELL), j1=Math.floor((z1-Z0)/CELL);
  if(i1<0||j1<0||i0>=NX||j0>=NZ) return; if(i0<0) i0=0; if(j0<0) j0=0; if(i1>=NX) i1=NX-1; if(j1>=NZ) j1=NZ-1;
  for(var j=j0;j<=j1;j++){ var row=j*NX; for(var i=i0;i<=i1;i++){ if(FLo[row+i]>lo) FLo[row+i]=lo; if(FHi[row+i]<hi) FHi[row+i]=hi; } } }
function fillPt(x,z,top){ var i=Math.floor((x-X0)/CELL), j=Math.floor((z-Z0)/CELL); if(i<0||j<0||i>=NX||j>=NZ) return; var k=j*NX+i; if(Hh[k]<top){ Hh[k]=top; if(OWN) OWN[k]=curOwn; } }
function rasterTri(ax,ay,az,bx,by,bz,cx,cy,cz){
  var top=ay>by?(ay>cy?ay:cy):(by>cy?by:cy); if(top<3) return;
  if(curLo>0){ var bot=ay<by?(ay<cy?ay:cy):(by<cy?by:cy); fillFloat(Math.min(ax,bx,cx),Math.max(ax,bx,cx),Math.min(az,bz,cz),Math.max(az,bz,cz),bot,top); return; }
  var mnx=Math.min(ax,bx,cx), mxx=Math.max(ax,bx,cx), mnz=Math.min(az,bz,cz), mxz=Math.max(az,bz,cz), ex=mxx-mnx, ez=mxz-mnz;
  var bot3=ay<by?(ay<cy?ay:cy):(by<cy?by:cy);
  if((ex<=CELL*0.5&&ez<=CELL*0.5)||(ex<=CELL*1.2&&ez<=CELL*1.2&&top-bot3<0.6)){ fillRect(mnx,mxx,mnz,mxz,top); return; }   // 아주 작은 삼각형만 상자로, 나머지는 높이를 보간해 샘플(원뿔 꼭대기가 밑까지 부풀지 않게)
  var N=Math.ceil(Math.max(ex,ez)/(CELL*0.45)); if(N>200) return; if(N<2) N=2;
  for(var i=0;i<=N;i++){ var u=i/N; for(var j=0;j<=N-i;j++){ var v=j/N, w=1-u-v; fillPt(ax*w+bx*u+cx*v, az*w+bz*u+cz*v, ay*w+by*u+cy*v); } }
}
var SKIP=/^(events2|sky|cloud|bird|weather|balloon|act_|aurora|firework|star|moon|rain|snow|sunray|godray)/i;
function bake(scene){
  var t0=performance.now(), t=town(); X0=t.minX-20; Z0=t.minZ-20; NX=Math.ceil((t.maxX-t.minX+40)/CELL); NZ=Math.ceil((t.maxZ-t.minZ+40)/CELL);
  Hh=new Float32Array(NX*NZ); FLo=FHi=null; if(A.trace){ OWN=new Int32Array(NX*NZ); OWNL=[null]; } else { OWN=null; OWNL=null; } scene.updateMatrixWorld(true);
  var m4=new T.Matrix4(), v=new T.Vector3(), bbw=new T.Box3(), cnt={small:0,big:0,inst:0};
  function corners(bb,m,out){ var xs=[bb.min.x,bb.max.x], ys=[bb.min.y,bb.max.y], zs=[bb.min.z,bb.max.z], mn=out.min.set(1e9,1e9,1e9), mx=out.max.set(-1e9,-1e9,-1e9);
    for(var a=0;a<2;a++) for(var b=0;b<2;b++) for(var c=0;c<2;c++){ v.set(xs[a],ys[b],zs[c]).applyMatrix4(m); mn.min(v); mx.max(v); } return out; }
  var SMALL=1.2;   // 발자국이 이 이하(m)인 물체만 상자로 채우고, 그보다 크거나 길쭉한(대각선 벽·울타리·병합 메시) 것은 삼각형을 직접 래스터해 '빈 공간'을 막지 않는다
  function bakeGeom(g,m,oneShot){
    corners(g.boundingBox,m,bbw); if(bbw.max.y<3||bbw.min.y>80) return; var fw=bbw.max.x-bbw.min.x, fd=bbw.max.z-bbw.min.z; if(fw>=1600) return;
    var fl=!curLand&&bbw.min.y-gh((bbw.min.x+bbw.max.x)/2,(bbw.min.z+bbw.max.z)/2)>FLOAT_MIN; curLo=fl?bbw.min.y:0;
    if(fl&&fw<=SMALL&&fd<=SMALL){ fillFloat(bbw.min.x,bbw.max.x,bbw.min.z,bbw.max.z,bbw.min.y,bbw.max.y); cnt.small++; return; }
    // 둥근 나무·소품은 상자 모서리만큼 부풀지 않게 0.3m 안쪽으로(얇은 것은 그대로)
    if(fw<=SMALL&&fd<=SMALL){ var ix=fw>1.2?Math.min(0.3,(fw-0.9)/2):0, iz=fd>1.2?Math.min(0.3,(fd-0.9)/2):0; fillRect(bbw.min.x+ix,bbw.max.x-ix,bbw.min.z+iz,bbw.max.z-iz,bbw.max.y); cnt.small++; return; }
    if(!oneShot&&(fw>40||fd>40)) return;
    var P=g.attributes.position, I=g.index, n=I?I.count:P.count, me=m.elements, VX=new Float32Array(P.count*3); cnt.big++;
    for(var k=0;k<P.count;k++){ var x=P.getX(k), y=P.getY(k), z=P.getZ(k); VX[k*3]=me[0]*x+me[4]*y+me[8]*z+me[12]; VX[k*3+1]=me[1]*x+me[5]*y+me[9]*z+me[13]; VX[k*3+2]=me[2]*x+me[6]*y+me[10]*z+me[14]; }
    for(var f=0;f<n;f+=3){ var a=I?I.getX(f):f, b=I?I.getX(f+1):f+1, c=I?I.getX(f+2):f+2; rasterTri(VX[a*3],VX[a*3+1],VX[a*3+2],VX[b*3],VX[b*3+1],VX[b*3+2],VX[c*3],VX[c*3+1],VX[c*3+2]); } curLo=0; }
  function walk(o){
    if(o.visible===false&&!(o.name&&/^chunk/.test(o.name))) return; if(o.name&&SKIP.test(o.name)) return; if(o.userData&&o.userData.noCol) return;   // chunk* 는 카메라 거리로 켜고 끄는 지형·건물 조각이라 꺼져 있어도 장애물로 굽는다(굽는 순간 화면 밖 산이 빠지는 것 방지)
    if(o.isMesh&&o.geometry&&o.geometry.attributes&&o.geometry.attributes.position){
      if(OWN){ curOwn=OWNL.length; OWNL.push(o); }
      var mt=o.material; if(!(Array.isArray(mt)?false:(mt&&((mt.transparent&&mt.opacity<0.55)||mt.visible===false)))){
        var g=o.geometry; if(!g.boundingBox) g.computeBoundingBox(); curLand=false; for(var an=o;an;an=an.parent){ if(an.name&&/^(chunk|terrain)/i.test(an.name)){ curLand=true; break; } }   // 지형 메시는 GH 보다 높아도 '떠 있는 것'이 아니다(산 기둥)
        if(o.isInstancedMesh){ var im=new T.Matrix4(); for(var q=0;q<o.count;q++){ o.getMatrixAt(q,im); m4.multiplyMatrices(o.matrixWorld,im); bakeGeom(g,m4,false); } cnt.inst++; }
        else bakeGeom(g,o.matrixWorld,true);
      }
    }
    for(var i=0;i<o.children.length;i++) walk(o.children[i]);
  }
  walk(scene); scanMs=performance.now()-t0; A.scan={ms:Math.round(scanMs),small:cnt.small,big:cnt.big,inst:cnt.inst,cells:NX*NZ};
}
A.owner=function(x,z){ if(!OWN) return null; var i=Math.floor((x-X0)/CELL), j=Math.floor((z-Z0)/CELL); if(i<0||j<0||i>=NX||j>=NZ) return null; return OWNL[OWN[j*NX+i]]||null; };
A.grid=function(){ return {H:Hh,x0:X0,z0:Z0,nx:NX,nz:NZ,c:CELL}; };
A.ensure=function(){ if(A.ready) return true; try{ bake(G3.scene); A.ready=true; }catch(e){ console.warn('[ACTCOL] bake',e); Hh=Hh||new Float32Array(1); A.ready=!!Hh&&NX>0; } return A.ready; };
A.rebake=function(){ A.ready=false; Hh=null; return A.ensure(); };
function cellTop(x,z){ var i=Math.floor((x-X0)/CELL), j=Math.floor((z-Z0)/CELL); if(i<0||j<0||i>=NX||j>=NZ) return 0; return Hh[j*NX+i]; }
A.top=function(x,z,r){ if(!A.ready) A.ensure(); r=r||0; var m=gh(x,z), i0=Math.floor((x-r-X0)/CELL), i1=Math.floor((x+r-X0)/CELL), j0=Math.floor((z-r-Z0)/CELL), j1=Math.floor((z+r-Z0)/CELL), r2=(r+0.15)*(r+0.15);
  for(var j=j0;j<=j1;j++){ if(j<0||j>=NZ) continue; var cz=Z0+j*CELL, dz=cz>z?cz-z:(cz+CELL<z?z-cz-CELL:0), dz2=dz*dz; for(var i=i0;i<=i1;i++){ if(i<0||i>=NX) continue; var cx=X0+i*CELL, dx=cx>x?cx-x:(cx+CELL<x?x-cx-CELL:0); if(dx*dx+dz2>r2) continue; var h=Hh[j*NX+i]; if(h>m) m=h; } }   // 셀 사각형과 원의 실제 최단거리(과대 팽창 방지)
  if(r>0){ var g1=gh(x+r,z), g2=gh(x-r,z), g3=gh(x,z+r), g4=gh(x,z-r); if(g1>m)m=g1; if(g2>m)m=g2; if(g3>m)m=g3; if(g4>m)m=g4; }
  return m; };
/* 공중에 떠 있는 구조물(비행선·공중 다리 등)과 부딪히는지: 탈것 몸통 [y-hb, y+up] 구간이 구조물 [lo,hi] 와 겹치면 true */
A.floatHit=function(x,z,y,r,hb,up){ if(!FLo) return false; if(!A.ready) A.ensure(); var i0=Math.floor((x-r-X0)/CELL), i1=Math.floor((x+r-X0)/CELL), j0=Math.floor((z-r-Z0)/CELL), j1=Math.floor((z+r-Z0)/CELL), r2=(r+0.15)*(r+0.15), yb=y-hb, yt=y+(up==null?0.9:up);
  for(var j=j0;j<=j1;j++){ if(j<0||j>=NZ) continue; var cz=Z0+j*CELL, dz=cz>z?cz-z:(cz+CELL<z?z-cz-CELL:0); for(var i=i0;i<=i1;i++){ if(i<0||i>=NX) continue; var k=j*NX+i; if(FHi[k]<=0) continue; var cx=X0+i*CELL, dx=cx>x?cx-x:(cx+CELL<x?x-cx-CELL:0); if(dx*dx+dz*dz>r2) continue; if(FLo[k]<yt&&FHi[k]>yb) return true; } }
  return false; };
function floatSpan(x,z,r){ var i0=Math.floor((x-r-X0)/CELL), i1=Math.floor((x+r-X0)/CELL), j0=Math.floor((z-r-Z0)/CELL), j1=Math.floor((z+r-Z0)/CELL), lo=1e9, hi=0;
  for(var j=j0;j<=j1;j++){ if(j<0||j>=NZ) continue; for(var i=i0;i<=i1;i++){ if(i<0||i>=NX) continue; var k=j*NX+i; if(FHi[k]<=0) continue; if(FLo[k]<lo) lo=FLo[k]; if(FHi[k]>hi) hi=FHi[k]; } }
  return hi>0?[lo,hi]:null; }
A.blocked3=function(x,y,z,r,hb){ hb=hb==null?0.5:hb; var yb=y-hb; if(A.top(x,z,r)>yb) return true; if(FLo&&A.floatHit(x,z,y,r,hb)) return true;
  if(yb-gh(x,z)<2.0&&yb<3.6){ var q=COL.resolve(x,z,r*0.8); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.04) return true; } return false; };   // 지면 바로 위(이착륙 구간)에서만 낮은 지상 고체를 본다 — 더 높은 곳에서 보이지 않는 원·상자 충돌에 걸리지 않게
/* 이동 보정: 벽에서는 축별로 미끄러지고, 아래가 막히면 지붕·지면 위에서 멈춘다. */
A.slide=function(o,nx,ny,nz,r,hb){ hb=hb==null?0.5:hb; var x=o.x, y=o.y, z=o.z, hit=false, floor=false, hx=0, hz=0;
  var fl=A.top(x,z,r)+hb+0.02; if(ny<fl){ ny=fl; floor=true; }      // 지금 서 있는 자리 아래로는 못 내려간다(지붕·지면 위에서 멈춤)
  if(FLo&&A.floatHit(nx,nz,ny,r,hb)){ var sp=floatSpan(nx,nz,r);       // 공중 구조물: 위에서 내려오면 윗면에서, 밑에서 올라오면 밑면 아래에서 멈춘다(옆으로 파고들 때는 아래 벽 처리로)
    if(sp){ if(o.y-hb>=sp[1]-0.05){ ny=sp[1]+hb+0.02; floor=true; } else if(o.y+0.9<=sp[0]+0.05){ ny=sp[0]-0.92; hit=true; } } }
  if(!A.blocked3(nx,ny,nz,r,hb)){ x=nx; z=nz; }                      // 이동할 자리의 장애물이 탈것 바닥보다 높으면 벽 → 올라타지 않고 막힘
  else if(!A.blocked3(nx,ny,z,r,hb)){ x=nx; hit=true; hz=nz-z; }
  else if(!A.blocked3(x,ny,nz,r,hb)){ z=nz; hit=true; hx=nx-x; }
  else { hit=true; hx=nx-x; hz=nz-z; }
  return {x:x,y:ny,z:z,hit:hit,floor:floor,hx:hx,hz:hz}; };
/* 갇힘 탈출: 현재 자리에서 가장 가까운 빈 자리(같은 높이 고리 탐색 12m → 위로 30m). 이미 비어 있으면 null(= 벽에 막혔을 뿐) */
A.unstick=function(x,y,z,r,hb){ if(!A.blocked3(x,y,z,r,hb)) return null; var best=null, bd=1e9;
  for(var rad=1.5;rad<=14&&!best;rad+=1.5){ var n=Math.max(8,Math.round(rad*2.5)); for(var k=0;k<n;k++){ var a=k/n*6.2832, cx=x+Math.cos(a)*rad, cz=z+Math.sin(a)*rad; if(A.inTown(cx,cz,6)&&!A.blocked3(cx,y,cz,r,hb)){ best={x:cx,y:y,z:cz}; bd=rad; break; } } }
  for(var dy=2;dy<=30;dy+=2){ if(dy>=bd) break; if(!A.blocked3(x,y+dy,z,r,hb)){ best={x:x,y:y+dy,z:z}; break; } }
  if(!best){ for(var dy2=32;dy2<=90;dy2+=4){ if(!A.blocked3(x,y+dy2,z,r,hb)){ best={x:x,y:y+dy2,z:z}; break; } } }
  return best; };
A.maxTopAlong=function(x1,z1,x2,z2,r){ var L=Math.hypot(x2-x1,z2-z1), n=Math.max(1,Math.ceil(L/2)), m=0; for(var i=0;i<=n;i++){ var u=i/n, h=A.top(x1+(x2-x1)*u,z1+(z2-z1)*u,r||1); if(h>m) m=h; } return m; };
A.bldHeight=function(b){ if(b._ah!=null) return b._ah; if(!A.ready) A.ensure(); var m=0, hw=b.hw||2, hd=b.hd||2; for(var x=b.x-hw;x<=b.x+hw+0.01;x+=CELL*0.8) for(var z=b.z-hd;z<=b.z+hd+0.01;z+=CELL*0.8){ var h=cellTop(x,z); if(h>m) m=h; }
  if(m<3) m=Math.max(3,(b.fl||b.floors||1)*3.2); b._ah=m; return m; };

/* ───────── 건물·도로 거리 ───────── */
A.footDist=function(x,z){ var L=window.BLD_REG||[], best=1e9; for(var i=0;i<L.length;i++){ var b=L[i]; if(b.x==null) continue; var dx=Math.abs(x-b.x)-(b.hw||1), dz=Math.abs(z-b.z)-(b.hd||1); if(dx>best||dz>best) continue; var d=Math.hypot(Math.max(dx,0),Math.max(dz,0)); if(d<best) best=d; } return best; };
A.nearBld=function(x,z){ var L=window.BLD_REG||[], best=null, bd=1e9; for(var i=0;i<L.length;i++){ var b=L[i]; if(b.x==null||!b.name) continue; var d=Math.hypot(x-b.x,z-b.z); if(d<bd){ bd=d; best=b; } } return best?{b:best,d:bd}:null; };
var RG=null, RCELL=16;
function roadGrid(){ RG={}; var R=window.ROADS2||[]; for(var ri=0;ri<R.length;ri++){ var r=R[ri], P=r.pts||[], hw=(r.w||6)/2; for(var i=0;i+1<P.length;i++){ var a=P[i], b=P[i+1], mnx=Math.min(a[0],b[0])-hw, mxx=Math.max(a[0],b[0])+hw, mnz=Math.min(a[1],b[1])-hw, mxz=Math.max(a[1],b[1])+hw;
      for(var cx=Math.floor(mnx/RCELL);cx<=Math.floor(mxx/RCELL);cx++) for(var cz=Math.floor(mnz/RCELL);cz<=Math.floor(mxz/RCELL);cz++){ var k=cx+','+cz; (RG[k]||(RG[k]=[])).push([a[0],a[1],b[0],b[1],hw]); } } } }
A.roadDist=function(x,z){ if(!RG) roadGrid(); var best=1e9, cx=Math.floor(x/RCELL), cz=Math.floor(z/RCELL);
  for(var i=-1;i<=1;i++) for(var j=-1;j<=1;j++){ var l=RG[(cx+i)+','+(cz+j)]; if(!l) continue; for(var q=0;q<l.length;q++){ var s=l[q], bx=s[2]-s[0], bz=s[3]-s[1], L2=bx*bx+bz*bz||1e-9, t=clamp(((x-s[0])*bx+(z-s[1])*bz)/L2,0,1), d=Math.hypot(x-(s[0]+bx*t),z-(s[1]+bz*t))-s[4]; if(d<best) best=d; } }
  return best; };
var VG=null, VA=null, VN=0, VB=[], VC=16;   // 예약 원 격자 색인(뒤에 추가된 것만 덧붙인다). 넓은 원은 VB
function reserved(x,z,r){ var R=window.WORLD_RESERVE||[], i, q; if(VA!==R||R.length<VN){ VG={}; VB=[]; VA=R; VN=0; }
  for(;VN<R.length;VN++){ q=R[VN]; if(!(q[2]<=24)){ VB.push(q); continue; } var gk=Math.floor(q[0]/VC)+','+Math.floor(q[1]/VC); (VG[gk]||(VG[gk]=[])).push(q); }
  for(i=0;i<VB.length;i++){ q=VB[i]; if(Math.hypot(x-q[0],z-q[1])<r+q[2]) return true; }
  var e=r+24; for(var a=Math.floor((x-e)/VC);a<=Math.floor((x+e)/VC);a++) for(var b=Math.floor((z-e)/VC);b<=Math.floor((z+e)/VC);b++){ var l=VG[a+','+b]; if(l) for(i=0;i<l.length;i++){ q=l[i]; if(Math.hypot(x-q[0],z-q[1])<r+q[2]) return true; } }
  for(var k=0;k<A.sites.length;k++){ var s=A.sites[k]; if(Math.hypot(x-s[0],z-s[1])<r+s[2]) return true; } return false; }
A.addSite=function(x,z,r){ A.sites.push([x,z,r]); try{ if(window.T2&&T2.reserve) T2.reserve(x,z,r); }catch(e){} };

/* ───────── 땅·물 판정 ───────── */
function solidAt(x,z,r){ var q=COL.resolve(x,z,r); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.03; }
A.solidAt=solidAt;
A.groundOK=function(x,z,r){ r=r||0.5; if(!A.inTown(x,z,2)) return false; if(COL.inWater(x,z)||solidAt(x,z,r)) return false; if(r>0.6){ for(var k=0;k<6;k++){ var a=k*1.047, px=x+Math.cos(a)*r, pz=z+Math.sin(a)*r; if(COL.inWater(px,pz)) return false; } } return true; };
A.waterOK=function(x,z,r){ if(!A.inTown(x,z,2)) return false; r=r||1; if(!COL.inWater(x,z)) return false; var s=r*0.8; if(!COL.inWater(x+s,z)||!COL.inWater(x-s,z)||!COL.inWater(x,z+s)||!COL.inWater(x,z-s)) return false; if(COL.onBridge&&COL.onBridge(x,z)) return false; return !solidAt(x,z,r); };
/* 물 위 이동(벽·육지·교각에서 미끄러짐). 반환 {x,z,hit} */
A.waterMove=function(ox,oz,nx,nz,r){ if(A.waterOK(nx,nz,r)) return {x:nx,z:nz,hit:false}; if(A.waterOK(nx,oz,r)) return {x:nx,z:oz,hit:true}; if(A.waterOK(ox,nz,r)) return {x:ox,z:nz,hit:true}; return {x:ox,z:oz,hit:true}; };
A.groundMove=function(ox,oz,nx,nz,r){ if(A.groundOK(nx,nz,r)) return {x:nx,z:nz,hit:false}; if(A.groundOK(nx,oz,r)) return {x:nx,z:oz,hit:true}; if(A.groundOK(ox,nz,r)) return {x:ox,z:nz,hit:true}; return {x:ox,z:oz,hit:true}; };
/* 가장 가까운 안전한 땅(하차 지점) */
A.landSpot=function(x,z,r,maxR){ r=r||0.7; maxR=maxR||60; if(A.groundOK(x,z,r)) return [x,z];
  for(var rad=1.2;rad<=maxR;rad+=1.2){ var n=Math.max(8,Math.round(rad*3)); for(var k=0;k<n;k++){ var a=k/n*6.2832+rad, cx=x+Math.cos(a)*rad, cz=z+Math.sin(a)*rad; if(A.groundOK(cx,cz,r)) return [cx,cz]; } }
  return [x,z]; };
/* 쓸 만한 빈 터 찾기: 물 아님·고체 아님·건물 발자국에서 멀리(25→16→9)·도로에서 떨어짐·완만한 경사·다른 시설 예약지 밖 */
A.findLand=function(hx,hz,o){ o=o||{}; var R=o.R||3.5, mins=o.minB||[25,16,9], mr=o.minRoad==null?3.5:o.minRoad, maxR=o.maxR||200, st=o.step||3.5, sl=o.slope==null?0.55:o.slope, pass=o.pass;
  for(var mi=0;mi<mins.length;mi++){ var mb=mins[mi];
    for(var rad=0;rad<=maxR;rad+=st){ var n=rad===0?1:Math.max(8,Math.round(rad*6.2832/st));
      for(var k=0;k<n;k++){ var a=k/n*6.2832+rad*0.37, cx=hx+Math.cos(a)*rad, cz=hz+Math.sin(a)*rad;
        if(!A.inTown(cx,cz,10)) continue; if(!A.groundOK(cx,cz,R)) continue; if(reserved(cx,cz,R)) continue;
        if(A.footDist(cx,cz)<mb+R*0.5) continue; if(mr>0&&A.roadDist(cx,cz)<mr+R) continue;
        var g0=gh(cx,cz); if(Math.abs(gh(cx+R,cz)-g0)>sl*R||Math.abs(gh(cx-R,cz)-g0)>sl*R||Math.abs(gh(cx,cz+R)-g0)>sl*R||Math.abs(gh(cx,cz-R)-g0)>sl*R) continue;
        if(pass&&!pass(cx,cz)) continue; return {x:cx,z:cz,gh:g0,minB:mb}; } } }
  return null; };

/* ───────── 코스 검사 ───────── */
A.routeClear=function(path,o){ o=o||{}; var mode=o.mode||'ground', r=o.r||0.6, hb=o.hb==null?0.5:o.hb, step=o.step||1, xz=!!o.xz, n=0, bad=0, first=null;
  for(var s=0;s+1<path.length;s++){ var a=path[s], b=path[s+1], ax=a[0], az=xz?a[1]:a[2], ay=xz?(o.y||0):a[1], bx=b[0], bz=xz?b[1]:b[2], by=xz?(o.y||0):b[1];
    var len=Math.hypot(bx-ax,bz-az), m=Math.max(1,Math.ceil(len/step));
    for(var i=(s===0?0:1);i<=m;i++){ var u=i/m, x=ax+(bx-ax)*u, z=az+(bz-az)*u, y=ay+(by-ay)*u; n++; var ok=true;
      if(mode==='air') ok=!A.blocked3(x,y,z,r,hb);
      else if(mode==='ground') ok=A.groundOK(x,z,r);
      else if(mode==='water') ok=A.waterOK(x,z,r);
      else if(mode==='clearance') ok=A.top(x,z,r)<y-hb;   // 위로 지나가는 선(케이블·레일): 아래 장애물이 선보다 낮아야 함
      if(!ok){ bad++; if(!first) first=[x,y,z]; } } }
  return {n:n,bad:bad,first:first}; };

/* ───────── 물 지도(5m 격자) ───────── */
var WC=5;
function roadOver(x,z){ var h=false; [window.ROADS2,window.ROADS].forEach(function(RR){ (RR||[]).forEach(function(r){ if(h) return; var hw=(r.w||6)/2+1.5, P=r.pts||[]; for(var i=0;i+1<P.length;i++){ var a=P[i], dx=P[i+1][0]-a[0], dz=P[i+1][1]-a[1]; if(x<Math.min(a[0],a[0]+dx)-hw||x>Math.max(a[0],a[0]+dx)+hw||z<Math.min(a[1],a[1]+dz)-hw||z>Math.max(a[1],a[1]+dz)+hw) continue; var u=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))); if(Math.hypot(x-a[0]-dx*u,z-a[1]-dz*u)<hw){ h=true; return; } } }); }); return h; }   // 도로가 덮은 물길은 배가 다닐 수 없다
A.initWater=function(done,ms){ var t=town(), x0=t.minX, z0=t.minZ, W=Math.ceil((t.maxX-x0)/WC), H=Math.ceil((t.maxZ-z0)/WC), mask=new Uint8Array(W*H), j=0, t00=performance.now();
  function chunk(){ var tEnd=performance.now()+(ms||10); while(j<H&&performance.now()<tEnd){ for(var i=0;i<W;i++){ var x=x0+i*WC+WC/2, z=z0+j*WC+WC/2; if(COL.inWater(x,z)&&!(COL.onBridge&&COL.onBridge(x,z))){ mask[j*W+i]=solidAt(x,z,2)||roadOver(x,z)?0:1; } } j++; }
    if(j<H){ setTimeout(chunk,ms?16:0); return; } finish(); }
  function finish(){ var lab=new Int32Array(W*H), comps=[], id=0;
    for(var s=0;s<W*H;s++){ if(!mask[s]||lab[s]) continue; id++; var st=[s], n=0, mnx=1e9,mxx=-1e9,mnz=1e9,mxz=-1e9; lab[s]=id; while(st.length){ var c=st.pop(); n++; var ci=c%W, cj=(c/W)|0, cx=x0+ci*WC, cz=z0+cj*WC; if(cx<mnx)mnx=cx; if(cx>mxx)mxx=cx; if(cz<mnz)mnz=cz; if(cz>mxz)mxz=cz;
        var nb=[c+1,c-1,c+W,c-W]; for(var q=0;q<4;q++){ var k=nb[q]; if(k<0||k>=W*H) continue; if(q===0&&ci+1>=W) continue; if(q===1&&ci-1<0) continue; if(mask[k]&&!lab[k]){ lab[k]=id; st.push(k); } } }
      comps.push({id:id,n:n,area:n*WC*WC,bb:[mnx,mxx,mnz,mxz]}); }
    // 육지까지 거리(체스판 근사 2패스)
    var clr=new Float32Array(W*H), BIG=999; for(var k=0;k<W*H;k++) clr[k]=mask[k]?BIG:0;
    for(var jj=0;jj<H;jj++) for(var ii=0;ii<W;ii++){ var kk=jj*W+ii; if(!mask[kk]) continue; var v=clr[kk];
      if(ii===0||jj===0||ii===W-1||jj===H-1) v=Math.min(v,1); if(ii>0) v=Math.min(v,clr[kk-1]+1); if(jj>0) v=Math.min(v,clr[kk-W]+1); if(ii>0&&jj>0) v=Math.min(v,clr[kk-W-1]+1.414); if(ii<W-1&&jj>0) v=Math.min(v,clr[kk-W+1]+1.414); clr[kk]=v; }
    for(var jj2=H-1;jj2>=0;jj2--) for(var ii2=W-1;ii2>=0;ii2--){ var k2=jj2*W+ii2; if(!mask[k2]) continue; var v2=clr[k2];
      if(ii2<W-1) v2=Math.min(v2,clr[k2+1]+1); if(jj2<H-1) v2=Math.min(v2,clr[k2+W]+1); if(ii2<W-1&&jj2<H-1) v2=Math.min(v2,clr[k2+W+1]+1.414); if(ii2>0&&jj2<H-1) v2=Math.min(v2,clr[k2+W-1]+1.414); clr[k2]=v2; }
    for(var k3=0;k3<W*H;k3++) if(mask[k3]) clr[k3]=(clr[k3]-0.5)*WC;
    comps.sort(function(a,b){ return b.n-a.n; });
    A.water={W:W,H:H,x0:x0,z0:z0,C:WC,mask:mask,lab:lab,clr:clr,comps:comps,ms:Math.round(performance.now()-t00)}; if(done) done(A.water); }
  chunk(); };
A.wcell=function(x,z){ var w=A.water; if(!w) return -1; var i=Math.floor((x-w.x0)/w.C), j=Math.floor((z-w.z0)/w.C); if(i<0||j<0||i>=w.W||j>=w.H) return -1; return j*w.W+i; };
A.wpos=function(k){ var w=A.water; return [w.x0+(k%w.W)*w.C+w.C/2, w.z0+Math.floor(k/w.W)*w.C+w.C/2]; };
/* 시작 칸에서 clr>=minClr 인 물을 넓이 우선 탐색해 가장 먼 칸까지의 경로(좌표 배열, 부드럽게) */
A.waterPath=function(sx,sz,minClr,maxLen){ var w=A.water; if(!w) return null; var k0=A.wcell(sx,sz); if(k0<0||!w.mask[k0]||w.clr[k0]<minClr) return null;
  var prev=new Map(), dist=new Map(), q=[k0], qi=0, far=k0; dist.set(k0,0); prev.set(k0,-1);
  while(qi<q.length){ var c=q[qi++], d=dist.get(c); if(d>dist.get(far)) far=c; if(d>=maxLen/w.C) continue; var ci=c%w.W, nb=[ci<w.W-1?c+1:-1, ci>0?c-1:-1, c+w.W, c-w.W, (ci<w.W-1)?c+w.W+1:-1, (ci>0)?c+w.W-1:-1, (ci<w.W-1)?c-w.W+1:-1, (ci>0)?c-w.W-1:-1];
    for(var qn=0;qn<8;qn++){ var k=nb[qn]; if(k<0||k>=w.W*w.H||dist.has(k)||!w.mask[k]||w.clr[k]<minClr) continue; dist.set(k,d+(qn<4?1:1.414)); prev.set(k,c); q.push(k); } }
  var cells=[], c2=far; while(c2>=0){ cells.push(c2); c2=prev.get(c2); } cells.reverse();
  var pts=cells.map(function(k){ return A.wpos(k); });
  for(var it=0;it<3;it++){ for(var i=1;i<pts.length-1;i++){ var nx=(pts[i-1][0]+pts[i][0]*2+pts[i+1][0])/4, nz=(pts[i-1][1]+pts[i][1]*2+pts[i+1][1])/4; if(A.waterOK(nx,nz,Math.min(minClr*0.8,3))) pts[i]=[nx,nz]; } }
  return pts; };
A.pathLen=function(p){ var L=0; for(var i=0;i+1<p.length;i++) L+=Math.hypot(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1]); return L; };
A.atS=function(p,s){ if(s<=0) return {x:p[0][0],z:p[0][1],h:Math.atan2(p[1][0]-p[0][0],p[1][1]-p[0][1])}; for(var i=0;i+1<p.length;i++){ var L=Math.hypot(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1]); if(s<=L||i+2>=p.length){ var u=L>0?Math.min(1,s/L):0; return {x:p[i][0]+(p[i+1][0]-p[i][0])*u, z:p[i][1]+(p[i+1][1]-p[i][1])*u, h:Math.atan2(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1])}; } s-=L; } var e=p[p.length-1]; return {x:e[0],z:e[1],h:0}; };
})();
