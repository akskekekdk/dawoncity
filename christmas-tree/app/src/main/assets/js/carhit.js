/* carhit.js — 차(내 자동차 · 택시 · NPC 자동차)에 치인 NPC 사람이 하늘로 날아갔다가 떨어져 누워 있다 일어난다.
 *  가만히 서 있는 NPC(fixed 포함)도 마찬가지. 착지 지점은 건물/물에 겹치지 않는 곳으로 고른다. */
(function(){
'use strict';
if(!window.G3||!window.COL) return;
var COL=window.COL, PI=Math.PI, HITS=[], cd=0, toastCD=0;
function toast(t){ try{ if(window.showToast) showToast(t); }catch(e){} }
function okAt(x,z){ if(COL.inWater(x,z)) return false; var q=COL.resolve(x,z,0.3); return Math.abs(q[0]-x)+Math.abs(q[1]-z)<0.05; }
function people(){ var L=window.LIFE; if(!L||!L.ents) return []; return L.ents.filter(function(e){ return (e.upd===L.npcUpd||e.upd===L.resUpd)&&e.g&&e.g.visible&&!e._fly; }); }
function launch(e,cx,cz,ch,sp){
  var fx=Math.sin(ch), fz=Math.cos(ch), px=e.x-cx, pz=e.z-cz, pl=Math.hypot(px,pz)||1;
  // 차 진행 방향 + 옆으로 살짝 튀는 방향
  var dx=fx*0.8+px/pl*0.5, dz=fz*0.8+pz/pl*0.5, dl=Math.hypot(dx,dz)||1; dx/=dl; dz/=dl;
  var dist=Math.min(7,2.6+sp*0.35), lx=e.x, lz=e.z;
  for(var t=dist;t>=0.5;t-=0.5){ var X=e.x+dx*t, Z=e.z+dz*t; if(okAt(X,Z)){ lx=X; lz=Z; break; } }
  e._fly={t:0,x0:e.x,z0:e.z,x1:lx,z1:lz,y0:e.g.position.y,spin:(Math.random()<.5?-1:1)*(1.6+Math.random()*1.2),dx:dx,dz:dz}; HITS.push(e);
  e.mode=0; e.moving=false; e.timer=9; e.wave=0;
  if(toastCD<=0){ toast('💥 쾅! 사람이 날아갔어요!'); toastCD=2.5; }
  try{ if(window.T2&&T2.beep) T2.beep(140,0.25); }catch(er){}
}
function check(cx,cz,ch,sp){
  if(sp<1.3) return; var fx=Math.sin(ch), fz=Math.cos(ch), ps=people();
  for(var i=0;i<ps.length;i++){ var e=ps[i]; var dx=e.x-cx, dz=e.z-cz; if(Math.abs(dx)>3||Math.abs(dz)>3) continue;
    // 차 몸체(앞뒤 두 원) 와의 거리
    var d1=Math.hypot(e.x-(cx+fx*0.7),e.z-(cz+fz*0.7)), d2=Math.hypot(e.x-(cx-fx*0.5),e.z-(cz-fz*0.5));
    if(Math.min(d1,d2)<0.95) launch(e,cx,cz,ch,sp); }
}
function stepFly(dt){
  for(var i=HITS.length-1;i>=0;i--){ var e=HITS[i], f=e._fly, g=e.g; f.t+=dt; var T=f.t;
    if(T<0.9){ var u=T/0.9; e.x=f.x0+(f.x1-f.x0)*u; e.z=f.z0+(f.z1-f.z0)*u; g.position.x=e.x; g.position.z=e.z; g.position.y=f.y0+3.2*4*u*(1-u); g.rotation.x=-f.spin*u*PI*1.2; g.rotation.z=f.spin*u*0.8; }
    else if(T<3.6){ g.position.x=e.x=f.x1; g.position.z=e.z=f.z1; g.position.y=f.y0+0.12; g.rotation.x=-1.45; g.rotation.z=0; }   // 누워 있음
    else if(T<4.3){ var k=(T-3.6)/0.7; g.position.y=f.y0+0.12*(1-k); g.rotation.x=-1.45*(1-k); g.rotation.z=0; }
    else { g.rotation.x=0; g.rotation.z=0; g.position.y=f.y0; e.timer=1.2; e.mode=0; e._fly=null; HITS.splice(i,1); } }
}
G3.register('carhit',{ build:function(){}, update:function(dt,G){
  if(dt>0.1) dt=0.1; cd-=dt; toastCD-=dt; stepFly(dt);
  if(G.state().MODE!=='hub') return;
  if(window.CAR&&CAR.driving) check(CAR.x,CAR.z,CAR.h,Math.abs(CAR.speed||0));
  if(window.TAXI&&TAXI.car){ var c=TAXI.car(); if(c) check(c.x,c.z,c.h,c.v); }
  if(window.TRAFFIC&&TRAFFIC.V){ var P=G.state().P; for(var i=0;i<TRAFFIC.V.length;i++){ var v=TRAFFIC.V[i]; if(v.type!=='car'||v.taken||v.speed<1.5) continue; if(Math.abs(v.x-P.px)>45||Math.abs(v.z-P.pz)>45) continue; check(v.x,v.z,v.h,v.speed); } }
} });
})();
