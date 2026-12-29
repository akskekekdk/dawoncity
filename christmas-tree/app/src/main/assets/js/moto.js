/* moto.js — 🏍️ 오토바이: 마을 곳곳에 세워 둔 오토바이를 타고 달린다.
 *  - 타면 window.CAR 가 그 오토바이로 바뀌고(같은 인터페이스), 내리면 모닝(CAR0)으로 되돌아간다.
 *  - 주차된 오토바이는 원형 충돌, 최대 3인승(운전자·뒤·앞 강아지 자리), 모닝보다 빠르고 회전이 날렵하다.
 */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.CAR||!window.COL||!window.THREE) return;
var T=window.THREE, T2=window.T2, COL=window.COL, PI=Math.PI, CAR0=window.CAR, MOTOS=[], GV=[2.2,4.0,6.0,8.4,11.0], RAD=0.5;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); } function wrap(a){ while(a>PI)a-=PI*2; while(a<-PI)a+=PI*2; return a; }
var COLORS=[0xd8453a,0x2a6ac8,0xf0c040,0x2a9a5a,0x6a4a8a,0xe8708a,0x3a3a42,0xff8a2a];
function mkModel(color,G){ var g=new T.Group(), mat=function(c,o){ return G.mat(c,o||{roughness:.6}); };
  function bxm(w,h,d,c,x,y,z,rx){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c)); m.position.set(x,y,z); if(rx) m.rotation.x=rx; g.add(m); return m; }
  var wh=[], tilt=new T.Group(); g.add(tilt);
  function wheel(z){ var w=new T.Group(); w.position.set(0,.3,z); var t=new T.Mesh(new T.CylinderGeometry(.3,.3,.14,14),mat(0x2a2a2e)); t.rotation.z=PI/2; w.add(t); var hub=new T.Mesh(new T.CylinderGeometry(.16,.16,.16,10),mat(0xcfcfc8)); hub.rotation.z=PI/2; w.add(hub); var sp=new T.Mesh(new T.BoxGeometry(.16,.05,.4),mat(0x8a8a86)); w.add(sp); tilt.add(w); wh.push(w); return w; }
  var fw=wheel(.62); wheel(-.62);
  function tb(w,h,d,c,x,y,z,rx){ var m=bxm(w,h,d,c,x,y,z,rx); g.remove(m); tilt.add(m); return m; }
  tb(.22,.2,1.1,0x3a3a42,0,.5,0); tb(.34,.34,.5,color,0,.82,.18); tb(.3,.14,.62,0x2a2a2e,0,.74,-.38); tb(.12,.5,.1,0x9a9a9a,0,.55,.6,-.3);
  tb(.62,.06,.06,0x2a2a2e,0,1.08,.6); tb(.12,.12,.12,0xfff0b0,0,.95,.72); tb(.1,.08,.4,0x7a7a82,.16,.28,-.3); tb(.34,.1,.56,color,0,.38,-.52); tb(.1,.1,.06,0xe8453a,0,.56,-.92);
  var head=tilt.children[tilt.children.length-4]; var hl=new T.Mesh(new T.SphereGeometry(.09,8,6),new T.MeshBasicMaterial({color:0xfff6c0})); hl.position.set(0,.95,.76); tilt.add(hl);
  var sh=new T.Mesh(new T.CircleGeometry(.5,16),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.22,depthWrite:false})); sh.rotation.x=-PI/2; sh.scale.set(1,2.2,1); sh.position.y=.03; g.add(sh);
  g.userData={wheels:wh,front:fw,tilt:tilt}; return g; }

/* 🛴 킥보드 · 🚲 자전거 모델 (오토바이와 같은 userData 규격: wheels/front/tilt) */
function mkScooter(color,G){ var g=new T.Group(), mat=function(c){ return G.mat(c,{roughness:.55}); }, tilt=new T.Group(), wh=[]; g.add(tilt);
  function bx(w,h,d,c,x,y,z,p){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c)); m.position.set(x,y,z); (p||tilt).add(m); return m; }
  function wheel(z,r){ var w=new T.Group(); w.position.set(0,r,z); var t=new T.Mesh(new T.CylinderGeometry(r,r,.1,14),mat(0x2a2a2e)); t.rotation.z=PI/2; w.add(t); var hb=new T.Mesh(new T.CylinderGeometry(r*.5,r*.5,.12,10),mat(0xd0d0d8)); hb.rotation.z=PI/2; w.add(hb); g.add(w); wh.push(w); return w; }
  var fw=wheel(.78,.2); wheel(-.78,.2);
  bx(.34,.07,1.15,color,0,.3,-.05); bx(.3,.03,.5,0x2a2a2e,0,.34,-.4);
  var st=new T.Group(); st.position.set(0,.3,.72); tilt.add(st); bx(.06,.95,.06,0xbfc4cc,0,.48,0,st); bx(.62,.06,.06,0x2a2a2e,0,.98,0,st); bx(.08,.08,.12,0x2a2a2e,.31,.98,0,st); bx(.08,.08,.12,0x2a2a2e,-.31,.98,0,st); bx(.1,.1,.1,0xfff0b0,0,.78,.06,st);
  bx(.3,.03,.3,color,0,.34,-.85); 
  var sh=new T.Mesh(new T.CircleGeometry(.5,16),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.22,depthWrite:false})); sh.rotation.x=-PI/2; sh.scale.set(.8,2,1); sh.position.y=.03; g.add(sh);
  var fr={rotation:{y:0}}; Object.defineProperty(fr.rotation,'y',{get:function(){ return st.rotation.y; },set:function(v){ st.rotation.y=v; fw.rotation.y=v; }});
  g.userData={wheels:wh,front:fr,tilt:tilt}; return g; }
function mkBike(color,G){ var g=new T.Group(), mat=function(c){ return G.mat(c,{roughness:.5}); }, tilt=new T.Group(), wh=[]; g.add(tilt);
  function bx(w,h,d,c,x,y,z,rx,p){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c)); m.position.set(x,y,z); if(rx) m.rotation.x=rx; (p||tilt).add(m); return m; }
  function wheel(z){ var w=new T.Group(); w.position.set(0,.34,z); var t=new T.Mesh(new T.TorusGeometry(.32,.045,6,18),mat(0x2a2a2e)); t.rotation.y=PI/2; w.add(t); var sp=new T.Mesh(new T.BoxGeometry(.02,.6,.02),mat(0xc8c8d0)); w.add(sp); var sp2=sp.clone(); sp2.rotation.x=PI/2; w.add(sp2); g.add(w); wh.push(w); return w; }
  var fw=wheel(.62); wheel(-.62);
  bx(.06,.06,.9,color,0,.62,0); bx(.06,.5,.06,color,0,.5,-.25,.2); bx(.06,.5,.06,color,0,.5,.3,-.25); bx(.06,.06,.6,color,0,.4,-.35,.2);
  bx(.14,.05,.3,0x2a2a2e,0,.86,-.3); 
  var st=new T.Group(); st.position.set(0,.34,.62); tilt.add(st); bx(.05,.65,.05,0xbfc4cc,0,.4,-.05,-.25,st); bx(.5,.05,.05,0x2a2a2e,0,.72,-.1,0,st); bx(.34,.22,.2,0xd8b878,0,.55,.2,0,st);
  bx(.2,.03,.14,0x8a8a92,.14,.2,-.3); bx(.2,.03,.14,0x8a8a92,-.14,.2,-.3);
  var sh=new T.Mesh(new T.CircleGeometry(.5,16),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.22,depthWrite:false})); sh.rotation.x=-PI/2; sh.scale.set(.8,2.1,1); sh.position.y=.03; g.add(sh);
  var fr={rotation:{y:0}}; Object.defineProperty(fr.rotation,'y',{get:function(){ return st.rotation.y; },set:function(v){ st.rotation.y=v; fw.rotation.y=v; }});
  g.userData={wheels:wh,front:fr,tilt:tilt}; return g; }
if(window.RIDEMODEL){ mkModel=function(c){ return RIDEMODEL.moto(c); }; mkScooter=function(c){ return RIDEMODEL.kick(c); }; mkBike=function(c){ return RIDEMODEL.bike(c); }; }
var VAR={
 moto:{kind:'moto',model:mkModel,gv:GV,label:'🏍️ 오토바이 타기',emoji:'🏍️',seats:[[0,-.05,.64],[0,-.5,.68],[0,.42,.86]]},
 scooter:{kind:'scooter',model:mkScooter,gv:[1.6,2.8,4.2,5.6,7.2],label:'🛴 킥보드 타기',emoji:'🛴',seats:[[0,-.1,.5],[0,-.62,.5],[0,.52,.62]]},
 bike:{kind:'bike',model:mkBike,gv:[1.4,2.4,3.4,4.4,5.4],label:'🚲 자전거 타기',emoji:'🚲',seats:[[0,-.28,.78],[0,-.68,.62],[0,.62,.92]]}
};
function mkMoto(x,z,h,color,G,V){ V=V||VAR.moto; var RAD=V.rad||.5, M={x:x,z:z,h:h,speed:0,vx:0,vz:0,driving:false,gear:3,steer:0,spin:0,pitch:0,roll:0,bob:0,_t:0,HW:V.hw||.35,HD:V.hd||.85,RAD:RAD,CW:V.cw,CL:V.cl,kind:V.kind,gv:V.gv};
  M.root=V.model(color,G); G.scene.add(M.root);
  M.toWorld=function(lx,lz){ var s=Math.sin(M.h), c=Math.cos(M.h); return [M.x+lx*c+lz*s, M.z-lx*s+lz*c]; };
  M.solid=function(){ return !M.driving; };
  function seats(P,M3,D3){ var by=M.gy!=null?M.gy:window.GH?GH(M.x,M.z):0; if(window.RIDEMODEL&&RIDEMODEL.DEF[V.kind]){ [P,M3,D3].forEach(function(p,i){ p.seat=RIDEMODEL.seat(V.kind,i,M.x,by+M.bob,M.z,M.h,M.roll,M.root.userData.crank?M.root.userData.crank.rotation.x:0); p.px=p.seat.x; p.pz=p.seat.z; }); return; } var S=V.seats, a=M.toWorld(S[0][0],S[0][1]); P.seat={x:a[0],y:S[0][2]+by,z:a[1],h:M.h,k:'car',drive:true,steer:M.steer}; P.px=a[0]; P.pz=a[1]; a=M.toWorld(S[1][0],S[1][1]); M3.seat={x:a[0],y:S[1][2]+by,z:a[1],h:M.h}; M3.px=a[0]; M3.pz=a[1]; a=M.toWorld(S[2][0],S[2][1]); D3.seat={x:a[0],y:S[2][2]+by,z:a[1],h:M.h}; D3.px=a[0]; D3.pz=a[1]; }
  M.board=function(P,Mm,D){ if(M.driving) return; M.driving=true; M.speed=0; M._a=M._w=0; M.gy=null; P.vx=P.vz=0; P.moving=Mm.moving=D.moving=false; seats(P,Mm,D); };
  M.park=function(P,Mm,D){ if(!M.driving) return; M.driving=false; M.speed=0; M.vx=M.vz=0; P.seat=Mm.seat=D.seat=null; P.vx=P.vz=0; var Tn=G3.state().TOWN;
    function spot(lx,lz,rr){ var w=M.toWorld(lx,lz), p=COL.resolve(w[0],w[1],rr); if(COL.inWater(p[0],p[1])){ w=M.toWorld(-lx,lz); p=COL.resolve(w[0],w[1],rr); } p[0]=clamp(p[0],Tn.minX,Tn.maxX); p[1]=clamp(p[1],Tn.minZ,Tn.maxZ); return p; }
    /* 옆이 벽이면 반대쪽·뒤·앞 가운데 비어 있는 쪽으로 내린다 */ function best(){ var L=[[.95,.1],[-.95,.1],[.95,-.7],[-.95,-.7],[0,-1.5],[0,1.5]], b=null; for(var i=0;i<L.length;i++){ var w=M.toWorld(L[i][0],L[i][1]), p=spot(L[i][0],L[i][1],.3), d=Math.hypot(p[0]-w[0],p[1]-w[1]), q=COL.resolve(p[0],p[1],.28); d+=Math.hypot(q[0]-p[0],q[1]-p[1])*3+(COL.inWater(p[0],p[1])?9:0); if(!b||d<b[0]-.05) b=[d,p]; if(d<.06) break; } return b[1]; }
    var a=best(); P.px=a[0]; P.pz=a[1]; a=spot(-.95,.1,.25); Mm.px=a[0]; Mm.pz=a[1]; a=spot(.8,-.7,.18); D.px=a[0]; D.pz=a[1]; P.moving=Mm.moving=D.moving=false;
    window.CAR=CAR0; };   // 내리면 모닝이 다시 '현재 차량'
  M.drive=function(dt,joy,P,M3,D3){ if(dt>.1) dt=.1; var MAXV=M.gv[(M.gear||3)-1], Tn=G3.state().TOWN, mag=joy.active?Math.hypot(joy.dx,joy.dy):0, tvx=-joy.dx, tvz=-joy.dy, thr=mag>.1, dh=0, prev=M.speed, FP=window.AVM&&AVM.auto?AVM.phys(M,dt,joy):joy.phys&&window.FPV?FPV.phys(M,dt,MAXV,3+MAXV*.36):null;
    if(FP){ dh=FP.dh; thr=FP.thr; } else { if(thr){ var hd=Math.atan2(tvx,tvz); dh=wrap(hd-M.h); var rate=2.4+2.6*Math.min(1,Math.abs(M.speed)/3); DRIVE.turn(M,clamp(dh*6,-rate,rate),dt); } else DRIVE.turn(M,0,dt);
    var target=thr?MAXV*Math.min(1,mag*1.15)*Math.max(.35,Math.cos(dh)):0; DRIVE.speed(M,target,3.4+MAXV*.4,thr?6:2.6,dt); }
    var nx=M.x+Math.sin(M.h)*M.speed*dt, nz=M.z+Math.cos(M.h)*M.speed*dt, r=COL.move(M.x,M.z,nx,nz,RAD,{nodyn:true}); r[0]=clamp(r[0],Tn.minX+.8,Tn.maxX-.8); r[1]=clamp(r[1],Tn.minZ+1,Tn.maxZ-1);
    var mx=r[0]-M.x, mz=r[1]-M.z, moved=Math.hypot(mx,mz)/Math.max(dt,1e-4); if(moved<Math.abs(M.speed)) M.speed+=((M.speed<0?-moved:moved)-M.speed)*Math.min(1,dt*8);
    if(thr&&moved<.3) M._stk=(M._stk||0)+dt; else M._stk=Math.max(0,(M._stk||0)-dt*2); if(M._stk>3&&window.AVM&&!AVM.auto&&AVM.escape()) r=[M.x,M.z]; else if(M._stk>4.5){ var best=null; for(var rad=1;rad<=8&&!best;rad+=.7) for(var k=0;k<20;k++){ var an=k/20*PI*2+rad, cx=M.x+Math.sin(an)*rad, cz=M.z+Math.cos(an)*rad; if(cx<Tn.minX+1||cx>Tn.maxX-1||cz<Tn.minZ+1||cz>Tn.maxZ-1||COL.inWater(cx,cz)) continue; var q=COL.resolve(cx,cz,RAD+.1); if(Math.abs(q[0]-cx)+Math.abs(q[1]-cz)>.02) continue; best=[cx,cz,an]; break; } if(best){ r=[best[0],best[1]]; M.speed=0; M._stk=0; M.h=wrap(best[2]+PI); } }
    M.x=r[0]; M.z=r[1]; if(window.AVM&&AVM.auto) DRIVE.after(M,0,0,dt); else DRIVE.after(M,mx,mz,dt); M.vx=mx/Math.max(dt,1e-4); M.vz=mz/Math.max(dt,1e-4); var acc=(M.speed-prev)/Math.max(dt,1e-4), k2=Math.min(1,dt*8);
    M.pitch+=(clamp(-acc*.01,-.05,.05)-M.pitch)*k2; M.roll+=(clamp(dh*M.speed*.04,-.35,.35)*(thr?1:0)*(V.lean==null?1:V.lean)-M.roll)*k2; M.steer+=(clamp(dh,-.5,.5)*(thr?1:0)-M.steer)*Math.min(1,dt*7); M._t+=dt; M.bob=Math.sin(M._t*11)*.005*Math.min(1,Math.abs(M.speed)/MAXV); M.spin+=M.speed*dt/(M.root.userData.R||.3);
    seats(P,M3,D3); P.vx=M.vx; P.vz=M.vz; P.moving=false; P.dir=M.vx>.3?-1:(M.vx<-.3?1:P.dir); };
  MOTOS.push(M); return M; }
/* 주차된 오토바이는 둥근 고체 */
var om=COL.move, orr=COL.resolve;
COL.move=function(ox,oz,nx,nz,r,opt){ var p=om(ox,oz,nx,nz,r,opt); for(var i=0;i<MOTOS.length;i++){ var m=MOTOS[i]; if(m.driving||m.gone) continue; var dx=p[0]-m.x, dz=p[1]-m.z, mm=.5+r, d2=dx*dx+dz*dz; if(d2<mm*mm){ var d=Math.sqrt(d2)||1e-3, k=(mm-d)/d; p=[p[0]+dx*k,p[1]+dz*k]; } } return p; };
COL.resolve=function(x,z,r){ var p=orr(x,z,r); for(var i=0;i<MOTOS.length;i++){ var m=MOTOS[i]; if(m.driving||m.gone) continue; var dx=p[0]-m.x, dz=p[1]-m.z, mm=.5+r, d2=dx*dx+dz*dz; if(d2<mm*mm){ var d=Math.sqrt(d2)||1e-3, k=(mm-d)/d; p=[p[0]+dx*k,p[1]+dz*k]; } } return p; };
/* 배치 */
var SPOTS=[[6,10],[-10,44],[8,96],[-24,150],[10,206],[-34,262],[-18,318],[-84,70],[-150,92],[-120,236],[-226,170],[92,82],[150,140],[206,160],[226,96],[110,244],[16,496],[22,606],[18,778],[14,942]];
var ALL=SPOTS.map(function(q){ return [q[0],q[1],'moto']; }); SPOTS.forEach(function(q,i){ ALL.push([q[0]+3.4,q[1]+1.6,i%2?'bike':'scooter']); ALL.push([q[0]-3.2,q[1]-2.2,i%2?'scooter':'bike']); });
[[0,-4],[-14,20],[14,60],[-6,120],[6,176],[-12,232],[12,290],[-60,40],[-110,60],[60,50],[100,40],[-98,6],[-102,40],[40,20]].forEach(function(q,i){ ALL.push([q[0],q[1],i%2?'bike':'scooter']); });
/* 나중에 난 길·강 때문에 찻길 위나 물속에 서게 된 오토바이·자전거를 가까운 길가로 */
/* 둘레가 막혀 타도 빠져나갈 수 없는 자리인지: 7m 밖까지 이어지는 길이 있나 */
function out(x,z){ var S=.35, seen={'0,0':1}, q=[[0,0]], k=0, D=[[1,0],[-1,0],[0,1],[0,-1]]; while(k<q.length&&k<1800){ var c=q[k++]; if(Math.hypot(c[0]*S,c[1]*S)>7) return true; for(var d=0;d<4;d++){ var i=c[0]+D[d][0], j=c[1]+D[d][1], n=i+','+j, X=x+i*S, Z=z+j*S; if(seen[n]) continue; seen[n]=1; if(COL.inWater(X,Z)||(COL._at?COL._at(X,Z,RAD).length:0)) continue; q.push([i,j]); } } return false; }
function door(x,z){ return COL.doors&&COL.doors().some(function(d){ return Math.hypot(d.x-x,d.z-z)<2.1; }); }
/* 다른 탈것과 포개지거나 문 앞을 막고 서 있는지 */
function tight(m){ var i=MOTOS.indexOf(m); return door(m.x,m.z)||MOTOS.some(function(o,k){ return k<i&&!o.gone&&Math.hypot(o.x-m.x,o.z-m.z)<2.05; }); }
/* 벽이나 나무를 보고 서 있으면 타자마자 막힌다 → 앞이 가장 트인 쪽을 보게 */
function face(){ function clear(m,h){ var x=m.x, z=m.z, sx=Math.sin(h)*.4, sz=Math.cos(h)*.4; for(var d=0;d<5;d+=.4){ var p=om.call(COL,x,z,x+sx,z+sz,RAD,{nodyn:true}); if(Math.hypot(p[0]-x-sx,p[1]-z-sz)>.12||COL.inWater(p[0],p[1])) return d; x=p[0]; z=p[1]; } return 5; }
  MOTOS.faced=0; MOTOS.forEach(function(m){ if(m.driving||m.gone||clear(m,m.h)>3.4) return; var b=clear(m,m.h)+.6, h=m.h; for(var k=1;k<16;k++){ var a=m.h+k*.3927, c=clear(m,a); if(c>b){ b=c; h=a; } } if(h!==m.h){ m.h=h%6.2832; MOTOS.faced++; } }); }
function curb(trap){ var pv=T2.pave||function(){ return 0; }; function ok(x,z,m){ if(COL.inWater(x,z)||Math.abs(GH(x+.8,z)-GH(x-.8,z))>.35) return false; for(var i=0;i<8;i++) if(pv(x+Math.cos(i*.785)*1.1,z+Math.sin(i*.785)*1.1)===1||COL.inWater(x+Math.cos(i*.785)*1.1,z+Math.sin(i*.785)*1.1)) return false; var q=orr(x,z,1.05); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>.02) return false; return !MOTOS.some(function(o){ return o!==m&&Math.hypot(o.x-x,o.z-z)<2.2; })&&!(T2.stops||[]).some(function(s){ return s!==m._stop&&typeof s.x==='number'&&Math.hypot(s.x-x,s.z-z)<2; })&&!door(x,z); }
  MOTOS.moved=MOTOS.moved||[]; MOTOS.forEach(function(m){ if(m.driving||m.gone||(trap?out(m.x,m.z)&&!tight(m):!COL.inWater(m.x,m.z)&&pv(m.x,m.z)!==1)) return; for(var R=1;R<34;R+=.8) for(var a=0,n=Math.ceil(8+R*3);a<n;a++){ var x=m.x+Math.cos(a/n*6.2832)*R, z=m.z+Math.sin(a/n*6.2832)*R; if(!ok(x,z,m)||trap&&!out(x,z)) continue; MOTOS.moved.push([+m.x.toFixed(1),+m.z.toFixed(1),+x.toFixed(1),+z.toFixed(1)]); m.x=x; m.z=z; return; } }); }
G3.register('moto',{ build:function(G){ this._G=G; ALL.forEach(function(q,i){ var V=VAR[q[2]]; var p=T2.freeSpot?T2.freeSpot(q[0],q[1],1.0,26):q; if(!p||COL.inWater(p[0],p[1])||Math.abs(p[0])>66&&p[1]>338) return; var T3=G.state().TOWN; if(p[0]<T3.minX+3||p[0]>T3.maxX-3) return; var m=mkMoto(p[0],p[1],(i*1.7)%6.28,COLORS[i%COLORS.length],G,V); try{ T2.reserve(p[0],p[1],1.2); }catch(e){}
    var stop=T2.spot({id:'moto_'+i,x:p[0],z:p[1],r:1.7,label:V.label,act:function(){ if(window.CAR&&window.CAR.driving) return; if(CAR0.driving||window.rideOK&&!rideOK()) return; window.CAR=m; try{ joy.active=false; joy.dx=joy.dy=0; }catch(e){} m.board(P,M3,D3); try{ nearest=null; }catch(e){} try{ setCarUI(); }catch(e){} try{ popBubble(V.emoji,'hero'); }catch(e){} }}); m._stop=stop; }); },
  update:function(dt,G){ if(!this._mv&&window.GROUNDMAP&&GROUNDMAP.stops2){ this._mv=true; try{ curb(); }catch(e){ console.warn('[moto]',e); } } else if(this._mv&&!this._tr&&window.SOLIDFILL&&(SOLIDFILL.done||SOLIDFILL.bad)){ this._tr=true; try{ curb(true); face(); }catch(e){ console.warn('[moto]',e); } } var hub=G.state().MODE==='hub'; MOTOS.forEach(function(m){ m.root.visible=hub&&!m.gone; var gy=m.driving&&m.gy!=null?m.gy:window.GH?GH(m.x,m.z):0; m.root.position.set(m.x,gy,m.z); m.root.rotation.y=m.h; var u=m.root.userData; u.tilt.rotation.x=m.pitch+(m.sp||0); u.tilt.rotation.z=m.roll; u.tilt.position.y=m.bob; u.wheels.forEach(function(w){ w.rotation.x=m.spin; }); if(u.crank&&m.driving&&Math.abs(m.speed)>.2) u.crank.rotation.x=(u.crank.rotation.x+Math.min(8,Math.abs(m.speed)/u.R*.40)*Math.min(dt,.1))%6.2832; u.front.rotation.y=m.steer; if(m._stop){ m._stop.x=m.x; m._stop.z=m.z; m._stop.when=function(){ return !m.driving&&!(window.CAR&&window.CAR.driving); }; } }); } });
window.MOTOS=MOTOS; window.MKMOTO=mkMoto; window.CAR0=CAR0;
})();
