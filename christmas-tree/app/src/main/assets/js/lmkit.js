/* lmkit.js — 🗺️ 명소 공용 도구: 빈터 찾기(site) · 도형 헬퍼 · 안내판 · 방문 도장(스탬프) · 지도 핀
 *  각 lm_r*.js 가 LM.site(...) 로 건물·길·물과 겹치지 않는 평평한 곳에 세계/전국 명소를 세운다. */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL||!window.T2||!window.RIDE) return;
var COL=window.COL, T2=window.T2, LM=window.LM={ placed:[], pins:[], root:null };
function GHf(x,z){ return window.GH?window.GH(x,z):0; }
function solid(x,z,r){ var q=COL.resolve(x,z,r||0.5); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.05; }
LM.GH=GHf; LM.PI=PI; LM.T=T;
var mats={}; LM.M=function(c,o){ var k=c+(o?JSON.stringify(o):''); return mats[k]||(mats[k]=G3.mat(c,o)); };
LM.glow=function(c,i){ var m=G3.mat(c,{roughness:0.4}); m.emissive=new T.Color(c); m.emissiveIntensity=i||0.8; return m; };
LM.grp=function(x,z,parent){ var g=new T.Group(); g.position.set(x,GHf(x,z),z); (parent||LM.root).add(g); return g; };
LM.box=function(g,w,h,d,c,x,y,z,o){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),LM.M(c,o)); m.position.set(x,y,z); g.add(m); return m; };
LM.cyl=function(g,rt,rb,h,c,x,y,z,seg,o){ var m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg||12),LM.M(c,o)); m.position.set(x,y,z); g.add(m); return m; };
LM.cone=function(g,r,h,c,x,y,z,seg,o){ var m=new T.Mesh(new T.ConeGeometry(r,h,seg||8),LM.M(c,o)); m.position.set(x,y,z); g.add(m); return m; };
LM.sph=function(g,r,c,x,y,z,sx,sy,sz,o){ var m=new T.Mesh(new T.SphereGeometry(r,14,10),LM.M(c,o)); m.position.set(x,y,z); m.scale.set(sx||1,sy||1,sz||1); g.add(m); return m; };
LM.plate=function(g,t,s,bg,x,y,z,ry){ try{ if(g&&g.position&&window.COL&&COL.inWater){ var gx=g.position.x,gz=g.position.z; for(var k=1;k>=0&&COL.inWater(gx+x*k,gz+z*k);k-=0.25){} if(k<1){ k=Math.max(0,k); x*=k; z*=k; } }   /* 간판이 물 위에 걸리지 않게 기념물 쪽으로 당긴다 */ T2.plate(g,t,s,bg,2.2,0.5,x,y,z,ry==null?PI:ry); }catch(e){} };
// 방문 도장
LM.visited=function(){ var D=T2.data(); D.lm=D.lm||{}; return D.lm; };
LM.stamp=function(id,name,emoji,fact){
  var V=LM.visited(), first=!V[id]; V[id]=1; if(first){ try{ T2.persist(); }catch(e){} }
  var n=Object.keys(V).length;
  try{ showToast((first?'🎫 새 명소 도장! ':'')+emoji+' '+name+' — '+fact+'  ('+n+'/'+(LM.total||'?')+')'); }catch(e){}
  try{ popBubble(emoji,'hero'); }catch(e){} };
// 지형 후보
var cands=null, usedCount=0;
function initCands(G){ var TW=G.state().TOWN, X0=Math.max(-270,TW.minX+16), X1=Math.min(270,TW.maxX-16); cands=[];
  for(var z=14;z<=TW.maxZ-16;z+=8) for(var x=X0;x<=X1;x+=8) cands.push([x+(T2.hash(x*7+z*3)-0.5)*5,z+(T2.hash(x*5+z*11)-0.5)*5,x,z]); }
var R=window.WORLD_RESERVE||[], B=window.BLD_REG||[], S=RIDE.stops;
function busy(x,z,r){ var i; for(i=0;i<R.length;i++){ var q=R[i]; if(Math.hypot(x-q[0],z-q[1])<r+q[2]) return true; }
  for(i=0;i<B.length;i++){ var b=B[i]; if(isFinite(b.hw)&&Math.abs(x-b.x)<r+b.hw+2&&Math.abs(z-b.z)<r+b.hd+2) return true; }
  for(i=0;i<S.length;i++){ if(Math.hypot(x-S[i].x,z-S[i].z)<r+3) return true; } return false; }
function rectFree(cx,cz,hw,hd){ var lo=1e9,hi=-1e9;
  for(var x=-hw;x<=hw+0.01;x+=2.5) for(var z=-hd;z<=hd+0.01;z+=2.5){ var px=cx+x, pz=cz+z; if(COL.inWater(px,pz)||solid(px,pz,0.6)) return false; var g=GHf(px,pz); if(g<lo) lo=g; if(g>hi) hi=g; }
  if(hi-lo>0.5||Math.abs(lo)>2.4) return false; return !busy(cx,cz,Math.hypot(hw,hd)); }
function farFrom(x,z,d){ for(var i=0;i<LM.placed.length;i++) if(Math.hypot(x-LM.placed[i][0],z-LM.placed[i][1])<d) return false; return true; }
/* LM.site(def): def={id,name,emoji,fact,pin,hw,hd,sp,seed,build(g,cx,cz),collide:[[dx,dz,r]|{box}] } 하나를 세운다. 성공하면 true */
LM.site=function(G,def){
  if(!cands) initCands(G);
  var seed=def.seed||1, order=cands.slice().sort(function(a,b){ return T2.hash(a[2]*seed+a[3]*3.1)-T2.hash(b[2]*seed+b[3]*3.1); });
  var hw=def.hw||6, hd=def.hd||6, sp=def.sp||34;
  for(var i=0;i<order.length;i++){ var s=order[i]; if(def.zmin!=null&&s[1]<def.zmin) continue; if(def.zmax!=null&&s[1]>def.zmax) continue;
    if(def.xmin!=null&&s[0]<def.xmin) continue; if(def.xmax!=null&&s[0]>def.xmax) continue;
    if(!farFrom(s[0],s[1],sp)||!rectFree(s[0],s[1],hw,hd)) continue;
    LM.placed.push([s[0],s[1]]); try{ T2.reserve(s[0],s[1],Math.hypot(hw,hd)+1.5); }catch(e){}
    var g=LM.grp(s[0],s[1]); try{ def.build(g,s[0],s[1]); }catch(e){ console.warn('[lm] '+def.id,e); }
    (def.collide||[]).forEach(function(c){ if(c.length===3) COL.circle(s[0]+c[0],s[1]+c[1],c[2]); else if(c.length===4) COL.box(s[0]+c[0],s[1]+c[1],c[2],c[3]); });
    T2.spot({id:'lm_'+def.id,x:s[0],z:s[1]+(def.sz||0),r:def.r||Math.max(hw,hd)*0.6+2.2,label:def.emoji+' '+def.name+' 구경하기',act:function(){ LM.stamp(def.id,def.name,def.emoji,def.fact); }});
    LM.pins.push([def.pin||def.name,s[0],s[1]]); window.LM_PINS=LM.pins; LM.total=(LM.total||0)+1;
    (window.__lmSites=window.__lmSites||[]).push([def.id,Math.round(s[0]),Math.round(s[1])]);
    return true; }
  console.warn('[lm] no site for '+def.id); return false; };
G3.register('lmkit',{ build:function(G){ LM.root=new T.Group(); LM.root.name='landmarks_world'; G.scene.add(LM.root); LM.ready=true; } });
})();
