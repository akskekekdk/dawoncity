/* regions.js — 🚌 마을버스 · 새 지역 확장 (z 340 너머)
 *  마을 중심부는 나무가 빽빽해서 큰 시설이 들어갈 곳이 없으므로, 월드 남쪽(z>340)에 새 구역을 열고 '마을버스'로 오간다.
 *  T2.bus.add(id,{name,emoji,x,z,desc})  — 정류장 등록(도착 지점)   T2.bus.go(id)  — 화면 전환 후 이동
 *  T2.world.extend(maxZ)                 — 걸을 수 있는 월드 경계(TOWN.maxZ) 확장
 *  첫 새 구역: 🌾 목장마을 (z 350..440) — 농장·목장·내 집(cozy_b.js)
 */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.T2.freeSpot) return;
var T2=window.T2, T=T2.T, PI=Math.PI, GH=T2.GH, bx=T2.bx, cy=T2.cy, sp=T2.sp, cn=T2.cn, M=T2.M, EM=T2.EM, plate=T2.plate, padRing=T2.padRing, COL=T2.COL, toast=T2.toast;
var STOPS={}, order=[], busRoot=null;
T2.world={extend:function(maxZ){ try{ var t=G3.state().TOWN; if(maxZ>t.maxZ) t.maxZ=maxZ; }catch(e){} }};
T2.bus={stops:STOPS,order:order,add:function(id,def){ STOPS[id]=def; if(order.indexOf(id)<0) order.push(id); if(def.maxZ) T2.world.extend(def.maxZ); },
  go:function(id){ var d=STOPS[id]; if(!d) return; var S=G3.state(), P=S.P, M3=S.M3, D3=S.D3; function jump(){ P.px=d.x; P.pz=d.z; P.vx=P.vz=0; M3.px=d.x-0.55; M3.pz=d.z+0.15; D3.px=d.x+0.55; D3.pz=d.z+0.1; P.moving=M3.moving=D3.moving=false; try{ localStorage.setItem('lastPos',JSON.stringify({x:d.x,z:d.z})); }catch(e){} }
    if(window.transition) window.transition(jump); else jump(); setTimeout(function(){ toast(d.emoji+' '+d.name+'에 도착했어요!'); },600); },
  here:function(){ var P=T2.player(), best=null, bd=1e9; order.forEach(function(id){ var d=STOPS[id], dd=Math.hypot(d.x-P.px,d.z-P.pz); if(dd<bd){ bd=dd; best=id; } }); return bd<60?best:null; }};
function openBus(){ if(T2.anyModal()) return; var here=T2.bus.here(); T2.modal('🚌 마을버스',function(el,api){ el.appendChild(T2.btn('✕','k',api.close)); el.lastChild.style.display='none'; var info=document.createElement('div'); info.style.cssText='font-size:12px;color:#8a7a64;margin-bottom:8px'; info.textContent='가고 싶은 정류장을 골라요. 무료예요!'; el.appendChild(info);
  order.forEach(function(id){ var d=STOPS[id], cur=id===here; var r=document.createElement('div'); r.style.cssText='display:flex;align-items:center;gap:8px;background:#fff;border:2px solid #f0e2c8;border-radius:12px;padding:8px 10px;margin-bottom:6px'; r.innerHTML='<div style="font-size:28px">'+d.emoji+'</div><div style="flex:1;font-size:13px;font-weight:700;line-height:1.35">'+d.name+(cur?' <span style="color:#d9602a">· 현재 위치</span>':'')+'<br><span style="font-weight:600;font-size:11px;color:#8a7a64">'+(d.desc||'')+'</span></div>'; var b=T2.btn(cur?'여기예요':'🚌 출발',cur?'k':'g',function(){ if(cur) return; api.close(); T2.bus.go(id); }); b.style.cssText+=';padding:6px 12px;font-size:13px'; r.appendChild(b); el.appendChild(r); }); }); }
T2.bus.open=openBus;
function shelter(g,x,z,gy,label){ bx(g,0x8a6a48,x-1.4,gy+1.2,z,0.12,2.4,0.12); bx(g,0x8a6a48,x+1.4,gy+1.2,z,0.12,2.4,0.12); bx(g,0x3a8ad0,x,gy+2.45,z,3.2,0.14,1.4); bx(g,0xcfe4f6,x,gy+1.3,z+0.55,2.6,1.6,0.05); bx(g,0xb88a58,x,gy+0.5,z+0.35,2.2,0.12,0.5); plate(g,'🚌 마을버스',label,'#2a6ab0',2.6,0.6,x,gy+2.95,z-0.3,PI); }
G3.register('regions',{
  build:function(G){ busRoot=new T.Group(); busRoot.name='regions'; G.scene.add(busRoot);
    // 마을 정류장 (스폰 근처 빈 곳)
    var p=T2.freeSpot(-2,-5,2.2,24), gy=GH(p[0],p[1]); T2.reserve(p[0],p[1],3); shelter(busRoot,p[0],p[1]+0.8,gy,'목장마을 · 수원 · 서울 …'); var sx=p[0], sz=p[1]-1.2; padRing(busRoot,sx,sz,0x3a8ad0,GH(sx,sz));
    T2.bus.add('town',{name:'다윤숲 마을 (중앙 광장)',emoji:'🏡',x:sx,z:sz-0.5,desc:'상점·박물관·옷가게·장터가 있는 마을 중심'});
    T2.spot({id:'bus_town',x:sx,z:sz,r:2.0,label:'🚌 마을버스 타기',act:openBus});
    // 목장마을
    T2.world.extend(450); var rz=352; var land=new T.Mesh(new T.PlaneGeometry(110,110),G.mat(0x93d46e,{roughness:1})); land.rotation.x=-PI/2; land.position.set(0,0.02,rz+50); busRoot.add(land);
    var pth=new T.Mesh(new T.PlaneGeometry(2.2,70),G.mat(0xd8b878,{roughness:1})); pth.rotation.x=-PI/2; pth.position.set(0,0.03,rz+34); busRoot.add(pth);
    shelter(busRoot,0,rz+2,0,'다윤숲 마을 · …'); padRing(busRoot,0,rz-0.4,0x3a8ad0,0); T2.bus.add('ranch',{name:'목장마을',emoji:'🌾',x:0,z:rz-1.2,maxZ:450,desc:'농장 · 목장 · 반려동물 · 내 집이 있는 조용한 시골'});
    T2.spot({id:'bus_ranch',x:0,z:rz-0.4,r:2.0,label:'🚌 마을버스 타기',act:openBus});
    plate(busRoot,'🌾 목장마을','농장 · 목장 · 내 집','#4a9a5a',3.6,0.8,0,3.4,rz+14,PI); bx(busRoot,0x7a5a38,-1.9,1.5,rz+14.05,0.14,3.0,0.14); bx(busRoot,0x7a5a38,1.9,1.5,rz+14.05,0.14,3.0,0.14);
    // 경계 나무 + 꽃
    for(var i=0;i<46;i++){ var a=T2.hash(i*3+1), b=T2.hash(i*7+2), side=i%4, x=side===0?-52+a*104:side===1?-52+a*104:side===2?-50-b*3:50+b*3, z=side===0?rz-3-b*3:side===1?rz+104+b*3:rz-3+a*108; if(Math.abs(x)<4&&side<2) continue; var tg=new T.Group(); tg.position.set(x,0,z); cy(tg,M(0x7a5230),0,0.8,0,0.14,1.6); sp(tg,M(i%3?0x3f9a46:0x4aa84e),0,2.1,0,1.0+b*0.3,0.9+b*0.3,1.0+b*0.3); busRoot.add(tg); (window.__trees=window.__trees||[]).push([x,z,1.3]); }
    var fc=[0xff5a7a,0xffd23a,0xff9acb,0xffffff,0x8a5ad0]; for(var j=0;j<90;j++){ var fx=-46+T2.hash(j*5+3)*92, fz=rz+4+T2.hash(j*11+4)*98; if(Math.abs(fx)<2) continue; sp(busRoot,M(fc[j%5]),fx,0.12,fz,0.09,0.09,0.09); cy(busRoot,M(0x4aa04a),fx,0.06,fz,0.012,0.12); }
  },
  update:function(dt,G){ if(busRoot) busRoot.visible=G.state().MODE==='hub'; }
});
})();
