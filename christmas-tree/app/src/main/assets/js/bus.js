/* bus.js — 🚌 마을버스: 도로 곳곳에 정류장이 있고, 정류장에 서 있는 마을버스를 타면 정해진 순환 코스를 돈다.
 *   · 노선(6개)은 도로망(TRAFFIC.roadPath) 위의 순환 경로로 만든다 — 정류장은 도로 우측 연석 쪽에 세움.
 *   · 버스는 정류장마다 정차(6초) 후 출발. 타고 있으면 "내리기"를 눌러 다음 정류장에서 내릴 수 있다(정차 중이면 바로).
 * 전역 BUS: {riding, board(bus,P,M3,D3), drive(dt,P,M3,D3), off(P,M3,D3), nearStop(x,z), stops, lines, buses} */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL) return;
var COL=window.COL, BUS=window.BUS={riding:false,stops:[],lines:[],buses:[],ready:false}, TR=null;
var WALK_REF=1.87;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function wrap(a){ while(a>PI)a-=PI*2; while(a<-PI)a+=PI*2; return a; }
function gy(x,z){ return window.GH?window.GH(x,z):0; }
function toast(t){ try{ showToast(t); }catch(e){} }
function chaikin(P,n){ for(var k=0;k<n;k++){ var Q=[P[0]]; for(var i=0;i<P.length-1;i++){ var a=P[i], b=P[i+1]; Q.push([a[0]*0.75+b[0]*0.25,a[1]*0.75+b[1]*0.25],[a[0]*0.25+b[0]*0.75,a[1]*0.25+b[1]*0.75]); } Q.push(P[P.length-1]); P=Q; } return P; }

/* ───────── 노선 정의: 구역별 순환(타원 위 앵커 → 가장 가까운 도로 지점) ───────── */
var DEFS=[
 {name:'마을 1번',col:0x2e9e5b,cx:0,cz:78,a:190,b:55},
 {name:'마을 2번',col:0x2f7fd0,cx:0,cz:220,a:200,b:62},
 {name:'마을 3번',col:0xe5683a,cx:0,cz:372,a:200,b:62},
 {name:'마을 4번',col:0x8a5ad0,cx:0,cz:538,a:190,b:48},
 {name:'마을 5번',col:0xd8a21c,cx:0,cz:680,a:170,b:36},
 {name:'마을 6번(남북)',col:0xd0407a,cx:0,cz:230,a:150,b:215},
 // 셔틀버스: 옛 마을(x<300)과 신시가지(x>300)를 잇는 순환 2노선, 정류장 5~6개, 버스 1대씩(마을버스와 같은 정차·승하차·U턴 규칙)
 {name:'셔틀 1',col:0xf2b01e,cx:330,cz:150,a:300,b:70,n:6,shuttle:true,fs:1},
 {name:'셔틀 2',col:0x1ec2c8,cx:330,cz:420,a:300,b:90,n:6,shuttle:true,fs:1}
];
BUS.DEFS=DEFS;
/* ───────── 급회전 방지: 되접힘(U턴) → U턴 곡선, 곡률 제한 평활 ───────── */
var BKM=0.14;   // 버스 최대 곡률(1/m) ≈ 최소 회전반경 7m
var NU=0;
function endsList(){ if(endsList.c) return endsList.c; var R=TR.routes, out=[]; R.forEach(function(rt,ri){ if(rt._ri==null) rt._ri=ri; if(rt.types.indexOf('car')<0||rt.L<10) return; [0,1].forEach(function(e){ var P=rt.pts, q=e?P[P.length-1]:P[0]; out.push({rt:rt,e:e,x:q[0],z:q[1]}); }); }); endsList.c=out; return out; }
function fixHairpins(P){ var U=window.UTURN; if(!U||P.length<6) return P; var out=[], i=0, n=P.length, pos=new Array(n+1);
  function hd(a,b){ return Math.atan2(b[0]-a[0],b[1]-a[1]); }
  while(i<n){
    pos[i]=out.length;
    if(i>=2&&i<n-2){ var h1=hd(P[i-2],P[i]), h2=hd(P[i],P[i+2]), dh=Math.abs(wrap(h2-h1));
      if(dh>1.9&&Math.hypot(P[i-2][0]-P[i+2][0],P[i-2][1]-P[i+2][1])<12){
        // 되접힘 꼭짓점 i: 가장 가까운 도로 끝을 찾는다
        var E=endsList(), best=null, bd=4.8; for(var k=0;k<E.length;k++){ var d=Math.hypot(E[k].x-P[i][0],E[k].z-P[i][1]); if(d<bd){ bd=d; best=E[k]; } }
        if(best){ var rt=best.rt, lane=rt.nl?rt.med+1.45:1.0, cu=U.get(rt,best.e,lane,'bus'), soft=!!cu.soft, Dc=Math.abs((best.e?rt.L:0)-cu.s0)-0.5, ex=best.x, ez=best.z;
          // 꼭짓점 주변에서 끝 중심까지 거리가 Dc 보다 작은 연속 구간을 곡선으로 바꾼다
          var a=i, b=i; while(a>0&&Math.hypot(P[a-1][0]-ex,P[a-1][1]-ez)<Dc) a--; while(b<n-1&&Math.hypot(P[b+1][0]-ex,P[b+1][1]-ez)<Dc) b++;
          var rl=0; for(var z=a;z<b;z++) rl+=Math.hypot(P[z+1][0]-P[z][0],P[z+1][1]-P[z][1]);
          if(!soft&&rl<2.4*Dc+30&&a<=i&&b>=i&&a>0&&b<n-1){ var st0=pos[a]!=null?pos[a]:out.length; while(out.length>st0) out.pop(); for(var z2=i;z2<=b;z2++) pos[z2]=st0; for(var q=0;q<cu.pts.length;q++) out.push([cu.pts[q][0],cu.pts[q][1]]); NU++; i=b+1; continue; } }
        else { // 도로 끝이 아닌 곳(연결로 반대 방향이 되는 곳)의 되접힘: 그 자리에 자유 U턴 곡선(지정 U턴 지점으로 등록)
          var bc=null, ba=0, bb=0;
          for(var m=2;m<=6;m++){ var a2=i-m, b2=i+m; if(a2<1||b2>n-2) break; var tx=P[a2+1][0]-P[a2][0], tz=P[a2+1][1]-P[a2][1], tl=Math.hypot(tx,tz)||1; tx/=tl; tz/=tl;
            var c2=U.free(P[a2][0],P[a2][1],tx,tz,P[b2][0],P[b2][1],'bus'); if(!c2) continue; if(!bc||c2.bad<bc.bad){ bc=c2; ba=a2; bb=b2; } if(c2.bad===0) break; }
          if(bc&&!bc.soft){ var st1=pos[ba]!=null?pos[ba]:out.length; while(out.length>st1) out.pop(); for(var z3=i;z3<=bb;z3++) pos[z3]=st1; for(var q2=0;q2<bc.pts.length;q2++) out.push([bc.pts[q2][0],bc.pts[q2][1]]); NU++; i=bb+1; continue; } } } }
    out.push(P[i]); i++; }
  return out; }
function resample(P,ds,closed){ var out=[[P[0][0],P[0][1]]], acc=0, a=P[0], q, n=P.length;
  for(q=1;q<n;q++){ var b=P[q], d=Math.hypot(b[0]-a[0],b[1]-a[1]); while(acc+d>=ds&&d>1e-9){ var f=(ds-acc)/d; a=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]; out.push(a); d=Math.hypot(b[0]-a[0],b[1]-a[1]); acc=0; } acc+=d; a=b; }
  return out; }
function despike(pts){ for(var round=0;round<300;round++){ var n=pts.length-1, hit=-1, i;
    for(i=1;i<n;i++){ var a=pts[i-1], b=pts[i], c=pts[i+1]; if(Math.abs(wrap(Math.atan2(c[0]-b[0],c[1]-b[1])-Math.atan2(b[0]-a[0],b[1]-a[1])))>1.3){ hit=i; break; } }
    if(hit<0) break;
    // 되접힘이 남아 있으면(U턴 곡선으로 못 바꾼 막다른 곁길) 그 곁길을 통째로 건너뛴다: 양쪽 팔이 6m 안으로 나란한 만큼 잘라 낸다
    var m=1; while(hit-m-1>=1&&hit+m+1<=pts.length-2&&m<400&&Math.hypot(pts[hit-m-1][0]-pts[hit+m+1][0],pts[hit-m-1][1]-pts[hit+m+1][1])<6) m++;
    var lo=Math.max(1,hit-m), hi=Math.min(pts.length-2,hit+m); pts=pts.slice(0,lo).concat(pts.slice(hi+1)); }
  return pts; }
function relaxLoop(P,km){ var ds=1.5, pts=resample(P,ds), it, i, n;
  // 순환 경로라 끝점을 시작점에 붙여 닫는다(마지막 점 = 처음 점)
  pts=resample(pts.concat([[pts[0][0],pts[0][1]]]),ds); var f0=pts[0]; pts[pts.length-1]=[f0[0],f0[1]];
  // 도로 연결 점 사이를 직선으로 잇다 물에 걸친 점은 가장 가까운 도로 차선 점으로 옮긴다
  if(TR&&TR.nearestRoad){ for(i=0;i<pts.length-1;i++){ if(COL.inWater(pts[i][0],pts[i][1])){ var A=TR.nearestRoad(pts[i][0],pts[i][1],null,40); if(A&&!COL.inWater(A.x,A.z)){ pts[i][0]=A.x; pts[i][1]=A.z; }
          else if(A){ var bx=null, bd=1e9; for(var rr=1.5;rr<=9&&!bx;rr+=1.5) for(var an=0;an<12;an++){ var cx2=A.x+Math.cos(an*0.5236)*rr, cz2=A.z+Math.sin(an*0.5236)*rr; if(!COL.inWater(cx2,cz2)){ var dd=Math.hypot(cx2-pts[i][0],cz2-pts[i][1]); if(dd<bd){ bd=dd; bx=[cx2,cz2]; } } } if(bx){ pts[i][0]=bx[0]; pts[i][1]=bx[1]; } } } } pts[pts.length-1]=[pts[0][0],pts[0][1]]; }
  pts=despike(pts);
  for(it=0;it<1500;it++){ n=pts.length-1; var moved=0, nxt=pts.map(function(q){ return [q[0],q[1]]; });
    for(i=0;i<n;i++){ var a=pts[(i-1+n)%n], b=pts[i], c=pts[(i+1)%n], h1=Math.atan2(b[0]-a[0],b[1]-a[1]), h2=Math.atan2(c[0]-b[0],c[1]-b[1]), th=Math.abs(wrap(h2-h1));
      if(th>km*ds*0.92){ var f=th>1?0.7:0.5; var nx=b[0]+((a[0]+c[0])/2-b[0])*f, nz=b[1]+((a[1]+c[1])/2-b[1])*f; if(COL.inWater(nx,nz)&&!COL.inWater(b[0],b[1])) continue; nxt[i][0]=nx; nxt[i][1]=nz; moved++; } }
    nxt[n]=[nxt[0][0],nxt[0][1]]; pts=nxt; if(!moved) break; if(it%40===39){ pts=resample(pts,ds); var g=pts[0]; pts[pts.length-1]=[g[0],g[1]]; } }
  pts=resample(pts,ds); var g2=pts[0]; pts[pts.length-1]=[g2[0],g2[1]]; if(pts.length>9&&Math.hypot(pts[pts.length-2][0]-g2[0],pts[pts.length-2][1]-g2[1])<ds*.6) pts.splice(pts.length-2,1);
  /* 처음·끝이 만나는 자리와 남은 뾰족한 꺾임을 둘레 점끼리 펴서 버스가 홱 돌지 않게 한다 */
  n=pts.length-1; var sh=[0]; for(i=0;i<n;i++){ var a3=pts[(i-1+n)%n], b3=pts[i], c3=pts[(i+1)%n]; if(Math.abs(wrap(Math.atan2(c3[0]-b3[0],c3[1]-b3[1])-Math.atan2(b3[0]-a3[0],b3[1]-a3[1])))>.8) sh.push(i); }
  sh.forEach(function(c){ for(var pass=0;pass<60;pass++) for(var w=-7;w<=7;w++){ var j=((c+w)%n+n)%n, p0=pts[(j-1+n)%n], p1=pts[(j+1)%n], mx=pts[j][0]+((p0[0]+p1[0])/2-pts[j][0])*.6, mz=pts[j][1]+((p0[1]+p1[1])/2-pts[j][1])*.6; if(COL.inWater(mx,mz)&&!COL.inWater(pts[j][0],pts[j][1])) continue; pts[j][0]=mx; pts[j][1]=mz; } }); pts[n]=[pts[0][0],pts[0][1]];
  var cum=[0], L=0; for(i=1;i<pts.length;i++){ L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]); cum.push(L); }
  return {pts:pts,cum:cum,L:L,iters:it,uturns:NU}; }
/* 모퉁이를 펴면서 길 한가운데로 쏠린 구간을 제 차로(오른쪽)로 되민다: 마주 오는 차와 부딪히지 않게 */
function keepRight(path){ var P=path.pts, n=P.length-1, R=keepRight.R, i, j, k; if(!R){ R=keepRight.R=[]; TR.routes.forEach(function(rt){ if(rt.types.indexOf('car')<0||rt.isUT) return; var x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; rt.pts.forEach(function(p){ x0=Math.min(x0,p[0]); x1=Math.max(x1,p[0]); z0=Math.min(z0,p[1]); z1=Math.max(z1,p[1]); }); R.push([rt,x0-4,x1+4,z0-4,z1+4]); }); }
  var raw=new Float32Array(n), N=[], any=0; for(i=0;i<n;i++){ var p=P[i], a=P[(i-1+n)%n], c=P[i+1>=n?0:i+1], h=Math.atan2(c[0]-a[0],c[1]-a[1]), sh=Math.sin(h), ch=Math.cos(h), bl=null, bw=1e9; N.push([-ch,sh]);
    for(j=0;j<R.length;j++){ var r=R[j]; if(p[0]<r[1]||p[0]>r[2]||p[1]<r[3]||p[1]>r[4]) continue; var q=r[0].pts, md=(r[0].nl?r[0].med+1.25:1.1); for(k=1;k<q.length;k++){ var dx=q[k][0]-q[k-1][0], dz=q[k][1]-q[k-1][1], l2=dx*dx+dz*dz||1, u=((p[0]-q[k-1][0])*dx+(p[1]-q[k-1][1])*dz)/l2; if(u<-.02||u>1.02) continue; var l=Math.sqrt(l2), ca=(dx*sh+dz*ch)/l; if(Math.abs(ca)<.86) continue; var ex=p[0]-q[k-1][0]-dx*u, ez=p[1]-q[k-1][1]-dz*u, lat=(ca>0?1:-1)*(-ex*dz+ez*dx)/l; if(Math.abs(lat)<bw){ bw=Math.abs(lat); bl=[lat,md]; } } }
    if(!bl||bl[0]<-1.1||bl[0]>=bl[1]) continue; var need=Math.min(1.7,bl[1]-bl[0]); for(;need>.1;need-=.25){ var X=p[0]+N[i][0]*need, Z=p[1]+N[i][1]*need, s=COL.resolve(X,Z,.95); if(!COL.inWater(X,Z)&&Math.abs(s[0]-X)+Math.abs(s[1]-Z)<.05) break; } if(need>.1){ raw[i]=need; any++; } }
  if(!any) return; var W=6, off=new Float32Array(n); for(i=0;i<n;i++){ var m=0; for(j=-W;j<=W;j++){ var v=raw[(i+j+n)%n]*(.5+.5*Math.cos(j/(W+1)*PI)); if(v>m) m=v; } off[i]=m; } for(k=0;k<2;k++){ var o2=off.slice(); for(i=0;i<n;i++) off[i]=(o2[(i-1+n)%n]+2*o2[i]+o2[(i+1)%n])/4; }
  for(i=0;i<n;i++){ var nx=P[i][0]+N[i][0]*off[i], nz=P[i][1]+N[i][1]*off[i]; if(off[i]>.02&&!COL.inWater(nx,nz)) P[i]=[nx,nz]; } P[n]=[P[0][0],P[0][1]];
  /* 안쪽으로 밀려 점이 몰리거나 꺾인 모퉁이만 다시 편다 */
  for(var it=0;it<6;it++){ var Q=resample(P,1.5); n=Q.length-1; if(n>4&&Math.hypot(Q[n][0]-Q[0][0],Q[n][1]-Q[0][1])<.9){ Q.pop(); n--; } var bad=0; for(var ps=0;ps<30;ps++){ bad=0; for(i=0;i<=n;i++){ var A=Q[(i+n)%(n+1)], B=Q[i], C=Q[(i+1)%(n+1)]; if(Math.abs(wrap(Math.atan2(C[0]-B[0],C[1]-B[1])-Math.atan2(B[0]-A[0],B[1]-A[1])))<.27) continue; bad++; for(j=-2;j<=2;j++){ var t=(i+j+n+1)%(n+1), q0=Q[(t+n)%(n+1)], q1=Q[(t+1)%(n+1)], X2=Q[t][0]+((q0[0]+q1[0])/2-Q[t][0])*.5, Z2=Q[t][1]+((q0[1]+q1[1])/2-Q[t][1])*.5; if(!COL.inWater(X2,Z2)||COL.inWater(Q[t][0],Q[t][1])) Q[t]=[X2,Z2]; } } if(!bad) break; } P.length=0; for(i=0;i<=n;i++) P.push(Q[i]); P.push([Q[0][0],Q[0][1]]); if(!bad) break; }
  n=P.length-1; var cum=[0], L=0; for(i=1;i<=n;i++){ L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); cum.push(L); } path.cum=cum; path.L=L; path.kept=any; }
function legOK(rp){ return rp&&rp.length>1; }
/* 미리 계산해 둔 노선(tools/make_buslines.js → busline_data.js): 연석·벽·기둥에 닿지 않고 모퉁이를 크게 돈다. 버스를 만드는 때에는 도로망이 아직 다 자라지 않아(뒤에 모퉁이·샛길이 붙는다) 그 자리에서 이으면 틀린 길이 나온다. 자료가 없을 때만 아래 방식으로 잇는다 */
BUS.sig=function(){ var s=0, n=0; TRAFFIC.routes.forEach(function(r){ if(r.isUT||r.ext||r.types.indexOf('car')<0) return; for(var i=0;i<r.pts.length;i+=3){ s+=r.pts[i][0]*7+r.pts[i][1]*13; n++; } }); return Math.round(s)+n*1e7; };
function baked(def){ var D=window.BUSLINE_DATA; if(!D||window.__noBusline) return null; var e=D.L.filter(function(l){ return l.n===def.name; })[0]; if(!e) return null;
  var s=e.p[1], x=e.p[0][0], z=e.p[0][1], P=[[x/20,z/20]], cum=[0], L=0, i; function c(i){ var k=s.charCodeAt(i); return (k===126?92:k)-79; } for(i=0;i<s.length;i+=2){ x+=c(i); z+=c(i+1); P.push([x/20,z/20]); } P.push([P[0][0],P[0][1]]); for(i=1;i<P.length;i++){ L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); cum.push(L); }
  return {def:def,name:def.name,col:def.col,pts:P,cum:cum,L:L,stopS:e.s.map(function(q){ return q[0]; }),sign:e.s,seq:null,stops:[],buses:[],uturns:0,kept:0,baked:true}; }
function buildLine(def,idx){
  var bk=baked(def); if(bk) return bk;
  var cands=[], n=def.n||10, i, A;
  for(i=0;i<n;i++){ var an=i/n*PI*2+idx*0.3, x=def.cx+Math.cos(an)*def.a, z=def.cz+Math.sin(an)*def.b;
    A=TR.nearestRoad(x,z,null,42); if(!A) continue; var ok=true; for(var k=0;k<cands.length;k++){ if(Math.hypot(cands[k].x-A.x,cands[k].z-A.z)<45){ ok=false; break; } } if(ok) cands.push(A); }
  if(cands.length<3) return null;
  function flip(A){ var B={}; for(var k in A) B[k]=A[k]; B.dir=-A.dir; return B; }
  var seq=null, legs=null, back=null;
  for(var rot=0;rot<cands.length&&!back;rot++){
    var cs=cands.slice(rot).concat(cands.slice(0,rot)); seq=[cs[0]]; legs=[];
    for(i=1;i<cs.length;i++){ var prev=seq[seq.length-1], rp=TR.roadPath(prev,cs[i]), c2=cs[i];
      if(!legOK(rp)){ c2=flip(cs[i]); rp=TR.roadPath(prev,c2); }
      if(!legOK(rp)) continue; legs.push(rp); seq.push(c2); }
    back=null; while(seq.length>=3){ back=TR.roadPath(seq[seq.length-1],seq[0]); if(legOK(back)) break; back=null; seq.pop(); legs.pop(); }
  }
  if(!back) return null; legs.push(back);
  // 레그별로: ① 막다른 길 U턴(되접힘) 구간은 U턴 지점의 곡선(UTURN)으로 바꾸고 ② 부드럽게 다듬어 이어 붙인 뒤 ③ 1.5m 간격으로 다시 찍고 곡률 상한(버스 최소 회전반경)을 넘는 곳을 완만하게 편다.
  // 정류장 위치 s = 각 레그 시작점에 가장 가까운 점의 누적 길이
  var joints=[], all=[];
  legs.forEach(function(lg,li){ var Pf=fixHairpins(lg), Pc=chaikin(Pf,2); joints.push(all.length); for(var q=(li===0?0:1);q<Pc.length;q++){ var l=all[all.length-1]; if(l&&Math.hypot(Pc[q][0]-l[0],Pc[q][1]-l[1])<0.05) continue; all.push([Pc[q][0],Pc[q][1]]); } });
  var jpts=joints.map(function(j){ return [all[j][0],all[j][1]]; });
  var path=relaxLoop(all,BKM), pts=path.pts, L, stopS=[]; try{ keepRight(path); }catch(e){ console.warn('[bus] 차로',e); } var cum=path.cum; L=path.L;
  jpts.forEach(function(jp){ var bi=0, bd=1e9; for(var q=0;q<pts.length-1;q++){ var d=Math.hypot(pts[q][0]-jp[0],pts[q][1]-jp[1]); if(d<bd){ bd=d; bi=q; } } stopS.push(cum[bi]); });
  var line={def:def,name:def.name,col:def.col,pts:pts,cum:cum,L:L,stopS:stopS,seq:seq,stops:[],buses:[],uturns:path.uturns||0,kept:path.kept||0};
  return line;
}
function atLine(ln,s,o){ var L=ln.L; s=((s%L)+L)%L; var lo=0, hi=ln.cum.length-1; while(hi-lo>1){ var m=(lo+hi)>>1; if(ln.cum[m]<=s) lo=m; else hi=m; } var a=ln.pts[lo], b=ln.pts[hi], d=(ln.cum[hi]-ln.cum[lo])||1, f=(s-ln.cum[lo])/d; o.x=a[0]+(b[0]-a[0])*f; o.z=a[1]+(b[1]-a[1])*f;
  if(o.nh) return o; var q1=atLine(ln,s-1.4,{x:0,z:0,h:0,nh:1}), q2=atLine(ln,s+1.4,{x:0,z:0,h:0,nh:1}); o.h=Math.atan2(q2.x-q1.x,q2.z-q1.z); return o; }

/* ───────── 모델 ───────── */
var texCache={};
function labelTex(txt,bg,fg,w,h,font){ var key=txt+bg+w+h; if(texCache[key]) return texCache[key]; var c=document.createElement('canvas'); c.width=w; c.height=h; var g=c.getContext('2d'); g.fillStyle=bg; g.fillRect(0,0,w,h); g.fillStyle=fg; g.font=font||('700 '+Math.floor(h*0.55)+'px "Noto Sans KR",system-ui'); g.textAlign='center'; g.textBaseline='middle'; g.fillText(txt,w/2,h/2+2); var t=new T.CanvasTexture(c); texCache[key]=t; return t; }
function planeMat(tex){ return G3.curveMat(new T.MeshBasicMaterial({map:tex,side:T.DoubleSide})); }
var DZ=.35;   // 문 가운데(차 길이 방향)
function mkBus(line){
  var G=G3, M=function(c,o){ return G.mat(c,o); }, root=new T.Group(), body=new T.Group(); root.add(body);
  function box(w,h,d,c,x,y,z,o){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),M(c,o)); m.position.set(x,y,z); body.add(m); return m; }
  var C=line.col, K=0x2a2a2e;
  var RM=window.CARMODEL&&CARMODEL.bus; if(RM) body.add(CARMODEL.bus({w:1.9,l:5.2,h:2.12,belt:1.10,zf:1.6,zr:-1.5,r:.40,col:C,door:DZ,leaf:1})); else {
  box(1.9,0.85,5.2,C,0,0.78,0); box(1.92,0.12,5.22,0xf4f4f0,0,0.45,0);                    // 하부 + 흰 띠
  box(1.84,0.78,5.0,0xb9dcec,0,1.58,-0.05,{transparent:true,opacity:0.5});                 // 창 층
  for(var i=-2;i<=2;i++) box(1.88,0.78,0.07,C,0,1.58,i*0.95-0.05);                          // 기둥
  box(1.96,0.14,5.3,0xf4f4f0,0,2.04,0,{transparent:true,opacity:0.55});                    // 지붕(위가 비치게)
  box(1.5,0.05,0.5,C,0,2.14,1.9);
  box(1.7,0.3,0.08,0x2a2a2e,0,1.1,2.62);                                                   // 앞 범퍼 띠
  [-0.65,0.65].forEach(function(x){ var h=box(0.3,0.16,0.06,0xfff0b0,x,0.62,2.62); h.material=G.mat(0xfff0b0,{}); });
  [-0.65,0.65].forEach(function(x){ box(0.3,0.14,0.06,0xd8453a,x,0.62,-2.62); }); }
  var wheels=[]; [[-0.98,1.6],[0.98,1.6],[-0.98,-1.5],[0.98,-1.5]].forEach(function(p){ var w=RM?CARMODEL.busWheel(.40,.24):new T.Mesh(new T.CylinderGeometry(0.4,0.4,0.28,14),M(K)); if(!RM) w.rotation.z=PI/2; var pv=new T.Group(); pv.position.set(RM?p[0]*.83:p[0],0.4,p[1]); pv.add(w); root.add(pv); wheels.push(pv); });
  // 행선지 표지(앞·옆)
  var tex=labelTex(line.name,'#'+('000000'+C.toString(16)).slice(-6),'#ffffff',256,64);
  var fs=new T.Mesh(new T.PlaneGeometry(RM?1.0:1.5,RM?.20:.36),planeMat(tex)); fs.position.set(0,RM?1.86:1.98,RM?2.612:2.64); body.add(fs);
  [-1,1].forEach(function(s){ var dr=RM&&s<0, sp=new T.Mesh(new T.PlaneGeometry(dr?.74:RM?1.5:2.2,dr?.185:RM?.34:.5),planeMat(tex)); sp.position.set(s*(RM?.962:.96),RM?.74:.8,dr?-.64:0); sp.rotation.y=s*PI/2; body.add(sp); });
  // 좌석 느낌(안쪽 벤치)
  if(RM) return {root:root,body:body,wheels:wheels,leaves:body.children[0].userData.leaves};
  box(0.34,0.3,3.6,0x4a4a56,-0.62,0.72,-0.2); box(0.34,0.3,3.6,0x4a4a56,0.62,0.72,-0.2);
  var sh=new T.Mesh(new T.CircleGeometry(2.4,16),new T.MeshBasicMaterial({color:0,transparent:true,opacity:0.22,depthWrite:false})); sh.rotation.x=-PI/2; sh.position.y=0.03; sh.scale.set(0.55,1,1); root.add(sh);
  return {root:root,body:body,wheels:wheels};
}
function mkStopMesh(st,name,line){
  var g=new T.Group(), G=G3, M=function(c,o){ return G.mat(c,o); };
  function box(w,h,d,c,x,y,z,o){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),M(c,o)); m.position.set(x,y,z); g.add(m); return m; }
  box(0.08,2.6,0.08,0x55585e,0,1.3,0);
  var tex=labelTex('🚌 '+name,'#1d3b66','#ffffff',384,96,'700 30px "Noto Sans KR",system-ui,sans-serif,"Noto Color Emoji"'); var pl=new T.Mesh(new T.PlaneGeometry(1.5,0.38),planeMat(tex)); pl.position.set(0,2.35,0.06); g.add(pl); var pl2=pl.clone(); pl2.position.z=-0.06; pl2.rotation.y=PI; g.add(pl2);
  var cols=st.lines.map(function(l){ return l.col; }); cols.forEach(function(c,i){ box(0.3,0.16,0.04,c,-0.55+i*0.35,2.0,0.05); });
  // 작은 대기 지붕
  box(1.5,0.08,0.7,0x4a6a8a,0,2.45,0.05,{transparent:true,opacity:0.0}).visible=false;
  box(1.1,0.06,0.5,0xcfe0ee,0,0.5,-0.25).visible=false;
  return g;
}

/* ───────── 초기화(노선을 프레임마다 하나씩) ───────── */
var queue=[], root=null, stopHash={};
function nearestBldName(x,z){ var L=window.BLD_REG||[], best=null, bd=1e9; for(var i=0;i<L.length;i++){ var b=L[i]; if(!b.name||b.x==null) continue; var d=Math.hypot(b.x-x,b.z-z); if(d<bd){ bd=d; best=b; } } return best?best.name:'정류장'; }
/* 정류장 쉼터가 (교차하는 다른 길까지 포함해) 어떤 차도 위에도 서지 않게 확인 */
function offRoad(x,z,m){ var R=window.ROADS2||[]; for(var i=0;i<R.length;i++){ var p=R[i].pts; if(!p) continue; var hw=(R[i].w||4)/2+m; for(var k=0;k+1<p.length;k++){ var ax=p[k][0], az=p[k][1], dx=p[k+1][0]-ax, dz=p[k+1][1]-az, u=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))), ex=x-ax-dx*u, ez=z-az-dz*u; if(ex*ex+ez*ez<hw*hw) return false; } } return true; }
function makeLine(def,idx){ var ln=buildLine(def,idx); if(!ln) return; BUS.lines.push(ln);
  var o={x:0,z:0,h:0}, used={};
  ln.stopS.forEach(function(s,k){ if(ln.baked){ atLine(ln,s,o); return add(s,k,ln.sign[k][1],ln.sign[k][2],0); } var A=ln.seq[k], rt=A.rt, lane=rt.nl?rt.med+1.45:1.0, curb=rt.nl?(rt.med+rt.nl*2.9+1.1):(rt.w/2+0.9), off=curb-lane, sx=0, sz=0, okp=false, ds, DSL=[-1.5,-3.5,-6,2.5,-9,5,-12,8,-16];
    for(var di=0;di<DSL.length*3&&!okp;di++){ ds=DSL[di%DSL.length]; var of2=off+Math.floor(di/DSL.length)*1.6; atLine(ln,s+ds,o); var rx=-Math.cos(o.h), rz=Math.sin(o.h); sx=o.x+rx*of2; sz=o.z+rz*of2;
      var R=TR.nearestRoad(sx,sz,null,12); var q=COL.resolve(sx,sz,0.3); if(R&&R.d>=curb-1.2&&!COL.inWater(sx,sz)&&Math.abs(q[0]-sx)+Math.abs(q[1]-sz)<0.05&&offRoad(sx,sz,0.55)) okp=true; }
    /* 강가라 세울 땅이 없으면 앞뒤로 60m 까지 더 찾아 정차 위치째 옮긴다 */
    if(!okp) for(var far=20;far<=60&&!okp;far+=2) for(var sg=-1;sg<=1&&!okp;sg+=2) for(var o3=0;o3<4&&!okp;o3++){ ds=sg*far; var pv=ln.stopS[k-1], nxs=ln.stopS[k+1]; if(pv!=null&&s+ds<pv+18||nxs!=null&&s+ds>nxs-18||s+ds<2||s+ds>ln.L-2) continue; atLine(ln,s+ds,o); sx=o.x-Math.cos(o.h)*(off+o3*1.2); sz=o.z+Math.sin(o.h)*(off+o3*1.2); var R3=TR.nearestRoad(sx,sz,null,12), q3=COL.resolve(sx,sz,0.3); if(R3&&R3.d>=curb-1.2&&!COL.inWater(sx,sz)&&!(window.WATERMASK&&WATERMASK(sx,sz))&&Math.abs(q3[0]-sx)+Math.abs(q3[1]-sz)<0.05&&offRoad(sx,sz,0.55)){ okp=true; s=ln.stopS[k]=s+ds; ds=0; } }
    if(!okp){ atLine(ln,s-1.5,o); sx=o.x+(-Math.cos(o.h))*off; sz=o.z+Math.sin(o.h)*off; }
    add(s,k,sx,sz,ds); });
  function add(s,k,sx,sz,ds){ var nm=nearestBldName(sx,sz), st={line:ln,idx:k,s:s+(ds||0),x:sx,z:sz,bx:o.x,bz:o.z,h:o.h,name:nm,lines:[ln]};
    // 근처에 다른 노선 정류장이 이미 있으면 표지판 공유(번호 칩 추가)
    var shared=null; BUS.stops.forEach(function(q){ if(!shared&&Math.hypot(q.x-sx,q.z-sz)<14) shared=q; });
    if(shared){ shared.lines.push(ln); st.shared=shared; st.name=shared.name; } else { st.mesh=null; }
    var p0=atLine(ln,s,{x:0,z:0,h:0}); st.bx=p0.x; st.bz=p0.z; ln.stops.push(st); BUS.stops.push(st); }
  // 표지판 메시(공유 안 한 정류장만; 번호 칩은 나중에 모인 노선까지 반영)
  ln.stops.forEach(function(st){ if(st.shared||st.mesh) return; });
  // 버스 2대: 서로 반대편 정류장에서 정차 중으로 시작
  var n=ln.stops.length, starts=ln.def.shuttle?[0]:[0,Math.floor(n/2)];
  starts.forEach(function(k,bi){ var m=mkBus(ln); root.add(m.root); var b={line:ln,m:m,state:'dwell',k:k,next:(k+1)%n,s:ln.stopS[k],v:0,t:Math.random()*4,dwell:6,h:0,x:0,z:0,rider:false,wantOff:false,spin:0};
    var p=atLine(ln,b.s,{x:0,z:0,h:0}); b.x=p.x; b.z=p.z; b.h=p.h; ln.buses.push(b); BUS.buses.push(b); }); }
/* 상판 없는 다리 자리(물속)에 서게 된 표지판은 가까운 물가 길가로 */
function dryStops(){ var pv=window.T2&&T2.pave||function(){ return 0; }; BUS.dried=[]; BUS.stops.forEach(function(st){ if(st.shared||!st.mesh||!COL.inWater(st.x,st.z)) return; for(var R=1;R<12;R+=.5) for(var a=0,n=Math.ceil(8+R*4);a<n;a++){ var x=st.x+Math.cos(a/n*6.2832)*R, z=st.z+Math.sin(a/n*6.2832)*R, q; if(COL.inWater(x,z)||pv(x,z)===1||pv(x+.5,z)===1||pv(x-.5,z)===1||pv(x,z+.5)===1||pv(x,z-.5)===1||COL.inWater(x+.6,z)||COL.inWater(x-.6,z)||COL.inWater(x,z+.6)||COL.inWater(x,z-.6)) continue; q=COL.resolve(x,z,.35); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>.03) continue; COL._at(st.x,st.z,.1).forEach(function(c){ if(c.t===0&&c.r===.18&&Math.hypot(c.x-st.x,c.z-st.z)<.05) c.dead=true; }); BUS.dried.push([st.name,+st.x.toFixed(1),+st.z.toFixed(1),+x.toFixed(1),+z.toFixed(1)]); st.x=x; st.z=z; st.mesh.position.set(x,gy(x,z),z); COL.circle(x,z,.18); BUS.stops.forEach(function(o){ if(o.shared===st&&COL.inWater(o.x,o.z)){ o.x=x; o.z=z; } }); return; } }); }
function finishStops(){ // 정류장 표지판 메시 생성(공유 반영)
  BUS.stops.forEach(function(st){ if(st.shared) return; st.mesh=mkStopMesh(st,st.name,st.line); st.mesh.position.set(st.x,gy(st.x,st.z),st.z); st.mesh.rotation.y=st.h; root.add(st.mesh); var RR=TR.nearestRoad(st.x,st.z,null,12); if(!RR||RR.d>=2.5) COL.circle(st.x,st.z,0.18); });
  BUS.stops.forEach(function(st){ if(st.shared) st.mesh=st.shared.mesh; }); }

/* ───────── 버스 운행 ───────── */
var LKO={x:0,z:0,h:0};
function stepBus(b,dt){ var ln=b.line, L=ln.L, o={x:0,z:0,h:0}, n=ln.stops.length;
  if(b.state==='dwell'){ b.t+=dt; b.v=0; var st=ln.stops[b.k];
    if(b.rider&&b.wantOff&&b.t>1.0){ BUS.disembark(); }
    doors(b,dt,b.t>.5&&b.t<b.dwell-1.2);
    if(b.t>=b.dwell&&!(b.rider&&b.wantOff)&&!(b.t<b.dwell+10&&window.LOOKOUT&&LOOKOUT.passing(b))){ b.state='run'; b.t=0; }
    wheelSpin(b,0); return; }
  doors(b,dt,false);
  // 달리는 중: 다음 정류장까지 남은 거리로 감속
  var tgt=ln.stopS[b.next], d=((tgt-b.s)%L+L)%L; if(d>L-0.4) d=0;
  var p1=atLine(ln,b.s,o), h1=p1.h, p2=atLine(ln,b.s+7,{x:0,z:0,h:0}), turn=Math.abs(wrap(p2.h-h1));
  var vmax=7.0*(1-0.55*Math.min(1,turn/1.0)), brake=Math.sqrt(2*2.0*d)+0.12, target=Math.min(vmax,brake);
  var sgl=window.SIGNALS&&SIGNALS.ready&&b.x!=null?SIGNALS.limit(b.x,b.z,b.h||0,3.2):Infinity; if(sgl<target) target=sgl;
  if(!b.rider&&window.CARSOLID&&b.x!=null){ var pl=CARSOLID.limit(b.x,b.z,b.h||0,2.66,1.05); if(pl<target) target=sgl=pl; b.fo=b.fo||0; /* 마주 선 채 굳지 않게: 3초 뒤 경적, 7초 뒤엔 내 차를 옆으로 조금씩 비켜 세우고 지나간다(같은 방향으로 신호를 기다리는 차는 밀지 않는다) */ if(pl<.3&&window.CAR&&CAR.driving&&Math.abs(CAR.speed||0)<.35&&Math.cos((CAR.h||0)-b.h)<.5){ var f0=b.fo; b.fo+=dt; if(f0<3&&b.fo>=3){ if(TRAFFIC.beep) TRAFFIC.beep(); if(window.T2&&T2.toast) T2.toast('🚌 빵빵! 버스와 마주 섰어요. 조금 물러나거나 옆으로 비켜 주세요'); } if(b.fo>7){ var bs=Math.sin(b.h), bc=Math.cos(b.h), rl=(CAR.x-b.x)*bc-(CAR.z-b.z)*bs; if(!b.fs) b.fs=rl>-.5?1:-1; /* + 가 버스의 왼쪽 = 마주 온 차의 제 차로 */ if(!CARSOLID.nudge(bc*b.fs*dt,-bs*b.fs*dt)&&(b.fk=(b.fk||0)+dt)>1){ b.fs=-b.fs; b.fk=0; } } } else if(b.fo) { b.fo=Math.max(0,b.fo-dt*3); if(!b.fo) b.fs=b.fk=0; } } /* 내 차가 앞에 있으면 선다 */
  if(window.LOOKOUT&&b.x!=null){ var fu=b.fut||(b.fut=[]); for(var fi=0;fi<8;fi++){ var fp=fu[fi]||(fu[fi]={x:0,z:0,h:0}); atLine(ln,b.s+1.5+fi*1.5,fp); } var lk=LOOKOUT.bus(b,dt,function(q){ return atLine(ln,b.s+q,LKO); }); if(lk<target) target=lk; if(lk<sgl) sgl=lk; }   /* 앞차·앞 버스 뒤에 서고, 세워 둔 차는 비켜 간다 */
  b.v+=clamp(target-b.v,-6*dt,2.0*dt); if(b.v<0.35&&d>0.05&&sgl>.6) b.v=0.35;
  b.s=(b.s+Math.min(b.v*dt,d>0?d:b.v*dt))%L;   // 정류장을 지나치거나 건너뛰지 않게 딱 맞춰 선다
  if(d<0.06||(((tgt-b.s)%L+L)%L>L-1.0&&b.v<1.5)){ b.s=tgt; b.v=0; b.state='dwell'; b.t=0; b.k=b.next; b.next=(b.next+1)%n; b.dwell=6; if(b.rider){ toast('🚌 '+ln.stops[b.k].name+' 정류장 도착'+(b.wantOff?'':' · 내리려면 [내리기]')); } }
  wheelSpin(b,dt); }
/* 문: 서면 열리고 떠나기 전에 닫힌다. 문이 열려 있는 동안 손님이 바뀐다. 기사는 늘 앉아 있다 */
var SEATS=[[.59,1.15],[.59,.29],[-.59,-1.43]];
function doors(b,dt,op){ var d=b.dr||0, L=b.m.leaves; if(!L) return; var e=clamp(d+(op?dt*1.5:-dt*1.7),0,1); if(e!==d){ b.dr=e; var u=clamp(e*4,0,1), v=clamp((e-.2)/.8,0,1); v=v*v*(3-2*v); L.forEach(function(l){ l.position.x=l.userData.x-u*.06; l.position.z=l.userData.z+l.userData.q*v*.54; }); }
  if(!b.ps&&window.CARMODEL&&CARMODEL.sitter&&b.m.root.visible&&b.m.root.parent===root){ var q=BUS.buses.indexOf(b), dv=CARMODEL.sitter(q*2+1); dv.position.set(.52,.86,1.62); b.m.body.add(dv); b.ps=SEATS.map(function(s,i){ var m=CARMODEL.sitter(q*3+i); m.position.set(s[0],.86,s[1]); m.visible=((q*7+i*5+b.k)%3)!==0; b.m.body.add(m); return m; }); }
  if(b.ps&&op&&!b.swp&&b.t>2.2){ b.swp=1; var i=(b.k*5+(Math.random()*7|0))%3; b.ps[i].visible=!b.ps[i].visible; if(Math.random()<.4){ i=(i+1)%3; b.ps[i].visible=!b.ps[i].visible; } } if(!op) b.swp=0; }
function wheelSpin(b,dt){ b.spin+=b.v*dt/0.4; for(var i=0;i<b.m.wheels.length;i++) b.m.wheels[i].rotation.x=b.spin; }
function place(b,dt,P){ var o={x:0,z:0,h:0}; atLine(b.line,b.s,o); var by=b.by||0, dby=by-(b.pby||0); b.pby=by; b.x=o.x-Math.cos(o.h)*by; b.z=o.z+Math.sin(o.h)*by; if(dby&&dt>0) o.h-=clamp(Math.atan(dby/Math.max(.03,(b.v||0)*dt)),-.4,.4); b.h=wrap(b.h+clamp(wrap(o.h-b.h),-1.2*dt,1.2*dt)); b.m.root.position.set(b.x,window.DRIVE?DRIVE.ride(b,b.x,b.z,b.h,dt,1.6):gy(b.x,b.z),b.z); b.m.root.rotation.order='YXZ'; b.m.root.rotation.y=b.h; b.m.root.rotation.x=b.sp||0;
  var near=Math.abs(b.x-P.px)<150&&Math.abs(b.z-P.pz)<150; b.m.root.visible=near||b.rider; }

/* ───────── 탑승/하차 ───────── */
var CUR=null; BUS.cur=function(){ return CUR; }; BUS.mk=mkBus; BUS.at=atLine;
function seats(b,P,M3,D3){ var s=Math.sin(b.h), c=Math.cos(b.h), by=b.m.root.position.y;
  function w(lx,lz){ return [b.x+lx*c+lz*s, b.z-lx*s+lz*c]; }
  var a=w(0.62,-0.4); P.seat={x:a[0],y:by+0.62,z:a[1],h:b.h}; P.px=a[0]; P.pz=a[1];
  a=w(-0.62,-0.4); M3.seat={x:a[0],y:by+0.62,z:a[1],h:b.h}; M3.px=a[0]; M3.pz=a[1];
  a=w(0.62,-1.3); D3.seat={x:a[0],y:by+0.5,z:a[1],h:b.h}; D3.px=a[0]; D3.pz=a[1]; }
BUS.nearStop=function(x,z){ for(var i=0;i<BUS.stops.length;i++){ var st=BUS.stops[i], sg=st.shared||st; if(Math.hypot(x-st.x,z-st.z)>3.2&&Math.hypot(x-sg.x,z-sg.z)>3.2) continue;   /* 표지를 같이 쓰는 정류장은 표지 옆에서도 탄다 */
    // 이 정류장에 정차 중인 버스(노선 무관)
    for(var j=0;j<BUS.buses.length;j++){ var b=BUS.buses[j]; if(b.state==='dwell'&&!b.rider&&!b.off&&Math.hypot(b.x-st.bx,b.z-st.bz)<2.5&&Math.hypot(b.x-x,b.z-z)<24) return {x:st.x,z:st.z,label:'🚌 '+b.line.name+' 타기 · '+st.name,bus:b}; } }
  return null; };
BUS.board=function(b,P,M3,D3){ if(BUS.riding||!b||window.rideOK&&!rideOK()) return; CUR=b; b.rider=true; b.wantOff=false; BUS.riding=true; if(b.state==='dwell'&&b.dwell-b.t<2.2) b.t=b.dwell-2.2;
  seats(b,P,M3,D3); P.vx=P.vz=0; P.moving=false; M3.moving=D3.moving=false; toast('🚌 '+b.line.name+' 탑승! 다음 정류장: '+b.line.stops[b.next].name+' · 내리려면 [내리기]'); };
BUS.drive=function(dt,P,M3,D3){ var b=CUR; if(!b){ BUS.riding=false; return; } dt=Math.min(dt,.1); stepBus(b,dt); if(CUR!==b) return; place(b,dt,P); b.did=1; /* 버스를 먼저 움직이고 앉힌다(거꾸로면 손님이 한 프레임 뒤로 밀려 앉는다) */ seats(b,P,M3,D3); P.moving=false; window.CAM_MOVE={vx:Math.sin(b.h)*b.v,vz:Math.cos(b.h)*b.v,ref:WALK_REF,extra:1}; P.dir=Math.sin(b.h)*b.v>0.3?-1:(Math.sin(b.h)*b.v<-0.3?1:P.dir); };
BUS.off=function(P,M3,D3){ var b=CUR; if(!b) return; if(b.state==='dwell'){ BUS.disembark(P,M3,D3); return; } b.wantOff=true; toast('🚌 다음 정류장 '+b.line.stops[b.next].name+' 에서 내려요'); };
BUS.disembark=function(P,M3,D3){ var b=CUR; if(!b) return; var st=window.G3.state(); P=P||st.P; M3=M3||st.M3; D3=D3||st.D3;
  var stp=b.line.stops[b.k], s=Math.sin(b.h), c=Math.cos(b.h), cand=[[stp.x,stp.z],[b.x-c*2.4,b.z+s*2.4],[b.x+c*2.4,b.z-s*2.4]], pt=null;
  for(var i=0;i<cand.length&&!pt;i++){ var q=COL.resolve(cand[i][0],cand[i][1],0.3); if(!COL.inWater(q[0],q[1])&&Math.hypot(q[0]-cand[i][0],q[1]-cand[i][1])<0.8) pt=q; }
  if(!pt) pt=COL.resolve(b.x-c*2.4,b.z+s*2.4,0.3);
  P.seat=M3.seat=D3.seat=null; P.px=pt[0]; P.pz=pt[1]; P.vx=P.vz=0; P.moving=false; M3.px=pt[0]-0.5; M3.pz=pt[1]-0.15; D3.px=pt[0]+0.4; D3.pz=pt[1]-0.5; M3.moving=D3.moving=false; P.yoff=0;
  b.rider=false; b.wantOff=false; BUS.riding=false; CUR=null; window.CAM_MOVE={vx:0,vz:0,ref:WALK_REF,extra:0};
  toast('🚌 '+stp.name+' 정류장에서 내렸어요'); try{ setCarUI(); }catch(e){} };

G3.register('bus',{
  build:function(G){ root=new T.Group(); root.name='bus'; G.scene.add(root); },
  update:function(dt,G){ var st=G.state(), P=st.P; if(dt>0.1) dt=0.1;
    if(!BUS.ready){ if(st.MODE!=='hub') return; TR=window.TRAFFIC; if(!TR||!TR.routes||!TR.routes.length||!TR.roadPath||!window.BLD_REG||!window.BLD_REG.length) return;
      if(!queue.length&&!BUS.lines.length&&!BUS._q){ BUS._q=1; DEFS.forEach(function(d,i){ queue.push([d,i]); }); }
      if(queue.length){ var q=queue.shift(); try{ makeLine(q[0],q[1]); }catch(e){ console.warn('[bus]',e); window.__busErr=String(e&&e.stack||e); } if(!queue.length){ finishStops(); BUS.ready=true; window.__bus={lines:BUS.lines.length,stops:BUS.stops.length,buses:BUS.buses.length}; } }
      return; }
    root.visible=st.MODE==='hub'; if(st.MODE!=='hub'){ if(BUS.riding&&CUR){ CUR.rider=false; BUS.riding=false; CUR=null; P.seat=null; st.M3.seat=null; st.D3.seat=null; } return; }
    for(var i=0;i<BUS.buses.length;i++){ var b=BUS.buses[i]; if(b.off){ b.m.root.visible=false; continue; } /* 내가 기사일 때 같은 노선 버스는 쉰다 */ if(b.did){ b.did=0; continue; } stepBus(b,dt); place(b,dt,P); }
    if(BUS.stale===undefined&&BUS.ready&&window.GROUNDMAP&&GROUNDMAP.stops2){ var BD=window.BUSLINE_DATA, sg=BD?BUS.sig():0; BUS.stale=BD&&Math.abs(sg-BD.sig)>2?[sg,BD.sig]:null; if(BUS.stale) console.warn('[bus] 도로망이 바뀜: tools/make_buslines.js 를 다시 돌려야 함'); }
    if(!BUS.dried&&BUS.ready&&window.GROUNDMAP&&GROUNDMAP.stops2){ try{ dryStops(); }catch(e){ BUS.dried=[]; console.warn('[bus]',e); } }
    for(var j=0;j<BUS.stops.length;j++){ var sp=BUS.stops[j]; if(sp.mesh) sp.mesh.visible=Math.abs(sp.x-P.px)<140&&Math.abs(sp.z-P.pz)<140; } }
});
})();
