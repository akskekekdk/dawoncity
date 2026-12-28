/* carsolid.js — 🚧 내가 모는 차·오토바이·자전거는 다른 차를 절대 뚫고 지나가지 못한다.
 *  승용차·버스·셔틀·자전거·킥보드를 실제 차체 크기의 '방향 있는 상자'로 보고, 겹치면 파고든 쪽이 되밀리고 그 방향 속력을 잃는다.
 *  다른 모듈이 차를 다 옮긴 뒤(맨 나중)에 돈다. traffic.js 의 원 두 개짜리 옛 충돌은 이 모듈이 있으면 쉰다.
 *  window.CARSOLID: {hits, max, ahead(x,z,h,front,half) → 내 차까지 남은 거리}
 */
(function(){
'use strict';
if(!window.G3||!window.COL) return;
var CS=window.CARSOLID={hits:0,mine:0,max:0,extra:[]}, cd=0, tcd=0, COLR=window.COL;
/* 반폭·반길이·밀리는 정도 */
var DIM={car:[.75,1.45,.22],bike:[.3,.8,.8],kick:[.3,.56,.85],bus:[1.05,2.66,0],shuttle:[1.13,3.06,0]};
function clamp(v,a,b){ return v<a?a:v>b?b:v; }
function gh(x,z){ return window.GH?GH(x,z):0; }
/* 상자 둘이 겹친 깊이와 나→상대 방향. 안 겹치면 null */
function sat(a,b){ var dx=b.x-a.x, dz=b.z-a.z, best=1e9, nx=0, nz=0, ax=[[a.s,a.c],[a.c,-a.s],[b.s,b.c],[b.c,-b.s]]; for(var i=0;i<4;i++){ var X=ax[i][0], Z=ax[i][1], d=dx*X+dz*Z, ra=a.l*Math.abs(a.s*X+a.c*Z)+a.w*Math.abs(a.c*X-a.s*Z), rb=b.l*Math.abs(b.s*X+b.c*Z)+b.w*Math.abs(b.c*X-b.s*Z), o=ra+rb-Math.abs(d); if(o<=0) return null; if(o<best-1e-4){ best=o; var g=d<0?-1:1; nx=X*g; nz=Z*g; } } return [best,nx,nz]; }
CS.sat=sat;
function box(x,z,h,w,l){ return {x:x,z:z,s:Math.sin(h),c:Math.cos(h),w:w,l:l}; }
function meNow(){ var C=window.CAR; if(C&&C.driving){ var two=C.kind&&C.kind!=='car'; return {o:C,w:C.CW||(two?.32:.56),l:C.CL||(two?.85:1.12),r:C.RAD||.5,own:1}; } var R=window.TRAFFIC&&TRAFFIC.ride&&TRAFFIC.ride(); if(R) return {o:R,w:.3,l:R.type==='bike'?.8:.56,r:.36}; return null; }
CS.me=meNow;
/* 버스 앞쪽에 내 차가 있으면 남은 거리 */
CS.ahead=function(x,z,h,front,half){ var M=meNow(); if(!M) return Infinity; var dx=M.o.x-x, dz=M.o.z-z; if(dx>16||dx<-16||dz>16||dz<-16) return Infinity; var s=Math.sin(h), c=Math.cos(h), f=dx*s+dz*c, l=Math.abs(dx*c-dz*s), ch=Math.abs(Math.cos(M.o.h-h)), sh=Math.abs(Math.sin(M.o.h-h)); if(f<=0||l>half+M.w*ch+M.l*sh+.15) return Infinity; return Math.max(0,f-front-M.l*ch-M.w*sh); };
/* 앞 거리로 낼 수 있는 속력 */
CS.limit=function(x,z,h,front,half){ var g=CS.ahead(x,z,h,front,half); return g===Infinity?g:g<.5?0:Math.sqrt(2*3.2*(g-.5)); };
function free(x,z,r,px,pz){ var q=COLR.resolve(x,z,r); return COLR.inWater(q[0],q[1])?[px,pz]:q; }
function list(M){ var L=[], x=M.o.x, z=M.o.z, i, v; function near(a,b){ return Math.abs(a-x)<6&&Math.abs(b-z)<6; }
  var V=window.TRAFFIC&&TRAFFIC.V||[]; for(i=0;i<V.length;i++){ v=V[i]; if(v.taken||v.ridden||v.type==='car'&&v.hiddenCar||!v.mesh.g.visible||!near(v.x,v.z)) continue; L.push({k:v.type,v:v,vs:v.speed||0}); }
  var B=window.BUS&&BUS.buses||[]; for(i=0;i<B.length;i++){ v=B[i]; if(!v.rider&&!v.off&&v.x!=null&&near(v.x,v.z)) L.push({k:'bus',v:v,vs:v.v||0}); }
  CS.extra.forEach(function(e){ var p=e(); if(p&&near(p.x,p.z)) L.push({k:'shuttle',v:p,vs:p.v||0}); });
  /* 내가 오토바이를 몰 때 세워 둔 내 승용차 */ var C0=window.CAR0; if(C0&&C0!==M.o&&!C0.driving&&near(C0.x,C0.z)) L.push({k:'my',v:C0,vs:0}); DIM.my=[C0?C0.HW:.52,C0?C0.HD:.82,0]; return L; }
function step(dt){ var M=meNow(); if(!M) return; var o=M.o, L=list(M); if(!L.length) return; var x0=o.x, z0=o.z, auto=window.AVM&&AVM.auto, hit=0;
  for(var it=0;it<5;it++){ var any=false; for(var i=0;i<L.length;i++){ var e=L[i], v=e.v, D=DIM[e.k], q=sat(box(o.x,o.z,o.h,M.w,M.l),box(v.x,v.z,v.h,D[0],D[1])); if(!q) continue; any=true; var dp=q[0], nx=q[1], nz=q[2]; if(it===0) CS.max=Math.max(CS.max,dp);
      var hn=Math.sin(o.h)*nx+Math.cos(o.h)*nz, vn=(Math.sin(v.h)*nx+Math.cos(v.h)*nz)*e.vs, a=Math.max(0,hn*o.speed), b=Math.max(0,-vn), rel=a+b;
      /* 파고든 쪽이 되밀린다. 가벼운 상대일수록 상대가 더 밀린다 */ var mine=rel<.05?.5:a/rel; mine=mine*(1-D[2]); if(D[2]===0) mine=1; else if(b>a) mine=Math.min(mine,.25); if(auto) mine=0; if(it>1&&D[2]>0) mine=it===2?0:it===3?1:.5; dp+=.004;
      if(mine<1&&D[2]>0){ var px=v.x, pz=v.z, r=free(v.x+nx*dp*(1-mine),v.z+nz*dp*(1-mine),e.k==='car'?.6:.35,px,pz); v.x=r[0]; v.z=r[1]; if(v.route&&!v.parked){ v.ox=(v.ox||0)+v.x-px; v.oz=(v.oz||0)+v.z-pz; } if(v.mesh){ v.mesh.g.position.x=v.x; v.mesh.g.position.z=v.z; } }
      if(mine>0){ var t=free(o.x-nx*dp*mine,o.z-nz*dp*mine,M.r,o.x,o.z); o.x=t[0]; o.z=t[1]; }
      if(it===0){ hit=1; /* 부딪힌 방향 속력을 잃고 아주 조금 튕긴다 */ var lim=Math.max(0,vn); if(a>lim&&Math.abs(hn)>.3){ var keep=D[2]>.5?.55:0, ns=lim/hn+(o.speed-lim/hn)*keep; if(keep===0&&a-lim>1.5) ns-=Math.sign(o.speed)*Math.min(.9,(a-lim)*.13); o.speed=ns; } else if(rel>.2) o.speed*=Math.max(0,1-1.5*dt);
        if(v.stopT!==undefined||v.mesh){ v.stopT=Math.max(v.stopT||0,rel>2?1.4:.6); if(b>0) v.speed=0; } else if(e.k==='bus'&&b>0) v.v=0;
        if(rel>1.2&&cd<=0){ cd=.5; CS.hits++; /* 내가 들이받은 것만 따로 센다(뒤에서 받힌 것은 내 잘못이 아니다) */ if(a>b*.8) CS.mine++; CS.last={k:e.k,a:+a.toFixed(1),b:+b.toFixed(1),f:+((v.x-o.x)*Math.sin(o.h)+(v.z-o.z)*Math.cos(o.h)).toFixed(1),r:+((v.z-o.z)*Math.sin(o.h)-(v.x-o.x)*Math.cos(o.h)).toFixed(1)}; if(window.FPV&&FPV.on&&FPV.jolt&&a<1) FPV.jolt(.5); if(TRAFFIC.crash) TRAFFIC.crash(rel); if(tcd<=0&&window.showToast){ tcd=2.5; showToast(e.k==='bus'||e.k==='shuttle'?'💥 쾅! 버스와 부딪혔어요':e.k==='car'||e.k==='my'?'💥 쾅! 차끼리 부딪혔어요':'💥 쿵! 부딪혔어요'); } } } } if(!any) break; }
  /* 그래도 벽과 차 사이에 끼면 직전 자리로 */ var still=!auto&&L.some(function(e){ var D=DIM[e.k], q=sat(box(o.x,o.z,o.h,M.w,M.l),box(e.v.x,e.v.z,e.v.h,D[0],D[1])); return q&&q[0]>.12; }); if(still&&CS._p&&CS._p.o===o&&Math.hypot(CS._p.x-x0,CS._p.z-z0)<2){ o.x=CS._p.x; o.z=CS._p.z; if(!hit||Math.abs(o.speed)<2) o.h=CS._p.h; o.speed*=.3; }
  if(o.x!==x0||o.z!==z0){ var rt=o._root||o.root; if(rt&&rt.position){ rt.position.x=o.x; rt.position.z=o.z; rt.rotation.y=o.h; } var S=G3.state(); [S.P,S.M3,S.D3].forEach(function(p){ if(p&&p.seat&&Math.hypot(p.px-x0,p.pz-z0)<4){ p.px+=o.x-x0; p.pz+=o.z-z0; p.seat.x+=o.x-x0; p.seat.z+=o.z-z0; } }); } if(!still) CS._p={o:o,x:o.x,z:o.z,h:o.h}; }
/* 벽·난간·나무: 차 가운데 원만으로는 보닛이 벽에 파고든다 → 앞뒤 끝도 막는다 */
function moveTo(o,x,z){ var dx=x-o.x, dz=z-o.z, x0=o.x, z0=o.z; o.x=x; o.z=z; var rt=o._root||o.root; if(rt&&rt.position){ rt.position.x=x; rt.position.z=z; } var S=G3.state(); [S.P,S.M3,S.D3].forEach(function(p){ if(p&&p.seat&&Math.hypot(p.px-x0,p.pz-z0)<4){ p.px+=dx; p.pz+=dz; p.seat.x+=dx; p.seat.z+=dz; } }); }
/* 마주 선 버스가 내 차를 옆으로 비켜 세운다. 벽·물에 막히면 false */ CS.nudge=function(dx,dz){ var M=meNow(); if(!M) return false; var o=M.o, x=o.x+dx, z=o.z+dz, q=COLR.resolve(x,z,M.r+.12); if(COLR.inWater(x,z)||Math.abs(q[0]-x)+Math.abs(q[1]-z)>.02) return false; moveTo(o,x,z); return true; };
CS.nose=function(){ var C=window.CAR; if(!C||!C.driving||C.kind&&C.kind!=='car'||window.AVM&&AVM.auto) return; var x=C.x, z=C.z, s=Math.sin(C.h), c=Math.cos(C.h), L=.42, r=.42, px=0, pz=0; for(var it=0;it<4;it++){ var any=false; for(var k=-1;k<2;k++){ var ax=x+s*L*k, az=z+c*L*k, rr=k?r:(C.RAD||.555)-.01, q=COLR.resolve(ax,az,rr), dx=q[0]-ax, dz=q[1]-az; if(Math.abs(dx)+Math.abs(dz)<.004) continue; any=true; x+=dx; z+=dz; px+=dx; pz+=dz; } if(!any) break; }
  var l=Math.hypot(px,pz); if(l<.004){ CS._n=[C.x,C.z,C.h]; return; } if(any||l>.6||COLR.inWater(x,z)){ /* 양쪽에 끼면 직전 자리·방향으로 */ if(CS._n&&Math.hypot(CS._n[0]-C.x,CS._n[1]-C.z)<1.2){ C.h=CS._n[2]; moveTo(C,CS._n[0],CS._n[1]); C.speed*=.4; } return; }
  moveTo(C,x,z); var into=-(s*px+c*pz)/l*Math.sign(C.speed||1); if(into>.25){ var v=Math.abs(C.speed); C.speed*=1-Math.min(.95,into*into); if(v*into>2&&cd<=0){ cd=.5; if(TRAFFIC.crash) TRAFFIC.crash(v*into*.7); if(window.FPV&&FPV.on&&FPV.jolt) FPV.jolt(.4); } } CS.noseN=(CS.noseN||0)+1; };
/* 느린 기기에서 한 프레임을 여러 걸음으로 나눌 때, 걸음마다 불러 차를 뛰어넘지 않게 한다 */
CS.tick=function(dt){ if(CS.off||!meNow()) return; step(dt); CS.nose(); };
G3.register('carsolid',{build:function(){},update:function(dt,G){ dt=Math.min(dt||.016,.1); cd-=dt; tcd-=dt; if(CS.off||G&&G.state&&G.state().MODE!=='hub') return; step(dt); CS.nose(); }});
})();
