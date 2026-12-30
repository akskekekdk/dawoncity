/* ss_rail.js — 🚆 성수동 고가철도: 교각·상판·방음벽·자갈·침목·레일·전차선, 서쪽 끝 작은 역, 두 선로를 왕복하는 6량 열차.
 *  교각은 칸 메시(B)에, 상판 위쪽(시야를 가릴 수 있는 것)은 48m 토막 자기 묶음으로 만든다: 3인칭 카메라와 플레이어 사이를 가리면 그 토막만 숨긴다.
 */
(function(){
'use strict';
var SS=window.SS, T=window.THREE; if(!SS||!SS.module||!T) return; var K=SS.K, R=K.RAIL, Y=K.Y, CX=K.CX, Z=R.z, PI=Math.PI;
var TOP=Y+R.deck, BOT=TOP-R.th, HW=R.w/2, RT=TOP+.24, XA=R.x0-4, XB=R.x1, SEG=48, ST0=R.stop-R.plat/2, ST1=R.stop+R.plat/2, PF=TOP+.78, PI0=3.65, PI1=6.8;
var TR=[Z-R.tr, Z+R.tr];
/* ── 교각 자리: 24m 간격, 찻길은 비켜서 ── */
var PIERS=(function(){ var o=[], x; var keep=SS.lanes.map(function(l){ var h=l[2]==='main'?K.ROAD+.2:l[1]/2+.65; return [l[0]-h,l[0]+h]; });
  function bad(v){ for(var i=0;i<keep.length;i++) if(v>keep[i][0]&&v<keep[i][1]) return keep[i]; return null; }
  for(x=1430;x<XB;x+=R.pier){ var v=x, k=bad(v); if(k) v=(v-k[0]<k[1]-v)?k[0]-.02:k[1]+.02; if(o.length&&v-o[o.length-1]<9) continue; o.push(v); }
  /* 큰길 양옆에는 꼭 하나씩 */ o=o.filter(function(v){ return Math.abs(v-CX)>13; }); o.push(CX-4.45,CX+4.45); o.sort(function(a,b){ return a-b; }); return o; })();
var PZ=4.6;
function pier(B,x,near){ var z, s; for(s=-1;s<=1;s+=2){ z=Z+s*PZ;
    if(!near){ B.box('m',0x69665f,x,Y,z,1.1,BOT-Y,.9); continue; }
    B.box('m',0x5b5850,x,Y,z,1.3,.5,1.0); B.box('m',0x6e6b63,x,Y+.5,z,1.05,4.1,.82,{no:'t'});
    /* 벌어지는 머리 */ var y0=Y+4.6, y1=BOT-.45, a=.525, b=.41, A=.85, Bz=.75;
    var p=[[x-a,y0,z-b],[x+a,y0,z-b],[x+a,y0,z+b],[x-a,y0,z+b]], q=[[x-A,y1,z-Bz],[x+A,y1,z-Bz],[x+A,y1,z+Bz],[x-A,y1,z+Bz]];
    for(var i=0;i<4;i++){ var j=(i+1)%4; B.quad('m',0x6e6b63,p[j],p[i],q[i],q[j]); }
    /* 빗물 자국·때 */ var g=SS.rng('pier'+x+s); for(i=0;i<4;i++){ var u=g.r(-.45,.38), w=g.r(.04,.14), h=g.r(.8,2.8); [-1,1].forEach(function(f){ var zz=z+f*.432, xx=x+u*f; B.quad('m',g.pick([0x57544c,0x66625a,0x5e5446]),[xx-w/2*(-f),Y+4.6-h,zz],[xx+w/2*(-f),Y+4.6-h,zz],[xx+w*(-f),Y+4.6,zz],[xx-w*(-f),Y+4.6,zz]); }); }
    /* 노랑·검정 충돌 표시 */ if(Math.abs(x-CX)<6){ for(i=0;i<8;i++) B.box('k',i%2?0x1c1c1c:0xc09a18,x,Y+.5+i*.2,z,1.07,.2,.84,{no:'t'}); } }
  /* 가로보 */ B.box('m',0x66635c,x,BOT-.45,Z,1.6,.45,PZ*2+1.3,{bot:near}); }
/* ── 상판 위쪽 ── */
function slabs(B,x0,x1,near){ var n=Math.max(1,Math.round((x1-x0)/8)), L=(x1-x0)/n, i, x, c, g=SS.rng('deck'+x0), main;
  for(i=0;i<n;i++){ x=x0+L*(i+.5); B.stage('03_rail');
    B.box('m',0x716e67,x,BOT+.3,Z,L+.01,R.th-.3,R.w,{bot:true,no:'lr',top:0x5d5952});
    [-1,1].forEach(function(s){ B.box('m',0x7a776f,x,BOT,Z+s*(HW-.16),L+.01,R.th+.12,.34,{bot:true,no:'lr'}); });
    TR.forEach(function(z){ B.box('m',0x4e4840,x,TOP,z,L+.01,.11,2.7,{no:'lr',top:0x5c544a}); [-1,1].forEach(function(s){ B.box('k',0x6b5a4e,x,TOP+.16,z+s*R.gauge/2,L+.01,.09,.07,{no:'lr',top:0xb9bcc0}); }); }); }
  if(x0<=XA+.1){ TR.forEach(function(z){ B.box('m',0x8a2f25,XA+.5,TOP,z,.5,.95,2.2); B.box('k',0xbfbfbb,XA+.78,TOP+.55,z,.06,.2,2.2); }); B.box('m',0x7a776f,XA+.15,BOT,Z,.3,R.th+.9,R.w,{bot:true}); }
  if(!near){ [-1,1].forEach(function(s){ var a=x0, b=x1; B.box('m',0x8a9096,(a+b)/2,TOP+.12,Z+s*(HW-.1),b-a,1.15,.12); }); return; }
  /* 상판 밑 가로보와 배수관 */ for(x=Math.ceil(x0/4)*4;x<x1;x+=4) B.box('m',0x6f6c65,x,BOT+.02,Z,.35,.3,R.w-.6,{bot:true});
  B.box('k',0x4c5258,(x0+x1)/2,BOT+.04,Z+1.7,x1-x0,.13,.13,{bot:true,no:'lr'});
  /* 빗물 자국 */ for(i=0;i<26;i++){ x=g.r(x0+.2,x1-.4); var w=g.r(.06,.22), h=g.r(.3,1.05), s=g()<.5?-1:1, zz=Z+s*(HW+.022), col=g.pick([0x66625a,0x6e6a62,0x6a5848,0x55524b]);
    if(s<0) B.quad('m',col,[x+w*.7,BOT+R.th+.1-h,zz],[x,BOT+R.th+.1-h,zz],[x,BOT+R.th+.1,zz],[x+w,BOT+R.th+.1,zz]); else B.quad('m',col,[x,BOT+R.th+.1-h,zz],[x+w*.7,BOT+R.th+.1-h,zz],[x+w,BOT+R.th+.1,zz],[x,BOT+R.th+.1,zz]); }
  /* 침목 */ for(x=Math.ceil(x0/.9)*.9;x<x1;x+=.9) TR.forEach(function(z){ B.quad('m',0x4a3628,[x-.13,TOP+.165,z-1.15],[x-.13,TOP+.165,z+1.15],[x+.13,TOP+.165,z+1.15],[x+.13,TOP+.165,z-1.15]); B.quad('m',0x35261c,[x-.13,TOP+.11,z-1.15],[x-.13,TOP+.165,z-1.15],[x+.13,TOP+.165,z-1.15],[x+.13,TOP+.11,z-1.15]); });
  /* 방음벽(역 구간은 비운다) */ [-1,1].forEach(function(s){ for(var a=Math.floor(x0/3)*3;a<x1;a+=3){ var p=Math.max(a,x0), q=Math.min(a+3,x1); if(q-p<.3) continue; if(q>ST0-1&&p<ST1+1) continue; var z=Z+s*(HW-.1), m=(p+q)/2;
        B.box('k',g()<.12?0x76818a:0x8c959c,m,TOP+.12,z,q-p-.07,1.05,.09,{no:'d'}); B.box('k',0x4f6b5c,m,TOP+.93,z,q-p-.07,.14,.11,{no:'lrd'}); B.box('k',0x3f454b,p+.05,TOP+.1,z,.1,1.25,.15); B.box('k',0xa8b0b6,m,TOP+1.17,z,q-p,.05,.14,{no:'lr'}); } });
  /* 전차선 기둥·전선 */ B.stage('03_rail'); for(x=Math.ceil((x0-6)/24)*24+6;x<x1;x+=24){ [-1,1].forEach(function(s){ var z=Z+s*(HW-.33); B.box('k',0x565d63,x,TOP,z,.17,5.5,.17); B.box('k',0x565d63,x,TOP+5.0,z-s*1.0,.09,.09,2.1,{bot:true}); B.tube('k',0x565d63,[[x,TOP+4.1,z],[x,TOP+4.95,z-s*1.8]],.035,3); B.cyl('g',0x3d6e5c,x,TOP+4.78,Z+s*R.tr,.07,.22,.07,5); });
    B.box('k',0x565d63,x,TOP+5.45,Z,.08,.08,R.w-.6,{bot:true,no:'lr'}); }
  TR.forEach(function(z){ B.box('e',0x14151a,(x0+x1)/2,TOP+4.3,z,x1-x0,.025,.025,{no:'lr',bot:true});
    for(var a=Math.floor((x0-6)/24)*24+6;a<x1;a+=24){ var pts=[]; for(var k=0;k<=8;k++){ var xx=a+k*3; if(xx<x0-.01||xx>x1+.01) continue; var t=k/8; pts.push([xx,TOP+5.2-.75*4*t*(1-t),z]); } if(pts.length>1) B.tube('e',0x17181c,pts,.014,3); for(k=2;k<8;k+=2){ xx=a+k*3; t=k/8; if(xx>=x0&&xx<x1) B.box('e',0x17181c,xx,TOP+4.3,z,.015,.9-.75*4*t*(1-t),.015); } } }); }
/* ── 역: 양쪽 승강장, 지붕, 계단 ── */
function station(B,x0,x1,near){ var a=Math.max(x0,ST0), b=Math.min(x1,ST1); if(b<=a) return; B.stage('03_rail'); var m=(a+b)/2, L=b-a;
  [-1,1].forEach(function(s){ var z=Z+s*(PI0+PI1)/2, d=PI1-PI0;
    B.box('m',0x8f8b83,m,PF-.3,z,L,.3,d,{bot:true,top:0x6f6b64}); B.box('m',0x69665f,m,BOT,Z+s*(HW+.1),L,PF-.3-BOT,.5,{bot:true});
    B.box('k',0xc4a01c,m,PF,Z+s*(PI0+.2),L,.012,.22,{no:'lr'});
    /* 지붕 */ B.box('k',0x3f6a58,m,PF+3.0,Z+s*5.55,L-2,.12,2.9,{bot:true,top:0x55605c}); B.box('k',0x2c4a3e,m,PF+2.88,Z+s*4.12,L-2,.3,.07,{bot:true});
    if(!near){ B.box('m',0xa9a7a0,m,PF,Z+s*(PI1-.06),L-6,2.0,.1); return; }
    for(var x=ST0+2;x<ST1;x+=8){ if(x<a||x>=b) continue; B.box('k',0x565d63,x,PF,Z+s*(PI1-.3),.14,3.0,.14); B.box('k',0x565d63,x,PF+2.9,Z+s*5.6,.1,.1,2.6,{bot:true}); B.box('e',0xfff0cc,x+3,PF+2.97,Z+s*5.3,1.4,.03,.18,{bot:true}); }
    /* 뒷벽: 아래 판 + 유리 + 난간 */ for(x=ST0+2;x<ST1-2;x+=4){ if(x<a||x>=b) continue; var w=Math.min(4,ST1-2-x), zz=Z+s*(PI1-.06); B.box('m',0x9c9a93,x+w/2,PF,zz,w-.08,1.0,.1); B.box('g',0x6f8c96,x+w/2,PF+1.0,zz,w-.3,1.15,.05,{bot:true}); B.box('k',0x3f454b,x+.04,PF+1.0,zz,.08,1.25,.1); B.box('k',0x3f454b,x+w/2,PF+2.15,zz,w,.08,.12,{bot:true}); }
    for(x=ST0+7;x<ST1-6;x+=11){ if(x<a||x>=b) continue; var bz=Z+s*(PI1-.75); B.box('m',0x7a5232,x,PF+.36,bz,1.7,.08,.44,{bot:true}); B.box('m',0x7a5232,x,PF+.55,bz+s*.24,1.7,.34,.07); [-.7,.7].forEach(function(o){ B.box('k',0x33373b,x+o,PF,bz,.07,.36,.36); }); } });
  if(near&&x0<=ST1&&x1>ST1) [-1,1].forEach(function(s){ B.box('k',0x3f454b,ST1-.08,PF,Z+s*5.25,.08,1.05,3.1); }); }
var SX0=1430, SX1=ST0;   /* 계단: 땅(1430) → 승강장 서쪽 끝 */
function stairs(B,near){ B.stage('03_rail'); var n=near?30:8, dx=(SX1-SX0)/n, dy=(PF-Y)/n;
  [-1,1].forEach(function(s){ var z=Z+s*6.05, w=1.5, i;
    for(i=0;i<n;i++) B.box('m',i%2?0x8a867e:0x827e76,SX0+dx*(i+.5),Math.max(Y,Y+dy*(i+1)-.55),z,dx+.01,Math.min(.55,dy*(i+1)),w,{bot:true});
    [-1,1].forEach(function(f){ var zz=z+f*(w/2+.05); B.tube('k',0x3f6a58,[[SX0,Y+.1,zz],[SX1,PF-.2,zz]],.14,4); if(near){ B.tube('k',0x565d63,[[SX0,Y+1.05,zz],[SX1,PF+.95,zz]],.04,4); for(var x=SX0+.3;x<SX1;x+=1.4){ var y=Y+(PF-Y)*(x-SX0)/(SX1-SX0); B.box('k',0x565d63,x,y,zz,.05,1.0,.05); } } });
    B.box('m',0x69665f,SX0+10,Y,z,.4,(PF-Y)*10/(SX1-SX0)-.5,.6); }); }
/* ── 상판 토막 묶음 ── */
var SEGS=[]; for(var sx=XA;sx<XB-.1;sx+=SEG) SEGS.push({x:(sx+Math.min(XB,sx+SEG))/2, z:Z, x0:sx, x1:Math.min(XB,sx+SEG), g:null, cnt:0});
function buildSeg(u){ if(!SS.root) return; var B=new SS.Builder(); B.at(0,0,0,0); slabs(B,u.x0,u.x1,true); station(B,u.x0,u.x1,true); if(u.x0<=SX0&&u.x1>SX0) stairs(B,true);
  if(u.g){ u.g.parent&&u.g.parent.remove(u.g); u.g.children.forEach(function(m){ m.geometry.dispose(); }); }
  u.g=SS.toGroup(B,'ss_viaduct'); u.g.children.forEach(function(m){ m.updateMatrixWorld(true); }); u.cnt=0; for(var k in B.cnt) u.cnt+=B.cnt[k]; SS.root.add(u.g); }
/* ── 열차 ── */
var TRAIN_L=R.cars*R.car+(R.cars-1)*.5, FARX=Math.max(1960,R.x1+TRAIN_L/2+12), STOPX=Math.max(R.stop,XA+TRAIN_L/2+1.5);
function trainMesh(){ var B=new SS.Builder(), y0=RT+.5, H=R.ch-.35, W=R.cw/2, i, k, c; B.stage('04_train');
  for(i=0;i<R.cars;i++){ c=-TRAIN_L/2+R.car/2+i*(R.car+.5); var L=R.car, head=i===0?-1:i===R.cars-1?1:0, q=L/4;
    for(k=0;k<4;k++){ var x=c-L/2+q*(k+.5);
      B.box('k',0x8d949a,x,y0,0,q+.005,H-.3,R.cw,{no:'lrt',bot:true}); B.box('k',0x70777e,x,y0+H-.3,0,q+.005,.22,R.cw-.3,{no:'lr',top:0x61676d});
      [-1,1].forEach(function(s){ var z=s*(W+.018);
        B.box('k',0x1f7a3c,x,y0+.62,z,q+.005,.26,.02,{no:'lrtd'+(s<0?'b':'f')}); B.box('k',0x3f9a4a,x,y0+H-.62,z,q+.005,.1,.02,{no:'lrtd'+(s<0?'b':'f')});
        /* 문과 창 */ B.box('k',0x757c83,x-q*.22,y0+.06,z,1.1,H-.72,.03,{no:'td'}); B.box('w',0x1d2a33,x-q*.22-.26,y0+1.05,z+s*.02,.4,.95,.02,{no:'lrtd'}); B.box('w',0x1d2a33,x-q*.22+.26,y0+1.05,z+s*.02,.4,.95,.02,{no:'lrtd'}); B.box('e',0x202428,x-q*.22,y0+.08,z+s*.022,.03,H-.76,.01,{no:'lrtd'});
        B.box('w',0x24333d,x+q*.27,y0+1.05,z,q*.42,.95,.03,{no:'td'}); }); }
    [-1,1].forEach(function(e){ var x=c+e*L/2; B.box('k',0x7f868c,x-e*.06,y0,0,.12,H-.3,R.cw-.01,{bot:false});
      if(e===head){ B.box('k',0x1f7a3c,x+e*.01,y0+.35,0,.04,.55,R.cw+.02); B.box('g',0x15212a,x+e*.012,y0+1.2,0,.04,1.05,R.cw-.35); [-.75,.75].forEach(function(z){ B.box('e',0xfff6d0,x+e*.05,y0+.5,z,.04,.16,.3); B.box('e',0xc8382c,x+e*.05,y0+.5,z*.66,.04,.12,.14); }); }
      else B.box('m',0x2a2c2f,x+e*.14,y0+.15,0,.3,H-.7,1.3); });
    B.box('m',0x23252a,c,y0-.3,0,L*.5,.3,R.cw*.7,{bot:true}); [-.34,.34].forEach(function(f){ var bx=c+f*L; B.box('m',0x1c1d20,bx,RT+.1,0,2.6,.34,R.cw*.66,{bot:true}); [-.85,.85].forEach(function(d){ [-1,1].forEach(function(s){ B.box('k',0x3a3d42,bx+d,RT,s*R.gauge/2,.55,.5,.1); }); }); });
    B.box('k',0x9ba1a6,c-L*.2,y0+H-.08,0,3.4,.22,1.5); B.box('k',0x9ba1a6,c+L*.24,y0+H-.08,0,2.2,.18,1.4);
    if(i===1||i===4){ B.tube('k',0x33363a,[[c,y0+H,-.5],[c+.6,y0+H+.55,0],[c,TOP+4.28-.02,0]],.03,3); B.box('k',0x33363a,c,TOP+4.22,0,.1,.04,1.2); } }
  var g=SS.toGroup(B,'ss_train'); g.userData.tri=0; g.userData.cnt=B.cnt['04_train']||0; return g; }
/* 구간별 상태: 동쪽에서 들어와 감속 → 25초 정차 → 가속해 동쪽으로 → 잠시 뒤 다시 */
var VM=18, AC=.9, D=FARX-STOPX, TA=VM/AC, DA=VM*TA/2, TC=Math.max(0,(D-2*DA)/VM), TRUN=TA*2+TC, DWELL=25, GAP=14, CYC=TRUN*2+DWELL+GAP;
function dist(t){ if(t<=0) return 0; if(t>=TRUN) return D; if(t<TA) return AC*t*t/2; if(t<TA+TC) return DA+VM*(t-TA); var r=TRUN-t; return D-AC*r*r/2; }
function posAt(t){ t=((t%CYC)+CYC)%CYC; if(t<TRUN) return FARX-dist(t); t-=TRUN; if(t<DWELL) return STOPX; t-=DWELL; if(t<TRUN) return STOPX+dist(t); return FARX; }
var trains=null, clock=TRUN+6;   /* 시작할 때 첫 열차는 역에 서 있다 */
function ensureTrains(){ if(!SS.root) return; if(trains&&trains[0].g.parent===SS.root) return; trains=[0,1].map(function(i){ var g=trainMesh(); g.position.set(0,0,TR[i]); SS.root.add(g); return {g:g,off:i*CYC/2}; }); place(); }
function place(){ for(var i=0;i<2;i++){ var t=trains[i], x=posAt(clock+t.off); t.x=x; t.g.position.x=x; t.g.visible=x<FARX-.5; t.g.updateMatrixWorld(true); } }
/* 3인칭 카메라→플레이어 선이 고가를 지나는가 */
function blocked(P){ var G3=window.G3, c=G3&&G3.camera&&G3.camera.position; if(!c||c.y<4||Math.abs(P.pz-Z)>30||P.px<XA-8) return false; var h=window.GH?GH(P.px,P.pz):Y;
  for(var i=0;i<=24;i++){ var t=i/24, y=c.y+(h+.6-c.y)*t, z=c.z+(P.pz-c.z)*t, w=(P.px>ST0-6&&P.px<ST1+2)?PI1:HW; if(Math.abs(z-Z)<w+.2&&y>BOT-.2&&y<TOP+5.4) return true; } return false; }
var units=[]; SEGS.forEach(function(s){ units.push({x:s.x,z:Z,seg:s}); }); PIERS.forEach(function(x){ units.push({x:x,z:Z,pier:x}); });
SS.piers=PIERS; SS.station={x0:ST0,x1:ST1,y:PF,z:[Z-PI1,Z+PI1],stairs:[SX0,SX1]};
SS.module('rail',{
  units:units,
  build:function(u,B,near){ B.at(0,0,0,0);
    if(u.pier!=null){ B.stage('03_rail'); pier(B,u.pier,near); return; }
    var s=u.seg; if(!B.off&&SS.root&&!(s.g&&s.g.parent===SS.root)) buildSeg(s); ensureTrains(); },
  solids:function(u,COL){ if(u.pier!=null){ COL.box(u.pier,Z-PZ,.65,.5); COL.box(u.pier,Z+PZ,.65,.5); } else if(u.seg.x0<=SX0&&u.seg.x1>SX0){ [-1,1].forEach(function(s){ COL.box((SX0+SX1)/2,Z+s*6.05,(SX1-SX0)/2,.85); }); } },
  update:function(dt,ctx){ var P=ctx.P; clock+=Math.min(dt,.1);
    var far=Math.abs(P.pz-Z)>300||P.px<XA-300, hide=!far&&blocked(P), i;
    for(i=0;i<SEGS.length;i++){ var s=SEGS[i]; if(!s.g) continue; var d=Math.max(0,Math.max(Math.abs(P.px-s.x)-SEG/2,Math.abs(P.pz-Z))); s.g.visible=d<200&&!(hide&&Math.abs(s.x-P.px)<SEG/2+22); }
    if(far){ if(trains) trains.forEach(function(t){ t.g.visible=false; }); return; }
    ensureTrains(); if(!trains) return; place(); trains.forEach(function(t){ if(hide&&Math.abs(t.x-P.px)<TRAIN_L/2+22) t.g.visible=false; else if(Math.abs(t.x-P.px)>TRAIN_L/2+210) t.g.visible=false; }); }
});
})();
