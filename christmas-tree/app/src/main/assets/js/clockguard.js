/* clockguard.js — 🕰️ 휴대폰 날짜를 앞으로 돌렸다가 되돌리면(또는 시계가 잘못 맞춰졌다 고쳐지면) 저장된 시각이 '미래'가 되어
 *  작물이 자라지 않고 편지가 오지 않는다. 마지막으로 본 시각보다 시계가 10분 넘게 뒤로 가면 미래에 찍힌 시각만 같은 폭으로 당긴다.
 *  타임캡슐 여는 날(사용자가 고른 날짜)은 건드리지 않는다. window.CLOCKGUARD {n,check}
 */
(function(){
'use strict';
var KEY='clk_v1', SLACK=600000, DAY=86400000, C=window.CLOCKGUARD={n:0,last:0};
try{ C.last=+localStorage.getItem(KEY)||0; }catch(e){}
function ymd(t){ var d=new Date(t); return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate(); }
function pull(o,now,top,d,lv){ if(!o||typeof o!=='object'||lv>7) return; for(var k in o){ var v=o[k]; if(typeof v==='number'){ if(v>now&&v<=top&&v>1.4e12&&k!=='id'){ o[k]=v-d; C.n++; } } else if(v&&typeof v==='object') pull(v,now,top,d,lv+1); } }
C.check=function(){ var now=Date.now(), last=C.last; if(last&&last-now>SLACK&&window.T2&&T2.data){ var D=T2.data(), a=D.ac, td=ymd(now); C.n=0; pull(D,now,last+DAY,last-now,0);
    if(a){ if(a.mailGen>td){ a.mailGen=td; C.n++; } if(a.ms&&a.ms.last>td){ a.ms.last=td; C.n++; } }
    if(C.n){ T2.persist(); console.info('[clockguard] 미래에 찍힌 시각 '+C.n+'곳을 당김'); } }
  if(now!==last){ C.last=now; try{ localStorage.setItem(KEY,String(now)); }catch(e){} } };
C.check(); setInterval(C.check,20000); document.addEventListener('visibilitychange',function(){ C.check(); });
})();
