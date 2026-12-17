/* ig_hook2.js — 🎲 남은 겹침 정리 2차 배치 (ig_core / ig_a~g / ig_hook 이후에 로드)
 *  · 오락실 인형뽑기(claw) → 크레인 인형뽑기. 두더지(whack) → 오락실마다 다른 게임(에어하키·농구·동전밀기·레이싱·사격·핀볼).
 *  · 고유 이름이 있던 타이밍 바(rounds/darts)·두더지·카드 → 소재에 맞는 서로 다른 조작의 게임.
 *  · 박물관·미술관·동굴 퀴즈 → 순서 줄 세우기, 과학관 → 실험 설계, 도서관 → 책 분류 번호, 방탈출 → 단서 자물쇠.
 *  · 직접 지은 건물 시설 목록(bld_edit FAC): 오락실·가게·지식 등 그룹을 붙여 스크롤 선택기에 나눠 담는다.
 *  건물 외관·위치·문은 건드리지 않고, 스테이션 종류('ig')와 stamp('bl_<id>')는 기존 방식 그대로 쓴다.
 */
(function(){
'use strict';
if(!window.IG||!window.IG.hooked||!window.IG.defs.crane||!window.IG.defs.timeline||!window.T2||!window.T2.bld||!window.T2.bld.defs) return;
var IG=window.IG, T2=window.T2, BL=T2.bld, DEFS=BL.defs;
function hash(s){ var x=11; s=String(s); for(var i=0;i<s.length;i++) x=(Math.imul(x,33)+s.charCodeAt(i))>>>0; return x; }
function ST(game,set,o){ var d=IG.defs[game], sd=d.sets&&d.sets[set], t=(sd&&sd.t)||d.name, e=(sd&&(sd.em||sd.pl||sd.an||sd.tg||sd.lo))||d.e; var s={k:'ig',e:d.e,l:(sd&&sd.t)||d.label,game:game,set:set,title:t}; if(o) Object.assign(s,o); return s; }
function has(list,game){ for(var i=0;i<list.length;i++) if(list[i].k==='ig'&&list[i].game===game) return true; return false; }
/* 새 규칙 보조 세트(기존 게임의 소재만 추가) */
try{ var H=IG.defs.heat.sets; H.meat=H.meat||{t:'고기 굽기',em:'🥩',lo:150,hi:170}; H.waffle=H.waffle||{t:'와플 굽기',em:'🧇',lo:180,hi:200}; H.ramen=H.ramen||{t:'라면 끓이기',em:'🍜',lo:94,hi:100}; }catch(e){}
var ARC=[['airhockey','air'],['hoops','ball'],['pusher',null],['racer','car'],['clay','arcade'],['pinball',null]];
/* 건물 id → 교체 규칙 [종류, 라벨 일부, 새 게임, 세트] */
var BYID={
 suwon_arcade:[['whack','',['clay','arcade']]], s_arcade:[['whack','',['racer','car']]], dt_arcade:[['whack','',['airhockey','air']]], ys_arcade:[['whack','',['pinball',null]]], town_arcade:[['whack','',['pusher',null]]],
 gate_jang:[['rounds','총안',['snipe','wall']]], gate_pal:[['rounds','총안',['snipe','wall']]], gate_hwaseo:[['rounds','총안',['snipe','wall']]], gate_chang:[['rounds','총안',['snipe','wall']],['whack','',['clay','wall']]],
 haenggung:[['rounds','투호',['tuho','tuho']]], yeonmu:[['rounds','국궁',['snipe','gicha']]],
 geojung:[['rounds','도르래',['pulley','gear']],['cards','공구',['stack','brick']]],
 hs_museum:[['cards','유물',['link','relic']]], wolhwa:[['cards','마작',['link','souvenir']]],
 hanok_tea:[['rounds','다도',['pour','tea']]], galbi:[['rounds','갈비',['heat','meat']]],
 palsal_market:[['whack','쥐',['herd','rat']],['rounds','흥정',['haggle',null]]],
 chicken0:[['rounds','통닭',['heat','chicken']]], chicken1:[['rounds','통닭',['heat','chicken']],['whack','닭',['herd','chicken']]], chicken2:[['rounds','통닭',['heat','chicken']]], chicken3:[['rounds','통닭',['heat','chicken']],['whack','닭',['herd','chicken']]], chicken4:[['rounds','통닭',['heat','chicken']]],
 kt_park:[['rounds','타격',['bat',null]]], wc_stadium:[['rounds','페널티',['pk',null]],['darts','프리킥',['rps',null,{l:'프리킥 눈치싸움',title:'프리킥 눈치싸움',e:'⚽'}]]],
 s_cinema:[['cards','영화',['react','fire',{l:'영화 시간표 반응',title:'영화 시작 신호',e:'🎬'}]]], s_jjim:[['cards','양머리',['follow','yoga']]],
 s_bowl:[['darts','다트',['hoops','dart']],['whack','펀치',['airhockey','punch']]], suwon_bowl:[['darts','다트',['hoops','dart']]], town_bowl:[['darts','다트',['hoops','dart']]], dt_bowl:[['darts','스크린골프',['tuho','golf']]],
 s_pc:[['whack','에임',['clay','aim']],['cards','퍼즐',['slide','board']]], s_cafe:[['rounds','라떼',['pour','coffee']]],
 hg_conv:[['rounds','라면',['heat','ramen']]], hg_bikeshop:[['rounds','자전거',['racer','bike']]], nl_bikeshop:[['rounds','자전거',['racer','bike']]], hg_kayak:[['rounds','수상스키',['racer','ski']]],
 hg_fishshop:[['rounds','미끼',['belt','fish']],['whack','물고기',['herd','fish']]], hg_pool:[['rounds','자유형',['racer','swim']],['cards','수영장',['scale','post',{l:'수영용품 무게 맞추기',title:'수영용품 무게 맞추기',e:'🏊'}]]],
 nl_vangogh:[['quiz','',['timeline','art']],['rounds','붓질',['trace','art']],['cards','명화',['link','relic',{l:'화가-작품 잇기',title:'화가-작품 잇기',e:'🖼️'}]]], nl_rijks:[['quiz','',['timeline','art']],['darts','민병대',['clay','militia']]],
 nl_cheese:[['whack','치즈',['racer','cheese']],['rounds','들것',['scale','market',{l:'치즈 무게 맞추기',title:'치즈 무게 맞추기',e:'🧀'}]]], nl_clog:[['rounds','나막신',['trace','wood']]], nl_delft:[['rounds','푸른',['trace','art']],['cards','타일',['link','souvenir',{l:'타일 무늬 잇기',title:'타일 무늬 잇기',e:'🔷'}]]],
 nl_waffle:[['rounds','와플',['heat','waffle']]], nl_cube:[['rounds','균형',['stack','box']]], nl_mill:[['rounds','풍차',['pulley','wind']],['rounds','곡식',['recipe','bread',{l:'곡식 빵 만들기',title:'곡식 빵 만들기',e:'🌾'}]]],
 nl_tulipshop:[['rounds','구근',['sort','post',{l:'구근 분류하기',title:'구근 분류하기',e:'🌷'}]]], nl_cafe:[['darts','펍',['hoops','dart']],['cards','보드',['slide','board']]]
};
var KNOW={museum:function(d){ return d.e==='🔬'||/과학관/.test(d.name)?['lab',null]:(/미술|라익스|반 고흐/.test(d.name)?['timeline','art']:['timeline','relic']); },library:function(){ return ['dewey',null]; },escape:function(){ return ['lock',null]; },cave:function(){ return ['timeline','cave']; }};
var CHG={n:0,rev:0,inplace:0};
/* 방 연결(link/parent)이 있는 건물은 방을 다시 등록하지 않고, 이미 만들어진 스테이션 목록의 항목만 제자리에서 바꾼다 */
function inPlace(d){ try{ var L=T2.rm.ST[d.id]; if(!L||L.length!==d.st.length) return false; d.st.forEach(function(s,i){ if(s.k==='ig'){ var o=Object.assign({id:d.id,stamp:'bl_'+d.id},s); L[i].e=s.e||'🎮'; L[i].l=s.l; L[i].act=BL.K.ig(o); } }); return true; }catch(e){ return false; } }
function matchRule(rules,s){ for(var i=0;i<rules.length;i++){ var r=rules[i]; if(r[0]===s.k&&(!r[1]||(s.l||'').indexOf(r[1])>=0)) return r; } return null; }
function fix(d){ try{ if(!d||d._ig2||!d.st||!d.st.length) return; var rules=BYID[d.id]||[], out=[], ch=false;
  d.st.forEach(function(s,i){ var ns=null;
    if(s.k==='claw') ns=ST('crane','toy');
    else if(s.k==='whack'||s.k==='rounds'||s.k==='darts'||s.k==='cards'||s.k==='quiz'){ var r=matchRule(rules,s); if(r){ ns=ST(r[2][0],r[2][1],r[2][2]); } }
    if(!ns&&s.k==='whack'&&d.theme==='arcade'){ var hh=hash(d.id), pick=null; for(var k=0;k<ARC.length;k++){ var q=ARC[(hh+k)%ARC.length]; if(!has(out,q[0])&&!has(d.st,q[0])){ pick=q; break; } } if(pick) ns=ST(pick[0],pick[1]); }
    if(!ns&&s.k==='quiz'&&KNOW[d.theme]){ var kk=KNOW[d.theme](d); ns=ST(kk[0],kk[1]); }
    if(ns){ if(out.some(function(o){ return o.k==='ig'&&o.game===ns.game&&o.set===ns.set; })){ if(d.st.length>2){ ch=true; return; } out.push(s); return; } out.push(ns); ch=true; } else out.push(s); });
  /* 방탈출(🔐 상점)에는 단서 자물쇠를 더한다 */ if(/^fm_/.test(d.id)&&d.e==='🔐'&&!has(out,'lock')&&out.length<5){ out.splice(1,0,ST('lock')); ch=true; }
  if(ch){ d.st=out.slice(0,6); d._ig2=1; CHG.n++; } }catch(e){ console.warn('[ig_hook2]',e); } }
var redo=[]; DEFS.forEach(function(d){ var had=d.st; fix(d); if(d._ig2&&d.st!==had&&T2.rm&&T2.rm.ST&&T2.rm.ST[d.id]){ if(d.link||d.parent){ if(!inPlace(d)){ d.st=had; d._ig2=0; CHG.rev++; } else CHG.inplace++; } else redo.push(d); } });
redo.forEach(function(d){ try{ BL.room(d); }catch(e){ console.warn('[ig_hook2] room',d.id,e); } });
var P1=DEFS.push; DEFS.push=function(){ var r=P1.apply(DEFS,arguments); for(var i=0;i<arguments.length;i++) fix(arguments[i]); return r; };

/* ── 직접 지은 건물의 시설: 겹치던 옛 타이밍 바·두더지 항목을 새 게임으로, 그리고 그룹 붙이기 ── */
try{ var FAC=BL.edit&&BL.edit.FAC; if(FAC){
  FAC.claw={n:'🧸 크레인 인형뽑기',mk:function(){ return ST('crane','toy'); }};
  FAC.whack={n:'🪙 동전 밀기',mk:function(){ return ST('pusher'); }};
  FAC.darts={n:'🏀 포물선 슛',mk:function(){ return ST('hoops','ball'); }};
  FAC.craft={n:'✏️ 만들기(따라 그리기)',mk:function(){ return ST('trace','wood'); }};
  var G={a:'🍽️ 먹기·쉬기',b:'🕹️ 오락실',c:'🏃 운동·표적',d:'🍳 가게·손기술',e:'🧠 두뇌·지식',f:'🎨 예술·감각'};
  var MAP={eat:'a',rest:'a',watch:'a',sing:'f',bowling:'b',claw:'b',whack:'b',darts:'b',quiz:'e',cards:'e',craft:'f',
    ig_crane:'b',ig_airhockey:'b',ig_hoops:'b',ig_pusher:'b',ig_racer:'b',ig_clay:'b',ig_pinball:'b',ig_herd:'b',ig_rps:'b',ig_react:'b',
    ig_snipe:'c',ig_tuho:'c',ig_pk:'c',ig_bat:'c',ig_pulley:'c',ig_follow:'c',
    ig_recipe:'d',ig_heat:'d',ig_pour:'d',ig_mix:'d',ig_cut:'d',ig_belt:'d',ig_change:'d',ig_scale:'d',ig_haggle:'d',ig_sort:'d',ig_stack:'d',
    ig_slide:'e',ig_maze:'e',ig_word:'e',ig_link:'e',ig_timeline:'e',ig_dewey:'e',ig_lab:'e',ig_lock:'e',
    ig_trace:'f',ig_tune:'f',ig_focus:'f'};
  var SETS={haggle:null};
  IG.order.forEach(function(id){ if(!FAC['ig_'+id]){ var g=IG.defs[id]; FAC['ig_'+id]={n:g.e+' '+g.name,mk:function(){ return ST(id,g.sets?Object.keys(g.sets)[0]:null); }}; } });
  Object.keys(FAC).forEach(function(k){ FAC[k].g=G[MAP[k]||'a']; });
  BL.edit.FACG=[G.a,G.b,G.c,G.d,G.e,G.f];
} }catch(e){ console.warn('[ig_hook2] FAC',e); }
IG.hooked2=true; IG.hook2=CHG;
})();
