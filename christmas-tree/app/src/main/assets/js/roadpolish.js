/* roadpolish.js — 도로 디테일 고급화
 *  · 도로 표지판(제한속도/방향 화살표/학교·곡선 주의) · 버스 정류장(지붕·벤치·노선 표지)
 *  · 횡단보도(얼룩말무늬) · 밤에 켜지는 반사 눈(캣아이)·가로등 불빛 웅덩이 · 도로변 반사 말뚝 줄 */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL||!window.ROADS) return;
var COL=window.COL, ROADS=window.ROADS, eyes=[];
function gy(x,z){ return window.GH?window.GH(x,z):0; }
function solid(x,z,r){ var q=COL.resolve(x,z,r); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.05; }
function tex(draw,w,h){ var c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); var t=new T.CanvasTexture(c); return t; }
function signTex(kind){ return tex(function(g,w,h){
  g.fillStyle='#fff'; g.fillRect(0,0,w,h);
  if(kind==='speed'){ g.fillStyle='#fff'; g.beginPath(); g.arc(w/2,h/2,w*0.46,0,7); g.fill(); g.lineWidth=w*0.1; g.strokeStyle='#d8372f'; g.stroke();
    g.fillStyle='#222'; g.font='bold '+w*0.38+'px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('30',w/2,h/2+2); }
  else if(kind==='school'){ g.fillStyle='#f4d03a'; g.fillRect(0,0,w,h); g.strokeStyle='#222'; g.lineWidth=6; g.strokeRect(5,5,w-10,h-10); g.font=w*0.55+'px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('🚸',w/2,h/2+2); }
  else if(kind==='curve'){ g.fillStyle='#f4d03a'; g.fillRect(0,0,w,h); g.strokeStyle='#222'; g.lineWidth=6; g.strokeRect(5,5,w-10,h-10); g.font=w*0.55+'px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('↪',w/2,h/2+2); }
  else { g.fillStyle='#2f7d4f'; g.fillRect(0,0,w,h); g.strokeStyle='#fff'; g.lineWidth=5; g.strokeRect(6,6,w-12,h-12); g.fillStyle='#fff'; g.font='bold '+w*0.3+'px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(kind==='bus'?'🚌':'➡',w/2,h/2+2); }
},96,96); }

G3.register('roadpolish',{
  build:function(G3){
    var g=new T.Group(); g.name='roadpolish'; G3.scene.add(g);
    var pole=G3.mat(0x8c9096,{roughness:0.5}), glassM=G3.mat(0xbfe3ee,{roughness:0.1,transparent:true,opacity:0.35}), roofM=G3.mat(0xd8453a,{roughness:0.6}), woodM=G3.mat(0x9b7348,{roughness:0.8}), white=G3.mat(0xf2f2ee,{roughness:0.9});
    var eyeMat=new T.MeshBasicMaterial({color:0xffe9a0,transparent:true,opacity:0}); eyeMat.fog=false;
    var eyeGeo=new T.CylinderGeometry(0.06,0.06,0.03,8), kinds=['speed','dir','school','curve','dir'];
    var sc=0;
    function dryXZ(x,z){ if(!window.COL||!COL.inWater||!COL.inWater(x,z)) return [x,z]; for(var r=0.5;r<12;r+=0.5) for(var a=0;a<360;a+=30){ var nx=x+Math.cos(a*Math.PI/180)*r, nz=z+Math.sin(a*Math.PI/180)*r; if(!COL.inWater(nx,nz)) return [nx,nz]; } return [x,z]; }
    function sign(x,z,kind,face){ var dq=dryXZ(x,z); x=dq[0]; z=dq[1];
      var gg=new T.Group(); gg.position.set(x,gy(x,z),z); gg.rotation.y=face;
      var p=new T.Mesh(new T.CylinderGeometry(0.04,0.04,1.7,6),pole); p.position.y=0.85; gg.add(p);
      var m=new T.Mesh(new T.PlaneGeometry(0.62,0.62),new T.MeshBasicMaterial({map:signTex(kind),side:T.DoubleSide})); m.position.set(0,1.62,0.05); gg.add(m);
      var back=new T.Mesh(new T.CircleGeometry(0.02,4),pole); gg.add(back); g.add(gg); COL.circle(x,z,0.16); }
    function busStop(x,z,face){ var dq=dryXZ(x,z); x=dq[0]; z=dq[1];
      var gg=new T.Group(); gg.position.set(x,gy(x,z),z); gg.rotation.y=face;
      var roof=new T.Mesh(new T.BoxGeometry(2.0,0.08,0.9),roofM); roof.position.y=1.9; gg.add(roof);
      [[-0.92,-0.4],[0.92,-0.4]].forEach(function(q){ var p=new T.Mesh(new T.BoxGeometry(0.06,1.9,0.06),pole); p.position.set(q[0],0.95,q[1]); gg.add(p); });
      var back=new T.Mesh(new T.BoxGeometry(1.84,1.2,0.04),glassM); back.position.set(0,1.1,-0.4); gg.add(back);
      var bench=new T.Mesh(new T.BoxGeometry(1.3,0.08,0.34),woodM); bench.position.set(0,0.5,-0.2); gg.add(bench);
      var sp=new T.Mesh(new T.CylinderGeometry(0.035,0.035,2.2,6),pole); sp.position.set(1.25,1.1,0.1); gg.add(sp);
      var st=new T.Mesh(new T.PlaneGeometry(0.5,0.5),new T.MeshBasicMaterial({map:signTex('bus'),side:T.DoubleSide})); st.position.set(1.25,2.0,0.1); gg.add(st);
      var lamp=new T.Mesh(new T.BoxGeometry(1.7,0.04,0.2),white); lamp.position.set(0,1.84,-0.25); lamp.material=new T.MeshBasicMaterial({color:0xfff2c0}); lamp.userData.lampy=1; gg.add(lamp); eyes.push(lamp);
      g.add(gg); (window.__RP_STOPS=window.__RP_STOPS||[]).push(gg); COL.circle(x-0.55,z,0.5); COL.circle(x+0.55,z,0.5); /* COL.box 는 (x,z,반폭,반깊이) — 예전엔 모서리 좌표를 넣어 거대한 벽이 생겼음 */ }
    function zebra(x,z,dx,dz,w){ // 도로 진행방향 (dx,dz)에 수직으로 줄무늬
      var nx=-dz, nz=dx, n=Math.floor(w/0.7);
      for(var i=-n/2;i<=n/2;i++){ var o=i*0.6, px=x+nx*o, pz=z+nz*o; var s=new T.Mesh(new T.PlaneGeometry(0.34,1.6),new T.MeshBasicMaterial({color:0xf0f0ea,transparent:true,opacity:0.92,polygonOffset:true,polygonOffsetFactor:-3}));
        s.rotation.order='YXZ'; s.rotation.x=-PI/2; s.rotation.y=Math.atan2(dx,dz); s.position.set(px,gy(px,pz)+0.075,pz); g.add(s); } }
    ROADS.forEach(function(r,ri){ var P=r.pts, acc=0, nextS=14+ri*5, nextB=60+ri*11, nextZ=34+ri*9, nextE=0, side=1;
      for(var i=0;i<P.length-1;i++){ var ax=P[i][0], az=P[i][1], bx=P[i+1][0], bz=P[i+1][1], L=Math.hypot(bx-ax,bz-az); if(L<1) continue; var dx=(bx-ax)/L, dz=(bz-az)/L, nx=-dz, nz=dx;
        for(var t=0;t<L;t+=0.5){ var d=acc+t, x=ax+dx*t, z=az+dz*t;
          if(d>=nextE){ nextE+=2.4; var ex=x, ez=z; if(!solid(ex,ez,0.3)){ var e=new T.Mesh(eyeGeo,eyeMat); e.position.set(ex,gy(ex,ez)+0.075,ez); g.add(e); } }
          if(d>=nextS){ nextS+=44; side=-side; var o=r.w/2+1.0, sx=x+nx*o*side, sz=z+nz*o*side; if(!solid(sx,sz,0.5)) sign(sx,sz,kinds[(sc++)%kinds.length],Math.atan2(-dx,-dz)*0+ (side>0?PI/2:-PI/2)+Math.atan2(dx,dz)*0); }
          if(d>=nextB){ nextB+=95; var o2=r.w/2+1.7, bx2=x+nx*o2, bz2=z+nz*o2, s=side; if(!solid(bx2,bz2,1.1)) busStop(bx2,bz2,Math.atan2(-nx,-nz)); }
          if(d>=nextZ){ nextZ+=70; zebra(x,z,dx,dz,r.w); } } acc+=L; } });
    this._eyeMat=eyeMat;
  },
  update:function(dt,G3){
    var n=G3.night(), k=Math.max(0,Math.min(1,(n-0.2)/0.5)); if(this._eyeMat) this._eyeMat.opacity=0.9*k;
  }
});
/* ── signfix: T2.plate 로 세운 독립 간판(window.SIGN_REG)을 월드가 다 지어진 뒤 길·물·가림 기준으로 바로잡는다 ──
 *  모듈이 간판을 지을 때는 물(waterround)·도로(citynet/layout_roads)가 아직 최종이 아니라서, 빌드 시 좌표만으로는
 *  ① 물 위에 뜨거나 ② 길 반대편을 보거나 ③ 앞이 막힌 간판이 생긴다. 여기서는 위반한 간판만 건드린다.
 *  - 건물 벽 간판(건물 상자 1.2m 안)·탈것 간판(userData.seats 조상)·기둥 달린 간판(userData.post)은 손대지 않는다.
 *  - 물 위: 기념물(그룹 원점) 쪽 마른 자리로 당긴다. 땅속: 바닥이 지면 위가 되게 올린다.
 *  - 길 반대편: 기념물 둘레를 돌며 길 쪽 자리를 찾아 옮기고 길을 향해 돌린다(없으면 제자리에서 돌린다).
 *  - 앞이 막힘: 4방위 중 읽을 자리가 있는 쪽으로 돌린다.   좌표는 전부 월드 상태(BLD_REG·ROADS2·COL)에서 계산한다. */
(function(){
  var segs=null, grid=null;
  function buildRoads(){ segs=[]; grid={}; (window.ROADS2||[]).forEach(function(rd){ if(!rd||rd.spur||!rd.pts) return; for(var i=0;i<rd.pts.length-1;i++){ var a=rd.pts[i], c=rd.pts[i+1]; segs.push([a[0],a[1],c[0],c[1],(rd.w||6)/2]); } });
    segs.forEach(function(s,i){ var x0=Math.min(s[0],s[2]), x1=Math.max(s[0],s[2]), z0=Math.min(s[1],s[3]), z1=Math.max(s[1],s[3]);
      for(var gx=Math.floor((x0-45)/40);gx<=Math.floor((x1+45)/40);gx++) for(var gz=Math.floor((z0-45)/40);gz<=Math.floor((z1+45)/40);gz++){ var k=gx+','+gz; (grid[k]||(grid[k]=[])).push(i); } }); }
  function nearRoad(x,z){ var l=grid[Math.floor(x/40)+','+Math.floor(z/40)]||[], bd=1e9, bp=null;
    for(var i=0;i<l.length;i++){ var s=segs[l[i]], vx=s[2]-s[0], vz=s[3]-s[1], L2=vx*vx+vz*vz||1, t=Math.max(0,Math.min(1,((x-s[0])*vx+(z-s[1])*vz)/L2)), px=s[0]+vx*t, pz=s[1]+vz*t, d=Math.hypot(px-x,pz-z)-s[4]; if(d<bd){ bd=d; bp=[px,pz]; } }
    return bp?{d:bd,x:bp[0],z:bp[1]}:null; }
  function free(x,z){ if(COL.inWater(x,z)) return false; var q=COL.resolve(x,z,0.4); return Math.abs(q[0]-x)+Math.abs(q[1]-z)<=0.25; }
  function frontFree(x,z,nx,nz){ var T4=[1.2,2.2,3.5,5]; for(var i=0;i<4;i++) if(free(x+nx*T4[i],z+nz*T4[i])) return true; return false; }
  function onWall(x,z){ var B=window.BLD_REG||[]; for(var i=0;i<B.length;i++){ var b=B[i]; if(isFinite(b.hw)&&isFinite(b.hd)&&Math.abs(x-b.x)<=b.hw+1.2&&Math.abs(z-b.z)<=b.hd+1.2) return true; } return false; }
  function wpos(o){ o.updateWorldMatrix(true,false); var e=o.matrixWorld.elements; return [e[12],e[13],e[14]]; }
  function wyaw(m){ m.updateWorldMatrix(true,false); var e=m.matrixWorld.elements; return Math.atan2(e[8],e[10]); }
  function shift(t,dx,dy,dz){ var p=wpos(t), v=new T.Vector3(p[0]+dx,p[1]+dy,p[2]+dz); t.parent.worldToLocal(v); t.position.copy(v); t.updateWorldMatrix(true,true); }
  function turnTo(t,m,W){ var C=wyaw(m), d=W-C; d=Math.atan2(Math.sin(d),Math.cos(d)); t.rotation.y+=d; t.updateWorldMatrix(true,true); }
  /* 물 깎기(waterround)가 정류장 건립 뒤에 끝나므로, 물 위에 선 정류장은 가까운 마른 자리(3m 안)로 옮기고 없으면 숨긴다 */
  function dryStops(){ (window.__RP_STOPS||[]).forEach(function(gg){ try{ if(gg.userData.dryChk) return; gg.userData.dryChk=1; var x=gg.position.x, z=gg.position.z; if(!COL.inWater(x,z)) return; for(var r=.5;r<=3;r+=.5) for(var a=0;a<360;a+=30){ var nx=x+Math.cos(a*Math.PI/180)*r, nz=z+Math.sin(a*Math.PI/180)*r; if(!COL.inWater(nx,nz)&&!COL.inWater(nx+1.3,nz)&&!COL.inWater(nx-1.3,nz)){ gg.position.x=nx; gg.position.z=nz; gg.position.y=GH(nx,nz); return; } } gg.visible=false; }catch(e){} }); }
  function fixSigns(st){ dryStops();
    var REG=window.SIGN_REG||[]; if(!REG.length||!window.COL) return; buildRoads(); var GHf=window.GH||function(){return 0;};
    G3.scene.updateMatrixWorld(true);
    REG.forEach(function(r){ try{ fixOne(r); }catch(e){ st.err=(st.err||0)+1; st.lastErr=String(e&&e.message||e); } });
    function fixOne(r){ var m=r.m; if(!m||!m.parent) return; var t=m.userData.pg||m; if(!t.parent) return; st.scanned++;
      for(var v=m.parent;v;v=v.parent) if(v.userData&&v.userData.seats){ st.veh++; return; }
      var e=m.matrixWorld.elements, wx=e[12], wy=e[13], wz=e[14], nl=Math.hypot(e[8],e[10]); if(nl<1e-3||Math.abs(e[9])>0.5*Math.hypot(e[8],e[9],e[10])) return;
      var nx=e[8]/nl, nz=e[10]/nl; if(onWall(wx,wz)){ st.wall++; return; }
      var ga=wpos(r.g), ax=ga[0], az=ga[2], h=r.h||0.5, did=false, ox=m.userData.ox!=null?m.userData.ox:wx, oz=m.userData.oz!=null?m.userData.oz:wz, off=Math.max(0.6,Math.min(3.5,wy-GHf(ox,oz)));
      function place(px,pz){ var gn=GHf(px,pz), dy=(gn+off)-wy; shift(t,px-wx,dy,pz-wz); wx=px; wz=pz; wy=gn+off; }
      // ① 물 위 → 가장 가까운 마른 자리(같은 반경이면 기념물 쪽)
      if(COL.inWater(wx,wz)){ var ok=false, bx0=wx, bz0=wz, px=0, pz=0;
        for(var rr=1;rr<=14&&!ok;rr+=1){ var bd2=1e9; for(var a=0;a<360;a+=20){ var x2=bx0+Math.cos(a*PI/180)*rr, z2=bz0+Math.sin(a*PI/180)*rr; if(!free(x2,z2)) continue; var dd=Math.hypot(x2-ax,z2-az); if(dd<bd2){ bd2=dd; px=x2; pz=z2; ok=true; } } }
        if(ok){ place(px,pz); st.dried++; did=true; } }
      // ② 땅속 → 바닥을 지면 위로
      var gh=GHf(wx,wz); if(wy+h/2<gh-0.05){ shift(t,0,gh+0.4+h/2-wy,0); wy=gh+0.4+h/2; st.lifted++; did=true; }
      // ③ 길 반대편: 가까운 길(30m)이 간판 뒤쪽이면 길 쪽 자리로(기념물 둘레) 옮기고 길을 향해 돌린다
      var elev0=(wy-h/2-GHf(wx,wz))>2, rd=nearRoad(wx,wz), turned=false, cn=[nx,nz];
      if(did){ var c2=wyaw(m); cn=[Math.sin(c2),Math.cos(c2)]; }
      if(rd&&rd.d<=30){ var tx=rd.x-wx, tz=rd.z-wz, tl=Math.hypot(tx,tz)||1, dot=(tx*cn[0]+tz*cn[1])/tl;
        if(dot<-0.5){ var d0=Math.hypot(wx-ax,wz-az), aR=Math.atan2(rd.z-az,rd.x-ax), best=null;
          if(!m.userData.post&&d0>1.2&&d0<=20){ for(var da=0;da<=180&&!best;da+=15) [da,-da].forEach(function(s2){ if(best) return; for(var dd=0;dd<=3&&!best;dd+=1){ var an=aR+s2*PI/180, rr2=d0+dd, px2=ax+Math.cos(an)*rr2, pz2=az+Math.sin(an)*rr2; if(!free(px2,pz2)) continue; var nr=nearRoad(px2,pz2), fx=nr?nr.x-px2:ax-px2, fz=nr?nr.z-pz2:az-pz2, fl=Math.hypot(fx,fz)||1; fx/=fl; fz/=fl; if(elev0||frontFree(px2,pz2,fx,fz)) best=[px2,pz2,fx,fz]; } }); }
          if(best){ place(best[0],best[1]); turnTo(t,m,Math.atan2(best[2],best[3])); st.moved++; }
          else { turnTo(t,m,Math.atan2(tx/tl,tz/tl)); st.turned++; }
          did=true; turned=true; } }
      // ④ 앞이 막힘: 읽을 자리가 있는 방위로 돌린다
      var elev=(wy-h/2-GHf(wx,wz))>2;   /* 높이 걸린 간판은 멀리서 읽으므로 '앞에 설 자리' 조건을 쓰지 않는다 */
      if(!turned&&!elev){ var c3=wyaw(m), cx=Math.sin(c3), cz=Math.cos(c3), facesRoad=rd&&rd.d<=30&&((rd.x-wx)*cx+(rd.z-wz)*cz)/(Math.hypot(rd.x-wx,rd.z-wz)||1)>0.5;
        if(!facesRoad&&!frontFree(wx,wz,cx,cz)){ var dirs=[[0,-1],[0,1],[1,0],[-1,0]]; for(var q=0;q<4;q++){ if(frontFree(wx,wz,dirs[q][0],dirs[q][1])){ turnTo(t,m,Math.atan2(dirs[q][0],dirs[q][1])); st.turned++; did=true; break; } } } }
      // ⑤ 허공: 바닥이 지면에서 3m 넘게 뜨고 뒤(1.2m)·아래(1.2m)에 받침이 없으면 지면(또는 아래 구조물)까지 기둥 두 개를 달아 준다
      if(!m.userData.post&&!m.userData.legs&&wy-h/2-GHf(wx,wz)>3){ var sup=false, c4=wyaw(m), ex=Math.sin(c4), ez=Math.cos(c4), RC=window.__sfRC||(window.__sfRC=new T.Raycaster()), P3=wpos(m), dist=null;
        function rcast(o,d,far,minD){ RC.camera=G3.camera; RC.set(new T.Vector3(o[0],o[1],o[2]),new T.Vector3(d[0],d[1],d[2])); RC.far=far; var hs=RC.intersectObjects(G3.scene.children,true); for(var q=0;q<hs.length;q++){ if(hs[q].object===m||hs[q].distance<minD) continue; var mt=hs[q].object.material; mt=Array.isArray(mt)?mt[0]:mt; if(mt&&mt.transparent&&mt.opacity<0.9) continue; return hs[q].distance; } return null; }
        var bk=rcast([P3[0]+ex*0.02,P3[1],P3[2]+ez*0.02],[-ex,0,-ez],1.2,0.06); if(bk!=null) sup=true;
        if(!sup){ dist=rcast([P3[0],P3[1]-h/2-0.02,P3[2]],[0,-1,0],40,0.0); if(dist!=null&&dist<=1.2) sup=true; if(dist==null) dist=wy-h/2-GHf(wx,wz); }
        if(!sup&&dist>1.2){ var lm=window.__sfLegMat||(window.__sfLegMat=G3.mat(0x7a5a38,{roughness:0.8})), lg=window.__sfLegGeo||(window.__sfLegGeo=new T.BoxGeometry(1,1,1)), hw2=(r.w||2)/2-0.2;
          [-1,1].forEach(function(sd){ var lgm=new T.Mesh(lg,lm); lgm.scale.set(0.09,dist+0.05,0.09); lgm.position.set(sd*hw2,-h/2-dist/2,-0.05); m.add(lgm); }); m.userData.legs=1; st.legs=(st.legs||0)+1; did=true; } }
      if(did) m.userData.signfixed=1; }
    st.runs++; }
  G3.register('signfix',{
    build:function(){ this.n=0; this.stat=window.SIGNFIX={scanned:0,veh:0,wall:0,dried:0,lifted:0,moved:0,turned:0,runs:0}; },
    update:function(dt){ if(this.stat.runs>=2) return; this.n++; var fin=this.n>12&&!this.fin&&(this.n>=90||(window.ROADSMOOTH&&ROADSMOOTH.done)); if(fin) this.fin=1;   /* 마무리는 도로가 확정되는 즉시(로딩 중) — 시작 뒤에 화면이 튀지 않게 */
      if(this.n===12||fin){ try{ if(this.n===12){ (window.SIGN_REG||[]).forEach(function(r){ try{ r.m.updateWorldMatrix(true,false); r.m.userData.ox=r.m.matrixWorld.elements[12]; r.m.userData.oz=r.m.matrixWorld.elements[14]; }catch(e){} }); } fixSigns(this.stat); }catch(e){ console.warn('[signfix]',e); } } }
  });
})();
})();
