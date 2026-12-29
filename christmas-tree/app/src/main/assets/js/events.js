/* events.js — 사람 투과 불가 / NPC 끼임 방지 / 차 사고(날아감·아파함) / 경찰 출동
 *  - COL.dyn: 걷는 NPC 를 둥근 고체로 등록 → 플레이어가 NPC 를 통과하지 못함(차는 통과 대신 '치임').
 *  - 끼임 방지: NPC 가 고체 안에 있으면 밀어내고, 목표로 가는데 진전이 없으면 새 목표를 고르게 함. 높이(GH)에 맞춰 y 보정.
 *  - 사고: 차(속도>1)가 사람과 부딪히면 날아가 → 누워 → 일어나 아파함("전치 3주 나오겠네..").
 *  - 경찰: 경찰차가 달려와 서고, 경찰관 A 는 피해자 조사, 경찰관 B 는 플레이어에게 달려오다 잠깐 따라온 뒤 사라짐.
 */
(function(){
  var T=null, G=null, grp=null, hub=true;
  var PI=Math.PI, L=null;
  var victims=[], cops=[], bubbles=[], police=null, cooldown=0, clock=0, stuckT=0;
  var HURT=['아야야... 전치 3주 나오겠네..','내 허리... 전치 4주는 나오겠다..','아이고 사람 죽네...','으으... 병원 가야겠어...','전치 3주 나오겠네..','어깨가 나간 것 같아요...','오늘 운수 진짜 더럽네...','내 새 옷이... 아니 내 몸이...','보험 처리 되는 거죠?','꼬리뼈가... 아야야야','나 내일 출근해야 되는데...','숨을 못 쉬겠어...','전치 6주는 나오겠다 이거...','이거 합의금 얼마까지 되나...','다리가 후들후들해...','엄마한테 뭐라고 하지...','아 잠깐만 나 좀 앉을게...','별이 보여... 별이...','내 무릎이 울고 있어...','오늘 점심 먹은 거 다 올라올 것 같아...','병원비 누가 내는 거야...','나 방금 하늘 날았어...?','허리 디스크 터졌다 이거...','핸드폰 액정은 무사한가...','우리 강아지 산책시켜야 하는데...','전치 2주... 아니 3주...','아야... 오늘 운세 보고 나올걸...','머리가 핑 돈다...','이럴 줄 알았으면 집에 있을걸...','사람 살려... 아니 나 살아있구나...'];
  var OUCH=['으악!!','꺄악!','헉!','윽!','어어어?!','으아아악!','엄마야!','히익!','왁!','아니 이게 뭐야!?','꾸엑!','으헉!','살려줘!','어머나!','컥!','우왁!','히야아악!','아이쿠!','으엑!','어? 어? 어!','쿠당탕!','꺅 내 엉덩이!','으아 하늘이 돈다!','헐!!','캬악!','와악!','아앗!','윽 뭐야 뭐야!','으으윽!','악!!'];
  var EXC=['제가 갑자기 뛰어들었어요..','제 잘못이에요.. 제가 딴생각하느라..','아니에요 제가 신호를 안 봤어요..','괜찮아요.. 아마도요..','운전자분 잘못 아니에요.. 아니 맞나..','제가 폰 보면서 걸었어요..','저 원래 이래요.. 자주 넘어져요..','아뇨 아뇨, 제가 비틀거렸어요..','저는 괜찮은데 차는 괜찮으세요?','이 정도면 다친 것도 아니에요..(아픔)','제가 길을 막고 서 있었네요..','저 보험 있어요.. 아마도요..','급해서 막 걸었어요.. 죄송해요','제가 이어폰 끼고 있었어요..','제가 갑자기 멈췄어요..','아니 그게... 제가 먼저 박았어요..','저... 원래 이렇게 잘 날아요..','운전자분 너무 놀라지 마세요..','제가 길 한복판에서 춤췄어요..','사실 제가 앞을 안 봤어요..'];
  var PID=Math.floor(Math.random()*30), pend=[];
  function pid(e){ if(e._pid==null) e._pid=(PID++); return e._pid; }
  function lineOf(arr,e,k){ return arr[(pid(e)*(k||1)+(k||0))%arr.length]; }
  function isHuman(e){ return !!(e && e.legL && e.armR && !e.pet && (e.upd===L.npcUpd||e.upd===L.resUpd)); }
  /* 가게 앞에 선 사람들은 긴 옷이라 다리 모형이 따로 없다 → 말 걸기와 몸 부딪힘에서는 이들도 사람이다 */
  function isBody(e){ return !!(e && e.armR && !e.pet && (e.upd===L.npcUpd||e.upd===L.resUpd)); }
  function gy(x,z){ return window.GH?GH(x,z):0; }

  // ── 말풍선 스프라이트 ──
  function say(text,getPos,dur,col){
    var fs=34, FONT='800 '+fs+'px "Noto Sans KR","Malgun Gothic",system-ui,sans-serif';
    var words=String(text).split(' '), lines=[], cur='';
    words.forEach(function(w){ if(cur && (cur+' '+w).length>15){ lines.push(cur); cur=w; } else cur=cur?cur+' '+w:w; }); if(cur) lines.push(cur);
    if(lines.length>3){ lines=[lines.slice(0,Math.ceil(lines.length/2)).join(' '),lines.slice(Math.ceil(lines.length/2)).join(' ')]; }
    var c=document.createElement('canvas'), x=c.getContext('2d'); x.font=FONT; var tw=0; lines.forEach(function(l){ tw=Math.max(tw,x.measureText(l).width); });
    var lh=44, w=Math.ceil(tw)+44, h=lh*lines.length+44; c.width=w; c.height=h; x=c.getContext('2d'); x.font=FONT;
    x.fillStyle='rgba(255,255,255,0.96)'; x.strokeStyle=col||'#3a3a4a'; x.lineWidth=4; x.beginPath();
    var r=22; x.moveTo(r,2); x.arcTo(w-2,2,w-2,h-14,r); x.arcTo(w-2,h-14,2,h-14,r); x.arcTo(2,h-14,2,2,r); x.arcTo(2,2,w-2,2,r); x.closePath(); x.fill(); x.stroke();
    x.fillStyle='#fff'; x.beginPath(); x.moveTo(w/2-10,h-15); x.lineTo(w/2,h-2); x.lineTo(w/2+10,h-15); x.fill();
    x.fillStyle=col||'#3a3a4a'; x.textAlign='center'; x.textBaseline='middle'; lines.forEach(function(l,k){ x.fillText(l,w/2,12+lh*(k+0.5)+6); });
    var tex=new T.CanvasTexture(c); if(T.sRGBEncoding) tex.encoding=T.sRGBEncoding;
    var sp=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthTest:false,fog:false})); sp.renderOrder=999;
    var k=0.0042; sp.scale.set(w*k,h*k,1); sp.center.set(0.5,0.0); grp.add(sp);
    bubbles.push({sp:sp,get:getPos,t:0,dur:dur||2.6,tex:tex});
  }
  function updBubbles(dt){ for(var i=bubbles.length-1;i>=0;i--){ var b=bubbles[i]; b.t+=dt; var p=b.get(); if(!p||b.t>b.dur){ grp.remove(b.sp); b.sp.material.dispose(); b.tex.dispose(); bubbles.splice(i,1); continue; }
    b.sp.position.set(p[0],p[1],p[2]); var f=b.t<0.15?b.t/0.15:(b.dur-b.t<0.3?(b.dur-b.t)/0.3:1); b.sp.material.opacity=Math.max(0,f); } }

  // ── 경찰 모델 ──
  function M(c,o){ return G.mat(c,o||{}); }
  function mkOfficer(top,civil){
    var TOP=top||0x2a4a8a; var g=new T.Group(), rig=new T.Group(), skin=0xf2c9a6; g.add(rig);
    function sph(r,c,x,y,z,sx,sy,sz){ var m=new T.Mesh(new T.SphereGeometry(r,12,10),M(c)); m.position.set(x,y,z); if(sx) m.scale.set(sx,sy,sz); rig.add(m); return m; }
    function limb(len,rad,c,x,y){ var p=new T.Group(); p.position.set(x,y,0); var m=new T.Mesh(new T.CylinderGeometry(rad,rad,len,8),M(c)); m.position.y=-len/2; p.add(m); rig.add(p); return p; }
    var legL=limb(0.26,0.06,civil?0x3a4a60:0x1d2a4a,-0.075,0.26), legR=limb(0.26,0.06,civil?0x3a4a60:0x1d2a4a,0.075,0.26);
    sph(0.2,TOP,0,0.44,0,1,1.28,0.86); if(!civil) sph(0.07,0xe8c040,0.1,0.52,-0.16,1,1,0.5);           // 제복 + 배지
    var armL=limb(0.24,0.045,TOP,-0.19,0.56), armR=limb(0.24,0.045,TOP,0.19,0.56);
    sph(0.21,skin,0,0.83,0); sph(0.025,0x2a2420,-0.07,0.85,-0.19,1,1.2,0.7); sph(0.025,0x2a2420,0.07,0.85,-0.19,1,1.2,0.7);
    if(!civil){ var cap=new T.Mesh(new T.CylinderGeometry(0.2,0.22,0.1,14),M(0x1d2a4a)); cap.position.set(0,1.0,0); rig.add(cap);
    var vis=new T.Mesh(new T.CylinderGeometry(0.2,0.2,0.02,14),M(0x15203a)); vis.position.set(0,0.96,-0.12); vis.scale.set(1,1,0.6); rig.add(vis); } else { sph(0.22,[0x2a1c14,0x4b3828,0x7a4a2a,0x1a1a22,0x8a6a4a][(Math.random()*5)|0],0,0.88,0.03,1,0.8,1); }
    g.userData={rig:rig,legL:legL,legR:legR,armL:armL,armR:armR}; g.scale.setScalar(1.05); return g;
  }
  function mkPoliceCar(){
    var g=new T.Group();
    function bx(w,h,d,c,x,y,z,o){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),M(c,o)); m.position.set(x,y,z); g.add(m); return m; }
    bx(1.3,0.42,2.3,0xf4f6fa,0,0.42,0); bx(1.3,0.16,2.31,0x2a4a9a,0,0.3,0); bx(1.05,0.36,1.2,0xf4f6fa,0,0.82,-0.1); bx(0.98,0.24,1.1,0xaad4ea,0,0.84,-0.1);
    [[-0.62,0.18,0.75],[0.62,0.18,0.75],[-0.62,0.18,-0.75],[0.62,0.18,-0.75]].forEach(function(p){ var w=new T.Mesh(new T.CylinderGeometry(0.2,0.2,0.16,12),M(0x2a2a30)); w.rotation.z=PI/2; w.position.set(p[0],p[1],p[2]); g.add(w); });
    var red=bx(0.34,0.12,0.2,0xff2020,-0.2,1.07,-0.1), blu=bx(0.34,0.12,0.2,0x2040ff,0.2,1.07,-0.1);
    red.material.emissive=new T.Color(0xff0000); blu.material.emissive=new T.Color(0x0030ff);
    g.userData={red:red,blu:blu}; g.scale.setScalar(1.15); return g;
  }
  function clearLine(x0,z0,x1,z1){ var n=Math.ceil(Math.hypot(x1-x0,z1-z0)/0.6); for(var i=1;i<=n;i++){ var u=i/n, x=x0+(x1-x0)*u, z=z0+(z1-z0)*u; if(COL.inWater(x,z)) return false; var q=COL.resolve(x,z,0.9); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.06) return false; var T2=G.state().TOWN; if(x<T2.minX+1||x>T2.maxX-1||z<T2.minZ+1||z>T2.maxZ-1) return false; } return true; }

  // ── 사고 ──
  function startHit(e,lx){
    var s=Math.sin(CAR.h), c=Math.cos(CAR.h), sp=Math.max(CAR.speed,1.5);
    var vx=s*(sp*0.9+2.5)+(lx>0?c:-c)*1.2, vz=c*(sp*0.9+2.5)+(lx>0?-s:s)*1.2;
    var v={e:e,ph:0,t:0,vx:vx,vz:vz,vy:4.5+sp*0.35,y:gy(e.x,e.z)+0.4,rot:0,yaw:Math.atan2(-vx,-vz),said:0,hurtMsg:lineOf(HURT,e,3), excMsg:lineOf(EXC,e,7)};
    e._hx=e.x; e._hz=e.z;
    e.g.rotation.order='YXZ'; e.hit=true; e.mode=0; e.timer=999; victims.push(v);
    say(e.isCop?'으윽! 공무집행 방해잖아요!!':lineOf(OUCH,e,1),function(){ return [e.g.position.x,e.g.position.y+1.5,e.g.position.z]; },1.6,'#c02020');
    if(!e.isCop && Math.random()<0.2){ if(!police) callPolice(v); else pend.push(v); }   // 경찰은 20% 확률로만 출동
    CAR.speed*=0.55; if(window.showToast) try{ showToast('🚨 사람을 쳤어요!'); }catch(er){}
  }
  function updVictim(v,dt){
    var e=v.e, g=e.g, rig=e.rig; v.t+=dt;
    if(v.ph===0){            // 날아감
      v.vy-=15*dt; v.y+=v.vy*dt; e.x+=v.vx*dt; e.z+=v.vz*dt; v.vx*=0.985; v.vz*=0.985;
      var q=COL.resolve(e.x,e.z,0.25); e.x=q[0]; e.z=q[1];
      v.rot+=dt*11; var gnd=gy(e.x,e.z)+0.22;
      g.position.set(e.x,Math.max(v.y,gnd),e.z); g.rotation.set(v.rot,v.yaw,0);
      if(v.y<=gnd && v.vy<0){ v.ph=1; v.t=0; g.rotation.set(PI/2,v.yaw,0); g.position.y=gnd; } }
    else if(v.ph===1){       // 누워 있음
      g.position.set(e.x,gy(e.x,e.z)+0.22,e.z); g.rotation.set(PI/2,v.yaw,0); e.armL.rotation.x=-2.6+Math.sin(v.t*7)*0.3; e.armR.rotation.x=-2.6-Math.sin(v.t*7)*0.3; rig.rotation.x=0; e.legL.rotation.x=Math.sin(v.t*9)*0.4; e.legR.rotation.x=-Math.sin(v.t*9)*0.4;
      if(v.t>1.6){ v.ph=2; v.t=0; } }
    else if(v.ph===2){       // 일어남
      var k=Math.min(1,v.t/0.9), th=(PI/2)*(1-k*k*(3-2*k));
      g.position.set(e.x,gy(e.x,e.z)+0.22*(1-k),e.z); g.rotation.set(th,v.yaw,0); rig.rotation.x=0.3*k;
      if(v.t>0.9){ v.ph=3; v.t=0; v.said=1; say(e.isCop?'이... 이러시면 안 됩니다... 전치 3주...':v.hurtMsg,function(){ return [e.g.position.x,e.g.position.y+1.5,e.g.position.z]; },3.6,'#8a2020'); } }
    else if(v.ph===3){       // 서서 아파함(허리 짚고 끙끙)
      g.position.set(e.x,gy(e.x,e.z),e.z); g.rotation.set(0,v.yaw,0);
      rig.rotation.x=0.3+Math.sin(v.t*5)*0.05; rig.rotation.z=Math.sin(v.t*3)*0.06;
      e.armR.rotation.x=-0.2; e.armR.rotation.z=-1.0; e.armL.rotation.x=0.4; e.legL.rotation.x=e.legR.rotation.x=0;
      if(!e.isCop && police && police.vic===v && police.ph>=3 && police.officerA && police.officerA.arrived && !v.said2){ v.said2=1; say(v.excMsg,function(){ return [e.g.position.x,e.g.position.y+1.5,e.g.position.z]; },3,'#333'); }
      var done=e.isCop? v.t>6 : ((police&&police.vic===v)? police.ph>=5 : (pend.indexOf(v)>=0? false : v.t>9));
      if(done || v.t>(pend.length?70:30)){ release(v); } }
  }
  function release(v){ var e=v.e; var pi=pend.indexOf(v); if(pi>=0) pend.splice(pi,1); if(e.dt){ if(e.g.parent) e.g.parent.remove(e.g); e.dt.hidden=false; } else if(e.sit||e.swing||e.camp){ e.x=e._hx; e.z=e._hz; } e.hit=false; e.g.rotation.set(0,v.yaw,0); e.g.rotation.order='XYZ'; e.rig.rotation.x=0; e.rig.rotation.z=0; e.timer=1.5; e.mode=0; e.wave=0; v.dead=true; }

  // ── 경찰 ──
  function callPolice(v){ police={ph:0,t:0,vic:v,car:null,officerA:null,officerB:null,chase:0}; cooldown=1; }
  function updPolice(dt){
    var p=police; if(!p) return; p.t+=dt; var vic=p.vic.e, P=G.state().P;
    if(p.ph===0){ if(p.t>2.2){ // 경찰차 출발점 찾기
        var found=null, ds=[34,24,15,9];
        for(var di=0;di<ds.length&&!found;di++) for(var a=0;a<16;a++){ var an=(a/16)*PI*2+Math.random(), sx=vic.x+Math.sin(an)*ds[di], sz=vic.z+Math.cos(an)*ds[di];
          if(clearLine(sx,sz,vic.x+Math.sin(an)*3.2,vic.z+Math.cos(an)*3.2)){ found=[sx,sz,an]; break; } }
        if(!found) found=[vic.x+4,vic.z-4,2.3];
        p.car=mkPoliceCar(); p.cx=found[0]; p.cz=found[1]; p.ca=found[2]; p.tx=vic.x+Math.sin(found[2])*3.2; p.tz=vic.z+Math.cos(found[2])*3.2;
        p.car.position.set(p.cx,gy(p.cx,p.cz),p.cz); p.car.rotation.y=Math.atan2(p.tx-p.cx,p.tz-p.cz); grp.add(p.car); p.ph=1; p.t=0;
        say('삐뽀삐뽀 🚓',function(){ return p.car? [p.car.position.x,p.car.position.y+2,p.car.position.z]:null; },3,'#2040c0'); } }
    else if(p.ph===1){ // 달려옴
      var dx=p.tx-p.cx, dz=p.tz-p.cz, d=Math.hypot(dx,dz), sp=Math.max(2.5,Math.min(15,d*1.6));
      if(d<0.35){ p.ph=2; p.t=0; }
      else { p.cx+=dx/d*sp*dt; p.cz+=dz/d*sp*dt; p.car.position.set(p.cx,gy(p.cx,p.cz),p.cz); p.car.rotation.y=Math.atan2(dx,dz); }
      sirens(p,dt); }
    else if(p.ph===2){ // 정차 → 경찰관 둘 하차
      sirens(p,dt);
      if(p.t>0.7){ var s=Math.sin(p.car.rotation.y), c=Math.cos(p.car.rotation.y);
        p.officerA=mkOfficer(); p.officerB=mkOfficer(); [p.officerA,p.officerB].forEach(function(o,i){ var side=i?-1:1; o.position.set(p.cx+c*side*0.9,gy(p.cx,p.cz),p.cz-s*side*0.9); grp.add(o); });
        p.officerA={g:p.officerA,x:p.cx+c*0.9,z:p.cz-s*0.9,arrived:false,ph:0}; p.officerB={g:p.officerB,x:p.cx-c*0.9,z:p.cz+s*0.9,t:0}; [p.officerA,p.officerB].forEach(function(o){ var u=o.g.userData; o.rig=u.rig; o.legL=u.legL; o.legR=u.legR; o.armL=u.armL; o.armR=u.armR; o.isCop=true; o.mode=0; });
        p.ph=3; p.t=0; say('경찰입니다! 괜찮으세요?',function(){ var o=p.officerA; return [o.x,gy(o.x,o.z)+1.6,o.z]; },3,'#1d3a8a');
        setTimeout(function(){ if(p.officerB) say('운전자분! 거기 서세요!',function(){ var o=p.officerB; return o&&!o.gone? [o.x,gy(o.x,o.z)+1.6,o.z]:null; },3,'#1d3a8a'); },700); } }
    else if(p.ph===3){ sirens(p,dt);
      var A=p.officerA, B=p.officerB;
      // A: 피해자에게 걸어가 조사
      var ax=vic.x-A.x, az=vic.z-A.z, ad=Math.hypot(ax,az);
      if(A.hit){} else if(ad>0.9){ stepOfficer(A,ax/ad,az/ad,2.4,dt,p.t); } else { if(!A.arrived){ A.arrived=true; A.at=p.t; say('성함이 어떻게 되세요? 어디 다치셨어요?',function(){ return [A.x,gy(A.x,A.z)+1.6,A.z]; },3.4,'#1d3a8a'); }
        faceTo(A,ax,az); noteAnim(A,p.t); }
      // B: 플레이어에게 달려와 잠깐 따라옴
      B.t+=dt; var bx=P.px-B.x, bz=P.pz-B.z, bd=Math.hypot(bx,bz);
      if(B.hit){} else if(B.t<7.5){ if(bd>1.0) stepOfficer(B,bx/bd,bz/bd,Math.min(6.5,3+bd*0.5),dt,B.t); else { faceTo(B,bx,bz); idleOfficer(B,B.t); } }
      else { fadeOut(B,dt); if(B.gone){ grp.remove(B.g); p.officerB=null; } }
      if(p.t>10.5){ p.ph=4; p.t=0; say('상황 종료. 조심해서 운전하세요!',function(){ var o=p.officerA; return [o.x,gy(o.x,o.z)+1.6,o.z]; },2.5,'#1d3a8a'); } }
    else if(p.ph===4){ sirens(p,dt); if(p.officerB){ fadeOut(p.officerB,dt); if(p.officerB.gone){ grp.remove(p.officerB.g); p.officerB=null; } } if(p.t>2.6){ p.ph=5; p.t=0; } }
    else if(p.ph===5){ // 철수(사라짐)
      var s2=Math.max(0,1-p.t/0.6); if(p.officerA) p.officerA.g.scale.setScalar(1.05*s2); if(p.car) p.car.scale.setScalar(1.15*s2);
      if(p.officerB){ fadeOut(p.officerB,dt); }
      if(p.t>0.7){ [p.car,p.officerA&&p.officerA.g,p.officerB&&p.officerB.g].forEach(function(o){ if(o) grp.remove(o); }); police=null; cooldown=0; var nv=null; while(pend.length){ nv=pend.shift(); if(nv && !nv.dead) break; nv=null; } if(nv) callPolice(nv); } }
    // 하차 전/후 공통: 경찰관 A,B 위치 y
    if(police&&p.officerA&&p.ph<5&&!p.officerA.hit){ p.officerA.g.position.set(p.officerA.x,gy(p.officerA.x,p.officerA.z),p.officerA.z); }
    if(police&&p.officerB&&!p.officerB.gone&&!p.officerB.hit){ p.officerB.g.position.set(p.officerB.x,gy(p.officerB.x,p.officerB.z),p.officerB.z); }
  }
  function sirens(p,dt){ var f=Math.floor(clock*6)%2; p.car.userData.red.material.emissiveIntensity=f?2.2:0.1; p.car.userData.blu.material.emissiveIntensity=f?0.1:2.2; }
  function stepOfficer(o,dx,dz,spd,dt,t){ var nx=o.x+dx*spd*dt, nz=o.z+dz*spd*dt; var q=COL.resolve(nx,nz,0.25); o.x=q[0]; o.z=q[1];
    o.g.rotation.y=Math.atan2(-dx,-dz); var u=o.g.userData, sw=Math.sin(t*spd*3.2)*0.9; u.legL.rotation.x=sw; u.legR.rotation.x=-sw; u.armL.rotation.x=-sw; u.armR.rotation.x=sw; u.rig.position.y=Math.abs(Math.sin(t*spd*3.2))*0.04; }
  function faceTo(o,dx,dz){ var a=Math.atan2(-dx,-dz), d=Math.atan2(Math.sin(a-o.g.rotation.y),Math.cos(a-o.g.rotation.y)); o.g.rotation.y+=d*0.2; }
  function idleOfficer(o,t){ var u=o.g.userData; u.legL.rotation.x=u.legR.rotation.x=0; u.armL.rotation.x=u.armR.rotation.x=0; u.rig.position.y=0; u.rig.rotation.z=Math.sin(t*3)*0.03; }
  function noteAnim(o,t){ var u=o.g.userData; u.legL.rotation.x=u.legR.rotation.x=0; u.armL.rotation.x=-1.2; u.armR.rotation.x=-1.0+Math.sin(t*8)*0.25; u.rig.position.y=0; }
  function fadeOut(o,dt){ o.fo=(o.fo||0)+dt; var s=Math.max(0,1-o.fo/0.6); o.g.scale.setScalar(1.05*s); if(s<=0) o.gone=true; }

  // ── 🍤 이순신포차거리 호객 상인 ──
  var vend=null;
  function initVendors(){ var SP=window.VENDOR_SPOTS; if(!SP||!SP.length||vend) return; vend=SP.map(function(sp,i){
      var g=mkOfficer(sp.col,true); var ap=new T.Mesh(new T.BoxGeometry(0.3,0.34,0.05),M(0xfaf6ea)); ap.position.set(0,0.4,-0.17); g.userData.rig.add(ap); grp.add(g);
      var o={g:g,x:sp.x,z:sp.z,hx:sp.x,hz:sp.z,sp:sp,i:i,k:i%3,say:Math.random()*2,t:Math.random()*5,mode:0}; var u=g.userData; o.rig=u.rig; o.legL=u.legL; o.legR=u.legR; o.armL=u.armL; o.armR=u.armR; g.position.set(o.x,gy(o.x,o.z),o.z); return o; }); }
  function updVendors(dt,P,drive){
    if(!vend) initVendors(); if(!vend) return;
    if(Math.hypot(P.px-36,P.pz-239)>60){ return; }
    var spoken=0; vend.forEach(function(o){ if(o._sp>clock) spoken++; });
    vend.forEach(function(o){ if(o.hit) return; var dx=P.px-o.x, dz=P.pz-o.z, d=Math.hypot(dx,dz), u=o.g.userData; o.t+=dt;
      var call=!drive && d<11 && Math.hypot(P.px-36,P.pz-239)<20;
      var ang=(o.i/vend.length)*PI*2, tx=call?P.px+Math.sin(ang)*1.7:o.hx, tz=call?P.pz+Math.cos(ang)*1.7:o.hz, mx=tx-o.x, mz=tz-o.z, md=Math.hypot(mx,mz);
      if(md>0.25){ var sp=call?Math.min(3.4,1.5+md*0.5):1.6, nx=o.x+mx/md*sp*dt, nz=o.z+mz/md*sp*dt, q=COL.resolve(nx,nz,0.25); o.x=q[0]; o.z=q[1];
        o.g.rotation.y=Math.atan2(-mx,-mz); var sw=Math.sin(o.t*sp*3.4)*0.9; u.legL.rotation.x=sw; u.legR.rotation.x=-sw; u.armL.rotation.x=-sw; u.armR.rotation.x=sw; u.rig.position.y=Math.abs(Math.sin(o.t*sp*3.4))*0.04; }
      else { var fx=call?dx:0, fz=call?dz:0; if(call) o.g.rotation.y=Math.atan2(-fx,-fz);
        u.legL.rotation.x=u.legR.rotation.x=0; u.rig.position.y=0; var wv=call?(-2.4+Math.sin(o.t*7)*0.5):0; u.armR.rotation.x=wv; u.armL.rotation.x=call?0.3:0; }
      o.g.position.set(o.x,gy(o.x,o.z),o.z);
      if(call && d<7.5){ o.say-=dt; if(o.say<=0 && spoken<4){ o.say=3.6+Math.random()*1.4; o._sp=clock+3.2; spoken++; var line=o.sp.lines[o.k%o.sp.lines.length]; o.k++; say('🍤 '+line,function(){ return [o.g.position.x,o.g.position.y+1.45,o.g.position.z]; },3.2,'#b8421a'); } }
      else if(!call) o.say=Math.min(o.say,1.2);
    });
  }
  window.EVENTS_API={
    nearHuman:function(x,z,r){ if(!L) return null; var best=null,bd=r; var ents=L.ents||[]; for(var i=0;i<ents.length;i++){ var e=ents[i]; if(e.hit||!isBody(e)||!e.g.visible) continue; var d=Math.hypot(e.x-x,e.z-z); if(d<bd){ bd=d; best={e:e,d:d}; } } var DP=window.DT_PEOPLE, LN=window.LM_NPC; function more(q){ if(q.hidden) return; var d=Math.hypot(q.x-x,q.z-z); if(d<bd){ bd=d; best={e:q,x:q.x,z:q.z,d:d}; } }
      if(DP&&DP.E) DP.E.forEach(function(q){ if(q.k!=='bike') more(q); }); if(LN) LN.H.forEach(more); return best; },
    talk:function(e,text,P){ if(window.PTALK) try{ text=PTALK.pick(e)||text; }catch(x){} if(!e.g){ /* 호수공원·명소 사람: 잠깐 멈춰 서서 대답한다 */ if(e.k) e.hold=3.4; else if(!e.sit){ e.wait=Math.max(e.wait||0,3.4); if(!e.fixed||e.act==='idle') e.yaw=Math.atan2(P.px-e.x,P.pz-e.z); } var y0=e.sit||e.k==='sit'||e.k==='kid'?1.25:1.5; say(text,function(){ return e.hidden?null:[e.x,gy(e.x,e.z)+y0,e.z]; },3.6,'#3a3a4a'); return; }
      e.mode=0; e.timer=4; e.ty=Math.atan2(-(P.px-e.x),-(P.pz-e.z)); e.wave=1.2;
      say(text,function(){ return e.hit? null:[e.g.position.x,e.g.position.y+1.55,e.g.position.z]; },3.6,'#3a3a4a'); }
  };
  window.EVENTS_DEBUG=function(){ return {police:police&&{ph:police.ph,t:police.t,A:!!police.officerA,B:!!police.officerB},victims:victims.length}; };
  G3.register('events',{
    build:function(G3_){ G=G3_; T=G.THREE; L=window.LIFE||{ents:[]}; grp=new T.Group(); grp.name='events'; G.scene.add(grp);
      var clr=function(){ for(var bi=bubbles.length-1;bi>=0;bi--){ var bb=bubbles[bi]; grp.remove(bb.sp); bb.sp.material.dispose(); bb.tex.dispose(); } bubbles.length=0; };
      var oe=engine3d.enterRoom, ox=engine3d.exitRoom;
      engine3d.enterRoom=function(){ grp.visible=false; clr(); COL.dyn.length=0; return oe.apply(this,arguments); };
      engine3d.exitRoom=function(){ grp.visible=true; return ox.apply(this,arguments); }; },
    update:function(dt,G3_){
      if(!G||!L) return;
      var inRoom=(window.engine3d&&engine3d.mode&&engine3d.mode()==='room');
      if(grp) grp.visible=!inRoom;
      if(inRoom){ for(var bi=bubbles.length-1;bi>=0;bi--){ var bb=bubbles[bi]; grp.remove(bb.sp); bb.sp.material.dispose(); bb.tex.dispose(); } bubbles.length=0; COL.dyn.length=0; return; }
      if(dt>0.1) dt=0.1; clock+=dt; if(cooldown>0&&!police) cooldown-=dt;
      var st=G.state(), P=st.P, ents=(window.LIFE&&LIFE.ents)||[], i, e;
      // 1) 사람 고체 등록(플레이어 근처만)
      var D=COL.dyn; D.length=0; var near=[];
      for(i=0;i<ents.length;i++){ e=ents[i]; if(!isBody(e)) continue; var dx=e.x-P.px, dz=e.z-P.pz, dd=dx*dx+dz*dz; if(dd>45*45) continue; if(!e.legL){ if(!e.hit&&!e.sit&&dd<100) D.push({x:e.x,z:e.z,r:0.27}); continue; } near.push(e);
        if(!e.hit) D.push({x:e.x,z:e.z,r:0.27}); }
      // 1b) 경찰차·경찰관도 고체(플레이어·차가 통과 못 함)
      if(police){ var pc=police; if(pc.car && pc.ph<5){ var hh=pc.car.rotation.y, sn=Math.sin(hh), cs=Math.cos(hh); [-0.85,0,0.85].forEach(function(o){ D.push({x:pc.cx+sn*o,z:pc.cz+cs*o,r:0.72,hard:true}); }); }
        [pc.officerA,pc.officerB].forEach(function(o){ if(o&&!o.gone&&!o.hit) D.push({x:o.x,z:o.z,r:0.3}); }); }
      var DP=window.DT_PEOPLE; if(DP&&DP.E){ for(var dk=0;dk<DP.E.length;dk++){ var dq=DP.E[dk]; if(dq.hidden) continue; if(Math.abs(dq.x-P.px)<8&&Math.abs(dq.z-P.pz)<8) D.push({x:dq.x,z:dq.z,r:dq.k==='bike'?0.4:0.27}); } } var LH=window.LM_NPC; if(LH) for(var lq=0;lq<LH.H.length;lq++){ var hq=LH.H[lq]; if(!hq.hidden&&Math.abs(hq.x-P.px)<8&&Math.abs(hq.z-P.pz)<8) D.push({x:hq.x,z:hq.z,r:hq.sit?.2:.27}); }
      // 2) NPC 보정: 플레이어/차와 겹치면 비켜서기, 고체 속이면 밀어내기, 진전 없으면 새 목표, 높이 적용
      stuckT+=dt; var doStuck=stuckT>0.4; if(doStuck) stuckT=0;
      var drive=window.CAR&&CAR.driving;
      for(i=0;i<near.length;i++){ e=near[i]; if(e.hit) continue;
        var dxp=e.x-P.px, dzp=e.z-P.pz, d2=dxp*dxp+dzp*dzp;
        if(!drive && d2<0.5*0.5 && d2>1e-6){ var dp=Math.sqrt(d2), push=(0.5-dp)*0.5; e.x+=dxp/dp*push; e.z+=dzp/dp*push; if(e.mode===1){ e.mode=0; e.timer=1.2; } }
        if(doStuck){
          var q=COL.resolve(e.x,e.z,0.24); if(Math.abs(q[0]-e.x)+Math.abs(q[1]-e.z)>0.01){ e.x=q[0]; e.z=q[1]; e.mode=0; e.timer=0.3; }
          if(e.mode===1){ var mv=Math.hypot(e.x-(e._lx||0),e.z-(e._lz||0)); e._st=(mv<0.05?(e._st||0)+1:0); if(e._st>=3){ e.mode=0; e.timer=0.2; e._st=0; } } else e._st=0;
          e._lx=e.x; e._lz=e.z; }
        if(e.upd===L.npcUpd){ e.g.position.y=gy(e.x,e.z); } else if(e.g.visible){ e.g.position.y=(e.y0||0)+gy(e.x,e.z); }
        e.g.position.x=e.x; e.g.position.z=e.z;
      }
      updVendors(dt,P,drive);
      for(var vi=0;vend&&vi<vend.length;vi++){ if(Math.hypot(vend[vi].x-P.px,vend[vi].z-P.pz)<10) D.push({x:vend[vi].x,z:vend[vi].z,r:0.27}); }
      // 3) 차에 치임
      if(drive && CAR.speed>0.6){ var s=Math.sin(CAR.h), c=Math.cos(CAR.h);
        for(i=0;i<near.length;i++){ e=near[i]; if(e.hit) continue; var ddx=e.x-CAR.x, ddz=e.z-CAR.z; if(ddx*ddx+ddz*ddz>9) continue;
          var lx=ddx*c-ddz*s, lz=ddx*s+ddz*c;
          if(Math.abs(lx)<CAR.HW+0.3 && lz>-CAR.HD-0.2 && lz<CAR.HD+0.5){ startHit(e,lx); } } }
      if(drive && CAR.speed>0.6){ var s3=Math.sin(CAR.h), c3=Math.cos(CAR.h);
        var tryHit=function(o,ox,oz){ var ddx=ox-CAR.x, ddz=oz-CAR.z; if(ddx*ddx+ddz*ddz>9) return false; var lx=ddx*c3-ddz*s3, lz=ddx*s3+ddz*c3; if(Math.abs(lx)<CAR.HW+0.3 && lz>-CAR.HD-0.2 && lz<CAR.HD+0.5){ startHit(o,lx); return true; } return false; };
        if(police){ [police.officerA,police.officerB].forEach(function(o){ if(o&&!o.gone&&!o.hit&&police.ph>=3&&police.ph<5) tryHit(o,o.x,o.z); }); }
        if(vend){ for(var vk=0;vk<vend.length;vk++){ var vo=vend[vk]; if(vo.hit) continue; if(tryHit(vo,vo.x,vo.z)) break; } }
        var LMN=window.LM_NPC; if(LMN){ for(var lk=0;lk<LMN.H.length;lk++){ var lh=LMN.H[lk]; if(lh.hidden) continue; var ldx=lh.x-CAR.x, ldz=lh.z-CAR.z; if(ldx*ldx+ldz*ldz>9) continue;
            var lpx=ldx*c3-ldz*s3, lpz=ldx*s3+ldz*c3; if(Math.abs(lpx)<CAR.HW+0.3 && lpz>-CAR.HD-0.2 && lpz<CAR.HD+0.5){ var lg=mkOfficer(lh.body!=null?lh.body:0x6f9ccf,true); lg.position.set(lh.x,gy(lh.x,lh.z),lh.z); grp.add(lg); var lu=lg.userData;
              var le={g:lg,rig:lu.rig,legL:lu.legL,legR:lu.legR,armL:lu.armL,armR:lu.armR,x:lh.x,z:lh.z,mode:0,timer:0,dt:lh,_pid:(PID++)}; lh.hidden=true; startHit(le,lpx); } } }
        if(DP&&DP.E){ for(var hk=0;hk<DP.E.length;hk++){ var q=DP.E[hk]; if(q.hidden||(q.k==='bike'&&false)) continue; var ddx2=q.x-CAR.x, ddz2=q.z-CAR.z; if(ddx2*ddx2+ddz2*ddz2>9) continue;
            var px2=ddx2*c3-ddz2*s3, pz2=ddx2*s3+ddz2*c3; if(Math.abs(px2)<CAR.HW+0.3 && pz2>-CAR.HD-0.2 && pz2<CAR.HD+0.5){ var cg=mkOfficer([0xe85a5a,0x5a9ae8,0xf0c040,0x6ac07a,0xf08ab0,0xa070d0,0xf09a4a,0x4ac0c0][(Math.random()*8)|0],true); cg.position.set(q.x,gy(q.x,q.z),q.z); grp.add(cg); var cu=cg.userData;
              var pe={g:cg,rig:cu.rig,legL:cu.legL,legR:cu.legR,armL:cu.armL,armR:cu.armR,x:q.x,z:q.z,mode:0,timer:0,dt:q,_pid:(PID++)}; q.hidden=true; startHit(pe,px2); } } } }
      // 4) 피해자/경찰/말풍선 갱신
      for(i=victims.length-1;i>=0;i--){ updVictim(victims[i],dt); if(victims[i].dead) victims.splice(i,1); }
      updPolice(dt); updBubbles(dt);
    }
  });
})();
