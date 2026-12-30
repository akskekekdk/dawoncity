/* fpv.js — 👁️ 1인칭 시점: 차·오토바이·킥보드·자전거·배·하늘 탈것·택시·버스를 '내가 직접 타고 있는' 눈높이로 그린다.
 *  - engine.js 가 매 프레임 FPV.frame(renderer,scene,camera,dt) 를 부른다(FPV.on 일 때만). 월드를 운전석 카메라로 그린 뒤,
 *    운전대·계기판·내비·거울·핸들바(콕핏)를 별도 씬으로 덧그린다. 콕핏 모델은 js/fpv_kit.js 의 FPVKIT 이 만든다.
 *  - index.html updateHub3 는 조이스틱을 FPV.joy(joy) 로 바꿔 쓴다: 좌우=운전대, 위=가속, 아래=브레이크/후진(화면 기준 = 진행 방향 기준).
 *  - 하늘 돔: 시간대 색 + 구름 + 해/별 + '실제 지형에서 뽑은' 먼 산 능선/바다 수평선(움직이면 다시 계산).
 *  - 저장: localStorage fpv_v1 {on}. 버튼으로 언제든 3인칭으로 돌아갈 수 있다.
 */
(function(){
'use strict';
if(!window.THREE||!window.G3) return;
var T=window.THREE, PI=Math.PI;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); } function wrap(a){ while(a>PI)a-=PI*2; while(a<-PI)a+=PI*2; return a; }
function GHf(x,z){ var h=window.GH?GH(x,z):0; return isFinite(h)?h:0; }
var sv={on:true}; try{ var o0=JSON.parse(localStorage.getItem('fpv_v1')||'null'); if(o0&&typeof o0==='object') sv.on=o0.on!==false; }catch(e){}
function persist(){ try{ localStorage.setItem('fpv_v1',JSON.stringify({schemaVersion:1,on:sv.on})); }catch(e){} }

/* ── 탈것별 시점: eye=눈높이(좌석/지면 기준), horizon=지평선 화면 위치(-1~1), ctl=조작 방식 ──
 *  ctl: 'drive'(차·이륜차 물리), 'chase'(진행 방향을 따라가는 배·글라이더), 'free'(열기구·헬기: 앞뒤 이동 + 좌우 회전), 'pass'(승객: 끌어서 둘러보기) */
var K={
 car:{kit:'car',eye:1.12,side:.16,fwd:.12,hz:.42,hzp:.24,ctl:'drive',turn:1.25,wb:1.5},
 busdrv:{kit:'bus',eye:1.72,side:.34,fwd:1.55,hz:.42,hzp:.24,ctl:'drive',turn:.95,wb:2.7},
 drone:{kit:'none',seat:0,hz:.0,hzp:.0,ctl:'free',turn:1.05,air:1},
 moto:{kit:'moto',eye:1.42,fwd:-.05,hz:.34,hzp:.2,ctl:'drive',turn:1.55,wb:1.15,lean:.5},
 scooter:{kit:'scooter',eye:1.42,fwd:-.1,hz:.34,hzp:.2,ctl:'drive',turn:1.7,wb:1,lean:.25},
 bike:{kit:'bike',eye:1.4,fwd:-.2,hz:.34,hzp:.2,ctl:'drive',turn:1.6,wb:1,lean:.32},
 tbike:{kit:'bike',eye:1.4,fwd:-.1,hz:.34,hzp:.2,ctl:'chase',turn:1.5,lean:.3},
 tkick:{kit:'scooter',eye:1.42,fwd:-.1,hz:.34,hzp:.2,ctl:'chase',turn:1.6,lean:.22},
 boat:{kit:'boat',seat:.95,hz:.3,hzp:.18,ctl:'chase',turn:.9,lean:-.1,sea:1},
 jetski:{kit:'jet',seat:.75,hz:.34,hzp:.2,ctl:'chase',turn:1.35,lean:.3,sea:1},
 kayak:{kit:'kayak',seat:.62,hz:.3,hzp:.2,ctl:'chase',turn:1.1,sea:1},
 yacht:{kit:'yacht',seat:.95,hz:.28,hzp:.18,ctl:'chase',turn:.8,sea:1},
 watertaxi:{kit:'boat',seat:1.0,hz:.3,hzp:.18,ctl:'pass',sea:1},
 cruise2:{kit:'deck',seat:1.0,hz:.22,hzp:.14,ctl:'pass',sea:1},
 balloon:{kit:'basket',seat:.9,hz:.36,hzp:.26,ctl:'free',turn:.75,air:1},
 heli:{kit:'heli',seat:.6,hz:.36,hzp:.26,ctl:'free',turn:1.0,air:1},
 paraglide:{kit:'para',seat:.75,hz:.34,hzp:.26,ctl:'chase',turn:.9,lean:.45,air:1},
 hangglide:{kit:'hang',seat:.35,hz:.36,hzp:.28,ctl:'chase',turn:1.05,lean:.5,air:1},
 zipline:{kit:'zip',seat:.7,hz:.3,hzp:.22,ctl:'slide',air:1},
 monorail:{kit:'cab',seat:.95,hz:.14,hzp:.08,ctl:'pass',air:1},
 ferris:{kit:'window',seat:.8,hz:.3,hzp:.22,ctl:'pass',air:1},
 luge:{kit:'luge',seat:.72,hz:.34,hzp:.22,ctl:'pass'},
 swan:{kit:'swan',seat:.8,hz:.26,hzp:.16,ctl:'pass',sea:1},
 zip:{kit:'zip',seat:.75,hz:.3,hzp:.22,ctl:'pass',air:1},
 bikeRide:{kit:'bike',seat:.8,hz:.34,hzp:.2,ctl:'pass',lean:.3},
 plane:{kit:'plane',seat:.9,hz:.10,hzp:.06,ctl:'pass',air:1},
 train:{kit:'cab',seat:1.0,hz:.14,hzp:.08,ctl:'pass'},
 deck:{kit:'deck',seat:1.0,hz:.22,hzp:.14,ctl:'pass',sea:1},
 busRide:{kit:'bus',seat:1.15,hz:.32,hzp:.2,ctl:'pass'},
 taxi:{kit:'taxi',eye:1.12,hz:.38,hzp:.22,ctl:'pass'},
 bus:{kit:'bus',seat:1.15,hz:.32,hzp:.2,ctl:'pass'},
 cable:{kit:'window',seat:.75,hz:.32,hzp:.24,ctl:'pass',air:1}
};
var RK={luge:'luge',swan:'swan',train:'train',cruise:'deck',bigoCruise:'deck',plane:'plane',bus:'busRide',bike:'bikeRide',zip:'zip'};
var ACTS={jetski:['sea','JS'],kayak:['sea','KY'],yacht:['sea','YT'],watertaxi:['sea','WT'],paraglide:['air','PG'],hangglide:['air','HG'],heli:['air','HC'],drone:['drone','DN'],cruise2:['track','CR']};

var FPV=window.FPV={on:false,kind:null,h:0,pitch:0,roll:0,speed:0,steer:0,steerIn:0,thr:0,brk:0,gas:0,brakeBtn:0,look:{y:0,p:0,t:0},K:K,wide:false};
var st={h:0,y:0,x:0,z:0,px:0,pz:0,pit:0,rol:0,init:false,vh:0,shake:0,acc:0,ps:0,lat:0,wob:0};

/* 지금 무엇을 타고 있나 → {k,h?,hide:[mesh]} */
function detect(){
  try{ if(engine3d.mode()!=='hub') return null; }catch(e){ return null; }
  var w=window;
  if(w.TAXI&&TAXI.active){ var P0=G3.state().P; if(!P0.seat) return null; return {k:'taxi',hide:[G3.scene.getObjectByName('taxi')]}; }
  if(w.BUS&&BUS.riding){ var b=BUS.cur&&BUS.cur(); return {k:'bus',h:b?b.h:null,v:b?b.v:null,hide:b&&b.m?[b.m.root]:null}; }
  if(w.ACT&&ACT.riding&&ACT.cur){ var id=ACT.cur.id; if(!K[id]) return null; var m=ACTS[id], o=m&&ACT.dbg&&ACT.dbg[m[0]]&&ACT.dbg[m[0]][m[1]]; if(id==='balloon') return {k:id,hide:null}; if(id==='monorail') return {k:id,h:null,hide:ACT.dbg.track&&ACT.dbg.track.MR.car?[ACT.dbg.track.MR.car]:null};
    return {k:id,h:o&&o.S&&isFinite(o.S.h)?o.S.h:null,hide:o&&o.model&&K[id].kit!=='deck'?[o.model]:null,roll:o&&o.S?o.S.roll:0,pitch:o&&o.S?o.S.pitch:0}; }
  if(w.TRAFFIC&&TRAFFIC.riding&&TRAFFIC.cur){ var v=TRAFFIC.cur; return {k:v.type==='bike'?'tbike':'tkick',h:v.h,v:v.speed,hide:[v.mesh.g]}; }
  if(w.RIDE&&RIDE.riding&&RIDE.cur){ var r=RK[RIDE.cur.id]; if(!r) return null; var lp=RIDE.lastPose||{}, ve=RIDE.VEH&&RIDE.VEH[RIDE.cur.id]; return {k:r,h:isFinite(lp.h)&&RIDE.cur.id!=='train'?lp.h:null,hide:ve&&K[r].kit!=='deck'?[ve]:null}; }
  if(w.CABLE&&CABLE.riding) return {k:'cable',h:null,hide:null};
  if(w.BALLOON&&BALLOON.riding) return {k:'balloon',hide:null};
  if(w.BOAT&&BOAT.riding) return {k:'boat',h:BOAT.h,v:BOAT.speed,hide:BOAT.mesh?[BOAT.mesh]:null,roll:BOAT.roll};
  if(w.CAR&&CAR.driving) return {k:CAR.kind||'car',h:CAR.h,v:CAR.speed,hide:[CAR.root||(window.G3.scene.getObjectByName('car'))]};
  return null; }

/* ── 조작: 화면 기준 입력 → 각 탈것이 읽는 월드 기준 조이스틱 ── */
var J={active:false,dx:0,dy:0,fpv:true};
FPV.joy=function(joy){
  var d=detect(); if(!d||!sv.on||!K[d.k]){ return joy; }
  var c=K[d.k], dx=joy.active?joy.dx:0, dy=joy.active?joy.dy:0;
  if(FPV.key){ if(FPV.key.l) dx=-1; if(FPV.key.r) dx=1; if(FPV.key.u) dy=-1; if(FPV.key.d) dy=1; }
  var ax=Math.abs(dx), si=ax<.06?0:Math.sign(dx)*Math.pow((ax-.06)/.94,1.35);
  var gas=Math.max(clamp((-dy-.1)*1.35,0,1),FPV.gas), brk=Math.max(clamp((dy-.22)*1.4,0,1),FPV.brakeBtn);
  FPV.steerIn=si; FPV.thr=gas; FPV.brk=brk; J.raw=joy;
  if(c.ctl==='drive'){ J.active=gas>0||brk>0||ax>.06; J.dx=dx; J.dy=dy; J.phys=1; return J; }
  J.phys=0;
  var h=d.h!=null?d.h:st.h, dt=FPV._dt||.033;
  if(c.ctl==='chase'){ var turnOnly=c.air; var w=-si*c.turn*(turnOnly?1:Math.min(1,.25+Math.abs(FPV.speed)/2.2)); var off=w*dt; var mag=turnOnly?(ax>.06?1:0):gas;
    if(!turnOnly&&gas<.12&&ax>.06&&FPV.speed>.4) mag=.13;
    var a=h+off; J.active=mag>0; J.dx=-Math.sin(a)*mag; J.dy=-Math.cos(a)*mag; return J; }
  if(c.ctl==='free'){ st.fh=wrap((st.fh==null?st.h:st.fh)-si*c.turn*dt); var m2=gas-brk*.7; J.active=Math.abs(m2)>.05; J.dx=-Math.sin(st.fh)*m2; J.dy=-Math.cos(st.fh)*m2; return J; }
  if(c.ctl==='slide'){ var rx=-Math.cos(st.h), rz=Math.sin(st.h); J.active=ax>.06; J.dx=-rx*dx; J.dy=-rz*dx; return J; }
  return joy; };

/* 차·이륜차 물리(1인칭일 때 CAR.drive / 오토바이 drive 가 부른다). V.h·V.speed 를 갱신하고 {dh,thr} 를 돌려준다. */
FPV.phys=function(V,dt,maxV,acc){
  var c=K[V.kind||'car']||K.car, gas=FPV.thr, brk=FPV.brk, v=V.speed, slope=0;
  var fx=Math.sin(V.h), fz=Math.cos(V.h); slope=(GHf(V.x+fx*.8,V.z+fz*.8)-GHf(V.x-fx*.8,V.z-fz*.8))/1.6;
  if(brk>0){ if(v>.15) v=Math.max(0,v-(5+4*brk)*dt); else { V._rv=(V._rv||0)+dt; if(V._rv>.25||v<0) v=Math.max(-maxV*.32,v-2.2*brk*dt); } }
  else { V._rv=0;
    if(gas>0){ var tgt=maxV*gas; if(v<0) v=Math.min(0,v+7*dt); else if(v<tgt) v+=Math.min(tgt-v,(acc||(2.2+maxV*.32))*(1-.55*v/Math.max(maxV,.1))*(window.CAR_SHIFT>0&&(V.kind||'car')==='car'?.3:1)*dt) /* 변속하는 순간 힘이 잠깐 빠진다 */; else v-=Math.min(v-tgt,1.6*dt); }
    else { var dr=(.9+Math.abs(v)*.16)*dt; v=v>0?Math.max(0,v-dr):Math.min(0,v+dr*2); } }
  if(Math.abs(v)>.3) v-=clamp(slope,-.5,.5)*1.6*dt; if(window.DRIVE) v=DRIVE.ease(V,V.speed,v,dt);
  st.s0=(st.s0||0)+(FPV.steerIn-(st.s0||0))*(1-Math.exp(-dt*11)); st.sm=(st.sm||0)+(st.s0-(st.sm||0))*(1-Math.exp(-dt*11));
  // 저속에서는 회전 반경(축거)으로, 고속에서는 최대 요레이트로 제한 — 실제 차처럼 멈춘 채로는 돌지 않는다
  var yaw=st.sm*Math.sign(v||1)*Math.min(Math.abs(v)*.78/c.wb*1.05,c.turn*(1-.28*Math.min(1,Math.abs(v)/9)));
  V.h=wrap(V.h-yaw*dt); V.speed=v; FPV.yaw=yaw;
  return {dh:-st.sm*.5*Math.min(1,Math.abs(v)/2),thr:gas>0||brk>0}; };

/* ── 하늘 돔 + 지형에서 뽑은 먼 능선 ── */
var sky=null, SU=null, rTex=null, rCur=null, rTgt=null, rAt={x:1e9,z:1e9,job:-1}, NAZ=192;
function mkSky(){
  rCur=new Float32Array(NAZ*4); rTgt=new Float32Array(NAZ*4); var by=new Uint8Array(NAZ*4); rTex=new T.DataTexture(by,NAZ,1,T.RGBAFormat); rTex.wrapS=T.RepeatWrapping; rTex.magFilter=rTex.minFilter=T.LinearFilter; rTex.generateMipmaps=false;
  SU={fogC:{value:new T.Color()},zen:{value:new T.Color()},rid:{value:rTex},na:{value:0},sunD:{value:new T.Vector3(0,1,0)},sunC:{value:new T.Color()},t:{value:0},cl:{value:.55},glow:{value:0},rain:{value:0}};
  var m=new T.ShaderMaterial({uniforms:SU,side:T.BackSide,depthWrite:false,depthTest:false,fog:false,
    vertexShader:'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:[
    'varying vec3 vD; uniform vec3 fogC,zen,sunD,sunC; uniform sampler2D rid; uniform float na,t,cl,glow,rain;',
    'float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }',
    'float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }',
    'float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n2(p); p=p*2.03+vec2(11.3,7.1); a*=.5; } return s; }',
    'void main(){ vec3 d=normalize(vD); float e=d.y; float az=atan(d.x,d.z)*0.15915494+0.5;',
    ' float k=clamp(e*2.2,0.,1.); vec3 c=mix(fogC,zen,pow(k,.62));',
    ' float sd=max(dot(d,sunD),0.); c+=sunC*(pow(sd,900.)*1.6*(1.-na)+pow(sd,22.)*.22*(1.-na*.8)+pow(sd,5.)*glow*.35);',
    ' if(e>0.015){ vec2 q=d.xz/(e+.12); float f=fb(q*1.15+vec2(t*.006,t*.002)); float f2=fb(q*1.15+vec2(t*.006,t*.002)+sunD.xz*.18); float m=smoothstep(1.-cl,1.-cl+.28,f)*smoothstep(.015,.16,e); vec3 lit=mix(vec3(1.0,.99,.97),fogC*1.05,.25)+sunC*glow*.25; vec3 sh=mix(fogC,vec3(.62,.68,.78),.55); vec3 cc=mix(lit,sh,clamp((f2-f)*3.+.45+rain*.4,0.,1.)); cc=mix(cc,zen*1.5+vec3(.03),na*.88); c=mix(c,cc,m*.88); }',
    ' if(na>.3&&e>.05){ vec2 sp=vec2(az*420.,e*190.); vec2 g=floor(sp); float s=h1(g); float tw=.6+.4*sin(t*2.+s*60.); c+=vec3(step(.985,s)*smoothstep(.42,.0,length(fract(sp)-.5))*tw*(na-.3)*1.3*(1.-rain)); }',
    ' vec4 r=texture2D(rid,vec2(az,.5)); float j=(n2(vec2(az*900.,1.))-.5)*.0045+(n2(vec2(az*260.,4.))-.5)*.009; float sea=r.a;',
    ' vec3 fo=mix(vec3(.30,.42,.36),vec3(.05,.07,.13),na), fa=mix(vec3(.44,.56,.70),vec3(.07,.09,.18),na);',
    ' float h3=r.b*.5+j*.4, h2=r.g*.5+j*.8, h1r=r.r*.5+j*1.3;',
    ' float aa=.0018; float tx=n2(vec2(az*520.,e*170.))*.10;',
    ' if(r.b>.004) c=mix(c,mix(fogC,fa,.40),smoothstep(h3+aa,h3-aa,e));',
    ' if(r.g>.004) c=mix(c,mix(fogC,mix(fa,fo,.5),.52)+(tx-.05)*.5,smoothstep(h2+aa,h2-aa,e));',
    ' if(r.r>.004) c=mix(c,mix(mix(fogC,fo,.62),fogC,smoothstep(h1r,0.,e)*.35)+(tx-.05),smoothstep(h1r+aa,h1r-aa,e));',
    ' if(e<.004){ vec3 sc=mix(vec3(.36,.58,.72),vec3(.05,.08,.17),na); vec3 gr=mix(fogC,fo,.18); c=mix(c,mix(gr,mix(fogC,sc,.6),sea),smoothstep(.004,-.004,e)); }',
    ' gl_FragColor=vec4(c,1.0);','}'].join('\n')});
  sky=new T.Mesh(new T.SphereGeometry(100,40,24),m); sky.name='fpv_sky'; sky.renderOrder=-1000; sky.frustumCulled=false; sky.visible=false; G3.scene.add(sky); }
function hash(i){ var x=Math.sin(i*127.1+311.7)*43758.5453; return x-Math.floor(x); }
function ns(a,f,s){ var x=(a+PI)/(2*PI)*f, i=Math.floor(x), u=x-i; u=u*u*(3-2*u); return hash(((i%f)+f)%f+s)*(1-u)+hash((((i+1)%f)+f)%f+s)*u; }
/* 한 프레임에 조금씩: 방위마다 실제 지형 높이를 훑어 능선 고도각을 얻는다. 바다/강이면 수평선으로 열린다. */
function ridgeStep(eye){ if(!SU) return;
  if(rAt.job<0){ if(Math.hypot(st.x-rAt.x,st.z-rAt.z)<45) { for(var q=0;q<NAZ*4;q++) rCur[q]+=(rTgt[q]-rCur[q])*.05; paintR(); return; } rAt.x=st.x; rAt.z=st.z; rAt.y=eye; rAt.job=0; }
  var TW=G3.state().TOWN, end=Math.min(NAZ,rAt.job+10);
  for(var i=rAt.job;i<end;i++){ var a=(i+.5)/NAZ*2*PI-PI, sx=Math.sin(a), cz=Math.cos(a), near=0, mid=0, wet=0, n=0;
    for(var d=130;d<=620;d+=d<300?22:45){ var x=rAt.x+sx*d, z=rAt.z+cz*d, out=x<TW.minX-12||x>TW.maxX+12||z<TW.minZ-12||z>TW.maxZ+12; n++; if(out){ wet+=.35; continue; }
      var g=GHf(x,z); try{ if(window.COL&&COL.inWater(x,z)) wet++; }catch(e){} var el=(g-rAt.y)/d; if(d<300) near=Math.max(near,el); else mid=Math.max(mid,el); }
    var w=clamp((wet/n-.28)*2.4,0,1), k=i*4;
    // 실제 지형 능선(과장 1.5배) + 이 고장 어디서나 보이는 먼 산줄기(바다 쪽은 낮아진다)
    var far=(.050+.075*ns(a,7,3)+.045*ns(a,17,40)+.018*ns(a,41,90))*(1-w*.72), md=(.022+.060*ns(a,9,140)+.028*ns(a,23,200))*(1-w*.92), nr=(.010+.022*ns(a,13,300)+.014*ns(a,37,330))*(1-w);
    rTgt[k]=clamp(Math.max(nr,near*1.25)/.5,0,1); rTgt[k+1]=clamp(Math.max(md,mid*1.7)/.5,0,1); rTgt[k+2]=clamp(far/.5,0,1); rTgt[k+3]=w; }
  rAt.job=end>=NAZ?-1:end; if(rAt.job<0){ var cp=rTgt.slice(); for(i=0;i<NAZ;i++) for(var ch=0;ch<4;ch++){ var s0=0; for(var b0=-4;b0<=4;b0++) s0+=cp[((i+b0+NAZ)%NAZ)*4+ch]*(5-Math.abs(b0)); rTgt[i*4+ch]=s0/25; } } if(rAt.job<0&&!rAt.ok){ rAt.ok=1; rCur.set(rTgt); paintR(); } }
function paintR(){ var b=rTex.image.data; for(var i=0;i<NAZ*4;i++) b[i]=clamp(rCur[i]*255,0,255)|0; rTex.needsUpdate=true; }
var zD=new T.Color(0x4f93d8), zN=new T.Color(0x070c22), zG=new T.Color(0x6a78b8), zR=new T.Color(0x8b99a8);
function skyUpdate(cam,dt){ var na=G3.night(), S=window.SKYTOD||{g:0}, W=window.WEATHER, k=W?W.kind:'clear', dull=k==='rain'||k==='storm'||k==='snow'||k==='fog'?1:0;
  sky.position.copy(cam.position); SU.fogC.value.copy(G3.scene.fog.color); SU.zen.value.copy(zD).lerp(zG,S.g*.6).lerp(zR,dull*.8).lerp(zN,na); SU.na.value=na; SU.t.value+=dt; SU.rain.value=dull; RU.uRr.value+=((k==='rain'||k==='storm'?1:0)-RU.uRr.value)*Math.min(1,dt); SU.cl.value+=((dull?.85:k==='cloudy'?.68:.5)-SU.cl.value)*Math.min(1,dt); SU.glow.value=S.g*(1-dull);
  var L=G3.lights.sun; SU.sunD.value.copy(L.position).normalize(); SU.sunC.value.copy(L.color).multiplyScalar(dull?.15:1); }

/* ── 물: 1인칭 눈높이에서 물결·하늘 반사·햇빛 반짝임(3인칭에서는 uW=0 이라 그대로) ── */
var WU={uW:{value:0},uWt:{value:0},uWs:{value:new T.Color()},uWz:{value:new T.Color()},uWd:{value:new T.Vector3(0,1,0)},uWc:{value:new T.Color()}}, WM=[];
function wetMat(m){ if(m._fw||!m.isMeshStandardMaterial) return; m._fw=1; WM.push(m); var pv=m.onBeforeCompile, pk=String(pv)+(m.customProgramCacheKey?m.customProgramCacheKey():'');
  m.onBeforeCompile=function(sh,r){ if(pv) pv.call(m,sh,r); for(var k in WU) sh.uniforms[k]=WU[k];
    sh.vertexShader='varying vec3 vFW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vec4 fwp=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\n fwp=instanceMatrix*fwp;\n#endif\n vFW=(modelMatrix*fwp).xyz;');
    sh.fragmentShader='varying vec3 vFW; uniform float uW,uWt; uniform vec3 uWs,uWz,uWd,uWc;\nfloat fwh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }\nfloat fwn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(fwh(i),fwh(i+vec2(1,0)),f.x),mix(fwh(i+vec2(0,1)),fwh(i+vec2(1,1)),f.x),f.y); }\nfloat fwv(vec2 p){ return fwn(p*.42+vec2(uWt*.22,uWt*.13))*.55+fwn(p*1.1-vec2(uWt*.35,-uWt*.18))*.30+fwn(p*2.9+vec2(uWt*.6,uWt*.4))*.15; }\n'+sh.fragmentShader.replace('#include <encodings_fragment>','#include <encodings_fragment>\n if(uW>0.0){ vec3 V=vFW-cameraPosition; float D=length(V); V/=D; float A=1.0/(1.0+D*.035); vec2 q=vFW.xz; float e0=fwv(q),ex=fwv(q+vec2(.12,0.)),ez=fwv(q+vec2(0.,.12)); vec3 N=normalize(vec3((e0-ex)*2.6*A,1.0,(e0-ez)*2.6*A)); vec3 Rf=reflect(V,N); Rf.y=abs(Rf.y); float F=.06+.94*pow(1.0-max(dot(-V,N),0.0),4.0); vec3 sk=mix(uWs,uWz,pow(clamp(Rf.y*1.7,0.,1.),.6)); vec3 dp=gl_FragColor.rgb*vec3(.30,.50,.62)*(.82+.36*e0); vec3 w=mix(dp,sk,clamp(F,0.,.92)); w+=uWc*pow(max(dot(Rf,uWd),0.),220.)*1.4*A; w+=vec3(.10)*smoothstep(.66,.80,e0)*A; gl_FragColor.rgb=mix(gl_FragColor.rgb,w,uW); }'); };
  m.customProgramCacheKey=function(){ return 'fw'+pk; }; m.needsUpdate=true; }
/* ── 도로: 1인칭에서 진한 아스팔트 + 노면 알갱이·바퀴 자국·땜질 자국, 비 오면 젖은 반사(3인칭은 그대로) ── */
var RU={uW:WU.uW,uWs:WU.uWs,uWz:WU.uWz,uRr:{value:0}}, RHX={5790563:1,6119528:1,4080201:1};
function roadMat(m){ if(m._fw||!m.isMeshStandardMaterial) return; m._fw=1; var pv=m.onBeforeCompile, pk=String(pv)+(m.customProgramCacheKey?m.customProgramCacheKey():'');
  m.onBeforeCompile=function(sh,r){ if(pv) pv.call(m,sh,r); for(var k in RU) sh.uniforms[k]=RU[k];
    sh.vertexShader='varying vec3 vFW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vFW=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader='varying vec3 vFW; uniform float uW,uRr; uniform vec3 uWs,uWz;\nfloat frh(vec2 p){ vec3 k=fract(vec3(p.xyx)*.1031); k+=dot(k,k.yzx+33.33); return fract((k.x+k.y)*k.z); }\nfloat frn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(frh(i),frh(i+vec2(1,0)),f.x),mix(frh(i+vec2(0,1)),frh(i+vec2(1,1)),f.x),f.y); }\n'+sh.fragmentShader.replace('#include <encodings_fragment>','#include <encodings_fragment>\n if(uW>0.0){ vec3 V=vFW-cameraPosition; float D=length(V); V/=D; vec2 q=mod(vFW.xz,512.0); float A=1.0/(1.0+D*D*.045); float g=frn(q*34.0)*.6+frn(q*71.0)*.4; float b=frn(q*.33)*.6+frn(q*1.3)*.4; float t=.60+(g-.5)*.34*A+(b-.5)*.13; float ck=1.0-smoothstep(.0,.030,abs(frn(q*.55)-.5)); t-=ck*.10*A*step(.52,frn(q*.09+7.0)); vec3 c=gl_FragColor.rgb*t*vec3(.98,1.0,1.04); if(uRr>0.0){ float F=pow(1.0-clamp(-V.y,0.,1.),3.0); float pd=smoothstep(.52,.62,frn(q*.42+3.0)); c=mix(c*.72,mix(uWs,uWz,.35),clamp(F*(.35+.45*pd),0.,.8)*uRr); } gl_FragColor.rgb=mix(gl_FragColor.rgb,c,uW); }'); };
  m.customProgramCacheKey=function(){ return 'fr'+pk; }; m.needsUpdate=true; }
/* ── 땅·벽: 1인칭에서 잔디 결·보도블록·벽 얼룩. 위를 보는 면은 색으로 잔디/포장을 가리고, 멀어지면 무늬를 지워 어른거림을 막는다 ── */
var GU={uW:{value:0},uRr:RU.uRr}, slowT=0, lowQ=false;
/* 느린 기기: 초당 18프레임 밑이 5초 이어지면 땅 질감만 끈다(이번 실행 동안) */
function quality(dt){ if(!lowQ){ slowT=dt>.055?slowT+dt:Math.max(0,slowT-dt*2); if(slowT>5&&!FPV.hq) lowQ=true; } FPV.lowQ=lowQ; GU.uW.value=lowQ?0:WU.uW.value; }
function earthMat(m,ng){ if(m._fw||!m.isMeshStandardMaterial||m.transparent) return; m._fw=1; var pv=m.onBeforeCompile, pk=String(pv)+(m.customProgramCacheKey?m.customProgramCacheKey():'');
  m.onBeforeCompile=function(sh,r){ if(pv) pv.call(m,sh,r); for(var k in GU) sh.uniforms[k]=GU[k]; sh.extensions=sh.extensions||{}; sh.extensions.derivatives=true;
    sh.vertexShader='varying vec3 vFW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vec4 fwp=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\n fwp=instanceMatrix*fwp;\n#endif\n vFW=(modelMatrix*fwp).xyz;');
    sh.fragmentShader='varying vec3 vFW; uniform float uW,uRr;\nfloat feh(vec2 p){ vec3 k=fract(vec3(p.xyx)*.1031); k+=dot(k,k.yzx+33.33); return fract((k.x+k.y)*k.z); }\nfloat fen(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(feh(i),feh(i+vec2(1,0)),f.x),mix(feh(i+vec2(0,1)),feh(i+vec2(1,1)),f.x),f.y); }\n'+sh.fragmentShader.replace('#include <encodings_fragment>','#include <encodings_fragment>\n if(uW>0.0){ vec3 fN=normalize(cross(dFdx(vFW),dFdy(vFW))); float D=length(vFW-cameraPosition); vec3 c=gl_FragColor.rgb; vec3 dc=diffuseColor.rgb; float gr=NOGR*smoothstep(.03,.12,(dc.g-max(dc.r,dc.b))/(dc.g+.01)); if(abs(fN.y)>.55){ vec2 q=mod(vFW.xz,512.0); float A=1.0/(1.0+D*D*.02), B=1.0/(1.0+D*D*.0012); float big=fen(q*.11)*.6+fen(q*.45)*.4; if(gr>.0){ float bl=fen(q*vec2(26.0,9.0)+fen(q*3.0)*3.0)*.55+fen(q*vec2(9.0,31.0))*.45; vec3 t=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.86)*mix(vec3(.60,.70,.46),vec3(.80,.77,.68),smoothstep(.74,.85,dc.r/(dc.g+.01)))*(1.0+(big-.5)*.42*B+(bl-.5)*.85*A); t=mix(t,t*mix(vec3(1.22,1.06,.72),vec3(1.04,.98,.90),smoothstep(.74,.85,dc.r/(dc.g+.01))),smoothstep(.58,.80,fen(q*.23+9.0))*.55); c=mix(c,t,gr); } else if(NOPV<.5&&dc.b-dc.r<.08&&max(dc.r,dc.g)-min(dc.g,dc.b)<.32){ /* 물 빛깔 바닥에는 보도블록 무늬를 넣지 않는다 */ vec2 u=q/vec2(.42,.21); u.x+=.5*mod(floor(u.y),2.0); vec2 fu=fract(u); float w=.045+D*.006; float jn=max(1.0-smoothstep(0.,w*.5,min(fu.x,1.0-fu.x)),1.0-smoothstep(0.,w,min(fu.y,1.0-fu.y))); float to=feh(floor(u)); float fl=smoothstep(.975,.99,abs(fN.y)); jn*=fl; to=mix(fen(q*1.7),to,fl); c*=1.0-(1.0-fl)*(fen(q*vec2(3.1,.9)+vFW.y*2.0)-.35)*.22; float P=1.0/(1.0+D*D*.012); c*=(.86+(to-.5)*.13*P-jn*.20*P+(big-.5)*.10*B); } } else { vec2 q=vec2(vFW.x+vFW.z,vFW.y); float n=fen(q*.7)*.6+fen(q*vec2(5.0,1.3))*.4; float A=1.0/(1.0+D*D*.004); c*=1.0+(n-.5)*.16*A; } c*=1.0-.22*uRr; gl_FragColor.rgb=mix(gl_FragColor.rgb,c,uW); }'); };
  var pv2=m.onBeforeCompile; m.onBeforeCompile=function(sh,r){ pv2.call(m,sh,r); sh.fragmentShader='#define NOGR '+(ng?'step(vFW.y,1.6)':'1.0')+'\n#define NOPV '+(ng?'step(1.6,vFW.y)':'0.0')/* 지붕에는 보도블록 무늬를 넣지 않는다 */+'\n'+sh.fragmentShader; };
  m.customProgramCacheKey=function(){ return 'fe'+(ng?'n':'')+pk; }; m.needsUpdate=true; }
/* 땅으로 쓰이는 재질만: 정점색 지형, 이름이 땅/인도인 메시, 넓고 납작한 초록 바닥 */
var EN=/walk|curb|park|lawn|ground|grass|plaza|bank|lot|chunk|terrain|annex|field/;
/* 가로수·생울타리·묶음 나무: 위를 보는 잎에 잔디 무늬가 얹혀 얼룩지므로 뺀다 */
var NE=/^(roadside|cn_parktrees)$/;
/* 달리거나 걷는 것(차·버스·배·사람)은 땅이 아니다: 무늬가 지붕과 보닛에 얹히고, 움직이면 무늬가 몸 위로 흘러간다 */
var MV=/^(traffic|bus|busdrive|car|transit|life|taxi|moto|act_\w+)$/;
function moving(o){ for(var q=o;q&&q!==G3.scene;q=q.parent){ var u=q.userData; if(u&&(u.seats||u.wheels||u.npc)||MV.test(q.name||'')) return true; } return false; }
function isEarth(o,m){ if(m.map||m.transparent||moving(o)) return false; for(var q=o,i=0;q&&i<4;q=q.parent,i++) if(NE.test(q.name)) return false; if(m.vertexColors&&!o.isInstancedMesh) return true; if(EN.test(o.name)||(o.parent&&EN.test(o.parent.name))) return true; var g=o.geometry; if(!g||o.isInstancedMesh) return false; if(!g.boundingBox) g.computeBoundingBox(); var b=g.boundingBox, x=b.max.x-b.min.x, y=b.max.y-b.min.y, z=b.max.z-b.min.z; return Math.max(x,y,z)>9&&Math.min(x,y,z)<Math.max(x,y,z)*.2; }
FPV.fxU=WU;
/* 땅이 아니라 건물·소품 묶음(구운 메시)이면 초록 지붕에 잔디 결을 넣지 않는다. 같은 재질을 땅도 쓰면 그대로 둔다 */
function isProp(o){ if(o.material.vertexColors&&!/walk|curb|lawn|sfchunk|ground|bank|field/.test(o.name||'')){ /* 작고 도톰한 정점색 모델(나무·의자·세워 둔 차) */ var g0=o.geometry; if(!g0.boundingBox) g0.computeBoundingBox(); var b0=g0.boundingBox; if(Math.max(b0.max.x-b0.min.x,b0.max.z-b0.min.z)<6&&b0.max.y-b0.min.y>.35) return true; } for(var q=o,i=0;q&&i<5;q=q.parent,i++) if(/^(buildings|lm_.*)$/.test(q.name)) return true; if(EN.test(o.name)||(o.parent&&EN.test(o.parent.name))) return false; if(o.userData&&o.userData.baked) return true; var g=o.geometry; if(!g.boundingBox) g.computeBoundingBox(); var b=g.boundingBox; return b.max.x-b.min.x<16&&b.max.z-b.min.z<16&&b.max.y-b.min.y>1.6; }
var PC={};
function wetAll(){ var GM={}; G3.scene.traverse(function(o){ var m=o.material; if(!o.isMesh||!m||Array.isArray(m)||!m.color||m._fw||!o.geometry||!isEarth(o,m)) return; if(!isProp(o)) GM[m.uuid]=1; });
  /* 땅과 재질을 나눠 쓰는 건물 묶음은 사본을 쓴다 */ G3.scene.traverse(function(o){ var m=o.material; if(!o.isMesh||o.isInstancedMesh||!m||!GM[m.uuid]||m._fw||!(isEarth(o,m)?isProp(o):moving(o))) return; var cm=PC[m.uuid]; if(!cm){ cm=PC[m.uuid]=m.clone(); cm._sn=m._sn; cm._lt=m._lt; cm._tx=m._tx; cm.onBeforeCompile=m.onBeforeCompile; if(m.hasOwnProperty('customProgramCacheKey')) cm.customProgramCacheKey=m.customProgramCacheKey; } o.material=cm; FPV.propN=(FPV.propN||0)+1; });
  G3.scene.traverse(function(o){ var m=o.material; if(!o.isMesh||!m||Array.isArray(m)||!m.color) return; var h=m.color.getHex(); if(RHX[h]){ roadMat(m); return; } if(h!==0x4a8ac8&&h!==0x8fc7d8&&!m._fw&&!(m.name&&/^water/.test(m.name))&&isEarth(o,m)){ earthMat(m,!GM[m.uuid]); FPV.earthN=(FPV.earthN||0)+1; return; } if(h===0x4a8ac8||h===0x8fc7d8||(m.vertexColors&&m.transparent&&m.opacity===.62)||(m.name&&/^water/.test(m.name))) wetMat(m); }); FPV.wetN=WM.length; }
G3.register('fpv',{build:function(){ try{ wetAll(); }catch(e){ console.warn('[fpv] water',e); } }});

/* ── 렌더 ── */
var FB=null, cs=null, cc=null, cl=null, kit=null, kitK=null, sunV=new T.Vector3(), saved=null, mir=null, mirT=0, mirS=-1e9, slow=0, avg=.033;
function layout(){ var W=window.innerWidth, H=window.innerHeight; return {w:W>H,asp:W/H}; }
function mkOverlay(){ cs=new T.Scene(); cc=new T.PerspectiveCamera(58,1,.02,12); cs.add(cc); cl={h:new T.HemisphereLight(0xe8f0ff,0x3a3632,.62),s:new T.DirectionalLight(0xfff0d8,1.0),a:new T.AmbientLight(0xffffff,.22)}; cs.add(cl.h); cs.add(cl.s); cs.add(cl.a); cs.add(cl.s.target);
  try{ var pm=new T.PMREMGenerator(G3.renderer), es=new T.Scene(), g=new T.Mesh(new T.SphereGeometry(5,24,16),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'varying vec3 v; void main(){ float y=v.y; vec3 c=mix(vec3(.10,.10,.11),vec3(.55,.68,.85),smoothstep(-.05,.35,y)); c+=vec3(1.,.95,.85)*smoothstep(.93,.99,dot(v,normalize(vec3(.4,.7,.5))))*2.; gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}'})); es.add(g); cs.environment=pm.fromScene(es).texture; pm.dispose(); }catch(e){ console.warn('[fpv] env',e); }
  mir=new T.WebGLRenderTarget(192,256,{minFilter:T.LinearFilter,magFilter:T.LinearFilter}); mir.texture.encoding=T.sRGBEncoding; FPV.mirrorTex=mir.texture; }
FPV.fovs=function(L){ return L.w?{w:58,c:58}:{w:70,c:70}; };
var pts=null; function enter(d){ FPV.on=true; pts=null; try{ wetAll(); }catch(e){} if(!sky) mkSky(); if(!cs) mkOverlay(); st.init=false; st.fh=null; st.sm=0; FPV.look.y=FPV.look.p=0; saved={near:G3.camera.near,far:G3.camera.far,fov:G3.camera.fov,fn:G3.scene.fog.near,ff:G3.scene.fog.far,curve:G3.curve()}; ui(); }
function leave(){ FPV.on=false; WU.uW.value=0; GU.uW.value=0; FPV.kind=null; FPV.gas=FPV.brakeBtn=0; if(sky) sky.visible=false; if(HL) HL.visible=false; var c=G3.camera; if(saved){ c.near=saved.near; c.far=saved.far; c.fov=36; c.updateProjectionMatrix(); G3.setCurveOnly(saved.curve); if(window.GFX) GFX._fpvFog=null; saved=null; } c.up.set(0,1,0); if(FB) FB.visible=false; ui(); }
FPV.pre=function(dt){ /* 모듈 update 전에: 시점 켜기/끄기 판단 */ var d=sv.on?detect():null; if(d&&!K[d.k]) d=null; if(d&&!FPV.on) enter(d); else if(!d&&FPV.on) leave(); FPV._d=d; FPV._dt=dt; if(d&&FPV.kind!==d.k){ FPV.kind=d.k; st.init=false; ui(); } };
/* 네 바퀴 차의 차체 스프링: 턱에서 출렁이고, 급제동하면 앞이 숙었다가 되튀고, 코너에서는 바깥으로 쏠린다 */
var SUSP={car:1,taxi:1.1,bus:1.35,busRide:1.35};
function spring(k,tg,w,z,dt){ var v=k+'v'; st[v]=(st[v]||0)+((tg-(st[k]||0))*w*w-2*z*w*(st[v]||0))*dt; st[k]=(st[k]||0)+st[v]*dt; }
function susp(sy,yr,dt){ if(!isFinite(st.sp+st.sr+st.syv)||Math.abs(sy-st.y)>1.2||st.sp===undefined){ st.y=sy; st.sp=st.sr=st.spv=st.srv=st.syv=0; st.gy0=sy; } var n=Math.max(1,Math.ceil(dt/.017)), h=dt/n, g=SUSP[FPV._d.k], vg=clamp((sy-(st.gy0==null?sy:st.gy0))/Math.max(dt,1e-3),-2.5,2.5), lat=clamp(FPV.speed*yr,-9,9); st.gy0=sy;
  for(var i=0;i<n;i++){ st.syv+=((sy-st.y)*150+(vg-st.syv)*11)*h; st.y+=st.syv*h; spring('sp',clamp(st.acc*.0048*g,-.042,.036),9.6,.36,h); spring('sr',clamp(-lat*.0062*g,-.042,.042),8.2,.42,h); } }
FPV.jolt=function(q){ if(!SUSP[FPV._d&&FPV._d.k]) return; st.spv=(st.spv||0)+q*.34; st.syv=(st.syv||0)+Math.abs(q)*.5; };
var fwd=new T.Vector3(), tmpO=[];
FPV.place=function(dt){ /* 월드 카메라 위치 */ var d=FPV._d, c=K[d.k], cam=G3.camera, P=G3.state().P, L=layout(), sx, sy, sz;
  FPV.wide=L.w; dt=Math.min(dt||.016,.1);
  if(window.CAR&&CAR.driving&&c.ctl==='drive'){ sx=CAR.x; sz=CAR.z; sy=GHf(sx,sz)+c.eye; }
  else if(P.seat){ sx=P.seat.x; sz=P.seat.z; sy=c.eye!=null?GHf(sx,sz)+c.eye:P.seat.y+c.seat; }
  else { sx=P.px; sz=P.pz; sy=GHf(sx,sz)+(c.eye||c.seat||1); }
  var mvx=sx-st.px, mvz=sz-st.pz, md=Math.hypot(mvx,mvz), h=d.h; if(!isFinite(st.x+st.y+st.z+st.h+st.pit+st.rol)){ st.init=false; st.fh=null; st.pit=st.rol=st.acc=st.lat=st.wob=st.shake=0; } if(!st.init){ md=0; }
  if(c.ctl==='free'&&st.fh!=null) h=st.fh;
  if(h==null){ h=st.init?st.vh:(P.vx||P.vz?Math.atan2(P.vx,P.vz):0); if(md>.012&&md<6) h=wrap(st.vh+wrap(Math.atan2(mvx,mvz)-st.vh)*Math.min(1,dt*6)); }
  st.vh=h; st.px=sx; st.pz=sz;
  if(!st.init){ st.h=h; st.y=sy; st.x=sx; st.z=sz; st.pit=st.rol=0; st.ps=0; st.init=true; if(c.ctl==='free') st.fh=h; }
  var v=d.v!=null?d.v:md/Math.max(dt,1e-3); FPV.speed+=(v-FPV.speed)*Math.min(1,dt*(d.v!=null?30:5));
  var dh=wrap(h-st.h); st.h=wrap(st.h+dh*Math.min(1,dt*14)); var yr=-dh/Math.max(dt,1e-3)*Math.min(1,dt*14);
  var sTar=c.ctl==='drive'?(st.sm||0):(c.ctl==='chase'||c.ctl==='free'||c.ctl==='slide')?FPV.steerIn:clamp(yr*1.1,-1,1); FPV.steer+=(sTar-FPV.steer)*Math.min(1,dt*7);
  st.x+=(sx-st.x)*Math.min(1,dt*22); st.z+=(sz-st.z)*Math.min(1,dt*22); if(Math.hypot(sx-st.x,sz-st.z)>6){ st.x=sx; st.z=sz; } if(SUSP[d.k]) susp(sy,yr,dt); else { st.y+=(sy-st.y)*Math.min(1,dt*(c.air?16:11)); st.sp=st.sr=0; }
  var fx=Math.sin(st.h), fz=Math.cos(st.h), slope=0, bank=0;
  if(!c.air&&!c.sea){ slope=Math.atan((GHf(sx+fx*1.4,sz+fz*1.4)-GHf(sx-fx*1.4,sz-fz*1.4))/2.8); bank=Math.atan((GHf(sx-fz*.6,sz+fx*.6)-GHf(sx+fz*.6,sz-fx*.6))/1.2); }
  st.pit+=(clamp(slope,-.5,.5)-st.pit)*Math.min(1,dt*6);
  var acc=(FPV.speed-st.ps)/Math.max(dt,1e-3); st.ps=FPV.speed; st.acc+=(clamp(acc,-9,9)-st.acc)*Math.min(1,dt*5);
  st.wob+=dt*(3+Math.abs(FPV.speed)*2.2); var vib=c.sea?0:Math.min(1,Math.abs(FPV.speed)/5)*(c.air?.002:.0055)*(FPV.rough||1), wave=c.sea?1:0;
  var lean=(c.lean||0)*FPV.steer*Math.min(1,Math.abs(FPV.speed)/4+(c.air?.6:0)); st.rol+=((lean*.55-clamp(bank,-.3,.3)*.6)-st.rol)*Math.min(1,dt*5);
  FPV.vib=Math.sin(st.wob*3.1)*vib; FPV.acc=st.acc; FPV.slope=st.pit; FPV.t=(FPV.t||0)+dt; FPV.wave=wave;
  var ex=st.x+fz*(c.side||0)+fx*(c.fwd||0), ez=st.z-fx*(c.side||0)+fz*(c.fwd||0), ey=st.y+FPV.vib+(wave?Math.sin(FPV.t*1.6)*.05:0);
  // 눈앞이 땅속이면 들어 올린다
  ey=Math.max(ey,GHf(ex,ez)+.55,GHf(ex+fx*.9,ez+fz*.9)+.45);
  var F=FPV.fovs(L), boost=Math.min(1,Math.abs(FPV.speed)/9)*(L.w?5:4); st.fov=(st.fov||F.w)+((F.w+boost)-(st.fov||F.w))*Math.min(1,dt*2.5);
  cam.near=.12; cam.far=300; cam.fov=st.fov; cam.updateProjectionMatrix();
  var lk=FPV.look; if(c.ctl==='pass'){ lk.t-=dt; if(lk.t<0){ lk.y*=Math.exp(-dt*1.6); lk.p*=Math.exp(-dt*1.6); } } else { lk.y+=(-FPV.steer*.10*Math.min(1,FPV.speed/3)-lk.y)*Math.min(1,dt*3); lk.p*=.9; if(d.k==='drone') lk.p=FPV.gim||0; }
  var pit=-Math.atan((L.w?c.hz:c.hzp)*Math.tan(st.fov*PI/360))+st.pit*.75-st.acc*.0022+(st.sp||0)+lk.p+(wave?Math.sin(FPV.t*1.25)*.012:0)+(d.pitch?-d.pitch*.12:0);
  var yw=st.h+lk.y; cam.position.set(ex,ey,ez); cam.up.set(0,1,0); fwd.set(Math.sin(yw)*Math.cos(pit),Math.sin(pit),Math.cos(yw)*Math.cos(pit)); cam.lookAt(ex+fwd.x,ey+fwd.y,ez+fwd.z); cam.rotateZ(-st.rol+(st.sr||0)+(wave?Math.sin(FPV.t*1.05)*.014:0)); cam.updateMatrixWorld();
  FPV.h=st.h; FPV.pos=[ex,ey,ez]; };
/* 전조등: 앞 지면을 따라 눕는 부채꼴 빛(밤에만) */
var HL=null, HN=10, HM=14, HW={moto:.72,scooter:.6,bike:.55,tbike:.55,tkick:.6};
function headlight(d,na){ var c=K[d.k], on=na>.3&&(c.ctl==='drive'||d.k==='tbike'||d.k==='tkick'||d.k==='taxi'||d.k==='bus'); if(!on){ if(HL) HL.visible=false; return; }
  if(!HL){ var cv=document.createElement('canvas'); cv.width=cv.height=128; var x=cv.getContext('2d'), im=x.createImageData(128,128); for(var j=0;j<128;j++) for(var i=0;i<128;i++){ var u=(i/127-.5)*2, v=1-j/127, a=Math.exp(-Math.pow(u*1.55,4))*Math.min(1,v*7)*Math.pow(1-v,1.25)*(.72+.28*Math.exp(-Math.pow((Math.abs(u)-.32)*4,2))); var k=(j*128+i)*4; im.data[k]=255; im.data[k+1]=240; im.data[k+2]=206; im.data[k+3]=a*255; } x.putImageData(im,0,0);
    var g=new T.PlaneGeometry(1,1,HN,HM); HL=new T.Mesh(g,new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,polygonOffset:true,polygonOffsetFactor:-30,polygonOffsetUnits:-30})); HL.frustumCulled=false; HL.renderOrder=4; HL.name='fpv_headlight'; G3.scene.add(HL); }
  var w=HW[d.k]||1, p=HL.geometry.attributes.position, fx=Math.sin(st.h), fz=Math.cos(st.h), n=0; for(var q=0;q<=HM;q++){ var t=1-q/HM, D=1.2+t*t*30, W=(1.3+D*.34)*w; for(var r=0;r<=HN;r++){ var o=(r/HN-.5)*2*W, X=st.x+fx*D-fz*o, Z=st.z+fz*D+fx*o; p.setXYZ(n++,X,GHf(X,Z)+.21,Z); } } p.needsUpdate=true; HL.material.opacity=(na-.3)*.8; HL.visible=true; }
FPV.frame=function(R,scene,cam,dt){ var d=FPV._d; if(!d) { R.render(scene,cam); return; }
  try{ FPV.place(dt); }catch(e){ console.warn('[fpv] place',e); }
  avg+=(Math.min(dt,.2)-avg)*.05; G3.setCurveOnly(0); scene.fog.near=K[d.k].air?90:46; scene.fog.far=K[d.k].air?285:225;
  if(!FB){ var gr=scene.getObjectByName('_ground'); if(gr){ FB=new T.Mesh(new T.PlaneGeometry(520,520,60,60),gr.material); FB.rotation.x=-PI/2; FB.position.y=-.12; FB.name='fpv_base'; scene.add(FB); } } if(FB) FB.visible=true;   // 1인칭은 멀리까지 보이므로 평평한 바탕을 한 장 더 깐다
  quality(FPV._dt||.016); skyUpdate(cam,Math.min(dt||.016,.1)); WU.uW.value=1; WU.uWt.value=FPV.t; WU.uWs.value.copy(SU.fogC.value); WU.uWz.value.copy(SU.zen.value); WU.uWd.value.copy(SU.sunD.value); WU.uWc.value.copy(SU.sunC.value).multiplyScalar(1-SU.na.value*.7); ridgeStep(cam.position.y);
  headlight(d,G3.night()); var hid=[], cr=scene.getObjectByName('charactersRoot'); function hide(o){ if(o&&o.visible){ o.visible=false; hid.push(o); } } hide(cr); (d.hide||[]).forEach(hide); if(d.k==='balloon') hide(scene.getObjectByName('balloon')); if(d.k==='cable'&&window.CABLE&&CABLE.cab) hide(CABLE.cab);
  if(!pts){ pts=[]; scene.traverse(function(o){ if(o.isPoints&&o.material&&o.material.size) pts.push(o.material); }); } var ps=pts.map(function(m){ var s=m.size; m.size=s*.38; return s; });   // 눈앞을 지나는 입자(눈·꽃가루·물보라)가 큰 네모로 보이지 않게
  sky.visible=true;
  try{ kitFor(K[d.k].kit); }catch(e){ console.warn('[fpv] kit',e); kit=null; }
  // 거울: 몇 프레임에 한 번만 뒤쪽을 그린다(느린 기기면 더 드물게)
  if(kit&&kit.mirror){ mirT-=1; var mn=performance.now(); if(mn-mirS>400) mirT=0; mirS=mn; /* 막 탔을 때 첫 장면부터 거울을 그린다 */ if(mirT<=0){ mirT=avg>.055?22:avg>.042?12:6; mirror(R,scene,cam,d); } }
  R.render(scene,cam);
  if(kit){ var L=layout(), F=FPV.fovs(L); if(cc.aspect!==L.asp||cc.fov!==F.c){ cc.fov=F.c; cc.aspect=L.asp; cc.updateProjectionMatrix(); }
    var na=G3.night(), LL=G3.lights; /* 고개를 돌리면 차 안(창틀·문·좌석)은 차에 붙어 있고 눈만 돈다 */ if(kit.turn&&K[d.k].ctl==='pass') cc.rotation.set(FPV.look.p,FPV.look.y,0,'YXZ'); else cc.rotation.set(0,0,0); cc.updateMatrixWorld(); sunV.copy(LL.sun.position).normalize().applyQuaternion(cam.quaternion.clone().invert()).applyQuaternion(cc.quaternion); cl.s.position.copy(sunV).multiplyScalar(4); cl.s.position.y=Math.max(cl.s.position.y,1.2); cl.s.color.copy(LL.sun.color); cl.s.intensity=1.05*(1-na)+.10; cl.h.color.copy(LL.hemi.color); cl.h.intensity=.62*(1-na)+.14; cl.a.intensity=.2*(1-na)+.10; FPV.night=na;
    try{ kit.update(Math.min(dt||.016,.1),FPV,L); }catch(e){ if(!kit._w){ kit._w=1; console.warn('[fpv] kit update',e); } }
    R.autoClear=false; R.clearDepth(); R.render(cs,cc); R.autoClear=true; }
  pts.forEach(function(m,i){ m.size=ps[i]; }); hid.forEach(function(o){ o.visible=true; }); sky.visible=false; };
var mc=null;
function mirror(R,scene,cam,d){ if(!mc) { mc=new T.PerspectiveCamera(44,.75,.3,120); mc._nc=1; } var h=st.h+PI, fx=Math.sin(h), fz=Math.cos(h), y=FPV.pos[1]+.15; mc.position.set(FPV.pos[0]+fx*.7,y,FPV.pos[2]+fz*.7); mc.up.set(0,1,0); mc.lookAt(mc.position.x+fx,y-.13,mc.position.z+fz); sky.position.copy(mc.position); var ff=scene.fog.far, fn=scene.fog.near; scene.fog.near=30; scene.fog.far=112; R.setRenderTarget(mir); R.clear(); R.render(scene,mc); R.setRenderTarget(null); scene.fog.far=ff; scene.fog.near=fn; sky.position.copy(cam.position); }
function kitFor(name){ var L=layout(), key=name+(L.w?'w':'p')+Math.round(L.asp*50); if(kitK===key) return; if(kit&&kit.g){ cs.remove(kit.g); kit.g.traverse(function(o){ if(o.geometry) o.geometry.dispose(); if(o.material&&o.material.map&&o.material.map!==FPV.mirrorTex&&!o.material.map._keep) o.material.map.dispose(); if(o.material&&!o.material._keep) o.material.dispose(); }); }
  kitK=key; kit=null; if(!window.FPVKIT||!FPVKIT[name]) return; var F=FPV.fovs(L), hy=Math.tan(F.c*PI/360); kit=FPVKIT[name]({w:L.w,asp:L.asp,hy:hy,hx:hy*L.asp}); FPV.kit=kit; cs.add(kit.g); mirT=0; }

/* ── 화면 버튼: 시점 전환 · 지도 · 가로화면 · 페달 ── */
var box=null, bA=null, bV=null, bM=null, bR=null, pG=null, pB=null, bH=null, land=false;
function mkUi(){ if(box||!document.body) return; var css=document.createElement('style'); css.textContent='#fpvBar{position:fixed;right:calc(env(safe-area-inset-right,0px) + 10px);top:calc(env(safe-area-inset-top,0px) + 10px);z-index:31;display:none;gap:8px}#fpvBar button{height:44px;min-width:44px;padding:0 11px;border-radius:13px;border:1.5px solid rgba(255,255,255,.75);background:rgba(18,24,34,.55);color:#fff;font:800 13px "Noto Sans KR",system-ui,sans-serif}#fpvBar.sm{gap:5px}#fpvBar.sm button{padding:0 7px;min-width:40px}.fpvPd{position:fixed;z-index:31;display:none;width:64px;border:2px solid rgba(255,255,255,.55);border-radius:14px;background:repeating-linear-gradient(0deg,rgba(20,22,28,.62) 0 8px,rgba(90,96,108,.55) 8px 11px);color:#fff;font:800 12px "Noto Sans KR",system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;align-items:flex-end;justify-content:center;padding-bottom:7px;text-shadow:0 1px 3px #000}.fpvPd.dn{transform:perspective(240px) rotateX(24deg) translateY(4px);border-color:#ffb36a}#fpvG{height:104px;right:calc(env(safe-area-inset-right,0px) + 12px);bottom:calc(env(safe-area-inset-bottom,0px) + 14px)}#fpvB{height:78px;right:calc(env(safe-area-inset-right,0px) + 88px);bottom:calc(env(safe-area-inset-bottom,0px) + 14px)}#fpvH{height:44px;right:calc(env(safe-area-inset-right,0px) + 88px);bottom:calc(env(safe-area-inset-bottom,0px) + 100px)}'
    +'body.fpv #btnEmote,body.fpv #btnAct,body.fpv #bedBtn,body.drv #btnEmote,body.drv #btnAct,body.drv #bedBtn,body.drv #t2fab,body.drv #acFab,body.drv #acChip,body.drv #faBtn,body.drv #pnBtn,body.drv #btnTalk{display:none!important}@media (max-height:480px){#acFab{left:66px!important;top:184px!important}#acChip{left:120px!important;top:195px!important}}@media (orientation:portrait){body.drv.avm #bgmName{top:calc(env(safe-area-inset-top,0px) + 350px)!important}}'
    /* 활동 안내판(axHud)·경고·곡 이름이 날씨 표시와 겹치지 않게 한 줄씩 내린다. 요트 바람 나침반은 가속 단추 왼쪽으로 */
    +'@media (orientation:portrait){body.axr #axHud,body.drv #rideHud{top:calc(env(safe-area-inset-top,0px) + 112px)!important}body.axr #bgmName{top:calc(env(safe-area-inset-top,0px) + 216px)!important}body.axr #axWarn{top:calc(env(safe-area-inset-top,0px) + 252px)!important}}body.fpv #ytWind{right:calc(env(safe-area-inset-right,0px) + 90px)!important}'
    /* 택시 안내판: 글자가 세로로 찌그러지지 않게 한 줄로 쓰고, 세로 화면에서는 두 줄(안내 / 속도 단추)로 나눠 날씨 표시 아래에 놓는다 */
    +'#taxiBadge{width:max-content;max-width:94vw;box-sizing:border-box}#taxiBadge button{white-space:nowrap}@media (orientation:portrait){#taxiBadge{top:calc(env(safe-area-inset-top,0px) + 112px)!important;flex-wrap:wrap;justify-content:center;max-width:66vw}body.drv #taxiBadge{max-width:94vw}body.drv #bgmName{top:calc(env(safe-area-inset-top,0px) + 216px)!important}}'
    +'body.fpv #btnCarExit,body.drv #btnCarExit{bottom:auto!important;top:calc(env(safe-area-inset-top,0px) + 10px)!important;left:10px!important;right:auto!important;transform:none!important}'
    +'body.fpv #gearBox,body.drv #gearBox{bottom:calc(env(safe-area-inset-bottom,0px) + 14px)!important;gap:4px}body.fpv #gearBox button,body.drv #gearBox button{width:42px;height:44px;font-size:17px}'
    /* 가로 1인칭: 단추를 오른쪽 끝에 세로로 세워 룸미러를 가리지 않게, 날씨는 왼쪽 '내리기' 아래로 */ +'body.fpvw #fpvBar{flex-direction:column;align-items:flex-end}body.fpvw #t2chip{right:auto!important;left:10px!important;top:calc(env(safe-area-inset-top,0px) + 62px)!important}'
    +'body.fpv.fpvw #gearBox,body.drv.drvw #gearBox{flex-direction:column;flex-wrap:nowrap}body.fpv.fpvw #gearBox button,body.drv.drvw #gearBox button{height:44px}'; document.head.appendChild(css);
  box=document.createElement('div'); box.id='fpvBar'; function b(t,f){ var e=document.createElement('button'); e.innerHTML=t; e.addEventListener('pointerdown',function(x){ x.stopPropagation(); }); e.addEventListener('click',function(x){ x.stopPropagation(); f(); }); box.appendChild(e); return e; }
  bV=b('👁 1인칭',function(){ sv.on=!sv.on; persist(); ui(); }); bA=b('🅿️ 360°',function(){ if(window.AVM) AVM.toggle(); }); bM=b('🗺️',function(){ if(window.openFullMap) openFullMap(); }); bR=b('🔄 가로',function(){ setLand(!land); }); document.body.appendChild(box);
  function pd(id,t,on){ var e=document.createElement('div'); e.id=id; e.className='fpvPd'; e.textContent=t; function set(v,x){ x.stopPropagation(); if(x.cancelable) x.preventDefault(); on(v); e.classList.toggle('dn',!!v); } e.addEventListener('pointerdown',function(x){ try{ e.setPointerCapture(x.pointerId); }catch(er){} set(1,x); }); ['pointerup','pointercancel','lostpointercapture'].forEach(function(n){ e.addEventListener(n,function(x){ set(0,x); }); }); document.body.appendChild(e); return e; }
  pG=pd('fpvG','가속',function(v){ FPV.gas=v; }); pB=pd('fpvB','브레이크',function(v){ FPV.brakeBtn=v; });
  bH=pd('fpvH','📢',function(v){ if(window.DRIVEREAL) DRIVEREAL.horn(v); });
  window.addEventListener('resize',ui); }
function setLand(on){ land=on; try{ if(window.AndroidApp&&AndroidApp.setLandscape) AndroidApp.setLandscape(on); }catch(e){} ui(); }
function ui(){ mkUi(); if(!box) return; var d=null; try{ d=detect(); }catch(e){} var can=!!(d&&K[d.k]), on=can&&sv.on, c=can?K[d.k]:null, w=window.innerWidth>window.innerHeight;
  box.style.display=can?'flex':'none'; bV.textContent=sv.on?'👁 1인칭':'🎥 3인칭'; bA.style.display=window.AVM&&AVM.can()?'':'none'; bA.style.background=window.AVM&&AVM.open?'rgba(31,122,224,.9)':''; bM.style.display=on?'':'none'; bR.style.display=(can&&window.AndroidApp&&AndroidApp.setLandscape)?'':'none'; bR.textContent=land?'🔄 세로':'🔄 가로';
  var pe=on&&(c.ctl==='drive'||(c.ctl==='chase'&&!c.air)); pG.style.display=pe?'flex':'none'; pB.style.display=pe&&c.ctl==='drive'?'flex':'none'; bH.style.display=pe&&d.k!=='bike'&&c.ctl==='drive'?'flex':'none'; if(!pe) FPV.gas=FPV.brakeBtn=0;
  document.body.classList.toggle('fpv',on); document.body.classList.toggle('fpvw',on&&w); var dv=can; /* 탈것을 타는 동안: 다른 단추가 내리기·서라운드 뷰·기어를 덮지 않게 감춘다 */ document.body.classList.toggle('drv',dv); document.body.classList.toggle('drvw',dv&&w); document.body.classList.toggle('axr',!!(can&&window.ACT&&ACT.riding)); if(!can&&land) setLand(false); fit(); }
/* 휴대폰 너비에서는 단추 네 개가 '내리기'와 겹친다 → 겹치지 않을 때까지 여백, 글자 순서로 줄인다 */
function fit(){ var ex=document.getElementById('btnCarExit'), er=ex&&!ex.hidden?ex.getBoundingClientRect():null, n=0, S=[[bR,'🔄'],[bV,sv.on?'👁':'🎥'],[bA,'🅿️']]; bA.textContent='🅿️ 360°'; box.className=''; if(!er||!er.width||box.style.display==='none') return;
  function hit(){ var r=box.getBoundingClientRect(); return r.left<er.right+5&&r.top<er.bottom&&r.bottom>er.top; } if(!hit()) return; box.className='sm'; for(;n<3&&hit();n++) S[n][0].textContent=S[n][1]; }
FPV.ui=ui; setTimeout(function(){ if(window.AVM) AVM.label=ui; },0); FPV.set=function(v){ sv.on=!!v; persist(); ui(); }; FPV.enabled=function(){ return sv.on; };
setInterval(function(){ try{ var d=detect(), k=(d?d.k:'')+sv.on; var ex=document.getElementById('btnCarExit'); k+='|'+(ex&&!ex.hidden?ex.offsetWidth:0); if(k!==FPV._uk){ FPV._uk=k; ui(); } }catch(e){} },300);
/* 승객 시점: 화면을 끌어 둘러보기 */
var drag=null; window.addEventListener('pointerdown',function(e){ if(FPV.on&&FPV.kind&&K[FPV.kind].ctl==='pass'&&e.target&&e.target.tagName==='CANVAS') drag={id:e.pointerId,x:e.clientX,y:e.clientY}; },true);
window.addEventListener('pointermove',function(e){ if(!drag||e.pointerId!==drag.id) return; var L=FPV.look, k=2.4/Math.min(window.innerWidth,window.innerHeight); L.y=clamp(L.y+(e.clientX-drag.x)*k,-2.6,2.6); L.p=clamp(L.p+(e.clientY-drag.y)*k*.6,-.6,.7); L.t=3.5; drag.x=e.clientX; drag.y=e.clientY; },true);
['pointerup','pointercancel'].forEach(function(n){ window.addEventListener(n,function(){ drag=null; },true); });
})();
