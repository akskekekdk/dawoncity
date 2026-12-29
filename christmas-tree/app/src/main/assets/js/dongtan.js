/* dongtan.js — 동탄 호수공원 구역 (x 36..68, z 84..172)
 * 실제 동탄호수공원(화성시 동탄2신도시, 산척저수지·송방천 일대, 호수 약 18만㎡, 둘레 산책로 약 4.5km, 자전거도로,
 * 수변문화광장·인공섬·'더 루나' 조형물+루나쇼 분수, 현자의 정원·창포원·물놀이장/바닥분수, 특화벤치·포토스팟)를 미니어처로 옮겼다.
 * 노작공원/홍사용문학관의 정확한 배치는 자료를 못 찾아 합리적으로 추정(불확실).
 * 구성: ① 호수+육지(육지는 COL.bridge 타일, 기존 동쪽 바다 충돌을 덮어씀) ② 둘레 산책로·자전거길·가로등·벤치·나무·갈대
 *       ③ 인공섬(더 루나)·물빛광장 바닥분수·데크/정자/다리/선착장 ④ 11개 입장 가능 건물 + 하위 방 5개 ⑤ 산책/자전거/피크닉 사람들(인스턴스)
 */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL) return;
var X0=36, X1=68, Z0=84, Z1=172, LZ=128, LH=32;
var FONT='"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
window.WORLD_RESERVE=window.WORLD_RESERVE||[];

/* ───────── 호수 모양(초승달/콩 모양, 남북으로 긴 호수) ───────── */
function lu(z){ return (z-LZ)/LH; }
function lcx(u){ return 54+1.8*u*u; }
function lhw(u){ var a=Math.abs(u); if(a>=1) return 0; return 8.0*Math.pow(1-u*u,0.45)*(1+0.12*Math.sin(3.2*u)); }
function lakeD(x,z){ var u=lu(z); if(Math.abs(u)>=1) return 9; return Math.abs(x-lcx(u))-lhw(u); }   // 음수=물 속
/* 경계 다각형(남→북 왼쪽, 북→남 오른쪽) + 바깥 법선 */
var BN=[], NM=[];
(function(){ var M=56, L=[], Rr=[], j, u, z;
  for(j=0;j<=M;j++){ u=-1+2*j/M; z=LZ+LH*u; L.push([lcx(u)-lhw(u),z]); Rr.push([lcx(u)+lhw(u),z]); }
  for(j=0;j<=M;j++) BN.push(L[j]); for(j=M-1;j>=1;j--) BN.push(Rr[j]);
  var n=BN.length; for(j=0;j<n;j++){ var a=BN[(j+n-1)%n], b=BN[(j+1)%n], tx=b[0]-a[0], tz=b[1]-a[1], l=Math.hypot(tx,tz)||1; NM.push([-tz/l,tx/l]); } })();
function off(d){ return BN.map(function(p,i){ return [p[0]+NM[i][0]*d,p[1]+NM[i][1]*d]; }); }

/* ───────── 병합 빌더(정점색) ───────── */
var _m4=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_v=new T.Vector3(),_s=new T.Vector3(),_nm=new T.Matrix3(),_c=new T.Color(),_p=new T.Vector3();
var TPL={};
function tpl(name,mk){ if(TPL[name]) return TPL[name]; var g=mk(); var ix=g.index?Array.prototype.slice.call(g.index.array):null; var pa=g.attributes.position.array;
  if(!ix){ ix=[]; for(var q=0;q<pa.length/3;q++) ix.push(q); } return (TPL[name]={p:pa,n:g.attributes.normal.array,i:ix}); }
function flatTpl(tris,cen){ var p=[],n=[],k=0; tris.forEach(function(t){ var a=t[0],b=t[1],c=t[2],ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    var nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,L=Math.hypot(nx,ny,nz)||1; nx/=L;ny/=L;nz/=L;
    var mx=(a[0]+b[0]+c[0])/3-cen[0],my=(a[1]+b[1]+c[1])/3-cen[1],mz=(a[2]+b[2]+c[2])/3-cen[2]; if(nx*mx+ny*my+nz*mz<0){ var t2=b;b=c;c=t2;nx=-nx;ny=-ny;nz=-nz; }
    [a,b,c].forEach(function(v){ p.push(v[0],v[1],v[2]); n.push(nx,ny,nz); }); });
  var ix=[]; for(var i=0;i<p.length/3;i++) ix.push(i); return {p:p,n:n,i:ix}; }
function T_box(){ return tpl('box',function(){ return new T.BoxGeometry(1,1,1); }); }
function T_cyl(s){ return tpl('cyl'+s,function(){ return new T.CylinderGeometry(1,1,1,s||12); }); }
function T_sph(){ return tpl('sph',function(){ return new T.SphereGeometry(1,12,9); }); }
function T_cone(s){ return tpl('cone'+s,function(){ return new T.ConeGeometry(1,1,s||10); }); }
function T_gable(){ if(TPL.gable) return TPL.gable; var A=[-.5,-.5,-.5],B=[.5,-.5,-.5],C=[.5,-.5,.5],D=[-.5,-.5,.5],E=[-.5,.5,0],F=[.5,.5,0];
  return (TPL.gable=flatTpl([[A,B,F],[A,F,E],[D,C,F],[D,F,E],[A,D,E],[B,F,C],[A,B,C],[A,C,D]],[0,-.2,0])); }
function T_hip(){ if(TPL.hip) return TPL.hip; var A=[-.5,-.5,-.5],B=[.5,-.5,-.5],C=[.5,-.5,.5],D=[-.5,-.5,.5],R1=[-.22,.5,0],R2=[.22,.5,0];
  return (TPL.hip=flatTpl([[A,B,R2],[A,R2,R1],[D,C,R2],[D,R2,R1],[A,D,R1],[B,R2,C],[A,B,C],[A,C,D]],[0,-.2,0])); }
function MB(){ this.p=[];this.n=[];this.c=[];this.i=[];this.k=0; }
MB.prototype.put=function(t,hex,x,y,z,sx,sy,sz,rx,ry,rz){
  _e.set(rx||0,ry||0,rz||0,'YXZ'); _q.setFromEuler(_e); _m4.compose(_p.set(x,y,z),_q,_s.set(sx,sy,sz)); _nm.getNormalMatrix(_m4); _c.setHex(hex);
  var P=t.p,N=t.n,I=t.i,cnt=P.length/3,base=this.k;
  for(var i=0;i<cnt;i++){ _v.set(P[i*3],P[i*3+1],P[i*3+2]).applyMatrix4(_m4); this.p.push(_v.x,_v.y,_v.z);
    _v.set(N[i*3],N[i*3+1],N[i*3+2]).applyMatrix3(_nm).normalize(); this.n.push(_v.x,_v.y,_v.z); this.c.push(_c.r,_c.g,_c.b); }
  for(i=0;i<I.length;i++) this.i.push(base+I[i]); this.k+=cnt; return this; };
MB.prototype.b=function(x,yb,z,w,h,d,col,ry){ return this.put(T_box(),col,x,yb+h/2,z,w,h,d,0,ry||0,0); };
MB.prototype.c_=function(x,yb,z,r,h,col,seg){ return this.put(T_cyl(seg),col,x,yb+h/2,z,r,h,r,0,0,0); };
MB.prototype.s=function(x,yc,z,rx,ry,rz,col){ return this.put(T_sph(),col,x,yc,z,rx,ry,rz,0,0,0); };
MB.prototype.k_=function(x,yb,z,r,h,col,seg){ return this.put(T_cone(seg),col,x,yb+h/2,z,r,h,r,0,0,0); };
MB.prototype.gb=function(x,yb,z,w,h,d,col,ry){ return this.put(T_gable(),col,x,yb+h/2,z,w,h,d,0,ry||0,0); };
MB.prototype.hp=function(x,yb,z,w,h,d,col,ry){ return this.put(T_hip(),col,x,yb+h/2,z,w,h,d,0,ry||0,0); };
MB.prototype.tri=function(a,b,c,y,hex){ var ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-a[0],vz=c[1]-a[1]; if(uz*vx-ux*vz<0){ var t=b;b=c;c=t; } _c.setHex(hex); var base=this.k;
  [a,b,c].forEach(function(p){ this.p.push(p[0],y,p[1]); this.n.push(0,1,0); this.c.push(_c.r,_c.g,_c.b); },this); this.i.push(base,base+1,base+2); this.k+=3; };
MB.prototype.quad=function(a,b,c,d,y,hex){ this.tri(a,b,c,y,hex); this.tri(a,c,d,y,hex); };
MB.prototype.strip=function(A,Bp,y,hex,closed){ var n=A.length,m=closed?n:n-1; for(var i=0;i<m;i++){ var j=(i+1)%n; this.quad(A[i],A[j],Bp[j],Bp[i],y,typeof hex==='function'?hex(i):hex); } };
MB.prototype.mesh=function(mat){ if(!this.k) return null; var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3)); g.setIndex(this.i); var m=new T.Mesh(g,mat); m.frustumCulled=false; return m; };

/* ───────── 간판 텍스처 ───────── */
function rrect(x,a,b,w,h,r){ x.beginPath(); x.moveTo(a+r,b); x.arcTo(a+w,b,a+w,b+h,r); x.arcTo(a+w,b+h,a,b+h,r); x.arcTo(a,b+h,a,b,r); x.arcTo(a,b,a+w,b,r); x.closePath(); }
function signTex(l1,l2,bg,fg,fg2,w,h){ var c=document.createElement('canvas'); c.width=w||512; c.height=h||128; var x=c.getContext('2d'),W=c.width,H=c.height;
  x.fillStyle=bg; rrect(x,2,2,W-4,H-4,18); x.fill(); x.strokeStyle=fg2||fg; x.lineWidth=6; rrect(x,5,5,W-10,H-10,15); x.stroke();
  x.textAlign='center'; x.textBaseline='middle'; var f1=l2?H*.46:H*.56; x.font='900 '+f1+'px '+FONT; while(x.measureText(l1).width>W-40&&f1>14){ f1-=3; x.font='900 '+f1+'px '+FONT; }
  x.fillStyle=fg; x.fillText(l1,W/2,l2?H*.37:H*.52);
  if(l2){ var f2=H*.22; x.font='700 '+f2+'px '+FONT; while(x.measureText(l2).width>W-40&&f2>10){ f2-=2; x.font='700 '+f2+'px '+FONT; } x.fillStyle=fg2||fg; x.fillText(l2,W/2,H*.76); }
  var t=new T.CanvasTexture(c); if(T.sRGBEncoding) t.encoding=T.sRGBEncoding; return t; }

/* ───────── 건물 목록(전부 입장 가능; 문은 -z 쪽) ───────── */
var BL=[
 // 남쪽 광장
 {id:'dongtan_info',   name:'호수공원 안내센터',        x:63.2,z:87.6, hw:2.0,hd:1.5,h:3.0,wall:0xeaf4f2,roof:0x3a9a94,trim:0x2a7a74,st:'gable',s1:'호수공원 안내센터',s2:'DONGTAN LAKE PARK INFO',bg:'#1f6f6a',fg:'#fff',f2:'#bff5ee'},
 {id:'dongtan_waterctl',name:'물빛광장 분수 제어실',    x:47.6,z:87.6, hw:1.7,hd:1.4,h:2.9,wall:0xdbe8f4,roof:0x3a6ab0,trim:0x294f8a,st:'flat',s1:'물빛광장 분수 제어실',s2:'LUNA FOUNTAIN CONTROL',bg:'#173a7a',fg:'#fff',f2:'#9ad8ff'},
 {id:'dongtan_bike',   name:'호수공원 자전거 대여소',    x:39.4,z:87.6, hw:1.8,hd:1.5,h:2.8,wall:0xeaf6e2,roof:0x4aa04a,trim:0x2f7a2f,st:'gable',s1:'자전거 대여소',s2:'호수 한 바퀴 4.5km',bg:'#2f7a2f',fg:'#fff',f2:'#d8ffc8'},
 {id:'dongtan_duck',   name:'오리배 대여소',            x:57.2,z:87.4, hw:1.8,hd:1.5,h:2.8,wall:0xfff3c4,roof:0xf0b42a,trim:0xd08a10,st:'hip',  s1:'오리배 선착장',s2:'DUCK BOAT',bg:'#c98a10',fg:'#fff',f2:'#fff0b0'},
 // 서쪽 호안(호수가 보이는 쪽)
 {id:'dongtan_cafe',   name:'호수 전망 카페',           x:38.4,z:106,  hw:1.9,hd:2.2,h:5.2,wall:0xf6ece0,roof:0x8a5a3a,trim:0x6a4228,st:'flat',s1:'호수 전망 카페',s2:'LAKE VIEW CAFE · 2F TERRACE',bg:'#5a3a24',fg:'#ffe9c8',f2:'#ffd08a',fl:2},
 {id:'dongtan_bakery', name:'수변 베이커리 레스토랑',    x:38.4,z:122,  hw:1.9,hd:2.0,h:3.4,wall:0xfde4cc,roof:0xd8663a,trim:0xb04a28,st:'gable',s1:'수변 베이커리',s2:'LAKESIDE BAKERY & DINING',bg:'#a8401e',fg:'#fff',f2:'#ffe0b8'},
 {id:'dongtan_music',  name:'야외 음악당 · 연습실',      x:38.4,z:140,  hw:1.9,hd:2.2,h:3.6,wall:0xe6dcf2,roof:0x6a4aa8,trim:0x4a3080,st:'flat',s1:'호수 음악당',s2:'OPEN-AIR MUSIC HALL',bg:'#3a2470',fg:'#fff',f2:'#d8c0ff'},
 // 북쪽 광장
 {id:'dongtan_garden', name:'현자의 정원 온실',          x:43.2,z:168.4,hw:2.2,hd:1.7,h:3.0,wall:0xe4f6e8,roof:0x7ac890,trim:0x3f9a5a,st:'glass',s1:'현자의 정원 온실',s2:'SAGE GARDEN',bg:'#2f7a4a',fg:'#fff',f2:'#d0ffd8'},
 {id:'dongtan_nojak',  name:'노작 홍사용 문학관',         x:53.6,z:168.7,hw:3.3,hd:2.0,h:3.2,wall:0xf0e4cc,roof:0x4a4a54,trim:0x6a4a30,st:'hanok',s1:'노작 홍사용 문학관',s2:'NOJAK HONG SA-YONG LITERARY MUSEUM',bg:'#3a2a1a',fg:'#f6e6c0',f2:'#d8b878'},
 {id:'dongtan_kids',   name:'어린이 도서관 · 놀이관',    x:64.0,z:168.4,hw:2.1,hd:1.8,h:3.2,wall:0xfff0f4,roof:0xe86a9a,trim:0xc04a7a,st:'gable',s1:'어린이 도서관·놀이관',s2:'KIDS LIBRARY & PLAYROOM',bg:'#c0407a',fg:'#fff',f2:'#ffe0f0'}
];
if(window.LAYOUT) LAYOUT.remap(BL,{tag:'dongtan'});
BL.forEach(function(b){ window.WORLD_RESERVE.push([b.x,b.z,Math.max(b.hw,b.hd)+2]); });
window.WORLD_RESERVE.push([52,128,40]);

/* ───────── 사람(인스턴스) ───────── */
var PL={ list:[], parts:null };

var S0={ t:0, ext:null, lakeCh:null };
function nightA(){ try{ return window.G3.night(); }catch(e){ return 0; } }

var DT_DEF={
  build:function(G){
    var group=new T.Group(); group.name='dongtan'; S0.g=group; G.scene.add(group);
    var matS=G.mat(0xffffff,{roughness:.92}); matS.vertexColors=true;
    var matW=G.mat(0xffffff,{roughness:.25}); matW.vertexColors=true; matW.emissive=new T.Color(0xfff0b8); matW.emissiveIntensity=0; S0.matW=matW;
    var matL=G.mat(0xffffff,{roughness:.5}); matL.vertexColors=true; matL.emissive=new T.Color(0xffe6a0); matL.emissiveIntensity=0; S0.matL=matL;
    var matG=G.mat(0xffffff,{roughness:.8}); matG.vertexColors=true;
    var S=new MB(), W=new MB(), Ls=new MB(), Gd=new MB();      // 고체 / 창문 / 조명 / 지면(데칼)
    var YL=0.08;
    var DECKS=[[44,51.2,117.1,118.9],[44.5,51.2,127.1,128.9],[50.6,57.4,124.6,131.4],[50,60.8,99.1,100.9],[53.8,55.6,93.2,98.8],[47.4,51.4,116.4,119.6]];

    /* ── 육지: 사각형 − 호수 구멍 ── */
    (function(){ var sh=new T.Shape(); sh.moveTo(X0,-Z0); sh.lineTo(X1,-Z0); sh.lineTo(X1,-Z1); sh.lineTo(X0,-Z1); sh.closePath();
      var hole=new T.Path(), n=BN.length; for(var i=0;i<n;i++){ var q=BN[i]; if(i===0) hole.moveTo(q[0],-q[1]); else hole.lineTo(q[0],-q[1]); } hole.closePath(); sh.holes.push(hole);
      var g=new T.ShapeGeometry(sh); g.rotateX(-PI/2); var pa=g.attributes.position; var cs=[]; var c1=new T.Color(0x92d36e),c2=new T.Color(0x86c862),k=new T.Color();
      for(i=0;i<pa.count;i++){ pa.setY(i,YL); k.copy(c1).lerp(c2,(Math.sin(pa.getX(i)*.7)+Math.sin(pa.getZ(i)*.55))*.25+.5); cs.push(k.r,k.g,k.b); }
      g.setAttribute('color',new T.Float32BufferAttribute(cs,3)); var m=new T.Mesh(g,matG); m.frustumCulled=false; group.add(m); })();

    /* ── 호수 물(동심 윤곽선 → 가장자리 옅은색, 중앙 짙은색) + 반짝임 ── */
    (function(){ var M=new MB(), SC=[1.04,.82,.62,.42,.22,0], CO=[0x9fe6ea,0x86d8e6,0x6cc8e0,0x58b8d8,0x4aa8cc,0x409ac2], yw=0.06, mid=[];
      var half=BN.length; // 왼쪽/오른쪽 윤곽선(u 샘플)
      var Mu=56, rings=[];
      SC.forEach(function(s){ var Lp=[],Rp=[]; for(var j=0;j<=Mu;j++){ var u=-1+2*j/Mu, z=LZ+LH*u, c=lcx(u), h=lhw(u)*s+(s>1?0.15:0); Lp.push([c-h,z]); Rp.push([c+h,z]); } rings.push([Lp,Rp]); });
      for(var k=0;k<SC.length-1;k++){ for(var sd=0;sd<2;sd++){ var A=rings[k][sd],B=rings[k+1][sd]; for(var j=0;j<Mu;j++) M.quad(A[j],A[j+1],B[j+1],B[j],yw,CO[k]); } }
      var wm=G.mat(0xffffff,{roughness:.2,transparent:true,opacity:.92}); wm.vertexColors=true; var wmesh=M.mesh(wm); group.add(wmesh);
      // 반짝임(작은 흰 타원, 위치/크기 맥동)
      var N=70, gl=new T.InstancedMesh(new T.SphereGeometry(.5,6,4),G.mat(0xffffff,{transparent:true,opacity:.55}),N), d=new T.Object3D(); S0.glint={m:gl,n:N,d:[]};
      for(var i=0;i<N;i++){ var z=LZ+(Math.random()*2-1)*LH*.92, u=lu(z), x=lcx(u)+(Math.random()*2-1)*lhw(u)*.9; S0.glint.d.push({x:x,z:z,p:Math.random()*6.28,s:.6+Math.random()*1.2}); }
      gl.frustumCulled=false; group.add(gl); })();

    /* ── 호안: 모래 + 산책로(나무 데크색) + 자전거길 + 가로등/벤치 ── */
    (function(){ var n=BN.length, o0=off(-0.05), o1=off(1.3), p1=off(1.6), p2=off(3.0), b1=off(3.3), b2=off(4.7);
      Gd.strip(o0,o1,.088,0xf2e3a8,true); Gd.strip(p1,p2,.094,function(i){ return (i%2)?0xd9c49a:0xcfb88c; },true); Gd.strip(b1,b2,.098,0xe08a7a,true);
      // 자전거길 중앙 점선
      var bc=off(4.0); for(var i=0;i<n;i+=3){ var a=bc[i],b=bc[(i+1)%n]; var nx=NM[i][0]*.05,nz=NM[i][1]*.05; Gd.quad([a[0]-nx,a[1]-nz],[b[0]-nx,b[1]-nz],[b[0]+nx,b[1]+nz],[a[0]+nx,a[1]+nz],.102,0xfff2e0); }
      // 가로등 + 벤치(호수 쪽)
      var lampP=off(5.1), benchP=off(1.5), lamps=[];
      for(i=2;i<n;i+=5){ var q=lampP[i]; if(q[0]<X0+.6||q[0]>X1-.6||q[1]<Z0+.8||q[1]>Z1-.6) continue; if(blocked(q[0],q[1],1.2)) continue;
        S.c_(q[0],YL,q[1],.07,2.6,0x4a4f58,8); Ls.s(q[0],YL+2.75,q[1],.2,.2,.2,0xfff0b8); lamps.push(q); COL.circle(q[0],q[1],.15); }
      for(i=4;i<n;i+=9){ var bq=benchP[i], nn=NM[i]; if(blocked(bq[0],bq[1],1.4)) continue; var ang=Math.atan2(nn[0],nn[1]);
        S.put(T_box(),0x8a6a44,bq[0],YL+.28,bq[1],1.2,.08,.4,0,ang,0); S.put(T_box(),0x8a6a44,bq[0]+nn[0]*.18,YL+.5,bq[1]+nn[1]*.18,1.2,.4,.05,0,ang,0);
        S.put(T_box(),0x4a4f58,bq[0]+Math.cos(ang)*.5,YL+.14,bq[1]-Math.sin(ang)*.5,.06,.28,.34,0,ang,0); S.put(T_box(),0x4a4f58,bq[0]-Math.cos(ang)*.5,YL+.14,bq[1]+Math.sin(ang)*.5,.06,.28,.34,0,ang,0); COL.box(bq[0],bq[1],.4,.4); (window.BENCH=window.BENCH||[]).push({x:bq[0],z:bq[1],h:ang+Math.PI,y:YL+.32,abs:1,w:.6}); }
      // 갈대(호안 모래 가장자리, 인스턴스)
      var rp=off(.5), rc=[], d=new T.Object3D();
      for(i=0;i<n;i++){ for(var r=0;r<2;r++){ var q2=rp[i]; if(Math.random()<.55) continue; if(nearDeck(q2[0],q2[1])) continue; rc.push([q2[0]+(Math.random()-.5)*.8,q2[1]+(Math.random()-.5)*.8,.35+Math.random()*.4]); } }
      var reed=new T.InstancedMesh(new T.ConeGeometry(.06,1,5),G.mat(0x9a9a58),rc.length); rc.forEach(function(q,i){ d.position.set(q[0],YL+q[2]/2,q[1]); d.scale.set(1,q[2],1); d.rotation.set((Math.random()-.5)*.3,0,(Math.random()-.5)*.3); d.updateMatrix(); reed.setMatrixAt(i,d.matrix); });
      reed.frustumCulled=false; group.add(reed); S0.lamps=lamps; })();
    function nearDeck(x,z){ for(var i=0;i<DECKS.length;i++){ var d=DECKS[i]; if(x>d[0]-1&&x<d[1]+1&&z>d[2]-1&&z<d[3]+1) return true; } return false; }
    function blocked(x,z,m){ for(var i=0;i<BL.length;i++){ var b=BL[i]; if(Math.abs(x-b.x)<b.hw+m&&Math.abs(z-b.z)<b.hd+m+0.6) return true; } if(nearDeck(x,z)) return true;
      if(Math.hypot(x-54,z-89.5)<5) return true; return false; }

    /* ── 걸을 수 있는 육지: 호수를 뺀 나머지를 COL.bridge 타일로(기존 동쪽 바다 충돌 무효화) ── */
    (function(){ for(var za=Z0; za<Z1; za+=2){ var zb=za+2, ls=[za,(za+zb)/2,zb], mnL=99, mxR=-99, hasL=false;
        ls.forEach(function(z){ var u=lu(z); if(Math.abs(u)<1){ hasL=true; var c=lcx(u),h=lhw(u); if(c-h<mnL) mnL=c-h; if(c+h>mxR) mxR=c+h; } });
        var zc=(za+zb)/2;
        if(!hasL){ COL.bridge((X0+X1)/2,zc,(X1-X0)/2,1.02); }
        else { var wl=mnL-0.35, wr=mxR+0.35; if(wl>X0+.3) COL.bridge((X0+wl)/2,zc,(wl-X0)/2,1.02); if(X1>wr+.3) COL.bridge((wr+X1)/2,zc,(X1-wr)/2,1.02); } } })();

    /* ── 데크·다리·정자·인공섬·선착장 ── */
    DECKS.forEach(function(d){ COL.bridge((d[0]+d[1])/2,(d[2]+d[3])/2,(d[1]-d[0])/2,(d[3]-d[2])/2); });
    var WOOD=0xb88a5a, WOOD2=0x9a7048;
    function deck(x0,x1,z0,z1,h,gap){ /* gap=[x0,x1]: 난간을 트는 구간 */ S.b((x0+x1)/2,h||.1,(z0+z1)/2,x1-x0,.08,z1-z0,WOOD); for(var x=x0+.3;x<x1;x+=.6) S.b(x,(h||.1)+.08,(z0+z1)/2,.04,.012,z1-z0,WOOD2);
      for(var q=x0+.4;q<x1;q+=1.6){ S.c_(q,0.04,z0+.04,.05,(h||.1)+.1,0x6a4a30,6); S.c_(q,0.04,z1-.04,.05,(h||.1)+.1,0x6a4a30,6); }
      (gap?[[x0,gap[0]],[gap[1],x1]]:[[x0,x1]]).forEach(function(r){ S.b((r[0]+r[1])/2,(h||.1)+.6,z0+.04,r[1]-r[0],.05,.05,0xe8dcc4); S.b((r[0]+r[1])/2,(h||.1)+.6,z1-.04,r[1]-r[0],.05,.05,0xe8dcc4); if(gap) r.forEach(function(X){ S.b(X,(h||.1)+.3,z0+.04,.05,.6,.05,0xe8dcc4); S.b(X,(h||.1)+.3,z1-.04,.05,.6,.05,0xe8dcc4); }); }); }
    deck(44,51.2,117.1,118.9); deck(44.5,51.2,127.1,128.9,.1,[46.2,50.2]);
    // 호수 위 정자(전망 정자)
    (function(){ var cx=49.6,cz=118; S.c_(cx,.04,cz,1.9,.12,0xc9a572,16); for(var a=0;a<4;a++){ var an=a*PI/2+PI/4; S.c_(cx+Math.cos(an)*1.35,.1,cz+Math.sin(an)*1.35,.09,2.1,0x7a2a22,8); }
      S.hp(cx,2.15,cz,3.6,.95,3.6,0x4a4a54); S.k_(cx,3.05,cz,.2,.3,0xd8b040,6); S.b(cx,.45,cz-1.3,2.4,.05,.05,0x7a2a22); S.b(cx,.45,cz+1.3,2.4,.05,.05,0x7a2a22);
      S.c_(cx,.1,cz,.5,.5,0x8a6a44,10); S.c_(cx,.58,cz,.62,.05,0xe8dcc4,12); })();
    // 호수 위 다리(z=100, 난간 + 가운데 솟은 아치)
    (function(){ var x0=50,x1=60.8,z0=99.1,z1=100.9; S.b((x0+x1)/2,.12,(z0+z1)/2,x1-x0,.1,z1-z0,0xd8c8a8); S.b((x0+x1)/2,.22,(z0+z1)/2,3.4,.1,z1-z0,0xe0d2b4); S.b((x0+x1)/2,.3,(z0+z1)/2,1.6,.1,z1-z0,0xe8dcc0);
      for(var x=x0+.2;x<=x1;x+=1.0){ var hh=.5+Math.max(0,.4-Math.abs(x-(x0+x1)/2)*.07); S.b(x,.2,z0+.05,.06,hh,.06,0xf0e8d4); S.b(x,.2,z1-.05,.06,hh,.06,0xf0e8d4); }
      S.b((x0+x1)/2,.72,z0+.05,x1-x0,.06,.06,0xe84a6a); S.b((x0+x1)/2,.72,z1-.05,x1-x0,.06,.06,0xe84a6a);
      [x0+.5,x1-.5].forEach(function(x){ S.c_(x,.1,z0-.1,.12,1.8,0x8a6a44,8); S.c_(x,.1,z1+.1,.12,1.8,0x8a6a44,8); Ls.s(x,1.95,z0-.1,.17,.17,.17,0xffe0a0); Ls.s(x,1.95,z1+.1,.17,.17,.17,0xffe0a0); }); })();
    // 오리배 선착장 + 오리배 3척
    (function(){ deck(53.8,55.6,93.2,98.8,.1); function boat(x,z,col){ S.s(x,.28,z,.5,.28,.7,col); S.s(x,.55,z-.1,.3,.3,.3,col); S.s(x,.82,z-.15,.19,.19,.19,col); S.put(T_cone(6),0xf08a2a,x,.82,z-.4,.07,.12,.07,-PI/2,0,0); S.s(x-.1,.88,z-.3,.025,.025,.025,0x222222); S.s(x+.1,.88,z-.3,.025,.025,.025,0x222222); }
      boat(52.9,95.4,0xffe04a); boat(52.9,97.4,0xffffff); boat(57.2,97.6,0xff9ab8); })();
    // 인공섬 + '더 루나' 조형물
    (function(){ var cx=54,cz=128; S.c_(cx,.04,cz,3.6,.14,0xf2e3a8,24); S.c_(cx,.1,cz,3.25,.1,0x9ed67a,24);
      for(var i=0;i<14;i++){ var a=i/14*PI*2; S.s(cx+Math.cos(a)*3.0,.5,cz+Math.sin(a)*3.0,.35,.28,.35,0x7a7a82); }
      // 달 조형(링 + 구)
      S.c_(cx,.18,cz,.9,.6,0xdfe4ea,16); S.c_(cx,.78,cz,.6,.9,0xeef2f6,16);
      var moon=new T.Mesh(new T.SphereGeometry(1.25,24,18),G.mat(0xf4f8ff,{roughness:.4})); moon.material.emissive=new T.Color(0xaad4ff); moon.material.emissiveIntensity=.15; moon.position.set(cx,3.1,cz); group.add(moon); S0.moon=moon;
      var ring=new T.Mesh(new T.TorusGeometry(1.7,.07,8,40),G.mat(0xfff0c0)); ring.material.emissive=new T.Color(0xffe08a); ring.material.emissiveIntensity=.2; ring.position.set(cx,3.1,cz); ring.rotation.x=PI/2.4; group.add(ring); S0.ring=ring; COL.circle(cx,cz,1.0); })();

    /* ── 분수 제트(물빛광장 바닥분수 + 인공섬 둘레, 맥동) ── */
    (function(){ var J=[], i; for(i=0;i<30;i++){ var a=i/30*PI*2, r=(i%2)?1.5:2.4; J.push({x:54+Math.cos(a)*r,z:89.5+Math.sin(a)*r,h:.9,p:i*.5,w:3}); }
      J.push({x:54,z:89.5,h:2.2,p:0,w:2.2});
      for(i=0;i<16;i++){ var b=i/16*PI*2; J.push({x:54+Math.cos(b)*2.6,z:128+Math.sin(b)*2.6,h:2.4,p:i*.4,w:2.4}); }
      J.push({x:54,z:128,h:4.5,p:1,w:1.6});
      var jm=G.mat(0xdff4ff,{transparent:true,opacity:.62}); jm.emissive=new T.Color(0x9ad8ff); jm.emissiveIntensity=.15; var jets=new T.InstancedMesh(new T.CylinderGeometry(.05,.1,1,6),jm,J.length); jets.frustumCulled=false; group.add(jets); S0.jets={m:jets,J:J,mat:jm}; })();
    // 물빛광장 바닥(원형 광장 + 물 얕은 판)
    (function(){ S.c_(54,YL,89.5,3.5,.04,0xdcd6c8,28); S.c_(54,YL+.04,89.5,3.2,.02,0x9ad8ea,28);
      for(var i=0;i<8;i++){ var a=i/8*PI*2; S.s(54+Math.cos(a)*3.9,YL+.2,89.5+Math.sin(a)*3.9,.28,.2,.28,0x8a8a92); } })();

    /* ── 광장·잔디 포인트: 수변문화광장 포장, 야외무대, 피크닉 매트, 포토스팟 ── */
    (function(){ S.b(54,YL,89.5,18,.02,7.6,0xe8e2d4,0); // 남쪽 광장 포장
      // 야외 무대(음악당 앞 호안 잔디)
      var sx=40.6,sz=152.5; S.b(sx,YL,sz,2.6,.35,3.0,0x6a4aa8); S.b(sx,YL+.35,sz,2.6,.03,3.0,0xe0c060); S.b(sx-1.2,YL+.35,sz+1.4,.1,2.4,.1,0x3a3a44); S.b(sx+1.2,YL+.35,sz+1.4,.1,2.4,.1,0x3a3a44); S.b(sx,YL+2.7,sz+1.4,2.7,.14,.14,0x3a3a44);
      Ls.s(sx-.8,YL+2.55,sz+1.35,.12,.12,.12,0xff6ac8); Ls.s(sx,YL+2.55,sz+1.35,.12,.12,.12,0x6ac8ff); Ls.s(sx+.8,YL+2.55,sz+1.35,.12,.12,.12,0xffe06a); COL.box(sx,sz,1.2,1.4);
      // 피크닉 매트
      [[63.8,94.6,0xf08a8a],[65.6,97.4,0x8ac0f0],[62.4,98.2,0xf0d88a],[45.6,165.2,0xb8e090],[47.9,162.6,0xf0a8d0],[66,161,0xa8d0f0]].forEach(function(m){ S.b(m[0],YL,m[1],1.5,.02,1.2,m[2]); S.b(m[0]+.5,YL+.02,m[1]+.1,.3,.12,.3,0xffffff); S.c_(m[0]-.3,YL+.02,m[1]-.1,.12,.1,0xe04a4a,8); });
      // 포토스팟: 하트 조형 + 'DONGTAN' 큰 글자 블록(호수공원 포토존)
      S.b(65.6,YL,106,.2,.6,.2,0x8a6a44); [-.3,.3].forEach(function(o){ S.s(65.6+o,YL+1.1,106,.32,.32,.2,0xff5a8a); }); S.put(T_box(),0xff5a8a,65.6,YL+.78,106,.5,.5,.2,0,0,PI/4); COL.circle(65.6,106,.5);
      // 창포원(보라·노랑 붓꽃 군락) + 현자의 정원(원형 화단)
      for(var i=0;i<54;i++){ var fx=39+Math.random()*7, fz=156+Math.random()*7; if(lakeD(fx,fz)<5.5||blocked(fx,fz,0.5)) continue; S.c_(fx,YL,fz,.015,.35,0x4a9a4a,4); S.s(fx,YL+.38,fz,.07,.1,.07,(i%3)?0x8a5ad8:0xf0d040); }
      S.c_(47.5,YL,160,2.0,.18,0xcfc8b8,20); S.c_(47.5,YL+.18,160,1.7,.05,0x7ac07a,20); for(i=0;i<10;i++){ var a2=i/10*PI*2; S.s(47.5+Math.cos(a2)*1.1,YL+.4,160+Math.sin(a2)*1.1,.18,.18,.18,[0xf08aa8,0xf0d040,0xc080e0][i%3]); } S.c_(47.5,YL+.2,160,.28,.5,0xb8b0a0,10); COL.circle(47.5,160,2.0);
    })();

    /* ── 나무(버드나무·벚나무) ── */
    (function(){ var pts=[], tries=0, willow=[], cherry=[], _sd=0x5eed77; function SR(){ _sd=(_sd+0x6D2B79F5)|0; var t=Math.imul(_sd^(_sd>>>15),1|_sd); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }   // 시드 고정: 로드마다 건물 배치가 달라지지 않게
      function free(x,z){ if(x<X0+1||x>X1-.8||z<Z0+1||z>Z1-.8) return false; if(lakeD(x,z)<5.9) return false; if(blocked(x,z,1.6)) return false; for(var i=0;i<pts.length;i++){ if(Math.hypot(pts[i][0]-x,pts[i][1]-z)<5.5) return false; } return true; }
      // 호안 버드나무(모래 가장자리 바로 바깥)
      var wp=off(1.0); for(var i=0;i<wp.length;i+=16){ var q=wp[i]; if(q[0]<X0+1||q[0]>X1-.8||q[1]<Z0+1||q[1]>Z1-.8) continue; if(blocked(q[0],q[1],.6)||nearDeck(q[0],q[1])) continue; pts.push(q); willow.push(q); }
      while(cherry.length<14&&tries<2500){ tries++; var x=X0+SR()*(X1-X0), z=Z0+SR()*(Z1-Z0); if(!free(x,z)) continue; pts.push([x,z]); cherry.push([x,z]); }
      var all=willow.map(function(q){ return {q:q,w:1}; }).concat(cherry.map(function(q){ return {q:q,w:0}; })), n=all.length;
      var tr=new T.InstancedMesh(new T.CylinderGeometry(.12,.18,1,6),G.mat(0x8a5e3c),n), c1=new T.InstancedMesh(new T.SphereGeometry(1,10,8),G.mat(0xffffff),n), c2=new T.InstancedMesh(new T.SphereGeometry(1,10,8),G.mat(0xffffff),n), d=new T.Object3D(), col=new T.Color(), _mo=new Date().getMonth()+1, CP=_mo>=3&&_mo<=5?[0xf6bccd,0xf9cfdc,0xf4a8c0]:_mo>=6&&_mo<=8?[0x5c9c50,0x68a85a,0x74b464]:_mo>=9&&_mo<=11?[0xd08044,0xdc9450,0xc2643c]:[0x4f7a55,0x587f5c,0x618a64];   // 벚나무 색은 계절을 따른다
      all.forEach(function(o,i){ var x=o.q[0],z=o.q[1],s=.9+SR()*.5; d.rotation.set(0,0,0); d.scale.set(s,1.1*s,s); d.position.set(x,YL+.55*s,z); d.updateMatrix(); tr.setMatrixAt(i,d.matrix);
        if(o.w){ d.scale.set(1.5*s,1.0*s,1.5*s); d.position.set(x,YL+1.9*s,z); d.updateMatrix(); c1.setMatrixAt(i,d.matrix); c1.setColorAt(i,col.setHex(0x9ccf70)); d.scale.set(1.2*s,.8*s,1.2*s); d.position.set(x,YL+1.1*s,z); d.updateMatrix(); c2.setMatrixAt(i,d.matrix); c2.setColorAt(i,col.setHex(0xb4dc8a)); }
        else { d.scale.set(1.2*s,1.0*s,1.2*s); d.position.set(x,YL+2.0*s,z); d.updateMatrix(); c1.setMatrixAt(i,d.matrix); c1.setColorAt(i,col.setHex(CP[i%2])); d.scale.set(.85*s,.7*s,.85*s); d.position.set(x+.35*s,YL+2.5*s,z); d.updateMatrix(); c2.setMatrixAt(i,d.matrix); c2.setColorAt(i,col.setHex(CP[2])); }
        COL.circle(x,z,.3*s); });
      [tr,c1,c2].forEach(function(m){ m.frustumCulled=false; group.add(m); }); })();

    /* ── 건물 ── */
    BL.forEach(function(b){ building(b,S,W,Ls,G,group); Gd.b(b.x,.1,b.z-b.hd-.6,2.4,.02,1.3,0xf3e7d6); Gd.c_(b.x,.12,b.z-b.hd-.55,.5,.02,0xffe08a,16); });

    /* ── 병합 메시 부착 ── */
    var mS=S.mesh(matS), mW=W.mesh(matW), mL=Ls.mesh(matL), mG=Gd.mesh(matG); [mG,mS,mW,mL].forEach(function(m){ if(m) group.add(m); });

    /* ── 오리·백조(인스턴스) ── */
    (function(){ var g=new MB(); g.s(0,.1,0,.3,.17,.42,0xffffff); g.s(0,.34,-.3,.12,.15,.12,0xffffff); g.s(0,.3,-.43,.06,.04,.1,0xf08a2a); g.s(0,.2,.4,.1,.08,.14,0xffffff);
      var geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(g.p,3)); geo.setAttribute('normal',new T.Float32BufferAttribute(g.n,3)); geo.setAttribute('color',new T.Float32BufferAttribute(g.c,3)); geo.setIndex(g.i);
      var mt=G.mat(0xffffff); mt.vertexColors=true; var N=12, im=new T.InstancedMesh(geo,mt,N); S0.birds={m:im,n:N,d:[]}; var col=new T.Color();
      for(var i=0;i<N;i++){ var sw=i<4, u=(Math.random()*2-1)*.8; S0.birds.d.push({cz:LZ+u*LH*.9,r:.8+Math.random()*2.2,p:Math.random()*6.28,w:(.05+Math.random()*.08)*(Math.random()<.5?1:-1),s:sw?1.4:1,off:(Math.random()-.5)*5});
        im.setColorAt(i,col.setHex(sw?0xffffff:[0x9a7a4a,0x7a6a4a,0xb8a070,0x6a8a5a][i%4])); }
      im.frustumCulled=false; group.add(im); })();

    initPeople(G,group);

    // 건물 등록
    BL.forEach(function(b){ window.BLD_REG=window.BLD_REG||[]; window.BLD_REG.push({id:b.id,name:b.name,x:b.x,z:b.z,hw:b.hw,hd:b.hd,door:{x:b.x,z:b.z-b.hd-.55},theme:'landmark'}); });
  },
  update:function(dt,G){
    var g=S0.g; if(!g) return; var P=G.state().P; var dd=Math.hypot(P.px-52,P.pz-128); g.visible=dd<200||(window.NEARGRP&&NEARGRP(g,P.px,P.pz,170)); if(!g.visible) return;
    dt=Math.min(dt||.016,.05); S0.t+=dt; var t=S0.t, na=nightA();
    S0.matW.emissiveIntensity=na*.95; S0.matL.emissiveIntensity=.15+na*1.3;
    // 반짝임
    var gl=S0.glint, d=D0; for(var i=0;i<gl.n;i++){ var q=gl.d[i], s=Math.max(0,Math.sin(t*1.6+q.p))*q.s; d.position.set(q.x,.075,q.z); d.scale.set(s*.9,.02,s*.5); d.updateMatrix(); gl.m.setMatrixAt(i,d.matrix); } gl.m.instanceMatrix.needsUpdate=true;
    // 분수 제트 + 루나쇼(밤엔 색 순환)
    var J=S0.jets, show=.55+.45*Math.sin(t*.8); for(i=0;i<J.J.length;i++){ var j=J.J[i], h=j.h*(.45+.55*Math.abs(Math.sin(t*j.w*.5+j.p)))*(.7+.3*show); d.position.set(j.x,.08+h/2,j.z); d.scale.set(1,h,1); d.updateMatrix(); J.m.setMatrixAt(i,d.matrix); } J.m.instanceMatrix.needsUpdate=true;
    var hue=(t*.08)%1; J.mat.emissive.setHSL(hue,.8,.55); J.mat.emissiveIntensity=.15+na*1.1;
    if(S0.moon){ S0.moon.material.emissive.setHSL((hue+.5)%1,.7,.6); S0.moon.material.emissiveIntensity=.15+na*.95; S0.moon.position.y=3.1+Math.sin(t*.9)*.12; S0.ring.material.emissiveIntensity=.2+na*.9; S0.ring.rotation.z=t*.3; }
    // 오리/백조
    var B=S0.birds; for(i=0;i<B.n;i++){ var b=B.d[i]; b.p+=b.w*dt; if(b.p>1e3) b.p=0; var u=lu(b.cz), cx=lcx(u), hw=lhw(u)*.82; var x=cx+Math.sin(b.p)*Math.max(.6,hw)*.9, z=b.cz+Math.cos(b.p*.7)*3+b.off*.3, hd=Math.atan2(Math.cos(b.p)*b.w*Math.max(.6,hw)*.9,-Math.sin(b.p*.7)*.7*b.w*3);
      if(lakeD(x,z)>-1.2){ x=cx; } /* 부두·다리·섬 앞에서는 돌아선다 */ if(dry(x,z)&&b.x!=null&&!dry(b.x,b.z)){ if(!b.bk){ b.bk=1; b.w=-b.w; } b.p+=b.w*dt*2; x=b.x; z=b.z; hd=b.hd; } else if(dry(x,z)){ b.p+=.21; if((b.tr=(b.tr||0)+1)%40===0) b.cz=LZ+(Math.random()*2-1)*LH*.8; continue; } else { b.bk=0; b.hd=hd; } b.x=x; b.z=z; d.position.set(x,.075+Math.sin(t*2+i)*.01,z); d.rotation.set(0,hd+PI,0); d.scale.setScalar(b.s); d.updateMatrix(); B.m.setMatrixAt(i,d.matrix); d.rotation.set(0,0,0); } B.m.instanceMatrix.needsUpdate=true;
    updatePeople(dt,t,P);
  }
};
var D0=new T.Object3D();
function dry(x,z){ var C=window.COL; return !C.inWater(x,z)||!C.inWater(x+.7,z)||!C.inWater(x-.7,z)||!C.inWater(x,z+.7)||!C.inWater(x,z-.7); }

/* ═════════════ 건물 외관 ═════════════ */
function building(b,S,W,Ls,G,group){
  var YL=0.08, x=b.x, z=b.z, hw=b.hw, hd=b.hd, h=b.h, fz=z-hd, ry=YL+h, i, k;
  S.b(x,YL,z,hw*2+.25,.22,hd*2+.25,b.trim);
  if(b.st==='glass'){
    S.b(x,YL+.2,z,hw*2,.9,hd*2,0xcfe8d4);
    W.b(x,YL+1.1,z,hw*2-.1,h-1.1,hd*2-.1,0xcdeee0);
    for(i=-2;i<=2;i++){ S.b(x+i*hw*.5,YL+1.1,fz-.03,.07,h-1.1,.07,b.trim); S.b(x+i*hw*.5,YL+1.1,z+hd+.03,.07,h-1.1,.07,b.trim); }
    for(i=-1;i<=1;i+=2){ S.b(x+i*hw,YL+1.1,z,.07,h-1.1,hd*2+.05,b.trim); }
    S.b(x,YL+h-.04,z,hw*2+.1,.08,hd*2+.1,b.trim);
    S.gb(x,ry,z,hw*2+.5,1.1,hd*2+.5,0xbfe8d8);
    for(i=0;i<5;i++) S.s(x-hw*.7+i*hw*.35,YL+1.5,z+hd*.3,.22,.3,.22,[0xf08aa8,0xf0d040,0xc080e0,0xff7a5a,0xffffff][i]);
  } else {
    S.b(x,YL+.2,z,hw*2,h-.2,hd*2,b.wall);
    if(b.st==='gable') S.gb(x,ry,z,hw*2+.7,1.3,hd*2+.7,b.roof);
    else if(b.st==='hip') S.hp(x,ry,z,hw*2+.7,1.2,hd*2+.7,b.roof);
    else if(b.st==='hanok'){
      S.b(x,YL+.2,z,hw*2+.5,.35,hd*2+.5,0x9a948a);                       // 기단
      S.hp(x,ry+.35,z,hw*2+2.0,1.5,hd*2+1.8,b.roof);                       // 넓은 처마 팔작지붕
      for(i=0;i<4;i++){ var cx=x+(i%2?1:-1)*(hw+.95), cz=z+(i<2?-1:1)*(hd+.85); S.k_(cx,ry+.28,cz,.2,.4,0x3a3a44,5); }
      for(i=-3;i<=3;i++){ if(i===0) continue; S.c_(x+i*hw*.3,YL+.55,fz-.35,.09,h-.3,0x7a3a2a,8); }
      S.b(x,ry-.18,fz-.36,hw*2,.14,.14,0x7a3a2a);
      for(i=-2;i<=2;i++){ W.b(x+i*hw*.36,YL+1.5,fz-.02,.6,.9,.04,0xe6d2a0); S.b(x+i*hw*.36,YL+1.5,fz-.05,.64,.04,.04,0x7a3a2a); S.b(x+i*hw*.36,YL+1.5,fz-.05,.04,.94,.04,0x7a3a2a); }
      S.c_(x-hw-.6,YL+.1,fz-.9,.3,.9,0x9a948a,8); S.s(x-hw-.6,YL+1.05,fz-.9,.3,.28,.3,0x8a847a); // 비석/장독대 느낌
    } else {
      S.b(x,ry,z,hw*2+.4,.2,hd*2+.4,b.roof);
      S.b(x,ry+.2,fz-.2,hw*2+.4,.3,.08,b.trim); S.b(x,ry+.2,z+hd+.2,hw*2+.4,.3,.08,b.trim); S.b(x-hw-.2,ry+.2,z,.08,.3,hd*2+.4,b.trim); S.b(x+hw+.2,ry+.2,z,.08,.3,hd*2+.4,b.trim);
    }
  }
  /* 창문(앞/옆) */
  var rows=b.fl===2?[1.0,3.3]:[1.0];
  function winAt(wx,wz,side,yy){ if(side) { W.b(wx,YL+yy,wz,.06,.72,.62,0xcfe8ff); S.b(wx,YL+yy,wz,.04,.82,.72,0xffffff); } else { S.b(wx,YL+yy,wz,.72,.82,.04,0xffffff); W.b(wx,YL+yy,wz,.62,.72,.06,0xcfe8ff); } }
  if(b.st!=='glass'&&b.st!=='hanok'){
    var fx=hw>2.5?[-.78,-.42,.42,.78]:[-.6,.6];
    rows.forEach(function(yy){ fx.forEach(function(f){ winAt(x+f*hw,fz-.03,0,yy); winAt(x+f*hw,z+hd+.03,0,yy); }); [-.4,.4].forEach(function(f){ winAt(x-hw-.03,z+f*hd,1,yy); winAt(x+hw+.03,z+f*hd,1,yy); }); });
  }
  /* 문 + 차양 + 바닥 표식 */
  var dz=fz-.55;
  S.b(x,YL+.2,fz-.03,1.3,2.1,.05,b.trim); S.b(x,YL+.2,fz-.06,1.1,1.95,.05,0x6a4a30); S.s(x+.38,YL+1.2,fz-.1,.05,.05,.05,0xe0c060);
  W.b(x,YL+1.4,fz-.09,.7,.6,.03,0xcfe8ff);
  /* 낮은 건물은 차양이 간판 글자를 가려 달지 않는다 */ if(h>=3.1) S.put(T_box(),b.st==='hanok'?0x7a3a2a:b.roof,x,YL+2.35,fz-.5,1.9,.1,1.0,.28,0,0);
  COL.box(x,z,hw,hd);
  COL.door({id:b.id,room:b.id,x:x,z:dz,r:.55});
  b._dz=dz;
  /* 건물별 장식 */
  if(b.id==='dongtan_waterctl'){ S.c_(x+.5,ry+.2,z,.7,1.0,0x9ab4d0,12); S.c_(x+.5,ry+1.2,z,.78,.1,0x6a8ab0,12); S.k_(x+.5,ry+1.3,z,.8,.5,0x6a8ab0,12); S.b(x-.7,ry+.2,z,.5,.3,.5,0x8a8a92); }
  if(b.id==='dongtan_duck'){ S.s(x,ry+1.55,z,.55,.5,.6,0xffe04a); S.s(x,ry+2.1,z-.15,.32,.32,.32,0xffe04a); S.put(T_cone(6),0xf08a2a,x,ry+2.1,z-.5,.12,.22,.12,-PI/2,0,0); S.s(x-.12,ry+2.18,z-.38,.04,.04,.04,0x222222); S.s(x+.12,ry+2.18,z-.38,.04,.04,.04,0x222222); }
  if(b.id==='dongtan_bakery'){ S.b(x+hw-.5,ry+.4,z+.2,.5,1.4,.5,0xa8602e); S.c_(x+hw-.5,ry+1.8,z+.2,.3,.3,0x6a3a1c,8); }
  if(b.id==='dongtan_kids'){ [0xff5a7a,0x5ab0ff,0xffd84a,0x7ae07a].forEach(function(c,j){ Ls.s(x-1.5+j,ry+1.7+(j%2)*.3,fz-.1,.22,.28,.22,c); S.c_(x-1.5+j,ry+.2,fz-.1,.01,1.4+(j%2)*.3,0xcccccc,3); }); S.s(x+hw-.3,ry+.9,z,.5,.5,.5,0xffd84a); }
  if(b.id==='dongtan_music'){ for(i=0;i<3;i++) Ls.s(x-.9+i*.9,ry+.55,fz-.15,.12,.12,.12,[0xff6ac8,0x6ac8ff,0xffe06a][i]); S.b(x-hw+.3,YL+.2,fz-.35,.4,.8,.4,0x2a2a34); S.b(x+hw-.3,YL+.2,fz-.35,.4,.8,.4,0x2a2a34); }
  if(b.id==='dongtan_info'){ S.c_(x-hw-.35,YL,fz-.3,.04,3.4,0xdddddd,5); S.b(x-hw-.05,YL+3.0,fz-.3,.7,.42,.03,0x2f9a8a); }
  if(b.id==='dongtan_bike'){ for(i=0;i<3;i++){ S.put(new_ring(),0x3a3a44,x-hw+.1+i*.55,YL+.32,fz-.9,1,1,1,0,PI/2,0); S.put(new_ring(),0x3a3a44,x-hw+.1+i*.55,YL+.32,fz-1.6,1,1,1,0,PI/2,0); S.b(x-hw+.1+i*.55,YL+.5,fz-1.25,.04,.04,.7,[0xe84a4a,0x4a8ae8,0xf0c040][i]); } COL.box(x-hw+.6,fz-1.25,.8,.5); }
  if(b.id==='dongtan_cafe'){ // 2층 테라스: 난간 + 파라솔
    var ty=ry+.2; S.c_(x-.6,ty,z,.04,1.9,0xdddddd,5); S.k_(x-.6,ty+1.6,z,1.0,.4,0xf0a0a0,10); S.c_(x+.9,ty,z+.5,.3,.7,0xf0e6d0,10);
    S.c_(x+hw+.5,YL,fz+.6,.05,.4,0x8a6a44,6); }
  /* 간판 */
  var sw=Math.min(hw*2*.94,3.5), sh=sw/5, sy=YL+Math.min(h,3.2)-.38-(b.st==='hanok'?.0:0);
  var tex=signTex(b.s1,b.s2,b.bg,b.fg,b.f2,640,128);
  var mat=G.curveMat(new T.MeshStandardMaterial({map:tex,roughness:.8,side:T.DoubleSide})); mat.emissive=new T.Color(0xffffff); mat.emissiveMap=tex; mat.emissiveIntensity=.22;
  var sg=new T.Mesh(new T.PlaneGeometry(sw,sh),mat); sg.position.set(x,b.st==='hanok'?sy-.12:sy,fz-(b.st==='hanok'?.52:.1)); sg.rotation.y=PI; group.add(sg);
}
var _ring=null; function new_ring(){ if(_ring) return _ring; var g=new T.TorusGeometry(.3,.03,5,12); g.rotateY(PI/2); return (_ring=tpl('ring',function(){ return g; })); }

/* ═════════════ 사람(인스턴스) ═════════════ */
var PP=window.DT_PEOPLE={ N:0, E:[], bikes:[], path:{} };
function mkPath(d){ var P=off(d), n=P.length, cum=[0], i; for(i=0;i<n;i++){ var a=P[i], b=P[(i+1)%n]; cum.push(cum[i]+Math.hypot(b[0]-a[0],b[1]-a[1])); } return {P:P,cum:cum,L:cum[n],n:n}; }
function atPath(pa,s,out){ s=((s%pa.L)+pa.L)%pa.L; var lo=0,hi=pa.n; while(hi-lo>1){ var m=(lo+hi)>>1; if(pa.cum[m]<=s) lo=m; else hi=m; } var a=pa.P[lo], b=pa.P[(lo+1)%pa.n], f=(s-pa.cum[lo])/((pa.cum[lo+1]-pa.cum[lo])||1);
  out.x=a[0]+(b[0]-a[0])*f; out.z=a[1]+(b[1]-a[1])*f; out.tx=b[0]-a[0]; out.tz=b[1]-a[1]; return out; }
function initPeople(G,group){
  var SK=[0xf4d3b5,0xe8be98,0xd8a880,0xf8dcc4], HR=[0x2a1c14,0x4b3828,0x7a4a2a,0x1a1a22,0x8a6a4a,0xc8a060], TP=[0xe85a5a,0x5a9ae8,0xf0c040,0x6ac07a,0xf08ab0,0xa070d0,0xffffff,0xf09a4a,0x4ac0c0];
  PP.path={pro:mkPath(2.3),bike:mkPath(4.0)};
  var E=PP.E, rnd=Math.random;
  function person(k,o){ o.k=k; o.sk=SK[(rnd()*SK.length)|0]; o.hr=HR[(rnd()*HR.length)|0]; o.tp=TP[(rnd()*TP.length)|0]; o.bt=[0x3a4258,0x5a5a6a,0x2a2a38,0x6a7a9a,0x8a6a4a][(rnd()*5)|0]; o.ph=rnd()*6.28; o.x=o.x||0; o.z=o.z||0; o.h=0; E.push(o); return o; }
  var i, pl=PP.path.pro.L, bl=PP.path.bike.L;
  for(i=0;i<14;i++) person('walk',{path:'pro',s:rnd()*pl,v:(.7+rnd()*.5)*(i%3?1:-1),pair:0,lat:(rnd()-.5)*.8});
  for(i=0;i<4;i++){ var w0=person('walk',{path:'pro',s:rnd()*pl,v:.9,lat:-.3}); person('walk',{path:'pro',s:w0.s-.7,v:.9,lat:.3}); }
  for(i=0;i<4;i++) person('jog',{path:'pro',s:rnd()*pl,v:(2.0+rnd()*.5)*(i%2?1:-1),lat:(rnd()-.5)*.6});
  for(i=0;i<8;i++) person('bike',{path:'bike',s:rnd()*bl,v:(3.0+rnd()*1.6)*(i%2?1:-1),lat:(rnd()-.5)*.7});
  for(i=0;i<3;i++) person('kick',{path:'bike',s:rnd()*bl,v:(2.2+rnd()*.6)*(i%2?1:-1),lat:(rnd()-.5)*.6});
  [[63.8,94.6,.5],[63.2,95.1,-2.4],[65.6,97.4,1.0],[62.4,98.2,2.0],[45.6,165.2,.2],[46.3,164.7,-2.0],[47.9,162.6,1.5],[66,161,.8]].forEach(function(p){ person('sit',{x:p[0],z:p[1],hd:p[2]}); });
  [[65.6,104.6,PI],[66.5,104.2,PI]].forEach(function(p){ person('pose',{x:p[0],z:p[1],hd:p[2]}); });
  for(i=0;i<5;i++) person('kid',{cx:54,cz:89.5,r:2.6+i*.35,a:rnd()*6.28,v:(1.1+rnd()*.5)*(i%2?1:-1)});
  PP.N=E.length;
  var N=PP.N, geo, mats, d=new T.Object3D();
  function G_(g,fn){ fn(g); return g; }
  var gLeg=G_(new T.BoxGeometry(.09,.3,.09),function(g){ g.translate(0,-.15,0); }), gArm=G_(new T.BoxGeometry(.07,.26,.07),function(g){ g.translate(0,-.13,0); }),
      gTor=G_(new T.CylinderGeometry(.12,.14,.32,8),function(g){ g.translate(0,.16,0); }), gHd=new T.SphereGeometry(.14,9,7), gHr=G_(new T.SphereGeometry(.152,9,6,0,PI*2,0,PI*.55),function(g){ g.translate(0,.01,-.01); });
  var mk=function(g,n){ var m=new T.InstancedMesh(g,G.mat(0xffffff,{roughness:.85}),n); m.frustumCulled=false; group.add(m); return m; };
  PP.leg=mk(gLeg,N*2); PP.arm=mk(gArm,N*2); PP.tor=mk(gTor,N); PP.hd=mk(gHd,N); PP.hr=mk(gHr,N);
  var c=new T.Color();
  E.forEach(function(e,i){ PP.leg.setColorAt(i*2,c.setHex(e.bt)); PP.leg.setColorAt(i*2+1,c.setHex(e.bt)); PP.arm.setColorAt(i*2,c.setHex(e.k==='sit'?e.tp:e.sk)); PP.arm.setColorAt(i*2+1,c.setHex(e.k==='sit'?e.tp:e.sk));
    PP.tor.setColorAt(i,c.setHex(e.tp)); PP.hd.setColorAt(i,c.setHex(e.sk)); PP.hr.setColorAt(i,c.setHex(e.hr)); });
  [PP.leg,PP.arm,PP.tor,PP.hd,PP.hr].forEach(function(m){ m.instanceColor.needsUpdate=true; });
  // 자전거(바퀴 2 + 몸체) · 킥보드
  var nb=E.filter(function(e){ return e.k==='bike'; }).length, nk=E.filter(function(e){ return e.k==='kick'; }).length;
  PP.wheel=mk(new T.TorusGeometry(.22,.02,6,18).rotateY(PI/2),nb*2); PP.bk=!!(window.RIDEMODEL&&RIDEMODEL.lite); PP.frame=mk(PP.bk?RIDEMODEL.lite(0xffffff):new T.BoxGeometry(.05,.05,.9),nb+nk); if(PP.bk) PP.frame.material.vertexColors=true; PP.board=mk(new T.BoxGeometry(.18,.04,.7),nk); if(PP.bk){ var pg=[new T.CylinderGeometry(.018,.018,.72,6),new T.BoxGeometry(.36,.025,.025)]; pg[1].translate(0,.36,0); PP.post=mk(pg[0],nk); PP.post.material.color.set(0x2c2e33); PP.bar=mk(pg[1],nk); PP.bar.material.color.set(0x2c2e33); }
  var bi=0, ki=0; E.forEach(function(e){ if(e.k==='bike'){ e.bi=bi; PP.frame.setColorAt(bi,c.setHex([0xe84a4a,0x4a8ae8,0xf0c040,0x6ac07a][bi%4])); bi++; } else if(e.k==='kick'){ e.ki=ki; e.bi=nb+ki; PP.frame.setColorAt(e.bi,c.setHex(0x4a4a58)); PP.board.setColorAt(ki,c.setHex([0xff6a8a,0x6ac8ff,0xffd84a][ki%3])); ki++; } });
  PP.frame.instanceColor.needsUpdate=true; PP.board.instanceColor.needsUpdate=true;
  PP.d=d; PP.nb=nb; PP.Mr=new T.Matrix4(); PP.Ml=new T.Matrix4(); PP.Mw=new T.Matrix4(); PP.q=new T.Quaternion(); PP.e=new T.Euler(); PP.v=new T.Vector3(); PP.o={x:0,z:0,tx:0,tz:0};
  PP.t=0; updatePeople(0,0,{px:0,pz:0},true);
}
function lp(m,idx,x,y,z,rx){ var PQ=PP; PQ.e.set(rx||0,0,0); PQ.q.setFromEuler(PQ.e); PQ.Ml.compose(PQ.v.set(x,y,z),PQ.q,PQ.s1||(PQ.s1=new T.Vector3(1,1,1))); PQ.Mw.multiplyMatrices(PQ.Mr,PQ.Ml); m.setMatrixAt(idx,PQ.Mw); }
function updatePeople(dt,t,P,force){
  if(!PP.N) return; var near=Math.hypot(P.px-54,P.pz-128)<75; if(!near&&!force){ return; }
  PP.t+=dt; var E=PP.E, o=PP.o, i, e, x, z, hd, y, sw, A, sit, stand;
  var D=COL.dyn;
  for(i=0;i<E.length;i++){ e=E[i]; y=0; sw=0; sit=false; var armF=0, armZ=0, legF=0, lean=0;
    if(e.k==='walk'||e.k==='jog'||e.k==='bike'||e.k==='kick'){
      var hv=e.hold>0; if(hv) e.hold-=dt; /* 말을 걸면 잠깐 멈춘다 */ if(!hv) e.s+=e.v*dt; var pa=PP.path[e.path]; atPath(pa,e.s,o); var l=Math.hypot(o.tx,o.tz)||1, nx=-o.tz/l, nz=o.tx/l; x=o.x+nx*e.lat; z=o.z+nz*e.lat; hd=Math.atan2(o.tx*(e.v<0?-1:1),o.tz*(e.v<0?-1:1));
      var sp=hv?0:Math.abs(e.v); e.ph+=dt*sp*(e.k==='jog'?3.6:e.k==='walk'?5.5:0); sw=hv?0:Math.sin(e.ph)*(e.k==='jog'?.9:.6);
      if(e.k==='walk'){ armF=-sw*.8; legF=sw; } else if(e.k==='jog'){ armF=-sw*1.1-.6; legF=sw; lean=.15; y=Math.abs(sw)*.05; }
      else if(e.k==='bike'){ y=PP.bk?.10:.28; e.ph+=dt*sp*2.2; legF=Math.sin(e.ph)*.55-.9; armF=-1.15; lean=.12; } else { legF=0; armF=-1.0; y=.1; }
    } else if(e.k==='kid'){ if(e.hold>0) e.hold-=dt; else e.a+=e.v*dt/e.r; x=e.cx+Math.cos(e.a)*e.r; z=e.cz+Math.sin(e.a)*e.r; hd=Math.atan2(-Math.sin(e.a)*Math.sign(e.v),Math.cos(e.a)*Math.sign(e.v)); e.ph+=dt*8; sw=Math.sin(e.ph)*.9; legF=sw; armF=-sw; y=Math.abs(sw)*.06; }
    else { x=e.x; z=e.z; hd=e.hd; if(e.k==='sit'){ sit=true; y=-.16; legF=-1.45; armF=-.5+Math.sin(PP.t*.8+e.ph)*.15; } else { armF=-2.6+Math.sin(PP.t*2+e.ph)*.2; } }
    e.x=x; e.z=z; var ty=y+.34;
    PP.e.set(0,hd,0); PP.q.setFromEuler(PP.e); PP.Mr.compose(PP.v.set(x,e.hidden?-300:.1,z),PP.q,PP.s1||(PP.s1=new T.Vector3(1,1,1)));
    lp(PP.leg,i*2,-.07,ty,0,legF); lp(PP.leg,i*2+1,.07,ty,0,sit?-1.45:-legF);
    lp(PP.tor,i,0,ty,0,lean); lp(PP.hd,i,0,ty+.5,lean*.2,0); lp(PP.hr,i,0,ty+.5,lean*.2,0);
    lp(PP.arm,i*2,-.17,ty+.27,0,armF); lp(PP.arm,i*2+1,.17,ty+.27,0,e.k==='pose'?armF:(sit?armF:-armF));
    if(e.k==='bike'){ PP.e.set(0,hd,0); PP.q.setFromEuler(PP.e); PP.Mr.compose(PP.v.set(x,e.hidden?-300:.1,z),PP.q,PP.s1); var bi=e.bi;
      if(PP.bk){ lp(PP.wheel,bi*2,0,-50,0,0); lp(PP.wheel,bi*2+1,0,-50,0,0); lp(PP.frame,bi,0,0,.12,0); } else { lp(PP.wheel,bi*2,0,.3,.45,0); lp(PP.wheel,bi*2+1,0,.3,-.45,0); lp(PP.frame,bi,0,.45,0,0); } }
    if(e.k==='kick'){ lp(PP.board,e.ki,0,.07,0,0); if(PP.bk){ lp(PP.frame,e.bi,0,-50,0,0); lp(PP.post,e.ki,0,.42,.3,-.18); lp(PP.bar,e.ki,0,.42,.3,-.18); PP.post.instanceMatrix.needsUpdate=PP.bar.instanceMatrix.needsUpdate=true; } else lp(PP.frame,e.bi,0,.4,.3,-.25); }
  }
  [PP.leg,PP.arm,PP.tor,PP.hd,PP.hr,PP.wheel,PP.frame,PP.board].forEach(function(m){ m.instanceMatrix.needsUpdate=true; });
  // 플레이어와의 충돌체(움직이는 사람만, 가까운 것)
  for(i=0;i<E.length;i++){ e=E[i]; if(e.k==='sit'||e.k==='pose'||e.k==='bike'||e.k==='kick') continue; if(Math.abs(e.x-P.px)<6&&Math.abs(e.z-P.pz)<6) D.push({x:e.x,z:e.z,r:.27}); }
}

/* ═════════════ 내부(방) ═════════════ */
var R=window.ROOM_BUILDERS=window.ROOM_BUILDERS||{};
window.ROOM_PORTALS=window.ROOM_PORTALS||{}; window.ROOM_META=window.ROOM_META||{}; window.STORIES=window.STORIES||{};
function cboard(g,X,w,h,draw,x,y,z,ry,glow){
  var t=X.cv(Math.round(w*200),Math.round(h*200),draw);
  var m=window.G3.curveMat(new T.MeshStandardMaterial({map:t,roughness:.85,side:T.DoubleSide})); if(glow){ m.emissive=new T.Color(0xffffff); m.emissiveMap=t; m.emissiveIntensity=glow; }
  var me=new T.Mesh(new T.PlaneGeometry(w,h),m); me.position.set(x,y,z); me.rotation.y=ry; g.add(me); return me; }
function exitMark(g,X){ var d=X.M(X.CYLG(.4,.4,.03,20),X.EMI(0xffe08a,0xffd060,.7),g,0,.02,-.05); d.scale.set(1.2,1,1.2); var f=X.tag('▼ 아래로 나가기',null,'#9ae0ff'); f.position.set(0,.55,-.05); f.scale.set(.95,.27,1); g.add(f); }
function bikeProp(X,p,x,z,ry,col){ var u=X.grp(p,x,0,z,ry); [-.4,.4].forEach(function(o){ var w=X.M(X.TORG(.3,.03,PI*2),X.MAT(0x2a2a30),u,0,.32,o); w.rotation.y=PI/2; });
  X.bx(u,.04,.04,.8,col,0,.5,0); X.bx(u,.04,.3,.04,col,0,.66,-.2); X.bx(u,.14,.03,.2,0x2a2a30,0,.82,-.22); X.bx(u,.3,.03,.03,0x2a2a30,0,.84,.38); return u; }
function mkRoom(id,sp){
  var fn=function(G3b,Kit){
    var X=window.XKIT; X.init(G3b); var g=new T.Group(), pulse=[], A=[], upd=[];
    g.add(Kit.shell(sp.f,sp.w,{side:sp.w,base:sp.b,rug:sp.r}));
    X.light(g,sp.L,.95,0,2.5,1.6,10);
    [-1.2,1.2].forEach(function(x){ X.eb(g,1.1,.04,.22,0xffffff,x,2.78,1.2,1); });
    X.board(g,3.3,.62,[[sp.t,.5,'#fff','900'],[sp.s,.3,sp.tc,'700']],{bg:sp.tb,bd:sp.tc},0,2.52,3.56,PI);
    (sp.p||[]).forEach(function(q){ X.PR[q[0]](g,q[1],q[2],q[3]||0,q[4]); });
    (sp.st||[]).forEach(function(s){ X.stairs(g,s[0],s[1],s[2],s[3],pulse); });
    (sp.dr||[]).forEach(function(s){ X.door(g,s[0],s[1],s[2],s[3],pulse); });
    if(sp.ex) sp.ex(g,X,upd,pulse);
    exitMark(g,X);
    (sp.n||[]).forEach(function(n,i){ var o=Object.assign({},X.PRE[n[1]],n[2]||{}); A.push({g:X.person(o),label:n[0],sub:n[3],lines:n[4],sp:.34,x:n[5]!=null?n[5]:-.6+i*.8,z:n[6]!=null?n[6]:1.2,col:n[7]||sp.tc}); });
    var crowd=A.length?X.crowd(g,A,sp.B||{x0:-1.1,x1:1.1,z0:.5,z1:1.9}):null, pf=X.pulser(pulse);
    g.userData.update=function(dt){ dt=dt||.016; if(crowd) crowd(dt); pf(dt); for(var i=0;i<upd.length;i++) upd[i](dt); };
    return g; };
  fn._xw=1; R[id]=fn; }
function story(id,t,s){ window.STORIES[id]={t:t,s:s}; }
function portals(id,list){ window.ROOM_PORTALS[id]=list; }
function meta(id,parent,backAt){ window.ROOM_META[id]={parent:parent,spawn:[0,.9],backAt:backAt}; }
function stairP(x,z0,to,label){ return {x:x,z:z0-.38,r:.42,to:to,label:label}; }

/* 1) 안내센터 */
mkRoom('dongtan_info',{f:0xd9e4e0,w:0xf2fbf8,b:0x2a7a74,r:0x7ac8c0,L:0xf4fffb,t:'호수공원 안내센터',s:'DONGTAN LAKE PARK INFO',tb:'#1f5f5a',tc:'#bff5ee',
  p:[['bookshelf',-1.9,3.3,0],['counter',1.9,3.05,0,0x6aa8a0],['plant',-2.35,2.2,0,0x5aa070],['plant',2.35,.6,0,0x5aa070],['sofa',2.3,1.7,PI/2,0x4a9a94],['tv',-2.3,1.5,-PI/2,0x7affc8]],
  ex:function(g,X){ cboard(g,X,2.3,1.25,function(c,W,H){ c.fillStyle='#bfe8c0'; c.fillRect(0,0,W,H); c.fillStyle='#fff'; c.fillRect(8,8,W-16,H-16); c.fillStyle='#a8dc9a'; c.fillRect(14,14,W-28,H-28);
      c.fillStyle='#7fcfe6'; c.beginPath(); c.ellipse(W*.5,H*.52,W*.12,H*.36,0,0,6.3); c.fill(); c.strokeStyle='#e0a070'; c.lineWidth=7; c.beginPath(); c.ellipse(W*.5,H*.52,W*.19,H*.42,0,0,6.3); c.stroke();
      c.fillStyle='#e8c040'; c.beginPath(); c.arc(W*.5,H*.5,9,0,6.3); c.fill(); c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#1a4a44'; c.font='900 '+H*.1+'px '+FONT; c.fillText('호수공원 안내도',W*.5,H*.1);
      c.font='800 '+H*.062+'px '+FONT; c.fillText('물빛광장',W*.5,H*.9); c.fillText('문학관',W*.5,H*.2+H*.04); c.fillText('음악당',W*.19,H*.7); c.fillText('카페',W*.18,H*.34); c.fillText('오리배',W*.82,H*.8); c.fillText('자전거',W*.84,H*.92); c.fillStyle='#c0392b'; c.fillText('★ 현재 위치',W*.65,H*.9); },0,1.45,3.55,PI,0); },
  n:[['안내원 하늘','clerk',{},'호수공원 안내센터','호수 한 바퀴는 약 4.5km예요!|루나쇼는 밤에 열려요~|길 잃으셨나요?'.split('|')],['방문객 도윤','traveler',{},'여행 중','오리배 타러 가야지!|자전거 빌려볼까?'.split('|')]]});
story('dongtan_info','호수공원 안내센터','동탄호수공원은 산책로 한 바퀴가 약 4.5km. 안내도를 보고 오리배·자전거·문학관·루나쇼 광장을 골라 보세요.');
/* 2) 분수 제어실 */
mkRoom('dongtan_waterctl',{f:0xc8d0d8,w:0xe4ecf4,b:0x3a5a8a,r:0x5a7ab0,L:0xdcecff,t:'물빛광장 분수 제어실',s:'LUNA FOUNTAIN CONTROL',tb:'#173a7a',tc:'#9ad8ff',
  p:[['desk',-1.2,3.15,0],['desk',.3,3.15,0],['workbench',1.7,3.2,0],['tv',-2.3,1.3,-PI/2,0x6affc8],['barrels',2.2,.8,PI/2],['wheel',-2.55,2.4,-PI/2],['wheel',2.55,2.4,PI/2]],
  ex:function(g,X,upd){ [-2.35,2.35].forEach(function(x){ X.cy(g,.08,.08,2.8,0x6a8ab0,x,1.4,3.45,0,10); }); X.cy(g,.08,.08,4.8,0x6a8ab0,0,2.62,3.45,0,10).rotation.z=PI/2; X.cy(g,.08,.08,4.8,0x5a7aa0,0,.35,3.45,0,10).rotation.z=PI/2;
    cboard(g,X,1.5,1.0,function(c,W,H){ c.fillStyle='#0e2a5a'; c.fillRect(0,0,W,H); c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#9ad8ff'; c.font='900 '+H*.13+'px '+FONT; c.fillText('루나쇼 편성표',W/2,H*.12);
      c.fillStyle='#fff'; c.font='800 '+H*.1+'px '+FONT; ['20:00  푸른 달빛','20:30  무지개 물결','21:00  루나 피날레'].forEach(function(s,i){ c.fillText(s,W/2,H*.35+i*H*.2); }); },-2.69,1.7,2.1,PI/2,.2);
    var lamps=[0xff4a4a,0x4aff6a,0xffd84a,0x4a9aff].map(function(c,i){ return X.es(g,.05,c,.3+i*.15,1.18,2.98,1); }); var t=0; upd.push(function(dt){ t+=dt; lamps.forEach(function(m,i){ m.visible=Math.sin(t*3+i*1.7)>-.2; }); }); },
  n:[['기사 정수','worker',{},'분수 담당','노즐 점검 완료!|오늘 루나쇼는 파란 달빛이야|수압이 좀 낮네..'.split('|')],['인턴 물이','student',{},'수습','버튼은 절대 건드리지 마세요!|펌프 소리 들리죠?'.split('|')]]});
story('dongtan_waterctl','물빛광장 분수 제어실','호수 한가운데 달 조형과 바닥분수를 움직이는 방. 밤마다 색이 바뀌는 루나쇼가 여기서 시작돼요.');
/* 3) 자전거 대여소 */
mkRoom('dongtan_bike',{f:0xd8d8c8,w:0xf2f8e8,b:0x4a8a3a,r:0x8ac070,L:0xf4ffe0,t:'자전거 대여소',s:'호수 한 바퀴 4.5km',tb:'#2f6a2f',tc:'#d8ffc8',
  p:[['counter',-.4,3.1,0,0x7ab060],['rack',1.5,3.3,0],['plant',2.3,.6,0,0x5aa070]],
  ex:function(g,X){ [[-2.2,1.5,0xe84a4a],[-2.2,2.5,0x4a8ae8],[2.2,1.5,0xf0c040],[2.2,2.5,0x6ac07a],[-1.7,3.2,0xff8ac0]].forEach(function(b){ bikeProp(X,g,b[0],b[1],0,b[2]); });
    cboard(g,X,1.6,1.0,function(c,W,H){ c.fillStyle='#2f6a2f'; c.fillRect(0,0,W,H); c.strokeStyle='#d8ffc8'; c.lineWidth=6; c.strokeRect(6,6,W-12,H-12); c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#fff'; c.font='900 '+H*.13+'px '+FONT; c.fillText('대여 안내',W/2,H*.16);
      c.fillStyle='#d8ffc8'; c.font='800 '+H*.1+'px '+FONT; ['1인용 자전거  1시간','2인용 자전거  1시간','킥보드  30분','헬멧은 무료!'].forEach(function(s,i){ c.fillText(s,W/2,H*.38+i*H*.18); }); },2.69,1.75,.7,-PI/2);
  },
  n:[['대여소 아저씨','athlete',{hatc:0x4aa04a,top:0x4aa04a},'대여소 사장','안장 높이 맞춰드릴게요~|헬멧은 꼭 쓰세요!|호수 한 바퀴 40분이면 충분해요'.split('|')],['라이더 서준','kidb',{},'자전거 마니아','4.5km를 한 바퀴!|오늘 바람이 시원해~'.split('|')]]});
story('dongtan_bike','자전거 대여소','자전거길은 산책로 바깥쪽을 따라 호수를 한 바퀴. 킥보드와 2인용 자전거도 빌릴 수 있어요.');
/* 4) 오리배 대여소 */
mkRoom('dongtan_duck',{f:0xf0e4b8,w:0xfff8dc,b:0xd0902a,r:0xf0c850,L:0xfff4d0,t:'오리배 선착장',s:'DUCK BOAT',tb:'#a86a10',tc:'#fff0b0',
  p:[['counter',1.0,3.1,0,0xd8a850],['rack',-.8,3.3,0],['barrels',-2.3,.8,-PI/2],['plant',2.35,.7,0,0x5aa070]],
  ex:function(g,X,upd){ var d=X.grp(g,-1.8,0,2.4); X.sp(d,.62,0xffe04a,0,.62,0,1.1,.9,1.2); X.sp(d,.36,0xffe04a,0,1.3,-.3); X.cy(d,.1,.0,.28,0xf08a2a,0,1.3,-.68,0,8).rotation.x=-PI/2; X.sp(d,.05,0x222222,-.14,1.38,-.55); X.sp(d,.05,0x222222,.14,1.38,-.55); X.sp(d,.2,0xffd020,-.55,.7,.1,.5,1,1.2); X.sp(d,.2,0xffd020,.55,.7,.1,.5,1,1.2);
    var b=X.grp(g,1.9,0,1.5); X.sp(b,.5,0xffffff,0,.35,0,1.1,.55,1.7); X.sp(b,.3,0xffffff,0,.8,.1); X.sp(b,.22,0xffffff,0,1.1,.05); X.cy(b,.06,.0,.16,0xf08a2a,0,1.1,-.22,0,6).rotation.x=-PI/2; X.bx(b,.8,.06,.3,0xe84a4a,0,.62,-.05); X.bx(b,.8,.06,.3,0xe84a4a,0,.62,.4);
    var t=0; upd.push(function(dt){ t+=dt; b.position.y=Math.sin(t*1.6)*.04; b.rotation.z=Math.sin(t*1.2)*.04; }); },
  n:[['선착장지기 바다','sailor',{},'오리배 담당','오리배는 페달을 열심히 밟아야 해!|구명조끼 꼭 입으세요|저 호수 가운데가 인공섬이야'.split('|')],['꼬마 하윤','kid',{},'오리배 대기 중','꽥꽥! 오리배 타고 싶어요!|나도 페달 밟을래!'.split('|')]]});
story('dongtan_duck','오리배 선착장','노란 오리배를 타고 호수를 한 바퀴. 선착장 앞은 호수 남쪽 다리와 물빛광장이 가까워요.');
/* 5) 호수 전망 카페 + 2층 테라스 */
mkRoom('dongtan_cafe',{f:0x9a7a5a,w:0xf6ece0,b:0x6a4228,r:0xa8784a,L:0xffd8a0,t:'호수 전망 카페',s:'LAKE VIEW CAFE',tb:'#4a2e1a',tc:'#ffd08a',B:{x0:-1.0,x1:.9,z0:.5,z1:1.9},
  p:[['counter',-1.2,3.1,0],['table',-1.9,1.2,0],['table',-1.9,2.1,0],['table',1.9,1.0,0],['bookshelf',.4,3.3,0],['plant',2.35,.5,0,0x5aa070],['lanterns',0,0,0,0xffc060],['window',-2.58,1.6,-PI/2,0xffd8a0]],
  st:[[1.9,2.2,0xc8a070,'▲ 2층 루프 테라스']],
  n:[['바리스타 하루','waiter',{},'카페 사장','오늘의 원두는 케냐예요|호수가 보이는 자리는 2층!|라떼 아트 연습 중..'.split('|')],['손님 지안','student',{},'노트북 작업 중','호수 보면서 일하면 잘 돼|조용해서 좋다'.split('|')],['단골 할머니','old',{},'산책 후 한 잔','매일 호수 한 바퀴 돌고 와요|따뜻한 차 한 잔 해야지'.split('|')]]});
portals('dongtan_cafe',[stairP(1.9,2.2,'dongtan_cafe_2f','2층 루프 테라스')]); meta('dongtan_cafe_2f','dongtan_cafe',[1.9,1.25]);
story('dongtan_cafe','호수 전망 카페','호숫가 산책로 바로 앞 카페. 계단으로 올라가면 호수 전체가 보이는 2층 루프 테라스가 있어요.');
mkRoom('dongtan_cafe_2f',{f:0xb8905a,w:0xbfe6f6,b:0x7a5a3a,r:0xe8d0a0,L:0xfff0d0,t:'2층 루프 테라스',s:'LAKE PANORAMA',tb:'#2a5a7a',tc:'#ffe9a8',
  p:[['table',-1.7,2.3,0],['table',1.7,2.3,0],['plant',-2.4,3.2,0,0x5aa070],['plant',2.4,3.2,0,0x5aa070],['telescope',2.1,1.0,0],['sofa',0,3.15,0,0xe0a070]],
  ex:function(g,X,upd){ cboard(g,X,3.6,1.5,function(c,W,H){ var gr=c.createLinearGradient(0,0,0,H*.55); gr.addColorStop(0,'#78c4f0'); gr.addColorStop(1,'#fde8c0'); c.fillStyle=gr; c.fillRect(0,0,W,H); c.fillStyle='#ffe28a'; c.beginPath(); c.arc(W*.78,H*.3,H*.09,0,6.3); c.fill();
      c.fillStyle='#8cd89a'; c.fillRect(0,H*.5,W,H*.1); var wg=c.createLinearGradient(0,H*.6,0,H); wg.addColorStop(0,'#7ad0e8'); wg.addColorStop(1,'#3fa0c8'); c.fillStyle=wg; c.fillRect(0,H*.6,W,H*.4);
      c.fillStyle='#fff'; [[.3,.8],[.45,.74],[.6,.86]].forEach(function(p){ c.beginPath(); c.ellipse(W*p[0],H*p[1],18,10,0,0,6.3); c.fill(); }); c.fillStyle='#fffbe8'; c.beginPath(); c.arc(W*.18,H*.28,H*.06,0,6.3); c.fill(); c.fillStyle='#e8c870'; c.fillRect(W*.5-3,H*.62,6,H*.14); c.beginPath(); c.arc(W*.5,H*.62,H*.05,0,6.3); c.fill(); },0,1.55,3.55,PI,0);
    [-1,1].forEach(function(s){ X.bx(g,.05,.07,3,0xe8dcc4,s*2.55,.95,1.9); for(var z=.5;z<=3.3;z+=.7) X.bx(g,.05,.95,.05,0xe8dcc4,s*2.55,.48,z); });
    [-1.7,1.7].forEach(function(x,i){ X.cy(g,.03,.03,1.6,0xdddddd,x,1.3,2.3,0,6); X.cy(g,.0,1.1,.35,[0xf0a0a0,0xa0d0f0][i],x,2.25,2.3,0,12); }); },
  n:[['커플 수아','artist',{},'데이트 중','저기 달 조형물 좀 봐!|사진 한 장 찍자~'.split('|')],['포토그래퍼 도현','student',{},'사진 촬영','노을이 딱 좋을 때야|호수에 오리가 모였네'.split('|')]]});
story('dongtan_cafe_2f','2층 루프 테라스','난간 너머로 호수와 인공섬의 달 조형물, 그리고 오리배까지 한눈에 보여요. 해 질 녘이 제일 예뻐요.');
/* 6) 수변 베이커리 */
mkRoom('dongtan_bakery',{f:0xe8d0a8,w:0xfde4cc,b:0xb04a28,r:0xe8a86a,L:0xffd0a0,t:'수변 베이커리 레스토랑',s:'LAKESIDE BAKERY & DINING',tb:'#8a3a18',tc:'#ffe0b8',
  p:[['counter',-1.4,3.1,0,0xc88a50],['stove',1.3,3.3,0],['jars',2.3,2.0,PI/2],['table',-1.9,1.5,0],['table',1.9,.9,0],['crates',-2.2,2.4,-PI/2],['plant',2.35,.4,0,0x5aa070]],
  ex:function(g,X){ [[-1.75,0xd8a050],[-1.45,0xe0b060],[-1.15,0xc89040],[-.95,0xe8c070]].forEach(function(b,i){ X.sp(g,.1,b[1],b[0],.98,3.1,1.5,.7,.9); }); X.sp(g,.14,0xf4e0b0,-1.0,.98,3.18); },
  n:[['제빵사 보리','chef',{},'빵 굽는 중','갓 구운 소금빵이에요!|호수 보면서 먹으면 더 맛있지|오븐 열기 조심!'.split('|')],['손님 소라','clerk',{},'브런치 중','크루아상이 바삭해요|호수가 보이는 자리라 좋아'.split('|')],['웨이터 민수','waiter',{},'서빙 담당','주문하시겠어요?|오늘의 수프는 단호박!'.split('|')]]});
story('dongtan_bakery','수변 베이커리 레스토랑','호수를 바라보며 갓 구운 빵과 브런치를. 소금빵과 크루아상이 인기예요.');
/* 7) 음악당 + 연습실 */
mkRoom('dongtan_music',{f:0x6a4a58,w:0xe6dcf2,b:0x3a2470,r:0x6a4aa8,L:0xe0d0ff,t:'호수 음악당',s:'OPEN-AIR MUSIC HALL',tb:'#2a1860',tc:'#d8c0ff',
  p:[['piano',-1.6,3.15,0],['sofa',-2.3,1.3,-PI/2,0x7a5ab0]],
  dr:[[1,1.0,0x8a70c0,'◀ 연습실']],
  ex:function(g,X,upd){ X.bx(g,2.6,.22,1.3,0x6a4a38,1.0,.11,3.0); X.cy(g,.3,.3,.35,0xc03a3a,.4,.4,3.0,0,12); [-.1,.1].forEach(function(o,i){ X.cy(g,.14,.14,.15,0xe8e0d0,1.0+o*3,.95,2.95,0,10); }); X.cy(g,.02,.02,.9,0x888888,1.7,.67,3.0,0,5); X.cy(g,.2,.2,.04,0xf0d060,1.7,1.15,3.0,0,12);
    X.bx(g,.5,.8,.4,0x2a2a34,2.2,.4,3.35); X.bx(g,.5,.8,.4,0x2a2a34,-.1,.4,3.35); X.cy(g,.02,.02,1.4,0x333333,1.0,.9,2.5,0,5); X.sp(g,.05,0x222222,1.0,1.6,2.5);
    var lt=X.light(g,0xff6ac8,.9,1.0,2.4,2.4,7), t=0; var g2=[0xff6ac8,0x6ac8ff,0xffe06a].map(function(c,i){ return X.es(g,.08,c,.2+i*.8,2.65,2.7,1); });
    upd.push(function(dt){ t+=dt; lt.color.setHSL((t*.15)%1,.8,.6); g2.forEach(function(m,i){ m.material=X.EMI(0xffffff,new T.Color().setHSL((t*.2+i*.3)%1,.9,.6).getHex(),1); }); });
    X.board(g,.8,1.0,[['오늘의 공연',.2,'#fff','900'],['19:00 어쿠스틱',.14,'#d8c0ff','700'],['20:00 합창단',.14,'#d8c0ff','700']],{bg:'#2a1860',bd:'#d8c0ff'},-2.69,1.7,2.2,PI/2); },
  n:[['피아니스트 세라','musician',{},'연주 중','♪ 호수 위로 달이 떠오르네|오늘은 쇼팽을 칠게요'.split('|')],['가수 하준','musician',{hs:'short',top:0x3a3a50},'버스킹','마이크 체크, 원 투!|신청곡 받습니다~'.split('|')],['관객 꼬마','kid',{},'앉아서 구경','우와 박수~!|앵콜! 앵콜!'.split('|')]]});
portals('dongtan_music',[{x:2.0,z:1.0,r:.42,to:'dongtan_music_prac',label:'연습실'}]); meta('dongtan_music_prac','dongtan_music',[1.45,1.0]);
story('dongtan_music','호수 음악당','호숫가 야외 무대와 이어진 작은 음악당. 저녁이면 버스킹과 합창 공연이 열려요. 문 안쪽은 연습실.');
mkRoom('dongtan_music_prac',{f:0x4a3a58,w:0x6a5a88,b:0x2a1a48,r:0x5a3a88,L:0xe8d0ff,t:'방음 연습실',s:'PRACTICE ROOM',tb:'#201040',tc:'#c8a8ff',
  p:[['piano',1.5,3.15,0],['desk',-1.5,3.2,0]],
  ex:function(g,X){ for(var i=0;i<4;i++) for(var j=0;j<3;j++){ var c=[0x3a2a58,0x4a3a70][(i+j)%2]; X.bx(g,.06,.55,.55,c,-2.66,.7+j*.6,.7+i*.7); X.bx(g,.06,.55,.55,c,2.66,.7+j*.6,.7+i*.7); }
    X.bx(g,.7,.9,.4,0x2a2a34,-2.2,.45,3.1); X.bx(g,.5,.5,.4,0x2a2a34,-2.2,1.15,3.1); X.cy(g,.3,.3,.35,0x3a6ac0,.0,.4,2.9,0,12); X.cy(g,.02,.02,1.3,0x888888,-.5,.7,2.2,0,5); X.sp(g,.05,0x222222,-.5,1.35,2.2); },
  n:[['연습생 리아','musician',{hs:'twin'},'노래 연습','도레미파솔~|음정이 자꾸 흔들려..|한 번만 더!'.split('|')]]});
story('dongtan_music_prac','방음 연습실','방음 패널로 둘러싸인 작은 연습실. 피아노와 드럼, 앰프가 있어요.');
/* 8) 현자의 정원 온실 */
mkRoom('dongtan_garden',{f:0xb8d8a0,w:0xe4f6e8,b:0x3f9a5a,r:0x7ac890,L:0xf0ffe0,t:'현자의 정원 온실',s:'SAGE GARDEN',tb:'#256a3a',tc:'#d0ffd8',
  p:[['plant',-2.3,3.2,0,0x4a9a5a],['plant',-1.2,3.3,0,0xe08aa8],['plant',0,3.3,0,0x6ab070],['plant',1.2,3.3,0,0xf0c860],['plant',2.3,3.2,0,0x4a9a5a],['table',2.0,1.4,0],['barrels',-2.3,.8,-PI/2],['window',-2.58,1.8,-PI/2,0xc8ffd8]],
  ex:function(g,X){ X.cy(g,.9,.9,.16,0x8a8a92,-1.8,.08,2.2,0,20); X.cy(g,.78,.78,.1,0x6ac8e0,-1.8,.17,2.2,{transparent:true,opacity:.85},20); [[0,.3],[.35,-.3],[-.3,-.2]].forEach(function(p){ X.cy(g,.13,.13,.02,0x4aa04a,-1.8+p[0],.23,2.2+p[1],0,8); X.sp(g,.05,0xf8a8c8,-1.8+p[0],.27,2.2+p[1]); });
    for(var i=0;i<6;i++) X.sp(g,.2,[0xf08aa8,0xf0d040,0xc080e0][i%3],-2.2+i*.9,2.45,2.8+Math.sin(i)*.3,1,.8,1); X.bx(g,.04,.04,4.8,0x7a5a3a,0,2.6,2.8); },
  n:[['정원사 새봄','farmer',{},'온실 관리','창포는 5월에 보랏빛으로 피어요|물 줄 시간이네!|현자의 정원은 조용해서 좋죠'.split('|')],['식물학자 나무','scholar',{},'식물 관찰','이 난초는 야간 개화종이야|흙의 습도가 중요하지'.split('|')]]});
story('dongtan_garden','현자의 정원 온실','호수 북쪽 정원에 붙은 유리 온실. 창포·수련·난초가 계절마다 피어요.');
/* 9) 노작 홍사용 문학관 + 2층 전시실 */
mkRoom('dongtan_nojak',{f:0x8a6a48,w:0xf0e4cc,b:0x6a4a30,r:0x9a3a2a,L:0xffe8c0,t:'노작 홍사용 문학관',s:'NOJAK LITERARY MUSEUM',tb:'#2a1a0a',tc:'#f6e6c0',
  p:[['bookshelf',.4,3.3,0],['bookshelf',1.7,3.3,0],['table',1.9,1.3,0,0x9a7a50],['lanterns',0,0,0,0xffd890],['plant',-2.35,.5,0,0x5aa070]],
  st:[[-1.9,2.2,0xb89060,'▲ 2층 전시실']],
  ex:function(g,X){ cboard(g,X,1.6,1.1,function(c,W,H){ c.fillStyle='#f4ecd8'; c.fillRect(0,0,W,H); c.strokeStyle='#7a4a2a'; c.lineWidth=8; c.strokeRect(6,6,W-12,H-12); c.fillStyle='#2a1a0a'; c.textAlign='center'; c.textBaseline='middle'; c.font='900 '+H*.12+'px '+FONT; c.fillText('나는 왕이로소이다',W/2,H*.2);
      c.font='700 '+H*.085+'px '+FONT; c.fillStyle='#4a3a2a'; ['노작 홍사용의 시','『백조』 1923','밤마다 꿈속에서 왕이 되던','소년의 마음을 노래했다'].forEach(function(s,i){ c.fillText(s,W/2,H*.4+i*H*.16,W-30); }); },-2.69,1.7,1.4,PI/2);
    cboard(g,X,1.4,1.0,function(c,W,H){ c.fillStyle='#3a2a1a'; c.fillRect(0,0,W,H); c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#f6e6c0'; c.font='900 '+H*.13+'px '+FONT; c.fillText('노작 홍사용',W/2,H*.2); c.font='700 '+H*.09+'px '+FONT; c.fillStyle='#d8b878';
      ['1900 ~ 1947','시인 · 극작가','《백조》 동인','화성 동탄과 인연이 깊은 문인'].forEach(function(s,i){ c.fillText(s,W/2,H*.42+i*H*.15,W-24); }); },2.69,1.7,1.8,-PI/2); },
  n:[['학예사 한결','scholar',{},'해설 담당','노작은 『백조』 동인이었어요|이 책들은 모두 초판본이랍니다|2층 전시실도 둘러보세요'.split('|')],['관람객 소담','student',{},'문학 소녀','시집 한 권 사야지~|시를 읽으니 마음이 차분해져'.split('|')],['할아버지','old',{},'동네 어르신','이 동네가 옛날엔 논밭이었지|호수가 생기다니 참..'.split('|')]]});
portals('dongtan_nojak',[stairP(-1.9,2.2,'dongtan_nojak_2f','2층 전시실')]); meta('dongtan_nojak_2f','dongtan_nojak',[-1.9,1.25]);
story('dongtan_nojak','노작 홍사용 문학관','동탄 출신으로 알려진 시인 홍사용을 기리는 한옥풍 문학관. 『백조』 동인으로 활동한 그의 시와 자료를 볼 수 있어요. (게임 속 내용은 단순화된 상상입니다)');
mkRoom('dongtan_nojak_2f',{f:0x7a5a3a,w:0xe8dcc0,b:0x4a3020,r:0x8a2a2a,L:0xffe0b0,t:'2층 전시실',s:'EXHIBITION HALL',tb:'#3a2210',tc:'#f6d898',
  p:[['bookshelf',-1.7,3.3,0],['bookshelf',1.7,3.3,0],['fossil',0,3.1,0]],
  ex:function(g,X){ cboard(g,X,2.6,1.0,function(c,W,H){ c.fillStyle='#2a1a0a'; c.fillRect(0,0,W,H); c.strokeStyle='#d8b878'; c.lineWidth=5; c.beginPath(); c.moveTo(W*.08,H*.55); c.lineTo(W*.92,H*.55); c.stroke(); c.textAlign='center'; c.textBaseline='middle';
      [['1900','출생',.12],['1922','《백조》 동인',.38],['1923','나는 왕이로소이다',.64],['1947','별세',.88]].forEach(function(e,i){ c.fillStyle='#f6d898'; c.beginPath(); c.arc(W*e[2],H*.55,9,0,6.3); c.fill(); c.font='900 '+H*.13+'px '+FONT; c.fillText(e[0],W*e[2],H*(i%2?.28:.78)); c.font='700 '+H*.085+'px '+FONT; c.fillStyle='#d8c8a0'; c.fillText(e[1],W*e[2],H*(i%2?.4:.9),W*.24); }); },0,1.8,3.55,PI,0);
    [[-1.4,1.4],[1.4,1.4],[-1.4,2.3],[1.4,2.3]].forEach(function(p){ X.bx(g,.7,.7,.5,0x6a4a30,p[0]*1.45/1.4,.35,p[1]); X.bx(g,.62,.12,.42,0x2a2a30,p[0]*1.45/1.4,.76,p[1]); X.bx(g,.5,.04,.34,0xf4ecd8,p[0]*1.45/1.4,.84,p[1]); X.M(X.BOXG(.66,.4,.46),X.MAT(0xbfe0f0,{transparent:true,opacity:.3}),g,p[0]*1.45/1.4,1.0,p[1]); }); },
  n:[['큐레이터 다솔','scholar',{hs:'bun'},'전시 해설','이 육필 원고는 복제본이에요|연표를 따라 걸어보세요'.split('|')]],B:{x0:-.6,x1:.6,z0:.5,z1:1.8}});
story('dongtan_nojak_2f','2층 전시실','연표와 진열장이 놓인 전시실. 시인의 생애와 『백조』 시대를 한눈에 볼 수 있어요.');
/* 10) 어린이 도서관 + 놀이방 */
mkRoom('dongtan_kids',{f:0xf8d8e0,w:0xfff0f4,b:0xc04a7a,r:0xf08ab0,L:0xfff0f8,t:'어린이 도서관·놀이관',s:'KIDS LIBRARY & PLAYROOM',tb:'#a02a60',tc:'#ffe0f0',
  p:[['bookshelf',-1.7,3.3,0],['bookshelf',1.7,3.3,0],['table',2.0,1.4,0,0xf0b0c8],['table',-2.0,1.8,0,0xf0b0c8],['plant',2.35,.5,0,0x5aa070]],
  dr:[[-1,1.0,0xf08ab0,'▶ 놀이방']],
  ex:function(g,X){ X.cy(g,.7,.7,.2,0xf0a0c0,0,.1,3.0,0,5); X.cy(g,.0,.55,1.0,0xffd84a,-.4,.65,3.0,0,4); X.cy(g,.0,.45,.8,0x5ab0ff,.5,.55,3.0,0,4);
    for(var i=0;i<5;i++) X.sp(g,.12,[0xff6a8a,0x6ac8ff,0xffd84a,0x7ae07a,0xc080e0][i],-2.0+i*.5,.12,2.4,1,1,1); },
  n:[['사서 은하','clerk',{hs:'bun'},'어린이 사서','조용히 읽어요~ 쉿!|오늘의 그림책은 오리 이야기|대출증 만들어줄까?'.split('|')],['꼬마 지우','kid',{},'책 읽는 중','이 책 재밌어!|호수에 오리가 몇 마리야?'.split('|')],['꼬마 도하','kidb',{},'숨바꼭질','못 찾겠다 꾀꼬리~|나 여기 있어!'.split('|')]]});
portals('dongtan_kids',[{x:-2.0,z:1.0,r:.42,to:'dongtan_kids_play',label:'놀이방'}]); meta('dongtan_kids_play','dongtan_kids',[-1.45,1.0]);
story('dongtan_kids','어린이 도서관·놀이관','그림책과 놀이 공간이 함께 있는 곳. 문 안쪽은 볼풀과 미끄럼틀이 있는 놀이방이에요.');
mkRoom('dongtan_kids_play',{f:0xf8e8a8,w:0xdff0ff,b:0x4a9ad8,r:0xf8c8d8,L:0xfff8e0,t:'놀이방',s:'PLAYROOM',tb:'#2a7ac0',tc:'#fff0b0',
  p:[['plant',2.4,3.2,0,0x5aa070]],
  ex:function(g,X,upd){ X.cy(g,1.0,1.0,.4,0x6ab0f0,-1.3,.2,2.5,0,20); for(var i=0;i<26;i++){ var a=i*2.4; X.sp(g,.11,[0xff6a8a,0x6ac8ff,0xffd84a,0x7ae07a,0xc080e0][i%5],-1.3+Math.cos(a)*(.15+(i%5)*.15),.43,2.5+Math.sin(a)*(.15+(i%5)*.15)); }
    X.bx(g,.7,.06,1.8,0xff8a4a,1.7,.9,2.5).rotation.x=.55; X.bx(g,.7,.06,.7,0xffd84a,1.7,1.45,3.3); X.bx(g,.05,1.5,.05,0x888,1.4,.75,3.4); X.bx(g,.05,1.5,.05,0x888,2.0,.75,3.4);
    var h=X.grp(g,.3,0,3.0); X.sp(h,.28,0xc88a5a,0,.55,0,.8,1,1.5); X.sp(h,.18,0xc88a5a,0,.95,-.3); X.bx(h,.04,.4,.04,0x8a5a38,-.1,.2,-.3); X.bx(h,.04,.4,.04,0x8a5a38,.1,.2,.3); var t=0; upd.push(function(dt){ t+=dt; h.rotation.x=Math.sin(t*2.2)*.15; }); },
  n:[['꼬마 서아','kid',{},'볼풀 점령','볼이 너무 많아!|미끄럼틀 또 탈래!'.split('|')],['꼬마 시우','kidb',{},'말 타는 중','이랴~ 이랴!|내가 대장이야!'.split('|')]],B:{x0:-.5,x1:.5,z0:.5,z1:1.7}});
story('dongtan_kids_play','놀이방','볼풀, 미끄럼틀, 흔들말. 아이들이 신나게 뛰어놀아요.');

/* ═════════════ 지면 위 고도(걷는 높이) ═════════════ */
var _gh=window.GH;
if(typeof _gh==='function') window.GH=function(x,z){ var h=_gh(x,z); if(x>X0-1.5&&x<X1+1.5&&z>Z0-1.5&&z<Z1+1.5){ var k=Math.min(x-(X0-1.5),X1+1.5-x,z-(Z0-1.5),Z1+1.5-z)/1.5; if(k>1) k=1; var v=k*.09; if(v>h) h=v; } return h; };
window.G3.register('dongtan',DT_DEF);
window.MAP_SHAPES=window.MAP_SHAPES||[]; window.MAP_SHAPES.push({color:'#8fd6ea',z0:84,z1:172,fn:function(z){ var u=lu(z); if(Math.abs(u)>=1) return null; return [lcx(u)-lhw(u),lcx(u)+lhw(u)]; }});
})();
