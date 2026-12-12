/* layout_roads.js — 🛤️ 건물 입구 → 도로 작은 길(진입로).
 *  fillmap 뒤·traffic 앞에서 실행. ① 모든 건물(BLD_REG)의 입구에서 가장 가까운 도로(ROADS2)까지 길이 없으면 A*(LAYOUT.planSpur)로 계획
 *  ② fillmap 이 위치 선정 때 확정해 둔 길과 함께 메시(아스팔트+인도+중앙선)를 만들고 ③ window.ROADS2 에 넣어 교통·택시·버스가 쓰게 하고
 *  ④ 걷는 높이(ROAD_LIFT)를 도로처럼 0.17 올린다. */
(function(){
'use strict';
if(!window.G3||!window.COL||!window.LAYOUT) return;
var COL=window.COL, LY=window.LAYOUT, HALF=LY.SPUR_HALF, WALK=1.0;
G3.register('layout_roads',{ build:function(G){
  var T=G.THREE||(window.T2&&T2.T), g=new T.Group(); g.name='layout_roads'; G.scene.add(g); this._g=g;
  var B=window.BLD_REG||[], have={}, i, nBr=0, nNew=0, nFail=0, nAdj=0, failed=[];
  /* ── 문 방향: bld_kit 건물 중 문이 가장 가까운 도로(±45°)를 향하지 않는 것은 90° 단위로 돌린다(그룹·충돌 상자·COL.door·BLD_REG). 25m 규칙보다 입구 방향이 우선 ── */
  var nRot=0, T2r=window.T2, frontCleared=0;
  try{ var byId={}; B.forEach(function(q){ if(q&&q.id) byId[q.id]=q; });
    ((T2r&&T2r.bld&&T2r.bld.defs)||[]).forEach(function(d){ if(!d._g||d.interior||d.exists||d.door||d.preview||d._yaw) return; var rg=byId[d.id]; if(!rg||!rg.door) return;
      var nr=LY.nearRoad(rg.door.x,rg.door.z,70); if(!nr) return; var ox=rg.door.x-rg.x, oz=rg.door.z-rg.z, ol=Math.hypot(ox,oz)||1; ox/=ol; oz/=ol; var vx=nr.q[0]-rg.door.x, vz=nr.q[1]-rg.door.z, vl=Math.hypot(vx,vz)||1;
      if(nr.d<3.5||(vx*ox+vz*oz)/vl>=0.7071) return;
      var f=LY.facing(d.x,d.z); if(f[0]===0&&f[1]===-1) return; var th=Math.atan2(-f[0],-f[1]), sw=!!f[0], hw=d.hw||2, hd=d.hd||2, x=d.x, z=d.z, c=Math.cos(th), s=Math.sin(th);
      d._yaw=th; d._sw=sw; d._g.rotation.y=th; d._g.position.set(x-(x*c+z*s),0,z-(-x*s+z*c)); if(d._dg){ d._dg.rotation.y=th; d._dg.position.copy(d._g.position); }
      if(d._sol) d._sol.dead=true; d._sol=COL.box(x,z,(sw?hd:hw)-.05,(sw?hw:hd)-.05);
      var rx=(d.dox||0)*hw*.55, rz=-hd-.75, dx=x+rx*c+rz*s, dz=z-rx*s+rz*c; if(d._door){ d._door.x=dx; d._door.z=dz; } rg.door={x:dx,z:dz}; rg.hw=sw?hd:hw; rg.hd=sw?hw:hd; rg.yaw=th; nRot++; });
  }catch(e){ console.warn('[layout_roads] rotate',e); }
  window.__rotLate=nRot;
  /* ── 문 앞 4m 치우기: 문 앞 길목의 나무·소품(둥근 고체)은 치운다(건물 벽·울타리는 그대로) ── */
  try{ B.forEach(function(b){ if(!b||!b.door||COL.inWater(b.door.x,b.door.z)) return; var fx=b.door.x-b.x, fz=b.door.z-b.z, fl=Math.hypot(fx,fz); if(fl<0.3){ fx=0; fz=-1; } else { fx/=fl; fz/=fl; }
      for(var t=0.8;t<=4.2;t+=0.8) for(var lat=-0.7;lat<=0.71;lat+=0.7){ var px=b.door.x+fx*t-fz*lat, pz=b.door.z+fz*t+fx*lat; (COL._at?COL._at(px,pz,0.6):[]).forEach(function(s){ if(s.t===0&&!s.dead){ s.dead=true; frontCleared++; } }); } });
  }catch(e){ console.warn('[layout_roads] front',e); }
  window.__frontCleared=frontCleared;
  LY.spurs.forEach(function(s){ have[s.id]=1; });
  for(i=0;i<B.length;i++){ var b=B[i]; if(!b||!b.door||have[b.id]) continue;
    var vx=b.door.x-b.x, vz=b.door.z-b.z, vl=Math.hypot(vx,vz)||1, fx=vx/vl, fz=vz/vl;
    var path=null, tries=[[1.5,90],[1.0,130],[0.6,170]];
    for(var ti=0;ti<tries.length&&!path;ti++) path=LY.planSpur({x:b.door.x,z:b.door.z,fx:fx,fz:fz},{clr:tries[ti][0],maxR:tries[ti][1]});
    if(!path){   // 물에 막힌 육지(수상 가옥·부두): 가장 가까운 도로까지 짧은 다리 길을 놓는다
      var nr=LY.nearRoad(b.door.x,b.door.z,60); if(nr&&nr.d<62){ var ex=nr.q[0], ez=nr.q[1], dd=Math.hypot(ex-b.door.x,ez-b.door.z)||1, pts2=[], kk, nn=Math.max(2,Math.ceil(dd/3));
        for(kk=0;kk<=nn;kk++) pts2.push([b.door.x+(ex-b.door.x)*kk/nn,b.door.z+(ez-b.door.z)*kk/nn]);
        COL.bridge((b.door.x+ex)/2,(b.door.z+ez)/2,Math.abs(ex-b.door.x)/2+3.2,Math.abs(ez-b.door.z)/2+3.2); path=pts2; nBr=(window.__spurBridge=(window.__spurBridge||0)+1); } }
    if(!path){ nFail++; failed.push(b.id); continue; }
    if(path.length<2){ nAdj++; continue; }
    if(LY.commitSpur(b.id,path)) nNew++; }
  /* ── 막다른 끝 잇기: 다른 도로 중심선에서 3~18m 떨어져 끝난 도로는 그 도로 중심선까지 짧게 이어 준다(교통 링크가 닿게) ── */
  var nSnap=0;
  try{ var RS=window.ROADS2||[], SH={}, SC=12; RS.forEach(function(r,ri){ if(!r.pts) return; r.pts.forEach(function(p){ var k=Math.floor(p[0]/SC)+','+Math.floor(p[1]/SC); (SH[k]||(SH[k]=[])).push([p[0],p[1],ri]); }); });
    RS.forEach(function(r,ri){ if(r.spur||!r.pts||r.pts.length<2) return; [0,1].forEach(function(e){ var P=r.pts, q=e?P[P.length-1]:P[0]; if(q[1]<14||q[1]>1040) return; var best=null, bd=1e9, cx=Math.floor(q[0]/SC), cz=Math.floor(q[1]/SC), a, b, l, o;
        for(a=-2;a<=2;a++) for(b=-2;b<=2;b++){ l=SH[(cx+a)+','+(cz+b)]; if(!l) continue; for(o=0;o<l.length;o++){ if(l[o][2]===ri) continue; var d=Math.hypot(q[0]-l[o][0],q[1]-l[o][1]); if(d<bd){ bd=d; best=l[o]; } } }
        if(!best||bd<3.2||bd>18) return; for(var s=1;s<=5;s++){ var x=q[0]+(best[0]-q[0])*s/5, z=q[1]+(best[1]-q[1])*s/5; if(COL.inWater(x,z)) return; }
        if(e) P.push([best[0],best[1]]); else P.unshift([best[0],best[1]]); nSnap++; }); });
  }catch(e){ console.warn('[layout_roads] snap',e); }
  window.__snapEnds=nSnap;
  /* ── 연결 보정: 도로망이 가장 큰 덩어리와 끊긴 육지 덩어리를 짧은 길(A*)로 이어 준다 ── */
  var nConn=0, connTry=0;
  try{
    var R0=(window.ROADS2||[]).filter(function(r){ return !r.spur&&r.pts&&r.pts.length; }), items=[], part=[];
    R0.forEach(function(r,ri){ items.push({pts:r.pts,w:r.w/2}); });
    LY.spurs.forEach(function(s){ var P=s.pts, k=0, acc=0; while(k<P.length-1&&acc<6){ acc+=Math.hypot(P[k+1][0]-P[k][0],P[k+1][1]-P[k][1]); k++; } if(P.length-k>=2) items.push({pts:P.slice(k),w:s.w/2}); });
    var par=items.map(function(_,i){ return i; }); function fd(a){ while(par[a]!==a){ par[a]=par[par[a]]; a=par[a]; } return a; }
    var HS=12, H={}; items.forEach(function(it,ii){ var P=it.pts; for(var i=0;i<P.length;i++){ var a=P[i], b=P[Math.min(P.length-1,i+1)], m=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2)); for(var s=0;s<m;s++){ var x=a[0]+(b[0]-a[0])*s/m, z=a[1]+(b[1]-a[1])*s/m, k=Math.floor(x/HS)+','+Math.floor(z/HS); (H[k]||(H[k]=[])).push([x,z,ii,it.w]); } } });
    Object.keys(H).forEach(function(k){ var c=k.split(',').map(Number); H[k].forEach(function(q){ for(var i=-1;i<=1;i++) for(var j=-1;j<=1;j++){ var l=H[(c[0]+i)+','+(c[1]+j)]; if(!l) continue; for(var o=0;o<l.length;o++){ var u=l[o]; if(u[2]!==q[2]&&Math.hypot(q[0]-u[0],q[1]-u[1])<2.6&&!COL.inWater((q[0]+u[0])/2,(q[1]+u[1])/2)){ var a=fd(q[2]), b=fd(u[2]); if(a!==b) par[a]=b; } } } }); });
    var len={}; items.forEach(function(it,ii){ var L2=0; for(var k=1;k<it.pts.length;k++) L2+=Math.hypot(it.pts[k][0]-it.pts[k-1][0],it.pts[k][1]-it.pts[k-1][1]); var c=fd(ii); len[c]=(len[c]||0)+L2; });
    var cs=Object.keys(len).sort(function(a,b){ return len[b]-len[a]; }), main=+cs[0];
    var mh={}; Object.keys(H).forEach(function(k){ var l=H[k].filter(function(q){ return fd(q[2])===main; }).map(function(q){ return [q[0],q[1],q[3]]; }); if(l.length) mh[k.split(',').map(function(v){ return +v; }).map(function(v,i){ return i?v:v; }).join(',')]=l; });
    // nearRoad 는 RC=10 격자를 쓴다: 메인 덩어리 점을 같은 격자로 다시 해시
    var RCc=10, mh2={}; Object.keys(mh).forEach(function(k){ mh[k].forEach(function(q){ var kk=Math.floor(q[0]/RCc)+','+Math.floor(q[1]/RCc); (mh2[kk]||(mh2[kk]=[])).push(q); }); });
    cs.slice(1).forEach(function(cid){ cid=+cid; if(len[cid]<25) return;
      var pts=[]; Object.keys(H).forEach(function(k){ H[k].forEach(function(q){ if(fd(q[2])===cid) pts.push(q); }); });
      var cand=[]; for(var i=0;i<pts.length;i+=4){ var q=pts[i], best=null, bd=1e9; for(var dx=-9;dx<=9;dx++) for(var dz=-9;dz<=9;dz++){ var l=mh2[(Math.floor(q[0]/RCc)+dx)+','+(Math.floor(q[1]/RCc)+dz)]; if(!l) continue; for(var o=0;o<l.length;o++){ var d=Math.hypot(q[0]-l[o][0],q[1]-l[o][1]); if(d<bd){ bd=d; best=l[o]; } } } if(best&&bd>5&&bd<170) cand.push([bd,q,best]); }
      cand.sort(function(a,b){ return a[0]-b[0]; });
      for(var ci=0;ci<cand.length&&ci<14;ci++){ connTry++; var q=cand[ci][1], tx=cand[ci][2][0]-q[0], tz=cand[ci][2][1]-q[1], tl=Math.hypot(tx,tz)||1;
        var path=LY.planSpur({x:q[0],z:q[1],fx:tx/tl,fz:tz/tl},{clr:1.5,maxR:230,hash:mh2,noAdj:true});
        if(path&&path.length>=2){ var P=LY.commitSpur('conn_'+cid+'_'+ci,path); if(P){ nConn++; break; } } }
    });
  }catch(e){ console.warn('[layout_roads] connect',e); }
  window.__spurs={planned:LY.spurs.length, lateNew:nNew, lateFail:nFail, adjacent:nAdj, failed:failed,conn:nConn,connTry:connTry};
  /* ── 메시 ── */
  var gy=window.GH_NOLIFT||window.GH||function(){ return 0; };
  function mat(c,po){ var m=G.mat(c,{roughness:0.95}); m.polygonOffset=true; m.polygonOffsetFactor=po; m.polygonOffsetUnits=po; m.side=T.DoubleSide; return m; }
  var MT={asp:mat(0x585b63,-16), walk:mat(0xcfc9bb,-17), yel:mat(0xf4d03a,-18)}, ACC={asp:{p:[],i:[]},walk:{p:[],i:[]},yel:{p:[],i:[]}};
  function strip(a,P,off,hw,y){ var base=a.p.length/3; for(var k=0;k<P.length;k++){ var p0=P[Math.max(0,k-1)], p1=P[Math.min(P.length-1,k+1)], dx=p1[0]-p0[0], dz=p1[1]-p0[1], l=Math.hypot(dx,dz)||1, nx=-dz/l, nz=dx/l, cx=P[k][0]+nx*off, cz=P[k][1]+nz*off, x1=cx+nx*hw, z1=cz+nz*hw, x2=cx-nx*hw, z2=cz-nz*hw; a.p.push(x1,gy(x1,z1)+y+0.105,z1, x2,gy(x2,z2)+y+0.105,z2); }
    for(var k2=0;k2<P.length-1;k2++){ var q=base+k2*2; a.i.push(q,q+1,q+2, q+1,q+3,q+2); } }
  LY.spurs.forEach(function(s){ var P=s.pts; if(P.length<2) return; strip(ACC.asp,P,0,HALF,0.045); strip(ACC.walk,P,HALF+WALK/2,WALK/2,0.07); strip(ACC.walk,P,-(HALF+WALK/2),WALK/2,0.07); strip(ACC.yel,P,0,0.06,0.06); });
  Object.keys(ACC).forEach(function(k){ var a=ACC[k]; if(!a.i.length) return; var geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(a.p,3)); geo.setIndex(a.i); geo.computeVertexNormals(); var me=new T.Mesh(geo,MT[k]); me.name='lr_'+k; g.add(me); });
  /* ── 교통망에 등록(차·택시·버스가 입구 앞까지) ── */
  var R2=window.ROADS2=window.ROADS2||[];
  /* 도로 양 끝이 물에 걸친 점은 교통용 경로에서만 잘라 낸다(메시는 그대로) */
  R2.forEach(function(r){ var P=r.pts; while(P.length>4&&COL.inWater(P[0][0],P[0][1])) P.shift(); while(P.length>4&&COL.inWater(P[P.length-1][0],P[P.length-1][1])) P.pop(); }); LY.spurs.forEach(function(s){ if(s.reg) return; s.reg=1; var P=s.pts, k=0, acc=0;   // 차는 문 앞 4.5m 까지는 들어가지 않게(문 앞 소품·벽 보호) 그 앞에서 되돌아 나온다
    while(k<P.length-1&&acc<4.5){ acc+=Math.hypot(P[k+1][0]-P[k][0],P[k+1][1]-P[k][1]); k++; }
    var Q=P.slice(k); if(Q.length>=3) R2.push({w:HALF*2,nl:1,med:0.14,lw:2.9,pts:Q,spur:true,bid:s.id}); });
  /* ── 걷는 높이 보정(도로와 같은 0.17) ── */
  try{ var LH={}, LC=8, LIFT=0.17, old=window.ROAD_LIFT;
    LY.spurs.forEach(function(s){ s.pts.forEach(function(p){ var key=Math.floor(p[0]/LC)+','+Math.floor(p[1]/LC); (LH[key]||(LH[key]=[])).push(p); }); });
    window.ROAD_LIFT=function(x,z){ var a=old?old(x,z):0; if(a>=LIFT) return a; var cx=Math.floor(x/LC), cz=Math.floor(z/LC), best=0, hw=HALF+WALK; for(var u=-2;u<=2;u++) for(var v=-2;v<=2;v++){ var l=LH[(cx+u)+','+(cz+v)]; if(!l) continue; for(var k=0;k<l.length;k++){ var d=Math.hypot(x-l[k][0],z-l[k][1]), t=(hw+0.5-d)/0.9; if(t>best) best=t; if(best>=1) return LIFT; } } var b=best>0?LIFT*best*best*(3-2*best):0; return b>a?b:a; };
  }catch(e){ console.warn('[layout_roads] lift',e); }
}, update:function(dt,G){ if(this._g) this._g.visible=G.state().MODE==='hub'; } });
})();
