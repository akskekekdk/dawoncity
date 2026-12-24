/* cities.js — 🏙️ 수원 · 서울 신설 + 동탄 · 여수 실제 활동 추가
 *  버스(🚌)로 수원(z≈470~575)·서울(z≈590~730) 이동.  동탄/여수는 기존 건물 옆에 체험 스팟을 덧붙임.
 *  모든 활동은 cities_lib.js 의 실제 미니게임(타이밍·리듬·퀴즈·코스·관람·먹기)으로 동작.
 */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.T2.cg||!window.T2.bus) return;
var T2=window.T2, T=T2.T, PI=Math.PI, GH=T2.GH, bx=T2.bx, cy=T2.cy, cn=T2.cn, sp=T2.sp, M=T2.M, EM=T2.EM, plate=T2.plate, padRing=T2.padRing, COL0=T2.COL, toast=T2.toast;
/* 배치 규칙(반경 25): 기능(건물) 단위로 신시가지 로트에 옮기는 오프셋 FO. grp/COL/spot 이 FO 를 따른다. */
var FO=[0,0];
function SOF(id,x,z,hw,hd){ if(!(window.LAYOUT&&LAYOUT.shiftXY)) return [0,0]; var p=LAYOUT.shiftXY(id,x,z,hw,hd); return [p[0]-x,p[1]-z]; }
function feat(id,x,z,hw,hd){ FO=id?SOF(id,x,z,hw,hd):[0,0]; }
var COL={ box:function(x,z,a,b){ COL0.box(x+FO[0],z+FO[1],a,b); }, circle:function(x,z,r){ COL0.circle(x+FO[0],z+FO[1],r); }, bridge:function(x,z,a,b){ COL0.bridge(x+FO[0],z+FO[1],a,b); },
  water:function(fn){ var o=FO; COL0.water(function(x,z){ return fn(x-o[0],z-o[1]); }); } };
var CG=T2.cg, X=T2.ac.api, Z=T2.cz, h=X.h, gain=X.gain, st=X.st, save=X.save, comma=X.comma, CZ=Z.CZ;
function bake(g){ try{ return CG.bake(g); }catch(e){ return g; } }
T2.STAMPS.push(['gate_jang','🏯','장안문','수원 화성 장안문 도장'],['gate_pal','🏯','팔달문','수원 화성 팔달문 도장'],['gate_hwaseo','🏯','화서문','수원 화성 화서문 도장'],['gate_chang','🏯','창룡문','수원 화성 창룡문 도장'],
  ['suwon_all','🧱','화성 한 바퀴','성곽 한 바퀴 완주'],['hwahong','🌉','화홍문','화홍문 방문'],['archery','🏹','국궁 체험','연무대 활쏘기'],['chicken','🍗','통닭거리','통닭 튀겨 먹기'],['kt','⚾','KT 위즈파크','타격 체험'],['pk','⚽','월드컵경기장','페널티킥 도전'],
  ['seoul_tower','🗼','N서울타워','남산타워 방문'],['lock','🔒','사랑의 자물쇠','자물쇠 걸기'],['gwang','👑','광화문','수문장 교대식 관람'],['lotte','🏙️','롯데월드타워','전망대 올라가기'],['ddp','🌀','DDP','동대문디자인플라자'],['myeong','🥢','명동 먹방','명동 길거리 음식'],['hong','🎸','홍대 버스킹','버스킹 공연'],['han','🍜','한강 라면','한강공원 라면 끓이기'],['bukchon','🏘️','북촌 한옥','북촌 골목 탐방'],['seoul_all','🌆','서울 한 바퀴','서울 명소 코스 완주'],
  ['dt_jog','🏃','호수 러닝','동탄 호수공원 러닝 완주'],['dt_quiz','📖','노작공원 퀴즈','노작 홍사용 문학 퀴즈'],['ys_kimchi','🥬','갓김치 장인','돌산갓김치 담그기'],['ys_sun','🌅','향일암 일출','향일암 해돋이 관람'],['ys_row','🚣','거북선 노 젓기','거북선 노 젓기'],['ys_pocha','🍢','낭만포차','여수 낭만포차 먹방']);
/* ── 공용 도우미 ── */
function menu(title,emoji,sub,items){ if(T2.anyModal()) return; T2.modal(emoji+' '+title,function(el,api){ if(sub) el.appendChild(h('div','font-size:12px;color:#8a7a64;margin-bottom:8px;line-height:1.5',sub)); items.forEach(function(it){ if(it.when&&!it.when()) return; var b=T2.btn(it.t,it.c||'b',function(){ api.close(); setTimeout(it.f,120); }); b.style.display='block'; b.style.width='100%'; b.style.margin='5px 0'; el.appendChild(b); }); el.appendChild(T2.btn('닫기','k',api.close)); }); }
function res(title,lines,emoji){ T2.modal((emoji||'🎉')+' '+title,function(el,api){ el.appendChild(h('div','text-align:center;font-weight:800;line-height:1.8;font-size:15px',lines.join('<br>'))); el.appendChild(T2.btn('확인','g',api.close)); }); }
function bestOf(k,v){ var cz=CZ(); cz.cbest=cz.cbest||{}; var o=cz.cbest[k]||0, nb=v>o; if(nb) cz.cbest[k]=v; return nb; }
function spot(id,x,z,r,label,act,when){ return T2.spot({id:id,x:x+FO[0],z:z+FO[1],r:r||2.2,label:label,act:act,when:when}); }
function grp(parent){ var g=new T.Group(); g.position.set(FO[0],0,FO[1]); parent.add(g); return g; }
function tile(g,cx,cz,w,d,col,y){ var m=new T.Mesh(new T.PlaneGeometry(w,d),T2.M(col)); m.rotation.x=-PI/2; m.position.set(cx,y||0.04,cz); m.userData.keep=1; g.add(m); return m; }
function tree(g,x,z,s,c){ s=s||1; cy(g,M(0x7a5230),x,0.8*s,z,0.14*s,1.6*s); sp(g,M(c||0x3f9a46),x,2.1*s,z,1.0*s,0.95*s,1.0*s); COL.circle(x,z,0.5*s); }
function tiled(g,x,y,z,w,d,ry){ /* 기와 지붕(맞배) */ var q=new T.Group(); q.position.set(x,y,z); q.rotation.y=ry||0; g.add(q);
  bx(q,0x3a3f46,0,0.12,0,w+1.6,0.22,d+1.4); bx(q,0x4a4f58,0,0.34,0,w+0.9,0.2,d+0.7); bx(q,0x5a606a,0,0.52,0,w*0.62,0.2,d*0.62); bx(q,0x3a3f46,0,0.7,0,w*0.7,0.14,0.34); bx(q,0xc8a060,0,-0.1,0,w+1.2,0.12,d+0.9); return q; }
function pavilion(g,x,y,z,w,d,ry,pc){ var q=new T.Group(); q.position.set(x,y,z); q.rotation.y=ry||0; g.add(q); pc=pc||0xb8362e; [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(s){ cy(q,M(pc),s[0]*w/2,1.2,s[1]*d/2,0.14,2.4); }); bx(q,0x8a5a38,0,0.05,0,w+0.5,0.16,d+0.5); bx(q,pc,0,2.35,0,w+0.2,0.16,0.16); bx(q,pc,0,2.35,-d/2,w,0.16,0.16); bx(q,pc,0,2.35,d/2,w,0.16,0.16); tiled(q,0,2.5,0,w,d,0); return q; }
function wall(g,x1,z1,x2,z2,hgt,th,col){ hgt=hgt||3.6; th=th||1.5; var cx=(x1+x2)/2, cz=(z1+z2)/2, w=Math.abs(x2-x1), d=Math.abs(z2-z1), horiz=w>=d, len=horiz?w:d; if(len<0.1) return;
  bx(g,col||0x9a9a92,cx,hgt/2,cz,horiz?len:th,hgt,horiz?th:len); bx(g,0x7a7a72,cx,0.14,cz,horiz?len+0.1:th+0.2,0.28,horiz?th+0.2:len+0.1);
  var n=Math.floor(len/1.3); for(var i=0;i<n;i++){ var t=(i+0.5)/n, px=horiz?x1+(x2-x1)*t:x1+(i%2?0.45:-0.45), pz=horiz?z1+(i%2?0.45:-0.45):z1+(z2-z1)*t; if(i%2===0) bx(g,col||0x8c8c84,px,hgt+0.24,pz,horiz?0.7:th*0.4,0.48,horiz?th*0.4:0.7); }
  COL.box(cx,cz,horiz?len/2:th/2,horiz?th/2:len/2); }
function gate(g,x,z,vertical,name,tint){ /* 성문: 석축 + 누각 */ var q=new T.Group(); q.position.set(x,0,z); q.rotation.y=vertical?0:PI/2; g.add(q);
  bx(q,0x8a8a82,-4.1,2.0,0,2.4,4.0,2.6); bx(q,0x8a8a82,4.1,2.0,0,2.4,4.0,2.6); bx(q,0x8a8a82,0,3.6,0,6.0,1.6,2.6); bx(q,0x6a6a62,0,4.5,0,6.6,0.3,3.0); var ar=cy(q,M(0x3a2a20),0,1.6,0,1.6,2.6); ar.rotation.x=PI/2; ar.scale.set(1,1,1.0); ar.visible=false; bx(q,0x4a3a2c,0,1.0,0,2.8,2.0,1.4);
  pavilion(q,0,4.65,0,6.2,2.6,0,0xb8362e); plate(q,name,'수원 화성','#8a3a2a',3.2,0.7,0,9.0,vertical?-1.5:-1.5,PI); return q; }
/* 걸을 수 있게: 문 통로는 비워 두고 양옆만 충돌 (gate()는 시각만, 충돌은 별도) */
function gateCol(x,z,vertical){ if(vertical){ COL.box(x-4.1,z,1.2,1.3); COL.box(x+4.1,z,1.2,1.3); } else { COL.box(x,z-4.1,1.3,1.2); COL.box(x,z+4.1,1.3,1.2); } }
/* 기본 '동쪽 바다'(x≥7) 충돌을 덮는 육지 타일 — 구멍(연못)은 비워 둠 */
function land(x0,x1,z0,z1,holes){ holes=holes||[]; function hit(x,z,w,d){ return holes.some(function(o){ var dx=Math.max(x-o[0],0,o[0]-(x+w)), dz=Math.max(z-o[1],0,o[1]-(z+d)); return dx*dx+dz*dz<o[2]*o[2]; }); }
  function cell(x,z,w,d){ if(w<=0.01||d<=0.01) return; if(!hit(x,z,w,d)){ COL.bridge(x+w/2,z+d/2,w/2+0.02,d/2+0.02); return; } if(Math.max(w,d)>2){ var hw=w/2, hd=d/2; cell(x,z,hw,hd); cell(x+hw,z,hw,hd); cell(x,z+hd,hw,hd); cell(x+hw,z+hd,hw,hd); return; } var cx=x+w/2, cz=z+d/2; if(!holes.some(function(o){ return Math.hypot(cx-o[0],cz-o[1])<o[2]; })) COL.bridge(cx,cz,w/2+0.02,d/2+0.02); }
  for(var x=x0;x<x1;x+=8) for(var z=z0;z<z1;z+=8) cell(x,z,Math.min(8,x1-x),Math.min(8,z1-z)); }

/* ───────── 퀴즈 은행 ───────── */
var QZ={
 hwaseong:[['수원 화성을 쌓도록 명령한 조선의 임금은?',['정조','세종','영조','태조'],0,'정조는 아버지 사도세자의 묘를 옮기며 수원 화성을 건설했어요.'],
  ['수원 화성 건설에 쓰인 도르래 기구 “거중기”를 설계한 학자는?',['정약용','박지원','이순신','허준'],0,'정약용이 설계한 거중기로 공사 기간과 비용을 크게 줄였어요.'],
  ['수원 화성이 유네스코 세계유산에 등재된 해는?',['1997년','1988년','2002년','2010년'],0,'1997년 12월 등재되었어요.'],
  ['수원 화성의 북문(정문) 이름은?',['장안문','숭례문','흥인지문','돈의문'],0,'장안문은 4대문 중 가장 크고 웅장한 북문이에요.'],
  ['수원 화성 “화홍문”에는 수문이 몇 개 있을까?',['7개','3개','5개','9개'],0,'수원천이 흐르는 일곱 칸 아치 수문이라 “칠간수문”이라고도 해요.'],
  ['화성의 남문 이름은?',['팔달문','창룡문','화서문','장안문'],0,'팔달문은 수원 시내 한복판에 지금도 서 있어요.'],
  ['화성행궁은 정조가 능행차 때 머물던 곳이에요. 이 행차 그림의 이름은?',['화성능행도','몽유도원도','인왕제색도','세한도'],0,'<br>8폭 병풍 “화성능행도병”으로 남아 있어요.']],
 gwang:[['광화문 앞 광장에 앉아 계신 분은?',['세종대왕','이순신','정조','광개토대왕'],0,'세종대왕 동상은 훈민정음 창제를 기리는 상징이에요.'],
  ['한글을 만든 임금은?',['세종대왕','태종','성종','숙종'],0,'1443년 훈민정음을 만들어 1446년 반포했어요.'],
  ['경복궁의 정전(왕이 신하를 만나던 곳) 이름은?',['근정전','경회루','자경전','향원정'],0,'근정전은 왕의 즉위식 등 큰 의식을 치르던 정전이에요.'],
  ['광화문 광장 한가운데에 서 있는 장군은?',['이순신','강감찬','을지문덕','김유신'],0,'충무공 이순신 장군 동상이에요.'],
  ['조선의 수도 한양의 4대문 중 동쪽 문은?',['흥인지문(동대문)','숭례문','돈의문','숙정문'],0,'동대문 옆에 DDP가 있어요.']],
 nojak:[['동탄 노작공원은 어떤 시인을 기리는 공원일까요?',['홍사용','김소월','윤동주','한용운'],0,'“나는 왕이로소이다”를 쓴 시인 노작 홍사용을 기리는 공원이에요.'],
  ['홍사용이 활동한 문예 동인지는?',['백조','창조','폐허','개벽'],0,'1922년 창간한 문예지 “백조” 동인이었어요.'],
  ['동탄 호수공원 옆 “노작”의 뜻은?',['시인의 호','공원 이름 약자','마을 이름','나무 이름'],0,'“노작(露雀)”은 홍사용의 호예요.'],
  ['“나는 왕이로소이다”는 어떤 장르일까요?',['시','소설','희곡','수필'],0,'낭만주의 시로 유명해요.']],
 yeosu:[['임진왜란 때 이순신 장군이 이끈 거북 모양 돌격선은?',['거북선','판옥선','안택선','세곡선'],0,'등에 철침을 꽂은 덮개를 씌운 돌격선이에요.'],
  ['여수 앞바다의 밤 풍경으로 유명한 노래는?',['여수 밤바다','부산 갈매기','목포의 눈물','제주도 푸른 밤'],0,'버스커 버스커의 노래로 여수 낭만이 전국에 알려졌어요.'],
  ['여수 돌산에서 유명한 김치는?',['갓김치','총각김치','파김치','열무김치'],0,'톡 쏘는 맛의 돌산갓김치는 대표 특산물이에요.'],
  ['2012년 여수에서 열린 국제 행사는?',['세계박람회(엑스포)','월드컵','올림픽','아시안게임'],0,'“살아있는 바다, 숨쉬는 연안” 주제의 여수세계박람회예요.'],
  ['향일암이 특히 유명한 것은?',['일출(해돋이)','단풍','폭포','벚꽃'],0,'금오산 절벽 위 암자에서 보는 해돋이가 장관이에요.']]
};

/* ═════════════ 🏯 수원 ═════════════ */
var SUW={x:0,z:478,cz:531};
G3.register('cities_suwon',{ build:function(G){ var root=new T.Group(); root.name='suwon'; G.scene.add(root); this._r=root; var z0=SUW.z;
  T2.world.extend(580);
  land(6,70,468,584,[[16,504,5.2]]); var lnd=new T.Mesh(new T.PlaneGeometry(140,112),G.mat(0x9ad070,{roughness:1})); lnd.rotation.x=-PI/2; lnd.position.set(0,0.02,z0+52); root.add(lnd);
  /* 정류장 */
  (function(){ var g=grp(root); bx(g,0x8a6a48,-1.4,1.2,z0+2,0.12,2.4,0.12); bx(g,0x8a6a48,1.4,1.2,z0+2,0.12,2.4,0.12); bx(g,0xc8362e,0,2.45,z0+2,3.2,0.14,1.4); bx(g,0xcfe4f6,0,1.3,z0+2.55,2.6,1.6,0.05); plate(g,'🚌 마을버스','수원 화성 · 통닭거리','#a8362e',2.6,0.6,0,2.95,z0+1.7,PI); padRing(g,0,z0,0xc8362e,0.02); bake(g); })();
  T2.bus.add('suwon',{name:'수원 화성 · 통닭거리',emoji:'🏯',x:0,z:z0,maxZ:580,desc:'성곽 한 바퀴 · 활쏘기 · 통닭 · 야구 · 월드컵경기장'});
  spot('bus_suwon',0,z0,2.0,'🚌 마을버스 타기',function(){ T2.bus.open(); });
  /* 광장 돌길 */ var P=grp(root); tile(P,0,z0+14,6,28,0xd8c8a0); tile(P,0,531,6,70,0xd8c8a0); tile(P,0,531,60,5,0xd8c8a0);
  /* ── 화성 성곽 ── 폭 x±26, 길이 z 496..566; 문: 장안문(N=가까운쪽 496) 팔달문(S 566) 화서문(W) 창룡문(E) */
  var W=grp(root), xa=-26, xb=26, za=496, zb=566, zm=531, gap=4.2;
  wall(W,xa,za,-gap,za); wall(W,gap,za,xb,za); wall(W,xa,zb,-gap,zb); wall(W,gap,zb,xb,zb);
  wall(W,xa,za,xa,zm-gap); wall(W,xa,zm+gap,xa,zb); wall(W,xb,za,xb,zm-gap); wall(W,xb,zm+gap,xb,zb);
  gate(W,0,za,true,'🏯 장안문',0); gate(W,0,zb,true,'🏯 팔달문',0); gate(W,xa,zm,false,'🏯 화서문',0); gate(W,xb,zm,false,'🏯 창룡문',0);
  gateCol(0,za,true); gateCol(0,zb,true); gateCol(xa,zm,false); gateCol(xb,zm,false);
  /* 각루·돈대 (모서리 누각) */ [[xa,za],[xb,za],[xa,zb],[xb,zb]].forEach(function(c,i){ bx(W,0x8a8a82,c[0],2.2,c[1],3.2,4.4,3.2); pavilion(W,c[0],4.4,c[1],2.6,2.6,0,0xa8362e); COL.circle(c[0],c[1],2.0); });
  /* 내부: 화성행궁(서측) / 방화수류정(동북 모서리 연못) */
  feat('haenggung',-13,545,7.5,5.5); var H=grp(root), hx=-13, hz=545; bx(H,0xb89a6a,hx,0.12,hz,16,0.24,12); [-6,-2,2,6].forEach(function(dx){ [-4,0,4].forEach(function(dz2){ cy(H,M(0xb8362e),hx+dx*1.1,1.5,hz+dz2*1.2,0.16,3.0); }); }); bx(H,0xd8c49a,hx,1.5,hz,13,2.6,9.2); tiled(H,hx,3.1,hz,13,9.2,0); tiled(H,hx,4.6,hz,8,5.5,0); plate(H,'👑 화성행궁','정조의 행궁',"#8a3a2a",3.4,0.7,hx,5.0,hz-6.6,PI); COL.box(hx,hz,7.5,5.5);
  bx(H,0x9a9a92,hx,0.4,hz-8.2,16,0.8,0.8); // 외삼문
  feat('banghwa',16,497.2,2,1.8); var L=grp(root); var pond=new T.Mesh(new T.CircleGeometry(5.6,24),G.mat(0x58a8c8,{roughness:0.3})); pond.rotation.x=-PI/2; pond.position.set(16,0.05,504); pond.userData.keep=1; L.add(pond); COL.water(function(x,zq){ return Math.hypot(x-16,zq-504)<5.2; });
  bx(L,0x7a7a72,16,0.7,497.2,3.6,1.4,3.0); pavilion(L,16,1.4,497.2,3.0,3.0,0,0xb8362e); plate(L,'🌙 방화수류정','수원 8경','#2a6a8a',3.0,0.6,16,5.4,494.4,PI); COL.box(16,497.2,2,1.8);
  for(var i=0;i<7;i++) sp(L,M(0x2a8a4a),16+Math.cos(i*0.9)*4.8,0.15,504+Math.sin(i*0.9)*4.8,0.5,0.1,0.5);
  /* 화홍문: 성 밖 북동, 수원천 위 7칸 수문교 */
  feat(); var HH=grp(root); tile(HH,30,500,8,36,0x58a8c8,0.03); bx(HH,0x8a8a82,30,0.7,500,10,1.5,2.8); for(var a=-3;a<=3;a++) bx(HH,0x1a4a6a,30+a*1.3,0.5,500,0.9,1.0,3.0); bx(HH,0x7a7a72,30,1.6,500,10.4,0.2,3.2); pavilion(HH,30,1.7,500,6,2.2,0,0xb8362e); plate(HH,'🌉 화홍문','수원천 7칸 수문','#2a6a8a',3.0,0.6,30,5.1,497.8,PI);
  /* 거중기 체험(성 밖 북서) */
  feat('geojung',-12,486,2.2,2.2); var JG=grp(root); bx(JG,0x8a6a48,-14,2.2,486,0.3,4.4,0.3); bx(JG,0x8a6a48,-10,2.2,486,0.3,4.4,0.3); bx(JG,0x8a6a48,-12,4.4,486,4.6,0.3,0.3); cy(JG,M(0xc8a060),-12,3.6,486,0.25,0.5).rotation.z=PI/2; bx(JG,0x9a9a92,-12,0.9,486,1.6,1.6,1.6); bx(JG,0x7a5a38,-12,2.6,486,0.04,2,0.04); plate(JG,'⚙️ 거중기','정약용의 발명','#6a5a3a',2.6,0.6,-12,5.4,484.5,PI); COL.circle(-12,486,2.2);
  /* 연무대(국궁장) 성 안 동남 */
  feat('yeonmu',17,556,3,1.5); var AR=grp(root); pavilion(AR,17,0,556,6,3,0,0xb8362e); plate(AR,'🏹 연무대','국궁 체험','#8a3a2a',2.6,0.6,17,4.4,553.8,PI); for(var t=0;t<3;t++){ cy(AR,M(0xffffff),12+t*2.4,1.1,538,0.8,0.1).rotation.x=PI/2; cy(AR,M(0xd83030),12+t*2.4,1.1,537.9,0.5,0.12).rotation.x=PI/2; bx(AR,0x7a5a38,12+t*2.4,0.5,538.1,0.1,1.0,0.1); }
  /* 성 밖 남쪽: 통닭거리 */
  feat(); var CH=grp(root), cx0=-2, cz0=575; plate(CH,'🍗 수원 통닭거리','팔달문 앞','#d8452a',4.2,0.9,0,6.0,cz0-4.8,PI); [-14,-7,0,7,14].forEach(function(dx0,i){ var so=SOF('chicken'+i,dx0,575.8,1.9,1.4), dx=dx0+so[0], cz1=cz0+so[1]; bx(CH,[0xf0c040,0xe85a2a,0xf0c040,0xe85a2a,0xf0c040][i],dx,1.2,cz1,3.6,2.4,2.4); bx(CH,0xffffff,dx,2.6,cz1,3.8,0.4,2.6); /* 통유리 앞면·유리문·가마솥·가게 간판 */ var nm9=['진미통닭','용성통닭','팔달통닭','남문통닭','매향통닭'][i], f9=cz1-1.24; bx(CH,0x3a3e44,dx,1.12,f9,3.3,2.1,0.06); [-1.12,1.12].forEach(function(q){ bx(CH,0xa9c4d0,dx+q,1.35,f9-0.03,0.96,1.5,0.04); bx(CH,0xb8321a,dx+q,0.34,f9-0.03,0.96,0.42,0.04); }); [-0.29,0.29].forEach(function(q){ bx(CH,0xb9d2dc,dx+q,1.1,f9-0.03,0.52,1.94,0.04); bx(CH,0xd8dade,dx+q*0.35,1.1,f9-0.07,0.04,0.5,0.04); }); bx(CH,0x2a2a30,dx-1.12,0.8,f9-0.06,0.7,0.34,0.04); [-0.2,0,0.2].forEach(function(q){ bx(CH,0xd89030,dx-1.12+q,1.06,f9-0.06,0.15,0.14,0.04); }); plate(CH,'🍗 '+nm9,'가마솥 옛날통닭','#b8321a',3.5,0.62,dx,2.62,cz1-1.38,PI); sp(CH,M(0xe8a030),dx,3.1,cz1,0.5,0.35,0.35); COL.box(dx,cz1+0.8,1.9,1.4); });
  /* 성 밖 서쪽: 효원공원 월화원 */
  feat('wolhwa',-47,518,2.4,2.4); var WH=grp(root); tile(WH,-46,531,22,28,0xc8d8a8); var wp=new T.Mesh(new T.CircleGeometry(5,20),G.mat(0x58b0a0,{roughness:0.25})); wp.rotation.x=-PI/2; wp.position.set(-47,0.06,525); wp.userData.keep=1; WH.add(wp); COL.water(function(x,zq){ return Math.hypot(x+47,zq-525)<4.6; }); pavilion(WH,-47,0,518,4,4,0,0x2a8a6a); bx(WH,0x2a8a6a,-47,1.4,532,6,2.8,0.3); sp(WH,M(0xe8408a),-52,0.4,532,0.4,0.4,0.4); plate(WH,'🏮 월화원','효원공원 · 중국식 정원','#2a8a6a',3.0,0.6,-47,5.2,513.2,PI); COL.circle(-47,518,2.4);
  /* 성 밖 동쪽: KT위즈파크(타격) · 성 밖 동남: 월드컵경기장(PK) */
  feat('kt_park',46,544,10,.8); var KT=grp(root); tile(KT,46,531,24,30,0xb8c8a0); bx(KT,0x20284a,46,2,544,20,4,1.2); plate(KT,'⚾ KT 위즈파크','타격 체험','#20284a',3.2,0.7,46,5.1,543.2,PI); bx(KT,0xc89a60,46,0.05,528,10,0.1,10); bx(KT,0xffffff,46,0.12,533,0.8,0.05,0.8); cy(KT,M(0xffffff),46,0.5,524,0.4,0.9); COL.box(46,544,10,0.8);
  feat('wc_stadium',46,574,11,.8); var WC=grp(root); bx(WC,0xe8e8e8,46,0.06,566,20,0.1,10); bx(WC,0x2a6aa0,46,2.2,574,22,4.4,1.2); plate(WC,'⚽ 월드컵경기장','페널티킥 도전','#2a6aa0',3.4,0.7,46,5.5,573,PI); [[43.2,563.6],[48.8,563.6]].forEach(function(q){ bx(WC,0xffffff,q[0],1.0,q[1],0.15,2.0,0.15); }); bx(WC,0xffffff,46,2.0,563.6,5.6,0.15,0.15); bx(WC,0xd8d8d8,46,1.0,562.9,5.4,1.9,0.05); COL.box(46,574,11,0.8);
  /* 성 밖 서남: 광교호수 러닝 */
  feat(); var GL=grp(root); var gp=new T.Mesh(new T.CircleGeometry(7.5,28),G.mat(0x58a8d8,{roughness:0.25})); gp.rotation.x=-PI/2; gp.position.set(-46,0.06,558); gp.userData.keep=1; GL.add(gp); COL.water(function(x,zq){ return Math.hypot(x+46,zq-558)<7.0; }); plate(GL,'🏃 광교호수공원','러닝 코스','#2a7aa8',3.2,0.7,-46,4.4,549.2,PI);
  feat(); /* 나무 */ for(var k=0;k<60;k++){ var tx=-64+T2.hash(k*3+1)*128, tz=z0+8+T2.hash(k*7+2)*100; if(Math.abs(tx)<5&&tz<z0+30) continue; if((Math.abs(tx)<30&&tz>490&&tz<572)) continue; if(Math.hypot(tx+46,tz-558)<9||Math.hypot(tx+47,tz-525)<8||Math.abs(tx-30)<6&&tz<520||(tx>34&&tz>516&&tz<580)||(tx<-34&&tz>516&&tz<538)||(tx>-62&&tx<-40&&tz>548)) continue; tree(root,tx,tz,0.9+T2.hash(k)*0.5,k%3?0x3f9a46:0xe8a0b8); }
  bake(W); bake(P); bake(H); bake(CH); bake(KT); bake(WC); bake(AR); bake(JG); bake(L); bake(HH); bake(WH); bake(GL);
  /* ── 활동 스팟 ── */
  function gateMenu(id,name,stampId,extra){ return function(){ var items=[{t:'📜 도장 찍기',f:function(){ var f=T2.stamp(stampId); toast(f===false?'이미 찍은 도장이에요 ('+name+')':'🏯 '+name+' 도장 획득!'); st('cityAct'); save(); }},{t:'❓ 화성 역사 퀴즈 (정답마다 🔔)',f:function(){ CG.quiz({title:'수원 화성 퀴즈',emoji:'🏯',qs:QZ.hwaseong,n:3},function(ok,n){ CG.reward({bells:ok*120}); res('퀴즈 결과',['정답 '+ok+' / '+n,'🔔 +'+(ok*120)]); }); }}]; if(extra) items=items.concat(extra); menu(name,'🏯','수원 화성은 1796년 정조 때 완성된 성곽으로 1997년 유네스코 세계유산이 되었어요. 4대 문을 모두 돌며 도장을 모아 보세요.',items); }; }
  var lap=function(){ CG.course('suwon_lap','성곽 한 바퀴',[[0,za+3,'장안문','gate_jang'],[22,zm,'창룡문','gate_chang'],[0,zb-3,'팔달문','gate_pal'],[-22,zm,'화서문','gate_hwaseo'],[0,za+3.5,'장안문 도착']],{done:function(secs,nb){ var b=Math.max(0,420-secs)*2+400; CG.reward({bells:b,stamp:'suwon_all',token:1}); res('성곽 한 바퀴 완주!',['⏱ '+T2.fmt(secs)+(nb?' (신기록!)':''),'🔔 +'+comma(b)+' · 🎟️ +1'],'🧱'); },limit:600}); };
  var lapItem={t:'🧱 성곽 한 바퀴 (4개 문 타임어택)',c:'g',f:lap};
  feat(); spot('suw_jang',0,za-3.4,2.4,'🏯 장안문 (북문)',gateMenu('jang','장안문','gate_jang',[lapItem]));
  spot('suw_pal',0,zb+3.4,2.4,'🏯 팔달문 (남문)',gateMenu('pal','팔달문','gate_pal'));
  spot('suw_hws',xa-3.4,zm,2.4,'🏯 화서문 (서문)',gateMenu('hws','화서문','gate_hwaseo'));
  spot('suw_chg',xb+3.4,zm,2.4,'🏯 창룡문 (동문)',gateMenu('chg','창룡문','gate_chang'));
  spot('suw_hwahong',30,503.5,2.6,'🌉 화홍문 보기',function(){ T2.stamp('hwahong'); menu('화홍문','🌉','수원천이 성벽을 가로지르는 곳에 일곱 칸 수문을 낸 다리형 문루예요. 달밤에 건너편 방화수류정과 함께 보면 그림 같아요.',[{t:'🖼️ 풍경 감상 (잠시 멈춤)',f:function(){ CG.watch({title:'화홍문 풍경',emoji:'🌉',dur:7000,frames:[['🌉','수원천이 일곱 수문 사이로 흘러요'],['💧','물소리가 시원해요'],['🌙','달이 비치면 “화홍관창”이라 불렀대요'],['🏯','멀리 방화수류정이 보여요']]},function(){ T2.stamp('hwahong'); CG.reward({bells:100}); toast('🔔 +100'); }); }}]); });
  feat('banghwa',16,497.2,2,1.8); spot('suw_bang',16,491.6,2.4,'🌙 방화수류정에서 쉬기',function(){ CG.watch({title:'방화수류정',emoji:'🌙',dur:8000,frames:[['🏯','용연 연못 위 누각에 올라요'],['🌅','화성에서 가장 아름다운 풍경 “수원 8경”'],['🍃','바람이 솔솔 불어요'],['🎶','마음이 평온해져요']]},function(){ X.setBuff('calm',20); st('cityAct'); save(); toast('🌸 평온 버프 20분!'); }); });
  feat('haenggung',-13,545,7.5,5.5); spot('suw_haenggung',-13,hz-7.8,2.8,'👑 화성행궁 (무예24기 관람 · 퀴즈)',function(){ var live=CG.show({times:[11,14,16],len:0.6}); menu('화성행궁','👑','정조대왕이 능행차 때 머물던 임시 궁궐이에요. 무예24기 시범은 11시·14시·16시에 열려요.',[{t:'🗡️ 무예24기 시범 관람'+(live?' (공연 중!)':' (11·14·16시)'),c:live?'g':'k',f:function(){ if(!live){ toast('⏰ 공연 시간이 아니에요 (11·14·16시)'); return; } CG.watch({title:'무예24기 시범',emoji:'🗡️',dur:10000,frames:[['🥁','북소리가 울리며 시범단 입장!'],['⚔️','쌍검 시연'],['🏹','기창·마상재 시범'],['🐎','말 위의 곡예 마상재!'],['👏','관람객 박수 갈채']]},function(){ CG.reward({bells:200,buff:['luck',20]}); toast('🍀 행운 버프 20분 · 🔔 +200'); }); }},{t:'❓ 정조와 행궁 퀴즈',f:function(){ CG.quiz({title:'행궁 퀴즈',emoji:'👑',qs:QZ.hwaseong,n:3},function(ok,n){ CG.reward({bells:ok*150}); res('퀴즈 결과',['정답 '+ok+' / '+n,'🔔 +'+(ok*150)]); }); }}]); });
  feat('geojung',-12,486,2.2,2.2); spot('suw_geo',-12,483.4,2.6,'⚙️ 거중기로 돌 올리기',function(){ CG.rounds({title:'거중기 체험',emoji:'⚙️',rounds:3,w:0.26,speed:0.0016,hint:'도르래가 알맞게 감길 때 “당겨!”',btn:'⚙️ 당겨!',labels:['첫 번째 돌','두 번째 돌','큰 돌 올리기'],perfect:'💯 쑥 올라갔어요',ok:'👍 올라갔어요',miss:'😅 줄이 미끄러졌어요'},function(hits,n){ var b=hits*160; CG.reward({bells:b}); res('거중기 결과',['돌 '+hits+' / '+n+' 올림','🔔 +'+b+(hits===n?'<br>정약용도 감탄!':'')],'⚙️'); }); });
  feat('yeonmu',17,556,3,1.5); spot('suw_arch',17,552.6,2.6,'🏹 연무대 활쏘기',function(){ CG.rounds({title:'국궁 체험',emoji:'🏹',rounds:5,w:0.2,speed:0.0022,hint:'과녁 중앙(진한 초록)에 맞춰 “쏘기!”',btn:'🏹 쏘기!',perfect:'🎯 관중(명중 한가운데)!',ok:'🏹 과녁에 맞았어요',miss:'💨 빗나갔어요'},function(hits,n,good){ var b=hits*90+good*60; var nb=bestOf('archery',good*10+hits); CG.reward({bells:b,stamp:'archery',token:hits>=4?1:0}); res('국궁 결과',['적중 '+hits+' / '+n+' · 관중 '+good,'🔔 +'+b+(hits>=4?' · 🎟️ +1':'')+(nb?'<br>신기록!':'')],'🏹'); }); });
  feat('chicken2',0,575.8,1.9,1.4); spot('suw_chicken',0,cz0-3.2,2.6,'🍗 통닭거리 (튀기기 · 먹기)',function(){ menu('수원 통닭거리','🍗','1970년대부터 이어진 수원 통닭거리! 후라이드와 양념, 직접 튀겨볼 수도 있어요.',[{t:'👨‍🍳 통닭 튀기기 체험',c:'g',f:function(){ CG.rounds({title:'통닭 튀기기',emoji:'🍗',rounds:3,w:0.22,speed:0.0019,bg:'#f4d89a',hint:'기름 온도가 딱 맞을 때 “건져!”',btn:'🍗 건져!',labels:['반죽 입히기','튀기기 (1차)','바삭하게 마무리'],perfect:'🍗 황금빛 바삭!',ok:'🍗 괜찮아요',miss:'🔥 너무 탔어요'},function(hits,n,good){ var b=hits*140+good*80; CG.reward({bells:b,stamp:'chicken',buff:hits>=2?['rich',15]:null}); res('통닭 완성!',['성공 '+hits+' / '+n+' (완벽 '+good+')','🔔 +'+b+(hits>=2?'<br>💰 부자 버프 15분!':'')],'🍗'); }); }},{t:'🍽️ 통닭 먹으러 가기',f:function(){ CG.eat({title:'통닭집 메뉴',emoji:'🍗',stamp:'chicken',menu:[['후라이드 통닭','🍗',300,'옛날 가마솥 방식, 바삭!',['forage',20]],['양념 통닭','🌶️',320,'달콤매콤한 수원식 양념',['forage',20]],['치킨 + 생맥주 세트','🍺',420,'수원 통닭거리 정석',['rich',15]]]}); }}]); });
  feat('chicken0',-14,575.8,1.9,1.4); spot('suw_galbi',-14,cz0-3.2,2.4,'🥩 수원왕갈비 식당',function(){ CG.eat({title:'수원왕갈비',emoji:'🥩',sub:'큼직한 통갈비 구이! 수원을 대표하는 음식이에요.',menu:[['수원왕갈비 1대','🥩',400,'한 대에 손바닥만한 갈비',['rich',20]],['왕갈비탕','🍲',300,'진한 국물',['calm',20]],['냉면 사리','🍜',160,'식사의 마무리',['forage',15]]]}); });
  feat('chicken4',14,575.8,1.9,1.4); spot('suw_market',14,cz0-3.2,2.4,'🛒 팔달문시장 · 지동시장',function(){ CG.eat({title:'팔달문 시장 먹거리',emoji:'🛒',sub:'수원의 전통시장 간식!',menu:[['지동시장 순대','🍢',160,'피순대와 순대 모둠',['forage',15]],['옛날 떡볶이','🌶️',120,'고추장 맛이 진해요',['forage',15]],['꿀호떡','🥞',100,'따끈하게 달콤',['sweet',15]],['수원 막걸리 한 잔','🍶',180,'지평선 근처 지역 막걸리',['calm',15]]]}); });
  feat('wolhwa',-47,518,2.4,2.4); spot('suw_wolhwa',-47,515,2.8,'🏮 월화원에서 차 한잔',function(){ CG.eat({title:'월화원 찻집',emoji:'🏮',sub:'중국 광둥식 정원에서 차를 즐겨요.',menu:[['오미자차','🍵',140,'다섯 가지 맛이 어우러져요',['calm',20]],['대추차','🍵',120,'달콤하고 따뜻해요',['calm',20]],['월병','🥮',160,'속이 꽉 찬 중국 과자',['sweet',15]]]}); });
  /* KT 타격 */
  feat('kt_park',46,544,10,.8); spot('suw_kt',46,538,3.0,'⚾ KT 위즈파크 타격 체험',function(){ CG.rounds({title:'KT 위즈파크 타격',emoji:'⚾',rounds:5,w:0.17,speed:0.0030,bg:'#9ac88a',hint:'공이 홈플레이트를 지날 때 “휘둘러!”',btn:'⚾ 휘둘러!',perfect:'💥 홈런!!',ok:'⚾ 안타!',miss:'💨 헛스윙'},function(hits,n,good){ var b=hits*70+good*180; var nb=bestOf('kt',good*10+hits); CG.reward({bells:b,stamp:'kt',token:good>=2?1:0}); res('타격 결과',['안타 '+hits+' · 홈런 '+good,'🔔 +'+b+(good>=2?' · 🎟️ +1':'')+(nb?'<br>신기록!':'')],'⚾'); }); });
  /* 월드컵경기장 PK */
  feat('wc_stadium',46,574,11,.8); spot('suw_pk',46,558,3.0,'⚽ 월드컵경기장 페널티킥',function(){ CG.rounds({title:'페널티킥',emoji:'⚽',rounds:5,w:0.2,speed:0.0027,bg:'#7ac86a',hint:'골대 구석(초록)으로 “슛!”',btn:'⚽ 슛!',perfect:'🥅 골대 구석 노린 골!',ok:'⚽ 골!',miss:'🧤 막혔어요',labels:['왼쪽 위','가운데','오른쪽 아래','왼쪽 아래','오른쪽 위']},function(hits,n,good){ var b=hits*100+good*100; CG.reward({bells:b,stamp:'pk',token:hits===n?1:0}); res('페널티킥 결과',['골 '+hits+' / '+n+' · 구석 '+good,'🔔 +'+b+(hits===n?' · 🎟️ +1 (전부 성공!)':'')],'⚽'); }); });
  /* 광교호수 러닝 */
  var gr=[]; for(var q=0;q<8;q++){ var an=q/8*PI*2; gr.push([-46+Math.cos(an)*10.2,558+Math.sin(an)*10.2,'호수 '+(q+1)+'/8']); } gr.push([gr[0][0],gr[0][1],'골인!']);
  feat(); spot('suw_run',-46,547,2.6,'🏃 광교호수 러닝 (한 바퀴)',function(){ CG.course('gwanggyo','광교호수 러닝',gr,{limit:300,done:function(secs,nb){ var b=Math.max(50,360-secs*2); CG.reward({bells:b}); res('러닝 완주!',['⏱ '+T2.fmt(secs)+(nb?' (신기록!)':''),'🔔 +'+b],'🏃'); }}); });
}, update:function(dt,G){ if(this._r) this._r.visible=G.state().MODE==='hub'; } });

/* ═════════════ 🌆 서울 ═════════════ */
var SEO={z:592};
var locks=function(){ var cz=CZ(); cz.locks=cz.locks||[]; return cz.locks; };
G3.register('cities_seoul',{ build:function(G){ var root=new T.Group(); root.name='seoul'; G.scene.add(root); this._r=root; var z0=SEO.z; var self=this;
  T2.world.extend(735);
  land(6,70,z0-8,z0+12.2,[]); land(6,70,z0+26.8,z0+150,[]); var lnd=new T.Mesh(new T.PlaneGeometry(140,150),G.mat(0xc8c8c0,{roughness:1})); lnd.rotation.x=-PI/2; lnd.position.set(0,0.02,z0+68); root.add(lnd);
  var grass=new T.Mesh(new T.PlaneGeometry(140,16),G.mat(0x8ac868,{roughness:1})); grass.rotation.x=-PI/2; grass.position.set(0,0.03,z0-1); root.add(grass);
  /* 정류장 */
  (function(){ var g=grp(root); bx(g,0x6a6a72,-1.4,1.2,z0+2.5,0.12,2.4,0.12); bx(g,0x6a6a72,1.4,1.2,z0+2.5,0.12,2.4,0.12); bx(g,0x2a6ac8,0,2.45,z0+2.5,3.2,0.14,1.4); bx(g,0xcfe4f6,0,1.3,z0+3.05,2.6,1.6,0.05); plate(g,'🚌 마을버스','서울 한강공원 · 도심','#2a6ac8',2.6,0.6,0,2.95,z0+2.2,PI); padRing(g,0,z0+0.5,0x2a6ac8,0.03); bake(g); })();
  T2.bus.add('seoul',{name:'서울 (한강공원 · 도심)',emoji:'🌆',x:0,z:z0+0.5,maxZ:735,desc:'N서울타워 · 광화문 · 롯데타워 · DDP · 명동 · 홍대 · 한강 · 북촌'});
  spot('bus_seoul',0,z0+0.5,2.0,'🚌 마을버스 타기',function(){ T2.bus.open(); });
  /* 한강: z 604..620, 중앙(x=0) 한강대교 */
  var RV=new T.Mesh(new T.PlaneGeometry(140,15),G.mat(0x4a8ac8,{roughness:0.2,metalness:0.1})); RV.rotation.x=-PI/2; RV.position.set(0,0.05,z0+19.5); root.add(RV); self._rv=RV; COL.water(function(x,zq){ return zq>z0+12.2&&zq<z0+26.8&&Math.abs(x)>3.6; });
  var BR=grp(root); bx(BR,0x9a9aa2,0,0.25,z0+19.5,7,0.5,17); bx(BR,0xc8c8d0,-3.4,1.0,z0+19.5,0.3,1.0,17); bx(BR,0xc8c8d0,3.4,1.0,z0+19.5,0.3,1.0,17); for(var bq=0;bq<6;bq++){ cy(BR,M(0xe8e8f0),-3.4,2.5,z0+13+bq*2.6,0.08,3.6); cy(BR,M(0xe8e8f0),3.4,2.5,z0+13+bq*2.6,0.08,3.6); } COL.bridge(0,z0+19.5,3.6,9);
  plate(BR,'🌉 한강대교','한강 · 서울의 중심','#2a6ac8',3.0,0.7,0,5.0,z0+12,PI);
  /* 한강공원 (남쪽 강변): 라면 · 자전거 · 돗자리 */
  var HR=grp(root); [[-22,z0+5],[-12,z0+9],[18,z0+6],[28,z0+9]].forEach(function(q,i){ bx(HR,[0xe85a6a,0x5ab8e8,0xf0c040,0x8ad06a][i],q[0],0.07,q[1],3.4,0.06,3.4); sp(HR,M(0xffe4b8),q[0],0.3,q[1],0.35,0.3,0.35); }); bx(HR,0xf0e0d0,-30,0.6,z0+7,3,1.2,2.4); plate(HR,'🍜 한강 편의점','라면 · 치킨 배달','#2a8a4a',2.8,0.6,-30,2.2,z0+5.7,PI); COL.box(-30,z0+7,1.7,1.4);
  for(var ft=0;ft<3;ft++) tree(HR,-40+ft*5,z0+9,1.0,0x4aa84e);
  /* 도심 구역: 블록형 건물 */
  feat(); var CT=grp(root); function tower(x,z,w,d,hgt,col,win,tid){ if(tid){ var to=SOF(tid,x,z,w/2,d/2); x+=to[0]; z+=to[1]; } bx(CT,col,x,hgt/2,z,w,hgt,d); for(var f=1;f<Math.floor(hgt/3);f++) bx(CT,win||0xcfe4f6,x,f*3,z+d/2+0.02,w*0.9,1.0,0.05); COL.box(x,z,w/2,d/2); }
  [[-56,z0+32,6,6,14],[-56,z0+42,6,6,18],[-48,z0+34,5,5,10],[56,z0+54,7,6,16],[58,z0+66,6,6,22],[-56,z0+60,6,6,12],[-56,z0+72,6,6,20],[56,z0+34,6,6,20],[22,z0+34,5,5,13],[-8,z0+36,5,5,15]].forEach(function(b,i){ tower(b[0],b[1],b[2],b[3],b[4],[0xd8d0c0,0xb0b8c8,0xe0d8d0,0x9aa8b8][i%4],['s_arcade','s_noraebang','s_escape','s_cinema','s_jjim','s_bowl','s_book','s_pc','s_cafe','s_lib'][i]); });
  /* 롯데월드타워(동, 가장 높음) */
  feat('lotte',50,z0+44,2.6,2.6); var LT=grp(root), lx=50, lz=z0+44; for(var lv=0;lv<10;lv++){ var tw=4.6-lv*0.36; bx(LT,0x9ab8d8,lx,3+lv*3.4,lz,tw,3.4,tw); bx(LT,0xcfe4f6,lx,3+lv*3.4,lz+tw/2+0.02,tw*0.9,2.6,0.05); } cn(LT,M(0x8aa8c8),lx,38,lz,0.5,4); bx(LT,0xffd24a,lx,36,lz,2.0,0.4,2.0); plate(LT,'🏙️ 롯데월드타워','서울스카이 123층','#2a5a98',3.4,0.8,lx,3.6,lz-4.6,PI); COL.box(lx,lz,2.6,2.6);
  /* DDP(동) 곡선 흰 건물 + LED 장미 */
  feat('ddp_hall',40,z0+78,10,5.5); var DD=grp(root), dx0=40, dz0=z0+78; var dm=new T.Mesh(new T.SphereGeometry(1,24,16),G.mat(0xe8eaf0,{roughness:0.35,metalness:0.2})); dm.scale.set(10,3.4,6); dm.position.set(dx0,3.3,dz0); DD.add(dm); dm.userData.keep=1; var dm2=dm.clone(); dm2.scale.set(6,2.6,5); dm2.position.set(dx0+6,2.4,dz0+4); DD.add(dm2); for(var li=0;li<40;li++){ var a=li*0.5; sp(DD,EM(li%2?0xff6aa8:0x6ad8ff,1.2),dx0-14+(li%8)*1.1,0.3+Math.floor(li/8)*0.12,dz0-8+Math.floor(li/8)*1.0,0.07,0.07,0.07); } plate(DD,'🌀 DDP','동대문디자인플라자','#5a6a88',3.4,0.7,dx0,6.6,dz0-4,PI); COL.box(dx0,dz0,10,5.5);
  /* 명동 거리 (중앙-동 상업가) */
  feat(); var MD=grp(root), mx=18, mz=z0+36; plate(MD,'🥢 명동','길거리 음식 거리','#d8452a',3.6,0.8,mx-2,5.0,mz-4,PI); [[-4,-1],[0,-1],[4,-1],[8,-1]].forEach(function(q,i){ bx(MD,[0xf0c040,0xe85a2a,0x8ad06a,0xf09ac8][i],mx+q[0]-1,1.0,mz+q[1],2.4,2.0,1.6); bx(MD,0xffffff,mx+q[0]-1,2.2,mz+q[1]-0.1,2.7,0.3,1.9); sp(MD,M(0xe8a030),mx+q[0]-1,2.55,mz+q[1],0.32,0.3,0.3); COL.box(mx+q[0]-1,mz+q[1]+0.4,1.4,1.0); });
  /* 홍대 거리 (서): 버스킹 무대 */
  var HD=grp(root), hx=-36, hz=z0+40; bx(HD,0x4a3a6a,hx,0.35,hz,10,0.7,5); bx(HD,0x2a2040,hx,2.5,hz+2.5,10,4.4,0.3); for(var sl=0;sl<6;sl++){ sp(HD,EM([0xff4a8a,0x4aa8ff,0xffd24a][sl%3],1.2),hx-4+sl*1.6,4.2,hz+2.2,0.2,0.2,0.2); } bx(HD,0x8a8aa8,hx-2,1.3,hz,0.15,1.8,0.15); bx(HD,0x2a2a30,hx-2,0.92,hz,0.5,0.8,0.4); cy(HD,M(0x3a2a20),hx+2,1.1,hz,0.35,0.9); plate(HD,'🎸 홍대 버스킹존','거리 공연','#6a3aa8',3.2,0.7,hx,5.8,hz-1,PI); COL.box(hx,hz,5,2.5);
  /* 남산 + N서울타워 (중앙 언덕) */
  feat('nseoul',-4,z0+66,1.6,.9); var NS=grp(root), nx=-4, nz=z0+66; var hill=new T.Mesh(new T.SphereGeometry(1,24,12,0,PI*2,0,PI/2),G.mat(0x6ab058,{roughness:1})); hill.scale.set(15,5,15); hill.position.set(nx,0,nz); NS.add(hill); hill.userData.keep=1; cy(NS,M(0xe8e8f0),nx,11,nz,0.55,13); cy(NS,M(0xd0d4e8),nx,9,nz,1.4,0.5); sp(NS,M(0xe8e8f4),nx,15.4,nz,1.9,0.8,1.9); cy(NS,M(0xc8c8d8),nx,17.6,nz,0.15,4.4); plate(NS,'🗼 N서울타워','남산 · 사랑의 자물쇠','#2a2a50',3.4,0.7,nx,5.4,nz-6.8,PI); COL.circle(nx,nz,1.6);
  /* 자물쇠 울타리 */
  var FN=new T.Group(); FN.position.set(FO[0],0,FO[1]); root.add(FN); this._fence=FN; bx(FN,0x6a6a78,nx-3.6,1.0,nz-9,6.6,2.0,0.15); bx(FN,0x6a6a78,nx+3.6,1.0,nz-9,6.6,2.0,0.15); this._lockN=-1; this._nx=nx; this._nz=nz-8.9;
  /* 광화문 · 광장 (북쪽 끝) */
  feat(); var GW=grp(root), gz=z0+130; bx(GW,0x8a8a82,-6,1.8,gz,5.4,3.6,3.0); bx(GW,0x8a8a82,6,1.8,gz,5.4,3.6,3.0); bx(GW,0x8a8a82,0,4.2,gz,18,1.8,3.0); bx(GW,0x4a3a2c,0,1.0,gz,6.6,2.0,1.6); pavilion(GW,0,5.1,gz,16,3.4,0,0xb8362e); bx(GW,0xd8c49a,0,7.7,gz+7,20,4,6); tiled(GW,0,10,gz+7,20,6,0); plate(GW,'👑 광화문','경복궁 정문','#8a3a2a',3.4,0.8,0,12.5,gz-2,PI); COL.box(-6,gz,2.9,1.6); COL.box(6,gz,2.9,1.6); COL.box(0,gz+7,10,3);
  var SJ=grp(root), sx=-9, sz=z0+112; bx(SJ,0x6a6a72,sx,0.7,sz,2.4,1.4,2.4); bx(SJ,0xb08a3a,sx,2.1,sz,1.2,2.2,1.0); sp(SJ,M(0xb08a3a),sx,3.4,sz,0.5,0.6,0.5); COL.circle(sx,sz,1.8); var YS=grp(root), yx=9; bx(YS,0x6a6a72,yx,0.9,sz,2.4,1.8,2.4); bx(YS,0x8a6a3a,yx,3.1,sz,1.2,3.0,1.0); sp(YS,M(0x8a6a3a),yx,5.0,sz,0.5,0.7,0.5); COL.circle(yx,sz,1.8);
  /* 북촌 한옥 (서쪽 언덕 마을) */
  feat(); var BK=grp(root); var bko=SOF('bukchon_hanok',-48,z0+78,3.2,2.4); [[-48,z0+78],[-48,z0+90],[-56,z0+84],[-48,z0+102],[-56,z0+96]].forEach(function(q0,i){ var q=i===0?[q0[0]+bko[0],q0[1]+bko[1]]:q0; bx(BK,0xe0d4b8,q[0],1.2,q[1],6,2.4,4.4); bx(BK,0x6a4a30,q[0],0.15,q[1],6.2,0.3,4.6); tiled(BK,q[0],2.6,q[1],6,4.4,0); COL.box(q[0],q[1],3.2,2.4); (window.BUKCHON=window.BUKCHON||[]).push([q[0],q[1]]); }); plate(BK,'🏘️ 북촌 한옥마을','골목 탐방 코스','#6a4a30',3.4,0.7,-40,3.6,z0+70,PI);
  /* 가로수 */ for(var k=0;k<40;k++){ var tx=-62+T2.hash(k*3+1)*124, tz=z0+28+T2.hash(k*7+2)*110; if(Math.abs(tx)<7||Math.hypot(tx-nx,tz-nz)<18||Math.abs(tx-18)<14&&Math.abs(tz-(z0+30))<8||tx<-30&&tz>z0+34&&tz<z0+46||tx<-44&&tz>z0+72||tx>34&&tz>z0+38||tz>z0+104&&Math.abs(tx)<14) continue; tree(root,tx,tz,0.8+T2.hash(k)*0.4,k%4?0x4aa84e:0xe8a0b8); }
  bake(BR); bake(HR); bake(CT); bake(LT); bake(DD); bake(MD); bake(HD); bake(GW); bake(SJ); bake(YS); bake(BK);
  /* ── 스팟 ── */
  spot('seo_ramen',-22,z0+7,2.6,'🍜 한강 라면 끓이기',function(){ menu('한강공원 라면','🍜','한강에서 먹는 컵라면은 서울의 낭만! 직접 끓여 보세요.',[{t:'🍜 라면 끓이기 (3단계)',c:'g',f:function(){ CG.rounds({title:'한강 라면 끓이기',emoji:'🍜',rounds:3,w:0.24,speed:0.0018,bg:'#f4e4b0',hint:'타이밍을 맞춰요',btn:'🍜 지금!',labels:['물 끓이기','면 넣기','불 끄고 계란 투하'],perfect:'🍜 꼬들꼬들 완벽!',ok:'🍜 먹을 만해요',miss:'🫠 퍼졌어요'},function(hits,n,good){ var b=hits*100+good*60; CG.reward({bells:b,stamp:'han',buff:hits>=2?['forage',25]:null}); res('한강 라면 완성',['성공 '+hits+' / '+n,'🔔 +'+b+(hits>=2?'<br>⚡ 활력 버프 25분!':'')],'🍜'); }); }},{t:'🍗 치킨 배달시키기',f:function(){ CG.eat({title:'한강 치킨 배달',emoji:'🍗',stamp:'han',menu:[['한강 치킨','🍗',360,'강바람과 함께!',['rich',15]],['컵라면 + 삼각김밥','🍙',140,'편의점 조합',['forage',15]],['음료수','🥤',80,'시원하게',['calm',10]]]}); }}]); });
  spot('seo_bike',18,z0+7.5,2.6,'🚲 한강 자전거 (여의도 코스)',function(){ var pts=[[24,z0+4,'1/5'],[10,z0+10,'2/5'],[-6,z0+4,'3/5'],[-22,z0+10,'4/5'],[-34,z0+5,'5/5'],[24,z0+4,'출발점 복귀']]; CG.course('hanbike','한강 자전거길',pts,{limit:240,done:function(secs,nb){ var b=Math.max(60,300-secs*2); CG.reward({bells:b,buff:['forage',15]}); res('라이딩 완주!',['⏱ '+T2.fmt(secs)+(nb?' (신기록!)':''),'🔔 +'+b],'🚲'); }}); });
  spot('seo_mat',-12,z0+9,2.4,'🧺 돗자리 피크닉 (멍때리기)',function(){ CG.watch({title:'한강 멍때리기',emoji:'🧺',dur:9000,frames:[['🌇','돗자리를 펴요'],['🌉','한강대교가 반짝반짝'],['🛶','유람선이 지나가요'],['🍃','강바람이 솔솔']]},function(){ X.setBuff('calm',25); st('cityAct'); save(); toast('🌸 평온 버프 25분!'); }); });
  spot('seo_myeong',mx+4,mz-3.4,2.6,'🥢 명동 길거리 음식',function(){ CG.eat({title:'명동 먹거리',emoji:'🥢',stamp:'myeong',sub:'명동 길거리 대표 간식!',menu:[['호떡','🥞',100,'쫀득한 씨앗호떡',['sweet',15]],['계란빵','🍞',100,'따끈한 노른자',['sweet',15]],['닭꼬치','🍢',130,'숯불향 가득',['forage',15]],['떡볶이','🌶️',120,'매콤달콤',['forage',15]],['명동 칼국수','🍜',220,'명동교자 스타일',['rich',15]]]}); });
  feat(); spot('seo_hong',hx,hz-4.4,2.8,'🎸 홍대 버스킹 공연',function(){ CG.rhythm({title:'홍대 버스킹',emoji:'🎸',secs:20,gap:0.5,speed:200},function(hit,tot,best){ var acc=tot?hit/tot:0, tips=Math.round(acc*500)+best*10; CG.reward({bells:tips,stamp:'hong',token:acc>=0.8?1:0}); var nb=bestOf('hong',hit); res('버스킹 공연 끝!',['적중 '+hit+'/'+tot+' ('+Math.round(acc*100)+'%) · 콤보 '+best,'관객 팁 🔔 +'+tips+(acc>=0.8?' · 🎟️ +1':'')+(nb?'<br>신기록!':'')],'🎸'); }); });
  feat('ddp_hall',40,z0+78,10,5.5); spot('seo_ddp',dx0-6,dz0-7,2.8,'🌀 DDP 전시 · LED 장미정원',function(){ menu('동대문디자인플라자','🌀','자하 하디드가 설계한 곡선의 건축물! 야간에는 LED 장미정원이 켜져요.',[{t:'🖼️ 미디어아트 관람',f:function(){ CG.watch({title:'DDP 전시',emoji:'🌀',dur:9000,frames:[['🌀','곡선 외벽을 따라 걸어요'],['🎨','디자인 전시장 입장'],['💡','미디어 아트가 천장을 가득 채워요'],['🌹','LED 장미정원이 반짝여요']]},function(){ T2.stamp('ddp'); CG.reward({bells:150}); toast('🔔 +150'); }); }},{t:'📸 포토 스팟 (사진 모드 열기)',f:function(){ T2.stamp('ddp'); if(Z.startCam) Z.startCam(); else toast('📱 너굴폰 → 사진 탭에서 찍어요'); }}]); });
  feat('lotte',50,z0+44,2.6,2.6); spot('seo_lotte',lx,lz-7,3.0,'🏙️ 롯데월드타워 전망대',function(){ CG.watch({title:'서울스카이 엘리베이터',emoji:'🏙️',dur:11000,frames:[['🛗','1층: 엘리베이터 탑승'],['🔼','🔼 40층… 귀가 먹먹해요'],['🔼','🔼 80층… 서울이 점점 작아져요'],['🌆','🌆 117층 전망대 도착! (555m)'],['🏙️','발밑 유리 바닥 SKY DECK']]},function(){ var n=T2.hour(); T2.stamp('lotte'); CG.reward({bells:300,buff:['luck',20]}); toast('🏙️ '+(n>=18||n<6?'야경이 정말 멋져요!':'낮의 서울이 한눈에!')+' 🍀 행운 20분 · 🔔 +300'); }); });
  feat('nseoul',-4,z0+66,1.6,.9); spot('seo_tower',nx,nz-9.8,3.0,'🗼 N서울타워 · 사랑의 자물쇠',function(){ T2.stamp('seoul_tower'); var cnt=locks().length; menu('N서울타워','🗼','남산 정상의 전망대. 연인·친구와 사랑의 자물쇠를 걸어요. (마을 사람들이 건 자물쇠 '+cnt+'개)',[{t:'🔒 자물쇠 걸기 (소원 적기)',c:'g',f:function(){ lockDlg(self); }},{t:'🌃 전망대 올라가기',f:function(){ CG.watch({title:'N서울 전망대',emoji:'🗼',dur:8000,frames:[['🚡','남산 케이블카를 타요'],['🗼','타워에 도착'],['🌆','서울 전경이 한눈에'],['✨','야경이 보석 같아요']]},function(){ CG.reward({bells:120}); toast('🔔 +120'); }); }}]); });
  feat(); spot('seo_gwang',0,gz-4.4,3.2,'👑 광화문 수문장 교대식',function(){ var live=CG.show({times:[10,14],len:0.7}); menu('광화문','👑','경복궁 정문. 수문장 교대식은 10시·14시에 열려요. 세종대왕·이순신 동상이 지켜보는 광장이에요.',[{t:'🎺 수문장 교대식 관람'+(live?' (진행 중!)':' (10·14시)'),c:live?'g':'k',f:function(){ if(!live){ toast('⏰ 교대식은 10시·14시에 열려요'); return; } CG.watch({title:'수문장 교대식',emoji:'🎺',dur:10000,frames:[['🥁','북소리와 함께 행렬 입장'],['🎺','취타대 연주'],['📜','“문을 열어라!” 인계 의식'],['⚔️','수문장 교대 완료'],['👏','관람객과 기념 촬영']]},function(){ T2.stamp('gwang'); CG.reward({bells:250,buff:['luck',20]}); toast('🍀 행운 20분 · 🔔 +250'); }); }},{t:'❓ 한글·조선 역사 퀴즈',f:function(){ CG.quiz({title:'광화문 퀴즈',emoji:'👑',qs:QZ.gwang,n:3},function(ok,n){ CG.reward({bells:ok*140}); res('퀴즈 결과',['정답 '+ok+' / '+n,'🔔 +'+(ok*140)]); }); }}]); });
  feat('bukchon_hanok',-48,z0+78,3.2,2.4); spot('seo_buk',-44,z0+80,2.8,'🏘️ 북촌 한옥 골목 탐방',function(){ T2.stamp('bukchon'); var pts=[[-44,z0+84,'가회동'],[-44,z0+96,'한옥 골목 중간'],[-52,z0+90,'전망 포인트'],[-44,z0+108,'북촌 끝 골목'],[-44,z0+80,'출발점 복귀']]; CG.course('bukchon','북촌 골목 탐방',pts,{limit:240,done:function(secs,nb){ var b=Math.max(60,280-secs); CG.reward({bells:b,buff:['calm',20]}); res('북촌 탐방 완료',['⏱ '+T2.fmt(secs)+(nb?' (신기록!)':''),'🔔 +'+b+' · 🌸 평온 20분'],'🏘️'); }}); });
  feat(); spot('seo_lap',3,z0+26,2.6,'🌆 서울 명소 한 바퀴 (코스)',function(){ var pts=[[mx,mz+4,'명동','myeong'],[hx+6,hz+5,'홍대','hong'],[nx,nz-9,'남산타워','seoul_tower'],[0,gz-3.8,'광화문','gwang'],[lx,lz-7.5,'롯데월드타워','lotte'],[dx0-5,dz0-6,'DDP','ddp']]; CG.course('seoul_lap','서울 명소 한 바퀴',pts,{limit:420,done:function(secs,nb){ var b=Math.max(300,900-secs*2); CG.reward({bells:b,stamp:'seoul_all',token:2}); res('서울 한 바퀴 완주!',['⏱ '+T2.fmt(secs)+(nb?' (신기록!)':''),'🔔 +'+comma(b)+' · 🎟️ +2'],'🌆'); }}); });
}, update:function(dt,G){ if(!this._r) return; this._r.visible=G.state().MODE==='hub'; var L=locks(); if(this._lockN!==L.length&&this._fence){ this._lockN=L.length; rebuildLocks(this); } if(this._rv) this._rv.material.color.setHex(0x4a8ac8); } });
/* 자물쇠: 울타리에 최대 80개 표시 */
function rebuildLocks(self){ var F=self._fence; for(var i=F.children.length-1;i>=0;i--){ var c=F.children[i]; if(c.userData&&c.userData.lock) { F.remove(c); } } var L=locks().slice(-80); L.forEach(function(l,i){ var col=[0xe8453f,0xf0c040,0x5ab8e8,0x8ad06a,0xf09ac8,0xc8a0f0][i%6]; var c=i%20, rw=Math.floor(i/20); var m=new T.Mesh(new T.BoxGeometry(0.28,0.34,0.1),T2.M(col)); m.position.set(self._nx-6.4+c*0.68,0.45+rw*0.42,self._nz); m.userData.lock=1; F.add(m); }); }
function lockDlg(self){ T2.modal('🔒 사랑의 자물쇠',function(el,api){ el.appendChild(h('div','font-size:12px;color:#8a7a64;margin-bottom:8px;line-height:1.5','자물쇠에 소원을 적어 걸어요. 한 번 걸면 영원히 남아요! (최대 24자)')); var inp=document.createElement('input'); inp.maxLength=24; inp.placeholder='예: 우리 모두 건강하기'; inp.style.cssText='width:100%;box-sizing:border-box;padding:10px;border:2px solid #f0e2c8;border-radius:10px;font:700 14px "Noto Sans KR",system-ui,sans-serif'; el.appendChild(inp); var gb=T2.btn('🔒 걸기 (무료)','g',function(){ var s=inp.value.trim(); if(!s){ toast('소원을 적어 주세요'); return; } locks().push({w:s,t:Date.now()}); T2.stamp('lock'); st('cityAct'); save(); T2.confetti(10); toast('🔒 자물쇠를 걸었어요!'); api.close(); }); gb.style.marginTop='10px'; el.appendChild(gb); var lst=locks().slice(-6).reverse(); if(lst.length){ el.appendChild(h('div','margin-top:10px;font-size:12px;font-weight:800','최근 자물쇠')); lst.forEach(function(l){ el.appendChild(h('div','font-size:12px;color:#6a5a44;padding:3px 0','🔒 '+l.w.replace(/</g,'&lt;'))); }); } el.appendChild(T2.btn('닫기','k',api.close)); }); }

CG.land=land; CG.menu=menu; CG.res=res; CG.bestOf=bestOf; CG.QZ=QZ; CG.lockDlg=function(){ lockDlg(null); }; CG.locks=locks; CG.spot=spot;
/* ═════════════ 🏃 동탄 활동 ═════════════ */
G3.register('cities_dongtan',{ build:function(G){
  function lcx(u){ return 54+1.8*u*u; } function lhw(u){ var a=Math.abs(u); if(a>=1) return 0; return 8.0*Math.pow(1-u*u,0.45)*(1+0.12*Math.sin(3.2*u)); }
  var jp=[]; for(var i=0;i<=10;i++){ var u=-0.9+1.8*i/10, z=128+32*u; jp.push([lcx(u)-lhw(u)-3.2,z,'서쪽 둘레 '+(i+1)]); } for(var j=10;j>=0;j--){ var u2=-0.9+1.8*j/10, z2=128+32*u2; jp.push([lcx(u2)+lhw(u2)+3.2,z2,'동쪽 둘레 '+(11-j)]); } jp.push([jp[0][0],jp[0][1],'골인!']);
  spot('dt_jog',39.4,90.4,2.4,'🏃 동탄 호수공원 러닝 (한 바퀴)',function(){ menu('호수공원 러닝','🏃','동탄호수공원은 국내 최대급 인공호수공원이에요. 호숫가 산책로를 따라 한 바퀴 달려 보세요!',[{t:'🏃 한 바퀴 타임어택',c:'g',f:function(){ CG.course('dtjog','동탄 호수 러닝',jp,{limit:420,done:function(secs,nb){ var b=Math.max(100,520-secs); CG.reward({bells:b,stamp:'dt_jog',buff:['forage',25]}); res('러닝 완주!',['⏱ '+T2.fmt(secs)+(nb?' (신기록!)':''),'🔔 +'+b+' · ⚡ 활력 25분'],'🏃'); }}); }}]); });
  spot('dt_quiz',49.6,171.8,2.4,'📖 노작공원 문학 퀴즈',function(){ CG.quiz({title:'노작 홍사용 문학 퀴즈',emoji:'📖',qs:QZ.nojak,n:3},function(ok,n){ var b=ok*130; CG.reward({bells:b,stamp:ok===n?'dt_quiz':null}); res('퀴즈 결과',['정답 '+ok+' / '+n,'🔔 +'+b+(ok===n?'<br>도장 획득!':'')],'📖'); }); });
  spot('dt_shop',61.6,89.6,2.4,'🛍️ 동탄 상가 먹거리',function(){ CG.eat({title:'동탄 호수공원 푸드트럭',emoji:'🛍️',sub:'호수공원 앞 푸드트럭!',menu:[['수제 아이스크림','🍦',120,'호수 산책 후 달콤하게',['sweet',15]],['커피 한 잔','☕',130,'동탄 카페 거리',['forage',15]],['츄러스','🥨',100,'바삭 달콤',['sweet',15]]]}); });
}, update:function(){} });

/* ═════════════ 🌊 여수 활동 ═════════════ */
G3.register('cities_yeosu',{ build:function(G){
  spot('ys_kimchi',28,267,2.4,'🥬 돌산갓김치 담그기',function(){ menu('돌산갓김치','🥬','여수 돌산의 특산물! 갓을 다듬고 양념을 버무려 직접 담가 보세요.',[{t:'🥬 갓김치 담그기 (3단계)',c:'g',f:function(){ CG.rounds({title:'갓김치 담그기',emoji:'🥬',rounds:3,w:0.22,speed:0.0020,bg:'#cfe8b0',hint:'타이밍을 맞춰요',btn:'🥬 지금!',labels:['갓 썰기','양념 버무리기','항아리에 담기'],perfect:'🥬 완벽!',ok:'🥬 괜찮아요',miss:'😅 양념이 튀었어요'},function(hits,n,good){ var b=hits*130+good*70; CG.reward({bells:b,stamp:hits>=2?'ys_kimchi':null,buff:hits>=2?['rich',20]:null}); res('갓김치 완성',['성공 '+hits+' / '+n,'🔔 +'+b+(hits>=2?'<br>💰 부자 버프 20분!':'')],'🥬'); }); }},{t:'🍚 여수 한 상 먹기',f:function(){ CG.eat({title:'여수 한정식',emoji:'🍚',menu:[['돌산갓김치 정식','🥬',260,'톡 쏘는 갓김치와 따끈한 밥',['forage',20]],['게장 정식','🦀',420,'간장게장 · 양념게장',['rich',20]],['서대회무침','🐟',300,'여수 대표 회무침',['luck',15]]]}); }}]); });
  spot('ys_sun',8,282,2.6,'🌅 향일암 일출 보기',function(){ var hr=T2.hour(), ok=hr>=5&&hr<8.5; if(!ok){ toast('🌅 향일암 일출은 05시~08시에 볼 수 있어요 (지금 '+Math.floor(hr)+'시)'); return; } CG.watch({title:'향일암 일출',emoji:'🌅',dur:11000,frames:[['🌌','새벽, 금오산 암자에 올라요'],['🌊','수평선이 붉게 물들어요'],['🌅','해가 떠오릅니다!'],['🙏','소원을 빌어요'],['✨','바다가 황금빛으로 빛나요']]},function(){ T2.stamp('ys_sun'); CG.reward({bells:250,buff:['luck',30]}); toast('🍀 행운 30분 · 🔔 +250'); }); });
  spot('ys_row',13,247,2.6,'🚣 거북선 노 젓기 · 이순신 퀴즈',function(){ menu('거북선','🚣','임진왜란 때 이순신 장군이 이끈 돌격선. 노를 저어 보고 역사 퀴즈도 풀어 보세요.',[{t:'🚣 노 젓기 (리듬)',c:'g',f:function(){ CG.rhythm({title:'거북선 노 젓기',emoji:'🚣',secs:15,gap:0.6,speed:180,bg:'#1a3a5a'},function(hit,tot,best){ var acc=tot?hit/tot:0, b=Math.round(acc*400)+best*8; CG.reward({bells:b,stamp:acc>=0.6?'ys_row':null}); res('노 젓기 끝',['적중 '+hit+'/'+tot+' · 최고 콤보 '+best,'🔔 +'+b],'🚣'); }); }},{t:'❓ 이순신 · 여수 퀴즈',f:function(){ CG.quiz({title:'여수 퀴즈',emoji:'🐢',qs:QZ.yeosu,n:3},function(ok,n){ CG.reward({bells:ok*130}); res('퀴즈 결과',['정답 '+ok+' / '+n,'🔔 +'+(ok*130)]); }); }}]); });
  spot('ys_pocha',32,227,2.6,'🍢 여수 낭만포차 (17~24시)',function(){ var hr=T2.hour(); if(hr<17&&hr>=4){ toast('🍢 낭만포차는 저녁 17시부터 열어요 (지금 '+Math.floor(hr)+'시)'); return; } CG.eat({title:'낭만포차 거리',emoji:'🍢',stamp:'ys_pocha',sub:'밤바다를 보며 먹는 포차 음식!',menu:[['삼합(삼겹·갓김치·새우)','🥘',380,'여수식 삼합',['rich',20]],['해물삼합','🦐',460,'푸짐한 해산물',['luck',20]],['딱새우회','🦐',320,'여수 별미',['forage',20]],['여수 밤바다 한 잔','🍶',200,'낭만 가득',['calm',20]]]}); });
  spot('ys_busk',24,226,2.6,'🎤 여수 밤바다 버스킹',function(){ var hr=T2.hour(); CG.rhythm({title:'여수 밤바다 버스킹',emoji:'🎤',secs:18,gap:0.55,speed:190,bg:(hr>=18||hr<5)?'#0a1a3a':'#2a4a7a'},function(hit,tot,best){ var acc=tot?hit/tot:0, tips=Math.round(acc*420)+best*8; CG.reward({bells:tips}); res('공연 끝!',['적중 '+hit+'/'+tot+' ('+Math.round(acc*100)+'%)','팁 🔔 +'+tips],'🎤'); }); });
}, update:function(){} });
})();
