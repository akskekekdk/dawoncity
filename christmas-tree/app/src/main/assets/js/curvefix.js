/* curvefix.js — 📐 화면의 땅은 멀수록 아래로 휜다(engine.js uCurve). 한 장짜리 넓은 판·긴 막대는 꼭짓점만 휘어 가운데가 땅속으로 꺼지므로
 *  (광장 위에 서면 광장이 안 보이고, 모노레일 레일이 사라짐) 로딩 끝에 7m 넘는 삼각형을 잘게 나눈다. window.CURVEFIX
 */
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3) return; var F=window.CURVEFIX={done:false,n:0,tri:0,by:{},MAX:7}, CA=new Map();
/* 긴 변을 반씩 나눈다. 가로 길이만 본다(sx,sz 는 배율). 점 속성은 모두 가운데값 */
function split(g,sx,sy,sz){ var at=g.attributes, P=at.position.array, I=g.index?g.index.array:null, n=I?I.length:at.position.count, K=Object.keys(at), A={}, cnt=at.position.count, out=[], M=F.MAX*F.MAX, mid=new Map(), st=[], i, long=0;
  if(K.some(function(k){ return at[k].isInterleavedBufferAttribute; })||g.morphAttributes&&Object.keys(g.morphAttributes).length) return null;
  function len(a,b){ var x=(A.position[a*3]-A.position[b*3])*sx, y=(A.position[a*3+1]-A.position[b*3+1])*sy, z=(A.position[a*3+2]-A.position[b*3+2])*sz; return x*x+y*y+z*z; }
  A.position=P; for(i=0;i+2<n;i+=3){ var a=I?I[i]:i, b=I?I[i+1]:i+1, c=I?I[i+2]:i+2; if(len(a,b)>M||len(b,c)>M||len(a,c)>M) long++; } if(!long) return null;
  K.forEach(function(k){ A[k]=Array.from(at[k].array); });
  function half(a,b){ var k=a<b?a*4194304+b:b*4194304+a, m=mid.get(k); if(m!==undefined) return m; m=cnt++; K.forEach(function(q){ var s=at[q].itemSize, v=A[q]; for(var j=0;j<s;j++) v.push((v[a*s+j]+v[b*s+j])/2); }); mid.set(k,m); return m; }
  for(i=0;i+2<n;i+=3){ st.push(I?I[i]:i,I?I[i+1]:i+1,I?I[i+2]:i+2); while(st.length){ var z=st.pop(), y=st.pop(), x=st.pop(), p=len(x,y), q=len(y,z), r=len(z,x), w; if(Math.max(p,q,r)<=M||cnt>3e5){ out.push(x,y,z); continue; } if(p>=q&&p>=r){ w=half(x,y); st.push(x,w,z,w,y,z); } else if(q>=r){ w=half(y,z); st.push(x,y,w,x,w,z); } else { w=half(z,x); st.push(x,y,w,w,y,z); } } }
  if(g.groups&&g.groups.length) return null; var G=new T.BufferGeometry(); K.forEach(function(k){ G.setAttribute(k,new T.BufferAttribute(new at[k].array.constructor(A[k]),at[k].itemSize,at[k].normalized)); }); G.setIndex(cnt>65535?new T.BufferAttribute(new Uint32Array(out),1):new T.BufferAttribute(new Uint16Array(out),1)); G.userData=g.userData; F.tri+=out.length/3-n/3; return G; }
F.run=function(root){ var L=[], s=new T.Vector3(); (function go(o,f){ if(o.name==='roomsRoot') return; /* 방 안은 휘지 않는다 */ f(o); for(var i=0;i<o.children.length;i++) go(o.children[i],f); })(root||G3.scene,function(o){ if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.geometry&&o.geometry.attributes&&o.geometry.attributes.position&&!/^_ground/.test(o.name)&&!(o.userData&&o.userData.nocurve)) L.push(o); });
  L.forEach(function(o){ var g=o.geometry; if(!g.boundingSphere) g.computeBoundingSphere(); s.setFromMatrixScale(o.matrixWorld); if(!(g.boundingSphere.radius*Math.max(s.x,s.y,s.z)>F.MAX/2)) return; var m=Array.isArray(o.material)?null:o.material; if(!m||!m.onBeforeCompile&&!m.isMeshStandardMaterial) return;
    var k=g.uuid+'|'+[s.x,s.y,s.z].map(function(v){ return v.toFixed(2); }).join(), r=CA.get(k); if(r===undefined){ try{ r=split(g,s.x,s.y,s.z); }catch(e){ console.warn('[curvefix]',o.name,e); r=null; } CA.set(k,r); } if(r){ o.geometry=r; F.n++; var q=o, nm=''; while(q&&!nm){ nm=q.name; q=q.parent; } F.by[nm]=(F.by[nm]||0)+Math.round((r.index.count-(g.index?g.index.count:g.attributes.position.count))/3); } }); CA.clear(); return F.n; };
G3.register('curvefix',{ build:function(){}, update:function(dt,G){ if(F.done||!(window.WATERFIX&&WATERFIX.done)||!(window.GROUNDMAP&&GROUNDMAP.done)) return; F.done=true; var t=performance.now(); G.scene.updateMatrixWorld(true); F.run(); F.ms=Math.round(performance.now()-t); } });
})();
