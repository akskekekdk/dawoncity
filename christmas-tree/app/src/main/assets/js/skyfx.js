/* skyfx.js — ① 흐르는 구름 그림자(곡면 셰이더 안에서 처리, 추가 드로우콜 0, 64x64 텍스처 1장)
 *            ② 일출/일몰 햇빛 번짐(DOM 그라디언트 1장, WebGL 비용 0)
 * 기법 아이디어: 젤다 BotW·동물의 숲처럼 땅 위를 천천히 지나가는 구름 그림자, 골든아워의 부드러운 빛 번짐.
 * 구름 그림자 셰이더는 engine.js curveMat 에 있고, 여기서는 텍스처와 세기만 채운다.
 * 끄기: window.GFX.cloudShadow=false, window.GFX.sunGlow=false
 */
(function(){
'use strict';
if(!window.G3) return;
var T=THREE; window.GFX=window.GFX||{}; if(GFX.cloudShadow==null) GFX.cloudShadow=true; if(GFX.sunGlow==null) GFX.sunGlow=true;
/* 구름 숨김(참조 카운트 방식): GFX.hideClouds('사유', true/false). 이동 수단 탑승 중에는 구름·구름 그림자가 시야를 가리지 않게 한다.
 *  구름 메시는 life.js 가 GFX.cloudMesh 로 내놓는다. 날씨·시간대의 구름 설정은 건드리지 않고 표시만 끈다. */
GFX._ch=GFX._ch||{}; GFX.cloudsHidden=false;
GFX.hideClouds=function(reason,on){ if(on) GFX._ch[reason]=true; else delete GFX._ch[reason]; var h=false; for(var k in GFX._ch){ h=true; break; } GFX.cloudsHidden=h; if(GFX.cloudMesh) GFX.cloudMesh.visible=!h; };
function rideState(){ var A=window.ACT, w=window; return { act:!!(A&&A.riding), balloon:!!(w.BALLOON&&BALLOON.riding), taxi:!!(w.TAXI&&TAXI.active), bus:!!(w.RIDE&&RIDE.riding), car:!!(w.CAR&&CAR.driving), boat:!!(w.BOAT&&BOAT.riding) }; }
/* 탑승 상태 속성에 접근자를 씌워, 값이 바뀌는 순간 곧바로 구름을 끄고 켠다(폴링 대기 없음). 해당 모듈 파일은 수정하지 않는다. */
var WRAPPED={};
function wrapFlag(objName,prop,reason){ var o=window[objName]; if(!o||WRAPPED[reason]) return; var v=!!o[prop];
  try{ Object.defineProperty(o,prop,{configurable:true,enumerable:true,get:function(){ return v; },set:function(x){ v=x; GFX.hideClouds(reason,!!x); }}); WRAPPED[reason]=true; GFX.hideClouds(reason,v); }catch(e){} }
function installWraps(){ wrapFlag('TAXI','active','ride_taxi'); wrapFlag('RIDE','riding','ride_bus'); wrapFlag('CAR','driving','ride_car'); wrapFlag('BOAT','riding','ride_boat'); wrapFlag('BALLOON','riding','ride_balloon'); }
setInterval(function(){ installWraps(); var r=rideState(); for(var k in r) GFX.hideClouds('ride_'+k,r[k]); if(GFX.cloudMesh&&GFX.cloudMesh.visible===GFX.cloudsHidden) GFX.cloudMesh.visible=!GFX.cloudsHidden; },100);   // 접근자를 못 씌운 경우를 대비한 보조 폴링
var strength=0, clock=0, glow=null, lastOp=-1, lastX='', bgSide='', mode='hub';
// 이어붙여도 끊기지 않는(타일) 값 노이즈 fbm → 64x64 R 채널
function makeTex(){
  var N=64, d=new Uint8Array(N*N*4), seed=1337;
  function rnd(i){ var x=Math.sin(i*127.1+seed*311.7)*43758.5453; return x-Math.floor(x); }
  function lat(cells,ox){ var g=[]; for(var i=0;i<cells*cells;i++) g.push(rnd(i+ox)); return g; }
  var oct=[[4,0,0.55],[8,500,0.30],[16,900,0.15]], lats=oct.map(function(o){ return lat(o[0],o[1]); });
  function samp(o,li,u,v){ var c=o[0], fx=u*c, fy=v*c, x0=Math.floor(fx), y0=Math.floor(fy), tx=fx-x0, ty=fy-y0;
    tx=tx*tx*(3-2*tx); ty=ty*ty*(3-2*ty); var g=lats[li], x1=(x0+1)%c, y1=(y0+1)%c; x0%=c; y0%=c;
    var a=g[y0*c+x0], b=g[y0*c+x1], e=g[y1*c+x0], f=g[y1*c+x1]; return (a+(b-a)*tx)*(1-ty)+(e+(f-e)*tx)*ty; }
  var mn=9, mx=-9, raw=new Float32Array(N*N);
  for(var y=0;y<N;y++) for(var x=0;x<N;x++){ var v=0; for(var k=0;k<3;k++) v+=samp(oct[k],k,x/N,y/N)*oct[k][2]; raw[y*N+x]=v; mn=Math.min(mn,v); mx=Math.max(mx,v); }
  // 순위 정규화(히스토그램 균등화): 어디를 보든 값이 고르게 분포해 그림자 면적이 일정(약 35%)
  var idx=[]; for(var i=0;i<N*N;i++) idx.push(i); idx.sort(function(a,b){ return raw[a]-raw[b]; });
  for(var r=0;r<idx.length;r++){ var qq=Math.round(r/(N*N-1)*255), o=idx[r]*4; d[o]=qq; d[o+1]=qq; d[o+2]=qq; d[o+3]=255; }
  var t=new T.DataTexture(d,N,N,T.RGBAFormat); t.wrapS=t.wrapT=T.RepeatWrapping; t.magFilter=T.LinearFilter; t.minFilter=T.LinearFilter; t.generateMipmaps=false; t.needsUpdate=true; return t;
}
function sstep(a,b,x){ x=Math.max(0,Math.min(1,(x-a)/(b-a))); return x*x*(3-2*x); }
G3.register('skyfx',{
  build:function(G){
    G.cloudShadow.tex.value=makeTex();
    glow=document.createElement('div'); glow.id='skyGlow';
    glow.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2;opacity:0;display:none;will-change:opacity';
    document.body.appendChild(glow);
    setInterval(function(){ var m=window.engine3d?engine3d.mode():'hub'; if(m!==mode){ mode=m; if(m!=='hub'){ glow.style.display='none'; lastOp=-1; } } },400);
  },
  update:function(dt,G){
    dt=Math.min(dt||0.016,0.1); var hub=G.state().MODE==='hub', na=G.night(), W=window.WEATHER, wk=W?W.kind:'clear', wf=1;
    // 날씨: 맑음 0.85 / 구름 많음 1 / 그 외(비·안개·눈·뇌우)는 하늘이 전부 흐려서 뚜렷한 그림자 없음
    var want=(wk==='clear')?0.85:(wk==='cloudy')?1:0.1;
    var tgt=(GFX.cloudShadow&&hub&&!GFX.cloudsHidden)?want*(1-sstep(0.35,0.9,na)):0;       // 밤엔 그림자 없음
    if(GFX.cloudsHidden){ strength=0; tgt=0; }
    strength+=(tgt-strength)*Math.min(1,dt*0.8);
    clock+=dt*(wk==='storm'?3:1);
    var u=G.cloudShadow.u.value; u.x=clock; u.y=strength*0.75;
    // 햇빛 번짐: 일출은 오른쪽 위, 일몰은 왼쪽 위(화면 좌우 반전 고려 없이 연출용)
    var S=window.SKYTOD, op=0, side='';
    if(GFX.sunGlow&&GFX.tod!==false&&S&&hub){ var g=S.g*(1-na*0.5)*(wk==='clear'||wk==='cloudy'?1:0.35); op=Math.min(0.65,g*0.8); side=S.dawn>S.dusk?'80% -8%':'18% -8%'; }
    op=Math.round(op*50)/50;
    if(op!==lastOp||side!==lastX){
      if(op<=0.01){ glow.style.display='none'; }
      else { glow.style.display='block'; glow.style.opacity=op;
        if(side!==bgSide){ bgSide=side; glow.style.background='radial-gradient(ellipse 85% 65% at '+side+', rgba(255,214,150,.95) 0%, rgba(255,170,120,.45) 38%, rgba(255,150,130,0) 72%), linear-gradient(to top, rgba(255,170,110,.22), rgba(255,170,110,0) 38%)'; } }
      lastOp=op; lastX=side; }
  }
});
})();
