/* fashion.js — 👕 패션 스트리트 + 옷장
 *  1) 캐릭터(여자 P · 남자 M3) 옷 입히기: 상의 · 하의 · 아우터(패딩) · 신발 · 모자 · 가방 · 안경 — 전부 3D 로 몸에 입혀짐
 *  2) 실제 브랜드 매장 36곳(신발/패딩/의류/잡화) — 건물 안에 들어가 "쇼핑하기"로 입어보고 구매(🔔 벨)
 *  3) 옷장(🪞): 산 옷 입기·벗기, 색 바꾸기(염색), 피부·머리색
 *  저장: T2.data().ac.fa  ·  paint.js 가 사람을 칠하면 T2.fa.setDye 로 같은 저장소에 기록됨
 */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.T2.bld||!window.T2.bld.K||!window.T2.cg) return;
var T2=window.T2, T=T2.T, PI=Math.PI, COL=T2.COL, AX=T2.ac.api, BL=T2.bld, toast=T2.toast, hash=T2.hash;
var PRICE=1;   // 가격 배율(전체 가격을 한 번에 조절)

/* ───────────── 저장 ───────────── */
function FA(){ var a=AX.A(); a.fa=a.fa||{}; var f=a.fa; f.own=f.own||{}; f.wear=f.wear||{}; f.wear.P=f.wear.P||{}; f.wear.M3=f.wear.M3||{}; f.dye=f.dye||{}; f.who=f.who||'P'; return f; }
function save(){ try{ AX.save(); }catch(e){} }

/* ───────────── 카탈로그: 브랜드 → 상품 [이름, 슬롯, 스타일, 색1, 색2, 가격(벨), 옵션] ───────────── */
var SLOTS=[['top','👕','상의'],['bottom','👖','하의'],['outer','🧥','아우터·패딩'],['shoes','👟','신발'],['hat','🧢','모자'],['bag','🎒','가방'],['glasses','🕶️','안경']];
var SEMOJI={top:'👕',bottom:'👖',outer:'🧥',shoes:'👟',hat:'🧢',bag:'🎒',glasses:'🕶️'};
var STORES=[], IT={};
function brand(id,ko,en,e,cat,bg,acc,wall,roof,items){ var b={id:id,ko:ko,en:en,e:e,cat:cat,bg:bg,acc:acc,wall:wall,roof:roof,items:[]}; items.forEach(function(r,i){ var it={id:id+'_'+i,b:b,n:r[0],s:r[1],st:r[2],c1:r[3],c2:r[4],p:Math.round(r[5]*PRICE),o:r[6]||''}; b.items.push(it); IT[it.id]=it; }); STORES.push(b); return b; }
var K0=0x1a1a1e, W0=0xf4f4f4, GR=0x8d8d95, NV=0x1a2a4a, RD=0xd8302a, BL0=0x2a5ac8, GN=0x2a8a4a, YL=0xf0c828, BG=0xd8c8a8, GD=0xc8a050;
/* 👟 신발 */
brand('nike','나이키','NIKE','👟','스포츠·신발','#111114','#ff6a2a',0xf2f2f2,0x1a1a1e,[['에어 포스 1','shoes','sneaker',W0,0xdcdcdc,1100],['에어맥스 97','shoes','runner',0xb9c2cc,RD,1600],['덩크 로우 판다','shoes','sneaker',K0,W0,1300],['페가수스 러닝화','shoes','runner',BL0,YL,1000],['테크 플리스 후디','top','hoodie',0x55555d,0x2a2a30,900],['드라이핏 티셔츠','top','tee',W0,K0,350],['클럽 조거 팬츠','bottom','jogger',0x2a2a30,W0,600],['윈드러너 재킷','outer','windbreaker',RD,W0,1100],['스우시 볼캡','hat','cap',K0,W0,400]]);
brand('adidas','아디다스','adidas','👟','스포츠·신발','#101018','#ffffff',0xececf0,0x14141c,[['삼바 OG','shoes','sneaker',W0,K0,1100],['스탠 스미스','shoes','sneaker',W0,GN,1000],['가젤','shoes','sneaker',0x2a3a7a,W0,1100],['울트라부스트','shoes','runner',K0,W0,1700],['아딜렛 슬라이드','shoes','slide',K0,W0,300],['트레포일 후디','top','hoodie',K0,W0,900],['베켄바우어 트랙탑','top','trackjacket',0x2a3a7a,W0,1000],['트랙 팬츠','bottom','jogger',K0,W0,700]]);
brand('nb','뉴발란스','New Balance','👟','스포츠·신발','#3a3a44','#e8453f',0xe4e4ea,0x6a6a74,[['990v6','shoes','runner',GR,W0,1900],['574','shoes','sneaker',0x6b7a5c,0xe8c870,1000],['530','shoes','runner',0xe6e6ee,0xa9b0c8,1100],['327','shoes','sneaker',BG,GN,1200],['NB 후디','top','hoodie',GR,0x2a3a5a,800],['러닝 쇼츠','bottom','shorts',0x2a3a5a,W0,450]]);
brand('converse','컨버스','CONVERSE','⭐','캐주얼·신발','#14141a','#d8302a',0xf0e8d8,0x2a2a30,[['척 테일러 올스타','shoes','hightop',W0,K0,700],['척 70 블랙','shoes','hightop',K0,W0,900],['척 70 레드','shoes','hightop',RD,W0,900],['원 스타','shoes','sneaker',0x6a8ab8,W0,800],['로고 티셔츠','top','graphic',W0,RD,350]]);
brand('vans','반스','VANS','🛹','스케이트·신발','#101010','#ffffff',0xe8e0d0,0x2a2a2a,[['올드 스쿨','shoes','sneaker',K0,W0,800],['어센틱 체커보드','shoes','sneaker',W0,K0,700],['슬립온 네이비','shoes','sneaker',0x2a3a7a,W0,700],['스케이트 하이','shoes','hightop',RD,W0,900],['스케이트 티','top','graphic',K0,W0,350]]);
brand('crocs','크록스','crocs','🩴','편한 신발','#2a6a3a','#f0d040',0xe8f4e0,0x4aa860,[['클래식 클로그 블랙','shoes','clog',K0,GR,450],['클래식 클로그 옐로','shoes','clog',YL,W0,450],['클래식 클로그 핑크','shoes','clog',0xf08ab8,W0,450],['클래식 클로그 민트','shoes','clog',0x6ad0b0,W0,450]]);
brand('puma','푸마','PUMA','🐆','스포츠·신발','#1a1a22','#e8453f',0xeeeef2,0x2a2a32,[['스웨이드 클래식','shoes','sneaker',BL0,W0,900],['스피드캣','shoes','sneaker',RD,K0,1000],['팔레르모','shoes','sneaker',BG,GN,1000],['에센셜 후디','top','hoodie',K0,W0,700]]);
brand('asics','아식스','ASICS','🏃','러닝·신발','#14286a','#ffffff',0xe6eaf4,0x2a3a7a,[['젤 카야노 14','shoes','runner',0xc8ccd4,0x2a3a7a,1700],['젤 1130','shoes','runner',0xe6e6ee,RD,1300],['젤 님버스','shoes','runner',K0,YL,1800],['러닝 티셔츠','top','tee',0x6a8ab8,W0,400]]);
brand('fila','휠라','FILA','🔷','스포츠·신발','#1a2a5a','#d8302a',0xe8ecf8,0x2a3a7a,[['디스럽터 2','shoes','runner',W0,RD,1100],['레이 트레이서','shoes','runner',0x2a3a7a,RD,1000],['헤리티지 후디','top','hoodie',0x2a3a7a,RD,800]]);
brand('drmartens','닥터마틴','Dr. Martens','🥾','부츠','#14140a','#f0d040',0xd8d0c0,0x2a2a1a,[['1460 8홀 부츠','shoes','boots',K0,YL,2200],['1460 체리레드','shoes','boots',0x8a1a2a,YL,2200],['1461 3홀 슈즈','shoes','loafer',K0,YL,1700]]);
brand('ugg','어그','UGG','🐑','겨울 부츠','#5a3a22','#f0e0c0',0xf4ead8,0x8a5a38,[['클래식 숏 부츠','shoes','ugg',0xc8985a,0xf0e0c0,1900],['클래식 울트라 미니','shoes','ugg',0x3a3a42,0xe8e0d0,1800],['체스트넛 롱 부츠','shoes','ugg',0x8a5a38,0xf0e0c0,2300]]);
/* 🧥 패딩·아우터 */
brand('tnf','노스페이스','THE NORTH FACE','🏔️','패딩·아웃도어','#b01818','#ffffff',0xe8e8ec,0x1a1a1e,[['눕시 패딩','outer','puffer',K0,RD,4200],['1996 레트로 눕시','outer','puffer',YL,K0,4400],['맥머도 롱 패딩','outer','longpuffer',NV,W0,5600,'hood fur'],['히말라야 파카','outer','longpuffer',K0,GR,5900,'hood'],['데날리 플리스','outer','fleece',BG,K0,1800],['보레알 백팩','bag','pack',K0,RD,1200],['트레킹 팬츠','bottom','cargo',0x6a6a5a,K0,800]]);
brand('patagonia','파타고니아','patagonia','🦫','아웃도어','#1a4a8a','#f0c828',0xe0ecf4,0x2a6ac8,[['다운 스웨터','outer','puffer',BL0,YL,3700],['레트로-X 플리스','outer','fleece',0xf0e8d0,BL0,2900],['토렌쉘 재킷','outer','windbreaker',GN,K0,2700],['바기스 쇼츠','bottom','shorts',RD,0x2a3a7a,800],['P-6 로고 티','top','graphic',BG,GN,450]]);
brand('moncler','몽클레르','MONCLER','🦆','럭셔리 패딩','#101010','#c8a050',0xe0e0e4,0x2a2a2e,[['마야 숏 패딩','outer','puffer',K0,GD,9500],['마야 화이트','outer','puffer',W0,GD,9800],['롱 다운 코트','outer','longpuffer',NV,GD,12000,'hood fur']]);
brand('goose','캐나다구스','CANADA GOOSE','🪿','극지 패딩','#1a1a28','#d8302a',0xe4e4ea,0x2a2a38,[['맥머도 파카','outer','longpuffer',K0,RD,8800,'hood fur'],['랭포드 파카','outer','longpuffer',RD,W0,9200,'hood fur'],['크로프턴 숏 다운','outer','puffer',NV,W0,6800]]);
brand('blackyak','블랙야크','BLACKYAK','🐂','패딩·등산','#101820','#f0d040',0xe6e8ea,0x1a1a1e,[['알파인 다운 재킷','outer','puffer',K0,YL,2800],['마운틴 롱다운','outer','longpuffer',0x2a3a7a,YL,4200,'hood'],['트레킹 티셔츠','top','tee',0xd8302a,W0,350]]);
brand('discovery','디스커버리','DISCOVERY','🧭','롱 패딩','#6a4a22','#f4f0e0',0xece4d4,0x8a6a3a,[['웰론 롱패딩 베이지','outer','longpuffer',BG,K0,4800,'hood'],['웰론 롱패딩 카키','outer','longpuffer',0x6a7a4a,K0,4800,'hood'],['숏 구스 다운','outer','puffer',0x2a3a5a,W0,3200]]);
brand('columbia','콜롬비아','Columbia','🌲','아웃도어','#1a3a6a','#f0a028',0xe4ecf2,0x2a5a9a,[['윈드 재킷','outer','windbreaker',0xe8a030,K0,1700],['후리스 집업','outer','fleece',BL0,W0,1500],['트레일 쇼츠','bottom','shorts',0x6a7a5a,K0,650]]);
/* 👕 의류 */
brand('uniqlo','유니클로','UNIQLO','🟥','베이직 의류','#d81818','#ffffff',0xf2f2f2,0xd81818,[['히트텍 크루넥','top','knit',K0,K0,300],['에어리즘 티셔츠','top','tee',W0,W0,350],['스웨트 풀파카','top','hoodie',GR,0x6a6a72,800],['울트라 라이트 다운','outer','puffer',NV,NV,1900],['치노 팬츠','bottom','slacks',BG,0x8a7a64,800],['와이드 진','bottom','jeans',0x4a6aa0,0x2a3a5a,900]]);
brand('zara','자라','ZARA','🖤','트렌디 의류','#111111','#ffffff',0xf4f2ee,0x2a2a2a,[['슬림핏 셔츠','top','shirt',W0,K0,700],['오버사이즈 블레이저','outer','blazer',K0,GD,1900],['플리츠 스커트','bottom','skirt',K0,K0,800],['트렌치 코트','outer','coat',BG,0x8a7a64,2400],['와이드 슬랙스','bottom','slacks',0x3a3a42,K0,900]]);
brand('hm','H&M','H&M','🅗','패스트패션','#c81828','#ffffff',0xf6ecec,0xc81828,[['베이직 티셔츠','top','tee',W0,W0,200],['오버사이즈 후디','top','hoodie',0xd8a8a8,0xb88888,500],['카고 팬츠','bottom','cargo',0x6a7a5a,0x4a5a3a,600],['스트라이프 니트','top','stripe',W0,0x2a3a7a,500]]);
brand('musinsa','무신사 스탠다드','MUSINSA STANDARD','⬛','스탠다드 의류','#1a1a1a','#e8e8e8',0xe8e8e8,0x3a3a3a,[['릴렉스 티셔츠','top','tee',0x2a3a5a,0x2a3a5a,300],['스웨트 셔츠','top','knit',GR,GR,500],['코튼 팬츠','bottom','slacks',0x3a3a42,K0,500],['패디드 재킷','outer','puffer',K0,K0,1700]]);
brand('spao','스파오','SPAO','🟦','캐주얼 의류','#1a4ab8','#f0d040',0xe8f0fa,0x2a5ac8,[['베이직 맨투맨','top','knit',0xe8c870,0xe8c870,350],['조거 스웨트 팬츠','bottom','jogger',GR,W0,400],['스트라이프 티','top','stripe',W0,RD,300]]);
brand('levis','리바이스','Levi\'s','👖','청바지','#a81818','#f4f0e0',0xdce6f2,0x8a1a1a,[['501 오리지널','bottom','jeans',0x4a6aa0,0xe8c870,1000],['511 슬림','bottom','jeans',0x2a3a5a,0xe8c870,950],['트러커 재킷','outer','denim',0x6a8ab8,0xe8c870,1600],['데님 스커트','bottom','skirt',0x6a8ab8,0xe8c870,800],['로고 티셔츠','top','graphic',W0,RD,350]]);
brand('lacoste','라코스테','LACOSTE','🐊','폴로·니트','#0a5a2a','#ffffff',0xe6f2ea,0x1a6a3a,[['피케 폴로 그린','top','polo',GN,W0,1100],['피케 폴로 화이트','top','polo',W0,GN,1100],['니트 가디건','top','knit',NV,W0,1500]]);
brand('polo','폴로 랄프로렌','POLO RALPH LAUREN','🏇','클래식 의류','#1a2a5a','#f0e8d0',0xf0e8da,0x2a3a6a,[['케이블 니트','top','knit',0x2a3a5a,0x2a3a5a,1800],['옥스포드 셔츠','top','shirt',0x9ac0e8,W0,1400],['치노 팬츠','bottom','slacks',BG,0x8a7a64,1200],['폴로 셔츠','top','polo',RD,NV,1300]]);
brand('champion','챔피온','Champion','🅒','스포츠 캐주얼','#1a3a8a','#d8302a',0xe6eaf6,0x2a4aa8,[['리버스위브 후디','top','hoodie',GR,0x2a3a7a,900],['로고 티셔츠','top','graphic',NV,W0,400],['조거 팬츠','bottom','jogger',GR,0x2a3a7a,600]]);
brand('gap','갭','GAP','🔹','아메리칸 캐주얼','#10244a','#ffffff',0xe6eaf2,0x2a3a6a,[['로고 후디','top','hoodie',0x2a3a5a,W0,800],['클래식 데님','bottom','jeans',0x4a6aa0,0x2a3a5a,800],['스트라이프 티','top','stripe',W0,NV,400]]);
/* 🧢🎒🕶️ 잡화 */
brand('newera','뉴에라','NEW ERA','🧢','모자','#0a2a5a','#f4f4f4',0xe4eaf4,0x1a3a7a,[['9FIFTY 스냅백','hat','cap',NV,W0,400],['59FIFTY 블랙','hat','cap',K0,W0,450],['버킷 햇','hat','bucket',BG,K0,350],['비니','hat','beanie',RD,W0,300]]);
brand('mlb','MLB','MLB','⚾','모자·캐주얼','#0a1a3a','#d8302a',0xe6eaf4,0x14285a,[['NY 볼캡','hat','cap',NV,W0,350],['LA 볼캡','hat','cap',0x2a4a9a,W0,350],['보스턴 볼캡','hat','cap',RD,W0,350],['빅로고 후디','top','hoodie',NV,W0,850]]);
brand('kanken','피엘라벤 · 잔스포츠','Fjällräven · JanSport','🎒','가방','#2a5a3a','#f0d040',0xf0eadc,0x4a7a4a,[['칸켄 백팩 옐로','bag','pack',YL,K0,1500],['칸켄 백팩 레드','bag','pack',RD,K0,1500],['슈퍼브레이크 백팩','bag','pack',0x2a3a7a,W0,700],['허쉘 토트','bag','tote',GR,K0,800],['크로스 슬링백','bag','cross',K0,GR,600]]);
brand('gentle','젠틀몬스터','GENTLE MONSTER','🕶️','안경·선글라스','#2a2a2a','#e8e8e8',0xece8e4,0x3a3a3a,[['선글라스 블랙','glasses','sun',K0,K0,1500],['라운드 안경','glasses','round',0x8a6a48,0x8a6a48,1300],['핑크 선글라스','glasses','sun',0xf08ab8,0x6a2a4a,1500]]);
brand('rayban','레이밴','Ray-Ban','😎','선글라스','#8a1a1a','#f4e8d0',0xf0e8e0,0x6a1a1a,[['웨이페어러','glasses','sun',K0,K0,1200],['에비에이터 골드','glasses','aviator',GD,0x2a6a4a,1300],['클럽마스터','glasses','round',K0,GD,1200]]);
brand('gucci','구찌','GUCCI','🐝','럭셔리','#0e3a22','#c8a050',0xe8f0e8,0x143a22,[['홀스빗 로퍼','shoes','loafer',K0,GD,7800],['GG 숄더백','bag','shoulder',0x6a4a2a,GN,7000],['실크 셔츠','top','shirt',0xd8a8a8,GD,5200]]);
brand('prada','프라다','PRADA','🔺','럭셔리','#111111','#d8d8d8',0xeeeeee,0x222222,[['나일론 백팩','bag','pack',K0,0xc8cad0,6500],['아방가르드 선글라스','glasses','sun',K0,0x3a3a42,4200],['삼각 로고 재킷','outer','windbreaker',K0,0xc8cad0,5600]]);
brand('burberry','버버리','BURBERRY','🧣','트렌치코트','#6a4a28','#e8d0a0',0xeadfcc,0x8a6a40,[['켄싱턴 트렌치','outer','coat',0xc8a878,0x8a6a48,8200],['체크 셔츠','top','shirt',BG,0xb02a2a,2800],['캐시미어 니트','top','knit',0xc8a878,0xc8a878,3900]]);

/* ───────────── 3D 옷 만들기 ───────────── */
var MATC={}, GEO={};
function lin(hex){ return new T.Color(hex).convertSRGBToLinear(); }
function mat(c){ var k=(c&&c.isColor)?'C'+c.getHex():'H'+c; if(!MATC[k]){ var m=G3.mat(0xffffff,{roughness:.85}); m.color.copy(c&&c.isColor?c:lin(c)); MATC[k]=m; } return MATC[k]; }
function g0(n,f){ return GEO[n]||(GEO[n]=f()); }
var SPH=function(){ return g0('s',function(){ return new T.SphereGeometry(1,20,14); }); }, CYL=function(){ return g0('c',function(){ return new T.CylinderGeometry(1,1,1,18); }); }, BOX=function(){ return g0('b',function(){ return new T.BoxGeometry(1,1,1); }); }, HEM=function(){ return g0('h',function(){ return new T.SphereGeometry(1,20,10,0,PI*2,0,PI/2); }); };
var CURSLOT=null;
function put(p,geo,c,x,y,z,sx,sy,sz,rx,ry,rz){ var m=new T.Mesh(geo,mat(c)); m.position.set(x,y,z); m.scale.set(sx,sy,sz); if(rx)m.rotation.x=rx; if(ry)m.rotation.y=ry; if(rz)m.rotation.z=rz; m.userData.fx=1; m.userData.slot=CURSLOT; p.add(m); return m; }
function ell(p,c,x,y,z,rx,ry,rz,rr){ return put(p,SPH(),c,x,y,z,rx,ry,rz,rr&&rr[0],rr&&rr[1],rr&&rr[2]); }
function cyl(p,c,x,y,z,r,h,rr){ return put(p,CYL(),c,x,y,z,r,h,r,rr&&rr[0],rr&&rr[1],rr&&rr[2]); }
function box(p,c,x,y,z,w,h,d,rr){ return put(p,BOX(),c,x,y,z,w,h,d,rr&&rr[0],rr&&rr[1],rr&&rr[2]); }
function own(p,geo,c,x,y,z,rr){ var m=new T.Mesh(geo,mat(c)); m.position.set(x,y,z); if(rr){ m.rotation.set(rr[0]||0,rr[1]||0,rr[2]||0); } m.userData.fx=1; m.userData.own=1; m.userData.slot=CURSLOT; p.add(m); return m; }
function shade(hex,k){ var r=((hex>>16)&255)*k, g=((hex>>8)&255)*k, b=(hex&255)*k; return (Math.min(255,r|0)<<16)|(Math.min(255,g|0)<<8)|Math.min(255,b|0); }
function mix(hex,t,k){ var a=[(hex>>16)&255,(hex>>8)&255,hex&255], b=[(t>>16)&255,(t>>8)&255,t&255]; return ((a[0]+(b[0]-a[0])*k)<<16)|((a[1]+(b[1]-a[1])*k)<<8)|(a[2]+(b[2]-a[2])*k)|0; }
function tz(y){ var t=(y-.44)/.256; t=Math.max(-.98,Math.min(.98,t)); return -.172*Math.sqrt(1-t*t); }
function band(p,c,y,cy0,ry0,rx0,rz0,th){ var t=(y-cy0)/ry0; if(Math.abs(t)>=.99) return null; var s=Math.sqrt(1-t*t)*1.02; return ell(p,c,0,y,0,rx0*s,th,rz0*s); }
function skinC(ch){ var s=partsOf(ch).skin[0]; return s?s.material.color.clone():lin(0xf2c9a6); }

function partsOf(ch){ if(ch._pp) return ch._pp; var pp={top:[],bottom:[],shoes:[],skin:[],hair:[]}; ch.group.traverse(function(o){ if(o.isMesh&&o.userData.part&&!o.userData.fx&&pp[o.userData.part]){ pp[o.userData.part].push(o); if(!o.userData.base) o.userData.base=o.material.color.clone(); } }); ch._pp=pp; return pp; }
function setPart(ch,part,hex){ partsOf(ch)[part].forEach(function(m){ if(hex==null) m.material.color.copy(m.userData.base); else m.material.color.copy(lin(hex)); }); }

var B={}; /* 슬롯별 빌더: (ch, item, 대표색) */
B.top=function(ch,it,c1){ var g=ch.group, c2=it.c2, st=it.st; setPart(ch,'top',c1); var sk=skinC(ch);
  if(st==='tee'||st==='polo'||st==='graphic'){ [ch.armL,ch.armR].forEach(function(a){ cyl(a,sk,0,-.178,0,.0445,.13); }); }
  if(st==='hoodie'){ ell(g,c1,0,.64,.1,.095,.075,.07); box(g,shade(c1,.86),0,.34,tz(.34)-.01,.15,.07,.02); box(g,c2,-.032,.56,tz(.56)-.006,.01,.09,.01); box(g,c2,.032,.56,tz(.56)-.006,.01,.09,.01); }
  else if(st==='shirt'||st==='polo'){ box(g,st==='polo'?c1:W0,-.045,.655,-.12,.07,.035,.025,[0,0,.5]); box(g,st==='polo'?c1:W0,.045,.655,-.12,.07,.035,.025,[0,0,-.5]); [.58,.5,.42].slice(0,st==='polo'?2:3).forEach(function(y){ ell(g,c2,0,y,tz(y)-.004,.011,.011,.008); }); }
  else if(st==='knit'){ [.3,.38,.46,.54,.62].forEach(function(y){ band(g,shade(c1,.9),y,.44,.256,.2,.172,.009); }); }
  else if(st==='stripe'){ [.3,.38,.46,.54,.62].forEach(function(y){ band(g,c2,y,.44,.256,.2,.172,.017); }); [ch.armL,ch.armR].forEach(function(a){ [-.06,-.12,-.18].forEach(function(y){ cyl(a,c2,0,y,0,.0425,.016); }); }); }
  else if(st==='graphic'){ box(g,c2,0,.48,tz(.48)-.005,.13,.1,.012); ell(g,mix(c2,W0,.5),0,.48,tz(.48)-.012,.03,.03,.008); }
  else if(st==='trackjacket'){ box(g,c2,0,.46,tz(.46)-.006,.012,.34,.01); cyl(g,c1,0,.665,0,.075,.04); [ch.armL,ch.armR].forEach(function(a){ box(a,c2,0,-.1,-.04,.012,.2,.01); box(a,c2,0,-.1,.04,.012,.2,.01); }); }
};
B.bottom=function(ch,it,c1){ var g=ch.group, c2=it.c2, st=it.st; setPart(ch,'bottom',c1); var sk=skinC(ch), L=[ch.legL,ch.legR];
  if(st==='shorts'){ L.forEach(function(l){ cyl(l,sk,0,-.165,0,.0515,.14); }); }
  else if(st==='skirt'){ L.forEach(function(l){ cyl(l,sk,0,-.12,0,.0515,.23); }); var sg=own(g,new T.CylinderGeometry(.13,.225,.2,20),c1,0,.2,0); sg.userData.skirt=1; ell(g,c2===c1?shade(c1,.8):c2,0,.105,0,.226,.012,.226); }
  else if(st==='jogger'){ L.forEach(function(l){ cyl(l,c2,0,-.205,0,.058,.03); }); box(g,c2,0,.33,0,.34,.02,.2); }
  else if(st==='cargo'){ L.forEach(function(l,i){ box(l,shade(c1,.82),(i?1:-1)*.058,-.09,0,.04,.06,.05); }); }
  else if(st==='slacks'){ ell(g,shade(c1,.5),0,.325,0,.176,.012,.158); }
  else if(st==='jeans'){ ell(g,shade(c1,.7),0,.325,0,.176,.01,.158); L.forEach(function(l){ cyl(l,mix(c1,W0,.18),0,-.085,0,.05,.06); }); }
};
B.shoes=function(ch,it,c1){ var c2=it.c2, st=it.st; setPart(ch,'shoes',c1); var sk=skinC(ch);
  [ch.legL,ch.legR].forEach(function(l,i){ var sd=i?1:-1;
    function sole(h,c,rx,rz){ var m=cyl(l,c,0,-.285+h/2,-.004,1,h); m.scale.set(rx||.083,h,rz||.096); return m; }
    if(st==='sneaker'||st==='runner'||st==='hightop'){ var sh=st==='runner'?.034:.022; sole(sh,st==='runner'?c2:W0); box(l,c2,sd*.079,-.262,-.004,.006,.03,.06); ell(l,W0,0,-.272,-.075,.05,.035,.04);
      if(st==='runner'){ box(l,mix(c2,W0,.4),0,-.248,.06,.07,.03,.03); }
      if(st==='hightop'){ cyl(l,c1,0,-.2,0,.05,.075); cyl(l,W0,0,-.165,0,.052,.012); ell(l,c2,sd*.05,-.2,0,.006,.02,.02); } }
    else if(st==='boots'){ cyl(l,c1,0,-.185,0,.06,.115); sole(.032,K0,.086,.1); cyl(l,c2,0,-.268,0,.07,.008); cyl(l,shade(c1,.8),0,-.14,0,.063,.016); }
    else if(st==='clog'){ ell(l,c1,0,-.255,-.012,.092,.065,.118); [-.03,.03].forEach(function(x){ ell(l,K0,x,-.232,-.07,.008,.008,.01); ell(l,K0,x*1.4,-.25,-.045,.008,.008,.01); }); cyl(l,c2,0,-.225,.05,.056,.012); }
    else if(st==='loafer'){ sole(.016,K0); ell(l,c1,0,-.262,-.012,.074,.048,.1); box(l,c2,0,-.238,-.085,.045,.014,.012); }
    else if(st==='ugg'){ ell(l,mix(c2,c1,.3),0,-.262,-.012,.085,.052,.108); cyl(l,c1,0,-.195,0,.062,.105); cyl(l,c2,0,-.138,0,.067,.026); sole(.014,0x8a6a48,.086,.1); }
    else if(st==='slide'){ setPart(ch,'shoes',null); l.children[1].material.color.copy(sk); sole(.03,c1,.082,.1); box(l,c2,0,-.262,-.03,.125,.022,.05); } });
};
function shell(ch,c1,o){ var g=ch.group, rx=o.rx, ry=o.ry, rz=o.rz, cy0=.44;
  ell(g,c1,0,cy0,0,rx,ry,rz);
  (o.bands||[]).forEach(function(y){ band(g,shade(c1,o.bk||.78),y,cy0,ry,rx,rz,.013); });
  cyl(g,c1,0,.685,0,o.neck||.085,.075);
  [ch.armL,ch.armR].forEach(function(a){ cyl(a,c1,0,-.12,0,o.sl,.23); (o.sbands||[]).forEach(function(y){ cyl(a,shade(c1,o.bk||.78),0,y,0,o.sl*1.035,.016); }); if(o.cuff) cyl(a,o.cuff,0,-.228,0,o.sl*1.02,.026); });
}
B.outer=function(ch,it,c1){ var g=ch.group, c2=it.c2, st=it.st, o=it.o||'';
  if(st==='puffer'||st==='longpuffer'){ shell(ch,c1,{rx:.238,ry:.3,rz:.21,bands:[.27,.34,.41,.48,.55,.62],sl:.064,sbands:[-.05,-.11,-.17],cuff:shade(c1,.7)});
    box(g,c2,0,.44,-.212,.012,.3,.01); ell(g,shade(c1,.8),0,.15,0,.215,.02,.19);
    if(st==='longpuffer'){ var sg=own(g,new T.CylinderGeometry(.205,.255,.24,22),c1,0,.2,0); sg.userData.skirt=1; [.12,.19,.26].forEach(function(y){ cyl(g,shade(c1,.78),0,y,0,.248,.013); }); [ch.legL,ch.legR].forEach(function(l){ cyl(l,mix(c1,K0,.2),0,-.05,0,.058,.09); }); }
    if(o.indexOf('hood')>=0){ ell(g,c1,0,.7,.13,.12,.085,.09); if(o.indexOf('fur')>=0){ var tr=own(g,new T.TorusGeometry(.115,.034,8,18),0xf0e8dc,0,.69,.12,[PI/2.4,0,0]); tr.scale.set(1,1.1,1); } }
    box(g,c2,0,.62,-.205,.04,.014,.008); }
  else if(st==='coat'||st==='blazer'){ shell(ch,c1,{rx:.226,ry:.29,rz:.2,sl:.052,bk:.9,cuff:null});
    var sg2=own(g,new T.CylinderGeometry(.2,.25,.3,22),c1,0,.17,0); sg2.userData.skirt=1; [ch.legL,ch.legR].forEach(function(l){ cyl(l,mix(c1,K0,.15),0,-.03,0,.057,.06); });
    box(g,shade(c1,.7),-.055,.58,-.2,.06,.15,.014,[0,0,.4]); box(g,shade(c1,.7),.055,.58,-.2,.06,.15,.014,[0,0,-.4]); box(g,c2,0,.36,-.21,.01,.2,.01); ell(g,c2,0,.5,-.21,.013,.013,.01); ell(g,c2,0,.4,-.21,.013,.013,.01);
    if(st==='coat') ell(g,c2,0,.31,0,.225,.016,.2); }
  else if(st==='denim'){ shell(ch,c1,{rx:.222,ry:.275,rz:.195,sl:.051,bk:.88,cuff:shade(c1,.85)}); box(g,c1,-.045,.62,-.19,.06,.03,.02,[0,0,.5]); box(g,c1,.045,.62,-.19,.06,.03,.02,[0,0,-.5]); [.56,.48,.4,.32].forEach(function(y){ ell(g,c2,0,y,-.196,.011,.011,.008); }); box(g,shade(c1,.8),-.09,.5,-.188,.06,.05,.012); box(g,shade(c1,.8),.09,.5,-.188,.06,.05,.012); }
  else if(st==='fleece'){ shell(ch,c1,{rx:.23,ry:.28,rz:.2,sl:.056,bk:.9,cuff:c2}); ell(g,c2,0,.6,0,.215,.04,.19); box(g,c2,0,.44,-.202,.012,.28,.01); ell(g,mix(c1,W0,.35),0,.43,-.195,.07,.04,.01); }
  else { shell(ch,c1,{rx:.222,ry:.272,rz:.193,sl:.05,bk:.88,cuff:shade(c1,.85)}); box(g,c2,0,.44,-.196,.012,.28,.01); box(g,c2,0,.54,-.197,.16,.03,.01); box(g,c2,0,.5,-.197,.16,.012,.01); }
};
B.hat=function(ch,it,c1){ var g=ch.group, c2=it.c2, st=it.st, hg=new T.Group(); hg.position.set(0,.9,.045); hg.rotation.x=.5; hg.userData.fx=1; g.add(hg);
  if(st==='cap'){ put(hg,HEM(),c1,0,0,0,.245,.2,.25); box(hg,c2,0,.1,-.248,.015,.015,.015); own(hg,new T.CylinderGeometry(.16,.16,.014,16,1,false,PI-1.15,2.3),c1,0,.0,-.09); cyl(hg,shade(c1,.8),0,.0,0,.248,.02).scale.set(.248,.02,.253); ell(hg,c2,0,.21,0,.02,.012,.02); }
  else if(st==='beanie'){ put(hg,HEM(),c1,0,-.02,0,.245,.23,.255); cyl(hg,c2,0,-.02,0,.249,.07); ell(hg,c2,0,.215,0,.05,.05,.05); }
  else if(st==='bucket'){ put(hg,HEM(),c1,0,-.01,0,.235,.15,.24); cyl(hg,c1,0,-.01,0,.238,.1).position.y=.0; own(hg,new T.CylinderGeometry(.35,.3,.012,22),c1,0,-.045,-.02); cyl(hg,c2,0,.03,0,.24,.015); }
  else if(st==='beret'){ ell(hg,c1,0,.03,0,.28,.085,.27); ell(hg,c2,0,.13,0,.02,.025,.02); }
};
B.bag=function(ch,it,c1){ var g=ch.group, c2=it.c2, st=it.st;
  if(st==='pack'){ box(g,c1,0,.44,.185,.2,.27,.1); box(g,c2,0,.36,.245,.14,.1,.035); box(g,shade(c1,.8),0,.58,.19,.14,.025,.08); [-.075,.075].forEach(function(x){ box(g,c2,x,.51,tz(.51)-.012,.03,.24,.012); box(g,c2,x,.43,.0,.03,.012,.32); }); }
  else if(st==='shoulder'){ box(g,c1,-.215,.3,-.04,.15,.11,.06); box(g,c2,-.215,.33,-.075,.15,.025,.012); box(g,c2,0,.46,tz(.46)-.012,.016,.42,.012,[0,0,.62]); }
  else if(st==='tote'){ box(g,c1,.265,.26,0,.17,.15,.055); var tr=own(g,new T.TorusGeometry(.052,.008,6,14),c2,.265,.37,0,[0,0,0]); box(g,c2,.265,.26,-.029,.12,.02,.005); }
  else { box(g,c1,0,.4,tz(.4)-.02,.12,.08,.04); box(g,c2,0,.52,tz(.52)-.012,.016,.3,.012,[0,0,.34]); box(g,c2,0,.46,.0,.016,.012,.3); }
};
B.glasses=function(ch,it,c1){ var g=ch.group, c2=it.c2, st=it.st, y=.935, z=-.2;
  [-.062,.062].forEach(function(x){ if(st==='round'){ var t=own(g,new T.TorusGeometry(.046,.007,6,16),c1,x,y,z-.008,[.42,0,0]); } else if(st==='aviator'){ ell(g,c2,x,y,z-.008,.056,.05,.01,[.42,0,0]); own(g,new T.TorusGeometry(.054,.005,6,16),c1,x,y,z-.01,[.42,0,0]); } else { ell(g,c2,x,y,z-.008,.056,.04,.012,[.42,0,0]); } });
  box(g,c1,0,y+.005,z-.01,.032,.009,.01,[.42,0,0]); if(st==='sun') box(g,c1,0,y+.032,z-.012,.17,.012,.012,[.42,0,0]);
};
var ORDER=['shoes','bottom','top','outer','hat','bag','glasses'];
function curColor(who,slot,it){ var f=FA(), d=f.dye[who+'.'+slot]; return d!=null?d:it.c1; }
function clearFx(ch){ var del=[]; ch.group.traverse(function(o){ if(o.userData&&o.userData.fx) del.push(o); }); del.forEach(function(o){ if(o.parent) o.parent.remove(o); if(o.userData.own&&o.geometry) o.geometry.dispose(); }); }
function chOf(w){ return G3.chars&&G3.chars[w]; }
function dress(who){ var ch=chOf(who); if(!ch||!ch.group) return; var f=FA(), W=f.wear[who]||{}; clearFx(ch); var pp=partsOf(ch);
  ['top','bottom','shoes','skin','hair'].forEach(function(p){ var d=f.dye[who+'.'+p]; setPart(ch,p,d!=null?d:null); });
  ORDER.forEach(function(slot){ var id=W[slot], it=id&&IT[id]; if(!it){ return; } CURSLOT=slot; try{ B[slot](ch,it,curColor(who,slot,it)); }catch(e){ if(window.console) console.warn('[fashion]',id,e); } CURSLOT=null; });
}
function dressAll(){ dress('P'); dress('M3'); }
function wearItem(who,slot,id,dyeHex){ var f=FA(); if(id){ f.wear[who][slot]=id; if(dyeHex!=null) f.dye[who+'.'+slot]=dyeHex; else delete f.dye[who+'.'+slot]; } else { delete f.wear[who][slot]; delete f.dye[who+'.'+slot]; } dress(who); }
function setDye(who,part,hex){ var f=FA(); f.dye[who+'.'+part]=hex; dress(who); save(); }
function getDye(who,part){ var d=FA().dye[who+'.'+part]; return d==null?null:d; }
function clearDye(who,part){ delete FA().dye[who+'.'+part]; dress(who); save(); }
function whoOf(obj){ var c=G3.chars; if(!c) return null; for(var k in c){ if(!c[k].group) continue; for(var o=obj;o;o=o.parent) if(o===c[k].group) return k; } return null; }
T2.fa={STORES:STORES,IT:IT,setDye:setDye,getDye:getDye,clearDye:clearDye,whoOf:whoOf,dress:dress,FA:FA};

/* ───────────── UI ───────────── */
var FONT='"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
function el(tag,css,txt){ var e=document.createElement(tag); if(css) e.style.cssText=css; if(txt!=null) e.textContent=txt; return e; }
function hexs(c){ return '#'+('000000'+c.toString(16)).slice(-6); }
function bellTxt(){ return '🔔 '+AX.comma(AX.A().bells); }
var SH=null;
function closeSheet(){ if(!SH) return; var s=SH; SH=null; try{ revertTry(s); }catch(e){} s.w.remove(); }
function revertTry(s){ var f=FA(); ['P','M3'].forEach(function(w){ Object.keys(f.wear[w]).forEach(function(slot){ var id=f.wear[w][slot]; if(id&&!f.own[id]){ var pv=s.snap[w]; var old=pv.wear[slot]; if(old) f.wear[w][slot]=old; else delete f.wear[w][slot]; if(pv.dye[slot]!=null) f.dye[w+'.'+slot]=pv.dye[slot]; else delete f.dye[w+'.'+slot]; dress(w); } }); }); }
function sheet(title,bg,fg,build){ closeSheet(); var f=FA(), snap={}; ['P','M3'].forEach(function(w){ snap[w]={wear:Object.assign({},f.wear[w]),dye:{}}; SLOTS.forEach(function(s){ var d=f.dye[w+'.'+s[0]]; if(d!=null) snap[w].dye[s[0]]=d; }); });
  var w=el('div','position:fixed;left:50%;top:6px;transform:translateX(-50%);width:min(97vw,600px);max-height:48vh;display:flex;flex-direction:column;z-index:125;border-radius:18px;background:#fffaf0;box-shadow:0 8px 30px rgba(0,0,0,.45);font-family:'+FONT+';color:#3a2f24;overflow:hidden;-webkit-user-select:none;user-select:none');
  ['pointerdown','touchstart','mousedown','click'].forEach(function(ev){ w.addEventListener(ev,function(e){ e.stopPropagation(); },false); });
  var hd=el('div','display:flex;align-items:center;gap:8px;padding:8px 12px;background:'+bg+';color:'+fg+';font-weight:900;font-size:15px'); var tt=el('div','flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis',title); hd.appendChild(tt);
  var bells=el('div','font-size:12px;opacity:.95',bellTxt()); hd.appendChild(bells);
  var who=el('div','display:flex;gap:3px'); [['P','👩'],['M3','👨']].forEach(function(p){ var b=el('button','border:0;border-radius:10px;padding:3px 8px;font-size:15px;cursor:pointer;background:'+(FA().who===p[0]?'#fff':'rgba(255,255,255,.35)'),p[1]); b.onclick=function(){ FA().who=p[0]; save(); redraw(); }; who.appendChild(b); }); hd.appendChild(who);
  var x=el('button','border:0;background:rgba(255,255,255,.75);border-radius:50%;width:28px;height:28px;font-size:14px;font-weight:900;cursor:pointer','✕'); x.onclick=closeSheet; hd.appendChild(x);
  var body=el('div','padding:8px 10px;overflow:auto;-webkit-overflow-scrolling:touch'); w.appendChild(hd); w.appendChild(body); document.body.appendChild(w);
  SH={w:w,body:body,snap:snap,bells:bells}; function redraw(){ if(SH&&SH.w===w){ body.innerHTML=''; bells.textContent=bellTxt(); who.querySelectorAll('button').forEach(function(b,i){ b.style.background=(FA().who===['P','M3'][i])?'#fff':'rgba(255,255,255,.35)'; }); build(body,redraw); } } redraw(); return SH; }
var SWS=[['기본',null],['블랙',K0],['화이트',W0],['레드',RD],['블루',BL0],['그린',GN],['옐로',YL],['핑크',0xf08ab8],['베이지',BG],['그레이',GR],['네이비',NV],['오렌지',0xf08a28],['보라',0x7a4ac8],['민트',0x6ad0b0]];
function swatchRow(sel,fn){ var r=el('div','display:flex;gap:3px;flex-wrap:wrap;margin:4px 0'); SWS.forEach(function(s,i){ var b=el('button','width:21px;height:21px;border-radius:50%;padding:0;cursor:pointer;border:'+(sel===i?'3px solid #3a2f24':'2px solid #fff')+';box-shadow:0 0 0 1px #b8a888;background:'+(s[1]==null?'conic-gradient(#e8453f,#f0c828,#2a8a4a,#2a5ac8,#e8453f)':hexs(s[1]))); b.title=s[0]; b.onclick=function(){ fn(i); }; r.appendChild(b); }); return r; }
function pillBtn(t,c,fn){ var b=el('button','border:0;border-radius:11px;padding:6px 11px;font:800 13px '+FONT+';color:#fff;cursor:pointer;background:'+c,t); b.onclick=fn; return b; }
function openStore(sid){ var b=STORES.filter(function(s){ return s.id===sid; })[0]; if(!b) return; var sel={}; var tabSlot=null; var slots=SLOTS.filter(function(s){ return b.items.some(function(i){ return i.s===s[0]; }); });
  sheet(b.e+' '+b.ko+' · '+b.en,b.bg,'#fff',function(body,redraw){ var f=FA(), who=f.who;
    body.appendChild(el('div','font-size:12px;color:#8a7a64;margin-bottom:4px','입어보기로 먼저 입어 보고, 마음에 들면 구매하세요. 색은 구매 전에 고를 수 있어요. · '+b.cat));
    if(slots.length>1){ var tabs=el('div','display:flex;gap:4px;margin:4px 0 6px;flex-wrap:wrap'); [['', '전체']].concat(slots.map(function(s){ return [s[0],s[1]+' '+s[2]]; })).forEach(function(s){ var on=(tabSlot||'')===s[0]; var t=el('button','border:0;border-radius:10px;padding:5px 9px;font:800 12px '+FONT+';cursor:pointer;background:'+(on?b.bg:'#f0e4cc')+';color:'+(on?'#fff':'#6a5a44'),s[1]); t.onclick=function(){ tabSlot=s[0]||null; redraw(); }; tabs.appendChild(t); }); body.appendChild(tabs); }
    var grid=el('div','display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:7px'); body.appendChild(grid);
    b.items.filter(function(i){ return !tabSlot||i.s===tabSlot; }).forEach(function(it){ var si=sel[it.id]||0, dyeHex=SWS[si][1], owned=!!f.own[it.id], worn=f.wear[who][it.s]===it.id;
      var card=el('div','background:#fff;border:2px solid '+(worn?b.acc:'#f0e2c8')+';border-radius:14px;padding:7px 8px;display:flex;flex-direction:column;gap:2px');
      var top=el('div','display:flex;gap:7px;align-items:center'); var sw=el('div','width:34px;height:34px;border-radius:10px;flex:none;display:flex;align-items:center;justify-content:center;font-size:20px;background:linear-gradient(135deg,'+hexs(dyeHex!=null?dyeHex:it.c1)+' 55%,'+hexs(dyeHex!=null?dyeHex:it.c2)+' 55%);box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)',SEMOJI[it.s]); top.appendChild(sw);
      var nm=el('div','font-weight:800;font-size:13px;line-height:1.25',it.n); top.appendChild(nm); card.appendChild(top);
      card.appendChild(el('div','font-size:11px;color:#8a7a64',SLOTS.filter(function(s){ return s[0]===it.s; })[0][2]+' · '+(owned?'✔ 보유 중':'무료')));
      card.appendChild(swatchRow(si,function(i){ sel[it.id]=i; wearItem(who,it.s,it.id,SWS[i][1]); if(f.own[it.id]) save(); redraw(); }));
      var br=el('div','display:flex;gap:4px;flex-wrap:wrap'); br.appendChild(pillBtn(worn?'벗기':'입어보기',worn?'#8a8a96':'#4a8ad0',function(){ if(worn) wearItem(who,it.s,null); else wearItem(who,it.s,it.id,dyeHex); save(); redraw(); }));
      if(!owned) br.appendChild(pillBtn('🆓 받기','#e8702a',function(){ f.own[it.id]=1; wearItem(who,it.s,it.id,dyeHex); save(); try{ AX.st('fashionBought'); }catch(e){} toast('🛍️ '+it.n+' 구매 완료!'); T2.confetti&&T2.confetti(10); redraw(); }));
      card.appendChild(br); grid.appendChild(card); });
  }); }
function openCloset(){ var tabSlot='top';
  sheet('🪞 옷장 · 피팅룸','linear-gradient(135deg,#ffd27a,#ffb36b)','#3a2f24',function(body,redraw){ var f=FA(), who=f.who, nm=who==='P'?'여자':'남자';
    var tabs=el('div','display:flex;gap:4px;margin:0 0 6px;flex-wrap:wrap'); SLOTS.concat([['body','🧑','피부·머리']]).forEach(function(s){ var on=tabSlot===s[0]; var t=el('button','border:0;border-radius:10px;padding:5px 9px;font:800 12px '+FONT+';cursor:pointer;background:'+(on?'#ff8a4c':'#f0e4cc')+';color:'+(on?'#fff':'#6a5a44'),s[1]+' '+s[2]); t.onclick=function(){ tabSlot=s[0]; redraw(); }; tabs.appendChild(t); }); body.appendChild(tabs);
    if(tabSlot==='body'){ body.appendChild(el('div','font-weight:900;margin:4px 0','🧑 '+nm+' 피부색')); [[0xf8d8bc,0xf2c9a6,0xe8bf9c,0xd8a67a,0xb98258,0x8a5a3a,0x5a3a26,0xfff0e0]].forEach(function(l){ body.appendChild(colorRow(l,f.dye[who+'.skin'],function(c){ setDye(who,'skin',c); redraw(); })); }); body.appendChild(pillBtn('기본 피부색','#8a8a96',function(){ delete f.dye[who+'.skin']; dress(who); save(); redraw(); }));
      body.appendChild(el('div','font-weight:900;margin:10px 0 4px','💇 머리색')); body.appendChild(colorRow([0x2a1a14,0x4a3a2e,0x7a5540,0xb8864a,0xe8c870,0xd8302a,0xf08ab8,0x7a4ac8,0x2a5ac8,0x6ad0b0,0xf4f4f4,0x8d8d95],f.dye[who+'.hair'],function(c){ setDye(who,'hair',c); redraw(); })); body.appendChild(pillBtn('기본 머리색','#8a8a96',function(){ delete f.dye[who+'.hair']; dress(who); save(); redraw(); })); return; }
    var list=Object.keys(f.own).map(function(k){ return IT[k]; }).filter(function(i){ return i&&i.s===tabSlot; });
    var cur=f.wear[who][tabSlot]; body.appendChild(el('div','font-size:12px;color:#8a7a64;margin-bottom:4px','👤 '+nm+' · 지금 입은 것: '+(cur&&IT[cur]?IT[cur].b.en+' '+IT[cur].n:'없음')));
    if(!list.length) body.appendChild(el('div','text-align:center;color:#8a7a64;padding:18px','아직 산 옷이 없어요. 패션 거리의 브랜드 매장에서 쇼핑해 보세요! (👕 버튼 → 패션 거리로 이동)'));
    list.forEach(function(it){ var worn=cur===it.id; var r=el('div','display:flex;align-items:center;gap:8px;background:#fff;border:2px solid '+(worn?'#ff8a4c':'#f0e2c8')+';border-radius:12px;padding:6px 8px;margin:4px 0;flex-wrap:wrap'); r.appendChild(el('div','font-size:20px',SEMOJI[it.s])); r.appendChild(el('div','flex:1;min-width:110px;font-weight:800;font-size:13px',it.b.en+' '+it.n)); r.appendChild(pillBtn(worn?'벗기':'입기',worn?'#8a8a96':'#5aa66a',function(){ if(worn) wearItem(who,it.s,null); else wearItem(who,it.s,it.id,null); save(); redraw(); }));
      if(worn){ var d=f.dye[who+'.'+it.s], di=0; SWS.forEach(function(s,i){ if(s[1]!=null&&s[1]===d) di=i; }); var sr=swatchRow(di,function(i){ var c=SWS[i][1]; if(c==null) delete f.dye[who+'.'+it.s]; else f.dye[who+'.'+it.s]=c; dress(who); save(); redraw(); }); sr.style.cssText+=';width:100%;margin:2px 0 0 28px'; r.appendChild(sr); }
      body.appendChild(r); });
    var all=pillBtn('모두 벗기 ('+nm+')','#8a8a96',function(){ f.wear[who]={}; SLOTS.forEach(function(s){ delete f.dye[who+'.'+s[0]]; }); dress(who); save(); redraw(); }); all.style.marginTop='8px'; body.appendChild(all); });
}
function colorRow(list,cur,fn){ var r=el('div','display:flex;gap:4px;flex-wrap:wrap;margin:4px 0'); list.forEach(function(c){ var b=el('button','width:26px;height:26px;border-radius:50%;padding:0;cursor:pointer;border:'+(cur===c?'3px solid #3a2f24':'2px solid #fff')+';box-shadow:0 0 0 1px #b8a888;background:'+hexs(c)); b.onclick=function(){ fn(c); }; r.appendChild(b); }); return r; }
T2.fa.openStore=openStore; T2.fa.openCloset=openCloset;
BL.K.fashion=function(o){ return function(){ openStore(o.store); }; };
BL.K.closet=function(){ return function(){ openCloset(); }; };

/* ───────────── 패션 스트리트 배치 ───────────── */
var CX=-100, CZ=22, DEST=null, PLACED={};
function busy(x,z,r){ if(window.LAYOUT&&LAYOUT.near(x,z,Math.max(0,r-1.2),Math.max(0,r-1.4))) return true; var R=window.WORLD_RESERVE||[]; for(var i=0;i<R.length;i++){ var q=R[i]; if(Math.hypot(x-q[0],z-q[1])<r+q[2]) return true; } var S=(window.RIDE&&RIDE.stops)||[]; for(i=0;i<S.length;i++) if(Math.hypot(x-S[i].x,z-S[i].z)<r+1.5) return true; var Bl=window.BLD_REG||[]; for(i=0;i<Bl.length;i++){ var b=Bl[i]; if(Math.abs(x-b.x)<r+b.hw+2.5&&Math.abs(z-b.z)<r+b.hd+2.5) return true; } return false; }
function clear(x,z,r){ if(busy(x,z,r)) return false; var g0v=window.GH?GH(x,z):0, n=10; for(var i=0;i<n;i++){ var a=i/n*PI*2, px=x+Math.cos(a)*r, pz=z+Math.sin(a)*r; if(COL.inWater(px,pz)) return false; var q=COL.resolve(px,pz,.3); if(Math.abs(q[0]-px)+Math.abs(q[1]-pz)>.05) return false; if(window.GH&&Math.abs(GH(px,pz)-g0v)>.35) return false; } if(COL.inWater(x,z)) return false; var q2=COL.resolve(x,z,.3); return Math.abs(q2[0]-x)+Math.abs(q2[1]-z)<=.05; }
function findSpot(ix,iz,r){ for(var rho=0;rho<=40;rho+=1.5){ var n=rho?Math.ceil(rho*PI*2/2.2):1; for(var k=0;k<n;k++){ var a=k/n*PI*2+hash(Math.round(ix*7+iz*13)+k)*.5, x=ix+Math.cos(a)*rho, z=iz+Math.sin(a)*rho; if(z<6||Math.abs(x)>270||(window.KNOWN_WATER&&KNOWN_WATER(x,z,10))) continue; if(clear(x,z,r)) return [x,z]; } } return null; }
function mannequin(g,X,x,z,c){ X.cy(g,.12,.16,.5,c,x,.95,z,0,10); X.sp(g,.1,0xe8dcc8,x,1.32,z); X.cy(g,.03,.03,.7,0x3a3a42,x,.35,z,0,6); X.bx(g,.34,.04,.34,0x3a3a42,x,.02,z); }
function deco(b){ return function(g,X){ X.board(g,3.1,.78,[[b.en.length>16?b.ko:b.en,b.en.length>16?.36:.42,'#fff','900'],[b.ko+' · '+b.cat,.15,b.acc,'700']],{bg:b.bg,bd:b.acc,glow:.4},0,2.1,3.5,PI);
  var cols=b.items.map(function(i){ return i.c1; });
  [-1,1].forEach(function(sd){ for(var r=0;r<3;r++) X.bx(g,.5,.05,1.7,0x8a6a48,sd*2.45,.5+r*.55,1.5); });
  b.items.forEach(function(it,i){ var sd=i%2?1:-1, r=Math.floor(i/2)%3, zz=.9+Math.floor(i/6)*.5+(i%3)*.0;
    if(it.s==='shoes'){ X.bx(g,.34,.07,.16,it.c1,sd*2.4,.58+r*.55,.8+(Math.floor(i/6)*.5)); X.bx(g,.34,.025,.17,it.c2,sd*2.4,.535+r*.55,.8+(Math.floor(i/6)*.5)); }
    else X.bx(g,.34,.1,.3,it.c1,sd*2.4,.58+r*.55,.8+(Math.floor(i/6)*.5)+(i%2)*.4); });
  mannequin(g,X,-1.6,1.1,cols[0]); mannequin(g,X,1.7,1.0,cols[cols.length-1]); }; }
function build(G){ var root=new T.Group(); root.name='fashion'; G.scene.add(root); this._r=root; dressAll();
  var COLS=6, PX=10.8, PZ=11.8, n=STORES.length, ROWS=Math.ceil(n/COLS), r=3.9, nb=0, minZ=1e9, sx=0;
  STORES.forEach(function(b,i){ var col=i%COLS, row=Math.floor(i/COLS), ix=-250+hash(i*7+3)*500, iz=150+hash(i*11+5)*820, p=findSpot(ix,iz,r);
    var hwv=2.3+hash(i*3+1)*.4, hdv=2.0+hash(i*5+2)*.3, fid='fa_'+b.id; if(!p&&window.LAYOUT) p=LAYOUT.annexSpot(hwv,hdv,'fa',fid); if(!p) return;
    var fl=(b.cat.indexOf('럭셔리')>=0||i%5===0)?1:0, ac=parseInt(b.acc.slice(1),16);
    var d={id:'fa_'+b.id,name:b.ko,e:b.e,x:p[0],z:p[1],at:p,hw:hwv,hd:hdv,style:'modern',wall:b.wall,roof:b.roof,theme:'shop',floors:fl,sub:b.en+' · '+b.cat,opt:{awn:ac,neon:ac,lamp:i%3===0?1:0},
      sign:[b.e+' '+b.en,b.ko+' · '+b.cat,b.bg],story:[b.ko+' ('+b.en+')','패션 스트리트의 '+b.cat+' 매장이에요. 입어보고 마음에 드는 옷을 사 보세요.'],
      who:[['점원 '+['하나','서진','도윤','수아','민호','지우'][i%6],'매장 직원','clerk',['어서 오세요~','입어 보셔도 돼요!','신상 들어왔어요']]],
      st:[{k:'fashion',e:'🛍️',l:'쇼핑하기',store:b.id},{k:'closet',e:'🪞',l:'피팅룸(옷장)'}],deco:deco(b)};
    BL.add(d); try{ T2.reserve(p[0],p[1],r); }catch(e){} PLACED[b.id]=[p[0],p[1]]; nb++; if(p[1]<minZ) minZ=p[1]; sx+=p[0]; });
  DEST=nb?[sx/nb,Math.max(-14.5,minZ-6.5)]:null; if(DEST){ var q=findSpot(DEST[0],DEST[1],2.2); if(q) DEST=q; }
  window.__fashion={stores:nb,dest:DEST};
  try{ T2.STAMPS.push(['fashion','👗','패션 피플','패션 거리에서 옷 사기']); }catch(e){}
}
G3.register('fashion',{ build:build, update:function(dt,G){ if(this._r) this._r.visible=G.state().MODE==='hub'; } });

/* ───────────── 👕 버튼 + 메뉴(이동) ───────────── */
function goto(x,z){ if(G3.state().MODE!=='hub'){ toast('마을에서만 이동할 수 있어요'); return; } var fn=function(){ try{ P.px=x; P.pz=z; P.vx=P.vz=0; M3.px=x-.5; M3.pz=z-.15; D3.px=x+.4; D3.pz=z-.5; }catch(e){} }; try{ if(typeof transition==='function') transition(fn); else fn(); }catch(e){ fn(); } }
function menu(){ if(T2.anyModal()) return; T2.modal('👕 패션',function(el2,api){ el2.appendChild(el('div','font-size:12px;color:#8a7a64;margin-bottom:6px','🔔 '+AX.comma(AX.A().bells)+' · 패션 거리에는 실제 브랜드 매장 '+STORES.length+'곳이 있어요.'));
    el2.appendChild(T2.btn('🪞 옷장 열기','g',function(){ api.close(); openCloset(); }));
    el2.appendChild(T2.btn('🚀 패션 거리로 이동','b',function(){ api.close(); if(DEST) goto(DEST[0],DEST[1]); else toast('패션 거리를 아직 못 찾았어요'); }));
    var groups={}; STORES.forEach(function(b){ (groups[b.cat.split('·')[0]]=groups[b.cat.split('·')[0]]||[]).push(b); });
    el2.appendChild(el('div','font-weight:900;margin:10px 0 4px','🏬 매장 바로가기'));
    var grid=el('div','display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px'); STORES.forEach(function(b){ var bt=el('button','border:2px solid '+b.acc+';background:'+b.bg+';color:#fff;border-radius:12px;padding:7px 6px;font:800 12px '+FONT+';cursor:pointer;line-height:1.25;text-align:left',b.e+' '+b.ko); bt.onclick=function(){ var p=PLACED[b.id]; if(!p){ toast('이 매장은 자리가 없어 열리지 않았어요'); return; } api.close(); goto(p[0],p[1]-4.2); }; grid.appendChild(bt); }); el2.appendChild(grid);
    el2.appendChild(T2.btn('닫기','k',api.close)); },{wide:true}); }
function mkFab(){ if(!document.body) return setTimeout(mkFab,200); var b=el('button','position:fixed;right:10px;top:236px;width:44px;height:44px;border-radius:50%;border:none;background:rgba(255,255,255,.92);box-shadow:0 2px 8px rgba(0,0,0,.25);font-size:22px;z-index:30;display:none','👕'); b.id='faBtn'; b.title='패션'; b.onclick=menu; ['pointerdown','touchstart','mousedown'].forEach(function(ev){ b.addEventListener(ev,function(e){ e.stopPropagation(); }); }); document.body.appendChild(b);
  setInterval(function(){ var g=document.getElementById('gate'), ok=T2.hub()&&!(g&&getComputedStyle(g).display!=='none')&&!T2.anyModal(); b.style.display=ok?'block':'none'; },400); }
mkFab(); T2.fa.menu=menu; T2.fa.goto=goto;
})();
