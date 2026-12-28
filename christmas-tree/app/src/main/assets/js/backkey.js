/* backkey.js — ◀️ 휴대폰의 뒤로 가기: 열린 창 → 동굴·탈것·건물 순서로 한 단계씩 나온다. 마을에서는 두 번 눌러야 앱이 닫힌다.
 *  MainActivity.onBackPressed 가 window.__onBack() 을 부른다. 1 을 돌려주면 여기서 처리한 것, 0 이면 앱을 닫는다.
 */
(function(){
'use strict';
var last=0, X=/^(✕|✖|×|닫기|나가기|그만|그만하기|그만두기|돌아가기|(✕|✖|×|←|🚪) ?(닫기|나가기|그만|그만하기|돌아가기))$/;
var B=/^(✕|✖|×)? ?(끝|끝내기|취소)$/;   /* 도구 모음(칠하기·길 깔기·가구 들기)을 끝내는 단추. 상태 글씨와 헷갈리지 않게 진짜 단추만 */
function top(e){ var r=e.getBoundingClientRect(); if(r.width<4||r.height<4) return false; var x=r.left+r.width/2, y=r.top+r.height/2; if(x<0||y<0||x>innerWidth||y>innerHeight) return false; var t=document.elementFromPoint(x,y); return !!t&&(t===e||e.contains(t)); }
function pick(){ var L=document.querySelectorAll('button,[role=button],div,span'), i, e, s; for(i=L.length-1;i>=0;i--){ e=L[i]; if(e.id==='btnExit'||e.id==='btnCarExit'||e.children.length>1) continue; s=(e.textContent||'').trim(); if(s.length>9||!X.test(s)&&!(e.tagName==='BUTTON'&&!e.disabled&&B.test(s))||e.offsetParent===null&&getComputedStyle(e).position!=='fixed') continue; if(top(e)) return e; } return null; }
function shown(id){ var e=document.getElementById(id); return e&&!e.hidden&&getComputedStyle(e).display!=='none'?e:null; }
window.__onBack=function(){ try{ if(!window.__loadDone) return 0; var e;
  if(window.CAVE3D&&CAVE3D.on){ CAVE3D.back(); return 1; }
  if(window.CAVE3D&&CAVE3D.busy&&CAVE3D.busy()) return 1;   /* 동굴을 준비하는 동안 누른 뒤로는 앱 닫기로 넘어가지 않게 */
  if((e=pick())){ e.click(); return 1; }
  if(window.HOMEUI&&HOMEUI.editing){ HOMEUI.closeEdit(); return 1; }
  if(typeof emoteOpen!=='undefined'&&emoteOpen){ emoteOpen=false; return 1; }
  if(shown('actMenu')){ document.getElementById('btnAct').click(); return 1; }
  if((e=shown('btnCarExit'))){ e.click(); return 1; }
  if(typeof MODE!=='undefined'&&MODE!=='hub'){ if((e=shown('btnExit'))) e.click(); return 1; }
  if(typeof mapLvl!=='undefined'&&mapLvl===2){ mapLvl=0; return 1; }   // 크게 펼친 지도를 먼저 접는다
  var n=Date.now(); if(n-last<2200) return 0; last=n; if(window.T2) T2.toast('한 번 더 누르면 앱을 닫아요'); return 1; }catch(er){ console.warn('[backkey]',er); return 0; } };
})();
