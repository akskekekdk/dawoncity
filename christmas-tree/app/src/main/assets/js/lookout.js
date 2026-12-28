/* lookout.js — 👀 마을의 차·버스·택시가 앞을 보고 달린다.
 *  1) 앞에 선 차·버스·택시가 있으면 뚫지 않고 뒤에서 멈춘다.
 *  2) 길에 세워 둔 내 차·오토바이와 정류장에 선 버스는 맞은편이 비었을 때 옆으로 비켜 지나간다.
 *  3) 비켜 갈 틈도 없이 길을 막은 내 차는, 내가 가까이 있으면 경적을 울리고 오래 비우면 길가로 옮겨 준다.
 *  window.LOOKOUT: {car(v,dt,at,lo,hi), bus(b,dt,at), taxi(st,dt,at), st}   at(d) → 내 차로를 따라 d 미터 앞 {x,z,h}
 */
(function(){
'use strict';
if(!window.G3||!window.COL) return;
var LK=window.LOOKOUT={st:{pass:0,wait:0,tow:0,honk:0}}, COL=window.COL, T2, now=0, obs=[], mov=[], ot=0, hk=0, says=0, px=0, pz=0;
var DIM={car:[.72,1.42],bike:[.3,.8],kick:[.3,.56],bus:[1.05,2.66],taxi:[.6,1.3]};
function clamp(v,a,b){ return v<a?a:v>b?b:v; }
function pv(x,z){ return T2&&T2.pave?T2.pave(x,z):0; }
function onRoad(x,z){ return pv(x,z)===1||pv(x+.8,z)===1||pv(x-.8,z)===1||pv(x,z+.8)===1||pv(x,z-.8)===1; }
var info=new WeakMap();
function parked(o,w,l){ var q=info.get(o); if(!q||q.x!==o.x||q.z!==o.z){ q={o:o,x:o.x,z:o.z,h:o.h||0,w:w,l:l,road:onRoad(o.x,o.z)&&!COL.inWater(o.x,o.z),bt:0,pt:-99,ph:0}; info.set(o,q); } q.h=o.h||0; return q; }
/* 매 프레임 한 번: 서 있는 것과 움직이는 것 모으기 */
function gather(dt){ T2=window.T2; obs.length=0; mov.length=0; var i, q, C=window.CAR0; if(C&&!C.driving&&isFinite(C.x)){ q=parked(C,.57,1.15); if(q.road) obs.push(q); }
  var M=window.MOTOS||[]; for(i=0;i<M.length;i++){ if(M[i].driving||M[i].gone) continue; q=parked(M[i],.34,.88); if(q.road) obs.push(q); }
  var B=window.BUS&&BUS.buses||[]; for(i=0;i<B.length;i++){ var b=B[i]; if(b.off||b.x==null) continue; if(b.state==='dwell'){ q=info.get(b)||{o:b,bus:1,w:1.05,l:2.66,bt:0,pt:-99,ph:0}; info.set(b,q); q.x=b.x; q.z=b.z; q.h=b.h; obs.push(q); } mov.push({o:b,x:b.x,z:b.z,h:b.h,w:1.05,l:2.66,v:b.v||0,dw:b.state==='dwell'}); }
  var E=window.CARSOLID&&CARSOLID.extra||[]; for(i=0;i<E.length;i++){ var p=E[i](); if(p&&isFinite(p.x)&&isFinite(p.h)) mov.push({o:p,x:p.x,z:p.z,h:p.h,w:1.13,l:3.06,v:p.wait>0?0:p.v||0}); }
  var t=window.TAXI&&TAXI.car&&TAXI.car(); if(t) mov.push({o:'taxi',x:t.x,z:t.z,h:t.h,w:.6,l:1.3,v:t.v||0}); }
/* 앞에 있는 움직이는 것 → 낼 수 있는 속력. 마주 오는 것은 보지 않고, 가로지르는 것은 바로 앞일 때만 */
function follow(o,x,z,h,hw,hl,dt,D,L,own){ var s=Math.sin(h), c=Math.cos(h), best=Infinity, bs=0, who=null, same=false; function see(q,w,l,v,ref){ if(ref===own) return; var dx=q.x-x, dz=q.z-z; if(dx>D+4||dx<-D-4||dz>D+4||dz<-D-4) return; var f=dx*s+dz*c; if(f<=.3) return; var a=q.h-h, ca=Math.cos(a), sa=Math.abs(Math.sin(a)); if(ca<-.5) return; if(Math.abs(dx*c-dz*s)>hw+w*Math.abs(ca)+l*sa+.05) return; var g=f-hl-(l*Math.abs(ca)+w*sa); if(g>D||ca<.5&&g>3) return; if(g<-hl&&ca<.5) return; if(g<best){ best=g; bs=ca>.5?v:0; who=ref; same=ca>.5; } }
  for(var i=0;i<mov.length;i++) see(mov[i],mov[i].w,mov[i].l,mov[i].v,mov[i].o); if(L) for(i=0;i<L.length;i++){ var v=L[i]; if(v.taken||v.parked||v.x==null||v.type==='car'&&v.hiddenCar||!v.mesh.g.visible) continue; var d=DIM[v.type]; see(v,d[0],d[1],v.speed||0,v); }
  if(best===Infinity){ o.lkw=Math.max(0,(o.lkw||0)-dt*2); return best; }
  /* 서로 양보하다 굳지 않게: 오래 서 있었으면 잠깐 그냥 간다 */
  if(o.lkg>0){ o.lkg-=dt; return Infinity; } var lim=best<.7?0:Math.min(bs*.95+Math.max(0,best-.9)*1.1,bs+Math.sqrt(2*2.6*(best-.7))); if(lim<.4){ o.lkw=(o.lkw||0)+dt; if(o.lkw>(same?34:9)){ o.lkw=0; o.lkg=3.5; } } return lim; }
/* 비켜 갈 자리: 차 폭만큼 찻길이고 아무것도 안 걸리는가 */
function free(p,off,hw){ var s=Math.sin(p.h), c=Math.cos(p.h); for(var d=-1.6;d<=1.7;d+=1.6) for(var k=-1;k<=1;k+=2){ var l=off+k*hw*.8, x=p.x+s*d-c*l, z=p.z+c*d+s*l; if(pv(x,z)!==1||COL.inWater(x,z)) return false; } var X=p.x-c*off, Z=p.z+s*off, q=COL.resolve(X,Z,hw*.85); return Math.abs(q[0]-X)+Math.abs(q[1]-Z)<.06; }
/* 맞은편에서 오는 차가 있나(또는 옆 차로에 나란히) */
function coming(v,p,off,x,z,h){ var s=Math.sin(h), c=Math.cos(h), V=window.TRAFFIC&&TRAFFIC.V||[], i, hit=false; function see(q,sp){ var dx=q.x-x, dz=q.z-z; if(dx>26||dx<-26||dz>26||dz<-26) return; var f=dx*s+dz*c, l=-dx*c+dz*s, a=Math.cos(q.h-h); if(Math.abs(l-off)>2.1) return; if(a<-.4&&f>-2&&f<24&&sp>.15) hit=true; if(a>.4&&f>-6&&f<3.5&&Math.abs(l)>.9) hit=true; }
  for(i=0;i<V.length&&!hit;i++) if(V[i]!==v&&!V[i].taken&&V[i].x!=null&&V[i].type==='car') see(V[i],V[i].speed||0); for(i=0;i<mov.length&&!hit;i++) if(mov[i].o!==v) see(mov[i],mov[i].v); var C=window.CAR; if(!hit&&C&&C.driving) see(C,Math.abs(C.speed||0)+.2); return hit; }
/* 서 있는 것 비켜 가기. o.by = 지금 옆으로 비킨 만큼(+오른쪽). 돌려주는 값은 낼 수 있는 속력 */
function pass(o,x,z,h,hw,hl,dt,at,lo,hi,sp,noBus){ var tgt=0, lim=Infinity, i; o.lkb=0;
  for(i=0;i<obs.length;i++){ var q=obs[i]; if(q.o===o||noBus&&q.bus) continue; var ex=q.x-x, ez=q.z-z; if(ex>24||ex<-24||ez>24||ez<-24) continue; if(q.bus&&Math.cos(q.h-h)<.3&&!(now-q.pt<.4)) continue;
    var bd=1e9, bp=null, bv=0, d; for(d=-6;d<=18;d+=1.5){ var p=at(d); if(!p) continue; var r=(q.x-p.x)*(q.x-p.x)+(q.z-p.z)*(q.z-p.z); if(r<bd){ bd=r; bp={x:p.x,z:p.z,h:p.h}; bv=d; } } if(!bp||bd>40) continue;
    var s=Math.sin(bp.h), c=Math.cos(bp.h), al=(q.x-bp.x)*s+(q.z-bp.z)*c, lat=-(q.x-bp.x)*c+(q.z-bp.z)*s; if(Math.abs(al)>2.5) continue; bv+=al; bp.x+=s*al; bp.z+=c*al;
    var a=q.h-bp.h, ca=Math.abs(Math.cos(a)), sa=Math.abs(Math.sin(a)), ew=q.w*ca+q.l*sa, el=q.l*ca+q.w*sa, need=ew+hw+.18, gap=bv-el-hl;
    /* 저쪽에서 누가 비켜 나오는 중이면 자리를 남기고 기다린다 */ if(now-q.pt<.4&&q.pw!==o&&Math.cos(q.ph-bp.h)<-.4&&bv>1&&Math.abs(lat)<4.2){ var g2=gap-5; if(g2<9) lim=Math.min(lim,g2<.2?0:Math.sqrt(2*2.6*g2)); continue; }
    if(Math.abs(lat)>=need||bv<-(el+hl+.5)||bv>17) continue;
    /* 한번 고른 쪽은 지나갈 때까지 */ var off=o.lko===q&&o.lkt>now?o.lkc:null; if(off===null||off===undefined){ var A=lat-need, B=lat+need, c1=Math.abs(A)<Math.abs(B)?[A,B]:[B,A]; off=NaN; for(var k=0;k<2;k++) if(c1[k]>=lo&&c1[k]<=hi&&free(bp,c1[k],hw)){ off=c1[k]; break; } o.lko=q; o.lkc=off; o.lkt=now+1.5; }
    if(!isFinite(off)){ var gw=gap-.9; if(gw<12) lim=Math.min(lim,gw<.15?0:Math.sqrt(2*2.6*gw)); if(gw<1.5&&sp<.6&&!q.bus){ q.bt+=dt; o.lkb=1; } continue; }
    var begun=Math.abs(o.by||0)>.35||gap<1; if(!begun&&Math.abs(off)>.5&&gap<11&&coming(o,bp,off,x,z,h)){ var ge=gap-3.6; lim=Math.min(lim,ge<.15?0:Math.sqrt(2*2.6*ge)); o.lkb=1; LK.st.wait++; continue; }
    if(gap<10){ if(Math.abs(off)>Math.abs(tgt)) tgt=off; o.lkt=now+1.5; if(Math.abs(off)>.5){ if(q.pw!==o) LK.st.pass++; q.pt=now; q.pw=o; q.ph=bp.h; } lim=Math.min(lim,3.4); var rem=Math.abs(off-(o.by||0)); if(rem>.3&&gap>-.5) lim=Math.min(lim,Math.max(gap<.6?0.5:1.3,Math.sqrt(2*2.2*Math.max(0,gap-rem*.8)))); } }
  var by=o.by||0, rt=(tgt===0?.9:1.5)*dt*Math.min(1,.12+sp/2.2); o.by=by+clamp(tgt-by,-rt,rt); if(Math.abs(o.by)<.004&&tgt===0) o.by=0; return lim; }
/* 모퉁이를 크게 도는 버스가 곧 내 앞을 쓸고 지나가면 그 전에 멈춘다. 버스끼리는 뒤 번호가 양보 */
function yieldBus(o,x,z,h,hw,hl,dt,me){ var B=window.BUS&&BUS.buses||[], s=Math.sin(h), c=Math.cos(h), best=99, i, k; for(i=0;i<B.length;i++){ var b=B[i]; if(b===o||b.off||b.state==='dwell'||!b.fut||b.x==null||me>=0&&i>me) continue; var dx=b.x-x, dz=b.z-z; if(dx>22||dx<-22||dz>22||dz<-22||Math.cos(b.h-h)>.5) continue; var first=99, inside=false; for(k=-1;k<b.fut.length;k++){ var p=k<0?b:b.fut[k], px=p.x-x, pz=p.z-z, f=px*s+pz*c, a=p.h-h, ca=Math.abs(Math.cos(a)), sa=Math.abs(Math.sin(a)); if(f<-3||f>14||Math.abs(px*c-pz*s)>hw+1.05*ca+2.66*sa*.8) continue; var g=f-hl-(2.66*ca+1.05*sa); if(g<-1.2) inside=true; if(g<first) first=g; } if(first<best&&!inside) best=first; }
  if(best>10){ o.lky=Math.max(0,(o.lky||0)-dt); return Infinity; } if(o.lky>9) return Infinity; var l=best<.5?0:Math.sqrt(2*2.6*(best-.5)); if(l<.5) o.lky=(o.lky||0)+dt; return l; }
LK.car=function(v,dt,at,lo,hi){ if(v.taken||v.ridden||!v.mesh.g.visible){ v.by=0; return Infinity; } var d=DIM[v.type], a=obs.length||v.by?pass(v,v.x,v.z,v.h,d[0],d[1],dt,at,lo,hi,v.speed||0):Infinity, b=mov.length?follow(v,v.x,v.z,v.h,d[0],d[1],dt,6,null,v):Infinity;
  /* 비켜 지나는 중이면 그 버스를 앞차로 보고 멈추지 않는다 */ if(b<a&&v.lko&&v.lko.bus&&isFinite(v.lkc)&&v.lkt>now&&Math.abs(v.by||0)>.3) b=Infinity; return Math.min(a,b,mov.length?yieldBus(v,v.x,v.z,v.h,d[0]-.1,d[1],dt,-1):Infinity); };
LK.bus=function(b,dt,at){ if(!b.rider&&(Math.abs(b.x-px)>170||Math.abs(b.z-pz)>170)){ b.by=0; return Infinity; } var V=window.TRAFFIC&&TRAFFIC.V, a=obs.length||b.by?pass(b,b.x,b.z,b.h||0,1.0,2.6,dt,at,-3.4,3.4,b.v||0,true):Infinity; return Math.min(a,follow(b,b.x,b.z,b.h||0,.95,2.66,dt,11,V,b),yieldBus(b,b.x,b.z,b.h||0,.95,2.66,dt,BUS.buses.indexOf(b))); };
/* 누가 이 버스를 비켜 지나가는 중인가 */ LK.passing=function(b){ var q=info.get(b); return !!(q&&now-q.pt<.5); };
LK.shuttle=function(a,dt,at){ if(Math.abs(a.x-px)>170||Math.abs(a.z-pz)>170){ a.by=0; return Infinity; } var l=obs.length||a.by?pass(a,a.x,a.z,a.h,1.08,3.0,dt,at,-3.6,3.6,a.v||0,true):Infinity; return Math.min(l,follow(a,a.x,a.z,a.h,1.0,3.06,dt,11,window.TRAFFIC&&TRAFFIC.V,a)); };
LK.taxi=function(st,dt,D){ return follow(st,st.x,st.z,st.h,.5,1.3,dt,D||8,window.TRAFFIC&&TRAFFIC.V,'taxi'); };
/* 길을 막은 내 차: 경적 → 길가로 */
function tow(q){ var o=q.o, R, a, n; for(R=1.5;R<30;R+=.8) for(a=0,n=Math.ceil(8+R*3);a<n;a++){ var x=o.x+Math.cos(a/n*6.2832)*R, z=o.z+Math.sin(a/n*6.2832)*R, i, bad=COL.inWater(x,z)||Math.abs(GH(x+.8,z)-GH(x-.8,z))>.3; for(i=0;i<8&&!bad;i++){ var x2=x+Math.cos(i*.785)*1.4, z2=z+Math.sin(i*.785)*1.4; bad=pv(x2,z2)===1||COL.inWater(x2,z2); } if(bad||T2.nearDoor&&T2.nearDoor(x,z,2.6)) continue; var ox=o.x, oz=o.z; o.x=o.z=1e5; var r=COL.resolve(x,z,1.3); o.x=ox; o.z=oz; if(Math.abs(r[0]-x)+Math.abs(r[1]-z)>.03) continue; o.x=x; o.z=z; LK.st.tow++; return true; } return false; }
G3.register('lookout',{ update:function(dt,G){ if(dt>.1) dt=.1; now+=dt; gather(dt); var S=G.state(); if(S.MODE!=='hub') return; var P=S.P; px=P.px; pz=P.pz; hk-=dt; says-=dt;
  for(var i=0;i<obs.length;i++){ var q=obs[i]; if(q.bus||!(q.bt>0)) continue; q.dec=(q.lb===q.bt?(q.dec||0)+dt:0); q.lb=q.bt; if(q.dec>3){ q.bt=0; continue; } var d=Math.hypot(P.px-q.x,P.pz-q.z);
    if(d<16&&q.bt>1.5&&hk<=0){ hk=5+Math.random()*3; LK.st.honk++; if(window.TRAFFIC&&TRAFFIC.beep) TRAFFIC.beep(); if(says<=0){ says=25; T2.toast('🚗 빵빵! 길을 막고 있어요. 차를 길가로 옮겨 주세요'); } }
    if(d>14&&q.bt>22&&!(window.JOB&&JOB.cur)){ q.bt=0; if(tow(q)) T2.toast('🚨 길을 막고 있던 '+(q.o===window.CAR0?'내 차를':'오토바이를')+' 가까운 길가로 옮겨 두었어요'); } } } });
})();
