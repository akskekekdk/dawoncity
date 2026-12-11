/* ktx.js — 🚄 동탄역 ↔ 여수EXPO역 KTX 여행
 *  동탄역 방(승강장)의 "KTX 승차" 패드 → 열차 안(창밖 풍경이 흐름, 약 24초) → 여수EXPO역(방) → 역 밖은 여수 허브.
 *  여수EXPO역 건물은 여수 구역(허브)에 새로 세우고, 그 안에서도 동탄행 KTX 를 탈 수 있다. */
(function(){
  var PI=Math.PI, R=window.ROOM_BUILDERS=window.ROOM_BUILDERS||{};
  window.ROOM_PORTALS=window.ROOM_PORTALS||{}; window.ROOM_META=window.ROOM_META||{}; window.STORIES=window.STORIES||{};
  var EXPO={x:42,z:211,hw:4.2,hd:2.7}, DUR=24;
  if(window.LAYOUT&&LAYOUT.annexSpot){ var _p=LAYOUT.annexSpot(EXPO.hw+3,EXPO.hd+3,'ktx','yeosu_expo'); if(_p){ EXPO.x=_p[0]; EXPO.z=_p[1]; } }   // 배치 규칙: 신시가지로 이전
  var STOPS=[[0.12,'🚉 천안아산을 지나요'],[0.34,'🌾 대전 · 넓은 들판이 펼쳐져요'],[0.58,'🌉 광주송정 · 호남평야를 달려요'],[0.8,'🌊 순천만이 보여요. 곧 여수예요!']];
  function toast(t){ try{ if(window.showToast) showToast(t); }catch(e){} }
  function X(){ return window.XKIT; }
  function doorOf(id){ var L=window.BLD_REG||[]; for(var i=0;i<L.length;i++) if(L[i].id===id) return L[i].door; return null; }
  window.ktxArrive=function(room,hubId){ if(window.__setLastDoor){ var d=doorOf(hubId); if(d) window.__setLastDoor({x:d.x,z:d.z,id:hubId,room:hubId}); } var mt=window.ROOM_META[room], sp=(mt&&mt.spawn)||[0,1.0]; if(window.gotoRoom) window.gotoRoom(room,sp[0],sp[1]); };

  /* ── 여수EXPO역 외관(허브) ── */
  G3.register('ktx',{
    build:function(G){
      var T=G.THREE, g=new T.Group(); g.position.set(EXPO.x,0,EXPO.z); G.scene.add(g);
      function bx(w,h,d,c,x,y,z,o){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),G.mat(c,o||{})); m.position.set(x,y,z); g.add(m); return m; }
      bx(EXPO.hw*2,3.6,EXPO.hd*2,0xf2f4f8,0,1.8,0); bx(EXPO.hw*2+.6,.35,EXPO.hd*2+.8,0x2a4a8a,0,3.8,0); bx(EXPO.hw*2+.9,.16,EXPO.hd*2+1.2,0xe8453f,0,4.05,0);
      for(var i=-3;i<=3;i++) bx(.9,1.5,.08,0x9adcff,i*1.15,2.0,-EXPO.hd-.03);
      bx(1.8,2.4,.12,0x4a3020,0,1.2,-EXPO.hd-.05);
      // KTX 열차(역 뒤편, 흰 몸 + 파란 띠)
      bx(EXPO.hw*2.4,1.5,1.5,0xf2f5f8,0,1.0,EXPO.hd+2.1); bx(EXPO.hw*2.4,.2,1.52,0x1f3f7a,0,.55,EXPO.hd+2.1); bx(1.4,1.1,1.4,0xf2f5f8,-EXPO.hw*1.2-.6,.9,EXPO.hd+2.1,{});
      // 간판
      var cv=document.createElement('canvas'); cv.width=640; cv.height=180; var x=cv.getContext('2d'); x.fillStyle='#1f3f7a'; x.fillRect(0,0,640,180); x.fillStyle='#fff'; x.font='900 74px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('여수EXPO역',320,70);
      x.fillStyle='#ffd24a'; x.font='700 34px sans-serif'; x.fillText('KTX · 동탄 ↔ 여수  🚄',320,138);
      var tx=new T.CanvasTexture(cv); if(T.sRGBEncoding) tx.encoding=T.sRGBEncoding;
      var sm=new T.Mesh(new T.PlaneGeometry(5.4,1.5),G.curveMat(new T.MeshBasicMaterial({map:tx,side:T.DoubleSide}))); sm.position.set(0,4.9,-EXPO.hd-.45); sm.rotation.y=PI; g.add(sm);
      COL.box(EXPO.x,EXPO.z,EXPO.hw-.1,EXPO.hd-.1);
      var dz=EXPO.z-EXPO.hd-.8; COL.door({id:'yeosu_expo',room:'yeosu_expo',x:EXPO.x,z:dz,r:.6});
      window.BLD_REG=window.BLD_REG||[]; window.BLD_REG.push({id:'yeosu_expo',name:'여수EXPO역 (KTX)',x:EXPO.x,z:EXPO.z,hw:EXPO.hw,hd:EXPO.hd,door:{x:EXPO.x,z:dz},theme:'landmark'});
      window.WORLD_RESERVE&&0;
    }
  });
  (window.WORLD_RESERVE=window.WORLD_RESERVE||[]).push([EXPO.x,EXPO.z,7]);

  /* ── 공용 방 조각 ── */
  function pad(g,Xk,x,z,label){ var d=Xk.M(Xk.CYLG(.42,.42,.03,22),Xk.EMI(0x8ae0ff,0x60c8ff,.9),g,x,.02,z); var t=Xk.tag(label,null,'#9ae0ff'); t.position.set(x,1.0,z); t.scale.set(1.5,.43,1); g.add(t); return d; }
  function shell(Kit,f,w,b,r){ return Kit.shell(f,w,{side:w,base:b,rug:r}); }

  /* 동탄역 방에 KTX 승차 패드 추가 */
  (function(){ var orig=R.dongtan; if(!orig||orig.__ktx) return;
    var w=function(G3b,Kit){ var g=orig(G3b,Kit); try{ var Xk=X(); Xk.init(G3b); var d=pad(g,Xk,0,2.45,'🚄 KTX 여수EXPO행'); var old=g.userData.update, t=0; g.userData.update=function(dt,G3c){ if(old) old(dt,G3c); t+=(dt||.016); var s=1+Math.sin(t*3)*.1; d.scale.set(s,1,s); }; }catch(e){ console.warn('[ktx] dongtan pad',e); } return g; };
    w._xw=1; w.__ktx=1; R.dongtan=w;
    window.ROOM_PORTALS.dongtan=(window.ROOM_PORTALS.dongtan||[]).concat([{x:0,z:2.45,r:.42,to:'ktx_to_yeosu',label:'KTX 여수EXPO행'}]);
  })();

  /* 여수EXPO역 방 */
  R.yeosu_expo=function(G3b,Kit){
    var Xk=X(); Xk.init(G3b); var g=new G3b.THREE.Group(); g.add(shell(Kit,0xdfe3ea,0xf2f4f8,0x2a4a8a,0x9ab0d8)); Xk.light(g,0xfff4e0,.85,0,2.4,1.6,9);
    Xk.board(g,3.3,.62,[['여수EXPO역',.5,'#fff','900'],['KTX · 여수세계박람회 · 오동도 가는 길',.26,'#ffd24a','700']],{bg:'#1f3f7a',bd:'#ffd24a'},0,2.52,3.56,PI);
    var d=pad(g,Xk,0,2.45,'🚄 KTX 동탄행'); var acts=[['환영 도우미 하나','안내','#ffd890','clerk',['여수엑스포에 오신 걸 환영해요!','빅오 쇼는 저녁에 시작해요','오동도 동백이 예뻐요']],['출장 온 김대리','손님','#ffb0c8','student',['여수 밤바다 보러 왔어요','돌산갓김치 사 가야지…']],['배낭여행 지민','여행객','#9ae0ff','student',['이순신 광장이 어디예요?','해물삼합 먹으러 가는 길!']]]
      .map(function(n,i){ return {g:Xk.person(Object.assign({},Xk.PRE[n[3]]||Xk.PRE.student)),label:n[0],sub:n[1],lines:n[4],sp:.32,x:-.9+i*.9,z:1.0+(i%2)*.5,col:n[2]}; });
    var cr=Xk.crowd(g,acts,{x0:-1.6,x1:1.6,z0:.5,z1:1.9}), t=0; g.userData.update=function(dt){ dt=dt||.016; t+=dt; cr(dt); var s=1+Math.sin(t*3)*.1; d.scale.set(s,1,s); }; return g; };
  R.yeosu_expo._xw=1;
  window.STORIES.yeosu_expo={t:'여수EXPO역',s:'2012 여수세계박람회 덕에 생긴 KTX 종착역. 서울·동탄에서 곧장 내려와 오동도, 해상케이블카, 이순신포차거리로 이어져요.'};
  window.ROOM_PORTALS.yeosu_expo=[{x:0,z:2.45,r:.42,to:'ktx_to_dongtan',label:'KTX 동탄행'}];

  /* KTX 객차(창밖 풍경이 흐름) */
  function ride(id,dest,hubId,title,sub){
    R[id]=function(G3b,Kit){
      var Xk=X(); Xk.init(G3b); var T=G3b.THREE, g=new T.Group(); g.add(shell(Kit,0xc9ced8,0xeef1f6,0x1f3f7a,0x6a7aa8)); Xk.light(g,0xfff6e8,.9,0,2.4,1.6,9);
      // 창밖 풍경(좌우로 흐르는 캔버스)
      var c=document.createElement('canvas'); c.width=1024; c.height=160; var x=c.getContext('2d'); var gr=x.createLinearGradient(0,0,0,160); gr.addColorStop(0,'#8fc8f0'); gr.addColorStop(1,'#e8f4d8'); x.fillStyle=gr; x.fillRect(0,0,1024,160);
      x.fillStyle='#8aa7b8'; x.beginPath(); x.moveTo(0,110); for(var i=0;i<=16;i++) x.lineTo(i*64,70+Math.sin(i*1.7)*26+(i%3)*8); x.lineTo(1024,110); x.lineTo(1024,160); x.lineTo(0,160); x.fill();
      x.fillStyle='#7fba6a'; x.fillRect(0,128,1024,32); for(i=0;i<22;i++){ var px=i*47+((i*13)%17); x.fillStyle=['#e8c870','#d8704a','#f0e8d8'][i%3]; x.fillRect(px,114,16,14); x.fillStyle='#8a3a2a'; x.beginPath(); x.moveTo(px-2,114); x.lineTo(px+8,104); x.lineTo(px+18,114); x.fill(); }
      for(i=0;i<9;i++){ x.fillStyle='rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(i*118+30,26+(i%3)*14,34,11,0,0,7); x.fill(); }
      var tex=new T.CanvasTexture(c); tex.wrapS=T.RepeatWrapping; tex.repeat.set(1.5,1); if(T.sRGBEncoding) tex.encoding=T.sRGBEncoding;
      var win=new T.Mesh(new T.PlaneGeometry(4.6,1.25),G3b.curveMat(new T.MeshBasicMaterial({map:tex}))); win.position.set(0,1.55,3.55); win.rotation.y=PI; g.add(win);
      Xk.bx(g,4.8,.1,.1,0xdde3ec,0,.9,3.5); Xk.bx(g,4.8,.1,.1,0xdde3ec,0,2.2,3.5); for(i=-2;i<=2;i++) Xk.bx(g,.08,1.4,.1,0xdde3ec,i*1.1,1.55,3.5);
      Xk.board(g,3.3,.62,[[title,.46,'#fff','900'],[sub,.26,'#ffd24a','700']],{bg:'#1f3f7a',bd:'#ffd24a'},0,2.62,3.56,PI);
      // 좌석(양옆 2열)
      [-1.7,1.7].forEach(function(sx){ [.4,1.2,2.0].forEach(function(sz){ Xk.bx(g,.9,.35,.7,0x2a4a8a,sx,.3,sz); Xk.bx(g,.9,.7,.14,0x3a5aa0,sx,.78,sz+.3); Xk.bx(g,.9,.06,.74,0xe8453f,sx,.5,sz); }); });
      var acts=[['야근에 지친 박과장','승객','#c8c8d8','sleepy',['…zzz','여수 출장이라 좋긴한데…','커피 한 잔만…']],['도시락 먹는 승객','승객','#ffd890','student',['KTX 도시락이 제일이죠','계란 하나 드실래요?']],['꾸벅 졸고 있는 대학생','승객','#9ae0ff','student',['…(꾸벅)','아, 다 왔나?']]]
        .map(function(n,k){ return {g:Xk.person(Object.assign({},Xk.PRE[n[3]]||Xk.PRE.student)),label:n[0],sub:n[1],lines:n[4],sp:.3,x:-.7+k*.7,z:1.2+(k%2)*.4,col:n[2]}; });
      var cr=Xk.crowd(g,acts,{x0:-.8,x1:.8,z0:.3,z1:2.2}), t=0, t0=performance.now(), last=performance.now(), seen={}, arrived=false;
      g.userData.update=function(dt){ var now=performance.now(); if(now-last>600){ t0=now; seen={}; arrived=false; } last=now; dt=Math.min(dt||.016,.1); t=(now-t0)/1000; cr(dt); tex.offset.x-=dt*.35;
        var u=t/DUR; if(window.RIDE_HUD) RIDE_HUD.show('🚄 도착까지',DUR-t,u); for(var k=0;k<STOPS.length;k++){ if(!seen[k]&&u>=STOPS[k][0]){ seen[k]=1; toast(STOPS[k][1]); } }
        if(!arrived&&t>=DUR){ arrived=true; toast('🚉 '+(dest==='yeosu_expo'?'여수EXPO역':'동탄역')+'에 도착했어요!'); window.ktxArrive(dest,hubId); } };
      return g; };
    R[id]._xw=1; window.STORIES[id]={t:title,s:'창밖으로 평야와 산이 스쳐 지나가요. 곧 도착! 가만히 앉아 있으면 자동으로 내려요. (돌아가려면 나가기 버튼)'};
  }
  ride('ktx_to_yeosu','yeosu_expo','yeosu_expo','🚄 KTX 여수EXPO행','동탄 → 여수EXPO · 약 24초');
  ride('ktx_to_dongtan','dongtan','dongtan','🚄 KTX 동탄행','여수EXPO → 동탄 · 약 24초');
  window.ROOM_META.ktx_to_yeosu={parent:'dongtan',spawn:[0,1.0],backAt:[0,2.0]};
  window.ROOM_META.ktx_to_dongtan={parent:'yeosu_expo',spawn:[0,1.0],backAt:[0,2.0]};
  window.ROOM_META.yeosu_expo={spawn:[0,1.0]};
})();
