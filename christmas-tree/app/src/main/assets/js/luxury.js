/* luxury.js — 💎 명품·보석 상점가: 명품 의류·가방·시계·향수·구두·선글라스 + 반지·목걸이·귀걸이·진주·금은방·커플링
 *  (실제 브랜드 상호 + BRANDMARK(fashion.js) 마크: 벽 로고·매트·쇼핑백). 빈터를 찾아 건물(내부 포함)로 세운다 — fillmap 보다 먼저 실행해 자리를 차지한다. */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.T2.bld||!window.T2.bld.edit) return;
var T2=window.T2, PI=Math.PI, COL=T2.COL, BL=T2.bld, ED=BL.edit;
function busy(x,z,r){ if(window.LAYOUT&&LAYOUT.near(x,z,Math.max(0,r-2.6),Math.max(0,r-2.6))) return true; var R=window.WORLD_RESERVE||[], i; for(i=0;i<R.length;i++){ var q=R[i]; if(Math.hypot(x-q[0],z-q[1])<r+q[2]) return true; } var S=(window.RIDE&&RIDE.stops)||[]; for(i=0;i<S.length;i++) if(Math.hypot(x-S[i].x,z-S[i].z)<r+1.5) return true; var B=window.BLD_REG||[]; for(i=0;i<B.length;i++){ var b=B[i]; if(Math.abs(x-b.x)<r+b.hw+2.5&&Math.abs(z-b.z)<r+b.hd+2.5) return true; } return false; }
function clear(x,z,r){ if(busy(x,z,r)) return false; var g0=window.GH?GH(x,z):0, n=12; for(var i=0;i<n;i++){ var a=i/n*PI*2, px=x+Math.cos(a)*r, pz=z+Math.sin(a)*r; if(COL.inWater(px,pz)) return false; var q=COL.resolve(px,pz,.3); if(Math.abs(q[0]-px)+Math.abs(q[1]-pz)>.05) return false; if(window.GH&&Math.abs(GH(px,pz)-g0)>.35) return false; } if(COL.inWater(x,z)) return false; var q2=COL.resolve(x,z,.3); return Math.abs(q2[0]-x)+Math.abs(q2[1]-z)<=.05; }
// [이름, 이모지, 종류(L=명품/J=보석), 구역 x, z, 소개, 추가 체험]
var SHOPS=[
 ['샤넬','👗','L',-120,210,'파리풍 명품 의류 부티크','rest'],
 ['루이비통','👜','L',140,330,'장인이 만든 명품 핸드백','craft'],
 ['롤렉스','⌚','L',-60,520,'스위스풍 명품 시계 살롱','quiz'],
 ['디올 뷰티','🧴','L',60,560,'장미 향수 전문 하우스','rest'],
 ['크리스찬 루부탱','👠','L',200,640,'수제 명품 구두','craft'],
 ['레이밴 선글라스','🕶️','L',-200,430,'명품 선글라스 · 안경','quiz'],
 ['갤러리아 명품관','🛍️','L',-20,340,'모든 명품이 모인 백화점 명품관','watch'],
 ['티파니','💍','J',100,240,'반지 전문점','craft'],
 ['드비어스','💍','J',-170,300,'세상에 하나뿐인 약혼반지','craft'],
 ['판도라','💞','J',-90,600,'커플링 각인 · 맞춤 제작','craft'],
 ['반클리프 아펠','📿','J',20,460,'목걸이 · 펜던트 전문','quiz'],
 ['불가리','✨','J',180,420,'귀걸이 · 이어커프 전문','craft'],
 ['해리 윈스턴','💎','J',-140,700,'다이아몬드 · 보석 갤러리','watch'],
 ['미키모토','🦪','J',90,690,'진주 목걸이 · 귀걸이','quiz'],
 ['주대복(周大福)','🥇','J',-230,260,'금 · 은 · 돌반지 금은방','quiz'],
 ['에르메스 청담','👗','L',-8,640,'서울 청담동 명품 거리','rest'],
 ['까르띠에 청담','💍','J',10,660,'서울 청담동 보석 거리','craft']];
var BRANDC={'샤넬':[0xf4f4f0,0x1a1a1e],'루이비통':[0x8a5a36,0x3a2412],'롤렉스':[0x1f6a42,0x14301f],'디올 뷰티':[0xdcdee3,0x6a6e78],'크리스찬 루부탱':[0xc8303a,0x1c1c20],'레이밴':[0xece8e2,0xa01820],'갤러리아 명품관':[0xf2ead8,0x6a1a2a],'티파니':[0xbfeee9,0x4aa89e],'드비어스':[0x1c1c22,0xc9a640],'판도라':[0xf6efe8,0xc08a70],'반클리프 아펠':[0x15463c,0xc9a640],'불가리':[0x1a1a1e,0xd9b45a],'해리 윈스턴':[0x1a2c58,0xcfe8ff],'미키모토':[0xf6f2ee,0x9a8a9a],'주대복(周大福)':[0xa21e18,0xf2c040],'에르메스 청담':[0xf28a2e,0x7a3a10],'까르띠에 청담':[0xa01c2c,0xc9a640]};

/* 종류별 실내 소품: X.bx(g,w,h,d,color,x,y,z) X.cy(g,rt,rb,h,color,x,y,z) X.sp(g,r,color,x,y,z,sx,sy,sz) */
var KIND={'샤넬':'cloth','갤러리아 명품관':'cloth','에르메스 청담':'bag','루이비통':'bag','롤렉스':'watch','디올 뷰티':'perfume','크리스찬 루부탱':'shoe','레이밴 선글라스':'glass'};
function glassCase(g,X,x,z,w,col){ X.bx(g,w,.7,.6,0x2a2a32,x,.35,z); X.bx(g,w-.1,.08,.5,col||0xffe7a8,x,.74,z); X.bx(g,w-.1,.5,.5,0xcfe8f0,x,1.02,z); X.bx(g,w,.05,.6,0xc9a64a,x,1.29,z); }
var BMKEY={'샤넬':'chanel','루이비통':'lv','롤렉스':'rolex','디올 뷰티':'dior','크리스찬 루부탱':'louboutin','레이밴 선글라스':'rayban','갤러리아 명품관':'galleria','티파니':'tiffanyco','드비어스':'debeers','판도라':'pandorab','반클리프 아펠':'vca','불가리':'bvlgari','해리 윈스턴':'hw','미키모토':'mikimoto','주대복(周大福)':'ctf','에르메스 청담':'hermes','까르띠에 청담':'cartier'};
/* 실내 브랜드 마크: 뒷벽 대형 로고 · 쇼케이스 앞 브랜드 매트 · 쇼핑백(같은 마크) */
function brandIn(g,X,key,col){ var BM=window.BRANDMARK; if(!BM||!key||!BM.has(key)||!window.G3||!window.THREE) return; var T=THREE, sp=BM.spec(key);
  function pl(tex,w,h,x,y,z,ry,rx){ var m=new T.Mesh(new T.PlaneGeometry(w,h),G3.curveMat(new T.MeshStandardMaterial({map:tex,roughness:.8,side:T.DoubleSide,emissive:new T.Color(0xffffff),emissiveMap:tex,emissiveIntensity:.3}))); m.position.set(x,y,z); m.rotation.set(rx||0,ry||0,0); g.add(m); return m; }
  X.bx(g,3.12,.74,.04,0xc9a64a,0,2.5,3.34); pl(BM.tex(key,'sign',1024,256),3.0,.75,0,2.5,3.31,PI);
  var mt=pl(BM.tex(key,'tile',128,128),.9,.9,0,.04,.55,0,-PI/2); mt.scale.set(1,.6,1);
  function bag(x,z,c,hx){ X.bx(g,.22,.3,.1,c,x,.15,z); X.bx(g,.1,.014,.012,0xf4f4f0,x,.31,z); var d=pl(BM.patch(key,hx),.17,.17,x,.16,z-.0515,PI); d.material.transparent=true; }
  var bg=parseInt(sp.bg.replace('#','').length===3?sp.bg.replace('#','').replace(/(.)/g,'$1$1'):sp.bg.slice(1),16); bag(-2.1,.9,bg,bg); bag(-1.8,.95,0xf4f4f0,0xf4f4f0); bag(2.1,.9,bg,bg); }
function deco(name,jewel){ var k=KIND[name]||(jewel?'jewel':'bag'); return function(g,X){ try{ brandIn(g,X,BMKEY[name]); }catch(e){}
  X.bx(g,5.2,.02,2.2,0x7a1a2a,0,.02,1.0); // 레드카펫
  X.bx(g,.5,.04,5,0xc9a64a,-1.5,.03,1.3); X.bx(g,.5,.04,5,0xc9a64a,1.5,.03,1.3);
  if(k==='cloth'){ [-2,-1,0,1,2].forEach(function(x){ X.bx(g,.5,.05,.05,0xc9a64a,x*.9,1.75,3.3); X.bx(g,.38,.9,.1,[0x1a1a1e,0xf4f4f0,0xd8b8a8,0x1a1a1e,0xf4f4f0][x+2],x*.9,1.25,3.3); }); X.cy(g,.05,.05,1.6,0xc9a64a,-2.3,.8,2.2); X.sp(g,.2,0xf0e4d4,-2.3,1.75,2.2,.8,1.2,.8); X.bx(g,.5,.9,.3,0x1a1a1e,-2.3,1.1,2.2); X.cy(g,.05,.05,1.6,0xc9a64a,2.3,.8,2.2); X.sp(g,.2,0xf0e4d4,2.3,1.75,2.2,.8,1.2,.8); X.bx(g,.5,.9,.3,0xf4f4f0,2.3,1.1,2.2); }
  else if(k==='bag'){ [-1.6,0,1.6].forEach(function(x,i){ X.bx(g,.9,.06,.5,0xc9a64a,x,1.0,3.35); X.bx(g,.9,.06,.5,0xc9a64a,x,1.7,3.35); X.bx(g,.5,.34,.25,[0x8a5a36,0x1a1a1e,0xc8a070][i],x,1.2,3.35); X.bx(g,.45,.3,.25,[0xc8a070,0x8a5a36,0x1a1a1e][i],x,1.9,3.35); }); glassCase(g,X,-2.3,1.8,.5,0xf0e4d4); glassCase(g,X,2.3,1.8,.5,0xf0e4d4); }
  else if(k==='watch'){ glassCase(g,X,-1.2,3.2,1.5,0x1f6a42); glassCase(g,X,1.2,3.2,1.5,0x1f6a42); [-1.5,-.9,.9,1.5].forEach(function(x){ X.cy(g,.12,.12,.04,0xc9a64a,x,1.1,3.2); }); X.bx(g,.9,.9,.1,0x1f6a42,0,1.9,3.6); X.cy(g,.3,.3,.06,0xffffff,0,1.9,3.54); X.bx(g,.04,.22,.04,0x1a1a1e,0,1.95,3.5); }
  else if(k==='perfume'){ [0,1,2].forEach(function(r){ X.bx(g,4.6,.05,.4,0xe8e4ea,0,.7+r*.55,3.45); for(var i=-4;i<=4;i++) X.cy(g,.07,.1,.3,[0xf4a8c0,0xdcdee3,0xc9a64a][(i+r+9)%3],i*.5,.88+r*.55,3.45); }); X.sp(g,.5,0xf8d8e4,-2.3,1.0,1.8,1,1.3,1); X.cy(g,.1,.14,.5,0xf4a8c0,-2.3,1.55,1.8); X.bx(g,.7,.9,.7,0xdcdee3,2.3,.45,1.8); X.cy(g,.12,.16,.4,0xf4a8c0,2.3,1.1,1.8); }
  else if(k==='shoe'){ [0,1,2].forEach(function(r){ X.bx(g,4.6,.05,.5,0x1c1c20,0,.6+r*.6,3.4); for(var i=-4;i<=4;i++){ X.bx(g,.26,.12,.4,0xc8303a,i*.5,.69+r*.6,3.4); X.bx(g,.26,.03,.08,0x1c1c20,i*.5,.62+r*.6,3.58); } }); X.bx(g,1.0,.35,.5,0xc8303a,-2.1,.18,1.6); X.bx(g,1.0,.35,.5,0xc8303a,2.1,.18,1.6); }
  else if(k==='glass'){ [0,1,2].forEach(function(r){ X.bx(g,4.6,.05,.4,0xece8e2,0,.8+r*.55,3.45); for(var i=-4;i<=4;i++){ X.bx(g,.22,.1,.04,0x1a1a1e,i*.5-.1,.92+r*.55,3.45); X.bx(g,.22,.1,.04,0x1a1a1e,i*.5+.1,.92+r*.55,3.45); } }); X.cy(g,.04,.04,1.5,0xa01820,-2.2,.75,1.8); X.cy(g,.04,.04,1.5,0xa01820,2.2,.75,1.8); X.bx(g,.8,.3,.04,0xece8e2,0,1.95,3.6); }
  else { /* jewel */ glassCase(g,X,-1.6,3.2,1.3,0x6a1a3a); glassCase(g,X,0,3.2,1.3,0x6a1a3a); glassCase(g,X,1.6,3.2,1.3,0x6a1a3a); [-1.6,0,1.6].forEach(function(x,i){ X.sp(g,.09,[0xbfeee9,0xf8f8ff,0xff9ac0][i],x,.88,3.2,1,1,1); X.cy(g,.12,.12,.03,0xc9a64a,x+.3,.8,3.2); }); X.bx(g,1.2,1.0,.1,0x1c1c22,0,1.9,3.6); X.sp(g,.12,0xf8f8ff,0,1.9,3.5,1,1,1); glassCase(g,X,-2.3,1.8,.5,0x6a1a3a); glassCase(g,X,2.3,1.8,.5,0x6a1a3a); }
  X.sp(g,.14,0xfff0c8,-1,2.6,2.4,1,1,1); X.sp(g,.14,0xfff0c8,1,2.6,2.4,1,1,1);
}; }
G3.register('luxury',{ build:function(G){
  var made=0, pos=[];
  SHOPS.forEach(function(s,k){
    var lux=s[2]==='L', hw=lux?3.0:2.5, hd=lux?2.6:2.2, r=Math.max(hw,hd)+2.6, spot=null;
    for(var rad=0; rad<=110&&!spot; rad+=5){ for(var a=0;a<12&&!spot;a++){ var an=a/12*PI*2+k, x=s[3]+Math.cos(an)*rad, z=s[4]+Math.sin(an)*rad; if(x<-295||x>295||z<4||(window.KNOWN_WATER&&KNOWN_WATER(x,z,10))) continue; if(clear(x,z,r)&&pos.every(function(p){ return Math.hypot(x-p[0],z-p[1])>14; })) spot=[x,z]; } if(rad===0&&!spot) continue; }
    if(!spot&&window.LAYOUT) spot=LAYOUT.annexSpot(hw,hd,'lux','lux_'+(k+1));
    if(!spot){ console.warn('[luxury] no spot for '+s[0]); return; }
    var BC=BRANDC[s[0]]||[lux?0xf4efe6:0xfbe9ee,lux?0x2e2e36:0xc89a3a]; var d={id:'lux_'+(k+1),name:s[0],e:s[1],x:spot[0],z:spot[1],hw:hw,hd:hd,style:lux?'modern':(k%2?'cottage':'modern'),wall:BC[0],roof:BC[1],theme:'shop',floors:lux?1:0,opt:{awn:lux?0x2a2a32:0xc8a040,lamp:1,garden:0},sub:lux?'명품 부티크':'보석 · 주얼리',
      story:[s[0],s[5]+'이에요. 반짝이는 쇼케이스를 구경하고 체험해 보세요.'],st:ED.stFor('shop',[s[6]]),deco:deco(s[0],!lux),sign:[s[1]+' '+s[0],'',lux?'#2a2a32':'#8a3a6a'],at:[spot[0],spot[1]]};
    try{ BL.add(d); T2.reserve(spot[0],spot[1],r); pos.push(spot); made++; }catch(e){ console.warn('[luxury] '+s[0],e); }
  });
  window.__luxury={shops:made}; } });
})();
