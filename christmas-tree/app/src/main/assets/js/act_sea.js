/* act_sea.js — 🌊 물 위 액티비티 묶음: 제트스키 슬라럼 · 카약 등불 따라 · 요트 바람 레이스 · 수상택시
 *  물길은 런타임에 COL.inWater 로 5m 격자 물 지도를 만들어(ACTCOL.initWater) 가장 알맞은 강·호수를 고른다. 배는 ACTCOL.waterMove 로만 움직여
 *  물 밖·교각·구조물에서 막히고 미끄러진다. 코스(게이트·부표·등불)는 빌드 시점에 ACTCOL.routeClear('water') 로 검사한다. (act_core.js 뒤에 로드) */
(function(){
'use strict';
if(!window.G3||!window.ACT||!window.ACTCOL) return;
var T=THREE, PI=Math.PI, ACT=window.ACT, AC=window.ACTCOL, COL=window.COL, clamp=ACT.clamp, wrap=ACT.wrap, M=ACT.M, bx=ACT.bx, cy=ACT.cy, sp=ACT.sp, cn=ACT.cn;
var WY=0.12, HUB=[0,40];
function GHf(x,z){ return window.GH?GH(x,z):0; }
function st(){ return G3.state(); }
function dirFromJoy(joy){ var mag=joy.active?Math.hypot(joy.dx,joy.dy):0; return {mag:mag,dx:mag>0.1?-joy.dx:0,dz:mag>0.1?-joy.dy:0}; }
var usedComp={};
/* ───────── 코스 고르기 ───────── */
var ridge=null;
function ridgeOf(){ if(ridge) return ridge; var w=AC.water; ridge={}; for(var k=0;k<w.W*w.H;k++){ if(!w.mask[k]) continue; var l=w.lab[k]; if(!ridge[l]||w.clr[k]>w.clr[ridge[l]]) ridge[l]=k; } return ridge; }
function nearWaterCell(x,z,comp,minClr,rad){ var w=AC.water; for(var dx=-rad;dx<=rad;dx+=w.C) for(var dz=-rad;dz<=rad;dz+=w.C){ var k=AC.wcell(x+dx,z+dz); if(k>=0&&w.mask[k]&&(!comp||w.lab[k]===comp)&&w.clr[k]>=minClr&&Math.hypot(dx,dz)<=rad) return k; } return -1; }
function bestWaterCell(x,z,comp,minClr,rad){ var w=AC.water, best=-1, bd=1e9; for(var dx=-rad;dx<=rad;dx+=w.C) for(var dz=-rad;dz<=rad;dz+=w.C){ var k=AC.wcell(x+dx,z+dz); if(k>=0&&w.mask[k]&&w.lab[k]===comp&&w.clr[k]>=minClr){ var d=Math.hypot(dx,dz); if(d<bd){ bd=d; best=k; } } } return best; }
/* opt:{minClr,minLen,maxLen,hint,piers:n}  → {comp,dock:{x,z,gh},spawn:[x,z],path:[[x,z]..],len} */
function pickCourse(o){ var w=AC.water; if(!w) return null; var R=ridgeOf(), hint=o.hint||HUB, cands=[];
  w.comps.slice(0,45).forEach(function(c){ var seed=R[c.id]; if(seed==null||w.clr[seed]<o.minClr) return; var sp0=AC.wpos(seed), p1=AC.waterPath(sp0[0],sp0[1],o.minClr,o.maxLen); if(!p1||p1.length<2) return; var e=p1[p1.length-1], p2=AC.waterPath(e[0],e[1],o.minClr,o.maxLen); if(!p2) return; var L=AC.pathLen(p2); if(L<o.minLen) return;
    var mid=p2[p2.length>>1]; cands.push({comp:c.id,path:p2,len:L,score:Math.hypot(mid[0]-hint[0],mid[1]-hint[1])-L*0.12+(usedComp[c.id]?350:0)}); });
  cands.sort(function(a,b){ return a.score-b.score; });
  for(var i=0;i<Math.min(8,cands.length);i++){ var c=cands[i], p=c.path, dockPts=[];
    var s=AC.findLand(p[0][0],p[0][1],{R:3,maxR:70,step:3,minB:[25,16,9],minRoad:2,pass:function(x,z){ return nearWaterCell(x,z,c.comp,o.minClr,20)>=0; }}); if(!s) continue;
    var wk=bestWaterCell(s.x,s.z,c.comp,o.minClr,40); if(wk<0) continue; var wp=AC.wpos(wk), pp=AC.waterPath(wp[0],wp[1],o.minClr,o.maxLen); if(!pp||AC.pathLen(pp)<o.minLen*0.8) continue;
    // 1m 샘플로 코스 검사 — 어긋나면 그 직전에서 자른다
    var rc=AC.routeClear(pp,{mode:'water',r:Math.min(1.4,o.minClr*0.4),xz:true,step:1}); if(rc.bad>0) pp=trimBad(pp,o);
    if(!pp||AC.pathLen(pp)<o.minLen*0.7) continue;
    usedComp[c.comp]=(usedComp[c.comp]||0)+1; return {comp:c.comp,dock:s,spawn:wp,path:pp,len:AC.pathLen(pp),clr:o.minClr,max:o.maxLen}; }
  return null; }
function trimBad(pp,o){ var out=[pp[0]], r=Math.min(1.4,o.minClr*0.4); for(var i=1;i<pp.length;i++){ var a=out[out.length-1], b=pp[i], L=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.max(1,Math.ceil(L)); for(var k=1;k<=n;k++){ var u=k/n; if(!AC.waterOK(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,r)) return out.length>2?out:null; } out.push(b); } return out; }
/* 부두(판자길): 육지 끝에서 물 쪽으로 */
var PIERS=[]; /* {x,z,s,c,L}: 배가 부두를 뚫지 않게 */
/* 뱃머리·뱃고물까지 길이(모형에서 잰다) */
function hull(m){ m.updateWorldMatrix(true,true); var b=new T.Box3().setFromObject(m); return {f:b.max.z-m.position.z-0.1,b:m.position.z-b.min.z-0.1}; }
function onPier(x,z,w){ for(var i=0;i<PIERS.length;i++){ var p=PIERS[i], dx=x-p.x, dz=z-p.z, u=dx*p.s+dz*p.c; if(u<0||u>p.L+w) continue; if(Math.abs(dx*p.c-dz*p.s)<1.1+w) return true; } return false; }
/* 배가 매인 자리(가운데 wp, 방향 h)를 부두 끝이 침범하지 않게 줄일 길이 */
function berth(site,wp,L,h,H,w){ var dx=wp[0]-site.x, dz=wp[1]-site.z, D=Math.hypot(dx,dz)||1, i, k, t; dx/=D; dz/=D; for(;L>3;L-=0.25){ var hit=false; for(k=-1;k<2&&!hit;k++){ var x=site.x+dx*L+dz*k*1.1-wp[0], z=site.z+dz*L-dx*k*1.1-wp[1]; t=clamp(x*Math.sin(h)+z*Math.cos(h),-H.b,H.f); if(Math.hypot(x-Math.sin(h)*t,z-Math.cos(h)*t)<w+0.2) hit=true; } if(!hit) break; } return L; }
/* 뱃머리·고물이 땅이나 부두에 올라타면 배 방향으로 밀어낸다 */
function fit(S,dt,H,w,o){ function dry(t,h){ var x=S.x+Math.sin(h)*t, z=S.z+Math.cos(h)*t; return !COL.inWater(x,z)||onPier(x,z,w); } function over(sg,L,h){ for(var t=0.3;t<=L+0.29;t+=0.3){ var q=Math.min(t,L); if(dry(q*sg,h)) return L-q+0.3; } return 0; }
  var f=over(1,H.f,S.h), b=over(-1,H.b,S.h), p=S.hp; if(f||b){ var d=(b-f)*Math.min(1,dt*14), nx=S.x+Math.sin(S.h)*d, nz=S.z+Math.cos(S.h)*d; if(COL.inWater(nx,nz)&&!onPier(nx,nz,0)){ S.x=nx; S.z=nz; } if(f){ if(S.speed>0.5) o.hit=true; S.speed*=Math.max(0,1-dt*6); }
    f=over(1,H.f,S.h); b=over(-1,H.b,S.h); if((f||b)&&p!=null&&Math.abs(wrap(p-S.h))<0.6&&over(1,H.f,p)+over(-1,H.b,p)<f+b-0.01) S.h=p; } S.hp=S.h; return o; }
function mkPier(root,site,wp,color,h0,H,w){ var dx=wp[0]-site.x, dz=wp[1]-site.z, L=Math.min(Math.hypot(dx,dz),14), h=Math.atan2(dx,dz); if(H) L=berth(site,wp,L,h0,H,w); PIERS.push({x:site.x,z:site.z,s:Math.sin(h),c:Math.cos(h),L:L}); var g=new T.Group(); g.position.set(site.x,Math.max(WY+0.12,site.gh*0+0.2),site.z); g.rotation.y=h;
  var pl=bx(g,0xb98a55,0,0,L/2,2.2,0.12,L); pl.position.y=0; for(var i=0;i<=L;i+=3){ bx(g,0x8a6238,-1.0,-0.2,i,0.14,0.8,0.14); bx(g,0x8a6238,1.0,-0.2,i,0.14,0.8,0.14); } root.add(g); return g; }
function waterY(t,x,z){ return WY+Math.sin(t*1.6+x*0.3+z*0.2)*0.04; }
/* 배 뒤 물보라(잔 물방울) + 물 위에 퍼지는 물살(wake.js). hw=배 반폭, st=뱃고물까지 */
function wake(S,v,col,hw,st){ hw=hw||0.4; st=st||0.9; if(window.WAKE) WAKE.at(S,S.x,S.z,S.h,Math.min(v,9),hw,st); if(v<1.5||Math.random()>Math.min(1,v/10)) return; var fx=Math.sin(S.h), fz=Math.cos(S.h), c=col||[0.7,0.9,1]; for(var i=0;i<3;i++){ var q=Math.random()-0.5, s=q<0?-1:1; ACT.emit(S.x-fx*st+fz*q*hw*1.8,WY+0.1,S.z-fz*st-fx*q*hw*1.8,fz*s*(0.4+Math.random())-fx*v*0.12,1.3+Math.random()*Math.min(2.2,v*0.28),-fx*s*(0.4+Math.random())-fz*v*0.12,0.62,c,0.14+Math.random()*0.16); } }
function crash(S,o,msg){ if(!o.hit) return; if(!S._bt||ACT._t-S._bt>1.2){ S._bt=ACT._t; ACT.sfx('bump'); ACT.warn(msg||'⚠ 물가·다리에 부딪혔어요!'); ACT.burst(S.x,WY+0.4,S.z,14,[0.8,0.95,1],2,0.22); } S.speed*=0.55; }
function steer(S,j,dt,rate,maxV,acc,dec){ var dh=0; if(j.mag>0.1){ var hd=Math.atan2(j.dx,j.dz); dh=wrap(hd-S.h); S.h=wrap(S.h+clamp(dh,-rate*dt,rate*dt)); }
  var tgt=j.mag>0.1?maxV*Math.min(1,j.mag*1.15)*Math.max(0.3,Math.cos(dh)):0; if(tgt>S.speed) S.speed+=Math.min(tgt-S.speed,acc*dt); else S.speed-=Math.min(S.speed-tgt,(j.mag>0.1?dec*1.5:dec)*dt); S.roll+=(clamp(dh,-0.6,0.6)*Math.min(1,S.speed/6)*0.6-S.roll)*Math.min(1,dt*4); return dh; }
function move(S,dt,r){ var nx=S.x+Math.sin(S.h)*S.speed*dt, nz=S.z+Math.cos(S.h)*S.speed*dt, o=AC.waterMove(S.x,S.z,nx,nz,r); var mv=Math.hypot(o.x-S.x,o.z-S.z)/Math.max(dt,1e-4); if(mv<S.speed) S.speed+=(mv-S.speed)*Math.min(1,dt*6); S.vx=(o.x-S.x)/Math.max(dt,1e-4); S.vz=(o.z-S.z)/Math.max(dt,1e-4); S.x=o.x; S.z=o.z; ACT.vx=S.vx; ACT.vz=S.vz; return o; }
/* 배에 앉히기: 새 모델은 자리표(userData.seats)를 쓰고, 올라타는 배는 기울기까지 따라 앉는다 */
function seatOn(m,P,M3,D3,y,S,old){ var s=m.userData.seats; ACT.seat(P,M3,D3,S.x,s?m.position.y:y,S.z,S.h||1e-4,s||old); }
function rideOn(k,m,P,M3,D3){ if(!window.RIDEMODEL||!RIDEMODEL.DEF[k]) return; [P,M3,D3].forEach(function(w,i){ var s=RIDEMODEL.seat(k,i,m.position.x,m.position.y,m.position.z,m.rotation.y,-m.rotation.z,0); if(i===2) s.s=.62; w.seat=s; w.px=s.x; w.pz=s.z; }); }
function placeBoat(model,S,t,roll){ model.position.set(S.x,waterY(t,S.x,S.z),S.z); model.rotation.set(Math.sin(t*1.3)*0.02,S.h,-(roll||0)*0.6+Math.sin(t*1.1)*0.02,'YXZ'); }
function stuckRescue(S,path,r){ // 갇히면 코스 중심선 위 가까운 점으로
  var best=null,bd=1e9; for(var i=0;i<path.length;i++){ var d=Math.hypot(path[i][0]-S.x,path[i][1]-S.z); if(d<bd){ bd=d; best=path[i]; } } if(best&&AC.waterOK(best[0],best[1],r)){ S.x=best[0]; S.z=best[1]; S.speed=0; return true; } return false; }
function makeCourse(S){ S.stuck=0; }
function bumpStuck(S,o,dt,path,r){ if(o.hit&&S.speed<0.6) S.stuck=(S.stuck||0)+dt; else S.stuck=Math.max(0,(S.stuck||0)-dt); if(S.stuck>3){ S.stuck=0; if(stuckRescue(S,path,r)) ACT.toast('물 한가운데로 옮겨 드렸어요'); } }
/* 짧은 물길은 갔다가 되돌아오는 코스로 늘린다(끝에서 U턴할 만큼 물이 넓은 곳만 pickCourse 가 고름) */
/* 물 모양은 코스를 고른 뒤에도 바뀔 수 있다(강둑·다리). 떠날 때마다 길을 다시 훑어, 막힌 곳 앞에서 코스를 끝낸다 */
/* 코스가 지금의 물 위에 있는지 보고, 땅이 된 곳이 있으면 매인 자리에서 물길을 다시 찾는다(물 지도는 배치가 끝난 뒤 한 번 더 만든다) */
function dryAt(p,r){ for(var i=1;i<p.length;i++){ var d=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]), m=Math.max(1,Math.ceil(d/.8)); for(var j=1;j<=m;j++) if(!AC.waterOK(p[i-1][0]+(p[i][0]-p[i-1][0])*j/m,p[i-1][1]+(p[i][1]-p[i-1][1])*j/m,r)) return i; } return p.length; }
function replan(c,r){ var w=AC.water, best=null, bl=0; if(!w||!c.max) return null; for(var q=c.clr;q>=1.4&&bl<60;q-=.8){ var L=[]; for(var dx=-15;dx<=15;dx+=w.C) for(var dz=-15;dz<=15;dz+=w.C){ var k=AC.wcell(c.spawn[0]+dx,c.spawn[1]+dz); if(k>=0&&w.mask[k]&&w.clr[k]>=q) L.push([Math.hypot(dx,dz),k]); } L.sort(function(a,b){ return a[0]-b[0]; }); for(var i=0;i<Math.min(6,L.length);i++){ var s=AC.wpos(L[i][1]), p=AC.waterPath(s[0],s[1],q,c.max); if(!p||p.length<3) continue; if(L[i][0]>1) p.unshift(c.spawn.slice()); var n=dryAt(p,Math.min(r,q*.5)); if(n<p.length) p=p.slice(0,n); var l=p.length>2?AC.pathLen(p):0; if(l>bl){ bl=l; best=p; } } } return best; }
function openPath(c,r,min){ var p=c.raw||(c.raw=c.path0||c.path), n=p.length, k=dryAt(p,r); if(k<n){ var q=replan(c,r); if(q&&(k<=4||AC.pathLen(q)>AC.pathLen(p.slice(0,k)))) p=c.raw=q; else if(k>4) p=p.slice(0,k-(k>6?1:0)); } return lapPath(p,min); }
function lapPath(p,minTotal){ var L=AC.pathLen(p); if(L>=minTotal) return p; var q=p.slice(); for(var i=p.length-2;i>=0;i--) q.push(p[i]); return q; }
function arriveDock(site){ var a=AC.landSpot(site.x,site.z,0.8,30); return a; }

/* ═══════════════ 🚤 제트스키 슬라럼 ═══════════════ */
var JS={S:{x:0,z:0,h:0,speed:0,roll:0,vx:0,vz:0,_bt:0,stuck:0},course:null,gates:[],gm:[],root:null,model:null,idx:0,t:0,limit:60,boost:0,missed:0,done:false,combo:0};
function mkJet(root){ if(window.BOATMODEL) return BOATMODEL.jet(root); var g=new T.Group(), body=sp(g,0xffc928,0,0.3,0.0,0.5,0.55,0.3,1.4); body.scale.set(0.55,0.5,1.35); bx(g,0x2a6ac8,0,0.52,-0.1,0.5,0.12,1.1); bx(g,0x2a2a32,0,0.62,-0.25,0.28,0.12,0.7); cy(g,0x555a66,0,0.7,0.5,0.03,0.03,0.4,5).rotation.x=0.5; bx(g,0x555a66,0,0.92,0.6,0.55,0.05,0.05); cn(g,0xe8453f,0,0.28,1.0,0.22,0.5,8).rotation.x=PI/2; bx(g,0xffffff,0,0.34,-0.9,0.4,0.08,0.3); g.scale.setScalar(0.85); root.add(g); return g; }
ACT.define({id:'jetski',emoji:'🚤',name:'제트스키 슬라럼',kind:'sea',btn:'⬇ 선착장으로 돌아가기',stamp:['ax_jet','🚤','물살 가르기','제트스키 슬라럼 완주'],
  init:function(G){ var c=pickCourse({minClr:4,minLen:70,maxLen:330,hint:[20,60]}); if(!c) return; c.path0=c.path; c.path=lapPath(c.path,220); JS.course=c; JS.root=ACT.root('jet'); var s=c.dock; AC.addSite(s.x,s.z,7);
    ACT.marker(JS.root,s.x,s.z,0xffa000,'🚤 제트스키\n슬라럼',s.gh); JS.model=mkJet(JS.root); JS.H=hull(JS.model); JS.h0=AC.atS(c.path,0.5).h; mkPier(JS.root,s,c.spawn,0,JS.h0,JS.H,0.45); JS.model.rotation.y=JS.h0; JS.model.position.set(c.spawn[0],WY,c.spawn[1]);
    var geo=new T.SphereGeometry(0.45,10,8); for(var i=0;i<10;i++){ var gg=new T.Group(); var a=new T.Mesh(geo,M(0xe8453f)), b2=new T.Mesh(geo,M(0xffffff)); gg.add(a); gg.add(b2); var f=bx(gg,0xffe28a,0,0.9,0,0.02,0.02,0.02); gg.userData={a:a,b:b2}; gg.visible=false; JS.root.add(gg); JS.gm.push(gg); }
    ACT.stop(ACT.defs.jetski,s.x+0.1,s.z-0.4,'🚤 제트스키 타기 (게이트 슬라럼)'); },
  start:function(P,M3,D3){ var c=JS.course, S=JS.S; if(!c) return false; c.path=openPath(c,1.3,220); var path=c.path, L=AC.pathLen(path), n=Math.min(8,Math.floor((L-16)/20)); if(n<3){ ACT.toast('물길이 짧아서 지금은 탈 수 없어요'); return false; }
    JS.gates=[]; for(var i=0;i<n;i++){ var s=20+i*(L-26)/n+ (L-26)/n*0.5, q=AC.atS(path,s), q2=AC.atS(path,s+2), tx=Math.sin(q2.h===undefined?q.h:q.h), tz=Math.cos(q.h); var k=AC.wcell(q.x,q.z), clr=k>=0?AC.water.clr[k]:4, hw=clamp(clr-1.8,2,5); var nx=-tz, nz=tx; JS.gates.push({x:q.x,z:q.z,tx:tx,tz:tz,nx:nx,nz:nz,hw:hw,done:false}); }
    JS.gm.forEach(function(g,i){ var q=JS.gates[i]; g.visible=!!q; if(q){ g.position.set(q.x,WY,q.z); g.userData.a.position.set(q.nx*q.hw,0.3,q.nz*q.hw); g.userData.b.position.set(-q.nx*q.hw,0.3,-q.nz*q.hw); g.userData.a.material=M(i===0?0x7affc0:0xe8453f); g.userData.b.material=M(i===0?0x7affc0:0xffffff); } });
    S.x=c.spawn[0]; S.z=c.spawn[1]; var q0=AC.atS(path,0.5); S.h=q0.h; S.speed=0; S.roll=0; S._bt=0; S.stuck=0; JS.idx=0; JS.t=0; JS.missed=0; JS.done=false; JS.boost=0; JS.combo=0; JS.L=L; JS.limit=L/9+n*3+18; JS.prev=[S.x,S.z]; JS.model.visible=true;
    ACT.altUI(false); ACT.sfx('whoosh'); ACT.loop('engine',0.5,0.1); ACT.loop('water',0.3,0.3); ACT.toast('🚤 초록 게이트부터 순서대로 통과해요! 제한 '+Math.round(JS.limit)+'초'); },
  step:function(dt,joy,P,M3,D3){ var S=JS.S, j=dirFromJoy(joy); JS.t+=dt; var maxV=14+(JS.boost>0?5:0); JS.boost=Math.max(0,JS.boost-dt);
    steer(S,j,dt,2.3,maxV,JS.boost>0?10:6,4); S.prevx=S.x; S.prevz=S.z; var o=fit(S,dt,JS.H,0.3,move(S,dt,1.0)); crash(S,o); bumpStuck(S,o,dt,JS.course.path,1.0);
    placeBoat(JS.model,S,JS.t,S.roll); JS.model.rotation.x-=Math.min(0.15,S.speed*0.012); wake(S,S.speed); ACT.seat(P,M3,D3,S.x,WY+0.55,S.z,S.h,[[0,0,0.05],[0,0,-0.42],[0,0.1,0.6]]); rideOn('jet',JS.model,P,M3,D3); ACT.camY(WY,P); P.dir=S.vx>0.3?-1:(S.vx<-0.3?1:P.dir);
    ACT.loop('engine',0.35+S.speed/22,S.speed/16); ACT.loop('water',S.speed/20,S.speed/18);
    var g=JS.gates[JS.idx]; if(g){ var ps=(JS.prev[0]-g.x)*g.tx+(JS.prev[1]-g.z)*g.tz, ns=(S.x-g.x)*g.tx+(S.z-g.z)*g.tz, lat=(S.x-g.x)*g.nx+(S.z-g.z)*g.nz;
      if(ps<0&&ns>=0){ if(Math.abs(lat)<=g.hw+0.8){ g.done=true; JS.combo++; JS.boost=1.4; ACT.sfx('gate'); ACT.burst(g.x,WY+1,g.z,12,[0.6,1,0.8],4); JS.idx++; var ng=JS.gm[JS.idx]; if(ng){ ng.userData.a.material=M(0x7affc0); ng.userData.b.material=M(0x7affc0); } var gd=JS.gm[JS.idx-1]; gd.userData.a.material=M(0x55aaff); gd.userData.b.material=M(0x55aaff); ACT.toast('🟢 게이트 '+JS.idx+'/'+JS.gates.length+(JS.combo>=3?'  🔥 콤보 x'+JS.combo:'')); }
        else { JS.missed++; JS.combo=0; JS.gm[JS.idx].userData.a.material=M(0x666666); JS.gm[JS.idx].userData.b.material=M(0x666666); JS.idx++; ACT.sfx('fail'); ACT.warn('❌ 게이트를 놓쳤어요',1); var ng2=JS.gm[JS.idx]; if(ng2){ ng2.userData.a.material=M(0x7affc0); ng2.userData.b.material=M(0x7affc0); } } }
      else if(ns>14){ JS.missed++; JS.combo=0; JS.gm[JS.idx].userData.a.material=M(0x666666); JS.gm[JS.idx].userData.b.material=M(0x666666); JS.idx++; ACT.warn('❌ 게이트를 놓쳤어요',1); var ng3=JS.gm[JS.idx]; if(ng3){ ng3.userData.a.material=M(0x7affc0); ng3.userData.b.material=M(0x7affc0); } } }
    JS.prev=[S.x,S.z]; ACT.hud('🚤 게이트 '+Math.min(JS.idx,JS.gates.length)+'/'+JS.gates.length+'  · 남은 시간 '+Math.max(0,Math.ceil(JS.limit-JS.t))+'초','속도 '+Math.round(S.speed*3.6)+'km/h'+(JS.boost>0?' · 🔥 부스트':'')+' · 놓친 게이트 '+JS.missed,1-JS.t/JS.limit);
    if(JS.idx>=JS.gates.length||JS.t>=JS.limit) endJet(); },
  leave:function(){ ACT.abort(); }, exit:function(){ var d=JS.course.dock; return [d.x,d.z-1.5]; },
  cleanup:function(){ if(JS.model&&JS.course) JS.model.position.set(JS.course.spawn[0],WY,JS.course.spawn[1]); JS.model.rotation.set(0,JS.h0||0,0); JS.gm.forEach(function(g){ g.visible=false; }); },
  idle:function(dt){ if(!ACT.riding&&JS.model&&JS.course){ JS.model.position.y=waterY(performance.now()/1000,JS.course.spawn[0],JS.course.spawn[1]); } }
});
function endJet(){ if(JS.done) return; JS.done=true; var n=JS.gates.length, ok=JS.idx>=n&&JS.missed<=Math.floor(n/3), got=n-JS.missed, tl=Math.max(0,JS.limit-JS.t), t=Math.round(JS.t*10)/10;
  var rank=(got===n&&tl>JS.limit*0.35)?'S':(got>=n-1&&tl>0)?'A':got>=Math.ceil(n*0.6)?'B':'C'; var d=arriveDock(JS.course.dock);
  ACT.finish({title:'제트스키 슬라럼',emoji:'🚤',rank:rank,score:got,scoreText:'게이트 '+got+'/'+n,lines:['⏱️ 기록 '+t+'초 (제한 '+Math.round(JS.limit)+'초)','🔥 최고 콤보 '+Math.max(JS.combo,0)],ok:ok&&JS.t<JS.limit,bells:Math.round(15+got*16+tl*1.2),medal:rank==='S',best:{key:'time',val:t,higher:false}});
  setTimeout(function(){ ACT.dismount(d[0],d[1]); },0); }

/* ═══════════════ 🛶 카약 — 등불 따라 물길 산책 ═══════════════ */
var KY={S:{x:0,z:0,h:0,speed:0,roll:0,vx:0,vz:0,_bt:0,stuck:0},course:null,lan:[],lm:[],rocks:[],rm:[],root:null,model:null,t:0,got:0,done:false,paddle:0};
function mkKayak(root){ if(window.BOATMODEL) return BOATMODEL.kayak(root); var g=new T.Group(), hull=sp(g,0x2aa86a,0,0.14,0,0.5,0.5,0.5,1); hull.scale.set(0.4,0.26,2.0); bx(g,0xfff3d0,0,0.28,0,0.5,0.05,0.8); sp(g,0x2a2a32,0,0.3,-0.05,0.28).scale.set(1,0.3,1.2);
  var pd=new T.Group(); pd.position.set(0,0.55,0.1); cy(pd,0x8a6238,0,0,0,0.022,0.022,2.2,5).rotation.z=PI/2; bx(pd,0xff7a2a,1.15,0,0,0.04,0.04,0.4); bx(pd,0xff7a2a,-1.15,0,0,0.04,0.04,0.4); g.add(pd); g.userData.pd=pd; g.scale.setScalar(0.9); root.add(g); return g; }
ACT.define({id:'kayak',emoji:'🛶',name:'카약 등불 산책',kind:'sea',btn:'⬇ 선착장으로 돌아가기',stamp:['ax_kayak','🛶','등불 사공','카약으로 등불 8개 이상 모으기'],
  init:function(G){ var c=pickCourse({minClr:2.4,minLen:50,maxLen:260,hint:[-40,60]}); if(!c) return; c.path0=c.path; c.path=lapPath(c.path,170); KY.course=c; KY.root=ACT.root('kayak'); var s=c.dock; AC.addSite(s.x,s.z,7); ACT.marker(KY.root,s.x,s.z,0x2aa86a,'🛶 카약\n등불 산책',s.gh); KY.model=mkKayak(KY.root); KY.H=hull(KY.model); KY.h0=AC.atS(c.path,0.5).h; mkPier(KY.root,s,c.spawn,0,KY.h0,KY.H,0.35); KY.model.rotation.y=KY.h0; KY.model.position.set(c.spawn[0],WY,c.spawn[1]);
    for(var i=0;i<12;i++){ var g=new T.Group(); var lam=new T.Mesh(new T.SphereGeometry(0.28,10,8),new T.MeshBasicMaterial({color:0xffd56a})); lam.position.y=0.5; g.add(lam); var gl=new T.Mesh(new T.SphereGeometry(0.55,10,8),new T.MeshBasicMaterial({color:0xffb040,transparent:true,opacity:0.28,depthWrite:false})); gl.position.y=0.5; g.add(gl); g.visible=false; KY.root.add(g); KY.lm.push(g); }
    for(var r=0;r<3;r++){ var rk=new T.Mesh(new T.DodecahedronGeometry(0.85,0),M(0x7a7a84)); rk.visible=false; KY.root.add(rk); KY.rm.push(rk); }
    ACT.stop(ACT.defs.kayak,s.x+0.1,s.z-0.4,'🛶 카약 타기 (등불 따라가기)'); },
  start:function(P,M3,D3){ var c=KY.course, S=KY.S; if(!c) return false; c.path=openPath(c,.75,170); var path=c.path, L=AC.pathLen(path); KY.lan=[]; var n=12;
    for(var i=0;i<n;i++){ var s=8+(L-14)*i/(n-1), q=AC.atS(path,s), k=AC.wcell(q.x,q.z), clr=k>=0?AC.water.clr[k]:3, off=(i%3-1)*Math.min(2.4,clr*0.55), x=q.x+Math.cos(q.h)*off, z=q.z-Math.sin(q.h)*off; if(!AC.waterOK(x,z,0.8)){ x=q.x; z=q.z; } KY.lan.push({x:x,z:z,got:false,ph:i}); }
    KY.rocks=[]; for(var r=0;r<3;r++){ var s2=L*(0.22+r*0.27), q2=AC.atS(path,s2), k2=AC.wcell(q2.x,q2.z), clr2=k2>=0?AC.water.clr[k2]:2; if(clr2<5.4) continue; var off2=(r%2?1:-1)*2.5, rx=q2.x+Math.cos(q2.h)*off2, rz=q2.z-Math.sin(q2.h)*off2; if(AC.waterOK(rx,rz,0.9)) KY.rocks.push({x:rx,z:rz}); }
    KY.lm.forEach(function(g,i){ var l=KY.lan[i]; g.visible=!!l; if(l) g.position.set(l.x,WY,l.z); }); KY.rm.forEach(function(m,i){ var r=KY.rocks[i]; m.visible=!!r; if(r) m.position.set(r.x,WY+0.1,r.z); });
    S.x=c.spawn[0]; S.z=c.spawn[1]; S.h=AC.atS(path,0.5).h; S.speed=0; S.roll=0; S._bt=0; S.stuck=0; KY.t=0; KY.got=0; KY.done=false; KY.L=L; KY.pi=0; KY.model.visible=true; ACT.altUI(false); ACT.loop('water',0.25,0.2); ACT.toast('🛶 노란 등불을 모아요! 물길 끝까지 천천히 노 저어요'); },
  step:function(dt,joy,P,M3,D3){ var S=KY.S, j=dirFromJoy(joy); KY.t+=dt; KY.paddle+=dt*(2.2+S.speed*0.8); steer(S,j,dt,1.9,4.6,2.2,1.6); var o=fit(S,dt,KY.H,0.25,move(S,dt,0.7)); crash(S,o,'⚠ 물가에 닿았어요!'); bumpStuck(S,o,dt,KY.course.path,0.7);
    KY.rocks.forEach(function(r){ var d=Math.hypot(S.x-r.x,S.z-r.z); if(d<1.55){ var k=(1.55-d)/Math.max(d,0.01); var nx=S.x+(S.x-r.x)*k, nz=S.z+(S.z-r.z)*k; if(AC.waterOK(nx,nz,0.7)){ S.x=nx; S.z=nz; } S.speed*=0.4; if(!S._rt||KY.t-S._rt>1){ S._rt=KY.t; ACT.sfx('bump'); ACT.warn('🪨 바위예요! 돌아서 가요',1); } } });
    if(j.mag>0.3&&S.speed<0.7) KY.sk=(KY.sk||0)+dt; else KY.sk=Math.max(0,(KY.sk||0)-dt); if(KY.sk>3.5){ KY.sk=0; if(stuckRescue(S,KY.course.path.slice(Math.max(0,KY.pi-1),KY.pi+3),0.7)) ACT.toast('물 한가운데로 옮겨 드렸어요'); }
    placeBoat(KY.model,S,KY.t,S.roll); KY.model.userData.pd.rotation.z=Math.sin(KY.paddle)*0.5; KY.model.userData.pd.rotation.y=Math.sin(KY.paddle*0.5)*0.15; if(window.WAKE) WAKE.at(S,S.x,S.z,S.h,S.speed*0.7,0.26,1.2); if(S.speed>0.8&&Math.random()<0.4){ var pk=Math.sin(KY.paddle)<0?-1:1; ACT.emit(S.x+Math.cos(S.h)*pk*0.75,WY+0.12,S.z-Math.sin(S.h)*pk*0.75,(Math.random()-0.5)*0.6,0.9+Math.random()*0.7,(Math.random()-0.5)*0.6,0.4,[0.7,0.9,1],0.12+Math.random()*0.1); }
    ACT.seat(P,M3,D3,S.x,WY+0.38,S.z,S.h,[[0,0,0.1],[0,0.02,-0.65],[0,0.15,0.85]]); rideOn('kayak',KY.model,P,M3,D3); ACT.camY(WY,P); P.dir=S.vx>0.3?-1:(S.vx<-0.3?1:P.dir); ACT.loop('water',0.12+S.speed/9,S.speed/6);
    KY.lm.forEach(function(g,i){ var l=KY.lan[i]; if(!l||l.got){ g.visible=false; return; } g.position.y=WY+Math.sin(KY.t*2+i)*0.08; g.children[1].scale.setScalar(1+0.12*Math.sin(KY.t*3+i)); });
    KY.lan.forEach(function(l){ if(!l.got&&Math.hypot(S.x-l.x,S.z-l.z)<1.9){ l.got=true; KY.got++; ACT.sfx('bell'); ACT.burst(l.x,WY+0.8,l.z,10,[1,0.85,0.4],2.5); } });
    var kp=KY.course.path; for(var la=KY.pi+1,bd=Math.hypot(S.x-kp[KY.pi][0],S.z-kp[KY.pi][1]);la<kp.length&&la<=KY.pi+7;la++){ var ld=Math.hypot(S.x-kp[la][0],S.z-kp[la][1]); if(ld<=bd){ KY.pi=la; break; } }   /* 돌아오는 코스라 반환점 조금 앞에서 돌아서도 따라오게 앞의 몇 점까지 본다 */ var end=kp[kp.length-1], dEnd=KY.pi>=kp.length-2?Math.hypot(S.x-end[0],S.z-end[1]):99+(kp.length-KY.pi); ACT.hud('🛶 등불 '+KY.got+'/'+KY.lan.length+'  · 끝까지 '+Math.round(dEnd)+'m','노 젓기: 조이스틱 방향으로 · 바위는 피해요',1-dEnd/KY.L);
    if(dEnd<4.5||KY.got>=KY.lan.length) endKayak(); },
  leave:function(){ ACT.abort(); }, exit:function(){ var d=KY.course.dock; return [d.x,d.z-1.5]; },
  cleanup:function(){ if(KY.model&&KY.course){ KY.model.position.set(KY.course.spawn[0],WY,KY.course.spawn[1]); KY.model.rotation.set(0,KY.h0||0,0); } KY.lm.forEach(function(g){ g.visible=false; }); KY.rm.forEach(function(g){ g.visible=false; }); },
  idle:function(dt){ if(!ACT.riding&&KY.model&&KY.course) KY.model.position.y=waterY(performance.now()/1000,KY.course.spawn[0],KY.course.spawn[1]); }
});
function endKayak(){ if(KY.done) return; KY.done=true; var n=KY.got, tot=KY.lan.length, rank=n>=tot?'S':n>=10?'A':n>=7?'B':'C', ok=n>=8, d=arriveDock(KY.course.dock);
  ACT.finish({title:'카약 등불 산책',emoji:'🛶',rank:rank,score:n,scoreText:'등불 '+n+'/'+tot,lines:['⏱️ '+Math.round(KY.t)+'초 동안 노를 저었어요',(n>=tot?'✨ 등불을 모두 모았어요':'🌙 놓친 등불 '+(tot-n)+'개')],ok:ok,bells:Math.round(15+n*12+(n>=tot?30:0)),medal:rank==='S',best:{key:'lanterns',val:n,higher:true}});
  setTimeout(function(){ ACT.dismount(d[0],d[1]); },0); }

/* ═══════════════ ⛵ 요트 — 바람을 읽어 부표 레이스 ═══════════════ */
var YT={S:{x:0,z:0,h:0,speed:0,roll:0,vx:0,vz:0,_bt:0,stuck:0},course:null,buoys:[],bm:[],root:null,model:null,sail:null,t:0,idx:0,wind:0,windT:0,limit:120,done:false,arrow:null};
var POLAR=[[0,0.78],[0.785,0.95],[1.57,1.0],[2.36,0.6],[3.1416,0.1]];
function polar(a){ a=Math.abs(wrap(a)); for(var i=0;i+1<POLAR.length;i++){ if(a<=POLAR[i+1][0]){ var u=(a-POLAR[i][0])/(POLAR[i+1][0]-POLAR[i][0]); return POLAR[i][1]+(POLAR[i+1][1]-POLAR[i][1])*u; } } return 0.1; }
function mkYacht(root){ if(window.BOATMODEL) return BOATMODEL.yacht(root); var g=new T.Group(); var hull=bx(g,0xfff3e0,0,0.28,0,0.75,0.4,2.7); bx(g,0x2a6ac8,0,0.12,0,0.78,0.12,2.74); cn(g,0xfff3e0,0,0.28,1.65,0.38,0.9,4).rotation.x=PI/2; g.children[g.children.length-1].rotation.y=PI/4; bx(g,0xb98a55,0,0.52,-0.2,0.6,0.06,1.4); cy(g,0xdddddd,0,1.9,0.5,0.03,0.04,3.4,6);
  var sg=new T.Group(); sg.position.set(0,0.62,0.5); var geo=new T.BufferGeometry(); geo.setAttribute('position',new T.BufferAttribute(new Float32Array([0,0.15,0, 0,2.9,0, 0,0.15,-1.7]),3)); geo.computeVertexNormals(); var sl=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,roughness:0.9})); sg.add(sl); cy(sg,0xdddddd,0,0.15,-0.85,0.02,0.02,1.7,5).rotation.x=PI/2; bx(sg,0xe8453f,0,1.5,-0.05,0.02,0.4,0.02); g.add(sg); g.userData.sail=sg;
  var jib=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:0xffd23a,side:T.DoubleSide})); jib.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array([0,0.6,1.5, 0,2.4,0.55, 0,0.6,0.6]),3)); jib.geometry.computeVertexNormals(); g.add(jib); g.scale.setScalar(0.9); root.add(g); return g; }
ACT.define({id:'yacht',emoji:'⛵',name:'요트 바람 레이스',kind:'sea',btn:'⬇ 선착장으로 돌아가기',stamp:['ax_yacht','⛵','바람 사냥꾼','요트 부표 레이스 완주'],
  init:function(G){ var c=pickCourse({minClr:4.5,minLen:70,maxLen:340,hint:[60,60]}); if(!c) return; c.path0=c.path; c.path=lapPath(c.path,200); YT.course=c; YT.root=ACT.root('yacht'); var s=c.dock; AC.addSite(s.x,s.z,7); ACT.marker(YT.root,s.x,s.z,0x2a8ae8,'⛵ 요트\n바람 레이스',s.gh); YT.model=mkYacht(YT.root); YT.H=hull(YT.model); YT.h0=AC.atS(c.path,0.5).h; mkPier(YT.root,s,c.spawn,0,YT.h0,YT.H,0.85); YT.model.rotation.y=YT.h0; YT.model.position.set(c.spawn[0],WY,c.spawn[1]); YT.sail=YT.model.userData.sail;
    for(var i=0;i<7;i++){ var b=new T.Group(); cy(b,0xe8453f,0,0.5,0,0.4,0.5,1.0,10); cy(b,0xffffff,0,1.05,0,0.2,0.4,0.2,8); var fl=bx(b,0xffd23a,0.3,1.6,0,0.6,0.35,0.04); cy(b,0x888888,0,1.2,0,0.02,0.02,0.9,4); b.visible=false; YT.root.add(b); YT.bm.push(b); }
    ACT.stop(ACT.defs.yacht,s.x+0.1,s.z-0.4,'⛵ 요트 타기 (바람 레이스)'); },
  start:function(P,M3,D3){ var c=YT.course, S=YT.S; if(!c) return false; c.path=openPath(c,1.4,200); var path=c.path, L=AC.pathLen(path), n=Math.min(6,Math.max(3,Math.floor(L/45))); YT.buoys=[]; for(var i=0;i<n;i++){ var q=AC.atS(path,L*(i+1)/n-(i===n-1?3:0)); YT.buoys.push({x:q.x,z:q.z,done:false}); }
    YT.bm.forEach(function(b,i){ var q=YT.buoys[i]; b.visible=!!q; if(q){ b.position.set(q.x,WY,q.z); b.children.forEach(function(ch){ }); } });
    var q0=AC.atS(path,0.5), q1=AC.atS(path,L*0.5); S.x=c.spawn[0]; S.z=c.spawn[1]; S.h=q0.h; S.speed=0; S.roll=0; S._bt=0; S.stuck=0; YT.idx=0; YT.t=0; YT.done=false; YT.L=L; YT.limit=L/5.2+30; YT.wind=q1.h+PI/2+(Math.random()<0.5?0.2:-0.2); YT.windT=0; YT.model.visible=true; ACT.altUI(false); ACT.audioPrime();
    ensureArrow(true); ACT.loop('wind',0.15,0.2); ACT.loop('water',0.2,0.2); ACT.toast('⛵ 바람(🌬️ 화살표)을 옆에서 받으면 가장 빨라요! 부표를 차례로 돌아요'); },
  step:function(dt,joy,P,M3,D3){ var S=YT.S, j=dirFromJoy(joy); YT.t+=dt; YT.windT+=dt; if(YT.windT>22){ YT.windT=0; YT.wind=wrap(YT.wind+(Math.random()<0.5?1:-1)*0.5); ACT.toast('🌬️ 바람 방향이 바뀌었어요'); }
    var dh=0; if(j.mag>0.1){ var hd=Math.atan2(j.dx,j.dz); dh=wrap(hd-S.h); S.h=wrap(S.h+clamp(dh,-1.2*dt,1.2*dt)); }
    var a=wrap(S.h-YT.wind), f=polar(a), tgt=6.2*f*(j.mag>0.1?1:0.55); if(tgt>S.speed) S.speed+=Math.min(tgt-S.speed,1.4*dt); else S.speed-=Math.min(S.speed-tgt,1.0*dt); S.roll+=(clamp(Math.sin(a)*f*0.5,-0.5,0.5)-S.roll)*Math.min(1,dt*2);
    var o=fit(S,dt,YT.H,0.6,move(S,dt,1.1)); crash(S,o,'⚠ 물가에 닿았어요!'); bumpStuck(S,o,dt,YT.course.path,1.1);
    placeBoat(YT.model,S,YT.t,S.roll); var side=Math.sin(wrap(YT.wind-S.h))>0?-1:1; YT.sail.rotation.y+=((side*clamp(0.25+ (1-f)*1.1,0.2,1.3))-YT.sail.rotation.y)*Math.min(1,dt*3);
    wake(S,S.speed*1.6,[0.8,0.95,1],0.75,1.7); seatOn(YT.model,P,M3,D3,WY+0.55,S,[[0.18,0,-0.35],[-0.18,0,-0.35],[0,0.05,0.5]]); ACT.camY(WY,P); P.dir=S.vx>0.3?-1:(S.vx<-0.3?1:P.dir);
    ACT.loop('wind',0.15+f*0.3,f*0.6); ACT.loop('water',S.speed/9,S.speed/7);
    var b=YT.buoys[YT.idx]; if(b&&Math.hypot(S.x-b.x,S.z-b.z)<5){ b.done=true; YT.idx++; ACT.sfx('bell'); ACT.burst(b.x,WY+1,b.z,12,[1,1,0.7],3.5); ACT.toast('🟡 부표 '+YT.idx+'/'+YT.buoys.length); }
    updateArrow(S,f); var tg=YT.buoys[Math.min(YT.idx,YT.buoys.length-1)];
    ACT.hud('⛵ 부표 '+YT.idx+'/'+YT.buoys.length+' · 남은 시간 '+Math.max(0,Math.ceil(YT.limit-YT.t))+'초','속도 '+(S.speed*1.94).toFixed(1)+'노트 · 바람 효율 '+Math.round(f*100)+'% · 다음 부표 '+Math.round(Math.hypot(S.x-tg.x,S.z-tg.z))+'m',1-YT.t/YT.limit);
    if(YT.idx>=YT.buoys.length||YT.t>=YT.limit) endYacht(); },
  leave:function(){ ACT.abort(); }, exit:function(){ var d=YT.course.dock; return [d.x,d.z-1.5]; },
  cleanup:function(){ ensureArrow(false); if(YT.model&&YT.course){ YT.model.position.set(YT.course.spawn[0],WY,YT.course.spawn[1]); YT.model.rotation.set(0,YT.h0||0,0); } YT.bm.forEach(function(g){ g.visible=false; }); },
  idle:function(dt){ if(!ACT.riding&&YT.model&&YT.course) YT.model.position.y=waterY(performance.now()/1000,YT.course.spawn[0],YT.course.spawn[1]); }
});
var arrowEl=null;
function ensureArrow(on){ if(!arrowEl&&on&&document.body){ arrowEl=document.createElement('div'); arrowEl.id='ytWind'; arrowEl.style.cssText='position:fixed;right:calc(env(safe-area-inset-right,0px) + 14px);bottom:calc(env(safe-area-inset-bottom,0px) + 30px);z-index:62;width:78px;height:78px;border-radius:50%;background:rgba(20,30,50,.72);border:2px solid #fff;color:#fff;font:900 11px system-ui;text-align:center;pointer-events:none;display:none'; arrowEl.innerHTML='<div class="ar" style="position:absolute;left:0;top:0;width:100%;height:100%;font-size:40px;line-height:70px;transition:none">⬆</div><div style="position:absolute;left:0;right:0;bottom:-18px;color:#fff;text-shadow:0 1px 3px #000">🌬️ 바람</div>'; document.body.appendChild(arrowEl); }
  if(arrowEl) arrowEl.style.display=on?'block':'none'; }
function updateArrow(S,f){ if(!arrowEl) return; var wx=Math.sin(YT.wind), wz=Math.cos(YT.wind), ang=Math.atan2(-wx,wz)*180/PI; arrowEl.firstChild.style.transform='rotate('+ang.toFixed(0)+'deg)'; arrowEl.style.borderColor=f>0.85?'#7affc0':(f<0.35?'#ff6a6a':'#fff'); }
function endYacht(){ if(YT.done) return; YT.done=true; var n=YT.idx, tot=YT.buoys.length, tl=Math.max(0,YT.limit-YT.t), ok=n>=tot, rank=ok?(tl>YT.limit*0.4?'S':tl>YT.limit*0.2?'A':'B'):(n>=Math.ceil(tot/2)?'C':'C'), d=arriveDock(YT.course.dock);
  ACT.finish({title:'요트 바람 레이스',emoji:'⛵',rank:rank,score:n,scoreText:'부표 '+n+'/'+tot,lines:['⏱️ 기록 '+(Math.round(YT.t*10)/10)+'초',ok?'🏁 완주!':'⌛ 시간이 다 됐어요'],ok:ok,bells:Math.round(12+n*18+(ok?Math.round(tl):0)),medal:rank==='S',best:{key:'time',val:Math.round(YT.t*10)/10,higher:false}});
  setTimeout(function(){ ACT.dismount(d[0],d[1]); },0); }

/* ═══════════════ 🚕 수상택시 — 선착장을 오가며 물길 따라 유람 ═══════════════ */
var WT={piers:[],path:null,root:null,model:null,S:{x:0,z:0,h:0,speed:0},t:0,from:0,to:0,s:0,sFrom:0,sTo:0,L:0,seen:{},sc:null,done:false,N:0};
/* 배를 대는 자리: 나무다리 끝 바로 앞(물이 얕거나 막히면 물길 위) */
function moorOf(p){ if(p.moor) return p.moor; var q=AC.atS(WT.path,p.s), q2=AC.atS(WT.path,p.s+(p.idx>=WT.piers.length-1?-3:3)), h=Math.atan2(q2.x-q.x,q2.z-q.z), dx=p.wp[0]-p.site.x, dz=p.wp[1]-p.site.z, d=Math.hypot(dx,dz)||1, L=Math.min(d,14), m={x:q.x,z:q.z,h:h};
  for(var e=1.7;e<4;e+=.4){ var x=p.site.x+dx/d*(L+e), z=p.site.z+dz/d*(L+e), ok=1; for(var k=-2.4;k<=2.4&&ok;k+=.8) for(var u=-.9;u<=.9;u+=.9) if(!COL.inWater(x+Math.sin(h)*k+Math.cos(h)*u,z+Math.cos(h)*k-Math.sin(h)*u)) ok=0; if(ok){ m={x:x,z:z,h:h}; break; } }
  m.ox=m.x-q.x; m.oz=m.z-q.z; return p.moor=m; }
function ease1(u){ u=clamp(u,0,1); return 1-u*u*(3-2*u); }
function mkTaxiBoat(root){ if(window.BOATMODEL) return BOATMODEL.taxi(root); var g=new T.Group(); bx(g,0xffd23a,0,0.28,0,1.0,0.4,2.6); bx(g,0x2a2a32,0,0.1,0,1.04,0.1,2.64); cn(g,0xffd23a,0,0.28,1.5,0.5,0.7,4).rotation.x=PI/2; g.children[g.children.length-1].rotation.y=PI/4; bx(g,0xcfe8ff,0,0.85,-0.2,0.9,0.5,1.2); bx(g,0xffd23a,0,1.15,-0.2,1.0,0.08,1.3); bx(g,0xffffff,0,1.27,-0.2,0.45,0.12,0.2); bx(g,0x2a2a32,0.0,0.5,0.9,0.5,0.1,0.08); g.scale.setScalar(0.9); root.add(g); return g; }
ACT.define({id:'watertaxi',emoji:'🚕',name:'수상택시',kind:'sea',btn:'⏩ 빨리 도착하기',stamp:['ax_wtaxi','🚕','물 위의 택시','수상택시로 다른 선착장 도착'],
  init:function(G){ var c=pickCourse({minClr:3,minLen:130,maxLen:520,hint:[0,60]}); if(!c) return; var path=c.path, L=AC.pathLen(path); WT.path=path; WT.L=L; WT.root=ACT.root('wtaxi'); WT.model=mkTaxiBoat(WT.root); WT.model.visible=false;
    var fr=L>=190?[0,0.5,1]:[0,1]; fr.forEach(function(f,i){ var q=AC.atS(path,Math.max(0.5,Math.min(L-0.5,L*f))); var site=(i===0)?c.dock:AC.findLand(q.x,q.z,{R:3,maxR:60,step:3,minB:[25,16,9],minRoad:2,pass:function(x,z){ return nearWaterCell(x,z,c.comp,3,20)>=0; }}); if(!site) return; if(WT.piers.some(function(o){ return Math.hypot(o.site.x-site.x,o.site.z-site.z)<30; })) return; var wk=bestWaterCell(site.x,site.z,c.comp,3,40); var wp=wk>=0?AC.wpos(wk):[q.x,q.z]; var s=0,bd=1e9; for(var u=0;u<=L;u+=3){ var qq=AC.atS(path,u), d=Math.hypot(qq.x-wp[0],qq.z-wp[1]); if(d<bd){ bd=d; s=u; } }
      var nb=AC.nearBld(site.x,site.z); var nm=(fr.length===2?['출발','도착']:['출발','중간','끝'])[i]; var name=(nb&&nb.d<60?nb.b.name+' ':'')+nm+' 선착장'; WT.piers.push({site:site,wp:wp,s:s,name:name,idx:WT.piers.length}); AC.addSite(site.x,site.z,6); ACT.marker(WT.root,site.x,site.z,0xffc400,'🚕 수상택시\n'+name.slice(0,12),site.gh); mkPier(WT.root,site,wp,0); });
    WT.piers.sort(function(a,b){ return a.s-b.s; }); WT.piers.forEach(function(p,i){ p.idx=i; ACT.stop(ACT.defs.watertaxi,p.site.x+0.1,p.site.z-0.4,'🚕 수상택시 타기 ('+p.name+')',i); });
    if(WT.piers.length<2){ WT.piers=[]; } },
  start:function(P,M3,D3,arg){ if(WT.piers.length<2) return false; var from=arg|0, to; WT.N=WT.piers.length;
    // 다음 선착장(끝이면 반대 방향). 타는 사람이 고를 수 있게: 가까운 쪽에서 가장 먼 선착장 → 한 번에 한 구간
    to=from<WT.N-1?from+1:from-1; WT.from=from; WT.to=to; WT.sFrom=WT.piers[from].s; WT.sTo=WT.piers[to].s; WT.s=WT.sFrom; WT.t=0; WT.seen={}; WT.done=false; WT.fast=1; var q=AC.atS(WT.path,WT.s), q2=AC.atS(WT.path,WT.s+(WT.sTo>=WT.sFrom?3:-3)); var m0=moorOf(WT.piers[from]); moorOf(WT.piers[to]); WT.S.x=m0.x; WT.S.z=m0.z; WT.S.h=Math.atan2(q2.x-q.x,q2.z-q.z); WT.S.speed=0; WT.model.visible=true; ACT.altUI(false); ACT.audioPrime(); ACT.loop('engine',0.25,0.1); ACT.loop('water',0.2,0.2); ACT.toast('🚕 '+WT.piers[to].name+' 행! 편안히 경치를 구경해요'); },
  step:function(dt,joy,P,M3,D3){ var S=WT.S; WT.t+=dt; var dir=WT.sTo>=WT.sFrom?1:-1, remain=Math.abs(WT.sTo-WT.s), run=Math.abs(WT.s-WT.sFrom); var v=clamp(Math.min(1.5+run*0.9,remain*0.8+1.2),1.2,8.5)*(WT.fast||1); WT.s+=dir*v*dt; S.speed=v; var q=AC.atS(WT.path,WT.s), ma=WT.piers[WT.from].moor, mb=WT.piers[WT.to].moor, ka=ease1(run/14), kb=ease1(remain/14); q={x:q.x+ma.ox*ka+mb.ox*kb,z:q.z+ma.oz*ka+mb.oz*kb}; var mdx=q.x-S.x, mdz=q.z-S.z; if(Math.hypot(mdx,mdz)>0.01) S.h=wrap(S.h+wrap(Math.atan2(mdx,mdz)-S.h)*Math.min(1,dt*3.5)); S.vx=(q.x-S.x)/Math.max(dt,1e-4); S.vz=(q.z-S.z)/Math.max(dt,1e-4); S.x=q.x; S.z=q.z; ACT.vx=S.vx; ACT.vz=S.vz;
    placeBoat(WT.model,S,WT.t,0); wake(S,v*1.4,null,0.95,2.3); seatOn(WT.model,P,M3,D3,WY+0.5,S,[[0.2,0,0.25],[-0.2,0,0.25],[0,0.05,-0.55]]); ACT.camY(WY,P); P.dir=S.vx>0.3?-1:(S.vx<-0.3?1:P.dir); ACT.loop('engine',0.2+v/20,v/10); ACT.loop('water',v/14,v/10);
    if(WT.t-(WT._nt||0)>1.4){ WT._nt=WT.t; var nb=AC.nearBld(S.x,S.z); if(nb&&nb.d<42&&!WT.seen[nb.b.id]){ WT.seen[nb.b.id]=1; ACT.toast('📍 '+nb.b.name+'이(가) 보여요'); } }
    ACT.hud('🚕 '+WT.piers[WT.to].name+' 행','남은 거리 '+Math.round(remain)+'m · 보이는 명소 '+Object.keys(WT.seen).length+'곳',1-remain/Math.max(1,Math.abs(WT.sTo-WT.sFrom)));
    if(remain<0.8) endTaxi(); },
  leave:function(){ WT.fast=3.2; ACT.toast('⏩ 빠르게 도착해요'); }, exit:function(){ var p=WT.piers[WT.to]; return [p.site.x,p.site.z-1.5]; },
  cleanup:function(){ if(WT.model) WT.model.visible=false; },
  /* 안 탈 때: 가장 가까운 선착장에 한 척이 물결을 타며 기다린다 */
  idle:function(dt){ if(ACT.riding||!WT.model||!WT.piers.length||!WT.path) return; var P=G3.state().P, b=null, bd=130; WT.piers.forEach(function(p){ var d=Math.hypot(P.px-p.site.x,P.pz-p.site.z); if(d<bd){ bd=d; b=p; } }); WT.model.visible=!!b; if(!b) return;
    placeBoat(WT.model,moorOf(b),performance.now()/1000,0); }
});
function endTaxi(){ if(WT.done) return; WT.done=true; var p=WT.piers[WT.to], sv=ACT.save(); sv.wt=sv.wt||{}; var first=!sv.wt['p'+WT.to]; sv.wt['p'+WT.to]=1; var n=Object.keys(WT.seen).length, d=arriveDock(p.site);
  ACT.finish({title:'수상택시 도착',emoji:'🚕',rank:null,lines:['📍 '+p.name+'에 도착했어요','👀 지나온 명소 '+n+'곳'+(first?' · 새 선착장 첫 방문!':'')],ok:true,bells:first?40:12,best:null});
  setTimeout(function(){ ACT.dismount(d[0],d[1]); },0); }
ACT.seaTools={pickCourse:pickCourse,mkPier:mkPier,lapPath:lapPath,placeBoat:placeBoat,wake:wake,arriveDock:arriveDock,WY:WY,nearWaterCell:nearWaterCell,hull:hull,piers:PIERS};
ACT.dbg=ACT.dbg||{}; ACT.dbg.sea={JS:JS,KY:KY,YT:YT,WT:WT};
})();
