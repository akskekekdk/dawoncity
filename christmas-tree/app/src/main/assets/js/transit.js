/* transit.js — 여수공항·경비행기 관광 / 마을버스 / 호수 자전거 / 산악 짚라인
 *  모두 RIDE(activities.js) 시스템 위에서 동작. 남은 시간 HUD·도장·날씨(WEATHER) 연동.
 */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.RIDE) return;
var T2=window.T2, T=T2.T, PI=Math.PI, COL=T2.COL, GH=T2.GH, bx=T2.bx, cy=T2.cy, sp=T2.sp, cn=T2.cn, M=T2.M, EM=T2.EM, toast=T2.toast, clamp=T2.clamp, wrap=T2.wrap, plate=T2.plate, signPost=T2.signPost, padRing=T2.padRing;
function st(){ return G3.state(); }
function board(id){ var s=st(); RIDE.board(id,s.P,s.M3,s.D3); try{ setCarUI(); }catch(e){} }
function canFly(){ return !window.WEATHER||WEATHER.canFly(); }
/* 공용: 3D 점열 → 호장 스플라인 샘플 */
function crSpline(pts,per){ var out=[], n=pts.length; for(var i=0;i<n-1;i++){ var p0=pts[Math.max(0,i-1)], p1=pts[i], p2=pts[i+1], p3=pts[Math.min(n-1,i+2)];
  for(var k=0;k<per;k++){ var t=k/per, t2=t*t, t3=t2*t, r=[]; for(var c=0;c<3;c++) r.push(0.5*((2*p1[c])+(-p0[c]+p2[c])*t+(2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t2+(-p0[c]+3*p1[c]-3*p2[c]+p3[c])*t3)); out.push(r); } } out.push(pts[n-1].slice()); return out; }
function timeTable(S,speedFn){ var tab=[{t:0,s:0}], t=0, s=0; for(var i=1;i<S.length;i++){ var d=Math.hypot(S[i][0]-S[i-1][0],S[i][1]-S[i-1][1],S[i][2]-S[i-1][2]); var v=speedFn(S[i],i,S.length); t+=d/v; s+=d; tab.push({t:t,s:s}); } return tab; }
function sampleAt(S,tab,t){ t=clamp(t,0,tab[tab.length-1].t); var lo=0, hi=tab.length-1; while(hi-lo>1){ var m=(lo+hi)>>1; if(tab[m].t<t) lo=m; else hi=m; } var f=(t-tab[lo].t)/((tab[hi].t-tab[lo].t)||1), a=S[lo], b=S[hi]; return {x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,z:a[2]+(b[2]-a[2])*f,i:lo,dx:b[0]-a[0],dy:b[1]-a[1],dz:b[2]-a[2]}; }

/* ═══════════════ 여수공항 ═══════════════ */
var AP={rx:-60,z0:246,z1:292,hw:2.6,tx:-49.5,tz:270};
T2.reserve(AP.rx,(AP.z0+AP.z1)/2,34); T2.reserve(AP.tx,AP.tz,12);
function mkPlane(c1,c2){ if(window.BOATMODEL&&BOATMODEL.plane) return BOATMODEL.plane(c1,c2); var g=new T.Group(), body=M(c1), acc=M(c2), wh=M(0xf6f4ee), dk=M(0x2a2a32);
  cy(g,body,0,0.78,-0.55,0.46,3.2,PI/2); cy(g,acc,0,0.78,-0.55,0.47,0.3,PI/2).position.z=-0.05; cn(g,acc,0,0.78,1.35,0.46,0.7,PI/2); cy(g,dk,0,0.78,1.7,0.1,0.14,PI/2);
  var pr=new T.Group(); pr.position.set(0,0.78,1.78); bx(pr,dk,0,0,0,0.14,1.5,0.05); bx(pr,dk,0,0,0,1.5,0.14,0.05); g.add(pr); g.userData.prop=pr;
  cn(g,body,0,0.96,-2.6,0.3,2.0,-PI/2); bx(g,body,0,1.15,-3.0,0.08,1.0,0.9); bx(g,acc,0,1.05,-3.0,2.8,0.08,0.7);
  bx(g,body,0,0.54,0.1,1.5,0.1,4.0); bx(g,acc,0,0.56,-0.6,5.4,0.1,1.25); bx(g,acc,2.7,0.62,-0.6,0.1,0.35,1.25); bx(g,acc,-2.7,0.62,-0.6,0.1,0.35,1.25);
  bx(g,wh,0,0.42,-0.4,1.1,0.12,2.2); [-1,1].forEach(function(s){ bx(g,body,s*0.52,0.9,-0.4,0.07,0.4,2.2); bx(g,EM(0x9adcff,0.25),s*0.53,1.0,-0.2,0.04,0.28,0.8); });
  bx(g,EM(0x9adcff,0.2),0,1.18,0.55,0.9,0.5,0.05,0,0,-0.5); bx(g,dk,0,0.44,-1.6,1.0,0.1,0.5);
  [-1,1].forEach(function(s){ cy(g,dk,s*0.7,0.22,0.5,0.2,0.14,0,PI/2); bx(g,dk,s*0.5,0.4,0.5,0.05,0.4,0.05,0,s*0.3); }); cy(g,dk,0,0.15,-2.7,0.1,0.08,0,PI/2);
  [0,1,2].forEach(function(i){ bx(g,acc,i===2?0:(i?-0.28:0.28),0.58,i===2?-0.9:0.3,0.46,0.07,0.5); }); sp(g,EM(0xff3030,0.9),2.74,0.66,-0.6,0.07); sp(g,EM(0x30ff60,0.9),-2.74,0.66,-0.6,0.07);
  g.userData.seats=[[0.28,0.95,0.3],[-0.28,0.95,0.3],[0,0.9,-0.95]]; return g; }
function mkAirliner(){ var g=new T.Group(), w=M(0xf6f4ee); cy(g,w,0,0,0,1.4,16,PI/2); cn(g,w,0,0,8.6,1.4,2.4,PI/2); cn(g,w,0,0.4,-9.6,1.4,3.2,-PI/2); bx(g,M(0x1f3f7a),0,0.15,0,2.82,0.35,15); bx(g,w,0,-0.5,0.5,17,0.2,3.2,0,0,0); bx(g,w,0,0.5,-9.2,6,0.15,1.8); bx(g,M(0x1f3f7a),0,2.4,-9.2,0.2,3,2); sp(g,EM(0xff3030,0.9),8.6,-0.45,0.5,0.15); sp(g,EM(0x30ff60,0.9),-8.6,-0.45,0.5,0.15); sp(g,EM(0xffffff,1),0,-1.1,0,0.15); [-1,1].forEach(function(s){ cy(g,M(0x9aa0aa),s*3.8,-0.9,1.2,0.6,2.2,PI/2); }); return g; }

var PLANE_STOP={x:-54.6,z:262.8}, PL=null;
function buildPlanePath(){ var A={x:PLANE_STOP.x,z:PLANE_STOP.z}, rx=AP.rx, g0=0.35;
  var pts=[[A.x,g0,A.z],[-57,g0,259.2],[rx,g0,256],[rx,g0,262.5],[rx,1.5,274],[rx,5,284],[rx-1,11,292],
   [-52,17,306],[-34,22,322],[-6,26,334],[24,28,326],[44,30,306],[58,30,276],[62,30,244],[56,30,208],[56,30,172],[54,30,136],[44,30,110],[20,30,104],[-12,30,122],[-40,28,150],[-54,28,184],[-58,28,214],[rx-3,22,232],[rx-1,15,240],[rx,9,246],[rx,3.5,254],[rx,0.35,262],[rx,g0,276],[rx,g0,286],[-56,g0,291],[-52,g0,285],[-52.4,g0,272],[A.x,g0,A.z]];
  var S=crSpline(pts,10); var tab=timeTable(S,function(p,i,n){ var a=p[1]; var v=2.6+clamp(a/9,0,1)*7.4; if(i<14) v=Math.min(v,2.4+i*0.12); return v; });
  // 이륙 구간 가속, 활주 포함하여 전체 총 시간 ≈ 100초
  var total=tab[tab.length-1].t, k=100/total; tab.forEach(function(r){ r.t*=k; }); return {S:S,tab:tab,dur:tab[tab.length-1].t}; }
var prevH=0, hFilt=0;
function planePose(t){ if(!PL) return {x:PLANE_STOP.x,z:PLANE_STOP.z,h:0,y:0.35}; var q=sampleAt(PL.S,PL.tab,t), q2=sampleAt(PL.S,PL.tab,t+0.5), h=Math.atan2(q2.x-q.x,q2.z-q.z), ds=Math.hypot(q2.x-q.x,q2.z-q.z)||1, pitch=-Math.atan2(q2.y-q.y,ds)*0.8;
  var dh=wrap(h-hFilt); hFilt+=dh*0.25; var roll=clamp(-dh*1.6,-0.5,0.5); if(t<=0.1){ hFilt=h; roll=0; } var ground=q.y<0.6; return {x:q.x,z:q.z,y:q.y+(ground?0:0)+GHground(q),h:hFilt,pitch:ground?0:pitch,roll:ground?0:roll,moving:true,s:q.i}; }
function GHground(q){ return 0; }

/* ═══════════════ 마을버스 ═══════════════ */
function mkBus(col){ var g=new T.Group(), b=M(col), wh=M(0xf6f4ee), dk=M(0x2a2a32), gl=EM(0x9adcff,0.25);
  var RM=window.CARMODEL&&CARMODEL.bus; if(RM){ g.add(CARMODEL.bus({w:2.2,l:6.0,h:1.60,belt:.86,zf:1.85,zr:-1.85,r:.36,col:col,open:1})); g.userData.tw=[]; [[1,1.85],[-1,1.85],[1,-1.85],[-1,-1.85]].forEach(function(q){ var w=CARMODEL.busWheel(.36,.24); w.position.set(q[0]*.95,.36,q[1]); g.add(w); g.userData.tw.push(w); }); bx(g,dk,0,1.605,0,2.0,.02,5.8); [-1,1].forEach(function(s){ bx(g,wh,s*1.06,1.80,0,.04,.36,5.9); bx(g,dk,s*1.06,2.0,0,.05,.04,5.94); }); bx(g,wh,0,1.80,2.96,2.1,.36,.04); bx(g,wh,0,1.80,-2.96,2.1,.36,.04); bx(g,dk,0,2.0,2.96,2.1,.04,.05); }
  else { bx(g,b,0,0.75,0,2.2,0.9,6.0); bx(g,wh,0,0.5,0,2.24,0.18,6.04); bx(g,dk,0,0.3,0,2.0,0.3,5.6); [-1,1].forEach(function(s){ for(var i=0;i<4;i++) bx(g,gl,s*1.11,0.95,-2.1+i*1.35,0.04,0.5,1.0); cy(g,dk,s*0.95,0.28,1.8,0.34,0.3,0,PI/2); cy(g,dk,s*0.95,0.28,-1.8,0.34,0.3,0,PI/2); });
  bx(g,gl,0,1.0,3.02,1.9,0.55,0.04); bx(g,EM(0xffe9a8,0.9),0.75,0.55,3.03,0.3,0.2,0.04); bx(g,EM(0xffe9a8,0.9),-0.75,0.55,3.03,0.3,0.2,0.04); bx(g,EM(0xff3030,0.7),0.8,0.6,-3.03,0.3,0.2,0.04); bx(g,EM(0xff3030,0.7),-0.8,0.6,-3.03,0.3,0.2,0.04);
  } if(!RM) bx(g,wh,0,1.5,0,2.0,0.08,5.9); if(!RM) [[-0.95,2.9],[0.95,2.9],[-0.95,-2.9],[0.95,-2.9],[-0.95,0],[0.95,0]].forEach(function(p){ bx(g,dk,p[0],1.8,p[1],0.06,0.6,0.06); }); if(!RM) bx(g,wh,0,2.1,0,2.0,0.08,5.9);
  if(!RM) [-1,1].forEach(function(s){ bx(g,wh,s*0.98,1.68,0,0.05,0.28,5.8); });
  [[0.45,-0.8],[-0.45,-0.8],[0.45,0.6],[-0.45,0.6],[0.45,-2.0],[-0.45,-2.0]].forEach(function(p){ bx(g,M(0xb7905c),p[0],1.72,p[1],0.5,0.1,0.5); bx(g,M(0xb7905c),p[0],1.95,p[1]-0.22,0.5,0.4,0.08); });
  plate(g,'마을버스 · 시티투어','VILLAGE BUS','#2a6a4a',RM?1.5:2.2,RM?.26:.55,0,RM?1.80:0.95,RM?3.0:3.06,0); g.userData.seats=[[0.45,1.82,-0.8],[-0.45,1.82,-0.8],[0.45,1.82,0.6]]; return g; }
var TRUNK=[[-3,172],[-2,190],[-2,214],[8,232],[16,250],[20,272],[22,296],[22,336]], LAKEROAD=[[36,86],[36,110],[35,134],[35,158]];
var BUSLINES=[{id:'t',name:'간선버스',path:T2.mkPath(TRUNK),fr:[0.03,0.30,0.55,0.78,0.97],names:['신도시 입구','산악 지대 입구','여수 항구','이순신광장','오동도 입구'],col:0x2a8a5a},
              {id:'l',name:'호수공원 순환버스',path:T2.mkPath(LAKEROAD),fr:[0.05,0.95],names:['호수공원 입구','호수공원 북단'],col:0xe8a02a}];
function busAt(line,f,off){ var pa=T2.atS(line.path,f*line.path.tot), nx=Math.cos(pa.h), nz=-Math.sin(pa.h); return {x:pa.x+nx*off,z:pa.z+nz*off,h:pa.h}; }
var BUSD={sel:null};

/* ═══════════════ 호수 자전거 ═══════════════ */
function mkBike(c){ if(window.RIDEMODEL){ var rb=RIDEMODEL.bike(c); rb.userData.seats=RIDEMODEL.DEF.bike.seats; return rb; } var g=new T.Group(), fr=M(c), dk=M(0x2a2a32), wheelR=0.34, wl=[];
  [-0.62,0.62].forEach(function(z){ var w=new T.Group(); w.position.set(0,wheelR,z); var t=new T.Mesh(new T.TorusGeometry(wheelR,0.04,6,16),dk); t.rotation.y=PI/2; w.add(t); for(var i=0;i<4;i++){ var sk=bx(w,M(0xcfcfcf),0,0,0,0.02,wheelR*1.9,0.02,0,0,i*PI/4); sk.rotation.x=i*PI/4; sk.scale.set(0.02,wheelR*1.9,0.02); } g.add(w); wl.push(w); });
  g.userData.wheels=wl; bx(g,fr,0,0.55,0,0.06,0.06,1.0,0,0,0.0).rotation.x=-0.2; bx(g,fr,0,0.5,-0.3,0.06,0.62,0.06,0,0,0.5).rotation.x=0.4; bx(g,fr,0,0.8,0.52,0.05,0.5,0.05).rotation.x=0.3; bx(g,dk,0,1.02,0.55,0.62,0.05,0.05); bx(g,dk,0,0.88,-0.32,0.2,0.07,0.34);
  bx(g,M(0xd8c8a0),0,0.78,0.78,0.5,0.28,0.28); bx(g,M(0xb7905c),0,0.62,-0.68,0.4,0.05,0.5); cy(g,dk,0,0.26,0,0.05,0.12); g.userData.seats=[[0,1.0,-0.32],[0,0.95,-0.68],[0,1.1,0.78]]; return g; }
var BK={path:null,dur:90,start:null};
function buildBikePath(){ var zs=[], z, pts=[]; for(z=104;z<=156;z+=4) zs.push(z); var west=[];
  zs.forEach(function(zz){ var x=54; var lim=0; while(COL.inWater&&COL.inWater(x,zz)&&lim++<60) x-=0.5; west.push([x-2.0,zz]); });
  pts=west.slice(); // 호수 서쪽 둘레길을 북쪽으로 달렸다가 되돌아옴
  var back=west.slice().reverse().map(function(p){ return [p[0]-1.6,p[1]]; }); pts=pts.concat(back); pts.unshift([BK.rent.x,BK.rent.z]); pts.push([BK.rent.x,BK.rent.z]); return T2.mkPath(pts); }

/* ═══════════════ 산악 짚라인 ═══════════════ */
var ZIP={a:{x:-23.5,z:226.5},b:{x:12,z:262},sp:9.5};
function zipY(u){ var y0=GH(ZIP.a.x,ZIP.a.z)+6.6, y1=GH(ZIP.b.x,ZIP.b.z)+3.0; return y0+(y1-y0)*u-Math.sin(Math.PI*u)*0.9; }
function mkTrolley(){ var g=new T.Group(); bx(g,M(0xe8453f),0,0,0,0.5,0.22,0.9); cy(g,M(0xcfcfcf),0.2,0,0.3,0.1,0.18,0,PI/2); cy(g,M(0xcfcfcf),0.2,0,-0.3,0.1,0.18,0,PI/2); [-0.28,0.28].forEach(function(x){ bx(g,M(0x2a2a32),x,-0.7,0,0.04,1.4,0.04); }); bx(g,M(0xe8453f),0,-1.4,0,0.9,0.08,0.5);
  g.userData.seats=[[0.28,-1.28,0.05],[-0.28,-1.28,0.05],[0,-1.3,-0.4]]; return g; }

/* ═══════════════ 빌드 ═══════════════ */
var root=null, planeVeh=null, airliner=null, ambBuses=[], busStopsPads=[];
G3.register('transit',{
  build:function(G){
    root=new T.Group(); root.name='transit'; G.scene.add(root); var D=RIDE.DEF;
    /* 기존 탈것에 도장/횟수 연결 */
    [['cruise','cruise'],['train','train'],['luge','luge'],['swan','swan']].forEach(function(p){ var d=D[p[0]]; if(d){ var old=d.done; d.done=function(){ T2.stamp(p[1]); T2.countRide(p[1]); if(old) old(); }; } });
    // ── 공항 ──
    try{ var ag=new T.Group(); root.add(ag); var rx=AP.rx, zc=(AP.z0+AP.z1)/2, L=AP.z1-AP.z0;
      var rw=new T.Mesh(new T.PlaneGeometry(AP.hw*2,L),G.mat(0x3e4249,{roughness:0.95})); rw.rotation.x=-PI/2; rw.position.set(rx,0.07,zc); ag.add(rw); rw.userData.runway=-14;
      for(var z=AP.z0+2;z<AP.z1-1;z+=3.2) bx(ag,0xf4f4f4,rx,0.085,z,0.18,0.01,1.5); [-1,1].forEach(function(s){ bx(ag,0xe8e8e8,rx+s*(AP.hw-0.12),0.085,zc,0.08,0.01,L); for(var k=0;k<6;k++){ bx(ag,0xf4f4f4,rx+s*(0.5+k*0.34),0.09,AP.z0+1.2,0.16,0.01,1.5); bx(ag,0xf4f4f4,rx+s*(0.5+k*0.34),0.09,AP.z1-1.2,0.16,0.01,1.5); } });
      bx(ag,0xf4f4f4,rx,0.09,AP.z0+4.4,0.16,0.01,0.9); bx(ag,0xf4f4f4,rx,0.09,AP.z1-4.4,0.16,0.01,0.9);
      // 유도로+계류장
      bx(ag,0x4a4e55,-56.3,0.068,255.2,5.4,0.01,2.6,0.6); bx(ag,0x4a4e55,-54.6,0.066,266,6.5,0.01,9); [[-52.8,262.4],[-55.6,267],[-52.5,268.4]].forEach(function(p){ bx(ag,0xf0c040,p[0],0.08,p[1],0.1,0.01,2.4); });
      ag.children.forEach(function(o){ if(o.isMesh&&!o.userData.runway) o.userData.runway=o.position.y<.07?-13:-16; }); // 활주로·유도로 판: roadsmooth 가 잔디 위로 조금 올린다
      // 활주로등(야간 점등, 인스턴스)
      var lc=[]; for(z=AP.z0;z<=AP.z1;z+=3) [-1,1].forEach(function(s){ lc.push([rx+s*(AP.hw+0.25),z]); }); var lm=new T.InstancedMesh(new T.SphereGeometry(0.1,6,5),G.mat(0xfff0b0,{roughness:0.4}),lc.length); lm.material.emissive=new T.Color(0xffe080); lm.material.emissiveIntensity=0; var dm=new T.Object3D(); lc.forEach(function(p,i){ dm.position.set(p[0],0.13,p[1]); dm.updateMatrix(); lm.setMatrixAt(i,dm.matrix); }); lm.frustumCulled=false; ag.add(lm); root.userData.rwl=lm;
      // 풍향계
      var ws=new T.Group(); ws.position.set(rx+5.2,0,AP.z0+10); cy(ws,M(0xcfcfcf),0,1.4,0,0.04,2.8); var sock=new T.Group(); sock.position.set(0,2.7,0); var cone=cn(sock,M(0xff7a2a),0.6,0,0,0.28,1.2,0,-PI/2); cone.rotation.z=-PI/2; cone.position.x=0.6; var stripe=cy(sock,M(0xffffff),0.55,0,0,0.2,0.2,0,PI/2); ws.add(sock); ag.add(ws); root.userData.sock=sock;
      // 터미널
      var tg=new T.Group(); tg.position.set(AP.tx,0,AP.tz); ag.add(tg); bx(tg,0xf3f1ea,0,1.5,0,8.4,3.0,5.0); bx(tg,0x2a6aa0,0,3.15,0,8.8,0.3,5.4); bx(tg,0xe8453f,0,3.38,0,9.0,0.14,5.6); for(var i=-3;i<=3;i++) bx(tg,EM(0x9adcff,0.35),i*1.12,1.6,-2.52,0.9,1.5,0.06); bx(tg,0x4a3020,0,1.0,-2.53,1.4,2.0,0.08); bx(tg,0xd8d4c8,0,0.15,-3.4,9.4,0.3,1.6);
      plate(tg,'여수공항','YEOSU AIRPORT  ✈','#1f4f8a',5.4,1.1,0,4.2,-2.6,PI); bx(tg,0x2a2a32,0,3.75,-2.5,5.6,1.2,0.12); bx(tg,0xcfcfcf,-2.6,3.6,-2.6,0.1,0.8,0.1); bx(tg,0xcfcfcf,2.6,3.6,-2.6,0.1,0.8,0.1);
      for(i=0;i<5;i++){ bx(tg,0xb7905c,-3.4+i*1.7,0.35,-4.2,1.0,0.5,0.5); }
      COL.box(AP.tx,AP.tz,4.1,2.4);
      // 관제탑
      var tw=new T.Group(); tw.position.set(-47,0,281); ag.add(tw); cy(tw,M(0xe8e4da),0,3.2,0,0.7,6.4); cy(tw,M(0xe8453f),0,6.5,0,0.95,0.3); cy(tw,EM(0x9adcff,0.45),0,7.2,0,1.0,1.1); cy(tw,M(0xe8e4da),0,7.95,0,1.2,0.22); cy(tw,M(0x6a6a72),0,8.5,0,0.05,1.0); var beac=sp(tw,EM(0xff4040,1.0),0,9.05,0,0.14); root.userData.beacon=beac; COL.circle&&COL.circle(-47,281,1.0);
      // 격납고
      var hg=new T.Group(); hg.position.set(-50.5,0,251); ag.add(hg); bx(hg,0x8a9098,0,1.4,0,6.2,2.8,5.0); cy(hg,M(0x7a8088),0,2.8,0,1,1).scale.set(3.1,2.5,2.5); hg.children[hg.children.length-1].rotation.x=PI/2; hg.children[hg.children.length-1].rotation.z=0; bx(hg,0x4a5058,0,1.2,-2.52,4.6,2.4,0.06); plate(hg,'격납고 HANGAR','',  '#8a2a2a',2.8,0.6,0,Math.max(3.2,(window.GH?GH(-50.5,248.4):0)+2.4),-2.6,PI); COL.box(-50.5,251,3.1,2.5);
      // 주기 비행기 + 지상 차량
      var p2=mkPlane(0xd04a3a,0xf6f4ee); p2.position.set(-52.5,0.05,268.4); p2.rotation.y=PI*0.7; ag.add(p2); var p3=mkPlane(0x3a7ad0,0xf6f4ee); p3.position.set(-53.0,0.05,274.5); p3.rotation.y=PI*0.45; ag.add(p3); root.userData.parked=[p2,p3];
      var ft=new T.Group(); ft.position.set(-55.2,0,271); bx(ft,0xe8e8e0,0,0.7,0,1.4,0.9,2.8); cy(ft,M(0xe0e0e0),0,1.2,-0.3,0.55,1.7,PI/2); bx(ft,0xe8453f,0,0.45,1.6,1.3,0.7,0.8); bx(ft,0x2a2a32,0,0.2,0,1.4,0.2,2.6); ft.rotation.y=-0.3; ag.add(ft);
      var bg=new T.Group(); bg.position.set(-52,0,258.5); for(i=0;i<3;i++){ bx(bg,0x6a7a8a,0,0.35,-i*1.1,0.7,0.35,0.9); bx(bg,0xc08a50,0,0.65,-i*1.1,0.5,0.25,0.5); } bx(bg,0xe8a02a,0,0.5,1.0,0.7,0.6,0.9); bg.rotation.y=0.1; ag.add(bg);
      // 탑승구 안내판 + 정류 패드
      signPost(ag,'경비행기 관광','✈ 마을 하늘 한 바퀴 · 약 100초','#1f4f8a',PLANE_STOP.x+2.9,PLANE_STOP.z-1.2,GH(PLANE_STOP.x+2.9,PLANE_STOP.z-1.2));   /* y0=0 이면 산비탈 지면(GH 1.8) 속에 묻힌다 */
      T2.spot({id:'plane',x:PLANE_STOP.x+1.3,z:PLANE_STOP.z-1.6,r:2.4,label:function(){ return canFly()?'✈️ 경비행기 타기 (하늘 관광 약 100초)':'🌧️ 기상 악화로 결항 중'; },act:function(){ if(!canFly()){ toast('🌧️ 기상이 나빠 경비행기가 결항됐어요. 날씨가 좋아지면 다시 오세요!'); return; } board('plane'); }}); padRing(ag,PLANE_STOP.x+1.3,PLANE_STOP.z-1.6,0x4aa8e8,0.1);
      planeVeh=mkPlane(0xf0c040,0xf6f4ee); planeVeh.position.set(PLANE_STOP.x,0.05,PLANE_STOP.z); planeVeh.rotation.y=0; root.add(planeVeh); PL=buildPlanePath();
      RIDE.def('plane',{ambient:false,dur:PL.dur,cam:true,noExit:'✈️ 비행 중에는 내릴 수 없어요. 착륙하면 자동으로 내려요!',label:'✈️',end:{x:PLANE_STOP.x+1.3,z:PLANE_STOP.z-2.6},idle:{x:PLANE_STOP.x,y:0.05,z:PLANE_STOP.z,h:0},
        msgs:[[0.0,'✈️ 이륙 준비! 활주로로 이동해요'],[0.1,'🛫 이륙합니다! 마을이 작아져요'],[0.24,'🌊 오동도·여수 앞바다 위를 날아요'],[0.42,'🏙️ 해안선을 따라 북쪽으로~'],[0.6,'💧 동탄 호수공원이 보여요! 루나쇼 조형물도 반짝여요'],[0.76,'⛰️ 산 정상을 넘어 돌아가요'],[0.9,'🛬 착륙 준비!']],
        pose:function(t){ return planePose(t); },start:function(){ hFilt=0; },done:function(){ T2.stamp('plane'); T2.countRide('plane'); }},planeVeh);
      // 지나가는 여객기(구경)
      airliner=mkAirliner(); airliner.visible=false; root.add(airliner); }catch(e){ console.warn('[transit] airport',e); }
    // ── 버스 ──
    try{ var bg2=new T.Group(); root.add(bg2); var bd=RIDE.DEF; BUSLINES.forEach(function(ln,li){ ln.fr.forEach(function(f,si){ [1,-1].forEach(function(dir){ var off=dir*(li===0?3.4:3.0)+ (dir>0?0:0), q=busAt(ln,f,off+ (dir>0?0.4:-0.4)); if(si===ln.fr.length-1&&dir>0) return; if(si===0&&dir<0) return;
          var lab=ln.name+' · '+ln.names[si]+(dir>0?' → '+ln.names[si+1]:' → '+ln.names[si-1]);
          if(dir>0){ // 정류장 구조물(길 한쪽)
            var gy=GH(q.x,q.z); bx(bg2,0xe8e4da,q.x,gy+0.95,q.z,0.1,1.9,1.7); bx(bg2,ln.col,q.x,gy+2.0,q.z,1.4,0.1,2.0); bx(bg2,EM(0x9adcff,0.3),q.x-0.02,gy+1.1,q.z,0.04,1.2,1.5); bx(bg2,0xb7905c,q.x+0.4,gy+0.45,q.z,0.5,0.1,1.4); plate(bg2,ln.names[si],'🚌 '+ln.name,'#2a6a4a',1.7,0.5,q.x-0.1,gy+2.4,q.z,-PI/2); }
          var px=q.x+(dir>0?1.3:-1.3), pz=q.z+(dir>0?0:0); busStopsPads.push(1);
          T2.spot({id:'bus_'+ln.id+si+(dir>0?'u':'d'),x:px,z:pz,r:2.0,label:'🚌 '+lab,act:function(){ if(RIDE.riding||window.rideOK&&!rideOK()) return;   /* 두 번 누르면 이미 달리는 버스의 노선이 지워진다 */ BUSD.sel={line:ln,from:si,dir:dir,off:off}; board('bus'); }}); }); }); });
      RIDE.def('bus',{ambient:false,dur:30,cam:false,label:'🚌',end:function(){ var s=BUSD.sel; var p=G3.state().P, q=s&&s.endPos||{x:p.px,z:p.pz}; /* 물이나 찻길 위에 내려 주지 않게 가까운 마른 땅으로 */ if(window.ACTCOL&&ACTCOL.landSpot){ var a=ACTCOL.landSpot(q.x,q.z,.4,24); if(a) q={x:a[0],z:a[1]}; } if(T2.pave&&T2.pave(q.x,q.z)===1) for(var r=.8;r<7;r+=.6) for(var i=0;i<16;i++){ var x=q.x+Math.cos(i*.3927)*r, z=q.z+Math.sin(i*.3927)*r; if(T2.pave(x,z)!==1&&(!window.ACTCOL||!ACTCOL.groundOK||ACTCOL.groundOK(x,z,.35))) return {x:x,z:z}; } return q; },noExit:'🚌 달리는 버스에서는 내릴 수 없어요. 다음 정류장에서 자동으로 내려요!',
        prep:function(){ var s=BUSD.sel; if(!s) return false; var ln=s.line, to=s.from+(s.dir>0?1:-1), f0=ln.fr[s.from], f1=ln.fr[to]; var pts=[], n=40; for(var i=0;i<=n;i++){ var f=f0+(f1-f0)*i/n; var q=busAt(ln,f,s.off+(s.dir>0?0.4:-0.4)+(s.dir>0?0:0)); pts.push([q.x,q.z]); } s.pa=T2.mkPath(pts); var qe=busAt(ln,f1,s.off+(s.dir>0?1.7:-1.7)); s.endPos={x:qe.x,z:qe.z}; var sec=s.pa.tot/4.4+6; this.dur=sec; this.msgs=[[0.0,'🚌 '+ln.name+' 출발! 다음은 '+ln.names[to]+'이에요'],[0.5,'🪟 창밖 풍경을 구경해요'],[0.92,'🔔 곧 '+ln.names[to]+' 정류장이에요']]; this.sName=ln.names[to]; },
        pose:function(t){ var s=BUSD.sel; if(!s||!s.pa) return {x:0,z:0,h:0,y:0}; var u=clamp((t-2)/(this.dur-6),0,1), e=u*u*(3-2*u); var q=T2.atS(s.pa,s.pa.tot*e); var q2=T2.atS(s.pa,s.pa.tot*Math.min(1,e+0.02)); var h=s.pa.tot*e>=s.pa.tot-0.1?(this._h||q.h):Math.atan2(q2.x-q.x,q2.z-q.z); this._h=h; return {x:q.x,z:q.z,h:s.dir>0?T2.atS(s.pa,0).h*0+h:h,y:GH(q.x,q.z)+0.05,moving:true,s:0}; },
        done:function(){ T2.stamp('bus'); T2.countRide('bus'); toast('🚏 '+(this.sName||'')+' 정류장에 도착했어요!'); }},(function(){ var b=mkBus(0xf0f0e8); b.visible=false; root.add(b); return b; })());
      RIDE.DEF.bus.hide=true;
      // 달리는 버스(구경)
      [[0,0.1,1],[0,0.9,-1],[1,0.2,1]].forEach(function(c){ var ln=BUSLINES[c[0]], b=mkBus(ln.col), pin=[]; root.add(b); b.traverse(function(q){ if(q!==b) pin.push([q,q.position.clone()]); }); ambBuses.push({pin:pin,m:b,ln:ln,u:c[1],dir:c[2],wait:0,fi:0}); }); }catch(e){ console.warn('[transit] bus',e); }
    // ── 자전거 ──
    try{ var kg=new T.Group(); root.add(kg); var sx=54; var zz=100, lim=0; while(COL.inWater&&COL.inWater(sx,zz)&&lim++<60) sx-=0.5; BK.rent={x:sx-3.2,z:zz-1.5}; var rxq=COL.resolve?COL.resolve(BK.rent.x,BK.rent.z,0.9):[BK.rent.x,BK.rent.z]; BK.rent={x:rxq[0],z:rxq[1]}; var gy=GH(BK.rent.x,BK.rent.z);
      bx(kg,0xf3e7d6,BK.rent.x-1.2,gy+0.8,BK.rent.z,2.6,1.6,1.6); bx(kg,0x2a8a5a,BK.rent.x-1.2,gy+1.7,BK.rent.z,3.0,0.14,2.0); plate(kg,'자전거 대여소','호수공원 · 따릉이 느낌','#2a8a5a',2.4,0.7,BK.rent.x-1.2,gy+1.0,BK.rent.z-0.82,PI); COL.box(BK.rent.x-1.2,BK.rent.z,1.3,0.8);
      for(var i=0;i<5;i++){ var b=mkBike([0xe8453f,0x3fa0e8,0xf0c040,0x5aa66a,0xf5a3c7][i]); b.scale.setScalar(1.0); b.position.set(BK.rent.x+0.5+i*0.62,gy,BK.rent.z+1.6); b.rotation.y=PI/2; kg.add(b); }
      signPost(kg,'호수 자전거','한 바퀴 약 90초','#2a8a5a',BK.rent.x+1.0,BK.rent.z-0.8,gy);
      T2.spot({id:'bike',x:BK.rent.x+1.2,z:BK.rent.z+0.2,r:2.4,label:'🚲 자전거 타기 (호수 둘레길 한 바퀴)',act:function(){ board('bike'); }}); padRing(kg,BK.rent.x+1.2,BK.rent.z+0.2,0x5aa66a,gy);
      BK.path=buildBikePath(); var sp0=5.2; var bveh=mkBike(0x3fa0e8); bveh.visible=false; root.add(bveh); BK.veh=bveh;
      RIDE.def('bike',{ambient:false,hide:true,dur:BK.path.tot/sp0+3,cam:false,label:'🚲',end:{x:BK.rent.x+1.2,z:BK.rent.z-1.2},
        msgs:[[0.05,'🚲 페달을 밟아요! 호수 바람이 시원해요'],[0.3,'🦆 오리 가족이 헤엄치고 있어요'],[0.55,'🌳 호숫가 산책길을 지나요'],[0.85,'🏁 대여소가 보여요']],
        pose:function(t){ var s=Math.min(BK.path.tot,t*sp0), q=T2.atS(BK.path,s), q2=T2.atS(BK.path,Math.min(BK.path.tot,s+0.8)); if(bveh.userData.R){ bveh.userData.wheels.forEach(function(w){ w.rotation.x=s/bveh.userData.R; }); bveh.userData.crank.rotation.x=s*1.9; } else bveh.userData.wheels.forEach(function(w){ w.rotation.x=s/0.34; }); return {x:q.x,z:q.z,h:Math.atan2(q2.x-q.x,q2.z-q.z),y:GH(q.x,q.z)+0.02,roll:Math.sin(t*4)*0.03,moving:true,s:s}; },
        done:function(){ T2.stamp('bike'); T2.countRide('bike'); }},bveh); }catch(e){ console.warn('[transit] bike',e); }
    // ── 짚라인 ──
    try{ var zg=new T.Group(); root.add(zg); var A=ZIP.a, B=ZIP.b, ya=zipY(0), yb=zipY(1);
      /* 탑 기둥은 찻길 밖 풀밭에 세우고 발판을 길 위로 내민다 */ var gx=A.x-1.8, gz=A.z-2.3, gb=GH(gx,gz); bx(zg,0x7a5a38,gx,(gb+ya-.6)/2,gz,0.5,ya-.6-gb,0.5); bx(zg,0x7a5a38,A.x-.5,ya-0.5,A.z-.75,3.4,0.3,3.9); bx(zg,0xe8453f,A.x,ya+1.4,A.z,1.6,0.14,1.6); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(p){ bx(zg,0x6a4a30,A.x+p[0]*1.1,ya+0.4,A.z+p[1]*1.1,0.1,1.7,0.1); });
      bx(zg,0x7a5a38,B.x,GH(B.x,B.z)+1.8,B.z,0.4,3.6,0.4); bx(zg,0x7a5a38,B.x,yb-0.2,B.z,1.8,0.2,1.8); bx(zg,0xe8453f,B.x,GH(B.x,B.z)+0.2,B.z,3.0,0.4,3.0);
      var N=30; for(i=0;i<N;i++){ var u0=i/N, u1=(i+1)/N, x0=A.x+(B.x-A.x)*u0, z0=A.z+(B.z-A.z)*u0, x1=A.x+(B.x-A.x)*u1, z1=A.z+(B.z-A.z)*u1, y0=zipY(u0), y1=zipY(u1); var seg=bx(zg,0x8a8a92,(x0+x1)/2,(y0+y1)/2+0.3,(z0+z1)/2,0.04,0.04,Math.hypot(x1-x0,z1-z0,y1-y0)+0.05); seg.rotation.order='YXZ'; seg.rotation.y=Math.atan2(x1-x0,z1-z0); seg.rotation.x=-Math.atan2(y1-y0,Math.hypot(x1-x0,z1-z0)); }
      plate(zg,'산악 짚라인','ZIP LINE · 정상→계곡','#e8453f',2.2,0.6,A.x-1.2,ya+2.2,A.z-1.25,PI);
      T2.spot({id:'zip',x:A.x-0.4,z:A.z-2.2,r:2.4,label:'🧗 짚라인 타기 (정상에서 계곡까지 슝~)',act:function(){ board('zip'); }}); padRing(zg,A.x-0.4,A.z-2.2,0xe8453f,GH(A.x,A.z-2.2));
      var trol=mkTrolley(); trol.position.set(A.x,ya,A.z); root.add(trol); var Lz=Math.hypot(B.x-A.x,B.z-A.z,yb-ya), dur=Lz/ZIP.sp+4;
      RIDE.def('zip',{ambient:false,dur:dur,cam:true,noExit:'🧗 줄에 매달려 있어요! 도착하면 자동으로 내려요',label:'🧗',end:{x:B.x,z:B.z-2.2},idle:{x:A.x,y:ya,z:A.z,h:Math.atan2(B.x-A.x,B.z-A.z)},
        msgs:[[0.0,'🧗 하나, 둘, 셋! 출발~'],[0.4,'🍃 바람이 시원해요! 아래로 숲이 스쳐가요'],[0.85,'🛑 감속 구간이에요']],
        pose:function(t){ var u=clamp((t-1.6)/(this.dur-3.6),0,1), e=u<0.8?u/0.8*0.85+0:(0.85+ (u-0.8)/0.2*0.15); e=clamp(u<0.85?u*1.0:0.85+(u-0.85)*(1-(u-0.85)/0.3),0,1); e=Math.min(1,e); var x=A.x+(B.x-A.x)*e, z=A.z+(B.z-A.z)*e; return {x:x,z:z,h:Math.atan2(B.x-A.x,B.z-A.z),y:zipY(e)+0.3,roll:Math.sin(t*2)*0.06*(1-e),moving:true,s:0}; },
        done:function(){ T2.stamp('zip'); T2.countRide('zip'); }},trol); }catch(e){ console.warn('[transit] zip',e); }
  },
  update:function(dt,G){
    if(!root) return; dt=Math.min(dt||0.016,0.1); var t=T2.clock(), night=G.night();
    // 활주로등·관제탑 점멸·풍향계
    if(root.userData.rwl){ root.userData.rwl.material.emissiveIntensity=night*(0.5+0.5*Math.sin(t*3)>0.5?1.4:0.9); } if(root.userData.beacon){ root.userData.beacon.material.emissiveIntensity=(Math.sin(t*4)>0?1.2:0.1); } if(root.userData.sock) root.userData.sock.rotation.y=-PI/2+Math.sin(t*0.4)*0.3;
    // 프로펠러
    var pl=planeVeh; if(pl&&pl.userData.prop) pl.userData.prop.rotation.z+=dt*(RIDE.riding&&RIDE.cur&&RIDE.cur.id==='plane'?60:2);
    if(root.userData.parked) root.userData.parked.forEach(function(p){ p.userData.prop.rotation.z+=dt*1.5; });
    // 구경용 여객기: 약 3분마다 상공 통과
    if(airliner){ var cyc=210, u=((t+40)%cyc)/cyc; if(u<0.55){ airliner.visible=true; var f=u/0.55, x=-90+f*180, z=40+f*330; airliner.position.set(x,60+f*3,z); airliner.rotation.y=Math.atan2(180,330); airliner.rotation.x=-0.04; } else airliner.visible=false; }
    // 달리는 버스(구경)
    ambBuses.forEach(function(a){ var ln=a.ln; if(a.pin&&(window.__loadDone||window.__lateGo)&&(!window.GROUNDFIX||GROUNDFIX.done||GROUNDFIX.bad)){ /* 원점에서 조립되는 동안 배치 정리 코드가 소품으로 알고 옮긴 부품을 되돌린다 */ a.pin.forEach(function(q){ q[0].position.copy(q[1]); }); a.pin=null; } if(a.m.userData.tw&&!(a.wait>0)){ a.sp0=((a.sp0||0)+(a.v||0)*dt/.36)%6.2832; a.m.userData.tw.forEach(function(w){ w.rotation.x=a.sp0; }); } if(a.wait>0){ a.wait-=dt; } else { /* 내 차가 앞에 있으면 선다 */ var lim=window.CARSOLID&&a.x!=null?CARSOLID.limit(a.x,a.z,a.h,3.06,1.13):Infinity; if(window.LOOKOUT&&a.x!=null) lim=Math.min(lim,LOOKOUT.shuttle(a,dt,function(d){ var W=1.6*(ln.id==='t'?1:0.9), q=busAt(ln,clamp(a.u+a.dir*d/ln.path.tot,0,1),a.dir>0?-W:W); return {x:q.x,z:q.z,h:q.h+(a.dir>0?0:PI)}; })); if(a.v==null) a.v=5.2; a.v+=Math.max(-8*dt,Math.min(3*dt,Math.min(5.2,lim)-a.v)); a.u+=a.dir*dt*a.v/ln.path.tot; var hit=false; for(var k=0;k<ln.fr.length;k++){ var f=ln.fr[k]; if(Math.abs(a.u-f)<0.004&&a.fi!==k+1){ a.fi=k+1; a.wait=4; hit=true; } } if(!hit&&a.wait<=0){ var ok=false; ln.fr.forEach(function(f){ if(Math.abs(a.u-f)<0.012) ok=true; }); if(!ok) a.fi=0; } if(a.u>ln.fr[ln.fr.length-1]){ a.dir=-1; a.u=ln.fr[ln.fr.length-1]; a.wait=3; } else if(a.u<ln.fr[0]){ a.dir=1; a.u=ln.fr[0]; a.wait=3; } }
      var q=busAt(ln,a.u,a.dir>0?-1.6*(ln.id==='t'?1:0.9):1.6*(ln.id==='t'?1:0.9)); a.m.position.set(q.x,GH(q.x,q.z)+0.05,q.z); a.m.rotation.y=q.h+(a.dir>0?0:PI); a.h=a.m.rotation.y; var by=a.by||0; if(by){ q={x:q.x-Math.cos(a.h)*by,z:q.z+Math.sin(a.h)*by}; a.m.position.x=q.x; a.m.position.z=q.z; } a.x=q.x; a.z=q.z; if(!a.reg&&window.CARSOLID){ a.reg=1; CARSOLID.extra.push(function(){ return a; }); } });
    // 자전거 바퀴 회전(탑승 중 pose에서 처리). 시간 표시용 칩
  }
});
})();
