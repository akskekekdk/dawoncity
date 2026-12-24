/* ig_hook.js — 🎲 실내 미니게임을 건물에 나눠 붙인다 (ig_core / ig_a / ig_b / ig_c 가 먼저 로드되어야 함)
 *  · 건물 정의(T2.bld.defs)의 st(스테이션 목록)를 방이 만들어지기 전에 손본다. 건물 외관·위치·문은 건드리지 않는다.
 *  · 마을 상점(fm_*, 37가지 업종)은 업종마다 서로 다른 대표 게임을 갖는다.
 *  · 그 밖의 건물은 "이름만 바뀐 똑같은 게임"(퀴즈 / 만들기 타이밍바 / 카드 짝맞추기 / 두더지 / 다트)을 업종에 맞는 새 게임으로 바꾼다.
 *    내용이 따로 쓰인 고유 게임(총안 활쏘기·페널티킥·방탈출 등)은 그대로 둔다.
 *  · 보상/저장 키는 기존 그대로(스테이션 stamp 'bl_<id>' 유지) + 게임별 도장 ig_<id>. 직접 지은 건물 시설 목록(bld_edit FAC)에도 노출.
 */
(function(){
'use strict';
if(!window.IG||!window.T2||!window.T2.bld||!window.T2.bld.defs||!window.IG.defs.recipe) return;
var IG=window.IG, T2=window.T2, BL=T2.bld, DEFS=BL.defs;
function hash(s){ var x=7; s=String(s); for(var i=0;i<s.length;i++) x=(Math.imul(x,31)+s.charCodeAt(i))>>>0; return x; }
function ST(game,set){ var d=IG.defs[game], q=d.sets&&set&&d.sets[set]; /* 약국은 '시약 배합', 우체국은 '우편 분류'처럼 업종에 맞는 말로 */ return {k:'ig',e:d.e,l:(q&&typeof q.t==='string'&&q.t.length<=10)?q.t:d.label,game:game,set:set,title:d.name}; }
var KEEP={eat:1,rest:1,watch:1,rhythm:1,bowling:1,typing:1,give:1,fashion:1,closet:1,escape:1,ig:1};
/* ── 마을 상점 37업종: 이모지 → [대표 게임들], 추가로 남길 기존 종류 ── */
var TYPE={
 '🏪':{g:[['change','cvs']]},            '🎁':{g:[['link','souvenir']]},         '💐':{g:[['mix','flower']]},          '📖':{g:[['word']]},
 '🧸':{g:[['slide','toy']],keep:{claw:1}},'🔧':{g:[['react','bike']]},           '🥐':{g:[['recipe','bread']]},        '🍗':{g:[['heat','chicken']]},
 '🍢':{g:[['change','snack']]},          '🍲':{g:[['heat','soup']]},             '☕':{g:[['pour','coffee']]},         '🍵':{g:[['pour','tea']]},
 '🎬':{g:[]},                             '🎤':{g:[['tune']]},                    '🕹️':{g:[['rps']],keep:{whack:1,claw:1}},'🎳':{g:[]},
 '🖥️':{g:[],typing:1},                    '♨️':{g:[]},                            '🧺':{g:[['scale','market']]},        '🔨':{g:[['trace','wood']]},
 '🔐':{g:[['maze']]},                     '🏹':{g:[['follow','bow']]},            '🏛️':{g:[['sort','relic']],keep:{quiz:1}},'🔬':{g:[['mix','lab']],keep:{quiz:1}},
 '🐠':{g:[['belt','fish']]},              '🦁':{g:[['rps']]},                     '📚':{g:[['link','books']]},          '🏨':{g:[]},
 '📮':{g:[['sort','post']]},              '🚒':{g:[['react','fire']]},            '🖼️':{g:[['trace','art']]},          '🍦':{g:[['recipe','ice']]},
 '🍕':{g:[['cut']]},                      '🍣':{g:[['belt','sushi']]},            '🥖':{g:[['stack','cake']]},          '🎲':{g:[['slide','board']],keep:{cards:1}},
 '🧘':{g:[['follow','yoga']]},            '📷':{g:[['focus']]}
};
/* ── 그 밖 건물: 업종별 교체 후보 ── */
var POOL={
 shop:[['change','cvs'],['scale','market'],['link','souvenir'],['sort','post'],['mix','flower'],['word'],['stack','box'],['focus']],
 workshop:[['stack','brick'],['trace','wood'],['react','bike'],['scale','market'],['mix','lab']],
 museum:[['link','relic'],['sort','relic'],['trace','art'],['mix','lab'],['focus']],
 library:[['word'],['link','books']],
 restaurant:[['heat','soup'],['change','snack'],['cut'],['belt','sushi'],['recipe','bread']],
 cafe:[['pour','coffee'],['recipe','bread'],['stack','cake'],['slide','board']],
 tea:[['pour','tea']], chicken:[['heat','chicken'],['belt','sushi']],
 market:[['scale','market'],['change','snack'],['belt','fish'],['sort','post']],
 cave:[['maze']], escape:[['maze']], pcbang:[['rps'],['slide','board']], archery:[['follow','bow']],
 arcade:[['rps'],['slide','toy']], sauna:[['follow','yoga']]
};
var GENERIC={quiz:{'퀴즈':1},rounds:{'만들기':1},cards:{'카드 짝맞추기':1,'짝맞추기':1},whack:{'두더지 잡기':1,'⛏️ 광물 캐기':1},darts:{'다트':1}};
function has(list,game){ for(var i=0;i<list.length;i++) if(list[i].k==='ig'&&list[i].game===game) return true; return false; }
function rest(){ try{ return BL.edit&&BL.edit.FAC&&BL.edit.FAC.rest?BL.edit.FAC.rest.mk():null; }catch(e){ return null; } }
function patchType(d,T){ var keep=Object.assign({},KEEP,T.keep||{}), out=[];
  T.g.forEach(function(g){ out.push(ST(g[0],g[1])); });
  if(T.typing) out.push({k:'typing',e:'⌨️',l:'타자 연습',title:'PC방 타자 연습'});
  (d.st||[]).forEach(function(s){ if(keep[s.k]) out.push(s); });
  if(out.length<2){ var r=rest(); if(r&&!out.some(function(s){ return s.k==='rest'; })) out.push(r); }
  var sn={}; out=out.filter(function(s){ var k=s.k+(s.l||''); if(sn[k]) return false; sn[k]=1; return true; });
  d.st=out.slice(0,5); d._ig=1; }
function patchGeneric(d){ var L=d.st; if(!L||!L.length) return; var pool=POOL[d.theme]||(d.theme==='hall'||d.theme==='gate'||d.theme==='stadium'?null:null); var out=[], changed=false;
  L.forEach(function(s,i){ var gm=GENERIC[s.k]; if(!gm||!gm[s.l]||!pool){ out.push(s); return; }
    /* 지식 장소(박물관·도서관)의 퀴즈와 방탈출·동굴의 퀴즈는 그대로 둔다 */
    if(s.k==='quiz'&&(d.theme==='museum'||d.theme==='library'||d.theme==='escape'||d.theme==='cave'||d.theme==='archery')){ out.push(s); return; }
    if(s.k==='whack'&&d.theme==='arcade'){ out.push(s); return; }
    var h0=hash(d.id+':'+i), pick=null; for(var k=0;k<pool.length;k++){ var q=pool[(h0+k)%pool.length]; if(!has(out,q[0])&&!has(L,q[0])){ pick=q; break; } }
    if(!pick){ return; } out.push(ST(pick[0],pick[1])); changed=true; });
  if(changed){ d.st=out.slice(0,6); d._ig=1; } }
function patch(d){ try{ if(!d||d._ig||!d.st) return; var T=/^fm_/.test(d.id)?(d.games?{g:d.games,keep:(d.xf||[]).reduce(function(o,k){ o[k==='craft'?'rounds':k==='sing'?'rhythm':k]=1; return o; },{})}:TYPE[d.e]):null; if(T) patchType(d,T); else patchGeneric(d); }catch(e){ console.warn('[ig_hook]',e); } }
/* 이미 방이 등록된 건물(스크립트 로드 중에 세계가 먼저 지어진 경우)은 방 스테이션을 다시 등록한다. 방 연결(link)이 있는 건물은 원래대로 둔다. */
var redo=[]; DEFS.forEach(function(d){ var had=d.st; patch(d); if(d._ig&&d.st!==had&&T2.rm&&T2.rm.ST&&T2.rm.ST[d.id]){ if(d.link||d.parent){ d.st=had; d._ig=0; } else redo.push(d); } });
redo.forEach(function(d){ try{ BL.room(d); }catch(e){ console.warn('[ig_hook] room',d.id,e); } });
var P0=DEFS.push; DEFS.push=function(){ for(var i=0;i<arguments.length;i++) patch(arguments[i]); return P0.apply(DEFS,arguments); };

/* ── 직접 지은 건물의 시설 목록에도 새 게임을 추가 ── */
try{ var FAC=BL.edit&&BL.edit.FAC; if(FAC) IG.order.forEach(function(id){ var g=IG.defs[id], set=({recipe:'bread',scale:'market',pour:'tea',slide:'toy',stack:'box',change:'cvs',mix:'flower',link:'souvenir',sort:'post',belt:'sushi',follow:'bow',heat:'chicken',trace:'art'})[id]; FAC['ig_'+id]={n:g.e+' '+g.name,mk:function(){ return ST(id,set); }}; }); }catch(e){ console.warn('[ig_hook] FAC',e); }
IG.hooked=true;
})();
