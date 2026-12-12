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
var RH=null, RHn=-1, RC=10;
function roadHash(){ var R2=window.ROADS2||[], n=R2.length+L.spurs.length; if(RH&&RHn===n) return RH; RH={}; RHn=n;
  function add(pts,w){ for(var i=0;i<pts.length;i++){ var a=pts[i], b=pts[Math.min(pts.length-1,i+1)], d=Math.hypot(b[0]-a[0],b[1]-a[1]), m=Math.max(1,Math.ceil(d/2)); for(var s=0;s<m;s++){ var f=s/m, x=a[0]+(b[0]-a[0])*f, z=a[1]+(b[1]-a[1])*f, k=Math.floor(x/RC)+','+Math.floor(z/RC); (RH[k]||(RH[k]=[])).push([x,z,w]); } } }
  R2.forEach(function(r){ if(r.pts&&r.pts.length&&!r.spur) add(r.pts,r.w/2); }); L.spurs.forEach(function(s){ var P=s.pts, k=0, acc=0; while(k<P.length-1&&acc<6){ acc+=Math.hypot(P[k+1][0]-P[k][0],P[k+1][1]-P[k][1]); k++; } if(P.length-k>=2) add(P.slice(k),s.w/2); }); return RH; }
function nearRoad(x,z,m,hh){ var h=hh||roadHash(), cx=Math.floor(x/RC), cz=Math.floor(z/RC), best=null, bd=1e9, r=Math.ceil((m+6)/RC); for(var i=-r;i<=r;i++) for(var j=-r;j<=r;j++){ var l=h[(cx+i)+','+(cz+j)]; if(!l) continue; for(var k=0;k<l.length;k++){ var q=l[k], d=Math.hypot(x-q[0],z-q[1])-q[2]; if(d<bd){ bd=d; best=q; } } } return best?{d:bd,q:best}:null; }
L.nearRoad=nearRoad;
/* 문이 가장 가까운 도로를 향하도록 90° 단위 방향 f=[fx,fz](기본 [0,-1]=-z 정면). setFacing 은 siteInfo 에 기록해 bld_kit 이 건물을 돌린다 */
L.facing=function(x,z){ var n=nearRoad(x,z,60); if(!n) return [0,-1]; var dx=n.q[0]-x, dz=n.q[1]-z; return Math.abs(dx)>Math.abs(dz)?[dx>0?1:-1,0]:[0,dz>0?1:-1]; };
L.setFacing=function(id,f){ L.siteInfo=L.siteInfo||{}; if(f[0]===0&&f[1]===-1){ delete L.siteInfo[id]; return; } L.siteInfo[id]={face:4,dp:0,f:f,rot:true,sw:!!f[0],yaw:Math.atan2(-f[0],-f[1])}; };
function Heap(){ this.a=[]; } Heap.prototype.push=function(v){ var a=this.a,i=a.length; a.push(v); while(i>0){ var p=(i-1)>>1; if(a[p][0]<=a[i][0]) break; var t=a[p]; a[p]=a[i]; a[i]=t; i=p; } }; Heap.prototype.pop=function(){ var a=this.a, top=a[0], last=a.pop(); if(a.length){ a[0]=last; var i=0,n=a.length; for(;;){ var l=i*2+1,r=l+1,m=i; if(l<n&&a[l][0]<a[m][0]) m=l; if(r<n&&a[r][0]<a[m][0]) m=r; if(m===i) break; var t=a[m]; a[m]=a[i]; a[i]=t; i=m; } } return top; }; Heap.prototype.size=function(){ return this.a.length; };
var CELL=2, SW_HALF=2.4;
function gh(x,z){ return window.GH?window.GH(x,z):0; }
/* door:{x,z,fx,fz}: 입구 앞 지점과 바깥 방향. 반환 [[x,z]...] (입구→도로 중심선) 또는 null. 이미 도로 옆이면 [[x,z]] */
L.planSpur=function(door,opt){ opt=opt||{}; var maxR=opt.maxR||80, sx=door.x, sz=door.z, fx=door.fx||0, fz=door.fz==null?-1:door.fz;
  var HH=opt.hash||null, st=nearRoad(sx,sz,0,HH); if(st&&st.d<SW_HALF+1.0&&!opt.noAdj) return [[sx,sz]];
  function key(ix,iz){ return ix+','+iz; }
  var s0x=sx+fx*2.2, s0z=sz+fz*2.2;
  var cache={}; function ok(ix,iz){ var k=key(ix,iz), v=cache[k]; if(v!==undefined) return v; var x=ix*CELL, z=iz*CELL; v=true;
    if(opt.rect&&Math.abs(x-opt.rect.x)<opt.rect.hw&&Math.abs(z-opt.rect.z)<opt.rect.hd) v=false; else if(Math.hypot(x-s0x,z-s0z)>2.6){ if(COL.inWater(x,z)||COL.inWater(x+2,z)||COL.inWater(x-2,z)||COL.inWater(x,z+2)||COL.inWater(x,z-2)) v=false; else { var q=COL.resolve(x,z,opt.clr||1.5); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.05) v=false; else if(Math.abs(gh(x+CELL,z)-gh(x,z))>0.7||Math.abs(gh(x,z+CELL)-gh(x,z))>0.7) v=false; } }
    cache[k]=v; return v; }
  var open=new Heap(), came={}, g={}, closed={}, N=0, six=Math.round(s0x/CELL), siz=Math.round(s0z/CELL), sk=key(six,siz); g[sk]=0; came[sk]=null; open.push([0,six,siz]);
  while(open.size()&&N<9000){ var cur=open.pop(), ck=key(cur[1],cur[2]); if(closed[ck]) continue; closed[ck]=1; N++;
    var cx=cur[1]*CELL, cz=cur[2]*CELL, nr=nearRoad(cx,cz,6,HH);
    if(nr&&nr.d<SW_HALF+0.4){ var path=[], k=ck; while(k){ var ps=k.split(','); path.push([+ps[0]*CELL,+ps[1]*CELL]); k=came[k]; } path.reverse(); path.push([nr.q[0],nr.q[1]]); return [[sx,sz]].concat(path); }
    if(g[ck]>maxR) continue;
    for(var dx=-1;dx<=1;dx++) for(var dz=-1;dz<=1;dz++){ if(!dx&&!dz) continue; var nx=cur[1]+dx, nz=cur[2]+dz, nk=key(nx,nz); if(closed[nk]) continue; if(!ok(nx,nz)) continue; var ng=g[ck]+(dx&&dz?1.41:1)*CELL; if(g[nk]===undefined||ng<g[nk]){ g[nk]=ng; came[nk]=ck; open.push([ng,nx,nz]); } } }
  return null; };
function smooth(path){ var P=path.map(function(q){ return q.slice(); }); for(var it=0;it<3;it++) for(var i=1;i<P.length-1;i++){ P[i]=[(P[i-1][0]+P[i][0]*2+P[i+1][0])/4,(P[i-1][1]+P[i][1]*2+P[i+1][1])/4]; } return P; }
function dense(P){ var out=[], i; for(i=0;i<P.length-1;i++){ var a=P[i], b=P[i+1], n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/3)); for(var k=0;k<n;k++){ var f=k/n; out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]); } } out.push(P[P.length-1]); return out; }
/* 계획한 길을 확정(이후 도로 해시·예약에 반영). 반환: 확정된 점열 */
function pathBad(P,door){ for(var i=0;i<P.length;i++){ var x=P[i][0], z=P[i][1]; if(door&&Math.hypot(x-door[0],z-door[1])<2.2) continue; if(COL.inWater(x,z)) return true; var q=COL.resolve(x,z,.45); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.06) return true; } return false; }
L.commitSpur=function(bid,path){ if(path.length<2) return null; var P=dense(smooth(path)), d0=path[0]; if(pathBad(P,d0)){ var P2=dense(path); P=P2; } while(P.length>2&&COL.inWater(P[P.length-1][0],P[P.length-1][1])) P.pop(); if(P.length<2) return null; var sp={id:bid,pts:P,w:SW_HALF*2}; L.spurs.push(sp); RH=null;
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


})();
