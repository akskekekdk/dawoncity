/* activities.js — 🛳️ 유람선·액티비티 (실제 여수/동탄 관광 조사 반영)
 *  조사 요약: 여수 낭만·불꽃 크루즈(돌산대교~장군도~하멜등대~이순신광장~낭만포차~오동도~엑스포, 야간 불꽃 크루즈),
 *             오동도 동백열차(약 30분 간격 순환), 요트투어(돛 달고 세일링), 모터보트·제트스키 등 해양레포츠, 유월드 루지(산비탈 트랙),
 *             동탄호수공원 오리배·자전거·루나쇼.
 *  타는 것(전역 RIDE): ① 여수 낭만 크루즈  ② 오동도 동백열차  ③ 산악 루지  ④ 동탄 호수 백조 오리배
 *  보기만 하는 것: 요트 2척(돛), 제트스키 2대, 호수 오리배 3척, 야간 크루즈 불꽃놀이
 *  조작: 타는 곳 근처 "타기" 버튼 → 자동 운행(조이스틱 없음) → 끝나면 자동 하차, "내리기" 버튼으로 중간에 내릴 수도 있음.
 */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL) return;
var COL=window.COL;
function GHf(x,z){ return window.GH?window.GH(x,z):0; }
function toast(t){ try{ if(window.showToast) showToast(t); }catch(e){} }
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function wrap(a){ while(a>PI)a-=PI*2; while(a<-PI)a+=PI*2; return a; }
var FONT='"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';

/* ───────── 경로 도우미 ───────── */
function mkPath(pts,closed){ var L=[0], n=pts.length, tot=0, m=closed?n:n-1;
  for(var i=0;i<m;i++){ var a=pts[i], b=pts[(i+1)%n]; tot+=Math.hypot(b[0]-a[0],b[1]-a[1]); L.push(tot); }
  return {pts:pts,L:L,tot:tot,closed:!!closed,n:n}; }
function atS(P,s){ if(P.closed){ s=((s%P.tot)+P.tot)%P.tot; } else s=clamp(s,0,P.tot);
  var m=P.L.length-1, i=0; while(i<m-1&&P.L[i+1]<s) i++; var a=P.pts[i], b=P.pts[(i+1)%P.n], seg=P.L[i+1]-P.L[i]||1, f=(s-P.L[i])/seg;
  return {x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,h:Math.atan2(b[0]-a[0],b[1]-a[1])}; }
function smoothH(prev,h,k){ return prev==null?h:prev+wrap(h-prev)*k; }

/* ───────── 모델 도우미 ───────── */
var GB=new T.BoxGeometry(1,1,1), GC=new T.CylinderGeometry(1,1,1,10,1), GS=new T.SphereGeometry(1,10,7), GK=new T.ConeGeometry(1,1,10,1), GT=new T.TorusGeometry(1,0.1,6,16);
var MC={}; function M(c,o){ var k=c+(o?JSON.stringify(o):''); return MC[k]||(MC[k]=G3.mat(c,o||{roughness:0.85})); }
function EM(c,i){ var k='e'+c+i; if(!MC[k]){ var m=G3.mat(c,{roughness:0.5}); m.emissive=new T.Color(c); m.emissiveIntensity=i==null?0.8:i; MC[k]=m; } return MC[k]; }
function bx(g,c,x,y,z,w,h,d,ry,rz,rx){ var o=new T.Mesh(GB,typeof c==='object'?c:M(c)); o.position.set(x,y,z); o.scale.set(w,h,d); if(ry)o.rotation.y=ry; if(rz)o.rotation.z=rz; if(rx)o.rotation.x=rx; g.add(o); return o; }
function cy(g,c,x,y,z,r,h,rx,rz){ var o=new T.Mesh(GC,typeof c==='object'?c:M(c)); o.position.set(x,y,z); o.scale.set(r,h,r); if(rx)o.rotation.x=rx; if(rz)o.rotation.z=rz; g.add(o); return o; }
function sp(g,c,x,y,z,a,b,d){ var o=new T.Mesh(GS,typeof c==='object'?c:M(c)); o.position.set(x,y,z); o.scale.set(a,b==null?a:b,d==null?a:d); g.add(o); return o; }
function cn(g,c,x,y,z,r,h,rx,rz){ var o=new T.Mesh(GK,typeof c==='object'?c:M(c)); o.position.set(x,y,z); o.scale.set(r,h,r); if(rx)o.rotation.x=rx; if(rz)o.rotation.z=rz; g.add(o); return o; }
function tr(g,c,x,y,z,r,rx,ry){ var o=new T.Mesh(GT,typeof c==='object'?c:M(c)); o.position.set(x,y,z); o.scale.set(r,r,r); o.rotation.set(rx||0,ry||0,0); g.add(o); return o; }
function labelTex(l1,l2,bg,fg,w,h){ var c=document.createElement('canvas'); c.width=w||512; c.height=h||160; var x=c.getContext('2d');
  x.fillStyle=bg; x.fillRect(0,0,c.width,c.height); x.strokeStyle='rgba(255,255,255,0.9)'; x.lineWidth=6; x.strokeRect(5,5,c.width-10,c.height-10);
  x.textAlign='center'; x.textBaseline='middle'; x.fillStyle=fg||'#fff'; x.font='900 '+Math.round(c.height*(l2?0.4:0.5))+'px '+FONT; x.fillText(l1,c.width/2,c.height*(l2?0.36:0.5),c.width-20);
  if(l2){ x.fillStyle='#ffe9a8'; x.font='700 '+Math.round(c.height*0.24)+'px '+FONT; x.fillText(l2,c.width/2,c.height*0.75,c.width-20); }
  var t=new T.CanvasTexture(c); if(T.sRGBEncoding) t.encoding=T.sRGBEncoding; return t; }
function plate(g,l1,l2,bg,w,h,x,y,z,ry){ var m=new T.Mesh(new T.PlaneGeometry(w,h),G3.curveMat(new T.MeshBasicMaterial({map:labelTex(l1,l2,bg,'#fff'),side:T.DoubleSide}))); m.position.set(x,y,z); m.rotation.y=ry||0; g.add(m); try{ (window.SIGN_REG=window.SIGN_REG||[]).push({m:m,g:g,w:w,h:h}); }catch(e){} return m; }   /* SIGN_REG: roadpolish 의 signfix 가 길·물·가림을 보고 자리·방향을 바로잡는다 */
function signPost(g,l1,l2,bg,x,z,y0){ var gy=y0!=null?y0:GHf(x,z); var sg=new T.Group(); sg.position.set(x,0,z); g.add(sg); bx(sg,0x7a5a38,-0.8,gy+0.8,0,0.1,1.6,0.1); bx(sg,0x7a5a38,0.8,gy+0.8,0,0.1,1.6,0.1); bx(sg,0x6a4a30,0,gy+1.3,0.03,1.9,0.86,0.06); var pm=plate(sg,l1,l2,bg,1.8,0.76,0,gy+1.3,-0.02,PI); try{ pm.userData.post=1; pm.userData.pg=sg; }catch(e){} return pm; }   /* 기둥+판을 한 그룹(sg)에 묶어 signfix 가 통째로 옮기고 돌릴 수 있게 한다 */
function padRing(g,x,z,col,y0){ var gy=y0!=null?y0:GHf(x,z); var d=new T.Mesh(new T.CylinderGeometry(2.0,2.0,0.06,24),EM(col,0.1) /* 밤에 등처럼 빛나지 않게 */); d.position.set(x,gy+0.05,z); g.add(d); var r=new T.Mesh(new T.TorusGeometry(2.0,0.05,5,28),M(0xffffff)); r.rotation.x=PI/2; r.position.set(x,gy+0.08,z); g.add(r); return d; }

/* ───────── 탈것 모델 ───────── */
function mkShip(){ var g=new T.Group(), hull=M(0x24396a), wh=M(0xf6f4ee), red=M(0xd9453a), gl=EM(0x9adcff,0.5);
  bx(g,hull,0,0.35,0,2.5,0.7,7.0); cn(g,hull,0,0.35,4.0,1.25,2.0,PI/2,0).scale.set(1.25,2.0,0.35); g.children[g.children.length-1].rotation.x=PI/2; g.children[g.children.length-1].position.z=4.0;
  bx(g,red,0,0.72,0,2.56,0.08,7.05); bx(g,wh,0,1.1,-0.4,2.3,0.7,5.4); bx(g,wh,0,1.1,3.4,1.6,0.7,1.6);
  bx(g,wh,0,1.8,-1.8,1.9,0.8,2.2); for(var i=-2;i<=2;i++){ bx(g,gl,i*0.36,1.85,-0.68,0.22,0.3,0.04); } [-1,1].forEach(function(s){ for(var k=0;k<5;k++) bx(g,gl,s*1.16,1.15,-2.5+k*1.15,0.04,0.28,0.4); });
  bx(g,wh,0,2.35,-1.8,2.0,0.1,2.3); cy(g,red,0,3.0,-2.4,0.38,1.1); cy(g,wh,0,3.1,-2.4,0.4,0.2); cy(g,0x2a2a32,0,3.62,-2.4,0.4,0.12);
  cy(g,0xdddddd,0,3.2,1.0,0.04,2.4); bx(g,red,0.3,4.2,1.0,0.6,0.35,0.03); [-1,1].forEach(function(s){ bx(g,0xdddddd,s*1.18,1.62,0.6,0.04,0.08,6.0); for(var k=0;k<9;k++) bx(g,0xdddddd,s*1.18,1.4,-2.4+k*0.7,0.03,0.4,0.03); });
  // 줄전구 + 간판
  for(var b=0;b<10;b++){ sp(g,EM([0xffd27a,0xff9ac8,0x9adcff,0xffffff][b%4],0.9),-1.16,1.78,-2.5+b*0.65,0.05); sp(g,EM([0xffd27a,0xff9ac8,0x9adcff,0xffffff][(b+1)%4],0.9),1.16,1.78,-2.5+b*0.65,0.05); }
  plate(g,'여수 낭만 크루즈','불꽃·낭만투어',  '#24396a',3.6,1.0,1.28,0.95,0.2,PI/2); plate(g,'여수 낭만 크루즈','불꽃·낭만투어','#24396a',3.6,1.0,-1.28,0.95,0.2,-PI/2);
  g.userData.seats=[[0.5,1.55,0.9],[-0.5,1.55,0.9],[0,1.65,1.9]]; return g; }
function mkYacht(c){ var g=new T.Group(); bx(g,0xf6f4ee,0,0.2,0,0.8,0.36,2.4); cn(g,0xf6f4ee,0,0.2,1.55,0.4,1.0,PI/2,0).scale.set(0.4,1.0,0.15); g.children[g.children.length-1].rotation.x=PI/2; bx(g,c,0,0.4,0,0.84,0.06,2.44);
  cy(g,0xcfcfcf,0,1.7,0.2,0.04,3.0); var s1=new T.BufferGeometry(); s1.setAttribute('position',new T.Float32BufferAttribute([0,3.0,0.2, 0,0.5,0.2, 0,0.5,-1.5],3)); s1.setIndex([0,1,2]); s1.computeVertexNormals();
  var sm=new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,roughness:0.8}); G3.curveMat(sm); g.add(new T.Mesh(s1,sm));
  var s2=new T.BufferGeometry(); s2.setAttribute('position',new T.Float32BufferAttribute([0,2.7,0.25, 0,0.55,0.25, 0,0.55,1.4],3)); s2.setIndex([0,1,2]); s2.computeVertexNormals(); var sm2=sm.clone(); sm2.color.setHex(c); G3.curveMat(sm2); g.add(new T.Mesh(s2,sm2)); return g; }
function mkJet(c){ var g=new T.Group(); bx(g,c,0,0.18,0,0.5,0.28,1.5); cn(g,c,0,0.18,0.95,0.25,0.6).rotation.x=PI/2; bx(g,0x2a2a32,0,0.38,-0.1,0.32,0.12,0.5); bx(g,0x2a2a32,0,0.5,0.3,0.4,0.05,0.05); sp(g,0xf5d2b4,0,0.72,-0.1,0.12); cy(g,0xe85d75,0,0.55,-0.1,0.16,0.3); return g; }
function mkSwan(c1,c2){ if(window.BOATMODEL&&BOATMODEL.swan) return BOATMODEL.swan(c1,c2); var g=new T.Group(); sp(g,0xffffff,0,0.3,0,0.55,0.32,0.9); sp(g,0xffffff,0,0.65,0.75,0.12,0.38,0.12).rotation.x=-0.3; sp(g,0xffffff,0,1.05,0.95,0.16,0.14,0.2); bx(g,0xf09040,0,1.02,1.15,0.1,0.05,0.14); sp(g,0x2a2a32,0.08,1.1,1.08,0.025); sp(g,0x2a2a32,-0.08,1.1,1.08,0.025); sp(g,0xffffff,0,0.46,-0.85,0.25,0.18,0.3);
  bx(g,c1,0.28,0.52,-0.1,0.4,0.06,0.4); bx(g,c2,-0.28,0.52,-0.1,0.4,0.06,0.4); bx(g,0xffffff,0,0.7,-0.34,1.0,0.08,0.05); g.userData.seats=[[0.28,0.62,-0.1],[-0.28,0.62,-0.1],[0,0.6,0.5]]; return g; }
function mkTrain(){ if(window.BOATMODEL&&BOATMODEL.train) return BOATMODEL.train(plate); var cars=[], k, g=new T.Group(); g.userData.cars=cars;
  function wheels(c){ [-0.4,0.4].forEach(function(x){ [-0.5,0.5].forEach(function(z){ cy(c,0x333,x*1.05,0.14,z,0.14,0.1,0,PI/2); }); }); }
  var loco=new T.Group(); bx(loco,0xd9453a,0,0.55,0,0.95,0.55,1.5); bx(loco,0xf6f4ee,0,0.97,-0.2,0.95,0.3,0.9); cy(loco,0x2a2a32,0,1.2,0.5,0.14,0.5); cy(loco,0xf0c040,0,1.5,0.5,0.19,0.08); sp(loco,0xffe9a8,0,0.62,0.78,0.12); wheels(loco); loco.userData.seats=[[0,0.9,-0.2]]; cars.push(loco);
  for(k=0;k<3;k++){ var c=new T.Group(); bx(c,0xf0c040,0,0.35,0,1.0,0.3,1.6); [-0.46,0.46].forEach(function(x){ [-0.7,0.7].forEach(function(z){ bx(c,0xb7905c,x,0.8,z,0.05,0.9,0.05); }); }); bx(c,0xe8453f,0,1.28,0,1.15,0.07,1.75);
    for(var s=0;s<8;s++){ sp(c,[0xe8453f,0xf4a8b8,0xff5a6a][s%3],-0.5+(s%4)*0.34,1.36,-0.65+((s/4)|0)*1.3,0.11,0.07,0.11); } bx(c,0xc08a50,0,0.58,-0.4,0.8,0.1,0.3); bx(c,0xc08a50,0,0.58,0.4,0.8,0.1,0.3); wheels(c); c.userData.seats=[[0.2,0.78,-0.4],[-0.2,0.78,-0.4],[0,0.76,0.45]]; cars.push(c); }
  plate(cars[1],'오동도 동백열차','CAMELLIA TRAIN','#c0392b',1.2,0.4,0,1.6,0,0); cars.forEach(function(c){ g.add(c); }); return g; }
function mkLuge(){ if(window.BOATMODEL&&BOATMODEL.luge) return BOATMODEL.luge(); var g=new T.Group(); bx(g,0xe8453f,0,0.28,0,1.1,0.22,1.3); bx(g,0xe8453f,0,0.52,-0.5,1.0,0.5,0.14); cn(g,0xe8453f,0,0.28,0.78,0.5,0.4,PI/2,0).scale.set(0.5,0.4,0.2); g.children[g.children.length-1].rotation.x=PI/2; bx(g,0x2a2a32,0,0.7,0.55,0.8,0.05,0.05);
  [-0.5,0.5].forEach(function(x){ [-0.45,0.55].forEach(function(z){ cy(g,0x222,x,0.14,z,0.14,0.12,0,PI/2); }); }); g.userData.seats=[[0.28,0.5,-0.15],[-0.28,0.5,-0.15],[0,0.5,0.45]]; return g; }

/* ═════════════ 탈것 정의(DEF) ═════════════ */
var DEF={}, VEH={}, stops=[], ROOT=null, clock=0, FW={N:240,p:[],k:0,t:0,mesh:null};

/* ① 여수 낭만 크루즈 — 동쪽 해안 선착장(이순신광장 앞)에서 오동도 쪽까지 왕복 */
var CR_PIER={x:52.4,z:232,len:6.4}, CR_SHIP={x:58.6,z:232};
var CR_PTS=[[CR_SHIP.x,232],[60,246],[60.5,262],[59,278],[57,292],[53,306],[51,320],[46,333]];
var CR_FW=mkPath(CR_PTS), CR_MSG=[[0.04,'🛳️ 낭만 크루즈 출항! 이순신광장과 낭만포차 거리가 멀어져요'],[0.16,'🌉 돌산대교를 지나가요. 밤엔 조명이 아름다워요'],[0.3,'🏝️ 장군도 옆을 지나요. 이순신 장군의 이야기가 얽힌 섬이에요'],[0.42,'🗼 하멜 등대가 보여요. 작은 빨간 등대예요'],[0.55,'🌺 오동도예요! 동백열차가 섬을 돌고 있어요'],[0.7,'🐬 돌고래 떼가 나타났어요!'],[0.86,'⚓ 부두로 돌아가요. 낭만포차에서 해물삼합 어때요?']];
DEF.cruise={id:'cruise',dur:78,ambient:true,period:150,label:'🛳️ 낭만 크루즈 타기 (왕복 약 80초)',end:{x:52.4,z:231.5},msgs:CR_MSG,
  pose:function(tt,age){ // tt: 0..period 전역 시계. 선착장 정박(0~10) → 출항 왕복(10~140) → 정박
    var P=CR_FW, run=120, s;
    if(tt<10) s=0; else if(tt<10+run){ var u=(tt-10)/run, tri=u<0.5?u*2:(1-u)*2; var e=tri*tri*(3-2*tri); s=P.tot*e; } else s=0;
    var q=atS(P,s), moving=s>0&&s<P.tot; var back=(tt>=10+run/2&&tt<10+run); var h=q.h+(back?PI:0); if(s<=0.01||!(tt>=10&&tt<10+run)) h=0;
    return {x:q.x,z:q.z,h:h,y:0.0+Math.sin(clock*1.4)*0.03,moving:moving,s:s}; },
  seats:'ship'};

/* ② 오동도 동백열차 — 섬 둘레 순환 */
var TR_C={x:36,z:322}, TR_R=5.3, TR_PTS=[]; (function(){ for(var i=0;i<28;i++){ var a=i/28*PI*2; TR_PTS.push([TR_C.x+Math.cos(a)*TR_R,TR_C.z+Math.sin(a)*TR_R*0.92]); } })();
var TR_FW=mkPath(TR_PTS,true), TR_SP=2.6, TR_STOP={x:38.6,z:316.6} /* 방파제(x 36) 끝을 막지 않게 옆으로 */;
DEF.train={id:'train',dur:TR_FW.tot/TR_SP+2,ambient:true,period:TR_FW.tot/TR_SP,label:'🚂 동백열차 타기 (섬 한 바퀴)',end:{x:35.8,z:316.1},
  msgs:[[0.1,'🌺 동백꽃이 활짝 피었어요! (동백열차는 오동도 방파제와 섬을 돈답니다)'],[0.4,'🌊 숲 사이로 바다가 반짝여요'],[0.7,'🗼 오동도 등대가 보여요'],[0.92,'🚉 동백열차가 정류장에 들어와요']],
  pose:function(tt){ var s=(tt*TR_SP)%TR_FW.tot; return {s:s,x:0,z:0,h:0,y:0}; }, seats:'train'};

/* ③ 산악 루지 — 산 정상 근처에서 비탈을 나선형 트랙으로 내려감 */
var LG={path:null,ready:false,top:{x:0,z:0},bot:{x:0,z:0}};
function lugeInit(){ var M=(window.WORLD_EXT&&window.WORLD_EXT.mountains)||[], H=null; for(var i=0;i<M.length;i++) if(M[i].x===-34&&M[i].z===215){ H=M[i]; break; } if(!H) return false;
  var pts=[], N=64; for(var k=0;k<=N;k++){ var u=k/N, a=PI+u*PI*2.4, f=0.36+0.54*u; pts.push([H.x+Math.cos(a)*f*H.rx,H.z+Math.sin(a)*f*H.rz]); }
  LG.path=mkPath(pts); LG.top={x:pts[0][0],z:pts[0][1]}; LG.bot={x:pts[N][0],z:pts[N][1]}; LG.ready=true; return true; }
DEF.luge={id:'luge',hide:true,dur:0,ambient:false,label:'🛷 산악 루지 타기 (정상 → 아래로!)',end:null,
  msgs:[[0.08,'🛷 출발! 핸들은 자동이에요, 꽉 잡아요!'],[0.4,'🌀 급커브 구간이에요!'],[0.75,'💨 속도가 붙었어요~!!'],[0.95,'🏁 곧 도착이에요']],
  pose:function(t){ var L=LG.path.tot, a=1.3, vmax=9, T1=vmax/a, s=t<T1?0.5*a*t*t:0.5*a*T1*T1+vmax*(t-T1); s=Math.min(s,L); var q=atS(LG.path,s), q2=atS(LG.path,s+1.2); var cur=wrap(q2.h-q.h);
    return {x:q.x,z:q.z,h:q.h,y:GHf(q.x,q.z)+0.1,roll:clamp(-cur*1.4,-0.35,0.35),s:s,moving:true}; }, seats:'luge'};

/* ④ 동탄 호수 백조 오리배 */
var PD={dock:{x:54.7,z:97.4}}; (function(){ var pts=[[54.7,99.5],[54.3,104]]; for(var i=0;i<=16;i++){ var a=i/16*PI; pts.push([54+4.4*Math.cos(a)*1.0+0.0,104+ 0]); } pts=[];
  // 호수 중심선 x(z)=54+1.8((z-128)/32)^2, 폭 ±3.2 를 시계방향으로 한 바퀴
  var zs=[], z; for(z=104;z<=152;z+=6) zs.push(z); var east=[], west=[]; zs.forEach(function(zz){ var cx=54+1.8*Math.pow((zz-128)/32,2); east.push([cx+3.4,zz]); west.push([cx-3.4,zz]); });
  /* 다리(z 100)와 달섬(z 125) 사이 트인 물에서 두 바퀴: 첫 바퀴는 물가를 따라, 둘째 바퀴는 안쪽으로. 예전 길은 부두·다리·관람 데크를 뚫고 지나갔다 */
  for(var k=0;k<=96;k++){ var f=k/96*4*PI, sh=f>2*PI?1-.42*Math.pow(Math.sin((f-2*PI)/2),2):1; pts.push([56+Math.sin(f)*3.55*sh,112.5-Math.cos(f)*9.6*sh]); } PD.pts=pts; })();
PD.path=mkPath(PD.pts); PD.speed=2.7;
/* 구경거리 오리배 셋은 달섬 북쪽 물에서 돈다 */ PD.amb=(function(){ var L=[]; for(var k=0;k<40;k++){ var f=k/40*2*PI; L.push([54.5+Math.sin(f)*5.1,141.5-Math.cos(f)*5.6]); } return mkPath(L,true); })();
DEF.swan={id:'swan',hide:true,dur:PD.path.tot/PD.speed+2,ambient:false,label:'🦢 백조 오리배 타기 (호수 한 바퀴)',end:{x:54.7,z:96.6},
  msgs:[[0.1,'🦢 페달을 밟아요! 호수가 반짝여요'],[0.4,'🌙 저 멀리 인공섬 "더 루나" 조형물이 보여요'],[0.7,'🦆 오리들이 같이 헤엄쳐요'],[0.93,'⚓ 선착장으로 돌아가요']],
  pose:function(t){ var s=Math.min(PD.path.tot,t*PD.speed), q=atS(PD.path,s), q2=atS(PD.path,s+0.8); return {x:q.x,z:q.z,h:smoothH(null,q.h,1),y:0.1+Math.sin(clock*2)*0.02,moving:true,s:s}; }, seats:'swan'};

/* ═════════════ 남은 시간 HUD (모든 탈것 공용) ═════════════ */
var HUD=window.RIDE_HUD=(function(){ var el=null, bar=null, tx=null, last=0;
  function mk(){ el=document.createElement('div'); el.id='rideHud'; el.style.cssText='position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:60;background:rgba(20,30,50,.78);color:#fff;border-radius:16px;padding:7px 16px 9px;font:700 14px '+FONT+';text-align:center;pointer-events:none;display:none;min-width:150px;box-shadow:0 2px 10px rgba(0,0,0,.3)';
    tx=document.createElement('div'); el.appendChild(tx); var tr0=document.createElement('div'); tr0.style.cssText='height:5px;border-radius:3px;background:rgba(255,255,255,.25);margin-top:5px;overflow:hidden'; bar=document.createElement('div'); bar.style.cssText='height:100%;width:0;background:#ffd24a;border-radius:3px'; tr0.appendChild(bar); el.appendChild(tr0); document.body.appendChild(el);
    setInterval(function(){ if(el&&el.style.display!=='none'&&performance.now()-last>500) el.style.display='none'; },250); }
  return {show:function(label,sec,frac){ if(!el){ if(!document.body) return; mk(); } last=performance.now(); sec=Math.max(0,Math.ceil(sec)); var m=Math.floor(sec/60), s=sec%60; tx.textContent=label+'  '+(m>0?m+'분 ':'')+(s<10&&m>0?'0':'')+s+'초'; bar.style.width=Math.round(clamp(frac,0,1)*100)+'%'; el.style.display='block'; }}; })();

/* ═════════════ RIDE 런타임 ═════════════ */
var RIDE=window.RIDE={riding:false,cur:null,t:0,vx:0,vz:0,stops:stops,_h:0}; RIDE.trainPath=TR_FW;
function vehPose(d,t){ return d.pose(t); }
function rideClock(d){ return d.ambient?clock%d.period:RIDE.t; }
/* 탈것을 먼저 이번 프레임 자리로 옮긴 다음 사람을 앉힌다(순서가 거꾸로면 사람이 늘 한 프레임 뒤에 앉아 손·엉덩이가 어긋난다) */
function moveTrain(ck){ var tv=VEH.train; if(!tv) return; var s0=(ck*TR_SP)%TR_FW.tot; tv.userData.cars.forEach(function(c,i){ var q=atS(TR_FW,s0-i*(window.BOATMODEL&&BOATMODEL.train?2.5:2.0)); c.position.set(q.x,GHf(q.x,q.z)+0.06,q.z); c.rotation.y=q.h; }); }
function moveVeh(d,ck){ var v=VEH[d.id], p; if(!v) return; if(d.id==='train') moveTrain(ck); else if(d.id==='cruise'){ p=d.pose(ck%d.period); v.position.set(p.x,p.y,p.z); } else if(!d.ambient){ p=RIDE.lastPose||d.pose(rideClock(d)); v.rotation.order='YXZ'; v.position.set(p.x,p.y,p.z); v.rotation.y=p.h; v.rotation.z=p.roll||0; v.rotation.x=p.pitch||0; } }
function placeSeats(d,P,M3,D3,pz){ var veh=VEH[d.id]; var carObj=null, seats;
  if(d.seats==='train'){ var cars=veh.userData.cars, car=cars[1]; carObj=car; seats=car.userData.seats; }
  else { carObj=veh; seats=veh.userData.seats; }
  carObj.updateMatrixWorld(true); var who=[P,M3,D3], v=new T.Vector3();
  for(var i=0;i<3;i++){ var s=seats[i]||seats[0]; v.set(s[0],s[1],s[2]); carObj.localToWorld(v); who[i].seat={x:v.x,y:v.y,z:v.z}; if(d.id!=='cruise'&&d.id!=='bigoCruise'){ var yh=Math.atan2(carObj.matrixWorld.elements[8],carObj.matrixWorld.elements[10]); if((d.id==='bike'||d.id==='luge'&&RIDEMODEL.DEF.luge)&&window.RIDEMODEL) who[i].seat=RIDEMODEL.seat(d.id,i,carObj.matrixWorld.elements[12],carObj.matrixWorld.elements[13],carObj.matrixWorld.elements[14],yh,0,carObj.userData.crank?carObj.userData.crank.rotation.x:0); else { who[i].seat.h=yh; if(s[3]) who[i].seat.s=s[3]; else if(d.id==='train'){ who[i].seat.s=i===2?.7:.72; who[i].seat.y-=.30; } } } who[i].px=v.x; who[i].pz=v.z; } }
RIDE.board=function(id,P,M3,D3){ if(RIDE.riding||window.rideOK&&!rideOK()) return; var d=DEF[id]; if(!d) return;
  if(id==='luge'){ if(!LG.ready&&!lugeInit()) return; d.dur=LG.path.tot/9+4; }
  if(d.prep&&d.prep()===false) return;
  if(d.start){ try{ d.start(); }catch(er){} } RIDE.cur=d; RIDE.riding=true; RIDE.t=0; RIDE.done={}; P.vx=P.vz=0; P.moving=M3.moving=D3.moving=false; RIDE._h=null;
  if(window.CAM_Y!=null) window.CAM_Y=0; VEH[id].visible=true; RIDE.update(0.0,true); var lp=RIDE.lastPose; if(lp&&!d.ambient){ VEH[id].rotation.order='YXZ'; VEH[id].position.set(lp.x,lp.y,lp.z); VEH[id].rotation.y=lp.h; } placeSeats(d,P,M3,D3);
  toast(d.msgs&&d.msgs[0]&&d.msgs[0][0]<0.06?d.msgs[0][1]:'🎟️ 출발합니다!'); };
RIDE.leave=function(P,M3,D3){ var d=RIDE.cur; if(d&&d.noExit){ toast(d.noExit); return; } RIDE.finish(P,M3,D3); };
RIDE.finish=function(P,M3,D3){ if(!RIDE.riding) return; var d=RIDE.cur; RIDE.riding=false; RIDE.cur=null; P.seat=M3.seat=D3.seat=null; window.CAM_Y=0; try{ if(d.done) d.done(); }catch(er){ console.warn(er); }
  var e=d.id==='luge'?{x:LG.bot.x,z:LG.bot.z-1.2}:(typeof d.end==='function'?d.end():d.end); P.px=e.x; P.pz=e.z; M3.px=e.x-.8; M3.pz=e.z-.3; D3.px=e.x+.7; D3.pz=e.z-.6; P.vx=P.vz=0; P.moving=M3.moving=D3.moving=false;
  try{ var q=COL.resolve(P.px,P.pz,0.3); P.px=q[0]; P.pz=q[1]; q=COL.resolve(M3.px,M3.pz,0.25); M3.px=q[0]; M3.pz=q[1]; q=COL.resolve(D3.px,D3.pz,0.2); D3.px=q[0]; D3.pz=q[1]; }catch(er){}
  if(d.hide) VEH[d.id].visible=false; else if(d.idle&&VEH[d.id]){ var iv=VEH[d.id]; iv.position.set(d.idle.x,d.idle.y||0,d.idle.z); iv.rotation.set(0,d.idle.h||0,0); } toast(d.id==='cruise'?'⚓ 하선했어요. 즐거운 바다 여행이었죠?':(d.id==='luge'?'🏁 도착! 한 번 더 탈까요?':'👋 즐거운 시간 보내셨나요?')); };
RIDE.drive=function(dt,joy,P,M3,D3){ if(!RIDE.riding) return; if(dt>0.1) dt=0.1; var d=RIDE.cur; RIDE.t+=dt; RIDE_HUD.show((d.id==='luge'?'🛷':d.id==='train'?'🚂':d.id==='swan'?'🦢':d.label&&/^\S{1,4}$/.test(d.label)?d.label:'🛳️')+' 남은 시간',d.dur-RIDE.t,RIDE.t/d.dur); RIDE.update(dt,false);
  moveVeh(d,clock+dt); placeSeats(d,P,M3,D3); var pose=RIDE.lastPose||{}; if(d.cam){ window.CAM_Y=Math.max(0,(pose.y||0)-GHf(pose.x,pose.z)); } P.vx=RIDE.vx; P.vz=RIDE.vz; P.moving=false; P.dir=RIDE.vx>0.3?-1:(RIDE.vx<-0.3?1:P.dir);
  var u=RIDE.t/d.dur; (d.msgs||[]).forEach(function(m,i){ if(!RIDE.done[i]&&u>=m[0]){ RIDE.done[i]=1; if(i>0||m[0]>=0.06) toast(m[1]); } });
  if(RIDE.t>=d.dur){ RIDE.finish(P,M3,D3); try{ setCarUI(); }catch(e){} } };
RIDE.def=function(id,def,veh){ def.id=id; DEF[id]=def; if(veh){ VEH[id]=veh; veh.rotation.order='YXZ'; if(def.idle){ veh.position.set(def.idle.x,def.idle.y||0,def.idle.z); veh.rotation.y=def.idle.h||0; } if(def.hide) veh.visible=false; } return def; };
RIDE.DEF=DEF; RIDE.VEH=VEH;
var _lx=0,_lz=0;
RIDE.update=function(dt,force){ /* 현재 탑승 중인 탈것 포즈(tt)를 계산해 vx/vz 갱신 */
  var d=RIDE.cur; if(!d) return; var tt=rideClock(d), p=d.pose(tt); if(!isFinite(p.x)||!isFinite(p.z)){ console.warn('[ride] bad pose',d.id); p={x:_lx,z:_lz,h:0,y:0}; RIDE.t=d.dur+1; } RIDE.lastPose=p; if(dt>0){ RIDE.vx=(p.x-_lx)/dt; RIDE.vz=(p.z-_lz)/dt; } _lx=p.x; _lz=p.z; };

/* ═════════════ 구성 ═════════════ */
function ensureLoco(){ }
G3.register('activities',{
  build:function(G){
    ROOT=new T.Group(); ROOT.name='activities'; G.scene.add(ROOT);
    // ── ① 크루즈 선착장 ──
    try{ var pg=new T.Group(); ROOT.add(pg); var P=CR_PIER; bx(pg,0x9c7a4e,P.x,0.16,P.z,P.len,0.18,3.2); for(var i=0;i<12;i++) bx(pg,0x7a5a38,P.x-P.len/2+0.3+i*0.55,0.27,P.z,0.05,0.02,3.2);
      for(i=0;i<5;i++){ [-1.5,1.5].forEach(function(s){ bx(pg,0x6a4a30,P.x-P.len/2+0.4+i*1.4,0.55,P.z+s,0.09,0.8,0.09); }); }
      bx(pg,0x6a4a30,P.x,0.9,P.z-1.5,P.len,0.07,0.07); bx(pg,0x6a4a30,P.x,0.9,P.z+1.5,P.len,0.07,0.07);
      COL.bridge(P.x,P.z,P.len/2+0.3,1.8); COL.bridge(CR_SHIP.x-1.4,P.z,1.6,1.6);
      bx(pg,0x9c7a4e,CR_SHIP.x-1.6,0.16,P.z,2.4,0.14,1.6); // 승선 발판
      signPost(pg,'여수 낭만 크루즈','밤엔 불꽃 크루즈 🎆','#24396a',P.x-3.8,P.z-2.4,0);
      sp(pg,0xe8453f,P.x+2.2,0.7,P.z+1.55,0.2); tr(pg,0xffffff,P.x+2.2,0.7,P.z+1.55,0.2,0,PI/2);
      stops.push({x:CR_SHIP.x-2.0,z:P.z,r:2.6,label:DEF.cruise.label,id:'cruise'}); padRing(pg,CR_SHIP.x-2.0,P.z,0x4aa8e8,0.2);
      var ship=mkShip(); ship.position.set(CR_SHIP.x,0,CR_SHIP.z); ROOT.add(ship); VEH.cruise=ship; }catch(e){ console.warn('[activities] cruise',e); }
    // ── ② 동백열차 ──
    try{ var tg=new T.Group(); ROOT.add(tg); var gh=GHf(TR_C.x,TR_C.z), ring=new T.Mesh(new T.RingGeometry(TR_R-0.75,TR_R+0.75,64),M(0x8a8f96)); ring.rotation.x=-PI/2; ring.scale.set(1,0.92,1); ring.position.set(TR_C.x,gh+0.05,TR_C.z); tg.add(ring);
      for(var a=0;a<64;a++){ var an=a/64*PI*2; bx(tg,0x6a4a30,TR_C.x+Math.cos(an)*TR_R,gh+0.08,TR_C.z+Math.sin(an)*TR_R*0.92,1.3,0.04,0.18,-an+PI/2); }
      for(a=0;a<22;a++){ var an2=a/22*PI*2+0.1, rr=TR_R+1.4+((a*7)%3)*0.2; if(Math.sin(an2)<0&&Math.abs(TR_C.x+Math.cos(an2)*rr-36)<1.5) continue; /* 방파제에서 섬으로 들어오는 길목은 비운다 */ sp(tg,0x3f8a4a,TR_C.x+Math.cos(an2)*rr,gh+0.25,TR_C.z+Math.sin(an2)*rr*0.92,0.45,0.32,0.45); sp(tg,[0xe8453f,0xff5a6a,0xf4a8b8][a%3],TR_C.x+Math.cos(an2)*rr,gh+0.5,TR_C.z+Math.sin(an2)*rr*0.92,0.14); }
      bx(tg,0xf3e7d6,TR_STOP.x,gh+0.5,TR_STOP.z-0.9,3.0,1.0,0.3); bx(tg,0xe8453f,TR_STOP.x,gh+1.1,TR_STOP.z-0.9,3.3,0.12,0.7); signPost(tg,'오동도 동백열차','CAMELLIA TRAIN','#c0392b',TR_STOP.x+1.95,TR_STOP.z+0.35,gh);
      stops.push({x:TR_STOP.x,z:TR_STOP.z-0.5,r:2.2,label:DEF.train.label,id:'train'}); padRing(tg,TR_STOP.x,TR_STOP.z-0.5,0xe8453f,gh);
      var tv=mkTrain(); ROOT.add(tv); VEH.train=tv; }catch(e){ console.warn('[activities] train',e); }
    // ── ③ 루지 ──
    try{ if(lugeInit()){ var lg=new T.Group(); ROOT.add(lg); var P2=LG.path, pos=[], idx=[], col=[], n=Math.ceil(P2.tot/0.8), c1=new T.Color(0xe8453f), c2=new T.Color(0xf6f4ee);
        for(var k=0;k<=n;k++){ var q=atS(P2,k/n*P2.tot), nx=Math.cos(q.h), nz=-Math.sin(q.h), hw=0.75; [-1,1].forEach(function(s){ var x=q.x+nx*hw*s, z=q.z+nz*hw*s; pos.push(x,GHf(x,z)+0.07,z); }); var cc=(k%2)?c1:c2; col.push(0.35,0.37,0.42,0.35,0.37,0.42); if(k<n){ idx.push(k*2,k*2+1,k*2+2,k*2+1,k*2+3,k*2+2); } }
        var lgeo=new T.BufferGeometry(); lgeo.setAttribute('position',new T.Float32BufferAttribute(pos,3)); lgeo.setAttribute('color',new T.Float32BufferAttribute(col,3)); lgeo.setIndex(idx); lgeo.computeVertexNormals(); var lm=G.mat(0xffffff,{roughness:0.95}); lm.vertexColors=true; lm.side=T.DoubleSide; var track=new T.Mesh(lgeo,lm); track.frustumCulled=false; lg.add(track);
        for(k=0;k<=n;k+=3){ var q3=atS(P2,k/n*P2.tot), nx3=Math.cos(q3.h), nz3=-Math.sin(q3.h); [-1,1].forEach(function(s){ var x=q3.x+nx3*0.95*s, z=q3.z+nz3*0.95*s; bx(lg,((k/3)%2)?0xe8453f:0xf6f4ee,x,GHf(x,z)+0.2,z,0.12,0.3,0.12); }); }
        var ty=GHf(LG.top.x,LG.top.z); bx(lg,0xf3e7d6,LG.top.x+2.2,ty+0.6,LG.top.z,0.3,1.2,2.0); bx(lg,0xe8453f,LG.top.x+2.2,ty+1.3,LG.top.z,0.9,0.12,2.6); signPost(lg,'산악 루지','LUGE · 정상 출발','#e8453f',LG.top.x-2.4,LG.top.z-0.5,ty); bx(lg,0xe8453f,LG.top.x,ty+1.8,LG.top.z+0.6,3.6,0.5,0.1);
        stops.push({x:LG.top.x,z:LG.top.z-0.4,r:2.4,label:DEF.luge.label,id:'luge'}); padRing(lg,LG.top.x,LG.top.z-0.4,0xe8453f,ty);
        var by=GHf(LG.bot.x,LG.bot.z); bx(lg,0x2a2a32,LG.bot.x,by+0.5,LG.bot.z,0.12,1.0,2.2); signPost(lg,'🏁 도착','FINISH','#2a2a32',LG.bot.x+2.2,LG.bot.z,by);
        var lv=mkLuge(); lv.visible=false; ROOT.add(lv); VEH.luge=lv; } }catch(e){ console.warn('[activities] luge',e); }
    // ── ④ 동탄 오리배 ──
    try{ var dg=new T.Group(); ROOT.add(dg); var dy=GHf(PD.dock.x,PD.dock.z); signPost(dg,'백조 오리배','SWAN BOAT · 호수 한 바퀴','#2a8aa0',PD.dock.x+2.6,PD.dock.z-0.6,dy);
      stops.push({x:PD.dock.x,z:PD.dock.z,r:2.2,label:DEF.swan.label,id:'swan'}); padRing(dg,PD.dock.x,PD.dock.z,0x7ac8e8,dy+0.1);
      var sw=mkSwan(0xf5a3c7,0x7ac8e8); sw.visible=false; ROOT.add(sw); VEH.swan=sw;
      // 정박 중인 오리배(보기용)
      var moor=mkSwan(0xffd27a,0xf5a3c7); moor.position.set(49.4,0.12,108.4); moor.rotation.y=.1; ROOT.add(moor);
      // 호수를 도는 오리배 3척
      window.__swanAmb=[]; for(var s=0;s<3;s++){ var as=mkSwan([0xf5a3c7,0xffd27a,0x7ac8e8][s],0xffffff); ROOT.add(as); window.__swanAmb.push({m:as,off:s*PD.amb.tot/3}); } }catch(e){ console.warn('[activities] swan',e); }
    // ── 구경거리: 요트·제트스키 ──
    window.__amb=[]; try{ [[0xe8453f,60.5,214,266],[0x3fa0e8,63.5,226,284]].forEach(function(o,i){ var y=mkYacht(o[0]); ROOT.add(y); window.__amb.push({m:y,t:'yacht',x:o[1],z0:o[2],z1:o[3],ph:i*2.4,sp:0.045+0.01*i}); });
      [[0xf0c040,56,200,250],[0x3fa0e8,66,236,300]].forEach(function(o,i){ var j=mkJet(o[0]); ROOT.add(j); window.__amb.push({m:j,t:'jet',x:o[1],z0:o[2],z1:o[3],ph:i*3.1,sp:0.14+0.03*i}); }); }catch(e){ console.warn('[activities] amb',e); }
    // ── 불꽃놀이 풀 ──
    FW.mesh=new T.InstancedMesh(new T.SphereGeometry(0.16,5,4),new T.MeshBasicMaterial({color:0xffffff,fog:false}),FW.N); G.curveMat(FW.mesh.material); FW.mesh.frustumCulled=false; var cc2=new T.Color(), pals=[0xff5a6a,0xffd24a,0x6ad8ff,0xb08aff,0x7aff9a];
    for(var f=0;f<FW.N;f++){ FW.mesh.setColorAt(f,cc2.setHex(pals[((f/24)|0)%5])); FW.p.push({x:0,y:-50,z:0,vx:0,vy:0,vz:0,life:0}); } ROOT.add(FW.mesh);
    // 지도/월드 노출
    window.WORLD_RESERVE=window.WORLD_RESERVE||[]; stops.forEach(function(s){ window.WORLD_RESERVE.push([s.x,s.z,3]); });
  },
  update:function(dt,G){
    if(!ROOT) return; dt=Math.min(dt||0.016,0.1); clock+=dt; var st=G.state(), Pl=st.P, night=G.night();
    // 크루즈
    var cd=DEF.cruise, cp=cd.pose(clock%cd.period); var sh=VEH.cruise; if(sh){ sh.position.set(cp.x,cp.y,cp.z); sh.rotation.y=smoothH(sh.rotation.y,cp.h,Math.min(1,dt*2)); }
    // 동백열차
    moveTrain(clock);
    // 루지/오리배(타고 있을 때)
    if(RIDE.riding&&RIDE.cur){ var d=RIDE.cur; if(!d.ambient) moveVeh(d,clock); }
    // 호수 오리배(보기)
    (window.__swanAmb||[]).forEach(function(a,i){ var s=((clock*PD.speed*0.5+a.off)%PD.amb.tot), q=atS(PD.amb,s); a.m.position.set(q.x+Math.sin(q.h+PI/2)*0,0.1+Math.sin(clock*2+i)*0.02,q.z); a.m.rotation.y=q.h; });
    // 요트·제트스키
    (window.__amb||[]).forEach(function(a,i){ var u=(clock*a.sp+a.ph); var tri=Math.abs(((u%2)+2)%2-1); var z=a.z0+(a.z1-a.z0)*tri, dir=(((u%2)+2)%2)<1?1:-1; var x=a.x+Math.sin(u*PI)*(a.t==='jet'?1.6:0.8);
      a.m.position.set(x,(a.t==='yacht'?0.05:0.0)+Math.sin(clock*(a.t==='jet'?7:1.7)+i)*(a.t==='jet'?0.05:0.04),z); a.m.rotation.y=dir>0?0:PI; a.m.rotation.z=a.t==='yacht'?Math.sin(clock*1.2+i)*0.08:0; });
    // 불꽃놀이: 야간 + 크루즈가 오동도 근처에 있을 때(또는 타고 있을 때), 근처 플레이어에게만
    var near=Math.hypot(Pl.px-52,Pl.pz-300)<80; FW.t+=dt;
    if(night>0.4&&near&&cp.s>CR_FW.tot*0.35&&cp.s<CR_FW.tot*0.98&&FW.t>1.1){ FW.t=0; var cx=cp.x-6+Math.random()*-1, cz=cp.z+(Math.random()-0.3)*14, cy2=11+Math.random()*5, base=FW.k; FW.k=(FW.k+24)%FW.N;
      for(var i2=0;i2<24;i2++){ var a1=Math.random()*PI*2, a2=Math.acos(Math.random()*2-1), sp0=3.2+Math.random()*1.4, p=FW.p[base+i2]; p.x=cx; p.y=cy2; p.z=cz; p.vx=Math.sin(a2)*Math.cos(a1)*sp0; p.vy=Math.cos(a2)*sp0; p.vz=Math.sin(a2)*Math.sin(a1)*sp0; p.life=1.6; } }
    var dm=new T.Object3D(); for(var f=0;f<FW.N;f++){ var q2=FW.p[f]; if(q2.life>0){ q2.life-=dt; q2.vy-=2.4*dt; q2.x+=q2.vx*dt; q2.y+=q2.vy*dt; q2.z+=q2.vz*dt; var s2=Math.max(0.001,Math.min(1,q2.life)); dm.position.set(q2.x,q2.y,q2.z); dm.scale.set(s2,s2,s2); } else { dm.position.set(0,-50,0); dm.scale.set(0.001,0.001,0.001); } dm.updateMatrix(); FW.mesh.setMatrixAt(f,dm.matrix); }
    FW.mesh.instanceMatrix.needsUpdate=true;
  }
});
window.T2=window.T2||{}; Object.assign(window.T2,{mkShip:mkShip,mkYacht:mkYacht,mkSwan:mkSwan,mkJet:mkJet,T:T,PI:PI,COL:COL,GH:GHf,toast:toast,clamp:clamp,wrap:wrap,FONT:FONT,M:M,EM:EM,bx:bx,cy:cy,sp:sp,cn:cn,tr:tr,labelTex:labelTex,plate:plate,signPost:signPost,padRing:padRing,mkPath:mkPath,atS:atS,smoothH:smoothH,clock:function(){return clock;},stops:stops});
})();
