/* northland.js — 🏔️ 북쪽(z>338) 좌우 초록 지대를 진짜 땅으로: 풀밭 · 강 · 바다 · 산 · 호수 · 다리 + 산마다 '산굴'(들어가 체험)
 *  - 미니맵 좌상/우상의 초록 영역. 예전에는 |x|>70 이 허공(벽)이었음 → window.NORTH_W 까지 걸어 다닐 수 있게 확장.
 *  - 산·호수는 worldext 의 WORLD_EXT 목록에 '파싱 시점'에 밀어 넣어 worldext 가 같은 방식으로 메시·높이(GH)를 만들게 함.
 *  - 이 파일의 build 는 fillmap 보다 먼저 실행 → fillmap 의 빈터 채우기가 새 땅에도 건물·숲을 고르게 심음.
 */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.T2.bld||!window.WORLD_EXT) return;
var NW=302; window.NORTH_W=NW;
/* 물길(강): 전 구간 [z0,z1] / 동쪽 바다 [338..462] 는 x 70..140 */
var RIVERS=[[462,472],[606,622],[742,762],[800,836],[902,918],[960,972]];
var SEA_E=[338,462,70,140];
/* 산 [x,z,rx,rz,h,종류] — 강과 겹치지 않게 */
var MT=[
 [-120,380,22,18,13],[-210,362,26,20,16],[-272,420,22,18,12,1],[-160,438,18,14,3.4,2],
 [-100,520,20,16,11],[-232,510,24,20,15],[-288,566,14,14,10,4],[-150,584,16,12,10],
 [-112,664,22,18,13],[-250,652,22,18,14],[-182,712,16,12,8,1],[-240,782,14,10,8,2],
 [-120,880,20,16,12],[-262,872,22,18,15],[-205,940,14,9,7,3],[-132,1022,20,16,12],[-262,1030,22,18,14],
 [190,382,24,18,15],[272,422,20,18,12,1],[240,372,14,12,9,2],
 [130,522,16,14,10],[222,520,24,20,5],[286,580,13,13,9,4],
 [132,664,20,16,12],[242,672,22,18,8],[172,716,16,12,9,1],[262,782,16,10,4.5,2],
 [140,880,22,18,9.5],[252,870,22,18,15],[204,944,14,9,7,3],[132,1012,20,16,12],[252,1032,24,20,16]
];
var LK=[[-190,562,12],[-172,988,14],[182,988,15],[142,596,11]];
try{
  var WE=window.WORLD_EXT;
  MT.forEach(function(a){ WE.mountains.push({x:a[0],z:a[1],rx:a[2],rz:a[3],h:a[4],t:a[5]||0}); });
  LK.forEach(function(l){ WE.lakes.push(l); });
}catch(e){ console.warn('[northland] ext',e); }

var T2=window.T2, T=T2.T, PI=Math.PI, COL=T2.COL, CG=T2.cg, BL=T2.bld, ED=BL.edit, bx=T2.bx, cy=T2.cy, cn=T2.cn, sp=T2.sp, M=T2.M, EM=T2.EM, plate=T2.plate, hash=T2.hash;
function grp(p){ var g=new T.Group(); p.add(g); return g; }
function inRiver(z,m){ for(var i=0;i<RIVERS.length;i++){ if(z>RIVERS[i][0]-(m||0)&&z<RIVERS[i][1]+(m||0)) return true; } return false; }

G3.register('northland',{ build:function(G){
  var root=new T.Group(); root.name='northland'; G.scene.add(root); this._r=root;
  var Z0=338, Z1=1066;
  function plane(x0,x1,z0,z1,col,y,rough,seg){ var m=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0,Math.max(1,Math.ceil((x1-x0)/(seg||8))),Math.max(1,Math.ceil((z1-z0)/(seg||8)))),G.mat(col,{roughness:rough==null?1:rough})); m.rotation.x=-PI/2; m.position.set((x0+x1)/2,y,(z0+z1)/2); root.add(m); return m; }
  /* 풀밭 */ plane(-NW,-69,Z0,Z1,0x8acb6a,.03); plane(69,NW,Z0,Z1,0x8acb6a,.03);
  /* 색 패치 */ [[-200,470,50,0x7fc15f],[-140,640,44,0x9ad070],[-230,830,46,0x78c060],[-150,960,40,0x8ccc66],[-110,420,30,0xa6d878],
    [200,480,48,0x93cc68],[150,640,44,0x7fc15f],[230,820,46,0x9ad070],[160,940,42,0x78c060],[110,560,30,0xa6d878]].forEach(function(p){ var m=new T.Mesh(new T.CircleGeometry(p[2],28),G.mat(p[3],{roughness:1})); m.rotation.x=-PI/2; m.position.set(p[0],.05,p[1]); root.add(m); });
  /* 강 */ RIVERS.forEach(function(r){ [[-NW,-69],[69,NW]].forEach(function(s){ var m=plane(s[0],s[1],r[0],r[1],0x4a8ac8,.07,.2,8); m.userData.river=1; }); });
  COL.water(function(x,z){ return z>Z0&&Math.abs(x)>69.5&&Math.abs(x)<NW+40&&inRiver(z,0); });
  /* 동쪽 바다 + 바깥 바다 */ plane(SEA_E[2],SEA_E[3],SEA_E[0],SEA_E[1],0x4a8ac8,.07,.2,8);
  COL.water(function(x,z){ return x>SEA_E[2]&&x<SEA_E[3]&&z>SEA_E[0]&&z<SEA_E[1]; });
  plane(-NW-90,-NW,Z0,Z1,0x4a8ac8,.04,.2,12); if(!(window.LAYOUT&&LAYOUT.annexSpot)) plane(NW,NW+90,Z0,Z1,0x4a8ac8,.04,.2,12); /* 신시가지가 있으면 그 아래 바다는 깔지 않는다(잔디 위로 파랗게 비침) */ plane(-NW-90,NW+90,Z1,Z1+90,0x4a8ac8,.04,.2,12);
  /* 바깥 바다·북쪽 끝은 벽 */ COL.water(function(x,z){ return z>Z0&&((x<-NW||(x>NW&&!(window.LAYOUT&&x<window.LAYOUT.annex.xMax+14)))||z>Z1-2); });
  /* 다리 — 강마다 양쪽 x=±150: 걸을 수 있는 땅만 등록. 노면은 도로망, 난간은 roadsmooth.js 가 실제 도로를 따라 만든다 */ var BR=grp(root);
  RIVERS.forEach(function(r){ var len=r[1]-r[0]+6, cz=(r[0]+r[1])/2; [-150,150].forEach(function(cx){ COL.bridge(cx,cz,3,len/2); }); });
  try{ CG.bake(BR); }catch(e){}
  /* ⚓ 오동도 입구 부두: 버스 종점(22,336)이 바다 위라 내리면 물에 빠졌음 → 섬(36,322)까지 이어지는 데크 */
  (function(){ var PG=grp(root); bx(PG,0xb8946a,23,.3,332,18,.4,12); bx(PG,0xa88456,32,.3,326.5,6,.4,5); bx(PG,0x8a6a44,14.1,.8,332,.2,.9,12); [[14,19.6],[25.4,32]].forEach(function(q){ bx(PG,0x8a6a44,(q[0]+q[1])/2,.8,337.9,q[1]-q[0],.9,.2); }); /* 찻길이 지나는 가운데는 튼다 */
    for(var q=15;q<=31;q+=4) { cy(PG,M(0x6a4a30),q,-.4,337.6,.18,1.6); cy(PG,M(0x6a4a30),q,-.4,326.4,.18,1.6); }
    plate(PG,'🌺 오동도 입구','동백섬으로 가는 길','#c0392b',3.2,.7,23,2.6,328.3,PI); COL.bridge(23,332,9.2,6.2); COL.bridge(32,326.5,3.2,2.7); try{ T2.reserve(23,332,6); }catch(e){} CG.bake(PG); })();
  /* 🥢 명동 물가 데크: 가게 문과 포장마차가 바로 물에 닿아 걸어갈 수 없었다 → 양쪽 길을 잇는 나무 데크(발 높이는 groundmap.js DECK) */
  (function(){ var DG=grp(root), k, x; bx(DG,0x7a5a3c,21.5,.06,623.6,20,.20,6.6); for(k=0;k<33;k++) bx(DG,k%3?0xb08a5e:0xa17c52,21.5,.21,620.42+k*.2,19.96,.05,.17); bx(DG,0x6a4a30,21.5,.20,620.3,20,.16,.14);
    for(x=12;x<=31;x+=2.7){ cy(DG,M(0x5e4430),x,.05,620.36,.09,1.5); bx(DG,0x5e4430,x,.80,620.36,.16,.06,.16); } for(x=12;x<31-1;x+=2.7) for(k=0;k<4;k++){ var t=(k+.5)/4, sag=.13*4*t*(1-t); bx(DG,0xe4d6b8,x+2.7*t,.68-sag,620.36,.70,.035,.035); }
    [14.7,28.2].forEach(function(q){ cy(DG,M(0x3a3f48),q,1.0,620.36,.05,2.0); sp(DG,EM(0xffe6a8,1.1),q,2.08,620.36,.15,.15,.15); }); COL.bridge(21.5,623.7,10.1,3.5); CG.bake(DG); DG.traverse(function(o){ if(!o.isMesh) return; var q=o.material.clone(); q.polygonOffset=true; q.polygonOffsetFactor=-17; q.polygonOffsetUnits=-17; /* 물판(-15)보다 앞 */ o.material=window.G3.curveMat?G3.curveMat(q):q; }); })();
  /* ── 산굴: 큰 산(높이≥8, 일반형)마다 입구 + 내부 ── */
  var KIND=[['수정 동굴','💎','#3a2a6a',0xb870ff,0x5a4a88],['박쥐 동굴','🦇','#2a2a3a',0x7ad0ff,0x4a4a5a],['광산 동굴','⛏️','#4a3a28',0xffb040,0x6a5a48],['이끼 동굴','🍄','#1f4a38',0x4aff9a,0x3a5a48],['얼음 동굴','🧊','#2a4a6a',0x9ae8ff,0x6a8aa8],['호박 동굴','🔶','#5a3a1a',0xff8a30,0x7a5a38]];
  /* 굴 이름: 산·골짜기 이름처럼(종류 순서 = KIND 순서) */ var CNAME=['은하수정동굴','황금박쥐굴','옛 금광 갱도','이끼골 동굴','얼음골 동굴','노을빛 석굴','선녀수정굴','밤나무골 박쥐굴','폐은광 갱도','초록벽 동굴','서릿골 빙혈','황토 석굴','별빛동굴','벼락바위굴','옛 탄광 갱도','물안골 동굴','고드름굴','호박석 광혈','옥류동굴','도깨비굴','옛 구리광산','두꺼비굴','한여름 얼음굴','용머리굴','토끼바위굴'];
  var caves=[], ci=0, mts=WORLD_EXT.mountains;
  var CG0=grp(root); CG0.name='cave_mouths';
  mts.forEach(function(H,mi){ if(H.t||H.h<9) return; if(typeof GH!=='function') return;
    var CAVE_FACE={1:PI,9:PI,12:PI,16:0,19:PI/2,23:0}, ang0=(CAVE_FACE[ci+1]!=null?CAVE_FACE[ci+1]:-PI/2), pick=null;   /* 입구가 가장 가까운 도로(측정값) 쪽을 향하도록 그 방향 산비탈부터 찾는다 */
    for(var k=0;k<8&&!pick;k++){ var a=ang0+((k%2)?1:-1)*Math.ceil(k/2)*.5, t=({1:1,2:1,23:1})[ci+1]?.66:.8 /* 이 셋은 찻길 끝에 걸치지 않게 산 쪽으로 더 들인다 */, px=H.x+Math.cos(a)*H.rx*t, pz=H.z+Math.sin(a)*H.rz*t;
      if(COL.inWater(px,pz)||COL.inWater(px,pz-2.5)||COL.inWater(px,pz+2.5)) continue; var tooNear=false; for(var cq=0;cq<caves.length;cq++){ var cdx=Math.max(0,Math.abs(px-caves[cq].x)-2.4), cdz=Math.max(0,Math.abs(pz-caves[cq].z)-2); if(Math.hypot(cdx,cdz)<26) tooNear=true; } if(tooNear) continue; /* 배치 규칙: 동굴 사이도 25 이상 */ var busy=false, R=window.WORLD_RESERVE||[]; for(var ri=0;ri<R.length;ri++){ if(Math.hypot(px-R[ri][0],pz-R[ri][1])<R[ri][2]+2.6){ busy=true; break; } } if(busy) continue; pick=[px,pz,a]; }
    if(!pick) return; var px=pick[0], pz=pick[1], a=pick[2], gy=GH(px,pz), kd=KIND[ci%KIND.length], id='cave_'+(++ci), cvn=CNAME[ci-1]||kd[0]+' '+ci;
    /* 입구: 바위 기둥 + 상인방 + 어두운 아가리(경사면에 박히게 깊게) */
    var g=grp(CG0); g.position.set(px,gy,pz); var ry=Math.atan2(-Math.cos(a),-Math.sin(a)); g.rotation.y=ry; var cs=Math.cos(ry), sn=Math.sin(ry);
    function wp(lx,lz){ return [px+lx*cs+lz*sn, pz-lx*sn+lz*cs]; }
    var CK=['crystal','bat','mine','moss','ice','amber'][(ci-1)%6]; if(window.CAVEMOUTH){ plate(g,kd[1]+' '+cvn,'산굴 입구','#3a2f26',2.86,.56,0,2.86,-1.04,PI); }
    else { bx(g,0x14121c,0,1.4,.9,3.0,2.8,2.0); bx(g,0x0a0910,0,1.3,1.6,2.2,2.5,.2);
      bx(g,0x8a8478,-1.9,1.5,.5,1.1,3.2,1.8); bx(g,0x8a8478,1.9,1.5,.5,1.1,3.2,1.8); bx(g,0x7a746a,0,3.3,.5,5.2,1.1,2.0);
      bx(g,0x9a9488,-2.5,.5,-.2,1.2,1.0,1.4); bx(g,0x9a9488,2.6,.6,-.1,1.4,1.2,1.6); bx(g,0x6f695f,-1.2,3.9,.9,2.6,.8,1.6); bx(g,0x6f695f,1.5,3.9,.9,2.8,.9,1.6);
      sp(g,M(kd[3]),-2.6,1.3,-.9,.28,.5,.28); sp(g,M(kd[3]),2.8,1.2,-.7,.22,.42,.22);
      /* 횃불 */ cy(g,M(0x5a3a22),-1.0,1.5,-.55,.06,1.2); sp(g,EM(0xff8a2a,1.3),-1.0,2.2,-.55,.2,.28,.2); cy(g,M(0x5a3a22),1.0,1.5,-.55,.06,1.2); sp(g,EM(0xff8a2a,1.3),1.0,2.2,-.55,.2,.28,.2);
      plate(g,kd[1]+' '+cvn,'산굴 입구','#3a3a4a',3.2,.7,0,4.8,-.3,PI); }
    var door=wp(0,-1.3); try{ T2.reserve(px,pz,4.2); }catch(e){}
    var cvSol=[]; (window.CAVEMOUTH?[[-2.1,.35,.95],[2.1,.35,.95],[0,1.6,1.5],[-1.6,2.3,1.5],[1.6,2.3,1.5],[0,3.0,1.2]]:[[-1.9,.5,.8],[1.9,.5,.8],[0,1.6,1.6]]).forEach(function(q){ var w=wp(q[0],q[1]), sc_=COL.circle(w[0],w[1],q[2]); if(sc_) cvSol.push([sc_,q[0],q[1],q[2]]); });
    var d={id:id,name:cvn,e:kd[1],x:px,z:pz,hw:2.4,hd:2,exists:true,door:door,theme:'cave',sub:'산 속 신비한 동굴',f:0x4a4658,w:kd[4],b:0x2a2832,r:0x3a3642,mt:kd[3],
      story:[cvn,'산 깊숙이 이어진 동굴이에요. 천장에서 물방울이 똑, 똑 떨어지고 벽에서 은은한 빛이 나요.'],st:[]};
    var sts=ED.stFor('market',['rest','quiz']); sts.forEach(function(s){ if(s.k==='whack'){ s.l='⛏️ 광물 캐기'; s.e='⛏️'; s.cfg={title:'광물 캐기',emoji:'💎',mole:'💎',bombs:true,secs:20}; } else if(s.k==='eat'){ s.l='🍲 모닥불 스튜'; s.e='🍲'; } else if(s.k==='quiz'){ s.l='🪨 동굴 퀴즈'; s.title='동굴 퀴즈'; } else if(s.k==='watch'){ s.l='🌌 동굴 벽 별빛'; s.e='🌌'; } });
    d.st=sts.slice(0,4); d.sign=[kd[1]+' '+cvn,'','#2a2838'];
    BL.add(d); caves.push(d); try{ CG.bake(g); }catch(e){} if(window.CAVEMOUTH) CAVEMOUTH(g,CK,ci,{crystal:0x8a8290,bat:0x857e72,mine:0x8a7862,moss:0x7f8272,ice:0xa8c4d4,amber:0x9a7458}[CK]); (window.NL_CAVES=window.NL_CAVES||[]).push({id:id,g:g,px:px,pz:pz,ry:ry,gy:gy,sol:cvSol});   /* 입구 방향은 도로가 깔린 뒤 LAYOUT.faceCaves 가 돌린다(동굴마다 그룹을 따로 굽는다) */
  });
  window.__caves=caves.length;
}, update:function(dt,G){ if(this._r) this._r.visible=G.state().MODE==='hub'; } });
})();
