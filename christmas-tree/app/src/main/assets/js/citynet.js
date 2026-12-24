/* citynet.js — 🛣️ 도시 도로망: 격자형 간선(6/4차선)·이면도로(2차선) + 인도 + 중앙선/차선/갓길 표시.
 *  · 한국식 우측통행(차선은 진행 방향의 오른쪽)이며, window.ROADS2 로 traffic.js 가 NPC 차/자전거/킥보드를 달리게 한다.
 *  · 건물·물·호수·언덕에 막히면 옆으로 우회(DP)하거나 그 구간만 끊는다. 이후에 지어지는 건물은 WORLD_RESERVE 로 도로를 피한다. */
(function(){
'use strict';
if(!window.G3||!window.COL) return;
var COL=window.COL, LW=2.9, SW=1.5;
function gy(x,z){ return window.GH?window.GH(x,z):0; }
window.WORLD_RESERVE=window.WORLD_RESERVE||[];
window.ROADS2=[];
var X0=-285, X1=285, Z0=8, Z1=1048, STEP=3, OFS=1.5, NO=12;   // 우회 후보: ±18

// 도로 종류: 한쪽 차선 수 nl, 중앙분리대 반폭 med
var KIND={ L6:{nl:3,med:0.8,name:'6차선'}, L4:{nl:2,med:0.14,name:'4차선'}, L2:{nl:1,med:0.14,name:'2차선'} };
function half(k){ return k.med+k.nl*LW; }
var LINES=[];
function rh(n){ var x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); }
function wiggle(a,seed,amp){ return amp*(Math.sin(a/95+seed*2.1)*0.7+Math.sin(a/41+seed*5.3)*0.3); }
function wig2(a,seed,amp){ return amp*(Math.sin(a/52+seed*2.1)*0.62+Math.sin(a/27+seed*5.3)*0.38); }   // 짧은 파장 섞인 굽이(촘촘한 격자가 직각으로 보이지 않게)
function polyOf(pts){ var out=[], i; for(i=0;i<pts.length-1;i++){ var A=pts[i], B=pts[i+1], L=Math.hypot(B[0]-A[0],B[1]-A[1]), n=Math.max(1,Math.round(L/STEP)); for(var k=(i?1:0);k<=n;k++){ var f=k/n; out.push([A[0]+(B[0]-A[0])*f, A[1]+(B[1]-A[1])*f]); } } return out; }
(function(){ var x, z, i, sd=1;
  // 격자형 이면/간선: 간격과 선형에 변화를 줌 (실제 도시처럼 휘어지고 불규칙)
  x=-255; i=0; while(x<260){ var kind=(i%2===1)?KIND.L4:KIND.L2; if(i===3) kind=KIND.L6; sd++; var amp=(kind===KIND.L2?10:22), pts=[];
    for(var a=Z0;a<=Z1;a+=20) pts.push([x+wiggle(a,sd,amp),a]); LINES.push({k:kind,P0:polyOf(pts),art:kind!==KIND.L2}); x+=70+rh(sd)*45; i++; }
  z=30; i=0; while(z<1045){ var kind2=(i%2===0)?KIND.L4:KIND.L2; sd++; var amp2=(kind2===KIND.L2?10:22), pts2=[];
    for(var a2=X0;a2<=X1;a2+=20) pts2.push([a2,z+wiggle(a2,sd,amp2)]); LINES.push({k:kind2,P0:polyOf(pts2),art:kind2!==KIND.L2}); z+=70+rh(sd+50)*45; i++; }
  // 대각선 연결로(2~4차선) — 격자 사이를 가로지름
  for(i=0;i<11;i++){ var sx=-240+rh(i*3+1)*480, sz=40+rh(i*3+2)*980, ang=(rh(i*3+3)*Math.PI), len=170+rh(i*5+9)*200, pts3=[], n3=Math.round(len/20);
    for(var q=0;q<=n3;q++){ var t=q*20, wob=wiggle(t,i+7,14); pts3.push([sx+Math.cos(ang)*t-Math.sin(ang)*wob, sz+Math.sin(ang)*t+Math.cos(ang)*wob]); }
    (function(){ var best=[], run=[]; pts3.forEach(function(q){ if(q[0]>=-288&&q[0]<=288&&q[1]>=10&&q[1]<=1046) run.push(q); else { if(run.length>best.length) best=run; run=[]; } }); if(run.length>best.length) best=run;   // 월드 밖으로 나간 부분은 자른다
      if(best.length>=4) LINES.push({k:(i%4===0)?KIND.L4:KIND.L2,P0:polyOf(best)}); })(); }
  // 중앙 남북 대로(6차선, 완만한 곡선) — 옆으로 철도가 나란히 달림(동탄역 풍)
  (function(){ var pts4=[]; for(var a4=Z0;a4<=Z1;a4+=20) pts4.push([-4+wiggle(a4,3.3,9),a4]); LINES.push({k:KIND.L6,P0:polyOf(pts4),art:true,trunk:true}); })();
  // 중앙부 촘촘한 격자(아파트 단지 블록): 가는 골목 + 중간 도로
  (function(){ var xs=-140, j2=0, sd2=237; while(xs<=140){ sd2++; if(Math.abs(xs)>22){ var p5=[]; for(var a5=Z0;a5<=Z1;a5+=20) p5.push([xs+wig2(a5,sd2,5),a5]); LINES.push({k:(j2%3===0)?KIND.L4:KIND.L2,P0:polyOf(p5),art:j2%3===0}); } xs+=34+rh(sd2)*10; j2++; }
    var zz=60; j2=0; while(zz<1040){ sd2++; var p6=[]; for(var a6=-150;a6<=150;a6+=20) p6.push([a6,zz+wig2(a6,sd2,5)]); LINES.push({k:(j2%3===1)?KIND.L4:KIND.L2,P0:polyOf(p6),art:j2%3===1}); zz+=34+rh(sd2+70)*10; j2++; } })();
  // 동쪽 신시가지(LAYOUT.annex) 도로망: layout_net.js 가 설계한 곡선 대로·방사/원호 중로·순환로·골목
  if(window.LAYOUT&&LAYOUT.roadLines) LAYOUT.roadLines().forEach(function(l){ LINES.push({k:KIND[l.kind]||KIND.L4,P0:polyOf(l.pts),art:!!l.art,cul:!!l.cul,net:1}); });
  // 순환로(링) — 호수·광장 둘레처럼
  for(i=0;i<5;i++){ var cx=-200+rh(i*7+2)*400, cz=60+rh(i*7+5)*940, R=45+rh(i*7+8)*60, ptsr=[], m=Math.round(R*2*Math.PI/18);
    for(var w=0;w<=m;w++){ var an=w/m*Math.PI*2, rr=R*(1+0.12*Math.sin(an*3+i)); ptsr.push([cx+Math.cos(an)*rr,cz+Math.sin(an)*rr]); }
    LINES.push({k:(i%3===0)?KIND.L4:KIND.L2,P0:polyOf(ptsr)}); }
})();

var BRg=null, BRa=null, BRn=-1, BRC=12;   // 큰 예약 원의 격자 색인(반경 12 이하 질의)
function bigReserved(x,z,r){ var R=window.__reserve0||[]; if(r<=12){ if(BRa!==R||BRn!==R.length){ BRa=R; BRn=R.length; BRg={}; R.forEach(function(q){ if(q[3]==='rz'||!(q[2]>=4)) return; var e=q[2]+12; for(var a=Math.floor((q[0]-e)/BRC);a<=Math.floor((q[0]+e)/BRC);a++) for(var b=Math.floor((q[1]-e)/BRC);b<=Math.floor((q[1]+e)/BRC);b++){ var k=(a+512)*4096+b+512; (BRg[k]||(BRg[k]=[])).push(q); } }); }
    var l=BRg[(Math.floor(x/BRC)+512)*4096+Math.floor(z/BRC)+512]; if(l) for(var g=0;g<l.length;g++){ var p=l[g]; if(Math.hypot(x-p[0],z-p[1])<r+p[2]) return true; } return false; }
  for(var i=0;i<R.length;i++){ var q=R[i]; if(q[3]==='rz') continue; if(q[2]>=4 && Math.hypot(x-q[0],z-q[1])<r+q[2]) return true; } return false; }
function solid(x,z,r){ var q=COL.resolve(x,z,r); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.05; }
function freeAt(x,z,hw,tx,tz){
  if(COL.inWater(x,z)||solid(x,z,hw+0.3)||bigReserved(x,z,hw*0.6)) return false;
  var nx=-tz, nz=tx; if(COL.inWater(x+nx*hw,z+nz*hw)||COL.inWater(x-nx*hw,z-nz*hw)) return false;
  return true; }

var ACC=[], AH={}, AHS=10;   // 이미 확정된 도로 샘플(중복·평행 겹침 방지)
function nearAcc(x,z,d){ var cx=Math.floor(x/AHS), cz=Math.floor(z/AHS), r=Math.ceil(d/AHS); for(var i=-r;i<=r;i++) for(var j=-r;j<=r;j++){ var l=AH[(cx+i)+','+(cz+j)]; if(!l) continue; for(var k=0;k<l.length;k++) if(Math.hypot(x-l[k][0],z-l[k][1])<d) return true; } return false; }
function addAcc(P){ P.forEach(function(p){ var key=Math.floor(p[0]/AHS)+','+Math.floor(p[1]/AHS); (AH[key]||(AH[key]=[])).push(p); }); }

function planLine(L){
  var B=L.P0, n=B.length, hw=half(L.k)+0.2, S=[], i, j;
  for(i=0;i<n;i++){ var a=B[Math.max(0,i-1)], c=B[Math.min(n-1,i+1)], dx=c[0]-a[0], dz=c[1]-a[1], l=Math.hypot(dx,dz)||1, tx=dx/l, tz=dz/l, nx=-tz, nz=tx, mask=[], any=false;
    for(j=-NO;j<=NO;j++){ var off=j*OFS, x=B[i][0]+nx*off, z=B[i][1]+nz*off, ok=freeAt(x,z,hw,tx,tz);
      if(ok){ var g0=gy(x,z), g1=gy(x+tx*STEP,z+tz*STEP); if(Math.abs(g1-g0)>0.9) ok=false; }
      mask.push(ok); if(ok) any=true; }
    S.push({x:B[i][0],z:B[i][1],nx:nx,nz:nz,mask:mask,any:any}); }
  window.__cnD=window.__cnD||{runs:0,dups:0,nodp:0,samples:0,any:0}; S.forEach(function(q){ window.__cnD.samples++; if(q.any) window.__cnD.any++; });
  var pieces=[], run=[];
  for(i=0;i<=S.length;i++){ if(i<S.length&&S[i].any) run.push(i); else { if(run.length>=4) pieces.push(run); run=[]; } }
  var out=[];
  function emit(run,js,m){ var P=[], k; for(k=0;k<m;k++){ var jj=js[k], s0=S[run[k]]; if(k>0&&k<m-1){ var avg=Math.round((js[k-1]+js[k]*2+js[k+1])/4); if(s0.mask[avg]) jj=avg; }
      var off=(jj-NO)*OFS; P.push([s0.x+s0.nx*off, s0.z+s0.nz*off]); }
    if(P.length<4) return;
    var dup=0; P.forEach(function(p){ if(nearAcc(p[0],p[1],half(L.k)+3.5)) dup++; }); if(dup>P.length*0.5) return;
    addAcc(P); out.push(P); }
  pieces.forEach(function(run){ var m=run.length, cost=[], from=[], k, st=0;   // 전진 불가한 지점에서 구간을 끊고 다시 시작
    function init(k0){ cost[k0]=new Array(2*NO+1).fill(1e9); from[k0]=new Array(2*NO+1).fill(-1); for(j=0;j<=2*NO;j++) if(S[run[k0]].mask[j]) cost[k0][j]=Math.abs(j-NO)*0.3; }
    function finish(end){ var bj=-1, bc=1e9; for(j=0;j<=2*NO;j++) if(cost[end][j]<bc){ bc=cost[end][j]; bj=j; } if(bj<0) return; var len=end-st+1, js=new Array(len); js[len-1]=bj; for(var q=end;q>st;q--) js[q-st-1]=from[q][js[q-st]];
      emit(run.slice(st,end+1),js,len); }
    init(0);
    for(k=1;k<m;k++){ cost[k]=new Array(2*NO+1).fill(1e9); from[k]=new Array(2*NO+1).fill(-1); var any=false;
      for(j=0;j<=2*NO;j++){ if(!S[run[k]].mask[j]) continue; var best=1e9, bf=-1;
        for(var d=-1;d<=1;d++){ var pj=j+d; if(pj<0||pj>2*NO) continue; var c=cost[k-1][pj]; if(c>=1e9) continue; c+=Math.abs(d)*0.6+Math.abs(j-NO)*0.3; if(c<best){ best=c; bf=pj; } }
        cost[k][j]=best; from[k][j]=bf; if(best<1e9) any=true; }
      if(!any){ finish(k-1); st=k; init(k); } }
    finish(m-1); });
  return out;
}

/* ── 메시 빌더(청크별 병합) ── */
var CH=150;
function mkAcc(){ return {pos:[],idx:[]}; }
window.STRIPTAPER=function(i,n,tap){ var d=99; if(tap&1) d=i; if(tap&2) d=Math.min(d,n-1-i); if(n<6||d>3) return 1; return [.04,.62,.86,.97][d]; }; // 인도 끝을 연석 쪽으로 둥글게 좁힌다
function strip(acc,P,off,hw,y,from,to,tap){   // P 의 [from,to] 구간 리본(넓은 띠는 가로로 잘게 나눠 지면을 따라간다)
  var base=acc.pos.length/3, n=0, M=1, i, m;
  if(hw>=2.4){ var dv=0; for(i=from;i<=to;i+=1){ var a0=P[Math.max(0,i-1)], b0=P[Math.min(P.length-1,i+1)], dx0=b0[0]-a0[0], dz0=b0[1]-a0[1], l0=Math.hypot(dx0,dz0)||1, nx0=-dz0/l0, nz0=dx0/l0, cx0=P[i][0]+nx0*off, cz0=P[i][1]+nz0*off, g1=gy(cx0+nx0*hw,cz0+nz0*hw), g2=gy(cx0-nx0*hw,cz0-nz0*hw), gm=gy(cx0,cz0), g3=gy(cx0+nx0*hw*0.5,cz0+nz0*hw*0.5), g4=gy(cx0-nx0*hw*0.5,cz0-nz0*hw*0.5); dv=Math.max(dv,Math.abs(gm-(g1+g2)/2),Math.abs(g3-(g1*0.5+gm*0.5)),Math.abs(g4-(g2*0.5+gm*0.5))); if(dv>0.3) break; } M=dv>0.3?Math.ceil(hw*2/1.8):(dv>0.12?Math.ceil(hw*2/3.6):1);
    if(dv>0.6){ var Q=[], i2; for(i2=from;i2<=to;i2++){ Q.push(P[i2]); if(i2<to){ var mA=P[i2], mB=P[i2+1]; Q.push([(mA[0]+mB[0])/2,(mA[1]+mB[1])/2]); } } P=Q; from=0; to=Q.length-1; } }
  var CV=window.ROADCURVE(P,from,to); if(tap===3&&CV.length<8) return; /* 교차로 사이 6m 안팎의 짧은 인도 토막은 두지 않는다 */ for(i=0;i<CV.length;i++){ var nx=CV[i][2], nz=CV[i][3], cx=CV[i][0]+nx*off, cz=CV[i][1]+nz*off;
    var tf=tap?window.STRIPTAPER(i,CV.length,tap):1, ti=off<0?hw:-hw; for(m=0;m<=M;m++){ var t=ti+(hw-2*hw*m/M-ti)*tf, x1=cx+nx*t, z1=cz+nz*t; acc.pos.push(x1,gy(x1,z1)+y+0.105,z1); } n++; }
  var R=M+1; for(i=0;i<n-1;i++) for(m=0;m<M;m++){ var q=base+i*R+m; acc.idx.push(q,q+1,q+R, q+1,q+R+1,q+R); } }

G3.register('citynet',{ build:function(G){
  var T=G.THREE, g=new T.Group(); g.name='citynet'; G.scene.add(g); this._g=g;
  window.__reserve0=(window.WORLD_RESERVE||[]).slice(); try{ if(window.WATERROUND) WATERROUND.compute(); }catch(e){ console.warn('[waterround]',e); }
  var M={ asp:G.mat(0x585b63,{roughness:0.95}), walk:G.mat(0xcfc9bb,{roughness:1}), curb:G.mat(0xa8a49a,{roughness:1}), yel:G.mat(0xf4d03a,{roughness:0.8}), wht:G.mat(0xeeeeee,{roughness:0.8}), med:G.mat(0x6aa860,{roughness:1}), ball:G.mat(0xb3ab9c,{roughness:1}), rail:G.mat(0xc9ccd2,{roughness:0.5,metalness:0.4}), slp:G.mat(0x4a3a2c,{roughness:1}) };
  var PO={ball:-13,slp:-14,rail:-15,asp:-16,walk:-17,curb:-17,yel:-18,wht:-18,med:-17}; Object.keys(PO).forEach(function(k){ var m=M[k]; m.polygonOffset=true; m.polygonOffsetFactor=PO[k]; m.polygonOffsetUnits=PO[k]; });
  var chunks={};
  function acc(key,mk){ var c=chunks[key]||(chunks[key]={}); return c[mk]||(c[mk]=mkAcc()); }
  // 모든 도로의 중심 샘플 공간해시(교차로에서 차선·인도 생략용)
  /* ── 🏞️ 하천(신갈천 풍): 곡선으로 굽이치는 개울. 양안 둑·산책 보도, 다리 4곳. 건물/솔리드를 DP 로 피해 흐른다 ── */
  var RIVER=null;
  (function(){
    var ZS=127, ZE=397, DZ=6, nz=Math.round((ZE-ZS)/DZ)+1, NK=24, KS=3, i, j, k;
    function corridorFree(x,z){ if(z>=ZE-4) return x>=127&&x<=145; var dxs=[-11,-5.5,0,5.5,11], dzs=[-3,0,3], a, b; for(a=0;a<dxs.length;a++) for(b=0;b<dzs.length;b++){ var px=x+dxs[a], pz=z+dzs[b]; if(COL.inWater(px,pz)||solid(px,pz,1.3)||bigReserved(px,pz,2)) return false; } if(Math.abs(gy(x+13,z)-gy(x,z))>1.2||Math.abs(gy(x-13,z)-gy(x,z))>1.2) return false; return true; }
    var bases=[135,160,185,110,215,90,-185], xs=null, bi;
    for(bi=0;bi<bases.length&&!xs;bi++){
      var bx=bases[bi], base=[], mask=[], cost=[], from=[], ok=true;
      for(i=0;i<nz;i++){ var z=ZS+i*DZ, b0=bx+20*Math.sin(z/58+bi)+9*Math.sin(z/23+1.3+bi); base.push(b0); var m=[]; for(k=-NK;k<=NK;k++) m.push(corridorFree(b0+k*KS,z)); mask.push(m); if(m.indexOf(true)<0){ ok=false; (window.__riverFail=window.__riverFail||[]).push([bx,z]); break; } }
      if(!ok) continue;
      for(i=0;i<nz;i++){ cost.push(new Array(2*NK+1).fill(1e9)); from.push(new Array(2*NK+1).fill(-1)); for(j=0;j<=2*NK;j++){ if(!mask[i][j]) continue; if(i===0){ cost[i][j]=Math.abs(j-NK)*0.2; continue; } var best=1e9, bf=-1; for(var d=-3;d<=3;d++){ var pj=j+d; if(pj<0||pj>2*NK) continue; var c=cost[i-1][pj]; if(c>=1e9) continue; c+=Math.abs(d)*0.9+Math.abs(j-NK)*0.12; if(c<best){ best=c; bf=pj; } } cost[i][j]=best; from[i][j]=bf; } }
      (function(){ for(var r2=0;r2<nz;r2++){ if(Math.min.apply(null,cost[r2])>=1e9){ (window.__riverDP=window.__riverDP||[]).push([bx,ZS+r2*DZ]); return; } } })(); var ej=-1, ec=1e9; for(j=0;j<=2*NK;j++) if(cost[nz-1][j]<ec){ ec=cost[nz-1][j]; ej=j; } if(ej<0) continue;
      var js=new Array(nz); js[nz-1]=ej; for(i=nz-1;i>0;i--) js[i-1]=from[i][js[i]];
      xs=js.map(function(jj,ii){ return base[ii]+(jj-NK)*KS; }); window.__riverBase=bx;
    }
    if(!xs){ window.__river={fail:true}; return; }
    for(var it=0;it<6;it++){ var q=xs.slice(); for(i=1;i<nz-1;i++) q[i]=(xs[i-1]+xs[i]*2+xs[i+1])/4; xs=q; }
    // 3 단위 간격으로 조밀화(z 에 대해 단조)
    var P=[], hwA=[], S=3; for(var zz=ZS; zz<=ZE; zz+=S){ var f=(zz-ZS)/DZ, i0=Math.min(nz-2,Math.floor(f)), t=f-i0, x=xs[i0]*(1-t)+xs[i0+1]*t; P.push([x,zz]); hwA.push(5.6+1.5*Math.sin(zz/41+0.8)+0.8*Math.sin(zz/17)); }
    var n=P.length, TN=[]; for(i=0;i<n;i++){ var a=P[Math.max(0,i-1)], c2=P[Math.min(n-1,i+1)], dx=c2[0]-a[0], dz=c2[1]-a[1], l=Math.hypot(dx,dz)||1; TN.push([dx/l,dz/l]); }
    // 시작: 둥근 샘못
    var BZ=[168,236,300,362], BR=[], BH=9.5;
    function crossFree(ii){ var nx=-TN[ii][1], nz2=TN[ii][0]; for(var s=-42;s<=42;s+=3){ var x=P[ii][0]+nx*s, z=P[ii][1]+nz2*s; if(Math.abs(s)<hwA[ii]+3) continue; if(solid(x,z,1.6)||COL.inWater(x,z)||bigReserved(x,z,2)) return false; } return true; }
    BZ.forEach(function(bz){ var bi2=Math.round((bz-ZS)/S), pick=-1; for(var dd=0;dd<=9&&pick<0;dd++){ var c1=[bi2+dd,bi2-dd]; for(var cc=0;cc<2;cc++){ var ci=c1[cc]; if(ci>3&&ci<P.length-8&&crossFree(ci)&&BR.every(function(o){ return Math.abs(o.i-ci)>=12; })){ pick=ci; break; } } } if(pick<0) return; bi2=pick; BR.push({i:bi2,x:P[bi2][0],z:P[bi2][1],tx:TN[bi2][0],tz:TN[bi2][1],w:hwA[bi2]}); });
    function inGap(x,z,hh){ for(var b=0;b<BR.length;b++){ var B=BR[b], dx=x-B.x, dz=z-B.z; if(Math.abs(dx*B.tx+dz*B.tz)<(hh||BH)&&Math.abs(-dx*B.tz+dz*B.tx)<B.w+6) return true; } return false; }
    var HH={}, HC=10; P.forEach(function(p,ii){ var key=Math.floor(p[0]/HC)+','+Math.floor(p[1]/HC); (HH[key]||(HH[key]=[])).push(ii); });
    function riverWater(x,z){ if(z>ZE+10||z<ZS-12) return false; var cx=Math.floor(x/HC), cz=Math.floor(z/HC), hit=false, a, b, l, m;
      for(a=-1;a<=1&&!hit;a++) for(b=-1;b<=1&&!hit;b++){ l=HH[(cx+a)+','+(cz+b)]; if(!l) continue; for(m=0;m<l.length;m++){ var ii=l[m], p=P[ii], w=hwA[ii]; if(Math.hypot(x-p[0],z-p[1])<w) { hit=true; break; } } }
      if(!hit&&Math.hypot(x-P[0][0],z-P[0][1])<ZS+0&&false) hit=true;
      if(!hit&&Math.hypot(x-P[0][0],z-(P[0][1]-4))<9.5) hit=true;
      return hit&&!inGap(x,z); }
    if(COL.carve) COL.carve(riverWater); else COL.water(riverWater);
    var prevKW=window.KNOWN_WATER; window.KNOWN_WATER=function(x,z,m){ if(prevKW&&prevKW(x,z,m)) return true; m=m||0; for(var cz2=Math.floor((z-m-8)/HC); cz2<=Math.floor((z+m+8)/HC); cz2++) for(var cx2=Math.floor((x-m-8)/HC); cx2<=Math.floor((x+m+8)/HC); cx2++){ var l=HH[cx2+','+cz2]; if(!l) continue; for(var q2=0;q2<l.length;q2++){ var p=P[l[q2]]; if(Math.hypot(x-p[0],z-p[1])<hwA[l[q2]]+m) return true; } } return false; };
    // 다리: 하천을 가로지르는 4차선 도로(교량 구간은 물이 아님) + 난간 충돌
    BR.forEach(function(B){ var nx=-B.tz, nz2=B.tx, pts=[]; for(var s=-80;s<=80;s+=20) pts.push([B.x+nx*s,B.z+nz2*s]); LINES.push({k:KIND.L4,P0:polyOf(pts),art:true,bridge:true});
      for(var sd=-1;sd<=1;sd+=2){ var ex=B.x+B.tx*sd*(BH-0.2), ez=B.z+B.tz*sd*(BH-0.2), L=B.w+2.5; COL.fence(ex-nx*L,ez-nz2*L,ex+nx*L,ez+nz2*L,0.18); } });
    // 메시
    var M2={ water:null };
    var cv=document.createElement('canvas'); cv.width=64; cv.height=128; var cx3=cv.getContext('2d'); cx3.fillStyle='#4f9ad6'; cx3.fillRect(0,0,64,128); cx3.strokeStyle='rgba(255,255,255,0.35)'; cx3.lineWidth=2; for(var r=0;r<14;r++){ var yy=r*9.5, xx=6+((r*37)%48); cx3.beginPath(); cx3.moveTo(xx,yy); cx3.quadraticCurveTo(xx+5,yy+6,xx+1,yy+12); cx3.stroke(); }
    var wt=new T.CanvasTexture(cv); wt.wrapS=wt.wrapT=T.RepeatWrapping; M2.tex=wt;
    var wm=G.mat(0x5aa4de,{roughness:0.25,metalness:0.05}); wm.map=wt; wm.polygonOffset=true; wm.polygonOffsetFactor=-14; wm.polygonOffsetUnits=-14; wm.side=T.DoubleSide;
    function ribbon(o0,o1,y,mat,name,skipGap,vs){ var pos=[], idx=[], uv=[], ind=[], lastOk=false, side;
      for(side=-1;side<=1;side+=2){ var base=pos.length/3, vv=0; for(i=0;i<n;i++){ var nx=-TN[i][1], nz3=TN[i][0], w=hwA[i], a0=side*(w+o0), a1=side*(w+o1); if(o0===null){ a0=-w; a1=w; }
          var x0=P[i][0]+nx*a0, z0=P[i][1]+nz3*a0, x1=P[i][0]+nx*a1, z1=P[i][1]+nz3*a1; pos.push(x0,gy(x0,z0)+y,z0, x1,gy(x1,z1)+y,z1); uv.push(0,i*S/vs, 1,i*S/vs); }
        for(i=0;i<n-1;i++){ var mx=(P[i][0]+P[i+1][0])/2, mz=(P[i][1]+P[i+1][1])/2; if(skipGap&&inGap(mx,mz,BH+2.2)) continue; var q=base+i*2; idx.push(q,q+1,q+2, q+1,q+3,q+2); } if(o0===null) break; }
      var geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(pos,3)); geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); geo.setIndex(idx); geo.computeVertexNormals(); var me=new T.Mesh(geo,mat); me.name=name; me.frustumCulled=false; g.add(me); return me; }
    function pm(c,po,rough){ var m=G.mat(c,{roughness:rough==null?1:rough}); m.polygonOffset=true; m.polygonOffsetFactor=po; m.polygonOffsetUnits=po; m.side=T.DoubleSide; return m; }
    ribbon(null,null,0.135,wm,'river_water',false,16);
    ribbon(0,0.8,0.15,pm(0xa8a49a,-17),'river_edge',true,16);          // 석축 가장자리
    ribbon(0.8,3.4,0.145,pm(0x7fbf62,-16),'river_bank',true,16);        // 풀 둑
    ribbon(3.4,5.7,0.15,pm(0xd2cdbf,-17),'river_walk',true,16);         // 산책 보도
    // 다리 상판 + 난간
    var deckM=pm(0xb4b0a6,-15), railM=G.mat(0x9a968c,{roughness:0.9});
    BR.forEach(function(B){ var nx=-B.tz, nz2=B.tx, L=B.w+6, pos=[], idx=[], gx=B.x, gz=B.z;
      [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(c){ var px=gx+B.tx*c[0]*BH+nx*c[1]*L, pz=gz+B.tz*c[0]*BH+nz2*c[1]*L; pos.push(px,gy(gx,gz)+0.14,pz); }); idx.push(0,1,2,0,2,3);
      var geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(pos,3)); geo.setIndex(idx); geo.computeVertexNormals(); var dk=new T.Mesh(geo,deckM); dk.name='river_deck'; g.add(dk);
      for(var sd=-1;sd<=1;sd+=2){ var rl=(B.w+2.5)*2, bx2=gx+B.tx*sd*(BH-0.2), bz2=gz+B.tz*sd*(BH-0.2), bm=new T.Mesh(new T.BoxGeometry(0.36,0.9,rl),railM); bm.position.set(bx2,gy(gx,gz)+0.55,bz2); bm.rotation.y=Math.atan2(nx,nz2); bm.name='river_rail'; g.add(bm); } });
    // 예약: 도로 계획 단계에서는 다리 부근을 비워 두고, 완료 후 건물용으로 전체 예약
    var resFull=[], resRoad=[]; for(i=0;i<n;i+=2){ var p=P[i], r0=hwA[i]+5.2; resFull.push([p[0],p[1],r0]); var nearB=false; for(var b=0;b<BR.length;b++) if(Math.hypot(p[0]-BR[b].x,p[1]-BR[b].z)<30) nearB=true; if(!nearB) resRoad.push([p[0],p[1],r0+1]); }
    resRoad.forEach(function(q){ window.__reserve0.push(q); });
    RIVER={P:P,hw:hwA,BR:BR,resFull:resFull,mat:wm,tex:wt};
    window.__river={pts:n,bridges:BR.map(function(B){ return [Math.round(B.x),Math.round(B.z)]; }),base:window.__riverBase,length:Math.round(n*S)};
    window.RIVER={P:P,hw:hwA,bridges:BR,inWater:riverWater};
  })();
  this._riverTex=RIVER&&RIVER.tex;
  var HS=10, hash={};
  var plans=[];
  LINES.sort(function(a,b){ return b.k.nl-a.k.nl; });
  LINES.forEach(function(L){ var pcs=planLine(L)||[]; pcs.forEach(function(P){ plans.push({L:L,P:P}); }); });
  /* 코너 라운딩: 꺾임·들쭉날쭉한 점을 이동평균으로 둥글게(끝점 고정, 이동량 제한) — 도로가 뾰족하게 꺾이지 않음 */
  plans.forEach(function(pl){ var P=pl.P, n=P.length; if(n<5) return; var O=P.map(function(q){ return q.slice(); });
    for(var it=0;it<4;it++){ var Q=P.map(function(q){ return q.slice(); });
      for(var i=1;i<n-1;i++){ var a=P[Math.max(0,i-2)], b=P[i-1], c=P[i], d=P[i+1], e=P[Math.min(n-1,i+2)]; var nx=(a[0]+2*b[0]+3*c[0]+2*d[0]+e[0])/9, nz=(a[1]+2*b[1]+3*c[1]+2*d[1]+e[1])/9;
        var mx=nx-O[i][0], mz=nz-O[i][1], m=Math.hypot(mx,mz); if(m>2.6){ nx=O[i][0]+mx/m*2.6; nz=O[i][1]+mz/m*2.6; } if(COL.inWater(nx,nz)) continue; Q[i]=[nx,nz]; }
      pl.P=P=Q; } });
  /* ── 끊어진 길 이어 붙이기: 막다른 끝(물가·맵 가장자리 제외)을 A* 로 가까운 도로에 연결, 못 잇는 짧은 토막은 제거 ── */
  (function heal(){
    function Heap(){ this.a=[]; } Heap.prototype.push=function(v){ var a=this.a,i=a.length; a.push(v); while(i>0){ var p=(i-1)>>1; if(a[p][0]<=a[i][0]) break; var t=a[p]; a[p]=a[i]; a[i]=t; i=p; } }; Heap.prototype.pop=function(){ var a=this.a, top=a[0], last=a.pop(); if(a.length){ a[0]=last; var i=0,n=a.length; for(;;){ var l=i*2+1,r=l+1,m=i; if(l<n&&a[l][0]<a[m][0]) m=l; if(r<n&&a[r][0]<a[m][0]) m=r; if(m===i) break; var t=a[m]; a[m]=a[i]; a[i]=t; i=m; } } return top; }; Heap.prototype.size=function(){ return this.a.length; };
    var CELL=3, LC={k:KIND.L2}, HW=half(KIND.L2)+0.3, HS2=12, H2={};
    function rebuildHash(){ H2={}; plans.forEach(function(pl,pi){ pl.P.forEach(function(p,si){ var key=Math.floor(p[0]/HS2)+','+Math.floor(p[1]/HS2); (H2[key]||(H2[key]=[])).push([p[0],p[1],pi,si,half(pl.L.k)]); }); }); }
    function nearRoad(x,z,pi,skipEnd,P){ var cx=Math.floor(x/HS2), cz=Math.floor(z/HS2), best=null;
      for(var i=-2;i<=2;i++) for(var j=-2;j<=2;j++){ var l=H2[(cx+i)+','+(cz+j)]; if(!l) continue; for(var k=0;k<l.length;k++){ var q=l[k]; if(q[2]===pi && Math.abs(q[3]-skipEnd)<12) continue; var d=Math.hypot(x-q[0],z-q[1]); if(d<q[4]+2.5 && (!best||d<best[0])) best=[d,q]; } }
      return best; }
    function pass(x,z){ if(COL.inWater(x,z)||COL.inWater(x+3,z)||COL.inWater(x-3,z)||COL.inWater(x,z+3)||COL.inWater(x,z-3)) return false; if(solid(x,z,HW)) return false; if(bigReserved(x,z,2)) return false; if(Math.abs(gy(x+CELL,z)-gy(x,z))>0.9||Math.abs(gy(x,z+CELL)-gy(x,z))>0.9) return false; return true; }
    function astar(sx,sz,pi,skipEnd){ var open=new Heap(), came={}, g={}, closed={}, N=0;
      function key(ix,iz){ return ix+','+iz; } var six=Math.round(sx/CELL), siz=Math.round(sz/CELL), sk=key(six,siz); g[sk]=0; open.push([0,six,siz]); came[sk]=null;
      var cache={}; function ok(ix,iz){ var k=key(ix,iz); if(cache[k]===undefined) cache[k]=pass(ix*CELL,iz*CELL); return cache[k]; }
      while(open.size()&&N<3500){ var cur=open.pop(), ck=key(cur[1],cur[2]); if(closed[ck]) continue; closed[ck]=1; N++;
        var cx=cur[1]*CELL, cz=cur[2]*CELL; if(N>8){ var nr=nearRoad(cx,cz,pi,skipEnd); if(nr){ var path=[], k=ck; while(k){ var ps=k.split(','); path.push([+ps[0]*CELL,+ps[1]*CELL]); k=came[k]; } path.reverse(); path.push([nr[1][0],nr[1][1]]); return path; } }
        if(g[ck]>40) continue;
        for(var dx=-1;dx<=1;dx++) for(var dz=-1;dz<=1;dz++){ if(!dx&&!dz) continue; var nx=cur[1]+dx, nz=cur[2]+dz, nk=key(nx,nz); if(closed[nk]) continue; if(!(nx===six&&nz===siz)&&!ok(nx,nz)) continue; var ng=g[ck]+(dx&&dz?1.41:1); if(g[nk]===undefined||ng<g[nk]){ g[nk]=ng; came[nk]=ck; open.push([ng,nx,nz]); } } }
      return null; }
    function smooth(path){ var P=path.map(function(q){ return q.slice(); }); for(var it=0;it<3;it++) for(var i=1;i<P.length-1;i++){ P[i]=[(P[i-1][0]+P[i][0]*2+P[i+1][0])/4,(P[i-1][1]+P[i][1]*2+P[i+1][1])/4]; } return P; }
    for(var round=0;round<3;round++){ rebuildHash(); var added=0, drop=[];
      plans.forEach(function(pl,pi){ var P=pl.P; if(pl.L.cul) return; [0,P.length-1].forEach(function(ei){ var q=P[ei], q2=P[ei===0?Math.min(2,P.length-1):Math.max(0,P.length-3)]; var dx=q[0]-q2[0], dz=q[1]-q2[1], l=Math.hypot(dx,dz)||1; dx/=l; dz/=l;
          if(nearRoad(q[0],q[1],pi,ei,P)) return; var edge=Math.abs(q[0])>278||q[1]<12||q[1]>1042; if(edge) return; for(var d=2;d<=14;d+=3) if(COL.inWater(q[0]+dx*d,q[1]+dz*d)) return;
          var path=astar(q[0],q[1],pi,ei); if(path&&path.length>=2){ var sm=smooth([q].concat(path.slice(1))); var dense=[]; for(var i=0;i<sm.length-1;i++){ var a=sm[i], b2=sm[i+1], n=Math.max(1,Math.round(Math.hypot(b2[0]-a[0],b2[1]-a[1])/3)); for(var k=0;k<n;k++){ var f=k/n; dense.push([a[0]+(b2[0]-a[0])*f,a[1]+(b2[1]-a[1])*f]); } } dense.push(sm[sm.length-1]); if(dense.length>=3){ plans.push({L:LC,P:dense}); added++; } }
          else if(P.length*3<100) drop.push(pi); }); });
      drop.forEach(function(pi){ if(plans[pi]) plans[pi]=null; }); plans=plans.filter(Boolean);
      window.__cnHeal=(window.__cnHeal||[]); window.__cnHeal.push([round,added,drop.length]); if(!added&&!drop.length) break; }
    /* 서로 떨어진 도로망(성분)을 이어 붙이기: 작은 성분에서 다른 성분 쪽으로 A* */
    function comps(){ rebuildHash(); var n=plans.length, par=[]; for(var i=0;i<n;i++) par.push(i); function f(a){ while(par[a]!==a){ par[a]=par[par[a]]; a=par[a]; } return a; }
      plans.forEach(function(pl,pi){ pl.P.forEach(function(q){ var cx=Math.floor(q[0]/HS2), cz=Math.floor(q[1]/HS2); for(var a=-1;a<=1;a++) for(var c=-1;c<=1;c++){ var l=H2[(cx+a)+','+(cz+c)]; if(!l) continue; for(var k=0;k<l.length;k++){ var o=l[k]; if(o[2]!==pi&&Math.hypot(q[0]-o[0],q[1]-o[1])<half(pl.L.k)+o[4]+1.5&&!COL.inWater((q[0]+o[0])/2,(q[1]+o[1])/2)) par[f(pi)]=f(o[2]); } } }); });
      var id=plans.map(function(_,pi){ return f(pi); }), len={}; plans.forEach(function(pl,pi){ len[id[pi]]=(len[id[pi]]||0)+pl.P.length*3; }); return {id:id,len:len}; }
    function astar2(sx,sz,myComp,C){ var open=new Heap(), came={}, g={}, closed={}, N=0; function key(ix,iz){ return ix+','+iz; }
      var six=Math.round(sx/CELL), siz=Math.round(sz/CELL), sk=key(six,siz); g[sk]=0; open.push([0,six,siz]); came[sk]=null; var cache={}; function ok(ix,iz){ var k=key(ix,iz); if(cache[k]===undefined) cache[k]=pass(ix*CELL,iz*CELL); return cache[k]; }
      function hit(x,z){ var cx=Math.floor(x/HS2), cz=Math.floor(z/HS2); for(var i=-2;i<=2;i++) for(var j=-2;j<=2;j++){ var l=H2[(cx+i)+','+(cz+j)]; if(!l) continue; for(var k=0;k<l.length;k++){ var q=l[k]; if(C.id[q[2]]!==myComp&&Math.hypot(x-q[0],z-q[1])<q[4]+2.5) return q; } } return null; }
      while(open.size()&&N<4500){ var cur=open.pop(), ck=key(cur[1],cur[2]); if(closed[ck]) continue; closed[ck]=1; N++;
        var h=hit(cur[1]*CELL,cur[2]*CELL); if(h){ var path=[], k=ck; while(k){ var ps=k.split(','); path.push([+ps[0]*CELL,+ps[1]*CELL]); k=came[k]; } path.reverse(); path.push([h[0],h[1]]); return path; }
        if(g[ck]>70) continue;
        for(var dx=-1;dx<=1;dx++) for(var dz=-1;dz<=1;dz++){ if(!dx&&!dz) continue; var nx=cur[1]+dx, nz=cur[2]+dz, nk=key(nx,nz); if(closed[nk]) continue; if(!(nx===six&&nz===siz)&&!ok(nx,nz)) continue; var ng=g[ck]+(dx&&dz?1.41:1); if(g[nk]===undefined||ng<g[nk]){ g[nk]=ng; came[nk]=ck; open.push([ng,nx,nz]); } } }
      return null; }
    var tried={}; for(var r2=0;r2<5;r2++){ var C=comps(), made=0, order=Object.keys(C.len).sort(function(a,b){ return C.len[a]-C.len[b]; });
      order.forEach(function(cid){ if(tried[cid+'_'+C.len[cid]]) return; tried[cid+'_'+C.len[cid]]=1; var members=[]; plans.forEach(function(pl,pi){ if(String(C.id[pi])===cid) members.push(pl); });
        var cand=[]; members.forEach(function(pl){ var P=pl.P; cand.push(P[0],P[P.length-1]); if(P.length>14) cand.push(P[Math.floor(P.length/2)]); });
        cand=cand.slice(0,8);
        for(var ci=0;ci<cand.length;ci++){ var q=cand[ci]; var path=astar2(q[0],q[1],+cid,C); if(path&&path.length>=2){ var sm=smooth([q].concat(path.slice(1))), dense=[]; for(var i2=0;i2<sm.length-1;i2++){ var a=sm[i2], b2=sm[i2+1], n=Math.max(1,Math.round(Math.hypot(b2[0]-a[0],b2[1]-a[1])/3)); for(var k=0;k<n;k++){ var f2=k/n; dense.push([a[0]+(b2[0]-a[0])*f2,a[1]+(b2[1]-a[1])*f2]); } } dense.push(sm[sm.length-1]); if(dense.length>=3){ plans.push({L:LC,P:dense}); made++; break; } } } });
      window.__cnHeal.push(['comp',r2,made]); if(!made) break; }
    { var C2=comps(); var before=plans.length; plans=plans.filter(function(pl,pi){ return C2.len[C2.id[pi]]>=250; }); window.__cnHeal.push(['prune',before-plans.length]); }
  })();
  // 마무리 다듬기: 겹친 점 제거 + 날카로운 꺾임을 이웃 평균으로 둥글게(끝점 고정, 이동량 ≤2.4)
  plans.forEach(function(pl){ var P=[], i, it; pl.P.forEach(function(q){ var l=P[P.length-1]; if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>=1.2) P.push(q); else if(P.length>1&&q===pl.P[pl.P.length-1]) P[P.length-1]=q; });
    if(P.length>=3){ var O=P.map(function(q){ return q.slice(); });
      for(it=0;it<14;it++){ var chg=false; for(i=1;i<P.length-1;i++){ var a=P[i-1], b=P[i], c=P[i+1], h1=Math.atan2(b[0]-a[0],b[1]-a[1]), h2=Math.atan2(c[0]-b[0],c[1]-b[1]), d=h2-h1; while(d>Math.PI) d-=Math.PI*2; while(d<-Math.PI) d+=Math.PI*2;
          if(Math.abs(d)>0.22){ var nx=(a[0]+b[0]*2+c[0])/4, nz=(a[1]+b[1]*2+c[1])/4; if(Math.hypot(nx-O[i][0],nz-O[i][1])<=2.4){ b[0]=nx; b[1]=nz; chg=true; } } } if(!chg) break; } }
    pl.P=P; });
  /* 도로 폭(+인도)보다 급하게 꺾이는 곳은 리본이 접혀 소용돌이처럼 보인다 → 그 점 주변만 더 둥글게 편다(이동 ≤6m, 끝점 고정). 끝내 못 펴는 짧은 토막은 버린다 */
  (function(){ var RSf=window.__rs=window.__rs||{}; RSf.foldBefore=0; RSf.foldAfter=0; RSf.foldDropped=0;
    function folds(P,R){ var out=[], i; for(i=1;i<P.length-1;i++){ var a=P[i-1], b=P[i], c=P[i+1], h1=Math.atan2(b[0]-a[0],b[1]-a[1]), h2=Math.atan2(c[0]-b[0],c[1]-b[1]), d=Math.abs(h2-h1); if(d>Math.PI) d=Math.PI*2-d; var l=(Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(c[0]-b[0],c[1]-b[1]))/2; if(d>l/R*0.95+0.02) out.push(i); } return out; }
    plans.forEach(function(pl){ var P=pl.P, R=half(pl.L.k)+SW; if(P.length<3) return; var f=folds(P,R); if(!f.length) return; RSf.foldBefore+=f.length; var O=P.map(function(q){ return q.slice(); });
      for(var it=0;it<60&&f.length;it++){ var Q=P.map(function(q){ return q.slice(); }); f.forEach(function(i){ for(var d=-2;d<=2;d++){ var j=i+d; if(j<1||j>=P.length-1) continue; var nx=(P[j-1][0]+P[j][0]*2+P[j+1][0])/4, nz=(P[j-1][1]+P[j][1]*2+P[j+1][1])/4; if(Math.hypot(nx-O[j][0],nz-O[j][1])>6||COL.inWater(nx,nz)) continue; Q[j]=[nx,nz]; } }); P=Q; f=folds(P,R); }
      pl.P=P; RSf.foldAfter+=f.length; if(f.length&&P.length*3<70){ pl.drop=1; RSf.foldDropped++; } });
    plans=plans.filter(function(pl){ return !pl.drop; }); })();
  if(window.ROADBRIDGE){ try{ plans=ROADBRIDGE.link(plans,half,SW)||plans; }catch(e){ console.warn('[roadbridge]',e); } }
  plans.forEach(function(pl){ pl.P.forEach(function(p){ var key=Math.floor(p[0]/HS)+','+Math.floor(p[1]/HS); (hash[key]||(hash[key]=[])).push([p[0],p[1],pl.L]); }); });
  function nearOther(x,z,L,pad){ var cx=Math.floor(x/HS), cz=Math.floor(z/HS);
    for(var i=-1;i<=1;i++) for(var j=-1;j<=1;j++){ var l=hash[(cx+i)+','+(cz+j)]; if(!l) continue; for(var k=0;k<l.length;k++){ var q=l[k]; if(q[2]===L) continue; if(Math.hypot(x-q[0],z-q[1])<half(q[2].k)+pad) return true; } }
    return false; }
  /* 옆길이 붙은 쪽만 끊는다: T자 교차로 건너편의 인도·가장자리선은 이어진다. 법선은 strip(ROADCURVE)과 같은 방향 */
  function nearSide(P,i,L,pad,side){ var x=P[i][0], z=P[i][1], a=P[Math.max(0,i-1)], b=P[Math.min(P.length-1,i+1)], l=Math.hypot(b[0]-a[0],b[1]-a[1])||1, nx=-(b[1]-a[1])/l*side, nz=(b[0]-a[0])/l*side, cx=Math.floor(x/HS), cz=Math.floor(z/HS), lim=Math.min(1.6,half(L.k)*.4);
    for(var u=-1;u<=1;u++) for(var v=-1;v<=1;v++){ var h=hash[(cx+u)+','+(cz+v)]; if(!h) continue; for(var k=0;k<h.length;k++){ var q=h[k]; if(q[2]===L) continue; var dx=q[0]-x, dz=q[1]-z; if(dx*nx+dz*nz>lim&&Math.hypot(dx,dz)<half(q[2].k)+pad+(half(L.k)>4?half(L.k)-3:0)) return true; } }
    return false; }
  function openEnd(P,i){ return i<2||i>P.length-3; }
  function cutAt(P,i,L,pad,side){ return nearOther(P[i][0],P[i][1],L,pad)&&(openEnd(P,i)||nearSide(P,i,L,pad,side)); }
  var nRes=0, len=0;
  plans.forEach(function(pl){ var L=pl.L, P=pl.P, k=L.k, W=half(k), n=P.length, SUB=20;
    // 렌더: 20샘플씩 끊어 청크에 배치
    for(var s=0;s<n-1;s+=SUB){ var e=Math.min(n-1,s+SUB), key=Math.floor(P[s][0]/CH)+','+Math.floor(P[s][1]/CH);
      strip(acc(key,'asp'),P,0,W,0.045,s,e);
      // 인도(교차로에서는 끊음)
      for(var side=-1;side<=1;side+=2){ var a0=-1; for(var i=s;i<=e;i++){ var ok=!cutAt(P,i,L,SW+1.0,side); if(ok&&a0<0) a0=i; if((!ok||i===e)&&a0>=0){ var b0=ok?i:i-1; if(b0>a0){ strip(acc(key,'walk'),P,side*(W+SW/2),SW/2,0.07,a0,b0,(a0>s||s===0||cutAt(P,s-1,L,SW+1.0,side)?1:0)|(b0<e||e===n-1||cutAt(P,e+1,L,SW+1.0,side)?2:0)); { var cA=acc(key,'curb'); window.CURBSTRIP(cA.pos,cA.idx,window.ROADCURVE(P,a0,b0),side*W,gy); } } a0=-1; } } }
      // 가장자리 실선
      (function(){ var RSx=window.__rs=window.__rs||{}; RSx.edgeSamples=(RSx.edgeSamples||0)+(e-s+1); var a0=-1, i2;   // 교차로 안(다른 도로 아스팔트 위)에서는 가장자리선을 끊는다 → 다른 도로 위로 튀지 않음
        for(i2=s;i2<=e;i2++){ if(nearOther(P[i2][0],P[i2][1],L,-0.05)) RSx.edgeFloatBefore=(RSx.edgeFloatBefore||0)+1; }
        for(var sE=-1;sE<=1;sE+=2){ a0=-1; for(i2=s;i2<=e+1;i2++){ var okE=i2<=e&&!cutAt(P,i2,L,0.15,sE); if(okE&&a0<0) a0=i2; if(!okE&&a0>=0){ var b2=i2-1; if(b2>a0){ for(var i3=a0;i3<=b2;i3++){ if(nearOther(P[i3][0],P[i3][1],L,-0.05)) RSx.edgeFloatAfter=(RSx.edgeFloatAfter||0)+1; } strip(acc(key,'wht'),P,sE*(W-0.3),0.07,0.058,a0,b2); } a0=-1; } } } })();
      // 중앙: 분리대/이중 황색선, 차선 점선
      var runs=[]; var r0=-1; for(i=s;i<=e;i++){ var ok2=!nearOther(P[i][0],P[i][1],L,half(k)*0+1.2+0); var okc=!nearOther(P[i][0],P[i][1],L,0.9); if(okc&&r0<0) r0=i; if((!okc||i===e)&&r0>=0){ var b1=okc?i:i-1; if(b1>r0) runs.push([r0,b1]); r0=-1; } }
      runs.forEach(function(rr){ if(k.med>0.5) strip(acc(key,'med'),P,0,k.med,0.07,rr[0],rr[1]);
        else { strip(acc(key,'yel'),P,0.14,0.05,0.062,rr[0],rr[1]); strip(acc(key,'yel'),P,-0.14,0.05,0.062,rr[0],rr[1]); }
        for(var ln=1;ln<k.nl;ln++){ for(var d=-1;d<=1;d+=2){ var off=d*(k.med+ln*LW); for(var q=rr[0];q+1<=rr[1];q+=3){ strip(acc(key,'wht'),P,off,0.05,0.062,q,Math.min(rr[1],q+1)); } } } });
    }
    // 예약(이후 건물이 도로를 피하도록) + 교통 경로
    var acc2=0, prev=null; for(var ii=0;ii<n;ii++){ if(!prev||Math.hypot(P[ii][0]-prev[0],P[ii][1]-prev[1])>=4){ WORLD_RESERVE.push([P[ii][0],P[ii][1],W+SW+0.6]); prev=P[ii]; nRes++; } if(ii) len+=Math.hypot(P[ii][0]-P[ii-1][0],P[ii][1]-P[ii-1][1]); }
    window.ROADS2.push({w:W*2,nl:k.nl,med:k.med,lw:LW,pts:P});
  });
  /* ── 철도: 중앙 대로 옆을 나란히 달리는 단선(시각 표현만). 도로가 건널목처럼 위를 덮고, 건물은 피한다 ── */
  var RAILOFF=17, postReserve=[], stationInfo=null;
  plans.forEach(function(pl){ if(!pl.L.trunk) return; var P=pl.P, n=P.length, ok=[], i;
    for(i=0;i<n;i++){ var a=P[Math.max(0,i-1)], c=P[Math.min(n-1,i+1)], dx=c[0]-a[0], dz=c[1]-a[1], l=Math.hypot(dx,dz)||1, x=P[i][0]-dz/l*RAILOFF, z=P[i][1]+dx/l*RAILOFF;
      ok.push(!COL.inWater(x,z)&&!COL.inWater(x,z+4)&&!COL.inWater(x,z-4)&&!solid(x,z,3.2)&&!bigReserved(x,z,3)); }
    var s0=-1; for(i=0;i<=n;i++){ if(i<n&&ok[i]){ if(s0<0) s0=i; } else if(s0>=0){ var e0=i-1; if(e0-s0>=4){
        for(var s=s0;s<e0;s+=SUB2()){ var e=Math.min(e0,s+20), key=Math.floor(P[s][0]/CH)+','+Math.floor(P[s][1]/CH);
          strip(acc(key,'ball'),P,RAILOFF,3.4,0.02,s,e); strip(acc(key,'rail'),P,RAILOFF-0.75,0.09,0.05,s,e); strip(acc(key,'rail'),P,RAILOFF+0.75,0.09,0.05,s,e);
          for(var q=s;q+1<=e;q+=2) strip(acc(key,'slp'),P,RAILOFF,1.5,0.035,q,q+1); }
        for(var r=s0;r<=e0;r+=1){ var a2=P[Math.max(0,r-1)], c2=P[Math.min(n-1,r+1)], dx2=c2[0]-a2[0], dz2=c2[1]-a2[1], l2=Math.hypot(dx2,dz2)||1; if(r%2===0) WORLD_RESERVE.push([P[r][0]-dz2/l2*RAILOFF,P[r][1]+dx2/l2*RAILOFF,5.2]); }
        var mid=Math.floor((s0+e0)/2); if(!stationInfo||Math.abs(P[mid][1]-560)<Math.abs(stationInfo.z-560)&&e0-s0>=14){ var a3=P[Math.max(0,mid-1)], c3=P[Math.min(n-1,mid+1)], dx3=c3[0]-a3[0], dz3=c3[1]-a3[1], l3=Math.hypot(dx3,dz3)||1; stationInfo={x:P[mid][0]-dz3/l3*RAILOFF,z:P[mid][1]+dx3/l3*RAILOFF,P:P,s0:Math.max(s0,mid-7),e0:Math.min(e0,mid+7)}; } }
      s0=-1; } } });
  function SUB2(){ return 20; }
  if(stationInfo){ var st=stationInfo, skey=Math.floor(st.P[st.s0][0]/CH)+','+Math.floor(st.P[st.s0][1]/CH);
    strip(acc(skey,'walk'),st.P,RAILOFF-5.4,1.6,0.07,st.s0,st.e0); strip(acc(skey,'walk'),st.P,RAILOFF+5.4,1.6,0.07,st.s0,st.e0); window.__station={x:st.x,z:st.z}; }

  /* ── 큰 녹지(숲·공원·골프장): 가장 넓게 비어 있는 곳을 골라 건물 배치를 비우고 숲을 심는다 ── */
  var RS=WORLD_RESERVE, RHs={}, RC=12, BR=window.BLD_REG||[];
  function rIndex(){ RHs={}; RS.forEach(function(q){ var k=Math.floor(q[0]/RC)+','+Math.floor(q[1]/RC); (RHs[k]||(RHs[k]=[])).push(q); }); }
  rIndex();
  function resClear(x,z,lim){ var m=lim, cx=Math.floor(x/RC), cz=Math.floor(z/RC), rr=Math.ceil((lim+14)/RC), i,j,k; for(i=-rr;i<=rr;i++) for(j=-rr;j<=rr;j++){ var l=RHs[(cx+i)+','+(cz+j)]; if(!l) continue; for(k=0;k<l.length;k++){ var q=l[k], d=Math.hypot(x-q[0],z-q[1])-q[2]; if(d<m) m=d; } }
    for(i=0;i<BR.length;i++){ var b=BR[i]; if(Math.abs(b.x-x)>lim+12||Math.abs(b.z-z)>lim+12) continue; var d2=Math.hypot(x-b.x,z-b.z)-Math.max(b.hw,b.hd)-2; if(d2<m) m=d2; }
    return m; }
  var parks=[];
  (function(){ var cands=[], x, z; for(x=-270;x<=270;x+=10) for(z=30;z<=1040;z+=10){ var c=resClear(x,z,40); if(c<9) continue; var w=0; for(var a=0;a<8;a++){ var ax=x+Math.cos(a*0.785)*c, az=z+Math.sin(a*0.785)*c; if(COL.inWater(ax,az)||COL.inWater(x,z)){ w=1; break; } } if(w) continue; cands.push([x,z,c]); }
    cands.sort(function(a,b){ return b[2]-a[2]; });
    var want=[[ -150,500 ],[140,300]]; // 서쪽 숲, 남동쪽 골프장 쪽을 선호하도록 가중
    cands.forEach(function(c){ if(parks.length>=7) return; var r=Math.min(c[2]*0.95,42); if(r<10) return; for(var i=0;i<parks.length;i++){ if(Math.hypot(c[0]-parks[i].x,c[1]-parks[i].z)<r+parks[i].r+10) return; } parks.push({x:c[0],z:c[1],r:r,golf:parks.length%3===1}); });
    window.__parks=parks.map(function(p){ return [Math.round(p.x),Math.round(p.z),Math.round(p.r)]; }); })();

  /* ── 아파트 단지: 도로 사이 빈 블록에 판상형 동을 나란히 세우고 단지 이름표를 붙임 ── */
  var APT=[], aptG=[], aptNames=[];
  (function(){ var PRE=['푸른숲','햇살가득','은하수','늘푸른','한빛','새솔','다온','별빛','초록빛','하늘채','가온','나루','솔빛','꿈에그린','아름다운','청솔','미래','시온','한울','보람','수정','백송','샛별','이음'], SUF=['아파트','마을','단지','타운'];
    function rectBusy(cx,cz,hw,hd){ var px=[-hw,0,hw], pz=[-hd,-hd/2,0,hd/2,hd], i,j; for(i=0;i<3;i++) for(j=0;j<pz.length;j++){ var x=cx+px[i], z=cz+pz[j]; if(COL.inWater(x,z)){ DBG.w++; return true; } if(resClear(x,z,3)<-0.3){ DBG.r++; return true; } for(var p=0;p<parks.length;p++) if(Math.hypot(x-parks[p].x,z-parks[p].z)<parks[p].r+3) return true; var q=COL.resolve(x,z,1.2); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.05){ DBG.c++; return true; } if(Math.abs(gy(x,z)-gy(cx,cz))>0.8){ DBG.g++; return true; } }  var DR=(window.BLD_REG||[]).concat(window.__aptDoors||[]); for(var di=0;di<DR.length;di++){ var dd=DR[di].door; if(!dd) continue; var ex=Math.max(Math.abs(dd.x-cx)-hw,0), ez=Math.max(Math.abs(dd.z-cz)-hd,0); if(Math.hypot(ex,ez)<4.5){ DBG.d=(DBG.d||0)+1; return true; } } return false; }
    var DBG=window.__aptDbg={w:0,r:0,c:0,g:0}; var cells=[], x, z, k=0; for(x=-160;x<=160;x+=7) for(z=40;z<=1040;z+=7){ cells.push([x+(rh(k*3+1)-.5)*8,z+(rh(k*5+2)-.5)*8,rh(k*7+3)]); k++; }
    cells.sort(function(a,b){ return (a[2]+Math.abs(a[0])/400)-(b[2]+Math.abs(b[0])/400); });
    var cname=0, nslab=0;
    for(var ci=0;ci<cells.length&&cname<70&&nslab<300;ci++){ var c=cells[ci], ori=rh(ci*11+5)>0.5?0:1, hwL=6.5+rh(ci*13)*2, hdS=2.5+rh(ci*17)*0.5, gap=hdS*2+3.8, slabs=[], h=24+Math.floor(rh(ci*19)*6)*3, cn2=0;
      for(var s=0;s<4;s++){ var off=s*gap, sx=ori?c[0]+off:c[0], sz=ori?c[1]:c[1]+off, hw=ori?hdS:hwL, hd=ori?hwL:hdS; if(rectBusy(sx,sz,hw+0.4,hd+0.4)) break; slabs.push({x:sx,z:sz,hw:hw,hd:hd,h:h-(s%2)*6}); // 같은 줄이 막히면 중단
      }
      if(slabs.length<2) continue;
      slabs.forEach(function(sl){ COL.box(sl.x,sl.z,sl.hw,sl.hd); var L=Math.max(sl.hw,sl.hd), W2=Math.min(sl.hw,sl.hd); for(var t=-L+W2;t<=L-W2+0.01;t+=W2*1.6){ WORLD_RESERVE.push(ori?[sl.x,sl.z+t,W2+1.2]:[sl.x+t,sl.z,W2+1.2]); } });
      rIndex(); var nm=PRE[cname%PRE.length]+SUF[Math.floor(cname/6)%SUF.length]+(Math.floor(cname/PRE.length)?' '+(Math.floor(cname/PRE.length)+1)+'차':''); 
      slabs.forEach(function(sl,si){ sl.name=nm+' '+(101+si)+'동'; sl.cx=aptG.length; sl.no=si; sl.wall=[0xf2eee4,0xe6ebf0,0xefe3d0,0xdde6e0,0xf0e6e8][ci%5]; APT.push(sl); });
      aptG.push({name:nm,x:slabs[0].x+(ori?(slabs.length-1)*gap/2:0),z:slabs[0].z+(ori?0:(slabs.length-1)*gap/2),h:Math.max.apply(null,slabs.map(function(q){return q.h;}))}); aptNames.push(nm); cname++; nslab+=slabs.length; }
    window.__apt={complexes:cname,slabs:nslab}; window.__aptSlabs=APT; })();
  (function(){ if(!APT.length) return; var cv=document.createElement('canvas'); cv.width=256; cv.height=256; var cx=cv.getContext('2d'); cx.fillStyle='#e9e9ea'; cx.fillRect(0,0,256,256); /* 한 장 = 4개 층 × 두 세대: 세대마다 거실 발코니 창(넓음) + 방 창(좁음), 층 사이 띠 */ for(var wy=0;wy<256;wy+=64) for(var wx=0;wx<256;wx+=128){ cx.fillStyle='#d2d3d6'; cx.fillRect(wx,wy+58,128,3); [[8,66],[86,30]].forEach(function(q,qi){ var X=wx+q[0], W=q[1]; cx.fillStyle='#f7f7f7'; cx.fillRect(X-2,wy+12,W+4,qi?34:42); cx.fillStyle=(wy/64+wx/128+qi)%3?'#5d7a90':'#6f8ea4'; cx.fillRect(X,wy+14,W,qi?30:38); cx.fillStyle='#9dbace'; cx.fillRect(X,wy+14,W,6); cx.fillStyle='#f7f7f7'; cx.fillRect(X+W/2-1,wy+14,2,qi?30:38); if(!qi){ cx.fillRect(X+W/4-1,wy+14,1,38); cx.fillRect(X+W*3/4,wy+14,1,38); cx.fillStyle='rgba(235,238,242,.75)'; for(var br=0;br<W;br+=5) cx.fillRect(X+br,wy+40,1,12); cx.fillRect(X,wy+39,W,2); } }); }
    var tex=new T.CanvasTexture(cv); tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.anisotropy=4;
    var pos=[], uv=[], col=[], idx=[], rpos=[], ridx=[], rcol=[];
    APT.forEach(function(sl){ var gb=gy(sl.x,sl.z), cc=new T.Color(sl.wall), x0=sl.x-sl.hw, x1=sl.x+sl.hw, z0=sl.z-sl.hd, z1=sl.z+sl.hd, y0=gb-0.5, y1=gb+sl.h;
      function quad(a,b,c,d,u,v){ var base=pos.length/3; [a,b,c,d].forEach(function(p,i){ pos.push(p[0],p[1],p[2]); col.push(cc.r,cc.g,cc.b); }); uv.push(0,0, u,0, u,v, 0,v); idx.push(base,base+1,base+2, base,base+2,base+3); }
      var vv=Math.round(sl.h/2.7)/4, uX=Math.max(1,Math.round(sl.hw*2/6)/2), uZ=Math.max(1,Math.round(sl.hd*2/6)/2), vX=vv, vZ=vv; /* 층고 2.7m · 세대 폭 6m, 옆벽(짧은 면)은 창 없는 벽 */ if(sl.hw<sl.hd){ uX=.02; vX=.005; } else { uZ=.02; vZ=.005; }
      quad([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],uX,vX); quad([x1,y0,z1],[x0,y0,z1],[x0,y1,z1],[x1,y1,z1],uX,vX); quad([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],uZ,vZ); quad([x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],uZ,vZ);
      var rb=rpos.length/3, rc=new T.Color(0x8a8f98); [[x0-.3,y1,z0-.3],[x1+.3,y1,z0-.3],[x1+.3,y1,z1+.3],[x0-.3,y1,z1+.3],[x0-.3,y1+.8,z0-.3],[x1+.3,y1+.8,z0-.3],[x1+.3,y1+.8,z1+.3],[x0-.3,y1+.8,z1+.3]].forEach(function(p){ rpos.push(p[0],p[1],p[2]); rcol.push(rc.r,rc.g,rc.b); }); [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]].forEach(function(f){ ridx.push(rb+f[0],rb+f[1],rb+f[2], rb+f[0],rb+f[2],rb+f[3]); }); });
    var geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(pos,3)); geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); geo.setAttribute('color',new T.Float32BufferAttribute(col,3)); geo.setIndex(idx); geo.computeVertexNormals();
    var m1=new T.MeshLambertMaterial({map:tex,vertexColors:true,side:T.DoubleSide}); var mesh=new T.Mesh(geo,m1); mesh.name='cn_apt'; g.add(mesh);
    var g2=new T.BufferGeometry(); g2.setAttribute('position',new T.Float32BufferAttribute(rpos,3)); g2.setAttribute('color',new T.Float32BufferAttribute(rcol,3)); g2.setIndex(ridx); g2.computeVertexNormals(); var rm=new T.Mesh(g2,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})); rm.name='cn_aptroof'; g.add(rm);
    /* 단지 이름·동 번호: 옥상 위에 띄운 판 대신 실제 아파트처럼 옆벽 위쪽에 칠한다(그림 한 장을 모든 동이 나눠 쓴다) */
    var RW=Math.ceil((aptG.length+4)/8), c2=document.createElement('canvas'); c2.width=2048; c2.height=RW*64; var x2=c2.getContext('2d'); x2.textAlign='center'; x2.textBaseline='middle'; function cell(i,t,f){ x2.fillStyle='#24405e'; x2.font=f; x2.fillText(t,(i%8)*256+128,Math.floor(i/8)*64+34,246); }
    ['101','102','103','104'].forEach(function(t,i){ cell(i,t,'900 60px sans-serif'); }); aptG.forEach(function(a,i){ cell(i+4,a.name,'800 40px sans-serif'); }); var tx2=new T.CanvasTexture(c2); tx2.anisotropy=4; var P3=[],U3=[],I3=[];
    APT.forEach(function(sl){ var gb=gy(sl.x,sl.z), ns=sl.hw<sl.hd; [-1,1].forEach(function(sd){ [[sl.cx+4,4.6,1.15,sl.h-1.6],[sl.no,5.6,1.4,sl.h-3.3]].forEach(function(q){ var w=Math.min(q[1],Math.min(sl.hw,sl.hd)*2-.5)/2, h=q[2]/2, y=gb+q[3], n=P3.length/3, cu=(q[0]%8)/8, cvv=1-Math.floor(q[0]/8)/RW;
        /* 읽는 사람 기준 오른쪽이 되도록 가로 축을 바깥쪽 법선에서 정한다 */ var nx=ns?0:sd, nz=ns?sd:0, ax=nz, az=-nx, ox=sl.x+nx*(sl.hw+.04), oz=sl.z+nz*(sl.hd+.04); [[-w,-h],[w,-h],[w,h],[-w,h]].forEach(function(e){ P3.push(ox+ax*e[0],y+e[1],oz+az*e[0]); }); U3.push(cu,cvv-1/RW,cu+1/8,cvv-1/RW,cu+1/8,cvv,cu,cvv); I3.push(n,n+1,n+2,n,n+2,n+3); }); }); });
    var g3=new T.BufferGeometry(); g3.setAttribute('position',new T.Float32BufferAttribute(P3,3)); g3.setAttribute('uv',new T.Float32BufferAttribute(U3,2)); g3.setIndex(I3); g3.computeVertexNormals(); var lm=new T.Mesh(g3,G.curveMat(new T.MeshBasicMaterial({map:tx2,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))); lm.name='cn_aptlabel'; g.add(lm); })();
  if(window.__station){ var sc=document.createElement('canvas'); sc.width=192; sc.height=64; var sx2=sc.getContext('2d'); sx2.fillStyle='#2a6ac8'; sx2.fillRect(0,0,192,64); sx2.fillStyle='#fff'; sx2.font='bold 30px sans-serif'; sx2.textAlign='center'; sx2.textBaseline='middle'; sx2.fillText('🚆 새솔역',96,34); var ss=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(sc),transparent:true})); ss.scale.set(16,5.3,1); ss.position.set(window.__station.x,gy(window.__station.x,window.__station.z)+9,window.__station.z); g.add(ss); }
  parks.forEach(function(pk){ postReserve.push([pk.x,pk.z,pk.r]); });
  function resClearTree(x,z){ return resClear(x,z,3)<1.5; }
  parks.forEach(function(pk,pi){ var pos=[], idx=[], N=40, i, y0=0.13; pos.push(pk.x,gy(pk.x,pk.z)+y0,pk.z);
    for(i=0;i<=N;i++){ var an=i/N*Math.PI*2, rr=pk.r*(0.9+0.1*Math.sin(an*3+pi)+0.05*Math.sin(an*7)); var x=pk.x+Math.cos(an)*rr, z=pk.z+Math.sin(an)*rr; pos.push(x,gy(x,z)+y0,z); if(i) idx.push(0,i,i+1); }
    var geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(pos,3)); geo.setIndex(idx); geo.computeVertexNormals();
    var mat=G.mat(pk.golf?0x78bf5c:0x3f8240,{roughness:1}); mat.polygonOffset=true; mat.polygonOffsetFactor=-13; mat.polygonOffsetUnits=-13; mat.side=T.DoubleSide; var me=new T.Mesh(geo,mat); me.name='cn_park'; g.add(me);
    var tp=[], ti=[], tc=[], nT=Math.min(260,Math.round(pk.r*pk.r*(pk.golf?0.02:0.07))), tn=0, tries=0, cc=new T.Color();
    while(tn<nT&&tries++<nT*6){ var a2=rh(pi*977+tries*3.1)*Math.PI*2, r2=Math.sqrt(rh(pi*313+tries*7.7))*pk.r*0.9, tx=pk.x+Math.cos(a2)*r2, tz=pk.z+Math.sin(a2)*r2; if(COL.inWater(tx,tz)||resClearTree(tx,tz)) continue; if(pk.golf&&Math.hypot(tx-pk.x,tz-pk.z)<pk.r*0.55&&rh(tries)>0.12) continue;
      var h=2.4+rh(tries*5.3)*2.2, b=tp.length/3, ty=gy(tx,tz); cc.setHex([0x2f7a3a,0x3c8a44,0x286a34][tries%3]); var R=h*0.4, K=6, kk; for(kk=0;kk<K;kk++){ var ka=kk/K*Math.PI*2; tp.push(tx+Math.cos(ka)*R,ty,tz+Math.sin(ka)*R); tc.push(cc.r,cc.g,cc.b); } tp.push(tx,ty+h,tz); tc.push(cc.r*1.25,cc.g*1.25,cc.b*1.25); for(kk=0;kk<K;kk++){ ti.push(b+kk,b+(kk+1)%K,b+K); }
      tn++; }
    if(tn){ var tg=new T.BufferGeometry(); tg.setAttribute('position',new T.Float32BufferAttribute(tp,3)); tg.setAttribute('color',new T.Float32BufferAttribute(tc,3)); tg.setIndex(ti.map(function(v){ return v; })); tg.computeVertexNormals(); var tm=new T.Mesh(tg,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})); tm.name='cn_parktrees'; g.add(tm); } });

  this.__parks=parks; this.__rhs=function(){ return RHs; };
  Object.keys(chunks).forEach(function(key){ var c=chunks[key]; Object.keys(c).forEach(function(mk){ var A=c[mk]; if(!A.idx.length) return; var geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(A.pos,3)); geo.setIndex(A.idx); geo.computeVertexNormals();
    var mat=M[mk]; var mesh=new T.Mesh(geo,mat); mesh.material.side=T.DoubleSide; mesh.name='cn_'+mk; g.add(mesh); }); });
  // 도로 위에 놓인(충돌 없는) 소품 치우기: 도로 폭 안에 들어온 detail 소품을 접어 없앤다
  try{ if(window.DETAIL_CLEAR){ var RH={}, RS=window.WORLD_RESERVE||[], R0=(window.__reserve0||[]).length;
      for(var ri=R0;ri<RS.length;ri++){ var q=RS[ri], kk=Math.floor(q[0]/8)+','+Math.floor(q[1]/8); (RH[kk]||(RH[kk]=[])).push(q); }
      window.__propsCleared=window.DETAIL_CLEAR(function(x,z,r){ var cx=Math.floor(x/8), cz=Math.floor(z/8);
        for(var a=-1;a<=1;a++) for(var b=-1;b<=1;b++){ var l=RH[(cx+a)+','+(cz+b)]; if(!l) continue; for(var i=0;i<l.length;i++){ var q=l[i]; if(Math.hypot(q[0]-x,q[1]-z)<q[2]-1.0+r) return true; } } return false; }); } }catch(e){ console.warn('[citynet] props',e); }
  postReserve.forEach(function(q){ WORLD_RESERVE.push(q); });
  if(RIVER) RIVER.resFull.forEach(function(q){ WORLD_RESERVE.push(q); });
  // 🚶 도로 표면 높이 보정: 도로·보도 리본은 지면보다 ~0.17 높게 깔려 있어 걸을 때 하반신이 묻혔다 → GH 에 그만큼 더한다(가장자리에서 부드럽게)
  try{ var LH={}, LC=8, g0=window.GH, LIFT=0.17;
    plans.forEach(function(pl){ var hw=half(pl.L.k)+SW; pl.P.forEach(function(p){ var key=Math.floor(p[0]/LC)+','+Math.floor(p[1]/LC); (LH[key]||(LH[key]=[])).push([p[0],p[1],hw]); }); });
    window.ROAD_LIFT=function(x,z){ var cx=Math.floor(x/LC), cz=Math.floor(z/LC), best=0; for(var a=-2;a<=2;a++) for(var b=-2;b<=2;b++){ var l=LH[(cx+a)+','+(cz+b)]; if(!l) continue; for(var i=0;i<l.length;i++){ var q=l[i], d=Math.hypot(x-q[0],z-q[1]), t=(q[2]+0.5-d)/0.9; if(t>best) best=t; if(best>=1) return LIFT; } } return best>0?LIFT*best*best*(3-2*best):0; };
    if(g0&&!g0.__rl){ window.GH_NOLIFT=g0; var g1=function(x,z){ return g0(x,z)+window.ROAD_LIFT(x,z); }; g1.__rl=1; window.GH=g1; }
  }catch(e){ console.warn('[citynet] lift',e); }
  window.__citynet={pieces:plans.length,len:Math.round(len),reserve:nRes};
}, update:function(dt,G){ if(this._g) this._g.visible=G.state().MODE==='hub'; if(this._riverTex) this._riverTex.offset.y-=dt*0.12; } });
})();
