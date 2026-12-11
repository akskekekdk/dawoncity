/* layout_world.js — 동쪽 신시가지 땅·물띠·나무 메시와 월드 경계(TOWN.maxX). layout.js(규칙·필지)를 쓴다. */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.COL||!window.LAYOUT) return;
var COL=window.COL, T2=window.T2, L=window.LAYOUT, A=L.annex, BANDS=A.bands, inBand=L.inBand;
/* ───────── 월드 확장 모듈 ───────── */
G3.register('layout',{ build:function(G){
  var T=T2.T, root=new T.Group(); root.name='layout_annex'; G.scene.add(root); this._r=root;
  var tw=G.state().TOWN; tw.maxX=Math.max(tw.maxX,A.xMax+12);
  var GR=0x8acb6a, x0=300, x1=A.xMax+12, i;
  var land=[], zc=-15; BANDS.forEach(function(b){ land.push([zc,b[0]]); zc=b[1]; }); land.push([zc,1066]);
  land.forEach(function(b){ var m=new T.Mesh(new T.PlaneGeometry(x1-x0,b[1]-b[0],Math.ceil((x1-x0)/12),Math.ceil((b[1]-b[0])/12)),G.mat(GR,{roughness:1})); m.rotation.x=-Math.PI/2; m.position.set((x0+x1)/2,0.13,(b[0]+b[1])/2); m.material.polygonOffset=true; m.material.polygonOffsetFactor=-12; m.material.polygonOffsetUnits=-12; root.add(m); });
  BANDS.forEach(function(b){ var m=new T.Mesh(new T.PlaneGeometry(x1-x0,b[1]-b[0]),G.mat(0x4a8ac8,{roughness:.2})); m.rotation.x=-Math.PI/2; m.position.set((x0+x1)/2,0.06,(b[0]+b[1])/2); root.add(m); });
  var pts=[]; for(i=0;i<260;i++){ var tx=x0+14+T2.hash(i*3+1)*(x1-x0-28), tz=-8+T2.hash(i*7+2)*1066; if(inBand(tz,6)) continue; var bad=false, k; for(k=0;k<A.roadX.length;k++) if(Math.abs(tx-A.roadX[k])<10) bad=true; for(k=0;k<A.roadZ.length;k++) if(Math.abs(tz-A.roadZ[k])<10) bad=true; if(bad) continue; for(k=0;k<A.lots.length;k++){ var s=A.lots[k]; if(Math.abs(tx-s.x)<10&&Math.abs(tz-s.z)<10){ bad=true; break; } } if(bad) continue; pts.push([tx,tz,0.8+T2.hash(i*11)*0.8]); }
  var tm=new T.InstancedMesh(new T.ConeGeometry(1,3.2,6),new T.MeshStandardMaterial({color:0x3f9a46,roughness:.9}),pts.length), tk=new T.InstancedMesh(new T.CylinderGeometry(.16,.2,1.2,5),new T.MeshStandardMaterial({color:0x7a5230,roughness:1}),pts.length), m4=new T.Matrix4(), v=new T.Vector3(), q=new T.Quaternion(), sc=new T.Vector3();
  pts.forEach(function(p,j){ var s=p[2]; sc.set(s,s,s); v.set(p[0],1.2*s+1.2,p[1]); m4.compose(v,q,sc); tm.setMatrixAt(j,m4); v.set(p[0],.6*s,p[1]); m4.compose(v,q,sc); tk.setMatrixAt(j,m4); COL.circle(p[0],p[1],.35*s); });
  tm.frustumCulled=false; tk.frustumCulled=false; root.add(tm); root.add(tk);
  window.__annex={x0:x0,x1:x1,lots:A.lots.length,trees:pts.length};
}, update:function(dt,G){ if(this._r) this._r.visible=G.state().MODE==='hub'; } });
})();
