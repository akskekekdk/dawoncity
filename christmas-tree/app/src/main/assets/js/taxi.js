/* taxi.js — 🚕 택시타기: "행동 → 🚕 택시타기" 로 건물을 고르면(가나다순 목록 + 초성 바로가기 + 검색)
 *   서 있는 자리로 택시가 5초 안에 오고, 기사님이 실제 길(건물·물·다리를 피하는 경로)로 목적지 앞까지 운전해 준다.
 *   현재 위치 → 선택한 건물까지 끝까지 택시로 이동(가는 동안은 조이스틱 입력 없음). 요금 없음.
 * 전역 TAXI: {active, state, call(dest), cancel(), drive(dt,P,M3,D3)} — index.html updateHub3 가 active 일 때 drive 를 호출한다. */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL) return;
var COL=window.COL, TX=window.TAXI={active:false,state:'idle'};
var SC=0.74, WALK_REF=1.87;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function wrap(a){ while(a>PI)a-=PI*2; while(a<-PI)a+=PI*2; return a; }
function gy(x,z){ return window.GH?window.GH(x,z):0; }
function toast(t){ try{ showToast(t); }catch(e){} }
function town(){ return G3.state().TOWN; }

/* ───────────────── 길찾기 (격자 A*) ───────────────── */
var PF=null;
var GCACHE={}, GSIG='';
function mkGrid(step,R){ var sg=''; try{ sg=JSON.stringify(COL.count()); }catch(e){} if(sg!==GSIG){ GCACHE={}; GSIG=sg; } var ck=step+'/'+R, cg=GCACHE[ck]; if(cg){ cg.bad=null; return cg; } var g=mkGrid0(step,R); GCACHE[ck]=g; return g; }
function mkGrid0(step,R){ var Tn=town(), x0=Tn.minX+1, z0=Tn.minZ+1, nx=Math.floor((Tn.maxX-1-x0)/step)+1, nz=Math.floor((Tn.maxZ-1-z0)/step)+1; return {step:step,R:R,x0:x0,z0:z0,nx:nx,nz:nz,mem:new Int8Array(nx*nz).fill(-1)}; }
function cellOpen(G,i,j){ if(i<0||j<0||i>=G.nx||j>=G.nz) return false; var k=i*G.nz+j, m=G.mem[k]; if(m>=0) return m===1; var x=G.x0+i*G.step, z=G.z0+j*G.step, q=COL.resolve(x,z,G.R), ok=Math.hypot(q[0]-x,q[1]-z)<0.04&&!COL.inWater(x,z); G.mem[k]=ok?1:0; return ok; }
function nearestOpen(G,x,z,maxR){ var ci=Math.round((x-G.x0)/G.step), cj=Math.round((z-G.z0)/G.step), best=null, bd=1e9, rr=Math.ceil(maxR/G.step);
  for(var r=0;r<=rr;r++){ for(var di=-r;di<=r;di++) for(var dj=-r;dj<=r;dj++){ if(Math.max(Math.abs(di),Math.abs(dj))!==r) continue; var i=ci+di, j=cj+dj; if(!cellOpen(G,i,j)) continue; var d=Math.hypot(G.x0+i*G.step-x,G.z0+j*G.step-z); if(d<bd){ bd=d; best=[i,j]; } } if(best&&bd<=r*G.step) break; }
  return best; }
// 이진 힙
function Heap(){ this.a=[]; }
Heap.prototype.push=function(k,v){ var a=this.a, i=a.length; a.push([k,v]); while(i>0){ var p=(i-1)>>1; if(a[p][0]<=a[i][0]) break; var t=a[p]; a[p]=a[i]; a[i]=t; i=p; } };
Heap.prototype.pop=function(){ var a=this.a, top=a[0], last=a.pop(); if(a.length){ a[0]=last; var i=0; for(;;){ var l=i*2+1, r=l+1, m=i; if(l<a.length&&a[l][0]<a[m][0]) m=l; if(r<a.length&&a[r][0]<a[m][0]) m=r; if(m===i) break; var t=a[m]; a[m]=a[i]; a[i]=t; i=m; } } return top; };
var NB=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.4142],[1,-1,1.4142],[-1,1,1.4142],[-1,-1,1.4142]];
// 시작→도착 A*. goalFn 이 주어지면 그 조건을 만족하는 첫 노드(다익스트라, h=0)를 찾는다.
function search(G,s,t,goalFn,limit){
  var N=G.nx*G.nz, g=new Float32Array(N).fill(1e9), par=new Int32Array(N).fill(-1), closed=new Uint8Array(N), H=new Heap(), sk=s[0]*G.nz+s[1];
  g[sk]=0; H.push(0,sk); var exp=0, tk=t?t[0]*G.nz+t[1]:-1, bk=-1, bh=1e9;
  while(H.a.length&&exp<(limit||150000)){ var top=H.pop(), c=top[1]; if(closed[c]) continue; closed[c]=1; exp++; var ci=(c/G.nz)|0, cj=c%G.nz; if(t){ var hh=Math.hypot(ci-t[0],cj-t[1])*G.step; if(hh<bh){ bh=hh; bk=c; } }
    if(goalFn?goalFn(ci,cj,g[c]):c===tk){ var path=[]; for(var k=c;k>=0;k=par[k]) path.push([G.x0+((k/G.nz)|0)*G.step,G.z0+(k%G.nz)*G.step]); return path.reverse(); }
    for(var n=0;n<8;n++){ var d=NB[n], ni=ci+d[0], nj=cj+d[1]; if(!cellOpen(G,ni,nj)) continue; if(d[0]&&d[1]&&(!cellOpen(G,ci+d[0],cj)||!cellOpen(G,ci,cj+d[1]))) continue;
      var nk=ni*G.nz+nj; if(closed[nk]) continue; if(G.bad&&G.bad.has(c*N+nk)) continue; var ng=g[c]+d[2]*G.step; if(ng<g[nk]){ g[nk]=ng; par[nk]=c; var h=t?Math.hypot(ni-t[0],nj-t[1])*G.step:0; H.push(ng+h,nk); } } }
  G.fail=(!H.a.length&&bk>=0)?{par:par,closed:closed,bk:bk,bh:bh,exp:exp}:null;
  if(G.approx&&bk>=0&&bh<=G.approx){ var pa=[]; for(var k2=bk;k2>=0;k2=par[k2]) pa.push([G.x0+((k2/G.nz)|0)*G.step,G.z0+(k2%G.nz)*G.step]); return pa.reverse(); }
  return null; }
function nearWater(x,z,m,full){ if(COL.inWater(x+m,z)||COL.inWater(x-m,z)||COL.inWater(x,z+m)||COL.inWater(x,z-m)) return true; if(!full) return false; var d=m*0.7071; return COL.inWater(x+d,z+d)||COL.inWater(x-d,z+d)||COL.inWater(x+d,z-d)||COL.inWater(x-d,z-d); }
function segFree(ax,az,bx,bz,R){ var L=Math.hypot(bx-ax,bz-az), n=Math.max(1,Math.ceil(L/0.12)); for(var i=1;i<n;i++){ var f=i/n, x=ax+(bx-ax)*f, z=az+(bz-az)*f; if(COL.inWater(x,z)) return false; var q=COL.resolve(x,z,R); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.02) return false; if(i%3===0&&nearWater(x,z,0.35,true)) return false; } return true; }
// 격자 걸음(셀 중심 사이)이 얇은 물줄기·가는 기둥을 건너뛰지 않는지: 0.25m 간격 검사
function edgeOK(a,b){ var L=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.max(1,Math.ceil(L/0.25)); for(var i=1;i<n;i++){ var f=i/n, x=a[0]+(b[0]-a[0])*f, z=a[1]+(b[1]-a[1])*f; if(COL.inWater(x,z)) return false; var q=COL.resolve(x,z,0.3); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.02) return false; } return true; }
function segWet(a,b){ var L=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.max(1,Math.ceil(L/0.25)); for(var i=1;i<=n;i++){ if(COL.inWater(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n)) return true; } return false; }
function searchV(G,s,t,goalFn,limit){ var N=G.nx*G.nz;
  for(var it=0;it<10;it++){ var P=search(G,s,t,goalFn,limit); if(!P) return null; var bad=false;
    for(var i=1;i<P.length;i++){ if(edgeOK(P[i-1],P[i])) continue; bad=true; if(!G.bad) G.bad=new Set(); var a=Math.round((P[i-1][0]-G.x0)/G.step)*G.nz+Math.round((P[i-1][1]-G.z0)/G.step), b=Math.round((P[i][0]-G.x0)/G.step)*G.nz+Math.round((P[i][1]-G.z0)/G.step); G.bad.add(a*N+b); G.bad.add(b*N+a); }
    if(!bad) return P; }
  return null; }
function smooth(P,R){ if(P.length<3) return P; var out=[P[0]], a=0; while(a<P.length-1){ var b=Math.min(a+45,P.length-1); while(b>a+1&&!segFree(P[a][0],P[a][1],P[b][0],P[b][1],R)) b--; out.push(P[b]); a=b; } return out; }
function plan(sx,sz,tx,tz,nt){
  var tries=[[2,0.9],[1.4,0.78],[1.0,0.66]].slice(0,nt||3);
  for(var k=0;k<tries.length;k++){ var G=mkGrid(tries[k][0],tries[k][1]), s=nearestOpen(G,sx,sz,10), t=nearestOpen(G,tx,tz,14); if(!s||!t) continue;
    if(k&&PD_T0&&performance.now()-PD_T0>1200) break;
    var P=searchV(G,s,t,null,k?260000:160000); if(!P&&!k&&G.fail&&!LF&&!NOLF) LF={G:G,sx:sx,sz:sz,fail:G.fail}; if(!P&&!k&&G.fail&&G.fail.bh>12&&G.fail.exp>3000) break; if(P){ P[0]=[sx,sz]; var sm=smooth(P,tries[k][1]-0.06); return sm; } }
  return null; }
function chaikin(P,n){ for(var k=0;k<n;k++){ var Q=[P[0]]; for(var i=0;i<P.length-1;i++){ var a=P[i], b=P[i+1]; Q.push([a[0]*0.75+b[0]*0.25,a[1]*0.75+b[1]*0.25],[a[0]*0.25+b[0]*0.75,a[1]*0.25+b[1]*0.75]); } Q.push(P[P.length-1]); P=Q; } return P; }
// 도로망(차선) 위로만 달리는 경로: 도로 진입 구간·도로 이탈 구간만 격자 A*, 나머지는 실제 도로(우측 차선)를 따라간다
// 목적지 둘레의 마른 땅이 아주 작은 섬(수상 가옥·부두 끝)인가: 좁은 격자 BFS 가 600칸 안에 끝나면 true (캐시)
var POCK={};
function isPocket(x,z){ var key=Math.round(x)+','+Math.round(z); if(POCK[key]!==undefined) return POCK[key]; var G=mkGrid(2,0.9), t=nearestOpen(G,x,z,14), res=false;
  if(t){ var seen={}, q=[t], n=0; seen[t[0]*G.nz+t[1]]=1; while(q.length&&n<600){ var c=q.pop(); n++; for(var k=0;k<8;k++){ var d=NB[k], ni=c[0]+d[0], nj=c[1]+d[1]; if(!cellOpen(G,ni,nj)) continue; var kk=ni*G.nz+nj; if(seen[kk]) continue; seen[kk]=1; q.push([ni,nj]); } } res=q.length===0&&n<600; if(res) POCK['set'+key]=seen; }
  POCK[key]=res; return res; }
function planRoad(sx,sz,tx,tz){ NOLF=true; try{ return planRoad0(sx,sz,tx,tz); }finally{ NOLF=false; } }
function planRoad0(sx,sz,tx,tz){ var TRf=window.TRAFFIC; if(!TRf||!TRf.nearestRoad||!TRf.roadPath||!TRf.routes.length) return null;
  var A=TRf.nearestRoad(sx,sz,null,80), B=TRf.nearestRoad(tx,tz,null,80); if(!A||!B) return null;
  var rp=TRf.roadPath(A,B); if(!rp||rp.length<2) return null; rp=chaikin(rp,2);
  var head=A.d<2.2?[[sx,sz]]:plan(sx,sz,rp[0][0],rp[0][1]); if(!head) return null;
  var tail=B.d<2.2?[[tx,tz]]:(isPocket(tx,tz)?null:plan(rp[rp.length-1][0],rp[rp.length-1][1],tx,tz)); if(!tail) return null;
  var P=[]; head.concat(rp,tail).forEach(function(q){ var l=P[P.length-1]; if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.05) P.push(q); });
  P[0]=[sx,sz]; if(P.length<2) return null;
  var L=pathLen(P); if(L>Math.hypot(tx-sx,tz-sz)*2.8+180) return null;
  return P; }
function pathLen(P){ var L=0; for(var i=1;i<P.length;i++) L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); return L; }
/* ───────────────── 경로 검증·수리 ─────────────────
 * 도로 그래프 경로(planRoad)·도로 진입/이탈 직선은 물/다리 가장자리/끊긴 간선을 모를 수 있다.
 * 확정된 경로를 CK_STEP 간격으로 훑어 물(COL.inWater: 바다·호수·하천·COL.carve 포함, 다리판 밖 포함)이나 고체에 걸리는 구간을 찾아
 * 그 구간만 격자 A*(물·고체 회피)로 우회시킨다. 우회가 안 되고 물이 남으면 경로 없음으로 돌려보낸다(직선 폴백 금지). */
var PD_T0=0, LF=null, NOLF=false;
var CK_R=0.25, CK_STEP=0.25;
function badAt(x,z,nw){ if(COL.inWater(x,z)) return 2; var q=COL.resolve(x,z,CK_R); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.02) return 1; return (nw&&nearWater(x,z,0.35))?3:0; }   // 2=물(절대 불가) 1=고체(가는 기둥 등, 가능하면 피함)
function cumLen(P){ var c=[0]; for(var i=1;i<P.length;i++) c.push(c[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])); return c; }
function ptAt(P,c,s){ var n=P.length; if(n<2||s<=0) return [P[0][0],P[0][1]]; if(s>=c[n-1]) return [P[n-1][0],P[n-1][1]]; var lo=0,hi=n-1; while(hi-lo>1){ var m=(lo+hi)>>1; if(c[m]<=s) lo=m; else hi=m; } var d=c[hi]-c[lo]||1, f=(s-c[lo])/d; return [P[lo][0]+(P[hi][0]-P[lo][0])*f,P[lo][1]+(P[hi][1]-P[lo][1])*f]; }
function scanRoute(P){ var c=cumLen(P), L=c[c.length-1], runs=[], cur=null, ci=0;
  for(var s=0;;s+=CK_STEP){ if(s>L) s=L; var q=ptAt(P,c,s), k=badAt(q[0],q[1],(++ci)%4===0);
    if(k){ if(!cur){ cur={s0:s,s1:s,hard:0,m:1}; runs.push(cur); } cur.s1=s; if(k===2) cur.hard=1; if(k!==3) cur.m=0; } else cur=null;
    if(s>=L) break; }
  return {runs:runs,L:L,c:c}; }
function hardFree(P){ var sc=scanRoute(P); for(var i=0;i<sc.runs.length;i++) if(sc.runs[i].hard) return false; return true; }
function sliceRoute(P,c,s0,s1){ var o=[ptAt(P,c,s0)]; for(var i=0;i<P.length;i++) if(c[i]>s0+1e-6&&c[i]<s1-1e-6) o.push(P[i]); if(s1>s0+1e-6) o.push(ptAt(P,c,s1)); return o; }
// 국소 우회: a→b 를 물·고체를 피해 잇는다(너무 먼 우회는 거절)
function planLocal(a,b){ var tries=[[2,0.9],[1.4,0.78],[1.0,0.66]], dd=Math.hypot(b[0]-a[0],b[1]-a[1]);
  for(var k=0;k<tries.length;k++){ var G=mkGrid(tries[k][0],tries[k][1]), s=nearestOpen(G,a[0],a[1],6), t=nearestOpen(G,b[0],b[1],8); if(!s||!t) continue;
    var Q=searchV(G,s,t,null,k?70000:45000); if(Q){ Q[0]=[a[0],a[1]]; var sm=smooth(Q,tries[k][1]-0.06); if(pathLen(sm)<=dd*5+90) return sm; } }
  return null; }
// 가는 기둥·상자가 차선 위/바로 옆에 있을 때: 격자 A* 없이 그 자리만 부드럽게 옆으로 밀어 비킨다(코사인 범프). 검증에 실패하면 null
function nudgeRun(P,c,L,r){ var bm=0, bd=null, sm=0;
  for(var s=r.s0;s<=r.s1+1e-6;s+=CK_STEP){ var q=ptAt(P,c,s), rr=COL.resolve(q[0],q[1],0.8), dx=rr[0]-q[0], dz=rr[1]-q[1], m=Math.hypot(dx,dz); if(m>bm){ bm=m; bd=[dx,dz]; sm=s; } }
  if(!bd||bm<1e-3) return null;
  var span=Math.max(4,(r.s1-r.s0)/2+4), a=Math.max(0,sm-span), b=Math.min(L,sm+span), mid=[];
  for(var t=a;t<=b+1e-6;t+=0.5){ var tt=Math.min(t,b), q2=ptAt(P,c,tt), w=0.5+0.5*Math.cos(Math.PI*Math.min(1,Math.abs(tt-sm)/span)); mid.push([q2[0]+bd[0]*w,q2[1]+bd[1]*w]); }
  for(var k=0;k<mid.length;k++){ if(badAt(mid[k][0],mid[k][1])) return null; if(k&&!edgeOK(mid[k-1],mid[k])) return null; }
  var Q=sliceRoute(P,c,0,a); mid.forEach(function(q,ix){ if(ix>0) Q.push(q); }); var tail=sliceRoute(P,c,b,L); for(var j=1;j<tail.length;j++) Q.push(tail[j]);
  var O=[]; Q.forEach(function(q){ var l=O[O.length-1]; if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.05) O.push(q); }); return O.length>1?O:null; }
function fixRoute(P){ var gave={}; fixRoute.hard=true;
  for(var it=0;it<6;it++){ var sc=scanRoute(P); fixRoute.hard=sc.runs.some(function(r){ return r.hard; }); if(!sc.runs.length) return P; var changed=false;
    for(var i=sc.runs.length-1;i>=0;i--){ var r=sc.runs[i], q0=ptAt(P,sc.c,r.s0), key=Math.round(q0[0])+','+Math.round(q0[1]); if(gave[key]) continue; var O=null;
      if(!r.hard&&!r.m){ O=nudgeRun(P,sc.c,sc.L,r); }
      if(!O){ var aS=Math.max(0,r.s0-3), bS=Math.min(sc.L,r.s1+3), pa=ptAt(P,sc.c,aS), pb=ptAt(P,sc.c,bS), det=planLocal(pa,pb);
        if(det&&det.length>1){ var Q=sliceRoute(P,sc.c,0,aS); det.forEach(function(q,ix){ if(ix>0) Q.push(q); }); if(badAt(pb[0],pb[1])<2) Q.push(pb); var tail=sliceRoute(P,sc.c,bS,sc.L); for(var j=1;j<tail.length;j++) Q.push(tail[j]);
          O=[]; Q.forEach(function(q){ var l=O[O.length-1]; if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.05) O.push(q); }); if(O.length<2) O=null; } }
      if(O){ P=O; sc.c=cumLen(P); sc.L=sc.c[sc.c.length-1]; changed=true; } else gave[key]=1; }
    if(!changed){ return P; } }
  fixRoute.hard=!hardFree(P); return P; }
/* ── 차체 폭으로 다시 본다: 가운데 선만 비면 되는 게 아니라 옆구리·모서리도 나무·기둥·세워 둔 것에 닿지 않게, 걸리는 데서만 길을 옆으로 살짝 옮긴다(가장 덜 비키는 길을 고르는 동적 계획) ── */
var BW=.76, BO=.68, OS=.2, ON=14;
function bodyBad(x,z,s,c){ if(COL.inWater(x,z)||nearWater(x,z,.35)) return 2; for(var k=-1;k<=1;k++){ var a=x+s*BO*k, b=z+c*BO*k, q=COL.resolve(a,b,BW); if(Math.abs(q[0]-a)+Math.abs(q[1]-b)>.02) return 1; } return 0; }
function widen(P,keep){ if(!P||P.length<2) return P; var c=cumLen(P), L=c[c.length-1], n=Math.max(2,Math.ceil(L)), S=[], i, j, any=false; widen.left=0;
  for(i=0;i<=n;i++){ var s=L*i/n, q=ptAt(P,c,s), a=ptAt(P,c,Math.max(0,s-.9)), b=ptAt(P,c,Math.min(L,s+.9)), h=Math.atan2(b[0]-a[0],b[1]-a[1]), e={x:q[0],z:q[1],s:Math.sin(h),c:Math.cos(h),o:0}; e.bad=bodyBad(e.x,e.z,e.s,e.c); if(i&&!e.bad){ var hx=(S[i-1].x+e.x)/2, hz=(S[i-1].z+e.z)/2; if(bodyBad(hx,hz,e.s,e.c)===1) e.bad=1; } S.push(e); if(e.bad) any=true; }
  if(!any) return P; var M=ON*2+1;
  for(i=0;i<=n;i++){ if(!S[i].bad) continue; var i0=Math.max(0,i-9), i1=i, gap=0; for(j=i;j<=n&&gap<10;j++){ if(S[j].bad){ i1=j; gap=0; } else gap++; } i1=Math.min(n,i1+9); var N=i1-i0+1, C=new Float32Array(N*M).fill(1e9), B=new Int16Array(N*M).fill(-1);
    for(j=0;j<N;j++){ var g=S[i0+j]; for(var k=0;k<M;k++){ var o=(k-ON)*OS, w=0; if((j===0||j===N-1&&(i1<n||keep))&&k!==ON) continue; if(j===0) w=0; else { var bd=o===0?g.bad:bodyBad(g.x-g.c*o,g.z+g.s*o,g.s,g.c); w=bd===2?(o===0?200:1e6):bd?40:0; w+=Math.abs(o)*.5; } if(j===0){ C[k]=w; continue; } for(var t=Math.max(0,k-2);t<=Math.min(M-1,k+2);t++){ var v=C[(j-1)*M+t]; if(v>=1e8) continue; v+=w+(k-t)*(k-t)*.35; if(v<C[j*M+k]){ C[j*M+k]=v; B[j*M+k]=t; } } } }
    var bk=ON, bv=1e9; for(k=0;k<M;k++) if(C[(N-1)*M+k]<bv){ bv=C[(N-1)*M+k]; bk=k; } for(j=N-1;j>=0&&bk>=0;j--){ g=S[i0+j]; g.o=(bk-ON)*OS; bk=B[j*M+bk]; } i=i1; }
  var Q=[]; for(i=0;i<=n;i++){ g=S[i]; Q.push([g.x-g.c*g.o,g.z+g.s*g.o]); } /* 꺾임을 한 번 고른다(비키는 곳만) */ for(i=1;i<n;i++) if(S[i].o||S[i-1].o||S[i+1].o){ var mx=(Q[i-1][0]+Q[i+1][0]+2*Q[i][0])/4, mz=(Q[i-1][1]+Q[i+1][1]+2*Q[i][1])/4; if(!bodyBad(mx,mz,S[i].s,S[i].c)) Q[i]=[mx,mz]; }
  if(!hardFree(Q)) return P; var W=[]; for(i=0;i<Q.length;i++){ var l=W[W.length-1]; if(!l||Math.hypot(Q[i][0]-l[0],Q[i][1]-l[1])>.05) W.push(Q[i]); if(S[i].bad&&bodyBad(Q[i][0],Q[i][1],S[i].s,S[i].c)) widen.left++; } return W.length>1?W:P; }
TX._widen=widen; TX._bodyBad=bodyBad;
// 검증된 경로(물 위 0). 도로 경로 → 수리 → 안 되면 격자 A* → 검증. 모두 실패하면 null(= 길이 없어요)
function planSafe(sx,sz,tx,tz,quick){ var P=null;
  try{ P=planRoad(sx,sz,tx,tz); }catch(e){ P=null; }
  if(P){ P=fixRoute(P); if(P&&P.length>1&&!fixRoute.hard) return P; }
  if(isPocket(tx,tz)) return null;
  P=plan(sx,sz,tx,tz,quick?1:3); if(P){ P=fixRoute(P); if(P&&P.length>1&&!fixRoute.hard) return P; }
  return null; }
// 목적지 스냅이 물 건너편/막힌 쪽일 수 있으므로 길이 없으면 근처 다른 빈 땅 몇 곳으로 다시 시도한다
function altSpots(d,n){ var ok=function(x,z){ if(COL.inWater(x,z)) return false; var q=COL.resolve(x,z,0.9); return Math.abs(q[0]-x)+Math.abs(q[1]-z)<0.02; }, c=[], out=[];
  for(var r=4;r<=30;r+=4) for(var k=0;k<16;k++){ var a=k/16*PI*2+r*0.3, x=d.sx+Math.cos(a)*r, z=d.sz+Math.sin(a)*r; if(ok(x,z)) c.push([x,z,Math.hypot(x-d.x,z-d.z)]); }
  c.sort(function(p,q){ return p[2]-q[2]; });
  c.forEach(function(q){ if(out.length>=n) return; if(Math.hypot(q[0]-d.sx,q[1]-d.sz)<5) return; for(var i=0;i<out.length;i++) if(Math.hypot(q[0]-out[i][0],q[1]-out[i][1])<8) return; out.push(q); });
  return out; }
// 문 앞으로 갈 길이 전혀 없을 때(수상 가옥·섬): 갈 수 있는 가장 가까운 마른 땅(부두·해안)까지만 간다
function planApprox(sx,sz,d){ var G=mkGrid(2,0.9), s=nearestOpen(G,sx,sz,10); if(!s) return null;
  if(LF&&LF.sx===sx&&LF.sz===sz&&LF.fail.bh<=90){ var pa=[]; for(var k2=LF.fail.bk;k2>=0;k2=LF.fail.par[k2]) pa.push([G.x0+((k2/G.nz)|0)*G.step,G.z0+(k2%G.nz)*G.step]); pa.reverse(); if(pa.length>1){ pa[0]=[sx,sz]; var Pa=smooth(pa,0.84); Pa=fixRoute(Pa); if(Pa&&Pa.length>1&&!fixRoute.hard){ Pa.approx=1; return Pa; } } } var t=[Math.round((d.sx-G.x0)/G.step),Math.round((d.sz-G.z0)/G.step)];
  G.approx=90; var Q=null; try{ Q=searchV(G,s,t,null,200000); }finally{ G.approx=0; } if(!Q||Q.length<2) return null; Q[0]=[sx,sz]; var P=smooth(Q,0.84); P=fixRoute(P); if(!P||P.length<2||fixRoute.hard) return null; P.approx=1; return P; }
function planDest(sx,sz,d){ try{ var P=planDest0(sx,sz,d); if(P){ var ap=P.approx; P=widen(P); P=widen(P); if(ap) P.approx=ap; } return P; }finally{ PD_T0=0; LF=null; } }
function planDest0(sx,sz,d){ PD_T0=performance.now(); LF=null; var P=planSafe(sx,sz,d.sx,d.sz); if(P) return P;
  if(isPocket(d.sx,d.sz)){ var pk=POCK['set'+Math.round(d.sx)+','+Math.round(d.sz)]||{}, GP=mkGrid(2,0.9), cand=[];
    for(var r=6;r<=80;r+=4) for(var k=0;k<20;k++){ var a=k/20*PI*2, x=d.sx+Math.cos(a)*r, z=d.sz+Math.sin(a)*r, ci=Math.round((x-GP.x0)/2), cj=Math.round((z-GP.z0)/2); if(!cellOpen(GP,ci,cj)||pk[ci*GP.nz+cj]) continue; cand.push([x,z,Math.hypot(x-d.sx,z-d.sz)]); }
    cand.sort(function(p,q){ return p[2]-q[2]; });
    var tried=[]; for(var ii=0;ii<cand.length&&tried.length<3;ii++){ var cc=cand[ii], near=false; for(var jj=0;jj<tried.length;jj++) if(Math.hypot(cc[0]-tried[jj][0],cc[1]-tried[jj][1])<10) near=true; if(near) continue; tried.push(cc); P=planSafe(sx,sz,cc[0],cc[1],true); if(P){ P.approx=1; return P; } }
    return null; }
  var alts=altSpots(d,2); for(var i=0;i<alts.length;i++){ if(LF){ var G2=LF.G, ci=Math.round((alts[i][0]-G2.x0)/G2.step), cj=Math.round((alts[i][1]-G2.z0)/G2.step), kk=ci*G2.nz+cj; if(ci<0||cj<0||ci>=G2.nx||cj>=G2.nz||!LF.fail.closed[kk]) continue; } P=planSafe(sx,sz,alts[i][0],alts[i][1],true); if(P) return P; }
  return planApprox(sx,sz,d); }
/* 가로수·전봇대는 가까이 가야 심어진다(roadside.js) → 달리면서 45m 앞까지 새로 생긴 것이 없는지 보고, 걸리면 그 앞부터만 길을 고친다 */
function lookTrees(){ var f=J.fol, a, b; if(J.wc==null) J.wc=J.s+4; b=Math.min(f.L,J.s+48+J.v*.5); if(J.wc>=b) return; var bad=false; for(a=J.wc;a<=b;a+=1){ var q=f.at(a); if(bodyBad(q[0],q[1],Math.sin(q[2]),Math.cos(q[2]))===1){ bad=true; break; } } if(!bad){ J.wc=b+.01; f.at(J.s); return; }
  J.wc=a+1; if(J.stop!=null) return; var P=J.route, c=cumLen(P), L=c[c.length-1], s0=Math.min(L,Math.max(J.s+3,a-22)), s1=Math.min(L,a+40); if(s1-s0<2) return; var Q=sliceRoute(P,c,0,s0), W=widen(sliceRoute(P,c,s0,s1),s1<L-.01), T0=sliceRoute(P,c,s1,L), R=[]; J.fix=(J.fix||0)+1;
  Q.concat(W,T0).forEach(function(q){ var l=R[R.length-1]; if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>.05) R.push(q); }); if(R.length<2) return; R.approx=P.approx; J.route=R; J.fol=mkFollower(R); J.wc=Math.min(a+14,J.fol.L); }
function mkFollower(P){ var cum=[0]; for(var i=1;i<P.length;i++) cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])); var L=cum[cum.length-1], seg=0;
  return { L:L, at:function(s){ s=clamp(s,0,L); while(seg>0&&cum[seg]>s) seg--; while(seg<P.length-2&&cum[seg+1]<s) seg++; var a=P[seg], b=P[seg+1]||a, d=cum[seg+1]-cum[seg]||1, f=(s-cum[seg])/d; return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,Math.atan2(b[0]-a[0],b[1]-a[1])]; } }; }

/* ───────────────── 택시 모델 ───────────────── */
var ST={ root:null, wheels:[], fronts:[], driver:null, sign:null, x:0,z:0,h:0,spin:0,speed:0, built:false };
function build(){ if(ST.built) return; ST.built=true; var G=G3, M=function(c,o){ var m=G.mat(c,o); return m; };
  var root=new T.Group(); root.name='taxi'; var body=new T.Group(); root.add(body); ST.body=body;
  if(window.CARMODEL&&CARMODEL.mine){ var MD=CARMODEL.mine(body,0xd9781e); ST.real=true; ST.hl=MD.headMat; ST.tl=MD.tail; MD.wheels.forEach(function(w){ ST.wheels.push(w); }); MD.pivots.forEach(function(p){ ST.fronts.push(p); });
    var sc0=document.createElement('canvas'); sc0.width=128; sc0.height=40; var g0=sc0.getContext('2d'); g0.fillStyle='#fff8d0'; g0.fillRect(0,0,128,40); g0.fillStyle='#1a1a1a'; g0.font='800 28px system-ui,sans-serif'; g0.textAlign='center'; g0.textBaseline='middle'; g0.fillText('TAXI',64,22); var sm=new T.MeshBasicMaterial({map:new T.CanvasTexture(sc0)}), si=new T.Mesh(new T.BoxGeometry(.36,.10,.13),[M(0xfff8d0),M(0xfff8d0),M(0xfff8d0),M(0xfff8d0),sm,sm]); si.position.set(0,1.195,.08); body.add(si); ST.sign=si;
    var d0=new T.Group(); d0.position.set(.265,.36,.03); body.add(d0); ST.driver=d0; var uni0=M(0x2c3a5a), sk0=M(0xf0c8a0), blk=M(0x232326); function ad(g,m,x,y,z,sx,sy,sz){ var q=new T.Mesh(g,m); q.position.set(x,y,z); if(sx) q.scale.set(sx,sy,sz); d0.add(q); return q; } ad(new T.SphereGeometry(.15,14,12),uni0,0,.18,0,1.05,1.35,.8); ad(new T.SphereGeometry(.125,16,12),sk0,0,.48,.01); ad(new T.CylinderGeometry(.125,.135,.06,16),blk,0,.585,0); ad(new T.BoxGeometry(.18,.014,.09),blk,0,.558,.13); [-.042,.042].forEach(function(x){ ad(new T.SphereGeometry(.014,6,6),M(0x111111),x,.49,.13); }); [-1,1].forEach(function(e){ var am=ad(new T.CylinderGeometry(.03,.034,.30,8),uni0,e*.12,.27,.18); am.rotation.x=1.25; if(e<0) ST.arm=am; });
    var s0=new T.Mesh(new T.PlaneGeometry(1.5,2.75),MD.shadow); s0.rotation.x=-PI/2; s0.position.y=.03; root.add(s0); SC=1; root.visible=false; G.scene.add(root); ST.root=root; return; }
  function box(w,h,d,c,x,y,z,o){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),M(c,o)); m.position.set(x,y,z); body.add(m); return m; }
  var Y=0xf4c20d, K=0x232326;
  box(1.36,0.42,2.1,Y,0,0.42,0); box(1.2,0.12,1.9,0xe0ae08,0,0.68,0);                // 차체
  box(1.44,0.1,0.16,K,0,0.45,1.06); box(1.44,0.1,0.16,K,0,0.45,-1.06);               // 범퍼
  var sd=[]; for(var s=-1;s<=1;s+=2) for(var i=0;i<6;i++) box(0.04,0.09,0.2,i%2?0xf4f4f0:K,s*0.69,0.5,-0.9+i*0.34);   // 체크 띠
  box(1.16,0.46,1.12,Y,0,0.96,-0.1); box(1.0,0.34,1.0,0xb9dcec,0,0.97,-0.1,{transparent:true,opacity:0.42});              // 캐빈 + 유리
  [-1,1].forEach(function(sx){ [-1,1].forEach(function(sz){ box(0.07,0.5,0.07,Y,sx*0.56,0.96,-0.1+sz*0.5); }); });
  var roof=box(1.26,0.06,1.2,Y,0,1.23,-0.1);                                           // 지붕
  var sc=document.createElement('canvas'); sc.width=128; sc.height=44; var g=sc.getContext('2d'); g.fillStyle='#fff8d0'; g.fillRect(0,0,128,44); g.strokeStyle='#222'; g.lineWidth=4; g.strokeRect(2,2,124,40); g.fillStyle='#222'; g.font='bold 26px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('TAXI',64,24);
  var signM=new T.MeshBasicMaterial({map:new T.CanvasTexture(sc)}); var sign=new T.Mesh(new T.BoxGeometry(0.5,0.17,0.2),[signM,signM,M(0xfff8d0),M(0xfff8d0),signM,signM]); sign.position.set(0,1.37,-0.1); body.add(sign); ST.sign=sign;
  // 헤드·테일라이트
  var hl=M(0xfff6d0,{roughness:0.3}); hl.emissive=new T.Color(0xfff0b0); hl.emissiveIntensity=0.3; ST.hl=hl; var tl=M(0xd8302a); tl.emissive=new T.Color(0xff2a20); tl.emissiveIntensity=0.3; ST.tl=tl;
  [-0.46,0.46].forEach(function(x){ var a=new T.Mesh(new T.SphereGeometry(0.1,10,8),hl); a.position.set(x,0.55,1.08); a.scale.z=0.6; body.add(a); var b=new T.Mesh(new T.BoxGeometry(0.22,0.1,0.05),tl); b.position.set(x,0.58,-1.07); body.add(b); });
  // 번호판
  box(0.46,0.14,0.02,0xf6f6f0,0,0.38,-1.12);
  // 기사님 (운전석: 로컬 +x 왼쪽 앞)
  var dr=new T.Group(); dr.position.set(0.32,0.82,0.28); body.add(dr); ST.driver=dr;
  var skin=M(0xf0c8a0), uni=M(0x2c3a5a), cap=M(0x232326);
  var tor=new T.Mesh(new T.SphereGeometry(0.17,12,10),uni); tor.scale.set(1,1.2,0.85); tor.position.y=0.18; dr.add(tor);
  var hd=new T.Mesh(new T.SphereGeometry(0.15,14,12),skin); hd.position.y=0.5; dr.add(hd);
  var cp=new T.Mesh(new T.CylinderGeometry(0.15,0.17,0.08,14),cap); cp.position.y=0.62; dr.add(cp); var br=new T.Mesh(new T.BoxGeometry(0.2,0.02,0.12),cap); br.position.set(0,0.6,0.14); dr.add(br);
  [-0.05,0.05].forEach(function(x){ var e=new T.Mesh(new T.SphereGeometry(0.018,6,6),M(0x111111)); e.position.set(x,0.51,0.14); dr.add(e); });
  var arm=new T.Mesh(new T.CylinderGeometry(0.035,0.04,0.28,8),uni); arm.position.set(-0.12,0.22,0.17); arm.rotation.x=-1.0; dr.add(arm); ST.arm=arm;
  var wheel=new T.Mesh(new T.TorusGeometry(0.1,0.018,6,14),M(0x1a1a1a)); wheel.position.set(0.32,0.78,0.52); wheel.rotation.x=-0.6; body.add(wheel);
  // 바퀴
  [[-0.7,0.7,true],[0.7,0.7,true],[-0.7,-0.7,false],[0.7,-0.7,false]].forEach(function(w){ var piv=new T.Group(); piv.position.set(w[0],0.26,w[1]); var t=new T.Mesh(new T.CylinderGeometry(0.26,0.26,0.2,16),M(0x242428)); t.rotation.z=PI/2; var hub=new T.Mesh(new T.CylinderGeometry(0.14,0.14,0.22,10),M(0xcfcfc8)); hub.rotation.z=PI/2; var wg=new T.Group(); wg.add(t); wg.add(hub); var sp=new T.Mesh(new T.BoxGeometry(0.24,0.05,0.28),M(0x8a8a86)); wg.add(sp); piv.add(wg); body.add(piv); ST.wheels.push(wg); if(w[2]) ST.fronts.push(piv); });
  // 그림자
  var c2=document.createElement('canvas'); c2.width=c2.height=64; var g2=c2.getContext('2d'); var gr=g2.createRadialGradient(32,32,2,32,32,32); gr.addColorStop(0,'rgba(0,0,0,0.5)'); gr.addColorStop(1,'rgba(0,0,0,0)'); g2.fillStyle=gr; g2.fillRect(0,0,64,64);
  var sh=new T.Mesh(new T.PlaneGeometry(2.1,3.0),G.curveMat(new T.MeshBasicMaterial({map:new T.CanvasTexture(c2),transparent:true,depthWrite:false}))); sh.rotation.x=-PI/2; sh.position.y=0.03; root.add(sh);
  root.scale.setScalar(SC); root.visible=false; G.scene.add(root); ST.root=root; }
function place(x,z,h,moving){ ST.x=x; ST.z=z; ST.h=h; var r=ST.root, y=gy(x,z), now=performance.now(), dt=Math.min(.1,(now-(ST._pt||0))/1000); ST._pt=now; if(window.DRIVE&&dt<.1) y=DRIVE.ride(ST,x,z,h,dt); else { ST.gy=y; ST.sp=0; } r.position.set(x,y,z); r.rotation.order='YXZ'; r.rotation.y=h; r.rotation.x=ST.sp||0; }
function toWorld(lx,lz){ var s=Math.sin(ST.h), c=Math.cos(ST.h); return [ST.x+lx*c+lz*s, ST.z-lx*s+lz*c]; }
function setSeats(P,M3,D3){ var by=ST.gy!=null?ST.gy:gy(ST.x,ST.z); if(ST.real){ [[P,.26,.165,-.46,.80],[M3,-.26,.165,-.46,.80],[D3,-.265,.375,.02,.62]].forEach(function(q){ var b=toWorld(q[1],q[3]); q[0].seat={x:b[0],y:q[2]+by,z:b[1],h:ST.h,k:'car',s:q[4]}; q[0].px=b[0]; q[0].pz=b[1]; }); return; } var a=toWorld(0.34*SC*1.35,-0.38*SC*1.35); P.seat={x:a[0],y:0.2*SC+by+0.12,z:a[1],h:ST.h}; P.px=a[0]; P.pz=a[1];
  a=toWorld(-0.34*SC*1.35,-0.38*SC*1.35); M3.seat={x:a[0],y:0.2*SC+by+0.12,z:a[1],h:ST.h}; M3.px=a[0]; M3.pz=a[1];
  a=toWorld(0,-0.72*SC*1.35); D3.seat={x:a[0],y:0.5*SC+by,z:a[1],h:ST.h}; D3.px=a[0]; D3.pz=a[1]; }
function animateCar(dt,moved,steer){ ST.spin+=moved/0.26; for(var i=0;i<ST.wheels.length;i++) ST.wheels[i].rotation.x=ST.spin; for(i=0;i<ST.fronts.length;i++) ST.fronts[i].rotation.y=steer; ST.body.rotation.z+=(clamp(-steer*ST.speed*0.01,-0.06,0.06)-ST.body.rotation.z)*Math.min(1,dt*6); ST.body.position.y=Math.sin(performance.now()*0.018)*0.01*Math.min(1,ST.speed/6); }

/* ───────────────── 목적지 목록 ───────────────── */
var CHO=['ㄱ','ㄱ','ㄴ','ㄷ','ㄷ','ㄹ','ㅁ','ㅂ','ㅂ','ㅅ','ㅅ','ㅇ','ㅈ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
var EMO=/[\u{1F000}-\u{1FFFF}☀-➿️‍]/gu;
function chosung(name){ var c=name.charCodeAt(0)-0xAC00; if(c>=0&&c<11172) return CHO[Math.floor(c/588)]; return '기타'; }
/* 액티비티 분류 기준 — 이 한 곳에서만 정한다.
 *  · 새 체험(act_*.js)은 ACT.define 의 kind(air|sea|track)로 자동 분류되고, ACT.stop 으로 만든 탑승장(T2.spot id 'ax_<id>_N')이 런타임에 목록으로 들어온다(좌표 하드코딩 없음).
 *  · 기존 체험은 T2.spot id → [그룹, 이모지, 이름] 표(legacy). 건물 항목은 bld(활동으로 이동) / absorb(탑승장과 겹쳐 장소 탭에서만 뺌). */
var TA=window.TAXI_ACT=window.TAXI_ACT||{
  groups:[['air','🎈 하늘'],['sea','🌊 물'],['track','🚝 궤도·코스'],['job','🚗 일·운전'],['etc','🎠 기타']],
  kindGroup:{air:'air',sea:'sea',track:'track',job:'job'},
  legacy:{ cruise:['sea','🛳️','낭만 크루즈 (여수)'], bigoCruise:['sea','🌃','빅오 야간 유람선'], hg_cruise:['sea','🚢','한강 유람선'], swan:['sea','🦢','백조 오리배'], wd_boat:['sea','⛵','항구 요트 (동쪽 대평원)'],
    train:['track','🚂','동백열차'], luge:['track','🛷','산악 루지'], zip:['track','🧗','산 짚라인 (정상→계곡)'], wd_race:['etc','🏇','경마 코스'], bike:['etc','🚲','호수 둘레길 자전거'] },
  bld:{ dx_cablecar:['track','🚠'], hg_kayak:['sea','🛶'], dx_skirent:['etc','⛷️'] },
  absorb:{ balloon:1, yeosu_cable:1, dongtan_duck:1 } };
function stripE(s){ return String(s||'').replace(EMO,'').replace(/\s+/g,' ').trim(); }
// 도착 지점이 물·고체 안이면 가장 가까운 빈 자리로 옮긴다(문 앞에서 멀지 않게)
function snapDest(d){ var ok=function(x,z){ if(COL.inWater(x,z)) return false; var q=COL.resolve(x,z,0.9); return Math.abs(q[0]-x)+Math.abs(q[1]-z)<0.02; };
  if(ok(d.sx,d.sz)) return; var best=null, bd=1e9; for(var r=1;r<=14&&!best;r+=1){ for(var k=0;k<24;k++){ var a=k/24*PI*2, x=d.sx+Math.cos(a)*r, z=d.sz+Math.sin(a)*r; if(!ok(x,z)) continue; var dd=Math.hypot(x-d.x,z-d.z); if(dd<bd){ bd=dd; best=[x,z]; } } }
  if(best){ d.sx=best[0]; d.sz=best[1]; d.moved=1; } }
function bldDest(b){ if(!b||!b.name||!isFinite(b.x)||!isFinite(b.z)) return null; var nm=stripE(b.name); if(!nm) return null; var dx=b.door?b.door.x:b.x, dz=b.door?b.door.z:b.z-(b.hd||2)-1; var vx=dx-b.x, vz=dz-b.z, vl=Math.hypot(vx,vz)||1; return {name:nm,x:b.x,z:b.z,sx:dx+vx/vl*3.2,sz:dz+vz/vl*3.2,id:b.id}; }
function destinations(){ var out=[];
  (window.BLD_REG||[]).forEach(function(b){ if(b&&(TA.bld[b.id]||TA.absorb[b.id])) return; var d=bldDest(b); if(d) out.push(d); });
  (window.LM_PINS||[]).forEach(function(p){ var nm=stripE(p[0]); if(nm) out.push({name:nm,x:p[1],z:p[2],sx:p[1],sz:p[2]-9,id:'lm'}); });
  out.forEach(snapDest);
  out.forEach(function(d){ d.cho=chosung(d.name); d.k=(d.cho==='기타'?1:0); });
  out.sort(function(a,b){ return a.k-b.k||a.name.localeCompare(b.name,'ko')||a.x-b.x; });
  return out; }
// 액티비티 목록: 지금 월드에 실제로 있는 탑승장·체험장만(준비 안 된 것은 빠지고 pending 으로 표시)
function activities(){ var out=[], seen={}, cnt={}, st=(window.RIDE&&RIDE.stops)||[], i;
  function add(g,e,name,x,z,id){ if(!isFinite(x)||!isFinite(z)) return; var k=id+'|'+Math.round(x)+'|'+Math.round(z); if(seen[k]) return; seen[k]=1; out.push({name:name,emo:e,grp:g,x:x,z:z,sx:x,sz:z,id:id,act:1}); }
  var ax=[]; for(i=0;i<st.length;i++){ var s=st[i], m=s&&typeof s.id==='string'&&/^ax_([A-Za-z0-9]+)_\d+$/.exec(s.id); if(m&&window.ACT&&ACT.defs&&ACT.defs[m[1]]){ ax.push([s,ACT.defs[m[1]]]); cnt[m[1]]=(cnt[m[1]]||0)+1; } }
  ax.forEach(function(q){ var s=q[0], d=q[1], nm=stripE(d.name); if(cnt[d.id]>1){ var lb=typeof s.label==='string'?s.label:'', pm=/\(([^)]*)\)/.exec(lb); nm+=' · '+(pm?stripE(pm[1]):stripE(lb).replace(/\s*타기$/,'')); } add(TA.kindGroup[d.kind]||'etc',d.emoji||'🎫',nm,s.x,s.z,'ax_'+d.id); });
  for(i=0;i<st.length;i++){ var sp=st[i], lg=sp&&TA.legacy[sp.id]; if(lg) add(lg[0],lg[1],lg[2],sp.x,sp.z,sp.id); }
  if(window.BALLOON&&BALLOON.pad){ var bd=window.ACT&&ACT.defs&&ACT.defs.balloon; add('air',(bd&&bd.emoji)||'🎈',stripE(bd?bd.name:'열기구 하늘 여행'),BALLOON.pad.x,BALLOON.pad.z,'ax_balloon'); }
  if(window.CABLE&&CABLE.stops&&CABLE.stops.length>1){ add('track','🚠','해상케이블카 · 돌산 승강장',CABLE.stops[0].x,CABLE.stops[0].z,'cable0'); add('track','🚠','해상케이블카 · 오동도 승강장',CABLE.stops[1].x,CABLE.stops[1].z,'cable1'); }
  if(window.BOAT&&BOAT.dock) add('sea','🚤','여수 보트 (부두)',BOAT.dock.x,BOAT.dock.z,'yeosu_boat');
  (window.BLD_REG||[]).forEach(function(b){ var t=b&&TA.bld[b.id]; if(!t) return; var d=bldDest(b); if(!d) return; d.emo=t[1]; d.grp=t[0]; d.act=1; out.push(d); });
  out.forEach(snapDest);
  var gi={}; TA.groups.forEach(function(g,k){ gi[g[0]]=k; }); out.forEach(function(d){ d.gi=gi[d.grp]==null?99:gi[d.grp]; });
  out.sort(function(a,b){ return a.gi-b.gi||a.name.localeCompare(b.name,'ko'); });
  return out; }
// 아직 만들어지는 중인 액티비티가 있는가(물 지도 지연 로드 등)
function actPending(){ return !!(window.ACT&&!ACT.ready)||!window.ACT; }

/* ───────────────── UI ───────────────── */
var ui=null;
var tabNow='place';
/* 한글 찾기: 첫소리(ㅂㅇㅅ), 조합 중인 끝 글자(미용ㅅ, 바+ㄷ)도 찾는다 */
var CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JONG=['','ㄱ','ㄲ','ㄱㅅ','ㄴ','ㄴㅈ','ㄴㅎ','ㄷ','ㄹ','ㄹㄱ','ㄹㅁ','ㄹㅂ','ㄹㅅ','ㄹㅌ','ㄹㅍ','ㄹㅎ','ㅁ','ㅂ','ㅂㅅ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
function cho1(c){ var k=c.charCodeAt(0)-0xac00; return k<0||k>11171?c:CHO[Math.floor(k/588)]; }
function hit(name,f){ if(!f) return true; name=name.replace(/\s/g,'').toLowerCase(); f=f.toLowerCase(); if(name.indexOf(f)>=0) return true; if(/^[ㄱ-ㅎ]+$/.test(f)) return name.split('').map(cho1).join('').indexOf(f)>=0;
  var l=f.slice(-1), h=f.slice(0,-1), c='', k=l.charCodeAt(0)-0xac00; if(/[ㄱ-ㅎ]/.test(l)) c=l; else if(k>=0&&k<=11171&&k%28){ var j=JONG[k%28]; c=j.slice(-1); h+=String.fromCharCode(0xac00+k-k%28+(j.length>1?JONG.indexOf(j[0]):0)); } if(!c) return false;
  for(var i=name.indexOf(h);i>=0;i=name.indexOf(h,i+1)){ var n=name[i+h.length]; if(n&&cho1(n)===c) return true; } return false; }
TX.hit=hit;
function openList(){ if(!canCall()) return; try{ if(window.T2&&T2.anyModal&&T2.anyModal()){ toast('🚕 열려 있는 창을 먼저 닫아 주세요'); return; } }catch(e){} closeList(); var P=G3.state().P, D=destinations(), A=activities();
  var o=document.createElement('div'); o.id='taxiList'; o.style.cssText='position:fixed;inset:0;z-index:80;background:rgba(20,24,34,.55);display:flex;align-items:flex-end;justify-content:center;font-family:system-ui,"Noto Sans KR",sans-serif';
  var card=document.createElement('div'); card.style.cssText='width:min(560px,100%);height:82vh;background:#fffaf0;border-radius:22px 22px 0 0;display:flex;flex-direction:column;box-shadow:0 -6px 30px rgba(0,0,0,.35);overflow:hidden';
  var hd=document.createElement('div'); hd.style.cssText='padding:14px 16px 8px;display:flex;align-items:center;gap:8px'; hd.innerHTML='<div style="font:900 18px system-ui;flex:1;color:#5a3a10">🚕 어디로 갈까요?</div>';
  var x=document.createElement('button'); x.textContent='✕'; x.setAttribute('aria-label','닫기'); x.style.cssText='border:0;background:#eadfc8;border-radius:50%;width:44px;height:44px;font:900 18px system-ui;color:#5a3a10;flex:none'; x.onclick=closeList; hd.appendChild(x);
  var tabs=document.createElement('div'); tabs.style.cssText='display:flex;gap:8px;padding:0 16px 8px;flex:none'; var tbs={};
  [['place','📍 장소'],['act','🎡 액티비티']].forEach(function(t){ var b=document.createElement('button'); b.textContent=t[1]; b.style.cssText='flex:1;min-height:44px;border:0;border-radius:14px;font:900 15px system-ui;cursor:pointer'; b.onclick=function(){ if(t[0]==='act'){ A=activities(); } tabNow=t[0]; q.value=''; render(''); list.scrollTop=0; }; tabs.appendChild(b); tbs[t[0]]=b; });
  var q=document.createElement('input'); q.style.cssText='margin:0 16px 8px;padding:10px 14px;border:2px solid #f0d9a8;border-radius:14px;font:700 15px system-ui;outline:none;background:#fff;min-height:44px;box-sizing:border-box;width:calc(100% - 32px)';
  var bar=document.createElement('div'); bar.style.cssText='display:flex;gap:6px;overflow-x:auto;padding:0 16px 8px;flex:none';
  var list=document.createElement('div'); list.style.cssText='flex:1;overflow-y:auto;padding:0 12px 18px;-webkit-overflow-scrolling:touch';
  var mrow=document.createElement('div'); mrow.style.cssText='display:flex;align-items:center;gap:8px;padding:0 16px 8px;font:800 12px system-ui;color:#8a6a30'; mrow.appendChild(document.createTextNode('주행 속도')); mrow.appendChild(modeBar()); card.className='txcard'; tabs.className=mrow.className=bar.className='txhide'; if(!document.getElementById('txcss')){ var sty=document.createElement('style'); sty.id='txcss'; sty.textContent='@media (max-height:500px) and (max-width:560px){.txcard{height:97vh!important}.txcard .txhide{display:none!important}}'; /* 키보드가 올라오면 결과 목록에 자리를 준다 */ document.head.appendChild(sty); } card.appendChild(hd); card.appendChild(tabs); card.appendChild(mrow); card.appendChild(q); card.appendChild(bar); card.appendChild(list); o.appendChild(card); document.body.appendChild(o); ui=o; refreshModeBtns();
  ['pointerdown','touchstart','mousedown','click'].forEach(function(ev){ o.addEventListener(ev,function(e){ e.stopPropagation(); }); });
  o.addEventListener('click',function(e){ if(e.target===o) closeList(); });
  var heads={};
  function fmt(d){ var dist=Math.round(Math.hypot(d.sx-P.px,d.sz-P.pz)); return dist>=1000?(dist/1000).toFixed(1)+'km':dist+'m'; }
  function head(txt,key,groups,color){ var h=document.createElement('div'); h.textContent=txt; h.style.cssText='position:sticky;top:0;background:#fffaf0;padding:8px 6px 4px;font:900 14px system-ui;color:'+(color||'#c08a2a')+';border-bottom:2px solid #f6e6c0'; list.appendChild(h); heads[key]=h; groups.push([key,txt]); }
  function row(d){ var r=document.createElement('button'); r.style.cssText='display:flex;width:100%;min-height:44px;align-items:center;justify-content:space-between;gap:8px;border:0;background:transparent;padding:11px 8px;border-bottom:1px solid #f4ead4;font:800 15px system-ui;color:#3a2a10;text-align:left;content-visibility:auto;contain-intrinsic-size:44px';
    var l=document.createElement('span'); l.textContent=(d.emo?d.emo+' ':'')+d.name; var m=document.createElement('span'); m.textContent=fmt(d); m.style.cssText='font:700 12px system-ui;color:#a89878;white-space:nowrap'; r.appendChild(l); r.appendChild(m); r.onclick=function(){ closeList(); TX.call(d); }; list.appendChild(r); }
  function render(filter){ list.innerHTML=''; bar.innerHTML=''; heads={}; var f=(filter||'').replace(/\s/g,''), last=null, n=0, groups=[], isAct=tabNow==='act';
    Object.keys(tbs).forEach(function(k){ var on=k===tabNow; tbs[k].style.background=on?'#f4c20d':'#eadfc8'; tbs[k].style.color='#3a2a10'; tbs[k].setAttribute('aria-pressed',on?'true':'false'); });
    q.placeholder=isAct?'액티비티 이름 검색':'건물 이름 검색';
    if(!isAct){ D.forEach(function(d){ if(!hit(d.name,f)) return; n++; if(d.cho!==last){ last=d.cho; head(d.cho,d.cho,groups); } row(d); }); }
    else { var gname={}; TA.groups.forEach(function(g){ gname[g[0]]=g[1]; }); var arr=A.filter(function(d){ return hit(d.name+gname[d.grp],f); });
      arr.forEach(function(d){ d._d=Math.hypot(d.sx-P.px,d.sz-P.pz); }); arr.sort(function(a,b){ return a.gi-b.gi||a._d-b._d; });
      arr.forEach(function(d){ n++; if(d.grp!==last){ last=d.grp; head(gname[d.grp]||'🎠 기타',d.grp,groups,'#2a7ac0'); } row(d); });
      if(actPending()){ var pn=document.createElement('div'); pn.textContent='🛠️ 일부 액티비티(하늘·물)는 아직 준비 중이에요. 잠시 뒤 이 탭을 다시 열면 나타나요'; pn.style.cssText='margin:12px 6px;padding:10px 12px;border-radius:12px;background:#eef6fb;color:#4a7a9a;font:700 13px system-ui;line-height:1.4'; list.appendChild(pn); } }
    if(!n&&!(isAct&&actPending())){ var em=document.createElement('div'); em.textContent=isAct?'갈 수 있는 액티비티가 없어요':'검색 결과가 없어요'; em.style.cssText='padding:30px;text-align:center;color:#a89878;font:700 14px system-ui'; list.appendChild(em); }
    groups.forEach(function(c){ var b=document.createElement('button'); b.textContent=c[1].replace(/^\S+\s/,function(m){ return isAct?m:''; }); b.style.cssText='flex:none;min-height:44px;border:0;border-radius:14px;padding:6px 13px;background:'+(isAct?'#dcecf8':'#ffe9c4')+';color:#5a3a10;font:900 13px system-ui'; b.onclick=function(){ var h=heads[c[0]]; if(h) list.scrollTop=h.offsetTop-4; }; bar.appendChild(b); }); }
  render(''); q.addEventListener('input',function(){ render(q.value); list.scrollTop=0; }); }
function closeList(){ if(ui&&ui.parentNode) ui.parentNode.removeChild(ui); ui=null; }

var SPD={slow:{m:0.55,t:'🐢 느리게'},normal:{m:1.0,t:'🚕 보통'},fast:{m:1.7,t:'🚀 빠르게'}};
TX.mode=(function(){ try{ var m=localStorage.getItem('taxi_speed'); return SPD[m]?m:'normal'; }catch(e){ return 'normal'; } })();
TX.setMode=function(m){ if(!SPD[m]) return; TX.mode=m; try{ localStorage.setItem('taxi_speed',m); }catch(e){} refreshModeBtns(); };
function modeBar(){ var d=document.createElement('div'); d.className='txModes'; d.style.cssText='display:flex;gap:5px'; Object.keys(SPD).forEach(function(k){ var b=document.createElement('button'); b.dataset.m=k; b.textContent=SPD[k].t; b.style.cssText='border:0;border-radius:12px;padding:5px 9px;font:900 12px system-ui;cursor:pointer'; b.onclick=function(e){ e.stopPropagation(); TX.setMode(k); }; d.appendChild(b); }); return d; }
function refreshModeBtns(){ [].forEach.call(document.querySelectorAll('.txModes button'),function(b){ var on=b.dataset.m===TX.mode; b.style.background=on?'#f4c20d':'#eadfc8'; b.style.color='#3a2a10'; }); }
var badge=null;
function showBadge(txt,cancelable){ if(!badge){ badge=document.createElement('div'); badge.id='taxiBadge'; badge.style.cssText='position:fixed;left:50%;top:max(70px,env(safe-area-inset-top,0px) + 60px);transform:translateX(-50%);z-index:70;background:rgba(36,30,18,.82);color:#ffe9a8;padding:9px 16px;border-radius:22px;font:800 14px system-ui,"Noto Sans KR",sans-serif;display:flex;gap:10px;align-items:center;box-shadow:0 3px 12px rgba(0,0,0,.3)'; badge.innerHTML='<span id="txMsg"></span><button id="txCancel" style="border:0;border-radius:12px;padding:4px 10px;background:#f4c20d;color:#3a2a10;font:900 12px system-ui">취소</button>'; badge.appendChild(modeBar()); document.body.appendChild(badge); refreshModeBtns(); ['pointerdown','touchstart','click'].forEach(function(ev){ badge.addEventListener(ev,function(e){ e.stopPropagation(); }); }); badge.querySelector('#txCancel').onclick=function(){ TX.cancel(); }; }
  badge.style.display='flex'; badge.querySelector('#txMsg').textContent=txt; badge.querySelector('#txCancel').style.display=cancelable?'':'none'; }
function hideBadge(){ if(badge) badge.style.display='none'; }

/* ───────────────── 진행 ───────────────── */
var J=null;   // 진행 중 여정
function busyReason(){ if(!window.G3) return '준비 중'; if(G3.state().MODE!=='hub') return '마을에서만 부를 수 있어요'; if(window.ONISLE&&ONISLE()) return '섬까지는 택시가 못 와요. ⛵ 마을행 보트를 타 주세요'; if(typeof transitioning!=='undefined'&&transitioning) return '잠깐만요, 건물에 들어가는 중이에요'; if(window.ACT&&ACT.riding&&!(window.SIT&&SIT.on)) return '탈것에서 내린 뒤에 불러주세요'; if(window.CAR&&CAR.driving) return '내 차에서 내린 뒤에 불러주세요'; if((window.RIDE&&RIDE.riding)||(window.TRAFFIC&&TRAFFIC.riding)||(window.BOAT&&BOAT.riding)||(window.BALLOON&&BALLOON.riding)||(window.CABLE&&CABLE.riding)) return '탈것에서 내린 뒤에 불러주세요'; if(window.SWIM&&SWIM.on) return '물에서 나온 뒤에 불러주세요'; if(window.BUS&&BUS.riding) return '버스에서 내린 뒤에 불러주세요'; if(J&&J.state!=='leaving') return '이미 택시를 이용 중이에요'; return null; }
function canCall(){ var r=busyReason(); if(r){ toast('🚕 '+r); return false; } return true; }

TX._dests=function(){ return destinations(); }; TX._acts=function(){ return activities(); }; TX._plan=function(a,b,c,d){ return planSafe(a,b,c,d); }; TX._planDest=function(a,b,d){ return planDest(a,b,d); }; TX._pos=function(){ return {x:ST.x,z:ST.z,h:ST.h,s:J?J.state:'idle',v:ST.speed,jw:ST.jw||0,by:ST.by||0}; }; TX._viol=0; TX._qa={srch:function(sx,sz,tx,tz,lim,st,R){ var G=mkGrid(st||2,R||0.9), s=nearestOpen(G,sx,sz,10), t=nearestOpen(G,tx,tz,14); var t0=performance.now(); var P=(s&&t)?searchV(G,s,t,null,lim):null; return [P&&P.length,Math.round(performance.now()-t0),!!s,!!t,G.fail?[G.fail.exp,Math.round(G.fail.bh)]:null]; },pocket:isPocket,open:function(x,z){ var G=mkGrid(2,0.9), s=nearestOpen(G,x,z,12); return s?[G.x0+s[0]*2,G.z0+s[1]*2]:null; },scan:scanRoute,fix:fixRoute,local:planLocal,legacy:function(a,b,c,d){ return planRoad(a,b,c,d)||plan(a,b,c,d); },road:planRoad,grid:plan}; TX._grid=function(a,b,c,d){ return plan(a,b,c,d); };
TX._ahead=function(d){ if(!J||J.state!=='riding'||J.s+d>J.fol.L) return null; var q=J.fol.at(J.s+d); J.fol.at(J.s); return q; }; TX.openList=openList; TX.car=function(){ return (ST&&ST.root&&ST.root.visible&&J&&!J.legacy)?{x:ST.x,z:ST.z,h:ST.h,v:ST.speed||0}:null; };
TX.call=function(dest){ if(!canCall()) return; if(window.SIT&&SIT.on) SIT.up();   /* 앉아 있었으면 일어나서 부른다 */ build(); if(J){ J=null; TX.state='idle'; ST.root.scale.setScalar(SC); }   /* 내린 차가 떠나는 중이면 그 차를 다시 부른다 */ if(ST.adopted){ try{ TRAFFIC.release(ST.adopted); }catch(e){} ST.adopted=null; } var P=G3.state().P;
  // 5초 안에 도착하는 택시: 플레이어 근처의 도달 가능한 길 위에서 출발
  var G=mkGrid(2,0.9), s=nearestOpen(G,P.px,P.pz,12); if(!s){ toast('🚕 이 자리는 택시가 들어올 수 없어요. 길 근처에서 불러주세요'); return; }
  var back=searchV(G,s,null,function(i,j,gc){ return gc>=26&&G.z0+j*G.step>P.pz+6; },40000)||searchV(G,s,null,function(i,j,gc){ return gc>=26; },20000), approach=null, pe=[P.px,P.pz];   // 화면 앞쪽(+z)에서 오는 길을 우선
  if(!(back&&back.length>3)&&window.TRAFFIC&&TRAFFIC.nearestRoad){ var nr=TRAFFIC.nearestRoad(P.px,P.pz,null,16), ns=nr?nearestOpen(G,nr.x,nr.z,5):null;   // 선 자리가 좁은 틈이면 가까운 찻길로 온다
    if(ns){ back=searchV(G,ns,null,function(i,j,gc){ return gc>=26; },20000); pe=[G.x0+ns[0]*G.step,G.z0+ns[1]*G.step]; } }
  if(back&&back.length>3){ back.reverse(); back[back.length-1]=pe; approach=widen(smooth(back,0.84));
    // 플레이어가 좁은 둑·부두 위라 마지막 구간이 물을 건너면, 건너기 전의 마지막 마른 점에서 멈춘다
    for(var ai=1;ai<approach.length;ai++){ if(segWet(approach[ai-1],approach[ai])){ approach=approach.slice(0,ai); break; } }
    if(approach.length<2){ toast('🚕 이 자리는 택시가 들어올 수 없어요. 길 근처에서 불러주세요'); return; } }
  else { toast('🚕 이 근처는 택시가 들어올 길이 없어요. 넓은 길 근처에서 불러주세요'); return; }
  // 플레이어 2미터 앞에서 멈춤
  var f0=mkFollower(approach); var stopL=Math.max(1,f0.L-2.3), pickup=[]; (function(){ var n=Math.max(2,Math.ceil(stopL/2)); for(var i=0;i<=n;i++){ var q=f0.at(stopL*i/n); pickup.push([q[0],q[1]]); } })();
  J={dest:dest,state:'coming',t:0,pick:mkFollower(pickup),route:null,s:0,v:0,cancel:false}; TX.state='coming';
  ST.by=ST.tg=ST.jw=0; ST.blk=null; ST.rev=0; ST.adopted=null; var q0=J.pick.at(0); for(var sq=0;sq<J.pick.L-4;sq+=1){ q0=J.pick.at(sq); J.cs=sq; ST.x=q0[0]+500; ST.z=q0[1]; ST.h=q0[2]; if(!window.LOOKOUT||!LOOKOUT.empty||LOOKOUT.empty(q0[0],q0[1],q0[2])) break; } /* 다른 차 위에 나타나지 않게 */ place(q0[0],q0[1],q0[2]); ST.root.visible=true; ST.speed=0;
  toast('🚕 택시를 불렀어요! 5초 뒤에 도착해요 → '+dest.name); showBadge('🚕 택시 오는 중… 5초',true); };
TX.cancel=function(){ if(!J) return; if(J.state==='coming'||J.state==='waiting'){ end(true); toast('🚕 택시 호출을 취소했어요'); } else toast('🚕 이동 중에는 취소할 수 없어요'); };
function end(silent){ var P=G3.state().P; J=null; TX.active=false; TX.state='idle'; hideBadge(); if(ST.root) ST.root.visible=false; window.CAM_MOVE={vx:0,vz:0,ref:WALK_REF,extra:0}; }
function resolveFree(x,z,r){ var q=COL.resolve(x,z,r); return q; }
function disembark(P,M3,D3){ var tryS=[[1.25,0.15],[-1.25,0.15],[0,-1.9],[0,1.9]], pt=null;
  for(var i=0;i<tryS.length&&!pt;i++){ var w=toWorld(tryS[i][0],tryS[i][1]), q=COL.resolve(w[0],w[1],0.3); if(!COL.inWater(q[0],q[1])&&Math.hypot(q[0]-w[0],q[1]-w[1])<0.6) pt=q; }
  if(!pt){ pt=COL.resolve(ST.x+1.5,ST.z,0.3); }
  P.seat=M3.seat=D3.seat=null; P.px=pt[0]; P.pz=pt[1]; P.vx=P.vz=0; P.moving=false; M3.px=pt[0]-0.5; M3.pz=pt[1]-0.15; D3.px=pt[0]+0.4; D3.pz=pt[1]-0.5; M3.moving=D3.moving=false; P.yoff=0; }
function camMove(v,h){ window.CAM_MOVE={vx:Math.sin(h)*v,vz:Math.cos(h)*v,ref:WALK_REF,extra:1}; }

TX.drive=function(dt,P,M3,D3){ if(!J||J.state==='coming'||J.state==='waiting') return; if(dt>0.1) dt=0.1; stepJourney(dt,P,M3,D3); };
/* 도중에 내리기: 멈출 수 있는 거리 앞에서 물·다리·교차로를 피해 내릴 자리가 있는 곳에 세운다 */
TX.stopHere=function(){ if(!J||J.state!=='riding'||J.stop!=null) return false; var f=J.fol, v=J.v, s0=J.s+v*v/(2*Math.max(4,J.vbase*SPD[TX.mode].m*.6))+1.5, s, k; if(s0>=f.L-3) return false;
  for(s=s0;s<f.L-1&&s<s0+90;s+=1){ var p=f.at(s), ok=false; if(COL.inWater(p[0],p[1])) continue; var g=window.SIGNALS&&SIGNALS.ready&&SIGNALS.state(p[0],p[1],p[2]); if(g&&g[1]<5) continue;
    for(k=1;k>=-1&&!ok;k-=2){ var x=p[0]+Math.cos(p[2])*1.25*k, z=p[1]-Math.sin(p[2])*1.25*k, q=COL.resolve(x,z,.3); ok=!COL.inWater(q[0],q[1])&&Math.hypot(q[0]-x,q[1]-z)<.3&&!COL.doorAt(q[0],q[1]); } if(ok){ J.stop=s; break; } }
  toast(J.stop!=null?'🚕 기사님: 네, 저 앞에 세워 드릴게요':'🚕 기사님: 여기는 세울 데가 없어요. 조금만 더 갈게요'); return J.stop!=null; };
/* 길 위 d 앞의 자리. 옆으로 비킨 만큼(ST.by, +오른쪽)은 LOOKOUT 이 정한다 */
var AH={x:0,z:0,h:0}; function ahead(f,s){ if(s>f.L+1.4) return null; var q=f.at(s); AH.x=q[0]; AH.z=q[1]; AH.h=q[2]; return AH; }
/* 한 걸음: 다른 차에 파고들 걸음이면 딛지 않는다. 오래 물려 있으면 조금 물러난다 */
function step(f,s,ds,dt,k){ var c=ST.rev>0&&s>.5, L=window.LOOKOUT; if(c){ ds=-Math.min(s,.9*dt); ST.rev-=dt*.45; if(ST.rev<=0) ST.jw=1.3; }
  for(var t=0;t<3;t++){ var q=f.at(s+ds), h=ST.h+wrap(q[2]-ST.h)*Math.min(1,dt*k), o=ST.by||0, x=q[0]-Math.cos(q[2])*o, z=q[1]+Math.sin(q[2])*o; if(!L||!L.hit||!L.hit(ST,x,z,h)) return {p:[x,z,q[2]],h:h,ds:ds}; ds=t?0:ds*.35; }
  if(c) ST.rev=0; return {p:[ST.x,ST.z,ST.h],h:ST.h,ds:0}; }
function stepJourney(dt,P,M3,D3){
  if(J.state==='boarding'){ J.t+=dt; setSeats(P,M3,D3); if(J.t>1.1){ J.state='riding'; TX.state='riding'; J.s=0; J.v=0; } return; }
  if(J.state==='riding'){ lookTrees(); var f=J.fol, L=J.stop!=null?J.stop:f.L, dtA=Math.min(dt,0.05), moved=0;
    var vmax=J.vbase*SPD[TX.mode].m, rem=L-J.s, look=f.at(Math.min(L,J.s+5)), cur=f.at(J.s), turn=Math.abs(wrap(look[2]-cur[2])), cap=vmax*(1-0.62*Math.min(1,turn/1.1));
    var brake=Math.sqrt(2*Math.max(4,vmax*0.6)*Math.max(0,rem))+1.0, target=Math.min(vmax,cap,brake), acc=Math.max(6,vmax*.8), lk=window.LOOKOUT?LOOKOUT.taxi(ST,dt,function(d){ return ahead(f,J.s+d); },J.v,vmax,acc):Infinity; if(lk<target) target=lk;
    J.v+=clamp(target-J.v,-Math.max(10,vmax*1.2)*dt,Math.max(5,vmax*0.45)*dt); if(J.v<0.6&&rem>0.6&&lk>.6) J.v=0.6; if(J.v<0||lk<=0&&J.v<.6) J.v=0;
    var go=step(f,J.s,Math.min(L-J.s,J.v*dt),dt,7), p=go.p, hh=go.h, steerT=wrap(p[2]-ST.h); if(!go.ds&&J.v>0) J.v=0; J.s+=go.ds; moved=go.ds; ST.bt=J.v;
    place(p[0],p[1],hh); if(COL.inWater(p[0],p[1])) TX._viol++; ST.speed=J.v; animateCar(dt,moved,clamp(steerT*1.5,-0.5,0.5)); setSeats(P,M3,D3); camMove(J.v,hh); P.vx=Math.sin(hh)*J.v; P.vz=Math.cos(hh)*J.v; P.dir=P.vx>0.3?-1:(P.vx<-0.3?1:P.dir);
    if(J.stop!=null) showBadge('🚕 길가에 세우는 중…',false); else updateBadgeRide(rem);
    if(J.s>=L-0.05){ J.state='arrived'; J.t=0; ST.speed=0; J.v=0; } return; }
  if(J.state==='arrived'){ J.t+=dt; setSeats(P,M3,D3); camMove(0,ST.h); animateCar(dt,0,0); if(J.t>0.9){ disembark(P,M3,D3); toast(J.stop!=null?'🚕 여기서 내려 드려요. 즐거운 하루 되세요 👋':J.dest.act?('🚕 도착! 여기서 타요 → '+(J.dest.emo||'')+' '+J.dest.name):('🚕 '+J.dest.name+' 도착! 안녕히 가세요 👋')); hideBadge(); J.state='leaving'; J.t=0; TX.active=false; TX.state='leaving'; window.CAM_MOVE={vx:0,vz:0,ref:WALK_REF,extra:0}; } return; } }
function updateBadgeRide(rem){ showBadge('🚕 '+J.dest.name+' 가는 중 · 남은 거리 '+Math.max(0,Math.round(rem))+'m',false); }

/* 모듈 업데이트: 호출 대기 연출(택시 접근) + 하차 후 떠나기 */
G3.register('taxi',{
  build:function(G){ /* 모델은 처음 호출할 때 만든다 */ },
  update:function(dt,G){ if(!J) return; var st=G.state(), P=st.P, M3=st.M3, D3=st.D3; if(dt>0.1) dt=0.1;
    var early=J.state==='coming'||J.state==='waiting'||J.state==='thinking';
    /* 기다리는 사이 건물에 들어갔으면 취소(타는 순간 문을 지났어도 안에서 굳지 않게) */ if(st.MODE!=='hub'&&J.state!=='leaving'){ if(TX.active) P.seat=M3.seat=D3.seat=null; end(true); toast('🚕 건물에 들어가서 택시 호출을 취소했어요'); return; }
    if(early&&typeof transitioning!=='undefined'&&transitioning) return;
    if(early&&['BUS','RIDE','ACT','BALLOON','BOAT','TRAFFIC','CABLE'].some(function(k){ return window[k]&&window[k].riding; })){ end(true); toast('🚕 다른 탈것을 타서 택시 호출을 취소했어요'); return; }
    if(ST.root) ST.root.visible=(st.MODE==='hub')&&J.state!=='gone';
    if(window.CAR&&CAR.driving&&early){ end(true); toast('🚕 호출을 취소했어요'); return; }
    if(J.state==='coming'){ J.t+=dt; var u=clamp(J.t/5,0,1), e=1-(1-u)*(1-u), PL=J.pick, cs=J.cs||0, vc=ST.speed||0, lc=window.LOOKOUT?LOOKOUT.taxi(ST,dt,function(d){ return ahead(PL,cs+d); },vc,12,9,true):Infinity, want=Math.max(0,PL.L*e-cs), sv=Math.min(want/Math.max(dt,1e-4),lc,16,vc+14*dt); if(!isFinite(sv)||sv<0) sv=0; var go=step(PL,cs,Math.min(PL.L-cs,sv*dt),dt,12); J.cs=cs+go.ds; place(go.p[0],go.p[1],go.h); ST.speed=Math.max(0,go.ds/Math.max(dt,1e-4)); animateCar(dt,go.ds,0); if(J.t>=5&&PL.L-J.cs>.4&&(J.lt=(J.lt||0)+dt)<18){ J.t=5; showBadge('🚕 택시가 앞차를 기다리고 있어요',true); return; } J.lt=0;
      showBadge('🚕 택시 오는 중… '+Math.max(1,Math.ceil(5-J.t))+'초',true);
      if(J.t>=5&&(window.T2&&T2.anyModal&&T2.anyModal()||window.EXP&&EXP.active||window.CAVE3D&&CAVE3D.on)){ J.t=5; showBadge('🚕 택시가 기다리고 있어요',true); return; }   /* 창을 보고 있으면 다 볼 때까지 */
      if(J.t>=5){ if(window.SIT&&SIT.on&&SIT.up) SIT.up(); var d=Math.hypot(P.px-ST.x,P.pz-ST.z); if(d>7){ J.t=3.5; var np=widen(plan(ST.x,ST.z,P.px,P.pz)); J.cs=0; if(np&&np.length>1){ var ff=mkFollower(np); J.pick=mkFollower((function(){ var o=[],n=Math.max(2,Math.ceil(Math.max(1,ff.L-2.3)/2)); for(var i=0;i<=n;i++){ var q=ff.at(Math.max(1,ff.L-2.3)*i/n); o.push([q[0],q[1]]); } return o; })()); J.t=0; } else J.t=4.99; return; }
        // 탑승
        J.state='thinking'; toast('🚕 기사님: 어서 오세요! '+J.dest.name+' 으로 모실게요'); J.t=0; } return; }
    if(J.state==='thinking'){ J.t+=dt; ST.speed=0; animateCar(dt,0,0);
      if(J.t>0.15&&!J.route){ var route=planDest(ST.x,ST.z,J.dest); if(!route||route.length<2){ toast('🚕 기사님: 그곳으로 가는 길을 못 찾겠어요… 호출을 취소할게요'); end(true); return; } J.route=route; J.fol=mkFollower(route); J.vbase=clamp(J.fol.L/40,6,16); }
      if(J.route){ J.state='boarding'; J.t=0; TX.active=true; TX.state='boarding'; joy.active=false; joy.dx=joy.dy=0; if(window.PIGGY&&PIGGY.on&&window.setPiggy) setPiggy(false); showBadge('🚕 출발합니다!',false);
        if(J.route.approx){ toast('🚕 문 앞까지는 길이 없어서 가장 가까운 부두·길까지 모셔요'); } } return; }
    if(J.state==='leaving'){ J.t+=dt;
      if(!J.exit){ J.exit=1; var A=window.TRAFFIC&&TRAFFIC.nearestRoad&&TRAFFIC.nearestRoad(ST.x,ST.z,ST.h,90), pp=null; if(A) pp=(A.d<1.5)?[[ST.x,ST.z],[A.x,A.z]]:plan(ST.x,ST.z,A.x,A.z); if(pp&&pp.length>1&&!hardFree(pp)) pp=null; if(pp&&pp.length>1) pp=widen(pp); ST.jw=ST.by=0; ST.blk=null; ST.rev=0; J.efol=(pp&&pp.length>1)?mkFollower(pp):null; J.es=0; J.ev=0; if(!J.efol) J.legacy=1; }
      if(J.legacy){ var k=1-clamp((J.t-0.4)/0.9,0,1); if(J.t>0.4){ ST.root.scale.setScalar(SC*Math.max(0.001,k)); ST.speed=0; } if(J.t>=1.4){ ST.root.visible=false; ST.root.scale.setScalar(SC); J=null; TX.state='idle'; } return; }
      var f2=J.efol, p2;
      if(J.t>0.6){ var rem2=f2.L-J.es; J.ev+=clamp(Math.max(3,Math.min(7,Math.sqrt(2*3*Math.max(0,rem2))+3))-J.ev,-12*dt,5*dt); var le=window.LOOKOUT?LOOKOUT.taxi(ST,dt,function(d){ return ahead(f2,J.es+d); },J.ev,7,8,true):Infinity; if(le<J.ev) J.ev=Math.max(0,le); var ge=step(f2,J.es,Math.min(f2.L-J.es,J.ev*dt),dt,6); p2=ge.p; J.es+=ge.ds; if(!ge.ds) J.ev=0; J.stk=ge.ds>0?0:(J.stk||0)+dt; if(J.stk>20){ J.legacy=1; J.t=0; return; } var st6=clamp(wrap(p2[2]-ST.h)*1.5,-0.5,0.5); place(p2[0],p2[1],ge.h); ST.speed=J.ev; animateCar(dt,ge.ds,st6); }
      else { ST.speed=0; animateCar(dt,0,0); }
      if(J.es>=f2.L-0.05){ var av=window.TRAFFIC&&TRAFFIC.adopt&&TRAFFIC.adopt(ST.root,ST.x,ST.z,ST.h,null); if(av){ av.speed=J.ev; ST.adopted=av; ST.root.visible=true; J=null; TX.state='idle'; } else { J.legacy=1; J.t=0; } } } }
});

/* 행동 메뉴에 버튼 추가 */
(function(){ var m=document.getElementById('actMenu'); if(!m||document.getElementById('actTaxi')) return; var b=document.createElement('button'); b.id='actTaxi'; b.textContent='🚕 택시타기';
  b.addEventListener('click',function(e){ e.stopPropagation(); m.classList.remove('on'); openList(); }); b.addEventListener('pointerdown',function(e){ e.stopPropagation(); }); m.appendChild(b); })();
})();
