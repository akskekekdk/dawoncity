/* district_x.js — 산악·서부·남쪽 가장자리 특색 건물 20채 (모두 'dx_' 접두사, 전부 enterable)
 * 외관: 건물마다 병합 지오메트리(정점색) 1개 + 창문 발광 1개 + 간판 → 거리 컬링.
 * 내부: ROOM_BUILDERS[id] (+ id__up 위층, id__back 뒷공간) — XKIT(interiors_x.js) 사람/소품 키트 재사용.
 * 구역: 산 입구 마을(z 176~195) · 산중턱/정상(천문대·정자) · 북쪽 고개(사찰·버섯) · 성균관대 서쪽 캠퍼스 · 남쪽 관문.
 */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL) return;
window.ROOM_BUILDERS=window.ROOM_BUILDERS||{}; window.ROOM_PORTALS=window.ROOM_PORTALS||{}; window.ROOM_META=window.ROOM_META||{}; window.STORIES=window.STORIES||{};
window.WORLD_RESERVE=window.WORLD_RESERVE||[]; window.BLD_REG=window.BLD_REG||[];
var R=window.ROOM_BUILDERS;
function GHf(x,z){ return window.GH?GH(x,z):0; }

/* ═══════════ 건물 표 ═══════════
 * id,name,sub(간판 부제), x,z,hw,hd,h(벽높이), wall,roof,trim 색, rt(지붕형), ex(추가 요소 키), sg(간판색 [bg,fg])
 */
var BL=[
 // ── 산 입구 마을 (앞줄 z=181) ──
 {id:'dx_lodge',name:'산장 롯지 "곰터"',sub:'MOUNTAIN LODGE · 벽난로가 있는 통나무집',x:-40,z:181,hw:3.4,hd:2.7,h:3.0,wall:0x9a6a40,roof:0xb0452e,trim:0x5a3a22,rt:'gable',ex:'chimney,logs,porch',sg:['#4a2e1a','#ffe2a8']},
 {id:'dx_ranger',name:'산악 레인저 스테이션',sub:'RANGER STATION · 산불·조난 신고 119',x:-30,z:181,hw:2.8,hd:2.4,h:2.8,wall:0x6a9a6a,roof:0xe8903a,trim:0x3a5a3a,rt:'hip',ex:'mast,flag',sg:['#2f5a38','#fff']},
 {id:'dx_gear',name:'등산용품점 "봉우리"',sub:'OUTDOOR GEAR · 텐트 · 등산화 · 스틱',x:-20,z:181,hw:2.8,hd:2.3,h:2.6,wall:0xe8d8b8,roof:0xd8453a,trim:0xffffff,rt:'gable',ex:'awning,tentdeco',sg:['#b8332a','#fff']},
 {id:'dx_cablecar',name:'케이블카 승강장',sub:'CABLE CAR · 정상 전망대 ▲ 왕복 10분',x:-9,z:182,hw:3.2,hd:2.6,h:3.4,wall:0xdfe6ee,roof:0x4a8ac8,trim:0x2a5a98,rt:'flat',ex:'pylon,cabin',sg:['#1f4a7a','#ffe27a']},
 // ── 산 입구 마을 (뒷줄 z=191.5) ──
 {id:'dx_skirent',name:'스키 대여점',sub:'SKI RENTAL · 눈썰매 · 스노보드',x:-44,z:191.5,hw:2.6,hd:2.0,h:2.4,wall:0xcfe4f4,roof:0x3a6ab0,trim:0xffffff,rt:'gable',ex:'skis,awning',sg:['#2a5a9a','#fff']},
 {id:'dx_herb',name:'약초·산나물 가게',sub:'HERB SHOP · 산에서 캔 약초와 나물',x:-34,z:191.5,hw:2.4,hd:2.0,h:2.3,wall:0xd8e0b0,roof:0x7a9a4a,trim:0x5a7a3a,rt:'hip',ex:'herbs',sg:['#3a5a2a','#e8f0b0']},
 {id:'dx_apiary',name:'양봉원 "윙윙"',sub:'APIARY · 산꿀 · 벌집 · 프로폴리스',x:-24,z:191.5,hw:2.4,hd:2.0,h:2.3,wall:0xf4d868,roof:0x8a5a30,trim:0x4a3a1a,rt:'hip',ex:'hives',sg:['#6a4a10','#ffe27a']},
 {id:'dx_forge',name:'대장간 "쇠돌이"',sub:'BLACKSMITH · 호미 · 곡괭이 · 장검',x:-14,z:191.5,hw:2.6,hd:2.1,h:2.6,wall:0x8a8a92,roof:0x4a4a52,trim:0x2a2a30,rt:'gable',ex:'bigchimney,anvil',sg:['#2a2a30','#ff9a4a']},
 // ── 동쪽 평지 ──
 {id:'dx_tea',name:'폭포 찻집 "물소리"',sub:'WATERFALL TEA HOUSE · 폭포를 보며 차 한 잔',x:-11,z:207,hw:2.6,hd:2.2,h:2.6,wall:0xf0e4cc,roof:0x5a7a68,trim:0x6a4a30,rt:'hip',ex:'fall,lantern',sg:['#2f4a40','#cfeee0']},
 {id:'dx_onsen',name:'산속 온천 "김서린"',sub:'HOT SPRING · 유황 노천탕 · 찜질방',x:-2,z:218,hw:3.2,hd:2.6,h:2.8,wall:0xc8a878,roof:0x6a5a4a,trim:0x4a3a2a,rt:'gable',ex:'steam,rocks',sg:['#5a3a2a','#ffe2c0']},
 // ── 산 정상 ──
 {id:'dx_pavilion',name:'운해정 (정상 정자)',sub:'SUMMIT PAVILION · 구름 위의 쉼터',x:-34,z:215,hw:2.2,hd:2.0,h:2.2,wall:0xb8452e,roof:0x3a5a48,trim:0x8a2a1a,rt:'pagoda1',ex:'open',sg:['#3a2418','#ffd890']},
 {id:'dx_obs',name:'산정 천문대',sub:'SUMMIT OBSERVATORY · 별을 가장 가까이',x:-30,z:265,hw:2.6,hd:2.6,h:3.2,wall:0xf4f6fa,roof:0xdfe4ec,trim:0x7a8aa8,rt:'dome',ex:'slit',sg:['#1a2448','#bcd8ff']},
 // ── 북쪽 고개 ──
 {id:'dx_temple',name:'청운사 (靑雲寺)',sub:'CHEONGUNSA TEMPLE · 범종 · 연등 · 템플스테이',x:-14,z:298,hw:4.0,hd:3.2,h:3.2,wall:0xe8d4a8,roof:0x3a4a48,trim:0xb83a2a,rt:'pagoda2',ex:'bellhouse,lanterns',sg:['#2a1a14','#ffd890']},
 {id:'dx_mushroom',name:'버섯 농장 "포자네"',sub:'MUSHROOM FARM · 표고 · 목이 · 능이',x:-24,z:294,hw:2.4,hd:2.2,h:2.0,wall:0xf4ecd8,roof:0xd8453a,trim:0xffffff,rt:'cap',ex:'caps',sg:['#6a2a1a','#fff']},
 // ── 성균관대 서쪽 캠퍼스 ──
 {id:'dx_sci',name:'성균관대 과학관',sub:'SKKU SCIENCE HALL · 화석 · 천체 · 수족관',x:-56,z:132,hw:3.6,hd:2.8,h:3.6,wall:0xdfe8ec,roof:0x7aa0b8,trim:0x2f6a8a,rt:'flat',ex:'glass,sphere',sg:['#0b4a2e','#f4dc8a']},
 {id:'dx_dorm',name:'성균관대 기숙사 "명륜관"',sub:'SKKU DORMITORY · 사감실 · 휴게실 · 세탁실',x:-42,z:141,hw:3.6,hd:2.4,h:4.4,wall:0xc87a5a,roof:0x6a4a3a,trim:0xf0e4d0,rt:'flat',ex:'rowwin',sg:['#5a2a1a','#ffe2c0']},
 {id:'dx_clubs',name:'동아리 컨테이너촌',sub:'CLUB CONTAINERS · 밴드 · 영화 · 미술',x:-42,z:152,hw:3.0,hd:2.2,h:3.0,wall:0xe8a03a,roof:0x5a6a7a,trim:0x2a3a4a,rt:'flat',ex:'containers',sg:['#233a5a','#ffd24a']},
 {id:'dx_cafe',name:'교정 카페 "은행나무"',sub:'CAMPUS CAFE · 아메리카노 · 과제 맛집',x:-56,z:106,hw:2.4,hd:2.0,h:2.4,wall:0xf4e8c8,roof:0xd8a030,trim:0x8a6a30,rt:'gable',ex:'awning,ginkgo',sg:['#6a4a14','#fff3c8']},
 {id:'dx_libann',name:'도서관 별관',sub:'LIBRARY ANNEX · 24시간 열람실 · 조용히',x:-60,z:118,hw:2.8,hd:2.4,h:3.2,wall:0xe0d8c4,roof:0x5a6a5a,trim:0x8a7a5a,rt:'hip',ex:'columns',sg:['#2a3a2a','#e8f0d0']},
 // ── 남쪽 관문 ──
 {id:'dx_southgate',name:'남쪽 관문 안내소',sub:'SOUTH GATE INFO · 마을 지도 · 길 안내',x:10,z:-7.5,hw:2.6,hd:1.8,h:2.4,wall:0xf0e0c0,roof:0x5a8aa8,trim:0x3a5a78,rt:'gable',ex:'arch,flag',sg:['#2f5068','#fff']}
];
if(window.LAYOUT) LAYOUT.remap(BL,{tag:'district_x'});   // 배치 규칙: 통째로 신시가지 구역으로
BL.forEach(function(b){ window.WORLD_RESERVE.push([b.x,b.z,Math.max(b.hw,b.hd)+4.5]); b.dz=b.z-b.hd-0.7; });

/* ═══════════ 병합 지오메트리 도우미 ═══════════ */
var U={};
function ugeo(k,f){ return U[k]||(U[k]=f()); }
function uBox(){ return ugeo('b',function(){ return new T.BoxGeometry(1,1,1); }); }
function uCyl(n){ return ugeo('c'+n,function(){ return new T.CylinderGeometry(1,1,1,n||16); }); }
function uCone(n){ return ugeo('k'+n,function(){ return new T.ConeGeometry(1,1,n||8); }); }
function uSph(){ return ugeo('s',function(){ return new T.SphereGeometry(1,14,9); }); }
function uHalf(){ return ugeo('h',function(){ return new T.SphereGeometry(1,18,9,0,PI*2,0,PI/2); }); }
function uPrism(){ return ugeo('p',function(){ // 용마루가 z 방향인 삼각기둥(밑변 x -.5..+.5, 높이 1, 깊이 z -.5..+.5)
  var a=[-.5,0,-.5],b=[.5,0,-.5],c=[0,1,-.5],d=[-.5,0,.5],e=[.5,0,.5],f=[0,1,.5], v=[];
  function tri(p,q,r){ v.push.apply(v,p); v.push.apply(v,q); v.push.apply(v,r); }
  tri(a,c,b); tri(d,e,f); tri(a,d,f); tri(a,f,c); tri(b,c,f); tri(b,f,e); tri(a,b,e); tri(a,e,d);
  var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(v,3)); g.computeVertexNormals(); return g; }); }
function Mg(){ this.p=[]; this.n=[]; this.c=[]; }
var _m=new T.Matrix4(), _q=new T.Quaternion(), _e=new T.Euler(), _v=new T.Vector3(), _s=new T.Vector3(), _n3=new T.Matrix3(), _col=new T.Color();
Mg.prototype.add=function(geo,col,x,y,z,sx,sy,sz,rx,ry,rz){
  _e.set(rx||0,ry||0,rz||0); _q.setFromEuler(_e); _m.compose(_v.set(x,y,z),_q,_s.set(sx,sy,sz)); _n3.getNormalMatrix(_m);
  var g=geo.index?geo.toNonIndexed():geo, pa=g.attributes.position.array, na=g.attributes.normal.array; _col.setHex(col);
  for(var i=0;i<pa.length;i+=3){ _v.set(pa[i],pa[i+1],pa[i+2]).applyMatrix4(_m); this.p.push(_v.x,_v.y,_v.z);
    _v.set(na[i],na[i+1],na[i+2]).applyMatrix3(_n3).normalize(); this.n.push(_v.x,_v.y,_v.z); this.c.push(_col.r,_col.g,_col.b); }
  return this; };
Mg.prototype.box=function(col,x,y,z,w,h,d,ry){ return this.add(uBox(),col,x,y,z,w,h,d,0,ry||0,0); };
Mg.prototype.cyl=function(col,x,y,z,r,h,n,rx,rz){ return this.add(uCyl(n),col,x,y,z,r,h,r,rx||0,0,rz||0); };
Mg.prototype.cone=function(col,x,y,z,r,h,n,ry){ return this.add(uCone(n),col,x,y,z,r,h,r,0,ry||0,0); };
Mg.prototype.sph=function(col,x,y,z,sx,sy,sz){ return this.add(uSph(),col,x,y,z,sx,sy==null?sx:sy,sz==null?sx:sz); };
Mg.prototype.mesh=function(mat){ var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3)); g.setAttribute('color',new T.Float32BufferAttribute(this.c,3)); g.computeBoundingSphere(); return new T.Mesh(g,mat); };

/* ═══════════ 외관 ═══════════ */
var bgroups=[], wmat=null, gmat=null;
function roofOf(m,b,H){ // H = 벽 높이. 지붕 생성
  var w=b.hw*2, d=b.hd*2, o=0.5;
  switch(b.rt){
    case 'gable': m.add(uPrism(),b.roof,0,H,0,w+o*2,1.5+b.hw*0.18,d+o*2); m.box(b.trim,0,H+0.02,0,w+o*2-0.3,0.12,d+o*2-0.2); break;
    case 'hip': m.add(uCone(4),b.roof,0,H+0.85,0,(w+o)*0.72,1.7,(d+o)*0.72,0,PI/4,0); m.box(b.trim,0,H+0.04,0,w+o,0.14,d+o); break;
    case 'flat': m.box(b.trim,0,H+0.14,0,w+0.4,0.28,d+0.4); m.box(b.roof,0,H+0.34,0,w-0.2,0.14,d-0.2); break;
    case 'dome': m.box(b.trim,0,H+0.1,0,w+0.5,0.2,d+0.5); m.add(uHalf(),b.roof,0,H+0.2,0,b.hw*0.95,b.hw*0.95,b.hw*0.95); break;
    case 'cap': m.add(uHalf(),b.roof,0,H,0,b.hw+0.5,1.7,b.hd+0.5); for(var i=0;i<7;i++){ var a=i*2.4; m.sph(0xffffff,Math.cos(a)*b.hw*0.6,H+0.75+Math.sin(i*1.7)*0.25,Math.sin(a)*b.hd*0.6,0.28,0.12,0.28); } break;
    case 'pagoda1': m.add(uCone(4),b.roof,0,H+0.9,0,w*0.95,1.8,d*0.95,0,PI/4,0); m.sph(0xe8c050,0,H+1.95,0,0.16); break;
    case 'pagoda2': // 팔작지붕 이중 + 처마 끝 들림
      m.add(uPrism(),b.roof,0,H,0,w+1.4,1.5,d+1.2); m.box(b.trim,0,H-0.05,0,w+1.3,0.18,d+1.1);
      m.box(b.trim,0,H+1.6,0,w*0.6,1.0,d*0.55); m.add(uPrism(),b.roof,0,H+2.1,0,w*0.6+1.3,1.3,d*0.55+1.1);
      [-1,1].forEach(function(sx){ m.sph(b.roof,sx*(w/2+0.7),H+0.08,-d/2-0.6,0.22,0.12,0.22); m.sph(b.roof,sx*(w/2+0.7),H+0.08,d/2+0.6,0.22,0.12,0.22); }); break;
  }
}
function buildExt(G3b,b,X){
  var g=new T.Group(); g.name='dx_'+b.id; var gy=GHf(b.x,b.z); g.position.set(b.x,gy,b.z); g.userData.b=b; g.userData.gy=gy;
  var M2, M=new Mg(), W=new Mg(), hw=b.hw, hd=b.hd, H=b.h, ex=','+b.ex+',';
  function has(k){ return ex.indexOf(','+k+',')>=0; }
  // 기초(경사 대비 아래로 깊게) + 본체
  M.box(0x8a8478,0,-1.7,0,hw*2+0.5,3.8,hd*2+0.5); M.box(0xa89e8c,0,0.1,0,hw*2+0.5,0.24,hd*2+0.5);
  if(!has('open')){
    M.box(b.wall,0,H/2+0.2,0,hw*2,H,hd*2);
    M.box(b.trim,0,0.4,0,hw*2+0.1,0.3,hd*2+0.1); M.box(b.trim,0,H+0.12,0,hw*2+0.14,0.16,hd*2+0.14);
    // 앞면 문 + 창문
    M.box(0x4a3424,0,1.15,-hd-0.04,1.0,1.9,0.12); M.box(b.trim,0,2.2,-hd-0.05,1.3,0.14,0.16);
    [-1,1].forEach(function(s){ var wx=s*(hw*0.62); W.box(0xffe9a8,wx,H*0.62+0.2,-hd-0.04,0.9,0.8,0.1); M.box(b.trim,wx,H*0.62+0.2,-hd-0.02,1.1,1.0,0.08); });
    [-1,1].forEach(function(s){ W.box(0xffe9a8,s*(hw+0.04),H*0.6+0.2,0,0.1,0.8,0.9); });
  } else { // 정자: 기둥 + 난간 + 낮은 벽
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){ M.cyl(b.wall,c[0]*(hw-0.2),H/2+0.2,c[1]*(hd-0.2),0.17,H,10); });
    M.box(b.trim,0,0.7,hd-0.2,hw*2-0.2,0.1,0.1); M.box(b.trim,-hw+0.2,0.7,0,0.1,0.1,hd*2-0.2); M.box(b.trim,hw-0.2,0.7,0,0.1,0.1,hd*2-0.2);
    M.box(b.trim,0,1.1,-hd+0.2,hw*2-0.2,0.1,0.1);
    W.box(0xffe9a8,0,1.4,-hd-0.1,0.5,0.7,0.08);
  }
  roofOf(M,b,H+0.2);
  // 개별 요소
  if(has('chimney')){ M.box(0x7a6a5a,hw*0.55,H+1.6,hd*0.2,0.7,2.6,0.7); M.box(0x5a4a3a,hw*0.55,H+2.95,hd*0.2,0.9,0.14,0.9); (window.CHIMS=window.CHIMS||[]).push({o:g,v:new THREE.Vector3(hw*0.55,H+3.04,hd*0.2),s:1.4}); }
  if(has('bigchimney')){ M.cyl(0x6a6a72,hw*0.5,H+2.0,0,0.5,3.6,10); M.cyl(0x4a4a52,hw*0.5,H+3.9,0,0.62,0.2,10); W.sph(0xff7a2a,hw*0.5,H+4.1,0,0.22); W.box(0xff8a2a,0,0.9,-hd-0.1,0.5,0.5,0.1); (window.CHIMS=window.CHIMS||[]).push({o:g,v:new THREE.Vector3(hw*0.5,H+4.15,0),s:1.9}); }
  if(has('logs')){ [-1,1].forEach(function(sd){ for(var i=0;i<6;i++) M.cyl(0x6a4224,sd*(hw+0.12),0.6+i*0.45,0,0.16,hd*2+0.1,8,PI/2,0); }); }
  if(has('porch')){ M.box(b.trim,0,0.3,-hd-0.9,hw*1.4,0.18,1.4); [-1,1].forEach(function(s){ M.cyl(0x6a4224,s*hw*0.62,1.5,-hd-1.5,0.14,2.4,8); }); M.box(b.trim,0,2.74,-hd-0.9,hw*1.4+0.2,0.16,1.5); }
  if(has('awning')){ for(var j=0;j<6;j++) M.box(j%2?0xffffff:b.roof,-hw*0.9+j*hw*0.36,2.55,-hd-0.55,hw*0.36,0.1,1.0); M.box(0x6a4a30,-hw*0.9-0.1,1.2,-hd-1.0,0.1,2.5,0.1); M.box(0x6a4a30,hw*0.9+0.1,1.2,-hd-1.0,0.1,2.5,0.1); }
  if(has('mast')){ M.cyl(0x9a9aa2,hw*0.6,H+3.0,-hd*0.4,0.07,5.0,6); M.box(0xc84a3a,hw*0.6,H+4.5,-hd*0.4,0.5,0.1,0.1); W.sph(0xff3030,hw*0.6,H+5.55,-hd*0.4,0.12); }
  if(has('flag')){ M.cyl(0xc8c8d0,-hw-0.6,2.2,-hd-0.6,0.05,4.2,6); M.box(0xe84a4a,-hw-0.2,3.7,-hd-0.6,0.8,0.5,0.04); }
  if(has('tentdeco')){ M.cone(0xe8903a,hw+1.8,0.9,-hd-0.4,1.1,1.8,4,PI/4); M.cone(0x4a9ad8,hw+3.2,0.7,-hd+0.4,0.9,1.4,4,PI/4); }
  if(has('pylon')){ M.box(0x7a828a,hw+2.0,5.5,0,0.5,11,0.5); M.box(0x7a828a,hw+2.0,10.8,0,2.0,0.18,0.18); M.box(0x2a2a30,hw+2.0,10.9,0,0.12,0.12,0.12); // 케이블 + 곤돌라
    M.box(0x2a2a30,hw+0.0,8.0,0,0.07,0.07,0.07); for(var k2=0;k2<3;k2++){ M.box(0x3a3a42,hw+2.0+k2*1.2,10.0-k2*0.6,0,1.1,0.06,0.06); } M.box(0xe84a3a,hw+3.4,8.9,0,1.0,0.9,0.9); M.box(0xaad4ea,hw+3.4,8.95,0,0.85,0.5,0.95); M.box(0x2a2a30,hw+3.4,9.6,0,0.08,0.7,0.08); }
  if(has('cabin')){ M.box(0xe84a3a,-hw-1.4,1.0,-hd-0.3,1.6,1.2,1.2); M.box(0xaad4ea,-hw-1.4,1.05,-hd-0.3,1.4,0.6,1.25); M.box(0x2a2a30,-hw-1.4,1.8,-hd-0.3,0.1,0.5,0.1); }
  if(has('skis')){ for(var s3=0;s3<6;s3++){ M.box([0xe84a3a,0x3a8ae8,0xf0c030][s3%3],hw+0.5+s3*0.24,1.2,-hd+0.5,0.12,2.4,0.05,0); } M.box(0x6a4a30,hw+1.1,0.4,-hd+0.5,1.6,0.12,0.5); }
  if(has('herbs')){ for(var h2=0;h2<7;h2++){ M.sph(h2%2?0x6aa04a:0x8aba5a,-hw+0.4+h2*(hw*2-0.8)/6,2.3,-hd-0.18,0.2,0.34,0.14); } M.box(0x6a4a30,0,2.7,-hd-0.14,hw*2-0.2,0.07,0.07); }
  if(has('hives')){ [[-1,-1.6],[0.3,-2.2],[1.4,-1.5]].forEach(function(p,i){ var hx=p[0]*hw*0.9, hz=-hd+p[1]; M.box(0x6a4a30,hx,0.25,hz,0.9,0.5,0.9); for(var q=0;q<3;q++) M.cyl(0xf4d868,hx,0.62+q*0.28,hz,0.42-q*0.04,0.28,6); M.cone(0xd8b040,hx,1.55,hz,0.4,0.3,6); }); }
  if(has('anvil')){ M.box(0x3a3a42,-hw-1.0,0.5,-hd-0.4,0.8,0.5,0.5); M.box(0x2a2a30,-hw-1.0,0.9,-hd-0.4,1.2,0.25,0.5); M.box(0x6a4224,-hw-1.0,0.15,-hd-0.4,0.6,0.5,0.6); }
  if(has('fall')){ // 찻집 옆 작은 폭포 + 연못
    M.box(0x7a7a72,hw+1.8,1.8,0.4,1.8,3.6,2.0); M.box(0x8a8a82,hw+2.5,1.2,-0.6,1.2,2.4,1.2); W.box(0x9adcf0,hw+1.8,1.8,-0.64,0.9,3.2,0.08); M.cyl(0x6ac4e0,hw+1.8,0.12,-2.0,1.6,0.14,18); }
  if(has('lantern')){ [-1,1].forEach(function(s){ M.cyl(0x5a5a52,s*(hw+0.5),0.55,-hd-1.6,0.16,1.1,8); W.sph(0xffc860,s*(hw+0.5),1.3,-hd-1.6,0.2); }); }
  if(has('steam')){ g.userData.steam=[]; for(var s4=0;s4<5;s4++){ var sm=new T.Mesh(new T.SphereGeometry(0.4,8,6),G3b.mat(0xffffff,{transparent:true,opacity:0.5})); sm.position.set(hw*0.4,H+2,0); g.add(sm); g.userData.steam.push(sm); } }
  if(has('rocks')){ M.sph(0x8a8a82,-hw-1.2,0.4,-hd+0.4,1.0,0.7,0.9); M.sph(0x9a9a92,-hw-2.2,0.3,-hd-0.2,0.7,0.5,0.7); M.cyl(0x6ac4e0,-hw-1.5,0.5,-hd-1.4,0.9,0.1,14); }
  if(has('slit')){ M.box(0x2a3858,0,H+1.6,-hd*0.6,0.7,2.3,0.12); W.box(0x9adcff,0,H+1.6,-hd*0.6-0.06,0.35,2.2,0.06); M.cyl(0x7a8aa8,hw*0.0,H+0.05,0,hw*1.02,0.3,24); }
  if(has('bellhouse')){ M.box(0x8a2a1a,hw+2.2,1.7,-0.5,0.2,3.4,0.2); M.box(0x8a2a1a,hw+3.6,1.7,-0.5,0.2,3.4,0.2); M.add(uPrism(),0x3a4a48,hw+2.9,3.4,-0.5,2.2,0.9,1.4); M.cyl(0x8a7a3a,hw+2.9,2.2,-0.5,0.4,1.1,12); }
  if(has('lanterns')){ for(var l=0;l<5;l++){ W.sph([0xff6a4a,0xffc040,0xff7aa0][l%3],-hw+0.8+l*(hw*2-1.6)/4,2.9,-hd-0.55,0.17,0.22,0.17); } }
  var ci3=0; if(has('caps')){ [[-1,-1.8,.55],[1,-2.4,.7],[0.2,-3.0,.45]].forEach(function(p){ var mx=p[0]*hw+0.0, mz=-hd+p[1]; M.cyl(0xf0e4cc,mx,0.5*p[2]*2,mz,0.18*p[2]*2,1.0*p[2]*2,8); M.add(uHalf(),[0xd8453a,0xe8903a,0xb06a3a][ci3++%3],mx,1.0*p[2]*2,mz,0.6*p[2]*2,0.45*p[2]*2,0.6*p[2]*2); }); }
  if(has('glass')){ M.box(0x9adcf0,0,H*0.55+0.2,-hd-0.06,hw*1.3,H*0.7,0.08); for(var gi=-3;gi<=3;gi++) M.box(0xffffff,gi*hw*0.2,H*0.55+0.2,-hd-0.1,0.05,H*0.7,0.05); }
  if(has('sphere')){ M.add(uSph(),0xcfe8f4,hw+1.6,1.7,-hd-0.8,1.5,1.5,1.5); M.box(0x5a6a78,hw+1.6,0.3,-hd-0.8,1.2,0.6,1.2); [0x4a8ac8,0x5ab07a].forEach(function(c,i){ M.add(uSph(),c,hw+1.6,1.7,-hd-0.8,1.52,1.52,0.1,0,0,i*PI/2); }); }
  if(has('rowwin')){ for(var r2=0;r2<3;r2++) for(var c2=0;c2<5;c2++){ W.box(0xffe9a8,-hw+0.8+c2*(hw*2-1.6)/4,1.5+r2*1.3+0.2,-hd-0.04,0.7,0.7,0.1); } }
  if(has('containers')){
    M.box(0x3a8ae0,-hw*0.5,H+1.5,0,hw*0.95,2.8,hd*1.9); M.box(0xd8453a,hw*0.5,H+1.5,0,hw*0.95,2.8,hd*1.9); W.box(0xffe9a8,-hw*0.5,H+1.6,-hd*0.95-0.04,1.0,0.7,0.08); W.box(0xffe9a8,hw*0.5,H+1.6,-hd*0.95-0.04,1.0,0.7,0.08); M.box(0x4ab07a,hw+1.8,1.5,0.5,1.8,2.8,3.4); }
  if(has('ginkgo')){ M.cyl(0x8a6a44,hw+1.4,1.2,-hd-0.8,0.2,2.4,8); M.sph(0xf2c24a,hw+1.4,3.2,-hd-0.8,1.5,1.3,1.5); M.sph(0xe8b038,hw+2.0,2.7,-hd-0.4,1.0,0.9,1.0); }
  if(has('columns')){ for(var ci=0;ci<4;ci++){ M.cyl(0xf4efe0,-hw*0.7+ci*hw*0.46,H/2+0.2,-hd-0.4,0.22,H,12); } M.box(0xe8e0cc,0,H+0.4,-hd-0.4,hw*1.8,0.3,0.7); }
  if(has('arch')){ [-1,1].forEach(function(s){ M.box(0x6a4a30,s*(hw+1.4),1.6,-hd-0.2,0.4,3.2,0.4); }); M.box(0x6a4a30,0,3.3,-hd-0.2,hw*2+3.2,0.5,0.5); W.sph(0xffd060,-hw-1.4,3.7,-hd-0.2,0.18); W.sph(0xffd060,hw+1.4,3.7,-hd-0.2,0.18); }
  // 앞마당 작은 디딤길 + 가로등
  for(var pi2=0;pi2<4;pi2++) M.box(0xd8cdb4,0,0.06,-hd-0.8-pi2*0.9,1.6,0.05,0.8);
  [-1,1].forEach(function(s){ M.cyl(0x4a4a52,s*(hw+0.7),1.0,-hd-2.4,0.07,2.0,6); W.sph(0xffe0a0,s*(hw+0.7),2.1,-hd-2.4,0.17); });
  // 문 앞 발광 패드(높이는 실제 지면)
  var dgy=GHf(b.x,b.dz)-gy; W.cyl(0xffe08a,0,dgy+0.08,b.dz-b.z+0.35,0.5,0.05,18);
  g.add(M.mesh(gmat)); g.add(W.mesh(wmat));
  // 간판: 지붕 꼭대기(용마루) 위에 세워 문 앞 시야를 가리지 않게
  var peak={gable:1.5+b.hw*0.18,hip:1.7,pagoda1:2.0,pagoda2:3.6,cap:1.7,flat:0.34,dome:b.hw*0.95+0.2}[b.rt]||1.5;
  var sw=Math.min(5.6,b.hw*2+1.4), sy=H+0.2+peak+0.62, sz=0;
  if(b.rt==='flat'){ sy=H+0.2+peak+0.65; sz=-hd+0.35; } else if(b.rt==='dome'){ sy=H+0.9; sz=-b.hw-0.15; } else if(/pagoda|cap/.test(b.rt)){ /* 정자·절·버섯집은 지붕 위 대신 처마 아래 앞쪽에 현판으로 */ sy=has('open')?H-0.35:H+0.3; sz=-hd-(b.rt==='pagoda2'?0.75:0.6); sw=Math.min(sw,has('open')?2.6:b.rt==='pagoda2'?3.4:hw*1.8); }
  else if(b.rt==='gable'||b.rt==='hip'){ /* 실제 가게처럼 처마 앞에 단다 */ sy=Math.max(H+0.68,has('porch')?3.3:has('awning')?3.08:0); sz=-hd-(has('columns')?0.85:0.55); sw=Math.min(sw,hw*2); }
  M2=new Mg(); [-1,1].forEach(function(sd){ M2.box(0x5a4a3a,sd*(sw/2-0.3),sy-0.45,sz,0.12,0.5,0.12); });
  g.add(M2.mesh(gmat));
  X.board(g,sw,0.8,[[b.name.replace(' (정상 정자)',''),.88,b.sg[1],'900'],[b.sub,.5,b.sg[1],'700']],{bg:b.sg[0],bd:b.sg[1],glow:0.25},0,sy,sz-0.1,PI);
  return g;
}

var built=false, groups=[];
G3.register('dx_district',{
  build:function(G3b){
    var X=window.XKIT; if(!X) return; X.init(G3b);
    gmat=G3b.mat(0xffffff,{roughness:0.9}); gmat.vertexColors=true;
    wmat=G3b.mat(0xffffff,{roughness:0.4}); wmat.vertexColors=true; wmat.emissive=new T.Color(0xffd890); wmat.emissiveIntensity=0.15;
    BL.forEach(function(b){
      var g=buildExt(G3b,b,X); G3b.scene.add(g); groups.push(g);
      COL.box(b.x,b.z,b.hw-0.1,b.hd-0.1);
      COL.door({id:b.id,room:b.id,x:b.x,z:b.dz,r:0.55});
      window.BLD_REG.push({id:b.id,name:b.name,x:b.x,z:b.z,hw:b.hw,hd:b.hd,door:{x:b.x,z:b.dz},theme:/sci|dorm|clubs|cafe|libann/.test(b.id)?'campus':'landmark'});
    });
    built=true;
  },
  update:function(dt,G3b){
    if(!built) return; var P=G3b.state().P, na=G3b.night(), t=performance.now()*0.001;
    wmat.emissiveIntensity=0.12+na*0.9;
    for(var i=0;i<groups.length;i++){ var g=groups[i], d=Math.hypot(P.px-g.position.x,P.pz-g.position.z); g.visible=d<200; if(!g.visible) continue;
      var st=g.userData.steam; if(st) for(var k=0;k<st.length;k++){ var u=((t*0.35+k/st.length)%1); st[k].position.y=g.userData.b.h+2+u*3.2; st[k].scale.setScalar(0.5+u*1.4); st[k].material.opacity=0.5*(1-u); } }
  }
});

/* ═══════════ 내부 공용 ═══════════ */
var PRE_EXTRA={ ranger:{top:0x3a6a48,bot:0x2a3a2a,hat:'cap',hatc:0x3a6a48}, climber:{top:0xe05a3a,bot:0x3a4258,pack:0x4a6a3a,hat:'cap',hatc:0xe8c040}, hermit:{top:0x6a5a4a,bot:0x4a3a2a,hs:'bun',hair:0xe0e0e0,glasses:1}, smith:{top:0x4a4a52,bot:0x2a2a30,apron:0x6a4a30,hat:'cap',hatc:0x2a2a30}, bee:{top:0xf4d848,bot:0x3a3a3a,hat:'net',apron:0xffffff} };
function K(){ var X=window.XKIT; X.init(window.G3); return X; }
function titleBoard(g,X,main,sub,bg,col){ X.board(g,3.3,.62,[[main,.5,'#fff','900'],[sub,.3,col,'700']],{bg:bg,bd:col},0,2.52,3.56,PI); }
var SLOT=[[0,3.3,0],[1.6,3.3,0],[-2.3,1.2,-PI/2],[-2.3,0.2,-PI/2],[2.3,0.6,PI/2],[2.3,3.0,PI/2]];
function hexs(c){ return '#'+('000000'+c.toString(16)).slice(-6); }
/* 맞춤 소품 */
var CP={
 anvil:function(X,g,x,z){ var u=X.grp(g,x,0,z); X.bx(u,.5,.4,.5,0x6a4224,0,.2,0); X.bx(u,.9,.18,.4,0x2a2a30,0,.5,0); X.bx(u,.3,.14,.3,0x2a2a30,.5,.5,0); X.bx(u,.2,.08,.08,0xc84a3a,0,.62,0); X.bx(u,.05,.5,.05,0x8a5a38,-.2,.8,.1).rotation.z=.9; X.bx(u,.18,.12,.1,0x3a3a42,-.0,1.0,.1); return u; },
 pool:function(X,g,x,z,col){ var u=X.grp(g,x,0,z); X.bx(u,2.2,.4,1.5,0x8a8478,0,.2,0); X.bx(u,1.9,.05,1.2,col||0x7ad8e8,0,.4,0); for(var i=0;i<5;i++){ var s=X.sp(u,.12,0xffffff,-.7+i*.35,.7+(i%2)*.2,0,1,1,1,{transparent:true,opacity:.5}); s.userData.ph=i; } X.sp(u,.2,0xf0c8a0,.3,.5,.1,1,.8,1); X.sp(u,.1,0xe85a5a,.3,.62,.1); return u; },
 buddha:function(X,g,x,z){ var u=X.grp(g,x,0,z); X.bx(u,1.3,.3,.9,0x6a4a30,0,.15,0); X.sp(u,.34,0xe8c048,0,.62,0,1.1,.8,.9); X.sp(u,.22,0xe8c048,0,1.05,0); X.sp(u,.08,0xe8c048,0,1.2,.0,1,1,1); X.cy(u,.5,.5,.03,0xd84a3a,0,1.0,-.15,0,16).rotation.x=PI/2; X.eb(u,.1,.2,.1,0xff8a2a,.55,.5,-.1,1); X.eb(u,.1,.2,.1,0xff8a2a,-.55,.5,-.1,1); return u; },
 bell:function(X,g,x,z){ var u=X.grp(g,x,0,z); X.bx(u,.1,2.0,.1,0x8a2a1a,-.6,1.0,0); X.bx(u,.1,2.0,.1,0x8a2a1a,.6,1.0,0); X.bx(u,1.4,.12,.12,0x8a2a1a,0,2.0,0); X.cy(u,.34,.4,.7,0x9a8a3a,0,1.45,0,0,14); X.cy(u,.34,.34,.06,0x7a6a2a,0,1.8,0,0,14); X.bx(u,.1,1.3,.1,0x6a4224,0,1.2,.5).rotation.x=PI/2; return u; },
 cabin:function(X,g,x,z){ var u=X.grp(g,x,0,z); X.bx(u,.05,1.5,.05,0x2a2a30,0,1.5,0); var c=X.grp(u,0,.7,0); X.bx(c,1.0,.8,.8,0xe84a3a,0,0,0); X.bx(c,.8,.4,.82,0xaad4ea,0,.05,0); X.bx(c,1.1,.1,.9,0xe84a3a,0,.45,0); c.userData.sway=1; return u; },
 mush:function(X,g,x,z,ry){ var u=X.grp(g,x,0,z,ry); X.bx(u,1.3,1.6,.1,0x5a4a3a,0,.8,.2); for(var r=0;r<3;r++){ X.bx(u,1.3,.06,.4,0x6a5a48,0,.3+r*.5,0); for(var i=0;i<4;i++){ X.cy(u,.03,.04,.12,0xf0e4cc,-.45+i*.3,.38+r*.5,0,0,6); X.sp(u,.1,[0xd8453a,0xe8903a,0xb06a3a,0xf0e4cc][(i+r)%4],-.45+i*.3,.46+r*.5,0,1.1,.6,1.1); } } return u; },
 hives:function(X,g,x,z,ry){ var u=X.grp(g,x,0,z,ry); [-.4,.4].forEach(function(dx,k){ X.bx(u,.6,.1,.6,0x6a4a30,dx,.25,0); for(var q=0;q<3;q++) X.bx(u,.55,.2,.55,0xf4d868,dx,.4+q*.22,0); X.bx(u,.62,.06,.62,0x8a5a30,dx,1.1,0); }); for(var i=0;i<4;i++) X.sp(u,.03,0xf4d020,-.2+i*.15,1.3+i*.1,0); return u; },
 skis:function(X,g,x,z,ry){ var u=X.grp(g,x,0,z,ry); X.bx(u,1.3,.07,.3,0x6a4a30,0,.55,0); for(var i=0;i<6;i++){ var s=X.bx(u,.1,1.6,.03,[0xe84a3a,0x3a8ae8,0xf0c030,0x4ab07a,0xffffff,0x8a5ab0][i],-.5+i*.2,.9,.0); s.rotation.x=-.12; } return u; },
 tent:function(X,g,x,z){ var u=X.grp(g,x,0,z); var c=X.cy(u,0,.8,1.0,0xe8903a,0,.5,0,0,4); c.rotation.y=PI/4; X.bx(u,.3,.5,.05,0x4a3424,0,.25,-.5); return u; },
 map:function(X,g,x,y,z,ry,txt){ X.board(g,1.6,1.1,[[txt||'등산 지도',.2,'#fff','900'],['A코스 ▲ 정상 3.2km',.14,'#ffe28a','700'],['B코스 ▲ 폭포 1.8km',.14,'#9adcff','700'],['✚ 대피소',.12,'#ffb0a0','700']],{bg:'#3a5a3a',bd:'#d8c890'},x,y,z,ry); },
 waterfallWin:function(X,g,x,z){ var u=X.grp(g,x,1.5,z); X.bx(u,1.5,1.2,.08,0x6a4a30,0,0,0); X.eb(u,1.3,1.0,.03,0x9ad8f0,0,0,-.05,.5); for(var i=0;i<6;i++) X.bx(u,.05,.9,.02,0xffffff,-.5+i*.2,0,-.08); return u; },
 beds:function(X,g,x,z,ry,c){ var u=X.grp(g,x,0,z,ry); [-.5,.5].forEach(function(dx,i){ X.bx(u,.8,.25,1.5,0x7a5a3a,dx,.13,0); X.bx(u,.72,.14,1.4,0xf4f0e8,dx,.32,0); X.bx(u,.74,.1,.8,i?0x6a8ac0:0xc86a6a,dx,.4,-.3); }); return u; },
 laundry:function(X,g,x,z,ry){ var u=X.grp(g,x,0,z,ry); for(var i=0;i<2;i++){ X.bx(u,.6,.8,.6,0xe8ecf0,-.4+i*.8,.4,0); X.cy(u,.2,.2,.04,0x4a6a8a,-.4+i*.8,.5,-.31,0,14).rotation.x=PI/2; } X.bx(u,.4,.04,.4,0xffffff,0,.85,0); return u; },
 guitar:function(X,g,x,z,ry){ var u=X.grp(g,x,0,z,ry); X.bx(u,.5,.9,.3,0x2a2a30,-.5,.45,0); X.eb(u,.3,.2,.02,0xff4a6a,-.5,.8,-.16,.8); var gt=X.sp(u,.14,0xd0602a,.2,.45,0,1,1.3,.4); X.bx(u,.04,.5,.03,0x4a3020,.2,.9,0); var d=X.cy(u,.22,.22,.2,0xc03a2a,.8,.4,0,0,14); d.rotation.x=PI/2; return u; },
 kettle:function(X,g,x,z){ var u=X.grp(g,x,0,z); X.bx(u,1.0,.4,.7,0x6a4a30,0,.2,0); X.sp(u,.14,0x4a6a58,-.2,.5,0,1,.9,1); X.cy(u,.03,.03,.14,0x4a6a58,-.35,.5,0,0,6); X.cy(u,.08,.08,.06,0xffffff,.2,.45,.1,0,10); X.cy(u,.08,.08,.06,0xffffff,.35,.45,-.1,0,10); return u; },
 gearwall:function(X,g,x,z,ry){ var u=X.grp(g,x,0,z,ry); X.bx(u,1.4,1.7,.1,0x7a6a5a,0,.85,.2); for(var i=0;i<4;i++){ X.bx(u,.28,.55,.12,[0xe05a3a,0x4a8ac8,0x5aa070,0xe8c040][i],-.5+i*.34,1.1,.1); X.cy(u,.05,.05,.5,0x9a9aa2,-.5+i*.34,.4,.12,0,6); } return u; },
 star:function(X,g,x,y,z,ry){ X.board(g,1.5,1.0,[['★ 오늘의 별자리 ★',.18,'#ffe28a','900'],['오리온 · 시리우스',.15,'#bcd8ff','700'],['목성 · 금성 관측',.15,'#fff','700']],{bg:'#14204a',bd:'#bcd8ff',glow:.3},x,y,z,ry); },
 fossilcase:function(X,g,x,z,ry){ var u=X.grp(g,x,0,z,ry); X.bx(u,1.2,.5,.6,0x5a6a78,0,.25,0); X.bx(u,1.1,.5,.5,0xbfe4f4,0,.75,0).material=X.MAT(0xbfe4f4,{transparent:true,opacity:.4}); X.sp(u,.2,0xeee4cc,-.2,.62,0,1.4,.7,1); X.cy(u,.03,.02,.5,0xeee4cc,.3,.7,0,0,5).rotation.z=.8; return u; }
};
/* 소품 이름 → 배치 */
function place(g,X,names,L){
  var used=0;
  names.forEach(function(nm){
    if(nm==='lanterns'){ X.PR.lanterns(g,0,0,0,L); return; }
    if(nm==='window'||nm==='wheel'){ X.PR[nm](g,[-0.4,1.2,0.9][used%3],3.45,0,L); used++; return; }
    var s=SLOT[used%SLOT.length]; used++;
    if(X.PR[nm]) X.PR[nm](g,s[0],s[1],s[2],null);
    else if(CP[nm]){ CP[nm](X,g,s[0],s[1],s[2]); }
  });
}
function mkNpc(X,n,i){
  var o=Object.assign({},X.PRE[n.k]||PRE_EXTRA[n.k]||X.PRE.student,n.o||{});
  return {g:X.person(o),label:n.n,sub:n.s,lines:n.l,sp:.3+(i%3)*.06,x:-.9+i*.9,z:1.0+(i%2)*.5,ph:i,col:n.c||'#ffe0a0'};
}
function roomFrom(spec,title,subt,extraFn){
  return function(G3b,Kit){
    var X=K(), g=new T.Group();
    g.add(Kit.shell(spec.f,spec.w,{side:spec.w,base:spec.b,rug:spec.r})); X.light(g,spec.L,.9,0,2.4,1.6,9);
    titleBoard(g,X,title,subt,hexs(spec.b),hexs(spec.L));
    place(g,X,spec.props||[],spec.L);
    if(extraFn) extraFn(X,g,G3b);
    var pulse=[];
    if(spec.up) X.stairs(g,-2.0,2.25,0xc8a070,'▲ '+spec.up.t,pulse);
    if(spec.back) X.door(g,1,1.9,0x9a7040,'◀ '+spec.back.t,pulse);
    if(spec.isSub){ var ex=X.M(X.CYLG(.4,.4,.03,20),X.EMI(0xffe08a,0xffd060,.7),g,0,.02,-.05); ex.scale.set(1.2,1,1.2); var fl=X.tag('▼ 아래로 나가기',null,'#9ae0ff'); fl.position.set(0,.55,-.05); fl.scale.set(.95,.27,1); g.add(fl); }
    var acts=(spec.npcs||[]).map(function(n,i){ return mkNpc(X,n,i); });
    var crowd=X.crowd(g,acts,{x0:-1.3,x1:1.3,z0:.55,z1:2.0,obs:spec.obs||[]});
    var pf=X.pulser(pulse), t=0;
    g.userData.update=function(dt){ dt=dt||.016; t+=dt; crowd(dt); pf(dt);
      g.traverse(function(o){ if(o.userData&&o.userData.sway) o.rotation.z=Math.sin(t*1.2)*.08; if(o.userData&&o.userData.ph!=null){ var u=((t*.5+o.userData.ph*.2)%1); o.position.y=.6+u*.8; o.material.opacity=.5*(1-u); } }); };
    return g;
  };
}
function S(f,w,b,r,L,props,npcs,extra){ return {f:f,w:w,b:b,r:r,L:L,props:props,npcs:npcs,extra:extra}; }
function N(n,s,k,l,o,c){ return {n:n,s:s,k:k,l:l,o:o,c:c}; }

/* ═══════════ 건물별 내부 데이터 ═══════════
 * main: 메인방 / up: 위층 / back: 뒷공간 — 각각 [제목, 부제, 스펙, 추가함수]
 */
var IN={};
IN.dx_lodge={ story:['산장 롯지 "곰터"','눈 오는 밤이면 등산객들이 벽난로 앞에 모여 이야기꽃을 피워요. 주인장 태백은 오늘도 장작을 쌓아 두었어요.'],
 main:[S(0xa8784a,0xe8d0a8,0x5a3a22,0xb0452e,0xffc880,['fireplace','sofa','bookshelf','table','rack'],[N('태백','산장지기','worker',['장작 더 넣을까요?','오늘 밤은 눈이 온대요'],{top:0x8a3a2a}),N('하나','등산객','climber',['정상까지 4시간!','난로 앞이 최고야']),N('두리','등산객','traveler',['발에 물집 났어요','여기 코코아 맛있다'])]),'산장 롯지 "곰터"','MOUNTAIN LODGE'],
 up:['다락 침실',S(0xb08a5a,0xf0dcc0,0x6a4a30,0x6a8ac0,0xffd8a0,['beds','window','lanterns','bookshelf'],[N('졸린 곰','투숙객','sleepy',['쿨쿨... 아직 해 안 떴어?','5분만 더...'])])],
 back:['장작 창고',S(0x8a7a5a,0xd0c4a4,0x4a3a28,0x8a6a38,0xffe0b0,['barrels','crates','workbench','hay'],[N('도끼 아저씨','나무꾼','worker',['장작은 겨울의 보험이지','쾅! 쪼개졌다'])])] };
IN.dx_ranger={ story:['산악 레인저 스테이션','산불 감시와 조난 구조를 맡는 레인저들의 본부. 무전기는 24시간 꺼지지 않아요.'],
 main:[S(0x9aa89a,0xe6efe0,0x3a5a3a,0x3a6a48,0xe8f0c0,['desk','desk','rack','crates','tv'],[N('정은','레인저 대장','ranger',['무전: 3번 능선 이상 무!','등산로 폐쇄 구간 확인하세요']),N('민수','구조대원','athlete',['로프 점검 완료!','어제 조난자 구조했어요'])],function(X,g){ CP.map(X,g,-2.69,1.7,1.9,PI/2,'등산 지도'); }),'산악 레인저 스테이션','RANGER STATION'],
 up:['관제 망루',S(0x8a9a8a,0xdceae0,0x2a4a3a,0x3a6a48,0xcfffe0,['telescope','desk','window','window'],[N('망원경 새미','산불감시원','ranger',['연기 한 줄 발견... 아, 밥 짓는 거네','오늘도 평화로워요'])])],
 back:['구조 장비실',S(0x7a7a72,0xcfd0c8,0x3a3a34,0xe8903a,0xffe8b0,['rack','crates','barrels','workbench'],[N('로프 박사','장비 담당','smith',['이 매듭은 8자 매듭!','헬멧은 필수입니다'])])] };
IN.dx_gear={ story:['등산용품점 "봉우리"','산을 사랑하는 점주가 직접 써 본 장비만 판매해요. 지팡이 하나에도 사연이 있어요.'],
 main:[S(0xc8a070,0xf0e4cc,0x8a4a30,0xd8453a,0xfff0d0,['counter','gearwall','rack','crates','plant'],[N('다혜','점원','clerk',['등산화 사이즈가 어떻게 되세요?','스틱은 이게 가벼워요']),N('초보 철수','손님','traveler',['저 산 처음인데 뭐 필요해요?'],{scarf:0x4a8ac8})],function(X,g){ CP.tent(X,g,2.2,1.3); }),'등산용품점 "봉우리"','OUTDOOR GEAR'],
 up:['텐트 전시관',S(0x9a9a6a,0xe8e8c8,0x5a5a3a,0x4a9ad8,0xfff0c0,['barrels','crates','window'],[N('캠핑 마스터','전시 담당','climber',['4계절 텐트는 눈보라도 OK','캠핑은 장비빨이죠'])],function(X,g){ CP.tent(X,g,-1.4,2.2); CP.tent(X,g,1.4,2.4); }) ],
 back:['신발 창고',S(0x8a7a6a,0xd8ccb4,0x4a3a2a,0x6a4a30,0xffe0b0,['crates','crates','rack','barrels'],[N('창고 맹구','재고 담당','worker',['신발 상자가 하늘까지 쌓였어요'])])] };
IN.dx_cablecar={ story:['케이블카 승강장','정상 전망대까지 왕복 10분. 창밖으로 구름이 지나가면 아이들이 환호해요.'],
 main:[S(0xc8d4e0,0xeaf0f8,0x2a5a98,0x4a8ac8,0xd8ecff,['counter','tv','sofa','plant'],[N('케이블 김','승무원','guard',['탑승 시작합니다! 안전바 내려주세요','정상까지 10분이에요']),N('관광객 나리','관광객','traveler',['창밖 좀 봐! 구름이 발밑이야'])],function(X,g){ CP.cabin(X,g,0,2.4); }),'케이블카 승강장','CABLE CAR STATION'],
 up:['전망 데크',S(0xb0c4d8,0xe0ecf8,0x3a6aa8,0x6aa8e8,0xe0f4ff,['telescope','telescope','window','window'],[N('전망 해리','안내원','guard',['맑은 날엔 동탄도 보여요!','저 멀리 호수가 반짝여요'])])],
 back:['기계실',S(0x7a828a,0xc4cad0,0x3a4048,0xe8903a,0xffe8b0,['wheel','wheel','barrels','workbench'],[N('톱니 정비사','정비','smith',['도르래 기름칠 완료','철컹철컹~'])])] };
IN.dx_skirent={ story:['스키 대여점','눈이 오는 날이면 줄이 끝도 없이 늘어서요. 강사 눈보라는 오늘도 가장 먼저 출근했어요.'],
 main:[S(0xcad8e8,0xf0f6fc,0x3a6ab0,0x3a8ae8,0xe0f0ff,['skis','rack','counter','stove','sofa'],[N('눈보라','스키 강사','athlete',['무릎을 굽혀야 돼요!','오늘 설질 최고!']),N('눈꽃','꼬마 손님','kid',['나도 스키 탈래!','넘어져도 안 아파~'])]),'스키 대여점','SKI RENTAL'],
 up:['휴게 라운지',S(0xd8e0ea,0xf6f8fc,0x5a7aa8,0xc86a6a,0xfff0e0,['tv','sofa','table','stove'],[N('코코아 아줌마','매점','clerk',['핫초코 한 잔 어때요?','마시멜로 올려 드려요'])])],
 back:['스노보드 정비실',S(0x8a9098,0xd0d6dc,0x3a424a,0x3a8ae8,0xe0f0ff,['workbench','rack','crates','barrels'],[N('왁싱맨','정비사','smith',['왁스칠 하면 쌩쌩 나가요'])])] };
IN.dx_herb={ story:['약초·산나물 가게','할머니는 새벽마다 산에 올라 약초를 캐 오세요. 향긋한 쑥 냄새가 골목까지 퍼져요.'],
 main:[S(0xc8b888,0xf0ecd0,0x5a7a3a,0x7a9a4a,0xe8f0c0,['jars','rack','table','plant','stove'],[N('쑥 할머니','약초사','hermit',['이건 감기에 좋은 도라지','쓴 게 약이야~']),N('나물이','산나물 소녀','kid',['오늘 취나물 한 바구니 캤어요','곰취가 제일 맛있어요'])]),'약초·산나물 가게','HERB SHOP'],
 up:['건조 다락',S(0xb8a878,0xe8e0c0,0x6a5a3a,0x8aba5a,0xfff0c0,['rack','rack','jars','window'],[N('말림이','건조 담당','old',['햇볕에 바삭바삭 말려요','향이 좋죠?'])])],
 back:['약초 온실',S(0xa8c898,0xd8f0d0,0x4a7a3a,0x6aa04a,0xe0ffd0,['plant','plant','plant','plant','window'],[N('초록손','온실지기','farmer',['물은 아침에 줘야 해','인삼은 6년 근이 최고'])])] };
IN.dx_apiary={ story:['양봉원 "윙윙"','산꽃을 따라 벌들이 모은 꿀. 양봉가는 벌에게 쏘여도 "고맙다"고 말해요.'],
 main:[S(0xe8c860,0xfcf0c0,0x8a5a20,0xf4d848,0xfff0b0,['counter','jars','jars','hives','window'],[N('윙윙 씨','양봉가','bee',['꿀 시식 해 보세요~','벌은 착한 친구예요']),N('꿀단지','시식 꼬마','kid',['달콤해! 한 숟갈 더!'])]),'양봉원 "윙윙"','APIARY'],
 up:['채밀실',S(0xd8b850,0xf8e8a8,0x7a5a20,0xe8a830,0xfff0b0,['barrels','jars','workbench','window'],[N('채밀 달봉','채밀 담당','bee',['핑글핑글 꿀이 나와요','원심분리기 가동!'])])],
 back:['벌통방',S(0x9a8a50,0xe0d498,0x5a4a1a,0xf4d848,0xffe890,['hives','hives','hay','crates'],[N('붕붕이','벌 관리사','bee',['여왕벌은 오늘도 우아해','윙윙~ 정신 없어요'])])] };
IN.dx_forge={ story:['대장간 "쇠돌이"','쿵, 쿵, 쿵. 산마을의 호미와 곡괭이는 모두 이곳에서 태어나요.'],
 main:[S(0x6a6a72,0xb8b8c0,0x2a2a30,0x5a3a2a,0xff9a50,['fireplace','workbench','barrels','crates','rack'],[N('쇠돌이','대장장이','smith',['쿵! 쿵! 불꽃 튑니다!','좋은 쇠는 오래 두드려야 해']),N('풀무','견습생','kidb',['저도 곧 칼 만들 거예요','풀무질은 힘들어요 헉헉'])],function(X,g){ CP.anvil(X,g,0.6,1.5); }),'대장간 "쇠돌이"','BLACKSMITH'],
 up:['무기·농기구 전시실',S(0x7a7a82,0xc4c4cc,0x3a3a42,0xc84a3a,0xffe0b0,['rack','rack','crates','window'],[N('전시 철이','해설사','old',['이 곡괭이가 우리 가게 1호!','칼날을 만지면 안 돼요'])])],
 back:['숯 창고',S(0x4a4a4a,0x8a8a8a,0x2a2a2a,0x3a3a3a,0xff9a50,['barrels','barrels','crates','hay'],[N('숯검댕','숯 담당','worker',['콜록! 먼지 많아요','숯이 최고의 연료지'])])] };
IN.dx_tea={ story:['폭포 찻집 "물소리"','창밖으로 작은 폭포가 쏟아져요. 차를 우리는 동안 물소리가 시를 읊어 줘요.'],
 main:[S(0xc8b894,0xf4ecd8,0x5a7a68,0x7aa090,0xe0f8ec,['table','table','plant','counter'],[N('다연','찻집 주인','clerk',['오늘은 쌍화차 어떠세요?','물소리 좋죠?'],{hs:'bun'}),N('시인','손님','scholar',['폭포를 보면 시가 떠올라요','한 구절 써 볼까...'])],function(X,g){ CP.waterfallWin(X,g,0,3.45); CP.kettle(X,g,-2.2,2.0); }),'폭포 찻집 "물소리"','WATERFALL TEA HOUSE'],
 up:['다락 전망방',S(0xb8a880,0xece0c8,0x6a5a3a,0x7aa090,0xfff0d0,['table','window','window','plant'],[N('찻잎 소녀','견습','kid',['차는 따뜻할 때 마셔요'])])],
 back:['찻잎 창고',S(0x8a8a60,0xd8d8b0,0x4a4a2a,0x5a8a5a,0xe8f0c0,['jars','jars','barrels','crates'],[N('차 박사','창고지기','old',['이 잎은 곡우 전에 땄지'])])] };
IN.dx_onsen={ story:['산속 온천 "김서린"','유황 냄새와 하얀 김. 곰 한 마리도 가끔 몰래 몸을 담그고 간다는 소문이 있어요.'],
 main:[S(0xb89868,0xe8d8b8,0x6a4a30,0x7ac8d8,0xffe8d0,['table','rack','plant','stove'],[N('유황이','온천지기','hermit',['물 온도 42도! 딱 좋아요','수건은 저기 있어요']),N('느긋한 곰','손님','sleepy',['으어어~ 시원하다...','여기 사는 게 소원이야'])],function(X,g){ CP.pool(X,g,0,2.2); }),'산속 온천 "김서린"','HOT SPRING'],
 up:['찜질방',S(0xd8a868,0xf0d8a8,0x8a5a2a,0xd8703a,0xffc890,['stove','bed','plant','window'],[N('땀방울','찜질러','sleepy',['뜨거워... 근데 시원해...','식혜 한 잔 해야지'])],function(X,g){}) ],
 back:['노천탕',S(0x9a9a8a,0xcce0e8,0x5a6a6a,0x7ad8e8,0xe0f8ff,['plant','plant','window'],[N('눈 구경꾼','손님','traveler',['눈 내리는 노천탕 최고!'])],function(X,g){ CP.pool(X,g,0,2.0,0x6ad0e0); })] };
IN.dx_pavilion={ story:['운해정 (정상 정자)','구름이 발밑으로 흘러요. 정자에 앉은 어르신은 이곳에서 시를 쓰는 게 낙이에요.'],
 main:[S(0xb89860,0xf0e4c8,0x8a2a1a,0xb8452e,0xfff0c0,['table','table','window','plant'],[N('운해 어르신','시인','hermit',['구름 위에서 한 수 읊지','허허, 경치가 약이지']),N('땀범벅 등산객','등산객','climber',['드디어 정상!!','다리가 후들후들...'])],function(X,g){ CP.waterfallWin(X,g,0,3.45); }),'운해정','SUMMIT PAVILION'],
 up:null, back:null };
IN.dx_obs={ story:['산정 천문대','도시의 불빛이 닿지 않는 산 정상. 별이는 오늘 밤 유성우를 기다리며 렌즈를 닦아요.'],
 main:[S(0x2a3458,0x3a4878,0x1a2448,0x5a6ab0,0xb8d0ff,['telescope','desk','easel','window'],[N('별이','천문학자','scholar',['오늘 밤 유성우가 와요!','렌즈 닦는 중... 반짝']),N('유성','꼬마 관측자','kid',['별이 진짜 많아요!','저건 북극성!'])],function(X,g){ CP.star(X,g,-2.69,1.7,1.9,PI/2); }),'산정 천문대','SUMMIT OBSERVATORY'],
 up:['돔 관측실',S(0x1a2448,0x2a3868,0x0e1630,0x4a5ab0,0x9ab8ff,['telescope','telescope','window','window'],[N('큰별 박사','관측 책임','scholar',['이 망원경은 구경 60cm','토성 고리가 보여요!'])])],
 back:['별 사진 암실',S(0x2a2a3a,0x4a4a5a,0x1a1a2a,0xc83a3a,0xff6a6a,['desk','easel','crates','jars'],[N('은하수 작가','천체사진가','artist',['노출 3시간 걸렸어요','쉿, 빛 들어가요'])])] };
IN.dx_temple={ story:['청운사 (靑雲寺)','새벽 종소리가 산 아래까지 울려요. 동자승 해맑음은 연등에 소원을 적는 걸 가장 좋아해요.'],
 main:[S(0xc8a060,0xf0dcb0,0x8a2a1a,0xd84a3a,0xffd890,['lanterns','table','plant','plant'],[N('혜안 스님','주지 스님','monk',['나무아미타불~','마음이 평안하길'],{}),N('해맑음','동자승','monk',['연등에 소원 썼어요!','스님, 간식 시간이에요'],{s:.8})],function(X,g){ CP.buddha(X,g,0,2.9); }),'청운사','CHEONGUNSA TEMPLE'],
 up:['종각',S(0xb89868,0xe8d4a8,0x6a2a1a,0xc8a030,0xffe0a0,['window','window','lanterns'],[N('종지기 스님','종지기','monk',['뎅~ 하고 울려요','108번 쳐야 해요'])],function(X,g){ CP.bell(X,g,0,2.6); })],
 back:['선방(禪房)',S(0xc8b080,0xf0e4c0,0x5a4a2a,0x7a8a6a,0xf0f0c0,['plant','plant','window','lanterns'],[N('참선 스님','수행','monk',['조용히... 숨을 고르세요','생각을 비우면 가벼워요'])])] };
IN.dx_mushroom={ story:['버섯 농장 "포자네"','어두컴컴한 재배실에서 버섯이 쑥쑥. 포자는 버섯에게 매일 말을 걸어 준대요.'],
 main:[S(0x9a8a6a,0xe8dcc0,0x6a2a1a,0x8a6a48,0xfff0d0,['mush','mush','crates','barrels','jars'],[N('포자','버섯박사','farmer',['표고는 참나무 원목에서 커요','이 버섯은 먹어도 돼요!']),N('채집 꼬마','체험 손님','kid',['버섯 따는 거 재밌어!','빨간 건 만지면 안 돼요'])]),'버섯 농장 "포자네"','MUSHROOM FARM'],
 up:['재배실',S(0x4a4a6a,0x7a7aa0,0x2a2a4a,0x8a5ab0,0xc0a0ff,['mush','mush','mush','window'],[N('불빛 연구원','재배 연구','sci',['습도 90%, 온도 18도','포자 번식 중~'])])],
 back:['건조실',S(0xaa8a5a,0xe0c898,0x6a4a2a,0xd8a030,0xffe0a0,['rack','rack','crates','jars'],[N('말림이','건조 담당','old',['바삭하게 말려야 향이 진해요'])])] };
IN.dx_sci={ story:['성균관대 과학관','공룡 화석부터 별자리 돔까지. 도슨트 지민은 오늘도 같은 설명을 열 번째 하고 있어요.'],
 main:[S(0xd0d8dc,0xeef2f4,0x2f6a8a,0x4a8ac8,0xe0f4ff,['fossil','fossilcase','aquarium','tv','telescope'],[N('지민','도슨트','clerk',['이 화석은 1억 년 전이에요','질문 있으면 손 드세요']),N('과학소년','학생','student',['공룡 뼈다! 대박','저 망원경 써 봐도 돼요?']),N('견학 꼬마','견학생','kid',['선생님 이거 살아있어요?'])]),'성균관대 과학관','SKKU SCIENCE HALL'],
 up:['천체 투영관',S(0x1a2244,0x2a3868,0x101830,0x4a5ab0,0xb8d0ff,['telescope','telescope','window','easel'],[N('별빛 교수','천문학과','scholar',['투영 시작합니다','저건 직녀성'])],function(X,g){ CP.star(X,g,-2.69,1.7,1.9,PI/2); })],
 back:['실험 체험실',S(0xd8e4e8,0xf0f6f8,0x5a8aa0,0x6ac8c0,0xe0ffff,['desk','jars','aquarium','workbench'],[N('실험 조교','조교','sci',['화산 폭발 실험 시작!','안전 고글 쓰세요'])])] };
IN.dx_dorm={ story:['성균관대 기숙사 "명륜관"','밤 11시 점호 시간. 사감 선생님은 불 켜진 방을 귀신같이 찾아내요.'],
 main:[S(0xc8a888,0xf0e4d4,0x5a2a1a,0xc86a5a,0xfff0d8,['sofa','tv','table','desk','plant'],[N('사감 선생님','사감','guard',['11시 점호 시작!','복도에서 뛰지 마세요']),N('새내기 소율','신입생','student',['룸메가 코를 골아요..','과제가 산더미'],{hs:'twin'}),N('야식왕','학생','sleepy',['치킨 시킬 사람~','내일 1교시... 망했다'])]),'기숙사 "명륜관"','SKKU DORMITORY'],
 up:['호실 복도',S(0xd0b898,0xf4e8d8,0x6a3a2a,0x8a6ab0,0xffe8d0,['beds','beds','desk','window'],[N('졸업반 형','4학년','student',['취업 준비 중...','면접 가운 어디 갔지'])])],
 back:['세탁실',S(0xc0d0d8,0xe8f0f4,0x4a6a7a,0x6aa8d8,0xe0f4ff,['laundry','laundry','barrels','plant'],[N('빨래 요정','학생','kid',['양말 한 짝 어디 갔지','건조기 돌아가는 중~'])])] };
IN.dx_clubs={ story:['동아리 컨테이너촌','컨테이너 하나가 동아리방 하나. 밴드부 드럼 소리에 영화부는 늘 녹음을 다시 해요.'],
 main:[S(0xb8a888,0xe8dcc8,0x2a3a4a,0xe8a03a,0xffe8c0,['guitar','piano','easel','tv','sofa'],[N('수현','밴드부 드럼','musician',['쿵짝! 합주 시작!','소리 너무 크다고요?']),N('영화부 감독','영화부','artist',['컷! 다시 갑니다!','조명 좀 켜 줘']),N('미대 지수','미술부','artist',['이 색이 아닌데...','붓이 어디 갔지'],{hs:'bun'})]),'동아리 컨테이너촌','CLUB CONTAINERS'],
 up:['옥상 공연장',S(0x6a7a8a,0x9aa8b8,0x3a4a5a,0xd8453a,0xffd0a0,['guitar','guitar','window','lanterns'],[N('버스커 하준','통기타','musician',['오늘 공연 곡은 말이죠~','박수는 크게!'])])],
 back:['영화 편집실',S(0x3a3a4a,0x5a5a6a,0x1a1a2a,0x4a6ab0,0x9ab8ff,['desk','desk','tv','crates'],[N('편집장','영상편집','student',['컷 편집이 끝이 없어요','렌더링 80%...'])])] };
IN.dx_cafe={ story:['교정 카페 "은행나무"','가을이면 노란 은행잎이 창가에 내려앉아요. 과제 마감 전날엔 자리가 하나도 없어요.'],
 main:[S(0xc8a070,0xf8ecd0,0x8a6a30,0xd8a030,0xfff0c0,['counter','table','table','plant','window'],[N('하늘','바리스타','waiter',['아메리카노 나왔습니다!','샷 추가하시겠어요?'],{hs:'bun'}),N('밤샘이','과제 중','student',['마감 3시간 전...','커피 한 잔만 더!'],{hs:'short'})]),'교정 카페 "은행나무"','CAMPUS CAFE'],
 up:['스터디 룸',S(0xd0b888,0xf0e4c0,0x7a5a20,0x6a8ac0,0xfff0d0,['table','table','bookshelf','window'],[N('스터디 리더','4학년','scholar',['우리 오늘 몇 챕터 하기로 했지?','조용히 해 줘요..'])])],
 back:['로스팅 룸',S(0x8a6a4a,0xd8c0a0,0x4a3a22,0xc87a3a,0xffd0a0,['barrels','crates','workbench','jars'],[N('로스터 원두','로스터','chef',['오늘의 원두는 에티오피아','볶는 향 최고죠?'])])] };
IN.dx_libann={ story:['도서관 별관','"쉿!" 이라는 단어가 가장 많이 들리는 곳. 졸고 있는 학생 위로 사서가 담요를 덮어 줘요.'],
 main:[S(0xc8b898,0xeee4cc,0x2a3a2a,0x5a7a5a,0xf0f0d0,['bookshelf','bookshelf','desk','desk','plant'],[N('사서 선생님','사서','scholar',['쉿! 조용히 해 주세요','대출 기간은 2주예요']),N('졸린 승우','열람실','sleepy',['쿨... 아직 안 졸았어요...','책이 베개 같아'])]),'도서관 별관','LIBRARY ANNEX'],
 up:['24시간 열람실',S(0xb8a888,0xe4d8bc,0x3a4a3a,0x6a8a6a,0xe8f0d0,['desk','desk','desk','bookshelf'],[N('시험 D-1','학생','student',['외울 게 산더미...','커피 수혈 중'],{glasses:1})])],
 back:['고서 보관실',S(0x7a6a4a,0xc8b890,0x3a2a1a,0x8a3a2a,0xffd890,['bookshelf','bookshelf','bookshelf','jars'],[N('고서 지킴이','사서','hermit',['이 책은 600년 된 거예요','장갑 끼고 만져요'])])] };
IN.dx_southgate={ story:['남쪽 관문 안내소','마을의 남쪽 입구. 안내원 길동이는 하루에 백 번도 넘게 "저쪽 산이에요"라고 말해요.'],
 main:[S(0xd8c8a0,0xf4ecd4,0x3a5a78,0x5a8aa8,0xe0f0ff,['counter','desk','tv','plant'],[N('길동이','안내원','clerk',['산은 북쪽, 호수는 동쪽!','지도 한 장 드릴까요?']),N('배낭여행자','여행자','traveler',['스린야시장은 어디예요?','여수 가는 길도 알려 주세요'])],function(X,g){ CP.map(X,g,-2.69,1.7,1.9,PI/2,'마을 안내도'); }),'남쪽 관문 안내소','SOUTH GATE INFO'],
 up:['여행 라운지',S(0xc8b890,0xeee0c4,0x4a5a68,0x7aa0c0,0xfff0d0,['sofa','table','bookshelf','window'],[N('쉼표','여행 작가','artist',['여행은 길을 잃는 것부터','스케치 중이에요'])])],
 back:['분실물 보관소',S(0x8a8a7a,0xd0d0c0,0x3a3a30,0x6a8a9a,0xe8f0e0,['crates','crates','barrels','rack'],[N('분실 박사','관리인','old',['우산이 서른 개째네요','주인 찾습니다~'])])] };

IN.dx_forge.main[0].obs=[[.6,1.5,.55]]; IN.dx_gear.main[0].obs=[[2.2,1.3,.5]]; IN.dx_gear.up[1].obs=[[-1.4,2.2,.5],[1.4,2.4,.5]];
IN.dx_cablecar.main[0].obs=[[0,2.4,.7]]; IN.dx_onsen.main[0].obs=[[0,2.2,1.0]]; IN.dx_onsen.back[1].obs=[[0,2.0,1.0]];
/* ═══════════ 방/포털/사연 등록 ═══════════ */
BL.forEach(function(b){
  var D=IN[b.id]; if(!D) return;
  var mainS=D.main[0], title=D.main[1], subt=D.main[2], mex=mainS.extra;
  var up=D.up, back=D.back;
  if(up) mainS.up={t:up[0]}; if(back) mainS.back={t:back[0]};
  var mb=roomFrom(mainS,title,subt,mex); mb._xw=1; R[b.id]=mb;
  window.STORIES[b.id]={t:D.story[0],s:D.story[1]};
  var ports=[];
  if(up){ var uid=b.id+'__up', us=up[1]; us.isSub=1; var ub=roomFrom(us,b.name+' · '+up[0],'2F · 위층',us.extra); ub._xw=1; R[uid]=ub;
    window.ROOM_META[uid]={parent:b.id,spawn:[0,.9],backAt:[-1.35,1.5]}; ports.push({x:-2.0,z:1.87,r:.42,to:uid,label:up[0]});
    window.STORIES[uid]={t:b.name+' · '+up[0],s:us.npcs.map(function(n){ return n.n+': “'+n.l[0]+'”'; }).join('<br>')}; }
  if(back){ var bid=b.id+'__back', bs=back[1]; bs.isSub=1; var bb=roomFrom(bs,b.name+' · '+back[0],'뒷공간',bs.extra); bb._xw=1; R[bid]=bb;
    window.ROOM_META[bid]={parent:b.id,spawn:[0,.9],backAt:[1.35,1.5]}; ports.push({x:2.0,z:1.9,r:.42,to:bid,label:back[0]});
    window.STORIES[bid]={t:b.name+' · '+back[0],s:bs.npcs.map(function(n){ return n.n+': “'+n.l[0]+'”'; }).join('<br>')}; }
  window.ROOM_PORTALS[b.id]=(window.ROOM_PORTALS[b.id]||[]).concat(ports);
});
window.DX_BUILDINGS=BL;
})();
