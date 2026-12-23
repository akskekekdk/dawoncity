/* crosswalk.js — 🚶 신호 교차로의 보행 신호등(빨강·초록·깜박임·남은 초)과 초록불에 건너는 사람들.
 *  signals.js 가 만든 교차로마다 횡단보도 양끝에 보행 신호등을 세우고, 내 근처 교차로 한 곳에만 사람 몇 명을 둔다.
 *  window.CROSSWALK: peds, n / SIGNALS.ped(x,z,h,len) → 앞에서 건너는 사람 때문에 지켜야 할 최고 속도
 */
(function(){
'use strict';
var T=window.THREE, SG=window.SIGNALS; if(!T||!window.G3||!SG) return; var PI=Math.PI, CW=window.CROSSWALK={peds:[],n:0}, LP=[], CD=[], ready=false, bad=false, cur=null, scan=0, tm=0;
function gh(x,z){ return window.GH?GH(x,z):0; }
function clear(x,z,r){ if(COL.inWater(x,z)||(window.WATERMASK&&WATERMASK(x,z))) return false; var q=COL.resolve(x,z,r||.25); return Math.abs(q[0]-x)+Math.abs(q[1]-z)<.05; }
function push(d,g,M,c){ g=g.index?g.toNonIndexed():g; if(M) g.applyMatrix4(M); var p=g.attributes.position.array, n=g.attributes.normal.array, u=g.attributes.uv.array, i; for(i=0;i<p.length;i++){ d.p.push(p[i]); d.n.push(n[i]); } for(i=0;i<u.length;i++) d.u.push(u[i]); for(i=0;i<p.length/3;i++) d.c.push(c[0],c[1],c[2]); }
function buf(){ return {p:[],n:[],u:[],c:[]}; }
function geo(d){ var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(d.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(d.n,3)); g.setAttribute('uv',new T.Float32BufferAttribute(d.u,2)); g.setAttribute('color',new T.Float32BufferAttribute(d.c,3)); return g; }
function figure(walk){ var c=document.createElement('canvas'); c.width=c.height=64; var x=c.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,64,64); x.strokeStyle=x.fillStyle='#fff'; x.lineCap='round'; x.beginPath(); x.arc(32,12,6.5,0,7); x.fill(); function ln(w,a){ x.lineWidth=w; x.beginPath(); x.moveTo(a[0],a[1]); for(var i=2;i<a.length;i+=2) x.lineTo(a[i],a[i+1]); x.stroke(); }
  if(walk){ ln(9,[32,25,31,38]); ln(5,[31,25,21,33,18,30]); ln(5,[33,25,42,33,47,30]); ln(6,[31,39,38,48,38,58]); ln(6,[31,39,25,49,17,56]); } else { ln(12,[32,26,32,38]); ln(5,[24,25,23,40]); ln(5,[40,25,41,40]); ln(6,[28,39,28,58]); ln(6,[36,39,36,58]); } return new T.CanvasTexture(c); }

function build(G){ var S=buf(), L={}, GR=[.24,.26,.28], BK=[.02,.022,.024], W=[1,1,1];
  SG.list.forEach(function(s){ s.arms.forEach(function(a){ var fx=Math.sin(a.h), fz=Math.cos(a.h), rx=-fz, rz=fx; a.cw=[];
    [-1,1].forEach(function(sd){ var e=null, k, la, x, z; for(k=0;k<6&&!e;k++){ la=a.w/2+.75+k*.45; x=a.sx+rx*sd*la+fx*1.95; z=a.sz+rz*sd*la+fz*1.95; if(SG.off(x,z)>.15&&clear(x,z)) e=[x,z,la]; } a.cw.push(e);
      /* 신호등 기둥: 횡단보도 옆, 건너편 사람을 바라본다 */ var p=null, fo=[3.4,.4,3.9]; for(k=0;k<9&&!p;k++){ la=a.w/2+.8+(k/3|0)*.5; var f=fo[k%3]; x=a.sx+rx*sd*la+fx*f; z=a.sz+rz*sd*la+fz*f; if(SG.off(x,z)>.3&&clear(x,z)) p=[x,z]; } if(!p) return;
      var B=new T.Matrix4().makeRotationY(Math.atan2(-rx*sd,-rz*sd)); B.setPosition(p[0],gh(p[0],p[1]),p[1]); function at(X,Y,Z){ return new T.Matrix4().multiplyMatrices(B,new T.Matrix4().makeTranslation(X,Y,Z)); }
      push(S,new T.CylinderGeometry(.045,.06,2.3,8),at(0,1.15,0),GR); push(S,new T.BoxGeometry(.34,.72,.16),at(0,2.2,.06),BK); push(S,new T.BoxGeometry(.24,.34,.12),at(.29,2.03,.06),BK); push(S,new T.BoxGeometry(.38,.025,.24),at(0,2.57,.12),BK); push(S,new T.BoxGeometry(.14,.2,.1),at(0,1.0,.07),[.85,.68,.1]);
      ['r','g','c'].forEach(function(c){ var K=s.off+'_'+a.g+'_'+c, D=L[K]||(L[K]=buf()); push(D,c==='c'?new T.PlaneGeometry(.2,.28):new T.PlaneGeometry(.29,.31),c==='c'?at(.29,2.03,.125):at(0,c==='r'?2.37:2.03,.145),W); }); CW.n++; }); }); });
  var g=SG.grp, m=new T.Mesh(geo(S),G.curveMat(new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.25}))); g.add(m);
  var tr=figure(false), tg=figure(true); Object.keys(L).forEach(function(K){ var q=K.split('_'), o={off:+q[0],g:+q[1],c:q[2],v:null}, tx=q[2]==='r'?tr:tg; if(q[2]==='c'){ o.cv=document.createElement('canvas'); o.cv.width=48; o.cv.height=64; o.tx=tx=new T.CanvasTexture(o.cv); } o.m=G.curveMat(new T.MeshBasicMaterial({map:tx,color:0xffffff})); LP.push(o); g.add(new T.Mesh(geo(L[K]),o.m)); });
  people(G); ready=true; }

/* 사람: 몸통(머리·옷 한 덩어리) + 팔다리 넷 */
function people(G){ var mat=G.curveMat(new T.MeshStandardMaterial({vertexColors:true,roughness:.85})), COAT=[[.75,.25,.27],[.2,.38,.62],[.88,.72,.35],[.3,.5,.36],[.55,.42,.66],[.82,.8,.76]], HAIR=[[.1,.07,.05],[.25,.14,.07],[.07,.07,.09]], SK=[.96,.77,.63], PT=[[.16,.19,.27],[.32,.28,.24],[.1,.1,.12]];
  function tr(x,y,z,sx,sy,sz){ return new T.Matrix4().makeTranslation(x,y,z).scale(new T.Vector3(sx||1,sy||1,sz||1)); }
  for(var i=0;i<6;i++){ var c=COAT[i], h=HAIR[i%3], p=PT[i%3], g=new T.Group(), B=buf(); push(B,new T.CylinderGeometry(.13,.19,.5,12),tr(0,.72,0,1,1,.8),c); push(B,new T.SphereGeometry(.13,12,8),tr(0,.96,0,1.05,.5,.85),c); push(B,new T.CylinderGeometry(.075,.085,.07,10),tr(0,1.02,0),[c[0]*.7,c[1]*.7,c[2]*.7]); push(B,new T.SphereGeometry(.17,16,12),tr(0,1.18,0,1,1.05,.98),SK); push(B,new T.SphereGeometry(.183,16,10,0,PI*2,0,PI*.5).rotateX(-.62),tr(0,1.195,-.012,1,1.05,1.02),h); if(i%2) push(B,new T.SphereGeometry(.15,12,10),tr(0,1.08,-.09,1.05,1.3,.6),h);
    [-1,1].forEach(function(s){ push(B,new T.SphereGeometry(.02,8,6),tr(s*.06,1.18,.158),[.06,.05,.05]); }); if(i%3===0) push(B,new T.BoxGeometry(.24,.3,.12),tr(0,.8,-.2),[.25,.3,.42]);
    var body=new T.Mesh(geo(B),mat); body.castShadow=true; g.add(body); var lm=[]; [-1,1].forEach(function(s){ var D=buf(); push(D,new T.CylinderGeometry(.062,.055,.44,8),tr(0,-.22,0),p); push(D,new T.BoxGeometry(.11,.08,.2),tr(0,-.45,.035),[.93,.92,.9]); var l=new T.Mesh(geo(D),mat); l.position.set(s*.08,.5,0); g.add(l); lm.push(l); });
    [-1,1].forEach(function(s){ var D=buf(); push(D,new T.CylinderGeometry(.045,.04,.36,8),tr(0,-.18,0),c); push(D,new T.SphereGeometry(.045,8,6),tr(0,-.38,0),SK); var l=new T.Mesh(geo(D),mat); l.position.set(s*.185,.95,0); l.rotation.z=s*.12; g.add(l); lm.push(l); });
    g.scale.setScalar(.95+(i%3)*.05); g.visible=false; SG.grp.add(g); CW.peds.push({g:g,l:lm,i:i,on:false,x:0,z:0,h:0,st:'',sp:0,ph:i,t:0,vmax:2.35+(i%3)*.12}); } }

function put(p,s,k,sd){ var a=s.arms[k], e=a.cw[sd]; p.s=s; p.k=k; p.sd=sd; p.x=e[0]+(p.i%3-1)*.35*Math.sin(a.h); p.z=e[1]+(p.i%3-1)*.35*Math.cos(a.h); var o=a.cw[1-sd]; p.h=Math.atan2(o[0]-e[0],o[1]-e[1]); p.st='wait'; p.t=0; p.on=true; }
function spots(s){ var o=[]; s.arms.forEach(function(a,k){ if(a.cw&&a.cw[0]&&a.cw[1]) o.push([k,0],[k,1]); }); return o; }
function choose(P){ var b=null, bd=62; SG.list.forEach(function(s){ var d=Math.hypot(s.x-P[0],s.z-P[1]); if(d<bd&&spots(s).length){ bd=d; b=s; } }); if(b===cur) return; cur=b; var o=b?spots(b):[]; CW.peds.forEach(function(p,i){ if(!b){ p.on=p.g.visible=false; return; } var q=o[(i*3+(i/o.length|0))%o.length]; put(p,b,q[0],q[1]); }); }
/* 차가 그 자리를 밟고 있나 */
function carAt(x,z){ var V=window.TRAFFIC&&TRAFFIC.V||[], i, v; function hit(v,L){ var dx=x-v.x, dz=z-v.z; if(dx>5||dx<-5||dz>5||dz<-5) return false; var f=dx*Math.sin(v.h)+dz*Math.cos(v.h), l=dx*Math.cos(v.h)-dz*Math.sin(v.h); return Math.abs(l)<1.0&&f>-L&&f<L+.3+Math.min(1.6,Math.abs(v.speed||0)*.35); } for(i=0;i<V.length;i++){ v=V[i]; if(!v.taken&&v.mesh.g.visible&&hit(v,v.type==='car'?1.6:.9)) return true; } return !!(window.CAR&&CAR.driving&&hit(CAR,1.7)); }
/* 같은 모퉁이의 옆 횡단보도로 (차도를 밟지 않을 때만) */
function next(p){ var s=p.s, e=[p.x,p.z], best=null, bd=16; s.arms.forEach(function(a,k){ if(k===p.k||!a.cw[0]||!a.cw[1]) return; [0,1].forEach(function(sd){ var q=a.cw[sd], d=Math.hypot(q[0]-e[0],q[1]-e[1]); if(d>=bd) return; for(var u=1;u<8;u++){ var x=e[0]+(q[0]-e[0])*u/8, z=e[1]+(q[1]-e[1])*u/8; if(SG.off(x,z)<.1||!clear(x,z,.2)) return; } bd=d; best=[k,sd]; }); }); return best; }
function step(p,dt){ var a=p.s.arms[p.k], w=SG.walk(p.s.off,a.g), tx=null, tz, v=0; p.t+=dt;
  if(p.st==='wait'){ var o=a.cw[1-p.sd]; if(w[0]==='g'&&p.t>.3+p.i*.18&&Math.hypot(o[0]-p.x,o[1]-p.z)/p.vmax<w[1]+1.2){ p.st='go'; p.t=0; p.bl=0; } }
  if(p.st==='go'){ var q=a.cw[1-p.sd], j=(p.i%3-1)*.35; tx=q[0]+j*Math.sin(a.h); tz=q[1]+j*Math.cos(a.h); v=p.vmax*(w[0]==='g'?.92:w[0]==='f'?1:1.25); }
  else if(p.st==='side'){ var b=p.s.arms[p.nx[0]].cw[p.nx[1]]; tx=b[0]; tz=b[1]; v=1.3; }
  if(tx!=null){ var dx=tx-p.x, dz=tz-p.z, d=Math.hypot(dx,dz), th=Math.atan2(dx,dz); if(d<.12){ if(p.st==='go'){ p.sd=1-p.sd; var n=next(p); if(n){ p.st='side'; p.nx=n; } else { p.st='wait'; } p.t=0; } else { p.k=p.nx[0]; p.sd=p.nx[1]; p.st='wait'; p.t=0; } v=0; }
    else { p.h+=Math.atan2(Math.sin(th-p.h),Math.cos(th-p.h))*Math.min(1,dt*8); if(p.st==='go'&&carAt(p.x+dx/d*.7,p.z+dz/d*.7)&&p.bl<2.5){ p.bl+=dt; v=0; } p.sp+=(v-p.sp)*Math.min(1,dt*7); var m=Math.min(d,p.sp*dt); p.x+=dx/d*m; p.z+=dz/d*m; } }
  if(p.st==='wait'){ p.sp*=Math.max(0,1-dt*9); var c=a.cw[1-p.sd], hh=Math.atan2(c[0]-p.x,c[1]-p.z)+Math.sin(tm*.5+p.i*2)*.25; p.h+=Math.atan2(Math.sin(hh-p.h),Math.cos(hh-p.h))*Math.min(1,dt*4); }
  /* 내 차가 바로 앞까지 오면 옆으로 비켜선다 */
  if(window.CAR&&CAR.driving&&Math.abs(CAR.speed||0)>.6){ var cx=p.x-CAR.x, cz=p.z-CAR.z, sg=CAR.speed>0?1:-1, sf=Math.sin(CAR.h), cf=Math.cos(CAR.h), f=(cx*sf+cz*cf)*sg, l=cx*cf-cz*sf; if(f>-1.6&&f<2+Math.abs(CAR.speed)*.45&&Math.abs(l)<1.35){ var mv=(l<0?-1:1)*Math.min(1.4-Math.abs(l),dt*5.5), nx=p.x+cf*mv, nz=p.z-sf*mv; if(clear(nx,nz,.2)){ p.x=nx; p.z=nz; p.sp=Math.max(p.sp,2); } } }
  p.ph+=p.sp*dt*3.6; var sw=Math.sin(p.ph)*Math.min(.62,p.sp*.3); p.l[0].rotation.x=sw; p.l[1].rotation.x=-sw; p.l[2].rotation.x=-sw*.8; p.l[3].rotation.x=sw*.8; p.g.position.set(p.x,gh(p.x,p.z)+Math.abs(Math.cos(p.ph))*Math.min(.03,p.sp*.02),p.z); p.g.rotation.y=p.h; p.g.visible=true; }
SG.ped=function(x,z,h,len){ if(!cur) return Infinity; var s=Math.sin(h), c=Math.cos(h), b=Infinity; for(var i=0;i<CW.peds.length;i++){ var p=CW.peds[i]; if(!p.on||p.st!=='go') continue; var dx=p.x-x, dz=p.z-z; if(dx>11||dx<-11||dz>11||dz<-11) continue; var f=dx*s+dz*c-len; if(f<-.2||f>8) continue; var q=p.s.arms[p.k].cw[1-p.sd], ex=q[0]-p.x, ez=q[1]-p.z, el=Math.hypot(ex,ez)||1, l=dx*c-dz*s, lv=(ex*c-ez*s)/el*p.sp; if(Math.min(Math.abs(l),Math.abs(l+lv*.8))>1.25&&l*(l+lv*.8)>0) continue; var gap=f-.7; b=Math.min(b,gap<.2?0:Math.sqrt(2*2.6*gap)*.8); } return b; };
function digits(o,n){ var x=o.cv.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,48,64); if(n>0){ x.fillStyle='#2bff9a'; x.font='bold 50px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(n,24,35); } o.tx.needsUpdate=true; }
G3.register('crosswalk',{build:function(){},update:function(dt,G){ G=G&&G.scene?G:window.G3; if(bad||!SG.ready||!SG.grp) return; if(!ready){ try{ build(G); }catch(e){ bad=true; SG.ped=null; console.warn('[crosswalk]',e); } return; } if(!SG.grp.visible) return; dt=Math.min(dt||.016,.1); tm+=dt;
  LP.forEach(function(o){ var w=SG.walk(o.off,o.g), v; if(o.c==='c'){ v=w[0]==='r'?0:Math.ceil(w[1]); if(v!==o.v){ o.v=v; digits(o,v); } return; } v=o.c==='r'?w[0]==='r':w[0]==='g'||(w[0]==='f'&&(tm*2.4%1)<.55); if(v!==o.v){ o.v=v; o.m.color.setHex(o.c==='r'?(v?0xff3524:0x2a0a08):(v?0x22f08a:0x07261a)); } });
  if((scan-=dt)<0){ scan=.7; var S=G.state(), P=window.CAR&&CAR.driving?[CAR.x,CAR.z]:[S.P.px,S.P.pz]; choose(P); } if(cur) CW.peds.forEach(function(p){ if(p.on) step(p,dt); }); }});
})();
