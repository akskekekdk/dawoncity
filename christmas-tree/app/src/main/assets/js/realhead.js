/* realhead.js — 두 사람 캐릭터(여/남)의 머리를 "실제 사람" 머리처럼: 입체 얼굴(코·턱·광대·눈두덩·입술)·귀·머리카락.
 *  - 머리 = 변위(sculpt)된 구. 정면은 사진(평면 UV), 옆·뒷면은 캔버스로 그린 피부/머리카락 아틀라스(좌: 정면 원판, 우: 뒷면 원판).
 *  - 머리카락 = 가닥 텍스처를 입힌 입체 덩어리(여: 어깨 아래까지 긴 머리, 남: 짧은 머리 + 가마·구레나룻).
 *  RealHead.apply(THREE, matFn, person{group,face}, 'woman'|'man') → {setPhoto(img)}  — 사진이 늦게 로드되면 setPhoto 로 다시 칠한다. */
(function(){
'use strict';
var HEAD_Y=0.83, R=0.21, TILT=0.18, PX=512;      // 아틀라스: 1024x512 (원판 반경 256px)
function g2(x,y,sx,sy){ return Math.exp(-((x*x)/(sx*sx)+(y*y)/(sy*sy))); }
function hex(c){ return '#'+('000000'+c.toString(16)).slice(-6); }
function shade(c,k){ var r=(c>>16&255)*k, g=(c>>8&255)*k, b=(c&255)*k; function q(v){ return Math.max(0,Math.min(255,v|0)); } return 'rgb('+q(r)+','+q(g)+','+q(b)+')'; }
function rnd(seed){ var s=seed; return function(){ s=(s*16807)%2147483647; return s/2147483647; }; }

function apply(THREE, mat, P, kind){
  var g=P.group, W=(kind==='woman');
  var skinC=W?0xf2c9a6:0xe8bf9c, hairC=W?0x2b1d19:0x17120f;
  // 기존 머리/머리카락/얼굴 캡 숨김
  g.traverse(function(o){ if(o.isMesh&&(o.userData.part==='hair'||(o.userData.part==='skin'&&o.geometry&&o.geometry.parameters&&o.geometry.parameters.radius>0.15))) o.visible=false; });
  P.face.mesh.visible=false;

  /* ── 1. 변위된 머리 구 ── */
  var NY=W?-0.23:-0.40, MY=W?-0.58:-0.67;            // 코끝·입 높이(사진 기준, 머리 반경 단위)
  var geo=new THREE.SphereGeometry(R,60,44); var p=geo.attributes.position, n=p.count, i;
  for(i=0;i<n;i++){
    var x=p.getX(i)/R, y=p.getY(i)/R, z=p.getZ(i)/R, fz=-z;         // fz>0: 앞(-z)쪽. 변위는 앞쪽에서만
    var f=Math.max(0,Math.min(1,(fz+0.1)/0.5));                      // 앞면 가중
    var d=0;
    d+=0.065*g2(x,y+0.05,0.11,0.22);                                  // 콧대
    d+=0.125*g2(x,y-NY,0.125,0.10);                                  // 코끝
    d+=0.050*(g2(x-0.14,y-NY-0.03,0.08,0.065)+g2(x+0.14,y-NY-0.03,0.08,0.065));   // 콧방울
    d+=0.028*g2(x,y-MY,0.22,0.07);                                    // 입술
    d+=0.035*g2(x,y-0.32,0.6,0.10);                                  // 눈썹뼈
    d-=0.022*(g2(x-0.34,y-0.13,0.16,0.12)+g2(x+0.34,y-0.13,0.16,0.12));         // 눈두덩 안쪽
    d+=0.035*(g2(x-0.52,y+0.12,0.20,0.17)+g2(x+0.52,y+0.12,0.20,0.17));         // 광대
    d+=0.090*g2(x,y+0.93,0.26,0.18);                                  // 턱 끝
    d*=f;
    // 턱선: 아래로 갈수록 좁게 + 약간 길게
    var low=Math.max(0,Math.min(1,(-y-0.05)/0.95)); var sx=1-0.17*low*low*(3-2*low)*(0.6+0.4*f);
    var nx=x*sx, ny=(y<-0.3?y*(1+0.06*low):y);
    var nz=z-d*(-1)*0;                                                // z 는 아래에서 처리
    // 앞 방향(-z)으로 d 만큼 돌출
    nz=z - d;
    p.setXYZ(i,nx*R,ny*R,nz*R);
  }
  geo.computeVertexNormals();
  // 삼각형마다 앞/뒤 반구를 정해 UV 부여(비인덱스) — 경계에서 UV 가 가로질러 번지는 것을 방지
  var ng=geo.toNonIndexed(); var q=ng.attributes.position, uv=new Float32Array(q.count*2), ca=Math.cos(TILT), sa=Math.sin(TILT);
  for(i=0;i<q.count;i+=3){
    var cz=0, cy=0, k2, Ls=[];
    for(k2=0;k2<3;k2++){ var X=q.getX(i+k2)/R, Y=q.getY(i+k2)/R, Z=q.getZ(i+k2)/R;
      // 월드(머리 로컬) → 사진 프레임: Rx(-TILT) 적용. (메쉬를 rotation.x=TILT 로 돌려 세우므로 UV 는 돌리기 전 좌표를 쓴다)
      Ls.push([X,Y,Z]); cz+=Z; }
    var front=(cz/3)<0;
    for(k2=0;k2<3;k2++){ var L=Ls[k2], u,v; if(front){ u=0.25+L[0]*0.25; v=0.5+L[1]*0.5; } else { u=0.75-L[0]*0.25; v=0.5+L[1]*0.5; } uv[(i+k2)*2]=u; uv[(i+k2)*2+1]=v; }
  }
  ng.setAttribute('uv',new THREE.BufferAttribute(uv,2));

  /* ── 2. 아틀라스(사진 + 그린 옆/뒤) ── */
  var cv=document.createElement('canvas'); cv.width=1024; cv.height=512; var cx=cv.getContext('2d');
  var tex=new THREE.CanvasTexture(cv); if(THREE.sRGBEncoding) tex.encoding=THREE.sRGBEncoding; tex.anisotropy=4;
  var skinNow=hex(skinC);
  function sampleSkin(img){ try{ var c=document.createElement('canvas'); c.width=c.height=64; var x=c.getContext('2d'); x.drawImage(img,0,0,64,64); var a=[[0.3,0.64],[0.7,0.64],[0.5,0.64]], R0=0,G0=0,B0=0; a.forEach(function(q){ var d=x.getImageData(Math.floor(q[0]*64)-3,Math.floor(q[1]*64)-3,6,6).data, k; for(k=0;k<d.length;k+=4){ R0+=d[k]; G0+=d[k+1]; B0+=d[k+2]; } }); var nn=a.length*36; return 'rgb('+Math.round(R0/nn)+','+Math.round(G0/nn)+','+Math.round(B0/nn)+')'; }catch(e){ return null; } }
  function paint(img){
    var r=rnd(W?11:23), c, i2; if(img){ var sk=sampleSkin(img); if(sk) skinNow=sk; }
    cx.fillStyle=skinNow; cx.fillRect(0,0,1024,512);
    // 앞 원판 바깥(옆머리/피부 경계) 바탕: 위쪽·옆은 머리카락, 아래는 피부
    function disc(ox, hairTop, hairSide){
      cx.save(); cx.beginPath(); cx.arc(ox,256,256,0,7); cx.clip();
      cx.fillStyle=hex(skinC); cx.fillRect(ox-256,0,512,512);
      // 머리카락 영역
      cx.fillStyle=hex(hairC); cx.beginPath();
      cx.moveTo(ox-256,0); cx.lineTo(ox+256,0); cx.lineTo(ox+256,256+hairSide*256); cx.lineTo(ox-256,256+hairSide*256); cx.closePath(); cx.fill();
      cx.restore(); }
    // ---- 뒷면 원판(오른쪽 절반) ----
    var bx=768; cx.save(); cx.beginPath(); cx.arc(bx,256,256,0,7); cx.clip();
    cx.fillStyle=skinNow; cx.fillRect(512,0,512,512);
    var hl=W?1.0:0.62;                                                  // 머리카락이 덮는 높이(아래쪽까지)
    cx.fillStyle=hex(hairC); cx.fillRect(512,0,512,Math.floor(256+hl*256));
    // 헤어라인(뒷목): 남자는 위로 올라간 곡선
    if(!W){ cx.fillStyle=skinNow; cx.beginPath(); cx.moveTo(512,512); cx.lineTo(512,256+0.35*256); cx.quadraticCurveTo(768,256+0.62*256,1024,256+0.35*256); cx.lineTo(1024,512); cx.fill(); }
    // 가닥: 정수리 가마에서 방사형
    var wx=bx, wy=256-0.55*256;
    for(i2=0;i2<(W?520:420);i2++){ var a=r()*6.283, l0=r()*40, l1=120+r()*260, k=0.55+r()*0.75; cx.strokeStyle=shade(hairC,W?(0.7+r()*0.9):(0.7+r()*1.1)); cx.lineWidth=0.8+r()*1.6; cx.beginPath(); var ax=wx+Math.cos(a)*l0, ay=wy+Math.sin(a)*l0; cx.moveTo(ax,ay); cx.quadraticCurveTo(wx+Math.cos(a+0.25*(r()-0.5))*(l0+l1)*0.6, wy+Math.sin(a)*(l0+l1)*0.6*k+ (W?40:0), wx+Math.cos(a+0.4*(r()-0.5))*(l0+l1), wy+Math.sin(a)*(l0+l1)*k+(W?80:0)); cx.stroke(); }
    cx.restore();
    // ---- 정면 원판(왼쪽 절반) ----
    var fx=256; cx.save(); cx.beginPath(); cx.arc(fx,256,256,0,7); cx.clip();
    if(W){ cx.fillStyle=hex(hairC); cx.fillRect(0,0,512,512); cx.save(); cx.filter='blur(16px)'; cx.fillStyle=skinNow; cx.beginPath(); cx.ellipse(256,256+0.62*256,0.48*256,0.38*256,0,0,7); cx.fill(); cx.restore(); }
    else { cx.fillStyle=skinNow; cx.fillRect(0,0,512,512); cx.fillStyle=hex(hairC); cx.fillRect(0,0,512,Math.floor(256-0.28*256)); }
    if(img){ // 사진의 얼굴형을 머리 앞면 가득 채운다: 눈 높이·코 중심을 캐릭터의 눈 위치(+0.10R)에 맞추고 얼굴 폭이 ±0.8R 가 되게 확대
      var off=document.createElement('canvas'); off.width=off.height=512; var oc=off.getContext('2d');
      // 얼굴 기준점(정규화): 여 = 눈 높이/코 중심(360px 사진), 남 = 새 사진(이마 앞머리선~턱까지 포함)
      var Q=W?{dw:700,dh:598,u:185/360,v:185/360,ey:230}:{dw:760,dh:600,u:0.527,v:0.547,ey:241}, dw=Q.dw, dh=Q.dh;   // 가로를 더 늘려 얼굴이 머리 앞면 양옆(±0.93R)까지 닿게
      // 얼굴 가로 구간(귀·배경 제외)만 잘라 머리 앞면 폭 전체(±0.95R)에 늘려 붙인다 → 옆면까지 사진 얼굴로 채워짐
      var cu=W?[0.21,0.81]:[0.265,0.795], iw=img.naturalWidth, ih=img.naturalHeight;
      oc.drawImage(img,cu[0]*iw,0,(cu[1]-cu[0])*iw,ih,256-0.95*256,Q.ey-Q.v*dh,0.95*512,dh);
      // 머리 앞면 전체(타원) 마스크 + 아주 얇은 페더
      oc.globalCompositeOperation='destination-in'; oc.save(); oc.translate(256,256+0.10*256); oc.scale(0.97,1.0); var gr=oc.createRadialGradient(0,0,256*0.80,0,0,256*0.995); gr.addColorStop(0,'rgba(0,0,0,1)'); gr.addColorStop(1,'rgba(0,0,0,0)'); oc.fillStyle=gr; oc.fillRect(-300,-300,600,600); oc.restore();
      cx.drawImage(off,0,0); }
    cx.restore();
    tex.needsUpdate=true;
    var m=/rgb\((\d+),(\d+),(\d+)\)/.exec(skinNow); if(m){ var L=function(v){ v=v/255; return Math.pow(v,2.2); }; var lc=new THREE.Color(L(+m[1]),L(+m[2]),L(+m[3])); if(skinM) skinM.color.copy(lc); if(innerM) innerM.color.copy(lc).multiplyScalar(0.82); g.traverse(function(o){ if(o.isMesh&&o.userData.part==='skin'&&(o.userData.hbSkin||o.visible&&o.geometry.type==='CylinderGeometry')&&o.material&&o.material.color){ var q=o.userData.hbSkin?1.32:1;   /* 손은 아래를 보고 있어 얼굴보다 어둡게 보인다 */ o.material.color.copy(lc).multiplyScalar(q); if(o.userData.base) o.userData.base.copy(o.material.color); } }); }
  }
  var skinM=null, innerM=null;
  paint(null);

  var headMat=new THREE.MeshStandardMaterial({map:tex,roughness:0.82,metalness:0.0,side:THREE.FrontSide}); headMat.emissive=new THREE.Color(0x2a1a14); headMat.emissiveMap=tex;
  if(window.G3&&G3.curveMat) headMat=G3.curveMat(headMat);
  var head=new THREE.Mesh(ng,headMat); head.position.y=HEAD_Y; head.rotation.x=TILT; head.userData.part='realhead'; g.add(head);

  /* ── 3. 귀 ── */
  skinM=mat(skinC,{roughness:0.7}); var inner=innerM=mat(W?0xd49a82:0xc98f78,{roughness:0.9});
  var earG=new THREE.Group(); earG.position.y=HEAD_Y; g.add(earG);
  [-1,1].forEach(function(s){
    var e=new THREE.Group(); e.position.set(s*R*0.985,-R*0.02,R*0.10); e.rotation.set(-0.12,0,s*0.10); earG.add(e);
    var disc=new THREE.Mesh(new THREE.SphereGeometry(R*0.19,18,14),skinM); disc.scale.set(0.22,1.25,0.85); e.add(disc);
    var inn=new THREE.Mesh(new THREE.SphereGeometry(R*0.11,14,10),inner); inn.position.x=s*R*0.03; inn.scale.set(0.2,1.2,0.7); e.add(inn);
    var lobe=new THREE.Mesh(new THREE.SphereGeometry(R*0.055,10,8),skinM); lobe.position.set(0,-R*0.25,0); e.add(lobe);
  });

  /* ── 4. 머리카락(가닥 텍스처) ── */
  function strandTex(base){ var c=document.createElement('canvas'); c.width=256; c.height=256; var x=c.getContext('2d'), r=rnd(W?5:9); x.fillStyle=hex(base); x.fillRect(0,0,256,256); for(var k=0;k<170;k++){ x.strokeStyle=shade(base,0.55+r()*1.2); x.lineWidth=0.7+r()*1.8; var u=r()*256; x.beginPath(); x.moveTo(u,0); x.bezierCurveTo(u+(r()-0.5)*10,80,u+(r()-0.5)*14,170,u+(r()-0.5)*8,256); x.stroke(); } var t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(2,1); if(THREE.sRGBEncoding) t.encoding=THREE.sRGBEncoding; return t; }
  var ht=strandTex(hairC), hairM=mat(0xffffff,{roughness:0.72}); hairM.map=ht;
  var hairHM=mat(0xffffff,{roughness:0.62}); hairHM.map=strandTex(W?0x4a342a:0x30251d);
  var hg=new THREE.Group(); hg.position.y=HEAD_Y; g.add(hg);
  function H(r,x,y,z,sx,sy,sz,m,rx,rz){ var me=new THREE.Mesh(new THREE.SphereGeometry(r,28,20),m||hairM); me.position.set(x,y,z); me.scale.set(sx,sy,sz); if(rx||rz) me.rotation.set(rx||0,0,rz||0); me.userData.part='hair'; hg.add(me); return me; }
  H(R*(W?1.07:1.045),0,0.035,0.09,1.0,1.0,0.97);                 // 두피 볼륨(뒤통수)
  if(W){
    H(R*1.02,0,-0.95*R,0.60*R,1.03,1.45,0.66);                       // 긴 뒷머리(어깨 아래까지)
    H(R*0.90,0,-2.0*R,0.68*R,1.08,0.85,0.52,hairHM);                 // 머리끝
    [-1,1].forEach(function(s){
      H(R*0.50,s*0.99*R,-0.50*R,0.20*R,0.34,1.95,1.0,null,0,s*0.03);               // 얼굴 옆으로 흐르는 머리(귀 뒤~어깨)
    });
  } else {
    H(R*0.99,0,0.80*R,0.04*R,0.97,0.50,0.98);                         // 윗머리(앞머리 끝은 이마 위)
    H(R*0.5,0,1.0*R,0.10*R,1.1,0.40,1.0,hairHM);
    [-1,1].forEach(function(s){
      H(R*0.33,s*0.93*R,0.18*R,0.12*R,0.50,1.25,0.95);
      H(R*0.06,s*0.945*R,-0.12*R,-0.22*R,0.6,3.0,0.5);               // 구레나룻
    });
    H(R*0.60,0,-0.52*R,0.72*R,1.12,0.78,0.60,hairHM);                // 뒷목 헤어라인
  }
  return { setPhoto:function(img){ paint(img); }, head:head };
}
window.RealHead={apply:apply};
})();
