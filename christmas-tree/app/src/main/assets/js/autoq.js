/* autoq.js — 📱 자동 화질: 화면이 계속 버벅이면 3D 해상도를 한 단계씩 낮추고, 한참 여유로우면 되돌린다. window.AUTOQ
 *  화면 배율 1 인 기기(컴퓨터 시험 화면 포함)에서는 아무 일도 하지 않는다. 마지막 단계는 기기에 기억해 다음에 처음부터 부드럽게.
 */
(function(){
'use strict';
var KEY='autoq_v1', max=Math.min(2,window.devicePixelRatio||1), LV=[max,1.6,1.3,1.05].filter(function(v,i){ return i===0||v<max-.1; }), Q=window.AUTOQ={lv:0,levels:LV,ms:33,on:LV.length>1}, last=0, slow=0, calm=0, lock=0, warm=0;
try{ var s=+localStorage.getItem(KEY); if(s>0) Q.lv=Math.min(LV.length-1,s); }catch(e){}
Q.ratio=function(){ return LV[Q.lv]; };
function set(n){ Q.lv=n; try{ localStorage.setItem(KEY,n); }catch(e){} var R=window.G3&&G3.renderer; if(R) R.setPixelRatio(LV[n]); Q.changed=(Q.changed||0)+1; slow=calm=0; warm=1.5; }
/* 그린 프레임마다 한 번. 화면이 꺼졌다 켜진 긴 틈과 장면을 바꾼 직후는 세지 않는다 */
Q.tick=function(){ if(!Q.on) return; var t=performance.now(), d=t-last; last=t; if(d>400||d<4){ warm=1; return; } if(warm>0){ warm-=d/1000; return; } Q.ms+=(d-Q.ms)*.05; var sec=d/1000;
  if(Q.ms>47) { slow+=sec; calm=0; } else { slow=Math.max(0,slow-sec*.5); if(Q.ms<36) calm+=sec; else calm=0; }
  if(slow>4&&Q.lv<LV.length-1){ if(Q.up&&t-Q.up<60000) lock=t+600000; set(Q.lv+1); } else if(calm>45&&Q.lv>0&&t>lock){ Q.up=t; set(Q.lv-1); } };
if(window.G3){ if(Q.on&&Q.lv) G3.renderer.setPixelRatio(LV[Q.lv]); G3.register('autoq',{build:function(){},update:function(){ if(window.__loadDone) Q.tick(); }}); }
})();
