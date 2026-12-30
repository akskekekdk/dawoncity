/* wake.js — 🚤 배가 지나간 자리의 물살: 뒤로 V자로 퍼지는 잔물결 두 줄과 가운데 흰 거품. window.WAKE: {at(키,x,z,방향,빠르기,반폭,뒤길이), n}
 *  내가 모는 배(act_sea.js·act_track.js)와 저절로 다니는 배(activities.js)가 같은 풀 하나를 쓴다. 물 위에서만 생긴다.
 */
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3) return;
var N=180, W=window.WAKE={n:0}, im=null, D=[], k=0, K=new Map(), M=new T.Matrix4(), C=new T.Color(), PI=Math.PI, last=new Map();
for(var q=0;q<N;q++) D.push({t:9,L:1});
function build(){ var c=document.createElement('canvas'); c.width=32; c.height=128; var x=c.getContext('2d'), d=x.createImageData(32,128), i, j; for(j=0;j<128;j++) for(i=0;i<32;i++){ var u=(i/31-.5)*2, v=j/127, e=Math.max(0,1-u*u), l=Math.sin(v*PI), r=.62+.38*Math.sin(v*31+u*4)*Math.sin(v*13-u*3), a=Math.pow(e,1.3)*Math.pow(l,.7)*r, p=(j*32+i)*4; d.data[p]=d.data[p+1]=d.data[p+2]=255; d.data[p+3]=a*255; } x.putImageData(d,0,0);
  var m=G3.curveMat(new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));
  im=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),m,N); im.instanceMatrix.setUsage(T.DynamicDrawUsage); for(var n=0;n<N;n++){ im.setColorAt(n,C.setRGB(0,0,0)); im.setMatrixAt(n,M.makeScale(0,0,0)); } im.name='wake'; im.frustumCulled=false; im.renderOrder=2; G3.scene.add(im); }
function put(x,z,h,vx,vz,w,l,L,g,b){ var o=D[k]; k=(k+1)%N; o.t=0; o.L=L; o.x=x; o.z=z; o.h=h; o.vx=vx; o.vz=vz; o.w=w; o.l=l; o.g=g; o.b=b; }
function wet(x,z){ return !window.COL||!COL.inWater||COL.inWater(x,z); }
W.at=function(key,x,z,h,v,hw,st){ var o=K.get(key), gap=.55+hw*.5; if(!o||Math.hypot(x-o[0],z-o[1])>8){ K.set(key,[x,z]); return; } if(v<.6||Math.hypot(x-o[0],z-o[1])<gap) return; o[0]=x; o[1]=z; var f=Math.min(1,v/6), fx=Math.sin(h), fz=Math.cos(h), bx=x-fx*st, bz=z-fz*st, s; if(!wet(bx,bz)) return;
  for(s=-1;s<2;s+=2) put(bx+fz*s*hw*.8,bz-fx*s*hw*.8,h-s*.34,fz*s*v*.3,-fx*s*v*.3,.16+hw*.18,gap*2.3,2.6,.35+hw*.2,.2+.34*f); put(bx,bz,h,0,0,hw*1.1,gap*1.9,1.5,.5+hw*.3,.16+.3*f); };
function amb(P,dt){ [window.__amb,window.__swanAmb].forEach(function(A,j){ if(A) A.forEach(function(a){ var p=a.m.position; if(Math.abs(p.x-P.px)>45||Math.abs(p.z-P.pz)>45||!a.m.visible) return; var l=last.get(a.m); if(!l){ last.set(a.m,[p.x,p.z]); return; } var v=Math.hypot(p.x-l[0],p.z-l[1])/dt, h=Math.atan2(p.x-l[0],p.z-l[1]); l[0]=p.x; l[1]=p.z; if(v<20) W.at(a.m,p.x,p.z,h,v,j?.4:a.t==='jet'?.35:.6,j?.6:a.t==='jet'?.8:1.4); }); }); }
G3.register('wake',{ build:function(){}, update:function(dt,G){ var S=G.state(); if(S.MODE!=='hub'||!(window.__loadDone||window.__lateGo)||dt<=0){ if(im) im.visible=false; return; } amb(S.P,dt); if(!im){ if(k===0&&D[0].t>5) return; build(); } var n=0, E=M.elements; for(var i=0;i<N;i++){ var o=D[i]; if(o.t>=o.L){ if(o.w>0){ o.w=0; im.setMatrixAt(i,M.makeScale(0,0,0)); } continue; } o.t+=dt; n++; var u=Math.min(1,o.t/o.L), dr=Math.exp(-o.t*.5); o.x+=o.vx*dt*dr; o.z+=o.vz*dt*dr; var w=o.w+o.g*o.t, l=o.l*(1+o.t*.12), sn=Math.sin(o.h), cs=Math.cos(o.h); E[0]=cs*w; E[1]=0; E[2]=-sn*w; E[3]=0; E[4]=0; E[5]=1; E[6]=0; E[7]=0; E[8]=sn*l; E[9]=0; E[10]=cs*l; E[11]=0; E[12]=o.x; E[13]=.175; E[14]=o.z; E[15]=1; im.setMatrixAt(i,M); var b=o.b*Math.pow(1-u,1.2)*Math.min(1,o.t*6)*(1-G.night()*.55); im.setColorAt(i,C.setRGB(b*.92,b*.98,b)); }
  W.n=n; im.visible=n>0; if(n){ im.instanceMatrix.needsUpdate=true; im.instanceColor.needsUpdate=true; } } });
})();
