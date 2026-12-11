/* interiors_e.js — 17 interiors: boathouse beachcafe surfshop windmill greenhouse coop stable farmstand watertower silo manor teahouse pagoda clocktower crane gazebo
 * window.ROOM_BUILDERS[id]=function(G3,Kit){...return group}. 치비 주민/동물은 이 파일 안의 미니 키트로 만든다. */
(function(){
  var T=window.THREE; if(!T) return;
  window.ROOM_BUILDERS=window.ROOM_BUILDERS||{};
  var R=window.ROOM_BUILDERS;
  var G=null,K=null,MC={},GEO={},A=null,TT=0;
  var PI=Math.PI, BZ=0;

  /* ---------- 공유 지오/재질/프리미티브 ---------- */
  function geo(){ if(GEO.s) return;
    GEO.s=new T.SphereGeometry(1,14,10); GEO.c=new T.CylinderGeometry(1,1,1,14); GEO.b=new T.BoxGeometry(1,1,1);
    GEO.k=new T.ConeGeometry(1,1,12); GEO.t=new T.CylinderGeometry(0.6,1,1,12); GEO.sm=new T.TorusGeometry(1,0.18,6,12,PI);
    GEO.tor=new T.TorusGeometry(1,0.12,6,16); GEO.pl=new T.PlaneGeometry(1,1); GEO.ci=new T.CircleGeometry(1,20); }
  function M(c,o){ o=o||{}; var k=c+'|'+(o.e||'')+'|'+(o.ei||'')+'|'+(o.op||'')+'|'+(o.ds?1:0)+'|'+(o.r||'');
    if(MC[k]) return MC[k];
    var m=K.mat(c,{roughness:o.r||0.9,opacity:o.op,transparent:!!o.op});
    if(o.e){ m.emissive=new T.Color(o.e); m.emissiveIntensity=o.ei||0.6; }
    if(o.ds) m.side=T.DoubleSide; if(o.op) m.depthWrite=false;
    return (MC[k]=m); }
  function pose(m,x,y,z,rot){ m.position.set(x,y,z); if(rot){ m.rotation.set(rot[0]||0,rot[1]||0,rot[2]||0); } return m; }
  function S(p,m,x,y,z,rx,ry,rz){ var s=new T.Mesh(GEO.s,m); s.position.set(x,y,z); s.scale.set(rx,ry===undefined?rx:ry,rz===undefined?rx:rz); p.add(s); return s; }
  function C(p,m,x,y,z,r,h,rot){ var s=new T.Mesh(GEO.c,m); s.scale.set(r,h,r); pose(s,x,y,z,rot); p.add(s); return s; }
  function TP(p,m,x,y,z,r,h,rot){ var s=new T.Mesh(GEO.t,m); s.scale.set(r,h,r); pose(s,x,y,z,rot); p.add(s); return s; }
  function B(p,m,x,y,z,w,h,d,rot){ var s=new T.Mesh(GEO.b,m); s.scale.set(w,h,d); pose(s,x,y,z,rot); p.add(s); return s; }
  function KN(p,m,x,y,z,r,h,rot){ var s=new T.Mesh(GEO.k,m); s.scale.set(r,h,r); pose(s,x,y,z,rot); p.add(s); return s; }
  function TOR(p,m,x,y,z,r,rot,sy){ var s=new T.Mesh(GEO.tor,m); s.scale.set(r,sy||r,r); pose(s,x,y,z,rot); p.add(s); return s; }
  function PL(p,m,x,y,z,w,h,rot){ var s=new T.Mesh(GEO.pl,m); s.scale.set(w,h,1); pose(s,x,y,z,rot); p.add(s); return s; }
  function FLAT(p,m,x,z,w,d,y){ var s=new T.Mesh(GEO.pl,m); s.scale.set(w,d,1); s.rotation.x=-PI/2; s.position.set(x,y||0.012,z); p.add(s); return s; }
  function DISC(p,m,x,z,r,y,sz){ var s=new T.Mesh(GEO.ci,m); s.scale.set(r,sz||r,1); s.rotation.x=-PI/2; s.position.set(x,y||0.012,z); p.add(s); return s; }
  function GRP(p,x,y,z){ var g=new T.Group(); g.position.set(x,y||0,z||0); if(p) p.add(g); return g; }
  function sw(p,x,y,z,s,rgb){ return S(p,M(rgb||0xffffff),x,y,z,s); }

  /* 벽 게시판(뒷벽, 카메라 방향) */
  function board(g,lines,o,x,y,w,h,fc){
    var f=B(g,M(fc||0x9c7a4e,{r:0.8}),x,y,3.61-BZ,w+0.16,h+0.16,0.08);
    var p=K.panel(K.textTex(lines,o),w,h); p.position.set(x,y,3.55-BZ); g.add(p); return p; }
  function clockFace(g,x,y,z,r,A_){
    var rim=C(g,M(0x8a6a44),x,y,z,r,0.06,[PI/2,0,0]);
    var face=C(g,M(0xfff6e0),x,y,z-0.035,r*0.9,0.02,[PI/2,0,0]);
    var hh=GRP(g,x,y,z-0.07), mh=GRP(g,x,y,z-0.08);
    B(hh,M(0x5a4632),0,r*0.2,0,r*0.08,r*0.5,0.015); B(mh,M(0x5a4632),0,r*0.3,0,r*0.05,r*0.75,0.015);
    S(g,M(0x5a4632),x,y,z-0.09,r*0.08);
    for(var i=0;i<12;i++){ var a=i/12*PI*2; S(g,M(0x8a6a44),x+Math.sin(a)*r*0.78,y+Math.cos(a)*r*0.78,z-0.06,r*0.05); }
    A.push(function(t){ mh.rotation.z=-t*0.4; hh.rotation.z=-t*0.033; });
  }
  function flame(g,x,y,z,s,key){
    var f=GRP(g,x,y,z);
    var m1=M(0xffb04a,{e:0xff8a2a,ei:1.2,r:0.5}), m2=M(0xffe08a,{e:0xffd060,ei:1.3,r:0.5});
    KN(f,m1,0,s*0.5,0,s*0.5,s*1.2); KN(f,m2,0,s*0.38,0,s*0.28,s*0.8);
    var ph=Math.random()*6;
    A.push(function(t){ var q=1+Math.sin(t*11+ph)*0.14+Math.sin(t*17+ph)*0.08; f.scale.set(1/q*0.5+0.55,q,1/q*0.5+0.55); });
    return f; }
  function light(g,c,i,d,x,y,z){ var l=new T.PointLight(c,i*0.6,d,2); l.position.set(x,y,z); g.add(l); return l; }
  function lantern(g,x,y,z,s){ s=s||1; var q=GRP(g,x,y,z);
    C(q,M(0x6a5a48),0,0.13*s,0,0.09*s,0.03*s); C(q,M(0x6a5a48),0,-0.13*s,0,0.09*s,0.03*s);
    C(q,M(0xffe3a0,{e:0xffc866,ei:1,r:0.4}),0,0,0,0.075*s,0.24*s);
    TOR(q,M(0x6a5a48),0,0.2*s,0,0.06*s,[PI/2,0,0]);
    return q; }
  function plant(g,x,z,s){ var p=K.plant(x,0,z); if(s) p.scale.setScalar(s); g.add(p); return p; }
  function fenceRail(p,m,x,z,len,alongZ,h){ // 낮은 울타리
    var r1=alongZ?B(p,m,x,h*0.7,z,0.05,0.05,len):B(p,m,x,h*0.7,z,len,0.05,0.05);
    var r2=alongZ?B(p,m,x,h*0.3,z,0.05,0.05,len):B(p,m,x,h*0.3,z,len,0.05,0.05);
    var n=Math.round(len/0.4);
    for(var i=0;i<=n;i++){ var o=-len/2+len*i/n; if(alongZ) B(p,m,x,h/2,z+o,0.07,h,0.07); else B(p,m,x+o,h/2,z,0.07,h,0.07); } }

  /* ---------- 치비 사람 ---------- */
  function person(o){
    var g=new T.Group(), skin=M(o.skin||0xf6d5b8), cloth=M(o.cloth||0x7a9ccf), pant=M(o.pant||0x6b6f8a), dark=M(0x3a3028);
    var hairM=M(o.hair===undefined?0x6a4a38:o.hair);
    var legL=GRP(g,-0.08,0.32,0), legR=GRP(g,0.08,0.32,0);
    [legL,legR].forEach(function(l){ C(l,pant,0,-0.16,0,0.075,0.32); S(l,M(o.shoe||0x7a5a44),0,-0.31,-0.03,0.085,0.05,0.11); });
    var body=GRP(g,0,0,0);
    TP(body,cloth,0,0.5,0,0.2,0.4); if(o.apron) B(body,M(o.apron),0,0.48,-0.17,0.22,0.34,0.03);
    if(o.skirt){ TP(g,M(o.skirt),0,0.3,0,0.27,0.22); }
    var head=GRP(g,0,0.86,0);
    S(head,skin,0,0,0,0.23,0.21,0.21);
    if(o.hair!==null){ S(head,hairM,0,0.05,0.04,0.235,0.19,0.215); S(head,hairM,0,0.11,-0.1,0.2,0.08,0.1);
      if(o.hairStyle==='long'){ S(head,hairM,0,-0.14,0.1,0.22,0.24,0.1); }
      if(o.hairStyle==='bun'){ S(head,hairM,0,0.27,0.02,0.09); }
      if(o.hairStyle==='pig'){ S(head,hairM,-0.24,-0.04,0.02,0.07); S(head,hairM,0.24,-0.04,0.02,0.07); } }
    S(head,dark,-0.075,0.0,-0.195,0.026,0.03,0.015); S(head,dark,0.075,0.0,-0.195,0.026,0.03,0.015);
    var sm=new T.Mesh(GEO.sm,dark); sm.scale.set(0.05,0.05,0.05); sm.rotation.z=PI; sm.position.set(0,-0.05,-0.205); head.add(sm);
    S(head,M(0xf4a8a0),-0.13,-0.05,-0.18,0.04,0.025,0.012); S(head,M(0xf4a8a0),0.13,-0.05,-0.18,0.04,0.025,0.012);
    if(o.glasses){ var gm=M(0x5a4632); TOR(head,gm,-0.075,0.0,-0.205,0.055); TOR(head,gm,0.075,0.0,-0.205,0.055); }
    if(o.beard){ S(head,hairM,0,-0.14,-0.1,0.14,0.09,0.08); }
    if(o.hat){ var hc=M(o.hatC||0xd98b7a);
      if(o.hat==='cap'){ S(head,hc,0,0.1,0,0.24,0.13,0.23); B(head,hc,0,0.06,-0.22,0.3,0.03,0.14); }
      else if(o.hat==='straw'){ C(head,M(0xe8c878),0,0.14,0,0.4,0.03); S(head,M(0xe8c878),0,0.14,0,0.22,0.15,0.22); C(head,hc,0,0.15,0,0.225,0.03); }
      else if(o.hat==='top'){ C(head,hc,0,0.14,0,0.3,0.03); C(head,hc,0,0.3,0,0.17,0.3); C(head,M(0xe8c06a),0,0.2,0,0.175,0.05); }
      else if(o.hat==='beanie'){ S(head,hc,0,0.1,0,0.245,0.18,0.24); S(head,M(0xffffff),0,0.29,0,0.07); }
      else if(o.hat==='wizard'){ KN(head,hc,0,0.38,0,0.22,0.5); C(head,hc,0,0.14,0,0.34,0.03); S(head,M(0xf4d56a,{e:0xf4d56a,ei:0.8}),0,0.3,-0.12,0.05); }
      else if(o.hat==='sailor'){ C(head,M(0xf4f4ec),0,0.16,0,0.22,0.1); C(head,M(0x4a5a8a),0,0.12,0,0.235,0.03); }
      else if(o.hat==='hard'){ S(head,M(0xf0c040),0,0.1,0,0.24,0.14,0.23); B(head,M(0xf0c040),0,0.06,-0.22,0.28,0.03,0.12); }
    }
    var armL=GRP(g,-0.22,0.68,0), armR=GRP(g,0.22,0.68,0);
    [armL,armR].forEach(function(a){ C(a,cloth,0,-0.14,0,0.055,0.3); S(a,skin,0,-0.3,0,0.06); });
    g.userData={legL:legL,legR:legR,armL:armL,armR:armR,head:head,body:body,k:o.k||1};
    g.scale.setScalar(o.k||1);
    return g; }
  function sitPose(p,h){ var u=p.userData; u.legL.rotation.x=u.legR.rotation.x=-PI/2; p.position.y=h-0.32*u.k; }
  function idle(p,ph,amt){ var u=p.userData; ph=ph||0; amt=amt||1;
    A.push(function(t){ var s=Math.sin(t*2+ph); u.body.position.y=s*0.008*amt; u.head.rotation.z=Math.sin(t*1.3+ph)*0.05*amt; u.head.rotation.x=Math.sin(t*0.9+ph)*0.03; u.armL.rotation.z=-0.1-s*0.04*amt; u.armR.rotation.z=0.1+s*0.04*amt; }); }
  function pacer(p,x0,x1,z,sp,faceY){ var u=p.userData, x=x0, dir=1, wait=1+Math.random()*2, ph=Math.random()*5; p.position.set(x,p.position.y,z);
    A.push(function(t,dt){
      if(wait>0){ wait-=dt; p.rotation.y+=((faceY||0)-p.rotation.y)*Math.min(1,dt*6); u.legL.rotation.x*=0.8; u.legR.rotation.x*=0.8;
        u.armL.rotation.z=-0.1+Math.sin(t*2.5+ph)*0.05; u.armR.rotation.z=0.1-Math.sin(t*2.5+ph)*0.05; u.head.rotation.y=Math.sin(t*0.7+ph)*0.3; return; }
      x+=dir*sp*dt; if(x>x1){ x=x1; dir=-1; wait=2+Math.random()*2; } if(x<x0){ x=x0; dir=1; wait=2+Math.random()*2; }
      p.position.x=x; var ty=dir>0?-PI/2:PI/2; p.rotation.y+=(ty-p.rotation.y)*Math.min(1,dt*8); u.head.rotation.y=0;
      var s=Math.sin(t*9+ph); u.legL.rotation.x=s*0.6; u.legR.rotation.x=-s*0.6; u.armL.rotation.x=-s*0.5; u.armR.rotation.x=s*0.5; }); }
  function hop(m,ph,hh,sp){ var y0=m.position.y; A.push(function(t){ var v=Math.max(0,Math.sin(t*(sp||5)+ph)); m.position.y=y0+v*(hh||0.08); }); }

  /* ---------- 동물 ---------- */
  function quad(c){
    var g=new T.Group(), s=c.s||1, lh=c.lh===undefined?0.16:c.lh, br=c.br||0.15, bl=c.bl||0.2, hr=c.hr||0.12;
    var col=M(c.body), bel=M(c.belly||c.body), dk=M(0x3a3028);
    var by=lh+br*0.9;
    var body=S(g,col,0,by,0,br,br*0.95,bl+br*0.3);
    if(c.wool){ var wm=M(c.body); [[-0.1,0.07,-0.1],[0.1,0.07,-0.1],[0,0.1,0.02],[-0.09,0.05,0.12],[0.09,0.05,0.12],[0,0.04,0.2]].forEach(function(q){ S(g,wm,q[0]*br/0.15*1,by+q[1],q[2]*bl/0.2,br*0.62); }); }
    if(c.spots){ c.spots.forEach(function(q,i){ S(g,M(q),(i%2?1:-1)*br*0.75,by+br*0.25*(i%3-1),-bl*0.5+i*bl*0.35,br*0.4,br*0.38,br*0.4); }); }
    var legs=[];
    for(var i=0;i<4;i++){ var lx=(i%2?1:-1)*br*0.55, lz=(i<2?-1:1)*bl*0.7; if(lh>0.05){ C(g,c.legC?M(c.legC):col,lx,lh/2,lz,0.035,lh); S(g,c.hoof?M(c.hoof):col,lx,0.02,lz-0.01,0.042,0.03,0.05); } }
    var head=GRP(g,0,by+br*0.55,-bl-hr*0.35);
    S(head,col,0,0,0,hr,hr*0.95,hr);
    if(c.snout){ S(head,M(c.snout),0,-hr*0.3,-hr*0.75,hr*0.55,hr*0.42,hr*0.4); }
    S(head,dk,0,-hr*0.15,-hr*1.02,hr*0.17,hr*0.12,hr*0.1);
    S(head,dk,-hr*0.45,hr*0.15,-hr*0.88,hr*0.14,hr*0.17,hr*0.1); S(head,dk,hr*0.45,hr*0.15,-hr*0.88,hr*0.14,hr*0.17,hr*0.1);
    var sm=new T.Mesh(GEO.sm,dk); sm.scale.set(hr*0.3,hr*0.3,hr*0.3); sm.rotation.z=PI; sm.position.set(0,-hr*0.42,-hr*0.9); head.add(sm);
    S(head,M(0xf4a8a0),-hr*0.75,-hr*0.2,-hr*0.65,hr*0.2,hr*0.12,hr*0.08); S(head,M(0xf4a8a0),hr*0.75,-hr*0.2,-hr*0.65,hr*0.2,hr*0.12,hr*0.08);
    var ec=M(c.earC||c.body), ears=[];
    if(c.ear==='floppy'){ [-1,1].forEach(function(d){ var e=GRP(head,d*hr*0.85,hr*0.5,0); S(e,ec,d*0.01,-hr*0.5,0,hr*0.35,hr*0.7,hr*0.28); ears.push(e); }); }
    else if(c.ear==='point'){ [-1,1].forEach(function(d){ var e=KN(head,ec,d*hr*0.6,hr*1.05,0,hr*0.34,hr*0.7); e.rotation.z=-d*0.25; ears.push(e); }); }
    else if(c.ear==='round'){ [-1,1].forEach(function(d){ S(head,ec,d*hr*0.7,hr*0.85,0.01,hr*0.3,hr*0.3,hr*0.14); }); }
    else if(c.ear==='long'){ [-1,1].forEach(function(d){ var e=S(head,ec,d*hr*0.4,hr*1.6,0.02,hr*0.28,hr*1.05,hr*0.15); e.rotation.z=-d*0.12; ears.push(e); }); }
    else if(c.ear==='side'){ [-1,1].forEach(function(d){ var e=S(head,ec,d*hr*1.05,hr*0.35,0,hr*0.5,hr*0.2,hr*0.2); e.rotation.z=d*0.3; ears.push(e); }); }
    if(c.horn){ [-1,1].forEach(function(d){ KN(head,M(0xf4e8c8),d*hr*0.6,hr*1.0,0,hr*0.14,hr*0.5).rotation.z=-d*0.5; }); }
    if(c.antler){ var am=M(0xc9a070); [-1,1].forEach(function(d){ C(head,am,d*hr*0.4,hr*1.35,0,0.014,hr*0.9,[0,0,-d*0.3]); C(head,am,d*hr*0.75,hr*1.55,0,0.012,hr*0.45,[0,0,-d*0.9]); }); }
    if(c.scarf){ TOR(g,M(c.scarf),0,by+br*0.45,-bl*0.8,hr*1.0,[PI/2+0.3,0,0]); }
    var tail;
    if(c.tail==='up'){ tail=GRP(g,0,by+br*0.2,bl+br*0.2); C(tail,col,0,0.14,0,0.022,0.3); }
    else if(c.tail==='puff'){ tail=GRP(g,0,by+br*0.2,bl+br*0.5); S(tail,M(c.tailC||0xffffff),0,0.02,0.02,0.07); }
    else if(c.tail==='curl'){ tail=GRP(g,0,by+br*0.4,bl+br*0.3); TOR(tail,col,0,0,0.03,0.05,[0,0,0]); }
    else { tail=GRP(g,0,by+br*0.35,bl+br*0.3); S(tail,col,0,0.04,0.06,0.03,0.04,0.1).rotation.x=-0.6; }
    g.scale.setScalar(s);
    g.userData={head:head,tail:tail,ears:ears,body:body,s:s};
    return g; }
  function animIdle(an,ph,mode){ var u=an.userData; ph=ph||0; var y0=an.position.y;
    A.push(function(t){ u.body.scale.y=u.body.scale.y; u.head.rotation.x=Math.sin(t*1.6+ph)*(mode==='graze'?0.4:0.08)+(mode==='graze'?0.25:0); u.head.rotation.y=Math.sin(t*0.8+ph)*0.25;
      u.tail.rotation.y=Math.sin(t*(mode==='wag'?9:2.2)+ph)*(mode==='wag'?0.7:0.25); u.tail.rotation.x=0; var b=1+Math.sin(t*2.4+ph)*0.012; u.body.scale.x=u.body.scale.x; an.scale.y=u.s*b;
      u.ears.forEach(function(e,i){ e.rotation.x=Math.sin(t*3+ph+i)*0.08; }); }); }
  function bird(c){ var g=new T.Group(), s=c.s||1, col=M(c.body);
    var body=S(g,col,0,0.16,0,0.12,0.12,0.15);
    if(c.belly) S(g,M(c.belly),0,0.13,-0.05,0.1,0.1,0.1);
    var head=GRP(g,0,0.3,-0.08); S(head,col,0,0,0,0.085);
    KN(head,M(c.beak||0xf0a040),0,-0.01,-0.1,0.03,0.07,[-PI/2,0,0]);
    S(head,M(0x3a3028),-0.04,0.015,-0.07,0.015); S(head,M(0x3a3028),0.04,0.015,-0.07,0.015);
    if(c.comb) S(head,M(0xe05a4a),0,0.09,-0.01,0.03,0.04,0.05);
    if(c.wing){ var wc=M(c.wing); [-1,1].forEach(function(d){ var w=S(g,wc,d*0.115,0.17,0.02,0.03,0.08,0.11); w.rotation.z=d*0.15; }); }
    var tail=KN(g,M(c.wing||c.body),0,0.2,0.15,0.06,0.14,[-1.0,0,0]);
    [-1,1].forEach(function(d){ C(g,M(0xf0a040),d*0.04,0.04,0,0.01,0.08); });
    g.scale.setScalar(s); g.userData={head:head,body:body,tail:tail,s:s}; return g; }
  function birdIdle(b,ph,hopH){ var u=b.userData, y0=b.position.y; A.push(function(t){ u.head.rotation.x=Math.sin(t*5+ph)*0.35*(Math.sin(t*0.9+ph)>0.3?1:0.1); u.head.rotation.y=Math.sin(t*0.7+ph)*0.5; if(hopH){ var v=Math.max(0,Math.sin(t*2.2+ph*3)); b.position.y=y0+(v>0.95?(v-0.95)*hopH*20:0); } }); }
  function owl(s){ var g=new T.Group(), c=M(0xb08a62), l=M(0xe8d4b0);
    var body=S(g,c,0,0.2,0,0.16,0.2,0.14); S(g,l,0,0.17,-0.1,0.11,0.14,0.05);
    var head=GRP(g,0,0.42,-0.01); S(head,c,0,0,0,0.15,0.12,0.12);
    [-1,1].forEach(function(d){ S(head,M(0xfff4dc),d*0.06,0.01,-0.09,0.055); S(head,M(0x3a3028),d*0.06,0.01,-0.135,0.028,0.032,0.015); KN(head,c,d*0.1,0.12,0,0.04,0.09).rotation.z=-d*0.3; });
    KN(head,M(0xf0a040),0,-0.03,-0.12,0.025,0.05,[-PI/2,0,0]);
    [-1,1].forEach(function(d){ S(g,M(0x8a6a48),d*0.15,0.2,0.02,0.04,0.14,0.08); });
    g.scale.setScalar(s||1); g.userData={head:head,body:body};
    var ph=Math.random()*5; A.push(function(t){ head.rotation.y=Math.sin(t*0.5+ph)*0.6*(Math.sin(t*0.23)>0?1:0.3); head.rotation.z=Math.sin(t*0.7)*0.05; });
    return g; }

  /* ---------- 프리셋 ---------- */
  function begin(G3,Kit){ G=G3; K=Kit; geo(); A=[]; BZ=0; }
  function shellK(fc,wc,o){ var g=K.shell(fc,wc,o); g.children.forEach(function(m){ var mt=m.material; if(!mt||!mt.color) return; if(m.geometry.type==='PlaneGeometry') mt.color.multiplyScalar(0.8); else mt.emissive=mt.color.clone().multiplyScalar(0.25); }); return g; }
  function finish(g){ var arr=A, t=0; g.userData.update=function(dt){ if(dt>0.1) dt=0.1; t+=dt; for(var i=0;i<arr.length;i++) arr[i](t,dt); }; return g; }
  function place(o,x,y,z,ry,g){ o.position.set(x,y,z); if(ry) o.rotation.y=ry; g.add(o); return o; }
  function dog(c){ c=c||{}; return quad({s:c.s||1,body:c.body||0xf6efe0,earC:c.earC||0xe6d2ae,ear:'floppy',snout:c.snout||0xfff8ec,tail:'wag',lh:0.13,scarf:c.scarf,spots:c.spots,br:0.15,bl:0.2,hr:0.12}); }
  function cat(c){ c=c||{}; return quad({s:c.s||1,body:c.body||0xe8b070,ear:'point',earC:c.earC||c.body||0xe8b070,tail:'up',lh:c.lh===undefined?0.03:c.lh,br:0.13,bl:0.17,hr:0.115,spots:c.spots}); }
  function rabbit(c){ c=c||{}; return quad({s:c.s||1,body:c.body||0xf4eee6,ear:'long',earC:c.earC||0xf6c8c4,tail:'puff',lh:0.03,br:0.14,bl:0.14,hr:0.11}); }
  function sheep(){ var s=quad({s:1.0,body:0xf6f1e6,wool:true,ear:'side',earC:0x4a3c34,snout:0x4a3c34,tail:'stub',lh:0.14,br:0.17,bl:0.2,hr:0.11,legC:0x4a3c34}); return s; }
  function cow(){ return quad({s:1.0,body:0xf8f2e6,spots:[0x5a4638,0x5a4638,0x5a4638],ear:'side',earC:0xf0c8b8,snout:0xf4b8b0,tail:'stub',horn:true,lh:0.2,br:0.22,bl:0.3,hr:0.15,legC:0xf8f2e6,hoof:0x5a4638}); }
  function pig(){ return quad({s:1.0,body:0xf4b8b0,ear:'floppy',earC:0xe8a0a0,snout:0xf0a0a0,tail:'curl',lh:0.07,br:0.17,bl:0.19,hr:0.12}); }
  function deer(){ return quad({s:1.0,body:0xd2a070,belly:0xf0dcc0,spots:[0xfff2dc,0xfff2dc,0xfff2dc,0xfff2dc],ear:'side',earC:0xd2a070,snout:0xf0dcc0,antler:false,tail:'puff',tailC:0xfff2dc,lh:0.26,br:0.14,bl:0.24,hr:0.11,legC:0xc29060}); }
  function addAnimal(g,an,x,y,z,ry,ph,mode){ place(an,x,y,z,ry,g); animIdle(an,ph,mode); return an; }
  function addPerson(g,p,x,y,z,ry,ph){ place(p,x,y,z,ry,g); idle(p,ph); return p; }
  function notes(g,x,y,z,n){ // 떠오르는 음표
    var cv=document.createElement('canvas'); cv.width=cv.height=64; var c=cv.getContext('2d'); c.fillStyle='#5a4632'; c.beginPath(); c.ellipse(22,48,11,8,-0.4,0,7); c.fill(); c.fillRect(30,12,5,38); c.beginPath(); c.moveTo(34,12); c.quadraticCurveTo(52,22,44,40); c.quadraticCurveTo(48,26,34,24); c.fill();
    var tex=K.unmirror(new T.CanvasTexture(cv)), arr=[];
    for(var i=0;i<(n||4);i++){ var m=G.curveMat(new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide,color:[0xe86a8a,0x5a9ad0,0xe0a030,0x6ab070][i%4]})); var p=new T.Mesh(GEO.pl,m); p.scale.set(0.22,0.22,1); g.add(p); arr.push({p:p,m:m,ph:i/(n||4)}); }
    A.push(function(t){ arr.forEach(function(q){ var u=(t*0.4+q.ph)%1; q.p.position.set(x+Math.sin(u*7+q.ph*6)*0.25+(q.ph-0.4)*0.5,y+u*1.0,z); q.p.rotation.z=Math.sin(u*9)*0.3; q.m.opacity=u<0.15?u/0.15:(1-u)*1.1; var sc=0.18+0.08*Math.sin(u*3); q.p.scale.set(sc,sc,1); }); }); }

  /* ---------- 이 파일 전용 확장 헬퍼 ---------- */
  function goat(){ return quad({s:0.95,body:0xf2ead8,ear:'side',earC:0xd8c8a8,snout:0xe8dcc0,horn:true,tail:'up',lh:0.2,br:0.16,bl:0.22,hr:0.115,legC:0xe0d4b8,hoof:0x4a3c34}); }
  function mouse(){ return quad({s:0.5,body:0xc4b8ac,ear:'round',earC:0xf0c0c0,snout:0xf0c8c8,tail:'curl',lh:0.02,br:0.12,bl:0.14,hr:0.1}); }
  function stroll(a,x0,x1,z,sp,bob){ var x=x0+Math.random()*(x1-x0), dir=Math.random()<0.5?1:-1, wait=Math.random()*2, y0=a.position.y, ph=Math.random()*6; a.position.set(x,y0,z);
    A.push(function(t,dt){ if(wait>0){ wait-=dt; a.position.y=y0; a.rotation.y+=(0-a.rotation.y)*Math.min(1,dt*5); return; }
      x+=dir*sp*dt; if(x>x1){ x=x1; dir=-1; wait=1.5+Math.random()*3; } if(x<x0){ x=x0; dir=1; wait=1.5+Math.random()*3; }
      a.position.x=x; a.position.y=y0+Math.abs(Math.sin(t*9+ph))*(bob===undefined?0.02:bob); a.rotation.y+=((dir>0?-PI/2:PI/2)-a.rotation.y)*Math.min(1,dt*8); }); }
  function flapBird(b,ph){ var u=b.userData; A.push(function(t){ u.head.rotation.x=Math.sin(t*4+ph)*0.3*(Math.sin(t*0.8+ph)>0.2?1:0.1); u.head.rotation.y=Math.sin(t*0.6+ph)*0.6; }); }
  function horse(c){
    var g=new T.Group(), col=M(c.body), mane=M(c.mane||0x3a2a20), dk=M(0x3a3028), s=c.s||1;
    var body=S(g,col,0,0.5,0.02,0.2,0.21,0.36);
    [[-0.1,-0.24],[0.1,-0.24],[-0.1,0.26],[0.1,0.26]].forEach(function(q){ C(g,col,q[0],0.17,q[1],0.04,0.34); S(g,M(c.sock||0x3a3028),q[0],0.03,q[1]-0.005,0.045,0.035,0.055); });
    var neck=GRP(g,0,0.62,-0.3); neck.rotation.x=-1.0; C(neck,col,0,0.14,0,0.1,0.3); S(g,col,0,0.62,-0.3,0.15,0.17,0.15);
    var head=GRP(neck,0,0.33,-0.02); head.rotation.x=1.25;
    S(head,col,0,0,-0.02,0.11,0.13,0.15); S(head,M(c.snout||c.body),0,-0.06,-0.14,0.07,0.065,0.09); S(head,dk,0,-0.07,-0.22,0.04,0.03,0.02);
    S(head,dk,-0.075,0.03,-0.1,0.02,0.025,0.012); S(head,dk,0.075,0.03,-0.1,0.02,0.025,0.012);
    if(c.blaze) S(head,M(0xfff6ea),0,0.02,-0.115,0.025,0.07,0.015);
    var ears=[]; [-1,1].forEach(function(d){ var e=KN(head,col,d*0.06,0.13,0.0,0.03,0.09); e.rotation.z=-d*0.15; ears.push(e); });
    for(var i=0;i<4;i++) S(neck,mane,0,0.05+i*0.08,0.09,0.045,0.07,0.05);
    S(head,mane,0,0.12,0.01,0.04,0.05,0.07);
    var tail=GRP(g,0,0.6,0.38); C(tail,mane,0,-0.17,0.03,0.035,0.4,[0.1,0,0]);
    g.scale.setScalar(s); g.userData={head:neck,tail:tail,body:body,s:s,ears:ears};
    var ph=Math.random()*6; A.push(function(t){ neck.rotation.x=-1.0+Math.sin(t*0.9+ph)*0.07+(Math.sin(t*0.25+ph)>0.8?0.4:0); tail.rotation.z=Math.sin(t*2+ph)*0.25; ears.forEach(function(e,i){ e.rotation.x=Math.sin(t*3+i+ph)*0.1; }); });
    return g; }
  function crab(){ var g=new T.Group(), r=M(0xe8584a), dk=M(0x3a3028);
    S(g,r,0,0.07,0,0.13,0.07,0.09); [-1,1].forEach(function(d){ C(g,r,d*0.05,0.12,-0.05,0.01,0.06); S(g,M(0xffffff),d*0.05,0.16,-0.05,0.025); S(g,dk,d*0.05,0.16,-0.07,0.012);
      var cl=GRP(g,d*0.15,0.09,-0.07); S(cl,r,0,0,0,0.045,0.04,0.05); S(cl,r,d*0.03,0.03,-0.02,0.03); for(var i=0;i<3;i++) C(g,r,d*(0.11+i*0.02),0.025,0.03*i-0.02,0.008,0.07,[0,0,d*1.2]); });
    return g; }
  function crane(){ var g=new T.Group(), w=M(0xfaf8f4), bl=M(0x2f2f38);
    S(g,w,0,0.42,0,0.12,0.12,0.2); S(g,bl,0,0.42,0.17,0.09,0.06,0.1);
    [-1,1].forEach(function(d){ C(g,M(0x4a4038),d*0.05,0.15,0,0.008,0.32); });
    var neck=GRP(g,0,0.5,-0.14); neck.rotation.x=-0.2; C(neck,w,0,0.2,0,0.025,0.4); var head=GRP(neck,0,0.42,0); S(head,w,0,0,0,0.045); S(head,M(0xd83a3a),0,0.04,-0.01,0.03,0.015,0.03); KN(head,M(0xe8c060),0,-0.01,-0.07,0.012,0.09,[-PI/2,0,0]); S(head,dk0(),-0.025,0.01,-0.04,0.01);
    [-1,1].forEach(function(d){ var wg=S(g,M(0xf0eee8),d*0.12,0.43,0.04,0.03,0.09,0.18); wg.rotation.z=d*0.15; });
    g.userData={head:neck,body:g}; var ph=Math.random()*5; A.push(function(t){ neck.rotation.x=-0.2+Math.sin(t*0.9+ph)*0.12+(Math.sin(t*0.3+ph)>0.85?0.6:0); head.rotation.y=Math.sin(t*0.5+ph)*0.4; });
    return g; }
  function dk0(){ return M(0x3a3028); }
  function butterfly(c){ var g=new T.Group(), wm=M(c,{ds:true,e:c,ei:0.35}), L=GRP(g,0,0,0), Rr=GRP(g,0,0,0);
    PL(L,wm,-0.06,0.01,0,0.12,0.1); PL(Rr,wm,0.06,0.01,0,0.12,0.1); S(g,dk0(),0,0,0,0.012,0.012,0.04);
    var ph=Math.random()*5; A.push(function(t){ var f=Math.sin(t*16+ph)*0.9; L.rotation.y=f; Rr.rotation.y=-f; }); return g; }
  function fly(b,cx,cy,cz,rx,ry,rz,sp,ph){ A.push(function(t){ var a=t*sp+ph; b.position.set(cx+Math.sin(a)*rx,cy+Math.sin(a*2.3)*ry,cz+Math.cos(a*0.7)*rz); b.rotation.y=Math.cos(a)*0.8; b.rotation.z=Math.sin(a*2)*0.2; }); }
  function winB(g,x,y,w,h,sky,fr){ var f=M(fr||0x7a5232); B(g,f,x,y,3.6,w+0.14,h+0.14,0.06); PL(g,M(sky||0xbfe3f4,{e:sky||0xbfe3f4,ei:0.35,ds:true}),x,y,3.56,w,h); B(g,f,x,y,3.54,0.04,h,0.03); B(g,f,x,y,3.54,w,0.04,0.03); }
  function gear(p,x,y,z,r,n,col,spd,ph){ var q=GRP(p,x,y,z), m=M(col); TOR(q,m,0,0,0,r,[0,0,0],r);
    for(var i=0;i<n;i++){ var a=i/n*PI*2; B(q,m,Math.cos(a)*r*1.1,Math.sin(a)*r*1.1,0,r*0.3,r*0.26,r*0.3,[0,0,a]); }
    for(var j=0;j<3;j++) B(q,m,0,0,0,r*1.9,r*0.1,r*0.14,[0,0,j*PI/3]); S(q,M(0x6a5030),0,0,0,r*0.2,r*0.2,r*0.2);
    A.push(function(t){ q.rotation.z=t*spd+(ph||0); }); return q; }
  function crate(p,x,y,z,w,h,d,c){ var q=GRP(p,x,y,z), m=M(c||0xc9a070), dm=M(0x8a6a44); B(q,m,0,h/2,0,w,h,d); B(q,dm,0,h*0.5,-d/2-0.004,w+0.02,0.045,0.01); B(q,dm,0,h*0.12,-d/2-0.004,w+0.02,0.045,0.01); B(q,dm,0,h*0.88,-d/2-0.004,w+0.02,0.045,0.01); return q; }
  function barrel(p,x,z,r,h,c){ var q=GRP(p,x,0,z), m=M(c||0x9a6a40); C(q,m,0,h/2,0,r,h); C(q,M(0x4a3a30),0,h*0.2,0,r*1.03,0.035); C(q,M(0x4a3a30),0,h*0.8,0,r*1.03,0.035); return q; }
  function table(p,x,z,w,d,h,c){ var q=GRP(p,x,0,z), m=M(c||0xc9a070); B(q,m,0,h,0,w,0.06,d); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(s){ B(q,M(0x8a6a44),s[0]*(w/2-0.05),h/2,s[1]*(d/2-0.05),0.05,h,0.05); }); return q; }
  function shelf(p,x,y,z,w,m){ B(p,m||M(0x9a6a40),x,y,z,w,0.04,0.28); }
  function jar(p,x,y,z,c,s){ s=s||1; C(p,M(c,{r:0.4}),x,y+0.07*s,z,0.05*s,0.14*s); C(p,M(0xf4ecd8),x,y+0.15*s,z,0.052*s,0.03*s); }
  function mist(p,x,y,z,n,col){ var arr=[]; for(var i=0;i<n;i++){ var m=S(p,M(col||0xffffff,{op:0.5}),x,y,z,0.04); arr.push({m:m,ph:i/n}); }
    A.push(function(t){ arr.forEach(function(q){ var u=(t*0.5+q.ph)%1; q.m.position.set(x+Math.sin(u*5+q.ph*9)*0.05,y+u*0.5,z+Math.sin(q.ph*20)*0.04); var s=0.03+u*0.08; q.m.scale.set(s,s,s); }); }); }
  function drip(p,x,y0,z,h,col){ var d=S(p,M(col||0x8ac4e8,{e:0x6ab0e0,ei:0.4}),x,y0,z,0.015,0.025,0.015), ph=Math.random(); A.push(function(t){ var u=(t*0.9+ph)%1; d.position.y=y0-u*u*h; d.visible=u<0.95; }); }
  function netTex(){ var cv=document.createElement('canvas'); cv.width=cv.height=128; var c=cv.getContext('2d'); c.strokeStyle='#d8c690'; c.lineWidth=3; for(var i=-128;i<256;i+=16){ c.beginPath(); c.moveTo(i,0); c.lineTo(i+128,128); c.stroke(); c.beginPath(); c.moveTo(i+128,0); c.lineTo(i,128); c.stroke(); } var t=new T.CanvasTexture(cv); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(3,4); return t; }
  function glow(c,i){ return M(c,{e:c,ei:i||0.9,r:0.5}); }
  function oar(p,x,y,z,len,a){ var q=GRP(p,x,y,z); q.rotation.z=a; B(q,M(0xb98c58),0,0,0,0.05,len,0.04); B(q,M(0xd8b078),0,len/2,0,0.15,0.34,0.03); B(q,M(0x8a6a44),0,-len/2,0,0.09,0.06,0.06); return q; }
  function sign(g,lines,x,y,w,h,bg,fg,o){ o=o||{}; return board(g,lines,{w:o.w||640,h:o.h||Math.round(640*h/w),bg:bg,fg:fg,border:o.border||'#e8d6a8',bw:10,size:o.size||0.2,top:o.top||0.34,lh:o.lh||0.42,firstBig:o.fb!==false},x,y,w,h,o.fc||0x6a4a30); }
  function sit(p,h){ sitPose(p,h); }
  function walker(g,o,x0,x1,z,sp,ph){ var p=person(o); place(p,x0,0,z,0,g); pacer(p,x0,x1,z,sp,0); return p; }
  function fpanel(p,lines,o,x,y,z,w,h){ var m=K.panel(K.textTex(lines,o),w,h); m.position.set(x,y,z); p.add(m); return m; }
  function A_sway(q,i){ A.push(function(t){ q.rotation.z=Math.sin(t*1.2+i*1.4)*0.06; }); }

  function M(c,o){ o=o||{}; var k=c+'|'+(o.e||'')+'|'+(o.ei||'')+'|'+(o.op||'')+'|'+(o.ds?1:0)+'|'+(o.r||'');
    if(MC[k]) return MC[k];
    var m=K.mat(c,{roughness:o.r||0.9,opacity:o.op,transparent:!!o.op});
    if(o.e){ m.emissive=new T.Color(o.e); m.emissiveIntensity=o.ei||0.6; } else { m.emissive=new T.Color(c).multiplyScalar(0.2); }
    if(o.ds) m.side=T.DoubleSide; if(o.op) m.depthWrite=false;
    return (MC[k]=m); }

  /* ========== 보트하우스 ========== */
  function boat(p,c,x,y,z,L,ry){ var b=GRP(p,x,y,z); b.rotation.y=ry||0; S(b,M(c),0,0,0,L,L*0.24,L*0.38); S(b,M(0xd8b078),0,L*0.14,0,L*0.92,L*0.08,L*0.32);
    B(b,M(0x9a6a40),0,L*0.2,0,0.05,0.04,L*0.55); B(b,M(0x9a6a40),L*0.4,L*0.2,0,0.05,0.04,L*0.5); S(b,M(0xffffff),0,-L*0.02,-L*0.34,L*0.9,L*0.05,L*0.04);
    for(var i=0;i<2;i++){ B(p,M(0x6a4a30),x+(i?0.55:-0.55)*L*1.1,y-0.5,z,0.1,1.0,0.1); B(p,M(0x6a4a30),x+(i?0.55:-0.55)*L*1.1,y-0.25,z,0.1,0.06,L*0.9); }
    return b; }
  R.boathouse=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0x8a6c4c,0xa4c0c8,{rug:0x3a6a8a,side:0x92aeb8,base:0x5a4430});
    var dw=M(0x6a4a30);
    for(var i=0;i<12;i++) B(g,M(i%2?0x8aa2aa:0x9db4bb),-2.5+i*0.46,1.4,3.6,0.44,2.8,0.02);
    sign(g,['보트하우스','노 · 그물 · 구명조끼'],0,2.55,1.8,0.62,'#2f5a78','#fdf4e0',{size:0.17,top:0.32,lh:0.44});
    boat(g,0xd8584a,-1.65,1.0,3.2,0.58,0.1); boat(g,0x3a7ab0,1.65,1.0,3.2,0.52,-0.1);
    oar(g,0,1.55,3.5,1.5,0.55); oar(g,0,1.55,3.5,1.5,-0.55); S(g,M(0xe8584a),0,1.55,3.45,0.07);
    var net=new T.Mesh(GEO.pl,G3.curveMat(new T.MeshStandardMaterial({map:netTex(),transparent:true,side:T.DoubleSide,roughness:1}))); net.scale.set(0.95,1.25,1); net.position.set(-0.95,1.35,3.56); g.add(net);
    for(var k=0;k<3;k++){ S(g,M([0xe8584a,0xf4d56a,0xffffff][k]),-1.2+k*0.25,0.95+k*0.04,3.54,0.05); }
    [0.75,1.15,1.55].forEach(function(x,i){ B(g,dw,x,2.0,3.55,0.04,0.04,0.1); var v=GRP(g,x,1.78,3.5); TP(v,M(i==1?0xf4d56a:0xf08a3a),0,0,0,0.12,0.36); B(v,M(0xffffff),0,0.03,-0.1,0.2,0.04,0.02); });
    TOR(g,M(0xf08a3a),1.0,1.0,3.55,0.24,[0,0,0]); [0,1,2,3].forEach(function(q){ B(g,M(0xffffff),1.0+Math.cos(q*PI/2)*0.24,1.0+Math.sin(q*PI/2)*0.24,3.55,0.1,0.1,0.04,[0,0,q*PI/2]); });
    var buoys=[]; [[-2.3,2.3],[-2.1,2.05],[-2.5,2.0]].forEach(function(q,i){ var bq=GRP(g,q[0],q[1],3.5); C(bq,M(0xd8c090),0,-0.14,0,0.008,0.3); S(bq,M(i%2?0xffffff:0xe8584a),0,-0.32,0,0.08,0.1,0.08); S(bq,M(i%2?0xe8584a:0xffffff),0,-0.32,0,0.082,0.03,0.082); buoys.push(bq); });
    A.push(function(t){ buoys.forEach(function(b,i){ b.rotation.z=Math.sin(t*1.4+i*1.7)*0.07; }); });
    var bench=table(g,0.1,3.3,0.95,0.5,0.78,0xb98c58); B(bench,M(0xd8b078),0.15,0.84,0,0.5,0.04,0.2); B(bench,M(0xc0c4c8),-0.25,0.83,0.05,0.12,0.03,0.04); S(bench,M(0xe8584a),-0.3,0.87,-0.1,0.05);
    var an=GRP(g,-0.75,0,3.3); an.rotation.z=0.1; C(an,M(0x5a606a),0,0.5,0,0.025,1.0); B(an,M(0x5a606a),0,0.85,0,0.4,0.05,0.05); TOR(an,M(0x5a606a),0,1.04,0,0.07,[0,0,0]); var arc=new T.Mesh(GEO.sm,M(0x5a606a)); arc.scale.set(0.25,0.25,0.25); arc.rotation.z=PI; arc.position.set(0,0.2,0); an.add(arc);
    barrel(g,-2.45,2.0,0.2,0.55,0x7a5a3a); barrel(g,2.45,1.6,0.2,0.55,0x5a7a8a);
    for(var r=0;r<3;r++) TOR(g,M(0xd8c090),2.45,0.07+r*0.09,2.4,0.2,[PI/2,0,0],0.2);
    var lan=lantern(g,0.9,2.2,3.45,1.3), lan2=lantern(g,-0.9,2.2,3.45,1.3); A.push(function(t){ lan.rotation.z=Math.sin(t*1.1)*0.05; lan2.rotation.z=Math.sin(t*1.1+2)*0.05; });
    light(g,0xffd9a0,1.0,8,0,2.2,2.2);
    var fm=person({cloth:0xf0c030,pant:0x3a5a7a,hair:0xd8d4d0,beard:true,hat:'sailor',k:1.05,shoe:0x3a3a40}); place(fm,0,0,2.75,0,g); pacer(fm,-0.9,0.9,2.75,0.22,0);
    var gl=bird({body:0xfafafa,wing:0x9aa8b8,beak:0xf0b030,s:1.1}); place(gl,-1.65,1.28,3.2,0,g); flapBird(gl,0);
    var gl2=bird({body:0xfafafa,wing:0x9aa8b8,beak:0xf0b030,s:0.95}); place(gl2,0,0,2.3,0,g); stroll(gl2,-1.2,1.2,2.3,0.12,0.015); flapBird(gl2,2);
    return finish(g); };

  /* ========== 해변 카페 ========== */
  R.beachcafe=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0xc4a67a,0x82d0c8,{rug:0xf08a7a,side:0x72c0b8,base:0xf4e4c0});
    var cor=M(0xf0786a);
    for(var i=0;i<8;i++){ B(g,M(i%2?0xfff0c8:0xf0786a),-2.45+i*0.7,2.62,3.56,0.35,0.3,0.03); S(g,M(i%2?0xfff0c8:0xf0786a),-2.45+i*0.7,2.46,3.54,0.18,0.1,0.03); }
    sign(g,['해변 카페','시원한 스무디 · 3,000'],0,1.95,1.9,0.62,'#f0786a','#fffdf0',{size:0.17,top:0.33,lh:0.44,border:'#fff0c8'});
    var bar=GRP(g,0,0,3.18); B(bar,cor,0,0.45,0,2.3,0.9,0.5); B(bar,M(0xe8c888),0,0.93,-0.02,2.45,0.07,0.62); for(var i=0;i<6;i++) B(bar,M(i%2?0xfff0c8:0xf4d56a),-1.0+i*0.4,0.4,-0.26,0.3,0.7,0.02);
    var bl=GRP(bar,-0.6,0.97,0); C(bl,M(0xe0e8ec,{op:0.7}),0,0.15,0,0.09,0.3); C(bl,M(0xf06a9a),0,0.1,0,0.085,0.2); C(bl,M(0x4a4a50),0,0.33,0,0.1,0.05); C(bl,M(0x4a4a50),0,-0.01,0,0.11,0.04);
    var bw=GRP(bar,0.55,0.97,0); C(bw,M(0xfff0d8),0,0.05,0,0.17,0.1); [[0xf08a3a,-0.06,0.06],[0xe8584a,0.07,0.04],[0x9ac84a,0.0,0.09],[0xf4d56a,-0.1,0.0]].forEach(function(q){ S(bw,M(q[0]),q[1],0.12,q[2]-0.03,0.06); });
    [[0.0,0xf06a9a],[0.2,0x9ac84a],[0.4,0xf4d56a]].forEach(function(q){ C(bar,M(0xe0e8ec,{op:0.75}),-0.15+q[0],1.08,-0.1,0.045,0.2); C(bar,M(q[1]),-0.15+q[0],1.05,-0.1,0.04,0.12); C(bar,M(0xe8584a),-0.15+q[0]+0.01,1.2,-0.1,0.008,0.14); });
    [[-2.1,0xf0786a,0.14],[-1.8,0x5ac0d8,-0.1],[-1.55,0xf4d56a,0.06]].forEach(function(q,i){ var sb=S(g,M(q[1]),q[0],1.0+i*0.06,3.35-i*0.03,0.17,1.0+i*0.06,0.035); sb.rotation.z=q[2]; S(g,M(0xffffff),q[0]+q[2]*0.1,1.1+i*0.06,3.31-i*0.03,0.04,0.7,0.036).rotation.z=q[2]; });
    [1.25,2.45].forEach(function(x){ C(g,M(0x9a6a40),x,0.7,3.1,0.05,1.4); });
    var hm=GRP(g,1.85,0.85,3.1); S(hm,M(0xf4a8a0),0,0,0,0.62,0.07,0.2); S(hm,M(0xfff0c8),0,0.03,0,0.5,0.03,0.14); S(hm,M(0xf4d56a),-0.3,0.08,0,0.1,0.05,0.12);
    A.push(function(t){ hm.rotation.z=Math.sin(t*0.9)*0.04; hm.position.y=0.85+Math.sin(t*0.9)*0.01; });
    var palm=GRP(g,-2.35,0,2.55); C(palm,M(0xc9a070),0,0.15,0,0.16,0.3); C(palm,M(0x9a6a40),0.06,0.8,0,0.05,1.1,[0,0,-0.15]); for(var i=0;i<6;i++){ var a=i/6*PI*2; var lf=S(palm,M(i%2?0x5ab06a:0x6ac07a),0.1+Math.cos(a)*0.28,1.4,Math.sin(a)*0.28,0.3,0.04,0.09); lf.rotation.y=-a; lf.rotation.z=0.25; }
    S(palm,M(0xf4d56a),0.1,1.33,0.0,0.07); S(palm,M(0xf4d56a),0.0,1.33,-0.05,0.07);
    var um=GRP(g,2.4,0,2.35); C(um,M(0xf4ecd8),0,0.75,0,0.025,1.5); KN(um,M(0xf0786a),0,1.58,0,0.6,0.28); KN(um,M(0xfff0c8),0,1.58,0,0.4,0.29); S(um,M(0xf4d56a),0,1.76,0,0.04);
    B(g,M(0x5ac0d8),-2.35,0.2,1.6,0.5,0.4,0.34); B(g,M(0xffffff),-2.35,0.42,1.6,0.52,0.06,0.36);
    var ball=S(g,M(0xf0786a),2.0,0.18,1.7,0.17); S(g,M(0xffffff),2.0,0.18,1.7,0.171,0.03,0.171);
    for(var i=0;i<13;i++){ var x=-2.4+i*0.4; S(g,glow([0xffd870,0xff9a8a,0x9ae0ff,0xffe8a0][i%4],0.9),x,2.28-Math.sin(i/12*PI)*0.0,3.52,0.045); }
    light(g,0xffe0b0,0.9,8,0,2.2,2.2);
    var ba=person({cloth:0xffffff,pant:0x4a8aa0,hair:0x6a3a28,hairStyle:'bun',hat:'cap',hatC:0xf0786a,k:1.08,apron:0x5ac0d8}); place(ba,0,0,3.55,0,g); pacer(ba,-0.85,0.85,3.55,0.3,0);
    var pr=bird({body:0xe04a3a,wing:0x3aa0d0,beak:0xf0d060,belly:0xf4d56a,s:1.3}); place(pr,-1.0,1.05,3.18,0,g); flapBird(pr,1); C(g,M(0x9a6a40),-1.0,1.0,3.18,0.02,0.12);
    var cr=crab(); place(cr,0,0,2.35,0,g); stroll(cr,-1.4,1.4,2.35,0.15,0.01);
    return finish(g); };

  /* ========== 서핑샵 ========== */
  R.surfshop=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0xb89a70,0xf4dca8,{rug:0x4ab0c8,side:0xe8c890,base:0x8a6a44});
    var cols=[0xf0786a,0x5ac0d8,0xf4d56a,0x8ad08a,0xf0a050,0xb898e0,0xffffff];
    sign(g,['서핑샵','보드 · 슈트 대여'],0,2.65,1.9,0.55,'#2a7a9a','#fdf4e0',{size:0.17,top:0.33,lh:0.44});
    B(g,M(0x8a6a44),0,1.9,3.57,4.6,0.05,0.05); B(g,M(0x8a6a44),0,0.62,3.57,4.6,0.05,0.05);
    for(var i=0;i<7;i++){ var x=-2.1+i*0.7, h=0.9+((i*37)%5)*0.06; var bd=S(g,M(cols[i]),x,1.25,3.5,0.15,h,0.035); bd.rotation.z=((i%3)-1)*0.03; S(g,M(cols[(i+3)%7]),x,1.25+h*0.2,3.47,0.04,h*0.55,0.036).rotation.z=((i%3)-1)*0.03; S(g,M(0xffffff),x,1.25+h*0.7,3.47,0.1,0.02,0.036); }
    var ct=GRP(g,0,0,3.1); B(ct,M(0x3a9ab8),0,0.45,0,1.7,0.9,0.5); B(ct,M(0xe8c888),0,0.93,0,1.85,0.07,0.6);
    var reg=GRP(ct,0.55,0.97,0); B(reg,M(0xe8e4d8),0,0.07,0,0.3,0.14,0.22); B(reg,glow(0x8adca0,0.6),0,0.2,0.02,0.2,0.12,0.02);
    fpanel(ct,['대여 5,000원'],{w:512,h:160,bg:'#f4d56a',fg:'#2a7a9a',size:0.32,top:0.5,lh:1,border:'#fff0c8'},0,0.5,-0.27,1.1,0.34);
    var wt=table(g,-1.85,2.7,0.7,0.4,0.62,0xc9a070); [0xf0786a,0xf4d56a,0x5ac0d8,0x8ad08a].forEach(function(c,i){ B(wt,M(c),-0.25+i*0.17,0.69,0,0.12,0.06,0.1); }); S(wt,M(0xffffff),0.3,0.7,0.1,0.06,0.04,0.06);
    C(g,M(0x6a5a48),1.85,1.7,3.35,0.02,1.4,[0,0,PI/2]);
    [1.4,1.8,2.2].forEach(function(x,i){ var w=GRP(g,x,1.7,3.35), wc=M([0x2a2a34,0x2a6a9a,0xf0786a][i]); B(w,M(0x6a5a48),0,0,0,0.02,0.1,0.02); TP(w,wc,0,-0.28,0,0.14,0.5); [-1,1].forEach(function(d){ C(w,wc,d*0.13,-0.25,0,0.04,0.34,[0,0,d*0.25]); }); S(w,M(0x2a2a34),0,-0.05,0,0.07); A_sway(w,i); });
    S(g,M(0xf0786a),2.35,0.17,2.1,0.17); S(g,M(0xffffff),2.35,0.17,2.1,0.171,0.03,0.171);
    var neon=S(g,glow(0xff6aa0,1.2),-2.2,2.2,3.5,0.14,0.14,0.03); S(g,glow(0x6ae0ff,1.2),-1.9,2.3,3.5,0.1,0.1,0.03);
    A.push(function(t){ neon.material.emissiveIntensity=0.9+Math.sin(t*3)*0.3; });
    plant(g,-2.4,3.2,1.2);
    light(g,0xfff0c8,0.9,8,0,2.2,2.2);
    var sf=person({cloth:0xf08a4a,pant:0x2a6a9a,hair:0xf0d070,hairStyle:'long',k:1.05,skin:0xe8b890,shoe:0xd8c8a0}); place(sf,0,0,3.5,0,g); pacer(sf,-0.7,0.7,3.5,0.25,0);
    var dg=dog({body:0xe8c070,earC:0xc89a50,snout:0xf4dca8,scarf:0x5ac0d8}); place(dg,0.9,0,2.2,0,g); stroll(dg,-1.2,1.4,2.2,0.2,0.02); animIdle(dg,1,'wag');
    return finish(g); };

  /* ========== 풍차 방앗간 ========== */
  function sack(p,x,y,z,c,s){ s=s||1; var q=GRP(p,x,y,z); S(q,M(c||0xf4ecd8),0,0.13*s,0,0.17*s,0.14*s,0.12*s); S(q,M(c||0xf4ecd8),0,0.27*s,0,0.08*s,0.06*s,0.07*s); C(q,M(0xb89a60),0,0.24*s,0,0.075*s,0.025*s); return q; }
  R.windmill=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0x947454,0xdcc49c,{rug:0xc8a878,side:0xc8b088,base:0x6a4a30});
    var wd=M(0x8a6040), dw=M(0x6a4a30);
    [-2.4,-1.2,1.2,2.4].forEach(function(x){ B(g,dw,x,1.45,3.56,0.16,2.9,0.08); }); B(g,dw,0,2.2,3.56,5.4,0.12,0.08); B(g,dw,0,0.9,3.56,5.4,0.1,0.08);
    sign(g,['방앗간','오늘 빻은 밀가루'],0,2.62,1.7,0.55,'#8a5a3a','#fdf4e0',{size:0.17,top:0.33,lh:0.44});
    winB(g,-1.75,1.55,0.85,0.85,0xcfe8f4,0x7a5232);
    var sails=GRP(g,-1.75,1.55,3.5); for(var i=0;i<4;i++){ var a=GRP(sails,0,0,0); a.rotation.z=i*PI/2; B(a,wd,0,0.34,0,0.05,0.68,0.03); B(a,M(0xf4ecd8),0.07,0.4,0.0,0.1,0.4,0.015); } S(sails,dw,0,0,-0.02,0.05);
    A.push(function(t){ sails.rotation.z=-t*0.5; });
    gear(g,1.3,2.05,3.5,0.46,10,0xb9894e,0.45,0); gear(g,1.95,1.38,3.5,0.34,8,0xa07840,-0.61,0.3); gear(g,0.55,1.55,3.5,0.28,8,0xc09a5a,-0.75,0);
    // 맷돌
    var st=GRP(g,-0.1,0,3.0); C(st,M(0x9a9a98),0,0.12,0,0.78,0.24); TOR(st,wd,0,0.18,0,0.8,[PI/2,0,0],0.8);
    var run=GRP(st,0,0.32,0); C(run,M(0xb4b2ae),0,0,0,0.66,0.16); for(var i=0;i<6;i++) B(run,M(0x8a8884),0,0.085,0,0.62,0.012,0.04,[0,i*PI/6,0]); S(run,M(0x6a5a48),0,0.1,0,0.1,0.06,0.1);
    A.push(function(t){ run.rotation.y=t*0.8; });
    DISC(g,M(0xfffaf0),-0.1,3.0,0.95,0.014);
    C(g,M(0x6a4a30),-0.1,0.95,3.0,0.045,1.9);
    var hop=GRP(g,-0.1,1.25,3.0); hop.rotation.x=PI; TP(hop,wd,0,0,0,0.38,0.5); var hp=GRP(g,-0.1,1.28,3.0); TP(hp,wd,0,0.15,0,0.34,0.3); C(hp,M(0xf0d070),0,0.36,0,0.28,0.02);
    for(var i=0;i<3;i++){ var gr=S(g,M(0xf0d070),-0.1,1.0,3.0,0.03), ph=i/3; A.push((function(gr,ph){ return function(t){ var u=(t*0.8+ph)%1; gr.position.y=1.0-u*0.62; gr.visible=true; }; })(gr,ph)); }
    A.push(function(t){ hop.position.x=-0.1+Math.sin(t*20)*0.004; });
    B(g,wd,-0.55,0.68,2.95,0.04,1.3,0.04); B(g,wd,0.35,0.68,2.95,0.04,1.3,0.04);
    // 계단
    for(var i=0;i<8;i++){ B(g,wd,2.5,0.1+i*0.17,1.0+i*0.28,0.42,0.06,0.3); B(g,dw,2.5,(0.1+i*0.17)/2,1.0+i*0.28,0.4,0.1+i*0.17,0.3); }
    [1.0,2.0,3.1].forEach(function(z,i){ B(g,dw,2.32,0.6+i*0.4,z,0.05,1.2,0.05); }); B(g,dw,2.32,1.0,2.0,0.04,0.04,2.4,[-0.55,0,0]);
    // 밀가루 자루
    sack(g,-2.45,0,2.3,0xf4ecd8,1.1); sack(g,-2.45,0,2.7,0xe8e0cc,1.1); sack(g,-2.45,0.3,2.5,0xf4ecd8,1.0); sack(g,-2.2,0,3.1,0xf4ecd8,1.0); sack(g,1.0,0,3.3,0xf4ecd8,1.0); sack(g,1.3,0,3.3,0xe8e0cc,1.0); sack(g,1.15,0.27,3.3,0xf4ecd8,1.0);
    var ws=GRP(g,-1.1,0,3.35); B(ws,wd,0,0.12,0,0.5,0.24,0.35); S(ws,M(0xfffaf0),0,0.25,0,0.22,0.06,0.15);
    lantern(g,-1.1,2.45,3.45,1.2); light(g,0xffd9a0,1.0,8,0,2.1,2.2);
    var mi=person({cloth:0xe8e0d0,pant:0x6a5a48,hair:0x9a8a78,beard:true,hat:'cap',hatC:0xd8d0c0,apron:0xffffff,k:1.05}); place(mi,0.5,0,2.75,0,g); pacer(mi,-1.0,1.2,2.75,0.2,0);
    var m1=mouse(); place(m1,0,0,2.3,0,g); stroll(m1,-1.8,1.8,2.3,0.14,0.012); animIdle(m1,1);
    var m2=mouse(); place(m2,0,0,2.0,0,g); stroll(m2,-1.8,1.8,2.0,0.1,0.012); animIdle(m2,2);
    return finish(g); };

  /* ========== 온실 ========== */
  function potPlant(p,x,y,z,t,c){ var q=GRP(p,x,y,z), tc=M(0xc98a5a); C(q,tc,0,0.07,0,0.07,0.14); C(q,M(0x5a4030),0,0.14,0,0.065,0.02);
    if(t===0){ for(var i=0;i<4;i++){ var l=S(q,M(i%2?0x5ab06a:0x7ac47a),(i-1.5)*0.05,0.24,0,0.05,0.12,0.03); l.rotation.z=(i-1.5)*0.35; } }
    else if(t===1){ C(q,M(0x5a9a5a),0,0.25,0,0.008,0.22); S(q,M(c||0xf06a9a),0,0.37,0,0.07); S(q,M(0xf4d56a),0,0.37,-0.05,0.03); S(q,M(0x5ab06a),0.06,0.2,0,0.07,0.02,0.04); }
    else if(t===2){ KN(q,M(0x4a9a5a),0,0.3,0,0.11,0.28); KN(q,M(0x5ab06a),0,0.36,0,0.08,0.22); }
    else if(t===3){ C(q,M(0x6ab070),0,0.25,0,0.05,0.22); C(q,M(0x6ab070),0.07,0.27,0,0.03,0.12,[0,0,-0.8]); S(q,M(0xf06a9a),0,0.37,0,0.03); }
    else { S(q,M(0x5ab06a),0,0.25,0,0.1,0.1,0.08); S(q,M(0xe8584a),-0.05,0.23,-0.06,0.035); S(q,M(0xe8584a),0.06,0.3,-0.05,0.035); S(q,M(0xe8584a),0.02,0.2,-0.07,0.03); }
    return q; }
  R.greenhouse=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0x8a8a78,0xcfe8dc,{rug:0xa8d09a,side:0xc2e0d4,base:0xe8f0ea});
    var fr=M(0xf4f8f4);
    [-2.2,-1.1,0,1.1,2.2].forEach(function(x){ B(g,fr,x,1.45,3.57,0.06,2.9,0.04); }); [0.9,1.8,2.75].forEach(function(y){ B(g,fr,0,y,3.57,5.5,0.05,0.04); });
    for(var i=0;i<3;i++){ var z=3.0+i*0.22, h=0.45+i*0.42; B(g,M(0xb98c58),0,h/2,z,4.6,h,0.4); B(g,M(0x8a6a44),0,h+0.01,z,4.7,0.04,0.46); }
    var cs=[0xf06a9a,0xf4d56a,0xf08a5a,0xb898e0,0xffffff];
    for(var i=0;i<9;i++) potPlant(g,-2.1+i*0.52,0.47,3.0,(i*3)%5,cs[i%5]);
    for(var i=0;i<9;i++) potPlant(g,-2.1+i*0.52+0.2,0.89,3.22,(i*2+1)%5,cs[(i+2)%5]);
    for(var i=0;i<8;i++) potPlant(g,-1.9+i*0.54,1.31,3.44,(i*4+2)%5,cs[(i+4)%5]);
    sign(g,['온실','물 · 햇빛 · 사랑'],0,2.4,1.5,0.5,'#4a8a5a','#fdfaf0',{size:0.17,top:0.33,lh:0.44,border:'#f4f8f4'});
    var vines=[]; [-1.9,-1.0,1.0,1.9].forEach(function(x,i){ var v=GRP(g,x,2.8,3.3); C(v,M(0x8a6a44),0,0,0,0.005,0.05); TP(v,M(0xb98c58),0,-0.08,0,0.1,0.12); for(var k=0;k<6;k++) S(v,M(k%2?0x5ab06a:0x7ac47a),(k%2?0.03:-0.03),-0.2-k*0.1,0,0.06-k*0.004,0.05,0.03); S(v,M(0xf06a9a),0.04,-0.45,0,0.03); vines.push(v); });
    A.push(function(t){ vines.forEach(function(v,i){ v.rotation.z=Math.sin(t*0.9+i*1.7)*0.06; }); });
    C(g,M(0x8aa0b0),0,2.68,3.5,0.03,4.8,[0,0,PI/2]);
    [-1.45,1.45].forEach(function(x){ C(g,M(0x6a8090),x,2.62,3.5,0.02,0.08); mist(g,x,2.4,3.4,5); });
    var sink=GRP(g,-2.4,0,2.4); B(sink,M(0xa8a8a0),0,0.4,0,0.5,0.8,0.7); B(sink,M(0x7a9aa8),0,0.82,0,0.4,0.05,0.6); C(sink,M(0xc0c4c8),0,1.05,0.25,0.02,0.4); C(sink,M(0xc0c4c8),0,1.25,0.1,0.02,0.3,[PI/2,0,0]);
    var wc=GRP(g,-2.4,0.86,2.3); C(wc,M(0xf4d56a),0,0.1,0,0.1,0.2); C(wc,M(0xf4d56a),-0.12,0.15,0,0.02,0.18,[0,0,0.9]); TOR(wc,M(0xf4d56a),0.1,0.14,0,0.07,[0,PI/2,0]);
    for(var r=0;r<3;r++) TOR(g,M(0x4aa06a),2.4,0.05+r*0.08,2.3,0.16,[PI/2,0,0],0.16); B(g,M(0x8a6a44),2.45,0.2,2.8,0.3,0.4,0.2); B(g,M(0x5a4030),2.45,0.42,2.8,0.28,0.05,0.18);
    var shv=GRP(g,2.5,0,3.3); C(shv,M(0x8a6a44),0,0.6,0,0.02,1.2); B(shv,M(0x9aa0a8),0,1.25,0,0.14,0.2,0.02);
    light(g,0xfff4d0,0.9,8,0,2.3,2.2);
    var ga=person({cloth:0x7ac47a,pant:0x6a5a48,hair:0x8a5a3a,hairStyle:'pig',hat:'straw',hatC:0xf0786a,apron:0xf4ecd8,k:1.05}); place(ga,0,0,2.7,0,g); pacer(ga,-1.2,1.2,2.7,0.22,0);
    [0xf4a030,0x6ab0f0,0xf06a9a].forEach(function(c,i){ var b=butterfly(c); g.add(b); fly(b,-0.6+i*0.8,1.3+i*0.3,2.0,0.9,0.15,0.4,0.6+i*0.15,i*2); });
    return finish(g); };

  /* ========== 닭장 ========== */
  R.coop=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0xa88c58,0xe2b684,{rug:0xe8c870,side:0xd2a674,base:0x7a5a38});
    var wd=M(0x9a6a40), dw=M(0x6a4a30);
    for(var i=0;i<12;i++) B(g,M(i%2?0xd8a876:0xe6bc8a),-2.5+i*0.46,1.4,3.6,0.44,2.8,0.02);
    sign(g,['닭장','오늘의 달걀 12개'],0,2.4,1.8,0.6,'#f4e4b0','#8a4a2a',{size:0.17,top:0.33,lh:0.44,border:'#b98c58'});
    var cub=GRP(g,0,0,3.4); B(cub,dw,0,0.9,0.12,2.6,1.1,0.04);
    [-1.3,-0.65,0,0.65,1.3].forEach(function(x){ B(cub,wd,x,0.9,0,0.06,1.1,0.3); }); [0.35,0.8,1.25].forEach(function(y){ B(cub,wd,0,y,0,2.7,0.05,0.32); });
    for(var r=0;r<2;r++) for(var c=0;c<4;c++){ var x=-0.97+c*0.65, y=0.38+r*0.45; S(cub,M(0xf0d070),x,y+0.03,0,0.24,0.04,0.12); if((r+c)%2===0){ S(cub,M(0xfaf6ee),x-0.06,y+0.08,-0.03,0.05,0.065,0.05); S(cub,M(0xe0b080),x+0.05,y+0.08,0.0,0.05,0.065,0.05); } }
    [-1.3,1.3].forEach(function(x){ B(cub,dw,x,0.17,0,0.08,0.34,0.3); });
    var h1=bird({body:0xf8f4ea,wing:0xe0d4bc,beak:0xf0a040,comb:true,s:0.75}); place(h1,-0.97+0.65*1,0.8+0.04,3.4,0,g); flapBird(h1,0);
    var h2=bird({body:0xc88a50,wing:0xa86a38,beak:0xf0a040,comb:true,s:0.75}); place(h2,-0.97+0.65*3,0.35+0.04,3.4,0,g); flapBird(h2,1.5);
    C(g,wd,-1.85,1.15,3.3,0.03,1.0,[0,0,PI/2]); C(g,wd,-2.35,0.6,3.3,0.03,1.2); C(g,wd,-1.35,0.6,3.3,0.03,1.2);
    B(g,dw,2.05,0.12,2.1,0.5,0.24,0.5); B(g,M(0xf0d070),2.05,0.26,2.1,0.46,0.06,0.46);   // hay bale
    [[2.0,0.12,3.2],[2.5,0.12,3.2],[2.25,0.38,3.2]].forEach(function(q){ B(g,M(0xe0c060),q[0],q[1],q[2],0.5,0.25,0.45); B(g,dw,q[0]-0.12,q[1],q[2]-0.23,0.02,0.26,0.01); B(g,dw,q[0]+0.12,q[1],q[2]-0.23,0.02,0.26,0.01); });
    var bk=GRP(g,-2.35,0,2.4); TP(bk,M(0xc9a060),0,0.12,0,0.18,0.24); for(var i=0;i<5;i++) S(bk,M(i%2?0xfaf6ee:0xe0b080),(i-2)*0.06,0.26,(i%2)*0.04,0.055,0.07,0.055); var hd=TOR(bk,M(0xb98c58),0,0.28,0,0.14,[0,0,0]); hd.rotation.set(0,0,0);
    var tr=GRP(g,0.9,0,2.55); B(tr,wd,0,0.1,0,0.8,0.14,0.2); B(tr,M(0xe8d090),0,0.18,0,0.7,0.03,0.14);
    var wb=GRP(g,1.3,0,3.0); TP(wb,M(0x6a8aa8),0,0.14,0,0.15,0.28);
    sign(g,['달걀','1판 5,000'],-1.95,1.6,0.62,0.5,'#fdf4e0','#8a4a2a',{size:0.2,top:0.36,lh:0.4,border:'#b98c58'}); winB(g,2.0,1.6,0.6,0.7,0xbfe3f4,0x8a5a30);
    for(var i=0;i<4;i++) S(g,M(0xf4d56a),-1.0+i*0.07,0.1,2.35,0.0);
    lantern(g,-1.45,2.3,3.45,1.2); light(g,0xffd9a0,1.0,8,0,2.2,2.2);
    var fg=person({cloth:0xf0786a,pant:0x5a7aa0,hair:0x6a3a28,hairStyle:'pig',hat:'straw',hatC:0xf4d56a,k:0.98,skirt:0x5a7aa0}); place(fg,0,0,2.8,0,g); pacer(fg,-1.0,1.0,2.8,0.2,0);
    [[0xf8f4ea,0xe0d4bc,2.35],[0xb87a40,0x985a2a,2.05]].forEach(function(q,i){ var h=bird({body:q[0],wing:q[1],beak:0xf0a040,comb:true,s:0.85}); place(h,0,0,q[2],0,g); stroll(h,-1.8,1.8,q[2],0.1+i*0.03,0.02); flapBird(h,i*2); });
    [2.2,1.9].forEach(function(z,i){ var c=bird({body:0xffe36a,beak:0xf0a040,s:0.45}); place(c,0,0,z,0,g); stroll(c,-1.9,1.9,z,0.16,0.04); flapBird(c,i); });
    return finish(g); };

  /* ========== 마구간 ========== */
  R.stable=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0x8f7a5a,0xe6cfa6,{rug:0xe0c070,side:0xd6bc90,base:0x6a4a30});
    var wd=M(0xa87848), dw=M(0x6a4a30);
    for(var i=0;i<12;i++) B(g,M(i%2?0xdcc296:0xe8d2aa),-2.5+i*0.46,1.4,3.6,0.44,2.8,0.02);
    sign(g,['마구간','말들이 쉬는 곳'],0,2.55,1.7,0.55,'#7a4a2a','#fdf0d0',{size:0.17,top:0.33,lh:0.44});
    var names=['별이','초코','봄이'], hc=[0xa86a3a,0xf4f0e8,0x4a3a34], mn=[0x3a2a20,0xe0d0b0,0x1a1410];
    [-1.5,0,1.5].forEach(function(x,i){
      B(g,M(0xb89060),x,1.46,3.55,1.4,0.1,0.1); B(g,wd,x,0.25,3.0,1.35,0.4,0.05); B(g,dw,x,0.46,2.97,1.35,0.05,0.03); B(g,wd,x,1.0,3.0,1.35,0.06,0.05);
      for(var k=0;k<5;k++) B(g,dw,x-0.54+k*0.27,1.25,2.99,0.04,0.5,0.03);
      B(g,M(0xe8d070),x,0.07,3.3,1.2,0.12,0.5);
      fpanel(g,[names[i]],{w:200,h:100,bg:'#fdf0d0',fg:'#7a4a2a',size:0.5,top:0.5,lh:1,border:'#b98c58'},x,0.25,2.94,0.42,0.21);
      var h=horse({body:hc[i],mane:mn[i],blaze:i===0,s:1.1,snout:i===1?0xf4d0c0:hc[i]}); place(h,x,0.12,3.35,0,g); });
    [-2.25,-0.75,0.75,2.25].forEach(function(x){ B(g,dw,x,0.8,3.0,0.12,1.6,0.12); });
    B(g,dw,0,1.6,3.0,4.6,0.1,0.12);
    [-1.8,1.8].forEach(function(x,i){ var br=GRP(g,x,1.95,3.5); TOR(br,M(0x6a4a30),0,0,0,0.1,[0,0,0]); S(br,M(0xc9a060),0,-0.15,0,0.03); B(br,M(0x5a3a28),0,-0.28,0,0.04,0.25,0.02); TOR(br,M(0x6a4a30),0,-0.45,0,0.05,[0,0,0]); });
    [-0.95,0.95].forEach(function(x){ var hs=new T.Mesh(GEO.sm,M(0xf0c860)); hs.scale.set(0.12,0.12,0.12); hs.rotation.z=PI; hs.position.set(x,2.05,3.55); g.add(hs); });
    // 안장 거치대 (오른쪽 벽)
    B(g,dw,2.68,1.1,2.0,0.12,0.06,0.5); B(g,dw,2.68,0.7,2.0,0.1,0.8,0.08);
    var sd=GRP(g,2.45,1.16,2.0); S(sd,M(0x8a5030),0,0.06,0,0.16,0.07,0.28); S(sd,M(0xa86a3a),0,0.12,0.08,0.1,0.07,0.1); S(sd,M(0xa86a3a),0,0.11,-0.12,0.1,0.05,0.07); B(sd,M(0x3a2a20),0.18,-0.06,0,0.02,0.2,0.02); B(sd,M(0x3a2a20),-0.18,-0.06,0,0.02,0.2,0.02);
    B(g,dw,2.68,1.9,1.2,0.04,0.04,0.04); var rope=TOR(g,M(0xd8c090),2.62,1.8,1.2,0.12,[0,PI/2,0]);
    // 건초 + 손수레 + 삼지창
    [[-2.45,0.12,2.3],[-2.45,0.12,2.85],[-2.45,0.36,2.55]].forEach(function(q){ B(g,M(0xe0c060),q[0],q[1],q[2],0.5,0.24,0.5); B(g,dw,q[0],q[1],q[2]-0.26,0.03,0.25,0.01); });
    var wb=GRP(g,-2.35,0,1.5); B(wb,M(0x5a8a9a),0,0.3,0,0.4,0.2,0.6); B(wb,dw,0,0.15,0.5,0.04,0.04,0.5,[0.0,0,0]); C(wb,dw,0,0.1,-0.35,0.1,0.05,[0,0,PI/2]); S(wb,M(0xe0c060),0,0.42,0,0.18,0.1,0.28);
    var pf=GRP(g,2.35,0,3.35); pf.rotation.z=0.12; C(pf,dw,0,0.8,0,0.02,1.6); B(pf,M(0x9aa0a8),0,1.6,0,0.2,0.04,0.02); [-1,0,1].forEach(function(d){ B(pf,M(0x9aa0a8),d*0.09,1.72,0,0.015,0.2,0.015); });
    barrel(g,2.45,2.7,0.17,0.45,0x5a7a8a); S(g,M(0xe8584a),2.2,0.9,3.0,0.0);
    lantern(g,-0.75,2.2,3.45,1.3); lantern(g,0.75,2.2,3.45,1.3); light(g,0xffd9a0,1.0,8,0,2.2,2.2);
    var sb=person({cloth:0x7a9ccf,pant:0x6a5a48,hair:0x7a4a30,hat:'cap',hatC:0xa05a3a,apron:0xc9a060,k:0.95}); place(sb,0,0,2.6,0,g); pacer(sb,-1.2,1.2,2.6,0.2,0);
    var ct=cat({body:0xe8b070,s:0.9}); place(ct,-2.45,0.5,2.55,0,g); animIdle(ct,1);
    var ct2=cat({body:0x6a6a74,s:0.8}); place(ct2,0,0,2.2,0,g); stroll(ct2,-1.6,1.6,2.2,0.12,0.015); animIdle(ct2,2);
    return finish(g); };

  /* ========== 농산물 가게 ========== */
  function produce(p,type,x,y,z,w,d){ var cols={apple:0xe8584a,orange:0xf0983a,tomato:0xe04a3a,plum:0x8a4a8a,lemon:0xf4e060}, n=Math.round(w/0.1);
    for(var i=0;i<n;i++){ var px=x-w/2+0.07+i*(w-0.14)/Math.max(1,n-1), rows=d>0.3?2:1; for(var r=0;r<rows;r++){ var pz=z-d/4+r*d/2;
      if(cols[type]) S(p,M(cols[type]),px,y+0.04,pz+(i%2)*0.04,0.055);
      else if(type==='cabbage') S(p,M(i%2?0x7ac060:0x9ad070),px,y+0.06,pz,0.085,0.075,0.085);
      else if(type==='pumpkin'){ S(p,M(0xf08a2a),px,y+0.07,pz,0.11,0.08,0.11); C(p,M(0x5a7a3a),px,y+0.15,pz,0.015,0.04); }
      else if(type==='carrot'){ KN(p,M(0xf08a2a),px,y+0.06,pz,0.035,0.2,[PI/2,0,0.2*(i%3-1)]); S(p,M(0x5ab06a),px,y+0.07,pz-0.11,0.04,0.03,0.05); }
      else if(type==='corn'){ C(p,M(0xf4d040),px,y+0.07,pz,0.035,0.2,[PI/2,0,0.15*(i%3-1)]); S(p,M(0x7ac060),px,y+0.07,pz+0.1,0.04,0.03,0.07); }
      else if(type==='eggplant') S(p,M(0x5a3a7a),px,y+0.06,pz,0.045,0.04,0.1);
    } } }
  R.farmstand=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0xb8905a,0xf4dfb0,{rug:0x8ac08a,side:0xe8d0a0,base:0x8a6a44});
    var wd=M(0xc9a070);
    for(var i=0;i<10;i++){ B(g,M(i%2?0x7ac07a:0xfdf8e8),-2.5+i*0.56,2.76,3.56,0.28,0.26,0.03); S(g,M(i%2?0x7ac07a:0xfdf8e8),-2.5+i*0.56,2.6,3.54,0.14,0.08,0.03); }
    sign(g,['농산물 가게','오늘 딴 싱싱한 채소'],0,2.2,1.9,0.55,'#4a8a4a','#fffdf0',{size:0.17,top:0.33,lh:0.44,border:'#f4e4b0'});
    var kinds=['apple','pumpkin','cabbage','carrot','corn'], xs=[-1.6,-0.8,0,0.8,1.6];
    xs.forEach(function(x,i){ crate(g,x,0,3.42,0.7,0.3,0.4,0xc9a070); crate(g,x,0.3,3.42,0.7,0.3,0.4,0xb98c58); produce(g,kinds[i],x,0.55,3.42,0.58,0.3); });
    [[-2.0,'orange'],[-1.35,'tomato'],[1.35,'eggplant'],[2.0,'plum']].forEach(function(q){ crate(g,q[0],0,3.0,0.55,0.26,0.4,0xc9a070); produce(g,q[1],q[0],0.26,3.0,0.45,0.3); });
    var tb=table(g,0,3.0,1.0,0.5,0.66,0xd8b078);
    var sc=GRP(g,0,0.7,3.0); C(sc,M(0x6a6a70),0,0.02,0,0.14,0.04); C(sc,M(0x6a6a70),0,0.2,0,0.02,0.38); var beam=GRP(sc,0,0.4,0); B(beam,M(0xc09a50),0,0,0,0.6,0.025,0.025);
    [-1,1].forEach(function(d){ var pn=GRP(beam,d*0.3,0,0); C(pn,M(0xb0b4b8),0,-0.22,0,0.11,0.015); [-0.08,0.08].forEach(function(o){ B(pn,M(0xa0a0a0),o,-0.11,0,0.006,0.22,0.006,[0,0,-o*2*d]); }); if(d<0){ S(pn,M(0xe8584a),0,-0.17,0,0.045); S(pn,M(0xe8584a),0.05,-0.15,0.01,0.045); } else S(pn,M(0xf0983a),0,-0.17,0,0.05);
      pn.userData.d=d; });
    A.push(function(t){ var a=Math.sin(t*1.2)*0.12; beam.rotation.z=a; beam.children.forEach(function(c){ if(c.userData&&c.userData.d){ c.rotation.z=-a; c.position.y=c.userData.d*0.3*Math.sin(a)*0.0; } }); });
    [[-1.6,'사과','500원'],[-0.8,'호박','2,000원'],[0.8,'당근','300원'],[1.6,'옥수수','800원']].forEach(function(q){ B(g,M(0x8a6a44),q[0]+0.3,0.62,3.3,0.02,0.4,0.02); fpanel(g,[q[1],q[2]],{w:200,h:140,bg:'#33503a',fg:'#fdf8e8',size:0.3,top:0.32,lh:0.4,border:'#e8d6a8'},q[0]+0.3,0.88,3.3,0.34,0.24); });
    [1.2,1.52].forEach(function(y){ B(g,M(0x9a6a40),0,y,3.5,1.9,0.04,0.2); });
    [0xc0384a,0x7a3a8a,0xf08a2a,0x6ab04a,0xc0384a,0xf0c030,0x7a3a8a,0xe8584a].forEach(function(c,i){ jar(g,-0.65+(i%4)*0.43,(i<4?1.22:1.54),3.5,c,1.0); });
    [-2.05,2.05].forEach(function(x){ C(g,M(0x8a6a44),x,2.0,3.55,0.012,0.06); for(var k=0;k<5;k++) S(g,M(k%2?0xf4ecd8:0xe8d8c0),x+(k%2?0.02:-0.02),1.9-k*0.1,3.55,0.07,0.08,0.06); });
    var wb=GRP(g,2.35,0,1.8); B(wb,M(0xb44a3a),0,0.32,0,0.42,0.18,0.6); C(wb,dw0(),0,0.12,-0.34,0.11,0.05,[0,0,PI/2]); [[-0.1,-0.1],[0.1,0.0],[-0.08,0.15]].forEach(function(q){ S(wb,M(0xf08a2a),q[0],0.5,q[1],0.12,0.09,0.12); });
    var bk=GRP(g,-2.35,0,2.3); TP(bk,M(0xc9a060),0,0.15,0,0.2,0.3); [0xe8584a,0xf08a2a,0x7ac060].forEach(function(c,i){ S(bk,M(c),-0.07+i*0.07,0.32,0,0.065); });
    lantern(g,-1.2,2.0,3.45,1.0); lantern(g,1.2,2.0,3.45,1.0); light(g,0xfff0c8,0.9,8,0,2.2,2.2);
    var fm=person({cloth:0x5a9a6a,pant:0x6a5a48,hair:0x6a4a38,hat:'straw',hatC:0xe8584a,apron:0xf4ecd8,k:1.05,beard:true}); place(fm,0,0,2.62,0,g); pacer(fm,-1.2,1.2,2.62,0.2,0);
    var gt=goat(); place(gt,0,0,2.1,0,g); stroll(gt,-1.7,1.7,2.1,0.12,0.02); animIdle(gt,1);
    return finish(g); };
  function dw0(){ return M(0x4a3a30); }

  /* ========== 급수탑 ========== */
  function dial(p,x,y,z,r,seed){ var q=GRP(p,x,y,z); C(q,M(0x5a606a),0,0,0,r,0.06,[PI/2,0,0]); C(q,M(0xf6f2e4),0,0,-0.035,r*0.88,0.02,[PI/2,0,0]);
    for(var i=0;i<7;i++){ var a=-2.2+i*0.73; B(q,M(i>4?0xe8584a:0x4a4a50),Math.sin(a)*r*0.7,Math.cos(a)*r*0.7,-0.05,0.012,r*0.14,0.01,[0,0,-a]); }
    var nd=GRP(q,0,0,-0.07); B(nd,M(0xd83a3a),0,r*0.3,0,r*0.06,r*0.7,0.012); S(nd,M(0x3a3a40),0,0,0,r*0.1,r*0.1,0.02);
    A.push(function(t){ nd.rotation.z=Math.sin(t*0.8+seed)*0.7+0.2; }); return q; }
  function wheel(p,x,y,z,r,c,sp){ var q=GRP(p,x,y,z); TOR(q,M(c),0,0,0,r,[0,0,0],r); for(var i=0;i<3;i++) B(q,M(c),0,0,0,r*2,r*0.12,r*0.12,[0,0,i*PI/3]); S(q,M(0x3a3a40),0,0,0,r*0.18); A.push(function(t){ q.rotation.z=Math.sin(t*0.4+sp)*1.5; }); return q; }
  R.watertower=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0x7a828a,0x86a4b2,{rug:0xe8c050,side:0x78949f,base:0x4a525a});
    var tk=M(0x5a8fb8,{r:0.55}), st=M(0x4a525a);
    C(g,tk,0,1.45,3.95,1.0,2.9); for(var i=0;i<3;i++){ TOR(g,M(0x3f6f94),0,0.4+i*1.05,3.95,1.02,[PI/2,0,0],1.02); for(var k=0;k<9;k++){ var a=-PI*0.5+(k+0.5)/9*PI; S(g,M(0x8ab8d8),Math.sin(a)*1.03*(-1)*-1,0.4+i*1.05+0.07,3.95-Math.cos(a)*1.03,0.03); } }
    sign(g,['급수탑','수압 정상'],0,2.35,1.3,0.5,'#e8c050','#2a3a4a',{size:0.2,top:0.34,lh:0.42,border:'#2a3a4a'});
    C(g,M(0xdce8f0,{op:0.55}),0.55,1.4,3.0,0.055,1.7); var wat=C(g,M(0x4ab0f0,{e:0x3a98e0,ei:0.7}),0.55,0.9,3.0,0.04,1.0); B(g,st,0.55,2.3,3.02,0.12,0.06,0.1); B(g,st,0.55,0.55,3.02,0.12,0.06,0.1);
    for(var i=0;i<8;i++) B(g,M(0x3a3a40),0.64,0.7+i*0.2,3.0,0.05,0.01,0.01);
    A.push(function(t){ var h=0.75+(Math.sin(t*0.4)*0.5+0.5)*0.85; wat.scale.y=h; wat.position.y=0.55+h/2; });
    // 파이프/밸브
    C(g,M(0xc0c4c8),1.7,0.45,3.4,0.07,1.4,[0,0,PI/2]); C(g,M(0xc0c4c8),2.4,1.2,3.4,0.07,1.6); wheel(g,1.7,0.78,3.3,0.15,0xe04a3a,0);
    C(g,M(0xa8acb2),-1.45,1.4,3.5,0.065,2.8); C(g,M(0xa8acb2),-1.7,1.1,3.5,0.055,0.5,[0,0,PI/2]); wheel(g,-1.45,0.8,3.42,0.13,0xf0c030,1.5); wheel(g,-1.45,1.7,3.42,0.13,0xe04a3a,3);
    [0.55,1.15,1.95,2.5].forEach(function(y){ B(g,M(0x8a8e94),-1.45,y,3.5,0.17,0.05,0.1); });
    dial(g,-2.0,1.95,3.52,0.17,0); dial(g,1.7,2.05,3.52,0.2,1.5); dial(g,2.2,1.7,3.52,0.15,3);
    // 사다리
    [-2.55,-2.3].forEach(function(x){ B(g,st,x,1.5,3.5,0.05,3.0,0.05); }); for(var i=0;i<11;i++) B(g,st,-2.425,0.2+i*0.26,3.5,0.25,0.04,0.04);
    var bucket=GRP(g,-0.95,0,3.1); TP(bucket,M(0x8a8e94),0,0.12,0,0.14,0.24); DISC(g,M(0x6ab0e0,{op:0.6}),-0.95,3.1,0.25,0.012); drip(g,-0.95,1.0,3.1,0.8); drip(g,-0.95,1.0,3.1,0.8);
    A.push(function(t){ });
    var cp=GRP(g,1.0,0,3.1); B(cp,M(0x5a626a),0,0.4,0,0.9,0.8,0.5); B(cp,M(0x3a424a),0,0.82,-0.05,0.95,0.06,0.5); B(cp,M(0x2a323a),0,0.9,0.08,0.8,0.2,0.04);
    var lamps=[0x6aff8a,0xff6a5a,0xffd060,0x6ab0ff].map(function(c,i){ var l=S(cp,glow(c,1.0),-0.3+i*0.2,0.87,-0.1,0.035); return l; }); A.push(function(t){ lamps.forEach(function(l,i){ l.material=l.material; l.visible=(Math.sin(t*(2+i)+i*2)>-0.4); }); });
    crate(g,2.3,0,2.7,0.5,0.4,0.4,0x8a7a5a); crate(g,2.45,0.4,2.7,0.4,0.3,0.35,0x9a8a6a);
    for(var i=0;i<4;i++) B(g,M(i%2?0xe8c030:0x2a2a30),-0.5+i*0.18,0.02,3.0,0.17,0.02,0.2);
    lantern(g,-0.6,2.0,3.3,1.0); light(g,0xdce8ff,1.0,8,0,2.2,2.2);
    var en=person({cloth:0xf08a2a,pant:0x5a626a,hair:0x3a2a20,hat:'hard',k:1.05,glasses:true,shoe:0x3a3a40}); place(en,0,0,2.65,0,g); pacer(en,-1.2,1.0,2.65,0.2,0);
    var ct=cat({body:0x8a8a94,s:0.9,spots:[0xdcdcdc]}); place(ct,2.3,0.7,2.7,0,g); animIdle(ct,2);
    return finish(g); };

  /* ========== 사일로 ========== */
  R.silo=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0x8a7a58,0xd2b474,{rug:0xb89a58,side:0xc4a666,base:0x6a5a3a});
    var gold=M(0xe8c050), dw=M(0x6a4a30), st=M(0x6a6e74);
    for(var i=0;i<14;i++) B(g,M(i%2?0xc4a45e:0xd6b87a),-2.55+i*0.39,1.4,3.6,0.2,2.8,0.025);
    sign(g,['사일로','올해 수확한 곡식'],0,2.55,1.7,0.55,'#8a5a2a','#fdf0d0',{size:0.17,top:0.33,lh:0.44});
    fpanel(g,['곡물 82%'],{w:384,h:128,bg:'#33403a',fg:'#f4e8b0',size:0.32,top:0.5,lh:1,border:'#e8d6a8'},-1.55,2.1,3.55,0.8,0.28);
    B(g,M(0x3a3a30),-1.55,1.83,3.56,0.8,0.1,0.03); var fill=B(g,glow(0x9ad060,0.8),-1.55-0.4*(1-0.82),1.83,3.55,0.8*0.82,0.07,0.03);
    function pile(x,z,r,h){ KN(g,gold,x,h/2,z,r,h); KN(g,M(0xf4d870),x,h*0.7,z,r*0.55,h*0.6); for(var i=0;i<5;i++){ var a=i*1.3; S(g,gold,x+Math.cos(a)*r*0.7,0.04,z-Math.abs(Math.sin(a))*r*0.7,0.08,0.05,0.08); } }
    pile(1.85,3.05,0.8,0.85); pile(-1.2,3.2,0.6,0.62); pile(-2.2,2.5,0.4,0.4);
    // 컨베이어
    var cv=GRP(g,0.35,1.05,3.3); cv.rotation.z=0.62; B(cv,M(0x3a3a40),0,0,0,2.6,0.1,0.34); B(cv,st,0,0.07,-0.17,2.6,0.08,0.03); B(cv,st,0,0.07,0.17,2.6,0.08,0.03);
    var cl=[]; for(var i=0;i<10;i++){ var c=GRP(cv,0,0.07,0); B(c,M(0x8a8e94),0,0.03,0,0.05,0.05,0.3); if(i%2===0) S(c,gold,-0.07,0.08,0,0.06,0.05,0.1); cl.push(c); }
    A.push(function(t){ cl.forEach(function(c,i){ c.position.x=-1.25+((t*0.25+i/10)%1)*2.5; }); });
    [[-0.6,0.3],[0.8,0.8]].forEach(function(q){ C(g,st,0.35+q[0]*0.8,q[1]*0.55+0.0,3.3,0.04,q[1]*1.1+0.2); });
    B(g,st,-0.95,0.2,3.3,0.2,0.4,0.4); B(g,st,1.65,1.95,3.3,0.2,0.1,0.38);
    for(var i=0;i<3;i++){ var gr=S(g,gold,1.7,1.9,3.3,0.03), ph=i/3; A.push((function(gr,ph){ return function(t){ var u=(t*0.9+ph)%1; gr.position.y=1.9-u*0.95; gr.position.x=1.7+u*0.1; }; })(gr,ph)); }
    // 엘리베이터 사다리 + 해치
    [-2.55,-2.25].forEach(function(x){ B(g,st,x,1.4,3.55,0.05,2.8,0.05); }); for(var i=0;i<11;i++) B(g,st,-2.4,0.2+i*0.25,3.55,0.3,0.04,0.04); for(var k=0;k<3;k++) TOR(g,st,-2.4,1.0+k*0.7,3.45,0.24,[0,0,0]);
    C(g,M(0x4a4a50),-2.4,2.55,3.58,0.28,0.05,[PI/2,0,0]); wheelS(g,-2.4,2.55,3.52);
    // 원형 창
    [[0.6,1.7],[1.1,1.7]].forEach(function(q){ TOR(g,M(0x6a6e74),q[0]+0.6,q[1]+0.2,3.58,0.2,[0,0,0]); PL(g,M(0xbfe3f4,{e:0xbfe3f4,ei:0.3,ds:true}),q[0]+0.6,q[1]+0.2,3.56,0.36,0.36); });
    barrel(g,2.45,2.0,0.2,0.55,0x8a6a3a); barrel(g,2.45,1.5,0.2,0.55,0x8a6a3a); sack(g,-2.45,0,1.7,0xd8c08a,1.0); sack(g,-2.45,0,1.35,0xd8c08a,1.0); sack(g,-2.45,0.27,1.5,0xd8c08a,1.0);
    var sh=GRP(g,-0.2,0,3.4); C(sh,dw,0,0.8,0,0.02,1.6,[0,0,0.1]); [-1,0,1].forEach(function(d){ B(sh,st,d*0.08-0.15,1.62,0,0.015,0.22,0.015); }); B(sh,st,-0.15,1.55,0,0.2,0.03,0.02);
    lantern(g,-0.6,2.0,3.45,1.0); lantern(g,0.9,2.2,3.45,1.0); light(g,0xffe0a0,1.0,8,0,2.2,2.2);
    var fm=person({cloth:0x6a8ab8,pant:0x5a6a8a,hair:0x7a4a30,hat:'straw',hatC:0x6a8ab8,k:1.05,beard:true}); place(fm,0,0,2.7,0,g); pacer(fm,-1.0,1.2,2.7,0.2,0);
    var dg=dog({body:0xc89a60,earC:0x8a5a30,snout:0xf0d8a8}); place(dg,0.5,0,2.2,0,g); stroll(dg,-1.6,1.6,2.2,0.2,0.02); animIdle(dg,1,'wag');
    return finish(g); };
  function wheelS(p,x,y,z){ var q=GRP(p,x,y,z); TOR(q,M(0xc0402a),0,0,0,0.16,[0,0,0],0.16); for(var i=0;i<2;i++) B(q,M(0xc0402a),0,0,0,0.32,0.03,0.03,[0,0,i*PI/2]); A.push(function(t){ q.rotation.z=Math.sin(t*0.3)*0.4; }); }

  /* ========== 저택 ========== */
  function portrait(g,x,y,w,h,bg,hair,cloth,skin,fem){ B(g,M(0xd8a840,{e:0xa07818,ei:0.3}),x,y,3.6,w+0.14,h+0.14,0.06); PL(g,M(bg,{ds:true}),x,y,3.56,w,h);
    S(g,M(skin),x,y+h*0.12,3.54,w*0.2,w*0.24,0.02); S(g,M(hair),x,y+h*0.18,3.55,w*0.22,w*0.2,0.02); if(fem) S(g,M(hair),x,y-h*0.02,3.55,w*0.24,w*0.28,0.015); S(g,M(skin),x,y+h*0.12,3.535,w*0.18,w*0.21,0.02);
    var b=S(g,M(cloth),x,y-h*0.32,3.54,w*0.42,h*0.2,0.02); S(g,M(0xf4ecd8),x,y-h*0.15,3.53,w*0.1,h*0.06,0.02); S(g,M(0x3a3028),x-w*0.07,y+h*0.12,3.52,0.02,0.025,0.01); S(g,M(0x3a3028),x+w*0.07,y+h*0.12,3.52,0.02,0.025,0.01); }
  R.manor=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0xc8b8a0,0xe4cca8,{rug:0xb03a4a,side:0xd8bc94,base:0x5a3a28});
    var wd=M(0x6a4028), gld=M(0xd8a840,{e:0xa07818,ei:0.4});
    B(g,wd,0,0.45,3.58,5.5,0.9,0.04); B(g,gld,0,0.92,3.57,5.5,0.05,0.05); for(var i=0;i<9;i++) B(g,M(0x7a4a30),-2.4+i*0.6,0.45,3.55,0.5,0.7,0.02);
    FLAT(g,M(0xb03a4a),0,1.0,1.5,5.0); FLAT(g,gld,-0.78,1.0,0.05,5.0,0.014); FLAT(g,gld,0.78,1.0,0.05,5.0,0.014);
    // 대계단
    for(var i=0;i<6;i++){ B(g,M(0xd8c8b0),0,(i+1)*0.2/2,2.72+i*0.15,1.7,(i+1)*0.2,0.15); B(g,M(0xb03a4a),0,(i+1)*0.2+0.005,2.72+i*0.15,1.0,0.012,0.15); }
    B(g,M(0xd8c8b0),0,0.6,3.42,1.7,1.2,0.4);
    [-0.9,0.9].forEach(function(x){ B(g,wd,x,0.5,2.65,0.08,1.0,0.08); B(g,wd,x,1.25,3.45,0.08,0.7,0.08); S(g,gld,x,1.02,2.65,0.07); var r=B(g,wd,x,0.9,3.05,0.06,0.06,1.0,[-0.55,0,0]); for(var k=1;k<4;k++) B(g,wd,x,0.35+k*0.2,2.72+k*0.2,0.03,0.6,0.03); });
    winB(g,0,1.95,1.0,1.2,0xcfe8f8,0x6a4028);
    [-0.7,0.7].forEach(function(x){ B(g,M(0xa8283a),x,1.9,3.5,0.25,1.45,0.1); B(g,gld,x*0.75,1.95,3.45,0.02,1.4,0.02); }); B(g,M(0xa8283a),0,2.7,3.5,1.9,0.18,0.1);
    // 초상화
    portrait(g,-1.7,1.75,0.5,0.7,0x6a8a9a,0x4a3a30,0x3a4a6a,0xf0d0b0,false); portrait(g,1.7,1.75,0.5,0.7,0x8a6a5a,0xc8a060,0xa8384a,0xf0d0b0,true);
    portrait(g,-2.2,1.35,0.34,0.44,0x7a8a6a,0x9a9a9a,0x4a4a50,0xe8c8a8,false); portrait(g,2.2,1.35,0.34,0.44,0x9a7a8a,0x3a2a20,0x6a4a8a,0xe8c8a8,true);
    // 샹들리에
    var ch=GRP(g,0,2.55,2.3); C(ch,gld,0,0.3,0,0.012,0.7); TOR(ch,gld,0,0,0,0.38,[PI/2,0,0],0.38); TOR(ch,gld,0,-0.12,0,0.22,[PI/2,0,0],0.22); S(ch,gld,0,-0.2,0,0.07);
    for(var i=0;i<8;i++){ var a=i/8*PI*2; var cx=Math.cos(a)*0.38, cz=Math.sin(a)*0.38; C(ch,M(0xfff4dc),cx,0.08,cz,0.018,0.1); flame(ch,cx,0.14,cz,0.06); S(ch,M(0xcfe8ff,{op:0.8,e:0xcfe8ff,ei:0.4}),cx,-0.1,cz,0.025,0.05,0.025); }
    A.push(function(t){ ch.rotation.y=t*0.2; ch.rotation.z=Math.sin(t*0.7)*0.015; });
    light(g,0xffd9a0,1.1,9,0,2.3,2.3);
    // 괘종시계
    var gc=GRP(g,2.35,0,3.25); B(gc,wd,0,0.9,0,0.45,1.8,0.3); B(gc,wd,0,1.85,0,0.55,0.12,0.34); C(gc,M(0xfff6e0),0,1.45,-0.16,0.18,0.02,[PI/2,0,0]); B(gc,M(0x4a3028),0.0,1.5,-0.18,0.012,0.12,0.01); B(gc,M(0x4a3028),0.04,1.45,-0.18,0.1,0.012,0.01);
    B(gc,M(0x3a2418),0,0.7,-0.151,0.3,0.7,0.01); var pend=GRP(gc,0,1.05,-0.17); C(pend,gld,0,-0.3,0,0.01,0.6); C(pend,gld,0,-0.55,0,0.07,0.02,[PI/2,0,0]); A.push(function(t){ pend.rotation.z=Math.sin(t*3.1)*0.25; });
    // 갑옷
    var ar=GRP(g,-2.35,0,3.2); C(ar,M(0x9aa2aa),0,0.2,0,0.12,0.4); TP(ar,M(0xaab2ba),0,0.7,0,0.2,0.6); S(ar,M(0xb4bcc4),0,1.1,0,0.14,0.16,0.14); B(ar,M(0x3a3a40),0,1.1,-0.13,0.15,0.03,0.02); KN(ar,M(0xd04a3a),0,1.35,0,0.04,0.2); C(ar,M(0x6a4a30),0.28,0.7,0,0.012,1.4); B(ar,M(0xb4bcc4),0.28,1.45,0,0.06,0.2,0.01); B(ar,wd,0,0.04,0,0.4,0.08,0.3);
    // 화병 콘솔
    [-1.35,1.35].forEach(function(x,i){ var t=table(g,x,3.3,0.5,0.3,0.7,0x6a4028); C(t,M(0xd8e0f0),0,0.85,0,0.07,0.22); for(var k=0;k<5;k++) S(t,M([0xf06a9a,0xf4d56a,0xffffff,0xb898e0,0xf08a5a][k]),(k-2)*0.05,1.0+(k%2)*0.04,0,0.05); });
    var pug=quad({s:0.85,body:0xe4c898,earC:0x4a3c34,ear:'floppy',snout:0x4a3c34,tail:'curl',lh:0.09,br:0.16,bl:0.16,hr:0.13}); place(pug,0.3,0,2.5,0,g); stroll(pug,-1.5,1.5,2.5,0.14,0.02); animIdle(pug,1);
    var bu=person({cloth:0x26262e,pant:0x26262e,hair:0xe0e0e0,hairStyle:null,k:1.12,shoe:0x1a1a1e}); place(bu,-0.55,0,2.65,0,g); pacer(bu,-1.3,0.3,2.65,0.2,0);
    var bt=B(bu,M(0xc03a4a),0,0.72,-0.2,0.1,0.05,0.02); B(bu,M(0xffffff),0,0.55,-0.205,0.1,0.28,0.012);
    var md=person({cloth:0x2a2a34,pant:0x2a2a34,hair:0x5a3a28,hairStyle:'bun',k:1.0,skirt:0x2a2a34,apron:0xffffff}); place(md,0.9,0,2.6,0,g); pacer(md,0.0,1.6,2.6,0.18,0); S(md.userData.head,M(0xffffff),0,0.17,-0.04,0.18,0.04,0.12);
    return finish(g); };

  /* ========== 찻집 ========== */
  function sitPose2(p,hip){ var u=p.userData; u.legL.rotation.x=u.legR.rotation.x=PI/2; p.position.y=hip-0.32*u.k; }
  R.teahouse=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0xbab07c,0xece0c4,{rug:0x7a9a68,side:0xe0d2b0,base:0x6a4a30});
    var wd=M(0x6a4a30), paper=M(0xfff4d8,{e:0xffe8b0,ei:0.35,ds:true});
    [-2.4,-1.6,-0.8,0,0.8,1.6,2.4].forEach(function(x){ B(g,wd,x,1.4,3.56,0.07,2.8,0.04); }); [0.12,0.8,1.5,2.2,2.8].forEach(function(y){ B(g,wd,0,y,3.56,5.5,0.06,0.04); });
    for(var i=0;i<6;i++){ if(i===1) continue; PL(g,paper,-2.0+i*0.8,1.5,3.58,0.76,0.66*2); }
    sign(g,['찻집','차 한 잔의 여유'],0,2.55,1.6,0.5,'#6a4a30','#fdf0d0',{size:0.17,top:0.33,lh:0.44,border:'#d8b878'});
    // 도코노마(알코브): 족자 + 꽃
    B(g,M(0xd8c898),-1.2,1.5,3.57,0.7,1.5,0.04); B(g,wd,-1.2,0.08,3.4,0.8,0.16,0.4); fpanel(g,['다','도'],{w:200,h:420,bg:'#f4ecd4',fg:'#3a3028',size:0.2,top:0.3,lh:0.42,border:'#8a6a44'},-1.2,1.6,3.54,0.4,0.9);
    var vz=GRP(g,-1.2,0.16,3.4); S(vz,M(0x4a7a8a),0,0.1,0,0.08,0.11,0.08); for(var k=0;k<3;k++){ C(vz,M(0x6a5a3a),(k-1)*0.04,0.3,0,0.006,0.3,[0,0,(k-1)*0.2]); S(vz,M([0xf06a9a,0xf4d56a,0xffffff][k]),(k-1)*0.11,0.46,0,0.04); }
    // 낮은 탁자 2개 + 방석
    function lowTable(x,z,pot){ var t=GRP(g,x,0,z); B(t,M(0x8a5a38),0,0.27,0,0.95,0.06,0.62); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(s){ B(t,wd,s[0]*0.4,0.12,s[1]*0.24,0.06,0.24,0.06); });
      B(t,M(0xf4ecd8),0,0.31,0,0.5,0.015,0.25);
      if(pot){ var tp=GRP(t,-0.1,0.31,0); S(tp,M(0x4a7a6a),0,0.07,0,0.09,0.07,0.09); S(tp,M(0x4a7a6a),0,0.14,0,0.04,0.025,0.04); C(tp,M(0x4a7a6a),0.1,0.08,0,0.015,0.07,[0,0,-0.9]); TOR(tp,M(0x4a7a6a),-0.1,0.08,0,0.045,[0,PI/2,0]); [0.17,0.27].forEach(function(o,i){ C(t,M(0xf4ecd8),o-0.05+(i?0.05:0),0.34,0.12*(i?-1:1),0.035,0.04); });
        C(t,M(0x3a5a3a),0.3,0.34,0,0.055,0.05); mist(t,0.0,0.45,0,5); } else { [0.0,0.15,-0.15].forEach(function(o){ C(t,M(0xf4ecd8),o,0.34,0,0.035,0.04); }); B(t,M(0xe8c070),-0.3,0.34,0,0.14,0.05,0.14); S(t,M(0xf08a8a),-0.3,0.39,0,0.04); }
      [[-0.75,0],[0.75,0],[0,-0.65]].forEach(function(o){ if(o[1]<0 && pot) return; B(g,M(pot?0x9a3a4a:0x3a5a8a),x+o[0],0.04,z+o[1],0.42,0.07,0.42); });
      return t; }
    lowTable(-0.2,3.05,true); lowTable(1.75,2.95,false);
    // 종이 등
    var lans=[]; [[-2.0,2.0],[-1.0,2.25],[0.9,2.25],[2.0,2.0],[0.0,1.75]].forEach(function(q,i){ var l=GRP(g,q[0],q[1],3.2-i%2*0.4); C(l,wd,0,0.3,0,0.006,0.3); S(l,M(i%2?0xf08a6a:0xfff0c8,{e:i%2?0xff8a5a:0xffe0a0,ei:0.9,r:0.5}),0,0,0,0.17,0.2,0.17); TOR(l,wd,0,0.08,0,0.15,[PI/2,0,0]); TOR(l,wd,0,-0.08,0,0.15,[PI/2,0,0]); C(l,M(0xd8484a),0,-0.28,0,0.01,0.12); lans.push(l); });
    A.push(function(t){ lans.forEach(function(l,i){ l.rotation.z=Math.sin(t*1.0+i*1.3)*0.06; }); });
    // 차 선반
    B(g,wd,1.9,1.1,3.45,1.0,0.04,0.28); B(g,wd,1.9,1.55,3.45,1.0,0.04,0.28); [0,1,2,3].forEach(function(i){ C(g,M([0x4a7a6a,0xc89a5a,0x7a5a8a,0x4a6a8a][i]),1.55+i*0.23,1.19,3.45,0.07,0.16); C(g,M(0xf4ecd8),1.55+i*0.23,1.28,3.45,0.075,0.03); S(g,M(0xf4ecd8),1.55+i*0.23,1.67,3.45,0.07,0.1,0.07); });
    var bam=GRP(g,-2.4,0,2.6); C(bam,M(0xc8a878),0,0.15,0,0.15,0.3); for(var i=0;i<3;i++){ C(bam,M(0x6aa860),(i-1)*0.07,0.9,0,0.025,1.3,[0,0,(i-1)*0.06]); for(var k=0;k<3;k++) S(bam,M(0x7ac070),(i-1)*0.1,0.8+k*0.3,0,0.09,0.02,0.04); }
    light(g,0xffe0b0,0.95,8,0,2.2,2.2);
    var tm=person({cloth:0x4a6a8a,pant:0x4a6a8a,hair:0xd8d4d0,hairStyle:'bun',beard:true,k:1.0,skin:0xf0d0b0}); place(tm,-0.2,0,3.55,0,g); sitPose2(tm,0.1); idle(tm,0); A.push(function(t){ tm.userData.armR.rotation.x=-1.0+Math.sin(t*1.3)*0.12; tm.userData.armL.rotation.x=-0.8; });
    var cs=person({cloth:0xf0a0a8,pant:0xf0a0a8,hair:0x3a2a20,hairStyle:'bun',k:0.95,skirt:0xe0788a}); place(cs,1.75,0,3.5,0,g); sitPose2(cs,0.1); idle(cs,2); A.push(function(t){ cs.userData.armR.rotation.x=-1.1; });
    var ct=cat({body:0xf0d8b0,s:0.85,spots:[0xc89a60]}); place(ct,1.0,0.08,2.65,0,g); animIdle(ct,1);
    return finish(g); };

  /* ========== 탑(사찰) ========== */
  function hangLantern(g,x,y,z,c,i,arr){ var l=GRP(g,x,y,z); C(l,M(0x6a4028),0,0.22,0,0.006,0.2); S(l,M(c,{e:c,ei:0.75,r:0.5}),0,0,0,0.12,0.15,0.12); TOR(l,M(0xd8a840),0,0.09,0,0.1,[PI/2,0,0]); TOR(l,M(0xd8a840),0,-0.09,0,0.1,[PI/2,0,0]); C(l,M(0xd8a840),0,-0.2,0,0.01,0.1); arr.push(l); return l; }
  R.pagoda=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0x7a5a40,0xd8a878,{rug:0xb8403a,side:0xc89868,base:0x4a2a20});
    var red=M(0xb8403a), gld=M(0xd8a840,{e:0xa07818,ei:0.4}), grn=M(0x3a8a6a), blu=M(0x3a6aa8), dk=M(0x4a2a20);
    [-2.45,-1.2,1.2,2.45].forEach(function(x){ C(g,red,x,1.45,3.5,0.13,2.9); C(g,gld,x,0.08,3.5,0.17,0.16); C(g,gld,x,2.55,3.5,0.16,0.08); });
    B(g,red,0,2.4,3.5,5.4,0.18,0.14); [grn,blu,gld,grn,blu].forEach(function(m,i){ B(g,m,0,2.52,3.42,5.4,0.06,0.02); }); for(var i=0;i<28;i++) B(g,M([0x3a8a6a,0xc03a3a,0x3a6aa8,0xf0d060][i%4]),-2.65+i*0.2,2.3,3.42,0.15,0.1,0.02);
    B(g,M(0x8a5a3a),0,0.9,3.58,5.4,1.8,0.02); for(var i=0;i<9;i++) B(g,dk,-2.4+i*0.6,0.9,3.56,0.03,1.7,0.02);
    sign(g,['탑','평안을 빕니다'],0,2.75,1.3,0.32,'#b8403a','#f8e8b0',{size:0.2,top:0.34,lh:0.42,border:'#d8a840'});
    // 종
    B(g,dk,-0.65,1.5,3.1,0.1,3.0,0.1); B(g,dk,0.65,1.5,3.1,0.1,3.0,0.1); B(g,red,0,2.2,3.1,1.5,0.12,0.14);
    var bell=GRP(g,0,2.14,3.1); C(bell,M(0x4a3a28),0,-0.04,0,0.03,0.08); var bb=TP(bell,M(0xb08a40,{r:0.45}),0,-0.4,0,0.36,0.62); bb.scale.set(0.36,0.62,0.36); TOR(bell,M(0x8a6a30),0,-0.68,0,0.36,[PI/2,0,0],0.36); TOR(bell,M(0x8a6a30),0,-0.3,0,0.3,[PI/2,0,0],0.3); S(bell,M(0x8a6a30),0,-0.2,0,0.34,0.04,0.34);
    A.push(function(t){ bell.rotation.z=Math.sin(t*1.5)*0.1*(Math.sin(t*0.4)>-0.3?1:0.2); });
    var st=GRP(g,0.9,1.15,3.1); C(st,M(0x6a4028),0,0,0,0.045,0.8,[0,0,PI/2]); var strike=GRP(g,0,2.2,3.1); A.push(function(t){ });
    var bs=GRP(g,0,0.75,3.1); B(bs,M(0x6a4028),0,0,0,0.9,0.08,0.08); [-0.4,0.4].forEach(function(x){ C(bs,M(0x6a4028),x,0.25,0,0.012,0.45,[0,0,0]); });
    A.push(function(t){ var s=Math.sin(t*1.5+0.6); bs.position.x=Math.max(0,-s)*-0.08+Math.min(0,s)*0.0; bs.position.x=-Math.max(0,s)*0.0+s*0.05; });
    // 등불 3단
    var lans=[]; var cl=[0xf08a3a,0xe8584a,0xf4d56a,0xe8584a,0xf08a3a,0xf4d56a];
    for(var i=0;i<6;i++) hangLantern(g,-2.4+i*0.96-0.05+((i>1&&i<4)?0:0),2.0-(i%2)*0.1,3.35,cl[i],i,lans);
    [-1.9,-1.4,1.4,1.9].forEach(function(x,i){ hangLantern(g,x,1.5,3.35,cl[(i+2)%6],i,lans); });
    [-2.05,2.05,-1.6,1.6].forEach(function(x,i){ hangLantern(g,x,1.0-(i>1?0.0:0.0),3.35,cl[(i+1)%6],i+3,lans); });
    A.push(function(t){ lans.forEach(function(l,i){ l.rotation.z=Math.sin(t*1.1+i*1.7)*0.07; }); });
    // 소탑 (제단)
    var al=GRP(g,1.75,0,3.0); B(al,M(0x6a4028),0,0.25,0,0.8,0.5,0.4); for(var i=0;i<5;i++){ var w=0.34-i*0.05; B(al,M(0xd8c8a8),0,0.62+i*0.2,0,w,0.14,w); B(al,M(i%2?0x3a8a6a:0xb8403a),0,0.72+i*0.2,0,w*1.6,0.03,w*1.6); } KN(al,gld,0,1.7,0,0.04,0.2);
    // 향로
    var cb=GRP(g,-1.75,0,3.05); B(cb,M(0x6a4028),0,0.15,0,0.45,0.3,0.4); TP(cb,M(0x6a5a38),0,0.46,0,0.17,0.2); [-1,1].forEach(function(d){ C(cb,M(0x6a5a38),d*0.15,0.32,0,0.02,0.1); }); for(var k=0;k<5;k++){ C(cb,M(0xe8584a),(k-2)*0.045,0.7,0,0.007,0.2); S(cb,glow(0xff6030,1.2),(k-2)*0.045,0.8,0,0.012); }
    mist(cb,0,0.8,0,7,0xe8e8e8); mist(cb,0.05,0.85,0,5,0xe8e8e8);
    // 촛대 · 방석
    [-2.3,2.35].forEach(function(x,i){ var cs=GRP(g,x,0,2.4+i*0.2); C(cs,M(0xd8a840),0,0.35,0,0.02,0.7); C(cs,M(0xd8a840),0,0.05,0,0.12,0.1); for(var k=0;k<3;k++){ C(cs,M(0xfff4dc),(k-1)*0.08,0.78,0,0.02,0.1); flame(cs,(k-1)*0.08,0.83,0,0.045); } });
    FLAT(g,M(0xe8a030),0,2.2,0.7,0.5); S(g,M(0xe8a030),0,0.06,2.2,0.4,0.06,0.4);
    light(g,0xffd0a0,1.0,8,0,2.2,2.2);
    var mk=person({cloth:0xe08a30,pant:0x8a5a3a,hair:null,k:1.05,skin:0xf0d0b0,shoe:0x5a4a38}); place(mk,0,0,2.55,0,g); pacer(mk,-1.1,1.0,2.55,0.14,0);
    S(mk.userData.body,M(0x6a4a30),0,0.62,-0.12,0.14,0.12,0.06); for(var i=0;i<6;i++) S(mk.userData.body,M(0x5a3a28),Math.sin(i/5*PI-PI/2)*0.1,0.66-Math.abs(Math.sin(i/5*PI))*0.1,-0.19,0.025);
    var cr=crane(); place(cr,0,0,2.2,0,g); stroll(cr,-1.7,1.7,2.2,0.08,0.0);
    return finish(g); };

  /* ========== 시계탑 ========== */
  R.clocktower=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0x6e5e4c,0xc0a07a,{rug:0x5a7a8a,side:0xb09068,base:0x4a3a2a});
    var br=0xc8963c, dw=M(0x5a3e28), wd=M(0x8a6040);
    for(var i=0;i<10;i++) B(g,M(i%2?0xb8987a:0xc8a888),-2.5+i*0.56,1.4,3.6,0.55,2.8,0.02);
    sign(g,['시계탑','시계 · 태엽 · 수리'],0,2.78,1.5,0.38,'#2a3a5a','#f8e8b0',{size:0.2,top:0.34,lh:0.42,border:'#d8a840'});
    gear(g,-1.8,1.95,3.5,0.55,12,br,0.4,0); gear(g,-0.85,1.5,3.52,0.4,10,0xe0b050,-0.55,0.2); gear(g,-2.2,1.05,3.5,0.32,9,0xa87830,-0.5,0.4);
    gear(g,1.75,1.95,3.5,0.6,12,0xe0b050,-0.36,0); gear(g,0.95,1.6,3.52,0.36,9,br,0.6,0.3); gear(g,2.15,1.15,3.52,0.3,8,0xa87830,0.7,0);
    // 큰 시계판
    var cf=GRP(g,0,2.2,3.5); TOR(cf,M(0x8a5a28),0,0,0,0.42,[0,0,0],0.42); C(cf,M(0xfff6e0),0,0,0.02,0.4,0.03,[PI/2,0,0]); for(var i=0;i<12;i++){ var a=i/12*PI*2; B(cf,M(0x4a3028),Math.sin(a)*0.33,Math.cos(a)*0.33,-0.04,0.03,i%3?0.05:0.09,0.01,[0,0,-a]); }
    var hh=GRP(cf,0,0,-0.06), mh=GRP(cf,0,0,-0.07); B(hh,M(0x3a2418),0,0.09,0,0.04,0.2,0.012); B(mh,M(0x3a2418),0,0.14,0,0.028,0.3,0.012); S(cf,M(0x3a2418),0,0,-0.07,0.035);
    A.push(function(t){ mh.rotation.z=-t*0.5; hh.rotation.z=-t*0.042; });
    // 진자
    var pv=GRP(g,0,1.75,3.45); C(pv,M(0x8a5a28),0,-0.5,0,0.012,1.0); var bob=C(pv,M(br),0,-1.0,0,0.2,0.05,[PI/2,0,0]); C(pv,M(0x8a5a28),0,-1.0,-0.03,0.1,0.02,[PI/2,0,0]); S(pv,M(0x3a2418),0,0,0,0.04);
    A.push(function(t){ pv.rotation.z=Math.sin(t*3.0)*0.35; });
    B(g,dw,0,0.7,3.55,0.9,0.05,0.1);
    // 추 (사슬)
    var wts=[]; [-0.7,0.7].forEach(function(x,i){ var w=GRP(g,x,1.2,3.45); C(w,M(0x7a7a80),0,-0.55,0,0.006,1.1); C(w,M(0x3a3a40),0,-0.1,0,0.1,0.28); S(w,M(0x3a3a40),0,0.04,0,0.1,0.05,0.1); wts.push(w); });
    A.push(function(t){ wts.forEach(function(w,i){ w.position.y=1.65-((t*0.05+i*0.5)%1)*0.9; }); });
    // 종
    var bl=GRP(g,1.0,2.55,3.3); B(g,dw,1.0,2.6,3.4,0.8,0.06,0.06); TP(bl,M(0xe0b050,{r:0.4}),0,-0.15,0,0.2,0.3); TOR(bl,M(0xc8963c),0,-0.3,0,0.2,[PI/2,0,0],0.2); S(bl,M(0x6a4a28),0,-0.34,0,0.04); A.push(function(t){ bl.rotation.z=Math.sin(t*2.4)*0.16*(Math.sin(t*0.5)>-0.2?1:0.2); });
    // 작업대 + 작은 시계들
    var bn=GRP(g,-1.4,0,3.25); B(bn,wd,0,0.75,0,1.3,0.07,0.5); [[-0.6,-0.2],[0.6,-0.2],[-0.6,0.2],[0.6,0.2]].forEach(function(q){ B(bn,dw,q[0],0.37,q[1],0.07,0.74,0.07); });
    for(var i=0;i<3;i++){ C(bn,M(0xfff6e0),-0.4+i*0.25,0.82,-0.1,0.07,0.02,[PI/2,0,0]); TOR(bn,M(br),-0.4+i*0.25,0.82,-0.115,0.075,[0,0,0],0.075); }
    TOR(bn,M(br),0.35,0.8,0.05,0.09,[PI/2,0,0],0.09); B(bn,M(0xc0c4c8),0.45,0.79,-0.1,0.2,0.015,0.03); S(bn,M(0xe85a4a),0.55,0.82,0.1,0.05);
    B(g,wd,1.65,0.9,3.45,0.95,0.04,0.28); B(g,wd,1.65,1.4,3.45,0.95,0.04,0.28); [0,1,2].forEach(function(i){ C(g,M(0xfff6e0),1.35+i*0.3,1.08,3.35,0.1,0.03,[PI/2,0,0]); TOR(g,M([br,0x4a7a8a,0xe86a6a][i]),1.35+i*0.3,1.08,3.32,0.11,[0,0,0],0.11); S(g,M([0x4a7a8a,br,0x6aa86a][i]),1.35+i*0.3,1.5,3.45,0.09,0.1,0.09); });
    lantern(g,-0.9,2.3,3.3,1.0); light(g,0xffe0b0,1.0,8,0,2.2,2.3);
    var ow=owl(1.1); place(ow,-1.0,0.78,3.25,0,g);
    var cm=person({cloth:0x8a6a48,pant:0x4a4a5a,hair:0xe0dcd8,glasses:true,apron:0xb08a58,k:1.05}); place(cm,0.3,0,2.6,0,g); pacer(cm,-1.0,1.1,2.6,0.2,0); TOR(cm.userData.head,M(0x6a4a30),0,0.2,-0.08,0.13,[PI/2-0.3,0,0]);
    return finish(g); };

  /* ========== 항만 크레인 관제실 ========== */
  function harborTex(){ var cv=document.createElement('canvas'); cv.width=1024; cv.height=336; var c=cv.getContext('2d');
    var sk=c.createLinearGradient(0,0,0,200); sk.addColorStop(0,'#7ec0ea'); sk.addColorStop(1,'#fdeccc'); c.fillStyle=sk; c.fillRect(0,0,1024,336);
    c.fillStyle='#fff6e0'; c.beginPath(); c.arc(820,70,32,0,7); c.fill(); c.fillStyle='rgba(255,255,255,0.85)'; [[140,60],[420,40],[640,80]].forEach(function(p){ for(var i=0;i<4;i++){ c.beginPath(); c.ellipse(p[0]+i*28,p[1]+(i%2)*6,40,18,0,0,7); c.fill(); } });
    c.fillStyle='#9ab8a8'; c.beginPath(); c.moveTo(0,200); c.quadraticCurveTo(200,140,420,200); c.quadraticCurveTo(700,150,1024,205); c.lineTo(1024,220); c.lineTo(0,220); c.fill();
    var sea=c.createLinearGradient(0,200,0,336); sea.addColorStop(0,'#5aa8d0'); sea.addColorStop(1,'#2e7aa8'); c.fillStyle=sea; c.fillRect(0,210,1024,126);
    c.fillStyle='rgba(255,255,255,0.35)'; for(var i=0;i<40;i++) c.fillRect((i*97)%1024,225+(i*37)%100,40+(i%3)*16,3);
    c.fillStyle='#d8d4c8'; c.fillRect(0,262,1024,10); var cols=['#e8584a','#3a7ab0','#f0a030','#4aa070','#c04a8a','#e8d050'];
    for(var r=0;r<3;r++) for(var i=0;i<9;i++){ c.fillStyle=cols[(i*2+r*3)%6]; c.fillRect(40+i*52+r*20,262-(r+1)*22,46,20); c.fillStyle='rgba(0,0,0,0.18)'; c.fillRect(40+i*52+r*20,262-(r+1)*22,46,3); }
    c.fillStyle='#f08a2a'; [[620,262],[860,262]].forEach(function(p){ c.fillRect(p[0],110,8,152); c.fillRect(p[0]+70,110,8,152); c.fillRect(p[0]-60,100,220,10); c.fillRect(p[0]+4,90,70,10); });
    c.fillStyle='#e8e4dc'; c.beginPath(); c.moveTo(250,222); c.lineTo(420,222); c.lineTo(440,200); c.lineTo(270,200); c.fill(); c.fillStyle='#c0402a'; c.fillRect(250,222,170,12);
    var t=new T.CanvasTexture(cv); return K.unmirror(t); }
  R.crane=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0x585c66,0x7f90a6,{rug:0x3a4a5a,side:0x72849a,base:0xe8c030});
    var dk=M(0x3a4048), mt=M(0x6a7280);
    B(g,M(0x7f90a6),0,0.55,3.58,5.5,1.1,0.02); B(g,M(0x7f90a6),0,2.75,3.58,5.5,0.3,0.02);
    var hv=K.panel(harborTex(),4.4,1.35); hv.position.set(0,1.78,3.56); g.add(hv);
    B(g,dk,0,2.5,3.56,4.6,0.1,0.06); B(g,dk,0,1.08,3.56,4.6,0.1,0.06); [-2.3,-0.75,0.75,2.3].forEach(function(x){ B(g,dk,x,1.8,3.56,0.1,1.5,0.06); });
    for(var i=0;i<16;i++) B(g,M(i%2?0xf0c830:0x2a2a30),-2.6+i*0.35,0.12,3.58,0.18,0.1,0.03,[0,0,0.5]);
    fpanel(g,['관제실 · 3번 크레인'],{w:640,h:120,bg:'#2a3a4a',fg:'#ffd860',size:0.4,top:0.5,lh:1,border:'#ffd860'},0,2.78,3.52,1.9,0.28);
    // 이동 컨테이너 (창 밖)
    var tr=GRP(g,0,2.3,3.5); B(tr,M(0xf08a2a),0,0,0,0.5,0.06,0.1); C(tr,M(0x2a2a30),0,-0.2,0,0.006,0.4); var cn=B(tr,M(0xe8584a),0,-0.5,0,0.4,0.2,0.2); B(tr,M(0x3a3a40),0,-0.4,0,0.4,0.02,0.2);
    A.push(function(t){ tr.position.x=Math.sin(t*0.25)*1.4; cn.position.y=-0.5-(Math.sin(t*0.7)*0.5+0.5)*0.15; });
    // 콘솔
    var cs=GRP(g,0,0,3.4); B(cs,dk,0,0.4,0,4.4,0.8,0.5); B(cs,mt,0,0.82,-0.03,4.5,0.06,0.58); B(cs,M(0x2a3038),0,0.9,0.12,4.4,0.1,0.3);
    var leds=[]; for(var r=0;r<2;r++) for(var i=0;i<12;i++){ var c=[0x6aff8a,0xff6a5a,0xffd060,0x6ab0ff][(i+r)%4]; var b=S(cs,glow(c,1.1),-1.95+i*0.35+r*0.1,0.88,-0.2-r*0.1,0.028); leds.push(b); }
    A.push(function(t){ leds.forEach(function(l,i){ l.visible=Math.sin(t*(1.5+(i%4)*0.7)+i*2)>-0.6; }); });
    [-1.2,1.3].forEach(function(x,k){ var js=GRP(cs,x,0.86,-0.1); C(js,M(0x2a2a30),0,0.06,0,0.05,0.12); var st=GRP(js,0,0.1,0); C(st,M(0x2a2a30),0,0.1,0,0.015,0.2); S(st,M(k?0xe84a4a:0xf0c830),0,0.22,0,0.04); A.push(function(t){ st.rotation.x=Math.sin(t*0.9+k*2)*0.25; st.rotation.z=Math.sin(t*1.3+k)*0.2; }); });
    var bars=[]; [-1.5,0,1.5].forEach(function(x,k){ var m=GRP(cs,x,0.95,0.15); B(m,dk,0,0.28,0,0.85,0.5,0.06); B(m,M(0x2a3038),0,0.02,-0.02,0.2,0.04,0.12); B(m,glow(0x0a2a1a,0.2),0,0.29,-0.04,0.76,0.42,0.01);
      for(var i=0;i<5;i++){ var b=B(m,glow(k===1?0x6ab0ff:0x6aff8a,1.0),-0.28+i*0.14,0.15,-0.05,0.08,0.1,0.012); bars.push({b:b,i:i+k*3}); } });
    A.push(function(t){ bars.forEach(function(q){ var h=0.06+(Math.sin(t*(1.2+q.i*0.3)+q.i)*0.5+0.5)*0.26; q.b.scale.y=h; q.b.position.y=0.1+h/2; }); });
    var cup=GRP(cs,1.9,0.85,-0.05); C(cup,M(0xf4ecd8),0,0.05,0,0.04,0.1); TOR(cup,M(0xf4ecd8),0.045,0.05,0,0.025,[0,0,0]); mist(cup,0,0.1,0,4,0xf4f4f4);
    B(cs,M(0xe8e4d8),-1.9,0.9,-0.05,0.3,0.14,0.2); C(cs,M(0x2a2a30),-1.78,1.1,-0.05,0.008,0.3);
    // 의자
    var ch=GRP(g,-1.0,0,2.95); C(ch,dk,0,0.05,0,0.2,0.04); C(ch,dk,0,0.2,0,0.03,0.3); B(ch,M(0xc0402a),0,0.4,0,0.4,0.08,0.38); B(ch,M(0xc0402a),0,0.65,0.18,0.4,0.45,0.06); A.push(function(t){ ch.rotation.y=Math.sin(t*0.5)*0.15; });
    light(g,0xdce8ff,0.95,8,0,2.2,2.2);
    var op=person({cloth:0xf08a2a,pant:0x3a4a6a,hair:0x3a2a20,hat:'hard',k:0.95,shoe:0x3a3a40}); place(op,-1.0,0,2.95,0,g); sitPose2(op,0.42); ch.add(op); op.position.set(0,0,0); sitPose2(op,0.42); idle(op,1); A.push(function(t){ op.userData.armR.rotation.z=2.5+Math.sin(t*4)*0.25*(Math.sin(t*0.4)>0.3?1:0); op.userData.armR.rotation.x=0; });
    TOR(op.userData.head,M(0x2a2a30),0,0.0,0.0,0.22,[PI/2,0,0],0.22); S(op.userData.head,M(0x2a2a30),-0.22,0,0,0.05); S(op.userData.head,M(0x2a2a30),0.22,0,0,0.05);
    var gl=bird({body:0xfafafa,wing:0x9aa8b8,beak:0xf0b030,s:1.2}); place(gl,1.5,1.12,3.5,0,g); flapBird(gl,0.5); var gu=gl.userData; A.push(function(t){ gl.position.x=1.5+Math.max(0,Math.sin(t*0.6))*0.0; gl.rotation.y=Math.sin(t*0.4)*0.3; });
    var fl=bird({body:0xfafafa,wing:0x9aa8b8,beak:0xf0b030,s:0.7}); g.add(fl); A.push(function(t){ var u=(t*0.12)%1; fl.position.set(2.2-u*4.4,1.9+Math.sin(u*14)*0.1,3.5); fl.rotation.y=PI/2; fl.rotation.z=Math.sin(t*10)*0.3; });
    return finish(g); };

  /* ========== 정자 ========== */
  R.gazebo=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0x7c9e58,0xbddcee,{rug:0xe8c8a0,side:0xa8d0e8,base:0x5a8a48});
    var wh=M(0xf8f4ec), wd=M(0xc09a68), gr=M(0x5a9a5a);
    DISC(g,M(0xc9a070),0,1.3,2.5,0.03); [2.4,1.6,0.8].forEach(function(r,i){ var t=TOR(g,M(i%2?0xb88a58:0xd8b078),0,0.04,1.3,r,[PI/2,0,0],r); t.scale.z=0.02; });
    // 배경: 울타리 정원 (뒷벽)
    for(var i=0;i<7;i++){ S(g,M(i%2?0x5a9a5a:0x6aaa66),-2.4+i*0.8,0.35,3.45,0.55,0.5,0.4); } B(g,M(0x4a8a4a),0,0.3,3.5,5.4,0.6,0.3);
    for(var i=0;i<9;i++){ S(g,M([0xf06a9a,0xf4d56a,0xffffff,0xb898e0][i%4]),-2.2+i*0.55,0.5+(i%3)*0.08,3.3,0.07); }
    // 트렐리스 + 구름
    for(var i=0;i<12;i++) B(g,wh,-2.2+i*0.4,1.5,3.57,0.03,1.6,0.02,[0,0,0.5]); for(var i=0;i<12;i++) B(g,wh,-2.2+i*0.4,1.5,3.575,0.03,1.6,0.02,[0,0,-0.5]);
    [[-1.6,2.4],[1.2,2.5],[2.2,2.2]].forEach(function(q){ for(var k=0;k<3;k++) S(g,M(0xffffff,{e:0xffffff,ei:0.3}),q[0]+k*0.25,q[1]+(k%2)*0.05,3.56,0.22,0.12,0.02); });
    // 기둥 + 들보
    var cps=[[2.25,1.9],[1.5,3.05],[-1.5,3.05],[-2.25,1.9]];
    cps.forEach(function(p){ C(g,wh,p[0],1.35,p[1],0.1,2.7); C(g,wd,p[0],0.1,p[1],0.15,0.2); C(g,wd,p[0],2.7,p[1],0.14,0.1); });
    for(var i=0;i<cps.length-1;i++){ var a=cps[i],b=cps[i+1]; var dx=b[0]-a[0], dz=b[1]-a[1], L=Math.sqrt(dx*dx+dz*dz); B(g,wd,(a[0]+b[0])/2,2.62,(a[1]+b[1])/2,0.14,0.1,L,[0,Math.atan2(dx,dz),0]); }
    // 화환
    for(var i=0;i<cps.length-1;i++){ var a=cps[i],b=cps[i+1]; for(var k=1;k<8;k++){ var u=k/8; S(g,M([0xf06a9a,0xf4d56a,0xb898e0,0xffffff,0x6ab870][(k+i)%5]),a[0]+(b[0]-a[0])*u,2.52-Math.sin(u*PI)*0.18,a[1]+(b[1]-a[1])*u-0.02,0.055); } }
    // 벤치
    [[-1.0,3.2],[1.0,3.2]].forEach(function(q){ var b=GRP(g,q[0],0,q[1]); B(b,wd,0,0.38,0,1.2,0.06,0.34); B(b,wd,0,0.65,0.18,1.2,0.4,0.05); [-0.5,0.5].forEach(function(x){ B(b,wh,x,0.18,0,0.06,0.36,0.3); }); });
    // 악보대
    var ms=GRP(g,-0.75,0,2.7); C(ms,M(0x3a3a40),0,0.5,0,0.012,1.0); B(ms,M(0x3a3a40),0,0.02,0,0.3,0.03,0.03); B(ms,M(0x3a3a40),0,0.02,0,0.03,0.03,0.3); var sh=GRP(ms,0,1.05,0); sh.rotation.x=-0.3; B(sh,M(0x3a3a40),0,0,0.02,0.4,0.28,0.015); B(sh,M(0xfdf8ec),0,0.01,-0.0,0.36,0.24,0.01); for(var i=0;i<4;i++) B(sh,M(0x5a5a60),0,-0.06+i*0.045,-0.01,0.3,0.006,0.005);
    // 정자 현판
    B(g,wd,0,2.12,3.52,1.3,0.4,0.04); fpanel(g,['정자'],{w:420,h:140,bg:'#3a2a20',fg:'#f8e8b0',size:0.5,top:0.5,lh:1,border:'#d8a840'},0,2.12,3.49,1.2,0.34);
    // 꽃 화분 + 전구
    [[-2.4,2.6],[2.4,2.7]].forEach(function(q,i){ var p=GRP(g,q[0],0,q[1]); C(p,M(0xc98a5a),0,0.15,0,0.2,0.3); for(var k=0;k<7;k++) S(p,M([0xf06a9a,0xb898e0,0xf4d56a][k%3]),Math.sin(k*2)*0.15,0.4+(k%3)*0.08,Math.cos(k*2)*0.12,0.09); S(p,gr,0,0.35,0,0.2,0.1,0.18); });
    for(var i=0;i<11;i++){ var x=cps[0][0]-0.0; }
    light(g,0xfff0d0,0.9,8,0,2.3,2.0);
    var vl=person({cloth:0x3a3a5a,pant:0x3a3a5a,hair:0x3a2a20,hairStyle:'long',k:1.05,skirt:0x4a4a7a}); place(vl,0.2,0,2.75,0,g); idle(vl,1);
    var vn=GRP(vl.userData.body,-0.12,0.78,-0.2); vn.rotation.z=-0.3; S(vn,M(0x9a5a30,{r:0.5}),0,0,0,0.1,0.14,0.04); B(vn,M(0x3a2a20),0,0.17,0,0.025,0.15,0.02);
    var bow=GRP(vl.userData.armR,0,-0.3,0); B(bow,M(0xe8d8b0),0.0,-0.05,-0.2,0.015,0.015,0.4);
    A.push(function(t){ var s=Math.sin(t*2.2); vl.userData.armR.rotation.x=-1.2; vl.userData.armR.rotation.z=0.5+s*0.35; vl.userData.armL.rotation.x=-1.0; vl.userData.armL.rotation.z=-0.4; vl.userData.head.rotation.z=0.12; });
    notes(g,0.2,1.3,2.5,4);
    var r1=rabbit({s:0.9}); place(r1,0,0,2.1,0,g); stroll(r1,-1.7,1.7,2.1,0.15,0.05); animIdle(r1,1);
    var r2=rabbit({s:0.75,body:0xc8a880,earC:0xe8b8a8}); place(r2,0,0,1.8,0,g); stroll(r2,-1.7,1.7,1.8,0.1,0.05); animIdle(r2,2);
    var d1=bird({body:0xffffff,wing:0xe8e4dc,beak:0xf0a8a0,s:0.8}); place(d1,-1.0,0.43,3.2,0,g); flapBird(d1,0); var d2=bird({body:0xf4f0e8,wing:0xd8d4cc,beak:0xf0a8a0,s:0.75}); place(d2,1.2,0.43,3.2,0,g); flapBird(d2,2);
    var bf=butterfly(0xf4a030); g.add(bf); fly(bf,0.0,1.3,2.0,1.5,0.2,0.5,0.5,1);
    return finish(g); };

})();
