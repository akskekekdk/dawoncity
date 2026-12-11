/* freeplay.js — 퀘스트·가이드·마일리지 제거 (자유 플레이) */
(function(){ 'use strict'; if(!window.T2||!T2.ac) return; var X=T2.ac.api; try{ delete X.Tabs.quest; delete X.Tabs.guide; delete X.Tabs.mil; }catch(e){} try{ if(X.GUIDE) X.GUIDE.length=0; }catch(e){}
  // 가이드 말풍선(📋 …) 제거: 남아 있으면 지운다
  setInterval(function(){ var el=document.querySelectorAll('span'); for(var i=0;i<el.length;i++){ var s=el[i]; if(s.textContent&&s.textContent.indexOf('📋')===0&&s.parentNode&&s.parentNode.id!=='x'){ var br=s.previousSibling; if(br&&br.nodeName==='BR') br.remove(); s.remove(); } } },800); })();
