/* home.js — 🏠 '우리집'  (맵 중앙 근처에 서는 입장 가능한 집 1채)
 *  · 위치는 단일 상수 window.HOME_POS={x,z} (미리 정의돼 있으면 그 값을 쓰고, 없으면 건물 배치 규칙(LAYOUT.near)을 지키는 마을 중심에서 가장 가까운 자리를 고른다)
 *  · 외관: 화면 왼쪽 날개 = 다윤방(따뜻한 파스텔), 오른쪽 날개 = 상원방(차분한 블루·그레이), 가운데 현관에 '우리집' 간판. BLD_REG 등록 → 입구 진입로는 layout_roads 가 만든다.
 *  · 실내: 현관(home) → 다윤방(home_dy)·상원방(home_sw). 이 게임은 +x 가 화면 왼쪽이라 다윤방 문은 x>0 쪽에 있다.
 *  · 가구·가전 카탈로그/배치 UI 는 homefurn.js·homeui.js. 다윤방에는 '나무집'(강아지 집)과 강아지가 있다.
 *  충돌: 몸체 COL.box + 현관 COL.box, 문 COL.door. 소품·간판은 충돌 없음. */
(function(){
'use strict';
var T=window.THREE, HF=window.HOMEFURN, HUI=window.HOMEUI; if(!T||!HF||!HUI||!window.G3||!window.COL) return;
var PI=Math.PI, COL=window.COL, M=HF.M, FONT='"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
window.ROOM_BUILDERS=window.ROOM_BUILDERS||{}; window.ROOM_PORTALS=window.ROOM_PORTALS||{}; window.ROOM_META=window.ROOM_META||{}; window.STORIES=window.STORIES||{};
var HW=6.2, HD=4.5, BODY_HD=3.5;        // 등록 발자국(현관 포함) / 몸체 깊이 절반
var HOME={x:0,z:0,y:0,ready:false}; window.HOME=HOME;
var ext={g:null,glass:null,sign:null,lamp:null};

/* ───────── 위치 고르기 ───────── */
function okSpot(x,z){ var i, j, p;
  if(x<-285||x>285||z<30||z>440) return false;
  if(window.LAYOUT&&LAYOUT.near(x,z,HW,HD,'home')) return false;
  var gh=window.GH?GH:function(){ return 0; }, g0=gh(x,z);
  for(i=-1;i<=1;i+=2) for(j=-1;j<=1;j+=2){ p=[x+i*(HW+2),z+j*(HD+2)]; if(COL.inWater(p[0],p[1])) return false; if(Math.abs(gh(p[0],p[1])-g0)>0.7) return false; }
  for(i=-HW-2;i<=HW+2;i+=2) for(j=-HD-3;j<=HD+2;j+=2){ if(COL.inWater(x+i,z+j)) return false; var q=COL.resolve(x+i,z+j,0.45); if(Math.abs(q[0]-x-i)+Math.abs(q[1]-z-j)>0.05) return false; }
  var rd=window.ROADS2||window.ROADS||[]; for(i=0;i<rd.length;i++){ var pts=rd[i].pts||[]; for(j=0;j<pts.length;j++){ if(Math.abs(pts[j][0]-x)<HW+3&&Math.abs(pts[j][1]-z)<HD+4) return false; } }
  return true; }
function pickSpot(){ if(window.HOME_POS&&isFinite(HOME_POS.x)&&isFinite(HOME_POS.z)) return {x:HOME_POS.x,z:HOME_POS.z,src:'preset'};
  var cx=0, cz=40, rad, a;
  for(rad=0;rad<=420;rad+=4){ var n=Math.max(1,Math.round(rad/4)*2); for(var k=0;k<n;k++){ a=k/n*PI*2; var x=Math.round(Math.cos(a)*rad), z=Math.round(cz+Math.sin(a)*rad); if(okSpot(x,z)) return {x:x,z:z,src:'search r='+rad}; } }
  try{ if(window.LAYOUT&&LAYOUT.annexSpot){ var s=LAYOUT.annexSpot(HW,HD,'home','home'); if(s) return {x:s[0],z:s[1],src:'annex'}; } }catch(e){}
  return {x:0,z:60,src:'fallback'}; }

/* ───────── 간판 ───────── */
function signTex(w,h,draw){ var cv=document.createElement('canvas'); cv.width=w; cv.height=h; draw(cv.getContext('2d'),w,h); var t=new T.CanvasTexture(cv); if(T.sRGBEncoding) t.encoding=T.sRGBEncoding; t.anisotropy=4; return t; }

/* ───────── 외관 ───────── */
G3.register('home',{
  build:function(G3b){
    var P=pickSpot(); HOME.x=P.x; HOME.z=P.z; HOME.src=P.src; window.HOME_POS={x:P.x,z:P.z}; HOME.y=window.GH?GH(P.x,P.z):0;
    var g=new T.Group(); g.name='home'; g.position.set(P.x,HOME.y,P.z); ext.g=g;
    var B=new HF.Builder(), b=function(){ B.b.apply(B,arguments); }, sg=function(a,c,cx,y,z,ry){ B.add(HF.geo.cy(1,1,1,3),M(c),cx,y,z,{rx:-PI/2,sx:a.w/1.732,sy:a.t,sz:a.h/1.5,ry:0}); };
    var WIN=M(0xbfe3f6,{r:.15,e:0,ec:0xfff0b8}); ext.glass=WIN;
    var CRM=0xf6eddc, WHITE=0xfaf8f2, WOOD=0x9a6b45, STONE=0xc8c2b6;
    var W=[ {s:1,wall:0xf7d9cb,trim:0xe3b3a0,roof:0xd9877a,shut:0xf4a6b8,name:'다윤방'}, {s:-1,wall:0xd7e0ea,trim:0xaebccd,roof:0x4f6482,shut:0x6f86a8,name:'상원방'} ];
    W.forEach(function(w){ var s=w.s, cx=s*4.0, ang=Math.atan2(1.5,2.55);
      b(4.64,.38,7.2,w.trim,cx,0,0,.02); b(4.4,2.85,7.0,w.wall,cx,.35,0,.03); b(4.52,.1,7.12,WHITE,cx,3.12,0,.02);
      [-1,1].forEach(function(k){ B.add(HF.geo.rb(3.0,.17,7.8,.02),M(w.roof,{r:.85}),cx+k*1.275+(-k*Math.sin(ang)*.0),3.2+.75+.09,0,{rz:-k*ang}); });
      sg({w:4.4,h:1.5,t:.24},w.wall,cx,3.7,-3.5); sg({w:4.4,h:1.5,t:.24},w.wall,cx,3.7,3.5);
      b(.22,.2,7.9,sh2(w.roof,.8),cx,4.64,0,.04);
      // 앞 창
      b(1.9,1.66,.14,WHITE,cx,1.02,-3.5,.03); B.add(HF.geo.rb(1.62,1.38,.1,.01),WIN,cx,1.9,-3.56); b(.06,1.38,.12,WHITE,cx,1.21,-3.58,.005); b(1.62,.06,.12,WHITE,cx,1.9,-3.58,.005);
      b(.58,1.55,.08,w.shut,cx-1.3,1.1,-3.55,.02); b(.58,1.55,.08,w.shut,cx+1.3,1.1,-3.55,.02); for(var i=0;i<5;i++){ b(.5,.04,.03,sh2(w.shut,.85),cx-1.3,1.4+i*.26,-3.61,0); b(.5,.04,.03,sh2(w.shut,.85),cx+1.3,1.4+i*.26,-3.61,0); }
      b(2.0,.26,.46,WOOD,cx,.62,-3.78,.03); for(var f=0;f<7;f++){ B.s(.1,[0xf48fb1,0xfff3a8,0xffffff,0xf7a8c4][f%4],cx-.78+f*.26,.95+(f%2)*.04,-3.8,{sy:.9}); B.s(.13,0x5f9a62,cx-.78+f*.26,.84,-3.8,{sy:.5}); }
      // 옆 창 2개
      [-1.4,1.6].forEach(function(z){ b(.12,1.5,1.6,WHITE,s*6.2,.95,z,.03); B.add(HF.geo.rb(.1,1.25,1.35,.01),WIN,s*6.23,1.6,z); b(.12,.06,1.35,WHITE,s*6.26,1.2,z,.004); });
      // 이름패
      });
    // 굴뚝(상원)
    b(.7,2.1,.7,0x9a8f86,-5.2,3.9,1.6,.02); b(.86,.16,.86,0x6f6760,-5.2,5.94,1.6,.02);
    // 가운데 현관 블록
    b(3.7,3.0,7.0,CRM,0,0,0,.03); b(3.8,.34,7.1,0xe6dac2,0,0,0,.02);
    [-1,1].forEach(function(k){ B.add(HF.geo.rb(2.3,.16,7.6,.02),M(0x8b6a52,{r:.85}),k*.975,3.69,0,{rz:-k*Math.atan2(1.2,1.95)}); }); B.add(HF.geo.cy(1,1,1,3),M(CRM),0,3.4,-3.5,{rx:-PI/2,sx:3.7/1.732,sy:.24,sz:.8}); B.add(HF.geo.cy(1,1,1,3),M(CRM),0,3.4,3.5,{rx:-PI/2,sx:3.7/1.732,sy:.24,sz:.8}); b(.2,.18,7.7,0x6d513f,0,4.12,0,.04);
    // 문·차양
    b(1.5,2.5,.12,WHITE,0,0,-3.52,.03); b(1.22,2.28,.1,0x8fb39a,0,0,-3.6,.03); b(.5,.95,.04,0xeaf6f2,0,1.18,-3.67,.02); b(.5,.95,.04,0xdfeee8,0,1.18,-3.668,.02); b(.46,.5,.03,sh2(0x8fb39a,.9),0,.35,-3.67,.02); b(.46,.5,.03,sh2(0x8fb39a,.9),0,.35,-3.67,.02); B.s(.05,0xd6b24a,.4,1.1,-3.72);
    b(3.2,.2,1.35,WOOD,0,2.62,-4.18,.03); b(3.3,.62,.16,0x7a5236,0,2.9,-4.84,.03); [-1,1].forEach(function(k){ b(.14,2.6,.14,WHITE,k*1.45,0,-4.62,.02); });
    b(2.4,.14,1.0,STONE,0,0,-4.1,.02); b(2.8,.1,.7,0xd8d2c6,0,0,-4.75,.02);
    // 우편함·가로등 기둥
    b(.1,.9,.1,0x6d513f,3.0,0,-5.4,.01); b(.46,.28,.3,0xd9877a,3.0,.9,-5.4,.04); b(.1,.1,.1,0xffffff,3.2,1.12,-5.4,.01);
    B.c.call(B,.05,.05,2.3,0x3a3f46,-3.0,0,-5.4); B.s(.2,0xfff0b8,-3.0,2.45,-5.4);
    // 덤불
    [[-6.9,-4.2,.7],[-6.9,3.8,.7],[6.9,-4.2,.7],[6.9,3.8,.7],[2.2,-3.9,.5],[-2.2,-3.9,.5]].forEach(function(p){ B.s(p[2],0x5f9a62,p[0],p[2]*.8,p[1],{sy:.85}); B.s(p[2]*.7,0x6fb070,p[0]+p[2]*.5,p[2]*.6,p[1]+.15); });
    var body=B.done(); g.add(body); ext.body=body;
    // 간판 '우리집'
    var sgTex=signTex(512,128,function(c,w,h){ var gr=c.createLinearGradient(0,0,0,h); gr.addColorStop(0,'#c98a55'); gr.addColorStop(1,'#a96b3d'); c.fillStyle=gr; c.fillRect(0,0,w,h); c.strokeStyle='#fff3da'; c.lineWidth=7; c.strokeRect(8,8,w-16,h-16);
      c.fillStyle='#fff8ea'; c.font='900 78px '+FONT; c.textAlign='center'; c.textBaseline='middle'; c.fillText('우리집',w/2,h/2+4,w-120); c.font='46px "Noto Color Emoji",system-ui'; c.fillText('🏠',62,h/2+4); c.fillText('💗',w-62,h/2+4); });
    var sm=G3b.curveMat(new T.MeshStandardMaterial({map:sgTex,roughness:.8})); sm.emissive=new T.Color(0xffffff); sm.emissiveMap=sgTex; sm.emissiveIntensity=.12; ext.sign=sm;
    var sp=new T.Mesh(new T.PlaneGeometry(3.2,.6),sm); sp.position.set(0,2.9,-4.935); sp.rotation.y=PI; g.add(sp);
    // 날개 이름패
    [['다윤방',4.0,'#f9dccf','#8a4a3a'],['상원방',-4.0,'#dbe5f0','#34506f']].forEach(function(n){ var m=HF.signMat(n[0],n[2],n[3]); var pl=new T.Mesh(new T.PlaneGeometry(1.2,.45),m); pl.position.set(n[1],2.95,-3.62); pl.rotation.y=PI; g.add(pl); });
    // 문 표시(다른 건물과 같은 방식)
    var dx=P.x, dz=P.z-HD-.95;
    if(window.T2){ var pg=new T.Group(); G3b.scene.add(pg); ext.pg=pg; try{ T2.padRing(pg,dx,dz,0xffb84a,HOME.y+.04); }catch(e){} }
    // 충돌·등록
    COL.box(P.x,P.z,HW-.1,BODY_HD-.05); COL.box(P.x,P.z-4.0,1.7,.55);
    COL.door({id:'home',room:'home',x:dx,z:dz,r:.6});
    HOME.door={x:dx,z:dz};
    window.BLD_REG=window.BLD_REG||[]; window.BLD_REG.push({id:'home',name:'우리집',x:P.x,z:P.z,hw:HW,hd:HD,door:{x:dx,z:dz},theme:'landmark'});
    G3b.scene.add(g); HOME.ready=true;
  },
  update:function(dt,G3b){ var g=ext.g; if(!g) return; var Pp=G3b.state().P, d=Math.hypot(Pp.px-HOME.x,Pp.pz-HOME.z); g.visible=d<200; if(ext.pg) ext.pg.visible=g.visible; if(!g.visible) return;
    var na=G3b.night(); if(ext.glass) ext.glass.emissiveIntensity=na*.95; if(ext.sign) ext.sign.emissiveIntensity=.12+na*.45; }
});
function sh2(c,k){ return HF.sh(c,k); }

/* ───────── 실내 공통: 텍스처·셸 ───────── */
var ROOM={key:'',hx:2.7,zB:3.62,zF:-3.0,H:2.7}, ZFRONT=-4.0;
var TEXC={};
function tex(key,w,h,draw,tile){ if(TEXC[key]) return TEXC[key]; var cv=document.createElement('canvas'); cv.width=w; cv.height=h; draw(cv.getContext('2d'),w,h); var t=new T.CanvasTexture(cv); t.wrapS=t.wrapT=T.RepeatWrapping; t.anisotropy=4; if(T.sRGBEncoding) t.encoding=T.sRGBEncoding; TEXC[key]=t; return t; }
function planksTex(c1,c2,seam,key){ return tex('fl'+key,256,256,function(g,w,h){ g.fillStyle=c1; g.fillRect(0,0,w,h); var pw=w/6, i, r=17; for(i=0;i<6;i++){ var off=(i%2)*.5*h; g.fillStyle=(i%3===0)?c2:c1; g.globalAlpha=.55; g.fillRect(i*pw,0,pw,h); g.globalAlpha=1;
    for(var k=0;k<2;k++){ var y=(off+k*h*.5)%h; g.fillStyle=seam; g.fillRect(i*pw,y,pw,2); g.globalAlpha=.1+((r=(r*53+7)%97)/97)*.12; g.fillStyle='#000'; g.fillRect(i*pw+2,y+2,pw-3,h*.5-3); g.globalAlpha=1; }
    g.fillStyle=seam; g.fillRect(i*pw,0,2,h); for(k=0;k<5;k++){ g.globalAlpha=.07; g.fillStyle='#000'; g.fillRect(i*pw+4+((r=(r*41+13)%89)%(pw-14)),(r*7)%h,1.5,18+(r%26)); } g.globalAlpha=1; } }); }
function tileTex(c1,c2,seam,key){ return tex('tl'+key,256,256,function(g,w,h){ var n=4, s=w/n; for(var i=0;i<n;i++) for(var j=0;j<n;j++){ g.fillStyle=((i+j)%2)?c1:c2; g.fillRect(i*s,j*s,s,s); } g.strokeStyle=seam; g.lineWidth=3; for(i=0;i<=n;i++){ g.beginPath(); g.moveTo(i*s,0); g.lineTo(i*s,h); g.stroke(); g.beginPath(); g.moveTo(0,i*s); g.lineTo(w,i*s); g.stroke(); } }); }
function dotsTex(bg,dot,key){ return tex('wd'+key,128,128,function(g,w,h){ g.fillStyle=bg; g.fillRect(0,0,w,h); g.fillStyle=dot; for(var i=0;i<2;i++) for(var j=0;j<2;j++){ g.beginPath(); g.arc(w*(.25+i*.5)+(j%2)*w*.25*(i?-1:1)*.0+(j?w*.25:0)*(i?-1:1)*0, h*(.25+j*.5), 5, 0, 6.283); g.fill(); } g.beginPath(); g.arc(w*.5,h*.5,0,0,1); g.fill(); }); }
function stripeTex(bg,st,key){ return tex('ws'+key,128,128,function(g,w,h){ g.fillStyle=bg; g.fillRect(0,0,w,h); g.fillStyle=st; g.fillRect(0,0,6,h); g.globalAlpha=.5; g.fillRect(w/2-1.5,0,3,h); g.globalAlpha=1; }); }
function tiledPlane(w,h,tile){ var g=new T.PlaneGeometry(w,h), uv=g.attributes.uv; for(var i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*w/tile,uv.getY(i)*h/tile); return g; }
function texMat(G3b,t,r){ return G3b.curveMat(new T.MeshStandardMaterial({map:t,roughness:r==null?.9:r,side:T.DoubleSide})); }
var GLASS=M(0xbfe3f6,{r:.15,e:0,ec:0xdff3ff}), BEAMTEX=null;
function beamMat(){ if(BEAMTEX) return BEAMTEX; var cv=document.createElement('canvas'); cv.width=64; cv.height=128; var g=cv.getContext('2d'), gr=g.createLinearGradient(0,0,0,128); gr.addColorStop(0,'rgba(255,248,220,.9)'); gr.addColorStop(1,'rgba(255,248,220,0)'); g.fillStyle=gr; g.fillRect(0,0,64,128); var t=new T.CanvasTexture(cv); BEAMTEX=new T.MeshBasicMaterial({map:t,transparent:true,opacity:.0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}); return BEAMTEX; }

/* opt: floor{tex,c}, wall{tex,c}, wain, trim, door{c,knob}, window:{back,side}, accent */
function shell(G3b,opt){ var R=ROOM, g=new T.Group(), B=new HF.Builder(), b=function(){ B.b.apply(B,arguments); };
  var zc=(ZFRONT+3.7)/2, zl=3.7-ZFRONT, H=R.H, TR=opt.trim, WN=opt.wain;
  var fl=new T.Mesh(tiledPlane(5.56,zl,1.2),texMat(G3b,opt.floor,.7)); fl.rotation.x=-PI/2; fl.position.set(0,0,zc); g.add(fl);
  var bw=new T.Mesh(tiledPlane(5.4,H,.5),texMat(G3b,opt.wall,1)); bw.position.set(0,H/2,R.zB); bw.rotation.y=PI; g.add(bw);
  var lw=new T.Mesh(tiledPlane(zl-.08,H,.5),texMat(G3b,opt.wall,1)); lw.position.set(-R.hx,H/2,zc+.04+.0); lw.rotation.y=PI/2; g.add(lw);
  var rw=new T.Mesh(tiledPlane(zl-.08,H,.5),texMat(G3b,opt.wall,1)); rw.position.set(R.hx,H/2,zc+.04); rw.rotation.y=-PI/2; g.add(rw);
  // 바닥 단면·벽 두께
  b(5.9,.14,zl+.3,sh2(opt.floorC,.55),0,-.14,zc,.02); b(5.9,H+.14,.3,opt.slab,0,-.0,R.zB+.15+0.0,.0); b(.3,H+.14,zl+.3,opt.slab,-R.hx-.15,-0.0,zc,.0); b(.3,H+.14,zl+.3,opt.slab,R.hx+.15,-0.0,zc,.0);
  b(5.9,.12,.5,TR,0,H+.02,R.zB+.2,.01); b(.5,.12,zl+.3,TR,-R.hx-.2,H+.02,zc,.01); b(.5,.12,zl+.3,TR,R.hx+.2,H+.02,zc,.01);
  // 벽 아래 판넬(웨인스코팅) + 레일 + 걸레받이 + 크라운
  b(5.4,.9,.04,WN,0,0,R.zB-.02,0); b(.04,.9,zl-.1,WN,-R.hx+.02,0,zc+.05,0); b(.04,.9,zl-.1,WN,R.hx-.02,0,zc+.05,0);
  b(5.4,.06,.07,TR,0,.9,R.zB-.035,.01); b(.07,.06,zl-.1,TR,-R.hx+.035,.9,zc+.05,.01); b(.07,.06,zl-.1,TR,R.hx-.035,.9,zc+.05,.01);
  for(var i=-4;i<=4;i++) b(.03,.74,.012,sh2(WN,1.08),i*.6,.08,R.zB-.045,0);
  for(i=0;i<11;i++){ var zz=-3.4+i*.65; b(.012,.74,.03,sh2(WN,1.08),-R.hx+.045,.08,zz,0); b(.012,.74,.03,sh2(WN,1.08),R.hx-.045,.08,zz,0); }
  b(5.4,.14,.05,TR,0,0,R.zB-.025,.005); b(.05,.14,zl-.1,TR,-R.hx+.025,0,zc+.05,.005); b(.05,.14,zl-.1,TR,R.hx-.025,0,zc+.05,.005);
  b(5.4,.12,.1,TR,0,H-.12,R.zB-.05,.01); b(.1,.12,zl-.1,TR,-R.hx+.05,H-.12,zc+.05,.01); b(.1,.12,zl-.1,TR,R.hx-.05,H-.12,zc+.05,.01);
  // 뒷벽 창
  var WH=0xfdfbf6; b(1.66,.07,.1,WH,0,2.16,R.zB-.06,.01); b(1.66,.07,.1,WH,0,.97,R.zB-.06,.01); b(.07,1.27,.1,WH,-.8,.97,R.zB-.06,.01); b(.07,1.27,.1,WH,.8,.97,R.zB-.06,.01); b(.04,1.2,.06,WH,0,1.0,R.zB-.06,0); b(1.5,.04,.06,WH,0,1.55,R.zB-.06,0); b(1.9,.06,.24,WH,0,.93,R.zB-.12,.01);
  B.add(HF.geo.rb(1.5,1.2,.02,0),GLASS,0,1.6,R.zB-.03);
  // 옆벽(서쪽) 창
  var wz=.3; b(.1,.07,1.3,WH,-R.hx+.06,2.06,wz,.01); b(.1,.07,1.3,WH,-R.hx+.06,.97,wz,.01); b(.1,1.17,.07,WH,-R.hx+.06,.97,wz-.62,.01); b(.1,1.17,.07,WH,-R.hx+.06,.97,wz+.62,.01); b(.06,1.1,.05,WH,-R.hx+.06,1.0,wz,0); b(.24,.06,1.5,WH,-R.hx+.12,.93,wz,.01);
  B.add(HF.geo.rb(.02,1.1,1.2,0),GLASS,-R.hx+.03,1.55,wz);
  // 동쪽 문
  var dz=-2.05, DC=opt.door; b(.1,.08,1.1,TR,R.hx-.06,2.05,dz,.01); b(.1,2.1,.07,TR,R.hx-.06,0,dz-.5,.01); b(.1,2.1,.07,TR,R.hx-.06,0,dz+.5,.01); b(.07,2.0,.9,DC,R.hx-.05,0,dz,.01); b(.04,.8,.62,sh2(DC,1.1),R.hx-.09,1.1,dz,.015); b(.04,.82,.62,sh2(DC,.9),R.hx-.09,.1,dz,.015);
  B.s(.035,0xd6b24a,R.hx-.1,1.0,dz+.34); b(.04,.05,.18,0xd6b24a,R.hx-.1,.98,dz+.34,.01);
  var root=B.done(); g.add(root); g.userData.__dd=1;
  // 햇살(낮)
  var bm=beamMat(); var bp=new T.Mesh(new T.PlaneGeometry(1.5,3.2),bm); bp.position.set(0,1.0,R.zB-1.7); bp.rotation.x=0.85; bp.rotation.y=PI; g.add(bp); g.userData.beam=bp;
  return g; }

/* ───────── 방 공통 정의 ───────── */
function fixtures(){ var R=ROOM; return [
  {x0:-.75,x1:.75,y0:1.0,y1:2.2,z0:R.zB-.12,z1:R.zB,allow:['curt'],why:'창문과 겹쳐요'},
  {x0:-R.hx,x1:-R.hx+.12,y0:1.0,y1:2.1,z0:-.3,z1:.9,allow:['curt'],why:'창문과 겹쳐요'},
  {x0:R.hx-.95,x1:R.hx,y0:0,y1:2.05,z0:-2.6,z1:-1.5,zone:true,why:'문 앞은 비워 두세요'} ]; }
function mkRoom(G3b,key,name,shellOpt,defaults,id){ var R={key:key,hx:ROOM.hx,zB:ROOM.zB,zF:ROOM.zF,H:ROOM.H,fixtures:fixtures()};
  var grp=new T.Group(); grp.userData.wings=true; var sh=shell(G3b,shellOpt); grp.add(sh);
  var room=new HF.Room({key:key,name:name,R:R,group:grp,defaults:defaults}); room.roomId=id; room.load(); room.shell=sh; return {grp:grp,room:room}; }
function glassTick(G3b){ var na=G3b.night(); GLASS.emissiveIntensity=.55*(1-na)+.05*na; GLASS.emissive.setHex(na>.5?0x2a3a6a:0xdff3ff); }
function beamTick(room,G3b){ var na=G3b.night(); var m=room.shell&&room.shell.userData.beam; if(m){ m.material.opacity=Math.max(0,.2*(1-na*1.4)); } }

/* ───────── 기본 배치 ───────── */
var DEF_DY=[
 {t:'bed1',x:2.2,z:2.62,r:0,v:0},{t:'night',x:1.5,z:3.42,r:0,v:1},{t:'sconce',w:'B',s:1.3,y:1.6,v:0},
 {t:'ward2',x:-2.41,z:1.9,r:3,v:1},{t:'books',x:-1.3,z:3.47,r:0,v:1},
 {t:'desk',x:2.4,z:-.3,r:1,v:1},{t:'chairW',x:1.7,z:-.3,r:3,v:0},
 {t:'rugR',x:-.3,z:.7,r:0,v:1},{t:'curt',w:'B',s:0,y:.35,v:1},{t:'frames',w:'B',s:2.2,y:1.5,v:0},{t:'clock',w:'W',s:-1.0,y:1.8,v:0},
 {t:'monst',x:-2.3,z:-1.0,r:0,v:0},{t:'pend',x:-.3,z:.7,r:0,v:0},{t:'mirror',x:2.62,z:1.0,r:1,v:2},
 {t:'bean',x:-.7,z:-1.8,r:0,v:1},
 {t:'dhouse',x:-2.2,z:3.22,r:0,v:0},{t:'dcush',x:-1.7,z:1.9,r:0,v:0},{t:'dfood',x:-1.15,z:1.95,r:0,v:0},{t:'dwater',x:-.85,z:1.95,r:0,v:0},{t:'dtoy',x:-1.2,z:1.35,r:0,v:0}
];
var DEF_SW=[
 {t:'bed2',x:-1.9,z:2.59,r:0,v:0},{t:'frames',w:'B',s:-1.9,y:1.4,v:1},{t:'lampT',x:-.85,z:3.3,r:0,v:2},
 {t:'pcdesk',x:1.5,z:3.29,r:0,v:1},{t:'chairO',x:1.5,z:2.4,r:2,v:0},{t:'acw',w:'B',s:1.5,y:2.1,v:0},{t:'monst',x:2.45,z:3.3,r:0,v:2},
 {t:'ward3',x:-2.39,z:-2.2,r:3,v:2},{t:'pur',x:-2.55,z:-.9,r:3,v:1},{t:'curt',w:'W',s:.3,y:.35,v:2},
 {t:'tvstand',x:2.5,z:.5,r:1,v:2},{t:'tvwall',w:'E',s:.5,y:.95,v:0},{t:'sofa2',x:.5,z:.5,r:3,v:2},{t:'coffee',x:1.55,z:.5,r:0,v:2},{t:'rugS',x:1.0,z:.5,r:1,v:2},
 {t:'lampF',x:.2,z:-1.1,r:0,v:1},{t:'pend',x:1.0,z:.5,r:0,v:2},{t:'clock',w:'W',s:-1.0,y:1.7,v:1},{t:'vac',x:-.8,z:-.9,r:0,v:1}
];

/* ───────── 현관 ───────── */
function buildFoyer(G3b){ var R=ROOM, grp=new T.Group(); grp.userData.wings=true;
  var sh=shell(G3b,{floor:tileTex('#efe6d6','#d9cdb8','#c4b6a0','foy'),floorC:0xe3d8c4,wall:dotsTex('#f7f1e4','#efe2c8','foy'),wain:0xd9c9ad,trim:0xfdfaf2,slab:0xcdbfa8,door:0x9a6b45}); grp.add(sh);
  var rm=new T.Group(); grp.add(rm);
  function put(id,v,x,z,ry,y){ var o=HF.build(id,v); o.position.set(x,y||0,z); o.rotation.y=ry||0; rm.add(o); return o; }
  // 두 개의 방문(뒷벽): +x(화면 왼쪽) = 다윤방, -x(화면 오른쪽) = 상원방
  var B=new HF.Builder(), b=function(){ B.b.apply(B,arguments); };
  [[1.45,0xf4b7a4,0xf9dccf,'다윤방','#f9dccf','#8a4a3a'],[-1.45,0x7f98b8,0xdbe5f0,'상원방','#dbe5f0','#34506f']].forEach(function(d){ var x=d[0], zc=R.zB-.02;
    b(1.28,.08,.1,0xfdfaf2,x,2.18,zc-.04,.01); b(.09,2.2,.1,0xfdfaf2,x-.6,0,zc-.04,.01); b(.09,2.2,.1,0xfdfaf2,x+.6,0,zc-.04,.01); b(1.1,2.1,.08,d[1],x,0,zc-.05,.02); b(.82,.9,.04,sh2(d[1],1.12),x,1.06,zc-.1,.02); b(.82,.8,.04,sh2(d[1],.88),x,.12,zc-.1,.02); B.s(.04,0xd6b24a,x+(x>0?-.38:.38),1.0,zc-.12); b(1.3,.06,.18,d[2],x,2.3,zc-.1,.01);
    var pl=new T.Mesh(new T.PlaneGeometry(1.0,.38),HF.signMat(d[3],d[4],d[5])); pl.position.set(x,2.5,zc-.2); pl.rotation.y=PI; rm.add(pl);
    var ring=new T.Mesh(new T.CylinderGeometry(.5,.5,.02,24),M(0xffe08a,{r:.6,e:.6,ec:0xffd060})); ring.position.set(x,.012,2.5); rm.add(ring); });
  rm.add(B.done());
  // 환영 간판 + 가구
  var wb=new T.Mesh(new T.PlaneGeometry(1.5,.5),HF.signMat('우리집','#f1d7a8','#6a4020')); wb.position.set(0,1.95,R.zB-.06); wb.rotation.y=PI; rm.add(wb);
  put('dresser',0,0,R.zB-.25,0); var fr=put('frames',0,0,R.zB,0,1.45);
  put('monst',0,-2.35,3.1,0); put('olive',0,2.35,3.1,0); put('rugS',0,0,1.2,0); put('pend',0,0,.6,0,R.H-.7); put('clock',2,-2.7,.2,-PI/2,1.7);
  var bench=put('chairW',0,-1.9,-1.4,PI/2*3); put('chairW',0,1.9,-1.4,PI/2);
  var mat=new T.Mesh(new T.PlaneGeometry(1.6,.7),HF.signMat('어서 와요','#c98a55','#fff6e4')); mat.rotation.x=-PI/2; mat.rotation.z=PI; mat.position.set(0,.02,-3.0); rm.add(mat);
  grp.userData.update=function(dt){ glassTick(G3b); beamTick({shell:sh},G3b); };
  return grp; }

/* ───────── 강아지 ───────── */
var DOG=null;
function buildDog(){ var T3=T, root=new T.Group(), coat=0xe9c58f, belly=0xf8ecd6, ear=0xa8703a, dark=0x2a211c, N={}, pivot=new T.Group(); root.add(pivot); N.pivot=pivot; var B=new HF.Builder();
  function nbx(par,w,h,d,c,x,y,z,r,o){ return B.nb(par,w,h,d,c,x,y,z,r,o); }
  var body=new T.Group(); body.position.y=.3; pivot.add(body); N.body=body;
  nbx(body,.26,.24,.5,coat,0,0,.02,.08); B.ns(body,.14,coat,0,.0,.2,{sx:1,sy:.95,sz:1.0}); B.ns(body,.13,coat,0,.0,-.15,{}); nbx(body,.2,.1,.38,belly,0,-.1,.0,.04);
  var head=new T.Group(); head.position.set(0,.12,-.3); body.add(head); N.head=head; B.ns(head,.125,coat,0,.0,0,{sy:.96}); nbx(head,.11,.08,.13,belly,0,-.04,-.1,.035); B.ns(head,.022,dark,0,-.018,-.17,{sx:1.2,sy:.9}); B.ns(head,.018,dark,-.052,.025,-.1,{}); B.ns(head,.018,dark,.052,.025,-.1,{});
  B.ns(head,.007,0xffffff,-.058,.032,-.115,{}); B.ns(head,.007,0xffffff,.046,.032,-.115,{}); B.ns(head,.016,0xffa9b8,-.075,-.02,-.075,{sy:.6}); B.ns(head,.016,0xffa9b8,.075,-.02,-.075,{sy:.6});
  var eL=new T.Group(); eL.position.set(.085,.09,.0); head.add(eL); nbx(eL,.07,.13,.04,ear,.0,-.04,0,.02,{rz:-.0}); eL.rotation.z=-.5; var eR=new T.Group(); eR.position.set(-.085,.09,.0); head.add(eR); nbx(eR,.07,.13,.04,ear,0,-.04,0,.02); eR.rotation.z=.5; N.eL=eL; N.eR=eR;
  var tongue=B.nb(head,.03,.01,.05,0xff8aa0,0,-.075,-.15,.005); tongue.visible=false; N.tongue=tongue;
  B.nc(body,.0,.0,.0,coat,0,0,0); var col=new T.Mesh(HF.geo.to(.1,.014),M(0xd9473d)); col.position.set(0,.04,-.24); col.rotation.x=PI/2-.2; body.add(col); B.ns(body,.016,0xd6b24a,0,-.06,-.32,{});
  var tail=new T.Group(); tail.position.set(0,.06,.3); body.add(tail); N.tail=tail; nbx(tail,.05,.05,.17,coat,0,.0,.07,.02,{rx:-.5}); B.ns(tail,.032,belly,0,.07,.15,{});
  N.legs=[]; [[-.09,-.19],[.09,-.19],[-.09,.2],[.09,.2]].forEach(function(p,i){ var lg=new T.Group(); lg.position.set(p[0],-.08,p[1]); body.add(lg); B.nc(lg,.032,.027,.2,coat,0,-.1,0,{seg:8}); B.ns(lg,.036,belly,0,-.2,-.01,{sy:.7,sz:1.2}); N.legs.push(lg); });
  root.scale.setScalar(.88); root.userData.N=N; return root; }
function zzSprite(){ var cv=document.createElement('canvas'); cv.width=128; cv.height=128; var g=cv.getContext('2d'); g.font='900 64px '+FONT; g.fillStyle='#fff'; g.strokeStyle='#5a7ac8'; g.lineWidth=7; g.textAlign='center'; g.textBaseline='middle'; g.strokeText('Z',46,84); g.fillText('Z',46,84); g.font='900 42px '+FONT; g.strokeText('z',92,40); g.fillText('z',92,40); var t=new T.CanvasTexture(cv); var s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false})); s.scale.set(.5,.5,1); s.visible=false; return s; }

function Dog(room,parent){ this.room=room; this.g=buildDog(); this.N=this.g.userData.N; parent.add(this.g); this.zz=zzSprite(); parent.add(this.zz);
  this.x=-.5; this.z=-.5; this.psi=0; this.state='idle'; this.t=0; this.tNext=2; this.target=null; this.stuck=0; this.walk=0; this.pose={y:0,rx:0,head:0,leg:[0,0,0,0],tail:.5}; this.inHouse=false; this.cmd=null; this.hy=0;
  this.place(); }
Dog.prototype.obstacles=function(entering){ var out=[], R=this.room.objs; for(var i=0;i<R.length;i++){ var o=R[i], d=o.def; if(d.mount!=='floor'||d.flat) continue; if(d.cat==='pet'&&d.id!=='dhouse') continue; if(d.h<.3) continue; if(d.id==='dhouse'&&entering) continue; out.push(HF.aabb(o.it,this.room.R)); } return out; };
Dog.prototype.blocked=function(x,z,obs){ var m=.16; for(var i=0;i<obs.length;i++){ var a=obs[i]; if(x>a.x0-m&&x<a.x1+m&&z>a.z0-m&&z<a.z1+m) return true; } return x<-2.5||x>2.5||z<-2.9||z>3.3; };
Dog.prototype.place=function(){ var obs=this.obstacles(false); for(var k=0;k<60;k++){ var x=-2.2+Math.random()*4.4, z=-2.6+Math.random()*5.4; if(!this.blocked(x,z,obs)){ this.x=x; this.z=z; break; } } this.state='idle'; this.tNext=1; this.inHouse=false; this.target=null; };
Dog.prototype.house=function(){ var l=this.room.find('dhouse'); return l.length?l[0]:null; };
Dog.prototype.housePts=function(h){ var th=(h.it.r|0)*PI/2, s=Math.sin(th), c=Math.cos(th); function W(lx,lz){ return [h.it.x+lx*c+lz*s, h.it.z-lx*s+lz*c]; } var dp=W(0,-.78), ip=W(0,-.06), fw=[-s,-c]; return {door:dp,inner:ip,face:Math.atan2(-fw[0],-fw[1]),out:fw}; };
Dog.prototype.choose=function(){ var R=this.room, P=G3.state().P, r=Math.random(), st=this.state, h=this.house(), pets;
  if(this.cmd==='house'&&h){ this.cmd=null; this.go('house',this.housePts(h).door); return; }
  var opts=[]; if(h) opts.push(['house',3]); var cu=R.find('dcush'); if(cu.length) opts.push(['cushion',2]); var fo=R.find('dfood'); if(fo.length) opts.push(['eat',1.5]); var wa=R.find('dwater'); if(wa.length) opts.push(['drink',1]); var ty=R.find('dtoy'); if(ty.length) opts.push(['toy',1.5]); opts.push(['wander',2]); if(Math.hypot(P.px-this.x,P.pz-this.z)<2.4) opts.push(['greet',2.5]);
  var tot=0; opts.forEach(function(o){ tot+=o[1]; }); var pick=Math.random()*tot, kind='wander'; for(var i=0;i<opts.length;i++){ pick-=opts[i][1]; if(pick<=0){ kind=opts[i][0]; break; } }
  var tg=null; if(kind==='house') tg=this.housePts(h).door; else if(kind==='cushion') tg=[cu[0].it.x,cu[0].it.z]; else if(kind==='eat') tg=[fo[0].it.x,fo[0].it.z+.28]; else if(kind==='drink') tg=[wa[0].it.x,wa[0].it.z+.28]; else if(kind==='toy') tg=[ty[0].it.x,ty[0].it.z+.2]; else if(kind==='greet') tg=[P.px+.2,P.pz-.7];
  else { var obs=this.obstacles(false); for(var k=0;k<20;k++){ var x=-2.2+Math.random()*4.4, z=-2.6+Math.random()*5.4; if(!this.blocked(x,z,obs)){ tg=[x,z]; break; } } if(!tg) tg=[this.x,this.z]; }
  this.go(kind,tg); };
Dog.prototype.go=function(kind,tg){ this.kind=kind; this.target=tg; this.state='walk'; this.stuck=0; };
Dog.prototype.arrive=function(){ var k=this.kind, h=this.house(); this.target=null;
  if(k==='house'&&h){ this.state='enter'; this.enter=this.housePts(h); this.target=this.enter.inner; this.inHouse=true; return; }
  if(k==='eat'){ this.state='eat'; this.tNext=3+Math.random()*2; } else if(k==='drink'){ this.state='eat'; this.tNext=2.5+Math.random()*1.5; } else if(k==='cushion'){ this.state='lie'; this.tNext=6+Math.random()*5; } else if(k==='toy'){ this.state='play'; this.tNext=3+Math.random()*2; } else if(k==='greet'){ this.state='sit'; this.tNext=4+Math.random()*3; } else { this.state='sit'; this.tNext=1.5+Math.random()*2; if(Math.random()<.4) this.state='idle'; } };
Dog.prototype.move=function(dt,tx,tz,spd,entering){ var dx=tx-this.x, dz=tz-this.z, d=Math.hypot(dx,dz); if(d<.06) return true; var step=Math.min(d,spd*dt), a=Math.atan2(dz,dx), obs=this.obstacles(entering||this.inHouse), ok=false, tries=[0,.7,-.7,1.4,-1.4,2.1,-2.1];
  for(var i=0;i<tries.length;i++){ var aa=a+tries[i], nx=this.x+Math.cos(aa)*step, nz=this.z+Math.sin(aa)*step; if(entering||!this.blocked(nx,nz,obs)||i===0&&this.blocked(this.x,this.z,obs)){ this.x=nx; this.z=nz; this.want=Math.atan2(-Math.cos(aa),-Math.sin(aa)); this.want=Math.atan2(-(Math.cos(aa)),-(Math.sin(aa))); ok=true; break; } }
  if(!ok) this.stuck+=dt; else this.stuck=0; return false; };
function lerpA(a,b,k){ var d=((b-a+PI)%(2*PI)+2*PI)%(2*PI)-PI; return a+d*k; }
Dog.prototype.update=function(dt){ var R=this.room, st=this.state, N=this.N, pose=this.pose; this.t+=dt; var P=G3.state().P, h=this.house(); if(this.inHouse&&!h){ this.inHouse=false; if(st==='sleep'||st==='enter') this.state=st='idle'; }
  var spd=0, tp={y:0,rx:0,head:0,leg:[0,0,0,0],tail:.5,tongue:false};
  if(st==='idle'){ tp.tail=.7; this.tNext-=dt; if(this.tNext<=0) this.choose(); this.face(P,dt,.3); }
  else if(st==='walk'){ if(this.target){ var done=this.move(dt,this.target[0],this.target[1],.75); this.spd=.75; this.walk+=dt*9; tp.tail=.6; if(done||this.stuck>1.6){ this.arrive(); } } else this.state='idle'; }
  else if(st==='enter'){ var e=this.enter; this.walk+=dt*6; var dn=this.move(dt,e.inner[0],e.inner[1],.5,true); if(dn){ this.state='sleep'; this.tNext=9+Math.random()*7; this.psi=e.face; } }
  else if(st==='sleep'){ tp.y=-.13+(h?.05:0); tp.rx=0; tp.head=-.55; tp.leg=[1.35,1.35,-1.3,-1.3]; tp.tail=.08; this.tNext-=dt; if(this.cmd==='wake'||this.tNext<=0){ this.cmd=null; this.state='exit'; } }
  else if(st==='exit'){ var hh=h?this.housePts(h):null; if(!hh){ this.state='idle'; this.inHouse=false; } else { this.walk+=dt*6; var d2=this.move(dt,hh.door[0],hh.door[1],.55,true); if(d2){ this.inHouse=false; this.state='idle'; this.tNext=1.5; } } }
  else if(st==='eat'){ tp.head=-.75; tp.rx=.12; tp.tongue=true; tp.tail=.9; this.tNext-=dt; if(this.tNext<=0) this.state='idle'; }
  else if(st==='lie'){ tp.y=-.13; tp.head=-.1; tp.leg=[1.35,1.35,-1.3,-1.3]; tp.tail=.25; this.tNext-=dt; if(this.tNext<=0) this.state='idle'; }
  else if(st==='sit'){ tp.y=-.07; tp.rx=-.6; tp.leg=[.6,.6,1.3,1.3]; tp.head=.5; tp.tail=1; this.face(P,dt,.4); this.tNext-=dt; if(this.tNext<=0) this.state='idle'; }
  else if(st==='play'){ tp.y=Math.abs(Math.sin(this.t*7))*.07; tp.head=-.3; tp.tail=1.4; tp.tongue=true; tp.leg=[Math.sin(this.t*7)*.5,-Math.sin(this.t*7)*.5,0,0]; this.tNext-=dt; if(this.tNext<=0) this.state='idle'; }
  if(st==='walk'||st==='enter'||st==='exit'){ var sw=Math.sin(this.walk)*.7; tp.leg=[sw,-sw,-sw,sw]; tp.y=Math.abs(Math.sin(this.walk))*.025; tp.tail=.9; if(this.want!=null) this.psi=lerpA(this.psi,this.want,Math.min(1,dt*8)); }
  var k=Math.min(1,dt*9); pose.y+=(tp.y-pose.y)*k; pose.rx+=(tp.rx-pose.rx)*k; pose.head+=(tp.head-pose.head)*k; for(var i=0;i<4;i++) pose.leg[i]+=(tp.leg[i]-pose.leg[i])*k; pose.tail+=(tp.tail-pose.tail)*k;
  var yy=(this.inHouse&&(st==='sleep'||st==='enter'||st==='exit'))?.05:0;
  this.g.position.set(this.x,yy,this.z); this.g.rotation.y=this.psi; N.pivot.position.y=pose.y; N.pivot.rotation.x=pose.rx;
  N.head.rotation.x=pose.head+(st==='eat'?Math.sin(this.t*9)*.08:0); N.head.rotation.z=(st==='idle'||st==='sit')?Math.sin(this.t*.8)*.12:0;
  for(i=0;i<4;i++) N.legs[i].rotation.x=pose.leg[i]; N.tail.rotation.y=Math.sin(this.t*(8+pose.tail*8))*pose.tail*.7; N.tail.rotation.x=-.2+Math.sin(this.t*3)*.05; N.tongue.visible=!!tp.tongue&&Math.sin(this.t*6)>-.4;
  N.eL.rotation.z=-.5+(st==='walk'?Math.sin(this.walk*2)*.12:0); N.eR.rotation.z=.5-(st==='walk'?Math.sin(this.walk*2)*.12:0); N.body.scale.y=1+(st==='sleep'?Math.sin(this.t*1.8)*.03:0);
  var slp=st==='sleep'; this.zz.visible=slp; if(slp){ var u=(this.t*.5)%1; this.zz.position.set(this.x+(h?0:0),(this.inHouse?1.05:.7)+u*.3,this.z+(this.inHouse?-.1:0)); this.zz.material.opacity=1-u*.9; this.zz.scale.setScalar(.4+u*.25); } };
Dog.prototype.face=function(P,dt,k){ var dx=P.px-this.x, dz=P.pz-this.z; if(Math.hypot(dx,dz)<3.5) this.psi=lerpA(this.psi,Math.atan2(-dx,-dz),Math.min(1,dt*3*k)); };
Dog.prototype.call=function(){ var h=this.house(); if(!h){ toast('나무집을 먼저 놓아 주세요'); return; } if(this.state==='sleep'||this.inHouse){ this.cmd='wake'; toast('🐶 일어났어요!'); } else { this.cmd='house'; this.state='idle'; this.tNext=0; toast('🐶 나무집으로 들어가서 잘 거예요'); } };
function toast(t){ try{ if(window.showToast) showToast(t); }catch(e){} }

/* ───────── 방 빌더 등록 ───────── */
var DYR=null, SWR=null, FOY=null, d3Hidden=false;
window.ROOM_BUILDERS.home=function(G3b){ FOY=buildFoyer(G3b); return FOY; };
window.ROOM_BUILDERS.home_dy=function(G3b){
  var r=mkRoom(G3b,'dy','다윤방',{floor:planksTex('#e6c9a0','#d9b88a','#b99a6e','dy'),floorC:0xe0c298,wall:dotsTex('#fbe4d8','#f6c9b8','dy'),wain:0xf6e7d4,trim:0xfffaf2,slab:0xe8cdb8,door:0x9ec3a6},DEF_DY,'home_dy'); DYR=r.room;
  var dog=new Dog(r.room,r.grp); DOG=dog; HUI.onHouse=function(rm,o){ if(rm===DYR) dog.call(); };
  r.grp.userData.update=function(dt){ glassTick(G3b); beamTick(r.room,G3b); r.room.update(dt); dog.update(dt); try{ var D=G3b.chars&&G3b.chars.D3; if(D&&D.group){ D.group.visible=false; d3Hidden=true; } }catch(e){} };
  return r.grp; };
window.ROOM_BUILDERS.home_sw=function(G3b){
  var r=mkRoom(G3b,'sw','상원방',{floor:planksTex('#c9c4bc','#bab5ad','#9a958d','sw'),floorC:0xb4afa7,wall:stripeTex('#d4dde8','#c2cedc','sw'),wain:0x7d8da3,trim:0xf4f6f9,slab:0xaab6c4,door:0x3d5573},DEF_SW,'home_sw'); SWR=r.room;
  r.grp.userData.update=function(dt){ glassTick(G3b); beamTick(r.room,G3b); r.room.update(dt); };
  return r.grp; };
['home','home_dy','home_sw'].forEach(function(id){ var f=window.ROOM_BUILDERS[id]; f._xw=1; f.__dw=1; });   /* 다른 모듈의 자동 래핑(재고 다락·창고 포털, 자동 몰딩) 제외 */
/* 강아지 동반자(D3)는 다윤방에서만 숨기고 나오면 복구 */
setInterval(function(){ if(!d3Hidden) return; var inf=null; try{ inf=window.engine3d&&engine3d._info(); }catch(e){} if(inf&&inf.mode==='room'&&inf.room==='home_dy') return; try{ var D=G3.chars&&G3.chars.D3; if(D&&D.group) D.group.visible=true; }catch(e){} d3Hidden=false; },250);

/* ───────── 포털·메타·사연 ───────── */
window.ROOM_PORTALS.home=[{x:1.45,z:2.45,r:.5,to:'home_dy',label:'다윤방'},{x:-1.45,z:2.45,r:.5,to:'home_sw',label:'상원방'}];
window.ROOM_META.home_dy={parent:'home',spawn:[0,-2.7],backAt:[1.45,1.4]};
window.ROOM_META.home_sw={parent:'home',spawn:[0,-2.7],backAt:[-1.45,1.4]};
window.STORIES.home={t:'우리집',s:'화면 왼쪽 문은 다윤방, 오른쪽 문은 상원방이에요. 방에 들어가 🛋️ 꾸미기로 가구와 가전을 놓아 보세요.'};
window.STORIES.home_dy={t:'다윤방',s:'따뜻한 파스텔 방. 구석의 나무집에서 강아지가 놀고 잔답니다.'};
window.STORIES.home_sw={t:'상원방',s:'차분한 블루·그레이 방. 침대, 책상, TV를 마음대로 옮겨 보세요.'};
window.HOMEROOMS={get dy(){ return DYR; },get sw(){ return SWR; },get dog(){ return DOG; },ROOM:ROOM};
})();
