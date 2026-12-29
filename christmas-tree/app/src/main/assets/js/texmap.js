/* texmap.js — 🧱 진짜 재질 무늬: 아스팔트 알갱이·잔디 결·보도블록·미장 벽 / 벽돌·나무널·기와·바위. window.TEXMAP
 *  그림 두 장(512², 칸마다 흑백 무늬 하나)을 코드로 그려 모든 고정된 재질이 나눠 쓴다. 좌표는 세계 좌표라 UV 가 없는 구운 메시에도 이음매 없이 깔린다.
 *  섞는 셰이더는 engine.js curveMat(txGo). 여기서는 그림을 만들고, 어느 재질이 땅(1)·건물(2)·찻길(3)·방(4)인지 표시(m._tx)하고, 세기(G3.TX)를 맞춘다.
 *  멀어지면 밉맵이 평균(0.5=변화 없음)으로 수렴해 어른거리지 않는다. 그리기 횟수는 늘지 않는다.
 */
(function(){
'use strict';
if(typeof THREE==='undefined'||!window.G3||!G3.TX) return; var T=THREE, N=512, TM=window.TEXMAP={on:1,n:0,ms:0,k:{f:1,w:1}};
var seed=7; function rnd(){ seed=(seed*16807)%2147483647; return seed/2147483647; }
/* 이어 붙는 부드러운 잡음: 가로 cx 칸, 세로 cy 칸 */
function vn(cx,cy){ cy=cy||cx; var g=new Float32Array(cx*cy), o=new Float32Array(N*N), i, j, X0=new Int32Array(N), X1=new Int32Array(N), FX=new Float32Array(N); for(i=0;i<g.length;i++) g[i]=rnd(); for(i=0;i<N;i++){ var u=i*cx/N, a=Math.floor(u), f=u-a; X0[i]=a%cx; X1[i]=(a+1)%cx; FX[i]=f*f*(3-2*f); }
  for(j=0;j<N;j++){ var v=j*cy/N, b=Math.floor(v), h=v-b, r0=(b%cy)*cx, r1=((b+1)%cy)*cx, p=j*N; h=h*h*(3-2*h); for(i=0;i<N;i++){ var x0=X0[i], x1=X1[i], k=FX[i], A=g[r0+x0], B=g[r1+x0]; A+=(g[r0+x1]-A)*k; B+=(g[r1+x1]-B)*k; o[p+i]=A+(B-A)*h; } } return o; }
function mk(f){ var o=new Float32Array(N*N), p=0; for(var j=0;j<N;j++) for(var i=0;i<N;i++) o[p]=f(i,j,p++); return o; }
/* 평균 0.5, 퍼짐 sd 로 고른다 */
function fit(a,sd){ var m=0, s=0, i, n=a.length; for(i=0;i<n;i++) m+=a[i]; m/=n; for(i=0;i<n;i++) s+=(a[i]-m)*(a[i]-m); s=Math.sqrt(s/n)||1; for(i=0;i<n;i++) a[i]=.5+(a[i]-m)/s*sd; return a; }
function tone(n){ var t=new Float32Array(n); for(var i=0;i<n;i++) t[i]=rnd()-.5; return t; }
/* 줄눈이 있는 블록(가로 c칸·세로 r줄, 한 줄씩 어긋남) */
function blocks(c,r,jw,grain,amp,sh){ var W=N/c, H=N/r, t=tone(c*r); return mk(function(i,j,p){ var row=Math.floor(j/H), x=(i+(row&1?W/2:0))%N, col=Math.floor(x/W), fx=x-col*W, fy=j-row*H, e=Math.min(fx,W-fx,fy,H-fy), v=t[row*c+col]*amp+(grain[p]-.5)*.55; if(e<jw) return -1.05+(grain[p]-.5)*.4; if(e<jw+2.2) v+=(fy>H/2?1:-1)*sh*(1-(e-jw)/2.2)+(fx<W/2?.5:-.5)*sh*(1-(e-jw)/2.2); return v; }); }
/* 둥근 알갱이 하나 */
function dot(a,cx,cy,r,v){ var R=Math.ceil(r), x0=cx|0, y0=cy|0; for(var j=-R;j<=R;j++) for(var i=-R;i<=R;i++){ var d=Math.hypot(x0+i-cx,y0+j-cy); if(d>r) continue; var P=((y0+j+N)%N)*N+((x0+i+N)%N); a[P]=a[P]*.25+v*.75; } }
/* 깨진 돌 조각(보로노이): 칸마다 밝기, 조각 사이 거리 */
function cells(c,warp,amt){ var W=N/c, px=new Float32Array(c*c), py=new Float32Array(c*c), t=tone(c*c), id=new Float32Array(N*N), ed=new Float32Array(N*N), i, j, p=0; for(i=0;i<c*c;i++){ px[i]=rnd(); py[i]=rnd(); }
  for(j=0;j<N;j++) for(i=0;i<N;i++,p++){ var X=i+(warp[p]-.5)*amt, Y=j+(warp[(p+N*37+91)%(N*N)]-.5)*amt, cx=Math.floor(X/W), cy=Math.floor(Y/W), a=1e9, b=1e9, k=0; for(var v=-1;v<2;v++) for(var u=-1;u<2;u++){ var gx=cx+u, gy=cy+v, q=((gy+c)%c)*c+((gx+c)%c), dx=(gx+px[q])*W-X, dy=(gy+py[q])*W-Y, d=Math.sqrt(dx*dx+dy*dy); if(d<a){ b=a; a=d; k=q; } else if(d<b) b=d; } id[p]=t[k]; ed[p]=b-a; } return {id:id,ed:ed}; }
function pack(a,b,c,d){ var o=new Uint8Array(N*N*4); for(var i=0,p=0;i<N*N;i++){ o[p++]=q(a[i]); o[p++]=q(b[i]); o[p++]=q(c[i]); o[p++]=q(d[i]); } function q(v){ v=v*255|0; return v<0?0:v>255?255:v; } var t=new T.DataTexture(o,N,N,T.RGBAFormat,T.UnsignedByteType); t.wrapS=t.wrapT=T.RepeatWrapping; t.magFilter=T.LinearFilter; t.minFilter=T.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=Math.min(4,G3.renderer.capabilities.getMaxAnisotropy()); t.needsUpdate=true; return t; }
function make(){ var t0=performance.now(), n4=vn(5), n8=vn(9), n20=vn(20), n48=vn(48), n96=vn(96), n170=vn(170), n256=vn(256), i;
  /* 아스팔트: 잔 골재 + 밝은 돌 + 패인 점 + 넓은 얼룩 */ var asp=mk(function(x,y,p){ return (n256[p]-.5)*.55+(n170[p]-.5)*.25; }); for(i=0;i<15000;i++) dot(asp,rnd()*N,rnd()*N,.7+rnd()*rnd()*2.1,(rnd()-.46)*1.15); fit(asp,.16);
  /* 잔디: 짧은 풀잎을 겹겹이 */ var gr=mk(function(x,y,p){ return (n8[p]-.5)*.55+(n48[p]-.5)*.5+(n256[p]-.5)*.25; }); for(i=0;i<8200;i++){ var x=rnd()*N, y=rnd()*N, a=-Math.PI/2+(rnd()-.5)*2.1, L=9+rnd()*17, v=(rnd()-.42)*1.0, dx=Math.cos(a), dy=Math.sin(a); for(var k=0;k<L;k++){ var ix=(x+dx*k)|0, iy=(y+dy*k)|0, w=k<L*.65?2:1; for(var q=0;q<w;q++){ var P=((iy+N)%N)*N+((ix+q+N)%N); gr[P]=gr[P]*.35+(v+.30*k/L)*.65; } } } fit(gr,.17);
  /* 보도블록 60×30cm */ var pav=fit(blocks(4,8,2.4,mk(function(x,y,p){ return n256[p]*.6+n48[p]*.4; }),.55,.30),.15);
  /* 미장·콘크리트 */ var pl=fit(mk(function(x,y,p){ return (n256[p]-.5)*.7+(n96[p]-.5)*.6+(n20[p]-.5)*.7+(n4[p]-.5)*.9; }),.14);
  /* 벽돌 48×15cm */ var br=fit(blocks(5,16,2.3,mk(function(x,y,p){ return n170[p]*.55+n256[p]*.45; }),.95,.32),.16);
  /* 나무널: 결은 옆으로 길게, 널마다 밝기가 다르고 이음 자리가 있다 */ var ga=vn(7,150), gb=vn(18,256), R=12, wt=tone(R), wj=tone(R), wood=fit(mk(function(x,y,p){ var h=N/R, r=Math.floor(y/h), f=y-r*h, v=wt[r]*.9+(ga[p]-.5)*1.1+(gb[p]-.5)*.6; if(f<1.8||h-f<.9) return -1.5; var jx=Math.abs(x-(wj[r]+.5)*N); if(jx<1.1) return -1.3; return v; }),.15);
  /* 기와: 아래 끝이 둥글고 위 장이 아래 장을 덮는다 */ var rt=tone(64), tile=fit(mk(function(x,y,p){ var W=N/8, r=Math.floor(y/W), X=(x+(r&1?W/2:0))%N, c=Math.floor(X/W), fx=(X-c*W)/W*2-1, fy=(y-r*W)/W, lip=.10+.16*fx*fx, v=rt[r*8+c]*.7+(n170[p]-.5)*.4+.35*(1-fx*fx); if(fy<lip) return -1.3+(fy/lip)*.4; if(Math.abs(fx)>.955) return -1.0; return v-(fy-lip)*.75+.3; }),.17);
  /* 바위: 층과 금 */ var ce=cells(6,n20,46), cf=cells(15,n48,16), rock=fit(mk(function(x,y,p){ var e=ce.ed[p], v=ce.id[p]*.75+cf.id[p]*.35+(n4[p]-.5)*.5+(n96[p]-.5)*.55+(n256[p]-.5)*.4; if(e<5) v-=.75*(1-e/5); if(cf.ed[p]<2.2) v-=.28; return v; }),.16);
  G3.TX.a.value=pack(asp,gr,pav,pl); G3.TX.b.value=pack(br,wood,tile,rock); TM.ms=Math.round(performance.now()-t0); }
/* ── 어느 재질에 까나 ── */
var MOV=/^(charactersRoot|life|lm_npc|lm_steam|weather|roomsRoot|balloon|villagers|fpv|swim|swimfx|sky|clouds|job_folk|realtown|roomroot|traffic|bus|busdrive|car|transit|taxi|moto|act_(?!mono).*)$/i, NAT=/^(_ground|_ground_far|terrain|terrain_ext|terrain_more|terrain_acts|groundmap|layout_annex|northland|waterfall|worldfix|hangang|brooks)$/;
function moving(o){ for(var q=o;q&&q!==G3.scene;q=q.parent){ var u=q.userData; if(u&&(u.seats||u.wheels||u.npc)) return true; } return false; }
function scan(){ var top=G3.scene.children, n=0, late=[]; top.forEach(function(g){ if(MOV.test(g.name)||g.isLight||g===G3.camera) return; var rd=/road|cross|uturn/i.test(g.name)&&g.name!=='roadside', nat=NAT.test(g.name); g.traverse(function(o){ if(!o.isMesh||!o.material) return; (Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){ if(!m._tx||!m._sn||!(m._sn.value>0)||m.map||m.transparent||!m.isMeshStandardMaterial) return; if(m._txs&&!(nat&&m._txs===2)) return; if(moving(o)) return; var road=rd&&m._sn.value<.5; m._txs=road?3:nat?1:2; m._tx.value=m._txs; n++; }); }); }); TM.n+=n; return n; }
TM.scan=scan;
/* 방: 큰 면(바닥·벽·긴 탁자)만. 사람·작은 소품은 그대로 */
var RM=null, RN=0, bx=new T.Box3(), vv=new T.Vector3(); TM.room=function(id){ var r=window.ROOM_ROOT?ROOM_ROOT(id):null; if(!r||!TM.on) return; if(r!==RM){ RM=r; RN=0; } RN++; if(RN!==2&&RN!==40) return; r.traverse(function(o){ if(!o.isMesh||o.isInstancedMesh||!o.material||Array.isArray(o.material)||!o.geometry) return; var m=o.material; if(m._txs||!m._tx||m.map||m.transparent||!m.isMeshStandardMaterial||m.emissiveIntensity>.3&&m.emissive&&m.emissive.getHex()) return; var g=o.geometry; if(!g.boundingBox) g.computeBoundingBox(); bx.copy(g.boundingBox).applyMatrix4(o.matrixWorld).getSize(vv); if(Math.max(vv.x,vv.y,vv.z)<2.4||moving(o)) return; m._txs=4; m._tx.value=4; TM.r=(TM.r||0)+1; }); };
var t=0, tries=0;
G3.register('texmap',{build:function(){ try{ make(); }catch(e){ console.warn('[texmap]',e); TM.on=0; } },
  update:function(dt,G){ var U=G3.TX.k.value; t-=dt; if(t<=0){ t=tries<12?1.5:12; tries++; try{ scan(); }catch(e){ console.warn('[texmap] scan',e); } }
    var on=TM.on&&!(window.AUTOQ&&AUTOQ.lv>=3)?1:0, fp=window.FPV&&FPV.on&&!FPV.lowQ; U.x=on*TM.k.f*(fp?0:1); U.y=on*TM.k.w; }});
})();
