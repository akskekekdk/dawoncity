/* preload.js — 로딩 화면의 마지막 '준비 완료 대기' 단계(SCRIPTS 배열 맨 끝).
 * 목적: 로딩 화면이 걷힌 순간 바로 캐릭터를 움직일 수 있도록, 예전엔 걷힌 뒤에 늦게 끝나던 일을 오버레이 뒤에서 끝낸다.
 *  1) 높이맵 첫 굽기(ACTCOL.ensure) · 오디오 컨텍스트 미리 만들기
 *  2) 물 지도(ACT.initWater → ACT.ready) 완성 대기 — 이 동안은 3D 를 그리지 않아 타이머가 빠르게 돈다
 *  3) 3D 렌더 시작(window.__renderGo) → 프레임 구동 지연 초기화(버스 노선·교통·페인트·명소 셀 가시성·luxury_ext 등)를 몇십 프레임 돌려 끝낸다
 *  4) 숨은 물체까지 켜 놓고 renderer.compile + 씬의 텍스처 미리 업로드(initTexture) — 첫 이동 때의 셰이더/텍스처 스톨 방지
 *  5) 택시 목적지·액티비티 목록 한 번 계산, BLDVAR.fixDup/clearDoors 선호출, 씬이 더는 늘지 않을 때까지(메시·지오메트리 수) 안정화 대기
 * 각 단계에는 상한 시간이 있고 전체 추가 대기도 MAX_TOTAL 로 막는다(넘으면 콘솔 경고 후 그대로 진행).
 * 다른 모듈 파일은 수정하지 않고 공개된 전역(ACT/ACTCOL/BUS/TAXI/BLDVAR/G3)만 읽거나 호출한다.
 * index.html 의 로더가 PRELOAD.run(ui, done) 을 부른다(ui = {pct(v), label(s)}).
 */
(function(){
var MAX_TOTAL=180000;           // 이 단계 전체 상한(ms)
var FRAMES=30;                 // 구동 지연 초기화(예: 페인트 25프레임)를 끝내기 위해 그릴 프레임 수
var P=window.PRELOAD={ ms:{}, timeouts:[], info:{} };
function now(){ return performance.now(); }
function warn(m){ try{ console.warn('[preload] '+m); }catch(e){} }
function tryDo(name,fn){ var t=now(); try{ var r=fn(); P.info[name]=Math.round(now()-t); return r; }catch(e){ warn(name+' 실패: '+(e&&e.message||e)); P.info[name]='err'; } }
function frameNo(){ try{ return G3.renderer.info.render.frame|0; }catch(e){ return 0; } }
function countMeshes(){ var n=0; try{ G3.scene.traverse(function(){ n++; }); }catch(e){} return n; }
function sig(){ var g=0, t=0; try{ var inf=G3.renderer.info.memory; g=inf.geometries; t=inf.textures; }catch(e){} return countMeshes()+':'+g+':'+t; }

/* ── 숨은 물체까지 켜서 셰이더 컴파일(조명은 건드리지 않음: 조명 수가 바뀌면 다른 프로그램이 컴파일된다) ── */
function compileAll(){
  var G=window.G3; if(!G||!G.renderer||!G.scene||!G.camera) return;
  var hid=[]; G.scene.traverse(function(o){ if(o.visible===false&&!o.isLight){ hid.push(o); o.visible=true; } });
  var p0=G.renderer.info.programs?G.renderer.info.programs.length:-1;
  try{ G.renderer.compile(G.scene,G.camera); } finally{ for(var i=0;i<hid.length;i++) hid[i].visible=false; }
  P.info.programs=[p0,G.renderer.info.programs?G.renderer.info.programs.length:-1]; P.info.hiddenToggled=hid.length;
}
/* ── 플레이어 주변(TEX_R 이내) 물체의 텍스처를 미리 GPU 로 올린다. 씬 전체(간판·실내 캔버스 텍스처 수천 개)를 올리면 로딩이 너무 길어지고,
 *    멀리 있는 것은 걸어가며 한두 개씩 올라가도 끊기지 않는다. 시간 예산(TEX_MS)을 넘으면 거기서 멈춘다. ── */
var TEX_R=80, TEX_MS=1200, CANCEL=false;
function texList(){ var out=[], seen=new Set(), keys=['map','emissiveMap','alphaMap','bumpMap','normalMap','roughnessMap','metalnessMap','aoMap','lightMap'], px=0, pz=0, all=0;
  try{ var st=G3.state().P; px=st.px; pz=st.pz; }catch(e){}
  try{ G3.scene.updateMatrixWorld(); G3.scene.traverse(function(o){ var m=o.material; if(!m||!o.matrixWorld) return; var e=o.matrixWorld.elements, dx=e[12]-px, dz=e[14]-pz, d=dx*dx+dz*dz;
    (Array.isArray(m)?m:[m]).forEach(function(mm){ if(!mm) return; keys.forEach(function(k){ var t=mm[k]; if(t&&t.isTexture&&!t.isCubeTexture&&!t.isVideoTexture&&t.image&&!seen.has(t)){ if(t.image.complete===false) return; seen.add(t); all++; if(d<TEX_R*TEX_R) out.push([d,t]); } }); }); }); }catch(e){}
  out.sort(function(a,b){ return a[0]-b[0]; }); P.info.texAll=all; return out.map(function(q){ return q[1]; }); }
function uploadTextures(next,prog){
  var R=G3.renderer; if(!R||!R.initTexture) return next();
  var list=texList(), i=0, t0=now(), stop=t0+TEX_MS; P.info.textures=list.length;
  (function slice(){ if(CANCEL) return; var end=Math.min(now()+12,stop);
    while(i<list.length&&now()<end){ try{ R.initTexture(list[i]); }catch(e){} i++; }
    if(prog&&list.length) prog(i/list.length);
    if(i<list.length&&now()<stop) return setTimeout(slice,0);
    P.info.texDone=i; P.info.texMs=Math.round(now()-t0); next(); })(); }

/* ── 오디오: 첫 효과음 때 컨텍스트를 만드느라 생기는 지연을 없앤다(T2.beep 이 쓰는 T2._ac 를 미리 만들고 첫 입력에 resume) ── */
function warmAudio(){
  var AC=window.AudioContext||window.webkitAudioContext; if(!AC||!window.T2||T2._ac) return;
  var c=new AC(); T2._ac=c;
  function go(){ try{ if(c.state==='suspended') c.resume(); }catch(e){} ['pointerdown','touchstart','keydown'].forEach(function(ev){ window.removeEventListener(ev,go,true); }); }
  ['pointerdown','touchstart','keydown'].forEach(function(ev){ window.addEventListener(ev,go,true); });
  P.info.audioState=c.state; }

/* ── 둘레(±NEAR m)를 위에서 한 번 그려 본다: 모양·텍스처가 GPU 에 올라가고 재질이 실제 조명으로 컴파일되어, 첫 걸음에 몰아서 올라가지 않는다 ── */
var NEAR=95;
function drawNear(){ var R=G3.renderer, P0=G3.state().P, T=window.THREE, rt=new T.WebGLRenderTarget(64,64), cam=new T.OrthographicCamera(-NEAR,NEAR,NEAR,-NEAR,.1,240), fog=G3.scene.fog, nr=fog&&fog.near, fr=fog&&fog.far, k=G3.curve?G3.curve():0;
  cam.up.set(0,0,-1); cam.position.set(P0.px,140,P0.pz); cam.lookAt(P0.px,0,P0.pz); cam.updateMatrixWorld(); if(fog){ fog.near=1e4; fog.far=2e4; }
  try{ if(G3.setCurveOnly) G3.setCurveOnly(0); R.setRenderTarget(rt); R.render(G3.scene,cam); } finally{ R.setRenderTarget(null); if(G3.setCurveOnly) G3.setCurveOnly(k); if(fog){ fog.near=nr; fog.far=fr; } rt.dispose(); } }

/* ── 예전엔 화면이 열린 뒤에 조금씩 하던 일. 끝났는지 이름별로 본다(고장 난 것은 기다리지 않는다) ── */
function pend(l){ return l.filter(function(q){ var m=window[q[0]]; return m&&!q[1](m); }).map(function(q){ return q[0]; }); }
var D1=function(m){ return m.done||m.bad||m.err; };
var FIRST=[['LINEFILL',D1],['GROUNDFIX',D1],['GROUNDMAP',D1],['SOLIDFILL',D1],['CURVEFIX',D1],['SS',function(m){ return !m.link||m.linked||SOLIDFILL.bad; }]],
    THEN=[['ROADSIDE',function(m){ return m.full; }],['LAMPGLOW',D1],['REALTOWN',function(m){ return m.warm||m.err||now()-GO>5000; }],['SCATTER',function(m){ return !m.on||m.stale||m.cells>0; }],['NEARCULL',function(m){ return !m.on||m.ready; }],['SLIM',function(m){ return m.done||m.off; }],['LOD',function(m){ return !m.on||m.n>0; }]];

/* ── 단계 정의 ── */
var GO=0, WARM={R:null,orig:null};
function noDraw(){ var R=window.G3&&G3.renderer; if(!R||WARM.R) return; WARM.R=R; WARM.orig=R.render; R.render=function(s,c){ if(R.getRenderTarget&&R.getRenderTarget()!==null) return WARM.orig.call(R,s,c); }; }
function draw(){ if(WARM.R&&WARM.orig){ WARM.R.render=WARM.orig; WARM.R=null; } }
var STEPS=[
  { id:'world', label:'길 다지는 중…', from:92, to:93, max:5000, run:function(next){
      if(window.ACTCOL&&ACTCOL.ensure) tryDo('actcolEnsure',function(){ ACTCOL.ensure(); });
      tryDo('audio',warmAudio); next(); } },
  { id:'water', label:'물길 살피는 중…', from:93, to:94, max:15000, run:function(next){
      var t0=now(); (function w(){ if(!window.ACT||ACT.ready) return next();
        if(now()-t0>3000&&!window.__renderGo){ window.__renderGo=true; P.info.renderEarly=true; }   // 3초 넘게 안 끝나면 프레임이 필요한 것으로 보고 렌더 시작
        setTimeout(w,40); })(); } },
  { id:'warm', label:'마을 가꾸는 중…', from:94, to:96, max:60000, run:function(next,prog){
      /* 구동 지연 초기화는 update 가 FRAMES 번 돌면 끝난다. 이 동안 실제 GPU 그리기는 생략해(메인 캔버스 한정) 빠르게 돌리고,
         셰이더·텍스처·버퍼 업로드는 다음 단계(compile/initTexture)와 settle 의 실제 그리기 프레임이 맡는다. */
      var R=window.G3&&G3.renderer, orig=R&&R.render, calls=0, t0=now();
      if(R&&orig){ WARM.R=R; WARM.orig=orig; R.render=function(s,c){ if(R.getRenderTarget&&R.getRenderTarget()!==null) return orig.call(R,s,c); calls++; };
        P.info.drawSkipped=true; }
      window.__renderGo=true;
      (function w(){ var fr=R&&orig?calls:frameNo()-0; prog(Math.min(1,fr/FRAMES));
        var ok=fr>=FRAMES && (!window.BUS||!!BUS.ready) && (!window.ROADSMOOTH||!!ROADSMOOTH.done) && (!window.TRAFFIC||!TRAFFIC.routes||!TRAFFIC.routes.length||!!(TRAFFIC.V&&TRAFFIC.V.length)) && (!window.STREETFILL||STREETFILL.done||STREETFILL.bad) && (!window.WALKLIFT||WALKLIFT.ready||WALKLIFT.off);   // 버스 노선·교통 시드·걷는 높이 보정 굽기 완료
        if(ok){ P.info.warmFrames=fr; return next(); } setTimeout(w,30); })(); },
    cleanup:draw },
  /* 차선·충돌·땅 색·잔디·가로수·불빛·솎아내기를 여기서 모두 끝낸다. 예전에는 화면이 열린 뒤 몇십 초 동안 나눠 하느라 잔디가 늦게 돋고 끊겼다 */
  { id:'late', label:'잔디와 나무 심는 중…', from:96, to:98, max:120000, run:function(next,prog){ var all=FIRST.length+THEN.length, t0=now(), tg=0, end=false; noDraw(); P.info.late={};
      (function w(){ if(end) return; var a=pend(FIRST); if(!a.length&&!window.__lateGo){ window.__lateGo=true; tg=GO=now(); P.info.late.first=Math.round(tg-t0); } var b=pend(THEN), c=a.concat(b); prog(1-c.length/all); P.info.late.left=c;
        THEN.forEach(function(q){ if(b.indexOf(q[0])<0&&!P.info.late[q[0]]) P.info.late[q[0]]=Math.round(now()-t0); });
        /* 앞 줄이 끝난 뒤에는 기다림에 끝을 둔다 */ if(tg&&(!b.length||now()-tg>45000)){ end=true; return next(); } setTimeout(w,30); })(); },
    cleanup:function(){ window.__lateGo=true; draw(); } },
  { id:'gpu', label:'불 켜는 중…', from:98, to:99, max:20000, run:function(next,prog){
      tryDo('compile',compileAll); uploadTextures(function(){ tryDo('drawNear',drawNear); next(); },prog); } },
  { id:'settle', label:'마무리하는 중…', from:99, to:100, max:9000, run:function(next,prog){
      if(window.TAXI&&TAXI._dests) tryDo('taxiDests',function(){ TAXI._dests(); });
      if(window.TAXI&&TAXI._acts) tryDo('taxiActs',function(){ TAXI._acts(); });
      var t0=now(), last=sig(), lastChange=now(), f0=frameNo(), fixed=false, changed=false;
      (function w(){ var s=sig(), fr=frameNo()-f0;
        if(!fixed&&window.__luxExt&&window.BLDVAR){ fixed=true; tryDo('bldvarFix',function(){ BLDVAR.fixDup(); BLDVAR.clearDoors(); }); }
        if(s!==last){ last=s; lastChange=now(); changed=true; }
        var quiet=now()-lastChange, el=now()-t0; prog(Math.min(1,Math.max(quiet/700,0)*0.9+(fixed||!window.BLDVAR?0.1:0)));
        if(quiet>=700&&fr>=4&&(fixed||!window.BLDVAR||el>3000)){
          if(changed) tryDo('recompile',compileAll);   // 안정화 중 새로 생긴 재질도 컴파일
          P.info.settleMs=Math.round(el); P.info.sig=s; return next(); }
        setTimeout(w,100); })(); } }
];

P.run=function(ui,done){
  var T0=now(), deadline=T0+MAX_TOTAL;
  function step(i){
    if(i>=STEPS.length){ P.totalMs=Math.round(now()-T0); return done(); }
    var s=STEPS[i], fin=false, t=now(); ui.label(s.label); ui.pct(s.from);
    var capMs=Math.max(0,Math.min(s.max,deadline-now()));
    var capT=setTimeout(function(){ if(fin) return; warn('시간 초과: '+s.id+' ('+Math.round(now()-t)+'ms) — 그대로 진행합니다'); P.timeouts.push(s.id); CANCEL=true; end(); },capMs);
    function end(){ if(fin) return; fin=true; clearTimeout(capT); if(s.cleanup){ try{ s.cleanup(); }catch(e){} } P.ms[s.id]=Math.round(now()-t); ui.pct(s.to); setTimeout(function(){ step(i+1); },0); }
    try{ s.run(end,function(fr){ if(!fin) ui.pct(s.from+(s.to-s.from)*Math.max(0,Math.min(1,fr))); }); }catch(e){ warn(s.id+' 오류: '+(e&&e.message||e)); end(); }
  }
  step(0);
};
})();
