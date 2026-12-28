/* textsize.js — 🔠 글자 크기: 보통·크게·아주 크게. 📒 수첩 → [🔠 글자]. 저장 'textsize_v1'
 *  창(.t2b)은 통째로 확대해 줄이 다시 나뉘게 하고, 화면에 바로 그리는 글자(캔버스)는 22px 이하만 키운다.
 */
(function(){
'use strict';
var KEY='textsize_v1', SZ=[['보통',1,1],['크게',1.18,1.16],['아주 크게',1.38,1.3]], cur=0, X=window.TEXTSIZE={sizes:SZ};
/* 고른 적이 없으면 휴대폰 설정의 글자 크기를 따른다(앱은 글자를 따로 키우지 않게 고정해 두 번 커지지 않는다) */
function sys(){ try{ var f=window.AndroidApp&&AndroidApp.fontScale?+AndroidApp.fontScale():1; return f>=1.25?2:f>=1.1?1:0; }catch(e){ return 0; } }
try{ var s0=localStorage.getItem(KEY); cur=s0==null?sys():Math.max(0,Math.min(2,+s0||0)); }catch(e){}
var st=document.createElement('style'); document.head.appendChild(st);
function css(){ var z=SZ[cur][1], h=SZ[cur][2]; document.documentElement.dataset.fs=cur; st.textContent=cur?'.t2b,.t2h{zoom:'+z+'}.t2tab{font-size:'+Math.round(13*h)+'px!important}#axHud,#axWarn,#jobHud,#t2chip,#bldName,#rideHud,#bgmName,#btnTalk{zoom:'+h+'}#jobHud{max-width:min('+(46/h).toFixed(1)+'vw,250px)!important;top:calc((env(safe-area-inset-top,0px) + 112px)/'+h+')!important}@media (orientation:landscape){#jobHud{max-width:min('+(30/h).toFixed(1)+'vw,250px)!important;top:calc((env(safe-area-inset-top,0px) + 58px)/'+h+')!important}}#axHud{max-width:'+(86/h).toFixed(1)+'vw!important}#bldName{max-width:min('+(74/h).toFixed(1)+'vw,'+Math.round(340/h)+'px)!important}#jobBtn{font-size:'+Math.round(17*h)+'px!important}':''; }
/* 캔버스 글자 */
function hook(){ var c; try{ c=ctx; }catch(e){ return; } if(!c||c.__fs) return; var d=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'font'); if(!d||!d.set) return; c.__fs=1; Object.defineProperty(c,'font',{configurable:true,get:function(){ return d.get.call(c); },set:function(v){ if(cur&&!X.raw) v=String(v).replace(/(\d+(?:\.\d+)?)px/,function(m,n){ n=+n; return n<=22?(n*SZ[cur][2]).toFixed(1)+'px':m; }); d.set.call(c,v); }}); }
X.set=function(n){ cur=n; try{ localStorage.setItem(KEY,String(n)); }catch(e){} css(); }; X.get=function(){ return cur; };
css(); hook(); if(window.T2){ T2.tabs.textsize={label:'🔠 글자',render:function(el,api){ function draw(){ el.innerHTML='<div style="font-weight:900;margin-bottom:4px">글자 크기</div><div style="font-size:13px;color:#8a7a64;margin-bottom:10px;line-height:1.6">창과 안내판, 화면 위 글자가 함께 커져요. 바꾸면 바로 적용돼요.</div>'; SZ.forEach(function(s,i){ var b=T2.btn((i===cur?'✔ ':'')+s[0],i===cur?'g':'k',function(){ X.set(i); draw(); }); b.style.cssText+='display:block;width:100%;min-height:52px;margin:0 0 8px;font-size:'+[15,18,21][i]+'px'; el.appendChild(b); }); var p=document.createElement('div'); p.style.cssText='background:#fff;border:2px solid #f0e2c8;border-radius:12px;padding:10px;font-size:14px;line-height:1.6'; p.textContent='미리보기 · 오늘은 호숫가에서 붕어빵을 먹었어요.'; el.appendChild(p); } draw(); }}; }
if(window.G3&&G3.register){ var n=0; G3.register('textsize',{build:function(){},update:function(){ if(n<3){ n++; hook(); } }}); }
})();
