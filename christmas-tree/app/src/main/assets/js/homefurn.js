/* homefurn.js — 🛋️ 우리집 가구·가전 카탈로그 + 모델 빌더 + 방 배치 데이터 모델 + 인테리어 점수
 *  · 모델은 Three.js 프리미티브(둥근 모서리 박스·원기둥·구)를 직접 조합한 것. 실제 제품의 비율·색·질감 특징만 참고(docs/art/home_products.md).
 *  · 한 가구 = 재질별로 합쳐진 메시 몇 개(+ 움직이는 부품 노드). 재질·지오메트리는 전부 공유 캐시.
 *  · 좌표계: 가구 로컬 원점 = 바닥 발자국 중심, 앞(-z)이 카메라 쪽. 벽걸이는 벽면이 z=0, 몸통이 -z 쪽으로 나옴.
 *  · HOMEFURN.score(items,room) — 순수 함수(점수 공식은 docs/art/home_score.md).
 *  단위 m. 그리드 0.1m. */
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3) return;
var PI=Math.PI, HF=window.HOMEFURN={version:1};
var GRID=0.1, MAXITEMS=36;
HF.GRID=GRID; HF.MAXITEMS=MAXITEMS;

/* ───────── 색 도우미 ───────── */
function sh(c,k){ var r=(c>>16&255), g=(c>>8&255), b=(c&255); if(k<1){ r*=k; g*=k; b*=k; } else { k=k-1; r+=(255-r)*k; g+=(255-g)*k; b+=(255-b)*k; } r=Math.max(0,Math.min(255,r|0)); g=Math.max(0,Math.min(255,g|0)); b=Math.max(0,Math.min(255,b|0)); return (r<<16)|(g<<8)|b; }
function hsl(c){ var r=(c>>16&255)/255, g=(c>>8&255)/255, b=(c&255)/255, mx=Math.max(r,g,b), mn=Math.min(r,g,b), l=(mx+mn)/2, s=0, h=0, d=mx-mn; if(d>1e-6){ s=d/(1-Math.abs(2*l-1)); if(mx===r) h=((g-b)/d)%6; else if(mx===g) h=(b-r)/d+2; else h=(r-g)/d+4; h*=60; if(h<0) h+=360; } return {h:h,s:s,l:l}; }
HF.sh=sh; HF.hsl=hsl;

/* ───────── 재질·지오메트리 캐시 ───────── */
var MC={}, GC={};
function M(c,o){ o=o||{}; var k=c+'|'+(o.r==null?.8:o.r)+'|'+(o.m||0)+'|'+(o.e||0)+'|'+(o.ec==null?'':o.ec)+'|'+(o.o==null?1:o.o); var m=MC[k]; if(m) return m;
  m=G3.mat(c,{roughness:o.r!=null?o.r:.8,transparent:o.o!=null&&o.o<1,opacity:o.o==null?1:o.o}); if(o.m) m.metalness=o.m; if(o.e){ m.emissive=new T.Color(o.ec!=null?o.ec:c); m.emissiveIntensity=o.e; } if(o.o!=null&&o.o<1) m.depthWrite=false; MC[k]=m; return m; }
function mt(c){ return (typeof c==='object')?M(c.c,c):M(c); }
HF.M=M;
function stops(h,r){ if(r<=0.0005) return [-h,h]; var a=r*0.586; return [-h,-h+a,-h+r,h-r,h-a,h]; }
function rbGeo(w,h,d,r){ var key='rb'+w.toFixed(3)+'_'+h.toFixed(3)+'_'+d.toFixed(3)+'_'+r.toFixed(3); if(GC[key]) return GC[key];
  var hf=[w/2,h/2,d/2]; r=Math.min(r,hf[0]*.98,hf[1]*.98,hf[2]*.98); if(r<0.0005) r=0;
  var S=[stops(hf[0],r),stops(hf[1],r),stops(hf[2],r)], pos=[], nor=[], idx=[], base=0;
  for(var k=0;k<3;k++) for(var sg=-1;sg<=1;sg+=2){ var u=(k+1)%3, v=(k+2)%3, nu=S[u].length, nv=S[v].length, start=base;
    for(var j=0;j<nv;j++) for(var i=0;i<nu;i++){ var p=[0,0,0]; p[k]=sg*hf[k]; p[u]=S[u][i]; p[v]=S[v][j]; var q=[0,0,0], dir=[0,0,0], L=0, c;
      for(c=0;c<3;c++){ q[c]=Math.max(-hf[c]+r,Math.min(hf[c]-r,p[c])); dir[c]=p[c]-q[c]; L+=dir[c]*dir[c]; } L=Math.sqrt(L);
      if(r>0&&L>1e-6){ for(c=0;c<3;c++){ dir[c]/=L; p[c]=q[c]+dir[c]*r; } } else { dir=[0,0,0]; dir[k]=sg; }
      pos.push(p[0],p[1],p[2]); nor.push(dir[0],dir[1],dir[2]); base++; }
    // 면 방향(바깥쪽) 맞추기
    var a0=start, a1=start+1, a2=start+nu, P=pos, n0=[P[a1*3]-P[a0*3],P[a1*3+1]-P[a0*3+1],P[a1*3+2]-P[a0*3+2]], n1=[P[a2*3]-P[a0*3],P[a2*3+1]-P[a0*3+1],P[a2*3+2]-P[a0*3+2]];
    var cx=n0[1]*n1[2]-n0[2]*n1[1], cy=n0[2]*n1[0]-n0[0]*n1[2], cz=n0[0]*n1[1]-n0[1]*n1[0], cr=[cx,cy,cz], flip=(cr[k]*sg)<0;
    for(j=0;j<nv-1;j++) for(i=0;i<nu-1;i++){ var a=start+j*nu+i, b=a+1, cc=a+nu, dd=cc+1; if(!flip) idx.push(a,b,cc,b,dd,cc); else idx.push(a,cc,b,b,cc,dd); } }
  var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new T.Float32BufferAttribute(nor,3)); g.setIndex(idx); g.computeBoundingSphere(); GC[key]=g; return g; }
function cyGeo(rt,rb,h,seg){ var k='cy'+rt.toFixed(3)+'_'+rb.toFixed(3)+'_'+h.toFixed(3)+'_'+seg; return GC[k]||(GC[k]=new T.CylinderGeometry(rt,rb,h,seg||14)); }
function spGeo(r){ var k='sp'+r.toFixed(3); return GC[k]||(GC[k]=new T.SphereGeometry(r,14,10)); }
function toGeo(R,r){ var k='to'+R.toFixed(3)+'_'+r.toFixed(3); return GC[k]||(GC[k]=new T.TorusGeometry(R,r,6,24)); }
function plGeo(w,h){ var k='pl'+w.toFixed(3)+'_'+h.toFixed(3); return GC[k]||(GC[k]=new T.PlaneGeometry(w,h)); }
HF.geo={rb:rbGeo,cy:cyGeo,sp:spGeo,to:toGeo,pl:plGeo};

/* ───────── 빌더: 재질별로 합쳐 드로우콜 최소화 ───────── */
function Builder(){ this.parts=[]; this.nodes={}; this.root=new T.Group(); this.own=[]; }
var _m4=new T.Matrix4(), _q=new T.Quaternion(), _e=new T.Euler(), _v=new T.Vector3(), _s=new T.Vector3(), _n3=new T.Matrix3();
Builder.prototype.add=function(geo,mat,x,y,z,o){ o=o||{}; _e.set(o.rx||0,o.ry||0,o.rz||0); _q.setFromEuler(_e); _m4.compose(_v.set(x,y,z),_q,_s.set(o.sx==null?1:o.sx,o.sy==null?1:o.sy,o.sz==null?1:o.sz)); this.parts.push({g:geo,m:mat,x:_m4.clone()}); };
Builder.prototype.b=function(w,h,d,c,x,yb,z,r,o){ this.add(rbGeo(w,h,d,r==null?0.012:r),mt(c),x,yb+h/2,z,o); };
Builder.prototype.c=function(rt,rb,h,c,x,yb,z,o){ this.add(cyGeo(rt,rb,h,(o&&o.seg)||14),mt(c),x,yb+h/2,z,o); };
Builder.prototype.s=function(r,c,x,y,z,o){ this.add(spGeo(r),mt(c),x,y,z,o); };
Builder.prototype.t=function(R,r,c,x,y,z,o){ this.add(toGeo(R,r),mt(c),x,y,z,o); };
Builder.prototype.p=function(w,h,c,x,y,z,o){ this.add(plGeo(w,h),mt(c),x,y,z,o); };
/* 움직이는 부품 묶음 */
Builder.prototype.node=function(name,x,y,z,parent){ var g=new T.Group(); g.position.set(x||0,y||0,z||0); (parent||this.root).add(g); this.nodes[name]=g; return g; };
function nm(g,geo,mat,x,y,z,o){ o=o||{}; var m=new T.Mesh(geo,mat); m.position.set(x,y,z); if(o.rx||o.ry||o.rz) m.rotation.set(o.rx||0,o.ry||0,o.rz||0); if(o.sx!=null||o.sy!=null||o.sz!=null) m.scale.set(o.sx==null?1:o.sx,o.sy==null?1:o.sy,o.sz==null?1:o.sz); g.add(m); return m; }
Builder.prototype.nb=function(g,w,h,d,c,x,yc,z,r,o){ return nm(g,rbGeo(w,h,d,r==null?0.012:r),mt(c),x,yc,z,o); };
Builder.prototype.nc=function(g,rt,rb,h,c,x,yc,z,o){ return nm(g,cyGeo(rt,rb,h,(o&&o.seg)||14),mt(c),x,yc,z,o); };
Builder.prototype.ns=function(g,r,c,x,y,z,o){ return nm(g,spGeo(r),mt(c),x,y,z,o); };
Builder.prototype.np=function(g,w,h,mat,x,y,z,o){ return nm(g,plGeo(w,h),mat,x,y,z,o); };
Builder.prototype.done=function(){ var by={}, k, i, p, out=this.root;
  for(i=0;i<this.parts.length;i++){ p=this.parts[i]; (by[p.m.uuid]||(by[p.m.uuid]={m:p.m,l:[]})).l.push(p); }
  for(k in by){ var L=by[k].l, nv=0, ni=0; for(i=0;i<L.length;i++){ nv+=L[i].g.attributes.position.count; ni+=L[i].g.index.count; }
    var P=new Float32Array(nv*3), N=new Float32Array(nv*3), I=nv>65000?new Uint32Array(ni):new Uint16Array(ni), vo=0, io=0;
    for(i=0;i<L.length;i++){ var g=L[i].g, pa=g.attributes.position, na=g.attributes.normal, m4=L[i].x; _n3.getNormalMatrix(m4);
      for(var j=0;j<pa.count;j++){ _v.fromBufferAttribute(pa,j).applyMatrix4(m4); P[(vo+j)*3]=_v.x; P[(vo+j)*3+1]=_v.y; P[(vo+j)*3+2]=_v.z; _v.fromBufferAttribute(na,j).applyMatrix3(_n3).normalize(); N[(vo+j)*3]=_v.x; N[(vo+j)*3+1]=_v.y; N[(vo+j)*3+2]=_v.z; }
      var ix=g.index.array; for(j=0;j<ix.length;j++) I[io+j]=ix[j]+vo; vo+=pa.count; io+=ix.length; }
    var bg=new T.BufferGeometry(); bg.setAttribute('position',new T.BufferAttribute(P,3)); bg.setAttribute('normal',new T.BufferAttribute(N,3)); bg.setIndex(new T.BufferAttribute(I,1)); bg.computeBoundingSphere();
    var me=new T.Mesh(bg,by[k].m); me.userData.merged=true; out.add(me); this.own.push(bg); }
  this.parts=null; out.userData.nodes=this.nodes; out.userData.own=this.own; return out; };
HF.Builder=Builder;

/* ───────── 공용 글로우·스크린 ───────── */
var WARM=0xffd99a;
function glowMat(c,i){ return M(c,{r:.5,e:i==null?.9:i,ec:c}); }
var SCR_OFF=M(0x14171c,{r:.25,m:.2});
function mkScreen(w,h){ var cv=document.createElement('canvas'); cv.width=128; cv.height=Math.max(32,Math.round(128*h/w)); var tx=new T.CanvasTexture(cv); if(T.sRGBEncoding) tx.encoding=T.sRGBEncoding; var m=new T.MeshBasicMaterial({map:tx}); return {cv:cv,tx:tx,mat:m,t:0}; }
function drawScr(s,kind,t){ var g=s.cv.getContext('2d'), W=s.cv.width, H=s.cv.height, i;
  if(kind==='pc'){ g.fillStyle='#1d2433'; g.fillRect(0,0,W,H); for(i=0;i<7;i++){ g.fillStyle=['#7fd1ff','#ffd27f','#b8f0a0','#f2a6c8'][i%4]; var ln=(18+((i*37+Math.floor(t*2))%50)); g.fillRect(8+(i%3)*6,8+i*(H-14)/7,ln,3); }
    g.fillStyle='#2d3a55'; g.fillRect(W*.62,6,W*.34,H*.5); g.fillStyle='#7fd1ff'; g.fillRect(W*.62,H*.55,W*.34,3); }
  else { var gr=g.createLinearGradient(0,0,W,H); gr.addColorStop(0,'hsl('+((t*30)%360)+',70%,62%)'); gr.addColorStop(1,'hsl('+((t*30+90)%360)+',70%,52%)'); g.fillStyle=gr; g.fillRect(0,0,W,H);
    g.fillStyle='rgba(255,255,255,.85)'; g.beginPath(); g.arc(W*(.2+.6*((t*.15)%1)),H*.62,H*.16,0,6.283); g.fill(); g.fillStyle='rgba(255,255,255,.5)'; g.fillRect(W*.08,H*.78,W*.5,3); g.fillStyle='#ffe27a'; g.beginPath(); g.arc(W*.82,H*.22,H*.1,0,6.283); g.fill(); }
  s.tx.needsUpdate=true; }

/* ───────── 카탈로그 정의 ───────── */
var CATS=[['sleep','🛏️','침대'],['store','🗄️','수납'],['work','🪑','책상·의자'],['living','🛋️','거실'],['appl','🔌','가전'],['light','💡','조명'],['fabric','🧶','러그·커튼'],['deco','🪴','소품'],['pet','🐶','반려견']];
HF.CATS=CATS;
var DEFS=[], BY={};
function def(o){ o.mount=o.mount||'floor'; o.vs=o.vs||[['기본',0xe3c8a0,0xcdb08a,0xffffff]]; if(o.mount==='wall') o.wy=o.wy==null?1.2:o.wy; DEFS.push(o); BY[o.id]=o; return o; }
var OAK=0xe3c8a0, WAL=0x8a5a3c, WHT=0xf3f1ec, CHR=0x3c3f45, GRY=0x9aa0a6, STL=0xc9ced3;
var P_PINK=0xf4c6cf, P_SAGE=0xa9c7a6, P_SKY=0xa9c8e6, P_NAVY=0x2f4a6b, P_CRM=0xf2e8d5, P_MUS=0xe3b64b, P_TER=0xcf7f5d, P_LAV=0xc5b5e0, P_SLATE=0x6f7f95;
function VS(){ return Array.prototype.slice.call(arguments); }
var WOODV=VS(['오크',OAK,0xcdb08a,WHT],['화이트',WHT,0xdcd8cf,GRY],['월넛',WAL,0x6b432b,CRM()]);
function CRM(){ return P_CRM; }

/* 침대 */
function bed(B,v,w,d){ d=d||2.0; B.b(w,.22,d,v[2],0,.1,0,.02); [-1,1].forEach(function(sx){ [-1,1].forEach(function(sz){ B.b(.06,.1,.06,sh(v[2],.8),sx*(w/2-.05),0,sz*(d/2-.05),.01); }); });
  B.b(w+.02,.9,.07,v[2],0,.1,d/2-.035,.03); B.b(w+.02,.28,.06,v[2],0,.1,-d/2+.03,.02);
  B.b(w-.06,.2,d-.14,0xf7f3eb,0,.32,0,.05); var np=w>1.2?2:1; for(var i=0;i<np;i++){ B.b(np>1?.62:.5,.13,.36,0xffffff,np>1?(i?.42:-.42):0,.52,d/2-.32,.06); B.b(.3,.02,.2,v[1],np>1?(i?.42:-.42):0,.645,d/2-.32,.01); }
  B.b(w-.02,.1,d*.64,v[1],0,.5,-d*.1,.045); B.b(w-.02,.11,.22,sh(v[1],.88),0,.505,d*.22,.04); B.b(w-.04,.02,.05,sh(v[1],1.35),0,.605,-d*.38,.01); }
def({id:'bed1',ko:'싱글 침대(헤드보드형)',cat:'sleep',e:'🛏️',w:1.05,d:2.09,h:1.0,vs:VS(['핑크',P_PINK,0xfff4ec,OAK],['스카이',P_SKY,0xeef3f8,WHT],['그레이',0x8a93a0,0xe9edf2,CHR],['세이지',P_SAGE,0xf4f1e6,OAK]),build:function(B,v){ bed(B,v,1.03,2.09); }});
def({id:'bed2',ko:'퀸 침대(수납형)',cat:'sleep',e:'🛌',w:1.6,d:2.05,h:1.0,vs:VS(['네이비',P_NAVY,0xe8edf4,WHT],['크림',P_CRM,0xd9c9b2,OAK],['라벤더',P_LAV,0xf1eef8,WHT]),build:function(B,v){ bed(B,v,1.6); }});
def({id:'night',ko:'협탁(서랍 1단)',cat:'sleep',e:'🗄️',w:.4,d:.4,h:.5,vs:WOODV,build:function(B,v){ B.b(.4,.04,.4,v[1],0,.46,0,.012); B.b(.36,.36,.36,v[1],0,.1,0,.01); [-1,1].forEach(function(s){ B.b(.04,.1,.04,sh(v[1],.7),s*.16,0,.16,.005); B.b(.04,.1,.04,sh(v[1],.7),s*.16,0,-.16,.005); }); B.b(.32,.14,.02,sh(v[1],.93),0,.24,-.19,.012); B.c(.02,.02,.025,0xb8b2a6,0,.28,-.2,{rx:PI/2}); B.b(.32,.1,.02,sh(v[1],.9),0,.1,-.19,.012); }});

/* 수납 */
def({id:'ward2',ko:'2도어 옷장',cat:'store',e:'🚪',w:1.0,d:.6,h:2.01,vs:WOODV,build:function(B,v){ B.b(1,2,.56,sh(v[1],.9),0,0,.01,.01); B.b(.48,1.86,.02,v[1],-.245,.07,-.29,.01); B.b(.48,1.86,.02,v[1],.245,.07,-.29,.01); B.b(.03,.28,.03,STL,-.04,.95,-.31,.008); B.b(.03,.28,.03,STL,.04,.95,-.31,.008); B.b(1.0,.04,.6,sh(v[1],1.08),0,1.97,0,.01); B.b(.98,.06,.5,sh(v[1],.7),0,0,-.02,0); }});
def({id:'ward3',ko:'슬라이딩 옷장(거울 문)',cat:'store',e:'🪞',w:1.5,d:.62,h:2.0,vs:VS(['화이트',WHT,0xdcd8cf],['오크',OAK,0xcdb08a],['그레이',0x8d9399,0x6b7077]),build:function(B,v){ B.b(1.5,2,.6,sh(v[1],.92),0,0,.01,.01); [-1,0,1].forEach(function(i){ B.b(.48,1.9,.02,i===1?0xcfe2ea:v[1],i*.5,.06,-.31+(i===0?.012:0),.008); }); B.b(.02,1.8,.02,STL,-.25,.1,-.33,0); B.b(.02,1.8,.02,STL,.25,.1,-.33,0); B.b(1.52,.04,.62,sh(v[1],1.06),0,1.98,0,.01); }});
def({id:'books',ko:'오픈 책장(5단)',cat:'store',e:'📚',w:.8,d:.28,h:2.02,vs:WOODV,build:function(B,v){ B.b(.04,2.02,.28,v[1],-.38,0,0,.006); B.b(.04,2.02,.28,v[1],.38,0,0,.006); B.b(.72,1.92,.01,sh(v[1],.85),0,.05,.135,0);
  var BK=[0xc9473d,0x4f7fb0,0xe9bb3c,0x6f9f70,0x8d6746,0x7d5cab,0xe9a6b8,0x2f4569,0xeee6d6]; for(var s=0;s<6;s++){ B.b(.74,.03,.28,v[1],0,.03+s*.392,0,.005); if(s<5){ var x=-.33, n=0; while(x<.3){ var bw=.04+((s*5+n*3)%4)*.012, bh=.22+((s+n*2)%3)*.04; B.b(bw,bh,.2,BK[(s*3+n*5)%9],x+bw/2,.06+s*.392,.02,.004); x+=bw+.008; n++; if(n>11) break; } } } }});
def({id:'cube',ko:'큐브 수납장(2×2)',cat:'store',e:'🧺',w:.77,d:.39,h:.77,vs:WOODV,build:function(B,v){ var c=v[1]; B.b(.03,.77,.39,c,-.37,0,0,.006); B.b(.03,.77,.39,c,.37,0,0,.006); B.b(.77,.03,.39,c,0,.74,0,.006); B.b(.77,.03,.39,c,0,0,0,.006); B.b(.71,.03,.39,c,0,.37,0,.006); B.b(.03,.71,.39,c,0,.03,0,.006); B.b(.71,.71,.01,sh(c,.82),0,.03,.19,0);
  B.b(.3,.26,.3,v[2],-.18,.07,-.0,.03); B.b(.3,.03,.3,sh(v[2],.8),-.18,.33,0,.01); [0xc9473d,0x4f7fb0,0xe9bb3c].forEach(function(k,i){ B.b(.05,.27,.2,k,.1+i*.06,.4,.02,.004); }); B.b(.28,.3,.28,sh(v[2],1.05),.18,.07,0,.03); B.b(.3,.05,.3,0xf1ece0,-.18,.43,0,.02); B.b(.28,.22,.02,sh(v[2],.9),.18,.43,-.15,.01); }});
def({id:'dresser',ko:'6단 서랍장',cat:'store',e:'🗃️',w:.8,d:.48,h:1.23,vs:WOODV,build:function(B,v){ B.b(.8,1.23,.46,sh(v[1],.9),0,0,0,.012); for(var i=0;i<6;i++){ B.b(.72,.175,.02,v[1],0,.05+i*.19,-.23,.01); B.b(.18,.02,.02,STL,0,.13+i*.19,-.245,.005); } B.b(.8,.03,.48,sh(v[1],1.08),0,1.2,0,.01); }});
def({id:'tvstand',ko:'낮은 거실장',cat:'store',e:'📺',w:1.6,d:.35,h:.36,vs:WOODV,build:function(B,v){ B.b(1.6,.03,.35,v[1],0,.33,0,.01); B.b(1.6,.27,.33,sh(v[1],.93),0,.06,0,.01); [-1,1].forEach(function(s){ B.b(.04,.06,.04,sh(v[1],.65),s*.74,0,.12,.005); B.b(.04,.06,.04,sh(v[1],.65),s*.74,0,-.12,.005); }); [-.52,0,.52].forEach(function(x,i){ B.b(.5,.24,.02,i===1?sh(v[1],1.06):v[1],x,.08,-.17,.01); B.b(.1,.02,.02,STL,x,.26,-.185,.004); }); }});
def({id:'cart',ko:'전자레인지 선반(렌지대)',cat:'store',e:'🍱',w:.6,d:.4,h:.9,act:'micro',vs:VS(['화이트',WHT,0xd9d5cc],['블랙',CHR,0x23252a],['오크',OAK,0xcdb08a]),build:function(B,v){ [-1,1].forEach(function(sx){ [-1,1].forEach(function(sz){ B.b(.04,.9,.04,STL,sx*.28,0,sz*.18,.006); }); }); B.b(.6,.03,.4,v[1],0,.3,0,.006); B.b(.6,.03,.4,v[1],0,.88,0,.006); B.b(.6,.03,.4,v[1],0,.05,0,.006); B.b(.56,.28,.3,v[2],0,.06,.03,.01);
  B.b(.49,.275,.37,0xdfe3e6,0,.33,.015,.015); B.b(.34,.2,.02,0x1b1d22,-.04,.37,-.175,.01); B.b(.09,.2,.02,sh(0xdfe3e6,.9),.2,.37,-.175,.01); var tr=B.node('tray',-.04,.34,-.01); B.nc(tr,.1,.1,.01,0xcfe8f0,0,0,0,{seg:16}); B.b(.3,.2,.02,0x1b1d22,-.04,.43,-.0,0); var lt=B.node('lit',-.04,.42,-.14); B.nb(lt,.3,.18,.01,0xffe9b8,0,0,0,.01).material=glowMat(0xffe9b8,0); lt.visible=false; B.nodes.litMat=lt.children[0]; }});

/* 책상·의자 */
def({id:'desk',ko:'공부 책상(서랍형)',cat:'work',e:'📝',w:1.05,d:.5,h:.82,vs:WOODV,build:function(B,v){ B.b(1.05,.04,.5,v[1],0,.71,0,.012); [-1,1].forEach(function(s){ B.b(.04,.71,.04,STL,s*.5,0,-.21,.006); }); B.b(.04,.71,.04,STL,-.5,0,.21,.006); B.b(.34,.52,.46,sh(v[1],.92),.3,.19,0,.01); for(var i=0;i<3;i++){ B.b(.3,.15,.02,v[1],.3,.21+i*.17,-.235,.008); B.b(.1,.02,.02,STL,.3,.29+i*.17,-.25,.004); } B.b(.04,.71,.04,STL,.5,0,.21,.006); B.b(.04,.1,.42,sh(v[1],.9),0,.6,0,.006);
  B.b(.3,.03,.2,0xe8e2d6,-.28,.75,.08,.006); B.b(.2,.07,.14,0x6f9f70,-.12,.75,.15,.01); }});
def({id:'pcdesk',ko:'컴퓨터 책상(모니터 세트)',cat:'work',e:'🖥️',w:1.4,d:.65,h:1.3,act:'pc',vs:VS(['화이트',WHT,0xcfcbc2],['블랙',0x2b2d31,0x15161a],['오크',OAK,0xcdb08a]),build:function(B,v){ B.b(1.4,.04,.65,v[1],0,.7,0,.012); [-1,1].forEach(function(s){ B.b(.04,.7,.62,sh(v[1],.9),s*.66,0,0,.006); }); B.b(1.3,.3,.02,sh(v[1],.85),0,.4,.3,0); B.b(.23,.466,.46,0x20232a,.46,.0+.0,.05,.015); B.b(.18,.02,.02,0x6ad0ff,.46,.3,-.19,.004);
  B.b(.05,.2,.05,0x33363d,0,.74,.16,.006); B.b(.2,.02,.14,0x33363d,0,.74,.16,.006); var mg=B.node('mon',0,1.12,.14); B.nb(mg,.62,.36,.03,0x1a1c20,0,0,0,.015); var sc=B.nb(mg,.58,.32,.005,0x14171c,0,0,-.0165,0); B.nodes.scr=sc; sc.material=SCR_OFF; B.b(.44,.015,.14,0xe6e6e8,-.04,.74,-.12,.008); B.b(.07,.025,.1,0xe6e6e8,.28,.74,-.1,.01); }});
def({id:'chairO',ko:'메쉬 사무용 의자',cat:'work',e:'💺',w:.6,d:.6,h:.95,vs:VS(['블랙',0x2f3136,0x6b6f76],['그레이',0x7c8590,0xb7bec6],['화이트',0xe8e8e6,0xb5b5b2]),build:function(B,v){ B.c(.03,.03,.3,0x3a3d44,0,.1,0); for(var i=0;i<5;i++){ var a=i*1.2566; B.b(.3,.025,.05,0x3a3d44,Math.cos(a)*.15,.07,Math.sin(a)*.15,.008,{ry:-a}); B.s(.03,0x222,Math.cos(a)*.29,.03,Math.sin(a)*.29); } B.b(.46,.09,.44,v[1],0,.42,0,.04); B.b(.42,.46,.05,v[2],0,.5,.22,.05); B.b(.06,.3,.04,0x3a3d44,0,.4,.2,.01); B.b(.03,.2,.18,0x3a3d44,-.25,.5,.0,.01); B.b(.03,.2,.18,0x3a3d44,.25,.5,.0,.01); }});
def({id:'chairW',ko:'원목 식탁 의자',cat:'work',e:'🪑',w:.52,d:.5,h:.81,vs:WOODV,build:function(B,v){ B.b(.5,.04,.46,v[1],0,.43,-.02,.012); [-1,1].forEach(function(sx){ [-1,1].forEach(function(sz){ B.c(.02,.017,.43,sh(v[1],.82),sx*.22,0,sz*.2-.02); }); }); B.b(.04,.34,.03,sh(v[1],.9),-.22,.47,.215,.008); B.b(.04,.34,.03,sh(v[1],.9),.22,.47,.215,.008); B.b(.48,.1,.025,v[1],0,.7,.22,.012); B.b(.48,.05,.025,v[1],0,.58,.22,.01); }});
def({id:'dining',ko:'4인 식탁',cat:'work',e:'🍽️',w:1.2,d:.8,h:.85,vs:WOODV,build:function(B,v){ B.b(1.2,.04,.8,v[1],0,.71,0,.015); [-1,1].forEach(function(sx){ [-1,1].forEach(function(sz){ B.b(.06,.71,.06,sh(v[1],.82),sx*.54,0,sz*.34,.01); }); }); B.b(1.02,.06,.04,sh(v[1],.85),0,.63,.34,.005); B.b(1.02,.06,.04,sh(v[1],.85),0,.63,-.34,.005); B.c(.07,.05,.1,0xf0ece2,.26,.75,.1); B.c(.1,.1,.012,0xffffff,-.26,.75,-.1); }});

/* 거실 */
function sofa(B,v,w,d){ d=d||.9; B.b(w,.36,d,sh(v[1],.9),0,.08,0,.06); [-1,1].forEach(function(s){ B.b(.16,.34,d-.04,sh(v[1],.86),s*(w/2-.08),.28,0,.06); B.b(.04,.1,.04,0x4a3b2c,s*(w/2-.1),0,.35,.006); B.b(.04,.1,.04,0x4a3b2c,s*(w/2-.1),0,-.35,.006); });
  B.b(w-.3,.5,.22,sh(v[1],.9),0,.3,d/2-.13,.07); var n=w>1.9?3:2, cw=(w-.34)/n; for(var i=0;i<n;i++) B.b(cw-.02,.14,.6,v[1],-(w-.34)/2+cw*(i+.5),.4,-.08,.06); for(i=0;i<n;i++) B.b(cw-.04,.34,.14,sh(v[1],1.05),-(w-.34)/2+cw*(i+.5),.44,d/2-.28,.08,{rx:-.14});
  B.b(.32,.3,.1,v[2],-w/2+.38,.52,.1,.05,{rz:.25,rx:-.15}); B.b(.28,.28,.1,sh(v[2],.9),w/2-.4,.5,.12,.05,{rz:-.2,rx:-.15}); }
def({id:'sofa2',ko:'2인 패브릭 소파',cat:'living',e:'🛋️',w:1.9,d:.95,h:.83,vs:VS(['그레이',0x9ea6ad,0xe3b64b],['크림',P_CRM,P_TER],['네이비',P_NAVY,0xe8d8b0],['세이지',P_SAGE,0xf4eada]),build:function(B,v){ sofa(B,v,1.9,.95); }});
def({id:'sofa3',ko:'3인 소파',cat:'living',e:'🛋️',w:2.1,d:.9,h:.82,vs:VS(['차콜',0x5d636b,0xcf7f5d],['베이지',0xd8c7aa,0x8aa6c1],['스카이',P_SKY,0xffffff]),build:function(B,v){ sofa(B,v,2.1); }});
def({id:'arm',ko:'라운지 암체어',cat:'living',e:'💺',w:.68,d:.82,h:1.0,sc:[.85,1.25,1.025],vs:VS(['머스터드',P_MUS,WAL],['테라코타',P_TER,WAL],['스카이',P_SKY,OAK]),build:function(B,v){ B.b(.78,.3,.76,v[1],0,.17,0,.1); B.b(.78,.48,.2,sh(v[1],.92),0,.3,.28,.1,{rx:-.12}); [-1,1].forEach(function(s){ B.b(.14,.3,.7,sh(v[1],.88),s*.32,.3,-.0,.06); }); B.b(.58,.12,.5,sh(v[1],1.08),0,.4,-.05,.06); [-1,1].forEach(function(sx){ [-1,1].forEach(function(sz){ B.c(.025,.015,.2,v[2],sx*.3,0,sz*.3,{rz:sx*.12}); }); }); }});
def({id:'bean',ko:'빈백 소파',cat:'living',e:'🫘',w:.9,d:.9,h:.68,vs:VS(['스카이',P_SKY],['핑크',P_PINK],['그린',P_SAGE],['차콜',CHR]),build:function(B,v){ B.s(.45,v[1],0,.28,0,{sy:.62}); B.s(.3,sh(v[1],1.06),0,.46,.18,{sy:.7,sx:1.1,rx:-.4}); }});
def({id:'coffee',ko:'원형 커피테이블',cat:'living',e:'☕',w:.9,d:.9,h:.38,sc:[1.125,.76,1.125],vs:WOODV,build:function(B,v){ B.c(.4,.4,.035,v[1],0,.38,0,{seg:28}); for(var i=0;i<3;i++){ var a=i*2.094+.5; B.c(.018,.012,.38,sh(v[1],.7),Math.cos(a)*.26,0,Math.sin(a)*.26,{rz:Math.cos(a)*.0}); } B.c(.34,.34,.015,sh(v[1],.85),0,.22,0,{seg:28}); B.c(.05,.04,.08,0xf0ece2,.08,.415,.05); }});

/* 가전 */
def({id:'tv55',ko:'55인치 스탠드 TV',cat:'appl',e:'📺',w:1.23,d:.25,h:.78,act:'tv',vs:VS(['블랙',0x15171b]),build:function(B,v){ B.b(.3,.02,.25,0x2a2d33,0,0,0,.008); B.b(.06,.14,.04,0x2a2d33,0,.02,.04,.01); var sg=B.node('tvs',0,.43,.04); B.nb(sg,1.23,.71,.04,0x101216,0,0,0,.012); var sc=B.nb(sg,1.17,.66,.005,0x14171c,0,0,-.0225,0); sc.material=SCR_OFF; B.nodes.scr=sc; }});
def({id:'tvwall',ko:'벽걸이 TV(얇은 베젤)',cat:'appl',mount:'wall',wy:.95,e:'📺',w:1.23,d:.06,h:.71,act:'tv',vs:VS(['블랙',0x15171b]),build:function(B,v){ B.b(1.23,.71,.035,0x101216,0,0,-.04,.012); B.b(.4,.3,.02,0x2a2d33,0,.2,-.005,0); var sc=B.node('tvs',0,.355,-.05); var s=B.nb(sc,1.17,.66,.005,0x14171c,0,0,-.0085,0); s.material=SCR_OFF; B.nodes.scr=s; }});
def({id:'fridge',ko:'양문형 냉장고',cat:'appl',e:'🧊',w:.83,d:.74,h:1.86,sc:[.912,1.045,1.014],act:'fridge',vs:VS(['스테인리스',0xc9ced3,0xa5acb3],['화이트',0xf1f1ef,0xd0d0cc],['민트',0xbfe0d6,0x98c4b8],['블랙',0x2c2e33,0x15171b],['베이지',0xd9c9b0,0xb9a98f]),build:function(B,v){ B.b(.91,1.78,.7,sh(v[1],.9),0,.0,.03,.02); var d1=B.node('doorL',-.455,0,-.33); B.nb(d1,.44,1.76,.04,v[1],.225,.89,0,.015); B.nb(d1,.03,.34,.03,STL,.38,1.0,-.03,.008); var d2=B.node('doorR',.455,0,-.33); B.nb(d2,.44,1.76,.04,v[1],-.225,.89,0,.015); B.nb(d2,.03,.34,.03,STL,-.38,1.0,-.03,.008); B.b(.91,.03,.7,sh(v[1],.78),0,0,.03,.01); }});
def({id:'washer',ko:'드럼 세탁기',cat:'appl',e:'🫧',w:.6,d:.7,h:.85,sc:[1,1,1.077],act:'wash',vs:VS(['화이트',0xf2f2f0,0xcfd3d6],['실버',0xc7ccd2,0xa7adb4],['블랙',0x2c2e33,0x15171b],['베이지',0xe3d5bd,0xc3b499],['그린',0x9db8a4,0x7b9886]),build:function(B,v){ B.b(.6,.85,.64,v[1],0,0,0,.025); B.b(.54,.1,.02,0x2f3238,0,.72,-.325,.01); B.s(.012,0x7fe0ff,.2,.77,-.335,{sz:.5}); B.t(.2,.025,sh(v[1],.82),0,.4,-.325,{}); B.t(.17,.012,0xdfe6ea,0,.4,-.33,{}); var dr=B.node('drum',0,.4,-.33); var gl=B.nc(dr,.17,.17,.012,0x9fbfd0,0,0,0,{rx:PI/2,seg:24}); gl.material=M(0x9fbfd0,{r:.1,m:.3,o:.7}); B.nb(dr,.06,.02,.01,0xffffff,.08,.05,-.01,.005); B.nb(dr,.06,.02,.01,0xffffff,-.07,-.06,-.01,.005); }});
def({id:'acw',ko:'벽걸이 에어컨',cat:'appl',mount:'wall',wy:2.0,e:'❄️',w:.85,d:.255,h:.28,act:'ac',vs:VS(['화이트',0xf4f4f2,0xdcdcd8]),build:function(B,v){ B.b(.85,.28,.2,v[1],0,.02,-.11,.07); B.b(.7,.02,.17,v[2],0,.24,-.11,.01); B.b(.04,.04,.01,0x6ad0ff,.34,.14,-.215,.004); B.b(.5,.01,.01,0xdcdcd8,0,.2,-.215,0); var fl=B.node('flap',0,.04,-.2); B.nb(fl,.72,.015,.07,0xe9e9e6,0,-.0,-.03,.004); }});
def({id:'acs',ko:'스탠드 에어컨',cat:'appl',e:'❄️',w:.38,d:.295,h:1.915,sc:[.95,1.094,.797],act:'ac',vs:VS(['화이트',0xf4f4f2,0xdcdcd8],['실버',0xd9dde2,0xb0b6bd]),build:function(B,v){ B.b(.4,1.75,.3,v[1],0,0,0,.04); B.b(.3,.5,.02,0x1c1f24,0,1.15,-.155,.02); B.b(.3,.08,.02,0x1c1f24,0,.6,-.155,.01); B.b(.12,.03,.01,0x6ad0ff,0,.9,-.16,.004); B.b(.34,.12,.02,v[2],0,.25,-.155,.01); var fl=B.node('flap',0,.9,-.16); B.nb(fl,.3,.015,.06,0xe9e9e6,0,0,-.03,.004); }});
def({id:'pur',ko:'타워형 공기청정기',cat:'appl',e:'🌬️',w:.36,d:.293,h:.783,sc:[.9,1.186,1.085],act:'pur',vs:VS(['화이트',0xf2f3f4,0xdadde0],['그레이',0xc2c7cc,0xa5abb1]),build:function(B,v){ B.b(.4,.66,.27,v[1],0,.0,0,.06); B.b(.32,.05,.02,0x2b3037,0,.52,-.14,.012); for(var i=0;i<6;i++) B.b(.3,.012,.01,v[2],0,.12+i*.045,-.14,0); B.c(.12,.12,.02,v[2],0,.66,0,{seg:20}); var led=B.node('led',0,.52,-.15); B.nb(led,.14,.012,.008,0x66d4ff,0,0,0,.003).material=glowMat(0x66d4ff,.9); B.nodes.ledMesh=led.children[0]; B.b(.04,.1,.04,0x888,0,.0,.0,0); }});
def({id:'vac',ko:'로봇청소기',cat:'appl',e:'🤖',w:.35,d:.35,h:.097,sc:[.972,.97,.972],act:'vac',vs:VS(['화이트',0xeeeeec,0x3a3d44],['블랙',0x2c2e33,0x888d94]),build:function(B,v){ var b=B.node('body',0,0,0); B.nc(b,.17,.17,.08,v[1],0,.045,0,{seg:24}); B.nc(b,.16,.16,.008,v[2],0,.092,0,{seg:24}); B.nc(b,.05,.05,.012,0xdfe3e6,0,.1,.05,{seg:12}); B.ns(b,.014,0x66d4ff,-.04,.098,-.1); B.nb(b,.3,.02,.04,0x22252a,0,.03,-.16,.01); B.nodes.vbody=b; }});
def({id:'fant',ko:'타워 선풍기',cat:'appl',e:'🌀',w:.3,d:.3,h:1.0,act:'fan',vs:VS(['화이트',0xf4f4f2],['블랙',0x2f3136]),build:function(B,v){ B.c(.13,.14,.03,v[1],0,0,0,{seg:20}); var t=B.node('tow',0,0,0); B.nc(t,.08,.08,.92,v[1],0,.5,0,{seg:18}); for(var i=0;i<9;i++) B.nb(t,.1,.012,.012,sh(v[1],.7),0,.14+i*.09,-.082,.002); B.nb(t,.1,.03,.02,0x555,0,.92,-.08,.005); B.nb(t,.02,.02,.012,0x66d4ff,0,.88,-.082,.003).material=glowMat(0x66d4ff,.8); B.nodes.oscil=t; }});
def({id:'fans',ko:'스탠드 선풍기',cat:'appl',e:'🌀',w:.36,d:.34,h:1.1,act:'fan',vs:VS(['화이트',0xf4f4f2,0x7fb2d8],['민트',0xbfe0d6,0xffffff]),build:function(B,v){ B.c(.15,.17,.03,v[1],0,0,0,{seg:20}); B.c(.02,.02,.76,0xb8bec4,0,.03,0); var h=B.node('head',0,.92,0); B.nc(h,.06,.06,.12,v[1],0,0,.1,{rx:PI/2,seg:12}); var cage=B.t(.17,.008,0xb8bec4,0,.92,-.01,{}); var bl=B.node('blades',0,0,-.04,h); for(var i=0;i<3;i++){ var a=i*2.094; B.nb(bl,.17,.07,.012,v[2],Math.cos(a)*.09,Math.sin(a)*.09,0,.03,{rz:a}); } B.nodes.cageMesh=null; var c2=B.nc(h,.17,.17,.005,0xdfe6ea,0,0,-.075,{rx:PI/2,seg:24}); c2.material=M(0xdfe6ea,{r:.3,m:.3,o:.25}); B.nodes.bl=bl; B.nodes.oscil=h; }});

/* 조명 */
def({id:'lampF',ko:'돔 쉐이드 플로어 램프',cat:'light',e:'💡',w:.34,d:.34,h:1.81,act:'lamp',vs:VS(['크림',P_CRM,0x5a4a3a],['스카이',P_SKY,0x2f3136],['핑크',P_PINK,0xb8860b]),build:function(B,v){ B.c(.17,.17,.025,v[2],0,0,0,{seg:20}); B.c(.012,.012,1.5,v[2],0,.02,0); var s=B.node('shade',0,1.68,0); B.nc(s,.06,.1575,.26,v[1],0,0,0,{seg:20}).material=M(v[1],{r:.7,e:0,ec:0xffe0a8}); B.nodes.shadeMesh=s.children[0]; B.nodes.shadeCol=v[1]; var pl=B.node('pool',0,.012,0); var m=B.np(pl,1.5,1.5,M(0xffe0a8,{r:1,e:.5,ec:0xffd48a,o:.18}),0,0,0,{rx:-PI/2}); pl.visible=false; }});
def({id:'lampA',ko:'아치형 플로어 램프',cat:'light',e:'💡',w:.87,d:.38,h:2.01,act:'lamp',vs:VS(['블랙',0x2f3136,0xf2e8d5],['브라스',0xc9a24b,0xf2e8d5]),build:function(B,v){ B.c(.17,.19,.04,0x8d9399,-.3,0,0,{seg:20}); B.c(.014,.014,1.7,v[1],-.3,.04,0); B.t(.28,.014,v[1],-.02,1.72,0,{rz:-.0}); B.c(.014,.014,.01,v[1],.2,1.65,0); var s=B.node('shade',.26,1.6,0); var sm=B.nc(s,.12,.12,.2,v[2],0,0,0,{seg:20}); sm.material=M(v[2],{r:.7,e:0,ec:0xffe0a8}); B.nodes.shadeMesh=sm; B.nodes.shadeCol=v[2]; var pl=B.node('pool',.26,.012,0); B.np(pl,1.4,1.4,M(0xffe0a8,{r:1,e:.5,ec:0xffd48a,o:.18}),0,0,0,{rx:-PI/2}); pl.visible=false; }});
def({id:'lampT',ko:'사이드 테이블 + 무드 스탠드',cat:'light',e:'🪔',w:.55,d:.55,h:.9,act:'lamp',vs:VS(['화이트',WHT,P_MUS],['오크',OAK,P_PINK],['블랙',CHR,P_CRM]),build:function(B,v){ B.c(.275,.275,.03,v[1],0,.42,0,{seg:22}); for(var i=0;i<3;i++){ var a=i*2.094+.4; B.c(.015,.012,.42,sh(v[1],.7),Math.cos(a)*.18,0,Math.sin(a)*.18); } B.c(.06,.07,.2,v[2],0,.45,0); var s=B.node('shade',0,.8,0); var sm=B.nc(s,.09,.15,.22,P_CRM,0,0,0,{seg:20}); sm.material=M(0xf6ecd8,{r:.7,e:0,ec:0xffe0a8}); B.nodes.shadeMesh=sm; B.nodes.shadeCol=0xf6ecd8; var pl=B.node('pool',0,.47,0); B.np(pl,1.0,1.0,M(0xffe0a8,{r:1,e:.5,ec:0xffd48a,o:.16}),0,0,0,{rx:-PI/2}); pl.visible=false; }});
def({id:'pend',ko:'펜던트 조명(라탄/화이트)',cat:'light',mount:'ceil',e:'🔔',w:.35,d:.35,h:.7,act:'lamp',vs:VS(['화이트',0xf4f0e8,0x2f3136],['라탄',0xd2a86e,0x2f3136],['그린',P_SAGE,0x2f3136],['블랙',0x2f3136,0x2f3136]),build:function(B,v){ B.c(.004,.004,.4,v[2],0,.3,0); B.c(.03,.03,.04,v[2],0,.66,0); var s=B.node('shade',0,.22,0); var sm=B.nc(s,.055,.175,.2,v[1],0,-.0,0,{seg:22}); sm.material=M(v[1],{r:.7,e:0,ec:0xffe0a8}); B.nodes.shadeMesh=sm; B.nodes.shadeCol=v[1]; B.s(.045,0xfff4d0,0,.2,0); }});
def({id:'sconce',ko:'벽 조명(월 스콘스)',cat:'light',mount:'wall',wy:1.6,e:'🕯️',w:.15,d:.165,h:.26,act:'lamp',vs:VS(['브라스',0xc9a24b,0xf2e8d5],['블랙',0x2f3136,0xf2e8d5]),build:function(B,v){ B.b(.06,.2,.02,v[1],0,.05,-.01,.005); B.b(.02,.02,.1,v[1],0,.12,-.06,.004); var s=B.node('shade',0,.24,-.09); var sm=B.nc(s,.05,.075,.14,v[2],0,0,0,{seg:14}); sm.material=M(v[2],{r:.7,e:0,ec:0xffe0a8}); B.nodes.shadeMesh=sm; B.nodes.shadeCol=v[2]; }});

/* 러그·커튼 */
def({id:'rugR',ko:'둥근 러그(원형)',cat:'fabric',e:'⭕',w:1.6,d:1.6,h:.02,flat:1,vs:VS(['크림',P_CRM,0xe3d3b4],['핑크',P_PINK,0xfff0e6],['스카이',P_SKY,0xf1f6fb],['세이지',P_SAGE,0xeef0de]),build:function(B,v){ B.c(.8,.8,.014,v[1],0,0,0,{seg:36}); B.c(.62,.62,.004,v[2],0,.014,0,{seg:36}); B.c(.42,.42,.004,sh(v[1],.94),0,.016,0,{seg:36}); B.c(.2,.2,.004,v[2],0,.018,0,{seg:30}); }});
def({id:'rugS',ko:'직사각 러그(스트라이프)',cat:'fabric',e:'🟫',w:1.7,d:2.4,h:.02,flat:1,vs:VS(['그레이',0xb6bcc4,0xf2f2f0],['베이지',0xd8c7aa,0xf7efe0],['블루',0x8aa6c1,0xf2f6fa],['테라',P_TER,0xf7efe0]),build:function(B,v){ B.b(1.7,.014,2.4,v[1],0,0,0,.004); for(var i=0;i<5;i++) B.b(1.5,.004,.06,v[2],0,.014,-.92+i*.46,0); B.b(1.6,.004,2.3,sh(v[1],.95),0,.014,0,0); }});
def({id:'curt',ko:'암막+쉬폰 커튼(양쪽)',cat:'fabric',mount:'wall',wy:.35,e:'🪟',w:1.94,d:.08,h:2.13,vs:VS(['크림',P_CRM,0xf8f4ea],['핑크',P_PINK,0xfff6f0],['블루그레이',P_SLATE,0xeef2f6],['세이지',P_SAGE,0xf3f6ea]),build:function(B,v){ B.b(1.9,.03,.03,0x6b5a46,0,2.1,-.06,.01); [-1,1].forEach(function(s){ for(var i=0;i<5;i++) B.b(.17,2.05,.05,i%2?v[1]:sh(v[1],.93),s*(.82-i*.09)*1+0,.0,-.04-(i%2)*.03,.02); }); B.b(1.1,2.0,.01,v[2],0,.04,-.02,0); B.s(.02,0xc9a24b,-.95,2.1,-.06); B.s(.02,0xc9a24b,.95,2.1,-.06); }});

/* 소품 */
def({id:'monst',ko:'몬스테라 화분',cat:'deco',e:'🪴',w:.52,d:.54,h:1.32,vs:VS(['테라코타',P_TER],['화이트',WHT],['그레이',0x8d9399]),build:function(B,v){ B.c(.2,.15,.3,v[1],0,0,0,{seg:18}); B.c(.21,.21,.03,sh(v[1],.85),0,.29,0,{seg:18}); B.c(.19,.19,.012,0x4a3a2a,0,.3,0,{seg:18}); var lf=[0x4f8f5a,0x5da266,0x3f7e4d]; for(var i=0;i<9;i++){ var a=i*.7, h=.45+(i%4)*.18, r=.12+(i%3)*.04; B.c(.008,.008,h,0x3d6f42,Math.cos(a)*.04,.3,Math.sin(a)*.04,{rx:Math.sin(a)*.4,rz:-Math.cos(a)*.4}); B.s(.11,lf[i%3],Math.cos(a)*(.06+r*.6),.3+h,Math.sin(a)*(.06+r*.6),{sx:1,sy:.14,sz:.85,ry:-a,rz:.2}); } }});
def({id:'olive',ko:'올리브 나무 화분',cat:'deco',e:'🌳',w:.45,d:.45,h:1.5,vs:VS(['화이트',WHT],['테라코타',P_TER],['블랙',CHR]),build:function(B,v){ B.c(.16,.12,.28,v[1],0,0,0,{seg:18}); B.c(.014,.022,1.1,0x7a5a3c,0,.28,0,{rz:.04}); B.c(.01,.01,.4,0x7a5a3c,.04,.9,0,{rz:-.6}); B.c(.01,.01,.35,0x7a5a3c,-.04,1.0,0,{rz:.6}); var lf=[0x7a9a6a,0x8aa878,0x6a8a5c]; for(var i=0;i<12;i++){ var a=i*1.1, hh=.9+(i%5)*.14; B.s(.1,lf[i%3],Math.cos(a)*.14,hh,Math.sin(a)*.14,{sx:1,sy:.8,sz:.9}); } }});
def({id:'frames',ko:'액자 세트(3장)',cat:'deco',mount:'wall',wy:1.4,e:'🖼️',w:.9,d:.04,h:.6,vs:VS(['오크',OAK,0xf4c6cf],['블랙',CHR,0xa9c8e6],['화이트',WHT,0xa9c7a6]),build:function(B,v){ var cs=[v[2],0xe3b64b,0x9ec7a0]; [[-.3,.08,.3,.44],[.05,.0,.3,.58],[.36,.08,.22,.36]].forEach(function(f,i){ B.b(f[2],f[3],.03,v[1],f[0],f[1],-.015,.004); B.b(f[2]-.05,f[3]-.05,.01,0xf8f4ea,f[0],f[1]+.025,-.032,0); B.b(f[2]-.1,f[3]-.1,.01,cs[i],f[0],f[1]+.05,-.038,0); B.s(.03,0xffffff,f[0],f[1]+f[3]/2,-.042,{sz:.2}); }); }});
def({id:'clock',ko:'무소음 벽시계',cat:'deco',mount:'wall',wy:1.7,e:'🕒',w:.32,d:.04,h:.32,vs:VS(['화이트',WHT,CHR],['블랙',CHR,WHT],['우드',OAK,CHR]),build:function(B,v){ B.c(.16,.16,.035,v[1],0,.1425,-.02,{rx:PI/2,seg:28}); B.c(.14,.14,.006,sh(v[1],1.08),0,.1425,-.04,{rx:PI/2,seg:28}); B.b(.01,.1,.006,v[2],0,.16,-.046,.002); B.b(.008,.07,.006,v[2],.03,.15,-.048,.002,{rz:-1.0}); for(var i=0;i<12;i++){ var a=i*.5236; B.b(.006,.018,.004,v[2],Math.sin(a)*.12,.16+Math.cos(a)*.12-.009,-.044,.001); } }});
def({id:'mirror',ko:'전신 거울(기대어 세우기)',cat:'deco',e:'🪞',w:.65,d:.16,h:1.5,sc:[1.25,.94,1],vs:VS(['블랙',CHR],['오크',OAK],['골드',0xc9a24b]),build:function(B,v){ B.b(.52,1.6,.03,v[1],0,0,.02,.01,{rx:-.08}); B.b(.44,1.52,.01,0xcfe3ee,0,.04,.0,0,{rx:-.08}); B.b(.3,.04,.1,sh(v[1],.8),0,0,.0,.01); }});
def({id:'wshelf',ko:'벽선반(소품 정리)',cat:'deco',mount:'wall',wy:1.3,e:'📖',w:.8,d:.3,h:.4,sc:[.889,1,1.5],vs:WOODV,build:function(B,v){ B.b(.9,.035,.2,v[1],0,.1,-.1,.006); B.b(.04,.1,.03,STL,-.35,0,-.02,.004); B.b(.04,.1,.03,STL,.35,0,-.02,.004); B.b(.04,.2,.14,0xc9473d,-.3,.135,-.1,.004); B.b(.04,.24,.14,0x4f7fb0,-.25,.135,-.1,.004); B.b(.04,.18,.14,0xe9bb3c,-.2,.135,-.1,.004); B.c(.05,.04,.08,0xd9a07a,.2,.135,-.1); B.s(.06,0x6f9f70,.2,.26,-.1); B.b(.1,.1,.03,0xf4c6cf,.0,.135,-.1,.01); }});

/* 반려견 — 나무집 */
var SIGNS={};
function signMat(txt,bg,fg){ var k=txt+bg; if(SIGNS[k]) return SIGNS[k]; var cv=document.createElement('canvas'); cv.width=256; cv.height=96; var g=cv.getContext('2d'); g.fillStyle=bg; g.fillRect(0,0,256,96); g.strokeStyle='rgba(60,35,15,.55)'; g.lineWidth=6; g.strokeRect(5,5,246,86);
  g.fillStyle=fg; g.font='900 58px "Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(txt,128,52,230);
  var tx=new T.CanvasTexture(cv); if(T.sRGBEncoding) tx.encoding=T.sRGBEncoding; var m=new T.MeshStandardMaterial({map:tx,roughness:.85}); SIGNS[k]=m; return m; }
HF.signMat=signMat;
def({id:'dhouse',ko:'나무집(강아지 집)',cat:'pet',e:'🏠',w:.9,d:.8,h:.85,sc:[.798,1,.851],only:'dy',act:'house',vs:VS(['원목',0xd9a86c,0x8a5a3c,0xcf7f5d],['화이트워시',0xe9dcc2,0x9a7a5a,0x6f9f70]),build:function(B,v){ var w=.9,d=.8,an=Math.atan2(.32,.53), wl=v[1], rf=v[2];
  B.b(w,.05,d,sh(rf,.85),0,0,0,.01); B.b(.04,.45,d-.02,wl,-w/2+.02,.05,0,.006); B.b(.04,.45,d-.02,wl,w/2-.02,.05,0,.006); B.b(w-.08,.45,.04,wl,0,.05,d/2-.02,.006);
  B.b(.26,.45,.04,wl,-.32,.05,-d/2+.02,.006); B.b(.26,.45,.04,wl,.32,.05,-d/2+.02,.006); B.b(.38,.05,.04,wl,0,.45,-d/2+.02,.006);
  for(var i=0;i<4;i++){ B.b(.012,.45,.012,sh(rf,.8),-.4+i*.1,.05,-d/2-.002,0); B.b(.012,.45,.012,sh(rf,.8),.4-i*.1,.05,-d/2-.002,0); }
  B.b(.86,.1,.04,wl,0,.5,-d/2+.02,.006); B.b(.58,.1,.04,wl,0,.6,-d/2+.02,.006); B.b(.3,.1,.04,wl,0,.7,-d/2+.02,.006);
  B.b(.86,.1,.04,wl,0,.5,d/2-.02,.006); B.b(.58,.1,.04,wl,0,.6,d/2-.02,.006); B.b(.3,.1,.04,wl,0,.7,d/2-.02,.006);
  B.b(.68,.03,d+.14,rf,-.27,.655,0,.012,{rz:an}); B.b(.68,.03,d+.14,rf,.27,.655,0,.012,{rz:-an});
  B.b(.07,.05,d+.14,sh(rf,.8),0,.8,0,.01);
  var sg=B.node('sign',0,.6,-d/2-.03); B.np(sg,.34,.1,signMat('나무집','#e9c98f','#5a3418'),0,0,-.012,{ry:PI}); B.nb(sg,.36,.12,.02,sh(rf,.9),0,0,.0,.006);
    B.b(.3,.02,.2,sh(v[3],1.0),0,.05,.1,.01); }});
def({id:'dcush',ko:'강아지 방석(도넛형)',cat:'pet',e:'🟤',w:.6,d:.6,h:.14,vs:VS(['베이지',0xd8c7aa,0xf0e6d2],['핑크',P_PINK,0xfff1ea],['스카이',P_SKY,0xf0f6fb]),build:function(B,v){ B.c(.28,.3,.06,v[2],0,0,0,{seg:24}); B.t(.24,.06,v[1],0,.07,0,{rx:PI/2}); }});
def({id:'dfood',ko:'밥그릇(스탠드)',cat:'pet',e:'🥣',w:.24,d:.24,h:.1,vs:VS(['스테인리스',0xc9ced3,0x6f9f70],['세라믹',0xf2e8d5,0xcf7f5d]),build:function(B,v){ B.c(.11,.085,.05,v[1],0,.0,0,{seg:20}); B.c(.09,.09,.012,0xa86a3a,0,.045,0,{seg:20}); for(var i=0;i<7;i++) B.s(.017,0x8a5a3c,Math.cos(i*.9)*.045,.06,Math.sin(i*.9)*.045); B.c(.115,.115,.01,v[2],0,.0,0,{seg:20}); }});
def({id:'dwater',ko:'물그릇',cat:'pet',e:'💧',w:.23,d:.23,h:.06,vs:VS(['스테인리스',0xc9ced3,0x6fb0e0],['세라믹',0xf2e8d5,0x6fb0e0]),build:function(B,v){ B.c(.11,.085,.05,v[1],0,.0,0,{seg:20}); B.c(.09,.09,.012,M(0x8fd0f0,{r:.1,o:.8}).color.getHex(),0,.044,0,{seg:20}); B.c(.115,.115,.01,v[2],0,.0,0,{seg:20}); }});
def({id:'dtoy',ko:'강아지 장난감(공·뼈다귀)',cat:'pet',e:'🦴',w:.32,d:.17,h:.15,vs:VS(['레드',0xe0584d,0xf2e8d5],['옐로',0xe9bb3c,0xf2e8d5]),build:function(B,v){ B.s(.055,v[1],-.08,.056,0); B.s(.055,0xffffff,-.08,.056,0,{sy:.15,sx:1.04,sz:1.04}); B.c(.016,.016,.2,v[2],.05,.03,.02,{rz:PI/2,ry:.4}); B.s(.03,v[2],-.04+.05+.1*Math.cos(.4)*-1+.2*0,.04,.02-.1*Math.sin(.4)*-1+0); B.s(.03,v[2],.15,.04,-.05); B.s(.03,v[2],.15,.04,-.01); }});

HF.defs=DEFS; HF.by=BY;
HF.catDefs=function(cat,roomKey){ return DEFS.filter(function(d){ return d.cat===cat&&(!d.only||d.only===roomKey); }); };

/* ───────── 빌드/고스트 ───────── */
HF.build=function(id,vi){ var d=BY[id]; if(!d) return null; var v=d.vs[Math.max(0,Math.min(d.vs.length-1,vi|0))]; var B=new Builder(); try{ d.build(B,v); }catch(e){ console.warn('[homefurn] build '+id,e); }
  var g=B.done(); g.userData.def=d; if(d.sc) g.scale.set(d.sc[0],d.sc[1],d.sc[2]); return g; };
HF.dispose=function(g){ if(!g) return; var own=g.userData&&g.userData.own; if(own) own.forEach(function(x){ x.dispose(); }); g.traverse(function(o){ if(o.userData&&o.userData.priv){ o.material.map&&o.material.map.dispose(); o.material.dispose(); } }); };
var GHOST={ok:M(0x5fe08a,{r:.6,e:.35,ec:0x2fc060,o:.62}), bad:M(0xff5a5a,{r:.6,e:.35,ec:0xd03030,o:.62})};
HF.ghostMat=GHOST;
HF.setGhost=function(g,ok){ g.traverse(function(o){ if(o.isMesh&&!o.userData.keepMat) o.material=ok?GHOST.ok:GHOST.bad; }); };

/* ───────── 방 데이터 모델 ───────── */
/* it = {t,x,z,r,v,w,s,y,on}  floor/ceil: x,z,r  · wall: w('B'|'W'|'E'), s, y */
function footprint(d,r){ return (r&1)?{w:d.d,d:d.w}:{w:d.w,d:d.d}; }
HF.footprint=footprint;
function aabb(it,R){ var d=BY[it.t]; if(!d) return null;
  if(d.mount==='wall'){ if(it.w==='B') return {x0:it.s-d.w/2,x1:it.s+d.w/2,y0:it.y,y1:it.y+d.h,z0:R.zB-d.d,z1:R.zB};
    if(it.w==='W') return {x0:-R.hx,x1:-R.hx+d.d,y0:it.y,y1:it.y+d.h,z0:it.s-d.w/2,z1:it.s+d.w/2};
    return {x0:R.hx-d.d,x1:R.hx,y0:it.y,y1:it.y+d.h,z0:it.s-d.w/2,z1:it.s+d.w/2}; }
  var f=footprint(d,it.r|0); var y0=d.mount==='ceil'?R.H-d.h:0, y1=d.mount==='ceil'?R.H:d.h;
  return {x0:it.x-f.w/2,x1:it.x+f.w/2,y0:y0,y1:y1,z0:it.z-f.d/2,z1:it.z+f.d/2}; }
HF.aabb=aabb;
function ov(a,b,e){ e=e||0.004; return a.x0<b.x1-e&&a.x1>b.x0+e&&a.y0<b.y1-e&&a.y1>b.y0+e&&a.z0<b.z1-e&&a.z1>b.z0+e; }
/* 배치 가능 여부: 반환 null=가능, 문자열=불가 사유 */
HF.check=function(it,R,list,ignore){ var d=BY[it.t]; if(!d) return '알 수 없는 가구'; var a=aabb(it,R), e=0.002;
  if(d.only&&d.only!==R.key) return '이 방에는 놓을 수 없어요';
  if(d.mount==='wall'){ if(it.w!=='B'&&it.w!=='W'&&it.w!=='E') return '벽에 붙여야 해요'; if(a.y0<-e||a.y1>R.H+e) return '벽 높이를 벗어났어요';
    if(it.w==='B'){ if(a.x0<-R.hx-e||a.x1>R.hx+e) return '벽을 벗어났어요'; } else if(a.z0<R.zF-e||a.z1>R.zB+e) return '벽을 벗어났어요'; }
  else { if(a.x0<-R.hx-e||a.x1>R.hx+e||a.z0<R.zF-e||a.z1>R.zB+e) return '방 밖이에요'; }
  var i, fx=R.fixtures||[]; for(i=0;i<fx.length;i++){ var F=fx[i]; if(d.flat&&d.mount==='floor'&&F.zone) continue; if(F.allow&&(F.allow.indexOf(d.id)>=0||F.allow.indexOf(d.cat)>=0)) continue; if(ov(a,F)) return F.why||'문·창문과 겹쳐요'; }
  for(i=0;i<list.length;i++){ var o=list[i]; if(o===ignore) continue; var od=BY[o.t]; if(!od) continue; if((d.flat&&!od.flat)||(od.flat&&!d.flat)) continue; if(ov(a,aabb(o,R))) return '다른 가구와 겹쳐요'; }
  return null; };
/* 기본 위치 찾기(가까운 빈 칸) */
HF.findSpot=function(id,R,list){ var d=BY[id], it={t:id,x:0,z:0,r:0,v:0}, best=null, bd=1e9, x, z;
  if(d.mount==='wall'){ var ws=['B','W','E']; for(var wi=0;wi<3;wi++){ it.w=ws[wi]; it.y=d.wy; for(var s=-3.4;s<=3.4;s+=GRID){ it.s=Math.round(s*10)/10; if(it.w==='B'&&Math.abs(it.s)>R.hx) continue; if(!HF.check(it,R,list)){ var dd=Math.abs(it.s)+wi*.6; if(dd<bd){ bd=dd; best={t:id,w:it.w,s:it.s,y:it.y,v:0}; } } } } return best; }
  for(x=-R.hx;x<=R.hx;x+=GRID) for(z=R.zF;z<=R.zB;z+=GRID){ it.x=Math.round(x*10)/10; it.z=Math.round(z*10)/10; if(HF.check(it,R,list)) continue; var dd2=Math.hypot(it.x,it.z-.3); if(dd2<bd){ bd=dd2; best={t:id,x:it.x,z:it.z,r:0,v:0}; } }
  return best; };

/* ───────── 인테리어 점수 (docs/art/home_score.md) ───────── */
var NCAT=['sleep','store','work','living','appl','light','fabric','deco','pet'];
HF.scoreRank=function(n){ return n<30?'텅 빈 방':n<50?'아직 휑해요':n<70?'아늑해요':n<85?'멋진 방':'잡지 속 방'; };
HF.score=function(items,R){ var types={}, cats={}, n=0, chroma=[], area=0, i, it, d, v;
  for(i=0;i<items.length;i++){ it=items[i]; d=BY[it.t]; if(!d) continue; n++; types[d.id]=1; cats[d.cat]=1; v=d.vs[Math.max(0,Math.min(d.vs.length-1,it.v|0))]; var h=hsl(v[1]); if(h.s>=0.2&&h.l>0.12&&h.l<0.9) chroma.push(h.h);
    if(d.mount==='floor'&&!d.flat){ var f=footprint(d,it.r|0); area+=f.w*f.d; } }
  var C=Object.keys(cats).length, Tn=Object.keys(types).length, div=25*Math.min(1,C/9)+15*Math.min(1,Tn/24);
  var col, K=0, centers=[]; if(chroma.length===0) col=25; else { var bk=new Array(12), j; for(j=0;j<12;j++) bk[j]=0; chroma.forEach(function(h){ bk[Math.floor(h/30)%12]++; }); var thr=Math.max(1,Math.ceil(chroma.length*0.1)), occ=bk.map(function(c){ return c>=thr?c:0; });
    var start=-1; for(j=0;j<12;j++) if(!occ[j]){ start=j; break; } var seen=0; if(start<0){ K=1; centers.push(0); } else { var run=null; for(j=1;j<=12;j++){ var b=(start+j)%12; if(occ[b]){ if(!run){ run={s:b,e:b}; } else run.e=b; } else if(run){ K++; centers.push((run.s+run.e+1)/2*30); run=null; } } if(run){ K++; centers.push((run.s+run.e+1)/2*30); } }
    if(K<=1) col=35; else if(K===2){ var dh=Math.abs(centers[0]-centers[1]); dh=Math.min(dh,360-dh); col=dh>=150?32:28; } else if(K===3) col=22; else if(K===4) col=14; else col=6;
    if(n<3) col*=n/3; }
  var A=(2*R.hx)*(R.zB-R.zF), q=area/A, sp; if(n===0) sp=0; else if(q<0.18) sp=25*q/0.18; else if(q<=0.40) sp=25; else sp=25*Math.max(0,1-(q-0.40)/0.30);
  var total=Math.round(div+col+sp); return {total:total,rank:HF.scoreRank(total),div:Math.round(div*10)/10,col:Math.round(col*10)/10,space:Math.round(sp*10)/10,cats:C,types:Tn,hueClusters:K,ratio:Math.round(q*1000)/1000,items:n}; };

/* ───────── 저장 (home_layout, schemaVersion) ───────── */
var KEY='home_layout';
HF.KEY=KEY;
HF.loadAll=function(){ try{ var s=JSON.parse(localStorage.getItem(KEY)||'null'); if(s&&s.schemaVersion===1&&s.rooms) return s; }catch(e){} return null; };
HF.saveAll=function(rooms){ try{ localStorage.setItem(KEY,JSON.stringify({schemaVersion:1,savedAt:Date.now(),rooms:rooms})); return true; }catch(e){ return false; } };

/* ───────── 효과음(WebAudio 합성, 사용자 동작 때만) ───────── */
var AC=null;
HF.tone=function(f,dur,type,vol,f2){ try{ if(!AC) AC=new (window.AudioContext||window.webkitAudioContext)(); if(AC.state==='suspended') AC.resume(); var o=AC.createOscillator(), g=AC.createGain(), t=AC.currentTime; o.type=type||'sine'; o.frequency.setValueAtTime(f,t); if(f2) o.frequency.exponentialRampToValueAtTime(f2,t+dur); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol||.05,t+.01); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+dur+.02); }catch(e){} };
HF.sfx=function(k){ if(k==='lamp') { HF.tone(1500,.05,'square',.03); HF.tone(900,.06,'square',.02); } else if(k==='tv'){ HF.tone(220,.18,'sawtooth',.03,880); } else if(k==='ac'){ HF.tone(660,.12,'sine',.05); setTimeout(function(){ HF.tone(880,.14,'sine',.05); },130); } else if(k==='fan'){ HF.tone(90,.5,'sawtooth',.03,140); } else if(k==='door'){ HF.tone(140,.2,'triangle',.07,80); } else if(k==='place'){ HF.tone(520,.07,'sine',.06); HF.tone(780,.08,'sine',.05); } else if(k==='bad'){ HF.tone(160,.12,'square',.04); } else if(k==='pur'){ HF.tone(500,.1,'sine',.04); } else if(k==='vac'){ HF.tone(300,.3,'sawtooth',.03,600); } else HF.tone(600,.08,'sine',.04); };

/* ───────── 상호작용 규칙(켜짐/꺼짐 시각 효과) ───────── */
HF.acts={
 tv:{on:'📺 TV 켜기',off:'📺 TV 끄기',snd:'tv'}, pc:{on:'🖥️ 모니터 켜기',off:'🖥️ 모니터 끄기',snd:'tv'}, lamp:{on:'💡 불 켜기',off:'💡 불 끄기',snd:'lamp'},
 fan:{on:'🌀 바람 켜기',off:'🌀 바람 끄기',snd:'fan'}, ac:{on:'❄️ 에어컨 켜기',off:'❄️ 에어컨 끄기',snd:'ac'}, fridge:{on:'🧊 문 열기',off:'🧊 문 닫기',snd:'door'},
 wash:{on:'🫧 세탁 시작',off:'🫧 세탁 멈춤',snd:'ac'}, micro:{on:'🍱 데우기',off:'🍱 멈추기',snd:'ac'}, pur:{on:'🌬️ 청정 시작',off:'🌬️ 청정 끄기',snd:'pur'}, vac:{on:'🤖 청소 시작',off:'🤖 청소 멈춤',snd:'vac'},
 house:{on:'🐶 강아지 부르기',off:'🐶 강아지 재우기',snd:'door'} };
/* obj = {it,g,def,nodes,state} · 켜짐 상태 반영 */
HF.applyOn=function(o){ var k=o.def.act, n=o.g.userData.nodes||{}, on=!!o.it.on, g;
  if(k==='tv'||k==='pc'){ var sc=n.scr; if(sc){ if(on){ if(!o.scr){ o.scr=mkScreen(1.2,.67); } sc.material=o.scr.mat; sc.userData.priv=false; o.scrT=0; drawScr(o.scr,k,0); } else { sc.material=SCR_OFF; } } }
  else if(k==='lamp'){ var sm=n.shadeMesh; if(sm){ sm.material=on?M(n.shadeCol,{r:.7,e:.95,ec:0xffe0a8}):M(n.shadeCol,{r:.7,e:0,ec:0xffe0a8}); } if(n.pool) n.pool.visible=on; }
  else if(k==='micro'){ if(n.lit) n.lit.visible=on; if(n.litMat) n.litMat.material=glowMat(0xffe9b8,on?.8:0); }
  else if(k==='fridge'){ o.openT=o.openT||0; }
  else if(k==='pur'){ if(n.ledMesh) n.ledMesh.material=glowMat(on?0x55ff9a:0x66d4ff,on?1.2:.5); }
  else if(k==='ac'){ if(n.flap) n.flap.userData.on=on; }
  };
HF.fx=function(o,dt,t){ var k=o.def.act; if(!k) return; var n=o.g.userData.nodes||{}, on=!!o.it.on;
  if(k==='tv'||k==='pc'){ if(on&&o.scr){ o.scrT+=dt; if(o.scrT>.18){ o.scrT=0; drawScr(o.scr,k,t); } } }
  else if(k==='fan'){ var sp=on?(o.sp=Math.min(14,(o.sp||0)+dt*14)):(o.sp=Math.max(0,(o.sp||0)-dt*8)); if(n.bl){ n.bl.rotation.z+=sp*dt; } if(n.oscil){ if(n.bl) n.oscil.rotation.y=on?Math.sin(t*.9)*.6:n.oscil.rotation.y*.9; else n.oscil.rotation.y=on?Math.sin(t*.9)*.25:n.oscil.rotation.y*.9; } }
  else if(k==='ac'){ var f=n.flap; if(f){ var tg=on?(f.parent.userData.wall?0:0):0; f.rotation.x+=(((on?.7:0))-f.rotation.x)*Math.min(1,dt*5); }
    if(on){ if(!o.air){ o.air=new T.Group(); for(var i=0;i<4;i++){ var m=new T.Mesh(plGeo(.5,.08),M(0xcfe8ff,{r:1,o:.35,e:.4,ec:0xbfe0ff})); m.userData.keepMat=false; o.air.add(m); } o.g.add(o.air); }
      o.air.visible=true; var fl=o.def.mount==='wall'; o.air.children.forEach(function(m,i){ var u=((t*.5+i*.25)%1); m.position.set((i-1.5)*.18,fl?(.02-u*.9):(.9-u*.5),-.25-u*.55); m.rotation.x=-1.2; m.scale.setScalar(.5+u*.9); m.material.opacity=.35*(1-u); }); } else if(o.air) o.air.visible=false; }
  else if(k==='wash'){ if(n.drum&&on) n.drum.rotation.z+=dt*6; if(on) o.g.position.x=o.bx+Math.sin(t*40)*.0035; else if(o.bx!=null) o.g.position.x=o.bx; }
  else if(k==='micro'){ if(n.tray&&on) n.tray.rotation.y+=dt*1.8; }
  else if(k==='fridge'){ var tg2=on?1.25:0; o.openT=(o.openT||0)+(tg2-(o.openT||0))*Math.min(1,dt*6); if(n.doorL) n.doorL.rotation.y=o.openT; }
  else if(k==='pur'){ if(n.ledMesh){ var pu=on?(.7+.5*Math.sin(t*3)):.5; n.ledMesh.material.emissiveIntensity=pu; } }
  else if(k==='vac'){ var b=n.vbody; if(b){ if(on){ o.vt=(o.vt||0)+dt; var a=o.vt*.8; b.position.set(Math.cos(a)*.5,0,Math.sin(a*1.3)*.5); b.rotation.y=-a*1.3+1.0; } else { b.position.x*=.9; b.position.z*=.9; } } }
};
/* 빌드 직후 호출: 부품 초기화 */
HF.prime=function(o){ var k=o.def.act; o.bx=o.g.position.x; HF.applyOn(o); };

})();
