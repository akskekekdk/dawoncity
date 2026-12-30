/* lod.js — 🪶 멀어서 화면에 몇 픽셀도 안 되는 작은 물체를 그리지 않는다(모습은 그대로, 그리기 횟수만 줄인다).
 *  visible 은 다른 모듈이 쓰므로 건드리지 않고 layers 0 번만 끄고 켠다. 몇백 개씩 나눠 훑어 프레임이 튀지 않는다. window.LOD: {on,px,n,hid}
 */
/* 묶음(그룹) 안의 물체 중 하나라도 (x,z) 에서 r 안에 있는가. 건물이 처음 자리에서 외곽으로 옮겨져도 실제 자리를 기준으로 한다(중심점은 시작 뒤 20초 동안만 몇 번 다시 모은다) */
window.NEARGRP=function(g,x,z,r){ var c=g._ng, now=performance.now(); if(!c||(c.k<4&&now-c.t>5000)){ c=g._ng={t:now+Math.random()*900,p:[],k:c?c.k+1:0}; var b=new THREE.Box3(), seen={}; g.updateMatrixWorld(true); g.children.forEach(function(o){ if(o.isLight||o.isPoints) return; if(!o.isInstancedMesh) b.setFromObject(o); else b.makeEmpty(); if(!isFinite(b.min.x)) return; var X=(b.min.x+b.max.x)/2, Z=(b.min.z+b.max.z)/2, k=Math.round(X/12)+','+Math.round(Z/12); if(!seen[k]){ seen[k]=1; c.p.push(X,Z,Math.max(b.max.x-b.min.x,b.max.z-b.min.z)/2); } }); } for(var i=0;i<c.p.length;i+=3) if(Math.hypot(c.p[i]-x,c.p[i+1]-z)<r+c.p[i+2]) return true; return false; };
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3) return; var L=[], at=0, scan=0, cam=new T.Vector3(), c=new T.Vector3(), O=window.LOD={on:true,px:6,n:0,hid:0}, SKIP=/^(traffic|bus|fpv|skyfx|signals|player|car|characters|realtown|roomsRoot|dx_dx|cave3d|ig_)/; /* 방은 빼야 한다: 방 안에서는 이 모듈이 돌지 않아, 마을에서 꺼 둔 가구가 다시 들어갔을 때 영영 안 보였다 */
var ST=null, NL=null;
/* 마을 전체를 한 번에 훑으면 프레임이 튀므로 프레임마다 900개씩 나눠 모은 뒤 바꿔 끼운다 */
function start(G){ ST=[]; NL=[]; G.scene.children.forEach(function(t){ if(!SKIP.test(t.name||'')) ST.push(t); }); }
function collect(){ for(var k=0;k<(window.__loadDone?900:9000)&&ST.length;k++){ var o=ST.pop(), ch=o.children; for(var i=0;i<ch.length;i++) ST.push(ch[i]); if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.frustumCulled||!o.geometry||!o.geometry.attributes||!o.geometry.attributes.position) continue; if(!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); var r=o.geometry.boundingSphere?o.geometry.boundingSphere.radius:0; if(r>0&&r<=40) NL.push(o); } if(!ST.length){ L=NL; ST=NL=null; O.n=L.length; at=0; scan=9; } }
function all(){ L.forEach(function(o){ o.layers.enable(0); o._lod=0; }); O.hid=0; }
window.G3.register('lod',{build:function(){},update:function(dt,G){ G=G&&G.scene?G:window.G3; if(!window.ROADSMOOTH||!ROADSMOOTH.done) return; if(!O.on){ if(O.hid) all(); return; } if(ST) collect(); else if((scan-=dt||.016)<=0) start(G);
  var cm=G.camera; cam.setFromMatrixPosition(cm.matrixWorld); var K=(window.innerHeight||800)/Math.tan((cm.fov||36)*Math.PI/360)/O.px, n=Math.min(L.length,Math.max(500,L.length/14|0)); for(var i=0;i<n;i++){ if(at>=L.length) at=0; var o=L[at++], s=o.geometry.boundingSphere; if(!s) continue; c.copy(s.center).applyMatrix4(o.matrixWorld); var r=s.radius*o.matrixWorld.getMaxScaleOnAxis(), d=c.distanceTo(cam)-r, lim=Math.max(28,r*K), h=o._lod?d>lim*.92:d>lim; if(h!==!!o._lod){ o._lod=h?1:0; if(h){ o.layers.disable(0); O.hid++; } else { o.layers.enable(0); O.hid--; } } } }});
})();
