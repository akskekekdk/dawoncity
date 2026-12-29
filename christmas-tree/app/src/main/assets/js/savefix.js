/* savefix.js — 🩹 저장이 깨져 있어도 앱이 열리게: 다른 모듈이 읽기 전에 저장 형식을 한 번 훑는다.
 *  · 읽을 수 없는 저장(글자가 잘림·배열 자리에 숫자 등) → 백업(<키>_bak)의 같은 자리로 되살리고, 백업도 없으면 그 자리만 비운다(나머지는 그대로).
 *  · 고친 저장의 원본은 <키>_bad 에 하나만 남긴다(200KB 이하일 때). 멀쩡한 저장은 건드리지 않는다.
 *  규칙: 'o' 사전 · 'a' 목록 · 'n' 숫자 · 's' 글자 · 'O' 사전의 사전 · 'A' 사전의 목록 · 'P' x,z 가 있는 목록 · 'N' 숫자 사전 · {…} 안쪽 규칙(_:값이 될 규칙)
 */
(function(){
'use strict';
var DAY={d:null,n:'N'}, SPEC={
 town2_v1:{stamps:'o',fish:'o',photos:'A',best:'o',titles:'o',rides:'N',jobs:'O',lm:'o',
  ac:{bells:'n',bag:'N',bugs:'o',don:'o',placed:'P',got:{k:'o'},tn:{wk:'n',qty:'n',paid:'n'},mil:'o',st:'N',rec:'o',fseen:'o',mails:'A',mailGen:'n',gd:'o',buff:'N',vil:'O',fdex:'o',tl:'o',coll:'o',ms:{last:'n',n:'n'},
   bgm:{vol:'n',mode:'s'},fa:{own:'o',wear:{P:'o',M3:'o'},dye:'o',who:'s'},
   cz:{wear:'o',ward:'o',col:'o',tiles:'P',ach:'o',album:'a',q:{base:'N',done:'o',ids:'a',wbase:'N'},dream:'o',farm:{plots:'L'},live:{ani:'A',pets:'A'},home:{w:'n',f:'n',ow:'o',of:'o',ml:'n'},gal:'o',locks:'a'}}},
 act_v1:{best:'o',runs:'o',lv:'o',day:DAY}, ig_v1:{best:'o',runs:'o',rank:'o',day:{n:'o',t:'o'}},
 capsule_v1:{L:'A'}, cave3d_v1:{_:{s:'a',n:'n',t:'n'}}, bedit1:{ov:'O',nw:'P'}, paint1:{fills:'A',dec:'o'}, home_layout:{rooms:'o'}, fpv_v1:{}, autoq_v1:{} };
/* 고친 값을 적는다. 저장 공간이 가득 차 못 적으면 이번에 켜 있는 동안만 고친 값을 읽게 한다(다시 적히는 순간 풀린다) */
var MEM=null;
function keep(k,t){ try{ localStorage.setItem(k,t); }catch(e){ if(!MEM){ MEM={}; var SP=Storage.prototype, g=SP.getItem, w=SP.setItem; SP.getItem=function(q){ return this===localStorage&&MEM[q]!==undefined?MEM[q]:g.call(this,q); }; SP.setItem=function(q,v){ w.call(this,q,v); if(this===localStorage) delete MEM[q]; }; } MEM[k]=t; } }
var LOG=[]; window.SAVEFIX={log:LOG,spec:SPEC};
function isO(v){ return !!v&&typeof v==='object'&&!Array.isArray(v); } function num(v){ return typeof v==='number'&&isFinite(v); }
function ok(v,r){ if(r===null) return true; if(typeof r==='object'||/[oON]/.test(r)) return isO(v); if(/[aAPL]/.test(r)) return Array.isArray(v); return r==='n'?num(v):typeof v==='string'; }
/* v 를 규칙 r 에 맞춘다. b = 백업의 같은 자리. 고친 자리는 path 로 적는다 */
function fix(v,r,b,path){ var k, n;
 if(!ok(v,r)){ LOG.push(path); if(b!==undefined&&ok(b,r)) v=JSON.parse(JSON.stringify(b)); else return undefined; b=undefined; }
 if(r===null||r==='n'||r==='s'||r==='o'||r==='a') return v;
 if(r==='O'||r==='N'){ for(k in v) if(r==='O'?!isO(v[k]):!(num(v[k])||typeof v[k]==='boolean')){ LOG.push(path+'.'+k); delete v[k]; } return v; }
 if(typeof r==='string'){ n=v.length; v=r==='L'?v.map(function(q){ return isO(q)?q:null; }):v.filter(function(q){ return isO(q)&&(r!=='P'||(num(q.x)&&num(q.z))); }); if(v.length!==n) LOG.push(path+'[−'+(n-v.length)+']'); return v; }
 for(k in (r._?v:r)){ if(!(k in v)||v[k]===undefined) continue; n=fix(v[k],r._||r[k],isO(b)?b[k]:undefined,path+'.'+k); if(n===undefined) delete v[k]; else v[k]=n; } return v; }
function read(k){ var t=null; try{ t=localStorage.getItem(k); }catch(e){} if(t==null) return [null,undefined]; try{ return [t,JSON.parse(t)]; }catch(e){ return [t,undefined]; } }
SAVEFIX.run=function(){ Object.keys(SPEC).forEach(function(k){ try{ var m=read(k); if(m[0]==null) return; var b=read(k+'_bak')[1], n0=LOG.length, v=fix(m[1],SPEC[k],b,k); if(LOG.length===n0) return;
  try{ if(m[0].length<200000) localStorage.setItem(k+'_bad',m[0]); }catch(e){}
  if(v===undefined) localStorage.removeItem(k); else keep(k,JSON.stringify(v)); }catch(e){ console.warn('[savefix]',k,e); } });
 if(LOG.length) console.info('[savefix] 고친 자리 '+LOG.length+': '+LOG.slice(0,12).join(', ')); return LOG; };
SAVEFIX.run();
})();
