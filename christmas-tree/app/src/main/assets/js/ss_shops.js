/* ss_shops.js — ☕ 성수동에서 문을 열고 들어가는 가게(리드). 방은 마을 가게와 같은 공장(T2.bld)이 만들고, 겉모습은 ss_brick / ss_factories 가 지은 건물을 그대로 쓴다.
 *  마을 배치가 끝난 뒤에 등록한다. BLD_REG 항목에는 ext 표시를 달아 배치 지문에 섞이지 않게 한다.
 */
(function(){
'use strict';
var SS=window.SS; if(!SS||!SS.lots||!window.T2) return; var K=SS.K;
/* [업종(SHOPCAT), 용도(o.use), 몇 곳] — 큰길 앞면에서 고르게 */
var WANT=[['cafe','cafe',7],['bakery','cafe',2],['book','shop',1],['cloth','shop',3],['flower','shop',1],['glasses','shop',1],['photo','craft',1],['hair','craft',1],['craft','craft',1]];
function pick(){ var C=(window.SHOPCAT||{}).C||{}, used={}, names={}, out=[], main=SS.lots.filter(function(o){ return !o.graphic&&(o.street==='main'||o.street==='back'&&o.lod<2)&&(o.kind==='brick'||o.kind==='factory'&&o.cafe)&&o.z>10&&o.z<SS.river-8; });
  WANT.forEach(function(w,wi){ if(!C[w[0]]) return; for(var n=0;n<w[2];n++){ var best=null, bs=-1; main.forEach(function(o){ var g=(SS.signs||{})[o.id]; if(used[o.id]||o.use!==w[1]||g&&names[g.name]) return; var d=1e9; out.forEach(function(q){ d=Math.min(d,Math.hypot(q.o.x-o.x,q.o.z-o.z)); }); var s=Math.min(d,90)+(o.street==='main'?26:0)+(o.kind==='factory'?8:0)-Math.abs(o.z-K.RAIL.z)*.08; if(s>bs){ bs=s; best=o; } }); if(!best) return; used[best.id]=1; if((SS.signs||{})[best.id]) names[SS.signs[best.id].name]=1; out.push({o:best,k:w[0]}); } }); return out; }
/* 어느 필지가 가게인지는 건물을 짓기 전에 정한다(간판 아이콘이 업종을 따라가게) */
var PLAN=null; SS.planShops=function(){ if(PLAN) return; PLAN=pick(); SS.shops=PLAN.map(function(q,i){ var o=q.o, sg=(SS.signs||{})[o.id], dr=SS.w(o,SS.doorU?SS.doorU(o):0,-.5); return {id:'fm_ss'+(i+1),lot:o.id,key:q.k,name:sg&&sg.name||'붉은벽돌 '+(i+1)+'호',x:dr[0],z:dr[1]}; }); };
SS.openShops=function(){ var C=window.SHOPCAT&&SHOPCAT.C; if(!C||!T2.bld||!T2.bld.add) return; SS.planShops();
  PLAN.forEach(function(q,i){ var o=q.o, c=C[q.k], nm=SS.shops[i].name, c0=SS.w(o,0,o.d/2), dr=[SS.shops[i].x,SS.shops[i].z], side=Math.abs(Math.sin(o.yaw))>.5;
    var d={id:'fm_ss'+(i+1),key:q.k,name:nm,e:c[0],x:c0[0],z:c0[1],hw:side?o.d/2:o.w/2,hd:side?o.w/2:o.d/2,exists:true,fixed:1,door:dr,theme:c[1],sub:'성수동 · '+c[3],story:[nm,c[3]+'. 옛 공장 동네 골목의 붉은 벽돌 가게예요.'],who:[c[8].concat()],games:c[6],xf:c[7],st:T2.bld.edit&&T2.bld.edit.stFor?T2.bld.edit.stFor(c[1],c[7]):[],sign:[nm,c[3],c[4][0]]};
    var B=window.BLD_REG, n0=B.length; T2.bld.add(d); for(var j=n0;j<B.length;j++){ B[j].ext=1; B[j].yaw=o.yaw; } if(d._dg){ while(d._dg.children.length) d._dg.remove(d._dg.children[0]); T2.padRing(d._dg,dr[0],dr[1],0xffb84a,SS.gh(dr[0],dr[1])-.03); }
  }); };
})();
