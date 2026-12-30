/* ss_streets.js — 🛣️ 성수동 땅 전부: 큰길 아스팔트·배수 띠·경계석·보도블록·점자블록, 골목/뒷골목/둘레길/강변길 포장,
 *  관문 길, 블록 안 빈 땅·타워 앞마당, 보수 자국·균열·맨홀·빗물받이, 차선·횡단보도·정지선·방지턱·화살표, 강변 산책로와 난간.
 *  땅은 40m 토막. 모든 면은 같은 전역 격자(z 5m, x 10m)에서 잘라 휜 땅에서 겹친 층이 어긋나지 않게 한다.
 */
(function(){
'use strict';
var SS=window.SS; if(!SS||!SS.module) return; var K=SS.K, Y=K.Y, CX=K.CX, PI=Math.PI;
var TS=40, H=Y+K.CURB, XR0=K.CX-K.RING, XR1=K.CX+K.RING, RW=K.RINGW/2, AX0=XR0-RW, AX1=XR1+RW, RZ0=SS.river-3.5, RZ1=SS.river+3.5, PZ1=K.Z1;
var C={asp:0x252527, asp2:0x222224, gut:0x39383a, patchD:0x1b1b1d, patchL:0x323134, crack:0x0e0e0f, white:0xa9a9a4, yellow:0xb98712, walk:0x6e6961, walk2:0x66625b, band:0x633d2e, tact:0xa9831c, curb:0x85817a,
  paver:0x633c2e, paver2:0x754b38, yard:0x55524c, yard2:0x5d584f, gravel:0x625848, grass:0x3f5226, stone:0x6d675e, deck:0x6e4d33, deck2:0x60422d, bike:0x6f332b, iron:0x2b2d30, found:0x4e4b46, soil:0x3a2a1e};
var R=[], CURBS=[];   /* 평평한 네모: [x0,x1,z0,z1,색,띄움,멀리도,발높이따름] */
function rect(x0,x1,z0,z1,col,off,far,h){ if(x1-x0<.005||z1-z0<.005) return; R.push([x0,x1,z0,z1,col,off||0,far?1:0,h?1:0]); }
var BIG=SS.big;
function aw(a){ return a[1]; } function rh(a){ return a[1]>10?3.6:a[1]/2; }
/* z 구간에서 골목 폭만큼 뺀 토막 */
function cut(z0,z1,half){ var o=[], s=z0; SS.alleys.forEach(function(a){ var h=half?half(a):a[1]/2, lo=a[0]-h, hi=a[0]+h; if(hi<=s||lo>=z1) return; if(lo>s) o.push([s,lo]); s=hi; }); if(s<z1) o.push([s,z1]); return o; }
/* ───────── 바탕 포장 ───────── */
var RD=K.ROAD, GI=K.LANE, WOUT=6.75;
[-1,1].forEach(function(s){ function m(a,b){ return s<0?[CX-b,CX-a]:[CX+a,CX+b]; }
  var q=m(0,GI); rect(q[0],q[1],K.MAIN0,RZ0,C.asp,0,1); q=m(GI,RD); rect(q[0],q[1],K.MAIN0,RZ0,C.gut,0,1); q=m(0,RD); rect(q[0],q[1],K.Z0,K.MAIN0,C.walk,0,1);
  cut(K.Z0,RZ0).forEach(function(g){
    q=m(RD,RD+.16); rect(q[0],q[1],g[0],g[1],C.curb,.004,1,1);
    q=m(RD+.16,4.55); rect(q[0],q[1],g[0],g[1],C.walk2,0,1,1);
    q=m(4.55,4.85); rect(q[0],q[1],g[0],g[1],C.band,0,1,1);
    q=m(4.85,6.1); rect(q[0],q[1],g[0],g[1],C.walk,0,1,1);
    q=m(6.1,6.25); rect(q[0],q[1],g[0],g[1],C.band,0,0,1); q=m(6.25,WOUT); rect(q[0],q[1],g[0],g[1],C.walk,0,0,1); q=m(6.1,WOUT); R.push([q[0],q[1],g[0],g[1],C.walk,0,2,1]);   /* 2 = 멀리서만 */
    CURBS.push([CX+s*RD,g[0],g[1],s]); });
  /* 점자블록: 큰 길 모퉁이 앞과 신호등 앞 */
  SS.alleys.forEach(function(a){ [-1,1].forEach(function(t){ var z=a[0]+t*(a[1]/2+.55), x=m(3.95,4.45); if(a[1]<=10){ rect(x[0],x[1],z-.3,z+.3,C.tact,.009,0,1); for(var k=-2;k<=2;k++) rect(x[0]+.03,x[1]-.03,z+k*.11-.022,z+k*.11+.022,0x8f6f17,.022,0,1); } }); }); });
/* 골목 */
var PAVERS={82:1,206:1};
SS.alleys.forEach(function(a){ var z=a[0], h=a[1]/2, gate=z===28, x0=gate?K.X0:AX0, sp=[[x0,CX-RD],[CX+RD,AX1]];
  if(a[1]>10){ rect(x0,AX1,z-3.6,z+3.6,C.asp,.002,1); sp.forEach(function(s){ rect(s[0],s[1],z-h,z-3.6,C.walk2,0,1); rect(s[0],s[1],z+3.6,z+h,C.walk2,0,1); rect(s[0],s[1],z-3.78,z-3.6,C.curb,.008,0); rect(s[0],s[1],z+3.6,z+3.78,C.curb,.008,0); }); }
  else sp.forEach(function(s){ if(PAVERS[z]){ rect(s[0],s[1],z-h,z+h,C.paver,0,1); rect(s[0],s[1],z-h+.55,z-h+.72,C.paver2,.006,0); rect(s[0],s[1],z+h-.72,z+h-.55,C.paver2,.006,0); } else rect(s[0],s[1],z-h,z+h,C.asp2,0,1); });
  /* 큰길 차도를 건너는 부분 가장자리는 큰길 그대로 */
  if(gate){ var gx=1316.9; rect(gx,K.X0,z-(a[1]>10?3.6:h),z+(a[1]>10?3.6:h),C.asp,.02,1); var gh2=(a[1]>10?3.6:h)-.25; rect(gx+1,K.X0,z-gh2-.05,z-gh2+.05,C.white,.033,1); rect(gx+1,K.X0,z+gh2-.05,z+gh2+.05,C.white,.033,1); for(var x=gx+2;x<K.X0-2;x+=5) rect(x,x+2.6,z-.06,z+.06,C.yellow,.033,1); } });
/* 세로 골목(뒷골목·바깥 골목·둘레길) */
var Z25=SS.alleys[0][0]-3;
var LN=SS.lanes.filter(function(l){ return l[2]!=='main'; });
LN.forEach(function(l){ var x=l[0], h=l[1]/2; cut(Z25,RZ0,rh).forEach(function(g){ rect(x-h,x+h,g[0],g[1],l[2]==='back'?C.asp2:C.asp,0,1);
    /* 흰 가장자리선(양옆) */ if(g[1]-g[0]>6){ rect(x-h+.34,x-h+.43,g[0]+1,g[1]-1,C.white,.014,l[2]!=='back'); rect(x+h-.43,x+h-.34,g[0]+1,g[1]-1,C.white,.014,l[2]!=='back'); } });
  rect(x-h,x+h,K.Z0,Z25,C.yard,0,1); });
/* 강변길(서쪽 끝은 신시가지 대로까지) */
rect(1317.1,K.X0,RZ0,RZ1,C.asp,.02,1); rect(1318.1,K.X0,RZ0+.25,RZ0+.35,C.white,.033,1); rect(1318.1,K.X0,RZ1-.35,RZ1-.25,C.white,.033,1); for(var x=1319.1;x<K.X0-2;x+=5) rect(x,x+2.6,SS.river-.06,SS.river+.06,C.yellow,.033,1);
rect(K.X0,AX1,RZ0,RZ1,C.asp,0,1); rect(AX1,K.X1,RZ0,RZ1,C.asp,0,1); rect(K.X0+1,K.X1-1,RZ0+.3,RZ0+.4,C.white,.014,0); rect(K.X0+1,K.X1-1,RZ1-.4,RZ1-.3,C.white,.014,0);
for(var x=K.X0+2;x<K.X1-3;x+=6) if(Math.abs(x-CX)>6) rect(x,x+3,SS.river-.06,SS.river+.06,C.yellow,.014,0);
/* ───────── 블록 땅 · 남쪽 끝 · 가장자리 ───────── */
var COLS=[]; SS.blocks.forEach(function(b){ if(b.row===0) COLS.push([b.x0,b.x1]); });
function clipMain(x0,x1){ if(x0<CX&&x1>CX-WOUT) x1=CX-WOUT; if(x1>CX&&x0<CX+WOUT) x0=CX+WOUT; return [x0,x1]; }
var TOWERB={}; SS.lots.forEach(function(o){ if(o.street==='yard') TOWERB[o.b]=o; });
var BEDS=[];
SS.blocks.forEach(function(b){ var q=clipMain(b.x0,b.x1), rg=SS.rng('ssyard'+b.id);
  if(TOWERB[b.id]){ rect(q[0],q[1],b.z0,b.z1,C.stone,0,1);
    for(var z=b.z0+4;z<b.z1-2;z+=6) rect(q[0]+1,q[1]-1,z,z+.25,C.yard,.008,0);
    var o=TOWERB[b.id], west=(b.x0+b.x1)/2<CX;
    [[q[0]+1,q[0]+6,b.z0+1,b.z0+3.2],[q[1]-6,q[1]-1,b.z0+1,b.z0+3.2],[q[0]+1,q[0]+6,b.z1-3.2,b.z1-1],[q[1]-6,q[1]-1,b.z1-3.2,b.z1-1]].forEach(function(e){ var fx0=o.x-(west?o.d:0), fx1=o.x+(west?0:o.d); if(e[1]>fx0-1&&e[0]<fx1+1&&e[3]>o.z-o.w/2-1&&e[2]<o.z+o.w/2+1) return; BEDS.push(e); }); }
  else { rect(q[0],q[1],b.z0,b.z1,C.yard,0,1);
    for(var i=0;i<14;i++){ var w=rg.r(2,9), d=rg.r(2,7), x=rg.r(q[0],q[1]-w), z=rg.r(b.z0,b.z1-d); rect(x,x+w,z,z+d,rg.pick([C.yard2,C.gravel,C.yard2,C.gravel,C.grass]),.006+i*.0007,0); } } });
COLS.forEach(function(c){ var q=clipMain(c[0],c[1]); rect(q[0],q[1],K.Z0,K.Z0+.6,C.yard,0,1); rect(q[0],q[1],RZ0-2.4,RZ0,C.walk,0,1); });
[[K.X0,AX0],[AX1,K.X1]].forEach(function(m,side){ cut(K.Z0,RZ0).forEach(function(g){ rect(m[0],m[1],g[0],g[1],C.gravel,0,1); if(g[1]-g[0]>4) rect(m[0]+1.2,m[1]-1.2,g[0]+1,g[1]-1,C.grass,.01,1); });
  SS.alleys.forEach(function(a){ var gate=a[0]===28; if(side===0&&gate) return; rect(m[0],m[1],a[0]-a[1]/2,a[0]+a[1]/2,C.gravel,0,1); }); });
/* ───────── 강변 산책로 ───────── */
var RV=SS.river; rect(K.X0,K.X1,RZ1,RV+4.1,C.curb,.004,1); rect(K.X0,K.X1,RV+4.1,RV+6.5,C.bike,0,1); rect(K.X0,K.X1,RV+6.5,RV+6.66,C.curb,.004,0); rect(K.X0,K.X1,RV+6.66,RV+9.8,C.walk,0,1);
for(var z=RV+9.8,i=0;z<PZ1-.01;z+=.6,i++) rect(K.X0,K.X1,z,Math.min(PZ1,z+.55),i%2?C.deck:C.deck2,0,0), rect(K.X0,K.X1,z+.55,Math.min(PZ1,z+.6),0x2e2016,0,0);
R.push([K.X0,K.X1,RV+9.8,PZ1,C.deck,0,2,0]);
for(x=K.X0+1;x<K.X1-3;x+=4.5) rect(x,x+2,RV+5.27,RV+5.33,C.white,.014,0);
/* ───────── 차선 · 횡단보도 · 정지선 ───────── */
function bigAt(z){ return BIG.indexOf(z)>=0; }
var XW=[];  /* 횡단보도 z 가운데 */
SS.alleys.forEach(function(a){ if(!bigAt(a[0])) return; var off=a[1]>10?9:a[1]/2+2; XW.push([a[0]-off,-1],[a[0]+off,1]); });
XW.forEach(function(w){ var z=w[0]; for(var x=-2.85;x<=2.9;x+=.95) rect(CX+x-.24,CX+x+.24,z-1.2,z+1.2,C.white,.016,1);
  /* 우측통행: 북(+z)으로 가는 차는 x<CX */ var zs=z+w[1]*1.9; if(w[1]<0) rect(CX-GI,CX-.2,zs-.18,zs+.18,C.white,.016,1); else rect(CX+.2,CX+GI,zs-.18,zs+.18,C.white,.016,1); });
(function(){ var holes=[]; SS.alleys.forEach(function(a){ if(!bigAt(a[0])) return; var h=a[1]>10?11.3:a[1]/2+4.2; holes.push([a[0]-h,a[0]+h]); }); var s=K.MAIN0, segs=[]; holes.forEach(function(h){ if(h[0]>s) segs.push([s,h[0]]); s=h[1]; }); segs.push([s,RZ0]);
  segs.forEach(function(g){ rect(CX-.17,CX-.07,g[0],g[1],C.yellow,.014,1); rect(CX+.07,CX+.17,g[0],g[1],C.yellow,.014,1); rect(CX-3.08,CX-2.98,g[0],g[1],C.white,.014,1); rect(CX+2.98,CX+3.08,g[0],g[1],C.white,.014,1); }); })();
/* 작은 골목 입구: 보도를 잇는 건널목 */
SS.alleys.forEach(function(a){ if(a[1]>10) return; [-1,1].forEach(function(s){ for(var z=a[0]-a[1]/2+.45;z<a[0]+a[1]/2-.3;z+=.9) rect(Math.min(CX+s*4.0,CX+s*6.0),Math.max(CX+s*4.0,CX+s*6.0),z-.2,z+.2,C.white,.016,0); }); });
/* 방지턱(무늬만)과 화살표 */
var TRI=[];
function bump(cx,cz,w,alongX){ for(var t=-w/2+.2,i=0;t<w/2-.45;t+=.5,i++){ var col=i%2?C.yellow:C.white; if(alongX) rect(cx-.3,cx+.3,cz+t,cz+t+.34,col,.018,0); else rect(cx+t,cx+t+.34,cz-.3,cz+.3,col,.018,0); } }
function arrow(x,z,dx,dz){ if(dx){ rect(Math.min(x,x+dx*1.3),Math.max(x,x+dx*1.3),z-.08,z+.08,C.white,.017,0); TRI.push([[x+dx*1.3,z-.32],[x+dx*2,z],[x+dx*1.3,z+.32]]); } else { rect(x-.08,x+.08,Math.min(z,z+dz*1.3),Math.max(z,z+dz*1.3),C.white,.017,0); TRI.push([[x-.32,z+dz*1.3],[x,z+dz*2],[x+.32,z+dz*1.3]]); } }
SS.alleys.forEach(function(a,i){ if(a[1]>10) return; var z=a[0], w=a[1]-.7; [CX-74,CX-30,CX+30,CX+74].forEach(function(x,j){ if((i+j)%3===0) bump(x,z,w,true); else if((i+j)%3===1){ arrow(x,z-1.1,1,0); arrow(x+3,z+1.1,-1,0); } }); });
LN.forEach(function(l,i){ for(var z=55,j=0;z<RZ0-12;z+=54,j++){ if((i+j)%2) bump(l[0],z+((i*7)%11),l[1]-.9,false); else { arrow(l[0]-1.2,z,0,1); arrow(l[0]+1.2,z+3,0,-1); } } });
/* 고가 아래 차도 선 */
[[AX0,CX-6.8],[CX+6.8,AX1]].forEach(function(s){ var q=K.RAIL.z; rect(s[0],s[1],q-3.3,q-3.2,C.white,.014,1); rect(s[0],s[1],q+3.2,q+3.3,C.white,.014,1); for(var x=s[0]+2;x<s[1]-3;x+=5) rect(x,x+2.6,q-.06,q+.06,C.yellow,.014,1); });
/* ───────── 어디인가 ───────── */
function kind(x,z){ if(z>RZ1) return z<PZ1?'prom':0; var d=Math.abs(x-CX), i, a; if(z>=RZ0) return 'road'; if(d<=RD&&z>=K.MAIN0) return 'road';
  for(i=0;i<SS.alleys.length;i++){ a=SS.alleys[i]; var dz=Math.abs(z-a[0]); if(x>=AX0&&x<=AX1){ if(dz<=rh(a)) return 'road'; if(dz<=a[1]/2) return 'walk'; } }
  for(i=0;i<LN.length;i++) if(Math.abs(x-LN[i][0])<=LN[i][1]/2&&z>=Z25) return 'road';
  return d<=WOUT?'walk':'yard'; }
function roadBox(x,z,a,b){ return kind(x-a,z-b)==='road'&&kind(x+a,z-b)==='road'&&kind(x-a,z+b)==='road'&&kind(x+a,z+b)==='road'; }
/* ───────── 토막 ───────── */
var T={};
function tile(i,j){ var k=i+','+j; return T[k]||(T[k]={id:'t'+k,x:(i+.5)*TS,z:(j+.5)*TS,x0:i*TS,x1:(i+1)*TS,z0:j*TS,z1:(j+1)*TS,r:[],c:[],t:[],beds:[],lots:[],fence:false}); }
function spread(x0,x1,z0,z1,fn){ for(var i=Math.floor(x0/TS);i<=Math.floor((x1-.001)/TS);i++) for(var j=Math.floor(z0/TS);j<=Math.floor((z1-.001)/TS);j++) fn(tile(i,j)); }
R.forEach(function(r){ spread(r[0],r[1],r[2],r[3],function(t){ t.r.push(r); }); });
CURBS.forEach(function(c){ spread(c[0]-.01,c[0]+.01,c[1],c[2],function(t){ t.c.push(c); }); });
TRI.forEach(function(q){ tile(Math.floor(q[1][0]/TS),Math.floor(q[1][1]/TS)).t.push(q); });
BEDS.forEach(function(e){ tile(Math.floor((e[0]+e[1])/2/TS),Math.floor((e[2]+e[3])/2/TS)).beds.push(e); });
SS.lots.forEach(function(o){ var c=SS.w(o,0,o.d/2); tile(Math.floor(c[0]/TS),Math.floor(c[1]/TS)).lots.push(o); });
spread(K.X0,K.X1,PZ1-.4,PZ1,function(t){ t.fence=true; });
var units=Object.keys(T).map(function(k){ return T[k]; });
/* 발 높이가 꺾이는 z (큰길 보도의 턱 내림) */
var HB=[SS.river-4.5,SS.river-4.49]; SS.alleys.forEach(function(a){ var h=a[1]/2; HB.push(a[0]-h-1.2,a[0]-h,a[0]+h,a[0]+h+1.2); }); HB.sort(function(a,b){ return a-b; });
function marks(a,b,step,extra){ var o=[a], v=(Math.floor(a/step)+1)*step; for(;v<b-.02;v+=step) if(v>a+.02) o.push(v); if(extra) extra.forEach(function(e){ if(e>a+.02&&e<b-.02) o.push(e); }); o.push(b); if(extra) o.sort(function(p,q){ return p-q; }); return o; }
function flat(B,k,col,x0,x1,z0,z1,off,h,near){ var xs=marks(x0,x1,near?10:20), zs=marks(z0,z1,near?5:10,h?HB:null), i, j;
  for(j=0;j+1<zs.length;j++){ var a=zs[j], b=zs[j+1], ya=Y+off, yb=Y+off, ym; if(b-a<.015) continue; if(h){ ym=(x0+x1)/2; var xm=Math.abs(ym-CX)<3.9?(ym<CX?CX-3.9:CX+3.9):ym; ya=SS.gh(xm,a+.002)+off; yb=SS.gh(xm,b-.002)+off; }
    for(i=0;i+1<xs.length;i++) B.quad(k,col,[xs[i],ya,a],[xs[i],yb,b],[xs[i+1],yb,b],[xs[i+1],ya,a]); } }
function tri(B,col,p,y){ var a=[p[0][0],y,p[0][1]], b=[p[1][0],y,p[1][1]], c=[p[2][0],y,p[2][1]]; if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0){ var t=b; b=c; c=t; } B.tri(y>Y+.0165&&col===C.white?'k':'r',col,a,b,c); }
function disc(B,x,z,y,r,col,n){ for(var i=0;i<n;i++){ var a=i/n*2*PI, b=(i+1)/n*2*PI; tri(B,col,[[x,z],[x+Math.cos(a)*r,z+Math.sin(a)*r],[x+Math.cos(b)*r,z+Math.sin(b)*r]],y); } }
/* 흠집: 덧씌운 자국·균열·맨홀·빗물 자국·낙서처럼 남은 표시 */
function wear(u,B){ var g=SS.rng('sswear'+u.id), i, k;
  B.stage('01_ground');
  for(i=0;i<34;i++){ var x=g.r(u.x0,u.x1), z=g.r(u.z0,u.z1), w=g.r(.5,2.4)/2, d=g.r(.6,4)/2; if(!roadBox(x,z,w,d)) continue; var col=g()<.55?C.patchD:C.patchL, y=Y+.0055+g()*.003;
    var j=function(){ return g.r(-.1,.1); }; B.quad('r',col,[x-w+j(),y,z-d],[x-w+j(),y,z+d+j()],[x+w+j(),y,z+d],[x+w,y,z-d+j()]); }
  for(i=0;i<26;i++){ x=g.r(u.x0,u.x1); z=g.r(u.z0,u.z1); var kk=kind(x,z); if(!kk||kk==='prom') continue; var dir=g()<.6?0:PI/2; dir+=g.r(-.5,.5); var wd=g.r(.012,.024);
    for(k=0;k<5;k++){ dir+=g.r(-.8,.8); var L=g.r(.25,.7), nx=x+Math.sin(dir)*L, nz=z+Math.cos(dir)*L; if(kind(nx,nz)!==kk) break; var px=Math.cos(dir)*wd, pz=-Math.sin(dir)*wd, yy=(kk==='walk'?SS.gh(x,z):Y)+.0115; B.quad('r',C.crack,[x-px,yy,z-pz],[nx-px,yy,nz-pz],[nx+px,yy,nz+pz],[x+px,yy,z+pz]); x=nx; z=nz; wd*=.85; } }
  /* 맨홀 */
  for(i=0;i<7;i++){ x=g.r(u.x0+1,u.x1-1); z=g.r(u.z0+1,u.z1-1); if(!roadBox(x,z,.7,.7)) continue; var r=g.r(.3,.42); disc(B,x,z,Y+.0175,r,0x46403a,12); disc(B,x,z,Y+.0195,r*.82,0x2e2b28,12); for(k=-1;k<=1;k++) B.quad('r',0x4c463f,[x-r*.55,Y+.021,z+k*r*.34-.02],[x-r*.55,Y+.021,z+k*r*.34+.02],[x+r*.55,Y+.021,z+k*r*.34+.02],[x+r*.55,Y+.021,z+k*r*.34-.02]); }
  /* 보도 위 껌·얼룩 */
  for(i=0;i<40;i++){ x=g.r(u.x0,u.x1); z=g.r(u.z0,u.z1); if(kind(x,z)!=='walk'||Math.abs(Math.abs(x-CX)-3.68)<.2) continue; var s=g.r(.03,.09); disc(B,x,z,SS.gh(x,z)+.0125,s,g.pick([0x55504a,0x6a645c,0x4a3f36]),5); }
  /* 빗물받이: 큰길 배수 띠 · 골목 가장자리 */
  function grate(x,z,alongX){ var a=alongX?.45:.16, b=alongX?.16:.45; B.quad('k',0x1a1a1b,[x-a,Y+.018,z-b],[x-a,Y+.018,z+b],[x+a,Y+.018,z+b],[x+a,Y+.018,z-b]); for(var t=-3;t<=3;t++){ var cx=x+(alongX?t*.12:0), cz=z+(alongX?0:t*.12), c=alongX?.025:.13, d=alongX?.13:.025; B.quad('k',0x55585c,[cx-c,Y+.021,cz-d],[cx-c,Y+.021,cz+d],[cx+c,Y+.021,cz+d],[cx+c,Y+.021,cz-d]); } }
  for(z=Math.ceil(u.z0/11)*11;z<u.z1;z+=11){ [-3.39,3.39].forEach(function(d){ if(CX+d>=u.x0&&CX+d<u.x1&&z<RZ0-1&&z>0) grate(CX+d,z,false); }); LN.forEach(function(l){ var x=l[0]+l[1]/2-.2; if(x>=u.x0&&x<u.x1&&z>Z25+1&&z<RZ0-1&&roadBox(x,z+4,.17,.5)) grate(x,z+4,false); }); }
  SS.alleys.forEach(function(a){ var z=a[0]-rh(a)+.2; if(z<u.z0||z>=u.z1) return; for(var x=Math.ceil(u.x0/14)*14;x<u.x1;x+=14) if(x>AX0+1&&x<AX1-1&&Math.abs(x-CX)>5&&roadBox(x,z,.5,.17)) grate(x,z,true); });
}
function yardBits(u,B){ var g=SS.rng('ssbits'+u.id); B.stage('01_ground');
  u.beds.forEach(function(e){ var x=(e[0]+e[1])/2, z=(e[2]+e[3])/2, w=e[1]-e[0], d=e[3]-e[2]; B.box('m',C.curb,x,Y,z,w,.36,d,{top:C.soil});
    for(var i=0;i<46;i++){ var px=g.r(e[0]+.2,e[1]-.2), pz=g.r(e[2]+.2,e[3]-.2), h=g.r(.12,.42), s=g.r(.1,.22), col=g.pick([0x4a6626,0x3c5a22,0x6b7a2a,0x8a6a2a,0x5a4a20]); B.cyl('m',col,px,Y+.36,pz,s,h,0,4,{open:true}); } });
  /* 블록 마당의 돌멩이·잡초 */
  for(var i=0;i<60;i++){ var x=g.r(u.x0,u.x1), z=g.r(u.z0,u.z1); if(kind(x,z)!=='yard'||z>RZ0-2.6||x<K.X0||x>K.X1||z<K.Z0) continue; if(g()<.55) B.box('m',g.pick([0x6a655c,0x857d70,0x554f47]),x,Y,z,g.r(.06,.18),g.r(.03,.07),g.r(.06,.16),{ry:g.r(0,3)}); else for(var j=0;j<3;j++) B.cyl('m',0x56682a,x+g.r(-.12,.12),Y,z+g.r(-.12,.12),.03,g.r(.1,.24),0,3,{open:true}); } }
/* 건물 밑 턱: 건물은 보도 높이(Y+CURB)에서 시작하므로 땅까지 받침을 댄다 */
function founds(u,B){ B.stage('01_ground'); u.lots.forEach(function(o){ B.at(0,0,0,0); B.lot(o); B.box('m',C.found,0,-K.CURB,o.d/2,o.w-.04,K.CURB-.004,o.d-.04,{no:'td'}); }); B.at(0,0,0,0); }
function railing(u,B,near){ var x0=Math.max(u.x0,K.X0), x1=Math.min(u.x1,K.X1), z=PZ1-.22; if(x1<=x0) return; B.stage('01_ground');
  B.quad('m',0x55504a,[x0,-.1,PZ1],[x1,-.1,PZ1],[x1,Y,PZ1],[x0,Y,PZ1]);
  if(!near){ B.box('k',C.iron,(x0+x1)/2,Y+.9,z,x1-x0,.1,.08); return; }
  B.box('m',C.curb,(x0+x1)/2,Y,z+.06,x1-x0,.1,.32);
  for(var x=Math.ceil(x0/2)*2;x<x1;x+=2){ B.box('k',C.iron,x,Y+.1,z,.08,.92,.08); }
  [.42,.68].forEach(function(h){ B.box('k',0x3a3d41,(x0+x1)/2,Y+h,z,x1-x0,.035,.035,{bot:true}); });
  B.box('m',0x5f4028,(x0+x1)/2,Y+1.02,z,x1-x0,.08,.16,{bot:true}); }
SS.module('streets',{
  units:units,
  build:function(u,B,near){ var i, r; B.at(0,0,0,0);
    for(i=0;i<u.r.length;i++){ r=u.r[i]; if(near){ if(r[6]===2) continue; } else if(!r[6]) continue;
      var x0=Math.max(r[0],u.x0), x1=Math.min(r[1],u.x1), z0=Math.max(r[2],u.z0), z1=Math.min(r[3],u.z1); if(x1<=x0||z1<=z0) continue;
      B.stage(r[5]>.012?'02_markings':'01_ground'); flat(B,r[5]>.012?'k':'r',r[4],x0,x1,z0,z1,r[5],r[7],near); }
    if(near){
      B.stage('01_ground'); u.c.forEach(function(c){ var z0=Math.max(c[1],u.z0), z1=Math.min(c[2],u.z1); if(z1<=z0) return; var zs=marks(z0,z1,1.6,HB), x=c[0]-c[3]*.004, xm=c[0]+c[3]*.3;
        for(var j=0;j+1<zs.length;j++){ var a=zs[j], b=zs[j+1]; if(b-a<.03) continue; var e=(Math.floor((a+b)/3.2)%5===0)?0x87837c:C.curb, ya=SS.gh(xm,a+.002)+.004, yb=SS.gh(xm,b-.002)+.004, b2=b-.025;
          if(c[3]<0) B.quad('m',e,[x,Y,a],[x,Y,b2],[x,yb,b2],[x,ya,a]); else B.quad('m',e,[x,Y,b2],[x,Y,a],[x,ya,a],[x,yb,b2]); } });
      B.stage('02_markings'); u.t.forEach(function(q){ tri(B,C.white,q,Y+.017); });
      wear(u,B); yardBits(u,B); founds(u,B); }
    else { u.beds.forEach(function(e){ B.stage('01_ground'); B.box('m',0x4a5a2a,(e[0]+e[1])/2,Y,(e[2]+e[3])/2,e[1]-e[0],.4,e[3]-e[2]); }); }
    if(u.fence) railing(u,B,near); },
  solids:function(u,COL){ u.beds.forEach(function(e){ COL.box((e[0]+e[1])/2,(e[2]+e[3])/2,(e[1]-e[0])/2,(e[3]-e[2])/2); });
    if(u.fence){ var x0=Math.max(u.x0,K.X0), x1=Math.min(u.x1,K.X1); if(x1>x0) COL.fence(x0,PZ1-.22,x1,PZ1-.22,.15); } }
});
})();
