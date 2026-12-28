/* layout.js — 📐 건물 배치 규칙 + 동쪽 신시가지(Annex) 월드 확장.
 *  규칙: 모든 건물은 중심에서 반경 R(=25) 안에 다른 건물의 발자국(사각형 hw×hd)이 조금이라도 들어와 있으면 안 된다.
 *        (A 중심→B 발자국 ≥ R, B 중심→A 발자국 ≥ R 둘 다)
 *  · LAYOUT.near(x,z,hw,hd,id)    새 건물을 (x,z)에 세우면 규칙을 어기는가
 *  · LAYOUT.annexSpot(hw,hd,tag)  기존 땅에 자리가 없을 때 쓰는 신시가지 필지(30m 격자, 대로 옆) — 건물은 BLD_REG 에 등록되기 전에도 예약됨
 *  · LAYOUT.roadLines()           citynet 이 신시가지 대로(남북·동서)를 LINES 에 넣을 때 쓰는 목록
 *  · LAYOUT.planSpur(door)        건물 입구에서 가장 가까운 도로까지의 작은 길(A*) — 위치 선정 때와 마지막 점검 때 함께 사용
 *  fashion/luxury/fillmap 보다 먼저(= bigmap 바로 뒤) 불러온다. */
(function(){
'use strict';
if(!window.COL) return;
/* 도로 띠를 매끈하게: 점열 P 의 [from,to] 구간을 곡선(에르미트)으로 잘게 나눠 [x,z,nx,nz] 목록으로 돌려준다.
 * 원래 점은 그대로 지나므로 차 경로·예약·충돌과 어긋나지 않고, 곧은 구간은 나누지 않는다. */
window.ROADCURVE=function(P,from,to,step){ var n=P.length, out=[], i, k; if(from==null) from=0; if(to==null) to=n-1; step=step||.9;
  function tan(i){ var a=P[Math.max(0,i-1)], b=P[Math.min(n-1,i+1)], dx=b[0]-a[0], dz=b[1]-a[1], l=Math.hypot(dx,dz)||1; return [dx/l,dz/l]; }
  var t0=tan(from); for(i=from;i<=to;i++){ out.push([P[i][0],P[i][1],-t0[1],t0[0]]); if(i===to) break; var t1=tan(i+1), a=P[i], b=P[i+1], L=Math.hypot(b[0]-a[0],b[1]-a[1]), ca=(t0[0]*(b[0]-a[0])+t0[1]*(b[1]-a[1]))/(L||1), cb=(t1[0]*(b[0]-a[0])+t1[1]*(b[1]-a[1]))/(L||1);
    if(L>step*1.2&&Math.min(ca,cb)<.9992&&Math.min(ca,cb)>.3){ var m=Math.min(6,Math.ceil(L/step)); for(k=1;k<m;k++){ var t=k/m, q=t*t, c=q*t, h1=c-2*q+t, h2=3*q-2*c, h3=c-q, dx=(6*t-6*q)*(b[0]-a[0])+((3*q-4*t+1)*t0[0]+(3*q-2*t)*t1[0])*L, dz=(6*t-6*q)*(b[1]-a[1])+((3*q-4*t+1)*t0[1]+(3*q-2*t)*t1[1])*L, l=Math.hypot(dx,dz)||1;
      out.push([a[0]+(b[0]-a[0])*h2+(t0[0]*h1+t1[0]*h3)*L, a[1]+(b[1]-a[1])*h2+(t0[1]*h1+t1[1]*h3)*L, -dz/l, dx/l]); } } t0=t1; }
  return out; };
/* 입체 연석: 차도 쪽 수직면 + 윗면. cv=ROADCURVE 결과, off=차도 가장자리까지의 거리(부호=쪽) */
window.CURBSTRIP=function(pos,idx,cv,off,gy){ var b=pos.length/3, s=off<0?-1:1, i; for(i=0;i<cv.length;i++){ var c=cv[i], x=c[0]+c[2]*off, z=c[1]+c[3]*off, x2=c[0]+c[2]*(off+s*.17), z2=c[1]+c[3]*(off+s*.17), y=gy(x,z); pos.push(x,y+.10,z, x,y+.232,z, x,y+.232,z, x2,y+.232,z2); }
  for(i=0;i+1<cv.length;i++){ var q=b+i*4; idx.push(q,q+1,q+4, q+1,q+5,q+4, q+2,q+3,q+6, q+3,q+7,q+6); } };
var COL=window.COL, T2=window.T2, R=25;
var L=window.LAYOUT={R:R, pend:[], spurs:[], lotsUsed:0};
// 산 입구(동굴)는 위치가 고정이라 이동하지 않는다. 다른 건물이 이들에게서 25 이상 떨어지도록 미리 등록해 둔다.
[[-34,200.6],[-30,247.4],[-32.54,297.22],[-9.86,313.58],[-60,138.8],[-120,365.6],[-210,346],[-100,507.2],[-232,494],[-150,574.4],[-112,649.6],[-250,637.6],[-120,867.2],[-262,857.6],[-132,1009.2],[-262,1015.6],[190,367.6],[130,510.8],[222,504],[132,651.2],[242,657.6],[132,999.2],[252,1016],[140,865.6],[252,855.6]].forEach(function(c,i){ if(!c) return; L.pend.push({id:'cave_fix'+i,x:c[0],z:c[1],hw:2.4,hd:2}); });

// 우리집(home.js)은 마을 중심 근처 고정 좌표(0,40 은 terrain.js 의 개울·호수 위라 가장 가까운 물 없는 자리 (-16,35) 로 확정): 다른 건물이 배치되기 전에 발자국(hw 6.2×hd 4.5)과 25 반경을 먼저 예약한다. 실행마다 바뀌지 않는 상수.
window.HOME_POS=window.HOME_POS||{x:-16,z:35};
L.pend.push({id:'home',x:window.HOME_POS.x,z:window.HOME_POS.z,hw:6.2,hd:4.5,tag:'home'});
(window.WORLD_RESERVE=window.WORLD_RESERVE||[]).push([window.HOME_POS.x,window.HOME_POS.z-1,13,'home']);   // 숲·꽃·연못·장식이 우리집 자리를 피한다

/* ───────── 규칙 검사 ───────── */
function dRect(px,pz,b){ var dx=Math.max(0,Math.abs(px-b.x)-(b.hw||0)), dz=Math.max(0,Math.abs(pz-b.z)-(b.hd||0)); return Math.hypot(dx,dz); }
var HC=64, H={}, Hn=-1;
function hashAll(){ var B=window.BLD_REG||[]; if(B.length===Hn) return; Hn=B.length; H={}; for(var i=0;i<B.length;i++){ var b=B[i]; if(!b||!isFinite(b.x)||!isFinite(b.z)) continue; var k=Math.floor(b.x/HC)+','+Math.floor(b.z/HC); (H[k]||(H[k]=[])).push(b); } }
L.rectDist=dRect;
/* (x,z) 에 hw×hd 건물을 세우면 규칙 위반인가? 위반하는 건물(or 예약)을 돌려주고 없으면 null */
L.violator=function(x,z,hw,hd,id){
  hashAll(); var me={x:x,z:z,hw:hw,hd:hd}, cx=Math.floor(x/HC), cz=Math.floor(z/HC), i, j, k, l, b, span=Math.ceil((R+40)/HC);
  for(i=-span;i<=span;i++) for(j=-span;j<=span;j++){ l=H[(cx+i)+','+(cz+j)]; if(!l) continue; for(k=0;k<l.length;k++){ b=l[k]; if(id&&b.id===id) continue; if(dRect(x,z,b)<R||dRect(b.x,b.z,me)<R) return b; } }
  for(k=0;k<L.pend.length;k++){ b=L.pend[k]; if(id&&b.id===id) continue; if(dRect(x,z,b)<R||dRect(b.x,b.z,me)<R) return b; }
  return null; };
/* 하천(citynet RIVER)이 지나갈 띠는 citynet 이 하천을 깔기 전에는 건물을 세우지 않는다(하천 DP 가 막히지 않게) */
L.RIVER_ZONE=[92,172,118,408];
(function(){ var RS=(window.WORLD_RESERVE=window.WORLD_RESERVE||[]); for(var z=130;z<=400;z+=30) RS.push([132,z,44,'rz']); })();   // 하천 띠: 숲·장식·건물은 피하고(citynet 의 하천·도로 계획만 무시)
L.near=function(x,z,hw,hd,id){ var Z=L.RIVER_ZONE; if(!window.RIVER&&!window.__river&&x+hw>Z[0]&&x-hw<Z[1]&&z+hd>Z[2]&&z-hd<Z[3]) return true; return !!L.violator(x,z,hw,hd,id); };

/* ───────── 신시가지(Annex): 동쪽 확장 땅 ─────────
 *  남북 대로 x = ROAD0+60k, 동서 대로 z = 45+120m. 필지는 30m 격자(대로에서 15m)이므로 어느 필지끼리도 중심-발자국 거리가 25 이상. */
var ROAD0=360, NROAD=14, ZR0=45, ZRP=120, ZMAX=1043;
var BANDS=[[457,472],[602,623],[739,763],[797,839],[897,921],[957,975]];   // 남쪽/북쪽 땅을 가르는 물길(전 x 구간) — 필지·도로 금지
function inBand(z,m){ for(var i=0;i<BANDS.length;i++) if(z>BANDS[i][0]-m&&z<BANDS[i][1]+m) return true; return false; }
var A=L.annex={ x0:312, roadX:[], roadZ:[], bands:BANDS, lots:[], xMax:0 };
(function(){ var k, m; for(k=0;k<NROAD;k++) A.roadX.push(ROAD0+60*k);
  for(m=0;ZR0+ZRP*m<ZMAX;m++){ var z=ZR0+ZRP*m; if(!inBand(z,10)) A.roadZ.push(z); }
  A.xMax=A.roadX[NROAD-1]+45;
  for(var j=0;j<NROAD*2;j++){ var x=ROAD0-15+30*j; for(var i=0;30+30*i<ZMAX-8;i++){ var z2=30+30*i; if(inBand(z2,9)) continue; A.lots.push({x:x,z:z2,j:j,i:i,used:false}); } }
  A.lots.sort(function(a,b){ return (a.i-b.i)||(a.j-b.j); });
})();
L.inBand=inBand;
L.roadOfX=function(x){ var best=A.roadX[0]; A.roadX.forEach(function(r){ if(Math.abs(r-x)<Math.abs(best-x)) best=r; }); return best; };
L.annexSpot=function(hw,hd,tag,id){
  for(var i=0;i<A.lots.length;i++){ var s=A.lots[i]; if(s.used) continue;
    if(L.near(s.x,s.z,hw,hd,id)) continue;
    s.used=true; L.lotsUsed++; L.pend.push({id:id||('pend_'+L.pend.length),x:s.x,z:s.z,hw:hw,hd:hd,tag:tag}); return [s.x,s.z]; }
  L.annexFull=(L.annexFull||0)+1; return null; };
/* 좌표표(list: {id,x,z,hw,hd})를 통째로 신시가지의 한 구역(연속한 필지)으로 옮긴다. opt.keep=[id..] 는 제자리, opt.tag 는 구역 이름 */
L.remap=function(list,opt){ opt=opt||{}; var keep=opt.keep||[], moved=0, fail=[];
  list.forEach(function(b){ if(keep.indexOf(b.id)>=0){ L.pend.push({id:b.id,x:b[opt.kx||'x'],z:b[opt.kz||'z'],hw:b.hw||opt.hw||1.5,hd:b.hd||opt.hd||1.5}); return; }
    var X=opt.kx||'x', Z=opt.kz||'z', hw=b.hw||opt.hw||1.5, hd=b.hd||opt.hd||1.5;
    var p=L.annexSpot(hw,hd,opt.tag||'blk',b.id); if(p){ b.ox=b[X]; b.oz=b[Z]; b[X]=p[0]; b[Z]=p[1]; moved++; } else fail.push(b.id); });
  (L.remapLog=L.remapLog||[]).push({tag:opt.tag,n:list.length,moved:moved,fail:fail}); return moved; };
L.roadLines=function(){ var out=[];
  A.roadX.forEach(function(x){ var pts=[], z; for(z=11;z<=1044;z+=20) pts.push([x,z]); out.push({kind:'L4',art:true,pts:pts}); });
  A.roadZ.forEach(function(z){ var pts=[], x; for(x=262;x<A.roadX[NROAD-1];x+=20) pts.push([x,z]); pts.push([A.roadX[NROAD-1],z]); out.push({kind:(z%240===45)?'L4':'L2',art:true,pts:pts}); });
  return out; };

/* ───────── 입구 → 도로 작은 길(A*) ───────── */
var RH=null, RHn=-1, RHa=0, RHs=0, RHr=null, RC=10;
function roadHash(){ var R2=window.ROADS2||[], n=R2.length+L.spurs.length; if(RH&&RHn===n) return RH; var ns=L.spurs.length, full=!RH||R2!==RHr||R2.length<RHa||ns<RHs; if(full){ RH={}; RHa=0; RHs=0; RHr=R2; } var a0=RHa, s0=RHs; RHa=R2.length; RHs=ns; RHn=n;   // 늘어난 길만 덧붙인다(예전에는 길 하나마다 전체를 다시 만들었다)
  function add(pts,w){ for(var i=0;i<pts.length;i++){ var a=pts[i], b=pts[Math.min(pts.length-1,i+1)], d=Math.hypot(b[0]-a[0],b[1]-a[1]), m=Math.max(1,Math.ceil(d/2)); for(var s=0;s<m;s++){ var f=s/m, x=a[0]+(b[0]-a[0])*f, z=a[1]+(b[1]-a[1])*f, k=Math.floor(x/RC)+','+Math.floor(z/RC); (RH[k]||(RH[k]=[])).push([x,z,w]); } } }
  (a0?R2.slice(a0):R2).forEach(function(r){ if(r.pts&&r.pts.length&&!r.spur) add(r.pts,r.w/2); }); (s0?L.spurs.slice(s0):L.spurs).forEach(function(s){ var P=s.pts, k=0, acc=0; while(k<P.length-1&&acc<6){ acc+=Math.hypot(P[k+1][0]-P[k][0],P[k+1][1]-P[k][1]); k++; } if(P.length-k>=2) add(P.slice(k),s.w/2); }); return RH; }
function nearRoad(x,z,m,hh,ex){ var h=hh||roadHash(), cx=Math.floor(x/RC), cz=Math.floor(z/RC), best=null, bd=1e9, r=Math.ceil((m+6)/RC); for(var i=-r;i<=r;i++) for(var j=-r;j<=r;j++){ var l=h[(cx+i)+','+(cz+j)]; if(!l) continue; for(var k=0;k<l.length;k++){ var q=l[k]; if(ex!==undefined&&q[3]===ex) continue; var d=Math.hypot(x-q[0],z-q[1])-q[2]; if(d<bd){ bd=d; best=q; } } } return best?{d:bd,q:best}:null; }
L.nearRoad=nearRoad;
/* 문이 가장 가까운 도로를 향하도록 90° 단위 방향 f=[fx,fz](기본 [0,-1]=-z 정면). setFacing 은 siteInfo 에 기록해 bld_kit 이 건물을 돌린다 */
L.facing=function(x,z){ var n=nearRoad(x,z,60); if(!n) return [0,-1]; var dx=n.q[0]-x, dz=n.q[1]-z; return Math.abs(dx)>Math.abs(dz)?[dx>0?1:-1,0]:[0,dz>0?1:-1]; };
L.setFacing=function(id,f){ L.siteInfo=L.siteInfo||{}; if(f[0]===0&&f[1]===-1){ delete L.siteInfo[id]; return; } L.siteInfo[id]={face:4,dp:0,f:f,rot:true,sw:!!f[0],yaw:Math.atan2(-f[0],-f[1])}; };
function Heap(){ this.a=[]; } Heap.prototype.push=function(v){ var a=this.a,i=a.length; a.push(v); while(i>0){ var p=(i-1)>>1; if(a[p][0]<=a[i][0]) break; var t=a[p]; a[p]=a[i]; a[i]=t; i=p; } }; Heap.prototype.pop=function(){ var a=this.a, top=a[0], last=a.pop(); if(a.length){ a[0]=last; var i=0,n=a.length; for(;;){ var l=i*2+1,r=l+1,m=i; if(l<n&&a[l][0]<a[m][0]) m=l; if(r<n&&a[r][0]<a[m][0]) m=r; if(m===i) break; var t=a[m]; a[m]=a[i]; a[i]=t; i=m; } } return top; }; Heap.prototype.size=function(){ return this.a.length; };
var CELL=2, SW_HALF=2.4;
function gh(x,z){ return window.GH?window.GH(x,z):0; }
/* door:{x,z,fx,fz}: 입구 앞 지점과 바깥 방향. 반환 [[x,z]...] (입구→도로 중심선) 또는 null. 이미 도로 옆이면 [[x,z]] */
L.planSpur=function(door,opt){ opt=opt||{}; var maxR=opt.maxR||80, sx=door.x, sz=door.z, fx=door.fx||0, fz=door.fz==null?-1:door.fz;
  var HH=opt.hash||null, st=nearRoad(sx,sz,0,HH,opt.exId); if(st&&st.d<SW_HALF+1.0&&!opt.noAdj) return [[sx,sz]];
  function key(ix,iz){ return ix+','+iz; }
  var s0x=sx+fx*2.2, s0z=sz+fz*2.2;
  var cache={}; function ok(ix,iz){ var k=key(ix,iz), v=cache[k]; if(v!==undefined) return v; var x=ix*CELL, z=iz*CELL; v=true;
    if(opt.bounds&&(x<opt.bounds[0]||x>opt.bounds[1]||z<opt.bounds[2]||z>opt.bounds[3])) v=false; else if(opt.rect&&Math.abs(x-opt.rect.x)<opt.rect.hw&&Math.abs(z-opt.rect.z)<opt.rect.hd) v=false; else if(Math.hypot(x-s0x,z-s0z)>2.6){ if(COL.inWater(x,z)||COL.inWater(x+2,z)||COL.inWater(x-2,z)||COL.inWater(x,z+2)||COL.inWater(x,z-2)) v=false; else { var q=COL.resolve(x,z,opt.clr||1.5); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.05) v=false; else if(Math.abs(gh(x+CELL,z)-gh(x,z))>0.7||Math.abs(gh(x,z+CELL)-gh(x,z))>0.7) v=false; } }
    cache[k]=v; return v; }
  var open=new Heap(), came={}, g={}, closed={}, N=0, six=Math.round(s0x/CELL), siz=Math.round(s0z/CELL), sk=key(six,siz); g[sk]=0; came[sk]=null; open.push([0,six,siz]);
  while(open.size()&&N<9000){ var cur=open.pop(), ck=key(cur[1],cur[2]); if(closed[ck]) continue; closed[ck]=1; N++;
    var cx=cur[1]*CELL, cz=cur[2]*CELL, nr=nearRoad(cx,cz,6,HH,opt.exId);
    if(nr&&nr.d<SW_HALF+0.4){ var path=[], k=ck; while(k){ var ps=k.split(','); path.push([+ps[0]*CELL,+ps[1]*CELL]); k=came[k]; } path.reverse(); path.push([nr.q[0],nr.q[1]]); return [[sx,sz]].concat(path); }
    if(g[ck]>maxR) continue;
    for(var dx=-1;dx<=1;dx++) for(var dz=-1;dz<=1;dz++){ if(!dx&&!dz) continue; var nx=cur[1]+dx, nz=cur[2]+dz, nk=key(nx,nz); if(closed[nk]) continue; if(!ok(nx,nz)) continue; var ng=g[ck]+(dx&&dz?1.41:1)*CELL; if(g[nk]===undefined||ng<g[nk]){ g[nk]=ng; came[nk]=ck; open.push([ng,nx,nz]); } } }
  return null; };
function smooth(path){ var P=path.map(function(q){ return q.slice(); }); for(var it=0;it<3;it++) for(var i=1;i<P.length-1;i++){ P[i]=[(P[i-1][0]+P[i][0]*2+P[i+1][0])/4,(P[i-1][1]+P[i][1]*2+P[i+1][1])/4]; } return P; }
function dense(P){ var out=[], i; for(i=0;i<P.length-1;i++){ var a=P[i], b=P[i+1], n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/3)); for(var k=0;k<n;k++){ var f=k/n; out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]); } } out.push(P[P.length-1]); return out; }
/* 계획한 길을 확정(이후 도로 해시·예약에 반영). 반환: 확정된 점열 */
function pathBad(P,door){ for(var i=0;i<P.length;i++){ var x=P[i][0], z=P[i][1]; if(door&&Math.hypot(x-door[0],z-door[1])<2.2) continue; if(COL.inWater(x,z)) return true; var q=COL.resolve(x,z,.45); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.06) return true; } return false; }
L.commitSpur=function(bid,path){ if(path.length<2) return null; var P=dense(smooth(path)), d0=path[0]; if(pathBad(P,d0)){ var P2=dense(path); P=P2; } while(P.length>2&&COL.inWater(P[P.length-1][0],P[P.length-1][1])) P.pop(); if(P.length<2) return null; var sp={id:bid,pts:P,w:SW_HALF*2}; L.spurs.push(sp);
  var prev=null; for(var i=0;i<P.length;i++){ if(!prev||Math.hypot(P[i][0]-prev[0],P[i][1]-prev[1])>=3.5){ (window.WORLD_RESERVE=window.WORLD_RESERVE||[]).push([P[i][0],P[i][1],SW_HALF+1.1]); prev=P[i]; } }
  return P; };
L.SPUR_HALF=SW_HALF;

/* ───────── 이미 정해진 좌표(at)를 가진 건물을 규칙에 맞게 옮김 ─────────
 *  bld_kit 의 proc 이 d.at 을 쓰기 직전에 호출. 규칙을 지키면 그대로, 아니면 가까운 빈 땅(나선 탐색), 그래도 없으면 신시가지 필지. */
function terrainOK(x,z,r){ if(COL.inWater(x,z)) return false; if(window.KNOWN_WATER&&KNOWN_WATER(x,z,6)) return false; var g0=gh(x,z), n=10; for(var i=0;i<n;i++){ var a=i/n*Math.PI*2, px=x+Math.cos(a)*r, pz=z+Math.sin(a)*r; if(COL.inWater(px,pz)) return false; var q=COL.resolve(px,pz,.3); if(Math.abs(q[0]-px)+Math.abs(q[1]-pz)>.05) return false; if(Math.abs(gh(px,pz)-g0)>.45) return false; } var q2=COL.resolve(x,z,.3); return Math.abs(q2[0]-x)+Math.abs(q2[1]-z)<=.05; }
function reserveBusy(x,z,r){ var RS=window.WORLD_RESERVE||[]; for(var i=0;i<RS.length;i++){ var q=RS[i]; if(q[2]>14) continue; if(Math.hypot(x-q[0],z-q[1])<r+q[2]) return true; } var S=(window.RIDE&&RIDE.stops)||[]; for(i=0;i<S.length;i++) if(Math.hypot(x-S[i].x,z-S[i].z)<r+1.5) return true; return false; }
// 외관을 다른 모듈(cities/seoul_rooms)이 짓는 건물: id 별로 신시가지 로트를 한 번만 받아 공유한다.
L.SHIFT={}; 'banghwa geojung yeonmu kt_park haenggung chicken0 chicken1 chicken2 chicken3 chicken4 wolhwa wc_stadium lotte nseoul myeong club ddp_hall bukchon_hanok metro s_arcade s_noraebang s_escape s_cinema s_jjim s_bowl s_book s_pc s_cafe s_lib'.split(' ').forEach(function(i){ L.SHIFT[i]=1; });
L.shiftSpots={};
L.shiftTo=function(id,hw,hd){ if(!L.shiftSpots[id]) L.shiftSpots[id]=L.annexSpot(hw||2,hd||2,'sh',id)||null; return L.shiftSpots[id]; };
L.shiftXY=function(id,x,z,hw,hd){ if(!L.SHIFT[id]) return [x,z]; var p=L.shiftTo(id,hw,hd); return p?[p[0],p[1]]:[x,z]; };
L.shiftDef=function(d){ if(!L.SHIFT[d.id]) return; var p=L.shiftTo(d.id,d.hw,d.hd); if(!p) return; var dx=p[0]-d.x, dz=p[1]-d.z; d.x=p[0]; d.z=p[1]; if(d.door) d.door=[d.door[0]+dx,d.door[1]+dz]; d._lyShift=1; };
// 수원 성문 4곳은 성곽과 한 몸이라 제자리: 다른 건물(집)이 25 안에 서지 않도록 미리 등록
[[0,496],[26,531],[0,566],[-26,531]].forEach(function(c,i){ L.pend.push({id:'gate_fix'+i,x:c[0],z:c[1],hw:3,hd:1.3}); });
L.relocate=function(d){
  if(!d||!d.at||d.exists||d.interior||/^cave/.test(d.id)) return; var hw=d.hw||2, hd=d.hd||2, si0=L.siteInfo&&L.siteInfo[d.id]; if(si0&&si0.sw){ var t0=hw; hw=hd; hd=t0; } var rl0=(si0?1:0), x=d.at[0], z=d.at[1], r=Math.max(hw,hd)+2.2;
  if(!L.near(x,z,hw,hd,d.id)){ d._lyKeep=1; return; }
  var tg=(window.T2&&window.T2.hash)?window.T2.hash:function(n){ var v=Math.sin(n*12.9898)*43758.5453; return v-Math.floor(v); }, hs=0; for(var c=0;c<d.id.length;c++) hs=(hs*31+d.id.charCodeAt(c))%9973;
  for(var rho=5;rho<=150;rho+=5){ var n=Math.ceil(rho*Math.PI*2/7), a0=tg(hs+rho)*6.283; for(var k=0;k<n;k++){ var an=a0+k/n*Math.PI*2, px=x+Math.cos(an)*rho, pz=z+Math.sin(an)*rho;
      if(px<-292||px>292||pz<8||pz>1040) continue; if(L.near(px,pz,hw,hd,d.id)) continue; if(reserveBusy(px,pz,r)) continue; if(!terrainOK(px,pz,r)) continue;
      if(L.siteInfo) delete L.siteInfo[d.id]; d.at=[px,pz]; d._lyMoved=Math.round(rho); L.moved=(L.moved||0)+1; L.pend.push({id:d.id,x:px,z:pz,hw:d.hw||2,hd:d.hd||2,tag:'mv'}); return; } }
  var p=L.annexSpot(d.hw||2,d.hd||2,'mv',d.id); if(p){ d.at=p; d._lyMoved=999; L.moved=(L.moved||0)+1; L.movedAnnex=(L.movedAnnex||0)+1; } };


/* ───────── 늦은 회전 훅: 이미 지어진 건물(bld_kit)을 90° 단위로 돌려 문이 가장 가까운 도로 쪽을 보게 한다 ─────────
 *  · LAYOUT.lateRotate(id,th,opt)  건물 그룹·문 그룹·충돌 상자(_sol)·COL.door·BLD_REG(hw/hd/door/yaw)·siteInfo·진입로(planSpur 재계획)를 함께 옮긴다. opt.dx/dz 는 건물 평행 이동(25m 규칙 해소용)
 *  · LAYOUT.faceFix(filter)        문이 가장 가까운 도로(±45°)를 보지 않는 건물을 찾아 가능한 방향 중 규칙·문 앞·진입로가 되는 방향으로 돌린다. 로그 LAYOUT.faceLog */
var MH=null, MHn=-1;
function mainHash(){ var R2=window.ROADS2||[]; if(MH&&MHn===R2.length) return MH; MH={}; MHn=R2.length;
  R2.forEach(function(r){ if(r.spur||!r.pts) return; var q2=r.w/2+1.5; for(var i=0;i<r.pts.length-1;i++){ var a=r.pts[i], c=r.pts[i+1], n=Math.max(1,Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1]))); for(var k=0;k<n;k++){ var x=a[0]+(c[0]-a[0])*k/n, z=a[1]+(c[1]-a[1])*k/n, key=Math.floor(x/20)+','+Math.floor(z/20); (MH[key]||(MH[key]=[])).push([x,z,q2]); } } }); return MH; }
L.mainRoadNear=function(px,pz){ var h=mainHash(), cx=Math.floor(px/20), cz=Math.floor(pz/20), best=null, bd=1e9; for(var i=-4;i<=4;i++) for(var j=-4;j<=4;j++){ var l=h[(cx+i)+','+(cz+j)]; if(!l) continue; for(var k=0;k<l.length;k++){ var q=l[k], d=Math.hypot(q[0]-px,q[1]-pz)-q[2]; if(d<bd){ bd=d; best=q; } } } return best?{d:bd,q:best}:null; };
/* 문 점 (dx,dz) 에서 바깥 방향 (ox,oz) 의 도로 쪽 정렬도: 2=도로 바로 옆(면제), 1~-1=코사인, -2=도로 없음 */
L.doorAlign=function(dx,dz,ox,oz){ var n=L.mainRoadNear(dx,dz); if(!n) return -2; if(n.d<3.5) return 2; var vx=n.q[0]-dx, vz=n.q[1]-dz, vl=Math.hypot(vx,vz)||1; return (vx*ox+vz*oz)/vl; };
function frontClear(dx,dz,fx,fz,ex){ for(var t=0.8;t<=4.01;t+=0.8) for(var lat=-0.7;lat<=0.71;lat+=0.7){ var px=dx+fx*t-fz*lat, pz=dz+fz*t+fx*lat; if(COL.inWater(px,pz)) return false; var q=COL.resolve(px,pz,.45); if(Math.abs(q[0]-px)+Math.abs(q[1]-pz)>.06) return false; } return true; }
function geomOf(d,th,sx,sz){ var c=Math.cos(th), s=Math.sin(th), sw=Math.abs(s)>.5, hw=d.hw||2, hd=d.hd||2, rx=(d.dox||0)*hw*.55, rz=-hd-.75, x=d.x+(sx||0), z=d.z+(sz||0);
  return {th:th,sw:sw,x:x,z:z,ehw:sw?hd:hw,ehd:sw?hw:hd,dx:x+rx*c+rz*s,dz:z-rx*s+rz*c,fx:-s,fz:-c}; }
function findDef(id){ var D=(window.T2&&window.T2.bld&&window.T2.bld.defs)||[]; for(var i=0;i<D.length;i++) if(D[i].id===id) return D[i]; return null; }
function findReg(id){ var B=window.BLD_REG||[]; for(var i=0;i<B.length;i++) if(B[i]&&B[i].id===id) return B[i]; return null; }
L.lateRotate=function(id,th1,opt){ opt=opt||{}; if(!th1) th1=1e-9; var d=findDef(id), rg=findReg(id); if(!d||!d._g||!rg||d.interior||d.exists||d.door||d.preview) return {ok:false,why:'nodef'};
  var th0=d._yaw||0, dl=th1-th0; while(dl>Math.PI+1e-6) dl-=2*Math.PI; while(dl<-Math.PI-1e-6) dl+=2*Math.PI;
  var G=geomOf(d,th1,opt.dx,opt.dz), cx=d.x, cz=d.z, c=Math.cos(dl), s=Math.sin(dl), mx=(opt.dx||0), mz=(opt.dz||0);
  function rot(g){ if(!g) return; var qx=g.position.x-cx, qz=g.position.z-cz; g.position.x=cx+qx*c+qz*s+mx; g.position.z=cz-qx*s+qz*c+mz; g.rotation.y+=dl; }
  rot(d._g); rot(d._dg); d.x=G.x; d.z=G.z; if(d.at) d.at=[G.x,G.z]; d._yaw=th1; d._sw=G.sw;
  if(d._sol) d._sol.dead=true; d._sol=COL.box(G.x,G.z,G.ehw-.05,G.ehd-.05);
  if(d._door){ d._door.x=G.dx; d._door.z=G.dz; } rg.x=G.x; rg.z=G.z; rg.door={x:G.dx,z:G.dz}; rg.hw=G.ehw; rg.hd=G.ehd; if(Math.abs(th1)>1e-6) rg.yaw=th1; else delete rg.yaw;
  L.siteInfo=L.siteInfo||{}; if(Math.abs(th1)<1e-6) delete L.siteInfo[id]; else L.siteInfo[id]={face:4,dp:0,f:[G.fx,G.fz],rot:true,sw:G.sw,yaw:th1};
  L.pend.forEach(function(p){ if(p.id===id){ p.x=G.x; p.z=G.z; p.hw=G.ehw; p.hd=G.ehd; } });
  /* 진입로: 옛 길을 버리고 새 문에서 다시 계획 */
  var sp=-1; for(var i=0;i<L.spurs.length;i++) if(L.spurs[i].id===id){ sp=i; break; } if(sp>=0){ L.spurs.splice(sp,1); RH=null; }
  var path=L.planSpur({x:G.dx,z:G.dz,fx:G.fx,fz:G.fz},{rect:{x:G.x,z:G.z,hw:G.ehw+1.2,hd:G.ehd+1.2}}); if(path&&path.length>=2) L.commitSpur(id,path);
  return {ok:true,path:!!path,geom:G}; };
function violation(d,G){ return !!L.violator(G.x,G.z,G.ehw,G.ehd,d.id); }
L._dbg={geomOf:geomOf,violation:violation,frontClear:frontClear,findDef:findDef};
/* 다른 곳을 조금 고쳐도 자리가 흔들리던 건물은 정한 자리에 못 박는다: [처음 x, 처음 z, 방향, 옮길 dx, dz] */ L.PIN={town_arcade:[-16.975,70.676,Math.PI,-10,0]};
L.faceFix=function(filter){ var D=(window.T2&&window.T2.bld&&window.T2.bld.defs)||[], log=L.faceLog=L.faceLog||[], n=0, fail=[], viol=0; MH=null;
  D.slice().forEach(function(d){ if(!d._g||d.interior||d.exists||d.door||d.preview||!isFinite(d.x)) return; if(filter&&!filter(d)) return; var rg=findReg(d.id); if(!rg||!rg.door) return;
    var pn=L.PIN[d.id]; if(pn&&Math.hypot(d.x-pn[0],d.z-pn[1])<.5){ var rp=L.lateRotate(d.id,pn[2],{dx:pn[3],dz:pn[4]}); if(rp.ok&&rp.path){ n++; log.push({id:d.id,th:pn[2],shift:[pn[3],pn[4]],pin:1}); return; } }
    var th0=d._yaw||0, cur=geomOf(d,th0), al=L.doorAlign(rg.door.x,rg.door.z,cur.fx,cur.fz); (L.faceAl=L.faceAl||{})[d.id]=[+al.toFixed(2),(L.mainRoadNear(rg.door.x,rg.door.z)||{q:[0,0]}).q.map(Math.round)]; if(al>=0.76){ if(!d._yaw) d._yaw=1e-9; return; }   /* 방향이 맞는 건물은 미세 yaw 표식(1e-9)으로 layout_roads 의 옛 회전 코드가 다시 건드리지 않게 한다 */
    var cands=[0,Math.PI/2,-Math.PI/2,Math.PI].map(function(th){ var G=geomOf(d,th), a=L.doorAlign(G.dx,G.dz,G.fx,G.fz), dth=Math.abs(Math.atan2(Math.sin(th-th0),Math.cos(th-th0))); return {G:G,a:a,dth:dth}; }).filter(function(q){ return q.a>=0.76&&q.dth>0.1; });
    cands.forEach(function(q){ q.v=violation(d,q.G)?1:0; q.fc=frontClear(q.G.dx,q.G.dz,q.G.fx,q.G.fz)?0:1; });
    cands.sort(function(a,b){ return (a.fc-b.fc)||(a.v-b.v)||(b.a-a.a)||(a.dth-b.dth); });
    var done=false; for(var i=0;i<cands.length&&!done;i++){ var q=cands[i]; if(q.fc) continue; var r=L.lateRotate(d.id,q.G.th); if(r.ok&&r.path){ n++; if(q.v) viol++; log.push({id:d.id,th:q.G.th,a:+q.a.toFixed(2),viol:q.v}); done=true; } else if(r.ok){ L.lateRotate(d.id,th0); } }
    if(!done){ /* 비스듬한 경우(도로가 대각선): 건물을 1.5~3m 옆으로 밀어 방향을 맞춘다 */
      var sh=[[1.5,0],[-1.5,0],[0,1.5],[0,-1.5],[3,0],[-3,0],[0,3],[0,-3],[2,2],[-2,2],[2,-2],[-2,-2],[4.5,0],[-4.5,0],[0,4.5],[0,-4.5],[6,0],[-6,0],[0,6],[0,-6],[4,4],[-4,4],[4,-4],[-4,-4]], ths=[th0,0,Math.PI/2,-Math.PI/2,Math.PI]; [8,10,12,14].forEach(function(r){ for(var an=0;an<8;an++) sh.push([Math.round(Math.cos(an*Math.PI/4)*r*10)/10,Math.round(Math.sin(an*Math.PI/4)*r*10)/10]); });
      if(d._sol) d._sol.dead=true;
      var tries=[]; sh.forEach(function(o){ ths.forEach(function(th){ var G=geomOf(d,th,o[0],o[1]), a=L.doorAlign(G.dx,G.dz,G.fx,G.fz); if(a<0.72) return; if(COL.inWater(G.x,G.z)||COL.inWater(G.dx,G.dz)) return; if(!frontClear(G.dx,G.dz,G.fx,G.fz)) return; var ok=true; [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(k){ var px=G.x+k[0]*G.ehw, pz=G.z+k[1]*G.ehd; if(COL.inWater(px,pz)){ ok=false; return; } var q=COL.resolve(px,pz,.3); if(Math.abs(q[0]-px)+Math.abs(q[1]-pz)>.06) ok=false; }); if(!ok) return; if(violation(d,G)) return; tries.push({G:G,o:o,a:a,m:Math.hypot(o[0],o[1])+(th===th0?0:.5)+(a>=0.8?0:(a>=0.76?4:12))}); }); });
      tries.sort(function(a,b){ return a.m-b.m; });
      for(var ti=0;ti<tries.length&&!done;ti++){ var tq=tries[ti]; if(d._sol) d._sol.dead=true; var r2=L.lateRotate(d.id,tq.G.th,{dx:tq.o[0],dz:tq.o[1]}); if(r2.ok&&r2.path){ n++; log.push({id:d.id,th:tq.G.th,a:+tq.a.toFixed(2),shift:tq.o}); done=true; } else if(r2.ok){ L.lateRotate(d.id,th0,{dx:-tq.o[0],dz:-tq.o[1]}); } }
      if(!done&&d._sol&&d._sol.dead){ d._sol=COL.box(d.x,d.z,(d._sw?d.hd:d.hw)-.05,(d._sw?d.hw:d.hd)-.05); } }
    if(!done) fail.push({id:d.id,al:+al.toFixed(2),cands:cands.map(function(q){ return [+q.G.th.toFixed(2),+q.a.toFixed(2),q.v,q.fc]; })}); });
  L.faceStat={rotated:n,viol:viol,fail:fail}; return L.faceStat; };

/* 문 위치만 옮긴다(성문처럼 건물 본체가 벽·지형과 한 몸이라 돌릴 수 없는 경우): BLD_REG·COL.door·문 그룹·진입로 */
L.moveDoor=function(id,x,z){ var d=findDef(id), rg=findReg(id); if(!d||!rg||!rg.door) return false; if(COL.inWater(x,z)) return false; var q=COL.resolve(x,z,.45); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>.06) return false;
  var ox=rg.door.x, oz=rg.door.z, ddx=x-ox, ddz=z-oz; rg.door={x:x,z:z}; if(d.door) d.door=[x,z]; if(d._door){ d._door.x=x; d._door.z=z; } if(d._dg){ d._dg.position.x+=ddx; d._dg.position.z+=ddz; }
  var ux=x-rg.x, uz=z-rg.z, ul=Math.hypot(ux,uz)||1, sp=-1; for(var i=0;i<L.spurs.length;i++) if(L.spurs[i].id===id){ sp=i; break; } if(sp>=0){ L.spurs.splice(sp,1); RH=null; }
  var path=L.planSpur({x:x,z:z,fx:ux/ul,fz:uz/ul},{rect:{x:rg.x,z:rg.z,hw:(rg.hw||1)+.3,hd:(rg.hd||1)+.3}}); if(path&&path.length>=2) L.commitSpur(id,path); return true; };

/* 산 동굴 입구(northland.js NL_CAVES): 위치는 산비탈에 고정이므로 입구 그룹만 제자리에서 돌려 문이 가장 가까운 도로 쪽(±0.6rad 안에서 문 앞이 비는 각)을 보게 한다 */
L.faceCaves=function(){ var C=window.NL_CAVES||[], log=[], fails=[];
  C.forEach(function(c){ var d=findDef(c.id), rg=findReg(c.id); if(!d||!rg||!rg.door||!c.g) return;
    var cs0=Math.cos(c.ry), sn0=Math.sin(c.ry), al0=L.doorAlign(rg.door.x,rg.door.z,-sn0,-cs0); if(al0>=0.76) return;
    var n=L.mainRoadNear(c.px,c.pz); if(!n){ fails.push([c.id,'noroad']); return; } var ux=n.q[0]-c.px, uz=n.q[1]-c.pz, ul=Math.hypot(ux,uz)||1; ux/=ul; uz/=ul; var base=Math.atan2(-ux,-uz), best=null;
    [0,.15,-.15,.3,-.3,.45,-.45,.6,-.6].forEach(function(off){ if(best) return; var ry=base+off, cs=Math.cos(ry), sn=Math.sin(ry), dx=c.px-1.3*sn, dz=c.pz-1.3*cs, a=L.doorAlign(dx,dz,-sn,-cs); if(a<0.76) return;
      c.sol.forEach(function(q){ q[0].dead=true; }); var ok=frontClear(dx,dz,-sn,-cs); c.sol.forEach(function(q){ q[0].dead=false; }); if(ok) best={ry:ry,dx:dx,dz:dz,cs:cs,sn:sn,a:a}; });
    if(!best){ fails.push([c.id,'blocked']); return; }
    c.g.rotation.y=best.ry; c.ry=best.ry; c.sol.forEach(function(q){ q[0].dead=true; var lx=q[1], lz=q[2], x=c.px+lx*best.cs+lz*best.sn, z=c.pz-lx*best.sn+lz*best.cs, s2=COL.circle(x,z,q[3]); if(s2) q[0]=s2; });
    var ok2=L.moveDoor(c.id,best.dx,best.dz); log.push({id:c.id,ry:+best.ry.toFixed(2),a:+best.a.toFixed(2),door:ok2}); if(!ok2) fails.push([c.id,'door']); });
  L.caveStat={rotated:log.length,log:log,fail:fails}; return L.caveStat; };

})();
