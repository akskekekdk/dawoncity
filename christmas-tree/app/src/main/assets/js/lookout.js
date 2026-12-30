/* lookout.js — 👀 마을의 차·버스·택시가 앞을 보고 달린다.
 *  1) 앞에 선 차·버스·택시가 있으면 뚫지 않고 뒤에서 멈춘다.
 *  2) 길에 세워 둔 내 차·오토바이와 정류장에 선 버스는 맞은편이 비었을 때 옆으로 비켜 지나간다.
 *  3) 비켜 갈 틈도 없이 길을 막은 내 차는, 내가 가까이 있으면 경적을 울리고 오래 비우면 길가로 옮겨 준다.
 *  4) 찻길에 사람(나·짝·강아지)이 있으면 앞에서 멈추고, 경적을 울리고, 비켜 갈 수 있으면 비켜 간다. 코앞에 뛰어들면 못 멈추고 치인다.
 *     멈춰 있거나 느린 차·버스는 몸으로 통과할 수 없다(body).
 *  window.LOOKOUT: {car(v,dt,at,lo,hi), bus(b,dt,at), taxi(st,dt,at), st}   at(d) → 내 차로를 따라 d 미터 앞 {x,z,h}
 */
(function(){
'use strict';
if(!window.G3||!window.COL) return;
var LK=window.LOOKOUT={st:{pass:0,wait:0,tow:0,honk:0}}, COL=window.COL, T2, now=0, obs=[], mov=[], ot=0, hk=0, says=0, px=0, pz=0, PP=[], WHO={o:'me',man:1,x:0,z:0,h:0,w:.6,l:.6,bt:0,pt:-99,ph:0}, ax=0, az=0, still=0, bell=0;
var DIM={car:[.72,1.42],bike:[.3,.8],kick:[.3,.56],bus:[1.05,2.66],taxi:[.72,1.42]};
function clamp(v,a,b){ return v<a?a:v>b?b:v; }
function pv(x,z){ return T2&&T2.pave?T2.pave(x,z):0; }
function onRoad(x,z){ return pv(x,z)===1||pv(x+.8,z)===1||pv(x-.8,z)===1||pv(x,z+.8)===1||pv(x,z-.8)===1; }
var info=new WeakMap(), MINE={o:'mine',mine:1,x:0,z:0,h:0,w:.6,l:1.2,v:0,bt:0,pt:-99,ph:0,t:0,sd:1,sk:0,yr:0,fut:[0,1,2,3,4].map(function(){ return {x:0,z:0,h:0}; })};
/* 내가 모는 차도 크기를 가진 차로 본다: 굽은 길에서 긴 버스의 꽁무니를 못 보고 들이받지 않게. 서 있으면 마주 온 차가 비켜 간다 */
function mine(dt){ var M=window.CARSOLID&&CARSOLID.me&&CARSOLID.me(), C=M&&M.own&&M.o; if(!C||!isFinite(C.x)){ MINE.t=0; MINE.bt=0; return; } var dh=(C.h||0)-MINE.h; dh=Math.atan2(Math.sin(dh),Math.cos(dh)); if(dt>0) MINE.yr+=(clamp(dh/dt,-1.6,1.6)-MINE.yr)*Math.min(1,dt*4); MINE.x=C.x; MINE.z=C.z; MINE.h=C.h||0; MINE.w=M.w; MINE.l=M.l; MINE.v=Math.abs(C.speed||0); mov.push(MINE); if(MINE.v<.35) MINE.t+=dt; else { MINE.t=0; MINE.bt=0; } if(MINE.t>1) obs.push(MINE);
  /* 지금 도는 대로 갔을 때 2초 앞까지의 자리(모퉁이에서 양보받기) */ var x=MINE.x, z=MINE.z, h=MINE.h, sp=(C.speed||0); for(var k=0;k<5;k++){ h+=MINE.yr*.2; x+=Math.sin(h)*sp*.4; z+=Math.cos(h)*sp*.4; h+=MINE.yr*.2; var q=MINE.fut[k]; q.x=x; q.z=z; q.h=h; } }
function parked(o,w,l){ var q=info.get(o); if(!q||q.x!==o.x||q.z!==o.z){ q={o:o,x:o.x,z:o.z,h:o.h||0,w:w,l:l,road:onRoad(o.x,o.z)&&!COL.inWater(o.x,o.z),bt:0,pt:-99,ph:0}; info.set(o,q); } q.h=o.h||0; return q; }
/* 매 프레임 한 번: 서 있는 것과 움직이는 것 모으기 */
function gather(dt){ T2=window.T2; obs.length=0; mov.length=0; var i, q, C=window.CAR0; if(C&&!C.driving&&isFinite(C.x)){ q=parked(C,.57,1.15); if(q.road) obs.push(q); }
  var M=window.MOTOS||[]; for(i=0;i<M.length;i++){ if(M[i].driving||M[i].gone) continue; q=parked(M[i],.34,.88); if(q.road) obs.push(q); }
  var B=window.BUS&&BUS.buses||[]; for(i=0;i<B.length;i++){ var b=B[i]; if(b.off||b.x==null) continue; if(b.state==='dwell'){ q=info.get(b)||{o:b,bus:1,w:1.05,l:2.66,bt:0,pt:-99,ph:0}; info.set(b,q); q.x=b.x; q.z=b.z; q.h=b.h; obs.push(q); } mov.push({o:b,x:b.x,z:b.z,h:b.h,w:1.05,l:2.66,v:b.v||0,dw:b.state==='dwell'}); }
  var E=window.CARSOLID&&CARSOLID.extra||[]; for(i=0;i<E.length;i++){ var p=E[i](); if(p&&isFinite(p.x)&&isFinite(p.h)) mov.push({o:p,x:p.x,z:p.z,h:p.h,w:1.13,l:3.06,v:p.wait>0?0:p.v||0}); }
  var t=window.TAXI&&TAXI.car&&TAXI.car(); if(t) mov.push({o:'taxi',x:t.x,z:t.z,h:t.h,w:.72,l:1.42,v:t.v||0}); mine(dt); walkers(dt); }
/* 걸어 다니는 우리 셋. 찻길에 가만히 서 있으면 비켜 갈 대상(WHO)으로도 넣는다 */
function walkers(dt){ PP.length=0; var S=G3.state(), P=S.P; if(S.MODE!=='hub'||window.rideNow&&rideNow()||!isFinite(P.px)){ still=0; return; } PP.push(P); if(Math.hypot(S.M3.px-P.px,S.M3.pz-P.pz)<4) PP.push(S.M3); if(Math.hypot(S.D3.px-P.px,S.D3.pz-P.pz)<4) PP.push(S.D3);
  if(Math.hypot(P.px-ax,P.pz-az)>.3){ ax=P.px; az=P.pz; still=0; return; } still+=dt; if(still<1.4||!PP.some(function(p){ return pv(p.px,p.pz)===1; })) return; var x=0, z=0, r=0; PP.forEach(function(p){ x+=p.px/PP.length; z+=p.pz/PP.length; }); PP.forEach(function(p){ r=Math.max(r,Math.hypot(p.px-x,p.pz-z)); }); WHO.x=x; WHO.z=z; WHO.w=WHO.l=r+.42; obs.push(WHO); }
/* 앞에 사람이 있으면 낼 수 있는 속력. 3m 쯤 앞에서 서고(비켜 돌 자리), 오래 막히면 아주 천천히 다가가 밀어낸다 */
function man(o,x,z,h,hw,hl,at,dt,sp,big){ if(!PP.length) return Infinity; var best=99, s=Math.sin(h), c=Math.cos(h), go=o.lko===WHO&&o.lkt>now&&isFinite(o.lkc), i, d; for(i=0;i<PP.length;i++){ var p=PP[i], ex=p.px-x, ez=p.pz-z; if(ex>15||ex<-15||ez>15||ez<-15) continue; var f=ex*s+ez*c, l=Math.abs(ex*c-ez*s), g=99;
    if(f>0&&f<hl+4&&l<hw+(go?.12:.3)) g=f-hl-.25; else if(!go&&f>0){ var bd=2.2, bl=9, bf=99; for(d=1;d<=13;d+=1){ var q=at(d); if(!q) continue; var qs=Math.sin(q.h), qc=Math.cos(q.h), dx=p.px-q.x, dz=p.pz-q.z, r=dx*dx+dz*dz; if(r<bd){ bd=r; bf=d+dx*qs+dz*qc; bl=Math.abs(-dx*qc+dz*qs-(o.by||0)); } } if(bl<hw+.3) g=bf-hl-.25; }
    if(g<best) best=g; }
  if(best>12){ if(o.lkm) o.lkm=Math.max(0,o.lkm-dt*2); return Infinity; } if(best<4&&sp<.7){ o.lkm=(o.lkm||0)+dt; honk(o,o.lkm,big); if(o.lkm>14) o.lkm=0; if(o.lkm>9) return .5; }
  var k=best-(go?.35:2.7); return k<=0?0:Math.sqrt(2*3*k); }
function honk(o,t,big){ if(t<.9||hk>0) return; hk=4+Math.random()*3; LK.st.honk++; if(o.type==='bike'||o.type==='kick'){ try{ T2.beep(1500,.12); T2.beep(1900,.14); }catch(e){} if(bell<=0){ bell=14; T2.toast('🔔 따르릉! 잠시만 비켜 주세요'); } return; } if(window.TRAFFIC&&TRAFFIC.beep) TRAFFIC.beep(); if(bell<=0){ bell=14; T2.toast(big?'🚌 빵빵! 버스가 지나가요. 길가로 비켜 주세요':'🚗 빵빵! 찻길이에요. 길가로 비켜 주세요'); } }
/* 사람 몸이 차를 통과하지 않게: 겹치면 가까운 옆으로 밀어낸다. 움직이는 차에 닿으면 치인다. 걷기 처리 직후(index.html)와 매 프레임 부른다 */
var BOX=[]; function boxes(P){ BOX.length=0; var V=window.TRAFFIC&&TRAFFIC.V||[], i, v; function add(o,x,z,h,w,l,sp,big){ if(Math.abs(x-P.px)<6&&Math.abs(z-P.pz)<6) BOX.push({o:o,x:x,z:z,h:h,w:w,l:l,v:sp,big:big}); }
  for(i=0;i<V.length;i++){ v=V[i]; if(v.taken||v.ridden||v.parked||v.hiddenCar||v.x==null||!v.mesh.g.visible) continue; if(v.type==='car') add(v,v.x,v.z,v.h,.62,1.32,v.speed||0); else add(v,v.x,v.z,v.h,.2,.62,v.speed||0); } for(i=0;i<mov.length;i++){ v=mov[i]; if(v===MINE||v.o==='taxi'||v.o.rider) continue; add(v.o,v.x,v.z,v.h,v.w,v.l,v.v,1); } return BOX; }
LK.body=function(p,r,me){ if(!p||p.seat||p.carried||!isFinite(p.px)) return; if(me) boxes(p); for(var i=0;i<BOX.length;i++){ var b=BOX[i], s=Math.sin(b.h), c=Math.cos(b.h), dx=p.px-b.x, dz=p.pz-b.z, f=dx*s+dz*c, l=dx*c-dz*s, pl=b.w+r-Math.abs(l), pf=b.l+r-Math.abs(f); if(pl<=0||pf<=0) continue;
    if(me&&b.v>=1.2&&window.TRAFFIC&&TRAFFIC.hit&&!TRAFFIC.flying){ /* 앞머리에 제대로 부딪힐 때만. 옆을 스치면 밀려나기만 한다 */ if(f>b.l*.4&&pl>(b.w<.4?.08:.16)){ TRAFFIC.hit(b.o,b.h,b.v,b.big); return; } }
    var side=l<0?-1:1, nx=p.px, nz=p.pz; if(pf<pl&&b.v<.15){ var e=f<0?-1:1; nx+=s*pf*e; nz+=c*pf*e; } else { nx+=c*pl*side; nz-=s*pl*side; } var q=COL.move(p.px,p.pz,nx,nz,r*.8); p.px=q[0]; p.pz=q[1]; } };
/* 앞에 있는 움직이는 것 → 낼 수 있는 속력. 마주 오는 것은 보지 않고, 가로지르는 것은 바로 앞일 때만 */
function follow(o,x,z,h,hw,hl,dt,D,L,own){ var s=Math.sin(h), c=Math.cos(h), best=Infinity, bs=0, who=null, same=false; function see(q,w,l,v,ref){ if(ref===own) return; var dx=q.x-x, dz=q.z-z; if(dx>D+4||dx<-D-4||dz>D+4||dz<-D-4) return; var f=dx*s+dz*c; if(f<=.3) return; var a=q.h-h, ca=Math.cos(a), sa=Math.abs(Math.sin(a)); /* 마주 오는 것은 내가 모는 차와 정면으로 겹칠 때만 선다(내가 서 있으면 pass() 가 비켜 간다) */ if(ca<-.5&&(ref!=='mine'||MINE.t>1||Math.abs(dx*c-dz*s)>hw+w-.05)) return; if(Math.abs(dx*c-dz*s)>hw+w*Math.abs(ca)+l*sa+.05) return; var g=f-hl-(l*Math.abs(ca)+w*sa); if(g>D||ca<.5&&g>(ca<-.5?6:3)) return; if(g<-hl&&ca<.5) return; if(g<best){ best=g; bs=ca>.5?v:0; who=ref; same=ca>.5; } }
  for(var i=0;i<mov.length;i++) see(mov[i],mov[i].w,mov[i].l,mov[i].v,mov[i].o); if(L) for(i=0;i<L.length;i++){ var v=L[i]; if(v.taken||v.parked||v.x==null||v.type==='car'&&v.hiddenCar||!v.mesh.g.visible) continue; var d=DIM[v.type]; see(v,d[0],d[1],v.speed||0,v); }
  if(best===Infinity){ o.lkw=Math.max(0,(o.lkw||0)-dt*2); return best; }
  /* 서로 양보하다 굳지 않게: 오래 서 있었으면 잠깐 그냥 간다 */
  if(o.lkg>0){ o.lkg-=dt; return Infinity; } var lim=best<.7?0:Math.min(bs*.95+Math.max(0,best-.9)*1.1,bs+Math.sqrt(2*2.6*(best-.7))); if(lim<.4&&!(who==='mine'&&same)){ o.lkw=(o.lkw||0)+dt; if(o.lkw>(who==='taxi'?60:same?34:9)){ /* 택시는 스스로 비켜 가거나 물러나므로 뚫고 가지 않고 더 기다린다 */ o.lkw=0; o.lkg=3.5; } } return lim; }
/* 비켜 갈 자리: 차 폭만큼 찻길이고 아무것도 안 걸리는가 */
function free(p,off,hw){ var s=Math.sin(p.h), c=Math.cos(p.h); for(var d=-1.6;d<=1.7;d+=1.6) for(var k=-1;k<=1;k+=2){ var l=off+k*hw*.8, x=p.x+s*d-c*l, z=p.z+c*d+s*l; if(pv(x,z)!==1||COL.inWater(x,z)) return false; } var X=p.x-c*off, Z=p.z+s*off, q=COL.resolve(X,Z,hw*.85); return Math.abs(q[0]-X)+Math.abs(q[1]-Z)<.06; }
/* 맞은편에서 오는 차가 있나(또는 옆 차로에 나란히) */
function coming(v,p,off,x,z,h,me){ var s=Math.sin(h), c=Math.cos(h), V=window.TRAFFIC&&TRAFFIC.V||[], i, hit=false; function see(q,sp){ var dx=q.x-x, dz=q.z-z; if(dx>26||dx<-26||dz>26||dz<-26) return; var f=dx*s+dz*c, l=-dx*c+dz*s, a=Math.cos(q.h-h); if(Math.abs(l-off)>2.1) return; if(a<-.4&&f>-2&&f<24&&sp>.15) hit=true; if(a>.4&&f>-6&&f<3.5&&Math.abs(l)>.9) hit=true; }
  for(i=0;i<V.length&&!hit;i++) if(V[i]!==v&&!V[i].taken&&V[i].x!=null&&V[i].type==='car') see(V[i],V[i].speed||0); for(i=0;i<mov.length&&!hit;i++) if(mov[i].o!==v&&mov[i]!==MINE) see(mov[i],mov[i].v); var C=window.CAR; if(!hit&&!me&&C&&C.driving) see(C,Math.abs(C.speed||0)+.2); return hit; }
/* 서 있는 것 비켜 가기. o.by = 지금 옆으로 비킨 만큼(+오른쪽). 돌려주는 값은 낼 수 있는 속력 */
function pass(o,x,z,h,hw,hl,dt,at,lo,hi,sp,noBus){ var tgt=0, lim=Infinity, i; o.lkb=0;
  for(i=0;i<obs.length;i++){ var q=obs[i]; if(q.o===o||noBus&&q.bus||q.mine&&Math.cos(q.h-h)>-.3) continue; /* 신호를 기다리는 내 차를 뒤에서 앞지르지 않는다 */ var ex=q.x-x, ez=q.z-z; if(ex>24||ex<-24||ez>24||ez<-24) continue; if(q.bus&&Math.cos(q.h-h)<.3&&!(now-q.pt<.4)) continue;
    var bd=1e9, bp=null, bv=0, d; for(d=-6;d<=18;d+=1.5){ var p=at(d); if(!p) continue; var r=(q.x-p.x)*(q.x-p.x)+(q.z-p.z)*(q.z-p.z); if(r<bd){ bd=r; bp={x:p.x,z:p.z,h:p.h}; bv=d; } } if(!bp||bd>40) continue;
    var s=Math.sin(bp.h), c=Math.cos(bp.h), al=(q.x-bp.x)*s+(q.z-bp.z)*c, lat=-(q.x-bp.x)*c+(q.z-bp.z)*s; if(Math.abs(al)>2.5) continue; bv+=al; bp.x+=s*al; bp.z+=c*al;
    var a=q.h-bp.h, ca=Math.abs(Math.cos(a)), sa=Math.abs(Math.sin(a)), ew=q.w*ca+q.l*sa, el=q.l*ca+q.w*sa, need=ew+hw+.18, gap=bv-el-hl;
    /* 저쪽에서 누가 비켜 나오는 중이면 자리를 남기고 기다린다 */ if(now-q.pt<.4&&q.pw!==o&&Math.cos(q.ph-bp.h)<-.4&&bv>1&&Math.abs(lat)<4.2){ var g2=gap-5; if(g2<9) lim=Math.min(lim,g2<.2?0:Math.sqrt(2*2.6*g2)); continue; }
    if(Math.abs(lat)>=need||bv<-(el+hl+.5)||bv>17) continue;
    /* 한번 고른 쪽은 지나갈 때까지 */ var off=o.lko===q&&o.lkt>now?o.lkc:null; if(off===null||off===undefined){ var A=lat-need, B=lat+need, c1=Math.abs(A)<Math.abs(B)?[A,B]:[B,A]; off=NaN; for(var k=0;k<2;k++) if(c1[k]>=lo&&c1[k]<=hi&&free(bp,c1[k],hw)){ off=c1[k]; break; } o.lko=q; o.lkc=off; o.lkt=now+1.5; }
    if(!isFinite(off)){ if(q.man) continue; /* 사람 앞에서는 man() 이 멈춘다 */ var gw=gap-.9; if(gw<12) lim=Math.min(lim,gw<.15?0:Math.sqrt(2*2.6*gw)); if(gw<1.5&&sp<.6&&!q.bus&&!q.man){ q.bt+=dt; o.lkb=1; } continue; }
    var begun=Math.abs(o.by||0)>.35||gap<1; if(!begun&&Math.abs(off)>.5&&gap<11&&coming(o,bp,off,x,z,h,q.mine)){ var ge=gap-3.6; lim=Math.min(lim,ge<.15?0:Math.sqrt(2*2.6*ge)); o.lkb=1; LK.st.wait++; if(q.mine&&sp<.6) q.bt+=dt; continue; }
    if(gap<10){ if(Math.abs(off)>Math.abs(tgt)) tgt=off; o.lkt=now+1.5; if(Math.abs(off)>.5){ if(q.pw!==o) LK.st.pass++; q.pt=now; q.pw=o; q.ph=bp.h; } lim=Math.min(lim,3.4); var rem=Math.abs(off-(o.by||0)); if(rem>.3&&gap>-.5) lim=Math.min(lim,Math.max(gap<.6?0.5:1.3,Math.sqrt(2*2.2*Math.max(0,gap-rem*.8)))); } }
  var by=o.by||0, rt=(tgt===0?.9:1.5)*dt*Math.min(1,.12+sp/2.2); o.by=by+clamp(tgt-by,-rt,rt); if(Math.abs(o.by)<.004&&tgt===0) o.by=0; o.tg=tgt; return lim; }
/* 모퉁이를 크게 도는 버스가 곧 내 앞을 쓸고 지나가면 그 전에 멈춘다. 버스끼리는 뒤 번호가 양보 */
function yieldBus(o,x,z,h,hw,hl,dt,me){ var B=window.BUS&&BUS.buses||[], s=Math.sin(h), c=Math.cos(h), best=99, i, k; for(i=0;i<=B.length;i++){ var b=B[i], bw=1.05, bl=2.66; if(i===B.length){ /* 내가 모는 차 */ if(!(MINE.v>.8&&mov.indexOf(MINE)>=0)) break; b=MINE; bw=MINE.w; bl=MINE.l; } else if(b===o||b.off||b.state==='dwell'||!b.fut||b.x==null||me>=0&&i>me) continue; var dx=b.x-x, dz=b.z-z; if(dx>22||dx<-22||dz>22||dz<-22||Math.cos(b.h-h)>.5) continue; var first=99, inside=false; for(k=-1;k<b.fut.length;k++){ var p=k<0?b:b.fut[k], px=p.x-x, pz=p.z-z, f=px*s+pz*c, a=p.h-h, ca=Math.abs(Math.cos(a)), sa=Math.abs(Math.sin(a)); if(f<-3||f>14||Math.abs(px*c-pz*s)>hw+bw*ca+bl*sa*.8) continue; var g=f-hl-(bl*ca+bw*sa); if(g<-1.2) inside=true; if(g<first) first=g; } if(first<best&&!inside) best=first; }
  if(best>10){ o.lky=Math.max(0,(o.lky||0)-dt); return Infinity; } if(o.lky>9) return Infinity; var l=best<.5?0:Math.sqrt(2*2.6*(best-.5)); if(l<.5) o.lky=(o.lky||0)+dt; return l; }
LK.car=function(v,dt,at,lo,hi){ if(v.taken||v.ridden||!v.mesh.g.visible){ v.by=0; return Infinity; } var d=DIM[v.type], a=obs.length||v.by?pass(v,v.x,v.z,v.h,d[0],d[1],dt,at,lo,hi,v.speed||0):Infinity, b=mov.length?follow(v,v.x,v.z,v.h,d[0],d[1],dt,6,null,v):Infinity;
  /* 비켜 지나는 중이면 그 버스를 앞차로 보고 멈추지 않는다 */ if(b<a&&v.lko&&v.lko.bus&&isFinite(v.lkc)&&v.lkt>now&&Math.abs(v.by||0)>.3) b=Infinity; return Math.min(a,b,PP.length?man(v,v.x,v.z,v.h,d[0],d[1],at,dt,v.speed||0):Infinity,mov.length?yieldBus(v,v.x,v.z,v.h,d[0]-.1,d[1],dt,-1):Infinity); };
LK.bus=function(b,dt,at){ if(!b.rider&&(Math.abs(b.x-px)>170||Math.abs(b.z-pz)>170)){ b.by=0; return Infinity; } var V=window.TRAFFIC&&TRAFFIC.V, a=obs.length||b.by?pass(b,b.x,b.z,b.h||0,1.0,2.6,dt,at,-3.4,3.4,b.v||0,true):Infinity; return Math.min(a,PP.length?man(b,b.x,b.z,b.h||0,1.0,2.66,at,dt,b.v||0,1):Infinity,follow(b,b.x,b.z,b.h||0,.95,2.66,dt,11,V,b),yieldBus(b,b.x,b.z,b.h||0,.95,2.66,dt,BUS.buses.indexOf(b))); };
/* 누가 이 버스를 비켜 지나가는 중인가 */ LK.passing=function(b){ var q=info.get(b); return !!(q&&now-q.pt<.5); };
LK.shuttle=function(a,dt,at){ if(Math.abs(a.x-px)>170||Math.abs(a.z-pz)>170){ a.by=0; return Infinity; } var l=obs.length||a.by?pass(a,a.x,a.z,a.h,1.08,3.0,dt,at,-3.6,3.6,a.v||0,true):Infinity; return Math.min(l,PP.length?man(a,a.x,a.z,a.h,1.1,3.06,at,dt,a.v||0,1):Infinity,follow(a,a.x,a.z,a.h,1.0,3.06,dt,11,window.TRAFFIC&&TRAFFIC.V,a)); };
/* ── 🚕 택시: 갈 길(at)을 따라 실제 차체를 미끄러뜨려 보며 겹칠 차가 있으면 그 앞에서 선다. 서 있는 차·버스는 맞은편이 비면 비켜 가고, 막히면 상대를 뒤로 물린다 ── */
var TW=.72, TL=1.42, NB=[], tb={x:0,z:0,s:0,c:1,w:TW,l:TL}, vb={x:0,z:0,s:0,c:1,w:0,l:0}, TN=0;
function near(st,R){ NB.length=0; var V=window.TRAFFIC&&TRAFFIC.V||[], i, v; function add(o,x,z,h,w,l,sp,k){ var dx=x-st.x, dz=z-st.z; if(dx>R||dx<-R||dz>R||dz<-R) return; NB.push({o:o,x:x,z:z,h:h,s:Math.sin(h),c:Math.cos(h),w:w,l:l,v:sp,k:k}); }
  for(i=0;i<V.length;i++){ v=V[i]; if(v.taken||v.x==null||v===st.adopted||v.type==='car'&&v.hiddenCar||!v.mesh.g.visible||v.mesh.g===st.root) continue; add(v,v.x,v.z,v.h,DIM[v.type][0],DIM[v.type][1],v.parked?0:v.speed||0,v.parked?'park':'v'); }
  for(i=0;i<mov.length;i++){ v=mov[i]; if(v.o!=='taxi'&&v!==MINE) add(v.o,v.x,v.z,v.h||0,v.w,v.l,v.v||0,'bus'); }
  var C=window.CAR0; if(C&&!C.driving&&isFinite(C.x)) add(C,C.x,C.z,C.h||0,.57,1.15,0,'park'); var M=window.MOTOS||[]; for(i=0;i<M.length;i++) if(!M[i].driving&&!M[i].gone) add(M[i],M[i].x,M[i].z,M[i].h||0,.34,.88,0,'park'); return NB; }
/* 차체가 (x,z,h) 에 있을 때 q 와 겹친 깊이(m: 넉넉히 둘 틈, t: 몇 초 뒤의 q) */
function dep(x,z,s,c,q,m,t){ var k=q.v*(t||0), X=q.x+q.s*k, Z=q.z+q.c*k, r=TL+q.l+1; if(Math.abs(X-x)>r||Math.abs(Z-z)>r) return 0; tb.x=x; tb.z=z; tb.s=s; tb.c=c; tb.w=TW+m; tb.l=TL+m; vb.x=X; vb.z=Z; vb.s=q.s; vb.c=q.c; vb.w=q.w; vb.l=q.l; var g=CARSOLID.sat(tb,vb); return g?g[0]:0; }
/* 이 자리로 가면 어떤 차에 (지금보다 더) 파고드는가 */
LK.hit=function(st,x,z,h){ if(!window.CARSOLID) return null; if(TN!==now||NB.st!==st){ near(st,34); NB.st=st; TN=now; } var s=Math.sin(h), c=Math.cos(h), s0=Math.sin(st.h), c0=Math.cos(st.h); for(var i=0;i<NB.length;i++){ var q=NB[i], a=dep(x,z,s,c,q,.03); if(a>0&&a>dep(st.x,st.z,s0,c0,q,.03)+1e-4) return q; } return null; };
LK.empty=function(x,z,h){ var q={x:x,z:z,h:h}; near(q,12); TN=-1; for(var i=0;i<NB.length;i++) if(dep(x,z,Math.sin(h),Math.cos(h),NB[i],.5)>0) return false; return true; };
/* 남의 차가 선 택시 속으로 들어오지 않게(traffic.js) */
LK.intoTaxi=function(v,x0,z0){ var t=window.TAXI&&TAXI.car&&TAXI.car(); if(!t||Math.abs(t.x-v.x)>6||Math.abs(t.z-v.z)>6||!window.CARSOLID||!v.mesh.g.visible) return false; var d=DIM[v.type], q={x:v.x,z:v.z,s:Math.sin(v.h),c:Math.cos(v.h),w:d[0],l:d[1],v:0}, s=Math.sin(t.h), c=Math.cos(t.h), a=dep(t.x,t.z,s,c,q,.02); if(a<=0) return false; q.x=x0; q.z=z0; return a>dep(t.x,t.z,s,c,q,.02)+1e-4; };
LK.taxi=function(st,dt,at,sp,vmax,acc,nopass){ if(!window.CARSOLID) return Infinity; near(st,Math.min(60,16+vmax*1.6)); NB.st=st; TN=now; var lim=Infinity, i, d, blk=st.blk, add=null;
  if(blk&&(blk.t-=dt)<=0) blk=st.blk=null; if(blk&&!nopass){ for(i=0;i<NB.length;i++) if(NB[i].o===blk.o&&NB[i].v<.4){ var q0=NB[i]; if(!blk.e) blk.e={o:blk.o,bt:0,pt:-99,ph:0}; add=blk.e; add.x=q0.x; add.z=q0.z; add.h=q0.h; add.w=q0.w; add.l=q0.l; if(!obs.some(function(e){ return e.o===blk.o; })) obs.push(add); else add=null; break; } }
  if(!nopass&&(obs.length||st.by)) lim=pass(st,st.x,st.z,st.h,TW,TL,dt,at,-3.4,3.4,sp); else { var y=st.by||0; st.by=Math.abs(y)<.9*dt?0:y-Math.sign(y)*.9*dt; st.tg=0; } if(add) obs.splice(obs.indexOf(add),1);
  if(PP.length) lim=Math.min(lim,man(st,st.x,st.z,st.h,TW,TL,at,dt,sp));
  /* 갈 길을 쓸어 본다: 옆으로 비킨 만큼도 함께 */ var D=3+sp*.35+sp*sp/(2*acc)+2.5, by=st.by||0, tg=st.tg||0, rr=(tg===0?.9:1.5)*Math.min(1,.12+sp/2.2)/Math.max(sp,1.2), hit=null, hd=0; D=Math.min(D,48);
  for(d=.35;d<=D&&!hit;d+=.7){ var p=at(d); if(!p) break; var o=by+clamp(tg-by,-rr*d,rr*d), s=Math.sin(p.h), c=Math.cos(p.h), x=p.x-c*o, z=p.z+s*o, t=Math.min(2.6,d/Math.max(sp,2.5)); for(i=0;i<NB.length;i++){ var q=NB[i]; if(q.v>.3?dep(x,z,s,c,q,.12,t)>0||t>.3&&dep(x,z,s,c,q,.1,t*.6)>0:dep(x,z,s,c,q,.1)>0){ if(d<1&&dep(st.x,st.z,Math.sin(st.h),Math.cos(st.h),q,.1)>0&&dep(x,z,s,c,q,.1)<=dep(st.x,st.z,Math.sin(st.h),Math.cos(st.h),q,.1)+1e-4) continue; hit=q; hd=d; break; } } }
  if(hit){ var g=hd-.95; var l=g<=0?0:Math.sqrt(2*acc*.7*g); if(Math.cos(hit.h-st.h)>.7) l=Math.max(l,g>0?Math.min(hit.v*.9,l+hit.v*.5):0); lim=Math.min(lim,l); }
  /* 막혔을 때 */ var stuck=hit&&sp<.5&&lim<.6; st.hold=hit; if(!stuck){ st.jw=Math.max(0,(st.jw||0)-dt*2); return lim; } st.jw=(st.jw||0)+dt; var same=Math.cos(hit.h-st.h)>.5, w=same&&hit.k==='v'?14:1.2; if(hit.v<.4&&st.jw>w&&!nopass&&!(st.blk&&st.blk.o===hit.o)) st.blk={o:hit.o,t:6}; if(st.jw>2.5&&hk<=0&&same===false) honk(st,1);
  /* 마주 물린 승용차·자전거는 뒤로 조금 물러나 길을 터 준다(뒤가 비었을 때) */ if(hit.k==='v'&&st.jw>(same?26:4)){ var v=hit.o, r=1.1*dt, nx=v.x-hit.s*r*(same?-1:1), nz=v.z-hit.c*r*(same?-1:1), V=TRAFFIC.V, ok=!COL.inWater(nx,nz); for(i=0;i<V.length&&ok;i++){ var u=V[i]; if(u===v||u.taken||u.x==null||!u.mesh.g.visible) continue; if(Math.hypot(u.x-nx,u.z-nz)<2.9&&Math.hypot(u.x-nx,u.z-nz)<Math.hypot(u.x-v.x,u.z-v.z)) ok=false; } if(ok){ v.x=nx; v.z=nz; if(v.s!=null&&!same) v.s=Math.max(0,v.s-(v.dir||1)*r); v.stopT=Math.max(v.stopT||0,.6); LK.st.back=(LK.st.back||0)+dt; } }
  if(st.jw>(hit.k==='bus'?5:9)) st.rev=1; return lim; };
/* 모서리가 맞닿은 채 서로 못 움직이면(같은 방향으로 기다리는 줄은 빼고) 비켜 세우기를 시작한다 */
function jam(){ var V=window.TRAFFIC&&TRAFFIC.V||[], s=Math.sin(MINE.h), c=Math.cos(MINE.h); for(var i=0;i<V.length;i++){ var v=V[i]; if(v.type!=='car'||v.taken||v.parked||v.hiddenCar||v.x==null||(v.speed||0)>.3) continue; var dx=v.x-MINE.x, dz=v.z-MINE.z; if(dx*dx+dz*dz>30) continue; var a=v.h-MINE.h, ca=Math.cos(a), sa=Math.abs(Math.sin(a)), f=dx*s+dz*c, r=dz*s-dx*c; if(ca>.3||f<0||f-MINE.l-1.42*Math.abs(ca)-.72*sa>.6||Math.abs(r)>MINE.w+.72*Math.abs(ca)+1.42*sa+.05) continue; if(!(MINE.bt>6)) MINE.sd=r>.25?-1:1; MINE.bt=Math.max(MINE.bt,6.5); return; } }
/* 길을 막은 내 차: 경적 → 길가로 */
/* 화면에 보이는 동안에는 옮기지 않는다(차가 눈앞에서 순간 이동하지 않게) */ var SV=null; function seen(x,z,d){ if(d>70||!G3.camera||!window.THREE) return false; SV=SV||new THREE.Vector3(); SV.set(x,GH(x,z)+.6,z).project(G3.camera); return SV.z<1&&Math.abs(SV.x)<1.15&&Math.abs(SV.y)<1.15; }
function tow(q){ var o=q.o, R, a, n; for(R=1.5;R<30;R+=.8) for(a=0,n=Math.ceil(8+R*3);a<n;a++){ var x=o.x+Math.cos(a/n*6.2832)*R, z=o.z+Math.sin(a/n*6.2832)*R, i, bad=COL.inWater(x,z)||Math.abs(GH(x+.8,z)-GH(x-.8,z))>.3; for(i=0;i<8&&!bad;i++){ var x2=x+Math.cos(i*.785)*1.4, z2=z+Math.sin(i*.785)*1.4; bad=pv(x2,z2)===1||COL.inWater(x2,z2); } if(bad||T2.nearDoor&&T2.nearDoor(x,z,2.6)) continue; var ox=o.x, oz=o.z; o.x=o.z=1e5; var r=COL.resolve(x,z,1.3); o.x=ox; o.z=oz; if(Math.abs(r[0]-x)+Math.abs(r[1]-z)>.03) continue; o.x=x; o.z=z; LK.st.tow++; return true; } return false; }
G3.register('lookout',{ update:function(dt,G){ if(dt>.1) dt=.1; now+=dt; gather(dt); var S=G.state(); if(S.MODE!=='hub') return; var P=S.P; px=P.px; pz=P.pz; hk-=dt; says-=dt; bell-=dt; if(PP.length&&!(window.TRAFFIC&&TRAFFIC.flying)){ LK.body(PP[0],.24,true); for(var j=1;j<PP.length;j++) LK.body(PP[j],.2); }
  if(MINE.t>5) jam();
  for(var i=0;i<obs.length;i++){ var q=obs[i]; if(q.bus||q.man||!(q.bt>0)) continue; q.dec=(q.lb===q.bt?(q.dec||0)+dt:0); q.lb=q.bt; if(q.dec>3){ q.bt=0; continue; } var d=Math.hypot(P.px-q.x,P.pz-q.z);
    if(q.mine&&q.bt>6&&window.CARSOLID&&CARSOLID.nudge){ /* 마주 선 채 굳으면 내 차를 제 차로 쪽으로 조금씩 비켜 세운다 */ if(!CARSOLID.nudge(-Math.cos(q.h)*q.sd*dt,Math.sin(q.h)*q.sd*dt)&&(q.sk+=dt)>1){ q.sd=-q.sd; q.sk=0; } }
    if(d<16&&q.bt>1.5&&hk<=0){ hk=5+Math.random()*3; LK.st.honk++; if(window.TRAFFIC&&TRAFFIC.beep) TRAFFIC.beep(); if(says<=0){ says=25; T2.toast('🚗 빵빵! 길을 막고 있어요. 차를 길가로 옮겨 주세요'); } }
    if(d>14&&q.bt>22&&!(window.JOB&&JOB.cur)&&!seen(q.o.x,q.o.z,d)){ q.bt=0; if(tow(q)) T2.toast('🚨 길을 막고 있던 '+(q.o===window.CAR0?'내 차를':'오토바이를')+' 가까운 길가로 옮겨 두었어요'); } } } });
})();
