/* avm.js — 🅿️ 360° 서라운드 뷰 + 자동으로 빠져나가기 (차·오토바이·킥보드·자전거를 직접 몰 때)
 *  - 차 바로 위에서 내려다본 화면(지붕·나뭇가지 높이 위는 잘라 낸다)에 차 그림, 핸들 예상 경로선, 거리 경고를 겹친다.
 *  - '빠져나가기': 주변을 훑어 가장 가까운 찻길까지 빈 길을 찾고(다익스트라), 앞으로 또는 후진으로 부드럽게 몰고 나온다. 화면을 조작하면 즉시 멈춘다.
 *  전역 AVM: {open, auto, toggle(), escape(quiet), stop(), phys(V,dt), frame(R,scene,dt), sense}
 */
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3||!window.COL||!window.FPV) return;
var PI=Math.PI, A=window.AVM={open:false,auto:null,sense:[],near:9}, RT=null, cam=null, qs=null, qc=null, quad=null, box=null, cv=null, cx=null, bE=null, lb=null, n=0, sT=0, bT=0, rect=null, VH=5.2;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); } function wrap(a){ while(a>PI)a-=PI*2; while(a<-PI)a+=PI*2; return a; }
function gh(x,z){ var h=window.GH?GH(x,z):0; return isFinite(h)?h:0; }
function veh(){ var c=window.CAR; try{ if(!c||!c.driving||engine3d.mode()!=='hub') return null; }catch(e){ return null; } if((window.TAXI&&TAXI.active)||(window.BUS&&BUS.riding)) return null; return c; }
function free(x,z,r){ var q=COL.resolve(x,z,r); return Math.abs(q[0]-x)+Math.abs(q[1]-z)<.02&&!COL.inWater(x,z)&&!(r>.5&&shore(x,z,r*.6)); }
/* 물가에서는 차 폭만큼 떨어져 다닌다 */ function shore(x,z,m){ return COL.inWater(x+m,z)||COL.inWater(x-m,z)||COL.inWater(x,z+m)||COL.inWater(x,z-m); }
A.can=function(){ return !!veh(); };

/* ── 화면 틀 ── */
function mk(){ if(box||!document.body) return; var s=document.createElement('style'); s.textContent='#avm{position:fixed;z-index:30;display:none;left:calc(env(safe-area-inset-left,0px) + 10px);top:calc(env(safe-area-inset-top,0px) + 62px);flex-direction:column;gap:6px;align-items:stretch}#avm canvas{display:block;border-radius:14px;border:2px solid rgba(255,255,255,.85);box-shadow:0 4px 16px rgba(0,0,0,.35);box-sizing:border-box}#avm .lb{position:absolute;left:0;right:0;top:6px;text-align:center;color:#fff;font:800 12px "Noto Sans KR",system-ui,sans-serif;text-shadow:0 1px 3px #000;pointer-events:none}#avm button{height:46px;border-radius:13px;border:2px solid #fff;background:#1f7ae0;color:#fff;font:800 14px "Noto Sans KR",system-ui,sans-serif}#avm button.go{background:#d8453a}#avm button.al{animation:avmP 0.8s infinite alternate}@keyframes avmP{to{background:#ff8a2a}}'; document.head.appendChild(s);
  box=document.createElement('div'); box.id='avm'; cv=document.createElement('canvas'); lb=document.createElement('div'); lb.className='lb'; bE=document.createElement('button'); box.appendChild(cv); box.appendChild(lb); box.appendChild(bE); document.body.appendChild(box); cx=cv.getContext('2d');
  box.addEventListener('pointerdown',function(e){ e.stopPropagation(); }); bE.addEventListener('click',function(e){ e.stopPropagation(); if(A.auto) A.stop(); else A.escape(); }); size(); window.addEventListener('resize',size); }
function size(){ if(!cv) return; var W=window.innerWidth, H=window.innerHeight, w=W>H?Math.min(190,W*.24):Math.min(210,W*.46), h=W>H?Math.min(w*1.12,H-62-46-24):w*1.22; w=Math.round(w); h=Math.round(h); A.w=w; A.h=h; box.style.left='calc(env(safe-area-inset-left,0px) + '+(W>H?64:10)+'px)'; cv.style.width=w+'px'; cv.style.height=h+'px'; cv.width=w*2; cv.height=h*2; rect=null; if(RT){ RT.dispose(); RT=null; } }
A.set=function(v){ mk(); A.open=!!v&&A.can(); box.style.display=A.open?'flex':'none'; rect=null; document.body.classList.toggle('avm',A.open); if(!A.open) A.stop(1); A.label&&A.label(); };
A.toggle=function(){ A.set(!A.open); };

/* ── 거리 감지: 차 테두리에서 16방향 ── */
function scan(V){ var s=[], hw=V.HW||.5, hd=V.HD||.8, mn=9; for(var i=0;i<16;i++){ var a=i/16*2*PI, sa=Math.sin(a), ca=Math.cos(a), e=Math.min(hw/Math.max(1e-4,Math.abs(sa)),hd/Math.max(1e-4,Math.abs(ca))), d=9; // a=0 앞, 시계 방향(오른쪽 +)
    for(var t=.05;t<=2.6;t+=.17){ var lx=-sa*(e+t), lz=ca*(e+t), x=V.x+lx*Math.cos(V.h)+lz*Math.sin(V.h), z=V.z-lx*Math.sin(V.h)+lz*Math.cos(V.h), q=COL.resolve(x,z,.1); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>.02||COL.inWater(x,z)||Math.abs(gh(x,z)-gh(V.x,V.z))>.9+t){ d=t; break; } }
    s.push(d); if(d<mn) mn=d; }
  A.sense=s; A.near=mn; }
var COLR=['#ff3b30','#ff9f1a','#ffe14a'];
function draw(V){ var W=cv.width, H=cv.height, k=H/(VH*2), X=W/2, Y=H/2, c=cx, hw=(V.HW||.5)*k, hd=(V.HD||.8)*k; c.clearRect(0,0,W,H);
  /* 거리 경고 */ c.lineCap='round'; for(var i=0;i<16;i++){ var d=A.sense[i]; if(!(d<2.2)) continue; var a=i/16*2*PI-PI/2, lv=d<.55?0:d<1.15?1:2, R0=Math.min((V.HW||.5)/Math.max(1e-4,Math.abs(Math.sin(i/16*2*PI))),(V.HD||.8)/Math.max(1e-4,Math.abs(Math.cos(i/16*2*PI))))+Math.max(d,.12); c.strokeStyle=COLR[lv]; c.lineWidth=lv===0?11:8; c.beginPath(); c.arc(X,Y,R0*k,a-.17,a+.17); c.stroke(); }
  /* 예상 경로선: 지금 핸들 각도 그대로 갔을 때 */ var rev=V.speed<-.05||FPV.brk>0&&V.speed<.2, dir=rev?-1:1, st=FPV.on?FPV.steer:clamp(-(V.steer||0)*1.6,-1,1), kp=(FPV.K[V.kind||'car']||FPV.K.car), kv=st*.82/kp.wb, L=[[],[]], x=0, y=0, h=0; for(var s=0;s<=3.6;s+=.2){ [-1,1].forEach(function(e,j){ L[j].push([X+(x*1+Math.cos(h)*e*(V.HW||.5)*1.12)*k,Y-(y-Math.sin(h)*e*(V.HW||.5)*1.12+dir*(V.HD||.8))*k]); }); x+=Math.sin(h)*.2*dir; y+=Math.cos(h)*.2*dir; h+=kv*.2*dir; }
  L.forEach(function(l){ [[0,5,'#ff4a3a'],[5,10,'#ffd23a'],[10,18,'#4be07a']].forEach(function(b){ c.strokeStyle=b[2]; c.lineWidth=6; c.beginPath(); for(var q=b[0];q<=Math.min(b[1],l.length-1);q++) q===b[0]?c.moveTo(l[q][0],l[q][1]):c.lineTo(l[q][0],l[q][1]); c.stroke(); }); }); [5,10,18].forEach(function(q,j){ if(!L[0][q]) return; c.strokeStyle=['#ff4a3a','#ffd23a','#4be07a'][j]; c.lineWidth=5; c.beginPath(); c.moveTo(L[0][q][0],L[0][q][1]); c.lineTo(L[1][q][0],L[1][q][1]); c.stroke(); });
  /* 빠져나갈 길 */ if(A.auto){ var P=A.auto.P; c.strokeStyle='rgba(80,190,255,.95)'; c.lineWidth=9; c.setLineDash([16,14]); c.beginPath(); var sh=Math.sin(V.h), ch=Math.cos(V.h), f=0; for(i=A.auto.i;i<P.length;i+=3){ var dx=P[i][0]-V.x, dz=P[i][1]-V.z, lx=dx*ch-dz*sh, lz=dx*sh+dz*ch; f++?c.lineTo(X-lx*k,Y-lz*k):c.moveTo(X-lx*k,Y-lz*k); } c.stroke(); c.setLineDash([]); }
  /* 차 */ c.save(); c.translate(X,Y); var two=V.kind&&V.kind!=='car'; c.fillStyle='rgba(0,0,0,.35)'; rr(-hw*1.08,-hd*1.02,hw*2.16,hd*2.1,hw*.5); c.fill(); if(two){ c.fillStyle='#2a2a30'; rr(-hw*.22,-hd,hw*.44,hd*2,hw*.2); c.fill(); c.fillStyle='#e8453f'; rr(-hw*.42,-hd*.45,hw*.84,hd*1.05,hw*.35); c.fill(); c.fillStyle='#2a2a30'; rr(-hw*.95,-hd*.62,hw*1.9,hd*.12,4); c.fill(); }
  else { c.fillStyle='#efe0bd'; rr(-hw,-hd,hw*2,hd*2,hw*.45); c.fill(); c.strokeStyle='#8a7448'; c.lineWidth=3; c.stroke(); c.fillStyle='#2c3a48'; c.beginPath(); c.moveTo(-hw*.78,-hd*.42); c.quadraticCurveTo(0,-hd*.62,hw*.78,-hd*.42); c.lineTo(hw*.62,-hd*.12); c.lineTo(-hw*.62,-hd*.12); c.fill(); rr(-hw*.6,hd*.5,hw*1.2,hd*.2,5); c.fill(); c.fillStyle='#fff6c8'; rr(-hw*.86,-hd*.97,hw*.42,hd*.1,4); c.fill(); rr(hw*.44,-hd*.97,hw*.42,hd*.1,4); c.fill(); c.fillStyle=rev||FPV.brk>0?'#ff3b30':'#a03028'; rr(-hw*.86,hd*.88,hw*.42,hd*.1,4); c.fill(); rr(hw*.44,hd*.88,hw*.42,hd*.1,4); c.fill(); }
  c.restore(); function rr(x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
  function m(a){ var v=Math.min.apply(0,a.map(function(i){ return A.sense[i]; })); return v>2.5?'여유':v.toFixed(1)+'m'; } var tx=A.auto?(A.auto.wait>0?'차가 지나가길 기다려요':A.auto.rev?'후진으로 나가는 중':'길을 따라 나가는 중'):'앞 '+m([15,0,1])+' · 뒤 '+m([7,8,9]); if(lb.textContent!==tx) lb.textContent=tx; var bt=A.auto?'✋ 멈추기':'🚗 빠져나가기'; if(bE.textContent!==bt){ bE.textContent=bt; bE.classList.toggle('go',!!A.auto); } bE.classList.toggle('al',!A.auto&&(V._stk||0)>.6); }

/* ── 위에서 본 그림: 작은 화면에 따로 그린 뒤 본 화면 위에 붙인다 ── */
A.frame=function(R,scene,dt){ var V=veh(); if(!V){ if(A.open||A.auto) A.set(false); return; } dt=Math.min(dt||.016,.1);
  if(!A.open){ if((V._stk||0)>1.1&&!A._pop){ A._pop=1; A.set(true); } else if(!(V._stk>0)) A._pop=0; if(!A.open) return; }
  sT-=dt; if(sT<=0){ sT=.09; scan(V); } beep(V,dt);
  if(!RT){ RT=new T.WebGLRenderTarget(A.w*2,A.h*2,{minFilter:T.LinearFilter,magFilter:T.LinearFilter}); RT.texture.encoding=T.sRGBEncoding; if(!cam) { cam=new T.OrthographicCamera(-1,1,1,-1,.01,14); cam._nc=1; } if(!qs){ qs=new T.Scene(); qc=new T.OrthographicCamera(-1,1,1,-1,0,2); qc.position.z=1; quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({depthTest:false,depthWrite:false,toneMapped:false,fog:false})); qs.add(quad); } quad.material.map=RT.texture; quad.material.needsUpdate=true; n=0; }
  if(n--<=0){ n=FPV.lowQ?4:dt>.045?2:1; var as=A.w/A.h, g=gh(V.x,V.z); cam.left=-VH*as; cam.right=VH*as; cam.top=VH; cam.bottom=-VH; cam.position.set(V.x,g+2.5,V.z); cam.up.set(Math.sin(V.h),0,Math.cos(V.h)); cam.lookAt(V.x,g,V.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    var f=scene.fog, fn=f?f.near:0, ff=f?f.far:0, cu=G3.curve(), sa=R.shadowMap.autoUpdate, hid=[], ac=R.autoClear; function hide(o){ if(o&&o.visible){ o.visible=false; hid.push(o); } } hide(V.root||scene.getObjectByName('car')); hide(scene.getObjectByName('charactersRoot')); hide(scene.getObjectByName('fpv_headlight'));
    try{ if(f){ f.near=200; f.far=400; } G3.setCurveOnly(0); R.shadowMap.autoUpdate=false; R.autoClear=true; R.setRenderTarget(RT); R.clear(); R.render(scene,cam); }catch(e){ if(!A._w){ A._w=1; console.warn('[avm]',e); } } R.setRenderTarget(null); R.autoClear=ac; R.shadowMap.autoUpdate=sa; G3.setCurveOnly(cu); if(f){ f.near=fn; f.far=ff; } hid.forEach(function(o){ o.visible=true; }); }
  if(!rect){ var b=cv.getBoundingClientRect(); rect=[b.left,window.innerHeight-b.bottom,b.width,b.height]; }
  var a0=R.autoClear; R.autoClear=false; R.clearDepth(); R.setViewport(rect[0]+1,rect[1]+1,rect[2]-2,rect[3]-2); R.render(qs,qc); R.setViewport(0,0,window.innerWidth,window.innerHeight); R.autoClear=a0; draw(V); };

/* ── 경고음: 가까울수록 빨리 삑삑(움직이는 쪽만) ── */
function beep(V,dt){ bT-=dt; if(bT>0||Math.abs(V.speed)<.12&&!(V._stk>0)) return; var s=A.sense, I=V.speed<0?[7,8,9]:[15,0,1], d=9; I.forEach(function(i){ d=Math.min(d,s[i]); }); if(d>1.3) return; bT=d<.4?.14:d<.8?.3:.55; if(FPV.beep) try{ FPV.beep(); }catch(e){} }

/* ── 빠져나갈 길 찾기 ── */
var ST=.45, RG=44;
function roadCells(V){ var S={}, R=window.TRAFFIC&&TRAFFIC.routes||[]; R.forEach(function(rt){ if(!rt.pts||(rt.types&&rt.types.indexOf('car')<0)) return; for(var i=1;i<rt.pts.length;i++){ var a=rt.pts[i-1], b=rt.pts[i]; if(Math.min(a[0],b[0])-V.x>RG||V.x-Math.max(a[0],b[0])>RG||Math.min(a[1],b[1])-V.z>RG||V.z-Math.max(a[1],b[1])>RG) continue; var L=Math.hypot(b[0]-a[0],b[1]-a[1])||1, w=rt.nl?rt.med+1.45:1; for(var s=0;s<=L;s+=.3) for(var e=-1;e<=1;e+=2){ var x=a[0]+(b[0]-a[0])*s/L-(b[1]-a[1])/L*w*e, z=a[1]+(b[1]-a[1])*s/L+(b[0]-a[0])/L*w*e; S[Math.round((x-V.x)/ST)*1000+Math.round((z-V.z)/ST)]=1; } } }); return S; }
function plan(V){ var r=(V.RAD||.55)+.08, X0=V.x, Z0=V.z, C={}, D={}, PR={}, done={}, H=[], goal=roadCells(V), N=Math.floor(RG/ST), B=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
  function pu(f,k){ H.push([f,k]); var i=H.length-1; while(i>0){ var p=(i-1)>>1; if(H[p][0]<=H[i][0]) break; var t=H[p]; H[p]=H[i]; H[i]=t; i=p; } } function po(){ var t=H[0], l=H.pop(); if(H.length){ H[0]=l; var i=0; for(;;){ var a=i*2+1, b=a+1, m=i; if(a<H.length&&H[a][0]<H[m][0]) m=a; if(b<H.length&&H[b][0]<H[m][0]) m=b; if(m===i) break; var q=H[m]; H[m]=H[i]; H[i]=q; i=m; } } return t; }
  function ce(i,j){ var k=i*1000+j, v=C[k]; if(v===undefined){ var x=X0+i*ST, z=Z0+j*ST; v=C[k]=!free(x,z,r)?0:free(x,z,r+.45)?1:2.6; } return v; }
  var T0=G3.state().TOWN, st=null; if(ce(0,0)) st=[0,0]; else for(var q=1;q<=6&&!st;q++) for(var u=-q;u<=q&&!st;u++) for(var w=-q;w<=q;w++) if(Math.max(Math.abs(u),Math.abs(w))===q&&ce(u,w)){ st=[u,w]; break; } if(!st) return null;
  var k0=st[0]*1000+st[1], G=null, it=0; D[k0]=0; pu(0,k0); while(H.length&&it<60000){ var c=po()[1]; if(done[c]) continue; done[c]=1; it++; var j=((c%1000)+1500)%1000-500, i=Math.round((c-j)/1000); if(goal[c]&&C[c]===1){ G=c; break; } var g0=gh(X0+i*ST,Z0+j*ST);
    for(var b=0;b<8;b++){ var ni=i+B[b][0], nj=j+B[b][1]; if(Math.abs(ni)>N||Math.abs(nj)>N) continue; var nk=ni*1000+nj; if(done[nk]) continue; var x=X0+ni*ST, z=Z0+nj*ST; if(x<T0.minX+1||x>T0.maxX-1||z<T0.minZ+1.2||z>T0.maxZ-1.2) continue; var cc=ce(ni,nj); if(!cc) continue; var dl=B[b][2]*ST; if(Math.abs(gh(x,z)-g0)>1.05*dl) continue; var nd=D[c]+dl*cc; if(D[nk]===undefined||nd<D[nk]){ D[nk]=nd; PR[nk]=c; pu(nd,nk); } } }
  if(G===null) return null; var P=[]; for(c=G;c!==undefined;c=PR[c]){ j=((c%1000)+1500)%1000-500; i=Math.round((c-j)/1000); P.unshift([X0+i*ST,Z0+j*ST]); } P.unshift([V.x,V.z]); return P; }
function los(a,b,r){ var L=Math.hypot(b[0]-a[0],b[1]-a[1]), m=Math.ceil(L/.3); for(var i=1;i<m;i++){ var x=a[0]+(b[0]-a[0])*i/m, z=a[1]+(b[1]-a[1])*i/m; if(!free(x,z,r)) return false; } return true; }
function smooth(P,V,rev){ var r=(V.RAD||.55)+.12, Q=[P[0]], i=0; while(i<P.length-1){ var j=Math.min(P.length-1,i+40); while(j>i+1&&!los(P[i],P[j],r)) j--; Q.push(P[j]); i=j; } Q=lane(Q,rev,V);
  function res(Q,st){ var O=[Q[0].slice()], c=0; for(var i=1;i<Q.length;i++){ var a=Q[i-1], b=Q[i], L=Math.hypot(b[0]-a[0],b[1]-a[1]); if(L<1e-6) continue; var s=st-c; while(s<=L){ O.push([a[0]+(b[0]-a[0])*s/L,a[1]+(b[1]-a[1])*s/L]); s+=st; } c=L-(s-st); } O.push(Q[Q.length-1].slice()); return O; }
  var O=res(Q,.2); for(var it=0;it<60;it++) for(i=1;i<O.length-1;i++){ var x=(O[i-1][0]+O[i+1][0])/2, z=(O[i-1][1]+O[i+1][1])/2, nx=O[i][0]+(x-O[i][0])*.8, nz=O[i][1]+(z-O[i][1])*.8; if(i<4||free(nx,nz,(V.RAD||.55)+.04)){ O[i][0]=nx; O[i][1]=nz; } } return res(O,.1); }
function lane(P,rev,V){ /* 찻길에 닿으면 길 하나를 골라 그 차로를 8m 따라가며 방향을 맞춘다(교차로에서 옆길로 옮겨 붙지 않게) */ var a=P[P.length-2]||P[0], b=P[P.length-1], m=Math.atan2(b[0]-a[0],b[1]-a[1]), r=(V.RAD||.55)+.05; if(Math.hypot(b[0]-a[0],b[1]-a[1])<.3) m=rev?V.h+PI:V.h; if(!window.TRAFFIC||!TRAFFIC.roadsNear) return P;
  var best=null; TRAFFIC.roadsNear(b[0],b[1],9).forEach(function(q){ [1,-1].forEach(function(d){ var go=rev?-d:d, L=[], p=TRAFFIC.lanePos(q.rt,q.s,d), off=Math.hypot(p.x-b[0],p.z-b[1]), turn=Math.abs(wrap((rev?p.h+PI:p.h)-m)), s0=clamp(off*1.1+turn*1.3,1.2,5), k; for(k=0;k<8;k++){ var s=q.s+go*(s0+k); if(s<.6||s>q.rt.L-.6) break; var o=TRAFFIC.lanePos(q.rt,s,d); if(!free(o.x,o.z,r)) break; L.push([o.x,o.z]); }
    if(L.length<3||!los(b,L[0],r)) return; var c=off*1.2+turn*2.2+(8-L.length)*1.5; if(!best||c<best.c) best={c:c,L:L}; }); });
  if(best){ if(P.length>2&&Math.hypot(P[P.length-1][0]-best.L[0][0],P[P.length-1][1]-best.L[0][1])<1) P=P.slice(0,-1); return P.concat(best.L); } return P; }
function toast(t){ if(window.showToast) try{ showToast(t); }catch(e){} }
A.escape=function(){ var V=veh(); if(!V) return false; var P=null; try{ P=plan(V); }catch(e){ console.warn('[avm] plan',e); }
  if(!P){ var q=window.TRAFFIC&&TRAFFIC.nearestRoad&&TRAFFIC.nearestRoad(V.x,V.z,null,120); if(!q||!free(q.x,q.z,V.RAD||.55)) { toast('🅿️ 근처에서 나갈 길을 못 찾았어요'); return false; } V.x=q.x; V.z=q.z; V.h=q.h; V.speed=0; V._stk=0; V._a=V._w=0; V.gy=null; toast('🛻 나갈 틈이 없어서 견인차가 찻길로 옮겨 드렸어요'); return true; }
  var e=P[Math.min(P.length-1,5)], hd=P.length>2?Math.atan2(e[0]-V.x,e[1]-V.z):V.h, rev=Math.abs(wrap(hd-V.h))>1.75; var P0=P; P=smooth(P0,V,rev); if(P.length<12&&P0.length<4){ rev=!rev; P=smooth(P0,V,rev); } if(P.length<12){ toast('🚗 이미 찻길 위예요. 그대로 출발하세요!'); return false; }
  A.auto={P:P,i:0,s:0,v:0,rev:rev,h:V.h,wait:0,V:V,t:0}; if(!A.open) A.set(true); V._stk=0; toast(rev?'🅿️ 후진으로 빠져나갈게요':'🅿️ 길까지 안내할게요'); return true; };
A.stop=function(q){ if(!A.auto) return; A.auto.V._a=0; A.auto=null; if(!q) toast('✋ 직접 운전하세요'); };
/* CAR/오토바이 drive() 가 부른다: 다음 자리로 가는 h·speed 를 정해 준다 */
A.phys=function(V,dt,joy){ var o=A.auto; if(!o||o.V!==V){ A.auto=null; return null; } o.t+=dt; var man=(joy&&joy.active)||FPV.gas>0||FPV.brakeBtn>0; if(man&&o.t>.35){ A.stop(); return null; } if(o.t>45){ A.stop(1); return null; }
  var P=o.P, L=(P.length-1)*.1; function at(s){ var i=clamp(s/.1,0,P.length-1.001), k=i|0, f=i-k; return [P[k][0]+(P[k+1][0]-P[k][0])*f,P[k][1]+(P[k+1][1]-P[k][1])*f]; }
  var p=at(o.s), q=at(Math.min(L,o.s+.55)), pb=at(Math.max(0,o.s-.25)), m=Math.atan2(q[0]-pb[0],q[1]-pb[1]), th=o.rev?wrap(m+PI):m, df=wrap(th-V.h), left=L-o.s, tv=Math.min(o.rev?1.7:3,.35+left*.9)*clamp(1.15-Math.abs(df)*1.5,.12,1), q3=at(Math.min(L,o.s+2)), cu=Math.abs(wrap(Math.atan2(q3[0]-q[0],q3[1]-q[1])-m)); tv*=clamp(1.2-cu*.7,.45,1);
  var bl=false; if(window.TRAFFIC&&TRAFFIC.V) for(var i=0;i<TRAFFIC.V.length;i++){ var c=TRAFFIC.V[i]; if(c.parked||c===TRAFFIC.cur) continue; if(Math.hypot(c.x-q3[0],c.z-q3[1])<1.9||Math.hypot(c.x-q[0],c.z-q[1])<1.6){ bl=true; break; } } if(bl&&o.wait<5){ o.wait+=dt; tv=0; } else if(!bl) o.wait=0;
  o.v+=clamp(tv-o.v,-4*dt,1.8*dt); var wr=clamp(df*3.2,-1.5,1.5); o.w=(o.w||0)+(wr-(o.w||0))*Math.min(1,dt*8); V.h=wrap(V.h+o.w*dt); var ds=o.v*dt; o.s=Math.min(L,o.s+ds); o.i=(o.s/.1)|0; var np=at(o.s), sg=o.rev?-1:1; V.speed=sg*o.v; V.x=np[0]-Math.sin(V.h)*V.speed*dt; V.z=np[1]-Math.cos(V.h)*V.speed*dt; V._stk=0; V._a=0;
  if(left<.06){ A.auto=null; V.speed=0; toast('✅ 찻길로 나왔어요. 출발하세요!'); }
  return {dh:clamp(o.w*.35*sg,-.5,.5),thr:true}; };
})();
