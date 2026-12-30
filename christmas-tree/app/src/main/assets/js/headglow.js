/* headglow.js — 💡 밤에 다니는 차·버스·택시·자전거의 전조등 빛이 앞길에 비치게 한다.
 *  둘레 70m 안의 탈것만, 부채꼴 빛 한 장을 여러 벌로 한 번에 그린다. 1인칭으로 모는 내 차는 fpv.js 가 따로 그린다. window.HEADGLOW: {n}
 */
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3) return;
var N=40, FAR=70, HG=window.HEADGLOW={n:0}, im=null, mt=null, M=new T.Matrix4(), S={car:[4.2,8.5,1.0],bus:[5.2,10,3.2],bike:[2.0,4.4,.55]}, A=[];
function build(){ var c=document.createElement('canvas'); c.width=64; c.height=128; var x=c.getContext('2d'), d=x.createImageData(64,128), i, j; for(j=0;j<128;j++) for(i=0;i<64;i++){ var u=(i/63-.5)*2, v=1-j/127, w=.46+.54*Math.sqrt(v), e=Math.abs(u)/w, a=Math.pow(Math.max(0,1-e*e),1.4)*Math.min(1,v*7)*Math.pow(1-v,1.05)*(.8+.2*Math.exp(-Math.pow((e-.4)*4,2))), k=(j*64+i)*4; d.data[k]=255; d.data[k+1]=238; d.data[k+2]=200; d.data[k+3]=a*255; } x.putImageData(d,0,0);
  mt=G3.curveMat(new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0xffffff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-25,polygonOffsetUnits:-25}));
  var g=new T.PlaneGeometry(1,1,1,6).rotateX(-Math.PI/2).translate(0,0,-.5).rotateY(Math.PI); im=new T.InstancedMesh(g,mt,N); im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.name='headglow'; im.count=0; im.frustumCulled=false; im.renderOrder=3; G3.scene.add(im); }
function add(P,x,z,h,k){ if(!isFinite(x+z+h)) return; var d=Math.abs(x-P.px)+Math.abs(z-P.pz); if(d<FAR*1.4) A.push([d,x,z,h,S[k]]); }
function list(P){ A.length=0; var fp=window.FPV&&FPV.on, i, v, t, q; if(window.TRAFFIC) for(i=0;i<TRAFFIC.V.length;i++){ v=TRAFFIC.V[i]; if(v.parked||!v.mesh||!v.mesh.g||!v.mesh.g.visible||fp&&TRAFFIC.riding&&TRAFFIC.cur===v||Math.abs(v.x-P.px)>FAR||Math.abs(v.z-P.pz)>FAR) continue; if(v.type==='kick') continue; add(P,v.x,v.z,v.h,v.type==='car'?'car':'bike'); }
  if(window.BUS) for(i=0;i<BUS.buses.length;i++){ v=BUS.buses[i]; if(v.off||!v.m||!v.m.root.visible||fp&&(BUS.cur===v||v.rider)) continue; add(P,v.x,v.z,v.h,'bus'); }
  t=window.TAXI&&TAXI.car&&TAXI.car(); if(t&&!(fp&&TAXI.active)) add(P,t.x,t.z,t.h,'car'); q=window.CAR; if(q&&q.driving&&!fp) add(P,q.x,q.z,q.h,q===window.CAR0?'car':'bike'); }
function put(n,e){ var gh=window.GH, s=e[4], fx=Math.sin(e[3]), fz=Math.cos(e[3]), x0=e[1]+fx*s[2], z0=e[2]+fz*s[2], y0=gh(x0,z0), xm=x0+fx*s[1]*.5, zm=z0+fz*s[1]*.5, sl=(gh(xm,zm)-y0)/(s[1]*.5); if(Math.abs(sl)>.4) sl=0; var L=s[1], E=M.elements; /* x=오른쪽·폭, y=위, z=앞으로 길이 */
  E[0]=fz*s[0]; E[1]=0; E[2]=-fx*s[0]; E[3]=0; E[4]=0; E[5]=1; E[6]=0; E[7]=0; E[8]=fx*L; E[9]=sl*L; E[10]=fz*L; E[11]=0; E[12]=x0; E[13]=y0+.05; E[14]=z0; E[15]=1; im.setMatrixAt(n,M); }
G3.register('headglow',{ build:function(){}, update:function(dt,G){ var st=G.state(), na=G.night(), o=st.MODE==='hub'?Math.max(0,na-.3)*.95:0; if(o<.02){ if(im) im.visible=false; HG.n=0; return; } if(!(window.__loadDone||window.__lateGo)) return; if(!im) build(); im.visible=true; mt.opacity=Math.min(.62,o); list(st.P); if(A.length>N){ A.sort(function(a,b){ return a[0]-b[0]; }); A.length=N; } for(var i=0;i<A.length;i++) put(i,A[i]); im.count=HG.n=A.length; im.instanceMatrix.needsUpdate=true; } });
})();
