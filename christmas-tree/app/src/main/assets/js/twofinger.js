/* twofinger.js — ✌️ 한 손가락으로 걷거나 운전하면서 다른 손가락으로 단추를 누를 수 있게 한다.
 *  전화기 브라우저는 두 번째 손가락에는 click 을 만들지 않는다 → 걷는 동안에는 말 걸기·행동·내리기 단추가 먹지 않았다.
 *  두 번째 손가락이 같은 단추에서 짧게 눌렀다 떼어지면 click 을 대신 보낸다(진짜 click 이 오면 보내지 않는다).
 */
(function(){
'use strict';
var D=new Map(), last=null, lastT=0;
addEventListener('pointerdown',function(e){ if(e.isPrimary!==false||e.pointerType==='mouse'||!e.target||e.target.tagName==='CANVAS') return; D.set(e.pointerId,{t:e.target,x:e.clientX,y:e.clientY,n:performance.now()}); },true);
addEventListener('pointercancel',function(e){ D.delete(e.pointerId); },true);
addEventListener('click',function(e){ last=e.target; lastT=performance.now(); },true);
addEventListener('pointerup',function(e){ var d=D.get(e.pointerId); if(!d) return; D.delete(e.pointerId); if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>16||performance.now()-d.n>900) return; var u=performance.now();
  setTimeout(function(){ if(last===d.t&&lastT>=u||!d.t.isConnected) return; var b=d.t.closest?d.t.closest('button'):null; if(b&&b.disabled) return; if(d.t.click) d.t.click(); else d.t.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})); },40); },true);
window.TWOFINGER=1;
})();
