/* act_core.js — 🎫 액티비티 공용 기반(전역 ACT): 열기구 외 이동·관광형 체험(활공·헬기·제트스키·카약·요트·수상택시·짚라인·모노레일·대관람차·유람선)이 함께 쓴다.
 *  · 탑승 상태/훅: index.html 이 ACT.riding 이면 ACT.drive(dt,joy,P,M3,D3), '내리기' 버튼은 ACT.leave() 를 부른다.
 *  · 공용 부품: 타는 곳 표지(ACT.marker/ACT.stop → T2.spot), 좌석 배치(ACT.seat), 안전 하차(ACT.dismount), HUD·경고·고도 버튼, 파티클 풀, WebAudio 합성음(컨텍스트는 전역 추적 목록에 자동 등록),
 *    결과 화면(ACT.finish), 보상(벨·메달·도장), 저장(localStorage 'act_v1', schemaVersion 1)
 *  · 각 체험은 ACT.define({id,emoji,name,kind,stamp,init(G),start(P,M3,D3,arg),step(dt,joy,P,M3,D3),idle(dt),leave()}) 로 등록한다. init 은 월드가 다 지어진 뒤(물 지도 준비 후) 한 번 호출된다. */
(function(){
'use strict';
if(!window.THREE||!window.G3||!window.T2||!window.ACTCOL) return;
var T=window.THREE, T2=window.T2, PI=Math.PI, AC=window.ACTCOL, COL=window.COL;
var ACT=window.ACT={riding:false,cur:null,vx:0,vz:0,defs:{},order:[],ready:false,_t:0,G:null,seen:{}};
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function wrap(a){ while(a>PI)a-=PI*2; while(a<-PI)a+=PI*2; return a; }
ACT.clamp=clamp; ACT.wrap=wrap;
function toast(t){ try{ if(window.showToast) showToast(t); }catch(e){} }
ACT.toast=toast;

/* ───────── 저장 ───────── */
var KEY='act_v1', SV=null;
function load(){ if(SV) return SV; var o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} if(!o||typeof o!=='object') o={}; o.schemaVersion=1; o.best=o.best||{}; o.runs=o.runs||{}; o.lv=o.lv||{}; o.day=o.day||{d:'',n:{}}; SV=o; return SV; }
function persist(){ try{ localStorage.setItem(KEY,JSON.stringify(SV)); }catch(e){} }
ACT.save=load; ACT.persist=persist;
try{ document.addEventListener('visibilitychange',function(){ if(document.hidden&&SV) persist(); }); }catch(e){}

/* ───────── 모양 부품 (지오메트리·재질 공유) ───────── */
var MC={}, GC={};
ACT.M=function(c,o){ var k=c+(o?JSON.stringify(o):''); if(!MC[k]) MC[k]=G3.mat(c,o); return MC[k]; };
ACT.MB=function(c,op){ var k='b'+c+op; if(!MC[k]) MC[k]=new T.MeshBasicMaterial({color:c,transparent:op<1,opacity:op==null?1:op,depthWrite:op>=1||op==null}); return MC[k]; };
ACT.bx=function(g,c,x,y,z,w,h,d,o){ var k='b'+w+'_'+h+'_'+d; var ge=GC[k]||(GC[k]=new T.BoxGeometry(w,h,d,Math.ceil(w/5),1,Math.ceil(d/5)));   /* 긴 막대는 잘게: 화면에서 땅이 휘는 만큼 같이 휘어야 한다 */  var m=new T.Mesh(ge,typeof c==='object'?c:ACT.M(c)); m.position.set(x,y,z); (g||{add:function(){}}).add(m); return m; };
ACT.cy=function(g,c,x,y,z,rt,rb,h,seg){ var k='c'+rt+'_'+rb+'_'+h+'_'+(seg||10); var ge=GC[k]||(GC[k]=new T.CylinderGeometry(rt,rb,h,seg||10)); var m=new T.Mesh(ge,typeof c==='object'?c:ACT.M(c)); m.position.set(x,y,z); g.add(m); return m; };
ACT.sp=function(g,c,x,y,z,r,sx,sy,sz){ var k='s'+r; var ge=GC[k]||(GC[k]=new T.SphereGeometry(r,12,9)); var m=new T.Mesh(ge,typeof c==='object'?c:ACT.M(c)); m.position.set(x,y,z); if(sx) m.scale.set(sx,sy,sz); g.add(m); return m; };
ACT.cn=function(g,c,x,y,z,r,h,seg){ var k='n'+r+'_'+h; var ge=GC[k]||(GC[k]=new T.ConeGeometry(r,h,seg||10)); var m=new T.Mesh(ge,typeof c==='object'?c:ACT.M(c)); m.position.set(x,y,z); g.add(m); return m; };
ACT.tor=function(g,c,x,y,z,R,t,rx,ry,seg){ var k='t'+R+'_'+t+'_'+(seg||20); var ge=GC[k]||(GC[k]=new T.TorusGeometry(R,t,6,seg||20)); var m=new T.Mesh(ge,typeof c==='object'?c:ACT.M(c)); m.position.set(x,y,z); m.rotation.x=rx||0; m.rotation.y=ry||0; g.add(m); return m; };
ACT.root=function(name){ var r=new T.Group(); r.name='act_'+name; G3.scene.add(r); return r; };
function signTex(text,bg,fg){ var cv=document.createElement('canvas'); cv.width=320; cv.height=112; var x=cv.getContext('2d'); x.fillStyle=bg; x.fillRect(0,0,320,112); x.strokeStyle='rgba(255,255,255,.85)'; x.lineWidth=5; x.strokeRect(5,5,310,102);
  x.fillStyle=fg||'#fff'; x.font='900 36px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; var L=text.split('\n'); if(L.length===1) x.fillText(L[0],160,58); else { x.font='900 30px sans-serif'; x.fillText(L[0],160,36); x.font='700 24px sans-serif'; x.fillText(L[1],160,78); }
  var t=new T.CanvasTexture(cv); if(T.sRGBEncoding) t.encoding=T.sRGBEncoding; return t; }
/* 타는 곳 표지: 바닥 링 + 간판 */
ACT.marker=function(g,x,z,color,text,y0,face){ y0=y0==null?(window.GH?GH(x,z):0):y0; var ring=new T.Mesh(new T.RingGeometry(1.7,2.15,32),new T.MeshBasicMaterial({color:color,transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide})); ring.rotation.x=-PI/2; ring.position.set(x,y0+0.08,z); g.add(ring);
  var disc=new T.Mesh(new T.CircleGeometry(1.7,28),new T.MeshBasicMaterial({color:color,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide})); disc.rotation.x=-PI/2; disc.position.set(x,y0+0.07,z); g.add(disc);
  var sm=new T.Mesh(new T.PlaneGeometry(2.3,0.8),new T.MeshBasicMaterial({map:signTex(text,'#'+('000000'+color.toString(16)).slice(-6),'#fff'),side:T.DoubleSide})); sm.position.set(x+0.0,y0+2.3,z); sm.rotation.y=PI; sm.name='axsign'; g.add(sm);
  var pole=new T.Mesh(new T.CylinderGeometry(0.05,0.05,2.3,6),ACT.M(0x5a4a38)); pole.position.set(x,y0+1.15,z); g.add(pole); ring.userData.pulse=1; return {ring:ring,sign:sm,pole:pole}; };
/* 타는 곳 등록: T2.spot(상호작용 칩) + 표지. fn 이 true 를 돌려주는 동안만 보인다. */
ACT.stops=[];
ACT.stop=function(def,x,z,label,arg,o){ o=o||{}; var s=T2.spot({id:'ax_'+def.id+'_'+ACT.stops.length,x:x,z:z,r:o.r||2.6,label:label,when:function(){ return ACT.canStart(); },act:function(){ ACT.start(def.id,arg); }}); ACT.stops.push(s); AC.addSite(x,z,o.res||5); return s; };
ACT.canStart=function(){ try{ return !ACT.riding&&!(window.ONISLE&&ONISLE())&&T2.hub()&&!(typeof transitioning!=='undefined'&&transitioning)&&!T2.anyModal()&&!(window.CAR&&CAR.driving)&&!(window.RIDE&&RIDE.riding)&&!(window.BOAT&&BOAT.riding)&&!(window.BALLOON&&BALLOON.riding)&&!(window.CABLE&&CABLE.riding)&&!(window.TAXI&&TAXI.active)&&!(window.BUS&&BUS.riding)&&!(window.TRAFFIC&&TRAFFIC.riding)&&!(window.PIGGY&&PIGGY.on); }catch(e){ return false; } };

/* ───────── 좌석 / 하차 ───────── */
var SEATS=[[0.28,0,0],[-0.28,0,0],[0,0.1,-0.4]];
ACT.seat=function(P,M3,D3,x,y,z,yaw,offs){ var S=offs||SEATS, s=Math.sin(yaw||0), c=Math.cos(yaw||0), W=[P,M3,D3];
  for(var i=0;i<3;i++){ var o=S[i], wx=x+o[0]*c+o[2]*s, wz=z-o[0]*s+o[2]*c; W[i].seat={x:wx,y:y+o[1],z:wz}; if(yaw&&!S.stand) { W[i].seat.h=yaw; if(o[3]) W[i].seat.s=o[3]; } W[i].px=wx; W[i].pz=wz; W[i].moving=false; } P.vx=ACT.vx; P.vz=ACT.vz; };
ACT.dismount=function(x,z){ var st=G3.state(), P=st.P, M3=st.M3, D3=st.D3, a=AC.landSpot(x,z,0.8,70); P.seat=M3.seat=D3.seat=null; window.CAM_Y=0; P.px=a[0]; P.pz=a[1]; P.vx=P.vz=0;
  var b=AC.landSpot(a[0]-0.9,a[1]-0.2,0.5,10); M3.px=b[0]; M3.pz=b[1]; var c=AC.landSpot(a[0]+0.8,a[1]-0.6,0.4,10); D3.px=c[0]; D3.pz=c[1]; P.moving=M3.moving=D3.moving=false; P.swim=false; try{ if(window.SWIM) SWIM.on=false; }catch(e){} return a; };
ACT.camY=function(y,P){ window.CAM_Y=Math.max(0,y-(window.GH?GH(P.px,P.pz):0)); };

/* ───────── HUD ───────── */
var hud=null, hudTx=null, hudSub=null, hudBar=null, warnEl=null, altBox=null, altCb=null, warnT=0, lastHud=0;
function mkHud(){ if(hud||!document.body) return;
  hud=document.createElement('div'); hud.id='axHud'; hud.style.cssText='position:fixed;width:max-content;box-sizing:border-box;word-break:keep-all;top:calc(env(safe-area-inset-top,0px) + 62px);left:50%;transform:translateX(-50%);z-index:60;background:rgba(20,30,50,.8);color:#fff;border-radius:16px;padding:6px 16px 8px;font:800 14px "Noto Sans KR",system-ui,sans-serif;text-align:center;display:none;pointer-events:none;min-width:150px;max-width:min(84vw,400px);line-height:1.35';
  hudTx=document.createElement('div'); hudSub=document.createElement('div'); hudSub.style.cssText='font-weight:600;font-size:12px;opacity:.9'; var tr=document.createElement('div'); tr.style.cssText='height:5px;border-radius:3px;background:rgba(255,255,255,.25);margin-top:4px;overflow:hidden'; hudBar=document.createElement('div'); hudBar.style.cssText='height:100%;width:0;background:#7ad0ff'; tr.appendChild(hudBar); hud.appendChild(hudTx); hud.appendChild(hudSub); hud.appendChild(tr); document.body.appendChild(hud);
  warnEl=document.createElement('div'); warnEl.id='axWarn'; warnEl.style.cssText='position:fixed;top:calc(env(safe-area-inset-top,0px) + 128px);left:50%;transform:translateX(-50%);z-index:61;background:rgba(220,50,50,.92);color:#fff;border-radius:14px;padding:6px 16px;font:900 15px "Noto Sans KR",system-ui,sans-serif;display:none;pointer-events:none;white-space:nowrap';
  document.body.appendChild(warnEl);
  altBox=document.createElement('div'); altBox.id='axAlt'; altBox.style.cssText='position:fixed;right:calc(env(safe-area-inset-right,0px) + 14px);bottom:calc(env(safe-area-inset-bottom,0px) + 26px);z-index:62;display:none;flex-direction:row;gap:12px';
  [['▲',1],['▼',-1]].forEach(function(q){ var b=document.createElement('button'); b.textContent=q[0]; b.style.cssText='width:58px;height:58px;border-radius:50%;border:2px solid #fff;background:rgba(40,60,90,.62);color:#fff;font:900 24px system-ui;touch-action:none'; b.dataset.d=q[1];
    function dn(e){ e.stopPropagation(); e.preventDefault(); if(altCb) altCb.dir=+b.dataset.d; b.style.background='#ff8a3a'; } function up(e){ e.stopPropagation(); if(altCb&&altCb.dir===+b.dataset.d) altCb.dir=0; b.style.background='rgba(40,60,90,.62)'; }
    b.addEventListener('pointerdown',dn); b.addEventListener('pointerup',up); b.addEventListener('pointercancel',up); b.addEventListener('pointerleave',up); b.addEventListener('touchstart',function(e){ e.stopPropagation(); },{passive:true}); altBox.appendChild(b); });
  document.body.appendChild(altBox); }
ACT.hud=function(title,sub,frac){ mkHud(); if(!hud) return; hud.style.display='block'; if(title!=null&&hudTx.textContent!==title) hudTx.textContent=title; if(sub!=null&&hudSub.textContent!==sub) hudSub.textContent=sub; if(frac!=null){ hudBar.style.width=Math.round(clamp(frac,0,1)*100)+'%'; hudBar.parentNode.style.display='block'; } else hudBar.parentNode.style.display='none'; lastHud=performance.now(); };
ACT.hudHide=function(){ if(hud) hud.style.display='none'; if(warnEl) warnEl.style.display='none'; if(altBox) altBox.style.display='none'; altCb=null; };
ACT.warn=function(t,sec){ mkHud(); if(!warnEl) return; warnEl.textContent=t; warnEl.style.display='block'; warnT=sec||1.4; };
/* 고도 버튼 표시: ACT.altUI(true,state) — state.dir 이 -1/0/1 로 갱신된다 */
ACT.altUI=function(on,st){ mkHud(); if(!altBox) return; altBox.style.display=on?'flex':'none'; altCb=on?st:null; if(st&&on) st.dir=0; };

/* ───────── 파티클 풀 ───────── */
var FX={N:260,sz:null,mesh:null,pos:null,col:null,vel:null,life:null,max:null,base:null,k:0,alive:0};
function mkFx(){ var g=new T.BufferGeometry(); FX.pos=new Float32Array(FX.N*3); FX.col=new Float32Array(FX.N*3); FX.vel=new Float32Array(FX.N*3); FX.life=new Float32Array(FX.N); FX.max=new Float32Array(FX.N); FX.base=new Float32Array(FX.N*3);
  for(var i=0;i<FX.N;i++) FX.pos[i*3+1]=-999; g.setAttribute('position',new T.BufferAttribute(FX.pos,3)); g.setAttribute('color',new T.BufferAttribute(FX.col,3)); FX.sz=new Float32Array(FX.N).fill(0.55); g.setAttribute('aSz',new T.BufferAttribute(FX.sz,1));
  var m=new T.PointsMaterial({map:G3.dot(),size:1,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,sizeAttenuation:true}); /* 알갱이마다 크기: 반짝이는 .55, 물방울은 잘게 */ m.onBeforeCompile=function(s){ s.vertexShader='attribute float aSz;\n'+s.vertexShader.replace('gl_PointSize = size;','gl_PointSize = size * aSz;'); }; FX.mesh=new T.Points(g,m); FX.mesh.frustumCulled=false; FX.mesh.name='act_fx'; FX.mesh.renderOrder=7; G3.scene.add(FX.mesh); }
ACT.emit=function(x,y,z,vx,vy,vz,life,rgb,sz){ if(!FX.mesh) return; var i=FX.k; FX.sz[i]=sz||0.55; FX.k=(FX.k+1)%FX.N; FX.pos[i*3]=x; FX.pos[i*3+1]=y; FX.pos[i*3+2]=z; FX.vel[i*3]=vx; FX.vel[i*3+1]=vy; FX.vel[i*3+2]=vz; FX.life[i]=life; FX.max[i]=life; FX.base[i*3]=rgb[0]; FX.base[i*3+1]=rgb[1]; FX.base[i*3+2]=rgb[2]; FX.alive=Math.max(FX.alive,1); };
ACT.burst=function(x,y,z,n,rgb,sp,sz){ sp=sp||3; for(var i=0;i<n;i++){ var a=Math.random()*PI*2, e=Math.random()*PI-PI/2; ACT.emit(x,y,z,Math.cos(a)*Math.cos(e)*sp,Math.sin(e)*sp+1.2,Math.sin(a)*Math.cos(e)*sp,0.7+Math.random()*0.6,rgb,sz&&sz*(0.6+Math.random()*0.8)); } };
function fxUpdate(dt){ if(!FX.mesh||!FX.alive) return; var any=0; for(var i=0;i<FX.N;i++){ var l=FX.life[i]; if(l<=0) continue; l-=dt; FX.life[i]=l; var o=i*3; if(l<=0){ FX.pos[o+1]=-999; FX.col[o]=FX.col[o+1]=FX.col[o+2]=0; continue; } any=1; FX.vel[o+1]-=(FX.sz[i]<0.4?8.5:2.2)*dt /* 물방울은 진짜 빠르기로 떨어진다 */; FX.pos[o]+=FX.vel[o]*dt; FX.pos[o+1]+=FX.vel[o+1]*dt; FX.pos[o+2]+=FX.vel[o+2]*dt; var f=l/FX.max[i]; FX.col[o]=FX.base[o]*f; FX.col[o+1]=FX.base[o+1]*f; FX.col[o+2]=FX.base[o+2]*f; }
  FX.mesh.geometry.attributes.position.needsUpdate=true; FX.mesh.geometry.attributes.color.needsUpdate=true; FX.mesh.geometry.attributes.aSz.needsUpdate=true; if(!any) FX.alive=0; }

/* ───────── 소리 (WebAudio 합성) ───────── */
var AX=null, NB=null, LOOPS={};
function ac(){ if(!AX){ try{ AX=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return null; } } if(AX.state==='suspended'){ try{ AX.resume(); }catch(e){} } return AX; }
function noiseBuf(){ if(NB) return NB; var a=ac(); if(!a) return null; NB=a.createBuffer(1,a.sampleRate*2,a.sampleRate); var d=NB.getChannelData(0); for(var i=0;i<d.length;i++) d[i]=Math.random()*2-1; return NB; }
function tone(f,d,type,v,delay,f2){ var a=ac(); if(!a) return; try{ var o=a.createOscillator(), g=a.createGain(), t=a.currentTime+(delay||0); o.type=type||'sine'; o.frequency.setValueAtTime(f,t); if(f2) o.frequency.exponentialRampToValueAtTime(f2,t+d); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v||0.07,t+0.015); g.gain.exponentialRampToValueAtTime(0.0001,t+d); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t+d+0.05); }catch(e){} }
function noiseHit(d,fc,v,type){ var a=ac(), nb=noiseBuf(); if(!a||!nb) return; try{ var s=a.createBufferSource(), f=a.createBiquadFilter(), g=a.createGain(), t=a.currentTime; s.buffer=nb; f.type=type||'lowpass'; f.frequency.value=fc; g.gain.setValueAtTime(v||0.12,t); g.gain.exponentialRampToValueAtTime(0.0001,t+d); s.connect(f); f.connect(g); g.connect(a.destination); s.start(t); s.stop(t+d+0.05); }catch(e){} }
ACT.sfx=function(k){ if(!AX) return;
  if(k==='ding'){ tone(880,0.22,'sine',0.08); tone(1320,0.3,'sine',0.06,0.09); }
  else if(k==='gate'){ tone(660,0.12,'triangle',0.08); tone(990,0.18,'triangle',0.07,0.07); }
  else if(k==='bump'){ tone(120,0.25,'sine',0.14,0,50); noiseHit(0.18,500,0.14); }
  else if(k==='warn'){ tone(520,0.12,'square',0.05); tone(520,0.12,'square',0.05,0.18); }
  else if(k==='splash'){ noiseHit(0.5,1800,0.14,'bandpass'); tone(300,0.3,'sine',0.05,0,120); }
  else if(k==='whoosh'){ noiseHit(0.7,900,0.1,'bandpass'); }
  else if(k==='bell'){ tone(1046,0.5,'sine',0.07); tone(1568,0.6,'sine',0.045,0.02); }
  else if(k==='fan'){ [523,659,784,1046,1318].forEach(function(f,i){ tone(f,0.28,'triangle',0.07,i*0.1); }); }
  else if(k==='fail'){ tone(330,0.25,'sawtooth',0.05); tone(247,0.4,'sawtooth',0.05,0.18); }
  else if(k==='click'){ tone(1200,0.05,'square',0.04); } };
/* 연속음: kind = wind | engine | rotor | water | hum.  ACT.loop(kind,level 0..1,pitch 0..1) */
function mkLoop(kind){ var a=ac(), nb=noiseBuf(); if(!a||!nb) return null; var L={kind:kind,nodes:[]}, out=a.createGain(); out.gain.value=0; out.connect(a.destination); L.out=out;
  function noiseSrc(type,fc,q){ var s=a.createBufferSource(), f=a.createBiquadFilter(); s.buffer=nb; s.loop=true; f.type=type; f.frequency.value=fc; if(q) f.Q.value=q; s.connect(f); s.start(); L.nodes.push(s); return f; }
  if(kind==='wind'){ L.f=noiseSrc('bandpass',600,0.8); L.f.connect(out); }
  else if(kind==='water'){ L.f=noiseSrc('lowpass',900,0.5); L.f.connect(out); }
  else if(kind==='engine'){ var o=a.createOscillator(); o.type='sawtooth'; o.frequency.value=55; var f=a.createBiquadFilter(); f.type='lowpass'; f.frequency.value=380; o.connect(f); f.connect(out); o.start(); L.nodes.push(o); L.o=o; L.f=f; var n2=noiseSrc('bandpass',1400,0.6); var g2=a.createGain(); g2.gain.value=0.35; n2.connect(g2); g2.connect(out); }
  else if(kind==='rotor'){ var n=noiseSrc('lowpass',700,0.7); var am=a.createGain(); am.gain.value=0.5; n.connect(am); am.connect(out); var lfo=a.createOscillator(); lfo.frequency.value=12; var lg=a.createGain(); lg.gain.value=0.5; lfo.connect(lg); lg.connect(am.gain); lfo.start(); L.nodes.push(lfo); L.o=lfo; L.f=n; }
  else if(kind==='hum'){ var o2=a.createOscillator(); o2.type='triangle'; o2.frequency.value=70; var f2=a.createBiquadFilter(); f2.type='lowpass'; f2.frequency.value=260; o2.connect(f2); f2.connect(out); o2.start(); L.nodes.push(o2); L.o=o2; L.f=f2; }
  return L; }
ACT.loop=function(kind,level,pitch){ var L=LOOPS[kind]; if(!L){ L=LOOPS[kind]=mkLoop(kind); } if(!L) return; var a=AX; if(!a) return; var t=a.currentTime; level=clamp(level,0,1); pitch=clamp(pitch||0,0,1); var vol={wind:0.22,water:0.2,engine:0.12,rotor:0.2,hum:0.1}[kind]||0.1;
  L.out.gain.setTargetAtTime(level*vol,t,0.12);
  if(kind==='wind'&&L.f) L.f.frequency.setTargetAtTime(380+pitch*1500,t,0.2); else if(kind==='water'&&L.f) L.f.frequency.setTargetAtTime(500+pitch*1500,t,0.2); else if(kind==='engine'){ L.o.frequency.setTargetAtTime(48+pitch*95,t,0.1); L.f.frequency.setTargetAtTime(300+pitch*900,t,0.1); } else if(kind==='rotor'){ L.o.frequency.setTargetAtTime(8+pitch*10,t,0.2); } else if(kind==='hum'&&L.o){ L.o.frequency.setTargetAtTime(60+pitch*60,t,0.2); } };
ACT.loopsOff=function(){ Object.keys(LOOPS).forEach(function(k){ var L=LOOPS[k]; if(!L) return; try{ L.out.gain.setTargetAtTime(0,AX.currentTime,0.05); }catch(e){} (function(L){ setTimeout(function(){ try{ L.nodes.forEach(function(n){ n.stop(); }); L.out.disconnect(); }catch(e){} },400); })(L); delete LOOPS[k]; }); };
ACT.audioPrime=function(){ ac(); noiseBuf(); };

/* ───────── 보상·결과 ───────── */
var X=function(){ return window.T2&&T2.ac&&T2.ac.api; };
function today(){ var d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
/* 하루 3판까지 전액, 이후 30% — 반복 노가다 방지 */
ACT.payRate=function(id){ var s=load(); if(s.day.d!==today()){ s.day={d:today(),n:{}}; } var n=s.day.n[id]||0; return n<3?1:0.3; };
ACT.finish=function(r){ /* r:{title,emoji,lines[],score,rank:'S|A|B|C',bells,best:{key,val,higher},medal,stamp,ok} */
  var d=ACT.cur; if(!d) return; var s=load(), id=d.id, pay=ACT.payRate(id); s.day.n[id]=(s.day.n[id]||0)+1; s.runs[id]=(s.runs[id]||0)+1;
  var bells=Math.round((r.bells||0)*pay), newBest=false;
  if(r.best){ var cur=s.best[id]&&s.best[id][r.best.key]; if(cur==null||(r.best.higher?r.best.val>cur:r.best.val<cur)){ if(r.ok!==false){ s.best[id]=s.best[id]||{}; s.best[id][r.best.key]=r.best.val; newBest=cur!=null; } } }
  var Xa=X(); if(bells>0&&Xa&&Xa.gain){ try{ Xa.gain(bells); }catch(e){} }
  var medal=false; if(r.medal&&Xa&&Xa.addBag&&pay>=1){ try{ Xa.addBag('act_medal',1); Xa.save&&Xa.save(); medal=true; }catch(e){} }
  var stamped=false; if(r.ok!==false&&d.stamp){ try{ stamped=T2.stamp(d.stamp[0]); }catch(e){} }
  persist(); ACT.end(); ACT.sfx2(r.ok===false?'fail':'fan');
  var lines=(r.lines||[]).slice(); if(bells>0) lines.push('🪙 벨 +'+bells+(pay<1?' (오늘 많이 탔어요 · 30%)':'')); if(medal) lines.push('🏅 액티비티 메달 획득!'); if(stamped) lines.push('🎫 새 도장: '+d.stamp[1]+' '+d.stamp[2]); if(newBest) lines.push('🏆 최고 기록 갱신!');
  setTimeout(function(){ showResult(d,r,lines); },350); };
ACT.sfx2=function(k){ var c=ACT.cur; ACT.cur=ACT.cur||{}; ACT.sfx(k); ACT.cur=c; };
function showResult(d,r,lines){ if(T2.anyModal()) return; var t=(r.emoji||d.emoji)+' '+(r.title||d.name);
  T2.modal(t,function(el,api){ var h=document.createElement('div'); h.style.cssText='text-align:center;font-family:inherit'; var big=document.createElement('div'); big.style.cssText='font-size:54px;line-height:1.1'; big.textContent=r.rank?r.rank:(r.ok===false?'😵':'🎉'); if(r.rank){ big.style.cssText+='font-weight:900;color:'+({S:'#e8a000',A:'#4a9a4a',B:'#4a8ad0',C:'#8a8a96'}[r.rank]||'#555'); } h.appendChild(big);
    if(r.score!=null){ var sc=document.createElement('div'); sc.style.cssText='font-size:22px;font-weight:900;margin:4px 0'; sc.textContent=r.scoreText||(r.score+'점'); h.appendChild(sc); }
    lines.forEach(function(l){ var p=document.createElement('div'); p.style.cssText='font-size:15px;margin:5px 0;font-weight:700'; p.textContent=l; h.appendChild(p); });
    var b=document.createElement('button'); b.className='t2btn g'; b.style.minHeight='46px'; b.textContent='확인'; b.onclick=api.close; h.appendChild(b); el.appendChild(h); }); }
ACT.result=showResult;

/* ───────── 탑승 수명주기 ───────── */
/* 날씨: 뇌우·안개·큰비에는 하늘을 못 날고, 뇌우에는 배도 쉰다(경비행기·크루즈와 같은 규칙) */
ACT.wxStop=function(d){ var W=window.WEATHER; if(!W||!d) return null; var air=d.kind==='air'&&!W.canFly(), sea=d.kind==='sea'&&!W.canSail(), zip=(d.id==='zipline'||d.id==='ferris')&&W.target==='storm'; return air||sea||zip?({rain:'🌧️ 비',storm:'⛈️ 뇌우',fog:'🌫️ 안개',snow:'🌨️ 눈'})[W.target]||'날씨':null; };
ACT.start=function(id,arg){ var d=ACT.defs[id]; if(!d||!ACT.canStart()) return false; var bad=ACT.wxStop(d); if(bad){ T2.toast(bad+' 때문에 지금은 쉬어요: '+d.emoji+' '+d.name+'. 개면 다시 와 주세요 (📒 수첩의 날씨에서 바꿀 수도 있어요)'); return false; } var st=G3.state();
  try{ joy.active=false; joy.dx=joy.dy=0; }catch(e){}
  ACT.audioPrime(); ACT.vx=ACT.vz=0; ACT._t=0; ACT.cur=d; ACT.riding=true; ACT._ended=false; st.P.vx=st.P.vz=0; st.P.moving=st.M3.moving=st.D3.moving=false;
  var ok=true; try{ ok=d.start(st.P,st.M3,st.D3,arg)!==false; }catch(e){ console.warn('[ACT] start',id,e); ok=false; }
  if(!ok){ ACT.riding=false; ACT.cur=null; ACT.hudHide(); ACT.loopsOff(); try{ setCarUI(); }catch(e){} return false; }
  try{ if(window.GFX&&GFX.hideClouds) GFX.hideClouds('act',true); }catch(e){}   // 탑승 즉시 구름 숨김(폴링을 기다리지 않음)
  try{ setCarUI(); }catch(e){} try{ popBubble(d.emoji,'hero'); }catch(e){} return true; };
ACT.drive=function(dt,joy,P,M3,D3){ var d=ACT.cur; if(!d||!ACT.riding) return; if(dt>0.1) dt=0.1; ACT._t+=dt; if(warnT>0){ warnT-=dt; if(warnT<=0&&warnEl) warnEl.style.display='none'; }
  try{ d.step(dt,joy,P,M3,D3); }catch(e){ console.warn('[ACT] step',d.id,e); ACT.abort(); } };
/* 정상 종료/중단 공통 정리 (결과 화면은 ACT.finish 가 띄운다) */
ACT.end=function(){ var d=ACT.cur; if(!d||ACT._ended) return; ACT._ended=true; ACT.riding=false; try{ if(window.GFX&&GFX.hideClouds) GFX.hideClouds('act',false); }catch(e){} ACT.vx=ACT.vz=0; var st=G3.state(); st.P.seat=st.M3.seat=st.D3.seat=null; window.CAM_Y=0; ACT.hudHide(); ACT.loopsOff(); try{ if(d.cleanup) d.cleanup(); }catch(e){}
  ACT.cur=null; try{ setCarUI(); }catch(e){} };
ACT.abort=function(){ var d=ACT.cur; if(!d) return; var st=G3.state(), x=st.P.px, z=st.P.pz; var ex=(d.exit&&d.exit())||[x,z]; ACT.end(); ACT.dismount(ex[0],ex[1]); toast('체험을 마쳤어요'); };
/* '내리기' 버튼 */
ACT.leave=function(){ var d=ACT.cur; if(!d||!ACT.riding) return; try{ if(d.leave){ d.leave(); return; } }catch(e){} ACT.abort(); };
ACT.btnText=function(){ var d=ACT.cur; return (d&&d.btn)||'⬇ 내리기'; };

/* ───────── 등록·초기화 ───────── */
ACT.define=function(d){ ACT.defs[d.id]=d; ACT.order.push(d.id); if(d.stamp){ try{ var has=false; T2.STAMPS.forEach(function(s){ if(s[0]===d.stamp[0]) has=true; }); if(!has) T2.STAMPS.push(d.stamp); }catch(e){} } return d; };
try{ if(window.T2&&T2.cz&&T2.cz.defItem) T2.cz.defItem('act_medal','액티비티 메달','🏅',300,'misc'); }catch(e){}
function initAll(){ var G=ACT.G; ACT.order.forEach(function(id){ var d=ACT.defs[id]; if(d.init){ try{ d.init(G); }catch(e){ console.warn('[ACT] init',id,e); } } }); ACT.ready=true; setTimeout(function(){ try{ AC.ensure(); }catch(e){} },1500); }
G3.register('act_core',{
  build:function(G){ ACT.G=G; mkFx();
    // 월드가 모두 지어진 뒤(이 모듈은 마지막에 로드됨) 물 지도를 청크로 만들고 각 체험 자리를 잡는다
    setTimeout(function(){ AC.initWater(function(){ initAll(); }); },400); },
  update:function(dt,G){ if(!ACT.ready) return; if(ACT.riding){ if(performance.now()-lastHud>2500&&hud) hud.style.display='none'; }
    fxUpdate(dt);
    var st=G.state(); if(st.MODE!=='hub'){ if(ACT.riding) ACT.abort(); return; }
    for(var i=0;i<ACT.order.length;i++){ var d=ACT.defs[ACT.order[i]]; if(d&&d.idle){ try{ d.idle(dt,G); }catch(e){} } } }
});
})();
