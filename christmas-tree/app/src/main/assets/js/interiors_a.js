/* interiors_a.js — 실내 방 빌더 11종 (bakery flower post pharmacy cafe store fish inn tailor corecafe info)
 * window.ROOM_BUILDERS[id]=function(G3,Kit){...return Group}. 주민(치비 사람/동물)은 이 파일 안에서 직접 제작.
 */
(function(){
var T=window.THREE, G3_, K, GC={}, MC={};
var R=window.ROOM_BUILDERS=window.ROOM_BUILDERS||{};
var PI=Math.PI;

/* ───────── 공유 지오/재질 캐시 + 프리미티브 ───────── */
function geo(k,f){ return GC[k]||(GC[k]=f()); }
function mm(c,o){ if(c&&c.isMaterial) return c; var k=c+(o?JSON.stringify(o):''); return MC[k]||(MC[k]=G3_.mat(c,o||{roughness:0.9})); }
function em(c,i){ var k='e'+c+'_'+i; if(!MC[k]){ var m=G3_.mat(c,{roughness:0.5}); m.emissive=new T.Color(c); m.emissiveIntensity=(i==null?0.7:i); MC[k]=m; } return MC[k]; }
function gl(c){ return mm(c||0xd6eef5,{roughness:0.2,opacity:0.35,transparent:true}); }
function mesh(g,ge,m,x,y,z){ var o=new T.Mesh(ge,mm(m)); o.position.set(x||0,y||0,z||0); g.add(o); return o; }
function B(g,w,h,d,c,x,y,z){ return mesh(g,geo('b'+w+','+h+','+d,function(){return new T.BoxGeometry(w,h,d);}),c,x,y,z); }
function Cy(g,rt,rb,h,c,x,y,z,sg){ sg=sg||12; return mesh(g,geo('c'+rt+','+rb+','+h+','+sg,function(){return new T.CylinderGeometry(rt,rb,h,sg);}),c,x,y,z); }
function Sp(g,r,c,x,y,z,sx,sy,sz){ var o=mesh(g,geo('s'+r,function(){return new T.SphereGeometry(r,12,9);}),c,x,y,z); if(sx!=null) o.scale.set(sx,sy==null?sx:sy,sz==null?sx:sz); return o; }
function Co(g,r,h,c,x,y,z,sg){ sg=sg||10; return mesh(g,geo('n'+r+','+h+','+sg,function(){return new T.ConeGeometry(r,h,sg);}),c,x,y,z); }
function Tr(g,r,t,c,x,y,z,arc){ arc=arc||PI*2; return mesh(g,geo('t'+r+','+t+','+arc,function(){return new T.TorusGeometry(r,t,6,14,arc);}),c,x,y,z); }
function Pl(g,w,h,c,x,y,z){ var o=mesh(g,geo('p'+w+','+h,function(){return new T.PlaneGeometry(w,h);}),c,x,y,z); o.rotation.y=PI; return o; }
function row(n,x0,x1,fn){ for(var i=0;i<n;i++) fn(n>1?x0+(x1-x0)*i/(n-1):x0,i); }
function glow(g,x,y,z,c,i,d){ var l=new T.PointLight(c||0xffd9a8,i||0.55,d||9); l.position.set(x,y,z); g.add(l); return l; }

/* 간판 (뒷벽/스탠드용) — z: 판 뒤쪽 면 위치, 패널은 카메라 쪽(−z)으로 0.05 */
function sign(g,lines,x,y,z,w,h,o,frame){
  o=o||{}; o.w=o.w||512; o.h=o.h||Math.round(512*h/w);
  var p=K.panel(K.textTex(lines,o),w,h); p.position.set(x,y,z-0.05); g.add(p);
  if(frame!==null) B(g,w+0.12,h+0.12,0.06,frame||0x9c7a4e,x,y,z);
  return p;
}
/* 카운터: 몸통+상판 (앞면 z=3.0) */
function counter(g,x0,x1,bodyC,topC,h,z0){
  h=h||0.78; z0=z0||3.17; var w=x1-x0, cx=(x0+x1)/2;
  B(g,w,h,0.34,bodyC,cx,h/2,z0); B(g,w+0.08,0.06,0.46,topC,cx,h+0.03,z0);
  B(g,w-0.12,0.08,0.02,topC,cx,h*0.72,z0-0.18);
  return h+0.06;
}
function wainscot(g,c,h,cap){ B(g,5.4,h,0.05,c,0,h/2,3.58); if(cap) B(g,5.4,0.05,0.08,cap,0,h,3.57);
  [-1,1].forEach(function(s){ B(g,0.05,h,5.0,c,s*2.7,h/2,1.1); }); }
function win(g,x,y,w,h,fc){
  B(g,w+0.14,h+0.14,0.06,fc||0xf4ead8,x,y,3.58); var p=Pl(g,w,h,em(0xcfe8f5,0.65),x,y,3.54);
  B(g,0.04,h,0.03,fc||0xf4ead8,x,y,3.51); B(g,w,0.04,0.03,fc||0xf4ead8,x,y,3.51);
  B(g,w+0.24,0.05,0.14,fc||0xf4ead8,x,y-h/2-0.08,3.5);
}
function hlamp(g,x,y,z,c,s){ s=s||1; Cy(g,0.008,0.008,2.9-y,0x6a5a48,x,(2.9+y)/2,z,4); Sp(g,0.13*s,em(c||0xffc060,0.3),x,y,z,1,0.8,1); }
function bulbs(g,y,x0,x1,n,cols,z){ row(n,x0,x1,function(x,i){ Sp(g,0.04,em(cols[i%cols.length],0.9),x,y-Math.sin(i/(n-1)*PI)*0.14,z||3.35,1); }); }
function jar(g,x,y,z,c,lid,h){ h=h||0.22; Cy(g,0.07,0.07,h,gl(c),x,y+h/2,z,10); Cy(g,0.075,0.075,0.04,lid||0x9c7a4e,x,y+h+0.02,z,10); Sp(g,0.055,c,x,y+h*0.4,z,1,Math.max(0.5,h*3),1); }
function bottle(g,x,y,z,c,h){ h=h||0.22; Cy(g,0.05,0.06,h,c,x,y+h/2,z,8); Cy(g,0.02,0.04,0.07,c,x,y+h+0.03,z,8); Cy(g,0.022,0.022,0.03,0xe8d9b0,x,y+h+0.08,z,6); }
function crate(g,x,y,z,w,d,c){ w=w||0.5; d=d||0.35; B(g,w,0.24,d,c||0xb98a56,x,y+0.12,z); B(g,w+0.02,0.04,d+0.02,0x8f6a40,x,y+0.2,z); }
function barrel(g,x,y,z,c){ Cy(g,0.22,0.22,0.5,c||0x9a6e42,x,y+0.25,z,12); [0.12,0.38].forEach(function(h){ Cy(g,0.225,0.225,0.03,0x5c4630,x,y+h,z,12); }); }
function loaf(g,x,y,z,c,rot){ var o=Sp(g,0.08,c||0xd9a35c,x,y,z,1.5,0.7,0.9); o.rotation.y=rot||0; return o; }
function baguette(g,x,y,z,rz){ var o=Cy(g,0.03,0.03,0.38,0xd9a35c,x,y,z,8); o.rotation.z=rz==null?PI/2:rz; return o; }
function basket(g,x,y,z,breads){ Cy(g,0.17,0.13,0.14,0xc9955a,x,y+0.07,z,12); Tr(g,0.17,0.015,0xa97a44,x,y+0.14,z).rotation.x=PI/2; breads&&breads(g,x,y+0.16,z); }
function pot(g,x,y,z,c,r){ r=r||0.1; Cy(g,r,r*0.75,r*1.2,c||0xc98a5a,x,y+r*0.6,z,10); }
function flower(g,x,y,z,c,h,r){ h=h||0.4; r=r||0.06; Cy(g,0.008,0.008,h,0x6fa66a,x,y+h/2,z,4); Sp(g,r,c,x,y+h+r*0.3,z,1,0.8,1); Sp(g,r*0.45,0xf6d96a,x,y+h+r*0.5,z-r*0.5,1); }
function bucket(g,x,y,z,cols,n){ Cy(g,0.14,0.11,0.26,0xb9c4cc,x,y+0.13,z,12); n=n||5;
  for(var i=0;i<n;i++){ var a=i/n*PI*2; flower(g,x+Math.cos(a)*0.06,y+0.2,z+Math.sin(a)*0.05,cols[i%cols.length],0.26+((i*7)%3)*0.06,0.065); } }
function hangPlant(g,x,y,z,c){ Cy(g,0.008,0.008,2.9-y,0x6a5a48,x,(2.9+y)/2,z,4); pot(g,x,y-0.12,z,c||0xe0a070,0.13);
  Sp(g,0.17,0x7fb87a,x,y+0.12,z,1,0.7,1); [-1,0,1].forEach(function(k){ Cy(g,0.012,0.012,0.36+Math.abs(k)*0.05,0x7fb87a,x+k*0.11,y-0.32,z,4); Sp(g,0.05,0x93c98c,x+k*0.11,y-0.5,z,1,1.3,0.5); }); }
function stool(g,x,z,c,h){ h=h||0.42; Cy(g,0.14,0.14,0.05,c||0xb98a56,x,h,z,10); Cy(g,0.03,0.03,h,0x7a5a38,x,h/2,z,6); Cy(g,0.12,0.12,0.02,0x7a5a38,x,0.01,z,8); }
function shelfBoard(g,x0,x1,y,z,c,d){ B(g,x1-x0,0.05,d||0.3,c||0x9c7a4e,(x0+x1)/2,y,z||3.45); }
function uprights(g,x0,x1,y0,y1,z,c){ [x0,x1].forEach(function(x){ B(g,0.06,y1-y0,0.3,c||0x8a6a44,x,(y0+y1)/2,z||3.45); }); }
function cube(g,s,c,x,y,z){ return B(g,s,s,s,c,x,y,z); }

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
  var ht=o.hat, hcol=o.hatC||0xffffff;
  if(ht==='chef'){ Cy(hd,0.2,0.2,0.1,hcol,0,0.22,0); Sp(hd,0.23,hcol,0,0.37,0,1,0.85,1); }
  else if(ht==='cap'){ Sp(hd,0.265,hcol,0,0.1,0.01,1,0.6,1); B(hd,0.3,0.03,0.16,hcol,0,0.09,-0.27); }
  else if(ht==='beret'){ Sp(hd,0.28,hcol,0.03,0.17,0.02,1,0.35,1); Sp(hd,0.04,hcol,0.03,0.27,0.02); }
  else if(ht==='straw'){ Cy(hd,0.42,0.42,0.025,0xe8cc80,0,0.17,0,16); Cy(hd,0.19,0.21,0.13,0xe8cc80,0,0.24,0,12); Cy(hd,0.21,0.21,0.04,hcol,0,0.2,0,12); }
  else if(ht==='kerchief'){ Sp(hd,0.265,hcol,0,0.11,0.02,1,0.55,1); Co(hd,0.06,0.16,hcol,0,0.1,0.28,5).rotation.x=PI/2; }
  else if(ht==='nurse'){ B(hd,0.2,0.07,0.04,hcol,0,0.2,-0.2); B(hd,0.07,0.2,0.04,0xe27a7a,0,0.2,-0.21); }
  var mk=function(s){ var a=new T.Group(); a.position.set(s*0.19,0.47,0); Cy(a,0.045,0.04,0.2,o.sleeve||sh,0,-0.1,0); Sp(a,0.05,sk,0,-0.22,0); a.rotation.z=s*0.15; g.add(a); return a; };
  u.armL=mk(-1); u.armR=mk(1); u.head=hd;
  g.scale.setScalar(o.s||1);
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
  tail(g,c,0,0.14,0.2,0.3,0.032); g.userData.tail.rotation.x=0.5;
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
function sheep(c){
  var g=new T.Group(); c=c||0xfbf6ee;
  Sp(g,0.2,c,0,0.28,0,1,0.95,1.2); Sp(g,0.13,c,-0.1,0.38,0.08); Sp(g,0.13,c,0.1,0.38,0.08); Sp(g,0.12,c,0,0.2,0.2);
  [[-0.09,-0.1],[0.09,-0.1],[-0.09,0.13],[0.09,0.13]].forEach(function(p){ Cy(g,0.028,0.028,0.16,0x5a4a44,p[0],0.08,p[1],6); });
  var h=new T.Group(); h.position.set(0,0.36,-0.22); g.add(h); g.userData.head=h;
  Sp(h,0.1,0x6a5650,0,0,0,1,1.1,1); Sp(h,0.1,c,0,0.09,0.03,1,0.5,1); Sp(h,0.045,0x6a5650,-0.11,0,0.0,1.3,0.5,0.7); Sp(h,0.045,0x6a5650,0.11,0,0,1.3,0.5,0.7); eyes(h,0.01,-0.088,0.04,0.016);
  return g;
}

/* ───────── 주민 애니메이션 ───────── */
function ang(a,b,k){ var d=b-a; d=Math.atan2(Math.sin(d),Math.cos(d)); return a+d*k; }
var SX=0.74, SY=0.86, SZ=0.74, WZ=3.62;
function reg(g,L,o,x,y,z,ai,ry){
  ai=ai||{k:'idle'};
  var kp=(ai.k==='keeper'||ai.k==='work');
  if(kp||(y>0.3&&z>=2.9&&Math.abs(x)<=2.3)){ x*=SX; y*=SY; z=WZ-(WZ-z)*SZ; if(kp){ z=3.42; y=0.32; B(g,1.0,0.32,0.55,0x8a6a44,x,0.16,3.45).userData.keep=1; } }
  o.position.set(x,y,z); if(ry!=null) o.rotation.y=ry;
  if(ai.ph==null) ai.ph=L.length*1.9+0.7; ai.by=y; ai.s=ai.s||0; ai.dr=1; ai.wait=0; ai.face=ry||0;
  o.userData.ai=ai; L.push(o); g.add(o); return o;
}
function tick(L,t,dt){
  for(var i=0;i<L.length;i++){
    var g=L[i], u=g.userData, a=u.ai, k=a.k, ph=a.ph, w=0;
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
    } else if(k==='keeper'){
      g.position.y=a.by+Math.abs(Math.sin(t*2+ph))*0.025; u.head.rotation.z=Math.sin(t*1.3+ph)*0.07; u.head.rotation.y=Math.sin(t*0.5+ph)*0.25;
      var wv=Math.sin(t*0.7+ph);
      if(wv>0.55){ u.armR.rotation.z=2.5+Math.sin(t*11)*0.3; } else { u.armR.rotation.z=0.15+Math.sin(t*3+ph)*0.05; }
      u.armL.rotation.z=-0.15-Math.sin(t*2.2+ph)*0.05;
    } else if(k==='work'){
      g.position.y=a.by+Math.abs(Math.sin(t*2+ph))*0.012; u.head.rotation.x=0.25+Math.sin(t*1.5)*0.05; u.head.rotation.y=Math.sin(t*0.4+ph)*0.2;
      u.armL.rotation.x=-1.0+Math.sin(t*9+ph)*0.15; u.armR.rotation.x=-1.0-Math.sin(t*9+ph)*0.15;
    } else if(k==='browse'){
      u.head.rotation.y=Math.sin(t*0.6+ph)*0.7; u.head.rotation.x=Math.sin(t*0.9+ph)*0.1; g.rotation.z=Math.sin(t*0.8+ph)*0.03;
      g.position.y=a.by+Math.abs(Math.sin(t*1.2+ph))*0.01;
      if(u.armR) u.armR.rotation.x=-0.6+Math.sin(t*0.8+ph)*0.5*(Math.sin(t*0.3+ph)>0?1:0);
    } else if(k==='hop'){
      var q=Math.sin(t*2.6+ph); g.position.y=a.by+(q>0.3?(q-0.3)*(a.h||0.12):0); if(u.head) u.head.rotation.x=Math.sin(t*1.7+ph)*0.15;
    } else if(k==='sleep'){
      var br=1+Math.sin(t*1.8+ph)*0.03; g.scale.y=(a.sy||1)*br;
    } else if(k==='peck'){
      var pk=Math.max(0,Math.sin(t*1.6+ph)-0.5); if(u.head) u.head.rotation.x=pk*1.4; g.rotation.y=(a.ry||0)+Math.sin(t*0.4+ph)*0.5; g.position.y=a.by+(pk>0.4?0:Math.abs(Math.sin(t*0.9+ph))*0.01);
    } else { /* idle/sit */
      if(u.head){ u.head.rotation.y=Math.sin(t*0.7+ph)*0.4; u.head.rotation.z=Math.sin(t*0.5+ph)*0.08; }
      g.scale.y=(a.sy||1)*(1+Math.sin(t*1.6+ph)*0.015);
    }
    if(u.tail) u.tail.rotation.z=Math.sin(t*(a.tw||5)+ph)*(a.ta||0.5);
    if(u.ears){ var e=Math.sin(t*1.3+ph)*0.15; u.ears[0].rotation.z=0.12+e; u.ears[1].rotation.z=-0.12-e*0.5; }
  }
}
function squash(g){
  var c=new T.Group(); c.scale.set(SX,SY,SZ); c.position.z=WZ*(1-SZ);
  var kids=g.children.slice(1), bb=new T.Box3();
  kids.forEach(function(ch){
    if(ch.isLight||(ch.userData&&(ch.userData.ai||ch.userData.keep))) return;
    bb.setFromObject(ch); if(bb.isEmpty()) return;
    var cx=(bb.min.x+bb.max.x)/2;
    if(bb.min.z>=2.85 && Math.abs(cx)<=2.3 && (bb.max.x-bb.min.x)<=4.2 && ch.position.y<3) c.add(ch);
  });
  g.add(c);
}
function fin(g,L,fx){ squash(g); glow(g,0,2.4,1.0,0xffe4bc,0.3,8); var t=0; g.userData.update=function(dt){ t+=dt; tick(L,t,dt); if(fx) fx(t,dt); }; return g; }
function init(G,Kit){ G3_=G; K=Kit; }

/* ═════════ 빵집 ═════════ */
R.bakery=function(G,Kit){
  init(G,Kit); var g=Kit.shell(0xe0c08f,0xfbe6d3,{rug:0xf2b3a8,side:0xf8dcc6,base:0xc9a574}), L=[];
  wainscot(g,0xf4bdb4,0.8,0xfff4e6);
  // 카운터 + 빵
  var ty=counter(g,-2.1,0.5,0xe8a58f,0xb98a56);
  basket(g,-1.85,ty,3.15,function(g,x,y,z){ loaf(g,x-0.06,y,z,0xd9a35c,0.3); loaf(g,x+0.07,y,z+0.02,0xc98c48,-0.4); loaf(g,x,y+0.07,z,0xe0b068,0); });
  basket(g,-1.35,ty,3.15,function(g,x,y,z){ baguette(g,x-0.06,y+0.03,z,0.15); baguette(g,x+0.02,y+0.04,z,0.3); baguette(g,x+0.08,y+0.03,z,0.05); });
  // 유리 진열(케이크/도넛)
  B(g,0.62,0.3,0.34,gl(),-0.62,ty+0.15,3.14); B(g,0.64,0.03,0.36,0xb98a56,-0.62,ty+0.015,3.14);
  Cy(g,0.09,0.09,0.08,0xfff2d8,-0.8,ty+0.07,3.12); Cy(g,0.09,0.09,0.08,0xf4b6c0,-0.62,ty+0.07,3.12); Cy(g,0.09,0.09,0.08,0xb98a60,-0.44,ty+0.07,3.12);
  Sp(g,0.04,0xe85a6a,-0.62,ty+0.15,3.12); Sp(g,0.04,0xe85a6a,-0.8,ty+0.15,3.12);
  // 계산대
  B(g,0.3,0.14,0.24,0xd8c7a8,0.2,ty+0.07,3.15); B(g,0.2,0.12,0.02,0x5a6a5a,0.2,ty+0.2,3.04).rotation.x=-0.3; Sp(g,0.05,em(0xffd88a,0.8),0.38,ty+0.06,3.1);
  // 오븐
  B(g,1.3,1.25,0.62,0xb86a56,1.62,0.62,3.28); B(g,1.4,0.1,0.7,0x8f4f40,1.62,1.28,3.28); Cy(g,0.2,0.2,1.7,0xa85d4c,1.95,2.1,3.45);
  B(g,0.7,0.5,0.04,em(0xff9a3a,0.9),1.62,0.55,2.96); Sp(g,0.35,em(0xff9a3a,0.9),1.62,0.8,2.96,1,0.45,0.1);
  B(g,0.8,0.62,0.03,0x5a3a30,1.62,0.55,2.94); B(g,0.62,0.44,0.02,em(0xff8a30,1.0),1.62,0.55,2.925);
  row(3,1.3,1.95,function(x,i){ loaf(g,x,1.4,3.2,0xd9a35c,i); });
  B(g,0.5,0.02,0.3,0x6a5a4a,1.62,1.34,3.05); Cy(g,0.02,0.02,0.9,0x8a6a44,2.45,0.45,3.2,5).rotation.z=0.1;
  // 벽: 간판, 선반, 창, 조명
  sign(g,['오늘의 빵','바게트  2,000','크루아상  2,500','단팥빵  1,800'],-0.95,2.3,3.6,1.9,0.78,{bg:'#fff1dc',fg:'#8a4a2a',size:0.12,top:0.2,lh:0.75,border:'#d99a6a',bw:8,firstBig:true},0xb98a56);
  shelfBoard(g,-2.5,0.55,1.55,3.45); uprights(g,-2.45,0.5,1.2,1.55);
  row(5,-2.3,0.3,function(x,i){ i%2?baguette(g,x,1.75,3.5,0.5):loaf(g,x,1.64,3.45,0xd9a35c,i); });
  win(g,1.0,2.15,0.7,0.55); bulbs(g,2.65,-2.5,2.5,14,[0xffd88a,0xf4a0a8,0xa8d8c0],3.3);
  // 측면: 빵 선반(오른쪽), 밀가루 포대(왼쪽)
  [0.5,0.95,1.4].forEach(function(y){ B(g,0.26,0.04,1.2,0xb98a56,2.5,y,1.6); row(4,1.1,2.1,function(z,i){ loaf(g,2.5,y+0.07,z,i%2?0xd9a35c:0xc98c48,PI/2); }); });
  B(g,0.05,1.6,1.2,0x9c7a4e,2.62,0.8,1.6);
  row(3,0.9,2.0,function(z,i){ Sp(g,0.17,0xf4ecdc,-2.45,0.15,z,1,0.9,1); Sp(g,0.05,0xd8c8a8,-2.45,0.34,z); });
  Sp(g,0.17,0xf4ecdc,-2.45,0.45,1.45,1,0.9,1); B(g,0.3,0.15,0.04,0xe85a6a,-2.45,0.2,0.74);
  Cy(g,0.03,0.03,0.4,0xd9b878,-2.0,0.03,3.0,6).rotation.z=PI/2;
  // 주민
  reg(g,L,person({shirt:0xffffff,apron:0xfff4e6,hat:'chef',hair:0x8a5a3a,skin:0xf5d2b4,s:0.9}),-0.9,0.0,3.46,{k:'keeper'}).position.y=0;
  reg(g,L,person({shirt:0xf4a0b0,skirt:0xc98aa8,hair:0x5a3828,style:'bun',s:0.95}),2.1,0,0.6,{k:'pace',x1:1.9,z1:2.9,x2:0.8,z2:2.9,sp:0.3,pause:3});
  reg(g,L,rabbit(0xf4ece4),-0.1,ty,3.1,{k:'hop',h:0.1},0.0);
  reg(g,L,dog(0xd9a35c,0xb87a3a),-2.35,0,-0.7,{k:'idle',tw:7},0.5);
  return fin(g,L);
};

/* ═════════ 꽃집 ═════════ */
R.flower=function(G,Kit){
  init(G,Kit); var g=Kit.shell(0xcfe3b9,0xfdf2e4,{rug:0xf6c6d4,side:0xf7e1ea,base:0xb8d0a0}), L=[];
  wainscot(g,0xbfdcb0,0.7,0xfff8ec);
  // 격자 트렐리스 + 걸이 식물
  row(9,-2.4,2.4,function(x){ B(g,0.04,1.6,0.03,0xcaa56e,x,1.9,3.58).userData.keep=1; }); row(4,1.3,2.7,function(y){ B(g,5.0,0.04,0.03,0xcaa56e,0,y,3.57); });
  row(14,-2.4,2.4,function(x,i){ Sp(g,0.08,i%3?0x7fb87a:0x93c98c,x,1.5+((i*5)%4)*0.35,3.52,1,0.7,0.5); });
  hangPlant(g,-1.9,2.2,3.2,0xe0a070); hangPlant(g,-0.3,2.35,3.2,0xd89ab0); hangPlant(g,1.9,2.2,3.2,0x9ac0e0);
  sign(g,['꽃 시세','장미  3,000','튤립  2,500','해바라기  2,000'],0.8,2.15,3.45,1.6,0.8,{bg:'#fff6ea',fg:'#c0587a',size:0.12,top:0.2,lh:0.75,border:'#f0b0c0',bw:8,firstBig:true},0x9c7a4e);
  // 카운터 + 꽃다발
  var ty=counter(g,-2.0,-0.2,0xf4cdbc,0xcaa56e);
  Cy(g,0.07,0.06,0.18,gl(0xf4f0e0),-1.7,ty+0.09,3.15,8); [0xe85a7a,0xf6d96a,0xf8a0b8].forEach(function(c,i){ flower(g,-1.7+(i-1)*0.05,ty+0.14,3.15,c,0.2,0.06); });
  B(g,0.32,0.14,0.2,0xe8d8c0,-0.7,ty+0.07,3.15); Sp(g,0.06,0xe85a7a,-0.7,ty+0.18,3.1); B(g,0.18,0.18,0.03,0xfff2d8,-1.15,ty+0.12,3.0).rotation.x=-0.2;
  // 계단식 꽃 진열
  [0.0,0.38,0.76].forEach(function(y,i){ B(g,1.7-i*0.12,0.38,0.45-i*0.0,0xcaa56e,1.55,y+0.19-0.0,3.3-i*0.0+(i*0.0)); });
  B(g,1.55,0.05,0.45,0xb88c58,1.55,0.0+0.38+0.02,3.18);
  row(3,0.95,2.15,function(x,i){ bucket(g,x,0.38,3.14,[0xe85a7a,0xf8a0b8,0xf6d96a,0xffffff],5); });
  row(3,1.0,2.1,function(x,i){ bucket(g,x,0.76+0.0,3.3,[0xb08ae0,0xf6d96a,0xf2a060],4); });
  // 측면: 화분 선반 + 벤치
  [0.45,0.9,1.35].forEach(function(y){ B(g,0.28,0.04,1.3,0xcaa56e,-2.5,y,1.4); row(4,0.85,1.95,function(z,i){ pot(g,-2.5,y,z,[0xe0a070,0xd89ab0,0xe8c070][i%3],0.09); flower(g,-2.5,y+0.1,z,[0xf8a0b8,0xe85a7a,0xb08ae0,0xf6d96a][i%4],0.14,0.06); }); });
  B(g,0.05,1.5,1.3,0xb88c58,-2.62,0.75,1.4);
  bucket(g,2.5,0,1.0,[0xf6d96a,0xf8a0b8],4); bucket(g,2.5,0,1.5,[0xe85a7a,0xffffff],4); bucket(g,2.5,0,2.0,[0xb08ae0,0xf2a060],4);
  Cy(g,0.1,0.12,0.2,0x6aa0c0,2.45,0.1,2.6,10); Cy(g,0.02,0.02,0.2,0x6aa0c0,2.58,0.22,2.6,5).rotation.z=-0.8;
  reg(g,L,person({shirt:0xf4a0b8,apron:0xfff4e6,hat:'straw',hatC:0xf48aa0,hair:0x7a4a2a,style:'tail',s:0.9}),-1.0,0,3.46,{k:'keeper'});
  reg(g,L,person({shirt:0x9ac0e0,skirt:0x6a8ab8,hair:0xe8c060,style:'long',s:0.95}),-2.15,0,0.4,{k:'pace',x1:-1.9,z1:2.9,x2:-0.7,z2:2.9,sp:0.3,pause:3});
  reg(g,L,bird(0x7ac0e8,0x4a90c8),-1.9,2.6,3.2,{k:'peck',ry:0.2},0.2);
  reg(g,L,cat(0xf0a860,0xfff1e0),-0.1,ty,3.15,{k:'sleep',tw:2.5,ta:0.3},0);
  return fin(g,L);
};

/* ═════════ 우체국 ═════════ */
R.post=function(G,Kit){
  init(G,Kit); var g=Kit.shell(0xb9a58a,0xf3e4d0,{rug:0xd9806f,side:0xeed8c0,base:0x9a8068}), L=[];
  wainscot(g,0xd9806f,0.85,0xf8ecd8);
  // 분류 칸막이 선반 (좌측 뒷벽)
  B(g,2.2,1.5,0.3,0x9c7a4e,-1.3,1.45,3.45); B(g,2.05,1.35,0.02,0x6a5238,-1.3,1.45,3.29);
  var lc=[0xf8f0e0,0xe8d8b8,0xfff8e8];
  for(var i=0;i<5;i++) for(var j=0;j<4;j++){ var x=-2.15+i*0.43,y=0.95+j*0.34; B(g,0.38,0.3,0.02,0x7a5a3a,x,y,3.285); B(g,0.3,0.02,0.18,lc[(i+j)%3],x,y-0.1,3.2); B(g,0.2,0.14,0.04,lc[(i*2+j)%3],x,y,3.22).rotation.z=((i+j)%3-1)*0.15; }
  Sp(g,0.04,0xe85a5a,-2.15,2.18,3.28); Sp(g,0.04,0x6a9ae0,-0.4,2.18,3.28);
  // 카운터(오른쪽) + 종/저울/도장
  var ty=counter(g,0.0,2.2,0x6a8aa8,0xcaa56e);
  B(g,2.1,0.5,0.02,gl(0xe0f0f8),1.1,ty+0.3,3.05); B(g,2.14,0.04,0.06,0x6a5238,1.1,ty+0.04,3.05); B(g,2.14,0.04,0.06,0x6a5238,1.1,ty+0.56,3.05);
  Cy(g,0.07,0.09,0.05,0xe8c060,0.5,ty+0.03,3.15,10); Sp(g,0.05,0xf0d070,0.5,ty+0.08,3.15,1,0.6,1);
  B(g,0.3,0.04,0.24,0x5a6a7a,1.5,ty+0.03,3.2); Cy(g,0.05,0.05,0.1,0x9a4a4a,1.9,ty+0.07,3.15,8); Cy(g,0.02,0.02,0.14,0x6a5238,1.9,ty+0.17,3.15,6);
  sign(g,['택배 접수','편지 · 소포 · 등기','평일 9시 - 6시'],1.15,2.1,3.6,1.9,0.78,{bg:'#fdf3e0',fg:'#b8483c',size:0.13,top:0.22,lh:0.75,border:'#d9806f',bw:8,firstBig:true},0x6a8aa8);
  // 우편 마크(뿔 모양)
  Sp(g,0.14,em(0xe8c060,0.7),0.0,2.5,3.5,1,1,0.3);
  // 오른쪽 벽: 우편함 격자
  for(var k=0;k<3;k++) for(var m=0;m<6;m++){ var z=0.9+m*0.28, y=0.9+k*0.3; B(g,0.22,0.26,0.24,0x8a9aa8,2.5,y,z); B(g,0.02,0.2,0.18,0xc8d4dc,2.385,y,z); Sp(g,0.02,0xe8c060,2.37,y,z+0.04); }
  // 왼쪽: 빨간 우체통 + 소포 상자 더미
  Cy(g,0.17,0.17,0.62,0xe06a5a,-2.42,0.41,0.9,12); Sp(g,0.17,0xe06a5a,-2.42,0.72,0.9,1,0.6,1); B(g,0.2,0.04,0.02,0x2a2a2a,-2.27,0.65,0.9); Cy(g,0.14,0.18,0.1,0xb84a40,-2.42,0.05,0.9,12);
  var pc=[0xc9a06c,0xd8b480,0xb88e58]; row(3,1.5,2.5,function(z,i){ B(g,0.4,0.28,0.34,pc[i],-2.42,0.14,z); B(g,0.06,0.285,0.35,0xe8d8b0,-2.42,0.14,z); });
  B(g,0.34,0.24,0.3,pc[2],-2.42,0.42,1.9); B(g,0.05,0.245,0.31,0xe8d8b0,-2.42,0.42,1.9); B(g,0.28,0.2,0.26,pc[0],-2.42,0.64,1.95);
  // 편지 자루
  Sp(g,0.2,0xa8b8a0,-2.35,0.2,2.7,1,1,1.1); Sp(g,0.06,0x8a9a80,-2.35,0.42,2.7);
  hlamp(g,-0.6,2.3,2.9,0xffe0a8,0.9);
  reg(g,L,person({shirt:0x6a8aa8,hat:'cap',hatC:0x4a6a88,hair:0x4a3020,style:'short',skin:0xf0c8a8,s:0.92}),1.0,0,3.46,{k:'keeper'});
  reg(g,L,person({shirt:0xe8a870,skirt:0x8a6a58,hair:0xc08a50,style:'tail',s:0.95}),2.1,0,0.6,{k:'pace',x1:-2.1,z1:-0.55,x2:2.1,z2:-0.55,sp:0.4});
  reg(g,L,dog(0xf4e8d8,0xb88a5a),-2.1,0,2.95,{k:'idle',tw:8},0.2);
  reg(g,L,bird(0xc8ccd4,0x9aa0b0,0xe8a060),-2.0,2.3,3.4,{k:'peck',ry:0},0);
  return fin(g,L);
};

/* ═════════ 약국 ═════════ */
R.pharmacy=function(G,Kit){
  init(G,Kit); var g=Kit.shell(0xb4d4c4,0xeaf6f2,{rug:0x9ccdb0,side:0xe0f0ea,base:0xb9d4c8}), L=[];
  wainscot(g,0x8fcaa8,0.75,0xffffff);
  // 초록 십자 네온 간판
  B(g,0.26,0.8,0.1,em(0x3fc07a,0.5),0,2.35,3.55); B(g,0.8,0.26,0.1,em(0x3fc07a,0.5),0,2.35,3.55);
  sign(g,['약 처방','건강 상담 · 약초차'],0,1.65,3.6,1.5,0.5,{bg:'#f4fff8',fg:'#3a8a62',size:0.14,top:0.28,lh:0.5,border:'#8fcaa8',bw:6,firstBig:true},0x6fb890);
  // 왼쪽 약초병 선반 (3단)
  uprights(g,-2.55,-0.35,0.4,2.5,3.45,0x9c7a4e); [0.65,1.1,1.55,2.0,2.45].forEach(function(y,k){ shelfBoard(g,-2.55,-0.35,y,3.45,0xb98a56);
    row(7,-2.4,-0.5,function(x,i){ if(k===4) return; jar(g,x,y+0.025,3.42,[0x8fc88a,0xe8c46a,0xc79ad8,0xe8908a,0x7ab8d8,0xd8a070][(i+k)%6],[0x9c7a4e,0xf0e8d0][(i+k)%2],0.2+((i*3+k)%3)*0.03); }); });
  row(4,-2.3,-0.6,function(x,i){ Cy(g,0.02,0.02,0.3,0x8a9a6a,x,2.62,3.4,4); Sp(g,0.07,0x8fb870,x,2.78,3.4,1,1.4,0.6); });
  // 약장 서랍(오른쪽 뒷벽) + 계산대/저울
  B(g,1.6,1.5,0.3,0xa8794e,1.55,1.5,3.45); for(var a=0;a<4;a++) for(var b=0;b<5;b++){ B(g,0.28,0.22,0.02,0xc8975c,0.95+b*0.32,0.95+a*0.3+0.2,3.29); Sp(g,0.02,0xe8d8a0,0.95+b*0.32,0.95+a*0.3+0.2,3.27); }
  var ty=counter(g,0.6,2.3,0xf4fbf6,0x8fcaa8,0.7);
  B(g,0.02,0.4,0.02,0xb89a50,1.0,ty+0.2,3.15); B(g,0.5,0.02,0.02,0xb89a50,1.0,ty+0.4,3.15); Cy(g,0.09,0.09,0.015,0xd8b860,0.77,ty+0.28,3.15,10); Cy(g,0.09,0.09,0.015,0xd8b860,1.23,ty+0.3,3.15,10); Cy(g,0.1,0.12,0.03,0x9c7a4e,1.0,ty+0.015,3.15,8);
  Cy(g,0.1,0.08,0.1,0xe8e4dc,1.6,ty+0.05,3.12,10); Cy(g,0.015,0.015,0.16,0x9c7a4e,1.64,ty+0.14,3.12,4).rotation.z=0.5;
  row(3,1.85,2.15,function(x,i){ bottle(g,x,ty,3.2,[0xe8a070,0x8fc88a,0x9ac0e8][i],0.14); });
  // 왼쪽 벽: 구급함 + 포스터; 오른쪽: 화분 + 체중계
  B(g,0.28,0.5,0.4,0xf8fff8,-2.48,1.4,2.2); B(g,0.02,0.3,0.06,em(0xe85a6a,0.6),-2.33,1.4,2.2); B(g,0.06,0.02,0.3,em(0xe85a6a,0.6),-2.33,1.4,2.2);
  B(g,0.3,0.06,0.3,0xf0f4f0,2.45,0.04,1.2); Cy(g,0.1,0.1,0.02,0xd8e8e0,2.45,0.075,1.2,10); Cy(g,0.015,0.015,0.9,0xd8e8e0,2.45,0.5,1.2,5); Sp(g,0.07,0x8fcaa8,2.45,0.96,1.2);
  g.add(Kit.plant(2.45,0,2.5)); g.add(Kit.plant(-2.45,0,0.9));
  B(g,0.26,0.4,0.28,0xeaf6f0,2.5,0.2,1.8); [0.1,0.2,0.3].forEach(function(y){ B(g,0.22,0.02,0.02,0x8fcaa8,2.37,y,1.8); });
  hlamp(g,1.5,2.3,2.8,0xe8fff0,0.9);
  reg(g,L,person({shirt:0xffffff,sleeve:0xffffff,apron:0xeaf6f0,hat:'nurse',hatC:0xffffff,hair:0x3a2a28,style:'bun',glasses:true,s:0.9}),1.6,0,3.46,{k:'keeper'});
  reg(g,L,person({shirt:0xc8b8d8,skirt:0x9a8ab0,hair:0xd8d8d8,style:'bun',s:0.88}),-2.1,0,0.4,{k:'pace',x1:-1.8,z1:2.9,x2:-0.9,z2:2.9,sp:0.28,pause:3});
  reg(g,L,cat(0xffffff,0xf8e8e0),2.1,ty,3.12,{k:'sleep',tw:3},0);
  reg(g,L,rabbit(0xd8d4d0),2.4,0,0.5,{k:'hop',h:0.1},-0.4);
  return fin(g,L);
};

/* ═════════ 광장 카페 ═════════ */
function cup(g,x,y,z,c){ Cy(g,0.05,0.035,0.06,c||0xffffff,x,y+0.03,z,10); Tr(g,0.025,0.008,c||0xffffff,x+0.06,y+0.03,z,PI); }
function bistro(g,x,z,topC){ Cy(g,0.22,0.22,0.04,topC||0xf0e0c8,x,0.62,z,14); Cy(g,0.025,0.025,0.6,0x5a4a3a,x,0.31,z,6); Cy(g,0.13,0.13,0.02,0x5a4a3a,x,0.01,z,10); }
function cake(g,x,y,z,c,top){ Cy(g,0.09,0.09,0.07,c,x,y+0.035,z,12); Sp(g,0.03,top||0xe85a6a,x,y+0.1,z); }
R.cafe=function(G,Kit){
  init(G,Kit); var g=Kit.shell(0x9b7556,0xcfe0cd,{rug:0xe8d4b0,side:0xc2d8c0,base:0xf2ead8}), L=[];
  wainscot(g,0xf6efde,0.8,0x9b7556);
  // 긴 카운터 + 에스프레소 머신 + 케이크 쇼케이스
  var ty=counter(g,-2.4,1.0,0xb98a5e,0xf4efe4,0.8);
  B(g,0.6,0.3,0.3,0xc8ccd0,-1.9,ty+0.15,3.2); B(g,0.64,0.06,0.34,0x8a9098,-1.9,ty+0.32,3.2); Cy(g,0.04,0.04,0.12,0x5a6068,-2.05,ty+0.08,3.05,6); Cy(g,0.04,0.04,0.12,0x5a6068,-1.75,ty+0.08,3.05,6); Sp(g,0.04,em(0xff8a5a,0.9),-1.9,ty+0.2,3.04);
  cup(g,-2.05,ty,2.98,0xf4a0a8); cup(g,-1.75,ty,2.98,0x9ac0e8);
  B(g,0.8,0.3,0.36,gl(),-0.95,ty+0.16,3.15); B(g,0.82,0.03,0.38,0xf4efe4,-0.95,ty+0.015,3.15); row(3,-1.2,-0.7,function(x,i){ cake(g,x,ty+0.03,3.15,[0xf8e0c0,0xf4b6c0,0x8a5a3a][i],[0xe85a6a,0xf6d96a,0xf8f0e0][i]); });
  Cy(g,0.1,0.1,0.02,0xf4efe4,-0.1,ty+0.04,3.1,12); cake(g,-0.1,ty+0.04,3.1,0xf4c8a0,0xe85a6a); Cy(g,0.14,0.15,0.2,gl(),0.45,ty+0.1,3.1,10);
  // 벽 장식: 메뉴 칠판, 선반에 컵/원두 병
  sign(g,['오늘의 커피','아메리카노  3,500','카페라떼  4,200','딸기 케이크  5,500'],-0.45,2.1,3.6,2.0,0.95,{bg:'#34483c',fg:'#f6ecd6',size:0.1,top:0.2,lh:0.76,border:'#c8a070',bw:10,firstBig:true},0x8a6a44);
  shelfBoard(g,0.9,2.5,1.5,3.45); uprights(g,0.9,2.5,1.2,1.5); row(5,1.05,2.35,function(x,i){ cup(g,x,1.525,3.45,[0xf4a0a8,0xffffff,0x9ac0e8,0xf6d96a,0xc8e0b0][i]); });
  shelfBoard(g,0.9,2.5,2.0,3.45); row(4,1.1,2.3,function(x,i){ jar(g,x,2.025,3.45,0x8a5a3a,0xe8d8b0,0.2); });

  // 벽 쪽 비스트로 테이블 + 의자
  [0.7,1.9].forEach(function(z){ bistro(g,2.42,z); cup(g,2.42,0.64,z,0xf4a0a8); });
  [0.7,1.9].forEach(function(z){ bistro(g,-2.42,z,0xdce8d4); }); cup(g,-2.42,0.64,0.7,0xffffff);
  stool(g,2.2,0.2,0xc87a5a); stool(g,-2.2,1.2,0xc87a5a);
  hlamp(g,2.42,1.8,0.7,0xffd88a,1); hlamp(g,-2.42,1.8,1.9,0xffd88a,1); hlamp(g,0.4,2.2,2.95,0xffe0a8,0.9);
  g.add(Kit.plant(2.45,0,2.7)); g.add(Kit.plant(-2.45,0,2.75));
  reg(g,L,person({shirt:0xf4efe4,apron:0x6a8a70,hat:'cap',hatC:0x6a8a70,hair:0x3a2820,style:'tail',s:0.9}),-1.2,0,3.46,{k:'work'});
  var s1=reg(g,L,person({shirt:0xe8a8a0,skirt:0x8a7a9a,hair:0xb87a4a,style:'long',s:0.8}),2.18,0.22,0.7,{k:'browse'},-PI/2+0.2); // 앉은 손님(의자 없이 테이블 옆)
  reg(g,L,person({shirt:0x9ac0d8,pants:0x6a7a8a,hair:0x2a2a2a,style:'short',glasses:true,s:0.95}),0.5,0,-0.55,{k:'pace',x1:-0.6,z1:2.9,x2:1.5,z2:2.9,sp:0.35,pause:2.5});
  reg(g,L,cat(0xd89a60,0xfff1e0),0.7,ty,3.15,{k:'sleep'},0);
  reg(g,L,dog(0xe8b878,0xc8883a),-2.35,0,2.95,{k:'idle',tw:8},0.3);
  return fin(g,L);
};

/* ═════════ 잡화점 ═════════ */
R.store=function(G,Kit){
  init(G,Kit); var g=Kit.shell(0xb58b5c,0xe8d3a8,{rug:0x8aa87a,side:0xdfc796,base:0x8a6a44}), L=[];
  wainscot(g,0x9c7a4e,0.7,0xcaa56e);
  // 판자 줄무늬
  row(14,-2.55,2.55,function(x){ B(g,0.02,1.9,0.02,0xd4bc8c,x,1.85,3.59); });
  // 대형 선반 3단
  uprights(g,-2.62,0.9,0.3,2.6,3.45,0x8a6a44);
  [0.55,1.0,1.45,1.9,2.35].forEach(function(y,k){ shelfBoard(g,-2.62,0.9,y,3.45,0xa8794e,0.32);
    row(8,-2.45,0.75,function(x,i){ var t=(i+k*3)%5,c=[0xe8908a,0x8ac0e0,0xe8c46a,0x9ac88a,0xc79ad8][(i+k)%5];
      if(t===0) jar(g,x,y+0.025,3.45,c,0x9c7a4e,0.18); else if(t===1) Cy(g,0.06,0.06,0.16,c,x,y+0.105,3.45,10); else if(t===2) B(g,0.16,0.18,0.12,c,x,y+0.115,3.45); else if(t===3) bottle(g,x,y+0.025,3.45,c,0.17); else { Sp(g,0.07,c,x,y+0.1,3.45); } }); });
  // 걸린 물건: 프라이팬, 랜턴, 밧줄
  row(3,1.2,2.3,function(x,i){ Tr(g,0.14,0.02,0x5a5a60,x,1.75+i*0.1,3.55); B(g,0.03,0.2,0.02,0x5a5a60,x,1.51+i*0.1,3.55); });
  
  sign(g,['잡화점','없는 거 빼고 다 있어요','오늘의 할인 - 사과'],1.7,2.4,3.6,1.7,0.8,{bg:'#fff0d0',fg:'#7a4a2a',size:0.11,top:0.22,lh:0.74,border:'#b98a56',bw:8,firstBig:true},0x8a6a44);
  // 계산대(오른쪽) + 사탕병
  var ty=counter(g,1.1,2.55,0x8a6a44,0xc8975c,0.72);
  B(g,0.3,0.14,0.24,0x9aa088,1.4,ty+0.07,3.15); Sp(g,0.05,em(0xffd88a,0.8),1.6,ty+0.05,3.05); row(3,1.85,2.4,function(x,i){ jar(g,x,ty,3.15,[0xe8708a,0xf0c850,0x8ac8e0][i],0xd8c8a0,0.2); });
  // 통, 상자, 사과 상자
  barrel(g,-2.45,0,0.9); barrel(g,-2.42,0,1.45,0x8a5a38); row(4,0,0,function(){}); Sp(g,0.19,0xe8c070,-2.45,0.53,0.9,1,0.35,1); row(5,-2.5,-2.4,function(x,i){ Sp(g,0.06,0xe85a5a,x,0.55+(i%2)*0.04,1.45+((i*3)%4-1.5)*0.05); });
  crate(g,-2.45,0,2.1,0.4,0.55,0xb98a56); row(4,-2.55,-2.35,function(x,i){ Sp(g,0.075,[0xe86a5a,0x8ac870,0xf0b848,0xe86a5a][i],x,0.3,1.95+(i%2)*0.2); });
  crate(g,2.45,0,1.0,0.4,0.55); crate(g,2.45,0.24,1.0,0.36,0.5,0xa8794e); crate(g,2.45,0,1.65,0.4,0.55); row(4,2.35,2.55,function(x,i){ Sp(g,0.07,0xf0b848,x,0.3,1.5+(i%2)*0.2); });
  Sp(g,0.2,0xd8c8a0,2.4,0.2,2.45,1,1,1.1); Sp(g,0.06,0xb8a880,2.4,0.42,2.45); Sp(g,0.18,0xc8b890,2.5,0.18,2.8,1,1,1);
  Cy(g,0.03,0.03,0.5,0x8a6a44,-0.9,0.25,2.95,6); Cy(g,0.14,0.14,0.04,0xe8d8b0,-0.9,0.55,2.95,10); // 작은 우산꽂이 대신 기둥 장식
  hlamp(g,0.0,2.2,2.9,0xffd88a,1);
  reg(g,L,person({shirt:0x8aa87a,apron:0xd8c8a0,hat:'cap',hatC:0x9a6a4a,hair:0xc8c8c8,style:'short',skin:0xf0c8a0,glasses:true,s:0.95}),1.8,0,3.46,{k:'keeper'});
  reg(g,L,person({shirt:0xe8a870,pants:0x6a7a98,hair:0x3a2a20,style:'short',s:0.85}),-1.6,0,2.9,{k:'browse'},2.8);
  reg(g,L,person({shirt:0xb8a0d8,skirt:0x7a6a9a,hair:0x8a4a30,style:'bun',s:0.9}),1.0,0,-0.55,{k:'pace',x1:-0.6,z1:2.9,x2:1.5,z2:2.9,sp:0.35,pause:2});
  reg(g,L,cat(0xd89a60,0xfff1e0),-2.45,0.5,0.9,{k:'sleep'},0.2).position.y=0.55;
  reg(g,L,rabbit(0xe8d4c0),2.0,0,2.9,{k:'hop',h:0.1},0.3);
  return fin(g,L);
};

/* ═════════ 생선가게 ═════════ */
function fishM(g,c,x,y,z,s){ var f=new T.Group(); s=s||1; Sp(f,0.07*s,c,0,0,0,0.5,0.6,1.5); Co(f,0.04*s,0.08*s,c,0,0,0.12*s,4).rotation.x=PI/2; Sp(f,0.012*s,0x1a1a1a,-0.03*s,0.015*s,-0.09*s); Sp(f,0.012*s,0x1a1a1a,0.03*s,0.015*s,-0.09*s); f.position.set(x,y,z); g.add(f); return f; }
R.fish=function(G,Kit){
  init(G,Kit); var g=Kit.shell(0x8ab4c0,0xdff0f3,{rug:0x8fb8c8,side:0xcfe6ec,base:0x7aa4b8}), L=[];
  wainscot(g,0x6fa9c4,0.9,0xf4fbfc); row(6,-2.4,2.4,function(x){ B(g,0.28,0.18,0.02,0xf4fbfc,x,0.6+((x*7)%2>1?0.3:0),3.55); });
  // 얼음 진열대(왼쪽~중앙)
  B(g,3.4,0.7,0.5,0x7aa4b8,-0.8,0.35,3.25); B(g,3.3,0.06,0.58,0xdce8ec,-0.8,0.72,3.22);
  var ice=B(g,3.2,0.14,0.44,0xe6f4fa,-0.8,0.8,3.25); ice.rotation.x=-0.12;
  row(18,-2.35,0.7,function(x,i){ var o=B(g,0.1,0.07,0.08,0xf4fcff,x+((i*13)%7)*0.02,0.9+(i%2)*0.02,3.3-(i%3)*0.07); o.rotation.y=i; });
  var fc=[0xb8c4d0,0xe88a6a,0x8aa8c8,0xd8d8c8,0xe8a070,0x9ab0b8];
  row(10,-2.3,0.6,function(x,i){ var f=fishM(g,fc[i%6],x,0.93+(i%2)*0.04,3.18+((i*5)%3)*0.05,1.3); f.rotation.y=PI/2+(i%3-1)*0.3; f.rotation.z=(i%2)*0.1; });
  Sp(g,0.1,0xe8603a,-2.4,0.96,3.05,1,0.8,1.3); Cy(g,0.05,0.07,0.1,0xf4a070,-1.9,0.92,3.0,8);
  // 저울
  B(g,0.3,0.06,0.24,0x9aa0a8,0.55,0.77,3.0); Cy(g,0.1,0.1,0.02,0xd8dce0,0.55,0.82,3.0,10); B(g,0.2,0.1,0.02,0x2a3a4a,0.55,0.96,3.1);
  // 계산대(오른쪽)
  var ty=counter(g,1.2,2.4,0x6fa9c4,0xe8f4f8,0.8);
  Cy(g,0.14,0.12,0.16,0xf4a070,1.5,ty+0.08,3.15,10); fishM(g,0xe88a6a,1.5,ty+0.18,3.15,1.2).rotation.y=0.6; B(g,0.2,0.16,0.18,0xd0d4d8,2.05,ty+0.08,3.15);
  // 벽: 간판, 어망, 부표, 노
  sign(g,['신선한 생선','오늘 아침 직송','고등어 · 오징어 · 새우'],1.2,2.2,3.6,1.8,0.8,{bg:'#e4f6fa',fg:'#2a6a8a',size:0.11,top:0.22,lh:0.75,border:'#6fa9c4',bw:8,firstBig:true},0x3a6a88);
  row(8,-2.5,-0.7,function(x){ Cy(g,0.008,0.008,1.0,0xc8b888,x,1.85,3.56,4); }); row(6,1.5,2.5,function(y){ B(g,1.9,0.01,0.01,0xc8b888,-1.6,y-0.0,3.56); });
  row(6,-2.4,-0.8,function(x,i){ B(g,1.8,0.01,0.01,0xc8b888,-1.6,1.35+i*0.19,3.55); });
  [[-2.5,2.6,0xe8603a],[-2.2,2.5,0xf8f0e8],[-0.5,2.6,0xf0c850]].forEach(function(b){ Sp(g,0.12,b[2],b[0],b[1],3.5); Cy(g,0.008,0.008,0.4,0xc8b888,b[0],b[1]+0.25,3.5,4); });
  var oar=Cy(g,0.025,0.025,1.4,0xb98a56,0.4,2.0,3.5,6); oar.rotation.z=0.5; B(g,0.2,0.4,0.03,0xb98a56,0.75,2.55,3.5).rotation.z=0.5;
  // 수조(왼쪽 벽, 얇게) + 헤엄치는 물고기
  B(g,0.34,0.5,1.4,0x5a7a88,-2.45,0.25,1.5); B(g,0.32,0.55,1.3,gl(0x9adcec),-2.45,0.78,1.5); B(g,0.3,0.03,1.3,0xe8e0c0,-2.45,0.52,1.5);
  var tank=[]; [0xe88a3a,0xf0d050,0x7ab0e8,0xe86a8a,0xf0a050].forEach(function(c,i){ var f=fishM(g,c,-2.45,0.7+(i%3)*0.1,1.5,1.1); f.userData.o=i; tank.push(f); });
  Sp(g,0.08,0x7ab870,-2.45,0.6,1.1,0.7,1.2,0.7); Sp(g,0.07,0x6aa860,-2.45,0.6,1.95,0.7,1.4,0.7);
  // 얼음 상자 + 통 (오른쪽)
  [0.8,1.5,2.2].forEach(function(z,i){ B(g,0.42,0.3,0.5,0xf4fbfc,2.45,0.15,z); B(g,0.38,0.04,0.46,0xdcecf2,2.45,0.31,z); fishM(g,fc[i],2.45,0.35,z,1.1).rotation.y=PI/2; });
  B(g,0.38,0.26,0.46,0xf4fbfc,2.45,0.43,1.15); barrel(g,2.45,0,2.65,0x6a8a9a);
  hlamp(g,-1.0,2.3,2.9,0xfff0d0,0.9);
  reg(g,L,person({shirt:0xf4f4f0,apron:0x4a8aa8,hat:'kerchief',hatC:0x4a8aa8,hair:0x4a3a2a,style:'short',skin:0xe8b890,s:1.0}),1.8,0,3.46,{k:'keeper'});
  reg(g,L,person({shirt:0xf0b0a0,skirt:0x8a7a9a,hair:0x3a2a28,style:'tail',s:0.9}),0,0,-0.55,{k:'pace',x1:-0.6,z1:2.9,x2:1.5,z2:2.9,sp:0.4,pause:2.5});
  reg(g,L,cat(0x7a7a88,0xe8e8f0),-0.55,0,2.95,{k:'idle',tw:6},0.1);
  reg(g,L,bird(0xf8f8f8,0xb8c4d0,0xf0a030),2.45,0.6,1.5,{k:'peck',ry:0.1},0.1);
  return fin(g,L,function(t){ tank.forEach(function(f){ var o=f.userData.o; f.position.z=1.5+Math.sin(t*0.7+o*1.9)*0.5; f.rotation.y=Math.cos(t*0.7+o*1.9)>0?0:PI; f.rotation.y+= Math.PI/2*0; f.position.y=0.7+(o%3)*0.1+Math.sin(t*1.3+o)*0.03; }); });
};

/* ═════════ 여관 ═════════ */
function bed(g,x,z,wood,quilt,pillow){
  B(g,1.4,0.26,0.7,wood,x,0.13,z); B(g,1.34,0.14,0.66,0xfaf3e6,x,0.33,z); B(g,0.5,0.5,0.08,wood,x+(x<0?-0.67:0.67),0.5,z); B(g,0.66,0.08,0.66,wood,x+(x<0?-0.5:0.5),0.34,z-0.0)
  ; var q=B(g,0.85,0.14,0.68,quilt,x+(x<0?0.25:-0.25),0.4,z); Sp(g,0.17,pillow,x+(x<0?-0.5:0.5),0.46,z,1.4,0.5,2.0);
  row(3,-0.2,0.2,function(dx,i){ Sp(g,0.06,0xf8e8c8,x+dx+(x<0?0.25:-0.25),0.49,z,1,0.5,1); });
}
R.inn=function(G,Kit){
  init(G,Kit); var g=Kit.shell(0x8a6140,0xe9d3b4,{rug:0xa8483c,side:0xdfc6a0,base:0x5a3e28}), L=[];
  // 대들보
  [-2.5,-1.0,1.0,2.5].forEach(function(x){ B(g,0.14,2.9,0.08,0x6a4a30,x,1.45,3.57); }); B(g,5.4,0.14,0.08,0x6a4a30,0,2.7,3.57); B(g,5.4,0.12,0.08,0x6a4a30,0,1.9,3.57);
  // 벽난로
  B(g,1.6,1.3,0.5,0x9a8f86,0,0.65,3.35); B(g,1.8,0.12,0.6,0x7a5a38,0,1.32,3.33); B(g,1.1,0.95,0.04,0x2a1a14,0,0.5,3.2); Sp(g,0.55,0x2a1a14,0,0.98,3.2,1,0.3,0.1);
  var f1=Co(g,0.18,0.5,em(0xff8a2a,1.0),-0.2,0.3,3.14,6), f2=Co(g,0.22,0.65,em(0xffb43a,1.0),0.05,0.35,3.14,6), f3=Co(g,0.14,0.4,em(0xff6a2a,1.0),0.3,0.27,3.14,6);
  Cy(g,0.05,0.05,0.5,0x6a4a30,-0.2,0.08,3.1,6).rotation.z=PI/2; B(g,1.0,0.06,0.3,0x4a3020,0,0.03,3.12);
  B(g,1.0,1.0,0.3,0x9a8f86,0,1.8,3.45);
  row(3,-0.5,0.5,function(x,i){ Cy(g,0.03,0.03,0.18,[0xfff0d0,0xf8e0b0,0xfff0d0][i],x,1.45,3.3,6); Sp(g,0.025,em(0xffcc50,1.0),x,1.57,3.3,1,1.4,1); });
  Sp(g,0.14,0xd8c8a0,-0.6,1.42,3.2,1,0.5,1);
  // 침대 2개 (뒤쪽 모서리)
  bed(g,-1.85,3.12,0x7a5230,0xd86a6a,0xfaf0e0); bed(g,1.85,3.12,0x7a5230,0x6a8ac0,0xfaf0e0);
  // 간판 + 열쇠걸이
  sign(g,['여관','하룻밤 20  (조식 포함)'],-0.2,2.45,3.6,2.2,0.45,{bg:'#5a3e28',fg:'#fbe6b8',size:0.15,top:0.3,lh:0.5,border:'#c8a060',bw:6,firstBig:true},0x3a2818);
  B(g,0.5,0.14,0.04,0x6a4a30,-1.7,1.5,3.58); row(4,-1.9,-1.5,function(x){ Cy(g,0.012,0.012,0.1,0xe8c060,x,1.41,3.54,4); Sp(g,0.03,0xe8c060,x,1.35,3.54); });
  // 랜턴(천장) + 창
  hlamp(g,-1.2,2.15,2.9,0xffb860,1.1); hlamp(g,1.2,2.15,2.9,0xffb860,1.1); hlamp(g,2.45,1.7,1.0,0xffb860,1);
  win(g,1.6,2.15,0.5,0.4,0x6a4a30);
  // 측면: 맥주통/잔, 트렁크, 촛불 탁자
  barrel(g,-2.45,0,0.9,0x8a5a38); barrel(g,-2.45,0,1.5,0x9a6e42); row(2,-2.55,-2.35,function(x,i){ Cy(g,0.05,0.045,0.1,0xe8c88a,x,0.56,0.9+i*0.1,8); }); B(g,0.2,0.03,0.2,0x7a5230,-2.45,0.52,0.9);
  B(g,0.4,0.3,0.55,0x7a5a3a,2.45,0.15,0.9); B(g,0.42,0.06,0.57,0xb88a50,2.45,0.31,0.9); B(g,0.36,0.26,0.5,0x6a4a30,2.45,0.43,0.9+0.0).position.set(2.45,0.54,0.9);
  Cy(g,0.14,0.14,0.04,0x9c7a4e,2.45,0.55,2.0,10); Cy(g,0.03,0.03,0.52,0x6a4a30,2.45,0.27,2.0,6); Cy(g,0.02,0.02,0.1,0xfff0d0,2.45,0.62,2.0,6); Sp(g,0.02,em(0xffcc50,1.0),2.45,0.7,2.0,1,1.5,1);
  Sp(g,0.22,0x9a4a4a,-2.4,0.07,2.4,1.2,0.4,1.2); // 작은 방석
  glow(g,0,1.6,2.4,0xffb070,0.7,8);
  reg(g,L,person({shirt:0xb87a8a,skirt:0x8a5a6a,apron:0xf4ead8,hat:'kerchief',hatC:0xf4ead8,hair:0xc8c8c8,style:'bun',s:0.92}),0.0,0,2.98,{k:'keeper'});
  reg(g,L,person({shirt:0x6a8a68,pants:0x5a4a3a,hat:'cap',hatC:0x8a5a3a,hair:0x6a4a2a,style:'short',s:0.95}),0.5,0,-0.55,{k:'pace',x1:-0.6,z1:2.9,x2:1.5,z2:2.9,sp:0.38,pause:2.5});
  var d=reg(g,L,dog(0xd8b890,0xa8784a),-0.9,0,2.9,{k:'sleep',sy:0.8,tw:2,ta:0.2},0.6); d.scale.y=0.8; d.rotation.y=0.9;
  reg(g,L,cat(0xf0e4d0,0xffffff),-1.85,0.45,3.12,{k:'sleep'},0.2);
  var fl=function(t){ f1.scale.y=0.9+Math.sin(t*9)*0.15; f2.scale.y=0.9+Math.sin(t*7+1)*0.18; f3.scale.y=0.9+Math.sin(t*11+2)*0.15; };
  return fin(g,L,fl);
};

/* ═════════ 재봉소 ═════════ */
function mannequin(g,x,z,c,h){ h=h||1; Cy(g,0.14,0.14,0.03,0x5a4a3a,x,0.02,z,10); Cy(g,0.02,0.02,0.55*h,0x8a6a44,x,0.3*h,z,5); Cy(g,0.13,0.19,0.5,c,x,0.55*h+0.3,z,12); Sp(g,0.13,c,x,0.55*h+0.58,z,1,0.55,0.8); Cy(g,0.04,0.04,0.1,0xe8d4b0,x,0.55*h+0.64,z,6); Sp(g,0.07,0xe8d4b0,x,0.55*h+0.76,z,1,1.1,1); Tr(g,0.13,0.012,0xf0d050,x,0.55*h+0.46,z).rotation.x=PI/2; }
function spool(g,x,y,z,c){ Cy(g,0.05,0.05,0.025,0xd8c8a8,x,y-0.045,z,8).rotation.x=PI/2; Cy(g,0.05,0.05,0.025,0xd8c8a8,x,y+0.045,z,8).rotation.x=PI/2; Cy(g,0.04,0.04,0.07,c,x,y,z,8).rotation.x=PI/2; }
R.tailor=function(G,Kit){
  init(G,Kit); var g=Kit.shell(0xcdb89a,0xe4d8ee,{rug:0xd8a8c8,side:0xdccfe8,base:0xb8a0c0}), L=[];
  row(8,-2.45,2.45,function(x,i){ B(g,0.22,2.0,0.02,0xf4d8e4,x,1.3,3.58); }); wainscot(g,0xb89ac8,0.7,0xf4ead8);
  // 원단 롤 선반 (왼쪽 뒷벽)
  B(g,2.0,1.6,0.34,0xa8794e,-1.5,1.0,3.42); B(g,1.9,1.5,0.02,0x6a5238,-1.5,1.0,3.24);
  var fc=[0xe8708a,0x7ab0e0,0xf0d050,0x9ac88a,0xc79ad8,0xf0a070,0xf8f0e8,0x6a8a98];
  for(var r=0;r<3;r++) for(var cI=0;cI<4;cI++){ var x=-2.2+cI*0.46, y=0.48+r*0.5; Cy(g,0.13,0.13,0.4,fc[(r*4+cI)%8],x,y,3.2,10).rotation.z=PI/2; Cy(g,0.14,0.14,0.02,0xf4ead8,x+0.2,y,3.2,10).rotation.z=PI/2; Cy(g,0.14,0.14,0.02,0xf4ead8,x-0.2,y,3.2,10).rotation.z=PI/2; }
  for(var q=0;q<4;q++) B(g,1.95,0.05,0.34,0xc8975c,-1.5,0.2+q*0.5-0.0,3.42);
  // 재봉 테이블 + 재봉틀
  var ty=counter(g,0.2,1.7,0xc8a07a,0xe8d4b0,0.7);
  B(g,0.34,0.14,0.2,0xf4ead8,0.95,ty+0.07,3.15); B(g,0.12,0.26,0.2,0xf4ead8,1.06,ty+0.2,3.15); B(g,0.3,0.05,0.2,0xf4ead8,0.92,ty+0.3,3.15); Cy(g,0.1,0.1,0.02,0xc8c8d0,1.2,ty+0.18,3.15,10).rotation.x=PI/2; Sp(g,0.04,0xe85a6a,0.8,ty+0.0,3.0);
  Cy(g,0.06,0.06,0.04,0xe85a6a,0.45,ty+0.02,3.05,8); Sp(g,0.07,0xe85a6a,0.45,ty+0.05,3.05,1,0.6,1); row(5,0.4,0.5,function(x,i){ Cy(g,0.004,0.004,0.06,0xf8f8f8,x+0.0,ty+0.1,3.05+i*0.01,3); });
  Tr(g,0.14,0.012,0xf0d050,1.5,ty+0.02,3.1).rotation.x=PI/2; B(g,0.3,0.03,0.2,0x7ab0e0,1.55,ty+0.03,3.0);
  // 거울(오른쪽) + 걸이대
  var mr=Pl(g,0.7,1.1,em(0xbcd8e8,0.25),2.15,1.35,3.52); Tr(g,0.4,0.03,0xc8975c,2.15,1.35,3.55).scale.set(0.9,1.45,1);
  Cy(g,0.015,0.015,1.0,0x6a5a48,0.9,1.9,3.5,4).rotation.z=PI/2; row(3,0.55,1.25,function(x,i){ Sp(g,0.02,0x6a5a48,x,1.86,3.5); B(g,0.22,0.4,0.04,[0xe8708a,0x7ab0e0,0xf0d050][i],x,1.62,3.5); B(g,0.3,0.04,0.04,[0xe8708a,0x7ab0e0,0xf0d050][i],x,1.83,3.5); });
  sign(g,['재봉소','수선 · 맞춤 · 단추달기'],0.9,2.45,3.6,1.9,0.5,{bg:'#fbeef4',fg:'#a85a88',size:0.15,top:0.3,lh:0.5,border:'#d8a8c8',bw:6,firstBig:true},0x8a6a88);
  // 실패 벽
  row(5,-2.2,-0.8,function(x,i){ row(2,2.35,2.6,function(y,j){ spool(g,x,y,3.55,fc[(i*2+j)%8]); }); });
  // 마네킹 (모서리/측면)
  mannequin(g,-2.4,2.4,0xf0a0c0,1); mannequin(g,2.42,1.2,0x8ab8e0,0.95); mannequin(g,2.42,2.5,0xf0d880,1.0);
  B(g,0.3,0.4,0.3,0xe8d8c8,-2.45,0.2,1.2); B(g,0.3,0.14,0.3,fc[0],-2.45,0.47,1.2); Sp(g,0.14,0xe8708a,-2.4,0.18,0.5,1,1,1);
  hlamp(g,0.9,2.1,2.95,0xffe0e8,0.9);
  reg(g,L,person({shirt:0xd8a8c8,apron:0xf4ead8,hat:'beret',hatC:0xa85a88,hair:0x4a3030,style:'bun',glasses:true,s:0.9}),0.95,0,3.47,{k:'work'});
  reg(g,L,person({shirt:0xf4c8a0,skirt:0x6a8ab0,hair:0x3a2820,style:'long',s:0.95}),0,0,-0.55,{k:'pace',x1:-0.6,z1:2.9,x2:1.5,z2:2.9,sp:0.4,pause:2.5});
  reg(g,L,sheep(0xfbf6ee),-2.3,0,0.4,{k:'idle',tw:3},0.3);
  reg(g,L,cat(0x9a9aa8,0xf4f4f8),1.55,ty,3.15,{k:'sleep'},0);
  return fin(g,L);
};

/* ═════════ 코어 카페 (커피 로스터 + 티 바) ═════════ */
R.corecafe=function(G,Kit){
  init(G,Kit); var g=Kit.shell(0xc99a72,0x9cc5c0,{rug:0xe8d8b8,side:0x8fb8b4,base:0xf4efe4}), L=[];
  wainscot(g,0xf4efe4,0.85,0xc99a72); row(12,-2.5,2.5,function(x){ B(g,0.01,0.85,0.01,0xd8d4c8,x,0.43,3.55); });
  // 왼쪽: 원두 로스터 기계 + 자루
  Cy(g,0.3,0.3,0.7,0x7a8a90,-1.9,0.95,3.3,14).rotation.x=0; B(g,0.9,0.8,0.5,0x5a6a70,-1.9,0.4,3.3); Cy(g,0.2,0.2,0.1,0x2a3236,-1.9,1.0,2.98,12).rotation.x=PI/2; Sp(g,0.12,em(0xffa860,0.6),-1.9,1.0,2.95,1,1,0.3);
  Cy(g,0.07,0.07,1.0,0x8a9a9f,-2.2,2.1,3.4,8); Cy(g,0.07,0.07,0.3,0x8a9a9f,-2.0,2.65,3.4,8).rotation.z=PI/2; Co(g,0.18,0.25,0x6a7a80,-1.9,1.45,3.3,12).rotation.x=PI; B(g,0.1,0.1,0.1,0xe85a5a,-1.6,0.95,3.0);
  [[-2.5,0],[-2.45,0.46]].forEach(function(p,i){ Sp(g,0.2,0xc8a878,p[0]+0.0,0.18,2.5+p[1],1,0.9,1); Sp(g,0.06,0xa88858,p[0],0.38,2.5+p[1]); }); Sp(g,0.2,0xc8a878,-2.45,0.18,1.9,1,0.9,1);
  // 중앙 카운터: 핸드드립 + 티
  var ty=counter(g,-1.0,1.3,0x6a8f8a,0xe8d4b0,0.8);
  Cy(g,0.04,0.04,0.3,0x5a4a3a,-0.6,ty+0.15,3.2,6); B(g,0.3,0.03,0.2,0x5a4a3a,-0.6,ty+0.3,3.2).rotation.x=0; Co(g,0.1,0.14,0xf4efe4,-0.6,ty+0.24,3.2,10).rotation.x=PI; Cy(g,0.07,0.06,0.12,gl(0xe0d0b0),-0.6,ty+0.07,3.2,8);
  Cy(g,0.09,0.12,0.12,0xc87a5a,-0.1,ty+0.06,3.15,10); Sp(g,0.07,0xc87a5a,-0.1,ty+0.14,3.15,1,0.6,1); Tr(g,0.08,0.015,0xc87a5a,-0.1,ty+0.2,3.15); Cy(g,0.02,0.02,0.12,0xc87a5a,0.0,ty+0.12,3.14,5).rotation.z=-1;
  cup(g,0.35,ty,3.0,0xf4efe4); cup(g,0.5,ty,3.0,0xf4a0a8); cup(g,0.65,ty,3.0,0x9ac0e8);
  B(g,0.45,0.28,0.3,0xc8ccd0,1.0,ty+0.14,3.2); Cy(g,0.04,0.04,0.1,0x5a6068,0.9,ty+0.08,3.05,6); Sp(g,0.04,em(0x6aff9a,0.9),1.1,ty+0.2,3.04);
  // 오른쪽: 차(티) 병 월 + 페이스트리
  uprights(g,1.5,2.6,0.4,2.5,3.45,0x6a5238); [0.65,1.1,1.55,2.0].forEach(function(y,k){ shelfBoard(g,1.5,2.6,y,3.45,0xb98a56); row(4,1.7,2.45,function(x,i){ jar(g,x,y+0.025,3.45,[0x7ab870,0xc79ad8,0xe8c46a,0xe8908a][(i+k)%4],0xf4efe4,0.2); }); });
  Cy(g,0.012,0.012,0.4,0x5a4a3a,2.0,2.7,3.45,4); Sp(g,0.14,0x7ab870,2.0,2.55,3.45,1,0.8,1);
  B(g,0.9,0.4,0.34,gl(),1.95,0.3,2.95); B(g,0.9,0.03,0.34,0xe8d4b0,1.95,0.1,2.95);
  sign(g,['오늘의 커피','핸드드립  4,500','티 포트  3,500','콩 · 찻잎 판매'],-0.15,2.1,3.6,2.0,0.95,{bg:'#f4efe4',fg:'#4a7a74',size:0.1,top:0.2,lh:0.76,border:'#6a8f8a',bw:10,firstBig:true},0x5a8a84);
  hangPlant(g,1.2,2.3,3.1,0xe8c8a0); hangPlant(g,-1.55,2.4,3.1,0xc8e0c8); hlamp(g,0.5,2.7,2.95);
  // 측면: 바 스툴 + 작은 테이블
  bistro(g,2.42,0.7,0xe8d4b0); cup(g,2.42,0.64,0.7,0xffffff); stool(g,2.42,1.2,0x6a8f8a); stool(g,2.42,0.2,0x6a8f8a); bistro(g,-2.42,0.9,0xe8d4b0);
  B(g,0.3,0.3,0.4,0x9a7a5a,-2.45,0.15,1.6);
  reg(g,L,person({shirt:0xf4efe4,apron:0x4a7a74,hat:'cap',hatC:0x4a7a74,hair:0x5a3828,style:'short',skin:0xe8c098,s:0.92}),0.1,0,3.47,{k:'work'});
  reg(g,L,person({shirt:0xe8c46a,skirt:0x7a5a78,hair:0x2a2a30,style:'long',s:0.92}),-1.6,0,2.55,{k:'browse'},2.6);
  reg(g,L,dog(0xe8c898,0xb88a4a,0xffffff),-2.35,0,-0.7,{k:'idle',tw:9},0.5);
  reg(g,L,cat(0xfaf6ee,0xfff1e0),1.0,ty+0.28,3.2,{k:'sleep'},0);
  return fin(g,L);
};

/* ═════════ 안내소 ═════════ */
function mapTex(){
  var c=document.createElement('canvas'); c.width=512; c.height=360; var x=c.getContext('2d');
  x.fillStyle='#f4e8c8'; x.fillRect(0,0,512,360); x.fillStyle='#a9d08a'; x.beginPath(); x.ellipse(250,180,215,145,0,0,7); x.fill();
  x.fillStyle='#8fc7d8'; x.beginPath(); x.ellipse(120,230,70,45,0.3,0,7); x.fill(); x.fillRect(440,20,60,320);
  x.strokeStyle='#8fc7d8'; x.lineWidth=14; x.beginPath(); x.moveTo(150,260); x.bezierCurveTo(250,180,330,260,440,200); x.stroke();
  x.strokeStyle='#c69f68'; x.lineWidth=10; x.beginPath(); x.moveTo(240,330); x.lineTo(250,180); x.lineTo(380,120); x.moveTo(250,180); x.lineTo(130,110); x.stroke();
  [[250,180,'#e8708a'],[380,120,'#f0c850'],[130,110,'#7ab0e0'],[300,250,'#c79ad8'],[190,260,'#f0a070']].forEach(function(p){ x.fillStyle=p[2]; x.beginPath(); x.arc(p[0],p[1],16,0,7); x.fill(); x.strokeStyle='#fff'; x.lineWidth=4; x.stroke(); });
  x.fillStyle='#5a4632'; x.font='700 30px system-ui,sans-serif'; x.textAlign='center'; x.fillText('우리 마을 지도',256,48); x.font='500 22px system-ui,sans-serif'; x.fillText('광장',250,222); x.fillText('해안',420,160); x.fillText('호수',120,300);
  x.strokeStyle='#b98a56'; x.lineWidth=10; x.strokeRect(5,5,502,350);
  return Kit_unmirror(new T.CanvasTexture(c));
}
function Kit_unmirror(t){ return K.unmirror(t); }
function arrowBoard(g,txt,y,dir,c){
  var b=B(g,0.6,0.2,0.04,c,0.0,y,0); var tp=B(g,0.12,0.2,0.04,c,dir*0.34,y,0); tp.rotation.y=0; var tri=Co(g,0.14,0.14,c,dir*0.37,y,0,3); tri.rotation.z=-dir*PI/2; tri.scale.z=0.28;
  var p=K.panel(K.textTex([txt],{w:256,h:96,bg:'#'+('000000'+c.toString(16)).slice(-6),fg:'#ffffff',size:0.42,top:0.52,lh:1}),0.5,0.17); p.position.set(0,y,-0.03); g.add(p);
}
R.info=function(G,Kit){
  init(G,Kit); var g=Kit.shell(0xbfd6e3,0xf4ecd8,{rug:0x9ab8d8,side:0xe8dfc6,base:0x8aa4b8}), L=[];
  wainscot(g,0x7ab0c8,0.8,0xf4ecd8);
  // 대형 벽 지도
  B(g,2.5,1.7,0.07,0x9c7a4e,-0.9,1.7,3.58); var mp=K.panel(mapTex(),2.34,1.64); mp.position.set(-0.9,1.7,3.52); g.add(mp);
  [[-0.9+0.4,1.9],[-0.9-0.7,2.2]].forEach(function(p,i){ Sp(g,0.05,[0xe85a5a,0x5a8ae8][i],p[0],p[1],3.46,1,1,0.5); });
  sign(g,['안내소','무엇이든 물어보세요'],1.7,2.4,3.6,1.5,0.5,{bg:'#e8f4f8',fg:'#3a7a98',size:0.14,top:0.3,lh:0.5,border:'#7ab0c8',bw:6,firstBig:true},0x4a8aa8);
  // 오른쪽: 안내 데스크(비스듬한 지도 테이블) + 지구본 + 종
  var ty=counter(g,0.65,2.4,0x7ab0c8,0xc8975c,0.75);
  var mt=Pl(g,1.0,0.5,0xf4e8c8,1.35,ty+0.01,3.15); mt.rotation.x=-PI/2; mt.rotation.y=0; B(g,1.04,0.02,0.54,0x9c7a4e,1.35,ty+0.0,3.15);
  Cy(g,0.07,0.09,0.03,0x6a4a30,2.1,ty+0.015,3.15,10); Cy(g,0.015,0.015,0.22,0x6a4a30,2.1,ty+0.13,3.15,5); var gb=Sp(g,0.14,0x6ab0e0,2.1,ty+0.3,3.15); Sp(g,0.05,0x8ac878,2.06,ty+0.34,3.05,1.6,1,0.6); Sp(g,0.05,0x8ac878,2.17,ty+0.25,3.06,1,1.4,0.6); Sp(g,0.04,0x8ac878,2.02,ty+0.24,3.07);
  Cy(g,0.06,0.07,0.04,0xe8c060,0.85,ty+0.02,3.1,10); Sp(g,0.04,0xf0d070,0.85,ty+0.06,3.1,1,0.6,1);
  // 팜플렛 거치대 (오른쪽 벽)
  B(g,0.3,1.4,0.9,0xb98a56,2.48,0.9,1.3); B(g,0.34,0.04,1.0,0x8a6a44,2.48,1.6,1.3); var bc=[0xe8708a,0xf0c850,0x7ab0e0,0x9ac88a,0xf0a070];
  for(var a=0;a<3;a++) for(var b=0;b<4;b++){ var pn=B(g,0.02,0.24,0.18,bc[(a+b)%5],2.32,0.55+a*0.35,0.95+b*0.22); }
  // 방향 표지판 (왼쪽 모서리)
  Cy(g,0.04,0.04,2.0,0x8a6a44,-2.4,1.0,2.9,6); var ab=new T.Group(); ab.position.set(-2.4,0,2.82); g.add(ab); arrowBoard(ab,'광장',1.6,1,0xe8708a); arrowBoard(ab,'해변',1.3,-1,0x4a9ac0); arrowBoard(ab,'농장',1.0,1,0x7ab070);
  // 앵무새 횃대
  Cy(g,0.02,0.02,1.0,0x8a6a44,-2.35,0.5,1.7,5); B(g,0.35,0.03,0.03,0x8a6a44,-2.35,1.0,1.7); Cy(g,0.1,0.1,0.03,0x8a6a44,-2.35,0.02,1.7,8);
  g.add(Kit.plant(-2.45,0,0.7));
  // 시계
  Cy(g,0.17,0.17,0.06,0xf8f4ec,0.56,2.5,3.56,16).rotation.x=PI/2; Tr(g,0.17,0.02,0x8a6a44,0.56,2.5,3.53); B(g,0.02,0.1,0.01,0x4a3a2a,0.56,2.54,3.5); B(g,0.08,0.02,0.01,0x4a3a2a,0.59,2.5,3.5);
  hlamp(g,0.3,2.2,2.95,0xfff0d0,0.9);
  var gd=reg(g,L,person({shirt:0x4a9ac0,apron:0xf0c850,hat:'cap',hatC:0x4a9ac0,hair:0x4a3020,style:'tail',s:0.92}),1.35,0,3.46,{k:'keeper'});
  reg(g,L,person({shirt:0xe8708a,pants:0x6a7a98,hat:'straw',hatC:0xe8708a,hair:0x6a4a2a,style:'short',s:0.95}),0,0,-0.55,{k:'pace',x1:-0.6,z1:2.9,x2:1.5,z2:2.9,sp:0.4,pause:2.5});
  var pr=reg(g,L,bird(0xe85a5a,0x4a9ae8,0xf0c850),-2.35,1.03,1.7,{k:'peck',ry:0},0);
  reg(g,L,dog(0xf0e0c8,0xc8985a),-2.2,0,0.0,{k:'idle',tw:8},0.3).position.set(-2.4,0,-0.7);
  return fin(g,L,function(t){ gb.rotation.y=t*0.6; });
};

})();
