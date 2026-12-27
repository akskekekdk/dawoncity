/* bgm_world.js — 🎼 어디에 있고 무엇을 하는지 보고 곡을 고른다 (bgm.js 가 연주)
 *  순서: 듣는 게임이면 조용히 → 미니게임 → 방(업종) → 탈것·활동 → 헤엄 → 가까운 명소·거리 → 산·물가 → 날씨 → 시간대(동네마다 다른 곡)
 *  T2.bgm.pick(상황) 은 시험용으로 상황을 직접 넣어 볼 수 있다.
 */
(function(){
'use strict';
var T2=window.T2; if(!T2||!T2.bgm||!T2.BGM_TRACKS) return; var TR=T2.BGM_TRACKS, B=T2.bgm;
/* 화음 진행 */
var P={ pop:[[0,'maj'],[7,'maj'],[9,'min'],[5,'maj'],[0,'maj'],[7,'maj'],[5,'maj'],[7,'sus']], city:[[5,'maj7'],[4,'min7'],[2,'min7'],[7,'dom7'],[5,'maj7'],[4,'min7'],[9,'min7'],[0,'maj7']], jazz:[[2,'min7'],[7,'dom7'],[0,'maj7'],[9,'min7'],[2,'min7'],[7,'dom7'],[4,'min7'],[9,'dom7']], sad:[[9,'min7'],[5,'maj7'],[0,'maj7'],[7,'sus'],[9,'min7'],[5,'maj7'],[2,'min7'],[7,'dom7']], walk:[[0,'maj'],[0,'maj'],[5,'maj'],[0,'maj'],[7,'maj'],[5,'maj'],[0,'maj'],[7,'dom7']], float:[[0,'maj7'],[2,'min7'],[0,'add9'],[5,'maj7'],[0,'maj7'],[4,'min7'],[5,'maj7'],[7,'sus']], minor:[[0,'min'],[8,'maj'],[3,'maj'],[10,'maj'],[0,'min'],[5,'min'],[8,'maj'],[7,'dom7']], kor:[[0,'sus'],[0,'sus'],[5,'sus'],[7,'sus'],[0,'sus'],[5,'sus'],[7,'sus'],[0,'sus']], waltz:[[0,'maj'],[0,'maj'],[7,'maj'],[7,'dom7'],[5,'maj'],[0,'maj'],[7,'dom7'],[0,'maj']], hymn:[[0,'maj'],[5,'maj'],[0,'maj'],[7,'maj'],[9,'min'],[5,'maj'],[7,'sus'],[0,'maj']], vamp:[[0,'min7'],[5,'dom7'],[0,'min7'],[5,'dom7'],[8,'maj7'],[7,'min7'],[5,'min7'],[7,'dom7']] };
var seed=300; function tr(id,n,bpm,bar,key,sc,prog,lead,lead2,comp,bass,perc,dens,x){ TR[id]=Object.assign({n:n,bpm:bpm,bar:bar,key:key,sc:sc,prog:P[prog],lead:lead,lead2:lead2,comp:comp,bass:bass,perc:perc,dens:dens,seed:seed+=17},x||{}); }
/* 동네 곡: 시간대마다 세 곡씩 */
tr('morning2','🌤️ 창문을 열면',92,12,62,'major','waltz','flute','bell','waltz',1,'none',.55);
tr('morning3','🥛 우유 배달길',104,16,57,'major','walk','marimba','flute','strum',1,'shaker',.55);
tr('day2','🚲 골목길 산책',102,16,55,'major','pop','uke','flute','strum',1,'shaker',.6);
tr('day3','🎈 느긋한 오후',88,16,58,'major','jazz','vibra','piano','jazz',2,'brush',.5,{swing:1});
tr('evening2','🍂 집으로 가는 길',78,16,55,'major','sad','harmonica','guitar','arp',1,'soft',.45);
tr('evening3','🏮 불 켜지는 거리',90,16,60,'major','city','epiano','flute','jazz',1,'soft',.5);
tr('night2','🌃 창가의 불빛',68,16,53,'major','city','epiano','vibra','pad',1,'soft',.36,{dull:1});
tr('night3','🌌 고요한 밤길',60,12,60,'major','float','vibra','music','music',0,'none',.38);
/* 날씨·계절 */
tr('rain2','☔ 우산 속 두 사람',74,16,56,'major','jazz','vibra','piano','jazz',2,'brush',.4,{dull:1});
tr('storm','⛈️ 천둥 치는 날',84,16,50,'minor','minor','strings','piano','block',3,'soft',.34);
tr('snow2','⛄ 눈사람 행진',108,16,62,'major','walk','bell','flute','strum',1,'march',.55,{ci:'music'});
tr('yule','🎄 겨울 축제',118,12,60,'major','waltz','bell','music','waltz',1,'shaker',.65);
tr('blossom','🌸 꽃잎이 날리면',84,16,64,'pent','float','flute','bell','arp',1,'none',.5);
tr('summer','🌻 매미 우는 한낮',98,16,59,'mixo','walk','harmonica','uke','strum',1,'conga',.5);
/* 거리·명소 */
tr('palace','🏯 궁궐 뜰',56,12,57,'pent','kor','daegeum','gaya','sanjo',0,'jang',.45);
tr('fortress','🥁 성곽 길',84,12,55,'mpent','kor','gaya','daegeum','sanjo',0,'jang',.6);
tr('tearoom','🍵 한옥 찻집',50,16,60,'pent','kor','gaya','flute','sanjo',0,'none',.4);
tr('market','🥬 시장 골목',122,16,57,'mpent','minor','accordion','brass','stab',3,'drums',.6,{ci:'epiano'});
tr('nightmkt','🏮 스린 야시장',112,16,62,'pent','pop','violin','koto','strum',3,'conga',.6,{ci:'koto'});
tr('seoul','🌆 서울 시티팝',108,16,57,'major','city','synth','epiano','stab',3,'drums',.52,{ci:'epiano'});
tr('station','🚄 떠나는 플랫폼',100,16,60,'major','float','vibra','epiano','arp',3,'soft',.45);
tr('campus','🎒 캠퍼스 잔디밭',112,16,62,'major','pop','guitar','harmonica','strum',3,'drums',.55,{ci:'guitar'});
tr('chapel','⛪ 작은 교회',60,16,55,'major','hymn','organ','choir','str',0,'none',.5,{ci:'choir'});
tr('holland','🌷 튤립과 풍차',116,12,60,'major','waltz','accordion','flute','waltz',1,'none',.7);
tr('farm','🐄 시골 농장',118,16,55,'major','walk','harmonica','violin','roll',1,'brush',.5);
tr('runway','🛍️ 쇼윈도',116,16,57,'dor','vamp','synth','vibra','stab',3,'four',.36,{ci:'epiano'});
tr('stadium','🏟️ 응원의 함성',126,16,58,'major','pop','brass','organ','stab',3,'march',.65,{ci:'brass'});
tr('beach','🏖️ 파도와 우쿨렐레',100,16,60,'major','walk','uke','marimba','strum',1,'conga',.55);
tr('river','🌉 한강 바람',84,16,56,'major','city','epiano','guitar','jazz',3,'soft',.42);
tr('cavern','🕳️ 동굴의 메아리',52,16,50,'hira','minor','bell','flute','pad',0,'none',.3);
tr('arcade','👾 오락실',138,16,60,'major','pop','chip','synth','arp',3,'chip',.7);
tr('stars','🔭 별자리 관측',54,12,59,'lyd','float','bell','choir','str',0,'none',.38);
tr('lake2','🛶 물가의 오후',74,16,60,'major','float','flute','guitar','arp',1,'none',.45);
tr('forest','🌲 숲속 오솔길',70,12,57,'pent','float','flute','marimba','arp',0,'none',.45);
tr('amuse','🎠 놀이동산',132,12,60,'major','waltz','organ','bell','waltz',1,'shaker',.7);
tr('plaza','⛲ 광장의 오후',96,16,58,'major','jazz','violin','accordion','bossa',1,'brush',.5);
/* 방 안 */
tr('cafejazz','☕ 카페 재즈',94,16,53,'major','jazz','piano','vibra','jazz',2,'brush',.48,{swing:1});
tr('bakery','🥐 갓 구운 빵',106,12,58,'major','waltz','marimba','accordion','waltz',1,'none',.6);
tr('diner','🍜 단골 식당',108,16,55,'mixo','walk','epiano','harmonica','stab',2,'brush',.5,{swing:1});
tr('study','📖 조용한 열람실',66,16,57,'major','sad','piano','music','pad',0,'none',.34);
tr('clinic','🩺 대기실',72,16,60,'major','float','vibra','flute','arp',0,'none',.36);
tr('lounge','🛎️ 호텔 라운지',80,16,53,'major','city','piano','violin','bossa',1,'brush',.42);
tr('gym','💪 힘내기',128,16,55,'dor','vamp','synth','brass','stab',3,'four',.45);
tr('cinema','🎬 영화의 시작',76,16,55,'major','sad','violin','brass','str',1,'none',.45);
tr('home2','🧸 우리집 거실',82,16,58,'major','pop','music','guitar','arp',1,'none',.45);
tr('attic','📻 다락방 라디오',74,16,51,'major','jazz','guitar','epiano','jazz',2,'soft',.4,{dull:1,crackle:1});
tr('workshop','🔨 공방의 리듬',104,16,57,'mixo','walk','marimba','guitar','roll',1,'conga',.5,{ci:'marimba'});
/* 탈것·활동 */
tr('drive','🚗 드라이브 라디오',112,16,57,'major','pop','synth','guitar','stab',3,'drums',.5,{ci:'guitar'});
tr('drive2','📻 달리는 아침',120,16,60,'major','walk','harmonica','organ','strum',3,'drums',.5,{ci:'guitar'});
tr('drivenight','🌙 밤의 고속도로',98,16,54,'minor','vamp','synth','epiano','arp',3,'four',.4);
tr('driverain','🌧️ 와이퍼 소리',82,16,55,'major','sad','epiano','piano','jazz',3,'soft',.38,{dull:1});
tr('bike','🚴 자전거 바람',116,16,60,'major','pop','flute','uke','strum',1,'shaker',.6);
tr('bus','🚌 창가 자리',88,16,58,'major','sad','guitar','flute','arp',1,'soft',.45);
tr('taxi','🚕 기사님 애창곡',126,16,57,'mpent','minor','accordion','brass','stab',3,'drums',.62,{ci:'organ'});
tr('sail','⛵ 돛을 올려라',112,12,57,'mixo','walk','violin','flute','sway',1,'conga',.65);
tr('sky','🎈 구름 위로',72,16,62,'lyd','float','flute','violin','str',0,'none',.45);
tr('heli','🚁 하늘 순찰',124,16,57,'dor','vamp','brass','synth','str',3,'march',.5);
tr('swim','🏊 물속 헤엄',76,12,62,'lyd','float','vibra','marimba','arp',1,'none',.5,{dull:1});
/* 미니게임 */
tr('puzzle','🧩 생각하는 시간',96,16,58,'major','jazz','marimba','vibra','arp',1,'soft',.45);
tr('action','🔥 한판 승부',146,16,57,'dor','vamp','chip','brass','stab',3,'drums',.6,{ci:'synth'});
tr('cook','🍳 바쁜 주방',134,16,60,'major','walk','marimba','accordion','stab',2,'brush',.65,{ci:'uke'});

/* 밖: 건물 → 거리 음악. [id 규칙, 곡, 건물 밖 반경] */
var OUT=[[/^nmstall|^nightmarket|^nm_/,'nightmkt',12],[/^(palsal_market|yeosu_market|fish|stall|farmstand)/,'market',10],[/^church/,'chapel',14],[/^(gyeongbok|bukchon|haenggung|pagoda|hanok$|banghwa)/,'palace',20],[/^(gate_|yeonmu|geojung|hs_museum)/,'fortress',14],[/^(hanok_tea|wolhwa|teahouse)/,'tearoom',9],[/^(kt_park|wc_stadium)/,'stadium',18],[/^nl_/,'holland',14],[/^(farmhouse|barn|windmill|watertower|greenhouse|coop|stable|silo)/,'farm',16],[/^(skku|studentunion|school)/,'campus',18],[/^(lux_|fa_)/,'runway',7],[/arcade|_bowl$|noraebang/,'arcade',6],[/^(srt|dongtan$|busstop|metro|skkustation|skkutrain|bus$)/,'station',14],[/^(s_|ddp|lotte|myeong|club|nseoul|conv$|cjtower|cjpark|cgv|dsr_)/,'seoul',14],[/^yeosu_|^ys_/,'port',12],[/^(surfshop|beachcafe)/,'beach',16],[/^(pier|lighthouse|crane|boathouse|boat\d)/,'sail',12],[/^hg_/,'river',22],[/^(tent|camp$)/,'camp',10],[/^(cabin|dx_)/,'mountain',12],[/^cave_/,'cavern',5],[/^observatory/,'stars',12],[/^(library|suwon_lib)/,'study',7],[/^museum/,'museum',8],[/^(fountain|clocktower|gazebo|townhall)/,'plaza',14],[/^balloon/,'sky',8],[/^xmas/,'yule',9]];
/* 안: 이름·업종 → 방 음악 */
var IN=[[/^cave_/,'cavern'],[/^dsr_|^cjtower|^cjpark/,'office'],[/^church/,'chapel'],[/^nl_/,'holland'],[/^(lux_|fa_)|올리브영|옷|의류|패션|네일|미용|헤어|안경|화장품|주얼|시계/,'runway'],[/^(gyeongbok|bukchon|haenggung|banghwa|pagoda|hanok)|한복/,'palace'],[/^gate_|^yeonmu|^geojung|국궁/,'fortress'],[/teahouse|wolhwa|찻집|전통차/,'tearoom'],[/오락|게임|pc|PC|노래방|보드게임|arcade/,'arcade'],[/볼링|헬스|체육|태권|피트니스|필라테스|요가|클라이밍|탁구|당구|수영|stadium|kt_park|스크린/,'gym'],[/^s_cinema|^cgv|영화|극장/,'cinema'],[/빵|베이커리|제과|뚜레|tlj|케이크|도넛/,'bakery'],[/카페|커피|cafe|티하우스|디저트|아이스/,'cafejazz'],[/의원|병원|약국|치과|한의|안과|내과|동물병원|클리닉/,'clinic'],[/학원|학교|도서관|서점|책|독서|스터디|문구|교습|school|library|skku|studentunion/,'study'],[/박물관|미술관|전시|museum|안네|기념관|천문/,'museum'],[/호텔|여관|모텔|민박|게스트|inn$|lodge|사우나|찜질/,'lounge'],[/시장|수산|생선|정육|청과|쌀|노점|stall|market|fish/,'market'],[/식당|국수|순대|국밥|치킨|통닭|갈비|분식|김밥|고기|찌개|탕|반점|초밥|스시|피자|버거|곱창|족발|보쌈|만두|포차|냉면|삼겹|횟집|돈까스|떡볶이|교자|칼국수|해장|chicken|galbi/,'diner'],[/공방|목공|수선|정비|철물|수리|카센터|세탁|열쇠|인테리어|전파사|재봉|tailor/,'workshop'],[/역|station|srt|bus|metro|taxi|승강장|정류장/,'station'],[/^(farm|barn|coop|stable|silo|greenhouse|windmill|watertower)/,'farm'],[/^(boat|pier|lighthouse|crane)|선실|등대/,'sail'],[/surf|beach/,'beach'],[/^(tent|camp)/,'camp'],[/^(cabin|dx_)/,'mountain'],[/^yeosu_|^ys_/,'port'],[/^hg_/,'river'],[/^(home|jai|manor|letter|photo)|네 집|주택|아파트|빌라/,'@home'],[/^hut/,'attic'],[/.*/,'@shop']];
var HOME=['indoor','home2','attic'], SHOP=['shop','plaza','indoor','lounge'];
function hs(s){ var h=7; for(var i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))>>>0; return h; }
var NM=null, cache={}; function reg(){ if(!NM&&window.BLD_REG&&BLD_REG.length){ NM={}; BLD_REG.forEach(function(b){ NM[b.id]=b; }); } return NM||{}; }
B.room=function(md){ if(cache[md]) return cache[md]; var id=md.replace(/__(back|up).*$|_f\d+$/,''), b=reg()[id], par=!b&&window.ROOM_META&&ROOM_META[md]&&ROOM_META[md].parent; if(par&&reg()[par]){ id=par; b=reg()[par]; } var nm=(b&&b.name)||'', r='@shop'; for(var i=0;i<IN.length;i++) if(IN[i][0].test(id)||nm&&IN[i][0].test(nm)){ r=IN[i][1]; break; } if(/__up/.test(md)&&r==='@shop') r='@home'; if(r==='@home') r=HOME[hs(id)%HOME.length]; if(r==='@shop') r=SHOP[hs(id)%SHOP.length]; if(NM) cache[md]=r; return r; };
/* 가까운 명소 격자(한 번만) */
var GR=null; function grid(){ if(GR||!window.BLD_REG||!BLD_REG.length) return GR; GR={}; BLD_REG.forEach(function(b){ for(var i=0;i<OUT.length;i++) if(OUT[i][0].test(b.id)){ var R=OUT[i][2]*1.8+Math.max(b.hw||2,b.hd||2), e=[b.x,b.z,R,OUT[i][1]]; for(var a=Math.floor((b.x-R-6)/40);a<=(b.x+R+6)/40;a++) for(var c=Math.floor((b.z-R-6)/40);c<=(b.z+R+6)/40;c++){ var k=a+','+c; (GR[k]||(GR[k]=[])).push(e); } break; } }); return GR; }
var at=null; function place(x,z){ var g=grid(), l=g&&g[Math.floor(x/40)+','+Math.floor(z/40)], best=1, r=null; if(l) for(var i=0;i<l.length;i++){ var e=l[i], d=Math.hypot(e[0]-x,e[1]-z)/(e[2]+(at===e[3]?6:0)); if(d<best){ best=d; r=e[3]; } } return at=r; }
function water(x,z){ for(var k=0;k<8;k++) if(COL.inWater(x+Math.cos(k*.785)*9,z+Math.sin(k*.785)*9)) return true; return false; }
var PZ={slide:1,word:1,link:1,maze:1,lock:1,timeline:1,dewey:1,lab:1,scale:1,mix:1,sort:1,change:1,trace:1,focus:1,haggle:1}, CK={recipe:1,pour:1,heat:1,cut:1,belt:1,stack:1};
var ACTM={balloon:'sky',drone:'sky',paraglide:'sky',hangglide:'sky',ferris:'amuse',monorail:'travel',zipline:'travel',heli:'heli',jetski:'action',kayak:'lake2',yacht:'sail',watertaxi:'sail',cruise2:'lounge'};
/* c: {game,room,act,veh,swim,x,z,h,w(날씨),sn(계절),place,high,water} → 곡 */
B.pick=function(c){ if(c.game){ if(c.game==='tune') return 'hush'; return PZ[c.game]?'puzzle':CK[c.game]?'cook':'action'; }
  if(c.room){ return c.room==='xmas'?null:B.room(c.room); }
  if(c.act) return ACTM[c.act]||'travel'; var wet=c.w==='rain'||c.w==='storm', night=c.h<5||c.h>=20, D=Math.floor((c.x+400)/170)+Math.floor((c.z+100)/170)*3;
  if(c.veh==='car') return wet?'driverain':night?'drivenight':['drive','drive2','seoul'][Math.abs(D)%3]; if(c.veh==='two') return night?'drivenight':'bike'; if(c.veh) return c.veh; if(c.swim) return 'swim';
  if(c.place) return c.place; if(c.high) return c.w==='snow'?'snow':['mountain','forest'][Math.abs(D)%2];
  if(c.w==='storm') return 'storm'; if(wet) return ['rain','rain2'][Math.abs(D)%2]; if(c.w==='snow') return ['snow','snow2'][Math.abs(D)%2];
  if(c.water&&!night) return ['lake','lake2'][Math.abs(D)%2]; var v=((D%3)+3)%3, S=c.h>=5&&c.h<10?['morning','morning2','morning3']:c.h>=10&&c.h<17?['day','day2','day3']:c.h>=17&&c.h<20?['evening','evening2','evening3']:['night','night2','night3'];
  /* 계절 곡은 네 동네에 하나꼴 */ if(!night&&((D%4)+4)%4===1){ if(c.sn==='winter') return 'yule'; if(c.sn==='spring') return 'blossom'; if(c.sn==='summer'&&c.h>=10&&c.h<17) return 'summer'; } return S[v]; };
var BUSY=/^(market|nightmkt|seoul|station|runway|stadium|arcade|action|drive|taxi|bus|heli|travel|amuse|gym)/;
var want=null, wt=0, now0=null; function veh(){ try{ if(window.TAXI&&TAXI.active) return 'taxi'; if(window.BUS&&BUS.riding) return 'bus'; if(window.BOAT&&BOAT.riding) return 'sail'; if(window.CAR&&CAR.driving) return CAR.kind==='busdrv'?'bus':CAR.kind&&CAR.kind!=='car'?'two':'car'; if(window.TRAFFIC&&TRAFFIC.ride&&TRAFFIC.ride()) return 'two'; if(window.BALLOON&&BALLOON.riding) return 'sky'; if(window.CABLE&&CABLE.riding) return 'sky'; if(window.RIDE&&RIDE.riding) return 'station'; }catch(e){} return null; }
B.zone=function(SH,MU){ var hub=T2.hub(), c={h:T2.hour()}, md=''; try{ md=MODE; }catch(e){} if(window.IG&&IG.cur&&IG.cur.d&&(!IG.cur.el||IG.cur.el.isConnected!==false)) c.game=IG.cur.d.id;
  if(!hub) c.room=md; else { var p=T2.player(); c.x=p.px; c.z=p.pz; c.w=window.WEATHER&&WEATHER.kind; c.sn=T2.season(); if(window.ACT&&ACT.riding) c.act=ACT.cur&&(ACT.cur.id||ACT.cur.d&&ACT.cur.d.id)||'?'; c.veh=veh(); c.swim=window.SWIM&&SWIM.on; if(!c.act&&!c.veh){ c.place=place(c.x,c.z); if(T2.camp&&Math.hypot(c.x-T2.camp.x,c.z-T2.camp.z)<15) c.place='camp'; if(SH&&Math.hypot(c.x-SH.x,c.z-SH.z)<9) c.place='shop'; if(MU&&Math.hypot(c.x-MU.x,c.z-MU.z)<9) c.place='museum'; } c.high=window.GH&&GH(c.x,c.z)>2.2; c.water=water(c.x,c.z); }
  var z=B.pick(c), soft=!!(hub&&(c.h>=21||c.h<5)); B.env={water:!!c.water,high:!!c.high,busy:!!(z&&BUSY.test(z))||!!c.veh}; 
  /* 밖에서 걷는 동안은 3초 넘게 머물러야 곡을 바꾼다(경계에서 왔다 갔다 하지 않게) */ var key=hub+'|'+(c.game||'')+'|'+(c.act||'')+'|'+(c.veh||'')+'|'+!!c.swim; if(key!==now0||want===null){ now0=key; want=z; B.soft=soft; wt=0; return z; } if(z===want){ wt=0; return z; } var n=Date.now(); if(!wt||B._w!==z){ wt=n; B._w=z; return want; } if(n-wt>3000){ want=z; B.soft=soft; wt=0; } return want; };
B.OUT=OUT; B.place=function(x,z){ at=null; return place(x,z); }; B.wet=water;
})();
