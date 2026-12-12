/* waterfall.js — 🌊 호수 위 바위섬 폭포
 *  호수(waterround 가 둥글게 만든 큰 호수·항구 호수) 안에 높이 ~8m 의 바위 절벽 섬을 세우고, 그 앞면으로 물줄기가 떨어져 호수로 흘러 든다.
 *  · 웅덩이 = 호수 자체(이미 COL 물 + 수영 가능). 섬은 COL.circle 로 막아 위로 올라가거나 떨어질 수 없다(헤엄치며 둘러볼 수 있음).
 *  · 메시: 바위(정점색 병합 1) · 물줄기(스크롤 텍스처 1) · 물보라(Points 1) · 거품(1) = 폭포당 4 드로콜, 멀면 숨김.
 *  · 소리: 필터 잡음을 WebAudio 로. AudioContext 는 window.AudioContext(index.html 이 추적·백그라운드 정지)로 만들고, 멀어지면 suspend.
 *  · 미니맵: window.MINI_EXTRA 에 흰 점. 위치는 실행 시 물 반경·다리·고체를 검사해 목표 지점 근처 유효한 자리로 고른다. */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL) return;
var COL=window.COL;
var SPECS=[
  {id:'wf_harbor', name:'항구 호수 폭포', tx:166, tz:100, fx:166, fz:86},      // 항구 호수 동쪽 — 앞면이 남쪽(-z, 기본 카메라 쪽)을 향함
  {id:'wf_lake',   name:'큰 호수 폭포',   tx:106, tz:401, fx:106, fz:385}      // 큰 호수 동쪽 칸 — 앞면이 남쪽을 향함
];
var RR=8.0;   // 섬 중심에서 이 반경(m) 안이 전부 물이어야 한다(섬 4m + 헤엄 여유)

function solid(x,z){ var q=COL.resolve(x,z,0.5); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.05; }
function ringOK(x,z){
  if(!COL.inWater(x,z)||COL.onBridge(x,z)) return false;
  for(var r=3;r<=RR;r+=3) for(var a=0;a<20;a++){ var px=x+Math.cos(a/20*PI*2)*r, pz=z+Math.sin(a/20*PI*2)*r; if(!COL.inWater(px,pz)||COL.onBridge(px,pz)||solid(px,pz)) return false; }
  var B=window.BLD_REG||[]; for(var i=0;i<B.length;i++){ var b=B[i]; if(isFinite(b.hw)&&Math.abs(x-b.x)<b.hw+RR&&Math.abs(z-b.z)<b.hd+RR) return false; }
  return true; }
function findSite(s){ for(var d=0; d<=18; d+=2){ var n=d?Math.ceil(d*PI*2/2.5):1; for(var k=0;k<n;k++){ var a=k/n*PI*2, x=s.tx+Math.cos(a)*d, z=s.tz+Math.sin(a)*d; if(ringOK(x,z)) return [x,z]; } } return null; }

/* 정점색 병합 빌더 */
function Merger(){ this.p=[]; this.c=[]; this.seed=7; }
Merger.prototype.rnd=function(){ this.seed=(this.seed*16807)%2147483647; return this.seed/2147483647; };
Merger.prototype.ico=function(x,y,z,sx,sy,sz,col,rotSeed){
  var g=new T.IcosahedronGeometry(1,0), m=new T.Matrix4(), q=new T.Quaternion().setFromEuler(new T.Euler(rotSeed*1.3,rotSeed*2.1,rotSeed*0.7)), c=new T.Color(col), pa=g.attributes.position.array, v=new T.Vector3();
  m.compose(new T.Vector3(x,y,z),q,new T.Vector3(sx,sy,sz));
  for(var t=0;t<pa.length;t+=9){ var sh=0.82+0.3*this.rnd(); for(var k=0;k<3;k++){ v.set(pa[t+k*3],pa[t+k*3+1],pa[t+k*3+2]).applyMatrix4(m); this.p.push(v.x,v.y,v.z); this.c.push(c.r*sh,c.g*sh,c.b*sh); } }
};
Merger.prototype.geo=function(){ var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('color',new T.Float32BufferAttribute(this.c,3)); g.computeVertexNormals(); return g; };

function streakTex(){
  var cv=document.createElement('canvas'); cv.width=64; cv.height=256; var g=cv.getContext('2d');
  g.fillStyle='rgba(190,225,250,0.42)'; g.fillRect(0,0,64,256);
  for(var i=0;i<22;i++){ var x=Math.random()*64, w=1.5+Math.random()*4, y=Math.random()*256, h=40+Math.random()*120; g.fillStyle='rgba(255,255,255,'+(0.45+Math.random()*0.5)+')'; g.fillRect(x,y,w,h); if(y+h>256) g.fillRect(x,y-256,w,h); }
  var t=new T.CanvasTexture(cv); t.wrapS=t.wrapT=T.RepeatWrapping; return t; }
function foamTex(){
  var cv=document.createElement('canvas'); cv.width=cv.height=128; var g=cv.getContext('2d'), gr=g.createRadialGradient(64,64,6,64,64,62); gr.addColorStop(0,'rgba(255,255,255,0.9)'); gr.addColorStop(0.55,'rgba(235,248,255,0.45)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128);
  g.strokeStyle='rgba(255,255,255,0.7)'; g.lineWidth=2; for(var r=18;r<=58;r+=14){ g.beginPath(); g.arc(64,64,r,0,PI*2); g.stroke(); }
  for(var i=0;i<26;i++){ var a=Math.random()*PI*2, d=10+Math.random()*44; g.fillStyle='rgba(255,255,255,'+(0.4+Math.random()*0.4)+')'; g.beginPath(); g.arc(64+Math.cos(a)*d,64+Math.sin(a)*d,2+Math.random()*4,0,PI*2); g.fill(); }
  return new T.CanvasTexture(cv); }
function softTex(){
  var cv=document.createElement('canvas'); cv.width=cv.height=64; var g=cv.getContext('2d'), gr=g.createRadialGradient(32,32,2,32,32,30); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64); return new T.CanvasTexture(cv); }

/* 물줄기 판: 위(y=8.1)에서 아래(y=0.25)로 뻗으며 바위 앞면을 따라 비스듬히 나온다 */
function sheetGeo(){
  var N=8, pos=[], uv=[], idx=[], yTop=8.1, yBot=0.25;
  for(var i=0;i<=N;i++){ var f=i/N, y=yTop+(yBot-yTop)*f, z=0.95+(8.0-y)/7.8*1.95, w=1.15+(yTop-y)*0.07; pos.push(-w,y,z, w,y,z); uv.push(0,3*(1-f), 1,3*(1-f)); }
  for(var j=0;j<N;j++){ var a=j*2; idx.push(a,a+1,a+2, a+1,a+3,a+2); }
  var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(idx); return g; }

var FALLS=[], TEX=null, AC=null, noiseGain=null, quietT=0;

function buildOne(G,spec,root,siteIn){
  var site=siteIn||findSite(spec); if(!site) return null; var bank=!!spec.bank;
  var cx=site[0], cz=site[1], fx=spec.fx-cx, fz=spec.fz-cz, yaw=Math.atan2(fx,fz);
  var grp=new T.Group(); grp.position.set(cx,0,cz); grp.rotation.y=yaw; grp.name=spec.id; root.add(grp);
  var M=new Merger(); M.seed=Math.round(cx*3+cz*7)%2147483000+11;
  /* 바위 절벽(4단) + 곁바위 + 이끼 지붕 */
  M.ico(0,1.6,-0.3, 3.3,2.1,2.7, 0x8a8478,1); M.ico(0.2,4.0,-0.7, 2.7,2.3,2.2, 0x7f7a70,2); M.ico(0,6.4,-1.0, 2.3,2.2,1.9, 0x8e8878,3); M.ico(0,8.0,-1.1, 2.0,0.95,1.6, 0x6aa04a,4);
  M.ico(-2.7,1.1,0.1, 1.7,1.4,1.8, 0x7a756b,5); M.ico(2.8,1.0,-0.1, 1.6,1.3,1.7, 0x847e72,6); M.ico(-1.9,0.6,2.2, 1.0,0.7,1.0, 0x8e8878,7); M.ico(2.1,0.5,2.5, 0.9,0.6,0.9, 0x7f7a70,8);
  M.ico(0,0.25,-2.4, 2.8,0.9,1.3, 0x777166,9); M.ico(-1.2,8.7,-0.9, 0.7,0.7,0.7, 0x5a9a44,10); M.ico(1.0,8.8,-1.3, 0.55,0.8,0.55, 0x4d8c3c,11);
  var mr=G.mat(0xffffff,{roughness:1}); mr.vertexColors=true; var rock=new T.Mesh(M.geo(),mr); rock.name=spec.id+'_rock'; grp.add(rock);
  /* 물줄기 */
  if(!TEX) TEX={streak:streakTex(),foam:foamTex(),soft:softTex()};
  var ts=TEX.streak.clone(); ts.needsUpdate=true; ts.wrapS=ts.wrapT=T.RepeatWrapping;
  var sm=new T.MeshBasicMaterial({map:ts,color:0xe4f4ff,transparent:true,opacity:0.88,depthWrite:false,side:T.DoubleSide});
  var sheet=new T.Mesh(sheetGeo(),sm); sheet.renderOrder=3; sheet.name=spec.id+'_sheet'; grp.add(sheet);
  /* 거품·파문 */
  var fm=new T.MeshBasicMaterial({map:TEX.foam,color:0xffffff,transparent:true,opacity:0.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-40,polygonOffsetUnits:-40});
  var foam=new T.Mesh(new T.PlaneGeometry(bank?6:9,bank?5:7),fm); foam.rotation.x=-PI/2; foam.position.set(0,0.2,bank?5.0:4.0); foam.renderOrder=2; foam.name=spec.id+'_foam'; grp.add(foam);
  /* 물보라 */
  var NP=34, pp=new Float32Array(NP*3), ph=[]; for(var i=0;i<NP;i++) ph.push([Math.random(),Math.random(),Math.random()]);
  var pg=new T.BufferGeometry(); pg.setAttribute('position',new T.BufferAttribute(pp,3));
  var pm=new T.PointsMaterial({size:0.9,map:TEX.soft,color:0xf2fbff,transparent:true,opacity:0.4,depthWrite:false,sizeAttenuation:true});
  var mist=new T.Points(pg,pm); mist.frustumCulled=false; mist.renderOrder=4; mist.name=spec.id+'_mist'; grp.add(mist);
  /* 충돌: 섬 전체를 막는다(위로 못 올라감) */
  var ox=-Math.sin(yaw)*0.3, oz=-Math.cos(yaw)*0.3; COL.circle(cx+ox,cz+oz,4.0);
  (window.WORLD_RESERVE=window.WORLD_RESERVE||[]).push([cx,cz,bank?6:RR]);
  (window.MINI_EXTRA=window.MINI_EXTRA||[]).push({px:cx,pz:cz,r:2.4,color:'#ffffff'});
  return {spec:spec,x:cx,z:cz,yaw:yaw,grp:grp,ts:ts,foam:foam,fm:fm,mist:mist,pp:pp,ph:ph,NP:NP,pm:pm};
}

/* 폭포 소리 그래프(잡음 → 대역통과 → 저역통과 → 게인). 실시간/오프라인 컨텍스트 모두에서 쓴다. */
function makeNoise(ctx,dest){
  var len=ctx.sampleRate*2, buf=ctx.createBuffer(1,len,ctx.sampleRate), d=buf.getChannelData(0), b=0;
  for(var i=0;i<len;i++){ var w=Math.random()*2-1; b=0.86*b+0.14*w; d[i]=w*0.35+b*2.2; }
  var src=ctx.createBufferSource(); src.buffer=buf; src.loop=true;
  var bp=ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=900; bp.Q.value=0.35;
  var lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=3200;
  var gn=ctx.createGain(); gn.gain.value=0; src.connect(bp); bp.connect(lp); lp.connect(gn); gn.connect(dest||ctx.destination); src.start(); return {src:src,gain:gn}; }
function audio(f,dist){
  var g=dist<42?Math.pow(1-dist/42,2)*0.2:0;
  if(!AC){ if(g<0.004) return; if(window.navigator.userActivation&&!navigator.userActivation.hasBeenActive) return; if(document.hidden) return;
    try{ AC=new (window.AudioContext||window.webkitAudioContext)(); noiseGain=makeNoise(AC).gain; }catch(e){ AC=null; return; } }
  if(g>0.004){ quietT=0; if(AC.state==='suspended'&&!document.hidden){ try{ AC.resume(); }catch(e){} } }
  else if(AC.state==='running'){ quietT+=f; if(quietT>3){ try{ AC.suspend(); }catch(e){} } }
  if(noiseGain) noiseGain.gain.setTargetAtTime(g,AC.currentTime,0.25);
}

/* 육지 폭포: 하천 상류 쪽 둑에서 도로·고체·건물과 겹치지 않는 자리를 찾는다(도로가 다 깔린 뒤 첫 update 에서 1회) */
var LAND=null, landDone=false;
function roadSegs(){ var S=[]; (window.ROADS2||[]).forEach(function(r){ var P=r.pts; for(var i=0;i<P.length-1;i++) S.push([P[i][0],P[i][1],P[i+1][0],P[i+1][1],r.w/2]); }); return S; }
function roadD(S,x,z){ var m=1e9; for(var i=0;i<S.length;i++){ var s=S[i]; if(Math.min(s[0],s[2])-x>25||x-Math.max(s[0],s[2])>25||Math.min(s[1],s[3])-z>25||z-Math.max(s[1],s[3])>25) continue; var dx=s[2]-s[0], dz=s[3]-s[1], t=((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz||1); t=Math.max(0,Math.min(1,t)); var d=Math.hypot(x-(s[0]+t*dx),z-(s[1]+t*dz))-s[4]; if(d<m) m=d; } return m; }
function solidD(x,z,R){ for(var r=0;r<=R;r+=1.5){ for(var a=0;a<(r?16:1);a++){ var px=x+Math.cos(a/16*PI*2)*r, pz=z+Math.sin(a/16*PI*2)*r; if(COL.inWater(px,pz)) continue; if(solid(px,pz)) return r; } } return R; }
function findBank(){
  var RV=window.RIVER; if(!RV||!RV.P||!window.ROADS2||!window.ROADS2.length) return null;
  var S=roadSegs(), B=window.BLD_REG||[], best=null, P=RV.P, g=window.GH||function(){return 0;};
  for(var i=Math.floor(P.length*0.5); i<P.length-3; i++){ var q=P[i], tx=P[i+1][0]-P[i-1][0], tz=P[i+1][1]-P[i-1][1], L=Math.hypot(tx,tz)||1, n=[-tz/L,tx/L], hw=RV.hw[i]||5;
    for(var sd=-1; sd<=1; sd+=2) for(var off=hw+3.2; off<=hw+8; off+=1.2){ var x=q[0]+n[0]*sd*off, z=q[1]+n[1]*sd*off;
      if(COL.inWater(x,z)||COL.onBridge(x,z)) continue;
      var rd=roadD(S,x,z), sdist=solidD(x,z,6); if(rd<4.5||sdist<6) continue;
      var bad=false; for(var b=0;b<B.length;b++){ var bb=B[b]; if(isFinite(bb.hw)&&Math.abs(x-bb.x)<bb.hw+6&&Math.abs(z-bb.z)<bb.hd+6){ bad=true; break; } } if(bad) continue;
      var lo=1e9,hi=-1e9; for(var a=0;a<8;a++){ var gg=g(x+Math.cos(a*0.785)*4,z+Math.sin(a*0.785)*4); lo=Math.min(lo,gg); hi=Math.max(hi,gg); } if(hi-lo>0.35) continue;
      var fx=q[0]-x, fz=q[1]-z, fl=Math.hypot(fx,fz); var wx=x+fx/fl*(off-hw+1.5), wz=z+fz/fl*(off-hw+1.5); if(!COL.inWater(x+fx/fl*(off-hw+3.2),z+fz/fl*(off-hw+3.2))) continue;
      var sc=Math.min(rd,12)+Math.min(sdist,6); if(!best||sc>best.sc) best={sc:sc,x:x,z:z,fx:q[0],fz:q[1],rd:rd}; } }
  return best; }

G3.register('waterfall',{
  build:function(G){
    var root=new T.Group(); root.name='waterfall'; G.scene.add(root); this._root=root;
    SPECS.forEach(function(s){ var w=buildOne(G,s,root); if(w) FALLS.push(w); });
    window.WATERFALLS=FALLS.map(function(w){ return {id:w.spec.id,name:w.spec.name,x:w.x,z:w.z,yaw:w.yaw}; });
  },
  update:function(dt,G){
    var st=G.state(), hub=st.MODE==='hub', P=st.P; if(this._root) this._root.visible=hub;
    if(!landDone&&window.RIVER&&window.ROADS2&&window.ROADS2.length&&(this._n=(this._n||0)+1)>30){ landDone=true;
      try{ var bk=findBank(); if(bk){ var w=buildOne(G,{id:'wf_river',name:'하천 상류 폭포',bank:true,fx:bk.fx,fz:bk.fz},this._root,[bk.x,bk.z]); if(w){ FALLS.push(w); LAND=w; window.WATERFALLS=FALLS.map(function(q){ return {id:q.spec.id,name:q.spec.name,x:q.x,z:q.z,yaw:q.yaw}; }); } } }catch(e){ console.warn('[waterfall] land',e); }
      try{ var RV=window.RIVER, ME=(window.MINI_EXTRA=window.MINI_EXTRA||[]); RV.P.forEach(function(q,i){ ME.push({px:q[0],pz:q[1],r:Math.max(2.6,(RV.hw[i]||4)*0.9),color:'rgba(94,160,214,0.9)'}); }); window.__riverMini=RV.P.length; }catch(e){} }
    if(!hub||!P){ audio(dt,1e9); return; }
    var t=performance.now()/1000, near=1e9;
    for(var k=0;k<FALLS.length;k++){ var w=FALLS[k], d=Math.hypot(P.px-w.x,P.pz-w.z); if(d<near) near=d;
      var vis=d<150; w.grp.visible=vis; if(!vis) continue;
      w.ts.offset.y=(t*0.85)%1; w.ts.offset.x=Math.sin(t*0.7+k)*0.03;
      w.fm.opacity=0.72+0.18*Math.sin(t*2.3+k); var sc=1+0.06*Math.sin(t*1.7+k*2); w.foam.scale.set(sc,sc,1);
      if(d<70){ for(var i=0;i<w.NP;i++){ var p=w.ph[i], u=(t*0.28+p[0])%1; w.pp[i*3]=(p[1]-0.5)*(2.6+u*3.2); w.pp[i*3+1]=0.35+u*3.4; w.pp[i*3+2]=2.9+p[2]*1.6+u*1.6; } w.mist.geometry.attributes.position.needsUpdate=true; w.pm.opacity=0.4*Math.max(0.1,Math.min(1,(d-4)/12));
      }
      w.mist.visible=d<70; }
    audio(dt,near);
  }
});
/* 🌾 호안 장식: waterround 가 만든 호수 윤곽(WATERROUND_LAKES: 타원+반경 변화)을 따라 갈대(물가 안쪽)·모래 둔덕·바위(물가 바깥)를
 *  InstancedMesh 2개(드로콜 2)로 깐다. 도로·다리·부두·고체·건물·하천 입구(물이 이어지는 곳)는 피한다. */
G3.register('lakeshore',{
  build:function(G){ this._G=G; this._n=0; },
  update:function(dt,G){
    if(this._done){ if(this._root) this._root.visible=G.state().MODE==='hub'; return; }
    if(!window.WATERROUND_LAKES||!window.ROADS2||!window.ROADS2.length||++this._n<40) return; this._done=true;
    var lakes=window.WATERROUND_LAKES, S=roadSegs(), B=window.BLD_REG||[], gh=window.GH||function(){return 0;};
    var reeds=[], rocks=[], seed=12345; function rnd(){ seed=(seed*16807)%2147483647; return seed/2147483647; }
    function busy(x,z,m){ for(var b=0;b<B.length;b++){ var bb=B[b]; if(isFinite(bb.hw)&&Math.abs(x-bb.x)<bb.hw+m&&Math.abs(z-bb.z)<bb.hd+m) return true; } return false; }
    lakes.forEach(function(L){
      var per=Math.PI*(L.ea+L.eb), N=Math.round(per/2.0);
      for(var k=0;k<N;k++){ var th=k/N*PI*2+(rnd()-0.5)*0.03, r=L.rad(th), bx=L.cx+L.ea*r*Math.cos(th), bz=L.cz+L.eb*r*Math.sin(th), nx=Math.cos(th)/L.ea, nz=Math.sin(th)/L.eb, nl=Math.hypot(nx,nz); nx/=nl; nz/=nl;
        var inX=bx-nx*0.9, inZ=bz-nz*0.9, outX=bx+nx*1.6, outZ=bz+nz*1.6;
        if(!COL.inWater(inX,inZ)||COL.inWater(outX,outZ)||COL.onBridge(outX,outZ)||COL.onBridge(inX,inZ)) continue;   // 호수 가장자리가 아닌 곳(하천 입구·부두·다리) 제외
        if(roadD(S,outX,outZ)<2.2||busy(outX,outZ,1.5)) continue;
        // 갈대: 물 안쪽 0.3~1.0m, 3~5포기 한 무더기(약 2/3 구간)
        if(rnd()<0.62){ var cnt=3+((rnd()*3)|0), d0=0.3+rnd()*0.7; for(var q=0;q<cnt;q++){ var rx=bx-nx*(d0+rnd()*0.5)+(-nz)*(q-1)*0.28, rz=bz-nz*(d0+rnd()*0.5)+nx*(q-1)*0.28; if(COL.inWater(rx,rz)&&!solid(rx,rz)) reeds.push([rx,0.04,rz,0.8+rnd()*0.7,rnd()]); } }
        // 모래 둔덕(밖 0.7~1.3m) 또는 바위(밖 0.3~1.0m)
        var m=rnd(); if(m<0.5){ var ox=bx+nx*(0.7+rnd()*0.6), oz=bz+nz*(0.7+rnd()*0.6); if(!solid(ox,oz)&&!COL.inWater(ox,oz)&&roadD(S,ox,oz)>1.6) rocks.push([ox,gh(ox,oz),oz,1.0+rnd()*0.9,0,rnd()]); }
        else if(m<0.68){ var rx2=bx+nx*(0.3+rnd()*0.7), rz2=bz+nz*(0.3+rnd()*0.7); if(!solid(rx2,rz2)&&!COL.inWater(rx2,rz2)&&roadD(S,rx2,rz2)>1.6) rocks.push([rx2,gh(rx2,rz2),rz2,0.35+rnd()*0.45,1,rnd()]); } }
    });
    var T_=window.THREE, root=new T_.Group(); root.name='lakeshore'; G.scene.add(root); this._root=root;
    var rg=new T_.ConeGeometry(0.1,1.3,4); rg.translate(0,0.65,0);
    var rm=new T_.InstancedMesh(rg,G.mat(0xffffff,{roughness:0.9}),Math.max(1,reeds.length)); rm.frustumCulled=false; rm.name='lakeshore_reeds';
    var m4=new T_.Matrix4(), qt=new T_.Quaternion(), e=new T_.Euler(), c=new T_.Color();
    reeds.forEach(function(r,i){ e.set((r[4]-0.5)*0.18,r[4]*6.28,(r[4]-0.5)*0.18); qt.setFromEuler(e); m4.compose(new T_.Vector3(r[0],r[1],r[2]),qt,new T_.Vector3(1,r[3],1)); rm.setMatrixAt(i,m4); c.setHex(0x6c8a3c).lerp(new T_.Color(0xb0a050),r[4]*0.55); rm.setColorAt(i,c); });
    rm.count=reeds.length; rm.instanceMatrix.needsUpdate=true; if(rm.instanceColor) rm.instanceColor.needsUpdate=true; root.add(rm);
    var kg=new T_.IcosahedronGeometry(1,0), km=new T_.InstancedMesh(kg,G.mat(0xffffff,{roughness:1}),Math.max(1,rocks.length)); km.frustumCulled=false; km.name='lakeshore_rocks';
    rocks.forEach(function(r,i){ e.set(r[5]*3,r[5]*6.28,r[5]*2); qt.setFromEuler(e); var sc=r[3]; if(r[4]===0){ m4.compose(new T_.Vector3(r[0],r[1]+0.02,r[2]),new T_.Quaternion().setFromEuler(new T_.Euler(0,r[5]*6.28,0)),new T_.Vector3(sc*1.2,0.22*sc,sc*0.9)); c.setHex(0xe6d6a2).lerp(new T_.Color(0xd2c08a),r[5]); }
      else { m4.compose(new T_.Vector3(r[0],r[1]+r[3]*0.25,r[2]),qt,new T_.Vector3(sc,sc*0.7,sc*0.9)); c.setHex(0x8a8478).lerp(new T_.Color(0x6e6a60),r[5]); } km.setMatrixAt(i,m4); km.setColorAt(i,c); });
    km.count=rocks.length; km.instanceMatrix.needsUpdate=true; if(km.instanceColor) km.instanceColor.needsUpdate=true; root.add(km);
    window.__lakeshore={reeds:reeds.length,rocks:rocks.length};
  }
});
window.WATERFALL={specs:SPECS,list:FALLS,makeNoise:makeNoise};
})();
