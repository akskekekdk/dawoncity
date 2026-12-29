/* brooks.js — 🌉 흔들다리 밑의 개울과 밧줄.
 *  흔들다리 열 곳이 모두 까만 판 두 장 위에 놓여 있어 골짜기가 아니라 까만 네모로 보였다. 까만 판·네모 바위를 걷어 내고
 *  굽은 물가의 개울·자갈·갈대를 놓고, 다리는 양 끝이 땅에 닿고 가운데가 늘어진 줄다리로 다시 짠다.
 *  물·다리 자리(COL.water/bridge)와 자리 고르기는 건드리지 않는다: 그린 물가 안쪽만 물이라고 마지막 규칙으로만 알려 준다. solidfill 이 끝날 때 부른다. window.BROOKS
 */
(function(){
'use strict';
var T=window.THREE, BK=window.BROOKS={done:false,list:[]}; if(!T||!window.G3||!window.COL) return;
var PI=Math.PI, WY=.145, N=72;
function rnd(s){ return function(){ s=(s*16807)%2147483647; return (s-1)/2147483646; }; }
function raw(x,z){ var U=window.GROUNDMAP&&GROUNDMAP.up; return GH(x,z)-(U?U(x,z):0); }
function pv(x,z){ return window.T2&&T2.pave?T2.pave(x,z):0; }
function inPoly(P,x,z){ var c=false; for(var i=0,j=P.length-1;i<P.length;j=i++){ var a=P[i], b=P[j]; if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) c=!c; } return c; }
function buf(){ return {p:[],c:[],i:[]}; }
function vert(B,x,y,z,c){ B.p.push(x,y,z); B.c.push(c.r,c.g,c.b); return B.p.length/3-1; }
function mesh(B,mat,name){ var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(B.p,3)); g.setAttribute('color',new T.Float32BufferAttribute(B.c,3)); g.setIndex(B.i); g.computeVertexNormals(); var m=new T.Mesh(g,mat); m.name=name; return m; }
/* a→b 를 잇는 네모 막대(면마다 꼭짓점을 따로 두어 각이 산다) */
function bar(B,a,b,w,h,c){ var d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]), up=Math.abs(d.y)>d.length()*.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0), s=new T.Vector3().crossVectors(d,up).normalize().multiplyScalar(w/2), u=new T.Vector3().crossVectors(s,d).normalize().multiplyScalar(h/2), Q=[[1,1],[-1,1],[-1,-1],[1,-1]];
  for(var f=0;f<4;f++){ var q=Q[f], r=Q[(f+1)%4], v=[[a,q],[b,q],[b,r],[a,r]].map(function(e){ return vert(B,e[0][0]+s.x*e[1][0]+u.x*e[1][1],e[0][1]+s.y*e[1][0]+u.y*e[1][1],e[0][2]+s.z*e[1][0]+u.z*e[1][1],c); }); B.i.push(v[0],v[1],v[2],v[0],v[2],v[3]); }
  [[a,1],[b,-1]].forEach(function(e){ var v=Q.map(function(q){ return vert(B,e[0][0]+s.x*q[0]+u.x*q[1],e[0][1]+s.y*q[0]+u.y*q[1],e[0][2]+s.z*q[0]+u.z*q[1],c); }); if(e[1]>0) B.i.push(v[0],v[1],v[2],v[0],v[2],v[3]); else B.i.push(v[0],v[2],v[1],v[0],v[3],v[2]); }); }
var MT=null, MR=null, MS=null, MG=null, MF=null, GS=null, GC=null, GF=null, GP=null, MP=null;
function one(S,k,root){ var cx=S.cx, cz=S.cz, R=rnd(k*977+13), ph=R()*6.28, i, j, x, z;
  /* 미리 재 둔 충돌 지도(solidmap)에 든 옛 바위·기둥·밧줄 자리는 함께 비운다 */ var BX=S.old.map(function(o){ o.updateMatrixWorld(true); return new T.Box3().setFromObject(o); }).filter(function(b){ return b.max.y-S.g.position.y>.15; }), seen=new Set(); for(x=-17;x<=17;x+=.8) for(z=-4.8;z<=4.8;z+=.8) COL._at(cx+x,cz+z,.8).forEach(function(s){ if(!s.m||seen.has(s)) return; seen.add(s); if(Math.abs(s.x-cx)<15.4&&Math.abs(s.z-cz)<1.15&&(s.r||s.hw)<1.4||BX.some(function(b){ return s.x>b.min.x-.4&&s.x<b.max.x+.4&&s.z>b.min.z-.4&&s.z<b.max.z+.4; })){ s.dead=true; BK.freed=(BK.freed||0)+1; } });
  S.old.forEach(function(o){ if(o.parent) o.parent.remove(o); });
  /* ① 물이 들어갈 수 있는 구간: 땅이 평평하고(물 높이 아래) 길이 없는 곳 */
  function flat(x){ for(var z=-3;z<=3.01;z+=1) if(raw(cx+x,cz+z)>.2||pv(cx+x,cz+z)) return false; return true; }
  var a=0, b=0; while(a>-12.3&&flat(a-.5)) a-=.5; while(b<12.3&&flat(b+.5)) b+=.5;
  var mid=(a+b)/2, hx=(b-a)/2/1.1, P=[], RG=[];
  function out(t,d){ var c=Math.cos(t), s=Math.sin(t), r=1+.055*Math.sin(3*t+ph)+.04*Math.sin(5*t+ph*2), e=2/3; return [cx+mid+Math.sign(c)*Math.pow(Math.abs(c),e)*(hx-d)*r, cz+Math.sign(s)*Math.pow(Math.abs(s),e)*Math.max(.12,2.62-d)*r]; }
  for(i=0;i<N;i++) P.push(out(i/N*2*PI,0)); S.poly=P;
  /* ② 물가 흙 → 얕은 물 → 깊은 물 */
  var B=buf(), C=[[-.62,0xb9a878],[-.02,0xcdbb8c],[0,0xb6e0f0],[.4,0x86c8ea],[1.2,0x5fb0e4],[2.1,0x4d9fdc]].map(function(e){ return [e[0],new T.Color(e[1])]; });
  C.forEach(function(e,q){ for(i=0;i<N;i++){ var t=i/N*2*PI, p=out(t,q?e[0]:e[0]-.22*Math.sin(t*7+ph)), g=raw(p[0],p[1]); vert(B,p[0],q===0?g+.012:Math.max(WY,g+.015),p[1],e[1]); } });
  for(j=0;j<C.length-1;j++) for(i=0;i<N;i++){ var u=j*N+i, v=j*N+(i+1)%N; B.i.push(u,u+N,v,v,u+N,v+N); }
  var last=(C.length-1)*N, cc=C[C.length-1][1]; for(i=0;i<N/2-1;i++){ var l=last+i, l2=last+i+1, m=last+(N-i)%N, m2=last+N-i-1; B.i.push(l,m,l2,l2,m,m2); }
  var w=mesh(B,MT,'brook'); w.geometry.attributes.normal.array.forEach(function(_,n,A){ A[n]=n%3===1?1:0; }); w.receiveShadow=true; root.add(w);
  /* ③ 자갈과 갈대 */
  var ST=[], GR=[], D=new T.Object3D(), col=new T.Color(); for(i=0;i<46;i++){ var t2=(i+R()*.8)/46*2*PI, p2=out(t2,-.12-R()*.5); if(Math.abs(p2[1]-cz)<1.6||pv(p2[0],p2[1])) continue; if(R()<.3) GR.push(p2); else ST.push(p2); }
  if(ST.length){ var I=new T.InstancedMesh(GS,MS,ST.length); ST.forEach(function(p,n){ var s=.14+R()*.2; D.position.set(p[0],raw(p[0],p[1])+.03,p[1]); D.rotation.set(0,R()*6.28,0); D.scale.set(s*(1+R()*.6),.07+R()*.09,s); D.updateMatrix(); I.setMatrixAt(n,D.matrix); var gv=.62+R()*.24; I.setColorAt(n,col.setRGB(gv,gv*.97,gv*.92)); }); I.name='brook_stone'; bound(I,cx+mid,cz,hx+3); root.add(I); }
  if(GR.length){ var I2=new T.InstancedMesh(GC,MG,GR.length*4); GR.forEach(function(p,n){ for(var q=0;q<4;q++){ var h=.35+R()*.45; D.position.set(p[0]+(R()-.5)*.3,raw(p[0],p[1])+h/2,p[1]+(R()-.5)*.3); D.rotation.set((R()-.5)*.35,0,(R()-.5)*.35); D.scale.set(1,h,1); D.updateMatrix(); I2.setMatrixAt(n*4+q,D.matrix); I2.setColorAt(n*4+q,col.setHSL(.26+R()*.06,.42,.36+R()*.14)); } }); I2.name='brook_reed'; bound(I2,cx+mid,cz,hx+3); root.add(I2); }
  /* ④ 흐르는 물결 */
  S.fl=new T.InstancedMesh(GF,MF,14); S.fl.name='brook_flow'; bound(S.fl,cx+mid,cz,hx+3); S.fs=[]; for(i=0;i<14;i++) S.fs.push([R(),(R()*2-1)*.72,.35+R()*.3,.5+R()*.7]); S.x0=cx+mid-hx*.93; S.len=hx*1.86; S.mid=cx+mid; S.hx=hx; root.add(S.fl); flow(S,0);
  /* ⑤ 다리: 길이 있는 끝은 물러나고, 양 끝은 땅에 닿고 가운데는 늘어진다 */
  function reach(sd){ var h=15; while(h>8&&[0,.6,1.2].some(function(q){ return pv(cx+sd*(h+q),cz-1.1)||pv(cx+sd*(h+q),cz+1.1); })) h-=.55; return h; }
  var hL=reach(-1), hR=reach(1), M=[], gy=S.g.position.y; function lr(x){ var h=x<0?hL:hR, e=Math.max(0,h-Math.abs(x)), r=Math.min(1,e/2.6); r=r*r*(3-2*r); return .06+(.32+.2*Math.pow(x/h,2)-.06)*r; }
  function gmax(x){ var g=-9; for(var z=-1;z<=1;z+=.5) g=Math.max(g,raw(cx+x,cz+z)); return g; }
  function top(x){ var lo=x<0?gmax(-hL):gmax(hR), y=Math.min(lo,.3)+lr(x); for(var q=-1;q<=1;q+=.5) y=Math.max(y,gmax(x+q)+.05); return y; }
  function sm(x){ return (top(x-.8)+2*top(x)+top(x+.8))/4; }
  /* 판자는 하나로 묶어 그린다(예순 번 그리던 것을 한 번에). 낱개일 때는 멀리서 판자만 사라졌다 */ S.pl=[]; S.deck.children.slice().forEach(function(p){ var x=p.userData.px; if(x!=null&&x>-hL&&x<hR) S.pl.push([x,sm(x)-.035,R()]); S.deck.remove(p); });
  S.dk=new T.InstancedMesh(GP,MP,S.pl.length); S.pl.forEach(function(p,n){ var v=.9+p[2]*.2; S.dk.setColorAt(n,col.setHex(n%2?0xa88458:0x98744a).multiplyScalar(v)); }); S.dk.name='brook_deck'; bound(S.dk,cx+(hR-hL)/2,cz,17); root.add(S.dk); sway(S,0,1e9,1e9);
  var RB=buf(), rope=new T.Color(0xd9c79a), wood=new T.Color(0x7a5636), dark=new T.Color(0x5d4028), E=[-hL+.5,hR-.5], yE=E.map(sm);
  [-1,1].forEach(function(sd){ var zz=cz+sd*1.1; E.forEach(function(ex,q){ var g=raw(cx+ex,cz+sd*1.28); bar(RB,[cx+ex,g-.2,cz+sd*1.28],[cx+ex,yE[q]+2.35,cz+sd*1.28],.24,.24,wood); bar(RB,[cx+ex,yE[q]+2.33,cz+sd*1.28],[cx+ex,yE[q]+2.45,cz+sd*1.28],.34,.34,dark); COL.circle(cx+ex,cz+sd*1.28,.15); });
    function cab(x){ var u=(x-E[0])/(E[1]-E[0]), a0=yE[0]+2.15, b0=yE[1]+2.15, s=a0+(b0-a0)*u, lowY=sm((E[0]+E[1])/2)+.82, sag=(a0+b0)/2-lowY; return Math.max(s-sag*4*u*(1-u),sm(x)+.8); }
    var n=Math.round((E[1]-E[0])/1.1), px0=null; for(i=0;i<=n;i++){ var xx=E[0]+(E[1]-E[0])*i/n, cy=cab(xx), dy=sm(xx); if(px0){ bar(RB,[cx+px0[0],px0[1],zz],[cx+xx,cy,zz],.07,.07,rope); bar(RB,[cx+px0[0],px0[2]+.42,zz],[cx+xx,dy+.42,zz],.04,.04,rope); } if(i&&i<n) bar(RB,[cx+xx,dy-.03,zz],[cx+xx,cy,zz],.035,.035,rope); px0=[xx,cy,dy]; }
    /* 기둥 뒤로 땅에 묶은 줄 */ E.forEach(function(ex,q){ var o=q?1:-1, ax=ex+o*1.5; if(pv(cx+ax,zz)) return; bar(RB,[cx+ex,yE[q]+2.15,cz+sd*1.28],[cx+ax,raw(cx+ax,cz+sd*1.6),cz+sd*1.6],.06,.06,rope); }); });
  E.forEach(function(ex,q){ bar(RB,[cx+ex,yE[q]+2.2,cz-1.45],[cx+ex,yE[q]+2.2,cz+1.45],.18,.2,dark); });
  var rm=mesh(RB,MR,'brook_rope'); rm.castShadow=false; root.add(rm);
  /* ⑥ 발 높이: 걷어 낸 바위·까만 판에 맞춰 둔 올림은 지우고 새 판자에 맞춘다 */
  if(window.GROUNDMAP&&GROUNDMAP.setUp) GROUNDMAP.setUp(cx-16.4,cz-4.4,cx+16.4,cz+4.4,function(X,Z){ var dx=X-cx; if(pv(X,Z)) return undefined; if(Math.abs(Z-cz)<1.3&&dx>-hL-.05&&dx<hR+.05) return Math.max(0,sm(dx)-raw(X,Z)); return 0; });
  S.hL=hL; S.hR=hR; S.x1=mid-hx*1.12; S.x2=mid+hx*1.12; }
function bound(I,x,z,r){ I.geometry=I.geometry.clone(); I.geometry.boundingSphere=new T.Sphere(new T.Vector3(x,.3,z),r); I.userData.nocull=1; }
var D2=new T.Object3D();
/* 밟으면 출렁이는 판자 */
function sway(S,t,px,pz){ var dz=Math.abs(pz-S.cz)<2.5?1:.3; for(var i=0;i<S.pl.length;i++){ var p=S.pl[i], x=S.cx+p[0], near=Math.max(0,1-Math.abs(x-px)/6)*dz; D2.position.set(x,p[1]+Math.sin(t*3+i*.5)*(.008+.05*near),S.cz); D2.rotation.set(0,0,Math.sin(t*2.4+i*.7)*.03*(1+near*2)); D2.scale.set(1,1,1); D2.updateMatrix(); S.dk.setMatrixAt(i,D2.matrix); } S.dk.instanceMatrix.needsUpdate=true; }
function flow(S,t){ for(var i=0;i<S.fs.length;i++){ var f=S.fs[i], u=(f[0]+t*f[2]/S.len)%1, x=S.x0+u*S.len, e=Math.pow(1-Math.pow(Math.abs(x-S.mid)/(S.hx*1.02),3),1/3)||0, a=Math.min(1,Math.min(u,1-u)*6); D2.position.set(x,WY+.012,S.cz+f[1]*2.3*e+.12*Math.sin(x*1.7+i)); D2.rotation.set(0,0,0); D2.scale.set(f[3]*a+.001,1,a+.001); D2.updateMatrix(); S.fl.setMatrixAt(i,D2.matrix); } S.fl.instanceMatrix.needsUpdate=true; }
BK.run=function(G){ if(BK.done) return; BK.done=true; var L=window.__susp||[]; if(!L.length) return; var root=new T.Group(); root.name='brooks'; G.scene.add(root); BK.root=root;
  MT=G.mat(0xffffff,{roughness:.35}); MT.vertexColors=true; MT.polygonOffset=true; MT.polygonOffsetFactor=-12; MT.polygonOffsetUnits=-12; MR=G.mat(0xffffff,{roughness:.9}); MR.vertexColors=true; MS=G.mat(0xffffff,{roughness:.95}); MG=G.mat(0xffffff,{roughness:.9}); MF=G.mat(0xffffff,{transparent:true,opacity:.42,depthWrite:false}); MF.polygonOffset=true; MF.polygonOffsetFactor=-14; MF.polygonOffsetUnits=-14;
  GP=new T.BoxGeometry(.46,.07,2); MP=G.mat(0xffffff,{roughness:.9}); GS=new T.IcosahedronGeometry(1,0); GC=new T.ConeGeometry(.035,1,4); GF=new T.PlaneGeometry(1,.05); GF.rotateX(-PI/2);
  L.forEach(function(S,k){ try{ one(S,k,root); BK.list.push(S); }catch(e){ BK.err=String(e.stack||e); console.warn('[brooks]',e); } });
  COL.fixWaterAdd(function(x,z){ for(var i=0;i<BK.list.length;i++){ var S=BK.list[i]; if(Math.abs(z-S.cz)<3.01&&Math.abs(x-S.cx)<12.51) return Math.abs(z-S.cz)>1.3&&inPoly(S.poly,x,z); } return undefined; }); };
G3.register('brooks',{build:function(){},update:function(dt,G){ if(!BK.root) return; var st=(G&&G.state?G:window.G3).state(), hub=st.MODE==='hub'; BK.root.visible=hub; if(!hub) return; var P=st.P, t=performance.now()/1000; for(var i=0;i<BK.list.length;i++){ var S=BK.list[i]; if(Math.abs(S.cx-P.px)<45&&Math.abs(S.cz-P.pz)<45){ flow(S,t); if(Math.abs(S.cx-P.px)<27&&Math.abs(S.cz-P.pz)<12) sway(S,t,P.px,P.pz); } } }});
})();
