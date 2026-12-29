/* fire.js — 🔥 불길: 아래에서 피어올라 가늘어지며 흰노랑 → 주황 → 붉은 끝으로 바뀌는 불꽃. 가까운 불 4곳만 움직인다.
 *  FIRE.add({obj,x,y,z,s,on}) : obj(그룹) 기준 자리, s=크기(1이면 모닥불), on()=0~1 세기. 그룹이 안 보이면 쉰다.
 */
(function(){
'use strict';
var T=window.THREE, G3=window.G3; if(!T||!G3) return;
var F=window.FIRE={list:[],add:function(o){ F.list.push(o); return o; }}, NF=4, NP=26, N=NF*NP, m=null, P, C, sl=[], pt=[], nt=0, near=[], v=new T.Vector3(), t=0;
function tex(){ var c=document.createElement('canvas'); c.width=64; c.height=96; var g=c.getContext('2d'), im=g.createImageData(64,96); for(var y=0;y<96;y++) for(var x=0;x<64;x++){ var h=1-y/95, w=.92*Math.pow(Math.max(0,1-h),.62)*Math.min(1,h*5+.25), u=Math.abs((x-31.5)/31.5), a=Math.max(0,1-u/(w||.001)); a=Math.pow(a,.8)*Math.min(1,h*7)*Math.min(1,(1-h)*4); var k=(y*64+x)*4; im.data[k]=im.data[k+1]=im.data[k+2]=255; im.data[k+3]=Math.round(255*Math.min(1,a*1.25)); } g.putImageData(im,0,0); return new T.CanvasTexture(c); }
function birth(p,u){ var a=Math.random()*6.283, r=Math.sqrt(Math.random()); p.x=Math.cos(a)*r; p.z=Math.sin(a)*r; p.u=u||0; p.l=.55+Math.random()*.5; p.h=.75+Math.random()*.6-r*.35; p.w=.8+Math.random()*.5; p.a=Math.random()*6.283; }
function build(G){ var g=new T.BufferGeometry(), uv=[], ix=[], i; P=new Float32Array(N*12); C=new Float32Array(N*16); for(i=0;i<N;i++){ uv.push(0,0,1,0,1,1,0,1); var k=i*4; ix.push(k,k+1,k+2,k,k+2,k+3); pt[i]={}; birth(pt[i],Math.random()); } g.setAttribute('position',new T.BufferAttribute(P,3)); g.setAttribute('color',new T.BufferAttribute(C,4)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(ix);
  var mt=new T.MeshBasicMaterial({map:tex(),transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide,toneMapped:false}); mt.premultipliedAlpha=true; mt=G.curveMat?G.curveMat(mt):mt; m=new T.Mesh(g,mt); m.name='fire'; m.frustumCulled=false; m.renderOrder=3; m.visible=false; G.scene.add(m); }
function shown(o){ for(;o;o=o.parent) if(!o.visible) return false; return true; }
function pick(px,pz){ var L=[]; for(var i=0;i<F.list.length;i++){ var f=F.list[i], k=f.on?f.on():1; if(k<.02||f.obj&&(!f.obj.parent||!shown(f.obj))) continue; if(f.obj){ v.set(f.x||0,f.y||0,f.z||0); f.obj.localToWorld(v); } else v.set(f.x,f.y,f.z); var d=Math.hypot(v.x-px,v.z-pz); if(d<55) L.push([d,f,v.x,v.y,v.z]); } L.sort(function(a,b){ return a[0]-b[0]; }); return L.slice(0,NF); }
G3.register('fire',{build:build,update:function(dt,G){ if(!m) return; var s=G.state(), H=s.P; nt-=dt; if(nt<=0){ nt=.3; near=pick(H.px,H.pz); m.visible=near.length>0; } if(!near.length) return; t+=dt=Math.min(dt,.06); var cam=G.camera, e=cam.matrixWorld.elements, rx=e[0], rz=e[2], rl=Math.hypot(rx,rz)||1; rx/=rl; rz/=rl;
  for(var f=0;f<NF;f++){ var q=near[f], S=q?(q[1].s||1):0, on=q?(q[1].on?q[1].on():1):0; for(var j=0;j<NP;j++){ var i=f*NP+j, p=pt[i], o=i*12, c=i*16, a=0; if(!q||on<.02){ for(var z=0;z<12;z++) P[o+z]=0; for(z=0;z<16;z++) C[c+z]=0; continue; }
      p.u+=dt/p.l; if(p.u>=1) birth(p,p.u%1); var u=p.u, sw=Math.sin(t*5.2+p.a+u*3)*.05*u+Math.sin(t*1.9+f)*.05*u*u, k=1-u*.82, x=q[2]+(p.x*.30*k+sw)*S, zz=q[4]+(p.z*.30*k)*S, hh=(.55+.35*(1-u))*p.h*S*(.45+.55*on)*Math.min(1,u*6+.35), y=q[3]+(u*u*.35+u*.42)*p.h*S*on, w=.27*p.w*S*(1-u*.72), ln=(sw*1.6+Math.sin(t*7+p.a)*.03)*S;
      var ax=x-rx*w, az=zz-rz*w, bx=x+rx*w, bz=zz+rz*w; P[o]=ax; P[o+1]=y; P[o+2]=az; P[o+3]=bx; P[o+4]=y; P[o+5]=bz; P[o+6]=bx+rx*ln; P[o+7]=y+hh; P[o+8]=bz+rz*ln; P[o+9]=ax+rx*ln; P[o+10]=y+hh; P[o+11]=az+rz*ln;
      a=Math.min(1,u*8)*Math.pow(1-u,.9)*.62*on; var r=1.25-.25*u, g=u<.35?.92-u*.9:.605-(u-.35)*.62, b=u<.3?.5-u*1.5:.05; for(var n=0;n<4;n++){ var up=n>1?.78:1; C[c+n*4]=r; C[c+n*4+1]=g*up; C[c+n*4+2]=b*up; C[c+n*4+3]=a; } } }
  m.geometry.attributes.position.needsUpdate=true; m.geometry.attributes.color.needsUpdate=true; }});
})();
