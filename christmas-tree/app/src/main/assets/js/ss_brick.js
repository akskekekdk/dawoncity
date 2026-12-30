/* ss_brick.js — 🧱 성수동 벽돌 건물(kind=brick 필지 전부, 간판 제외).
 *  필지 좌표: +x 앞면을 따라, −z 길 쪽, z=0 앞면, z=o.d 뒷면, y=0 보도. 화면에서는 +x 가 왼쪽.
 *  비워 두는 자리: 간판 띠(y F1−0.75 ~ F1−0.1), 돌출 간판(x w/2−0.65 ~ w/2, 2층 높이).
 *  단계: 01_mass 02_brickwork 03_glazing 04_shopfront 05_roof 06_steel 07_services 08_ivy_weather
 */
(function(){
'use strict';
var SS=window.SS; if(!SS||!SS.module) return; var K=SS.K, PI=Math.PI, H=PI/2, F1=K.F1, F2=K.F2;
var TH=.25, ZF=.175, ZG=.212, ZC=.196;                 // 벽 두께 · 창틀 · 유리 · 커튼 깊이
var SIGN0=F1-.75, OPEN=F1-.78;                          // 1층 개구부 윗선
var STEEL=0x151619, CONC=0x6f6d68, WOOD=0x6a4428, WOOD2=0x8a5c36, STONE=0x8d877a, ZINC=0x565d64, ROOFG=0x1d3a2b, CREAM=0xb8ad94;
var LOTS=SS.lots.filter(function(o){ return o.kind==='brick'; });
var BLK={}; SS.blocks.forEach(function(b){ BLK[b.id]=b; });
function dim(c,k){ return SS.mix(0x000000,c,k); }

/* ───────── 건물마다 정해지는 것(양식·색·드러난 옆면): 처음 한 번 ───────── */
var NAMES=['grid','arch','glass','pilaster','villa','conc','white','french'];
var SPEC={};
(function(){ var prev=[null,null];
  LOTS.forEach(function(o){ var R=SS.rng('brick-style'+o.id), w=o.w, fl=o.fl, cand=[];
    cand.push(['grid',3+(o.use==='craft'?3:0)],['arch',fl<=4?3:1.2],['pilaster',w>=11&&fl>=3?3:.8]);
    cand.push(['glass',(o.use==='office'||o.use==='shop')?3:.8],['villa',o.use==='home'?7:.4],['conc',(o.use==='office'||o.use==='cafe')?2.4:1],['french',o.use==='cafe'||o.use==='home'?2.4:1],['white',1.1]);
    var st, n=0; do{ st=R.w(cand); n++; } while(n<12&&(st===prev[0]||st===prev[1])); prev=[st,prev[0]];
    var col, q=R();
    if(st==='white') col=R.pick([0x97938a,0x9e9682,0x8a8880]);
    else if(q<.05) col=R.pick([0x6b4638,0x5c3e32,0x75503e]);       // 갈색
    else if(q<.09) col=R.pick([0x6c6966,0x585553,0x7c7872]);       // 회색
    else col=SS.tint(dim(o.col,R.r(.44,.6)),.05,R);
    var b=BLK[o.b], sides=[];
    [1,-1].forEach(function(s){ var p=SS.w(o,s*o.w/2,0), open;
      if(Math.abs(Math.sin(o.yaw))>.5) open=Math.abs(p[1]-b.z0)<1.6||Math.abs(p[1]-b.z1)<1.6;
      else open=!LOTS.some(function(m){ if(m===o||m.b!==o.b||Math.abs(m.z-o.z)>1) return false; return Math.abs(m.x-(p[0]))<m.w/2+1; });
      if(open) sides.push(s); });
    SPEC[o.id]={st:st,col:col,sides:sides}; }); })();
SS.brickSpec=SPEC;

/* 한 채 삼각형 예산: 꼭 필요한 것을 먼저 그리고, 덧장식은 남는 만큼만 */
var BASE=0, LIM=3500;
function count(B){ var n=0, k; for(k in B.s) n+=B.s[k].ni/3; return n; }
function left(B){ return LIM-(count(B)-BASE); }

/* ───────── 면 도우미 ───────── */
function face(B,k,c,x0,x1,y0,y1,z){ B.quad(k,c,[x1,y0,z],[x0,y0,z],[x0,y1,z],[x1,y1,z]); }             // −z 를 보는 네모
function floorq(B,k,c,x0,x1,z0,z1,y){ B.quad(k,c,[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]); }            // 위를 보는 네모
function ceilq(B,k,c,x0,x1,z0,z1,y){ B.quad(k,c,[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]); }
function sideR(B,k,c,x,z0,z1,y0,y1){ B.quad(k,c,[x,y0,z1],[x,y0,z0],[x,y1,z0],[x,y1,z1]); }             // +x 를 보는 네모
function sideL(B,k,c,x,z0,z1,y0,y1){ B.quad(k,c,[x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0]); }             // −x
function backq(B,k,c,x0,x1,y0,y1,z){ B.quad(k,c,[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]); }
/* 구멍 뚫린 벽 + 구멍 안쪽 옆면. B.wall 의 옆면은 감는 방향이 반대라 구멍 안에서 보이지 않으므로(창 너머로 하늘이 보였다), 두께 0 으로 벽면만 받고 옆면은 여기서 댄다 */
function wallH(B,col,x0,y0,w,h,holes,rev){ B.wall('m',col,x0,y0,w,h,0,0,holes,col); holes.forEach(function(q){ var a=q.x, b=q.x+q.w, c=q.y, d=q.y+q.h, side=d-(q.arch||0), i, pr=null; sideR(B,'m',rev,a,0,TH,c,side); sideL(B,'m',rev,b,0,TH,c,side); floorq(B,'m',rev,a,b,0,TH,c);
    if(!q.arch) ceilq(B,'m',rev,a,b,0,TH,d); else for(i=0;i<=8;i++){ var t=PI*i/8, p=[(a+b)/2-Math.cos(t)*q.w/2, side+Math.sin(t)*q.arch]; if(pr) B.quad('m',rev,[pr[0],pr[1],0],[p[0],p[1],0],[p[0],p[1],TH],[pr[0],pr[1],TH]); pr=p; } }); }
/* 앞으로 튀어나온 띠(앞·위·아래·양끝) */
function ledge(B,c,x0,x1,y0,h,p,top){ B.box('m',c,(x0+x1)/2,y0,-p/2+.005,x1-x0,h,p+.01,{no:LIM<2000?'blr':'b',bot:1,top:top}); }

/* ───────── 반복 부재 ───────── */
SS.block('br_chair',function(B,v){ var c=[WOOD2,0x1f2124,0x42161a,0x1c342a][v]; B.box('m',c,0,.42,0,.4,.05,.4).box('m',c,0,.47,.18,.4,.42,.04); [[-.16,-.16],[.16,-.16],[-.16,.16],[.16,.16]].forEach(function(p){ face(B,'m',STEEL,p[0]-.02,p[0]+.02,0,.42,p[1]); }); },4);
SS.block('br_table',function(B,v){ B.cyl('m',v?0x8d877a:WOOD2,0,.7,0,.34,.05,.34,6).cyl('k',STEEL,0,0,0,.04,.7,.04,3,{open:1}); floorq(B,'k',STEEL,-.18,.18,-.18,.18,.03); B.cyl('m',0xc9c3b4,.1,.75,-.06,.05,.09,.055,4); if(v) B.cyl('m',0xc9c3b4,-.12,.75,.08,.05,.09,.055,4); },2);
SS.block('br_plant',function(B,v){ var pot=[0x8a4a32,0x2a2c2f,0x9a948a][v%3], g=[0x2f4a24,0x3d5a28,0x55601f][v%3]; B.cyl('m',pot,0,0,0,.11,.26,.15,6); var i,a; for(i=0;i<4;i++){ a=i*2.4+v; B.tri('m',g,[0,.25,0],[Math.cos(a)*.2,.5+(i%3)*.12,Math.sin(a)*.14],[Math.cos(a+1.3)*.13,.34,Math.sin(a+1.3)*.11]); B.tri('m',g,[0,.25,0],[Math.cos(a+1.3)*.13,.34,Math.sin(a+1.3)*.11],[Math.cos(a)*.2,.5+(i%3)*.12,Math.sin(a)*.14]); } },3);
SS.block('br_flower',function(B,v){ B.cyl('m',[0x6b6f72,0x8a4a32][v&1],0,0,0,.1,.3,.14,5,{open:1}); var c=[0xb8323a,0xd9a21e,0xc75a86,0xd8d2c4,0x7b4a9c][v], i; for(i=0;i<5;i++){ var a=i*1.257, x=Math.cos(a)*.09, z=Math.sin(a)*.07, y=.42+(i%2)*.09; face(B,'m',0x35562a,x-.015,x+.015,.28,y,z+.01); face(B,'m',c,x-.055,x+.055,y,y+.08,z); floorq(B,'m',c,x-.055,x+.055,z,z+.08,y+.08); } },5);
SS.block('br_mani',function(B,v){ var c=[0x2e3a4e,0x8a4230,0xb0a488,0x3f4f3a][v]; B.cyl('k',STEEL,0,0,0,.16,.03,.16,6).cyl('k',STEEL,0,0,0,.02,.6,.02,4,{open:1}).cyl('m',c,0,.55,0,.19,.45,.13,5,{open:1}).cyl('m',c,0,1.0,0,.13,.33,.2,5,{open:1}).box('m',c,0,1.3,0,.34,.05,.2,{no:'fblr'}).cyl('m',0xc9bba6,0,1.33,0,.09,.22,.07,4); },4);
SS.block('br_ac',function(B){ B.box('m',0x9d9c94,0,0,0,.72,.5,.28,{bot:1}); face(B,'m',0x3b3d40,-.3,.08,.07,.43,-.145); face(B,'m',0x8a8a84,-.3,.08,.23,.27,-.15); face(B,'k',STEEL,-.3,-.26,-.12,0,-.1); face(B,'k',STEEL,.26,.3,-.12,0,-.1); });
SS.block('br_parasol',function(B,v){ var c=[0x8a2f2a,0xb8ad94,0x2f5a52,0xb0782a][v], c2=SS.mix(c,0xd8d0bc,.35), i; B.cyl('k',STEEL,0,0,0,.03,2.2,.03,4,{open:1}).box('k',STEEL,0,0,0,.4,.05,.4); for(i=0;i<8;i++){ var a=i*PI/4, b=(i+1)*PI/4, p=[Math.cos(a)*1.15,1.95,Math.sin(a)*1.15], q=[Math.cos(b)*1.15,1.95,Math.sin(b)*1.15], t=[0,2.35,0]; B.tri('m',i&1?c2:c,t,q,p); B.tri('m',dim(c,.6),t,p,q); } },4);
SS.block('br_shade',function(B){ face(B,'k',STEEL,-.01,.01,.12,.7,0); B.cyl('k',0x23262a,0,0,0,.16,.13,.05,5,{open:1}).cyl('e',0xffd590,0,-.04,0,.06,.05,.09,5,{open:1}); ceilq(B,'e',0xffd590,-.06,.06,-.06,.06,-.04); });

/* ───────── 창: {x(가운데),y,w,h,t,arch} ───────── */
/* 유리: 반사 재질(g·w)은 비스듬히 보면 하늘이 그대로 비쳐 구멍처럼 보인다 → 대부분은 무광 짙은 유리 + 비친 자국, 일부만 밤에 켜지는 창(w)·반사 유리(g) */
function pane(B,R,x0,x1,y0,y1,z,n,glint){ var i, s=(x1-x0)/n; for(i=0;i<n;i++){ var q=R(), a=x0+s*i, b=a+s;
    if(q<.2) face(B,'w',R.pick([0x2e3a40,0x3a362c,0x26323c]),a,b,y0,y1,z);
    else if(q<.3) face(B,'g',R.pick([0x121a20,0x182228]),a,b,y0,y1,z);
    else { face(B,'m',R.pick([0x141d25,0x1c2830,0x101820,0x222c30]),a,b,y0,y1,z); if(glint&&q<.75){ var t=R.r(.25,.65)*(b-a); B.tri('m',0x34454f,[a+t,y1,z-.004],[a,y1-(y1-y0)*R.r(.3,.7),z-.004],[a,y1,z-.004]); } } } }
function hole(q){ return {x:q.x-q.w/2,y:q.y,w:q.w,h:q.h,arch:q.arch}; }
function bar(B,x0,x1,y0,y1,c){ face(B,'m',c,x0,x1,y0,y1,ZF); }
function glaze(B,q,R,lo,fc){ var x0=q.x-q.w/2, x1=q.x+q.w/2, y0=q.y, y1=q.y+q.h, i, f=.055;
  pane(B,R,x0,x1,y0,y1,ZG,q.arch?1:(q.w>2.2?Math.min(lo?2:5,Math.round(q.w/(lo?3:1.6))):1),!lo);
  bar(B,x0,x0+f,y0,y1,fc); bar(B,x1-f,x1,y0,y1,fc); bar(B,x0+f,x1-f,y0,y0+f,fc); if(!q.arch) bar(B,x0+f,x1-f,y1-f,y1,fc);
  var top=q.arch?y1-q.arch:y1-f, t=q.t;
  if(q.arch) bar(B,x0+f,x1-f,top-.025,top+.025,fc);
  if(t==='grid'){ var nx=lo?2:Math.max(2,Math.round(q.w/.55)), ny=lo?2:3; for(i=1;i<nx;i++) bar(B,x0+q.w*i/nx-.018,x0+q.w*i/nx+.018,y0+f,q.arch?top:y1-f,fc); for(i=1;i<ny;i++) bar(B,x0+f,x1-f,y0+(top-y0)*i/ny-.016,y0+(top-y0)*i/ny+.016,fc); if(q.arch&&!lo) bar(B,q.x-.018,q.x+.018,top,y1-.02,fc); }
  else if(t==='french'){ bar(B,q.x-.04,q.x+.04,y0+f,y1-(q.arch?0:f),fc); if(!lo){ bar(B,x0+f,x1-f,y0+.42,y0+.47,fc); if(!q.arch) bar(B,x0+f,x1-f,y1-.45,y1-.41,fc); face(B,'m',fc,x0+f,q.x-.04,y0+f,y0+.42,ZC); face(B,'m',fc,q.x+.04,x1-f,y0+f,y0+.42,ZC); } }
  else if(t==='slide'){ bar(B,q.x-.035,q.x+.035,y0+f,y1-f,fc); face(B,'m',0x2b3942,q.x+.035,x1-f,y0+f,y1-f,ZG-.008); }
  else if(t==='pane'){ var n=Math.max(1,Math.round(q.w/(lo?2.4:1.05))); for(i=1;i<n;i++) bar(B,x0+q.w*i/n-.025,x0+q.w*i/n+.025,y0+f,y1-f,fc); if(q.h>1.6) bar(B,x0+f,x1-f,y1-.55,y1-.5,fc); }
  else { bar(B,q.x-.025,q.x+.025,y0+f,top,fc); if(!lo) bar(B,x0+f,x1-f,y0+q.h*.68,y0+q.h*.68+.045,fc); }
  if(q.w>3) return;
  var k=R()*(lo?1.8:1), cc=R.pick([0xb3a88e,0x8d8478,0x7a4a3e,0x5d6b6a,0xc2bcae,0x9a7b4f]);
  if(k<.2){ var h=R.r(.25,.6)*(top-y0); face(B,'m',cc,x0+f,x1-f,top-h,top,ZC); if(!lo) face(B,'m',dim(cc,.6),x0+f,x1-f,top-h,top-h+.04,ZC-.004); }        // 블라인드
  else if(k<.42){ var cw=q.w*R.r(.18,.3); face(B,'m',cc,x0+f,x0+f+cw,y0+f,top,ZC); if(R()<.7) face(B,'m',cc,x1-f-cw*.8,x1-f,y0+f,top,ZC); }       // 커튼
}
/* 창 둘레 벽돌 장식 */
function trim(B,q,col,st,R,lo){ var x0=q.x-q.w/2, x1=q.x+q.w/2, y1=q.y+q.h, dk=dim(col,.74), lt=SS.mix(col,0xc0a080,.2), i;
  if(lo){ if(q.few) return; var sc=st==='white'?0x4a4a48:st==='villa'?STONE:dk; if(q.t!=='french'&&!q.nosill) face(B,'m',sc,x0-.09,x1+.09,q.y-.12,q.y,-.03); if(!q.arch) face(B,'m',st==='white'?0x3a3a38:sc,x0-.08,x1+.08,y1,y1+.18,-.022); return; }
  if(q.t!=='french'&&!q.nosill){ ledge(B,st==='white'?0x4a4a48:(st==='villa'?STONE:dk),x0-.09,x1+.09,q.y-.11,.11,.09); }
  if(q.arch){ var n=lo?5:7, rx=q.w/2, ry=q.arch, ay=y1-q.arch, t=.2, pr=null;   /* 아치 홍예: 벽돌을 부채꼴로 */
    for(i=0;i<=n;i++){ var a=PI*i/n, p=[q.x-Math.cos(a)*rx, ay+Math.sin(a)*ry], o=[q.x-Math.cos(a)*(rx+t), ay+Math.sin(a)*(ry+t)]; if(pr) B.quad('m',(i&1)?dk:SS.mix(col,dk,.4),[o[0],o[1],-.03],[p[0],p[1],-.03],[pr[0][0],pr[0][1],-.03],[pr[1][0],pr[1][1],-.03]); pr=[p,o]; }
    B.box('m',lt,q.x,y1+.03,-.03,.14,.24,.06,{no:'b'}); }
  else if(st==='villa'||st==='white'){ ledge(B,st==='white'?0x3a3a38:STONE,x0-.06,x1+.06,y1,.1,.05); }
  else { var m=lo?3:Math.max(3,Math.round((q.w+.16)/.16)), bw=(q.w+.16)/m;   /* 세워쌓기 인방 */
    face(B,'m',dk,x0-.08,x1+.08,y1,y1+.22,-.022); if(!lo&&q.w<2.6) for(i=0;i<m;i+=2) face(B,'m',SS.tint(lt,.08,R),x0-.08+i*bw+.012,x0-.08+(i+1)*bw-.012,y1+.012,y1+.21,-.028); }
}
/* 가로로 n개 고르게 */
function bays(a,b,ww,gap){ var W=b-a, n=Math.max(1,Math.floor((W+gap)/(ww+gap))), o=[], i, s=W/n; for(i=0;i<n;i++) o.push({x:a+s*(i+.5),s:s}); return o; }

/* 위층 창 배치 */
function upper(o,S,R){ var w=o.w, fl=o.fl, st=S.st, a=-w/2+.42, b=w/2-.68, W=[], i, k, y, lo=o.lod>0, g=lo?1.2:w>13&&fl>4?.5:0;
  if(st==='grid'){ var ww=R.r(1.45,1.85), L=bays(a,b,ww,.6+g); for(k=1;k<fl;k++){ y=F1+F2*(k-1); L.forEach(function(q){ W.push({x:q.x,y:y+.68,w:ww,h:1.65,t:'grid'}); }); } }
  else if(st==='arch'){ var aw=R.r(1.05,1.35), L2=bays(a,b,aw,.62+g), mix=R()<.5||lo||fl>4; for(k=1;k<fl;k++){ y=F1+F2*(k-1); L2.forEach(function(q){ var ar=(!mix||k===fl-1)&&!(lo&&w>11); W.push({x:q.x,y:y+.66,w:aw,h:1.72,t:'std',arch:ar?aw*.42:0}); }); } }
  else if(st==='glass'){ var cut=a+(b-a)*R.r(.55,.72), flip=R()<.5, ga=flip?b-(cut-a):a, gb=flip?b:cut, ra=flip?a:cut+.5, rb=flip?ga-.5:b;
    for(k=1;k<fl;k++){ y=F1+F2*(k-1); W.push({x:(ga+gb)/2,y:y+.3,w:gb-ga,h:2.15,t:'pane',nosill:1,big:1}); if(rb-ra>.9) bays(ra,rb,.85,.5+g).forEach(function(q){ W.push({x:q.x,y:y+.7,w:Math.min(.85,q.s-.3),h:1.55,t:'std'}); }); } }
  else if(st==='pilaster'){ var n=Math.max(2,Math.round((b-a)/(2.5+g))), s=(b-a)/n; for(k=1;k<fl;k++){ y=F1+F2*(k-1); for(i=0;i<n;i++) W.push({x:a+s*(i+.5),y:y+.62,w:s-.72,h:1.68,t:(s>2.2?'grid':'std'),arch:(!lo&&k===fl-1&&R.pick([0,1]))?.3:0}); } }
  else if(st==='villa'){ var sx=a+.55, L3=bays(a+1.45,b,1.7,.6+g); W.push({x:sx,y:F1+.35,w:.7,h:F2*(fl-1)-.95,t:'std',stair:1,nosill:1}); for(k=1;k<fl;k++){ y=F1+F2*(k-1); L3.forEach(function(q,j){ var bal=(j+k)%2===0||L3.length<2; W.push({x:q.x,y:y+(bal?.12:.85),w:Math.min(1.8,q.s-.5),h:bal?2.1:1.3,t:'slide',bal:bal,nosill:bal}); }); } }
  else if(st==='conc'){ for(k=1;k<fl;k++){ y=F1+F2*(k-1); var two=R()<.4&&b-a>7, m=a+(b-a)*R.r(.3,.7); if(two){ W.push({x:(a+m-.3)/2,y:y+.8,w:m-.3-a,h:1.35,t:'pane'}); W.push({x:(m+.3+b)/2,y:y+.8,w:b-m-.3,h:1.35,t:'pane'}); } else W.push({x:(a+b)/2,y:y+.8,w:(b-a)-.3,h:1.35,t:'pane'}); } }
  else if(st==='white'){ var L4=bays(a,b,1.15,.95+g); for(k=1;k<fl;k++){ y=F1+F2*(k-1); L4.forEach(function(q){ W.push({x:q.x,y:y+.12,w:1.15,h:2.18,t:'french',rail:1,arch:(!lo&&k===fl-1&&fl>2)?.35:0}); }); } }
  else { var L5=bays(a,b,1.25,.8+g), deck=R()<.6||lo; for(k=1;k<fl;k++){ y=F1+F2*(k-1); L5.forEach(function(q){ W.push({x:q.x,y:y+.12,w:1.25,h:2.15,t:'french',rail:!deck}); }); if(deck) W.push({deck:1,y:y,x0:a-.1,x1:b}); } }
  return W; }

/* ───────── 1층 ───────── */
/* 1층 개구부와 문 자리: 따로 씨앗을 둔 순수 계산이라 그리기(build)와 SS.doorU 가 늘 같은 값을 얻는다. 예산에 따라 소품을 덜어도 문은 움직이지 않는다 */
function plan(o){ var R=SS.rng('brickdoor'+o.id), w=o.w, st=SPEC[o.id].st, a, b;
  if(o.use==='home'){ a=-w/2+.36; b=w/2-.36; return {a:a,b:b,u:R.r(a+.85,a+(b-a)*.35)}; }
  a=-w/2+(st==='conc'?.6:.36); b=w/2-(st==='conc'?.6:.36);
  var arch=st==='arch', pier=arch?.55:st==='conc'?.5:.28, n=Math.max(2,Math.round((b-a)/(o.lod>0?4.6:arch?2.5:3.2))), sw=(b-a-pier*(n-1))/n, door=R.i(0,n-1);
  return {a:a,b:b,pier:pier,n:n,s:sw,door:door,u:a+door*(sw+pier)+sw/2}; }
var prevDoorU=SS.doorU;
SS.doorU=function(o){ if(o.kind!=='brick') return prevDoorU?prevDoorU(o):0; return plan(o).u; };
var CLEAR=1.45;   /* 문 한가운데에서 이 안에는 화분·입간판을 두지 않는다 */
function doorLeaf(B,x,z,dir,c,glass){ /* 안으로 90° 가까이 열린 문짝: 경첩 (x,z) */ var ry=dir*(H-.25), L=.85, cx=x+dir*Math.cos(ry)*0+ (dir>0?1:-1)*Math.cos(H-.25)*L/2, cz=z+Math.sin(H-.25)*L/2; B.box('m',c,cx,.03,cz,L,2.2,.05,{ry:-ry}); }
function room(B,o,R,x0,x1,depth,wallc,floorc){ floorq(B,'m',floorc,x0,x1,0,depth,.015); face(B,'m',wallc,x0,x1,0,3.02,depth); ceilq(B,'m',0x3a3734,x0,x1,TH,depth,3.02); sideR(B,'m',dim(wallc,.8),x0,TH,depth,0,3.02); sideL(B,'m',dim(wallc,.8),x1,TH,depth,0,3.02); }
function pendants(B,x0,x1,z,n){ var i; for(i=0;i<n;i++) B.put('br_shade',x0+(x1-x0)*(i+.5)/n,2.32,z); }
function shelves(B,x0,x1,z,R,lo,goods){ var k, x; for(k=0;k<(lo?2:3);k++){ var y=1.05+k*.45; face(B,'m',WOOD,x0,x1,y,y+.04,z-.22); floorq(B,'m',WOOD,x0,x1,z-.22,z,y+.04); for(x=x0+.12;x<x1-.1;x+=R.r(.26,.44)*(lo?3:1)){ var h=R.r(.1,.3), c=R.pick(goods); face(B,'m',c,x-.07,x+R.r(.01,.09),y+.04,y+.04+h,z-.16); } } }

function interior(B,o,R,lo,x0,x1,kind){ var W=x1-x0, D=3.6, i, x, goods;
  if(kind==='cafe'){ var wc=R.pick([0x41321f,0x13261c,0x4a463c,0x2e1014,0x0f1a28]); room(B,o,R,x0,x1,D,wc,0x3c2414);
    face(B,'m',0x4a2e1a,x0,x1,0,.95,D-.02); face(B,'w',0x452e18,x0+.3,x1-.3,1.0,2.55,D-.014);
    var cl=Math.min(W*.55,4), cx=R()<.5?x0+cl/2+.15:x1-cl/2-.15;
    B.box('m',R.pick([WOOD,0x2b2e30,0x4a6056]),cx,0,2.55,cl,.95,.55).box('m',0xb9b0a0,cx,.95,2.55,cl+.1,.06,.66,{no:'',bot:1});
    B.box('k',R.pick([0x9a9da0,0x8a2a24,0x2a2c30]),cx-cl*.22,1.01,2.55,.62,.42,.38).box('k',0x3a3c40,cx-cl*.22,1.43,2.55,.5,.07,.34).box('e',0xffb050,cx-cl*.22,1.3,2.355,.06,.04,.01,{no:'blrtd'}); B.box('k',0x2a2c30,cx-cl*.22+.48,1.01,2.55,.16,.5,.2);
    B.box('m',0xcfc8b8,cx+cl*.25,1.01,2.52,.5,.22,.35).box('m',0x9a5a30,cx+cl*.25,1.04,2.34,.4,.12,.01,{no:'blr'});
    shelves(B,cx-cl/2+.1,cx+cl/2-.1,D,R,lo,[0xd8d2c4,0x9a6a3a,0x35564a,0x8a3a30,0xc0a050]);
    var mx=cx<(x0+x1)/2?x1-.9:x0+.9; face(B,'m',0x1d2620,mx-.6,mx+.6,1.45,2.4,D-.03); for(i=0;i<(lo?2:5);i++) face(B,'e',0x8a887c,mx-.46,mx-.46+R.r(.4,.9),2.2-i*.14,2.23-i*.14,D-.045);
    var n=Math.max(1,Math.floor(W/(lo?4.2:3.4))); for(i=0;i<(lo?1:n);i++){ x=x0+W*(i+.5)/n+R.r(-.2,.2); var tz=R.r(.95,1.45), cv=R.i(0,3); B.put('br_table',x,.015,tz,0,1,i&1); B.put('br_chair',x-.55,.015,tz,-H+R.r(-.2,.2),1,cv); if(!lo) B.put('br_chair',x+.55,.015,tz,H+R.r(-.2,.2),1,cv); }
    pendants(B,x0+.3,x1-.3,1.6,lo?1:Math.max(2,Math.round(W/3)));
    if(!lo) B.put('br_plant',x0+.3,.015,D-.4,0,1.5,R.i(0,2)); }
  else if(kind==='clothes'||kind==='shoes'||kind==='flower'){ var wc2=kind==='flower'?0x1a2e20:kind==='shoes'?0x382616:R.pick([0x4e483e,0x1e2230,0x463824]); room(B,o,R,x0,x1,D,wc2,kind==='flower'?0x3e3c36:0x3c2414);
    face(B,'w',SS.mix(wc2,0xffd8a0,.18),x0+.4,x1-.4,1.95,2.75,D-.014);
    if(kind==='clothes'){ B.box('k',0x8c8a84,(x0+x1)/2,1.78,D-.35,W-.8,.035,.035); for(x=x0+.55;x<x1-.5;x+=lo?1.1:.3){ var c=R.pick([0x2e3a4e,0x8a4230,0xb0a488,0x3f4f3a,0x222326,0xc9a050,0x7a3048]), h=R.r(.65,1.05); B.box('m',c,x,1.74-h,D-.35,lo?.34:.18,h,.34,{no:'bdt'}); }
      for(i=0;i<(lo?1:2);i++) if(left(B)>500) B.put('br_mani',i?x1-.6:x0+.6,.015,.85,R.r(-.3,.3),1,R.i(0,3));
      B.box('m',WOOD,(x0+x1)/2,0,1.7,Math.min(1.8,W*.3),.72,.7); for(i=0;i<(lo?2:4);i++) B.box('m',R.pick([0x8a4230,0xb0a488,0x2e3a4e,0x3f4f3a]),(x0+x1)/2-.55+i*.37,.72,1.7,.3,.14,.42,{no:'d'}); }
    else if(kind==='shoes'){ face(B,'w',0x3a2c1e,x0+.4,x1-.4,2.3,2.8,D-.016); for(var k=0;k<(lo?2:3);k++){ var y=.45+k*.45; B.box('m',0xc2b8a4,(x0+x1)/2,y,D-.18,W-.6,.04,.34,{no:'b',bot:1}); for(x=x0+.6;x<x1-.45;x+=lo?1.8:.72){ if(left(B)<(lo?700:1500)) break; var sc=R.pick([0x222326,0x7a4a2e,0xc9c3b4,0x8a2f2a,0x2e3a5e]); B.box('m',sc,x,y+.04,D-.2,.3,.09,.18,{no:'bd'}); face(B,'m',sc,x-.15,x-.02,y+.13,y+.21,D-.27); } }
      B.box('m',0x7a3a30,(x0+x1)/2,0,1.5,Math.min(1.6,W*.35),.42,.5); B.put('br_plant',x0+.4,.015,.8,0,1.6,1); B.put('br_plant',x1-.4,.015,.8,0,1.3,2); }
    else { for(var r=0;r<(lo?1:2);r++){ var fz=1.0+r*.8, fy=r*.3; if(r) B.box('m',WOOD,(x0+x1)/2,fy-.05,fz,W-.7,.05,.4,{no:'b'}); for(x=x0+.55;x<x1-.4;x+=lo?2.2:.95){ if(!r&&Math.abs(x-(x0+x1)/2)<.7) continue; if(left(B)<(lo?800:1800)) break; B.put('br_flower',x+R.r(-.06,.06),r?fy:.015,fz,R.r(0,6),R.r(.85,1.15),R.i(0,4)); } }
      face(B,'w',0x2e3a28,x0+.4,x1-.4,2.2,2.8,D-.016); shelves(B,x0+.4,x0+W*.45,D,R,lo,[0x35562a,0x8a4a32,0x4a6a3a]); }
    pendants(B,x0+.3,x1-.3,1.5,lo?1:Math.max(2,Math.round(W/3.5))); }
  else if(kind==='craft'){ room(B,o,R,x0,x1,D,R.pick([0x382c1c,0x302c24,0x281e16]),0x6e675c);
    var bl=Math.min(W*.6,3.6), bx=R()<.5?x0+bl/2+.3:x1-bl/2-.3;
    B.box('m',WOOD,bx,.78,1.9,bl,.08,.85,{bot:1}); [-1,1].forEach(function(s){ B.box('m',WOOD,bx+s*(bl/2-.1),0,1.9,.1,.78,.7,{no:'t'}); });
    for(i=0;i<3;i++){ var hx=bx-bl/2+.45+i*(bl-.9)/2, hc=R.pick([0x7a4a26,0x9a6a3a,0x4a2c1c,0x2f4038,0x8a2f2a]); floorq(B,'m',hc,hx-.3,hx+.3,1.6,2.15,.865+i*.003); }
    B.box('k',0x8c8a84,bx+.2,.87,1.75,.3,.14,.18).box('m',0x222326,bx-.3,.87,1.8,.34,.05,.05);
    face(B,'w',0x33241a,x0+.5,x1-.5,2.45,2.85,D-.016); face(B,'m',0x54432f,x0+.4,x0+W*.55,1.0,2.4,D-.02); for(i=0;i<(lo?3:9);i++){ x=x0+.6+i*(W*.55-.6)/(lo?3:9); face(B,'k',STEEL,x,x+.05,1.45,1.45+R.r(.3,.7),D-.05); face(B,'m',WOOD2,x-.03,x+.08,1.3,1.45,D-.045); }
    shelves(B,x0+W*.6,x1-.2,D,R,lo,[0x7a4a26,0x9a6a3a,0x4a2c1c,0x2f4038,0xb0a488]);
    B.put('br_chair',bx,.015,2.5,0,1,0); if(!lo) B.put('br_mani',bx<(x0+x1)/2?x1-.6:x0+.6,.015,1,0,1,2); pendants(B,x0+.3,x1-.3,1.7,lo?1:Math.max(2,Math.round(W/4))); }
  else { /* office */ room(B,o,R,x0,x1,D,R.pick([0x4a4640,0x172232,0x36362e]),0x54565a);
    var nd=Math.max(1,Math.floor(W/(lo?7:2.8))); for(i=0;i<nd;i++){ x=x0+W*(i+.5)/nd; B.box('m',0xbcae94,x,.7,2.2,1.3,.05,.65,{bot:1}).box('m',STEEL,x-.55,0,2.2,.06,.7,.55,{no:'t'}).box('m',STEEL,x+.55,0,2.2,.06,.7,.55,{no:'t'}); B.box('k',0x22252a,x,.82,2.3,.66,.42,.05); face(B,'e',R.pick([0x35607a,0x4a7a68,0x6a6a7a]),x-.29,x+.29,.85,1.21,2.268); face(B,'k',STEEL,x-.04,x+.04,.75,.82,2.29); B.put('br_chair',x+R.r(-.2,.2),.015,1.55,PI+R.r(-.4,.4),1,1); }
    face(B,'w',0x2a3038,x0+.5,x1-.5,2.45,2.85,D-.016); face(B,'m',0xd0cec6,x0+.5,x0+Math.min(2.4,W*.4),1.2,2.4,D-.02); shelves(B,x1-Math.min(2.6,W*.4),x1-.3,D,R,lo,[0x2e3a4e,0x8a4230,0xb0a488,0x3f4f3a,0xc9c3b4]);
    if(!lo){ B.put('br_plant',x0+.35,.015,.8,0,1.7,R.i(0,2)); B.put('br_plant',x1-.35,.015,D-.4,0,1.5,0); } pendants(B,x0+.3,x1-.3,1.8,lo?1:Math.max(2,Math.round(W/3.5))); }
}

function awning(B,x0,x1,c,stripe){ var n=Math.max(2,Math.round((x1-x0)/(LIM<2000?.9:.4))), s=(x1-x0)/n, i, a, b, cc, y0=2.385, y1=2.63, z0=-.85, z1=-.02;
  for(i=0;i<n;i++){ a=x0+s*i; b=a+s; cc=stripe&&(i&1)?CREAM:c; B.quad('m',cc,[b,y0,z0],[a,y0,z0],[a,y1,z1],[b,y1,z1]); B.quad('m',dim(cc,.55),[b,y1,z1],[a,y1,z1],[a,y0,z0],[b,y0,z0]); face(B,'m',cc,a,b,y0-(i&1?.075:.09),y0,z0); }
  B.tri('m',dim(c,.7),[x0,y0,z0],[x0,y0,z1],[x0,y1,z1]); B.tri('m',dim(c,.7),[x0,y1,z1],[x0,y0,z1],[x0,y0,z0]); B.tri('m',dim(c,.7),[x1,y0,z0],[x1,y1,z1],[x1,y0,z1]); B.tri('m',dim(c,.7),[x1,y1,z1],[x1,y0,z0],[x1,y0,z1]); }

/* 가게 1층: 개구부를 정하고 벽·방·창틀·문·차양 */
function shopfront(B,o,S,R,lo,col){ var w=o.w, st=S.st, gc=st==='conc'?CONC:col, fc=st==='white'?STEEL:R.pick([STEEL,STEEL,STEEL,WOOD,0x0c1c16,0x1e0c12,0x0e1624]);
  var use=o.use, kind=use==='shop'?R.w([['clothes',5],['shoes',2.5],['flower',2.5]]):use;
  var P=plan(o), a=P.a, b=P.b, pier=P.pier, n=P.n, s=P.s, door=P.door, arch=st==='arch';
  var fold=n>1&&(kind==='cafe'||kind==='flower')&&R()<.8?(door+1)%n:-1, holes=[], i;
  for(i=0;i<n;i++) holes.push({x:a+i*(s+pier),y:.02,w:s,h:OPEN-.02,arch:arch&&!lo?Math.min(.5,s*.22):0});
  B.stage('01_mass'); wallH(B,gc,-w/2,0,w,F1,holes,dim(gc,.7));
  B.stage('04_shopfront'); interior(B,o,R,lo,-w/2+.2,w/2-.2,kind);
  holes.forEach(function(h,i){ var x0=h.x, x1=h.x+h.w, top=h.arch?OPEN-h.arch:OPEN, f=.07, z=.14, j;
    face(B,'m',fc,x0,x0+f,.02,top,z); face(B,'m',fc,x1-f,x1,.02,top,z); face(B,'m',fc,x0+f,x1-f,top-f,top,z);
    if(!h.arch){ face(B,'m',fc,x0+f,x1-f,2.13,2.19,z); face(B,i&1?'w':'g',0x2c3c46,x0+f,x1-f,2.19,top-f,z+.03); var nt=lo?1:Math.round(h.w/.6); for(j=1;j<nt;j++) face(B,'m',fc,x0+h.w*j/nt-.015,x0+h.w*j/nt+.015,2.19,top-f,z); }
    if(i===door){ var dw=Math.min(1.1,h.w-.14), dx=(x0+x1)/2;
      if(h.w>1.5){ face(B,'m',fc,dx-dw/2-.05,dx-dw/2,.02,top-f,z); face(B,'m',fc,dx+dw/2,dx+dw/2+.05,.02,top-f,z); [[x0+f,dx-dw/2-.05],[dx+dw/2+.05,x1-f]].forEach(function(p){ if(p[1]-p[0]<.15) return; face(B,'m',fc,p[0],p[1],.02,.45,z); face(B,'m',fc,p[0],p[1],1.3,1.34,z); }); }
      doorLeaf(B,dx-dw/2,.2,1,kind==='cafe'||kind==='craft'?WOOD2:fc);
      B.box('m',STONE,dx,0,-.16,dw+.3,.07,.32,{no:'b'}); face(B,'e',0xffd590,dx-.06,dx+.06,2.06,2.12,z-.02); }
    else if(i===fold){ var m=lo?2:4, pw=.34; for(j=0;j<m;j++){ var px=x0+f+.09+j*.11; B.box('m',fc,px,.04,.14+pw/2,.035,2.09,pw,{ry:(j&1?.3:-.3)}); } face(B,'m',fc,x0+f,x1-f,.02,.05,z); }
    else { var bh=kind==='flower'||kind==='clothes'?.25:.5; B.box('m',fc===STEEL?dim(gc,.8):fc,(x0+x1)/2,.02,.16,h.w-.02,bh,.1,{no:'bd'}); var nm=Math.max(2,Math.round(h.w/1.15)); for(j=1;j<nm;j++) face(B,'m',fc,x0+h.w*j/nm-.025,x0+h.w*j/nm+.025,bh,2.13,z); face(B,'m',fc,x0+f,x1-f,bh,bh+.06,z-.005); if(R()<.14) face(B,'g',0x1c2a34,x0+f,x0+h.w/nm-.025,bh+.06,2.13,z+.03); }
    if(h.arch&&!lo){ var rx=h.w/2, cx=(x0+x1)/2, ay=OPEN-h.arch, pr=null, dk=dim(col,.72); for(j=0;j<=8;j++){ var t=PI*j/8, p=[cx-Math.cos(t)*rx, ay+Math.sin(t)*h.arch], q=[cx-Math.cos(t)*(rx+.14), Math.min(SIGN0-.005,ay+Math.sin(t)*(h.arch+.14))]; if(pr) B.quad('m',j&1?dk:SS.mix(col,dk,.4),[q[0],q[1],-.03],[p[0],p[1],-.03],[pr[0][0],pr[0][1],-.03],[pr[1][0],pr[1][1],-.03]); pr=[p,q]; } }
  });
  /* 기둥 밑돌 */
  B.stage('02_brickwork'); var xs=[-w/2,a]; for(i=0;i<n-1;i++){ var p=a+i*(s+pier)+s; xs.push(p,p+pier); } xs.push(b,w/2);
  for(i=0;i+1<xs.length;i+=2){ var u=xs[i], v=xs[i+1]; if(v-u<.1) continue; B.box('m',st==='conc'?0x55534f:dim(col,.6),(u+v)/2,0,-.02,v-u,.32,.05,{no:'b'});
    if(st==='pilaster'||st==='arch') { ledge(B,dim(col,.75),u+.01,v-.01,OPEN-(st==='arch'?.55:.2),.12,.06); }
    else if(!lo&&st!=='conc'&&v-u>.25) face(B,'e',0xffc870,(u+v)/2-.05,(u+v)/2+.05,1.85,2.05,-.04);   /* 벽등 */ }
  /* 차양 */
  B.stage('06_steel'); var aw=st!=='arch'&&R()<(kind==='cafe'||kind==='flower'?.75:kind==='office'?.1:.4), ac=R.pick([0x4e1612,0x10261e,0x111a2e,0x7a4c12,0x161618,0x3c1418]), stripe=R()<.6;
  if(aw){ if(R()<.5) awning(B,a,b,ac,stripe); else holes.forEach(function(h){ awning(B,h.x-.08,h.x+h.w+.08,ac,stripe); }); }
  else if(!arch){ B.box('k',STEEL,(a+b)/2,OPEN-.04,-.06,b-a+.2,.06,.16,{no:'b',bot:1}); if(st==='glass'||st==='conc') B.box('k',STEEL,(a+b)/2,OPEN-.12,-.33,b-a,.05,.56,{bot:1}); }
  /* 문 앞 작은 것(0.35m 안) */
  B.stage('04_shopfront'); var doorH=holes[door];
  for(i=0;i<(lo?1:left(B)<900?1:3);i++){ var h2=holes[i%n]; if(h2===doorH) continue; var px=h2.x+(i<n?.25:h2.w-.25); if(Math.abs(px-P.u)<CLEAR) px=h2.x+h2.w-.25; if(Math.abs(px-P.u)<CLEAR) continue; B.put(kind==='flower'?'br_flower':'br_plant',px,0,-.17,i,kind==='flower'?1:.9+((i*7)%3)*.2,i+(o.w*3|0)); }
  if(!lo&&(kind==='cafe'||kind==='craft'||kind==='flower')){ var sx=P.u+(door<n/2?1:-1)*(CLEAR+.05); if(Math.abs(sx)<w/2-.3){ B.box('m',WOOD,sx,0,-.2,.5,.78,.08); face(B,'m',0x1d2620,sx-.2,sx+.2,.12,.68,-.25); face(B,'m',0xc9c3b4,sx-.14,sx+.12,.5,.54,-.255); face(B,'m',0xc9c3b4,sx-.14,sx+.06,.36,.39,-.255); } }
}
/* 집(빌라) 1층: 현관 + 창살 창 + 차고 셔터 */
function homefront(B,o,S,R,lo,col){ var w=o.w, st=S.st, gc=st==='conc'?CONC:col, a=-w/2+.36, b=w/2-.36, dw=1.5, dx=plan(o).u, holes=[{x:dx-dw/2,y:.02,w:dw,h:OPEN-.02}], wins=[], gar=null, i, j;
  var x=dx+dw/2+.55; if(b-x>3.6&&R()<.6){ gar={x0:b-2.9,x1:b}; } var end=gar?gar.x0-.4:b; if(end-x>1) bays(x,end,1.3,.6).forEach(function(q){ wins.push({x:q.x,y:.9,w:Math.min(1.3,q.s-.3),h:1.3,t:'slide'}); });
  wins.forEach(function(q){ holes.push(hole(q)); }); if(gar) holes.push({x:gar.x0,y:.02,w:gar.x1-gar.x0,h:OPEN-.02});
  B.stage('01_mass'); wallH(B,gc,-w/2,0,w,F1,holes,dim(gc,.7));
  B.stage('04_shopfront'); room(B,o,R,dx-dw/2-.3,dx+dw/2+.3,2.2,0x6e6654,0x46423c);
  var lx=dx; for(i=0;i<3;i++) for(j=0;j<(lo?2:4);j++) face(B,'k',0x8c8e90,lx-.55+j*.28,lx-.31+j*.28,1.0+i*.24,1.2+i*.24,2.17);
  face(B,'w',0x9a8a68,dx-.3,dx+.3,2.2,2.55,2.18); for(i=0;i<4;i++) B.box('m',STONE,dx+.55,i*.16,1.3+i*.22,.6,.16,.22,{no:'b'});
  var f=.07; [-dw/2,dw/2-f,-f/2].forEach(function(p){ face(B,'m',STEEL,dx+p,dx+p+f,.02,OPEN,.14); }); face(B,'m',STEEL,dx-dw/2,dx+dw/2,2.14,2.21,.14); face(B,'m',STEEL,dx-dw/2+f,dx-f/2,.02,.4,.14); face(B,'m',STEEL,dx+f/2,dx+dw/2-f,.02,.4,.14); face(B,'g',0x2a3a44,dx-dw/2+f,dx-f/2,.4,2.14,.16);
  face(B,'k',0xb0a488,dx-.14,dx-.09,1.0,1.3,.12); B.box('m',STONE,dx,0,-.16,dw+.2,.07,.32,{no:'b'});
  B.stage('06_steel'); B.box('m',st==='white'?0x3a3a38:CONC,dx,OPEN-.07,-.28,dw+.6,.09,.56,{no:'b',bot:1}); ceilq(B,'e',0xffd590,dx-.1,dx+.1,-.32,-.18,OPEN-.075);
  B.stage('03_glazing'); wins.forEach(function(q){ glaze(B,q,R,true,STEEL); });
  B.stage('06_steel'); wins.forEach(function(q){ var k, m=lo?2:5; for(k=0;k<=m;k++) face(B,'k',0x2a2c30,q.x-q.w/2+q.w*k/m-.012,q.x-q.w/2+q.w*k/m+.012,q.y,q.y+q.h,-.03); face(B,'k',0x2a2c30,q.x-q.w/2,q.x+q.w/2,q.y+q.h-.1,q.y+q.h-.06,-.034); face(B,'k',0x2a2c30,q.x-q.w/2,q.x+q.w/2,q.y+.08,q.y+.12,-.034); });
  B.stage('02_brickwork'); wins.forEach(function(q){ ledge(B,STONE,q.x-q.w/2-.08,q.x+q.w/2+.08,q.y-.1,.1,.08); ledge(B,STONE,q.x-q.w/2-.05,q.x+q.w/2+.05,q.y+q.h,.1,.04); });
  face(B,'m',dim(gc,.62),-w/2,dx-dw/2,0,.35,-.022); face(B,'m',dim(gc,.62),dx+dw/2,gar?gar.x0:w/2,0,.35,-.022);
  if(gar){ B.stage('04_shopfront'); var sc=R.pick([0x7a7e80,0x4a5a68,0x6a6258,0x8a8a84]), m2=lo?6:13; for(i=0;i<m2;i++) face(B,'k',i&1?dim(sc,.78):sc,gar.x0,gar.x1,.02+i*(OPEN-.04)/m2,.02+(i+1)*(OPEN-.04)/m2,.12); }
  B.stage('04_shopfront'); if(dx-CLEAR>-w/2+.2) B.put('br_plant',dx-CLEAR,0,-.17,1,1.3,(o.w|0)); if(!lo) wins.forEach(function(q,k){ if(k===1&&Math.abs(q.x-dx)>=CLEAR) B.put('br_plant',q.x,0,-.17,k,1,k+1); });
}

/* ───────── 벽돌 장식·얼룩 ───────── */
function crown(B,o,S,R,lo,col,x0,x1,h){ var st=S.st, dk=dim(col,.72), lt=SS.mix(col,0xb0956f,.25), x;
  if(st==='conc'){ ledge(B,CONC,x0,x1,h-.14,.14,.07); return; }
  if(st==='villa'){ ledge(B,STONE,x0,x1,h-.12,.12,.1); return; }
  if(st==='white'){ ledge(B,0x3a3a38,x0,x1,h-.1,.1,.09); ledge(B,col,x0,x1,h-.34,.08,.05); return; }
  if(st==='glass'){ ledge(B,STEEL,x0,x1,h-.16,.16,.09); return; }
  ledge(B,dk,x0,x1,h-.1,.1,.2,lt); ledge(B,col,x0,x1,h-.2,.1,.12); if(!lo) ledge(B,dk,x0,x1,h-.3,.1,.06);
  if(!lo&&(st==='pilaster'||st==='arch'||R()<.5)) for(x=x0+.12;x<x1-.1;x+=.65){ face(B,'m',dk,x,x+.15,h-.42,h-.3,-.08); ceilq(B,'m',dk,x,x+.15,-.08,0,h-.42); }
  else { var n=Math.floor((x1-x0)/(lo?1.2:.3)), i, s=(x1-x0)/n; for(i=0;i<n;i+=2) face(B,'m',lt,x0+i*s+.02,x0+(i+1)*s-.02,h-.56,h-.36,-.024); face(B,'m',dk,x0,x1,h-.57,h-.35,-.021); } }
function freeSpot(W,x0,x1,y0,y1){ for(var i=0;i<W.length;i++){ var q=W[i]; if(q.deck) continue; if(x1>q.x-q.w/2-.12&&x0<q.x+q.w/2+.12&&y1>q.y-.15&&y0<q.y+q.h+.28) return false; } return true; }
function weather(B,o,S,R,lo,col,W){ var w=o.w, h=o.h, st=S.st, i, n=Math.max(0,Math.min(lo?5:(st==='white'?20:34),(left(B)-120)>>2)), t=0;
  B.stage('02_brickwork'); var wc=st==='white'?0x7a4436:col;
  for(i=0;i<n*3&&t<n;i++){ var x=R.r(-w/2+.05,w/2-.6), y=Math.floor(R.r(F1+.2,h-.65)/.09)*.09, ww=R.pick([.16,.32,.32,.48]); if(!freeSpot(W,x,x+ww,y,y+.09)) continue; t++; face(B,'m',st==='white'?SS.tint(R()<.6?wc:0x8a867c,.12,R):SS.tint(SS.mix(col,R.pick([0x000000,0xc09070,0x402018,0x705048]),R.r(.14,.34)),.06,R),x,x+ww,y,y+.085,-.021); }
  if(st==='white'){ /* 흰 도장 벽돌: 줄눈 그림자 */ for(var yy=F1+.3;yy<h-.5&&left(B)>100;yy+=lo?1.2:.3){ var a=R.r(-w/2+.1,w/2-3), bb=a+R.r(.8,2.6); if(freeSpot(W,a,bb,yy,yy+.02)) face(B,'m',0x6e6a62,a,bb,yy,yy+.018,-.024); } }
  B.stage('08_ivy_weather'); var sd=dim(st==='conc'?col:S.col,.62), c=0;
  W.forEach(function(q){ if(q.deck||q.nosill||q.t==='french'||c>=(lo?2:7)||R()<.55||left(B)<20) return; c++; var sx=q.x+(R()<.5?-1:1)*(q.w/2-R.r(0,.2)), L=R.r(.25,.6), bot=Math.max(F1+.16,q.y-.11-L); B.tri('m',sd,[sx+.09,q.y-.11,-.023],[sx-.02,bot,-.023],[sx-.09,q.y-.11,-.023]); });
  if(!lo&&left(B)>40) for(i=0;i<3;i++){ var rx=R.r(-w/2+.3,w/2-1); B.tri('m',dim(sd,.95),[rx+R.r(.1,.2),h-.6,-.0235],[rx,h-.6-R.r(.4,1.1),-.0235],[rx-R.r(.1,.2),h-.6,-.0235]); }
}
var IVY=[0x8a2e1c,0xa85a1c,0xb88a22,0x5c5a1e,0x3e4c1c,0x7a1f18];
function ivy(B,R,cx,y0,y1,wx,n,W,z,maxX){ n=Math.min(n,Math.max(0,left(B)-30)); var i,t=0; var main=R.pick(IVY); for(i=0;i<n*2&&t<n;i++){ var f=R(), y=y0+(y1-y0)*f*f*(1.05-.1*R()), x=cx+R.r(-1,1)*wx*(1-f*.6), s=R.r(.07,.15); if(x+s>maxX) continue; if(W&&!freeSpot(W,x-s*.3,x+s*.3,y,y+s*.3)) continue; if(y>SIGN0-.15&&y<F1) continue; t++; var c=R()<.6?main:R.pick(IVY), r=R.r(0,6), zz=z-R.r(0,.02); B.tri('m',c,[x+Math.cos(r)*s,y+Math.sin(r)*s,zz],[x+Math.cos(r+4.2)*s,y+Math.sin(r+4.2)*s,zz],[x+Math.cos(r+2.1)*s,y+Math.sin(r+2.1)*s,zz]); } }

/* ───────── 난간·발코니 ───────── */
function rail(B,x0,x1,y,z,hh,step,c){ B.box('k',c,(x0+x1)/2,y+hh-.04,z,x1-x0,.05,.05,{no:''}); var n=Math.max(1,Math.round((x1-x0)/step)), i; for(i=0;i<=n;i++){ var x=x0+(x1-x0)*i/n; face(B,'k',c,x-.015,x+.015,y,y+hh-.04,z); } }
function balcony(B,x0,x1,y,d,c,slab,lo){ B.box('m',slab,(x0+x1)/2,y-.1,-d/2,x1-x0,.1,d,{no:'b',bot:1}); rail(B,x0+.02,x1-.02,y,-d+.04,.92,lo?(LIM<2000?1.1:.45):.2,c); if(LIM>2000) [x0+.02,x1-.02].forEach(function(x){ B.box('k',c,x,y+.88,-d/2,.045,.045,d-.04); sideR(B,'k',c,x,-d/2-.02,-d/2+.02,y,y+.9); sideL(B,'k',c,x,-d/2-.02,-d/2+.02,y,y+.9); }); }

/* ───────── 옆면·뒷면 ───────── */
function sideWall(B,o,S,R,lo,col,s){ var d=o.d, h=o.h, st=S.st, p=SS.w(o,s*o.w/2,d/2), gy=K.Y+K.CURB, k, i;
  B.at(p[0],gy,p[1],o.yaw-s*H);   /* 옆면을 앞면처럼: s=+1 이면 x=−d/2 가 길 쪽 */
  var sc=col, W=[], L=bays(-d/2+1,d/2-1,1.15,lo?4.5:2.3);
  for(k=0;k<o.fl;k++){ var y=k?F1+F2*(k-1):0; L.forEach(function(q,j){ if(R()<(k?.18:.55)) return; var arch=st==='arch'&&k===o.fl-1; W.push({x:q.x,y:y+(k?.75:1.0),w:1.15,h:k?1.45:1.3,t:(j+k)%3?'grid':'std',arch:arch?.4:0}); }); }
  var wf=st==='white'||st==='conc'?STEEL:R()<.5?STEEL:0x6a6458;
  if(lo){ B.stage('01_mass'); face(B,'m',sc,-d/2,d/2,0,h,0); B.stage('03_glazing'); W.forEach(function(q){ pane(B,R,q.x-q.w/2,q.x+q.w/2,q.y,q.y+q.h,-.022,1,false); face(B,'m',wf,q.x-.025,q.x+.025,q.y,q.y+q.h,-.034); face(B,'m',dim(col,.68),q.x-q.w/2-.07,q.x+q.w/2+.07,q.y+q.h,q.y+q.h+.14,-.03); }); }
  else { B.stage('01_mass'); wallH(B,sc,-d/2,0,d,h,W.map(hole),dim(sc,.7));
    B.stage('03_glazing'); W.forEach(function(q){ glaze(B,q,R,true,wf); });
    B.stage('02_brickwork'); W.forEach(function(q){ trim(B,q,col,st,R,true); }); }
  B.stage('02_brickwork'); face(B,'m',dim(col,.6),-d/2,d/2,0,.3,-.02); ledge(B,dim(col,.75),-d/2,d/2,h-.14,.14,.08); if(o.fl>2) face(B,'m',dim(col,.75),-d/2,d/2,F1-.06,F1+.12,-.022);
  /* 철제 비상계단(머리 위에서 시작) + 접이 사다리 */
  if(!lo&&o.fl>=3&&d>9&&left(B)>750&&R()<.6){ B.stage('06_steel'); var fx=s*R.r(.5,d/2-3), top=Math.min(o.fl-1,3), sc2=R.pick([STEEL,0x2a1014,0x121c18]);
    for(k=1;k<=top;k++){ var ly=F1+F2*(k-1)+.02; balcony(B,fx-1.5,fx+1.5,ly,.75,sc2,0x35373b,true);
      if(k<top){ var dir=(k&1)?1:-1, xa=fx-dir*1.2, xb=fx+dir*1.2; var p=Math.min(xa,xb), q2=Math.max(xa,xb), yp=ly+(dir>0?0:F2), yq=ly+(dir>0?F2:0); [[-.69,-.07,.07],[-.2,-.07,.07],[-.7,.86,.92]].forEach(function(z){ B.quad('k',sc2,[q2,yq+z[1],z[0]],[p,yp+z[1],z[0]],[p,yp+z[2],z[0]],[q2,yq+z[2],z[0]]); }); var m=8; for(i=1;i<m;i++) floorq(B,'k',0x45474b,xa+(xb-xa)*i/m-.11,xa+(xb-xa)*i/m+.11,-.68,-.2,ly+F2*i/m); } }
    [-.22,.22].forEach(function(q){ face(B,'k',sc2,fx+1.0+q-.018,fx+1.0+q+.018,1.5,F1,-.12); }); for(i=0;i<7;i++) face(B,'k',sc2,fx+.78,fx+1.22,1.6+i*.27,1.63+i*.27,-.12);
  }
  /* 우수관·가스관·실외기: 길 쪽 끝 */
  B.stage('07_services'); var fx2=-s*(d/2-.3); face(B,'k',0x2c2e30,fx2-.055,fx2+.055,.15,h-.1,-.09);
  var gx=fx2+s*.3; face(B,'m',0xb8901c,gx-.028,gx+.028,.3,F1+.28,-.05); face(B,'m',0xb8901c,Math.min(gx,gx+s*Math.min(d*.55,7)),Math.max(gx,gx+s*Math.min(d*.55,7)),F1+.25,F1+.31,-.052); B.box('m',0xa8a498,gx+s*.45,1.0,-.08,.34,.4,.14,{no:'b'});
  for(i=0;i<(lo?0:2);i++){ var ax=R.r(-d/2+1,d/2-1), ay=2.3+F2*R.i(0,Math.max(0,o.fl-2))+.3; if(!freeSpot(W,ax-.36,ax+.36,ay,ay+.5)) continue; B.put('br_ac',ax,ay,-.17); face(B,'m',dim(col,.65),ax-.05,ax+.05,ay-.8,ay-.12,-.021); }
  B.stage('08_ivy_weather'); if(R()<.55) ivy(B,R,R.r(-d/4,d/4),.1,R.r(3,Math.min(h-.5,8)),R.r(1,2.4),lo?20:90,W,-.04,d/2-.1);
  B.lot(o); }

function backWall(B,o,S,R,lo,col){ var w=o.w, d=o.d, h=o.h, k;
  B.stage('01_mass'); backq(B,'m',dim(col,.9),-w/2,w/2,0,h,d);
  B.stage('03_glazing'); var n=Math.max(1,Math.floor(w/(lo?6:3.2))); for(k=0;k<o.fl;k++){ var y=(k?F1+F2*(k-1):0)+.9, i; for(i=0;i<n;i++){ var x=-w/2+w*(i+.5)/n; if(R()<.25) continue; backq(B,R()<.2?'w':'m',0x1a252e,x-.55,x+.55,y,y+1.2,d+.022); if(!lo) backq(B,'m',STEEL,x-.02,x+.02,y,y+1.2,d+.034); } }
  B.stage('07_services'); backq(B,'k',0x2c2e30,w/2-.3,w/2-.2,0,h,d+.05); }

/* ───────── 옥상 ───────── */
function parapet(B,w,d,h,c,cap,ph,front){ var t=.18; if(front){ B.box('m',c,0,h,t/2,w,ph,t,{top:cap}); } B.box('m',c,0,h,d-t/2,w,ph,t,{top:cap}); B.box('m',c,-w/2+t/2,h,d/2,t,ph,d-t*2,{top:cap,no:'fb'}); B.box('m',c,w/2-t/2,h,d/2,t,ph,d-t*2,{top:cap,no:'fb'}); }
function penthouse(B,o,S,R,x,z,pw,pd,h,col){ var pc=R.pick([col,col,CONC,0x9a968c]); B.box('m',pc,x,h,z,pw,2.3,pd,{top:ZINC}); B.box('m',ZINC,x,h+2.3,z,pw+.24,.1,pd+.24,{bot:1}); face(B,'m',0x3a4a52,x-pw/2+.3,x-pw/2+1.15,h+.02,h+2.0,z-pd/2-.022); face(B,R()<.5?'w':'g',0x2c3c46,x+pw/2-1.3,x+pw/2-.35,h+1.0,h+1.85,z-pd/2-.022); face(B,'m',STEEL,x+pw/2-.85,x+pw/2-.8,h+1.0,h+1.85,z-pd/2-.034); }
function tank(B,R,x,y,z){ var c=R.pick([0xb08a1c,0xb08a1c,0x2a5a80]); [[-.45,-.45],[.45,-.45],[-.45,.45],[.45,.45]].forEach(function(p){ B.box('k',STEEL,x+p[0],y,z+p[1],.07,.4,.07,{no:'t'}); }); B.cyl('m',c,x,y+.4,z,.7,1.1,.7,8,{open:1}).cyl('m',SS.mix(c,0xffffff,.1),x,y+1.5,z,.7,.25,.25,8).cyl('m',dim(c,.7),x,y+1.75,z,.25,.1,.25,5); }

function roof(B,o,S,R,lo,col){ var w=o.w, d=o.d, h=o.h, st=S.st, i, cap=st==='conc'?0x8a8880:st==='white'?0x3a3a38:st==='villa'?STONE:dim(col,.7);
  var wc=st==='conc'?col:col;
  B.stage('05_roof');
  if(o.roof==='pitch'){
    var tile=R.pick([0x4a3a38,0x35383e,0x6a2e24,ZINC,0x2f4a44]), seam=dim(tile,.72), rise=R.r(1.4,2.2), along=R()<.45&&w<14;
    if(!along){ /* 용마루가 길과 나란히 */ var m=d/2, e=-.28;
      B.quad('m',tile,[w/2+.06,h,e],[-w/2-.06,h,e],[-w/2-.06,h+rise,m],[w/2+.06,h+rise,m]); B.quad('m',dim(tile,.9),[-w/2-.06,h,d+.15],[w/2+.06,h,d+.15],[w/2+.06,h+rise,m],[-w/2-.06,h+rise,m]);
      B.tri('m',wc,[w/2,h,d],[w/2,h,0],[w/2,h+rise,m]); B.tri('m',wc,[-w/2,h,0],[-w/2,h,d],[-w/2,h+rise,m]); ceilq(B,'m',dim(tile,.6),-w/2,w/2,e,0,h);
      for(var x=-w/2+.4;x<w/2-.2;x+=lo?3:.8) B.quad('m',seam,[x+.04,h+.015,e],[x-.04,h+.015,e],[x-.04,h+rise+.015,m],[x+.04,h+rise+.015,m]);
      B.box('k',seam,0,h+rise-.05,m,w+.2,.12,.22); B.box('m',STONE,0,h-.08,e-.03,w+.14,.1,.1,{bot:1});
      var dx=R.r(-w/4,w/4), dz=m*.42, dy=h+rise*.42; B.box('m',wc,dx,dy-.3,dz,1.5,1.25,1.1,{no:'t'}); face(B,R()<.5?'w':'g',0x26343e,dx-.5,dx+.5,dy+.15,dy+.82,dz-.572); face(B,'m',STEEL,dx-.02,dx+.02,dy+.15,dy+.82,dz-.584); B.quad('m',tile,[dx+.9,dy+.95,dz-.72],[dx-.9,dy+.95,dz-.72],[dx-.9,dy+1.25,dz+.6],[dx+.9,dy+1.25,dz+.6]); B.tri('m',tile,[dx-.75,dy+.95,dz-.55],[dx-.75,dy+.95,dz+.55],[dx-.75,dy+1.25,dz+.55]); B.tri('m',tile,[dx+.75,dy+.95,dz-.55],[dx+.75,dy+1.25,dz+.55],[dx+.75,dy+.95,dz+.55]);
      B.box('m',dim(wc,.8),R.r(-w/3,w/3),h+rise*.5,m*1.3,.5,1.3,.5,{top:STEEL}); }
    else { /* 박공이 길을 본다 */ var r2=Math.min(rise+.5,w*.24);
      B.quad('m',tile,[-w/2-.06,h,-.25],[-w/2-.06,h,d],[0,h+r2,d],[0,h+r2,-.25]); B.quad('m',dim(tile,.9),[w/2+.06,h,d],[w/2+.06,h,-.25],[0,h+r2,-.25],[0,h+r2,d]);
      B.tri('m',wc,[w/2,h,0],[-w/2,h,0],[0,h+r2,0]); B.tri('m',wc,[-w/2,h,d],[w/2,h,d],[0,h+r2,d]);
      for(var z=.8;z<d-.4;z+=lo?4:1.3){ B.quad('m',seam,[-w/2,h+.02,z-.04],[-w/2,h+.02,z+.04],[0,h+r2+.02,z+.04],[0,h+r2+.02,z-.04]); B.quad('m',seam,[w/2,h+.02,z+.04],[w/2,h+.02,z-.04],[0,h+r2+.02,z-.04],[0,h+r2+.02,z+.04]); }
      B.tube('m',cap,[[-w/2-.08,h-.02,-.2],[0,h+r2+.03,-.2],[w/2+.08,h-.02,-.2]],.085,4);
      var oy=h+r2*.38; B.cyl('m',cap,0,oy-.02,-.01,.01,.01,.01,3); B.stage('03_glazing'); var rr=Math.min(.5,r2*.26); for(i=0;i<8;i++){ var a=i/8*PI*2, b=(i+1)/8*PI*2; B.tri('w',0x34424a,[0,oy,-.022],[Math.cos(b)*rr,oy+Math.sin(b)*rr,-.022],[Math.cos(a)*rr,oy+Math.sin(a)*rr,-.022]); B.quad('m',cap,[Math.cos(a)*rr,oy+Math.sin(a)*rr,-.03],[Math.cos(b)*rr,oy+Math.sin(b)*rr,-.03],[Math.cos(b)*(rr+.14),oy+Math.sin(b)*(rr+.14),-.03],[Math.cos(a)*(rr+.14),oy+Math.sin(a)*(rr+.14),-.03]); } face(B,'m',STEEL,-.02,.02,oy-rr,oy+rr,-.036); face(B,'m',STEEL,-rr,rr,oy-.02,oy+.02,-.036); B.stage('05_roof'); }
    return; }
  var terr=o.roof==='terrace', ph=terr?.35:.6;
  if(terr){ floorq(B,'m',0x3a281c,-w/2,w/2,0,d,h+.01); for(var zz=.6;zz<d-.3;zz+=lo?3:.9) floorq(B,'m',0x281c16,-w/2+.2,w/2-.2,zz,zz+.03,h+.025); }
  else { floorq(B,'m',ROOFG,-w/2,w/2,0,d,h+.01); for(i=0;i<(lo?2:6);i++){ var px=R.r(-w/2+.3,w/2-3), pz=R.r(.4,d-3); floorq(B,'m',R()<.5?0x254634:0x172e22,px,px+R.r(.8,2.6),pz,pz+R.r(.6,2.4),h+.024+i*.002); } }
  parapet(B,w,d,h,wc,cap,ph,true);
  var pw=Math.min(3.4,w*.4), pd=Math.min(3.6,d*.3), sx=R()<.5?-1:1, phx=sx*(w/2-pw/2-.35), phz=d-pd/2-.5;
  penthouse(B,o,S,R,phx,phz,pw,pd,h,col);
  if(terr){
    B.stage('06_steel'); rail(B,-w/2+.1,w/2-.1,h+ph,.09,.62,lo?2.4:1,STEEL); if(!lo){ B.box('k',STEEL,0,h+ph+.28,.09,w-.2,.025,.025); }
    B.stage('05_roof'); var n=Math.max(1,Math.min(lo||left(B)<900?1:2,Math.floor(w/4)));
    for(i=0;i<n;i++){ var x2=-w/2+w*(i+.5)/n+R.r(-.3,.3), z2=R.r(1.6,3.2); B.put('br_parasol',x2,h,z2,R.r(0,1),1,(o.w+i|0)%4); B.put('br_table',x2+.45,h,z2,0,1,1); B.put('br_chair',x2-.15,h,z2,-H,1,i%4); if(!lo) B.put('br_chair',x2+1.05,h,z2,H,1,i%4); }
    var np=lo||left(B)<700?3:6; for(i=0;i<np;i++){ var x3=-w/2+.5+(w-1)*i/(np-1); B.box('m',i&1?0x2a2c2f:WOOD,x3,h,.42,.55,.34,.35,{top:0x2e2016}); if(!lo||i===1) B.put('br_plant',x3,h+.2,.42,i,1.1,i); }
    for(i=0;i<(lo?0:2);i++) B.put('br_plant',R.r(-w/2+1,w/2-1),h,R.r(4.5,Math.max(5,d-pd-1.5)),i,2.4,i);
    if(d>12&&left(B)>100){ var z4=Math.min(d-pd-2,8); B.box('m',WOOD2,0,h,z4,Math.min(3,w*.4),.42,.6); }
    /* 줄 전구 */
    if(left(B)>(lo?250:520)){ B.stage('06_steel'); var x4=-w/2+.25, x5=w/2-.25, zs=[.7,Math.min(4.6,d-pd-1)], m=lo?5:8;
      [x4,x5].forEach(function(x){ (lo?[zs[0]]:zs).forEach(function(z){ face(B,'k',STEEL,x-.03,x+.03,h,h+2.45,z); }); });
      (lo?[zs[0]]:zs).forEach(function(z){ var pts=[]; for(i=0;i<=m;i++){ var t=i/m; pts.push([x4+(x5-x4)*t,h+2.42-Math.sin(PI*t)*.38,z]); } for(i=0;i<m;i++){ var p0=pts[i], p1=pts[i+1]; B.quad('k',STEEL,[p1[0],p1[1]-.012,z],[p0[0],p0[1]-.012,z],[p0[0],p0[1]+.012,z],[p1[0],p1[1]+.012,z]); } for(i=1;i<m;i++){ var q=pts[i]; face(B,'e',0xffd27a,q[0]-.045,q[0]+.045,q[1]-.12,q[1]-.02,z-.01); backq(B,'e',0xffd27a,q[0]-.045,q[0]+.045,q[1]-.12,q[1]-.02,z+.01); } }); }
    if(!lo&&left(B)>450&&R()<.5){ B.stage('05_roof'); tank(B,R,phx,h+2.4,phz); }
  } else {
    tank(B,R,R()<.5?phx:-phx,h,R()<.5?d*.45:d*.6);
    B.stage('07_services'); for(i=0;i<(lo?1:3);i++){ var ax=-sx*R.r(0,w/2-.8), az=R.r(.9,d*.35); B.box('m',CONC,ax,h,az,.8,.1,.4); B.put('br_ac',ax,h+.1,az,R()<.5?0:PI); }
    B.tube('m',0x8a8a82,[[-sx*(w/2-.5),h+.12,1],[-sx*(w/2-.5),h+.12,d-1.5],[phx,h+.12,d-1.5]],.04,3);
    B.stage('05_roof'); if(!lo){ for(i=0;i<3;i++) B.cyl('m',0x8a5a3c,sx*(w/2-.55),h,1+i*.6,.14,.22,.19,7); B.put('br_plant',sx*(w/2-.55),h+.15,1.6,0,1.2,0); B.cyl('k',0x8c8e90,-phx*.5,h,d-1,.14,.7,.14,6).cyl('k',0x6a6c6e,-phx*.5,h+.7,d-1,.24,.14,.06,6); }
  }
}

/* ───────── 자세히 ───────── */
function detail(o,B){ BASE=count(B); LIM=o.lod>0?1400:3300; var S=SPEC[o.id], R=SS.rng('brick'+o.id), lo=o.lod>0, w=o.w, d=o.d, h=o.h, st=S.st, col=S.col, i, k;
  B.lot(o);
  var W=upper(o,S,R), wins=W.filter(function(q){ return !q.deck; });
  var fc=st==='conc'||st==='glass'||st==='white'||st==='grid'?STEEL:R.pick([STEEL,0x200e12,0x0e1e1a,0xb0a890,0x3a4048]);
  B.stage('01_mass'); wallH(B,col,-w/2,F1,w,h-F1,wins.map(hole),dim(col,.68));
  var tight=lo||left(B)-wins.length*55<2200;   /* 창이 많은 집은 1층 소품을 덜어 예산 안에 */
  if(o.use==='home') homefront(B,o,S,R,lo,col); else shopfront(B,o,S,R,tight,col);
  B.stage('03_glazing'); wins.forEach(function(q){ glaze(B,q,R,lo||wins.length>12,fc); });
  B.stage('02_brickwork'); wins.forEach(function(q,j){ q.few=o.lod>0&&wins.length>16&&(j&1); if(q.big){ ledge(B,STEEL,q.x-q.w/2-.08,q.x+q.w/2+.08,q.y-.14,.14,.07); ledge(B,STEEL,q.x-q.w/2-.08,q.x+q.w/2+.08,q.y+q.h,.1,.07); } else if(!q.stair&&!(st==='conc'&&q.w>2)) trim(B,q,col,st,R,lo||wins.length>12); else ledge(B,STONE,q.x-q.w/2-.05,q.x+q.w/2+.05,q.y+q.h,.08,.05); });
  if(st==='conc') wins.forEach(function(q){ ledge(B,CONC,q.x-q.w/2-.1,q.x+q.w/2+.1,q.y-.12,.12,.12); });
  /* 1층과 위층 사이: 세워쌓기 띠 */
  var bc=st==='conc'?CONC:st==='white'?0x3a3a38:st==='villa'?STONE:dim(col,.72); ledge(B,bc,-w/2,w/2,F1-.08,.2,.05);
  if(!lo&&st!=='conc'&&st!=='white'&&st!=='villa') for(var x=-w/2+.06;x<w/2-.1;x+=.4) face(B,'m',SS.mix(col,0xb08060,.18),x,x+.12,F1-.06,F1+.1,-.058);
  if(st==='grid'||st==='arch'||st==='french') for(k=2;k<o.fl;k++){ var y=F1+F2*(k-1); ledge(B,dim(col,.8),-w/2,w/2,y-.04,.1,.035); }
  crown(B,o,S,R,lo,col,-w/2,w/2,h);
  /* 모서리 기둥 */
  if(st==='pilaster'){ var a=-w/2+.42, b=w/2-.68, n=Math.max(2,Math.round((b-a)/2.5)), s=(b-a)/n, xs=[]; for(i=0;i<=n;i++) xs.push(a+s*i); xs[0]=-w/2+.2; xs[n]=w/2-.3; xs.forEach(function(x){ B.box('m',dim(col,.86),x,F1+.12,-.06,.36,h-F1-.44,.12,{no:'bt'}); ledge(B,dim(col,.66),x-.23,x+.23,h-.46,.14,.17); ledge(B,STONE,x-.21,x+.21,F1+.12,.14,.15); });
    for(k=1;k<o.fl;k++) for(i=0;i<n;i++){ var cx=a+s*(i+.5), yy=F1+F2*(k-1); face(B,'m',dim(col,.8),cx-s/2+.4,cx+s/2-.4,yy+.16,yy+.42,-.022); } }
  else if(st!=='conc'&&st!=='glass'){ B.box('m',dim(col,.86),-w/2+.14,F1+.12,-.035,.28,h-F1-.45,.07,{no:'bt'}); B.box('m',dim(col,.86),w/2-.14,F1+F2,-.035,.28,Math.max(.01,h-F1-F2-.3),.07,{no:'bt'}); }
  /* 발코니·창 난간 */
  B.stage('06_steel'); var rc=st==='white'?STEEL:R.pick([STEEL,STEEL,0x200c10,0x0e1612]);
  W.forEach(function(q){ if(q.deck){ balcony(B,q.x0,q.x1,q.y+.12,.68,rc,dim(col,.6),lo||q.x1-q.x0>8); } else if(q.bal){ balcony(B,q.x-q.w/2-.2,Math.min(w/2-.65,q.x+q.w/2+.2),q.y,.65,rc,0x8a8880,lo); } else if(q.rail){ rail(B,q.x-q.w/2,q.x+q.w/2,q.y,-.07,.95,lo?.56:(wins.length>10||left(B)<1200)?.4:.17,rc); } });
  if(st==='glass'||(st==='grid'&&R()<.4)) for(k=2;k<o.fl;k++){ B.box('k',st==='glass'?STEEL:0x221216,0,F1+F2*(k-1)-.02,-.04,w,.14,.08,{no:'b',bot:1}); }
  if(st==='grid'&&!lo) for(i=0;i<Math.floor(w/3);i++){ var xx=-w/2+1+i*3; if(freeSpot(wins,xx-.06,xx+.06,F1+F2-.5,F1+F2-.3)) face(B,'k',STEEL,xx-.07,xx+.07,F1+F2*Math.min(1,o.fl-2)+.15,F1+F2*Math.min(1,o.fl-2)+.29,-.085); }   /* 앵커판 */
  /* 옆·뒤·옥상(꼭 필요한 덩어리) */
  [1,-1].forEach(function(s){ if(S.sides.indexOf(s)<0){ B.stage('01_mass'); (s>0?sideR:sideL)(B,'m',dim(col,.82),s*w/2,0,d,0,h); } });
  backWall(B,o,S,R,lo,col);
  roof(B,o,S,R,lo,col);
  S.sides.forEach(function(s){ sideWall(B,o,S,R,lo,col,s); });
  /* 설비 */
  B.stage('07_services'); face(B,'k',st==='white'?0x26262a:0x2c2e30,-w/2+.04,-w/2+.14,F1+.22,h-.1,-.1);
  if(R()<.7){ var gy=F1+.3, gx0=-w/2+.25, gx1=R.r(0,w/2-.8); face(B,'m',0xb8901c,gx0,gx1,gy-.022,gy+.022,-.075); if(o.fl>2) face(B,'m',0xb8901c,gx0-.022,gx0+.022,gy,F1+F2*(o.fl-1)-.3,-.077); }
  for(i=0;i<(lo?1:2);i++){ if(R()<.35||left(B)<60) continue; var ax=R.r(-w/2+.8,w/2-1.1), ay=F1+F2*R.i(0,o.fl-2)+.32; if(!freeSpot(wins,ax-.36,ax+.36,ay,ay+.45)) continue; if(ay<F1+F2&&ax>w/2-1.05) continue; B.put('br_ac',ax,ay,-.17); B.stage('08_ivy_weather'); face(B,'m',dim(col,.6),ax-.2,ax-.13,Math.max(F1+.16,ay-.75),ay-.12,-.026); B.stage('07_services'); }
  weather(B,o,S,R,lo,col,W.filter(function(q){ return !q.deck; }));
  /* 담쟁이 */
  B.stage('08_ivy_weather'); if(st!=='glass'&&R()<(st==='white'||st==='conc'?.25:.42)){ var lf=R()<.65, ix=lf?-w/2+R.r(.3,1.4):w/2-R.r(1,2); ivy(B,R,ix,lf?F1+.15:F1+F2,Math.min(h+.2,F1+R.r(2.5,9)),R.r(.7,1.9),lo?30:130,wins,-.09,w/2-.65);
    if(lf&&R()<.6) ivy(B,R,-w/2+.2,.05,SIGN0-.1,.18,lo?6:20,null,-.05,w/2); }
}

/* ───────── 멀리(80삼각형 이하) ───────── */
function far(o,B){ LIM=3500; var S=SPEC[o.id], R=SS.rng('brickfar'+o.id), w=o.w, d=o.d, h=o.h, col=S.col, st=S.st, k;
  B.lot(o);
  B.stage('01_mass'); face(B,'m',col,-w/2,w/2,0,h,0); B.box('m',dim(col,.84),0,0,d/2,w,h,d,{no:'ft',top:col});
  var rc=o.roof==='terrace'?0x3a281c:o.roof==='flat'?ROOFG:0x3a3438;
  B.stage('03_glazing'); for(k=1;k<o.fl;k++){ var y=F1+F2*(k-1), lx=R.r(-w/2+.5,w/2-3); face(B,'m',st==='white'?0x141c22:0x1c2830,-w/2+.5,w/2-.7,y+.72,y+2.2,-.05); face(B,'w',0x26323a,lx,lx+R.r(1,2.2),y+.72,y+2.2,-.06); }
  B.stage('04_shopfront'); face(B,o.use==='home'?'m':'w',0x2a2a28,-w/2+.4,w/2-.4,.05,OPEN,-.05);
  B.stage('02_brickwork'); face(B,'m',dim(col,.68),-w/2,w/2,h-.3,h,-.07);
  B.stage('05_roof');
  if(o.roof==='pitch'){ var rise=1.7, m=d/2; B.quad('m',rc,[w/2,h,-.2],[-w/2,h,-.2],[-w/2,h+rise,m],[w/2,h+rise,m]); B.quad('m',rc,[-w/2,h,d],[w/2,h,d],[w/2,h+rise,m],[-w/2,h+rise,m]); B.tri('m',col,[w/2,h,d],[w/2,h,0],[w/2,h+rise,m]); B.tri('m',col,[-w/2,h,0],[-w/2,h,d],[-w/2,h+rise,m]); }
  else { floorq(B,'m',rc,-w/2,w/2,0,d,h+.01); face(B,'m',col,-w/2,w/2,h,h+.45,0); var sx=R()<.5?-1:1; B.box('m',dim(col,.9),sx*w*.25,h,d-2.4,3,2.3,3,{top:ZINC}); if(o.roof==='flat') B.box('m',0xb08a1c,-sx*w*.2,h+.3,d*.5,1.3,1.3,1.3); else B.box('m',0x8a3a30,-sx*w*.2,h+1.9,2.4,2,.25,2,{bot:1}); }
}

SS.module('brick',{
  units:LOTS,
  build:function(o,B,near){ if(near) detail(o,B); else far(o,B); },
  solids:function(o){ SS.solidLot(o); }
});
})();
