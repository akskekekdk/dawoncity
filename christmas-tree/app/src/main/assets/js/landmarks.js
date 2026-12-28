/* landmarks.js — 신도시 구역 (z 72..170, x -34..34)
 * 스린야시장 · 동탄역 · 성균관대역 · 성균관대학교 · CJ 블로썸파크  (+ 자체 주민 NPC 키트)
 * 규칙: G3.mat 로만 재질 생성. 정적 지오는 재질(solid/glow/glass/water/sign) 별로 청크 병합 → draw call 최소.
 * 좌표: 월드(x,z). 건물 정면은 -z. 월드 +x = 화면 왼쪽.
 */
(function(){
'use strict';
if(typeof THREE==='undefined'||typeof G3==='undefined'||typeof COL==='undefined') return;
var T=THREE, PI=Math.PI;
/* ── 배치 규칙(반경 25): 각 건물과 그 주변 부속물을 신시가지 로트로 통째 이전 ── */
var LM_TAB=[["nmstall1",15.1,91.6,1.1,1.5],["nmstall2",15.1,94.6,1.1,1.5],["nmstall3",15.1,97.6,1.1,1.5],["nmstall4",15.1,100.6,1.1,1.5],["nmstall5",15.1,103.6,1.1,1.5],["nmstall6",15.1,106.6,1.1,1.5],["nmstall7",15.1,109.6,1.1,1.5],["nmstall8",15.1,112.6,1.1,1.5],["nmstall9",15.1,115.6,1.1,1.5],["nmstall10",15.1,118.6,1.1,1.5],["nmstall11",22.9,91.6,1.1,1.5],["nmstall12",22.9,94.6,1.1,1.5],["nmstall13",22.9,97.6,1.1,1.5],["nmstall14",22.9,100.6,1.1,1.5],["nmstall15",22.9,103.6,1.1,1.5],["nmstall16",22.9,106.6,1.1,1.5],["nmstall17",22.9,109.6,1.1,1.5],["nmstall18",22.9,112.6,1.1,1.5],["nmstall19",22.9,115.6,1.1,1.5],["nmstall20",22.9,118.6,1.1,1.5],["nightmarket",19,127.5,5,3.5],["nm_hall",9.6,91.7,2.7,1.6],["skkutrain",-7.6,94,1.35,4.5],["skkustation",-19,94,10,4.5],["skku",-12.5,117,3.9,4],["studentunion",-29.5,118,3.9,4],["skkuhall",-21,138,6.5,3.5],["hanok",-30.6,129,3.15,2.35],["dongtan",-6,157,14,6],["busstop",3.5,147,1.3,0.5],["busstop2",8,147,1.3,0.5],["bus",8,142.9,3.5,1.2],["srt",-23.3,158.15,1.2,7.05],["taxi1",-14.5,144.9,1.8,0.8],["taxi2",-19.3,144.9,1.8,0.8],["cjpark",24,160,7,4],["cjtower",12.6,152.5,2.1,2.1],["cgv",31,142,3,2.2],["oliveyoung",31.2,152.4,2.9,2.2],["tlj",17.5,142,2.2,1.8],["cjcafe",16.4,146.5,1.4,1],["booth1",-28.2,148.4,1.5,0.95],["booth2",-10.6,85.3,1.1,0.9],["booth3",-27.3,108.5,1.1,0.9],["booth4",9.6,85.4,1.2,0.8],["booth5",31.6,147.5,1.3,0.9],["booth6",-16.6,109.7,1.3,0.9],["cabin_cj",18,153,1.6,1.2],["cjpond",23,148,4.9,2.9,"cabin_cj"]], LM_BY={}, Z0=[0,0,0,0,0], NOXO=false, XOID=null, FORCE=null;
LM_TAB.forEach(function(a){ LM_BY[a[0]]=a; });
function lmOn(){ return !!(window.LAYOUT&&window.LAYOUT.annexSpot); }
/* 노점은 정면이 ±x 라 정면 기준 크기 교환이 필요하고, 필지 법선(가장 가까운 도로 쪽)으로 90° 돌려 세운다(LAYOUT.rotRE 해당 id) */
var NATF={}; (function(){ for(var q=1;q<=20;q++) NATF['nmstall'+q]=q<=10?[1,0]:[-1,0]; })();
var GRPOF={}; (function(){ var G={ss:['skkutrain','skkustation'],sk:['skku','studentunion','skkuhall','hanok'],dt:['dongtan','busstop','busstop2','bus','srt','taxi1','taxi2'],cj:['cjpark','cjtower','cgv','oliveyoung','tlj','cjcafe','cabin_cj','cjpond']}; for(var g in G) G[g].forEach(function(id){ GRPOF[id]=g; }); })();
var CURGRP=null;
function yawOf(f){ return Math.atan2(-f[0],-f[1]); }
/* 반환 [dx,dz,회전,중심x,중심z]. 회전은 건물 중심(a[1],a[2]) 기준 yaw(라디안, 90° 배수) */
function lmOff(a){ if(a[5]) return lmOff(LM_BY[a[5]]);
  if(!a.xf){ var nf=NATF[a[0]]||[0,-1], swp=!!nf[0], p=LAYOUT.annexSpot(swp?a[4]:a[3],swp?a[3]:a[4],'lm',a[0]), th=0;
    if(p&&LAYOUT.rotRE&&LAYOUT.rotRE.test(a[0])){ var si=LAYOUT.siteInfo&&LAYOUT.siteInfo[a[0]], f=(si&&si.f)||[0,-1]; th=Math.round((yawOf(f)-yawOf(nf))/(PI/2))*(PI/2); }
    a.th=th; a.xf=p?[p[0]-a[1],p[1]-a[2],th,a[1],a[2]]:Z0; }
  return a.xf; }
function XF(o,x,z){ var th=o[2]; if(!th) return [x+o[0],z+o[1]]; var c=Math.cos(th), s=Math.sin(th), rx=x-o[3], rz=z-o[4]; return [o[3]+o[0]+rx*c+rz*s, o[4]+o[1]-rx*s+rz*c]; }
function XN(o,nx,nz){ var th=o[2]; if(!th) return [nx,nz]; var c=Math.cos(th), s=Math.sin(th); return [nx*c+nz*s,-nx*s+nz*c]; }
function isOdd(o){ return Math.abs(Math.sin(o[2]||0))>0.5; }
function xo(x,z){
  if(NOXO||!lmOn()) return Z0;
  if(FORCE) return FORCE;
  if(XOID) return lmOff(LM_BY[XOID]);
  var best=null,bd=1;
  for(var i=0;i<LM_TAB.length;i++){ var a=LM_TAB[i], dd=Math.max(Math.abs(x-a[1])/(a[3]+2.5),Math.abs(z-a[2])/(a[4]+2.5)); if(dd<bd){ bd=dd; best=a; } }
  if(!best&&CURGRP){ var md=36; for(i=0;i<LM_TAB.length;i++){ a=LM_TAB[i]; if(GRPOF[a[0]]!==CURGRP) continue; var d2=Math.hypot(x-a[1],z-a[2]); if(d2<md){ md=d2; best=a; } } }  // 같은 구역 건물에 딸린 소품은 가장 가까운 건물을 따라간다
  return best?lmOff(best):Z0;
}
function xoNote(bk,x,z){ if(bk.cells) bk.cells[Math.floor(x/40)+','+Math.floor(z/40)]=[x,z]; }
var LC={
  box:function(x,z,hw,hd){ var o=xo(x,z), p=XF(o,x,z); if(isOdd(o)){ var t=hw; hw=hd; hd=t; } COL.box(p[0],p[1],hw,hd); },
  circle:function(x,z,r){ var o=xo(x,z), p=XF(o,x,z); COL.circle(p[0],p[1],r); },
  fence:function(x1,z1,x2,z2,th){ var o=xo((x1+x2)/2,(z1+z2)/2), a=XF(o,x1,z1), b=XF(o,x2,z2); COL.fence(a[0],a[1],b[0],b[1],th); },
  door:function(d){ var o=xo(d.x,d.z), p=XF(o,d.x,d.z); var e={}; for(var k in d) e[k]=d[k]; e.x=p[0]; e.z=p[1]; COL.door(e); },
  bridge:function(x,z,hw,hd){ var o=xo(x,z), p=XF(o,x,z); if(isOdd(o)){ var t=hw; hw=hd; hd=t; } COL.bridge(p[0],p[1],hw,hd); }
};
var CHUNKS=[], SIGNMATS=[], MATS={}, NPC=null, lastNight=-1, tAcc=0, frame=0;

/* ───────────────────────── 유틸 ───────────────────────── */
function hash2(a,b){ var s=Math.sin(a*127.1+b*311.7)*43758.5453; return s-Math.floor(s); }
var _c=new T.Color();

/* ───────────────────────── 지오 템플릿 ───────────────────────── */
var TP={}, CYC={};
function fromGeo(g){
  var p=g.attributes.position.array, n=g.attributes.normal.array, ix;
  if(g.index) ix=Array.prototype.slice.call(g.index.array); else { ix=[]; for(var i=0;i<p.length/3;i++) ix.push(i); }
  return {p:p,n:n,i:ix};
}
function mkFlat(tris, cen){ // 볼록 입체: 삼각형 목록 → 면 노멀(바깥) 자동
  var p=[],n=[],ix=[],k=0;
  for(var t=0;t<tris.length;t++){
    var a=tris[t][0], b=tris[t][1], c=tris[t][2];
    var ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2], vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    var nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, L=Math.sqrt(nx*nx+ny*ny+nz*nz)||1; nx/=L; ny/=L; nz/=L;
    var mx=(a[0]+b[0]+c[0])/3-cen[0], my=(a[1]+b[1]+c[1])/3-cen[1], mz=(a[2]+b[2]+c[2])/3-cen[2];
    if(nx*mx+ny*my+nz*mz<0){ var tmp=b; b=c; c=tmp; nx=-nx; ny=-ny; nz=-nz; }
    [a,b,c].forEach(function(v){ p.push(v[0],v[1],v[2]); n.push(nx,ny,nz); ix.push(k++); });
  }
  return {p:p,n:n,i:ix};
}
function initTP(){
  var g=new T.BoxGeometry(1,1,1); g.translate(0,0.5,0); TP.box=fromGeo(g);
  g=new T.SphereGeometry(1,10,8); TP.sph=fromGeo(g);
  g=new T.SphereGeometry(1,14,10); TP.sphH=fromGeo(g);
  g=new T.ConeGeometry(1,1,10); g.translate(0,0.5,0); TP.cone=fromGeo(g);
  g=new T.ConeGeometry(1,1,4); g.rotateY(PI/4); g.translate(0,0.5,0); TP.cone4=fromGeo(g);
  // 박공(릿지 x축)
  var A=[-.5,0,-.5],B=[.5,0,-.5],C=[.5,0,.5],D=[-.5,0,.5],E=[-.5,1,0],F=[.5,1,0];
  TP.gable=mkFlat([[A,B,F],[A,F,E],[D,C,F],[D,F,E],[A,D,E],[B,F,C],[A,B,C],[A,C,D]],[0,.33,0]);
  // 사모(피라미드) / 팔작(릿지 x축, 양 끝 경사)
  var P0=[0,1,0];
  TP.pyr=mkFlat([[A,B,P0],[B,C,P0],[C,D,P0],[D,A,P0],[A,B,C],[A,C,D]],[0,.25,0]);
  var R1=[-.28,1,0],R2=[.28,1,0];
  TP.hipr=mkFlat([[A,B,R2],[A,R2,R1],[D,C,R2],[D,R2,R1],[A,D,R1],[B,R2,C],[A,B,C],[A,C,D]],[0,.33,0]);
}
function cylTP(rb,rt,seg){
  var k=rb+'|'+rt+'|'+seg; if(CYC[k]) return CYC[k];
  var g=new T.CylinderGeometry(rt,rb,1,seg||10,1); g.translate(0,0.5,0); return (CYC[k]=fromGeo(g));
}

/* ───────────────────────── 병합 버킷 ───────────────────────── */
function newBk(k){ return {pos:[],nor:[],col:[],uv:[],idx:[],n:0,k:k||1}; }
function setC(bk,hex){ _c.setHex(hex); if(bk.k!==1){ _c.r*=bk.k; _c.g*=bk.k; _c.b*=bk.k; } return _c; }
var _m=new T.Matrix4(), _q=new T.Quaternion(), _e=new T.Euler(), _p=new T.Vector3(), _s=new T.Vector3(), _nm=new T.Matrix3(), _v=new T.Vector3();
function put(bk,tp,x,y,z,sx,sy,sz,rx,ry,rz,hex){
  var _o=xo(x,z); if(_o!==Z0){ var _pp2=XF(_o,x,z); x=_pp2[0]; z=_pp2[1]; ry=(ry||0)+(_o[2]||0); xoNote(bk,x,z); }
  _e.set(rx||0,ry||0,rz||0,'YXZ'); _q.setFromEuler(_e); _p.set(x,y,z); _s.set(sx,sy,sz); _m.compose(_p,_q,_s);
  _nm.getNormalMatrix(_m); setC(bk,hex); var r=_c.r,g=_c.g,b=_c.b;
  var P=tp.p, N=tp.n, I=tp.i, cnt=P.length/3, base=bk.n;
  for(var i=0;i<cnt;i++){
    _v.set(P[i*3],P[i*3+1],P[i*3+2]).applyMatrix4(_m); bk.pos.push(_v.x,_v.y,_v.z);
    _v.set(N[i*3],N[i*3+1],N[i*3+2]).applyMatrix3(_nm).normalize(); bk.nor.push(_v.x,_v.y,_v.z);
    bk.col.push(r,g,b); bk.uv.push(0,0);
  }
  for(i=0;i<I.length;i++) bk.idx.push(base+I[i]);
  bk.n+=cnt;
}
function quadV(bk,pts,nor,hex,uvs){ // 4점 사각형(CCW 앞면)
  setC(bk,hex); var base=bk.n;
  var _o=xo((pts[0][0]+pts[2][0])/2,(pts[0][2]+pts[2][2])/2), _nn=nor; if(_o!==Z0){ var _q0=XF(_o,pts[0][0],pts[0][2]); xoNote(bk,_q0[0],_q0[1]); var _nr=XN(_o,nor[0],nor[2]); _nn=[_nr[0],nor[1],_nr[1]]; }
  for(var i=0;i<4;i++){ var _qp=_o===Z0?[pts[i][0],pts[i][2]]:XF(_o,pts[i][0],pts[i][2]); bk.pos.push(_qp[0],pts[i][1],_qp[1]); bk.nor.push(_nn[0],_nn[1],_nn[2]); bk.col.push(_c.r,_c.g,_c.b); bk.uv.push(uvs?uvs[i][0]:0,uvs?uvs[i][1]:0); }
  bk.idx.push(base,base+1,base+2,base,base+2,base+3); bk.n+=4;
}

/* 텍스트 아틀라스(간판) */
var FONT='"Malgun Gothic","Apple SD Gothic Neo","Noto Sans CJK KR","Noto Sans KR","Noto Sans CJK TC","Microsoft JhengHei","PingFang TC",sans-serif';
function Atlas(w,h){ this.w=w; this.h=h; this.cv=document.createElement('canvas'); this.cv.width=w; this.cv.height=h; this.ctx=this.cv.getContext('2d');
  this.x=2; this.y=2; this.rh=0; this.bk=newBk(); this.ctx.fillStyle='#fff'; this.ctx.fillRect(0,0,w,h); }
Atlas.prototype.alloc=function(pw,ph){
  if(this.x+pw+2>this.w){ this.x=2; this.y+=this.rh+2; this.rh=0; }
  if(this.y+ph+2>this.h) return null;
  var r={x:this.x,y:this.y}; this.x+=pw+2; if(ph>this.rh) this.rh=ph; return r;
};
function rrect(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y); ctx.quadraticCurveTo(x+w,y,x+w,y+r); ctx.lineTo(x+w,y+h-r); ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h); ctx.lineTo(x+r,y+h); ctx.quadraticCurveTo(x,y+h,x,y+h-r); ctx.lineTo(x,y+r); ctx.quadraticCurveTo(x,y,x+r,y); ctx.closePath(); }
function drawSign(ctx,X,Y,W,H,sp){
  ctx.save(); rrect(ctx,X,Y,W,H,Math.min(W,H)*(sp.round!=null?sp.round:0.12)); ctx.clip();
  var bg=sp.bg||'#2a2530';
  if(sp.grad){ var gr=ctx.createLinearGradient(X,Y,X,Y+H); gr.addColorStop(0,sp.bg); gr.addColorStop(1,sp.grad); ctx.fillStyle=gr; } else ctx.fillStyle=bg;
  ctx.fillRect(X,Y,W,H);
  if(sp.stripe){ ctx.fillStyle=sp.stripe; ctx.fillRect(X,Y,W,H*0.12); ctx.fillRect(X,Y+H*0.88,W,H*0.12); }
  var lines=sp.lines||[], n=lines.length, i, sum=0, rel=[];
  for(i=0;i<n;i++){ rel.push(i===0?1:(sp.rel||0.5)); sum+=rel[i]; }
  ctx.textAlign='center'; ctx.textBaseline='middle';
  if(sp.vertical){
    var chars=lines[0].split(''), L=chars.length, fs=Math.min(W*0.78,H*0.84/L);
    ctx.font='bold '+fs+'px '+FONT;
    for(i=0;i<L;i++){ var cy=Y+H*0.08+ (H*0.84/L)*(i+0.5);
      if(sp.neon){ ctx.shadowColor=sp.fg; ctx.shadowBlur=fs*0.3; }
      ctx.fillStyle=sp.fg||'#fff'; ctx.fillText(chars[i],X+W/2,cy); }
    ctx.shadowBlur=0;
  } else {
    var unit=(H*0.8)/(sum*1.12), cy2=Y+H*0.1;
    for(i=0;i<n;i++){
      var ln=lines[i], txt=(typeof ln==='string')?ln:ln.t, col=(typeof ln==='string')?(i===0?sp.fg:(sp.fg2||sp.fg)):(ln.c||sp.fg);
      var fs2=unit*rel[i]*1.12; ctx.font='bold '+fs2+'px '+FONT;
      var mw=ctx.measureText(txt).width, maxW=W*0.92; if(mw>maxW){ fs2*=maxW/mw; ctx.font='bold '+fs2+'px '+FONT; }
      var cyy=cy2+unit*rel[i]*0.56;
      if(sp.neon){ ctx.shadowColor=col; ctx.shadowBlur=fs2*0.35; }
      ctx.fillStyle=col||'#fff'; ctx.fillText(txt,X+W/2,cyy+(i>0?unit*0.06:0));
      ctx.shadowBlur=0; cy2+=unit*rel[i]*1.12;
    }
  }
  ctx.restore();
  if(sp.border){ ctx.save(); ctx.strokeStyle=sp.border; ctx.lineWidth=Math.max(2,Math.min(W,H)*0.06); rrect(ctx,X+ctx.lineWidth/2,Y+ctx.lineWidth/2,W-ctx.lineWidth,H-ctx.lineWidth,Math.min(W,H)*(sp.round!=null?sp.round:0.12)); ctx.stroke(); ctx.restore(); }
}

/* ───────────────────────── Batch(청크) ───────────────────────── */
function Batch(name,cx,cz,rad,aw,ah){
  this.name=name; this.cx=cx; this.cz=cz; this.rad=rad; this.aw=aw||1024; this.ah=ah||1024;
  this.k={solid:newBk(0.84),glow:newBk(1),glass:newBk(0.9),water:newBk(0.9)}; this.atl=[];
  this.cells={}; for(var _k in this.k) this.k[_k].cells=this.cells; this.s=api(this,'solid'); this.g=api(this,'glow'); this.w=api(this,'glass'); this.wt=api(this,'water');
  this.group=new T.Group(); this.group.name='lm_'+name; CHUNKS.push(this);
}
Batch.prototype.sign=function(sp,x,y,z,w,h,a,ppu){
  ppu=ppu||150; var pw=Math.max(48,Math.min(768,Math.round(w*ppu))), ph=Math.max(32,Math.min(512,Math.round(h*ppu*(w*ppu>768?768/(w*ppu):1))));
  var at=this.atl[this.atl.length-1], r=at&&at.alloc(pw,ph);
  if(!r){ at=new Atlas(this.aw,this.ah); this.atl.push(at); r=at.alloc(pw,ph); }
  drawSign(at.ctx,r.x,r.y,pw,ph,sp);
  var u0=r.x/at.w,u1=(r.x+pw)/at.w,v1=1-(r.y+ph)/at.h,v0=1-r.y/at.h;
  var ca=Math.cos(a), sa=Math.sin(a), hx=ca*w/2, hz=-sa*w/2, hy=h/2;
  quadV(at.bk,[[x-hx,y-hy,z-hz],[x+hx,y-hy,z+hz],[x+hx,y+hy,z+hz],[x-hx,y+hy,z-hz]],[sa,0,ca],0xffffff,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]]);
};
Batch.prototype.signBoth=function(sp,x,y,z,w,h,a,ppu){ this.sign(sp,x,y,z,w,h,a,ppu); this.signR(sp,x,y,z,w,h,a); };
Batch.prototype.signR=function(sp,x,y,z,w,h,a){ // 같은 셀 재사용(뒷면)
  var at=this.atl[this.atl.length-1]; if(!at||!this._last) return;
};
function api(B,key){
  var bk=B.k[key], a={};
  a.box=function(x,y,z,w,h,d,hex,ry,rx,rz){
    ry=ry||0; rx=rx||0; rz=rz||0;
    if(!rx&&!rz){
      var alongZ=null;
      if(Math.abs(ry)<1e-3 && d>3.2) alongZ=d; else if(Math.abs(Math.abs(ry)-PI/2)<1e-3 && w>3.2) alongZ=w;
      if(alongZ){
        var n=Math.ceil(alongZ/3), L=alongZ/n;
        for(var i=0;i<n;i++){
          var off=-alongZ/2+(i+0.5)*L;
          if(Math.abs(ry)<1e-3) put(bk,TP.box,x,y,z+off,w,h,L,0,0,0,hex);
          else put(bk,TP.box,x,y,z+off*(ry>0?-1:1)*-1*(ry>0?-1:1),L,h,d,0,ry,0,hex);
        }
        return;
      }
    }
    put(bk,TP.box,x,y,z,w,h,d,rx,ry,rz,hex);
  };
  a.cyl=function(x,y,z,rb,rt,h,hex,seg,rx,rz,ry){ put(bk,cylTP(rb,rt,seg||10),x,y,z,1,h,1,rx,ry,rz,hex); };
  a.sph=function(x,y,z,sx,sy,sz,hex,hi){ put(bk,hi?TP.sphH:TP.sph,x,y,z,sx,sy,sz,0,0,0,hex); };
  a.cone=function(x,y,z,r,h,hex,rx,rz){ put(bk,TP.cone,x,y,z,r,h,r,rx,0,rz,hex); };
  a.cone4=function(x,y,z,r,h,hex){ put(bk,TP.cone4,x,y,z,r,h,r,0,0,0,hex); };
  a.gable=function(x,y,z,w,h,d,hex,ry){ put(bk,TP.gable,x,y,z,w,h,d,0,ry||0,0,hex); };
  a.pyr=function(x,y,z,w,h,d,hex,ry){ put(bk,TP.pyr,x,y,z,w,h,d,0,ry||0,0,hex); };
  a.hip=function(x,y,z,w,h,d,hex,ry){ put(bk,TP.hipr,x,y,z,w,h,d,0,ry||0,0,hex); };
  // 지면 사각(분할: 곡면 셰이더 대응), 셀별 색
  a.rect=function(x0,z0,x1,z1,y,col,cell){
    cell=cell||2.5; var nx=Math.max(1,Math.round((x1-x0)/cell)), nz=Math.max(1,Math.round((z1-z0)/cell)), dx=(x1-x0)/nx, dz=(z1-z0)/nz;
    for(var i=0;i<nx;i++) for(var j=0;j<nz;j++){
      var ax=x0+i*dx, az=z0+j*dz, c=(typeof col==='function')?col(ax+dx/2,az+dz/2,i,j):col;
      quadV(bk,[[ax,y,az],[ax,y,az+dz],[ax+dx,y,az+dz],[ax+dx,y,az]],[0,1,0],c);
    }
  };
  a.disc=function(x,z,r,y,hex,seg,sz){ seg=seg||14; sz=sz||1; setC(bk,hex); var base=bk.n; var _o=xo(x,z), _q=_o===Z0?[x,z]:XF(_o,x,z); if(_o!==Z0) xoNote(bk,_q[0],_q[1]);
    bk.pos.push(_q[0],y,_q[1]); bk.nor.push(0,1,0); bk.col.push(_c.r,_c.g,_c.b); bk.uv.push(0,0);
    for(var i=0;i<=seg;i++){ var an=i/seg*PI*2, px=x+Math.cos(an)*r, pz=z+Math.sin(an)*r*sz; _q=_o===Z0?[px,pz]:XF(_o,px,pz); bk.pos.push(_q[0],y,_q[1]); bk.nor.push(0,1,0); bk.col.push(_c.r,_c.g,_c.b); bk.uv.push(0,0); }
    for(i=0;i<seg;i++) bk.idx.push(base,base+2+i,base+1+i); bk.n+=seg+2; };
  a.ring=function(cx,cz,rx0,rz0,rx1,rz1,y,col,seg){ seg=seg||40;
    FORCE=xo(cx,cz);
    for(var i=0;i<seg;i++){ var a0=i/seg*PI*2, a1=(i+1)/seg*PI*2, c=(typeof col==='function')?col(i):col;
      quadV(bk,[[cx+Math.cos(a0)*rx0,y,cz+Math.sin(a0)*rz0],[cx+Math.cos(a0)*rx1,y,cz+Math.sin(a0)*rz1],[cx+Math.cos(a1)*rx1,y,cz+Math.sin(a1)*rz1],[cx+Math.cos(a1)*rx0,y,cz+Math.sin(a1)*rz0]],[0,1,0],c); } FORCE=null; };
  // 격자 곡면: fn(u,v)->[x,y,z]; (nu×nv) 분할, 윗면 노멀 자동
  a.grid=function(fn,nu,nv,hex,flip,colFn){
    var base=bk.n, i,j; var _g=fn(0.5,0.5), _o=xo(_g[0],_g[2]); if(_o!==Z0){ var _g2=XF(_o,_g[0],_g[2]); xoNote(bk,_g2[0],_g2[1]); }
    for(i=0;i<=nu;i++) for(j=0;j<=nv;j++){
      var p=fn(i/nu,j/nv), p2=fn(Math.min(1,(i+1)/nu),j/nv), p3=fn(i/nu,Math.min(1,(j+1)/nv));
      if(i===nu) p2=fn((i-1)/nu,j/nv); if(j===nv) p3=fn(i/nu,(j-1)/nv);
      var ux=p2[0]-p[0],uy=p2[1]-p[1],uz=p2[2]-p[2], vx=p3[0]-p[0],vy=p3[1]-p[1],vz=p3[2]-p[2];
      if(i===nu){ ux=-ux;uy=-uy;uz=-uz; } if(j===nv){ vx=-vx;vy=-vy;vz=-vz; }
      var nx=vy*uz-vz*uy, ny=vz*ux-vx*uz, nz=vx*uy-vy*ux, L=Math.sqrt(nx*nx+ny*ny+nz*nz)||1; if(flip){ nx=-nx;ny=-ny;nz=-nz; }
      setC(bk,colFn?colFn(i,j):hex);
      var _gp=_o===Z0?[p[0],p[2]]:XF(_o,p[0],p[2]), _gn=_o===Z0?[nx/L,nz/L]:XN(_o,nx/L,nz/L); bk.pos.push(_gp[0],p[1],_gp[1]); bk.nor.push(_gn[0],ny/L,_gn[1]); bk.col.push(_c.r,_c.g,_c.b); bk.uv.push(0,0);
    }
    for(i=0;i<nu;i++) for(j=0;j<nv;j++){ var a0=base+i*(nv+1)+j, a1=a0+1, a2=a0+(nv+1), a3=a2+1;
      if(flip) bk.idx.push(a0,a2,a1,a1,a2,a3); else bk.idx.push(a0,a1,a2,a1,a3,a2); }
    bk.n+=(nu+1)*(nv+1);
  };
  return a;
}
function bkGeo(bk){
  var g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(bk.pos),3));
  g.setAttribute('normal',new T.BufferAttribute(new Float32Array(bk.nor),3));
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(bk.col),3));
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(bk.uv),2));
  g.setIndex(new T.BufferAttribute(bk.n>65000?new Uint32Array(bk.idx):new Uint16Array(bk.idx),1));
  g.computeBoundingSphere(); return g;
}
Batch.prototype.finish=function(){
  var self=this, grp=this.group, mk=function(bk,mat,ro){ if(!bk.n) return; var m=new T.Mesh(bkGeo(bk),mat); m.renderOrder=ro||0; grp.add(m); };
  mk(this.k.solid,MATS.solid); mk(this.k.glow,MATS.glow); mk(this.k.glass,MATS.glass,2); mk(this.k.water,MATS.water,1);
  this.atl.forEach(function(at){
    if(!at.bk.n) return;
    var tex=new T.CanvasTexture(at.cv); tex.encoding=T.sRGBEncoding; tex.generateMipmaps=false; tex.minFilter=T.LinearFilter; tex.magFilter=T.LinearFilter; tex.needsUpdate=true;
    var m=G3.mat(0xffffff,{roughness:0.7}); m.map=tex; m.emissiveMap=tex; m.emissive=new T.Color(1,1,1); m.emissiveIntensity=0.15; SIGNMATS.push(m);
    var mesh=new T.Mesh(bkGeo(at.bk),m); mesh.renderOrder=1; grp.add(mesh);
  });
  G3.scene.add(grp);
};

function mkMats(){
  MATS.solid=G3.mat(0xffffff,{roughness:0.9}); MATS.solid.vertexColors=true;
  MATS.glow=G3.mat(0xffffff,{roughness:0.6}); MATS.glow.vertexColors=true; MATS.glow.emissive=new T.Color(1,1,1); MATS.glow.emissiveIntensity=0.35;
  var pb=MATS.glow.onBeforeCompile;
  MATS.glow.onBeforeCompile=function(sh){ pb(sh); sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor;'); };
  MATS.glass=G3.mat(0xffffff,{roughness:0.3,transparent:true,opacity:0.5}); MATS.glass.vertexColors=true; MATS.glass.depthWrite=false; MATS.glass.emissive=new T.Color(1,0.86,0.55); MATS.glass.emissiveIntensity=0;
  MATS.water=G3.mat(0xffffff,{roughness:0.25,transparent:true,opacity:0.8}); MATS.water.vertexColors=true; MATS.water.depthWrite=false;
}

/* ───────────────────────── 소품 라이브러리 ───────────────────────── */
function tree(B,x,z,kind,s){
  if((((Math.floor(x*7.3)+Math.floor(z*3.7)*5)%11)+11)%11<5) return;   // 나무 솎기(약 45%)
  s=s||1; var S=B.s;
  if(kind==='ginkgo'){
    S.cyl(x,-0.05,z,0.2*s,0.14*s,1.5*s,0x8a6a44,7);
    S.sph(x,2.1*s,z,0.95*s,1.1*s,0.95*s,0xf0cd5a); S.sph(x+0.5*s,1.75*s,z+0.15*s,0.62*s,0.6*s,0.62*s,0xf7da76);
    S.sph(x-0.45*s,1.85*s,z-0.2*s,0.6*s,0.58*s,0.6*s,0xe8bf4a); S.sph(x,2.85*s,z,0.62*s,0.55*s,0.62*s,0xf5d56a);
    S.disc(x,z,1.5*s,0.05,0xf2d36b,12);
  } else if(kind==='cherry'){
    S.cyl(x,-0.05,z,0.17*s,0.12*s,1.3*s,0x7a5a48,7);
    S.sph(x,1.9*s,z,1.0*s,0.85*s,1.0*s,0xf4c6d2); S.sph(x+0.55*s,1.6*s,z+0.2*s,0.62*s,0.55*s,0.62*s,0xf7d4de);
    S.sph(x-0.5*s,1.7*s,z-0.15*s,0.6*s,0.55*s,0.6*s,0xeab3c6); S.sph(x,2.55*s,z,0.6*s,0.5*s,0.6*s,0xf7d4de);
    S.disc(x,z,1.35*s,0.05,0xf7d4de,12);
  } else {
    S.cyl(x,-0.05,z,0.18*s,0.13*s,1.2*s,0x8a6a44,7);
    S.sph(x,1.8*s,z,0.9*s,0.85*s,0.9*s,0x8bbf86); S.sph(x+0.4*s,1.5*s,z,0.55*s,0.5*s,0.55*s,0xa9cdb0);
  }
  LC.circle(x,z,0.25);
}
function lamp(B,x,z,h){
  h=h||3.0; B.s.cyl(x,-0.05,z,0.09,0.06,h,0x9aa0a8,7); B.g.sph(x,h+0.12,z,0.2,0.2,0.2,0xfff0c0); B.s.cyl(x,h-0.1,z,0.12,0.12,0.06,0x9aa0a8,7);
  LC.circle(x,z,0.13);
}
function bench(B,x,z,ry,col){
  col=col||0xb7905c; var c=Math.cos(ry||0), s=Math.sin(ry||0);
  B.s.box(x,0.32,z,1.3,0.08,0.42,col,ry); B.s.box(x-s*0.18,0.5,z-c*0.18,1.3,0.34,0.07,col,ry);
  B.s.box(x+c*0.55,-0.02,z-s*0.55,0.08,0.34,0.4,0x8a6a44,ry); B.s.box(x-c*0.55,-0.02,z+s*0.55,0.08,0.34,0.4,0x8a6a44,ry);
  LC.box(x,z,Math.abs(c)*0.65+Math.abs(s)*0.25,Math.abs(s)*0.65+Math.abs(c)*0.25);
  var o=xo(x,z), p=XF(o,x,z), q=XF(o,x+s*.3,z+c*.3); (window.BENCH=window.BENCH||[]).push({x:p[0],z:p[1],h:Math.atan2(q[0]-p[0],q[1]-p[1]),y:.36,w:.65});   /* sit.js: 앉을 수 있는 벤치 */
}
function planter(B,x,z,w,d,flow){
  B.s.box(x,-0.05,z,w,0.5,d,0xcfc6b6); B.s.box(x,0.4,z,w-0.15,0.12,d-0.15,0x86b974);
  var n=Math.max(2,Math.round(w*d*1.6));
  for(var i=0;i<n;i++){ B.s.sph(x-w/2+0.2+hash2(i,x)*(w-0.4),0.58,z-d/2+0.2+hash2(z,i)*(d-0.4),0.12,0.1,0.12,flow[i%flow.length]); }
  LC.box(x,z,w/2,d/2);
}
function doorMark(B,id,room,x,z,col,w){
  w=w||2.2; B.s.box(x,0.045,z+0.1,w,0.07,1.3,col); B.s.box(x,0.09,z+0.2,w-0.5,0.04,0.8,0xf3e7d6);
  B.g.disc(x,z-0.1,0.5,0.12,0xffe08a,16); LC.door({id:id,room:room,x:x,z:z,r:0.55});
}
function regB(id,name,x,z,hw,hd,doorx,doorz,theme){ window.BLD_REG=window.BLD_REG||[]; var _o=LM_BY[id]&&lmOn()?lmOff(LM_BY[id]):xo(x,z), _pc=XF(_o,x,z), _pd=XF(_o,doorx,doorz); x=_pc[0]; z=_pc[1]; doorx=_pd[0]; doorz=_pd[1]; if(isOdd(_o)){ var _t=hw; hw=hd; hd=_t; } window.BLD_REG.push({id:id,name:name,x:x,z:z,hw:hw,hd:hd,door:{x:doorx,z:doorz},theme:theme||'landmark'}); }
function winRow(B,cx,y,z,n,gap,w,h,hex){ for(var i=0;i<n;i++) B.w.box(cx+(i-(n-1)/2)*gap,y,z,w,h,0.08,hex||0x9fc0d8); }

/* ═════════════ 공용 지면/길 ═════════════ */
var C_GRASS=[0x9ec98a,0x92c07e,0xa6d08f];
function buildGround(){ NOXO=true; try{ buildGround0(); }finally{ NOXO=false; } }
function buildGround0(){
  var B=new Batch('ground',0,125,70,512,512), S=B.s;
  S.rect(-37,74,37,172,0.02,function(x,z,i,j){ return C_GRASS[Math.floor(hash2(i,j)*2.99)]; },3);
  // 보도/차도
  S.rect(-4.3,74,4.3,142,0.03,0xded4c4,2.6);
  S.rect(-2.6,72,2.6,142,0.035,0xa6abb4,2.6);
  for(var z=75;z<141;z+=2.4){ if(z>82&&z<89) continue; S.rect(-0.07,z,0.07,z+1.1,0.05,0xf3e7d6,1.2); }
  // S0 보행자 거리(역 앞/야시장 입구)
  S.rect(-34,82.5,34,88.5,0.045,function(x,z,i,j){ return (i+j)%2?0xe2d6c2:0xdacdb9; },2.4);
  // S1 도로(성대역 뒤~캠퍼스 앞)
  S.rect(-34,99.2,-2.6,103.6,0.035,0xa6abb4,2.6); S.rect(-34,103.6,-4.3,104.9,0.03,0xded4c4,2.6);
  for(var x=-33;x<-4;x+=2.4) S.rect(x,101.35,x+1.1,101.5,0.05,0xf3e7d6,1.2);
  // 동탄역 앞 광장
  S.rect(-24,140.5,10,145.2,0.036,0xa6abb4,2.6);
  S.rect(-2.6,140,2.6,145.2,0.036,0xa6abb4,2.6);
  S.rect(-24,145.2,10,151.2,0.045,function(x,z,i,j){ return (i+j)%2?0xe2d6c2:0xd6ccbc; },2.4);
  for(x=-22;x<9;x+=2.6) S.rect(x,142.7,x+1.2,142.85,0.05,0xf3e7d6,1.2);
  // 연결 포장길
  S.rect(4.3,134.5,24,138.5,0.045,function(x,z,i,j){ return (i+j)%2?0xe6dcca:0xdccfba; },2.4); // → CJ
  S.rect(-24,126,-13,134.6,0.045,function(x,z,i,j){ return (i+j)%2?0xe6dcc8:0xdccfb8; },2.4);
  S.rect(-4.3,106,-2.6,107,0.03,0xded4c4,1);
  // 야시장 바닥
  S.rect(13.8,88.5,24.2,124,0.045,function(x,z,i,j){ return (i+j)%2?0xc9bba5:0xbfb09a; },2.4);
  S.rect(16.6,88.5,21.4,124,0.05,function(x,z,i,j){ return (i+j)%2?0xdac9b0:0xd0bea4; },2.4);
  S.rect(5.5,90,13.8,120,0.04,function(x,z,i,j){ return (i+j)%2?0xd9ccb6:0xd2c4ae; },2.5);
  S.rect(24.2,90,33,120,0.04,function(x,z,i,j){ return (i+j)%2?0xd9ccb6:0xd2c4ae; },2.5);
  S.rect(12,123.5,26,129,0.045,0xd8c9ae,2.4);
  // 캠퍼스 광장/대로
  S.rect(-23,104.9,-19,126,0.045,function(x,z,i,j){ return (i+j)%2?0xe6dcc8:0xdccfb8; },2);
  S.rect(-34,106,-24.5,134,0.025,function(x,z,i,j){ return hash2(i,j)>0.5?0xa6d08f:0x9ccb86; },3);
  S.rect(-17.5,106,-8,134,0.025,function(x,z,i,j){ return hash2(i+3,j)>0.5?0xa6d08f:0x9ccb86; },3);
  // 성대역 앞 화단 띠
  // CJ 공원 링길
  S.ring(23,148,5.1,3.1,7.1,5.0,0.05,0xe6dcca,36);
  S.rect(22.2,151,25.8,156,0.05,0xe6dcca,1.7);
  S.rect(13.6,139,16.2,162,0.045,0xe6dcca,2.6);
  S.rect(14,155,34,156.6,0.045,0xe6dcca,2.6);
  // 수변
  B.wt.disc(23,148,5.0,0.06,0x8fc7d8,28,0.62);
  for(var k=0;k<5;k++) B.s.disc(23+Math.cos(k*1.7)*2.8,148+Math.sin(k*1.7)*1.5,0.32,0.075,0x7fb87a,8);
  // 가로수/가로등
  var d;
  for(z=77;z<=137;z+=12){ tree(B,-5.3,z+1.2,(z%12===5)?'ginkgo':'round',0.9); tree(B,5.3,z+3.2,(z%12===5)?'round':'cherry',0.9); }
  for(z=79;z<=140;z+=9){ lamp(B,-4.6,z); lamp(B,4.6,z+4.5); }
  S.cyl(0,-0.02,72.3,0.05,0.05,0.01,0xa6abb4);
  // 입구 표지
  B.sign({bg:'#3f7a5e',fg:'#fff',fg2:'#ffe9a8',lines:['신도시 광장','NEW TOWN PLAZA · 산책로'],rel:0.4,border:'#e8c06a'},-3.2,1.2,74.5,2.4,1.0,PI,150);
  B.s.box(-3.2,-0.05,74.7,0.12,1.3,0.12,0x8a6a44);
  B.finish();
  LC.circle(-3.2,74.7,0.1);
  window.MINI_EXTRA=window.MINI_EXTRA||[];
  [[19,106,13,'rgba(236,128,90,0.55)'],[-19,94,6.5,'rgba(90,130,205,0.6)'],[-21,121,13,'rgba(60,140,100,0.55)'],[-6,157,10,'rgba(150,170,215,0.6)'],[24,148,9,'rgba(244,170,194,0.6)'],[0,110,2.4,'rgba(166,171,180,0.7)']]
    .forEach(function(m){ if(lmOn()) return; window.MINI_EXTRA.push({px:m[0],pz:m[1],r:m[2],color:m[3]}); });
  (function(){ var o=xo(23,148); COL.water(function(x,z){ var a=(x-23-o[0])/4.7, b=(z-148-o[1])/2.7; return a*a+b*b<1; }); })();
}

/* ═════════════ 1. 스린야시장 ═════════════ */
var STALL={
  xlb:{awn:0xd9604a,sign:{bg:'#a8322a',fg:'#ffe08a',fg2:'#fff',lines:['小籠包','소룡포 · XLB'],border:'#ffd36a',neon:1}},
  chicken:{awn:0xe8a64a,sign:{bg:'#7a2a1e',fg:'#ffd36a',fg2:'#fff',lines:['大雞排','대왕 닭튀김'],border:'#ff9a4a',neon:1}},
  tea:{awn:0x6fae8a,sign:{bg:'#27594a',fg:'#fff3c8',fg2:'#ffd0e0',lines:['珍珠奶茶','버블티 · BOBA'],border:'#ffd0e0',neon:1}},
  tofu:{awn:0x6f9ccf,sign:{bg:'#1f3a64',fg:'#9dffd0',fg2:'#fff',lines:['臭豆腐','취두부 · STINKY TOFU'],border:'#9dffd0',neon:1}},
  oyster:{awn:0xd9604a,sign:{bg:'#4a2a5e',fg:'#ffb0d0',fg2:'#fff',lines:['蚵仔煎','굴전 · OYSTER OMELET'],border:'#ffb0d0',neon:1}},
  crispy:{awn:0xe8c06a,sign:{bg:'#7a4a14',fg:'#ffe08a',fg2:'#fff',lines:['鹽酥雞','소금 닭튀김'],border:'#ffe08a',neon:1}},
  tanghulu:{awn:0xd9604a,sign:{bg:'#8a2640',fg:'#fff',fg2:'#ffd0d8',lines:['糖葫蘆','탕후루'],border:'#ffd0d8',neon:1}},
  mango:{awn:0xf0c24a,sign:{bg:'#c8791a',fg:'#fff8d0',fg2:'#fff',lines:['芒果冰','망고 빙수'],border:'#fff8d0',neon:1}},
  squid:{awn:0x6f9ccf,sign:{bg:'#24405e',fg:'#ffd9a0',fg2:'#fff',lines:['烤魷魚','오징어 구이'],border:'#ffd9a0',neon:1}},
  pancake:{awn:0x6fae8a,sign:{bg:'#3b5a2a',fg:'#fff0a8',fg2:'#fff',lines:['蔥油餅','파전 · 총유빙'],border:'#fff0a8',neon:1}}
};
var NM_STEAM=[];
var STALLN={xlb:'소룡포',chicken:'대왕 닭튀김',tea:'버블티',tofu:'취두부',oyster:'굴전',crispy:'소금 닭튀김',tanghulu:'탕후루',mango:'망고 빙수',squid:'오징어 구이',pancake:'파전'};
function stall(B,cx,cz,s,kind,id,nm){ XOID=LM_BY[id]?id:null; var _n=NM_STEAM.length; try{ stall0(B,cx,cz,s,kind,id,nm); }finally{ var _o=xo(cx,cz); for(var q=_n;q<NM_STEAM.length;q++){ var _sp=XF(_o,NM_STEAM[q][0],NM_STEAM[q][2]); NM_STEAM[q][0]=_sp[0]; NM_STEAM[q][2]=_sp[1]; } XOID=null; } }
function stall0(B,cx,cz,s,kind,id,nm){
  var S=B.s, G=B.g, st=STALL[kind], ay=(s>0?PI/2:-PI/2);
  // 뒷판/옆판
  S.box(cx-s*1.0,-0.05,cz,0.12,2.45,2.8,0x7a5a3e); S.box(cx-s*0.1,-0.05,cz-1.4,2.0,2.3,0.08,0x8a6a44); S.box(cx-s*0.1,-0.05,cz+1.4,2.0,2.3,0.08,0x8a6a44);
  // 카운터
  S.box(cx+s*0.6,-0.05,cz,0.75,1.0,2.6,0xb98d5c); S.box(cx+s*0.6,0.95,cz,0.9,0.07,2.7,0xf3e7d6);
  // 천막(줄무늬)
  for(var i=0;i<3;i++) S.box(cx+s*0.3,2.2-0.0,cz+(i-1)*0.9,2.5,0.07,0.9,(i%2)?0xf6efe0:st.awn,0,0,-s*0.14);
  // 기둥 + 배너폴
  S.box(cx+s*1.5,-0.05,cz-1.25,0.08,2.2,0.08,0x8a3a30); S.box(cx+s*1.5,-0.05,cz+1.25,0.08,2.2,0.08,0x8a3a30);
  S.box(cx+s*1.5,-0.05,cz,0.07,3.4,0.07,0x8a3a30);
  // 간판(앞)
  B.sign(st.sign,cx+s*1.46,1.74,cz,2.3,0.5,ay,170);
  // 세로 배너(±z 양면)
  var vs={bg:st.sign.bg,fg:st.sign.fg,vertical:true,lines:[st.sign.lines[0]],border:st.sign.border,neon:1};
  B.sign(vs,cx+s*1.5,2.95,cz-0.06,0.5,1.35,PI,170); B.sign(vs,cx+s*1.5,2.95,cz+0.06,0.5,1.35,0,170);
  // 랜턴
  for(var q=-1;q<=1;q+=2){ var lz=cz+q*1.0, lx=cx+s*1.45; S.cyl(lx,1.74,lz,0.05,0.05,0.04,0xf0c24a,6); G.sph(lx,1.55,lz,0.17,0.2,0.17,0xe0463a); S.cyl(lx,1.33,lz,0.04,0.04,0.04,0xf0c24a,6); }
  // 상품
  var gx=cx+s*0.62;
  if(kind==='xlb'){ for(i=0;i<3;i++) S.cyl(gx,1.02+i*0.12,cz-0.5,0.26,0.26,0.12,0xd8b98a,10); for(i=0;i<2;i++) S.cyl(gx,1.02+i*0.12,cz+0.4,0.26,0.26,0.12,0xd8b98a,10);
    for(i=0;i<3;i++) S.cyl(cx+s*0.1,2.4+i*0.18,cz,0.4,0.4,0.18,0xd8b98a,12); NM_STEAM.push([gx,1.5,cz-0.5],[gx,1.5,cz+0.4]); }
  else if(kind==='chicken'){ for(i=0;i<3;i++) S.box(gx+s*0.05,1.02+i*0.06,cz-0.6+i*0.55,0.5,0.05,0.5,0xe0a850,0,0,s*0.0);
    S.box(cx+s*0.2,2.45,cz,0.18,1.0,1.0,0xe5b05a,0,0,0.25); S.sph(cx+s*0.2,2.95,cz,0.09,0.4,0.5,0xf0c070); }
  else if(kind==='tea'){ for(i=0;i<5;i++){ S.cyl(gx+s*0.05,1.02,cz-0.9+i*0.4,0.08,0.065,0.26,0xe8cba0,8); S.cyl(gx+s*0.05,1.26,cz-0.9+i*0.4,0.012,0.012,0.18,0xd9604a,4); }
    S.cyl(cx+s*0.2,2.4,cz,0.38,0.3,0.8,0xf3e7d6,12); S.cyl(cx+s*0.2,3.2,cz,0.02,0.02,0.4,0xd9604a,4); S.sph(cx+s*0.2,2.6,cz,0.26,0.1,0.26,0x6a4a38); }
  else if(kind==='tofu'){ S.cyl(gx,1.02,cz-0.3,0.34,0.3,0.26,0x6a6560,12); for(i=0;i<4;i++) S.box(gx+(i%2)*0.1,1.28,cz-0.4+i*0.1,0.12,0.1,0.12,0xd9a24a,i*0.4); S.sph(gx,1.15,cz+0.55,0.3,0.22,0.3,0x9bc56a); S.cyl(gx,1.02,cz+0.55,0.3,0.3,0.1,0xf3e7d6,10); NM_STEAM.push([gx,1.5,cz-0.3]); }
  else if(kind==='oyster'){ S.cyl(gx,1.02,cz,0.5,0.5,0.07,0x6a6560,14); for(i=0;i<3;i++){ S.disc(gx,cz-0.28+i*0.28,0.17,1.1,0xe8c878,10); S.disc(gx,cz-0.28+i*0.28,0.07,1.11,0xd9604a,8); } NM_STEAM.push([gx,1.5,cz]); }
  else if(kind==='crispy'){ S.cyl(gx,1.02,cz-0.35,0.3,0.24,0.22,0xf3e7d6,12); for(i=0;i<8;i++) S.sph(gx+hash2(i,cz)*0.2-0.1,1.28,cz-0.35+hash2(cz,i)*0.2-0.1,0.07,0.06,0.07,0xd9a24a); S.box(gx,1.02,cz+0.55,0.3,0.34,0.22,0xe8d4a8); S.sph(gx,1.45,cz+0.55,0.1,0.1,0.1,0x9bc56a); }
  else if(kind==='tanghulu'){ for(i=0;i<6;i++){ S.box(gx,1.02,cz-1.0+i*0.38,0.02,0.95,0.02,0xd8b98a,0,0.15); for(var jj=0;jj<4;jj++) G.sph(gx,1.5+jj*0.13,cz-1.0+i*0.38+jj*0.012,0.07,0.07,0.07,0xe0463a); } }
  else if(kind==='mango'){ for(i=0;i<4;i++){ S.cyl(gx,1.02,cz-0.9+i*0.55,0.2,0.14,0.18,0xf3e7d6,10); S.sph(gx,1.22,cz-0.9+i*0.55,0.2,0.16,0.2,0xf5d066); S.sph(gx,1.34,cz-0.9+i*0.55,0.12,0.1,0.12,0xf5e6a8); } }
  else if(kind==='squid'){ S.box(gx,1.02,cz,0.5,0.14,1.6,0x6a6560); for(i=0;i<5;i++) S.box(gx,1.18,cz-0.7+i*0.35,0.12,0.06,0.28,0xe8a870); G.sph(gx,1.12,cz,0.4,0.04,1.4,0xe0463a); }
  else if(kind==='pancake'){ S.cyl(gx,1.02,cz-0.4,0.4,0.4,0.06,0x6a6560,14); S.cyl(gx,1.07,cz-0.4,0.26,0.26,0.04,0xe8c070,12); S.cyl(gx,1.02,cz+0.6,0.2,0.2,0.1,0xf3e7d6,10); S.cyl(gx,1.12,cz+0.6,0.17,0.17,0.04,0xe8c070,10); }
  // 뒤쪽 소품
  S.box(cx-s*1.3,-0.05,cz-0.7,0.5,0.6,0.5,0xc8a878); S.cyl(cx-s*1.3,-0.05,cz+0.8,0.2,0.2,0.7,0xb8bcc4,8);
  // 주방 입장: 골목(x 16.2..21.8) 쪽 앞마당에 문 — 충돌은 뒷판~카운터까지만
  LC.box(cx,cz,1.1,1.5);
  var dxs=cx+s*1.9; doorMark(B,id,id,dxs,cz,st.awn,1.5); regB(id,(({nmstall1:'원조 소룡포',nmstall2:'왕 닭튀김',nmstall3:'흑당 버블티',nmstall4:'골목 취두부',nmstall5:'바다굴전',nmstall6:'소금 닭튀김',nmstall7:'딸기 탕후루',nmstall8:'망고 빙수',nmstall9:'진주 밀크티',nmstall10:'왕할머니 만두',nmstall11:'바삭 소금닭',nmstall12:'숯불 취두부',nmstall13:'지파이 전문',nmstall14:'오징어 구이',nmstall15:'육즙가득 소룡포',nmstall16:'타로 밀크티',nmstall17:'철판 굴전',nmstall18:'대만식 파전',nmstall19:'매콤 닭튀김',nmstall20:'마라 취두부'})[id]||nm)+' 노점',cx,cz,1.1,1.5,dxs,cz,'landmark');
}
function buildMarket(){
  /* 야시장: 노점 20채는 각자 신시가지 필지로 옮겨 가고(stall), 홀(nightmarket)·먹거리 2호관(nm_hall)도 각자 필지로 간다.
   * 패방(牌坊)·현수막·좌석·오토바이·가로등은 홀에 딸린 부속물이라 홀의 좌표계(XOID)로 그려 홀과 함께 움직이고 함께 돈다
   * — 옛 골목 자리(x16~22, z88~128)에 허공 현수막·아치만 남지 않도록 한다. 정면은 로컬 -z. */
  var B=new Batch('nm',19,108,28,2048,1024), S=B.s, G=B.g, cx=19;
  var RED=0xc8433a, GREEN=0x4fa58a, GOLD=0xf0c24a;
  // ─ 노점 ─
  var WK=['xlb','chicken','tea','tofu','oyster','crispy','tanghulu','mango','tea','xlb'], EK=['crispy','tofu','chicken','squid','xlb','tea','oyster','pancake','chicken','tofu'];
  var z0=91.6, pitch=3.0, i;
  for(i=0;i<10;i++) stall(B,15.1,z0+pitch*i,1,WK[i],'nmstall'+(i+1),STALLN[WK[i]]);
  for(i=0;i<10;i++) stall(B,22.9,z0+pitch*i,-1,EK[i],'nmstall'+(i+11),STALLN[EK[i]]);
  // ─ 홀(입장: nightmarket) + 부속물: 홀 좌표계 ─
  var hz=127.5, hw=5.0, hd=3.5, hf=hz-hd;            // hf: 홀 정면 벽 z
  XOID='nightmarket';
  try{
  // 패방: 홀 문 앞 4m(문 앞 길 폭 4.8 바깥에 기둥), 폭은 홀과 같다
  var gz=hf-4.3;
  [-5.0,-2.9,2.9,5.0].forEach(function(dx,i){ var h=(Math.abs(dx)>4?3.9:4.6);
    S.box(cx+dx,-0.05,gz,0.7,0.5,0.7,0xcfc6b6); S.cyl(cx+dx,0.4,gz,0.24,0.22,h,RED,10); S.cyl(cx+dx,0.4,gz,0.3,0.3,0.12,GOLD,10); LC.circle(cx+dx,gz,0.34); });
  S.box(cx,3.2,gz,5.8,0.4,0.4,RED); S.box(cx,3.62,gz,5.8,0.12,0.46,GOLD); S.box(cx-3.95,2.8,gz,2.1,0.3,0.34,RED); S.box(cx+3.95,2.8,gz,2.1,0.3,0.34,RED);
  S.box(cx,4.6,gz,6.2,0.3,0.7,RED);
  S.gable(cx,4.9,gz,7.6,1.0,2.0,GREEN,0); S.gable(cx-3.95,3.9,gz,3.2,0.7,1.5,GREEN,0); S.gable(cx+3.95,3.9,gz,3.2,0.7,1.5,GREEN,0);
  S.box(cx,5.9,gz,7.7,0.12,0.3,GOLD); S.sph(cx,6.1,gz,0.22,0.22,0.22,GOLD); S.cone(cx-3.9,5.0,gz,0.12,0.5,GOLD,0,0.5); S.cone(cx+3.9,5.0,gz,0.12,0.5,GOLD,0,-0.5);
  B.sign({bg:'#9a2c24',fg:'#ffd36a',fg2:'#fff',lines:['士林夜市','SHILIN NIGHT MARKET · 스린야시장'],rel:0.34,border:'#ffd36a',neon:1},cx,3.88,gz-0.25,3.8,0.62,PI,200);
  B.sign({bg:'#9a2c24',fg:'#ffd36a',fg2:'#fff',lines:['夜市','야시장'],rel:0.4,border:'#ffd36a',neon:1},cx,3.88,gz+0.25,3.8,0.62,0,200);
  B.sign({bg:'#9a2c24',fg:'#ffd36a',lines:['不夜城'],border:'#ffd36a',neon:1},cx,5.5,gz-1.2,2.2,0.7,PI,200); [-0.9,0.9].forEach(function(dx){ S.box(cx+dx,5.0,gz-1.0,0.07,0.6,0.07,GOLD); });   /* 지붕(깊이 2.0) 앞으로 빼내 가려지지 않게, 기와 앞 처마에 금 기둥 2개로 받친다 */
  [-4,4].forEach(function(dx){ G.sph(cx+dx,2.45,gz-0.1,0.24,0.28,0.24,0xe0463a); S.cyl(cx+dx,2.75,gz-0.1,0.05,0.05,0.5,GOLD,5); });
  // 현수막 2장: 패방 보 아래에 매달아 앞(-z, 오는 사람 쪽)·뒤(+z, 홀 쪽)에서 읽힌다
  [-2.0,2.0].forEach(function(dx){ S.box(cx+dx,2.9,gz-0.5,0.04,0.32,0.04,0x5a5048); S.box(cx+dx,2.9,gz+0.5,0.04,0.32,0.04,0x5a5048); });
  B.sign({bg:'#7a1e1e',fg:'#ffd36a',fg2:'#fff',lines:['士林夜市 · 熱炒 小吃 24H','샤오츠 먹자골목 · 夜市'],rel:0.7,border:'#ffd36a',neon:1},cx,2.55,gz-0.5,4.4,0.7,PI,160);
  B.sign({bg:'#7a1e1e',fg:'#ffd36a',fg2:'#fff',lines:['宵夜 · 不夜天','배고프면 줄 서세요'],rel:0.7,border:'#ffd36a',neon:1},cx,2.55,gz+0.5,4.4,0.7,0,160);
  // 줄 전구: 패방 기둥 사이
  for(var b=0;b<=8;b++){ var t=b/8, xx=cx-2.9+t*5.8, yy=3.15-0.45*4*t*(1-t); G.sph(xx,yy,gz-0.3,0.065,0.065,0.065,(b%2)?0xffe08a:0xffb86a); }
  // 좌석 구역: 홀 양옆 (탁자 6 + 의자)
  [[-8.6,-1.2],[-8.6,2.2],[-11.6,0.5],[8.6,-1.2],[8.6,2.2],[11.6,0.5]].forEach(function(q,k){ var x=cx+q[0], z=hz+q[1];
    S.cyl(x,-0.02,z,0.05,0.05,0.7,0x9aa0a8,6); S.cyl(x,0.7,z,0.45,0.45,0.05,k%2?0xf3e7d6:0xd9604a,14);
    for(var qq=0;qq<3;qq++){ var an=qq*2.1+k; S.cyl(x+Math.cos(an)*0.7,-0.02,z+Math.sin(an)*0.7,0.19,0.17,0.38,0xe0604e,8); }
    LC.circle(x,z,0.55); });
  // 오토바이 주차: 홀 뒤편
  for(i=0;i<4;i++){ var sx=cx-3.3+i*2.2, sz=hz+hd+2.2, cc=[0xf0a8a0,0x9ec1e8,0xf0d86a,0x9bc56a][i];
    S.box(sx,0.25,sz,0.5,0.32,1.5,cc,0); S.box(sx,0.55,sz+0.2,0.34,0.14,0.7,0x5a5048); S.box(sx,0.9,sz-0.5,0.09,0.5,0.09,0x9aa0a8); S.box(sx,1.25,sz-0.55,0.55,0.07,0.1,0x5a5048);
    S.cyl(sx,0.2,sz+0.55,0.2,0.2,0.16,0x4a4a52,8,0,PI/2); S.cyl(sx,0.2,sz-0.55,0.2,0.2,0.16,0x4a4a52,8,0,PI/2); G.sph(sx,0.78,sz-0.62,0.07,0.07,0.07,0xfff0c0);
    LC.box(sx,sz,0.35,0.85); }
  // 쓰레기통/상자
  [[-hw-0.8,hf-0.9],[hw+0.8,hf-0.9]].forEach(function(p){ S.cyl(p[0]+cx,-0.02,p[1],0.3,0.26,0.7,0x6f9ccf,8); LC.circle(p[0]+cx,p[1],0.3); });
  [[hw+1.4,hz+2.5],[-hw-1.4,hz+2.5]].forEach(function(p){ S.box(p[0]+cx,-0.02,p[1],0.7,0.5,0.6,0xc8a878); S.box(p[0]+cx+0.05,0.46,p[1],0.5,0.4,0.5,0xd8b98a); LC.box(p[0]+cx,p[1],0.38,0.33); });
  // 홀 건물
  S.box(cx,-0.3,hz,hw*2,3.7,hd*2,0xf3e7d6); S.box(cx,-0.3,hf-0.05,hw*2+0.2,0.95,0.15,0xc8433a);
  S.box(cx,3.15,hf-0.1,hw*2+0.6,0.3,0.4,RED);
  S.gable(cx,3.4,hz,hw*2+1.0,1.9,hd*2+1.2,GREEN,0); S.box(cx,5.2,hz,hw*2+1.2,0.14,0.34,GOLD);
  S.cone(cx-hw-0.5,3.4,hf-0.6,0.12,0.5,GOLD,0,0.6); S.cone(cx+hw+0.5,3.4,hf-0.6,0.12,0.5,GOLD,0,-0.6);
  B.sign({bg:'#1f1830',fg:'#ff9ab8',fg2:'#9dffe0',lines:['夜市 NIGHT MARKET','야시장 · 먹거리 홀'],rel:0.5,border:'#ff9ab8',neon:1},cx,4.15,hf-0.32,6.6,1.0,PI,160);
  [-3.9,-2.7,2.7,3.9].forEach(function(dx){ G.box(cx+dx,0.9,hf-0.06,0.9,1.2,0.1,0xffd89a); S.box(cx+dx,0.85,hf-0.1,1.05,0.06,0.1,RED); S.box(cx+dx,2.15,hf-0.1,1.05,0.06,0.1,RED); });
  S.box(cx,-0.05,hf-0.08,2.0,2.5,0.12,0x6a3a2a); G.box(cx,0.15,hf-0.16,1.7,2.1,0.06,0xffd89a); S.box(cx,1.1,hf-0.2,0.06,2.2,0.06,0x6a3a2a);
  [-1.5,1.5].forEach(function(dx){ G.sph(cx+dx,2.35,hf-0.45,0.32,0.38,0.32,0xe0463a); S.cyl(cx+dx,2.78,hf-0.45,0.06,0.06,0.5,GOLD,5); });
  S.box(cx,0.02,hf-0.5,3.6,0.07,1.0,0x7a3a2a); doorMark(B,'nightmarket','nightmarket',cx,hf-0.55,0xc8433a,2.6);
  LC.box(cx,hz,hw-0.1,hd-0.1);
  regB('nightmarket','스린야시장 (士林夜市)',cx,hz,hw,hd,cx,hf-0.55,'nightmarket');
  // 홀 입구 램프(패방 양옆)
  [-6.6,6.6].forEach(function(dx){ lamp(B,cx+dx,hf-2.5,3.2); });
  }finally{ XOID=null; }
  // ─ 야시장 먹거리 2호관 (nm_hall): 2층 간식 홀 — 자기 좌표계(XOID) ─
  XOID='nm_hall';
  try{
  var mx=9.6, mz=91.7, mhw=2.7, mhd=1.6, mf=mz-mhd;
  S.box(mx,-0.3,mz,mhw*2,6.0,mhd*2,0xf3e7d6); S.box(mx,-0.3,mf-0.05,mhw*2+0.2,0.9,0.15,RED); S.box(mx,2.55,mf-0.1,mhw*2+0.5,0.25,0.4,RED); S.box(mx,5.6,mf-0.1,mhw*2+0.6,0.28,0.4,RED);
  S.gable(mx,5.7,mz,mhw*2+0.9,1.6,mhd*2+1.0,GREEN,0); S.box(mx,7.2,mz,mhw*2+1.0,0.12,0.3,GOLD);
  S.cone(mx-mhw-0.45,5.7,mf-0.5,0.12,0.5,GOLD,0,0.6); S.cone(mx+mhw+0.45,5.7,mf-0.5,0.12,0.5,GOLD,0,-0.6);
  [-1.8,1.8].forEach(function(dx){ G.box(mx+dx,0.7,mf-0.06,1.0,1.1,0.1,0xffd89a); S.box(mx+dx,0.65,mf-0.1,1.15,0.06,0.1,RED); });
  [-1.8,0,1.8].forEach(function(dx){ G.box(mx+dx,3.1,mf-0.06,1.0,1.3,0.1,0xffd89a); S.box(mx+dx,3.05,mf-0.1,1.15,0.06,0.1,RED); S.box(mx+dx,4.45,mf-0.1,1.15,0.06,0.1,RED); });
  S.box(mx,-0.05,mf-0.08,1.2,2.2,0.12,0x6a3a2a); G.box(mx,0.1,mf-0.15,0.95,1.9,0.06,0xffd89a); S.box(mx,1.05,mf-0.19,0.05,2.0,0.06,0x6a3a2a);
  [-1.2,1.2].forEach(function(dx){ G.sph(mx+dx,2.2,mf-0.4,0.26,0.3,0.26,0xe0463a); S.cyl(mx+dx,2.5,mf-0.4,0.05,0.05,0.4,GOLD,5); });
  B.sign({bg:'#1f1830',fg:'#ff9ab8',fg2:'#9dffe0',lines:['야시장 먹거리 2호관','분식 · 꼬치 · 간식'],rel:0.5,border:'#ff9ab8',neon:1},mx,4.0,mf-0.3,4.6,0.8,PI,160);
  doorMark(B,'nm_hall','nm_hall',mx,mf-0.6,0xc8433a,2.2);
  LC.box(mx,mz,mhw-0.1,mhd-0.1); regB('nm_hall','야시장 먹거리 2호관',mx,mz,mhw,mhd,mx,mf-0.6,'landmark');
  }finally{ XOID=null; }
  B.finish();
}

/* ═════════════ 2. 성균관대역 (1호선) ═════════════ */
function buildSkkuStation(){
  var B=new Batch('ss',-19,94,22), S=B.s, G=B.g, cx=-19, cz=94, BLUE=0x2b64b4;
  S.box(cx,-0.3,cz,20,3.8,9,0xe4ded0); S.box(cx,-0.3,cz-4.55,20.2,0.9,0.2,0xbfb8a8);
  [-9.0,-6.2,-3.9,3.9,6.2,9.0].forEach(function(dx){ B.w.box(cx+dx,1.2,cz-4.55,1.7,1.3,0.1,0x9fc0d8); S.box(cx+dx,1.12,cz-4.58,1.9,0.08,0.1,0xf3ede2); S.box(cx+dx,2.5,cz-4.58,1.9,0.08,0.1,0xf3ede2); });
  B.w.box(cx,0.1,cz-4.56,3.2,2.6,0.12,0x8fb4d0); S.box(cx,0.1,cz-4.6,0.08,2.6,0.08,BLUE); S.box(cx-1.6,0.1,cz-4.6,0.1,2.7,0.1,BLUE); S.box(cx+1.6,0.1,cz-4.6,0.1,2.7,0.1,BLUE);
  S.box(cx,2.85,cz-5.2,5.4,0.14,1.5,BLUE); S.box(cx-2.5,-0.05,cz-5.8,0.1,2.9,0.1,0xaab0ba); S.box(cx+2.5,-0.05,cz-5.8,0.1,2.9,0.1,0xaab0ba);
  // 승강장 데크
  S.box(cx,3.5,cz,21.4,0.72,9.8,0xd2cdc0); S.box(cx,3.5,cz-4.95,21.4,0.6,0.14,BLUE);
  B.sign({bg:'#2b64b4',fg:'#fff',fg2:'#dbe9ff',lines:['성균관대  Sungkyunkwan Univ.'],border:'#fff'},cx,3.8,cz-5.07,8.4,0.5,PI,110);
  S.box(cx,4.2,cz-3.6,21.2,0.03,0.22,0xf0d060);
  // 열차 3량
  [-25.8,-18.8,-11.8].forEach(function(x,i){
    S.box(x,4.22,96.4,6.7,2.4,2.7,0xdfe3e8); S.box(x,4.78,95.04,6.72,0.22,0.06,BLUE); S.box(x,4.22,95.04,6.72,0.4,0.06,0x8a929e);
    S.box(x,6.6,96.4,6.5,0.12,2.3,0xc7ccd4); S.box(x-1.5,6.7,96.4,1.3,0.28,1.0,0xaab0ba); S.box(x+1.7,6.7,96.4,1.3,0.28,1.0,0xaab0ba);
    for(var k=0;k<2;k++){ var dx=(k?2.0:-2.0);
      S.box(x+dx,4.45,95.02,1.35,1.95,0.07,0xc9d0d8); B.w.box(x+dx-0.3,5.35,94.98,0.45,0.9,0.05,0x6a86a8); B.w.box(x+dx+0.3,5.35,94.98,0.45,0.9,0.05,0x6a86a8); S.box(x+dx,4.45,94.99,0.04,1.95,0.04,0x8a929e); }
    for(k=0;k<2;k++) B.w.box(x+(k?0.0:0.0)+(k?-0.2:0.2)-0.0,5.45,94.98,0.9,0.7,0.05,0x6a86a8);
    S.box(x+3.38,4.5,96.4,0.06,2.0,2.2,0x8a929e);
  });
  // 승강장 지붕
  S.box(cx,6.95,cz-1.9,21.2,0.14,5.6,0xf0f2f5); S.box(cx,6.95,cz-4.7,21.2,0.2,0.18,BLUE);
  for(var k=0;k<5;k++){ S.cyl(-28.6+k*4.9,4.2,90.4,0.1,0.1,2.75,0xaab0ba,6); }
  [-26,-19,-12].forEach(function(x){ B.sign({bg:'#2b64b4',fg:'#fff',fg2:'#cfe2ff',lines:['성균관대','Sungkyunkwan Univ.'],rel:0.5,border:'#fff'},x,6.3,90.2,2.5,0.6,PI,140); S.box(x,6.55,90.2,0.05,0.4,0.05,0x8a929e); });
  // 계단(동쪽, 고체)
  for(k=0;k<9;k++){ var hh=0.35+0.45*(k+1); S.box(-7.6,-0.3,89.6+0.485+0.97*k,2.6,hh,0.97,(k%2)?0xd6cfc1:0xccc5b6); }
  S.box(-8.95,-0.3,94,0.12,4.6,9.2,0xbfb8a8); S.box(-6.3,-0.3,94,0.12,4.6,9.2,0xbfb8a8);
  LC.box(-7.6,94,1.35,4.5);
  // 입구 간판 기둥
  [[-25.4,86.8],[-12.6,86.8]].forEach(function(p){
    S.box(p[0],-0.05,p[1],1.5,3.9,0.3,0xf0f2f5); S.box(p[0],-0.05,p[1],1.6,0.2,0.4,0x9aa0a8);
    B.sign({bg:'#2b64b4',fg:'#fff',lines:['1'],round:0.5,border:'#fff'},p[0],3.15,p[1]-0.17,0.9,0.9,PI,140);
    B.sign({bg:'#2b64b4',fg:'#fff',fg2:'#cfe2ff',lines:['성균관대역','Sungkyunkwan Univ.'],rel:0.45,border:'#fff'},p[0],2.15,p[1]-0.17,1.3,0.9,PI,140);
    B.sign({bg:'#f3e7d6',fg:'#2b64b4',fg2:'#d9604a',lines:['수도권 1호선','Line 1 · 수원 방면'],rel:0.5},p[0],1.05,p[1]-0.17,1.3,0.7,PI,140);
    LC.box(p[0],p[1],0.7,0.2); });
  // 1호선 열차 승차: 동쪽 승강장 계단 아래
  B.sign({bg:'#2b64b4',fg:'#fff',fg2:'#cfe2ff',lines:['승강장 ▲','1호선 열차 승차'],rel:0.5,border:'#fff'},-7.6,0.55,89.55,2.3,0.55,PI,140);
  doorMark(B,'skkutrain','skkutrain',-7.6,88.3,BLUE,2.0); regB('skkutrain','성균관대역 1호선 승강장',-7.6,94,1.35,4.5,-7.6,88.3,'station');
  doorMark(B,'skkustation','skkustation',cx,88.95,BLUE,2.6);
  LC.box(cx,cz,9.9,4.4); regB('skkustation','성균관대역 (1호선)',cx,cz,10,4.5,cx,88.95,'station');
  // 앞뜰 나무/벤치/자전거
  tree(B,-31.2,86.4,'ginkgo',1.0); tree(B,-8.8,86.2,'ginkgo',1.0); tree(B,-31.6,95,'ginkgo',0.9);
  bench(B,-22.4,85.6,0); bench(B,-15.6,85.6,0);
  for(k=0;k<5;k++){ S.box(-29.6+k*0.5,-0.02,85.0,0.03,0.5,0.5,0x9aa0a8); } S.box(-28.6,0.4,85.0,2.4,0.04,0.04,0x9aa0a8); LC.box(-28.5,85,1.3,0.3);
  B.finish();
}

/* ═════════════ 3. 성균관대학교 ═════════════ */
function clockFace(B,x,y,z,a,r){
  B.sign({bg:'#f3ede0',fg:'#2a3a30',lines:['XII'],round:0.5,border:'#2a7a5c',clock:1},x,y,z,r,r,a,150);
}
function buildSkku(){
  var B=new Batch('sk',-21,120,26), S=B.s, G=B.g, GR=0x2a7a5c, STONE=0xd9d1c1, BRICK=0xc08470;
  // 정문
  [-23.4,-18.6].forEach(function(x){ S.box(x,-0.3,105,1.0,4.0,1.0,STONE); S.box(x,3.7,105,1.25,0.25,1.25,GR); S.box(x,-0.3,105,1.25,0.5,1.25,0xbfb7a6); S.sph(x,4.15,105,0.2,0.2,0.2,0xf0c24a); LC.box(x,105,0.5,0.5); });
  S.box(-21,3.1,105,4.8,1.15,0.28,0x23634b); S.box(-21,4.25,105,5.1,0.12,0.4,0xf0c24a); S.box(-21,2.95,105,5.1,0.12,0.4,0xf0c24a);
  B.sign({bg:'#23634b',fg:'#fff',fg2:'#ffe08a',lines:['SUNGKYUNKWAN UNIVERSITY','성균관대학교'],rel:0.75},-21,3.68,104.84,4.6,0.9,PI,170);
  B.sign({bg:'#23634b',fg:'#fff',fg2:'#ffe08a',lines:['SUNGKYUNKWAN UNIVERSITY','성균관대학교'],rel:0.75},-21,3.68,105.16,4.6,0.9,0,170);
  // 울타리(정문 양옆)
  [[-34,-24.0],[-18.0,-6.0]].forEach(function(r){ var L=r[1]-r[0], c=(r[0]+r[1])/2; S.box(c,-0.05,104.9,L,0.8,0.22,0xd9d1c1); S.box(c,0.75,104.9,L,0.08,0.3,GR);
    for(var x=r[0];x<=r[1]+0.1;x+=3) S.box(x,-0.05,104.9,0.3,1.05,0.3,0xcfc6b6); LC.fence(r[0],104.9,r[1],104.9,0.14); });
  // 은행나무 가로수 + 학교 배너
  for(var i=0;i<6;i++){ var z=109+i*4.4; tree(B,-24.6,z,'ginkgo',1.05); tree(B,-17.4,z,'ginkgo',1.05);
    if(i%2===0){ S.box(-24.0,-0.05,z+2.2,0.06,2.8,0.06,0x9aa0a8); B.sign({bg:'#2a7a5c',fg:'#fff',fg2:'#ffe08a',lines:['SKKU','성균관대'],rel:0.5,border:'#ffe08a'},-24.0,1.7,z+2.2-0.04,0.7,1.2,PI,150); } }
  // 흩어진 은행잎 카펫
  for(i=0;i<14;i++) S.disc(-21+(hash2(i,1)-0.5)*3.6,107+hash2(i,2)*20,0.5+hash2(i,3)*0.5,0.052,0xf2d36b,8);
  // 600주년기념관 (skku)
  var lx=-12.5,lz=117,lhw=3.9,lhd=4;
  S.box(lx,-0.3,lz,lhw*2,6.3,lhd*2,BRICK); S.box(lx,5.55,lz,lhw*2+0.3,0.55,lhd*2+0.3,GR); S.box(lx,-0.3,lz-lhd-0.08,lhw*2+0.2,0.7,0.2,0xbfb7a6);
  for(i=0;i<7;i++) S.box(lx-3.3+i*1.1,0.2,lz-lhd-0.1,0.28,5.2,0.2,0xe6dcc8);
  for(var r=0;r<2;r++) for(i=0;i<3;i++) if(i!==1||r===1) B.w.box(lx-2.2+i*2.2,1.6+r*2.1,lz-lhd-0.06,1.3,1.4,0.1,0x9fc0d8);
  B.w.box(lx,0.1,lz-lhd-0.1,2.0,2.4,0.1,0x8fb4d0); S.box(lx,2.6,lz-lhd-0.5,3.0,0.14,1.1,GR);
  B.sign({bg:'#23634b',fg:'#fff',fg2:'#ffe08a',lines:['600주년기념관','SKKU 600TH ANNIVERSARY HALL'],rel:0.45},lx,5.85,lz-lhd-0.2,6.4,0.7,PI,150);
  S.box(lx,0.02,lz-lhd-0.55,3.2,0.07,1.0,0x8a7a68); doorMark(B,'skku','skku',lx,lz-lhd-0.55,GR,2.4);
  LC.box(lx,lz,lhw-0.1,lhd-0.1); regB('skku','성균관대 600주년기념관',lx,lz,lhw,lhd,lx,lz-lhd-0.55,'campus');
  // 학생회관(장식)
  var sx=-29.5,sz=118;
  S.box(sx,-0.3,sz,7.8,5.3,8,BRICK); S.box(sx,4.55,sz,8.1,0.5,8.3,0xe6dcc8);
  for(r=0;r<2;r++) for(i=0;i<4;i++) B.w.box(sx-2.8+i*1.9,0.9+r*2.0,sz-4.06,1.2,1.2,0.1,0x9fc0d8);
  S.box(sx,0.02,sz-4.2,1.8,2.2,0.15,0x6a5a48);
  B.sign({bg:'#23634b',fg:'#fff',fg2:'#ffe08a',lines:['학생회관','STUDENT UNION'],rel:0.5},sx,3.8,sz-4.2,3.8,0.8,PI,150);
  B.sign({bg:'#f3e7d6',fg:'#2a7a5c',fg2:'#d9604a',lines:['학식 · 카페 · 동아리방'],rel:1},sx,2.55,sz-4.2,2.6,0.4,PI,150);
  doorMark(B,'studentunion','studentunion',sx,sz-4.6,GR,2.2);
  LC.box(sx,sz,3.85,3.95); regB('studentunion','성균관대 학생회관',sx,sz,3.9,4,sx,sz-4.6,'landmark');
  // 본관(skkuhall) + 시계탑
  var hx=-21,hz=138,hw=6.5,hd=3.5;
  S.box(hx,-0.3,hz,hw*2,5.9,hd*2,0xe9e1cf); S.box(hx,-0.3,hz-hd-0.05,hw*2+0.2,0.8,0.15,0xcfc6b2);
  S.gable(hx-3.7,5.4,hz,5.2,1.3,hd*2+0.7,0x5a8a76,0); S.gable(hx+3.7,5.4,hz,5.2,1.3,hd*2+0.7,0x5a8a76,0);
  for(r=0;r<2;r++) for(i=0;i<6;i++){ var wx=hx+(i<3?-1:1)*(3.0+ (i%3)*1.5)*(i<3?1:1); }
  [-5.6,-4.2,-2.8,2.8,4.2,5.6].forEach(function(dx){ for(var rr=0;rr<2;rr++){ B.w.box(hx+dx,0.9+rr*2.1,hz-hd-0.06,0.7,1.35,0.1,0x9fc0d8); S.box(hx+dx,0.85+rr*2.1,hz-hd-0.1,0.85,0.07,0.1,0xcfc6b2); S.sph(hx+dx,2.25+rr*2.1,hz-hd-0.08,0.35,0.2,0.08,0x9fc0d8); } });
  // 포티코 + 기둥
  S.box(hx,-0.3,hz-hd-0.9,6.6,0.5,1.6,0xcfc6b2);
  [-3.0,-1.4,1.4,3.0].forEach(function(dx){ S.cyl(hx+dx,0.2,hz-hd-1.35,0.3,0.28,4.3,0xf3ece0,10); S.box(hx+dx,0.2,hz-hd-1.35,0.8,0.2,0.8,0xe0d8c8); S.box(hx+dx,4.4,hz-hd-1.35,0.8,0.2,0.8,0xe0d8c8); LC.circle(hx+dx,hz-hd-1.35,0.33); });
  S.box(hx,4.6,hz-hd-1.2,7.0,0.45,1.6,0xe9e1cf); S.gable(hx,5.05,hz-hd-1.2,7.2,1.3,1.7,0xe9e1cf,0);
  B.sign({bg:'#23634b',fg:'#fff',fg2:'#ffe08a',lines:['SKKU','성균관대학교 자연과학캠퍼스'],rel:0.35,border:'#ffe08a'},hx,5.55,hz-hd-2.06,2.8,0.8,PI,160);
  // 시계탑
  S.box(hx,5.0,hz-0.4,3.4,6.8,3.4,0xe9e1cf); S.box(hx,5.0,hz-0.4,3.7,0.3,3.7,0xcfc6b2); S.box(hx,11.6,hz-0.4,3.7,0.3,3.7,0xcfc6b2);
  S.box(hx,11.9,hz-0.4,2.8,1.6,2.8,0xf3ece0); [[-1,0],[1,0],[0,-1],[0,1]].forEach(function(d){ B.w.box(hx+d[0]*1.42,12.2,hz-0.4+d[1]*1.42,d[0]?0.1:0.8,1.0,d[0]?0.8:0.1,0x6a86a8); });
  S.pyr(hx,13.5,hz-0.4,3.2,2.8,3.2,0x4f8a72,0); S.sph(hx,16.4,hz-0.4,0.22,0.22,0.22,0xf0c24a); S.cyl(hx,16.5,hz-0.4,0.03,0.03,0.9,0xf0c24a,5);
  clockFace(B,hx,9.1,hz-0.4-1.74,PI,1.9); clockFace(B,hx,9.1,hz-0.4+1.74,0,1.9); clockFace(B,hx-1.74,9.1,hz-0.4,-PI/2,1.9); clockFace(B,hx+1.74,9.1,hz-0.4,PI/2,1.9);
  S.box(hx,6.3,hz-hd-0.2,0.3,0.1,0.1,0xe9e1cf);
  S.box(hx,0.02,hz-hd-1.7,3.2,0.07,1.0,0x8a7a68); doorMark(B,'skkuhall','skkuhall',hx,hz-hd-1.75,GR,2.6);
  LC.box(hx,hz,hw-0.1,hd-0.1); regB('skkuhall','성균관대 본관',hx,hz,hw,hd,hx,hz-hd-1.75,'campus');
  // 광장 기념비/깃대
  S.box(-21,-0.05,128.2,1.0,1.8,0.5,0x9a9a92); B.sign({bg:'#23634b',fg:'#fff',fg2:'#ffe08a',lines:['SKKU','1398 · 성균관대'],rel:0.5,border:'#ffe08a'},-21,1.15,127.93,0.9,0.9,PI,150); LC.box(-21,128.2,0.55,0.3);
  [-26.5,-15.5].forEach(function(x){ S.cyl(x,-0.05,131.5,0.07,0.06,4.4,0xb0b5bc,6); B.sign({bg:'#2a7a5c',fg:'#fff',lines:['SKKU'],border:'#ffe08a'},x-0.52,3.9,131.5,1.0,0.65,PI,120); LC.circle(x,131.5,0.1); });
  // 한옥 (명륜당 풍)
  var kx=-30.6,kz=129;
  S.box(kx,-0.05,kz,6.2,0.5,4.6,0xcfc7b8); S.box(kx,0.45,kz-2.4,6.6,0.1,0.3,0xbfb7a6);
  for(i=0;i<4;i++) S.cyl(kx-2.2+i*1.47,0.45,kz-1.6,0.13,0.12,2.3,0x9a4a3a,8);
  for(i=0;i<4;i++) S.cyl(kx-2.2+i*1.47,0.45,kz+1.6,0.13,0.12,2.3,0x9a4a3a,8);
  S.box(kx,0.45,kz+1.7,5.2,2.1,0.12,0xf0e6d0); S.box(kx,0.45,kz-1.5,4.4,2.1,0.1,0xeaddc2); S.box(kx,2.6,kz,5.6,0.2,3.8,0x6b4a3a);
  S.hip(kx,2.7,kz,8.4,2.0,6.4,0x5f656e,0); S.box(kx,4.65,kz,5.0,0.16,0.3,0x4a4f58);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){ S.cone(kx+c[0]*4.2,2.7,kz+c[1]*3.2,0.22,0.7,0x5f656e,c[1]*-0.5,c[0]*0.5); });
  B.sign({bg:'#2f2620',fg:'#f0d078',lines:['明倫堂'],border:'#f0d078',neon:0},kx,3.05,kz-3.25,2.4,0.7,PI,160);
  S.box(kx,-0.04,kz-3.1,1.8,0.12,1.4,0xcfc7b8); S.cyl(kx+3.8,-0.05,kz-3.6,0.2,0.2,0.6,0xb0aca0,8); S.cyl(kx+3.8,0.55,kz-3.6,0.3,0.1,0.25,0xb0aca0,8); S.sph(kx+3.8,0.95,kz-3.6,0.14,0.14,0.14,0xffe08a);
  B.g.disc(kx,kz-3.6,0.5,0.12,0xffe08a,16); LC.door({id:'hanok',room:'hanok',x:kx,z:kz-3.5,r:0.55});
  B.sign({bg:'#2f2620',fg:'#f0d078',fg2:'#fff',lines:['명륜당','MYEONGNYUNDANG'],rel:0.5,border:'#f0d078'},kx-1.9,1.3,kz-3.25,1.5,0.5,PI,150);
  LC.box(kx,kz,3.15,2.35); regB('hanok','명륜당 (한옥 강당)',kx,kz,3.15,2.35,kx,kz-3.5,'landmark');
  // 벤치/화단/나무
  bench(B,-27,110.5,0); bench(B,-27,114.5,0); bench(B,-16,126,PI); bench(B,-26,124,PI/2);
  tree(B,-32.2,108.4,'ginkgo',1.0); tree(B,-9.2,109.4,'ginkgo',1.0); tree(B,-9.6,128,'ginkgo',1.0); tree(B,-32.6,121,'ginkgo',0.95);
  planter(B,-14.5,126.3,2.2,0.9,[0xf0d86a,0xf4c6d2,0xf3e7d6]); planter(B,-27.6,126.3,2.2,0.9,[0xf0d86a,0xf4c6d2,0xf3e7d6]);
  B.finish();
}

/* ═════════════ 4. 동탄역 ═════════════ */
function buildDongtan(){
  var B=new Batch('dt',-6,152,34), S=B.s, G=B.g, cx=-6, cz=157, HW=14, HD=6, RW=15.6;
  // 지붕 웨이브 함수(로컬 u:-RW..RW, v:-HD-2.6..HD+0.6)
  function roofY(u,v){ return 7.4+1.15*Math.sin(u*0.42+0.4)+0.45*Math.sin(u*0.9+1.2)-0.045*(v+6)*(v+6)*0.12+0.0; }
  var FZ=-HD-2.6, BZ=HD+0.8, nu=32, nv=12;
  var topFn=function(a,b){ var u=-RW+a*2*RW, v=FZ+b*(BZ-FZ), y=roofY(u,v)+(b<0.14?-(0.14-b)*3.2*0.0:0); return [cx+u,y,cz+v]; };
  var botFn=function(a,b){ var p=topFn(a,b); return [p[0],p[1]-0.55,p[2]]; };
  S.grid(topFn,nu,nv,0xd5dce6,false,function(i,j){ return (Math.floor(i/3)%2)?0xc9d2de:0xdbe2eb; });
  S.grid(botFn,nu,nv,0xaab6c6,true);
  // 전면/측면 처마 띠
  for(var i=0;i<nu;i++){ var a0=i/nu,a1=(i+1)/nu, p0=topFn(a0,0),p1=topFn(a1,0);
    var q=[[p0[0],p0[1]-0.55,p0[2]],[p0[0],p0[1],p0[2]],[p1[0],p1[1],p1[2]],[p1[0],p1[1]-0.55,p1[2]]];
    quadV(S_bk(B,'solid'),[q[0],q[3],q[2],q[1]],[0,0,-1],(Math.floor(i/3)%2)?0x4a6ea8:0x5a7eb8);
    var r0=topFn(a0,1),r1=topFn(a1,1); quadV(S_bk(B,'solid'),[[r0[0],r0[1],r0[2]],[r1[0],r1[1],r1[2]],[r1[0],r1[1]-0.55,r1[2]],[r0[0],r0[1]-0.55,r0[2]]],[0,0,1],0xdde3ea); }
  // 유리 커튼월(파도 따라 높이 변화)
  for(i=0;i<Math.round(HW*2/1.75);i++){ var ux=-HW+0.875+i*1.75, top=roofY(ux,-HD)-0.55-0.02;
    B.w.box(cx+ux,0.6,cz-HD,1.7,top-0.6,0.1,0x8fb4d6); S.box(cx+ux-0.875,-0.1,cz-HD-0.06,0.12,top+0.1,0.14,0xeef0f3); }
  S.box(cx,-0.1,cz-HD-0.04,HW*2,0.7,0.2,0x9aa0a8);
  for(var yy=2.6;yy<6.2;yy+=1.9) S.box(cx,yy,cz-HD-0.06,HW*2,0.1,0.14,0xeef0f3);
  S.box(cx-HW,-0.1,cz,0.2,roofY(-HW,0)-0.5,HD*2,0xeef0f3); S.box(cx+HW,-0.1,cz,0.2,roofY(HW,0)-0.5,HD*2,0xeef0f3);
  B.w.box(cx-HW+0.06,0.7,cz,0.1,5.2,HD*2-0.4,0x8fb4d6); B.w.box(cx+HW-0.06,0.7,cz,0.1,5.2,HD*2-0.4,0x8fb4d6);
  S.box(cx,-0.1,cz+HD-0.1,HW*2,roofY(0,HD)-0.6,0.2,0xd7dee8);
  // 내부(유리 너머): 바닥 띠, 개찰구, 기둥, 천장 조명
  S.box(cx,0.02,cz,HW*2-0.4,0.06,HD*2-0.4,0xe8e2d4);
  for(i=-4;i<=4;i++){ S.box(cx+i*1.4,0.05,cz+1.2,0.5,0.9,1.2,0xb9c4d2); G.box(cx+i*1.4,0.95,cz+1.2,0.3,0.05,0.3,0x7fd8a8); }
  for(i=-3;i<=3;i+=2){ S.cyl(cx+i*3.8,0.05,cz-1.5,0.28,0.24,5.4,0xf3f4f6,10); S.box(cx+i*3.8,0.05,cz+3.8,0.26,5.4,0.26,0xf3f4f6); }
  for(i=-4;i<=4;i++){ G.box(cx+i*3.0,6.0,cz-2.5,1.4,0.08,0.4,0xfff0d0); }
  B.sign({bg:'#1b2c4a',fg:'#9dffd0',fg2:'#fff',lines:['출발 · 도착','DEPARTURES · ARRIVALS'],rel:0.5,neon:1,border:'#9dffd0'},cx+6,3.6,cz-HD+0.2,2.6,0.8,PI,120);
  // 열린 현관(중앙)
  B.w.box(cx,0.1,cz-HD-0.1,5.2,3.4,0.14,0x6f98bc); S.box(cx,0.05,cz-HD-0.14,0.1,3.4,0.1,0xeef0f3); S.box(cx-2.6,0.05,cz-HD-0.14,0.16,3.5,0.16,0xeef0f3); S.box(cx+2.6,0.05,cz-HD-0.14,0.16,3.5,0.16,0xeef0f3); S.box(cx,3.45,cz-HD-0.14,5.4,0.14,0.2,0xeef0f3);
  // 전면 V 기둥(출입 방해 안함)
  [-12,-7.3,7.3,12].forEach(function(dx){ var top=roofY(dx,-HD-2.4)-0.6; S.cyl(cx+dx,-0.05,cz-HD-2.4,0.26,0.2,top+0.05,0xf3f4f6,10); LC.circle(cx+dx,cz-HD-2.4,0.3); });
  // 간판
  B.sign({bg:'#1f3d70',fg:'#fff',fg2:'#9cd4ff',lines:['DONGTAN','동탄역  SRT · GTX-A · KTX'],rel:0.34,neon:1,border:'#9cd4ff'},cx,roofY(0,FZ)-0.25,cz+FZ-0.08,11.5,1.0,PI,70);
  B.sign({bg:'#1f3d70',fg:'#fff',fg2:'#cfe2ff',lines:['동탄역','DONGTAN STATION'],rel:0.45,border:'#9cd4ff'},cx,3.85,cz-HD-0.2,3.8,0.8,PI,160);
  B.sign({bg:'#c43a46',fg:'#fff',lines:['GTX-A'],border:'#fff'},cx-8.5,4.2,cz-HD-0.18,1.6,0.55,PI,150);
  B.sign({bg:'#6b3e8a',fg:'#fff',lines:['SRT'],border:'#fff'},cx-10.5,4.2,cz-HD-0.18,1.6,0.55,PI,150);
  B.sign({bg:'#2a5ea8',fg:'#fff',lines:['KTX'],border:'#fff'},cx+8.5,4.2,cz-HD-0.18,1.6,0.55,PI,150);
  B.sign({bg:'#3a8a5a',fg:'#fff',lines:['버스 · 택시'],border:'#fff'},cx+10.5,4.2,cz-HD-0.18,1.6,0.55,PI,150);
  // 고가 승강장 + SRT
  var dy=9.2;
  S.box(cx-6,dy-0.6,168,38,0.7,5.6,0xb8bec8); S.box(cx-6,dy+0.1,165.4,38,0.4,0.2,0x8a929e);
  for(i=0;i<7;i++){ S.box(-28+i*6.2,-0.1,168,1.2,dy-0.6,1.6,0xc7ccd4); LC.box(-28+i*6.2,168,0.6,0.8); }
  [-27,-18,-9,0].forEach(function(x,k){ // 4량
    S.box(x,dy+0.15,167.2,8.7,2.5,2.9,0xeceef2); S.box(x,dy+0.55,165.7,8.72,0.32,0.06,0x7b4a8c); S.box(x,dy+0.15,165.7,8.72,0.36,0.06,0x8a929e);
    S.box(x,dy+2.55,167.2,8.4,0.12,2.5,0xc7ccd4);
    for(var w=0;w<4;w++) B.w.box(x-3.0+w*2.0,dy+1.25,165.68,1.1,0.85,0.05,0x5a6b88);
    S.box(x-4.35,dy+0.15,167.2,0.06,2.4,2.6,0x8a929e);
    for(var dd=0;dd<2;dd++){ S.box(x+(dd?2.6:-2.6),dy+0.3,165.7,1.0,1.95,0.07,0xd4d8de); B.w.box(x+(dd?2.6:-2.6),dy+1.1,165.66,0.5,1.0,0.05,0x5a6b88); }
  });
  S.sph(5.0,dy+1.25,167.2,2.0,1.25,1.45,0xeceef2); S.box(5.0,dy+0.55,165.78,2.4,0.32,0.05,0x7b4a8c); G.sph(6.3,dy+1.3,167.2,0.2,0.2,0.2,0xfff0c0);
  B.sign({bg:'#6b3e8a',fg:'#fff',lines:['SRT'],border:'#fff'},-9,dy+1.6,165.64,2.0,0.6,PI,140);
  // 문턱/등록
  S.box(cx,0.02,cz-HD-2.1,3.4,0.07,1.0,0x8a8a96); doorMark(B,'dongtan','dongtan',cx,cz-HD-0.55,0x4a6ea8,2.6);
  LC.box(cx,cz,HW-0.1,HD-0.1); regB('dongtan','동탄역 (SRT·GTX-A·KTX)',cx,cz,HW,HD,cx,cz-HD-0.55,'station');
  // 버스 정류장 2 + 안내
  [[3.5,146.7],[8.0,146.7]].forEach(function(p,k){
    S.box(p[0],-0.05,p[1]+0.5,2.4,2.4,0.1,0x9fb4c4); B.w.box(p[0],0.4,p[1]+0.5,2.3,1.9,0.06,0xbcd8ea); S.box(p[0],2.35,p[1],2.8,0.12,1.3,0x3a8a5a); S.box(p[0]-1.2,-0.05,p[1],0.08,2.4,0.08,0x9aa0a8); S.box(p[0]+1.2,-0.05,p[1],0.08,2.4,0.08,0x9aa0a8);
    bench(B,p[0],p[1]+0.15,0,0xb7905c);
    B.sign({bg:'#3a8a5a',fg:'#fff',fg2:'#e8ffe8',lines:['버스정류장 BUS',k?'광역 M5422 · 1007':'7 · 9 · 1004'],rel:0.5,border:'#fff'},p[0],2.78,p[1]-0.4,2.0,0.5,PI,140); LC.box(p[0],p[1]+0.3,1.3,0.5); LC.circle(p[0]-1.2,p[1],0.18); LC.circle(p[0]+1.2,p[1],0.18);
    var bid=k?'busstop2':'busstop'; doorMark(B,bid,bid,p[0],145.3,0x3a8a5a,1.8); regB(bid,k?'동탄역 광역버스 정류장':'동탄역 버스 정류장',p[0],p[1]+0.3,1.3,0.5,p[0],145.3,'landmark'); });
  // 버스 + 택시
  S.box(8.0,0.0,142.9,7.2,2.2,2.5,0xd8503f,0); S.box(8.0,0.9,141.62,7.1,0.9,0.06,0xe6f0f8); S.box(8.0,0.2,141.62,7.2,0.3,0.06,0xf3e7d6);
  for(i=0;i<6;i++) B.w.box(5.3+i*1.08,1.0,141.6,0.9,0.8,0.04,0x6a86a8);
  S.box(8.0,2.2,142.9,6.9,0.12,2.3,0xc84636); S.cyl(5.0,0.05,141.6,0.36,0.36,0.3,0x4a4a52,8,PI/2,0); S.cyl(11.0,0.05,141.6,0.36,0.36,0.3,0x4a4a52,8,PI/2,0);
  B.sign({bg:'#1b1b22',fg:'#ffb060',lines:['동탄역 → 강남'],neon:1},4.6,1.75,141.6,1.8,0.34,PI,110); G.box(11.4,1.0,141.6,0.3,0.1,0.04,0xffe08a);
  LC.box(8.0,142.9,3.5,1.2);
  // 버스 승차문 + 계단 (차체 남쪽 면)
  S.box(8.9,-0.05,141.56,1.1,2.05,0.1,0x9a352a); B.w.box(8.65,0.5,141.5,0.4,1.3,0.05,0xbcd8ea); B.w.box(9.15,0.5,141.5,0.4,1.3,0.05,0xbcd8ea); S.box(8.9,0.0,141.15,1.2,0.14,0.5,0xe8e2d4);
  B.sign({bg:'#d8503f',fg:'#fff',lines:['승차 ▶','동탄역 → 강남'],rel:0.5,border:'#fff'},8.9,2.45,141.5,1.4,0.4,PI,140);
  doorMark(B,'bus','bus',8.9,140.75,0xd8503f,1.6); regB('bus','광역버스 (동탄역→강남)',8.0,142.9,3.5,1.2,8.9,140.75,'landmark');
  // SRT 고가 승강장 탑승 계단 (서쪽 끝, 승강장 남쪽 모서리로 이어짐)
  (function(){ var sx=-23.3, z0=151.1, z1=165.2, n=19, dz=(z1-z0)/n, top=9.3, k, zc;
    for(k=0;k<n;k++){ zc=z0+dz*(k+0.5); var hh=top*(k+1)/n;
      S.box(sx,-0.3,zc,2.2,hh+0.3,dz+0.01,(k%2)?0xd6cfc1:0xccc5b6);
      S.box(sx-1.16,-0.3,zc,0.12,hh+0.3+0.55,dz+0.01,0xc7ccd4); S.box(sx+1.16,-0.3,zc,0.12,hh+0.3+0.55,dz+0.01,0xc7ccd4); }
    S.box(sx-1.16,top+0.25,(z0+z1)/2,0.07,0.07,z1-z0,0x6b3e8a,0,0,0); S.box(sx+1.16,top+0.25,(z0+z1)/2,0.07,0.07,z1-z0,0x6b3e8a,0,0,0);
    B.sign({bg:'#6b3e8a',fg:'#fff',fg2:'#e8dcf5',lines:['SRT 승강장','▲ 탑승 계단'],rel:0.5,border:'#fff'},sx,1.7,z0-0.04,2.2,0.6,PI,140);
    LC.box(sx,(z0+z1)/2,1.2,(z1-z0)/2-0.05); LC.bridge(sx,(z0+z1)/2,1.2,(z1-z0)/2);
    doorMark(B,'srt','srt',sx,149.75,0x6b3e8a,2.0); regB('srt','동탄역 SRT 승강장',sx,(z0+z1)/2,1.2,(z1-z0)/2,sx,149.75,'station'); })();
  [[-14.5,144.9],[-19.3,144.9]].forEach(function(p,tk){ S.box(p[0],0.18,p[1],3.6,0.5,1.6,0xf2a65a); S.box(p[0]-0.1,0.66,p[1],1.9,0.5,1.4,0xf2a65a); B.w.box(p[0]-0.1,0.7,p[1]-0.71,1.7,0.4,0.04,0x9fc0d8); S.box(p[0],0.92,p[1],0.7,0.18,0.3,0xf3e7d6); G.box(p[0],1.1,p[1],0.5,0.12,0.2,0xfff0c0);
    S.cyl(p[0]-1.2,0.05,p[1]-0.8,0.26,0.26,0.2,0x4a4a52,8,PI/2,0); S.cyl(p[0]+1.2,0.05,p[1]-0.8,0.26,0.26,0.2,0x4a4a52,8,PI/2,0); LC.box(p[0],p[1],1.8,0.8);
    S.box(p[0]+0.9,-0.02,p[1]-0.79,0.8,0.5,0.05,0xe08a3a); S.box(p[0]+0.9,0.5,p[1]-0.8,0.04,0.04,0.04,0x3a2e2a); // 승차 문
    doorMark(B,'taxi'+(tk+1),'taxi'+(tk+1),p[0]+0.9,p[1]-1.6,0xf2a65a,1.5); regB('taxi'+(tk+1),'택시 '+(tk+1)+'호',p[0],p[1],1.8,0.8,p[0]+0.9,p[1]-1.6,'landmark'); });
  B.sign({bg:'#f2a65a',fg:'#fff',lines:['택시 TAXI'],border:'#fff'},-17,1.7,146.6,1.6,0.5,PI,140); S.box(-17,-0.05,146.6,0.07,1.5,0.07,0x9aa0a8);
  // 화단/가로등/벤치/나무
  planter(B,-1.6,148.3,2.4,0.9,[0xf4c6d2,0xf0d86a,0xf3e7d6]); planter(B,-10.4,148.3,2.4,0.9,[0xb9a4e0,0xf4c6d2,0xf3e7d6]);
  [-22,-14,-2,5.5,10].forEach(function(x,i){ lamp(B,x,147.6,3.4); });
  tree(B,-21.5,149.2,'cherry',0.95); tree(B,9.4,149.5,'cherry',0.95); tree(B,-22.5,138,'round',1.0); tree(B,10.5,138.6,'round',1.0);
  S.box(-18,-0.05,149.4,0.4,2.2,0.7,0x9aa0a8); B.sign({bg:'#1f3d70',fg:'#fff',fg2:'#9cd4ff',lines:['동탄역','DONGTAN STN.'],rel:0.45,border:'#9cd4ff'},-18,1.7,149.03,0.75,1.0,PI,150); LC.box(-18,149.4,0.3,0.4);
  B.finish();
}
function S_bk(B,k){ return B.k[k]; }

/* ═════════════ 5. CJ 블로썸파크 ═════════════ */
function buildCJ(){
  var B=new Batch('cj',23,150,26), S=B.s, G=B.g;
  var bx=24,bz=160,hw=7,hd=4;
  S.box(bx,-0.3,bz,hw*2,8.6,hd*2,0xf4f1ea);
  for(var f=0;f<3;f++){ B.w.box(bx,0.7+f*2.6,bz-hd-0.06,hw*2-0.3,1.9,0.1,0x7fa8c8); S.box(bx,2.62+f*2.6,bz-hd-0.1,hw*2+0.4,0.26,0.5,0xffffff); }
  for(var i=0;i<12;i++) S.box(bx-6.5+i*1.18,0.1,bz-hd-0.14,0.1,7.8,0.2,0xe9e5dd);
  S.box(bx,8.5,bz,hw*2+0.6,0.3,hd*2+0.6,0xffffff);
  for(i=0;i<9;i++) S.sph(bx-6.2+i*1.5,9.0,bz-hd+0.3,0.6,0.5,0.6,0x7fb36a);
  B.w.box(bx,0.1,bz-hd-0.1,3.0,2.8,0.12,0x6f98bc); S.box(bx,2.9,bz-hd-0.7,4.2,0.16,1.5,0xe0463a);
  S.box(bx-1.9,-0.05,bz-hd-1.35,0.1,2.9,0.1,0xf3f4f6); S.box(bx+1.9,-0.05,bz-hd-1.35,0.1,2.9,0.1,0xf3f4f6);
  B.sign({bg:'#ffffff',fg:'#e5321f',fg2:'#444',lines:['CJ','BLOSSOM PARK · 블로썸파크'],rel:0.28,border:'#e5321f'},bx+4.2,6.3,bz-hd-0.2,3.0,1.6,PI,150);
  B.sign({bg:'#ffffff',fg:'#e5321f',fg2:'#888',lines:['CJ 블로썸파크','CJ BLOSSOM PARK'],rel:0.45},bx,3.5,bz-hd-0.56,3.8,0.65,PI,150);
  S.box(bx,0.02,bz-hd-1.1,3.6,0.07,1.0,0xd0c8b8); doorMark(B,'cjpark','cjpark',bx,bz-hd-0.55,0xe0463a,2.6);
  LC.box(bx,bz,hw-0.1,hd-0.1); regB('cjpark','CJ 블로썸파크',bx,bz,hw,hd,bx,bz-hd-0.55,'campus');
  planter(B,bx-4.2,bz-hd-1.7,1.8,0.8,[0xf4c6d2,0xf3e7d6,0xf0d86a]); planter(B,bx+4.2,bz-hd-1.7,1.8,0.8,[0xf4c6d2,0xf3e7d6,0xb9a4e0]);
  // 타워 (유리)
  S.box(12.6,-0.3,152.5,4.2,11.5,4.2,0xf4f1ea); for(f=0;f<4;f++){ B.w.box(12.6,0.5+f*2.7,150.35,3.8,2.0,0.1,0x7fa8c8); S.box(12.6,2.5+f*2.7,150.32,4.4,0.22,0.4,0xffffff); }
  B.w.box(10.5,0.5,152.5,0.1,10.5,3.8,0x7fa8c8); B.w.box(14.7,0.5,152.5,0.1,10.5,3.8,0x7fa8c8);
  S.box(12.6,11.4,152.5,4.5,0.3,4.5,0xffffff); B.sign({bg:'#ffffff',fg:'#e5321f',lines:['CJ'],border:'#e5321f'},12.6,10.3,150.32,1.6,0.9,PI,150);
  B.sign({bg:'#ffffff',fg:'#e5321f',fg2:'#666',lines:['CJ 타워','CJ TOWER'],rel:0.5,border:'#e5321f'},12.6,3.2,150.28,2.4,0.6,PI,150);
  doorMark(B,'cjtower','cjtower',12.6,149.85,0xe0463a,2.2);
  LC.box(12.6,152.5,2.0,2.0); regB('cjtower','CJ 타워',12.6,152.5,2.1,2.1,12.6,149.85,'landmark');
  // 상가: CGV / 올리브영 / 뚜레쥬르
  var shops=[[31,142,3.0,2.2,4.4,'CGV','CGV · 영화관',0xc43a3a,'#c43a3a','cgv','CGV 영화관'],[31.2,152.4,2.9,2.2,4.0,'OLIVE YOUNG','올리브영',0x9bd36f,'#8ac85a','oliveyoung','올리브영'],[17.5,142,2.2,1.8,3.6,'뚜레쥬르','TOUS les JOURS',0xf0c070,'#c8402a','tlj','뚜레쥬르']];
  shops.forEach(function(s){ S.box(s[0],-0.3,s[1],s[2]*2,s[4]+0.3,s[3]*2,0xf4f1ea); S.box(s[0],s[4]-0.4,s[1]-s[3]-0.1,s[2]*2+0.2,0.8,0.2,s[7]); S.box(s[0],s[4]-0.05,s[1],s[2]*2+0.4,0.2,s[3]*2+0.4,0xdcd4c4);
    B.w.box(s[0],0.2,s[1]-s[3]-0.06,s[2]*2-0.6,1.9,0.1,0x9fc0d8);
    B.sign({bg:s[8],fg:'#fff',fg2:'#fff',lines:[s[5],s[6]],rel:0.45,border:'#fff',neon:1},s[0],s[4]-0.4,s[1]-s[3]-0.22,s[2]*2,0.78,PI,150);
    S.box(s[0],-0.02,s[1]-s[3]-0.7,s[2]*2-0.2,0.05,0.8,0xd6ccbc); LC.box(s[0],s[1],s[2]-0.1,s[3]-0.1);
    var dz=s[1]-s[3]-0.6; S.box(s[0],-0.05,s[1]-s[3]-0.12,1.5,2.3,0.1,0x34383e); [-1,1].forEach(function(q){ S.box(s[0]+q*0.34,0.08,s[1]-s[3]-0.18,0.6,2.05,0.03,0x9cc0d0); S.box(s[0]+q*0.08,0.85,s[1]-s[3]-0.22,0.04,0.6,0.05,0xe8e8ea); }); var gn=Math.round(s[2]*1.6), gi; for(gi=0;gi<=gn;gi++) S.box(s[0]-s[2]+0.3+(s[2]*2-0.6)*gi/gn,0.15,s[1]-s[3]-0.13,0.06,2.0,0.06,0x34383e);
    doorMark(B,s[9],s[9],s[0],dz,s[7],2.0); regB(s[9],s[10],s[0],s[1],s[2],s[3],s[0],dz,'landmark'); });
  // 카페 키오스크
  S.box(16.4,-0.3,146.5,2.6,2.3,2.0,0xf4c6d2); S.box(16.4,2.0,146.5,3.2,0.14,2.6,0xe79ab0); B.w.box(16.4,0.4,145.5,2.0,1.2,0.06,0xbcd8ea);
  B.sign({bg:'#f4c6d2',fg:'#8a2640',fg2:'#a05060',lines:['CJ CAFE','블로썸 카페'],rel:0.5,border:'#8a2640'},16.4,1.95,145.44,2.1,0.46,PI,150); LC.box(16.4,146.5,1.4,1.0);
  doorMark(B,'cjcafe','cjcafe',16.4,144.8,0xe79ab0,1.8); regB('cjcafe','CJ 블로썸 카페',16.4,146.5,1.4,1,16.4,144.8,'landmark');
  [[19.4,143.2,0xf3e7d6],[20.6,144.4,0xf4c6d2]].forEach(function(p){ S.cyl(p[0],-0.02,p[1],0.05,0.05,0.7,0x9aa0a8,6); S.cyl(p[0],0.7,p[1],0.4,0.4,0.05,p[2],12); LC.circle(p[0],p[1],0.5); });
  // 연못 가장자리 돌 + 벚꽃
  for(i=0;i<22;i++){ var an=i/22*PI*2; S.sph(23+Math.cos(an)*5.15,148+Math.sin(an)*3.2*0.97,0.32,0.28,0.2,0.28,(i%2)?0xb0b6bc:0xa0a6ae); }
  for(i=0;i<13;i++){ var a2=i/13*PI*2+0.2, tx=23+Math.cos(a2)*7.6, tz=148+Math.sin(a2)*5.9;
    if(tz>152.5&&Math.abs(tx-24)<4) continue; if(Math.abs(tx-31.2)<1.8&&tz>147&&tz<151) continue; if(Math.abs(tx-16.4)<2.2&&tz>143&&tz<147) continue; if(tz<139) continue; tree(B,tx,tz,'cherry',1.0+hash2(i,2)*0.2); }
  for(i=0;i<7;i++){ tree(B,13.3,141+i*3.4,'cherry',0.95); }
  tree(B,33.2,146.5,'cherry',1.0); tree(B,33,157,'cherry',1.0); tree(B,33,163,'cherry',1.0); tree(B,16,166,'cherry',1.0); tree(B,29.5,166,'cherry',1.0);
  [[21.4,153.4,PI],[27,153.2,PI],[17.8,148,PI/2],[28.5,148,-PI/2]].forEach(function(p){ bench(B,p[0],p[1],p[2]); });
  [[22.4,156.5],[28.2,156.5],[15.2,137.6],[30.5,137.6],[20,138]].forEach(function(p,i){ lamp(B,p[0],p[1],3.0); });
  // 꽃밭
  for(i=0;i<50;i++){ var fx=16+(hash2(i,5)*16), fz=161.5+hash2(i,6)*5; if(Math.abs(fx-24)<2) continue; S.sph(fx,0.18,fz,0.14,0.12,0.14,[0xf4c6d2,0xf0d86a,0xf3e7d6,0xe79ab0][i%4]); }
  // 입구 사인
  S.box(33.1,-0.05,137.7,0.5,2.2,0.5,0xf4f1ea); B.sign({bg:'#fff',fg:'#e5321f',fg2:'#666',lines:['CJ','BLOSSOM'],rel:0.45,border:'#e5321f'},33.1,1.45,137.43,0.9,1.4,PI,150); LC.box(33.1,137.7,0.3,0.3);
  B.finish();
}


/* ═════════════ 6. 작은 가게/초소/키오스크 (입장 가능: booth1~6, cabin_cj) ═════════════ */
// 모든 키오스크는 남쪽(-z)이 정면: 문 = z-hd-0.7, 문 앞 3×3 비어 있음
function kiosk(B,o){
  var S=B.s,G=B.g,x=o.x,z=o.z,hw=o.hw,hd=o.hd,h=o.h||2.7,fz=z-hd,dz=fz-0.7, q;
  S.box(x,-0.05,z,hw*2,h,hd*2,o.wall); S.box(x,-0.05,fz-0.03,hw*2+0.1,0.45,0.1,o.trim);
  S.box(x,h-0.05,z,hw*2+0.6,0.16,hd*2+0.6,o.roof); S.box(x,h+0.1,z,hw*2+0.2,0.1,hd*2+0.2,o.trim);
  S.box(x,-0.05,fz-0.04,0.9,2.0,0.08,o.door||0x5a4a3a); S.box(x+0.28,0.95,fz-0.1,0.07,0.07,0.06,0xf0c24a);
  var wc=(hw+0.35)/2, ww=hw-0.6;
  for(q=-1;q<=1;q+=2){ B.w.box(x+q*wc,0.7,fz-0.05,ww,1.15,0.08,o.glass||0x9fc0d8); S.box(x+q*wc,0.62,fz-0.09,ww+0.14,0.07,0.08,o.trim); S.box(x+q*wc,1.88,fz-0.09,ww+0.14,0.07,0.08,o.trim); S.box(x+q*wc,0.7,fz-0.1,0.05,1.15,0.06,o.trim);
    G.sph(x+q*(hw-0.1)*0.95,h-0.25,fz-0.1,0.1,0.12,0.1,0xffe08a); }
  var n=5, aw=(hw*2+0.3)/n; for(q=0;q<n;q++) S.box(x-hw-0.15+aw*(q+0.5),h-0.85,fz-0.5,aw,0.07,0.95,(q%2)?0xf6efe0:o.awn,0,-0.22,0);
  B.sign(o.sign,x,h-0.28,fz-0.07,Math.min(hw*2-0.2,2.8),0.44,PI,160);
  S.box(x,0.02,fz-0.6,1.5,0.07,1.1,o.mat||o.trim); S.box(x,0.07,fz-0.6,1.1,0.04,0.7,0xf3e7d6); G.disc(x,dz,0.45,0.12,0xffe08a,16);
  if(o.deco) o.deco(B,x,z,hw,hd,h,fz);
  LC.box(x,z,hw-0.1,hd-0.1); LC.door({id:o.id,room:o.id,x:x,z:dz,r:0.55});
  regB(o.id,o.name,x,z,hw,hd,x,dz,'landmark');
}
function buildBooths(){
  var B=new Batch('bz',0,125,62,1024,1024), S=B.s, G=B.g, k;
  // booth1 편의점 (동탄역 광장 서쪽 끝, SRT 계단 옆)
  kiosk(B,{id:'booth1',name:'동탄역 편의점 24H',x:-28.2,z:148.4,hw:1.5,hd:0.95,h:2.8,wall:0xf3f4f6,trim:0x2aa070,roof:0x2a7ab4,awn:0x2aa070,mat:0x2a7ab4,
    sign:{bg:'#17613f',fg:'#fff',fg2:'#d8ffe8',lines:['편의점','24H CONVENIENCE'],rel:0.5,border:'#fff',neon:1},
    deco:function(B,x,z,hw,hd,h,fz){ for(var i=0;i<4;i++) B.g.box(x-hw+0.2+i*0.45,h-0.1,fz-0.06,0.38,0.1,0.04,(i%2)?0x7fe0b0:0x7fb8f0);
      B.g.box(x+hw-0.35,0.3,fz+0.12,0.5,1.5,0.05,0xcfeaff); S.cyl(x+hw+1.0,-0.02,fz-0.3,0.05,0.05,1.3,0x9aa0a8,6); S.cyl(x+hw+1.0,1.25,fz-0.3,0.7,0.1,0.35,0xe0463a,10); S.cyl(x+hw+1.0,-0.02,fz-0.3,0.4,0.4,0.05,0xf3e7d6,10); LC.circle(x+hw+1.0,fz-0.3,0.4); } });
  // booth2 매표소 (성균관대역 앞)
  kiosk(B,{id:'booth2',name:'성균관대역 매표소',x:-10.6,z:85.3,hw:1.1,hd:0.9,h:2.6,wall:0xe8e2d4,trim:0x2b64b4,roof:0x2b64b4,awn:0x2b64b4,mat:0x2b64b4,glass:0x8fb4d0,
    sign:{bg:'#2b64b4',fg:'#fff',fg2:'#cfe2ff',lines:['매표소','TICKETS']  ,rel:0.5,border:'#fff'},
    deco:function(B,x,z,hw,hd,h,fz){ for(var q=-1;q<=1;q+=2){ S.cyl(x+q*(hw+0.5),-0.02,fz-1.5,0.05,0.05,0.9,0xd0a830,6); S.sph(x+q*(hw+0.5),0.9,fz-1.5,0.07,0.07,0.07,0xf0c24a); }
      S.box(x+hw+0.02,0.4,z,0.06,1.1,hd*1.2,0x9fb4c4); B.sign({bg:'#1f3d70',fg:'#9cd4ff',lines:['승차권 · 교통카드'],border:'#9cd4ff',neon:1},x+hw+0.06,1.4,z,hd*1.5,0.4,-PI/2,120); } });
  // booth3 경비실 (성균관대 정문 안쪽)
  kiosk(B,{id:'booth3',name:'성균관대 정문 경비실',x:-27.3,z:108.5,hw:1.1,hd:0.9,h:2.5,wall:0xd9d1c1,trim:0x2a7a5c,roof:0x2a7a5c,awn:0x2a7a5c,mat:0x2a7a5c,
    sign:{bg:'#2a7a5c',fg:'#fff',fg2:'#ffe9a8',lines:['경비실','SECURITY']  ,rel:0.5,border:'#ffe9a8'},
    deco:function(B,x,z,hw,hd,h,fz){ S.cyl(x,h+0.2,z,0.05,0.05,1.1,0x9aa0a8,5); G.sph(x,h+1.35,z,0.14,0.14,0.14,0xe0463a);
      for(var q=-1;q<=1;q+=2){ S.cone(x+q*(hw+0.35),-0.02,fz-0.6,0.2,0.55,0xf0763a); S.box(x+q*(hw+0.35),0.2,fz-0.6,0.28,0.05,0.28,0xf3e7d6); }
      S.box(x-hw-0.8,0.5,fz+0.1,0.1,1.0,0.1,0xf3f4f6); S.box(x-hw-1.9,0.95,fz+0.1,2.3,0.09,0.1,0xe0463a,0,0,0.25); } });
  // booth4 호떡 포장마차 (신도시 보행자 거리, 야시장 입구 앞)
  kiosk(B,{id:'booth4',name:'호떡 포장마차',x:9.6,z:85.4,hw:1.2,hd:0.8,h:2.4,wall:0x9a5a34,trim:0x6a3a22,roof:0xc8433a,awn:0xe0463a,mat:0xc8433a,door:0x6a3a22,glass:0xffd89a,
    sign:{bg:'#7a1e1e',fg:'#ffd36a',fg2:'#fff',lines:['호떡','포장마차 · 따끈따끈'],rel:0.5,border:'#ffd36a',neon:1},
    deco:function(B,x,z,hw,hd,h,fz){ for(var q=-1;q<=1;q+=2){ S.cyl(x+q*(hw+0.04),0.35,fz+0.45,0.35,0.35,0.12,0x4a4a52,10,0,PI/2); G.sph(x+q*(hw-0.1),h-0.45,fz-0.55,0.17,0.2,0.17,0xe0463a); }
      S.box(x,0.78,fz-0.28,hw*2-0.4,0.07,0.4,0xf3e7d6); for(var i=0;i<4;i++){ S.cyl(x-0.7+i*0.45,0.85,fz-0.28,0.17,0.17,0.06,0xd9a24a,10); S.cyl(x-0.7+i*0.45,0.9,fz-0.28,0.1,0.1,0.03,0x8a4a24,8); } } });
  // booth5 꽃집 (CJ 블로썸파크 동쪽)
  kiosk(B,{id:'booth5',name:'블로썸 꽃집',x:31.6,z:147.5,hw:1.3,hd:0.9,h:2.6,wall:0xfbe9ee,trim:0x4fa56a,roof:0x4fa56a,awn:0xe79ab0,mat:0xe79ab0,glass:0xcfe8f0,
    sign:{bg:'#f4c6d2',fg:'#8a2640',fg2:'#a05060',lines:['꽃집','FLORIST · 블로썸'],rel:0.5,border:'#8a2640'},
    deco:function(B,x,z,hw,hd,h,fz){ var fc=[0xe0463a,0xf4c6d2,0xf0d86a,0xb9a4e0,0xf3e7d6,0xf0a030];
      for(var q=-1;q<=1;q+=2) for(var j=0;j<2;j++){ var bx=x+q*(hw-0.05+j*0.5)*(j?1.0:0.8)+q*0.1, bz=fz-0.3-j*0.15; S.cyl(bx,-0.02,bz,0.2,0.16,0.3,0x8a6a44,8); for(var i=0;i<5;i++) S.sph(bx+Math.cos(i*1.3)*0.1,0.3+i%2*0.08,bz+Math.sin(i*1.3)*0.1,0.09,0.09,0.09,fc[(i+j+(q>0?3:0))%6]); }
      for(var m=0;m<5;m++) S.sph(x-hw+0.4+m*0.45,h+0.28,z+Math.sin(m)*0.3,0.18,0.14,0.18,fc[m%6]); } });
  // booth6 문구점 (성균관대 캠퍼스 입구 동쪽 잔디)
  kiosk(B,{id:'booth6',name:'캠퍼스 문구점',x:-16.6,z:109.7,hw:1.3,hd:0.9,h:2.6,wall:0xfff1c8,trim:0x2a4a8a,roof:0x2a4a8a,awn:0x2a4a8a,mat:0x2a4a8a,
    sign:{bg:'#2a4a8a',fg:'#ffe08a',fg2:'#fff',lines:['문구점','STATIONERY · 文具'],rel:0.5,border:'#ffe08a'},
    deco:function(B,x,z,hw,hd,h,fz){ S.cyl(x+hw-0.3,h+0.2,z,0.14,0.14,1.0,0xf0c24a,6); S.cone(x+hw-0.3,h+1.2,z,0.14,0.3,0xe8c8a0); S.cone(x+hw-0.3,h+1.42,z,0.06,0.14,0x3a3a42); S.cyl(x+hw-0.3,h+0.15,z,0.145,0.145,0.12,0xf4a0b0,6); } });
  // cabin_cj 연못가 보트하우스 (CJ 블로썸파크 연못 남서쪽 물가)
  (function(){ var x=CABIN.x,z=CABIN.z,hw=1.6,hd=1.2,fz=z-hd,dz=fz-0.7,i;
    S.box(x,-0.05,z,hw*2,2.3,hd*2,0xb98d5c); for(i=0;i<9;i++) S.box(x-hw+0.2+i*0.38,-0.05,fz-0.02,0.05,2.3,0.03,0x9a6f42);
    S.box(x,-0.05,fz-0.04,hw*2+0.1,0.4,0.1,0x9aa0a8);
    S.gable(x,2.25,z,hw*2+0.8,1.1,hd*2+0.8,0x5a7a8a,0); S.box(x,3.4,z,hw*2+0.9,0.1,0.2,0xf3e7d6);
    S.box(x,-0.05,fz-0.04,1.0,2.0,0.08,0x5a3a26); S.box(x+0.3,0.95,fz-0.1,0.07,0.07,0.06,0xf0c24a);
    B.w.box(x-1.0,0.8,fz-0.05,0.7,0.8,0.08,0x9fc0d8); B.w.box(x+1.0,0.8,fz-0.05,0.7,0.8,0.08,0x9fc0d8);
    S.box(x,0.0,fz-0.7,hw*2+0.4,0.1,1.2,0xc8a070); for(i=0;i<5;i++) S.box(x-1.5+i*0.75,0.1,fz-0.7,0.03,0.01,1.2,0x9a6f42);
    S.box(x,0.12,dz+0.12,1.2,0.04,0.7,0xf3e7d6); G.disc(x,dz,0.45,0.15,0xffe08a,16);
    [-1,1].forEach(function(q){ S.cyl(x+q*(hw+0.15),-0.02,fz-1.2,0.06,0.06,2.0,0x8a6a44,6); G.sph(x+q*(hw+0.15),2.1,fz-1.2,0.14,0.17,0.14,0xe0463a); });
    S.box(x,2.0,fz-1.25,hw*2+0.5,0.07,0.07,0x8a6a44);
    B.sign({bg:'#3a5a7a',fg:'#fff',fg2:'#cfe2ff',lines:['보트하우스','CJ POND · 연못가 쉼터'],rel:0.5,border:'#cfe2ff'},x,2.55,fz-0.45,2.8,0.55,PI,150);
    // 카누 + 노
    var cx2=x-hw-0.85; S.box(cx2,0.0,z-0.2,0.5,0.22,2.2,0xc8433a,0); S.cone(cx2,0.1,z-1.4,0.22,0.5,0xc8433a,PI/2,0); S.cone(cx2,0.1,z+1.0,0.22,0.5,0xc8433a,-PI/2,0);
    S.box(cx2+0.4,0.0,z+0.3,0.05,1.6,0.05,0xd8b98a,0,0.3,0.0);
    LC.box(x,z,hw-0.1,hd-0.1); LC.door({id:'cabin_cj',room:'cabin_cj',x:x,z:dz,r:0.55});
    regB('cabin_cj','CJ 연못가 보트하우스',x,z,hw,hd,x,dz,'landmark'); })();
  B.finish();
}
var CABIN={x:18.0,z:153.0};

/* ═════════════ NPC 키트 ═════════════ */
function mkNPC(){
  var N={H:[],A:[],cnt:{H:0,A:0},ph:0};
  var HC=72, AC=26, parts={};
  function inst(geo,n,flag){ var cn=geo.attributes.position.count, ca=new Float32Array(cn*3).fill(1); geo.setAttribute('color',new T.BufferAttribute(ca,3)); var mt=G3.mat(0xffffff,{roughness:0.85}); mt.vertexColors=true; var m=new T.InstancedMesh(geo,mt,n); m.frustumCulled=false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.name='lm_npc'; m.visible=true; G3.scene.add(m); var cc=new T.Color(1,1,1); for(var i=0;i<n;i++) m.setColorAt(i,cc); m.count=0; return m; }
  parts.body=inst(new T.SphereGeometry(0.24,10,8),HC); parts.head=inst(new T.SphereGeometry(0.27,12,10),HC); parts.hair=inst(new T.SphereGeometry(0.285,10,8),HC);
  parts.leg=inst(new T.CylinderGeometry(0.065,0.058,0.24,6),HC*2); parts.arm=inst(new T.CylinderGeometry(0.05,0.045,0.26,6),HC*2); parts.eye=inst(new T.SphereGeometry(0.034,6,5),HC*2);
  var bg=new T.BoxGeometry(1,1,1); parts.accA=inst(bg,HC); parts.accB=inst(bg,HC);
  parts.shadow=inst(new T.CylinderGeometry(0.34,0.34,0.01,10),HC+AC);
  parts.shadow.material.transparent=true; parts.shadow.material.opacity=0.22; parts.shadow.material.depthWrite=false;
  var sh=new T.Color(0x4a4036); for(var i=0;i<HC+AC;i++) parts.shadow.setColorAt(i,sh);
  parts.abody=inst(new T.SphereGeometry(1,10,8),AC); parts.ahead=inst(new T.SphereGeometry(1,10,8),AC); parts.aear=inst(new T.ConeGeometry(0.04,0.1,5),AC*2);
  parts.atail=inst(new T.ConeGeometry(0.035,0.2,5),AC); parts.aleg=inst(new T.CylinderGeometry(0.035,0.03,0.18,5),AC*4);
  N.parts=parts; N.HC=HC; N.AC=AC;
  N.tmpC=new T.Color();
  return N;
}
var _qq=new T.Quaternion(), _ee=new T.Euler(), _pp=new T.Vector3(), _ss=new T.Vector3(), _mm=new T.Matrix4();
function setI(m,idx,x,y,z,sx,sy,sz,rx,ry){ _ee.set(rx||0,ry||0,0,'YXZ'); _qq.setFromEuler(_ee); _pp.set(x,y,z); _ss.set(sx,sy,sz); _mm.compose(_pp,_qq,_ss); m.setMatrixAt(idx,_mm); }
var SKIN=[0xf1c9a5,0xe7b995,0xd9a47c,0xf6d5b8], HAIR=[0x3a2e2a,0x5a4034,0x2a2a32,0x7a5a3e,0x8a6a58,0x4a3a44];
var BODYC=[0xe0604e,0x6f9ccf,0xf0c24a,0x9bc56a,0xe79ab0,0xb9a4e0,0xf3e7d6,0xd98b7a,0x6fae8a,0xf0a050];
function pick(a,i){ return a[Math.floor(hash2(i,a.length)*a.length)%a.length]; }
function npcShift(o){ var f=xo(o.x,o.z); if(f===Z0) return; var _n=XF(f,o.x,o.z); o.x=_n[0]; o.z=_n[1]; if(o.route) o.route=o.route.map(function(p){ var q=p.slice(), r=XF(f,p[0],p[1]); q[0]=r[0]; q[1]=r[1]; return q; }); }
function addH(o){ npcShift(o); var N=NPC; if(N.H.length>=N.HC) return null; var i=N.H.length;
  var h={x:o.x,z:o.z,yaw:o.yaw||0,ph:hash2(i,3)*6,sc:o.sc||0.86,route:o.route||null,wi:0,wait:o.wait||0,sp:o.sp||0.8,act:o.act||'',sit:!!o.sit,moving:false,
    body:o.body!=null?o.body:pick(BODYC,i),pants:o.pants!=null?o.pants:0x4a5a78,skin:o.skin!=null?o.skin:pick(SKIN,i),hair:o.hair!=null?o.hair:pick(HAIR,i),acc:o.acc||0,accC:o.accC||0x6f9ccf,badge:o.badge||0,badgeC:o.badgeC||0xffffff,follow:null,t:hash2(i,9)*10,fixed:!o.route};
  var c=N.tmpC, P=N.parts;
  P.body.setColorAt(i,c.setHex(h.body)); P.head.setColorAt(i,c.setHex(h.skin)); P.hair.setColorAt(i,c.setHex(h.hair));
  P.leg.setColorAt(i*2,c.setHex(h.pants)); P.leg.setColorAt(i*2+1,c); P.arm.setColorAt(i*2,c.setHex(h.body)); P.arm.setColorAt(i*2+1,c);
  P.eye.setColorAt(i*2,c.setHex(0x3a3a44)); P.eye.setColorAt(i*2+1,c);
  P.accA.setColorAt(i,c.setHex(h.accC)); P.accB.setColorAt(i,c.setHex(h.badgeC));
  N.H.push(h); return h; }
var ACOL={dog:[0xd9a46c,0xf3e7d6,0x8a6a44,0x5a4a40],cat:[0xe8a860,0x9aa0a8,0xf3e7d6,0x4a4a52],pigeon:[0x9aa0a8,0xb4b8c4],duck:[0xf3e7d6,0xf0d070]};
function addA(o){ npcShift(o); var N=NPC; if(N.A.length>=N.AC) return null; var i=N.A.length, cs=ACOL[o.kind], col=o.col!=null?o.col:cs[Math.floor(hash2(i,4)*cs.length)];
  var a={kind:o.kind,x:o.x,z:o.z,yaw:o.yaw||0,ph:hash2(i,5)*6,route:o.route||null,wi:0,wait:0,sp:o.sp||0.7,act:'',moving:false,col:col,follow:o.follow||null,t:hash2(i,7)*10,fixed:!o.route&&!o.follow,sit:!!o.sit};
  var c=N.tmpC,P=N.parts; P.abody.setColorAt(i,c.setHex(col)); P.ahead.setColorAt(i,c.setHex(o.kind==='duck'?0x6fae8a:col)); P.aear.setColorAt(i*2,c.setHex(o.kind==='duck'?0xf0a030:(o.kind==='dog'?0x8a6a44:col))); P.aear.setColorAt(i*2+1,c);
  P.atail.setColorAt(i,c.setHex(col)); for(var k=0;k<4;k++) P.aleg.setColorAt(i*4+k,c.setHex(o.kind==='duck'?0xf0a030:(o.kind==='pigeon'?0xd98b7a:col)));
  N.A.push(a); return a; }
function stepAgent(a,dt,sp){
  if(a.wait>0){ a.wait-=dt; a.moving=false; return; }
  if(a.follow){ var f=a.follow, tx=f.x-Math.sin(f.yaw)*0.8+Math.cos(f.yaw)*0.4, tz=f.z-Math.cos(f.yaw)*0.8-Math.sin(f.yaw)*0.4, dx=tx-a.x, dz=tz-a.z, d=Math.sqrt(dx*dx+dz*dz);
    if(d>0.25){ var st=Math.min(d,Math.max(sp,f.sp*1.25)*dt); a.x+=dx/d*st; a.z+=dz/d*st; var ty=Math.atan2(dx,dz), df=ty-a.yaw; while(df>PI) df-=PI*2; while(df<-PI) df+=PI*2; a.yaw+=df*Math.min(1,dt*8); a.ph+=dt*9; a.moving=true; } else a.moving=false; return; }
  var r=a.route; if(!r||r.length<2){ a.moving=false; return; }
  var p=r[a.wi], ex=p[0]-a.x, ez=p[1]-a.z, d2=ex*ex+ez*ez;
  if(d2<0.05){ a.wait=(p[2]||0)*(0.6+0.8*Math.random()); a.act=p[3]||''; a.wi=(a.wi+1)%r.length; a.moving=false; return; }
  var dd=Math.sqrt(d2), s2=sp*dt; a.x+=ex/dd*s2; a.z+=ez/dd*s2; a.act='';
  var ty2=Math.atan2(ex,ez), df2=ty2-a.yaw; while(df2>PI) df2-=PI*2; while(df2<-PI) df2+=PI*2; a.yaw+=df2*Math.min(1,dt*7); a.ph+=sp*dt*8; a.moving=true;
}
function poseHuman(h,i,t){
  var P=NPC.parts, sc=h.sc, c=Math.cos(h.yaw), s=Math.sin(h.yaw), mv=h.moving;
  var bob=mv?Math.abs(Math.sin(h.ph))*0.035:(h.act==='work'?Math.abs(Math.sin(t*9+i))*0.01:Math.sin(t*1.6+i)*0.006), so=h.sit?-0.2:0;
  var sw=mv?Math.sin(h.ph)*0.7:0, la=sw, ra=-sw, ly=0, ry=0, wz=0;
  if(h.act==='eat'||(h.sit&&h.act==='eat')){ ra=-1.9+Math.sin(t*3+i)*0.15; }
  else if(h.act==='work'){ ra=-0.9+Math.sin(t*8+i)*0.9; la=-0.5; }
  else if(h.act==='sweep'){ la=-0.9+Math.sin(t*4+i)*0.4; ra=-0.9+Math.sin(t*4+i)*0.4; }
  else if(h.act==='wave'){ ra=-2.6+Math.sin(t*6)*0.3; }
  var legA=h.sit?-1.5:sw;
  function W(m,idx,lx,lyy,lz,sx,sy,sz,rx,ryv){ setI(m,idx,h.x+(lx*c+lz*s)*sc,(lyy+bob+so)*sc,h.z+(-lx*s+lz*c)*sc,sx*sc,sy*sc,sz*sc,rx,ryv===undefined?h.yaw:ryv); }
  W(P.body,i,0,0.46,0,1,1.12,0.88,0);
  W(P.head,i,0,0.86,0.0,1,1,1,0); W(P.hair,i,0,0.91,-0.065,1,0.98,1,0);
  W(P.eye,i*2,-0.095,0.87,0.245,1,1,1,0); W(P.eye,i*2+1,0.095,0.87,0.245,1,1,1,0);
  // 다리(힙 피벗 y .26)
  var L=0.12, ca=Math.cos(legA), sa=Math.sin(legA);
  W(P.leg,i*2,-0.09,0.26-L*Math.cos(legA)+(h.sit?0.0:0),-L*Math.sin(legA)*(h.sit?1:1)*1,1,1,1,legA);
  W(P.leg,i*2+1,0.09,0.26-L*Math.cos(h.sit?-1.5:-sw),-L*Math.sin(h.sit?-1.5:-sw),1,1,1,h.sit?-1.5:-sw);
  // 팔(어깨 피벗 y .62)
  var AL=0.13;
  W(P.arm,i*2,-0.27,0.62-AL*Math.cos(la),-AL*Math.sin(la),1,1,1,la); W(P.arm,i*2+1,0.27,0.62-AL*Math.cos(ra),-AL*Math.sin(ra),1,1,1,ra);
  // 소품
  if(h.acc===1) W(P.accA,i,0,0.5,-0.25,0.3,0.34,0.14,0);
  else if(h.acc===2) W(P.accA,i,0.34,0.2,0.18,0.26,0.4,0.18,0);
  else if(h.acc===3) W(P.accA,i,0.3,0.45,0.32,0.04,0.95,0.04,0.45);
  else if(h.acc===4) W(P.accA,i,0.0,1.17,-0.02,0.0,0.0,0.0,0);
  else setI(P.accA,i,0,-9,0,0,0,0,0,0);
  if(h.badge===1) W(P.accB,i,0,0.52,0.215,0.1,0.14,0.02,0); else if(h.badge===2) W(P.accB,i,0,0.4,0.205,0.32,0.34,0.03,0); else if(h.badge===3) W(P.accB,i,0,1.14,0.04,0.34,0.14,0.34,0); else setI(P.accB,i,0,-9,0,0,0,0,0,0);
  setI(P.shadow,i,h.x,0.06,h.z,sc*1.0,1,sc*1.0,0,0);
}
function poseAnimal(a,i,t){
  var P=NPC.parts, k=a.kind, c=Math.cos(a.yaw), s=Math.sin(a.yaw), mv=a.moving, bob=mv?Math.abs(Math.sin(a.ph))*0.02:0;
  var bs, hs, lh, bl, bh, bw, hy, hz, sc=1;
  if(k==='dog'){ bw=0.16; bh=0.15; bl=0.3; hs=0.13; lh=0.18; hy=0.42; hz=0.34; } else if(k==='cat'){ bw=0.12; bh=0.12; bl=0.24; hs=0.11; lh=0.15; hy=0.34; hz=0.28; }
  else if(k==='pigeon'){ bw=0.09; bh=0.09; bl=0.13; hs=0.06; lh=0.1; hy=0.26; hz=0.13; } else { bw=0.12; bh=0.11; bl=0.2; hs=0.08; lh=0.04; hy=0.27; hz=0.2; }
  var peck=(a.act==='peck'||(k==='pigeon'&&!mv))?Math.max(0,Math.sin(t*5+i*2))*0.12:0, sitY=a.sit?-0.08:0;
  function W(m,idx,lx,ly,lz,sx,sy,sz,rx){ setI(m,idx,a.x+lx*c+lz*s,ly+bob+sitY,a.z-lx*s+lz*c,sx,sy,sz,rx,a.yaw); }
  var by=lh+bh*0.8;
  W(P.abody,i,0,by,0,bw,bh,bl,0); W(P.ahead,i,0,hy-0.0-peck*0.5,hz+peck*0.3,hs,hs,hs,0);
  if(k==='duck'||k==='pigeon'){ W(P.aear,i*2,0,hy-0.02-peck*0.5,hz+hs*0.9+peck*0.3,0.8,0.6,0.8,PI/2); setI(P.aear,i*2+1,0,-9,0,0,0,0,0); W(P.atail,i,0,by+0.04,-bl*0.9,1.1,0.6,1.1,-1.9); }
  else { W(P.aear,i*2,-0.06,hy+hs*0.9,hz-0.02,1.0,1.0,1.0,0); W(P.aear,i*2+1,0.06,hy+hs*0.9,hz-0.02,1.0,1.0,1.0,0); W(P.atail,i,0,by+0.05,-bl*0.95,1,1,1,-1.2+Math.sin(t*6+i)*0.3); }
  var sw=mv?Math.sin(a.ph)*0.6:0;
  for(var q=0;q<4;q++){ var lx=(q%2?0.07:-0.07)*(k==='dog'?1.3:1), lz=(q<2?1:-1)*bl*0.55, ang=(q%2===(q<2?0:1)?sw:-sw);
    setI(P.aleg,i*4+q,a.x+lx*c+lz*s+0,lh*0.5+sitY*0.0+bob*0.2,a.z-lx*s+lz*c,k==='duck'?0.001:1,k==='duck'?0.001:(k==='pigeon'?0.8:1),1,ang,a.yaw); }
  setI(P.shadow,NPC.H.length+i,a.x,0.06,a.z,0.7,1,0.7,0,0);
}
/* 장애물(기둥·벤치 등)에 밀려 제자리에서 걸리면 다음 경유지로 넘어간다 */
function unstick(h,ox,oz,dt,r){ var rr=COL.resolve(h.x,h.z,r); h.x=rr[0]; h.z=rr[1];
  if(h.moving&&!h.follow){ var mv=Math.hypot(h.x-ox,h.z-oz); if(mv<(h.sp||0.5)*dt*0.35) h.stk=(h.stk||0)+dt; else h.stk=Math.max(0,(h.stk||0)-dt*2);
    if(h.stk>0.5){ h.stk=0; if(h.route&&h.route.length>1){ h.wi=(h.wi+1)%h.route.length; h.wait=0.2; h.moving=false; } } } else h.stk=0; }
function updateNPC(dt,px,pz,t){
  var N=NPC, H=N.H, A=N.A, i, P=N.parts;
  frame++;
  for(i=0;i<H.length;i++){ var h=H[i], dx=h.x-px, dz=h.z-pz; if(dx*dx+dz*dz>3600) continue;
    if(!h.fixed){ var ox=h.x, oz=h.z; stepAgent(h,dt,h.sp); unstick(h,ox,oz,dt,0.2); }
    if(h.hidden){ var sc0=h.sc; h.sc=0; poseHuman(h,i,t); h.sc=sc0; } else poseHuman(h,i,t); }
  for(i=0;i<A.length;i++){ var a=A[i], ax=a.x-px, az=a.z-pz; if(ax*ax+az*az>3600) continue;
    var aox=a.x, aoz=a.z; stepAgent(a,dt,a.sp); unstick(a,aox,aoz,dt,0.25); poseAnimal(a,i,t); }
  P.body.instanceMatrix.needsUpdate=true; P.head.instanceMatrix.needsUpdate=true; P.hair.instanceMatrix.needsUpdate=true; P.leg.instanceMatrix.needsUpdate=true; P.arm.instanceMatrix.needsUpdate=true; P.eye.instanceMatrix.needsUpdate=true;
  P.accA.instanceMatrix.needsUpdate=true; P.accB.instanceMatrix.needsUpdate=true; P.shadow.instanceMatrix.needsUpdate=true;
  P.abody.instanceMatrix.needsUpdate=true; P.ahead.instanceMatrix.needsUpdate=true; P.aear.instanceMatrix.needsUpdate=true; P.atail.instanceMatrix.needsUpdate=true; P.aleg.instanceMatrix.needsUpdate=true;
}
function spawnNPC(){
  var N=mkNPC(); NPC=N, i;
  var GREEN=0x2a7a5c;
  // ── 야시장: 상인(노점) ──
  var WK=[0,1,2,3,4,5,6,7,8,9];
  for(var i=0;i<10;i++){ var z=91.6+3*i;
    addH({x:14.9,z:z+(i%2?0.2:-0.2),yaw:PI/2,act:(i%3===1?'work':'idle'),body:0xf3e7d6,badge:2,badgeC:(i%2?0xd9604a:0x6f9ccf),acc:0,hair:pick(HAIR,i)});
    addH({x:23.1,z:z+(i%2?-0.2:0.2),yaw:-PI/2,act:(i%3===0?'work':'idle'),body:0xf3e7d6,badge:2,badgeC:(i%2?0xe8a64a:0x6fae8a),hair:pick(HAIR,i+3)}); }
  // 손님(골목 순환)
  var routes=[ [[18,91],[17.6,98],[18,104,5,'eat'],[18.6,112],[18,118,4,'look'],[18.2,106],[17.8,95,3,'eat']],
               [[20.5,92],[20.8,100,4,'eat'],[20.2,110],[19.8,119,4,'look'],[20.4,108],[20.8,96,4,'look']],
               [[19,120],[19.4,113,4,'eat'],[18.8,103],[19.4,95],[19,90,3,'look'],[19.2,102],[18.6,114,5,'eat']],
               [[17.2,115],[17.4,106,5,'eat'],[17.6,96],[18.4,91,3,'look'],[18.2,101],[17.4,111]],
               [[21,98],[20.6,108,4,'look'],[20.8,118,4,'eat'],[20.4,107],[20.8,95,4,'eat']],
               [[18.8,89.8],[19,95],[19.2,101,4,'eat'],[19.4,114],[18.9,121,3,'look'],[18.6,108]] ];
  routes.forEach(function(r,k){ addH({x:r[0][0],z:r[0][1],route:r,sp:0.55+0.12*k%0.5,body:pick(BODYC,k+11),acc:(k%3===0?1:0),accC:pick(BODYC,k+2),sc:0.8+0.05*(k%3)}); });
  // 앉아 먹는 사람들
  [[8.4,94,0.6],[8.4,104,-1.2],[11.2,99,1.8],[11.2,109,0.2],[8.4,114,2.4],[11.2,114,-2.0]].forEach(function(p,k){ addH({x:p[0]+Math.cos(p[2]+k)*0.72,z:p[1]+Math.sin(p[2]+k)*0.72,yaw:p[2]+k+PI+0,sit:true,act:'eat',body:pick(BODYC,k+20),sc:0.8}); });
  // 야시장 개/고양이
  addA({kind:'dog',x:18,z:100,route:[[16.8,96],[20.5,104,3],[17.2,114,4],[20.8,118],[17,108,3]],sp:0.8});
  addA({kind:'dog',x:12,z:100,route:[[10,96],[12.5,110,3],[9,118],[12.2,102,4]],sp:0.7});
  addA({kind:'cat',x:25.3,z:93,sit:true,route:null}); addA({kind:'cat',x:13.2,z:111.6,sit:true}); addA({kind:'cat',x:19,z:112,route:[[17,112],[17,105,4],[21,105],[21,112,5]],sp:0.45});
  // ── 성대역/동탄역 통근자 ──
  [[[-30,86],[-12,86.5,2],[-20,87.4,3],[-28,86.2]],[[-10,86],[-26,87.2,2],[-15,86.2]],[[-4,95],[-6,91],[-12,86.6,3],[-4,96]]].forEach(function(r,k){ addH({x:r[0][0],z:r[0][1],route:r,sp:0.9,body:pick(BODYC,k+30),acc:k===0?2:1,accC:0x6f9ccf,sc:0.9}); });
  var dtR=[ [[-20,148],[-6,148.6,2],[8,147.6],[-2,144.2,2],[-16,147]], [[7,148],[-10,148.4],[-18,146,3],[2,147.6]], [[-3,143.4],[-3,136],[-3,126,2],[-3,136]], [[3,139],[3,128],[3,120,2],[3,130]], [[-9,147.4],[0,147.8,3],[-8,149]] ];
  dtR.forEach(function(r,k){ addH({x:r[0][0],z:r[0][1],route:r,sp:0.85+0.05*k,body:pick(BODYC,k+40),acc:(k%2?2:1),accC:pick([0x6f9ccf,0x3a3a44,0xd98b7a,0xe0604e],k),pants:0x3a4a60,sc:0.9}); });
  // 택시 줄
  [[-15.6,147.1],[-14.2,147.4],[-12.9,147.2]].forEach(function(p,k){ addH({x:p[0],z:p[1],yaw:PI+0.2*(k-1),act:(k===1?'wave':'idle'),acc:2,accC:0xd98b7a,body:pick(BODYC,k+5),sc:0.88}); });
  addH({x:-16.6,z:142.3,yaw:0,body:0xf2a65a,hair:0x3a2e2a,sc:0.88,act:'idle'});
  [[-12,148.2],[-5,149.6],[1,148.4],[-9,147.0],[6,148.3],[-1,146.8]].forEach(function(p,k){ addA({kind:'pigeon',x:p[0],z:p[1],yaw:k,route:[[p[0],p[1],3+k*0.4,'peck'],[p[0]+1.2,p[1]+0.4,2,'peck']],sp:0.5}); });
  // ── 성균관대 ──
  var stuR=[ [[-21.8,107],[-21.8,118],[-19.8,126,3],[-22.4,131],[-21,118],[-20.4,108,2]], [[-20.2,128],[-20.2,115,2],[-22,107],[-20.6,118]], [[-18.4,131],[-22,127],[-25,118,3],[-21,108],[-19,116]], [[-21,132],[-21,120],[-20.4,109,2],[-22.4,120]] ];
  stuR.forEach(function(r,k){ addH({x:r[0][0],z:r[0][1],route:r,sp:0.8+0.06*k,body:GREEN,pants:0x4a5568,acc:1,accC:pick(BODYC,k+3),badge:0,sc:0.84}); });
  [[-31.2,106.4,1.0],[-30,111,0.0],[-28.4,113,-1.0],[-31,114.6,2.0],[-14.4,111,0.4],[-12,111.6,-1.0]].forEach(function(p,k){ addH({x:p[0],z:p[1],yaw:p[2]+0.5,sit:true,act:(k%2?'eat':'idle'),body:(k%3===2?pick(BODYC,k):GREEN),acc:1,accC:pick(BODYC,k+5),sc:0.82}); });
  addH({x:-25.4,z:109,route:[[-25.2,110],[-25.2,122,2,'sweep'],[-25.4,130,3,'sweep'],[-25.2,118,2,'sweep']],sp:0.3,body:0x6f8f7a,hair:0x8a8a90,acc:3,accC:0xb7905c,sc:0.9,pants:0x5a6a60});
  addH({x:-18.8,z:136,yaw:PI,body:GREEN,acc:1,accC:0xe0604e,sc:0.84});
  addH({x:-16.2,z:131.6,route:[[-16.5,131.6],[-26,131.6,4],[-16.5,131.6,3]],sp:0.7,body:GREEN,acc:1,accC:0x6f9ccf,sc:0.84});
  addA({kind:'cat',x:-30.4,z:109.8,sit:true}); addA({kind:'cat',x:-18.5,z:124,route:[[-18,124],[-14,128,5],[-16,124,3]],sp:0.4});
  // ── CJ ──
  [[[14.8,140],[32,139.6,2],[24,140,3],[15.4,139.6]],[[14.8,153.2],[19,155.4],[29,155.4,2],[16,153.6]],[[22,135.8],[16,137.6,3],[30,137,3],[24,136]],[[15,147],[15,158,3],[16,142,2]]].forEach(function(r,k){
    addH({x:r[0][0],z:r[0][1],route:r,sp:0.75,body:pick([0xf3e7d6,0xb9d4e8,0xe8b8c8,0x9bc5a0],k),pants:0x4a5a78,badge:1,badgeC:0xe5321f,acc:(k%2?4:0),sc:0.88}); });
  var dw=addH({x:19,z:156.6,route:[[19,156.4],[28,156.4,2],[33,150],[33,143,2],[28,141],[17,141.5,2],[14.8,148],[15,156,2]],sp:0.6,body:0xf4c6d2,pants:0x6f7a98,hair:0x5a4034,sc:0.86});
  addA({kind:'dog',x:18,z:156.6,follow:dw,sp:0.8});
  addA({kind:'duck',x:21.6,z:147.6,route:[[21.4,147.4],[24.5,148.8,3],[22.6,149.6,2],[24,146.6,4]],sp:0.2});
  addA({kind:'duck',x:25.6,z:148.2,route:[[25.4,147.6],[22.6,148.4,3],[24.6,149.8,4]],sp:0.22});
  addA({kind:'duck',x:23,z:147,route:[[23,147],[26,149,5],[21.6,148,3]],sp:0.18});
  addA({kind:'cat',x:29.4,z:154.4,sit:true});
  N.H.forEach(function(h,i){ if(h.fixed) h.moving=false; });
  window.LM_NPC=N;
}
var i; // 공용 임시

/* ═════════════ 등록 ═════════════ */
G3.register('landmarks',{
  build:function(G3){
    initTP(); mkMats();
    function inG(g,fn){ CURGRP=g; try{ fn(); }finally{ CURGRP=null; } }
    buildGround(); buildMarket(); inG('ss',buildSkkuStation); inG('sk',buildSkku); inG('dt',buildDongtan); inG('cj',buildCJ); buildBooths();
    spawnNPC();
    // 증기
    var sg=new T.SphereGeometry(0.12,6,5), sm=G3.mat(0xffffff,{transparent:true,opacity:0.5,roughness:1}); sm.depthWrite=false;
    var n=NM_STEAM.length*2; this._steam=new T.InstancedMesh(sg,sm,n); this._steam.frustumCulled=false; this._steam.name='lm_steam'; G3.scene.add(this._steam);
    this._ns=n;
  },
  update:function(dt,G3){
    if(!NPC||typeof P==='undefined') return;
    var px=P.px, pz=P.pz, near=pz>40||px>300, i;
    var nv=G3.night();
    for(i=0;i<CHUNKS.length;i++){ var c=CHUNKS[i], dx=px-c.cx, dz=pz-c.cz, d=Math.sqrt(dx*dx+dz*dz)-c.rad; var vv=near&&(d<130||c.name==='ground'&&d<180);
      if(!vv){ for(var ck in c.cells){ var cc=c.cells[ck], ex=px-cc[0], ez=pz-cc[1]; if(ex*ex+ez*ez<150*150){ vv=true; break; } } }
      c.group.visible=vv; }
    var vis=near&&(pz>70||px>300);
    for(var k in NPC.parts) NPC.parts[k].visible=vis;
    if(this._steam) this._steam.visible=vis;
    if(!vis) return;
    if(Math.abs(nv-lastNight)>0.01){ lastNight=nv; for(i=0;i<SIGNMATS.length;i++) SIGNMATS[i].emissiveIntensity=0.14+0.95*nv; MATS.glow.emissiveIntensity=0.3+1.0*nv; MATS.glass.emissiveIntensity=0.55*nv; }
    tAcc+=dt; var t=tAcc, P_=NPC.parts;
    updateNPC(Math.min(dt,0.1),px,pz,t);
    for(var k2 in P_){ var m=P_[k2]; }
    P_.body.count=NPC.H.length; P_.head.count=NPC.H.length; P_.hair.count=NPC.H.length; P_.leg.count=NPC.H.length*2; P_.arm.count=NPC.H.length*2; P_.eye.count=NPC.H.length*2; P_.accA.count=NPC.H.length; P_.accB.count=NPC.H.length;
    P_.shadow.count=NPC.H.length+NPC.A.length; P_.abody.count=NPC.A.length; P_.ahead.count=NPC.A.length; P_.aear.count=NPC.A.length*2; P_.atail.count=NPC.A.length; P_.aleg.count=NPC.A.length*4;
    var st=this._steam; if(st&&NM_STEAM.length){ var ns=NM_STEAM.length;
      for(i=0;i<ns*2;i++){ var s=NM_STEAM[i%ns], ph=((t*0.35+i*0.37)%1), sc=Math.sin(ph*PI); if(Math.abs(px-s[0])>60||Math.abs(pz-s[2])>60) sc=0; setI(st,i,s[0]+Math.sin(t+i)*0.05,s[1]+ph*1.1,s[2],sc*1.1+0.1,sc*0.9+0.1,sc*1.1+0.1,0,0); }
      st.instanceMatrix.needsUpdate=true; }
  }
});
})();
