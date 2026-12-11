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
  var B=window.BLD_REG||[], have={}, i, nNew=0, nFail=0, nAdj=0, failed=[];
  LY.spurs.forEach(function(s){ have[s.id]=1; });
  for(i=0;i<B.length;i++){ var b=B[i]; if(!b||!b.door||have[b.id]) continue;
    var vx=b.door.x-b.x, vz=b.door.z-b.z, vl=Math.hypot(vx,vz)||1, fx=vx/vl, fz=vz/vl;
    var path=null, tries=[[1.5,90],[1.0,130],[0.6,170]];
    for(var ti=0;ti<tries.length&&!path;ti++) path=LY.planSpur({x:b.door.x,z:b.door.z,fx:fx,fz:fz},{clr:tries[ti][0],maxR:tries[ti][1]});
    if(!path){ nFail++; failed.push(b.id); continue; }
    if(path.length<2){ nAdj++; continue; }
    if(LY.commitSpur(b.id,path)) nNew++; }
  window.__spurs={planned:LY.spurs.length, lateNew:nNew, lateFail:nFail, adjacent:nAdj, failed:failed};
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
