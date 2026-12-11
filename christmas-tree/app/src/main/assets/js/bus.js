/* bus.js — 🚌 마을버스: 도로 곳곳에 정류장이 있고, 정류장에 서 있는 마을버스를 타면 정해진 순환 코스를 돈다.
 *   · 노선(6개)은 도로망(TRAFFIC.roadPath) 위의 순환 경로로 만든다 — 정류장은 도로 우측 연석 쪽에 세움.
 *   · 버스는 정류장마다 정차(6초) 후 출발. 타고 있으면 "내리기"를 눌러 다음 정류장에서 내릴 수 있다(정차 중이면 바로).
 * 전역 BUS: {riding, board(bus,P,M3,D3), drive(dt,P,M3,D3), off(P,M3,D3), nearStop(x,z), stops, lines, buses} */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL) return;
var COL=window.COL, BUS=window.BUS={riding:false,stops:[],lines:[],buses:[],ready:false}, TR=null;
var WALK_REF=1.87;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function wrap(a){ while(a>PI)a-=PI*2; while(a<-PI)a+=PI*2; return a; }
function gy(x,z){ return window.GH?window.GH(x,z):0; }
function toast(t){ try{ showToast(t); }catch(e){} }
function chaikin(P,n){ for(var k=0;k<n;k++){ var Q=[P[0]]; for(var i=0;i<P.length-1;i++){ var a=P[i], b=P[i+1]; Q.push([a[0]*0.75+b[0]*0.25,a[1]*0.75+b[1]*0.25],[a[0]*0.25+b[0]*0.75,a[1]*0.25+b[1]*0.75]); } Q.push(P[P.length-1]); P=Q; } return P; }

/* ───────── 노선 정의: 구역별 순환(타원 위 앵커 → 가장 가까운 도로 지점) ───────── */
var DEFS=[
 {name:'마을 1번',col:0x2e9e5b,cx:0,cz:78,a:190,b:55},
 {name:'마을 2번',col:0x2f7fd0,cx:0,cz:220,a:200,b:62},
 {name:'마을 3번',col:0xe5683a,cx:0,cz:372,a:200,b:62},
 {name:'마을 4번',col:0x8a5ad0,cx:0,cz:538,a:190,b:48},
 {name:'마을 5번',col:0xd8a21c,cx:0,cz:680,a:170,b:36},
 {name:'마을 6번(남북)',col:0xd0407a,cx:0,cz:230,a:150,b:215}
];
function legOK(rp){ return rp&&rp.length>1; }
function buildLine(def,idx){
  var cands=[], n=10, i, A;
  for(i=0;i<n;i++){ var an=i/n*PI*2+idx*0.3, x=def.cx+Math.cos(an)*def.a, z=def.cz+Math.sin(an)*def.b;
    A=TR.nearestRoad(x,z,null,42); if(!A) continue; var ok=true; for(var k=0;k<cands.length;k++){ if(Math.hypot(cands[k].x-A.x,cands[k].z-A.z)<45){ ok=false; break; } } if(ok) cands.push(A); }
  if(cands.length<3) return null;
  function flip(A){ var B={}; for(var k in A) B[k]=A[k]; B.dir=-A.dir; return B; }
  var seq=null, legs=null, back=null;
  for(var rot=0;rot<cands.length&&!back;rot++){
    var cs=cands.slice(rot).concat(cands.slice(0,rot)); seq=[cs[0]]; legs=[];
    for(i=1;i<cs.length;i++){ var prev=seq[seq.length-1], rp=TR.roadPath(prev,cs[i]), c2=cs[i];
      if(!legOK(rp)){ c2=flip(cs[i]); rp=TR.roadPath(prev,c2); }
      if(!legOK(rp)) continue; legs.push(rp); seq.push(c2); }
    back=null; while(seq.length>=3){ back=TR.roadPath(seq[seq.length-1],seq[0]); if(legOK(back)) break; back=null; seq.pop(); legs.pop(); }
  }
  if(!back) return null; legs.push(back);
  // 레그별로 부드럽게 다듬고 이어 붙임. 정류장 위치 s = 레그 끝까지의 누적 길이
  var pts=[], stopS=[0], cum=[0], L=0;
  legs.forEach(function(lg,li){ var P=chaikin(lg,2); if(li===0) pts.push([P[0][0],P[0][1]]); for(var q=1;q<P.length;q++){ var l=pts[pts.length-1]; var d=Math.hypot(P[q][0]-l[0],P[q][1]-l[1]); if(d<0.05) continue; pts.push([P[q][0],P[q][1]]); L+=d; cum.push(L); } stopS.push(L); });
  stopS.pop();   // 마지막(=처음 정류장) 제거
  var line={def:def,name:def.name,col:def.col,pts:pts,cum:cum,L:L,stopS:stopS,seq:seq,stops:[],buses:[]};
  return line;
}
function atLine(ln,s,o){ var L=ln.L; s=((s%L)+L)%L; var lo=0, hi=ln.cum.length-1; while(hi-lo>1){ var m=(lo+hi)>>1; if(ln.cum[m]<=s) lo=m; else hi=m; } var a=ln.pts[lo], b=ln.pts[hi], d=(ln.cum[hi]-ln.cum[lo])||1, f=(s-ln.cum[lo])/d; o.x=a[0]+(b[0]-a[0])*f; o.z=a[1]+(b[1]-a[1])*f; o.h=Math.atan2(b[0]-a[0],b[1]-a[1]); return o; }

/* ───────── 모델 ───────── */
var texCache={};
function labelTex(txt,bg,fg,w,h,font){ var key=txt+bg+w+h; if(texCache[key]) return texCache[key]; var c=document.createElement('canvas'); c.width=w; c.height=h; var g=c.getContext('2d'); g.fillStyle=bg; g.fillRect(0,0,w,h); g.fillStyle=fg; g.font=font||('700 '+Math.floor(h*0.55)+'px "Noto Sans KR",system-ui'); g.textAlign='center'; g.textBaseline='middle'; g.fillText(txt,w/2,h/2+2); var t=new T.CanvasTexture(c); texCache[key]=t; return t; }
function planeMat(tex){ return G3.curveMat(new T.MeshBasicMaterial({map:tex,side:T.DoubleSide})); }
function mkBus(line){
  var G=G3, M=function(c,o){ return G.mat(c,o); }, root=new T.Group(), body=new T.Group(); root.add(body);
  function box(w,h,d,c,x,y,z,o){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),M(c,o)); m.position.set(x,y,z); body.add(m); return m; }
  var C=line.col, K=0x2a2a2e;
  box(1.9,0.85,5.2,C,0,0.78,0); box(1.92,0.12,5.22,0xf4f4f0,0,0.45,0);                    // 하부 + 흰 띠
  box(1.84,0.78,5.0,0xb9dcec,0,1.58,-0.05,{transparent:true,opacity:0.5});                 // 창 층
  for(var i=-2;i<=2;i++) box(1.88,0.78,0.07,C,0,1.58,i*0.95-0.05);                          // 기둥
  box(1.96,0.14,5.3,0xf4f4f0,0,2.04,0,{transparent:true,opacity:0.55});                    // 지붕(위가 비치게)
  box(1.5,0.05,0.5,C,0,2.14,1.9);
  box(1.7,0.3,0.08,0x2a2a2e,0,1.1,2.62);                                                   // 앞 범퍼 띠
  [-0.65,0.65].forEach(function(x){ var h=box(0.3,0.16,0.06,0xfff0b0,x,0.62,2.62); h.material=G.mat(0xfff0b0,{}); });
  [-0.65,0.65].forEach(function(x){ box(0.3,0.14,0.06,0xd8453a,x,0.62,-2.62); });
  var wheels=[]; [[-0.98,1.6],[0.98,1.6],[-0.98,-1.5],[0.98,-1.5]].forEach(function(p){ var w=new T.Mesh(new T.CylinderGeometry(0.4,0.4,0.28,14),M(K)); w.rotation.z=PI/2; var pv=new T.Group(); pv.position.set(p[0],0.4,p[1]); pv.add(w); root.add(pv); wheels.push(pv); });
  // 행선지 표지(앞·옆)
  var tex=labelTex(line.name,'#'+('000000'+C.toString(16)).slice(-6),'#ffffff',256,64);
  var fs=new T.Mesh(new T.PlaneGeometry(1.5,0.36),planeMat(tex)); fs.position.set(0,1.98,2.64); body.add(fs);
  [-1,1].forEach(function(s){ var sp=new T.Mesh(new T.PlaneGeometry(2.2,0.5),planeMat(tex)); sp.position.set(s*0.96,0.8,0); sp.rotation.y=s*PI/2; body.add(sp); });
  // 좌석 느낌(안쪽 벤치)
  box(0.34,0.3,3.6,0x4a4a56,-0.62,0.72,-0.2); box(0.34,0.3,3.6,0x4a4a56,0.62,0.72,-0.2);
  var sh=new T.Mesh(new T.CircleGeometry(2.4,16),new T.MeshBasicMaterial({color:0,transparent:true,opacity:0.22,depthWrite:false})); sh.rotation.x=-PI/2; sh.position.y=0.03; sh.scale.set(0.55,1,1); root.add(sh);
  return {root:root,body:body,wheels:wheels};
}
function mkStopMesh(st,name,line){
  var g=new T.Group(), G=G3, M=function(c,o){ return G.mat(c,o); };
  function box(w,h,d,c,x,y,z,o){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),M(c,o)); m.position.set(x,y,z); g.add(m); return m; }
  box(0.08,2.6,0.08,0x55585e,0,1.3,0);
  var tex=labelTex('🚌 '+name,'#1d3b66','#ffffff',384,96,'700 30px "Noto Sans KR","Noto Color Emoji",system-ui'); var pl=new T.Mesh(new T.PlaneGeometry(1.5,0.38),planeMat(tex)); pl.position.set(0,2.35,0.06); g.add(pl); var pl2=pl.clone(); pl2.position.z=-0.06; pl2.rotation.y=PI; g.add(pl2);
  var cols=st.lines.map(function(l){ return l.col; }); cols.forEach(function(c,i){ box(0.3,0.16,0.04,c,-0.55+i*0.35,2.0,0.05); });
  // 작은 대기 지붕
  box(1.5,0.08,0.7,0x4a6a8a,0,2.45,0.05,{transparent:true,opacity:0.0}).visible=false;
  box(1.1,0.06,0.5,0xcfe0ee,0,0.5,-0.25).visible=false;
  return g;
}

/* ───────── 초기화(노선을 프레임마다 하나씩) ───────── */
var queue=[], root=null, stopHash={};
function nearestBldName(x,z){ var L=window.BLD_REG||[], best=null, bd=1e9; for(var i=0;i<L.length;i++){ var b=L[i]; if(!b.name||b.x==null) continue; var d=Math.hypot(b.x-x,b.z-z); if(d<bd){ bd=d; best=b; } } return best?best.name:'정류장'; }
function makeLine(def,idx){ var ln=buildLine(def,idx); if(!ln) return; BUS.lines.push(ln);
  var o={x:0,z:0,h:0}, used={};
  ln.stopS.forEach(function(s,k){ var A=ln.seq[k], rt=A.rt, lane=rt.nl?rt.med+1.45:1.0, curb=rt.nl?(rt.med+rt.nl*2.9+1.1):(rt.w/2+0.9), off=curb-lane, sx=0, sz=0, okp=false, ds, DSL=[-1.5,-3.5,-6,2.5,-9];
    for(var di=0;di<DSL.length*3&&!okp;di++){ ds=DSL[di%DSL.length]; var of2=off+Math.floor(di/DSL.length)*1.6; atLine(ln,s+ds,o); var rx=-Math.cos(o.h), rz=Math.sin(o.h); sx=o.x+rx*of2; sz=o.z+rz*of2;
      var R=TR.nearestRoad(sx,sz,null,12); var q=COL.resolve(sx,sz,0.3); if(R&&R.d>=curb-1.2&&!COL.inWater(sx,sz)&&Math.abs(q[0]-sx)+Math.abs(q[1]-sz)<0.05) okp=true; }
    if(!okp){ atLine(ln,s-1.5,o); sx=o.x+(-Math.cos(o.h))*off; sz=o.z+Math.sin(o.h)*off; }
    var key=Math.round(sx/6)+','+Math.round(sz/6);
    var nm=nearestBldName(sx,sz), st={line:ln,idx:k,s:s+(ds||0),x:sx,z:sz,bx:o.x,bz:o.z,h:o.h,name:nm,lines:[ln]};
    // 근처에 다른 노선 정류장이 이미 있으면 표지판 공유(번호 칩 추가)
    var shared=null; BUS.stops.forEach(function(q){ if(!shared&&Math.hypot(q.x-sx,q.z-sz)<14) shared=q; });
    if(shared){ shared.lines.push(ln); st.shared=shared; } else { st.mesh=null; }
    var p0=atLine(ln,s,{x:0,z:0,h:0}); st.bx=p0.x; st.bz=p0.z; ln.stops.push(st); BUS.stops.push(st); });
  // 표지판 메시(공유 안 한 정류장만; 번호 칩은 나중에 모인 노선까지 반영)
  ln.stops.forEach(function(st){ if(st.shared||st.mesh) return; });
  // 버스 2대: 서로 반대편 정류장에서 정차 중으로 시작
  var n=ln.stops.length, starts=[0,Math.floor(n/2)];
  starts.forEach(function(k,bi){ var m=mkBus(ln); root.add(m.root); var b={line:ln,m:m,state:'dwell',k:k,next:(k+1)%n,s:ln.stopS[k],v:0,t:Math.random()*4,dwell:6,h:0,x:0,z:0,rider:false,wantOff:false,spin:0};
    var p=atLine(ln,b.s,{x:0,z:0,h:0}); b.x=p.x; b.z=p.z; b.h=p.h; ln.buses.push(b); BUS.buses.push(b); }); }
function finishStops(){ // 정류장 표지판 메시 생성(공유 반영)
  BUS.stops.forEach(function(st){ if(st.shared) return; st.mesh=mkStopMesh(st,st.name,st.line); st.mesh.position.set(st.x,gy(st.x,st.z),st.z); st.mesh.rotation.y=st.h; root.add(st.mesh); var RR=TR.nearestRoad(st.x,st.z,null,12); if(!RR||RR.d>=2.5) COL.circle(st.x,st.z,0.18); });
  BUS.stops.forEach(function(st){ if(st.shared) st.mesh=st.shared.mesh; }); }

/* ───────── 버스 운행 ───────── */
function stepBus(b,dt){ var ln=b.line, L=ln.L, o={x:0,z:0,h:0}, n=ln.stops.length;
  if(b.state==='dwell'){ b.t+=dt; b.v=0; var st=ln.stops[b.k];
    if(b.rider&&b.wantOff&&b.t>1.0){ BUS.disembark(); }
    if(b.t>=b.dwell&&!(b.rider&&b.wantOff)){ b.state='run'; b.t=0; }
    wheelSpin(b,0); return; }
  // 달리는 중: 다음 정류장까지 남은 거리로 감속
  var tgt=ln.stopS[b.next], d=((tgt-b.s)%L+L)%L; if(d>L-0.4) d=0;
  var p1=atLine(ln,b.s,o), h1=p1.h, p2=atLine(ln,b.s+7,{x:0,z:0,h:0}), turn=Math.abs(wrap(p2.h-h1));
  var vmax=7.0*(1-0.55*Math.min(1,turn/1.0)), brake=Math.sqrt(2*2.4*d)+0.7, target=Math.min(vmax,brake);
  b.v+=clamp(target-b.v,-6*dt,2.0*dt); if(b.v<0.5&&d>0.8) b.v=0.5;
  b.s=(b.s+b.v*dt)%L;
  if(d<0.4||(((tgt-b.s)%L+L)%L>L-1.0&&b.v<1.5)){ b.s=tgt; b.v=0; b.state='dwell'; b.t=0; b.k=b.next; b.next=(b.next+1)%n; b.dwell=6; if(b.rider){ toast('🚌 '+ln.stops[b.k].name+' 정류장 도착'+(b.wantOff?'':' · 내리려면 [내리기]')); } }
  wheelSpin(b,dt); }
function wheelSpin(b,dt){ b.spin+=b.v*dt/0.4; for(var i=0;i<b.m.wheels.length;i++) b.m.wheels[i].rotation.x=b.spin; }
function place(b,dt,P){ var o={x:0,z:0,h:0}; atLine(b.line,b.s,o); b.x=o.x; b.z=o.z; b.h+=wrap(o.h-b.h)*Math.min(1,dt*7); b.m.root.position.set(b.x,gy(b.x,b.z),b.z); b.m.root.rotation.y=b.h;
  var near=Math.abs(b.x-P.px)<150&&Math.abs(b.z-P.pz)<150; b.m.root.visible=near||b.rider; }

/* ───────── 탑승/하차 ───────── */
var CUR=null;
function seats(b,P,M3,D3){ var s=Math.sin(b.h), c=Math.cos(b.h), by=gy(b.x,b.z);
  function w(lx,lz){ return [b.x+lx*c+lz*s, b.z-lx*s+lz*c]; }
  var a=w(0.62,-0.4); P.seat={x:a[0],y:by+0.62,z:a[1]}; P.px=a[0]; P.pz=a[1];
  a=w(-0.62,-0.4); M3.seat={x:a[0],y:by+0.62,z:a[1]}; M3.px=a[0]; M3.pz=a[1];
  a=w(0.62,-1.3); D3.seat={x:a[0],y:by+0.5,z:a[1]}; D3.px=a[0]; D3.pz=a[1]; }
BUS.nearStop=function(x,z){ for(var i=0;i<BUS.stops.length;i++){ var st=BUS.stops[i]; if(Math.hypot(x-st.x,z-st.z)>3.2) continue;
    // 이 정류장에 정차 중인 버스(노선 무관)
    for(var j=0;j<BUS.buses.length;j++){ var b=BUS.buses[j]; if(b.state==='dwell'&&!b.rider&&Math.hypot(b.x-st.bx,b.z-st.bz)<2.5&&Math.hypot(b.x-x,b.z-z)<14) return {x:st.x,z:st.z,label:'🚌 '+b.line.name+' 타기 · '+st.name,bus:b}; } }
  return null; };
BUS.board=function(b,P,M3,D3){ if(BUS.riding||!b) return; CUR=b; b.rider=true; b.wantOff=false; BUS.riding=true; if(b.state==='dwell'&&b.dwell-b.t<2.2) b.t=b.dwell-2.2;
  seats(b,P,M3,D3); P.vx=P.vz=0; P.moving=false; M3.moving=D3.moving=false; toast('🚌 '+b.line.name+' 탑승! 다음 정류장: '+b.line.stops[b.next].name+' · 내리려면 [내리기]'); };
BUS.drive=function(dt,P,M3,D3){ var b=CUR; if(!b){ BUS.riding=false; return; } seats(b,P,M3,D3); P.moving=false; window.CAM_MOVE={vx:Math.sin(b.h)*b.v,vz:Math.cos(b.h)*b.v,ref:WALK_REF,extra:1}; P.dir=Math.sin(b.h)*b.v>0.3?-1:(Math.sin(b.h)*b.v<-0.3?1:P.dir); };
BUS.off=function(P,M3,D3){ var b=CUR; if(!b) return; if(b.state==='dwell'){ BUS.disembark(P,M3,D3); return; } b.wantOff=true; toast('🚌 다음 정류장 '+b.line.stops[b.next].name+' 에서 내려요'); };
BUS.disembark=function(P,M3,D3){ var b=CUR; if(!b) return; var st=window.G3.state(); P=P||st.P; M3=M3||st.M3; D3=D3||st.D3;
  var stp=b.line.stops[b.k], s=Math.sin(b.h), c=Math.cos(b.h), cand=[[stp.x,stp.z],[b.x-c*2.4,b.z+s*2.4],[b.x+c*2.4,b.z-s*2.4]], pt=null;
  for(var i=0;i<cand.length&&!pt;i++){ var q=COL.resolve(cand[i][0],cand[i][1],0.3); if(!COL.inWater(q[0],q[1])&&Math.hypot(q[0]-cand[i][0],q[1]-cand[i][1])<0.8) pt=q; }
  if(!pt) pt=COL.resolve(b.x-c*2.4,b.z+s*2.4,0.3);
  P.seat=M3.seat=D3.seat=null; P.px=pt[0]; P.pz=pt[1]; P.vx=P.vz=0; P.moving=false; M3.px=pt[0]-0.5; M3.pz=pt[1]-0.15; D3.px=pt[0]+0.4; D3.pz=pt[1]-0.5; M3.moving=D3.moving=false; P.yoff=0;
  b.rider=false; b.wantOff=false; BUS.riding=false; CUR=null; window.CAM_MOVE={vx:0,vz:0,ref:WALK_REF,extra:0};
  toast('🚌 '+stp.name+' 정류장에서 내렸어요'); try{ setCarUI(); }catch(e){} };

G3.register('bus',{
  build:function(G){ root=new T.Group(); root.name='bus'; G.scene.add(root); },
  update:function(dt,G){ var st=G.state(), P=st.P; if(dt>0.1) dt=0.1;
    if(!BUS.ready){ if(st.MODE!=='hub') return; TR=window.TRAFFIC; if(!TR||!TR.routes||!TR.routes.length||!TR.roadPath||!window.BLD_REG||!window.BLD_REG.length) return;
      if(!queue.length&&!BUS.lines.length&&!BUS._q){ BUS._q=1; DEFS.forEach(function(d,i){ queue.push([d,i]); }); }
      if(queue.length){ var q=queue.shift(); try{ makeLine(q[0],q[1]); }catch(e){ console.warn('[bus]',e); window.__busErr=String(e&&e.stack||e); } if(!queue.length){ finishStops(); BUS.ready=true; window.__bus={lines:BUS.lines.length,stops:BUS.stops.length,buses:BUS.buses.length}; } }
      return; }
    root.visible=st.MODE==='hub'; if(st.MODE!=='hub'){ if(BUS.riding&&CUR){ CUR.rider=false; BUS.riding=false; CUR=null; P.seat=null; st.M3.seat=null; st.D3.seat=null; } return; }
    for(var i=0;i<BUS.buses.length;i++){ var b=BUS.buses[i]; stepBus(b,dt); place(b,dt,P); }
    for(var j=0;j<BUS.stops.length;j++){ var sp=BUS.stops[j]; if(sp.mesh) sp.mesh.visible=Math.abs(sp.x-P.px)<140&&Math.abs(sp.z-P.pz)<140; } }
});
})();
