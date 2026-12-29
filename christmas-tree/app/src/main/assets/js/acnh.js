/* acnh.js — 🍃 동물의 숲식 생활 시스템
 *  🔔 벨(지갑) · 🎒 주머니/너굴폰 · 🏪 너굴 상점(영업시간·무 주가) · 🦉 부엉 박물관(기증/도감) · 🔨 DIY 작업대(레시피·재료)
 *  🦋 곤충 채집(시간·계절·날씨별 출현) · 🪵🪨🐚🍄 매일 새로 생기는 줍기 재료 · 🌷 꽃 심기/물주기/성장 · 🌳 묘목→나무→과일
 *  🪑 야외 가구 놓기/줍기 · 🏅 너굴 마일리지 · 🎵 BGM 선택(폰)
 *  저장: T2.data().ac (localStorage). 월드 상호작용은 T2.spot(RIDE.stops) 방식 + 이동하는 '동적 스팟' 1개.
 */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.RIDE||!window.T2.freeSpot) return;
var T2=window.T2, T=T2.T, PI=Math.PI, COL=T2.COL, GH=T2.GH, bx=T2.bx, cy=T2.cy, sp=T2.sp, cn=T2.cn, M=T2.M, EM=T2.EM, toast=T2.toast, plate=T2.plate, padRing=T2.padRing, RND=Math.random;
function water(x,z){ return COL.inWater&&COL.inWater(x,z); }
function solid(x,z,r){ var q=COL.resolve(x,z,r||0.3); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.05; }
function comma(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,','); }
function ymd(d){ d=d||new Date(); return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate(); }
function A(){ var D=T2.data(), a=D.ac=D.ac||{}; if(!(a.bells>=99999)) a.bells=99999;   /* 게임 안은 전부 무료: 벨이 모자랄 일이 없다 */ a.bag=a.bag||{}; a.bugs=a.bugs||{}; a.don=a.don||{}; a.placed=a.placed||[]; a.got=a.got||{}; a.tn=a.tn||{wk:-1,qty:0,paid:0}; a.mil=a.mil||{}; a.st=a.st||{}; a.rec=a.rec||{chair:1,pot:1,fence:1,campfire:1}; a.fseen=a.fseen||{}; return a; }
function save(){ T2.persist(); }
function st(k,n){ var s=A().st; s[k]=(s[k]||0)+(n==null?1:n); }
function gain(n){ if(!(n>=0)||!isFinite(n)) return; A().bells+=n; if(n>0) st('earned',n); save(); }

/* ═══════════ 아이템 도감 ═══════════ */
var MATS={wood:['나뭇가지','🪵',60],stone:['돌','🪨',75],clay:['점토','🧱',100],iron:['철광석','⛏️',150],weed:['잡초','🌿',10],shell:['조개껍데기','🐚',80],mush:['버섯','🍄',200],fruit:['과일','🍎',100]};
var FLOW={tulip:['튤립','🌷',0xff5a7a],rose:['장미','🌹',0xd02030],sunflower:['해바라기','🌻',0xffd23a],cosmos:['코스모스','🌸',0xff9acb],pansy:['팬지','🌼',0x8a5ad0]};
var FURN={chair:['의자','🪑',{wood:4},120],bench:['벤치','🛋️',{wood:6,iron:1},300],table:['탁자','🍽️',{wood:5,stone:1},260],lamp:['가로등','💡',{iron:2,clay:1,stone:1},400],pot:['화분','🪴',{clay:3},150],umbrella:['파라솔','⛱️',{wood:3,shell:2},350],campfire:['모닥불','🔥',{wood:5,stone:4},200],fence:['울타리','🚧',{wood:2,weed:2},80],lantern:['석등','🏮',{iron:1,clay:2,wood:1},320]};
var FDEF={tulip:'r',rose:'r',sunflower:'y',cosmos:'p',pansy:'k'}, FCOL={r:['빨강',0xe0304a],w:['하양',0xf2f2f2],y:['노랑',0xffd23a],p:['분홍',0xff8ab0],o:['주황',0xff8a2a],k:['보라',0x8a4ad0]}, BASEC={tulip:['w','y'],rose:['w','y'],sunflower:['r','w'],cosmos:['r','w','y'],pansy:['r','w','y']}, FPRICE={r:80,w:80,y:80,p:200,o:220,k:600};
function fid(sp,c){ return (!c||c===FDEF[sp])?sp:sp+'_'+c; }
function parseF(rest){ var p=rest.split('_'); return {sp:p[0],c:p[1]||FDEF[p[0]]}; }
function pcol(o){ return o.c||FDEF[o.t]; }
function mixColor(a,b){ var R=RND(); if(a===b){ if(a==='p') return R<0.55?'p':R<0.75?'r':R<0.9?'w':'k'; if(a==='o') return R<0.5?'o':R<0.75?'r':R<0.9?'y':'k'; if(a==='k') return R<0.7?'k':(R<0.85?'p':'o'); return R<0.9?a:(a==='r'?'p':a==='y'?'o':'w'); }
  var q=[a,b].sort().join(''); if(q==='rw') return R<0.7?'p':(R<0.85?'r':'w'); if(q==='ry') return R<0.7?'o':(R<0.85?'r':'y'); if(q==='wy') return R<0.5?'w':'y'; if(a==='k'||b==='k') return R<0.5?'k':(a==='k'?b:a); return R<0.4?'r':R<0.7?a:b; }
FURN.fountain=['분수대','⛲',{stone:8,clay:3},900]; FURN.statue=['동상','🗿',{stone:10,iron:3},1200]; FURN.photo=['우정 액자','🖼️',{},300,1];
FURN.tr_bug=['곤충 트로피','🏆',{},2000,1]; FURN.tr_fish=['물고기 트로피','🏆',{},2000,1]; FURN.tr_fossil=['화석 트로피','🏆',{},2000,1]; FURN.tr_flower=['꽃 트로피','🏆',{},2000,1]; FURN.tr_town=['마을 왕관','👑',{},4000,1];
function craftable(){ return Object.keys(FURN).filter(function(k){ return !FURN[k][4]; }); }
var HOOKS=[], dynHooks=[], MOVING=null, moveBar=null;
var BUFFN={luck:['🍀 행운','곤충·화석 희귀 확률 UP'],forage:['⚡ 활력','재료 줍기 2개 확률 UP'],rich:['💰 부자','판매가 +15%'],calm:['🌸 평온','주민 호감도 +50%'],sweet:['🍯 달콤','다음 선물 호감 2배']};
function buffOn(t){ var b=A().buff; return !!(b&&b[t]&&b[t]>Date.now()); }
function setBuff(t,ms){ var a=A(); a.buff=a.buff||{}; a.buff[t]=Math.max(a.buff[t]||0,Date.now())+ms; save(); }
function buffHtml(){ var b=A().buff, o=''; if(!b) return o; Object.keys(b).forEach(function(k){ var m=Math.ceil((b[k]-Date.now())/60000); if(m>0&&BUFFN[k]) o+='<br><span style="font-weight:600;font-size:11px">'+BUFFN[k][0]+' '+m+'분</span>'; }); return o; }
var RECIPE_PRICE={table:300,bench:400,lamp:600,umbrella:450,lantern:500};
var BUGS=[ // id,이름,이모지,가격,시간[시작,끝],계절(sp su au wi),가중치,종류(air/ground),날씨
 ['cabbage','배추흰나비','🦋',160,[4,19],'sp su au',9,'air'],['swallow','호랑나비','🦋',240,[4,19],'sp su',5,'air'],['monarch','제왕나비','🦋',140,[8,17],'au',6,'air'],
 ['ladybug','무당벌레','🐞',200,[8,17],'sp',6,'ground'],['bee','꿀벌','🐝',200,[8,17],'sp su',6,'air'],['firefly','반딧불이','✨',300,[19,4],'su',5,'air'],
 ['cricket','귀뚜라미','🦗',130,[17,8],'au',8,'ground'],['snail','달팽이','🐌',250,[0,24],'sp su au wi',5,'ground','rain'],['caterpillar','배추벌레','🐛',100,[0,24],'sp',8,'ground'],
 ['wmoth','겨울자나방','🦋',180,[17,8],'wi',7,'air'],['damsel','묵은실잠자리','🦟',160,[8,17],'au wi',7,'air'],['pill','공벌레','🌑',120,[0,24],'sp au wi',5,'ground'],   /* 겨울에도 실제로 볼 수 있는 셋: 없으면 겨울 일요일 곤충 대회·오늘의 할 일을 할 수 없다 */
 ['beetle','장수풍뎅이','🪲',8000,[23,8],'su',1,'ground'],['scorpion','전갈','🦂',8000,[19,4],'su',1,'ground'],];
var FOSS=[['trilo','삼엽충 화석','🦐',1000],['ammo','암모나이트 화석','🐚',1100],['amber','호박','🟠',1200],['dino','공룡 뼈 화석','🦴',3000],['shark','상어 이빨 화석','🦷',1000],['fern','고사리 화석','🌿',700]], FOSSM={}; FOSS.forEach(function(f){ FOSSM[f[0]]=f; });
var DESC={cabbage:'봄이면 배추밭 위를 팔랑팔랑 날아다니는 하얀 나비라네.',swallow:'꼬리처럼 길게 뻗은 날개 끝이 멋진 노란 나비, 호랑나비일세.',monarch:'가을이 되면 먼 길을 이동하는 주황빛 나비라네.',ladybug:'진딧물을 먹어 주는 고마운 곤충이지. 점무늬가 귀엽구먼.',bee:'꿀을 모으며 꽃가루를 옮겨 주는 부지런한 일꾼이라네.',firefly:'여름밤 맑은 물가에서 빛을 내며 서로를 부른다네. 참 낭만적이지.',cricket:'가을밤 풀숲에서 날개를 비벼 노래하는 가수라네.',snail:'비 오는 날 촉촉하게 느릿느릿 마실 나오는 친구일세.',caterpillar:'나비가 되기 전 배춧잎을 야금야금 먹는 시절이라네.',beetle:'뿔이 멋진 곤충의 왕! 여름밤 나무 수액을 찾아온다네.',scorpion:'독침을 가진 야행성 사냥꾼… 조심해서 다루게나!',wmoth:'한겨울 저녁에 나는 별난 나방이라네. 추울수록 천적이 없어 좋다나.',damsel:'어른벌레로 겨울을 나는 잠자리일세. 볕 좋은 날 마른 풀 사이를 살펴보게.',pill:'건드리면 몸을 동그랗게 마는 친구지. 사실은 곤충보다 새우에 가깝다네!',spider:'밤마다 정교한 그물을 짓는 솜씨 좋은 건축가라네.',mosquito:'여름 저녁 앵앵~ 이건 그만 물렸으면 좋겠구먼.',fly:'어디에나 있는 파리… 그래도 전시는 해 주겠네.',ant:'줄지어 먹이를 나르는 협동의 달인일세.',
 trilo:'고생대 바다를 헤엄치던 절지동물의 화석이라네.',ammo:'나선형 껍데기를 가진 중생대 바다의 연체동물이지.',amber:'나무 송진이 굳은 보석이라네. 작은 벌레가 갇혀 있기도 하지.',dino:'수천만 년 전 대지를 울리던 거대한 공룡의 뼈라네!',shark:'바다의 사냥꾼, 상어의 이빨은 평생 수없이 새로 난다네.',fern:'고사리 잎맥이 바위에 새겨진 아름다운 화석이구먼.'};
var FDESC={c:'흔하지만 사랑받는 물고기라네.',u:'낚시꾼이라면 한 번쯤 노려 보는 녀석이지.',r:'운이 좋아야 만날 수 있는 귀한 물고기일세!',l:'전설로만 전해지던 물고기라니… 눈을 의심했네!'};
function descOf(id){ var k=id.replace(/^(bug|fish|fossil)_/,''); if(DESC[k]) return DESC[k]; var f=fishList().filter(function(x){ return x[0]===k; })[0]; return f?(FDESC[f[4]]||''):''; }
var BUGM={}; BUGS.forEach(function(b){ BUGM[b[0]]=b; });
var FISHM={}; function fishList(){ return T2.FISH||[]; }
var RPRICE={c:150,u:400,r:1500,l:6000,x:5};
function item(id){ try{ return item0(id); }catch(e){ return {n:'알 수 없는 물건',e:'❔',p:0,k:'?'}; } }   /* 예전 버전에서 저장된, 지금은 없는 물건 번호가 있어도 가방·가게 창이 멈추지 않게 */
function item0(id){
  if(MATS[id]) return {n:MATS[id][0],e:MATS[id][1],p:MATS[id][2],k:'mat'};
  if(id.indexOf('seed_')===0){ var pf=parseF(id.slice(5)), f=FLOW[pf.sp], dflt=pf.c===FDEF[pf.sp]; return {n:FCOL[pf.c][0]+' '+f[0]+' 씨앗',e:'🌱',p:dflt?20:(FPRICE[pf.c]>100?100:30),k:'seed',buy:dflt?40:(BASEC[pf.sp].indexOf(pf.c)>=0?70:undefined)}; }
  if(id.indexOf('flow_')===0){ pf=parseF(id.slice(5)); f=FLOW[pf.sp]; return {n:FCOL[pf.c][0]+' '+f[0],e:f[1],p:FPRICE[pf.c]||80,k:'flower'}; }
  if(id==='sapling') return {n:'묘목',e:'🌳',p:150,k:'seed',buy:350};
  if(id.indexOf('furn_')===0){ var q=FURN[id.slice(5)]; return {n:q[0],e:q[1],p:q[3]/2,k:'furn'}; }
  if(id==='fossil_raw') return {n:'미감정 화석',e:'❓',p:100,k:'fossil',raw:1};
  if(id.indexOf('fossil_')===0){ var fo=FOSSM[id.slice(7)]; return {n:fo[1],e:fo[2],p:fo[3],k:'fossil'}; }
  if(id.indexOf('bug_')===0){ var b=BUGM[id.slice(4)]; return {n:b[1],e:b[2],p:b[3],k:'bug'}; }
  if(id.indexOf('fish_')===0){ var fl=fishList(), fi=null; for(var i=0;i<fl.length;i++) if(fl[i][0]===id.slice(5)) fi=fl[i]; return fi?{n:fi[1],e:fi[2],p:RPRICE[fi[4]]||50,k:'fish',x:fi[4]==='x'}:{n:id,e:'🐟',p:50,k:'fish'}; }
  for(var hi=0;hi<HOOKS.length;hi++){ var hr=HOOKS[hi](id); if(hr) return hr; }
  return {n:id,e:'❔',p:0,k:'?'}; }
function bag(id){ return A().bag[id]||0; }
function addBag(id,n){ var a=A(); n=n==null?1:n; if(!isFinite(n)) return; a.bag[id]=(a.bag[id]||0)+n; if(a.bag[id]<=0) delete a.bag[id]; }
function syncFish(){ var a=A(), D=T2.data(); fishList().forEach(function(f){ var n=D.fish[f[0]]&&D.fish[f[0]].n||0, s=a.fseen[f[0]]||0; if(n>s){ addBag('fish_'+f[0],n-s); a.fseen[f[0]]=n; } }); }
function kindOrder(k){ var o={bug:0,fish:1,fossil:2,dish:3,flower:4,mat:5,seed:6,furn:7}[k]; return o==null?9:o; }

/* ═══════════ 월드 상태 ═══════════ */
var RT={}; function rt(o){ return RT[o.id]||(RT[o.id]={g:null,sig:''}); }
var root=null, SHOP=null, MUSE=null, BENCH=null, DYN=null, nodes={}, bugs=[], placed={}, lastDir=[0,1], playerRef=null, tmr={bug:2,node:0,place:0,vis:0};
function season2(){ return {spring:'sp',summer:'su',autumn:'au',winter:'wi'}[T2.season()]; }
function hubNow(){ return T2.hub()&&!T2.anyModal(); }
function hourIn(h,r){ return r[0]<=r[1]?(h>=r[0]&&h<r[1]):(h>=r[0]||h<r[1]); }

/* ═══════════ 모델 ═══════════ */
function modelFurn(g,t){
  var xa=T2.ac&&T2.ac.api; if(xa&&xa.MODELS&&xa.MODELS[t]){ xa.MODELS[t](g,t); return; }
  if(t==='chair'){ bx(g,0x9c7a4e,0,0.42,0,0.6,0.08,0.6); bx(g,0x9c7a4e,0,0.78,-0.27,0.6,0.7,0.07); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(s){ bx(g,0x7a5a38,s[0]*0.26,0.2,s[1]*0.26,0.06,0.4,0.06); }); }
  else if(t==='bench'){ bx(g,0xa8824e,0,0.45,0,1.7,0.1,0.55); bx(g,0xa8824e,0,0.85,-0.25,1.7,0.5,0.07); [-0.75,0.75].forEach(function(x){ bx(g,0x5a4a3a,x,0.22,0,0.08,0.44,0.5); }); }
  else if(t==='table'){ cy(g,M(0xc89a62),0,0.7,0,0.7,0.09); cy(g,M(0x8a6a42),0,0.35,0,0.1,0.7); cy(g,M(0x8a6a42),0,0.03,0,0.4,0.06); sp(g,M(0xe8e0d0),0.1,0.86,0.05,0.16,0.1,0.16); }
  else if(t==='lamp'){ cy(g,M(0x3a3a42),0,1.0,0,0.05,2.0); cy(g,M(0x3a3a42),0,0.04,0,0.22,0.08); sp(g,EM(0xffe08a,0.9),0,2.1,0,0.22); }
  else if(t==='pot'){ cy(g,M(0xc4683a),0,0.2,0,0.28,0.4); cy(g,M(0xa4502a),0,0.42,0,0.32,0.06); sp(g,M(0x4aa04a),0,0.62,0,0.3,0.26,0.3); sp(g,M(0xff6a8a),0.1,0.78,0.05,0.1); sp(g,M(0xffd23a),-0.12,0.74,-0.05,0.09); }
  else if(t==='umbrella'){ cy(g,M(0xe8e0d0),0,0.9,0,0.04,1.8); cn(g,M(0xe8453f),0,1.9,0,1.3,0.55); cn(g,M(0xffffff),0,1.92,0,0.9,0.5); bx(g,0x9c7a4e,0,0.35,0.9,0.5,0.06,1.4); }
  else if(t==='campfire'){ for(var i=0;i<8;i++){ var a=i/8*PI*2; sp(g,M(0x8a8a92),Math.cos(a)*0.55,0.12,Math.sin(a)*0.55,0.16,0.12,0.16); } bx(g,0x6a4a30,0,0.2,0,0.8,0.1,0.12,0.4); bx(g,0x6a4a30,0,0.2,0,0.8,0.1,0.12,-0.4); if(window.FIRE) FIRE.add({obj:g,y:.2,s:.8}); else { var f=cn(g,EM(0xff8a2a,1.0),0,0.55,0,0.28,0.7); f.userData.flame=1; cn(g,EM(0xffd24a,1.0),0,0.5,0,0.16,0.5).userData.flame=1; } }
  else if(t==='fence'){ [-0.55,0.55].forEach(function(x){ bx(g,0xcaa070,x,0.4,0,0.12,0.8,0.12); }); bx(g,0xd8b080,0,0.55,0,1.2,0.1,0.07); bx(g,0xd8b080,0,0.28,0,1.2,0.1,0.07); }
  else if(t==='lantern'){ cy(g,M(0x8a8a92),0,0.15,0,0.22,0.3); cy(g,M(0x9a9aa2),0,0.6,0,0.1,0.6); bx(g,0xffe08a,0,1.0,0,0.36,0.34,0.36).material=EM(0xffd070,0.9); cn(g,M(0x8a8a92),0,1.3,0,0.32,0.25); }
  else if(t==='fountain'){ cy(g,M(0xb8b8c0),0,0.18,0,1.3,0.36); cy(g,EM(0x7ac8f0,0.45),0,0.37,0,1.12,0.05); cy(g,M(0xa8a8b0),0,0.7,0,0.18,1.0); cy(g,M(0xb8b8c0),0,1.2,0,0.6,0.14); cy(g,EM(0x9adcff,0.5),0,1.29,0,0.5,0.04); cn(g,EM(0xaee4ff,0.6),0,1.6,0,0.12,0.5); }
  else if(t==='statue'){ bx(g,0x9a9aa2,0,0.3,0,1.0,0.6,1.0); sp(g,M(0x8a8a92),0,1.05,0,0.34,0.5,0.28); sp(g,M(0x8a8a92),0,1.68,0,0.22); [-1,1].forEach(function(s){ cy(g,M(0x8a8a92),s*0.38,1.1,0,0.08,0.5,0,s*0.35); }); sp(g,EM(0xffd24a,0.5),0,1.98,0,0.1); }
  else if(t==='photo'){ bx(g,0x9c7a4e,0,0.95,0,0.95,0.75,0.06); bx(g,0xbfe6ff,0,0.95,0.035,0.78,0.58,0.02); sp(g,EM(0xff6a8a,0.6),0,0.95,0.06,0.12); bx(g,0x7a5a38,0,0.45,-0.18,0.05,0.9,0.05,0,0,-0.2); }
  else if(t.indexOf('tr_')===0){ var jc={tr_bug:0x6bc060,tr_fish:0x4aa8e8,tr_fossil:0xa87a4a,tr_flower:0xff8ab0,tr_town:0xffd24a}[t]; cy(g,M(0x6a4a30),0,0.08,0,0.38,0.16); cy(g,M(0xe8c040),0,0.4,0,0.07,0.5); cy(g,M(0xe8c040),0,0.85,0,0.28,0.4); [-1,1].forEach(function(s){ cy(g,M(0xe8c040),s*0.34,0.85,0,0.05,0.3,0,PI/2); }); sp(g,EM(jc,0.8),0,0.9,0.27,0.09); if(t==='tr_town') cn(g,EM(0xffd24a,0.7),0,1.2,0,0.2,0.3); }
}
function modelPlant(g,type,stage,c){
  var col=type==='sapling'?0x4aa04a:(FCOL[c||FDEF[type]]||FCOL.r)[1];
  if(type==='sapling'){
    if(stage===0){ sp(g,M(0x7a5a38),0,0.08,0,0.3,0.12,0.3); }
    else if(stage===1){ cy(g,M(0x7a5a38),0,0.2,0,0.04,0.4); sp(g,M(0x6bc060),0,0.5,0,0.26); }
    else if(stage===2){ cy(g,M(0x7a5a38),0,0.5,0,0.1,1.0); sp(g,M(0x4aa04a),0,1.3,0,0.7,0.6,0.7); }
    else { cy(g,M(0x7a5a38),0,0.9,0,0.16,1.8); sp(g,M(0x3f9a46),0,2.2,0,1.2,0.95,1.2); sp(g,M(0x4aa84e),0.5,2.0,0.3,0.7,0.6,0.7); sp(g,M(0x4aa84e),-0.5,2.0,-0.3,0.7,0.6,0.7); }
    return; }
  if(stage===0){ sp(g,M(0x7a5a38),0,0.05,0,0.22,0.1,0.22); }
  else if(stage===1){ sp(g,M(0x7a5a38),0,0.04,0,0.2,0.08,0.2); cn(g,M(0x6bc060),0,0.16,0,0.07,0.28); cn(g,M(0x6bc060),0.08,0.12,0.03,0.05,0.2); }
  else if(stage===2){ cy(g,M(0x4aa04a),0,0.25,0,0.03,0.5); sp(g,M(0x4aa04a),0.12,0.2,0,0.12,0.04,0.07); sp(g,M(col),0,0.55,0,0.12,0.14,0.12); }
  else { cy(g,M(0x3f9a46),0,0.3,0,0.03,0.6); sp(g,M(0x4aa04a),0.14,0.22,0,0.14,0.04,0.08); for(var i=0;i<6;i++){ var a=i/6*PI*2; sp(g,M(col),Math.cos(a)*0.14,0.66,Math.sin(a)*0.14,0.12,0.06,0.12); } sp(g,M(type==='sunflower'?0x5a3a1a:0xffe070),0,0.67,0,0.1); }
}
function treeFruit(g,n){ [[0.7,1.9,0.5],[-0.6,2.1,0.4],[0.1,1.7,-0.8]].slice(0,n).forEach(function(p){ sp(g,M(0xe8453f),p[0],p[1],p[2],0.14); }); }
function nodeMesh(t){
  var g=new T.Group();
  if(t==='weed'){ [[0,0],[0.1,0.05],[-0.1,0.03]].forEach(function(p,i){ cn(g,M(0x5aa84a),p[0],0.18,p[1],0.07,0.4+i*0.05); }); }
  else if(t==='wood'){ cy(g,M(0x8a6238),0,0.07,0,0.05,0.9,0,PI/2); cy(g,M(0x7a5230),0.1,0.12,0.05,0.04,0.6,0,PI/2.4); }
  else if(t==='stone'){ sp(g,M(0x9a9aa2),0,0.18,0,0.34,0.24,0.28); sp(g,M(0x8a8a92),0.3,0.1,0.1,0.18,0.12,0.16); }
  else if(t==='iron'){ sp(g,M(0x6a6a76),0,0.2,0,0.34,0.26,0.3); sp(g,EM(0xe8a02a,0.4),0.15,0.3,0.05,0.1); }
  else if(t==='clay'){ sp(g,M(0xa8683a),0,0.14,0,0.26,0.2,0.26); }
  else if(t==='shell'){ cn(g,M(0xffd0d8),0,0.1,0,0.14,0.2,PI/2.6); sp(g,M(0xfff0f4),0.15,0.05,0,0.08,0.05,0.1); }
  else if(t==='dig'){ cy(g,M(0x5a4030),0,0.02,0,0.34,0.04); bx(g,0x2a1a10,0,0.05,0,0.6,0.02,0.07,0.6); bx(g,0x2a1a10,0,0.05,0,0.6,0.02,0.07,-0.6); bx(g,0x2a1a10,0,0.05,0,0.07,0.02,0.6); }
  else if(t==='mush'){ cy(g,M(0xf4ecd8),0,0.12,0,0.06,0.24); sp(g,M(0xd8443a),0,0.28,0,0.2,0.12,0.2); sp(g,M(0xffffff),0.07,0.34,0.05,0.04); }
  var gl=sp(g,EM(0xfff3a0,0.6),0,0.95,0,0.06); gl.userData.bob=1; return g; }
function bugMesh(b){
  var g=new T.Group(), c={cabbage:0xffffff,swallow:0xffd23a,monarch:0xff9a3a,ladybug:0xe8302a,bee:0xffc82a,firefly:0xd8ff6a,cricket:0x6a4a2a,snail:0xc8a070,caterpillar:0x8ad060,wmoth:0xcdbb98,damsel:0xa88a4a,pill:0x5a6068,beetle:0x3a2a1a,scorpion:0x8a6a2a,spider:0x2a2a2a,mosquito:0x8a8a8a,fly:0x3a3a3a,ant:0x1a1a1a,roach:0x5a3a1a}[b[0]]||0xcccccc;
  if(b[0]==='damsel') sp(g,M(c),0,0,-0.1,0.03,0.03,0.24); sp(g,b[0]==='firefly'?EM(c,1.0):M(c),0,0,0,b[0]==='damsel'?0.04:0.08,b[0]==='pill'?0.075:0.06,b[0]==='damsel'?0.07:0.12); if(b[0]==='pill') for(var pi=-2;pi<=2;pi++) bx(g,0x8a9098,0,0.045,pi*0.042,0.13-Math.abs(pi)*0.02,0.05,0.012); var kind=b[7], wide=/^(cabbage|monarch|swallow|wmoth)$/.test(b[0]);
  if(kind==='air'){ var wl=bx(g,wide?c:0xdddddd,-0.1,0.04,0,0.16,0.01,0.12), wr=bx(g,wide?c:0xdddddd,0.1,0.04,0,0.16,0.01,0.12); g.userData.wl=wl; g.userData.wr=wr; }
  if(b[0]==='beetle'){ cn(g,M(0x3a2a1a),0,0.03,0.14,0.02,0.14,PI/2); }
  g.scale.setScalar(b[3]>=5000?1.8:1.35); return g; }

/* ═══════════ 줍기 재료(하루 단위 재생성) ═══════════ */
var CELL=13;
function cellInfo(cx,cz){
  return null; // 길바닥 줍기 재료(나뭇가지·돌·조개 등)는 사용자 요청으로 제거
  var day=ymd(), seed=Math.imul(day,2654435761)^Math.imul(cx,40503)^Math.imul(cz,9973), h1=T2.hash(seed), h2=T2.hash(seed+1), h3=T2.hash(seed+2), h4=T2.hash(seed+3);
  if(h1>0.46) return null;
  var x=cx*CELL+2+h2*(CELL-4), z=cz*CELL+2+h3*(CELL-4); if(water(x,z)||solid(x,z,0.5)||GH(x,z)>3.4&&!(x<8&&z>170)) return null;
  var nearW=water(x+3,z)||water(x-3,z)||water(x,z+3)||water(x,z-3), mtn=(x<8&&z>170)||GH(x,z)>1.4, au=season2()==='au', t;
  if(nearW&&h4<0.7) t='shell'; else if(mtn) t=h4<0.4?'stone':h4<0.55?'iron':h4<0.75?'wood':'weed'; else if(au&&h4<0.2) t='mush'; else t=h4<0.35?'weed':h4<0.7?'wood':h4<0.82?'stone':h4<0.9?'clay':'weed';
  if(h1<0.07&&!nearW) t='dig';
  return {k:cx+','+cz,x:x,z:z,t:t}; }
function updateNodes(P){
  var a=A(), day=ymd(), got=a.got; if(got.d!==day){ a.got=got={d:day,k:{}}; save(); Object.keys(nodes).forEach(function(k){ root.remove(nodes[k].m); delete nodes[k]; }); }
  var cx0=Math.floor(P.px/CELL), cz0=Math.floor(P.pz/CELL), want={};
  for(var i=-2;i<=2;i++) for(var j=-2;j<=2;j++){ var info=cellInfo(cx0+i,cz0+j); if(!info||got.k[info.k]) continue; if(Math.hypot(info.x-P.px,info.z-P.pz)>34) continue; want[info.k]=info; if(!nodes[info.k]){ var m=nodeMesh(info.t); m.position.set(info.x,GH(info.x,info.z),info.z); m.rotation.y=info.x*3.1; root.add(m); nodes[info.k]={info:info,m:m}; } }
  Object.keys(nodes).forEach(function(k){ if(!want[k]){ root.remove(nodes[k].m); delete nodes[k]; } }); }

/* ═══════════ 곤충 ═══════════ */
function pickBug(){
  var h=T2.hour(), sn=season2(), w=window.WEATHER&&WEATHER.kind, pool=[], tot=0;
  BUGS.forEach(function(b){ if(b[5].indexOf(sn)<0||!hourIn(h,b[4])) return; if(b[8]==='rain'&&w!=='rain'&&w!=='storm') return; var wt=b[6]*((w==='rain'||w==='storm'||w==='snow')&&b[7]==='air'?0.25:1)*(buffOn('luck')&&b[3]>=1000?2.5:1); pool.push([b,wt]); tot+=wt; });
  if(!pool.length) return null; var r=RND()*tot; for(var i=0;i<pool.length;i++){ r-=pool[i][1]; if(r<=0) return pool[i][0]; } return pool[0][0]; }
function spawnBug(P){
  var b=pickBug(); if(!b) return; for(var k=0;k<8;k++){ var a=RND()*PI*2, d=7+RND()*10, x=P.px+Math.cos(a)*d, z=P.pz+Math.sin(a)*d; if(water(x,z)||solid(x,z,0.3)) continue;
    var m=bugMesh(b); root.add(m); bugs.push({b:b,m:m,x:x,z:z,vx:0,vz:0,t:0,life:50+RND()*30,ph:RND()*6.28,y0:b[7]==='air'?1.0+RND()*1.2:0.1}); return; } }
function updateBugs(dt,P,t){
  var night=T2.night()>0.4;
  for(var i=bugs.length-1;i>=0;i--){ var o=bugs[i]; o.life-=dt; o.t-=dt; var dp=Math.hypot(o.x-P.px,o.z-P.pz);
    if(o.life<=0||dp>38){ root.remove(o.m); bugs.splice(i,1); continue; }
    var air=o.b[7]==='air', spd=air?1.3:0.5;
    if(o.t<=0){ var a=RND()*PI*2; o.vx=Math.cos(a)*spd; o.vz=Math.sin(a)*spd; o.t=1+RND()*1.6; if(o.b[0]==='pill'){ o.vx*=.3; o.vz*=.3; } if(o.b[0]==='snail'||o.b[0]==='caterpillar') o.t+=2; }
    if(o.b[0]==='pill'){ var cu=dp<2.4; o.m.scale.z+=((cu?.82:1.35)-o.m.scale.z)*Math.min(1,dt*8); o.m.scale.y+=((cu?1.9:1.35)-o.m.scale.y)*Math.min(1,dt*8); if(cu) o.vx=o.vz=0; }   /* 다가가면 몸을 만다 */
    else if(dp<2.4&&P.moving){ var fx=(o.x-P.px)/dp, fz=(o.z-P.pz)/dp; o.vx=fx*spd*1.4; o.vz=fz*spd*1.4; }
    var nx=o.x+o.vx*dt, nz=o.z+o.vz*dt; if(!water(nx,nz)&&!solid(nx,nz,0.25)){ o.x=nx; o.z=nz; } else o.t=0;
    var gy=GH(o.x,o.z), wob=air?Math.sin(t*3+o.ph)*0.25:0; o.m.position.set(o.x,gy+o.y0+wob,o.z); if(o.vx||o.vz) o.m.rotation.y=Math.atan2(o.vx,o.vz);
    if(air&&o.m.userData.wl){ var f=Math.sin(t*(o.b[0]==='bee'||o.b[0]==='mosquito'||o.b[0]==='fly'?60:14)+o.ph)*0.9; o.m.userData.wl.rotation.z=f; o.m.userData.wr.rotation.z=-f; } }
}
function runHooks(P){ for(var i=0;i<dynHooks.length;i++){ var r=null; try{ r=dynHooks[i](P); }catch(e){} if(r) return r; } return null; }
function nearestBug(P){ var best=null, bd=1.8; bugs.forEach(function(o){ var d=Math.hypot(o.x-P.px,o.z-P.pz); if(d<bd){ bd=d; best=o; } }); return best; }
function catchBug(o){
  var P=T2.player(); var i=bugs.indexOf(o); if(i<0) return; if(RND()<0.14){ toast('💨 앗, '+o.b[1]+'이(가) 도망쳤다!'); o.t=0; o.vx=(o.x-P.px)*2; o.vz=(o.z-P.pz)*2; return; }
  root.remove(o.m); bugs.splice(i,1); var a=A(), id=o.b[0], first=!a.bugs[id]; a.bugs[id]=(a.bugs[id]||0)+1; addBag('bug_'+id); st('bugs'); save(); T2.beep&&T2.beep(988,0.12,'triangle',0.05);
  toast(o.b[2]+' '+o.b[1]+' 잡았다! ('+comma(o.b[3])+'벨'+(o.b[3]>=5000?' 🎉 대박!':'')+')'+(first?'  📖 곤충 도감 등록!':'')); if(first) T2.stamp&&T2.stamp('bug'); if(o.b[3]>=5000) T2.confetti&&T2.confetti(24); }

/* ═══════════ 심기 / 가구 놓기 ═══════════ */
function frontPos(d){ var P=T2.player(); d=d||1.3; return [P.px+lastDir[0]*d,P.pz+lastDir[1]*d]; }
/* 놓은 가구와 자란 나무의 충돌: 부품마다 몸 높이(0.3~1.2m)에 걸리는 부분을 동그라미로 */
function partsOf(g){ var ry=g.rotation.y, p=g.position.clone(), b=new T.Box3(), L=[], out=[]; g.rotation.y=0; g.position.set(0,0,0); g.updateMatrixWorld(true); g.traverse(function(o){ if(!o.isMesh||!o.geometry) return; b.setFromObject(o); if(b.max.y<.3||b.min.y>1.2) return; var hw=(b.max.x-b.min.x)/2, hd=(b.max.z-b.min.z)/2, r=Math.min(Math.max(Math.min(hw,hd),.08),1.35), l=Math.max(hw,hd), n=Math.min(6,Math.max(1,Math.ceil((l-r)/r)+1)), cx=(b.min.x+b.max.x)/2, cz=(b.min.z+b.max.z)/2; for(var i=0;i<n;i++){ var u=n>1?-(l-r)+2*(l-r)*i/(n-1):0; L.push([cx+(hw>hd?u:0),cz+(hw>hd?0:u),r]); } }); g.rotation.y=ry; g.position.copy(p); g.updateMatrixWorld(true);
  L.sort(function(a,c){ return c[2]-a[2]; }); L.forEach(function(q){ if(!out.some(function(o){ return Math.hypot(o[0]-q[0],o[1]-q[1])+q[2]<=o[2]+.04; })) out.push(q); }); return out.slice(0,14); }
function unsolid(o){ var R=rt(o); (R.col||[]).forEach(function(s){ s.dead=true; }); R.col=[]; }
function solidify(o){ unsolid(o); var R=rt(o), g=R.g; if(!g||!COL.circle||T2.pave(o.x,o.z)===1) return; if(o.k==='plant') return; if(o.k==='tree'){ var s=plantStage(o); if(s>=2) R.col=[COL.circle(o.x,o.z,s===2?.14:.22)]; return; } var c=Math.cos(o.r||0), n=Math.sin(o.r||0); R.col=partsOf(g).map(function(q){ return COL.circle(o.x+q[0]*c+q[1]*n,o.z-q[0]*n+q[1]*c,q[2]); }); }
function reach(id){ if(id.indexOf('furn_')) return .45; var g=new T.Group(), m=.45; try{ modelFurn(g,id.slice(5)); partsOf(g).forEach(function(q){ m=Math.max(m,Math.hypot(q[0],q[1])+q[2]); }); }catch(e){} return Math.min(m,1.6); }
function canPlace(x,z,ign,R){ if(water(x,z)||solid(x,z,Math.max(.45,(R||0)*.92))) return false; var a=A(); for(var i=0;i<a.placed.length;i++) if(a.placed[i]!==ign&&Math.hypot(a.placed[i].x-x,a.placed[i].z-z)<0.9) return false; return Math.hypot(x-(SHOP?SHOP.x:-999),z-(SHOP?SHOP.z:-999))>3.5; }
function noSpot(p,R,ign){ if([[0,0],[.7,0],[-.7,0],[0,.7],[0,-.7]].some(function(d){ return T2.pave(p[0]+d[0]*R,p[1]+d[1]*R)===1; })) return '🚗 찻길에는 놓을 수 없어요'; if(T2.nearDoor(p[0],p[1],R+1)) return '🚪 문 앞은 비워 두어야 해요'; return canPlace(p[0],p[1],ign,R)?'':'여기엔 놓을 수 없어요. 조금 비켜서 다시!'; }
var lateOK=false;
function placeItem(id){
  if(!T2.hub()||(window.RIDE&&RIDE.riding)||(window.CAR&&CAR.driving)||(window.BOAT&&BOAT.riding)||(window.BALLOON&&BALLOON.riding)||(window.ACT&&ACT.riding)){ toast('지금은 놓을 수 없어요'); return false; } var a=A(); if(a.placed.length>=80){ toast('이 마을엔 더 놓을 수 없어요 (최대 80개)'); return false; } var R=reach(id), p=frontPos(Math.max(1.3,R+.5)), why=noSpot(p,R); if(why){ toast(why); return false; }
  var o={id:Date.now()+Math.floor(RND()*1000),x:+p[0].toFixed(2),z:+p[1].toFixed(2),r:RND()*PI*2};
  if(id.indexOf('seed_')===0){ var pf=parseF(id.slice(5)); o.k='plant'; o.t=pf.sp; o.c=pf.c; o.born=Date.now(); o.w=0; o.wt=0; st('planted'); T2.stamp&&T2.stamp('garden'); }
  else if(id==='sapling'){ o.k='tree'; o.t='sapling'; o.born=Date.now(); o.w=0; o.wt=0; o.pick=Date.now(); st('planted'); T2.stamp&&T2.stamp('garden'); }
  else if(id.indexOf('furn_')===0){ o.k='furn'; o.t=id.slice(5); st('placed'); }
  else return false;
  addBag(id,-1); a.placed.push(o); buildPlaced(o); solidify(o); save(); toast('📦 놓았어요!'); T2.beep&&T2.beep(520,0.1,'triangle',0.05); return true; }
function plantStage(o){ var g=(Date.now()-o.born)/60000+o.w*12; var th=o.k==='tree'?[0,4,25,80]:[0,3,18,45]; var s=0; for(var i=0;i<th.length;i++) if(g>=th[i]) s=i; return s; }
function fruitReady(o){ if(o.k!=='tree'||plantStage(o)<3) return 0; return Math.min(3,Math.floor((Date.now()-(o.pick||0))/(15*60000))); }
function buildPlaced(o){
  var g=new T.Group(); g.position.set(o.x,GH(o.x,o.z),o.z); g.rotation.y=o.r||0; root.add(g); rt(o).g=g; rt(o).sig=''; refreshPlaced(o); placed[o.id]=o; }
function markBloom(o){ var a=A(); a.fdex=a.fdex||{}; var k=o.t+':'+pcol(o); if(!a.fdex[k]){ a.fdex[k]=1; save(); } }
function refreshPlaced(o){
  var sig; if(o.k==='furn') sig='f'; else sig=plantStage(o)+':'+fruitReady(o)+(o.wt&&Date.now()-o.wt<600000?'w':''); var R=rt(o); if(R.sig===sig) return; R.sig=sig;
  var g=R.g; while(g.children.length) g.remove(g.children[0]);
  if(o.k==='furn') modelFurn(g,o.t); else { var s=plantStage(o); modelPlant(g,o.t,s,o.c); if(o.k==='plant'&&s===3) markBloom(o); if(o.k==='tree'){ treeFruit(g,fruitReady(o)); if(R.col||lateOK) solidify(o); } if(o.wt&&Date.now()-o.wt<600000) sp(g,EM(0x6ac8ff,0.5),0,0.02,0,0.5,0.03,0.5); } }
function nearestPlaced(P){ var best=null, bd=1.9; A().placed.forEach(function(o){ var d=Math.hypot(o.x-P.px,o.z-P.pz); if(d<bd){ bd=d; best=o; } }); return best; }
function pickUp(o){ var a=A(), i=a.placed.indexOf(o); if(i<0) return; a.placed.splice(i,1); unsolid(o); if(rt(o).g){ root.remove(rt(o).g); } delete RT[o.id]; delete placed[o.id];
  if(o.k==='furn') addBag('furn_'+o.t); else if(o.k==='tree'){ addBag('sapling'); } else addBag('seed_'+fid(o.t,o.c)); save(); toast('🎒 주머니에 넣었어요'); }
function plantName(o){ return o.k==='plant'?FCOL[pcol(o)][0]+' '+FLOW[o.t][0]:(o.k==='tree'?'나무':FURN[o.t][0]); }
function breedTry(o){ if(o.k!=='plant'||plantStage(o)<2) return; var a=A(), pc=pcol(o), mate=null, bd=2.3; a.placed.forEach(function(p){ if(p!==o&&p.k==='plant'&&p.t===o.t&&plantStage(p)>=2){ var d=Math.hypot(p.x-o.x,p.z-o.z); if(d<bd){ bd=d; mate=p; } } });
  if(!mate||RND()>0.5||a.placed.length>=80) return; var c=mixColor(pc,pcol(mate)), mx=(o.x+mate.x)/2, mz=(o.z+mate.z)/2, pos=null;
  for(var k=0;k<14;k++){ var ang=RND()*PI*2, r=0.9+RND()*0.9, x=mx+Math.cos(ang)*r, z=mz+Math.sin(ang)*r; if(canPlace(x,z)){ pos=[x,z]; break; } } if(!pos) return;
  var n={id:Date.now()+Math.floor(RND()*1000),x:+pos[0].toFixed(2),z:+pos[1].toFixed(2),r:RND()*PI*2,k:'plant',t:o.t,c:c,born:Date.now(),w:0,wt:0}; a.placed.push(n); buildPlaced(n); st('bred'); var fresh=!(a.fdex&&a.fdex[o.t+':'+c]); save();
  if(fresh&&c!==pc) T2.stamp&&T2.stamp('breed'); setTimeout(function(){ toast('🌱 교배 성공! '+FCOL[c][0]+' '+FLOW[o.t][0]+' 새싹이 돋았어요'+(fresh&&c!==pc?' ✨ 새로운 색!':'')); },300); }
function kindId(o){ return o.k==='furn'?'furn_'+o.t:o.t; } function startMove(o){ MOVING=o; o_r=o.r; unsolid(o); if(!moveBar){ moveBar=h('div','position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:60;display:flex;gap:6px;background:rgba(255,253,247,.95);padding:8px;border-radius:18px;box-shadow:0 4px 14px rgba(0,0,0,.3)'); ['pointerdown','touchstart','mousedown','click'].forEach(function(ev){ moveBar.addEventListener(ev,function(e){ e.stopPropagation(); }); });
    moveBar.appendChild(T2.btn('✅ 여기에 놓기','g',function(){ endMove(true); })); moveBar.appendChild(T2.btn('↻ 회전','b',function(){ if(MOVING){ MOVING.r=(MOVING.r||0)+PI/4; if(rt(MOVING).g) rt(MOVING).g.rotation.y=MOVING.r; } })); moveBar.appendChild(T2.btn('✖ 취소','k',function(){ endMove(false); })); document.body.appendChild(moveBar); }
  moveBar.style.display='flex'; toast('📍 걸어서 놓을 곳으로 이동한 뒤 "여기에 놓기"를 누르세요'); }
var o_r=0; function endMove(ok){ var o=MOVING; if(!o) return; var g=rt(o).g, R=reach(kindId(o));
  if(ok){ var p=frontPos(Math.max(1.3,R+.5)), why=noSpot(p,R,o); if(why){ toast(why); return; } o.x=+p[0].toFixed(2); o.z=+p[1].toFixed(2); save(); toast('📍 옮겼어요!'); T2.beep&&T2.beep(560,0.1,'triangle',0.05); }
  else o.r=o_r; if(g){ g.position.set(o.x,GH(o.x,o.z),o.z); g.rotation.y=o.r||0; } MOVING=null; solidify(o); if(moveBar) moveBar.style.display='none'; }
function moveTick(){ var o=MOVING; if(!o) return; var g=rt(o).g; if(!g) return; var rr=rt(o); if(!rr.rc) rr.rc=reach(kindId(o)); var p=frontPos(Math.max(1.3,rr.rc+.5)); g.position.set(p[0],GH(p[0],p[1])+0.05,p[1]); }
function placedAct(o){
  if(T2.anyModal()||MOVING) return; var stg=o.k==='furn'?3:plantStage(o), em=o.k==='furn'?FURN[o.t][1]:o.t==='sapling'?'🌳':FLOW[o.t][1];
  T2.modal(em+' '+plantName(o),function(el,api){
    var info=document.createElement('div'); info.style.cssText='text-align:center;margin-bottom:8px;font-weight:700'; el.appendChild(info);
    function add(txt,cls,fn){ var b=T2.btn(txt,cls,function(){ fn(); api.close(); }); el.appendChild(b); }
    if(o.k==='furn'){ var sit=o.t==='chair'||o.t==='bench', fire=o.t==='campfire'; info.textContent=sit?'앉아서 쉬어 볼까요?':fire?'따뜻한 불이 타닥타닥…':'마을을 꾸미는 가구예요.';
      var xa2=T2.ac.api; if(xa2.FACT&&xa2.FACT[o.t]) xa2.FACT[o.t](o,add,info,api);
      if(sit) add('🪑 앉아서 쉬기','g',function(){ setTimeout(function(){ window.SIT&&SIT.start({x:o.x,z:o.z,h:o.r||0,y:o.t==='chair'?.46:.5,w:o.t==='chair'?.3:.8}); },150); });
      if(fire) add('🔥 불 쬐기','g',function(){ toast('🔥 몸이 따끈따끈해졌어요'); T2.stamp&&T2.stamp('camp'); });
      var rb=T2.btn('↻ 회전 (45°)','b',function(){ o.r=(o.r||0)+PI/4; if(rt(o).g) rt(o).g.rotation.y=o.r; solidify(o); save(); T2.beep&&T2.beep(500,0.06,'triangle',0.04); }); el.appendChild(rb);
      add('↔ 옮기기','b',function(){ startMove(o); }); }
    else { var ready=fruitReady(o), canW=!o.wt||Date.now()-o.wt>20*60000; var names=['씨앗','새싹','꽃봉오리',o.k==='tree'?'다 자랐어요':'활짝 폈어요']; info.textContent='성장: '+names[stg]+(o.k==='tree'&&ready?' · 🍎 과일 '+ready+'개':'')+(o.k==='plant'&&stg>=2?' · 근처 같은 꽃과 교배할 수 있어요':'');
      add(canW?'💧 물 주기':'💧 (조금 전에 줬어요)','b',function(){ if(!canW){ toast('조금 전에 물을 줬어요. 20분 뒤에 다시!'); return; } o.w++; o.wt=Date.now(); st('watered'); save(); refreshPlaced(o); toast('💧 쑥쑥 자라라~'); breedTry(o); });
      if(o.k==='plant'&&stg===3) add('✂️ 꽃 따기','g',function(){ var a=A(), c=pcol(o); markBloom(o); addBag('flow_'+fid(o.t,c)); var i=a.placed.indexOf(o); a.placed.splice(i,1); root.remove(rt(o).g); delete RT[o.id]; delete placed[o.id]; st('bloom'); save(); toast('💐 '+FCOL[c][0]+' '+FLOW[o.t][0]+'을(를) 땄어요!'); T2.stamp&&T2.stamp('flower'); });
      if(o.k==='tree'&&ready) add('🍎 과일 따기 ('+ready+')','g',function(){ addBag('fruit',ready); o.pick=Date.now(); st('fruit',ready); save(); refreshPlaced(o); toast('🍎 과일 '+ready+'개 수확!'); }); }
    add('↩ 줍기(주머니에 넣기)','k',function(){ pickUp(o); }); },{}); }

/* ═══════════ 폰(주머니) / 상점 / 박물관 / 작업대 ═══════════ */
function h(tag,css,html){ var e=document.createElement(tag); if(css) e.style.cssText=css; if(html!=null) e.innerHTML=html; return e; }
function row(el,left,mid,btns){ var r=h('div','display:flex;align-items:center;gap:8px;background:#fff;border:2px solid #f0e2c8;border-radius:12px;padding:6px 10px;margin-bottom:5px'); r.appendChild(h('div','font-size:24px',left)); r.appendChild(h('div','flex:1;font-size:13px;line-height:1.3;font-weight:700',mid)); (btns||[]).forEach(function(b){ r.appendChild(b); }); el.appendChild(r); return r; }
function sb(txt,cls,fn){ var b=T2.btn(txt,cls,fn); b.style.cssText+=';padding:6px 10px;font-size:12px;margin:0 0 0 3px'; return b; }
function tabsModal(title,tabs,first,opt){ return T2.modal(title,function(el,api){ var bar=h('div'); bar.className='t2tabs'; api.card.insertBefore(bar,el); var body=h('div'); el.appendChild(body); function show(k){ body.innerHTML=''; [].forEach.call(bar.children,function(b){ b.classList.toggle('on',b.dataset.k===k); }); tabs[k].render(body,function(){ show(k); },api); }
  Object.keys(tabs).forEach(function(k){ var b=h('button'); b.className='t2tab'; b.dataset.k=k; b.textContent=tabs[k].label; b.onclick=function(){ show(k); }; bar.appendChild(b); }); show(first); },opt||{wide:true}); }
function bellBar(){ return h('div','text-align:right;font-weight:900;color:#d9602a;margin-bottom:6px','🔔 '+comma(A().bells)+' 벨'); }

var Tabs={};
Tabs.bag={label:'🎒 주머니',render:function(el,re){ syncFish(); var a=A(); el.appendChild(bellBar()); var ids=Object.keys(a.bag).filter(function(k){ return a.bag[k]>0; }); if(!ids.length){ el.appendChild(h('div','text-align:center;padding:26px;color:#8a7a64','주머니가 비었어요.<br>곤충을 잡고, 땅의 재료를 줍고, 낚시를 해 보세요!')); return; }
  ids.sort(function(x,y){ return kindOrder(item(x).k)-kindOrder(item(y).k); }); ids.forEach(function(id){ var it=item(id), btn=[];
    if(it.k==='seed'||it.k==='furn') btn.push(sb(it.k==='furn'?'📦 놓기':'🌱 심기','g',function(){ var api2=T2._lastModal; if(placeItem(id)){ re(); } }));
    if(it.eat) btn.push(sb('😋 먹기','b',function(){ if(it.eat()){ addBag(id,-1); save(); } re(); }));
    if(it.k==='mat'&&id==='fruit') btn.push(sb('😋 먹기','b',function(){ addBag(id,-1); save(); toast('😋 맛있다! 힘이 솟아요'); re(); }));
    row(el,it.e,it.n+' ×'+a.bag[id]+'<br><span style="font-weight:400;color:#8a7a64;font-size:11px">판매가 '+comma(it.p)+'벨'+(it.raw?' · 🦉 박물관에서 감정':(it.k==='bug'||it.k==='fish'||it.k==='fossil'?(a.don[id]?' · 기증함':' · 도감 기증 가능'):''))+'</span>',btn); }); }};
Tabs.dex={label:'📖 도감',render:function(el){ syncFish(); var a=A(); var bn=Object.keys(a.bugs).length, don=Object.keys(a.don).length; el.appendChild(h('div','font-weight:900;margin-bottom:6px','🦋 곤충 '+bn+' / '+BUGS.length+' · 🦉 박물관 기증 '+don+'점')); var g=h('div'); g.className='t2grid';
  BUGS.forEach(function(b){ var got=a.bugs[b[0]]; var c=h('div'); c.className='t2card'+(got?'':' off'); c.innerHTML='<b>'+b[2]+'</b><span style="font-weight:800">'+(got?b[1]:'???')+'</span><br><span style="color:#8a7a64;font-size:10px">'+(got?comma(b[3])+'벨 · '+b[4][0]+'~'+b[4][1]+'시':'아직 못 잡았어요')+(a.don['bug_'+b[0]]?'<br>🦉 기증':'')+'</span>'; g.appendChild(c); }); el.appendChild(g); el.appendChild(h('div','font-size:11px;color:#a89878;margin-top:8px;text-align:center','🦴 화석 발견 '+['trilo','ammo','amber','dino','shark','fern'].filter(function(k){ return a.don['fossil_'+k]||bag('fossil_'+k)>0; }).length+' / '+FOSS.length+' · 🐟 물고기는 📒 마을 수첩 > 도감에서 확인해요')); }};
Tabs.diy={label:'🔨 DIY',render:function(el,re){ el.appendChild(h('div','font-size:12px;color:#8a7a64;margin-bottom:8px','재료 없이 무료로 가구를 만들어요! (레시피는 🏪 너굴 상점에서 얻어요)')); var a=A(); var nearB=BENCH&&Math.hypot(T2.player().px-BENCH.x,T2.player().pz-BENCH.z)<5;
  craftable().forEach(function(k){ var f=FURN[k], known=a.rec[k], need=Object.keys(f[2]), ok=known; var txt=need.map(function(m){ var n=f[2][m]-(nearB&&f[2][m]>3?1:0); return MATS[m][1]+n+'<span style="color:#5aa66a">(무료)</span>'; }).join(' '); var b=sb(known?(ok?'🔨 만들기':'재료 부족'):'🔒 잠김','g',function(){ if(!known||!ok) return; addBag('furn_'+k); st('crafted'); save(); T2.stamp&&T2.stamp('diy'); toast('🔨 '+f[1]+' '+f[0]+' 완성!'); T2.beep&&T2.beep(740,0.15,'triangle',0.05); re(); }); if(!known||!ok) b.style.opacity='0.5'; row(el,f[1],f[0]+' <span style="color:#8a7a64;font-weight:400;font-size:11px">('+f[3]+'벨)</span><br><span style="font-weight:600;font-size:12px">'+txt+'</span>',[b]); }); }};
var MIL=[['bug5','🦋 곤충 5종 잡기',function(){ return Object.keys(A().bugs).length; },5,500],['bug12','🦋 곤충 12종 잡기',function(){ return Object.keys(A().bugs).length; },12,3000],['fish5','🎣 물고기 5종 낚기',function(){ var D=T2.data(); return fishList().filter(function(f){ return f[4]!=='x'&&D.fish[f[0]]&&D.fish[f[0]].n>0; }).length; },5,600],
 ['don5','🦉 박물관 5점 기증',function(){ return Object.keys(A().don).length; },5,800],['don20','🦉 박물관 20점 기증',function(){ return Object.keys(A().don).length; },20,5000],['plant5','🌱 씨앗·묘목 5번 심기',function(){ return A().st.planted||0; },5,400],['bloom5','💐 꽃 5송이 따기',function(){ return A().st.bloom||0; },5,700],['fruit10','🍎 과일 10개 수확',function(){ return A().st.fruit||0; },10,900],
 ['craft5','🔨 DIY 5번 제작',function(){ return A().st.crafted||0; },5,500],['place10','🪑 가구 10개 놓기',function(){ return A().st.placed||0; },10,800],['earn10k','🔔 누적 수입 10,000벨',function(){ return A().st.earned||0; },10000,1500],['tn','📈 무 주식 이익 1,000벨',function(){ return A().st.tnProfit||0; },1000,1500]];
Tabs.mil={label:'🏅 마일리지',render:function(el,re){ var a=A(); el.appendChild(bellBar()); MIL.forEach(function(m){ var cur=Math.min(m[3],m[2]()), done=cur>=m[3], got=a.mil[m[0]]; var b=sb(got?'✔ 받음':done?'🎁 '+comma(m[4])+'벨 받기':comma(cur)+'/'+comma(m[3]),done&&!got?'g':'k',function(){ if(!done||got) return; a.mil[m[0]]=1; gain(m[4]); toast('🏅 마일리지 보상 +'+comma(m[4])+'벨!'); T2.confetti(20); re(); }); row(el,'🏅',m[1]+'<div class="t2bar" style="margin-top:4px;height:6px"><i style="width:'+Math.round(cur/m[3]*100)+'%"></i></div>',[b]); }); }};
Tabs.music={label:'🎵 음악',render:function(el,re){ var s=T2.bgm.state(); el.appendChild(h('div','font-size:12px;color:#8a7a64;margin-bottom:8px','지금 흐르는 곡: <b>'+((T2.BGM_TRACKS[T2.bgmNow]||{}).n||'-')+'</b> · 자동 모드는 장소·시간·날씨에 맞춰 곡이 바뀌어요.'));
  var vr=h('div','display:flex;align-items:center;gap:8px;margin-bottom:8px','<b style="white-space:nowrap">🎵 음악 크기</b><input type="range" min="0" max="100" value="'+Math.round(s.vol*100)+'" aria-label="음악 크기" style="flex:1;min-width:0">'); vr.querySelector('input').oninput=function(){ s.vol=this.value/100; save(); }; el.appendChild(vr);
  var am=h('label','display:block;margin-bottom:6px;font-weight:700','<input type="checkbox" '+(s.amb!==0?'checked':'')+'> 🌿 환경음 (빗소리·바람·파도·새·귀뚜라미)'); am.querySelector('input').onchange=function(){ s.amb=this.checked?1:0; save(); }; el.appendChild(am);
  var av=h('div','display:flex;align-items:center;gap:8px;margin-bottom:8px','<b style="white-space:nowrap">🌿 환경음 크기</b><input type="range" min="0" max="100" value="'+Math.round((s.av==null?.55:s.av)*100)+'" aria-label="환경음 크기" style="flex:1;min-width:0">'); av.querySelector('input').oninput=function(){ s.av=this.value/100; save(); }; el.appendChild(av);
  var ch=h('label','display:block;margin-bottom:8px;font-weight:700','<input type="checkbox" '+(s.chime?'checked':'')+'> 🔔 정시 종소리'); ch.querySelector('input').onchange=function(){ s.chime=this.checked?1:0; save(); }; el.appendChild(ch);
  function pick(id,lab){ var on=s.mode===id; var b=T2.btn((on?'▶ ':'')+lab,on?'g':'k',function(){ s.mode=id; save(); T2.bgm.play(id==='auto'?(T2.bgmNow||'day'):id); re(); }); b.style.cssText+=';display:block;width:100%;text-align:left;margin:3px 0'; el.appendChild(b); }
  pick('auto','🧭 자동 (장소·시간·날씨)'); Object.keys(T2.BGM_TRACKS).forEach(function(k){ pick(k,T2.BGM_TRACKS[k].n); }); if(T2.bgm.chime) el.appendChild(sb('🔔 종소리 미리듣기','b',T2.bgm.chime)); }};
var MAILS=['오늘도 마을을 찾아줘서 고맙네요! 작은 선물을 보내요.','곤충도 잡고 꽃도 가꾸다 보면 어느새 마을이 확 달라질 거예요.','부엉이 관장님이 화석 이야기만 나오면 눈이 반짝여요. 박물관·과학관의 화석 발굴이나 동굴 끝을 찾아봐요!','무 값은 오르락내리락… 일요일에 사서 평일에 팔아요. 부지런한 사람이 이득이죠!','캠핑장 모닥불 앞에서 쉬는 것도 좋아요. 천천히 즐기세요.','비 오는 날엔 달팽이가 나온대요. 우산 챙기는 것 잊지 마세요!','겨울에도 곤충이 있어요. 낮에는 묵은실잠자리, 저녁에는 겨울자나방, 돌 틈에는 공벌레!','밤에는 반딧불이와 귀뚜라미가 나타나요. 잠자리채를 준비해요!','꽃에 물을 주면 더 빨리 자라요. 가드닝의 재미를 느껴 보세요.'];
var SPECIAL={'0101':['🎍 새해 복 많이 받으세요!','새해가 밝았어요! 올해도 마을에서 좋은 일만 가득하길 바라요.',{t:'🔔 1,000벨 + 🏮 석등',f:function(){ gain(1000); addBag('furn_lantern'); }}],
 '0505':['🎈 어린이날 선물','오늘은 어린이날! 마음만은 모두 어린이죠. 작은 선물이에요.',{t:'🔔 500벨 + 🌻 해바라기 씨앗 ×5',f:function(){ gain(500); addBag('seed_sunflower',5); }}],
 '1225':['🎄 메리 크리스마스!','눈 내리는 마을에서 보내는 크리스마스, 따뜻한 모닥불과 함께하세요.',{t:'🔔 1,000벨 + 🔥 모닥불',f:function(){ gain(1000); addBag('furn_campfire'); }}]};
function dateOf(d){ return new Date(Math.floor(d/10000),Math.floor(d/100)%100-1,d%100); }
function mailGift(d){ var r=T2.hash(d*13+5), r2=T2.hash(d*13+6), seeds=Object.keys(FLOW), mats=['wood','stone','clay','iron','shell'];
  if(r<0.3){ var n=200+Math.floor(r2*7)*50; return {t:'🔔 '+comma(n)+'벨',f:function(){ gain(n); }}; }
  if(r<0.6){ var sd=seeds[Math.floor(r2*seeds.length)]; return {t:'🌱 '+FLOW[sd][0]+' 씨앗 ×3',f:function(){ addBag('seed_'+sd,3); }}; }
  if(r<0.9){ var m=mats[Math.floor(r2*mats.length)]; return {t:MATS[m][1]+' '+MATS[m][0]+' ×5',f:function(){ addBag(m,5); }}; }
  var cf=craftable(), fk=cf[Math.floor(r2*cf.length)]; return {t:FURN[fk][1]+' '+FURN[fk][0],f:function(){ addBag('furn_'+fk); }}; }
function letter(d){ var md=('0'+(Math.floor(d/100)%100)).slice(-2)+('0'+(d%100)).slice(-2), sp=SPECIAL[md]; if(sp) return {title:sp[0],text:sp[1],gift:sp[2]}; return {title:'✉️ 너굴의 편지',text:MAILS[Math.floor(T2.hash(d*7+3)*MAILS.length)],gift:mailGift(d)}; }
function genMail(){ var a=A(), today=ymd(); a.mails=a.mails||[]; var last=a.mailGen||0; if(last>=today) return;
  var days=[], dt=last?dateOf(last):new Date(dateOf(today).getTime()-86400000); while(true){ dt=new Date(dt.getTime()+86400000); var d=ymd(dt); if(d>today) break; days.push(d); if(days.length>40) break; }
  days.slice(-7).forEach(function(d){ a.mails.push({d:d,c:0}); }); a.mailGen=today; if(a.mails.length>30){ var keep=a.mails.filter(function(m){ return !m.c; }); var done=a.mails.filter(function(m){ return m.c; }).slice(-(30-keep.length)); a.mails=done.concat(keep).sort(function(x,y){ return x.d-y.d; }); } save(); }
function unreadMail(){ genMail(); return A().mails.filter(function(m){ return !m.c; }).length; }
function claimMail(m){ var a=A(), L=letter(m.d); if(m.c) return; m.c=1; L.gift.f(); st('mails'); var t=ymd(), ms=a.ms=a.ms||{last:0,n:0};
  if(ms.last!==t){ var y=new Date(); y.setDate(y.getDate()-1); ms.n=(ms.last===ymd(y))?ms.n+1:1; ms.last=t; if(ms.n%7===0){ gain(1000); setTimeout(function(){ toast('💌 7일 연속 편지 보너스 +1,000벨!'); T2.confetti(30); },1200); T2.stamp&&T2.stamp('mail7'); } }
  save(); toast('🎁 '+L.gift.t+' 을(를) 받았어요!'); T2.beep&&T2.beep(990,0.15,'triangle',0.05); }
Tabs.mail={label:'✉️ 편지',render:function(el,re){ genMail(); var a=A(), ms=a.ms||{n:0}, un=a.mails.filter(function(m){ return !m.c; });
  el.appendChild(h('div','display:flex;gap:6px;margin-bottom:8px','<div class="t2card" style="flex:1"><b style="font-size:20px">📮</b>안 읽은 편지<br><span style="font-weight:900;font-size:16px">'+un.length+'통</span></div><div class="t2card" style="flex:1"><b style="font-size:20px">🔥</b>연속 수령<br><span style="font-weight:900;font-size:16px">'+(ms.n||0)+'일</span><br><span style="font-size:10px;color:#8a7a64">7일마다 +1,000벨</span></div>'));
  if(un.length>1){ var all=T2.btn('🎁 한꺼번에 받기 ('+un.length+')','g',function(){ un.forEach(claimMail); re(); }); all.style.marginBottom='8px'; el.appendChild(all); }
  if(!a.mails.length) el.appendChild(h('div','text-align:center;padding:24px;color:#8a7a64','도착한 편지가 없어요.'));
  a.mails.slice().reverse().forEach(function(m){ var L=letter(m.d), dd=dateOf(m.d); var b=sb(m.c?'✔ 받음':'🎁 받기',m.c?'k':'g',function(){ claimMail(m); re(); });
    row(el,m.c?'📭':'📬','<b>'+L.title+'</b> <span style="font-weight:400;color:#8a7a64;font-size:11px">'+(dd.getMonth()+1)+'월 '+dd.getDate()+'일</span><br><span style="font-weight:400;font-size:12px">'+L.text+'</span><br><span style="font-size:12px;color:#d9602a">선물: '+L.gift.t+'</span>',[b]); }); }};
/* ── 입문 가이드 ── */
var GUIDE=[['bug','🦋 곤충을 한 마리 잡아 보기','곤충이 가까이 오면 "잡기!" 버튼이 떠요',function(){ return A().st.bugs||0; },1,150],['pick','🪵 땅의 재료 5개 줍기','반짝이는 나뭇가지·돌·조개를 찾아요',function(){ return A().st.picked||0; },5,150],['craft','🔨 DIY로 가구 만들기','가운데 마을 작업대나 📱 > DIY 탭에서!',function(){ return A().st.crafted||0; },1,200],
 ['place','🪑 가구 놓아 보기','📱 > 주머니 > 놓기',function(){ return A().st.placed||0; },1,150],['plant','🌱 씨앗 심기','상점에서 씨앗을 사서 심어요',function(){ return A().st.planted||0; },1,150],['water','💧 식물에 물 주기','심은 식물 앞에서 "살펴보기" → 물 주기',function(){ return A().st.watered||0; },1,150],
 ['sell','💰 상점에서 물건 팔기','08~22시 너굴 상점 > 팔기',function(){ return A().st.sold||0; },1,200],['dig','⭐ 화석 발굴하기','땅의 금 간 곳에서 "파기!"',function(){ return A().st.dug||0; },1,250],['don','🦉 박물관에 기증하기','09~21시 · 화석은 먼저 감정해야 해요',function(){ return A().st.donated||0; },1,300],['mail','✉️ 편지 선물 받기','📱 > 편지 탭',function(){ return A().st.mails||0; },1,150]];
function guideNext(){ var a=A(); a.gd=a.gd||{}; for(var i=0;i<GUIDE.length;i++) if(!a.gd[GUIDE[i][0]]&&GUIDE[i][3]()<GUIDE[i][4]) return GUIDE[i]; return null; }
Tabs.guide={label:'📋 가이드',render:function(el,re){ var a=A(); a.gd=a.gd||{}; var done=GUIDE.filter(function(g){ return a.gd[g[0]]; }).length; el.appendChild(h('div','font-weight:900;margin-bottom:6px','📋 너굴 입문 가이드 '+done+' / '+GUIDE.length)); var bar=h('div'); bar.className='t2bar'; bar.innerHTML='<i style="width:'+Math.round(done/GUIDE.length*100)+'%"></i>'; el.appendChild(bar); el.appendChild(h('div','height:8px'));
  GUIDE.forEach(function(g){ var ok=g[3]()>=g[4], got=a.gd[g[0]]; var b=sb(got?'✔ 받음':ok?'🎁 '+g[5]+'벨':'진행 중',ok&&!got?'g':'k',function(){ if(!ok||got) return; a.gd[g[0]]=1; gain(g[5]); toast('📋 가이드 완료! +'+g[5]+'벨'); T2.confetti(14); re(); }); row(el,ok?'✅':'⬜','<b>'+g[1]+'</b><br><span style="font-weight:400;color:#8a7a64;font-size:11px">'+g[2]+'</span>',[b]); }); }};
function flowerDex(el){ var a=A(), fd=a.fdex||{}, cnt=Object.keys(fd).length, tot=Object.keys(FLOW).length*Object.keys(FCOL).length; el.appendChild(h('div','font-weight:900;margin:14px 0 6px','🌷 꽃 도감 '+cnt+' / '+tot+' <span style="font-weight:400;font-size:11px;color:#8a7a64">(꽃을 피워 보면 등록돼요 · 교배로 분홍·주황·보라가 나와요)</span>'));
  Object.keys(FLOW).forEach(function(sp){ var r=h('div','display:flex;align-items:center;gap:6px;background:#fff;border:2px solid #f0e2c8;border-radius:12px;padding:6px 10px;margin-bottom:5px'); r.appendChild(h('div','font-size:22px;width:30px',FLOW[sp][1])); r.appendChild(h('div','font-weight:800;font-size:12px;width:62px',FLOW[sp][0]));
    Object.keys(FCOL).forEach(function(c){ var got=fd[sp+':'+c]; r.appendChild(h('div','width:24px;height:24px;border-radius:50%;text-align:center;line-height:24px;font-size:11px;font-weight:900;'+(got?'background:#'+('000000'+FCOL[c][1].toString(16)).slice(-6)+';border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3)':'background:#eadcc2;color:#a89878'),got?'':'?')); }); el.appendChild(r); }); }
var _dexR=Tabs.dex.render; Tabs.dex.render=function(el,re){ _dexR(el,re); flowerDex(el); };
function openPhone(tab){ if(T2.anyModal()) return; syncFish(); tabsModal('📱 너굴폰',Tabs,tab||'bag'); }

/* ── 무 주가 ── */
function tnWeek(){ return T2.week(); }
function tnBuy(wk){ return 90+Math.floor(T2.hash(wk*17+1)*21); }
function tnSlots(wk){ var b=tnBuy(wk), pat=Math.floor(T2.hash(wk*17+2)*3), out=[], i, r;
  if(pat===0){ r=0.85+T2.hash(wk*17+3)*0.05; for(i=0;i<12;i++){ out.push(Math.round(b*r)); r-=0.03+T2.hash(wk*31+i)*0.02; } }
  else if(pat===1){ for(i=0;i<12;i++) out.push(Math.round(b*(0.6+T2.hash(wk*31+i)*0.85))); }
  else { var pk=3+Math.floor(T2.hash(wk*17+4)*5), mul=[1.4,2.0,3.0,5.0,3.0,1.6]; r=0.9; for(i=0;i<12;i++){ if(i<pk){ out.push(Math.round(b*r)); r-=0.04+T2.hash(wk*31+i)*0.04; } else if(i-pk<mul.length) out.push(Math.round(b*mul[i-pk]*(0.95+T2.hash(wk*31+i)*0.1))); else out.push(Math.round(b*(0.4+T2.hash(wk*31+i)*0.4))); } }
  return out; }
function tnNow(){ var d=new Date(), dow=d.getDay(); if(dow===0) return null; return (dow-1)*2+(d.getHours()>=12?1:0); }
function tnCheck(){ var a=A(), wk=tnWeek(); if(a.tn.wk!==wk){ if(a.tn.qty>0) setTimeout(function(){ toast('🥬 지난주 무가 모두 썩어 버렸어요…'); },1000); a.tn={wk:wk,qty:0,paid:0}; save(); } }
function shopOpen(){ var hr=T2.hour(); return hr>=8&&hr<22; }
Tabs.s_buy={label:'🛒 사기',render:function(el,re){ el.appendChild(bellBar()); var a=A(); var list=[['seed_tulip'],['seed_rose'],['seed_sunflower'],['seed_cosmos'],['seed_pansy'],['sapling']];
  list.forEach(function(q){ var it=item(q[0]); row(el,it.e,it.n+'<br><span style="font-weight:400;color:#8a7a64;font-size:11px">'+comma(it.buy)+'벨 · 보유 '+bag(q[0])+'</span>',[sb('1개','g',function(){ buy(q[0],1,it.buy,re); }),sb('5개','g',function(){ buy(q[0],5,it.buy,re); })]); });
  Object.keys(RECIPE_PRICE).forEach(function(k){ var f=FURN[k]; row(el,'📜',f[0]+' DIY 레시피<br><span style="font-weight:400;color:#8a7a64;font-size:11px">'+comma(RECIPE_PRICE[k])+'벨</span>',[sb(a.rec[k]?'✔ 보유':'구매','g',function(){ if(a.rec[k]) return; if(a.bells<RECIPE_PRICE[k]){ toast('벨이 부족해요'); return; } gain(-RECIPE_PRICE[k]); a.rec[k]=1; save(); toast('📜 '+f[0]+' 레시피를 배웠어요!'); re(); })]); }); }};
function buy(id,n,price,re){ var a=A(); if(a.bells<price*n){ toast('벨이 부족해요 🔔'); return; } gain(-price*n); addBag(id,n); save(); T2.beep&&T2.beep(660,0.08,'triangle',0.04); re(); }
function sell(id,n,re){ var it=item(id), c=Math.min(n,bag(id)); if(c<=0) return; var pr=Math.round(it.p*(buffOn('rich')?1.15:1)); addBag(id,-c); gain(pr*c); st('sold',c); T2.beep&&T2.beep(1046,0.1,'triangle',0.05); toast('🔔 '+it.e+it.n+' ×'+c+' 판매 +'+comma(pr*c)+'벨'+(buffOn('rich')?' (💰+15%)':'')); re(); }
Tabs.s_sell={label:'💰 팔기',render:function(el,re){ syncFish(); var a=A(); el.appendChild(bellBar()); var ids=Object.keys(a.bag).filter(function(k){ var it=item(k); return a.bag[k]>0&&(it.k!=='?'&&it.p>0); }); if(!ids.length){ el.appendChild(h('div','text-align:center;padding:26px;color:#8a7a64','팔 물건이 없어요.')); return; }
  var tot=0; ids.forEach(function(k){ var it=item(k); if(it.k!=='furn'&&it.k!=='seed') tot+=it.p*a.bag[k]; });
  el.appendChild(sb('💰 가구·씨앗 빼고 전부 팔기 (+'+comma(tot)+'벨)','b',function(){ ids.forEach(function(k){ var it=item(k); if(it.k!=='furn'&&it.k!=='seed') sell(k,999,function(){}); }); re(); })); el.appendChild(h('div','height:8px'));
  ids.sort(function(x,y){ return kindOrder(item(x).k)-kindOrder(item(y).k); }).forEach(function(k){ var it=item(k); row(el,it.e,it.n+' ×'+a.bag[k]+'<br><span style="font-weight:400;color:#8a7a64;font-size:11px">개당 '+comma(it.p)+'벨'+((it.k==='bug'||it.k==='fish'||it.k==='fossil')&&!a.don[k]&&!it.x&&!it.raw?' · ⚠️ 도감 기증 전':'')+'</span>',[sb('1개','g',function(){ sell(k,1,re); }),sb('전부','g',function(){ sell(k,999,re); })]); }); }};
Tabs.s_tn={label:'📈 무 주가',render:function(el,re){ tnCheck(); var a=A(), wk=tnWeek(), sl=tnSlots(wk), now=tnNow(), dow=new Date().getDay(); el.appendChild(bellBar());
  var buyP=tnBuy(wk); el.appendChild(h('div','background:#fff;border-radius:12px;padding:10px;margin-bottom:8px;font-size:13px;line-height:1.5','🥬 <b>무 도매</b> (이번 주 매입가 <b>'+buyP+'벨</b>/개)<br>보유 <b>'+a.tn.qty+'개</b>'+(a.tn.qty?' · 산 값 평균 '+Math.round(a.tn.paid/a.tn.qty)+'벨':'')+'<br><span style="color:#8a7a64;font-size:11px">일요일엔 무를 사기만 하고, 월~토 오전/오후마다 바뀌는 값에 팔 수 있어요. 다음 일요일이 되면 썩어요!</span>'));
  var bb=h('div'); [10,50,100].forEach(function(n){ bb.appendChild(sb('무 '+n+'개 사기','g',function(){ if(dow!==0){ toast('무는 일요일에만 살 수 있어요 (오늘은 안 팔아요)'); return; } if(a.bells<buyP*n){ toast('벨이 부족해요'); return; } gain(-buyP*n); a.tn.qty+=n; a.tn.paid+=buyP*n; save(); re(); })); }); el.appendChild(bb);
  var cur=now==null?null:sl[now]; el.appendChild(h('div','margin:10px 0 4px;font-weight:900','📊 이번 주 시세'+(cur!=null?' · 지금 <span style="color:#d9602a">'+cur+'벨</span>':' · 일요일(판매 불가)')));
  var ch=h('div','display:flex;align-items:flex-end;gap:3px;height:90px;margin-bottom:6px'); var mx=Math.max(buyP*1.2,Math.max.apply(null,sl.slice(0,(now==null?(dow===0?0:12):now)+1))); sl.forEach(function(v,i){ var known=now!=null?i<=now:dow!==0; var col=h('div','flex:1;text-align:center;font-size:9px;color:#8a7a64;display:flex;flex-direction:column;justify-content:flex-end;height:100%'); col.appendChild(h('div','',known?v:'?')); col.appendChild(h('div','background:'+(i===now?'#ff8a4c':known?(v>=buyP?'#5aa66a':'#9ab4d0'):'#e8dcc4')+';border-radius:4px 4px 0 0;height:'+(known?Math.max(3,Math.round(v/mx*60)):6)+'px')); col.appendChild(h('div','',['월','화','수','목','금','토'][i>>1]+(i%2?'오후':'오전'))); ch.appendChild(col); }); el.appendChild(ch);
  var sb2=sb(cur==null?'일요일엔 팔 수 없어요':'무 전부 팔기 (+'+comma((cur||0)*a.tn.qty)+'벨)','b',function(){ if(cur==null||!a.tn.qty){ toast(a.tn.qty?'오늘은 팔 수 없어요':'팔 무가 없어요'); return; } var inc=cur*a.tn.qty, profit=inc-a.tn.paid; gain(inc); if(profit>0) st('tnProfit',profit); toast('🥬 무 '+a.tn.qty+'개 판매! '+(profit>=0?'이익 +':'손해 ')+comma(Math.abs(profit))+'벨'); a.tn.qty=0; a.tn.paid=0; save(); re(); }); el.appendChild(sb2); }};
var _sbR=Tabs.s_buy.render; Tabs.s_buy.render=function(el,re){ _sbR(el,re); el.appendChild(h('div','font-weight:900;margin:12px 0 4px','🎨 색깔 씨앗 <span style="font-weight:400;font-size:11px;color:#8a7a64">서로 다른 색을 가까이 심고 물을 주면 교배돼요</span>'));
  Object.keys(FLOW).forEach(function(sp){ BASEC[sp].forEach(function(c){ var id='seed_'+fid(sp,c), it=item(id); row(el,it.e,it.n+'<br><span style="font-weight:400;color:#8a7a64;font-size:11px">'+comma(it.buy)+'벨 · 보유 '+bag(id)+'</span>',[sb('1개','g',function(){ buy(id,1,it.buy,re); }),sb('5개','g',function(){ buy(id,5,it.buy,re); })]); }); }); };
function openShop(){ if(T2.anyModal()) return; if(!shopOpen()){ toast('🔒 너굴 상점은 08시~22시에 열어요 (지금 '+Math.floor(T2.hour())+'시)'); return; } tnCheck(); T2.stamp&&T2.stamp('shop'); tabsModal('🏪 너굴 상점',{buy:Tabs.s_buy,sell:Tabs.s_sell,tn:Tabs.s_tn},'buy'); }
function appraise(){ var cand=[], tot=0; FOSS.forEach(function(f){ var id='fossil_'+f[0], w=(A().don[id]||bag(id)>0)?1:4; cand.push([f,w]); tot+=w; }); var r=RND()*tot, pick=cand[0][0]; for(var i=0;i<cand.length;i++){ r-=cand[i][1]; if(r<=0){ pick=cand[i][0]; break; } } addBag('fossil_raw',-1); addBag('fossil_'+pick[0]); save(); T2.beep&&T2.beep(620,0.25,'sine',0.05); return pick; }
function openMuseum(){ if(T2.anyModal()) return; syncFish(); var hr=T2.hour(); if(hr<9||hr>=21){ toast('🦉 부엉이 관장님은 쿨쿨 주무세요… (09시~21시)'); return; }
  var say=null;
  T2.modal('🦉 부엉 박물관',function(el,api){ function render(){ el.innerHTML=''; var a=A(), don=Object.keys(a.don).length, fl=fishList().filter(function(f){ return f[4]!=='x'; }), total=BUGS.length+fl.length+FOSS.length;
    el.appendChild(h('div','text-align:center;font-weight:700;margin-bottom:8px;line-height:1.5','🦉 "'+(say||'호오… 어서 오게. 곤충, 물고기, 화석을 기증해 주게나. 카드를 눌러 보면 설명해 주지.')+'"<br><span style="color:#8a7a64;font-size:12px">전시 '+don+' / '+total+'</span>'));
    var bar=h('div'); bar.className='t2bar'; bar.innerHTML='<i style="width:'+Math.round(don/total*100)+'%"></i>'; el.appendChild(bar);
    var raw=bag('fossil_raw'); if(raw>0){ var rb=T2.btn('🔍 화석 감정하기 ('+raw+'개)','b',function(){ var f=appraise(); var isNew=!a.don['fossil_'+f[0]]; say='감정 결과… '+f[2]+' <b>'+f[1]+'</b>이로구먼! '+descOf('fossil_'+f[0])+(isNew?' 기증해 주겠나?':' 이미 전시 중이니 팔아도 좋네.'); render(); }); rb.style.cssText+=';display:block;margin:10px auto'; el.appendChild(rb); }
    function sec(title,ids){ el.appendChild(h('div','font-weight:900;margin:10px 0 4px',title)); var g=h('div'); g.className='t2grid'; ids.forEach(function(id){ var it=item(id), dn=a.don[id], have=bag(id)>0; var c=h('div'); c.className='t2card'+(dn||have?'':' off'); c.style.cursor='pointer'; c.innerHTML='<b>'+it.e+'</b><span style="font-weight:800">'+(dn||have?it.n:'???')+'</span><br>';
      c.onclick=function(){ say=(dn||have)?it.n+' — '+descOf(id):'아직 보지 못한 친구라네. 찾아오면 설명해 주지!'; render(); };
      if(dn) c.appendChild(h('span','color:#5aa66a;font-size:11px;font-weight:800','🦉 전시 중')); else if(have){ var b=sb('기증하기','g',function(e){ e.stopPropagation(); addBag(id,-1); a.don[id]=Date.now(); st('donated'); save(); T2.stamp&&T2.stamp('museum'); say=JOSA('고맙네! '+it.n+'을(를) 멋지게 전시하겠네. ')+descOf(id); T2.beep&&T2.beep(880,0.2,'sine',0.05); render(); }); b.style.margin='4px 0 0'; c.appendChild(b); } else c.appendChild(h('span','color:#a89878;font-size:10px','아직 없어요')); g.appendChild(c); }); el.appendChild(g); }
    sec('🦋 곤충',BUGS.map(function(b){ return 'bug_'+b[0]; })); sec('🐟 물고기',fl.map(function(f){ return 'fish_'+f[0]; })); sec('🦴 화석 <span style="font-weight:600;font-size:11px;color:#8a7a64">· 박물관·과학관의 화석 발굴 체험과 동굴 끝에서 찾아요</span>',FOSS.map(function(f){ return 'fossil_'+f[0]; })); } render(); },{wide:true}); }

/* 화석 얻기: 화석 발굴 체험과 동굴 탐험에서 하루 4개까지. 아직 없는 화석이 먼저 나오도록 감정할 때 고른다(appraise) */
function findFossil(){ var a=A(), f=a.fos=a.fos||{}, d=ymd(); if(f.d!==d){ f.d=d; f.n=0; } if(f.n>=4) return false; f.n++; addBag('fossil_raw'); st('dug'); save(); T2.stamp&&T2.stamp('fossil'); return true; }
function digGame(nd){
  if(T2.anyModal()) return; var i=nd.info;
  T2.modal('⛏️ 땅 파기',function(el,api){
    var n=0, need=3, done=false, info=h('div','text-align:center;font-weight:800;margin-bottom:8px','금이 간 땅이에요. 삽으로 톡톡 파 볼까요? ('+need+'번)'), bar=h('div'); bar.className='t2bar'; bar.innerHTML='<i style="width:0%"></i>';
    var spot=h('div','font-size:84px;text-align:center;margin:10px 0;user-select:none;cursor:pointer;transition:transform .08s','🕳️'), res=h('div','text-align:center;font-weight:800;min-height:48px;line-height:1.5');
    el.appendChild(info); el.appendChild(bar); el.appendChild(spot); el.appendChild(res);
    var btn=T2.btn('⛏️ 파기!','g',hit); btn.style.cssText+=';display:block;margin:6px auto;font-size:18px;padding:12px 28px'; el.appendChild(btn); spot.onclick=hit;
    function hit(){ if(done) return; n++; spot.style.transform='scale(0.85) rotate('+(n%2?-8:8)+'deg)'; setTimeout(function(){ spot.style.transform=''; },90); T2.beep&&T2.beep(140+n*40,0.12,'square',0.05); bar.firstChild.style.width=Math.round(n/need*100)+'%'; spot.textContent=n===1?'🕳️':n===2?'🪨':'✨';
      if(n<need){ info.textContent='톡! 조금만 더… ('+n+'/'+need+')'; return; }
      done=true; btn.remove(); var a=A(), r=RND(); if(nodes[i.k]){ a.got.k[i.k]=1; root.remove(nd.m); delete nodes[i.k]; } st('dug');
      if(r<0.12){ var g=200+Math.floor(RND()*5)*100; gain(g); spot.textContent='👛'; info.textContent='땅속에서 벨 주머니가 나왔다!'; res.innerHTML='🔔 +'+comma(g)+'벨'; }
      else { addBag('fossil_raw'); spot.textContent='❓'; info.textContent='뭔가 단단한 게 나왔다!'; res.innerHTML='🦴 <b>미감정 화석</b>을 얻었어요!<br><span style="font-size:12px;color:#8a7a64">🦉 박물관에서 감정받을 수 있어요</span>'; T2.stamp&&T2.stamp('fossil'); }
      save(); T2.beep&&T2.beep(880,0.25,'triangle',0.06); T2.confetti&&T2.confetti(10); var cb=T2.btn('확인','b',function(){ api.close(); }); cb.style.cssText+=';display:block;margin:8px auto'; el.appendChild(cb); }
  },{}); }
function openBench(){ if(T2.anyModal()) return; syncFish(); tabsModal('🔨 DIY 작업대',{diy:Tabs.diy,bag:Tabs.bag},'diy'); }

/* ═══════════ 건물 · 동적 스팟 · HUD ═══════════ */
var ROOF4=null; function house(g,x,z,gy,wall,roof,w,d){ (window.NOTREE=window.NOTREE||[]).push([x-w/2-1.3,x+w/2+1.3,z-d/2-1.6,z+d/2+1.3]); /* 가로수 가지가 벽을 뚫지 않게(roadside.js) */ bx(g,wall,x,gy+1.1,z,w,2.2,d); bx(g,roof,x,gy+2.5,z,w+0.5,0.45,d+0.5); { var rf=cn(g,M(roof),x,gy+3.32,z,1,1.2,0,0); rf.geometry=ROOF4||(ROOF4=new T.ConeGeometry(1,1,4,1).rotateY(PI/4)); rf.scale.set((w+.5)/1.4142,1,(d+.5)/1.4142); } /* 지붕은 처마와 같은 네모 크기로 처마 위에 얹는다(처마 앞뒤로 뿔이 뚫고 나와 검은 세모가 보였다) */ bx(g,0x6a4a30,x,gy+0.8,z-d/2-0.02,0.9,1.6,0.08); bx(g,0xbfe6ff,x-w*0.3,gy+1.4,z-d/2-0.02,0.6,0.6,0.06); bx(g,0xbfe6ff,x+w*0.3,gy+1.4,z-d/2-0.02,0.6,0.6,0.06); }
var hudFab=null, hudChip=null;
function mkHud(){ if(!document.body) return setTimeout(mkHud,200); hudFab=h('button','position:fixed;left:12px;top:238px;z-index:55;width:46px;height:46px;border-radius:50%;border:0;background:#fffdf7;box-shadow:0 3px 10px rgba(0,0,0,.28);font-size:23px;cursor:pointer;display:none','📱'); hudFab.title='너굴폰'; hudFab.onclick=function(e){ e.stopPropagation(); openPhone(); }; ['pointerdown','touchstart','mousedown'].forEach(function(ev){ hudFab.addEventListener(ev,function(e){ e.stopPropagation(); }); });
  hudChip=h('div','max-width:190px;line-height:1.35;position:fixed;left:12px;top:290px;z-index:55;background:rgba(255,253,247,.92);color:#45372a;border-radius:14px;padding:4px 10px;font:800 12px "Noto Sans KR",system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.2);display:none;pointer-events:none'); hudFab.id='acFab'; hudChip.id='acChip'; document.body.appendChild(hudFab); document.body.appendChild(hudChip);
  setInterval(function(){ var g=document.getElementById('gate'), ok=T2.hub()&&!(g&&getComputedStyle(g).display!=='none'); hudFab.style.display=ok?'block':'none'; hudChip.style.display=ok?'block':'none'; if(ok){ var um=unreadMail(), nx=guideNext(); hudChip.innerHTML='🔔 '+comma(A().bells)+(um?'  ✉️'+um:'')+(nx?'<br><span style="font-weight:600;font-size:11px">📋 '+nx[1]+'</span>':'')+buffHtml(); } },400); }
mkHud();
T2.STAMPS.push(['bug','🦋','곤충 채집가','곤충을 처음 잡기'],['museum','🦉','박물관 기증','박물관에 첫 기증'],['garden','🌱','가드닝','씨앗·묘목 처음 심기'],['flower','💐','꽃 수확','꽃을 피워 따기'],['diy','🔨','DIY 장인','DIY 첫 제작'],['shop','🔔','너굴 단골','너굴 상점 방문'],['fossil','🦴','화석 발굴','발굴 체험이나 동굴에서 화석 찾기'],['mail7','💌','편지 7일 연속','편지 선물 7일 연속 받기']);

G3.register('acnh',{
  build:function(G){
    root=new T.Group(); root.name='acnh'; G.scene.add(root);
    function bld(id,fx,fz,r,maxR,wall,roof,title,sub,col,act,label,pad){ var p=T2.freeSpot(fx,fz,r,maxR), gy=GH(p[0],p[1]); T2.reserve(p[0],p[1],r+1.5); house(root,p[0],p[1],gy,wall,roof,4.6,3.2); plate(root,title,sub,col,3.2,0.7,p[0],gy+2.28,p[1]-1.9,PI); /* 처마 앞에 단다(벽에 붙이면 처마가 윗글자를 가린다) */ if(COL.box) COL.box(p[0],p[1],2.3,1.6); var sx=p[0], sz=p[1]-3.2; padRing(root,sx,sz,pad,GH(sx,sz)); T2.spot({id:id,x:sx,z:sz,r:2.0,label:label,act:act}); return {x:p[0],z:p[1]-2.6}; }
    SHOP=bld('acnh_shop',6,10,3.5,34,0xf2e0b8,0x4aa86a,'너굴 상점','🔔 08~22시 · 씨앗/레시피/무 주식',  '#2a8a5a',openShop,function(){ return shopOpen()?'🏪 너굴 상점 들어가기':'🔒 너굴 상점 (08~22시 영업)'; },0x4aa86a);
    MUSE=bld('acnh_museum',-7,10,3.5,34,0xe6d8f0,0x7a5aa0,'부엉 박물관','🦉 곤충·물고기 기증',  '#5a3a8a',openMuseum,function(){ return '🦉 박물관 들어가기'; },0xa070e0);
    (function(){ var p=T2.freeSpot(0,16,2.4,30), gy=GH(p[0],p[1]); T2.reserve(p[0],p[1],3.5); bx(root,0xb88a58,p[0],gy+0.55,p[1],2.2,0.18,1.1); [-0.9,0.9].forEach(function(s){ bx(root,0x7a5a38,p[0]+s,gy+0.28,p[1],0.12,0.56,0.9); }); bx(root,0xcfcfcf,p[0]-0.5,gy+0.7,p[1],0.12,0.5,0.06,0.5); cy(root,M(0xe8453f),p[0]+0.5,gy+0.72,p[1],0.12,0.1); bx(root,0x6a4a30,p[0],gy+1.8,p[1]+0.5,0.08,2.2,0.08); plate(root,'DIY 작업대','🔨 재료로 가구 만들기','#c07a2a',2.6,0.6,p[0],gy+2.2,p[1]+0.45,PI); BENCH={x:p[0],z:p[1]-1.3}; padRing(root,BENCH.x,BENCH.z,0xe8a02a,GH(BENCH.x,BENCH.z)); T2.spot({id:'acnh_bench',x:BENCH.x,z:BENCH.z,r:2.0,label:'🔨 DIY 작업대 쓰기',act:openBench}); })();
    DYN=T2.spot({id:'acnh_dyn',x:1e6,z:1e6,r:1.7,label:function(){ return DYN._label||''; },act:function(){ if(DYN._act) DYN._act(); },when:function(){ return !!DYN._act; }});
    T2.bgmPlaces&&T2.bgmPlaces({shop:SHOP,museum:MUSE});
    A().placed.forEach(function(o){ delete o._g; delete o._sig; }); /* 놓아 둔 가구는 마을 배치가 끝난 뒤에 세운다. 먼저 세우면 길을 정리하는 모듈이 옮겨 버리고, 나중에 불러오는 가구 모델(침대·눈사람 …)은 빈 채로 남는다 */ T2.late(function(){ lateOK=true; A().placed.forEach(function(o){ if(!rt(o).g) buildPlaced(o); solidify(o); }); });
  },
  update:function(dt,G){
    if(!root) return; var S=G.state(), P=S.P, hub=S.MODE==='hub', t=performance.now()/1000; dt=Math.min(dt||0.016,0.1); root.visible=hub;
    if(!hub){ DYN.x=DYN.z=1e6; DYN._act=null; if(MOVING) endMove(false); return; }
    if(Math.abs(P.vx||0)+Math.abs(P.vz||0)>0.05){ var l=Math.hypot(P.vx,P.vz); lastDir=[P.vx/l,P.vz/l]; }
    if(!A().st.tut){ A().st.tut=1; save();  }
    tmr.node-=dt; if(tmr.node<=0){ tmr.node=0.6; try{ updateNodes(P); }catch(e){} }
    tmr.bug-=dt; if(tmr.bug<=0){ tmr.bug=1.8+RND()*2; if(bugs.length<4&&!T2.anyModal()&&!(window.RIDE&&RIDE.riding)&&!(window.CAR&&CAR.driving)) spawnBug(P); }
    updateBugs(dt,P,t);
    Object.keys(nodes).forEach(function(k){ var m=nodes[k].m; m.children.forEach(function(c){ if(c.userData.bob) c.position.y=0.9+Math.sin(t*2+nodes[k].info.x)*0.08; }); });
    tmr.place-=dt; if(tmr.place<=0&&lateOK){ tmr.place=1.0; A().placed.forEach(function(o){ if(!rt(o).g) buildPlaced(o); else refreshPlaced(o); rt(o).g.visible=Math.hypot(o.x-P.px,o.z-P.pz)<80; }); }
    var night=T2.night(); Object.keys(placed).forEach(function(k){ var o=placed[k]; var gg=rt(o).g; if(gg&&gg.visible&&o.t==='campfire') gg.children.forEach(function(c){ if(c.userData.flame) c.scale.y=0.8+0.3*Math.sin(t*11+o.x); }); });
    // 동적 스팟: 곤충 > 재료 > 설치물
    var bug=nearestBug(P), nd=null, bd=1.6; Object.keys(nodes).forEach(function(k){ var n=nodes[k].info, d=Math.hypot(n.x-P.px,n.z-P.pz); if(d<bd){ bd=d; nd=nodes[k]; } });
    var pl=nearestPlaced(P), set=null, hk=null; if(MOVING) moveTick();
    if(bug) set={x:bug.x,z:bug.z,l:'🕸️ '+bug.b[1]+' 잡기!',a:function(){ catchBug(bug); }};
    else if((hk=runHooks(P))) set=hk;
    else if(nd&&nd.info.t==='dig') set={x:nd.info.x,z:nd.info.z,l:'⭐ 금 간 땅 파기',a:function(){ digGame(nd); }};
    else if(nd) set={x:nd.info.x,z:nd.info.z,l:(MATS[nd.info.t][1])+' '+MATS[nd.info.t][0]+' 줍기',a:function(){ var i=nd.info; if(!nodes[i.k]) return; A().got.k[i.k]=1; root.remove(nd.m); delete nodes[i.k]; var n=1+(RND()<(buffOn('forage')?0.6:0.25)?1:0); addBag(i.t,n); st('picked',n); save(); toast('+'+MATS[i.t][1]+' '+MATS[i.t][0]+(n>1?' ×'+n:'')); T2.beep&&T2.beep(780,0.07,'triangle',0.04); }};
    else if(pl){ var nm=pl.k==='furn'?FURN[pl.t][1]+' '+FURN[pl.t][0]:(pl.k==='tree'?'🌳 나무':FLOW[pl.t][1]+' '+plantName(pl)); set={x:pl.x,z:pl.z,l:nm+' 살펴보기'+(fruitReady(pl)?' 🍎':(pl.k==='plant'&&plantStage(pl)===3?' 💐':'')),a:function(){ placedAct(pl); }}; }
    if(set&&!MOVING&&!(T2.anyModal())){ DYN.x=set.x; DYN.z=set.z; DYN._label=set.l; DYN._act=set.a; } else { DYN.x=DYN.z=1e6; DYN._act=null; }
  }
});
T2.ac={findFossil:findFossil,api:{MODELS:{},FACT:{},A:A,item:item,HOOKS:HOOKS,dynHooks:dynHooks,bag:bag,addBag:addBag,st:st,gain:gain,save:save,h:h,row:row,sb:sb,comma:comma,tabsModal:tabsModal,Tabs:Tabs,FLOW:FLOW,FCOL:FCOL,FDEF:FDEF,MATS:MATS,FURN:FURN,BUGS:BUGS,FOSS:FOSS,GUIDE:GUIDE,buffOn:buffOn,setBuff:setBuff,BUFFN:BUFFN,ymd:ymd,fishList:fishList,kindOrder:kindOrder,rt:rt,plantStage:plantStage,fruitReady:fruitReady,house:house,root:function(){ return root; },shop:function(){ return SHOP; },museum:function(){ return MUSE; },bellBar:bellBar,hourIn:hourIn,water:water,solid:solid,canPlace:canPlace,syncFish:syncFish,buy:buy,pcol:pcol},digGame:digGame,A:A,item:item,openPhone:openPhone,addBag:addBag,spawnBug:function(){ spawnBug(T2.player()); },bugs:function(){ return bugs; },nodes:function(){ return nodes; },placeItem:placeItem,pickUp:pickUp,startMove:startMove,endMove:endMove,tnSlots:tnSlots,openShop:openShop,openMuseum:openMuseum,openBench:openBench,gain:gain};
})();
