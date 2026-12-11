/* interiors_d.js — 주민 집 80채(home1..80, 12테마) + 통나무집 16채(cabin1..16, 4테마)
 * window.ROOM_BUILDERS[id]=function(G3,Kit){...return Group}. 테마 = (n-1)%12 , k=floor((n-1)/12) 로 팔레트/변형/거울 결정.
 * 주민(치비 사람·동물)은 이 파일 안 공용 키트로 제작. 지오/재질/텍스처 캐시 공유.
 */
(function(){
var T=window.THREE, G3_, K, GC={}, MC={}, TC={};
var R=window.ROOM_BUILDERS=window.ROOM_BUILDERS||{};
var PI=Math.PI;

/* ───────── 캐시 + 프리미티브 ───────── */
function geo(k,f){ return GC[k]||(GC[k]=f()); }
function mm(c,o){ if(c&&c.isMaterial) return c; var k=c+(o?JSON.stringify(o):''); return MC[k]||(MC[k]=G3_.mat(c,o||{roughness:0.9})); }
function em(c,i){ var k='e'+c+'_'+i; if(!MC[k]){ var m=G3_.mat(c,{roughness:0.5}); m.emissive=new T.Color(c); m.emissiveIntensity=(i==null?0.7:i); MC[k]=m; } return MC[k]; }
function gl(c,op){ return mm(c||0xd6eef5,{roughness:0.2,opacity:op||0.35,transparent:true,depthWrite:false}); }
function mesh(g,ge,m,x,y,z){ var o=new T.Mesh(ge,mm(m)); o.position.set(x||0,y||0,z||0); g.add(o); return o; }
function B(g,w,h,d,c,x,y,z){ return mesh(g,geo('b'+w+','+h+','+d,function(){return new T.BoxGeometry(w,h,d);}),c,x,y,z); }
function Cy(g,rt,rb,h,c,x,y,z,sg){ sg=sg||12; return mesh(g,geo('c'+rt+','+rb+','+h+','+sg,function(){return new T.CylinderGeometry(rt,rb,h,sg);}),c,x,y,z); }
function Sp(g,r,c,x,y,z,sx,sy,sz){ var o=mesh(g,geo('s'+r,function(){return new T.SphereGeometry(r,12,9);}),c,x,y,z); if(sx!=null) o.scale.set(sx,sy==null?sx:sy,sz==null?sx:sz); return o; }
function Co(g,r,h,c,x,y,z,sg){ sg=sg||10; return mesh(g,geo('n'+r+','+h+','+sg,function(){return new T.ConeGeometry(r,h,sg);}),c,x,y,z); }
function Tr(g,r,t,c,x,y,z,arc){ arc=arc||PI*2; return mesh(g,geo('t'+r+','+t+','+arc,function(){return new T.TorusGeometry(r,t,6,14,arc);}),c,x,y,z); }
function Fl(g,w,d,c,x,z,y){ var o=mesh(g,geo('f'+w+','+d,function(){return new T.PlaneGeometry(w,d);}),c,x,y||0.012,z); o.rotation.x=-PI/2; return o; }
function row(n,x0,x1,fn){ for(var i=0;i<n;i++) fn(n>1?x0+(x1-x0)*i/(n-1):x0,i); }
function glow(g,x,y,z,c,i,d){ var l=new T.PointLight(c||0xffd9a8,i||0.55,d||9); l.position.set(x,y,z); g.add(l); return l; }
function mkrng(s){ s=(s>>>0)||1; return function(){ s|=0; s=s+0x6D2B79F5|0; var t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function pick(a,r){ return a[Math.floor(r()*a.length)]; }

/* 캔버스 텍스처(캐시) → 카메라 쪽을 보는 평면 */
function ct(key,w,h,fn){ if(TC[key]) return TC[key]; var c=document.createElement('canvas'); c.width=w; c.height=h; fn(c.getContext('2d'),w,h); var t=K.unmirror(new T.CanvasTexture(c)); return TC[key]=t; }
function pan(g,tex,w,h,x,y,z,lit){
  var m=tex._m||(tex._m=G3_.curveMat(lit?new T.MeshStandardMaterial({map:tex,roughness:0.9,side:T.DoubleSide}):new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,transparent:true})));
  var o=new T.Mesh(geo('p'+w+','+h,function(){return new T.PlaneGeometry(w,h);}),m); o.position.set(x,y,z); g.add(o); return o;
}
function sign(g,lines,x,y,z,w,h,o,frame){
  o=o||{}; o.w=o.w||512; o.h=o.h||Math.round(512*h/w);
  var p=K.panel(K.textTex(lines,o),w,h); p.position.set(x,y,z-0.05); g.add(p);
  if(frame!==null) B(g,w+0.12,h+0.12,0.06,frame||0x9c7a4e,x,y,z);
  return p;
}
/* 위로 떠오르는 글자(♪ Z) 스프라이트 */
function fch(ch,col){ return ct('f'+ch+col,64,64,function(x){ x.fillStyle=col; x.font='700 52px system-ui,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(ch,32,34); }); }
function floaters(c,ch,col,x,y,z,n,sz){
  var tex=fch(ch,col), arr=[]; sz=sz||0.2;
  for(var i=0;i<n;i++){ var m=G3_.curveMat(new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide})); var p=new T.Mesh(geo('p'+sz+','+sz,function(){return new T.PlaneGeometry(sz,sz);}),m); c.g.add(p); arr.push({p:p,m:m,ph:i/n}); }
  c.fx.push(function(t){ for(var i=0;i<arr.length;i++){ var a=arr[i], q=(t*0.35+a.ph)%1; a.p.position.set(x+Math.sin(q*6+i*2)*0.12+i*0.06,y+q*0.7,z); a.m.opacity=Math.sin(q*PI); a.p.scale.setScalar(0.6+q*0.6); } });
}

/* ───────── 팔레트 ───────── */
// [벽, 옆벽, 걸레받이, 포인트]
var WALLS=[[0xf8e6cf,0xf0d8bc,0xd4b894,0xe8a08a],[0xdcf0e0,0xcce6d4,0xb4d0bc,0x7ab88e],[0xdceaf6,0xcddfee,0xb0c4d8,0x6a9ac8],[0xfadcc8,0xf4ccb4,0xd8ae94,0xe88a6a],[0xe8def4,0xdccfec,0xc0b2d4,0x9a80c8],[0xf8efc4,0xf0e4b0,0xd4c68e,0xe0b040],[0xf8dce0,0xf0cdd2,0xd8b0b6,0xe07890]];
var FLOORS=[0x9a7650,0x84664a,0x7a8a6a,0x806a5a,0x6e5a4a,0xa08060,0x8a6444];
var SKIN=[0xf5d2b4,0xf0c8a0,0xe8b890,0xd8a074,0xfadcc4];
var HAIR=[0x5a3d2c,0x2e2420,0x8a5a3a,0xc08a50,0xe0b860,0x7a4a5a,0x4a5a7a];
var SHIRT=[0xe88a8a,0x8ac0e8,0xf0c860,0x9ad0a0,0xc0a0e0,0xf0a070,0x80b8b8];
var NAMES=['지우','하준','서연','도윤','민서','예준','수아','시우','하윤','주원','채원','은우','지안','유나','건우','다은','서준','나연','태오','소율'];
var WORDS=['그림방','음악방','정원','연구실','서재','게임방','주방','낚시방','꿈나라','수집방','바느질방','운동방'];
var TAGS=['오늘도 쓱쓱 그리는 중','연습은 즐겁게','쑥쑥 자라라','실험은 즐거워','한 장만 더 읽을래','한 판만 더!','맛있는 냄새','대어를 노린다','쿨쿨 zZ','모으는 재미','한 땀 한 땀','오늘도 힘차게'];
var BOOKC=[0xd96a6a,0x6a9ad9,0xe8c05a,0x7ab87a,0xb08ad8,0xe89a5a,0x5aa8a8,0xc87a9a];

/* ───────── 주민: 사람 ───────── */
function person(o){
  var g=new T.Group(), u=g.userData, sk=o.skin||0xf5d2b4, sh=o.shirt||0x9ec6e8, hc=o.hair||0x5a3d2c;
  Sp(g,0.085,o.shoe||0x7a5a44,-0.09,0.05,-0.03,1,0.6,1.3); Sp(g,0.085,o.shoe||0x7a5a44,0.09,0.05,-0.03,1,0.6,1.3);
  if(o.skirt){ Cy(g,0.14,0.25,0.3,o.skirt,0,0.2,0); Cy(g,0.14,0.15,0.2,sh,0,0.4,0); }
  else { Cy(g,0.17,0.17,0.16,o.pants||0x7a8aa8,0,0.13,0); Cy(g,0.15,0.19,0.3,sh,0,0.35,0); }
  if(o.apron){ B(g,0.25,0.3,0.03,o.apron,0,0.32,-0.17); B(g,0.14,0.1,0.03,o.apron,0,0.5,-0.14); }
  if(o.scarf) Tr(g,0.14,0.04,o.scarf,0,0.52,0).rotation.x=PI/2;
  var hd=new T.Group(); hd.position.set(0,0.76,0); g.add(hd);
  Sp(hd,0.25,sk,0,0,0);
  var st=o.style||'short';
  if(st!=='bald'){ Sp(hd,0.26,hc,0,0.05,0.05,1,0.95,1); Sp(hd,0.17,hc,0,0.17,-0.12,1,0.5,0.9); }
  if(st==='long') Sp(hd,0.24,hc,0,-0.15,0.1,1,1.2,0.8);
  if(st==='bun') Sp(hd,0.1,hc,0,0.3,0.06);
  if(st==='tail'){ Sp(hd,0.07,hc,0.0,0.05,0.28); Sp(hd,0.06,hc,0,-0.08,0.32,0.8,1.5,0.8); }
  var ec=o.eye||0x3a2c28;
  Sp(hd,0.03,ec,-0.085,0.02,-0.226,1,1.25,0.6); Sp(hd,0.03,ec,0.085,0.02,-0.226,1,1.25,0.6);
  Sp(hd,0.04,0xf2a1a1,-0.15,-0.06,-0.19,1,0.7,0.4); Sp(hd,0.04,0xf2a1a1,0.15,-0.06,-0.19,1,0.7,0.4);
  var sm=Tr(hd,0.045,0.01,0x8a4a44,0,-0.035,-0.243,PI); sm.rotation.z=PI;
  if(o.glasses){ [-1,1].forEach(function(s){ Tr(hd,0.055,0.009,0x6a5a4a,s*0.085,0.02,-0.235); }); B(hd,0.05,0.01,0.01,0x6a5a4a,0,0.03,-0.237); }
  if(o.beard){ Sp(hd,0.2,o.beard,0,-0.12,-0.06,1,0.7,0.8); Sp(hd,0.05,o.beard,0,-0.03,-0.22,1.8,0.5,0.5); }
  var ht=o.hat, hcol=o.hatC||0xffffff;
  if(ht==='chef'){ Cy(hd,0.2,0.2,0.1,hcol,0,0.22,0); Sp(hd,0.23,hcol,0,0.37,0,1,0.85,1); }
  else if(ht==='cap'){ Sp(hd,0.265,hcol,0,0.1,0.01,1,0.6,1); B(hd,0.3,0.03,0.16,hcol,0,0.09,-0.27); }
  else if(ht==='beret'){ Sp(hd,0.28,hcol,0.03,0.17,0.02,1,0.35,1); Sp(hd,0.04,hcol,0.03,0.27,0.02); }
  else if(ht==='straw'){ Cy(hd,0.42,0.42,0.025,0xe8cc80,0,0.17,0,16); Cy(hd,0.19,0.21,0.13,0xe8cc80,0,0.24,0,12); Cy(hd,0.21,0.21,0.04,hcol,0,0.2,0,12); }
  else if(ht==='beanie'){ Sp(hd,0.27,hcol,0,0.1,0.01,1,0.75,1); Sp(hd,0.05,0xffffff,0,0.3,0); }
  else if(ht==='band'){ Cy(hd,0.255,0.255,0.06,hcol,0,0.12,0,14); }
  else if(ht==='goggle'){ Cy(hd,0.26,0.26,0.05,0x6a5a4a,0,0.15,0,14); [-1,1].forEach(function(s){ Sp(hd,0.065,0xcfe8f5,s*0.09,0.2,-0.2,1,1,0.5); }); }
  var mk=function(s){ var a=new T.Group(); a.position.set(s*0.19,0.47,0); Cy(a,0.045,0.04,0.2,o.sleeve||sh,0,-0.1,0); Sp(a,0.05,sk,0,-0.22,0); a.rotation.z=s*0.15; g.add(a); return a; };
  u.armL=mk(-1); u.armR=mk(1); u.head=hd;
  g.scale.setScalar(o.s||1);
  return g;
}
function hold(p,arm,obj,y,z){ obj.position.set(0,y==null?-0.26:y,z||0); p.userData[arm].add(obj); return obj; }
function sleeper(skin,hair){ // 이불 속 자는 머리
  var g=new T.Group(), u=g.userData; var hd=new T.Group(); g.add(hd); u.head=hd;
  Sp(hd,0.25,skin,0,0,0); Sp(hd,0.26,hair,0,0.06,0.07,1,0.95,1); Sp(hd,0.17,hair,0,0.18,-0.1,1,0.5,0.9);
  [-1,1].forEach(function(s){ Tr(hd,0.03,0.008,0x3a2c28,s*0.085,0.0,-0.235,PI).rotation.z=PI; });
  Sp(hd,0.04,0xf2a1a1,-0.15,-0.07,-0.19,1,0.7,0.4); Sp(hd,0.04,0xf2a1a1,0.15,-0.07,-0.19,1,0.7,0.4);
  return g;
}

/* ───────── 주민: 동물 (모두 −z 를 바라봄) ───────── */
function eyes(g,y,z,sx,r){ r=r||0.022; Sp(g,r,0x2a2020,-sx,y,z,1,1.2,0.6); Sp(g,r,0x2a2020,sx,y,z,1,1.2,0.6); }
function tail(g,c,x,y,z,len,r){ var t=new T.Group(); t.position.set(x,y,z); Cy(t,r||0.03,r||0.03,len,c,0,len/2,0,6); Sp(t,(r||0.03)*1.2,c,0,len,0); g.add(t); g.userData.tail=t; return t; }
function cat(c,c2){
  var g=new T.Group(); c2=c2||0xfff1e0;
  Sp(g,0.17,c,0,0.17,0.02,1,0.95,1.15); Sp(g,0.07,c2,0,0.1,-0.12,1.4,1,0.8);
  var h=new T.Group(); h.position.set(0,0.37,-0.1); g.add(h); g.userData.head=h;
  Sp(h,0.14,c,0,0,0,1.1,0.95,1); Co(h,0.05,0.1,c,-0.08,0.13,0,4); Co(h,0.05,0.1,c,0.08,0.13,0,4);
  Sp(h,0.045,c2,0,-0.035,-0.115,1.4,0.9,0.8); eyes(h,0.02,-0.125,0.055); Sp(h,0.014,0xe58a8a,0,-0.005,-0.14);
  tail(g,c,0,0.14,0.2,0.3,0.032).rotation.x=0.5;
  return g;
}
function dog(c,ec,c2){
  var g=new T.Group(); c2=c2||0xfff1e0;
  Sp(g,0.19,c,0,0.26,0.04,0.85,0.75,1.4); Sp(g,0.1,c2,0,0.22,-0.12,1,0.8,0.8);
  [[-0.08,-0.12],[0.08,-0.12],[-0.08,0.2],[0.08,0.2]].forEach(function(p){ Cy(g,0.035,0.035,0.16,c,p[0],0.08,p[1],6); });
  var h=new T.Group(); h.position.set(0,0.42,-0.2); g.add(h); g.userData.head=h;
  Sp(h,0.15,c,0,0,0); Sp(h,0.075,c2,0,-0.05,-0.13,1,0.8,1.1); Sp(h,0.025,0x2a2020,0,-0.025,-0.2);
  Sp(h,0.06,ec||c,-0.14,-0.02,0.02,0.5,1.3,0.8); Sp(h,0.06,ec||c,0.14,-0.02,0.02,0.5,1.3,0.8); eyes(h,0.04,-0.125,0.06);
  tail(g,c,0,0.27,0.27,0.18,0.03).rotation.x=0.9;
  return g;
}
function bird(c,c2,beak){
  var g=new T.Group(); c2=c2||c;
  Sp(g,0.12,c,0,0.17,0,1,1,1.1); Sp(g,0.075,c2,-0.11,0.18,0.03,0.4,1,1.2); Sp(g,0.075,c2,0.11,0.18,0.03,0.4,1,1.2);
  var h=new T.Group(); h.position.set(0,0.3,-0.05); g.add(h); g.userData.head=h;
  Sp(h,0.08,c,0,0,0); Co(h,0.03,0.07,beak||0xf0a030,0,-0.01,-0.1,6).rotation.x=-PI/2; eyes(h,0.015,-0.065,0.04,0.014);
  Co(g,0.06,0.2,c2,0,0.1,0.15,5).rotation.x=PI/2+0.4;
  Cy(g,0.008,0.008,0.07,0xe8a050,-0.04,0.03,0,4); Cy(g,0.008,0.008,0.07,0xe8a050,0.04,0.03,0,4);
  return g;
}
function rabbit(c,c2){
  var g=new T.Group(); c2=c2||0xffffff;
  Sp(g,0.16,c,0,0.15,0.02,1,0.9,1.15); Sp(g,0.06,c2,0,0.17,0.17);
  var h=new T.Group(); h.position.set(0,0.32,-0.1); g.add(h); g.userData.head=h;
  Sp(h,0.12,c,0,0,0); Sp(h,0.035,0xf0a0a8,0,-0.03,-0.11); eyes(h,0.02,-0.1,0.045,0.018);
  var e1=Cy(h,0.032,0.026,0.24,c,-0.05,0.2,0.0,6), e2=Cy(h,0.032,0.026,0.24,c,0.05,0.2,0.0,6); e1.rotation.z=0.12; e2.rotation.z=-0.12;
  g.userData.ears=[e1,e2];
  return g;
}
function hamster(c,c2){
  var g=new T.Group(); c2=c2||0xfff1e0;
  Sp(g,0.1,c,0,0.1,0,1,0.9,1.1); Sp(g,0.06,c2,0,0.07,-0.05,1.2,0.8,0.8);
  var h=new T.Group(); h.position.set(0,0.17,-0.07); g.add(h); g.userData.head=h;
  Sp(h,0.075,c,0,0,0); Sp(h,0.03,c,-0.06,0.06,0.0,1,1,0.5); Sp(h,0.03,c,0.06,0.06,0.0,1,1,0.5);
  Sp(h,0.03,0xf0b0b0,-0.07,-0.02,-0.04,1,0.8,0.8); Sp(h,0.03,0xf0b0b0,0.07,-0.02,-0.04,1,0.8,0.8);
  eyes(h,0.015,-0.065,0.03,0.011); Sp(h,0.011,0xe58a8a,0,-0.01,-0.075);
  return g;
}
function fox(){
  var g=dog(0xe88a3a,0xe88a3a,0xfff4e6); var t=g.userData.tail; Sp(t,0.05,0xfff4e6,0,0.2,0,1,1.2,1); return g;
}
function squirrel(){
  var g=new T.Group(), c=0xb87a4a;
  Sp(g,0.1,c,0,0.12,0,1,1.1,1); Sp(g,0.06,0xf4e0c8,0,0.1,-0.07,1,1.2,0.6);
  var h=new T.Group(); h.position.set(0,0.25,-0.05); g.add(h); g.userData.head=h;
  Sp(h,0.08,c,0,0,0); Co(h,0.025,0.06,c,-0.05,0.08,0,4); Co(h,0.025,0.06,c,0.05,0.08,0,4); eyes(h,0.015,-0.07,0.035,0.012); Sp(h,0.01,0x3a2c28,0,-0.015,-0.08);
  var t=new T.Group(); t.position.set(0,0.1,0.1); g.add(t); g.userData.tail=t; Sp(t,0.1,c,0,0.13,0.04,0.7,1.8,0.7); return g;
}
function hedgehog(){
  var g=new T.Group();
  Sp(g,0.14,0x7a5a44,0,0.13,0.02,1,0.85,1.2); Sp(g,0.09,0xf4dcc0,0,0.1,-0.1,1,0.9,0.9);
  for(var i=0;i<7;i++){ var a=i/7*PI; Co(g,0.03,0.09,0x4a3a30,Math.cos(a)*0.12,0.2+Math.sin(a)*0.06,0.06,4).rotation.z=-(a-PI/2)*0.8; }
  var h=new T.Group(); h.position.set(0,0.12,-0.16); g.add(h); g.userData.head=h; Sp(h,0.05,0xf4dcc0,0,0,0,1,0.9,1.1); Sp(h,0.015,0x2a2020,0,0,-0.06); eyes(h,0.02,-0.04,0.03,0.011);
  return g;
}
function owl(){
  var g=new T.Group(), c=0x9a7a58;
  Sp(g,0.13,c,0,0.17,0,1,1.2,1); Sp(g,0.08,0xf4e4c8,0,0.15,-0.08,1,1.2,0.6);
  var h=new T.Group(); h.position.set(0,0.34,-0.02); g.add(h); g.userData.head=h;
  Sp(h,0.1,c,0,0,0,1.15,0.9,1); Co(h,0.03,0.07,c,-0.07,0.09,0,4); Co(h,0.03,0.07,c,0.07,0.09,0,4);
  [-1,1].forEach(function(s){ Sp(h,0.04,0xfff4d8,s*0.05,0.01,-0.085,1,1,0.5); Sp(h,0.018,0x2a2020,s*0.05,0.01,-0.1); }); Co(h,0.015,0.04,0xf0a030,0,-0.025,-0.1,4).rotation.x=-PI/2;
  Sp(g,0.05,c,-0.12,0.17,0.02,0.5,1.5,1); Sp(g,0.05,c,0.12,0.17,0.02,0.5,1.5,1);
  return g;
}
function deer(){
  var g=dog(0xc8905a,0xc8905a,0xfff0dc); g.scale.setScalar(0.9); return g;
}
function robot(c){
  var g=new T.Group(), u=g.userData; B(g,0.26,0.28,0.2,c||0xaab8c8,0,0.3,0); B(g,0.2,0.12,0.02,0x3a4a5a,0,0.32,-0.105); Sp(g,0.02,em(0x6aeaa8,0.9),-0.04,0.32,-0.12); Sp(g,0.02,em(0xff8a6a,0.9),0.04,0.32,-0.12);
  B(g,0.07,0.1,0.07,0x7a8898,-0.05,0.08,0); B(g,0.07,0.1,0.07,0x7a8898,0.05,0.08,0);
  var h=new T.Group(); h.position.set(0,0.56,0); g.add(h); u.head=h; B(h,0.24,0.2,0.2,c||0xaab8c8,0,0,0);
  Sp(h,0.04,em(0x8affea,0.9),-0.06,0.02,-0.105,1,1,0.5); Sp(h,0.04,em(0x8affea,0.9),0.06,0.02,-0.105,1,1,0.5); Cy(h,0.01,0.01,0.1,0x7a8898,0,0.15,0,4); u.bulb=Sp(h,0.03,em(0xff6a6a,0.9),0,0.21,0);
  u.armL=new T.Group(); u.armL.position.set(-0.17,0.4,0); Cy(u.armL,0.025,0.025,0.2,0x7a8898,0,-0.1,0); g.add(u.armL);
  u.armR=new T.Group(); u.armR.position.set(0.17,0.4,0); Cy(u.armR,0.025,0.025,0.2,0x7a8898,0,-0.1,0); g.add(u.armR);
  return g;
}

/* ───────── 주민 애니메이션 ───────── */
function ang(a,b,k){ var d=b-a; d=Math.atan2(Math.sin(d),Math.cos(d)); return a+d*k; }
function reg(c,o,x,y,z,ai,ry){
  ai=ai||{k:'idle'}; var X=c.X(x);
  o.position.set(X,y,z); o.rotation.y=(ry||0)*c.mx;
  if(ai.ph==null) ai.ph=c.L.length*1.9+0.7; ai.by=y; ai.s=0; ai.dr=1; ai.wait=0; ai.face=o.rotation.y; ai.bx=X; ai.bz=z; ai.ry0=o.rotation.y;
  o.userData.ai=ai; c.L.push(o); c.g.add(o); return o;
}
function tick(L,t,dt){
  for(var i=0;i<L.length;i++){
    var g=L[i], u=g.userData, a=u.ai, k=a.k, ph=a.ph, w=0, q;
    if(k==='pace'){
      if(a.wait>0){ a.wait-=dt; g.rotation.y=ang(g.rotation.y,a.face,0.08); }
      else{
        var dx=a.x2-a.x1, dz=a.z2-a.z1, len=Math.sqrt(dx*dx+dz*dz)||1; a.s+=a.dr*(a.sp||0.45)*dt/len; w=1;
        if(a.s>=1){ a.s=1; a.dr=-1; a.wait=a.pause||2; } else if(a.s<=0){ a.s=0; a.dr=1; a.wait=a.pause||2; }
        g.position.x=a.x1+dx*a.s; g.position.z=a.z1+dz*a.s;
        g.rotation.y=ang(g.rotation.y,Math.atan2(-dx*a.dr,-dz*a.dr),0.15);
      }
      g.position.y=a.by+(w?Math.abs(Math.sin(t*9+ph))*(a.hop||0.035):0);
      if(u.armL){ var sw=w?Math.sin(t*9+ph)*0.7:0; u.armL.rotation.x=sw; u.armR.rotation.x=-sw; }
    } else if(k==='paint'){
      g.position.y=a.by+Math.abs(Math.sin(t*2+ph))*0.01; u.head.rotation.y=Math.sin(t*0.8+ph)*0.3;
      u.armR.rotation.x=1.35+Math.sin(t*3.2)*0.18; u.armR.rotation.z=-0.1+Math.sin(t*6.4)*0.22; u.armL.rotation.x=0.3;
    } else if(k==='play'){
      g.position.y=a.by+Math.abs(Math.sin(t*4+ph))*0.012; u.head.rotation.z=Math.sin(t*2+ph)*0.12; u.head.rotation.x=0.12;
      u.armL.rotation.x=1.0+Math.sin(t*8+ph)*0.12; u.armR.rotation.x=1.0+Math.sin(t*8+ph+PI)*(a.big||0.2); u.armR.rotation.z=0.1+Math.sin(t*8)*0.1*(a.big?1:0.3);
    } else if(k==='type'){
      g.position.y=a.by+Math.abs(Math.sin(t*2+ph))*0.01; u.head.rotation.x=0.2+Math.sin(t*1.5)*0.04; u.head.rotation.y=Math.sin(t*0.4+ph)*0.2;
      u.armL.rotation.x=1.1+Math.sin(t*9+ph)*0.15; u.armR.rotation.x=1.1-Math.sin(t*9+ph)*0.15;
    } else if(k==='stir'){
      g.position.y=a.by+Math.abs(Math.sin(t*2+ph))*0.012; u.head.rotation.x=0.18; u.head.rotation.y=Math.sin(t*0.6)*0.2;
      u.armR.rotation.x=1.15+Math.sin(t*4)*0.12; u.armR.rotation.z=-0.2+Math.cos(t*4)*0.2; u.armL.rotation.x=0.5;
    } else if(k==='water'){
      g.position.y=a.by+Math.abs(Math.sin(t*2+ph))*0.01; u.head.rotation.y=Math.sin(t*0.5+ph)*0.3;
      q=0.5+0.5*Math.sin(t*0.9+ph); u.armR.rotation.x=0.9+q*0.4; u.armR.rotation.z=-0.2; if(u.can) u.can.rotation.x=-q*0.9;
    } else if(k==='read'){
      g.position.y=a.by+Math.abs(Math.sin(t*1.6+ph))*0.006; u.head.rotation.x=0.35+Math.sin(t*0.5)*0.03; u.head.rotation.y=Math.sin(t*0.3+ph)*0.15;
      u.armL.rotation.x=1.1; u.armR.rotation.x=1.1; u.armL.rotation.z=0.5; u.armR.rotation.z=-0.5;
      if(Math.sin(t*0.45+ph)>0.9) u.armR.rotation.x=1.5;
    } else if(k==='jog'){
      g.position.y=a.by+Math.abs(Math.sin(t*10+ph))*0.05; q=Math.sin(t*10+ph); u.armL.rotation.x=q*0.9; u.armR.rotation.x=-q*0.9; u.head.rotation.z=Math.sin(t*5)*0.05;
    } else if(k==='sew'){
      g.position.y=a.by+Math.abs(Math.sin(t*2+ph))*0.008; u.head.rotation.x=0.3; u.head.rotation.y=Math.sin(t*0.5+ph)*0.15;
      u.armL.rotation.x=1.2; u.armR.rotation.x=1.2+Math.sin(t*14)*0.05; u.armL.rotation.z=0.3; u.armR.rotation.z=-0.3;
    } else if(k==='carve'){
      g.position.y=a.by+Math.abs(Math.sin(t*2+ph))*0.01; u.head.rotation.x=0.25;
      u.armR.rotation.x=1.2+Math.sin(t*5)*0.25; u.armR.rotation.z=-0.3; u.armL.rotation.x=1.0; u.armL.rotation.z=0.3;
    } else if(k==='mag'){
      u.head.rotation.y=Math.sin(t*0.6+ph)*0.4; u.head.rotation.x=0.15; g.position.y=a.by+Math.abs(Math.sin(t*1.1+ph))*0.012;
      u.armR.rotation.x=1.25+Math.sin(t*0.9+ph)*0.15; u.armR.rotation.z=-0.2+Math.sin(t*0.5)*0.25; u.armL.rotation.x=0.4;
    } else if(k==='knit'){
      g.position.y=a.by+Math.abs(Math.sin(t*2+ph))*0.006; u.head.rotation.x=0.3+Math.sin(t*0.7)*0.05;
      u.armL.rotation.x=1.2+Math.sin(t*6)*0.12; u.armR.rotation.x=1.2-Math.sin(t*6)*0.12; u.armL.rotation.z=0.4; u.armR.rotation.z=-0.4;
    } else if(k==='wave'){
      g.position.y=a.by+Math.abs(Math.sin(t*2+ph))*0.025; u.head.rotation.y=Math.sin(t*0.5+ph)*0.25;
      var wv=Math.sin(t*0.7+ph); if(wv>0.5) u.armR.rotation.z=2.5+Math.sin(t*11)*0.3; else u.armR.rotation.z=0.15+Math.sin(t*3+ph)*0.05; u.armL.rotation.z=-0.15;
    } else if(k==='hop'){
      q=Math.sin(t*2.6+ph); g.position.y=a.by+(q>0.3?(q-0.3)*(a.h||0.12):0); if(u.head) u.head.rotation.x=Math.sin(t*1.7+ph)*0.15;
    } else if(k==='sleep'){
      g.scale.y=(a.sy||1)*(1+Math.sin(t*1.8+ph)*0.03);
    } else if(k==='peck'){
      q=Math.max(0,Math.sin(t*1.6+ph)-0.5); if(u.head) u.head.rotation.x=q*1.4; g.rotation.y=(a.ry||0)+Math.sin(t*0.4+ph)*0.5; g.position.y=a.by+(q>0.4?0:Math.abs(Math.sin(t*0.9+ph))*0.01);
    } else if(k==='bob'){
      g.position.y=a.by+Math.abs(Math.sin(t*(a.f||2)+ph))*(a.h||0.04); if(u.head) u.head.rotation.y=Math.sin(t*0.9+ph)*0.5;
      if(u.armL){ u.armL.rotation.z=-0.3-Math.sin(t*4+ph)*0.3; u.armR.rotation.z=0.3+Math.sin(t*4+ph+1)*0.3; }
      if(u.bulb) u.bulb.visible=Math.sin(t*5)>-0.2;
    } else { /* idle */
      if(u.head){ u.head.rotation.y=Math.sin(t*0.7+ph)*0.4; u.head.rotation.z=Math.sin(t*0.5+ph)*0.08; }
      g.scale.y=(a.sy||1)*(1+Math.sin(t*1.6+ph)*0.015);
    }
    if(u.tail) u.tail.rotation.z=Math.sin(t*(a.tw||5)+ph)*(a.ta||0.5);
    if(u.ears){ var e=Math.sin(t*1.3+ph)*0.15; u.ears[0].rotation.z=0.12+e; u.ears[1].rotation.z=-0.12-e*0.5; }
  }
}
function fin(c,lc,li){
  var g=c.g; if(!c.noGlow) glow(g,0,2.4,1.0,lc||0xffe4bc,li||0.3,8); var t=0;
  g.userData.update=function(dt){ t+=dt; tick(c.L,t,dt); for(var i=0;i<c.fx.length;i++) c.fx[i](t,dt); };
  return g;
}

/* ───────── 공용 소품 ───────── */
function table(g,x,z,w,d,h,topC,legC){ B(g,w,0.06,d,topC,x,h,z); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(s){ B(g,0.06,h,0.06,legC||0x7a5a38,x+s[0]*(w/2-0.06),h/2,z+s[1]*(d/2-0.06)); }); return h+0.03; }
function shelf(g,x0,x1,y,z,c,d){ B(g,x1-x0,0.05,d||0.3,c||0x9c7a4e,(x0+x1)/2,y,z||3.45); B(g,0.05,0.12,0.2,c||0x8a6a44,x0+0.1,y-0.08,z||3.45); B(g,0.05,0.12,0.2,c||0x8a6a44,x1-0.1,y-0.08,z||3.45); }
function books(g,x0,x1,y,z,r,hh){ var x=x0; while(x<x1-0.05){ var w=0.05+r()*0.05, h=(hh||0.26)*(0.75+r()*0.35); B(g,w,h,0.2,BOOKC[Math.floor(r()*BOOKC.length)],x+w/2,y+h/2+0.025,z); x+=w+0.012; } }
function pot(g,x,y,z,c,r){ r=r||0.1; Cy(g,r,r*0.75,r*1.2,c||0xc98a5a,x,y+r*0.6,z,10); }
function plantp(g,x,y,z,r,kind,s){
  var pc=[0xc98a5a,0xe0a070,0xd89ab0,0xe8d8b8,0x9ac0c8][Math.floor(r()*5)], gc=[0x7fb87a,0x6aa870,0x93c98c][Math.floor(r()*3)];
  pot(g,x,y,z,pc,0.1*s);
  if(kind===0){ for(var i=0;i<4;i++){ var a=i/4*PI*2; Sp(g,0.1*s,gc,x+Math.cos(a)*0.06*s,y+0.2*s+(i%2)*0.04,z+Math.sin(a)*0.05*s,0.6,1.3,0.5).rotation.z=Math.cos(a)*0.3; } }
  else if(kind===1){ Cy(g,0.045*s,0.05*s,0.32*s,0x5aa060,x,y+0.28*s,z,8); Sp(g,0.045*s,0x5aa060,x,y+0.44*s,z); Cy(g,0.025*s,0.025*s,0.14*s,0x5aa060,x+0.07*s,y+0.3*s,z,6); Sp(g,0.02*s,0xf080a0,x,y+0.48*s,z); }
  else if(kind===2){ Cy(g,0.008,0.008,0.3*s,0x6fa66a,x,y+0.27*s,z,4); Sp(g,0.07*s,[0xf8a0b8,0xf6d96a,0xffffff,0xe85a7a][Math.floor(r()*4)],x,y+0.45*s,z,1,0.8,1); Sp(g,0.03*s,0xf6d96a,x,y+0.46*s,z-0.04*s); Sp(g,0.08*s,gc,x-0.04*s,y+0.2*s,z,0.7,1.2,0.5); }
  else { Cy(g,0.015,0.02,0.4*s,0x8a6a44,x,y+0.3*s,z,5); Sp(g,0.14*s,gc,x,y+0.55*s,z,1,0.9,0.9); Sp(g,0.09*s,0x93c98c,x+0.08*s,y+0.48*s,z-0.02,1,0.9,0.9); }
}
function hlamp(g,x,y,z,c,s){ s=s||1; Cy(g,0.008,0.008,2.9-y,0x6a5a48,x,(2.9+y)/2,z,4); Sp(g,0.13*s,em(c||0xffc060,0.3),x,y,z,1,0.8,1); }
function floorLamp(g,x,z,c){ Cy(g,0.1,0.1,0.03,0x5a4a3a,x,0.015,z,10); Cy(g,0.015,0.015,1.3,0x5a4a3a,x,0.67,z,5); Cy(g,0.1,0.17,0.24,em(c||0xffe0a8,0.45),x,1.4,z,10); }
function frameArt(g,x,y,z,w,h,seed,fc){ B(g,w+0.1,h+0.1,0.05,fc||0x9c7a4e,x,y,z); pan(g,artTex(seed),w,h,x,y,z-0.03,true); }
function artTex(i){
  i=((i%8)+8)%8; return ct('art'+i,128,96,function(x,w,h){
    var r=mkrng(i*97+5), bg=['#fbe8c8','#d8ecf4','#f4d8dc','#e0f0d0','#faf0b8','#e8dcf4','#f8d8b8','#cfe6ee'][i]; x.fillStyle=bg; x.fillRect(0,0,w,h);
    var cols=['#e85a5a','#5a8ae8','#f0c040','#6ab870','#a070d0','#f08a40','#40b0b0'];
    if(i%3===0){ x.fillStyle='#8ac878'; x.beginPath(); x.ellipse(40,h,70,34,0,0,7); x.fill(); x.fillStyle='#6ab058'; x.beginPath(); x.ellipse(100,h,60,26,0,0,7); x.fill(); x.fillStyle='#f0c040'; x.beginPath(); x.arc(100,24,14,0,7); x.fill(); }
    else if(i%3===1){ for(var j=0;j<9;j++){ x.fillStyle=cols[Math.floor(r()*7)]; x.beginPath(); x.arc(r()*w,r()*h,8+r()*20,0,7); x.fill(); } }
    else { for(var j=0;j<6;j++){ x.strokeStyle=cols[Math.floor(r()*7)]; x.lineWidth=5+r()*6; x.beginPath(); x.moveTo(r()*w,r()*h); x.quadraticCurveTo(r()*w,r()*h,r()*w,r()*h); x.stroke(); } }
  });
}

/* ───────── 창 + 풍경 ───────── */
function viewTex(i){
  i=((i%6)+6)%6; return ct('view'+i,256,192,function(x,w,h){
    var sky=[['#8ccaf4','#d8f0fc'],['#f49a6a','#fcdca0'],['#1a2a5a','#3a4a8a'],['#c0d4e4','#eef4f8'],['#7ac4f0','#cfeefc'],['#e8b080','#f8e4c0']][i];
    var gr=x.createLinearGradient(0,0,0,h); gr.addColorStop(0,sky[0]); gr.addColorStop(1,sky[1]); x.fillStyle=gr; x.fillRect(0,0,w,h);
    var r=mkrng(i*31+3);
    if(i===2){ x.fillStyle='#fff6c8'; for(var s=0;s<30;s++){ x.fillRect(r()*w,r()*h*0.7,2,2); } x.beginPath(); x.arc(190,40,16,0,7); x.fill(); x.fillStyle='#1a2a5a'; x.beginPath(); x.arc(196,36,14,0,7); x.fill(); }
    else if(i===1){ x.fillStyle='#fff0b0'; x.beginPath(); x.arc(70,120,26,0,7); x.fill(); }
    else { x.fillStyle='#fff'; [[50,40],[160,60],[210,30]].forEach(function(p){ x.beginPath(); x.ellipse(p[0],p[1],26,10,0,0,7); x.ellipse(p[0]+14,p[1]-6,16,10,0,0,7); x.fill(); }); }
    if(i===4){ x.fillStyle='#4aa8d8'; x.fillRect(0,120,w,h); x.fillStyle='#fff'; for(var s=0;s<8;s++) x.fillRect(r()*w,128+r()*50,20,2); x.fillStyle='#fff'; x.beginPath(); x.moveTo(150,118); x.lineTo(150,80); x.lineTo(176,118); x.fill(); }
    else { var gc=i===3?['#f4f8fc','#e4eef6']:i===2?['#2a4a4a','#1a3a3a']:i===5?['#c88a50','#a86a38']:['#8ac878','#6ab058'];
      x.fillStyle=gc[0]; x.beginPath(); x.ellipse(60,h,120,60,0,0,7); x.fill(); x.fillStyle=gc[1]; x.beginPath(); x.ellipse(200,h,110,48,0,0,7); x.fill();
      for(var tt=0;tt<4;tt++){ var tx=30+r()*200; x.fillStyle='#7a5a3a'; x.fillRect(tx-3,120,6,26); x.fillStyle=i===3?'#d8e8f0':i===5?'#e8803a':i===2?'#2a6a50':'#4a9a58'; x.beginPath(); x.arc(tx,112,17,0,7); x.fill(); } }
  });
}
function win(c,x,y,w,h,vi){
  var g=new T.Group(), fc=c.wo?0x6a4a2e:0xfff6e8; x=c.X(x); g.position.z=-(c.wo||0); c.g.add(g);
  B(g,w+0.14,h+0.14,0.06,fc,x,y,3.58); pan(g,viewTex(vi==null?c.vw:vi),w,h,x,y,3.54);
  B(g,0.04,h,0.03,fc,x,y,3.5); B(g,w,0.04,0.03,fc,x,y,3.5); B(g,w+0.24,0.05,0.14,fc,x,y-h/2-0.08,3.5);
  var cc=c.pal[3]; B(g,w*0.22,h+0.1,0.05,cc,x-w/2-0.02,y,3.48).rotation.z=0.03; B(g,w*0.22,h+0.1,0.05,cc,x+w/2+0.02,y,3.48).rotation.z=-0.03; B(g,w+0.3,0.05,0.05,0x9c7a4e,x,y+h/2+0.1,3.48);
}
function nameplate(c,x,y,w){
  var th=c.th; sign(c.g,[c.name+'의 '+WORDS[th],TAGS[th]],c.X(x),y,3.6,w||1.5,0.5,{bg:'#'+('000000'+c.pal[3].toString(16)).slice(-6),fg:'#ffffff',size:0.15,top:0.3,lh:0.45,border:'#ffffff',bw:5,firstBig:true},0x8a6a44);
}

/* ═════════ 테마 12종 (c: g,L,fx,X,mx,rng,k,v,pal,name,th) ═════════ */
var HOME=[];
// 0 그림방
HOME[0]=function(c){ var g=c.g,X=c.X,v=c.v,r=c.rng;
  var sp=ct('splat'+c.k,160,110,function(x,w,h){ x.fillStyle='#f6eedc'; x.fillRect(0,0,w,h); var cs=['#e85a5a','#5a8ae8','#f0c040','#6ab870','#a070d0','#f08a40']; var rr=mkrng(c.k*13+7); for(var i=0;i<26;i++){ x.fillStyle=cs[Math.floor(rr()*6)]; x.beginPath(); x.arc(rr()*w,rr()*h,3+rr()*13,0,7); x.fill(); } });
  var rug=Fl(g,2.2,1.5,0xffffff,0,0.8,0.014); rug.material=G3_.curveMat(new T.MeshStandardMaterial({map:sp,roughness:1}));
  c.win(1.65,1.85,0.9,0.8); nameplate(c,-0.1,2.4,1.4);
  // 이젤
  var ex=X(v===1?0:-1.6), ez=3.1;
  [-0.3,0.3].forEach(function(s){ Cy(g,0.022,0.022,1.7,0x9c7a4e,ex+s,0.82,ez-0.05,6).rotation.z=-s*0.15; }); Cy(g,0.022,0.022,1.7,0x9c7a4e,ex,0.82,ez+0.3,6).rotation.x=-0.25;
  B(g,1.0,0.8,0.04,0xfffaf0,ex,1.2,ez-0.08); pan(g,artTex(c.k+v*2),0.9,0.7,ex,1.2,ez-0.115,true); B(g,1.05,0.04,0.1,0x9c7a4e,ex,0.78,ez-0.1);
  // 벽 그림
  frameArt(g,X(v===1?-1.7:0.7),1.65,3.55,0.6,0.45,c.k+3); frameArt(g,X(-0.9),1.55,3.55,0.45,0.6,c.k+5);
  if(v===1) frameArt(g,X(1.0),1.2,3.55,0.5,0.4,c.k+1);
  // 세워둔 캔버스
  row(3,2.0,2.4,function(x,i){ var o=B(g,0.5,0.62,0.04,0xfffaf0,X(x)-0.1*i,0.33,3.4-i*0.1); o.rotation.x=-0.18; pan(g,artTex(i+c.k+v),0.44,0.55,X(x)-0.1*i,0.33,3.4-i*0.1-0.04,true).rotation.x=-0.18; });
  // 물감 테이블
  var tx=X(v===2?-2.3:1.0); var ty=table(g,tx,3.15,0.9,0.4,0.55,0xb98a56);
  row(5,-0.32,0.32,function(x,i){ Cy(g,0.05,0.05,0.07,[0xe85a5a,0x5a8ae8,0xf0c040,0x6ab870,0xa070d0][i],tx+x,ty+0.035,3.12,8); Cy(g,0.036,0.036,0.01,[0xe85a5a,0x5a8ae8,0xf0c040,0x6ab870,0xa070d0][(i+2)%5],tx+x,ty+0.075,3.12,8); });
  Cy(g,0.06,0.05,0.16,0xdfe8ee,tx-0.1,ty+0.08,3.28,8); [0,1,2].forEach(function(i){ Cy(g,0.008,0.008,0.22,0x9c7a4e,tx-0.1+(i-1)*0.025,ty+0.2,3.28,4).rotation.z=(i-1)*0.15; });
  Sp(g,0.14,0xf0d8a8,tx+0.2,0.7,3.5,1,0.15,1); // 팔레트(벽쪽)
  if(v===2){ var bz=Cy(g,0.14,0.16,0.4,0xe8e0d0,X(1.7),0.4,3.2,10); Sp(g,0.16,0xe8e0d0,X(1.7),0.62,3.2); Sp(g,0.05,0xe8e0d0,X(1.7),0.7,3.07); } // 흉상
  floaters(c,'✦','#f0c040',ex,1.6,2.9,2,0.14);
  var ps=reg(c,person({shirt:pick(SHIRT,r),pants:0x6a7a98,hair:pick(HAIR,r),skin:pick(SKIN,r),hat:'beret',hatC:c.pal[3],apron:0xf4f0e8,s:0.92}),-0.55,0,2.95,{k:'paint'},0.6);
  var br=new T.Group(); Cy(br,0.012,0.012,0.18,0x9c7a4e,0,0,0,4); Sp(br,0.025,0xe85a5a,0,0.1,0); hold(ps,'armR',br,-0.3,-0.04);
  if(c.pet===0) reg(c,cat(0xf0a860),X(2.3)<0?-2.3:2.3,0,0.4,{k:'idle'},0); else reg(c,hamster(0xe8c890),tx+0.35,ty,3.15,{k:'idle'},0);
  if(c.two) reg(c,person({shirt:pick(SHIRT,r),skirt:0x8a6a98,hair:pick(HAIR,r),style:'long',s:0.8}),2.35,0,1.7,{k:'idle'},-0.8);
};
// 1 음악방
HOME[1]=function(c){ var g=c.g,X=c.X,v=c.v,r=c.rng;
  c.win(v===1?-1.6:1.6,1.9,0.8,0.7); nameplate(c,v===1?1.0:-0.5,2.55,1.4);
  // 스피커 + 악보 + 레코드
  [[-2.35],[2.35]].forEach(function(p,i){ var x=X(p[0]); B(g,0.45,0.9,0.4,0x3a3a44,x,0.45,3.35); Cy(g,0.14,0.14,0.04,0x6a6a78,x,0.62,3.14,12).rotation.x=PI/2; Cy(g,0.07,0.07,0.04,0x6a6a78,x,0.25,3.14,10).rotation.x=PI/2; Sp(g,0.04,em(0xff6a6a,0.8),x+0.15,0.8,3.14); });
  sign(g,['♪ ♬ ♪','도 레 미 파 솔'],X(1.0),1.35,3.58,1.0,0.7,{bg:'#fffaf0',fg:'#4a3a5a',size:0.13,top:0.3,lh:0.4,border:'#c8b898',bw:5},0xb89860);
  row(3,0,2,function(x,i){ Cy(g,0.17,0.17,0.02,0x2a2a30,X(-1.5+x*0.4),2.3-i*0.01,3.55,16).rotation.x=PI/2; Cy(g,0.05,0.05,0.025,[0xe85a5a,0x5a8ae8,0xf0c040][i],X(-1.5+x*0.4),2.3-i*0.01,3.54,10).rotation.x=PI/2; });
  var px=X(v===1?-0.2:-1.0);
  if(v!==2){ // 업라이트 피아노
    B(g,1.5,1.1,0.5,0x4a3a38,px,0.6,3.3); B(g,1.56,0.06,0.56,0x5a4a46,px,1.18,3.3); B(g,1.3,0.1,0.18,0xfdfaf2,px,0.76,3.0); row(14,-0.6,0.6,function(x,i){ if(i%7!==2&&i%7!==6) B(g,0.04,0.08,0.12,0x222222,px+x+0.04,0.82,2.98); });
    B(g,1.35,0.5,0.03,0x5a4a46,px,0.5,3.04); B(g,0.5,0.4,0.03,0xfffdf4,px,1.05,3.1).rotation.x=-0.3; stoolMk(g,px,2.65,0.42);
  } else { // 키보드 + DJ 턴테이블
    table(g,px,3.2,1.5,0.5,0.7,0x3a3a44,0x2a2a30); B(g,1.2,0.07,0.28,0x22222a,px,0.78,3.15); row(12,-0.5,0.5,function(x){ B(g,0.06,0.02,0.2,0xfdfaf2,px+x,0.83,3.15); }); Cy(g,0.15,0.15,0.03,0x1a1a20,px+0.4,0.76,3.4,14); Sp(g,0.05,em(0x6aeaff,0.8),px-0.5,0.82,3.35);
  }
  var gx=X(v===1?1.5:1.55);
  if(v===1){ // 드럼
    Cy(g,0.22,0.22,0.3,0xd85a5a,gx,0.5,3.0,14); Cy(g,0.25,0.25,0.04,0xe8e0d0,gx,0.66,3.0,14); Cy(g,0.16,0.16,0.24,0x5a8ae8,gx-0.38,0.85,3.1,12); Cy(g,0.16,0.16,0.24,0x5a8ae8,gx+0.38,0.85,3.1,12); Cy(g,0.19,0.19,0.03,0xe8d070,gx-0.62,1.15,3.2,14); Cy(g,0.02,0.02,1.1,0x8a8a98,gx-0.62,0.58,3.2,5); Cy(g,0.17,0.17,0.03,0xe8d070,gx+0.62,1.0,3.2,14); Cy(g,0.02,0.02,0.9,0x8a8a98,gx+0.62,0.5,3.2,5);
  } else { // 기타 스탠드
    Sp(g,0.14,0xc8803a,gx,0.55,3.3,1,1.2,0.4); Sp(g,0.1,0xc8803a,gx,0.78,3.3,1,1,0.4); Cy(g,0.02,0.02,0.5,0x6a4a30,gx,1.15,3.3,5); Sp(g,0.035,0x2a2020,gx,0.55,3.2); B(g,0.05,0.12,0.03,0x6a4a30,gx,1.45,3.3); Cy(g,0.015,0.015,0.55,0x8a8a98,gx-0.2,0.28,3.3,4).rotation.z=0.3; Cy(g,0.015,0.015,0.55,0x8a8a98,gx+0.2,0.28,3.3,4).rotation.z=-0.3;
  }
  floaters(c,'♪','#e85a8a',X(-0.2),1.3,2.9,3,0.22); floaters(c,'♬','#5a8ae8',X(0.8),1.2,2.9,2,0.22);
  var inst=new T.Group(); Sp(inst,0.11,0xc8803a,0,0,0,1,1.2,0.35); Cy(inst,0.015,0.015,0.4,0x6a4a30,0,0.3,0,5); Sp(inst,0.03,0x2a2020,0,0,-0.05);
  var pp=person({shirt:pick(SHIRT,r),pants:0x4a5a78,hair:pick(HAIR,r),skin:pick(SKIN,r),hat:v===2?'band':null,hatC:0xe85a5a,glasses:r()<0.4,s:0.92});
  if(v===0){ reg(c,pp,-0.0,0.0,2.7,{k:'play'},0.5); inst.position.set(0,0.38,-0.15); inst.rotation.z=0.6; pp.add(inst); pp.userData.armR.rotation.x=1; }
  else if(v===1){ reg(c,pp,1.5,0,3.45,{k:'play',big:0.6},0); }
  else reg(c,pp,-1.0,0,3.5,{k:'play'},0);
  if(c.pet===1) reg(c,dog(0xd9a35c,0xb87a3a),X(-2.0)<0?-1.9:1.9,0,0.2,{k:'idle',tw:8},0.5); else reg(c,bird(0xf0d048,0xe8a830),px,v===2?0.95:1.28,v===2?3.4:3.3,{k:'bob',h:0.03,f:3},0);
  if(c.two) reg(c,person({shirt:pick(SHIRT,r),skirt:0x9a7ab0,hair:pick(HAIR,r),style:'tail',s:0.8}),X(2.3)<0?-2.3:2.3,0,2.2,{k:'bob',h:0.03,f:3},-0.6);
};
function stoolMk(g,x,z,h){ Cy(g,0.17,0.17,0.07,0x6a4a38,x,h,z,12); Cy(g,0.03,0.03,h,0x5a4a3a,x,h/2,z,6); }
// 2 정원
HOME[2]=function(c){ var g=c.g,X=c.X,v=c.v,r=c.rng;
  c.win(-0.1,2.0,0.9,0.8,c.vw); nameplate(c,-1.6,2.55,1.3);
  // 선반(씨앗 + 화분)
  row(2,0,1,function(_,i){ var y=1.1+i*0.55; shelf(g,X(1.0),X(2.5),y,3.45,0x9c7a4e); row(5,1.2,2.4,function(x,j){ plantp(g,X(x),y+0.025,3.45,r,(i+j)%4,0.8); }); });
  // 씨앗 봉투 선반
  shelf(g,X(-2.5),X(-0.9),1.5,3.45,0xb98a56); row(6,-2.35,-1.05,function(x,i){ var o=B(g,0.15,0.2,0.03,[0xf8e0a0,0xf8c0c0,0xc0e8b8,0xc0d8f0][i%4],X(x),1.63,3.4); o.rotation.z=(i%3-1)*0.1; Sp(g,0.03,[0xe85a5a,0xf0c040,0x6ab870][i%3],X(x),1.65,3.38); });
  // 바닥 화분
  row(8,-2.4,2.4,function(x,i){ if(Math.abs(x-X(1.0))<0.01) return; plantp(g,x,0,3.35+((i*3)%3)*0.05,r,(i+c.k)%4,[1.3,1,1.5][i%3]); });
  // 온실 코너
  var gx=X(v===1?-1.9:1.9);
  if(v!==2){ [-1,1].forEach(function(sx){ [-1,1].forEach(function(sz){ B(g,0.05,1.5,0.05,0xf4f0e0,gx+sx*0.6,0.75,3.0+sz*0.0+ (sz>0?0.5:0)); }); }); B(g,1.25,1.5,0.02,gl(0xd6f0e0,0.28),gx,0.75,2.98); B(g,0.02,1.5,0.55,gl(0xd6f0e0,0.28),gx-0.6,0.75,3.25); B(g,0.02,1.5,0.55,gl(0xd6f0e0,0.28),gx+0.6,0.75,3.25); B(g,1.3,0.05,0.6,0xf4f0e0,gx,1.52,3.25);
    plantp(g,gx-0.25,0,3.3,r,3,1.5); plantp(g,gx+0.25,0,3.3,r,2,1.4); Sp(g,0.04,em(0xffe8a0,0.9),gx,1.4,3.2); }
  else { row(4,-1.0,1.0,function(x,i){ Sp(g,0.2,[0x7fb87a,0x6aa870][i%2],X(x),1.7+((i*5)%3)*0.25,3.52,1,1,0.4); }); Sp(g,0.3,0x6aa870,X(-2.2),1.4,3.5,1,2.2,0.4); }
  // 물뿌리개 + 흙/양동이
  var wc=new T.Group(); Cy(wc,0.09,0.1,0.16,0x6aa0c8,0,0.08,0,10); Cy(wc,0.012,0.012,0.2,0x6aa0c8,0.14,0.14,0,4).rotation.z=-1.0; Cy(wc,0.03,0.04,0.03,0x6aa0c8,0.25,0.22,0,8); Tr(wc,0.07,0.012,0x6aa0c8,-0.05,0.2,0,PI).rotation.z=0; wc.position.set(X(0.9),0,3.0); g.add(wc);
  var gp=person({shirt:pick(SHIRT,r),pants:0x6a8a58,hair:pick(HAIR,r),skin:pick(SKIN,r),hat:'straw',hatC:c.pal[3],apron:0x8ab070,s:0.92});
  var can=new T.Group(); Cy(can,0.08,0.09,0.15,0xd8a050,0,0,0,10); Cy(can,0.01,0.01,0.2,0xd8a050,0,0.06,-0.12,4).rotation.x=-1.1; can.position.set(0,-0.3,-0.03); gp.userData.armR.add(can); gp.userData.can=can;
  reg(c,gp,v===1?0.3:-0.4,0,2.95,{k:'water'},0.3);
  // 물방울
  var dr=[]; for(var i=0;i<4;i++){ dr.push(Sp(g,0.02,em(0x8ac8f0,0.6),0,0,0)); }
  c.fx.push(function(t){ var p=gp.position; for(var i=0;i<4;i++){ var q=(t*0.9+i/4)%1; dr[i].position.set(p.x+(-0.2*c.mx)*0.8-q*0.1*c.mx,0.55-q*0.5,p.z-0.35); dr[i].visible=Math.sin(t*0.9+gp.userData.ai.ph)>0.1; } });
  if(c.pet===2) reg(c,rabbit(0xf4ece4),X(-1.0),0,2.95,{k:'hop',h:0.1},0); else reg(c,bird(0x7ac0e8,0x4a90c8),X(-2.0),1.75,3.4,{k:'peck',ry:0.2},0.2);
  if(c.two) reg(c,cat(0xa09080),X(2.3)<0?-2.3:2.3,0,0.4,{k:'sleep'},0);
};
// 3 연구실
HOME[3]=function(c){ var g=c.g,X=c.X,v=c.v,r=c.rng;
  // 칠판
  var cb=ct('chalk',512,320,function(x,w,h){ x.fillStyle='#2e4a3e'; x.fillRect(0,0,w,h); x.fillStyle='#e8f0e0'; x.font='700 56px system-ui,sans-serif'; x.textAlign='center'; x.fillText('E = mc²',200,90); x.font='500 40px system-ui,sans-serif'; x.fillText('a² + b² = c²',210,160); x.fillText('H₂O  CO₂  π≈3.14',230,225); x.strokeStyle='#e8f0e0'; x.lineWidth=3; x.beginPath(); x.arc(420,90,40,0,7); x.moveTo(380,90); x.lineTo(460,90); x.moveTo(420,50); x.lineTo(420,130); x.stroke(); x.beginPath(); x.moveTo(320,250); x.quadraticCurveTo(400,170,480,260); x.stroke(); });
  B(g,2.3,1.5,0.06,0x9c7a4e,X(-1.3),1.8,3.58); pan(g,cb,2.16,1.36,X(-1.3),1.8,3.54,true);
  c.win(1.6,1.9,0.8,0.7); nameplate(c,1.6,2.55,1.3);
  // 실험 테이블
  var tx=X(0.3), ty=table(g,tx,3.15,1.7,0.5,0.7,0xe8e4dc,0x8a8a98);
  var lq=[0xe85a8a,0x5ae8a8,0x8a6af0,0xf0c040];
  row(4,-0.65,-0.05,function(x,i){ Cy(g,0.07,0.07,0.2,gl(),tx+x,ty+0.1,3.15,10); Cy(g,0.065,0.065,0.12,lq[(i+c.k)%4],tx+x,ty+0.07,3.15,10); });
  // 플라스크
  Sp(g,0.1,gl(0xd6eef5,0.45),tx+0.2,ty+0.1,3.2); Sp(g,0.085,lq[(c.k+1)%4],tx+0.2,ty+0.08,3.2,1,0.7,1); Cy(g,0.03,0.03,0.12,gl(),tx+0.2,ty+0.24,3.2,8);
  // 현미경
  B(g,0.16,0.03,0.2,0x4a4a58,tx+0.6,ty+0.015,3.2); Cy(g,0.03,0.03,0.3,0xe8e8f0,tx+0.64,ty+0.17,3.25,8).rotation.x=0.4; Cy(g,0.025,0.025,0.18,0x4a4a58,tx+0.6,ty+0.2,3.14,8); B(g,0.14,0.02,0.1,0x4a4a58,tx+0.6,ty+0.1,3.16);
  // 기포
  var bub=[]; for(var i=0;i<3;i++) bub.push(Sp(g,0.02,gl(0xffffff,0.7),tx-0.65+i*0.18,ty,3.15)); c.fx.push(function(t){ for(var i=0;i<3;i++){ var q=(t*0.6+i/3)%1; bub[i].position.y=ty+0.12+q*0.3; bub[i].position.x=tx-0.65+(i%2?0.18:0)+Math.sin(q*9)*0.01; bub[i].visible=true; } });
  // 지구본 + 별자리
  var gx=X(v===1?-2.3:2.1); Cy(g,0.14,0.18,0.04,0x6a4a30,gx,0.03,3.05,10); Cy(g,0.015,0.015,0.9,0x6a4a30,gx,0.5,3.05,5); var gb=Sp(g,0.22,0x5aa8e0,gx,1.0,3.05); Sp(g,0.08,0x7ac878,gx+0.1,1.05,2.85,1.3,1,0.5); Sp(g,0.06,0x7ac878,gx-0.1,0.95,2.87,1,1.4,0.5); Sp(g,0.05,0x7ac878,gx,1.12,2.88);
  c.fx.push(function(t){ gb.rotation.y=t*0.5; });
  if(v===1){ Cy(g,0.03,0.03,1.4,0x8a8a98,X(2.1),0.9,3.2,6).rotation.x=0.4; Cy(g,0.07,0.06,0.7,0xf4f4f8,X(2.1),1.6,2.9,10).rotation.x=0.55; }
  if(v===2){ Cy(g,0.05,0.12,0.9,0xd8d8e8,X(2.1),0.5,3.2,10); Sp(g,0.14,em(0xa0d0ff,0.8),X(2.1),1.05,3.2); }
  // 로봇 + 사람
  reg(c,robot(pick([0xaab8c8,0xe8a870,0x9ad0a8],r)),X(-2.0)<0?-1.9:1.9,0,1.0,{k:'bob',h:0.03,f:2.5},0.4);
  var sc=person({shirt:0xfdfdfd,pants:0x5a6a88,hair:pick(HAIR,r),skin:pick(SKIN,r),glasses:true,style:r()<0.5?'tail':'short',s:0.92});
  var fl=new T.Group(); Sp(fl,0.05,0xe85a8a,0,0,0,1,1.2,1); hold(sc,'armR',fl,-0.27,0);
  reg(c,sc,0.0,0,2.78,{k:'stir'},0.0).position.x=tx+0.1;
  if(c.pet===3) reg(c,hamster(0xd8c0a0),tx-0.8,ty,3.3,{k:'idle'},0); else reg(c,cat(0x808898),X(-0.2)*0+X(-2.3),0,1.2,{k:'idle'},0.3);
  if(c.two) reg(c,bird(0xf8f8f8,0xe0e0e8,0xf0a030),tx+0.3,ty+0.0,3.3,{k:'peck'},0);
};
// 4 서재
HOME[4]=function(c){ var g=c.g,X=c.X,v=c.v,r=c.rng;
  // 대형 책장(양쪽)
  function shelfWall(x0,x1,rows){ B(g,x1-x0,2.6,0.34,0x7a5a38,(x0+x1)/2,1.3,3.45); for(var i=0;i<rows;i++){ var y=0.2+i*0.52; B(g,x1-x0-0.1,0.04,0.3,0x9c7a4e,(x0+x1)/2,y,3.4); books(g,x0+0.08,x1-0.08,y,3.3,r,0.4); } }
  shelfWall(X(-2.55),X(-0.9),5); if(v!==2) shelfWall(X(1.2),X(2.55),5);
  c.win(v===2?1.5:0.15,1.9,0.8,0.8); nameplate(c,v===2?-0.1:0.15,2.55,1.1);
  // 책탑
  [[0.3,0],[0.0,1],[1.2,2]].forEach(function(p,j){ var x=X(v===1?-0.55:0.55+p[0]*0.0+(j?0.4*j:0)), n=6+Math.floor(r()*6)+j*2, y=0; if(v===2&&j===2) return; for(var i=0;i<n;i++){ var h=0.06+r()*0.05, w=0.34-i*0.012+r()*0.06; B(g,w,h,0.26,BOOKC[(i+j*3+c.k)%8],x+(r()-0.5)*0.05,y+h/2,3.15+j*0.0).rotation.y=(r()-0.5)*0.4; y+=h; } });
  [1.9,-1.9].forEach(function(xx,j){ var x=X(j?-2.2:2.2), y=0; for(var i=0;i<8+j*3;i++){ var h=0.07+r()*0.05; B(g,0.38-i*0.01,h,0.28,BOOKC[(i*3+j)%8],x+(r()-0.5)*0.05,y+h/2,0.6+j*1.4).rotation.y=(r()-0.5)*0.5; y+=h; } });
  // 안락의자
  var ax=X(v===1?1.0:-0.2), az=3.0;
  B(g,0.8,0.35,0.7,c.pal[3],ax,0.3,az); B(g,0.8,0.7,0.15,c.pal[3],ax,0.75,az+0.3); B(g,0.14,0.45,0.7,c.pal[3],ax-0.45,0.4,az); B(g,0.14,0.45,0.7,c.pal[3],ax+0.45,0.4,az); Sp(g,0.3,0xfff4e0,ax,0.5,az-0.02,1.1,0.3,0.9);
  // 차 탁자
  var tx=X(v===1?-0.3:0.7); var ty=table(g,tx,2.95,0.4,0.4,0.42,0xb98a56); Cy(g,0.05,0.04,0.07,0xfdfaf2,tx,ty+0.035,2.95,8); Cy(g,0.07,0.07,0.01,0xfdfaf2,tx,ty+0.005,2.95,10); Cy(g,0.07,0.06,0.09,0xe8d0a0,tx+0.1,ty+0.05,3.0,8);
  var st=[]; for(var i=0;i<3;i++) st.push(Sp(g,0.02,gl(0xffffff,0.6),tx,ty+0.1,2.95)); c.fx.push(function(t){ for(var i=0;i<3;i++){ var q=(t*0.4+i/3)%1; st[i].position.set(tx+Math.sin(q*8+i)*0.02,ty+0.1+q*0.25,2.95); } });
  floorLamp(g,X(v===1?2.0:-2.25),2.9,0xffe0a8);
  var pr=person({shirt:pick(SHIRT,r),pants:0x6a5a78,hair:pick(HAIR,r),skin:pick(SKIN,r),glasses:true,style:r()<0.5?'bun':'short',s:0.82});
  var bk=B(pr,0.22,0.03,0.17,c.pal[3]===0xe0b040?0xc85a5a:0x5a7ab8,0,0.45,-0.2); bk.rotation.x=-0.6; B(pr,0.2,0.032,0.015,0xf8f0e0,0,0.452,-0.2).rotation.x=-0.6;
  reg(c,pr,v===1?1.0:-0.2,0.28,2.93,{k:'read'},0);
  reg(c,cat(pick([0xf0a860,0x686878,0xe8e0d0],r)),X(v===1?-0.3:0.6),v===1?0.0:0.0,v===1?3.4:3.4,{k:'sleep'},0).position.y=0.0;
  if(c.two) reg(c,person({shirt:pick(SHIRT,r),skirt:0x7a6a98,hair:pick(HAIR,r),style:'long',s:0.78}),2.3,0,1.9,{k:'read'},-0.7);
};
// 5 게임방
HOME[5]=function(c){ var g=c.g,X=c.X,v=c.v,r=c.rng;
  var cv=document.createElement('canvas'); cv.width=48; cv.height=36; var cx=cv.getContext('2d'); var stex=K.unmirror(new T.CanvasTexture(cv));
  var gr=mkrng(c.k+41), t0=0, inv=[]; for(var i=0;i<12;i++) inv.push({x:gr()*40,y:gr()*18});
  function draw(t){ cx.fillStyle='#10143a'; cx.fillRect(0,0,48,36); var s=Math.floor(t*2)%2; cx.fillStyle=['#6aeaa8','#f0c040','#e85a8a','#5ac8f0'][c.k%4]; for(var i=0;i<12;i++){ var a=inv[i], ox=(i%4)*10+3+(s?2:0), oy=4+Math.floor(i/4)*7; cx.fillRect(ox,oy,5,3); cx.fillRect(ox-1,oy+3,2,1); cx.fillRect(ox+4,oy+3,2,1); } cx.fillStyle='#fff'; cx.fillRect(22+Math.floor(Math.sin(t*1.5)*10),31,5,2); cx.fillRect(24+Math.floor(Math.sin(t*1.5)*10),29,1,2); stex.needsUpdate=true; }
  draw(0);
  var tx=X(v===1?1.3:-0.4), tvw=1.3;
  B(g,1.5,0.55,0.5,0x6a5a4a,tx,0.28,3.3); B(g,tvw+0.14,0.95,0.2,0x2a2a30,tx,1.28,3.3); pan(g,stex,tvw,0.84,tx,1.28,3.19); stex._m.transparent=false;
  Cy(g,0.04,0.04,0.02,em(0x6aeaa8,0.9),tx+0.6,0.85,3.04,6);
  // 콘솔 + 컨트롤러
  B(g,0.4,0.07,0.28,0xd8d4cc,tx-0.4,0.6,3.1); B(g,0.12,0.02,0.18,0x4a4a58,tx-0.4,0.64,3.08); B(g,0.18,0.04,0.1,0xe85a5a,tx+0.25,0.58,3.05); Sp(g,0.03,0xf0c040,tx+0.18,0.61,3.03);
  // LED 스트립
  B(g,5.2,0.04,0.04,em(c.k%2?0xff6ac8:0x6ac8ff,0.9),0,2.78,3.52);
  c.win(v===1?-1.9:1.8,1.9,0.7,0.6); nameplate(c,v===1?-0.4:1.0,2.35,1.3);
  // 트로피 선반 + 포스터
  shelf(g,X(v===1?-2.5:1.0),X(v===1?-1.3:2.5),1.1,3.45,0xd8d0c0); row(4,0,1,function(_,i){ var x=X(v===1?-2.3+i*0.35:1.3+i*0.35); Cy(g,0.05,0.04,0.12,0xe8c040,x,1.19,3.45,8); Sp(g,0.07,0xe8c040,x,1.3,3.45,1,0.8,1); Cy(g,0.07,0.07,0.04,0x6a4a30,x,1.15,3.45,8); });
  var hm=ct('heart',32,32,function(x){ x.fillStyle='#fff0c8'; x.fillRect(0,0,32,32); x.fillStyle='#e85a5a'; [[8,8,6,6],[18,8,6,6],[6,12,20,8],[8,20,16,4],[12,24,8,4]].forEach(function(q){ x.fillRect(q[0],q[1],q[2],q[3]); }); });
  B(g,0.7,0.7,0.04,0x3a3a44,X(v===1?1.7:-1.7),1.6,3.58); pan(g,hm,0.6,0.6,X(v===1?1.7:-1.7),1.6,3.54);
  // 빈백 + 과자더미
  var bx=X(v===1?-0.3:0.7)*0+X(-0.0)+tx*0, bbx=tx+(v===1?-0.2:0.3);
  Sp(g,0.34,[0x6a8ae8,0xe86a8a,0x6ac898,0xf0a040][c.k%4],tx*0.0+X(v===1?1.0:-1.9),0.26,v===1?3.0:3.05,1,0.75,1);
  [0,1,2,3,4,5].forEach(function(i){ B(g,0.14,0.2,0.04,[0xe85a5a,0xf0c040,0x5ac8f0][i%3],X(-2.3)+0.15*(i%3),0.1+Math.floor(i/3)*0.2,3.45).rotation.z=(i%2-0.5)*0.3; });
  [0,1,2].forEach(function(i){ Cy(g,0.035,0.035,0.11,[0xe85a5a,0x5ac8f0,0x6ac898][i],X(-2.1)+i*0.09,0.06,3.2,8); });
  if(v===2){ B(g,0.6,1.5,0.5,0x3a3a50,X(2.0),0.75,3.3); B(g,0.5,0.4,0.03,em(0x6aeaff,0.7),X(2.0),1.15,3.04); B(g,0.5,0.12,0.2,0xe85a5a,X(2.0),0.7,3.1); }
  var gp=person({shirt:pick(SHIRT,r),pants:0x3a4a68,hair:pick(HAIR,r),skin:pick(SKIN,r),hat:'band',hatC:0xe85a5a,s:0.9,glasses:r()<0.4});
  var jy=B(gp,0.12,0.04,0.08,0x2a2a30,0,0.3,-0.2);
  reg(c,gp,v===1?1.0:-1.9,0.3,v===1?2.85:2.9,{k:'type'},0);
  c.fx.push(function(t){ if(Math.floor(t*4)!==t0){ t0=Math.floor(t*4); draw(t); } });
  if(c.pet===0) reg(c,cat(pick([0x686878,0xf0a860],r)),X(-1.2),0,3.3,{k:'sleep'},0); else reg(c,dog(0xd9a35c,0xb87a3a),X(2.1)<0?-2.1:2.1,0,0.5,{k:'idle',tw:8},0.4);
  if(c.two) reg(c,person({shirt:pick(SHIRT,r),skirt:0x6a7a98,hair:pick(HAIR,r),style:'tail',s:0.78}),X(1.9)<0?-2.3:2.3,0,2.0,{k:'bob',h:0.03,f:3},-0.5);
};
// 6 주방
HOME[6]=function(c){ var g=c.g,X=c.X,v=c.v,r=c.rng;
  // 조리대/가스레인지
  var cx0=X(-1.2); B(g,2.2,0.85,0.55,0xf4f0e8,cx0,0.42,3.3); B(g,2.3,0.06,0.62,0x9a8a7a,cx0,0.88,3.3);
  row(2,0,1,function(_,i){ var x=cx0-0.5+i*0.6; Cy(g,0.14,0.14,0.02,0x2a2a30,x,0.92,3.3,14); });
  Cy(g,0.17,0.17,0.2,0xa8b0b8,cx0-0.5,1.03,3.3,14); Cy(g,0.18,0.18,0.03,0x8a929a,cx0-0.5,1.14,3.3,14); Cy(g,0.14,0.14,0.08,0xd88a5a,cx0+0.1,0.97,3.3,14);
  var sm=[]; for(var i=0;i<3;i++) sm.push(Sp(g,0.04,gl(0xffffff,0.55),0,0,0)); c.fx.push(function(t){ for(var i=0;i<3;i++){ var q=(t*0.5+i/3)%1; sm[i].position.set(cx0-0.5+Math.sin(q*7+i)*0.04,1.2+q*0.6,3.3); sm[i].scale.setScalar(0.8+q*1.5); } });
  B(g,0.9,0.5,0.4,0xb0b8c0,cx0-0.5,2.1,3.4); // 후드
  for(var q=0;q<3;q++) B(g,0.5,0.4,0.03,0xe8e4dc,cx0+0.5+q*0.0,0.42,3.0).visible=false;
  // 걸린 냄비 레일
  B(g,2.2,0.04,0.04,0x6a6a72,X(1.0),2.35,3.4); row(5,0.1,1.9,function(x,i){ var xx=X(x); Cy(g,0.005,0.005,0.2,0x6a6a72,xx,2.25,3.4,3); if(i%2){ Cy(g,0.1,0.1,0.1,[0xb06a4a,0x8a929a][i%3?0:1],xx,2.1,3.4,12); } else { Cy(g,0.13,0.13,0.025,0x4a4a52,xx,2.1,3.4,14); Cy(g,0.012,0.012,0.2,0x4a4a52,xx,2.0,3.4,4); } });
  // 향신료 선반
  shelf(g,X(0.2),X(1.9),1.55,3.45,0xb98a56); row(8,0.35,1.75,function(x,i){ Cy(g,0.045,0.045,0.12,[0xc8903a,0xe85a5a,0x7ab870,0xf0d070,0x8a5a3a][i%5],X(x),1.64,3.42,8); Cy(g,0.05,0.05,0.025,0xf4f0e0,X(x),1.72,3.42,8); });
  shelf(g,X(0.2),X(1.9),1.0,3.45,0xb98a56); row(5,0.4,1.7,function(x,i){ Sp(g,0.09,[0xf0e0b0,0xe89a8a,0xc8e0a8,0xf0c070,0xe8d8c8][i],X(x),1.1,3.4,1,0.6,1); });
  c.win(-0.3,1.9,0.0001,0.0001); // 창 대신 아래
  nameplate(c,0.4,2.7,1.2);
  // 긴 식탁(측면)
  var tz=1.5, ty=table(g,X(2.35),tz,0.6,1.9,0.62,0xe8d8b8,0x9c7a4e);
  [0.6,0.95,1.3,1.65,2.0].forEach(function(z,i){ var xx=X(2.35); if(i%2) { Cy(g,0.1,0.1,0.02,0xfdfaf2,xx,ty+0.01,z,12); Sp(g,0.07,[0xf08a4a,0xe85a5a,0xf0d070][i%3],xx,ty+0.05,z,1,0.6,1); } else { Cy(g,0.12,0.1,0.06,0xe8908a,xx,ty+0.03,z,12); Sp(g,0.08,0xf0e0b0,xx,ty+0.06,z,1,0.5,1); } });
  B(g,0.5,0.9,0.04,0xe0e8f0,X(-2.65),1.0,1.0).visible=false;
  // 냉장고
  B(g,0.8,1.9,0.6,0xe4eef4,X(2.15),0.95,3.28)
    .visible=(v!==1); if(v===1){ B(g,0.8,1.9,0.6,0xf4d4c4,X(2.15),0.95,3.28); }
  if(v!==1){ B(g,0.02,0.4,0.03,0x8a929a,X(2.15)-0.3*c.mx,1.4,3.0); }
  // 빵/요리
  if(v===2){ Sp(g,0.16,0xd9a35c,X(-0.1),0.98,3.45,1.5,0.7,1); }
  var ch=person({shirt:0xfdfdfd,apron:c.pal[3],hat:'chef',hair:pick(HAIR,r),skin:pick(SKIN,r),pants:0x4a4a58,s:0.9});
  var sp=new T.Group(); Cy(sp,0.012,0.012,0.3,0xb89050,0,0,0,4); Sp(sp,0.04,0xb89050,0,0.17,0,1,1,0.4); hold(ch,'armR',sp,-0.3,-0.04);
  reg(c,ch,-1.7*(c.mx)*0-0.0+(-0.5*1)*0+(cx0*c.mx-0.5)*0+(-0.7),0,2.88,{k:'stir'},0).position.x=cx0-0.55*0+0.0;
  reg(c,dog(0xf4e8d8,0xb88a5a),X(0.2),0,2.95,{k:'idle',tw:9},0);
  if(c.two) reg(c,rabbit(0xe8d8c8),X(-2.3),0,0.5,{k:'hop'},0.5);
};
// 7 낚시방
HOME[7]=function(c){ var g=c.g,X=c.X,v=c.v,r=c.rng;
  // 수족관
  var ax=X(v===1?1.2:-0.2), ay=0.75; B(g,1.7,0.7,0.5,0x6a4a30,ax,0.35,3.3); B(g,1.8,0.05,0.6,0x8a6a44,ax,0.72,3.3);
  B(g,1.6,0.8,0.42,gl(0x8ad0f0,0.32),ax,1.15,3.3); B(g,1.64,0.04,0.46,0x4a4a58,ax,1.57,3.3); B(g,1.5,0.15,0.4,0xe8d8a8,ax,0.82,3.3);
  plantp(g,ax-0.5,0.8,3.3,r,3,0.5); Cy(g,0.015,0.015,0.4,0x4aa860,ax+0.35,1.0,3.35,4); Cy(g,0.015,0.015,0.3,0x4aa860,ax+0.4,0.95,3.3,4); Sp(g,0.1,0x8a8a98,ax+0.0,0.9,3.2,1,0.6,0.8);
  var fish=[]; for(var i=0;i<4;i++){ var f=new T.Group(); Sp(f,0.06,[0xf08a40,0xf0c040,0x6ab8f0,0xe85a8a][(i+c.k)%4],0,0,0,1.5,0.9,0.7); Co(f,0.045,0.07,[0xf08a40,0xf0c040,0x6ab8f0,0xe85a8a][(i+c.k)%4],0.1,0,0,4).rotation.z=-PI/2; Sp(f,0.012,0x2a2020,-0.07,0.02,-0.03); g.add(f); fish.push(f); }
  c.fx.push(function(t){ for(var i=0;i<4;i++){ var q=t*(0.25+i*0.05)+i*1.7, dirn=Math.sin(q); fish[i].position.set(ax+Math.sin(q)*0.6,1.05+Math.sin(q*1.7+i)*0.2+i*0.03,3.15+(i%2)*0.2); fish[i].rotation.y=Math.cos(q)>0?0:PI; fish[i].rotation.z=Math.sin(t*6+i)*0.1; } });
  var bb=[]; for(var i=0;i<3;i++) bb.push(Sp(g,0.018,gl(0xffffff,0.8),ax-0.7,0.9,3.12)); c.fx.push(function(t){ for(var i=0;i<3;i++){ var q=(t*0.5+i/3)%1; bb[i].position.set(ax-0.7+Math.sin(q*9)*0.015,0.9+q*0.65,3.12); } });
  c.win(v===1?-1.6:1.8,1.95,0.9,0.75); nameplate(c,v===1?-1.6:-1.6,2.6,1.2);
  // 낚싯대
  [[-2.3,0.35],[-2.1,0.15],[-1.9,0.05]].forEach(function(p,i){ var x=X(v===1?2.3-i*0.2:p[0]); Cy(g,0.012,0.008,1.9,[0x8a6a44,0x4a6a58,0xc8a060][i],x,0.95,3.5,5).rotation.z=-p[1]*0.5*c.mx; });
  // 물고기 트로피
  B(g,0.9,0.5,0.04,0x8a6a44,X(v===1?2.0:1.0),2.2,3.58)
    .visible=false; var tx=X(v===1?-0.2:0.0); // 벽 트로피
  var fx=X(v===1?-0.2:0.2); B(g,0.9,0.5,0.04,0x8a6a44,fx,2.25,3.58); Sp(g,0.2,0x7aa8c8,fx,2.25,3.54,1.5,0.8,0.3); Co(g,0.14,0.2,0x7aa8c8,fx+0.32*c.mx,2.25,3.54,4).rotation.z=PI/2*c.mx*-1; Sp(g,0.025,0x2a2020,fx-0.2*c.mx,2.3,3.5);
  // 그물, 양동이
  Tr(g,0.18,0.015,0x8a6a44,X(-2.3),0.8,3.0).rotation.y=0.3; Cy(g,0.012,0.012,1.0,0x8a6a44,X(-2.3),0.3,3.0,4); Cy(g,0.14,0.11,0.24,0x4a8ac0,X(-2.0),0.12,2.9,10); Sp(g,0.05,0xf0a060,X(-2.0)-0.03,0.26,2.88,1.6,0.8,0.7);
  // 배 모형
  shelf(g,X(v===1?-2.5:0.6),X(v===1?-1.0:2.3),1.35,3.45,0x9c7a4e); var bx=X(v===1?-1.7:1.5); B(g,0.55,0.12,0.18,0x9c6a3a,bx,1.45,3.45); B(g,0.18,0.1,0.16,0x9c6a3a,bx+0.3*c.mx,1.46,3.45); Cy(g,0.012,0.012,0.4,0x6a4a30,bx,1.7,3.45,4); B(g,0.25,0.28,0.01,0xfdfaf2,bx+0.1*c.mx,1.72,3.45);
  var fp=person({shirt:0x6a9ac8,pants:0x6a7a58,hair:pick(HAIR,r),skin:pick(SKIN,r),hat:'cap',hatC:0xe8c040,s:0.9,beard:v===2?0x8a6a50:0});
  var rod=new T.Group(); Cy(rod,0.01,0.007,0.8,0x8a6a44,0,0.1,-0.35,5).rotation.x=-1.0; hold(fp,'armR',rod,-0.28,0);
  reg(c,fp,v===1?-0.3:1.0*0+0.5,0,2.9,{k:'paint'},0.3).position.x=ax+(v===1?-1.2:1.2);
  if(c.pet===0) reg(c,cat(0xf0a860),ax,1.58,3.3,{k:'idle'},0); else reg(c,hamster(0xd8c0a0),X(2.0)<0?-2.0:2.0,0.0,1.0,{k:'idle'},0.5);
  if(c.two) reg(c,bird(0xf8f8f8,0xe8e8f0,0xf0a030),X(-2.0),0.26,2.9,{k:'peck'},0);
};
// 8 꿈나라
HOME[8]=function(c){ var g=c.g,X=c.X,v=c.v,r=c.rng;
  var bx=X(v===1?-0.9:0.0), bz=3.15;
  B(g,2.0,0.3,1.0,0x8a6a4a,bx,0.18,bz+0.0); B(g,2.0,0.9,0.1,0x8a6a4a,bx,0.7,3.62-0.05); B(g,2.0,0.4,0.1,0x8a6a4a,bx,0.35,bz-0.5); B(g,1.9,0.22,0.92,0xfdf8f0,bx,0.4,bz);
  B(g,1.95,0.12,0.7,c.pal[3],bx,0.55,bz-0.15); Sp(g,0.05,0xfdf8f0,bx,0.5,bz-0.52,0,0,0).visible=false;
  Sp(g,0.22,0xfff6e8,bx+0.55*c.mx,0.6,bz+0.2,1.2,0.5,0.9); Sp(g,0.2,0xe8d8f8,bx+0.8*c.mx,0.58,bz+0.15,1.0,0.5,0.8);
  var sl=sleeper(pick(SKIN,r),pick(HAIR,r)); sl.position.set(bx-0.5*c.mx,0.68,bz+0.15); sl.scale.setScalar(0.8); g.add(sl);
  var bl=B(g,1.2,0.16,0.88,c.pal[3],bx+0.35*c.mx,0.6,bz-0.0); c.fx.push(function(t){ bl.scale.y=1+Math.sin(t*1.4)*0.12; sl.rotation.z=Math.sin(t*0.7)*0.03; });
  floaters(c,'Z','#7a8ad8',bx-0.5*c.mx,1.15,3.0,3,0.24);
  // 별 모빌
  var mob=new T.Group(); mob.position.set(X(v===1?1.4:-1.4),2.55,2.6); g.add(mob); Cy(mob,0.01,0.01,0.5,0xc8a870,0,0.25,0,4); B(mob,0.9,0.02,0.02,0xc8a870,0,0,0); [-0.45,0,0.45].forEach(function(x,i){ Cy(mob,0.004,0.004,0.35+i%2*0.15,0xc8a870,x,-0.2-i%2*0.07,0,3); Sp(mob,0.09,em([0xf8d860,0xf8b0d0,0xa0c8f8][i],0.7),x,-0.4-i%2*0.15,0,1,1,0.4); });
  c.fx.push(function(t){ mob.rotation.y=t*0.4; mob.rotation.z=Math.sin(t*0.6)*0.05; });
  // 나이트라이트 달
  var nx=X(v===1?0.7:1.5); table(g,nx,3.25,0.5,0.4,0.5,0xb98a56); Sp(g,0.15,em(0xfff0a0,0.8),nx,0.78,3.25,1,1,0.8); Sp(g,0.13,0x5a5a98,nx+0.06*c.mx,0.8,3.2,1,1,0.8).visible=false;
  // 벽 별 스티커
  row(9,-2.3,2.3,function(x,i){ Sp(g,0.035,em(0xf8e8a0,0.8),x,1.6+((i*7)%5)*0.28,3.55,1,1,0.4); });
  c.win(v===1?1.5:-1.65,1.9,0.8,0.8,2); nameplate(c,v===1?-0.9:1.3,2.65,1.2);
  // 베개·쿠션 바닥
  [[2.0,3.1,0xf0a8c0],[1.65,3.3,0xa8c8f0],[-2.1,3.2,0xf8e098]].forEach(function(p,i){ Sp(g,0.22,p[2],X(p[0]),0.12,p[1],1,0.5,1); });
  Sp(g,0.3,0xf4ecd8,X(2.2),0.2,2.5,1,0.7,1); // 곰인형 방석
  Sp(g,0.14,0xc8905a,X(2.2),0.55,2.5); Sp(g,0.08,0xc8905a,X(2.14),0.68,2.5); Sp(g,0.08,0xc8905a,X(2.26),0.68,2.5); Sp(g,0.14,0xc8905a,X(2.2),0.4,2.52,1,0.9,0.9);
  reg(c,cat(pick([0xf0a860,0x808898,0xf4ece4],r)),bx+0.8*c.mx*0+X(0.0)*0+(bx*c.mx+0.1)*c.mx,0.52,2.65,{k:'sleep'},0);
  reg(c,rabbit(0xf0d8e0),X(-2.2),0,2.9,{k:'sleep',sy:1},0.2);
  if(c.two) reg(c,person({shirt:0xf8e8f8,skirt:0xc8b8e8,hair:pick(HAIR,r),style:'long',s:0.78,hat:'beanie',hatC:0xa8a8f0}),X(1.9)<0?-2.2:2.2,0,1.8,{k:'idle'},-0.6);
};
// 9 수집방
HOME[9]=function(c){ var g=c.g,X=c.X,v=c.v,r=c.rng;
  c.win(v===1?-1.9:1.9,1.9,0.7,0.7); nameplate(c,0,2.6,1.3);
  function bug(x,y,z,col,s){ Sp(g,0.025*s,col,x,y,z,1,1,1.6); Sp(g,0.018*s,0x2a2020,x,y,z-0.03*s); Sp(g,0.03*s,col,x-0.035*s,y,z+0.01,1,0.4,0.7); Sp(g,0.03*s,col,x+0.035*s,y,z+0.01,1,0.4,0.7); }
  // 진열장 3개
  [[-1.6,0],[0.0,1],[1.6,2]].forEach(function(p,j){ var x=X(p[0]); B(g,1.2,0.12,0.5,0x7a5a38,x,0.06,3.3); B(g,1.2,0.04,0.5,0x7a5a38,x,0.7,3.3); B(g,0.04,1.4,0.5,0x7a5a38,x-0.58,0.7,3.3); B(g,0.04,1.4,0.5,0x7a5a38,x+0.58,0.7,3.3); B(g,1.2,0.06,0.5,0x7a5a38,x,1.4,3.3);
    B(g,1.12,1.28,0.02,gl(0xd6eef5,0.22),x,0.74,3.03); B(g,1.12,1.28,0.04,0x6a4a30,x,0.74,3.5);
    [0.32,0.7,1.08].forEach(function(y,i){ B(g,1.1,0.02,0.4,0xc8b898,x,y-0.0,3.3); var mode=(j+v+i)%3;
      row(4,-0.4,0.4,function(xx,n){ var X1=x+xx; if(mode===0) bug(X1,y+0.04,3.2+(n%2)*0.1,[0x6ab870,0xe85a5a,0x5a8ae8,0xf0c040][(n+i)%4],1.3);
        else if(mode===1){ Co(g,0.05,0.12,[0xf0d8c8,0xe8a8a0,0xf8e8d8,0xc8b0e0][(n+i)%4],X1,y+0.08,3.2,7).rotation.z=PI/2+n*0.4; Sp(g,0.04,0xf8f0e8,X1+0.04,y+0.04,3.15); }
        else { Cy(g,0.05,0.05,0.012,0xe8c040,X1,y+0.015+(n%2)*0.013,3.2,10); Cy(g,0.05,0.05,0.012,0xc8c8d0,X1+0.1,y+0.015,3.15,10); } }); }); });
  // 나비 표본 액자
  [[-0.8,0],[0.8,1]].forEach(function(p,i){ var x=X(p[0]); B(g,0.62,0.5,0.04,0x6a4a30,x,2.3,3.58); B(g,0.54,0.42,0.02,0xf8f0dc,x,2.3,3.55);
    row(3,-0.15,0.15,function(xx,n){ var cc=[0x5a8ae8,0xf08a40,0xe85a8a,0x6ab870][(n+i+c.k)%4]; Sp(g,0.06,cc,x+xx-0.04,2.3+(n%2)*0.1,3.52,1,1.2,0.3); Sp(g,0.06,cc,x+xx+0.04,2.3+(n%2)*0.1,3.52,1,1.2,0.3); Cy(g,0.008,0.008,0.1,0x2a2020,x+xx,2.3+(n%2)*0.1,3.51,4); }); });
  // 측면 선반: 조개
  shelf(g,X(-2.55),X(-1.0),2.15,3.45,0x9c7a4e); row(5,-2.4,-1.2,function(x,i){ Sp(g,0.07,[0xf8d8c8,0xe8e0f0,0xf0c8a8,0xd8e8f0,0xf8e8c8][i],X(x),2.24,3.42,1.3,0.8,1); });
  // 확대경(받침)
  var mx=X(v===1?1.0:-0.9); table(g,mx,3.05,0.5,0.4,0.45,0xb98a56); Cy(g,0.015,0.015,0.2,0x6a4a30,mx,0.58,3.05,5).rotation.z=0.5; Tr(g,0.09,0.012,0x8a6a44,mx+0.1*c.mx,0.72,3.0); Cy(g,0.085,0.085,0.005,gl(0xd6eef5,0.5),mx+0.1*c.mx,0.72,3.0,12).rotation.x=PI/2;
  var cp=person({shirt:pick(SHIRT,r),pants:0x6a5a48,hair:pick(HAIR,r),skin:pick(SKIN,r),glasses:true,hat:'beret',hatC:0x6a8a68,s:0.88,apron:0xf4ecd8});
  var mg=new T.Group(); Tr(mg,0.06,0.01,0x8a6a44,0,0.08,0); Cy(mg,0.055,0.055,0.004,gl(0xd6eef5,0.5),0,0.08,0,12).rotation.x=PI/2; Cy(mg,0.01,0.01,0.12,0x8a6a44,0,-0.02,0,4); hold(cp,'armR',mg,-0.3,-0.04);
  reg(c,cp,v===1?0.0:0.7,0,2.7,{k:'mag'},0).position.x=X(v===1?0.9:-0.0);
  if(c.pet===1) reg(c,dog(0xe8d8c0,0xc8a878),X(2.2)<0?-2.3:2.3,0,0.5,{k:'idle',tw:8},0.5); else reg(c,bird(0x6ab8c8,0x4a98a8),mx,0.5,3.05,{k:'peck'},0);
  if(c.two) reg(c,hamster(0xe8c890),X(1.6),0.0,2.8,{k:'idle'},0).position.y=0;
};
// 10 바느질방
HOME[10]=function(c){ var g=c.g,X=c.X,v=c.v,r=c.rng;
  c.win(v===1?-1.2:1.4,1.9,0.8,0.7); nameplate(c,v===1?1.2:-0.4,2.55,1.3);
  function mann(x,col){ x=X(x); Cy(g,0.015,0.015,1.0,0x6a4a30,x,0.5,3.2,5); Cy(g,0.13,0.13,0.03,0x6a4a30,x,0.02,3.2,10); Cy(g,0.12,0.16,0.4,col,x,1.12,3.2,10); Cy(g,0.11,0.2,0.16,col,x,0.88,3.2,10).visible=true; Sp(g,0.08,0xe8d8c0,x,1.4,3.2,0.9,1.1,0.9); Cy(g,0.05,0.07,0.1,0xe8d8c0,x,1.33,3.2,8); Cy(g,0.17,0.3,0.4,col,x,0.7,3.2,12); }
  mann(-2.0,pick(SHIRT,r)); mann(v===1?1.9:-1.2,c.pal[3]); if(v===2) mann(2.1,0xf8f0f8);
  // 천 두루마리 랙
  B(g,1.4,0.06,0.4,0x9c7a4e,X(v===1?-0.2:1.0),0.3,3.35); B(g,1.4,0.06,0.4,0x9c7a4e,X(v===1?-0.2:1.0),0.75,3.35); B(g,0.05,0.8,0.4,0x9c7a4e,X(v===1?-0.9:0.3),0.5,3.35); B(g,0.05,0.8,0.4,0x9c7a4e,X(v===1?0.5:1.7),0.5,3.35);
  row(6,0,1,function(_,i){ var y=i<3?0.4:0.85, x=X((v===1?-0.7:0.5)+(i%3)*0.4); Cy(g,0.09,0.09,0.36,[0xe85a7a,0x5a8ae8,0xf0c040,0x6ab870,0xa070d0,0xf08a40][(i+c.k)%6],x,y,3.35,10).rotation.x=PI/2; });
  // 실패 선반
  B(g,1.2,0.5,0.04,0xb98a56,X(v===1?-1.2:-1.6),2.15,3.58); row(3,0,1,function(_,j){ row(5,0,1,function(xx,i){ }); });
  row(4,0,1,function(_,j){ row(5,0,1,function(_,i){ var x=X((v===1?-1.7:-2.1)+i*0.2), y=2.0+(j%2)*0.2+(j>1?0.0:0); if(j>1) return; Cy(g,0.03,0.03,0.07,[0xe85a7a,0x5a8ae8,0xf0c040,0x6ab870,0xa070d0][(i+j*2)%5],x,y,3.5,6); }); });
  // 재봉틀 테이블
  var tx=X(v===1?-2.0:2.0)*0+X(0.0)+(v===1?X(0.6)-X(0.0):X(-0.4)-X(0.0)); var ty=table(g,tx,2.95,0.9,0.5,0.7,0xc8a068,0x6a4a30);
  B(g,0.5,0.1,0.22,0xe8e0d0,tx,ty+0.05,2.95); B(g,0.1,0.28,0.12,0xe8e0d0,tx+0.2*c.mx,ty+0.2,2.95); B(g,0.34,0.06,0.1,0xe8e0d0,tx-0.04*c.mx,ty+0.35,2.95); Cy(g,0.08,0.08,0.03,0x8a8a98,tx+0.26*c.mx,ty+0.15,2.95,10).rotation.x=PI/2;
  var nd=Cy(g,0.006,0.006,0.1,0xb0b0b8,tx-0.2*c.mx,ty+0.25,2.95,3); c.fx.push(function(t){ nd.position.y=ty+0.22+Math.abs(Math.sin(t*14))*0.06; });
  Cy(g,0.08,0.08,0.02,0x8a8a98,tx+0.3,0.0,2.95,10).visible=false;
  // 마네킹 꾸밈: 줄자 + 가위
  Tr(g,0.12,0.015,0xf0c040,X(2.3),1.5,3.55,PI*1.5).rotation.z=0; B(g,0.04,0.2,0.02,0xc0c0c8,X(2.45),1.4,3.55).rotation.z=0.3; B(g,0.04,0.2,0.02,0xc0c0c8,X(2.5),1.4,3.55).rotation.z=-0.3;
  var tp=person({shirt:pick(SHIRT,r),skirt:0x7a6a58,hair:pick(HAIR,r),skin:pick(SKIN,r),glasses:true,style:'bun',s:0.88,scarf:0xf0c040});
  reg(c,tp,0,0.28,2.55,{k:'sew'},0).position.x=tx; B(g,0.3,0.05,0.3,0x8a6a58,tx,0.26,2.55); Cy(g,0.03,0.03,0.26,0x6a4a30,tx,0.13,2.55,6);
  if(c.pet===0) reg(c,cat(pick([0xf4ece4,0xf0a860],r)),X(0.0)+X(0.6)*0,0.8,3.35,{k:'sleep'},0).position.x=X(v===1?-0.2:1.0)+ (v===1?0.2:0.0); else reg(c,rabbit(0xe8d8c8),X(2.2)<0?-2.3:2.3,0,0.6,{k:'hop'},0.5);
  if(c.two) reg(c,bird(0xe8a0c0,0xd880a8),X(-2.0),0,3.3,{k:'peck'},0).position.y=0.9;
};
// 11 운동방
HOME[11]=function(c){ var g=c.g,X=c.X,v=c.v,r=c.rng;
  c.win(v===1?1.7:-1.8,1.95,0.8,0.7); nameplate(c,0,2.6,1.4);
  // 메달 줄
  B(g,1.3,0.04,0.05,0x8a6a44,X(v===1?-1.0:1.0),2.2,3.56); row(6,0,1,function(_,i){ var x=X((v===1?-1.0:1.0)-0.55+i*0.22); Cy(g,0.01,0.01,0.2,[0xe85a5a,0x5a8ae8,0xf0c040][i%3],x,2.08,3.54,3); Cy(g,0.06,0.06,0.015,[0xe8c040,0xc8c8d0,0xc88a50][i%3],x,1.96,3.54,12).rotation.x=PI/2; });
  // 아령 랙
  var dx=X(v===1?1.7:-1.7); B(g,1.1,0.05,0.35,0x4a4a58,dx,0.45,3.35); B(g,1.1,0.05,0.35,0x4a4a58,dx,0.9,3.35); B(g,0.06,0.9,0.35,0x4a4a58,dx-0.52,0.45,3.35); B(g,0.06,0.9,0.35,0x4a4a58,dx+0.52,0.45,3.35);
  row(5,-0.4,0.4,function(x,i){ [0.48,0.93].forEach(function(y,j){ var s=0.05+i*0.008+(j?0.01:0); Cy(g,0.02,0.02,0.2,0x3a3a42,dx+x,y+0.04,3.3,6).rotation.x=PI/2; Cy(g,s,s,0.04,[0xe85a5a,0x5a8ae8,0xf0c040,0x6ab870,0xa070d0][i],dx+x,y+0.04,3.2,10).rotation.x=PI/2; Cy(g,s,s,0.04,[0xe85a5a,0x5a8ae8,0xf0c040,0x6ab870,0xa070d0][i],dx+x,y+0.04,3.4,10).rotation.x=PI/2; }); });
  // 자전거 (고정식)
  var bx=X(v===1?-0.6:0.7);
  var w1=Tr(g,0.3,0.03,0x3a3a42,bx,0.35,3.3); w1.rotation.y=PI/2; var w2=Tr(g,0.3,0.03,0x3a3a42,bx,0.35,3.3); w2.visible=false;
  var wh=new T.Group(); wh.position.set(bx,0.35,3.3); g.add(wh); var rm=Tr(wh,0.3,0.03,0x3a3a42,0,0,0); rm.rotation.y=PI/2; row(4,0,1,function(_,i){ var s=Cy(wh,0.006,0.006,0.6,0x9a9aa8,0,0,0,3); s.rotation.x=i*PI/4; }); w1.visible=false;
  c.fx.push(function(t){ wh.rotation.x=-t*5; });
  B(g,0.05,0.5,0.05,c.pal[3],bx,0.6,3.3).rotation.x=0.3; B(g,0.05,0.5,0.05,c.pal[3],bx,0.7,3.3).rotation.x=-0.5; B(g,0.18,0.05,0.12,0x3a3a42,bx,0.95,3.45); B(g,0.3,0.04,0.04,0x3a3a42,bx,1.0,3.12); Cy(g,0.04,0.04,0.03,0x8a8a98,bx,0.45,3.28,8).rotation.z=PI/2;
  // 요가 매트 + 샌드백
  [[2.1,1.5,0x6ab8a8],[2.0,0.9,0xe88a9a]].forEach(function(p,i){ B(g,0.9,0.03,0.4,p[2],X(p[0]),0.02,p[1]).visible=true; });
  if(v!==1){ var sb=new T.Group(); sb.position.set(X(2.2),2.5,3.0); g.add(sb); Cy(sb,0.005,0.005,0.7,0x6a6a72,0,0.35,0,3); Cy(sb,0.16,0.16,0.7,0xd85a4a,0,-0.0,0,12); Cy(sb,0.165,0.165,0.04,0x2a2a30,0,0.3,0,12); c.fx.push(function(t){ sb.rotation.x=Math.sin(t*1.5)*0.08; }); }
  else { Sp(g,0.22,0x6ab8f0,X(-2.1),0.22,3.0,1,1,1); }
  // 물병/타월
  Cy(g,0.04,0.04,0.2,0x5ac8f0,X(0.0),0.1,3.4,8); B(g,0.3,0.05,0.2,0xfdfaf2,X(-0.4),0.03,3.35);
  var ap=person({shirt:pick([0xe85a5a,0x5a8ae8,0xf0c040],r),pants:0x3a3a48,hair:pick(HAIR,r),skin:pick(SKIN,r),hat:'band',hatC:0xfdfdfd,s:0.9});
  reg(c,ap,v===1?-0.0:0.0,0.0,2.6,{k:'jog'},0).position.x=bx*c.mx*0+bx;
  c.L[c.L.length-1].userData.ai.bx=bx; c.L[c.L.length-1].position.z=3.0; c.L[c.L.length-1].position.y=0.0;
  if(c.pet===1) reg(c,dog(0xd9a35c,0xb87a3a),X(-0.5),0,2.95,{k:'idle',tw:9},0); else reg(c,hamster(0xe8c890),dx,1.0,3.35,{k:'idle'},0);
  if(c.two) reg(c,person({shirt:pick(SHIRT,r),pants:0x6a5a88,hair:pick(HAIR,r),style:'tail',s:0.8}),X(-2.3)*0+(c.mx>0?-2.3:2.3),0,1.6,{k:'bob',h:0.04,f:3},0.6);
};

/* ═════════ 통나무집 4종 ═════════ */
function logTex(i){ return ct('log'+i,512,300,function(x,w,h){ var cs=[['#a8744a','#8a5a38'],['#b88a58','#9a6e44'],['#9a6a48','#7a5236'],['#c09060','#a07848']][i%4]; for(var y=0;y<h;y+=30){ x.fillStyle=cs[(y/30)%2]; x.fillRect(0,y,w,30); x.fillStyle='rgba(60,30,10,0.35)'; x.fillRect(0,y+27,w,3); x.fillStyle='rgba(255,230,180,0.16)'; x.fillRect(0,y+3,w,4); var rr=mkrng(y+i*7); for(var k=0;k<3;k++){ x.fillStyle='rgba(60,30,10,0.25)'; x.beginPath(); x.ellipse(rr()*w,y+14,10+rr()*12,3,0,0,7); x.fill(); } } }); }
function cabinShell(c,floorC,i){
  var g=c.g; // 통나무 뒷벽 패널 + 기둥/보
  var lt=logTex(i); pan(g,lt,5.4,2.9,0,1.45,3.52,true);
  [-1,1].forEach(function(s){ Cy(g,0.14,0.14,2.9,0x6a4a2e,s*2.62,1.45,3.5,10); });
  [0.0,1.0].forEach(function(z){ }); B(g,5.6,0.2,0.2,0x5a3e26,0,2.82,3.45); B(g,0.2,0.2,5.0,0x5a3e26,-2.7,2.82,1.1); B(g,0.2,0.2,5.0,0x5a3e26,2.7,2.82,1.1);
  [-1.6,0,1.6].forEach(function(x){ B(g,0.14,0.14,3.6,0x6a4a2e,x,2.84,1.6); });
}
var CAB=[];
CAB[0]=function(c){ var g=c.g,X=c.X,r=c.rng;
  // 사슴뿔 (뿔 장식)
  var ax=X(0), ay=2.25; B(g,0.5,0.4,0.05,0x6a4a30,ax,ay-0.15,3.5); Sp(g,0.14,0xa88060,ax,ay-0.15,3.42,1,0.9,0.7);
  [-1,1].forEach(function(s){ var b=Cy(g,0.025,0.035,0.55,0xe8dcc0,ax+s*0.2,ay+0.12,3.42,6); b.rotation.z=-s*0.5; [0.1,0.28].forEach(function(h,j){ Cy(g,0.018,0.025,0.3,0xe8dcc0,ax+s*(0.28+h*0.5),ay+0.22+h*0.9,3.42,5).rotation.z=-s*(0.2+j*0.2); }); Cy(g,0.015,0.02,0.4,0xe8dcc0,ax+s*0.52,ay+0.5,3.42,5).rotation.z=-s*0.1; });
  c.win(1.7,1.85,0.8,0.7);
  sign(g,[c.name+'의 산장','사냥꾼 · 낚시 · 등산'],X(-1.7),2.2,3.55,1.4,0.5,{bg:'#4a3220',fg:'#f8e8c8',size:0.13,top:0.3,lh:0.45,border:'#c8a060',bw:5,firstBig:true},0x2a1a10);
  // 곰 러그(납작) + 머리
  var rug=Sp(g,0.6,0x5a3e2a,0,0.03,0.8,1.2,0.07,1.6); Sp(g,0.2,0x5a3e2a,0,0.04,-0.0,1,0.4,1); [-1,1].forEach(function(s){ Sp(g,0.07,0x5a3e2a,s*0.16,0.05,-0.12,1,0.5,0.8); Sp(g,0.07,0x5a3e2a,s*0.9,0.04,0.6,1.3,0.4,1.8); Sp(g,0.07,0x5a3e2a,s*0.8,0.04,1.4,1.3,0.4,1.8); }); Sp(g,0.06,0x2a2020,0,0.07,-0.17,1,0.6,0.8);
  // 낚싯대 + 등산 장비
  [0,1,2].forEach(function(i){ Cy(g,0.012,0.008,1.8,[0x8a6a44,0x4a6a58,0xc8a060][i],X(-2.35+i*0.12),0.95,3.45,5).rotation.z=-0.12*c.mx; });
  var bx=X(-1.3); B(g,0.4,0.5,0.22,0x5a8a58,bx,0.3,3.3); Sp(g,0.2,0x4a7a48,bx,0.58,3.3,1,0.5,0.6); B(g,0.3,0.15,0.05,0xe8c040,bx,0.3,3.18); Cy(g,0.012,0.012,1.1,0x9a7a50,bx+0.35*c.mx,0.55,3.3,4).rotation.z=0.1; Cy(g,0.012,0.012,1.1,0x9a7a50,bx+0.42*c.mx,0.55,3.3,4).rotation.z=0.05;
  [0.6,1.0].forEach(function(dx,i){ B(g,0.14,0.2,0.28,0x6a4a30,X(-0.7)+dx*0.0-i*0.0+(i?0.2:0.0)*c.mx,0.1,3.3); });
  // 선반: 지도/랜턴
  var lx=X(0.9); shelf(g,lx-0.7*c.mx,lx+0.7*c.mx,1.2,3.45,0x6a4a30); pot(g,lx-0.4*c.mx,1.225,3.42,0x9a9aa0,0.07); Cy(g,0.06,0.06,0.16,em(0xffc860,0.7),lx+0.3*c.mx,1.32,3.42,8); Cy(g,0.07,0.07,0.02,0x4a3a2a,lx+0.3*c.mx,1.42,3.42,8);
  var hp=person({shirt:0xc86a4a,pants:0x4a5a48,hair:pick(HAIR,r),skin:pick(SKIN,r),hat:'cap',hatC:0x4a6a48,beard:0x6a4a30,s:0.95});
  var rod=new T.Group(); Cy(rod,0.01,0.007,0.8,0x8a6a44,0,0.1,-0.35,5).rotation.x=-1.0; hold(hp,'armR',rod,-0.28,0);
  reg(c,hp,0.9,0,2.95,{k:'paint'},0.2);
  reg(c,fox(),X(-2.1),0,0.5,{k:'idle',tw:6},0.4);
  if(c.two) reg(c,dog(0x8a6a4a,0x6a4a30),X(2.2),0,0.3,{k:'idle',tw:9},-0.4);
};
CAB[1]=function(c){ var g=c.g,X=c.X,r=c.rng;
  // 석조 벽난로
  var fx=X(0.0), fz=3.3;
  B(g,1.8,1.9,0.5,0x8a8a90,fx,0.95,fz); row(5,0,1,function(_,j){ row(4,0,1,function(xx,i){ B(g,0.4,0.2,0.04,[0x9a9aa2,0x7a7a82,0xaaaab0][(i+j)%3],fx-0.65+i*0.43+(j%2)*0.08,0.15+j*0.4,fz-0.26); }); });
  B(g,1.1,0.9,0.1,0x1a1210,fx,0.5,fz-0.27); B(g,2.1,0.14,0.6,0x6a4a30,fx,1.95,fz-0.05);
  var fl=[Co(g,0.18,0.5,em(0xff7a20,0.9),fx,0.45,fz-0.3,6),Co(g,0.12,0.4,em(0xffc040,0.95),fx+0.1,0.4,fz-0.31,6),Co(g,0.1,0.3,em(0xff5a20,0.9),fx-0.12,0.38,fz-0.31,6)];
  [-0.2,0.15].forEach(function(x){ Cy(g,0.07,0.07,0.5,0x6a4a2e,fx+x,0.12,fz-0.28,8).rotation.z=PI/2; });
  c.noGlow=1; var fire=glow(g,fx,0.7,fz-0.9,0xff9a40,0.9,6);
  c.fx.push(function(t){ for(var i=0;i<3;i++){ fl[i].scale.set(1+Math.sin(t*9+i*2)*0.12,1+Math.sin(t*7+i)*0.2,1); } fire.intensity=0.8+Math.sin(t*11)*0.12+Math.sin(t*5)*0.1; });
  // 벽난로 위 장식
  frameArt(g,fx,2.5,3.5,0.7,0.5,c.k+2,0x6a4a30); Cy(g,0.05,0.05,0.15,0xe8d8b8,fx-0.7,2.08,3.2,8); Cy(g,0.05,0.05,0.15,0xe8d8b8,fx+0.7,2.08,3.2,8);
  sign(g,[c.name+'의 오두막','난롯가 뜨개질'],X(-1.9),2.25,3.55,1.1,0.5,{bg:'#4a3220',fg:'#f8e8c8',size:0.13,top:0.3,lh:0.45,border:'#c8a060',bw:5,firstBig:true},0x2a1a10);
  c.win(X(1.9)*c.mx,1.7,0.6,0.55);
  // 퀼트 벽걸이
  B(g,0.7,0.8,0.03,0xf0d8b0,X(2.0),1.45,3.52).visible=false;
  // 흔들의자 + 뜨개질
  var rc=new T.Group(); rc.position.set(X(-1.35),0,2.95); g.add(rc); B(rc,0.6,0.08,0.55,0xb88a58,0,0.35,0); B(rc,0.6,0.7,0.06,0xb88a58,0,0.75,0.25); [-1,1].forEach(function(s){ B(rc,0.05,0.35,0.5,0x9a6a40,s*0.28,0.2,0); B(rc,0.05,0.05,0.8,0x9a6a40,s*0.28,0.03,0); B(rc,0.05,0.3,0.05,0x9a6a40,s*0.28,0.5,-0.2); }); Sp(rc,0.25,c.pal[3],0,0.42,0.05,1,0.25,0.9);
  rc.userData.ai={k:'none'}; c.fx.push(function(t){ rc.rotation.x=Math.sin(t*1.3)*0.05; });
  var kp=person({shirt:pick(SHIRT,r),skirt:0x8a6a58,hair:0xe8e0d8,skin:pick(SKIN,r),glasses:true,style:'bun',s:0.8});
  rc.add(kp); kp.position.set(0,0.33,0.02); kp.userData.ai={k:'knit',ph:1.3,by:0.33}; c.L.push(kp);
  Sp(kp,0.07,0xe85a7a,0.0,0.4,-0.2,1.5,0.9,0.9);
  // 장작 + 털실 바구니
  row(5,0,1,function(_,i){ Cy(g,0.07,0.07,0.4,0x8a6a44,X(1.9)+(i%3)*0.16-0.16,0.09+Math.floor(i/3)*0.14,3.2,8).rotation.z=PI/2; });
  Cy(g,0.18,0.14,0.2,0xc9955a,X(-0.8),0.1,2.95,12); [0xe85a7a,0x5a8ae8,0xf0c040].forEach(function(cc,i){ Sp(g,0.08,cc,X(-0.85)+i*0.08,0.25,2.95); });
  shelf(g,X(1.0),X(2.5),1.5,3.45,0x6a4a30); books(g,X(1.2)<X(2.4)?X(1.2):X(2.4),X(1.2)<X(2.4)?X(2.4):X(1.2),1.525,3.4,r,0.3);
  reg(c,cat(0xf0a860),X(0.5),0,2.95,{k:'sleep'},0);
  reg(c,squirrel(),X(1.7),0,3.0,{k:'bob',h:0.04,f:2},0);
  if(c.two) reg(c,person({shirt:pick(SHIRT,r),pants:0x5a6a58,hair:0x6a6a70,beard:0xcfcfd0,hat:'beanie',hatC:0xc85a5a,s:0.88}),X(2.1)<0?-2.2:2.2,0,1.6,{k:'read'},-0.5);
};
CAB[2]=function(c){ var g=c.g,X=c.X,r=c.rng;
  // 2층 침대 (뒷벽)
  var bx=X(-1.3);
  [-0.6,0.6].forEach(function(s){ [-0.35,0.35].forEach(function(z){ B(g,0.1,1.9,0.1,0x7a5a38,bx+s,0.95,3.2+z*0.0+(z>0?0.25:-0.25)); }); });
  [0.35,1.15].forEach(function(y,i){ B(g,1.3,0.1,0.8,0x7a5a38,bx,y,3.2); B(g,1.2,0.14,0.72,0xfdf4e0,bx,y+0.12,3.2); B(g,1.22,0.1,0.5,[0x6a8ab8,0xc86a5a][i],bx,y+0.2,3.1); Sp(g,0.17,0xfff6e8,bx-0.4*c.mx,y+0.2,3.25,1.2,0.5,0.9); });
  B(g,1.3,0.3,0.04,0x7a5a38,bx,1.35,3.0); B(g,0.06,1.1,0.04,0x7a5a38,bx+0.5*c.mx,0.6,2.98); [0.3,0.55,0.8,1.05].forEach(function(y){ B(g,0.3,0.03,0.04,0x7a5a38,bx+0.5*c.mx,y,2.98); });
  var sl=sleeper(pick(SKIN,r),pick(HAIR,r)); sl.position.set(bx-0.4*c.mx,1.45,3.2); sl.scale.setScalar(0.55); g.add(sl); floaters(c,'Z','#ffe8a0',bx-0.4*c.mx,1.7,3.0,2,0.2);
  // 랜턴
  [[-0.2,2.3],[1.3,2.15],[2.1,2.35]].forEach(function(p,i){ var lx=X(p[0]), L1=new T.Group(); L1.position.set(lx,p[1],i===1?2.9:3.1); g.add(L1); Cy(L1,0.006,0.006,2.9-p[1],0x4a3a2a,0,(2.9-p[1])/2,0,3); Cy(L1,0.07,0.08,0.16,em(0xffc860,0.8),0,0,0,8); Cy(L1,0.08,0.05,0.03,0x2a2a2a,0,0.1,0,8); Cy(L1,0.08,0.08,0.02,0x2a2a2a,0,-0.09,0,8); c.fx.push(function(t){ L1.rotation.z=Math.sin(t*0.8+i)*0.05; }); });
  // 벽 지도
  var mp=ct('cmap',256,180,function(x,w,h){ x.fillStyle='#f0e0b8'; x.fillRect(0,0,w,h); x.strokeStyle='#8a6a40'; x.lineWidth=4; x.strokeRect(4,4,w-8,h-8); x.strokeStyle='#5a8ab8'; x.lineWidth=6; x.beginPath(); x.moveTo(20,150); x.quadraticCurveTo(80,60,150,110); x.quadraticCurveTo(200,140,240,50); x.stroke(); x.fillStyle='#c84a4a'; x.font='700 28px system-ui'; x.fillText('✕',170,100); x.fillStyle='#4a8a50'; [[60,40],[90,48],[200,150],[120,150]].forEach(function(p){ x.beginPath(); x.moveTo(p[0],p[1]); x.lineTo(p[0]-10,p[1]+20); x.lineTo(p[0]+10,p[1]+20); x.fill(); }); });
  B(g,1.3,0.95,0.04,0x6a4a30,X(0.7),1.5,3.56); pan(g,mp,1.2,0.85,X(0.7),1.5,3.52,true);
  c.win(1.9,1.85,0.6,0.55); sign(g,[c.name+'의 합숙소','캠프 · 랜턴 · 지도'],X(0.7),2.45,3.55,1.3,0.45,{bg:'#4a3220',fg:'#f8e8c8',size:0.13,top:0.3,lh:0.45,border:'#c8a060',bw:5,firstBig:true},0x2a1a10);
  // 발치 궤, 부츠
  B(g,0.7,0.3,0.4,0x6a4a30,X(0.5),0.15,3.25); B(g,0.72,0.06,0.42,0x4a3220,X(0.5),0.32,3.25); B(g,0.1,0.1,0.02,0xe8c040,X(0.5),0.25,3.04); [0,1].forEach(function(i){ B(g,0.1,0.2,0.2,0x6a4a30,X(1.3)+i*0.14,0.1,3.3); });
  Cy(g,0.17,0.19,0.4,0xc8a068,X(2.0),0.2,3.2,10); Cy(g,0.17,0.17,0.03,0x8a6a44,X(2.0),0.41,3.2,10);
  var mp1=person({shirt:0xe8a050,pants:0x4a5a78,hair:pick(HAIR,r),skin:pick(SKIN,r),hat:'cap',hatC:0xe85a5a,s:0.82});
  var map=B(mp1,0.28,0.2,0.02,0xf0e0b8,0,0.55,-0.2); hold(mp1,'armR',Sp(new T.Group(),0.01,0xf0e0b8,0,0,0),-0.2,0);
  reg(c,mp1,X(0.7)*c.mx-0.0,0,2.9,{k:'read'},0);
  reg(c,hedgehog(),X(1.7),0,2.95,{k:'idle',tw:2,ta:0.1},0);
  if(c.two) reg(c,person({shirt:pick(SHIRT,r),pants:0x6a5a48,hair:pick(HAIR,r),style:'tail',s:0.75}),X(2.2)<0?-2.3:2.3,0,1.8,{k:'bob',h:0.03,f:3},-0.4);
};
CAB[3]=function(c){ var g=c.g,X=c.X,r=c.rng;
  // 토템
  var tx=X(1.8), cols=[0xc85a4a,0xe8c040,0x4a8ab8,0x5aa860];
  for(var i=0;i<4;i++){ Cy(g,0.2,0.2,0.5,0x9a6a40,tx,0.25+i*0.5,3.25,10); B(g,0.3,0.1,0.04,cols[(i+c.k)%4],tx,0.25+i*0.5+0.12,3.04); Sp(g,0.04,0xfdfaf2,tx-0.08,0.25+i*0.5+0.05,3.05); Sp(g,0.04,0xfdfaf2,tx+0.08,0.25+i*0.5+0.05,3.05); B(g,0.12,0.05,0.03,0x2a1a10,tx,0.25+i*0.5-0.05,3.04); }
  B(g,0.9,0.1,0.04,0x9a6a40,tx,2.0,3.2); Co(g,0.2,0.26,0xe8c040,tx,2.2,3.25,4);
  // 작업대 + 조각
  var wx=X(-0.6), ty=table(g,wx,3.1,1.5,0.6,0.75,0xb88a58,0x6a4a30);
  Sp(g,0.07,0xc89a68,wx-0.4,ty+0.07,3.1,1,1.2,0.8); Sp(g,0.05,0xc89a68,wx-0.4,ty+0.17,3.1); Sp(g,0.08,0xc89a68,wx+0.0,ty+0.06,3.1,1.3,0.8,0.8); Co(g,0.05,0.12,0xc89a68,wx+0.4,ty+0.07,3.1,5); Cy(g,0.1,0.1,0.06,0x6a4a30,wx+0.6,ty+0.03,3.2,8);
  row(5,0,1,function(_,i){ B(g,0.08,0.015,0.05,0xe0b878,wx-0.6+i*0.3+(i%2)*0.1,0.02,2.65+((i*3)%4)*0.1).rotation.y=i; });
  // 정 걸이 + 조각상 받침대
  B(g,0.9,0.08,0.04,0x6a4a30,X(-2.0),1.6,3.55); row(5,0,1,function(_,i){ Cy(g,0.012,0.012,0.3,0xa8a8b0,X(-2.35)+i*0.17*c.mx,1.4,3.52,4); B(g,0.03,0.12,0.03,0x8a5a38,X(-2.35)+i*0.17*c.mx,1.62,3.52); });
  [[-2.2,2.2,0xd8c8b0],[0.8,3.3,0xb8c8d8]].forEach(function(p,i){ var px=X(p[0]); Cy(g,0.17,0.2,0.7,0xe8e0d0,px,0.35,p[1]+(i?-0.1:0.0),10); if(i===0){ Sp(g,0.14,p[2],px,0.9,p[1],1,1.2,1); Sp(g,0.09,p[2],px,1.15,p[1]); } else { Co(g,0.12,0.4,p[2],px,0.9,p[1]-0.1,6); Sp(g,0.09,p[2],px,1.15,p[1]-0.1); } });
  c.win(0.6,1.95,0.8,0.65); sign(g,[c.name+'의 공방','조각 · 토템 · 나무'],X(-1.0),2.45,3.55,1.4,0.5,{bg:'#4a3220',fg:'#f8e8c8',size:0.13,top:0.3,lh:0.45,border:'#c8a060',bw:5,firstBig:true},0x2a1a10);
  var cp=person({shirt:0x6a8a58,pants:0x5a4a38,hair:pick(HAIR,r),skin:pick(SKIN,r),hat:'beanie',hatC:0xc8803a,apron:0x9a7a58,beard:pick([0x6a4a30,0x2a2420],r),s:0.92});
  var ch=new T.Group(); B(ch,0.02,0.1,0.02,0xb0b0b8,0,0,0); B(ch,0.03,0.07,0.03,0x8a5a38,0,0.08,0); hold(cp,'armR',ch,-0.3,-0.04);
  reg(c,cp,0.0,0,2.55,{k:'carve'},0).position.x=wx+0.5*c.mx;
  reg(c,owl(),tx-0.0,2.28,3.25,{k:'bob',h:0.0,f:1},0).position.y=2.05;
  reg(c,squirrel(),X(2.2),0,1.2,{k:'bob',h:0.05,f:2.5},0.5);
  if(c.two) reg(c,person({shirt:pick(SHIRT,r),skirt:0x8a5a68,hair:pick(HAIR,r),style:'long',s:0.75}),X(-2.3),0,1.8,{k:'idle'},0.6);
};

/* ═════════ 등록 ═════════ */
function mkHome(n){
  return function(G,Kit){
    G3_=G; K=Kit;
    var th=(n-1)%12, k=Math.floor((n-1)/12), v=k%3, rng=mkrng(n*7919+13);
    var pi=(k+th*2)%7, P=WALLS[pi], fl=FLOORS[(k*2+th)%7];
    var g=Kit.shell(fl,P[0],{rug:th===0?fl:P[3],side:P[1],base:P[2]});
    var mx=((k+th)%2)?-1:1;
    var c={g:g,L:[],fx:[],mx:mx,X:function(x){return x*mx;},rng:rng,k:k,v:v,th:th,pal:P,name:NAMES[(n*7+th*3)%NAMES.length],vw:(n+th+k)%6,pet:Math.floor(rng()*4),two:(k%2===1)||(n%5===0)};
    c.win=function(x,y,w,h,vi){ if(w<0.01) return; win(c,x,y,w,h,vi); };
    // 걸레받이 위 장식 띠
    if(v===1) B(g,5.4,0.5,0.05,P[3],0,0.25,3.58); else if(v===2){ B(g,5.4,0.05,0.05,P[3],0,1.0,3.58); }
    HOME[th](c);
    return fin(c);
  };
}
function mkCabin(n){
  return function(G,Kit){
    G3_=G; K=Kit;
    var th=(n-1)%4, k=Math.floor((n-1)/4), rng=mkrng(n*104729+7);
    var g=Kit.shell([0x6e4a30,0x5e4030,0x7a5a3a,0x654632][(th+k)%4],0xb8895a,{rug:[0x7a3a2a,0x4a5a68,0x6a5a3a,0x5a6a50][(th+k+1)%4],side:0x9a6a44,base:0x5a3e26});
    var mx=((k+th)%2)?-1:1;
    var c={g:g,L:[],fx:[],mx:mx,X:function(x){return x*mx;},rng:rng,k:k,v:k%3,th:th,pal:[0x8a6a44,0x7a5a38,0x5a3e26,[0xe8a050,0xc85a4a,0x5a8ab8,0x6aa860][(th+k)%4]],name:NAMES[(n*3+th)%NAMES.length],vw:[0,5,3,1][(k+th)%4],pet:0,two:(k%2===1)||n===16};
    c.wo=0.2; c.win=function(x,y,w,h,vi){ win(c,x,y,w,h,vi); };
    cabinShell(c,0,n);
    CAB[th](c);
    return fin(c,0xffc890,0.35);
  };
}
for(var i=1;i<=80;i++) R['home'+i]=mkHome(i);
for(var j=1;j<=16;j++) R['cabin'+j]=mkCabin(j);
})();
