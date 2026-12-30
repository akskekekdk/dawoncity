/* lampglow.js — 🏮 공원 등·부두 등·문 앞 등처럼 키 작은 등 아래 바닥에 밤마다 불빛이 번지게 한다(큰길 가로등은 roadside.js 가 한다).
 *  등은 여러 모듈이 따로 세워 두었으므로, 다 불러온 뒤 '밤에 켜지는 따뜻한 재질'의 작은 덩어리를 한 번 훑어 자리를 모은다.
 *  내 둘레 등만 한 번에(그리기 1회) 그린다. window.LAMPGLOW: {n,shown,ms}
 */
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3||!window.COL) return;
var N=80, FAR=62, LG=window.LAMPGLOW={n:0,shown:0,ms:0,done:false}, L=[], im=null, mt=null, px=1e9, pz=1e9, age=0;
var HUE={0xffd890:1,0xffe6a0:1,0xffd070:1,0xffc772:1,0xffd27a:1,0xffe08a:1,0xffe0a0:1,0xfff0b8:1};
var NO=/^(roomsRoot|roadside|traffic|bus|fpv|skyfx|player|car|characters|weather|balloon|taxi|cave3d|ig_|act_|realtown|signals|events)/;
function scan(){ var t0=performance.now(), v=new T.Vector3(), M=new T.Matrix4(), gh=window.GH; G3.scene.updateMatrixWorld(true);
  function mesh(o){ var m=o.material; if(!m||Array.isArray(m)||!m.emissive||!HUE[m.emissive.getHex()]) return; var P=o.geometry&&o.geometry.attributes.position; if(!P||!P.array) return; var I=o.geometry.index&&o.geometry.index.array, C=new Map();
    function add(x,y,z){ var k=Math.round(x/1.2)*4096+Math.round(z/1.2), e=C.get(k); if(!e) C.set(k,[x,x,y,y,z,z]); else { if(x<e[0]) e[0]=x; if(x>e[1]) e[1]=x; if(y<e[2]) e[2]=y; if(y>e[3]) e[3]=y; if(z<e[4]) e[4]=z; if(z>e[5]) e[5]=z; } }
    var i, n; if(o.isInstancedMesh){ for(i=0;i<o.count;i++){ o.getMatrixAt(i,M); v.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld); add(v.x,v.y,v.z); } } else for(i=0,n=I?I.length:P.count;i<n;i++){ v.fromBufferAttribute(P,I?I[i]:i).applyMatrix4(o.matrixWorld); add(v.x,v.y,v.z); }
    C.forEach(function(e){ if(e[1]-e[0]>.8||e[5]-e[4]>.8||e[3]-e[2]>.9) return; var x=(e[0]+e[1])/2, z=(e[4]+e[5])/2, h=(e[2]+e[3])/2-gh(x,z); if(h<1.1||h>4.4) return; if(!L.some(function(q){ return Math.abs(q[0]-x)<2&&Math.abs(q[1]-z)<2; })) L.push([x,z,h]); }); }
  G3.scene.children.forEach(function(g){ if(NO.test(g.name||'')) return; g.traverse(function(o){ if(o.isMesh) mesh(o); }); });
  var B=window.BLD_REG||[]; L=L.filter(function(q){ return !B.some(function(b){ return Math.abs(q[0]-b.x)<b.hw-.1&&Math.abs(q[1]-b.z)<b.hd-.1; }); });
  LG.n=L.length; LG.list=L; LG.ms=Math.round(performance.now()-t0); }
function build(){ var c=document.createElement('canvas'); c.width=c.height=64; var x=c.getContext('2d'), g=x.createRadialGradient(32,32,1,32,32,32); g.addColorStop(0,'rgba(255,222,150,.62)'); g.addColorStop(.35,'rgba(255,208,128,.30)'); g.addColorStop(.7,'rgba(255,198,112,.09)'); g.addColorStop(1,'rgba(255,190,100,0)'); x.fillStyle=g; x.fillRect(0,0,64,64);
  mt=G3.curveMat(new T.MeshBasicMaterial({color:0xffffff,map:new T.CanvasTexture(c),transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-23,polygonOffsetUnits:-23}));
  im=new T.InstancedMesh(new T.CircleGeometry(1,20).rotateX(-Math.PI/2),mt,N); im.name='lampglow'; im.count=0; im.frustumCulled=false; im.renderOrder=3; G3.scene.add(im); }
var D=new T.Object3D(), UP=new T.Vector3(0,1,0), NV=new T.Vector3();
function place(P){ var a=[], gh=window.GH; for(var i=0;i<L.length;i++){ var d=Math.hypot(L[i][0]-P.px,L[i][1]-P.pz); if(d<FAR) a.push([d,L[i]]); } a.sort(function(p,q){ return p[0]-q[0]; }); var n=Math.min(N,a.length);
  for(i=0;i<n;i++){ var q=a[i][1], r=1.5+q[2]*.55, x=q[0], z=q[1], sx=(gh(x+.9,z)-gh(x-.9,z))/1.8, sz=(gh(x,z+.9)-gh(x,z-.9))/1.8; if(Math.abs(sx)>.5||Math.abs(sz)>.5) sx=sz=0; NV.set(-sx,1,-sz).normalize(); D.position.set(x,(gh(x+.7,z)+gh(x-.7,z)+gh(x,z+.7)+gh(x,z-.7))/4+.07,z); D.quaternion.setFromUnitVectors(UP,NV); D.scale.set(r,1,r); D.updateMatrix(); im.setMatrixAt(i,D.matrix); }
  im.count=LG.shown=n; im.instanceMatrix.needsUpdate=true; px=P.px; pz=P.pz; }
G3.register('lampglow',{ build:function(){}, update:function(dt,G){ if(LG.bad) return; if(!LG.done){ if(!(window.__loadDone||window.__lateGo)||window.SOLIDFILL&&!(SOLIDFILL.done||SOLIDFILL.bad)) return; try{ scan(); build(); }catch(e){ LG.bad=true; console.warn('[lampglow]',e); return; } LG.done=true; }
  var S=G.state(), na=G.night(), o=S.MODE==='hub'?Math.max(0,na-.25)*.95:0; im.visible=o>.01; if(!im.visible) return; mt.opacity=o; age+=dt; if(Math.abs(S.P.px-px)+Math.abs(S.P.pz-pz)>5||age>20){ age=0; place(S.P); } } });
})();
