/* drivefx.js — 내 차 운전 연출 고급화
 *  속도에 따라 변하는 시야각(FOV), 흙먼지·배기 연기, 급회전 스키드 마크, 브레이크등/밤 후미등 빛,
 *  주행 엔진음, 고속 가장자리 속도감 비네팅. CAR.driving 일 때만 동작 (걷기/방 안에서는 비용 0). */
(function(){
  var BASE_FOV=36, fov=BASE_FOV, ready=false, THREE, scene, cam;
  var dust=[], skids=[], tails=[], skidI=0, dustI=0, emitAcc=0, skidAcc=0, brakeK=0;
  var hud=null, AC=null, osc=null, osc2=null, gain=null, filt=null, vig=null;
  function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
  function radTex(inner,outer){ var c=document.createElement('canvas'); c.width=c.height=64; var g=c.getContext('2d');
    var gr=g.createRadialGradient(32,32,2,32,32,32); gr.addColorStop(0,inner); gr.addColorStop(1,outer); g.fillStyle=gr; g.fillRect(0,0,64,64); return new THREE.CanvasTexture(c); }

  function engineStart(){
    if(AC) return; try{
      AC=new (window.AudioContext||window.webkitAudioContext)(); if(AC.state==='suspended') AC.resume();
      osc=AC.createOscillator(); osc2=AC.createOscillator(); gain=AC.createGain(); filt=AC.createBiquadFilter();
      osc.type='sawtooth'; osc2.type='triangle'; filt.type='lowpass'; filt.frequency.value=420; gain.gain.value=0;
      osc.connect(filt); osc2.connect(filt); filt.connect(gain); gain.connect(AC.destination); osc.start(); osc2.start();
    }catch(e){ AC=null; } }
  var gearN=1, cut=0;
  function engineSet(speed,max,on,dt){
    if(!AC||!gain) return; var t=AC.currentTime, r=clamp(speed/Math.max(1,max),0,1);
    /* 자동 변속: 단마다 회전수가 올랐다가 뚝 떨어진다 */ var ks=speed*11, G=[0,16,32,52,76,120], gi=1; while(gi<5&&ks>G[gi]*(gearN>=gi+1?.86:1)) gi++; if(gi!==gearN){ gearN=gi; cut=.16; } cut=Math.max(0,cut-Math.min(.1,dt||.016)); /* 장수로 세면 느린 폰에서 변속이 5~6배 길어져 차가 굼떴다 */ window.CAR_SHIFT=on?cut:0; var ld=window.FPV&&FPV.on?FPV.thr:.6; /* 가속 페달을 밟으면 굵고 크게, 떼면 조용히 */
    var rv=clamp((ks-G[gi-1]*.72)/(G[gi]-G[gi-1]*.72),0,1); var f=on&&ks<2?46+Math.sin(t*9)*.8:52+rv*66+gi*3; window.CAR_RPM=on?(ks<2?.8:1.1+rv*3.1):0;
    osc.frequency.setTargetAtTime(f,t,0.08); osc2.frequency.setTargetAtTime(f*0.5,t,0.08);
    filt.frequency.setTargetAtTime(230+r*620+ld*330,t,0.1);
    gain.gain.setTargetAtTime(on?(0.012+0.02*r)*(.68+.6*ld)*(cut>0?.55:1):0,t,0.07); }

  function build(G3){
    THREE=G3.THREE; scene=G3.scene; cam=G3.camera; BASE_FOV=cam.fov||36; fov=BASE_FOV;
    var dTex=radTex('rgba(214,196,160,0.75)','rgba(214,196,160,0)');
    for(var i=0;i<46;i++){ var m=new THREE.Sprite(new THREE.SpriteMaterial({map:dTex,transparent:true,depthWrite:false,opacity:0})); m.visible=false; m.scale.setScalar(0.1); scene.add(m); dust.push({m:m,life:0,max:1,vx:0,vy:0,vz:0,s0:0.3,s1:1}); }
    var kMat=new THREE.MeshBasicMaterial({color:0x2a2622,transparent:true,opacity:0,depthWrite:false}); kMat.polygonOffset=true; kMat.polygonOffsetFactor=-2;
    var kGeo=new THREE.PlaneGeometry(0.16,0.55); kGeo.rotateX(-Math.PI/2);
    for(i=0;i<70;i++){ var mat=kMat.clone(); var k=new THREE.Mesh(kGeo,mat); k.visible=false; scene.add(k); skids.push({m:k,life:0}); }
    var tTex=radTex('rgba(255,60,40,0.95)','rgba(255,40,30,0)');
    for(i=0;i<2;i++){ var s=new THREE.Sprite(new THREE.SpriteMaterial({map:tTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0})); s.visible=false; s.scale.setScalar(0.5); scene.add(s); tails.push(s); }
    vig=document.createElement('div'); vig.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity .25s;background:radial-gradient(ellipse at center,rgba(255,255,255,0) 52%,rgba(255,255,255,.22) 100%)';
    document.body.appendChild(vig);
    hud=document.createElement('div'); hud.style.cssText='position:fixed;right:14px;bottom:92px;z-index:5;pointer-events:none;display:none;padding:6px 12px;border-radius:14px;background:rgba(20,24,32,.55);color:#fff;font:700 20px/1 system-ui,sans-serif;text-align:center;backdrop-filter:blur(4px)';
    document.body.appendChild(hud);
    ready=true; }

  function puff(x,y,z,vx,vz,big){ var p=dust[dustI=(dustI+1)%dust.length]; p.life=p.max=0.6+Math.random()*0.5; p.vx=vx+(Math.random()-0.5)*0.5; p.vz=vz+(Math.random()-0.5)*0.5; p.vy=0.5+Math.random()*0.5;
    p.s0=0.2+(big?0.15:0); p.s1=0.8+(big?0.7:0.3)+Math.random()*0.3; p.m.position.set(x,y+0.1,z); p.m.visible=true; }
  function skid(x,y,z,h){ var s=skids[skidI=(skidI+1)%skids.length]; s.life=s.max=9; s.m.position.set(x,y+0.05,z); s.m.rotation.y=h; s.m.visible=true; s.m.material.opacity=0.38; }

  function update(dt,G3){
    if(!ready) return; if(dt>0.1) dt=0.1; var C=window.CAR, on=!!(C&&C.driving);
    // ─ 파티클/스키드 수명 (운전 중이 아니어도 남은 것은 사라지게) ─
    for(var i=0;i<dust.length;i++){ var p=dust[i]; if(p.life<=0) continue; p.life-=dt; if(p.life<=0){ p.m.visible=false; continue; }
      var u=1-p.life/p.max; p.m.position.x+=p.vx*dt; p.m.position.y+=p.vy*dt*(1-u); p.m.position.z+=p.vz*dt; p.m.scale.setScalar(p.s0+(p.s1-p.s0)*u); p.m.material.opacity=0.5*(1-u)*(u<0.1?u*10:1); }
    for(i=0;i<skids.length;i++){ var k=skids[i]; if(k.life<=0) continue; k.life-=dt; if(k.life<=0){ k.m.visible=false; continue; } k.m.material.opacity=0.38*clamp(k.life/3,0,1); }
    // ─ FOV / 비네팅 ─
    var sp=on?Math.abs(C.speed):0, tf=BASE_FOV+(on?clamp(sp/8.4,0,1)*7:0);
    fov+=(tf-fov)*Math.min(1,dt*3); if(!(window.FPV&&FPV.on)&&Math.abs(cam.fov-fov)>0.05){ cam.fov=fov; cam.updateProjectionMatrix(); }
    vig.style.opacity=on&&!(window.FPV&&FPV.on)?String(clamp((sp-5)/3.4,0,1)):'0';
    if(hud){ if(on&&!(window.FPV&&FPV.on)){ hud.style.display='block'; hud.innerHTML=Math.round(sp*11)+'<span style="font-size:11px;opacity:.75"> km/h</span><div style="font-size:11px;opacity:.8;margin-top:3px">'+(C.gear||3)+'단'+(brakeK>0.5?' 🛑':'')+'</div>'; } else hud.style.display='none'; }
    // ─ 엔진음 ─
    if(on&&!AC) engineStart(); if(AC) engineSet(sp,8.4,on,dt);
    // ─ 브레이크/후미등 ─
    var night=G3.night?G3.night():0, nk=clamp((night-0.25)/0.5,0,1);
    if(on){ var dec=(C._dsp||0)-sp; C._dsp=sp; brakeK+=((dec/Math.max(dt,.004)>2.4||C.speed<0.3?1:0)-brakeK)*Math.min(1,dt*10); }
    else brakeK=0;
    var glow=on?clamp(0.25*nk+0.85*brakeK,0,1):0;
    for(i=0;i<2;i++){ var t=tails[i]; t.visible=on&&glow>0.02; if(!t.visible) continue; var w=C.toWorld(i?0.37:-0.37,-0.95); t.position.set(w[0],(window.GH?GH(C.x,C.z):0)+0.42,w[1]); t.material.opacity=glow; t.scale.setScalar(0.35+0.35*brakeK); }
    if(!on) return;
    // ─ 흙먼지·스키드 ─
    var gy=window.GH?GH(C.x,C.z):0, slip=Math.abs(C.steer)*sp, wet=window.COL&&COL.inWater&&COL.inWater(C.x,C.z);
    var rate=(sp>1.6?(sp-1.4)*3.2:0)+slip*5; emitAcc+=rate*dt;
    while(emitAcc>1&&!wet){ emitAcc-=1; var side=Math.random()<0.5?-0.5:0.5, w=C.toWorld(side,-0.9);
      puff(w[0],gy,w[1],-Math.sin(C.h)*sp*0.15,-Math.cos(C.h)*sp*0.15,slip>1.4); }
    if(emitAcc>3) emitAcc=0;
    if(slip>1.5&&sp>3){ skidAcc+=dt; if(skidAcc>0.045){ skidAcc=0; var a=C.toWorld(-0.5,-0.65), b=C.toWorld(0.5,-0.65); skid(a[0],gy,a[1],C.h); skid(b[0],gy,b[1],C.h); } }
    // 가속 출발 시 배기 연기
    if(C.speed>0.1&&C.speed<2.2&&Math.random()<dt*10){ var e=C.toWorld(0.3,-1.05); puff(e[0],gy+0.1,e[1],0,0,false); }
  }
  G3.register('drivefx',{ build:build, update:update });
})();
