/* lod.js — 🪶 멀어서 화면에 몇 픽셀도 안 되는 작은 물체를 그리지 않는다(모습은 그대로, 그리기 횟수만 줄인다).
 *  visible 은 다른 모듈이 쓰므로 건드리지 않고 layers 0 번만 끄고 켠다. 몇백 개씩 나눠 훑어 프레임이 튀지 않는다. window.LOD: {on,px,n,hid}
 */
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3) return; var L=[], at=0, scan=0, cam=new T.Vector3(), c=new T.Vector3(), O=window.LOD={on:true,px:6,n:0,hid:0}, SKIP=/^(traffic|bus|fpv|skyfx|signals|player|car|characters)/;
var ST=null, NL=null;
/* 마을 전체를 한 번에 훑으면 프레임이 튀므로 프레임마다 900개씩 나눠 모은 뒤 바꿔 끼운다 */
function start(G){ ST=[]; NL=[]; G.scene.children.forEach(function(t){ if(!SKIP.test(t.name||'')) ST.push(t); }); }
function collect(){ for(var k=0;k<900&&ST.length;k++){ var o=ST.pop(), ch=o.children; for(var i=0;i<ch.length;i++) ST.push(ch[i]); if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.frustumCulled||!o.geometry||!o.geometry.attributes||!o.geometry.attributes.position) continue; if(!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); var r=o.geometry.boundingSphere?o.geometry.boundingSphere.radius:0; if(r>0&&r<=40) NL.push(o); } if(!ST.length){ L=NL; ST=NL=null; O.n=L.length; at=0; scan=9; } }
function all(){ L.forEach(function(o){ o.layers.enable(0); o._lod=0; }); O.hid=0; }
window.G3.register('lod',{build:function(){},update:function(dt,G){ G=G&&G.scene?G:window.G3; if(!window.ROADSMOOTH||!ROADSMOOTH.done) return; if(!O.on){ if(O.hid) all(); return; } if(ST) collect(); else if((scan-=dt||.016)<=0) start(G);
  var cm=G.camera; cam.setFromMatrixPosition(cm.matrixWorld); var K=(window.innerHeight||800)/Math.tan((cm.fov||36)*Math.PI/360)/O.px, n=Math.min(L.length,Math.max(500,L.length/14|0)); for(var i=0;i<n;i++){ if(at>=L.length) at=0; var o=L[at++], s=o.geometry.boundingSphere; if(!s) continue; c.copy(s.center).applyMatrix4(o.matrixWorld); var r=s.radius*o.matrixWorld.getMaxScaleOnAxis(), d=c.distanceTo(cam)-r, lim=Math.max(28,r*K), h=o._lod?d>lim*.92:d>lim; if(h!==!!o._lod){ o._lod=h?1:0; if(h){ o.layers.disable(0); O.hid++; } else { o.layers.enable(0); O.hid--; } } } }});
})();
