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
  /* ── 차도를 침범한 건물(다리·연결로가 나중에 생긴 자리): 차도에서 0.9m 이상 떨어진 가장 가까운 빈 땅으로 민다 ── */
  try{ offRoad(); }catch(e){ console.warn('[layout_roads] offroad',e); }
  function offRoad(){ var ST=window.OFFROAD={n:0,moved:[],fail:[]}, H={}, C=16; if(!LY.lateRotate||!LY._dbg) return;
    (window.ROADS2||[]).forEach(function(r){ if(r.spur||!r.pts) return; for(var i=1;i<r.pts.length;i++){ var a=r.pts[i-1], b=r.pts[i], K=Math.floor((a[0]+b[0])/2/C)+','+Math.floor((a[1]+b[1])/2/C); (H[K]=H[K]||[]).push([a[0],a[1],b[0],b[1],r.w/2]); } });
    function edge(x,z){ var cx=Math.floor(x/C), cz=Math.floor(z/C), m=1e9; for(var i=-1;i<=1;i++) for(var j=-1;j<=1;j++) (H[(cx+i)+','+(cz+j)]||[]).forEach(function(q){ var dx=q[2]-q[0], dz=q[3]-q[1], l=dx*dx+dz*dz||1, t=Math.max(0,Math.min(1,((x-q[0])*dx+(z-q[1])*dz)/l)), d=Math.hypot(x-q[0]-dx*t,z-q[1]-dz*t)-q[4]; if(d<m) m=d; }); return m; }
    function gap(x,z,hw,hd){ var m=1e9; for(var u=-1;u<=1;u+=.5) for(var v=-1;v<=1;v+=.5) m=Math.min(m,edge(x+u*hw,z+v*hd)); return m; }
    var regs=B.filter(function(b){ return b&&isFinite(b.hw)&&isFinite(b.x); }), rid={}; regs.forEach(function(b){ rid[b.id]=b; });
    ((window.T2&&T2.bld&&T2.bld.defs)||[]).slice().forEach(function(d){ var rg=rid[d.id]; if(!d._g||!rg||!rg.door||d.interior||d.exists||d.door||d.preview) return; if(gap(rg.x,rg.z,rg.hw,rg.hd)>.15) return; ST.n++;
      var th0=d._yaw||0, best=null, near=regs.filter(function(b){ return b!==rg&&Math.hypot(b.x-rg.x,b.z-rg.z)<34; }); if(d._sol) d._sol.dead=true;
      for(var r=1;r<=12&&!best;r+=.5) for(var an=0;an<16;an++) [th0,0,Math.PI/2,-Math.PI/2,Math.PI].forEach(function(th,ti){ if(best&&best.s<=ti*2) return; var G=LY._dbg.geomOf(d,th,Math.cos(an*Math.PI/8)*r,Math.sin(an*Math.PI/8)*r); if(gap(G.x,G.z,G.ehw,G.ehd)<.9||edge(G.dx,G.dz)<.3) return;
        if(near.some(function(b){ return Math.abs(b.x-G.x)<b.hw+G.ehw+2.2&&Math.abs(b.z-G.z)<b.hd+G.ehd+2.2; })) return; var ok=!COL.inWater(G.dx,G.dz); for(var u=-1;u<=1&&ok;u+=.5) for(var v=-1;v<=1&&ok;v+=.5){ var x=G.x+u*(G.ehw+.3), z=G.z+v*(G.ehd+.3); if(COL.inWater(x,z)) ok=false; else { var q=COL.resolve(x,z,.25); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>.06) ok=false; } }
        if(!ok||!LY._dbg.frontClear(G.dx,G.dz,G.fx,G.fz)) return; var al=LY.doorAlign(G.dx,G.dz,G.fx,G.fz); if(al<.55) return; best={s:ti*2,th:th,dx:G.x-d.x,dz:G.z-d.z}; });
      if(!best){ if(d._sol) d._sol.dead=false; ST.fail.push(d.id); return; }
      var x0=d.x, z0=d.z; LY.lateRotate(d.id,best.th,{dx:best.dx,dz:best.dz}); if(!d._yaw) d._yaw=1e-9; ST.moved.push([d.id,Math.round(x0),Math.round(z0),+best.dx.toFixed(1),+best.dz.toFixed(1),+best.th.toFixed(1)]); }); }
  /* ── 문 앞 4m 치우기: 문 앞 길목의 나무·소품(둥근 고체)은 치운다(건물 벽·울타리는 그대로) ── */
  try{ B.forEach(function(b){ if(!b||!b.door||COL.inWater(b.door.x,b.door.z)) return; var fx=b.door.x-b.x, fz=b.door.z-b.z, fl=Math.hypot(fx,fz); if(fl<0.3){ fx=0; fz=-1; } else { fx/=fl; fz/=fl; }
      for(var t=0.8;t<=4.2;t+=0.8) for(var lat=-0.7;lat<=0.71;lat+=0.7){ var px=b.door.x+fx*t-fz*lat, pz=b.door.z+fz*t+fx*lat; (COL._at?COL._at(px,pz,0.6):[]).forEach(function(s){ if(s.t===0&&!s.dead){ s.dead=true; frontCleared++; } }); } });
  }catch(e){ console.warn('[layout_roads] front',e); }
  window.__frontCleared=frontCleared;
  /* 건물이 옮겨졌거나 문이 돌아가 진입로 시작점이 문과 어긋난 경우: 가까우면 문 점을 앞에 잇고, 멀면(낡은 계획) 버리고 다시 계획 */
  var bById={}; B.forEach(function(q){ if(q&&q.id) bById[q.id]=q; }); var nStale=0, nFix=0;
  LY.spurs=LY.spurs.filter(function(s){ var b=bById[s.id]; if(!b||!b.door||!s.pts||!s.pts.length) return true; var d=Math.hypot(s.pts[0][0]-b.door.x,s.pts[0][1]-b.door.z); if(d<=2.0) return true;
    if(d<=14&&s.pts.length>=2){ s.pts.unshift([b.door.x,b.door.z]); nFix++; return true; } nStale++; return false; });
  window.__spurStale={stale:nStale,fix:nFix};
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
    if(path.length<2){ nAdj++; LY.spurs.push({id:b.id,pts:[[b.door.x,b.door.z]],w:4.8,reg:1,adj:1}); continue; }
    if(LY.commitSpur(b.id,path)) nNew++; }
  /* ── 막다른 끝 잇기: 다른 도로 중심선에서 3~18m 떨어져 끝난 도로는 그 도로 중심선까지 짧게 이어 준다(교통 링크가 닿게) ── */
  var nSnap=0;
  try{ var RS=window.ROADS2||[], SH={}, SC=12; RS.forEach(function(r,ri){ if(!r.pts) return; r.pts.forEach(function(p){ var k=Math.floor(p[0]/SC)+','+Math.floor(p[1]/SC); (SH[k]||(SH[k]=[])).push([p[0],p[1],ri]); }); });
    RS.forEach(function(r,ri){ if(r.spur||!r.pts||r.pts.length<2) return; [0,1].forEach(function(e){ var P=r.pts, q=e?P[P.length-1]:P[0]; if(q[1]<14||q[1]>1040) return; var best=null, bd=1e9, cx=Math.floor(q[0]/SC), cz=Math.floor(q[1]/SC), a, b, l, o;
        for(a=-2;a<=2;a++) for(b=-2;b<=2;b++){ l=SH[(cx+a)+','+(cz+b)]; if(!l) continue; for(o=0;o<l.length;o++){ if(l[o][2]===ri) continue; var d=Math.hypot(q[0]-l[o][0],q[1]-l[o][1]); if(d<bd){ bd=d; best=l[o]; } } }
        if(!best||bd<3.2||bd>18) return; for(var s=1;s<=5;s++){ var x=q[0]+(best[0]-q[0])*s/5, z=q[1]+(best[1]-q[1])*s/5; if(COL.inWater(x,z)) return; }
        /* 옆·뒤에 있는 점을 붙이면 갈고리처럼 꺾여 톱니와 떠 있는 차선이 생긴다 → 진행 방향 앞쪽만 */ { var q9=P[e?Math.max(0,P.length-4):Math.min(P.length-1,3)], ux=q[0]-q9[0], uz=q[1]-q9[1]; if((ux*(best[0]-q[0])+uz*(best[1]-q[1]))<.6*(Math.hypot(ux,uz)||1)*(Math.hypot(best[0]-q[0],best[1]-q[1])||1)){ window.__snapSkip=(window.__snapSkip||0)+1; return; } }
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
  /* ── 진입로 정리: ① 남의 건물 벽에 붙어 지나면 바깥으로 비켜 가고 ② 이웃 진입로와 나란히 겹치면 그 길로 합류하고 끝난다 ── */
  try{ spurTidy(); }catch(e){ console.warn('[layout_roads] tidy',e); }
  /* 진입로 차선 한쪽만 벽에 살짝 걸리면 교통 경로가 그 자리에서 잘리고 옆에 새 연결로가 겹쳐 깔린다(이중 도로) → 길 자체를 조금 비켜 놓는다 */
  try{ spurDodge(); }catch(e){ console.warn('[layout_roads] dodge',e); }
  function spurDodge(){ var SD=window.SPURDODGE={n:0,ok:0,bad:[]}; function hit(P,i,m,r){ var a=P[i-1], b=P[i+1], l=Math.hypot(b[0]-a[0],b[1]-a[1])||1, x=P[i][0]-(b[1]-a[1])/l*m, z=P[i][1]+(b[0]-a[0])/l*m; if(COL.inWater(x,z)) return 9; if((COL._at?COL._at(x,z,r):[]).every(function(o){ return o.dead||(o.t===0&&o.r<=1); })) return 0; var q=COL.resolve(x,z,r); return Math.hypot(q[0]-x,q[1]-z); }
    LY.spurs.forEach(function(s){ var P=s.pts; if(!P||P.length<8||s.adj||s.hidden) return; var n=P.length, i, L=1.59, R=.85, D=new Float32Array(n), any=false, big=false, d=0;
      for(i=1;i<n-1;i++){ d+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); if(d<5) continue; var a=hit(P,i,L,R), b=hit(P,i,-L,R); if(!a&&!b) continue; if(a&&b||Math.max(a,b)>1.6){ big=true; break; } D[i]=a?-(a+.25):(b+.25); any=true; }
      if(!any||big) return; SD.n++; var E=new Float32Array(n), S=new Float32Array(n+1); for(i=1;i<n;i++) S[i]=S[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);
      var D0=D, okv=false; [[9,0],[13,0],[9,.4],[13,.5],[17,.3],[6,.2]].forEach(function(TR){ if(okv) return; D=D0.map(function(v){ return v?v+Math.sign(v)*TR[1]:0; }); E=new Float32Array(n);
      for(i=0;i<n;i++) for(var j=0;j<n;j++) if(D[j]){ var t=Math.abs(S[i]-S[j])/TR[0], w=t<1?(1-t*t)*(1-t*t):0, e=D[j]*w; if(Math.abs(e)>Math.abs(E[i])) E[i]=e; }
      var Q=P.map(function(p,k){ if(k===0||k===n-1) return p.slice(); var f=Math.min(1,S[k]/5,(S[n-1]-S[k])/5), a=P[k-1], b=P[k+1], l=Math.hypot(b[0]-a[0],b[1]-a[1])||1; return [p[0]-(b[1]-a[1])/l*E[k]*f,p[1]+(b[0]-a[0])/l*E[k]*f]; });
      for(i=1,d=0;i<n-1;i++){ d+=Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]); if(d>=5&&(hit(Q,i,L,.8)>.06||hit(Q,i,-L,.8)>.06)) return; } s.pts=Q; SD.ok++; okv=true; }); if(!okv) SD.bad.push(s.id); }); }
  function spurTidy(){ var SM=window.SPURTIDY={push:0,pushBad:0,merge:0,mergeBad:0}, NEED=HALF+1, L=LY.spurs.filter(function(s){ return s.pts&&s.pts.length>2&&!s.adj&&!HIDE0(s); });
    function HIDE0(s){ return !!s.hidden; }
    function solid(x,z,r){ if(COL.inWater(x,z)) return true; var q=COL.resolve(x,z,r); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>.06; }
    function plen(P){ var l=0; for(var i=1;i<P.length;i++) l+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); return l; }
    var BH={}; B.forEach(function(b){ if(!b||!isFinite(b.hw)||!isFinite(b.hd)) return; var k=Math.floor(b.x/20)+','+Math.floor(b.z/20); (BH[k]=BH[k]||[]).push(b); });
    function wall(x,z,own){ var cx=Math.floor(x/20), cz=Math.floor(z/20), best=null, bd=NEED; for(var i=-1;i<=1;i++) for(var j=-1;j<=1;j++) (BH[(cx+i)+','+(cz+j)]||[]).forEach(function(b){ if(b.id===own) return; var ex=x-b.x, ez=z-b.z, px=Math.max(-b.hw,Math.min(b.hw,ex)), pz=Math.max(-b.hd,Math.min(b.hd,ez)), d=Math.hypot(ex-px,ez-pz); if(d<bd){ bd=d; var nx=ex-px, nz=ez-pz, l=Math.hypot(nx,nz); if(l<.05){ nx=ex; nz=ez; l=Math.hypot(nx,nz)||1; } best=[d,nx/l,nz/l]; } }); return best; }
    L.forEach(function(s){ var P=s.pts, n=P.length, hit=false, i, it; for(i=2;i<n-2;i++) if(wall(P[i][0],P[i][1],s.id)){ hit=true; break; } if(!hit) return;
      var Q=P.map(function(q){ return q.slice(); });
      for(it=0;it<40;it++){ for(i=2;i<n-2;i++){ var w=wall(Q[i][0],Q[i][1],s.id); if(w){ var m=(NEED-w[0])*.5; Q[i][0]+=w[1]*m; Q[i][1]+=w[2]*m; } }
        if(it<36) for(i=2;i<n-2;i++){ if(Math.hypot(Q[i][0]-P[i][0],Q[i][1]-P[i][1])<.02&&Math.hypot(Q[i-1][0]-P[i-1][0],Q[i-1][1]-P[i-1][1])<.02&&Math.hypot(Q[i+1][0]-P[i+1][0],Q[i+1][1]-P[i+1][1])<.02) continue; Q[i][0]=Q[i][0]*.6+(Q[i-1][0]+Q[i+1][0])*.2; Q[i][1]=Q[i][1]*.6+(Q[i-1][1]+Q[i+1][1])*.2; } }
      for(i=2;i<n-2;i++) if(solid(Q[i][0],Q[i][1],1.2)&&!solid(P[i][0],P[i][1],1.2)){ SM.pushBad++; return; }
      s.pts=Q; SM.push++; });
    /* 짧은 길이 먼저 자리를 잡고 긴 길이 거기에 합류한다(서로 물고 물리지 않게 이미 정한 길에만 붙인다) */
    var GH6={}, C=6; function put(s){ var P=s.pts, acc=0; for(var i=1;i<P.length;i++){ var a=P[i-1], b=P[i], l=Math.hypot(b[0]-a[0],b[1]-a[1])||1e-6, m=Math.max(1,Math.round(l)); for(var k=0;k<m;k++){ var f=k/m, x=a[0]+(b[0]-a[0])*f, z=a[1]+(b[1]-a[1])*f; if(acc+l*f<3) continue; var K=Math.floor(x/C)+','+Math.floor(z/C); (GH6[K]=GH6[K]||[]).push([x,z,(b[0]-a[0])/l,(b[1]-a[1])/l,s]); } acc+=l; } }
    function side(x,z,tx,tz){ var cx=Math.floor(x/C), cz=Math.floor(z/C), best=null, bd=4.8; for(var i=-1;i<=1;i++) for(var j=-1;j<=1;j++) (GH6[(cx+i)+','+(cz+j)]||[]).forEach(function(q){ var d=Math.hypot(q[0]-x,q[1]-z); if(d<bd&&Math.abs(q[2]*tx+q[3]*tz)>.75){ bd=d; best=q; } }); return best; }
    L.map(function(s){ return [plen(s.pts),s]; }).sort(function(a,b){ return a[0]-b[0]; }).forEach(function(e){ var s=e[1], P=s.pts, i, D=[], acc=0;
      if(e[0]>14&&!s.reg){ for(i=1;i<P.length;i++){ var a=P[i-1], b=P[i], l=Math.hypot(b[0]-a[0],b[1]-a[1])||1e-6, m=Math.max(1,Math.round(l)); for(var k=0;k<m;k++) D.push([a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m,(b[0]-a[0])/l,(b[1]-a[1])/l,i-1]); }
        var i0=-1, run=0; for(i=5;i<D.length;i++){ if(side(D[i][0],D[i][1],D[i][2],D[i][3])){ if(i0<0) i0=i; run++; if(run>=7) break; } else { i0=-1; run=0; } }
        if(run>=7){ /* 합류 지점: 나란해지기 5m 전부터 9m 앞의 이웃 길 중심으로 굽어 든다 */
          var s0=Math.max(4,i0-5), t=null, i1; for(i1=Math.min(D.length-1,i0+5);i1>i0&&!t;i1--) t=side(D[i1][0],D[i1][1],D[i1][2],D[i1][3]);
          if(t){ var A=D[s0], R=P.slice(0,A[4]+1), sg=(t[2]*A[2]+t[3]*A[3])<0?-1:1, dd=Math.hypot(t[0]-A[0],t[1]-A[1]), M=Math.max(3,Math.round(dd/2)), ok=dd>4;
            while(R.length>1&&Math.hypot(R[R.length-1][0]-A[0],R[R.length-1][1]-A[1])<1) R.pop();
            for(k=0;k<=M;k++){ var u=k/M, u2=u*u, u3=u2*u, x=(2*u3-3*u2+1)*A[0]+(u3-2*u2+u)*dd*A[2]+(3*u2-2*u3)*t[0]+(u3-u2)*dd*t[2]*sg, z=(2*u3-3*u2+1)*A[1]+(u3-2*u2+u)*dd*A[3]+(3*u2-2*u3)*t[1]+(u3-u2)*dd*t[3]*sg; if(k<M&&solid(x,z,1)) ok=false; R.push([x,z]); }
            if(ok&&R.length>3){ s.pts=R; s.into=t[4].id; SM.merge++; } else SM.mergeBad++; } } }
      put(s); });
  }
  /* ── 메시 ── */
  var gy=window.GH_NOLIFT||window.GH||function(){ return 0; };
  function mat(c,po){ var m=G.mat(c,{roughness:0.95}); m.polygonOffset=true; m.polygonOffsetFactor=po; m.polygonOffsetUnits=po; m.side=T.DoubleSide; return m; }
  var MT={asp:mat(0x585b63,-16), walk:mat(0xcfc9bb,-17), yel:mat(0xf4d03a,-18), curb:mat(0xa8a49a,-17)};
  function strip(a,P,off,hw,y,tap){ var base=a.p.length/3, M=hw>=2.4?Math.ceil(hw*2/2.4):1, k, m; P=window.ROADCURVE(P); if(tap===3&&P.length<8) return; for(k=0;k<P.length;k++){ var nx=P[k][2], nz=P[k][3], cx=P[k][0]+nx*off, cz=P[k][1]+nz*off;
      var tf=tap&&window.STRIPTAPER?window.STRIPTAPER(k,P.length,tap):1, ti=off<0?hw:-hw;
      for(m=0;m<=M;m++){ var t=ti+(hw-2*hw*m/M-ti)*tf, x1=cx+nx*t, z1=cz+nz*t; a.p.push(x1,gy(x1,z1)+y+0.105,z1); } }
    var R=M+1; for(k=0;k<P.length-1;k++) for(m=0;m<M;m++){ var q=base+k*R+m; a.i.push(q,q+1,q+R, q+1,q+R+1,q+R); } }
  /* 진입로 인도·중앙선은 큰 도로의 아스팔트·인도 위로 올라타지 않게 그 구간만 끊는다(접합부에서 경계선이 튀거나 겹치지 않게). 아스팔트는 끝까지 간다. */
  var RDH=null, RDC=10; function roadsHash(){ if(RDH) return RDH; RDH={}; (window.ROADS2||[]).forEach(function(r){ if(r.spur||!r.pts) return; for(var i=0;i<r.pts.length;i++){ var q=r.pts[i], k=Math.floor(q[0]/RDC)+','+Math.floor(q[1]/RDC); (RDH[k]||(RDH[k]=[])).push([q[0],q[1],r.w/2]); } }); return RDH; }
  function edgeDist(x,z){ var h=roadsHash(), cx=Math.floor(x/RDC), cz=Math.floor(z/RDC), best=1e9; for(var i=-1;i<=1;i++) for(var j=-1;j<=1;j++){ var l=h[(cx+i)+','+(cz+j)]; if(!l) continue; for(var k=0;k<l.length;k++){ var d=Math.hypot(x-l[k][0],z-l[k][1])-l[k][2]; if(d<best) best=d; } } return best; }
  var RS=window.__rs=window.__rs||{}; RS.spurFloatBefore=0; RS.spurFloatAfter=0; RS.spurSamples=0;
  var LYHALF=HALF, HIDDEN={}, RNG={}, GEOS={}; function mkMesh(list,nm){ var ACC={asp:{p:[],i:[]},walk:{p:[],i:[]},yel:{p:[],i:[]},curb:{p:[],i:[]}};
  list.forEach(function(s){ var P=s.pts, HALF=s.half||LYHALF; if(P.length<2||HIDDEN[s.id]) return; var RL=0; for(var rl=1;rl<P.length;rl++) RL+=Math.hypot(P[rl][0]-P[rl-1][0],P[rl][1]-P[rl-1][1]); var st0={asp:ACC.asp.p.length/3,walk:ACC.walk.p.length/3,yel:ACC.yel.p.length/3,curb:ACC.curb.p.length/3}; if(s.id) RNG[s.id]={nm:nm,r:st0}; strip(ACC.asp,P,0,HALF,0.045);
    var ok=P.map(function(q){ var d=edgeDist(q[0],q[1]); RS.spurSamples++; if(d<-0.05) RS.spurFloatBefore++; return d>1.8; }), i0=-1, i;
    for(i=0;i<=P.length;i++){ if(i<P.length&&ok[i]){ if(i0<0) i0=i; } else if(i0>=0){ var i1=i-1; if(i1>i0){ var Q=P.slice(i0,i1+1); strip(ACC.walk,Q,HALF+WALK/2,WALK/2,0.07,3); strip(ACC.walk,Q,-(HALF+WALK/2),WALK/2,0.07,3); var CQ=window.ROADCURVE(P,i0,i1); window.CURBSTRIP(ACC.curb.p,ACC.curb.i,CQ,HALF,gy); window.CURBSTRIP(ACC.curb.p,ACC.curb.i,CQ,-HALF,gy); if(RL>=70) strip(ACC.yel,Q,0,0.06,0.06); /* 가게 앞 짧은 진입로에는 실제처럼 중앙선을 긋지 않는다 */ Q.forEach(function(q){ if(edgeDist(q[0],q[1])<-0.05) RS.spurFloatAfter++; }); } i0=-1; } }
    if(s.id){ var rg=RNG[s.id]; rg.e={asp:ACC.asp.p.length/3,walk:ACC.walk.p.length/3,yel:ACC.yel.p.length/3,curb:ACC.curb.p.length/3}; } });
  Object.keys(ACC).forEach(function(k){ var a=ACC[k]; if(!a.i.length) return; var geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(a.p,3)); geo.setIndex(a.i); geo.computeVertexNormals(); var me=new T.Mesh(geo,MT[k]); me.name=(nm||'lr_')+k; g.add(me); GEOS[(nm||'lr_')+k]=geo; }); }
  /* 고아 조각의 메시를 접어 없앤다(꼭짓점 범위를 한 점으로) */
  function hideSpur(id){ HIDDEN[id]=1; var rg=RNG[id]; if(!rg||!rg.e) return; ['asp','walk','yel','curb'].forEach(function(k){ var geo=GEOS[rg.nm+k]; if(!geo) return; var pa=geo.attributes.position, v0=rg.r[k], v1=rg.e[k]; if(v1<=v0) return; for(var v=v0;v<v1;v++) pa.setXYZ(v,pa.getX(v0),pa.getY(v0)-3,pa.getZ(v0)); pa.needsUpdate=true; if(geo.computeBoundingSphere) geo.boundingSphere=null; }); }
  window.__lyHide=hideSpur;
  mkMesh(LY.spurs,'lr_');
  /* ── 교통망에 등록(차·택시·버스가 입구 앞까지) ── */
  var R2=window.ROADS2=window.ROADS2||[];
  /* 도로 양 끝이 물에 걸친 점은 교통용 경로에서만 잘라 낸다(메시는 그대로) */
  R2.forEach(function(r){ var P=r.pts; while(P.length>4&&COL.inWater(P[0][0],P[0][1])) P.shift(); while(P.length>4&&COL.inWater(P[P.length-1][0],P[P.length-1][1])) P.pop(); }); LY.spurs.forEach(function(s){ if(s.reg) return; s.reg=1; var P=s.pts, k=0, acc=0;   // 차는 문 앞 4.5m 까지는 들어가지 않게(문 앞 소품·벽 보호) 그 앞에서 되돌아 나온다
    while(k<P.length-1&&acc<4.5){ acc+=Math.hypot(P[k+1][0]-P[k][0],P[k+1][1]-P[k][1]); k++; }
    var Q=P.slice(k); if(Q.length>=3) R2.push({w:HALF*2,nl:1,med:0.14,lw:2.9,pts:Q,spur:true,bid:s.id}); });
  /* ── 교통 연결 보정 ──
   *  traffic.js 의 sanitizeRoutes(차선 ±lane·반경 0.8 이 고체·물에 닿으면 그 자리에서 끊음)를 미리 흉내 내 '조각'을 구하고,
   *  ① 주 성분과 떨어진 조각은 가까운 주 도로에 ② 문 앞이 아닌데 막다른 끝(링크 없는 끝)은 가까운 다른 도로에
   *  A* 길을 완만하게 다듬은 곡선으로 잇는다(급꺾임 없음: 2m 점열을 반복 평활 후 곡률·고체 여유 재검증). 월드 밖(x<-296 등)은 쓰지 않는다. */
  var cnN=0;
  try{ netFix(false); }catch(e){ console.warn('[layout_roads] netfix',e); }
  /* 문 위치가 고체(타워 둔덕 등) 안/바로 옆이면 바깥으로 살짝 밀어 낸다 */
  this._doorFix=function(){ var moved=[]; var CD=(COL.doors?COL.doors():[]);
    (window.BLD_REG||[]).forEach(function(b){ var d=b.door; if(!d) return; var bad=function(x,z){ var q=COL.resolve(x,z,0.45); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.05; }; if(!bad(d.x,d.z)) return;
      var ux=d.x-b.x, uz=d.z-b.z, l=Math.hypot(ux,uz)||1; ux/=l; uz/=l; var dirs=[[ux,uz],[0,-1],[0,1],[1,0],[-1,0]];
      for(var k=0;k<dirs.length;k++) for(var t=0.2;t<=2.6;t+=0.2){ var x=d.x+dirs[k][0]*t, z=d.z+dirs[k][1]*t; if(!bad(x,z)&&!COL.inWater(x,z)){ var ox=d.x, oz=d.z; d.x=x; d.z=z; CD.forEach(function(c){ if(c.id===b.id&&Math.hypot(c.x-ox,c.z-oz)<0.5){ c.x=x; c.z=z; } }); moved.push(b.id+' '+t.toFixed(1)); return; } } });
    var hv={}; LY.spurs.forEach(function(q){ hv[q.id]=1; }); var added=[]; (window.BLD_REG||[]).forEach(function(b){ if(!b||!b.door||hv[b.id]) return; LY.spurs.push({id:b.id,pts:[[b.door.x,b.door.z]],w:4.8,reg:1,adj:1,late:1}); added.push(b.id); }); window.__lateAdj=added;
    window.__doorFix=moved; };

  /* ── 마지막 연결: 실제 교통 경로(TRAFFIC.routes) 기준으로 ① 주 성분과 떨어진 조각 ② 링크 없는 막다른 끝을 가까운 다른 도로에 곡선으로 잇는다.
   *  길이 3m 간격 점·끝점 일치(traffic.js 의 링크 규칙 3.2m)에 맞춰 만들고, 작은 둥근 고체(r≤1)는 치우며 다른 고체·물이면 포기한다. */
  this._finalLink=function(){ var st={comps0:0,dead0:0,made:0,fail:[],dead1:0}; window.__finalLink=st;
    try{ var TR=window.TRAFFIC; if(!TR||!TR.routes) return; var routes=TR.routes, RT=routes.filter(function(r){ return r.pts&&r.pts.length>=2&&r.cum; });
      var HC=6, H={}, par=[], fd=function(a){ while(par[a]!==a){ par[a]=par[par[a]]; a=par[a]; } return a; };
      var samp=function(r){ var out=[], s=0, L=r.L||r.cum[r.cum.length-1]; for(s=0;s<=L+1e-6;s+=3) out.push(posAt(r,s)); return out; };
      var posAt=function(r,s){ var c=r.cum, P=r.pts, i=1; while(i<c.length-1&&c[i]<s) i++; var f=(s-c[i-1])/Math.max(1e-6,c[i]-c[i-1]); f=Math.max(0,Math.min(1,f)); return [P[i-1][0]+(P[i][0]-P[i-1][0])*f,P[i-1][1]+(P[i][1]-P[i-1][1])*f]; };
      var build=function(){ H={}; par=RT.map(function(_,i){ return i; }); RT.forEach(function(r,i){ r._s=samp(r); r._s.forEach(function(q){ var k=Math.floor(q[0]/HC)+','+Math.floor(q[1]/HC); (H[k]=H[k]||[]).push([q[0],q[1],i]); }); });
        RT.forEach(function(r,i){ r._s.forEach(function(q){ var cx=Math.floor(q[0]/HC), cz=Math.floor(q[1]/HC); for(var a=-1;a<=1;a++) for(var b=-1;b<=1;b++){ var l=H[(cx+a)+','+(cz+b)]; if(l) for(var m=0;m<l.length;m++){ var u=l[m]; if(u[2]!==i&&Math.hypot(q[0]-u[0],q[1]-u[1])<3.2){ var A=fd(i), B=fd(u[2]); if(A!==B) par[A]=B; } } } }); }); };
      var linked=function(q,i){ var cx=Math.floor(q[0]/HC), cz=Math.floor(q[1]/HC); for(var a=-1;a<=1;a++) for(var b=-1;b<=1;b++){ var l=H[(cx+a)+','+(cz+b)]; if(l) for(var m=0;m<l.length;m++){ var u=l[m]; if(u[2]!==i&&Math.hypot(q[0]-u[0],q[1]-u[1])<2.0) return true; } } return false; };
      var DH={}; (window.BLD_REG||[]).forEach(function(b){ if(!b.door) return; var k=Math.floor(b.door.x/10)+','+Math.floor(b.door.z/10); (DH[k]=DH[k]||[]).push(b.door); });
      var nearDoor=function(q,r){ var cx=Math.floor(q[0]/10), cz=Math.floor(q[1]/10); for(var a=-1;a<=1;a++) for(var b=-1;b<=1;b++){ var l=DH[(cx+a)+','+(cz+b)]; if(l) for(var m=0;m<l.length;m++) if(Math.hypot(q[0]-l[m].x,q[1]-l[m].z)<r) return true; } return false; };
      var edge=function(q){ return q[1]<14||q[1]>1040||q[0]<-278||q[0]>1388||(q[1]<150&&Math.abs(q[0])<110); };
      var ahead=function(r,e){ var P=r.pts, n=P.length, q=e?P[n-1]:P[0], q2=e?P[Math.max(0,n-3)]:P[Math.min(n-1,2)], hx=q[0]-q2[0], hz=q[1]-q2[1], l=Math.hypot(hx,hz)||1; return [hx/l,hz/l]; };
      var shore=function(q,t){ for(var d=1.5;d<=9;d+=1.5) if(COL.inWater(q[0]+t[0]*d,q[1]+t[1]*d)) return true; return false; };
      var blocked=function(x,z){ if(COL.inWater(x,z)) return 'W'; var q=COL.resolve(x,z,0.8); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)<=0.06) return false;
        var l=COL._at?COL._at(x,z,1.9):[], hard=false, ks=[]; l.forEach(function(o){ if(o.dead) return; if(o.t===0&&o.r<=1.0){ ks.push(o); } else hard=true; }); if(ks.length&&!hard){ ks.forEach(function(o){ o.dead=true; }); var q2=COL.resolve(x,z,0.8); if(Math.abs(q2[0]-x)+Math.abs(q2[1]-z)<=0.06) return false; } return 'S'; };
      var cnt=0, newMesh=[];
      var tryLink=function(r,e,mainOnly,qq,tt){ var P=r.pts, n=P.length, q=qq||(e?P[n-1]:P[0]), t=tt||ahead(r,e), cands=[], cx=Math.floor(q[0]/HC), cz=Math.floor(q[1]/HC), self=RT.indexOf(r), sf=fd(self), mainRoot=fd(window.__mainRt);
        for(var a=-16;a<=16;a++) for(var b=-16;b<=16;b++){ var l=H[(cx+a)+','+(cz+b)]; if(!l) continue; for(var m=0;m<l.length;m++){ var u=l[m]; if(u[2]===self) continue; if(mainOnly&&fd(u[2])!==mainRoot) continue; if(!mainOnly&&fd(u[2])===sf&&Math.hypot(q[0]-u[0],q[1]-u[1])<40) continue; var dd=Math.hypot(q[0]-u[0],q[1]-u[1]); if(dd<3.5||dd>110) continue; var cs=((u[0]-q[0])*t[0]+(u[1]-q[1])*t[1])/dd; if(cs<0.15) continue; cands.push([dd*(2-cs),u,dd]); } }
        cands.sort(function(x,y){ return x[0]-y[0]; }); var tried=0;
        for(var ci=0;ci<cands.length&&tried<14;ci++){ var c=cands[ci], u=c[1], d=c[2]; tried++; var tr=RT[u[2]], ss=tr._s, ix=0, bd=1e9; for(var k=0;k<ss.length;k++){ var dk=Math.hypot(ss[k][0]-u[0],ss[k][1]-u[1]); if(dk<bd){ bd=dk; ix=k; } } var a1=ss[Math.max(0,ix-1)], a2=ss[Math.min(ss.length-1,ix+1)], tx=a2[0]-a1[0], tz=a2[1]-a1[1], tl=Math.hypot(tx,tz)||1; tx/=tl; tz/=tl; var vx=(u[0]-q[0])/d, vz=(u[1]-q[1])/d; if(tx*vx+tz*vz<0){ tx=-tx; tz=-tz; }
          /* 도착 접선은 접근 방향과 너무 어긋나지 않게 섞는다 */ var ex=tx*0.5+vx*0.5, ez=tz*0.5+vz*0.5, el=Math.hypot(ex,ez)||1; ex/=el; ez/=el;
          var pts=[], N=Math.max(8,Math.ceil(d/1.5)); for(var j=0;j<=N;j++){ var s2=j/N, h00=2*s2*s2*s2-3*s2*s2+1, h10=s2*s2*s2-2*s2*s2+s2, h01=-2*s2*s2*s2+3*s2*s2, h11=s2*s2*s2-s2*s2, m0=d*1.0, x=h00*q[0]+h10*t[0]*m0+h01*u[0]+h11*ex*m0, z=h00*q[1]+h10*t[1]*m0+h01*u[1]+h11*ez*m0; pts.push([x,z]); }
          var Lp=0, cum=[0]; for(var j2=1;j2<pts.length;j2++){ Lp+=Math.hypot(pts[j2][0]-pts[j2-1][0],pts[j2][1]-pts[j2-1][1]); cum.push(Lp); } if(Lp>d*1.6+8) continue;
          var D=[], nn=Math.max(2,Math.round(Lp/3.03)), j3, tot=nn*3.03, last=pts[pts.length-1], pl=pts[pts.length-2]; var lx=last[0]-pl[0], lz=last[1]-pl[1], ll=Math.hypot(lx,lz)||1; lx/=ll; lz/=ll;
          for(j3=0;j3<=nn;j3++){ var sd=j3*3.03, p3; if(sd<=Lp){ var k2=1; while(k2<cum.length-1&&cum[k2]<sd) k2++; var f2=(sd-cum[k2-1])/Math.max(1e-6,cum[k2]-cum[k2-1]); p3=[pts[k2-1][0]+(pts[k2][0]-pts[k2-1][0])*f2,pts[k2-1][1]+(pts[k2][1]-pts[k2-1][1])*f2]; } else p3=[last[0]+lx*(sd-Lp),last[1]+lz*(sd-Lp)]; D.push(p3); }
          /* 진행각 제한(급커브 거부) */ var ok=true; for(var j4=2;j4<D.length;j4++){ var a0=Math.atan2(D[j4-1][1]-D[j4-2][1],D[j4-1][0]-D[j4-2][0]), a3=Math.atan2(D[j4][1]-D[j4-1][1],D[j4][0]-D[j4-1][0]), da=Math.abs(a3-a0); if(da>Math.PI) da=2*Math.PI-da; if(da>0.7){ ok=false; break; } } if(!ok) continue;
          var good=true, dead=[]; for(var s4=0;s4<=tot&&good;s4+=0.8){ var k5=Math.min(D.length-2,Math.floor(s4/3.03)), f5=(s4-k5*3.03)/3.03, px=D[k5][0]+(D[k5+1][0]-D[k5][0])*f5, pz=D[k5][1]+(D[k5+1][1]-D[k5][1])*f5, dx5=D[k5+1][0]-D[k5][0], dz5=D[k5+1][1]-D[k5][1], dl5=Math.hypot(dx5,dz5)||1; for(var sg=-1;sg<=1&&good;sg+=2){ var bx=px-dz5/dl5*sg, bz=pz+dx5/dl5*sg; if(s4<2.5&&COL.inWater(bx,bz)===false&&false) continue; if(blocked(bx,bz)) good=false; } } if(!good) continue;
          var wa=r.w||4.8, hw2=Math.round(Math.max(2.4,Math.min(3.8,Math.min(wa||99,tr.w||99)*0.35))*10)/10; if(wa>90||(tr.w||99)>90) hw2=2.4;
          var id='cl_'+(cnt++), R={w:hw2*2,nl:0,med:0,lw:2.9,pts:D,spur:true,bid:id,cn:true,half:hw2}; R2.push(R); newMesh.push({pts:D,half:hw2,id:id}); LY.spurs.push({id:id,pts:D,w:hw2*2,reg:1,cn:1,half:hw2});
          var cm=[0], LL=0; for(var z9=1;z9<D.length;z9++){ LL+=Math.hypot(D[z9][0]-D[z9-1][0],D[z9][1]-D[z9-1][1]); cm.push(LL); }
          var nr={pts:D,cum:cm,L:LL,types:['car','car','car','bike','kick'],w:R.w,nl:0,med:0,grid:true}; routes.push(nr); RT.push(nr); nr._s=samp(nr); par.push(RT.length-1); nr._s.forEach(function(q9){ var k9=Math.floor(q9[0]/HC)+','+Math.floor(q9[1]/HC); (H[k9]=H[k9]||[]).push([q9[0],q9[1],RT.length-1]); });
          var A=fd(RT.length-1), Bp=fd(self), Cp=fd(u[2]); par[A]=Bp; if(Cp!==Bp) par[Cp]=Bp;
          (window.WORLD_RESERVE=window.WORLD_RESERVE||[]).push([D[1][0],D[1][1],hw2+1.1]); if(window.__lyLiftAdd) window.__lyLiftAdd(D); st.made++; return true; }
        return false; };
      build(); var sizes={}; RT.forEach(function(r,i){ var f=fd(i); sizes[f]=(sizes[f]||0)+r.L; }); var main=-1, mb=0; Object.keys(sizes).forEach(function(k){ if(sizes[k]>mb){ mb=sizes[k]; main=+k; } }); window.__mainRt=main;
      /* ① 주 성분과 떨어진 조각 */
      var comps={}; RT.forEach(function(r,i){ var f=fd(i); if(f!==fd(main)) (comps[f]=comps[f]||[]).push(i); }); st.comps0=Object.keys(comps).length;
      Object.keys(comps).forEach(function(f){ if(fd(+f)===fd(main)) return; var ids=comps[f].filter(function(ii){ var q0=RT[ii].pts[0]; return !(q0[1]<150&&Math.abs(q0[0])<110)&&q0[1]>14&&q0[1]<1040; }); if(!ids.length) return; var ids0=ids; ids=ids0.slice(), done=false; for(var ii=0;ii<ids.length&&!done;ii++){ var r=RT[ids[ii]]; [0,1].forEach(function(e){ if(!done&&fd(ids[ii])!==fd(main)) done=tryLink(r,e,true); }); } if(!done) st.fail.push(['c',Math.round(RT[ids[0]].pts[0][0]),Math.round(RT[ids[0]].pts[0][1])]); });
      /* ①' traffic.sanitizeRoutes 흉내: 작은 둥근 고체는 치우고, 못 치우는 곳에서 잘릴 끝점(≥14m 구간 경계)을 모은다 */
      var cutEnds=[]; RT.slice().forEach(function(rt,ri){ if(rt.alley||!rt.types||!rt.pts||rt.pts.length<2||!rt.cum) return; var car=rt.types.indexOf('car')>=0, lane=rt.nl?(rt.med+(rt.nl-0.5)*2.9):(car?1.0:0.8), L=rt.L||rt.cum[rt.cum.length-1], runs=[], run=null, s2;
        for(s2=0;s2<=L+0.01;s2+=0.8){ var c=posAt(rt,Math.min(s2,L)), c2=posAt(rt,Math.min(L,s2+0.8)), c1=posAt(rt,Math.max(0,s2-0.8)), tx=c2[0]-c1[0], tz=c2[1]-c1[1], tl=Math.hypot(tx,tz)||1, ok=true; for(var d=-1;d<=1&&ok;d+=2){ if(blocked(c[0]-tz/tl*d*lane,c[1]+tx/tl*d*lane)) ok=false; }
          if(ok){ if(!run) run=[s2,s2]; else run[1]=s2; } else { if(run) runs.push(run); run=null; } } if(run) runs.push(run);
        if(runs.length===1&&runs[0][0]<=0.01&&runs[0][1]>=L-0.8) return;
        runs=runs.filter(function(r){ return r[1]-r[0]>=14; }); runs.forEach(function(r){ [0,1].forEach(function(e){ var sv=e?r[1]:r[0]; if((e&&sv>=L-0.9)||(!e&&sv<=0.9)) return; var q=posAt(rt,sv), qb=posAt(rt,e?Math.max(0,sv-3):Math.min(L,sv+3)), hx=q[0]-qb[0], hz=q[1]-qb[1], hl=Math.hypot(hx,hz)||1; cutEnds.push([q,[hx/hl,hz/hl],rt]); }); }); });
      st.cut0=cutEnds.length;
      cutEnds.forEach(function(c){ if(edge(c[0])||nearDoor(c[0],9)||shore(c[0],c[1])) return; if(!tryLink(c[2],0,false,c[0],c[1])) st.fail.push(['x',Math.round(c[0][0]),Math.round(c[0][1])]); });
      /* ② 막다른 끝 */
      var deadEnds=[]; RT.forEach(function(r,i){ if(r.grid&&r.pts.length<2) return; [0,1].forEach(function(e){ var P=r.pts, q=e?P[P.length-1]:P[0]; if(edge(q)||nearDoor(q,9)) return; var t=ahead(r,e); if(shore(q,t)) return; if(linked(q,i)) return; deadEnds.push([r,e,q]); }); }); st.dead0=deadEnds.length;
      deadEnds.forEach(function(d){ if(linked(d[2],RT.indexOf(d[0]))) return; if(!tryLink(d[0],d[1],false)) st.fail.push(['d',Math.round(d[2][0]),Math.round(d[2][1])]); });
      if(newMesh.length) mkMesh(newMesh,'lr_cl_');
      var left=0; RT.forEach(function(r,i){ [0,1].forEach(function(e){ var P=r.pts, q=e?P[P.length-1]:P[0]; if(edge(q)||nearDoor(q,9)) return; if(shore(q,ahead(r,e))) return; if(!linked(q,i)) left++; }); }); st.dead1=left;
    }catch(e){ console.warn('[layout_roads] finalLink',e); st.err=String(e&&e.message); } };

  this._late=function(){ try{ this._lateClear(); this._doorFix(); netFix(true); if(!window.__noFL) this._finalLink(); }catch(e){ console.warn('[layout_roads] netfix late',e); } };
  function netFix(late){
    var NF={pieces:0,comps0:0,comps1:0,mainPct0:0,mainPct1:0,conn:0,connFail:0,dead0:0,dead1:0,deadFix:0,deadFail:0,ms:0,len:0}, NFMESH=[]; if(late) window.__netfix2=NF; else window.__netfix=NF;
    var t0=Date.now(), BUDGET=1e12, BND=[-296,1396,12,1044], LN=1.0, PCS=[], i, k;
    function blockedAt(x,z){ var q=COL.resolve(x,z,0.8); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.06||COL.inWater(x,z); }
    function cumOf(P){ var c=[0]; for(var q=1;q<P.length;q++) c.push(c[q-1]+Math.hypot(P[q][0]-P[q-1][0],P[q][1]-P[q-1][1])); return c; }
    function at(P,cum,s,lane){ var q=1; while(q<P.length-1&&cum[q]<s) q++; var a=P[q-1], b=P[q], seg=cum[q]-cum[q-1]||1, f=(s-cum[q-1])/seg, tx=(b[0]-a[0])/seg, tz=(b[1]-a[1])/seg; return [a[0]+(b[0]-a[0])*f-tz*lane,a[1]+(b[1]-a[1])*f+tx*lane]; }
    function sampleRun(P,cum,s0,s1){ var out=[], s=s0; for(;s<=s1+0.01;s+=3) out.push(at(P,cum,s,0)); return out; }   // traffic.js buildLinks 와 같이 3m 간격 표본(끝점은 표본이 아닐 수 있음)
    function sampleExact(P,cum,s0,s1){ var out=[], s=s0; for(;;){ var ss=Math.min(s,s1); out.push(at(P,cum,ss,0)); if(ss>=s1) break; s+=3; } return out; }
    function runsOf(r){ var P=r.pts, cum=cumOf(P), L=cum[cum.length-1], lane=r.nl?(r.med+(r.nl-0.5)*2.9):1.0, run=null, runs=[], s, d, ok, q;
      for(s=0;s<=L+0.01;s+=0.8){ ok=true; for(d=-1;d<=1&&ok;d+=2){ q=at(P,cum,s,d*lane); if(blockedAt(q[0],q[1])) ok=false; } if(ok){ if(!run) run=[s,s]; else run[1]=s; } else { if(run) runs.push(run); run=null; } }
      if(run) runs.push(run); return {P:P,cum:cum,L:L,runs:runs,lane:lane,whole:(runs.length===1&&runs[0][0]<=0.01&&runs[0][1]>=L-0.8)}; }
    /* ⓪ 길 위의 작은 둥근 고체(나무·소품, 반지름 ≤1)는 치운다 → 도로가 그 자리에서 끊기지 않는다 */
    var nClr=0; if(!late) R2.concat(window.ROADS||[]).forEach(function(r){ var P=r.pts; if(!P||P.length<2) return; var cum=cumOf(P), L=cum[cum.length-1], lane=r.nl?(r.med+(r.nl-0.5)*2.9):1.0, s, d, q;
      for(s=0;s<=L+0.01;s+=0.8) for(d=-1;d<=1;d+=2){ q=at(P,cum,s,d*lane); (COL._at?COL._at(q[0],q[1],0.85):[]).forEach(function(o){ if(o.t===0&&!o.dead&&o.r<=1.0){ o.dead=true; nClr++; } }); } });
    NF.cleared=nClr;
    /* ⓪' 입구 진입로(spur)가 중간에서 막혀 끊기면 도로 쪽에 이어진 부분만 남긴다(문 쪽 조각이 따로 떨어진 성분이 되지 않게) */
    var nTrim=0, nDrop=0; if(!late) R2.forEach(function(r){ if(!r.spur||r.cn||!r.pts||r.pts.length<2) return; var o=runsOf(r); if(o.whole) return; var last=o.runs[o.runs.length-1];
      if(last&&last[1]>=o.L-0.8&&last[1]-last[0]>=14){ r.pts=sampleExact(o.P,o.cum,last[0],last[1]); r.trim=true; nTrim++; } else { r.pts=[]; nDrop++; } });
    if(!late) for(i=R2.length-1;i>=0;i--) if(!R2[i].pts||R2[i].pts.length<2) R2.splice(i,1);
    NF.trim=nTrim; NF.drop=nDrop;
    R2.concat((window.ROADS||[]).filter(function(r){ return r&&r.pts&&r.pts.length>=2; })).forEach(function(r,ri){ if(!r.pts||r.pts.length<2) return; var o=runsOf(r), P=o.P, cum=o.cum, L=o.L;
      if(o.whole){ PCS.push({pts:sampleRun(P,cum,0,L),door0:!!r.spur&&!r.cn,ri:ri,src:r,l0:false,l1:false}); return; }
      o.runs.forEach(function(rr){ if(rr[1]-rr[0]>=14) PCS.push({pts:sampleRun(P,cum,rr[0],rr[1]),door0:!!r.spur&&!r.cn&&(rr[0]<=0.01||!!r.trim),ri:ri,src:r,l0:false,l1:false}); }); });
    NF.pieces=PCS.length;
    var HX={}, HC=6; function addPts(pi){ PCS[pi].pts.forEach(function(q,kk){ var key=Math.floor(q[0]/HC)+','+Math.floor(q[1]/HC); (HX[key]||(HX[key]=[])).push([q[0],q[1],pi,kk]); }); }
    PCS.forEach(function(p,pi){ p.id=pi; p.len=(p.pts.length-1)*3; addPts(pi); });
    var par=PCS.map(function(_,x){ return x; }); function fd(a){ while(par[a]!==a){ par[a]=par[par[a]]; a=par[a]; } return a; }
    function uni(a,b){ a=fd(a); b=fd(b); if(a!==b) par[a]=b; }
    PCS.forEach(function(p,pi){ p.pts.forEach(function(q,kk){ var cx=Math.floor(q[0]/HC), cz=Math.floor(q[1]/HC); for(var a=-1;a<=1;a++) for(var b=-1;b<=1;b++){ var l=HX[(cx+a)+','+(cz+b)]; if(!l) continue; for(var m=0;m<l.length;m++){ var u=l[m]; if(u[2]===pi) continue; if(Math.hypot(q[0]-u[0],q[1]-u[1])<3.2){ uni(pi,u[2]); if(kk<=2) p.l0=true; if(kk>=p.pts.length-3) p.l1=true; } } } }); });
    function compStats(){ var len={}; PCS.forEach(function(p){ var c=fd(p.id); len[c]=(len[c]||0)+p.len; }); var ids=Object.keys(len).sort(function(a,b){ return len[b]-len[a]; }), tot=0; ids.forEach(function(c){ tot+=len[c]; }); return {len:len,ids:ids,main:+ids[0],n:ids.length,pct:len[ids[0]]/tot}; }
    var DH={}; B.forEach(function(b){ if(b&&b.door&&isFinite(b.door.x)){ var key=Math.floor(b.door.x/10)+','+Math.floor(b.door.z/10); (DH[key]||(DH[key]=[])).push(b.door); } });
    function nearDoor(q,r){ var cx=Math.floor(q[0]/10), cz=Math.floor(q[1]/10); for(var a=-1;a<=1;a++) for(var b2=-1;b2<=1;b2++){ var l=DH[(cx+a)+','+(cz+b2)]; if(!l) continue; for(var m=0;m<l.length;m++) if(Math.hypot(q[0]-l[m].x,q[1]-l[m].z)<r) return true; } return false; }
    function edgeEnd(q){ return q[1]<14||q[1]>1040||q[0]<-278||q[0]>1388; }
    function shoreEnd(p,e){ var P=p.pts, q=e?P[P.length-1]:P[0], q2=P[e?Math.max(0,P.length-3):Math.min(P.length-1,2)], hx=q[0]-q2[0], hz=q[1]-q2[1], hl=Math.hypot(hx,hz)||1; hx/=hl; hz/=hl; for(var d=1.5;d<=9;d+=1.5) if(COL.inWater(q[0]+hx*d,q[1]+hz*d)) return true; return false; }
    function deadList(){ var out=[]; PCS.forEach(function(p){ [0,1].forEach(function(e){ var q=e?p.pts[p.pts.length-1]:p.pts[0]; if(e===0&&p.door0) return; if(edgeEnd(q)||nearDoor(q,9)) return; if(e?p.l1:p.l0) return; if(shoreEnd(p,e)) NF.shore=(NF.shore||0)+1;   /* 다리를 못 놓은 물가 끝도 가까운 도로로 돌려 잇는다 */ out.push([p.id,e]); }); }); return out; }
    var cs0=compStats(); NF.comps0=cs0.n; NF.mainPct0=+cs0.pct.toFixed(4); NF.dead0=deadList().length;
    /* 평활: 2m 등간격 점열을 [1,2,1]/4 로 반복(시작 두 점·끝점 고정) */
    function evenPts(path,step){ var out=[path[0].slice()], acc=0, a=path[0]; for(var q=1;q<path.length;q++){ var b=path[q], d=Math.hypot(b[0]-a[0],b[1]-a[1]); while(acc+d>=step){ var f=(step-acc)/d; a=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]; out.push(a); d=Math.hypot(b[0]-a[0],b[1]-a[1]); acc=0; } acc+=d; a=b; } var lst=path[path.length-1], ol=out[out.length-1]; if(Math.hypot(lst[0]-ol[0],lst[1]-ol[1])>0.4) out.push(lst.slice()); else out[out.length-1]=lst.slice(); return out; }
    function smoothN(P,n){ var A=P.map(function(q){ return q.slice(); }), B; for(var it=0;it<n;it++){ B=A.map(function(q){ return q.slice(); }); for(var q=2;q<A.length-1;q++){ B[q][0]=(A[q-1][0]+2*A[q][0]+A[q+1][0])/4; B[q][1]=(A[q-1][1]+2*A[q][1]+A[q+1][1])/4; } A=B; } return A; }
    function maxTurn(P){ var m=0, a, b, c, h1, h2, d; for(var q=2;q<P.length;q+=2){ a=P[q-2]; b=P[q-1]; c=P[q]; h1=Math.atan2(b[0]-a[0],b[1]-a[1]); h2=Math.atan2(c[0]-b[0],c[1]-b[1]); d=Math.abs(h2-h1); if(d>Math.PI) d=Math.PI*2-d; if(d>m) m=d; } return m; }
    function clean(P){ var cum=cumOf(P), L=cum[cum.length-1], s, d, q; for(s=0;s<=L+0.01;s+=0.8) for(d=-1;d<=1;d+=2){ q=at(P,cum,Math.min(s,L),d*LN); if(blockedAt(q[0],q[1])){ NF.cbl=Math.round(q[0])+','+Math.round(q[1])+'s'+Math.round(s)+(COL.inWater(q[0],q[1])?'w':'s'); return false; } if(q[0]<BND[0]||q[0]>BND[1]||q[1]<BND[2]||q[1]>BND[3]){ NF.cbl='bnd'; return false; } } return true; }
    function fair(path){ var P=evenPts(path,2), n, c, best=null; if(P.length<4) return null;
      var tries=[44,24,12,5,0]; for(var ti=0;ti<tries.length;ti++){ n=tries[ti]; c=n?smoothN(P,n):P; var mt=maxTurn(evenPts(c,4)); if(mt>0.62&&n>0) continue; if(!clean(c)) continue; best=c; if(mt<=0.45) break; }
      return best; }
    var CH={}, CRC=10; function rehashMain(mainId,exPid){ var h={}; PCS.forEach(function(p){ if(mainId!=null&&fd(p.id)!==mainId) return; p.pts.forEach(function(q){ var key=Math.floor(q[0]/CRC)+','+Math.floor(q[1]/CRC); (h[key]||(h[key]=[])).push([q[0],q[1],0,p.id]); }); }); return h; }
    function commit(path,pi,e,tpi,qi){ var P=path.map(function(q){ return q.slice(); }); P[0]=PCS[pi].pts[qi].slice(); var Lc=0; for(var q=1;q<P.length;q++) Lc+=Math.hypot(P[q][0]-P[q-1][0],P[q][1]-P[q-1][1]); var D=evenPts(P,Lc/Math.max(2,Math.round(Lc/3)));
      var wa=(R2[PCS[pi].ri]||{}).w||0, wb=(R2[PCS[tpi].ri]||{}).w||0, mw=Math.min(wa||99,wb||99), hwc=mw>=99?HALF:Math.max(HALF,Math.min(3.8,mw*0.35)); hwc=Math.round(hwc*10)/10; var r={w:hwc*2,nl:0,med:0,lw:2.9,pts:D,spur:true,bid:'cn_'+(cnN++),cn:true,half:hwc}; (NF.cons=NF.cons||[]).push([Math.round(D[0][0]),Math.round(D[0][1]),Math.round(D[D.length-1][0]),Math.round(D[D.length-1][1]),Math.round(Lc)]); R2.push(r); NFMESH.push({pts:D,half:hwc,id:r.bid}); LY.spurs.push({id:r.bid,pts:D,w:hwc*2,reg:1,cn:1,half:hwc});
      if(late){ try{ var cum=[0], LL=0; for(var zq=1;zq<D.length;zq++){ LL+=Math.hypot(D[zq][0]-D[zq-1][0],D[zq][1]-D[zq-1][1]); cum.push(LL); } if(window.TRAFFIC&&TRAFFIC.routes) TRAFFIC.routes.push({pts:D,cum:cum,L:LL,types:['car','car','car','bike','kick'],w:r.w,nl:0,med:0,grid:true}); if(window.__lyLiftAdd) window.__lyLiftAdd(D); }catch(e){} }
      var np={pts:D,door0:false,ri:R2.length-1,l0:true,l1:true,id:PCS.length,len:(D.length-1)*3}; PCS.push(np); par.push(np.id); addPts(np.id); uni(np.id,pi); uni(np.id,tpi);
      if(e) PCS[pi].l1=true; else PCS[pi].l0=true; var lst=D[D.length-1]; D.forEach(function(q){ }); var prevR=null; D.forEach(function(q){ if(!prevR||Math.hypot(q[0]-prevR[0],q[1]-prevR[1])>=3.5){ (window.WORLD_RESERVE=window.WORLD_RESERVE||[]).push([q[0],q[1],hwc+1.1]); prevR=q; } }); NF.len+=np.len; }
    function tryEnd(pid,e,mh,maxR){ var p=PCS[pid], n=p.pts.length, why='A', ks=[0,2,4,7];
      for(var ki=0;ki<ks.length;ki++){ var kb=ks[ki]; if(n-1-kb<1) break;
        var qi=e?n-1-kb:kb, q=p.pts[qi], q2=p.pts[e?Math.max(0,qi-2):Math.min(n-1,qi+2)], hx=q[0]-q2[0], hz=q[1]-q2[1], hl=Math.hypot(hx,hz);
        if(hl<0.5){ hx=0; hz=-1; hl=1; } hx/=hl; hz/=hl;
        var clrs=late?[2.4,2.05,1.7]:[2.4,2.05];
        for(var ci=0;ci<clrs.length;ci++){
          var path=LY.planSpur({x:q[0],z:q[1],fx:hx,fz:hz},{clr:clrs[ci],maxR:maxR,hash:mh,noAdj:true,bounds:BND,exId:pid}); if(!path||path.length<2){ why='A'; continue; } var pl0=0; for(var z0=1;z0<path.length;z0++) pl0+=Math.hypot(path[z0][0]-path[z0-1][0],path[z0][1]-path[z0-1][1]); if(pl0<3.5){ why='S'; continue; }
          var tgt=path[path.length-1], tpi=-1, bd=1e9; (function(){ var cx=Math.floor(tgt[0]/HC), cz=Math.floor(tgt[1]/HC); for(var a=-1;a<=1;a++) for(var b=-1;b<=1;b++){ var l=HX[(cx+a)+','+(cz+b)]; if(!l) continue; for(var m=0;m<l.length;m++){ var u=l[m]; if(u[2]===pid) continue; var d=Math.hypot(tgt[0]-u[0],tgt[1]-u[1]); if(d<bd){ bd=d; tpi=u[2]; } } } })(); if(tpi<0||bd>1.6){ why='T'; continue; }
          var F=fair(path); if(!F){ why='F'+Math.round(path.length)+(NF.cbl?'@'+NF.cbl:''); continue; } F[F.length-1]=tgt.slice(); commit(F,pid,e,tpi,qi); return true; } }
      (NF.fl=NF.fl||[]).push([Math.round(p.pts[e?n-1:0][0]),Math.round(p.pts[e?n-1:0][1]),why]); return false; }
    /* ① 성분 잇기: 가장 긴 성분 다음부터 */
    var cs=compStats(), mainId=cs.main, mh=rehashMain(mainId), order=cs.ids.slice(1);
    order.forEach(function(cid){ cid=+cid; if(Date.now()-t0>BUDGET) return; if(fd(cid)===fd(mainId)) return;
      var ends=[]; PCS.forEach(function(p){ if(fd(p.id)!==fd(cid)) return; [0,1].forEach(function(e){ var q=e?p.pts[p.pts.length-1]:p.pts[0]; if(e===0&&p.door0) return; if(edgeEnd(q)) return; var bd2=1e9, cx=Math.floor(q[0]/CRC), cz=Math.floor(q[1]/CRC); for(var a=-12;a<=12;a++) for(var b=-12;b<=12;b++){ var l=mh[(cx+a)+','+(cz+b)]; if(!l) continue; for(var m=0;m<l.length;m++){ var d=Math.hypot(q[0]-l[m][0],q[1]-l[m][1]); if(d<bd2) bd2=d; } } ends.push([bd2,p.id,e]); }); });
      ends.sort(function(a,b){ return a[0]-b[0]; }); var done=false;
      for(var ei=0;ei<ends.length&&ei<6&&!done;ei++){ if(ends[ei][0]>230) break; done=tryEnd(ends[ei][1],ends[ei][2],mh,250); }
      if(done){ NF.conn++; mh=rehashMain(fd(mainId)); } else NF.connFail++; });
    /* ② 막다른 끝 잇기(문 앞·월드 가장자리 제외) */
    var dl=deadList(), allH=rehashMain(null);
    dl.forEach(function(d){ if(Date.now()-t0>BUDGET){ NF.deadFail++; return; } var p=PCS[d[0]]; if(d[1]?p.l1:p.l0) return; if(tryEnd(d[0],d[1],allH,110)){ NF.deadFix++; var np=PCS[PCS.length-1]; np.pts.forEach(function(q){ var key=Math.floor(q[0]/CRC)+','+Math.floor(q[1]/CRC); (allH[key]||(allH[key]=[])).push([q[0],q[1],0,np.id]); }); } else NF.deadFail++; });
    var cs1=compStats(); NF.comps1=cs1.n; NF.mainPct1=+cs1.pct.toFixed(4); NF.dead1=deadList().length; NF.ms=Date.now()-t0;
    if(NFMESH.length) mkMesh(NFMESH,'lr_cn_');
    /* 끝내 못 잇는 작은 조각(월드 가장자리·월드 밖 도로 등, 길이<80m)만으로 된 도로는 교통 경로에서 뺀다 → 교통 성분은 큰 하나만 남는다 */
    var srcPieces=null; if(late&&window.TRAFFIC&&TRAFFIC.routes){ srcPieces=new Map(); PCS.forEach(function(p){ if(!p.src) return; var e=srcPieces.get(p.src)||{n:0,junk:0}; e.n++; if(fd(p.id)!==fd(cs1.main)&&cs1.len[fd(p.id)]<80) e.junk++; srcPieces.set(p.src,e); });
      var rm=0; TRAFFIC.routes=TRAFFIC.routes.filter(function(rt){ if(rt.pts&&rt.pts.every(function(q){ return q[1]<6||q[1]>1056||q[0]<-300; })){ rm++; return false; }   // 월드 밖 도로(z<6 등)
        if(!rt.grid) return true; var hit=null; srcPieces.forEach(function(e,src){ if(!hit&&src.pts===rt.pts) hit=e; }); if(hit&&hit.junk===hit.n&&hit.n>0){ rm++; return false; } return true; }); NF.junkRoutes=rm; }
      var hid=0; if(typeof srcPieces!=='undefined'&&srcPieces) srcPieces.forEach(function(e,src){ if(e.junk===e.n&&e.n>0&&src.spur&&src.bid&&/^cn_/.test(src.bid)&&!src._hid){ src._hid=1; hideSpur(src.bid); hid++; var ix=R2.indexOf(src); if(ix>=0) R2.splice(ix,1); LY.spurs=LY.spurs.filter(function(q){ return q.id!==src.bid; }); } }); NF.hidden=hid;
      /* 기하학적 고아: 다른 도로(전체 ROADS2·ROADS)와 4m 안에 닿지 않는 짧은 진입로 조각은 접어 없앤다 */
      try{ var H2={}, C2=12, all=[]; (R2.concat(window.ROADS||[])).forEach(function(r,ri){ if(!r.pts) return; r.pts.forEach(function(q){ var k=Math.floor(q[0]/C2)+','+Math.floor(q[1]/C2); (H2[k]=H2[k]||[]).push([q[0],q[1],r]); }); });
        var near=function(q,self){ var cx=Math.floor(q[0]/C2), cz=Math.floor(q[1]/C2), b=1e9; for(var a=-1;a<=1;a++) for(var c=-1;c<=1;c++){ var l=H2[(cx+a)+','+(cz+c)]; if(l) for(var o=0;o<l.length;o++){ if(l[o][2]===self) continue; var d=Math.hypot(q[0]-l[o][0],q[1]-l[o][1]); if(d<b) b=d; } } return b; };
        var orph=[]; R2.slice().forEach(function(r){ if(!r.spur||!r.bid||!/^cn_/.test(r.bid)||r._hid||!r.pts) return; var P=r.pts, Lr=0; for(var u=1;u<P.length;u++) Lr+=Math.hypot(P[u][0]-P[u-1][0],P[u][1]-P[u-1][1]); if(Lr>60) return;
          var ok=false; for(var u2=0;u2<P.length&&!ok;u2++) if(near(P[u2],r)<4.5) ok=true; if(!ok) orph.push(r); });
        orph.forEach(function(r){ r._hid=1; hideSpur(r.bid); var ix=R2.indexOf(r); if(ix>=0) R2.splice(ix,1); LY.spurs=LY.spurs.filter(function(q){ return q.id!==r.bid; }); }); NF.orphanHidden=orph.map(function(r){ return r.bid; });         if(late){ NF.orphanLinked=[]; var ox=0; R2.slice().forEach(function(r){ if(!r.spur||!r.bid||/^c[nlx]_/.test(r.bid)||r._hid||!r.pts||r.pts.length<2) return; var P=r.pts, Lr=0, u; for(u=1;u<P.length;u++) Lr+=Math.hypot(P[u][0]-P[u-1][0],P[u][1]-P[u-1][1]); if(Lr>60) return;
          var okk=false; for(u=0;u<P.length&&!okk;u++) if(near(P[u],r)<4.5) okk=true; if(okk) return;
          var best=null; [1,0].forEach(function(e){ var q=e?P[P.length-1]:P[0], cx=Math.floor(q[0]/C2), cz=Math.floor(q[1]/C2); for(var a=-4;a<=4;a++) for(var c=-4;c<=4;c++){ var l=H2[(cx+a)+','+(cz+c)]; if(!l) continue; for(var o=0;o<l.length;o++){ if(l[o][2]===r) continue; var d=Math.hypot(q[0]-l[o][0],q[1]-l[o][1]); if(d>=3.5&&d<=45&&(!best||d<best[0])) best=[d,e,q,l[o]]; } } });
          if(!best) return; var q=best[2], tg=best[3], d=best[0], dx=(tg[0]-q[0])/d, dz=(tg[1]-q[1])/d, nn=Math.max(1,Math.round(d/3.03)), D=[], j, clear=true;
          for(j=0;j<=nn;j++) D.push([q[0]+dx*3.03*j,q[1]+dz*3.03*j]);
          for(var t=0;t<=nn*3.03&&clear;t+=0.8){ var px=q[0]+dx*t, pz=q[1]+dz*t; if(COL.inWater(px,pz)){ clear=false; break; } var rr=COL.resolve(px,pz,0.9); if(Math.abs(rr[0]-px)+Math.abs(rr[1]-pz)>0.06){ var hard=false, ks=[]; (COL._at?COL._at(px,pz,1.9):[]).forEach(function(o){ if(o.dead) return; if(o.t===0&&o.r<=1.0) ks.push(o); else hard=true; }); if(hard){ clear=false; break; } ks.forEach(function(o){ o.dead=true; }); } }
          if(!clear) return; var id='cx_'+(ox++), R={w:4.8,nl:0,med:0,lw:2.9,pts:D,spur:true,bid:id,cn:true,half:2.4}; R2.push(R); LY.spurs.push({id:id,pts:D,w:4.8,reg:1,cn:1,half:2.4}); mkMesh([{pts:D,half:2.4,id:id}],'lr_cx_');
          var full=(best[1]?P.slice():P.slice().reverse()).concat(D.slice(1)), cm=[0], LL=0, z9; for(z9=1;z9<full.length;z9++){ LL+=Math.hypot(full[z9][0]-full[z9-1][0],full[z9][1]-full[z9-1][1]); cm.push(LL); }
          if(window.TRAFFIC&&TRAFFIC.routes) TRAFFIC.routes.push({pts:full,cum:cm,L:LL,types:['car','car','car','bike','kick'],w:4.8,nl:0,med:0,grid:true}); (window.WORLD_RESERVE=window.WORLD_RESERVE||[]).push([D[0][0],D[0][1],3.5]); if(window.__lyLiftAdd) window.__lyLiftAdd(D); NF.orphanLinked.push(r.bid); }); }
        
      }catch(e){ console.warn('[layout_roads] orphan',e); }
  }
  /* ── 도로 조각 접합부 보정 ──
   *  같은 방향으로 이어져야 하지만 끝점이 떨어져 있거나(≤6m) 접선이 어긋난 두 도로 조각(끝과 끝)은 에르미트 곡선 띠(아스팔트·인도·가장자리선·중앙선)로 이어 붙인다.
   *  띠의 양 끝은 각 조각의 끝 법선·폭을 그대로 써서 가장자리·중앙선 끝점이 어긋나지 않는다(폭이 다르면 부드럽게 변한다). */
  var JP={joints:0,patched:0,gapBefore:0,maxGapBefore:0,angBefore8:0,residual:0};
  try{ (function(){
    var ENDS=[], rs=(window.ROADS2||[]).filter(function(r){ return r.pts&&r.pts.length>=3&&(!r.spur||r.cn); });
    rs.forEach(function(r,ri){ var P=r.pts, n=P.length; [0,1].forEach(function(e){ var q=e?P[n-1]:P[0], q2=e?P[n-2]:P[1], tx=q[0]-q2[0], tz=q[1]-q2[1], l=Math.hypot(tx,tz)||1; if(q[1]<14||q[1]>1040) return; ENDS.push({ri:ri,q:q,t:[tx/l,tz/l],W:r.w/2,med:r.med||0.14,cn:!!r.cn,used:false}); }); });
    var HJ={}; ENDS.forEach(function(e,k){ var key=Math.floor(e.q[0]/8)+','+Math.floor(e.q[1]/8); (HJ[key]||(HJ[key]=[])).push(k); });
    var pairs=[]; ENDS.forEach(function(a,k){ var cx=Math.floor(a.q[0]/8), cz=Math.floor(a.q[1]/8); for(var x=-1;x<=1;x++) for(var z=-1;z<=1;z++){ (HJ[(cx+x)+','+(cz+z)]||[]).forEach(function(m){ if(m<=k) return; var b=ENDS[m]; if(b.ri===a.ri) return; var dist=Math.hypot(a.q[0]-b.q[0],a.q[1]-b.q[1]); if(dist>6) return;
        var dot=a.t[0]*b.t[0]+a.t[1]*b.t[1]; if(dot>-0.5) return; pairs.push([dist,k,m,dot]); }); } });
    pairs.sort(function(p1,p2){ return p1[0]-p2[0]; });
    var AC={asp:{p:[],i:[]},walk:{p:[],i:[]},yel:{p:[],i:[]},wht:{p:[],i:[]},med:{p:[],i:[]}}, NS=12;
    function rib(a,pts,nrm,wf,of,y){ var base=a.p.length/3, M=1, k, m; for(k=0;k<pts.length;k++){ var h0=wf(k); if(h0>=2.4) M=Math.max(M,Math.ceil(h0*2/2.4)); }
      for(k=0;k<pts.length;k++){ var cx=pts[k][0]+nrm[k][0]*of(k), cz=pts[k][1]+nrm[k][1]*of(k), hw=wf(k); for(m=0;m<=M;m++){ var t=hw-2*hw*m/M, x1=cx+nrm[k][0]*t, z1=cz+nrm[k][1]*t; a.p.push(x1,gy(x1,z1)+y+0.105,z1); } }
      var R=M+1; for(k=0;k<pts.length-1;k++) for(m=0;m<M;m++){ var q=base+k*R+m; a.i.push(q,q+1,q+R, q+1,q+R+1,q+R); } }
    function discAt(cx0,cz0,rr){ var A=AC.asp, base=A.p.length/3, NR=Math.max(3,Math.ceil(rr/1.5)), NS2=40, r, k; A.p.push(cx0,gy(cx0,cz0)+0.045+0.105,cz0); for(r=1;r<=NR;r++) for(k=0;k<NS2;k++){ var th=k/NS2*Math.PI*2, px=cx0+Math.cos(th)*rr*r/NR, pz=cz0+Math.sin(th)*rr*r/NR; A.p.push(px,gy(px,pz)+0.045+0.105,pz); }
      for(k=0;k<NS2;k++) A.i.push(base,base+1+k,base+1+(k+1)%NS2);
      for(r=1;r<NR;r++) for(k=0;k<NS2;k++){ var a0=base+1+(r-1)*NS2+k, a1=base+1+(r-1)*NS2+(k+1)%NS2, b0=base+1+r*NS2+k, b1=base+1+r*NS2+(k+1)%NS2; A.i.push(a0,b0,a1, a1,b0,b1); } }
    JP.zebra=0; JP.disc2=0; JP.pos=[];
    var ZB=[]; function zebra(e){ if(e.W<3.8) return; /* 11m 안에 이미 있으면 서로 겹친다 */ if(ZB.some(function(z){ return Math.hypot(z[0]-e.q[0],z[1]-e.q[1])<11; })) return; ZB.push(e.q); var base0=2.6, tx=e.t[0], tz=e.t[1], nx=-tz, nz=tx, W=e.W, bars=0, A=AC.wht; (window.ZEBRAS=window.ZEBRAS||[]).push([e.q[0]-tx*base0,e.q[1]-tz*base0,tx,tz,W]);
      for(var off=-W+0.9; off<=W-0.9+0.01; off+=1.0){ var b0=A.p.length/3, c=[[base0-1.2,off-0.28],[base0-1.2,off+0.28],[base0+1.2,off-0.28],[base0+1.2,off+0.28]];
        c.forEach(function(u){ var x=e.q[0]-tx*u[0]+nx*u[1], z=e.q[1]-tz*u[0]+nz*u[1]; A.p.push(x,gy(x,z)+0.058+0.105,z); }); A.i.push(b0,b0+1,b0+2,b0+1,b0+3,b0+2); bars++; } JP.zebra+=bars?1:0; }
    pairs.forEach(function(pr){ var a=ENDS[pr[1]], b=ENDS[pr[2]]; if(a.used||b.used) return; JP.joints++;
      var ang=Math.acos(Math.max(-1,Math.min(1,-pr[3])))*180/Math.PI, na=[-a.t[1],a.t[0]], nb=[-b.t[1],b.t[0]];
      function ed(e,n,sg){ return [e.q[0]+n[0]*e.W*sg,e.q[1]+n[1]*e.W*sg]; }
      function dd(u,v){ return Math.hypot(u[0]-v[0],u[1]-v[1]); }
      var gpa=Math.min(Math.max(dd(ed(a,na,1),ed(b,nb,1)),dd(ed(a,na,-1),ed(b,nb,-1))),Math.max(dd(ed(a,na,1),ed(b,nb,-1)),dd(ed(a,na,-1),ed(b,nb,1))));
      if(gpa>0.3) JP.gapBefore++; if(gpa>JP.maxGapBefore) JP.maxGapBefore=gpa; if(ang>8) JP.angBefore8++;
      var fa=(b.q[0]-a.q[0])*a.t[0]+(b.q[1]-a.q[1])*a.t[1], fb=(a.q[0]-b.q[0])*b.t[0]+(a.q[1]-b.q[1])*b.t[1];
      if(pr[0]<0.5&&ang<2) { a.used=b.used=true; return; }
      if(pr[0]<1.5){ if(ang>=2){ var cx0=(a.q[0]+b.q[0])/2, cz0=(a.q[1]+b.q[1])/2, rr=Math.max(a.W,b.W); discAt(cx0,cz0,rr); JP.patched++; zebra(a); zebra(b); } a.used=b.used=true; return; }   // 거의 붙은 모서리 접합: 가장자리 틈은 둥근 아스팔트 원판으로 메운다
      if(pr[0]>0.8&&(fa<0.3*pr[0]||fb<0.3*pr[0]||ang>50)){ JP.residual++; var cx1=(a.q[0]+b.q[0])/2, cz1=(a.q[1]+b.q[1])/2, rr1=Math.max(a.W,b.W)+pr[0]/2; discAt(cx1,cz1,rr1); JP.disc2++; JP.pos.push(['disc2',Math.round(cx1),Math.round(cz1),+pr[0].toFixed(1),Math.round(ang)]); return; }   // 마주 보지 않는 끝(겹치거나 되돌아 나가는 쪽)은 띠로 잇지 않는다
      if(pr[0]<=0.8&&ang>50){ JP.residual++; return; }
      var d=Math.max(pr[0],1), m0=[a.t[0]*d,a.t[1]*d], m1=[-b.t[0]*d,-b.t[1]*d], pts=[], nrm=[];
      for(var k=0;k<=NS;k++){ var t=k/NS, h00=2*t*t*t-3*t*t+1, h10=t*t*t-2*t*t+t, h01=-2*t*t*t+3*t*t, h11=t*t*t-t*t, x=h00*a.q[0]+h10*m0[0]+h01*b.q[0]+h11*m1[0], z=h00*a.q[1]+h10*m0[1]+h01*b.q[1]+h11*m1[1];
        var dx=(6*t*t-6*t)*a.q[0]+(3*t*t-4*t+1)*m0[0]+(-6*t*t+6*t)*b.q[0]+(3*t*t-2*t)*m1[0], dz=(6*t*t-6*t)*a.q[1]+(3*t*t-4*t+1)*m0[1]+(-6*t*t+6*t)*b.q[1]+(3*t*t-2*t)*m1[1], l=Math.hypot(dx,dz)||1;
        if(k===0){ dx=a.t[0]; dz=a.t[1]; l=1; } if(k===NS){ dx=-b.t[0]; dz=-b.t[1]; l=1; } pts.push([x,z]); nrm.push([-dz/l,dx/l]); }
      // 법선 방향이 양끝에서 같은 쪽을 보도록(b 쪽은 진행 방향 -tb 기준이라 이미 일치)
      var W=function(k){ var t=k/NS; return a.W+(b.W-a.W)*(t*t*(3-2*t)); }, MD=function(k){ var t=k/NS; return a.med+(b.med-a.med)*t; };
      rib(AC.asp,pts,nrm,W,function(){ return 0; },0.045);
      rib(AC.walk,pts,nrm,function(){ return 0.75; },function(k){ return W(k)+0.75; },0.07); rib(AC.walk,pts,nrm,function(){ return 0.75; },function(k){ return -(W(k)+0.75); },0.07);
      rib(AC.wht,pts,nrm,function(){ return 0.07; },function(k){ return W(k)-0.3; },0.058); rib(AC.wht,pts,nrm,function(){ return 0.07; },function(k){ return -(W(k)-0.3); },0.058);
      if(Math.max(a.med,b.med)>0.5) rib(AC.med,pts,nrm,MD,function(){ return 0; },0.07); else { rib(AC.yel,pts,nrm,function(){ return 0.05; },function(){ return 0.14; },0.062); rib(AC.yel,pts,nrm,function(){ return 0.05; },function(){ return -0.14; },0.062); }
      a.used=b.used=true; JP.patched++; JP.pos.push(['rib',Math.round((a.q[0]+b.q[0])/2),Math.round((a.q[1]+b.q[1])/2),+pr[0].toFixed(1),Math.round(ang),Math.round(a.W*2)]); zebra(a); zebra(b); });
    var CM={wht:mat(0xeeeeee,-18), med:mat(0x6aa860,-17)}; Object.keys(AC).forEach(function(k){ var q=AC[k]; if(!q.i.length) return; var geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(q.p,3)); geo.setIndex(q.i); geo.computeVertexNormals(); var me=new T.Mesh(geo,MT[k]||CM[k]); me.name='lr_joint_'+k; g.add(me); });
  })(); }catch(e){ console.warn('[layout_roads] joint',e); }
  window.__joint=JP;
  /* 첫 프레임(교통 경로 정리 직전)에 한 번 더: 이 모듈 뒤에 지어진 모듈이 도로 차선 위에 놓은 작은 둥근 고체(반지름 ≤1)도 치운다 */
  this._lateClear=function(){ var n=0; (window.ROADS2||[]).concat(window.ROADS||[]).forEach(function(r){ var P=r.pts; if(!P||P.length<2) return; var lane=r.nl?(r.med+(r.nl-0.5)*2.9):1.0, s=0, L=0, cum=[0], q, d, i;
      for(i=1;i<P.length;i++){ L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); cum.push(L); }
      for(s=0;s<=L+0.01;s+=0.8){ i=1; while(i<P.length-1&&cum[i]<s) i++; var a=P[i-1], b=P[i], seg=cum[i]-cum[i-1]||1, f=(s-cum[i-1])/seg, tx=(b[0]-a[0])/seg, tz=(b[1]-a[1])/seg;
        for(d=-1;d<=1;d+=2){ q=[a[0]+(b[0]-a[0])*f-tz*lane*d,a[1]+(b[1]-a[1])*f+tx*lane*d]; (COL._at?COL._at(q[0],q[1],0.85):[]).forEach(function(o){ if(o.t===0&&!o.dead&&o.r<=1.0){ o.dead=true; n++; } }); } } }); window.__lateCleared=n;
    /* 차도 위에 선 가는 기둥(반지름 ≤0.45): 택시·차량 경로가 스치는 보이지 않는 가시 → 차도 폭 안에서는 충돌만 치운다 */
    var t0=Date.now(), nt=0; (window.ROADS2||[]).forEach(function(r){ if(r.spur&&!r.cn) return; var P=r.pts; if(!P||P.length<2) return; var W=r.w/2-0.4, WO=r.w/2+2.4; for(var i=0;i<P.length-1;i++){ var a=P[i], b=P[i+1], l=Math.hypot(b[0]-a[0],b[1]-a[1]), m=Math.max(1,Math.ceil(l/2)), tx=(b[0]-a[0])/(l||1), tz=(b[1]-a[1])/(l||1);
        for(var k=0;k<m;k++){ var cx=a[0]+(b[0]-a[0])*k/m, cz=a[1]+(b[1]-a[1])*k/m; for(var off=-WO;off<=WO+0.01;off+=1.5){ var x=cx-tz*off, z=cz+tx*off, inRoad=Math.abs(off)<=W; (COL._at?COL._at(x,z,0.75):[]).forEach(function(o){ if(o.t===0&&!o.dead&&o.r<=(inRoad?0.45:0.2)){ o.dead=true; nt++; } }); } } } });
    window.__poleCleared=nt; window.__poleMs=Date.now()-t0; };
  /* ── 걷는 높이 보정(도로와 같은 0.17) ── */
  try{ var LH={}, LC=8, LIFT=0.17, old=window.ROAD_LIFT;
    LY.spurs.forEach(function(s){ s.pts.forEach(function(p){ var key=Math.floor(p[0]/LC)+','+Math.floor(p[1]/LC); (LH[key]||(LH[key]=[])).push(p); }); });
    /* 옛 도심 도로(ROADS)도 노면이 땅보다 0.14m 높다: 빠져 있어서 바퀴·발이 묻히고 새 도로와 만나는 자리마다 덜컥거렸다 */
    var OH={}; (window.ROADS||[]).forEach(function(r){ if(!r.pts||r.pts.length<2) return; var Q=window.ROADCURVE?window.ROADCURVE(r.pts,0,r.pts.length-1,1.2):r.pts; for(var i=1;i<Q.length;i++){ var a=Q[i-1], b=Q[i], m=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.2)); for(var k=0;k<=m;k++){ var x=a[0]+(b[0]-a[0])*k/m, z=a[1]+(b[1]-a[1])*k/m, key=Math.floor(x/LC)+','+Math.floor(z/LC); (OH[key]||(OH[key]=[])).push(x,z,(r.w||4)/2+.35); } } });
    function oldLift(x,z){ var cx=Math.floor(x/LC), cz=Math.floor(z/LC), best=0; for(var u=-1;u<=1;u++) for(var v=-1;v<=1;v++){ var l=OH[(cx+u)+','+(cz+v)]; if(l) for(var k=0;k<l.length;k+=3){ var t=(l[k+2]+.5-Math.hypot(x-l[k],z-l[k+1]))/.9; if(t>best) best=t; if(best>=1) return LIFT; } } return best>0?LIFT*best*best*(3-2*best):0; }
    window.__lyLiftAdd=function(pts){ pts.forEach(function(p){ var key=Math.floor(p[0]/LC)+','+Math.floor(p[1]/LC); (LH[key]||(LH[key]=[])).push(p); }); };
    window.ROAD_LIFT=function(x,z){ var a=old?old(x,z):0; if(a>=LIFT) return a; var a2=oldLift(x,z); if(a2>a){ a=a2; if(a>=LIFT) return a; } var cx=Math.floor(x/LC), cz=Math.floor(z/LC), best=0, hw=HALF+WALK; for(var u=-2;u<=2;u++) for(var v=-2;v<=2;v++){ var l=LH[(cx+u)+','+(cz+v)]; if(!l) continue; for(var k=0;k<l.length;k++){ var d=Math.hypot(x-l[k][0],z-l[k][1]), t=(hw+0.5-d)/0.9; if(t>best) best=t; if(best>=1) return LIFT; } } var b=best>0?LIFT*best*best*(3-2*best):0; return b>a?b:a; };
  }catch(e){ console.warn('[layout_roads] lift',e); }
}, update:function(dt,G){ if(this._g) this._g.visible=G.state().MODE==='hub'; if(!this._lc&&this._late){ this._lc=1; this._late(); } } });
})();
