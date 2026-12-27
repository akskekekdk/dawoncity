/* balloon.js — 🎈 애드벌룬(열기구) 하늘 여행.  타는 곳에서 "열기구 타기" → 하늘로 올라 월드를 날아다님 → "내리기"로 자동 귀환·착륙 */
(function(){
  var PI=Math.PI;
  var BAL=window.BALLOON={riding:false,x:0,z:0,alt:0,vx:0,vz:0,landing:false,pad:{x:15,z:-5,r:2.8},_t:0,seen:{}};
  var REGIONS=[
    ['여수 바다 위예요. 보트와 고래가 작게 보여요 🐋',function(x,z){return x>8&&z>180;}],
    ['산 위를 지나가요. 눈 덮인 봉우리가 가까워요 🏔️',function(x,z){return x<-8&&z>175;}],
    ['삼성 DSR·A·B·C 타워 위예요. 불 켜진 창이 많네요 💡',function(x,z){return Math.abs(x-13)<22&&z>170&&z<215;}],
    ['동탄 호수공원 위예요. 호수가 반짝여요 🦆',function(x,z){return x>34&&z>84&&z<172;}],
    ['성균관대와 연구실 쪽이에요 🎓',function(x,z){return x<-12&&z>90&&z<160;}],
    ['사막 사구와 붉은 메사가 보여요 🏜️',function(x,z){return x<-40&&z>10&&z<100;}],
    ['아기자기한 마을 위예요 🏘️',function(x,z){return Math.abs(x)<30&&z<80;}]
  ];
  var TOWNB={minX:-66,maxX:66,minZ:-14,maxZ:336};
  function tb(){ try{ var t=G3.state().TOWN; if(t&&t.maxX>TOWNB.maxX) return {minX:t.minX+6,maxX:t.maxX-6,minZ:t.minZ+6,maxZ:t.maxZ-6}; }catch(e){} return TOWNB; }   // 새 월드 경계(예전엔 ±66m 에 보이지 않는 벽)
  function toast(t){ try{ if(window.showToast) showToast(t); }catch(e){} }
  BAL.seats=function(P,M3,D3){ var y=BAL.alt+0.42+Math.sin(BAL._t*1.7)*0.04; P.seat={x:BAL.x+0.28,y:y,z:BAL.z}; M3.seat={x:BAL.x-0.28,y:y,z:BAL.z}; D3.seat={x:BAL.x,y:y+0.1,z:BAL.z-0.34}; P.px=BAL.x; P.pz=BAL.z; M3.px=BAL.x-0.28; M3.pz=BAL.z; D3.px=BAL.x; D3.pz=BAL.z-0.34; };
  BAL.board=function(P,M3,D3){ if(BAL.riding) return; BAL.riding=true; BAL.landing=false; BAL.x=BAL.pad.x; BAL.z=BAL.pad.z; BAL.alt=0; BAL.vx=BAL.vz=0; BAL.seen={}; P.vx=P.vz=0; P.moving=M3.moving=D3.moving=false; BAL.seats(P,M3,D3); toast('🎈 열기구가 떠올라요! 조이스틱으로 날아다녀요'); };
  BAL.land=function(){ if(BAL.riding&&!BAL.landing){ BAL.landing=true; toast('🛬 착륙장으로 돌아가요'); } };
  BAL.finish=function(P,M3,D3){ BAL.riding=false; BAL.landing=false; BAL.alt=0; P.seat=M3.seat=D3.seat=null; window.CAM_Y=0; P.px=BAL.pad.x; P.pz=BAL.pad.z-2.2; M3.px=P.px-.7; M3.pz=P.pz-.2; D3.px=P.px+.6; D3.pz=P.pz-.5; P.vx=P.vz=0; BAL.vx=BAL.vz=0; P.moving=M3.moving=D3.moving=false; toast('🎈 즐거운 하늘 여행이었어요!'); };
  BAL.drive=function(dt,joy,P,M3,D3){
    if(dt>.1) dt=.1; BAL._t+=dt;
    var mag=joy.active?Math.hypot(joy.dx,joy.dy):0, SP=7, tvx=0, tvz=0;
    if(BAL.landing){ var dx=BAL.pad.x-BAL.x, dz=BAL.pad.z-BAL.z, d=Math.hypot(dx,dz); if(d>1.2){ tvx=dx/d*Math.min(SP,d*1.2+1); tvz=dz/d*Math.min(SP,d*1.2+1); }
      var want=d>6?Math.max(BAL.alt,10):(d>1.5?Math.max(0,d*1.6):0); if(d<=1.6) want=0;
      BAL.alt+=Math.max(-3.2*dt,Math.min(3.2*dt,want-BAL.alt)); if(BAL.alt<=0.05&&d<2){ BAL.finish(P,M3,D3); return; } }
    else { if(mag>.1){ tvx=-joy.dx*SP*Math.min(1,mag*1.1); tvz=-joy.dy*SP*Math.min(1,mag*1.1); }
      var target=26; BAL.alt+=Math.max(-3*dt,Math.min(3*dt,target-BAL.alt)); }
    var k=Math.min(1,dt*1.6); BAL.vx+=(tvx-BAL.vx)*k; BAL.vz+=(tvz-BAL.vz)*k;
    var TB=tb(); BAL.x=Math.max(TB.minX,Math.min(TB.maxX,BAL.x+BAL.vx*dt)); BAL.z=Math.max(TB.minZ,Math.min(TB.maxZ,BAL.z+BAL.vz*dt));
    window.CAM_Y=BAL.alt; BAL.seats(P,M3,D3); P.vx=BAL.vx; P.vz=BAL.vz; P.moving=false; P.dir=BAL.vx>.3?-1:(BAL.vx<-.3?1:P.dir);
    if(BAL.alt>12&&!BAL.landing){ for(var i=0;i<REGIONS.length;i++){ if(!BAL.seen[i]&&REGIONS[i][1](BAL.x,BAL.z)){ BAL.seen[i]=1; toast(REGIONS[i][0]); break; } } }
  };
  var env=null, basket=null, root=null;
  G3.register('balloon',{
    build:function(G){
      var T=G.THREE; root=new T.Group(); root.name='balloon'; G.scene.add(root);
      // 착륙장 후보 중 막히지 않은 곳
      var cand=[[15,-5],[-15,-5],[25,5],[-25,8],[8,-9]];
      for(var i=0;i<cand.length;i++){ var c=cand[i], q=COL.resolve(c[0],c[1],3.2); if(Math.abs(q[0]-c[0])+Math.abs(q[1]-c[1])<0.05){ BAL.pad.x=c[0]; BAL.pad.z=c[1]; break; } }
      var px=BAL.pad.x, pz=BAL.pad.z, gh=window.GH?GH(px,pz):0;
      // 이륙장 바닥판 + 안내 표지
      var padM=new T.Mesh(new T.CylinderGeometry(3.1,3.1,0.1,28),G.mat(0xd9c9a0)); padM.position.set(px,gh+0.05,pz); root.add(padM);
      var ring=new T.Mesh(new T.TorusGeometry(2.7,0.07,6,36),G.mat(0xe85d75)); ring.rotation.x=PI/2; ring.position.set(px,gh+0.12,pz); root.add(ring);
      // 풍선(줄무늬 구) — 캔버스 텍스처
      var cv=document.createElement('canvas'); cv.width=512; cv.height=256; var x=cv.getContext('2d'); var cols=['#e8453f','#fff6e8','#f2b632','#fff6e8','#3fa0e8','#fff6e8'];
      for(var s=0;s<12;s++){ x.fillStyle=cols[s%6]; x.fillRect(s*512/12,0,512/12+1,256); }
      x.fillStyle='rgba(255,255,255,.92)'; x.fillRect(0,100,512,56); x.fillStyle='#d8413f'; x.font='900 44px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('🎈 하늘 여행 SKY TRIP 🎈',256,129);
      var tex=new T.CanvasTexture(cv); if(T.sRGBEncoding) tex.encoding=T.sRGBEncoding; tex.wrapS=T.RepeatWrapping;
      var em=G.curveMat(new T.MeshStandardMaterial({map:tex,roughness:0.7}));
      env=new T.Group(); var sph=new T.Mesh(new T.SphereGeometry(1.9,28,22),em); sph.scale.set(1,1.18,1); sph.position.y=3.6; env.add(sph);
      var nose=new T.Mesh(new T.ConeGeometry(0.62,0.9,18),G.mat(0xe8453f)); nose.rotation.x=PI; nose.position.y=1.5; env.add(nose);
      basket=new T.Group(); var bk=new T.Mesh(new T.BoxGeometry(1.2,0.55,1.0),G.mat(0xb98a55)); bk.position.y=0.28; basket.add(bk);
      var rim=new T.Mesh(new T.BoxGeometry(1.28,0.08,1.08),G.mat(0x8a6238)); rim.position.y=0.58; basket.add(rim);
      [[-.55,.45],[.55,.45],[-.55,-.45],[.55,-.45]].forEach(function(p){ var rope=new T.Mesh(new T.CylinderGeometry(0.012,0.012,0.7,4),G.mat(0x6a5a40)); rope.position.set(p[0]*0.8,0.95,p[1]*0.8); rope.rotation.z=-p[0]*0.2; rope.rotation.x=p[1]*0.2; basket.add(rope); });
      if(window.BOATMODEL){ basket=BOATMODEL.balloon(tex); env=basket.userData.env; } else { env.position.y=0; env.scale.set(0.55,0.55,0.55); basket.add(env); } root.add(basket); basket.position.set(px,gh+0.1,pz);
      // 표지판
      var sc=document.createElement('canvas'); sc.width=320; sc.height=110; var sx=sc.getContext('2d'); sx.fillStyle='#e8453f'; sx.fillRect(0,0,320,110); sx.fillStyle='#fff'; sx.font='900 38px sans-serif'; sx.textAlign='center'; sx.textBaseline='middle'; sx.fillText('🎈 열기구 타는 곳',160,56);
      var st=new T.CanvasTexture(sc); if(T.sRGBEncoding) st.encoding=T.sRGBEncoding; var sm=new T.Mesh(new T.PlaneGeometry(2,0.69),G.curveMat(new T.MeshBasicMaterial({map:st,side:T.DoubleSide}))); sm.position.set(px+2.9,gh+1.5,pz-2.0); sm.rotation.y=PI; root.add(sm);
      var pole=new T.Mesh(new T.CylinderGeometry(0.04,0.04,1.5,6),G.mat(0x6a5a40)); pole.position.set(px+2.9,gh+0.75,pz-2.0); root.add(pole);
      BAL.dock=BAL.pad; BAL.padGh=gh;
    },
    update:function(dt,G){ if(!basket) return; var gh=BAL.padGh||0, ox=root.position.x, oy=root.position.y, oz=root.position.z;   // root 가 안전한 자리로 옮겨졌을 수 있다(act_air.js)
      if(BAL.riding){ basket.position.set(BAL.x-ox,BAL.alt+0.1-oy,BAL.z-oz); }
      else { basket.position.set(BAL.pad.x-ox,gh+0.1-oy+Math.sin(performance.now()*0.0012)*0.05,BAL.pad.z-oz); }
      if(env) env.rotation.y+=dt*0.12; }
  });
})();
