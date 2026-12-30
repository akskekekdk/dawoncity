/* ss_main.js — 🏭 성수동 조립(리드): 월드 경계·땅·강·발 높이·교통·지도 이름을 잇고, 담당 모듈을 한데 모아 돌린다.
 *  마을 배치 지문(구워 둔 바닥표·충돌표·버스 노선)이 흔들리지 않게 모든 연결은 마을 배치가 끝난 뒤(T2.late)에 한다.
 */
(function(){
'use strict';
var SS=window.SS, T=window.THREE; if(!SS||!T||!window.G3||!window.T2||!SS.module) return; var K=SS.K, root=null, ready=false, ear=false;
SS.pins=[['🧱 성수동 벽돌거리',K.CX,250],['🚉 붉은벽돌역',K.RAIL.stop+34,K.RAIL.z],['🌊 성수 강변길',K.CX,SS.river+9],['🏭 성수 공장골목',K.CX-K.BACK,136],['🏢 성수 타워단지',K.CX+K.OUT,366]];
/* ── 담당 모듈이 아직 없을 때 회색 상자로 세운다(구도 확인용) ── */
function gray(){ if(!SS.mods.streets) SS.module('streets',{units:SS.blocks.map(function(b){ return {x:(b.x0+b.x1)/2,z:(b.z0+b.z1)/2,b:b}; }),build:function(u,B){ var b=u.b; B.at(0,0,0,0).box('r',0x9a9a98,u.x,0,u.z,b.x1-b.x0,K.Y+K.CURB,b.z1-b.z0); }});
  [['brick','brick',0xa8a8a8],['factories',null,0x8c8c8c]].forEach(function(q){ if(SS.mods[q[0]]) return; SS.module(q[0],{units:SS.lots.filter(function(o){ return q[1]?o.kind===q[1]:o.kind!=='brick'; }),build:function(o,B){ B.lot(o).box('m',o.graphic?0xc06a5a:q[2],0,0,o.d/2,o.w,o.h,o.d); },solids:function(o){ SS.solidLot(o); }}); }); }
/* 밤: 가게 앞 바닥에 번지는 불빛 */
SS.module('glow',{units:SS.lots.filter(function(o){ return !o.graphic&&(o.kind==='brick'&&/cafe|shop|craft/.test(o.use)||o.kind==='factory'&&o.cafe); }),build:function(o,B,near){ if(!near&&o.street!=='main') return; B.lot(o).stage('10_glow'); SS.pool(B,0xff9a48,0,.03,-1.1,o.w*1.05,4.6); }});
/* 필지 상자 충돌 */
SS.solidLot=function(o,v0,v1,u0,u1){ var a=SS.w(o,u0==null?-o.w/2:u0,v0||0), b=SS.w(o,u1==null?o.w/2:u1,v1==null?o.d:v1); return COL.box((a[0]+b[0])/2,(a[1]+b[1])/2,Math.abs(a[0]-b[0])/2,Math.abs(a[1]-b[1])/2); };
/* ── 바탕 땅·강 ── */
function base(){ var m=new T.MeshStandardMaterial({color:0x6d6d6c,roughness:1}); G3.curveMat(m); m._txs=3; m._tx.value=3;
  function pl(x0,x1,z0,z1,y,mt,s){ var g=new T.PlaneGeometry(x1-x0,z1-z0,Math.ceil((x1-x0)/s),Math.ceil((z1-z0)/s)), q=new T.Mesh(g,mt); q.rotation.x=-Math.PI/2; q.position.set((x0+x1)/2,y,(z0+z1)/2); q.updateMatrixWorld(true); root.add(q); return q; }
  for(var x=K.X0;x<K.X1+90;x+=100) for(var z=K.Z0-60;z<K.Z1;z+=100) pl(x,Math.min(x+100,K.X1+90),z,Math.min(z+100,K.Z1),K.Y-.03,m,10);
  var w=new T.MeshStandardMaterial({color:0x4a86b8,roughness:.16}); G3.curveMat(w); SS.waterMat=w; for(x=K.X0;x<K.X1+90;x+=120) for(z=K.Z1;z<K.RZ1+60;z+=120) pl(x,Math.min(x+120,K.X1+90),z,Math.min(z+120,K.RZ1+60),.05,w,10); }
/* ── 마을과 잇기 ── */
/* 마을 넓이·물·담·건물 충돌은 로딩이 끝날 때 먼저(성수동에서 껐다 켜도 그 자리에서 시작), 나머지는 배치가 끝난 뒤 */
SS.early=function(){ if(ear) return; ear=true; if(SS.planShops) SS.planShops(); feet(); var tw=G3.state().TOWN; tw.maxX=Math.max(tw.maxX,K.X1); water();
  COL.box(K.X1+1,(K.Z0+K.Z1)/2,1,(K.Z1-K.Z0)/2+4); COL.box((K.X0+K.X1)/2,K.Z0-1,(K.X1-K.X0)/2,1);
  SS.order.forEach(function(n){ var M=SS.mods[n]; if(M.solids) (M.units||[]).forEach(function(u){ try{ M.solids(u,COL); }catch(e){ SS.stat.err.push(n+' solids: '+e); } }); }); if(SS.warmAtlas) try{ SS.warmAtlas(); }catch(e){ SS.stat.err.push('atlas '+e); } ready=true; };
/* 발 높이 */ function feet(){ var R0=window.GH, g1=function(x,z){ return x>K.X0?SS.gh(x,z):R0(x,z); }; Object.keys(R0).forEach(function(k){ g1[k]=R0[k]; }); window.GH=g1; if(window.GH_NOLIFT){ var n0=window.GH_NOLIFT; window.GH_NOLIFT=function(x,z){ return x>K.X0?SS.gh(x,z):n0(x,z); }; } }
function water(){ COL.fixWaterAdd(function(x,z){ return x>K.X0?SS.wet(x,z):undefined; }); }
SS.link=function(){ SS.early(); feet();   /* 배치 정리 모듈이 GH 를 새로 감쌌을 수 있어 다시 맨 앞에 */
  /* 물 규칙은 나중에 얹힌 것이 먼저 본다 → 다시 맨 앞에 */ water();
  /* 포장 */ var p0=T2.pave; T2.pave=function(x,z){ return x>K.X0?SS.pave(x,z):p0(x,z); };
  /* 교통: 신시가지 대로와 이어지는 길까지 함께 */ if(window.TRAFFIC&&TRAFFIC.addRoads) TRAFFIC.addRoads(SS.roads);
  /* 지도 이름(택시 목적지도 여기서 나온다) */ window.LM_PINS=window.LM_PINS||[]; SS.pins.forEach(function(p){ LM_PINS.push(p); });
  if(SS.openShops) SS.openShops();
  SS.linked=true; };
var wf=false, nt=-1, wasIn=false;
G3.register('act_seongsu',{ build:function(G){ gray(); root=new T.Group(); root.name='act_seongsu'; root.visible=false; G.scene.add(root); base(); SS.attach(root); SS.root=root; T2.late(function(){ try{ SS.link(); }catch(e){ console.warn('[seongsu]',e); SS.stat.err.push('link '+(e.stack||e)); } }); },
  update:function(dt,G){ if(!ready) return; if(!wf&&window.WATERFIX&&WATERFIX.done){ wf=true; water(); }   /* waterfix 가 물 규칙을 통째로 바꾸므로 그 뒤 한 번 더 */ var s=G.state(), P=s.P, on=s.MODE==='hub'&&P.px>K.X0-200; root.visible=on; if(!on) return; SS.mats().x.visible=!!(window.FPV&&FPV.on)||G.camera.position.y<5; var n=Math.round(G3.night()*20)/20; if(n!==nt){ nt=n; SS.setNight(n); }
    var inn=P.px>K.X0-60; if(!wasIn&&!window.__loadDone&&inn) SS.prime(P); wasIn=inn; SS.tick(P,window.__loadDone?5:30);
    var cx={P:P,night:n,root:root,near:function(x,z,r){ return Math.abs(P.px-x)<r&&Math.abs(P.pz-z)<r; }}; SS.order.forEach(function(k){ var M=SS.mods[k]; if(M.update) try{ M.update(dt,cx); }catch(e){ if(SS.stat.err.length<20){ SS.stat.err.push(k+' update: '+(e.stack||e)); console.warn('[ss_'+k+']',e); } } }); } });
})();
