/* josa.js — "볼링장이(가)" 처럼 적힌 조사를 앞 글자 받침에 맞춰 고른다. window.JOSA(글) → 글 */
(function(){
'use strict';
var P=[['이(가)','이','가'],['가(이)','이','가'],['을(를)','을','를'],['를(을)','을','를'],['은(는)','은','는'],['는(은)','은','는'],['와(과)','과','와'],['과(와)','과','와'],['(으)로','으로','로'],['(이)','이','']];
var NUM={0:1,1:1,2:0,3:1,4:0,5:0,6:1,7:1,8:1,9:0}, LL={1:1,7:1,8:1}, ENG=/(?:[lmnLMN]|[bcdfgkptBCDFGKPT]k?|ng|NG)$/;
/* 받침: 0 없음 · 1 있음 · 2 ㄹ */
function bat(w){ w=w.replace(/<[^>]*>/g,'').replace(/[\s'"’”»」』)\]!?.,~·…♥⭐\uFE0F\u200D]+$/,''); var c=w.charCodeAt(w.length-1); if(!w) return 0; if(c>=0xAC00&&c<=0xD7A3){ var j=(c-0xAC00)%28; return j===0?0:j===8?2:1; } var d=w[w.length-1]; if(NUM[d]!==undefined) return LL[d]?2:NUM[d]; if(/[A-Za-z]/.test(d)) return /[lL]$/.test(w)?2:/[mnMN]$|ng$|NG$/.test(w)?1:0; return 0; }
window.JOSA=function(s){ if(typeof s!=='string'||s.indexOf('(')<0) return s; for(var i=0;i<P.length;i++){ var p=P[i], k; while((k=s.indexOf(p[0]))>=0){ var b=k?bat(s.slice(Math.max(0,k-60),k)):0; s=s.slice(0,k).replace(/([가-힣A-Za-z0-9])\s+$/,'$1')+(p[0]==='(으)로'?(b===1?p[1]:p[2]):(b?p[1]:p[2]))+s.slice(k+p[0].length); } } return s; };
try{ var c0=window.confirm; window.confirm=function(t){ return c0.call(window,window.JOSA(String(t))); }; }catch(e){}
})();
