/* rooms.js — 실내 3D 디오라마 (photo/letter/jai)
 * 엔진이 방 모드일 때 마을을 숨기고 이 모듈의 방 그룹을 보여준다. 캐릭터(P/M3/D3)는 방 바닥을 걷는다.
 * xmas(글자 트리)는 시그니처 2D라 여기서 다루지 않는다.
 * 텍스트(편지/간판)는 CanvasTexture로 3D 평면에 입혀 한글이 또렷하게 유지된다.
 * 카메라는 (0,2.6,-3.4)에서 +z(방 안쪽)를 본다 → 벽에 붙는 면은 카메라를 향하도록 DoubleSide + 좌우 반전 보정.
 */
(function(){
  var THREE=(typeof G3!=='undefined'&&G3.THREE)?G3.THREE:window.THREE;
  var root=null, roots={}, anim=[];

  function unmirror(t){ t.wrapS=THREE.RepeatWrapping; t.repeat.x=-1; t.offset.x=1; if(THREE.sRGBEncoding)t.encoding=THREE.sRGBEncoding; t.needsUpdate=true; return t; }
  function mat(c,o){ return G3.mat(c,o); }
  function box(w,h,d){ return new THREE.BoxGeometry(w,h,d); }
  function msh(g,m){ return new THREE.Mesh(g,m); }

  // 벽 붙이는 평면(카메라 향함: 좌우반전 보정 텍스처 사용)
  function panel(tex, w, h){
    var m=G3.curveMat(new THREE.MeshStandardMaterial({map:tex, roughness:0.92, side:THREE.DoubleSide}));
    return msh(new THREE.PlaneGeometry(w,h), m);
  }
  function textTex(lines, opt){
    opt=opt||{}; var c=document.createElement('canvas'); c.width=opt.w||640; c.height=opt.h||640;
    var g=c.getContext('2d');
    g.fillStyle=opt.bg||'#fbf3e2'; g.fillRect(0,0,c.width,c.height);
    if(opt.border){ g.strokeStyle=opt.border; g.lineWidth=opt.bw||10; g.strokeRect(opt.bw||10,opt.bw||10,c.width-(opt.bw||10)*2,c.height-(opt.bw||10)*2); }
    g.fillStyle=opt.fg||'#5a4632'; g.textAlign='center'; g.textBaseline='middle';
    var n=lines.length, lh=c.height*(opt.lh||0.72)/n, y0=c.height*(opt.top||0.2);
    for(var i=0;i<n;i++){ var big=(opt.firstBig&&i===0);
      g.font=(big?'700 ':'500 ')+Math.round(c.height*(opt.size||0.058)*(big?1.2:1))+'px "Space Grotesk",system-ui,sans-serif';
      g.fillText(lines[i], c.width/2, y0+i*lh); }
    return unmirror(new THREE.CanvasTexture(c));
  }
  function imgTex(img){ if(!img) return null; var t=new THREE.Texture(img); t.needsUpdate=true; return unmirror(t); }

  // 바닥 + 3면 벽(앞은 열림). floorC/wallC 색.
  function shell(floorC, wallC, opt){
    opt=opt||{}; var g=new THREE.Group();
    var floor=msh(new THREE.PlaneGeometry(5.6,5.2), mat(floorC,{roughness:0.95}));
    floor.rotation.x=-Math.PI/2; floor.position.set(0,0,1.2); g.add(floor);
    // 러그
    if(opt.rug){ var rug=msh(new THREE.PlaneGeometry(2.6,1.8), mat(opt.rug,{roughness:1}));
      rug.rotation.x=-Math.PI/2; rug.position.set(0,0.01,0.8); g.add(rug); }
    var backW=mat(wallC,{roughness:1}), sideW=mat(opt.side||wallC,{roughness:1});
    var back=msh(box(5.6,2.9,0.16), backW); back.position.set(0,1.45,3.7); g.add(back);
    var L=msh(box(0.16,2.9,5.2), sideW); L.position.set(-2.78,1.45,1.2); g.add(L);
    var R=msh(box(0.16,2.9,5.2), sideW); R.position.set(2.78,1.45,1.2); g.add(R);
    // 걸레받이
    var base=mat(opt.base||0xd8cbb6,{roughness:1});
    var bb=msh(box(5.6,0.18,0.2), base); bb.position.set(0,0.09,3.63); g.add(bb);
    return g;
  }

  // 액자(이미지 또는 단색) + 라벨
  function framed(img, w, h, label){
    var grp=new THREE.Group();
    var frame=msh(box(w+0.16,h+0.16,0.08), mat(0x9c7a4e,{roughness:0.8})); grp.add(frame);
    var tex=imgTex(img);
    var pm=tex?G3.curveMat(new THREE.MeshStandardMaterial({map:tex,roughness:0.9,side:THREE.DoubleSide})):mat(0xf0e6d0);
    var photo=msh(new THREE.PlaneGeometry(w,h), pm); photo.position.z=-0.05; grp.add(photo);
    if(label){ var lt=textTex([label],{w:256,h:96,bg:'#ffffff',fg:'#6a5340',size:0.4,top:0.5,lh:1});
      var lm=G3.curveMat(new THREE.MeshStandardMaterial({map:lt,roughness:0.9,transparent:true,side:THREE.DoubleSide}));
      var lab=msh(new THREE.PlaneGeometry(w*0.7,w*0.26), lm); lab.position.set(0,-h/2-0.2,-0.05); grp.add(lab); }
    return grp;
  }

  // ── photo: 따뜻한 갤러리 ──
  function buildPhoto(G3){
    var st=G3.state(), imgs=st.imgs||{};
    var g=shell(0xcdb391, 0xf3e2cf, {rug:0xd98b7a, side:0xecd8c0, base:0xcbb79c});
    var wallZ=3.62;
    // 액자 3개: 짱짱다윤(여자) · 나(남자) · 우리 강아지
    var fw=framed(imgs.woman,1.02,1.28,'짱짱다윤'); fw.position.set(-1.5,1.72,wallZ); g.add(fw);
    var fm=framed(imgs.man,1.02,1.28,'나');         fm.position.set(0,1.72,wallZ);    g.add(fm);
    var fd=framed(imgs.dog,1.02,1.28,'우리 강아지'); fd.position.set(1.5,1.72,wallZ);  g.add(fd);
    // 화분
    g.add(plant(-2.3,0,2.7)); g.add(plant(2.3,0,2.7));
    return g;
  }

  // ── letter: 아늑한 편지 방 ──
  function buildLetter(G3){
    var lines=(typeof LETTER!=='undefined'&&LETTER.length)?LETTER:['우리 짱짱 다윤','화이팅해'];
    var g=shell(0xb98c6a, 0xf0dcc6, {rug:0xc26a7a, side:0xe8d2b8, base:0xc7b193});
    // 큰 편지 액자(벽)
    var lt=textTex(lines,{w:760,h:640,bg:'#fdf4e3',fg:'#5a4632',border:'#d8bf92',bw:14,firstBig:true,size:0.062,top:0.2,lh:0.72});
    var frame=msh(box(2.9,2.3,0.1), mat(0x9c7a4e,{roughness:0.8})); frame.position.set(0,1.7,3.62); g.add(frame);
    var pap=panel(lt,2.6,2.0); pap.position.set(0,1.7,3.55); g.add(pap);
    // 책상 + 램프
    var desk=msh(box(1.8,0.12,0.8), mat(0x9c7a4e)); desk.position.set(0,0.62,2.5); g.add(desk);
    [[-0.8,0.3],[0.8,0.3],[-0.8,-0.3],[0.8,-0.3]].forEach(function(p){
      var lg=msh(box(0.1,0.62,0.1), mat(0x7a5a38)); lg.position.set(p[0],0.31,2.5+p[1]); g.add(lg); });
    // 램프(따뜻)
    var lp=msh(new THREE.CylinderGeometry(0.03,0.03,0.5,8), mat(0x8a6a44)); lp.position.set(0.6,0.93,2.5); g.add(lp);
    var shade=G3.mat(0xffe0a8,{roughness:0.5}); shade.emissive=new THREE.Color(0xffcf88); shade.emissiveIntensity=0.5;
    var sh=msh(new THREE.ConeGeometry(0.18,0.2,12), shade); sh.position.set(0.6,1.2,2.5); g.add(sh);
    g.add(plant(-2.2,0,2.6));
    return g;
  }

  // ── jai: 오산 헤리티지 자이(집) 미니어처 ──
  function buildJai(G3){
    var g=new THREE.Group();
    // 플라자 바닥 + 뒤 하늘판
    var floor=msh(new THREE.PlaneGeometry(7,6), mat(0xcfc7b8,{roughness:1})); floor.rotation.x=-Math.PI/2; floor.position.set(0,0,1.5); g.add(floor);
    var sky=msh(new THREE.PlaneGeometry(9,5), mat(0xbfd7ea,{roughness:1})); sky.position.set(0,2.4,4.4); g.add(sky);
    // 타워 3동(회색, 창격자, 높이 다름)
    var hs=[3.0,3.6,2.6], xs=[-1.7,0.1,1.9], zs=[4.0,4.2,3.9];
    for(var i=0;i<3;i++){ g.add(tower(xs[i],zs[i],0.95,hs[i])); }
    // 간판 "SPECIAL LIFE WITH Xi"
    var st=textTex(['SPECIAL LIFE','WITH Xi'],{w:640,h:260,bg:'#2f3a4e',fg:'#ffffff',size:0.2,top:0.3,lh:0.5});
    var sm=G3.curveMat(new THREE.MeshStandardMaterial({map:st,roughness:0.8,side:THREE.DoubleSide}));
    var board=msh(new THREE.PlaneGeometry(2.4,0.98), sm); board.position.set(0,1.3,2.9); g.add(board);
    var bf=msh(box(2.5,1.08,0.08), mat(0x1f2838)); bf.position.set(0,1.3,2.96); g.add(bf);
    // 게이트 기둥
    [[-1.4],[1.4]].forEach(function(p){ var pil=msh(box(0.3,2.2,0.3), mat(0xb9b0a2)); pil.position.set(p[0],1.1,2.3); g.add(pil); });
    var beam=msh(box(3.1,0.3,0.3), mat(0xb9b0a2)); beam.position.set(0,2.1,2.3); g.add(beam);
    return g;
  }
  function tower(x,z,w,h){
    var g=new THREE.Group();
    var body=msh(box(w,h,w*0.8), mat(0xbfb8aa,{roughness:1})); body.position.set(0,h/2,0); g.add(body);
    var top=msh(box(w+0.1,0.16,w*0.8+0.1), mat(0x9aa0a8)); top.position.set(0,h+0.02,0); g.add(top);
    // 창 격자(앞면 -z)
    var rows=Math.floor(h/0.42), cols=3, gm=G3.mat(0x9fb6cc,{roughness:0.5});
    for(var r=0;r<rows;r++) for(var c=0;c<cols;c++){
      var win=msh(box(0.16,0.22,0.03), gm); win.position.set((c-1)*0.26, 0.4+r*0.42, -w*0.4-0.02); g.add(win); }
    g.position.set(x,0,z); return g;
  }

  function plant(x,y,z){
    var g=new THREE.Group();
    var pot=msh(new THREE.CylinderGeometry(0.18,0.14,0.28,12), mat(0xc98a5a)); pot.position.y=0.14; g.add(pot);
    for(var i=0;i<4;i++){ var lf=msh(new THREE.SphereGeometry(0.16,10,8), mat(0x8bbf86));
      lf.scale.set(0.6,1.1,0.4); lf.position.set((i-1.5)*0.08,0.4+Math.random()*0.15,0); lf.rotation.z=(i-1.5)*0.25; g.add(lf); }
    g.position.set(x,y,z); return g;
  }

  function build(G3){
    root=new THREE.Group(); root.name='roomsRoot'; G3.scene.add(root);
    roots.photo=buildPhoto(G3); roots.letter=buildLetter(G3); roots.jai=buildJai(G3);
    for(var k in roots){ roots[k].visible=false; root.add(roots[k]); }
  }
  // interiors.js 등이 window.ROOM_BUILDERS[id]=function(G3,Kit){ return THREE.Group } 로 등록 → 입장 시 1회 생성
  /* 다녀온 방을 전부 들고 있으면 돌아다닐수록 메모리가 는다 → 최근 12곳만 두고 오래된 방은 치운다(다시 들어가면 새로 만든다). 우리집·편지·사진관은 둔다 */
  var used=[], PORT0={}, KEEPN=12, FIX=/^(photo|letter|jai|home)($|_)/;
  function evict(cur){ while(used.length>KEEPN){ var i=0; while(i<used.length&&used[i]===cur) i++; if(i>=used.length) return; var id=used.splice(i,1)[0], g=roots[id]; delete roots[id]; if(!g) continue; root.remove(g);
      g.traverse(function(o){ if(o.geometry) o.geometry.dispose(); var M=o.material; if(M) (Array.isArray(M)?M:[M]).forEach(function(m){ ['map','alphaMap','emissiveMap','normalMap'].forEach(function(k){ if(m[k]) m[k].dispose(); }); }); });   /* 같이 쓰는 것이면 다음에 그릴 때 다시 올라간다 */
      if(window.ROOM_PORTALS){ if(PORT0[id]) window.ROOM_PORTALS[id]=PORT0[id]; else delete window.ROOM_PORTALS[id]; } if(window.SOLIDFILL&&SOLIDFILL.forget) SOLIDFILL.forget(id); } }
  window.ROOM_CACHE={list:function(){ return used.slice(); },max:function(n){ KEEPN=n; }};
  function show(id,G3){
    var at=used.indexOf(id); if(at>=0){ used.splice(at,1); used.push(id); }
    if(!roots[id] && window.ROOM_BUILDERS && window.ROOM_BUILDERS[id]){
      if(!FIX.test(id)){ PORT0[id]=window.ROOM_PORTALS&&window.ROOM_PORTALS[id]?window.ROOM_PORTALS[id].slice():null; used.push(id); evict(id); }
      try{ var grp=window.ROOM_BUILDERS[id](G3, window.RoomKit); if(grp){ grp.visible=false; root.add(grp); roots[id]=grp; try{ window.ROOM_WIDE=window.ROOM_WIDE||{}; window.ROOM_WIDE[id]=!!(window.WINGS&&WINGS.has(grp)); if(!window.ROOM_WIDE[id]) grp.scale.z=0.78; }catch(e2){} } }
      catch(e){ console.warn('[rooms] build '+id, e); }
    }
    for(var k in roots){ roots[k].userData.roomId=k; roots[k].visible=(k===id); }
  }
  window.ROOM_ROOT=function(id){ return roots[id]; };
  function hide(G3){ for(var k in roots) roots[k].visible=false; }
  function update(dt,G3,id){ var g=roots[id]; if(g && g.userData && g.userData.update){ try{ g.userData.update(dt,G3); }catch(e){} } }
  // 방 제작 도구(공유)
  window.RoomKit={ shell:shell, textTex:textTex, imgTex:imgTex, plant:plant, framed:framed, panel:panel, mat:mat, box:box, msh:msh, unmirror:unmirror,
    // 방 규격: 바닥 x -2.8..2.8 / z -1.4..3.8(뒷벽 z=3.7), 걷는 범위 x ±2.2, z -0.35..2.9. 카메라는 -z 에서 +z 를 봄.
    ROOM:{minX:-2.2,maxX:2.2,minZ:-0.35,maxZ:2.9,backZ:3.62} };

  if(typeof G3!=='undefined' && G3.registerRooms) G3.registerRooms({build:build, show:show, hide:hide, update:update});
})();
