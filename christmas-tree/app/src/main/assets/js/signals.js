/* signals.js — 🚦 큰길끼리 만나는 교차로의 신호등(가로형)·정지선·횡단보도, 그리고 신호와 앞차 간격을 지키는 다른 차들.
 *  도로망이 확정(ROADSMOOTH.done)된 뒤 한 번 만든다. 불빛은 재질 12개(그룹 2 × 시차 2 × 색 3)만 바꿔 켜므로 가볍다.
 *  window.SIGNALS: list, limit(x,z,h) → 정지선까지 지켜야 할 최고 속도(없으면 Infinity), state(sig,x,z,h) → 'g'|'y'|'r'
 */
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3) return; var PI=Math.PI, SG=window.SIGNALS={list:[],ready:false}, H={}, HC=48, clock=0, grp=null, LM=[];
var CY=[[10,1.8,.9],[8,1.8,.9]], TOT=23.4;   // [초록,노랑,모두 빨강] × 두 방향
function phase(off,g){ var t=(clock+off*TOT/2)%TOT, a=CY[0], s=a[0]+a[1]+a[2]; if(g===1){ t-=s; if(t<0) return 'r'; a=CY[1]; } return t<a[0]?'g':t<a[0]+a[1]?'y':'r'; }
/* 보행 신호: 팔 g 를 가로지르는 횡단보도 → [상태 'r'|'g'|'f'(깜박임), 남은 초] — 다른 방향 차들이 초록인 동안 건넌다 */
SG.walk=function(off,g){ var t=(clock+off*TOT/2)%TOT, s0=CY[0][0]+CY[0][1]+CY[0][2], o=1-g, u=o?t-s0:t, len=CY[o][0]+1; if(u<.6||u>=len) return ['r',0]; return [u<3.6?'g':'f',len-u]; };
function angd(a,b){ return Math.atan2(Math.sin(a-b),Math.cos(a-b)); }
function near(x,z){ return H[Math.floor(x/HC)+','+Math.floor(z/HC)]; }
/* 그 자리에서 방향 h 로 다가가는 교차로와 진입로 → [신호, 팔, 정지선까지 거리] */
function facing(x,z,h){ var l=near(x,z); if(!l) return null; for(var i=0;i<l.length;i++){ var s=l[i], dx=s.x-x, dz=s.z-z, d=Math.hypot(dx,dz); if(d>s.R+26||d<s.R*.45) continue; var fw=(dx*Math.sin(h)+dz*Math.cos(h))/d; if(fw<.55) continue; for(var k=0;k<s.arms.length;k++){ var a=s.arms[k]; if(Math.abs(angd(a.h,h))>.75) continue; var lx=a.sx-x, lz=a.sz-z, gap=lx*Math.sin(a.h)+lz*Math.cos(a.h), sd=Math.abs(lx*Math.cos(a.h)-lz*Math.sin(a.h)); if(sd<a.w/2+1.5&&gap>-1.2) return [s,a,gap]; } } return null; }
SG.limit=function(x,z,h,len){ var pl=SG.ped?SG.ped(x,z,h,len||1.35):Infinity, f=facing(x,z,h); if(!f) return pl; return Math.min(pl,lim(f,len)); };
function lim(f,len){ var p=phase(f[0].off,f[1].g), gap=f[2]-(len||1.35); if(p==='g'||(p==='y'&&gap<4)||gap<-1) return Infinity; return Math.max(0,gap<.5?0:Math.sqrt(2*2.6*gap)*.85); }
SG.state=function(x,z,h){ var f=facing(x,z,h); return f?[phase(f[0].off,f[1].g),f[2]]:null; };

function find(){ var R=(window.ROADS2||[]).concat(window.ROADS||[]).filter(function(r){ return r.w>=11&&r.pts&&r.pts.length>5; }), C=[], i, j, a, b;
  function dense(r){ var o=[]; r.pts.forEach(function(p,k){ if(k){ var q=r.pts[k-1], L=Math.hypot(p[0]-q[0],p[1]-q[1]), m=Math.max(1,Math.ceil(L/1.5)); for(var u=1;u<=m;u++) o.push([q[0]+(p[0]-q[0])*u/m,q[1]+(p[1]-q[1])*u/m]); } else o.push([p[0],p[1]]); }); return {P:o,w:r.w}; }
  var D=R.map(dense), G={}; D.forEach(function(r,ri){ r.P.forEach(function(p){ var K=Math.floor(p[0]/6)+','+Math.floor(p[1]/6); (G[K]||(G[K]=[])).push(p[0],p[1],ri); }); });
  D.forEach(function(r,ri){ var last=-99; r.P.forEach(function(p,k){ if(k-last<14) return; var cx=Math.floor(p[0]/6), cz=Math.floor(p[1]/6); for(a=-1;a<=1;a++) for(b=-1;b<=1;b++){ var l=G[(cx+a)+','+(cz+b)]; if(l) for(j=0;j<l.length;j+=3) if(l[j+2]>ri&&Math.hypot(l[j]-p[0],l[j+1]-p[1])<2.2){ C.push([(l[j]+p[0])/2,(l[j+1]+p[1])/2]); last=k; return; } } }); });
  /* 끝점이 다른 큰길 옆구리에 닿는 T자 */
  D.forEach(function(r,ri){ [r.P[0],r.P[r.P.length-1]].forEach(function(p){ var cx=Math.floor(p[0]/6), cz=Math.floor(p[1]/6), bd=99, bq=null; for(a=-2;a<=2;a++) for(b=-2;b<=2;b++){ var l=G[(cx+a)+','+(cz+b)]; if(l) for(j=0;j<l.length;j+=3) if(l[j+2]!==ri){ var d=Math.hypot(l[j]-p[0],l[j+1]-p[1])-D[l[j+2]].w/2; if(d<bd){ bd=d; bq=[l[j],l[j+1]]; } } } if(bq&&bd<2) C.push(bq); }); });
  var out=[]; C.forEach(function(c){ if(out.some(function(o){ return Math.hypot(o.x-c[0],o.z-c[1])<34; })) return; out.push({x:c[0],z:c[1]}); });
  /* 팔 찾기: 중심에서 반지름 R 원을 지나는 큰길 */
  return out.filter(function(s){ var R0=0; D.forEach(function(r){ if(r.P.some(function(p){ return Math.hypot(p[0]-s.x,p[1]-s.z)<6; })) R0=Math.max(R0,r.w/2); }); if(!R0) return false; s.R=R0+4.6; s.arms=[]; var RR=s.R+5;
    D.forEach(function(r){ for(var k=0;k+1<r.P.length;k++){ var p=r.P[k], q=r.P[k+1], d0=Math.hypot(p[0]-s.x,p[1]-s.z), d1=Math.hypot(q[0]-s.x,q[1]-s.z); if((d0-RR)*(d1-RR)>0||d0===d1) continue; var a=Math.atan2(p[0]-s.x,p[1]-s.z), tx=q[0]-p[0], tz=q[1]-p[1]; if(d1>d0){ tx=-tx; tz=-tz; } var h=Math.atan2(tx,tz); if(Math.cos(angd(h,a+PI))<.72) continue; var dup=s.arms.filter(function(m){ return Math.abs(angd(m.a,a))<.7; })[0]; if(dup){ if(r.w>dup.w){ dup.w=r.w; dup.a=a; dup.h=h; dup.px=p[0]; dup.pz=p[1]; } continue; } s.arms.push({a:a,h:h,w:r.w,px:p[0],pz:p[1]}); } });
    if(s.arms.length<3||s.arms.length>4) return false; var A=s.arms, best=null, bv=9; for(i=0;i<A.length;i++) for(j=i+1;j<A.length;j++){ var e=PI-Math.abs(angd(A[i].a,A[j].a)); if(e<bv){ bv=e; best=[i,j]; } } if(bv>.7) return false; A.forEach(function(m,k){ m.g=best.indexOf(k)>=0?0:1; m.sx=m.px+Math.sin(m.h)*4.4; m.sz=m.pz+Math.cos(m.h)*4.4; }); return true; }); }

function build(G){ var gy=window.GH||function(){ return 0; }, st=[], P=[], N=[], C=[], L={}, LN={}, roads=[]; SG.list=find(); (window.ROADS2||[]).concat(window.ROADS||[]).forEach(function(r){ for(var i=0;i+1<r.pts.length;i++){ var a=r.pts[i], b=r.pts[i+1], m=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.5)||1; for(var k=0;k<m;k++) roads.push([a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m,r.w/2]); } });
  var RH={}; roads.forEach(function(q){ var K=Math.floor(q[0]/11)+','+Math.floor(q[1]/11); (RH[K]||(RH[K]=[])).push(q); }); function off(x,z){ var m=99, a=Math.floor(x/11), b=Math.floor(z/11); for(var i=-1;i<2;i++) for(var j=-1;j<2;j++) (RH[(a+i)+','+(b+j)]||[]).forEach(function(q){ m=Math.min(m,Math.hypot(q[0]-x,q[1]-z)-q[2]); }); return m; }
  function geo(g,M,c,dst){ g=g.index?g.toNonIndexed():g; g.applyMatrix4(M); var p=g.attributes.position.array, n=g.attributes.normal.array; for(var i=0;i<p.length;i++){ dst.p.push(p[i]); dst.n.push(n[i]); } if(c) for(i=0;i<p.length/3;i++) dst.c.push(c[0],c[1],c[2]); }
  var S={p:P,n:N,c:C}, W={p:[],n:[],c:[]}, GR=[.24,.26,.28], BK=[.02,.022,.024];
  SG.list=SG.list.filter(function(s,si){ s.off=si%2; s.poles=0; s.arms.forEach(function(a){ var fx=Math.sin(a.h), fz=Math.cos(a.h), rx=-fz, rz=fx;   /* r = 달리는 쪽(차로 쪽) */
      /* 건너편 길가에서 자리 찾기 */ var ok=null, base=s.R*2-1.2+4.4; for(var e=0;e<8&&!ok;e++) for(var f=0;f<4&&!ok;f++){ var la=a.w/2+.9+e*.8, fo=base-f*2.2, x=a.sx+fx*fo+rx*la, z=a.sz+fz*fo+rz*la; if(off(x,z)<.35||COL.inWater(x,z)||(window.WATERMASK&&WATERMASK(x,z))) continue; var q=COL.resolve(x,z,.3); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>.05) continue; ok=[x,z,la]; }
      if(!ok) return; s.poles++; var g=gy(ok[0],ok[1]), M=new T.Matrix4(), base4=new T.Matrix4().makeRotationY(a.h+PI); base4.setPosition(ok[0],g,ok[1]);   /* 지역 좌표: +z = 운전자 쪽, +x = 도로 안쪽(운전자 기준 차로 쪽 → 중앙) */
      function put(gm,x,y,z,c,dst,rz2){ M.makeRotationZ(rz2||0); M.setPosition(x,y,z); M.premultiply(base4); geo(gm,M,c,dst||S); }
      var dir=(Math.cos(a.h+PI)*(-rx)+ -Math.sin(a.h+PI)*(-rz))>0?1:-1, reach=Math.min(6.5,ok[2]-a.w*.20), hy=3.55; put(new T.CylinderGeometry(.075,.11,hy+.35,10),0,(hy+.35)/2,0,GR); put(new T.CylinderGeometry(.16,.18,.22,10),0,.11,0,GR); put(new T.CylinderGeometry(.045,.06,reach,8),dir*reach/2,hy,0,GR,S,PI/2);
      [reach-.55,Math.max(.9,reach-3.4)].forEach(function(hx,hi){ if(hi&&reach<4.2) return; put(new T.BoxGeometry(1.16,.42,.16),dir*hx,hy,.12,BK); put(new T.BoxGeometry(1.24,.03,.30),dir*hx,hy+.22,.22,BK); ['r','y','g'].forEach(function(c,ci){ var lx=dir*hx+(-1+ci)*.36*1, k=s.off+'_'+a.g+'_'+c; var D=L[k]||(L[k]={p:[],n:[],c:[]}); put(new T.CylinderGeometry(.145,.145,.02,16).rotateX(PI/2),lx,hy,.215,null,D); }); });
      s.arms._=1; });
    if(!s.poles) return false; s.arms.forEach(function(a){ /* 정지선 + 횡단보도 */ var fx=Math.sin(a.h), fz=Math.cos(a.h), rx=-fz, rz=fx; function quad(x0,x1,z0,z1){ var o=[[x0,z0],[x1,z0],[x1,z1],[x0,z0],[x1,z1],[x0,z1]].map(function(q){ var x=a.sx+rx*q[0]+fx*q[1], z=a.sz+rz*q[0]+fz*q[1]; return [x,(window.GH_NOLIFT||gy)(x,z)+.172,z]; }); o.forEach(function(v){ W.p.push(v[0],v[1],v[2]); W.n.push(0,1,0); }); } quad(.35,a.w/2-.35,-.22,.12); for(var u=-a.w/2+.7;u<a.w/2-.6;u+=.95) quad(u,u+.5,1.0,2.9); });
    for(var i=-1;i<2;i++) for(var j=-1;j<2;j++){ var K=(Math.floor(s.x/HC)+i)+','+(Math.floor(s.z/HC)+j); (H[K]||(H[K]=[])).push(s); } return true; });
  SG.off=off; grp=new T.Group(); grp.name='signals'; SG.grp=grp; function bg(d){ var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(d.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(d.n,3)); if(d.c.length) g.setAttribute('color',new T.Float32BufferAttribute(d.c,3)); return g; }
  if(P.length){ var m=G.curveMat(new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.3})); var me=new T.Mesh(bg(S),m); me.castShadow=true; grp.add(me); }
  if(W.p.length){ var wm=G.curveMat(new T.MeshStandardMaterial({color:0xeeeeee,roughness:.8})); wm._fw=1; wm.polygonOffset=true; wm.polygonOffsetFactor=wm.polygonOffsetUnits=-19; wm.side=T.DoubleSide; var wh=new T.Mesh(bg(W),wm); wh.name='sig_wht'; grp.add(wh); }
  var ON={r:0xff2a1e,y:0xffb81c,g:0x19e07a}, OF={r:0x3a0c0a,y:0x3a2a08,g:0x08301c}; Object.keys(L).forEach(function(k){ var q=k.split('_'), mm=G.curveMat(new T.MeshBasicMaterial({color:OF[q[2]]})); LM.push({m:mm,off:+q[0],g:+q[1],c:q[2],on:new T.Color(ON[q[2]]),of:new T.Color(OF[q[2]]),v:null}); grp.add(new T.Mesh(bg(L[k]),mm)); });
  G.scene.add(grp); SG.n=SG.list.length; SG.ready=true; }
/* 앞차 간격: 같은 방향으로 앞에 있는 탈것·내 차까지의 거리로 최고 속도를 정한다 */
SG.follow=function(v,V){ return Math.min(fol(v,V),SG.ped?SG.ped(v.x,v.z,v.h,v.type==='car'?1.35:.8):Infinity); };
function fol(v,V){ var sx=Math.sin(v.h), cz=Math.cos(v.h), best=99, bs=0, i; function see(x,z,h,sp){ var dx=x-v.x, dz=z-v.z; if(dx>9||dx<-9||dz>9||dz<-9) return; var f=dx*sx+dz*cz; if(f<.6||f>9) return; if(Math.abs(dx*cz-dz*sx)>.85) return; if(Math.cos(h-v.h)<.5) return; if(f<best){ best=f; bs=sp; } } for(i=0;i<V.length;i++){ var o=V[i]; if(o!==v&&!o.taken&&!o.parked&&o.mesh.g.visible) see(o.x,o.z,o.h,o.speed); } if(window.CAR&&CAR.driving) see(CAR.x,CAR.z,CAR.h,CAR.speed||0); if(best>9) return Infinity; var gap=best-(v.type==='car'?3.1:1.9); return Math.max(0,gap<.15?Math.min(bs*.8,.0):bs*.9+gap*1.1); }
window.G3.register('signals',{build:function(){},update:function(dt,G){ G=G&&G.scene?G:window.G3; clock+=Math.min(dt||.016,.1); if(!SG.ready){ if(!window.ROADSMOOTH||!ROADSMOOTH.done||SG.bad) return; try{ build(G); }catch(e){ SG.bad=true; SG.limit=function(){ return Infinity; }; console.warn('[signals]',e); } return; } grp.visible=!G.state||G.state().MODE==='hub'; LM.forEach(function(l){ var p=phase(l.off,l.g)===l.c; if(p!==l.v){ l.v=p; l.m.color.copy(p?l.on:l.of); } }); }});
})();
