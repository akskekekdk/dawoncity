/* act_air.js — 🪂 하늘 액티비티 묶음: 열기구 개선 · 패러글라이딩 · 행글라이더 링 레이스 · 헬리콥터 관광
 *  모두 ACTCOL(건물·구조물·지면 3D 충돌)로 막힌다 — 건물을 투과하지 못하고 벽에서는 미끄러지며 경고가 뜬다.
 *  위치는 하드코딩하지 않고 런타임에 BLD_REG·COL·GH 를 읽어 findLand 로 잡는다. (act_core.js 뒤에 로드) */
(function(){
'use strict';
if(!window.G3||!window.ACT||!window.ACTCOL) return;
var T=THREE, PI=Math.PI, ACT=window.ACT, AC=window.ACTCOL, COL=window.COL, clamp=ACT.clamp, wrap=ACT.wrap, M=ACT.M, bx=ACT.bx, cy=ACT.cy, sp=ACT.sp;
function GHf(x,z){ return window.GH?GH(x,z):0; }
function st(){ return G3.state(); }
var HUBX=0, HUBZ=40;
function anchor(k,n,rad){ var a=k/n*PI*2+0.6; return [HUBX+Math.cos(a)*rad, HUBZ+Math.sin(a)*rad]; }
/* 공용 충돌 반응: 부딪히면 속도를 줄이고 경고·소리·불꽃 */
function bumpReact(S,o,r){ var now=ACT._t; if(!o.hit) return false; if(!S._bt||now-S._bt>1.3){ S._bt=now; ACT.sfx('bump'); ACT.warn('⚠ 부딪혔어요! 건물·산은 통과할 수 없어요'); ACT.burst(S.x,S.y+0.5,S.z,6,[1,0.8,0.4],2); if(S.speed!=null) S.speed*=0.7; if(S.vx!=null){ S.vx*=0.5; S.vz*=0.5; } } return true; }   // 감속은 부딪힌 순간 한 번만(매 프레임 깎으면 벽에 붙어 멈춰 버림)
/* 활공기: 벽에 닿으면 멈추지 않고 벽을 따라 비껴 나가도록 진행 방향을 돌린다 */
function deflect(S,o,dt){ if(!o.hit||o.floor) return; var hx=o.hx||0, hz=o.hz||0, hl=Math.hypot(hx,hz); var fx=Math.sin(S.h), fz=Math.cos(S.h), th;
  if(hl>1e-4){ var nx=hx/hl, nz=hz/hl, d=fx*nx+fz*nz, tx=fx-nx*d, tz=fz-nz*d, tl=Math.hypot(tx,tz); if(tl<0.25){ var side=(S._ds||(S._ds=(Math.sin(S.x*0.37+S.z*0.53)>0?1:-1))); tx=-nz*side; tz=nx*side; tl=1; } th=Math.atan2(tx/tl,tz/tl); }
  else th=S.h+0.8; S.h=wrap(S.h+clamp(wrap(th-S.h),-2.2*dt,2.2*dt)); }
/* 정지에 갇힘 감지: 가려는 속도(ix,iz) 대비 실제 이동(ox,oz)이 거의 없는 상태가 1.6초 이어지면 자동 탈출.
 *  이미 장애물 안이면 가장 가까운 빈 자리로 살짝 옮기고, 벽에 막힌 것이면 climb() 로 고도를 올려 넘어가게 한다. */
function stuckWatch(S,dt,ix,iz,ox,oz,r,hb,floor,climb){ var want=Math.hypot(ix,iz)*dt, got=Math.hypot(ox,oz);
  if(AC.blocked3(S.x,S.y,S.z,r,hb)){ S._in=(S._in||0)+dt; if(S._in>0.8){ S._in=0; var e0=AC.unstick(S.x,S.y,S.z,r,hb); if(e0){ S.x=e0.x; S.y=e0.y; S.z=e0.z; ACT.toast('🌬️ 바람이 살짝 밀어줬어요'); return true; } } } else S._in=0;   // 이미 장애물 안이면 바닥 보정과 상관없이 빈 자리로
  if(floor||want<0.02||got>=want*0.25){ S._stk=Math.max(0,(S._stk||0)-dt*2); return false; } S._stk=(S._stk||0)+dt; if(S._stk<1.6) return false; S._stk=0;
  var e=AC.unstick(S.x,S.y,S.z,r,hb); if(e){ S.x=e.x; S.y=e.y; S.z=e.z; ACT.toast('🌬️ 바람이 살짝 밀어줬어요'); ACT.burst(S.x,S.y+0.5,S.z,6,[0.9,0.95,1],2); return true; }
  if(climb&&AC.inTown(S.x,S.z,10)){ climb(); ACT.toast('🌬️ 위로 올라 넘어가요'); } return false; }   // 월드 가장자리에서 계속 밀 때는 올라가지 않는다
/* 진행 방향 앞 장애물 미리 경고 */
function aheadWarn(S,dx,dz,r,hb,dist){ var L=Math.hypot(dx,dz); if(L<0.1) return; var t=S._wt||0; if(ACT._t-t<0.5) return; S._wt=ACT._t; var d=dist||10, nx=S.x+dx/L*d, nz=S.z+dz/L*d; if(AC.top(nx,nz,r)>S.y-hb){ ACT.warn('⚠ 앞에 장애물이 있어요!',0.8); ACT.sfx('warn'); } }
function dirFromJoy(joy){ var mag=joy.active?Math.hypot(joy.dx,joy.dy):0; return {mag:mag,dx:mag>0.1?-joy.dx:0,dz:mag>0.1?-joy.dy:0}; }
/* 공용: 지도 경계 안으로 */
function inBounds(x,z,m){ var t=AC.town(); return {x:clamp(x,t.minX+m,t.maxX-m),z:clamp(z,t.minZ+m,t.maxZ-m)}; }

ACT.dbg=ACT.dbg||{};
/* ═══════════════ 🎈 열기구 (개선) ═══════════════ */
var BAL=window.BALLOON; var BS={x:0,y:0,z:0,vx:0,vz:0,tgt:26,landing:false,seen:{},n:0,maxY:0,t:0,ad:{dir:0},stuck:0,_bt:0};
var BR=1.35, BHB=0.45;
function balPadSafe(){ if(!BAL) return; var p=BAL.pad; if(AC.groundOK(p.x,p.z,3.0)&&AC.footDist(p.x,p.z)>=8) return; var s=AC.findLand(p.x,p.z,{R:3.2,maxR:160}); if(!s) return;
  var root=G3.scene.getObjectByName('balloon'); if(root){ root.position.x+=s.x-p.x; root.position.z+=s.z-p.z; root.position.y+=s.gh-(BAL.padGh||0); } p.x=s.x; p.z=s.z; BAL.padGh=s.gh; }
var balDef=ACT.define({id:'balloon',emoji:'🎈',name:'열기구 하늘 여행',kind:'air',btn:'🛬 착륙하기',stamp:['ax_balloon','🎈','열기구 승객','열기구 타고 착륙까지'],
  init:function(){ if(!BAL) return; balPadSafe(); AC.addSite(BAL.pad.x,BAL.pad.z,6); BAL.safeChecked=true; },
  start:function(P,M3,D3){ var pd=BAL.pad, g=GHf(pd.x,pd.z); BS.x=pd.x; BS.z=pd.z; BS.y=g; BS.vx=BS.vz=0; BS.tgt=26; BS.landing=false; BS.seen={}; BS.n=0; BS.maxY=0; BS.t=0; BS.stuck=0;
    BAL.riding=true; BAL.landing=false; BAL.x=BS.x; BAL.z=BS.z; BAL.alt=BS.y; BAL.vx=BAL.vz=0; BAL._t=0; ACT.altUI(true,BS.ad); ACT.sfx('whoosh'); ACT.loop('wind',0.2,0.2); ACT.toast('🎈 열기구가 떠올라요! 조이스틱으로 날고 ▲▼로 높이를 바꿔요'); },
  step:function(dt,joy,P,M3,D3){ BS.t+=dt; BAL._t=BS.t; var j=dirFromJoy(joy), SP=7, tvx=0, tvz=0, gP=GHf(BS.x,BS.z), tmp;
    var pd=BAL.pad, dpad=Math.hypot(pd.x-BS.x,pd.z-BS.z);
    if(BS.landing){ var dx=pd.x-BS.x, dz=pd.z-BS.z; if(dpad>1.2){ var sp=Math.min(SP,dpad*1.2+1); tvx=dx/dpad*sp; tvz=dz/dpad*sp; }
      var need=AC.maxTopAlong(BS.x,BS.z,pd.x,pd.z,BR+1)+BHB+4; var want=dpad>10?Math.max(BS.y,need):(dpad>1.6?Math.max(GHf(pd.x,pd.z)+0.1,GHf(pd.x,pd.z)+dpad*1.4):GHf(pd.x,pd.z)+0.1);
      if(BS.stuck>4) want+=14; BS.tgt=clamp(want,GHf(pd.x,pd.z),170); }
    else { if(j.mag>0.1){ tvx=j.dx*SP*Math.min(1,j.mag*1.1); tvz=j.dz*SP*Math.min(1,j.mag*1.1); }
      if(BS.ad.dir) BS.tgt=clamp(BS.tgt+BS.ad.dir*5*dt,gP+7,72); }
    var k=Math.min(1,dt*1.6); BS.vx+=(tvx-BS.vx)*k; BS.vz+=(tvz-BS.vz)*k;
    var ny=BS.y+clamp(BS.tgt-BS.y,-3.2*dt,3.4*dt), nx=BS.x+BS.vx*dt, nz=BS.z+BS.vz*dt, b=inBounds(nx,nz,6); nx=b.x; nz=b.z;
    var o=AC.slide(BS,nx,ny,nz,BR,BHB); if(o.hit){ bumpReact(BS,o); BS.stuck+=dt; } else BS.stuck=Math.max(0,BS.stuck-dt*2);
    if(stuckWatch(BS,dt,tvx,tvz,o.x-BS.x,o.z-BS.z,BR,BHB,o.floor,function(){ BS.tgt=clamp(BS.y+9,gP+7,170); })){ o.x=BS.x; o.y=BS.y; o.z=BS.z; }
    var mvd=Math.hypot(o.x-BS.x,o.z-BS.z)/Math.max(dt,1e-4); BS.x=o.x; BS.y=o.y; BS.z=o.z; if(BS.landing&&mvd<0.4) BS.stuck+=dt;
    BS.vx=(o.x===nx)?BS.vx:BS.vx*0.3; BS.vz=(o.z===nz)?BS.vz:BS.vz*0.3;
    if(!BS.landing&&j.mag>0.1) aheadWarn(BS,BS.vx,BS.vz,BR,BHB,9);
    if(BS.y>BS.maxY) BS.maxY=BS.y; BAL.x=BS.x; BAL.z=BS.z; BAL.alt=BS.y; BAL.vx=BS.vx; BAL.vz=BS.vz; ACT.vx=BS.vx; ACT.vz=BS.vz;
    ACT.seat(P,M3,D3,BS.x,BS.y+(window.BOATMODEL?.16:0.32+Math.sin(BS.t*1.7)*0.04),BS.z,0,window.BOATMODEL?[[.27,0,.06],[-.27,0,.06],[0,.30,-.30]]:[[0.28,0,0],[-0.28,0,0],[0,0.1,-0.34]]); ACT.camY(BS.y,P); P.dir=BS.vx>0.3?-1:(BS.vx<-0.3?1:P.dir);
    // 명소 안내(가까운 이름 있는 건물 위를 지날 때)
    if(!BS.landing&&BS.t-(BS._nt||0)>1.2){ BS._nt=BS.t; var nb=AC.nearBld(BS.x,BS.z); if(nb&&nb.d<45&&!BS.seen[nb.b.id]){ BS.seen[nb.b.id]=1; BS.n++; ACT.toast('📍 '+nb.b.name+' 위를 지나가요'); ACT.sfx('ding'); } }
    ACT.loop('wind',0.15+Math.hypot(BS.vx,BS.vz)/14,Math.hypot(BS.vx,BS.vz)/7); if(((BS.t*0.35)%1)<dt*0.35&&!BS.landing) ACT.sfx('whoosh');
    ACT.hud('🎈 열기구  고도 '+Math.round(BS.y-gP)+'m',BS.landing?'착륙장으로 돌아가는 중 · 남은 거리 '+Math.round(dpad)+'m':'지나간 명소 '+BS.n+'곳 · ▲▼ 고도 / 조이스틱 이동',null);
    if(BS.landing&&dpad<2&&BS.y-(AC.top(BS.x,BS.z,BR)+BHB+0.02)<0.35){ var n=BS.n, tt=BS.t, my=BS.maxY; BAL.riding=false; BAL.alt=0; ACT.finish({title:'즐거운 하늘 여행이었어요!',emoji:'🎈',lines:['📍 지나간 명소 '+n+'곳','⏱️ 비행 시간 '+Math.round(tt)+'초','⛰️ 최고 높이 '+Math.round(my)+'m'],rank:n>=8?'S':n>=5?'A':n>=2?'B':'C',bells:Math.min(220,20+n*18+Math.min(60,Math.round(tt/3))),medal:n>=8,best:{key:'places',val:n,higher:true}}); } },
  leave:function(){ if(!BS.landing){ BS.landing=true; BS.stuck=0; ACT.toast('🛬 착륙장으로 돌아가요'); } },
  exit:function(){ return [BAL.pad.x,BAL.pad.z-2.4]; },
  cleanup:function(){ BAL.riding=false; BAL.landing=false; BAL.alt=0; BAL.vx=BAL.vz=0; var p=BAL.pad; BAL.x=p.x; BAL.z=p.z; var s=st(), a=AC.landSpot(p.x,p.z-2.4,0.8,20); ACT._dm=a; setTimeout(function(){ ACT.dismount(a[0],a[1]); },0); }
});
// 기존 index.html 훅(BALLOON.board / land)을 새 흐름으로 연결
if(BAL){ BAL.board=function(P,M3,D3){ ACT.start('balloon'); }; BAL.land=function(){ if(ACT.cur&&ACT.cur.id==='balloon') balDef.leave(); }; BAL.drive=function(){}; }

/* ═══════════════ 공용: 이륙장 시설 + 자동 귀환 착륙 ═══════════════ */
function mkPadFx(root,site,color,text,face){ var m=ACT.marker(root,site.x,site.z,color,text,site.gh); return m; }
/* 공중 탈것의 '귀환 착륙': 선 아래 최대 높이를 넘겨 날아가 패드 위에서 내려앉는다 */
function autoReturn(S,dt,pad,SP,r,hb,maxAlt){ var dx=pad.x-S.x, dz=pad.z-S.z, d=Math.hypot(dx,dz), g=GHf(pad.x,pad.z), tvx=0,tvz=0;
  if(d>1.2){ var sp=Math.min(SP,d*1.2+1.5); tvx=dx/d*sp; tvz=dz/d*sp; }
  var need=AC.maxTopAlong(S.x,S.z,pad.x,pad.z,r+1)+hb+3, want=d>10?Math.max(S.y,need):(d>1.5?g+0.3+d*1.2:g+0.3); if((S.stuck||0)>4) want+=12; var ty=clamp(want,g+0.3,maxAlt||170);
  return {tvx:tvx,tvz:tvz,ty:ty,d:d}; }

/* ═══════════════ 🪂 패러글라이딩 — 활공해서 표적에 정확히 착지 ═══════════════ */
var PG={ad:{dir:0},S:{x:0,y:0,z:0,h:0,speed:9,roll:0,vx:0,vz:0,t:0,_bt:0,th:0,sink:0,run:0},site:null,lv:1,tgt:null,therm:[],root:null,canopy:null,tgtMesh:null,thMesh:[],beam:null,ended:false,over:0};
var PGL=[{D:95,th:0,R:7,name:'초급'},{D:150,th:2,R:5.5,name:'중급'},{D:215,th:3,R:4.2,name:'고급'}];
function mkParaModel(root){ if(window.BOATMODEL&&BOATMODEL.para) return BOATMODEL.para(root); var g=new T.Group(); g.name='act_para';
  var cv=document.createElement('canvas'); cv.width=256; cv.height=64; var x=cv.getContext('2d'); var cols=['#ff4a6a','#fff3e0','#ffb020','#fff3e0','#2aa0ff','#fff3e0','#3acb7a','#fff3e0']; for(var i=0;i<8;i++){ x.fillStyle=cols[i]; x.fillRect(i*32,0,33,64); }
  var tx=new T.CanvasTexture(cv); if(T.sRGBEncoding) tx.encoding=T.sRGBEncoding; var cm=new T.MeshStandardMaterial({map:tx,roughness:0.75,side:T.DoubleSide});
  var ge=new T.SphereGeometry(1,20,8,0,PI*2,0,PI/2); var can=new T.Mesh(ge,cm); can.scale.set(2.9,1.0,1.15); can.position.y=3.0; g.add(can); g.userData.can=can;
  [[-2.3,-0.4],[-1.2,0.5],[1.2,0.5],[2.3,-0.4]].forEach(function(p){ var L=cy(g,0xd8d8d8,p[0]*0.5,1.55,p[1]*0.3,0.012,0.012,3.0,4); L.rotation.z=-p[0]*0.09; L.rotation.x=p[1]*0.09; });
  bx(g,0x3a3a46,0,-0.12,0,0.9,0.08,0.7); bx(g,0xe8453f,0,0.35,-0.34,0.7,0.5,0.1); g.userData.pilots=true; g.scale.setScalar(0.55); root.add(g); return g; }
function pgSite(){ var best=null, c=[]; var t=AC.town(); for(var x=HUBX-420;x<=HUBX+420;x+=14) for(var z=HUBZ-300;z<=HUBZ+420;z+=14){ if(!AC.inTown(x,z,40)) continue; c.push([GHf(x,z),x,z]); }
  c.sort(function(a,b){ return b[0]-a[0]; }); var tried=0; for(var i=0;i<c.length&&tried<160;i++){ if(c[i][0]<2.5) break; tried++; var s=AC.findLand(c[i][1],c[i][2],{R:3.2,maxR:10,step:3,minB:[16,9],slope:0.9}); if(s&&!AC.sites.some(function(q){ return Math.hypot(q[0]-s.x,q[1]-s.z)<20; })) return s; }
  return AC.findLand(HUBX+40,HUBZ+40,{R:3.2,maxR:300})||AC.findLand(HUBX+40,HUBZ+40,{R:3.2,maxR:600,minB:[9,4],minRoad:1,slope:1.2})||AC.findLand(HUBX,HUBZ,{R:2.4,maxR:900,minB:[4],minRoad:0,slope:2}); }   // 지도가 바뀌어도 이륙장이 항상 생기도록 단계적으로 조건을 낮춘다
var PGK=[1.3,0.95,0.78];
function pgPlan(lv){ var L=PGL[lv-1], s=PG.site, best=null;
  for(var k=0;k<24;k++){ var a=k/24*PI*2+0.3; for(var f=1;f>=0.55;f-=0.15){ var D=L.D*f, ex=s.x+Math.sin(a)*D, ez=s.z+Math.cos(a)*D, tl=AC.findLand(ex,ez,{R:Math.min(L.R,5)+0.5,maxR:16,step:3,minB:[25,16,9],minRoad:2,slope:0.5}); if(!tl) continue;
      var Dd=Math.hypot(tl.x-s.x,tl.z-s.z), y0=Math.max(s.gh+9,tl.gh+4+Dd*(1.15/9)*PGK[lv-1]), ex2=s.x+(tl.x-s.x)*0.85, ez2=s.z+(tl.z-s.z)*0.85, path=[[s.x,y0,s.z],[ex2,y0-Dd*0.85*1.15/9+L.th*7,ez2]]; var rc=AC.routeClear(path,{mode:'clearance',r:2.4,hb:2.5,step:2}); if(rc.bad===0){ return {tl:tl,a:a,D:Dd,y0:y0,bad:0}; } if(!best||rc.bad<best.bad) best={tl:tl,a:a,D:Dd,y0:y0,bad:rc.bad}; } }
  return best; }
ACT.define({id:'paraglide',emoji:'🪂',name:'패러글라이딩',kind:'air',btn:'⬇ 포기하고 내리기',stamp:['ax_para','🪂','하늘의 활공가','패러글라이딩 표적 착지 성공'],
  init:function(G){ var s=pgSite(); if(!s) return; PG.site=s; PG.root=ACT.root('para'); AC.addSite(s.x,s.z,7);
    ACT.marker(PG.root,s.x,s.z,0xe8453f,'🪂 패러글라이딩\n이륙장',s.gh); var ramp=bx(PG.root,0xb98a55,s.x,s.gh+0.35,s.z+1.9,3.0,0.12,2.4); ramp.rotation.x=-0.18; [-1.4,1.4].forEach(function(dx){ bx(PG.root,0x8a6238,s.x+dx,s.gh+0.2,s.z+1.9,0.12,0.4,2.4).rotation.x=-0.18; });
    bx(PG.root,0xe8453f,s.x+3.2,s.gh+0.9,s.z-1,0.06,1.8,0.06); var flag=bx(PG.root,0xffd23a,s.x+3.2,s.gh+1.5,s.z-1.3,0.04,0.34,0.6); PG.flag=flag;
    PG.model=mkParaModel(PG.root); PG.model.visible=false;
    var tm=new T.Group(); tm.visible=false; PG.tgtMesh=tm; [[1.0,0xffffff],[0.66,0xe8453f],[0.33,0xffd23a]].forEach(function(q,i){ var d=new T.Mesh(new T.CircleGeometry(q[0],36),new T.MeshBasicMaterial({color:q[1],side:T.DoubleSide,transparent:true,opacity:0.92,depthWrite:false})); d.rotation.x=-PI/2; d.position.y=0.1+i*0.02; d.renderOrder=3+i; tm.add(d); }); tm.userData.rings=tm.children.slice(); PG.root.add(tm);
    var beam=new T.Mesh(new T.CylinderGeometry(0.5,0.5,40,10,1,true),new T.MeshBasicMaterial({color:0xff6a6a,transparent:true,opacity:0.22,depthWrite:false,side:T.DoubleSide})); beam.visible=false; PG.beam=beam; PG.root.add(beam);
    for(var i=0;i<3;i++){ var th=new T.Mesh(new T.CylinderGeometry(7,7,34,18,1,true),new T.MeshBasicMaterial({color:0xfff0a0,transparent:true,opacity:0.12,depthWrite:false,side:T.DoubleSide})); th.visible=false; PG.root.add(th); PG.thMesh.push(th); }
    ACT.stop(ACT.defs.paraglide,s.x,s.z-0.3,'🪂 패러글라이딩 타기 (활공 착지)'); },
  start:function(P,M3,D3){ var sv=ACT.save(); PG.lv=clamp(sv.lv.para||1,1,3); var pl=pgPlan(PG.lv); if(!pl){ ACT.toast('지금은 안전하게 날 수 있는 코스가 없어요'); return false; } var s=PG.site, L=PGL[PG.lv-1], S=PG.S;
    PG.tgt={x:pl.tl.x,z:pl.tl.z,R:L.R,gh:pl.tl.gh}; PG.plan=pl; S.x=s.x; S.z=s.z+1.4; S.y=s.gh+0.9; S.h=pl.a; S.speed=9; S.roll=0; S.vx=S.vz=0; S.t=0; S.sink=0; S.run=0; S.th=0; S.stuck=0; S._bt=0; PG.ended=false; PG.over=0; PG.y0=pl.y0; PG.flown=0; PG.ad.dir=0;
    PG.therm=[]; for(var i=0;i<L.th;i++){ var u=(i+1)/(L.th+1), tx=s.x+(PG.tgt.x-s.x)*u+Math.cos(pl.a)*((i%2?1:-1)*12), tz=s.z+(PG.tgt.z-s.z)*u-Math.sin(pl.a)*((i%2?1:-1)*12); var ok=!AC.blocked3(tx,pl.y0-8,tz,8,1)&&AC.groundOK(tx,tz,0.5); if(!ok){ tx=s.x+(PG.tgt.x-s.x)*u; tz=s.z+(PG.tgt.z-s.z)*u; } PG.therm.push({x:tx,z:tz,got:false,t:0}); }
    PG.thMesh.forEach(function(m,i){ var t=PG.therm[i]; m.visible=!!t; if(t) m.position.set(t.x,GHf(t.x,t.z)+17,t.z); });
    PG.tgtMesh.position.set(PG.tgt.x,PG.tgt.gh,PG.tgt.z); PG.tgtMesh.scale.set(L.R,1,L.R); PG.tgtMesh.visible=true; PG.beam.position.set(PG.tgt.x,PG.tgt.gh+20,PG.tgt.z); PG.beam.visible=true; PG.model.visible=true;
    ACT.altUI(true,PG.ad); ACT.sfx('whoosh'); ACT.loop('wind',0.3,0.3); ACT.toast('🪂 '+L.name+' 코스! 빨간 표적에 사뿐히 내려앉아요'+(L.th?' · 노란 상승기류(☀️)를 타면 높이를 벌어요':'')+' · ▲느리게 ▼급강하'); },
  step:function(dt,joy,P,M3,D3){ var S=PG.S, tg=PG.tgt, L=PGL[PG.lv-1]; S.t+=dt; var j=dirFromJoy(joy), gl=AC.top(S.x,S.z,0.5), nx,ny,nz;
    if(S.run<3){ // 이륙: 램프를 달리다 떠오름
      S.run+=dt; var u=Math.min(1,S.run/3), e=u*u*(3-2*u); S.speed=4+5*e; nx=S.x+Math.sin(S.h)*S.speed*dt; nz=S.z+Math.cos(S.h)*S.speed*dt; ny=PG.site.gh+0.9+(PG.y0-PG.site.gh-0.9)*e; }
    else { var tvh=S.h; if(j.mag>0.12){ var hd=Math.atan2(j.dx,j.dz), dh=wrap(hd-S.h); S.h=wrap(S.h+clamp(dh,-1.25*dt,1.25*dt)); S.roll+=(clamp(dh,-0.6,0.6)*0.7-S.roll)*Math.min(1,dt*4); } else S.roll+=(0-S.roll)*Math.min(1,dt*3);
      var agl=S.y-gl, sink=1.15, lift=0; PG.therm.forEach(function(t){ var d=Math.hypot(S.x-t.x,S.z-t.z); if(d<9&&S.y<PG.y0+22){ lift=Math.max(lift,(1-d/9)*5.2); if(!t.got&&d<6){ t.got=true; S.th++; ACT.sfx('ding'); ACT.toast('☀️ 상승기류! 빙글빙글 돌며 높이를 벌어요'); } } });
      var flare=agl<3.2?clamp(1-agl/3.2,0,1):0, bsp=9, bsk=sink; if(PG.ad.dir>0){ bsp=6.5; bsk=0.85; } else if(PG.ad.dir<0){ bsp=8.4; bsk=3.1; } S.speed+=((bsp-flare*4)-S.speed)*Math.min(1,dt*2.5); S.sink+=((bsk*(1-flare*0.8)-lift)-S.sink)*Math.min(1,dt*3);
      nx=S.x+Math.sin(S.h)*S.speed*dt; nz=S.z+Math.cos(S.h)*S.speed*dt; ny=S.y-S.sink*dt; var b=inBounds(nx,nz,8); nx=b.x; nz=b.z; }
    var o=AC.slide(S,nx,ny,nz,1.2,0.35); if(o.hit&&!o.floor){ bumpReact(S,o); deflect(S,o,dt); }
    if(S.run>=3&&stuckWatch(S,dt,Math.sin(S.h)*S.speed,Math.cos(S.h)*S.speed,o.x-S.x,o.z-S.z,1.2,0.35,o.floor,function(){ S.h=wrap(S.h+1.0); })){ o.x=S.x; o.y=S.y; o.z=S.z; }
    S.x=o.x; S.y=o.y; S.z=o.z; var dxm=Math.sin(S.h)*S.speed, dzm=Math.cos(S.h)*S.speed; ACT.vx=dxm; ACT.vz=dzm; S.vx=dxm; S.vz=dzm;
    if(S.run>=3&&j.mag>0.1) aheadWarn(S,dxm,dzm,1.2,0.35,12);
    // 모델·좌석
    var m=PG.model; m.position.set(S.x,S.y-0.05,S.z); var ps=m.userData.seats; m.rotation.set(0,S.h,S.roll*0.6,'YXZ'); m.rotation.y=S.h; m.rotation.z=-S.roll*0.5; m.userData.can.rotation.z=0;
    ACT.seat(P,M3,D3,S.x,ps?S.y-0.05:S.y+0.18,S.z,S.h||1e-4,ps||[[0.22,0,0.02],[-0.22,0,0.02],[0,0.05,-0.5]]); ACT.camY(S.y,P); P.dir=dxm>0.3?-1:(dxm<-0.3?1:P.dir);
    ACT.loop('wind',0.2+S.speed/20,S.speed/12); var agl2=S.y-AC.top(S.x,S.z,0.5); var dT=Math.hypot(S.x-tg.x,S.z-tg.z);
    ACT.hud('🪂 표적까지 '+Math.round(dT)+'m  · 높이 '+Math.round(agl2)+'m','상승기류 '+S.th+'/'+PG.therm.length+' · ▲느리게 ▼급강하',null);
    for(var ti=0;ti<PG.therm.length;ti++){ var t=PG.therm[ti]; if(((performance.now()/70)|0)%3===0){ var a=Math.random()*6.28; ACT.emit(t.x+Math.cos(a)*5,GHf(t.x,t.z)+1,t.z+Math.sin(a)*5,0,5.5,0,2.4,[0.9,0.8,0.3]); } }
    // 착지 판정
    if(S.run>=3&&o.floor&&(agl2<0.9||o.y<=AC.top(S.x,S.z,0.5)+0.5)){ landPara(P); } },
  leave:function(){ ACT.abort(); }, exit:function(){ return [PG.S.x,PG.S.z]; },
  cleanup:function(){ if(PG.model) PG.model.visible=false; if(PG.tgtMesh) PG.tgtMesh.visible=false; if(PG.beam) PG.beam.visible=false; PG.thMesh.forEach(function(m){ m.visible=false; }); },
  idle:function(dt){ if(PG.flag&&!ACT.riding&&PG.site){ PG.flag.rotation.y=Math.sin(performance.now()*0.003)*0.4; } }
});
function landPara(P){ var S=PG.S, tg=PG.tgt, d=Math.hypot(S.x-tg.x,S.z-tg.z), wet=COL.inWater(S.x,S.z), roof=S.y>GHf(S.x,S.z)+2.2, sc;
  if(wet) sc=15; else if(d<=tg.R*0.22) sc=100; else if(d<=tg.R*0.5) sc=82; else if(d<=tg.R) sc=62; else sc=Math.max(5,Math.round(45-(d-tg.R)*1.2)); if(roof) sc=Math.min(sc,25);
  var th=Math.min(3,S.th), total=Math.min(100,sc+th*3); var rank=total>=95?'S':total>=75?'A':total>=50?'B':'C', ok=total>=50, lines=[];
  lines.push(wet?'💦 물에 풍덩! 표적 대신 호수에 내렸어요':(roof?'🏢 지붕에 내려앉았어요':'🎯 표적 중심까지 '+d.toFixed(1)+'m'));
  if(S.th) lines.push('☀️ 상승기류 '+S.th+'번 탔어요 (+'+th*3+')'); lines.push('🏁 코스: '+PGL[PG.lv-1].name+' (표적 '+Math.round(PG.plan.D)+'m)');
  var sv=ACT.save(); if(ok&&PG.lv<3){ sv.lv.para=PG.lv+1; lines.push('⬆️ 다음 코스가 열렸어요: '+PGL[PG.lv].name); }
  var spot=AC.landSpot(S.x,S.z,0.8,40); ACT._exitAt=spot; ACT.sfx2(ok?'fan':'fail'); ACT.burst(S.x,S.y+1,S.z,14,[1,0.9,0.4],3.5);
  ACT.finish({title:'패러글라이딩 착지!',emoji:'🪂',rank:rank,score:total,scoreText:total+'점',lines:lines,ok:ok,bells:Math.round(30+total*1.7),medal:rank==='S',best:{key:'score',val:total,higher:true}});
  setTimeout(function(){ ACT.dismount(spot[0],spot[1]); },0); }

/* ═══════════════ 🪁 행글라이더 링 레이스 — 고리를 통과하며 급강하·플레어로 속도 조절 ═══════════════ */
var HG={S:{x:0,y:0,z:0,h:0,speed:14,pitch:0,roll:0,t:0,run:0,stuck:0,_bt:0},site:null,rings:[],ringM:[],root:null,model:null,ad:{dir:0},idx:0,passed:0,lap:0,ended:false};
function mkHangModel(root){ if(window.BOATMODEL) return BOATMODEL.hang(root); var g=new T.Group(); var geo=new T.BufferGeometry(); var v=new Float32Array([0,0.5,2.2, -3.4,0.1,-1.3, 0,0.4,-0.9,  0,0.5,2.2, 0,0.4,-0.9, 3.4,0.1,-1.3]); geo.setAttribute('position',new T.BufferAttribute(v,3)); geo.computeVertexNormals();
  var wing=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xff7a2a,side:T.DoubleSide,roughness:0.8})); g.add(wing); var stripe=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xfff3e0,side:T.DoubleSide,roughness:0.8})); stripe.scale.set(0.35,1.01,0.6); stripe.position.set(0,0.03,0.2); g.add(stripe); g.userData.wing=wing;
  cy(g,0xcfd4dc,0,0.2,0.2,0.03,0.03,2.6,5).rotation.x=PI/2; var a1=cy(g,0xcfd4dc,0,-0.5,0.4,0.025,0.025,1.5,5); a1.rotation.x=0.4; bx(g,0x3a3a46,0,-1.0,0.2,0.7,0.08,0.5); g.scale.setScalar(0.6); root.add(g); return g; }
function hgSite(){ var c=[]; for(var x=HUBX-420;x<=HUBX+420;x+=14) for(var z=HUBZ-300;z<=HUBZ+420;z+=14){ if(!AC.inTown(x,z,60)) continue; c.push([GHf(x,z),x,z]); } c.sort(function(a,b){ return b[0]-a[0]; });
  for(var i=0,tried=0;i<c.length&&tried<200;i++){ if(c[i][0]<1.5) break; tried++; var s=AC.findLand(c[i][1],c[i][2],{R:3.2,maxR:12,step:3,minB:[16,9],slope:0.9}); if(s&&!AC.sites.some(function(q){ return Math.hypot(q[0]-s.x,q[1]-s.z)<25; })) return s; }
  return AC.findLand(HUBX-60,HUBZ+30,{R:3.2,maxR:300}); }
function hgPlan(){ var s=HG.site, y0=s.gh+50, rings=[], h0=null, best=null;
  for(var at=0;at<40&&!best;at++){ rings=[]; var x=s.x, z=s.z, y=y0, h=(at*0.7)%6.28, okAll=true;
    for(var i=0;i<10;i++){ var found=false; for(var k=0;k<9;k++){ var dh=(k===0?0:(k%2?1:-1)*Math.ceil(k/2)*0.28)+(Math.random()-0.5)*0.2, hh=h+dh, D=70+Math.random()*25-(at>20?20:0), nx=x+Math.sin(hh)*D, nz=z+Math.cos(hh)*D, ny=y-4.5;
        if(!AC.inTown(nx,nz,30)) continue; var rc=AC.routeClear([[x,y-1,z],[nx,ny,nz]],{mode:'air',r:3.2,hb:2.5,step:3}); if(rc.bad===0&&!AC.blocked3(nx,ny,nz,8,1)&&AC.top(nx,nz,8)<ny-4){ rings.push({x:nx,y:ny,z:nz,h:hh}); x=nx; z=nz; y=ny; h=hh; found=true; break; } }
      if(!found){ okAll=false; break; } }
    if(okAll) best=rings; }
  return best; }
ACT.define({id:'hangglide',emoji:'🪁',name:'행글라이더 링 레이스',kind:'air',btn:'⬇ 포기하고 내리기',stamp:['ax_hang','🪁','링 레이서','행글라이더로 고리 7개 이상 통과'],
  init:function(G){ var s=hgSite(); if(!s) return; HG.site=s; HG.root=ACT.root('hang'); AC.addSite(s.x,s.z,7); ACT.marker(HG.root,s.x,s.z,0xff7a2a,'🪁 행글라이더\n링 레이스',s.gh);
    bx(HG.root,0xb98a55,s.x,s.gh+0.5,s.z+1.8,3.2,0.14,2.6).rotation.x=-0.22; HG.model=mkHangModel(HG.root); HG.model.visible=false;
    for(var i=0;i<10;i++){ var r=new T.Group(); var tr=new T.Mesh(new T.TorusGeometry(6,0.35,6,28),new T.MeshBasicMaterial({color:0xffc23a,transparent:true,opacity:0.9})); r.add(tr); r.userData.tr=tr; r.visible=false; HG.root.add(r); HG.ringM.push(r); }
    ACT.stop(ACT.defs.hangglide,s.x,s.z-0.3,'🪁 행글라이더 링 레이스'); },
  start:function(P,M3,D3){ var rings=hgPlan(); if(!rings){ ACT.toast('지금은 안전한 링 코스를 만들 수 없어요'); return false; } var s=HG.site, S=HG.S; HG.rings=rings; HG.idx=0; HG.passed=0; HG.ended=false;
    S.x=s.x; S.z=s.z+1.6; S.y=s.gh+1.0; S.h=Math.atan2(rings[0].x-s.x,rings[0].z-s.z); S.speed=5; S.pitch=0; S.roll=0; S.t=0; S.run=0; S.stuck=0; S._bt=0; HG.y0=s.gh+50;
    HG.ringM.forEach(function(m,i){ var r=rings[i]; m.visible=!!r; if(r){ m.position.set(r.x,r.y,r.z); m.rotation.y=r.h; m.userData.tr.material.color.setHex(i===0?0x7affc0:0xffc23a); m.userData.pass=false; m.scale.set(1,1,1); } }); HG.model.visible=true;
    HG.ad.dir=0; ACT.altUI(true,HG.ad); ACT.sfx('whoosh'); ACT.loop('wind',0.3,0.3); ACT.toast('🪁 초록 고리부터 차례로 통과해요! ▼ 급강하(빠름) / ▲ 플레어(느림)'); },
  step:function(dt,joy,P,M3,D3){ var S=HG.S, j=dirFromJoy(joy); S.t+=dt; var nx,ny,nz;
    if(S.run<3.2){ S.run+=dt; var u=Math.min(1,S.run/3.2), e=u*u*(3-2*u); S.speed=5+9*e; nx=S.x+Math.sin(S.h)*S.speed*dt; nz=S.z+Math.cos(S.h)*S.speed*dt; ny=HG.site.gh+1+(HG.y0-HG.site.gh-1)*e; }
    else { if(j.mag>0.12){ var hd=Math.atan2(j.dx,j.dz), dh=wrap(hd-S.h); S.h=wrap(S.h+clamp(dh,-1.5*dt,1.5*dt)); S.roll+=(clamp(dh,-0.7,0.7)-S.roll)*Math.min(1,dt*4); } else S.roll+=(0-S.roll)*Math.min(1,dt*3);
      var want=HG.ad.dir<0?1:(HG.ad.dir>0?-1:0); S.pitch+=(want-S.pitch)*Math.min(1,dt*2.5); var spd=14+S.pitch*8, sink=1.1+S.pitch*2.6; S.speed+=(spd-S.speed)*Math.min(1,dt*1.8);
      nx=S.x+Math.sin(S.h)*S.speed*dt; nz=S.z+Math.cos(S.h)*S.speed*dt; ny=S.y-sink*dt; var b=inBounds(nx,nz,8); nx=b.x; nz=b.z; }
    var o=AC.slide(S,nx,ny,nz,1.6,0.6); if(o.hit&&!o.floor){ bumpReact(S,o); deflect(S,o,dt); }
    if(S.run>=3.2&&stuckWatch(S,dt,Math.sin(S.h)*S.speed,Math.cos(S.h)*S.speed,o.x-S.x,o.z-S.z,1.6,0.6,o.floor,function(){ S.h=wrap(S.h+1.0); })){ o.x=S.x; o.y=S.y; o.z=S.z; } S.x=o.x; S.y=o.y; S.z=o.z; var dxm=Math.sin(S.h)*S.speed, dzm=Math.cos(S.h)*S.speed; ACT.vx=dxm; ACT.vz=dzm;
    var m=HG.model; m.position.set(S.x,S.y+0.6,S.z); m.rotation.set(-S.pitch*0.35,S.h,-S.roll*0.6,'YXZ'); var hs=m.userData.seats; if(hs) m.position.y=S.y+1.2; ACT.seat(P,M3,D3,S.x,hs?S.y+1.2:S.y-0.3,S.z,S.h||1e-4,hs||[[0.2,0,0.1],[-0.2,0,0.1],[0,0,-0.5]]); ACT.camY(S.y,P); P.dir=dxm>0.3?-1:(dxm<-0.3?1:P.dir);
    ACT.loop('wind',0.25+S.speed/22,S.speed/20);
    // 고리 판정
    var r=HG.rings[HG.idx]; if(r){ var d=Math.hypot(S.x-r.x,S.y-r.y,S.z-r.z); if(d<6.6){ HG.passed++; var rm=HG.ringM[HG.idx]; rm.userData.tr.material.color.setHex(0x7affc0); rm.userData.pass=true; ACT.sfx('gate'); ACT.burst(r.x,r.y,r.z,16,[0.6,1,0.8],4); HG.idx++; var nx2=HG.ringM[HG.idx]; if(nx2) nx2.userData.tr.material.color.setHex(0x7affc0); ACT.toast('⭕ '+HG.passed+'/10'); }
      else if(S.run>=3.2&&d>16&&((S.x-r.x)*Math.sin(r.h)+(S.z-r.z)*Math.cos(r.h))>6){ HG.ringM[HG.idx].userData.tr.material.color.setHex(0xaa4444); HG.idx++; ACT.sfx('warn'); ACT.toast('❌ 놓쳤어요'); var n3=HG.ringM[HG.idx]; if(n3) n3.userData.tr.material.color.setHex(0x7affc0); } }
    ACT.hud('🪁 고리 '+HG.passed+'/10  · 높이 '+Math.round(S.y-AC.top(S.x,S.z,0.5))+'m','속도 '+Math.round(S.speed*3.6)+'km/h · ▼급강하 ▲플레어',HG.passed/10);
    if(HG.idx>=HG.rings.length||(S.run>=3.2&&o.floor&&S.y-AC.top(S.x,S.z,0.5)<0.9)||S.t>130) endHang(); },
  leave:function(){ ACT.abort(); }, exit:function(){ return [HG.S.x,HG.S.z]; },
  cleanup:function(){ if(HG.model) HG.model.visible=false; HG.ringM.forEach(function(m){ m.visible=false; }); },
  idle:function(dt){ }
});
function endHang(){ if(HG.ended) return; HG.ended=true; var S=HG.S, n=HG.passed, t=Math.round(S.t), rank=n>=10?'S':n>=8?'A':n>=5?'B':'C', ok=n>=7; var spot=AC.landSpot(S.x,S.z,0.8,60);
  ACT.finish({title:'행글라이더 링 레이스',emoji:'🪁',rank:rank,score:n,scoreText:'고리 '+n+'/10',lines:['⏱️ 비행 시간 '+t+'초',(S.y-AC.top(S.x,S.z,0.5)<1?'🛬 착지로 마무리했어요':'🏁 코스 완주')],ok:ok,bells:Math.round(25+n*15+(n>=10?40:0)),medal:rank==='S',best:{key:'rings',val:n,higher:true}});
  setTimeout(function(){ ACT.dismount(spot[0],spot[1]); },0); }

/* ═══════════════ 🚁 헬리콥터 관광 — 고도 조절하며 상공 랜드마크 6곳 촬영 ═══════════════ */
var HC={S:{x:0,y:0,z:0,h:0,vx:0,vz:0,vy:0,t:0,tilt:0,stuck:0,_bt:0,speed:0},site:null,pad:null,root:null,model:null,rotor:null,ad:{dir:0},tour:[],got:0,landing:false,ended:false,hold:0};
/* 관광 헬기: 앞은 둥근 유리창, 뒤는 엔진실과 꼬리붐. 사람이 안에 앉는 크기(길이 약 4.6, 회전날개 지름 5.6) */
function mkHeli2(root){ var K=RIDEMODEL.kit, g=new T.Group(), R=0xc8322a, W=0xf0f1ee, D=0x24272c, S=0xa8adb2, o=[];
  function sph(p0,pl,t0,tl,sx,sy,sz,y,z){ var q=new T.SphereGeometry(1,28,14,p0,pl,t0,tl); q.scale(sx,sy,sz); q.translate(0,y,z||0); return q; }
  o.push([sph(0,PI*2,PI/2,PI/2,.64,.62,1.22,.92),R],[sph(PI,PI,0,PI/2,.64,.76,1.22,.92),R],[sph(0,PI*2,PI*.47,PI*.05,.648,.62,1.232,.92),W],[sph(0,PI*2,0,PI,.30,.20,.72,1.70,-.18),R],[K.bx(1.06,.03,1.75,0,.44,.02),D],[K.bx(.92,.24,.18,0,.80,.86,.2),D],[K.bx(.07,.06,1.0,0,1.665,.42,.32),R]);
  o.push([K.rod([0,1.12,-.95],[0,1.38,-3.05],.20,.075,14),R],[K.bx(.05,.72,.36,0,1.62,-3.10,.35),R],[K.bx(.95,.035,.24,0,1.36,-2.55),W],[K.bx(.04,.30,.22,0,1.18,-3.02,-.4),R],[K.rod([0,1.85,-.12],[0,2.06,-.12],.045),S],[K.rod([.16,1.70,-.70],[.20,1.76,-1.02],.06,.07,10),S]);
  [-1,1].forEach(function(s){ o.push([K.rod([s*.62,.07,-1.05],[s*.62,.07,1.05],.032),D],[K.rod([s*.62,.07,1.05],[s*.62,.17,1.24],.032),D],[K.rod([s*.62,.07,.55],[s*.36,.46,.50],.026),S],[K.rod([s*.62,.07,-.55],[s*.36,.46,-.50],.026),S],[K.bx(.38,.09,.36,s*.27,.53,.30),D],[K.bx(.36,.46,.07,s*.27,.80,.10,-.12),D],[K.bx(.012,.55,.03,s*.632,1.0,.02),D],[K.bx(.02,.03,.12,s*.645,.93,-.10),S]); });
  o.push([K.bx(.80,.09,.32,0,.53,-.42),D],[K.bx(.80,.44,.07,0,.78,-.60,-.12),D]); var m=new T.Mesh(K.merge(o),K.mat()); m.material=m.material.clone(); m.material=G3.curveMat(m.material); m.material.side=T.DoubleSide; g.add(m);
  var gl=new T.Mesh(sph(0,PI,0,PI/2,.638,.758,1.216,.92),G3.curveMat(new T.MeshStandardMaterial({color:0xa8c8d6,transparent:true,opacity:.22,roughness:.06,metalness:.1,depthWrite:false,side:T.DoubleSide}))); gl.renderOrder=3; g.add(gl);
  var rot=new T.Group(); rot.position.set(0,2.07,-.12); var rl=[[K.rod([0,-.03,0],[0,.05,0],.09),S]]; for(var i=0;i<4;i++){ var a=i*PI/2, b=K.bx(.15,.018,2.62,0,.02,1.46,0,0,.06); b.rotateY(a); rl.push([b,D]); var e=K.bx(.15,.019,.18,0,.02,2.66,0,0,.06); e.rotateY(a); rl.push([e,0xe8b020]); } rot.add(new T.Mesh(K.merge(rl),K.mat())); g.add(rot); g.userData.rot=rot;
  var tr=new T.Group(); tr.position.set(.09,1.62,-3.10); tr.add(new T.Mesh(K.merge([[K.bx(.02,.92,.08,0,0,0),D],[K.bx(.02,.08,.92,0,0,0),D],[K.rod([-.05,0,0],[.02,0,0],.03),S]]),K.mat())); g.add(tr); g.userData.tr=tr; g.userData.seats=1; root.add(g); return g; }
function mkHeliModel(root){ if(window.RIDEMODEL&&RIDEMODEL.kit) return mkHeli2(root); var g=new T.Group(); var body=sp(g,0xe84a3a,0,0.9,0,1.0,1.15,0.8,1.5); body.scale.set(1.0,0.85,1.6); sp(g,0xcfe8ff,0,1.05,0.55,0.55).scale.set(1.0,0.75,0.9); bx(g,0xe84a3a,0,1.1,-1.8,0.28,0.32,2.2); bx(g,0xe84a3a,0,1.55,-2.8,0.1,0.6,0.5); bx(g,0xfff3d0,0,0.9,0,1.62,0.1,1.2);
  var rot=new T.Group(); rot.position.set(0,1.95,0); bx(rot,0x3a3a46,0,0,0,5.6,0.05,0.18); bx(rot,0x3a3a46,0,0,0,0.18,0.05,5.6); cy(rot,0x555,0,-0.1,0,0.06,0.06,0.3,6); g.add(rot); g.userData.rot=rot; [-0.62,0.62].forEach(function(x){ bx(g,0x555a66,x,0.15,0,0.07,0.07,2.0); bx(g,0x555a66,x,0.45,0.4,0.05,0.5,0.05); bx(g,0x555a66,x,0.45,-0.4,0.05,0.5,0.05); });
  var tr=new T.Group(); tr.position.set(0.12,1.6,-2.8); bx(tr,0x3a3a46,0,0,0,0.04,0.7,0.1); g.add(tr); g.userData.tr=tr; g.scale.setScalar(0.62); root.add(g); return g; }
function hcTour(){ var L=(window.BLD_REG||[]).filter(function(b){ return b.name&&b.x!=null&&Math.hypot(b.x-HC.pad.x,b.z-HC.pad.z)<650&&Math.hypot(b.x-HC.pad.x,b.z-HC.pad.z)>45; });
  L.forEach(function(b){ b._sc=AC.bldHeight(b)+Math.min(14,(b.hw||2)*0.4); }); L.sort(function(a,b){ return b._sc-a._sc; }); var pick=[]; for(var i=0;i<L.length&&pick.length<6;i++){ var b=L[i]; if(pick.every(function(q){ return Math.hypot(q.x-b.x,q.z-b.z)>85; })){ var h=AC.bldHeight(b), by=h+8; if(by>140) continue; pick.push({x:b.x,z:b.z,y:by,name:b.name,top:h,done:false}); } }
  return pick; }
ACT.define({id:'heli',emoji:'🚁',name:'헬리콥터 하늘 관광',kind:'air',btn:'🛬 착륙하기',stamp:['ax_heli','🚁','하늘 관광객','헬기로 랜드마크 4곳 이상 촬영'],
  init:function(G){ var a=anchor(2,5,70), s=AC.findLand(a[0],a[1],{R:4.2,maxR:200}); if(!s) return; HC.site=s; HC.pad={x:s.x,z:s.z}; HC.root=ACT.root('heli'); AC.addSite(s.x,s.z,9);
    var base=new T.Mesh(new T.CylinderGeometry(4,4,0.14,32),M(0x6a707c)); base.position.set(s.x,s.gh+0.07,s.z); HC.root.add(base); var H=new T.Mesh(new T.RingGeometry(1.3,1.7,24),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide})); H.rotation.x=-PI/2; H.position.set(s.x,s.gh+0.16,s.z); HC.root.add(H); bx(HC.root,0xffffff,s.x,s.gh+0.16,s.z,0.3,0.02,2.2); bx(HC.root,0xffffff,s.x-0.9,s.gh+0.16,s.z,0.3,0.02,2.2); bx(HC.root,0xffffff,s.x-0.45,s.gh+0.16,s.z,1.2,0.02,0.3);
    ACT.marker(HC.root,s.x+4.8,s.z,0xe84a3a,'🚁 헬기 관광\n헬리포트',s.gh); HC.model=mkHeliModel(HC.root); HC.model.position.set(s.x,s.gh+0.14,s.z); HC.rotor=HC.model.userData.rot;
    for(var i=0;i<6;i++){ var bm=new T.Mesh(new T.TorusGeometry(5,0.3,6,24),new T.MeshBasicMaterial({color:0x6ad0ff,transparent:true,opacity:0.85})); bm.rotation.x=PI/2; bm.visible=false; HC.root.add(bm); (HC.beacons=HC.beacons||[]).push(bm); }
    ACT.stop(ACT.defs.heli,s.x+4.8,s.z-2.4,'🚁 헬리콥터 하늘 관광'); },
  start:function(P,M3,D3){ var S=HC.S, s=HC.site; HC.tour=hcTour(); if(HC.tour.length<3){ ACT.toast('관광할 랜드마크를 찾지 못했어요'); return false; } S.x=s.x; S.z=s.z; S.y=s.gh+0.35; S.h=0; S.vx=S.vz=S.vy=0; S.t=0; S.stuck=0; S._bt=0; S.tilt=0; HC.got=0; HC.landing=false; HC.ended=false; HC.hold=0; HC.ad.dir=0; HC.cur=0; HC.tgtY=s.gh+24; HC.lift=true;
    HC.beacons.forEach(function(b,i){ var t=HC.tour[i]; b.visible=!!t; if(t) b.position.set(t.x,t.y,t.z); }); ACT.altUI(true,HC.ad); ACT.sfx('whoosh'); ACT.loop('rotor',0.8,0.3); ACT.toast('🚁 이륙! 파란 고리 위에서 3초 떠 있으면 📸 촬영돼요 (▲▼ 높이)'); return true; },
  step:function(dt,joy,P,M3,D3){ var S=HC.S, j=dirFromJoy(joy), SPD=17; S.t+=dt; var gP=AC.top(S.x,S.z,2), tvx=0, tvz=0;
    if(HC.landing){ var ar=autoReturn(S,dt,HC.pad,SPD*0.7,2.4,0.4,170); tvx=ar.tvx; tvz=ar.tvz; HC.tgtY=ar.ty; if(ar.d<1.8&&S.y-(AC.top(S.x,S.z,2.3)+0.37)<0.35){ endHeli(); return; } }
    else { if(j.mag>0.1){ tvx=j.dx*SPD*Math.min(1,j.mag*1.1); tvz=j.dz*SPD*Math.min(1,j.mag*1.1); } if(HC.ad.dir){ HC.tgtY=clamp(S.y+HC.ad.dir*8,gP+4,130); HC.lift=false; } else if(HC.lift&&S.y>HC.site.gh+22&&!(HC._esc>S.t)) HC.lift=false; }
    var k=Math.min(1,dt*1.5); S.vx+=(tvx-S.vx)*k; S.vz+=(tvz-S.vz)*k; var vyT=clamp((HC.tgtY-S.y)*1.4,-6.5,7); if(!HC.landing&&!HC.ad.dir&&!HC.lift) vyT=0; S.vy+=(vyT-S.vy)*Math.min(1,dt*3);
    var nx=S.x+S.vx*dt, nz=S.z+S.vz*dt, ny=S.y+S.vy*dt, b=inBounds(nx,nz,6); nx=b.x; nz=b.z; var o=AC.slide(S,nx,ny,nz,2.3,0.35);
    if(stuckWatch(S,dt,tvx,tvz,o.x-S.x,o.z-S.z,2.3,0.35,o.floor,function(){ HC.lift=true; HC._esc=S.t+3; HC.tgtY=clamp(S.y+10,gP+4,130); })){ o.x=S.x; o.y=S.y; o.z=S.z; }
    if(o.hit&&!o.floor){ bumpReact(S,o); S.stuck+=dt; } else S.stuck=Math.max(0,S.stuck-dt); var mv=Math.hypot(o.x-S.x,o.z-S.z)/Math.max(dt,1e-4); if(HC.landing&&mv<0.4) S.stuck+=dt; S.x=o.x; S.y=o.y; S.z=o.z; if(o.x!==nx) S.vx*=0.3; if(o.z!==nz) S.vz*=0.3; if(o.floor&&S.vy<0) S.vy=0;
    var sp2=Math.hypot(S.vx,S.vz); if(sp2>1.5) S.h+=wrap(Math.atan2(S.vx,S.vz)-S.h)*Math.min(1,dt*2.2); S.tilt+=(clamp(sp2/SPD,0,1)*0.25-S.tilt)*Math.min(1,dt*3); ACT.vx=S.vx; ACT.vz=S.vz;
    var m=HC.model; m.position.set(S.x,S.y,S.z); m.rotation.set(S.tilt,S.h,0,'YXZ'); HC.rotor.rotation.y+=dt*30; m.userData.tr.rotation.x+=dt*40;
    ACT.seat(P,M3,D3,S.x,S.y+(HC.model.userData.seats?.355:.62),S.z,S.h,HC.model.userData.seats?[[.27,0,.28,.9],[-.27,0,.28,.9],[0,.23,-.42,.66]]:[[0.3,0,0.35],[-0.3,0,0.35],[0,0,-0.35]]); ACT.camY(S.y,P); P.dir=S.vx>0.3?-1:(S.vx<-0.3?1:P.dir);
    ACT.loop('rotor',0.55+sp2/40,0.35+sp2/30); ACT.loop('wind',sp2/30,sp2/17);
    // 관광 촬영
    if(!HC.landing){ var tg=null; for(var i=0;i<HC.tour.length;i++){ if(!HC.tour[i].done){ var t=HC.tour[i]; if(!tg||Math.hypot(S.x-t.x,S.z-t.z)<Math.hypot(S.x-tg.x,S.z-tg.z)) tg=t; } }
      if(tg){ var dh=Math.hypot(S.x-tg.x,S.z-tg.z), dy=Math.abs(S.y-tg.y); if(dh<11&&dy<9){ HC.hold+=dt; if(HC.hold>=3){ HC.hold=0; tg.done=true; HC.got++; var bi=HC.tour.indexOf(tg); if(HC.beacons[bi]) HC.beacons[bi].visible=false; ACT.sfx('bell'); ACT.burst(tg.x,tg.y,tg.z,20,[1,1,0.9],5); ACT.toast('📸 '+tg.name+' 촬영 완료! ('+HC.got+'/'+HC.tour.length+')'); } } else HC.hold=Math.max(0,HC.hold-dt*2);
        var dist=Math.round(Math.hypot(S.x-tg.x,S.z-tg.z)); ACT.hud('🚁 촬영 '+HC.got+'/'+HC.tour.length+'  · 다음: '+tg.name,(HC.hold>0?'📸 촬영 중 '+HC.hold.toFixed(1)+'초':'거리 '+dist+'m · 높이 '+Math.round(S.y-gP)+'m')+' · ▲▼ 고도',HC.hold>0?HC.hold/3:null); }
      else { HC.landing=true; ACT.toast('🎉 모든 명소를 촬영했어요! 헬리포트로 돌아가요'); }
      if(S.t>240&&!HC.landing){ HC.landing=true; ACT.toast('⏱️ 시간이 다 됐어요. 헬리포트로 돌아가요'); } }
    else ACT.hud('🚁 헬리포트로 돌아가는 중','촬영 '+HC.got+'/'+HC.tour.length,null);
    HC.beacons.forEach(function(bm,i){ if(bm.visible){ bm.rotation.z+=dt; bm.material.opacity=0.55+0.3*Math.sin(S.t*4+i); } }); },
  leave:function(){ if(!HC.landing){ HC.landing=true; HC.S.stuck=0; ACT.toast('🛬 헬리포트로 돌아가요'); } }, exit:function(){ return [HC.pad.x+4,HC.pad.z]; },
  cleanup:function(){ if(HC.beacons) HC.beacons.forEach(function(b){ b.visible=false; }); if(HC.model&&HC.site) HC.model.position.set(HC.site.x,HC.site.gh+0.14,HC.site.z), HC.model.rotation.set(0,0,0); },
  idle:function(dt){ if(!ACT.riding&&HC.rotor&&HC.site){ var P=st().P; if(Math.hypot(P.px-HC.site.x,P.pz-HC.site.z)<60) HC.rotor.rotation.y+=dt*1.2; } }
});
function endHeli(){ if(HC.ended) return; HC.ended=true; var n=HC.got, tot=HC.tour.length, t=Math.round(HC.S.t), rank=n>=tot?'S':n>=5?'A':n>=3?'B':'C', ok=n>=4; var spot=AC.landSpot(HC.pad.x+4,HC.pad.z,0.8,30);
  ACT.finish({title:'헬리콥터 하늘 관광',emoji:'🚁',rank:rank,score:n,scoreText:'촬영 '+n+'/'+tot,lines:['⏱️ 비행 시간 '+t+'초','📸 '+HC.tour.filter(function(q){ return q.done; }).map(function(q){ return q.name; }).slice(0,4).join(', ')+(n>4?' 외':'')],ok:ok,bells:Math.round(20+n*28+(n>=tot?40:0)),medal:rank==='S',best:{key:'shots',val:n,higher:true}});
  setTimeout(function(){ ACT.dismount(spot[0],spot[1]); },0); }
ACT.dbg.air={BS:BS,PG:PG,HG:HG,HC:HC};
})();
