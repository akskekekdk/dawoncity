/* carmodel.js — 🚗 도로를 다니는 차 모델(window.CARMODEL.make). 운전석 눈높이에서 앞차·마주 오는 차가 실제 차처럼 보이게 한다.
 *  승용차·SUV·해치백·택시·1톤 탑차. 휠아치가 파인 차체, 안쪽으로 기운 유리, 필러·사이드미러·그릴·번호판·휠, 전조등/브레이크등/방향지시등.
 *  차종마다 모양(geometry)은 한 벌만 만들어 모든 차가 나눠 쓴다. 앞 = +z, 바닥 = y 0, 길이 약 2.5 (기존 충돌 크기에 맞춤).
 *  make(kind,color) → {g,wheels:[앞좌,앞우,뒤좌,뒤우],lights(brake,left,right,night)}
 */
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3) return; var PI=Math.PI, LIB={}, PM={}, SH=null;
var COL={trim:[.030,.031,.034],chrome:[.62,.64,.67],plate:[.9,.9,.9],tire:[.022,.022,.024],rim:[.50,.52,.55],dark:[.012,.012,.014]};
function merge(list){ var P=[],N=[],C=[]; list.forEach(function(q){ var g=q[0].index?q[0].toNonIndexed():q[0]; var p=g.attributes.position.array, n=g.attributes.normal.array, c=COL[q[1]]||q[1]; for(var i=0;i<p.length;i++){ P.push(p[i]); N.push(n[i]); } for(i=0;i<p.length/3;i++) C.push(c[0],c[1],c[2]); }); var o=new T.BufferGeometry(); o.setAttribute('position',new T.Float32BufferAttribute(P,3)); o.setAttribute('normal',new T.Float32BufferAttribute(N,3)); o.setAttribute('color',new T.Float32BufferAttribute(C,3)); return o; }
function bx(w,h,d,x,y,z,rx,ry,rz){ var g=new T.BoxGeometry(w,h,d); if(rx) g.rotateX(rx); if(ry) g.rotateY(ry); if(rz) g.rotateZ(rz); g.translate(x,y,z); return g; }
/* 옆모습(z,y)을 폭 w 로 뽑고 모서리를 둥글린다. shape 의 x=차 길이 방향 */
function side(s,w,bv,taper){ var g=new T.ExtrudeGeometry(s,{depth:w-bv*2,bevelEnabled:true,bevelSize:bv,bevelThickness:bv,bevelSegments:3,curveSegments:10}); g.translate(0,0,-(w-bv*2)/2); g.rotateY(-PI/2); var p=g.attributes.position; for(var i=0;i<p.count;i++) p.setX(i,p.getX(i)*taper(p.getY(i),p.getZ(i))); g.computeVertexNormals(); return smooth(g,.72); }
/* 각이 완만한 이웃 면끼리만 법선을 이어 붙인다(차체 곡면은 매끈, 모서리는 또렷) */
function smooth(g,cs){ g=g.index?g.toNonIndexed():g; g.computeVertexNormals(); var p=g.attributes.position, n=g.attributes.normal, H={}, i, k; for(i=0;i<p.count;i++){ k=Math.round(p.getX(i)*500)+','+Math.round(p.getY(i)*500)+','+Math.round(p.getZ(i)*500); (H[k]||(H[k]=[])).push(i); } var out=new Float32Array(p.count*3);
  Object.keys(H).forEach(function(k){ var l=H[k]; l.forEach(function(a){ var x=0,y=0,z=0; l.forEach(function(b){ if(n.getX(a)*n.getX(b)+n.getY(a)*n.getY(b)+n.getZ(a)*n.getZ(b)>cs){ x+=n.getX(b); y+=n.getY(b); z+=n.getZ(b); } }); var L=Math.hypot(x,y,z)||1; out[a*3]=x/L; out[a*3+1]=y/L; out[a*3+2]=z/L; }); }); g.setAttribute('normal',new T.Float32BufferAttribute(out,3)); return g; }
function low(P){ /* 아래 차체: P.top=[[z,y]…] 앞→뒤 윗선, 휠아치는 원호로 판다 */ var s=new T.Shape(), r=P.ar; s.moveTo(P.back[0],.24); s.lineTo(P.rz-r,.19); s.absarc(P.rz,.255,r,PI+.2,-.2,true); s.lineTo(P.fz-r,.17); s.absarc(P.fz,.255,r,PI+.2,-.2,true); s.lineTo(P.front[0]-.05,.20); s.quadraticCurveTo(P.front[0],.24,P.front[0],P.front[1]); P.top.forEach(function(q){ if(q.length===4) s.quadraticCurveTo(q[0],q[1],q[2],q[3]); else s.lineTo(q[0],q[1]); }); s.lineTo(P.back[0],P.back[1]); s.closePath(); return s; }
function poly(a){ var s=new T.Shape(); a.forEach(function(q,i){ if(!i) s.moveTo(q[0],q[1]); else if(q.length===4) s.quadraticCurveTo(q[0],q[1],q[2],q[3]); else s.lineTo(q[0],q[1]); }); s.closePath(); return s; }
var K={
  sedan:{w:1.16,fz:.79,rz:-.76,ar:.285,front:[1.25,.42],back:[-1.24,.48],top:[[1.24,.56,1.06,.585],[.60,.665],[-.80,.70],[-1.20,.69]],roof:[[.70,.655],[.24,.985,-.06,1.0],[-.40,1.0],[-.72,.955,-1.02,.70]],belt:.68,rt:1.0},
  hatch:{w:1.12,fz:.72,rz:-.72,ar:.275,front:[1.10,.44],back:[-1.10,.50],top:[[1.09,.60,.94,.64],[.58,.71],[-.70,.76],[-1.06,.76]],roof:[[.68,.70],[.26,1.04,-.02,1.06],[-.62,1.06],[-.90,1.03,-1.05,.76]],belt:.74,rt:1.06},
  suv:{w:1.22,fz:.80,rz:-.78,ar:.305,front:[1.24,.50],back:[-1.24,.52],top:[[1.24,.70,1.08,.73],[.62,.80],[-.80,.83],[-1.20,.83]],roof:[[.70,.79],[.34,1.13,.06,1.16],[-.90,1.16],[-1.10,1.12,-1.18,.82]],belt:.82,rt:1.16},
  truck:{w:1.20,fz:.86,rz:-.74,ar:.27,front:[1.24,.50],back:[.34,.30],top:[],roof:[],belt:.78,rt:1.24}
};
function build(kind){ if(LIB[kind]) return LIB[kind]; var P=K[kind], W=P.w, hw=W/2, paint=[], trim=[], glass=[], L={};
  function tl(y,z){ var e=Math.min(1,Math.abs(z)/1.25), a=1-.085*Math.pow(e,5); if(y<.3) a*=1-.05*(.3-y)/.13; return a*(1-.05*Math.max(0,y-.5)); }
  function th(y,z){ var t=Math.max(0,Math.min(1,(y-P.belt)/(P.rt-P.belt))); return (1-.17*t)*(1-.05*Math.pow(Math.min(1,Math.abs(z)/1.2),4)); }
  if(kind!=='truck'){
    paint.push([side(low(P),W,.035,tl),[1,1,1]]);
    glass.push([side(poly(P.roof),W*.885,.02,th),'dark']);
    /* 지붕판·필러: 유리보다 살짝 바깥 */ var R=P.roof, rf=R[1], a=[rf[2]+.10,P.rt-.022], b=[R[2][0]-.06,P.rt-.022]; paint.push([side(poly([[a[0]+.05,P.rt-.035],[a[0]-.02,P.rt+.008],[b[0]+.02,P.rt+.008],[b[0]-.07,P.rt-.045]]),W*.80,.012,function(){ return 1; }),[1,1,1]]);
    function pil(z0,y0,z1,y1,t){ [-1,1].forEach(function(s){ var x0=s*hw*.885*.985, x1=s*hw*.885*.835, dz=z1-z0, dy=y1-y0, dx=x1-x0, l=Math.hypot(dx,dy,dz), g=new T.BoxGeometry(.028,l,t); g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx/l,dy/l,dz/l)))); g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); paint.push([g,[1,1,1]]); }); }
    pil(R[0][0]-.02,R[0][1],a[0]+.03,P.rt-.02,.050); var last=R[R.length-1]; pil(last[2]+.05,last[3]-.01,b[0]-.05,P.rt-.03,kind==='sedan'?.10:.13); (function(){ var z=-.13; [-1,1].forEach(function(s){ var g=bx(.02,P.rt-P.belt,.045,0,0,0,0,0,s*.13); g.translate(s*hw*.885*.925,(P.rt+P.belt)/2,z); trim.push([g,'dark']); }); })();
    /* 문 이음선·손잡이·몰딩 */ [-1,1].forEach(function(s){ [.44,-.13,-.60].forEach(function(z){ trim.push([bx(.006,P.belt-.30,.010,s*(hw*tl(.5,z)+.001),(P.belt+.28)/2,z),'dark']); }); [.0,-.52].forEach(function(z){ trim.push([bx(.022,.018,.10,s*(hw*.99+.004),P.belt-.10,z),'chrome']); }); trim.push([bx(.02,.05,1.0,s*(hw*.985),.225,0),'trim']); trim.push([bx(.012,.010,1.36,s*hw*.905,P.belt+.012,-.12),'chrome']);
      /* 사이드미러 */ trim.push([bx(.10,.075,.055,s*(hw+.045),P.belt+.045,.50,0,s*.12),'trim']); });
    /* 앞: 그릴·범퍼·번호판 받침 */ var fz=P.front[0]+.044, fy=P.front[1]; trim.push([bx(W*.52,.085,.03,0,fy+.015,fz-.008),'dark']); for(var i=-2;i<=2;i++) trim.push([bx(W*.50,.006,.034,0,fy+.015+i*.016,fz-.006),'chrome']); trim.push([bx(W*.70,.07,.04,0,fy-.15,fz-.022),'trim']); trim.push([bx(.055,.055,.012,0,fy+.075,fz-.004),'chrome']);
    /* 뒤: 범퍼 아랫단·머플러 */ var bz=P.back[0]-.042, by=P.back[1]; trim.push([bx(W*.78,.09,.04,0,.265,bz+.018),'trim']); trim.push([bx(.08,.028,.04,-.33,.235,bz+.002),'chrome']); trim.push([bx(.055,.05,.012,0,by+.13,bz+.006),'chrome']);
    if(kind==='suv'){ [-1,1].forEach(function(s){ trim.push([bx(.022,.022,1.0,s*hw*.66,P.rt+.035,-.35),'chrome']); }); }
    L.head=[bx(.27,.085,.09,-hw*.70,fy+.055,fz-.052,0,-.24),bx(.27,.085,.09,hw*.70,fy+.055,fz-.052,0,.24)];
    var ty=kind==='sedan'?by+.10:by+.14, tw=kind==='sedan'?.30:.14, thh=kind==='sedan'?.075:.17; L.tail=[bx(tw,thh,.05,-hw*.955+tw/2,ty,bz+.022,0,.10),bx(tw,thh,.05,hw*.955-tw/2,ty,bz+.022,0,-.10),bx(.34,.018,.02,0,P.rt-.085,(R[R.length-1][2]*.55+b[0]*.45))];
    L.sl=[bx(.05,.05,.05,hw*.955,fy+.05,fz-.09),bx(.06,.05,.05,hw*.90,ty-thh/2-.03,bz+.026),bx(.012,.022,.05,hw+.10,P.belt+.05,.50)]; L.sr=L.sl.map(function(g){ g=g.clone(); g.scale(-1,1,1); var ix=g.index.array; for(var q=0;q<ix.length;q+=3){ var t=ix[q]; ix[q]=ix[q+1]; ix[q+1]=t; } return g; });
    L.pf=[0,fy-.075,fz+.012]; L.pb=[0,kind==='sedan'?.40:by-.03,bz-.004];
  } else {
    /* 1톤 탑차: 캡 + 흰 짐칸 */ var cab=poly([[.36,.30],[.60,.24],[1.22,.24],[1.26,.30],[1.26,.66],[1.10,1.14,1.02,1.18],[.40,1.20],[.36,1.16]]); paint.push([side(cab,W*.97,.035,function(y){ return 1-.09*Math.max(0,y-.7)/.5; }),[1,1,1]]);
    var ws=bx(W*.80,.40,.02,0,.93,1.178,-.31); glass.push([ws,'dark']); [-1,1].forEach(function(s){ glass.push([bx(.02,.30,.40,s*hw*.945,.93,.78,0,0,s*.09),'dark']); trim.push([bx(.05,.20,.09,s*(hw+.075),.92,1.12),'trim']); trim.push([bx(.09,.015,.015,s*(hw+.02),1.0,1.12),'trim']); trim.push([bx(.02,.02,.10,s*(hw*.985),.68,.55),'trim']); });
    trim.push([bx(W*1.03,.98,1.56,0,.90,-.47),[.80,.81,.82]]); trim.push([bx(W*1.04,.03,1.58,0,.40,-.47),'chrome'],[bx(.02,.96,.02,0,.90,-1.255),'trim'],[bx(W*.5,.12,2.2,0,.30,-.1),'trim'],[bx(.03,.7,.03,-.09,.9,-1.262),'chrome'],[bx(.03,.7,.03,.09,.9,-1.262),'chrome'],[bx(W*.9,.06,.04,0,.27,-1.25),'trim'],[bx(W*.98,.12,.05,0,.34,1.262),'trim'],[bx(W*.6,.07,.02,0,.56,1.292),'dark']);
    L.head=[bx(.22,.10,.05,-hw*.70,.52,1.268),bx(.22,.10,.05,hw*.70,.52,1.268)]; L.tail=[bx(.20,.075,.04,-hw*.74,.33,-1.262),bx(.20,.075,.04,hw*.74,.33,-1.262)]; L.sl=[bx(.06,.09,.05,hw*.93,.52,1.262),bx(.07,.075,.04,hw*.98,.33,-1.262)]; L.sr=[bx(.06,.09,.05,-hw*.93,.52,1.262),bx(.07,.075,.04,-hw*.98,.33,-1.262)]; L.pf=[0,.36,1.29]; L.pb=[0,.33,-1.284];
  }
  function mg(l){ return merge(l.map(function(g){ return [g,[1,1,1]]; })); }
  return LIB[kind]={P:P,paint:merge(paint),trim:merge(trim),glass:merge(glass),head:mg(L.head),tail:mg(L.tail),sl:mg(L.sl),sr:mg(L.sr),pf:L.pf,pb:L.pb}; }
var WG=null; function wheelGeo(){ if(WG) return WG; var l=[], t=new T.CylinderGeometry(.255,.255,.17,22); t.rotateZ(PI/2); l.push([t,'tire']); [-1,1].forEach(function(s){ var r=new T.CylinderGeometry(.170,.170,.012,20); r.rotateZ(PI/2); r.translate(s*.084,0,0); l.push([r,'dark']); for(var i=0;i<5;i++){ var b=new T.BoxGeometry(.016,.155,.040); b.translate(0,.085,0); b.rotateX(i/5*PI*2); b.translate(s*.090,0,0); l.push([b,'rim']); } var o=new T.TorusGeometry(.168,.013,5,22); o.rotateY(PI/2); o.translate(s*.088,0,0); l.push([o,'rim']); var h=new T.CylinderGeometry(.032,.032,.02,10); h.rotateZ(PI/2); h.translate(s*.092,0,0); l.push([h,'chrome']); }); return WG=merge(l); }
var PL=[]; function plate(i,yel){ var k=i%8+(yel?8:0); if(PL[k]) return PL[k]; var c=document.createElement('canvas'); c.width=256; c.height=56; var g=c.getContext('2d'); g.fillStyle=yel?'#f5c518':'#f4f5f6'; g.fillRect(0,0,256,56); g.strokeStyle='#23272d'; g.lineWidth=4; g.strokeRect(3,3,250,50); g.fillStyle='#16181c'; g.font='800 40px system-ui,sans-serif'; g.textAlign='center'; g.textBaseline='middle'; var H='가나다라마거너더러머버서어저고노도로모보'; g.fillText((yel?30+k*3:112+k*37)+(yel?'바사아자'[k%4]:H[k*2%H.length])+' '+(1234+k*877),128,30,240); var t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; return PL[k]=std({map:t,roughness:.6}); }
function std(o){ return G3.curveMat(new T.MeshStandardMaterial(o)); }   // 월드 곡률·구름 그림자 셰이더를 함께 쓴다
function pm(c){ return PM[c]||(PM[c]=std({color:new T.Color(c).convertSRGBToLinear(),vertexColors:true,roughness:.32,metalness:.18})); }
function mats(){ if(SH) return SH; function lm(c,e){ return std({color:c,emissive:e||0x000000,roughness:.25}); }
  SH={trim:std({vertexColors:true,roughness:.5,metalness:.25}),glass:std({color:0xffffff,vertexColors:true,roughness:.10,metalness:.35,emissive:0x0c141c}),wheel:std({vertexColors:true,roughness:.62,metalness:.2}),
    head:lm(0xe8eef4,0x1c1d1f),headOn:lm(0xffffff,0xfff2cc),tail:lm(0x7a0c0c,0x180000),tailN:lm(0xa01010,0x6a0806),brake:lm(0xff2a1a,0xff1a0c),sig:lm(0x9a4a10,0x180800),sigOn:lm(0xffa020,0xff8a10),cap:lm(0xfff2c0,0x5a4a18),sh:G3.curveMat(new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.42,depthWrite:false,map:shT(),polygonOffset:true,polygonOffsetFactor:-24,polygonOffsetUnits:-24}))}; return SH; }
function shT(){ var c=document.createElement('canvas'); c.width=64; c.height=128; var g=c.getContext('2d'), im=g.createImageData(64,128); for(var y=0;y<128;y++) for(var x=0;x<64;x++){ var u=Math.abs(x/63-.5)*2, v=Math.abs(y/127-.5)*2, a=Math.min(1,(1-u)*3.2)*Math.min(1,(1-v)*5); im.data[(y*64+x)*4+3]=Math.max(0,a)*255; } g.putImageData(im,0,0); return new T.CanvasTexture(c); }
var n=0, SG=null, PG=null;
function make(kind,color){ var tx=kind==='taxi', B=build(tx?'sedan':kind), S=mats(), g=new T.Group(), P=B.P, o={g:g,wheels:[],rider:null,kind:kind}; n++;
  function m(ge,ma){ var q=new T.Mesh(ge,ma); g.add(q); return q; }
  m(B.paint,pm(tx?0xd9781e:color)); m(B.trim,S.trim); m(B.glass,S.glass); o._h=m(B.head,S.head); o._t=m(B.tail,S.tail); o._l=m(B.sl,S.sig); o._r=m(B.sr,S.sig);
  PG=PG||new T.PlaneGeometry(.30,.066); var yl=tx||kind==='truck'; var a=m(PG,plate(n,yl)); a.position.set(B.pf[0],B.pf[1],B.pf[2]); var b=m(PG,plate(n,yl)); b.position.set(B.pb[0],B.pb[1],B.pb[2]); b.rotation.y=PI;
  if(tx){ var c=m(new T.BoxGeometry(.34,.085,.12),S.cap); c.position.set(0,P.rt+.05,-.12); }
  [[1,P.fz],[-1,P.fz],[1,P.rz],[-1,P.rz]].forEach(function(q){ var pv=new T.Group(); pv.position.set(q[0]*(P.w/2-.075),.255,q[1]); pv.add(new T.Mesh(wheelGeo(),S.wheel)); g.add(pv); o.wheels.push(pv); });
  SG=SG||new T.PlaneGeometry(1.5,2.9); var s=m(SG,S.sh); s.rotation.x=-PI/2; s.position.y=.03;
  o.lights=function(brake,l,r,night){ var on=((performance.now()/380)|0)%2===0; o._t.material=brake?S.brake:(night?S.tailN:S.tail); o._h.material=night?S.headOn:S.head; o._l.material=l&&on?S.sigOn:S.sig; o._r.material=r&&on?S.sigOn:S.sig; };
  var fine=[a,b,s,o._l,o._r], isFar=null; o.lod=function(f){ if(f===isFar) return; isFar=f; fine.forEach(function(q){ q.visible=!f; }); };   // 멀면 번호판·그림자·깜빡이를 그리지 않는다
  return o; }
window.CARMODEL={make:make,kinds:['sedan','sedan','suv','hatch','taxi','truck'],colors:[0xf2f3f5,0xf2f3f5,0x24272c,0x24272c,0x8e949c,0xb9bec5,0x1f3f7a,0xa81f22,0x4d5a4a,0xd8cbb0,0x5a7fa8]};
})();
