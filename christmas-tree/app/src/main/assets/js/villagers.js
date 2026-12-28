/* villagers.js — 🏘️ 동물 주민 · 💖 친밀도/선물/부탁 · 🏅 마을 평가 · 🏆 도감 완성 보상 · 🍳 마을 부엌(요리 미니게임·버프)
 *  acnh.js 의 T2.ac.api(주머니·상점·동적 스팟·아이템 훅)를 확장해서 쓴다. 저장: T2.data().ac.vil / coll / tl
 */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.T2.ac||!window.T2.ac.api) return;
var T2=window.T2, X=T2.ac.api, T=T2.T, PI=Math.PI, COL=T2.COL, GH=T2.GH, bx=T2.bx, cy=T2.cy, sp=T2.sp, cn=T2.cn, M=T2.M, EM=T2.EM, toast=T2.toast, plate=T2.plate, padRing=T2.padRing, RND=Math.random;
var A=X.A, item=X.item, bag=X.bag, addBag=X.addBag, st=X.st, gain=X.gain, save=X.save, h=X.h, row=X.row, sb=X.sb, comma=X.comma, Tabs=X.Tabs, ymd=X.ymd;
function hubNow(){ return T2.hub(); }

/* ═══════════ 주민 데이터 ═══════════ */
var VIL=[
 {id:'chestnut',n:'밤톨',e:'🐿️',sp:'다람쥐',pers:'활발',body:0xb8763a,belly:0xf6e4c0,acc:0xe8453f,ear:'round',tail:'big',fav:'camp',eve:'camp',home:[-15,8],roof:0xc0502a,wall:0xf2e0b8,gift:'chair',love:['fruit','mush','dish_salad*'],like:['wood','kind:flower'],hate:['bug_roach','bug_spider']},
 {id:'gom',n:'곰돌',e:'🐻',sp:'곰',pers:'다정',body:0x8a5a3a,belly:0xd8b88a,acc:0x3a8ad0,ear:'round',tail:'short',fav:'lake',eve:'plaza',home:[-15,22],roof:0x4a6a9a,wall:0xe8dcc4,gift:'table',love:['kind:fish','dish_grill*','dish_sushi*'],like:['dish*','bug_bee'],hate:['bug_roach','weed']},
 {id:'tosil',n:'토실',e:'🐰',sp:'토끼',pers:'엉뚱',body:0xf4f0f4,belly:0xffd8e4,acc:0xffd24a,ear:'long',tail:'fluff',fav:'museum',eve:'plaza',home:[15,6],roof:0xe8809a,wall:0xfff0f4,gift:'pot',love:['kind:flower','dish_tea*'],like:['seed_*','fruit'],hate:['bug_spider','bug_scorpion']},
 {id:'eunha',n:'은하',e:'🐱',sp:'고양이',pers:'시크',body:0x6a6a8a,belly:0xcfd4e8,acc:0xffe070,ear:'tri',tail:'long',fav:'port',eve:'museum',home:[16,24],roof:0x5a4a8a,wall:0xdcd8ee,gift:'lamp',love:['kind:fossil','dish_sushi*'],like:['kind:fish','bug_firefly'],hate:['weed','bug_ant']},
 {id:'yeoul',n:'여울',e:'🦊',sp:'여우',pers:'장난꾸러기',body:0xe88a3a,belly:0xfff0d8,acc:0x6bc060,ear:'tri',tail:'foxtail',fav:'odongdo',eve:'camp',home:[-2,30],roof:0x3a8a5a,wall:0xf6ead0,gift:'lantern',love:['kind:bug'],like:['dish_toast*','fruit'],hate:['stone','weed']},
 {id:'duiddung',n:'뒤뚱',e:'🐧',sp:'펭귄',pers:'느긋',body:0x3a4a6a,belly:0xf4f4f8,acc:0xff8a2a,ear:'none',tail:'none',fav:'port',eve:'plaza',home:[-24,27],roof:0x4aa8c8,wall:0xe6f4fa,gift:'umbrella',love:['shell','dish_ramen*','kind:fish'],like:['dish_stew*','clay'],hate:['weed','bug_mosquito']}
];
var VM={}; VIL.forEach(function(v,i){ v.i=i; VM[v.id]=v; });
var LVT=[0,15,45,90,150];
var PERS={
 '활발':[['안녕! 처음 보는 얼굴이네? 나는 {n}! 잘 부탁해!','오늘 뭐 하고 놀까? 심심하지 않아?','마을 구경은 해 봤어? 재밌는 게 엄청 많아!'],['어, 왔구나! 마침 널 기다렸어!','있잖아, 아까 엄청 큰 나비를 봤어! 같이 잡으러 갈래?','너랑 있으면 시간 가는 줄 몰라!'],['우리 베프 왔다! 오늘도 같이 모험하자!','네 얼굴만 봐도 기분이 좋아져. 정말이야!','다음엔 우리 같이 캠핑 가자, 약속!']],
 '다정':[['어서 와요. 반가워요, 저는 {n}이에요.','날씨가 좋네요. 산책하기 딱이에요.','무슨 일 있으면 언제든 말해 줘요.'],['또 만났네요! 오늘도 좋은 하루 보내고 있어요?','요즘 마을이 점점 예뻐지는 것 같아요. 당신 덕분이죠.','차 한잔 같이할래요? 이야기하고 싶어요.'],['당신이 있어서 이 마을이 따뜻해요. 정말 고마워요.','힘든 일 있으면 제가 들어줄게요. 언제나요.','우리 오래오래 함께해요.']],
 '시크':[['…누구? 아, 새로 온 사람이구나. {n}이야.','말 걸지 마… 라고 하고 싶지만, 뭐, 괜찮아.','난 조용한 게 좋아. 그래도 너는 시끄럽진 않네.'],['…왔네. 딱히 기다린 건 아냐.','네가 가져오는 물건은 나쁘지 않아. 뭐, 그렇다고.','오늘은 달이 예쁠 거야. …별 뜻은 없어.'],['…네가 와서 좋아. 한 번만 말할 거야.','다른 애들한텐 비밀이야. 널 제일 편하게 생각해.','같이 있는 거, 싫지 않아. 아니, 좋아.']],
 '느긋':[['아~ 안녕하세요~ 저는 {n}… 천천히 얘기해요~','서두를 필요 없어요. 마을은 어디 안 가니까요~','하품이 나오네요… 아, 실례했어요~'],['어~ 오셨어요~ 마침 쉬고 있었어요.','오늘은 구름 구경이나 할까 해요. 같이 보실래요?','천천히 가도 다 도착해요. 늘 그렇더라고요~'],['당신 옆에 있으면 마음이 편해져요~','오래 봐서 그런지 이제 가족 같아요~','다음엔 낚시나 같이 가요. 한 마리도 못 잡아도 좋아요~']],
 '장난꾸러기':[['어라? 처음 보는 얼굴! 나 {n}! 장난 한번 쳐도 돼? 헤헤','주머니 조심해~ 내가 슬쩍… 농담이야!','이 마을에서 제일 재밌는 건 나야, 알지?'],['왔네 왔어! 오늘은 무슨 장난을 칠까~','비밀 하나 알려 줄까? 사실 어제 밤새 놀았어!','너랑 노는 건 진짜 재밌다니까!'],['으하하, 네가 와야 하루가 시작되는 느낌이야!','이제 장난 안 칠게. …는 거짓말! 헤헤','너는 내 최고의 친구야. 진짜로!']],
 '엉뚱':[['앗, 안녕! 저기… 방금 구름이 토끼 모양이었어. 봤어?','나는 {n}! 오늘은 왠지 노란색이 좋은 날이야.','음… 내가 무슨 말 하려 했더라? 아, 안녕!'],['어! 마침 네 생각 했는데, 우연이네?','어제 꿈에서 물고기랑 춤췄어. 현실 같았어!','있잖아, 달팽이는 집을 업고 다니는데 안 무거울까?'],['너랑 있으면 세상이 반짝반짝 보여!','나 새 이론을 발견했어: 친구가 있으면 하루가 두 배 길다!','영원히 친구 해 줄 거지? 약속 도장 꾹!']]
};
var SIT={rain:['비 오는 날엔 우산이 필수야.','빗소리 듣고 있으면 마음이 차분해져.','오늘은 달팽이가 마중 나왔더라.'],night:['별이 참 많이 떴어.','이 시간엔 반딧불이가 나올지도 몰라.','밤공기가 시원하다.'],morning:['아침 공기가 상쾌해!','일찍 일어나는 새가 벌레를 잡는대.','오늘은 뭔가 좋은 일이 생길 것 같아.'],snow:['눈이 오면 눈사람 만들고 싶어.','발자국이 쪼르르… 귀엽지 않아?'],camp:['모닥불 냄새가 솔솔 나네.','캠핑장에서 먹는 구이는 최고야.'],lake:['호수가 반짝반짝 예뻐.','물가는 바람이 시원해서 좋아.']};
var REACT={love:['와아! 이거 내가 제일 좋아하는 거야! 정말 고마워!','세상에… 감동이야! 평생 간직할게!'],like:['오, 고마워! 마음에 들어.','좋은 선물이네. 잘 쓸게!'],none:['어… 고마워. 잘 쓸게?','선물이야? 고마워!'],hate:['으윽… 이건 좀… 그래도 마음은 고마워.','…이걸 왜 나한테?']};
var KINDN={fish:'물고기',bug:'곤충',flower:'꽃',fossil:'화석',mat:'재료',dish:'요리',crop:'농작물',seed:'씨앗'};

/* ═══════════ 친밀도 ═══════════ */
function vd(v){ var a=A(); a.vil=a.vil||{}; var d=a.vil[v.id]; if(!d) d=a.vil[v.id]={fr:0,talk:0,gift:0,rq:null,rw:{}}; if(!d.rw) d.rw={}; return d; }
function lvOf(fr){ var l=0; LVT.forEach(function(t,i){ if(fr>=t) l=i; }); return l; }
function hearts(l){ return '♥'.repeat(l)+'♡'.repeat(4-l); }
function match(pat,id){ if(pat.indexOf('kind:')===0){ var it=item(id); return it.k===pat.slice(5)&&!it.raw&&!it.x; } if(pat.slice(-1)==='*') return id.indexOf(pat.slice(0,-1))===0; return pat===id; }
function pref(v,id){ var i, it=item(id); for(i=0;i<v.love.length;i++) if(match(v.love[i],id)) return 'love'; for(i=0;i<v.hate.length;i++) if(match(v.hate[i],id)) return 'hate'; for(i=0;i<v.like.length;i++) if(match(v.like[i],id)) return 'like'; if(it.k==='dish') return 'like'; return 'none'; }
function patName(p){ if(p.indexOf('kind:')===0) return (KINDN[p.slice(5)]||p.slice(5)); if(p.slice(-1)==='*'){ var base=p.slice(0,-1); if(base==='dish') return '요리'; if(base==='seed_') return '씨앗'; if(base.indexOf('dish_')===0){ var dd=DM[base.slice(5)]; return dd?dd[1]:base; } return base; } var it=item(p); return it.n; }
function addFr(v,n,quiet){ var d=vd(v), old=lvOf(d.fr); if(n>0&&X.buffOn('calm')) n=Math.round(n*1.5); d.fr=Math.max(0,d.fr+n); var nw=lvOf(d.fr); save(); if(nw>old) for(var l=old+1;l<=nw;l++) levelUp(v,l); return n; }
function levelUp(v,l){ var d=vd(v); if(d.rw[l]) return; d.rw[l]=1; var msg='';
  if(l===1){ gain(300); msg='🔔 300벨'; T2.stamp&&T2.stamp('friend'); }
  else if(l===2){ addBag('furn_'+v.gift); msg=item('furn_'+v.gift).e+' '+item('furn_'+v.gift).n; }
  else if(l===3){ var sps=Object.keys(X.FLOW), sd=sps[(v.i*2+1)%sps.length]; addBag('seed_'+sd+'_o',3); msg='🌱 주황 '+X.FLOW[sd][0]+' 씨앗 ×3'; }
  else if(l===4){ gain(1500); addBag('furn_photo'); msg='🔔 1,500벨 + 🖼️ 우정 액자'; T2.stamp&&T2.stamp('bff'); }
  save(); setTimeout(function(){ toast('💖 '+v.n+'와(과) 친밀도 ♥'+l+'! 선물: '+msg); T2.confetti&&T2.confetti(26); },700); }
function lineFor(v){ var d=vd(v), l=lvOf(d.fr), tier=l<=0?0:l<=2?1:2, P=PERS[v.pers]||PERS['활발'], hr=T2.hour(), w=window.WEATHER&&WEATHER.kind, pool=[];
  var VT=T2.VTALK; if(!d.met&&d.fr>0) d.met=1; if(VT&&d.met&&RND()<.72){ var vt=VT.pick(v,tier,VIL.filter(function(o){ return o!==v&&!o.gone; }).map(function(o){ return o.n; })); if(vt) return vt; } if(!d.met){ d.met=1; return (P[0].filter(function(t){ return t.indexOf('{n}')>=0; })[0]||P[0][0]).replace(/\{n\}/g,v.n); }
  if(RND()<0.4){ if(w==='rain'||w==='storm') pool=SIT.rain; else if(w==='snow') pool=SIT.snow; else if(hr>=20||hr<5) pool=SIT.night; else if(hr>=5&&hr<9) pool=SIT.morning; }
  var arr=pool.length?pool:P[tier]; if(tier) arr=arr.concat(P[tier-1].slice(1)); if(VT) arr=VT.fresh(v,arr); var ln=arr[Math.floor(RND()*arr.length)]; if(VT) VT.keep(v,ln); return ln.replace(/\{n\}/g,v.n); }

/* ═══════════ 요리 ═══════════ */
var DISHES=[['grill','생선구이','🍢',[['kind:fish',1]],400,'luck',10],['salad','과일 샐러드','🥗',[['fruit',2]],350,'forage',10],['stew','버섯 스튜','🍲',[['mush',2],['weed',1]],600,'rich',10],['tea','꽃차','🍵',[['kind:flower',1]],300,'calm',15],['ramen','해물 라면','🍜',[['shell',2],['kind:fish',1]],900,'luck',20],['toast','꿀 토스트','🍯',[['bug_bee',1],['fruit',1]],700,'sweet',15],['sushi','모둠 초밥','🍣',[['kind:fish',2],['shell',1]],1200,'rich',20],['pie','사과 파이','🥧',[['fruit',3]],800,'calm',20]];
var DM={}; DISHES.forEach(function(d){ DM[d[0]]=d; });
X.HOOKS.push(function(id){ if(id.indexOf('dish_')!==0) return null; var p=id.split('_'), d=DM[p[1]], q=Math.min(3,Math.max(1,+p[2]||1)); if(!d) return null;
  return {n:d[1]+' '+'★'.repeat(q),e:d[2],p:Math.round(d[4]*(1+0.25*(q-1))),k:'dish',eat:function(){ var mins=d[6]*(0.7+0.3*q); X.setBuff(d[5],mins*60000); toast('😋 '+d[1]+' 냠냠! '+X.BUFFN[d[5]][0]+' '+Math.round(mins)+'분 ('+X.BUFFN[d[5]][1]+')'); T2.beep&&T2.beep(700,0.15,'sine',0.05); return true; }}; });
function idsFor(ing){ if(ing[0].indexOf('kind:')===0){ var k=ing[0].slice(5), a=A(); return Object.keys(a.bag).filter(function(id){ var it=item(id); return a.bag[id]>0&&it.k===k&&!it.raw&&!it.x; }).sort(function(x,y){ return item(x).p-item(y).p; }); } return bag(ing[0])>0?[ing[0]]:[]; }
function haveCount(ing){ var n=0; idsFor(ing).forEach(function(id){ n+=bag(id); }); return n; }
function canCook(d){ return true; }
function consume(d){ return []; var used=[]; d[3].forEach(function(g){ var need=g[1]; idsFor(g).forEach(function(id){ while(need>0&&bag(id)>0){ addBag(id,-1); need--; used.push(id); } }); }); return used; }
function ingText(g){ var have=haveCount(g), nm=g[0].indexOf('kind:')===0?(KINDN[g[0].slice(5)]):item(g[0]).n, em=g[0].indexOf('kind:')===0?'':item(g[0]).e; return em+nm+' '+g[1]+'<span style="color:'+(have>=g[1]?'#5aa66a':'#d04040')+'">('+have+')</span>'; }
function cookGame(d,done){
  T2.modal('🍳 '+d[2]+' '+d[1],function(el,api){
    var steps=['🔥 불 조절','🥄 간 맞추기','🍽️ 예쁘게 담기'], si=0, pts=[], t0=performance.now(), spd=1.0+RND()*0.4, ctr=0.3+RND()*0.4, wid=0.16;
    var title=h('div','text-align:center;font-weight:900;font-size:16px;margin-bottom:4px'), sub=h('div','text-align:center;font-size:12px;color:#8a7a64;margin-bottom:10px','초록 칸에 맞춰 "지금!"을 눌러요'), track=h('div','position:relative;height:34px;background:#eadcc2;border-radius:17px;overflow:hidden;margin:6px 4px'), zone=h('div','position:absolute;top:0;bottom:0;background:rgba(90,166,106,.55)'), mk=h('div','position:absolute;top:2px;bottom:2px;width:8px;border-radius:4px;background:#d9602a;left:0'), res=h('div','text-align:center;font-weight:800;min-height:40px;margin-top:8px;line-height:1.5');
    track.appendChild(zone); track.appendChild(mk); el.appendChild(title); el.appendChild(sub); el.appendChild(track); el.appendChild(res);
    function setZone(){ ctr=0.2+RND()*0.6; zone.style.left=((ctr-wid/2)*100)+'%'; zone.style.width=(wid*100)+'%'; title.textContent=steps[si]+'  ('+(si+1)+'/3)'; spd=1.0+si*0.25+RND()*0.3; t0=performance.now(); }
    setZone(); var pos=0, run=true;
    (function loop(){ if(!run||api.closed) return; var t=(performance.now()-t0)/1000*spd, u=t%2; pos=u<1?u:2-u; mk.style.left='calc('+(pos*100)+'% - '+(pos*8)+'px)'; requestAnimationFrame(loop); })();
    var go=T2.btn('🍳 지금!','g',function(){ if(!run) return; var dist=Math.abs(pos-ctr), p=dist<wid/2?3:dist<wid?2:1; pts.push(p); T2.beep&&T2.beep(400+p*200,0.1,'triangle',0.05); res.innerHTML=(p===3?'✨ 완벽!':p===2?'👍 좋아요':'😅 아쉬워요'); si++;
      if(si<3){ setZone(); return; }
      run=false; go.remove(); var q=Math.max(1,Math.round(pts.reduce(function(a,b){ return a+b; },0)/3)); if(!canCook(d)){ res.innerHTML='재료가 부족해졌어요!'; return; } consume(d); var id='dish_'+d[0]+'_'+q; addBag(id); st('cooked'); save(); T2.stamp&&T2.stamp('cook2');
      res.innerHTML='🎉 <b>'+d[1]+' '+'★'.repeat(q)+'</b> 완성!<br><span style="font-size:12px;color:#8a7a64">주머니에서 먹거나 주민에게 선물해 보세요</span>'; T2.confetti&&T2.confetti(14); T2.beep&&T2.beep(880,0.25,'sine',0.06);
      var ok=T2.btn('확인','b',function(){ api.close(); done&&done(); }); ok.style.cssText+=';display:block;margin:8px auto'; el.appendChild(ok); });
    go.style.cssText+=';display:block;margin:10px auto;font-size:18px;padding:12px 30px'; el.appendChild(go); },{sticky:true}); }
var KT={cook:{label:'🍳 요리하기',render:function(el,re){ X.syncFish(); el.appendChild(X.bellBar()); el.appendChild(h('div','font-size:12px;color:#8a7a64;margin-bottom:8px','재료를 모아 요리를 만들어요. 타이밍 게임 결과에 따라 ★1~3 (★이 높을수록 비싸고 효과가 길어요).'));
  DISHES.forEach(function(d){ var ok=canCook(d), bf=X.BUFFN[d[5]]; var b=sb(ok?'🍳 만들기':'재료 부족',ok?'g':'k',function(){ if(!ok) return; var api=document.querySelector('.t2x'); cookGame(d,re); }); if(!ok) b.style.opacity='0.5';
    row(el,d[2],d[1]+' <span style="font-weight:400;color:#8a7a64;font-size:11px">('+comma(d[4])+'벨~)</span><br><span style="font-weight:600;font-size:12px">'+d[3].map(ingText).join(' · ')+'</span><br><span style="font-weight:400;color:#d9602a;font-size:11px">'+bf[0]+' '+d[6]+'분~ · '+bf[1]+'</span>',[b]); }); }},
 eat:{label:'🍽️ 먹기',render:function(el,re){ var a=A(), ids=Object.keys(a.bag).filter(function(id){ return a.bag[id]>0&&item(id).k==='dish'; }); if(!ids.length){ el.appendChild(h('div','text-align:center;padding:26px;color:#8a7a64','만든 요리가 없어요.')); return; }
  ids.forEach(function(id){ var it=item(id); row(el,it.e,it.n+' ×'+a.bag[id]+'<br><span style="font-weight:400;color:#8a7a64;font-size:11px">판매가 '+comma(it.p)+'벨</span>',[sb('😋 먹기','b',function(){ if(it.eat()){ addBag(id,-1); save(); } re(); })]); }); }}};
function openKitchen(){ if(T2.anyModal()) return; var hr=T2.hour(); if(hr<7||hr>=23){ toast('🍳 부엌은 07시~23시에 써요'); return; } X.tabsModal('🍳 마을 부엌',KT,'cook'); }

/* ═══════════ 마을 평가 · 도감 보상 ═══════════ */
var TL=[0,40,120,260,450,700], TN=['신입 마을','작은 마을','아기자기한 마을','살기 좋은 마을','인기 마을','전설의 마을'];
function townStats(){ var a=A(), fl=0, tr=0, fu=0, types={}, D=T2.data();
  a.placed.forEach(function(o){ if(o.k==='plant'&&X.plantStage(o)>=3) fl++; else if(o.k==='tree'&&X.plantStage(o)>=2) tr++; else if(o.k==='furn'){ fu++; types[o.t]=1; } });
  var fr=0; VIL.forEach(function(v){ fr+=vd(v).fr; }); var don=Object.keys(a.don).length, bugs=Object.keys(a.bugs).length, fs=X.fishList().filter(function(f){ return f[4]!=='x'&&D.fish[f[0]]&&D.fish[f[0]].n>0; }).length;
  var rows=[['🌷 활짝 핀 꽃',fl,3],['🌳 자란 나무',tr,4],['🪑 가구',fu,2],['🎨 가구 종류',Object.keys(types).length,5],['💖 주민 친밀도 합',fr,0.5],['🦉 박물관 기증',don,3],['🦋 잡은 곤충 종류',bugs,2],['🐟 낚은 물고기 종류',fs,2],['🔔 누적 수입(500벨당)',Math.floor((a.st.earned||0)/500),1]];
  var score=0; rows.forEach(function(r){ score+=r[1]*r[2]; }); return {rows:rows,score:Math.floor(score)}; }
function townLv(score){ var l=0; TL.forEach(function(t,i){ if(score>=t) l=i; }); return l; }
var TREW=[null,['🔔 500벨',function(){ gain(500); }],['⛲ 분수대 레시피 + 🔔 1,000벨',function(){ A().rec.fountain=1; gain(1000); }],['🗿 동상 레시피 + 🔔 2,000벨',function(){ A().rec.statue=1; gain(2000); }],['🔔 3,000벨',function(){ gain(3000); }],['🔔 5,000벨 + 👑 마을 왕관',function(){ gain(5000); addBag('furn_tr_town'); T2.stamp&&T2.stamp('town6'); }]];
function collections(){ var a=A(), D=T2.data(), fl=X.fishList().filter(function(f){ return f[4]!=='x'; }), bugD=X.BUGS.filter(function(b){ return a.don['bug_'+b[0]]; }).length, fishD=fl.filter(function(f){ return a.don['fish_'+f[0]]; }).length, fosD=X.FOSS.filter(function(f){ return a.don['fossil_'+f[0]]; }).length, fdx=Object.keys(a.fdex||{}).length;
  var tot=X.BUGS.length+fl.length+X.FOSS.length, don=bugD+fishD+fosD, pct=Math.floor(don/tot*100);
  return [['tr_bug','🦋 곤충 전부 기증 ('+bugD+'/'+X.BUGS.length+')',bugD,X.BUGS.length,'🏆 곤충 트로피',function(){ addBag('furn_tr_bug'); }],['tr_fish','🐟 물고기 전부 기증 ('+fishD+'/'+fl.length+')',fishD,fl.length,'🏆 물고기 트로피',function(){ addBag('furn_tr_fish'); }],['tr_fossil','🦴 화석 전부 기증 ('+fosD+'/'+X.FOSS.length+')',fosD,X.FOSS.length,'🏆 화석 트로피',function(){ addBag('furn_tr_fossil'); }],['tr_flower','🌷 꽃 도감 12색 ('+fdx+'/12)',fdx,12,'🏆 꽃 트로피',function(){ addBag('furn_tr_flower'); }],
   ['p25','📚 박물관 25% ('+pct+'%)',pct,25,'🔔 1,000벨',function(){ gain(1000); }],['p50','📚 박물관 50%',pct,50,'🔔 2,000벨',function(){ gain(2000); }],['p75','📚 박물관 75%',pct,75,'🔔 3,000벨',function(){ gain(3000); }],['p100','📚 박물관 100% 완성!',pct,100,'🔔 5,000벨',function(){ gain(5000); T2.confetti&&T2.confetti(40); }]]; }
function whereNow(v){ var r=RT[v.id]; if(!r) return '?'; if(r.sleep) return '🏡 집에서 쿨쿨 자는 중'; var pl=r.place; if(pl==='eve') pl=v.eve; return {yard:'🏡 집 앞마당',fav:{camp:'⛺ 캠핑장',lake:'🦢 동탄호수',museum:'🦉 박물관 앞',port:'⚓ 여수 항구',odongdo:'🌺 오동도'}[v.fav]||'산책 중',plaza:'⛲ 마을 광장',camp:'⛺ 캠핑장',museum:'🦉 박물관 앞'}[pl]||'산책 중'; }
Tabs.village={label:'🏘️ 마을',render:function(el,re){ var a=A(), S=townStats(), lv=townLv(S.score), nx=TL[lv+1], base=TL[lv]; a.tl=a.tl||{}; a.coll=a.coll||{};
  el.appendChild(h('div','text-align:center;margin-bottom:6px','<div style="font-size:12px;color:#8a7a64;font-weight:800">우리 마을 평가</div><div style="font-size:26px;font-weight:900;color:#d9602a">'+'★'.repeat(lv+1)+'<span style="color:#d8c8a8">'+'★'.repeat(5-Math.min(5,lv))+'</span></div><div style="font-weight:900">Lv.'+(lv+1)+' '+TN[lv]+' · '+S.score+'점</div>'));
  if(nx){ var bar=h('div'); bar.className='t2bar'; bar.innerHTML='<i style="width:'+Math.round((S.score-base)/(nx-base)*100)+'%"></i>'; el.appendChild(bar); el.appendChild(h('div','font-size:11px;color:#8a7a64;margin:2px 0 8px','다음 단계까지 '+(nx-S.score)+'점')); }
  var rows=h('div','font-size:12px;line-height:1.7;background:#fff;border:2px solid #f0e2c8;border-radius:12px;padding:8px 12px;margin-bottom:8px'); rows.innerHTML=S.rows.map(function(r){ return r[0]+' <b>'+r[1]+'</b> <span style="color:#a89878">(+'+Math.round(r[1]*r[2])+')</span>'; }).join('<br>'); el.appendChild(rows);
  for(var l=1;l<=5;l++) (function(l){ var got=a.tl[l], ok=lv>=l; var b=sb(got?'✔ 받음':ok?'🎁 받기':'🔒','g',function(){ if(!ok||got) return; a.tl[l]=1; TREW[l][1](); save(); toast('🏘️ 마을 Lv.'+(l+1)+' 달성 보상!'); T2.confetti(24); re(); }); if(!ok||got) b.className=b.className.replace(' g',' k'); row(el,'🏘️','Lv.'+(l+1)+' '+TN[l]+' ('+TL[l]+'점)<br><span style="font-weight:600;color:#d9602a;font-size:12px">'+TREW[l][0]+'</span>',[b]); })(l);
  el.appendChild(h('div','font-weight:900;margin:14px 0 6px','🏆 도감 완성 보상')); collections().forEach(function(c){ var ok=c[2]>=c[3], got=a.coll[c[0]]; var b=sb(got?'✔ 받음':ok?'🎁 받기':Math.min(c[2],c[3])+'/'+c[3],ok&&!got?'g':'k',function(){ if(!ok||got) return; a.coll[c[0]]=1; c[5](); save(); toast('🏆 도감 보상! '+c[4]); T2.confetti(26); re(); }); row(el,'🏆',c[1]+'<br><span style="font-weight:600;color:#d9602a;font-size:12px">'+c[4]+'</span>',[b]); });
  el.appendChild(h('div','font-weight:900;margin:14px 0 6px','🐾 마을 주민')); VIL.forEach(function(v){ var d=vd(v), l=lvOf(d.fr); row(el,v.e,'<b>'+v.n+'</b> <span style="font-weight:400;color:#8a7a64;font-size:11px">'+v.sp+' · '+v.pers+'</span><br><span style="color:#e0507a">'+hearts(l)+'</span> <span style="font-weight:400;color:#8a7a64;font-size:11px">'+(LVT[l+1]!=null?d.fr+'/'+LVT[l+1]:'MAX')+'</span><br><span style="font-weight:400;color:#8a7a64;font-size:11px">지금: '+whereNow(v)+'</span>'); }); }};
X.GUIDE.push(['talk','💬 주민과 이야기하기','마을의 동물 친구에게 다가가 "이야기하기"',function(){ return A().st.talks||0; },1,150],['gift','🎁 주민에게 선물하기','주민 대화창 > 선물하기 (좋아하는 걸 주면 더 좋아해요)',function(){ return A().st.gifts||0; },1,200],['cook','🍳 요리 만들기','마을 부엌에서 재료로 요리를 만들어요',function(){ return A().st.cooked||0; },1,250],['breed','🌈 꽃 교배하기','다른 색 꽃을 가까이 심고 물 주기',function(){ return A().st.bred||0; },1,300]);
T2.STAMPS.push(['friend','🤝','첫 친구','주민과 친밀도 ♥1'],['bff','💞','마을 베프','주민과 친밀도 ♥4'],['cook2','🍳','마을 요리사','마을 부엌에서 요리 완성'],['breed','🌈','꽃 교배','교배로 새 색 꽃 만들기'],['town6','🏰','전설의 마을','마을 평가 최고 단계']);

/* ═══════════ 주민 대화창 ═══════════ */
function openVil(v,knock){
  if(T2.anyModal()) return; var mode='main', say=null, hr=T2.hour(), sleepy=knock&&(hr<8||hr>=22);
  T2.modal(v.e+' '+v.n,function(el,api){
    function head(){ var d=vd(v), l=lvOf(d.fr); el.appendChild(h('div','text-align:center;font-size:54px;line-height:1.1;margin-bottom:2px',v.e)); el.appendChild(h('div','text-align:center;font-weight:800;font-size:13px','<span style="color:#8a7a64">'+v.sp+' · '+v.pers+'</span> <span style="color:#e0507a;letter-spacing:2px">'+hearts(l)+'</span> <span style="font-size:11px;color:#a89878">'+(LVT[l+1]!=null?d.fr+'/'+LVT[l+1]:'MAX')+'</span>'));
      el.appendChild(h('div','background:#fff;border:2px solid #f0e2c8;border-radius:14px;padding:10px 12px;margin:8px 0;line-height:1.55;font-weight:700;min-height:44px','“'+(say||(sleepy?'…zzZ… 으음…? 누구세요… 아직 졸려요…':lineFor(v)))+'”')); }
    function back(){ var b=T2.btn('← 돌아가기','k',function(){ mode='main'; render(); }); el.appendChild(b); }
    function render(){ el.innerHTML=''; var d=vd(v), today=ymd(), a=A(); head();
      if(mode==='main'){
        var tb=T2.btn(d.talk===today?'💬 이야기하기 (오늘 완료)':'💬 이야기하기 (+2)','g',function(){ if(d.talk!==today){ d.talk=today; st('talks'); var g=addFr(v,sleepy?1:2); say=lineFor(v)+(g?'  (💖+'+g+')':''); } else say=lineFor(v); save(); render(); }); el.appendChild(tb);
        el.appendChild(T2.btn('🎁 선물하기','b',function(){ mode='gift'; render(); }));  el.appendChild(T2.btn('📖 프로필','k',function(){ mode='prof'; render(); })); }
      else if(mode==='gift'){ back(); var done=d.gift===today; el.appendChild(h('div','font-size:12px;color:#8a7a64;margin:6px 0',done?'오늘은 이미 선물을 받았어요. (내일 또!)':'하루에 한 번 호감도가 올라요.'+(X.buffOn('sweet')?' 🍯 달콤 버프: 호감 2배!':'')));
        var ids=Object.keys(a.bag).filter(function(id){ return a.bag[id]>0&&item(id).k!=='?'&&!item(id).raw; }).sort(function(x,y){ return X.kindOrder(item(x).k)-X.kindOrder(item(y).k); }); if(!ids.length) el.appendChild(h('div','text-align:center;padding:20px;color:#8a7a64','줄 수 있는 물건이 없어요.'));
        ids.forEach(function(id){ var it=item(id), pr=lvOf(d.fr)>=2?pref(v,id):null, tag=pr==='love'?'💖':pr==='like'?'👍':pr==='hate'?'😖':''; row(el,it.e,it.n+' ×'+a.bag[id]+(tag?' <span style="font-size:15px">'+tag+'</span>':''),[sb('선물','g',function(){ if(done){ say='고마워! 하지만 오늘은 충분히 받았어.'; render(); return; } var p=pref(v,id), base={love:12,like:6,none:2,hate:-3}[p]; if(item(id).k==='dish'&&base>0) base+=2; if(base>0&&X.buffOn('sweet')){ base*=2; delete A().buff.sweet; } addBag(id,-1); d.gift=today; st('gifts'); var g=addFr(v,base); var R=REACT[p]; say=R[Math.floor(RND()*R.length)]+'  ('+(g>=0?'💖+':'💔')+g+')'; save(); mode='main'; render(); })]); }); }
      else if(mode==='req'){ back(); var q=d.rq; if(!q||q.d!==today||(!q.done&&q.id&&q.id!=='fruit'&&!T2.cz.stockHas(q.id))){ q=d.rq=genReq(v,today); } var have=q.id?bag(q.id):reqCount(q.k), nm=q.id?item(q.id).e+item(q.id).n:(KINDN[q.k]||q.k);
        if(q.done){ el.appendChild(h('div','text-align:center;padding:20px;font-weight:700','오늘은 이미 도와줬어요. 정말 고마워!<br><span style="font-size:12px;color:#8a7a64">내일 새 부탁이 생길 거예요.</span>')); }
        else { el.appendChild(h('div','background:#fff7e0;border:2px dashed #e8c88a;border-radius:14px;padding:12px;margin:8px 0;line-height:1.6','“'+q.t.replace('{n}',q.n)+'”<br><b>필요: '+nm+' ×'+q.n+'</b> <span style="color:'+(have>=q.n?'#5aa66a':'#d04040')+'">(보유 '+have+')</span>'+(q.id&&q.id!=='fruit'?'<br><span style="font-size:12px;color:#5a7ab0">🛒 오늘 마을 장터에서 팔아요</span>':q.k==='seed'?'<br><span style="font-size:12px;color:#5a7ab0">🏪 너굴 상점에서 팔아요</span>':q.k==='crop'?'<br><span style="font-size:12px;color:#5a7ab0">🌾 농장 밭에서 길러요</span>':'')+'<br><span style="font-size:12px;color:#d9602a">보상: 🔔 '+comma(q.r)+'벨 + 💖 +'+q.f+(lvOf(d.fr)>=2?' + 🎁 보너스':'')+'</span>'));
          var cb=T2.btn(have>=q.n?'✅ 건네주기':'재료가 부족해요',have>=q.n?'g':'k',function(){ if((q.id?bag(q.id):reqCount(q.k))<q.n){ toast('아직 재료가 부족해요'); return; } takeReq(q); q.done=1; gain(q.r); var g=addFr(v,q.f); var bonus=''; if(lvOf(d.fr)>=2){ var bm=['wood','stone','clay','iron','shell'][Math.floor(RND()*5)]; addBag(bm,2); bonus=' + '+item(bm).e+' ×2'; } st('requests'); save(); say='정말 고마워! 덕분에 살았어~  (🔔+'+comma(q.r)+bonus+', 💖+'+g+')'; T2.confetti&&T2.confetti(18); mode='main'; render(); }); el.appendChild(cb); } }
      else { back(); var l=lvOf(d.fr), L=[]; function lst(arr,mx){ return arr.slice(0,mx).map(patName).join(', '); }
        el.appendChild(h('div','background:#fff;border:2px solid #f0e2c8;border-radius:14px;padding:12px;line-height:1.8;margin:8px 0','🎂 종족: '+v.sp+'<br>🎭 성격: '+v.pers+'<br>🏡 집: '+v.n+'네 집 (마을 가장자리)<br>🕒 일과: 아침 집 앞 → 낮 '+{camp:'캠핑장',lake:'동탄호수',museum:'박물관',port:'여수 항구',odongdo:'오동도'}[v.fav]+' → 저녁 '+{plaza:'마을 광장',camp:'캠핑장',museum:'박물관'}[v.eve]+' → 밤 집<br>💖 좋아하는 것: '+(l>=2?lst(v.love,9):l>=1?lst(v.love,1)+' 외 …':'<span style="color:#a89878">친해지면 알려 줄게요 (♥1)</span>')+'<br>👍 괜찮아하는 것: '+(l>=3?lst(v.like,9):'<span style="color:#a89878">♥3에서 공개</span>')+'<br>😖 싫어하는 것: '+(l>=4?lst(v.hate,9):'<span style="color:#a89878">♥4에서 공개</span>'))); }
    } render(); },{}); }
function reqCount(k,isId){ if(isId) return bag(k); var a=A(), n=0; Object.keys(a.bag).forEach(function(id){ var it=item(id); if(it.k===k&&!it.raw&&!it.x) n+=a.bag[id]; }); return n; }
function takeReq(q){ var need=q.n; if(q.id){ addBag(q.id,-need); return; } var a=A(); Object.keys(a.bag).filter(function(id){ var it=item(id); return it.k===q.k&&!it.raw&&!it.x; }).sort(function(x,y){ return item(x).p-item(y).p; }).forEach(function(id){ while(need>0&&bag(id)>0){ addBag(id,-1); need--; } }); }
function genReq(v,d){ var r=T2.hash(d*31+v.i*7), n1=1+Math.floor(r*2), pool=[{k:'bug',n:n1,t:'곤충을 {n}마리만 구해다 줄래?',u:90},{k:'fish',n:1,t:'물고기가 먹고 싶어! {n}마리만 낚아다 줄래?',u:150},{k:'flower',n:n1,t:'예쁜 꽃이 {n}송이 필요해.',u:90},{id:'wood',n:3+Math.floor(r*3),t:'나뭇가지가 {n}개 필요한데 구해다 줄래?',u:40},{id:'stone',n:2+Math.floor(r*3),t:'돌멩이 {n}개만 모아다 줘!',u:50},{id:'shell',n:2+Math.floor(r*2),t:'조개껍데기를 {n}개 모으고 있어. 도와줄래?',u:60},{id:'fruit',n:2+Math.floor(r*2),t:'과일이 {n}개 필요해. 배고파…',u:60},{k:'dish',n:1,t:'맛있는 요리 하나만 만들어 줘! 배고파…',u:300}];
  /* 재료는 오늘 장터에서 살 수 있을 때만 부탁한다(바닥에서 줍는 재료는 없앴다) */ pool=pool.filter(function(p){ return !p.id||p.id==='fruit'||(T2.cz&&T2.cz.stockHas&&T2.cz.stockHas(p.id)); }).concat([{k:'crop',n:n1,t:'갓 딴 농작물 {n}개만 나눠 줄래? 수프를 끓이려고!',u:110},{k:'seed',n:2+Math.floor(r*2),t:'마당에 씨앗을 {n}개 심어 보고 싶어. 구해다 줄래?',u:40}]);
  var q=pool[Math.floor(T2.hash(d*17+v.i*3)*pool.length)]; return {d:d,k:q.k,id:q.id,n:q.n,t:q.t,r:150+q.u*q.n,f:q.k==='dish'?14:8+q.n}; }

/* ═══════════ 월드: 집 · 주민 · 부엌 ═══════════ */
var root=null, PL={}, RT={}, wasHub=false;
function mkAnimal(v){
  var g=new T.Group(), bd=v.body, bl=v.belly; var arms=[];
  sp(g,M(bd),0,0.42,0,0.3,0.34,0.26); sp(g,M(bl),0,0.4,0.12,0.2,0.24,0.14);
  var hd=new T.Group(); hd.position.set(0,0.86,0); g.add(hd); sp(hd,M(bd),0,0,0,0.3,0.27,0.27);
  [-1,1].forEach(function(s){ sp(hd,M(0x222222),s*0.11,0.03,0.22,0.035); sp(hd,M(0xffffff),s*0.11+s*0.008,0.045,0.255,0.012); sp(hd,M(0xff9a9a),s*0.19,-0.06,0.17,0.045,0.03,0.02); });
  sp(hd,M(bl),0,-0.06,0.22,0.1,0.07,0.07); sp(hd,M(0x2a2a2a),0,-0.03,0.285,0.03,0.022,0.02);
  if(v.ear==='round'){ [-1,1].forEach(function(s){ sp(hd,M(bd),s*0.21,0.24,0,0.09); sp(hd,M(bl),s*0.21,0.24,0.04,0.05); }); }
  else if(v.ear==='long'){ [-1,1].forEach(function(s){ sp(hd,M(bd),s*0.1,0.5,0,0.065,0.26,0.05); sp(hd,M(bl),s*0.1,0.5,0.03,0.035,0.2,0.02); }); }
  else if(v.ear==='tri'){ [-1,1].forEach(function(s){ cn(hd,M(bd),s*0.17,0.3,0,0.09,0.2); cn(hd,M(bl),s*0.17,0.28,0.03,0.05,0.12); }); }
  else if(v.ear==='none'){ cn(hd,M(0xff8a2a),0,-0.04,0.3,0.06,0.14,PI/2); }
  sp(hd,EM(v.acc,0.35),0.18,0.27,0.1,0.055);
  [-1,1].forEach(function(s){ var ar=sp(g,M(bd),s*0.29,0.42,0,0.085,0.17,0.085); ar.userData.arm=s; arms.push(ar); sp(g,M(bd),s*0.12,0.08,0.03,0.11,0.08,0.14); });
  if(v.tail==='big'){ sp(g,M(bd),0,0.5,-0.33,0.17,0.3,0.14); sp(g,M(bl),0,0.58,-0.36,0.09,0.2,0.06); }
  else if(v.tail==='short'){ sp(g,M(bd),0,0.3,-0.27,0.08); }
  else if(v.tail==='fluff'){ sp(g,M(0xffffff),0,0.3,-0.28,0.11); }
  else if(v.tail==='long'){ cy(g,M(bd),0,0.3,-0.3,0.035,0.5,PI/2.6); }
  else if(v.tail==='foxtail'){ sp(g,M(bd),0,0.34,-0.34,0.13,0.14,0.28); sp(g,M(0xffffff),0,0.34,-0.55,0.1,0.1,0.1); }
  g.scale.setScalar(1.02); g.userData={hd:hd,arms:arms}; return g; }
function jit(id,k){ return (T2.hash(id.length*977+id.charCodeAt(0)*31+k)-0.5)*3.2; }
function tgtOf(v,slot){ var rt=RT[v.id]; if(slot==='yard') return [rt.home[0]+jit(v.id,1)*0.6,rt.home[1]-3.2+jit(v.id,2)*0.5]; if(slot==='fav') return PL[v.fav]||PL.plaza; if(slot==='eve') return PL[v.eve]||PL.plaza; return PL.plaza; }
function slotAt(v,hr){ var w=window.WEATHER&&WEATHER.kind, rain=(w==='rain'||w==='storm'); if(hr<8||hr>=22) return 'sleep'; if(hr<11) return 'yard'; if(rain) return 'yard'; if(hr<15) return 'fav'; if(hr<19) return 'plaza'; return 'eve'; }
/* 설 자리: 물·벽·찻길이면 가장 가까운 빈 땅으로(시간대마다 한 번만 찾아 둔다) */
var SPOTC={}; function standAt(v,slot,x,z){ var k=v.id+slot+Math.round(x*4)+'_'+Math.round(z*4), c=SPOTC[k]; if(c) return c; function ok(a,b){ return !X.water(a,b)&&!X.solid(a,b,.32)&&!(T2.pave&&T2.pave(a,b)===1); } if(!ok(x,z)) for(var q=.6;q<9;q+=.6){ var hit=null; for(var i=0;i<14&&!hit;i++){ var a=i*.4488+q, nx=x+Math.cos(a)*q, nz=z+Math.sin(a)*q; if(ok(nx,nz)) hit=[nx,nz]; } if(hit){ x=hit[0]; z=hit[1]; break; } } if(window.__loadDone&&(!window.STREETFILL||STREETFILL.done||STREETFILL.bad)) SPOTC[k]=[x,z]; return [x,z]; }
/* 걸어갈 길 찾기: 1m 칸 A*. 찻길은 비싸고 보도는 싸다. 한 프레임에 조금씩만 계산해 화면이 끊기지 않는다 */
var WAY=null; function wayNew(r,tx,tz){ var ox=Math.round(r.x), oz=Math.round(r.z), H=[], G0=new Map(), F=new Map(), C=new Map(), gx=Math.round(tx), gz=Math.round(tz), n=0;
  function K(x,z){ return (x+4000)*10000+z+4000; }
  function cost(x,z){ var k=K(x,z), c=C.get(k); if(c===undefined){ c=X.water(x,z)||X.solid(x,z,.34)?0:(T2.pave?[1,3,.85][T2.pave(x,z)]||1:1); C.set(k,c); } return c; }
  function push(f,x,z){ H.push([f,x,z]); for(var i=H.length-1;i>0;){ var p=(i-1)>>1; if(H[p][0]<=H[i][0]) break; var t=H[p]; H[p]=H[i]; H[i]=t; i=p; } }
  function pop(){ var t=H[0], e=H.pop(); if(H.length){ H[0]=e; for(var i=0;;){ var l=2*i+1, m=i; if(l<H.length&&H[l][0]<H[m][0]) m=l; if(l+1<H.length&&H[l+1][0]<H[m][0]) m=l+1; if(m===i) break; var q=H[m]; H[m]=H[i]; H[i]=q; i=m; } } return t; }
  G0.set(K(ox,oz),0); push(0,ox,oz); var DN=new Set(), best=[1e9,ox,oz];
  return {r:r,tx:tx,tz:tz,step:function(ms){ var T0=performance.now(), b=0; while(++b%8||performance.now()-T0<ms){ if(!H.length||n>45000) return this.end(best[1],best[2],true); var c=pop(), x=c[1], z=c[2], k=K(x,z); if(DN.has(k)) continue; DN.add(k); n++; var h=Math.hypot(gx-x,gz-z); if(h<best[0]) best=[h,x,z]; if(h<1.1) return this.end(x,z,false); var g=G0.get(k);
      for(var dx=-1;dx<2;dx++) for(var dz=-1;dz<2;dz++){ if(!dx&&!dz) continue; var nx=x+dx, nz=z+dz, w=cost(nx,nz); if(!w||dx&&dz&&(!cost(x+dx,z)||!cost(x,z+dz))) continue; var nk=K(nx,nz); if(DN.has(nk)) continue; var ng=g+w*(dx&&dz?1.414:1), o=G0.get(nk); if(o===undefined||ng<o){ G0.set(nk,ng); F.set(nk,[x,z]); push(ng+Math.hypot(gx-nx,gz-nz)*1.9,nx,nz); } } } return false; },
    end:function(x,z,cut){ var P=[[x,z]], q; while(q=F.get(K(x,z))){ P.push(q); x=q[0]; z=q[1]; } P.reverse(); /* 한 줄로 이어지는 점은 뺀다 */ var out=[]; for(var i=1;i<P.length;i++){ var a=P[i-1], b=P[i], c=P[i+1]; if(!c||(b[0]-a[0])!==(c[0]-b[0])||(b[1]-a[1])!==(c[1]-b[1])) out.push(b); } if(!cut) out.push([tx,tz]); r.way={p:out,i:0,tx:tx,tz:tz,cut:cut}; return true; }}; }
function walk(r,gx,gz,dt,P){ var tx=gx, tz=gz, D=Math.hypot(gx-r.x,gz-r.z);
  if(D>1.4&&Math.hypot(r.x-P.px,r.z-P.pz)<=46){ if(!r.way||Math.hypot(r.way.tx-gx,r.way.tz-gz)>1){ var nw=performance.now(); if(!WAY||WAY.r!==r&&nw-WAY.t>1500) WAY=wayNew(r,gx,gz); if(WAY.r===r){ WAY.t=nw; if(Math.hypot(WAY.tx-gx,WAY.tz-gz)>1) WAY=null; else if(WAY.step(2.5)) WAY=null; } if(!r.way||Math.hypot(r.way.tx-gx,r.way.tz-gz)>1) return false; }
    var w=r.way; while(w.i<w.p.length&&Math.hypot(w.p[w.i][0]-r.x,w.p[w.i][1]-r.z)<.55){ w.i++; r.best=null; r.stuck=0; } if(w.i<w.p.length){ tx=w.p[w.i][0]; tz=w.p[w.i][1]; } else if(w.cut) return false; return walk1(r,tx,tz,dt,P,1); }
  if(WAY&&WAY.r===r) WAY=null; if(D>46) r.way=null; return walk1(r,gx,gz,dt,P); }
function walk1(r,tx,tz,dt,P,on){ var dx=tx-r.x, dz=tz-r.z, d=Math.hypot(dx,dz); if(d<0.35) return false; var dp=Math.hypot(r.x-P.px,r.z-P.pz), dq=Math.hypot(tx-P.px,tz-P.pz);
  function ok(x,z){ return !X.water(x,z)&&!X.solid(x,z,.3); }
  if(r.rest>0){ r.rest-=dt; return false; }   /* 길이 막히면 잠깐 쉬었다 다시 */
  /* 먼 곳으로는 주인공 눈에 띄지 않을 때만 옮긴다. 갈 곳이 주인공 곁이면 저만치서 걸어 들어온다 */
  if(!on&&d>40&&dp>45){ r.stuck=0; if(dq>32){ r.x=tx; r.z=tz; return false; } var k=dq>.5?18/dq:0, ax=tx+(tx-P.px)*k, az=tz+(tz-P.pz)*k; if(k&&ok(ax,az)){ r.x=ax; r.z=az; return true; } r.x=tx; r.z=tz; return false; }
  var sp2=1.45*dt, h0=Math.atan2(dx,dz), sd=r.side||1, O=[0,.45,.9,1.35,1.8,2.3], go=null; r.sdT=Math.max(0,(r.sdT||0)-dt);
  for(var i=0;i<O.length&&go==null;i++) for(var q=0;q<(i?2:1);q++){ if(q&&r.sdT>0) break; var h=h0+O[i]*(q?-sd:sd); if(ok(r.x+Math.sin(h)*sp2,r.z+Math.cos(h)*sp2)&&ok(r.x+Math.sin(h)*Math.min(d,.45),r.z+Math.cos(h)*Math.min(d,.45))){ go=h; if(i){ r.side=q?-sd:sd; r.sdT=1.6; } break; } }
  if(go!=null){ r.x+=Math.sin(go)*sp2; r.z+=Math.cos(go)*sp2; r.ry=go; } r.best=Math.min(r.best==null?1e9:r.best,d); if(go==null||d>r.best+.4) r.stuck=(r.stuck||0)+dt; else if(d<=r.best) r.stuck=0;
  if(on&&r.stuck>6){ r.way=null; r.stuck=0; r.best=null; return false; } if(r.stuck>8&&dp>25&&dq>25){ r.x=tx; r.z=tz; r.stuck=0; r.best=null; return false; } if(r.stuck>12){ r.rest=5; r.stuck=0; r.best=null; } return go!=null; }
function nearVil(P){ var best=null, bd=2.4; VIL.forEach(function(v){ var r=RT[v.id]; if(!r||r.sleep||!r.g.visible) return; var d=Math.hypot(r.x-P.px,r.z-P.pz); if(d<bd){ bd=d; best=v; } }); return best; }
dynHook();
function dynHook(){ X.dynHooks.push(function(P){ var v=nearVil(P); if(!v) return null; var r=RT[v.id]; return {x:r.x,z:r.z,l:JOSA('💬 '+v.n+'와(과) 이야기하기'),a:function(){ openVil(v); }}; }); }

function spawnVil(v){
  var P0=v.at?function(){ return v.at; }:T2.freeSpot; var hg=new T.Group(); root.add(hg); v._hg=hg; v.gone=false; if(!v.i&&v.i!==0){ v.i=VIL.indexOf(v); } VM[v.id]=v;
      var hp=P0(v.home[0],v.home[1],3.2,22), gy=GH(hp[0],hp[1]); T2.reserve(hp[0],hp[1],4);
      X.house(hg,hp[0],hp[1],gy,v.wall,v.roof,3.2,2.6); plate(hg,v.n+'네 집',v.e+' '+v.sp,'#'+('000000'+v.roof.toString(16)).slice(-6),2.4,0.55,hp[0],gy+2.15,hp[1]-1.35,PI);
      if(COL.box) v._col=COL.box(hp[0],hp[1],1.7,1.4); var dx=hp[0], dz=hp[1]-3.0; padRing(hg,dx,dz,v.roof,GH(dx,dz));
      v._spot=T2.spot({id:'vil_door_'+v.id,x:dx,z:dz,r:1.9,label:function(){ var r=RT[v.id]; return (r&&r.sleep)?'🚪 '+v.n+'네 집 문 두드리기 (자는 중?)':'🚪 '+v.n+'네 집 문 두드리기'; },act:function(){ openVil(v,true); },when:function(){ if(v.gone) return false; var r=RT[v.id]; return !!(r&&(r.sleep||Math.hypot(r.x-dx,r.z-dz)<6)); }});
      var g=mkAnimal(v); v._g=g; root.add(g); g.visible=false; RT[v.id]={g:g,x:hp[0],z:hp[1]-2.2,ry:PI,home:hp,sleep:true,place:'sleep',t:RND()*6};}
var HOMES={}; /* 이사 간 원래 주민의 집터(다시 오면 그 자리로) */ function dropVil(v){ v.gone=true; if(RT[v.id]&&RT[v.id].home) HOMES[v.id]=RT[v.id].home; var i=VIL.indexOf(v); if(i>=0) VIL.splice(i,1); delete VM[v.id]; if(v._hg) root.remove(v._hg); if(v._col) T2.late(function(){ v._col.dead=true; }); /* 집터에 보이지 않는 벽이 남지 않게. 켤 때는 마을 배치가 다 끝난 뒤에 치운다 */ if(v._g) root.remove(v._g); delete RT[v.id]; }
G3.register('villagers',{
  build:function(G){
    root=new T.Group(); root.name='villagers'; G.scene.add(root);
    var P0=T2.freeSpot;
    PL.plaza=P0(0,12,0.6,14); PL.lake=P0(55,100,0.6,16); PL.port=P0(46,236,0.6,12); PL.odongdo=P0(38,314,0.6,10);
    if(T2.camp) PL.camp=[T2.camp.x+3,T2.camp.z-3]; else PL.camp=PL.plaza; T2.vilCamp=PL.camp; var sh=X.shop(), mu=X.museum(); PL.museum=mu?[mu.x,mu.z-1.5]:PL.plaza; PL.shop=sh?[sh.x,sh.z-1.5]:PL.plaza;
    VIL.forEach(spawnVil);
    // 마을 부엌
    var kp=P0(-4,4,2.6,22), kg=GH(kp[0],kp[1]); T2.reserve(kp[0],kp[1],3.5); bx(root,0xe8d8b8,kp[0],kg+0.55,kp[1],2.4,1.1,1.1); bx(root,0xe8453f,kp[0],kg+1.7,kp[1]+0.2,2.8,0.12,1.6); [-1,1].forEach(function(s){ bx(root,0x6a4a30,kp[0]+s*1.3,kg+0.9,kp[1]+0.7,0.1,1.8,0.1); });
    cy(root,M(0x4a4a52),kp[0]-0.5,kg+1.2,kp[1],0.34,0.4); sp(root,M(0xcfcfd6),kp[0]-0.5,kg+1.45,kp[1],0.34,0.12,0.34); bx(root,0xffd070,kp[0]+0.6,kg+1.15,kp[1],0.5,0.08,0.4); plate(root,'마을 부엌','🍳 재료로 요리해요','#d9602a',2.6,0.6,kp[0],kg+2.25,kp[1]-0.7,PI); if(COL.box) COL.box(kp[0],kp[1],1.3,0.7);
    var kx=kp[0], kz=kp[1]-2.0; padRing(root,kx,kz,0xe8872a,GH(kx,kz)); T2.spot({id:'vil_kitchen',x:kx,z:kz,r:2.0,label:'🍳 마을 부엌에서 요리하기',act:openKitchen});
  },
  update:function(dt,G){
    if(!root) return; var S=G.state(), P=S.P, hub=S.MODE==='hub'; dt=Math.min(dt||0.016,0.1); root.visible=hub; if(!hub) return; var hr=T2.hour(), t=performance.now()/1000;
    VIL.forEach(function(v){ var r=RT[v.id]; if(!r) return; var slot=slotAt(v,hr), g=r.g;
      if(slot==='sleep'){ var door=[r.home[0],r.home[1]-2.0]; if(!r.sleep){ var arrived=!walk(r,door[0],door[1],dt,P); if(arrived||Math.hypot(r.x-P.px,r.z-P.pz)>40){ r.sleep=true; g.visible=false; r.place='sleep'; } } else g.visible=false; }
      else { if(r.sleep){ r.sleep=false; r.x=r.home[0]; r.z=r.home[1]-2.0; g.visible=true; }
        r.place=slot; var tg=tgtOf(v,slot), tx=tg[0]+(slot==='yard'?0:jit(v.id,3)), tz=tg[1]+(slot==='yard'?0:jit(v.id,4)); if(X.water(tx,tz)){ tx=tg[0]; tz=tg[1]; } { var sa=standAt(v,slot,tx,tz); tx=sa[0]; tz=sa[1]; } if(r._sl!==slot){ r._sl=slot; r.best=null; r.stuck=0; }
        var dp=Math.hypot(r.x-P.px,r.z-P.pz), moving=false; if(dp<2.8) { r.ry=Math.atan2(P.px-r.x,P.pz-r.z); } else moving=walk(r,tx,tz,dt,P);
        r.t+=dt; g.visible=true; g.position.set(r.x,GH(r.x,r.z)+(moving?Math.abs(Math.sin(r.t*9))*0.06:Math.sin(r.t*2)*0.012),r.z);
        var dy=((r.ry-g.rotation.y+PI*3)%(PI*2))-PI; g.rotation.y+=dy*Math.min(1,dt*7);
        var ud=g.userData; ud.arms.forEach(function(a){ a.rotation.x=moving?Math.sin(r.t*9)*0.7*a.userData.arm:0; }); ud.hd.rotation.y=dp<4?Math.max(-0.6,Math.min(0.6,Math.atan2(P.px-r.x,P.pz-r.z)-g.rotation.y))*0.5:0; } });
  }
});
T2.vil={homes:HOMES,genReq:genReq,mkAnimal:mkAnimal,addVillager:function(def){ if(VM[def.id]) return VM[def.id]; var v=Object.assign({},def); VIL.push(v); v.i=VIL.length-1; if(root) spawnVil(v); return v; },removeVillager:function(id){ var v=VM[id]; if(v) dropVil(v); },VM:VM,VIL:VIL,openVil:openVil,openKitchen:openKitchen,addFr:addFr,vd:vd,cookGame:cookGame,townStats:townStats,townLv:townLv,collections:collections,DISHES:DISHES,RT:RT};
})();
