/* interiors_b.js — 공공/농장/명소 실내 디오라마 (school library townhall church museum farmhouse barn lighthouse observatory camp lodge)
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

  /* ========== 학교 ========== */
  R.school=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0xd8b88a,0xf8efd8,{rug:0xf0a8a0,side:0xeadcc2,base:0xb89870});
    var wood=M(0xb98c58), dwood=M(0x8a6a44);
    board(g,['오늘의 수업','가나다라 · 1+2=3','친구와 사이좋게 지내요'],{w:900,h:420,bg:'#3f6b58',fg:'#f6f4e6',border:'#e8d6a8',bw:12,size:0.13,top:0.22,lh:0.62,firstBig:true},0,1.78,2.9,1.2,0xb98c58);
    B(g,wood,0,1.1,3.45,3.0,0.06,0.14);
    [-0.7,-0.3,0.55,0.9].forEach(function(x,i){ B(g,M([0xffffff,0xf4b8c8,0xf4e080,0xa8d0f0][i]),x,1.15,3.45,0.14,0.025,0.025); });
    board(g,['가 나 다','A B C'],{w:256,h:256,bg:'#ffe9a8',fg:'#c96a5a',size:0.2,top:0.3,lh:0.45,border:'#e0a040'},1.72,1.8,0.4,0.5,0xb98c58);
    board(g,['숙제','검사'],{w:256,h:256,bg:'#cfe6f4',fg:'#4a6a9a',size:0.2,top:0.3,lh:0.45,border:'#7a9ccf'},-1.72,1.8,0.4,0.5,0xb98c58);
    clockFace(g,-1.1,2.55,3.55,0.24);
    var bell=GRP(g,1.2,2.5,3.35); C(bell,M(0x8a6a44),0,0.34,0,0.03,0.08); S(bell,M(0xf0c860),0,0.12,0,0.18,0.18,0.18); C(bell,M(0xf0c860),0,0.02,0,0.2,0.04); S(bell,M(0x8a6a44),0,-0.04,0,0.05);
    A.push(function(t){ bell.rotation.z=Math.sin(t*2.2)*0.18*(Math.sin(t*0.3)>0.2?1:0.15); });
    // 교탁
    var desk=GRP(g,1.35,0,3.25); B(desk,dwood,0,0.62,0,1.0,0.08,0.5); B(desk,wood,0,0.31,0.08,0.9,0.62,0.3); S(desk,M(0xd85a4a),0.3,0.72,-0.05,0.06); S(desk,M(0x6a9a5a),0.3,0.79,-0.05,0.02,0.03,0.02); B(desk,M(0xf4d0d0),-0.2,0.67,-0.05,0.2,0.04,0.15);
    // 지구본
    var gl=GRP(g,0.55,0,3.3); C(gl,dwood,0,0.03,0,0.14,0.05); C(gl,dwood,0,0.3,0,0.025,0.5);
    var ball=GRP(gl,0,0.7,0); S(ball,M(0x6aa8d8,{r:0.6}),0,0,0,0.24); [[0.1,0.05,-0.2,0.1,0.07],[-0.12,0.18,-0.15,0.09,0.06],[0.05,-0.12,-0.2,0.07,0.05],[0.2,-0.05,0.1,0.07,0.05]].forEach(function(q){ S(ball,M(0x8cc07a),q[0],q[1],q[2],q[3],q[4],0.04); });
    TOR(gl,M(0xc09a50),0,0.7,0,0.27,[0.3,0,0.4]); A.push(function(t){ ball.rotation.y=t*0.6; });
    // 학생 책상 2개 + 의자
    [-0.9,-1.65].forEach(function(x){ var d=GRP(g,x,0,3.3); B(d,wood,0,0.52,0,0.55,0.05,0.5); [[-0.23,-0.2],[0.23,-0.2],[-0.23,0.2],[0.23,0.2]].forEach(function(q){ B(d,dwood,q[0],0.26,q[1],0.04,0.52,0.04); }); B(d,M(0xf4ecd8),0,0.55,0,0.3,0.015,0.25); B(d,M(0xe8786a),0.15,0.57,0.05,0.12,0.02,0.16);
      var ch=GRP(g,x,0,2.95); B(ch,M(0xc98a50),0,0.3,0,0.4,0.04,0.34); B(ch,M(0xc98a50),0,0.5,0.17,0.4,0.34,0.04); [[-0.16,-0.14],[0.16,-0.14],[-0.16,0.14],[0.16,0.14]].forEach(function(q){ B(ch,dwood,q[0],0.15,q[1],0.03,0.3,0.03); }); });
    var sh=GRP(g,1.9,0,3.0); B(sh,wood,0,0.45,0,0.3,0.9,0.4);
    plant(g,-1.95,3.3,1.1);
    S(g,M(0xe8786a),-1.5,0.16,2.7,0.14,0.18,0.1);
    // 사이드 책상(화면 밖에도 일부)
    [1,-1].forEach(function(sd){ [0.7,1.55,2.4].forEach(function(z){ var d=GRP(g,sd*2.5,0,z); B(d,wood,0,0.5,0,0.45,0.05,0.6); [[-0.18,-0.25],[0.18,-0.25],[-0.18,0.25],[0.18,0.25]].forEach(function(q){ B(d,dwood,q[0],0.25,q[1],0.04,0.5,0.04); }); }); });
    var teacher=person({cloth:0x9a7ab0,pant:0x5a5a7a,hair:0x4a3a30,hairStyle:'bun',glasses:true,k:1.08,skirt:0x8a6aa0});
    place(teacher,0.2,0,2.98,0,g); pacer(teacher,-0.3,0.75,3.0,0.22,0);
    var k1=person({cloth:0xf4d56a,hair:0x3a2a20,pant:0x5a6a9a,k:0.82}); k1.position.set(-0.9,0,2.95); g.add(k1); sitPose(k1,0.3); idle(k1,1);
    A.push(function(t){ k1.userData.armR.rotation.x=-1.1+Math.sin(t*6)*0.12; k1.userData.armL.rotation.x=-0.9; k1.userData.head.rotation.x=0.2; });
    var k2=person({cloth:0xe8786a,hair:0x7a4a30,hairStyle:'pig',pant:0x7a5a6a,k:0.82}); k2.position.set(-1.65,0,2.95); g.add(k2); sitPose(k2,0.3); idle(k2,2);
    A.push(function(t){ var v=Math.sin(t*3); k2.userData.armR.rotation.z=2.7+Math.max(0,v)*0.2; k2.userData.armR.rotation.x=0; });
    var k3=person({cloth:0x8cc0a0,hair:0x2a2a2a,pant:0x6a6a8a,hat:'cap',hatC:0x6a9ad0,k:0.8}); k3.position.set(1.85,0,2.6); k3.rotation.y=0.3; g.add(k3); hop(k3,0,0.1,4.5); idle(k3,3);
    return finish(g); };

  /* ========== 도서관 ========== */
  function books(p,x,y,z,w,h,d,n,alongZ,seed){ // 책 한 줄
    var pal=[0xe8786a,0x7a9ccf,0xf0d080,0x8cc08a,0xb89ad0,0xf4a870,0x6ab0b8,0xd88aa8], cx=-w/2, i=0, r=seed||1;
    while(cx<w-0.02-w/2 && i<n){ r=(r*9301+49297)%233280; var rr=r/233280; var bw=0.045+rr*0.04, bh=h*(0.68+((r>>3)%30)/100); if(cx+bw>w/2) break;
      var m=M(pal[(i+(r>>2))%pal.length]);
      if(alongZ) B(p,m,x,y+bh/2,z+cx+bw/2,d*0.9,bh,bw); else B(p,m,x+cx+bw/2,y+bh/2,z,bw,bh,d*0.9);
      cx+=bw+0.005; i++; } }
  function shelf(g,x,z,w,h,rows,alongZ,seed){ // 책장 유닛 (중심 x,z)
    var wd=M(0x9a6a40), gp=GRP(g,x,0,z), d=0.34;
    if(alongZ){ B(gp,wd,0,h/2,-w/2,d,h,0.05); B(gp,wd,0,h/2,w/2,d,h,0.05); B(gp,M(0x7a5232),d*0.5-0.01,h/2,0,0.03,h,w); }
    else { B(gp,wd,-w/2,h/2,0,0.05,h,d); B(gp,wd,w/2,h/2,0,0.05,h,d); B(gp,M(0x7a5232),0,h/2,d*0.5-0.01,w,h,0.03); }
    var rh=(h-0.1)/rows;
    for(var r=0;r<rows;r++){ var y=0.05+r*rh; if(alongZ) B(gp,wd,0,y,0,d,0.04,w); else B(gp,wd,0,y,0,w,0.04,d); books(gp,0,y+0.02,0,w-0.12,rh-0.06,d,12,alongZ,seed+r*7); }
    if(alongZ) B(gp,wd,0,h,0,d+0.04,0.05,w+0.05); else B(gp,wd,0,h,0,w+0.05,0.05,d+0.04);
    return gp; }
  R.library=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0x9b7650,0xf0dfc2,{rug:0x8aa8a0,side:0xe0cdaa,base:0x7a5a3a});
    shelf(g,1.3,3.4,1.5,2.25,5,false,3); shelf(g,-1.3,3.4,1.5,2.25,5,false,11);
    board(g,['도서관','조용히 읽어요'],{w:512,h:300,bg:'#6a8a78',fg:'#fdf4e0',border:'#e8d6a8',bw:10,size:0.2,top:0.34,lh:0.4,firstBig:true},0,2.4,0.95,0.55,0x7a5232);
    B(g,M(0x7a5232),0,1.5,3.6,0.7,1.2,0.08); PL(g,M(0xbfe3f4,{e:0xcfeaf6,ei:0.2,ds:true}),0,1.5,3.55,0.58,1.05); B(g,M(0x7a5232),0,1.5,3.52,0.04,1.05,0.04); B(g,M(0x7a5232),0,1.5,3.52,0.58,0.04,0.04);
    shelf(g,2.52,1.1,1.1,2.1,3,true,20); shelf(g,-2.52,1.1,1.1,2.1,3,true,30);
    // 사다리 (오른쪽 책장에 기대어)
    var lad=GRP(g,-0.65,0,3.2); lad.rotation.x=-0.12; [-0.2,0.2].forEach(function(x){ B(lad,M(0xc9a070),x,1.1,0,0.05,2.2,0.05); }); for(var i=0;i<8;i++) B(lad,M(0xc9a070),0,0.25+i*0.27,0,0.4,0.04,0.05);
    // 테이블 + 램프
    var tb=GRP(g,0.05,0,3.05); C(tb,M(0xc9a070),0,0.62,0,0.42,0.06); C(tb,M(0x8a6a44),0,0.3,0,0.06,0.6); C(tb,M(0x8a6a44),0,0.02,0,0.25,0.04);
    B(tb,M(0xf4ecd8),0.1,0.67,-0.1,0.3,0.03,0.22,[0,0.2,0]); B(tb,M(0xd88a8a),-0.15,0.7,0.05,0.2,0.07,0.15,[0,-0.3,0]);
    var lp=GRP(tb,-0.28,0.65,0.1); C(lp,M(0x8a6a44),0,0.15,0,0.02,0.3); TP(lp,M(0xffe4a0,{e:0xffc866,ei:0.9}),0,0.32,0,0.14,0.14);
    // 고양이 의자 (오른쪽 책장 앞)
    var ch1=GRP(g,-1.5,0,2.95); B(ch1,M(0x8a5a5a),0,0.3,0,0.44,0.08,0.4); B(ch1,M(0x8a5a5a),0,0.6,0.18,0.44,0.5,0.06); [[-0.18,-0.16],[0.18,-0.16],[-0.18,0.16],[0.18,0.16]].forEach(function(q){ B(ch1,M(0x6a4a30),q[0],0.13,q[1],0.04,0.26,0.04); });
    // 안락의자 독서 코너 (왼쪽)
    var nook=GRP(g,1.45,0,2.9); S(nook,M(0xe0a0a0),0,0.28,0,0.38,0.24,0.32); S(nook,M(0xe0a0a0),0,0.58,0.22,0.38,0.34,0.12); S(nook,M(0xd88a8a),-0.34,0.42,0,0.1,0.22,0.3); S(nook,M(0xd88a8a),0.34,0.42,0,0.1,0.22,0.3);
    DISC(g,M(0xf0d8a0),1.45,2.55,0.6,0.013);
    var fl=GRP(g,1.95,0,2.8); C(fl,M(0x8a6a44),0,0.6,0,0.02,1.2); TP(fl,M(0xffe4a0,{e:0xffc866,ei:0.9}),0,1.25,0,0.2,0.2); plant(g,-1.95,2.85,1.1);
    S(g,M(0xf4a8c0),0.8,0.1,2.6,0.2,0.1,0.2);
    var lib=person({cloth:0x7a9a8a,pant:0x6a5a5a,hair:0x8a8a90,hairStyle:'bun',glasses:true,k:1.05,skirt:0x6a8a7a}); place(lib,-0.3,0,2.8,0,g); pacer(lib,-1.0,0.3,2.85,0.22,0);
    B(lib.userData.armR,M(0xd88a8a),0.03,-0.3,-0.08,0.16,0.2,0.03);
    var kid=person({cloth:0xf4d56a,hair:0x3a2a20,k:0.82,pant:0x6a7aa0}); kid.position.set(1.45,0.0,2.82); g.add(kid); sitPose(kid,0.36); idle(kid,1);
    B(kid,M(0xe86a6a),0,0.58,-0.2,0.2,0.03,0.15,[0.3,0,0]); kid.userData.armL.rotation.x=-1.0; kid.userData.armR.rotation.x=-1.0; kid.userData.head.rotation.x=0.25;
    var c=cat({body:0xe8b070,spots:[0xfff0d8]}); place(c,-1.5,0.34,2.95,0.1,g); animIdle(c,2);
    var ow=owl(1.0); place(ow,1.3,2.27,3.4,0,g);
    return finish(g); };


  /* ========== 시청 ========== */
  R.townhall=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0xd8d0c0,0xf0e4cc,{rug:0x9a5a5a,side:0xe8dcc4,base:0x6a7aa0});
    // 큰 러그(길) + 금테
    FLAT(g,M(0xd8b860),0,1.4,2.1,2.8,0.011); FLAT(g,M(0xb85a5a),0,1.4,1.9,2.6,0.013);
    for(var i=0;i<5;i++) S(g,M(0xe8c870),0,0.018,0.3+i*0.5,0.12,0.004,0.06);
    // 푸른 벽 아래
    B(g,M(0x6a7aa0),0,0.5,3.58,5.5,1.0,0.06); B(g,M(0xf4ecd8),0,1.02,3.57,5.5,0.05,0.08);
    board(g,['마을 회관','함께 만드는 우리 마을'],{w:640,h:220,bg:'#4a5a8a',fg:'#fdf0c8',border:'#e8c870',bw:10,size:0.2,top:0.36,lh:0.38,firstBig:true},0,2.45,2.0,0.5,0xc9a050);
    clockFace(g,0,1.8,3.55,0.28);
    // 게시판 2개 (공지)
    var b1=['공지','· 축제 준비','· 청소의 날','· 반상회 7시'], b2=['마을 소식','· 새 빵집 오픈','· 분실물 보관','· 고양이 찾아요'];
    board(g,b1,{w:380,h:400,bg:'#d8b080',fg:'#5a4632',border:'#8a6a44',bw:12,size:0.075,top:0.18,lh:0.7,firstBig:true},1.85,1.7,0.9,0.95,0x8a6a44);
    board(g,b2,{w:380,h:400,bg:'#d8b080',fg:'#5a4632',border:'#8a6a44',bw:12,size:0.075,top:0.18,lh:0.7,firstBig:true},-1.85,1.7,0.9,0.95,0x8a6a44);
    [[1.6,1.9,0xf6e6a0],[2.0,1.45,0xf4b8c8],[-1.65,1.5,0xa8d0f0],[-2.05,1.95,0xf6e6a0]].forEach(function(q){ B(g,M(q[2]),q[0],q[1],3.5,0.16,0.18,0.01); });
    // 시장 책상
    var ds=GRP(g,0,0,3.0); B(ds,M(0x9a6a44),0,0.68,0,1.7,0.1,0.65); B(ds,M(0x8a5a38),-0.7,0.33,0,0.25,0.66,0.6); B(ds,M(0x8a5a38),0.7,0.33,0,0.25,0.66,0.6); B(ds,M(0x7a4a2e),0,0.35,0.25,1.1,0.6,0.05);
    B(ds,M(0xf4ecd8),-0.35,0.74,-0.08,0.3,0.02,0.22,[0,0.2,0]); C(ds,M(0xd8c060),0.45,0.76,-0.1,0.07,0.05); // 도장
    var nm=K.panel(K.textTex(['시장'],{w:256,h:100,bg:'#d8b860',fg:'#5a4632',size:0.45,top:0.5,lh:1}),0.4,0.15); nm.position.set(0.0,0.5,-0.34); ds.add(nm);
    var lp=GRP(ds,-0.65,0.73,0.05); C(lp,M(0x6a8a6a),0,0.14,0,0.02,0.28); TP(lp,M(0xffe4a0,{e:0xffc866,ei:0.9}),0,0.3,0,0.12,0.12);
    // 시장 의자
    B(g,M(0x8a3a3a),0,0.35,3.52,0.5,0.7,0.1); B(g,M(0x8a3a3a),0,0.33,3.35,0.5,0.08,0.4);
    // 깃발 2개
    function flag(x,c1,c2,txt){ var f=GRP(g,x,0,3.25); C(f,M(0xc9a050),0,1.2,0,0.025,2.4); S(f,M(0xf0c860),0,2.45,0,0.05); C(f,M(0x8a6a44),0,0.03,0,0.14,0.06);
      var arm=GRP(f,0.0,2.2,0); var cl=B(arm,M(c1,{ds:true}),0.3,0,0,0.6,0.42,0.02); B(arm,M(c2),0.3,0,-0.012,0.58,0.1,0.01); S(arm,M(0xfff0c0),0.3,0.0,-0.02,0.08,0.08,0.01); A.push(function(t){ arm.rotation.y=Math.sin(t*2+x)*0.15; cl.scale.x=0.6+Math.sin(t*3+x)*0.03; }); }
    flag(2.35,0x6a8ac8,0xf0c860); flag(-2.35,0xd88a7a,0xf4ecd8);
    // 샹들리에
    var ch=GRP(g,0,2.55,1.5); C(ch,M(0xc9a050),0,0.2,0,0.02,0.5); TOR(ch,M(0xc9a050),0,0,0,0.35,[PI/2,0,0]); for(var i=0;i<6;i++){ var a=i/6*PI*2; S(ch,M(0xffe8a8,{e:0xffd070,ei:1}),Math.sin(a)*0.35,0.07,Math.cos(a)*0.35,0.05); }
    // 대리석 기둥 + 화분
    [1].forEach(function(){ [-2.5,2.5].forEach(function(x){ C(g,M(0xf2ece0),x,1.1,0.2,0.14,2.2); C(g,M(0xd8cfbc),x,0.05,0.2,0.2,0.1); C(g,M(0xd8cfbc),x,2.2,0.2,0.2,0.1); }); }); plant(g,-2.45,2.7,1.2); plant(g,2.45,2.7,1.2);
    // 거주자
    var mayor=person({cloth:0x5a6a9a,pant:0x4a4a6a,hair:0x8a8a90,beard:true,hat:'top',hatC:0x3a3a5a,k:1.1,apron:0xe8c870}); mayor.position.set(0,0.0,3.35); g.add(mayor); sitPose(mayor,0.42); idle(mayor,0); mayor.userData.armR.rotation.x=-1.0;
    A.push(function(t){ mayor.userData.armR.rotation.x=-1.1+Math.sin(t*5)*0.08*(Math.sin(t*0.4)>0?1:0); });
    mayor.position.y=0.38;
    var clerk=person({cloth:0xd88a98,pant:0x5a5a7a,hair:0x3a2a20,hairStyle:'long',k:1.0}); place(clerk,1.0,0,2.95,0,g); pacer(clerk,-1.7,1.7,2.95,0.3,0); B(clerk.userData.armR,M(0xf4ecd8),0.05,-0.3,-0.1,0.22,0.02,0.28);
    var pig=bird({body:0xe8e8f0,belly:0xf4f4fa,wing:0xb8b8c8,s:1.0}); place(pig,-2.35,1.7+0.5,3.4,0,g); pig.position.y=2.4; B(g,M(0xc9b89a),-2.35,2.33,3.4,0.4,0.05,0.2); birdIdle(pig,1,0.1);
    var citizen=person({cloth:0x9ac08a,pant:0x7a6a5a,hair:0x2a2a2a,hat:'beanie',hatC:0xe8786a,k:0.95}); place(citizen,2.4,0,2.8,PI/2,g); idle(citizen,3);
    var dg=dog({body:0xd8b078,earC:0xb8905a,snout:0xf0d8b0}); place(dg,-2.2,0,2.4,0,g); animIdle(dg,1,'wag');
    return finish(g); };

  /* ========== 교회 ========== */
  R.church=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0xd0b58c,0xf7efe2,{rug:0xb85a6a,side:0xefe4d0,base:0xb89870});
    light(g,0xffd9a0,1.1,8,0,2.2,2.0);
    FLAT(g,M(0xb85a6a),0,1.4,1.4,2.8,0.012); FLAT(g,M(0xe8c870),0,1.4,1.5,2.9,0.011);
    // 스테인드글라스 (뒷벽 큰 창)
    B(g,M(0x8a6a50),0,1.65,3.6,1.9,2.3,0.1); var cols=[0xe8786a,0x6a9ad8,0xf0d060,0x7ac088,0xc08ad0,0xf4a060];
    var win=GRP(g,0,1.55,3.52); for(var cx=0;cx<4;cx++) for(var cy=0;cy<6;cy++){ var c=cols[(cx*3+cy*2+(cx&cy))%6]; B(win,M(c,{e:c,ei:0.28,ds:true,r:0.4}),(cx-1.5)*0.4,(cy-2.5)*0.33,0,0.36,0.3,0.02); }
    for(var i=0;i<4;i++){ var c=cols[(i*2)%6]; var q=S(win,M(c,{e:c,ei:0.28,r:0.4}),(i-1.5)*0.35,1.17+(i%3==1?0.1:0),0,0.17,0.17,0.02); }
    S(win,M(0xfff4c0,{e:0xfff0a0,ei:0.5}),0,1.42,0.0,0.14,0.14,0.02);
    // 빛줄기
    [[-0.5,0.4],[0.3,0.55],[-0.1,0.6]].forEach(function(q,i){ var m=M(0xffeab0,{op:0.12,ds:true,e:0xffe090,ei:0.5}); var b=PL(g,m,q[0],1.5,2.2+i*0.2,0.45,2.6,[0.7,0,0.0]); b.rotation.order='YXZ'; b.rotation.x=-0.95; b.position.set(q[0]*1.4,1.5,2.4); b.rotation.z=0; A.push(function(t){ m.opacity=0.1+0.04*Math.sin(t*1.2+i); }); });
    board(g,['주님의 집','사랑하고 감사해요'],{w:512,h:200,bg:'#f2e6cc',fg:'#6a4a3a',border:'#c9a050',bw:8,size:0.19,top:0.34,lh:0.4,firstBig:true},0,0.5,1.0,0.3,0xc9a050);
    // 제단
    var al=GRP(g,0,0,3.15); B(al,M(0xf4eee0),0,0.5,0,1.3,1.0,0.5); B(al,M(0xe8c870),0,0.8,-0.26,1.2,0.1,0.02); B(al,M(0xc9a050),0,1.03,0,1.4,0.07,0.6);
    B(al,M(0xf0d878,{e:0xf0d060,ei:0.5}),0,1.35,0,0.05,0.5,0.05); B(al,M(0xf0d878,{e:0xf0d060,ei:0.5}),0,1.45,0,0.3,0.05,0.05);
    [-0.5,0.5].forEach(function(x){ C(al,M(0xf4eee0),x,1.18,0,0.045,0.22); flame(al,x,1.3,0,0.12); });
    B(al,M(0xe8786a),0,0.58,-0.26,0.6,0.5,0.01);
    // 촛대 스탠드
    [-1.8,1.8].forEach(function(x){ var s=GRP(g,x,0,3.15); C(s,M(0xc9a050),0,0.6,0,0.025,1.2); C(s,M(0xc9a050),0,0.03,0,0.14,0.06); C(s,M(0xf4eee0),0,1.3,0,0.045,0.2); flame(s,0,1.42,0,0.11); S(s,M(0xc9a050),0,1.18,0,0.08,0.03,0.08); });
    // 긴 의자 (양 옆)
    [1,-1].forEach(function(sd){ [0.5,1.3,2.1].forEach(function(z){ var p=GRP(g,sd*2.42,0,z); B(p,M(0xa8794a),0,0.3,0,0.5,0.06,0.3); B(p,M(0x8a5a38),sd*0.2,0.55,0,0.06,0.5,0.32); B(p,M(0x8a5a38),0,0.1,0,0.45,0.2,0.28); }); });
    // 설교단
    var pu=GRP(g,-2.2,0,3.05); B(pu,M(0x8a5a38),0,0.5,0,0.6,1.0,0.5); B(pu,M(0xa8794a),0,1.02,0,0.7,0.06,0.6); B(pu,M(0xf4ecd8),0,1.1,0,0.3,0.04,0.22,[0.4,0,0]);
    // 종 줄 + 아치 장식
    for(var i=0;i<2;i++){ var ar=new T.Mesh(GEO.sm,M(0xe8dcc4)); ar.scale.set(0.9,0.9,0.1); ar.position.set(i?1.8:-1.8,2.45,3.55); g.add(ar); }
    var bell=GRP(g,2.0,0,3.35); B(bell,M(0xf4eee0),0,1.1,0,0.05,2.2,0.05); S(bell,M(0xd8b060),0,0.02,0,0.08); 
    // 화분 꽃 & 성가대 책
    plant(g,2.35,3.25,1.1); S(g,M(0xf4a8b8),-2.35,0.3,3.3,0.1); C(g,M(0xc9a050),-2.35,0.12,3.3,0.1,0.24);
    // 거주자
    var rev=person({cloth:0x4a4a6a,pant:0x3a3a5a,hair:0xb8b8c0,k:1.08,skirt:0x4a4a6a}); place(rev,1.1,0,3.0,0,g); pacer(rev,-1.2,1.2,2.95,0.2,0); B(rev.userData.armR,M(0x8a3a3a),0.02,-0.3,-0.08,0.12,0.16,0.03);
    [-1,1].forEach(function(sd,i){ var ch=person({cloth:0xfdf4e8,pant:0xfdf4e8,skirt:0xfdf4e8,hair:i?0x7a4a30:0x2a2a2a,hairStyle:i?'pig':null,k:0.78}); place(ch,(i?1.3:-1.3),0,2.95,0,g); idle(ch,i*2);
      var mo=new T.Mesh(GEO.ci,M(0x6a3a3a)); mo.scale.set(0.035,0.04,1); mo.position.set(0,0.82,-0.215); ch.add(mo); ch.userData.mouth=mo; A.push(function(t){ var v=Math.max(0,Math.sin(t*5+i*2)); mo.scale.set(0.03+v*0.02,0.02+v*0.04,1); }); });
    var dove=bird({body:0xfdfaf2,belly:0xfffefa,wing:0xe8e4da,beak:0xf0a888,s:0.9}); place(dove,2.4,0.66,1.3,PI/2,g); B(g,M(0x8a5a38),2.4,0.6,1.3,0.1,0.01,0.1); birdIdle(dove,1,0.05);
    A.push(function(t){ dove.position.y=0.67+Math.max(0,Math.sin(t*1.7))*0.02; });
    return finish(g); };

  /* ========== 박물관 ========== */
  function glassCase(g,x,z,w,h,d,item){ var c=GRP(g,x,0,z); C(c,M(0x8a6a50),0,0.3,0,w*0.5,0.6); B(c,M(0x6a4a3a),0,0.62,0,w*1.1,0.04,d*1.1);
    B(c,M(0xcfe8f2,{op:0.28,ds:true,r:0.3}),0,0.62+h/2,0,w,h,d); B(c,M(0x8a6a50),0,0.62+h,0,w*1.05,0.03,d*1.05); B(c,M(0xb04a4a),0,0.65,0,w*0.9,0.01,d*0.9); if(item) item(c,0.65); return c; }
  R.museum=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0xcfc4b0,0xe6dcc8,{rug:0x8a5a6a,side:0xe0d4bc,base:0x9a5a5a});
    FLAT(g,M(0x9a5a5a),0,1.4,1.4,2.6,0.011);
    var bone=M(0xf2ead6);
    // 공룡 뼈대 (뒷벽 중앙)
    var dn=GRP(g,0,0,3.15); B(dn,M(0x8a6a50),0,0.07,0,2.2,0.14,0.8); 
    for(var i=0;i<13;i++){ var t=i/12; var x=-0.95+t*1.8, y=1.0+Math.sin(t*PI)*0.35-t*0.15; S(dn,bone,x,y,0,0.085-0.03*Math.abs(t-0.45)); if(i>1&&i<9){ var rib=new T.Mesh(GEO.sm,bone); rib.scale.set(0.2,0.3,0.1); rib.position.set(x,y-0.04,0); rib.scale.set(0.16,0.28,0.1); rib.rotation.x=PI; dn.add(rib); } }
    // 꼬리
    for(var i=0;i<6;i++) S(dn,bone,0.9+i*0.13,0.85-i*0.1,0,0.06-i*0.008);
    // 목+머리
    for(var i=0;i<4;i++) S(dn,bone,-1.0-i*0.1,1.1+i*0.1,0,0.06); S(dn,bone,-1.45,1.55,0,0.17,0.12,0.1); S(dn,bone,-1.65,1.5,0,0.13,0.06,0.08); S(dn,M(0x3a3028),-1.48,1.6,-0.07,0.03);
    for(var i=0;i<5;i++) KN(dn,M(0xfffaf0),-1.56-i*0.04,1.45,-0.04,0.012,0.04,[PI,0,0]);
    // 다리
    [-0.2,0.45].forEach(function(x){ C(dn,bone,x,0.55,0,0.045,0.8); S(dn,bone,x,0.16,-0.05,0.1,0.04,0.12); C(dn,bone,x-0.1,0.7,0,0.04,0.5,[0,0,0.6]); });
    C(dn,bone,-0.85,1.05,-0.0,0.03,0.3,[0,0,0.7]);
    var pq=K.panel(K.textTex(['공룡 화석','쥐라기 · 1억 5천만 년'],{w:420,h:150,bg:'#f4ecd8',fg:'#5a3a3a',size:0.17,top:0.34,lh:0.45,firstBig:true,border:'#9a5a5a',bw:6}),0.9,0.32); pq.position.set(0,0.62,2.62); pq.rotation.x=-0.5; g.add(pq); C(g,M(0x8a6a50),0,0.3,2.66,0.03,0.6);
    board(g,['마을 박물관','옛날 옛적 이야기'],{w:512,h:200,bg:'#8a5a6a',fg:'#fdf0d8',border:'#e8c870',bw:8,size:0.19,top:0.34,lh:0.4,firstBig:true},0,2.55,1.5,0.4,0x6a4a3a);
    // 진열장
    glassCase(g,1.85,3.2,0.7,0.8,0.6,function(c,y){ var v=GRP(c,0,y,0); TP(v,M(0x7a9ccf),0,0.2,0,0.12,0.4); S(v,M(0x7a9ccf),0,0.4,0,0.1,0.06,0.1); [0.1,0.25].forEach(function(h){ TOR(v,M(0xf0d080),0,h,0,0.1,[PI/2,0,0]); }); });
    glassCase(g,-1.85,3.2,0.7,0.8,0.6,function(c,y){ var a=GRP(c,0,y+0.18,0); a.rotation.x=PI/2; a.rotation.y=PI/2; for(var i=0;i<5;i++) TOR(a,M(0xd8a878),0,0,0,0.04+i*0.04,[0,0,0],0.04+i*0.04); S(a,M(0xd8a878),0.05,0,0.0,0.07); });
    // 옆 진열 (벽면)
    [[2.5,0.6],[2.5,1.6],[-2.5,0.6],[-2.5,1.6]].forEach(function(q,i){ glassCase(g,q[0],q[1]+0.2,0.38,0.5,0.4,function(c,y){ if(i%2) { S(c,M(0xe8786a),0,y+0.15,0,0.12,0.12,0.12); S(c,M(0xf0d080),0.05,y+0.1,0.05,0.07); } else { var m=S(c,M(0x8cc0d8,{e:0x6aa8d0,ei:0.4}),0,y+0.2,0,0.1,0.15,0.1); } }); });
    // 그림 액자 (벽)
    [[-1.0,2.0,0xa8d0b0],[1.0,2.0,0xf0c8a0]].forEach(function(q,i){ var fr=B(g,M(0xc9a050),q[0],q[1],3.6,0.8,0.62,0.06); var p=PL(g,M(q[2],{ds:true}),q[0],q[1],3.55,0.68,0.5); S(g,M([0xf0d060,0xe8786a][i]),q[0]-0.15,q[1]+0.1,3.54,0.08); TP(g,M(0x6a9ad0),q[0]+0.1,q[1]-0.12,3.54,0.12,0.1,[PI/2,0,0]); });
    [[-2.0,2.2,'도자기'],[2.0,2.2,'옛 지도']].forEach(function(q){ var p=K.panel(K.textTex([q[2]],{w:200,h:80,bg:'#f4ecd8',fg:'#5a3a3a',size:0.4,top:0.5,lh:1}),0.4,0.15); p.position.set(q[0],q[1]-0.5,3.55); g.add(p); });
    // 밧줄 기둥
    [[-1.0,1.8],[1.0,1.8]].forEach(function(q){ C(g,M(0xc9a050),q[0],0.35,q[1]+0.1,0.03,0.7); S(g,M(0xc9a050),q[0],0.72,q[1]+0.1,0.05); });
    var rope=B(g,M(0xc04a4a),0,0.55,1.9,2.0,0.03,0.03); 
    plant(g,2.35,2.75,1.1);
    var cur=person({cloth:0x8a5a6a,pant:0x4a4a5a,hair:0xb0b0b8,glasses:true,k:1.08,hat:null}); B(cur,M(0xe8c870),0,0.7,-0.2,0.12,0.04,0.02); place(cur,0.0,0,2.78,0,g); pacer(cur,-1.6,1.6,2.8,0.28,0);
    var kid=person({cloth:0xf4a8a0,hair:0x4a3a30,hairStyle:'pig',k:0.78,pant:0x6a8aa0}); place(kid,2.45,0,2.4,PI/2,g); idle(kid,2); A.push(function(t){ kid.userData.head.rotation.x=0.1+Math.sin(t)*0.08; kid.userData.armR.rotation.z=2.5; });
    var ow=owl(0.9); place(ow,-2.45,0.82,1.6,PI/2,g); ow.position.y=0.5+0.38;
    var cat2=cat({body:0x9aa0b0,spots:[0xdde0e8]}); place(cat2,-0.9,0,2.85,0.5,g); animIdle(cat2,2);
    return finish(g); };

  /* ========== 농가 ========== */
  R.farmhouse=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0xc79a64,0xf2dcb8,{rug:0xd8a878,side:0xe8cfa6,base:0xa8794a});
    light(g,0xffb870,1.0,7,-1.3,1.0,2.6);
    var wd=M(0x9a6a40);
    // 벽 보 (서까래)
        B(g,wd,0,2.8,3.4,5.6,0.14,0.1);
    // 허브 매달기
    for(var i=0;i<7;i++){ var x=-2.4+i*0.8, col=[0x8cc07a,0xb89ad0,0xf0a0b0,0x9ad0a0,0xf0d070,0x8cc07a,0xb89ad0][i], h=GRP(g,x,2.7,3.45); C(h,M(0xa88a5a),0,-0.1,0,0.008,0.2); for(var j=0;j<4;j++) S(h,M(col),(j-1.5)*0.03,-0.26-(j%2)*0.05,0,0.05,0.1,0.04); A.push(function(t){ h.rotation.z=Math.sin(t*1.5+x)*0.04; }); }
    // 벽난로 (뒷벽 왼쪽)
    var fp=GRP(g,-1.35,0,3.4); B(fp,M(0xb0a090),0,0.6,0,1.1,1.2,0.4); B(fp,M(0x4a3a30),0,0.45,-0.18,0.6,0.7,0.06); B(fp,wd,0,1.28,-0.02,1.3,0.1,0.5); 
    for(var i=0;i<6;i++) S(fp,M(0xc8b8a0),((i%3)-1)*0.45,0.2+Math.floor(i/3)*0.7,-0.2,0.12,0.1,0.04);
    C(fp,M(0x6a4a2e),-0.1,0.2,-0.17,0.05,0.4,[0,0,PI/2]); C(fp,M(0x6a4a2e),0.05,0.27,-0.17,0.05,0.35,[0,0,PI/2+0.3]); flame(fp,0,0.3,-0.17,0.35);
    C(fp,M(0xe8786a),-0.4,1.4,-0.1,0.05,0.2); C(fp,M(0x7a9ccf),0.4,1.4,-0.1,0.06,0.16); B(fp,M(0xf4ecd8),0,1.38,-0.1,0.2,0.2,0.04);
    // 난로 + 굴뚝
    var st=GRP(g,1.2,0,3.3); B(st,M(0x6a7a7a),0,0.45,0,0.9,0.9,0.6); B(st,M(0x4a5a5a),0,0.92,0,0.95,0.06,0.65); B(st,M(0x3a3a3a),0.0,0.45,-0.31,0.5,0.4,0.02); C(st,M(0x4a5a5a),0.3,1.7,0.1,0.07,1.6); [-0.25,0.05].forEach(function(x){ DISC(st,M(0x3a3a3a),x,-0.1,0.12,0.95); }); 
    var pot=C(st,M(0xb8b8c0),-0.25,1.02,-0.05,0.13,0.14); S(st,M(0xffe0b0,{e:0xffd090,ei:0.3}),-0.25,1.09,-0.05,0.12,0.02,0.12);
    var puff=S(st,M(0xffffff,{op:0.35}),-0.25,1.25,-0.05,0.07); A.push(function(t){ var u=(t*0.5)%1; puff.position.y=1.15+u*0.5; puff.material.opacity=(1-u)*0.4; });
    // 주방 카운터 + 선반
    var ct=GRP(g,0.0,0,3.4); B(ct,M(0xe8d8b8),0,0.45,0,0.8,0.9,0.4); B(ct,M(0xc9a070),0,0.92,0,0.88,0.06,0.46); S(ct,M(0xf4e4a0),-0.2,1.0,0,0.1,0.07,0.1); C(ct,M(0xe86a5a),0.2,1.0,0,0.08,0.1);
    var shf=GRP(g,0.0,0,3.5); B(shf,wd,0,1.85,0,1.0,0.05,0.22); [-0.3,0,0.3].forEach(function(x,i){ C(shf,M([0xe8786a,0xf0d070,0x8cc07a][i]),x,1.95,0,0.08,0.18); C(shf,M(0xc9a070),x,2.06,0,0.085,0.03); });
    // 창문 + 체크 커튼
    B(g,wd,0,1.6,3.62,0.95,1.1,0.06); PL(g,M(0xa8d4ec,{e:0xa8d4ec,ei:0.12,ds:true}),0,1.6,3.58,0.8,0.95); B(g,wd,0,1.6,3.55,0.04,0.95,0.03); [-1,1].forEach(function(d){ B(g,M(0xe86a6a),d*0.5,1.6,3.55,0.2,1.0,0.03); });
    board(g,['우리집 부엌','오늘의 메뉴: 감자수프'],{w:540,h:210,bg:'#fbf0d8',fg:'#7a4a30',border:'#c98a50',bw:8,size:0.17,top:0.34,lh:0.42,firstBig:true},0,2.4,0.9,0.36,0xa8794a);
    // 식탁 + 음식 (중앙 뒤쪽 아님: 오른쪽 가장자리)
    var tb=GRP(g,0.55,0,2.95); C(tb,M(0xc9a070),0,0.62,0,0.5,0.06); C(tb,M(0x8a6a44),0,0.3,0,0.06,0.6); C(tb,M(0x8a6a44),0,0.02,0,0.28,0.04); C(tb,M(0xf8f0e0),0,0.66,0,0.45,0.01);
    C(tb,M(0xd8a868),-0.2,0.7,-0.1,0.12,0.05); S(tb,M(0xd8a868),-0.2,0.73,-0.1,0.12,0.05,0.12); C(tb,M(0xffffff),0.15,0.68,0.05,0.12,0.02); S(tb,M(0xf0b040),0.15,0.7,0.05,0.09,0.04,0.09); C(tb,M(0xb8b8c0),0.0,0.72,0.2,0.1,0.1); S(tb,M(0xd8484a),-0.25,0.7,0.18,0.05); S(tb,M(0x8cc07a),0.3,0.7,-0.2,0.04);
    [[-0.55,0],[0.0,0.0]].forEach(function(q,i){});
    var qh=GRP(g,-1.45,2.2,3.55); var qc0=[0xe8786a,0xf4d070,0x7a9ccf,0x8cc08a,0xf4a8c0,0xb89ad0]; for(var qi=0;qi<12;qi++){ B(qh,M(qc0[(qi+(qi>>2))%6]),((qi%4)-1.5)*0.2,-Math.floor(qi/4)*0.2+0.2,0,0.19,0.19,0.02); }
    // 퀼트 침대 (옆)
    var bd=GRP(g,-2.35,0,1.4); B(bd,wd,0,0.25,0,0.6,0.3,1.8); B(bd,wd,0,0.7,-0.88,0.6,0.9,0.06); B(bd,M(0xf8f0e0),0,0.43,0.0,0.52,0.1,1.7); S(bd,M(0xf8f0e8),0,0.52,-0.65,0.22,0.08,0.14);
    var qc=[0xe8786a,0xf4d070,0x7a9ccf,0x8cc08a,0xf4a8c0,0xb89ad0]; for(var i=0;i<12;i++){ B(bd,M(qc[(i+(i>>2))%6]),((i%2)-0.5)*0.26,0.5,-0.2+Math.floor(i/2)*0.2,0.25,0.03,0.19); }
    // 엮은 러그 + 바구니
    DISC(g,M(0xe8b878),0.5,1.0,0.8,0.012,0.55); DISC(g,M(0xc8785a),0.5,1.0,0.55,0.014,0.35);
    var bk=GRP(g,-2.3,0,2.7); C(bk,M(0xc9a060),0,0.12,0,0.15,0.24); for(var i=0;i<4;i++) S(bk,M(0xfff0d0),(i-1.5)*0.06,0.26,0,0.05,0.065,0.05);
    plant(g,-0.4,3.2,0.9); 
    // 거주자
    var fm=person({cloth:0xd8786a,pant:0x4a6a9a,apron:0xf4ecd8,hair:0x6a4a38,hat:'straw',hatC:0xd88a7a,k:1.08}); place(fm,1.2,0,2.8,PI,g); fm.rotation.y=0; idle(fm,0); A.push(function(t){ fm.userData.armR.rotation.x=-1.0+Math.sin(t*4)*0.3; fm.userData.armR.rotation.z=0.3; fm.userData.head.rotation.y=Math.sin(t*0.6)*0.5; });
    var gm=person({cloth:0x9ac08a,pant:0x7a6a8a,hair:0xd8d8e0,hairStyle:'bun',glasses:true,k:0.95,skirt:0x8aa87a}); place(gm,-0.6,0,2.9,0,g); pacer(gm,-0.9,-0.2,2.9,0.18,0);
    var dg=dog({body:0xd8a868,earC:0xb08048,snout:0xf0d8b0}); place(dg,-0.9,0,2.5,0.3,g); animIdle(dg,0.5,'wag');
    var hen=bird({body:0xf8f0e0,comb:true,wing:0xe8d8c0,s:1.0}); place(hen,1.9,0,2.7,0.3,g);  birdIdle(hen,2,0);
    var ck=bird({body:0xe8b878,comb:true,wing:0xc8885a,s:0.8}); place(ck,1.6,0.0,2.6,-0.3,g); birdIdle(ck,0,0.1);
    return finish(g); };

  /* ========== 헛간 ========== */
  R.barn=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0xd8b878,0xc87a64,{rug:0xe8c888,side:0xc0735f,base:0x8a4a3a});
    light(g,0xffcf88,0.9,8,0,2.3,2.3);
    var wd=M(0x8a5a3a), plank=M(0x9a4a3a), fm=M(0xb98c58);
    for(var i=-5;i<=5;i++) B(g,plank,i*0.5,1.45,3.55,0.03,2.9,0.03);
    B(g,wd,0,2.4,3.25,5.4,0.1,0.8); for(var i=0;i<6;i++) S(g,M(0xe8c868),-2.2+i*0.8+(i%2)*0.2,2.52,3.25,0.4,0.18,0.3);
    function bale(x,y,z){ B(g,M(0xe8c868),x,y,z,0.6,0.35,0.4); B(g,M(0xa88a48),x-0.15,y,z,0.03,0.37,0.42); B(g,M(0xa88a48),x+0.15,y,z,0.03,0.37,0.42); }
    bale(1.75,0.18,3.4); bale(1.15,0.18,3.4); bale(1.45,0.53,3.4); bale(-1.9,0.18,3.4); bale(-1.9,0.53,3.4);
    for(var i=0;i<14;i++) B(g,M(0xf0d078),(i%7-3)*0.3,0.03,2.9+(i>>3)*0.2,0.3,0.03,0.04,[0,i*0.7,0]);
    var tl=GRP(g,0.0,0,3.55); B(tl,wd,0,1.8,0,1.2,0.06,0.05); C(tl,M(0x8a6a44),-0.4,1.5,-0.02,0.02,0.7); [-0.46,-0.4,-0.34].forEach(function(x){ C(tl,M(0xb8b8c0),x,1.1,-0.02,0.008,0.18); }); B(tl,M(0xb8b8c0),-0.4,1.15,-0.02,0.14,0.02,0.02);
    C(tl,M(0x8a6a44),0.0,1.5,-0.02,0.02,0.7); B(tl,M(0xa8a8b0),0.0,1.1,-0.02,0.16,0.22,0.02); C(tl,M(0x8a6a44),0.4,1.5,-0.02,0.02,0.7); B(tl,M(0xb8b8c0),0.4,1.1,-0.02,0.2,0.04,0.02); TOR(tl,M(0xd8c090),0.0,1.6,-0.03,0.12);
    board(g,['사랑 헛간','우유 · 달걀 · 양털'],{w:512,h:200,bg:'#f2e0b8',fg:'#7a3a2a',border:'#a8794a',bw:8,size:0.18,top:0.34,lh:0.42,firstBig:true},0,2.15,0.95,0.38,0x8a5a3a);
    var ln=lantern(g,0.95,2.0,2.9,1.6); C(g,M(0x6a5a48),0.95,2.35,2.9,0.01,0.5); A.push(function(t){ ln.rotation.z=Math.sin(t*1.2)*0.04; });
    // 우리 (펜): 왼쪽 x>0 : 소+양 / 오른쪽 x<0 : 돼지+닭
    function pen(cx,w,col){ var z=2.9; fenceRail(g,fm,cx,z,w,false,0.5); B(g,M(0xf0d078),cx,0.02,3.2,w,0.03,0.6); B(g,fm,cx-w/2,0.25,3.2,0.06,0.5,0.06); B(g,fm,cx+w/2,0.25,3.2,0.06,0.5,0.06); B(g,fm,cx-w/2,0.25,3.2,0.05,0.4,0.6); B(g,fm,cx+w/2,0.25,3.2,0.05,0.4,0.6); }
    pen(1.3,1.2); pen(-1.3,1.2);
    var co=cow(); co.scale.setScalar(0.8); place(co,1.55,0,3.25,0,g); animIdle(co,0,'graze');
    var sh=sheep(); sh.scale.setScalar(0.8); place(sh,0.95,0,3.2,0.2,g); animIdle(sh,1,'graze');
    var p1=pig(); p1.scale.setScalar(0.8); place(p1,-1.0,0,3.25,0.3,g); animIdle(p1,0);
    var p2=pig(); p2.scale.setScalar(0.6); place(p2,-1.55,0,3.2,-0.3,g); animIdle(p2,1);
    var c1=bird({body:0xf8f0e0,comb:true,wing:0xe8d8c0,s:0.9}); place(c1,-0.65,0,2.75,0.4,g); birdIdle(c1,0,0.1);
    var c2=bird({body:0xe8a860,comb:true,wing:0xc8785a,s:0.8}); place(c2,-1.9,0,2.7,-0.4,g); birdIdle(c2,2,0.1);
    C(g,M(0xb8b8c0),0.2,0.22,3.4,0.14,0.44); C(g,M(0xb8b8c0),-0.15,0.22,3.4,0.14,0.44); C(g,M(0xe8786a),0.2,0.45,3.4,0.12,0.03); C(g,M(0xe8786a),-0.15,0.45,3.4,0.12,0.03);
    var wb=GRP(g,1.85,0,2.6); B(wb,M(0x6a9a7a),0,0.3,0,0.35,0.2,0.5); C(wb,M(0x3a3028),0,0.12,-0.28,0.12,0.04,[0,0,PI/2]); S(wb,M(0xe8c868),0,0.4,0,0.16,0.1,0.22);
    B(g,wd,-1.9,0.12,3.0,0.3,0.2,0.3);
    var ct=cat({body:0xd8a060,spots:[0xf8e8d0]}); place(ct,1.75,0.7,3.4,0,g); animIdle(ct,2);
    var fr=person({cloth:0x6a9ad0,pant:0x4a5a7a,hair:0x6a4a38,hat:'straw',hatC:0xd88a7a,k:1.08,beard:true}); place(fr,0.0,0,2.85,0,g); idle(fr,0);
    B(fr.userData.armR,M(0xa8794a),0.0,-0.35,-0.08,0.16,0.14,0.16);
    A.push(function(t){ var v=Math.sin(t*1.5); fr.userData.armR.rotation.x=-1.0+v*0.3; fr.userData.armL.rotation.x=-0.8; fr.rotation.y=Math.sin(t*0.5)*0.5; });
    return finish(g); };

  /* ========== 등대 ========== */
  R.lighthouse=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0xb8b0a0,0xe8e4dc,{rug:0x7a9ccf,side:0xdcd8d0,base:0x8a8a90});
    var blue=M(0x6a8abf), wd=M(0x9a6a40), brass=M(0xd8b060);
    // 줄무늬 벽
    [0.5,1.5,2.5].forEach(function(y){ B(g,blue,0,y,3.58,5.5,0.4,0.04); B(g,blue,2.7,y,1.2,0.04,0.4,5.1); B(g,blue,-2.7,y,1.2,0.04,0.4,5.1); });
    // 나선 계단 느낌: 뒷벽을 따라 올라가는 계단 (화면 오른쪽)
    for(var i=0;i<9;i++){ var sx=-0.75-i*0.14, sy=0.15+i*0.27; B(g,M(0xa8a098),sx,sy,3.42,0.5,0.09,0.4); B(g,M(0x8a8278),sx,sy-0.09,3.46,0.46,0.1,0.3); if(i%2==0) C(g,M(0x8a8278),sx-0.2,sy+0.3,3.28,0.015,0.6); }
    B(g,wd,-1.4,1.75,3.28,1.4,0.03,0.03,[0,0,0.9*0+0.0]).rotation.z=0.78+0.0;
    // 등 (뒷벽 중앙 큰 렌즈)
    var lens=GRP(g,0,0,3.15); C(lens,M(0x7a8088),0,0.45,0,0.45,0.9); C(lens,brass,0,0.93,0,0.5,0.06); C(lens,M(0x8a6a44),0,0.06,0,0.5,0.12);
    var gl=C(lens,M(0xfff2b8,{e:0xffe080,ei:1.1,op:0.75,r:0.3}),0,1.45,0,0.38,0.95); C(lens,brass,0,1.96,0,0.42,0.05);  KN(lens,brass,0,2.18,0,0.44,0.42);
    for(var i=0;i<4;i++){ TOR(lens,brass,0,1.1+i*0.22,0,0.39,[PI/2,0,0]); }
    var core=S(lens,M(0xfffbe0,{e:0xfff0a0,ei:1.5}),0,1.45,0,0.17);
    var beam=GRP(lens,0,1.45,0); var bm=M(0xfff0b0,{op:0.22,e:0xffe890,ei:0.8,ds:true}); var bk=KN(beam,bm,0,0,-1.1,0.28,2.2,[PI/2,0,0]); var bk2=KN(beam,bm,0,0,1.1,0.28,2.2,[-PI/2,0,0]);
    A.push(function(t){ beam.rotation.y=t*0.9; core.scale.setScalar(0.17+Math.sin(t*6)*0.01); });
    light(g,0xffe0a0,0.9,7,0,1.8,2.4);
    // 지도/해도 + 간판
    board(g,['등대 관리소','바다를 지켜요'],{w:512,h:200,bg:'#f4ecd8',fg:'#3a4a7a',border:'#6a8abf',bw:8,size:0.18,top:0.34,lh:0.42,firstBig:true},-1.4,2.5,1.0,0.38,0x6a8abf);
    var mapc=document.createElement('canvas'); mapc.width=320; mapc.height=240; var cx=mapc.getContext('2d'); cx.fillStyle='#f0e4c0'; cx.fillRect(0,0,320,240); cx.fillStyle='#b8d8e8'; cx.beginPath(); cx.moveTo(0,60); cx.quadraticCurveTo(120,40,200,120); cx.quadraticCurveTo(260,200,320,180); cx.lineTo(320,240); cx.lineTo(0,240); cx.fill(); cx.fillStyle='#98c078'; cx.beginPath(); cx.ellipse(70,120,40,26,0.3,0,7); cx.fill(); cx.beginPath(); cx.ellipse(250,70,34,22,0,0,7); cx.fill();
    cx.strokeStyle='#c04a4a'; cx.setLineDash([8,6]); cx.lineWidth=4; cx.beginPath(); cx.moveTo(70,130); cx.quadraticCurveTo(150,160,250,80); cx.stroke(); cx.setLineDash([]); cx.fillStyle='#c04a4a'; cx.font='bold 34px sans-serif'; cx.fillText('X',236,92); cx.fillStyle='#5a4632'; cx.font='22px sans-serif'; cx.fillText('보물섬',230,128); cx.strokeStyle='#c9a050'; cx.lineWidth=10; cx.strokeRect(0,0,320,240);
    var mt=K.unmirror(new T.CanvasTexture(mapc)); B(g,wd,1.4,1.75,3.6,1.25,0.95,0.05); var mp=K.panel(mt,1.15,0.85); mp.position.set(1.4,1.75,3.55); g.add(mp);
    // 닻 + 키 + 구명튜브
    var wh=GRP(g,1.55,2.55,3.5); TOR(wh,wd,0,0,0,0.22,[0,0,0]); for(var i=0;i<8;i++){ C(wh,wd,0,0,0,0.015,0.55,[0,0,i*PI/8]); } S(wh,wd,0,0,0,0.05); A.push(function(t){ wh.rotation.z=Math.sin(t*0.5)*0.3; });
    var lb=GRP(g,0.7,2.7,3.5); TOR(lb,M(0xf4f0e8),0,0,0,0.2,[0,0,0]); for(var i=0;i<4;i++) { var a=i*PI/2; S(lb,M(0xe8584a),Math.sin(a)*0.2,Math.cos(a)*0.2,0,0.055,0.055,0.045); } 
    // 밧줄 더미, 통, 쌓인 상자
    var rp=GRP(g,-1.0,0,2.95); for(var i=0;i<5;i++) TOR(rp,M(0xd8c090),0,0.04+i*0.045,0,0.24-i*0.015,[PI/2,0,0]); 
    C(g,wd,1.6,0.25,3.1,0.22,0.5); TOR(g,M(0x6a4a30),1.6,0.12,3.1,0.22,[PI/2,0,0]); TOR(g,M(0x6a4a30),1.6,0.38,3.1,0.22,[PI/2,0,0]);
    B(g,M(0xc9a070),1.15,0.2,3.3,0.4,0.4,0.4,[0,0.3,0]);
    // 망원경 + 삼각대
    var tp=GRP(g,-0.45,0,3.25); [-1,0,1].forEach(function(d){ C(tp,wd,d*0.15,0.45,d?0.0:0.0,0.02,0.9,[d*0.25,0,d*0.0]); }); C(tp,brass,0,1.02,0,0.07,0.55,[PI/2+0.5,0,0]); C(tp,brass,0,0.9,-0.0,0.04,0.1);
    // 둥근 창
    TOR(g,brass,0,1.9,3.57,0.01,[0,0,0]); 
    // 거주자
    var kp=person({cloth:0xf0c040,pant:0x4a5a7a,hair:0xc8c8d0,hat:'sailor',beard:true,k:1.1,shoe:0x3a4a6a}); place(kp,1.0,0,2.9,0,g); pacer(kp,0.7,1.6,2.95,0.18,0);
    var sg=bird({body:0xfdfdfd,wing:0xb8bcc8,beak:0xf0b040,s:1.0}); place(sg,1.85,0.5,3.2,0.1,g); sg.position.y=0.5; birdIdle(sg,0,0.2);
    var bd=bird({body:0xfdfdfd,wing:0xb8bcc8,beak:0xf0b040,s:0.85}); place(bd,-1.85,1.5,3.3,0,g); B(g,wd,-1.85,1.45,3.3,0.4,0.05,0.3); birdIdle(bd,2,0);
    var ct=cat({body:0x8a8a98,spots:[0xdde0e8]}); place(ct,0.5,0,2.9,0.4,g); animIdle(ct,1);
    var crab=GRP(g,-0.3,0,2.5); S(crab,M(0xe8786a),0,0.05,0,0.07,0.04,0.05); [-1,1].forEach(function(d){ S(crab,M(0xe8786a),d*0.1,0.08,-0.03,0.035); for(var i=0;i<3;i++) C(crab,M(0xe8786a),d*0.1,0.03,-0.03+i*0.03,0.006,0.08,[0,0,d*0.9]); }); S(crab,M(0x3a3028),-0.02,0.1,-0.03,0.01); S(crab,M(0x3a3028),0.02,0.1,-0.03,0.01);
    return finish(g); };

  /* ========== 천문대 ========== */
  R.observatory=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0x6c7ca0,0x3e4a74,{rug:0x8a6ab0,side:0x38446a,base:0x2f3a5e});
    light(g,0xb8c8ff,0.8,8,0,2.4,2.0);
    var navy=M(0x2c3560), gold=M(0xe8c870,{e:0xe8c060,ei:0.4});
    // 돔 천장 힌트: 갈라진 하늘 틈 + 갈비뼈
    B(g,M(0x1f2850,{e:0x2a3a8a,ei:0.5}),0,2.25,3.58,0.9,1.3,0.03);
    for(var i=0;i<5;i++){ var ang=-0.8+i*0.4; var rib=C(g,M(0x8a96c0),Math.sin(ang)*2.6,2.45,3.55,0.05,1.2,[0,0,-ang*0.25]); }
    var arc=TOR(g,M(0x8a96c0),0,2.8,3.5,2.7,[0,0,0]); arc.scale.set(2.7,0.35,0.1);
    // 별 지도
    var sc=document.createElement('canvas'); sc.width=512; sc.height=420; var c=sc.getContext('2d');
    var gr=c.createLinearGradient(0,0,0,420); gr.addColorStop(0,'#1c2450'); gr.addColorStop(1,'#3a3a7a'); c.fillStyle=gr; c.fillRect(0,0,512,420);
    var r=7; function rnd(){ r=(r*9301+49297)%233280; return r/233280; }
    for(var i=0;i<90;i++){ c.fillStyle='rgba(255,246,200,'+(0.4+rnd()*0.6)+')'; c.beginPath(); c.arc(rnd()*512,rnd()*420,1+rnd()*2,0,7); c.fill(); }
    var cs=[[90,300],[150,250],[210,260],[260,200],[330,180],[390,120],[350,90]]; c.strokeStyle='rgba(255,230,150,0.8)'; c.lineWidth=3; c.beginPath(); cs.forEach(function(p,i){ i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]); }); c.stroke();
    cs.forEach(function(p){ c.fillStyle='#ffe890'; c.beginPath(); c.arc(p[0],p[1],8,0,7); c.fill(); c.fillStyle='#fffbe0'; c.beginPath(); c.arc(p[0],p[1],4,0,7); c.fill(); });
    c.fillStyle='#fff0b0'; c.font='bold 40px sans-serif'; c.textAlign='center'; c.fillText('북두칠성',380,48); c.strokeStyle='#e8c870'; c.lineWidth=12; c.strokeRect(0,0,512,420);
    var stex=K.unmirror(new T.CanvasTexture(sc)); B(g,gold,-1.3,2.0,3.6,1.3,1.1,0.05); var sp=K.panel(stex,1.2,0.95); sp.position.set(-1.3,2.0,3.55); g.add(sp);
    board(g,['별 관측소','오늘 밤 별이 맑아요'],{w:512,h:220,bg:'#2c3560',fg:'#fff0b0',border:'#e8c870',bw:8,size:0.17,top:0.34,lh:0.42,firstBig:true},1.1,2.0,1.3,0.45,0xe8c870);
    board(g,['목성 · 토성','달의 위상','오늘의 별자리'],{w:320,h:240,bg:'#3a3a7a',fg:'#fff0c8',border:'#e8c870',bw:6,size:0.11,top:0.22,lh:0.7,firstBig:true},1.45,1.2,0.85,0.7,0xe8c870);
    // 큰 망원경
    var tel=GRP(g,0,0,3.05); C(tel,navy,0,0.05,0,0.35,0.1); C(tel,M(0x8a96c0),0,0.55,0,0.06,1.0);
    var arm=GRP(tel,0,1.05,0); var tube=C(arm,M(0xf4f0e8),0,0.3,0.4,0.17,1.7,[-0.9,0,0]); C(arm,gold,0,0.75,0.05,0.19,0.08,[-0.9,0,0]); S(arm,M(0x7a9ccf,{e:0x6a9ad0,ei:0.5}),0,0.58,-0.42,0.13,0.1,0.13);
    A.push(function(t){ tel.rotation.y=Math.sin(t*0.3)*0.1; });
    // 오러리
    var or=GRP(g,-1.45,0,3.15); C(or,M(0x6a6a8a),0,0.55,0,0.03,1.1); C(or,navy,0,0.03,0,0.25,0.06); var ar=GRP(or,0,1.1,0);
    S(ar,M(0xffd060,{e:0xffc040,ei:1}),0,0,0,0.1); var pl=[];
    [[0.18,0.04,0xc8a888],[0.28,0.055,0xe8a868],[0.38,0.06,0x6a9ad8],[0.48,0.05,0xe8786a],[0.6,0.08,0xe0c890]].forEach(function(q,i){ var rg=TOR(ar,M(0x8a96c0),0,0,0,q[0],[PI/2,0,0]); rg.scale.set(q[0],q[0],0.01); var p=GRP(ar,0,0,0); S(p,M(q[2]),q[0],0,0,q[1]); if(i==4) TOR(p,M(0xf4e4b0),q[0],0,0,0.12,[1.2,0,0.2]); pl.push([p,i]); });
    A.push(function(t){ pl.forEach(function(q){ q[0].rotation.y=t*(1.0-q[1]*0.18); }); });
    // 매달린 행성
    [[-1.0,2.55,0xe8a868,0.1],[1.0,2.5,0x6a9ad8,0.13],[0.0,2.65,0xe8786a,0.08],[-2.2,2.3,0xf4e4b0,0.09]].forEach(function(q,i){ var m=GRP(g,q[0],q[1],3.0+i*0.05); C(m,M(0xc8c8e0),0,0.3,0,0.004,0.6); S(m,M(q[2],{e:q[2],ei:0.25}),0,0,0,q[3]); A.push(function(t){ m.position.y=q[1]+Math.sin(t*1.2+i)*0.03; m.rotation.y=t*0.5; }); });
    // 달 + 책
    S(g,M(0xfff4c8,{e:0xffe890,ei:0.6}),1.6,0.4,2.95,0.2); S(g,M(0x8a6ab0),1.6,0.08,2.95,0.3,0.12,0.3);
    B(g,M(0xe8786a),1.0,0.06,3.3,0.35,0.1,0.25,[0,0.3,0]); B(g,M(0x7a9ccf),1.0,0.15,3.3,0.3,0.08,0.22,[0,-0.2,0]); B(g,M(0xf0d070),1.0,0.22,3.3,0.25,0.07,0.2,[0,0.4,0]);
    S(g,M(0xf4a8c0),0.5,0.12,3.3,0.3,0.12,0.3);
    var stars=[]; for(var i=0;i<14;i++){ stars.push(S(g,M(0xfff4b0,{e:0xffe890,ei:1.0}),(rnd()-0.5)*4.6,0.6+rnd()*2.2,3.5,0.025)); }
    A.push(function(t){ stars.forEach(function(s,i){ s.scale.setScalar(0.02+0.015*(0.6+0.5*Math.sin(t*2+i*1.7))); }); });
    var as=person({cloth:0x7a6ab0,pant:0x4a4a7a,hair:0xe8e8f0,hat:'wizard',hatC:0x5a4a9a,beard:true,k:1.08,glasses:true}); place(as,0.9,0,3.0,0,g); pacer(as,-0.8,1.5,2.9,0.2,0);
    var ow=owl(1.0); place(ow,-0.55,0,3.35,0,g);
    var ct=cat({body:0x5a5a7a,spots:[0xdde0f0]}); place(ct,1.35,0.2,3.2,0,g); animIdle(ct,2);
    var kid=person({cloth:0xe8a068,pant:0x4a5a8a,hair:0x2a2a2a,k:0.78}); place(kid,-1.9,0,2.8,0.3,g); idle(kid,1); A.push(function(t){ kid.userData.armR.rotation.x=-2.5; kid.userData.armR.rotation.z=0; kid.userData.head.rotation.x=-0.3; });
    return finish(g); };

  /* ========== 캠핑 텐트 ========== */
  R.camp=function(G3,Kit){ begin(G3,Kit);
    var g=shellK(0xc8a878,0xf0b868,{rug:0xe08868,side:0xe8a860,base:0x8a6a44});
    light(g,0xffb870,1.0,8,0,1.6,2.2);
    var wd=M(0x8a6a44), red=M(0xe0685a), teal=M(0x5aa8a8);
    [-2.55,2.55].forEach(function(x){ C(g,wd,x,1.45,3.55,0.04,2.9); });
    C(g,wd,0,2.85,3.2,0.05,5.4,[0,0,PI/2]);
    var gcol=[0xe0685a,0xf4d56a,0x5aa8a8,0xf4a8c0,0x8cc08a,0xb89ad0,0xe0685a,0xf4d56a,0x5aa8a8,0xf4a8c0,0x8cc08a,0xb89ad0];
    gcol.forEach(function(c,i){ var x=-2.4+i*0.44, y=2.62-Math.sin(i/11*PI)*0.25; KN(g,M(c),x,y,3.4,0.12,0.25,[0,0,PI]); });
    board(g,['별빛 캠핑','모닥불 · 기타 · 마시멜로'],{w:560,h:220,bg:'#4a8a8a',fg:'#fff4d8',border:'#f4d56a',bw:8,size:0.16,top:0.34,lh:0.42,firstBig:true},0,2.0,1.7,0.52,0x8a6a44);
    [1,-1].forEach(function(sd){ var b=GRP(g,sd*2.42,0,1.7); S(b,sd>0?teal:red,0,0.13,0,0.26,0.13,0.8); S(b,M(0xfff6e8),0,0.2,-0.6,0.2,0.08,0.14); B(b,M(0xf4ecd8),0,0.22,0.0,0.4,0.01,0.6); for(var i=0;i<3;i++) B(b,M(0x4a6a6a),0,0.265,i*0.2-0.2,0.5,0.03,0.025); });
    function bp(x,z,c,ry){ var b=GRP(g,x,0,z); b.rotation.y=ry||0; S(b,M(c),0,0.25,0,0.2,0.28,0.14); S(b,M(c),0,0.12,-0.12,0.14,0.1,0.06); S(b,M(0xf4ecd8),0,0.4,-0.11,0.08,0.05,0.02); S(b,M(0xd8c090),0,0.55,0,0.08,0.04,0.1); } bp(-1.75,3.25,0xe8a040,0.2); bp(2.45,0.3,0x7a9ccf);
    // 화로 (오른쪽)
    var fp=GRP(g,-1.0,0,3.1); for(var i=0;i<8;i++){ var a=i/8*PI*2; S(fp,M(0x9a9aa0),Math.sin(a)*0.3,0.07,Math.cos(a)*0.3,0.1,0.08,0.1); }
    C(fp,wd,0,0.1,0,0.06,0.5,[0,0,PI/2]); C(fp,wd,0,0.14,0,0.06,0.5,[0.3,1.2,PI/2]); C(fp,wd,0,0.1,0,0.06,0.5,[0,2.4,PI/2]); flame(fp,0,0.16,0,0.5); S(fp,M(0xff8a3a,{e:0xff6a20,ei:1}),0,0.14,0,0.2,0.06,0.2);
    // 마시멜로 꼬치
    [[-0.38],[0.38]].forEach(function(q){ var s=GRP(g,-1.0+q[0],0,2.75); C(s,M(0xb89868),0,0.45,0.0,0.01,0.95,[0.7,0,q[0]*0.6]); S(s,M(0xfffaf0),0.0,0.7,-0.28,0.045,0.055,0.045); S(s,M(0xe8b878),0.0,0.75,-0.34,0.04); });
    // 통나무 (왼쪽, 가수 자리)
    C(g,M(0xa8794a),1.0,0.17,3.05,0.17,1.3,[0,0,PI/2]); S(g,M(0xd8b078),1.65,0.17,3.05,0.01,0.15,0.15); S(g,M(0xd8b078),0.35,0.17,3.05,0.01,0.15,0.15);
    var l1=lantern(g,-1.9,2.1,3.2,1.6); C(g,wd,-1.9,2.55,3.2,0.01,0.6); A.push(function(t){ l1.rotation.z=Math.sin(t*1.3)*0.05; });
    lantern(g,-0.2,0.13,3.3,1.2);
    var gt=GRP(g,1.9,0,3.1); gt.rotation.z=-0.12; S(gt,M(0xd8885a),0,0.28,0,0.17,0.2,0.05); S(gt,M(0xe8a868),0,0.55,0,0.13,0.15,0.05); S(gt,M(0x3a3028),0,0.28,-0.05,0.06,0.07,0.01); B(gt,M(0x5a3a28),0,0.9,0,0.05,0.6,0.03);
    B(g,M(0x5aa8a8),-1.8,0.2,3.0,0.45,0.4,0.35); B(g,M(0xf4ecd8),-1.8,0.41,3.0,0.47,0.04,0.37);
    // 하얀 강아지 가수
    var dg=GRP(g,1.0,0.17,3.05); var wc=M(0xfffaf0), cr=M(0xf4e8d0), dk=M(0x3a3028), sc=M(0xe0685a);
    var body=S(dg,wc,0,0.5,0.0,0.19,0.23,0.17); S(dg,cr,0,0.48,-0.12,0.14,0.18,0.06);
    S(dg,wc,-0.1,0.28,-0.12,0.08,0.06,0.12); S(dg,wc,0.1,0.28,-0.12,0.08,0.06,0.12); S(dg,wc,-0.1,0.22,-0.24,0.07,0.04,0.08); S(dg,wc,0.1,0.22,-0.24,0.07,0.04,0.08);
    var tail=GRP(dg,0,0.3,0.17); S(tail,wc,0,0.04,0.08,0.05,0.05,0.12);
    var head=GRP(dg,0,0.85,-0.03); S(head,wc,0,0,0,0.2,0.18,0.18); S(head,cr,0,-0.06,-0.14,0.12,0.09,0.08); S(head,dk,0,-0.04,-0.21,0.04,0.03,0.025);
    S(head,dk,-0.075,0.04,-0.17,0.028,0.035,0.015); S(head,dk,0.075,0.04,-0.17,0.028,0.035,0.015); S(head,M(0xffffff),-0.07,0.055,-0.185,0.009); S(head,M(0xffffff),0.08,0.055,-0.185,0.009);
    var sm=new T.Mesh(GEO.sm,dk); sm.scale.set(0.06,0.05,0.05); sm.rotation.z=PI; sm.position.set(0,-0.08,-0.2); head.add(sm); S(head,M(0xf4a0a0),0,-0.115,-0.19,0.03,0.04,0.012);
    S(head,M(0xf8b8b0),-0.14,-0.04,-0.14,0.04,0.025,0.01); S(head,M(0xf8b8b0),0.14,-0.04,-0.14,0.04,0.025,0.01);
    var eL=GRP(head,-0.19,0.09,0), eR=GRP(head,0.19,0.09,0); S(eL,M(0xf0e0c4),-0.02,-0.12,0,0.07,0.15,0.09); S(eR,M(0xf0e0c4),0.02,-0.12,0,0.07,0.15,0.09);
    S(head,M(0xe8c8a0),0,0.16,-0.04,0.07,0.05,0.07);
    TOR(dg,sc,0,0.7,-0.03,0.15,[PI/2+0.2,0,0]); S(dg,sc,0.08,0.62,-0.14,0.05,0.07,0.03);
    var gu=GRP(dg,0,0.46,-0.2); gu.rotation.z=0.45; var gb=GRP(gu,0,0,0);
    S(gb,M(0xd89858),0,0,0,0.26,0.22,0.06); S(gb,M(0xd89858),0.0,0.2,0.0,0.19,0.16,0.06); S(gb,M(0x3a2a20),0.0,0.05,-0.06,0.07,0.07,0.012); S(gb,M(0xb87838),0,-0.17,-0.07,0.1,0.03,0.015); TOR(gb,M(0xb87838),0,0.05,-0.065,0.075,[0,0,0]);
    B(gb,M(0x5a3a28),0.0,0.62,0.0,0.07,0.8,0.04); B(gb,M(0x7a5232),0,1.05,0,0.1,0.18,0.04); [-1,1].forEach(function(d){ [0,1].forEach(function(j){ S(gb,M(0xd8c090),d*0.06,0.98+j*0.08,0,0.012); }); });
    for(var i=0;i<4;i++) B(gb,M(0xf4f0e8),(i-1.5)*0.012,0.2,-0.07,0.004,0.8,0.002);
    var arR=GRP(dg,-0.15,0.62,-0.1); C(arR,wc,0,-0.11,0,0.045,0.22); S(arR,wc,0,-0.22,0,0.055);
    var arL=GRP(dg,0.15,0.62,-0.1); C(arL,wc,0,-0.12,-0.02,0.045,0.26,[-0.3,0,0]); S(arL,wc,0,-0.25,-0.07,0.055); arL.rotation.z=-1.1; arL.rotation.x=-0.5;
    A.push(function(t){ var s=Math.sin(t*7.5); arR.rotation.z=0.5+s*0.45; arR.rotation.x=-0.6; gb.rotation.z=Math.sin(t*3.7)*0.015; head.rotation.z=Math.sin(t*3.75)*0.1; head.rotation.x=Math.sin(t*1.875)*0.05+0.04; eL.rotation.z=0.1+Math.sin(t*3.75)*0.08; eR.rotation.z=-0.1-Math.sin(t*3.75+1)*0.08; tail.rotation.y=Math.sin(t*6)*0.6; dg.position.y=0.17+Math.abs(Math.sin(t*3.75))*0.012; });
    notes(g,1.0,1.4,2.75,5);
    var ct=cat({body:0xe8b878,spots:[0xfff0d8]}); place(ct,1.75,0,2.8,-0.5,g); animIdle(ct,1); A.push(function(t){ ct.userData.head.rotation.z=Math.sin(t*3.75)*0.12; });
    var rb=rabbit({body:0xf4eee6}); place(rb,0.45,0,2.7,0.3,g); animIdle(rb,2); A.push(function(t){ rb.userData.head.rotation.z=Math.sin(t*3.75+1)*0.1; });
    return finish(g); };

  /* ========== 산장 ========== */
  R.lodge=function(G3,Kit){ begin(G3,Kit); BZ=0.22;
    var g=shellK(0x9a7048,0xb98a58,{rug:0x6a4a38,side:0xa87a4a,base:0x6a4a2e});
    light(g,0xffb060,1.0,8,1.0,1.0,2.4);
    var lg=[M(0xb98a58),M(0xa87a4a),M(0xc49864)];
    for(var i=0;i<9;i++){ C(g,lg[i%3],0,0.18+i*0.31,3.62,0.15,5.5,[0,0,PI/2]); [1,-1].forEach(function(sd){ C(g,lg[(i+1)%3],sd*2.62,0.18+i*0.31,1.2,0.15,5.1,[PI/2,0,0]); }); }
    // 벽난로 (화면 왼쪽)
    var fp=GRP(g,1.1,0,3.25); B(fp,M(0x9a9aa0),0,0.7,0,1.4,1.4,0.55); B(fp,M(0x3a2a22),0,0.42,-0.27,0.8,0.84,0.06);
    for(var i=0;i<9;i++){ var cx=((i%3)-1)*0.45, cy=0.15+Math.floor(i/3)*0.5; if(Math.abs(cx)<0.3&&cy>0.1&&cy<0.85) continue; B(fp,M([0xa8a8b0,0x8a8a92,0xb8b0a8][i%3]),cx,cy+0.12,-0.285,0.4,0.22,0.03); }
    B(fp,M(0x6a4a2e),0,1.45,-0.05,1.6,0.1,0.65); 
    C(fp,M(0x6a4a2e),-0.15,0.2,-0.2,0.06,0.5,[0,0,PI/2]); C(fp,M(0x7a5a3e),0.1,0.3,-0.2,0.06,0.45,[0,0,PI/2+0.3]); flame(fp,0,0.3,-0.22,0.55); S(fp,M(0xff8a3a,{e:0xff6a20,ei:1}),0,0.13,-0.22,0.3,0.06,0.18);
    [-0.5,0.5].forEach(function(x){ lantern(fp,x,1.65,-0.05,1.0); });
    // 사슴 트로피 (벽난로 위)
    var tr=GRP(g,1.1,2.25,3.3); tr.scale.setScalar(1.25); S(tr,M(0x6a4a2e),0,-0.02,0.1,0.3,0.28,0.04); S(tr,M(0xb8885a),0,0,0,0.19,0.17,0.15); S(tr,M(0xd8c0a0),0,-0.09,-0.1,0.1,0.08,0.07); S(tr,M(0x3a3028),0,-0.07,-0.17,0.035,0.03,0.02);
    [-1,1].forEach(function(d){ S(tr,M(0x3a3028),d*0.07,0.03,-0.13,0.025,0.03,0.015); S(tr,M(0xd8a888),d*0.2,0.0,0.0,0.07,0.12,0.04).rotation.z=d*0.5; var am=M(0xf0e0c0); C(tr,am,d*0.1,0.2,0.0,0.015,0.25,[0,0,-d*0.4]); C(tr,am,d*0.17,0.28,0,0.012,0.15,[0,0,-d*1.0]); C(tr,am,d*0.2,0.15,0,0.012,0.12,[0,0,-d*1.3]); });
    board(g,['산장','푹 쉬었다 가세요'],{w:512,h:200,bg:'#5a3a28',fg:'#ffe8b8',border:'#d8a860',bw:8,size:0.2,top:0.34,lh:0.4,firstBig:true},-1.35,2.2,1.0,0.4,0x3a2a20);
    var mt=K.textTex(['등산로','천문대 코스 1.2km','호수 산책길'],{w:320,h:300,bg:'#f4ecd0',fg:'#5a4632',border:'#8a6a44',bw:8,size:0.09,top:0.2,lh:0.7,firstBig:true}); B(g,M(0x6a4a2e),-1.35,1.45,3.42,0.9,0.8,0.05); var mp=K.panel(mt,0.8,0.7); mp.position.set(-1.35,1.45,3.36); g.add(mp);
    var sn=GRP(g,-0.15,1.55,3.4); TOR(sn,M(0xc9a070),0,0,0,0.26,[0,0,0],0.38); B(sn,M(0xc9a070),0,0,0,0.04,0.7,0.02); B(sn,M(0xc9a070),0,0,0,0.5,0.03,0.02); sn.rotation.z=0.3;
    // 곰 러그 (납작)
    var br=GRP(g,0.0,0.02,1.3); S(br,M(0x7a5a42),0,0,0,0.85,0.02,0.6); [[-0.7,-0.45],[0.7,-0.45],[-0.7,0.45],[0.7,0.45]].forEach(function(q){ S(br,M(0x7a5a42),q[0],0,q[1]*0.9,0.24,0.02,0.18); [-1,0,1].forEach(function(j){ S(br,M(0xf4ecd8),q[0]+j*0.07,0.015,q[1]*1.25,0.02,0.01,0.03); }); });
    var bh=GRP(br,0,0.02,-0.65); S(bh,M(0x7a5a42),0,0.03,0,0.26,0.1,0.22); S(bh,M(0xc8a888),0,0.02,-0.13,0.13,0.07,0.1); S(bh,M(0x3a3028),0,0.04,-0.22,0.04,0.025,0.02); [-1,1].forEach(function(d){ S(bh,M(0x7a5a42),d*0.18,0.08,0.05,0.07,0.06,0.04); S(bh,M(0x3a3028),d*0.08,0.1,-0.17,0.02,0.015,0.01); });
    // 등산 장비 (오른쪽 코너)
    var bg=GRP(g,-1.9,0,3.15); S(bg,M(0xd8584a),0,0.3,0,0.24,0.32,0.17); S(bg,M(0xd8584a),0,0.14,-0.14,0.15,0.1,0.06); S(bg,M(0xf4ecd8),0,0.5,-0.1,0.12,0.06,0.04); TOR(bg,M(0xe8c06a),0,0.55,0.0,0.1,[PI/2,0,0]);
    C(g,M(0xc9c0b0),-1.55,0.7,3.35,0.015,1.4,[0.0,0,-0.15]); C(g,M(0xc9c0b0),-1.45,0.7,3.35,0.015,1.4,[0.0,0,-0.15]);
    var bt=GRP(g,-0.4,0,3.3); [-0.1,0.1].forEach(function(x){ S(bt,M(0x7a5a3a),x,0.1,0,0.08,0.1,0.14); S(bt,M(0x4a3a30),x,0.03,-0.03,0.09,0.03,0.16); C(bt,M(0xe8786a),x,0.2,0.04,0.05,0.04); });
    var rk=GRP(g,2.35,0,0.9); B(rk,M(0xa8794a),0,0.3,0,0.4,0.05,0.4);
    B(g,M(0x6a4a2e),-1.1,1.05,3.3,0.6,0.04,0.26); C(g,M(0xf4ecd8),-1.3,1.13,3.3,0.05,0.07); C(g,M(0xe8786a),-1.1,1.13,3.3,0.05,0.07); C(g,M(0x7a9ccf),-0.9,1.13,3.3,0.05,0.07);
    plant(g,1.95,2.8,1.1);
    var hk=person({cloth:0xd8584a,pant:0x4a6a7a,hair:0x4a3a30,hat:'beanie',hatC:0x7a9ccf,k:1.08,beard:true}); B(hk,M(0xd8584a),0,0.55,0.18,0.3,0.4,0.12); place(hk,-1.2,0,2.95,0,g); pacer(hk,-1.75,-0.6,2.95,0.2,0);
    var dr=deer(); dr.scale.setScalar(0.9); place(dr,0.35,0,3.05,0.2,g); animIdle(dr,0,'graze');
    var dg=dog({body:0x9a7a5a,earC:0x6a4a38,snout:0xe8d0a8,scarf:0xe0685a}); place(dg,0.0,0.03,1.7,0,g); animIdle(dg,1,'wag');
    var kid=person({cloth:0xf4d56a,pant:0x5a6a8a,hair:0x3a2a20,hat:'beanie',hatC:0xe8786a,k:0.8}); place(kid,1.95,0,2.4,PI/2*0,g); idle(kid,3);
    return finish(g); };


})();
