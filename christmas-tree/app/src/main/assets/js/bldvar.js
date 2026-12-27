/* bldvar.js — 건물마다 이름·내부가 서로 다르게.
 *  BLDVAR.name(base,k)   : 중복 없는 특색 있는 상호(수식어 + 업종)를 만든다. 이미 쓴 이름은 절대 다시 쓰지 않는다.
 *  BLDVAR.room(d,th)     : 건물 id 로 시드한 방 변형(벽·바닥 색 계열 회전, 주민 이름, 소품 배치)을 돌려준다. */
(function(){
'use strict';
/* 문 방향 회전 허용 id 확장 — layout_net.js 의 LAYOUT.canRot(fm|fa|lux 만 true)에 OR 로 더한다.
 * 여기 id 가 신시가지 필지로 옮겨질 때 필지 법선(가장 가까운 도로 쪽)으로 입구가 향하도록 각 모듈이 LAYOUT.siteInfo[id].yaw 로 90° 회전한다. */
(function(){ var L=window.LAYOUT; if(!L||!L.canRot||L.rotRE) return; var base=L.canRot;
  L.rotRE=/^(nmstall\d+|nightmarket|nm_hall|booth\d+|yeosu_pocha\d+|tent\d+|home\d+|bakery|flower|post|pharmacy|cafe|store|stall\d+|crane|beachcafe|surfshop|boathouse|boat[12])$/;
  L.canRot=function(id){ return base(id)||L.rotRE.test(id||''); }; })();
var USED={}, PRE=['달빛','햇살','솔향','은하수','무지개','노을','새벽','이슬','봄바람','가을빛','은행나무','단풍','벚꽃','해바라기','민들레','라일락','코스모스','동백','소나무','대나무','버들','갯버들','샛별','북두','한결','푸른','초록','하늘','구름','바다','파도','갈매기','등대','나루','포구','돌담','기와','마루','사랑채','처마','툇마루','우물','장독','아궁이','굴뚝','오솔길','언덕','고개','다리','개울','샘물','달팽이','다람쥐','토끼','여우','고래','부엉이','제비','참새','반딧불','별똥','보름달','초승달','그믐','햇귀','여름밤','겨울눈','첫눈','함박눈','서리','안개','소나기','무지','꿈결','추억','행복','웃음','기쁨','설렘','두근','포근','따끈','말랑','보들','쫀득','바삭','촉촉','향긋','달콤','새콤','고소','구수','정든','오래된','새로운','작은','큰','아늑한','빛나는','반짝','소담','도란도란','오순도순','알콩달콩','아기자기','옹기종기','차곡차곡','하나둘','셋넷','오복','행운','대박','금빛','은빛','옥빛','진주','호박','산호','비취','자수정','수정','보석','별빛','햇빛','달무리','꽃구름','꽃잎','꽃담','꽃길','숲속','숲길','산책','나들이','소풍','여행','모험','탐험','발견','시작','처음','다시','언제나','늘','오늘','내일','어제','한낮','한밤','아침','저녁','초록숲','푸른숲','붉은','노란','분홍','보라','하양','검정','주황','연두','하늘색','바다색'];
var SUF=['','',''];
function hash(n){ var x=Math.sin(n*12.9898+78.233)*43758.5453; return x-Math.floor(x); }
function stem(b){ return String(b).replace(/\s+/g,' ').trim(); }
// base: '마을 편의점' 같은 기본 업종명. 앞의 지역 수식(마을·동네)은 떼고, 업종 핵심어만 남긴다.
function core(b){ var s=stem(b); var parts=s.split(' '); if(parts.length>1&&/^(마을|동네|우리|작은)$/.test(parts[0])) parts.shift(); // '카페 구름' 은 그대로(이미 특색)
  return parts.join(' '); }
function name(base,k){
  var c=core(base), i, tries=0, nm;
  // 1차: 기본 이름 자체(처음 한 곳)는 원래 이름 유지
  if(!USED[c]){ USED[c]=1; return c; }
  for(;tries<400;tries++){ var p=PRE[Math.floor(hash(k*7.31+tries*3.7+c.length)*PRE.length)]; nm=p+' '+c; if(!USED[nm]){ USED[nm]=1; return nm; } }
  // 2차: 수식어 두 개
  for(i=0;i<2000;i++){ var a=PRE[(k*13+i*7)%PRE.length], b2=PRE[(k*29+i*11+5)%PRE.length]; nm=a+b2+' '+c; if(!USED[nm]){ USED[nm]=1; return nm; } }
  nm=c+' '+(k+1)+'호점'; USED[nm]=1; return nm;
}
function reserve(n){ USED[stem(n)]=1; }

/* ── 방 변형 ── */
function rgb(c){ return [(c>>16)&255,(c>>8)&255,c&255]; }
function toHsl(c){ var a=rgb(c), r=a[0]/255,g=a[1]/255,b=a[2]/255, mx=Math.max(r,g,b), mn=Math.min(r,g,b), l=(mx+mn)/2, h=0, s=0; if(mx!==mn){ var d=mx-mn; s=l>.5?d/(2-mx-mn):d/(mx+mn); h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4; h/=6; } return [h,s,l]; }
function fromHsl(h,s,l){ h=((h%1)+1)%1; function f(p,q,t){ if(t<0)t+=1; if(t>1)t-=1; if(t<1/6) return p+(q-p)*6*t; if(t<1/2) return q; if(t<2/3) return p+(q-p)*(2/3-t)*6; return p; } var q=l<.5?l*(1+s):l+s-l*s, p=2*l-q, r=f(p,q,h+1/3), g=f(p,q,h), b=f(p,q,h-1/3); return (Math.round(r*255)<<16)|(Math.round(g*255)<<8)|Math.round(b*255); }
function shift(c,dh,ds,dl){ var a=toHsl(c); return fromHsl(a[0]+dh,Math.max(0,Math.min(1,a[1]+ds)),Math.max(0.08,Math.min(0.92,a[2]+dl))); }
var RES_N=['하나','다온','보라','새롬','가람','나래','도담','마루','소담','아라','이든','해솔','한별','누리','라온','므흣','사랑','여울','우주','초롱','푸름','하람','예솔','유나','로운','시온','재이','태오','지안','서우','윤슬','이솔','채움','꽃님','바다','구름','단비','봄이','별이','달이','해님','솔이','밤이','콩이','두리','보리','나비','모모','쿠키','밤톨'];
var LINES=[['어서 오세요! {n}에 오신 걸 환영해요.','우리 가게는 {n}만의 분위기가 자랑이에요.','오늘은 {n}의 단골 메뉴가 인기예요!'],['{n}에는 동네 사람들이 자주 와요.','여기 {n}의 이 자리가 제일 아늑해요.','천천히 구경하고 가세요~'],['{n}을(를) 찾아주셔서 고마워요.','사진 찍기 좋은 자리가 있어요.','{n}의 비밀 메뉴를 알려드릴까요?']];
function room(d,th){
  var h=function(i){ return hash(d.id.split('').reduce(function(a,ch){ return (a*31+ch.charCodeAt(0))%100003; },7)*0.37+i*1.7); };
  var dh=(h(1)-.5)*0.28, ds=(h(2)-.5)*0.2, dl=(h(3)-.5)*0.12, dh2=(h(4)-.5)*0.18;
  var out={ f:shift(th.f,dh2,ds,dl*0.8), w:shift(th.w,dh,ds,dl), b:shift(th.b,dh,ds,dl*0.8), r:shift(th.r,dh,ds,dl*0.6) };
  var who=(d.who||th.who||[]).map(function(w,i){ var nm=RES_N[Math.floor(h(10+i)*RES_N.length)], ln=LINES[Math.floor(h(20+i)*LINES.length)].map(function(t){ t=t.replace(/\{n\}/g,d.name); return window.JOSA?JOSA(t):t; }); return [nm+' '+(w[1]||''),w[1],w[2],ln.concat(w[3]||[]).slice(0,3),w[4],w[5]]; });
  out.who=who.map(function(w){ return [w[0],w[1],w[2],w[3]]; });
  // 소품: 3~4개를 건물마다 다르게 고른다(우측/좌측 벽·뒷벽)
  var kinds=['rug','shelf','plant','lamp','frames','banner','table','crate'], pick=[], i2, used={};
  for(i2=0;i2<4;i2++){ var k=Math.floor(h(40+i2)*kinds.length); if(used[k]) continue; used[k]=1; pick.push(kinds[k]); }
  var pal=[0xe8584a,0x4a8ae8,0xf0c040,0x6ac07a,0x8a6ac8,0xe88a3a,0x3ab0b0,0xd86aa8], A=pal[Math.floor(h(60)*pal.length)], B=pal[Math.floor(h(61)*pal.length)];
  out.deco=function(g,X){
    var side=h(70)>.5?1:-1;
    pick.forEach(function(kd,i){
      try{
        if(kd==='rug'){ X.bx(g,2.2,.02,1.3,A,side*0.2,.03,2.0); X.bx(g,2.0,.021,1.1,B,side*0.2,.031,2.0); }
        else if(kd==='shelf'){ X.bx(g,.5,1.5,.3,0x6a4a30,side*2.45,.75,3.35); for(var r=0;r<3;r++){ X.bx(g,.45,.28,.22,[A,B,0xf4e8d0][r%3],side*2.45,.3+r*.45,3.33); } }
        else if(kd==='plant'){ X.cy(g,.17,.13,.3,0xb8704a,-side*2.3,.15,.7); X.sp(g,.28,0x4a9a4a,-side*2.3,.55,.7,1,1.2,1); }
        else if(kd==='lamp'){ X.cy(g,.03,.03,1.4,0x3a3a3a,-side*2.4,.7,3.1); X.sp(g,.22,0xfff0c0,-side*2.4,1.5,3.1,1,.8,1); }
        else if(kd==='frames'){ for(var f=0;f<3;f++) X.bx(g,.5,.6,.04,[A,B,0xf4e8d0][f],-0.8+f*.8,2.0+(f%2)*.15,3.55); }
        else if(kd==='banner'){ X.bx(g,.6,1.3,.04,A,side*1.4,1.9,3.55); X.bx(g,.5,.2,.045,B,side*1.4,2.4,3.56); }
        else if(kd==='table'){ X.cy(g,.4,.4,.05,0x8a5a38,-side*2.0,.55,1.2); X.cy(g,.05,.05,.5,0x6a4a30,-side*2.0,.27,1.2); X.cy(g,.08,.08,.1,A,-side*2.0,.63,1.2); }
        else if(kd==='crate'){ X.bx(g,.5,.4,.5,0xb98a52,side*2.2,.2,.8); X.bx(g,.4,.35,.4,0xc89a62,side*2.2,.58,.8); }
      }catch(e){}
    });
  };
  return out;
}
window.KNOWN_WATER=function(x,z,m){ m=m||0; var B=[[-2,142,326,474],[143,212,52,128],[-300,300,452-m,472+m],[-300,300,738-m,764+m],[-300,300,896-m,922+m],[-300,300,596-m,626+m],[-300,300,804-m,842+m],[-300,300,958-m,974+m]]; for(var i=0;i<B.length;i++){ var q=B[i]; if(x>q[0]-m&&x<q[1]+m&&z>q[2]&&z<q[3]) return true; } return false; };
window.BLDVAR={name:name,room:room,reserve:reserve,core:core};
/* 마지막 안전망: 모든 모듈이 지어진 뒤 BLD_REG 에서 이름이 겹치는 항목(택시 목록·지도용)을 서로 다르게 바꾼다(luxury_ext 의 첫 update 에서 1회 호출) */
window.BLDVAR.fixDup=function(){ var seen={}, R=window.BLD_REG||[]; R.forEach(function(b,i){ var k=(b.name||'').replace(/\s+/g,''); if(!k) return; if(!seen[k]) seen[k]=1; else { b.name=name(b.name,i*3+7); seen[b.name.replace(/\s+/g,'')]=1; } }); };
window.BLDVAR.clearDoors=function(){ var C=window.T2&&T2.COL||window.COL; if(!C||!C._at) return; (window.BLD_REG||[]).forEach(function(b){ if(!b.door) return; C._at(b.door.x,b.door.z,0.45).forEach(function(s){ if(s.t===0&&s.r<1.2&&Math.hypot(s.x-b.x,s.z-b.z)>Math.max(b.hw||2,b.hd||2)*0.5) s.dead=true; }); }); };
var _n=0, _t=setInterval(function(){ _n++; if(window.__luxExt||_n>80){ clearInterval(_t); setTimeout(function(){ try{ window.BLDVAR.fixDup(); window.BLDVAR.clearDoors(); }catch(e){} },1200); } },250);
})();
