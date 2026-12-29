/* corners.js — 🧱 자투리 모퉁이 마감. 배치가 다 끝난 뒤(SOLIDFILL.done) 한 번만 한다. window.CORNERS
 *  · 화홍문 수원천: 물로 그려져 있는데 걸어 다녔다 → 헤엄치는 물. 수문 몸체는 막는다.
 *  · 타지마할 앞 연못: 파란 네모 → 대리석 테두리와 분수가 있는 연못(들어가지 않는다).
 *  · (-109,97) 끊긴 길 끝: 반듯이 잘린 아스팔트 → 둥근 끝과 연석.
 *  · 문 앞 보도: 아스팔트 마당 위에 겹쳐 흰 가시처럼 보이던 부분을 아스팔트 아래로 넣는다.
 *  · (6,601) 다리 옆 길 조각이 바다로 뾰족하게 나온 곳 → 돌 부두 모퉁이와 배 묶는 말뚝.
 */
(function(){
'use strict';
var T=window.THREE, CN=window.CORNERS={done:false}; if(!T||!window.G3||!window.COL) return;
var PI=Math.PI, jets=null, D=new T.Object3D();
/* 위에서 본 다각형 판(옆면 포함). 마을은 x 가 뒤집혀 있어 안팎 구분 없이 양면으로 그린다 */
function slab(root,P,y0,y1,c,name){ var S=new T.Shape(); P.forEach(function(p,i){ S[i?'lineTo':'moveTo'](p[0],-p[1]); }); var g=new T.ExtrudeGeometry(S,{depth:y1-y0,bevelEnabled:false}); g.rotateX(-PI/2); g.translate(0,y0,0); var m=G3.mat(c,{roughness:.95}); m.side=T.DoubleSide; m.polygonOffset=true; m.polygonOffsetFactor=-6; m.polygonOffsetUnits=-6; var o=new T.Mesh(g,m); o.name=name||'corner'; o.receiveShadow=true; root.add(o); return o; }
function band(A,B){ return A.concat(B.slice().reverse()); }
function arc(a,b,bul,n,off){ var dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx,dz), nx=-dz/L, nz=dx/L, R=[]; for(var i=0;i<=n;i++){ var t=PI*i/n, u=(1-Math.cos(t))/2, h=Math.sin(t)*(bul+(off||0)), e=(off||0)*Math.cos(t); R.push([a[0]+dx*u+nx*h-dx/L*e,a[1]+dz*u+nz*h-dz/L*e]); } return R; }
function hwahong(){ COL.fixWaterAdd(function(x,z){ if(x>27.7&&x<32.3&&z>490.5&&z<505.9) return Math.abs(z-500)>1.5; return undefined; }); COL.box(30,500,2.75,1.5); var s=(T2.stops||[]).filter(function(q){ return q.id==='suw_hwahong'; })[0]; if(s) s.r=Math.max(s.r||0,3.7);
  /* 수문 벽을 타고 올라간 잔디 조각을 땅으로 내린다 */ var b=new T.Box3(), v=new T.Vector3(); G3.scene.traverse(function(o){ if(!o.isMesh||o.name!=='gm_lawn') return; b.setFromObject(o); if(b.min.x>35||b.max.x<25||b.min.z>503||b.max.z<497) return; var p=o.geometry.attributes.position, n=0; for(var i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); if(v.x>24.4&&v.x<35.6&&v.z>497.2&&v.z<502.8&&v.y>.12){ p.setY(i,p.getY(i)-v.y+.02); n++; } } if(n){ p.needsUpdate=true; CN.lawn=(CN.lawn||0)+n; } }); }
function taj(G,root){ var x=-234.95, z0=140.75, z1=146.7, w=1, y=Math.max(.12,GH(x,142)), m=G3.mat(0xf4f0e8,{roughness:.6}); function b(cx,cz,sx,sz){ var o=new T.Mesh(new T.BoxGeometry(sx,.34,sz),m); o.position.set(cx,y+.1,cz); o.castShadow=o.receiveShadow=true; root.add(o); }
  b(x-w-.12,(z0+z1)/2,.24,z1-z0+.48); b(x+w+.12,(z0+z1)/2,.24,z1-z0+.48); b(x,z0-.12,w*2,.24); b(x,z1+.12,w*2,.24);
  jets=new T.InstancedMesh(new T.SphereGeometry(.05,6,5),G3.mat(0xeaf8ff,{roughness:.2,transparent:true,opacity:.85}),40); jets.frustumCulled=false; jets.userData.nocull=1; jets.position.set(x,y+.05,0); jets.zs=[141.5,143,144.5,146]; root.add(jets); COL.box(x,(z0+z1)/2,w+.24,(z1-z0)/2+.24); }
function roadEnd(root){ var a=[-111.25,96.0], b=[-106.6,97.45], y=GH(-109,97.6); if(T2.pave&&T2.pave(-109,95.6)) return; var c=arc(b,a,1.5,14,0), c1=arc(b,a,1.5,14,.02), c2=arc(b,a,1.5,14,.24), d1=arc(b,a,1.5,14,-.5), d2=arc(b,a,1.5,14,-.36);
  slab(root,[[b[0]-.35,b[1]+1.4]].concat(c,[[a[0]-.35,a[1]+1.4]]),y-.12,y-.03,0x585b63,'corner_asp'); slab(root,band(c1,c2),y-.1,y+.1,0xb9b6ae,'corner_curb'); slab(root,band(d1,d2),y-.1,y-.004,0xeeeeee,'corner_line'); CN.end=c; }
function quay(root){ var P=[[9.5,600.15],[8.9,601.6],[7.5,602.85],[6.1,602.8],[5.05,601.9],[4.6,601.15],[5.6,600.95],[7,600.75]], y=.18; slab(root,P,-.3,y+.05,0xbdb8ac,'corner_quay'); var C=P.slice(0,6), I=C.map(function(p){ return [p[0]+(7-p[0])*.1,p[1]+(600.9-p[1])*.1]; }); slab(root,band(C,I),y,y+.17,0x9d998f,'corner_quay_rim');
  var m=G3.mat(0x3c4048,{roughness:.5}), q=new T.Mesh(new T.CylinderGeometry(.13,.17,.42,10),m), h=new T.Mesh(new T.CylinderGeometry(.21,.21,.1,10),m); q.position.set(7,y+.26,602.05); h.position.set(7,y+.5,602.05); q.castShadow=h.castShadow=true; root.add(q); root.add(h); COL.circle(7,602.05,.2); }
function doors(root){ var o=G3.scene.getObjectByName('rs_apron'), nd=((window.ROADSMOOTH||{}).apron||0)*18; if(!o||!nd||!o.geometry.index) return; var g=o.geometry, ix=g.index.array, p=g.attributes.position, A=[], B=[], i, use=new Map(), P=[], I=[];
  for(i=0;i<ix.length;i+=3) (ix[i]<nd&&ix[i+1]<nd&&ix[i+2]<nd?A:B).push(ix[i],ix[i+1],ix[i+2]); if(!A.length) return;
  A.forEach(function(k){ var j=use.get(k); if(j===undefined){ j=P.length/3; use.set(k,j); P.push(p.getX(k),p.getY(k)-.008,p.getZ(k)); } I.push(j); });
  var n=new T.BufferGeometry(); n.setAttribute('position',new T.Float32BufferAttribute(P,3)); n.setIndex(I); n.computeVertexNormals(); var m=G3.mat(0xcfc9bb,{roughness:.95}); m.side=o.material.side; m.polygonOffset=true; m.polygonOffsetFactor=m.polygonOffsetUnits=-15; var q=new T.Mesh(n,m); q.name='corner_door'; q.receiveShadow=o.receiveShadow; q.matrixAutoUpdate=false; o.updateMatrixWorld(); q.matrix.copy(o.matrixWorld); root.add(q); g.setIndex(B); CN.doors=A.length/3; }
CN.run=function(G){ if(CN.done) return; CN.done=true; var root=new T.Group(); root.name='corners'; G.scene.add(root); CN.root=root; [hwahong,function(){ taj(G,root); },function(){ roadEnd(root); },function(){ quay(root); },function(){ doors(root); }].forEach(function(f){ try{ f(); }catch(e){ CN.err=String(e.stack||e); console.warn('[corners]',e); } }); };
G3.register('corners',{build:function(){},update:function(dt,G){ G=G&&G.scene?G:window.G3; if(!CN.done){ if(window.SOLIDFILL&&SOLIDFILL.done&&window.TRUEWATER&&TRUEWATER.done) CN.run(G); return; } if(!CN.root) return; var st=G3.state(), hub=st.MODE==='hub'; CN.root.visible=hub; if(!hub||!jets) return; var dx=st.P.px+235, dz=st.P.pz-142; jets.visible=dx*dx+dz*dz<3600; if(!jets.visible) return; var t=performance.now()/1000; for(var i=0;i<40;i++){ var u=((i%10)/10+t*.9)%1, k=(i/10)|0; D.position.set(Math.sin(i*2.4)*.16*u,1.9*u*(1-u)*1.5,jets.zs[k]+Math.cos(i*2.4)*.16*u); D.scale.setScalar(.6+u*.7); D.updateMatrix(); jets.setMatrixAt(i,D.matrix); } jets.instanceMatrix.needsUpdate=true; }});
})();
