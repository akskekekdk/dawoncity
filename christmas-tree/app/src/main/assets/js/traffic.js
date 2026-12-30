/* traffic.js — 마을 교통(자동차·자전거·킥보드) + GTA식 충돌/탈취
 *  - 도로(ROADS)와 마을 골목을 따라 NPC 탈것이 오간다.
 *  - 달리는 탈것에 치이면 플레이어가 하늘로 날아가 굴러 떨어진다(잠시 멍하니 누워 있다 일어남).
 *  - 가까이 가면 "뺏기" 칩이 뜬다: 자전거/킥보드는 직접 몰고, 자동차는 기존 CAR 로 넘겨받는다. 탄 채로도 자동차에 치일 수 있다.
 *  전역 TRAFFIC: {riding, hub(dt,joy,P,M3,D3), nearest(x,z), steal(v,P,M3,D3), leave(P,M3,D3)}
 */
(function(){
  if(!window.G3||!window.COL) return;
  var PI=Math.PI;
  function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
  function wrap(a){ while(a>PI)a-=PI*2; while(a<-PI)a+=PI*2; return a; }
  function gy(x,z){ return window.GH?GH(x,z):0; }
  function rnd(){ return Math.random(); }
  function toast(t){ try{ if(window.showToast) showToast(t); }catch(e){} }

  var TR=window.TRAFFIC={ riding:false, cur:null, flying:false, V:[], routes:[] };
  var THREE=null, root=null, ready=false, EJ=[];
  var HIT_SPEED=1.2;
  var TYPES={
    car:{ r:0.95, steal:2.6, verb:'🚗 차 뺏기', park:'🚗 타기', cruise:[5.2,7.4], max:0, k:0.40, A:4, cls:'car' },
    bike:{ r:0.55, steal:2.5, verb:'🚲 자전거 뺏기', park:'🚲 타기', cruise:[2.6,3.4], max:4.8, seat:0.40, turn:3.2, k:0.5, A:6, cls:'small' },
    kick:{ r:0.5, steal:2.5, verb:'🛴 킥보드 뺏기', park:'🛴 타기', cruise:[2.2,3.0], max:4.0, seat:0.16, turn:3.6, k:0.55, A:7, cls:'small' }
  };

  /* ───────── 경로 ───────── */
  function mkRoute(pts,types,w,nl,med){ var cum=[0], L=0, i; for(i=1;i<pts.length;i++){ L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]); cum.push(L); }
    return {pts:pts,cum:cum,L:L,types:types,w:w||3,nl:nl||0,med:med||0}; }
  /* 한 차로짜리 좁은 길에서는 바퀴가 연석을 밟지 않게 안쪽으로 붙는다 */
  function laneOf(rt,type){ if(!rt.nl) return type==='car'?rt.ln||1.0:rt.lb||0.8; var m=rt.med, W=2.9; if(type==='car') return rt.nl===1&&!rt.oneway?Math.min(m+W/2,Math.max(1,rt.w/2-.98)):m+((rnd()*rt.nl)|0)*W+W/2; return Math.min(m+rt.nl*W-0.65,Math.max(.8,rt.w/2-.55)); }
  function posOn(rt,s,dir,lane,out){
    s=clamp(s,0,rt.L); var i=1; while(i<rt.pts.length-1 && rt.cum[i]<s) i++;
    var a=rt.pts[i-1], b=rt.pts[i], seg=rt.cum[i]-rt.cum[i-1]||1, f=(s-rt.cum[i-1])/seg;
    var tx=(b[0]-a[0])/seg*dir, tz=(b[1]-a[1])/seg*dir;
    out.x=a[0]+(b[0]-a[0])*f-tz*lane; out.z=a[1]+(b[1]-a[1])*f+tx*lane; out.h=Math.atan2(tx,tz); return out; }
  /* 비켜 가기: 달리는 줄이 가로등·벽 모서리·연석 끝에 걸리는 자리에서는 그 앞뒤 5m 에 걸쳐 부드럽게 옆으로 비킨다(자전거·킥보드는 주로 안쪽으로).
     길마다 32m 토막으로 처음 지날 때 한 번만 재어 둔다. 길을 다시 맞추면(refit) 새로 잰다. */
  var DGV=1, DGO={x:0,z:0,h:0}, DGC=32, DGB=5;
  function dodge(rt,s,dir,lane,type){ if(!rt||rt.isUT||!window.COL||!(rt.L>0)) return 0; if(rt.dgv!==DGV){ rt.dgv=DGV; rt.dg={}; }
    var car=type==='car'?1:0, key=(car*2+(dir>0?1:0))+'_'+Math.round(lane*20), tb=rt.dg[key]||(rt.dg[key]=[]); s=clamp(s,0,rt.L); var c=(s/DGC)|0, t=tb[c]; if(t===undefined) t=tb[c]=dodgeMake(rt,c*DGC,dir,lane,car); if(!t) return 0;
    var k=s-c*DGC, i=k|0; return t[i]+(t[i+1]-t[i])*(k-i); }
  function dodgeMake(rt,s0,dir,lane,car){ var raw=[], any=false, k, j, r=car?.72:.46, C=car?[-.15,.15,-.3,.3,-.45,.45,-.6]:[-.2,.2,-.4,.4,-.6,-.8,-1,-1.2,-1.4];
    function hit(s,d){ posOn(rt,s,dir,lane+d,DGO); if(COL.inWater(DGO.x,DGO.z)) return 9; var q=COL.resolve(DGO.x,DGO.z,r); return Math.abs(q[0]-DGO.x)+Math.abs(q[1]-DGO.z); }
    for(k=-DGB;k<=DGC+DGB;k++){ var s=s0+k, v=0; if(s>=0&&s<=rt.L){ var h0=hit(s,0); if(h0>.06){ var bd=0, bh=h0; for(j=0;j<C.length;j++){ if(lane+C[j]<(car?.85:.45)) continue; var h=hit(s,C[j]); if(h<bh-.05){ bh=h; bd=C[j]; if(h<=.06) break; } } v=bd; if(v) any=true; } } raw.push(v); }
    if(!any) return null; var out=[]; for(k=0;k<=DGC;k++){ var b=0; for(j=-DGB;j<=DGB;j++){ var w=raw[k+DGB+j]; if(!w) continue; var aj=Math.abs(j), f=aj<=1?1:.5+.5*Math.cos((aj-1)/DGB*PI); w*=f; if(Math.abs(w)>Math.abs(b)) b=w; } out.push(b); } return out; }
  function posV(v,s,out){ return posOn(v.route,s,v.dir,v.lane+dodge(v.route,s,v.dir,v.lane,v.type)+(v.by||0),out); }
  /* 앞을 보는 눈(lookout.js)이 쓰는 '내 차로를 따라 d 미터 앞' */ var LKV=null, LKO={x:0,z:0,h:0}; function atV(d){ var v=LKV, s=v.s+v.dir*d; if(s<0||s>v.route.L) return null; return posOn(v.route,s,v.dir,v.lane+dodge(v.route,s,v.dir,v.lane,v.type),LKO); }
  TR.dodge=dodge; TR.dodgeReset=function(){ DGV++; };

  function buildRoutes(){
    var R=TR.routes, i, k;
    (window.ROADS||[]).forEach(function(r){ R.push(mkRoute(r.pts,['car','car','bike','kick'],r.w)); });
    (window.ROADS2||[]).forEach(function(r){ var rt=mkRoute(r.pts,['car','car','car','bike','kick'],r.w,r.nl,r.med); rt.grid=true; R.push(rt); });
    // 마을 골목(도로가 없는 중심부): 막힌 구간(건물·물)을 잘라 내고 남은 직선 구간만 자전거/킥보드용으로 사용
    var cand=[]; for(i=-3;i<=3;i++){ cand.push([[-60,4+i*5.5],[60,4+i*5.5]]); }
    for(i=-5;i<=5;i++){ cand.push([[i*11,-14],[i*11,150]]); }
    cand.forEach(function(c){
      var a=c[0], b=c[1], L=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.ceil(L/1.5), run=null;
      function flush(){ if(run && run.length>=8){ var p=[run[0],run[run.length-1]]; var ar=mkRoute(p,['bike','kick','bike'],2); ar.alley=true; R.push(ar); } run=null; }
      for(k=0;k<=n;k++){ var f=k/n, x=a[0]+(b[0]-a[0])*f, z=a[1]+(b[1]-a[1])*f, ok=true;
        var q=COL.resolve(x,z,0.9); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.04) ok=false;
        if(ok && COL.inWater(x,z)) ok=false; if(ok && Math.abs(gy(x,z)-gy(x+1,z))>0.35) ok=false;
        if(ok){ (run||(run=[])).push([x,z]); } else flush(); }
      flush(); });
  }

  /* 모든 모듈(명품가·랜드마크 등)이 지은 뒤 첫 프레임에: 건물·모형에 막히는 구간을 잘라 낸다 → NPC 탈것이 통과하지 못함 */
  function blockedAt(x,z,rad){ var q=COL.resolve(x,z,rad); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.06 || COL.inWater(x,z); }
  function subRoute(rt,s0,s1){ var o={x:0,z:0,h:0}, pts=[], i; posOn(rt,s0,1,0,o); pts.push([o.x,o.z]); for(i=1;i<rt.pts.length-1;i++) if(rt.cum[i]>s0+0.5&&rt.cum[i]<s1-0.5) pts.push(rt.pts[i]); posOn(rt,s1,1,0,o); pts.push([o.x,o.z]); var sr=mkRoute(pts,rt.types,rt.w,rt.nl,rt.med); sr.grid=rt.grid; return sr; }
  function sanitizeRoutes(){
    var out=[], o={x:0,z:0,h:0};
    TR.routes.forEach(function(rt){ if(rt.alley){ out.push(rt); return; }
      var rad=rt.types.indexOf('car')>=0?0.8:0.45, lane=rt.nl?(rt.med+(rt.nl-0.5)*2.9):(rt.types.indexOf('car')>=0?1.0:0.8), run=null, runs=[], s, step=0.8;
      for(s=0;s<=rt.L+0.01;s+=step){ var ok=true; for(var d=-1;d<=1&&ok;d+=2){ posOn(rt,s,1,d*lane,o); if(blockedAt(o.x,o.z,rad)) ok=false; }
        if(ok){ if(!run) run=[s,s]; else run[1]=s; } else { if(run) runs.push(run); run=null; } }
      if(run) runs.push(run);
      if(runs.length===1&&runs[0][0]<=0.01&&runs[0][1]>=rt.L-step){ out.push(rt); return; }
      runs.forEach(function(r){ if(r[1]-r[0]>=14) out.push(subRoute(rt,r[0],r[1])); }); });
    TR.routes=out; }

  /* ───────── 모델 ───────── */
  var mats={};
  function M(c,o){ var k=c+(o&&o.e?'e':''); return mats[k]||(mats[k]=G3.mat(c,o||{roughness:0.7})); }
  function bx(g,w,h,d,c,x,y,z){ var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M(c)); m.position.set(x,y,z); g.add(m); return m; }
  function cy(g,rt,rb,h,c,x,y,z,rx,rz){ var m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,12),M(c)); m.position.set(x,y,z); m.rotation.x=rx||0; m.rotation.z=rz||0; g.add(m); return m; }
  function wheel(g,r,x,y,z,tire){ var w=new THREE.Group(); w.position.set(x,y,z); var t=new THREE.Mesh(new THREE.TorusGeometry(r,tire||0.035,6,16),M(0x2a2a2e)); t.rotation.y=PI/2; w.add(t);
    var s=new THREE.Mesh(new THREE.BoxGeometry(0.02,r*1.8,0.02),M(0xcfcfc8)); w.add(s); g.add(w); return w; }
  function rider(g,shirt,y){ var r=new THREE.Group(); r.position.y=y; var t=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.15,0.36,10),M(shirt)); t.position.y=0.3; r.add(t);
    var h=new THREE.Mesh(new THREE.SphereGeometry(0.15,12,10),M(0xf2c9a6)); h.position.y=0.62; r.add(h);
    var cap=new THREE.Mesh(new THREE.SphereGeometry(0.16,12,8,0,PI*2,0,PI/2),M(shirt===0xe8584a?0x2a3a5a:0xe8584a)); cap.position.y=0.65; r.add(cap);
    [-1,1].forEach(function(d){ var a=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.06,0.34),M(shirt)); a.position.set(d*0.17,0.38,0.17); r.add(a);
      var l=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.34,0.07),M(0x3a4a6a)); l.position.set(d*0.08,0.0,0.06); r.add(l); });
    g.add(r); return r; }
  var HEAD=null;
  var CARCOL=[0xe8584a,0x4a8ae8,0xf0c040,0x6ac07a,0xf4f0e8,0x8a6ac8,0xe88a3a];
  function mkVehicle(type){
    var g=new THREE.Group(), o={g:g,wheels:[],rider:null};
    if(type==='car'&&window.CARMODEL){ var CK=CARMODEL.kinds, CC=CARMODEL.colors, cm=null; try{ cm=CARMODEL.make(CK[(rnd()*CK.length)|0],CC[(rnd()*CC.length)|0]); }catch(e){ console.warn('[traffic] carmodel',e); } if(cm){ cm.g.rotation.order='YXZ'; root.add(cm.g); return cm; } }
    if(type==='car'){ var c=CARCOL[(rnd()*CARCOL.length)|0];
      bx(g,1.3,0.42,2.2,c,0,0.46,0); bx(g,1.1,0.42,1.1,c,0,0.86,-0.1); bx(g,1.0,0.3,0.96,0xb9dcec,0,0.88,-0.1);
      bx(g,1.12,0.05,0.2,0x3a3a40,0,0.3,1.12); bx(g,1.12,0.05,0.2,0x3a3a40,0,0.3,-1.12);
      [-0.42,0.42].forEach(function(hx){ var hl=bx(g,0.22,0.1,0.05,0xfff0b0,hx,0.52,1.12); hl.material=HEAD; o.heads=true; });
      bx(g,0.22,0.1,0.05,0xd8453a,-0.42,0.52,-1.12); bx(g,0.22,0.1,0.05,0xd8453a,0.42,0.52,-1.12);
      [[-0.66,0.7],[0.66,0.7],[-0.66,-0.7],[0.66,-0.7]].forEach(function(p){ var w=new THREE.Mesh(new THREE.CylinderGeometry(0.27,0.27,0.2,14),M(0x2a2a2e)); w.rotation.z=PI/2; var pv=new THREE.Group(); pv.position.set(p[0],0.27,p[1]); pv.add(w); g.add(pv); o.wheels.push(pv); });
      o.rider=null; }
    else if(window.RIDEMODEL){ var bc=[0xc8443a,0x3a6ab0,0x2f7a5a,0x33363c,0xd8c8a8,0x7a9ab8][(rnd()*6)|0], rm=type==='bike'?RIDEMODEL.bike(bc):RIDEMODEL.kick(bc); o.g=rm; o.wheels=rm.userData.wheels; o.R=rm.userData.R; o.crank=rm.userData.crank; o.rider=RIDEMODEL.rider(type==='bike'?'bike':'kick',[0xc8584a,0x4a78b8,0xd8b050,0x5a9a6a,0x7a68a8,0x4a4e58][(rnd()*6)|0],(rnd()*4)|0); rm.userData.tilt.add(o.rider); root.add(rm); return o; }
    else if(type==='bike'){ var sc=[0xe8584a,0x4a8ae8,0xf0c040,0x6ac07a][(rnd()*4)|0];
      o.wheels.push(wheel(g,0.3,0,0.32,0.45), wheel(g,0.3,0,0.32,-0.45));
      bx(g,0.05,0.05,0.9,sc,0,0.5,0); bx(g,0.05,0.4,0.05,sc,0,0.5,0.34).rotation.x=-0.3; bx(g,0.4,0.04,0.04,0x2a2a2e,0,0.78,0.42); bx(g,0.14,0.04,0.2,0x4a3a2a,0,0.66,-0.3);
      o.rider=rider(g,[0xe8584a,0x4a8ae8,0xf0c040,0x6ac07a,0x8a6ac8][(rnd()*5)|0],0.42); o.rider.position.z=-0.18; }
    else { var kc=[0xff6a8a,0x6ac8ff,0xffd84a][(rnd()*3)|0];
      bx(g,0.22,0.05,0.7,kc,0,0.13,-0.05); bx(g,0.03,0.78,0.03,0x8a8a92,0,0.5,0.34); bx(g,0.34,0.03,0.03,0x2a2a2e,0,0.9,0.34);
      o.wheels.push(wheel(g,0.1,0,0.1,0.42,0.03), wheel(g,0.1,0,0.1,-0.34,0.03));
      o.rider=rider(g,[0xe8584a,0x4a8ae8,0xf0c040,0x6ac07a,0x8a6ac8][(rnd()*5)|0],0.14); o.rider.position.z=-0.05; }
    var sh=new THREE.Mesh(new THREE.CircleGeometry(type==='car'?1.0:0.5,14),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.22,depthWrite:false})); sh.rotation.x=-PI/2; sh.position.y=0.03; g.add(sh);
    root.add(g); return o; }

  /* ───────── 탈것 목록 ───────── */
  function addVehicle(type,rt,s,dir){
    var o=mkVehicle(type), cr=TYPES[type].cruise, v={type:type,route:rt,s:s,dir:dir,speed:0,v0:cr[0]+rnd()*(cr[1]-cr[0]),lane:laneOf(rt,type),
      x:0,z:0,h:0,mesh:o,stopT:0,taken:false,respawnT:0,parked:false,spin:0,ph:rnd()*6};
    TR.V.push(v); return v; }
  var GRIDV=0, GRIDMAX=110;
  // 막다른 끝의 U턴 구간 안에서 그 끝으로 향하는 채로 생기면 반대로 돌려 세운다(보이지 않을 때만 쓰는 배치 보정)
  function fixSpawn(v){ var rt=v.route, n=0; if(!rt||!window.UTURN) return;
    while(n++<40&&(inZone(v.route,v.s,v.dir,v.type))){ v.dir=-v.dir; if(!inZone(v.route,v.s,v.dir,v.type)) break;
      var r2=randRoute(v.type); if(r2.types.indexOf(v.type)<0||r2.L<10) continue; v.route=r2; v.s=rnd()*r2.L; v.dir=rnd()<0.5?1:-1; v.lane=laneOf(r2,v.type); } }
  function seed(){
    var R=TR.routes; R.forEach(function(rt){
      var nCar=0,nBike=0; rt.types.forEach(function(t){ if(t==='car') nCar++; else nBike++; });
      var n=Math.max(1,Math.min(5,Math.round(rt.L/(rt.types.indexOf('car')>=0?55:45)))); if(rt.grid){ n=Math.min(2,Math.round(rt.L/140)); if(GRIDV>=GRIDMAX) n=0; GRIDV+=n; }
      for(var i=0;i<n;i++){ var t=rt.types[(rnd()*rt.types.length)|0], vv=addVehicle(t,rt,rnd()*rt.L,rnd()<0.5?1:-1); fixSpawn(vv); }
    }); }
  // 길이에 비례해 도로를 고른다(짧은 골목에 몰리지 않게)
  var RWT={};
  function randRoute(type){ var t=RWT[type]; if(!t||t.n!==TR.routes.length){ var cum=[], L=0; TR.routes.forEach(function(r){ if(r.types.indexOf(type)>=0&&r.L>=10) L+=r.L; cum.push(L); }); t=RWT[type]={n:TR.routes.length,cum:cum,L:L}; }
    var x=rnd()*t.L, lo=0, hi=t.cum.length-1; while(lo<hi){ var m=(lo+hi)>>1; if(t.cum[m]<x) lo=m+1; else hi=m; } return TR.routes[lo]; }
  function respawn(v,again){ var P=G3.state().P, tries=0, o={};
    do{ v.route=randRoute(v.type); if(v.route.types.indexOf(v.type)<0){ tries++; if(tries<40) continue; }
      v.s=rnd()*v.route.L; v.dir=rnd()<0.5?1:-1; posOn(v.route,v.s,v.dir,0,o); tries++; }while(((Math.hypot(o.x-P.px,o.z-P.pz)<30||COL.inWater(o.x,o.z)) && tries<30) || (v.route.types.indexOf(v.type)<0 && tries<40));
    v.lane=laneOf(v.route,v.type); fixSpawn(v);
    /* 실제 달릴 차로 자리가 물이면 다시 고르고, 옮긴 좌표는 바로 반영한다(옛 물가 자리에 한 프레임 남지 않게) */
    posV(v,v.s,o); if(COL.inWater(o.x,o.z)&&(again=again||0)<8){ respawn(v,again+1); return; } v.x=o.x; v.z=o.z; v.h=o.h;
    v._init=0; v.yaw=0; v.fl=null; v.ut=false; v.utRet=null; v.lastLink=null; v.taken=false; v.ridden=false; v.hiddenCar=false; v.parked=false; v.want=null; v.speed=0; v.stopT=0; if(v.mesh.rider) v.mesh.rider.visible=true; v.mesh.g.visible=true; }

  /* ───────── 매 프레임(시각) ───────── */
  function stepEj(dt){
    for(var i=EJ.length-1;i>=0;i--){ var e=EJ[i]; e.t+=dt;
      if(e.t<0.7){ e.vy-=14*dt; e.m.position.x+=e.vx*dt; e.m.position.z+=e.vz*dt; e.m.position.y=Math.max(e.y0,e.m.position.y+e.vy*dt); e.m.rotation.x+=dt*9; }
      else { e.m.rotation.x*=0.8; e.m.position.y=e.y0; e.m.position.x+=e.rx*dt*2.4; e.m.position.z+=e.rz*dt*2.4; }
      if(e.t>4.5){ root.remove(e.m); EJ.splice(i,1); } } }
  function eject(v){ var r=v.mesh.rider, m=new THREE.Group(), y0=gy(v.x,v.z);
    if(r){ r.visible=false; }
    var shirt=[0xe8584a,0x4a8ae8,0xf0c040,0x6ac07a][(rnd()*4)|0];
    var t=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.15,0.4,10),M(shirt)); t.position.y=0.4; m.add(t);
    var h=new THREE.Mesh(new THREE.SphereGeometry(0.16,12,10),M(0xf2c9a6)); h.position.y=0.76; m.add(h);
    [-1,1].forEach(function(d){ var l=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.32,0.08),M(0x3a4a6a)); l.position.set(d*0.08,0.1,0); m.add(l); });
    m.position.set(v.x+Math.cos(v.h)*0.9,y0+0.4,v.z-Math.sin(v.h)*0.9); root.add(m);
    var a=v.h+PI/2*(rnd()<0.5?1:-1); EJ.push({m:m,t:0,vx:Math.sin(a)*3,vz:Math.cos(a)*3,vy:4.2,y0:y0,rx:Math.sin(a+0.5),rz:Math.cos(a+0.5)}); }


  /* ───────── 교차로 연결 + 연속 주행(순간이동 없는 방향 전환) ───────── */
  var JH={}, JS=3;
  function buildLinks(){ var R=TR.routes, i, o={x:0,z:0,h:0}; JH={};
    for(i=0;i<R.length;i++){ var rt=R[i]; rt.links=[]; for(var s=0;s<=rt.L+0.01;s+=JS){ posOn(rt,s,1,0,o); var key=Math.floor(o.x/6)+','+Math.floor(o.z/6); (JH[key]||(JH[key]=[])).push([o.x,o.z,i,s]); } }
    for(i=0;i<R.length;i++){ var rt2=R[i], last={}; for(var s2=0;s2<=rt2.L+0.01;s2+=JS){ posOn(rt2,s2,1,0,o); var cx=Math.floor(o.x/6), cz=Math.floor(o.z/6);
        for(var a=-1;a<=1;a++) for(var b=-1;b<=1;b++){ var l=JH[(cx+a)+','+(cz+b)]; if(!l) continue; for(var k=0;k<l.length;k++){ var q=l[k]; if(q[2]===i) continue; if(Math.hypot(o.x-q[0],o.z-q[1])<3.2){ var lk=last[q[2]]; if(lk!==undefined&&Math.abs(lk-s2)<9) continue; last[q[2]]=s2; rt2.links.push({s:s2,rt:R[q[2]],s2:q[3]}); } } } } } }
  /* 충돌이 다 놓인 뒤(solidfill): 골목 자전거길은 난간·말뚝에 안 걸리는 구간과 폭으로 다시 자르고, 옛 두 갈래 길은 가장자리 말뚝에 안 닿게 차로를 안쪽으로 당긴다 */
  /* 그려진 찻길인데 데이터에서 빠진 구간 되살리기: 배치 도중 길 위에 잠깐 있던 물건 때문에 '막힌 길'로 빠진 진입로·도로가 있다(그 물건은 나중에 치워진다).
     충돌이 다 놓인 뒤 차 폭이 지나가고, 이미 있는 길과 이어지는 구간만 길로 넣는다. 안내·택시·마을 차가 지름길을 쓸 수 있게 된다. */
  TR.regain=function(){ var H={}, C=4, add=[], o={x:0,z:0,h:0}, src=[]; function put(rt){ for(var s=0;s<=rt.L;s+=1){ posOn(rt,s,1,0,o); var k=Math.floor(o.x/C)+','+Math.floor(o.z/C); (H[k]||(H[k]=[])).push(o.x,o.z); } }
    TR.routes.forEach(function(rt){ if(!rt.dead&&rt.types.indexOf('car')>=0) put(rt); });
    function cov(x,z,r){ var cx=Math.floor(x/C), cz=Math.floor(z/C), a, b, l, i; for(a=-1;a<=1;a++) for(b=-1;b<=1;b++){ l=H[(cx+a)+','+(cz+b)]; if(l) for(i=0;i<l.length;i+=2) if(Math.hypot(l[i]-x,l[i+1]-z)<r) return true; } return false; }
    ((window.LAYOUT&&LAYOUT.spurs)||[]).forEach(function(q){ if(!q.hidden&&!q.adj&&q.pts&&q.pts.length>2) src.push([q.pts,q.w||4.8,q.cn?0:6]); }); (window.ROADS||[]).concat(window.ROADS2||[]).forEach(function(q){ if(q.pts&&q.pts.length>2&&!q.nl) src.push([q.pts,q.w,0]); });
    src.forEach(function(q){ var rt=mkRoute(q[0],['car','car','car','bike','kick'],q[1]), run=null, s; rt.grid=true;
      function end(){ var r=run; run=null; if(!r||r.u0==null||r.n*.8<8) return; var a=Math.max(r.a,r.u0-5), b=Math.min(r.b,r.u1+5), A={}, B={}; if(b-a<10) return; posOn(rt,a,1,0,A); posOn(rt,b,1,0,B); if(!cov(A.x,A.z,2.6)||!cov(B.x,B.z,2.6)) return; /* 양 끝이 다 이어져야 지름길이 된다 */ var sr=subRoute(rt,a,b); sr.grid=true; sr.back=true; add.push(sr); put(sr); }
      for(s=q[2];s<=rt.L+.01;s+=.8){ var ok=true, d; for(d=-1;d<=1&&ok;d+=2){ posOn(rt,s,1,d*1.0,o); if(blockedAt(o.x,o.z,.75)) ok=false; } if(!ok){ end(); continue; } if(!run) run={a:s,b:s,u0:null,u1:0,n:0}; run.b=s; posOn(rt,s,1,0,o); if(!cov(o.x,o.z,3.6)){ if(run.u0==null) run.u0=s; run.u1=s; run.n++; } } end(); });
    add.forEach(function(r){ TR.routes.push(r); }); return add; };
  /* 배치가 끝난 뒤 붙는 동네(성수동)의 길. 버스 노선 지문(BUS.sig)에는 넣지 않는다 */ TR.addRoads=function(L){ L.forEach(function(r){ var rt=mkRoute(r.pts,r.w<5.5?['car','bike','kick']:['car','car','car','bike','kick'],r.w,r.nl||1,r.med||0); rt.grid=true; rt.ext=true; TR.routes.push(rt); }); RG=null; RWT={}; if(L.length) buildLinks(); };
  TR.refit=function(){ var o={x:0,z:0,h:0}, st=TR.fit={cut:0,off:0,narrow:0}; st.back=TR.regain().length; function hit(rt,s,d,ln,r){ posOn(rt,s,d,ln,o); var q=COL.resolve(o.x,o.z,r); return Math.abs(q[0]-o.x)+Math.abs(q[1]-o.z)>.06; }
    TR.routes.forEach(function(rt){ if(rt.nl||rt.isUT) return; var L=[1,.8,.65,.5], best=null, i, s;
      if(!rt.alley){ if(rt.types.indexOf('car')<0) return; for(i=0;i<L.length;i++){ var n=0; for(s=2;s<rt.L-2;s+=.7){ if(hit(rt,s,1,L[i],.62)) n++; if(hit(rt,s,-1,L[i],.62)) n++; } if(!best||n<best[0]) best=[n,L[i]]; if(!n) break; } if(best[1]<1){ rt.ln=best[1]; rt.lb=Math.min(.8,best[1]); st.narrow++; } return; }
      /* 아무것도 깔리지 않은 옛 골목은 잔디밭일 뿐이라 차가 다니지 않는다 */ if(window.T2&&T2.pave){ var gn=0, gt=0; for(s=0;s<=rt.L;s+=1){ posOn(rt,s,1,0,o); gt++; if(!T2.pave(o.x,o.z)) gn++; } if(gn>gt*.4){ rt.types=[]; rt.dead=true; st.off++; return; } }
      [.8,.6,.4,.25].forEach(function(l){ var a=null; for(s=0;s<=rt.L+.49;s+=.5){ var bad=s>rt.L||hit(rt,s,1,l,.36)||hit(rt,s,-1,l,.36); if(!bad){ if(a==null) a=s; } else if(a!=null){ var len=s-.5-a, sc=len*(.7+l*.375); if(len>=10&&(!best||sc>best[0])) best=[sc,l,a,s-.5]; a=null; } } });
      if(!best){ rt.types=[]; rt.dead=true; st.off++; return; } if(best[2]<=0&&best[3]>=rt.L-.5){ rt.lb=best[1]; return; }
      var A={}, B={}; posOn(rt,best[2],1,0,A); posOn(rt,best[3],1,0,B); rt.pts=[[A.x,A.z],[B.x,B.z]]; rt.L=Math.hypot(B.x-A.x,B.z-A.z); rt.cum=[0,rt.L]; rt.lb=best[1]; rt.moved=true; st.cut++; });
    DGV++; buildLinks(); TR.routes.forEach(function(rt){ rt._eq=null; }); RG=null; RWT={}; TR.V.forEach(function(v){ var rt=v.utRet?v.utRet.rt:v.route; if(!rt||v.taken||v.ridden||v.parked) return; if(rt.dead||rt.moved) respawn(v); else if(!rt.nl&&!v.route.isUT) v.lane=laneOf(rt,v.type); v.lastLink=null; v.fl=null; }); };
  function linkLand(v,lk,pref){ // 연결 lk 로 옮겨 탈 때 갈 방향(+1/-1) 후보. 끝에 너무 붙은 쪽은 제외, 급한 반전(뒤로 돌기)은 허용하지 않는다.
    var rt2=lk.rt, o={x:0,z:0,h:0}, t1=Math.sin(v.h), t2=Math.cos(v.h); posOn(rt2,lk.s2,1,0,o); var dot=Math.sin(o.h)*t1+Math.cos(o.h)*t2;
    function okEnd(d){ return !((d>0&&lk.s2>rt2.L-3)||(d<0&&lk.s2<3)); }
    function okZone(d){ return !inZone(rt2,lk.s2,d,v.type); }
    var c=[]; if(Math.abs(dot)<0.55){ if(okEnd(1)&&okZone(1)) c.push(1); if(okEnd(-1)&&okZone(-1)) c.push(-1); }
    else { var d0=dot>0?1:-1; if(okEnd(d0)&&okZone(d0)) c.push(d0); }
    if(!c.length) return 0; return pref?c[0]:c[(rnd()*c.length)|0]; }
  /* 꺾기 전에 그 길로 들어서는 움직임을 미리 돌려 본다: 아스팔트 밖을 밟는 만큼을 센다(0 이면 깨끗하게 돈다) */
  var TO={x:0,z:0,h:0};
  function trial(v,rt,s,dir,lane,lim){ var F=window.T2&&T2.pave, G=window.SOLIDFILL&&SOLIDFILL.done; if(!F||!G) return 0;
    var ty=TYPES[v.type], car=v.type==='car', x=v.x, z=v.z, h=v.h, yw=v.yaw||0, sp=Math.max(1.6,v.speed), dt=.1, n=0, ok=0, hw=car?.6:.15, sh, ch, on0=F(x,z)===1;
    for(var i=0;i<110;i++){ var Ld=clamp(1.6+sp*.45,i<20?1.5:2.2,car?5:3.4); posOn(rt,clamp(s+dir*Ld,0,rt.L),dir,lane,TO); var dx=TO.x-x, dz=TO.z-z, D=Math.max(1.5,Math.hypot(dx,dz)), ad=angd(Math.atan2(dx,dz),h);
      var wm=Math.min(sp*ty.k,car?1.35:1.6), wd=clamp(sp*2*Math.sin(clamp(ad,-1.5,1.5))/D,-wm,wm); yw+=clamp(wd-yw,-ty.A*dt,ty.A*dt); h+=yw*dt; sh=Math.sin(h); ch=Math.cos(h);
      sp+=(v.v0*(1-Math.min(.7,Math.abs(ad)))-sp)*Math.min(1,dt*(3.2)); sp=Math.max(.6,sp); x+=sh*sp*dt; z+=ch*sp*dt;
      posOn(rt,s,dir,lane,TO); var off=Math.hypot(x-TO.x,z-TO.z); s+=dir*sp*dt*(off>5+Math.abs(lane)*2?.2:1)*Math.max(.35,Math.cos(Math.min(1.2,Math.abs(ad)))); s=clamp(s,0,rt.L);
      if(Math.abs(ad)<1){ posOn(rt,s,dir,lane,TO); s=clamp(s+dir*clamp((x-TO.x)*Math.sin(TO.h)+(z-TO.z)*Math.cos(TO.h),-6,6)*Math.min(1,dt*3),0,rt.L); }
      if(F(x+ch*hw,z-sh*hw)!==1) n++; if(F(x-ch*hw,z+sh*hw)!==1) n++; if(n>(lim||24)) return n;
      if(off<.9&&Math.abs(ad)<.25){ if(++ok>4) break; } else ok=0; if(dir*(( dir>0?rt.L:0)-s)<1.5) break; }
    return n; }
  /* 이 끝에서 옆길로 깨끗하게 이어 갈 수 있는가(한 번 재고 적어 둔다). 못 잇는 끝은 막다른 끝처럼 다룬다 */
  var EO={x:0,z:0,h:0}, FV={yaw:0};
  function endClean(rt,e,type){ if(!window.SOLIDFILL||!SOLIDFILL.done||rt.isUT) return true; var K=rt._eq||(rt._eq={}), key=e+(type==='car'?'c':'s'); if(K[key]!=null) return K[key]; var L=rt.links||[], dir=e?1:-1, Lend=e?rt.L:0, D=[7,4.5,2], ln=laneOf(rt,type), c=TYPES[type].cruise; K[key]=false;
    FV.type=type; FV.route=rt; FV.dir=dir; FV.lane=ln; FV.v0=(c[0]+c[1])/2; FV.speed=type==='car'?2.4:1.7;
    for(var i=0;i<L.length;i++){ var lk=L[i]; if(Math.abs(lk.s-Lend)>6||lk.rt.types.indexOf(type)<0) continue; for(var k=0;k<D.length;k++){ if(rt.L<D[k]) continue; posOn(rt,Lend-dir*D[k],dir,ln,EO); FV.x=EO.x; FV.z=EO.z; FV.h=EO.h; var t1=Math.sin(EO.h), t2=Math.cos(EO.h); posOn(lk.rt,lk.s2,1,0,EO); var dot=Math.sin(EO.h)*t1+Math.cos(EO.h)*t2;
      for(var d=-1;d<=1;d+=2){ if(Math.abs(dot)>=.55&&d!==(dot>0?1:-1)) continue; if((d>0&&lk.s2>lk.rt.L-3)||(d<0&&lk.s2<3)) continue; if(trial(FV,lk.rt,lk.s2,d,laneOf(lk.rt,type),2)<=2) return K[key]=true; } } }
    return false; }
  function takeLink(v,lk,any){ var dir2=linkLand(v,lk,false); if(!dir2) return false; var rt2=lk.rt, ln=laneOf(rt2,v.type), m=any?0:trial(v,rt2,lk.s2,dir2,ln);
    if(m>2){ var d2=linkLand(v,lk,true), l2=laneOf(rt2,v.type); if((d2&&d2!==dir2||l2!==ln)&&trial(v,rt2,lk.s2,d2||dir2,l2)<=2){ dir2=d2||dir2; ln=l2; } else return false; }
    v.route=rt2; v.s=lk.s2; v.dir=dir2; v.lane=ln; v.cool=2.0; v.lastLink=null; v.fl=null; return true; }
  /* 끝에서 이어 갈 길들 가운데 가장 깨끗하게 돌 수 있는 것 */
  function endLink(v,s0,span,lim){ var L=v.route.links||[], b=null, i, d, k; for(i=0;i<L.length;i++){ var lk=L[i]; if(Math.abs(lk.s-s0)>span||lk.rt.types.indexOf(v.type)<0) continue; for(k=0;k<2;k++){ d=linkLand(v,lk,k===0); if(!d) break; var ln=laneOf(lk.rt,v.type), m=trial(v,lk.rt,lk.s2,d,ln)+rnd()*.9; if(!b||m<b[0]) b=[m,lk,d,ln]; } }
    if(!b||b[0]>=lim) return false; v.route=b[1].rt; v.s=b[1].s2; v.dir=b[2]; v.lane=b[3]; v.cool=2.0; v.lastLink=null; v.fl=null; return true; }
  function pickLink(v,s0,span){ var L=v.route.links||[], c=[]; for(var i=0;i<L.length;i++){ var lk=L[i]; if(Math.abs(lk.s-s0)<=span&&lk.rt.types.indexOf(v.type)>=0&&linkLand(v,lk,true)) c.push(lk); } return c.length?c[(rnd()*c.length)|0]:null; }
  function angd(a,b){ var d=a-b; while(d>PI) d-=PI*2; while(d<-PI) d+=PI*2; return d; }

  /* ───────── U턴(막다른 길·끝) — 지정된 U턴 곡선에서만 돈다 ───────── */
  function UTm(){ return window.UTURN; }
  function curveFor(rt,e,v){ var U=UTm(); if(!U||rt.isUT) return null; return U.get(rt,e,v.lane,TYPES[v.type].cls); }
  // (rt,s) 가 dir 쪽 끝의 U턴 구간 안(곡선 시작점 s0 를 이미 지남)이고 그 끝이 막힌 끝이면 true
  function inZone(rt,s,dir,type){ var U=UTm(); if(!U||rt.isUT) return false; var e=dir>0?1:0; if(U.endOpen(rt,e,type)&&endClean(rt,e,type)) return false;
    var cu=U.get(rt,e,type==='car'?(rt.nl?rt.med+1.45:rt.ln||1.0):(rt.nl?rt.med+1.45:rt.lb||0.8),TYPES[type].cls); if(cu.soft) return true; return dir*(cu.s0-s)<=0.4; }   // 안전한 U턴 곡선이 없는(soft) 막다른 끝은 NPC 가 아예 향하지 않는다
  function startUT(v,rt,e,cu){ var U=UTm(); var past=v.dir*(v.s-cu.s0); if(past>1.2){ cu=U.gen(rt,e,v.lane,TYPES[v.type].cls,v.s); if((cu.bad||cu.off>8)&&!v.taken&&!v.ridden){ var PP=G3.state().P; if(Math.hypot(v.x-PP.px,v.z-PP.pz)>45){ respawn(v); return cu; } } /* 돌 자리가 없는 곳에 들어섰는데 멀리 있으면 다른 길로 옮긴다 */ U.stats.dyn++; U.list.push({x:cu.ccx,z:cu.ccz,r:cu.R,end:e,cls:TYPES[v.type].cls,ok:!cu.bad,soft:!!cu.bad,L:cu.L,front:cu.front,kind:'dyn'}); }
    if(cu.soft&&!v.taken&&!v.ridden){ var PQ=G3.state().P; if(Math.hypot(v.x-PQ.px,v.z-PQ.pz)>45){ respawn(v); return cu; } }
    U.stats.start++; if(U.ev.length<600) U.ev.push([v.x,v.z,cu.ccx,cu.ccz,cu.dyn?1:0,cu.soft?1:0,+U.stats.start]);
    v.utRet={rt:rt,s:cu.s0,dir:-v.dir,lane:v.lane}; v.route=cu; v.s=Math.max(0,past); v.dir=1; v.lane=0; v.fl=null; v.cool=1; v.ut=true; return cu; }
  function endUT(v){ var r=v.utRet; v.route=r.rt; v.s=r.s; v.dir=r.dir; v.lane=r.lane; v.utRet=null; v.ut=false; v.cool=1.0; v.lastLink=null; }

  function driveRoute(v,dt,o){
    var ty=TYPES[v.type], car=v.type==='car', rt=v.route, U=UTm(), i;
    v.cool=Math.max(0,(v.cool||0)-dt);
    if(rt.isUT){ if(v.s>=rt.L-0.7){ endUT(v); rt=v.route; } }
    else {
      // 교차로: 지나는 순간 확률적으로 갈림길로 진입(회전은 아래 조향이 연속적으로 처리)
      var look=car?4.2:2.6, lead=car?6.2:4;
      if(!v.cool&&rt.links&&rt.links.length){ for(i=0;i<rt.links.length;i++){ var lk=rt.links[i]; if(lk!==v.lastLink&&v.dir*(lk.s-v.s)>=-0.5&&v.dir*(lk.s-v.s)<lead&&lk.rt.types.indexOf(v.type)>=0){ v.lastLink=lk; v.want=rnd()<0.42?lk:null; break; } }
        /* 꺾기로 마음먹었으면 지나가기 전까지 깨끗하게 돌 수 있는 지점을 찾는다 */ if(v.want){ if(v.want.rt===rt||rt.links.indexOf(v.want)<0||v.dir*(v.want.s-v.s)<-2.5) v.want=null; else { v.wt=(v.wt||0)-dt; if(v.wt<=0){ v.wt=.12; var w0=v.want; if(takeLink(v,w0)){ v.want=null; rt=v.route; } } } } }
      // 끝 처리: 열린 끝이면 연결된 도로로 이어 가고, 막힌 끝이면 U턴 지점(곡선 시작 s0)에서 곡선으로 돌아 반대 차선으로 복귀
      var e=v.dir>0?1:0, Lend=e?rt.L:0, dEnd=Math.abs(Lend-v.s);
      if(U&&dEnd<80){
        if(!v.fl){ var cu=curveFor(rt,e,v); if(cu&&v.dir*(cu.s0-v.s)<=0.4){ var lk2=pickLink(v,Lend,6); if(lk2&&!cu.soft&&!endClean(rt,e,v.type)) lk2=null; if(lk2) v.fl=lk2; else { startUT(v,rt,e,cu); rt=v.route; } } }
        if(v.fl&&dEnd<9&&dEnd>=2&&!v.cool){ v.wt=(v.wt||0)-dt; if(v.wt<=0){ v.wt=.15; if(endLink(v,Lend,6,1.9)) rt=v.route; } }
        if(v.fl&&dEnd<2){ var f=v.fl; v.fl=null; if(!endLink(v,Lend,6,99)&&!takeLink(v,f,1)){ var cu2=curveFor(rt,e,v); if(cu2){ startUT(v,rt,e,cu2); rt=v.route; } } else rt=v.route; }
      } else if(!U&&dEnd<2){ var lk3=pickLink(v,Lend,6); if(!(lk3&&takeLink(v,lk3))){ v.dir=-v.dir; v.speed=Math.min(v.speed,2.2); v.cool=1; } rt=v.route; }
    }
    // 목표점(앞쪽)을 따라가는 순수추종(pure pursuit) + 차량 조향 한계(최대 곡률 k)·요(yaw) 가속 제한 → 급회전·순간 회전 없음
    var spd=v.speed, Ld=clamp(1.6+spd*0.45,(v.cool>0&&!rt.isUT)?1.5:2.2,car?5:3.4);
    var ts=clamp(v.s+v.dir*Ld,0,rt.L); posV(v,ts,o); var dx=o.x-v.x, dz=o.z-v.z, dist=Math.max(1.5,Math.hypot(dx,dz)), ad=angd(Math.atan2(dx,dz),v.h);
    var wd=spd*2*Math.sin(clamp(ad,-1.5,1.5))/dist, wmax=Math.min(spd*ty.k,car?1.35:1.6); wd=clamp(wd,-wmax,wmax);
    v.yaw=v.yaw||0; v.yaw+=clamp(wd-v.yaw,-ty.A*dt,ty.A*dt); v.h+=v.yaw*dt; if(v.h>PI) v.h-=PI*2; else if(v.h<-PI) v.h+=PI*2;
    var slow=1-Math.min(0.7,Math.abs(ad)*1.0); var tgt=v.stopT>0?0:v.v0*slow; if(rt.isUT&&tgt>(car?2.9:1.8)) tgt=car?2.9:1.8;   /* U턴 곡선에서는 천천히 */ v.stopT=Math.max(0,v.stopT-dt);
    /* 꺾을 곳 앞에서는 미리 속도를 줄인다 */ if(!rt.isUT){ if(v.fl){ var de=Math.abs((v.dir>0?rt.L:0)-v.s); if(de<16) tgt=Math.min(tgt,(car?2.3:1.7)+Math.max(0,de-5)*.4); } else if(v.want) tgt=Math.min(tgt,car?2.6:1.8); }
    v.wait=false; if(window.SIGNALS&&SIGNALS.ready&&v.mesh.g.visible){ var sl=car&&!rt.isUT?SIGNALS.limit(v.x,v.z,v.h):Infinity, fl=SIGNALS.follow(v,TR.V); if(sl<tgt){ tgt=sl; if(sl<.6) v.wait=true; } if(fl<tgt){ tgt=fl; if(fl<.6) v.wait=(v.fw=(v.fw||0)+dt)<14; } else v.fw=0; }   // 빨간불·앞차
    if(window.LOOKOUT){ LKV=v; var hwv=car?.72:.3, l0=(rt.nl?(rt.med>.45?rt.med+.05:-rt.med-rt.nl*2.9):-rt.w/2-.1)+hwv-v.lane /* 가운데가 선뿐인 길은 맞은편이 비면 넘어서 비켜 간다 */, l1=(rt.nl?rt.med+rt.nl*2.9:rt.w/2+.1)-hwv-v.lane, lk=rt.isUT?LOOKOUT.car(v,dt,atV,1,-1):LOOKOUT.car(v,dt,atV,l0,l1); if(lk<tgt){ tgt=lk; if(lk<.6){ v.fw2=(v.fw2||0)+dt; v.wait=v.fw2<26; } } else v.fw2=0; }   // 세워 둔 차·버스·택시
    v.speed+=(tgt-v.speed)*Math.min(1,dt*(tgt>v.speed?1.2:tgt?3.2:4));
    var vx0=v.x, vz0=v.z; v.x+=Math.sin(v.h)*v.speed*dt; v.z+=Math.cos(v.h)*v.speed*dt; if(window.LOOKOUT&&LOOKOUT.intoTaxi&&LOOKOUT.intoTaxi(v,vx0,vz0)){ v.x=vx0; v.z=vz0; v.speed=0; }
    // 진행도: 실제 이동만큼 + 도로에서 너무 벗어나면 늦춤
    posV(v,v.s,o); var off=Math.hypot(v.x-o.x,v.z-o.z); v.s+=v.dir*v.speed*dt*(off>5+Math.abs(v.lane)*2?0.2:1)*Math.max(0.35,Math.cos(Math.min(1.2,Math.abs(ad)))); v.s=clamp(v.s,0,rt.L);
    /* 진행도를 실제 위치에 맞춘다: 어긋나 있으면 목표점이 너무 멀리 잡혀 모퉁이를 자르고 차선으로 늦게 돌아온다(크게 돌고 있을 때는 제자리 맴돌기를 막으려 맞추지 않는다) */
    if(Math.abs(ad)<1.0){ posV(v,v.s,o); var al=(v.x-o.x)*Math.sin(o.h)+(v.z-o.z)*Math.cos(o.h); v.s=clamp(v.s+v.dir*clamp(al,-6,6)*Math.min(1,dt*3),0,rt.L); }
    /* 목표점이 회전 반지름 안에 들어 제자리를 맴돌면 목표를 앞으로 민다 */ if(rt.isUT) v.tw=0; else { v.tw=(v.tw||0)*(1-dt*.1)+v.yaw*dt; if(Math.abs(v.tw)>5){ v.s=clamp(v.s+v.dir*5,0,rt.L); v.tw=0; } }
    if(off>14+Math.abs(v.lane)*2.5){ v.speed*=0.5; v.offT=(v.offT||0)+dt; var P2=G3.state().P; if(v.offT>6||(v.offT>2&&Math.hypot(v.x-P2.px,v.z-P2.pz)>120)){ v.x=o.x; v.z=o.z; v.h=o.h; v.yaw=0; v.offT=0; v.tp=1; } } else v.offT=0;
  }

  /* ───────── 택시용 도로망 API ───────── */
  function tlane(rt){ return rt.nl===1?Math.min(rt.med+1.45,Math.max(1,rt.w/2-.98)):rt.nl?rt.med+1.45:rt.ln||1.0; }
  // 가장 가까운(자동차 통행 가능) 도로 위 차선 지점
  TR.nearestRoad=function(x,z,h,maxD){ var R=TR.routes, best=null, bd=maxD||90, o={x:0,z:0,h:0};
    for(var ri=0;ri<R.length;ri++){ var rt=R[ri]; if(rt.types.indexOf('car')<0) continue;
      for(var i=1;i<rt.pts.length;i++){ var a=rt.pts[i-1], b=rt.pts[i], bx=b[0]-a[0], bz=b[1]-a[1], L2=bx*bx+bz*bz||1e-6, t=clamp(((x-a[0])*bx+(z-a[1])*bz)/L2,0,1), d=Math.hypot(x-a[0]-bx*t,z-a[1]-bz*t);
        if(d>=bd) continue; var s=rt.cum[i-1]+t*(rt.cum[i]-rt.cum[i-1]), dir=1;
        if(h!=null){ dir=(Math.sin(h)*bx+Math.cos(h)*bz)>=0?1:-1; } else { posOn(rt,s,1,tlane(rt),o); var d1=Math.hypot(o.x-x,o.z-z); posOn(rt,s,-1,tlane(rt),o); dir=d1<=Math.hypot(o.x-x,o.z-z)?1:-1; }
        bd=d; best={ri:ri,rt:rt,s:s,dir:dir}; } }
    if(best){ posOn(best.rt,best.s,best.dir,tlane(best.rt),o); best.x=o.x; best.z=o.z; best.h=o.h; best.d=bd; }
    return best; };
  /* (x,z) 둘레 maxD 안을 지나는 자동차 길마다 가장 가까운 지점 [{rt,s,d}] · 차로 위 자리 lanePos(rt,s,dir) */
  TR.roadsNear=function(x,z,maxD){ var out=[]; TR.routes.forEach(function(rt){ if(rt.types.indexOf('car')<0) return; var bd=maxD, bs=0, hit=false; for(var i=1;i<rt.pts.length;i++){ var a=rt.pts[i-1], b=rt.pts[i], bx=b[0]-a[0], bz=b[1]-a[1], t=clamp(((x-a[0])*bx+(z-a[1])*bz)/(bx*bx+bz*bz||1e-6),0,1), d=Math.hypot(x-a[0]-bx*t,z-a[1]-bz*t); if(d<bd){ bd=d; hit=true; bs=rt.cum[i-1]+t*(rt.cum[i]-rt.cum[i-1]); } } if(hit) out.push({rt:rt,s:bs,d:bd}); }); return out; };
  TR.endClean=endClean; TR.lanePos=function(rt,s,dir){ var o={x:0,z:0,h:0}; posOn(rt,clamp(s,0,rt.L),dir,tlane(rt),o); return o; };
  var STEPN=4, RG=null;
  function rgBuild(){ var R=TR.routes; RG={ links:[] }; R.forEach(function(rt,ri){ var m={}; (rt.links||[]).forEach(function(lk){ var k=Math.round(lk.s/STEPN); (m[k]||(m[k]=[])).push(lk); }); RG.links[ri]=m; rt._ri=ri; }); }
  // 도로 그래프 A*: 차선 위 점들의 목록([[x,z],…]) 또는 null
  TR.roadPath=function(A,B){ if(!RG) rgBuild(); var R=TR.routes, o={x:0,z:0,h:0};
    function nid(ri,k,d){ return (ri*4000+k)*2+(d>0?0:1); }
    var goalSet={}, gx=B.x, gz=B.z; var gk=Math.round(B.s/STEPN);
    var open=[], g={}, par={}, closed={}, push=function(f,k){ open.push([f,k]); var i=open.length-1; while(i>0){ var p=(i-1)>>1; if(open[p][0]<=open[i][0]) break; var t=open[p]; open[p]=open[i]; open[i]=t; i=p; } },
        pop=function(){ var top=open[0], last=open.pop(); if(open.length){ open[0]=last; var i=0; for(;;){ var l=i*2+1, r=l+1, m=i; if(l<open.length&&open[l][0]<open[m][0]) m=l; if(r<open.length&&open[r][0]<open[m][0]) m=r; if(m===i) break; var t=open[m]; open[m]=open[i]; open[i]=t; i=m; } } return top; };
    function info(id){ var d=(id&1)?-1:1, q=id>>1, ri=(q/4000)|0, k=q-ri*4000; return [ri,k,d]; }
    function xy(ri,k,d){ var rt=R[ri]; posOn(rt,Math.min(rt.L,k*STEPN),d,tlane(rt),o); return [o.x,o.z]; }
    var s0=nid(A.ri,Math.round(A.s/STEPN),A.dir); g[s0]=0; var p0=xy(A.ri,Math.round(A.s/STEPN),A.dir); push(Math.hypot(p0[0]-gx,p0[1]-gz),s0); var it=0, found=-1;
    while(open.length&&it<60000){ var cur=pop()[1]; if(closed[cur]) continue; closed[cur]=1; it++; var c=info(cur), ri=c[0], k=c[1], d=c[2], rt=R[ri];
      if(ri===B.ri&&Math.abs(k-gk)<=1&&d===B.dir){ found=cur; break; }
      var nb=[], k2=k+d, km=Math.floor(rt.L/STEPN);
      if(k2>=0&&k2<=km) nb.push([nid(ri,k2,d),STEPN]); else nb.push([nid(ri,k,-d),40]);
      var ls=RG.links[ri]; for(var dk=-1;dk<=1;dk++){ var l=ls[k+dk]; if(!l) continue; for(var li=0;li<l.length;li++){ var lk=l[li]; if(lk.rt.types.indexOf('car')<0) continue; var ri2=lk.rt._ri, k3=Math.round(lk.s2/STEPN), t1=Math.sin(xy2h(rt,k*STEPN,d)), t2=Math.cos(xy2h(rt,k*STEPN,d)); var h2=xy2h(lk.rt,lk.s2,1), dt=Math.sin(h2)*t1+Math.cos(h2)*t2; var dir2=dt>=0?1:-1; if(Math.abs(dt)<0.35) { nb.push([nid(ri2,k3,1),8],[nid(ri2,k3,-1),8]); } else nb.push([nid(ri2,k3,dir2),8]); } }
      for(var ni=0;ni<nb.length;ni++){ var n=nb[ni][0], ng=g[cur]+nb[ni][1]; if(closed[n]) continue; if(g[n]===undefined||ng<g[n]){ g[n]=ng; par[n]=cur; var ci=info(n), p=xy(ci[0],ci[1],ci[2]); push(ng+Math.hypot(p[0]-gx,p[1]-gz)*0.95,n); } } }
    if(found<0) return null; var path=[], c2=found; while(c2!==undefined){ var ii=info(c2), pp=xy(ii[0],ii[1],ii[2]); path.push(pp); c2=par[c2]; } path.reverse(); return path; };
  function xy2h(rt,s,d){ var o={x:0,z:0,h:0}; posOn(rt,s,d,0,o); return o.h; }
  // 택시를 도로 위를 도는 일반 차량으로 편입
  TR.adopt=function(g,x,z,h,wheels){ var A=TR.nearestRoad(x,z,h,60); if(!A) return null; var v={type:'car',route:A.rt,s:A.s,dir:A.dir,speed:0,v0:7.5,lane:tlane(A.rt),x:x,z:z,h:h,mesh:{g:g,wheels:wheels||[],rider:null},stopT:0,taken:false,respawnT:0,parked:false,spin:0,ph:0,_init:1,taxi:true,cool:1};
    TR.V.push(v); return v; };
  TR.release=function(v){ var i=TR.V.indexOf(v); if(i>=0) TR.V.splice(i,1); };

  /* 플레이어 근처(≈110m)에 지나다니는 탈것이 너무 적으면 멀리(>160m) 있는 것 하나를 근처 도로(55~105m, 화면 밖 가장자리)로 옮긴다 → 전체 수는 그대로, 근처만 '가끔' 보인다 */
  TR.NEAR_MIN=5; var topCD=0;
  TR.NEAR_CAR=11;   // 둘레 110m 안에 유지할 자동차 수(도로가 한산해 보이지 않게)
  function topUp(dt,P){ topCD-=dt; if(topCD>0) return; topCD=2.5; var near=0, nc=0, far=null, fd=0, fc=null, fcd=0, i, v;
    for(i=0;i<TR.V.length;i++){ v=TR.V[i]; if(v.taken||v.parked||v.ridden||v.taxi) continue; var d=Math.hypot(v.x-P.px,v.z-P.pz); if(d<110){ near++; if(v.type==='car') nc++; } else if(d>160){ if(d>fd){ fd=d; far=v; } if(v.type==='car'&&d>fcd){ fcd=d; fc=v; } } }
    if(nc<TR.NEAR_CAR&&fc) far=fc; else
    if(near>=TR.NEAR_MIN||!far) return;
    var cx=Math.floor(P.px/6), cz=Math.floor(P.pz/6), c=[], a, b, k, l, q, dd;
    for(a=-18;a<=18;a++) for(b=-18;b<=18;b++){ l=JH[(cx+a)+','+(cz+b)]; if(!l) continue; for(k=0;k<l.length;k+=3){ q=l[k]; dd=Math.hypot(q[0]-P.px,q[1]-P.pz); if(dd>=55&&dd<=105&&TR.routes[q[2]].types.indexOf(far.type)>=0) c.push(q); } }
    if(window.CAR&&CAR.driving){ /* 내 눈앞에서 갑자기 나타나지 않게 */ var hx=Math.sin(CAR.h), hz=Math.cos(CAR.h), cb=c.filter(function(q){ var ax=q[0]-P.px, az=q[1]-P.pz; return ax*hx+az*hz<Math.hypot(ax,az)*.55; }); if(cb.length) c=cb; }
    if(!c.length) return; q=c[(rnd()*c.length)|0]; var rt=TR.routes[q[2]];
    far.route=rt; far.s=q[3]; far.dir=rnd()<0.5?1:-1; far.lane=laneOf(rt,far.type); fixSpawn(far); far.speed=far.v0*0.8; far.yaw=0; far.fl=null; far.ut=false; far.utRet=null; far.lastLink=null; far.cool=1; far.stopT=0; far.blk=0; far.offT=0; far._init=0; far.tp=1; }

  /* 지금 화면에 보이는가(보이는 차를 눈앞에서 지우지 않으려고) */ var SV=null; function seen(v,d){ if(d>60) return false; var c=G3.camera; if(!c) return true; SV=SV||new THREE.Vector3(); SV.set(v.x,gy(v.x,v.z)+.7,v.z).project(c); return SV.z<1&&Math.abs(SV.x)<1.08&&Math.abs(SV.y)<1.1; }
  var NIGHTV=0;
  function updateVehicles(dt,P){ try{ NIGHTV=G3.night(); }catch(e){}
    var o={x:0,z:0,h:0}, i;
    for(i=0;i<TR.V.length;i++){ var v=TR.V[i];
      if(v.taken){ if(v.respawnT>0){ v.respawnT-=dt; if(v.respawnT<=0) respawn(v); } if(v.mesh.g.visible && v.type==='car' && v.hiddenCar) v.mesh.g.visible=false; if(!v.ridden) continue; }
      if(!v.taken && v.route && !v.parked){
        if(!v._init){ posV(v,v.s,o); v.x=o.x; v.z=o.z; v.h=o.h; v._init=1; }
        var px0=v.x, pz0=v.z, ph0=v.h, ps0=v.s, pv0=v.speed, pr0=v.route, pd0=v.dir, pl0=v.lane, py0=v.yaw, pu0=v.ut, pur0=v.utRet;
        driveRoute(v,dt,o);
        if(!v.taxi&&COL.inWater(v.x,v.z)){ respawn(v); v.tp=1; continue; }   // 물에 들어간 탈것은 즉시 다른 도로로
        // 막혀 못 가는 탈것은 오래 두지 않고(멀면 8초, 가까우면 20초) 다른 도로로 옮긴다
        if(v.speed<0.4&&!v.taxi&&!v.wait){ v.stk=(v.stk||0)+dt; var inSolid=false; if(v.stk>1.5){ var qs=COL.resolve(v.x,v.z,0.5); inSolid=Math.abs(qs[0]-v.x)+Math.abs(qs[1]-v.z)>0.4; } var dS=Math.hypot(v.x-P.px,v.z-P.pz); if((inSolid||v.stk>(dS>70?8:20))&&(v.stk>75||!seen(v,dS))){ v.stk=0; respawn(v); v.tp=1; } } else v.stk=Math.max(0,(v.stk||0)-dt*2);
        if(v.speed>0.2){ var fx=v.x+Math.sin(v.h)*0.9, fz=v.z+Math.cos(v.h)*0.9, qa=COL.resolve(fx,fz,v.type==='car'?0.7:0.4); var pu=Math.abs(qa[0]-fx)+Math.abs(qa[1]-fz), wt=COL.inWater(fx,fz);
          if((pu>0.12||wt)&&v.type==='car'&&(v.sl=(v.sl||0)+dt)<5){ /* 얼어붙지 않고 비켜서 차로로 돌아간다 */ posV(v,v.s,o); var lx=o.x-v.x, lz=o.z-v.z, ld=Math.hypot(lx,lz)||1, mv=Math.min(ld,1.6*dt), nx=(wt?px0:v.x+clamp(qa[0]-fx,-3*dt,3*dt))+lx/ld*mv, nz=(wt?pz0:v.z+clamp(qa[1]-fz,-3*dt,3*dt))+lz/ld*mv; qs=COL.resolve(nx,nz,.5); if(COL.inWater(nx,nz)||Math.abs(qs[0]-nx)+Math.abs(qs[1]-nz)>.55){ nx=px0; nz=pz0; } v.x=nx; v.z=nz; v.speed=Math.min(v.speed,1.8); posV(v,clamp(v.s+v.dir*2.5,0,v.route.L),o); v.h+=clamp(angd(Math.atan2(o.x-v.x,o.z-v.z),v.h),-1.1*dt,1.1*dt); }
          else if(pu>0.12||wt){ v.x=px0; v.z=pz0; v.h=ph0; v.s=ps0; v.route=pr0; v.dir=pd0; v.lane=pl0; v.yaw=0; v.ut=pu0; v.utRet=pur0; v.speed=0; v.stopT=0.3; v.blk=(v.blk||0)+dt; var dP=Math.hypot(v.x-P.px,v.z-P.pz); if(v.blk>(v.ut?1.2:(dP>70?4:14))&&!v.taxi&&(v.blk>45||!seen(v,dP))){ v.blk=0; respawn(v); v.tp=1; } } else { v.blk=0; if(v.sl) v.sl=Math.max(0,v.sl-dt*2); } }
      }
      var near=Math.abs(v.x-P.px)<110&&Math.abs(v.z-P.pz)<110;
      var g=v.mesh.g; g.visible=near&&!(v.type==='car'&&v.hiddenCar);
      if(!g.visible){ v.gy=null; continue; }
      v.spin+=v.speed*dt/0.28; g.position.set(v.x,(window.DRIVE?DRIVE.ride(v,v.x,v.z,v.h,dt):gy(v.x,v.z))+(v.type==='car'?Math.sin(v.ph+performance.now()*0.012)*0.01*Math.min(1,v.speed/4):0),v.z);
      if(v.mesh.lights){ /* 비탈·제동에 따라 차체가 기울고, 감속하면 브레이크등·돌면 방향지시등 */ var hs=Math.sin(v.h), hc=Math.cos(v.h), dv=v.speed-(v.pv==null?v.speed:v.pv), dyw=Math.atan2(Math.sin(v.h-(v.ph2==null?v.h:v.ph2)),Math.cos(v.h-(v.ph2==null?v.h:v.ph2)))/Math.max(dt,.004), pt=-Math.atan((gy(v.x+hs*.8,v.z+hc*.8)-gy(v.x-hs*.8,v.z-hc*.8))/1.6)-Math.max(-.02,Math.min(.02,dv/Math.max(dt,.004)*.006)), k5=Math.min(1,dt*6);
        v.pv=v.speed; v.ph2=v.h; v.yr=(v.yr||0)+(dyw-(v.yr||0))*Math.min(1,dt*3); v.bk=dv<-.4*dt||v.speed<.15?.35:Math.max(0,(v.bk||0)-dt); g.rotation.x+=(pt-g.rotation.x)*k5; g.rotation.z+=(Math.max(-.04,Math.min(.04,v.yr*.02))-g.rotation.z)*k5; v.mesh.lights(v.bk>0,v.yr>.22,v.yr<-.22,NIGHTV>.35); if(v.mesh.lod) v.mesh.lod(Math.abs(v.x-P.px)+Math.abs(v.z-P.pz)>62); }
      g.rotation.y=v.h;
      for(var w=0;w<v.mesh.wheels.length;w++){ var wh=v.mesh.wheels[w]; if(v.type==='car') wh.children[0].rotation.x=v.spin; else wh.rotation.x=v.mesh.R?v.spin*.28/v.mesh.R:v.spin; }
      if(v.mesh.R){ /* 돌 때 안쪽으로 기울고, 자전거는 페달을 밟는다 */ var yw2=Math.atan2(Math.sin(v.h-(v.ph2==null?v.h:v.ph2)),Math.cos(v.h-(v.ph2==null?v.h:v.ph2)))/Math.max(dt,.004), ut=g.userData; v.ph2=v.h; v.yr=(v.yr||0)+(yw2-(v.yr||0))*Math.min(1,dt*4); if(v.ridden) v.yr=clamp(yw2*.6,-1.2,1.2)*.3+(v.yr||0)*.7; ut.tilt.rotation.z=-clamp(v.yr*Math.min(4,v.speed)*.06,-.3,.3); ut.front.rotation.y=clamp(v.yr*.35,-.5,.5); if(v.mesh.crank){ if(v.speed>.2) v.mesh.crank.rotation.x=(v.mesh.crank.rotation.x+Math.min(8,v.speed/v.mesh.R*.40)*dt)%6.2832; if(v.mesh.rider.visible&&Math.abs(v.x-P.px)+Math.abs(v.z-P.pz)<34) v.mesh.rider.userData.legs(v.mesh.crank.rotation.x); } } else if(v.mesh.rider && v.type==='bike'){ v.mesh.rider.rotation.z=Math.sin(v.spin*0.5)*0.05; } }
  }

  /* ───────── 차량끼리 충돌: 내 탈것(자동차·자전거·킥보드) ↔ NPC 탈것 ─────────
   *  서로 통과하지 못한다. 내 차는 무거워서 상대보다 훨씬 덜 밀리고, 상대(특히 자전거·킥보드)는 더 밀려난다. */
  var MASS={car:2.2,bike:0.7,kick:0.5}, crashCD=0, toastCD=0, AC0=null;
  function crashSound(v){ try{ AC0=AC0||new (window.AudioContext||window.webkitAudioContext)(); if(AC0.state==='suspended') AC0.resume(); var t=AC0.currentTime, o=AC0.createOscillator(), g=AC0.createGain(); o.type='sawtooth'; o.frequency.setValueAtTime(150,t); o.frequency.exponentialRampToValueAtTime(45,t+0.25); g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(Math.min(0.35,0.1+v*0.04),t+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t+0.3); o.connect(g); g.connect(AC0.destination); o.start(t); o.stop(t+0.32); }catch(e){} }
  function circlesOf(x,z,h,type){ var sx=Math.sin(h), cz=Math.cos(h); if(type==='car') return [[x+sx*0.5,z+cz*0.5,0.62],[x-sx*0.5,z-cz*0.5,0.62]]; return [[x,z,type==='bike'?0.5:0.42]]; }
  /* 버스·차 모서리에 부딪힘(lookout.js 가 상자로 판정) */ TR.hit=function(o,h,sp,big){ if(FLY||RID) return; launch({h:h,speed:sp,type:big?'car':o&&o.type||'car',big:big},G3.state().P); if(o&&o.speed!=null&&!big){ o.stopT=2.4; o.speed*=.3; } else if(o&&o.v!=null) o.v=0; };
  TR.crash=crashSound; TR.ride=function(){ return RID; };
  function collidePlayerVehicle(dt){ if(window.CARSOLID&&!CARSOLID.off) return; /* 상자 충돌은 carsolid.js */
    crashCD-=dt; toastCD-=dt; var me=null;
    if(window.CAR&&CAR.driving) me={o:CAR,h:CAR.h,type:'car',mass:6,rad:0.55,vx:Math.sin(CAR.h)*CAR.speed,vz:Math.cos(CAR.h)*CAR.speed};
    else if(RID) me={o:RID,h:RID.h,type:RID.type,mass:RID.type==='bike'?1.3:1.1,rad:0.36,vx:Math.sin(RID.h)*RID.speed,vz:Math.cos(RID.h)*RID.speed};
    if(!me) return;
    for(var i=0;i<TR.V.length;i++){ var v=TR.V[i];
      if(v.taken||v.ridden||(v.type==='car'&&v.hiddenCar)||!v.mesh.g.visible) continue;
      if(Math.abs(v.x-me.o.x)>3.4||Math.abs(v.z-me.o.z)>3.4) continue;
      var cA=circlesOf(me.o.x,me.o.z,me.h,me.type), cB=circlesOf(v.x,v.z,v.h,v.type), best=0, nx=0, nz=0;
      for(var a=0;a<cA.length;a++) for(var b=0;b<cB.length;b++){ var dx=cB[b][0]-cA[a][0], dz=cB[b][1]-cA[a][1], d=Math.hypot(dx,dz), ov=cA[a][2]+cB[b][2]-d; if(ov>best){ best=ov; if(d<1e-4){ dx=Math.sin(me.h); dz=Math.cos(me.h); d=1; } nx=dx/d; nz=dz/d; } }
      if(best<=0) continue;
      var mA=me.mass, mB=MASS[v.type]||1, fB=mA/(mA+mB), fA=mB/(mA+mB);
      // 상대 밀기
      var px=nx*best*fB, pz=nz*best*fB, ox=v.x, oz=v.z; v.x+=px; v.z+=pz;
      var q=COL.resolve(v.x,v.z,0.6); if(COL.inWater(q[0],q[1])){ v.x=ox; v.z=oz; } else { v.x=q[0]; v.z=q[1]; }
      if(v.route&&!v.parked){ v.ox=(v.ox||0)+(v.x-ox); v.oz=(v.oz||0)+(v.z-oz); }
      // 내 탈것은 조금만 밀림
      var mx0=me.o.x, mz0=me.o.z; me.o.x-=nx*best*fA; me.o.z-=nz*best*fA; var q2=COL.resolve(me.o.x,me.o.z,me.rad); if(COL.inWater(q2[0],q2[1])){ me.o.x=mx0; me.o.z=mz0; } else { me.o.x=q2[0]; me.o.z=q2[1]; }
      // 충격: 접근 속도가 크면 쾅 + 상대는 멈칫, 나는 살짝 감속
      var rel=(me.vx-Math.sin(v.h)*(v.speed||0))*nx+(me.vz-Math.cos(v.h)*(v.speed||0))*nz;
      if(rel>0.4){ v.stopT=Math.max(v.stopT||0,rel>2?1.4:0.6); v.speed*=0.5; me.o.speed*=1-Math.min(0.35,0.06*rel*fA+0.03);
        if(rel>1.2&&crashCD<=0){ crashCD=0.5; crashSound(rel); if(toastCD<=0){ toastCD=2.5; toast(v.type==='car'?'💥 쾅! 차끼리 부딪혔어요':'💥 쿵! 부딪혔어요'); } } } } }

  /* ───────── 플레이어 ───────── */
  var FLY=null, RID=null;
  function follow(dt,P,M3,D3,wait){
    var back=RID?1.3:0.5, tx=P.px-Math.sin(RID?RID.h:0)*back-0.46, tz=P.pz-Math.cos(RID?RID.h:0)*back-0.1, dx=tx-M3.px, dz=tz-M3.pz, d=Math.hypot(dx,dz);
    M3.moving=d>0.12; if(M3.moving){ var k=Math.min(1,dt*5); M3.px+=dx*k; M3.pz+=dz*k; if(dx<-0.02)M3.dir=-1; else if(dx>0.02)M3.dir=1; M3.bob+=dt*10; } else M3.bob*=0.7;
    tx=P.px-Math.sin(RID?RID.h:0)*(back+0.6)+0.12; tz=P.pz-Math.cos(RID?RID.h:0)*(back+0.6)-0.2; dx=tx-D3.px; dz=tz-D3.pz; d=Math.hypot(dx,dz);
    D3.moving=d>0.2; if(D3.moving){ var k2=Math.min(1,dt*4.5); D3.px+=dx*k2; D3.pz+=dz*k2; if(dx<-0.02)D3.dir=-1; else if(dx>0.02)D3.dir=1; D3.bob+=dt*12; } else D3.bob*=0.7;
    if(Math.hypot(M3.px-P.px,M3.pz-P.pz)>7){ M3.px=P.px-0.5; M3.pz=P.pz-0.2; } if(Math.hypot(D3.px-P.px,D3.pz-P.pz)>7){ D3.px=P.px+0.4; D3.pz=P.pz-0.5; } }

  function launch(v,P){
    if(window.PIGGY&&PIGGY.on&&window.setPiggy) setPiggy(false);
    var dx=Math.sin(v.h), dz=Math.cos(v.h), sp=Math.max(v.speed,2);
    FLY={vx:dx*(3.5+sp*0.9)+(rnd()-0.5)*1.4, vz:dz*(3.5+sp*0.9)+(rnd()-0.5)*1.4, vy:5.2+(v.type==='car'?2.2:0), y:0.3, t:0, down:0, bounced:false, spin:(rnd()<0.5?1:-1)};
    TR.flying=true; v.stopT=2.4; v.speed*=0.3; P.dir=dx>0?-1:1;
    var msg={car:['💥 쾅! 차에 치여 날아갔다!','🚨 빵빵! 조심하세요!'],bike:['💫 자전거에 쾅! 날아갔다!'],kick:['💫 킥보드에 쾅! 날아갔다!']}[v.type];
    toast(v.big?'💥 쾅! 버스에 부딪혀 날아갔다!':msg[(rnd()*msg.length)|0]); try{ if(window.popBubble) popBubble('💫','hero'); }catch(e){} }

  function stepFly(dt,P){
    var F=FLY; F.t+=dt; var T=G3.state().TOWN;
    if(F.down>0){ F.down-=dt; P.vx=P.vz=0; P.moving=false;
      var u=clamp(F.down/1.5,0,1);        // 1→0: 누워 있다가 마지막 0.5초에 일어남
      P.tumble=(u>0.33?-1.5:-1.5*(u/0.33)); P.yoff=0.12*(u>0.33?1:u/0.33);
      if(F.down<=0){ FLY=null; TR.flying=false; P.tumble=0; P.yoff=0; P.moving=false; } return; }
    F.vy-=16*dt; F.y+=F.vy*dt;
    var nx=P.px+F.vx*dt, nz=P.pz+F.vz*dt, r=COL.move(P.px,P.pz,nx,nz,0.28,{nodyn:true});
    if(COL.inWater(r[0],r[1])) r=[P.px,P.pz]; if(Math.abs(r[0]-nx)+Math.abs(r[1]-nz)>0.01){ F.vx*=0.3; F.vz*=0.3; }
    P.px=clamp(r[0],T.minX,T.maxX); P.pz=clamp(r[1],T.minZ,T.maxZ);
    P.vx=F.vx; P.vz=F.vz; P.moving=false; P.yoff=Math.max(0,F.y); P.tumble=-F.t*9*F.spin;
    if(F.y<=0){ F.y=0; if(!F.bounced && F.vy<-3){ F.bounced=true; F.vy=-F.vy*0.35; F.vx*=0.55; F.vz*=0.55; }
      else { F.down=1.5; F.vx=F.vz=0; } } }

  function startRide(v,P,M3,D3){
    RID={v:v,type:v.type,h:v.h,speed:Math.min(v.speed*0.8,TYPES[v.type].max),x:v.x,z:v.z}; TR.riding=true; TR.cur=v;
    v.taken=true; v.ridden=true; v.parked=false; v.route=null; v.respawnT=0;
    P.vx=P.vz=0; P.moving=false; M3.moving=false; D3.moving=false; }

  TR.nearest=function(px,pz){
    if(TR.riding||TR.flying||!ready) return null;
    var best=null, bd=1e9;
    for(var i=0;i<TR.V.length;i++){ var v=TR.V[i]; if(v.taken&&!v.ridden) continue; if(v.ridden) continue; if(v.type==='car'&&v.hiddenCar) continue;
      var d=Math.hypot(v.x-px,v.z-pz), T=TYPES[v.type]; if(d<T.steal && d<bd){ bd=d; best=v; } }
    return best?{v:best,x:best.x,z:best.z,verb:best.parked?TYPES[best.type].park:TYPES[best.type].verb}:null; };

  TR.steal=function(v,P,M3,D3){
    if(!v||TR.riding||window.rideOK&&!rideOK()) return; var sp=v.speed;
    if(!v.parked && v.mesh.rider){ eject(v); toast('😠 "야! 내 '+(v.type==='bike'?'자전거':'킥보드')+'!"'); }
    else if(!v.parked && v.type==='car'){ eject(v); toast('😠 "내 차 돌려줘요!"'); }
    if(v.type==='car'){
      if(window.CAR){ CAR.x=v.x; CAR.z=v.z; CAR.h=v.h; CAR.speed=Math.min(sp,5);
        v.taken=true; v.hiddenCar=true; v.mesh.g.visible=false; v.respawnT=40; v.route=null;
        P.px=v.x; P.pz=v.z; CAR.board(P,M3,D3); CAR.speed=Math.min(sp,5); }
      return; }
    startRide(v,P,M3,D3); toast('🚲 뺏었다! 달려요!'.replace('🚲',v.type==='kick'?'🛴':'🚲')); };

  TR.leave=function(P,M3,D3){
    if(!RID) return; var v=RID.v, h=RID.h, nx=RID.x+Math.cos(h)*1.0, nz=RID.z-Math.sin(h)*1.0, q=COL.resolve(nx,nz,0.3);
    if(COL.inWater(q[0],q[1])) q=COL.resolve(RID.x-Math.cos(h)*1.0,RID.z+Math.sin(h)*1.0,0.3);
    P.seat=null; P.px=q[0]; P.pz=q[1]; P.vx=P.vz=0; P.moving=false; P.yoff=0;
    v.x=RID.x; v.z=RID.z; v.h=h; v.speed=0; v.taken=false; v.ridden=false; v.parked=true; v.route=null; if(v.mesh.rider) v.mesh.rider.visible=false;
    // 버려진 탈것이 너무 많이 쌓이면 가장 오래된 것부터 다시 도로로
    var parked=TR.V.filter(function(x){ return x.parked; }); if(parked.length>8){ var old=parked[0]; old.parked=false; old.taken=true; old.respawnT=0.1; }
    RID=null; TR.riding=false; TR.cur=null; M3.px=P.px-0.5; M3.pz=P.pz-0.1; D3.px=P.px+0.4; D3.pz=P.pz-0.5; };

  function ridePlayer(dt,joy,P,M3,D3){
    var Ty=TYPES[RID.type], T=G3.state().TOWN, mag=joy.active?Math.hypot(joy.dx,joy.dy):0, tvx=-joy.dx, tvz=-joy.dy, throttle=mag>0.1, dh=0;
    if(throttle){ dh=wrap(Math.atan2(tvx,tvz)-RID.h); RID.h=wrap(RID.h+clamp(dh,-Ty.turn*dt,Ty.turn*dt)); }
    var target=throttle?Ty.max*Math.min(1,mag*1.15)*Math.max(0.35,Math.cos(dh)):0;
    if(target>RID.speed) RID.speed+=Math.min(target-RID.speed,3.2*dt); else RID.speed-=Math.min(RID.speed-target,(throttle?4:2.2)*dt);
    var nx=RID.x+Math.sin(RID.h)*RID.speed*dt, nz=RID.z+Math.cos(RID.h)*RID.speed*dt, r=COL.move(RID.x,RID.z,nx,nz,0.36,{nodyn:true});
    if(COL.inWater(r[0],r[1])) r=[RID.x,RID.z];
    r[0]=clamp(r[0],T.minX+0.8,T.maxX-0.8); r[1]=clamp(r[1],T.minZ+1,T.maxZ-1);
    var mx=r[0]-RID.x, mz=r[1]-RID.z, moved=Math.hypot(mx,mz)/Math.max(dt,1e-4); if(moved<RID.speed) RID.speed+=(moved-RID.speed)*Math.min(1,dt*8);
    RID.x=r[0]; RID.z=r[1]; var v=RID.v; v.x=RID.x; v.z=RID.z; v.h=RID.h; v.speed=RID.speed; v.mesh.g.visible=true;
    P.px=RID.x; P.pz=RID.z; P.vx=mx/Math.max(dt,1e-4); P.vz=mz/Math.max(dt,1e-4); P.moving=false; P.dir=P.vx>0.3?-1:(P.vx<-0.3?1:P.dir);
    P.seat=window.RIDEMODEL&&v.mesh.R?RIDEMODEL.seat(RID.type==='bike'?'bike':'kick',0,RID.x,v.mesh.g.position.y,RID.z,RID.h,v.mesh.g.userData.tilt.rotation.z,v.mesh.crank?v.mesh.crank.rotation.x:0):{x:RID.x,y:gy(RID.x,RID.z)+Ty.seat+Math.abs(Math.sin(performance.now()*0.008))*0.01*Math.min(1,RID.speed/3),z:RID.z};
    window.CAM_MOVE={vx:P.vx,vz:P.vz,ref:1.87,extra:0.8};
    follow(dt,P,M3,D3);
    // 라이딩 중 자동차에 치이면 튕겨 나가며 내려진다
    for(var i=0;i<TR.V.length;i++){ var c=TR.V[i]; if(c.type!=='car'||c.taken||c.speed<HIT_SPEED) continue;
      if(Math.hypot(c.x-RID.x,c.z-RID.z)<TYPES.car.r+0.2){ TR.leave(P,M3,D3); launch(c,P); return; } } }

  /* index.html updateHub3 에서 호출. true 를 돌려주면 일반 걷기 처리를 건너뛴다. */
  TR.hub=function(dt,joy,P,M3,D3){
    if(!ready) return false; if(dt>0.1) dt=0.1;
    if((window.RIDE&&RIDE.riding)||(window.CABLE&&CABLE.riding)||(window.BALLOON&&BALLOON.riding)||(window.BOAT&&BOAT.riding)||(window.CAR&&CAR.driving)){ return false; }
    if(FLY){ joy.active=false; stepFly(dt,P); follow(dt,P,M3,D3);
      window.CAM_MOVE={vx:P.vx||0,vz:P.vz||0,ref:1.87,extra:0.3}; return true; }
    if(RID){ ridePlayer(dt,joy,P,M3,D3); return true; }
    // 걷는 중 충돌 판정
    if(!(window.LOOKOUT&&LOOKOUT.body)) for(var i=0;i<TR.V.length;i++){ var v=TR.V[i]; if(v.taken||v.parked||v.speed<HIT_SPEED) continue;   /* 평소에는 lookout.js 의 상자 판정이 맡는다 */
      var d=Math.hypot(v.x-P.px,v.z-P.pz); if(d<TYPES[v.type].r+0.25){ launch(v,P); return true; } }
    return false; };

  /* ───────── 경적: 달리는 차가 플레이어 가까이 지나가면 빵! ───────── */
  var honkCD=0, AC=null;
  function beep(){ try{ AC=AC||new (window.AudioContext||window.webkitAudioContext)(); if(AC.state==='suspended') AC.resume(); var t=AC.currentTime; [330,415].forEach(function(f){ var o=AC.createOscillator(), g=AC.createGain(); o.type='square'; o.frequency.value=f; g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(0.06,t+0.02); g.gain.setValueAtTime(0.06,t+0.28); g.gain.linearRampToValueAtTime(0.0001,t+0.36); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+0.4); }); }catch(e){} }
  TR.beep=beep;
  function honk(dt,P){ honkCD-=dt; if(honkCD>0||TR.riding||TR.flying) return;
    for(var i=0;i<TR.V.length;i++){ var v=TR.V[i]; if(v.type!=='car'||v.taken||v.speed<3) continue; var d=Math.hypot(v.x-P.px,v.z-P.pz); if(d<3.6&&d>1.3){ honkCD=4; beep(); toast('🚗 빵빵!'); return; } } }

  /* ───────── 모듈 ───────── */
  G3.register('traffic',{
    build:function(G3){
      THREE=G3.THREE; root=new THREE.Group(); root.name='traffic'; G3.scene.add(root); HEAD=G3.mat(0xfff0b0,{roughness:0.3}); HEAD.emissive=new THREE.Color(0xfff0b0); HEAD.emissiveIntensity=0.1;
      try{ buildRoutes(); }catch(e){ console.warn('[traffic] build',e); }
    },
    update:function(dt,G3){
      if(!ready){ if(this._tried||!TR.routes.length) return; this._tried=true; try{ sanitizeRoutes(); buildLinks(); seed(); ready=TR.V.length>0; }catch(e){ console.warn('[traffic] seed',e); } if(!ready) return; }
      if(dt>0.1) dt=0.1; var P=G3.state().P;
      if(window.UTURN) UTURN.step(2.5); topUp(dt,P); updateVehicles(dt,P); collidePlayerVehicle(dt); stepEj(dt); if(HEAD) HEAD.emissiveIntensity=0.1+1.6*Math.max(0,Math.min(1,(G3.night()-0.25)/0.5)); honk(dt,P);
    }
  });
})();
