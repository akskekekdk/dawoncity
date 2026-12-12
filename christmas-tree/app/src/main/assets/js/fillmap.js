/* fillmap.js — 🗺️ 빈 땅 채우기: 맵 크기는 그대로, 비어 있는 곳에 세계 관광 명소 + 건물(내부 포함)을 자동 배치.
 *  1) 월드 투어 명소 14곳(에펠탑·자유의 여신상·피사의 사탑·피라미드·오페라하우스·빅벤·만리장성·토리이+오층탑·타지마할·콜로세움·모아이·첨성대·숭례문·대관람차)
 *  2) 빈 칸마다 건물(상점·식당·박물관·오락실…)을 세움 — 안에 들어가 활동 가능
 *  3) 지역 사이 빈 허공(서울↔한강↔네덜란드 등)은 바다 물길로 막아 서로 떨어진 섬처럼 만듦
 */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.T2.bld||!window.T2.bld.edit||!window.T2.cg) return;
var T2=window.T2, T=T2.T, PI=Math.PI, COL=T2.COL, CG=T2.cg, bx=T2.bx, cy=T2.cy, cn=T2.cn, sp=T2.sp, M=T2.M, EM=T2.EM, plate=T2.plate, hash=T2.hash, toast=T2.toast, QZ=CG.QZ, BL=T2.bld, ED=BL.edit;
function grp(p){ var g=new T.Group(); p.add(g); return g; }
function spot(id,x,z,r,label,act){ var p=T2.freeSpot?T2.freeSpot(x,z,1.1,10):[x,z]; if(p){ x=p[0]; z=p[1]; } return T2.spot({id:id,x:x,z:z,r:r||2.6,label:label,act:act}); }
QZ.world=[['에펠탑이 있는 도시는?',['파리','런던','로마','베를린'],0,'프랑스 파리의 상징이에요.'],['자유의 여신상은 어느 나라에 있을까?',['미국','영국','캐나다','호주'],0,'뉴욕항의 리버티 섬에 있어요.'],['피사의 사탑의 특징은?',['기울어져 있다','아주 작다','물에 떠 있다','투명하다'],0,'지반이 내려앉아 기울어졌어요.'],['피라미드는 어느 나라에 있을까?',['이집트','페루','인도','그리스'],0,'고대 이집트 왕의 무덤이에요.'],['시드니 오페라 하우스의 지붕은 무엇을 닮았을까?',['돛단배의 돛','우산','왕관','연꽃 잎'],0,'하얀 돛 모양이 항구에 어울려요.'],['빅벤이 있는 도시는?',['런던','파리','빈','마드리드'],0,'영국 국회의사당의 시계탑이에요.'],['만리장성은 어느 나라에 있을까?',['중국','일본','몽골','한국'],0,'아주 긴 성벽이에요.'],['토리이는 어느 나라 신사의 문일까?',['일본','중국','태국','베트남'],0,'붉은 문이 신성한 곳의 입구예요.'],['타지마할은 어느 나라에 있을까?',['인도','이란','터키','파키스탄'],0,'하얀 대리석 무덤 궁전이에요.'],['콜로세움은 어느 도시에 있을까?',['로마','아테네','마드리드','빈'],0,'고대 로마의 원형 경기장이에요.'],['모아이 석상이 있는 곳은?',['이스터 섬','하와이','아이슬란드','마다가스카르'],0,'칠레령 이스터 섬의 거대한 석상이에요.'],['첨성대는 무엇을 하던 곳일까?',['천문 관측','곡식 보관','왕의 무덤','군사 훈련'],0,'신라 시대 하늘을 관측한 곳으로 전해져요.'],['숭례문의 별칭은?',['남대문','동대문','서대문','북대문'],0,'서울 도성의 남쪽 문이에요.']];
var LM=[ // id,이름,이모지,반경,빌더,감상 프레임
 ['eiffel','파리 광장 · 에펠탑','🗼',6,function(g,x,z){ [[4.2,1.6,0x6a5a48],[3.2,2,0x6a5a48],[2.4,2,0x6a5a48],[1.7,2,0x6a5a48],[1.1,2,0x6a5a48],[.6,1.5,0x6a5a48]].reduce(function(y,l){ bx(g,l[2],x,y+l[1]/2,z,l[0],l[1],l[0]); bx(g,0x4a3a2c,x,y+l[1],z,l[0]+.5,.18,l[0]+.5); return y+l[1]; },0); cy(g,M(0x4a3a2c),x,11.3,z,.06,2); sp(g,EM(0xfff0b0,.8),x,12.5,z,.18,.18,.18); },[['🗼','철골 탑이 우뚝 서 있어요'],['🥐','광장에서 크루아상 한 입'],['🌃','밤엔 반짝이는 조명 쇼']]],
 ['liberty','뉴욕 광장 · 자유의 여신상','🗽',5,function(g,x,z){ bx(g,0xb8b0a0,x,1,z,3.2,2,3.2); bx(g,0xc8c0b0,x,2.3,z,2.2,.6,2.2); cn(g,M(0x6ab0a0),x,4.2,z,1.1,3.6); sp(g,M(0x6ab0a0),x,6.4,z,.6,.7,.6); bx(g,0x6ab0a0,x+.7,7.4,z,.28,2.2,.28); sp(g,EM(0xffd040,1),x+.7,8.7,z,.3,.4,.3); for(var i=0;i<7;i++) bx(g,0x5a9a8a,x+Math.cos(i*.9-.3)*.6,7.2,z+Math.sin(i*.9-.3)*.6,.1,.5,.1); },[['🗽','자유의 횃불이 높이 솟았어요'],['🛥️','배를 타고 섬으로 가요'],['🌆','맨해튼 스카이라인']]],
 ['pisa','이탈리아 광장 · 피사의 사탑','🏛️',5,function(g,x,z){ var g2=grp(g); g2.position.set(x,0,z); g2.rotation.z=.1; for(var i=0;i<6;i++){ cy(g2,M(0xf4f0e4),0,.9+i*1.3,0,1.2-.03*i,1.3); cy(g2,M(0xd8d0c0),0,1.5+i*1.3,0,1.3,.14); } cy(g2,M(0xc8b8a0),0,8.4,0,.8,.9); },[['🏛️','기울어진 탑 앞에서 인증샷'],['🍕','피자와 젤라토'],['📸','기울기를 떠받치는 포즈!']]],
 ['pyramid','이집트 유적 · 피라미드','🔺',8,function(g,x,z){ [[0,0,5.2],[-6.5,3,3.4],[5.6,3.5,2.8]].forEach(function(p){ var w=p[2]; for(var l=0;l<6;l++){ var s=w*2*(1-l/6.4); bx(g,0xe0c078,x+p[0],.45+l*.9*w/5.2,z+p[1],s,.9*w/5.2,s); } COL.box(x+p[0],z+p[1],w*.9,w*.9); },0); bx(g,0xd8b068,x+2,.7,z-5.5,1.6,1.4,2.6); sp(g,M(0xd8b068),x+2,1.9,z-6.4,.5,.55,.5); },[['🔺','거대한 돌 무덤 앞에 서요'],['🐪','낙타를 타고 한 바퀴'],['🌅','사막의 노을']]],
 ['opera','시드니 광장 · 오페라하우스','🎭',6,function(g,x,z){ bx(g,0xd8d0c0,x,.4,z,9,.8,5); [[-3,0,2.2],[-.8,.5,2.6],[1.6,.8,2.2],[3.4,.4,1.5]].forEach(function(s){ var m=sp(g,M(0xf8f4ee),x+s[0],.8+s[2]*.3,z+s[1],s[2],s[2]*1.15,s[2]*.8); m.rotation.z=-.3; }); },[['🎭','하얀 돛 지붕 아래 공연장'],['🎻','오케스트라 연주'],['⛵','항구에 요트가 떠 있어요']]],
 ['bigben','런던 광장 · 빅벤','🕰️',5,function(g,x,z){ bx(g,0xc8b080,x,4.4,z,2,8.8,2); bx(g,0xd8c090,x,9,z,2.4,.5,2.4); cn(g,M(0x3a5a4a),x,10.4,z,1.4,2.2); [[0,-1.05,PI],[0,1.05,0]].forEach(function(f){ var c=T2.labelTex?null:null; sp(g,EM(0xfff8d0,.7),x+f[0],7.2,z+f[1],.7,.7,.12); }); bx(g,0xb8a070,x-4,1.6,z,5,3.2,2.6); COL.box(x,z,1.1,1.1); },[['🕰️','종이 울리는 시계탑'],['☕','홍차와 스콘'],['🚌','빨간 2층 버스가 지나가요']]],
 ['wall','중국 · 만리장성','🧱',9,function(g,x,z){ for(var i=0;i<9;i++){ var cx=x-8+i*2, cy2=1+Math.sin(i*.6)*.9; bx(g,0x9a8a78,cx,cy2,z,2.2,2*cy2+.5,1.6); for(var k=0;k<2;k++) bx(g,0x8a7a68,cx-.5+k,cy2*2+.9,z-.55,.5,.6,.4); if(i%4===0){ bx(g,0x8a7a68,cx,cy2+1.2,z,2.2,2.2,2.2); bx(g,0x6a4a38,cx,cy2*2+1.7,z,2.8,.4,2.8); } } COL.box(x,z,9.5,1.1); },[['🧱','굽이굽이 이어진 성벽'],['🥾','봉화대까지 걸어 올라요'],['🌄','아득한 산세']]],
 ['torii','일본 정원 · 토리이와 오층탑','⛩️',6,function(g,x,z){ cy(g,M(0xd8302a),x-1.4,1.6,z-3,.2,3.2); cy(g,M(0xd8302a),x+1.4,1.6,z-3,.2,3.2); bx(g,0xd8302a,x,3.3,z-3,4.2,.35,.4); bx(g,0x2a2a2a,x,3.7,z-3,4.8,.2,.55); bx(g,0xd8302a,x,2.6,z-3,3.0,.2,.25); for(var i=0;i<5;i++){ var w=2.4-i*.35; bx(g,0xb8a080,x,1+i*1.5+.5,z+1.5,w,1.1,w); bx(g,0x4a3a38,x,1.7+i*1.5,z+1.5,w+1.1,.18,w+1.1); } cy(g,M(0xd8b040),x,8.8,z+1.5,.06,1.4); COL.box(x,z+1.5,1.7,1.7); COL.circle(x-1.4,z-3,.3); COL.circle(x+1.4,z-3,.3); },[['⛩️','붉은 문을 지나 신사로'],['🌸','벚꽃 잎이 흩날려요'],['🔔','탑의 풍경 소리']]],
 ['taj','인도 · 타지마할','🕌',7,function(g,x,z){ bx(g,0xf4f0e8,x,1,z,6,2,6); sp(g,M(0xf8f4ee),x,3.4,z,2,2.2,2); cn(g,M(0xe8c040),x,5.7,z,.18,.8); [[-4.2,-4.2],[4.2,-4.2],[-4.2,4.2],[4.2,4.2]].forEach(function(p){ cy(g,M(0xf4f0e8),x+p[0],2.2,z+p[1],.35,4.4); sp(g,M(0xf8f4ee),x+p[0],4.6,z+p[1],.45,.5,.45); COL.circle(x+p[0],z+p[1],.4); }); bx(g,0x4ab0d8,x,.05,z-6.5,2,.06,6); COL.box(x,z,3,3); },[['🕌','하얀 대리석이 빛나요'],['💎','사랑의 약속이 담긴 무덤'],['🪷','긴 연못에 비친 모습']]],
 ['colosseum','로마 · 콜로세움','🏟️',7,function(g,x,z){ for(var i=0;i<24;i++){ var a=i/24*PI*2, cx=x+Math.cos(a)*5.5, cz=z+Math.sin(a)*4.4; if(i%8===3) continue; bx(g,0xd8c8a8,cx,1.6,cz,1.5,3.2,.9,-a+PI/2); bx(g,0xc8b898,cx,3.4,cz,1.6,.3,1.0,-a+PI/2); COL.circle(cx,cz,.75); } },[['🏟️','검투사들이 싸우던 경기장'],['🍝','로마식 파스타'],['🗡️','관중석의 함성이 들려요']]],
 ['moai','이스터 섬 · 모아이','🗿',6,function(g,x,z){ for(var i=0;i<5;i++){ var cx=x-4+i*2, h2=2.6+((i*7)%3)*.5; bx(g,0x8a8a82,cx,h2/2,z,1.1,h2,.9); bx(g,0x7a7a72,cx,h2+.4,z+.15,1.3,.9,1.0); bx(g,0x6a6a62,cx,h2+.9,z-.1,.6,.35,.5); COL.box(cx,z,.6,.5); } },[['🗿','바다를 등진 거대한 석상'],['🌊','태평양 파도 소리'],['❓','누가 왜 세웠을까요?']]],
 ['cheomseong','경주 · 첨성대','🔭',5,function(g,x,z){ cy(g,M(0xd8c8a8),x,.9,z,1.7,1.8); cy(g,M(0xd0c0a0),x,2.7,z,1.3,1.8); cy(g,M(0xc8b898),x,4.4,z,1.5,1.6); bx(g,0x3a2a22,x,2.2,z-1.28,.7,.9,.15); bx(g,0xc8b898,x,5.4,z,3,.35,3); bx(g,0xb8a888,x,5.6,z,2.2,.2,2.2); COL.circle(x,z,1.8); },[['🔭','신라의 천문 관측대'],['🌙','별을 보며 계절을 읽었어요'],['🏯','경주의 달밤']]],
 ['sungnye','서울 · 숭례문','🏯',6,function(g,x,z){ bx(g,0x8a8478,x-2.2,1.6,z,2.6,3.2,2.4); bx(g,0x8a8478,x+2.2,1.6,z,2.6,3.2,2.4); bx(g,0x8a8478,x,3.1,z,2,.6,2.4); bx(g,0x9a6a3a,x,4.2,z,5.6,1.5,2.6); bx(g,0x3a3f46,x,5.2,z,7,.4,3.6); bx(g,0x4a4f58,x,5.6,z,5.6,.4,3); bx(g,0x9a6a3a,x,6.6,z,3.6,1.1,2); bx(g,0x3a3f46,x,7.4,z,5,.4,3); COL.box(x-2.2,z,1.4,1.3); COL.box(x+2.2,z,1.4,1.3); },[['🏯','한양 도성의 남쪽 대문'],['🏮','문루 처마의 단청'],['🚶','수문장 교대식 구경']]],
 ['wheel','대관람차 · 하늘 한 바퀴','🎡',8,function(g,x,z){ var w=grp(g); w.position.set(x,0,z); w.userData.wheel=1; var ring=new T.Mesh(new T.TorusGeometry(5.4,.12,6,40),M(0xe8e8f0)); ring.position.y=6.4; w.add(ring); var ring2=new T.Mesh(new T.TorusGeometry(2.6,.08,6,28),M(0xd8d8e8)); ring2.position.y=6.4; w.add(ring2); for(var i=0;i<12;i++){ var a=i/12*PI*2; bx(w,0xd0d0d8,Math.cos(a)*2.7,6.4+Math.sin(a)*2.7,0,5.4,.06,.06,0,a); var gd=sp(w,M([0xe8453f,0xf0c040,0x5ab8e8,0x8ad06a][i%4]),Math.cos(a)*5.4,6.4+Math.sin(a)*5.4,0,.5,.45,.5); gd.userData.gond=1; } cy(g,M(0x8a8a92),x,6.4,z,.3,.6).rotation.x=PI/2; bx(g,0x8a8a92,x-2.6,3.2,z,.3,6.6,.3,0,.45); bx(g,0x8a8a92,x+2.6,3.2,z,.3,6.6,.3,0,-.45); COL.box(x,z,3.4,1); FERRIS=w; },[['🎡','천천히 하늘로 올라가요'],['🌇','도시가 한눈에 보여요'],['💕','정상에서 불꽃놀이가 보여요']]]
];
var FERRIS=null;
/* ── 건물 카탈로그(내부 시설 자동 구성) ── */
var CAT=[
 ['마을 편의점','🏪','shop',['quiz']],['기념품 가게','🎁','shop',['craft']],['꽃집 봄날','💐','shop',['rest']],['서점 책마루','📖','library',['rest']],['장난감 가게','🧸','arcade',[]],['자전거 수리점','🔧','workshop',[]],['빵집 모락모락','🥐','cafe',[]],['치킨집 바삭','🍗','chicken',[]],['분식집 떡볶이','🍢','restaurant',[]],['국밥집 든든','🍲','restaurant',['rest']],['카페 구름','☕','cafe',['watch']],['찻집 다향','🍵','tea',[]],['영화관 별빛','🎬','cinema',[]],['노래방 도레미','🎤','karaoke',[]],['오락실 코인','🕹️','arcade',[]],['볼링장 스트라이크','🎳','bowling',[]],['PC방 레벨업','🖥️','pcbang',[]],['찜질방 뜨끈','♨️','sauna',[]],['시장 한마당','🧺','market',[]],['공방 손맛','🔨','workshop',['quiz']],['방탈출 비밀의 방','🔐','escape',[]],['활터 백발백중','🏹','archery',[]],['역사 박물관','🏛️','museum',[]],['과학관 호기심','🔬','museum',['cards']],['수족관 물빛','🐠','museum',['watch']],['동물원 입구','🦁','museum',['whack']],['도서관 숲속','📚','library',[]],['온천 료칸','🏨','sauna',['eat']],['우체국','📮','shop',['quiz']],['소방서 출동','🚒','workshop',['whack']],['미술관 색채','🖼️','museum',['craft']],['아이스크림 가게','🍦','cafe',[]],['피자 가게','🍕','restaurant',[]],['스시 바','🍣','restaurant',['rest']],['베이커리 카페','🥖','cafe',['cards']],['보드게임 카페','🎲','cafe',['cards']],['요가 스튜디오','🧘','sauna',[]],['사진관 찰칵','📷','shop',['watch']]];
var WALL=[0xf6e8e0,0xfff0c8,0xdce8f4,0xd8ecd0,0xf0d0d8,0xe8d0b0,0xe8dcc8,0xf4f4f8,0xd8c8a8], ROOF=[0xc86a4a,0xd8302a,0xe8a030,0x4a8a4a,0x2a6ac8,0x6a4a8a,0x3a3a42,0x8a5a38], STY=['modern','modern','cottage','canal','hanok','modern','cube','tower'], SB=['#6a4a8a','#a8501a','#2a6ac8','#2a8a4a','#d8302a','#3a3a52','#c89a3a','#e8708a'];
/* ── 칸 검사 ── */
function allReserved(){ return (window.WORLD_RESERVE||[]); }
function busy(x,z,r){ var R=allReserved(); for(var i=0;i<R.length;i++){ var q=R[i]; if(Math.hypot(x-q[0],z-q[1])<r+q[2]) return true; } var S=(window.RIDE&&RIDE.stops)||[]; for(i=0;i<S.length;i++) if(Math.hypot(x-S[i].x,z-S[i].z)<r+1.5) return true; var B=window.BLD_REG||[]; for(i=0;i<B.length;i++){ var b=B[i]; if(Math.abs(x-b.x)<r+b.hw+2.5&&Math.abs(z-b.z)<r+b.hd+2.5) return true; } return false; }
function clear(x,z,r){ if(busy(x,z,r)) return false; var g0=window.GH?GH(x,z):0, n=12; for(var i=0;i<n;i++){ var a=i/n*PI*2, px=x+Math.cos(a)*r, pz=z+Math.sin(a)*r; if(COL.inWater(px,pz)) return false; var q=COL.resolve(px,pz,.3); if(Math.abs(q[0]-px)+Math.abs(q[1]-pz)>.05) return false; if(window.GH&&Math.abs(GH(px,pz)-g0)>.35) return false; } if(COL.inWater(x,z)) return false; var q2=COL.resolve(x,z,.3); if(Math.abs(q2[0]-x)+Math.abs(q2[1]-z)>.05) return false; return true; }
G3.register('fillmap',{ build:function(G){
  var root=new T.Group(); root.name='fillmap'; G.scene.add(root); this._r=root;
  var T3=G.state().TOWN, cand=[], gi=0; try{ (window.BLD_REG||[]).forEach(function(b){ BLDVAR.reserve(b.name); }); }catch(e){}
  /* 지역 사이 물길: 건물 배치(clear 검사) 전에 먼저 물로 등록해 물 위에 건물·출입구가 생기지 않게 함 */
  var gaps=[[743,759],[901,917],[458,467]]; gaps.forEach(function(g2){ COL.water(function(x,z){ return z>g2[0]&&z<g2[1]; }); });
  for(var gx=-292;gx<=292;gx+=11) for(var gz=0;gz<=1030;gz+=11){ var x=gx+(hash(gi*3+1)-.5)*8, z=gz+(hash(gi*5+2)-.5)*8; gi++; cand.push([x,z,hash(gi*7+3)]); }
  cand.sort(function(a,b){ return a[2]-b[2]; });
  /* 1) 명소 */ var placed=[], li=0;
  for(var i=0;i<cand.length&&li<LM.length;i++){ var c=cand[i], lm=LM[li], r=lm[3]+3; if(c[0]<T3.minX+r||c[0]>T3.maxX-r||c[1]<4||c[1]>1034-r) continue; var far=placed.every(function(p){ return Math.hypot(c[0]-p[0],c[1]-p[1])>55; }); if(!far||!clear(c[0],c[1],r)) continue;
    placed.push([c[0],c[1]]); li++; var g=grp(root); lm[4](g,c[0],c[1]); try{ T2.reserve(c[0],c[1],lm[3]+1.5); }catch(e){} plate(g,lm[2]+' '+lm[1].split(' · ')[0],lm[1].split(' · ')[1]||'세계 명소','#3a5a8a',3.4,.7,c[0],lm[3]>6?5.6:4.2,c[1]-lm[3]+.4,PI);
    if(lm[0]!=='wheel') try{ CG.bake(g); }catch(e){}
    (function(lm,cx,cz){ var sid='lm_'+lm[0]; T2.STAMPS.push([sid,lm[2],lm[1].split(' · ')[1]||lm[1],'세계 명소 구경']); spot('fm_'+lm[0]+'_v',cx,cz-lm[3]+1.6,2.6,lm[2]+' '+(lm[1].split(' · ')[1]||lm[1])+' 구경하기',function(){ CG.watch({title:lm[1],emoji:lm[2],dur:8500,frames:lm[5]},function(){ T2.stamp(sid); CG.reward({bells:160,buff:['luck',15]}); toast('🍀 행운 15분 · 🔔 +160'); }); });
      spot('fm_'+lm[0]+'_q',cx+3,cz-lm[3]+1.6,2.2,'❓ '+lm[2]+' 퀴즈',function(){ CG.quiz({title:lm[1].split(' · ')[0]+' 퀴즈',emoji:lm[2],qs:QZ.world,n:3},function(ok,n){ CG.reward({bells:ok*130}); CG.res('퀴즈 결과',['정답 '+ok+' / '+n,'🔔 +'+ok*130]); }); }); })(lm,c[0],c[1]); }
  /* 2) 건물 — 배치 규칙(LAYOUT): 모든 건물은 중심 반경 25m 안에 다른 건물의 발자국이 없어야 한다.
   *    먼저 기존 땅에서 규칙·도로 접근(입구→도로 작은 길)이 되는 자리를 고르고, 넘치는 건물은 동쪽 신시가지(LAYOUT.annexSpot) 필지에 세운다. */
  var FM_TARGET=534, nb=0, ci=0, nOld=0, nAnnex=0, nSpurFail=0, bl=[];
  function mkFm(x,z,hwv,hdv,k){
    var ct=CAT[ci%CAT.length].slice(); ci++; ct[0]=BLDVAR.name(ct[0],k);
    var d={id:'fm_'+(nb+1),name:ct[0],e:ct[1],x:x,z:z,hw:hwv,hd:hdv,style:STY[Math.floor(hash(k*11+1)*STY.length)],wall:WALL[Math.floor(hash(k*13+2)*WALL.length)],roof:ROOF[Math.floor(hash(k*17+3)*ROOF.length)],theme:ct[2],floors:hash(k*19+5)>.7?1:0,opt:{},sub:'마을 상점',story:[ct[0],'이 동네 사람들이 자주 찾는 곳이에요. 안에서 체험해 보세요.'],st:ED.stFor(ct[2],ct[3]),sign:[ct[1]+' '+ct[0],'',SB[Math.floor(hash(k*23+7)*SB.length)]]};
    if(d.style==='cube'){ d.hw=2.4; d.hd=2.4; } if(hash(k*29+1)>.6) d.opt.awn=[0xe8453f,0x2a6ac8,0x2a8a4a,0xe8a030][k%4]; if(hash(k*31+2)>.7) d.opt.lamp=1; if(hash(k*37+3)>.75) d.opt.garden=1; if(hash(k*41+4)>.8) d.opt.chim=1;
    d.at=[x,z]; BL.add(d); nb++; return d; }
  function sizeOf(k){ var hwv=2.1+hash(k*3+9)*.9, hdv=1.9+hash(k*5+4)*.8; return [hwv,hdv]; }
  var LY=window.LAYOUT, XOLD=T3.maxX>300?292:T3.maxX-7;
  for(var j=0;j<cand.length&&nb<FM_TARGET&&LY;j++){ var c2=cand[(j*13)%cand.length]; if(c2[0]<T3.minX+7||c2[0]>XOLD||c2[1]<4||c2[1]>1034) continue; var sz=sizeOf(nb), hwv=sz[0], hdv=sz[1], r2=Math.max(hwv,hdv)+2.2;
    var fc=LY.facing?LY.facing(c2[0],c2[1]):[0,-1], wz=fc[0]?[hdv,hwv]:[hwv,hdv];
    if(LY.near(c2[0],c2[1],wz[0],wz[1])) continue; if(!clear(c2[0],c2[1],r2)) continue;
    var nid='fm_'+(nb+1); LY.setFacing(nid,fc); var dor0=LY.doorOf(nid,c2[0],c2[1],hwv,hdv,0), path=LY.planSpur({x:dor0.x,z:dor0.z,fx:dor0.fx,fz:dor0.fz},{rect:{x:c2[0],z:c2[1],hw:wz[0]+1.2,hd:wz[1]+1.2}}); if(!path){ LY.setFacing(nid,[0,-1]); nSpurFail++; continue; }
    var dd=mkFm(c2[0],c2[1],hwv,hdv,nb); try{ T2.reserve(c2[0],c2[1],r2); }catch(e){} LY.commitSpur(dd.id,path); nOld++; }
  for(var an=0;an<4000&&nb<FM_TARGET&&LY;an++){ var sz2=sizeOf(nb), spot2=LY.annexSpot(sz2[0],sz2[1],'fm','fm_'+(nb+1)); if(!spot2) break;
    var dd2=mkFm(spot2[0],spot2[1],sz2[0],sz2[1],nb); try{ T2.reserve(spot2[0],spot2[1],Math.max(sz2[0],sz2[1])+2.2); }catch(e){}
    var dor=LY.doorOf?LY.doorOf(dd2.id,spot2[0],spot2[1],sz2[0],sz2[1],0):{x:spot2[0],z:spot2[1]-sz2[1]-.75,fx:0,fz:-1,sw:false}, path2=LY.planSpur({x:dor.x,z:dor.z,fx:dor.fx,fz:dor.fz},{rect:{x:spot2[0],z:spot2[1],hw:(dor.sw?sz2[1]:sz2[0])+1.2,hd:(dor.sw?sz2[0]:sz2[1])+1.2}}); if(path2) LY.commitSpur(dd2.id,path2); else nSpurFail++; nAnnex++; }
  window.__fmPlace={old:nOld,annex:nAnnex,spurFail:nSpurFail,target:FM_TARGET,built:nb};
  /* 2b) 큰 풀밭 메우기: 가장 넓게 비어 있는 곳부터 차례로 건물을 세워, 초록 빈터가 한곳에 크게 남지 않게 고르게 분산 */
  (function(){ var ST=4, X0=Math.ceil((T3.minX+8)/ST)*ST, X1=Math.min(T3.maxX-8,292), Z0=6, Z1=T3.maxZ-8, nx=Math.floor((X1-X0)/ST)+1, nz=Math.floor((Z1-Z0)/ST)+1, clr=new Float32Array(nx*nz), obs=[];
    allReserved().forEach(function(q){ obs.push([q[0],q[1],q[2]]); }); (window.BLD_REG||[]).forEach(function(b){ obs.push([b.x,b.z,Math.max(b.hw,b.hd)+2.5]); }); ((window.RIDE&&RIDE.stops)||[]).forEach(function(q){ obs.push([q.x,q.z,1.5]); });
    var mx=0; for(var iz=0;iz<nz;iz++) for(var ix=0;ix<nx;ix++){ var x=X0+ix*ST, z=Z0+iz*ST, m=1e9; for(var o=0;o<obs.length;o++){ var q=obs[o], dx=x-q[0], dz=z-q[1]; if(Math.abs(dx)>60||Math.abs(dz)>60) continue; var d=Math.sqrt(dx*dx+dz*dz)-q[2]; if(d<m) m=d; } clr[iz*nx+ix]=(COL.inWater(x,z)||COL.inWater(x+4,z)||COL.inWater(x-4,z)||COL.inWater(x,z+4)||COL.inWater(x,z-4))?-1:Math.min(m,60); }
    for(var iz0=0;iz0<nz;iz0++) if(Z0+iz0*ST<130) for(var ix0=0;ix0<nx;ix0++) clr[iz0*nx+ix0]=-1;   // 남쪽 밀집 지대(z<130)는 더 채우지 않고 다른 곳으로 분산
    var extra=0;
    window.__fill2=extra;
    /* 2c) 남은 빈터에는 숲·바위 무리를 심어 지형 밀도도 비슷하게 맞춘다 (나무 둥치는 충돌) */
    var tg=0, groves=0; var gg=grp(root); gg.name='fm_groves';
    function grove(px,pz,k){ var n=4+Math.floor(hash(k*7+1)*4); for(var i=0;i<n;i++){ var a=hash(k*13+i*5+2)*PI*2, rr=1+hash(k*17+i*3+4)*3.4, tx=px+Math.cos(a)*rr, tz=pz+Math.sin(a)*rr; if(COL.inWater(tx,tz)) continue; var gy=window.GH?GH(tx,tz):0, sc=.8+hash(k*19+i*11+6)*.7, kind=hash(k*23+i*7+3);
        if(kind<.62){ cy(gg,M(0x6a4a2a),tx,gy+.7*sc,tz,.13*sc,1.4*sc); sp(gg,M([0x4aa84e,0x3f9a5a,0x5ab85a,0x6ab04a][i%4]),tx,gy+1.7*sc,tz,.85*sc,.8*sc,.85*sc); sp(gg,M(0x5ac060),tx+.15,gy+2.15*sc,tz,.55*sc,.5*sc,.55*sc); COL.circle(tx,tz,.3); }
        else if(kind<.82){ sp(gg,M(0x4aa04a),tx,gy+.3*sc,tz,.6*sc,.4*sc,.6*sc); sp(gg,M([0xf06a9a,0xf0d040,0xffffff,0xb08af0][i%4]),tx+.2,gy+.55*sc,tz,.12,.12,.12); }
        else { sp(gg,M(0x8d8d95),tx,gy+.25*sc,tz,.5*sc,.32*sc,.45*sc); COL.circle(tx,tz,.4*sc); } }
      try{ T2.reserve(px,pz,4.2); }catch(e){} }
    var TG=8.5; while(groves<430&&tg++<6000){ var bi2=-1, bv2=TG; for(var i4=0;i4<clr.length;i4++){ if(clr[i4]>bv2){ bv2=clr[i4]; bi2=i4; } } if(bi2<0) break;
      var qx=X0+(bi2%nx)*ST, qz=Z0+Math.floor(bi2/nx)*ST; if(!clear(qx,qz,3.4)){ clr[bi2]=-1; continue; } grove(qx,qz,groves); groves++;
      for(var kz=Math.max(0,Math.floor((qz-70-Z0)/ST));kz<=Math.min(nz-1,Math.ceil((qz+70-Z0)/ST));kz++) for(var kx=Math.max(0,Math.floor((qx-70-X0)/ST));kx<=Math.min(nx-1,Math.ceil((qx+70-X0)/ST));kx++){ var d5=Math.hypot(X0+kx*ST-qx,Z0+kz*ST-qz)-4.2; if(d5<clr[kz*nx+kx]) clr[kz*nx+kx]=d5; } }
    try{ CG.bake(gg); }catch(e){} window.__fill3=groves; })();
  window.__fill={landmarks:placed.length,buildings:nb};
  /* 3) 지역 사이 물길(메시) */ gaps.forEach(function(g2){ var wp=new T.Mesh(new T.PlaneGeometry(160,g2[1]-g2[0],8,Math.max(2,Math.ceil((g2[1]-g2[0])/6))),G.mat(0x4a8ac8,{roughness:.2})); wp.rotation.x=-PI/2; wp.position.set(0,.06,(g2[0]+g2[1])/2); root.add(wp); });
}, update:function(dt,G){ if(!this._r) return; this._r.visible=G.state().MODE==='hub'; if(FERRIS) FERRIS.rotation.z+=dt*.12, FERRIS.children.forEach(function(c){ if(c.userData&&c.userData.gond){ c.rotation.z=-FERRIS.rotation.z; } }); } });
})();
