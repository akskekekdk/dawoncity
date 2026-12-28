/* weather.js — 날씨: 맑음/흐림/비/뇌우/안개/눈 + 무지개, 기온 칩, 수첩 '날씨' 탭
 *  실제 날짜·시각 기반 결정적 일기예보(2시간 단위). T2.fakeWeather='rain' 등으로 강제 가능.
 *  WEATHER.canFly() / canSail() 은 비행기·크루즈 운항 가능 여부.
 */
(function(){
'use strict';
if(!window.G3||!window.T2) return;
var T=THREE, PI=Math.PI, T2=window.T2;
var KINDS={clear:['☀️','맑음'],cloudy:['⛅','구름 많음'],rain:['🌧️','비'],storm:['⛈️','뇌우'],fog:['🌫️','안개'],snow:['🌨️','눈']};
var W=window.WEATHER={kind:'clear',k:0,rainbow:0,temp:15,
  canFly:function(){ return !(W.target==='storm'||W.target==='fog'||(W.target==='rain'&&W.tk>0.8)); },
  canSail:function(){ return W.target!=='storm'; }, target:'clear', tk:0, prev:'clear'};
function doy(d){ return Math.floor((d-new Date(d.getFullYear(),0,0))/86400000); }
// 2시간 블록 → 날씨 종류
function kindAt(block,season){ var h=T2.hash(block*7919+13), w;
  if(season==='winter') w=[['clear',.38],['cloudy',.22],['snow',.28],['fog',.07],['rain',.05]];
  else if(season==='summer') w=[['clear',.34],['cloudy',.18],['rain',.28],['storm',.14],['fog',.06]];
  else if(season==='spring') w=[['clear',.42],['cloudy',.22],['rain',.22],['fog',.12],['storm',.02]];
  else w=[['clear',.46],['cloudy',.24],['rain',.16],['fog',.12],['storm',.02]];
  var a=0; for(var i=0;i<w.length;i++){ a+=w[i][1]; if(h<a) return w[i][0]; } return 'clear'; }
function blockNow(){ var d=new Date(); var b=d.getFullYear()*1000+doy(d)*3+0; return {day:doy(d)+d.getFullYear()*400, blk:Math.floor(T2.hour()/2)}; }
function kindFor(day,blk){ var m=blk+day*12; return kindAt(m,T2.season()); }
W.forecast=function(n){ var o=blockNow(), out=[]; for(var i=0;i<n;i++){ var b=o.blk+i, d=o.day; if(b>=12){ b-=12; d+=1; } out.push({h:b*2,kind:kindFor(d,b)}); } return out; };
function current(){ if(T2.fakeWeather) return T2.fakeWeather; var o=blockNow(); var k=kindFor(o.day,o.blk); if(k==='snow'&&T2.season()!=='winter') k='rain'; return k; }
W.before=function(){ return previousKind(); };
function previousKind(){ var o=blockNow(), b=o.blk-1, d=o.day; if(b<0){ b=11; d-=1; } return kindFor(d,b); }
function baseTemp(){ var s=T2.season(), b=({winter:1,spring:13,summer:26,autumn:14})[s], h=T2.hour(); return b+Math.sin((h-9)/24*PI*2)*4; }

var lights=null, rainMesh=null, snowMesh=null, rbMesh=null, ripple=null, N_R=1100, N_S=900, flash=0, flashT=3, rbSeen=0, rbT=0;
function boxRand(a){ return (Math.random()-.5)*a; }
G3.register('weather',{
  build:function(G){
    var g=new T.Group(); g.name='weather'; G.scene.add(g);
    // 비: 선분
    var rp=new Float32Array(N_R*6); rainMesh=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xcfe4ff,transparent:true,opacity:0.55,fog:false})); rainMesh.geometry.setAttribute('position',new T.BufferAttribute(rp,3)); rainMesh.frustumCulled=false; rainMesh.visible=false; g.add(rainMesh);
    rainMesh.userData.p=[]; for(var i=0;i<N_R;i++) rainMesh.userData.p.push([boxRand(30),Math.random()*16,boxRand(30)]);
    // 눈: 점
    var sp=new Float32Array(N_S*3); snowMesh=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({map:G3.dot(),color:0xffffff,size:0.14,transparent:true,opacity:0.92,fog:false,depthWrite:false})); snowMesh.geometry.setAttribute('position',new T.BufferAttribute(sp,3)); snowMesh.frustumCulled=false; snowMesh.visible=false; g.add(snowMesh);
    snowMesh.userData.p=[]; for(i=0;i<N_S;i++) snowMesh.userData.p.push([boxRand(30),Math.random()*14,boxRand(30),Math.random()*6]);
    // 빗방울 파문
    ripple=new T.InstancedMesh(new T.RingGeometry(0.12,0.17,10).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.5,fog:false,depthWrite:false}),60); ripple.frustumCulled=false; ripple.visible=false; ripple.userData.t=[]; for(i=0;i<60;i++) ripple.userData.t.push({x:0,z:0,a:Math.random()*0.5}); g.add(ripple);
    // 무지개: 색 띠 반원
    var ring=new T.RingGeometry(0.62,1.0,56,7,0,PI), col=[], pos=ring.attributes.position, cs=[0xff5a5a,0xff9a3c,0xffe04a,0x5ad07a,0x4aa8ff,0x6a5aff,0xb06aff];
    for(i=0;i<pos.count;i++){ var rr=Math.hypot(pos.getX(i),pos.getY(i)), t=(rr-0.62)/0.38, c=new T.Color(cs[Math.min(6,Math.floor(t*7))]); col.push(c.r,c.g,c.b); } ring.setAttribute('color',new T.Float32BufferAttribute(col,3));
    rbMesh=new T.Mesh(ring,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,fog:false,side:T.DoubleSide,depthWrite:false})); rbMesh.scale.set(46,46,1); rbMesh.visible=false; g.add(rbMesh);
    G.scene.children.forEach(function(c){ if(c.isLight){ (lights=lights||[]).push({l:c}); } });
    T2.tabs.weather={label:'☁️ 날씨',render:function(el){ var f=W.forecast(8), h='<div style="font-size:15px;font-weight:900">지금 '+KINDS[W.target][0]+' '+KINDS[W.target][1]+' · '+Math.round(W.temp)+'°C · '+T2.SEASON_KO[T2.season()]+'</div><div style="color:#8a7a64;font-size:12px;margin:2px 0 8px">'+(W.canFly()?'✈️ 비행 가능':'✈️ 비행 중지')+' · '+(W.canSail()?'🛳️ 크루즈 운항':'🛳️ 크루즈 휴항')+'</div><div class="t2grid">';
      f.forEach(function(x){ h+='<div class="t2card"><b>'+KINDS[x.kind][0]+'</b>'+(x.h<10?'0':'')+x.h+':00<br>'+KINDS[x.kind][1]+'</div>'; }); h+='</div><div style="margin-top:12px;font-weight:800">🎛️ 날씨 체험하기</div><div id="wbtn"></div>'; el.innerHTML=h; var bx=el.querySelector('#wbtn');
      Object.keys(KINDS).concat(['real']).forEach(function(k){ bx.appendChild(T2.btn(k==='real'?'🔄 실제 예보':KINDS[k][0]+' '+KINDS[k][1],k==='real'?'k':'b',function(){ T2.fakeWeather=k==='real'?null:k; T2.toast(k==='real'?'실제 예보로 돌아왔어요':'날씨를 바꿨어요: '+KINDS[k][1]); })); });
      if(W.rainbow>0.5){ bx.appendChild(T2.btn('📸 무지개 사진 찍기','g',function(){ T2.photo&&T2.photo('rainbow','🌈 무지개'); })); } }};
  },
  update:function(dt,G){
    dt=Math.min(dt||0.016,0.1); var P=G.state().P, tgt=current(); if(tgt!==W.target){ W.prev=W.target; W.target=tgt; if(W.prev==='rain'||W.prev==='storm'){ if(tgt==='clear'||tgt==='cloudy') rbT=60; } }
    var want={clear:0,cloudy:0.25,rain:0.8,storm:1,fog:0.7,snow:0.8}[tgt]||0; W.tk=want; W.k+=(want-W.k)*Math.min(1,dt*0.5); W.kind=tgt;
    var hub=G.state().MODE==='hub', k=W.k, isRain=(tgt==='rain'||tgt==='storm'), isSnow=tgt==='snow', isFog=tgt==='fog';
    var night=G.night();
    // 안개·하늘색·조명 보정(엔진 낮밤 계산 이후)
    W.fg=(W.fg||0)+((isFog?k:0)-(W.fg||0))*Math.min(1,dt*.6);   /* 안개가 걷힐 때도 서서히 */ var grey=new T.Color(0x9aa4b0).lerp(new T.Color(0xc3ccd3),W.fg).lerp(new T.Color(0x2a3040),Math.max(0,Math.min(1,(night-.15)/.6))), sc=G.scene, fogT=isFog?k:(isRain||isSnow?k*0.55:k*0.2), fogK=W.fk=W.fk==null?fogT:W.fk+(fogT-W.fk)*Math.min(1,dt*.8);
    if(hub){ var base=sc.fog.color.clone().lerp(grey,Math.min(1,fogK*0.9)); if(tgt==='snow') base.lerp(new T.Color(0xdfe6ee),k*0.5); sc.fog.color.copy(base); G.renderer.setClearColor(base,1);
      sc.fog.near=70*(1-fogK*0.8); sc.fog.far=175*(1-fogK*(0.45+.33*W.fg));
      /* 위에서 내려다보는 화면은 20~40m 안쪽만 보여서 위 거리로는 안개가 아예 안 보였다 → 카메라~우리 거리에 맞춰 당긴다(우리 둘레는 맑고 화면 위쪽부터 흐려진다) */
      if(W.fg>.01&&!(window.FPV&&FPV.on)){ var fy=GHf(P.px,P.pz), fd=Math.hypot(G.camera.position.x-P.px,G.camera.position.y-fy,G.camera.position.z-P.pz); var fu=Math.min(1,W.fg/.68); sc.fog.near+=(Math.min(sc.fog.near,fd*.9)-sc.fog.near)*fu; sc.fog.far+=(Math.min(sc.fog.far,fd*2.5+3)-sc.fog.far)*fu; }
      if(lights) lights.forEach(function(o){ o.l.intensity*=(1-k*(tgt==='storm'?0.55:0.3)); }); }
    // 번개
    if(tgt==='storm'&&hub){ flashT-=dt; if(flashT<0){ flash=1; flashT=2+Math.random()*6; } } if(flash>0){ flash-=dt*4; if(lights) lights.forEach(function(o){ o.l.intensity+=Math.max(0,flash)*1.3; }); if(flash>0.9&&!W._thunder){ W._thunder=1; setTimeout(function(){ W._thunder=0; },3000); } }
    // 비
    var px=P.px, pz=P.pz, rainOn=hub&&isRain&&k>0.05; rainMesh.visible=rainOn;
    if(rainOn){ var pa=rainMesh.geometry.attributes.position.array, ps=rainMesh.userData.p, sp=(tgt==='storm'?30:22), wind=(tgt==='storm'?4:1.2); for(var i=0;i<N_R;i++){ var d=ps[i]; d[1]-=sp*dt; if(d[1]<0){ d[1]=14+Math.random()*3; d[0]=boxRand(30); d[2]=boxRand(30); } var x=px+d[0], z=pz+d[2]+6, y=d[1]+GHf(x,z); pa[i*6]=x; pa[i*6+1]=y; pa[i*6+2]=z; pa[i*6+3]=x-wind*0.045; pa[i*6+4]=y+0.62; pa[i*6+5]=z; } rainMesh.geometry.attributes.position.needsUpdate=true; rainMesh.material.opacity=0.25+0.4*k; }
    function GHf(x,z){ return window.GH?GH(x,z):0; }
    // 파문
    ripple.visible=rainOn; if(rainOn){ var dm=new T.Object3D(); ripple.userData.t.forEach(function(r,i){ r.a+=dt*1.6; if(r.a>1){ r.a=0; r.x=boxRand(16); r.z=boxRand(16)+3; } var s=r.a<.7?0.25+r.a*1.15:1.05*(1-(r.a-.7)/.3*.999); if(r.y===undefined||r.a<dt*1.7) r.y=GHf(r.X=px+r.x,r.Z=pz+r.z)+.07; dm.position.set(r.X,r.y,r.Z); dm.scale.set(s,1,s); dm.updateMatrix(); ripple.setMatrixAt(i,dm.matrix); }); ripple.instanceMatrix.needsUpdate=true; ripple.material.opacity=0.35; }
    // 눈
    var snowOn=hub&&isSnow&&k>0.05; snowMesh.visible=snowOn; if(snowOn){ var sa=snowMesh.geometry.attributes.position.array, ss=snowMesh.userData.p, t=T2.clock?T2.clock():performance.now()/1000; for(i=0;i<N_S;i++){ var q=ss[i]; q[1]-=(1.1+q[3]*0.12)*dt; if(q[1]<0){ q[1]=13+Math.random()*2; q[0]=boxRand(30); q[2]=boxRand(30); } sa[i*3]=px+q[0]+Math.sin(t*0.9+i)*0.6; sa[i*3+2]=pz+q[2]+6; sa[i*3+1]=q[1]+GHf(sa[i*3],sa[i*3+2]); } snowMesh.geometry.attributes.position.needsUpdate=true; }
    // 무지개
    rbT=Math.max(0,rbT-dt); var rbOn=hub&&rbT>0&&night<0.3&&(tgt==='clear'||tgt==='cloudy'); if(T2.fakeWeather==='rainbow'){ rbOn=hub&&night<0.5; }
    W.rainbow+=((rbOn?1:0)-W.rainbow)*Math.min(1,dt*0.8); rbMesh.visible=W.rainbow>0.02; if(rbMesh.visible){ rbMesh.material.opacity=0.55*W.rainbow; rbMesh.position.set(px+14,0,pz+105); rbMesh.rotation.y=PI; }
    if(W.rainbow>0.7){ rbSeen+=dt; if(rbSeen>5) T2.stamp('weather'); } else rbSeen=0;
    // 기온 + 칩
    W.temp+=((baseTemp()+({rain:-3,storm:-4,snow:-3,fog:-2,cloudy:-1,clear:0})[tgt]-W.temp)*Math.min(1,dt*0.3));
    if(T2.chip){ var txt=KINDS[tgt]?(KINDS[tgt][0]+' '+KINDS[tgt][1]+' · '+Math.round(W.temp)+'°'+(W.rainbow>0.5?' 🌈':'')):''; if(txt!==T2.chip._t){ T2.chip._t=txt; T2.chip.textContent=txt; } }
  }
});
})();
