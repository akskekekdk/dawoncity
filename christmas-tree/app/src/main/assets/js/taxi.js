/* taxi.js — 🚕 택시타기: "행동 → 🚕 택시타기" 로 건물을 고르면(가나다순 목록 + 초성 바로가기 + 검색)
 *   서 있는 자리로 택시가 5초 안에 오고, 기사님이 실제 길(건물·물·다리를 피하는 경로)로 목적지 앞까지 운전해 준다.
 *   현재 위치 → 선택한 건물까지 끝까지 택시로 이동(가는 동안은 조이스틱 입력 없음). 요금 없음.
 * 전역 TAXI: {active, state, call(dest), cancel(), drive(dt,P,M3,D3)} — index.html updateHub3 가 active 일 때 drive 를 호출한다. */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL) return;
var COL=window.COL, TX=window.TAXI={active:false,state:'idle'};
var SC=0.74, WALK_REF=1.87;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function wrap(a){ while(a>PI)a-=PI*2; while(a<-PI)a+=PI*2; return a; }
function gy(x,z){ return window.GH?window.GH(x,z):0; }
function toast(t){ try{ showToast(t); }catch(e){} }
function town(){ return G3.state().TOWN; }

/* ───────────────── 길찾기 (격자 A*) ───────────────── */
var PF=null;
function mkGrid(step,R){ var Tn=town(), x0=Tn.minX+1, z0=Tn.minZ+1, nx=Math.floor((Tn.maxX-1-x0)/step)+1, nz=Math.floor((Tn.maxZ-1-z0)/step)+1; return {step:step,R:R,x0:x0,z0:z0,nx:nx,nz:nz,mem:new Int8Array(nx*nz).fill(-1)}; }
function cellOpen(G,i,j){ if(i<0||j<0||i>=G.nx||j>=G.nz) return false; var k=i*G.nz+j, m=G.mem[k]; if(m>=0) return m===1; var x=G.x0+i*G.step, z=G.z0+j*G.step, q=COL.resolve(x,z,G.R), ok=Math.hypot(q[0]-x,q[1]-z)<0.04&&!COL.inWater(x,z); G.mem[k]=ok?1:0; return ok; }
function nearestOpen(G,x,z,maxR){ var ci=Math.round((x-G.x0)/G.step), cj=Math.round((z-G.z0)/G.step), best=null, bd=1e9, rr=Math.ceil(maxR/G.step);
  for(var r=0;r<=rr;r++){ for(var di=-r;di<=r;di++) for(var dj=-r;dj<=r;dj++){ if(Math.max(Math.abs(di),Math.abs(dj))!==r) continue; var i=ci+di, j=cj+dj; if(!cellOpen(G,i,j)) continue; var d=Math.hypot(G.x0+i*G.step-x,G.z0+j*G.step-z); if(d<bd){ bd=d; best=[i,j]; } } if(best&&bd<=r*G.step) break; }
  return best; }
// 이진 힙
function Heap(){ this.a=[]; }
Heap.prototype.push=function(k,v){ var a=this.a, i=a.length; a.push([k,v]); while(i>0){ var p=(i-1)>>1; if(a[p][0]<=a[i][0]) break; var t=a[p]; a[p]=a[i]; a[i]=t; i=p; } };
Heap.prototype.pop=function(){ var a=this.a, top=a[0], last=a.pop(); if(a.length){ a[0]=last; var i=0; for(;;){ var l=i*2+1, r=l+1, m=i; if(l<a.length&&a[l][0]<a[m][0]) m=l; if(r<a.length&&a[r][0]<a[m][0]) m=r; if(m===i) break; var t=a[m]; a[m]=a[i]; a[i]=t; i=m; } } return top; };
var NB=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.4142],[1,-1,1.4142],[-1,1,1.4142],[-1,-1,1.4142]];
// 시작→도착 A*. goalFn 이 주어지면 그 조건을 만족하는 첫 노드(다익스트라, h=0)를 찾는다.
function search(G,s,t,goalFn,limit){
  var N=G.nx*G.nz, g=new Float32Array(N).fill(1e9), par=new Int32Array(N).fill(-1), closed=new Uint8Array(N), H=new Heap(), sk=s[0]*G.nz+s[1];
  g[sk]=0; H.push(0,sk); var exp=0, tk=t?t[0]*G.nz+t[1]:-1;
  while(H.a.length&&exp<(limit||150000)){ var top=H.pop(), c=top[1]; if(closed[c]) continue; closed[c]=1; exp++; var ci=(c/G.nz)|0, cj=c%G.nz;
    if(goalFn?goalFn(ci,cj,g[c]):c===tk){ var path=[]; for(var k=c;k>=0;k=par[k]) path.push([G.x0+((k/G.nz)|0)*G.step,G.z0+(k%G.nz)*G.step]); return path.reverse(); }
    for(var n=0;n<8;n++){ var d=NB[n], ni=ci+d[0], nj=cj+d[1]; if(!cellOpen(G,ni,nj)) continue; if(d[0]&&d[1]&&(!cellOpen(G,ci+d[0],cj)||!cellOpen(G,ci,cj+d[1]))) continue;
      var nk=ni*G.nz+nj; if(closed[nk]) continue; var ng=g[c]+d[2]*G.step; if(ng<g[nk]){ g[nk]=ng; par[nk]=c; var h=t?Math.hypot(ni-t[0],nj-t[1])*G.step:0; H.push(ng+h,nk); } } }
  return null; }
function segFree(ax,az,bx,bz,R){ var L=Math.hypot(bx-ax,bz-az), n=Math.max(1,Math.ceil(L/0.12)); for(var i=1;i<n;i++){ var f=i/n, x=ax+(bx-ax)*f, z=az+(bz-az)*f; if(COL.inWater(x,z)) return false; var q=COL.resolve(x,z,R); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.02) return false; } return true; }
function smooth(P,R){ if(P.length<3) return P; var out=[P[0]], a=0; while(a<P.length-1){ var b=Math.min(a+45,P.length-1); while(b>a+1&&!segFree(P[a][0],P[a][1],P[b][0],P[b][1],R)) b--; out.push(P[b]); a=b; } return out; }
function plan(sx,sz,tx,tz){
  var tries=[[2,0.9],[1.4,0.78],[1.0,0.66]];
  for(var k=0;k<tries.length;k++){ var G=mkGrid(tries[k][0],tries[k][1]), s=nearestOpen(G,sx,sz,10), t=nearestOpen(G,tx,tz,14); if(!s||!t) continue;
    var P=search(G,s,t,null,k?260000:160000); if(P){ P[0]=[sx,sz]; var sm=smooth(P,tries[k][1]-0.06); return sm; } }
  return null; }
function chaikin(P,n){ for(var k=0;k<n;k++){ var Q=[P[0]]; for(var i=0;i<P.length-1;i++){ var a=P[i], b=P[i+1]; Q.push([a[0]*0.75+b[0]*0.25,a[1]*0.75+b[1]*0.25],[a[0]*0.25+b[0]*0.75,a[1]*0.25+b[1]*0.75]); } Q.push(P[P.length-1]); P=Q; } return P; }
// 도로망(차선) 위로만 달리는 경로: 도로 진입 구간·도로 이탈 구간만 격자 A*, 나머지는 실제 도로(우측 차선)를 따라간다
function planRoad(sx,sz,tx,tz){ var TRf=window.TRAFFIC; if(!TRf||!TRf.nearestRoad||!TRf.roadPath||!TRf.routes.length) return null;
  var A=TRf.nearestRoad(sx,sz,null,80), B=TRf.nearestRoad(tx,tz,null,80); if(!A||!B) return null;
  var rp=TRf.roadPath(A,B); if(!rp||rp.length<2) return null; rp=chaikin(rp,2);
  var head=A.d<2.2?[[sx,sz]]:plan(sx,sz,rp[0][0],rp[0][1]); if(!head) return null;
  var tail=B.d<2.2?[[tx,tz]]:plan(rp[rp.length-1][0],rp[rp.length-1][1],tx,tz); if(!tail) return null;
  var P=[]; head.concat(rp,tail).forEach(function(q){ var l=P[P.length-1]; if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.05) P.push(q); });
  P[0]=[sx,sz]; if(P.length<2) return null;
  var L=pathLen(P); if(L>Math.hypot(tx-sx,tz-sz)*2.8+180) return null;
  return P; }
function pathLen(P){ var L=0; for(var i=1;i<P.length;i++) L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); return L; }
function mkFollower(P){ var cum=[0]; for(var i=1;i<P.length;i++) cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])); var L=cum[cum.length-1], seg=0;
  return { L:L, at:function(s){ s=clamp(s,0,L); while(seg>0&&cum[seg]>s) seg--; while(seg<P.length-2&&cum[seg+1]<s) seg++; var a=P[seg], b=P[seg+1]||a, d=cum[seg+1]-cum[seg]||1, f=(s-cum[seg])/d; return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,Math.atan2(b[0]-a[0],b[1]-a[1])]; } }; }

/* ───────────────── 택시 모델 ───────────────── */
var ST={ root:null, wheels:[], fronts:[], driver:null, sign:null, x:0,z:0,h:0,spin:0,speed:0, built:false };
function build(){ if(ST.built) return; ST.built=true; var G=G3, M=function(c,o){ var m=G.mat(c,o); return m; };
  var root=new T.Group(); root.name='taxi'; var body=new T.Group(); root.add(body); ST.body=body;
  function box(w,h,d,c,x,y,z,o){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),M(c,o)); m.position.set(x,y,z); body.add(m); return m; }
  var Y=0xf4c20d, K=0x232326;
  box(1.36,0.42,2.1,Y,0,0.42,0); box(1.2,0.12,1.9,0xe0ae08,0,0.68,0);                // 차체
  box(1.44,0.1,0.16,K,0,0.45,1.06); box(1.44,0.1,0.16,K,0,0.45,-1.06);               // 범퍼
  var sd=[]; for(var s=-1;s<=1;s+=2) for(var i=0;i<6;i++) box(0.04,0.09,0.2,i%2?0xf4f4f0:K,s*0.69,0.5,-0.9+i*0.34);   // 체크 띠
  box(1.16,0.46,1.12,Y,0,0.96,-0.1); box(1.0,0.34,1.0,0xb9dcec,0,0.97,-0.1,{transparent:true,opacity:0.42});              // 캐빈 + 유리
  [-1,1].forEach(function(sx){ [-1,1].forEach(function(sz){ box(0.07,0.5,0.07,Y,sx*0.56,0.96,-0.1+sz*0.5); }); });
  var roof=box(1.26,0.06,1.2,Y,0,1.23,-0.1);                                           // 지붕
  var sc=document.createElement('canvas'); sc.width=128; sc.height=44; var g=sc.getContext('2d'); g.fillStyle='#fff8d0'; g.fillRect(0,0,128,44); g.strokeStyle='#222'; g.lineWidth=4; g.strokeRect(2,2,124,40); g.fillStyle='#222'; g.font='bold 26px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('TAXI',64,24);
  var signM=new T.MeshBasicMaterial({map:new T.CanvasTexture(sc)}); var sign=new T.Mesh(new T.BoxGeometry(0.5,0.17,0.2),[signM,signM,M(0xfff8d0),M(0xfff8d0),signM,signM]); sign.position.set(0,1.37,-0.1); body.add(sign); ST.sign=sign;
  // 헤드·테일라이트
  var hl=M(0xfff6d0,{roughness:0.3}); hl.emissive=new T.Color(0xfff0b0); hl.emissiveIntensity=0.3; ST.hl=hl; var tl=M(0xd8302a); tl.emissive=new T.Color(0xff2a20); tl.emissiveIntensity=0.3; ST.tl=tl;
  [-0.46,0.46].forEach(function(x){ var a=new T.Mesh(new T.SphereGeometry(0.1,10,8),hl); a.position.set(x,0.55,1.08); a.scale.z=0.6; body.add(a); var b=new T.Mesh(new T.BoxGeometry(0.22,0.1,0.05),tl); b.position.set(x,0.58,-1.07); body.add(b); });
  // 번호판
  box(0.46,0.14,0.02,0xf6f6f0,0,0.38,-1.12);
  // 기사님 (운전석: 로컬 +x 왼쪽 앞)
  var dr=new T.Group(); dr.position.set(0.32,0.82,0.28); body.add(dr); ST.driver=dr;
  var skin=M(0xf0c8a0), uni=M(0x2c3a5a), cap=M(0x232326);
  var tor=new T.Mesh(new T.SphereGeometry(0.17,12,10),uni); tor.scale.set(1,1.2,0.85); tor.position.y=0.18; dr.add(tor);
  var hd=new T.Mesh(new T.SphereGeometry(0.15,14,12),skin); hd.position.y=0.5; dr.add(hd);
  var cp=new T.Mesh(new T.CylinderGeometry(0.15,0.17,0.08,14),cap); cp.position.y=0.62; dr.add(cp); var br=new T.Mesh(new T.BoxGeometry(0.2,0.02,0.12),cap); br.position.set(0,0.6,0.14); dr.add(br);
  [-0.05,0.05].forEach(function(x){ var e=new T.Mesh(new T.SphereGeometry(0.018,6,6),M(0x111111)); e.position.set(x,0.51,0.14); dr.add(e); });
  var arm=new T.Mesh(new T.CylinderGeometry(0.035,0.04,0.28,8),uni); arm.position.set(-0.12,0.22,0.17); arm.rotation.x=-1.0; dr.add(arm); ST.arm=arm;
  var wheel=new T.Mesh(new T.TorusGeometry(0.1,0.018,6,14),M(0x1a1a1a)); wheel.position.set(0.32,0.78,0.52); wheel.rotation.x=-0.6; body.add(wheel);
  // 바퀴
  [[-0.7,0.7,true],[0.7,0.7,true],[-0.7,-0.7,false],[0.7,-0.7,false]].forEach(function(w){ var piv=new T.Group(); piv.position.set(w[0],0.26,w[1]); var t=new T.Mesh(new T.CylinderGeometry(0.26,0.26,0.2,16),M(0x242428)); t.rotation.z=PI/2; var hub=new T.Mesh(new T.CylinderGeometry(0.14,0.14,0.22,10),M(0xcfcfc8)); hub.rotation.z=PI/2; var wg=new T.Group(); wg.add(t); wg.add(hub); var sp=new T.Mesh(new T.BoxGeometry(0.24,0.05,0.28),M(0x8a8a86)); wg.add(sp); piv.add(wg); body.add(piv); ST.wheels.push(wg); if(w[2]) ST.fronts.push(piv); });
  // 그림자
  var c2=document.createElement('canvas'); c2.width=c2.height=64; var g2=c2.getContext('2d'); var gr=g2.createRadialGradient(32,32,2,32,32,32); gr.addColorStop(0,'rgba(0,0,0,0.5)'); gr.addColorStop(1,'rgba(0,0,0,0)'); g2.fillStyle=gr; g2.fillRect(0,0,64,64);
  var sh=new T.Mesh(new T.PlaneGeometry(2.1,3.0),G.curveMat(new T.MeshBasicMaterial({map:new T.CanvasTexture(c2),transparent:true,depthWrite:false}))); sh.rotation.x=-PI/2; sh.position.y=0.03; root.add(sh);
  root.scale.setScalar(SC); root.visible=false; G.scene.add(root); ST.root=root; }
function place(x,z,h,moving){ ST.x=x; ST.z=z; ST.h=h; var r=ST.root; r.position.set(x,gy(x,z),z); r.rotation.y=h; }
function toWorld(lx,lz){ var s=Math.sin(ST.h), c=Math.cos(ST.h); return [ST.x+lx*c+lz*s, ST.z-lx*s+lz*c]; }
function setSeats(P,M3,D3){ var by=gy(ST.x,ST.z), a=toWorld(0.34*SC*1.35,-0.38*SC*1.35); P.seat={x:a[0],y:0.2*SC+by+0.12,z:a[1]}; P.px=a[0]; P.pz=a[1];
  a=toWorld(-0.34*SC*1.35,-0.38*SC*1.35); M3.seat={x:a[0],y:0.2*SC+by+0.12,z:a[1]}; M3.px=a[0]; M3.pz=a[1];
  a=toWorld(0,-0.72*SC*1.35); D3.seat={x:a[0],y:0.5*SC+by,z:a[1]}; D3.px=a[0]; D3.pz=a[1]; }
function animateCar(dt,moved,steer){ ST.spin+=moved/0.26; for(var i=0;i<ST.wheels.length;i++) ST.wheels[i].rotation.x=ST.spin; for(i=0;i<ST.fronts.length;i++) ST.fronts[i].rotation.y=steer; ST.body.rotation.z+=(clamp(-steer*ST.speed*0.01,-0.06,0.06)-ST.body.rotation.z)*Math.min(1,dt*6); ST.body.position.y=Math.sin(performance.now()*0.018)*0.01*Math.min(1,ST.speed/6); }

/* ───────────────── 목적지 목록 ───────────────── */
var CHO=['ㄱ','ㄱ','ㄴ','ㄷ','ㄷ','ㄹ','ㅁ','ㅂ','ㅂ','ㅅ','ㅅ','ㅇ','ㅈ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
var EMO=/[\u{1F000}-\u{1FFFF}☀-➿️‍]/gu;
function chosung(name){ var c=name.charCodeAt(0)-0xAC00; if(c>=0&&c<11172) return CHO[Math.floor(c/588)]; return '기타'; }
function destinations(){ var out=[], seen={};
  (window.BLD_REG||[]).forEach(function(b){ if(!b||!b.name||!isFinite(b.x)||!isFinite(b.z)) return; var nm=String(b.name).replace(EMO,'').trim(); if(!nm) return; var dx=b.door?b.door.x:b.x, dz=b.door?b.door.z:b.z-(b.hd||2)-1; var vx=dx-b.x, vz=dz-b.z, vl=Math.hypot(vx,vz)||1; out.push({name:nm,x:b.x,z:b.z,sx:dx+vx/vl*3.2,sz:dz+vz/vl*3.2,id:b.id}); });
  (window.LM_PINS||[]).forEach(function(p){ var nm=String(p[0]).replace(EMO,'').trim(); if(nm) out.push({name:nm,x:p[1],z:p[2],sx:p[1],sz:p[2]-9,id:'lm'}); });
  // 도착 지점이 물·고체 안이면 가장 가까운 빈 자리로 옮긴다(문 앞에서 멀지 않게)
  out.forEach(function(d){ var ok=function(x,z){ if(COL.inWater(x,z)) return false; var q=COL.resolve(x,z,0.9); return Math.abs(q[0]-x)+Math.abs(q[1]-z)<0.02; };
    if(ok(d.sx,d.sz)) return; var best=null, bd=1e9; for(var r=1;r<=14&&!best;r+=1){ for(var k=0;k<24;k++){ var a=k/24*PI*2, x=d.sx+Math.cos(a)*r, z=d.sz+Math.sin(a)*r; if(!ok(x,z)) continue; var dd=Math.hypot(x-d.x,z-d.z); if(dd<bd){ bd=dd; best=[x,z]; } } }
    if(best){ d.sx=best[0]; d.sz=best[1]; d.moved=1; } });
  out.forEach(function(d){ d.cho=chosung(d.name); d.k=(d.cho==='기타'?1:0); });
  out.sort(function(a,b){ return a.k-b.k||a.name.localeCompare(b.name,'ko')||a.x-b.x; });
  return out; }

/* ───────────────── UI ───────────────── */
var ui=null;
function openList(){ if(!canCall()) return; closeList(); var P=G3.state().P, D=destinations();
  var o=document.createElement('div'); o.id='taxiList'; o.style.cssText='position:fixed;inset:0;z-index:80;background:rgba(20,24,34,.55);display:flex;align-items:flex-end;justify-content:center;font-family:system-ui,"Noto Sans KR",sans-serif';
  var card=document.createElement('div'); card.style.cssText='width:min(560px,100%);height:82vh;background:#fffaf0;border-radius:22px 22px 0 0;display:flex;flex-direction:column;box-shadow:0 -6px 30px rgba(0,0,0,.35);overflow:hidden';
  var hd=document.createElement('div'); hd.style.cssText='padding:14px 16px 8px;display:flex;align-items:center;gap:8px'; hd.innerHTML='<div style="font:900 18px system-ui;flex:1;color:#5a3a10">🚕 어디로 갈까요? <span style="font:700 12px system-ui;color:#a08860">가나다순</span></div>';
  var x=document.createElement('button'); x.textContent='✕'; x.style.cssText='border:0;background:#eadfc8;border-radius:50%;width:34px;height:34px;font:900 16px system-ui;color:#5a3a10'; x.onclick=closeList; hd.appendChild(x);
  var q=document.createElement('input'); q.placeholder='건물 이름 검색'; q.style.cssText='margin:0 16px 8px;padding:10px 14px;border:2px solid #f0d9a8;border-radius:14px;font:700 15px system-ui;outline:none;background:#fff';
  var bar=document.createElement('div'); bar.style.cssText='display:flex;gap:6px;overflow-x:auto;padding:0 16px 8px;flex:none';
  var list=document.createElement('div'); list.style.cssText='flex:1;overflow-y:auto;padding:0 12px 18px;-webkit-overflow-scrolling:touch';
  var mrow=document.createElement('div'); mrow.style.cssText='display:flex;align-items:center;gap:8px;padding:0 16px 8px;font:800 12px system-ui;color:#8a6a30'; mrow.appendChild(document.createTextNode('주행 속도')); mrow.appendChild(modeBar()); card.appendChild(hd); card.appendChild(mrow); card.appendChild(q); card.appendChild(bar); card.appendChild(list); o.appendChild(card); document.body.appendChild(o); ui=o; refreshModeBtns();
  ['pointerdown','touchstart','mousedown','click'].forEach(function(ev){ o.addEventListener(ev,function(e){ e.stopPropagation(); }); });
  o.addEventListener('click',function(e){ if(e.target===o) closeList(); });
  var heads={};
  function render(filter){ list.innerHTML=''; bar.innerHTML=''; heads={}; var f=(filter||'').replace(/\s/g,''), last=null, n=0, groups=[];
    D.forEach(function(d){ if(f&&d.name.replace(/\s/g,'').indexOf(f)<0) return; n++;
      if(d.cho!==last){ last=d.cho; var h=document.createElement('div'); h.textContent=d.cho; h.style.cssText='position:sticky;top:0;background:#fffaf0;padding:8px 6px 4px;font:900 14px system-ui;color:#c08a2a;border-bottom:2px solid #f6e6c0'; list.appendChild(h); heads[d.cho]=h; groups.push(d.cho); }
      var r=document.createElement('button'); var dist=Math.round(Math.hypot(d.sx-P.px,d.sz-P.pz)); r.style.cssText='display:flex;width:100%;align-items:center;justify-content:space-between;gap:8px;border:0;background:transparent;padding:11px 8px;border-bottom:1px solid #f4ead4;font:800 15px system-ui;color:#3a2a10;text-align:left;content-visibility:auto;contain-intrinsic-size:44px';
      r.innerHTML='<span>'+d.name.replace(/</g,'&lt;')+'</span><span style="font:700 12px system-ui;color:#a89878;white-space:nowrap">'+(dist>=1000?(dist/1000).toFixed(1)+'km':dist+'m')+'</span>'; r.onclick=function(){ closeList(); TX.call(d); }; list.appendChild(r); });
    if(!n){ list.innerHTML='<div style="padding:30px;text-align:center;color:#a89878;font:700 14px system-ui">검색 결과가 없어요</div>'; }
    groups.forEach(function(c){ var b=document.createElement('button'); b.textContent=c; b.style.cssText='flex:none;border:0;border-radius:12px;padding:6px 11px;background:#ffe9c4;color:#5a3a10;font:900 13px system-ui'; b.onclick=function(){ var h=heads[c]; if(h) list.scrollTop=h.offsetTop-4; }; bar.appendChild(b); }); }
  render(''); q.addEventListener('input',function(){ render(q.value); list.scrollTop=0; }); }
function closeList(){ if(ui&&ui.parentNode) ui.parentNode.removeChild(ui); ui=null; }

var SPD={slow:{m:0.55,t:'🐢 느리게'},normal:{m:1.0,t:'🚕 보통'},fast:{m:1.7,t:'🚀 빠르게'}};
TX.mode=(function(){ try{ var m=localStorage.getItem('taxi_speed'); return SPD[m]?m:'normal'; }catch(e){ return 'normal'; } })();
TX.setMode=function(m){ if(!SPD[m]) return; TX.mode=m; try{ localStorage.setItem('taxi_speed',m); }catch(e){} refreshModeBtns(); };
function modeBar(){ var d=document.createElement('div'); d.className='txModes'; d.style.cssText='display:flex;gap:5px'; Object.keys(SPD).forEach(function(k){ var b=document.createElement('button'); b.dataset.m=k; b.textContent=SPD[k].t; b.style.cssText='border:0;border-radius:12px;padding:5px 9px;font:900 12px system-ui;cursor:pointer'; b.onclick=function(e){ e.stopPropagation(); TX.setMode(k); }; d.appendChild(b); }); return d; }
function refreshModeBtns(){ [].forEach.call(document.querySelectorAll('.txModes button'),function(b){ var on=b.dataset.m===TX.mode; b.style.background=on?'#f4c20d':'#eadfc8'; b.style.color='#3a2a10'; }); }
var badge=null;
function showBadge(txt,cancelable){ if(!badge){ badge=document.createElement('div'); badge.style.cssText='position:fixed;left:50%;top:max(70px,env(safe-area-inset-top,0px) + 60px);transform:translateX(-50%);z-index:70;background:rgba(36,30,18,.82);color:#ffe9a8;padding:9px 16px;border-radius:22px;font:800 14px system-ui,"Noto Sans KR",sans-serif;display:flex;gap:10px;align-items:center;box-shadow:0 3px 12px rgba(0,0,0,.3)'; badge.innerHTML='<span id="txMsg"></span><button id="txCancel" style="border:0;border-radius:12px;padding:4px 10px;background:#f4c20d;color:#3a2a10;font:900 12px system-ui">취소</button>'; badge.appendChild(modeBar()); document.body.appendChild(badge); refreshModeBtns(); ['pointerdown','touchstart','click'].forEach(function(ev){ badge.addEventListener(ev,function(e){ e.stopPropagation(); }); }); badge.querySelector('#txCancel').onclick=function(){ TX.cancel(); }; }
  badge.style.display='flex'; badge.querySelector('#txMsg').textContent=txt; badge.querySelector('#txCancel').style.display=cancelable?'':'none'; }
function hideBadge(){ if(badge) badge.style.display='none'; }

/* ───────────────── 진행 ───────────────── */
var J=null;   // 진행 중 여정
function busyReason(){ if(!window.G3) return '준비 중'; if(G3.state().MODE!=='hub') return '마을에서만 부를 수 있어요'; if(window.CAR&&CAR.driving) return '내 차에서 내린 뒤에 불러주세요'; if((window.RIDE&&RIDE.riding)||(window.TRAFFIC&&TRAFFIC.riding)||(window.BOAT&&BOAT.riding)||(window.BALLOON&&BALLOON.riding)||(window.CABLE&&CABLE.riding)) return '탈것에서 내린 뒤에 불러주세요'; if(window.SWIM&&SWIM.on) return '물에서 나온 뒤에 불러주세요'; if(window.BUS&&BUS.riding) return '버스에서 내린 뒤에 불러주세요'; if(J) return '이미 택시를 이용 중이에요'; return null; }
function canCall(){ var r=busyReason(); if(r){ toast('🚕 '+r); return false; } return true; }

TX._dests=function(){ return destinations(); }; TX._plan=function(a,b,c,d){ return planRoad(a,b,c,d)||plan(a,b,c,d); }; TX._grid=function(a,b,c,d){ return plan(a,b,c,d); };
TX.openList=openList; TX.car=function(){ return (ST&&ST.root&&ST.root.visible&&J&&(J.state==='riding'||J.state==='coming'))?{x:ST.x,z:ST.z,h:ST.h,v:ST.speed||0}:null; };
TX.call=function(dest){ if(!canCall()) return; build(); if(ST.adopted){ try{ TRAFFIC.release(ST.adopted); }catch(e){} ST.adopted=null; } var P=G3.state().P;
  // 5초 안에 도착하는 택시: 플레이어 근처의 도달 가능한 길 위에서 출발
  var G=mkGrid(2,0.9), s=nearestOpen(G,P.px,P.pz,12); if(!s){ toast('🚕 이 자리는 택시가 들어올 수 없어요. 길 근처에서 불러주세요'); return; }
  var back=search(G,s,null,function(i,j,gc){ return gc>=26&&G.z0+j*G.step>P.pz+6; },40000)||search(G,s,null,function(i,j,gc){ return gc>=26; },20000), approach=null;   // 화면 앞쪽(+z)에서 오는 길을 우선
  if(back&&back.length>3){ back.reverse(); back[back.length-1]=[P.px,P.pz]; approach=smooth(back,0.84); }
  else { toast('🚕 이 근처는 택시가 들어올 길이 없어요. 넓은 길 근처에서 불러주세요'); return; }
  // 플레이어 2미터 앞에서 멈춤
  var f0=mkFollower(approach); var stopL=Math.max(1,f0.L-2.3), pickup=[]; (function(){ var n=Math.max(2,Math.ceil(stopL/2)); for(var i=0;i<=n;i++){ var q=f0.at(stopL*i/n); pickup.push([q[0],q[1]]); } })();
  J={dest:dest,state:'coming',t:0,pick:mkFollower(pickup),route:null,s:0,v:0,cancel:false}; TX.state='coming';
  var q0=J.pick.at(0); place(q0[0],q0[1],q0[2]); ST.root.visible=true; ST.speed=0;
  toast('🚕 택시를 불렀어요! 5초 뒤에 도착해요 → '+dest.name); showBadge('🚕 택시 오는 중… 5초',true); };
TX.cancel=function(){ if(!J) return; if(J.state==='coming'||J.state==='waiting'){ end(true); toast('🚕 택시 호출을 취소했어요'); } else toast('🚕 이동 중에는 취소할 수 없어요'); };
function end(silent){ var P=G3.state().P; J=null; TX.active=false; TX.state='idle'; hideBadge(); if(ST.root) ST.root.visible=false; window.CAM_MOVE={vx:0,vz:0,ref:WALK_REF,extra:0}; }
function resolveFree(x,z,r){ var q=COL.resolve(x,z,r); return q; }
function disembark(P,M3,D3){ var tryS=[[1.25,0.15],[-1.25,0.15],[0,-1.9],[0,1.9]], pt=null;
  for(var i=0;i<tryS.length&&!pt;i++){ var w=toWorld(tryS[i][0],tryS[i][1]), q=COL.resolve(w[0],w[1],0.3); if(!COL.inWater(q[0],q[1])&&Math.hypot(q[0]-w[0],q[1]-w[1])<0.6) pt=q; }
  if(!pt){ pt=COL.resolve(ST.x+1.5,ST.z,0.3); }
  P.seat=M3.seat=D3.seat=null; P.px=pt[0]; P.pz=pt[1]; P.vx=P.vz=0; P.moving=false; M3.px=pt[0]-0.5; M3.pz=pt[1]-0.15; D3.px=pt[0]+0.4; D3.pz=pt[1]-0.5; M3.moving=D3.moving=false; P.yoff=0; }
function camMove(v,h){ window.CAM_MOVE={vx:Math.sin(h)*v,vz:Math.cos(h)*v,ref:WALK_REF,extra:1}; }

TX.drive=function(dt,P,M3,D3){ if(!J||J.state==='coming'||J.state==='waiting') return; if(dt>0.1) dt=0.1; stepJourney(dt,P,M3,D3); };
function stepJourney(dt,P,M3,D3){
  if(J.state==='boarding'){ J.t+=dt; setSeats(P,M3,D3); if(J.t>1.1){ J.state='riding'; TX.state='riding'; J.s=0; J.v=0; } return; }
  if(J.state==='riding'){ var f=J.fol, L=f.L, dtA=Math.min(dt,0.05), moved=0;
    var vmax=J.vbase*SPD[TX.mode].m, rem=L-J.s, look=f.at(Math.min(L,J.s+5)), cur=f.at(J.s), turn=Math.abs(wrap(look[2]-cur[2])), cap=vmax*(1-0.62*Math.min(1,turn/1.1));
    var brake=Math.sqrt(2*Math.max(4,vmax*0.6)*Math.max(0,rem))+1.0, target=Math.min(vmax,cap,brake);
    J.v+=clamp(target-J.v,-Math.max(10,vmax*1.2)*dt,Math.max(5,vmax*0.45)*dt); if(J.v<0.6&&rem>0.6) J.v=0.6;
    var ds=J.v*dt; J.s=Math.min(L,J.s+ds); moved=ds; var p=f.at(J.s), hh=ST.h+wrap(p[2]-ST.h)*Math.min(1,dt*7), steerT=wrap(p[2]-ST.h);
    place(p[0],p[1],hh); ST.speed=J.v; animateCar(dt,moved,clamp(steerT*1.5,-0.5,0.5)); setSeats(P,M3,D3); camMove(J.v,hh); P.vx=Math.sin(hh)*J.v; P.vz=Math.cos(hh)*J.v; P.dir=P.vx>0.3?-1:(P.vx<-0.3?1:P.dir);
    updateBadgeRide(rem);
    if(J.s>=L-0.05){ J.state='arrived'; J.t=0; ST.speed=0; J.v=0; } return; }
  if(J.state==='arrived'){ J.t+=dt; setSeats(P,M3,D3); camMove(0,ST.h); animateCar(dt,0,0); if(J.t>0.9){ disembark(P,M3,D3); toast('🚕 '+J.dest.name+' 도착! 안녕히 가세요 👋'); hideBadge(); J.state='leaving'; J.t=0; TX.active=false; TX.state='leaving'; window.CAM_MOVE={vx:0,vz:0,ref:WALK_REF,extra:0}; } return; } }
function updateBadgeRide(rem){ showBadge('🚕 '+J.dest.name+' 가는 중 · 남은 거리 '+Math.max(0,Math.round(rem))+'m',false); }

/* 모듈 업데이트: 호출 대기 연출(택시 접근) + 하차 후 떠나기 */
G3.register('taxi',{
  build:function(G){ /* 모델은 처음 호출할 때 만든다 */ },
  update:function(dt,G){ if(!J) return; var st=G.state(), P=st.P, M3=st.M3, D3=st.D3; if(dt>0.1) dt=0.1;
    if(st.MODE!=='hub'&&(J.state==='coming'||J.state==='waiting')){ end(true); return; }
    if(ST.root) ST.root.visible=(st.MODE==='hub')&&J.state!=='gone';
    if(window.CAR&&CAR.driving&&(J.state==='coming'||J.state==='waiting')){ end(true); toast('🚕 호출을 취소했어요'); return; }
    if(J.state==='coming'){ J.t+=dt; var u=clamp(J.t/5,0,1), e=1-(1-u)*(1-u), p=J.pick.at(J.pick.L*e); var moved=Math.hypot(p[0]-ST.x,p[1]-ST.z); place(p[0],p[1],p[2]); ST.speed=moved/Math.max(dt,1e-4); animateCar(dt,moved,0);
      showBadge('🚕 택시 오는 중… '+Math.max(1,Math.ceil(5-J.t))+'초',true);
      if(J.t>=5){ var d=Math.hypot(P.px-ST.x,P.pz-ST.z); if(d>7){ J.t=3.5; var np=plan(ST.x,ST.z,P.px,P.pz); if(np&&np.length>1){ var ff=mkFollower(np); J.pick=mkFollower((function(){ var o=[],n=Math.max(2,Math.ceil(Math.max(1,ff.L-2.3)/2)); for(var i=0;i<=n;i++){ var q=ff.at(Math.max(1,ff.L-2.3)*i/n); o.push([q[0],q[1]]); } return o; })()); J.t=0; } else J.t=4.99; return; }
        // 탑승
        J.state='thinking'; toast('🚕 기사님: 어서 오세요! '+J.dest.name+' 으로 모실게요'); J.t=0; } return; }
    if(J.state==='thinking'){ J.t+=dt; ST.speed=0; animateCar(dt,0,0);
      if(J.t>0.15&&!J.route){ var route=planRoad(ST.x,ST.z,J.dest.sx,J.dest.sz)||plan(ST.x,ST.z,J.dest.sx,J.dest.sz); if(!route||route.length<2){ toast('🚕 기사님: 그곳으로 가는 길을 못 찾겠어요… 호출을 취소할게요'); end(true); return; } J.route=route; J.fol=mkFollower(route); J.vbase=clamp(J.fol.L/40,6,16); }
      if(J.route){ J.state='boarding'; J.t=0; TX.active=true; TX.state='boarding'; joy.active=false; joy.dx=joy.dy=0; if(window.PIGGY&&PIGGY.on&&window.setPiggy) setPiggy(false); showBadge('🚕 출발합니다!',false);
        if(J.straight){ toast('🚕 길이 복잡해서 직선으로 안내해요'); } } return; }
    if(J.state==='leaving'){ J.t+=dt;
      if(!J.exit){ J.exit=1; var A=window.TRAFFIC&&TRAFFIC.nearestRoad&&TRAFFIC.nearestRoad(ST.x,ST.z,ST.h,90), pp=null; if(A) pp=(A.d<1.5)?[[ST.x,ST.z],[A.x,A.z]]:plan(ST.x,ST.z,A.x,A.z); J.efol=(pp&&pp.length>1)?mkFollower(pp):null; J.es=0; J.ev=0; if(!J.efol) J.legacy=1; }
      if(J.legacy){ var k=1-clamp((J.t-0.4)/0.9,0,1); if(J.t>0.4){ ST.root.scale.setScalar(SC*Math.max(0.001,k)); ST.speed=0; } if(J.t>=1.4){ ST.root.visible=false; ST.root.scale.setScalar(SC); J=null; TX.state='idle'; } return; }
      var f2=J.efol, p2;
      if(J.t>0.6){ var rem2=f2.L-J.es; J.ev+=clamp(Math.max(3,Math.min(7,Math.sqrt(2*3*Math.max(0,rem2))+3))-J.ev,-12*dt,5*dt); J.es=Math.min(f2.L,J.es+J.ev*dt); p2=f2.at(J.es); place(p2[0],p2[1],ST.h+wrap(p2[2]-ST.h)*Math.min(1,dt*6)); ST.speed=J.ev; animateCar(dt,J.ev*dt,clamp(wrap(p2[2]-ST.h)*1.5,-0.5,0.5)); }
      else { ST.speed=0; animateCar(dt,0,0); }
      if(J.es>=f2.L-0.05){ var av=window.TRAFFIC&&TRAFFIC.adopt&&TRAFFIC.adopt(ST.root,ST.x,ST.z,ST.h,null); if(av){ av.speed=J.ev; ST.adopted=av; ST.root.visible=true; J=null; TX.state='idle'; } else { J.legacy=1; J.t=0; } } } }
});

/* 행동 메뉴에 버튼 추가 */
(function(){ var m=document.getElementById('actMenu'); if(!m||document.getElementById('actTaxi')) return; var b=document.createElement('button'); b.id='actTaxi'; b.textContent='🚕 택시타기';
  b.addEventListener('click',function(e){ e.stopPropagation(); m.classList.remove('on'); openList(); }); b.addEventListener('pointerdown',function(e){ e.stopPropagation(); }); m.appendChild(b); })();
})();
