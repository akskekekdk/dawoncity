/* roadpolish.js — 도로 디테일 고급화
 *  · 도로 표지판(제한속도/방향 화살표/학교·곡선 주의) · 버스 정류장(지붕·벤치·노선 표지)
 *  · 횡단보도(얼룩말무늬) · 밤에 켜지는 반사 눈(캣아이)·가로등 불빛 웅덩이 · 도로변 반사 말뚝 줄 */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL||!window.ROADS) return;
var COL=window.COL, ROADS=window.ROADS, eyes=[];
function gy(x,z){ return window.GH?window.GH(x,z):0; }
function solid(x,z,r){ var q=COL.resolve(x,z,r); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.05; }
function tex(draw,w,h){ var c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); var t=new T.CanvasTexture(c); return t; }
function signTex(kind){ return tex(function(g,w,h){
  g.fillStyle='#fff'; g.fillRect(0,0,w,h);
  if(kind==='speed'){ g.fillStyle='#fff'; g.beginPath(); g.arc(w/2,h/2,w*0.46,0,7); g.fill(); g.lineWidth=w*0.1; g.strokeStyle='#d8372f'; g.stroke();
    g.fillStyle='#222'; g.font='bold '+w*0.38+'px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('30',w/2,h/2+2); }
  else if(kind==='school'){ g.fillStyle='#f4d03a'; g.fillRect(0,0,w,h); g.strokeStyle='#222'; g.lineWidth=6; g.strokeRect(5,5,w-10,h-10); g.font=w*0.55+'px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('🚸',w/2,h/2+2); }
  else if(kind==='curve'){ g.fillStyle='#f4d03a'; g.fillRect(0,0,w,h); g.strokeStyle='#222'; g.lineWidth=6; g.strokeRect(5,5,w-10,h-10); g.font=w*0.55+'px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('↪',w/2,h/2+2); }
  else { g.fillStyle='#2f7d4f'; g.fillRect(0,0,w,h); g.strokeStyle='#fff'; g.lineWidth=5; g.strokeRect(6,6,w-12,h-12); g.fillStyle='#fff'; g.font='bold '+w*0.3+'px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(kind==='bus'?'🚌':'➡',w/2,h/2+2); }
},96,96); }

G3.register('roadpolish',{
  build:function(G3){
    var g=new T.Group(); g.name='roadpolish'; G3.scene.add(g);
    var pole=G3.mat(0x8c9096,{roughness:0.5}), glassM=G3.mat(0xbfe3ee,{roughness:0.1,transparent:true,opacity:0.35}), roofM=G3.mat(0xd8453a,{roughness:0.6}), woodM=G3.mat(0x9b7348,{roughness:0.8}), white=G3.mat(0xf2f2ee,{roughness:0.9});
    var eyeMat=new T.MeshBasicMaterial({color:0xffe9a0,transparent:true,opacity:0}); eyeMat.fog=false;
    var eyeGeo=new T.CylinderGeometry(0.06,0.06,0.03,8), kinds=['speed','dir','school','curve','dir'];
    var sc=0;
    function sign(x,z,kind,face){
      var gg=new T.Group(); gg.position.set(x,gy(x,z),z); gg.rotation.y=face;
      var p=new T.Mesh(new T.CylinderGeometry(0.04,0.04,1.7,6),pole); p.position.y=0.85; gg.add(p);
      var m=new T.Mesh(new T.PlaneGeometry(0.62,0.62),new T.MeshBasicMaterial({map:signTex(kind),side:T.DoubleSide})); m.position.set(0,1.62,0.05); gg.add(m);
      var back=new T.Mesh(new T.CircleGeometry(0.02,4),pole); gg.add(back); g.add(gg); COL.circle(x,z,0.16); }
    function busStop(x,z,face){
      var gg=new T.Group(); gg.position.set(x,gy(x,z),z); gg.rotation.y=face;
      var roof=new T.Mesh(new T.BoxGeometry(2.0,0.08,0.9),roofM); roof.position.y=1.9; gg.add(roof);
      [[-0.92,-0.4],[0.92,-0.4]].forEach(function(q){ var p=new T.Mesh(new T.BoxGeometry(0.06,1.9,0.06),pole); p.position.set(q[0],0.95,q[1]); gg.add(p); });
      var back=new T.Mesh(new T.BoxGeometry(1.84,1.2,0.04),glassM); back.position.set(0,1.1,-0.4); gg.add(back);
      var bench=new T.Mesh(new T.BoxGeometry(1.3,0.08,0.34),woodM); bench.position.set(0,0.5,-0.2); gg.add(bench);
      var sp=new T.Mesh(new T.CylinderGeometry(0.035,0.035,2.2,6),pole); sp.position.set(1.25,1.1,0.1); gg.add(sp);
      var st=new T.Mesh(new T.PlaneGeometry(0.5,0.5),new T.MeshBasicMaterial({map:signTex('bus'),side:T.DoubleSide})); st.position.set(1.25,2.0,0.1); gg.add(st);
      var lamp=new T.Mesh(new T.BoxGeometry(1.7,0.04,0.2),white); lamp.position.set(0,1.84,-0.25); lamp.material=new T.MeshBasicMaterial({color:0xfff2c0}); lamp.userData.lampy=1; gg.add(lamp); eyes.push(lamp);
      g.add(gg); COL.circle(x-0.55,z,0.5); COL.circle(x+0.55,z,0.5); /* COL.box 는 (x,z,반폭,반깊이) — 예전엔 모서리 좌표를 넣어 거대한 벽이 생겼음 */ }
    function zebra(x,z,dx,dz,w){ // 도로 진행방향 (dx,dz)에 수직으로 줄무늬
      var nx=-dz, nz=dx, n=Math.floor(w/0.7);
      for(var i=-n/2;i<=n/2;i++){ var o=i*0.6, px=x+nx*o, pz=z+nz*o; var s=new T.Mesh(new T.PlaneGeometry(0.34,1.6),new T.MeshBasicMaterial({color:0xf0f0ea,transparent:true,opacity:0.92,polygonOffset:true,polygonOffsetFactor:-3}));
        s.rotation.order='YXZ'; s.rotation.x=-PI/2; s.rotation.y=Math.atan2(dx,dz); s.position.set(px,gy(px,pz)+0.075,pz); g.add(s); } }
    ROADS.forEach(function(r,ri){ var P=r.pts, acc=0, nextS=14+ri*5, nextB=60+ri*11, nextZ=34+ri*9, nextE=0, side=1;
      for(var i=0;i<P.length-1;i++){ var ax=P[i][0], az=P[i][1], bx=P[i+1][0], bz=P[i+1][1], L=Math.hypot(bx-ax,bz-az); if(L<1) continue; var dx=(bx-ax)/L, dz=(bz-az)/L, nx=-dz, nz=dx;
        for(var t=0;t<L;t+=0.5){ var d=acc+t, x=ax+dx*t, z=az+dz*t;
          if(d>=nextE){ nextE+=2.4; var ex=x, ez=z; if(!solid(ex,ez,0.3)){ var e=new T.Mesh(eyeGeo,eyeMat); e.position.set(ex,gy(ex,ez)+0.075,ez); g.add(e); } }
          if(d>=nextS){ nextS+=44; side=-side; var o=r.w/2+1.0, sx=x+nx*o*side, sz=z+nz*o*side; if(!solid(sx,sz,0.5)) sign(sx,sz,kinds[(sc++)%kinds.length],Math.atan2(-dx,-dz)*0+ (side>0?PI/2:-PI/2)+Math.atan2(dx,dz)*0); }
          if(d>=nextB){ nextB+=95; var o2=r.w/2+1.7, bx2=x+nx*o2, bz2=z+nz*o2, s=side; if(!solid(bx2,bz2,1.1)) busStop(bx2,bz2,Math.atan2(-nx,-nz)); }
          if(d>=nextZ){ nextZ+=70; zebra(x,z,dx,dz,r.w); } } acc+=L; } });
    this._eyeMat=eyeMat;
  },
  update:function(dt,G3){
    var n=G3.night(), k=Math.max(0,Math.min(1,(n-0.2)/0.5)); if(this._eyeMat) this._eyeMat.opacity=0.9*k;
  }
});
})();
