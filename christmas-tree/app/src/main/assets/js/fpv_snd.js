/* fpv_snd.js — 🔊 1인칭으로 탈 때의 소리: 노면 구르는 소리(속도·젖은 길·풀밭), 바람, 이음매를 넘는 '턱', 깜빡이 딸깍.
 *  엔진음은 drivefx.js 가 낸다. AudioContext 는 index.html 이 추적하므로 앱이 뒤로 가면 함께 멈춘다. */
(function(){
'use strict';
if(!window.G3) return; var AC=null, N=null, road=null, rf=null, wind=null, wf=null, last=0, blk=-1, dist=0, dead=false;
function init(){ if(AC||dead) return; try{ AC=(window.T2&&T2._ac)||new (window.AudioContext||window.webkitAudioContext)(); if(window.T2&&!T2._ac) T2._ac=AC; var len=AC.sampleRate*2, b=AC.createBuffer(1,len,AC.sampleRate), d=b.getChannelData(0), p=0; for(var i=0;i<len;i++){ p=p*.92+(Math.random()*2-1)*.08; d[i]=p*3; } N=AC.createBufferSource(); N.buffer=b; N.loop=true;
    rf=AC.createBiquadFilter(); rf.type='lowpass'; rf.frequency.value=300; road=AC.createGain(); road.gain.value=0; N.connect(rf); rf.connect(road); road.connect(AC.destination); wf=AC.createBiquadFilter(); wf.type='bandpass'; wf.frequency.value=700; wf.Q.value=.6; wind=AC.createGain(); wind.gain.value=0; N.connect(wf); wf.connect(wind); wind.connect(AC.destination); N.start(); }catch(e){ dead=true; } }
function tick(f,v,len){ if(!AC) return; try{ var t=AC.currentTime, o=AC.createOscillator(), g=AC.createGain(); o.type='square'; o.frequency.value=f; g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.0001,t+len); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+len+.02); }catch(e){} }
var OPEN={bike:1,tbike:1,kick:1,tkick:1,moto:1,scooter:1}, GROUND={car:1,taxi:1,bus:1};
if(window.FPV) FPV.beep=function(){ init(); tick(1750,.05,.08); };
window.G3.register('fpv_snd',{build:function(){},update:function(dt){ var F=window.FPV, on=!!(F&&F.on), k=on?F.kind:null, op=OPEN[k], gr=GROUND[k]||op; if(on&&gr) init(); if(!AC||!road) return; var t=AC.currentTime, v=on&&gr?Math.abs(F.speed||0):0; if(t-last>.06||v===0&&last){ last=v?t:0; var W=window.WEATHER, wet=W&&(W.kind==='rain'||W.kind==='storm')?1:0; road.gain.setTargetAtTime(v?Math.min(.10,.010+v*.008)*(op?.7:1)*(1+wet*.5):0,t,.12); rf.frequency.setTargetAtTime(160+v*55+wet*900,t,.12); wind.gain.setTargetAtTime(v>2?Math.min(.06,(v-2)*(op?.008:.0025)):0,t,.15); wf.frequency.setTargetAtTime(420+v*70,t,.2); }
  if(!on||!GROUND[k]) return; dist+=v*dt; if(dist>17){ dist=0; if(v>3){ tick(58,.05,.07); } }
  var st=F.steer||0; if(Math.abs(st)>.45&&(k==='car')&&v>.3){ var h=((F.t*2.6)%1)<.5?1:0; if(h!==blk){ blk=h; tick(h?1500:1150,.012,.018); } } else blk=-1; }});
})();
