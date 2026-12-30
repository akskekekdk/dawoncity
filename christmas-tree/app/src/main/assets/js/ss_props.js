/* ss_props.js — 🌳 성수동 거리 물건: 전봇대·전선, 신호등·반사경·볼라드·가로등, 은행나무·낙엽, 화분·벤치·자전거·킥보드,
 *  골목에 선 차·1톤 트럭·배달 오토바이, 분리수거 더미, 사람. 자리는 씨앗 고정으로 한 번 정하고 40m 토막으로 그린다.
 */
(function(){
'use strict';
var SS=window.SS; if(!SS||!SS.module) return; var K=SS.K, Y=K.Y, CX=K.CX, PI=Math.PI, TS=40, M=0xff00ff;
var XR0=CX-K.RING, XR1=CX+K.RING, ZE=SS.river-3.5, Z25=SS.alleys[0][0]-3;
/* ═════════ 블록(반복 부재). 앞 = −z ═════════ */
function ball(B,k,col,x,y,z,rx,ry,rz,seg,ring){ var j,i; for(j=0;j<ring;j++){ var a=-PI/2+PI*j/ring, b=-PI/2+PI*(j+1)/ring; for(i=0;i<seg;i++){ var t=i/seg*2*PI, u=(i+1)/seg*2*PI;
    var p=function(la,lo){ return [x+Math.cos(la)*Math.cos(lo)*rx, y+Math.sin(la)*ry, z+Math.cos(la)*Math.sin(lo)*rz]; };
    if(j===0) B.tri(k,col,p(a,t),p(b,t),p(b,u)); else if(j===ring-1) B.tri(k,col,p(a,u),p(a,t),p(b,t)); else B.quad(k,col,p(a,u),p(a,t),p(b,t),p(b,u)); } } }
/* 은행나무 4종 */
SS.block('ss_ginkgo',function(B,v){ var g=SS.rng('ginkgo'+v), i; B.stage('06_green');
  B.cyl('m',0x4a3a2a,0,0,0,.14,1.6,.11,6,{open:true}); B.cyl('m',0x4a3a2a,0,1.6,0,.11,1.7,.05,6,{open:true});
  for(i=0;i<4;i++){ var a=i*1.7+v, h=2.0+i*.33; B.tube('m',0x4a3a2a,[[0,h,0],[Math.cos(a)*.7,h+.75,Math.sin(a)*.7]],.035,3); }
  var cy=3.45, rx=1.12+v*.08, ry=1.3+((v+1)%3)*.14;
  ball(B,'k',0xa87e0c,.05,cy,0,rx*.38,ry*.44,rx*.36,6,3); ball(B,'k',0x9c7410,-.45,cy-.5,.28,rx*.27,ry*.24,rx*.27,4,3); ball(B,'k',0xb4880e,.3,cy+.66,-.22,rx*.25,ry*.27,rx*.25,4,3);
  var cols=[0xd8a712,0xc49406,0xe2b21a,0xb8961c,0xd08f04,0xa8941e];
  for(i=0;i<160;i++){ var th=g()*2*PI, ph=Math.asin(g()*1.9-.9), rr=g.r(.5,1.15), nx=Math.cos(ph)*Math.cos(th), ny=Math.sin(ph), nz=Math.cos(ph)*Math.sin(th);
    var px=nx*rx*rr, py=cy+ny*ry*rr, pz=nz*rx*rr, s=g.r(.08,.145);
    /* 바깥을 보는 작은 잎 조각 */ var ux=-Math.sin(th), uz=Math.cos(th), vx=ny*uz, vy=nz*ux-nx*uz, vz=-ny*ux, tw=g.r(-.9,.9), c=Math.cos(tw), sn=Math.sin(tw);
    var ax=(ux*c+vx*sn)*s, ay=vy*sn*s, az=(uz*c+vz*sn)*s, bx=(vx*c-ux*sn)*s*.8, by=vy*c*s*.8, bz=(vz*c-uz*sn)*s*.8;
    var P0=[px-ax,py-ay,pz-az], P1=[px+bx,py+by,pz+bz], P2=[px+ax,py+ay,pz+az], P3=[px-bx,py-by,pz-bz];
    var e1x=P1[0]-P0[0],e1y=P1[1]-P0[1],e1z=P1[2]-P0[2],e2x=P3[0]-P0[0],e2y=P3[1]-P0[1],e2z=P3[2]-P0[2];
    var out=(e1y*e2z-e1z*e2y)*nx+(e1z*e2x-e1x*e2z)*ny+(e1x*e2y-e1y*e2x)*nz, col=cols[i%6];
    if(out>0) B.quad('k',col,P0,P1,P2,P3); else B.quad('k',col,P0,P3,P2,P1); }
  /* 뿌리 덮개 */ B.box('k',0x2c2a28,0,.004,0,.86,.02,.86); B.box('m',0x3a2a1e,0,.022,0,.52,.008,.52); },4);
SS.block('ss_ginkgoFar',function(B){ B.stage('06_green'); B.cyl('m',0x4a3a2a,0,0,0,.14,2.4,.08,4,{open:true}); ball(B,'k',0xc0920c,0,3.45,0,1.2,1.45,1.2,6,4); },1);
/* 사람: 키 1.5, 머리 큰 비율. 변형 = 자세(0 서기 1 걷기 2 앉기 3 사진 찍기 4 전화/컵) × 옷 4 */
var COATS=[M,M,M,M], PANTS=[0x2e3440,0x4a4038,0x23262b,0x6a6258], HAIR=[0x2a1c14,0x17120f,0x5a3a22,0x3a2418], SKIN=0xc99a7a;
SS.block('ss_person',function(B,v){ var pose=v%5, o=Math.floor(v/5), pants=PANTS[o], hair=HAIR[(o+pose)%4], coat=M, dy=pose===2?-.14:0, i; B.stage('08_people');
  if(pose===2){ [-.09,.09].forEach(function(x){ B.box('m',pants,x,.36,-.16,.13,.13,.4,{bot:true}); B.box('m',pants,x,.04,-.32,.12,.34,.12); B.box('m',0x2a2220,x,0,-.36,.13,.07,.22); }); }
  else if(pose===1){ [[-.09,-.22],[.09,.2]].forEach(function(q){ B.tube('m',pants,[[q[0],.56,0],[q[0],.07,q[1]]],.085,4); B.box('m',0x2a2220,q[0],q[1]>0?.02:0,q[1]-.04,.13,.08,.22); }); }
  else [-.09,.09].forEach(function(x){ B.box('m',pants,x,.07,0,.13,.5,.15); B.box('m',o%2?0x2a2220:0xb8b4ac,x,0,-.04,.14,.08,.23); });
  B.cyl('m',coat,0,.5+dy,0,.23,.3,.2,7,{open:true}); B.cyl('m',coat,0,.8+dy,0,.2,.22,.13,7,{top:coat});
  if(o%2===0) B.cyl('m',o?0xb8a888:0x8a3b32,0,.98+dy,0,.13,.08,.12,7,{open:true});   /* 목도리 */
  ball(B,'m',SKIN,0,1.25+dy,0,.215,.22,.205,8,4);
  ball(B,'m',hair,0,1.315+dy,.035,.235,.185,.225,8,4); if(o===1||o===3) B.box('m',hair,0,1.02+dy,.14,.34,.3,.1); if(o===2) ball(B,'m',0x6a3830,0,1.44+dy,.02,.19,.09,.19,7,3);
  [-.07,.07].forEach(function(x){ B.quad('m',0x1a1210,[x+.018,1.22+dy,-.207],[x-.018,1.22+dy,-.207],[x-.018,1.27+dy,-.205],[x+.018,1.27+dy,-.205]); });
  if(pose===3){ [-1,1].forEach(function(s){ B.tube('m',coat,[[s*.21,.93,0],[s*.19,.86,-.2],[s*.07,1.04,-.34]],.05,3); }); B.box('k',0x151618,0,1.02,-.37,.19,.11,.025,{bot:true}); }
  else if(pose===4){ B.tube('m',coat,[[-.21,.93,0],[-.26,.55,.02]],.055,3); B.tube('m',coat,[[.21,.93,0],[.23,.74,-.13],[.1,.82,-.25]],.055,3); B.cyl('m',0xd8d2c4,.09,.8,-.28,.04,.12,.048,6,{top:0x4a3020}); }
  else if(pose===2){ [-1,1].forEach(function(s){ B.tube('m',coat,[[s*.21,.79,0],[s*.17,.52,-.2]],.055,3); }); }
  else { var sw=pose===1?.17:0; [-1,1].forEach(function(s){ B.tube('m',coat,[[s*.21,.93,0],[s*.27,.55,s*sw]],.055,3); B.box('m',SKIN,s*.27,.47,s*sw,.07,.08,.07); }); }
  if(o===3&&pose!==2) { B.box('m',0x9a7a52,-.33,.42,.02,.1,.26,.3,{bot:true}); }   /* 에코백 */
},20);
var TINTS=[0x6a5238,0x2f3f55,0x8a7a62,0x39443a,0x7a3a32,0x4a4a50,0xa89878,0x2a2a30,0x8a6a2a,0x56687a];
/* 화분 3종 */
SS.block('ss_pot',function(B,v){ B.stage('06_green'); if(v===2){ B.box('m',0x3a3d40,0,0,0,.62,.3,.28,{top:0x2e2016}); for(var i=0;i<5;i++) ball(B,'m',i%2?0x3f6a2c:0x567a34,-.24+i*.12,.36+(i%3)*.03,0,.09,.12,.1,5,3); return; }
  B.cyl('m',v?0x8a4a32:0x6e6a64,0,0,0,.15,.34,.21,8,{top:0x2e2016}); if(v){ ball(B,'m',0x416a2e,0,.56,0,.23,.27,.23,6,4); ball(B,'m',0x567a34,.08,.74,-.04,.13,.14,.13,5,3); } else { B.cyl('m',0x4a3a2a,0,.3,0,.025,.45,.02,4,{open:true}); ball(B,'m',0x38562c,0,.92,0,.2,.3,.2,6,4); } },3);
SS.block('ss_bench',function(B){ B.stage('06_green'); [-.14,.02,.18].forEach(function(z){ B.box('m',0x7a5232,0,.34,z-.02,1.3,.05,.13,{bot:true}); }); [.52,.68].forEach(function(y){ B.box('m',0x7a5232,0,y,.27,1.3,.11,.04,{bot:true}); }); [-.55,.55].forEach(function(x){ B.box('k',0x2b2d30,x,0,.02,.06,.34,.4); B.box('k',0x2b2d30,x,.34,.3,.05,.45,.04); }); },1);
/* 자전거 */
function wheel(B,z,r){ var p=[], i; for(i=0;i<=10;i++){ var a=i/10*2*PI; p.push([0,r+Math.sin(a)*r,z+Math.cos(a)*r]); } B.tube('m',0x151516,p,.028,3); for(i=0;i<3;i++){ var t=i/3*PI; B.tube('k',0xa8adb2,[[0,r+Math.sin(t)*r*.9,z+Math.cos(t)*r*.9],[0,r-Math.sin(t)*r*.9,z-Math.cos(t)*r*.9]],.006,3); } }
SS.block('ss_bike',function(B,v){ B.stage('07_vehicles'); var c=[0x2a5a4a,0x8a2f28,0x2b2d30,0xd0c8b8][v], r=.27; wheel(B,-.46,r); wheel(B,.46,r);
  B.tube('k',c,[[0,r,.46],[0,.28,.06],[0,.62,.16],[0,r,.46]],.022,3); B.tube('k',c,[[0,.28,.06],[0,.66,-.3],[0,.62,.16]],.022,3); B.tube('k',c,[[0,r,-.46],[0,.72,-.33],[0,.84,-.3]],.022,3);
  B.box('m',0x231a14,0,.66,.19,.09,.05,.22,{bot:true}); B.box('k',0x1a1a1c,0,.84,-.3,.4,.03,.03,{bot:true}); if(v===3) B.box('k',0x3a7a4a,0,.62,-.52,.24,.18,.2,{bot:true}); },4);
SS.block('ss_kick',function(B){ B.stage('07_vehicles'); wheel(B,-.34,.1); wheel(B,.34,.1); B.box('k',0x2b2d30,0,.11,0,.15,.05,.58,{bot:true}); B.tube('k',0x6a9a3a,[[0,.14,-.32],[0,.98,-.24]],.028,4); B.box('k',0x1a1a1c,0,.97,-.24,.42,.035,.035,{bot:true}); },1);
/* 배달 오토바이 */
SS.block('ss_scooter',function(B,v){ B.stage('07_vehicles'); var c=[0x9a2a22,0x2a4a6a,0x3a3d40][v];
  [-.48,.46].forEach(function(z){ var p=[]; for(var i=0;i<=8;i++){ var a=i/8*2*PI; p.push([0,.2+Math.sin(a)*.17,z+Math.cos(a)*.17]); } B.tube('m',0x141415,p,.055,4); B.box('k',0x8a8f94,0,.15,z,.09,.1,.1); });
  B.box('k',c,0,.24,.2,.34,.3,.66,{bot:true}); B.box('m',0x1c1a18,0,.55,.1,.3,.09,.56); B.box('k',c,0,.26,-.34,.36,.55,.14,{bot:true}); B.box('m',0x222224,0,.2,-.12,.34,.07,.34);
  B.tube('k',0x2b2d30,[[0,.3,-.48],[0,.92,-.36]],.035,4); B.box('k',0x1a1a1c,0,.9,-.36,.52,.045,.05,{bot:true}); B.box('e',0xfff2c8,0,.74,-.43,.14,.09,.03); B.box('e',0xa82a20,0,.45,.55,.14,.07,.03);
  B.box('m',v===2?0x2a6a4a:0xc8c4ba,0,.64,.54,.5,.42,.4,{bot:true}); B.box('m',0x2b2d30,0,1.05,.54,.52,.05,.42); },3);
/* 차(폭 1.0) */
function wheels(B,hw,z0,z1,r){ [z0,z1].forEach(function(z){ [-1,1].forEach(function(s){ var x=s*hw, i, n=8; for(i=0;i<n;i++){ var a=i/n*2*PI, b=(i+1)/n*2*PI, p=[x,r+Math.sin(a)*r,z+Math.cos(a)*r], q=[x,r+Math.sin(b)*r,z+Math.cos(b)*r], o=[x,r,z];
        var hp=[x+s*.008,r+Math.sin(a)*r*.55,z+Math.cos(a)*r*.55], hq=[x+s*.008,r+Math.sin(b)*r*.55,z+Math.cos(b)*r*.55];
        if(s>0){ B.tri('m',0x121213,o,p,q); B.tri('k',0x8d9298,[x+.008,r,z],hp,hq); B.quad('m',0x18181a,[x-.16,p[1],p[2]],[x-.16,q[1],q[2]],q,p); } else { B.tri('m',0x121213,o,q,p); B.tri('k',0x8d9298,[x-.008,r,z],hq,hp); B.quad('m',0x18181a,p,q,[x+.16,q[1],q[2]],[x+.16,p[1],p[2]]); } } }); }); }
/* 옆모습 윤곽을 폭 w 로 밀어낸 몸체. pts=[z,y] (앞 −z 에서 시작해 위로 돌아 뒤로) */
function prism(B,k,col,w,pts,wt){ var h=w/2, i, n=pts.length; for(i=0;i<n;i++){ var a=pts[i], b=pts[(i+1)%n], wa=wt&&a[1]>wt[0]?wt[1]/2:h, wb=wt&&b[1]>wt[0]?wt[1]/2:h; B.quad(k,col,[wa,a[1],a[0]],[-wa,a[1],a[0]],[-wb,b[1],b[0]],[wb,b[1],b[0]]); }
  for(i=1;i+1<n;i++){ var p=pts[0], q=pts[i], r=pts[i+1], wp=wt&&p[1]>wt[0]?wt[1]/2:h, wq=wt&&q[1]>wt[0]?wt[1]/2:h, wr=wt&&r[1]>wt[0]?wt[1]/2:h; B.tri(k,col,[wp,p[1],p[0]],[wq,q[1],q[0]],[wr,r[1],r[0]]); B.tri(k,col,[-wp,p[1],p[0]],[-wr,r[1],r[0]],[-wq,q[1],q[0]]); } }
SS.block('ss_car',function(B){ B.stage('07_vehicles');
  prism(B,'k',M,1.0,[[-1.3,.24],[-1.32,.5],[-1.18,.66],[-.55,.74],[1.2,.76],[1.3,.62],[1.3,.24]]);
  prism(B,'g',0x1a262e,.98,[[-.56,.73],[-.14,1.18],[.74,1.18],[1.12,.76]],[.9,.86]);
  B.box('k',M,0,1.17,.3,.89,.06,.92,{bot:true}); [-1,1].forEach(function(s){ B.box('k',M,s*.455,.74,.3,.03,.44,.08); B.box('k',0x16171a,s*.55,.76,-.5,.11,.09,.07,{bot:true}); });
  wheels(B,.5,-.82,.82,.24); B.box('m',0x1a1b1d,0,.24,-1.31,.92,.13,.06); B.box('m',0x1a1b1d,0,.24,1.29,.94,.14,.06);
  [-.34,.34].forEach(function(x){ B.box('e',0xe8e6da,x,.48,-1.325,.22,.09,.03); B.box('e',0x992a22,x,.55,1.31,.22,.09,.03); }); B.box('k',0xd8d8d2,0,.4,1.315,.32,.09,.02); },1);
SS.block('ss_truck',function(B,v){ B.stage('07_vehicles'); var cab=[0x2a5a9a,0xd4d4cc][v];
  prism(B,'k',cab,1.06,[[-1.55,.36],[-1.55,.86],[-1.43,1.5],[-1.3,1.56],[-.62,1.56],[-.62,.36]]);
  B.quad('g',0x17232c,[.47,.92,-1.562],[-.47,.92,-1.562],[-.47,1.42,-1.472],[.47,1.42,-1.472]); [-1,1].forEach(function(s){ B.box('g',0x17232c,s*.532,.95,-1.05,.012,.42,.55,{bot:true}); B.box('k',0x16171a,s*.6,1.0,-1.44,.1,.2,.06,{bot:true}); B.box('e',0xe8e6da,s*.36,.55,-1.56,.2,.1,.02); B.box('e',0x992a22,s*.4,.42,1.56,.14,.09,.02); });
  B.box('m',0x222326,0,.32,.45,.8,.2,2.1,{bot:true}); B.box('m',0x8a8d90,0,.52,.48,1.08,.08,2.14,{bot:true}); [-1,1].forEach(function(s){ B.box('k',cab,s*.525,.6,.48,.035,.34,2.14,{bot:true}); }); B.box('k',cab,0,.6,1.53,1.08,.34,.035); B.box('k',0x3a3d42,0,.6,-.55,1.08,.7,.04);
  if(v){ B.box('m',0x9a7a4c,-.18,.6,.1,.56,.42,.62); B.box('m',0x8a6a40,.24,.6,.62,.5,.34,.5); B.box('m',0xa8865a,-.12,.6,1.05,.6,.26,.44); } else { B.box('m',0x35566a,.02,.6,.7,.82,.3,1.0,{ry:.06}); }
  wheels(B,.53,-1.05,1.05,.25); },2);
var CARC=[0xd8d8d4,0x2a2c30,0x8a9096,0x9a2e28,0x2f4a6a,0xe8e4d8,0x5a6a52,0x1c1d20];
/* 분리수거 더미 3종 (앞 −z) */
SS.block('ss_trash',function(B,v){ var g=SS.rng('trash'+v), i; B.stage('07_vehicles');
  for(i=0;i<3;i++){ var x=-.45+i*.34+g.r(-.05,.05); ball(B,'m',g.pick([0x9aa0a0,0x2a2c2e,0xb8b4a8]),x,.19+g.r(0,.04),g.r(-.04,.08),.18,.21,.17,6,4); B.cyl('m',0x6a6a66,x,.38,0,.05,.09,.02,4); }
  if(v!==1) for(i=0;i<4;i++) B.box('m',i%2?0x8a6a42:0x9a7a4e,.55+g.r(-.04,.04),i*.09,.02,.5,.085,.36,{ry:g.r(-.15,.15)});
  if(v!==0){ B.box('m',0x2a6a9a,-.75,0,.02,.34,.26,.3,{top:0x1a3a50}); B.box('m',0x3a7a4a,-.75,.26,.02,.34,.2,.3,{ry:.12}); } },3);
SS.block('ss_bollard',function(B){ B.stage('05_utility'); B.cyl('k',0x3a3d42,0,0,0,.075,.66,.07,7,{open:true}); B.cyl('e',0xc89a20,0,.56,0,.078,.07,.078,7,{open:true}); ball(B,'k',0x3a3d42,0,.66,0,.075,.06,.075,7,3); },1);
/* 반사경 */
SS.block('ss_mirror',function(B){ B.stage('05_utility'); B.cyl('k',0xb06018,0,0,0,.045,2.5,.04,6,{open:true});
  var n=10, i, c=[0,2.62,-.07]; for(i=0;i<n;i++){ var a=i/n*2*PI, b=(i+1)/n*2*PI, p=function(t,r,z){ return [Math.cos(t)*r,2.62+Math.sin(t)*r,z]; }; B.tri('g',0x9ab0c0,c,p(b,.3,-.06),p(a,.3,-.06)); B.quad('k',0xc86a18,p(a,.3,-.065),p(b,.3,-.065),p(b,.36,-.05),p(a,.36,-.05)); B.tri('k',0xb06018,[0,2.62,0],p(a,.36,-.05),p(b,.36,-.05)); } },1);
/* 가로등(팔은 +x 로) */
SS.block('ss_lamp',function(B){ B.stage('05_utility'); B.cyl('k',0x34383e,0,0,0,.11,.5,.09,7,{open:true}); B.cyl('k',0x34383e,0,.5,0,.07,4.7,.05,6,{open:true}); B.tube('k',0x34383e,[[0,5.15,0],[.35,5.5,0],[1.15,5.52,0]],.04,4); B.box('k',0x2b2f34,1.3,5.44,0,.46,.13,.24,{bot:true}); B.box('e',0xffefc0,1.3,5.41,0,.36,.03,.18,{bot:true}); SS.pool(B,0xffb060,1.3,.05,0,10,10); },1);
/* ═════════ 자리 정하기 ═════════ */
var items=null, spans=null, occ=null;
function free(x,z,r){ var i=Math.floor(x/8), j=Math.floor(z/8), a, b, k; for(a=i-1;a<=i+1;a++) for(b=j-1;b<=j+1;b++){ var l=occ[a+','+b]; if(l) for(k=0;k<l.length;k++) if(Math.hypot(x-l[k][0],z-l[k][1])<r+l[k][2]) return false; } return true; }
function mark(x,z,r){ var k=Math.floor(x/8)+','+Math.floor(z/8); (occ[k]||(occ[k]=[])).push([x,z,r]); }
var T={};
function tile(x,z){ var i=Math.floor(x/TS), j=Math.floor(z/TS), k=i+','+j; return T[k]||(T[k]={id:'p'+k,x:(i+.5)*TS,z:(j+.5)*TS,it:[]}); }
function add(o){ tile(o.x,o.z).it.push(o); return o; }
var STG={ss_ginkgo:'06_green',ss_pot:'06_green',ss_bench:'06_green',ss_person:'08_people',ss_bollard:'05_utility',ss_mirror:'05_utility',ss_lamp:'05_utility'};
function put(n,x,y,z,ry,vr,tint,extra){ var o={t:'put',n:n,x:x,y:y,z:z,ry:ry||0,v:vr||0,c:tint||0}; if(extra) for(var k in extra) o[k]=extra[k]; return add(o); }
function face(fx,fz){ return Math.atan2(-fx,-fz); }
function alleyAt(z,pad){ for(var i=0;i<SS.alleys.length;i++){ var a=SS.alleys[i]; if(Math.abs(z-a[0])<a[1]/2+pad) return a; } return null; }
function laneAt(x,pad){ for(var i=0;i<SS.lanes.length;i++){ var l=SS.lanes[i], h=l[2]==='main'?K.ROAD:l[1]/2; if(Math.abs(x-l[0])<h+pad) return l; } return null; }
function doorU(o){ return SS.doorU?SS.doorU(o)||0:0; }
function layout(){ items=true; occ={}; spans=[]; var g=SS.rng('ssprops'), big=SS.big;
  /* 신호등(큰길) */
  big.forEach(function(z){ var a=alleyAt(z,.1), off=a[1]>10?10.6:a[1]/2+3.2; [[-1,-1],[1,1]].forEach(function(q){ var x=CX+q[0]*3.95, zz=z+q[1]*off; if(a[1]>10) x=CX+q[0]*5.7; add({t:'signal',x:x,z:zz,sx:q[0],dir:q[1],col:{circle:.14}}); mark(x,zz,.7); }); });
  /* 큰길 전봇대와 가로등 */
  function mainPole(s){ var x=CX+s*3.92, prev=null; for(var z=s<0?14:30;z<ZE-4;z+=31){ var zz=z; if(Math.abs(zz-K.RAIL.z)<13){ prev=null; continue; } var a=alleyAt(zz,1.6); if(a) zz=a[0]+a[1]/2+1.8; if(!free(x,zz,.5)) zz+=2.4; var p={t:'pole',x:x,z:zz,y:SS.gh(x,zz),ax:'z',tr:Math.round(zz/31)%3===0,side:s,main:1,col:{circle:.17}}; add(p); mark(x,zz,.6); if(prev&&zz-prev.z<42) spans.push([prev,p]); prev=p; } }
  mainPole(-1); mainPole(1);
  [-1,1].forEach(function(s){ for(var z=s<0?30:14;z<ZE-4;z+=31){ var x=CX+s*3.9; if(alleyAt(z,1.6)||Math.abs(z-K.RAIL.z)<10||!free(x,z,.6)) continue; put('ss_lamp',x,SS.gh(x,z),z,s<0?0:PI,0,0,{col:{circle:.12}}); mark(x,z,.6); } });
  /* 모퉁이 볼라드 */
  SS.alleys.forEach(function(a){ if(a[1]>10) return; [-1,1].forEach(function(s){ [-1,1].forEach(function(t){ [3.9,4.6].forEach(function(d,i){ var x=CX+s*d, z=a[0]+t*(a[1]/2+1.35+i*.0); if(!free(x,z,.12)) return; put('ss_bollard',x,SS.gh(x,z),z,0,0,0,{col:{circle:.09},near:1}); mark(x,z,.2); }); }); }); });
  /* 그래픽 벽 앞에서 사진 찍기(자리를 먼저 잡는다) */
  SS.lots.forEach(function(o){ if(!o.graphic) return; var du=doorU(o), u0=du+(du>0?-4.5:4.5), a=SS.w(o,u0,-.7), c=SS.w(o,u0-.9,-2.75), h=Y+K.CURB; var back=[-Math.sin(o.yaw),-Math.cos(o.yaw)];
    put('ss_person',a[0],h,a[1],face(back[0],back[1]),1*5+0,0x8a3a34,{near:1}); put('ss_person',c[0],h,c[1],face(a[0]-c[0],a[1]-c[1]),2*5+3,0x2f3f55,{near:1}); mark(a[0],a[1],.6); mark(c[0],c[1],.7);
    var b=SS.w(o,u0+.65,-.65); put('ss_person',b[0],h,b[1],face(back[0]-.3*Math.cos(o.yaw),back[1]+.3*Math.sin(o.yaw)),0*5+4,0x6a5238,{near:1}); mark(b[0],b[1],.4); });
  /* 큰길 은행나무 */
  [-1,1].forEach(function(s){ for(var z=s<0?7:13.5;z<ZE-3;z+=12.5){ var x=CX+s*4.22; if(alleyAt(z,2.4)||Math.abs(z-K.RAIL.z)<11) continue; var zz=z; if(!free(x,zz,.75)) zz+=1.8; if(!free(x,zz,.75)||alleyAt(zz,2.2)) continue; put('ss_ginkgo',x,SS.gh(x,zz),zz,g()*6.28,g.i(0,3),0,{tree:1,sc:g.r(.9,1.06),col:{circle:.17}}); mark(x,zz,.8); } });
  /* 마당·가장자리·산책로 은행나무 */
  function tree(x,z,sc,near){ if(!free(x,z,.9)) return; put('ss_ginkgo',x,Y,z,g()*6.28,g.i(0,3),0,{tree:1,sc:sc,col:{circle:.18}}); mark(x,z,.9); }
  SS.blocks.forEach(function(b){ var t=null; SS.lots.forEach(function(o){ if(o.b===b.id&&o.street==='yard') t=o; }); if(!t) return; var x0=Math.max(b.x0,b.x0<CX?b.x0:CX+6.8), x1=Math.min(b.x1,b.x1>CX?b.x1:CX-6.8), west=(b.x0+b.x1)/2<CX;
    [[x0+3.5,b.z0+2.1],[x1-3.5,b.z0+2.1],[x0+3.5,b.z1-2.1],[x1-3.5,b.z1-2.1]].forEach(function(p){ var fx0=t.x-(west?t.d:0), fx1=t.x+(west?0:t.d); if(p[0]>fx0-1.8&&p[0]<fx1+1.8&&Math.abs(p[1]-t.z)<t.w/2+1.8) return; tree(p[0],p[1],g.r(.95,1.15)); }); });
  [K.X0+8,K.X1-2].forEach(function(x,i){ for(var z=6;z<ZE-6;z+=17){ if(alleyAt(z,2.2)) continue; tree(x+(i?0:g.r(-4,8)),z+g.r(-2,2),g.r(.9,1.25)); } });
  for(var x=K.X0+9;x<K.X1-6;x+=15){ if(Math.abs(x-CX)<6) continue; tree(x,SS.river+8.7,g.r(.85,1.05)); var bx=x+7.5; put('ss_bench',bx,Y,SS.river+9.2,PI,0,0,{col:{box:[.66,.25]}}); mark(bx,SS.river+9.2,.8); if(g()<.35){ put('ss_person',bx+g.r(-.3,.3),Y,SS.river+9.1,PI,g.i(0,3)*5+2,g.pick(TINTS),{near:1}); } }
  for(var j=0;j<14;j++){ var wx=g.r(K.X0+4,K.X1-4); if(Math.abs(wx-CX)<5) continue; put('ss_person',wx,Y,SS.river+g.r(4.6,7),face(g()<.5?1:-1,0),g.i(0,3)*5+1,g.pick(TINTS),{near:1}); }
  /* 골목 전봇대: 세로 골목은 양쪽 번갈아, 가로 골목은 남쪽 가장자리 */
  function doorFree(x,z){ for(var i=0;i<SS.lots.length;i++){ var o=SS.lots[i]; if(Math.abs(o.x-x)>16||Math.abs(o.z-z)>16) continue; var c=Math.cos(o.yaw), s=Math.sin(o.yaw), dx=x-o.x, dz=z-o.z, u=dx*c-dz*s, v=dx*s+dz*c; if(v<.6&&v>-1.4&&Math.abs(u-doorU(o))<1.4) return false; } return true; }
  SS.lanes.forEach(function(l,li){ if(l[2]==='main') return; var prev=null, n=0; for(var z=Z25+9+(li%3)*4;z<ZE-3;z+=23){ var s=(li%2)?1:-1, x=l[0]+s*(l[1]/2-.15), zz=z, ok=false; for(var t=0;t<6;t++){ if(!alleyAt(zz,1.2)&&doorFree(x,zz)&&free(x,zz,.4)){ ok=true; break; } zz+=1.6; }
      if(!ok) continue; if(Math.abs(zz-K.RAIL.z)<10){ prev=null; continue; } var p={t:'pole',x:x,z:zz,y:Y,ax:'z',tr:n%3===1,side:s,col:{circle:.15}}; add(p); mark(x,zz,.45); if(prev&&zz-prev.z<36) spans.push([prev,p]); prev=p; n++; } });
  SS.alleys.forEach(function(a,ai){ if(a[1]>10) return; var prev=null, n=0; for(var x=XR0+12+(ai%3)*5;x<XR1-6;x+=24){ if(Math.abs(x-CX)<14){ prev=null; continue; } var s=ai%2?1:-1, z=a[0]+s*(a[1]/2-.15), xx=x, ok=false; for(var t=0;t<6;t++){ if(!laneAt(xx,1.0)&&doorFree(xx,z)&&free(xx,z,.4)){ ok=true; break; } xx+=1.6; }
      if(!ok) continue; var p={t:'pole',x:xx,z:z,y:Y,ax:'x',tr:n%3===2,side:s,col:{circle:.15}}; add(p); mark(xx,z,.45); if(prev&&xx-prev.x<38) spans.push([prev,p]); prev=p; n++; } });
  spans.forEach(function(q,i){ q[1].span=q[0]; });
  /* 건물로 들어가는 가닥 */
  Object.keys(T).forEach(function(k){ T[k].it.forEach(function(p){ if(p.t!=='pole') return; var c=[]; SS.lots.forEach(function(o){ if(o.street==='yard') return; var d=Math.hypot(o.x-p.x,o.z-p.z); if(d<13&&d>1) c.push([d,o]); }); c.sort(function(a,b){ return a[0]-b[0]; }); p.drop=c.slice(0,3).map(function(e,i){ var o=e[1], w=SS.w(o,(i-1)*1.3,-.02); return [w[0],Y+K.CURB+Math.min(o.h-.35,3.4+i*.5),w[1]]; }); }); });
  /* 반사경: 뒷골목 × 골목 모퉁이 */
  SS.lanes.forEach(function(l,li){ if(l[2]!=='back'&&l[2]!=='out') return; SS.alleys.forEach(function(a,ai){ if(a[1]>10||(li+ai)%3) return; var x=l[0]+(l[1]/2-.14), z=a[0]+(a[1]/2-.14); if(!free(x,z,.25)) return; put('ss_mirror',x,Y,z,face(-1,-1),0,0,{col:{circle:.07}}); mark(x,z,.4); }); });
  /* 카페 앞 줄 서기, 벤치·화분 */
  var q=0;
  SS.lots.forEach(function(o){ if(o.kind!=='brick'&&o.kind!=='factory'||o.graphic) return; var main=o.street==='main', r=SS.rng('front'+o.id), du=doorU(o), h=main?Y+K.CURB:Y, W=o.w/2, c=Math.cos(o.yaw), s=Math.sin(o.yaw), used=[];
    if(o.z>ZE-1||o.z<K.Z0+1) return;
    function usable(u,half){ if(Math.abs(u)+half>W-.15||Math.abs(u-du)<1.3+half) return false; for(var i=0;i<used.length;i++) if(Math.abs(u-used[i][0])<half+used[i][1]) return false; return true; }
    function at(u,v){ return SS.w(o,u,v); }
    function clear(u,v,rad){ var p=at(u,v); if(!free(p[0],p[1],rad)) return null; if(alleyAt(p[1],.1)&&main) return null; mark(p[0],p[1],rad); return p; }
    if(main&&o.use==='cafe'&&r()<.55){ var sd=du>0?-1:1, n=r.i(3,6), i; for(i=0;i<n;i++){ var u=du+sd*(1.0+i*.62); if(Math.abs(u)>W-.2) break; var p=clear(u,-r.r(.62,.9),.22); if(!p) continue; var f=r()<.15?[-s,-c]:[-sd*c,sd*s]; put('ss_person',p[0],h,p[1],face(f[0],f[1])+r.r(-.25,.25),r.i(0,3)*5+(r()<.3?4:0),r.pick(TINTS),{near:1,sc:r.r(.94,1.04)}); used.push([u,.35]); } q++; }
    var bu=-sign(du)*(W-1.05)||(-W+1.05);
    if((main&&r()<.3||!main&&o.use==='cafe'&&r()<.14)&&usable(bu,.7)){ var bv=main?-.34:-.2; if(main){ var bp=clear(bu,bv,.7); if(bp){ put('ss_bench',bp[0],h,bp[1],o.yaw,0,0,{col:{box:s*s>.5?[.24,.66]:[.66,.24]}}); used.push([bu,.75]); if(r()<.6){ var pp=at(bu+r.r(-.25,.25),bv-.04); put('ss_person',pp[0],h,pp[1],o.yaw,r.i(0,3)*5+2,r.pick(TINTS),{near:1}); } } } }
    [-1,1].forEach(function(e){ if(r()>(main?.75:o.use==='cafe'?.55:.3)) return; var u=e*(W-.55); if(!usable(u,.34)) return; var v=main?-.3:-.19, p=clear(u,v,main?.26:.2); if(!p) return; var vr=main?r.i(0,2):r.i(0,1); put('ss_pot',p[0],h,p[1],o.yaw,vr,0,{sc:main?r.r(.85,1.1):.72,col:main?{circle:.2}:null,near:1}); used.push([u,.34]); });
    /* 가게 앞을 걷는 사람 */ if(main&&r()<.3){ var wu=r.r(-W+.5,W-.5); if(usable(wu,.3)){ var wp=clear(wu,-r.r(.55,1.05),.3); if(wp){ var sd2=r()<.5?1:-1; put('ss_person',wp[0],h,wp[1],face(sd2*c,-sd2*s),r.i(0,3)*5+1,r.pick(TINTS),{near:1,sc:r.r(.92,1.05)}); used.push([wu,.35]); } } }
    /* 분리수거 · 배달 오토바이 */
    if((o.street==='back'||o.street==='alley')&&r()<.22){ var tu=(r()<.5?-1:1)*(W-1.2); if(usable(tu,.9)){ var tp=clear(tu,-.22,.7); if(tp){ put('ss_trash',tp[0],Y,tp[1],o.yaw,r.i(0,2),0,{sc:.82,near:1}); used.push([tu,.9]); } } }
    if(main&&r()<.09){ var su=(r()<.5?-1:1)*(W-1.1); if(usable(su,.8)){ var sp=clear(su,-.45,.7); if(sp){ put('ss_scooter',sp[0],h,sp[1],o.yaw+PI/2+r.r(-.08,.08),r.i(0,2),0,{col:{box:s*s>.5?[.25,.65]:[.65,.25]}}); used.push([su,.8]); } } } });
  /* 큰길 보도 턱: 자전거 거치대 · 공공자전거 · 킥보드 */
  [-1,1].forEach(function(s){ for(var z=21;z<ZE-8;z+=27){ var x=CX+s*4.05, zz=z+g.r(-3,3); if(alleyAt(zz,3.2)||alleyAt(zz+2.4,3.2)||Math.abs(zz-K.RAIL.z)<11) continue; var k=g(), n=k<.45?3:g.i(1,2), i;
      for(i=0;i<n;i++){ var z2=zz+i*.55; if(!free(x,z2,.24)) continue; var y=SS.gh(x,z2); if(k<.45){ put('ss_bike',x,y,z2,PI/2+g.r(-.06,.06),3,0,{near:1}); add({t:'rack',x:x,y:y,z:z2,near:1}); } else if(k<.72) put('ss_bike',x,y,z2,PI/2+g.r(-.25,.25),g.i(0,2),0,{near:1}); else put('ss_kick',x,y,z2,PI/2+g.r(-.5,.5),0,0,{near:1}); mark(x,z2,.25); } } });
  /* 길 걷는 사람(골목 가장자리) */
  SS.lanes.forEach(function(l,li){ if(l[2]==='main'||l[2]==='ring') return; for(var z=40+li*7;z<ZE-10;z+=g.r(28,55)){ var x=l[0]+(g()<.5?-1:1)*(l[1]/2-.6); if(!free(x,z,.4)) continue; put('ss_person',x,Y,z,face(0,g()<.5?1:-1),g.i(0,3)*5+1,g.pick(TINTS),{near:1}); mark(x,z,.4); } });
  /* 골목 주차: 둘레길 · 바깥 골목(폭 6)만, 길 가운데서 1.95m 이상 */
  SS.lanes.forEach(function(l,li){ if(l[2]!=='out'&&l[2]!=='ring') return; if(l[1]<6) return; [-1,1].forEach(function(s){ var x=l[0]+s*2.53, z=36+g.r(0,14); while(z<ZE-6){ var k=g(), type=k<.62?'ss_car':k<.76?'ss_truck':'ss_scooter', len=type==='ss_car'?2.7:type==='ss_truck'?3.2:1.4, hw=type==='ss_scooter'?.25:.5, xx=type==='ss_scooter'?l[0]+s*2.7:type==='ss_truck'?l[0]+s*2.55:x;
        if(!alleyAt(z,len/2+2.5)&&Math.abs(z-K.RAIL.z)>8&&doorFree(xx+s*.4,z)&&doorFree(xx+s*.4,z-len/2)&&doorFree(xx+s*.4,z+len/2)&&free(xx,z,len/2)){ put(type,xx,Y,z,(s<0?PI:0),type==='ss_truck'?g.i(0,1):type==='ss_scooter'?g.i(0,2):0,type==='ss_car'?g.pick(CARC):0,{col:{box:[hw,len/2]}}); mark(xx,z,len/2); }
        z+=len+g.r(5,19); } }); });
}
function sign(v){ return v>0?1:v<0?-1:0; }
/* ═════════ 그리기 ═════════ */
var WIRE=0x141416;
function sag(B,a,b,d,r){ var p=[], i; for(i=0;i<=5;i++){ var t=i/5; p.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-d*4*t*(1-t),a[2]+(b[2]-a[2])*t]); } B.tube('x',WIRE,p,r*.75,3); }
var ARMS=[[-.42,7.15],[0,7.42],[.42,7.15],[-.3,6.55],[.3,6.55]];
/* 큰길 전봇대는 낮게: 3인칭 카메라(높이 7.2)가 전선에 파묻히지 않게 */
function low(p){ return p.main?.78:1; }
function armPt(p,i){ var a=ARMS[i]; return p.ax==='z'?[p.x+a[0]*(p.main?.8:.55),p.y+a[1]*low(p),p.z]:[p.x,p.y+a[1],p.z+a[0]*.55]; }
function pole(B,p,near){ B.stage('05_utility'); B.at(0,0,0,0);
  if(!near){ B.cyl('m',0x77746c,p.x,p.y,p.z,.15,7.3*low(p),.1,4,{open:true}); return; }
  var g=SS.rng('pole'+p.x+':'+p.z), aw=p.main?1:.55, z=p.ax==='z', i;
  function bx(k,col,y,len,th){ B.box(k,col,p.x,p.y+y,p.z,z?len:th,th,z?th:len,{bot:true}); }
  var lw=low(p);
  B.cyl('m',0x77746c,p.x,p.y,p.z,.15,7.5*lw,.095,8);
  for(i=0;i<3;i++) B.cyl('k',0x4a4c4e,p.x,p.y+(2.4+i*1.5)*lw,p.z,.145-i*.012,.06,.145-i*.012,8,{open:true});
  B.cyl('m',0xb08a1c,p.x,p.y+.35,p.z,.153,.8,.148,8,{open:true}); B.cyl('m',0x1c1c1c,p.x,p.y+.62,p.z,.155,.16,.153,8,{open:true});
  bx('k',0x50555a,7.05*lw,(p.main?.8:1.02)*aw,.07); bx('k',0x50555a,6.45*lw,(p.main?.6:.74)*aw,.07);
  for(i=0;i<5;i++){ var a=armPt(p,i); B.cyl('g',0xc8c4b4,a[0],a[1]-.1,a[2],.04,.13,.028,5); }
  if(p.tr){ var ox=z?0:.3, oz=z?.3:0; B.cyl('k',0x7a828a,p.x+ox*(p.main?1:0),p.y+5.35*lw,p.z+(z?.26:0),.21,.62,.21,9,{top:0x60666c}); B.box('k',0x50555a,p.x,p.y+5.28*lw,p.z+.14,.3,.07,.34,{bot:true}); sag(B,[p.x,p.y+5.95*lw,p.z+.26],armPt(p,3),-.12,.011); }
  B.box('m',g.pick([0x5a5e62,0x8a8a82,0x3a3d42]),p.x,p.y+g.r(3.6,4.4),p.z-.17,.24,.36,.13,{bot:true});
  /* 늘어진 뭉치 */ var by=p.y+5.0*lw, pts=[]; for(i=0;i<=9;i++){ var t=i/9*2*PI; pts.push([p.x+(z?.12:Math.cos(t)*.2),by+Math.sin(t)*.22,p.z+(z?Math.cos(t)*.2:.12)]); } B.tube('x',WIRE,pts,.016,3);
  if(p.span){ var q=p.span, nw=p.main?3:5, th=p.main?.0065:.011; for(i=0;i<nw;i++) sag(B,armPt(q,i),armPt(p,i),g.r(.12,.38),th); sag(B,[q.x,q.y+5.15*low(q),q.z],[p.x,p.y+5.05*lw,p.z],g.r(.35,.6),p.main?.011:.022); if(!p.main) sag(B,[q.x,q.y+4.75*low(q),q.z],[p.x,p.y+4.95*lw,p.z],g.r(.45,.75),.014); }
  (p.drop||[]).forEach(function(d,i){ sag(B,[p.x,p.y+(5.3+i*.35)*lw,p.z],d,g.r(.2,.45),p.main?.0055:.009); B.box('m',0x2a2a2c,d[0],d[1]-.08,d[2],.09,.12,.09,{bot:true}); }); }
function signal(B,o,near){ B.stage('05_utility'); B.at(0,0,0,0); var y=SS.gh(o.x,o.z), s=o.sx, x1=CX+s*1.25, zf=o.dir; B.cyl('k',0x3a3f45,o.x,y,o.z,.13,5.3,.09,near?8:4,{open:true});
  B.box('k',0x3a3f45,(o.x+x1)/2,y+5.05,o.z,Math.abs(o.x-x1),.11,.11,{bot:true});
  /* 차량 신호: 다가오는 차를 본다 */ var hz=o.z+zf*.1; B.box('m',0x17191c,x1+s*.45,y+4.62,hz,.92,.34,.2,{bot:true}); if(!near) return;
  var lit=Math.abs(Math.round(o.z))%2; [[0xff3b30,0x3a1210],[0xffb020,0x3a2a0c],[0x2ae070,0x0c3018]].forEach(function(c,i){ var cx=x1+s*(.45+(i-1)*.27), col=i===(lit?0:2)?c[0]:c[1]; B.box('e',col,cx,y+4.69,hz+zf*.105,.19,.19,.02,{bot:true}); B.box('m',0x17191c,cx,y+4.89,hz+zf*.17,.23,.03,.14,{bot:true}); });
  /* 보행 신호 */ B.box('m',0x17191c,o.x,y+2.55,o.z-zf*.17,.3,.52,.16,{bot:true}); B.box('e',lit?0x2ae070:0x3a1210,o.x,y+2.66,o.z-zf*.26,.17,.14,.02,{bot:true}); B.box('e',lit?0x0c3018:0xff3b30,o.x,y+2.85,o.z-zf*.26,.17,.14,.02,{bot:true});
  B.box('k',0x50555a,o.x,y+1.0,o.z-zf*.15,.12,.18,.08,{bot:true}); B.box('k',0x8a9096,o.x,y+.0,o.z,.34,.14,.34); }
var LEAF=[0xd4a012,0xc08806,0xe0ac1c,0xa87c12];
function leaves(B,o){ var g=SS.rng('fall'+o.x+':'+o.z), i; B.stage('06_green'); B.at(0,0,0,0); var main=Math.abs(o.x-CX)<7;
  for(i=0;i<34;i++){ var a=g()*2*PI, r=Math.pow(g(),.8)*2.4, x=o.x+Math.cos(a)*r*(main?.8:1), z=o.z+Math.sin(a)*r*1.25; if(main&&Math.abs(x-CX)>6.6) continue; if(main&&Math.abs(x-CX)<4.1&&g()<.5) x=CX+(o.x<CX?-1:1)*g.r(3.25,3.55);
    var y=(main?SS.gh(x,z):Y)+.024+i*.00012, s=g.r(.045,.085), t=g()*6.3, c=Math.cos(t)*s, d=Math.sin(t)*s; B.quad('k',LEAF[i%4],[x-c,y,z-d],[x-d*.8,y,z+c*.8],[x+c,y,z+d],[x+d*.8,y,z-c*.8]); } }
function draw(B,o,near){
  if(o.t==='pole') return pole(B,o,near);
  if(o.t==='signal') return signal(B,o,near);
  if(o.t==='rack'){ if(!near) return; B.stage('07_vehicles'); B.at(0,0,0,0); B.tube('k',0x8a9096,[[o.x-.22,o.y,o.z+.22],[o.x-.22,o.y+.55,o.z+.22],[o.x+.22,o.y+.55,o.z+.22],[o.x+.22,o.y,o.z+.22]],.025,4); return; }
  B.at(0,0,0,0);
  if(!near){ if(o.tree) B.stage('06_green'), B.put('ss_ginkgoFar',o.x,o.y,o.z,o.ry,o.sc||1,0); else if(o.n==='ss_car'){ B.stage('07_vehicles'); B.box('k',o.c,o.x,o.y+.2,o.z,1.0,.6,2.6); B.box('g',0x1a262e,o.x,o.y+.8,o.z,.9,.42,1.4); } else if(o.n==='ss_truck'){ B.stage('07_vehicles'); B.box('k',o.v?0xd4d4cc:0x2a5a9a,o.x,o.y+.35,o.z,1.06,.7,3.1); } return; }
  B.stage(STG[o.n]||'07_vehicles'); B.put(o.n,o.x,o.y,o.z,o.ry,o.sc||1,o.v,o.c||undefined);
  if(o.tree) leaves(B,o); }
/* 토막 목록은 미리, 내용은 처음 필요할 때(문 자리 SS.doorU 가 정해진 뒤) */
var units=[]; (function(){ for(var i=Math.floor(K.X0/TS);i<=Math.floor(K.X1/TS);i++) for(var j=Math.floor(K.Z0/TS);j<=Math.floor(K.Z1/TS);j++) units.push(tile((i+.5)*TS,(j+.5)*TS)); })();
SS.module('props',{
  units:units,
  build:function(u,B,near){ if(!items) layout(); for(var i=0;i<u.it.length;i++){ var o=u.it[i]; if(!near&&o.near) continue; draw(B,o,near); } B.at(0,0,0,0); },
  solids:function(u,COL){ if(!items) layout(); u.it.forEach(function(o){ var c=o.col; if(!c) return; if(c.circle) COL.circle(o.x,o.z,c.circle); else COL.box(o.x,o.z,c.box[0],c.box[1]); }); }
});
SS.propItems=function(){ if(!items) layout(); var L=[]; units.forEach(function(u){ L.push.apply(L,u.it); }); return L; };
})();
