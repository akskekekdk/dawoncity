/* ss_factories.js — 🏭 성수동 공장(톱니·박공·볼트·트러스) · 지식산업센터 타워 · 아파트. 간판·글자는 만들지 않는다(ss_signage).
 *  필지 좌표: +x 앞면을 따라, −z 길 쪽, z=0 앞면, z=o.d 뒷면, y=0 보도.
 *  비워 두는 자리: 공장 이름 띠 y o.h−.95~o.h−.25(가운데 60%) · 그래픽 벽 u ±(w/2−2), y 1.2~o.h−.6 (z=0 평면) · 타워 이름 띠 y o.h−3.4~o.h−1.
 *  단계: 01_mass 02_roof 03_skin 04_openings 05_remodel 06_detail
 */
(function(){
'use strict';
var SS=window.SS; if(!SS||!SS.module) return; var K=SS.K, PI=Math.PI, H2=PI/2;
var UNITS=SS.lots.filter(function(o){ return o.kind!=='brick'; });
var STEEL=0x1d2023, STEEL2=0x3a4044, WOOD=0x8a6038, LIME=0x8fbc2a;
/* 앞마당: 단층 카페 공장 가운데 큰길가 전부와 그 밖의 일부. 앞벽이 YARD 만큼 들어가고, z=0 에는 철골 대문(이름 띠 보)이 선다 */
var YARD=3.5, PASS=3;
function yard(o){ return o.kind==='factory'&&o.cafe&&o.fl===1&&!o.graphic&&(o.street==='main'||SS.rng('fyard'+o.id)()<.35)?YARD:0; }
SS.factoryYard=yard;
/* 옛 벽돌 굴뚝은 마을에 하나 */
var CHIM=(function(){ var L=UNITS.filter(function(o){ return o.kind==='factory'&&o.skin==='brick'&&!o.graphic&&!yard(o)&&Math.abs(o.x-K.CX)<120&&o.z>180&&o.z<420; }); return L.length?SS.rng('chimney').pick(L).id:null; })();

/* ───────── 작은 도구 ───────── */
function sub(B,o,u,v,ry){ var p=SS.w(o,u,v); B.at(p[0],K.Y+K.CURB,p[1],o.yaw+(ry||0)); return B; }
function mul(h,k){ return (Math.min(255,((h>>16)&255)*k|0)<<16)|(Math.min(255,((h>>8)&255)*k|0)<<8)|Math.min(255,(h&255)*k|0); }
/* 앞(−z)을 보는 네모 */
function R(B,k,c,x0,y0,x1,y1,z){ B.quad(k,c,[x1,y0,z],[x0,y0,z],[x0,y1,z],[x1,y1,z]); }
/* 위를 보는 네모. 땅이 둥글게 휘는 화면에서 큰 면 가운데가 바닥 밑으로 꺼지지 않게 8m 이하로 나눈다 */
function U(B,k,c,x0,z0,x1,z1,y){ var nx=Math.max(1,Math.ceil((x1-x0)/8)), nz=Math.max(1,Math.ceil((z1-z0)/8)), i, j; for(i=0;i<nx;i++) for(j=0;j<nz;j++){ var a=x0+(x1-x0)*i/nx, b=x0+(x1-x0)*(i+1)/nx, p=z0+(z1-z0)*j/nz, q=z0+(z1-z0)*(j+1)/nz; B.quad(k,c,[a,y,q],[b,y,q],[b,y,p],[a,y,p]); } }
function sideQ(B,k,c,x,y0,y1,z0,z1,plus){ if(plus) B.quad(k,c,[x,y0,z1],[x,y0,z0],[x,y1,z0],[x,y1,z1]); else B.quad(k,c,[x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0]); }
/* 구멍을 피해 가는 세로 띠 / 가로 띠 */
function vs(B,k,c,xa,xb,ya,yb,z,holes){ var seg=[[ya,yb]]; holes.forEach(function(q){ if(q.x<xb&&q.x+q.w>xa){ var n=[]; seg.forEach(function(s){ if(q.y>s[0]) n.push([s[0],Math.min(s[1],q.y)]); if(q.y+q.h<s[1]) n.push([Math.max(s[0],q.y+q.h),s[1]]); }); seg=n; } }); seg.forEach(function(s){ if(s[1]-s[0]>.03) R(B,k,c,xa,s[0],xb,s[1],z); }); }
function hs(B,k,c,xa,xb,ya,yb,z,holes){ var seg=[[xa,xb]]; holes.forEach(function(q){ if(q.y<yb&&q.y+q.h>ya){ var n=[]; seg.forEach(function(s){ if(q.x>s[0]) n.push([s[0],Math.min(s[1],q.x)]); if(q.x+q.w<s[1]) n.push([Math.max(s[0],q.x+q.w),s[1]]); }); seg=n; } }); seg.forEach(function(s){ if(s[1]-s[0]>.03) R(B,k,c,s[0],ya,s[1],yb,z); }); }

/* ───────── 외피 ───────── */
function skinCol(o){ return o.skin==='brick'?mul(o.col,.66):o.skin==='rust'?0x572c19:o.skin==='white'?0xa6a49c:0x68655f; }
function skinSlot(o){ return o.skin==='rust'?'k':'m'; }
/* 지금 잡은 자리의 벽 하나(u −L/2~L/2, y 0~H). plain: 띠 없이(그래픽 벽) */
function face(B,o,L,H,holes,r,front,lite){ var c=skinCol(o), x0=-L/2, x1=L/2, i, x, y;
  B.stage('01_mass'); B.wall(skinSlot(o),c,x0,0,L,H,0,.22,holes,mul(c,.7));
  B.stage('03_skin');
  if(front&&o.graphic){ /* 그림 자리: 아무것도 붙이지 않는다 */ hs(B,'m',0x3a3835,x0,x1,0,.45,-.02,holes); return; }
  var gap=front?[H-1,H-.2]:null;   /* 이름 띠 */
  if(o.skin==='rust'){
    var n=Math.ceil(L/(lite?2.1:1.75)), pw=L/n;
    for(i=0;i<n;i++){ var a=x0+i*pw, tone=r.pick([0x63301a,0x48251a,0x6e4020,0x572c19,0x3a241e,0x5a2e1a,0x574032]);
      if(gap){ vs(B,'k',tone,a+.03,a+pw-.03,0,gap[0],-.012,holes); vs(B,'k',tone,a+.03,a+pw-.03,gap[1],H,-.012,holes); R(B,'k',c,a,gap[0],a+pw,gap[1],-.012); } else vs(B,'k',tone,a+.03,a+pw-.03,0,H,-.012,holes);
      vs(B,'k',mul(tone,1.3),a+pw*.34,a+pw*.34+.06,0,H-1.05,-.028,holes); vs(B,'k',mul(tone,.62),a+pw*.68,a+pw*.68+.07,0,H-1.05,-.028,holes);
      if(r()<.45) vs(B,'k',0x3c1e14,a+.2,a+.2+r.r(.08,.22),H-1-r.r(.7,2.2),H-1,-.034,holes); }
    holes.forEach(function(q){ if(q.y>.5&&r()<.7){ var sx=q.x+r.r(0,q.w-.2); vs(B,'k',0x42200f,sx,sx+r.r(.06,.18),Math.max(0,q.y-r.r(.4,1.3)),q.y,-.036,[]); } });
  } else if(o.skin==='white'){
    for(y=1.2;y<H-.15;y+=1.2) if(!gap||y<gap[0]||y>gap[1]) hs(B,'m',0x6e6d68,x0,x1,y,y+.035,-.012,holes);
    for(x=x0+2.4;x<x1-.5;x+=2.4){ vs(B,'m',0x6e6d68,x,x+.035,0,H-1.05,-.013,holes); if(r()<.35) vs(B,'m',0x8e8b80,x+.05,x+.05+r.r(.06,.2),H-1-r.r(.6,2.4),H-1,-.016,holes); }
    hs(B,'m',0x55544f,x0,x1,0,.5,-.02,holes);
  } else if(o.skin==='conc'){
    for(x=x0+.02;x<x1-.3;x+=2.4) if(r()<.5) hs(B,'m',mul(c,r.r(.86,1.1)),x,Math.min(x1,x+2.4),0,H-1.05,-.008,holes);
    for(y=1.2;y<H-.15;y+=1.2) if(!gap||y<gap[0]||y>gap[1]) hs(B,'m',0x52504b,x0,x1,y,y+.03,-.014,holes);
    for(x=x0+2.4;x<x1-.5;x+=2.4) vs(B,'m',0x52504b,x,x+.03,0,H-1.05,-.015,holes);
    if(!lite) for(x=x0+.6;x<x1-.3;x+=1.2) for(y=.6;y<H-1.1;y+=1.2) vs(B,'m',0x3e3c38,x,x+.09,y,y+.09,-.018,holes);
    for(i=0;i<L/6;i++){ x=r.r(x0,x1-.3); vs(B,'m',0x57544d,x,x+r.r(.08,.25),H-1-r.r(.8,2.6),H-1,-.02,holes); }
  } else {
    /* 벽돌: 기둥(필라스터)·돌출 띠·색이 다른 얼룩 */
    var np=Math.max(2,Math.round(L/4.3)), pwv=(L-.5)/np;
    for(i=0;i<=np;i++){ x=x0+i*pwv; if(front&&holes.some(function(q){ return q.x<x+.5&&q.x+q.w>x; })) continue; if(holes.some(function(q){ return q.x<x+.5&&q.x+q.w>x; })) continue; B.box('m',mul(c,.86),x+.25,0,-.05,.5,H-1.05,.1,{no:'bd'}); }
    for(i=0;i<L/4;i++){ x=r.r(x0,x1-1.4); y=r.r(.2,Math.max(.4,H-2)); hs(B,'m',mul(c,r.r(.8,1.18)),x,x+r.r(.5,1.4),y,y+r.r(.2,.6),-.006,holes); }
    for(y=K.FA1;y<H-1.5;y+=K.FA2) hs(B,'m',0x8c857a,x0,x1,y-.12,y+.04,-.04,holes);
    hs(B,'m',0x46423d,x0,x1,0,.4,-.06,holes);
  }
  B.stage('03_skin');
  /* 처마 마감(이름 띠 위쪽) */
  B.box(o.skin==='brick'?'m':'k',o.skin==='brick'?mul(c,.75):STEEL2,0,H-.2,-.04,L+.12,.3,.16,{no:'bd'});
}

/* ───────── 창·문 ───────── */
/* 철제 다창: 구멍 q 에 유리(작은 칸)와 창살 */
function steelWin(B,q,r,z,opt){ var x0=q.x, x1=q.x+q.w, y0=q.y, y1=q.y+q.h, nx=Math.max(2,Math.round(q.w/1.3)), i, cw=q.w/nx, lit=r()<.4; opt=opt||{};
  B.stage('04_openings');
  for(i=0;i<nx;i++){ var k=(lit&&r()<.75)?'w':'g'; R(B,k,r.pick([0x31454f,0x2a3a44,0x3b525a,0x34474a]),x0+i*cw,y0,x0+(i+1)*cw,y1,z+r.r(0,.02)); }
  var sx=opt.coarse?cw:cw/2, x; for(x=x0;x<=x1+.01;x+=sx) R(B,'k',STEEL,Math.max(x0,x-.028),y0,Math.min(x1,x+.028),y1,z-.035);
  var ny=Math.max(2,Math.round(q.h/(opt.coarse?.9:.55))), j; for(j=0;j<=ny;j++){ var y=y0+(q.h-.06)*j/ny; R(B,'k',STEEL,x0,y,x1,y+.06,z-.045); }
  if(!opt.nosill) B.box('m',0x8f887c,(x0+x1)/2,y0-.1,-.03,q.w+.2,.1,.14,{no:'bd'}); }
function shutter(B,q,r){ B.stage('04_openings'); var c=r.pick([0x6f7a7c,0x8a8d86,0x4f6a64,0x7a5a48]), y, n=Math.ceil(q.h/.28), d=q.h/n;
  for(y=0;y<n;y++){ R(B,'k',c,q.x,q.y+y*d,q.x+q.w,q.y+y*d+d*.72,.15); R(B,'k',mul(c,.55),q.x,q.y+y*d+d*.72,q.x+q.w,q.y+(y+1)*d,.17); }
  B.box('k',STEEL2,q.x+q.w/2,q.y+q.h,-.03,q.w+.3,.26,.14,{no:'b'}); R(B,'k',0x2a2a2a,q.x+q.w/2-.25,q.y+.12,q.x+q.w/2+.25,q.y+.22,.12); }
function ironDoor(B,q,r){ B.stage('04_openings'); var c=r.pick([0x2c4a46,0x5a2f26,0x2b3036,0x35506a]), m=q.x+q.w/2;
  [[q.x+.04,m-.02],[m+.02,q.x+q.w-.04]].forEach(function(s){ R(B,'k',c,s[0],q.y,s[1],q.y+q.h-.05,.12); [.1,q.h*.5,q.h-.3].forEach(function(y){ R(B,'k',mul(c,.6),s[0]+.05,q.y+y,s[1]-.05,q.y+y+.1,.1); }); B.tube('k',mul(c,.6),[[s[0]+.1,q.y+.2,.09],[s[1]-.1,q.y+q.h*.5,.09]],.04,3); });
  [-1,1].forEach(function(s){ R(B,'k',0xc9b98a,m+s*.18-.04,q.y+1,m+s*.18+.04,q.y+1.35,.07); });
  B.box('k',STEEL2,m,q.y+q.h,-.02,q.w+.24,.14,.1,{no:'b'}); }
function door1(B,x,w,h,c){ B.stage('04_openings'); R(B,'k',c,x,0,x+w,h,.14); R(B,'g',0x3a525a,x+.18,h*.55,x+w-.18,h-.22,.12); R(B,'k',0xc9b98a,x+w-.26,1,x+w-.18,1.3,.11); }
function roundWin(B,cx,cy,rad,z){ B.stage('04_openings'); var n=10, i, pr=null; for(i=0;i<=n;i++){ var a=i/n*2*PI, c=Math.cos(a), s=Math.sin(a), p=[c,s]; if(pr){ B.tri('g',0x2e4450,[cx,cy,z-.02],[cx+p[0]*rad,cy+p[1]*rad,z-.02],[cx+pr[0]*rad,cy+pr[1]*rad,z-.02]); B.quad('k',0x9a948a,[cx+pr[0]*rad*1.18,cy+pr[1]*rad*1.18,z-.035],[cx+pr[0]*rad,cy+pr[1]*rad,z-.035],[cx+p[0]*rad,cy+p[1]*rad,z-.035],[cx+p[0]*rad*1.18,cy+p[1]*rad*1.18,z-.035]); } pr=p; }
  R(B,'k',STEEL,cx-.03,cy-rad,cx+.03,cy+rad,z-.04); R(B,'k',STEEL,cx-rad,cy-.03,cx+rad,cy+.03,z-.045); }

/* ───────── 반복 부재 ───────── */
SS.block('fac_ac',function(B){ B.box('m',0xb9bab2,0,0,0,.86,.56,.34,{no:'d'}); R(B,'k',0x34383a,-.3,.08,.14,.48,-.175); R(B,'k',0x8a8c88,-.3,.27,.14,.29,-.18); });
SS.block('fac_vent',function(B){ B.cyl('k',0x8d9296,0,0,0,.22,.5,.22,7,{open:true}); B.cyl('k',0xaab0b4,0,.5,0,.42,.16,.3,7); B.cyl('k',0x72787c,0,.66,0,.3,.14,.02,7,{open:true}); });
SS.block('fac_unit',function(B){ B.box('m',0x9a9c98,0,0,0,2,1.1,1.4); B.cyl('k',0x4a4e52,-.45,1.1,0,.42,.16,.42,8); B.cyl('k',0x4a4e52,.5,1.1,0,.42,.16,.42,8); R(B,'k',0x55595c,-.85,.15,.85,.85,-.72); });
SS.block('fac_parasol',function(B,v){ var c=[0xd8cfb8,0x3f5a4a,0xb8553a][v%3]; B.cyl('k',0x55585a,0,0,0,.035,2.3,.035,4); B.cyl('m',c,0,2.05,0,1.05,.42,.04,6,{open:true}); B.cyl('m',mul(c,.7),0,1.94,0,1.05,.11,1.05,6,{open:true});
  B.cyl('m',0x8a6a48,0,.72,0,.4,.05,.4,6); [-.78,.78].forEach(function(x){ var s=x<0?-1:1; B.box('m',0x6e4c30,x,.4,0,.4,.06,.4); B.box('k',0x2a2c2e,x+s*.18,.46,0,.05,.46,.4); B.box('k',0x2a2c2e,x,0,0,.3,.4,.3,{no:'td'}); }); },3);
SS.block('fac_planter',function(B){ B.box('k',0x6b3a24,0,0,0,1.4,.5,.34); [-.34,.34].forEach(function(x,i){ B.cyl('m',[0x5a7a34,0x7a8a3a][i],x,.46,0,.3,.38+i*.16,.02,5,{open:true}); }); });
SS.block('fac_chair',function(B){ B.box('m',0x2e2a26,0,.4,0,.38,.06,.38,{no:'lr'}); R(B,'m',0x2e2a26,-.19,.46,.19,.86,.17); B.box('k',0x44474a,0,0,0,.26,.4,.26,{no:'td'}); });

/* ───────── 지붕 ───────── */
function roofCol(o){ return SS.rng('roofc'+o.id).pick(o.skin==='rust'?[0x333c3a,0x272c30,0x4a2c20]:[0x2c3c3e,0x4a281e,0x262b30,0x45494a]); }
function roof(B,o,r,near,D0){ var w=o.w, h=o.h, d=o.d, len=d-D0, c=roofCol(o), sc=skinCol(o), sk=skinSlot(o), x0=-w/2, i, x;
  sub(B,o,0,0); B.stage('02_roof');
  function fr(a,b,p){ B.tri(sk,sc,[b,h,D0],[a,h,D0],p); }
  function rr(a,b,p){ B.tri(sk,sc,[a,h,d],[b,h,d],[p[0],p[1],d]); }
  if(o.roof==='saw'){
    var ns=Math.sin(o.yaw)>0?-1:1, n=Math.max(3,Math.round(w/(near?6:8))), tw=w/n, rise=Math.min(2.6,Math.max(1.8,tw*.38));
    for(i=0;i<n;i++){ var a=x0+i*tw, b=a+tw, hx=ns>0?b:a, top=h+rise;
      if(ns>0) B.quad('k',c,[a,h,D0],[a,h,d],[b,top,d],[b,top,D0]); else B.quad('k',c,[b,h,d],[b,h,D0],[a,top,D0],[a,top,d]);
      fr(a,b,[hx,top,D0]); rr(a,b,[hx,top]);
      /* 북쪽 수직 유리면 */
      var m=near?4:1, j; for(j=0;j<m;j++){ var z0=D0+len*j/m, z1=D0+len*(j+1)/m; sideQ(B,r()<.35?'w':'g',r.pick([0x6a8a96,0x587884,0x7896a0]),hx,h,top-.12,z0+.08,z1-.08,ns>0); if(near) sideQ(B,'k',STEEL,hx+ns*.02,h,top,z0-.04,z0+.06,ns>0); }
      if(near){ sideQ(B,'k',STEEL,hx+ns*.03,top-.13,top+.05,D0,d,ns>0); sideQ(B,'k',STEEL,hx+ns*.03,h,h+.1,D0,d,ns>0);
        /* 앞 단면 철골 테두리 */ var lo=ns>0?a:b; B.tube('k',0xc4c0b4,[[lo,h+.04,D0-.05],[hx,top+.02,D0-.05],[hx,h,D0-.05]],.08,3);
        /* 삼각 단면의 작은 창 */ var gx=hx-ns*tw*.42, gx2=hx-ns*.25, qa=Math.min(gx,gx2), qb=Math.max(gx,gx2); R(B,r()<.4?'w':'g',0x35505c,qa,h+.2,qb,h+rise*.52,D0-.02); R(B,'k',STEEL,(qa+qb)/2-.03,h+.2,(qa+qb)/2+.03,h+rise*.52,D0-.03);
        for(x=D0+1.5;x<d;x+=2.6) B.quad('k',mul(c,1.3),[a,h+.03,x+.08],[b,top+.03,x+.08],[b,top+.03,x],[a,h+.03,x]); if(ns<0){} } }
  } else if(o.roof==='gable'||o.roof==='vault'){
    var vault=o.roof==='vault', m2=w>30?2:1, gw=w/m2, g;
    for(g=0;g<m2;g++){ var ga=x0+g*gw, gb=ga+gw, mid=(ga+gb)/2, rs=vault?Math.min(3.4,gw*.17):Math.min(3.3,gw*.17), N=vault?(near?10:4):2, P=[];
      for(i=0;i<=N;i++){ var t=i/N; P.push([ga+gw*t, h+(vault?Math.sin(PI*t)*rs:rs*(1-Math.abs(t*2-1)))]); }
      for(i=0;i<N;i++){ var p=P[i], q=P[i+1];
        B.quad('k',i%2&&vault?mul(c,1.08):c,[p[0],p[1],D0-.12],[p[0],p[1],d],[q[0],q[1],d],[q[0],q[1],D0-.12]);
        B.tri(sk,sc,[p[0],p[1],D0],[q[0],q[1],D0],[mid,h,D0]); B.tri(sk,sc,[q[0],q[1],d],[p[0],p[1],d],[mid,h,d]);
        if(near) B.quad('k',0xbdb8ac,[q[0],q[1]-.04,D0-.13],[p[0],p[1]-.04,D0-.13],[p[0],p[1]+.14,D0-.13],[q[0],q[1]+.14,D0-.13]); }
      if(near){
        if(vault){ /* 아치창 창살 */ for(i=1;i<N;i++){ var p2=P[i]; if(p2[1]-h>.7) R(B,'k',STEEL,p2[0]-.035,h+.2,p2[0]+.035,p2[1]-.25,D0-.03); }
          var pr=null; for(i=1;i<N;i++){ var p3=[P[i][0],h+(P[i][1]-h)-.3]; if(pr) B.tube('k',STEEL,[[pr[0],Math.max(h+.2,pr[1]),D0-.04],[p3[0],Math.max(h+.2,p3[1]),D0-.04]],.05,3); pr=p3; }
          for(i=1;i<N-1;i++){ var yy=Math.min(P[i][1],P[i+1][1])-.35; if(yy>h+.5) R(B,r()<.4?'w':'g',0x35505c,P[i][0]+.04,h+.2,P[i+1][0]-.04,yy,D0-.015); }
        } else { roundWin(B,mid,h+rs*.42,Math.min(.75,rs*.27),D0-.01); B.stage('02_roof'); }
        B.box('k',mul(c,.7),mid,h+rs-.05,(D0+d)/2,.3,.16,len+.2,{no:'d'});
        for(x=D0+2;x<d;x+=3) for(i=0;i<N;i++){ var p4=P[i], q4=P[i+1]; B.quad('k',mul(c,1.25),[p4[0],p4[1]+.025,x],[p4[0],p4[1]+.025,x+.07],[q4[0],q4[1]+.025,x+.07],[q4[0],q4[1]+.025,x]); } } }
  } else {
    U(B,'m',0x6e6c68,x0,D0,w/2,d,h);
    if(!near){ R(B,'k',STEEL,x0+1,h+1.3,w/2-1,h+1.45,D0+.6); for(x=x0+1;x<=w/2-1;x+=(w-2)/4) R(B,'k',STEEL,x-.08,h,x+.08,h+1.4,D0+.6); return; }
    /* 지붕 위로 드러난 철골 트러스 */
    [D0+.5,(D0+d)/2,d-.6].forEach(function(z,j){ var n3=Math.max(4,Math.round((w-1)/3)), s=(w-1)/n3, c3=j?STEEL2:0x8a3428;
      B.box('k',c3,0,h+1.55,z,w-1,.18,.18); B.box('k',c3,0,h+.05,z,w-1,.14,.14);
      for(i=0;i<=n3;i++){ x=x0+.5+i*s; B.box('k',c3,x,h,z,.13,1.6,.13,{no:'td'}); if(i<n3) B.tube('k',c3,[[x,h+(i%2?1.6:.12),z],[x+s,h+(i%2?.12:1.6),z]],.06,3); } });
    for(x=x0+1;x<w/2-.9;x+=(w-2)/3) B.box('k',STEEL2,x,h+1.55,(D0+d)/2,.12,.14,len-1,{bot:1});
    /* 옥상 테라스 난간 */
    [D0+.12,d-.12].forEach(function(z){ B.box('k',STEEL,0,h+1.0,z,w-.2,.06,.06); }); for(x=x0+.2;x<w/2;x+=1.6) B.box('k',STEEL,x,h,D0+.12,.05,1,.05,{no:'td'});
    B.put('fac_parasol',x0+3,h,D0+3,0,1,r.i(0,2)); if(!D0) B.put('fac_parasol',w/2-3.4,h,D0+3.4,0,1,r.i(0,2));
  }
}

/* ───────── 카페 안 ───────── */
function interior(B,o,r,D0,ix0,ix1){ var w=o.w, ch=Math.min(o.h,K.FA1)-.55, dep=Math.min(7.5,o.d-D0-1), x0=ix0==null?-w/2+.3:ix0, x1=ix1==null?w/2-.3:ix1, x, i;
  sub(B,o,0,D0); B.stage('05_remodel');
  U(B,'m',0x62462e,x0,.22,x1,dep,.02); for(x=x0+1.6;x<x1;x+=1.6) U(B,'m',0x46321f,x,.22,x+.03,dep,.025);
  var bw=r.pick([0x6e3c2c,0x77716a,0x56524c]); R(B,'m',bw,x0,0,x1,ch+.3,dep);
  sideQ(B,'m',0x6c665e,x0,0,ch+.3,.22,dep,true); sideQ(B,'m',0x6c665e,x1,0,ch+.3,.22,dep,false);
  B.quad('w',0x5c5248,[x0,ch+.3,.22],[x1,ch+.3,.22],[x1,ch+.3,dep],[x0,ch+.3,dep]); R(B,'w',0xb89a70,x0+.6,2.0,x1-.6,2.12,dep-.02); for(x=x0+1.6;x<x1-2;x+=5.2) R(B,'w',0xc8a878,x,.9,x+.9,1.85,dep-.025);   /* 천장·간접등 띠·액자 조명: 밤에 안이 환하다 */
  /* 천장 트러스 */
  [1.6,4.6].forEach(function(z){ if(z>dep-.5) return; var n=Math.max(4,Math.round((x1-x0)/2.4)), s=(x1-x0)/n; R(B,'k',STEEL,x0,ch-.45,x1,ch-.37,z); R(B,'k',STEEL,x0,ch+.18,x1,ch+.28,z); for(i=0;i<n;i++) B.quad('k',STEEL,[x0+i*s+.07,i%2?ch+.2:ch-.42,z-.01],[x0+i*s-.03,i%2?ch+.2:ch-.42,z-.01],[x0+(i+1)*s-.05,i%2?ch-.42:ch+.2,z-.01],[x0+(i+1)*s+.05,i%2?ch-.42:ch+.2,z-.01]); });
  /* 긴 테이블·의자 */
  var mid=x0+(x1-x0)*.34;
  [mid,x0+(x1-x0)*.12].forEach(function(tx,j){ var len=Math.min(4.2,(x1-x0)*.2), z=j?3.6:2.4; B.box('m',WOOD,tx+(j?.6:0),.72,z,len,.09,.9,{bot:1}); [-1,1].forEach(function(s){ B.box('k',STEEL,tx+(j?.6:0)+s*(len/2-.2),0,z,.08,.72,.7,{no:'td'}); }); for(i=0;i<Math.floor(len/1.1);i++){ var cx=tx+(j?.6:0)-len/2+.55+i*1.1; B.put('fac_chair',cx,0,z+.72,0); if(!j) B.put('fac_chair',cx,0,z-.72,PI); } });
  /* 카운터·에스프레소 기계·메뉴판·선반 */
  var cx=x0+(x1-x0)*.68, cl=Math.min(5,(x1-x0)*.26), cz=Math.min(4.2,dep-1.9);
  B.box('m',0x46352a,cx,0,cz,cl,1.0,.8); B.box('m',0xd8d0c0,cx,1.0,cz,cl+.2,.08,.95,{bot:1}); for(x=cx-cl/2+.2;x<cx+cl/2;x+=.35) R(B,'m',WOOD,x,.08,x+.22,.94,cz-.42);
  B.box('k',0xc8ccd0,cx-cl*.2,1.08,cz,.9,.45,.5); B.box('k',STEEL,cx+cl*.15,1.08,cz,.25,.55,.3);
  R(B,'m',0x23282a,cx-cl*.45,2.2,cx+cl*.45,3.2,dep-.03); for(i=0;i<9;i++) R(B,'e',0xe8dcb8,cx-cl*.4+(i%3)*cl*.3,2.4+Math.floor(i/3)*.24,cx-cl*.4+(i%3)*cl*.3+r.r(.5,.9)*cl*.2,2.45+Math.floor(i/3)*.24,dep-.05);
  [1.3,1.75].forEach(function(y){ B.box('m',WOOD,cx,y,dep-.18,cl,.05,.3,{bot:1}); for(x=cx-cl/2+.2;x<cx+cl/2-.1;x+=r.r(.25,.5)) B.box('m',r.pick([0xe8e4da,0x6a8a78,0xb86a48,0x44505a]),x,y+.05,dep-.18,.14,r.r(.14,.3),.14,{no:'bd'}); });
  /* 로스터기 */
  var rx=x1-1.6, rz=Math.min(3,dep-1.5); B.box('k',0x2a2e30,rx,0,rz,1.3,.7,1); B.cyl('k',0x9a3a28,rx,.7,rz,.5,.75,.5,10); B.cyl('k',0xc0a060,rx,1.45,rz,.2,.45,.42,8); B.tube('k',0x6a7074,[[rx+.3,1.4,rz+.2],[rx+.55,2.6,rz+.3],[rx+.55,ch+.25,rz+.3]],.13,4);
  for(i=0;i<3;i++) B.cyl('m',0xb89a6a,rx-1.3+i*.1,i*.3,rz+1.2-i*.15,.36,.3,.3,7);
  /* 펜던트 */
  var np=Math.max(5,Math.round((x1-x0)/3.2)); for(i=0;i<np;i++){ x=x0+(x1-x0)*(i+.5)/np; var y=ch-1.15+(i%2)*.15, z=1.7+(i%3)*.5; R(B,'k',STEEL,x-.012,y+.2,x+.012,ch+.25,z); B.cyl('k',STEEL,x,y,z,.24,.2,.06,7,{open:true}); B.box('e',0xffd590,x,y-.07,z,.14,.1,.14,{bot:1,no:'t'}); }
  /* 화분 */
  [x0+.5,cx-cl/2-.7].forEach(function(px){ B.cyl('m',0x8a5a40,px,0,1,.22,.45,.3,7); B.cyl('m',0x4f6e30,px,.45,1,.36,.9,.03,6,{open:true}); });
}

/* ───────── 공장 ───────── */
function factory(o,B,near){ var r=SS.rng('fac'+o.id), w=o.w, d=o.d, h=o.h, D0=yard(o), x0=-w/2, i, j, x, f;
  if(!near){ far(o,B,D0); return; }
  var lite=o.lod===2;
  /* 앞벽 구멍 */
  var holes=[], fill=[], nb=Math.max(4,Math.round((w-.8)/4.4)), bw=(w-.8)/nb, bx=function(i){ return x0+.4+i*bw; };
  var gTop=Math.min(3.6,h-1.05), box0=-1, boxN=0, cont=-1, side=r()<.5?0:1;
  if(o.graphic){ fill.push(['door',x0+.35],['door',w/2-1.65]); holes.push({x:x0+.35,y:0,w:1.3,h:2.35},{x:w/2-1.65,y:0,w:1.3,h:2.35}); }
  else {
    var sh=o.cafe?-1:r.i(0,nb-1), ir=o.cafe?-1:(sh+1+r.i(0,nb-2))%nb, md=Math.floor(nb/2);
    for(i=0;i<nb;i++){ var q, t;
      if(o.cafe){ t='open'; q={x:bx(i)+.3,y:.02,w:bw-.6,h:gTop-.02}; if(i!==md&&r()<.4){ t='half'; q={x:bx(i)+.3,y:.9,w:bw-.6,h:gTop-.9}; } }
      else if(i===sh){ t='shut'; q={x:bx(i)+.3,y:0,w:bw-.6,h:Math.min(3.4,gTop)}; }
      else if(i===ir){ t='iron'; q={x:bx(i)+.5,y:0,w:bw-1,h:Math.min(3.3,gTop)}; }
      else { t='win'; q={x:bx(i)+.55,y:1.05,w:bw-1.1,h:gTop-1.2}; }
      holes.push(q); fill.push([t,q]); }
    if(o.fl>1&&o.cafe){ boxN=Math.min(2,nb-2); box0=side?0:nb-boxN; cont=side?nb-1:0; }
    for(f=1;f<o.fl;f++){ var fy=K.FA1+K.FA2*(f-1);
      for(i=0;i<nb;i++){ if(f===o.fl-1&&i>=box0&&i<box0+boxN&&box0>=0){ continue; } if(f===1&&i===cont) continue;
        var q2={x:bx(i)+.5,y:fy+.7,w:bw-1,h:Math.min(1.9,h-1.1-fy-.7)}; holes.push(q2); fill.push([r()<.12?'arch':'win2',q2]); } } }
  /* 앞벽 */
  sub(B,o,0,D0); face(B,o,w,h,holes,r,true,lite);
  fill.forEach(function(a){ var t=a[0], q=a[1];
    if(t==='door') door1(B,q,1.3,2.35,0x2b3438);
    else if(t==='shut') shutter(B,q,r); else if(t==='iron') ironDoor(B,q,r);
    else if(t==='win'||t==='win2'||t==='arch') steelWin(B,q,r,.16,{coarse:lite||q.y>3});
    else { B.stage('05_remodel'); var y1=q.y+q.h, cx=q.x+q.w/2;
      [q.x-.06,q.x+q.w+.06].forEach(function(px){ B.box('k',STEEL,px,0,-.02,.14,y1+.15,.16,{no:'bd'}); }); B.box('k',STEEL,cx,y1,-.02,q.w+.3,.18,.16,{no:'b',bot:1});
      R(B,'k',STEEL,q.x,y1-.62,q.x+q.w,y1-.56,.12); for(x=q.x+q.w/3;x<q.x+q.w-.2;x+=q.w/3){ R(B,'k',STEEL,x-.025,y1-.6,x+.025,y1,.11); }
      if(t==='half'){ B.box('m',WOOD,cx,q.y,.02,q.w,.08,.45,{bot:1}); R(B,'k',STEEL,cx-.025,q.y,cx+.025,y1,.1); [-.28,.28].forEach(function(s){ B.put('fac_chair',cx+s*q.w,0,-.04,PI,.72); }); }
    } });
  if(o.cafe&&!o.graphic) interior(B,o,r,D0);
  if(o.graphic){ /* 끝 문 위 작은 차양 */ sub(B,o,0,D0); B.stage('06_detail'); [x0+1,w/2-1].forEach(function(px){ B.box('k',STEEL,px,2.55,-.25,1.6,.1,.5,{bot:1}); R(B,'e',0xffdca0,px-.2,2.5,px+.2,2.55,-.2); }); }
  /* 옆·뒤 벽 */
  var len=d-D0;
  [[w/2,D0+len/2,-H2,len],[-w/2,D0+len/2,H2,len],[0,d,PI,w]].forEach(function(s,si){ sub(B,o,s[0],s[1],s[2]); var L=s[3], hl=[], n=Math.max(2,Math.round(L/(si===2?5.5:4.8))), sw=L/n, fl, k;
    for(fl=0;fl<o.fl;fl++){ var y0=fl?K.FA1+K.FA2*(fl-1)+.7:1.1; for(k=0;k<n;k++){ if(r()<.18) continue; hl.push({x:-L/2+k*sw+.8,y:y0,w:sw-1.6,h:fl?1.8:Math.min(2.3,h-2.1)}); } }
    var door=null; if(si<2&&hl.length){ door=hl.shift(); door={x:door.x,y:0,w:1.2,h:2.3}; hl.unshift(door); }
    face(B,o,L,h,hl,r,false,true); hl.forEach(function(q){ if(q===door) door1(B,q.x,q.w,q.h,0x3a4a46); else steelWin(B,q,r,.16,{coarse:true,nosill:si===2}); });
    B.stage('06_detail');
    if(si<2){ /* 홈통·덕트 */ B.box('k',0x6a6e70,-L/2+.3,0,-.1,.14,h,.12,{no:'bd'}); B.box('k',0x6a6e70,L/2-.3,0,-.1,.14,h,.12,{no:'bd'});
      for(k=0;k<3;k++) B.put('fac_ac',r.r(-L/2+1.5,L/2-1.5),r.pick([.25,2.9,h-1.3]),-.22,0);
      if(si===(o.z%2<1?0:1)){ var ux=r.r(-L/4,L/4); B.tube('k',0x9aa0a4,[[ux,.9,-.05],[ux,.9,-.3],[ux,h+.6,-.3],[ux,h+.6,.6]],.22,4); B.box('k',0x80868a,ux,.4,-.25,.8,.8,.3); } } });
  /* 지붕 */
  roof(B,o,r,true,D0);
  /* 앞면 소품 */
  sub(B,o,0,D0); B.stage('06_detail');
  if(!o.graphic){
    B.box('k',0x5a6064,x0+.18,0,-.11,.13,h-.2,.11,{no:'bd'}); B.box('k',0x5a6064,w/2-.18,0,-.11,.13,h-.2,.11,{no:'bd'});
    for(i=0;i<nb;i+=2) if(r()<.7){ var lx=bx(i)+bw*.5; B.box('k',STEEL,lx,gTop+.22,-.2,.08,.06,.34,{bot:1}); B.cyl('k',STEEL,lx,gTop+.06,-.34,.17,.18,.06,6,{open:true}); B.box('e',0xffd590,lx,gTop+.02,-.34,.11,.07,.11,{bot:1,no:'t'}); }
    if(!o.cafe) B.put('fac_ac',bx(r.i(0,nb-1))+.6,gTop+.08,-.2,0);
  }
  /* 위층 철골 유리 상자 */
  if(box0>=0){ B.stage('05_remodel'); var fy2=K.FA1+K.FA2*(o.fl-2), ga=bx(box0)+.2, gb=bx(box0+boxN)-.2, gy=fy2+.15, gt=h-1.08, z=-.7;
    R(B,'m',0x2a2622,ga,gy,gb,gt,-.03);
    var nn=Math.round((gb-ga)/1.1), pw=(gb-ga)/nn; for(i=0;i<nn;i++){ R(B,r()<.55?'w':'g',r.pick([0x6a929a,0x587c86,0x7aa0a4]),ga+i*pw,gy,ga+(i+1)*pw,gt,z); R(B,'k',STEEL,ga+i*pw-.035,gy,ga+i*pw+.035,gt,z-.02); }
    R(B,'k',STEEL,gb-.04,gy,gb+.04,gt,z-.02); R(B,'k',STEEL,ga,gt-.7,gb,gt-.64,z-.025);
    sideQ(B,'g',0x567880,ga,gy,gt,z,-.02,false); sideQ(B,'g',0x567880,gb,gy,gt,z,-.02,true);
    B.box('k',STEEL,(ga+gb)/2,gy-.16,z/2,gb-ga+.14,.18,.75,{no:'b',bot:1}); B.box('k',STEEL,(ga+gb)/2,gt,z/2,gb-ga+.14,.12,.75,{no:'b',bot:1}); }
  /* 앞벽에 꽂힌 컨테이너 */
  if(cont>=0){ B.stage('05_remodel'); var cc=r.pick([0xc86a1e,0x2a6a7a,0xb03a2a,0xc8a020,0x2f5a3a]), ca=bx(cont)+.1, cb=ca+bw-.2, cy=K.FA1+.15, ct=cy+2.2;
    B.box('k',cc,(ca+cb)/2,cy,-.34,cb-ca,2.2,.72,{no:'b',bot:1,top:mul(cc,.7)});
    for(x=ca+.2;x<cb-.1;x+=.3) R(B,'k',mul(cc,.72),x,cy+.14,x+.13,ct-.14,-.715);
    B.box('k',STEEL,(ca+cb)/2,cy+.55,-.72,2,1.2,.08,{no:'b',bot:1}); R(B,r()<.6?'w':'g',0x5a808a,(ca+cb)/2-.9,cy+.65,(ca+cb)/2+.9,cy+1.65,-.775); R(B,'k',STEEL,(ca+cb)/2-.025,cy+.65,(ca+cb)/2+.025,cy+1.65,-.785);
    [ca+.06,cb-.06].forEach(function(px){ R(B,'k',STEEL,px-.06,cy,px+.06,ct,-.73); }); }
  /* 비스듬한 연두색 철골 */
  if(o.cafe&&!o.graphic&&!D0&&r()<.6){ B.stage('05_remodel'); var sx=side?w/2-1.2:x0+1.2, s=side?-1:1, top=Math.min(h-1.05,6.5);
    B.tube('k',LIME,[[sx,0,-.1],[sx+s*.9,2.1,-.3],[sx+s*top*.42,top,-.62]],.11,4); B.tube('k',LIME,[[sx+s*2.6,0,-.1],[sx+s*1.9,2.1,-.3],[sx+s*.5,top,-.62]],.11,4);
    B.tube('k',LIME,[[sx+s*.2,top,-.62],[sx+s*top*.42+s*.4,top,-.62]],.09,4); }
  /* 지붕 위 설비 */
  sub(B,o,0,0); B.stage('06_detail');
  if(o.roof!=='truss'){ /* 지붕 위에 얹힌 환풍기 */ var ry=o.roof==='saw'?.8:o.roof==='gable'?1.2:2.2; for(i=0;i<3;i++) B.put('fac_vent',r.r(x0+2,w/2-2),h+(o.roof==='saw'?r.r(.3,1):ry*.6),r.r(D0+3,d-3),0,1.2); }
  else { B.put('fac_unit',r.r(x0+4,0),h,d-3,0); B.put('fac_unit',r.r(2,w/2-4),h,d-3.4,0); for(i=0;i<3;i++) B.put('fac_vent',r.r(x0+2,w/2-2),h,r.r(D0+6,d-5),0); B.tube('k',0x9aa0a4,[[x0+4,h+.6,d-3],[0,h+.6,d-3],[0,h+.6,(D0+d)/2],[w/4,h+.6,(D0+d)/2]],.28,4); }
  if(o.id===CHIM) chimney(B,o,true);
  if(D0) yardFront(o,B,r,nb);
}
function chimney(B,o,near){ sub(B,o,0,0); B.stage('06_detail'); var x=o.w/2-2.2, z=o.d-2.4, top=o.h+10.5, c=0x6e3426, seg=near?10:5;
  B.cyl('m',c,x,o.h-.2,z,1.05,top-o.h+.2,.7,seg,{top:0x1c1614});
  if(!near) return; [o.h+3.5,o.h+7,top-.9].forEach(function(y){ var rr=1.05-.35*(y-o.h)/(top-o.h); B.cyl('k',0x2e2a28,x,y,z,rr+.05,.16,rr+.04,seg,{open:true}); }); B.cyl('m',0x4a2a22,x,top-.45,z,.82,.45,.86,seg,{top:0x141010}); B.tube('k',0x3a3a3a,[[x,o.h,z-1.15],[x,top-.5,z-.86]],.05,3); }
/* 앞마당: 가운데 6m 는 통로, 양옆은 데크 자리(충돌로 막힘) */
function yardFront(o,B,r,nb){ var w=o.w, h=o.h, x0=-w/2, i, x;
  sub(B,o,0,0); B.stage('05_remodel');
  U(B,'m',0x8a8274,-PASS,0,PASS,YARD,.015); for(x=.3;x<YARD;x+=.55) U(B,'m',0x6a6258,-PASS+.2,x,PASS-.2,x+.06,.02);
  [-1,1].forEach(function(s){ var a=s<0?x0:PASS, b=s<0?-PASS:w/2, c=(a+b)/2, L=b-a;
    B.box('m',0x8a6440,c,0,(YARD+.1)/2,L,.14,YARD-.1); for(x=.6;x<YARD;x+=.5) U(B,'m',0x6a4a2c,a,x,b,x+.04,.145);
    /* 앞쪽 낮은 화분 담 */ var n=Math.max(1,Math.floor(L/2.8)); for(i=0;i<n;i++) B.put('fac_planter',a+L*(i+.5)/n,.0,.22,0,1.25);
    var np=Math.max(1,Math.floor(L/5)); for(i=0;i<np;i++) B.put('fac_parasol',a+L*(i+.5)/np,.14,1.9+r.r(-.2,.2),r.r(-.3,.3),1,r.i(0,2));
    B.box('k',STEEL,s*(PASS+.02),0,YARD/2,.06,.9,YARD-.3,{no:'d'}); });
  /* 철골 대문: 이름 띠 보 */
  var y0=h-.98, lim=w*.3+.25;
  [x0+.12,-lim,lim,w/2-.12].forEach(function(px){ B.box('k',STEEL,px,0,.12,.16,h-.2,.16,{no:'d'}); });
  B.box('k',0x2e2a27,0,y0,.1,w*.6+.6,.76,.14,{bot:1});   /* 간판 글자 자리(y h−.98~h−.22) */
  B.box('k',STEEL,0,h-.22,.12,w-.1,.12,.18,{bot:1}); B.box('k',STEEL,0,y0-.12,.12,w-.1,.1,.14,{bot:1});
  [x0+.12,-lim,lim,w/2-.12].forEach(function(px){ B.tube('k',STEEL,[[px,h-.16,.12],[px,h-.16,YARD]],.06,3); });
  for(x=-PASS;x<=PASS;x+=2){ R(B,'k',STEEL,x-.008,y0-.5,x+.008,y0-.1,.1); B.box('e',0xffd590,x,y0-.62,.1,.12,.14,.12,{bot:1}); }
  /* 자갈 */ for(i=0;i<6;i++){ x=r.r(-PASS+.15,PASS-.3); var z=r.r(.1,YARD-.2); U(B,'m',r.pick([0xa8a092,0x6a6458,0xbab2a4]),x,z,x+r.r(.07,.16),z+r.r(.06,.13),.025); }
}
/* 멀리서: 80삼각형 이하 */
function far(o,B,D0){ var w=o.w, h=o.h, d=o.d, x0=-w/2, c=skinCol(o), rc=roofCol(o), f, i, r=SS.rng('far'+o.id);
  sub(B,o,0,0); B.stage('01_mass'); B.box(skinSlot(o),c,0,0,(D0+d)/2,w,h,d-D0,{no:'t'});
  B.stage('04_openings');
  if(!o.graphic) for(f=0;f<o.fl;f++){ var y=f?K.FA1+K.FA2*(f-1)+.7:(o.cafe?.1:1.1), t=f?y+1.9:Math.min(3.4,h-1.2); R(B,o.cafe&&!f?'e':'g',o.cafe&&!f?0x6a5438:0x354a54,x0+.8,y,-w/10,t,D0-.03); R(B,r()<.6?'w':'g',0x354a54,w/10-1,y,w/2-.8,t,D0-.03); }
  if(D0){ R(B,'k',0x2e2a27,-w*.3,h-.98,w*.3,h-.22,0); }
  B.stage('02_roof'); var n, tw, a, b, rise;
  if(o.roof==='saw'){ var ns=Math.sin(o.yaw)>0?-1:1; n=3; tw=w/n; rise=2.2;
    for(i=0;i<n;i++){ a=x0+i*tw; b=a+tw; var hx=ns>0?b:a;
      if(ns>0) B.quad('k',rc,[a,h,D0],[a,h,d],[b,h+rise,d],[b,h+rise,D0]); else B.quad('k',rc,[b,h,d],[b,h,D0],[a,h+rise,D0],[a,h+rise,d]);
      B.tri(skinSlot(o),c,[b,h,D0],[a,h,D0],[hx,h+rise,D0]); B.tri(skinSlot(o),c,[a,h,d],[b,h,d],[hx,h+rise,d]); sideQ(B,r()<.4?'w':'g',0x6a8a96,hx,h,h+rise,D0,d,ns>0); } }
  else if(o.roof==='gable'||o.roof==='vault'){ var m=w>30?2:1, gw=w/m, g;
    for(g=0;g<m;g++){ a=x0+g*gw; rise=Math.min(3.3,gw*.17); var P=o.roof==='vault'?[[a,h],[a+gw*.2,h+rise*.75],[a+gw*.5,h+rise],[a+gw*.8,h+rise*.75],[a+gw,h]]:[[a,h],[a+gw/2,h+rise],[a+gw,h]];
      for(i=0;i+1<P.length;i++){ var p=P[i], q=P[i+1]; B.quad('k',rc,[p[0],p[1],D0],[p[0],p[1],d],[q[0],q[1],d],[q[0],q[1],D0]); B.tri(skinSlot(o),c,[p[0],p[1],D0],[q[0],q[1],D0],[a+gw/2,h,D0]); B.tri(skinSlot(o),c,[q[0],q[1],d],[p[0],p[1],d],[a+gw/2,h,d]); } } }
  else { U(B,'m',0x6e6c68,x0,D0,w/2,d,h); R(B,'k',0x8a3428,x0+1,h+1.4,w/2-1,h+1.65,D0+.5); for(i=0;i<=4;i++){ var x=x0+1+(w-2)*i/4; R(B,'k',0x8a3428,x-.08,h,x+.08,h+1.4,D0+.5); } }
  if(o.id===CHIM) chimney(B,o,false);
}

/* ───────── 지식산업센터 타워 ───────── */
var TS=[ /* 유리색들, 층 사이 띠색, 띠 높이, 세로살 색, 층 띠 슬롯, 지붕 */
  {gl:[0x4a86b8,0x3f78aa,0x5694c4,0x447eb0],sp:0x274a6a,sh:.38,mu:0xbcd0dc,cap:0x2a4a66},
  {gl:[0x243038,0x1e282f,0x2c3a42,0x222c34],sp:0x121518,sh:.42,mu:0x6a5a44,cap:0x17191c},
  {gl:[0x3c5866,0x46626e,0x34505c,0x40606a],sp:0xaab0b4,sh:.95,mu:0xc2c8cc,cap:0x8e9498},
  {gl:[0x4a6872,0x56747c,0x42606a,0x50707a],sp:0x8a9494,sh:.32,mu:0xdcdcd4,cap:0xc4c4bc}];
/* 지금 잡은 면(폭 L)의 y0~top 유리·띠 */
function curtain(B,L,y0,y1,S,style,r){ var n=Math.max(4,Math.round(L/2.4)), cw=L/n, x0=-L/2, y, i;
  B.stage('03_skin');
  for(y=y0;y<y1-.4;y+=K.F2){ var t=Math.min(y1,y+K.F2), g0=y+S.sh;
    R(B,style===2?'k':'m',S.sp,x0,y,L/2,Math.min(g0,t),0);
    if(g0>=t) continue;
    var run=0, key=null, a; var flush=function(e){ if(key) R(B,key[0],key[1],x0+run*cw,g0,x0+e*cw,t,0); };
    for(i=0;i<n;i++){ if(!key||r()<.3){ flush(i); run=i; key=[r()<.27?'w':'g',r.pick(S.gl)]; } } flush(n); } }
function towerFace(B,o,L,front,r){ var S=TS[o.style], h=o.h, y0=3.8, top=h-3.5, x0=-L/2, i, x, n;
  curtain(B,L,y0,top,S,o.style,r);
  B.stage('03_skin');
  if(o.style===0){ n=Math.round(L/2.4); for(i=0;i<=n;i++) R(B,'k',S.mu,Math.max(x0,x0+L*i/n-.04),y0,Math.min(L/2,x0+L*i/n+.04),top,-.03); }
  else if(o.style===1){ for(x=y0+K.F2*3;x<top-1;x+=K.F2*3) B.box('k',S.mu,0,x,-.08,L+.16,.18,.16,{no:'b',bot:1}); n=Math.round(L/4.8); for(i=1;i<n;i++) R(B,'k',0x3a4046,x0+L*i/n-.03,y0,x0+L*i/n+.03,top,-.03); }
  else if(o.style===2){ n=Math.round(L/4.8); for(i=0;i<=n;i++){ x=x0+L*i/n; x=Math.max(x0+.2,Math.min(L/2-.2,x)); B.box('k',S.mu,x,y0,-.1,.4,top-y0,.2,{no:'bd'}); } n*=2; for(i=1;i<n;i+=2) R(B,'k',0x7a8084,x0+L*i/n-.04,y0,x0+L*i/n+.04,top,-.03); }
  else { n=Math.round(L/2); for(i=0;i<=n;i++){ x=x0+L*i/n; x=Math.max(x0+.08,Math.min(L/2-.08,x)); B.box('m',S.mu,x,y0,-.17,.14,top-y0+(i%3?0:.5),.34,{no:'bd'}); } }
  /* 위 띠(앞면은 이름 자리로 평평) */
  B.stage('01_mass'); R(B,o.style===2?'k':'m',S.cap,x0,top,L/2,h,0);
  B.stage('06_detail'); B.box('k',S.mu,0,h-.3,-.06,L+.12,.3,.12,{no:'bd'});
  if(!front) R(B,'k',S.mu,x0,top+.02,L/2,top+.14,-.02);
}
function lobby(B,o,w,r){ var S=TS[o.style], x0=-w/2, i, x, Z=2, n;
  /* 들여 넣은 로비 */
  sub(B,o,0,Z); B.stage('01_mass'); R(B,'m',0x4a4844,x0,0,w/2,3.8,.02);
  B.stage('04_openings'); n=Math.round(w/2.4); var cw=w/n, pk=o.style%2?1:n-2;
  for(i=0;i<n;i++){ if(i===pk) continue; R(B,r()<.65?'w':'g',r.pick([0x7a8a86,0x8a948c,0x6a7c80]),x0+i*cw+.05,.1,x0+(i+1)*cw-.05,3.3,0); R(B,'k',STEEL,x0+i*cw-.04,0,x0+i*cw+.04,3.35,-.02); }
  R(B,'k',STEEL,x0,2.5,x0+pk*cw,2.58,-.03); R(B,'k',STEEL,x0+(pk+1)*cw,2.5,w/2,2.58,-.03);
  /* 주차장 입구 */
  var px=x0+pk*cw; R(B,'m',0x0e0e10,px,0,px+cw,2.7,-.01); B.box('k',0xd8b020,px+cw/2,2.7,-.1,cw+.3,.34,.14,{bot:1}); for(x=px+.1;x<px+cw-.2;x+=.45) R(B,'k',0x222222,x,2.72,x+.18,3.02,-.175);
  R(B,'e',0x50e070,px+cw/2-.28,2.3,px+cw/2+.28,2.5,-.03); B.box('k',0xd8d8d0,px+.1,0,-.3,.16,1,.16); B.box('k',0xc83a2a,px+cw*.45,.88,-.3,cw*.8,.09,.06,{bot:1});
  /* 현관 */
  var dx=x0+(Math.floor(n/2)+.5)*cw; R(B,'e',0xfff0c8,dx-1,3.0,dx+1,3.1,-.05); [-1,0,1].forEach(function(s){ R(B,'k',0xc8ccd0,dx+s*.9-.04,0,dx+s*.9+.04,2.5,-.05); });
  /* 캐노피·기둥·낮은 조경 */
  sub(B,o,0,0); B.stage('05_remodel');
  U(B,'m',0x9a968c,x0,0,w/2,Z,.015);
  B.quad('m',0xb8b2a4,[x0,3.8,0],[w/2,3.8,0],[w/2,3.8,Z],[x0,3.8,Z]);
  B.box('k',o.style===3?0xdcdcd4:STEEL2,0,3.5,-.35,w+.2,.34,.8,{bot:1});
  for(x=x0+2;x<w/2;x+=4) R(B,'e',0xffdca0,x-.5,3.78,x+.5,3.8,.7);
  towerCols(w).forEach(function(cx){ B.cyl('k',0xc0c4c6,cx,0,.45,.26,3.8,.26,8,{open:true}); });
  B.stage('06_detail'); var cols=towerCols(w); for(i=0;i+1<cols.length;i++) if(i%2===0){ var m=(cols[i]+cols[i+1])/2; B.box('m',0x77746c,m,0,.32,2.4,.36,.5); [-.7,0,.7].forEach(function(s,j){ B.cyl('m',[0x4a6a30,0x8a8a34,0x5a7a34][j],m+s,.34,.32,.3,.4+j%2*.2,.04,6,{open:true}); }); }
  /* 옆 기둥면 */
}
function towerCols(w){ var n=Math.max(2,Math.round((w-1)/5.4)), o=[], i; for(i=0;i<=n;i++) o.push(-w/2+.4+(w-.8)*i/n); return o; }
function rooftop(B,o,r){ var S=TS[o.style], w=o.w, d=o.d, h=o.h; sub(B,o,0,0); B.stage('02_roof');
  U(B,'m',0x5e5c58,-w/2,0,w/2,d,h-.3);
  /* 난간 안쪽 */ R(B,'m',S.cap,-w/2,h-.3,w/2,h,d-.001);
  var px=r.r(-w/5,w/5); B.box('m',0x8a8a84,px,h-.3,d*.58,w*.34,3,d*.42); B.box('k',S.mu,px,h+2.7,d*.58,w*.34+.3,.2,d*.42+.3);
  B.stage('06_detail'); [[-w*.36,d*.28],[w*.36,d*.3],[-w*.34,d*.72]].forEach(function(p){ B.put('fac_unit',p[0],h-.3,p[1],0,1.3); }); for(var i=0;i<4;i++) B.put('fac_vent',r.r(-w/2+1.5,w/2-1.5),h-.3,r.r(1.5,d*.3),0,1.4);
  B.tube('k',0x8a9094,[[-w*.36,h+.5,d*.28],[-w*.36,h+.5,d*.72],[px,h+.5,d*.72]],.3,4);
  B.cyl('k',0xc8c8c4,px+w*.1,h+2.9,d*.58,.09,4.5,.04,5); B.box('e',0xff5040,px+w*.1,h+7.4,d*.58,.22,.22,.22);
  B.cyl('k',0xc8c8c4,px-w*.1,h+2.9,d*.58,.07,2.4,.03,5); }
function towerFar(o,B){ var S=TS[o.style], w=o.w, d=o.d, h=o.h, r=SS.rng('tfar'+o.id), top=h-3.5, i, x, y;
  var faces=[[0,0,0,w],[w/2,d/2,-H2,d],[-w/2,d/2,H2,d],[0,d,PI,w]];
  faces.forEach(function(f,fi){ sub(B,o,f[0],f[1],f[2]); var L=f[3], x0=-L/2;
    B.stage('01_mass'); R(B,'g',S.gl[fi%4],x0,0,L/2,top,0); R(B,'m',S.cap,x0,top,L/2,h,0);
    B.stage('03_skin');
    if(o.style===3){ var n=fi===0?9:5; for(i=0;i<=n;i++){ x=x0+(L-.3)*i/n; R(B,'m',S.mu,x,3.8,x+.3,top,-.05); } }
    else { var nb=o.style===2?7:4; for(i=0;i<nb;i++){ y=3.8+(top-3.8)*i/nb; R(B,o.style===2?'k':'m',S.sp,x0,y,L/2,y+(o.style===2?1.5:.7),-.04); } if(o.style===2) for(i=0;i<=3;i++){ x=x0+(L-.5)*i/3; R(B,'k',S.mu,x,3.8,x+.5,top,-.07); } else if(o.style===0) for(i=1;i<4;i++){ x=x0+L*i/4; R(B,'k',S.mu,x-.1,3.8,x+.1,top,-.07); } }
    var k; for(k=0;k<4;k++){ var a=x0+r()*(L-6), b=4+r()*(top-8); R(B,'w',S.gl[0],a,b,a+2.4+r()*3,b+1.6,-.09); } });
  sub(B,o,0,0); B.stage('02_roof'); U(B,'m',0x5e5c58,-w/2,0,w/2,d,h); B.box('m',0x8a8a84,0,h,d*.55,w*.34,2.8,d*.42); }
function tower(o,B,near){ var r=SS.rng('tw'+o.id), w=o.w, d=o.d, h=o.h;
  if(!near){ towerFar(o,B); return; }
  lobby(B,o,w,r);
  sub(B,o,0,0); towerFace(B,o,w,true,r);
  [[w/2,d/2,-H2,d],[-w/2,d/2,H2,d],[0,d,PI,w]].forEach(function(f){ sub(B,o,f[0],f[1],f[2]); towerFace(B,o,f[3],false,r); var L=f[3]; B.stage('01_mass'); R(B,'m',0x6a6862,-L/2,0,L/2,3.8,0); B.stage('04_openings');
    var x; if(f[2]===PI) for(x=-L/2+1;x<L/2-2;x+=3.2) R(B,r()<.4?'w':'g',0x4a5e66,x,1,x+2.2,3,-.02); });
  /* 옆 로비 구간 앞쪽: 옆벽이 앞면까지 닫히게 둔다 */
  rooftop(B,o,r); }

/* ───────── 아파트 ───────── */
var AP=[{base:0xc9c4b8,band:0x7a9a6a,core:0x5e7a62},{base:0xcfc6b6,band:0xc07a4a,core:0x8a5a42},{base:0xc4c6c8,band:0x4a76a0,core:0x40607e}];
function apt(o,B,near){ var r=SS.rng('ap'+o.id), A=AP[o.style%3], w=o.w, d=o.d, h=o.h, x0=-w/2, i, x, f, y, nf=o.fl, core=3, uw=(w-core*2)/4;
  /* 세대 4 + 세로 코어 2 */
  var segs=[], cores=[], u=x0; for(i=0;i<4;i++){ segs.push([u,u+uw]); u+=uw; if(i===0||i===2){ cores.push([u,u+core]); u+=core; } }
  sub(B,o,0,0); B.stage('01_mass');
  if(!near){ B.box('m',A.base,0,0,d/2,w,h,d,{top:0x6e6c68});
    cores.forEach(function(c){ R(B,'m',A.core,c[0],0,c[1],h,-.05); B.box('m',A.core,(c[0]+c[1])/2,h,d/2,c[1]-c[0],3,d*.55); });
    B.stage('03_skin'); segs.forEach(function(s){ for(i=0;i<7;i++){ y=3.8+(h-5)*i/7; R(B,r()<.3?'w':'g',0x3e5460,s[0]+.6,y+.8,s[1]-.6,y+2.6,-.06); } });
    R(B,'m',A.band,x0,h-1.2,w/2,h-.4,-.08); R(B,'m',A.band,x0,3.8,w/2,5,-.08); return; }
  /* 앞면 */
  R(B,'m',A.base,x0,3.8,w/2,h,0); R(B,'m',0x77726a,x0,0,w/2,3.8,0);
  B.stage('04_openings');
  for(f=1;f<nf;f++){ y=3.8+K.F2*(f-1); segs.forEach(function(s){ var a=s[0]+.45, b=s[1]-.45, m=a+(b-a)*r.r(.45,.62); R(B,r()<.3?'w':'g',r.pick([0x40565f,0x4a626a,0x384c56]),a,y+.35,m-.06,y+2.45,-.02); R(B,r()<.3?'w':'g',r.pick([0x40565f,0x4a626a,0x384c56]),m+.06,y+.35,b,y+2.45,-.02); }); }
  B.stage('05_remodel');
  for(f=1;f<nf;f++){ y=3.8+K.F2*(f-1); segs.forEach(function(s){ var a=s[0]+.25, b=s[1]-.25; R(B,'m',f%7===3?A.band:0xdcd8ce,a,y,b,y+.3,-.5); U(B,'m',0x8a867e,a,-.5,b,0,y+.3); R(B,'k',0x6a7276,a,y+1.12,b,y+1.2,-.5); }); }
  B.stage('03_skin');
  cores.forEach(function(c){ var m=(c[0]+c[1])/2; R(B,'m',A.core,c[0],0,c[1],h,-.54); sideQ(B,'m',A.core,c[0],0,h,-.54,0,false); sideQ(B,'m',A.core,c[1],0,h,-.54,0,true); for(f=1;f<nf;f++){ y=3.8+K.F2*(f-1); R(B,f%5===0?'w':'g',0x43565e,m-.45,y+1,m+.45,y+2,-.56); } });
  R(B,'m',A.band,x0,h-.9,w/2,h-.3,-.56);
  /* 동 현관 */
  B.stage('04_openings'); cores.forEach(function(c){ var m=(c[0]+c[1])/2; R(B,'w',0x8a9690,m-.9,0,m+.9,2.5,-.56); R(B,'k',STEEL,m-.03,0,m+.03,2.5,-.57); B.box('k',0xe0dcd0,m,2.7,-.62,2.4,.2,.55,{bot:1}); });
  B.stage('06_detail'); segs.forEach(function(s){ var a=s[0]+.6, b=s[1]-.6; R(B,'g',0x4a626a,a,.8,a+1.6,2.6,-.02); R(B,'g',0x4a626a,b-1.6,.8,b,2.6,-.02); B.box('m',0x6a7a44,(s[0]+s[1])/2,0,-.14,uw-.6,.5,.28,{no:'bd'}); });
  /* 옆면: 띠·작은 창·동 번호 자리 */
  [[w/2,d/2,-H2],[-w/2,d/2,H2]].forEach(function(s){ sub(B,o,s[0],s[1],s[2]); B.stage('01_mass'); R(B,'m',A.base,-d/2,0,d/2,h,0);
    B.stage('03_skin'); R(B,'m',A.core,-d/2,0,-d/2+2.2,h,-.03); R(B,'m',A.band,-d/2,3.8,d/2,5.2,-.05); R(B,'m',A.band,-d/2,h-.9,d/2,h-.3,-.05);
    R(B,'m',0xe8e4da,-2.4,h-7,3.4,h-2.2,-.04);   /* 동 번호 자리 */
    for(f=2;f<nf;f+=1){ y=3.8+K.F2*(f-1); if(y<h-8) R(B,r()<.25?'w':'g',0x43565e,1.6,y+1,3,y+2.1,-.02); } });
  /* 뒷면 */
  sub(B,o,0,d,PI); B.stage('01_mass'); R(B,'m',A.base,x0,0,w/2,h,0); B.stage('04_openings');
  for(f=1;f<nf;f++){ y=3.8+K.F2*(f-1); for(i=0;i<8;i++){ x=x0+w*(i+.5)/8; R(B,r()<.28?'w':'g',0x43565e,x-1.2,y+.9,x+1.2,y+2.2,-.02); } R(B,'m',0xa8a49a,x0,y-.05,w/2,y+.1,-.03); }
  /* 옥상 */
  sub(B,o,0,0); B.stage('02_roof'); U(B,'m',0x6e6c68,x0,0,w/2,d,h);
  [[x0,0,w/2,0],[x0,d,w/2,d]].forEach(function(p){ B.box('m',A.base,0,h,p[1]+(p[1]?-.15:.15),w,.7,.3,{no:'d'}); }); [x0+.15,w/2-.15].forEach(function(px){ B.box('m',A.base,px,h,d/2,.3,.7,d-.6,{no:'d'}); });
  cores.forEach(function(c){ var m=(c[0]+c[1])/2; B.box('m',A.core,m,h,d*.55,core+.6,3,d*.6); B.box('m',0xe0dcd0,m,h+3,d*.55,core+1.1,.3,d*.6+.5); B.cyl('k',0xc8c8c4,m,h+3.3,d*.55,.06,2.6,.03,4); B.box('e',0xff5040,m,h+5.9,d*.55,.18,.18,.18); });
  B.stage('06_detail'); for(i=0;i<5;i++) B.put('fac_vent',x0+w*(i+.5)/5,h,d*.25,0,1.3); B.put('fac_unit',0,h,d*.6,0,1.2);
}

/* 가게 문 자리(ss_shops): 카페 공장은 가운데 큰 개구부의 한가운데(기둥 앞이 아니게) */
var prevDoor=SS.doorU;
SS.doorU=function(o){ if(o.kind==='factory'&&o.cafe&&!o.graphic){ var nb=Math.max(4,Math.round((o.w-.8)/4.4)), bw=(o.w-.8)/nb; return -o.w/2+.4+(Math.floor(nb/2)+.5)*bw; } return prevDoor?prevDoor(o):0; };
SS.module('factories',{
  units:UNITS,
  build:function(o,B,near){ (o.kind==='factory'?factory:o.kind==='apt'?apt:tower)(o,B,near); },
  solids:function(o,COL){
    if(o.kind==='tower'){ SS.solidLot(o,2,o.d); towerCols(o.w).forEach(function(x){ var p=SS.w(o,x,.45); COL.circle(p[0],p[1],.3); }); return; }
    var D0=yard(o);
    if(D0){ SS.solidLot(o,D0,o.d); SS.solidLot(o,0,D0,-o.w/2,-PASS); SS.solidLot(o,0,D0,PASS,o.w/2); return; }
    SS.solidLot(o); }
});
})();
