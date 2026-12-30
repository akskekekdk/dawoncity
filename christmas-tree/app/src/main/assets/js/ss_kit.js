/* ss_kit.js — 🧰 성수동 공용 도구: 재질 묶음(슬롯), 상자·벽·관을 한 덩어리로 합치는 빌더, 블록(반복 부재) 복사, 다가가면 짓고 멀어지면 버리는 칸 관리.
 *  담당 모듈(ss_streets / ss_brick / ss_factories / ss_signage)은 SS.module(이름,{units,build,solids,update}) 하나만 등록한다.
 *   units:[{x,z,r?,...}]      지을 것 목록(필지·길 토막 …)
 *   build(u,B,near)           near=true 가까이(자세히) / false 멀리(덩어리만). B 에 그린다
 *   solids(u,COL)             충돌(처음 한 번). COL.box/circle/fence 는 세계 좌표
 *   update(dt,ctx)            매 프레임(움직이는 것). ctx={P,night,root,near(x,z,r)}
 *  슬롯(칸마다 슬롯별 메시 하나 = 그리기 한 번)
 *   m 무광(벽돌·콘크리트·나무·사람)  r 길바닥(아스팔트·보도)  k 금속(은은한 반사)  g 유리(반사)  w 밤에 불 켜지는 창  e 스스로 빛나는 것(전구·네온·등)  t 간판 그림(아틀라스 UV)
 *  x 가는 전선(3인칭에서는 카메라 앞을 지나 화면을 가르므로 숨긴다)  p 바닥에 번지는 불빛(밤)
 *  색은 전부 정점 색이라 재질을 새로 만들 필요가 없다. 벽돌색 벽에는 벽돌 무늬, 회색 바닥에는 아스팔트 무늬가 셰이더(engine.js txGo)에서 자동으로 입혀진다.
 */
(function(){
'use strict';
var SS=window.SS, T=window.THREE; if(!SS||!T||!window.G3) return; var K=SS.K, PI=Math.PI;
/* ───────── 재질 ───────── */
var MT=null, NT=0; SS.mats=function(){ if(MT) return MT; function std(o){ var m=new T.MeshStandardMaterial(Object.assign({color:0xffffff,vertexColors:true,roughness:.95,metalness:0},o)); return G3.curveMat(m); }
  MT={ m:std({}), r:std({roughness:.96}), k:std({roughness:.42,metalness:.25}), g:std({roughness:.12,metalness:.1}), w:std({roughness:.2,emissive:0xffc27a,emissiveIntensity:0}), e:G3.curveMat(new T.MeshBasicMaterial({color:0xffffff,vertexColors:true})), t:std({roughness:.7,side:T.FrontSide}), x:G3.curveMat(new T.MeshBasicMaterial({color:0xffffff,vertexColors:true})), p:G3.curveMat(new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6})) };
  /* 바닥 불빛 그림: 가운데가 밝고 가장자리로 사라진다 */ var pc=document.createElement('canvas'); pc.width=pc.height=64; var px=pc.getContext('2d'), pg=px.createRadialGradient(32,32,1,32,32,31); pg.addColorStop(0,'#fff'); pg.addColorStop(.45,'#777'); pg.addColorStop(1,'#000'); px.fillStyle=pg; px.fillRect(0,0,64,64); MT.p.map=new T.CanvasTexture(pc);
  MT.m._txs=2; MT.m._tx.value=2; MT.r._txs=3; MT.r._tx.value=3; ['k','g','w','t','x','p'].forEach(function(k){ MT[k]._txs=9; });   /* 9 = texmap 이 건드리지 않게 */
  SS.setNight(NT); return MT; };
SS.setNight=function(n){ NT=n; if(!MT) return; MT.w.emissiveIntensity=.85*n; MT.e.color.setScalar(.82+.38*n); MT.t.emissiveIntensity=.55*n; MT.p.opacity=.42*n; MT.p.visible=n>.02; };
/* 간판 그림 한 장(간판 담당이 준비): SS.setAtlas(canvas) */
SS.setAtlas=function(cv){ var t=new T.CanvasTexture(cv); t.encoding=T.sRGBEncoding; t.anisotropy=4; t.generateMipmaps=true; t.minFilter=T.LinearMipmapLinearFilter; var m=SS.mats().t; m.map=t; m.emissive=new T.Color(0xffffff); m.emissiveMap=t; m.emissiveIntensity=.55*NT; m.needsUpdate=true; return t; };
/* 바닥 불빛 한 장(밤에만). 중심 (x,z), 폭 w × 깊이 d. 둥근 땅을 따라 휘도록 넷으로 나눈다 */
SS.pool=function(B,c,x,y,z,w,d){ for(var i=0;i<2;i++) for(var j=0;j<2;j++){ var a=x-w/2+i*w/2, b=z-d/2+j*d/2; B.quad('p',c,[a,y,b+d/2],[a+w/2,y,b+d/2],[a+w/2,y,b],[a,y,b],[i/2,j/2+.5,i/2+.5,j/2]); } };
/* ───────── 늘어나는 배열 묶음 ───────── */
function Buf(uv){ this.n=0; this.ni=0; this.p=new Float32Array(3072); this.q=new Int8Array(4096); this.c=new Uint8Array(4096); this.i=new Uint32Array(6144); this.uv=uv?new Float32Array(2048):null; }
Buf.prototype.need=function(v,i){ function g(a,n){ if(a.length>=n) return a; var b=new a.constructor(Math.max(n,a.length*2)); b.set(a); return b; } this.p=g(this.p,(this.n+v)*3); this.q=g(this.q,(this.n+v)*4); this.c=g(this.c,(this.n+v)*4); this.i=g(this.i,this.ni+i); if(this.uv) this.uv=g(this.uv,(this.n+v)*2); };
/* ───────── 빌더 ───────── */
function Builder(){ this.s={}; this.X=0; this.Y=0; this.Z=0; this.c=1; this.d=0; this.st='-'; this.cnt={}; }
var BP=Builder.prototype; SS.Builder=Builder;
/* 단계 이름(01_mass …). 삼각형 수를 단계별로 센다. SS.only 로 고른 단계만 짓게 할 수도 있다(담당별 확인용) */
BP.stage=function(n){ this.st=n; this.off=SS.only?!SS.only(n):false; return this; };
/* 자리 잡기: 이 뒤의 좌표는 (x,y,z)에서 yaw 돌린 자리 기준 */
BP.at=function(x,y,z,yaw){ this.X=x; this.Y=y; this.Z=z; this.c=Math.cos(yaw||0); this.d=Math.sin(yaw||0); return this; };
/* 필지 앞면 가운데 바닥에 자리 잡는다: +x 앞면을 따라, −z 길 쪽, +z 건물 안쪽 */
BP.lot=function(o){ return this.at(o.x,K.Y+K.CURB,o.z,o.yaw); };
BP.buf=function(k){ return this.s[k]||(this.s[k]=new Buf(k==='t'||k==='p')); };
function rgb(h){ return [(h>>16)&255,(h>>8)&255,h&255]; }
BP.v=function(b,x,y,z,nx,ny,nz,R,G,Bl,u,w){ var n=b.n++, c=this.c, d=this.d, i=n*3; b.p[i]=this.X+x*c+z*d; b.p[i+1]=this.Y+y; b.p[i+2]=this.Z-x*d+z*c; i=n*4; b.q[i]=(nx*c+nz*d)*127; b.q[i+1]=ny*127; b.q[i+2]=(-nx*d+nz*c)*127; b.c[i]=R; b.c[i+1]=G; b.c[i+2]=Bl; b.c[i+3]=255; if(b.uv){ b.uv[n*2]=u||0; b.uv[n*2+1]=w||0; } return n; };
/* 네모 면: 네 점은 앞에서 보아 반시계 방향. uv=[u0,v0,u1,v1] (t 슬롯: a=왼아래 b=오른아래 c=오른위 d=왼위, v 는 아래가 0) */
BP.quad=function(k,col,a,b,c,d,uv){ if(this.off) return this; var x1=b[0]-a[0],y1=b[1]-a[1],z1=b[2]-a[2],x2=d[0]-a[0],y2=d[1]-a[1],z2=d[2]-a[2], nx=y1*z2-z1*y2, ny=z1*x2-x1*z2, nz=x1*y2-y1*x2, l=Math.hypot(nx,ny,nz); if(l<1e-7){ x1=c[0]-b[0]; y1=c[1]-b[1]; z1=c[2]-b[2]; nx=y1*z2-z1*y2; ny=z1*x2-x1*z2; nz=x1*y2-y1*x2; l=Math.hypot(nx,ny,nz); if(l<1e-7) return this; } nx/=l; ny/=l; nz/=l;
  var B=this.buf(k), C=rgb(col); B.need(4,6); uv=uv||[0,0,1,1]; var n=this.v(B,a[0],a[1],a[2],nx,ny,nz,C[0],C[1],C[2],uv[0],uv[1]); this.v(B,b[0],b[1],b[2],nx,ny,nz,C[0],C[1],C[2],uv[2],uv[1]); this.v(B,c[0],c[1],c[2],nx,ny,nz,C[0],C[1],C[2],uv[2],uv[3]); this.v(B,d[0],d[1],d[2],nx,ny,nz,C[0],C[1],C[2],uv[0],uv[3]); var I=B.i,q=B.ni; I[q]=n; I[q+1]=n+1; I[q+2]=n+2; I[q+3]=n; I[q+4]=n+2; I[q+5]=n+3; B.ni+=6; this.cnt[this.st]=(this.cnt[this.st]||0)+2; return this; };
BP.tri=function(k,col,a,b,c){ if(this.off) return this; var x1=b[0]-a[0],y1=b[1]-a[1],z1=b[2]-a[2],x2=c[0]-a[0],y2=c[1]-a[1],z2=c[2]-a[2], nx=y1*z2-z1*y2, ny=z1*x2-x1*z2, nz=x1*y2-y1*x2, l=Math.hypot(nx,ny,nz); if(l<1e-7) return this; nx/=l; ny/=l; nz/=l; var B=this.buf(k), C=rgb(col); B.need(3,3); var n=this.v(B,a[0],a[1],a[2],nx,ny,nz,C[0],C[1],C[2]); this.v(B,b[0],b[1],b[2],nx,ny,nz,C[0],C[1],C[2]); this.v(B,c[0],c[1],c[2],nx,ny,nz,C[0],C[1],C[2]); B.i[B.ni++]=n; B.i[B.ni++]=n+1; B.i[B.ni++]=n+2; this.cnt[this.st]=(this.cnt[this.st]||0)+1; return this; };
/* 상자: 가운데 (x,z)·바닥 y0, 크기 w(좌우) h d(앞뒤). opt.ry 돌림, opt.no='bdf…' 뺄 면(f −z 앞, b +z 뒤, l −x, r +x, t 위, d 아래). 아래는 기본으로 뺀다(opt.bot 로 넣음) */
BP.box=function(k,col,x,y0,z,w,h,d,opt){ if(this.off) return this; opt=opt||{}; var a=w/2,b=d/2,t=y0+h,no=opt.no||'',me=this, c=1,s=0; if(opt.ry){ c=Math.cos(opt.ry); s=Math.sin(opt.ry); } function P(u,y,v){ return [x+u*c+v*s,y,z-u*s+v*c]; }
  if(no.indexOf('f')<0) me.quad(k,col,P(a,y0,-b),P(-a,y0,-b),P(-a,t,-b),P(a,t,-b)); if(no.indexOf('b')<0) me.quad(k,col,P(-a,y0,b),P(a,y0,b),P(a,t,b),P(-a,t,b));
  if(no.indexOf('l')<0) me.quad(k,col,P(-a,y0,-b),P(-a,y0,b),P(-a,t,b),P(-a,t,-b)); if(no.indexOf('r')<0) me.quad(k,col,P(a,y0,b),P(a,y0,-b),P(a,t,-b),P(a,t,b));
  if(no.indexOf('t')<0) me.quad(k,opt.top!=null?opt.top:col,P(-a,t,b),P(a,t,b),P(a,t,-b),P(-a,t,-b)); if(opt.bot) me.quad(k,col,P(-a,y0,-b),P(a,y0,-b),P(a,y0,b),P(-a,y0,b)); return this; };
/* 선 원기둥: 바닥 가운데 (x,y0,z), 아래/위 반지름 */
BP.cyl=function(k,col,x,y0,z,r0,h,r1,seg,opt){ if(this.off) return this; r1=r1==null?r0:r1; seg=seg||8; opt=opt||{}; for(var i=0;i<seg;i++){ var a=i/seg*2*PI, b=(i+1)/seg*2*PI, ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b); this.quad(k,col,[x+cb*r0,y0,z+sb*r0],[x+ca*r0,y0,z+sa*r0],[x+ca*r1,y0+h,z+sa*r1],[x+cb*r1,y0+h,z+sb*r1]); if(!opt.open&&r1>.001) this.tri(k,opt.top!=null?opt.top:col,[x,y0+h,z],[x+cb*r1,y0+h,z+sb*r1],[x+ca*r1,y0+h,z+sa*r1]); } return this; };
/* 휜 관·전선: 점을 따라 네모(seg=4) 단면 */
BP.tube=function(k,col,pts,r,seg){ if(this.off) return this; seg=seg||4; var pr=null, i, j; for(i=0;i<pts.length;i++){ var a=pts[Math.max(0,i-1)], b=pts[Math.min(pts.length-1,i+1)], dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1; dx/=l;dy/=l;dz/=l; var ux,uy,uz; if(Math.abs(dy)>.95){ ux=1;uy=0;uz=0; } else { l=Math.hypot(dx,dz); ux=-dz/l;uy=0;uz=dx/l; } var vx=dy*uz-dz*uy, vy=dz*ux-dx*uz, vz=dx*uy-dy*ux, ring=[]; for(j=0;j<seg;j++){ var t=j/seg*2*PI+PI/4, c=Math.cos(t)*r, s=Math.sin(t)*r; ring.push([pts[i][0]+ux*c+vx*s,pts[i][1]+uy*c+vy*s,pts[i][2]+uz*c+vz*s]); } if(pr) for(j=0;j<seg;j++){ var q=(j+1)%seg; this.quad(k,col,pr[q],pr[j],ring[j],ring[q]); } pr=ring; } return this; };
/* 앞벽: z=z0 평면에 서는 벽(바깥 −z). holes:[{x 왼쪽,y 아래,w,h,arch?:아치 높이}] 만큼 뚫고 두께 th 만큼 안쪽 옆면을 댄다. 유리는 직접 z0+th*.8 쯤에 놓는다. 구멍끼리 겹치면 안 된다 */
BP.wall=function(k,col,x0,y0,w,h,z0,th,holes,rev){ if(this.off) return this; var me=this, xs=[x0,x0+w], ys=[y0,y0+h], i, j; rev=rev==null?col:rev; holes=holes||[]; holes.forEach(function(q){ xs.push(q.x,q.x+q.w); ys.push(q.y,q.y+q.h); }); function u(a,lo,hi){ return a.filter(function(v){ return v>=lo-1e-6&&v<=hi+1e-6; }).sort(function(p,q){ return p-q; }).filter(function(v,n,l){ return !n||v-l[n-1]>1e-4; }); } xs=u(xs,x0,x0+w); ys=u(ys,y0,y0+h);
  /* 줄(y)마다 이어지는 칸을 하나로 합쳐 면 수를 줄인다 */ for(j=0;j+1<ys.length;j++){ var my=(ys[j]+ys[j+1])/2, run=null; for(i=0;i+1<=xs.length;i++){ var solid=false; if(i+1<xs.length){ var mx=(xs[i]+xs[i+1])/2; solid=!holes.some(function(q){ return mx>q.x&&mx<q.x+q.w&&my>q.y&&my<q.y+q.h; }); } if(solid){ if(run==null) run=xs[i]; } else if(run!=null){ me.quad(k,col,[xs[i],ys[j],z0],[run,ys[j],z0],[run,ys[j+1],z0],[xs[i],ys[j+1],z0]); run=null; } } }
  holes.forEach(function(q){ var a=q.x,b=q.x+q.w,c=q.y,d=q.y+q.h,z1=z0+th; me.quad(k,rev,[a,c,z1],[a,c,z0],[a,d,z0],[a,d,z1]); me.quad(k,rev,[b,c,z0],[b,c,z1],[b,d,z1],[b,d,z0]); me.quad(k,rev,[a,c,z0],[a,c,z1],[b,c,z1],[b,c,z0]); if(!q.arch) me.quad(k,rev,[a,d,z1],[a,d,z0],[b,d,z0],[b,d,z1]);
    else { /* 아치: 구멍 위쪽 arch 높이를 반타원으로 메운다 */ var n=8, cx=(a+b)/2, rx=q.w/2, ay=d-q.arch, pr=null; for(var s=0;s<=n;s++){ var t=PI*s/n, x=cx-Math.cos(t)*rx, y=ay+Math.sin(t)*q.arch; if(pr){ me.quad(k,col,[x,y,z0],[pr[0],pr[1],z0],[pr[0],d,z0],[x,d,z0]); me.quad(k,rev,[pr[0],pr[1],z1],[pr[0],pr[1],z0],[x,y,z0],[x,y,z1]); } pr=[x,y]; } } }); return this; };
/* 블록(반복 부재): SS.block(이름, fn(B,변형번호), 변형 수) 로 한 번 정의, B.put(이름,x,y,z,ry,크기,변형) 로 놓는다. 정의를 고치면 전부 바뀐다 */
var BL={}; SS.block=function(n,fn,nv){ BL[n]={fn:fn,nv:nv||1,c:[]}; };
SS.blockTris=function(n,v){ var b=blk(n,v||0), t=0; Object.keys(b.s).forEach(function(k){ t+=b.s[k].ni/3; }); return t; };
function blk(n,v){ var d=BL[n]; v=((v||0)%d.nv+d.nv)%d.nv; if(!d.c[v]){ var o=SS.only; SS.only=null; var b=new Builder(); d.fn(b,v); d.c[v]=b; SS.only=o; } return d.c[v]; }
BP.put=function(n,x,y,z,ry,sc,vr,tint){ if(this.off) return this; var b=blk(n,vr), me=this, c=Math.cos(ry||0), s=Math.sin(ry||0); sc=sc||1; Object.keys(b.s).forEach(function(k){ var S=b.s[k], D=me.buf(k), base=D.n, i; D.need(S.n,S.ni); for(i=0;i<S.n;i++){ var j=i*3, a=S.p[j]*sc, h=S.p[j+1]*sc, d=S.p[j+2]*sc, m=i*4, nx=S.q[m]/127, nz=S.q[m+2]/127, R=S.c[m],G=S.c[m+1],Q=S.c[m+2]; if(tint&&R===255&&G===0&&Q===255){ R=(tint>>16)&255; G=(tint>>8)&255; Q=tint&255; } me.v(D,x+a*c+d*s,y+h,z-a*s+d*c,nx*c+nz*s,S.q[m+1]/127,-nx*s+nz*c,R,G,Q,S.uv?S.uv[i*2]:0,S.uv?S.uv[i*2+1]:0); } for(i=0;i<S.ni;i++) D.i[D.ni+i]=S.i[i]+base; D.ni+=S.ni; me.cnt[me.st]=(me.cnt[me.st]||0)+S.ni/3; }); return this; };   /* 블록 안에서 0xff00ff 로 칠한 면은 tint 색으로 바뀐다 */
/* 색 살짝 어긋나게 */
SS.tint=function(h,a,r){ var k=1+(r()*2-1)*a, c=rgb(h); return c.map(function(v){ return Math.max(0,Math.min(255,Math.round(v*k+(r()*2-1)*a*30))); }).reduce(function(s,v){ return s*256+v; },0); };
SS.mix=function(a,b,k){ a=rgb(a); b=rgb(b); return a.map(function(v,i){ return Math.round(v+(b[i]-v)*k); }).reduce(function(s,v){ return s*256+v; },0); };
function mesh(k,b){ var g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(b.p.slice(0,b.n*3),3)); g.setAttribute('normal',new T.BufferAttribute(b.q.slice(0,b.n*4),4,true)); g.setAttribute('color',new T.BufferAttribute(b.c.slice(0,b.n*4),4,true)); if(b.uv) g.setAttribute('uv',new T.BufferAttribute(b.uv.slice(0,b.n*2),2)); g.setIndex(new T.BufferAttribute(b.n<65536?new Uint16Array(b.i.subarray(0,b.ni)):b.i.slice(0,b.ni),1)); var m=new T.Mesh(g,SS.mats()[k]); m.name='ss_'+k; m.matrixAutoUpdate=false; return m; }
SS.toGroup=function(B,name){ var g=new T.Group(); g.name=name||'ss'; Object.keys(B.s).forEach(function(k){ if(B.s[k].ni) g.add(mesh(k,B.s[k])); }); return g; };
/* ───────── 담당 모듈 ───────── */
SS.mods={}; SS.order=[]; SS.module=function(n,m){ m.name=n; if(!SS.mods[n]) SS.order.push(n); SS.mods[n]=m; };
/* ───────── 칸: 다가가면 자세히, 멀면 덩어리, 더 멀면 버린다 ───────── */
var C=40, NEAR=58, FAR=178, cells=null, root=null, cur=null; SS.R={near:NEAR,far:FAR,cell:C};
function index(){ cells={}; SS.order.forEach(function(n){ var M=SS.mods[n]; (M.units||[]).forEach(function(u){ var k=Math.floor(u.x/C)+','+Math.floor(u.z/C), c=cells[k]||(cells[k]={k:k,x:0,z:0,us:[],g:[null,null],lv:-1}); c.us.push([M,u]); }); }); Object.keys(cells).forEach(function(k){ var c=cells[k], p=k.split(','); c.x=(+p[0]+.5)*C; c.z=(+p[1]+.5)*C; }); }
function drop(c,l){ var g=c.g[l]; if(g){ root.remove(g); g.children.forEach(function(m){ m.geometry.dispose(); }); c.g[l]=null; } }
SS.stat={cells:0,tris:0,ms:0,maxms:0,stage:{},err:[]};
function start(c,l){ cur={c:c,l:l,i:0,B:new Builder(),ms:0}; }
function work(budget){ var t0=performance.now(); while(cur&&performance.now()-t0<budget){ var c=cur.c; if(cur.i<c.us.length){ var q=c.us[cur.i++]; cur.B.off=false; cur.B.at(0,0,0,0); try{ q[0].build(q[1],cur.B,cur.l===0); }catch(e){ if(SS.stat.err.length<20){ SS.stat.err.push(q[0].name+': '+(e&&e.stack||e)); console.warn('[ss_'+q[0].name+']',e); } } } else { var g=SS.toGroup(cur.B,'ss_cell'); drop(c,cur.l); c.g[cur.l]=g; g.visible=false; root.add(g); g.userData.cnt=cur.B.cnt; g.userData.tri=0; g.children.forEach(function(m){ g.userData.tri+=m.geometry.index.count/3; m.updateMatrixWorld(true); }); cur=null; break; } } var d=performance.now()-t0; SS.stat.ms=d; SS.stat.maxms=Math.max(SS.stat.maxms,d); }
/* 매 프레임 */
SS.tick=function(P,budget){ if(!root||!cells) return; var k, c, best=null, bd=1e9, bl=0, n=0, tr=0; for(k in cells){ c=cells[k]; var d=Math.max(0,Math.max(Math.abs(P.px-c.x),Math.abs(P.pz-c.z))-C/2), want=d<NEAR+(c.lv===0?10:0)?0:d<FAR+(c.lv===1?16:0)?1:-1; c.d=d; if(want<0){ if(c.lv!==-1){ drop(c,0); drop(c,1); c.lv=-1; } continue; }
    if(!c.g[want]&&!(cur&&cur.c===c&&cur.l===want)){ var s=d+(want===0?0:c.g[0]||c.g[1]?60:6); if(s<bd){ bd=s; best=c; bl=want; } }
    c.lv=want; var sh=c.g[want]?want:c.g[1-want]?1-want:-1; if(c.g[0]) c.g[0].visible=sh===0; if(c.g[1]) c.g[1].visible=sh===1; if(sh===1&&c.g[0]&&d>NEAR+24) drop(c,0); if(sh>=0){ n++; tr+=c.g[sh].userData.tri; } }
  SS.stat.cells=n; SS.stat.tris=tr; if(!cur&&best) start(best,bl); if(cur) work(budget||5); SS.idle=!cur&&!best; };
SS.attach=function(g){ root=g; index(); };
SS.prime=function(P){ for(var i=0;i<4000;i++){ SS.tick(P,1000); if(SS.idle) break; } };   /* 로딩 중·택시 도착·시험: 한꺼번에 짓기 */
SS.rebuild=function(){ if(!cells) return; for(var k in cells){ drop(cells[k],0); drop(cells[k],1); cells[k].lv=-1; } cur=null; for(var n in BL) BL[n].c=[]; index(); };
/* 단계별 삼각형(지금 보이는 칸) */ SS.report=function(){ var o={}; for(var k in cells) [0,1].forEach(function(l){ var g=cells[k].g[l]; if(g&&g.visible) for(var s in g.userData.cnt) o[s]=(o[s]||0)+g.userData.cnt[s]; }); return o; };
})();
