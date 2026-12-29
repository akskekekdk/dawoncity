/* act_track.js — 🎢 고정 코스 액티비티 묶음: 짚라인 · 모노레일 · 대관람차 · 유람선 관광
 *  코스(케이블·레일·바퀴·항로)는 빌드 시점에 ACTCOL 로 검사한다 — 케이블/레일 아래 건물·구조물 높이(clearance), 기둥 자리(땅·도로·고체), 항로(물 위).
 *  어긋나면 방향·길이·높이를 바꿔 다시 고른다. 위치는 BLD_REG·COL·GH 를 런타임에 읽어 정한다. (act_sea.js 뒤에 로드) */
(function(){
'use strict';
if(!window.G3||!window.ACT||!window.ACTCOL||!window.ACT.seaTools) return;
var T=THREE, PI=Math.PI, ACT=window.ACT, AC=window.ACTCOL, COL=window.COL, clamp=ACT.clamp, wrap=ACT.wrap, M=ACT.M, bx=ACT.bx, cy=ACT.cy, sp=ACT.sp, ST=ACT.seaTools;
function GHf(x,z){ return window.GH?GH(x,z):0; }
function dirFromJoy(joy){ var mag=joy.active?Math.hypot(joy.dx,joy.dy):0; return {mag:mag,dx:mag>0.1?-joy.dx:0,dz:mag>0.1?-joy.dy:0}; }
function seatFix(P,M3,D3,x,y,z,yaw,o){ ACT.seat(P,M3,D3,x,y,z,yaw,o); ACT.camY(y,P); P.dir=ACT.vx>0.3?-1:(ACT.vx<-0.3?1:P.dir); }
function line3(root,color,a,b,th){ var L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]), m=new T.Mesh(new T.CylinderGeometry(th,th,L,5),M(color)); m.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2); m.lookAt(b[0],b[1],b[2]); m.rotateX(PI/2); root.add(m); return m; }
function narrate(S,key,T0,seen,every){ if(T0-(S._nt||0)<(every||1.5)) return; S._nt=T0; var nb=AC.nearBld(S.x,S.z); if(nb&&nb.d<55&&!seen[nb.b.id]){ seen[nb.b.id]=1; ACT.toast('📍 '+nb.b.name+'이(가) 보여요'); ACT.sfx('ding'); } }

/* ═══════════════ 🪢 짚라인 — 높은 탑에서 낮은 탑으로, 고리를 모으며 ═══════════════ */
var ZL={A:null,B:null,L:0,yA:0,yB:0,root:null,tr:null,rings:[],rm:[],s:0,off:0,t:0,got:0,up:false,done:false,S:{x:0,z:0},seen:{}};
function zlYa(s){ return ZL.yA+(ZL.yB-ZL.yA)*(s/ZL.L)-Math.sin(PI*s/ZL.L)*0.9; }
ACT.define({id:'zipline',emoji:'🪢',name:'짚라인',kind:'track',btn:'⏩ 빨리 내려가기',stamp:['ax_zip','🪢','하늘 줄타기','짚라인 고리 4개 이상 통과'],
  init:function(G){ var anchors=[[-80,100],[90,90],[-60,-10],[70,200],[-120,200],[150,40]], found=null;
    for(var ai=0;ai<anchors.length&&!found;ai++){ var A=AC.findLand(anchors[ai][0],anchors[ai][1],{R:2.5,maxR:120,step:4}); if(!A) continue;
      for(var Ls=0;Ls<3&&!found;Ls++){ var Lt=[140,110,80][Ls]; for(var k=0;k<24&&!found;k++){ var a=k/24*PI*2, B=AC.findLand(A.x+Math.sin(a)*Lt,A.z+Math.cos(a)*Lt,{R:2.5,maxR:10,step:3,minB:[16,9]}); if(!B) continue; var L=Math.hypot(B.x-A.x,B.z-A.z); if(L<Lt*0.7) continue;
          var yA=A.gh+15, yB=B.gh+6; if(yA-yB<4) { yA=Math.max(yA,B.gh+12); } var rc=AC.routeClear([[A.x,yA,A.z],[B.x,yB,B.z]],{mode:'clearance',r:1.6,hb:3.8,step:2}); if(rc.bad===0){ found={A:A,B:B,L:L,yA:yA,yB:yB}; } } } }
    if(!found) return; ZL.A=found.A; ZL.B=found.B; ZL.L=found.L; ZL.yA=found.yA; ZL.yB=found.yB; AC.addSite(ZL.A.x,ZL.A.z,5); AC.addSite(ZL.B.x,ZL.B.z,5); ZL.root=ACT.root('zip'); var R=ZL.root;
    [[ZL.A,ZL.yA],[ZL.B,ZL.yB]].forEach(function(q){ var s=q[0], y=q[1]; cy(R,0x8a6238,s.x,(s.gh+y)/2,s.z,0.28,0.4,y-s.gh,8); bx(R,0xb98a55,s.x,y,s.z,1.6,0.14,1.6); bx(R,0xe8453f,s.x,y+0.9,s.z,0.1,1.8,0.1); COL.circle(s.x,s.z,0.45); });
    line3(R,0xcfd4dc,[ZL.A.x,ZL.yA,ZL.A.z],[ZL.B.x,ZL.yB,ZL.B.z],0.04); ACT.marker(R,ZL.A.x+2.2,ZL.A.z,0xe8453f,'🪢 짚라인\n출발',ZL.A.gh); ACT.marker(R,ZL.B.x+2.2,ZL.B.z,0x2a8ae8,'🪢 짚라인\n리프트',ZL.B.gh);
    var tr=new T.Group(); cy(tr,0x555a66,0,0.1,0,0.14,0.14,0.3,8); bx(tr,0xe8453f,0,-0.3,0,0.08,0.7,0.08); bx(tr,0x3a3a46,0,-0.75,0,0.6,0.08,0.4); if(window.BOATMODEL) tr=BOATMODEL.zip(); tr.visible=false; R.add(tr); ZL.tr=tr;
    for(var i=0;i<6;i++){ var rg=new T.Mesh(new T.TorusGeometry(0.75,0.09,6,18),new T.MeshBasicMaterial({color:0xffc23a})); rg.visible=false; R.add(rg); ZL.rm.push(rg); }
    ACT.stop(ACT.defs.zipline,ZL.A.x+2.2,ZL.A.z-0.5,'🪢 짚라인 타기 (고리 모으기)',0); ACT.stop(ACT.defs.zipline,ZL.B.x+2.2,ZL.B.z-0.5,'🪢 리프트로 올라가기',1); },
  start:function(P,M3,D3,arg){ if(!ZL.A) return false; ZL.up=arg===1; ZL.s=ZL.up?ZL.L:0; ZL.off=0; ZL.t=0; ZL.got=0; ZL.done=false; ZL.seen={}; ZL.v=ZL.up?-1:1; ZL.sp=0; ZL.rings=[]; var n=5; for(var i=0;i<n;i++){ ZL.rings.push({s:ZL.L*(0.18+0.15*i),o:[-1.7,0,1.7][(i*7+3)%3],got:false}); }
    ZL.rm.forEach(function(m,i){ var r=ZL.rings[i]; m.visible=!!r&&!ZL.up; }); ZL.tr.visible=true; ACT.altUI(false); ACT.audioPrime(); ACT.loop('wind',0.15,0.2); ACT.sfx('whoosh'); ACT.toast(ZL.up?'🔼 리프트로 올라가요':'🪢 출발! 조이스틱으로 좌우로 몸을 기울여 고리를 통과해요'); return true; },
  step:function(dt,joy,P,M3,D3){ var j=dirFromJoy(joy); ZL.t+=dt; var d=ZL.up?-1:1, tx=(ZL.B.x-ZL.A.x)/ZL.L, tz=(ZL.B.z-ZL.A.z)/ZL.L, nx=-tz, nz=tx;
    var rem=ZL.up?ZL.s:ZL.L-ZL.s, v; if(ZL.up) v=clamp(4+ZL.t*2,4,9); else { v=clamp(3+ZL.s*0.22,3,15); if(rem<25) v=Math.max(3,v*rem/25+2); } if(ZL.fast) v*=3;
    ZL.s+=d*v*dt; var tgt=clamp((j.dx*nx+j.dz*nz)*2.6,-2.6,2.6); ZL.off+=(tgt-ZL.off)*Math.min(1,dt*3);
    var cx=ZL.A.x+tx*ZL.s, cz=ZL.A.z+tz*ZL.s, px=cx+nx*ZL.off, pz=cz+nz*ZL.off, y=zlYa(ZL.s); if(AC.blocked3(px,y-1.5,pz,0.6,0.3)){ ZL.off*=0.5; px=cx+nx*ZL.off; pz=cz+nz*ZL.off; }
    ACT.vx=tx*v*d; ACT.vz=tz*v*d; ZL.S.x=px; ZL.S.z=pz; ZL.tr.position.set(px,y,pz); ZL.tr.rotation.y=Math.atan2(tx*d,tz*d);
    ACT.seat(P,M3,D3,px,ZL.tr.userData.seats?y:y-1.05+Math.sin(ZL.t*3)*0.02,pz,Math.atan2(tx*d,tz*d)||1e-4,ZL.tr.userData.seats||[[0.22,0,0],[-0.22,0,0],[0,0.05,-0.45]]); ACT.camY(y-1,P); P.dir=ACT.vx>0.3?-1:(ACT.vx<-0.3?1:P.dir);
    ACT.loop('wind',0.15+v/22,v/16);
    if(!ZL.up){ ZL.rings.forEach(function(r,i){ var m=ZL.rm[i]; if(!m) return; var rx=ZL.A.x+tx*r.s+nx*r.o, rz=ZL.A.z+tz*r.s+nz*r.o, ry=zlYa(r.s)-1.0; m.position.set(rx,ry,rz); m.rotation.y=Math.atan2(tx,tz); if(!r.got&&Math.abs(ZL.s-r.s)<1.3){ r.got=true; if(Math.abs(ZL.off-r.o)<1.15){ ZL.got++; m.visible=false; ACT.sfx('gate'); ACT.burst(rx,ry,rz,12,[1,0.85,0.3],3.5); ACT.toast('⭕ '+ZL.got+'/'+ZL.rings.length); } else { ACT.sfx('fail'); m.material.color.setHex(0x888888); } } });
      ACT.hud('🪢 고리 '+ZL.got+'/'+ZL.rings.length,'남은 거리 '+Math.round(rem)+'m · 조이스틱 좌우로 몸 기울이기',ZL.s/ZL.L); narrate(ZL.S,'z',ZL.t,ZL.seen,2); }
    else ACT.hud('🔼 리프트 올라가는 중','남은 거리 '+Math.round(rem)+'m',1-rem/ZL.L);
    if(rem<=0.6) endZip(); },
  leave:function(){ ZL.fast=true; ACT.toast('⏩ 서둘러 가요'); }, exit:function(){ var q=ZL.up?ZL.A:ZL.B; return [q.x+2.2,q.z-1.5]; },
  cleanup:function(){ ZL.fast=false; if(ZL.tr) ZL.tr.visible=false; ZL.rm.forEach(function(m){ m.visible=false; m.material.color.setHex(0xffc23a); }); }
});
function endZip(){ if(ZL.done) return; ZL.done=true; var q=ZL.up?ZL.A:ZL.B, d=AC.landSpot(q.x+2.2,q.z-1.5,0.8,20);
  if(ZL.up){ ACT.finish({title:'리프트 도착',emoji:'🔼',lines:['🏔️ 출발 탑에 도착했어요'],ok:false,bells:0}); }
  else { var n=ZL.got, tot=ZL.rings.length, rank=n>=tot?'S':n>=4?'A':n>=2?'B':'C'; ACT.finish({title:'짚라인 도착!',emoji:'🪢',rank:rank,score:n,scoreText:'고리 '+n+'/'+tot,lines:['⏱️ '+Math.round(ZL.t)+'초 · 길이 '+Math.round(ZL.L)+'m'],ok:n>=4,bells:Math.round(15+n*14),medal:rank==='S',best:{key:'rings',val:n,higher:true}}); }
  setTimeout(function(){ ACT.dismount(d[0],d[1]); },0); }

/* ═══════════════ 🚝 모노레일 — 높은 레일 위를 오가는 관광 열차 ═══════════════ */
var MR={A:null,B:null,L:0,y:0,root:null,car:null,s:0,t:0,dir:1,ph:'up',seen:{},S:{x:0,z:0},h:0,done:false,from:0};
ACT.define({id:'monorail',emoji:'🚝',name:'스카이 모노레일',kind:'track',btn:'⏩ 빨리 도착하기',stamp:['ax_mono','🚝','스카이 승객','모노레일로 반대편 역 도착'],
  init:function(G){ var anchors=[[40,10],[-100,60],[100,150],[-40,170],[160,110]], found=null;
    for(var ai=0;ai<anchors.length&&!found;ai++){ var A=AC.findLand(anchors[ai][0],anchors[ai][1],{R:4,maxR:120,step:4}); if(!A) continue;
      for(var Ls=0;Ls<3&&!found;Ls++){ var Lt=[260,200,150][Ls]; for(var k=0;k<24&&!found;k++){ var a=k/24*PI*2+ai, B=AC.findLand(A.x+Math.sin(a)*Lt,A.z+Math.cos(a)*Lt,{R:4,maxR:12,step:3,minB:[16,9]}); if(!B) continue; var L=Math.hypot(B.x-A.x,B.z-A.z); if(L<Lt*0.75) continue;
          var mx=AC.maxTopAlong(A.x,A.z,B.x,B.z,2.6), y=Math.max(Math.max(A.gh,B.gh)+8,mx+4.5); if(y-Math.max(A.gh,B.gh)>34) continue; var rc=AC.routeClear([[A.x,y,A.z],[B.x,y,B.z]],{mode:'clearance',r:2.6,hb:2.5,step:2}); if(rc.bad===0) found={A:A,B:B,L:L,y:y}; } } }
    if(!found) return; MR.A=found.A; MR.B=found.B; MR.L=found.L; MR.y=found.y; AC.addSite(MR.A.x,MR.A.z,6); AC.addSite(MR.B.x,MR.B.z,6); MR.root=ACT.root('mono'); var R=MR.root, tx=(MR.B.x-MR.A.x)/MR.L, tz=(MR.B.z-MR.A.z)/MR.L, hd=Math.atan2(tx,tz);
    var beam=bx(R,0xb4b9be,(MR.A.x+MR.B.x)/2,MR.y-0.3,(MR.A.z+MR.B.z)/2,0.9,0.6,MR.L+6); beam.rotation.y=hd; (function(){ /* 윗면 주행로·양옆 급전 레일·이음매 */ var cx=(MR.A.x+MR.B.x)/2, cz=(MR.A.z+MR.B.z)/2, L=MR.L+6, nx=Math.cos(hd), nz=-Math.sin(hd), q; bx(R,0xc9cdd0,cx,MR.y-0.02,cz,0.62,0.06,L).rotation.y=hd; [-1,1].forEach(function(k){ bx(R,0x4a5058,cx+nx*.47*k,MR.y-0.24,cz+nz*.47*k,0.05,0.12,L).rotation.y=hd; bx(R,0x9aa0a6,cx+nx*.36*k,MR.y-0.015,cz+nz*.36*k,0.07,0.05,L).rotation.y=hd; });
      var n=Math.floor(L/8), jm=bx(R,0x6c7278,0,-50,0,0.94,0.64,0.07), I=new T.InstancedMesh(jm.geometry,jm.material,n), o=new T.Object3D(); o.rotation.y=hd; o.scale.copy(jm.scale); for(var i=0;i<n;i++){ var t=-L/2+4+i*8; o.position.set(cx+tx*t,MR.y-0.3,cz+tz*t); o.updateMatrix(); I.setMatrixAt(i,o.matrix); } jm.visible=false; I.frustumCulled=false; R.add(I); })();
    var np=Math.floor(MR.L/24), placed=0; for(var i=0;i<=np;i++){ var s=i*MR.L/np; for(var sh=0;sh<=9;sh+=3){ var done=false; [sh,-sh].forEach(function(o){ if(done) return; var px=MR.A.x+tx*(s+o), pz=MR.A.z+tz*(s+o); if(!(window.__susp||[]).some(function(q){ return Math.abs(px-q.cx)<17&&Math.abs(pz-q.cz)<4.8; })&&AC.groundOK(px,pz,0.7)&&AC.roadDist(px,pz)>2.2&&AC.footDist(px,pz)>1.5){ var g=GHf(px,pz); cy(R,0xb8c0cc,px,(g+MR.y-0.6)/2,pz,0.28,0.4,MR.y-0.6-g,8); COL.circle(px,pz,0.5); done=true; placed++; } }); if(done) break; } }
    MR.pylons=placed; [MR.A,MR.B].forEach(function(s,i){ var y=MR.y; bx(R,0xeef2f8,s.x,y-0.9,s.z,3.2,0.3,5.2); cy(R,0xb8c0cc,s.x+1.3,(s.gh+y)/2,s.z+2.0,0.2,0.2,y-s.gh,6); cy(R,0xb8c0cc,s.x-1.3,(s.gh+y)/2,s.z-2.0,0.2,0.2,y-s.gh,6); COL.circle(s.x+1.3,s.z+2.0,0.35); COL.circle(s.x-1.3,s.z-2.0,0.35); ACT.marker(R,s.x+3.2,s.z,0x4a8ac8,'🚝 모노레일\n'+(i?'B역':'A역'),s.gh); });
    var car=new T.Group(); [0,2.3].forEach(function(z0){ bx(car,0xf2f6fc,0,0.55,z0,1.3,0.9,2.1); bx(car,0x4a8ac8,0,0.2,z0,1.34,0.18,2.14); bx(car,0xcfe8ff,0,0.7,z0,1.34,0.4,1.7); }); bx(car,0xe8453f,0,0.55,-1.0,0.8,0.5,0.1); if(window.BOATMODEL) car=BOATMODEL.mono(); car.position.set(MR.A.x,MR.y+.05,MR.A.z); car.rotation.y=hd; R.add(car); MR.car=car;
    ACT.stop(ACT.defs.monorail,MR.A.x+3.2,MR.A.z-0.6,'🚝 모노레일 타기 (A역 → B역)',0); ACT.stop(ACT.defs.monorail,MR.B.x+3.2,MR.B.z-0.6,'🚝 모노레일 타기 (B역 → A역)',1); },
  start:function(P,M3,D3,arg){ if(!MR.A) return false; MR.from=arg===1?1:0; MR.dir=MR.from?-1:1; MR.s=MR.from?MR.L:0; MR.t=0; MR.ph='up'; MR.seen={}; MR.done=false; MR.fast=1; MR.v=0; var st=MR.from?MR.B:MR.A; MR.S.x=st.x; MR.S.z=st.z; MR.gy=MR.y; /* 역 승강장이 레일 높이라 바로 출발한다(예전에는 칸이 땅에서 레일을 뚫고 솟았다) */ ACT.altUI(false); ACT.audioPrime(); ACT.loop('hum',0.4,0.1); ACT.sfx('bell'); ACT.toast('🚝 출발합니다! 창밖 경치를 구경해요'); return true; },
  step:function(dt,joy,P,M3,D3){ MR.t+=dt; var tx=(MR.B.x-MR.A.x)/MR.L, tz=(MR.B.z-MR.A.z)/MR.L, en=MR.from?MR.A:MR.B, rem=MR.dir>0?MR.L-MR.s:MR.s, y;
    ACT.vx=ACT.vz=0;
    if(MR.ph==='up'){ MR.gy+=4*dt*MR.fast; if(MR.gy>=MR.y){ MR.gy=MR.y; MR.ph='run'; } y=MR.gy; }
    else if(MR.ph==='run'){ var v=clamp(Math.min(1.5+MR.t*1.2,rem*0.7+1.5),1.5,10)*MR.fast; MR.s+=MR.dir*v*dt; y=MR.y; ACT.vx=tx*v*MR.dir; ACT.vz=tz*v*MR.dir; ACT.loop('hum',0.3+v/18,v/10); if(MR.dir>0?MR.s>=MR.L-0.3:MR.s<=0.3){ MR.s=MR.dir>0?MR.L:0; MR.ph='down'; ACT.sfx('bell'); } }
    else { MR.gy-=4*dt*MR.fast; y=MR.y; endMono(); return; }
    var cx=MR.A.x+tx*MR.s, cz=MR.A.z+tz*MR.s, hd=Math.atan2(tx*MR.dir,tz*MR.dir); MR.S.x=cx; MR.S.z=cz; MR.car.position.set(cx,y+0.05,cz); MR.car.rotation.y=hd;
    ACT.seat(P,M3,D3,cx,MR.car.userData.seats?y+.05:y+0.62,cz,hd||1e-4,MR.car.userData.seats||[[0.25,0,0.3],[-0.25,0,0.3],[0,0.05,-0.5]]); ACT.camY(y,P); P.dir=ACT.vx>0.3?-1:(ACT.vx<-0.3?1:P.dir); narrate(MR.S,'m',MR.t,MR.seen,2);
    ACT.hud('🚝 '+(MR.from?'A':'B')+'역 행','남은 거리 '+Math.round(Math.max(0,rem))+'m · 지나온 명소 '+Object.keys(MR.seen).length+'곳',1-Math.max(0,rem)/MR.L); },
  leave:function(){ MR.fast=3; ACT.toast('⏩ 빨리 도착해요'); }, exit:function(){ var q=MR.from?MR.A:MR.B; return [q.x+3.2,q.z-1.8]; },
  cleanup:function(){ if(MR.car&&MR.A){ MR.car.position.set(MR.A.x,MR.y+.05,MR.A.z); MR.car.rotation.y=Math.atan2(MR.B.x-MR.A.x,MR.B.z-MR.A.z); } }
});
function endMono(){ if(MR.done) return; MR.done=true; var q=MR.from?MR.A:MR.B, d=AC.landSpot(q.x+3.2,q.z-1.8,0.8,20), n=Object.keys(MR.seen).length, sv=ACT.save(); sv.mono=sv.mono||{}; var first=!sv.mono['s'+MR.from]; sv.mono['s'+MR.from]=1;
  ACT.finish({title:'모노레일 도착',emoji:'🚝',lines:['🏁 '+(MR.from?'A':'B')+'역에 도착했어요','👀 본 명소 '+n+'곳'+(first?' · 이 방향 첫 탑승!':'')],ok:true,bells:first?35:10});
  setTimeout(function(){ ACT.dismount(d[0],d[1]); },0); }

/* ═══════════════ 🎡 대관람차 — 정상에서 마을을 내려다보기 ═══════════════ */
var FW={site:null,root:null,wheel:null,gons:[],ang:0,riding:false,t:0,turns:0,top:false,done:false,N:8,R:10,H:11.5,rot:0.12,S:{x:0,z:0},seen:{}};
function fwGon(i){ var a=FW.ang+i/FW.N*PI*2; return {x:FW.site.x,y:FW.H+Math.cos(a)*FW.R,z:FW.site.z+Math.sin(a)*FW.R,a:a}; }
/* 모노레일 선로까지 거리(예전에는 선로가 관람차 바퀴 한가운데를 뚫고 지나갔다) */
function monoDist(x,z){ if(!MR.A) return 1e9; var dx=MR.B.x-MR.A.x, dz=MR.B.z-MR.A.z, u=clamp(((x-MR.A.x)*dx+(z-MR.A.z)*dz)/(dx*dx+dz*dz),0,1); return Math.hypot(x-MR.A.x-dx*u,z-MR.A.z-dz*u); }
ACT.define({id:'ferris',emoji:'🎡',name:'대관람차',kind:'track',btn:'⏩ 빨리 내려가기',stamp:['ax_ferris','🎡','정상의 소원','대관람차 정상에서 마을 전망'],
  init:function(G){ var anchors=[[0,80],[-70,30],[80,40],[-40,150],[110,130]], s=null;
    for(var ai=0;ai<anchors.length&&!s;ai++){ s=AC.findLand(anchors[ai][0],anchors[ai][1],{R:6,maxR:140,step:4,minB:[25,16],minRoad:6,pass:function(x,z){ return monoDist(x,z)>19&&AC.top(x,z,13)<8&&AC.groundOK(x,z-FW.R,1)&&AC.groundOK(x,z+FW.R,1); }}); }
    if(!s) return; FW.site=s; AC.addSite(s.x,s.z,14); FW.root=ACT.root('ferris'); var R=FW.root, gh=s.gh;
    [-1.6,1.6].forEach(function(dx){ [[-1,0],[1,0]].forEach(function(q){ }); var l1=cy(R,0xe8edf5,s.x+dx,gh+FW.H/2,s.z-5.5,0.22,0.3,FW.H+1,6); l1.rotation.x=0.38; var l2=cy(R,0xe8edf5,s.x+dx,gh+FW.H/2,s.z+5.5,0.22,0.3,FW.H+1,6); l2.rotation.x=-0.38; });
    cy(R,0xb8c0cc,s.x,gh+FW.H,s.z,0.35,0.35,4.2,8).rotation.z=PI/2; COL.circle(s.x,s.z-5.5,1.0); COL.circle(s.x,s.z+5.5,1.0);
    var W=new T.Group(); W.position.set(s.x,gh+FW.H,s.z); R.add(W); FW.wheel=W; var rimC=M(0xff6a8a); for(var k=0;k<2;k++){ var rt=new T.Mesh(new T.TorusGeometry(FW.R,0.16,6,40),rimC); rt.rotation.y=PI/2; rt.position.x=(k?1:-1)*1.3; W.add(rt); }
    var bulb=new T.MeshBasicMaterial({color:0xffe9a0}), bg=new T.SphereGeometry(0.14,6,5); for(var i=0;i<24;i++){ var a=i/24*PI*2; [-1.3,1.3].forEach(function(xo){ var b=new T.Mesh(bg,bulb); b.position.set(xo,Math.cos(a)*FW.R,Math.sin(a)*FW.R); W.add(b); }); }
    for(var i2=0;i2<FW.N;i2++){ var a2=i2/FW.N*PI*2; var sp0=new T.Mesh(new T.CylinderGeometry(0.05,0.05,FW.R,4),M(0xe8edf5)); sp0.position.set(0,Math.cos(a2)*FW.R/2,Math.sin(a2)*FW.R/2); sp0.rotation.x=a2+PI/2*0; sp0.rotation.x=-a2; sp0.rotation.set(Math.sin(a2)>=0?-a2:-a2,0,0); sp0.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(0,Math.cos(a2),Math.sin(a2))); W.add(sp0);
      var col=[0xc8403a,0xe0a830,0x3a9a68,0x2f72b8][i2%4], g=window.BOATMODEL?BOATMODEL.gondola(null,col):new T.Group(); if(!window.BOATMODEL){ bx(g,col,0,-0.55,0,1.5,0.9,1.5); bx(g,0xcfe8ff,0,-0.55,0,1.54,0.4,1.54); bx(g,col,0,-0.05,0,1.7,0.08,1.7); bx(g,0xeeeeee,0,0.25,0,0.04,0.7,0.04); } FW.root.add(g); FW.gons.push(g); }
    ACT.marker(R,s.x+3.8,s.z-9.0,0xff6a8a,'🎡 대관람차\n탑승구',gh); FW.board={x:s.x+3.8,z:s.z-9.0}; ACT.stop(ACT.defs.ferris,s.x+3.8,s.z-9.6,'🎡 대관람차 타기'); },
  start:function(P,M3,D3){ if(!FW.site) return false; FW.ang=PI*0; FW.riding=true; FW.t=0; FW.turns=0; FW.top=false; FW.done=false; FW.seen={}; FW.fast=1; FW.rot=0.12; FW.S.x=FW.site.x; FW.S.z=FW.site.z; ACT.altUI(false); ACT.audioPrime(); ACT.loop('hum',0.3,0.2); ACT.sfx('bell'); ACT.toast('🎡 천천히 올라가요! 정상에서 마을을 내려다봐요'); return true; },
  step:function(dt,joy,P,M3,D3){ FW.t+=dt; var sp0=FW.rot*(FW.fast||1); FW.ang+=sp0*dt; var tot=PI*2*1.05, prog=FW.ang/tot; var g=fwGon(0), gh=FW.site.gh; ACT.vx=0; ACT.vz=0;
    // 첫 곤돌라(내 칸): 바퀴 각도 0 = 맨 위. 처음엔 바닥(각도 PI)에서 타도록 위상 보정
    var ang=FW.ang+PI, gx=FW.site.x, gy=gh+FW.H+Math.cos(ang)*FW.R, gz=FW.site.z+Math.sin(ang)*FW.R; var fs=FW.gons[0].userData.seats; ACT.seat(P,M3,D3,gx,fs?gy:gy-0.45,gz,fs?1e-4:0,fs||[[0.3,0,0],[-0.3,0,0],[0,0.05,-0.45]]); ACT.camY(gy-0.4,P);
    FW.S.x=gx; FW.S.z=gz; if(!FW.top&&gy>gh+FW.H+FW.R-1.5){ FW.top=true; ACT.sfx('fan'); ACT.toast('🌟 정상이에요! 소원을 빌어요'); ACT.burst(gx,gy+1,gz,24,[1,0.9,0.5],5); } narrate(FW.S,'f',FW.t,FW.seen,2);
    ACT.hud('🎡 대관람차','높이 '+Math.round(gy-gh)+'m · 보이는 명소 '+Object.keys(FW.seen).length+'곳',clamp(prog,0,1)); if(prog>=1&&gy<gh+3.5) endFerris(); },
  leave:function(){ FW.fast=4; ACT.toast('⏩ 빨리 내려가요'); }, exit:function(){ return [FW.board.x,FW.board.z-1.5]; },
  cleanup:function(){ FW.riding=false; FW.fast=1; },
  idle:function(dt){ if(!FW.site||!FW.wheel) return; var P=G3.state().P; if(!FW.riding&&Math.hypot(P.px-FW.site.x,P.pz-FW.site.z)>160) return; if(!FW.riding) FW.ang+=0.06*dt; FW.wheel.rotation.x=FW.ang; var gh=FW.site.gh;
    for(var i=0;i<FW.N;i++){ var a=FW.ang+PI+i/FW.N*PI*2; FW.gons[i].position.set(FW.site.x,gh+FW.H+Math.cos(a)*FW.R,FW.site.z+Math.sin(a)*FW.R); } }
});
function endFerris(){ if(FW.done) return; FW.done=true; var d=AC.landSpot(FW.board.x,FW.board.z-1.5,0.8,20), n=Object.keys(FW.seen).length; ACT.finish({title:'대관람차 한 바퀴',emoji:'🎡',lines:['🌟 정상에서 소원을 빌었어요','👀 본 명소 '+n+'곳'],ok:true,bells:25+Math.min(40,n*8)}); setTimeout(function(){ ACT.dismount(d[0],d[1]); },0); }

/* ═══════════════ 🚢 유람선 관광 — 물길을 따라 명소 스탬프 모으기 ═══════════════ */
var CR={course:null,root:null,model:null,S:{x:0,z:0,h:0,speed:0},s:0,L:0,t:0,seen:{},done:false,fast:1};
function mkShip(root){ if(window.BOATMODEL) return BOATMODEL.ship(root); var g=new T.Group(); bx(g,0xf4f6fa,0,0.4,0,1.5,0.6,4.6); bx(g,0x2a6ac8,0,0.14,0,1.56,0.2,4.64); var bow=new T.Mesh(new T.ConeGeometry(0.75,1.4,4),M(0xf4f6fa)); bow.rotation.x=PI/2; bow.rotation.y=PI/4; bow.position.set(0,0.4,3.0); g.add(bow); bx(g,0xfff3d0,0,1.0,0.2,1.3,0.45,2.6); bx(g,0xcfe8ff,0,1.0,0.2,1.34,0.22,2.4); bx(g,0xe8453f,0,1.45,0.2,1.0,0.1,2.2); cy(g,0xe8453f,0,1.85,-0.7,0.22,0.26,0.7,8); bx(g,0xffd23a,0,1.85,-0.7,0.46,0.08,0.46); g.scale.setScalar(0.85); root.add(g); return g; }
ACT.define({id:'cruise2',emoji:'🚢',name:'유람선 관광',kind:'sea',btn:'⏩ 빨리 돌아가기',stamp:['ax_cruise','🚢','유람선 손님','유람선 관광 항로 한 바퀴'],
  init:function(G){ var c=ST.pickCourse({minClr:5.2,minLen:60,maxLen:300,hint:[30,80]}); if(!c) return; c.path=ST.lapPath(c.path,240); CR.course=c; CR.L=AC.pathLen(c.path); CR.root=ACT.root('cruise'); var s=c.dock; AC.addSite(s.x,s.z,7); ACT.marker(CR.root,s.x,s.z,0x2a6ac8,'🚢 유람선\n관광 항로',s.gh); ST.mkPier(CR.root,s,c.spawn,0); CR.model=mkShip(CR.root); CR.model.position.set(c.spawn[0],ST.WY,c.spawn[1]);
    ACT.stop(ACT.defs.cruise2,s.x+0.1,s.z-0.4,'🚢 유람선 타기 (관광 항로 한 바퀴)'); },
  start:function(P,M3,D3){ var c=CR.course; if(!c) return false; CR.s=0.5; CR.t=0; CR.seen={}; CR.done=false; CR.fast=1; var q=AC.atS(c.path,0.5); CR.S.x=q.x; CR.S.z=q.z; CR.S.h=q.h; ACT.altUI(false); ACT.audioPrime(); ACT.loop('engine',0.2,0.05); ACT.loop('water',0.2,0.2); ACT.sfx('bell'); var h=T2.hour?T2.hour():12; CR.sunset=h>=17&&h<19.5; ACT.toast('🚢 출항! 보이는 명소가 도장처럼 쌓여요'+(CR.sunset?' · 🌇 노을 크루즈 보너스!':'')); return true; },
  step:function(dt,joy,P,M3,D3){ var S=CR.S, c=CR.course; CR.t+=dt; var rem=CR.L-CR.s, v=clamp(Math.min(0.8+CR.t*0.7,rem*0.6+1),0.8,3.8)*CR.fast; CR.s+=v*dt; var q=AC.atS(c.path,CR.s), mdx=q.x-S.x, mdz=q.z-S.z; if(Math.hypot(mdx,mdz)>0.005) S.h=wrap(S.h+wrap(Math.atan2(mdx,mdz)-S.h)*Math.min(1,dt*2.2)); ACT.vx=mdx/Math.max(dt,1e-4); ACT.vz=mdz/Math.max(dt,1e-4); S.x=q.x; S.z=q.z; S.speed=v;
    ST.placeBoat(CR.model,S,CR.t,0); ST.wake(S,v*2.5,null,1.5,4.2); ACT.seat(P,M3,D3,S.x,CR.model.userData.seats?CR.model.position.y:ST.WY+0.95,S.z,S.h||1e-4,CR.model.userData.seats||[[0.25,0,0.2],[-0.25,0,0.2],[0,0.05,-0.5]]); ACT.camY(ST.WY+0.9,P); P.dir=ACT.vx>0.3?-1:(ACT.vx<-0.3?1:P.dir); ACT.loop('engine',0.15+v/14,v/8); ACT.loop('water',v/10,v/6);
    var pre=Object.keys(CR.seen).length; narrate(S,'c',CR.t,CR.seen,1.2); if(Object.keys(CR.seen).length>pre) ACT.burst(S.x,ST.WY+1.5,S.z,8,[1,1,0.7],2.5);
    ACT.hud('🚢 관광 항로','🎫 명소 스탬프 '+Object.keys(CR.seen).length+'곳 · 남은 거리 '+Math.round(rem)+'m',CR.s/CR.L); if(rem<1) endCruise(); },
  leave:function(){ CR.fast=3.5; ACT.toast('⏩ 서둘러 돌아가요'); }, exit:function(){ var d=CR.course.dock; return [d.x,d.z-1.5]; },
  cleanup:function(){ CR.fast=1; if(CR.model&&CR.course){ CR.model.position.set(CR.course.spawn[0],ST.WY,CR.course.spawn[1]); CR.model.rotation.set(0,0,0); } },
  idle:function(){ if(!ACT.riding&&CR.model&&CR.course) CR.model.position.y=ST.WY+Math.sin(performance.now()/700)*0.04; }
});
function endCruise(){ if(CR.done) return; CR.done=true; var n=Object.keys(CR.seen).length, rank=n>=8?'S':n>=5?'A':n>=3?'B':'C', d=ST.arriveDock(CR.course.dock);
  ACT.finish({title:'유람선 관광 완료',emoji:'🚢',rank:rank,score:n,scoreText:'명소 '+n+'곳',lines:['⏱️ '+Math.round(CR.t)+'초 항해',CR.sunset?'🌇 노을 크루즈 보너스 +30%':'🌊 다음엔 노을 무렵(17~19시)에 타 보세요'],ok:n>=2,bells:Math.round((12+n*14)*(CR.sunset?1.3:1)),medal:rank==='S',best:{key:'places',val:n,higher:true}});
  setTimeout(function(){ ACT.dismount(d[0],d[1]); },0); }
ACT.dbg=ACT.dbg||{}; ACT.dbg.track={ZL:ZL,MR:MR,FW:FW,CR:CR};
})();
