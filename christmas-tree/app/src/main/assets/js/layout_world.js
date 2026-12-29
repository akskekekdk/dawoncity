/* layout_world.js — 동쪽 신시가지 땅·물띠·다리·하천·공원/구릉·나무와 월드 경계(TOWN.maxX). layout.js(규칙)와 layout_net.js(도로망 설계)를 쓴다.
 *  · 6개 물띠: 지면 끊김 + 파란 면 + 충돌 물. N–S 대로 4줄이 건너는 24곳에는 COL.bridge + 상판·난간(병합 메시 1개).
 *  · 하천: layout_net 의 곡선을 따라 물·석축·둑·산책로 리본(교차 틈 제외), 충돌은 COL.carve, KNOWN_WATER 확장.
 *  · 공원·구릉: 공원 칸은 짙은 녹색 바닥(병합 메시 1개) + GH 에 완만한 언덕을 더하고 나무(InstancedMesh 2개)를 심는다. */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.COL||!window.LAYOUT) return;
var COL=window.COL, T2=window.T2, L=window.LAYOUT, A=L.annex, BANDS=A.bands, NET=L.net;
function boxAdd(B,cx,cy,cz,sx,sy,sz){ var b=B.p.length/3, x0=cx-sx/2,x1=cx+sx/2,y0=cy-sy/2,y1=cy+sy/2,z0=cz-sz/2,z1=cz+sz/2;
  [[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]].forEach(function(p){ B.p.push(p[0],p[1],p[2]); });
  [[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]].forEach(function(f){ B.i.push(b+f[0],b+f[1],b+f[2], b+f[0],b+f[2],b+f[3]); }); }
function mk(T,B,mat,name,g){ if(!B.i.length) return null; var geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(B.p,3)); geo.setIndex(B.i); geo.computeVertexNormals(); var m=new T.Mesh(geo,mat); m.name=name; m.frustumCulled=false; g.add(m); return m; }

G3.register('layout',{ build:function(G){
  var T=T2.T, root=new T.Group(); root.name='layout_annex'; G.scene.add(root); this._r=root;
  var tw=G.state().TOWN; tw.maxX=Math.max(tw.maxX,A.xMax+12);
  var GR=0x8acb6a, x0=300, x1=A.xMax+12, i, k;
  var g0=window.GH, hillOn=NET&&NET.parks&&NET.parks.length;
  if(hillOn&&g0&&!g0.__hill){ var gh=function(x,z){ return g0(x,z)+(x>300?NET.hillH(x,z):0); }; gh.__hill=1; window.GH=gh; window.__hillH=function(x,z){ return x>300?NET.hillH(x,z):0; }; }
  var gy=window.GH||function(){ return 0; };
  /* 땅·물띠 */
  var land=[], zc=-15; BANDS.forEach(function(b){ land.push([zc,b[0]]); zc=b[1]; }); land.push([zc,1066]);
  land.forEach(function(b){ var m=new T.Mesh(new T.PlaneGeometry(x1-x0,b[1]-b[0],Math.ceil((x1-x0)/11),Math.ceil((b[1]-b[0])/11)) /* 칸이 40m 이면 둥근 지평선 셰이더에서 가운데가 처져 아래 물·바닥이 비쳤다 */,G.mat(GR,{roughness:1})); m.rotation.x=-Math.PI/2; m.position.set((x0+x1)/2,0.13,(b[0]+b[1])/2); m.material.polygonOffset=true; m.material.polygonOffsetFactor=-1; m.material.polygonOffsetUnits=-1; root.add(m); });
  BANDS.forEach(function(b){ var m=new T.Mesh(new T.PlaneGeometry(x1-x0,b[1]-b[0],Math.ceil((x1-x0)/14),Math.ceil((b[1]-b[0])/14)),G.mat(0x4a8ac8,{roughness:.2})); m.rotation.x=-Math.PI/2; m.position.set((x0+x1)/2,0.06,(b[0]+b[1])/2); root.add(m); });
  /* 강둑: 물띠 안에서만 굽이치고 폭이 변한다(띠 밖의 건물·길은 그대로). x=300 에서는 서쪽 강(waterround.js)의 폭과 맞춰 이어진다 */
  var WEST=[[459,471],[605,621],[743,761],[801,837],[901,917],[961,971]];
  function shore(q,x){ var b=BANDS[q], M=(b[1]-b[0])*.36, u=.5+.31*Math.sin(x/43+q*1.9)+.19*Math.sin(x/19+q*3.1), lo=b[0]+1+M*u+.35*Math.sin(x/6.7+q), hi=b[1]-1-M*(1-u)+.35*Math.sin(x/7.9+q*2), t=Math.max(0,Math.min(1,(x-301)/45)); t=t*t*(3-2*t); if(!q&&NET&&NET.river){ /* 하천이 흘러드는 어귀는 둑을 터 준다: 풀띠가 강과 물길 사이를 막고 있었다 */ var rP=NET.river.P, rn=rP.length-1, rd=Math.max(0,Math.min(1,1-(Math.abs(x-rP[rn][0])-NET.river.hw[rn]-.6)/9)); lo+=(b[0]+.06-lo)*rd*rd*(3-2*rd); } return [WEST[q][0]+(lo-WEST[q][0])*t,WEST[q][1]+(hi-WEST[q][1])*t]; }
  A.shore=shore;
  COL.water(function(x,z){ if(x<300) return false; for(var q=0;q<BANDS.length;q++) if(z>BANDS[q][0]&&z<BANDS[q][1]){ var e=shore(q,x); return z>e[0]&&z<e[1]; } return false; });
  (function(){ var LB={p:[],i:[]}, SB={p:[],i:[]}, dxs=3; /* 물(0.06) 위에 얹는 둑: 풀밭 → 물가 흙 띠. 다리 상판(0.11)보다는 낮게 */
    BANDS.forEach(function(b,q){ for(var sd=0;sd<2;sd++){ var o=LB.p.length/3, o2=SB.p.length/3, n2=0; for(var x=x0;x<=x1+.01;x+=dxs){ var e=shore(q,Math.max(301,x))[sd], g=sd?1:-1, far=b[sd]+g*.05, rp=Math.max(0,Math.min(1,(x-301)/24)), wd=(.55+.25*Math.sin(x/5.3+q*2+sd))*rp /* 서쪽 강둑에는 흙 띠가 없어 0 에서 서서히 넓어진다 */, mid=e+g*wd; LB.p.push(x,.104,far, x,.102,(far+mid)/2, x,.098,mid); SB.p.push(x,.098,mid, x,.035,e-g*.35*rp); n2++; }
      for(var j=0;j<n2-1;j++){ for(var c=0;c<2;c++){ var a=o+j*3+c, d=a+3; if(!sd) LB.i.push(a,a+1,d,d,a+1,d+1); else LB.i.push(a,d,a+1,d,d+1,a+1); } var a2=o2+j*2, d2=a2+2; if(!sd) SB.i.push(a2,a2+1,d2,d2,a2+1,d2+1); else SB.i.push(a2,d2,a2+1,d2,d2+1,a2+1); } } });
    mk(T,LB,G.mat(GR,{roughness:1}),'annex_bank',root); mk(T,SB,G.mat(0xb09a72,{roughness:1}),'annex_bank',root); })();
  /* 다리(대로 4줄 × 물띠 6개): 건널 수 있는 사각 + 상판 + 난간 */
  var DK={p:[],i:[]};
  NET.bridges.forEach(function(b){ COL.bridge(b.x,b.z,b.hw,b.hd); boxAdd(DK,b.x,-0.06,b.z,2*b.hw-6,0.34,2*(b.hd-3)); /* 윗면 0.11: 물(0.06)보다 높고 노면보다 낮게 — 예전 높이에서는 판 테두리가 아스팔트 위로 가는 선처럼 비쳤다 */ }); /* 난간은 실제 도로 가장자리를 따라 roadsmooth ④가 세운다(여기서 곧은 벽을 세우면 땅 위 인도까지 가로지른다) */
  mk(T,DK,G.mat(0xb4b0a6,{roughness:1}),'annex_deck',root);
  /* 하천 */
  var RV=NET.river, P=RV.P, n=P.length, TN=[];
  for(i=0;i<n;i++){ var a=P[Math.max(0,i-1)], c=P[Math.min(n-1,i+1)], dx=c[0]-a[0], dz=c[1]-a[1], l=Math.hypot(dx,dz)||1; TN.push([dx/l,dz/l]); }
  function ribbon(o0,o1,y,col,po,name,skipGap){ var B={p:[],i:[]}, side, ii, w, base, q;
    for(side=-1;side<=1;side+=2){ base=B.p.length/3; for(ii=0;ii<n;ii++){ var nx=-TN[ii][1], nz=TN[ii][0]; w=RV.hw[ii]; var a0=o0===null?-w:side*(w+o0), a1=o0===null?w:side*(w+o1), xa=P[ii][0]+nx*a0, za=P[ii][1]+nz*a0, xb=P[ii][0]+nx*a1, zb=P[ii][1]+nz*a1; B.p.push(xa,y,za,xb,y,zb); }
      for(ii=0;ii<n-1;ii++){ if(skipGap&&NET.inGap((P[ii][0]+P[ii+1][0])/2,(P[ii][1]+P[ii+1][1])/2,0)) continue; q=base+ii*2; B.i.push(q,q+1,q+2,q+1,q+3,q+2); } if(o0===null) break; }
    var mat=G.mat(col,{roughness:o0===null?0.25:1}); mat.polygonOffset=true; mat.polygonOffsetFactor=po; mat.polygonOffsetUnits=po; mat.side=T.DoubleSide; return mk(T,B,mat,name,root); }
  ribbon(null,null,0.135,0x5aa4de,-14,'annex_river',false);
  ribbon(0,0.8,0.15,0xa8a49a,-17,'annex_river_edge',true); ribbon(0.8,3.4,0.145,0x7fbf62,-16,'annex_river_bank',true); ribbon(3.4,5.7,0.15,0xd2cdbf,-17,'annex_river_walk',true);
  var pond=new T.Mesh(new T.CircleGeometry(12,28),G.mat(0x5aa4de,{roughness:0.25})); pond.rotation.x=-Math.PI/2; pond.position.set(P[0][0],0.135,P[0][1]-4); pond.material.polygonOffset=true; pond.material.polygonOffsetFactor=-14; pond.material.polygonOffsetUnits=-14; root.add(pond);
  COL.carve(NET.riverWater);
  var prevKW=window.KNOWN_WATER; window.KNOWN_WATER=function(x,z,m){ if(prevKW&&prevKW(x,z,m)) return true; if(x<500||x>830||z<20||z>480) return false; m=m||0; if(NET.riverWater(x,z)) return true; return m>0&&NET.riverClear(x,z)<m&&!NET.inGap(x,z,0); };
  /* 공원 바닥(구릉 위에 얹힘) */
  var PK={p:[],i:[]}; NET.parks.forEach(function(pk){ var st=5, c=pk.c; if(!c) return; var xa=Math.floor((c.xm-c.w/2)/st)*st, xb=c.xm+c.w/2, za=c.zm-c.h/2-30, zb=c.zm+c.h/2+30, xx, zz;
    for(xx=xa;xx<xb;xx+=st) for(zz=za;zz<zb;zz+=st){ if(!pk.ins(xx+st/2,zz+st/2)) continue; var b0=PK.p.length/3; [[xx,zz],[xx+st,zz],[xx+st,zz+st],[xx,zz+st]].forEach(function(p){ PK.p.push(p[0],gy(p[0],p[1])+0.02,p[1]); }); PK.i.push(b0,b0+2,b0+1,b0,b0+3,b0+2); } });
  var pm=G.mat(0x5fa857,{roughness:1}); pm.polygonOffset=true; pm.polygonOffsetFactor=-13; pm.polygonOffsetUnits=-13; pm.side=T.DoubleSide; mk(T,PK,pm,'annex_park',root);
  /* 나무: 공원(촘촘) + 하천 양안(드문드문). 도로·건물 자리는 피한다 */
  var pts=[], rr=function(a){ return T2.hash(a); };
  NET.parks.forEach(function(pk,pi){ var c=pk.c; if(!c) return; var want=Math.round(c.w*c.h*0.012), got=0, t=0; while(got<want&&t++<want*12){ var tx=c.xm+(rr(pi*911+t*3.1)-0.5)*c.w, tz=c.zm+(rr(pi*577+t*5.7)-0.5)*c.h; if(!pk.ins(tx,tz)) continue; pts.push([tx,tz,0.9+rr(t*7+pi)*0.9]); got++; } });
  for(i=0;i<n;i+=5){ for(var sd=-1;sd<=1;sd+=2){ var off=RV.hw[i]+8.5+rr(i*3+sd)*5, tx=P[i][0]-TN[i][1]*off*sd, tz=P[i][1]+TN[i][0]*off*sd; if(NET.roadClear(tx,tz,10)<5||NET.inGap(tx,tz,6)||!NET.land(tx,tz,4)) continue; pts.push([tx,tz,0.8+rr(i*7+sd)*0.7]); } }
  var tm=new T.InstancedMesh(new T.ConeGeometry(1,3.2,6),new T.MeshStandardMaterial({color:0x3f9a46,roughness:.9}),pts.length), tk=new T.InstancedMesh(new T.CylinderGeometry(.16,.2,1.2,5),new T.MeshStandardMaterial({color:0x7a5230,roughness:1}),pts.length), m4=new T.Matrix4(), v=new T.Vector3(), q=new T.Quaternion(), sc=new T.Vector3();
  pts.forEach(function(p,j){ var s=p[2], gh2=gy(p[0],p[1]); sc.set(s,s,s); v.set(p[0],gh2+1.2*s+1.2,p[1]); m4.compose(v,q,sc); tm.setMatrixAt(j,m4); v.set(p[0],gh2+.6*s,p[1]); m4.compose(v,q,sc); tk.setMatrixAt(j,m4); COL.circle(p[0],p[1],.35*s); });
  tm.frustumCulled=false; tk.frustumCulled=false; root.add(tm); root.add(tk);
  window.__annex={x0:x0,x1:x1,lots:0,trees:pts.length,bridges:NET.bridges.length,crossings:NET.crossings.length,roads:NET.roads.length,parks:NET.parks.length};
}, update:function(dt,G){ if(this._r) this._r.visible=G.state().MODE==='hub'; } });
})();
