/* texmap.js — 🧱 PBR 텍스처: 아스팔트·잔디·보도블록·미장 벽·벽돌·나무널·기와·바위. window.TEXMAP
 *  재질마다 512² 한 칸에 네 가지를 담는다: R 색 변화(0.5=그대로) · GB 노멀(면이 기운 방향) · A 거칠기. 여덟 칸을 텍스처 배열 하나로 묶어 한 점에 한 번만 읽는다.
 *  그림은 코드로 그린다(높이를 먼저 만들고 이웃 차이로 노멀을 낸다). 좌표는 세계 좌표라 UV 가 없는 구운 메시에도 이음매 없이 깔린다(2.4m 마다 반복).
 *  섞는 셰이더는 engine.js curveMat(txGo). 여기서는 그림을 만들고, 어느 재질이 땅(1)·건물(2)·찻길(3)·방(4)인지 표시(m._tx)하고, 세기(G3.TX)를 맞춘다.
 *  멀어지면 밉맵이 평균(변화 없음·평평함)으로 수렴해 어른거리지 않는다. 그리기 횟수는 늘지 않는다. WebGL1 기기에서는 무늬 없이 그린다.
 */
(function(){
'use strict';
if(typeof THREE==='undefined'||!window.G3||!G3.TX) return; var T=THREE, N=512, TM=window.TEXMAP={on:1,n:0,ms:0,k:{f:1,w:1},names:['asphalt','grass','paver','plaster','brick','wood','roof','rock']};
var seed=7; function rnd(){ seed=(seed*16807)%2147483647; return seed/2147483647; }
/* 이어 붙는 부드러운 잡음: 가로 cx 칸, 세로 cy 칸 */
function vn(cx,cy){ cy=cy||cx; var g=new Float32Array(cx*cy), o=new Float32Array(N*N), i, j, X0=new Int32Array(N), X1=new Int32Array(N), FX=new Float32Array(N); for(i=0;i<g.length;i++) g[i]=rnd(); for(i=0;i<N;i++){ var u=i*cx/N, a=Math.floor(u), f=u-a; X0[i]=a%cx; X1[i]=(a+1)%cx; FX[i]=f*f*(3-2*f); }
  for(j=0;j<N;j++){ var v=j*cy/N, b=Math.floor(v), h=v-b, r0=(b%cy)*cx, r1=((b+1)%cy)*cx, p=j*N; h=h*h*(3-2*h); for(i=0;i<N;i++){ var x0=X0[i], x1=X1[i], k=FX[i], A=g[r0+x0], B=g[r1+x0]; A+=(g[r0+x1]-A)*k; B+=(g[r1+x1]-B)*k; o[p+i]=A+(B-A)*h; } } return o; }
function mk(f){ var o=new Float32Array(N*N), p=0; for(var j=0;j<N;j++) for(var i=0;i<N;i++) o[p]=f(i,j,p++); return o; }
/* 평균 m, 퍼짐 sd 로 고른다 */
function fit(a,sd,c){ var m=0, s=0, i, n=a.length; c=c==null?.5:c; for(i=0;i<n;i++) m+=a[i]; m/=n; for(i=0;i<n;i++) s+=(a[i]-m)*(a[i]-m); s=Math.sqrt(s/n)||1; for(i=0;i<n;i++) a[i]=c+(a[i]-m)/s*sd; return a; }
function tone(n){ var t=new Float32Array(n); for(var i=0;i<n;i++) t[i]=rnd()-.5; return t; }
/* 둥근 알갱이 하나: 색과 높이 */
function dot(a,h,cx,cy,r,v,up){ var R=Math.ceil(r), x0=cx|0, y0=cy|0; for(var j=-R;j<=R;j++) for(var i=-R;i<=R;i++){ var d=Math.hypot(x0+i-cx,y0+j-cy); if(d>r) continue; var P=((y0+j+N)%N)*N+((x0+i+N)%N); a[P]=a[P]*.25+v*.75; h[P]=Math.max(h[P],up*Math.sqrt(1-d*d/(r*r+.01))); } }
/* 줄눈이 있는 블록(가로 c칸·세로 r줄, 한 줄씩 어긋남): 색·높이(가장자리를 둥글린다)·거칠기 */
function blocks(c,r,jw,bev,grain,amp,ro,rj){ var W=N/c, H=N/r, t=tone(c*r), tl=tone(c*r), A=new Float32Array(N*N), D=new Float32Array(N*N), Q=new Float32Array(N*N); mk(function(i,j,p){ var row=Math.floor(j/H), x=(i+(row&1?W/2:0))%N, col=Math.floor(x/W), k=row*c+col, fx=x-col*W, fy=j-row*H, e=Math.min(fx,W-fx,fy,H-fy)+(grain[p]-.5)*1.3, g=grain[p]-.5; if(e<jw){ A[p]=-1.0+g*.4; D[p]=g*.10; Q[p]=rj; } else { A[p]=t[k]*amp+g*.5; D[p]=Math.min(1,(e-jw)/bev+.25)+g*.22+tl[k]*.22*(fx/W-.5); Q[p]=ro+g*.22+t[k]*.10; } return 0; }); return {a:A,h:D,r:Q}; }
/* 재질 한 칸 굽기: 색(a) 높이(h, 단위 px) 거칠기(r) */
function bake(out,l,a,h,k,r){ var p=0, o=l*N*N*4; for(var y=0;y<N;y++){ var u=((y+N-1)%N)*N, d=((y+1)%N)*N, w=y*N; for(var x=0;x<N;x++,p++){ var nx=(h[w+(x+N-1)%N]-h[w+(x+1)%N])*k, ny=(h[u+x]-h[d+x])*k, q=1/Math.sqrt(1+nx*nx+ny*ny), v=a[p]*255, ro=(typeof r==='number'?r:r[p])*255; out[o++]=v<0?0:v>255?255:v; out[o++]=(nx*q*.5+.5)*255; out[o++]=(ny*q*.5+.5)*255; out[o++]=ro<0?0:ro>255?255:ro; } } }
/* 깨진 돌 조각(보로노이): 칸마다 밝기, 조각 사이 거리 */
function cells(c,warp,amt){ var W=N/c, px=new Float32Array(c*c), py=new Float32Array(c*c), t=tone(c*c), id=new Float32Array(N*N), ed=new Float32Array(N*N), i, j, p=0; for(i=0;i<c*c;i++){ px[i]=rnd(); py[i]=rnd(); }
  for(j=0;j<N;j++) for(i=0;i<N;i++,p++){ var X=i+(warp[p]-.5)*amt, Y=j+(warp[(p+N*37+91)%(N*N)]-.5)*amt, cx=Math.floor(X/W), cy=Math.floor(Y/W), a=1e9, b=1e9, k=0; for(var v=-1;v<2;v++) for(var u=-1;u<2;u++){ var gx=cx+u, gy=cy+v, q=((gy+c)%c)*c+((gx+c)%c), dx=(gx+px[q])*W-X, dy=(gy+py[q])*W-Y, d=Math.sqrt(dx*dx+dy*dy); if(d<a){ b=a; a=d; k=q; } else if(d<b) b=d; } id[p]=t[k]; ed[p]=b-a; } return {id:id,ed:ed}; }
function make(){ var t0=performance.now(), n4=vn(5), n8=vn(9), n20=vn(20), n48=vn(48), n96=vn(96), n170=vn(170), n256=vn(256), i, O=new Uint8Array(N*N*4*8), a, h, q;
  /* 0 아스팔트: 굵고 잔 골재 */ a=mk(function(x,y,p){ return (n256[p]-.5)*.55+(n170[p]-.5)*.25; }); h=mk(function(x,y,p){ return n256[p]*.25; }); for(i=0;i<15000;i++) dot(a,h,rnd()*N,rnd()*N,.7+rnd()*rnd()*2.1,(rnd()-.46)*1.15,.45+rnd()*.55); bake(O,0,fit(a,.13),h,.42,mk(function(x,y,p){ return .86+(n20[p]-.5)*.16-h[p]*.08; }));
  /* 1 잔디: 짧은 풀잎을 겹겹이 */ a=mk(function(x,y,p){ return (n8[p]-.5)*.55+(n48[p]-.5)*.5+(n256[p]-.5)*.25; }); h=mk(function(x,y,p){ return n48[p]*.5; }); for(i=0;i<8200;i++){ var x=rnd()*N, y=rnd()*N, an=-Math.PI/2+(rnd()-.5)*2.1, L=9+rnd()*17, v=(rnd()-.42), dx=Math.cos(an), dy=Math.sin(an), lift=rnd(); for(var k=0;k<L;k++){ var ix=(x+dx*k)|0, iy=(y+dy*k)|0, w=k<L*.65?2:1; for(q=0;q<w;q++){ var P=((iy+N)%N)*N+((ix+q+N)%N); a[P]=a[P]*.35+(v+.30*k/L)*.65; h[P]=lift+.6*k/L; } } } bake(O,1,fit(a,.17),h,.34,.92);
  /* 2 보도블록 60×30cm */ q=blocks(4,8,2.2,3.2,mk(function(x,y,p){ return n256[p]*.6+n48[p]*.4; }),.55,.80,.95); bake(O,2,fit(q.a,.15),q.h,.95,q.r);
  /* 3 미장·콘크리트 */ a=mk(function(x,y,p){ return (n256[p]-.5)*.7+(n96[p]-.5)*.6+(n20[p]-.5)*.7+(n4[p]-.5)*.9; }); h=mk(function(x,y,p){ return n96[p]*.7+n256[p]*.5+n20[p]*.8; }); bake(O,3,fit(a,.14),h,.36,.90);
  /* 4 벽돌 48×15cm */ q=blocks(5,16,2.3,2.2,mk(function(x,y,p){ return n170[p]*.55+n256[p]*.45; }),.95,.84,.96); bake(O,4,fit(q.a,.16),q.h,1.05,q.r);
  /* 5 나무널: 결은 옆으로 길게, 널마다 밝기가 다르고 이음 자리가 있다 */ var ga=vn(7,150), gb=vn(18,256), R=12, wt=tone(R), wj=tone(R), RO=new Float32Array(N*N); h=new Float32Array(N*N); a=mk(function(x,y,p){ var H=N/R, r=Math.floor(y/H), f=y-r*H, g=(ga[p]-.5)*1.1+(gb[p]-.5)*.6, e=Math.min(f,H-f), jx=Math.abs(x-(wj[r]+.5)*N); RO[p]=.62+(ga[p]-.5)*.25; if(e<1.2||jx<1.1){ h[p]=0; RO[p]=.95; return -1.45; } h[p]=Math.min(1,(e-1.2)/2.6+.3)+g*.22; return wt[r]*.9+g; }); bake(O,5,fit(a,.15),h,.85,RO);
  /* 6 기와: 가운데가 볼록하고 위 장이 아래 장을 덮는다 */ var rt=tone(64); h=new Float32Array(N*N); a=mk(function(x,y,p){ var W=N/8, r=Math.floor(y/W), X=(x+(r&1?W/2:0))%N, c=Math.floor(X/W), fx=(X-c*W)/W*2-1, fy=(y-r*W)/W, lip=.10+.16*fx*fx, v=rt[r*8+c]*.7+(n170[p]-.5)*.4; if(fy<lip){ h[p]=1.5*(1-fy)-2.2; return -1.2; } h[p]=9*(1-fx*fx)*.55+(1-fy)*5+n96[p]*.5; return Math.abs(fx)>.955?-.8:v+.2; }); bake(O,6,fit(a,.13),h,.60,.66);
  /* 7 바위: 갈라진 조각마다 높이가 다르다 */ var ce=cells(6,n20,46), cf=cells(15,n48,16); h=new Float32Array(N*N); a=mk(function(x,y,p){ var e=ce.ed[p], v=ce.id[p]*.75+cf.id[p]*.35+(n4[p]-.5)*.5+(n96[p]-.5)*.55+(n256[p]-.5)*.4; h[p]=Math.min(1,e/11)*1.5+Math.min(1,cf.ed[p]/5)*.18+ce.id[p]*1.4+n20[p]*4+n48[p]*2.4+n170[p]*.7; if(e<5) v-=.6*(1-e/5); return v; }); bake(O,7,fit(a,.15),h,.55,.88);
  var t=new T.DataTexture2DArray(O,N,N,8); t.format=T.RGBAFormat; t.type=T.UnsignedByteType; t.wrapS=t.wrapT=T.RepeatWrapping; t.magFilter=T.LinearFilter; t.minFilter=T.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=Math.min(2,G3.renderer.capabilities.getMaxAnisotropy()); t.needsUpdate=true; G3.TX.p.value=t; TM.ms=Math.round(performance.now()-t0); }
/* ── 어느 재질에 까나 ── */
var MOV=/^(charactersRoot|life|lm_npc|lm_steam|weather|roomsRoot|balloon|villagers|fpv|swim|swimfx|sky|clouds|job_folk|realtown|roomroot|traffic|bus|busdrive|car|transit|taxi|moto|act_(?!mono).*)$/i, NAT=/^(_ground|_ground_far|terrain|terrain_ext|terrain_more|terrain_acts|groundmap|layout_annex|northland|waterfall|worldfix|hangang|brooks)$/;
function moving(o){ for(var q=o;q&&q!==G3.scene;q=q.parent){ var u=q.userData; if(u&&(u.seats||u.wheels||u.npc)) return true; } return false; }
function scan(){ var top=G3.scene.children, n=0, late=[]; top.forEach(function(g){ if(MOV.test(g.name)||g.isLight||g===G3.camera) return; var rd=/road|cross|uturn/i.test(g.name)&&g.name!=='roadside', nat=NAT.test(g.name); g.traverse(function(o){ if(!o.isMesh||!o.material) return; (Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){ if(!m._tx||!m._sn||!(m._sn.value>0)||m.map||m.transparent||!m.isMeshStandardMaterial) return; if(m._txs&&!(nat&&m._txs===2)) return; if(moving(o)) return; var road=rd&&m._sn.value<.5; m._txs=road?3:nat?1:2; m._tx.value=m._txs; n++; }); }); }); TM.n+=n; return n; }
TM.scan=scan;
/* 방: 큰 면(바닥·벽·긴 탁자)만. 사람·작은 소품은 그대로 */
var RM=null, RN=0, bx=new T.Box3(), vv=new T.Vector3(); TM.room=function(id){ var r=window.ROOM_ROOT?ROOM_ROOT(id):null; if(!r||!TM.on) return; if(r!==RM){ RM=r; RN=0; } RN++; if(RN!==2&&RN!==40) return; r.traverse(function(o){ if(!o.isMesh||o.isInstancedMesh||!o.material||Array.isArray(o.material)||!o.geometry) return; var m=o.material; if(m._txs||!m._tx||m.map||m.transparent||!m.isMeshStandardMaterial||m.emissiveIntensity>.3&&m.emissive&&m.emissive.getHex()) return; var g=o.geometry; if(!g.boundingBox) g.computeBoundingBox(); bx.copy(g.boundingBox).applyMatrix4(o.matrixWorld).getSize(vv); if(Math.max(vv.x,vv.y,vv.z)<2.4||moving(o)) return; m._txs=4; m._tx.value=4; TM.r=(TM.r||0)+1; }); };
var t=0, tries=0;
G3.register('texmap',{build:function(){ if(!G3.renderer.capabilities.isWebGL2||!T.DataTexture2DArray){ TM.on=0; return; } try{ make(); }catch(e){ console.warn('[texmap]',e); TM.on=0; } },
  update:function(dt,G){ var U=G3.TX.k.value; t-=dt; if(t<=0){ t=tries<10?.4:tries<20?1.5:12; tries++; try{ scan(); }catch(e){ console.warn('[texmap] scan',e); } }
    var on=TM.on&&!(window.AUTOQ&&AUTOQ.lv>=3)?1:0, fp=window.FPV&&FPV.on&&!FPV.lowQ; U.x=on*TM.k.f*(fp?0:1); U.y=on*TM.k.w; U.z=window.AUTOQ&&AUTOQ.lv>=2?0:1; G3.EV.k.value=window.AUTOQ&&AUTOQ.lv>=3?0:1; }});
})();
