/* yeosu.js — 여수 구역 (x 8..68, z 180..338)
 *  바다(동쪽·북쪽) · 해안/부두 · 보트(BOAT) · 해양 생물 · 이순신포차거리(해물삼합) · 특색 건물 9채(+층/방 확장) · 오동도 · 돌산대교 · 케이블카
 *  좌표 규약: 건물·소품은 z>=214 (또는 x>=34 && z>=180), 진입로 x 33..36 (z 180→214).
 *  - 육지: x < shoreX(z) (≈50±3) 이고 z < coastZ(x) (≈298±3). 그 밖은 바다. 터레인의 기본 '동쪽 바다' COL.water(x>~39)가 육지까지 덮고 있어
 *    육지 띠마다 COL.bridge 로 덮어 걸을 수 있게 하고, 바다/부두/섬은 별도 처리한다.
 *  - 방 id 는 'yeosu_*'. 방 빌더에는 _xw=1 을 달아 interiors_x 의 자동 확장 포털과 겹치지 않게 한다.
 */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL) return;
var G3=window.G3, COL=window.COL;
window.WORLD_RESERVE=window.WORLD_RESERVE||[]; window.WORLD_RESERVE.push([30,262,45]);
window.ROOM_BUILDERS=window.ROOM_BUILDERS||{}; window.ROOM_PORTALS=window.ROOM_PORTALS||{}; window.ROOM_META=window.ROOM_META||{}; window.STORIES=window.STORIES||{};
var R=window.ROOM_BUILDERS;
var FONT='"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif,"Noto Color Emoji"';
var _s=4242; function rnd(){ _s=(_s*1664525+1013904223)>>>0; return _s/4294967296; } function rr(a,b){ return a+(b-a)*rnd(); }
function clamp(v,a,b){ return v<a?a:(v>b?b:v); } function wrap(a){ while(a>PI)a-=PI*2; while(a<-PI)a+=PI*2; return a; }

/* ═════════════ 지리 ═════════════ */
function shoreX(z){ return 50+3*Math.sin(z/17); }          // 동쪽 해안선
function coastZ(x){ return 298+3*Math.sin(x/9); }          // 북쪽 해안선
var ISL={x:36,z:322,r:7.2};                                 // 오동도
var OLDP={x0:20.3,x1:23.7,z0:296.5,z1:308.6};               // 옛 부두 자리: 이제 찻길이 지난다
var PIER={x0:41.3,x1:44.7,z0:295.4,z1:304.4}, PY=.52;       // 부두(보트 충돌용)와 상판 높이
var DOCK={x:43,z:302.4,r:2.7};
var XMIN=8, XMAX=67.4, ZMAX=337;
function onIsland(x,z,m){ var dx=x-ISL.x, dz=z-ISL.z; return dx*dx+dz*dz<(ISL.r+(m||0))*(ISL.r+(m||0)); }
function inPier(x,z,m){ m=m||0; return x>PIER.x0-m&&x<PIER.x1+m&&z>PIER.z0-m&&z<PIER.z1+m; }
/* 바다를 가로지르는 찻길(둑길): 물도 고래도 부표도 두지 않는다 */ var CAUSE=[[19.7,25,296.5,341],[6,31.6,303.4,311]]; function inCause(x,z,m){ m=m||0; for(var i=0;i<2;i++){ var c=CAUSE[i]; if(x>c[0]-m&&x<c[1]+m&&z>c[2]-m&&z<c[3]+m) return true; } return false; }
function isSea(x,z){ if(inCause(x,z)) return false; if(onIsland(x,z)) return false; if(inPier(x,z)||x>OLDP.x0&&x<OLDP.x1&&z>OLDP.z0&&z<OLDP.z1) return false; return z>180 && x>=XMIN-1 && x<=XMAX+1.6 && (x>shoreX(z) || z>coastZ(x)); }
window.YEOSEA=isSea; /* 보이는 바다(waterround.js 가 물 판정에 쓴다) */
/* 나무다리는 가운데 도개교(worldfix.js)로만, 방파제·찻길은 못 지난다 */ function open(x,z){ if(COL.inWater(x,z)) return true; var L=window.__worldfix&&__worldfix.gates||[]; for(var i=0;i<L.length;i++) if(Math.abs(z-L[i].z)<2.4&&Math.abs(x-L[i].x)<2.5) return true; return false; }
function boatOK(x,z){ if(x>XMAX||x<XMIN+1||z>ZMAX||z<190) return false;
  var r=0.9, a=[[0,0],[r,0],[-r,0],[0,r],[0,-r]]; for(var i=0;i<5;i++){ var px=x+a[i][0], pz=z+a[i][1]; if(!isSea(px,pz)||inPier(px,pz,0.2)||!open(px,pz)) return false; } return true; }

/* ═════════════ 정점색 병합 빌더 ═════════════ */
var _o=new T.Object3D(), _m3=new T.Matrix3(), _v=new T.Vector3(), _cl=new T.Color(), _mt=new T.Matrix4();
function Bld(){ this.p=[]; this.n=[]; this.c=[]; }
Bld.prototype.addM=function(geo,col,m){ var g=geo.index?geo.toNonIndexed():geo; _m3.getNormalMatrix(m); _cl.setHex(col);
  var pa=g.attributes.position.array, na=g.attributes.normal.array;
  for(var i=0;i<pa.length;i+=3){ _v.set(pa[i],pa[i+1],pa[i+2]).applyMatrix4(m); this.p.push(_v.x,_v.y,_v.z); _v.set(na[i],na[i+1],na[i+2]).applyMatrix3(_m3).normalize(); this.n.push(_v.x,_v.y,_v.z); this.c.push(_cl.r,_cl.g,_cl.b); } return this; };
Bld.prototype.add=function(geo,col,x,y,z,sx,sy,sz,rx,ry,rz){ _o.position.set(x||0,y||0,z||0); _o.rotation.set(rx||0,ry||0,rz||0); _o.scale.set(sx==null?1:sx,sy==null?1:sy,sz==null?1:sz); _o.updateMatrix(); return this.addM(geo,col,_o.matrix); };
var UB=new T.BoxGeometry(1,1,1), UC=new T.CylinderGeometry(.5,.5,1,14), US=new T.SphereGeometry(.5,12,9), UK=new T.ConeGeometry(.5,1,12), UP=new T.ConeGeometry(.7071,1,4), UT=new T.TorusGeometry(.5,.08,8,22), UH=new T.SphereGeometry(.5,12,6,0,PI*2,0,PI/2);
Bld.prototype.bx=function(c,x,y,z,w,h,d,ry,rx,rz){ return this.add(UB,c,x,y,z,w,h,d,rx||0,ry||0,rz||0); };
Bld.prototype.cy=function(c,x,y,z,r,h,rx,rz){ return this.add(UC,c,x,y,z,r*2,h,r*2,rx||0,0,rz||0); };
Bld.prototype.sp=function(c,x,y,z,rx,ry,rz){ return this.add(US,c,x,y,z,rx*2,(ry==null?rx:ry)*2,(rz==null?rx:rz)*2); };
Bld.prototype.cone=function(c,x,y,z,r,h,rx,rz){ return this.add(UK,c,x,y,z,r*2,h,r*2,rx||0,0,rz||0); };
Bld.prototype.pyr=function(c,x,y,z,w,h,d){ return this.add(UP,c,x,y,z,w,h,d,0,PI/4,0); };   // 사각뿔(지붕)
Bld.prototype.dome=function(c,x,y,z,rx,ry,rz){ return this.add(UH,c,x,y,z,rx*2,ry*2,rz*2); };
Bld.prototype.line=function(c,x1,y1,z1,x2,y2,z2,th){ var d=new T.Vector3(x2-x1,y2-y1,z2-z1), L=d.length(); var q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());
  _mt.compose(new T.Vector3((x1+x2)/2,(y1+y2)/2,(z1+z2)/2),q,new T.Vector3(th,L,th)); return this.addM(UC,c,_mt); };
Bld.prototype.mesh=function(mat){ var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3)); g.setAttribute('color',new T.Float32BufferAttribute(this.c,3)); g.computeBoundingSphere(); return new T.Mesh(g,mat); };
var MV=null, MG=null;   // 불투명 정점색 재질 / 밤 발광 정점색 재질
function mats(){ if(MV) return; MV=G3.mat(0xffffff,{roughness:.9}); MV.vertexColors=true; MG=G3.mat(0xffffff,{roughness:.6}); MG.vertexColors=true; MG.emissive=new T.Color(0xffd890); MG.emissiveIntensity=.3; }

/* 캔버스 간판(발광) */
function signTex(w,h,lines,bg,bd){ var c=document.createElement('canvas'); c.width=Math.round(w*170); c.height=Math.round(h*170); var x=c.getContext('2d'), W=c.width, H=c.height;
  x.fillStyle=bg||'#2a3a4a'; x.fillRect(0,0,W,H); if(bd){ x.strokeStyle=bd; x.lineWidth=7; x.strokeRect(5,5,W-10,H-10); }
  x.textAlign='center'; x.textBaseline='middle'; var n=lines.length, hh=H/n;
  for(var i=0;i<n;i++){ var L=lines[i]; x.font=(L[3]||'900')+' '+Math.round(hh*L[1])+'px '+FONT; x.fillStyle=L[2]||'#fff'; x.fillText(L[0],W/2,hh*(i+.54),W-18); }
  var t=new T.CanvasTexture(c); if(T.sRGBEncoding) t.encoding=T.sRGBEncoding; return t; }
var signMats=[];
function sign(g,w,h,lines,bg,bd,x,y,z,ry,glow){ var t=signTex(w,h,lines,bg,bd), m=G3.curveMat(new T.MeshStandardMaterial({map:t,roughness:.8,side:T.DoubleSide}));
  m.emissive=new T.Color(0xffffff); m.emissiveMap=t; m.emissiveIntensity=glow||.3; m.userData={base:glow||.3}; signMats.push(m);
  var me=new T.Mesh(new T.PlaneGeometry(w,h),m); me.position.set(x,y,z); me.rotation.y=ry||0; g.add(me); return me; }

/* ═════════════ 건물 정의 ═════════════ */
var BL=[
 {id:'yeosu_aqua,',name:'아쿠아플라넷 여수',cx:41,cz:196,hw:4,hd:2.8,k:'aqua',s:[['아쿠아플라넷 여수',.5,'#fff'],['AQUAPLANET YEOSU · 수조 터널',.24,'#9ae8ff','700']],bg:'#0e4a7a',th:'landmark'},
 {id:'yeosu_cafe',name:'낭만포차 카페',cx:12,cz:222,hw:2.4,hd:2,k:'cafe',s:[['낭만포차 카페',.55,'#fff'],['여수 밤바다 · 루프탑',.26,'#ffd890','700']],bg:'#8a3a4a',th:'landmark'},
 {id:'yeosu_turtle',name:'이순신 거북선 전시관',cx:11,cz:244,hw:2.7,hd:2.2,k:'hall',s:[['이순신 거북선 전시관',.46,'#fff'],['忠武公 · 龜船 TURTLE SHIP',.24,'#ffd890','700']],bg:'#2a4a3a',th:'landmark'},
 {id:'yeosu_market',name:'여수 수산시장',cx:22,cz:264,hw:3.5,hd:2.6,k:'market',s:[['여수 수산시장',.55,'#fff'],['회 · 돌산갓 · 갓김치 · 삼치',.26,'#ffe27a','700']],bg:'#1a5a8a',th:'landmark'},
 {id:'yeosu_temple',name:'향일암 풍 사찰',cx:12,cz:284,hw:3,hd:2.6,k:'temple',s:[['향일암 向日庵',.55,'#ffe9a8'],['해돋이 사찰 · 금오산',.26,'#fff','700']],bg:'#5a2a1a',th:'landmark'},
 {id:'yeosu_bigo',name:'빅오 엑스포 전시관',cx:26,cz:290,hw:2.6,hd:2.3,k:'bigo',s:[['빅오 BIG-O 전시관',.5,'#fff'],['여수세계박람회 EXPO 2012',.24,'#7ae8ff','700']],bg:'#1a2a5a',th:'landmark'},
 {id:'yeosu_cable',name:'해상케이블카 승강장',cx:42,cz:270,hw:2.8,hd:2.2,k:'cable',s:[['해상케이블카',.55,'#fff'],['돌산 ↔ 자산 · SEA CABLE CAR',.24,'#ffd0d0','700']],bg:'#c03a3a',th:'landmark'},
 {id:'yeosu_view',name:'돌산대교 전망대',cx:36,cz:284,hw:2.2,hd:2,k:'view',s:[['돌산대교 전망대',.5,'#fff'],['DOLSAN BRIDGE VIEW',.26,'#ffb0b0','700']],bg:'#8a1a2a',th:'landmark'},
 {id:'yeosu_light',name:'오동도 등대',cx:36,cz:322,hw:1.6,hd:1.6,k:'light',s:[['오동도 등대',.55,'#fff'],['동백섬 · 방파제 길',.26,'#ffb8c8','700']],bg:'#aa2a3a',th:'landmark'}
];
BL[0].id='yeosu_aqua';
var POCHA=[
 ['이순신포차 본점','순자 이모','해물삼합 大 59,000'],['여수 밤바다 포차','대박 삼촌','밤바다 한 상'],['갯내음 장어포차','갯순이','장어탕 · 삼합'],['돌산갓 포차','돌쇠 아재','갓김치 삼합'],['파도소리 서대회','파도 이모','서대회무침'],
 ['낭만 해물삼합','낭만 형님','낭만 삼합 小'],['바다향 딱새우','딱새 할매','딱새우 회'],['삼합 장군','장군 아재','삼합 특大'],['막걸리 갓포차','막걸리 누나','갓김치 막걸리'],['동백 포차','동백 아줌마','전복 삼합']];
var PX=[30,42], PZ=[229,234,239,244,249], POCHA_POS=[];
for(var pi=0;pi<10;pi++){ var side=pi<5?0:1, zz=PZ[pi%5]; POCHA_POS.push({id:'yeosu_pocha'+(pi+1),i:pi,cx:PX[side],cz:zz,face:side===0?1:-1}); }
if(window.LAYOUT){ LAYOUT.remap(BL,{tag:'yeosu',kx:'cx',kz:'cz'}); LAYOUT.remap(POCHA_POS,{tag:'yeosu_pocha',kx:'cx',kz:'cz',hw:1.7,hd:1.7}); }   // 배치 규칙
/* 포차 천막의 정면(입구)은 필지 법선(가장 가까운 도로 쪽, LAYOUT.siteInfo)을 따른다. 정보가 없으면 옛 방향(±x) */
POCHA_POS.forEach(function(pc){ var si=window.LAYOUT&&LAYOUT.siteInfo&&LAYOUT.siteInfo[pc.id]; pc.fx=si&&si.f?si.f[0]:pc.face; pc.fz=si&&si.f?si.f[1]:0; pc.yaw=Math.atan2(-pc.fx,-pc.fz); });

/* ── 이순신포차거리 호객 상인: events.js 가 이 목록으로 상인 NPC 를 만들어 플레이어에게 다가와 호객한다 ── */
function vLines(i,nm){ var st=nm[0], ow=nm[1], mn=nm[2];
  var T=[
   [st+' 오세요~ '+mn+' 방금 나왔어요!','총각 처자~ 여기 앉아봐요, 인심 팍팍 쓸게!','여수 왔으면 삼합은 필수지~ 우리 집이 원조!'],
   ['잠깐만요! '+mn+' 한 번만 드셔봐요~','밤바다 보면서 한 잔 어때요? 안주는 내가 책임질게!','오늘 전복 갓 들어왔어! 지금이 딱이야~'],
   ['어이쿠 손님 어서 와요! '+st+'이 제일 맛나요~','장어탕 한 그릇이면 피로가 싹 풀려요!','줄 안 서도 돼요, 바로 앉으세요~'],
   ['갓김치 한 점 먹어보고 가요! 공짜예요~','돌산 갓김치에 '+mn+', 이게 여수의 맛이지!','사진 찍어줄게요, 일단 앉아봐요~'],
   ['아가씨 총각 서대회 무침 몰라요? 새콤달콤해요~','우리 집 막걸리 서비스! 일단 앉으세요~','파도 소리 들으면서 먹으면 두 배 맛있어요!'],
   ['형님 누님 우리 집 와요! '+mn+' 작은 걸로도 되니까!','낭만이 별거예요? 삼합 한 점이 낭만이지~','오늘만 사이다 서비스 갑니다!'],
   ['딱새우 회 먹어봤어요? 안 먹어봤으면 손해!','여기요 여기~ '+st+' 자리 많아요!','할매가 정성으로 해주는 거야, 속는 셈 치고 와봐요~'],
   ['삼합 특대 있어요! 셋이 먹어도 남아요~','장군 아재가 큰 거 먹여줄게, 이리 와요!','우리 집 불판 지금 딱 달았어요! 어서 와요~'],
   ['막걸리 한 사발에 갓김치 올려 먹어봐요~','누나가 오늘 특별히 깎아줄게! 와봐요~','비 와도 괜찮아요, 우리 집은 지붕 있어요!'],
   ['동백꽃처럼 예쁜 손님~ 전복 삼합 어때요?','이모가 맛있게 싸줄게요, 어서 와요!','오동도 가기 전에 배부터 채워야지~ 우리 집으로!']];
  return T[i%T.length]; }
window.VENDOR_SPOTS=POCHA_POS.map(function(pc){ var nm=POCHA[pc.i]; return {x:pc.cx+pc.face*2.7,z:pc.cz+.9,name:nm[1],lines:vLines(pc.i,nm),col:[0xd8482a,0x2a8a6a,0xc8a020,0x8a4aa0,0x2a6ab0][pc.i%5]}; });

/* 지형에 보행 영역 등록(터레인의 동쪽 바다 판정이 육지까지 덮음) */
function registerLand(){
  for(var z=181;z<=295;z+=2){ var x0=37.5, x1=shoreX(z)-0.5; if(x1>x0+0.2) COL.bridge((x0+x1)/2,z,(x1-x0)/2+0.1,1.05); }
  COL.water(function(x,z){ return isSea(x,z); });
  [PIER,OLDP].forEach(function(p){ COL.bridge((p.x0+p.x1)/2,(p.z0+p.z1)/2,(p.x1-p.x0)/2,(p.z1-p.z0)/2); });          // 부두 · 옛 부두(찻길)
  for(var z2=coastZ(36)-1;z2<ISL.z-ISL.r+1;z2+=1.8) COL.bridge(36,z2,1.2,1.1);                           // 오동도 방파제 길
  /* 방파제 길과 섬은 바다 표면(.30)보다 높다: 걷는 높이도 보이는 바닥에 맞춘다 */ if(window.GH&&!window.GH.__odo){ var g0=window.GH, zA=coastZ(36)-.7, zB=ISL.z-ISL.r, g1=function(x,z){ var h=g0(x,z); if(x>PIER.x0&&x<PIER.x1&&z>PIER.z0-1.2&&z<PIER.z1){ var pv=h+(PY-h)*Math.min(1,(z-PIER.z0+1.2)/1.8); return pv>h?pv:h; } if(x<ISL.x-8||x>ISL.x+8||z<zA-2||z>ISL.z+8) return h; if(Math.abs(x-36)<1.35&&z<zB+1.6){ var k=z<zA?1+(z-zA)/1.6:z>zB-.2?1-(z-zB+.2)/1.8:1, lo=z<zA?h:.31, v=lo+(.44-lo)*k; if(k>0&&v>h) h=v; } var d=Math.hypot(x-ISL.x,z-ISL.z); if(d<ISL.r){ var u=d<ISL.r-.8?.34:.31; if(u>h) h=u; } return h; }; Object.keys(g0).forEach(function(q){ g1[q]=g0[q]; }); g1.__odo=1; window.GH=g1; window.DECKS=(window.DECKS||[]).concat([[34.5,37.5,zA-1.8,zB+.6],[41,45,294,304.6]]); /* 갈대·유목이 상판을 뚫고 나오지 않게(roadclear 가 치운다) */ }
  for(var ix=-ISL.r;ix<=ISL.r;ix+=2.2) for(var iz=-ISL.r;iz<=ISL.r;iz+=2.2){ if(ix*ix+iz*iz<=(ISL.r+.6)*(ISL.r+.6)) COL.bridge(ISL.x+ix,ISL.z+iz,1.3,1.3); }
}

/* ═════════════ 외관 ═════════════ */
var ext={g:null,t:0,groups:[],lights:null,bulbMat:null,jets:[],cab:null,fleet:[],spr:[]};
function building(def){
  var b=new Bld(), g=new T.Group(); g.position.set(def.cx,0,def.cz);
  var hw=def.hw, hd=def.hd, k=def.k, gl=new Bld(), top=4;
  function door(wc,x,w,h){ b.bx(0x4a3020,x||0,h/2,-hd-.04,w,h,.12); b.bx(0xf0e0c0,x||0,h+.1,-hd-.06,w+.3,.14,.14); }
  if(k==='aqua'){ b.bx(0xdce8f0,0,2.2,0,hw*2,4.4,hd*2); b.bx(0x1a7ab0,0,4.55,0,hw*2+.2,.3,hd*2+.2);
    for(var i=-3;i<=3;i++) b.cy(0x3ab0d8,i*1.1,5.1,0,.55,hd*2-.2,PI/2,0);                           // 물결 지붕
    b.sp(0x2a8ac0,0,6.3,0,1.6,.9,.6); b.cone(0x2a8ac0,2.0,6.3,0,.5,1.3,0,-PI/2); b.cone(0xffb040,-1.9,6.3,0,.4,.9,0,PI/2);   // 대형 물고기 조형
    for(var w=-2;w<=2;w+=2){ gl.bx(0x9adcff,w*1.4,2.3,-hd-.03,1.2,1.7,.06); } door(0,0,1.4,2.3); top=6.9; }
  else if(k==='cafe'){ b.bx(0xf4d8e0,0,1.5,0,hw*2,3,hd*2); b.pyr(0xb04a5a,0,3.9,0,hw*2.6,1.7,hd*2.6); b.bx(0xe8c0c8,0,.1,-hd-.7,hw*2+.4,.2,1.4);
    b.bx(0xd8506a,0,2.65,-hd-.8,hw*2.2,.12,1.5,0,.25,0); [-1,1].forEach(function(s){ b.cy(0x8a5a3a,s*(hw+.1),1.3,-hd-1.4,.06,2.6); });
    gl.bx(0xffe8a0,-1.4,1.7,-hd-.03,.9,1.1,.06); gl.bx(0xffe8a0,1.4,1.7,-hd-.03,.9,1.1,.06); door(0,0,.9,2.1); top=5; }
  else if(k==='hall'){ b.bx(0xe8d9b8,0,1.8,0,hw*2,3.6,hd*2); b.pyr(0x2f5a46,0,4.6,0,hw*2.7,2.0,hd*2.7); b.bx(0x8a2a1a,0,3.65,0,hw*2+.1,.16,hd*2+.1);
    [-1.9,-.6,.6,1.9].forEach(function(x){ b.cy(0xa83a2a,x,1.6,-hd-.55,.15,3.2); }); b.bx(0x5a3a2a,0,3.3,-hd-.55,hw*2,.2,.6);
    gl.bx(0xffe2a0,-1.8,2,-hd-.03,.7,.9,.06); gl.bx(0xffe2a0,1.8,2,-hd-.03,.7,.9,.06); door(0,0,1.1,2.2); top=6; }
  else if(k==='market'){ b.bx(0xe4eef2,0,1.5,0,hw*2,3,hd*2); b.bx(0x2a7ab0,0,3.1,0,hw*2+.3,.3,hd*2+.3);
    for(var a=0;a<10;a++) b.bx(a%2?0xffffff:0xe04a3a,-hw+.35+a*.7,2.5,-hd-.9,.7,.1,1.6,0,.35,0);
    b.bx(0x8a6a44,-1.5,.5,-hd-1.2,1.6,.5,.9); b.bx(0x8a6a44,1.5,.5,-hd-1.2,1.6,.5,.9);
    for(var f=0;f<6;f++) b.sp([0xe0e8ee,0xf0a060,0x9ab0c0][f%3],-2+f*.8,.85,-hd-1.2,.22,.1,.1);
    b.sp(0xe85a5a,2.5,3.7,-.4,.5,.4,.3); door(0,0,1.2,2.2); top=4; }
  else if(k==='temple'){ b.bx(0xc8b898,0,.4,0,hw*2+1,.8,hd*2+1); b.bx(0xa83a2a,0,2.1,0,hw*2-.4,2.6,hd*2-.4);
    [0,1].forEach(function(l){ b.pyr(0x3a4a4a,0,3.6+l*1.5,0,(hw*2+1.4)*(1-l*.35),1.1,(hd*2+1.4)*(1-l*.35)); }); b.cone(0xe8c040,0,6.3,0,.16,.7);
    [-1.6,1.6].forEach(function(x){ b.cy(0x8a2a1a,x,1.6,-hd-.4,.16,2.4); }); for(var s=0;s<4;s++) b.bx(0xb0a890,0,.1+s*.2,-hd-1-(3-s)*.4,2.2,.2,.4);
    gl.sp(0xffc060,-2.2,1.6,-hd-.6,.18); gl.sp(0xffc060,2.2,1.6,-hd-.6,.18); door(0,0,1.2,2.0); top=7; }
  else if(k==='bigo'){ b.bx(0xdfe6f0,0,1.5,0,hw*2,3,hd*2); b.bx(0x2a3a7a,0,3.1,0,hw*2+.2,.25,hd*2+.2);
    b.add(UT,0x7ae8ff,0,5.4,0,5,5,5,0,0,0); b.add(UT,0x4a8aff,0,5.4,0,4.2,4.2,4.2,0,PI/2,0); b.cone(0xffffff,0,5.4,0,.5,2.8); b.cy(0x3a4a7a,0,3.7,0,.4,1);
    gl.bx(0x9ad8ff,-1.6,1.8,-hd-.03,1,1.3,.06); gl.bx(0x9ad8ff,1.6,1.8,-hd-.03,1,1.3,.06); door(0,0,1.1,2.2); top=8; }
  else if(k==='cable'){ b.bx(0xf0f0f4,0,2,0,hw*2,4,hd*2); b.bx(0xd03a3a,0,4.15,0,hw*2+.3,.3,hd*2+.3); b.add(UT,0x6a6a72,0,3.2,hd+.1,2,2,2,0,0,0);
    b.bx(0x8a8a92,-1.9,5.2,0,.3,2,.3); b.bx(0x8a8a92,1.9,5.2,0,.3,2,.3); b.bx(0x2a2a30,0,6.2,0,4.4,.2,.4);
    gl.bx(0xffe8a0,0,2.4,-hd-.03,2.2,1.2,.06); door(0,0,1.2,2.2); top=6.5; }
  else if(k==='view'){ b.cy(0xe8e0d0,0,2.2,0,1.5,4.4); b.cy(0x8a1a2a,0,4.5,0,1.9,.4); b.cy(0x9ad0e8,0,5.3,0,1.6,1.1); b.cone(0xa83a4a,0,6.5,0,1.9,1.3);
    gl.bx(0xffe8a0,0,1.8,-1.5,.8,1.2,.06); b.bx(0x4a3020,0,1.1,-1.5,1.1,2.2,.14); top=7.5; }
  else if(k==='light'){ b.cy(0xf4f4f0,0,2.6,0,1.35,5.2); b.cy(0xd03a3a,0,1.4,0,1.42,.5); b.cy(0xd03a3a,0,3.8,0,1.3,.5); b.cy(0x2a2a30,0,5.4,0,1.5,.2); b.cy(0xaaddff,0,6,0,.9,1); b.cone(0xd03a3a,0,6.9,0,1.1,.9);
    gl.sp(0xfff0a0,0,6,0,.7); b.bx(0x4a3020,0,1.1,-1.35,1,2.2,.12); top=7.5; }
  else if(k==='pocha'){ /* 아래 별도 */ }
  g.userData.top=top;
  var m1=b.mesh(MV); g.add(m1); if(gl.p.length){ var m2=gl.mesh(MG); g.add(m2); }
  sign(g,Math.min(hw*2+.6,6.4),1.0,def.s,def.bg,'#ffffff',0,k==='cafe'?3.4:top-.4>4?(k==='market'||k==='cable'?4.4:Math.min(top-.6,4.9)):4.1,k==='cafe'?-hd*1.3-.75:-hd-.12,PI,.35);   /* 카페는 지붕 위가 아니라 처마 앞에 단다 */
  return g;
}
function pochaTent(pc,nm){
  var b=new Bld(), gl=new Bld(), g=new T.Group(); var hw=1.7, hd=1.7;
  g.position.set(pc.cx,0,pc.cz); g.rotation.y=pc.yaw;
  b.bx(0x8a6a48,0,.08,0,hw*2,.16,hd*2);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ b.cy(0x6a4a30,q[0]*(hw-.1),1.2,q[1]*(hd-.1),.06,2.4); });
  b.bx(0xe8782a,0,2.62,0,hw*2+.4,.1,hd*2+.4,0,0,0); for(var i=0;i<7;i++) b.bx(i%2?0xffffff:0xe8782a,-hw+.25+i*.5,2.7,-.9,.5,.06,1.9,0,.28,0), b.bx(i%2?0xffffff:0xe8782a,-hw+.25+i*.5,2.7,.9,.5,.06,1.9,0,-.28,0);
  b.bx(0xf0d8a0,-hw+.05,1.3,0,.08,2,hd*2-.2); b.bx(0xf0d8a0,hw-.05,1.3,.0,.08,2,hd*2-.2); b.bx(0xf0d8a0,0,1.3,hd-.05,hw*2-.2,2,.08);             // 비닐 천막 벽(뒤/양옆)
  b.bx(0x8a5a38,0,.55,-.5,1.6,.12,.7); b.bx(0x5a3a28,0,.3,-.5,1.5,.5,.6);                                                                          // 철판 테이블
  b.cy(0x2a2a2e,0,.64,-.5,.3,.05); b.sp(0xf0e8d8,-.1,.7,-.5,.12,.07,.12); b.sp(0xe0583a,.12,.72,-.45,.1,.07,.1); b.sp(0xf09040,0,.74,-.62,.09,.05,.07);
  [-1,1].forEach(function(s){ b.cy(0xd83a3a,s*1.0,.3,-.5,.22,.55); });
  for(var k2=0;k2<8;k2++) gl.sp([0xffe08a,0xff9a6a,0xfff0c0][k2%3],-hw+.2+k2*.43,2.45,-hd-.05,.07);
  g.add(b.mesh(MV)); g.add(gl.mesh(MG));
  sign(g,3.0,.7,[[nm[0],.58,'#fff'],['해물삼합 · 이순신포차거리',.28,'#ffe27a','700']],'#b8421a','#ffe27a',0,2.1,-hd-.3,PI,.5);
  var sm=sign(g,2.2,.5,[['海鮮三合',.7,'#ff6a4a'],['',.1,'#fff']],'#fff4d8','#b8421a',1.2,1.25,-hd-.15,PI,.15);
  return g;
}

/* ═════════════ 장식(광장·가로등·벤치·바다 다리 등) ═════════════ */
function decorMesh(){
  var b=new Bld(), gl=new Bld();
  // 진입로(x33..36, z180..214) + 해안 산책로/광장 바닥
  b.bx(0xc8b898,34.5,.03,197,3.2,.06,34); b.bx(0xd8cdb8,28,.03,215,38,.06,3.4);
  b.cy(0xd8cdb8,20,.035,226,7,.07); b.cy(0xe8dec8,20,.04,226,5.2,.08);             // 이순신광장 원형
  b.bx(0xe0d4bc,36,.03,238,3.6,.06,26); b.bx(0xe0d4bc,36,.03,276,13,.06,6);           // 포차거리 길/전망 산책로
  b.bx(0xc8b898,22,.03,272,14,.06,2.6); b.bx(0xc8b898,22,.03,250,2.6,.06,40);
  // 이순신 장군상 + 받침
  b.cy(0xb8b0a0,20,.5,226,1.5,1); b.cy(0x9a9488,20,1.6,226,1.0,1.4); b.cy(0x7a8a6a,20,3.1,226,.36,1.6); b.sp(0xe8c8a0,20,4.1,226,.3); b.cone(0x5a4a3a,20,4.4,226,.34,.28);
  b.bx(0xd0d0d8,20.5,3.3,226.2,.06,1.6,.06,0,0,.2); b.bx(0x3a5a8a,20,3.6,226,1,.18,.7);
  COL.circle(20,226,1.6);
  // 거북선 모형(광장 앞)
  var tx=14,tz=222.2; b.bx(0x6a4a30,tx,.55,tz,3.2,.5,1.2); b.bx(0x5a3a28,tx,.3,tz,3,.4,1.0); b.dome(0x3a5a3a,tx,.8,tz,1.5,.6,.55); for(var i=0;i<9;i++) b.cone(0xc8c8c8,tx-1+i*.25,1.45,tz+(i%2?.12:-.12),.05,.25);
  b.cone(0xc83a2a,tx+1.9,.8,tz,.22,.5,0,-PI/2); b.sp(0x2a2a2a,tx+1.75,.78,tz,.25,.2,.2); b.bx(0xe8e8e8,tx-1.2,1.4,tz,.05,1.2,.05); b.bx(0xc83a2a,tx-1.05,1.8,tz,.3,.2,.02);
  COL.box(tx,tz,1.8,.8);
  // 빅오 분수 링(쇼 광장)
  var bx0=30, bz0=276; b.cy(0x9ad8f0,bx0,.1,bz0,3.2,.2); b.cy(0x2a6aa0,bx0,.15,bz0,2.9,.2); b.add(UT,0x7ae8ff,bx0,2.4,bz0,5,5,5,0,PI/2,0); b.add(UT,0xffffff,bx0,2.4,bz0,4.2,4.2,4.2,0,0,0);
  b.cy(0x4a4a60,bx0,1.2,bz0,.2,2.4); COL.circle(bx0,bz0,3.3);
  for(var j=0;j<14;j++){ var a=j/14*PI*2; ext.jets.push({x:bx0+Math.cos(a)*2.5,z:bz0+Math.sin(a)*2.5,s:j}); }
  // 가로등 + 벤치 + 나무
  function lamp(x,z){ b.cy(0x4a4a50,x,1.4,z,.06,2.8); gl.sp(0xffe8a8,x,2.9,z,.2); COL.circle(x,z,.15); }
  function bench(x,z,ry){ COL.box(x,z,.65,.28); if(!ry) (window.BENCH=window.BENCH||[]).push({x:x,z:z,h:Math.PI,y:.49,w:.6}); b.bx(0x8a5a38,x,.45,z,1.2,.08,.4,ry); b.bx(0x8a5a38,x,.7,z+(ry? 0:.2),1.2,.4,.06,ry); b.bx(0x4a4a50,x-.5,.22,z,.06,.44,.36,ry); b.bx(0x4a4a50,x+.5,.22,z,.06,.44,.36,ry); }
  for(var z=186;z<=212;z+=8){ lamp(32.4,z); lamp(36.6,z); }
  for(var x=14;x<=44;x+=6) lamp(x,215.8);
  for(var z3=226;z3<=290;z3+=8){ lamp(33,z3+1); lamp(39.5,z3+1); }
  [[18,216.5,0],[26,216.5,0],[24,284,0],[16,268,0],[34,276,0]].forEach(function(q){ bench(q[0],q[1],q[2]); });
  [[16,214],[28,252],[8.5,256],[44,214],[44,288],[18,296],[8.5,300]].forEach(function(q){ if(isSea(q[0],q[1])) return; b.cy(0x7a5a3a,q[0],.7,q[1],.14,1.4); b.cone(0x3a8a4a,q[0],2.2,q[1],.9,2); b.cone(0x4a9a5a,q[0],3,q[1],.65,1.4); COL.circle(q[0],q[1],.3); });
  // 부두 + 방파제 길 + 오동도 동백숲
  /* ⚓ 요트 부두: 널판 상판 + 기둥 + 계선줄 기둥(볼라드) + 방현재 + 끝 등불 */ var pL=PIER.z1-PIER.z0, pC=(PIER.z0+PIER.z1)/2, px0=(PIER.x0+PIER.x1)/2; b.bx(0x7a5a3a,px0,PY-.12,pC,3.3,.14,pL); for(var pk=0;pk<pL/.36;pk++) b.bx([0xb08a5e,0xa67f54,0xb8946a][pk%3],px0,PY-.025,PIER.z0+.18+pk*.36,3.4,.05,.33); b.bx(0xa88456,px0,(PY+.16)/2,PIER.z0-.5,3.2,.06,1.35,0,-.26);
  for(var pz=PIER.z0+.6;pz<=PIER.z1;pz+=2){ [-1.72,1.72].forEach(function(e){ b.cy(0x5a4028,px0+e,.25,pz,.1,1.5); b.cy(0xe8e2d4,px0+e,1.01,pz,.11,.05); }); } [[1.45,301.2],[1.45,303.6],[-1.45,302.4]].forEach(function(q){ b.cy(0x3a3f48,px0+q[0],PY+.12,q[1],.08,.26); b.cy(0x3a3f48,px0+q[0],PY+.26,q[1],.13,.05); }); b.cy(0xe8e8e8,px0-1.3,1.4,304,.05,1.8); gl.sp(0xffe08a,px0-1.3,2.4,304,.15); COL.circle(px0-1.3,304,.12);
  /* 물결(.30)에 잠기지 않는 콘크리트 방파제: 상판 + 양쪽 턱 + 볼라드 + 양 끝 비탈 + 물에 잠긴 테트라포드 */ var dA=coastZ(36)-.7, dB=ISL.z-ISL.r-.2, dL=dB-dA, dC=(dA+dB)/2; b.bx(0xc6beae,36,.16,dC,2.6,.56,dL); b.bx(0xc6beae,36,.24,dA-.78,2.6,.2,1.62,0,-.124); b.bx(0xc6beae,36,.29,dB+.78,2.6,.2,1.62,0,.075);
  [-1.24,1.24].forEach(function(ex){ var e0=dA+.4, e1=309.4; b.bx(0xe4ddcf,36+ex,.49,(e0+e1)/2,.14,.12,e1-e0); for(var ez=e0+1;ez<e1;ez+=2.8){ b.cy(0xf2efe6,36+ex,.7,ez,.075,.46); b.cy(0xd8402f,36+ex,.84,ez,.08,.1); } for(ez=e0+2.6;ez<e1-1;ez+=1.25){ var tq=((ez*37)%5)/5; b.bx(0xa9a396,36+ex*1.36,.2+tq*.08,ez,.62,.22,.24,tq*3,.5,.4); b.bx(0x9c968a,36+ex*1.36,.22,ez+.1,.22,.6,.22,tq*2,.4,.7); } }); for(var jz=dA+2.2;jz<dB;jz+=2.2) b.bx(0xaea696,36,.442,jz,2.4,.006,.05);
  b.cy(0xd8c898,ISL.x,.16,ISL.z,ISL.r,.3); b.cy(0x7aaa5a,ISL.x,.19,ISL.z,ISL.r-.8,.3);
  var tr0=[]; for(var ci=0;ci<20;ci++){ var an=rr(0,PI*2), rd=rr(2.6,6.2), qx, qz, fl=[], f; for(f=0;f<6;f++) fl.push([rr(-.5,.5),1.5+rr(-.2,.5),rr(-.5,.5)]);
    /* 동백열차 선로(반지름 약 5.3)를 비우고 안쪽(2.7~3.5)·바깥 띠(6.5)에만, 서로 1.5m 이상 띄워 심는다. 방파제·정류장·포토스팟·낚시터·등대 문 앞은 비운다 */
    if(rd>=4.4){ rd=6.5; } else rd=2.7+(rd-2.6)/1.8*.8;
    qx=ISL.x+Math.cos(an)*rd; qz=ISL.z+Math.sin(an)*rd; if((Math.abs(qx-ISL.x)<2.4&&Math.abs(qz-ISL.z)>4)||(qx>ISL.x+4&&Math.abs(qz-ISL.z+.8)<3)||Math.abs(qx-ISL.x)<1.1||tr0.some(function(t){ return Math.hypot(t[0]-qx,t[1]-qz)<1.5; })) continue; tr0.push([qx,qz]);
    b.cy(0x6a4a30,qx,.5,qz,.1,1); b.sp(0x2a6a3a,qx,1.4,qz,.7,.6,.7); fl.forEach(function(q){ b.sp(0xe8203a,qx+q[0],q[1],qz+q[2],.12); }); COL.circle(qx,qz,.22); } window.__ODO_TREES=tr0.length;
  // 돌산대교(바다 위 장식): 상판 + 주탑 2개 + 케이블
  var bxx=59, zA=252, zB=336; b.bx(0xd8d8dc,bxx,3.4,(zA+zB)/2,3,.3,zB-zA); [282,318].forEach(function(tz2){ b.bx(0xc83a3a,bxx-1.3,6.5,tz2,.5,7.2,.5); b.bx(0xc83a3a,bxx+1.3,6.5,tz2,.5,7.2,.5); b.bx(0xc83a3a,bxx,9.6,tz2,3.1,.45,.5);
    for(var cc=-1;cc<=1;cc+=2) for(var d=1;d<=5;d++){ [bxx-1.3,bxx+1.3].forEach(function(px){ b.line(0xe8d8d0,px,9.4,tz2,px,3.5,tz2+cc*d*6,.05); }); } });
  for(var pz2=zA+4;pz2<zB;pz2+=12){ b.cy(0xb8b8c0,bxx,1.4,pz2,.4,2.8); gl.sp(0xffd890,bxx-1.5,3.9,pz2,.12); gl.sp(0xffd890,bxx+1.5,3.9,pz2,.12); }
  // 케이블카: 승강장 → 바다 위 철탑 → 오동도 쪽
  [0,.4].forEach(function(o){ b.line(0x555560,44.2,5.4,270+o,40,10.2,292+o,.07); b.line(0x555560,40,10.2,292+o,33.4,5.4,313.4+o,.07); }); b.bx(0x8a8a92,40,5,292.2,.5,10,.5); b.cy(0xc8c8d0,40,10.3,292.2,.2,.4);
  // 오동도 쪽 승강장(반대편)
  /* 동백열차 선로(중심 36,322 반지름 5.3)를 막지 않게 방파제 옆으로. 받침대와 충돌 상자 포함 */
  b.bx(0xc0b8a8,33,.2,314.6,3.5,.5,3); b.bx(0xf0f0f4,33,1.6,314.6,2.6,3.2,2.2); b.bx(0xd03a3a,33,3.3,314.6,3,.28,2.6); b.bx(0xffd0d0,33,2.4,313.3,2.2,.5,.1); COL.box(33,314.6,1.3,1.1);
  // 어선·부표(고정)
  b.mesh=Bld.prototype.mesh; return [b.mesh(MV),gl.mesh(MG)];
}
function boatModel(col,col2){ var b=new Bld(); b.bx(col,0,.3,0,1.3,.5,2.6); b.bx(col,0,.45,1.6,.9,.5,.9,0,0,0); b.cone(col,0,.38,1.9,.5,1.0,PI/2,0); b.bx(col2,0,.54,0,1.34,.1,2.64); b.bx(0x8a6a44,0,.5,-.4,1.1,.06,.3); b.bx(0x8a6a44,0,.5,.45,1.1,.06,.3); b.bx(0xffffff,0,.66,-1.0,1.1,.4,.5); return b; }
/* 네모 칸을 inside 의 경계에서 잘라 세모로 (마칭 스퀘어 + 이분법) */
function clip(x,z,s,ins){ var P=[[x,z],[x,z+s],[x+s,z+s],[x+s,z]], f=P.map(function(p){ return ins(p[0],p[1]); }), n=f[0]+f[1]+f[2]+f[3], O=[], T3=[]; if(!n) return T3; if(n===4) return [[P[0],P[1],P[2]],[P[0],P[2],P[3]]];
  for(var k=0;k<4;k++){ var a=P[k], b=P[(k+1)%4], fa=f[k], fb=f[(k+1)%4]; if(fa) O.push(a); if(fa!==fb){ var u=fa?a:b, w=fa?b:a; for(var i=0;i<7;i++){ var m=[(u[0]+w[0])/2,(u[1]+w[1])/2]; if(ins(m[0],m[1])) u=m; else w=m; } O.push(u); } } for(k=1;k+1<O.length;k++) T3.push([O[0],O[k],O[k+1]]); return T3; }
function sm(t){ t=t<0?0:t>1?1:t; return t*t*(3-2*t); }
/* 찻길(둑길)과 양 끝에서는 모래톱이 서서히 사라진다 */
function beachK(x,z){ var m=1e9; for(var i=0;i<2;i++){ var c=CAUSE[i], dx=Math.max(c[0]-x,x-c[1],0), dz=Math.max(c[2]-z,z-c[3],0); m=Math.min(m,Math.hypot(dx,dz)); } return sm((m-.3)/1.6)*sm((z-187)/4)*sm((x-8)/3); }
function berm(x,z){ var d=distSea(x,z); return d<-.6||d>2.4?0:.27*sm(1-Math.max(0,d)/2.4)*beachK(x,z); }
function onBeach(x,z){ if(z<187||x<8||inCause(x,z,.1)) return false; var d=distSea(x,z); return d>-1.6&&d<2.7+.45*Math.sin(x*.55+z*.31)+.3*Math.sin(z*.83-x*.4); }
/* 배치가 다 끝난 뒤(solidfill) 부른다: 모래톱만큼 발 높이도 올린다 */
window.YEOSEA_BEACH=function(){ var g0=window.GH; if(!g0||g0.__beach) return; var g=function(x,z){ var h=g0(x,z); if(x<8||x>57||z<187||z>303) return h; var b=berm(x,z); return b>h?b:h; }; Object.keys(g0).forEach(function(k){ g[k]=g0[k]; }); g.__beach=1; window.GH=g;
  /* 나중에 난 길(둑길 모퉁이 보도·북쪽 큰길) 위로 물판이 겹쳐 덮던 것: 포장 둘레 1.5m 의 물·거품·모래는 노면 아래로 */
  var PV=window.T2&&T2.pave; if(!PV||!ext.sheets) return; var K={}; function by(x,z){ var k=Math.round(x*2)+','+Math.round(z*2), v=K[k]; if(v!==undefined) return v; v=false; for(var r=0;r<=1.5&&!v;r+=.5) for(var a=0;a<(r?10:1)&&!v;a++) if(PV(x+Math.cos(a*.628)*r,z+Math.sin(a*.628)*r)) v=true; return K[k]=v; }
  ext.sheets.forEach(function(m){ var p=m.geometry.attributes.position, n=0; for(var i=0;i<p.count;i++) if(p.getY(i)>.12&&by(p.getX(i),p.getZ(i))){ p.setY(i,m.name==='water_foam'?.125:m===ext.sheets[0]?.1:.12); n++; } if(n) p.needsUpdate=true; }); };
function sea(){
  // 바다 격자(셀 단위) — 깊이(해안 거리)에 따라 청록→짙은 청색
  var C=2, ps=[], cs=[], ns=[], fp=[], sd=[], sdc=[], bed=[], bedc=[];
  function pushQuad(arr,carr,x,y,z,s,col){ arr.push(x,y,z, x,y,z+s, x+s,y,z+s, x,y,z, x+s,y,z+s, x+s,y,z); for(var i=0;i<6;i++) carr.push(col.r,col.g,col.b); }
  /* 칸마다 한 색이면 바둑판처럼 보인다 → 꼭짓점마다 해안 거리로 색을 정해 이웃 칸과 이어지게 */
  function vc(x,z,o){ var d=Math.min(3.2,Math.max(0,distLand(x,z)))/3.2; o.copy(shal).lerp(deep,Math.pow(d,.8)); return o; }
  var vq=new T.Color(), fcol=[]; function pushV(arr,carr,x,y,z,s,mix){ [[0,0],[0,s],[s,s],[0,0],[s,s],[s,0]].forEach(function(q){ arr.push(x+q[0],y,z+q[1]); vc(x+q[0],z+q[1],vq); if(mix) vq.lerp(bedC,mix); carr.push(vq.r,vq.g,vq.b); }); }
  function foamA(x,z){ var d=distLand(x,z); if(d>1.7||d>50) return 0; d=Math.max(0,d)+.28*Math.sin(x*1.9+z*.7)+.2*Math.sin(z*2.3-x*1.1); return Math.max(0,Math.min(1,1.25-d*.95)); }
  var shal=new T.Color(0x5fe0e0), deep=new T.Color(0x0a4a9a), cc=new T.Color(), sandC=new T.Color(0xf2e3a8), bedC=new T.Color(0xcfc29a);
  for(var x=XMIN-1;x<70;x+=C) for(var z=182;z<340;z+=C){ var mx=x+C/2, mz=z+C/2, wet=isSea(mx,mz), nw=0, W4=[], wi, wj; for(wi=0;wi<4;wi++) for(wj=0;wj<4;wj++){ var w1=isSea(x+wi*.5+.25,z+wj*.5+.25); W4.push(w1); if(w1) nw++; }
    if(nw<16&&(nw>0||distSea(mx,mz)<1.6)){ /* 해안선이 지나는 칸은 0.5m 로 잘게 나누고, 물가에서는 곡선을 따라 잘라 계단이 보이지 않게 한다 */ for(wi=0;wi<4;wi++) for(wj=0;wj<4;wj++) clip(x+wi*.5,z+wj*.5,.5,isSea).forEach(function(t){ t.forEach(function(q){ ps.push(q[0],.3,q[1]); vc(q[0],q[1],vq); cs.push(vq.r,vq.g,vq.b); bed.push(q[0],.06,q[1]); vq.lerp(bedC,.35); bedc.push(vq.r,vq.g,vq.b); }); }); }
    if(nw>0){ if(nw===16){ pushV(ps,cs,x,.3,z,C,0); pushV(bed,bedc,x,.06,z,C,.35); } for(var q=0;q<18;q++) ns.push(0,1,0);
      // 해안 접한 셀에 거품
      if(distLand(mx,mz)<3.2) for(var fi=0;fi<4;fi++) for(var fj=0;fj<4;fj++){ var fx=x+fi*.5, fz=z+fj*.5, a4=[foamA(fx,fz),foamA(fx,fz+.5),foamA(fx+.5,fz+.5),foamA(fx+.5,fz)]; if(a4[0]+a4[1]+a4[2]+a4[3]<.02) continue; [[0,0,0],[0,.5,1],[.5,.5,2],[0,0,0],[.5,.5,2],[.5,0,3]].forEach(function(q){ fp.push(fx+q[0],.31,fz+q[1]); fcol.push(1,1,1,a4[q[2]]); }); } }
  }
  /* 모래톱: 물가(수면 .30)까지 살짝 솟았다가 뭍 쪽으로 낮아지고, 물속으로 비스듬히 잠긴다 */
  for(x=6.5;x<57;x+=.5) for(z=184;z<303;z+=.5){ var ds=distSea(x+.25,z+.25); if(ds<-2.2||ds>4.6) continue; clip(x,z,.5,onBeach).forEach(function(t){ t.forEach(function(q){ var d=distSea(q[0],q[1]), k=beachK(q[0],q[1]), y=d>=0?.045+berm(q[0],q[1]):.06+(.255*k)*sm(1+d/1.5); sd.push(q[0],y,q[1]); var g=d<.5?.86+.14*Math.max(0,Math.min(1,(d+.1)/.6)):1; sdc.push(sandC.r*g,sandC.g*g,sandC.b*g*(.94+.06*g)); }); }); }
  function mk(pos,cols,mat,flatNormals){ var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); var nn=[]; for(var i=0;i<pos.length/3;i++) nn.push(0,1,0); g.setAttribute('normal',new T.Float32BufferAttribute(nn,3)); if(cols&&cols.length) g.setAttribute('color',new T.Float32BufferAttribute(cols,3)); return new T.Mesh(g,mat); }
  var wm=G3.mat(0xffffff,{transparent:true,opacity:.62,roughness:.25}); wm.vertexColors=true; var water=mk(ps,cs,wm);
  var seabed=mk(bed,bedc,(function(){ var m=G3.mat(0xffffff); m.vertexColors=true; m._fw=1; return m; })());
  var sand=mk(sd,sdc,(function(){ var m=G3.mat(0xffffff); m.vertexColors=true; m._fw=1; /* 보도블록 무늬 제외 */ return m; })());
  var fm=G3.mat(0xffffff,{transparent:true,opacity:.5}); fm.depthWrite=false; fm.vertexColors=true; var foam=mk(fp,null,fm); foam.geometry.setAttribute('color',new T.Float32BufferAttribute(fcol,4)); foam.name='water_foam'; ext.foamMat=fm;
  [water,seabed,sand,foam].forEach(function(m){ m.frustumCulled=false; });
  ext.waterMat=wm; ext.sheets=[sand,water,foam]; return [seabed,sand,water,foam];
}
function distLand(x,z){ // 가까운 육지까지 거리(근사)
  var dx=x-shoreX(z), dz=z-coastZ(x); var d=Math.min(dx<0?1e9:dx, dz<0?1e9:dz);
  var di=Math.hypot(x-ISL.x,z-ISL.z)-ISL.r; if(di<d) d=di; var dp=Math.max(PIER.x0-x,x-PIER.x1,PIER.z0-z,z-PIER.z1); if(dp<d) d=Math.max(0,dp); return d; }
function distSea(x,z){ var dx=shoreX(z)-x, dz=coastZ(x)-z; return Math.min(dx,dz); }

/* ═════════════ 해양 생물 ═════════════ */
var life={};
function lifeMesh(bld,count,opt){ opt=opt||{}; var geo=bld.mesh(MV).geometry; var mat=MV; if(opt.glow){ mat=G3.mat(0xffffff,{roughness:.4,transparent:true,opacity:.82}); mat.vertexColors=true; mat.emissive=new T.Color(opt.glow); mat.emissiveIntensity=.8; }
  var im=new T.InstancedMesh(geo,mat,count); im.frustumCulled=false; var d=new Array(count); return {im:im,d:d,n:count}; }
function dolphinB(){ var b=new Bld(); b.sp(0x6e8fb0,0,0,0,.2,.2,.75); b.sp(0xdce8f0,0,-.08,.05,.17,.14,.62); b.cone(0x6e8fb0,0,0,.85,.07,.4,PI/2); b.cone(0x6e8fb0,0,.22,-.05,.08,.3,-.5); b.bx(0x6e8fb0,0,.02,-.85,.5,.04,.18); b.bx(0x6e8fb0,-.16,-.1,.2,.3,.04,.14,0,0,.5); b.bx(0x6e8fb0,.16,-.1,.2,.3,.04,.14,0,0,-.5); return b; }
function whaleB(){ var b=new Bld(); b.sp(0x3e5e82,0,0,0,.9,.8,2.6); b.sp(0xdce8f0,0,-.3,.5,.75,.5,2); b.bx(0x3e5e82,0,.3,-2.8,2.4,.12,.7); b.bx(0x3e5e82,-1,-.2,.8,.9,.08,.3,0,0,.6); b.bx(0x3e5e82,1,-.2,.8,.9,.08,.3,0,0,-.6); b.sp(0x1a1a22,.5,.2,2.1,.07); b.sp(0x1a1a22,-.5,.2,2.1,.07); return b; }
function turtleB(){ var b=new Bld(); b.dome(0x5a8a4a,0,0,0,.34,.2,.42); b.dome(0x7aa860,0,.04,0,.2,.14,.26); b.sp(0xc8d890,0,0,.42,.1,.08,.12); [[-.32,.1],[.32,.1],[-.26,-.28],[.26,-.28]].forEach(function(f){ b.bx(0xc8d890,f[0],0,f[1],.3,.04,.14,f[0]>0?-.4:.4); }); return b; }
function jellyB(){ var b=new Bld(); b.dome(0xffb0e8,0,0,0,.2,.16,.2); for(var i=0;i<6;i++){ var a=i/6*PI*2; b.cy(0xff90d8,Math.cos(a)*.1,-.2,Math.sin(a)*.1,.012,.4); } return b; }
function fishB(){ var b=new Bld(); b.sp(0xffffff,0,0,0,.07,.08,.2); b.cone(0xdddddd,0,0,-.22,.07,.16,-PI/2); b.bx(0xdddddd,0,.09,0,.01,.1,.1); return b; }
function rayB(){ var b=new Bld(); b.sp(0x3a4a5a,0,0,0,.35,.05,.35); b.bx(0x3a4a5a,-.55,0,-.05,.7,.04,.5,.3); b.bx(0x3a4a5a,.55,0,-.05,.7,.04,.5,-.3); b.cy(0x3a4a5a,0,0,-.6,.015,.8,PI/2,0); b.sp(0xe8eef4,0,-.04,0,.25,.03,.25); return b; }
function octoB(){ var b=new Bld(); b.sp(0xe0603a,0,.15,0,.16,.2,.16); for(var i=0;i<8;i++){ var a=i/8*PI*2; b.cone(0xd0502a,Math.cos(a)*.12,.03,Math.sin(a)*.12,.04,.3,Math.sin(a)*1.1,-Math.cos(a)*1.1); } b.sp(0xffffff,-.06,.2,-.12,.03); b.sp(0xffffff,.06,.2,-.12,.03); return b; }
function gullB(){ var b=new Bld(); b.sp(0xffffff,0,0,0,.08,.07,.22); b.bx(0xffffff,-.3,.02,0,.5,.02,.2,0,0,.25); b.bx(0xffffff,.3,.02,0,.5,.02,.2,0,0,-.25); b.sp(0xe8b040,0,0,.26,.03); return b; }
/* 나무다리(worldfix.js)·방파제·둑길·뭍까지 남은 거리 */ function room(x,z){ var d=99; [190,215,240,265,290,312].forEach(function(b){ d=Math.min(d,Math.abs(z-b)-2.7); }); for(var r=.5;r<d&&r<9;r+=.5) for(var a=0;a<12;a++){ var px=x+Math.cos(a*PI/6)*r, pz=z+Math.sin(a*PI/6)*r; if(!isSea(px,pz)||px>34&&px<38&&pz<316) return r-.8; } return d; }
function seaPoint(margin){ for(var i=0;i<200;i++){ var x=rr(XMIN+4,XMAX-3), z=rr(194,ZMAX-3); if(isSea(x,z)&&isSea(x+margin,z)&&isSea(x-margin,z)&&isSea(x,z+margin)&&isSea(x,z-margin)&&!inPier(x,z,margin)) return [x,z]; } return [60,300]; }
function buildLife(grp){
  var _d=new T.Object3D();
  function mk(name,bld,n,opt,init){ var L=lifeMesh(bld,n,opt); life[name]=L; for(var i=0;i<n;i++){ var p=seaPoint(opt&&opt.m||5), rm=rr(2,(opt&&opt.m)||5), lim=room(p[0],p[1]); for(var tr=0;tr<30&&lim<1.2;tr++){ p=seaPoint(opt&&opt.m||5); lim=room(p[0],p[1]); } L.d[i]={cx:p[0],cz:p[1],r:Math.min(rm,Math.max(.5,lim)),w:rr(.25,.6)*(rnd()<.5?1:-1),s:rnd()*20,sc:1}; if(init) init(L.d[i],i); }
    life[name]=L; grp.add(L.im); return L; }
  mk('dol',dolphinB(),8,{m:7},function(d){ d.sc=rr(.9,1.3); });
  mk('wha',whaleB(),2,{m:6},function(d,i){ var q=[[60,202.6,2.6],[59,321,2.4]][i]; d.cx=q[0]; d.cz=q[1]; d.r=q[2]; d.w*=.35; d.sc=rr(1.05,1.3); }); /* 몸집이 커서 다리 사이 넓은 칸에만 */
  mk('tur',turtleB(),9,{m:6},function(d){ d.sc=rr(1,1.8); d.w*=.5; });
  mk('jel',jellyB(),26,{m:5,glow:0xff7ad8},function(d){ d.r=Math.min(d.r,rr(.6,2.2)); d.sc=rr(.8,1.6); });
  mk('fis',fishB(),120,{m:6},function(d,i){ var f=Math.floor(i/12); var cc=life.fis.d[f*12]; if(i%12){ d.cx=cc.cx; d.cz=cc.cz; d.r=Math.max(.4,cc.r+rr(-1.2,.1)); d.w=cc.w; d.s=cc.s+rr(-.4,.4); } d.sc=rr(.8,1.3); d.col=[0xffb040,0xff6a6a,0x6ad0ff,0xffe66a,0x9affc0,0xffffff,0xc89aff,0x6affd8,0xff9ad0,0xa0d0ff][f%10]; });
  mk('ray',rayB(),6,{m:8},function(d){ d.sc=rr(1,1.8); d.w*=.5; });
  mk('oct',octoB(),6,{m:4},function(d){ d.r=Math.min(d.r,rr(.5,1.5)); d.w*=.6; d.sc=rr(1,1.6); });
  mk('gul',gullB(),16,{m:1},function(d,i){ var p=i<8?[43,304]:[40,270]; d.cx=p[0]+rr(-8,8); d.cz=p[1]+rr(-8,8); d.r=rr(3,9); d.w=rr(.4,.8); d.sc=rr(1,1.4); d.h=rr(4,8); });
  var cc=new T.Color(); life.fis.d.forEach(function(d,i){ life.fis.im.setColorAt(i,cc.setHex(d.col)); }); life.fis.im.instanceColor.needsUpdate=true;
  // 정적: 산호/불가사리/미역 + 부표 + 어선
  var sb=new Bld(), n=0; while(n<220){ var x=rr(XMIN+1,XMAX), z=rr(192,ZMAX); if(!isSea(x,z)||distLand(x,z)>10) continue; n++; var t=rnd();
    if(t<.35){ var c=[0xff7a9a,0xffa040,0xc87aff,0xff5a5a][(rnd()*4)|0]; sb.cone(c,x,.12,z,.14,.35); sb.cone(c,x+.12,.1,z+.05,.1,.25); sb.cone(c,x-.1,.1,z-.08,.1,.28); }
    else if(t<.6){ var cs=0xff8a3a; for(var a=0;a<5;a++) sb.bx(cs,x+Math.cos(a*1.257)*.08,.08,z+Math.sin(a*1.257)*.08,.22,.03,.06,-a*1.257); sb.sp(cs,x,.09,z,.07,.03,.07); }
    else { sb.cy(0x2a8a4a,x,.3,z,.025,.5); sb.cy(0x3a9a5a,x+.06,.25,z+.03,.02,.4); } }
  var decor=sb.mesh(MV); decor.frustumCulled=false; grp.add(decor);
  var bb=new Bld(); [[40,250],[54,278],[60,330],[30,310],[48,235],[22,318]].forEach(function(p){ if(!isSea(p[0],p[1])) return; bb.cy(0xe03a3a,p[0],.4,p[1],.2,.45); bb.cy(0xffffff,p[0],.8,p[1],.14,.3); bb.sp(0xffe040,p[0],1.0,p[1],.07); }); grp.add(bb.mesh(MV));
  [[56,222,.6],[52.5,304,2.4],[10.6,320,.2]].forEach(function(p,i){ if(!isSea(p[0],p[1])) return; var fb=boatModel([0xe8e8e8,0xd8e8f0,0xf0d8d0][i],[0x2a6aa0,0xc83a3a,0x3a8a5a][i]); fb.bx(0x8a6a44,0,1.1,-.2,.06,1.2,.06); fb.bx(0xffe08a,.4,1.2,-.2,.4,.3,.02); var m=fb.mesh(MV); m.position.set(p[0],.3,p[1]); m.rotation.y=p[2]; grp.add(m); ext.fleet.push({m:m,p:i}); });
  // 물보라/분수/항적 풀
  var sg=new T.SphereGeometry(.12,6,5), sm=G3.mat(0xffffff,{transparent:true,opacity:.8}); sm.depthWrite=false;
  life.spray=new T.InstancedMesh(sg,sm,60); life.spray.frustumCulled=false; life.sd=[]; for(var s=0;s<60;s++){ life.sd.push({t:-1,x:0,y:0,z:0,vx:0,vy:0,vz:0,sc:1}); } grp.add(life.spray);
}
function spawnSpray(x,y,z,vx,vy,vz,sc){ for(var i=0;i<life.sd.length;i++){ var p=life.sd[i]; if(p.t<0){ p.t=0; p.x=x; p.y=y; p.z=z; p.vx=vx; p.vy=vy; p.vz=vz; p.sc=sc||1; return; } } }
var _d2=new T.Object3D();
function setI(im,i,x,y,z,ry,rx,rz,sc,sy){ _d2.position.set(x,y,z); _d2.rotation.set(rx||0,ry||0,rz||0); _d2.scale.set(sc,sy==null?sc:sy,sc); _d2.updateMatrix(); im.setMatrixAt(i,_d2.matrix); }
function updLife(dt,t,px,pz,night){
  var A=function(L,fn,range){ var on=false; for(var i=0;i<L.n&&!on;i++){ var e=L.d[i]; on=(e.cx-px)*(e.cx-px)+(e.cz-pz)*(e.cz-pz)<=range*range; } L.im.visible=on; if(!on) return; /* 가까운 것이 하나도 없으면 셈도 그리기도 안 한다 */
    for(i=0;i<L.n;i++){ var d=L.d[i], dx=d.cx-px, dz=d.cz-pz; if(dx*dx+dz*dz>range*range){ setI(L.im,i,0,-9,0,0,0,0,0.0001); continue; } fn(d,i); } L.im.instanceMatrix.needsUpdate=true; };
  A(life.dol,function(d,i){ var ph=t*d.w+d.s, x=d.cx+Math.cos(ph)*d.r, z=d.cz+Math.sin(ph*1.1)*d.r, vx=-Math.sin(ph)*d.r*Math.sign(d.w), vz=Math.cos(ph*1.1)*d.r*1.1*Math.sign(d.w); var j=Math.sin(t*1.3+d.s*3), h=j>0.4?(j-.4)/.6:0, y=.2+Math.sin(h*PI)*1.5, pitch=j>0.4?Math.cos(h*PI)*.9:0;
    if(j>.4&&h<.06&&d.sp!==Math.floor(t)){ d.sp=Math.floor(t); for(var q=0;q<3;q++) spawnSpray(x,.35,z,rr(-1,1),rr(1.5,3),rr(-1,1),1); }
    setI(life.dol.im,i,x,y,z,Math.atan2(vx,vz),-pitch,0,d.sc); },110);
  A(life.wha,function(d,i){ var ph=t*d.w+d.s, x=d.cx+Math.cos(ph)*d.r, z=d.cz+Math.sin(ph)*d.r, vx=-Math.sin(ph)*Math.sign(d.w), vz=Math.cos(ph)*Math.sign(d.w), cyc=(t*.18+d.s)%1, dive=cyc<.4?0:-.5;
    if(cyc>.05&&cyc<.12&&d.sp!==Math.floor(t*5)){ d.sp=Math.floor(t*5); spawnSpray(x+vx*1.5,.9,z+vz*1.5,rr(-.3,.3),rr(3,4.5),rr(-.3,.3),1.6); }
    setI(life.wha.im,i,x,.05+dive*.3+Math.sin(t*.8+d.s)*.08,z,Math.atan2(vx,vz),Math.sin(t*.5+d.s)*.04,0,d.sc); },160);
  A(life.tur,function(d,i){ var ph=t*d.w+d.s; var x=d.cx+Math.cos(ph)*d.r, z=d.cz+Math.sin(ph)*d.r; setI(life.tur.im,i,x,.18+Math.sin(t+d.s)*.05,z,Math.atan2(-Math.sin(ph)*Math.sign(d.w),Math.cos(ph)*Math.sign(d.w)),0,Math.sin(t*1.5+d.s)*.12,d.sc); },90);
  A(life.jel,function(d,i){ var ph=t*d.w+d.s; var p=Math.sin(t*2+d.s); setI(life.jel.im,i,d.cx+Math.cos(ph)*d.r,.2+Math.sin(t*.7+d.s)*.07,d.cz+Math.sin(ph)*d.r,0,0,0,d.sc*(1+p*.08),d.sc*(1-p*.15)); },80);
  A(life.fis,function(d,i){ var ph=t*d.w*1.8+d.s, x=d.cx+Math.cos(ph)*d.r, z=d.cz+Math.sin(ph)*d.r; setI(life.fis.im,i,x,.16+Math.sin(t*2+i)*.04,z,Math.atan2(-Math.sin(ph)*Math.sign(d.w),Math.cos(ph)*Math.sign(d.w)),0,0,d.sc); },75);
  A(life.ray,function(d,i){ var ph=t*d.w+d.s; var x=d.cx+Math.cos(ph)*d.r, z=d.cz+Math.sin(ph)*d.r; setI(life.ray.im,i,x,.16,z,Math.atan2(-Math.sin(ph)*Math.sign(d.w),Math.cos(ph)*Math.sign(d.w)),0,Math.sin(t*1.6+i)*.15,d.sc); },90);
  A(life.oct,function(d,i){ var ph=t*d.w+d.s; setI(life.oct.im,i,d.cx+Math.cos(ph)*d.r,.07,d.cz+Math.sin(ph)*d.r,ph,0,0,d.sc,d.sc*(1+Math.sin(t*3+i)*.1)); },70);
  A(life.gul,function(d,i){ var ph=t*d.w+d.s, x=d.cx+Math.cos(ph)*d.r, z=d.cz+Math.sin(ph)*d.r; setI(life.gul.im,i,x,d.h+Math.sin(t*.9+d.s)*.6,z,Math.atan2(-Math.sin(ph)*Math.sign(d.w),Math.cos(ph)*Math.sign(d.w)),0,Math.sin(t*9+d.s*5)*.25,d.sc*(.9+.2*Math.abs(Math.sin(t*9+d.s*5))),d.sc); },100);
  life.jel.im.material.emissiveIntensity=.5+night*1.3;
  // 물보라 풀
  var sp=life.spray; sp.visible=life.sd.some(function(p){ return p.t>=0; }); if(sp.visible) for(var i=0;i<life.sd.length;i++){ var p=life.sd[i]; if(p.t<0){ setI(sp,i,0,-9,0,0,0,0,.0001); continue; } p.t+=dt; p.vy-=9*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt; if(p.y<.3||p.t>1.4){ p.t=-1; continue; } setI(sp,i,p.x,p.y,p.z,0,0,0,p.sc*(1-p.t/1.6)); }
  if(sp.visible) sp.instanceMatrix.needsUpdate=true;
}

/* ═════════════ 보트 ═════════════ */
var BOAT=window.BOAT={riding:false,x:DOCK.x+3.4,z:DOCK.z-.4,h:0,vx:0,vz:0,speed:0,dock:DOCK,_t:0,roll:0,pitch:0,steer:0};
var GV=6.4;
BOAT.toWorld=function(lx,lz){ var s=Math.sin(BOAT.h), c=Math.cos(BOAT.h); return [BOAT.x+lx*c+lz*s, BOAT.z-lx*s+lz*c]; };
function seats(P,M3,D3){ var by=.4+Math.sin(BOAT._t*2.2)*.03, a=BOAT.toWorld(.34,.05); P.seat={x:a[0],y:by,z:a[1]}; P.px=BOAT.x; P.pz=BOAT.z;
  a=BOAT.toWorld(-.34,.05); M3.seat={x:a[0],y:by,z:a[1]}; M3.px=a[0]; M3.pz=a[1];
  a=BOAT.toWorld(0,-.8); D3.seat={x:a[0],y:by+.12,z:a[1]}; D3.px=a[0]; D3.pz=a[1]; }
BOAT.board=function(P,M3,D3){ if(BOAT.riding||window.rideOK&&!rideOK()) return; BOAT.riding=true; BOAT.speed=0; P.vx=P.vz=0; P.moving=M3.moving=D3.moving=false; BOAT.h=0; if(!isSea(BOAT.x,BOAT.z)){ BOAT.x=DOCK.x+3.4; BOAT.z=DOCK.z-.4; } seats(P,M3,D3); };
BOAT.park=function(P,M3,D3){ if(!BOAT.riding) return; BOAT.riding=false; BOAT.speed=0; BOAT.vx=BOAT.vz=0; P.seat=M3.seat=D3.seat=null;
  if(Math.hypot(BOAT.x-DOCK.x,BOAT.z-DOCK.z)>7){ BOAT.x=DOCK.x+3.4; BOAT.z=DOCK.z-.4; BOAT.h=0; if(window.showToast) try{ showToast('⚓ 배가 항구로 돌아왔어요'); }catch(e){} }
  P.px=DOCK.x; P.pz=DOCK.z-.6; M3.px=DOCK.x-.8; M3.pz=DOCK.z-1.4; D3.px=DOCK.x+.7; D3.pz=DOCK.z-1.5; P.vx=P.vz=0; P.moving=M3.moving=D3.moving=false; };
/* ── 🌊 바다 여행(자동 유람): 격자 길찾기로 바다 위 명소를 차례로 돈다 ── */
var TOUR=[[44,326,'🌺 오동도 · 동백섬이 보여요. 등대 불빛이 반짝여요!'],[60,300,'🐬 돌고래 떼가 배를 따라와요!'],[61,262,'🌉 돌산대교 아래를 지나가요. 밤엔 조명이 예뻐요.'],[62,222,'🐋 저 멀리 고래가 물을 뿜어요!'],[60,198,'🦑 수평선 끝, 남해 바다 한가운데예요.'],[48,300,'🦀 항구로 돌아가요. 이순신포차거리에서 해물삼합 어때요?'],[DOCK.x+3.4,DOCK.z-.4,'⚓ 여행 끝! 즐거우셨나요?']];
function nearestOK(x,z){ if(boatOK(x,z)) return [x,z]; for(var r=1;r<14;r++) for(var a=0;a<16;a++){ var xx=x+Math.cos(a*PI/8)*r, zz=z+Math.sin(a*PI/8)*r; if(boatOK(xx,zz)) return [xx,zz]; } return [x,z]; }
function bfs(sx,sz,gx,gz){ var X0=Math.floor(XMIN), W=Math.ceil(XMAX)-X0+1, Z0=190, Hh=Math.ceil(ZMAX)-Z0+1, key=function(i,j){ return j*W+i; }, st=[Math.round(sx)-X0,Math.round(sz)-Z0], go=[Math.round(gx)-X0,Math.round(gz)-Z0], prev={}, q=[st], seen={}; seen[key(st[0],st[1])]=1;
  while(q.length){ var c=q.shift(); if(c[0]===go[0]&&c[1]===go[1]) break; for(var d=0;d<8;d++){ var di=[1,-1,0,0,1,1,-1,-1][d], dj=[0,0,1,-1,1,-1,1,-1][d], ni=c[0]+di, nj=c[1]+dj; if(ni<0||nj<0||ni>=W||nj>=Hh) continue; var k=key(ni,nj); if(seen[k]) continue; if(!boatOK(ni+X0,nj+Z0)) continue; seen[k]=1; prev[k]=c; q.push([ni,nj]); } }
  var out=[], cur=go; if(!seen[key(go[0],go[1])]) return null; while(cur&&!(cur[0]===st[0]&&cur[1]===st[1])){ out.push([cur[0]+X0,cur[1]+Z0]); cur=prev[key(cur[0],cur[1])]; } return out.reverse(); }
BOAT.tour=null;
BOAT.startTour=function(){ if(!BOAT.riding) return; BOAT.tour={i:0,path:null,pi:0}; if(window.showToast) try{ showToast('🌊 바다 여행 출발! 조이스틱을 움직이면 직접 운전해요'); }catch(e){} };
BOAT.stopTour=function(){ BOAT.tour=null; };
function tourSteer(dt,joy){ var T0=BOAT.tour; if(!T0) return false;
  if(joy.active&&Math.hypot(joy.dx,joy.dy)>.5){ BOAT.tour=null; if(window.showToast) try{ showToast('🛟 직접 운전 모드'); }catch(e){} return false; }
  if(!T0.path){ var tg=TOUR[T0.i]; if(!tg){ BOAT.tour=null; return false; } var g=nearestOK(tg[0],tg[1]); T0.path=bfs(BOAT.x,BOAT.z,g[0],g[1]); T0.pi=0; if(!T0.path){ T0.i++; return true; } }
  var wp=T0.path[T0.pi]; if(!wp){ var cap=TOUR[T0.i][2]; if(window.showToast) try{ showToast(cap); }catch(e){} T0.i++; T0.path=null; T0.wait=2.2; return true; }
  if(T0.wait>0){ T0.wait-=dt; joy.dx=joy.dy=0; joy.active=false; return true; }
  var dx=wp[0]-BOAT.x, dz=wp[1]-BOAT.z, d=Math.hypot(dx,dz); if(d<1.4){ T0.pi++; return true; }
  joy.active=true; joy.dx=-dx/d*.75; joy.dy=-dz/d*.75; return true; }
BOAT.drive=function(dt,joy,P,M3,D3){
  if(dt>.1) dt=.1; if(BOAT.tour){ var tj={active:joy.active,dx:joy.dx,dy:joy.dy}; if(tourSteer(dt,tj)||BOAT.tour){ joy=tj; } } var mag=joy.active?Math.hypot(joy.dx,joy.dy):0, tvx=-joy.dx, tvz=-joy.dy, thr=mag>.1, dh=0;
  if(thr){ var hd=Math.atan2(tvx,tvz); dh=wrap(hd-BOAT.h); BOAT.h=wrap(BOAT.h+clamp(dh,-1.5*dt,1.5*dt)); }
  var target=thr?GV*Math.min(1,mag*1.15)*Math.max(.25,Math.cos(dh)):0, prev=BOAT.speed;
  if(target>BOAT.speed) BOAT.speed+=Math.min(target-BOAT.speed,2.2*dt); else BOAT.speed-=Math.min(BOAT.speed-target,(thr?3:1.2)*dt);
  var nx=BOAT.x+Math.sin(BOAT.h)*BOAT.speed*dt, nz=BOAT.z+Math.cos(BOAT.h)*BOAT.speed*dt, ox=BOAT.x, oz=BOAT.z;
  if(boatOK(nx,nz)){ BOAT.x=nx; BOAT.z=nz; } else if(boatOK(nx,oz)){ BOAT.x=nx; BOAT.speed*=.9; } else if(boatOK(ox,nz)){ BOAT.z=nz; BOAT.speed*=.9; } else BOAT.speed*=.5;
  BOAT.vx=(BOAT.x-ox)/Math.max(dt,1e-4); BOAT.vz=(BOAT.z-oz)/Math.max(dt,1e-4); BOAT._t+=dt;
  var acc=(BOAT.speed-prev)/Math.max(dt,1e-4), k=Math.min(1,dt*6); BOAT.pitch+=(clamp(-acc*.02,-.1,.1)-BOAT.pitch)*k; BOAT.roll+=(clamp(-dh*BOAT.speed*.02,-.15,.15)*(thr?1:0)-BOAT.roll)*k;
  seats(P,M3,D3); P.vx=BOAT.vx; P.vz=BOAT.vz; P.moving=false; P.dir=BOAT.vx>.3?-1:(BOAT.vx<-.3?1:P.dir);
  if(BOAT.speed>1.2){ BOAT._w=(BOAT._w||0)-dt; if(BOAT._w<=0){ BOAT._w=.07; var a=BOAT.toWorld(0,-1.5); spawnSpray(a[0],.32,a[1],rr(-.6,.6)-Math.sin(BOAT.h)*1.5,rr(.8,1.8),rr(-.6,.6)-Math.cos(BOAT.h)*1.5,.8); } }
};

/* ═════════════ 🚠 해상케이블카: 탑승하면 반대편 승강장까지 실제로 타고 이동 ═════════════ */
var CABLE=window.CABLE={riding:false,u:0,dir:1,t:0,A:{x:44.2,z:270,y:5.0},B:{x:33.4,z:313.4,y:5.0},T:{x:40,z:292.2,y:10.2},
  stops:[{x:46.4,z:270.6,r:2.4,to:1,label:'🚠 케이블카 타기 (오동도 쪽으로)'},{x:33,z:316.7,r:1.6,to:0,label:'🚠 케이블카 타기 (돌산 쪽으로)'}]};
function cabPos(u){ var A=CABLE.A,B=CABLE.B; return [A.x+(B.x-A.x)*u, A.y+(B.y-A.y)*u+Math.sin(PI*u)*4.6-0.9, A.z+(B.z-A.z)*u]; }
function cabSeats(P,M3,D3){ var cp=cabPos(CABLE.u), by=cp[1]-.58, sx=Math.sin(ext.cab.rotation.y), cx=Math.cos(ext.cab.rotation.y);
  P.seat={x:cp[0]+.3*cx,y:by,z:cp[2]-.3*sx}; M3.seat={x:cp[0]-.3*cx,y:by,z:cp[2]+.3*sx}; D3.seat={x:cp[0],y:by+.05,z:cp[2]}; P.px=cp[0]; P.pz=cp[2]; M3.px=cp[0]-.3*cx; M3.pz=cp[2]+.3*sx; D3.px=cp[0]; D3.pz=cp[2]; }
CABLE.board=function(P,M3,D3,toIdx){ if(CABLE.riding||window.rideOK&&!rideOK()) return; CABLE.riding=true; CABLE.dir=toIdx===1?1:-1; CABLE.u=toIdx===1?0.0:1.0; CABLE.t=0; P.vx=P.vz=0; P.moving=M3.moving=D3.moving=false; CABLE.dest=toIdx; cabSeats(P,M3,D3);
  if(window.showToast) try{ showToast('🚠 케이블카가 출발해요! 발밑으로 바다가 펼쳐져요'); }catch(e){} };
CABLE.drive=function(dt,P,M3,D3){ if(dt>.1) dt=.1; CABLE.t+=dt; CABLE.u+=CABLE.dir*dt/17; var done=(CABLE.dir>0&&CABLE.u>=1)||(CABLE.dir<0&&CABLE.u<=0);
  if(done){ CABLE.u=CABLE.dir>0?1:0; CABLE.riding=false; P.seat=M3.seat=D3.seat=null; window.CAM_Y=0; var st=CABLE.stops[CABLE.dest]; P.px=st.x; P.pz=st.z+(CABLE.dest===1?0:0); M3.px=st.x-.8; M3.pz=st.z-.2; D3.px=st.x+.7; D3.pz=st.z-.6; P.vx=P.vz=0; P.moving=M3.moving=D3.moving=false;
    if(window.showToast) try{ showToast(CABLE.dest===1?'🌺 오동도 승강장에 도착했어요!':'🏙️ 돌산 승강장에 도착했어요!'); }catch(e){} return; }
  var cp=cabPos(CABLE.u); if(window.RIDE_HUD) RIDE_HUD.show('🚠 도착까지',(CABLE.dir>0?1-CABLE.u:CABLE.u)*17,CABLE.dir>0?CABLE.u:1-CABLE.u); window.CAM_Y=cp[1]; cabSeats(P,M3,D3); P.vx=(CABLE.B.x-CABLE.A.x)*CABLE.dir/17; P.vz=(CABLE.B.z-CABLE.A.z)*CABLE.dir/17; P.moving=false;
  if(CABLE.t>3&&CABLE.t<3.2&&window.showToast) try{ showToast('🌉 아래로 돌산대교와 오동도가 보여요'); }catch(e){} };

/* ═════════════ 모듈 ═════════════ */
var built=false, boatMesh=null, groups=[], cabin=null, bulbs=null;
G3.register('yeosu',{
  build:function(G){
    mats(); var root=new T.Group(); root.name='yeosu'; G.scene.add(root); ext.g=root; registerLand();
    sea().forEach(function(m){ root.add(m); });
    buildLife(root);
    decorMesh().forEach(function(m){ m.frustumCulled=false; root.add(m); });
    BL.forEach(function(def){
      var g=building(def); root.add(g); groups.push({g:g,x:def.cx,z:def.cz});
      var dz=def.k==='light'?def.cz-def.hd-.9:def.cz-def.hd-.75;
      COL.box(def.cx,def.cz,def.hw-.1,def.hd-.1); COL.door({id:def.id,room:def.id,x:def.cx,z:dz,r:.6});
      window.BLD_REG=window.BLD_REG||[]; window.BLD_REG.push({id:def.id,name:def.name,x:def.cx,z:def.cz,hw:def.hw,hd:def.hd,door:{x:def.cx,z:dz},theme:'landmark'});
    });
    POCHA_POS.forEach(function(pc){ var nm=POCHA[pc.i], g=pochaTent(pc,nm); root.add(g); groups.push({g:g,x:pc.cx,z:pc.cz});
      var dx=pc.cx+pc.fx*(1.7+.9), dz=pc.cz+pc.fz*(1.7+.9); COL.box(pc.cx,pc.cz,1.65,1.65); COL.door({id:pc.id,room:pc.id,x:dx,z:dz,r:.6});
      window.BLD_REG=window.BLD_REG||[]; window.BLD_REG.push({id:pc.id,name:nm[0],x:pc.cx,z:pc.cz,hw:1.7,hd:1.7,door:{x:dx,z:dz},theme:'landmark'}); });
    // 전구 줄(포차 거리 위): 인스턴스
    var n=0, pts=[]; POCHA_POS.forEach(function(pc){ var cs=Math.cos(pc.yaw), sn=Math.sin(pc.yaw); function W(lx,lz){ return [pc.cx+lx*cs+lz*sn, pc.cz-lx*sn+lz*cs]; } for(var s2=0;s2<=10;s2++){ var u=s2/10, a=W(-2.3,-2.0+u*4.0), b=W(2.3,-2.0+u*4.0); pts.push([a[0],3.0-Math.sin(u*PI)*.35,a[1]]); pts.push([b[0],3.1-Math.sin(u*PI)*.3,b[1]]); } });   // 포차마다 전구 줄(신시가지 이전 후)
    bulbs=new T.InstancedMesh(new T.SphereGeometry(.09,6,5),(ext.bulbMat=G.mat(0xffe8b0,{roughness:.4})),pts.length); ext.bulbMat.emissive=new T.Color(0xffd070); ext.bulbMat.emissiveIntensity=.5; bulbs.frustumCulled=false;
    var cc=new T.Color(); pts.forEach(function(p,i){ setI(bulbs,i,p[0],p[1],p[2],0,0,0,1); bulbs.setColorAt(i,cc.setHex([0xfff0c0,0xffb070,0xff8a8a,0xc0e8ff][i%4])); }); root.add(bulbs);
    // 내 보트
    var bb=boatModel(0xf4f4f0,0x2a6aa0); boatMesh=bb.mesh(MV); BOAT.mesh=boatMesh; root.add(boatMesh); ext.cab=CABLE.cab=new T.Group(); var cb=new Bld(); cb.bx(0xd03a3a,0,.52,0,1.0,.1,1.0); cb.bx(0x6a6a72,0,-.4,0,1.0,.08,1.0); [[-.46,-.46],[.46,-.46],[-.46,.46],[.46,.46]].forEach(function(q){ cb.bx(0xd8dce4,q[0],.06,q[1],.06,.9,.06); }); cb.bx(0x9adcff,0,-.25,-.48,.96,.28,.03); cb.bx(0x9adcff,0,-.25,.48,.96,.28,.03); cb.bx(0x9adcff,-.48,-.25,0,.03,.28,.96); cb.bx(0x9adcff,.48,-.25,0,.03,.28,.96); cb.bx(0x333,0,.85,0,.08,.6,.08); ext.cab.add(cb.mesh(MV)); root.add(ext.cab);
    // 분수 제트
    ext.jetMesh=new T.InstancedMesh(new T.CylinderGeometry(.05,.1,1,6),(function(){ var m=G.mat(0xbfefff,{transparent:true,opacity:.7}); m.emissive=new T.Color(0x66ccff); m.emissiveIntensity=.5; return m; })(),ext.jets.length); ext.jetMesh.frustumCulled=false; root.add(ext.jetMesh);
    built=true;
  },
  update:function(dt,G){
    if(!built) return; if(dt>.1) dt=.1; ext.t+=dt; var t=ext.t, st=G.state(), P=st.P, px=P.px, pz=P.pz, night=G.night();
    var near=(pz>150&&px>-10&&px<300)||(window.NEARGRP&&NEARGRP(ext.g,px,pz,180)); ext.g.visible=near; if(!near) return;
    groups.forEach(function(o){ o.g.visible=window.NEARGRP?NEARGRP(o.g,px,pz,180):Math.hypot(px-o.x,pz-o.z)<180; });
    signMats.forEach(function(m){ m.emissiveIntensity=m.userData.base+night*1.1; }); MG.emissiveIntensity=.25+night*1.3; if(ext.bulbMat) ext.bulbMat.emissiveIntensity=.5+night*1.6;
    ext.waterMat.opacity=.6+Math.sin(t*.8)*.04; ext.foamMat.opacity=.35+Math.sin(t*2.2)*.2;
    // 보트
    var b=BOAT; boatMesh.position.set(b.x,.3+Math.sin(b._t*2.2+(b.riding?0:ext.t*2.2))*.04,b.z); if(!b.riding) b._t=ext.t; boatMesh.rotation.set(b.pitch*(b.riding?1:0)+Math.sin(t*1.3)*.02,b.h,b.roll+Math.sin(t*1.7)*.03,'YXZ');
    // 케이블카
    var cu=CABLE.riding?CABLE.u:(Math.sin(t*.12)+1)/2, cp=cabPos(cu); ext.cab.position.set(cp[0],cp[1],cp[2]); ext.cab.rotation.y=Math.atan2(CABLE.B.x-CABLE.A.x,CABLE.B.z-CABLE.A.z)+PI/2; ext.cab.scale.setScalar(1.9);
    // 분수 제트
    var jm=ext.jetMesh; for(var i=0;i<ext.jets.length;i++){ var j=ext.jets[i], hh=1.2+Math.sin(t*3+j.s)*.8+(Math.sin(t*.7)>.5?1.4:0); setI(jm,i,j.x,hh/2+.2,j.z,0,0,0,1,hh); } jm.instanceMatrix.needsUpdate=true;
    updLife(dt,t,px,pz,night);
  }
});

/* ═════════════ 내부 방 공용 ═════════════ */
function K(){ return window.XKIT; }
function titleBoard(g,X,main,sub,bg,col){ X.board(g,3.3,.62,[[main,.5,'#fff','900'],[sub,.3,col,'700']],{bg:bg,bd:col},0,2.52,3.56,PI); }
function exitMark(g,X,txt){ var d=X.M(X.CYLG(.4,.4,.03,20),X.EMI(0xffe08a,0xffd060,.7),g,0,.02,-.05); d.scale.set(1.2,1,1.2); var f=X.tag(txt||'▼ 아래로 나가기',null,'#9ae0ff'); f.position.set(0,.55,-.05); f.scale.set(.95,.27,1); g.add(f); }
function shellOf(Kit,f,w,b,r,L){ var g=new T.Group(); g.add(Kit.shell(f,w,{side:w,base:b,rug:r})); K().light(g,L||0xfff0d0,.85,0,2.4,1.6,9); return g; }
function actor(X,name,sub,col,opt,lines,x,z){ return {g:X.person(opt),label:name,sub:sub,lines:lines,sp:.32,x:x,z:z,col:col}; }
function crowdOf(g,X,acts,B){ var c=X.crowd(g,acts,B||{x0:-1.4,x1:1.4,z0:.6,z1:2.0}); return function(dt){ c(dt); }; }
function finish(fn){ fn._xw=1; return fn; }
/* 하위 방 등록: kind 'stairs'(위층) | 'door'(뒷방) */
function link(parent,sub,kind,label){ window.ROOM_META[sub]={parent:parent,spawn:[0,.9],backAt:kind==='stairs'?[-1.35,1.5]:[1.35,1.5]};
  var p=kind==='stairs'?{x:-2.0,z:1.87,r:.42,to:sub,label:label}:{x:2.0,z:1.9,r:.42,to:sub,label:label}; (window.ROOM_PORTALS[parent]=window.ROOM_PORTALS[parent]||[]).push(p); }
function portalVis(g,X,kind,label,col){ var pulse=[]; if(kind==='stairs') X.stairs(g,-2.0,2.25,col||0xc8a070,label,pulse); else X.door(g,1,1.9,col||0x9a7040,label,pulse); return pulse; }
function story(id,t,s){ window.STORIES[id]={t:t,s:s}; }
function seafoodGrill(X,g,x,z,sc){ var u=X.grp(g,x,0,z); sc=sc||1; X.cy(u,.42*sc,.42*sc,.05,0x2a2a2e,0,.78,0,0,18); X.cy(u,.5*sc,.5*sc,.04,0x6a4a30,0,.74,0,0,18);
  [0,1,2,3].forEach(function(i){ var a=i*PI/2+.4; X.sp(u,.09*sc,0xf2ead8,Math.cos(a)*.2*sc,.86,Math.sin(a)*.2*sc,1.3,.6,1.3); X.sp(u,.045*sc,0x6a8a6a,Math.cos(a)*.2*sc,.9,Math.sin(a)*.2*sc,1.2,.5,1.2); });    // 전복
  X.sp(u,.13*sc,0xe0583a,0,.9,0,1,.7,1); [0,1,2,3,4,5].forEach(function(i){ var a=i*1.05; var t=X.cy(u,.012,.02,.22*sc,0xd0482a,Math.cos(a)*.2*sc,.86,Math.sin(a)*.2*sc,0,5); t.rotation.z=Math.cos(a)*1.2; t.rotation.x=Math.sin(a)*1.2; });                  // 낙지
  [0,1,2].forEach(function(i){ var a=i*2.1+1; var s=X.sp(u,.05*sc,0xf09040,Math.cos(a)*.28*sc,.84,Math.sin(a)*.28*sc,1.8,.7,.8); s.rotation.y=a; });                                                  // 새우
  [0,1,2,3].forEach(function(i){ X.bx(u,.14*sc,.025,.1*sc,0xf0a0a0,-.2*sc+i*.1*sc,.82+i*.01,.22*sc,{}); });                                                                                          // 소고기
  X.bx(u,.18*sc,.03,.12*sc,0xd8402a,.0,.84,-.28*sc); X.sp(u,.03*sc,0x5aa050,.22*sc,.86,-.18*sc); return u; }
function bottles(X,g,x,z){ var u=X.grp(g,x,.72,z); [0,1,2].forEach(function(i){ X.cy(u,.025,.025,.2,0x3a9a5a,-.12+i*.12,.1,0,0,8); X.cy(u,.012,.012,.07,0x3a9a5a,-.12+i*.12,.22,0,0,6); X.cy(u,.027,.027,.06,0xffffff,-.12+i*.12,.1,0,0,8); }); [0,1].forEach(function(i){ X.cy(u,.035,.03,.06,0xffffff,-.06+i*.14,.03,.15,0,8); }); return u; }
function nightSea(X,g,w,h,x,y,z,bridge,txt){ var t=X.cv(Math.round(w*200),Math.round(h*200),function(c,W,H){ var gr=c.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#0a1230'); gr.addColorStop(.55,'#2a3a7a'); gr.addColorStop(.58,'#101a40'); gr.addColorStop(1,'#050a20'); c.fillStyle=gr; c.fillRect(0,0,W,H);
  c.fillStyle='#fff6c0'; c.beginPath(); c.arc(W*.8,H*.18,H*.07,0,7); c.fill(); for(var i=0;i<30;i++){ c.fillStyle='rgba(255,255,255,'+(.3+.5*((i*37)%10)/10)+')'; c.fillRect((i*97)%W,(i*53)%(H*.5),2,2); }
  if(bridge){ c.strokeStyle='#ff5a5a'; c.lineWidth=5; c.beginPath(); c.moveTo(W*.1,H*.55); c.lineTo(W*.9,H*.55); c.stroke(); c.fillStyle='#ff5a5a'; c.fillRect(W*.3,H*.3,6,H*.25); c.fillRect(W*.65,H*.3,6,H*.25); c.strokeStyle='#ffb0b0'; c.lineWidth=2; c.beginPath(); c.moveTo(W*.3,H*.3); c.lineTo(W*.1,H*.55); c.moveTo(W*.3,H*.3); c.lineTo(W*.5,H*.55); c.moveTo(W*.65,H*.3); c.lineTo(W*.5,H*.55); c.moveTo(W*.65,H*.3); c.lineTo(W*.9,H*.55); c.stroke(); }
  for(var k=0;k<24;k++){ c.fillStyle='rgba(255,'+(160+k*3)+',120,.55)'; c.fillRect((k*71)%W,H*.6+(k*13)%(H*.35),20+(k%5)*8,3); } if(txt){ c.fillStyle='#ffe9a8'; c.font='900 '+H*.09+'px '+FONT; c.textAlign='center'; c.fillText(txt,W/2,H*.9); } });
  var m=G3.curveMat(new T.MeshStandardMaterial({map:t,roughness:.9,side:T.DoubleSide})); m.emissive=new T.Color(0xffffff); m.emissiveMap=t; m.emissiveIntensity=.8; var me=new T.Mesh(new T.PlaneGeometry(w,h),m); me.position.set(x,y,z-.02); me.rotation.y=PI; g.add(me); }

/* ═════════════ 포차 3종 방 ═════════════ */
var PGUEST=[['관광객 지수','여행객'],['연인 민호','손님'],['직장인 박과장','회식'],['대학생 하늘','손님'],['외국인 케빈','관광객'],['할아버지 철수','단골'],['꼬마 보리','꼬마'],['여행작가 소라','작가'],['어부 만석','어부'],['신혼부부 별이','손님']];
var PLINES=[['해물삼합 한 판 나왔습니다!','전복이 살아있어요~','여수 밤바다 좋죠?'],['삼합엔 갓김치가 필수죠!','소주 한잔 하실래요?','낙지 꿈틀거려요!'],['장어탕 한 그릇 더요!','밤바다가 예쁘네요','한 판 더 주세요~'],['돌산갓이 최고예요','사장님 인심이 후하시네','소고기가 사르르~']];
for(var q=0;q<10;q++) (function(i){
  var pc=POCHA_POS[i], nm=POCHA[i], id=pc.id, tid=id+'_t', kid=id+'_k';
  var theme=[[0x8a6a48,0xf0d8a8,0x6a4a30,0xc0502a],[0x7a5a40,0xf4d0b0,0x5a3a28,0xb03a3a],[0x6a5a48,0xe8d4a0,0x4a3a28,0xa05a2a],[0x8a6a48,0xe8e0b0,0x6a4a30,0x4a8a5a],[0x806040,0xf0d0c0,0x5a3a28,0x5a6ab0]][i%5];
  R[id]=finish(function(G3b,Kit){
    var X=K(); X.init(G3b); var g=shellOf(Kit,theme[0],theme[1],theme[2],theme[3],0xffd8a0), pulse=[];
    titleBoard(g,X,nm[0],'해물삼합 · 이순신포차거리','#b8421a','#ffe27a');
    [-1.3,0,1.3].forEach(function(x,k){ X.PR.table(g,x,2.9,0,0xa87a50); seafoodGrill(X,g,x,2.9,.95); bottles(X,g,x+.28,2.75); });
    X.board(g,1.5,1.0,[['메 뉴',.2,'#ffe27a'],[nm[2],.15,'#fff'],['소 59,000',.13,'#ffd0d0','700'],['대 79,000',.13,'#ffd0d0','700'],['소주 5,000',.12,'#cfe','700']],{bg:'#1a1a22',bd:'#ffe27a'},-2.69,1.6,1.3,PI/2);
    X.board(g,1.3,.8,[['I ♥ 여수',.34,'#ff7a9a'],['밤바다',.3,'#9ae8ff']],{bg:'#10204a',bd:'#9ae8ff',glow:.6},2.69,1.6,.6,-PI/2);
    for(var b=0;b<9;b++) X.es(g,.06,[0xffe08a,0xff9a6a,0xfff0c0][b%3],-2.3+b*.58,2.7,3.5,.9);
    X.PR.crates(g,2.3,2.2,PI/2); X.PR.plant(g,-2.3,3.1,0,0x5aa070);
    portalVis(g,X,'stairs','▲ 테라스',0xc8a070).forEach(function(p){ pulse.push(p); }); portalVis(g,X,'door','◀ 주방 · 수족관',0x9a7040).forEach(function(p){ pulse.push(p); });
    exitMark(g,X);
    var L=PLINES[i%4], gs=PGUEST[i], gs2=PGUEST[(i+3)%10];
    var acts=[actor(X,nm[1],'사장님','#ffd890',Object.assign({},X.PRE.chef,{hat:'cap',hatc:0xe8782a,apron:0xd8482a}),['해물삼합 한 판 나왔습니다!'].concat(L),-.9,1.3),
      actor(X,gs[0].split(' ').pop(),gs[0].split(' ')[0]+' '+gs[1],'#9ae8de',Object.assign({},X.PRE.student,{pack:null,top:[0xe86a8a,0x6a9ae8,0xe8c04a,0x6ae89a][i%4]}),['여수 밤바다 최고!','삼합 맛있다~',L[1]],.7,1.0),
      actor(X,gs2[0].split(' ').pop(),gs2[0].split(' ')[0]+' '+gs2[1],'#ffb0c8',Object.assign({},X.PRE.old,{top:0x5a8a6a}),['여기 소주 한 병 더요!','낙지가 꿈틀꿈틀','사진 찍어줘~'],1.2,1.7)];
    var cr=crowdOf(g,X,acts), pf=X.pulser(pulse), t=0, steam=[]; for(var s=0;s<6;s++){ steam.push(X.sp(g,.07,0xffffff,-1.3+(s%3)*1.3,1.1,2.9,1,1,1,{transparent:true,opacity:.5})); }
    g.userData.update=function(dt){ dt=dt||.016; t+=dt; cr(dt); pf(dt); steam.forEach(function(m,k){ var u=(t*.5+k*.3)%1; m.position.y=.95+u*.7; m.scale.setScalar(.6+u); m.material.opacity=.5*(1-u); }); };
    return g; });
  story(id,nm[0]+' · 이순신포차거리','여수 밤바다를 보며 먹는 해물삼합! 철판 위에 전복·낙지·새우·소고기가 한가득.<br>'+nm[1]+'가 갓김치와 함께 싸 먹는 법을 알려줘요. 2층 테라스에선 돌산대교 야경이 보여요.');
  link(id,tid,'stairs','▲ 야경 테라스'); link(id,kid,'door','◀ 주방·수족관');
  R[tid]=finish(function(G3b,Kit){
    var X=K(); X.init(G3b); var g=shellOf(Kit,0x6a5a48,0x1a2a4a,0x3a2a1a,0x3a4a8a,0xa8c0ff);
    nightSea(X,g,5.2,2.4,0,1.5,3.6,true,'여수 밤바다'); titleBoard(g,X,nm[0]+' 테라스','2F · 돌산대교 야경','#10204a','#9ae8ff');
    [-1.4,1.4].forEach(function(x){ X.PR.table(g,x,2.6,0,0x8a6a48); bottles(X,g,x+.2,2.55); X.es(g,.1,0xffd080,x,1.05,2.6,1); });
    for(var b=0;b<10;b++) X.es(g,.06,[0xffe08a,0xff9a6a,0xc0e8ff][b%3],-2.4+b*.53,2.45,3.3,.9);
    exitMark(g,X,'▼ 아래층으로');
    var acts=[actor(X,'지은','연인','#ffb0c8',{top:0xe8708a,hs:'long',hair:0x4a2a1a},['야경 너무 예뻐…','저 다리 불빛 좀 봐','사진 찍자!'],-.6,1.3),actor(X,'도윤','연인','#9ae8de',{top:0x4a6ab0,bot:0x3a3a48,hs:'short'},['여수 밤바다 노래 알지?','삼합 한 점 더?','추워? 내 겉옷 줄까'],.7,1.4)];
    var cr=crowdOf(g,X,acts); g.userData.update=function(dt){ cr(dt||.016); }; return g; });
  story(tid,nm[0]+' 야경 테라스','돌산대교의 빨간 불빛이 바다에 번져요. 연인들이 "여수 밤바다"를 흥얼거리며 소주잔을 부딪쳐요.');
  R[kid]=finish(function(G3b,Kit){
    var X=K(); X.init(G3b); var g=shellOf(Kit,0xb8bcc0,0xeef0f2,0x7a7a82,0x6a7a8a,0xfff8f0);
    titleBoard(g,X,nm[0]+' 주방','해물 손질 · 활어 수족관','#3a4a5a','#cfe8f0');
    X.PR.stove(g,-1.6,3.3,0); X.PR.aquarium(g,0,3.3,0); X.PR.aquarium(g,1.6,3.3,0); X.PR.crates(g,-2.3,2.0,-PI/2); X.PR.barrels(g,2.3,2.0,PI/2);
    seafoodGrill(X,g,-1.6,3.3,.7); exitMark(g,X);
    var acts=[actor(X,nm[1].split(' ')[0],'주방장','#ffd890',Object.assign({},X.PRE.chef,{apron:0xffffff}),['오늘 낙지 상태 좋네!','전복 손질 중~','삼합 소스 비법은 비밀!'],-.4,1.3),actor(X,'알바 민수','설거지','#9ae8de',Object.assign({},X.PRE.student,{pack:null}),['사장님 접시 더 없어요','허리야...','오늘 손님 엄청 많아요'],.9,1.4)];
    var cr=crowdOf(g,X,acts); g.userData.update=function(dt){ cr(dt||.016); }; return g; });
  story(kid,nm[0]+' 주방','수족관에서 방금 건진 전복과 낙지. 손질 한 번에 삼합 한 판이 뚝딱!');
})(q);

/* ═════════════ 특색 건물 방 ═════════════ */
function mainRoom(id,sp){
  R[id]=finish(function(G3b,Kit){
    var X=K(); X.init(G3b); var g=shellOf(Kit,sp.f,sp.w,sp.b,sp.r,sp.L), pulse=[];
    titleBoard(g,X,sp.t,sp.sub,'#'+('000000'+sp.b.toString(16)).slice(-6),'#'+('000000'+sp.L.toString(16)).slice(-6));
    if(sp.build) sp.build(g,X,Kit);
    if(sp.up) portalVis(g,X,'stairs','▲ '+sp.up.l,0xc8a070).forEach(function(p){ pulse.push(p); });
    if(sp.back) portalVis(g,X,'door','◀ '+sp.back.l,0x9a7040).forEach(function(p){ pulse.push(p); });
    exitMark(g,X);
    var acts=sp.n.map(function(n,i){ return actor(X,n[0],n[1],n[2]||'#ffd890',Object.assign({},X.PRE[n[3]]||X.PRE.student,n[5]||{}),n[4],-.9+i*.9,1.0+(i%2)*.5); });
    var cr=crowdOf(g,X,acts), pf=X.pulser(pulse), t=0, up=sp.tick;
    g.userData.update=function(dt){ dt=dt||.016; t+=dt; cr(dt); pf(dt); if(up) up(t,dt); }; return g; });
  story(id,sp.t,sp.story);
  if(sp.up){ link(id,id+'_t','stairs','▲ '+sp.up.l); subRoom(id+'_t',sp.up); }
  if(sp.back){ link(id,id+'_k','door','◀ '+sp.back.l); subRoom(id+'_k',sp.back); }
}
function subRoom(id,sp){
  R[id]=finish(function(G3b,Kit){
    var X=K(); X.init(G3b); var g=shellOf(Kit,sp.f,sp.w,sp.b,sp.r,sp.L);
    titleBoard(g,X,sp.l,sp.sub,'#'+('000000'+sp.b.toString(16)).slice(-6),'#'+('000000'+sp.L.toString(16)).slice(-6));
    if(sp.build) sp.build(g,X,Kit); exitMark(g,X,'▼ 아래로 나가기');
    var acts=sp.n.map(function(n,i){ return actor(X,n[0],n[1],n[2]||'#ffd890',Object.assign({},X.PRE[n[3]]||X.PRE.student,n[5]||{}),n[4],-.7+i*1.2,1.2); });
    var cr=crowdOf(g,X,acts), t=0, up=sp.tick; g.userData.update=function(dt){ dt=dt||.016; t+=dt; cr(dt); if(up) up(t,dt); }; return g; });
  story(id,sp.l,sp.story);
}
function fishTank(X,g,x,y,z,w,h,col){ X.bx(g,w,.1,.6,0x2a3a4a,x,y,z); X.M(X.BOXG(w,h,.5),X.MAT(col||0x4ab0e0,{transparent:true,opacity:.45}),g,x,y+h/2+.05,z); var fs=[]; for(var i=0;i<6;i++){ var f=X.sp(g,.06,[0xffb040,0xff6a6a,0x6ad0ff,0xffe66a][i%4],x,y+.2+(i%3)*h*.25,z,1.8,1,.8); f.userData.k=[x,w*.4,i]; fs.push(f); } return fs; }
function animFish(list,t){ list.forEach(function(f){ var k=f.userData.k; f.position.x=k[0]+Math.sin(t*.8+k[2]*1.7)*k[1]; f.rotation.y=Math.cos(t*.8+k[2]*1.7)>0?0:PI; }); }

mainRoom('yeosu_turtle',{t:'이순신 거북선 전시관',sub:'忠武公 · 龜船',f:0x8a7a5a,w:0xe8dcc0,b:0x4a3a28,r:0x2a5a46,L:0xffe8b0,
  build:function(g,X){ var u=X.grp(g,0,0,2.9); X.bx(u,2.6,.3,1.2,0x6a4a30,0,.35,0); X.bx(u,2.4,.4,1.0,0x5a3a28,0,.7,0); X.M(new T.SphereGeometry(.9,14,8,0,PI*2,0,PI/2),X.MAT(0x3a5a3a),u,0,.9,0).scale.set(1.3,.7,.55); for(var i=0;i<10;i++) X.cy(u,.02,0,.2,0xc8c8c8,-1+i*.22,1.55,i%2?.1:-.1,0,5); X.cy(u,.14,.1,.4,0xc83a2a,1.4,.85,0,0,8).rotation.z=-PI/2; X.sp(u,.15,0x2a2a2a,1.35,.88,0);
    X.PR.fossil&&0; X.PR.bookshelf(g,-1.8,3.3,0); X.board(g,1.2,.9,[['忠武公',.3,'#ffe9a8'],['李舜臣',.3,'#fff'],['1545-1598',.14,'#cfc','700']],{bg:'#2a3a2a',bd:'#ffe9a8'},2.69,1.6,1.4,-PI/2); X.PR.lanterns(g,0,0,0,0xffc060); },
  n:[['이순신 장군','전시 해설','#ffd890','scholar',['필사즉생 필생즉사!','거북선은 세계 최초 철갑선이라 하오','명량에서 열세 척으로 맞섰소'],{hat:'gat',top:0x2a4a8a}],['해설사 한나','안내 도우미','#9ae8de','clerk',['거북선 모형을 만져 보세요','수군 복식도 입어 보실래요?','2층에서 갑판을 볼 수 있어요']],['꼬마 시우','초등학생','#ffb0c8','kid',['거북이 머리에서 연기 나와요!','장군님 멋있다!','나도 수군 될래요']]],
  up:{l:'거북선 갑판',sub:'2F · 갑판 체험',f:0x7a5a3a,w:0x2a3a4a,b:0x3a2a1a,r:0x8a3a2a,L:0xffd890,story:'판옥선보다 높은 갑판 위. 노 젓는 소리와 북소리가 울려요.',n:[['수군 병사 만복','노꾼','#ffd890','sailor',['영차! 영차!','적선이 보인다!','화포 준비!']],['포수 돌이','화포수','#ffb0b0','worker',['쾅! 거북선 화포다!','명량의 바다를 지켜라','불 조심!']]],
    build:function(g,X){ nightSea(X,g,5.2,2.2,0,1.5,3.6,false,'南海'); X.PR.barrels(g,-2,2.6,0); X.PR.crates(g,2,2.6,0); for(var i=0;i<5;i++) X.cy(g,.18,.18,.5,0x2a2a2a,-1.6+i*.8,.4,3.3,0,10).rotation.x=PI/2; X.bx(g,.05,1.8,.05,0x8a6a44,-2.4,1.0,3.3); X.bx(g,.5,.35,.02,0xc83a2a,-2.15,1.7,3.3); }}});

mainRoom('yeosu_aqua',{t:'아쿠아플라넷 여수',sub:'AQUAPLANET · 수조 터널',f:0x1a3a5a,w:0x0e3a6a,b:0x0a2a4a,r:0x1a6a9a,L:0x7ad8ff,
  build:function(g,X){ var fl=[]; fl=fl.concat(fishTank(X,g,-1.4,.6,3.3,2,1.4,0x3ab0e0),fishTank(X,g,1.4,.6,3.3,2,1.4,0x2a90d0)); var s=X.grp(g,0,0,3.35); X.sp(s,.5,0x8a9aa8,0,1.3,0,1.8,.7,.8); g.userData._fl=fl;
    X.M(new T.TorusGeometry(1.0,.06,6,28,PI),X.MAT(0x7ae8ff),g,0,1.3,2.2).rotation.set(0,0,0); X.PR.plant(g,-2.3,3.0,0,0x4aa090); X.PR.plant(g,2.3,3.0,0,0x4aa090); g.userData.__fl=fl; X.es(g,.08,0xaaf0ff,0,2.4,3,1); },
  tick:function(t){ }, n:[['해설사 가온','아쿠아리스트','#9ae8de','nurse',['저 가오리가 제일 인기예요','수조 터널로 가 보세요','먹이 주기 시간이에요!']],['아이 하준','체험학습','#ffb0c8','kid',['상어다! 상어!','니모 어딨어요?','와 거북이 봐!']],['연인 서윤','관람객','#ffd890','artist',['수조가 정말 예쁘다','사진 찍어줘~','해파리가 꼭 별 같아']]],
  up:{l:'수조 터널',sub:'2F · 360° 해저 터널',f:0x0a2a4a,w:0x082a5a,b:0x041a3a,r:0x2a8ac0,L:0x66d0ff,story:'머리 위로 가오리와 상어가 유유히 헤엄쳐요. 해파리는 별처럼 반짝여요.',n:[['다이버 마린','잠수사','#9ae8de','sailor',['물속에선 말이 안 들려요 ㅎㅎ','상어 밥 줄 시간~','터널 천장 보세요!']],['관람객 소라','손님','#ffb0c8','artist',['와 바다 속에 있는 것 같아','가오리가 내 위에!','사진 찍어줘요']]],
    build:function(g,X){ X.M(new T.CylinderGeometry(1.4,1.4,5,18,1,true,0,PI),X.MAT(0x66d0ff,{transparent:true,opacity:.25}),g,0,1.3,1.6).rotation.set(0,0,PI/2); for(var i=0;i<6;i++){ var f=X.sp(g,.1,[0xffb040,0x6ad0ff,0xff6a8a][i%3],-2+i*.8,1.9+(i%2)*.4,2.0,2,1,.8); f.userData.tf=i; } X.sp(g,.5,0x6a7a8a,0,2.5,2.4,2.4,.5,.9); X.PR.plant(g,-2.3,3,0,0x3a9a8a); X.PR.plant(g,2.3,3,0,0x3a9a8a); }}});

mainRoom('yeosu_cafe',{t:'낭만포차 카페',sub:'여수 밤바다 · 루프탑',f:0x9a7a5a,w:0xf8e4e8,b:0x6a3a40,r:0xd8708a,L:0xffd8d0,
  build:function(g,X){ X.PR.counter(g,0,3.3,0); X.PR.table(g,-1.7,2.5,0,0xe8c8c0); X.PR.table(g,1.7,2.5,0,0xe8c8c0); X.PR.plant(g,-2.3,3.1,0,0x5aa070); X.PR.piano(g,2.0,3.3,0); X.board(g,1.8,.9,[['오늘의 메뉴',.2,'#ffe9a8'],['여수 밤바다 라떼',.14,'#fff'],['돌산갓 케이크',.14,'#fff'],['삼합 쿠키',.14,'#fff']],{bg:'#3a2a2a',bd:'#ffe9a8'},-1,1.6,3.57,PI); for(var b=0;b<8;b++) X.es(g,.06,[0xffe08a,0xffb0c0][b%2],-2.2+b*.62,2.55,3.4,.9); },
  n:[['바리스타 하린','사장님','#ffd890','clerk',['여수 밤바다 라떼 한 잔!','밤에는 루프탑이 예뻐요','낭만 가득 담았어요']],['작가 지우','노트북','#9ae8de','student',['여기 와이파이 잘 터져요','소설이 안 써져...','바다 보면서 쓰면 잘 돼요']]],
  up:{l:'루프탑',sub:'3F · 밤바다 전망',f:0x6a5a48,w:0x1a2a4a,b:0x2a1a2a,r:0x8a3a5a,L:0xffc8e0,story:'바다 건너 돌산대교 불빛. 버스킹 소리가 바람에 실려 와요.',n:[['버스커 도훈','가수','#ffd890','artist',['♪ 여수 밤바다~','신청곡 받아요!','바람이 시원하다']],['연인 소이','손님','#ffb0c8','clerk',['노래 너무 좋다','야경 최고야','한 곡 더!']]],
    build:function(g,X){ nightSea(X,g,5.2,2.4,0,1.5,3.6,true,'낭만 루프탑'); X.PR.table(g,-1.6,2.6,0,0xc89a8a); X.PR.table(g,1.6,2.6,0,0xc89a8a); for(var b=0;b<11;b++) X.es(g,.06,[0xffe08a,0xff9ac0][b%2],-2.5+b*.5,2.5,3.3,.9); }}});

mainRoom('yeosu_market',{t:'여수 수산시장',sub:'회 · 갓김치 · 삼치',f:0x7a8a9a,w:0xdce8f0,b:0x2a5a7a,r:0x4a8ab0,L:0xffffff,
  build:function(g,X){ [-1.5,0,1.5].forEach(function(x,k){ X.bx(g,1.2,.7,.6,0xe8f0f4,x,.35,3.3); X.bx(g,1.25,.06,.65,0x5a6a7a,x,.72,3.3); for(var i=0;i<5;i++) X.sp(g,.09,[0xc8d8e0,0xf0a070,0xe85a5a,0xf0e0c0][(i+k)%4],x-.4+i*.2,.8,3.3,1.8,.6,.8); X.sp(g,.3,0x3a9ac0,x,1.2,3.5,1,.5,.5); }); X.PR.jars(g,-2.2,2.8,PI/2,0x4a8a3a); X.PR.crates(g,2.3,2.2,PI/2); X.PR.barrels(g,-2.3,1.4,-PI/2); },
  n:[['횟집 사장 철수','상인','#ffd890','worker',['싱싱한 회 있어요!','돌산갓 한 포기 사가세요','오늘 삼치 대박!']],['갓김치 할머니','돌산갓','#9ae8de','old',['갓김치 맛보고 가요','우리 갓은 돌산 거여','손맛이 달라요']],['관광객 민지','관광객','#ffb0c8','student',['회 포장 돼요?','갓김치 사야지','시장 구경 재밌다']]],
  up:{l:'2층 횟집',sub:'2F · 즉석 회 센터',f:0x8a6a48,w:0xf4e4c4,b:0x5a3a28,r:0xc0502a,L:0xffe8c0,story:'아래층에서 산 회를 바로 먹을 수 있어요. 쌈장과 갓김치는 무한 리필!',n:[['직원 영희','종업원','#ffd890','clerk',['회 상차림 나갑니다~','매운탕 끓이는 중','쌈채소 더 드릴까요?']],['가족 손님','식사 중','#9ae8de','worker',['회가 쫄깃쫄깃!','갓김치랑 먹으니 최고','한 접시 더!']]],
    build:function(g,X){ X.PR.table(g,-1.6,2.7,0,0xc8a070); X.PR.table(g,1.6,2.7,0,0xc8a070); X.PR.table(g,0,2.1,0,0xc8a070); bottles(X,g,-1.4,2.6); nightSea(X,g,5.2,2.2,0,1.6,3.6,false,'여수 항'); }}});

mainRoom('yeosu_temple',{t:'향일암 풍 사찰',sub:'向日庵 · 해돋이 사찰',f:0x8a6a48,w:0xd8c8a0,b:0x6a2a1a,r:0xa83a2a,L:0xffd890,
  build:function(g,X){ var b=X.grp(g,0,0,3.2); X.bx(b,1.6,.3,.9,0xc8a050,0,.15,0); X.sp(b,.4,0xe8c040,0,.8,0,1,1.3,.8); X.sp(b,.2,0xe8c040,0,1.4,0); X.cy(b,.04,.04,.5,0x6a4a30,-.9,.3,.3,0,6); X.PR.lanterns(g,0,0,0,0xff6a4a); X.PR.plant(g,-2.2,3,0,0x3a8a5a); X.PR.plant(g,2.2,3,0,0x3a8a5a); for(var i=0;i<3;i++) X.cy(g,.18,.18,.04,0xff6a4a,-.6+i*.6,.04,2.2,0,12); },
  n:[['주지 스님','스님','#ffd890','old',['바다 위로 떠오르는 해를 보시게','마음을 비우면 편안하오','나무아미타불']],['불자 보살','보살','#9ae8de','old',['오늘도 기도하러 왔어요','동백꽃 참 곱죠?','108배 중이에요']],['여행자 해인','관광객','#ffb0c8','student',['해돋이 보려고 새벽에 왔어요','계단이 정말 많아요','경치가 숨 막히게 예뻐']]],
  up:{l:'해돋이 마당',sub:'2F · 금오산 일출 전망',f:0x8a7a6a,w:0xf8d8a0,b:0x6a3a1a,r:0xe8803a,L:0xffc060,story:'바다 위로 붉은 해가 떠올라요. 바위 틈 사이로 길이 이어진 향일암의 전망대.',n:[['사진가 도현','일출 사진','#ffd890','artist',['오늘 일출 대박이다','삼각대 세워야지','빛이 환상적이야']],['스님 법인','수행','#9ae8de','old',['고요히 바라보시오','마음이 맑아지오','파도 소리가 염불이오']]],
    build:function(g,X){ X.board(g,5,2.4,[['',.1,'#fff']],{bg:'#e8803a'},0,1.5,3.6,PI); nightSea(X,g,5.2,2.4,0,1.5,3.6,false,'日出'); X.sp(g,.7,0xffd060,0,1.6,3.5,1,1,.1); X.PR.plant(g,-2.3,2.8,0,0x3a8a5a); }}});

mainRoom('yeosu_bigo',{t:'빅오 엑스포 전시관',sub:'BIG-O · 여수세계박람회',f:0x2a3a5a,w:0x1a2a5a,b:0x0a1a4a,r:0x3a6ae0,L:0x7ad8ff,
  build:function(g,X){ X.M(new T.TorusGeometry(.9,.08,8,28),X.EMI(0x7ae8ff,0x40c0ff,1),g,0,1.5,3.0); X.M(new T.TorusGeometry(.7,.06,8,24),X.EMI(0xffffff,0xaaddff,1),g,0,1.5,3.0).rotation.y=PI/2; X.PR.tv(g,-2,3.2,0,0x6ac0ff); X.PR.tv(g,2,3.2,0,0xff9ad8); X.board(g,1.7,.8,[['EXPO 2012',.28,'#7ae8ff'],['살아있는 바다, 숨쉬는 연안',.12,'#fff','700']],{bg:'#0a1a4a',bd:'#7ae8ff',glow:.7},0,2.0,3.57,PI); },
  n:[['안내원 서아','도슨트','#9ae8de','clerk',['빅오 쇼는 밤 8시예요','물과 불과 빛의 쇼!','2012 엑스포를 기억하세요']],['관람객 준','관광객','#ffd890','student',['쇼 시작 전에 앉아야 해요','레이저 대박','다시 보고 싶다']]],
  up:{l:'미디어 홀',sub:'B1 · 해양 미디어 아트',f:0x10204a,w:0x0a1a40,b:0x050a2a,r:0x6a3ae0,L:0xc8a0ff,story:'벽 전체가 파도치는 바다. 빛의 물고기가 관람객 사이를 헤엄쳐요.',n:[['미디어 작가 율','작가','#ffd890','artist',['빛으로 바다를 그렸어요','저 파도는 실시간이에요','같이 춤춰 볼래요?']],['아이 하람','어린이','#ffb0c8','kid',['물고기가 내 옆에!','손으로 만져도 돼요?','우와 반짝반짝!']]],
    build:function(g,X){ nightSea(X,g,5.2,2.4,0,1.5,3.6,false,'MEDIA ART'); X.M(new T.TorusGeometry(.5,.05,6,20),X.EMI(0xc8a0ff,0xa070ff,1),g,0,1.2,2.8); }}});

mainRoom('yeosu_cable',{t:'해상케이블카 승강장',sub:'돌산 ↔ 자산 · SEA CABLE CAR',f:0xb8bcc4,w:0xf4f4f8,b:0x8a2a2a,r:0xd03a3a,L:0xffffff,
  build:function(g,X){ var c=X.grp(g,0,0,3.1); X.bx(c,1.4,1.0,1.1,0xd03a3a,0,.75,0); X.bx(c,1.2,.55,1.12,0x9adcff,0,.9,0); X.bx(c,.1,.8,.1,0x333,0,1.5,0); X.bx(c,2.6,.06,.06,0x555560,0,1.95,0); X.PR.window(g,-2.2,3.45,0,0x9ad8ff); X.PR.window(g,2.2,3.45,0,0x9ad8ff); X.board(g,1.4,.7,[['탑승 대기 5분',.2,'#fff'],['투명 크리스탈 캐빈',.13,'#ffd0d0','700']],{bg:'#2a2a3a',bd:'#ff8a8a'},0,2.0,3.57,PI); X.bx(g,2.2,.5,.1,0xaaaaaa,0,.25,1.2); },
  n:[['승강장 직원 보라','안내','#ffd890','clerk',['안전바 잡으세요!','투명 캐빈은 바닥이 유리예요','다음 케이블카 오십니다']],['신혼 커플 로이','손님','#ffb0c8','artist',['발밑이 바다야!','무섭지만 예쁘다','사진 찍어줘요']]],
  up:{l:'공중 캐빈',sub:'2F · 케이블카 안',f:0x9ab0c0,w:0xaad8f0,b:0x4a6a8a,r:0xd03a3a,L:0xe0f4ff,story:'발밑으로 오동도와 돌산대교가 지나가요. 유리 바닥 아래로 바다가 반짝여요.',n:[['캐빈 안내원','가이드','#ffd890','clerk',['저기가 오동도예요','돌산대교 보이시죠?','바다 위를 걷는 기분!']],['어린이 하늘','관람객','#ffb0c8','kid',['으아 높아요!','물고기 보여요!','아빠 손 잡아줘']]],
    build:function(g,X){ nightSea(X,g,5.2,2.6,0,1.5,3.6,true,'SEA VIEW'); X.bx(g,3,.05,2.2,0x9ad8f0,0,.04,1.6); }}});

mainRoom('yeosu_view',{t:'돌산대교 전망대',sub:'DOLSAN BRIDGE VIEW',f:0x8a8a92,w:0xe8e0d8,b:0x7a1a2a,r:0xc83a3a,L:0xfff0e8,
  build:function(g,X){ X.PR.telescope(g,-1.6,3.0,0); X.PR.telescope(g,1.6,3.0,0); nightSea(X,g,5.2,2.2,0,1.5,3.6,true,'DOLSAN BRIDGE'); X.PR.bench&&0; X.bx(g,2,.4,.5,0x8a5a38,0,.2,2.4); },
  n:[['전망대 가이드 나래','가이드','#ffd890','clerk',['저게 돌산대교예요','1984년에 개통했죠','밤엔 조명이 정말 예뻐요']],['사진가 태호','사진가','#9ae8de','artist',['야경 찍으러 왔어요','삼각대 조심!','노을이 대박이에요']]],
  up:{l:'꼭대기 전망',sub:'2F · 360° 파노라마',f:0x6a6a72,w:0xaad0e8,b:0x4a2a3a,r:0xe8706a,L:0xffe0d0,story:'여수 항과 오동도, 남해 바다가 한눈에 보이는 꼭대기 층.',n:[['망원경 아저씨','관람객','#ffd890','old',['저기 배 보인다!','오동도가 코앞이네','고래도 보일까?']],['연인 서하','손님','#ffb0c8','clerk',['저 불빛들 좀 봐','소원 빌자','밤바다가 반짝여']]],
    build:function(g,X){ nightSea(X,g,5.2,2.6,0,1.5,3.6,true,'PANORAMA'); X.PR.telescope(g,-1.8,2.9,0); X.PR.telescope(g,1.8,2.9,0); }}});

mainRoom('yeosu_light',{t:'오동도 등대',sub:'동백섬 · 방파제 길',f:0xb8a888,w:0xf4f4f0,b:0xb82a3a,r:0xd03a3a,L:0xfff0c0,
  build:function(g,X){ X.PR.wheel(g,0,3.45,0); X.PR.crates(g,-2.1,2.8,0); X.PR.barrels(g,2.1,2.8,0); for(var i=0;i<5;i++){ var s=X.sp(g,.2,0xe8203a,-1.2+i*.6,.3,3.1,1,.6,1); } X.board(g,1.5,.8,[['동백꽃 필 무렵',.18,'#ffb0c8'],['오동도 · 1952',.13,'#fff','700']],{bg:'#4a1a2a',bd:'#ffb0c8'},0,1.9,3.57,PI); X.PR.window(g,-1.4,3.45,0,0xaadcff); X.PR.window(g,1.4,3.45,0,0xaadcff); },
  n:[['등대지기 영감','등대지기','#ffd890','sailor',['불빛이 꺼지면 안 되지','밤마다 이 계단을 올라','동백꽃이 피면 섬이 붉어져']],['관광객 지아','관광객','#ffb0c8','student',['동백꽃 너무 예뻐요','방파제 길 걸어왔어요','등대 올라가도 돼요?']]],
  up:{l:'등대 꼭대기',sub:'2F · 등명실',f:0xc8b8a0,w:0xf8f8f0,b:0x9a2a3a,r:0xf0c040,L:0xfff0a0,story:'커다란 렌즈가 천천히 돌며 바다를 비춰요. 빛줄기가 수평선까지 닿아요.',n:[['등대지기 영감','근무 중','#ffd890','sailor',['렌즈를 닦아야 해','저 멀리 배 불빛 보이지?','폭풍이 올 것 같구먼']]],
    build:function(g,X){ nightSea(X,g,5.2,2.6,0,1.5,3.6,false,'LIGHTHOUSE'); X.M(new T.CylinderGeometry(.4,.4,.8,14),X.EMI(0xfff0a0,0xffe060,1.2),g,0,1.2,2.8); X.cy(g,.5,.5,.1,0x2a2a30,0,.8,2.8,0,14); }}});

/* aqua 물고기 헤엄 애니메이션 — 방 빌더 래핑 */
(function(){ var ob=R.yeosu_aqua; R.yeosu_aqua=finish(function(G3b,Kit){ var g=ob(G3b,Kit), X=K(), fl=g.userData._fl||[], old=g.userData.update, t=0; g.userData.update=function(dt){ old&&old(dt); t+=dt||.016; animFish(fl,t); }; return g; }); })();

window.MAP_SHAPES=window.MAP_SHAPES||[]; window.MAP_SHAPES.push({color:'#6fb4dc',z0:180,z1:340,fn:function(z){ return [shoreX(z),68]; }});
})();
