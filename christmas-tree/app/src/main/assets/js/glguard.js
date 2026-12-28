/* glguard.js — 🖥️ 앱이 뒤에 있는 동안 휴대폰이 그래픽 메모리를 가져가면 화면이 비어 버린다. 보통은 저절로 되찾지만,
 *  화면을 보고 있는데 5초가 지나도 되찾지 못하면 자리를 저장하고 다시 연다(5분에 한 번까지만). window.GLGUARD {lost,n}
 */
(function(){
'use strict';
if(!window.G3||!G3.renderer) return; var cv=G3.renderer.domElement, G=window.GLGUARD={lost:false,n:0}, t=0, K='glguard_t';
function again(){ clearInterval(t); t=0; try{ var p=+sessionStorage.getItem(K)||0; if(Date.now()-p<300000) return; sessionStorage.setItem(K,String(Date.now())); }catch(e){ return; } try{ if(window.T2) T2.persist(); }catch(e){} location.reload(); }
cv.addEventListener('webglcontextlost',function(){ G.lost=true; G.n++; var s=0; clearInterval(t); t=setInterval(function(){ if(!G.lost){ clearInterval(t); t=0; return; } if(document.hidden) s=0; else if(++s>=5) again(); },1000); });
cv.addEventListener('webglcontextrestored',function(){ G.lost=false; try{ G3.renderer.shadowMap.needsUpdate=true; }catch(e){} });
})();
