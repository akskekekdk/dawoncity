/* slim.js — 🪶 메모리 다이어트. 다 지어진 큰 모양의 면 방향(실수 12바이트)과 색(12바이트)을 4바이트씩으로 줄여 담는다. 보이는 그림은 그대로다.
 *  다 짓고 나서 조금씩 한다. 나중에 그 모양을 다시 고치는 코드가 있어도 되도록 고치기 직전에 실수로 되돌린다. window.SLIM {n,mb,done,off}
 */
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3) return;
var S=window.SLIM={n:0,mb:0,done:false,off:false,keep:null}, q=null, w=0, G0=T.BufferGeometry.prototype, MIN=900;
function back(g){ var a=g.attributes.normal; if(a&&a.normalized&&a.itemSize===4&&a.array instanceof Int8Array){ var f=new Float32Array(a.count*3); for(var i=0;i<a.count;i++){ f[i*3]=a.array[i*4]/127; f[i*3+1]=a.array[i*4+1]/127; f[i*3+2]=a.array[i*4+2]/127; } g.setAttribute('normal',new T.BufferAttribute(f,3)); } }
['computeVertexNormals','applyMatrix4','normalizeNormals','toNonIndexed','merge'].forEach(function(k){ var f=G0[k]; if(f) G0[k]=function(){ back(this); return f.apply(this,arguments); }; });
function plain(a){ return a&&a.constructor!==undefined&&a.isBufferAttribute&&!a.isInstancedBufferAttribute&&a.array instanceof Float32Array&&a.itemSize===3&&a.usage===35044; }
function norm(a){ var s=a.array, n=a.count, d=new Int8Array(n*4), i, l, x, y, z; for(i=0;i<n;i++){ x=s[i*3]; y=s[i*3+1]; z=s[i*3+2]; l=Math.sqrt(x*x+y*y+z*z); if(!(l>1e-6)) continue; l=127/l; d[i*4]=Math.round(x*l); d[i*4+1]=Math.round(y*l); d[i*4+2]=Math.round(z*l); } var b=new T.BufferAttribute(d,4,true); b.slim=true; return b; }
function tint(a){ var s=a.array, n=a.count, d=new Uint8Array(n*4), i, k, v; for(i=0;i<n;i++) for(k=0;k<3;k++){ v=s[i*3+k]; if(!(v>=0&&v<=1)) return null; d[i*4+k]=Math.round(v*255); } var b=new T.InterleavedBufferAttribute(new T.InterleavedBuffer(d,4),3,0,true); b.slim=true; return b; }
function list(){ var seen=new Set(), out=[]; G3.scene.children.forEach(function(t){ if(/^(roomsRoot|cave3d|act_|ig_)/.test(t.name||'')) return; t.traverse(function(o){ var g=o.geometry; if(!o.isMesh||!g||seen.has(g)||!g.attributes||!g.attributes.position||g.attributes.position.count<MIN||g.attributes.position.usage!==35044||o.isSkinnedMesh||g.morphAttributes.position) return; seen.add(g); var N=g.attributes.normal, C=g.attributes.color; out.push([g,plain(N)?N:null,plain(C)&&!o.userData.parts&&!o.userData.dyn?C:null,N?N.version:0,C?C.version:0]); }); }); return out; }
S.one=function(e){ var g=e[0], N=e[1], C=e[2], r; if(N&&g.attributes.normal===N&&N.version===e[3]){ r=norm(N); g.setAttribute('normal',r); S.mb+=N.count*8/1048576; S.n++; if(S.keep) S.keep.push([g,'normal',N,r]); } if(C&&g.attributes.color===C&&C.version===e[4]){ r=tint(C); if(r){ g.setAttribute('color',r); S.mb+=C.count*8/1048576; S.n++; if(S.keep) S.keep.push([g,'color',C,r]); } } };
S.all=function(){ list().forEach(S.one); S.done=true; };
G3.register('slim',{build:function(){},update:function(dt){ if(S.done||S.off) return; if(!q){ if(!window.SOLIDFILL||!(SOLIDFILL.done||SOLIDFILL.bad)||window.NEARCULL&&NEARCULL.on&&!NEARCULL.ready) return; w+=dt||.016; if(w<(window.__loadDone?3:.3)) return; try{ q=list(); }catch(e){ S.done=true; console.warn('[slim]',e); } return; }
  var t0=performance.now(); while(q.length&&performance.now()-t0<(window.__loadDone?2:40)){ try{ S.one(q.pop()); }catch(e){ console.warn('[slim]',e); } } if(!q.length){ S.done=true; q=null; } }});
})();
