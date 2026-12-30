/* ss_signage.js — 🪧 성수동 간판·글자·그래픽 벽·벽화.
 *  글자는 2048×2048 캔버스 한 장(아틀라스)에 모아 t 슬롯 하나로 그린다. 상호·길 이름·건물 이름은 전부 지어낸 것.
 *  SS.signs = {필지 id:{name,use}} 는 불러올 때 정해진다(ss_shops.js 가 가게 이름으로 쓴다).
 */
(function(){
'use strict';
var SS=window.SS; if(!SS||!SS.module) return; var K=SS.K, PI=Math.PI, AW=2048;

/* ───────── 이름 ───────── */
var NAMES={
  cafe:['벽돌틈','느린화요일','오후의 굴뚝','모과나무 아래','낮은 지붕','구름 정거장','회색 고양이','은행잎 다방','두번째 창고','볕드는 자리','톱니지붕','녹슨 종','반쯤 열린 문','우유빛 오후','조용한 기계','담쟁이집','모서리 다방','저녁놀 상회','느티 그늘','파란 셔터','흰 굴뚝','열두시 반','쉼표 하나','구월의 방','보라 우체통','달빛 압연소','솜구름 공장','서른세 계단','한낮의 밀가루','귀퉁이 화덕','나른한 선반','철길 옆 탁자'],
  shop:['오늘의 서랍','골라담기','다락 잡화','단추 상점','선반 위','여분의 계절','작은 진열장','서랍 속 여름','초록 보따리','무늬 창고','한겹 두겹','동쪽 상점','깡통 별','모아 두기','바람개비','토요일 옷장','민트색 문','접힌 지도','유리 구슬','소금 창고','두 칸 반','물빛 상자'],
  craft:['한땀구두','가죽의 결','못과 망치','손끝 공방','나무결 작업실','뒷굽 손질집','바느질 마루','흙손 가마','실타래 방','쇠와 불','구두본','밤새 무두질'],
  office:['작은 보폭','연필깎이','구름 설계','다섯시 디자인','점선 연구소','고래 기획','밑그림 방','이음새','도시 여백','파랑새 편집','삼각자','너머 작업실','반올림','모눈종이']
};
var OLD=['새봄정밀','두레철공','온솔제화','해담금속','미리내염색','늘푸른인쇄'];
var VERT=['설계사무소','디자인실','공유작업실','기획사무실','편집실','촬영스튜디오','수제화공방','가죽공방','인쇄소','번역실','녹음실','화실','목공교실','도예교실','재봉교실','사진관','옥상정원','임대문의','회계사무소','영상제작실'];
var ICONS=['coffee','bread','book','shirt','flower','glasses','camera','scissors','beer','shoe','hammer','bag','leaf','pencil','needle','mug'];
var TOWERN=['모루 타워','벽돌숲 지식센터','강변 테크허브','톱니 비즈밸리','노란잎 타워','굴뚝 테크노','모눈 지식산업센터','파도 타워','여백 오피스','쇳물 팩토리타워','구름선반 타워'];
var APTN=['붉은숲 아파트','강바람채','굴뚝마을','은행뜰','해오름 타운'];
var PLATES=['붉은벽돌로','모루길','실타래길','구두골길','톱니길','가죽길','철길아래길','방직길','압연길','무쇠길','노란잎길','강바람길'];   /* [0]=큰길, 그 뒤는 SS.alleys 순서 */
var GTEXT=['느린 파도  SLOW WAVE','CLOUDY CLUB 구름모임','바람상점  팝업 주간','굴뚝 축제  CHIMNEY FEST'];

/* ───────── 필지별 이름 ───────── */
var signs=SS.signs={}, pool={}, FSTEEL={};   /* FSTEEL: 공장이 쓰는 이름 → 흰 낱글자로 그린다 */
(function(){
  var R=SS.rng('seongsu-signs'), used={}, k;
  for(k in NAMES){ var a=NAMES[k].slice(), i; for(i=a.length-1;i>0;i--){ var j=R.i(0,i), t=a[i]; a[i]=a[j]; a[j]=t; } pool[k]={l:a,i:0}; }
  function take(use){ var p=pool[use]; return p.l[(p.i++)%p.l.length]; }
  var lots=SS.lots.filter(function(o){ return (o.kind==='brick'&&NAMES[o.use])||o.kind==='factory'; });
  /* 큰길 먼저: 겹치지 않는 이름. 공장 카페는 낱글자 간판 */
  lots.sort(function(a,b){ return (a.street==='main'?0:1)-(b.street==='main'?0:1)||(a.kind==='factory'?0:1)-(b.kind==='factory'?0:1)||a.z-b.z||a.x-b.x; });
  var no=0;
  lots.forEach(function(o){ var use=o.kind==='factory'?(o.cafe?'cafe':'plant'):o.use, nm=use==='plant'?OLD[no++%OLD.length]:take(use); signs[o.id]={name:nm,use:use}; if(o.kind==='factory') FSTEEL[nm]=1; });
})();

/* ───────── 아틀라스 ───────── */
var UV={shop:{},old:{},vert:[],icon:{},name:{},poster:[],chalk:[],dong:[],plate:[],gtext:[]}, cv=null, g=null, done=false;
function FONT(){ return (window.T2&&T2.FONT)||'sans-serif'; }
function uv(x,y,w,h){ return [(x+1)/AW,1-(y+h-1)/AW,(x+w-1)/AW,1-(y+1)/AW]; }
function font(px,wt){ g.font=(wt||700)+' '+px+'px '+FONT(); }
/* 가운데 (cx,cy)에 너비 mw 를 넘지 않게 */
function text(s,cx,cy,px,mw,col,wt,line,lc){ font(px,wt); var w=g.measureText(s).width, k=w>mw?mw/w:1; g.save(); g.translate(cx,cy); g.scale(k,1); g.textAlign='center'; g.textBaseline='middle'; if(line){ g.lineJoin='round'; g.lineWidth=line; g.strokeStyle=lc; g.strokeText(s,0,0); } g.fillStyle=col; g.fillText(s,0,0); g.restore(); return w*k; }
function box(x,y,w,h,c){ g.fillStyle=c; g.fillRect(x,y,w,h); }
function circ(x,y,r,c){ g.fillStyle=c; g.beginPath(); g.arc(x,y,r,0,2*PI); g.fill(); }
function line(pts,c,w){ g.strokeStyle=c; g.lineWidth=w; g.lineCap='round'; g.lineJoin='round'; g.beginPath(); pts.forEach(function(p,i){ if(i) g.lineTo(p[0],p[1]); else g.moveTo(p[0],p[1]); }); g.stroke(); }
/* 가로 간판 8가지. 408×64 */
var STYLE=['wood','steel','chan','brass','light','green','mustard','navy'];
function shopCell(nm,st,x,y,R){
  var W=408,H=64,cx=x+W/2,cy=y+H/2+2,i;
  if(st==='wood'){ box(x,y,W,H,R.pick(['#8a5b36','#a3744a','#6e4a2e'])); for(i=0;i<26;i++) box(x+R.r(0,W-60),y+R.r(0,H-1),R.r(20,90),1,i%2?'rgba(50,25,10,.35)':'rgba(255,225,180,.2)'); box(x,y+H/2-1,W,2,'rgba(40,20,8,.35)'); text(nm,cx,cy,44,W-50,'#fbeed2',800,3,'#3a2313'); }
  else if(st==='steel'){ box(x,y,W,H,'#1b1c1e'); g.strokeStyle='#d8d6d0'; g.lineWidth=2; g.strokeRect(x+7,y+7,W-14,H-14); text(nm,cx,cy,40,W-60,'#f6f4ee',500); }
  else if(st==='chan'){ text(nm,cx,cy,52,W-16,'#fdfbf4',900,6,'#2a1a14'); }
  else if(st==='brass'){ text(nm,cx,cy,50,W-16,'#f0c46c',800,6,'#24160c'); }
  else if(st==='light'){ box(x,y,W,H,'#f7f4ea'); var c=R.pick(['#c2452f','#2f6d8c','#3f7a4a','#2b2b2e']); circ(x+34,cy-2,13,c); circ(x+W-34,cy-2,13,c); text(nm,cx,cy,42,W-120,'#222326',800); }
  else if(st==='green'){ box(x,y,W,H,'#1f4a3a'); box(x+10,y+8,W-20,2,'#d9b66a'); box(x+10,y+H-10,W-20,2,'#d9b66a'); text(nm,cx,cy,38,W-60,'#f2d58e',700); }
  else if(st==='mustard'){ box(x,y,W,H,'#e2ab33'); box(x,y,14,H,'#26262a'); box(x+20,y,5,H,'#26262a'); text(nm,cx+10,cy,44,W-70,'#241f1c',900); }
  else { box(x,y,W,H,'#22304f'); text(nm,cx,cy,42,W-60,'#f6cfc4',600); circ(x+26,cy-2,4,'#f6cfc4'); circ(x+W-26,cy-2,4,'#f6cfc4'); }
}
/* 낱글자 칸: n 글자를 같은 너비 자리에 흰색으로(색은 붙일 때 정점 색으로) */
function slots(s,x,y,w,h){ var ch=Array.from(s.replace(/ /g,'')), n=ch.length, cw=Math.min(h,Math.floor(w/n)), px=Math.floor(Math.min(h*.86,cw*.94)); return ch.map(function(c,i){ text(c,x+cw*i+cw/2,y+h/2+2,px,cw-3,'#ffffff',900); return uv(x+cw*i,y,cw,h); }); }
function icon(kind,x,y,bg,fg,round){
  var c=x+64,m=y+64; if(round){ circ(c,m,62,fg); circ(c,m,56,bg); } else { box(x+4,y+4,120,120,fg); box(x+9,y+9,110,110,bg); }
  var L=function(p,w){ line(p.map(function(q){ return [c+q[0],m+q[1]]; }),fg,w||7); }, D=function(px,py,r){ circ(c+px,m+py,r,fg); }, B=function(px,py,w,h){ box(c+px,m+py,w,h,fg); };
  g.save(); g.translate(c,m); g.scale(.82,.82); g.translate(-c,-m);
  if(kind==='coffee'){ B(-24,-6,42,34); D(-3,27,21); L([[18,0],[32,2],[30,16],[16,19]],6); L([[-14,-20],[-8,-28],[-14,-38]],5); L([[6,-20],[12,-28],[6,-38]],5); }
  else if(kind==='bread'){ D(-18,-4,20); D(18,-4,20); D(0,-12,22); B(-30,-6,60,36); }
  else if(kind==='book'){ L([[0,-22],[-34,-30],[-34,24],[0,32],[34,24],[34,-30],[0,-22],[0,32]],6); }
  else if(kind==='shirt'){ L([[-12,-32],[-38,-16],[-28,0],[-20,-6],[-20,34],[20,34],[20,-6],[28,0],[38,-16],[12,-32],[0,-22],[-12,-32]],6); }
  else if(kind==='flower'){ for(var i=0;i<6;i++) D(Math.cos(i*PI/3)*20,Math.sin(i*PI/3)*20-10,13); circ(c,m-10,11,bg); L([[0,18],[0,40]],6); }
  else if(kind==='glasses'){ g.strokeStyle=fg; g.lineWidth=7; g.beginPath(); g.arc(c-21,m+4,16,0,2*PI); g.stroke(); g.beginPath(); g.arc(c+21,m+4,16,0,2*PI); g.stroke(); L([[-5,2],[5,2]],6); L([[-37,0],[-42,-18]],5); L([[37,0],[42,-18]],5); }
  else if(kind==='camera'){ B(-36,-16,72,46); B(-16,-28,30,14); circ(c,m+7,16,bg); D(0,7,9); }
  else if(kind==='scissors'){ L([[-22,-34],[16,20]],7); L([[22,-34],[-16,20]],7); g.strokeStyle=fg; g.lineWidth=7; g.beginPath(); g.arc(c-22,m+29,11,0,2*PI); g.stroke(); g.beginPath(); g.arc(c+22,m+29,11,0,2*PI); g.stroke(); }
  else if(kind==='beer'||kind==='mug'){ B(-24,-18,40,54); L([[18,-6],[32,-4],[32,18],[18,20]],7); if(kind==='beer'){ D(-18,-22,11); D(-2,-27,13); D(13,-21,10); } }
  else if(kind==='shoe'){ L([[-36,-18],[-36,22],[36,22],[36,12],[24,4],[2,0],[-12,-18],[-36,-18]],7); B(-36,22,14,12); }
  else if(kind==='hammer'){ L([[-24,32],[12,-8]],11); g.save(); g.translate(c+14,m-12); g.rotate(PI/4); box(-28,-12,56,22,fg); g.restore(); }
  else if(kind==='bag'){ B(-30,-10,60,46); g.strokeStyle=fg; g.lineWidth=6; g.beginPath(); g.arc(c,m-12,17,PI,2*PI); g.stroke(); }
  else if(kind==='leaf'){ g.fillStyle=fg; g.beginPath(); g.moveTo(c-28,m+26); g.quadraticCurveTo(c-36,m-30,c+32,m-34); g.quadraticCurveTo(c+34,m+28,c-28,m+26); g.fill(); line([[c-34,m+34],[c+14,m-14]],bg,5); }
  else if(kind==='pencil'){ L([[-26,28],[22,-20]],16); L([[28,-26],[31,-29]],16); g.fillStyle=fg; g.beginPath(); g.moveTo(c-36,m+38); g.lineTo(c-33,m+22); g.lineTo(c-20,m+35); g.fill(); }
  else if(kind==='needle'){ L([[-30,30],[30,-30]],6); L([[22,-24],[26,-28]],2); L([[24,-24],[36,-6],[8,4],[18,30],[-6,36]],4); }
  g.restore();
}
function poster(i,x,y){
  var W=128,H=160,c=x+64;
  var S=[['#e9e2d0','#c2452f','#22242a','밤 시장','12.28 — 벽돌마당'],['#22304f','#f2c14e','#f4efe2','골목 음악회','고가 아래 토요일'],['#e86a43','#fff4dc','#1d1d1f','구두 장날','수선·맞춤 상담'],['#2f6d62','#f6cfc4','#ffffff','사진전','굴뚝의 오후'],['#f2c14e','#1d1d1f','#1d1d1f','벼룩 장터','일요일 열한시'],['#f4f1ea','#4a4fa8','#22242a','연극','열차 지나간 뒤']][i];
  box(x,y,W,H,S[0]);
  if(i%3===0){ circ(c,y+62,36,S[1]); box(x+14,y+62,100,8,S[0]); box(x+14,y+78,100,5,S[0]); }
  else if(i%3===1){ for(var k=0;k<5;k++) box(x+18+k*20,y+90-[30,56,42,68,24][k],14,[30,56,42,68,24][k],S[1]); }
  else { g.fillStyle=S[1]; g.beginPath(); g.moveTo(x+12,y+96); g.lineTo(c-10,y+24); g.lineTo(c+22,y+70); g.lineTo(x+96,y+46); g.lineTo(x+118,y+96); g.fill(); }
  text(S[3],c,y+118,28,112,S[2],900); text(S[4],c,y+145,13,112,S[2],500);
}
function chalk(i,x,y){ var T=[['오늘의 커피','핸드드립','따뜻해요'],['갓 구운 빵','하루 두 번','버터 향'],['어서 오세요','새로 들어온','물건 있어요'],['손수 만듭니다','맞춤·수선','구경 환영']][i]; box(x,y,128,160,'#24302b'); g.strokeStyle='#a87a48'; g.lineWidth=10; g.strokeRect(x+5,y+5,118,150); text(T[0],x+64,y+44,22,104,'#f6e7a8',700); line([[x+28,y+64],[x+100,y+62]],'#c9d8d0',2); text(T[1],x+64,y+92,19,104,'#eef3ee',500); text(T[2],x+64,y+122,19,104,'#f2b6a0',500); }
SS.warmAtlas=function(){ if(!done) atlas(); };   /* 로딩 화면 동안 미리 그려 둔다 */
function atlas(){
  var t0=performance.now(); cv=document.createElement('canvas'); cv.width=cv.height=AW; g=cv.getContext('2d'); var R=SS.rng('seongsu-atlas'), i=0, k;
  /* 1) 가게 이름 80칸 408×64 (y 0‥1024) */
  var last=-1;
  for(k in NAMES) NAMES[k].forEach(function(nm){ var x=(i%5)*408, y=Math.floor(i/5)*64; i++; if(FSTEEL[nm]) UV.shop[nm]={st:'fac',ch:slots(nm,x,y,408,64)}; else { var s=R.i(0,STYLE.length-1); if(s===last) s=(s+1+R.i(0,5))%STYLE.length; last=s; shopCell(nm,STYLE[s],x,y,R); UV.shop[nm]={st:STYLE[s],uv:uv(x,y,408,64)}; } });
  /* 2) 옛 공장 페인트 간판: 바랜 칠(구멍이 나 벽이 비친다) (y 1024‥1088) */
  OLD.forEach(function(nm,j){ var x=j*341, y=1024, q; box(x,y,340,64,['#ded6c2','#d9d3c4','#cfd6d2'][j%3]); box(x+6,y+6,328,3,'#6e3a2e'); box(x+6,y+55,328,3,'#6e3a2e'); text(nm,x+170,y+34,42,306,['#5a2a22','#24384a','#33463a'][j%3],900);
    for(q=0;q<230;q++){ var rr=R.r(.6,2.6); g.clearRect(x+R.r(0,338-rr*3),y+R.r(0,62),rr*R.r(1,3),rr); } UV.old[nm]={uv:uv(x,y,340,64),ch:null}; });
  /* 3) 아이콘 16칸 128 (y 1088‥1216) */
  var PAL=[['#f4efe2','#3a2a22'],['#1f4a3a','#f2d58e'],['#c2452f','#fdf2e0'],['#22304f','#f6cfc4'],['#e2ab33','#241f1c'],['#1b1c1e','#f6f4ee']];
  ICONS.forEach(function(n,j){ var p=PAL[j%PAL.length]; icon(n,j*128,1088,p[0],p[1],j%3!==1); UV.icon[n]={uv:uv(j*128,1088,128,128),round:j%3!==1,rim:parseInt(p[1].slice(1),16)}; });
  /* 4) 세로 간판 20칸 102×300 (y 1216‥1516) */
  VERT.forEach(function(s,j){ var x=j*102, y=1216, p=[['#f4f1e8','#25262a'],['#25262a','#f4f1e8'],['#8d3b2c','#fbeed2'],['#22403a','#eee3bd'],['#2d4a7a','#ffffff']][j%5], n=s.length, step=Math.min(66,276/n), px=Math.min(60,step*.92); box(x+1,y,100,300,p[0]); g.strokeStyle=p[1]; g.lineWidth=3; g.strokeRect(x+9,y+8,84,284);
    for(var q=0;q<n;q++) text(s[q],x+51,y+150+(q-(n-1)/2)*step,px,78,p[1],800); UV.vert[j]=uv(x+1,y,100,300); });
  /* 5) 타워·아파트·역 이름 18칸 341×64 (y 1516‥1708), 낱글자 아닌 통글자 흰색 */
  TOWERN.concat(APTN,['붉은벽돌역']).forEach(function(s,j){ var x=(j%6)*341, y=1516+Math.floor(j/6)*64; if(s==='붉은벽돌역'){ box(x,y,340,64,'#f4f1ea'); box(x,y+52,340,12,'#9c4a34'); circ(x+34,y+27,18,'#3f7a4a'); text('2',x+34,y+29,24,30,'#ffffff',900); text(s,x+190,y+29,40,260,'#1f2126',900); } else text(s,x+170,y+34,44,330,'#ffffff',800); UV.name[s]=uv(x,y,340,64); });
  /* 6) 교각 포스터 6 · 칠판 4 · 동 번호 (y 1708‥1868) */
  for(i=0;i<6;i++){ poster(i,i*128,1708); UV.poster[i]=uv(i*128,1708,128,160); }
  for(i=0;i<4;i++){ chalk(i,768+i*128,1708); UV.chalk[i]=uv(768+i*128,1708,128,160); }
  for(i=0;i<5;i++){ var dx=1280+(i%3)*256, dy=1708+Math.floor(i/3)*80; text((101+i)+'동',dx+128,dy+42,62,240,'#ffffff',900); UV.dong[i]=uv(dx,dy,256,80); }
  /* 7) 도로명판 256×48 (y 1868‥1964) */
  PLATES.forEach(function(s,j){ var x=(j%8)*256, y=1868+Math.floor(j/8)*48; box(x,y,256,48,'#1f4f9e'); g.strokeStyle='#ffffff'; g.lineWidth=2; g.strokeRect(x+4,y+4,248,40); text(s,x+128,y+22,27,230,'#ffffff',800); text(j?'성수동 '+j+'길':'성수동 큰길',x+128,y+39,9,230,'#cfe0ff',500); UV.plate[j]=uv(x,y,256,48); });
  /* 8) 그래픽 벽 글자 4칸 512×84 (y 1964‥2048) */
  GTEXT.forEach(function(s,j){ text(s,j*512+256,1964+44,58,500,'#ffffff',900); UV.gtext[j]=uv(j*512,1964,512,84); });
  var tx=SS.setAtlas(cv), mt=SS.mats(), m=mt.t; m.alphaTest=.45; m.needsUpdate=true; m.emissiveIntensity=.55*mt.w.emissiveIntensity/.85;   /* setAtlas 는 0 으로 두므로 지금 밤 정도를 다시 맞춘다 */ done=true; SS.signAtlas={canvas:cv,tex:tx,ms:Math.round(performance.now()-t0)};
}

/* ───────── 붙이기 도구 ───────── */
/* 길 쪽(−z)을 보는 글자 판: 가운데 x, 아래 y. 앞에서 볼 때 왼쪽이 +x */
function face(B,x,y,w,h,z,u,col){ B.quad('t',col==null?0xffffff:col,[x+w/2,y,z],[x-w/2,y,z],[x-w/2,y+h,z],[x+w/2,y+h,z],u); }
/* 옆을 보는 글자 판(x=상수). dir=+1: +x 를 봄. z0 벽 쪽, z1 바깥 쪽(z1<z0) */
function side(B,x,y,h,z0,z1,u,dir,col){ var a=dir>0?z0:z1, b=dir>0?z1:z0; B.quad('t',col==null?0xffffff:col,[x,y,a],[x,y,b],[x,y+h,b],[x,y+h,a],u); }
/* 낱글자를 벌려 세운다. 돌려주는 값 = 전체 너비 */
function letters(B,chs,x,y,h,span,z,col,cellW){ var n=chs.length, asp=cellW||1, w=h*asp, step=n>1?Math.min(h*1.9,(span-w)/(n-1)):0; chs.forEach(function(u,i){ face(B,x+((n-1)/2-i)*step,y,w,h,z,u,col); }); return step*(n-1)+w; }
function slotAsp(nm){ var n=Array.from(nm.replace(/ /g,'')).length; return Math.min(64,Math.floor(408/n))/64; }
function shopKey(o){ var L=SS.shops||[], i; for(i=0;i<L.length;i++) if(L[i].lot===o.id) return L[i].key||'cafe'; return null; }
var KEYICON={cafe:'coffee',bakery:'bread',book:'book',clothes:'shirt',flower:'flower',optic:'glasses',photo:'camera',salon:'scissors',pub:'beer'};
function iconFor(o,R){ var k=shopKey(o); if(k&&KEYICON[k]) return KEYICON[k]; var nm=signs[o.id]&&signs[o.id].name||''; if(/구두|뒷굽|무두/.test(nm)) return 'shoe'; if(o.use==='cafe') return R.pick(['coffee','coffee','mug','leaf']); if(o.use==='shop') return R.pick(['bag','leaf','bag','shirt']); if(o.use==='craft') return R.pick(['hammer','needle','shoe']); return 'pencil'; }

/* ───────── 벽돌 필지 ───────── */
var BOARD={wood:['m',0x5a3a22],steel:['k',0x1b1c1e],light:['e',0xffe2b0],green:['m',0x163528],mustard:['m',0x2a2a2e],navy:['m',0x17213a]};
function brick(o,B,near){
  var S=signs[o.id]; if(!S||!near) return; var R=SS.rng('sg'+o.id), C=UV.shop[S.name], w=o.w, key=shopKey(o);
  B.lot(o); B.stage('02_panels');
  var h=o.lod===0?.58:.52, bw=Math.min(h*6.375,w-2.2), bh=bw/6.375, y=K.F1-.72+(.58-bh)/2, ux=R.r(-1,1)*Math.max(0,(w-2.4-bw)/2)*.7;
  var pale=SS.brickSpec&&SS.brickSpec[o.id]&&/white|conc/.test(SS.brickSpec[o.id].st);   /* 밝은 벽에는 낱글자를 어둡게 */
  if(C.st==='fac'){ B.stage('05_lettering'); letters(B,C.ch,ux,y,bh,bw,-.09,pale?0x2a2b30:0xfff6e4,slotAsp(S.name)); B.stage('01_frames'); B.box('k',0x222326,ux,y-.05,-.035,bw*.9,.045,.05); }
  else { var bd=BOARD[C.st];
    if(bd){ B.stage('01_frames'); var rim=C.st==='light'?.06:.045; B.box(bd[0],bd[1],ux,y-rim,-.028,bw+rim*2,bh+rim*2,.056,{bot:1});
      if(C.st==='wood'||C.st==='green'){ /* 위에 굽은 목 조명 두셋 */ var n=bw>3?3:2; for(var i=0;i<n;i++){ var lx=ux+(i/(n-1)-.5)*bw*.72; B.box('k',0x202124,lx,y+bh+.12,-.16,.03,.03,.32); B.box('k',0x202124,lx,y+bh+.06,-.31,.14,.08,.12); B.box('e',0xffd9a0,lx,y+bh+.045,-.31,.1,.015,.09,{bot:1}); } }
      B.stage('02_panels'); face(B,ux,y,bw,bh,-.078,C.uv); }
    else { B.stage('05_lettering'); face(B,ux,y,bw,bh,-.085,C.uv,pale?0x66605c:0xffffff); B.stage('01_frames'); B.box('k',0x2b2c2f,ux,y+.06,-.035,bw*.86,.035,.05); B.box('k',0x2b2c2f,ux,y+bh-.12,-.035,bw*.86,.035,.05); } }
  /* 2층 끝 칸(+x = 화면 왼쪽, 벽돌 담당이 비워 둔 자리): 매단 간판 또는 사무실 세로 간판 */
  var px=w/2-.34, vert=!key&&o.fl>=3&&(o.use==='office'?R()<.85:R()<(o.street==='main'?.2:.12));
  if(vert){ var vi=o.use==='craft'?R.pick([6,7,12,13,14]):o.use==='office'?R.pick([0,1,2,3,4,9,10,18,19]):R.pick([5,6,7,8,11,15,16,17]), vh=1.56, vy=3.55;
    B.stage('04_projecting'); B.box('k',0x3a3c40,px,vy-.04,-.45,.07,vh+.08,.58,{bot:1}); side(B,px+.04,vy,vh,-.18,-.72,UV.vert[vi],1); side(B,px-.04,vy,vh,-.18,-.72,UV.vert[vi],-1); B.box('k',0x222326,px,vy+.2,-.09,.04,.05,.18); B.box('k',0x222326,px,vy+vh-.25,-.09,.04,.05,.18); }
  else if(key||R()<(o.street==='main'?.8:.55)){ var ic=UV.icon[iconFor(o,R)], py=3.02+R.r(0,.3), sz=R.r(.6,.7);
    B.stage('04_projecting'); B.box('k',0x1e1f22,px,py+sz+.1,-.45,.04,.04,.9,{bot:1}); B.box('k',0x1e1f22,px,py+sz+.1,-.015,.09,.18,.03,{bot:1}); B.tube('k',0x1e1f22,[[px,py+sz+.45,-.01],[px,py+sz+.14,-.55]],.014,3);
    B.box('k',0x1e1f22,px,py+sz,-.45,.02,.1,.02);
    side(B,px+.022,py,sz,-.45+sz/2,-.45-sz/2,ic.uv,1); side(B,px-.022,py,sz,-.45+sz/2,-.45-sz/2,ic.uv,-1);
    if(!ic.round){ B.box('k',ic.rim,px,py-.02,-.45,.03,.02,sz+.04,{bot:1}); } }
  /* 보도 입간판: 끝 기둥 앞(벽돌 담당의 문 옆 소품과 겹치지 않는 자리), 벽에서 0.6m 안 */
  if((o.use==='cafe'||o.use==='shop'||o.use==='craft')&&(key||R()<(o.street==='main'?.45:.22))){
    var ci=key==='bakery'?1:o.use==='cafe'?(R()<.75?0:1):o.use==='craft'?3:2;
    B.stage('06_street'); aframe(B,(R()<.5?1:-1)*(w/2-.34),UV.chalk[ci]); }
  /* 창가 네온: 1층 개구부(벽돌 담당과 같은 칸 나눔) 안, 유리 앞 */
  if(o.use==='cafe'&&R()<(o.street==='main'?.6:.3)){ var st=SS.brickSpec&&SS.brickSpec[o.id]&&SS.brickSpec[o.id].st, a=-w/2+(st==='conc'?.6:.36), pier=st==='arch'?.55:st==='conc'?.5:.28, n=Math.max(2,Math.round(-2*a/(st==='arch'?2.5:3.2))), s=(-2*a-pier*(n-1))/n;
    neon(B,a+R.i(0,n-1)*(s+pier)+s/2,1.55,R); }
}
/* A 자 칠판(앞뒤로 벌어진 두 판, 벽에서 0.55m 안) */
function aframe(B,x,u){ var w=.5, h=.66, zf=-.6, zm=-.47, zb=-.34, y=.1;
  B.quad('t',0xffffff,[x+w/2,y,zf],[x-w/2,y,zf],[x-w/2,y+h,zm-.015],[x+w/2,y+h,zm-.015],u);
  B.quad('m',0x6e4c2e,[x-w/2,y,zb],[x+w/2,y,zb],[x+w/2,y+h,zm+.015],[x-w/2,y+h,zm+.015]);
  [-1,1].forEach(function(s){ var px=x+s*(w/2+.01); B.tube('m',0x8a6138,[[px,0,zf-.02],[px,y+h+.03,zm]],.018,3); B.tube('m',0x8a6138,[[px,0,zb+.02],[px,y+h+.03,zm]],.018,3); }); }
/* 네온 관: 컵·번개·하트 가운데 하나 */
function neon(B,x,y,R){ B.stage('02_panels'); var k=R.i(0,2), c=R.pick([0xff6fa8,0x67e0ff,0xffc14d,0x9dff8a]), P;
  function path(p){ B.tube('e',c,p.map(function(q){ return [x-q[0],y+q[1],.08]; }),.016,3); }
  if(k===0){ path([[-.28,.3],[-.24,.02],[-.14,-.06],[.14,-.06],[.24,.02],[.28,.3],[-.28,.3]]); path([[.26,.22],[.4,.2],[.38,.08],[.23,.07]]); path([[-.1,.38],[-.04,.46],[-.1,.56]]); path([[.1,.38],[.16,.46],[.1,.56]]); }
  else if(k===1){ P=[]; for(var i=0;i<=16;i++){ var t=i/16*2*PI; P.push([.022*16*Math.pow(Math.sin(t),3),.022*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))+.2]); } path(P); }
  else { path([[-.42,.1],[-.28,.3],[-.14,.1],[0,.3],[.14,.1],[.28,.3],[.42,.1]]); path([[-.42,-.04],[.42,-.04]]); }
}

/* ───────── 공장 ───────── */
var SKINLIGHT={white:1,conc:1};
function factory(o,B,near){
  var S=signs[o.id], R=SS.rng('sg'+o.id), w=o.w; B.lot(o);
  if(o.graphic){ graphic(o,B,near); return; }
  var y=o.h-.95, h=.72, yd=SS.factoryYard?SS.factoryYard(o):0, dark=!yd&&SKINLIGHT[o.skin], z=yd?0:-.09;
  B.stage('05_lettering');
  if(S.use==='cafe'){ var C=UV.shop[S.name], span=Math.min(w*.6,C.ch.length*1.7); letters(B,C.ch,0,y,h,span,z,dark?0x26272b:0xfff2da,slotAsp(S.name));
    if(near&&!yd){ B.stage('01_frames'); B.box('k',dark?0x55575c:0x26272a,0,y-.02,-.045,span+.5,.035,.09,{bot:1}); [-1,1].forEach(function(s){ B.box('k',0x2a2b2e,s*(span/2+.15),y-.02,-.035,.05,h,.07); }); } }
  else { var O=UV.old[S.name]; face(B,0,y,Math.min(w*.6,h*5.3),h,z,O.uv); }
}
/* 그래픽 벽 4곳: 큰 도형은 정점 색, 글자만 아틀라스 */
var GR=0, GID={};
SS.lots.filter(function(o){ return o.graphic; }).sort(function(a,b){ return a.z-b.z||a.x-b.x; }).forEach(function(o){ GID[o.id]=GR++; });
function graphic(o,B,near){
  var k=GID[o.id]%4, W=o.w-4, y0=1.2, y1=o.h-.6, H=y1-y0, Z=-.05, hw=W/2, i;
  B.stage('03_feature_walls');
  /* u: 앞에서 본 왼→오(0‥W). x=hw−u */
  function rect(col,u,v,a,b,d){ var z=Z-(d||0)*.022; B.quad('m',col,[hw-u,y0+v,z],[hw-u-a,y0+v,z],[hw-u-a,y0+v+b,z],[hw-u,y0+v+b,z]); }
  function tri(col,a,b,c,d){ var z=Z-(d||0)*.022, P=function(p){ return [hw-p[0],y0+p[1],z]; }; B.tri('m',col,P(a),P(b),P(c)); }
  function disc(col,u,v,r,d,n){ n=n||(near?28:10); for(var s=0;s<n;s++){ var a=s/n*2*PI,b=(s+1)/n*2*PI; tri(col,[u,v],[u+Math.cos(a)*r,v+Math.sin(a)*r],[u+Math.cos(b)*r,v+Math.sin(b)*r],d); } }
  function words(u,cy,h,col,d){ var w=Math.min(h*512/84,W*.64); h=w*84/512; face(B,hw-u,y0+cy-h/2,w,h,Z-(d||3)*.022-.004,UV.gtext[k],col); }
  if(k===0){ /* 보라→주황 그라데이션 + 노란 해와 물결 */
    var n=near?14:5; for(i=0;i<n;i++) rect(SS.mix(0xf07a3a,0x5b3a9e,i/(n-1)),0,H*i/n,W,H/n+.002);
    disc(0xffd23f,W*.2,H*.6,Math.min(H*.33,3),1);
    if(near) for(i=0;i<12;i++){ var a=W/12*i; tri(0xfff0d8,[a,H*.06],[a+W/24,H*.2],[a+W/12,H*.06],2); }
    words(W*.63,H*.55,H*.42,0xffffff); }
  else if(k===1){ /* 흰 바탕 · 검은 큰 글씨 · 색 막대 */
    rect(0xf4f1e8,0,0,W,H);
    var bars=[[0xe23b2e,.0,.09],[0x1f55c4,.1,.05],[0xf2b705,.16,.025],[0x1b1b1d,.8,.012],[0x1b1b1d,.825,.03],[0x1b1b1d,.87,.012],[0x1b1b1d,.895,.055],[0xe23b2e,.97,.03]];
    bars.forEach(function(q){ rect(q[0],W*q[1],0,W*q[2],H,1); });
    words(W*.48,H*.6,H*.5,0x17171a); rect(0x1b1b1d,W*.22,H*.2,W*.52,H*.06,1); if(near) for(i=0;i<9;i++) disc([0xe23b2e,0x1f55c4,0xf2b705][i%3],W*(.24+i*.06),H*.1,H*.035,1,12); }
  else if(k===2){ /* 청록 바탕 + 산 모양 큰 세모 + 달 */
    rect(0x14505a,0,0,W,H);
    tri(0xf0795f,[W*.02,0],[W*.36,0],[W*.19,H*.72],1); tri(0xf6b09c,[W*.24,0],[W*.54,0],[W*.39,H*.5],2); tri(0xe4533f,[W*.68,0],[W*.99,0],[W*.85,H*.8],1); tri(0x0d353d,[W*.55,0],[W*.8,0],[W*.675,H*.42],2);
    disc(0xf7e7bd,W*.93,H*.78,H*.13,1);
    if(near) for(i=0;i<14;i++) rect(0xf7e7bd,W*(.04+i*.066),H*(.82+((i*7)%3)*.04),H*.035,H*.035,1);
    words(W*.53,H*.68,H*.34,0xfdf1d2,4); }
  else { /* 노랑 바탕 + 검은 사선띠 + 바둑무늬 + 동심원 */
    rect(0xf2c318,0,0,W,H);
    var sw=Math.min(.8,H*.16); if(near) for(i=0;i<Math.floor(W*.18/sw/2)+3;i++){ var u=i*sw*2; tri(0x1b1b1d,[u,0],[u+sw,0],[u+sw+H*.5,H],1); tri(0x1b1b1d,[u,0],[u+sw+H*.5,H],[u+H*.5,H],1); }
    var cs=H/6; if(near) for(i=0;i<6;i++) for(var j=0;j<6;j++) if((i+j)%2===0) rect(0x1b1b1d,W-cs*6+i*cs,j*cs,cs,cs,1);
    var cx=W*.52; rect(0x1b1b1d,W*.24,H*.2,W*.52,H*.52,2); words(cx,H*.46,H*.36,0xfff3c4,4);
    disc(0xe4533f,W*.79,H*.5,Math.min(H*.3,2.6),3); disc(0xf4f1e8,W*.79,H*.5,Math.min(H*.2,1.7),4); disc(0x1b1b1d,W*.79,H*.5,Math.min(H*.1,.85),5); }
  /* 테두리와 레일 조명 */
  if(near){ B.stage('01_frames'); var ry=y1+.3; B.box('k',0x222326,0,ry,-.42,W,.05,.05,{bot:1});
    var n2=Math.max(4,Math.round(W/4.5)); for(i=0;i<n2;i++){ var x=(i+.5)/n2*W-hw; B.box('k',0x222326,x,ry,-.21,.04,.04,.42,{bot:1}); B.box('k',0x2a2b2e,x,ry-.16,-.45,.16,.16,.2,{bot:1}); B.quad('e',0xffe6b8,[x-.06,ry-.165,-.5],[x+.06,ry-.165,-.5],[x+.06,ry-.165,-.4],[x-.06,ry-.165,-.4]); }
    B.box('k',0x2a2b2e,0,y0-.07,-.045,W+.14,.07,.05,{bot:1}); B.box('k',0x2a2b2e,0,y1,-.045,W+.14,.07,.05,{bot:1}); [-1,1].forEach(function(s){ B.box('k',0x2a2b2e,s*(hw+.035),y0,-.045,.07,H,.05); }); }
}

/* ───────── 타워·아파트 ───────── */
var TN={}; (function(){ var t=0,a=0; SS.lots.forEach(function(o){ if(o.kind==='tower') TN[o.id]={s:TOWERN[t++%TOWERN.length]}; else if(o.kind==='apt'){ TN[o.id]={s:APTN[a%APTN.length],n:a%5}; a++; } }); })();
function tower(o,B,near){
  var t=TN[o.id]; B.lot(o); B.stage('08_towers');
  var h=1.9, bw=Math.min(h*341/64,o.w-2); h=bw*64/341; var y=o.h-3.3+(1.9-h)/2;
  if(o.kind==='tower'){ B.box('k',o.style%2?0x1d2733:0x25262a,0,y-.12,-.1,bw+.5,h+.24,.16,{bot:1}); face(B,0,y,bw,h,-.205,UV.name[t.s],o.style%2?0xffffff:0xffe9c2); if(near){ B.box('e',0xffdca0,0,y-.2,-.19,bw+.5,.05,.03,{bot:1}); } }
  else { B.box('m',0x8a3f30,0,y-.12,-.62,bw+.5,h+.24,.12,{bot:1}); face(B,0,y,bw,h,-.705,UV.name[t.s]);   /* 코어·발코니(−0.56) 앞 */ if(near){ var dw=3.2, dh=1.0, dy=o.h-6.4, du=UV.dong[t.n];
      B.box('m',0x8a3f30,o.w/2-2.4,dy-.08,-.6,dw+.2,dh+.16,.08,{bot:1}); face(B,o.w/2-2.4,dy,dw,dh,-.665,du);
      [-1,1].forEach(function(s){ var x=s*(o.w/2+.1), z=o.d/2; B.box('m',0x8a3f30,s*(o.w/2+.04),dy-.08,z,.08,dh+.16,dw+.2,{bot:1}); side(B,x,dy,dh,s>0?z+dw/2:z+dw/2,z-dw/2,du,s); }); } }
}

/* ───────── 고가·거리 (세계 좌표) ───────── */
function pierUnit(u,B,near){
  if(!near) return; var x=u.x, z=u.z, R=SS.rng('pier'+Math.round(x)+'_'+Math.round(z)); B.at(0,0,0,0); B.stage('07_rail_murals');
  /* 교각 기둥: 1.05×0.82, 밑받침 0.5 위. 큰길 양옆 기둥은 아래에 충돌 표시 띠가 있어 포스터만 위에 */
  var y0=K.Y, hx=1.05/2+.022, hz=.82/2+.022, mark=Math.abs(x-K.CX)<6;
  /* 벽화 띠: 색 세모와 띠 (네 면) */
  var COL=[[0xe4533f,0xf2c318,0x2f6d8c],[0x3f7a4a,0xf4efe2,0xe86a43],[0x5b3a9e,0xf6b09c,0xffd23f],[0x22304f,0x6fc3c9,0xf0795f]][R.i(0,3)];
  [[0,-1,hx-.04,hz],[0,1,hx-.04,hz],[1,0,hx,hz-.04],[-1,0,hx,hz-.04]].forEach(function(f,fi){
    var ax=f[0], az=f[1], half=ax?f[3]:f[2], off=ax?f[2]:f[3];
    function P(s,v,e){ return ax?[x+ax*(off+(e||0)),y0+v,z-ax*s]:[x+az*s,y0+v,z+az*(off+(e||0))]; }
    function q(c,s0,s1,v0,v1,e){ B.quad('m',c,P(s0,v0,e),P(s1,v0,e),P(s1,v1,e),P(s0,v1,e)); }
    if(!mark){ q(COL[0],-half,half,.55,1.3); for(var i=0;i<3;i++){ var a=-half+i*half*2/3, b=a+half*2/3; B.tri('m',COL[1],P(a,1.3,.008),P(b,1.3,.008),P((a+b)/2,1.3+R.r(.3,.65),.008)); } q(COL[2],-half,half,.8,.96,.012); }
    var pw=Math.min(half*2-.1,.84), ph=pw*1.25, k=R.i(0,5), v0=mark?2.3:2.05+R.r(0,.12);
    B.quad('t',0xffffff,P(-pw/2,v0,.015),P(pw/2,v0,.015),P(pw/2,v0+ph,.015),P(-pw/2,v0+ph,.015),UV.poster[(k+fi)%6]);
    if(mark) q(COL[1],-half,half,v0+ph+.15,v0+ph+.45); else q(COL[0],-half,half,3.55,3.75); });
}
/* 역 이름 간판·큰길 위 보 간판: 고가 담당이 카메라를 가리는 상판 토막을 숨길 때 함께 숨도록 자기 묶음으로 만든다 */
var SG=[];
function banner(B,x,y,w,z,f){ var h=w*64/340; B.box('k',0x2a2b2e,x,y-.07,z-f*.035,w+.16,h+.14,.05,{bot:1});
  var a=f<0?x+w/2:x-w/2, b=f<0?x-w/2:x+w/2; B.quad('t',0xffffff,[a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],UV.name['붉은벽돌역']); }
function viaductSign(u){ if(!SS.root||(u.g&&u.g.parent===SS.root)) return; var B=new SS.Builder(), top=K.Y+K.RAIL.deck, pf=top+.78; B.at(0,0,0,0); B.stage('07_rail_murals');
  [-1,1].forEach(function(f){ if(u.t==='station'){ var st=SS.station; if(st) banner(B,u.x,pf+.35,6,K.RAIL.z+f*(st.z[1]-K.RAIL.z+.07),f); }
    else banner(B,u.x,top-K.RAIL.th+.17,4.9,K.RAIL.z+f*4.6,f); });
  u.g=SS.toGroup(B,'ss_vsign'); u.g.children.forEach(function(m){ m.updateMatrixWorld(true); }); SS.root.add(u.g); if(SG.indexOf(u)<0) SG.push(u); }
/* 그 자리를 덮는 상판 토막(ss_viaduct)이 숨으면 간판도 숨긴다 */
function hidden(x){ var L=SS.root.children, i, j; for(i=0;i<L.length;i++){ var g=L[i]; if(g.name!=='ss_viaduct'||g.visible||!g.children.length) continue;
    var x0=1e9, x1=-1e9; for(j=0;j<g.children.length;j++){ var q=g.children[j].geometry; if(!q.boundingBox) q.computeBoundingBox(); x0=Math.min(x0,q.boundingBox.min.x); x1=Math.max(x1,q.boundingBox.max.x); } if(x>x0&&x<x1) return true; } return false; }
function plate(u,B,near){
  if(!near) return; B.at(0,0,0,0); B.stage('06_street'); var x=u.x, z=u.z, s=u.s, pw=1.15, ph=pw*48/256, y=K.Y+K.CURB+2.45;
  B.cyl('k',0x55595f,x,K.Y,z,.035,y+ph-K.Y+.06,.035,6);
  /* 큰길 쪽으로 뻗은 골목 이름(남북에서 읽힌다) */
  var cx=x-s*(pw/2+.04);
  [-1,1].forEach(function(f){ var zz=z+f*.022, a=f<0?cx+pw/2:cx-pw/2, b=f<0?cx-pw/2:cx+pw/2; B.quad('t',0xffffff,[a,y,zz],[b,y,zz],[b,y+ph,zz],[a,y+ph,zz],UV.plate[u.i+1]); });
  /* 큰길 이름(길을 건너는 쪽에서 읽힌다) */
  var y2=y-ph-.05;
  [-1,1].forEach(function(f){ var xx=x+f*.04, a=z+f*pw*.45, b=z-f*pw*.45; B.quad('t',0xffffff,[xx,y2,a],[xx,y2,b],[xx,y2+ph*.9,b],[xx,y2+ph*.9,a],UV.plate[0]); });
}

/* ───────── 등록 ───────── */
var units=SS.lots.filter(function(o){ return o.kind!=='brick'||signs[o.id]; }).map(function(o){ return {x:o.x,z:o.z,o:o}; });
SS.alleys.forEach(function(a,i){ if(a[1]>10) return; [-1,1].forEach(function(s){ units.push({t:'plate',x:K.CX+s*(K.LINE-.3),z:a[0]+(s<0?-1:1)*(a[1]/2+.45),s:s,i:i}); }); });
(SS.piers||[]).forEach(function(x){ [-1,1].forEach(function(s){ units.push({t:'pier',x:x,z:K.RAIL.z+s*4.6}); }); });
if(SS.station) [-13,13].forEach(function(d){ units.push({t:'station',x:K.RAIL.stop+d,z:K.RAIL.z}); });
if(SS.piers) units.push({t:'girder',x:K.CX,z:K.RAIL.z});
SS.module('signage',{ units:units,
  build:function(u,B,near){
    if(!done) atlas();
    if(u.o){ var o=u.o; if(o.kind==='brick') brick(o,B,near); else if(o.kind==='factory') factory(o,B,near); else tower(o,B,near); }
    else if(u.t==='pier') pierUnit(u,B,near);
    else if(u.t==='station'||u.t==='girder') viaductSign(u);
    else plate(u,B,near);
    B.off=false; },
  update:function(dt,ctx){ for(var i=0;i<SG.length;i++){ var u=SG[i]; u.g.visible=Math.abs(ctx.P.px-u.x)<200&&Math.abs(ctx.P.pz-u.z)<200&&!hidden(u.x); } } });
})();
