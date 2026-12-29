/* ig_core.js — 🎲 실내 미니게임 공용 기반(전역 IG)
 *  건물 안 스테이션(bld_kit 의 K 팩토리)에 새 종류 'ig' 를 더한다: {k:'ig', game:'recipe', set:'bread', e:'🥐', l:'레시피 기억'}
 *  · IG.def({id,e,name,label,rule,start(c)}) 로 게임 등록. start 의 c 는 한 판 동안 쓰는 컨텍스트:
 *      c.box(내용 영역) c.after(ms,fn) c.tick(fn(dt)) c.on(el,ev,fn) c.tone(...) c.hum(...) c.setStage(i,n,txt) c.finish({rate,lines,best})
 *    타이머·rAF·리스너·발진기는 모두 컨텍스트에 등록되어 판이 끝나거나 창을 닫으면 한꺼번에 정리된다(누수 0, IG.stats()로 확인).
 *  · 보상: 등급(S/A/B/C) → 벨, S 는 하루 1번 축제 코인 1개. 같은 게임은 하루 3판까지 전액, 이후 30%. 게임마다 도장 'ig_<id>'.
 *  · 저장: localStorage 'ig_v1' {schemaVersion:1,best,runs,rank,day}  (act_v1 과 같은 방식)
 *  · 소리: WebAudio 합성(AudioContext 는 index.html 이 전역 추적 → 앱이 백그라운드로 가면 자동 정지). 창을 닫으면 suspend.
 */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.T2.cg||!window.T2.bld||!window.T2.bld.K||!window.T2.modal) return;
var T2=window.T2, CG=T2.cg, AX=T2.ac.api, h=AX.h, toast=T2.toast, RND=Math.random;
var IG=window.IG={defs:{},order:[],live:{timers:0,listeners:0,osc:0,raf:0,ctx:0},KEY:'ig_v1',cur:null};
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
IG.clamp=clamp;
IG.stats=function(){ var l=IG.live; return {timers:l.timers,listeners:l.listeners,osc:l.osc,raf:l.raf,ctx:l.ctx}; };

/* ───────── 저장 ───────── */
var SV=null;
function ymd(){ var d=new Date(); return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate(); }
function load(){ if(SV) return SV; var o=null; try{ o=JSON.parse(localStorage.getItem(IG.KEY)||'null'); }catch(e){} if(!o||typeof o!=='object') o={}; o.schemaVersion=1; o.best=o.best||{}; o.runs=o.runs||{}; o.rank=o.rank||{}; o.day=o.day||{d:0,n:{},t:{}}; SV=o; return o; }
function persist(){ try{ localStorage.setItem(IG.KEY,JSON.stringify(SV||load())); }catch(e){} }
IG.save=load; IG.persist=persist;
try{ document.addEventListener('visibilitychange',function(){ if(document.hidden&&SV) persist(); }); }catch(e){}

/* ───────── 소리 ───────── */
var AC=null;
function ac(){ try{ if(!AC) AC=new (window.AudioContext||window.webkitAudioContext)(); if(AC.state==='suspended') AC.resume(); }catch(e){ AC=null; } return AC; }
function sleep(){ try{ if(AC&&AC.state==='running'&&!IG.live.osc) AC.suspend(); }catch(e){} }
function tone(f,d,type,v,delay){ var A=ac(); if(!A) return; try{ var o=A.createOscillator(), g=A.createGain(), t=A.currentTime+(delay||0); o.type=type||'sine'; o.frequency.value=f; g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(v==null?0.16:v,t+0.012); g.gain.exponentialRampToValueAtTime(0.0001,t+(d||0.2)); o.connect(g); g.connect(A.destination); o.start(t); o.stop(t+(d||0.2)+0.05); }catch(e){} }
IG.tone=tone;

/* ───────── 한 판 컨텍스트 ───────── */
function mkCtx(S){
  var c={d:S.d,o:S.o,S:S,dead:false,tm:[],ls:[],fns:[],osc:[],raf:0,st:{}}; IG.live.ctx++;
  c.h=h; c.rnd=RND; c.clamp=clamp;
  c.int=function(n){ return Math.floor(RND()*n); };
  c.pick=function(a){ return a[Math.floor(RND()*a.length)]; };
  c.shuffle=function(a){ a=a.slice(); for(var i=a.length-1;i>0;i--){ var j=Math.floor(RND()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; };
  c.after=function(ms,fn){ var t=setTimeout(function(){ var i=c.tm.indexOf(t); if(i>=0){ c.tm.splice(i,1); IG.live.timers--; } if(!c.dead) fn(); },ms); c.tm.push(t); IG.live.timers++; return t; };
  c.cancel=function(t){ var i=c.tm.indexOf(t); if(i>=0){ clearTimeout(t); c.tm.splice(i,1); IG.live.timers--; } };
  c.on=function(t,ev,fn,opt){ t.addEventListener(ev,fn,opt||false); c.ls.push([t,ev,fn,opt||false]); IG.live.listeners++; };
  c.tick=function(fn){ c.fns.push(fn); if(c.raf) return; var last=performance.now(); IG.live.raf++; c.raf=requestAnimationFrame(function f(n){ if(c.dead) return; c.raf=requestAnimationFrame(f); var dt=Math.max(0,Math.min(0.1,(n-last)/1000)); last=n; for(var i=0;i<c.fns.length;i++){ try{ c.fns[i](dt); }catch(e){ console.warn('[ig]',e); } } }); };
  c.tone=tone;
  c.ok=function(){ tone(660,.09,'triangle',.14); tone(880,.12,'triangle',.12,.07); };
  c.bad=function(){ tone(170,.22,'sawtooth',.1); };
  c.win=function(){ [523,659,784,1047].forEach(function(f,i){ tone(f,.16,'triangle',.14,i*.09); }); };
  c.hum=function(type,vol){ var A=ac(); if(!A) return {f:function(){},v:function(){},stop:function(){}}; var o=A.createOscillator(), g=A.createGain(); o.type=type||'sine'; g.gain.value=0; o.connect(g); g.connect(A.destination); o.start(); var ob={o:o,g:g}; c.osc.push(ob); IG.live.osc++; var base=vol==null?.1:vol;
    var api={f:function(hz){ try{ o.frequency.setTargetAtTime(hz,A.currentTime,.01); }catch(e){} },v:function(x){ try{ g.gain.setTargetAtTime(x*base,A.currentTime,.02); }catch(e){} },stop:function(){ var i=c.osc.indexOf(ob); if(i<0) return; c.osc.splice(i,1); IG.live.osc--; try{ o.stop(); o.disconnect(); g.disconnect(); }catch(e){} }}; return api; };
  c.btn=function(txt,css,fn){ var b=h('button','min-height:46px;min-width:46px;border:0;border-radius:14px;padding:8px 14px;font:800 15px inherit;font-family:inherit;background:#4a8ad0;color:#fff;cursor:pointer;touch-action:manipulation;'+(css||''),txt); b.addEventListener('click',function(e){ e.stopPropagation(); if(!c.dead&&fn) fn(e); }); return b; };
  /* 레이아웃: 위 줄(단계 점 + 안내) / 내용 상자 */
  S.el.innerHTML='';
  var top=h('div','display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px'); c.dots=h('span','font-size:16px;letter-spacing:2px;color:#e0803a'); c.info=h('span','font-weight:800;font-size:13px;text-align:right;color:#6a5a44;flex:1'); top.appendChild(c.dots); top.appendChild(c.info);
  c.box=h('div','position:relative;margin:0 auto;max-width:100%'); c.msg=h('div','min-height:22px;text-align:center;font-weight:800;margin-top:6px;font-size:14px');
  S.el.appendChild(top); S.el.appendChild(c.box); S.el.appendChild(c.msg);
  /* 작은 전화기: 창 아래로 넘치면 그림(또는 글판)을 그만큼 줄여 한 화면에 담는다 */
  function fit(){ if(c.dead) return; var p=S.el; while(p&&p!==document.body&&!/auto|scroll/.test(getComputedStyle(p).overflowY)) p=p.parentElement; if(!p||p===document.body) return; var over=p.scrollHeight-p.clientHeight; if(over<3) return; var cv=c.box.querySelector('canvas');
    if(cv&&cv.offsetHeight>150){ var h0=cv.offsetHeight, w0=c.box.offsetWidth; c.w0=c.w0||w0; c.box.style.width=Math.floor(Math.max(c.w0*.52,w0*(h0-over-3)/h0))+'px'; } else { var h1=c.box.offsetHeight, z=+c.box.style.zoom||1; c.box.style.zoom=Math.max(.74,z*(h1-over-3)/h1).toFixed(3); } }
  var fitT=0; c.fit=function(){ if(fitT) return; fitT=c.after(50,function(){ fitT=0; fit(); }); };
  c.setStage=function(i,n,txt){ c.fit(); var s=''; for(var k=0;k<n;k++) s+=k<i?'●':(k===i?'◉':'○'); c.dots.textContent=s; if(txt!=null) c.info.textContent=txt; };
  c.setInfo=function(t){ c.info.textContent=t; };
  c.say=function(t,col){ c.fit(); c.msg.textContent=t; c.msg.style.color=col||'#4a3a28'; };
  c.finish=function(r){ if(c.dead) return; endCtx(S); result(S,r||{rate:0,lines:[]}); };
  return c;
}
function endCtx(S){ var c=S&&S.c; if(!c||c.dead) return; c.dead=true; IG.live.ctx--; if(c.end){ c.end.forEach(function(f){ try{ f(); }catch(e){} }); c.end.length=0; }
  c.tm.forEach(function(t){ clearTimeout(t); IG.live.timers--; }); c.tm.length=0;
  c.ls.forEach(function(l){ try{ l[0].removeEventListener(l[1],l[2],l[3]); }catch(e){} IG.live.listeners--; }); c.ls.length=0;
  c.osc.slice().forEach(function(ob){ try{ ob.o.stop(); ob.o.disconnect(); ob.g.disconnect(); }catch(e){} IG.live.osc--; }); c.osc.length=0;
  if(c.raf){ cancelAnimationFrame(c.raf); c.raf=0; IG.live.raf--; } c.fns.length=0; sleep(); }

/* ───────── 보상 ───────── */
var RK=['C','B','A','S'], RN=['아쉬워요','좋아요','훌륭해요','완벽해요!'], BELL=[40,100,170,260];
function reward(d,o,rank){ var s=load(), dd=ymd(); if(s.day.d!==dd) s.day={d:dd,n:{},t:{}};
  var n=s.day.n[d.id]||0, pay=n<3?1:.3; s.day.n[d.id]=n+1; s.runs[d.id]=(s.runs[d.id]||0)+1; if(rank>(s.rank[d.id]||0)) s.rank[d.id]=rank;
  var bells=Math.round(BELL[rank]*pay), tok=0; if(rank===3&&pay>=1&&!s.day.t[d.id]){ s.day.t[d.id]=1; tok=1; }
  try{ CG.reward({bells:bells,token:tok,stamp:o&&o.stamp}); }catch(e){}
  var fresh=false; try{ fresh=!!T2.stamp('ig_'+d.id); }catch(e){}
  persist(); return {bells:bells,pay:pay,tok:tok,fresh:fresh,left:Math.max(0,3-n-1)}; }

/* ───────── 화면: 소개 → 플레이 → 결과 ───────── */
function intro(S){ var d=S.d, s=load(), el=S.el; endCtx(S); el.innerHTML='';
  el.appendChild(h('div','text-align:center;font-size:56px;line-height:1.2;margin:2px 0',d.e));
  el.appendChild(h('div','text-align:center;font-weight:900;font-size:18px;margin-bottom:6px',d.name));
  el.appendChild(h('div','background:#fff;border:2px solid #f0e2c8;border-radius:14px;padding:10px 12px;line-height:1.6;font-weight:700;font-size:14px;text-align:center',d.rule));
  var b=s.best[d.id]; el.appendChild(h('div','text-align:center;font-size:12px;color:#8a7a64;margin:8px 0',(d.stages||3)+'단계로 점점 어려워져요'+(b!=null?' · 🏆 최고 기록 '+(d.fmt?d.fmt(b):b):'')+(s.rank[d.id]!=null?' · 최고 등급 '+RK[s.rank[d.id]]:'')));
  var go=T2.btn('▶ 시작','g',function(){ start(S); }); go.style.cssText+=';display:block;width:100%;min-height:48px;margin:6px 0'; el.appendChild(go); }
function start(S){ var c=mkCtx(S); S.c=c; try{ ac(); S.d.start(c); }catch(e){ console.warn('[ig] start',e); endCtx(S); toast('게임을 열 수 없어요'); try{ S.api.close(); }catch(e2){} } }
function result(S,r){ var d=S.d, s=load(), el=S.el, rate=clamp(r.rate||0,0,1), rank=rate>=.9?3:rate>=.7?2:rate>=.45?1:0, o=S.o;
  var rw=reward(d,o,rank), nb=false, bv=r.best; if(bv&&bv.val!=null){ var old=s.best[d.id]; if(old==null||(bv.higher===false?bv.val<old:bv.val>old)){ s.best[d.id]=bv.val; nb=true; persist(); } }
  el.innerHTML=''; try{ rank>=2?T2.confetti(14):0; rank>=2?[523,659,784,1047].forEach(function(f,i){ tone(f,.18,'triangle',.14,i*.1); }):tone(330,.25,'triangle',.12); }catch(e){}
  el.appendChild(h('div','text-align:center;font-size:64px;font-weight:900;line-height:1.1;color:'+['#8a8a96','#4a8ad0','#e0803a','#e0b020'][rank],RK[rank]));
  el.appendChild(h('div','text-align:center;font-weight:900;font-size:16px;margin-bottom:6px',RN[rank]+' · '+Math.round(rate*100)+'점'));
  var L=(r.lines||[]).slice(); L.push('🔔 벨 +'+rw.bells+(rw.pay<1?' (오늘 많이 했어요 · 30%)':'')); if(rw.tok) L.push('🎟️ 축제 코인 +1'); if(rw.fresh) L.push('🎫 새 도장: '+d.e+' '+d.name); if(nb) L.push('🏆 최고 기록 갱신!');
  el.appendChild(h('div','background:#fff;border:2px solid #f0e2c8;border-radius:14px;padding:10px 12px;line-height:1.8;font-weight:800;font-size:14px;text-align:center',L.join('<br>')));
  var row=h('div','display:flex;gap:8px;margin-top:10px'); var again=T2.btn('🔁 다시 하기','g',function(){ start(S); }), out=T2.btn('나가기','k',function(){ S.api.close(); }); [again,out].forEach(function(b){ b.style.cssText+=';flex:1;min-height:48px;margin:0'; row.appendChild(b); }); el.appendChild(row); S.last={rank:rank,rate:rate,rw:rw}; IG.last=S.last; }

IG.def=function(d){ IG.defs[d.id]=d; IG.order.push(d.id); try{ T2.STAMPS.push(['ig_'+d.id,d.e,d.name,'실내 게임 "'+d.name+'" 해 보기']); }catch(e){} return d; };
IG.play=function(id,o){ var d=IG.defs[id]; if(!d){ toast('준비 중이에요'); return false; } if(T2.anyModal()) return false; o=o||{};
  T2.modal(d.e+' '+(o.title||d.name),function(el,api){ var S=IG.cur={d:d,o:o,el:el,api:api,c:null}; intro(S); },{sticky:true,onClose:function(){ var S=IG.cur; endCtx(S); IG.cur=null; sleep(); }}); return true; };
/* 시험·점검용: 소개 없이 바로 시작 */
IG.startNow=function(){ var S=IG.cur; if(S) start(S); };

/* ───────── 스테이션 종류 'ig' (bld_kit 의 K 에 추가) ───────── */
var K=T2.bld.K; K.ig=function(o){ return function(){ IG.play(o.game,{stamp:o.stamp,set:o.set,title:o.title}); }; };
/* 직접 지은 건물 시설 목록(bld_edit FAC)에도 노출 → 게임 등록이 끝난 뒤 ig_hook.js 가 채운다 */
})();
