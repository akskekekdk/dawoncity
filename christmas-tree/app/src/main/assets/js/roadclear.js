/* roadclear.js — 🛣️ 도로가 모두 확정된 뒤 실행: 차도 위에 서 있는 나무를 걷어 낸다(1인칭 운전에서 길을 막던 것).
 *  · InstancedMesh 숲(regions/bigmap/terrain_ext/suwon/hangang …): 줄기 위치가 차도 안이면 같은 자리의 잎까지 크기 0
 *  · terrain.js 병합 메시: 심을 때 적어 둔 window.TREE_SPOTS 로 그 자리 정점만 땅으로 접는다
 *  · 같은 자리의 원형 충돌체도 끈다. 건물·표지판·정류장·차량은 건드리지 않는다. 결과: window.ROADCLEAR
 */
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3||!window.COL) return; var COL=window.COL, C=8;
var done=0, seen=0, wait=0;
function run(G){ done=(window.ROADS2||[]).length; try{
  var R=(window.ROADS||[]).concat(window.ROADS2||[]), cell={}, st=window.ROADCLEAR=window.ROADCLEAR||{inst:0,merged:0,col:0,runs:0}; st.runs++;
  R.forEach(function(r){ if(!r.pts) return; for(var i=0;i+1<r.pts.length;i++){ var a=r.pts[i], b=r.pts[i+1], n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.5)); for(var k=0;k<=n;k++){ var x=a[0]+(b[0]-a[0])*k/n, z=a[1]+(b[1]-a[1])*k/n, K=Math.floor(x/C)+','+Math.floor(z/C); (cell[K]=cell[K]||[]).push(x,z,(r.w||4)/2+.25); } } });
  function on(x,z){ var cx=Math.floor(x/C), cz=Math.floor(z/C); for(var i=-1;i<=1;i++) for(var j=-1;j<=1;j++){ var l=cell[(cx+i)+','+(cz+j)]; if(l) for(var k=0;k<l.length;k+=3){ var dx=l[k]-x, dz=l[k+1]-z; if(dx*dx+dz*dz<l[k+2]*l[k+2]) return true; } } return false; }
  function kill(x,z){ try{ COL._at(x,z,.35).forEach(function(s){ if(s.t===0&&s.r<=.8&&Math.hypot(s.x-x,s.z-z)<.5){ s.dead=true; st.col++; } }); }catch(e){} }
  /* ① 인스턴스 숲 */
  var GR={bigmap:1,terrain_ext:1,regions:1,suwon:1,hangang:1,seoul:1,cities:1,northland:1,layout_world:1,dongtan:1,yeosu:1}, OK={CylinderGeometry:1,ConeGeometry:1,SphereGeometry:1,IcosahedronGeometry:1,DodecahedronGeometry:1};
  var list=[], m=new T.Matrix4(), p=new T.Vector3(), q=new T.Quaternion(), s=new T.Vector3();
  G.scene.traverse(function(o){ if(!o.isInstancedMesh||!OK[o.geometry.type]) return; var g=o, ok=false; while(g){ if(GR[g.name]) ok=true; g=g.parent; } if(ok) list.push(o); });
  var hit={}; list.forEach(function(o){ if(o.geometry.type!=='CylinderGeometry') return; o.updateWorldMatrix(true,false); var bb=(o.geometry.computeBoundingBox(),o.geometry.boundingBox), h=bb.max.y-bb.min.y; for(var i=0;i<o.count;i++){ o.getMatrixAt(i,m); m.premultiply(o.matrixWorld); m.decompose(p,q,s); if(h*s.y<.25||h*s.y>5) continue; if(Math.abs(p.y-(window.GH?GH(p.x,p.z):0))>3) continue; if(on(p.x,p.z)){ hit[Math.round(p.x*2)+','+Math.round(p.z*2)]=1; kill(p.x,p.z); } } });
  function near(x,z){ var a=Math.round(x*2), b=Math.round(z*2); for(var i=-1;i<=1;i++) for(var j=-1;j<=1;j++) if(hit[(a+i)+','+(b+j)]) return true; return false; }
  var zero=new T.Matrix4().makeScale(0,0,0); list.forEach(function(o){ var ch=false; for(var i=0;i<o.count;i++){ o.getMatrixAt(i,m); if(m.elements[0]===0&&m.elements[5]===0) continue; p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld); var low=false; if(o.geometry.type!=='CylinderGeometry'){ var sc=m.getMaxScaleOnAxis()*(o.geometry.boundingSphere||(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere)).radius, dy=p.y-(window.GH?GH(p.x,p.z):0); low=sc<.7&&dy<.7&&dy>-1&&on(p.x,p.z); }   // 차도 위 낮은 꽃·자갈
      if(low||near(p.x,p.z)){ o.setMatrixAt(i,zero); ch=true; st.inst++; } } if(ch) o.instanceMatrix.needsUpdate=true; });
  /* 물이 없는 땅 위에 남은 난간 토막도 지운다 */ function dry(x,z){ var W=window.WATERMASK, o=z<75?-1:1; if(!W) return false; for(var k=1;k<5;k++) if(W(x,z+o*k*1.2)||COL.inWater(x,z+o*k*1.2)) return false; return true; }
  /* 다리 난간 토막(ROADRAILS=[그룹,x,z,반길이x,반폭z]): 도로가 지나는 자리만 비운다 */
  (window.ROADRAILS||[]).forEach(function(e){ if(e.cut||!on(e[1],e[2])&&!(e[2]>71&&e[2]<79&&e[1]<72.5&&dry(e[1],e[2]))) return; e.cut=1; st.rail=(st.rail||0)+1; e[0].updateWorldMatrix(true,true); e[0].traverse(function(o){ if(!o.isMesh||o.isInstancedMesh||o.material.map) return; var P=o.geometry.attributes.position, iv=o.matrixWorld.clone().invert(), ch=false; for(var i=0;i<P.count;i++){ p.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld); if(p.y<.09||Math.abs(p.x-e[1])>e[3]||Math.abs(p.z-e[2])>e[4]) continue; if(p.y<.17&&Math.abs(Math.abs(p.z-75)-3.2)<.01) continue; p.y=-3; p.applyMatrix4(iv); P.setXYZ(i,p.x,p.y,p.z); ch=true; } if(ch) P.needsUpdate=true; }); });
  /* ② 병합된 지형 나무 */
  var TS=(window.TREE_SPOTS||[]).filter(function(t){ return on(t[0],t[1]); }), tg=G.scene.getObjectByName('terrain'); TS.forEach(function(t){ kill(t[0],t[1]); });
  if(tg&&TS.length){ tg.updateWorldMatrix(true,true); tg.traverse(function(o){ if(!o.isMesh||o.isInstancedMesh||!o.geometry||!o.geometry.attributes.position) return; var P=o.geometry.attributes.position; if(P.count<30) return; if(!o.geometry.boundingBox) o.geometry.computeBoundingBox(); var B=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld), L=TS.filter(function(t){ return t[0]>B.min.x-1&&t[0]<B.max.x+1&&t[1]>B.min.z-1&&t[1]<B.max.z+1; }); if(!L.length) return; var inv=o.matrixWorld.clone().invert(), ch=false; for(var i=0;i<P.count;i++){ p.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld); for(var k=0;k<L.length;k++){ var dx=p.x-L[k][0], dz=p.z-L[k][1]; if(dx*dx+dz*dz<1.7){ var g=window.GH?GH(p.x,p.z):0; if(p.y>g+.12&&p.y<g+7){ p.set(L[k][0],g-.3,L[k][1]).applyMatrix4(inv); P.setXYZ(i,p.x,p.y,p.z); ch=true; } break; } } } if(ch){ P.needsUpdate=true; st.merged++; } }); st.spots=TS.length; }
}catch(e){ console.warn('[roadclear]',e); } }
/* 연결로는 나중에 더 생긴다(layout_roads): 도로 수가 바뀌고 1.5초 동안 그대로면 다시 한 번 */
window.G3.register('roadclear',{build:run,update:function(dt){ var n=(window.ROADS2||[]).length; if(n===done) return; if(n!==seen){ seen=n; wait=0; return; } wait+=dt||.016; if(wait>1.5){ var t=performance.now(); run(window.G3); window.ROADCLEAR.ms=Math.round(performance.now()-t); } }});
})();
