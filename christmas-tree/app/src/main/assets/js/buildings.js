/* buildings.js — 건물 모듈 (Agent C)
 * 책임: 입장 가능 건물 4채(G3.state().BUILDINGS) + 장식 건물 10채(G3.state().DECOR)를
 * 서로 구분되는 3D 외관 모델로 (px,0,pz) 고정 위치에 배치.
 * 각 건물 style 문자열에 맞춰 형태 분화. 간판/door 색으로 입장 4채 식별.
 * 규칙: 모든 재질은 G3.mat / G3.curveMat 로만 생성(곡면 셰이더 주입). 전역 G3·THREE만 사용.
 */
G3.register('buildings', {
  build:function(G3){
    var THREE = G3.THREE;
    var root  = new THREE.Group(); root.name = 'buildings';
    this._root = root;
    this._winMats = [];     // 밤에 빛나는 창문 재질 모음
    var self = this;

    // ── 충돌/출입구 수집기: 모든 고체를 모아 두었다가 마지막에 COL 에 등록 ──
    // yard 레벨: 0=건물 본체(항상 등록), 1=앞마당 소품(문 앞 3x3 과 겹치면 생략), 2=울타리(항상 등록, 문 앞은 틈을 둠)
    var SOL=[], DOORS=[], REG=[], BRIDGES=[], COLSTAT={body:0,yard:0,fence:0,dropped:0};
    function sBox(x,z,hw,hd,y){ SOL.push({t:1,x:x,z:z,hw:Math.max(0.05,hw),hd:Math.max(0.05,hd),y:y||0}); }
    function sCirc(x,z,r,y){ SOL.push({t:0,x:x,z:z,r:Math.max(0.04,r),y:y||0}); }
    function sFence(x1,z1,x2,z2,th,y){ SOL.push({t:2,x1:x1,z1:z1,x2:x2,z2:z2,th:th,y:y||0}); }
    function flushCol(){
      if(typeof COL==='undefined') return;
      function bb(s){
        if(s.t===0) return [s.x-s.r,s.x+s.r,s.z-s.r,s.z+s.r];
        if(s.t===1) return [s.x-s.hw,s.x+s.hw,s.z-s.hd,s.z+s.hd];
        return [Math.min(s.x1,s.x2)-s.th,Math.max(s.x1,s.x2)+s.th,Math.min(s.z1,s.z2)-s.th,Math.max(s.z1,s.z2)+s.th];
      }
      SOL.forEach(function(s){
        if(s.y===1){
          var b=bb(s);
          for(var i=0;i<DOORS.length;i++){ var d=DOORS[i];
            if(b[1]>d.x-1.5 && b[0]<d.x+1.5 && b[3]>d.z-1.5 && b[2]<d.z+1.5){ COLSTAT.dropped++; return; } }
        }
        if(s.t===0) COL.circle(s.x,s.z,s.r); else if(s.t===1) COL.box(s.x,s.z,s.hw,s.hd); else COL.fence(s.x1,s.z1,s.x2,s.z2,s.th);
        if(s.y===0) COLSTAT.body++; else if(s.y===1) COLSTAT.yard++; else COLSTAT.fence++;
      });
      BRIDGES.forEach(function(b){ COL.bridge(b[0],b[1],b[2],b[3]); });
      DOORS.forEach(function(d){ COL.door(d); });
    }
    self._colStat=COLSTAT;

    // 플레이어는 +z 를 향해 접근 → 건물 "정면"은 -z 쪽. door/창/간판을 -z 면에 둔다.

    // ── 팔레트 ──
    var WALL_CREAM = 0xf3e7d6, WALL_BEIGE = 0xe4d4bd, STONE = 0xc3bbac, WOOD = 0x8a6a44;
    var GLASS = 0xbcd2e4, TRIM = 0xf7eee0, STAR = 0xf0d86a;

    // ── 캐시(지오/재질 재사용, 집 5채 등 반복 대비) ──
    var geoCache = {}, matCache = {};
    function box(w,h,d){ var k='b'+w+'|'+h+'|'+d; return geoCache[k]||(geoCache[k]=new THREE.BoxGeometry(w,h,d)); }
    function cyl(rt,rb,h,s){ s=s||16; var k='c'+rt+'|'+rb+'|'+h+'|'+s; return geoCache[k]||(geoCache[k]=new THREE.CylinderGeometry(rt,rb,h,s)); }
    function cone(r,h,s){ s=s||18; var k='k'+r+'|'+h+'|'+s; return geoCache[k]||(geoCache[k]=new THREE.ConeGeometry(r,h,s)); }
    function sph(r,s){ s=s||14; var k='s'+r+'|'+s; return geoCache[k]||(geoCache[k]=new THREE.SphereGeometry(r,s,s)); }
    // 박공(게이블) 지붕: 폭 w(x), 깊이 d(z), 높이 rh. 바닥 y=0, 용마루는 x축을 따라 위쪽.
    function gable(w,d,rh){
      var k='g'+w+'|'+d+'|'+rh; if(geoCache[k]) return geoCache[k];
      var hw=w/2, hd=d/2;
      var g = new THREE.BufferGeometry();
      var v = new Float32Array([
        -hw,0,-hd,  hw,0,-hd,  hw,0,hd,  -hw,0,hd,  -hw,rh,0,  hw,rh,0  // A0 B1 C2 D3 E4 F5
      ]);
      var idx = [
        0,1,5, 0,5,4,   // -z 경사면
        3,2,5, 3,5,4,   // +z 경사면
        0,3,4,          // x- 박공 삼각
        1,5,2           // x+ 박공 삼각
      ];
      g.setAttribute('position', new THREE.BufferAttribute(v,3));
      g.setIndex(idx); g.computeVertexNormals();
      geoCache[k]=g; return g;
    }
    function M(color,opt){
      opt=opt||{}; var k='m'+color+'|'+(opt.roughness||'')+'|'+(opt.opacity||'')+'|'+(opt.flat?1:0)+'|'+(opt.transparent?1:0);
      if(matCache[k]) return matCache[k];
      var m=G3.mat(color,opt); matCache[k]=m; return m;
    }
    function mesh(g,m){ return new THREE.Mesh(g,m); }
    // 밤에 빛나는 창문(공유 재질 1개)
    function glassMat(){
      if(self._glass) return self._glass;
      var m=G3.mat(GLASS,{roughness:0.45});
      m.emissive = new THREE.Color(0x000000); m.emissiveIntensity = 0;
      self._glass = m; self._winMats.push(m); return m;
    }
    // 바닥 그림자(접지감)
    function shadow(g, r){
      var m = M(0x5a5048, {transparent:true, opacity:0.16, roughness:1});
      var s = mesh(cyl(r,r,0.02,20), m); s.position.y=0.011; s.scale.z=0.72; g.add(s);
    }
    // 정면 창문(유리 박스)
    function win(g, x, y, z, w, h){
      var m=mesh(box(w,h,0.06), glassMat()); m.position.set(x,y,z); g.add(m);
      var fr=mesh(box(w+0.08,h+0.08,0.04), M(TRIM)); fr.position.set(x,y,z+0.015); g.add(fr);
    }
    // 정면 문 (x 기본 0, 중앙)
    function door(g, color, z, w, h, x){
      x=x||0;
      var d=mesh(box(w,h,0.08), M(color)); d.position.set(x,h/2,z); g.add(d);
      var kn=mesh(sph(0.045,8), M(STAR)); kn.position.set(x+w*0.28, h*0.42, z-0.05); g.add(kn);
      return d;
    }
    // 서있는 간판(식별용). frontZ = -깊이/2
    function sign(g, frontZ, color, scale, ox){
      scale=scale||1; ox=ox||0;   // ox: 문 앞을 비우려고 간판을 옆으로 비킨 x
      var post=mesh(cyl(0.045,0.045,0.9*scale,8), M(WOOD));
      post.position.set(ox, 0.45*scale, frontZ-0.5); g.add(post);
      var board=mesh(box(0.58*scale,0.34*scale,0.07), M(color));
      board.position.set(ox, 0.84*scale, frontZ-0.5); g.add(board);
      var dot=mesh(box(0.15*scale,0.15*scale,0.04), M(TRIM));
      dot.position.set(ox, 0.84*scale, frontZ-0.54); g.add(dot);
    }

    // ───────────────────────── 입장 건물 4채 ─────────────────────────

    // round(크리스마스): 둥근 몸통 + 원뿔 지붕 + 별 + 오너먼트 (축제 느낌)
    function buildRound(b){
      var g=new THREE.Group();
      var R=0.74, bodyH=1.15, roofH=1.12;
      shadow(g, R*1.15);
      var body=mesh(cyl(R,R*1.04,bodyH,20), M(WALL_CREAM)); body.position.y=bodyH/2; g.add(body);
      var band=mesh(cyl(R+0.02,R+0.02,0.14,20), M(b.c2)); band.position.y=bodyH-0.07; g.add(band);
      var roof=mesh(cone(R+0.28,roofH,22), M(b.c1)); roof.position.y=bodyH+roofH/2; g.add(roof);
      var trunkTop=bodyH+roofH;
      var star=mesh(sph(0.16,12), M(STAR)); star.position.y=trunkTop+0.12; g.add(star);
      // 오너먼트(축제): 지붕 둘레에 작은 공
      var cols=[0xe79ab0,0xf0d86a,0x8fc7d8,0xd98b7a];
      for(var i=0;i<4;i++){
        var a=i*Math.PI/2 + 0.5, rr=R+0.05;
        var o=mesh(sph(0.1,10), M(cols[i%cols.length]));
        o.position.set(Math.cos(a)*rr, bodyH+0.5, Math.sin(a)*rr); g.add(o);
      }
      var fz=-R-0.02;
      door(g, b.c1, fz, 0.36, 0.62);
      // 둥근 창
      var wl=mesh(cyl(0.13,0.13,0.05,14), glassMat()); wl.rotation.x=Math.PI/2; wl.position.set(-0.36,0.78,fz); g.add(wl);
      var wr=wl.clone(); wr.position.x=0.36; g.add(wr);
      sign(g, fz, b.c1, 1, -0.55);
      return g;
    }

    // stone(사진관): 돌벽 블록 몸통 + 박공 지붕 + 렌즈 장식
    function buildStone(b){
      var g=new THREE.Group();
      var W=1.52, D=1.26, bodyH=1.3, roofH=0.82;
      shadow(g, 0.95);
      var body=mesh(box(W,bodyH,D), M(STONE)); body.position.y=bodyH/2; g.add(body);
      // 돌 느낌 코너 기둥
      var corner=M(0xb3a99a);
      [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(c){
        var p=mesh(box(0.14,bodyH,0.14), corner); p.position.set(c[0]*W/2, bodyH/2, c[1]*D/2); g.add(p);
      });
      var roof=mesh(gable(W+0.18,D+0.2,roofH), M(b.c1)); roof.material.side=THREE.DoubleSide; roof.position.y=bodyH; g.add(roof);
      var fz=-D/2-0.02;
      door(g, b.c2, fz, 0.42, 0.68);
      win(g, -0.46, 0.84, fz, 0.34, 0.34);
      win(g,  0.46, 0.84, fz, 0.34, 0.34);
      // 사진 렌즈 장식(식별)
      var ring=mesh(cyl(0.2,0.2,0.1,18), M(b.c2)); ring.rotation.x=Math.PI/2; ring.position.set(0,1.06,fz-0.02); g.add(ring);
      var lens=mesh(cyl(0.12,0.12,0.06,16), glassMat()); lens.rotation.x=Math.PI/2; lens.position.set(0,1.06,fz-0.06); g.add(lens);
      sign(g, fz, b.c1, 1, -0.55);
      return g;
    }

    // shop(집=아파트): 현대식 블록 타워 + 창 격자 + 파란 문
    function buildShop(b){
      var g=new THREE.Group();
      var W=1.2, D=1.12, bodyH=2.05;
      shadow(g, 0.8);
      var body=mesh(box(W,bodyH,D), M(WALL_CREAM)); body.position.y=bodyH/2; g.add(body);
      var bandTop=mesh(box(W+0.08,0.2,D+0.08), M(b.c1)); bandTop.position.y=bodyH-0.1; g.add(bandTop);
      var slab=mesh(box(W+0.14,0.1,D+0.14), M(b.c2)); slab.position.y=bodyH+0.05; g.add(slab);
      var tank=mesh(box(0.42,0.34,0.42), M(b.c2)); tank.position.set(0.25,bodyH+0.22,0.1); g.add(tank);
      var fz=-D/2-0.02;
      // 창 격자 2x3 (밤에 점등)
      var ys=[0.62,1.14,1.66], xs=[-0.32,0.32];
      for(var r=0;r<3;r++) for(var c=0;c<2;c++) win(g, xs[c], ys[r], fz, 0.26, 0.3);
      door(g, b.c1, fz, 0.42, 0.56);   // 파란 문 = 식별
      sign(g, fz, b.c1, 1, 0.5);
      return g;
    }

    // cottage(편지집): 아늑한 박공 오두막 + 굴뚝 + 우체통
    function buildCottage(b){
      var g=new THREE.Group();
      var W=1.26, D=1.16, bodyH=1.08, roofH=0.9;
      shadow(g, 0.86);
      var body=mesh(box(W,bodyH,D), M(WALL_CREAM)); body.position.y=bodyH/2; g.add(body);
      var roof=mesh(gable(W+0.22,D+0.22,roofH), M(b.c1)); roof.material.side=THREE.DoubleSide; roof.position.y=bodyH; g.add(roof);
      var chim=mesh(box(0.22,0.6,0.22), M(b.c2)); chim.position.set(0.42,bodyH+0.28,0.08); g.add(chim); (window.CHIMS=window.CHIMS||[]).push({o:g,v:new THREE.Vector3(0.42,bodyH+0.6,0.08),s:.6});
      var fz=-D/2-0.02;
      door(g, b.c1, fz, 0.4, 0.64);    // 분홍 문
      win(g, -0.44, 0.74, fz, 0.3, 0.32);
      win(g,  0.44, 0.74, fz, 0.3, 0.32);
      // 우체통(편지 테마 식별)
      var post=mesh(cyl(0.05,0.05,0.56,8), M(WOOD)); post.position.set(-0.88,0.28,fz-0.3); g.add(post);
      var mbox=mesh(box(0.2,0.16,0.3), M(b.c1)); mbox.position.set(-0.88,0.58,fz-0.3); g.add(mbox);
      var flag=mesh(box(0.04,0.14,0.1), M(STAR)); flag.position.set(-0.98,0.62,fz-0.3); g.add(flag);
      sign(g, fz, b.c1, 1, 0.5);
      return g;
    }

    // ───────────────────────── 장식 건물 10채 ─────────────────────────

    // services(안내소): 둥근 지붕 정보 부스 + 깃발
    function buildServices(b){
      var g=new THREE.Group();
      var R=0.56, bodyH=0.82;
      shadow(g, R*1.2);
      var body=mesh(cyl(R,R,bodyH,18), M(WALL_CREAM)); body.position.y=bodyH/2; g.add(body);
      var dome=mesh(sph(R+0.08,16), M(b.c1)); dome.scale.y=0.5; dome.position.y=bodyH+0.04; g.add(dome);
      var pole=mesh(cyl(0.028,0.028,0.7,6), M(0x9aa0a8)); pole.position.set(R-0.04,bodyH+0.35,0); g.add(pole);
      var fl=mesh(box(0.3,0.2,0.03), M(b.c1)); fl.position.set(R+0.1,bodyH+0.55,0); g.add(fl);
      var fz=-R-0.02;
      door(g, b.c2, fz, 0.3, 0.52);
      win(g, 0.34, 0.56, fz*0.9, 0.24, 0.24);
      return g;
    }

    // museum(박물관): 넓은 몸통 + 열주 포르티코 + 페디먼트
    function buildMuseum(b){
      var g=new THREE.Group();
      var W=1.64, D=1.0, bodyH=1.0;
      shadow(g, 1.0);
      var body=mesh(box(W,bodyH,D), M(b.c1)); body.position.y=bodyH/2; g.add(body);
      var fz=-D/2-0.02;
      var colM=M(WALL_CREAM);
      [-0.62,-0.21,0.21,0.62].forEach(function(cx){
        var col=mesh(cyl(0.1,0.1,0.92,12), colM); col.position.set(cx,0.46,fz-0.16); g.add(col);
      });
      var slab=mesh(box(W+0.16,0.16,D+0.44), M(b.c2)); slab.position.set(0,bodyH+0.08,-0.1); g.add(slab);
      var ped=mesh(gable(W+0.16,D+0.44,0.34), M(b.c1)); ped.material.side=THREE.DoubleSide;
      ped.position.set(0,bodyH+0.16,-0.1); g.add(ped);
      door(g, b.c2, fz-0.16, 0.42, 0.6);
      return g;
    }

    // able(재봉소 부티크): 차양 + 큰 창
    function buildAble(b){
      var g=new THREE.Group();
      var W=1.12, D=1.0, bodyH=1.12;
      shadow(g, 0.78);
      var body=mesh(box(W,bodyH,D), M(WALL_CREAM)); body.position.y=bodyH/2; g.add(body);
      var roof=mesh(cone(0.92,0.5,4), M(b.c1)); roof.rotation.y=Math.PI/4; roof.position.y=bodyH+0.24; g.add(roof);
      var fz=-D/2-0.02;
      var awn=mesh(box(0.9,0.08,0.4), M(b.c1)); awn.position.set(0.2,0.98,fz-0.18); awn.rotation.x=-0.32; g.add(awn);
      win(g, 0.2, 0.62, fz, 0.52, 0.5);
      door(g, b.c2, fz, 0.32, 0.5, -0.38);
      return g;
    }

    // cafe: 파라솔 + 작은 테이블 + 차양 간판
    function buildCafe(b){
      var g=new THREE.Group();
      var W=1.02, D=0.96, bodyH=0.98;
      shadow(g, 0.74);
      var body=mesh(box(W,bodyH,D), M(WALL_CREAM)); body.position.y=bodyH/2; g.add(body);
      var slab=mesh(box(W+0.1,0.12,D+0.1), M(b.c2)); slab.position.y=bodyH+0.06; g.add(slab);
      var fz=-D/2-0.02;
      var awn=mesh(box(0.9,0.08,0.34), M(b.c1)); awn.position.set(0,0.86,fz-0.15); awn.rotation.x=-0.3; g.add(awn);
      win(g, 0.26, 0.56, fz, 0.34, 0.34);
      door(g, b.c1, fz, 0.32, 0.56, -0.3);
      // (파라솔 테이블은 앞마당 소품으로 이동 — 문 앞 3x3 비우기)
      return g;
    }

    // tent(캠핑): A자 텐트(박공 프리즘, 2톤) + 깃발 + 입구
    function buildTent(b){
      var g=new THREE.Group();
      var W=1.1, D=1.5, rh=1.0;
      shadow(g, 0.78);
      var tent=mesh(gable(W,D,rh), M(b.c1)); tent.material.side=THREE.DoubleSide; g.add(tent);
      // 용마루/바닥 2톤
      var ridge=mesh(box(W+0.04,0.07,0.07), M(b.c2)); ridge.position.set(0,rh,0); ridge.rotation.y=0; g.add(ridge);
      var fz=-D/2;
      var flap=mesh(box(0.34,0.72,0.04), M(b.c2)); flap.position.set(0,0.36,fz+0.03); g.add(flap);
      var pole=mesh(cyl(0.02,0.02,0.4,6), M(WOOD)); pole.position.set(0,rh+0.2,0); g.add(pole);
      var flag=mesh(box(0.22,0.14,0.02), M(b.c2)); flag.position.set(0.12,rh+0.3,0); g.add(flag);
      return g;
    }

    // house(주민집 ×5): 심플 박공집 + 문 + 창2 (색은 c1/c2 로 변주, 지오 재사용)
    function buildHouse(b){
      var g=new THREE.Group();
      var W=1.0, D=0.96, bodyH=0.9, roofH=0.62;
      shadow(g, 0.7);
      var body=mesh(box(W,bodyH,D), M(WALL_CREAM)); body.position.y=bodyH/2; g.add(body);
      var roof=mesh(gable(W+0.2,D+0.2,roofH), M(b.c1)); roof.material.side=THREE.DoubleSide; roof.position.y=bodyH; g.add(roof);
      var fz=-D/2-0.02;
      door(g, b.c1, fz, 0.32, 0.52);
      win(g, -0.3, 0.6, fz, 0.26, 0.28);
      win(g,  0.3, 0.6, fz, 0.26, 0.28);
      return g;
    }

    var MK = {
      round:buildRound, stone:buildStone, shop:buildShop, cottage:buildCottage,
      services:buildServices, museum:buildMuseum, able:buildAble, cafe:buildCafe,
      tent:buildTent, house:buildHouse
    };

    function place(b, isDecor){
      var fn = MK[b.style] || buildHouse;
      var g;
      try { g = fn(b); } catch(e){ g = buildHouse(b); }
      g.position.set(b.px, 0, b.pz);
      // 장식 중 name 있으면 작은 간판(선택)
      if(isDecor && b.name){
        try{ sign(g, -0.75, b.c1, 0.72, 0.62); }catch(e){}
      }
      root.add(g);
    }

    var st = G3.state();
    var B  = st.BUILDINGS || [], Dc = st.DECOR || [];
    for(var i=0;i<B.length;i++)  place(B[i], false);
    for(var j=0;j<Dc.length;j++) place(Dc[j], true);

    // ═════════════════════════ 확장 마을 (병합 지오메트리 + 청크) ═════════════════════════
    // 모든 정적 파츠를 청크(16x16)별로 재질 단위(vertexColors 1개)로 병합 → 청크당 3~5 draw call.
    self._chunks = []; self._anims = []; self._lampMat = null; self._fire = [];
    var NEWSTATS = {structs:0};
    function buildVillage(){
      var tmpM=new THREE.Matrix4(), tmpQ=new THREE.Quaternion(), tmpE=new THREE.Euler(), tmpV=new THREE.Vector3(), tmpS=new THREE.Vector3(), nm3=new THREE.Matrix3();
      var baseM=new THREE.Matrix4(), stack=[], curRy=0, curS=1, ryStack=[];
      var colCache={};
      function colOf(h){ return colCache[h]||(colCache[h]=new THREE.Color(h)); }

      // ── 병합 버퍼 ──
      function Batch(uv){ this.uv=!!uv; this.list=[]; this.reset(); }
      Batch.prototype.reset=function(){ this.p=[]; this.n=[]; this.c=[]; this.u=[]; this.i=[]; this.cnt=0; };
      Batch.prototype.flush=function(){
        if(!this.cnt) return;
        var g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(this.p),3));
        g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(this.n),3));
        if(this.uv) g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(this.u),2));
        else g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(this.c),3));
        g.setIndex(new THREE.BufferAttribute(new Uint16Array(this.i),1));
        g.computeBoundingSphere();
        this.list.push(g); this.reset();
      };
      Batch.prototype.add=function(g,m,col,cell){
        var pa=g.attributes.position, na=g.attributes.normal, ua=g.attributes.uv, ca=g.attributes.color;
        var n=pa.count; if(this.cnt+n>60000) this.flush();
        nm3.getNormalMatrix(m);
        var e=m.elements, c=colOf(col), i, x,y,z, ne=nm3.elements, nx,ny,nz, l;
        for(i=0;i<n;i++){
          x=pa.getX(i); y=pa.getY(i); z=pa.getZ(i);
          this.p.push(e[0]*x+e[4]*y+e[8]*z+e[12], e[1]*x+e[5]*y+e[9]*z+e[13], e[2]*x+e[6]*y+e[10]*z+e[14]);
          x=na.getX(i); y=na.getY(i); z=na.getZ(i);
          nx=ne[0]*x+ne[3]*y+ne[6]*z; ny=ne[1]*x+ne[4]*y+ne[7]*z; nz=ne[2]*x+ne[5]*y+ne[8]*z;
          l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1; this.n.push(nx/l,ny/l,nz/l);
          if(this.uv){ this.u.push(cell.u0+ua.getX(i)*cell.du, cell.v0+ua.getY(i)*cell.dv); }
          else if(ca){ this.c.push(ca.getX(i)*c.r, ca.getY(i)*c.g, ca.getZ(i)*c.b); }
          else this.c.push(c.r,c.g,c.b);
        }
        var base=this.cnt;
        if(g.index){ var ia=g.index.array; for(i=0;i<ia.length;i++) this.i.push(ia[i]+base); }
        else for(i=0;i<n;i++) this.i.push(base+i);
        this.cnt+=n;
      };

      // ── 재질(공유) ──
      var mainMat=G3.mat(0xffffff,{roughness:0.92}); mainMat.vertexColors=true; mainMat.side=THREE.DoubleSide; mainMat.emissive=new THREE.Color(0x4a4236); mainMat.emissiveIntensity=0.5; self._mainMat=mainMat;
      var transMat=G3.mat(0xffffff,{roughness:0.5,transparent:true,opacity:0.3}); transMat.vertexColors=true; transMat.depthWrite=false; transMat.side=THREE.DoubleSide;
      var lampMat=G3.mat(0xfff0c0,{roughness:0.6}); lampMat.vertexColors=true; lampMat.emissive=new THREE.Color(0x000000); lampMat.emissiveIntensity=0;
      self._lampMat=lampMat;
      var glowMat=G3.curveMat(new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.9})); self._glowMat=glowMat;   // 출입구 표식(낮에도 선명, 맥동)
      var fireMat=G3.curveMat(new THREE.MeshBasicMaterial({color:0xffb04a}));
      var fireMat2=G3.curveMat(new THREE.MeshBasicMaterial({color:0xffe08a}));
      var beamMat=G3.curveMat(new THREE.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
      var haloMat=G3.curveMat(new THREE.MeshBasicMaterial({color:0xffb060,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
      self._beamMat=beamMat; self._haloMat=haloMat;

      // ── 간판 아틀라스(4x4 셀, 128x64) ──
      var CELLS=['빵집','약국','꽃집','우체국','카페','잡화점','생선가게','서핑','학교','도서관','시청','여관','시장','해변바','산장','찻집'];
      var signMat;
      (function(){
        var cv=document.createElement('canvas'); cv.width=512; cv.height=256; var cx=cv.getContext('2d');
        var bgs=['#f6d9a8','#d6ecd9','#f7d3dc','#cfe0f2','#e9d2b4','#e9e2c8','#cfe6ef','#f2e1a4','#f6e2a8','#dccfe9','#e8dcc6','#f0d0bd','#e5efc9','#f3d9b6','#d9c3a0','#e3d3ee'];
        for(var i=0;i<16;i++){
          var x=(i%4)*128, y=Math.floor(i/4)*64;
          cx.fillStyle=bgs[i]; cx.fillRect(x,y,128,64);
          cx.strokeStyle='rgba(120,90,60,0.55)'; cx.lineWidth=4; cx.strokeRect(x+3,y+3,122,58);
          cx.fillStyle='#6a4a30'; cx.textAlign='center'; cx.textBaseline='middle';
          var t=CELLS[i], fs=t.length>3?26:(t.length>2?31:36);
          cx.font='bold '+fs+'px "Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
          cx.fillText(t,x+64,y+34,116);
        }
        var tex=new THREE.CanvasTexture(cv); tex.anisotropy=2;
        signMat=G3.mat(0xffffff,{roughness:0.8}); signMat.map=tex; signMat.side=THREE.DoubleSide;
      })();
      function cellOf(name){ var k=CELLS.indexOf(name); if(k<0) k=0; return {u0:(k%4)/4, v0:1-(Math.floor(k/4)+1)/4, du:0.25, dv:0.25}; }

      // ── 지오(단위 프리미티브, 바닥 y=0) ──
      var G={};
      G.box=new THREE.BoxGeometry(1,1,1); G.box.translate(0,0.5,0);
      G.boxc=new THREE.BoxGeometry(1,1,1);
      G.sph=new THREE.SphereGeometry(1,10,8);
      G.sphS=new THREE.SphereGeometry(1,6,5);
      G.hemi=new THREE.SphereGeometry(1,14,6,0,Math.PI*2,0,Math.PI/2);
      G.gable=gable(1,1,1).clone().toNonIndexed(); G.gable.computeVertexNormals();
      G.pyr=new THREE.ConeGeometry(Math.SQRT1_2,1,4,1); G.pyr.rotateY(Math.PI/4); G.pyr.translate(0,0.5,0); G.pyr=G.pyr.toNonIndexed(); G.pyr.computeVertexNormals();
      var tri=new THREE.BufferGeometry();
      tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,0,0, 1,0,0, 0,1,0]),3));
      tri.setAttribute('normal',new THREE.BufferAttribute(new Float32Array([0,0,-1, 0,0,-1, 0,0,-1]),3));
      G.tri=tri;
      var quad=new THREE.BufferGeometry();
      quad.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0.5,-0.5,0, -0.5,-0.5,0, -0.5,0.5,0, 0.5,0.5,0]),3));
      quad.setAttribute('normal',new THREE.BufferAttribute(new Float32Array([0,0,-1, 0,0,-1, 0,0,-1, 0,0,-1]),3));
      quad.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0, 1,0, 1,1, 0,1]),2));
      quad.setIndex([0,1,2, 0,2,3]); G.quad=quad;
      var cylCache={}, frCache={};
      function cylG(top,seg){ var k=top+'|'+seg; if(cylCache[k]) return cylCache[k]; var g=new THREE.CylinderGeometry(top,1,1,seg,1); g.translate(0,0.5,0); return cylCache[k]=g; }
      function cylCG(seg){ var k='c'+seg; if(cylCache[k]) return cylCache[k]; return cylCache[k]=new THREE.CylinderGeometry(1,1,1,seg,1); }
      function frG(top){ if(frCache[top]) return frCache[top]; var g=new THREE.CylinderGeometry(top*Math.SQRT1_2,Math.SQRT1_2,1,4,1); g.rotateY(Math.PI/4); g.translate(0,0.5,0); g=g.toNonIndexed(); g.computeVertexNormals(); return frCache[top]=g; }

      // ── 청크 ──
      var chunks={}, cur=null, curChunk=null;
      function chunk(x,z){
        var cx=Math.floor((x+40)/16), cz=Math.floor((z+16)/16), k=cx+','+cz;
        if(!chunks[k]){
          var c={g:new THREE.Group(), main:new Batch(), glass:new Batch(), lamp:new Batch(), glow:new Batch(), trans:new Batch(), sign:new Batch(true), cx:cx*16-40+8, cz:cz*16-16+8};
          c.g.name='chunk'+k; root.add(c.g); chunks[k]=c; self._chunks.push(c);
        }
        return chunks[k];
      }

      // ── 좌표 프레임 ──
      // ── 배치 규칙(반경 25): 핵심 마을 건물과 그 주변 소품을 신시가지 로트로 통째 이전 ──
      // 표: [id,x,z,hw,hd,이전여부]. 프레임 원점에서 가장 가까운 앵커(반경 안)의 오프셋을 더한다.
      var XO_TAB=[["fountain",0,32,2.04,2.04,1],["clocktower",-3.9,38.6,0.95,0.95,1],["bakery",-8.5,25.8,0.99,0.81,1],["flower",-8.6,29.8,0.9,0.77,1],["post",-8.6,33.8,0.99,0.81,1],["pharmacy",-8.5,37.6,0.95,0.81,1],["cafe",8.3,25.6,1.08,0.85,1],["store",8.5,30,0.99,0.81,1],["stall1",-5.2,28,0.85,0.45,1],["stall2",-5.4,31.8,0.85,0.45,1],["stall3",-5,35.2,0.85,0.45,1],["stall4",5.3,28.4,0.85,0.45,1],["stall5",5.4,31.8,0.85,0.45,1],["gazebo",4.4,35.6,1.6,1.6,1],["home1",-117.6,197.34,0.67,0.6,1],["home2",-13.55,252.55,0.84,0.68,0],["home3",-89.3,573.37,0.77,0.59,0],["home4",-165.05,237.9,0.85,0.61,1],["lighthouse",24.6,3.6,1.2,1.2,1],["pier",25,9,4,0.85,1],["fish",21.2,5.8,1.32,0.77,1],["crane",23,13,0.45,0.45,1],["beachcafe",22.6,18.2,1.1,1.1,1],["surfshop",22.2,23.2,0.95,0.72,1],["boathouse",22.8,-2.8,1.35,1.17,1],["boat1",29.53,7.45,0.4,0.39,1],["boat2",30.98,10.55,0.4,0.39,1],["boat3",34.2,9,0.4,0.39,0],["home5",-120.98,167.94,0.67,0.61,0],["home6",-209.11,177.45,0.82,0.59,1],["home7",-217.6,208.63,0.88,0.69,1],["home8",-83.07,535.5,0.69,0.69,0],["home9",-93.67,416.27,0.57,0.59,1],["home10",-68.06,319.13,0.63,0.63,0],["home11",-141.06,378.02,0.67,0.65,1],["home12",-244.72,497.92,0.78,0.56,0],["home13",-153.98,519.28,0.65,0.58,0],["home14",-236.7,360.41,0.67,0.59,0],["home15",-36.6,370.02,0.91,0.55,0],["home16",23.88,239.27,0.83,0.57,0],["farmhouse",-17.5,9,1.17,0.9,1],["barn",-24.5,7,1.35,1.62,1],["silo",-28.4,5.4,0.74,0.74,1],["silo2",-28.4,8.4,0.64,0.64,1],["windmill",-30.2,14.8,0.94,0.94,1],["watertower",-31.6,3.2,0.6,0.6,0],["greenhouse",-15.2,18.2,1.35,0.85,1],["coop",-19.8,16.6,0.54,0.41,1],["stable",-23.8,18,1.53,0.68,1],["farmstand",-12.8,22,0.77,0.41,1],["home17",-128.75,323.17,0.64,0.68,1],["home18",20.59,192.2,0.61,0.67,0],["home19",-234.13,307.6,0.64,0.65,1],["home20",-19.9,184.63,0.84,0.68,0],["home21",30.71,310.17,0.64,0.67,0],["home22",-5.19,291.55,0.66,0.7,1],["home23",-35.09,213.37,0.75,0.61,0],["home24",-184.55,570.57,0.9,0.57,1],["school",-26,47,2.02,0.92,1],["townhall",-18.6,47.8,1.93,1.01,1],["church",-22.4,58.6,0.97,1.84,1],["library",-30.4,57,1.35,0.9,1],["observatory",-28.6,69.4,1.1,1.1,1],["manor",-20.6,70.4,1.66,1.38,1],["tent1",-32.51,44.39,0.65,0.75,1],["tent2",-32.47,39.19,0.65,0.75,1],["tent3",-28,41.85,0.65,0.75,1],["cabin1",-33,51.6,1.2,0.88,1],["home25",-73.03,169.9,0.72,0.56,0],["home26",-257.45,227.55,0.61,0.7,1],["home27",29.05,536.68,0.63,0.58,0],["home28",-142.82,578.22,0.91,0.6,1],["home29",-137.4,421.72,0.67,0.69,1],["gatehouse",3.3,46.3,0.81,0.69,1],["teahouse",17,52.4,1.44,1.1,1],["pagoda",12.6,59,1.02,1.02,1],["balloon",27.6,52.4,0.52,0.52,1],["cabin2",24,68,1.72,1.26,1],["cabin3",29.6,64.4,1.13,0.83,1],["cabin4",18.6,64.6,1.13,0.83,1],["cabin5",31.2,71.4,1.05,0.77,1],["cabin6",15.6,71.6,1.05,0.77,1],["tent4",10.4,68.44,0.65,0.75,1],["tent5",11.48,63.35,0.65,0.75,1],["tent6",15.33,66.85,0.65,0.75,1],["tent7",30.6,59.4,0.65,0.75,1],["tent8",32.66,54.62,0.65,0.75,1],["tent9",35.74,58.81,0.65,0.75,0],["inn",22.4,45.6,1.35,0.9,1],["home30",3.92,165.66,0.74,0.63,0],["home31",-70.93,258.92,0.68,0.53,0],["home32",-25.35,318.47,0.61,0.6,0],["home33",-162.21,289.27,0.71,0.59,1],["home34",-44.28,420.1,0.71,0.65,0],["home35",-129.32,286.61,0.71,0.65,1],["xmas",-2.6,7.6,0.74,0.74,1],["photo",-0.86,7.6,0.76,0.63,1],["jai",0.86,7.6,0.6,0.56,1],["letter",2.6,7.6,0.63,0.58,1],["info",-5.6,12.5,0.56,0.56,1],["museum",5.6,12.8,0.82,0.5,1],["tailor",-4.4,5.2,0.56,0.5,0],["corecafe",4.4,5.2,0.51,0.48,1],["camp",7.7,8.6,0.55,0.75,1],["hut1",-7.7,8.6,0.5,0.48,1],["hut2",-8.6,15,0.5,0.48,1],["hut3",8.6,15,0.5,0.48,1],["hut4",8.8,4.6,0.5,0.48,1],["hut5",-8.8,4.6,0.5,0.48,1]];
      var XO_ON=!!(window.LAYOUT&&LAYOUT.annexSpot);
      /* 앵커 찾기(반경 안 가장 가까운 앵커). 신시가지로 옮겨지는 앵커(flag 1)는 필지 오프셋(off)과, LAYOUT.rotRE 에 드는 건물은
       * 필지 법선(가장 가까운 도로 쪽)을 향하는 회전(th)을 갖는다. 앵커 중심 기준으로 프레임 전체를 같이 돌려 소품도 함께 따라간다. */
      /* 옛 마을 자리에 그대로 서는 건물의 문 방향(가장 가까운 도로 쪽 90° 단위, 측정값). 신시가지로 옮겨지면 필지 법선(siteInfo)이 우선 */
      var FACE_TAB={home2:[1,0],home5:[0,1],home14:[-1,0],home16:[1,0],home26:[1,0],home27:[0,-1],home31:[-1,0],home33:[-1,0],watertower:[-1,0],tailor:[-1,0]};
      var FACE_OVR={boat1:[0,1],boat3:[-1,0],home21:[0,1],tent9:[0,1]};   // 최종 도로(측정값) 쪽으로 문을 돌린다(우선). 도로가 23~35m 떨어진 소형 건물
      var XO_NUDGE={jai:[3,-3],tailor:[0,-1.2],home21:[0,-5.5]};                                          // 도로 옆(문이 도로 3.5m 안)으로 살짝 붙인다
      var DOORBACK=/^stall\d+$/;     // 노점은 손님 쪽이 앞이고 출입문은 뒤(+z)라 문이 도로를 향하려면 뒤집어 세운다
      /* 옛 마을 건물은 폭 1.6~2.7m 로 사람보다 조금 큰 장난감 크기였다. 필지로 옮겨지는 건물은 마당 소품까지 통째로 키운다(필지 간격 25m 이상) */
      var XK=1.65, XK_RE=/^(bakery|flower|post|pharmacy|cafe|store|fish|surfshop|boathouse|beachcafe|home\d+|farmhouse|barn|silo2?|windmill|greenhouse|coop|stable|farmstand|school|townhall|church|library|observatory|manor|cabin\d|teahouse|pagoda|inn|gatehouse|clocktower)$/;
      /* 제자리에 남은 집도 길과 떨어진 채는 같은 비율로(길에 바짝 붙은 home3·13·18·25·30·35 는 그대로) */ var STAY=/^home(2|5|8|10|11|12|14|15|16|20|21|23|26|27|28|31|32|33|34)$/;
      function xk(a){ return (STAY.test(a[0])||a[5]&&(!a.off||a.off[0]||a.off[1]))&&XK_RE.test(a[0])?XK:1; }
      function xoAnchor(x,z){
        if(!XO_ON) return null;
        var best=null,bd=1e9;
        for(var i=0;i<XO_TAB.length;i++){ var a=XO_TAB[i], dx=x-a[1], dz=z-a[2], d=Math.sqrt(dx*dx+dz*dz), R=Math.max(a[3],a[4])+4.5;
          if(d<R && d<bd){ bd=d; best=a; } }
        if(!best||(!best[5]&&!FACE_TAB[best[0]]&&!FACE_OVR[best[0]]&&!STAY.test(best[0]))) return null;
        if(!best.off){ var p=best[5]?LAYOUT.annexSpot(best[3]*xk(best),best[4]*xk(best),'core',best[0]):null; best.off=p?[p[0]-best[1],p[1]-best[2]]:[0,0]; if(XO_NUDGE[best[0]]){ best.off[0]+=XO_NUDGE[best[0]][0]; best.off[1]+=XO_NUDGE[best[0]][1]; } }
        best._d=bd; return best;
      }
      function xoOff(x,z){ var a=xoAnchor(x,z); return a?a.off:null; }
      function begin(x,z,ry,y,sc){
        var A=xoAnchor(x,z), th=0;
        if(A){
          if(A.ryNat==null&&(A._d<0.4||(FACE_OVR[A[0]]&&A._d<1.2))) A.ryNat=ry||0;                      // 앵커 본 건물(중심 프레임)의 원래 방향
          if(A.th===undefined&&A.ryNat!=null){ var rel=!!(A.off[0]||A.off[1]), si=rel&&window.LAYOUT&&LAYOUT.siteInfo&&LAYOUT.siteInfo[A[0]], yw=null;
            if(FACE_OVR[A[0]]) yw=Math.atan2(-FACE_OVR[A[0]][0],-FACE_OVR[A[0]][1]); else if(si&&si.yaw!=null&&LAYOUT.rotRE&&LAYOUT.rotRE.test(A[0])) yw=si.yaw; else if((!rel||XO_NUDGE[A[0]])&&FACE_TAB[A[0]]) yw=Math.atan2(-FACE_TAB[A[0]][0],-FACE_TAB[A[0]][1]);
            if(yw!=null&&DOORBACK.test(A[0])) yw+=Math.PI;
            A.th=yw==null?0:(yw-A.ryNat); }
          th=A.th||0;
          var rx=x-A[1], rz=z-A[2]; if(th){ var c_=Math.cos(th), s_=Math.sin(th), qx=rx*c_+rz*s_, qz=-rx*s_+rz*c_; rx=qx; rz=qz; ry=(ry||0)+th; }
          var k_=xk(A); rx*=k_; rz*=k_; if(k_!==1){ sc=(sc||1)*k_; y=(y||0)*k_; }
          x=A[1]+A.off[0]+rx; z=A[2]+A.off[1]+rz;
        }
        curChunk=chunk(x,z); cur=curChunk; curRy=ry||0; curS=sc||1;
        tmpE.set(0,curRy,0,'YXZ'); tmpQ.setFromEuler(tmpE); tmpV.set(x,y||0,z); tmpS.set(curS,curS,curS);
        baseM.compose(tmpV,tmpQ,tmpS); stack.length=0; ryStack.length=0;
      }
      function pushT(x,y,z,ry,rx,rz){
        stack.push(baseM.clone()); ryStack.push(curRy);
        tmpE.set(rx||0,ry||0,rz||0,'YXZ'); tmpQ.setFromEuler(tmpE); tmpV.set(x,y,z); tmpS.set(1,1,1);
        tmpM.compose(tmpV,tmpQ,tmpS); baseM.multiply(tmpM); curRy+=(ry||0);
      }
      function popT(){ baseM=stack.pop(); curRy=ryStack.pop(); }
      function put(b,g,x,y,z,sx,sy,sz,col,rx,ry,rz,cell){
        tmpE.set(rx||0,ry||0,rz||0,'YXZ'); tmpQ.setFromEuler(tmpE);
        tmpV.set(x,y,z); tmpS.set(sx,sy,sz);
        tmpM.compose(tmpV,tmpQ,tmpS); tmpM.premultiply(baseM);
        b.add(g,tmpM,col,cell);
      }
      function wpos(x,y,z){ return new THREE.Vector3(x,y,z).applyMatrix4(baseM); }
      // ── 충돌 헬퍼 (현재 프레임 로컬 → 월드, 눈에 보이는 외곽보다 0.1 작게) ──
      function cB(lx,lz,hw,hd,yard){
        var s=curS, c=wpos(lx,0,lz), w=Math.max(0.08,hw*s-0.1), h=Math.max(0.08,hd*s-0.1);
        var a=((curRy%Math.PI)+Math.PI)%Math.PI;
        if(a<0.17||a>Math.PI-0.17) sBox(c.x,c.z,w,h,yard||0);
        else if(Math.abs(a-Math.PI/2)<0.17) sBox(c.x,c.z,h,w,yard||0);
        else { // 비스듬한 건물: 둥근 캡슐(선분+두께)로 근사 (사각형 안에 들어감)
          var lg=w>=h, th=Math.min(w,h), e=Math.abs(w-h)/s;
          var p1=lg?wpos(lx-e,0,lz):wpos(lx,0,lz-e), p2=lg?wpos(lx+e,0,lz):wpos(lx,0,lz+e);
          sFence(p1.x,p1.z,p2.x,p2.z,th,yard||0);
        }
      }
      function cC(lx,lz,r,yard){ var c=wpos(lx,0,lz); sCirc(c.x,c.z,Math.max(0.05,r*curS-0.06),yard||0); }
      function cF(x1,z1,x2,z2,th,yard){ var a=wpos(x1,0,z1), b=wpos(x2,0,z2); sFence(a.x,a.z,b.x,b.z,th==null?0.06:th,yard==null?2:yard); }
      // 출입구 등록: lx=문 x(로컬), frontZ=정면 최전방 면의 z(로컬,음수), 문 지점은 그 앞 0.55(월드)
      function doorV(id,name,lx,frontZ,hw,hd,theme,matCol){
        var s=curS, wp=wpos(lx,0,frontZ-0.55/s), c=wpos(0,0,0);
        DOORS.push({id:id,room:id,x:wp.x,z:wp.z,r:0.55});
        var q_=Math.abs(Math.sin(curRy))>0.98; REG.push({id:id,name:name,x:c.x,z:c.z,hw:(q_?hd:hw)*s,hd:(q_?hw:hd)*s,door:{x:wp.x,z:wp.z},theme:theme||''});
        // 현관 매트 + 문턱 + 맥동 표식
        bx(lx,0,frontZ-0.3/s,0.92,0.035,0.52,matCol||0xd98b7a);
        bx(lx,0.035,frontZ-0.3/s,0.7,0.012,0.34,0xf7eee0);
        put(cur.glow,cylG(1,12),lx,0.05,frontZ-0.55/s,0.16,0.03,0.16,matCol||0xf0d86a);
        put(cur.glow,cylG(1,12),lx,0.08,frontZ-0.55/s,0.08,0.03,0.08,0xfff6d0);
        bx(lx-0.52,0,frontZ-0.12/s,0.07,0.07,0.07,0xcfc4b2); bx(lx+0.52,0,frontZ-0.12/s,0.07,0.07,0.07,0xcfc4b2);
      }
      function regOnly(id,name,hw,hd,theme,fz){ // 방 없는 명소(BLD_REG 만)
        var s=curS, c=wpos(0,0,0), wp=wpos(0,0,(fz==null?-hd:fz)-0.55/s);
        var q_=Math.abs(Math.sin(curRy))>0.98; REG.push({id:id,name:name,x:c.x,z:c.z,hw:(q_?hd:hw)*s,hd:(q_?hw:hd)*s,door:{x:wp.x,z:wp.z},theme:theme||''});
      }

      // ── 파츠 헬퍼 (모두 현재 프레임 로컬 좌표, y=바닥) ──
      function bx(x,y,z,w,h,d,col,ry,rz,rx){ put(cur.main,G.box,x,y,z,w,h,d,col,rx,ry,rz); }
      function cy(x,y,z,r,h,col,top,seg){ put(cur.main,cylG(top==null?1:top,seg||12),x,y,z,r,h,r,col); }
      function cn(x,y,z,r,h,col,seg){ put(cur.main,cylG(0,seg||12),x,y,z,r,h,r,col); }
      function sp(x,y,z,rx,ry,rz,col){ put(cur.main,G.sph,x,y,z,rx,ry,rz,col); }
      function spS(x,y,z,r,col){ put(cur.main,G.sphS,x,y,z,r,r,r,col); }
      function dm(x,y,z,r,h,col){ put(cur.main,G.hemi,x,y,z,r,h,r,col); }
      function gb(x,y,z,w,d,h,col,ry){ put(cur.main,G.gable,x,y,z,w,h,d,col,0,ry||0,0); }
      function py(x,y,z,w,d,h,col,ry){ put(cur.main,G.pyr,x,y,z,w,h,d,col,0,ry||0,0); }
      function fr(x,y,z,w,d,h,top,col,ry){ put(cur.main,frG(top),x,y,z,w,h,d,col,0,ry||0,0); }
      function tr(x,y,z,w,h,col,ry){ put(cur.main,G.tri,x,y,z,w,h,1,col,0,ry||0,0); }
      function cyc(x,y,z,r,len,col,axis,seg){ // 중심 기준 원기둥(축 x|z|y)
        var rx=0,rz=0; if(axis==='x') rz=Math.PI/2; else if(axis==='z') rx=Math.PI/2;
        put(cur.main,cylCG(seg||12),x,y,z,r,len,r,col,rx,0,rz);
      }
      function gl(x,y,z,w,h,d){ put(cur.glass,G.box,x,y,z,w,h,d,0xffffff); }
      function ts(x,y,z,w,h,d,col){ put(cur.trans,G.box,x,y,z,w,h,d,col); }
      function lampBall(x,y,z,r,col){ put(cur.lamp,G.sph,x,y,z,r,r*1.1,r,col||0xffe9a8); }
      function lampBox(x,y,z,w,h,d,col){ put(cur.lamp,G.box,x,y,z,w,h,d,col||0xffe9a8); }
      function shade(w,d){ put(cur.trans,cylG(1,16),0,0.03,0,w,0.01,d,0x7a7268); }
      function sgn(name,x,y,z,w,h){ // 간판 판(-z 쪽을 바라봄) + 나무 테두리
        bx(x,y-h/2-0.04,z+0.035,w+0.1,h+0.08,0.05,WOOD);
        put(cur.sign,G.quad,x,y,z-0.0,w,h,1,0xffffff,0,0,0,cellOf(name));
      }

      // ── 복합 파츠 ──
      var STONE2=0xcfc4b2, WOOD_L=0xb88f5e, WHITE=0xf7eee0, RED_BARN=0xc9675a, BRICK=0xc98a74, GRAYB=0x9aa0a8, STRAW=0xdcc88a, DARK=0x6b6560, GOLD=0xe8c06a;
      var WALLS=[0xf3e7d6,0xf2d4d0,0xcfe6d4,0xcfe0ee,0xf6e6b0,0xdcd2ea,0xf5d9bf,0xe4d4bd];
      var ROOFS=[0xd98b7a,0x7a9ccf,0x79b38a,0xe8c06a,0xa8785a,0x9aa8bc,0xa98bb5,0xd9a0a0];
      function rng(seed){ var s=(seed*9301+49297)%233280; return function(){ s=(s*9301+49297)%233280; return s/233280; }; }

      function win(x,yc,z,w,h,trim){
        trim=trim||WHITE;
        bx(x,yc-h/2-0.04,z+0.03,w+0.1,h+0.08,0.05,trim);
        gl(x,yc-h/2,z-0.005,w,h,0.05);
        bx(x,yc-h/2,z-0.04,0.03,h,0.02,trim);
        bx(x,yc-0.015,z-0.04,w,0.03,0.02,trim);
      }
      function doorP(x,z,w,h,col){
        bx(x,0,z+0.02,w+0.14,h+0.08,0.06,WHITE);
        bx(x,0,z-0.015,w,h,0.06,col);
        spS(x+w*0.3,h*0.45,z-0.07,0.035,GOLD);
        bx(x,h+0.06,z-0.05,w+0.22,0.05,0.12,0xcfc4b2);
      }
      function awning(x,hy,z,w,len,c1,c2,n){
        n=n||6;
        pushT(x,hy,z,0,-0.5);
        for(var i=0;i<n;i++) bx(-w/2+(i+0.5)*w/n,0,-len/2,w/n+0.005,0.05,len,i%2?c2:c1);
        popT();
        // 앞가장자리 스캘럽
        for(var j=0;j<n;j++) bx(-w/2+(j+0.5)*w/n, hy-len*0.46-0.1, z-len*0.88, w/n+0.005,0.11,0.04, j%2?c2:c1);
      }
      function planter(x,y,z,w,flowers){
        bx(x,y,z,w,0.1,0.15,WOOD);
        var n=Math.max(2,Math.round(w/0.2));
        for(var i=0;i<n;i++) spS(x-w/2+(i+0.5)*w/n,y+0.14,z,0.06,flowers[i%flowers.length]);
      }
      function fenceLine(x1,z1,x2,z2,col){
        col=col||WHITE;
        var dx=x2-x1, dz=z2-z1, L=Math.sqrt(dx*dx+dz*dz), n=Math.max(1,Math.round(L/0.45)), ang=Math.atan2(-dz,dx);
        for(var i=0;i<=n;i++){ var t=i/n; bx(x1+dx*t,0,z1+dz*t,0.06,0.34,0.06,col); }
        bx((x1+x2)/2,0.12,(z1+z2)/2,L,0.045,0.035,col,ang);
        bx((x1+x2)/2,0.24,(z1+z2)/2,L,0.045,0.035,col,ang);
        cF(x1,z1,x2,z2,0.05,2);
      }
      function flowerPatch(x,y,z,r,n,seed){
        var rn=rng(seed||1), cs=[0xe79ab0,0xf0d86a,0xf5f0e0,0xd98b7a,0xb9a0d8];
        for(var i=0;i<n;i++){ var a=rn()*6.28, d=rn()*r; spS(x+Math.cos(a)*d,y+0.07,z+Math.sin(a)*d,0.06,cs[i%cs.length]); }
        sp(x,y+0.03,z,r*0.8,0.04,r*0.8,0x86b974);
      }

      // ═══════════ 앞마당 소품 라이브러리 (현재 프레임 로컬 좌표, 정면=-z) ═══════════
      var PINK=0xe79ab0, YEL=0xf0d86a, LAV=0xb9a0d8, SKY=0x8fc7d8, GRN=0x8bbf86, CORAL=0xd98b7a, FLOWC=[PINK,YEL,0xf5f0e0,CORAL,LAV];
      function crate(x,z,sz,ry,col,yard){ bx(x,0,z,sz,sz*0.78,sz,col||0xb88f5e,ry||0); bx(x,sz*0.78-0.02,z,sz*1.04,0.035,sz*1.04,0x8a6a44,ry||0); cB(x,z,sz/2,sz/2,yard==null?1:yard); }
      function barrel(x,z,r,col){ cy(x,0,z,r,r*1.6,col||0xa8785a,1.0,10); cy(x,r*0.35,z,r*1.02,0.035,GRAYB,1,10); cy(x,r*1.15,z,r*1.02,0.035,GRAYB,1,10); cC(x,z,r,1); }
      function bench(x,z,ry,col){
        col=col||WOOD_L; ry=ry||0;
        pushT(x,0,z,ry);
        bx(0,0.24,0,0.86,0.06,0.3,col); bx(0,0.4,0.15,0.86,0.2,0.05,col);
        bx(-0.36,0,0,0.06,0.24,0.26,0x8a6a44); bx(0.36,0,0,0.06,0.24,0.26,0x8a6a44);
        cB(0,0,0.43,0.17,1);
        popT();
      }
      function pot(x,z,col,fc){ cy(x,0,z,0.1,0.15,col||0xb8775a,1.25,8); spS(x,0.22,z,0.1,fc||PINK); spS(x+0.06,0.26,z+0.03,0.06,YEL); cC(x,z,0.11,1); }
      function planterBox(x,z,w,fcs,ry){ pushT(x,0,z,ry||0); bx(0,0,0,w,0.24,0.3,WOOD_L); bx(0,0.22,0,w-0.04,0.03,0.26,0x6a8a50); var n=Math.max(3,Math.round(w/0.18)); for(var i=0;i<n;i++) spS(-w/2+(i+0.5)*w/n,0.3,(i%2-0.5)*0.08,0.075,fcs[i%fcs.length]); cB(0,0,w/2,0.15,1); popT(); }
      function herbBox(x,z,w,ry){ pushT(x,0,z,ry||0); bx(0,0,0,w,0.26,0.34,0x9a7a52); var n=Math.round(w/0.16); for(var i=0;i<n;i++){ sp(-w/2+(i+0.5)*w/n,0.34,(i%2-0.5)*0.1,0.08,0.1,0.08,[0x79b38a,0x8bbf86,0xa9cdb0][i%3]); } cB(0,0,w/2,0.17,1); popT(); }
      function mailbox(x,z,col){ cy(x,0,z,0.04,0.55,WOOD,1,6); bx(x,0.55,z,0.22,0.17,0.3,col||0x7a9ccf); dm(x,0.72,z,0.11,0.07,col||0x7a9ccf); bx(x+0.13,0.6,z,0.03,0.14,0.07,YEL); cC(x,z,0.1,1); }
      function bikeRed(x,z,ry){
        pushT(x,0,z,ry||0);
        cyc(-0.34,0.2,0,0.2,0.04,0xcfc4b2,'z',12); cyc(0.34,0.2,0,0.2,0.04,0xcfc4b2,'z',12);
        cyc(-0.34,0.2,0,0.14,0.05,0xf0e8d8,'z',12); cyc(0.34,0.2,0,0.14,0.05,0xf0e8d8,'z',12);
        bx(0,0.3,0,0.7,0.04,0.04,0xd9776a,0,0.35); bx(-0.1,0.36,0,0.04,0.34,0.04,0xd9776a); bx(0.3,0.4,0,0.04,0.34,0.04,0xd9776a,0,-0.2);
        bx(0.3,0.72,0,0.04,0.04,0.3,GRAYB); bx(-0.12,0.72,0,0.16,0.05,0.1,0x8a6a44);
        bx(0.3,0.5,0.0,0.2,0.18,0.3,0xcfa874); // 앞바구니
        cB(0,0,0.5,0.2,1);
        popT();
      }
      function chalk(x,z,ry){ pushT(x,0,z,ry||0); bx(-0.2,0,0,0.04,0.62,0.04,WOOD); bx(0.2,0,0,0.04,0.62,0.04,WOOD); bx(0,0.18,-0.03,0.5,0.42,0.05,0x66806e); bx(0,0.18,-0.06,0.56,0.04,0.05,WOOD); bx(0,0.6,-0.06,0.56,0.04,0.05,WOOD);
        bx(-0.1,0.42,-0.075,0.24,0.02,0.01,0xf5f0e0); bx(0.06,0.34,-0.075,0.3,0.02,0.01,0xf5f0e0); bx(0,0.26,-0.075,0.2,0.02,0.01,0xf0d86a); bx(0.02,0.52,-0.075,0.14,0.025,0.01,0xf0d86a); cB(0,0,0.28,0.1,1); popT(); }
      function breadCart(x,z,ry){
        pushT(x,0,z,ry||0);
        bx(0,0.32,0,0.9,0.28,0.5,0xe3c9a0); bx(0,0.6,0,0.96,0.04,0.56,WHITE);
        cyc(-0.32,0.18,0.28,0.18,0.05,DARK,'z',10); cyc(0.32,0.18,0.28,0.18,0.05,DARK,'z',10);
        bx(0.55,0.45,0,0.3,0.04,0.04,WOOD); bx(0.7,0.35,0,0.04,0.2,0.04,WOOD);
        for(var i=0;i<4;i++) sp(-0.3+i*0.2,0.67,(i%2-0.5)*0.15,0.1,0.06,0.08,[0xd9a05a,0xe6b66e,0xc98a4a,0xe6b66e][i]);
        gb(0,0.98,0,1.0,0.6,0.22,CORAL,0); bx(-0.44,0.6,-0.24,0.03,0.38,0.03,WOOD); bx(0.44,0.6,-0.24,0.03,0.38,0.03,WOOD); bx(-0.44,0.6,0.24,0.03,0.38,0.03,WOOD); bx(0.44,0.6,0.24,0.03,0.38,0.03,WOOD);
        cB(0,0,0.5,0.3,1);
        popT();
      }
      function trellis(x,z,w,ry){ pushT(x,0,z,ry||0); bx(-w/2,0,0,0.06,1.5,0.06,WOOD); bx(w/2,0,0,0.06,1.5,0.06,WOOD); bx(0,1.46,0,w+0.1,0.06,0.07,WOOD);
        for(var i=0;i<7;i++){ spS(-w/2+0.02,0.2+i*0.2,0,0.09,i%2?0x79b38a:0x8bbf86); spS(w/2-0.02,0.3+i*0.2,0,0.09,i%2?0x8bbf86:0x79b38a); }
        for(var j=0;j<6;j++) spS(-w/2+(j+0.5)*w/6,1.46,0,0.1,j%2?PINK:0x8bbf86); spS(-w/2+0.02,0.7,0.06,0.06,PINK); spS(w/2-0.02,1.1,0.06,0.06,YEL);
        cF(-w/2,0,w/2,0,0.07,1); popT(); }
      function bucketF(x,z,fc){ cy(x,0,z,0.12,0.2,0x8fa8b8,1.15,8); for(var i=0;i<5;i++) spS(x+Math.cos(i*1.3)*0.07,0.27+(i%2)*0.04,z+Math.sin(i*1.3)*0.07,0.08,fc[i%fc.length]); cC(x,z,0.13,1); }
      function flowerStand(x,z,ry){ pushT(x,0,z,ry||0); bx(0,0,0,0.9,0.26,0.5,WOOD_L); bx(0,0.26,0.1,0.9,0.26,0.3,WOOD_L); bx(0,0.52,0.18,0.9,0.22,0.14,WOOD_L);
        for(var i=0;i<5;i++){ spS(-0.36+i*0.18,0.34,-0.12,0.08,FLOWC[i%5]); spS(-0.36+i*0.18,0.6,0.05,0.08,FLOWC[(i+2)%5]); spS(-0.36+i*0.18,0.82,0.18,0.07,FLOWC[(i+4)%5]); }
        cB(0,0,0.45,0.25,1); popT(); }
      function parasolTable(x,z,pc){
        cy(x,0,z,0.04,0.46,WOOD,1,6); cy(x,0.44,z,0.27,0.04,WHITE,1,12); cy(x,0.46,z,0.03,1.05,GRAYB,1,5); cn(x,1.2,z,0.66,0.3,pc,12); spS(x,1.52,z,0.05,GOLD);
        [[-0.42,0],[0.42,0],[0,-0.42],[0,0.42]].forEach(function(o,i){ bx(x+o[0],0,z+o[1],0.22,0.26,0.22,WOOD_L); bx(x+o[0],0.26,z+o[1],0.22,0.03,0.22,i%2?0xf7eee0:pc); });
        cC(x,z,0.34,1);
      }
      function lanternPost(x,z,col){ cy(x,0,z,0.045,1.7,WOOD,1,6); bx(x+0.16,1.62,z,0.34,0.04,0.04,WOOD); cy(x+0.3,1.4,z,0.012,0.22,GRAYB,1,4); lampBall(x+0.3,1.3,z,0.11,col||0xffc070); cn(x+0.3,1.38,z,0.14,0.1,0x8a6a44,6); cC(x,z,0.06,1); }
      function iceCrate(x,z,ry){ bx(x,0,z,0.7,0.36,0.46,0xcfe6ef,ry||0); bx(x,0.34,z,0.64,0.05,0.4,0xf2fafc,ry||0); for(var i=0;i<3;i++) sp(x-0.18+i*0.18,0.42,z+(i%2-0.5)*0.1,0.12,0.04,0.05,i%2?0xc6d4e0:0xe79a8a); cB(x,z,0.35,0.23,1); }
      function fishRack(x,z,ry){ pushT(x,0,z,ry||0); bx(-0.55,0,0,0.06,1.2,0.06,WOOD); bx(0.55,0,0,0.06,1.2,0.06,WOOD); bx(0,1.12,0,1.2,0.05,0.07,WOOD); bx(0,0.62,0,1.2,0.04,0.05,WOOD);
        for(var i=0;i<5;i++){ sp(-0.4+i*0.2,0.92,0,0.05,0.17,0.03,i%2?0xc6d4e0:0xe79a8a); } for(var j=0;j<4;j++) sp(-0.3+j*0.2,0.45,0,0.04,0.14,0.03,0xd8c8a0);
        cF(-0.55,0,0.55,0,0.07,1); popT(); }
      function netDrape(x,z,ry){ pushT(x,0,z,ry||0); bx(-0.6,0,0,0.05,0.8,0.05,WOOD); bx(0.6,0,0,0.05,0.8,0.05,WOOD); bx(0,0.76,0,1.25,0.04,0.04,WOOD);
        for(var i=0;i<6;i++){ bx(-0.5+i*0.2,0.2,0,0.015,0.56,0.015,0xd8c8a0); } for(var j=0;j<3;j++) bx(0,0.25+j*0.17,0,1.2,0.015,0.015,0xd8c8a0); sp(-0.3,0.04,0.2,0.3,0.05,0.2,0xcfc09a); cF(-0.6,0,0.6,0,0.05,1); popT(); }
      function trough(x,z,ry,w){ w=w||1.1; pushT(x,0,z,ry||0); bx(0,0,0,w,0.3,0.36,0xa8785a); bx(0,0.27,0,w-0.12,0.03,0.26,0x8fc7d8); bx(-w/2+0.08,0,0,0.06,0.4,0.4,WOOD); bx(w/2-0.08,0,0,0.06,0.4,0.4,WOOD); cB(0,0,w/2,0.2,1); popT(); }
      function hitchPost(x,z){ cy(x,0,z,0.05,0.9,WOOD,1,6); bx(x,0.7,z,0.05,0.05,0.6,WOOD); cC(x,z,0.07,1); }
      function noticeL(x,z,ry,col){ pushT(x,0,z,ry||0); bx(-0.5,0,0,0.05,1.0,0.05,WOOD); bx(0.5,0,0,0.05,1.0,0.05,WOOD); bx(0,0.45,0,1.1,0.55,0.05,0xd8bf94); bx(0,1.0,0,1.2,0.07,0.1,col||0x8a6a44);
        var cs=[0xf7eee0,0xf0d86a,0xe79ab0,0x8fc7d8]; for(var i=0;i<4;i++) bx(-0.4+i*0.27,0.55-(i%2)*0.2,-0.04,0.2,0.2,0.015,cs[i],0,(i-1.5)*0.07); cF(-0.5,0,0.5,0,0.07,1); popT(); }
      function bellStand(x,z){ bx(x-0.25,0,z,0.05,1.1,0.05,WOOD); bx(x+0.25,0,z,0.05,1.1,0.05,WOOD); bx(x,1.05,z,0.62,0.05,0.07,WOOD); gb(x,1.1,z,0.76,0.3,0.2,0x7a9ccf,0); put(cur.main,G.hemi,x,0.62,z,0.13,0.2,0.13,GOLD,Math.PI,0,0); cC(x,z,0.28,1); }
      function bookCart(x,z,ry){ pushT(x,0,z,ry||0); bx(0,0.26,0,0.9,0.5,0.42,0xa98bb5); bx(0,0.76,0,0.96,0.04,0.46,0x8a6a44); var bc=[0xd98b7a,0x7a9ccf,0xe8c06a,0x79b38a,0xe79ab0,0xf7eee0];
        for(var i=0;i<6;i++) bx(-0.38+i*0.15,0.8,0,0.1,0.26-(i%3)*0.04,0.3,bc[i]); for(var j=0;j<5;j++) bx(-0.34+j*0.17,0.34,-0.22,0.12,0.22,0.03,bc[(j+2)%6]);
        cyc(-0.34,0.1,0.22,0.1,0.04,DARK,'z',8); cyc(0.34,0.1,0.22,0.1,0.04,DARK,'z',8); cB(0,0,0.5,0.25,1); popT(); }
      function flagPole(x,z,col,hh){ hh=hh||2.1; cy(x,0,z,0.05,hh,GRAYB,0.7,6); cy(x,0,z,0.12,0.1,STONE2,0.8,8); tr(x+0.02,hh-0.5,z,0.5,0.34,col,0); sp(x,hh+0.04,z,0.05,0.05,0.05,GOLD); cC(x,z,0.1,1); }
      function banner(x,z,col){ cy(x,0,z,0.045,2.2,WOOD,1,6); bx(x,2.1,z,0.5,0.05,0.05,WOOD); bx(x,1.1,z-0.02,0.42,1.0,0.03,col); tr(x-0.21,1.1,z-0.02,0.42,-0.22,col,0); bx(x,1.5,z-0.045,0.16,0.16,0.012,GOLD); cC(x,z,0.07,1); }
      function wellL(x,z){ cy(x,0,z,0.46,0.5,0xcfc4b2,1,12); cy(x,0.46,z,0.38,0.04,0x6a8aa0,1,12); bx(x-0.42,0,z,0.06,1.2,0.06,WOOD); bx(x+0.42,0,z,0.06,1.2,0.06,WOOD); gb(x,1.15,z,1.05,0.8,0.36,CORAL,Math.PI/2); cyc(x,1.0,z,0.04,0.9,GRAYB,'x',6); bx(x,0.65,z,0.2,0.2,0.2,0xa8785a); cC(x,z,0.46,1); }
      function veggieBed(x,z,w,d,seed,ry){ pushT(x,0,z,ry||0); bx(0,0,0,w,0.12,d,0x9a7a52); var rn=rng(seed||1), cs=[0x79b38a,0x8bbf86,0xe8a04a,0xd98b7a,0x9ac27c];
        for(var i=0;i<Math.floor(w/0.28);i++) for(var j=0;j<Math.floor(d/0.28);j++) spS(-w/2+0.2+i*0.28,0.2,-d/2+0.2+j*0.28,0.08+rn()*0.03,cs[(i+j)%5]); popT(); }
      function wagon(x,z,ry){ pushT(x,0,z,ry||0); bx(0,0.3,0,1.3,0.3,0.7,0xb0786a); bx(0,0.58,0.33,1.3,0.12,0.04,0x9a6a52); bx(0,0.58,-0.33,1.3,0.12,0.04,0x9a6a52);
        cyc(-0.45,0.22,-0.4,0.22,0.06,DARK,'z',10); cyc(0.45,0.22,-0.4,0.22,0.06,DARK,'z',10); cyc(-0.45,0.22,0.4,0.22,0.06,DARK,'z',10); cyc(0.45,0.22,0.4,0.22,0.06,DARK,'z',10);
        bx(-0.9,0.25,0,0.6,0.04,0.04,WOOD); for(var i=0;i<4;i++) sp(-0.3+i*0.28,0.62,0,0.13,0.1,0.13,[0xe8a04a,0xd98b7a][i%2]); cB(0,0,0.68,0.4,1); popT(); }
      function hayBale(x,z,ry){ bx(x,0,z,0.62,0.42,0.42,STRAW,ry||0); bx(x,0.1,z,0.64,0.03,0.44,0xb09a58,ry||0); bx(x,0.3,z,0.64,0.03,0.44,0xb09a58,ry||0); cB(x,z,0.31,0.21,1); }
      function ropeCoil(x,z,col){ cy(x,0,z,0.22,0.08,col||0xd8c8a0,1,12); cy(x,0.08,z,0.17,0.06,col||0xd8c8a0,1,12); cy(x,0.14,z,0.11,0.05,col||0xd8c8a0,1,12); cy(x,0,z,0.07,0.2,0x9a8a6a,1,8); }
      function lifebuoy(x,z){ cy(x,0,z,0.05,0.6,WOOD,1,6); cyc(x,0.78,z-0.04,0.24,0.07,CORAL,'z',14); for(var i=0;i<4;i++){ var a=i*Math.PI/2; bx(x+Math.cos(a)*0.17,0.78+Math.sin(a)*0.17,z-0.085,0.1,0.1,0.02,WHITE,0,a); } cyc(x,0.78,z-0.095,0.08,0.03,0xcfeaf4,'z',10); cC(x,z,0.07,1); }
      function stonePath(x1,z1,x2,z2,n){ for(var i=0;i<n;i++){ var t=(i+0.5)/n; cy(x1+(x2-x1)*t+(i%2-0.5)*0.12,0,z1+(z2-z1)*t,0.2+(i%3)*0.02,0.045,i%2?0xb7b1a6:0xc9c2b4,1,8); } }
      function telescopeP(x,z){ cy(x,0,z,0.95,0.14,WOOD_L,1,14); cy(x,0.14,z,0.95,0.03,0xcfc4b2,1,14);
        for(var i=0;i<3;i++){ var a=i*2.09+0.5; bx(x+Math.cos(a)*0.22,0.14,z+Math.sin(a)*0.22,0.035,0.7,0.035,GRAYB,0,Math.cos(a)*0.25,0); }
        put(cur.main,cylCG(10),x,0.98,z,0.1,0.85,0.1,0x9aa8bc,0.9,0,0); cy(x+0.0,0.84,z+0.2,0.13,0.05,0x6a7aa0,1,8); cC(x,z,0.34,1); bx(x+0.65,0.14,z-0.1,0.3,0.26,0.3,WOOD_L); }
      function woodpileL(x,z,ry){ pushT(x,0,z,ry||0); for(var r=0;r<4;r++) for(var q=0;q<4-r;q++) cyc(-0.45+q*0.24+r*0.12,0.1+r*0.19,0,0.1,0.8,r%2?0x8a6238:0x9a7248,'z',6); bx(-0.62,0,0,0.05,0.9,0.9,WOOD); bx(0.62,0,0,0.05,0.9,0.9,WOOD); cB(0,0,0.64,0.42,1); popT(); }
      function canoe(x,z,ry,col){ pushT(x,0,z,ry||0); put(cur.main,G.hemi,0,0.3,0,0.34,0.26,1.05,col||0xe8a04a,Math.PI,0,0); bx(0,0.24,0,0.5,0.04,1.7,0xcfb08a); bx(0,0.3,-0.3,0.55,0.04,0.1,WOOD); bx(0,0.3,0.3,0.55,0.04,0.1,WOOD); bx(0.15,0.12,0.2,0.04,0.04,1.1,WOOD,0.1); cB(0,0,0.36,1.0,1); popT(); }
      function mannequin(x,z,col,ry){ pushT(x,0,z,ry||0); cy(0,0,0,0.2,0.04,WOOD,1,10); cy(0,0.04,0,0.025,0.55,WOOD,1,6); cn(0,0.12,0,0.27,0.5,col,10); cy(0,0.62,0,0.09,0.3,0xf0e0cc,0.8,8); sp(0,1.02,0,0.085,0.1,0.085,0xf0e0cc); bx(-0.14,0.86,0,0.18,0.03,0.04,0xf0e0cc); bx(0.14,0.86,0,0.18,0.03,0.04,0xf0e0cc); cC(0,0,0.2,1); popT(); }
      function fabricRack(x,z,ry){ pushT(x,0,z,ry||0); bx(-0.6,0,0,0.05,1.1,0.4,WOOD); bx(0.6,0,0,0.05,1.1,0.4,WOOD); bx(0,0.35,0,1.2,0.04,0.4,WOOD_L); bx(0,0.75,0,1.2,0.04,0.4,WOOD_L);
        var fc=[PINK,SKY,YEL,0x9ac27c,LAV,CORAL]; for(var i=0;i<6;i++){ cyc(-0.5+i*0.2,0.45,0,0.08,0.34,fc[i],'z',8); cyc(-0.5+i*0.2,0.85,0,0.08,0.34,fc[(i+3)%6],'z',8); } cB(0,0,0.62,0.22,1); popT(); }
      function mapBoard(x,z,ry){ pushT(x,0,z,ry||0); bx(-0.55,0,0,0.06,1.3,0.06,WOOD); bx(0.55,0,0,0.06,1.3,0.06,WOOD); bx(0,0.5,-0.02,1.2,0.7,0.05,0xf0e6c8); bx(0,0.5,-0.05,1.1,0.6,0.02,0xe3d7b0);
        bx(-0.25,0.62,-0.065,0.4,0.22,0.01,0x9ec98a); bx(0.2,0.45,-0.065,0.35,0.3,0.01,0x8fc7d8); bx(0.05,0.55,-0.07,0.1,0.1,0.01,CORAL); bx(-0.2,0.38,-0.065,0.3,0.15,0.01,0xe6d2a8);
        gb(0,1.22,0,1.4,0.4,0.26,0x3f8f5e,0); cF(-0.55,0,0.55,0,0.07,1); popT(); }
      function brochure(x,z){ bx(x,0,z,0.4,0.5,0.28,0x9ec98a); bx(x,0.5,z,0.5,0.28,0.1,0xf7eee0,0.0,0,-0.5); var cs=[PINK,YEL,SKY,CORAL]; for(var i=0;i<4;i++) bx(x-0.15+i*0.1,0.52,z-0.06,0.08,0.2,0.02,cs[i]); cC(x,z,0.22,1); }
      function planterBig(x,z,fcs){ cy(x,0,z,0.34,0.34,0xb8775a,1.15,10); sp(x,0.4,z,0.32,0.2,0.32,0x6a8a50); for(var i=0;i<6;i++) spS(x+Math.cos(i*1.05)*0.2,0.55+(i%2)*0.05,z+Math.sin(i*1.05)*0.2,0.1,fcs[i%fcs.length]); cC(x,z,0.36,1); }
      function greenCross(x,z){ cy(x,0,z,0.045,1.3,WOOD,1,6); bx(x,1.0,z,0.52,0.52,0.06,0xf7eee0); bx(x,1.14,z-0.04,0.34,0.1,0.03,0x79b38a); bx(x,1.0,z-0.04,0.1,0.34,0.03,0x79b38a); bx(x,1.22,z-0.04,0.1,0.01,0.03,0x79b38a); cC(x,z,0.07,1); }
      function appleBasket(x,z,cs){ bx(x,0,z,0.4,0.2,0.3,0xcfa874); for(var i=0;i<5;i++) spS(x-0.12+(i%3)*0.12,0.26,z+(i>2?0.07:-0.07),0.08,cs[i%cs.length]); cB(x,z,0.2,0.15,1); }
      function rainTub(x,z){ cy(x,0,z,0.26,0.4,0xa8785a,1,10); cy(x,0.36,z,0.22,0.04,0x8fc7d8,1,10); cC(x,z,0.26,1); }
      function squareLamp(x,z){ lampLocal(x,0,z); }
      function swingSet(x,z){ [-1,1].forEach(function(s){ bx(x+s*0.5,0,z,0.06,1.0,0.06,WOOD,0,s*0.25); }); bx(x,0.95,z,1.4,0.06,0.06,WOOD); bx(x-0.25,0.3,z,0.25,0.04,0.12,CORAL); bx(x+0.25,0.3,z,0.25,0.04,0.12,0x7a9ccf); bx(x-0.25,0.34,z,0.02,0.62,0.02,GRAYB); bx(x+0.25,0.34,z,0.02,0.62,0.02,GRAYB); cC(x-0.5,z,0.1,1); cC(x+0.5,z,0.1,1); }
      function cafeSign(x,z,txt){ sgn(txt,x,0.9,z,0.7,0.3); bx(x,0,z+0.04,0.06,0.7,0.05,WOOD); }
      function logSeat(x,z,ry){ cyc(x,0.14,z,0.14,0.55,0x9e7448,'z',8); cC(x,z,0.2,1); }

      // ── 범용 집(상점/주택) ──
      function house(o){
        var w=o.w||1.8, d=o.d||1.6, fl=o.fl||1, fh=o.fh||1.0, h=fl*fh, rh=o.rh||0.7;
        var ry=o.ry!=null?o.ry:(o.to?Math.atan2(-(o.to[0]-o.x),-(o.to[1]-o.z)):0);
        begin(o.x,o.z,ry,0,o.s||1);
        shade(w*0.68,d*0.68);
        var wall=o.wall||WALLS[0], roof=o.roof||ROOFS[0];
        bx(0,0,0,w,h,d,wall);
        bx(0,0,0,w+0.07,0.16,d+0.07,o.base||STONE2);
        if(fl>1) for(var f=1;f<fl;f++) bx(0,f*fh-0.04,0,w+0.06,0.08,d+0.06,WHITE);
        if(o.timber){ [-1,1].forEach(function(sx){ bx(sx*(w/2),0,-d/2,0.09,h,0.09,WOOD); bx(sx*(w/2),0,d/2,0.09,h,0.09,WOOD); });
          bx(0,h-0.08,-d/2,w+0.02,0.08,0.06,WOOD); }
        var rt=o.rt||'gable', topY=h;
        if(rt==='gable'){ if(o.ge){ gb(0,h,0,d+0.04,w+0.3,rh,roof,Math.PI/2); tr(0,h,-(d+0.04)/2-0.015,(w+0.3)/2*0.97,rh,wall,0); tr(0,h,-(d+0.04)/2-0.015,-(w+0.3)/2*0.97,rh,wall,0); win(0,h+rh*0.3,-(d+0.04)/2-0.03,0.22,0.24,WHITE); } else gb(0,h,0,w+0.3,d+0.3,rh,roof,0); topY=h+rh; }
        else if(rt==='hip'){ py(0,h,0,w+0.3,d+0.3,rh,roof,0); topY=h+rh; }
        else if(rt==='mansard'){
          fr(0,h,0,w+0.2,d+0.2,rh,0.76,roof,0); bx(0,h+rh-0.01,0,(w+0.2)*0.76,0.06,(d+0.2)*0.76,roof);
          var dz=-(d+0.2)/2*(1-0.25*0.4);
          [-1,1].forEach(function(s){ var dxp=s*w*0.25; bx(dxp,h+rh*0.18,dz+0.05,0.4,0.4,0.2,wall); gb(dxp,h+rh*0.18+0.4,dz+0.05,0.5,0.34,0.22,roof,0); gl(dxp,h+rh*0.18+0.08,dz-0.06,0.22,0.24,0.04); });
          topY=h+rh;
        }
        else if(rt==='thatch'){ gb(0,h-0.02,0,w+0.42,d+0.42,rh+0.12,STRAW,0); bx(0,h+rh+0.04,0,w+0.46,0.1,0.18,0xb09a58); topY=h+rh+0.1; }
        else if(rt==='flat'){ bx(0,h,0,w+0.14,0.1,d+0.14,roof); bx(0,h+0.1,-d/2,w+0.14,0.12,0.06,roof); bx(0,h+0.1,d/2,w+0.14,0.12,0.06,roof); topY=h+0.2; }
        if(o.chim){ var cxp=w*0.26, czp=d*0.15; bx(cxp,h*0.7,czp,0.26,topY-h*0.7+0.2,0.26,BRICK); bx(cxp,topY+0.2,czp,0.34,0.07,0.34,STONE2); (window.CHIMS=window.CHIMS||[]).push({v:wpos(cxp,topY+0.28,czp),s:.8}); }
        // 정면
        var fz=-d/2, dx=o.dx!=null?o.dx:0;
        if(o.shop){
          if(o.dx==null) dx=w*0.26;
          doorP(dx,fz,0.5,0.88,o.door||0x8a6a44);
          var sx0=-dx*0.9, sww=Math.min(1.0,w*0.36);
          win(sx0,0.6,fz,sww,0.46,WHITE); bx(sx0,0.0,fz-0.01,sww+0.14,0.3,0.06,o.base||STONE2);
          if(o.awn) awning(0,0.99,fz-0.02,w-0.15,0.55,o.awn[0],o.awn[1],Math.max(4,Math.round(w*2.6)));
          if(o.sign) sgn(o.sign,0,fh*0.78+0.42,fz-0.03,Math.min(1.5,w*0.62),0.34);
        } else {
          doorP(dx,fz,0.4,0.74,o.door||roof);
          var cols=Math.max(1,Math.floor((w-0.5)/0.78));
          for(var i=0;i<cols;i++){
            var wxp=-w/2+(i+0.5)*w/cols; if(Math.abs(wxp-dx)<0.5) continue;
            win(wxp,0.62,fz,0.3,0.34,WHITE);
            if(o.fbox) planter(wxp,0.2,fz-0.1,0.42,o.fbox);
          }
          if(o.sign) sgn(o.sign,dx,1.16,fz-0.03,0.95,0.3);
        }
        for(var fi=1;fi<fl;fi++){
          var cols2=Math.max(1,Math.floor((w-0.4)/0.8));
          for(var k=0;k<cols2;k++){ var wx2=-w/2+(k+0.5)*w/cols2; win(wx2,fi*fh+0.55,fz,0.3,0.36,WHITE); if(o.fbox&&fi===1) planter(wx2,fi*fh+0.3,fz-0.1,0.4,o.fbox); }
        }
        // 측면 창
        for(var fl2=0;fl2<fl;fl2++){
          pushT(w/2,0,0,-Math.PI/2); win(0,fl2*fh+0.62,0,0.32,0.36,WHITE); popT();
          pushT(-w/2,0,0,Math.PI/2); win(0,fl2*fh+0.62,0,0.32,0.36,WHITE); popT();
        }
        cB(0,0,w/2,d/2,0);
        if(o.room) doorV(o.room,o.rname||'',dx,o.rfz!=null?o.rfz:fz,w/2,d/2,o.rtheme,o.mat);
        if(o.fence){ var fw=w/2+0.5, fz2=fz-0.95, fg=o.room?1.0:0.6; fenceLine(-fw,fz2,dx-fg,fz2,o.fenceCol); fenceLine(dx+fg,fz2,fw,fz2,o.fenceCol); fenceLine(-fw,fz2,-fw,fz+0.5,o.fenceCol); fenceLine(fw,fz2,fw,fz+0.5,o.fenceCol); flowerPatch(-fw+0.45,0,fz2+0.5,0.28,5,o.x+o.z); flowerPatch(fw-0.45,0,fz2+0.5,0.28,5,o.x*3+o.z); }
        NEWSTATS.structs++;
        return {w:w,d:d,h:h,topY:topY,fz:fz,dx:dx};
      }
      // 좌표 기반 무작위 코티지
      var HOME_N=0, CAB_N=0, STALL_N=0, TENT_N=0, BOAT_N=0, SILO_N=0, HUT_N=0;
      var STALL_NAMES=['햇과일 노점','텃밭채소 노점','봄꽃 수레','이모네 과일','할머니 채소전','길모퉁이 꽃수레','호두과자 노점','만물 잡화상'];
      var HOME_THEMES=['painter','musician','gardener','scientist','bookworm','gamer','chef','fisher','sleepy','collector','tailor','athlete'];
      var HOME_NAMES=['민수','서연','지호','하은','도윤','수아','예준','지우','시우','나은','현우','다인','준서','유나','건우','소율','은우','채원','서진','가온','태양','보라','우진','미래','한결','다솜','이안','새봄','민재','아린','시현','초롱','주원','하늘','영재','별이','동하','소망','라온','푸름'];
      // 🏘️ 집들을 남쪽 마을에 몰아 두지 않고 육지 곳곳에 흩뿌린다 (물·알려진 호수/바다·다른 집과 일정 거리 확보)
      var SC_USED=[], SC_N=0;
      function scat(x,z){ if(!window.COL||!COL.inWater) return null; var EX=[[70,400,60],[178,90,45],[-166,112,26],[262,262,40],[16,500,20],[-46,556,20],[-46,531,24],[0,5,22],[30,150,14],[16,176,12]];
        for(var tr=0;tr<1600;tr++){ var k=SC_N*57+tr*13+1, rx=Math.abs(Math.sin(k*12.9898+78.233)*43758.5453)%1, rz=Math.abs(Math.sin(k*39.346+11.135)*24634.6345)%1;
          var nx=rx<0.45?-262+rx/0.45*250:(rx<0.8?-6+(rx-0.45)/0.35*40:-262+((rx-0.8)/0.2)*400), nz=rx<0.8?(140+rz*300):(480+rz*110); if(rx>=0.8){ nx=-250+rz*480; nz=480+((rx-0.8)/0.2)*115; }
          if((window.KNOWN_WATER&&KNOWN_WATER(nx,nz,8))||COL.inWater(nx,nz)||COL.inWater(nx+4,nz)||COL.inWater(nx-4,nz)||COL.inWater(nx,nz+4)||COL.inWater(nx,nz-4)) continue;
          var bad=false; for(var e=0;e<EX.length;e++) if(Math.hypot(nx-EX[e][0],nz-EX[e][1])<EX[e][2]) bad=true; if(bad) continue;
          for(var u=0;u<SC_USED.length;u++) if(Math.hypot(nx-SC_USED[u][0],nz-SC_USED[u][1])<27.5) bad=true; if(bad) continue;
          for(var ru=0;ru<REG.length;ru++){ var re=REG[ru]; if(re.hw==null) continue; var rdx=Math.max(0,Math.abs(nx-re.x)-re.hw), rdz=Math.max(0,Math.abs(nz-re.z)-re.hd), qdx=Math.max(0,Math.abs(nx-re.x)-1.4), qdz=Math.max(0,Math.abs(nz-re.z)-1.4); if(Math.hypot(rdx,rdz)<26.5||Math.hypot(qdx,qdz)<26.5) bad=true; } if(!bad&&window.LAYOUT&&LAYOUT.near(nx,nz,1.4,1.4,null)) bad=true; if(bad) continue;   // 배치 규칙: 중심 반경 25m 안에 다른 건물 발자국 금지(LAYOUT)
          SC_USED.push([nx,nz]); SC_N++; return [nx,nz]; }
        return null; }
      var FACE_HOME={home2:[1,0],home26:[1,0],home27:[0,-1],home33:[-1,0],home20:[0,1],home32:[0,1]}, NUDGE_HOME={home20:[0,-3.8],home25:[5,2],home10:[-7.8,2.2],home34:[-1.2,-9.8],home15:[7.1,9.3],home8:[0,5],home30:[-1.8,-3],home3:[-1.2,-3]};   // home20: 흩뿌린 자리 위로 나중에 도로가 지나가 도로 밖으로 3.8m 물리고 도로(+z) 쪽을 보게 함
      function cottage(x,z,seed,to){
        { var sc_=scat(x,z); if(sc_){ x=sc_[0]; z=sc_[1]; to=null; } }
        var hn=++HOME_N, htheme=HOME_THEMES[(hn-1)%HOME_THEMES.length];
        { var nd_=NUDGE_HOME['home'+hn]; if(nd_){ x+=nd_[0]; z+=nd_[1]; } }
        { var fh_=FACE_HOME['home'+hn]; if(fh_) to=[x+fh_[0]*7,z+fh_[1]*7]; }   // 흩뿌려 세운 집: 가장 가까운 도로 쪽(측정값)으로 문을 돌린다
        var r=rng(Math.floor(Math.abs(x*13+z*7+(seed||0)*31))+3);
        var kinds=['gable','gable','hip','thatch','mansard','gable','flat'];
        var rt=kinds[Math.floor(r()*kinds.length)];
        var fl=(rt==='mansard'||r()>0.72)?2:1, w=1.5+r()*0.8, d=1.35+r()*0.5;
        var wc=WALLS[Math.floor(r()*WALLS.length)], rc=ROOFS[Math.floor(r()*ROOFS.length)];
        house({s:0.72+r()*0.1,x:x,z:z,to:to||[x*0.45,z-7],w:w,d:d,fl:fl,fh:1.0,wall:wc,roof:rc,rt:rt,ge:(rt==='gable'&&r()>0.55),rh:0.6+r()*0.3,
          chim:r()>0.35,fence:r()>0.3,fbox:r()>0.5?[0xe79ab0,0xf0d86a,0xf5f0e0]:null,dx:(r()>0.5?0.25:-0.25)*w*0.4,
          door:ROOFS[Math.floor(r()*ROOFS.length)],timber:(rt==='gable'&&r()>0.8),
          room:'home'+hn,rname:HOME_NAMES[(hn-1)%HOME_NAMES.length]+'네 집',rtheme:'home:'+htheme,mat:rc});
      }

      // ── 애니메이션 파츠(별도 메시) ──
      function animMesh(lx,ly,lz,fn,afn){
        var wp=wpos(lx,ly,lz), sS=curS, sBase=baseM, sStack=stack, sCur=cur, sRy=curRy, sRyS=ryStack, sCh=curChunk;
        var tmp={main:new Batch(),glass:new Batch(),lamp:new Batch(),glow:new Batch(),trans:new Batch(),sign:new Batch(true)};
        cur=tmp; baseM=new THREE.Matrix4(); stack=[]; ryStack=[]; curRy=0;
        fn();
        cur=sCur; baseM=sBase; stack=sStack; ryStack=sRyS; curRy=sRy;
        var pivot=new THREE.Group(); pivot.position.copy(wp); pivot.rotation.y=sRy; pivot.scale.setScalar(sS);
        var inner=new THREE.Group(); pivot.add(inner);
        tmp.main.flush(); tmp.main.list.forEach(function(g){ inner.add(new THREE.Mesh(g,mainMat)); });
        tmp.lamp.flush(); tmp.lamp.list.forEach(function(g){ inner.add(new THREE.Mesh(g,lampMat)); });
        sCh.g.add(pivot);
        if(afn) self._anims.push({ch:sCh, o:inner, fn:afn});
        return inner;
      }
      function addAnim(fn){ self._anims.push({ch:curChunk, fn:fn}); }

      // ═══════════ 광장 ═══════════
      function fountain(x,z){
        begin(x,z,0,0,0.8);
        cy(0,0,0,2.55,0.1,STONE2,1,28);
        cC(0,0,2.55,0); regOnly('fountain','분수대',2.55,2.55,'plaza');
        for(var i=0;i<18;i++){ var a=i/18*Math.PI*2, th=Math.atan2(-Math.cos(a),-Math.sin(a));
          bx(Math.cos(a)*2.25,0,Math.sin(a)*2.25,0.82,0.5,0.26,0xd8cfbf,th); }
        cy(0,0.05,0,2.15,0.34,0x8fc7d8,1,28);
        cy(0,0.3,0,0.5,0.85,STONE2,0.72,14);
        cy(0,1.1,0,0.5,0.16,0xd8cfbf,2.1,18);
        cy(0,1.24,0,0.9,0.03,0x8fc7d8,1,18);
        cy(0,1.24,0,0.15,0.55,STONE2,0.55,8);
        sp(0,1.86,0,0.17,0.17,0.17,GOLD);
        // 물방울 (InstancedMesh)
        var N=16, im=new THREE.InstancedMesh(new THREE.SphereGeometry(0.05,6,5),M(0xcfeaf4,{roughness:0.3}),N);
        var wp=wpos(0,0,0); im.position.copy(wp); im.scale.setScalar(curS); im.frustumCulled=false; curChunk.g.add(im);
        var dummy=new THREE.Object3D();
        addAnim(function(t){
          for(var k=0;k<N;k++){
            var ph=(t*0.75+k/N*1.0)%1, ring=k<10, y,r,a=k*0.6283;
            if(ring){ r=0.2+1.5*ph; y=1.85+1.05*4*ph*(1-ph)-1.4*ph; a=k*Math.PI/5; }
            else { r=0.05*Math.sin(k); y=1.9+1.5*4*ph*(1-ph); a=k; }
            dummy.position.set(Math.cos(a)*r,y,Math.sin(a)*r); dummy.scale.setScalar(ring?1:0.9); dummy.updateMatrix(); im.setMatrixAt(k,dummy.matrix);
          }
          im.instanceMatrix.needsUpdate=true;
        });
        NEWSTATS.structs++;
      }
      function clockTower(x,z){
        begin(x,z,0);
        shade(1.5,1.5);
        cB(0,0,0.95,0.95,0); doorV('clocktower','시계탑',0,-0.95,0.95,0.95,'plaza',0xe8c06a);
        bx(0,0,0,1.9,0.55,1.9,STONE2);
        bx(0,0.55,0,1.4,2.6,1.4,0xe9d0bd);
        doorP(0,-0.96,0.5,0.9,0x8a6a44);
        bx(0,0.55,0,1.5,0.1,1.5,WHITE); bx(0,3.1,0,1.55,0.1,1.55,WHITE);
        for(var wy=1.2;wy<2.8;wy+=0.8){ win(0,wy,-0.7,0.26,0.4,WHITE); pushT(0,0,0,Math.PI/2); win(0,wy,-0.7,0.26,0.4,WHITE); popT(); }
        bx(0,3.2,0,1.7,1.5,1.7,0xf3e7d6);
        for(var f=0;f<4;f++){
          pushT(0,0,0,f*Math.PI/2);
          cyc(0,3.95,-0.87,0.64,0.1,0xfaf6ec,'z',24);
          for(var q=0;q<12;q++){ var qa=q*Math.PI/6, big=(q%3===0); bx(Math.sin(qa)*0.5,3.95+Math.cos(qa)*0.5-0.04,-0.94,big?0.07:0.04,big?0.1:0.07,0.02,0x8a6a44,0,-qa); }
          popT();
        }
        bx(0,4.7,0,1.9,0.1,1.9,0xd98b7a);
        py(0,4.78,0,1.8,1.8,1.5,0xd98b7a,0);
        cy(0,6.2,0,0.05,0.5,GOLD,0.4,6); sp(0,6.25,0,0.1,0.1,0.1,GOLD);
        var hands=[];
        for(var ff=0;ff<4;ff++){
          pushT(0,0,0,ff*Math.PI/2);
          var hm=animMesh(0,3.95,0,function(){ bx(0,0,-0.93,0.09,0.34,0.04,0x6a4a30); });
          var mm=animMesh(0,3.95,0,function(){ bx(0,0,-0.96,0.06,0.5,0.03,0x6a4a30); });
          popT();
          hands.push([hm,mm]);
        }
        addAnim(function(t){
          var d=new Date(), mi=d.getMinutes()+d.getSeconds()/60, hr=(d.getHours()%12)+mi/60;
          for(var i=0;i<hands.length;i++){ hands[i][0].rotation.z=hr/12*Math.PI*2; hands[i][1].rotation.z=mi/60*Math.PI*2; }
        });
        NEWSTATS.structs++;
      }
      function gazebo(x,z,roof){
        begin(x,z,0); shade(1.9,1.9);
        var gp=[], gi, g2; for(gi=0;gi<6;gi++){ var ga=gi*Math.PI/3; gp.push([Math.cos(ga)*1.3,Math.sin(ga)*1.3]); cC(gp[gi][0],gp[gi][1],0.1,0); }
        for(gi=0;gi<6;gi++){ if(gi===4) continue; g2=gp[(gi+1)%6]; cF(gp[gi][0],gp[gi][1],g2[0],g2[1],0.05,2); }
        cC(0,0,0.5,1); doorV('gazebo','정자',0,-1.3,1.6,1.6,'plaza',0x79b38a);
        cy(0,0,0,1.6,0.2,WOOD_L,1,8);
        for(var i=0;i<6;i++){ var a=i*Math.PI/3; cy(Math.cos(a)*1.3,0.2,Math.sin(a)*1.3,0.06,1.2,WHITE,1,6);
          if(i!==4){ var m=a+Math.PI/6, th=Math.atan2(-Math.cos(m),-Math.sin(m)); bx(Math.cos(m)*1.126,0.5,Math.sin(m)*1.126,1.3,0.06,0.04,WHITE,th); bx(Math.cos(m)*1.126,0.28,Math.sin(m)*1.126,1.3,0.05,0.04,WHITE,th); } }
        cy(0,1.4,0,1.55,0.08,WHITE,1,8);
        cn(0,1.46,0,1.85,0.78,roof||0x79b38a,8); sp(0,2.3,0,0.1,0.1,0.1,GOLD);
        cy(0,0.2,0,0.5,0.4,0xd9a0a0,1,8); cy(0,0.6,0,0.6,0.05,WHITE,1,8); // 중앙 테이블
        NEWSTATS.structs++;
      }
      function marketStall(x,z,ry,c1,c2,kind){
        begin(x,z,ry); shade(1.1,0.8);
        cB(0,0,0.85,0.45,0);
        [[-0.8,-0.42,1.32],[0.8,-0.42,1.32],[-0.8,0.42,1.9],[0.8,0.42,1.9]].forEach(function(p){ cy(p[0],0,p[1],0.045,p[2],WOOD,1,6); });
        bx(0,0,-0.1,1.6,0.52,0.6,WOOD_L); bx(0,0.52,-0.1,1.7,0.05,0.7,WHITE);
        awning(0,1.92,0.5,1.9,1.15,c1,c2,6);
        var cols=kind==='fruit'?[0xd98b7a,0xf0b45a,0x8bbf86]:(kind==='veg'?[0x8bbf86,0xe8a04a,0xd98b7a]:[0xf0d86a,0xe79ab0,0xb9a0d8]);
        for(var i=0;i<3;i++){ bx(-0.55+i*0.55,0.57,-0.15,0.4,0.14,0.36,0xb88f5e); for(var j=0;j<4;j++) spS(-0.55+i*0.55+(j%2-0.5)*0.16,0.74,-0.15+(j>1?0.08:-0.08),0.08,cols[i]); }
        bx(0.6,0,-0.7,0.3,0.28,0.3,0xb88f5e); bx(-0.62,0,-0.7,0.3,0.2,0.3,0xb88f5e);
        // 뒷방: 노점 뒤쪽 판자벽 + 문 (뒤로 돌아가 들어간다)
        var sn=++STALL_N;
        pushT(0,0,0,Math.PI);
        bx(0,0,-0.4,1.66,1.5,0.08,WOOD_L); bx(0,1.38,-0.4,1.7,0.12,0.12,WOOD);
        doorP(0,-0.44,0.5,0.9,c1); win(0.62,0.95,-0.44,0.22,0.22,WHITE); win(-0.62,0.95,-0.44,0.22,0.22,WHITE);
        doorV('stall'+sn,STALL_NAMES[sn-1]||('노점 '+sn),0,-0.47,0.85,0.45,'small:stall',c1);
        popT();
        NEWSTATS.structs++;
      }
      function statue(x,z,kind,col){
        begin(x,z,0); col=col||0xd6d0c4;
        cC(0,0,0.42,0);
        cy(0,0,0,0.42,0.12,STONE2,0.9,10); bx(0,0.1,0,0.56,0.46,0.56,0xd8cfbf);
        cy(0,0.56,0,0.18,0.52,col,0.6,10); sp(0,1.18,0,0.15,0.15,0.15,col);
        if(kind==='knight'){ bx(0.28,0.6,0,0.04,0.7,0.04,0xbfc6cf); bx(0.28,0.74,0,0.2,0.04,0.04,GOLD); cn(0,1.3,0,0.1,0.18,0xd98b7a,8); }
        else if(kind==='cat'){ cn(-0.08,1.3,0,0.05,0.12,col,4); cn(0.08,1.3,0,0.05,0.12,col,4); sp(0,0.7,0.2,0.07,0.2,0.07,col); }
        else { cy(0,1.3,0,0.12,0.04,0x79b38a,1,8); bx(0.2,0.8,0,0.22,0.05,0.05,col,0,0.5); }
        NEWSTATS.structs++;
      }
      function noticeBoard(x,z){
        begin(x,z,0);
        cF(-0.6,0,0.6,0,0.08,2);
        cy(-0.6,0,0,0.05,1.4,WOOD,1,6); cy(0.6,0,0,0.05,1.4,WOOD,1,6);
        bx(0,0.65,0,1.4,0.8,0.08,0xd8bf94);
        gb(0,1.42,0,1.6,0.4,0.28,0x8a6a44,0);
        var cs=[0xf7eee0,0xf0d86a,0xe79ab0,0x8fc7d8,0xf7eee0];
        for(var i=0;i<5;i++) bx(-0.5+i*0.25,0.78-(i%2)*0.3,-0.06,0.2,0.24,0.02,cs[i],0,(i-2)*0.06);
        NEWSTATS.structs++;
      }
      function cafeTerrace(x,z,to){
        var info=house({s:0.9,x:x,z:z,to:to,w:2.4,d:1.9,fl:1,fh:1.3,wall:0xf5d9bf,roof:0xa8785a,rt:'hip',rh:0.75,shop:true,awn:[0xe79ab0,0xf7eee0],sign:'카페',chim:true,door:0xa8785a,room:'cafe',rname:'카페',rtheme:'plaza cafe',mat:0xe79ab0});
        // 테라스 (현재 프레임: 집 로컬)
        var tp=[[-2.0,-1.4],[-2.1,-2.5],[2.8,-1.7]];
        tp.forEach(function(p,i){
          cy(p[0],0,p[1],0.04,0.42,WOOD,1,6); cy(p[0],0.42,p[1],0.27,0.04,WHITE,1,10);
          cy(p[0],0,p[1],0.1,0.02,WOOD,1,6);
          var pc=[0xe79ab0,0x8fc7d8,0xf0d86a][i];
          cy(p[0],0.44,p[1],0.03,1.0,GRAYB,1,5); cn(p[0],1.2,p[1],0.62,0.3,pc,10);
          bx(p[0]-0.4,0,p[1],0.22,0.26,0.22,WOOD_L); bx(p[0]+0.4,0,p[1],0.22,0.26,0.22,WOOD_L); cC(p[0],p[1],0.34,1);
        });
        fenceLine(-1.7,-2.3,-0.1,-2.3,0xa8785a); fenceLine(1.35,-2.3,1.7,-2.3,0xa8785a);
        cafeSign(2.0,-2.3,'카페'); bench(-2.0,-0.6,Math.PI/2,0xa8785a); pot(-1.3,-1.0,0xb8775a,PINK); pot(2.5,-1.0,0xb8775a,YEL);
      }
      function postOffice(x,z,to){
        house({s:0.9,x:x,z:z,to:to,w:2.2,d:1.8,fl:1,fh:1.3,wall:0xcfe0ee,roof:0x7a9ccf,rt:'gable',rh:0.7,shop:true,awn:[0x7a9ccf,0xf7eee0],sign:'우체국',chim:true,door:0x7a9ccf,room:'post',rname:'우체국',rtheme:'mail',mat:0xd98b7a});
        // 우체통
        cy(2.65,0,-1.25,0.17,0.5,0xd98b7a,1,10); dm(2.65,0.5,-1.25,0.17,0.18,0xd98b7a); bx(2.65,0.2,-1.43,0.12,0.03,0.02,0x6a4a30); cC(2.65,-1.25,0.18,1);
        mailbox(2.55,-2.15,0x7a9ccf); mailbox(2.95,-2.15,0xe8c06a); mailbox(3.35,-2.15,0xd98b7a);
        crate(-1.75,-1.3,0.5,0.2,0xcfa874); crate(-1.65,-1.9,0.42,-0.3,0xb88f5e); bx(-1.75,0.4,-1.3,0.36,0.3,0.36,0xe3c9a0,0.5);
        bikeRed(-2.0,-2.8,Math.PI/2); cy(-1.3,0,-0.95,0.03,1.3,GRAYB,1,5); tr(-1.3,1.0,-0.95,0.35,0.22,0xf0d86a,0);
      }
      function pharmacy(x,z,to){
        house({s:0.9,x:x,z:z,to:to,w:2.1,d:1.8,fl:1,fh:1.3,wall:0xe3f1e6,roof:0x79b38a,rt:'hip',rh:0.65,shop:true,awn:[0x79b38a,0xf7eee0],sign:'약국',door:0x79b38a,room:'pharmacy',rname:'약국',rtheme:'herbs',mat:0x79b38a});
        greenCross(2.6,-1.3); herbBox(-1.8,-1.2,0.8,Math.PI/2); herbBox(-1.8,-2.1,0.8,Math.PI/2); herbBox(-1.5,-3.0,0.7,0); pot(2.45,-2.2,0xb8775a,0x9ac27c); bench(2.9,-2.6,0,0xcfc4b2);
                bx(-1.2,1.0,-0.95,0.34,0.1,0.05,0x79b38a); bx(-1.2,0.88,-0.95,0.1,0.34,0.05,0x79b38a);
      }
      function bakery(x,z,to){
        house({s:0.9,x:x,z:z,to:to,w:2.2,d:1.8,fl:1,fh:1.3,wall:0xf5d9bf,roof:0xd98b7a,rt:'gable',rh:0.7,shop:true,awn:[0xd98b7a,0xf7eee0],sign:'빵집',chim:true,door:0xd98b7a,room:'bakery',rname:'빵집',rtheme:'bread',mat:0xe8a04a});
        breadCart(-1.95,-1.6,0.15); chalk(-1.7,-2.6,0.3); pot(-1.3,-0.95,0xb8775a,PINK); pot(2.55,-1.1,0xb8775a,YEL); pot(2.8,-1.7,0xb8775a,CORAL); bench(2.9,-2.5,0,0xcfa874);
      }
      function flowerShop(x,z,to){
        house({s:0.9,x:x,z:z,to:to,w:2.0,d:1.7,fl:1,fh:1.3,wall:0xe3f1e6,roof:0xd9a0a0,rt:'hip',rh:0.65,shop:true,awn:[0xe79ab0,0xf7eee0],sign:'꽃집',door:0xe79ab0,room:'flower',rname:'꽃집',rtheme:'flowers',mat:0xe79ab0});
        flowerStand(-1.85,-1.3,Math.PI/2); flowerStand(-1.85,-2.3,Math.PI/2); bucketF(2.5,-1.15,FLOWC); bucketF(2.8,-1.5,[YEL,PINK]); bucketF(2.45,-1.85,[LAV,PINK]); bucketF(2.9,-2.1,[CORAL,YEL]);
        trellis(3.3,-0.7,1.1,Math.PI/2); pot(-1.3,-0.9,0xb8775a,LAV);
      }
      function generalStore(x,z,to){
        house({s:0.9,x:x,z:z,to:to,w:2.2,d:1.8,fl:2,fh:1.1,wall:0xf6e6b0,roof:0xa8785a,rt:'gable',ge:false,rh:0.7,shop:true,awn:[0xe8c06a,0xf7eee0],sign:'잡화점',chim:true,fbox:[0xe79ab0,0xf5f0e0],door:0xa8785a,room:'store',rname:'잡화점',rtheme:'general',mat:0xe8c06a});
        crate(-1.8,-1.3,0.5,0.15); bx(-1.8,0.4,-1.3,0.36,0.3,0.36,0xc9a06e,0.4); crate(-1.7,-2.0,0.45,-0.2,0xc9a06e); barrel(-2.35,-1.0,0.22,0x8a6238); barrel(-2.2,-2.6,0.22,0xa8785a); appleBasket(2.5,-1.2,[0xd98b7a,0xf0b45a,0x8bbf86]); appleBasket(2.9,-1.7,[0xe8a04a,0xf0d86a]); crate(2.6,-2.3,0.45,0.2,0xc9a06e);
      }

      function lampLocal(x,y,z){
        cC(x,z,0.12,1);
        cy(x,y,z,0.1,0.16,STONE2,0.75,8); cy(x,y+0.14,z,0.035,1.3,GRAYB,1,6);
        bx(x,y+1.4,z,0.2,0.04,0.04,GRAYB); lampBall(x,y+1.52,z,0.12); cn(x,y+1.62,z,0.16,0.14,0x8a6a44,8);
      }
      function lampPost(x,z){ begin(x,z,0); lampLocal(0,0,0); }

      // ═══════════ 동쪽 해안 ═══════════
      function lighthouse(x,z){
        begin(x,z,0); shade(1.7,1.7);
        cC(0,0,1.2,0); doorV('lighthouse','등대',0,-1.2,1.2,1.2,'sea',0x7a9ccf);
        [[1.0,0.9,0.5],[-0.9,1.0,0.4],[1.5,0.4,0.4],[-1.2,-0.4,0.35]].forEach(function(r){ sp(r[0]*1.1,0.12,r[1]*1.1,r[2],r[2]*0.7,r[2],0xb7b1a6); cC(r[0]*1.1,r[1]*1.1,r[2]*0.8,1); });
        cy(0,0,0,1.2,0.4,0xc3bbac,0.88,18);
        var rb=0.95, step=0.085;
        for(var i=0;i<4;i++){ var r0=rb-step*i*1.0; cy(0,0.4+i*0.95,0,r0,0.95,i%2?0xf7eee0:0xd98b7a,(r0-step)/r0,18); }
        doorP(0,-1.0,0.42,0.74,0x7a9ccf);
        for(var wy=0;wy<3;wy++){ var rr=rb-step*(wy+1)*1.0+0.01; gl(0,1.6+wy*0.95,-rr,0.16,0.26,0.06); }
        cy(0,4.18,0,0.86,0.1,0x8f8a84,1,18);
        for(var p=0;p<10;p++){ var pa=p/10*Math.PI*2; cy(Math.cos(pa)*0.8,4.28,Math.sin(pa)*0.8,0.025,0.32,WHITE,1,5);
          var m2=pa+Math.PI/10, th=Math.atan2(-Math.cos(m2),-Math.sin(m2)); bx(Math.cos(m2)*0.79,4.55,Math.sin(m2)*0.79,0.52,0.035,0.035,WHITE,th); }
        put(cur.lamp,cylCG(14),0,4.78,0,0.42,0.5,0.42,0xfff0c0);
        for(var q=0;q<4;q++){ var qa=q*Math.PI/2+Math.PI/4; cy(Math.cos(qa)*0.42,4.28,Math.sin(qa)*0.42,0.03,0.5,0xf7eee0,1,5); }
        cy(0,5.03,0,0.55,0.08,0x8f8a84,1,14);
        cn(0,5.1,0,0.58,0.62,0xd98b7a,14); sp(0,5.76,0,0.07,0.07,0.07,GOLD);
        // 빔
        var wp=wpos(0,4.78,0), pivot=new THREE.Group(); pivot.position.copy(wp); curChunk.g.add(pivot);
        var bg=new THREE.ConeGeometry(1.5,10,14,1,true); bg.rotateZ(Math.PI/2); bg.translate(5,0,0);
        var b1=new THREE.Mesh(bg,beamMat), b2=new THREE.Mesh(bg,beamMat); b2.rotation.y=Math.PI; pivot.add(b1); pivot.add(b2);
        b1.frustumCulled=false; b2.frustumCulled=false; pivot.visible=false;
        addAnim(function(t,dt,n){ pivot.visible=n>0.3; if(pivot.visible) pivot.rotation.y=t*0.8; });
        ropeCoil(-2.0,-2.0); ropeCoil(-2.4,-1.5,0xcfa874); lifebuoy(2.1,-1.9); stonePath(0,-2.3,0.1,-4.6,6); bench(-2.6,-3.0,0,0xcfc4b2); barrel(2.5,-1.0,0.2,0xa8785a);
        NEWSTATS.structs++;
      }
      function pier(x,z){
        begin(x,z,0);
        (function(){ var pw=wpos(3.9,0,0); BRIDGES.push([pw.x,pw.z,4.1,0.92]); })();   // 걸을 수 있는 판자 데크
        cF(0.9,-0.84,3.9,-0.84,0.04,2); cF(5.15,-0.84,7.9,-0.84,0.04,2); cF(0.9,0.84,5.35,0.84,0.04,2); cF(6.6,0.84,7.9,0.84,0.04,2); cF(7.85,-0.8,7.85,-0.52,0.05,2); cF(7.85,0.52,7.85,0.8,0.05,2);
        (function(){ var gp=wpos(8.35,0,0); BRIDGES.push([gp.x,gp.z,0.75,0.6]); })();   // 보트3 연결 널빤지
        for(var pk=0;pk<6;pk++){ cC(pk*1.45+0.9,-0.82,0.1,0); cC(pk*1.45+0.9,0.82,0.1,0); }
        cB(3.7,0.47,0.42,0.3,1); cC(5.0,0.55,0.2,1);
        regOnly('pier','부두',4.0,0.85,'sea',-0.9);
        bx(3.9,0.42,0,8.0,0.1,1.7,WOOD_L);
        for(var i=0;i<16;i++) bx(i*0.5+0.1,0.52,0,0.035,0.01,1.7,0x8a6a44);
        for(var k=0;k<6;k++){ cy(k*1.45+0.9,-0.5,0.78,0.09,1.0,0x7a5a38,1,8); cy(k*1.45+0.9,-0.5,-0.78,0.09,1.0,0x7a5a38,1,8);
          cy(k*1.45+0.9,0.52,0.82,0.04,0.42,WHITE,1,6); cy(k*1.45+0.9,0.52,-0.82,0.04,0.42,WHITE,1,6); }
        bx(3.14,0.88,-0.82,4.5,0.045,0.04,WHITE); bx(6.525,0.88,-0.82,2.75,0.045,0.04,WHITE); bx(3.125,0.88,0.82,4.45,0.045,0.04,WHITE); bx(7.25,0.88,0.82,1.3,0.045,0.04,WHITE);
        bx(8.45,0.5,0,1.3,0.06,1.0,WOOD_L); bx(8.45,0.45,-0.48,1.3,0.04,0.04,0x8a6a44); bx(8.45,0.45,0.48,1.3,0.04,0.04,0x8a6a44);
        bx(-0.1,0,0,0.6,0.24,1.5,WOOD_L); bx(0.25,0,0,0.5,0.4,1.55,WOOD_L);
        cy(2.2,0.52,-0.62,0.09,0.24,DARK,0.8,8); cy(7.1,0.52,0.62,0.09,0.24,DARK,0.8,8); cy(7.4,0.52,-0.62,0.09,0.24,DARK,0.8,8);
        bx(3.4,0.52,0.5,0.46,0.4,0.46,0xb88f5e); bx(3.95,0.52,0.4,0.34,0.3,0.34,0xc9a06e); bx(3.7,0.92,0.45,0.3,0.24,0.3,0xb88f5e);
        cy(5.0,0.52,0.55,0.2,0.42,0xa8785a,1.0,10); cy(5.0,0.94,0.55,0.2,0.03,0x8a6a44,1,10);
        sp(2.3,0.56,0.5,0.28,0.05,0.2,0xd8c8a0);
        lampLocal(2.4,0.52,-0.7); lampLocal(6.8,0.52,0.7);
        bx(7.7,0.52,-0.66,0.1,0.35,0.28,WOOD); bx(7.7,0.52,0.66,0.1,0.35,0.28,WOOD); bx(7.5,0.52,0,0.5,0.06,1.1,WOOD_L);
        NEWSTATS.structs++;
      }
      function sailBoat(x,z,ry,hull,sail,sail2,dry){
        begin(x,z,ry,-0.02,1.25);
        put(cur.main,G.hemi,0,0.46,0,0.52,0.46,1.18,hull,Math.PI,0,0);
        bx(0,0.36,0,0.62,0.04,1.5,0xcfb08a);
        bx(0,0.3,0,0.03,0.05,0.0,hull);
        cy(0,0.36,-0.15,0.035,2.0,WOOD,1,6);
        tr(0,0.5,-0.15,1.1,1.65,sail,-Math.PI/2); tr(0,0.55,-0.22,0.75,1.3,sail2,Math.PI/2);
        tr(0,2.3,-0.15,0.22,0.14,0xd98b7a,-Math.PI/2);
        // 선실(문은 부두/널빤지 쪽) — 선미에 작은 오두막
        var zc=0.72, bn=++BOAT_N;
        bx(0,0.4,zc,0.64,0.5,0.62,0xf3e7d6); gb(0,0.9,zc,0.8,0.78,0.2,hull,0); bx(0,0.86,zc,0.7,0.05,0.68,WOOD);
        pushT(0,0.4,zc,dry); doorP(0,-0.32,0.28,0.4,hull); popT();
        pushT(0,0.4,zc,dry+Math.PI); win(0,0.36,-0.32,0.2,0.2,WHITE); popT();
        pushT(0,0.48,zc,dry); doorV('boat'+bn,(['해돋이호','갈매기호','은파호','순풍호'][(bn-1)%4])+' 선실',0,-0.32,0.32,0.31,'small:boat',hull); popT();
        NEWSTATS.structs++;
      }
      function fishMarket(x,z,to){
        var ry=Math.atan2(-(to[0]-x),-(to[1]-z)); begin(x,z,ry,0,0.85); shade(2.2,1.7);
        cB(0,0.1,1.55,0.9,0); doorV('fish','생선가게',0,-0.95,1.55,0.9,'market',0x7a9ccf);
        cF(2.3,-0.1,2.3,0.9,0.06,2); cC(-2.1,-0.6,0.22,1);
        [[-1.5,-0.9],[1.5,-0.9],[-1.5,0.9],[1.5,0.9]].forEach(function(p){ cy(p[0],0,p[1],0.06,1.35,WOOD,1,6); });
        bx(0,0,0.95,3.2,1.3,0.08,0xcfe0ee); bx(-1.55,0,0,0.08,1.3,1.9,0xcfe0ee);
        gb(0,1.35,0,3.6,2.5,0.6,0x7a9ccf,0);
        awning(0,1.4,-1.05,3.4,0.55,0x7a9ccf,WHITE,8);
        sgn('생선가게',0,1.65,-1.2,1.3,0.34);
        bx(0,0,-0.45,2.7,0.5,0.7,0xe9d9c0); bx(0,0.5,-0.45,2.8,0.05,0.8,WHITE);
        for(var i=0;i<6;i++){ sp(-1.0+i*0.4,0.6,-0.45+(i%2)*0.1,0.14,0.04,0.06,i%2?0xc6d4e0:0xe79a8a); }
        bx(0.9,0,0.45,0.7,0.32,0.45,0xcfe6ef); bx(-0.9,0,0.5,0.6,0.3,0.45,0xb88f5e);
        // 건조대
        bx(2.3,0,-0.1,0.06,1.1,0.06,WOOD); bx(2.3,0,0.9,0.06,1.1,0.06,WOOD); bx(2.3,1.05,0.4,0.08,0.05,1.1,WOOD);
        for(var j=0;j<4;j++){ sp(2.3,0.88,0.0+j*0.27,0.04,0.15,0.07,0xc6d4e0); }
        // 통/그물
        cy(-2.1,0,-0.6,0.22,0.45,0xa8785a,1,10); sp(-2.2,0.1,0.3,0.35,0.1,0.28,0xd8c8a0);
        iceCrate(-2.5,-1.7,0.1); iceCrate(-2.55,-2.3,-0.25); fishRack(2.7,-1.9,0); netDrape(-2.9,-3.1,0.3); barrel(2.5,-2.9,0.2,0xa8785a);
        NEWSTATS.structs++;
      }
      function boatHouse(x,z,to){
        var ry=Math.atan2(-(to[0]-x),-(to[1]-z)); begin(x,z,ry,0,0.9); shade(2.3,2.0);
        cB(0,0,1.5,1.3,0); cB(0,-2.6,0.45,0.95,1); cB(2.0,-0.7,0.2,0.2,1); cC(-2.0,-0.8,0.2,1); doorV('boathouse','보트하우스',-1.15,-1.31,1.5,1.3,'sea',0x7a9ccf);
        bx(0,0,0,3.0,1.3,2.6,0xdcc9ab); bx(0,0,0,3.06,0.16,2.66,STONE2);
        gb(0,1.3,0,3.4,3.0,0.85,0x7a9ccf,0);
        bx(0,0,-1.31,1.6,1.0,0.04,0x7c7a88); // 열린 큰 문
        bx(-0.95,0,-1.34,0.12,1.05,0.1,WHITE); bx(0.95,0,-1.34,0.12,1.05,0.1,WHITE); bx(0,1.0,-1.34,2.0,0.1,0.1,WHITE);
        win(1.2,0.9,-1.31,0.3,0.34); doorP(-1.15,-1.33,0.42,0.8,0x7a9ccf);
        // 슬립웨이 + 보트
        bx(0,0,-2.0,1.4,0.06,1.4,0xb88f5e,0,0,0.12);
        put(cur.main,G.hemi,0.0,0.34,-2.6,0.48,0.32,1.0,0xe79ab0,Math.PI,0,0);
        bx(2.0,0,-0.7,0.4,0.4,0.4,0xb88f5e); cy(-2.0,0,-0.8,0.2,0.4,0xd98b7a,1,10); sp(-2.0,0.5,-0.8,0.12,0.12,0.12,0xf0d86a);
        lampLocal(1.9,0,-1.9);
        NEWSTATS.structs++;
      }
      function beachCafe(x,z,to){
        var ry=Math.atan2(-(to[0]-x),-(to[1]-z)); begin(x,z,ry,0,0.85); shade(2.4,2.2);
        cC(0,0,1.3,0); cB(-1.3,-1.65,0.6,0.25,0); cC(-2.0,-1.2,0.08,1); cC(2.0,-1.2,0.08,1); doorV('beachcafe','해변카페',0.5,-1.25,1.3,1.3,'sea',0xe8c06a);
        cy(0,0,0,1.25,0.95,0xe3c9a0,1,16); cy(0,0,0,1.3,0.14,STONE2,1,16);
        for(var i=0;i<5;i++){ var a=-Math.PI/2+(i-2)*0.45; gl(Math.cos(a)*1.25,0.35,Math.sin(a)*1.25,0.3,0.4,0.06); }
        cy(0,0.9,0,2.2,0.14,0xc9b476,0.96,18);
        cn(0,0.95,0,2.1,1.25,STRAW,18); cn(0,2.15,0,0.12,0.4,0xb09a58,6);
        for(var p=0;p<6;p++){ var pa=p/6*Math.PI*2; cy(Math.cos(pa)*1.8,0,Math.sin(pa)*1.8,0.05,1.0,WOOD,1,6); }
        // 바 카운터
        bx(-1.3,0,-1.65,1.1,0.55,0.4,0xe3c9a0); bx(-1.3,0.55,-1.65,1.2,0.06,0.5,WOOD_L); doorP(0.5,-1.26,0.45,0.8,0x5aa8a0);
        for(var s=0;s<4;s++){ cy(-1.8+s*0.3,0,-2.15,0.04,0.38,WOOD,1,6); cy(-1.8+s*0.3,0.38,-2.15,0.14,0.05,[0xe79ab0,0x8fc7d8,0xf0d86a,0x8bbf86][s],1,8); }
        sgn('해변바',-1.1,1.15,-1.35,1.3,0.34);
        // 횃불 / 파라솔
        [-2.0,2.0].forEach(function(tx){ cy(tx,0,-1.2,0.03,1.2,WOOD,1,5); lampBall(tx,1.3,-1.2,0.1,0xffc070); });
        cy(2.6,0,-0.5,0.025,1.2,GRAYB,1,5); cn(2.6,1.0,-0.5,0.7,0.3,0xe79ab0,10); cy(2.6,0,-0.5,0.3,0.03,WOOD_L,1,8);
        cy(-2.6,0,-0.6,0.025,1.2,GRAYB,1,5); cn(-2.6,1.0,-0.6,0.7,0.3,0x8fc7d8,10);
        bx(2.5,0,-1.6,0.5,0.12,1.0,0xf7eee0,0.3);
        put(cur.main,G.sph,-2.4,0.8,0.8,0.12,0.8,0.035,0xf0d86a,0,0,0.2);
        NEWSTATS.structs++;
      }
      function surfShop(x,z,to){
        house({s:0.9,x:x,z:z,to:to,w:2.1,d:1.6,fl:1,fh:1.2,wall:0xcfe6d4,roof:0xe79ab0,rt:'gable',rh:0.65,shop:true,awn:[0x5aa8a0,0xf7eee0],sign:'서핑',door:0x5aa8a0,room:'surfshop',rname:'서핑숍',rtheme:'surf',mat:0x5aa8a0});
        var cs=[0xe79ab0,0xf0d86a,0x8fc7d8,0xd98b7a,0xb9a0d8];
        for(var i=0;i<5;i++){ put(cur.main,G.sph,1.5+i*0.0,0.8,-0.9-i*0.2,0.13,0.8,0.035,cs[i],0,0,-0.2+i*0.0); put(cur.main,G.sph,1.5,0.8,-0.93-i*0.2,0.05,0.76,0.03,0xf7eee0,0,0,-0.2); }
        bx(1.2,0.0,-0.7,0.06,1.1,0.06,WOOD); bx(1.2,0,-1.9,0.06,1.1,0.06,WOOD);
      }
      function harborCrane(x,z,to){
        var ry=Math.atan2(-(to[0]-x),-(to[1]-z)); begin(x,z,ry,0,0.7); shade(1.0,1.0);
        cB(0,0,0.65,0.65,0); doorV('crane','항구 크레인',0,-0.65,0.65,0.65,'sea',0xe8b060);
        bx(0,0,0,1.3,0.22,1.3,0xb7b1a6); bx(0,0.22,-0.5,0.6,0.8,0.3,0x8a6a44); doorP(0,0.22,-0.66,0.34,0.62,0xe8b060);
        [[-0.3,-0.3],[0.3,-0.3],[-0.3,0.3],[0.3,0.3]].forEach(function(p){ cy(p[0],0.2,p[1],0.045,2.7,0xe8b060,0.8,6); });
        for(var r=0;r<4;r++){ bx(0,0.7+r*0.65,-0.3,0.6,0.04,0.04,0xe8b060); bx(0,0.7+r*0.65,0.3,0.6,0.04,0.04,0xe8b060); bx(-0.3,0.7+r*0.65,0,0.04,0.04,0.6,0xe8b060); bx(0.3,0.7+r*0.65,0,0.04,0.04,0.6,0xe8b060); }
        cy(0,2.9,0,0.5,0.1,0x9aa0a8,1,10);
        var arm=animMesh(0,3.0,0,function(){
          bx(0,0,0,0.75,0.5,0.85,0xe8c06a); gl(0,0.1,-0.43,0.5,0.28,0.05);
          bx(0,0.5,-1.6,0.12,0.1,3.3,0xe8b060); bx(0,0.5,0.4,0.12,0.1,0.5,0xe8b060);
          bx(0,0.1,0.75,0.5,0.4,0.4,DARK);
          bx(0,0.05,-2.9,0.03,0.5,0.03,0x9aa0a8); bx(0,-0.05,-2.9,0.2,0.1,0.2,0xb88f5e);
          bx(0,0.55,-0.1,0.1,0.55,0.1,0xe8b060);
        },function(t){ arm.rotation.y=Math.sin(t*0.22)*0.55; });
        NEWSTATS.structs++;
      }

      // ═══════════ 농장 ═══════════
      function barn(x,z,to){
        var ry=Math.atan2(-(to[0]-x),-(to[1]-z)); begin(x,z,ry,0,0.9); shade(2.2,2.7);
        cB(0,0,1.5,1.8,0); doorV('barn','헛간',0,-1.86,1.5,1.8,'farm',0xc9675a);
        bx(0,0,0,3.0,1.55,3.6,RED_BARN); bx(0,0,0,3.06,0.16,3.66,STONE2);
        gb(0,1.55,0,3.64,3.3,1.1,0xb0786a,Math.PI/2); tr(0,1.55,-1.835,1.65,1.1,RED_BARN,0); tr(0,1.55,-1.835,-1.65,1.1,RED_BARN,0);
        // 흰 문 + X
        bx(0,0,-1.81,1.35,1.2,0.06,WHITE); bx(0,0.1,-1.85,1.15,0.06,0.04,RED_BARN); bx(0,1.0,-1.85,1.15,0.06,0.04,RED_BARN);
        bx(0,0.1,-1.86,0.07,1.45,0.04,WHITE,0,0.75); bx(0,0.1,-1.86,0.07,1.45,0.04,WHITE,0,-0.75);
        bx(-0.68,0,-1.85,0.06,1.2,0.04,WHITE); bx(0.68,0,-1.85,0.06,1.2,0.04,WHITE);
        bx(0,1.5,-1.81,0.6,0.5,0.05,WHITE); bx(0,1.58,-1.84,0.46,0.34,0.04,0x8a6a44);
        win(1.15,0.9,-1.8,0.28,0.34,WHITE); win(-1.15,0.9,-1.8,0.28,0.34,WHITE);
        for(var i=0;i<3;i++){ pushT(1.51,0,-0.9+i*0.9,-Math.PI/2); win(0,0.85,0,0.28,0.3,WHITE); popT(); }
        hayBale(2.45,-2.2,0.3); hayBale(2.55,-1.55,-0.2); bx(2.5,0.42,-2.0,0.62,0.4,0.42,STRAW,0.1); crate(-2.2,-2.3,0.5,0.1,0xcfa874); trough(-2.55,-1.2,Math.PI/2,1.2);
        fenceLine(3.4,-3.6,5.6,-3.6,0xb88f5e); fenceLine(5.6,-3.6,5.6,-0.8,0xb88f5e); fenceLine(3.4,-0.8,5.6,-0.8,0xb88f5e); fenceLine(3.4,-3.6,3.4,-2.7,0xb88f5e); fenceLine(3.4,-1.6,3.4,-0.8,0xb88f5e);
        hayBale(4.7,-1.6,0.4); trough(4.4,-3.1,0,1.2); lanternPost(-3.0,-0.8,0xffc070);
        NEWSTATS.structs++;
      }
      
      function silo(x,z,r,h){
        r=r||0.8; h=h||3.2; begin(x,z,0,0,0.92); shade(r*1.3,r*1.3);
        cC(0,0,r,0); var sln=++SILO_N; doorV(sln===1?'silo':'silo'+sln,sln===1?'사일로':'사일로 '+sln,0,-r,r,r,sln===1?'farm':'small:silo',0xb0786a);
        cy(0,0,0,r,h,0xdcd6c8,1,14); for(var i=1;i<6;i++) cy(0,i*h/6,0,r+0.02,0.07,0xb0a898,1,14);
        dm(0,h,0,r+0.02,r*0.85,0xb0786a); cn(0,h+r*0.8,0,0.12,0.3,GRAYB,6);
        bx(0,0,-r+0.0,0.4,0.7,0.05,0x8a6a44);
        NEWSTATS.structs++;
      }
      function windmill(x,z,to){
        var ry=Math.atan2(-(to[0]-x),-(to[1]-z)); begin(x,z,ry,0,0.85); shade(1.4,1.4);
        cC(0,0,1.05,0); doorV('windmill','풍차',0,-1.0,1.1,1.1,'farm',0x7a9ccf);
        cy(0,0,0,1.05,3.0,0xf3e7d6,0.62,10); cy(0,0,0,1.12,0.2,STONE2,1,10);
        cy(0,3.0,0,0.75,0.14,0xb0786a,1.15,10);
        cn(0,3.1,0,0.85,1.0,0xd98b7a,10); sp(0,4.15,0,0.1,0.1,0.1,GOLD);
        doorP(0,-1.0,0.45,0.8,0x7a9ccf);
        gl(0,1.7,-0.82,0.2,0.3,0.06); gl(0,2.4,-0.7,0.18,0.26,0.06);
        bx(0.0,2.1,-0.55,0.5,0.1,0.55,WOOD);
        var blades=animMesh(0,3.0,-0.95,function(){
          cyc(0,0,0.12,0.14,0.3,WOOD,'z',8);
          for(var k=0;k<4;k++){ pushT(0,0,0,0,0,k*Math.PI/2);
            bx(0,0,0,0.1,1.95,0.07,WOOD); bx(0.27,0.35,0,0.42,1.5,0.03,0xf7eee0);
            bx(0.27,0.35,0,0.42,0.04,0.045,WOOD); bx(0.27,0.75,0,0.42,0.04,0.045,WOOD); bx(0.27,1.15,0,0.42,0.04,0.045,WOOD); popT(); }
        },function(t,dt){ blades.rotation.z+=dt*0.7; });
        NEWSTATS.structs++;
      }
      function greenhouse(x,z,to){
        var ry=Math.atan2(-(to[0]-x),-(to[1]-z)); begin(x,z,ry,0,0.9); shade(2.2,1.5);
        cB(0,0,1.5,0.95,0); doorV('greenhouse','온실',0,-0.95,1.5,0.95,'farm',0x79b38a);
        bx(0,0,0,3.0,0.28,1.9,STONE2);
        ts(0,0.28,0,2.9,0.85,1.8,0xdaf0f4);
        put(cur.trans,G.gable,0,1.13,0,2.9,0.6,1.8,0xdaf0f4,0,0,0);
        [-1.45,-0.5,0.5,1.45].forEach(function(px){ bx(px,0.28,-0.9,0.05,0.85,0.05,WHITE); bx(px,0.28,0.9,0.05,0.85,0.05,WHITE); });
        bx(-1.45,0.28,0,0.05,0.85,0.05,WHITE); bx(1.45,0.28,0,0.05,0.85,0.05,WHITE);
        bx(0,1.1,-0.9,2.95,0.05,0.05,WHITE); bx(0,1.1,0.9,2.95,0.05,0.05,WHITE);
        bx(0,1.73,0,3.0,0.06,0.06,WHITE);
        bx(0,0.28,-0.93,0.6,0.85,0.05,0xcfe6d4);
        for(var r=0;r<3;r++){ bx(-0.9+r*0.9,0.3,0.1,0.55,0.18,1.2,0x9a7a52); for(var q=0;q<5;q++) spS(-1.1+r*0.9+(q%3)*0.2,0.58,-0.3+Math.floor(q/3)*0.3+0.1*q*0.2,0.12,[0x8bbf86,0xe79ab0,0x79b38a][r]); }
        NEWSTATS.structs++;
      }
      function chickenCoop(x,z,to){
        var ry=Math.atan2(-(to[0]-x),-(to[1]-z)); begin(x,z,ry,0,0.9); shade(1.2,1.0);
        cB(0,0,0.6,0.45,0); doorV('coop','닭장',0,-0.42,0.6,0.45,'farm',0xd98b7a);
        [[-0.4,-0.3],[0.4,-0.3],[-0.4,0.3],[0.4,0.3]].forEach(function(p){ cy(p[0],0,p[1],0.04,0.35,WOOD,1,6); });
        bx(0,0.35,0,1.0,0.6,0.8,0xe8c9a0); gb(0,0.95,0,1.25,1.0,0.4,0xd98b7a,0);
        bx(0,0.45,-0.41,0.22,0.3,0.04,0x6e6258); bx(0,0,-0.65,0.2,0.04,0.55,WOOD_L,0,0,0.0);
        bx(0.6,0.5,0,0.18,0.3,0.4,0xb88f5e);
        fenceLine(-1.2,-1.3,-0.75,-1.3,0xb88f5e); fenceLine(0.75,-1.3,1.2,-1.3,0xb88f5e); fenceLine(-1.2,-1.3,-1.2,-0.4,0xb88f5e); fenceLine(1.2,-1.3,1.2,-0.4,0xb88f5e);
        [[-0.5,-0.9,0],[0.3,-1.0,2],[0.7,-0.7,4]].forEach(function(c){ sp(c[0],0.14,c[1],0.11,0.11,0.14,0xf7eee0); sp(c[0],0.28,c[1]-0.07,0.06,0.06,0.06,0xf7eee0); spS(c[0],0.34,c[1]-0.08,0.03,0xd98b7a); });
        NEWSTATS.structs++;
      }
      function stable(x,z,to){
        var ry=Math.atan2(-(to[0]-x),-(to[1]-z)); begin(x,z,ry,0,0.9); shade(2.2,1.2);
        cB(0,0,1.7,0.75,0); doorV('stable','마구간',0,-0.78,1.7,0.75,'farm',0xa8785a);
        bx(0,0,0,3.4,1.0,1.5,0xd4a574); bx(0,0,0,3.46,0.14,1.56,STONE2);
        gb(0,1.0,0,3.8,1.9,0.65,0x9a6a52,0);
        for(var i=0;i<3;i++){ var dx=-1.1+i*1.1; bx(dx,0,-0.77,0.78,0.5,0.05,0xa8785a); bx(dx,0.5,-0.77,0.78,0.48,0.05,0x7c7a88); bx(dx,0.5,-0.78,0.82,0.05,0.06,WHITE); bx(dx,0,-0.78,0.82,0.05,0.06,WHITE);
          if(i!==1) sp(dx,0.62,-0.82,0.17,0.17,0.2,0xc9a06e); }
        doorP(0,-0.79,0.6,0.85,0x8a5a3a);
        bx(1.9,0,-0.9,0.5,0.4,0.5,STRAW); cy(-1.95,0,-0.9,0.2,0.4,0xa8785a,1,10);
        fenceLine(-1.6,-1.6,-0.8,-1.6,0xb88f5e); fenceLine(0.8,-1.6,1.6,-1.6,0xb88f5e);
        NEWSTATS.structs++;
      }
      function farmStand(x,z,to){
        var ry=Math.atan2(-(to[0]-x),-(to[1]-z)); begin(x,z,ry,0,0.9); shade(1.0,0.8);
        cB(0,0,0.85,0.45,0); doorV('farmstand','농산물 가판대',0,-0.45,0.85,0.45,'farm',0xe8a04a);
        [[-0.8,-0.45,1.3],[0.8,-0.45,1.3],[-0.8,0.45,1.8],[0.8,0.45,1.8]].forEach(function(p){ cy(p[0],0,p[1],0.045,p[2],WOOD,1,6); });
        bx(0,0,-0.1,1.6,0.5,0.6,0xe3c9a0); bx(0,0.5,-0.1,1.7,0.05,0.7,WHITE);
        awning(0,1.82,0.5,1.9,1.1,0xd98b7a,WHITE,6);
        for(var i=0;i<3;i++){ bx(-0.55+i*0.55,0.55,-0.15,0.42,0.14,0.36,0xb88f5e); for(var j=0;j<4;j++) spS(-0.55+i*0.55+(j%2-0.5)*0.17,0.72,-0.15+(j>1?0.08:-0.08),0.08,[0xd98b7a,0xe8a04a,0x8bbf86][i]); }
        sp(-0.9,0.12,-0.9,0.22,0.15,0.22,0xe8a04a); sp(-0.55,0.12,-1.0,0.2,0.14,0.2,0xe8a04a); bx(0.8,0,-0.85,0.4,0.3,0.4,0xb88f5e);
        NEWSTATS.structs++;
      }
      function waterTower(x,z){
        begin(x,z,0); shade(1.0,1.0);
        [[-0.55,-0.55],[0.55,-0.55],[-0.55,0.55],[0.55,0.55]].forEach(function(q){ cC(q[0],q[1],0.12,0); });
        doorV('watertower','급수탑',0,-0.56,0.6,0.6,'farm',0x7a9ccf); doorP(0,-0.55,0.55,1.0,0x7a9ccf);
        [[-0.55,-0.55],[0.55,-0.55],[-0.55,0.55],[0.55,0.55]].forEach(function(p){ cy(p[0],0,p[1],0.07,2.3,0x9a8a7a,0.85,6); });
        for(var r=0;r<2;r++){ var y=0.6+r*0.8; bx(0,y,-0.55,1.1,0.05,0.05,0x9a8a7a); bx(0,y,0.55,1.1,0.05,0.05,0x9a8a7a); bx(-0.55,y,0,0.05,0.05,1.1,0x9a8a7a); bx(0.55,y,0,0.05,0.05,1.1,0x9a8a7a); }
        cy(0,2.3,0,0.9,1.0,0xb9c7d6,1,14); cy(0,2.3,0,0.93,0.08,0x9aa8b8,1,14); cy(0,3.0,0,0.93,0.08,0x9aa8b8,1,14);
        cn(0,3.3,0,1.0,0.55,0xd98b7a,14); sp(0,3.88,0,0.08,0.08,0.08,GOLD);
        bx(0.8,0,-0.6,0.06,2.4,0.06,0x9a8a7a);
        NEWSTATS.structs++;
      }
      function tractor(x,z,ry){
        begin(x,z,ry); shade(0.9,0.7);
        cB(0,0.15,0.5,0.8,0);
        bx(0,0.3,-0.2,0.55,0.4,0.9,0xd98b7a); bx(0,0.7,-0.2,0.5,0.02,0.7,0xd98b7a);
        bx(0,0.3,0.4,0.6,0.35,0.5,0xe8c06a); bx(0,0.65,0.4,0.62,0.06,0.55,0xd98b7a);
        gl(0,0.72,0.4,0.5,0.45,0.04); bx(-0.27,0.7,0.4,0.04,0.5,0.04,WHITE); bx(0.27,0.7,0.4,0.04,0.5,0.04,WHITE);
        cy(0.2,0.7,-0.55,0.03,0.5,GRAYB,1,5);
        cyc(-0.4,0.34,0.5,0.34,0.2,DARK,'x',12); cyc(0.4,0.34,0.5,0.34,0.2,DARK,'x',12);
        cyc(-0.33,0.18,-0.55,0.18,0.14,DARK,'x',10); cyc(0.33,0.18,-0.55,0.18,0.14,DARK,'x',10);
        cyc(-0.4,0.34,0.5,0.15,0.22,0xe8c06a,'x',8); cyc(0.4,0.34,0.5,0.15,0.22,0xe8c06a,'x',8);
        NEWSTATS.structs++;
      }
      function haystack(x,z,kind){
        begin(x,z,0); shade(0.8,0.8);
        if(kind===1) cB(0,0.05,1.2,0.55,0); else cC(0,0,0.7,0);
        if(kind===1){ cyc(0,0.45,0,0.45,0.8,STRAW,'x',14); cyc(0.9,0.4,0.3,0.4,0.7,0xd8c07a,'x',14); bx(-0.9,0,-0.1,0.7,0.4,0.5,0xcfa874); }
        else { cy(0,0,0,0.7,0.55,STRAW,1,12); dm(0,0.55,0,0.7,0.7,0xd8c07a); sp(0,1.0,0,0.05,0.18,0.05,0xb09a58); }
        NEWSTATS.structs++;
      }
      function farmHouse(x,z,to){
        house({s:0.9,x:x,z:z,to:to,w:2.6,d:2.0,fl:2,fh:1.05,wall:0xf3e7d6,roof:0xd98b7a,rt:'gable',rh:0.9,chim:true,fence:true,fbox:[0xe79ab0,0xf0d86a],door:0x7a9ccf,base:0xcfc4b2,room:'farmhouse',rname:'농가',rtheme:'farm',mat:0xe8c06a,rfz:-1.65});
        // 현관 지붕
        bx(0,1.0,-1.35,1.5,0.06,0.6,0x7a9ccf); cy(-0.65,0,-1.55,0.04,1.0,WHITE,1,6); cy(0.65,0,-1.55,0.04,1.0,WHITE,1,6);
        bx(0,0,-1.35,1.5,0.1,0.6,0xcfc4b2);
        wellL(3.1,-2.3); wagon(3.6,-0.4,0.3); veggieBed(-3.2,-1.3,1.5,1.0,3); veggieBed(-3.2,-2.6,1.5,1.0,4); veggieBed(-4.2,-1.95,0.8,2.3,5);
        fenceLine(-4.8,-3.4,-2.4,-3.4,0xb88f5e); fenceLine(-4.8,-3.4,-4.8,-0.6,0xb88f5e); fenceLine(-2.4,-3.4,-2.4,-2.9,0xb88f5e); fenceLine(-4.8,-0.6,-2.4,-0.6,0xb88f5e);
        bx(-3.3,0,-3.5,0.06,1.2,0.06,WOOD); bx(-3.3,1.0,-3.5,0.7,0.05,0.05,WOOD); sp(-3.3,1.2,-3.5,0.1,0.1,0.1,STRAW); barrel(2.4,-1.2,0.22,0xa8785a);
      }

      // ═══════════ 언덕 마을 ═══════════
      function faceRy(x,z,to){ return Math.atan2(-(to[0]-x),-(to[1]-z)); }
      function school(x,z,to){
        begin(x,z,faceRy(x,z,to),0,0.92); shade(3.0,1.8);
        cB(0,0,2.2,1.0,0); cB(0,-1.1,0.75,0.25,0); doorV('school','학교',0,-1.36,2.2,1.0,'school',0xe8c06a);
        bx(0,0,0,4.4,1.8,2.0,0xf6e2a8); bx(0,0,0,4.48,0.16,2.08,STONE2); bx(0,0.9,0,4.46,0.07,2.06,WHITE);
        py(0,1.8,0,4.8,2.4,0.85,0xd98b7a,0);
        bx(0,1.9,0.15,1.0,1.1,1.0,0xf6e2a8);
        for(var s=0;s<4;s++){ pushT(0,0,0.15,s*Math.PI/2); gl(0,2.25,-0.5,0.32,0.5,0.05); popT(); }
        sp(0,2.35,0.15,0.13,0.13,0.1,GOLD);
        py(0,3.0,0.15,1.25,1.25,0.85,0x7a9ccf,0); cy(0,3.8,0.15,0.025,0.5,GRAYB,1,5); tr(0,4.1,0.15,0.4,0.22,0xd98b7a,Math.PI/2);
        bx(0,0,-1.1,1.5,1.25,0.5,WHITE); gb(0,1.25,-1.1,1.7,0.8,0.5,0x7a9ccf,0);
        doorP(0,-1.36,0.7,0.9,0x8a6a44); sgn('학교',0,1.6,-1.0,1.0,0.3);
        for(var i=0;i<4;i++){ var wx=(i<2?-1:1)*(0.95+(i%2)*0.9); win(wx,0.55,-1.0,0.4,0.42,WHITE); win(wx,1.28,-1.0,0.4,0.4,WHITE); }
        pushT(2.2,0,0,-Math.PI/2); win(0,0.55,0,0.4,0.42,WHITE); win(0,1.28,0,0.4,0.4,WHITE); popT();
        pushT(-2.2,0,0,Math.PI/2); win(0,0.55,0,0.4,0.42,WHITE); win(0,1.28,0,0.4,0.4,WHITE); popT();
        // 운동장 소품: 그네 + 모래터
        [-1,1].forEach(function(s){ bx(2.9+s*0.5,0,-2.6,0.06,1.0,0.06,WOOD,0,s*0.25); });
        bx(2.9,0.95,-2.6,1.4,0.06,0.06,WOOD); bx(2.65,0.3,-2.6,0.25,0.04,0.12,0xd98b7a); bx(3.15,0.3,-2.6,0.25,0.04,0.12,0x7a9ccf);
        bx(2.65,0.34,-2.6,0.02,0.62,0.02,GRAYB); bx(3.15,0.34,-2.6,0.02,0.62,0.02,GRAYB);
        bx(-2.9,0,-2.6,0.9,0.1,0.9,0xe6d2a8);
        fenceLine(-3.5,-3.4,-0.9,-3.4,0xf7eee0); fenceLine(0.9,-3.4,3.5,-3.4,0xf7eee0); fenceLine(-3.5,-3.4,-3.5,-1.3,0xf7eee0); fenceLine(3.5,-3.4,3.5,-1.3,0xf7eee0);
        cC(2.4,-2.6,0.1,1); cC(3.4,-2.6,0.1,1); noticeL(-2.5,-1.5,0,0x7a9ccf); bellStand(2.3,-1.0); bench(-3.0,-0.8,Math.PI/2,0xf7eee0); pot(2.7,-0.8,0xb8775a,PINK);
        NEWSTATS.structs++;
      }
      function churchB(x,z,to){
        begin(x,z,faceRy(x,z,to),0,0.92); shade(1.8,2.5);
        cB(0,0.3,1.05,1.6,0); cB(0,-1.4,0.65,0.65,0); doorV('church','교회',0,-2.05,1.05,2.0,'church',0xe79ab0);
        bx(0,0,0.3,2.1,1.35,3.2,0xf3e7d6); bx(0,0,0.3,2.16,0.14,3.26,STONE2);
        gb(0,1.35,0.3,3.28,2.5,0.85,0x7a9ccf,Math.PI/2);
        bx(0,0,-1.4,1.3,2.7,1.3,0xf3e7d6); bx(0,0,-1.4,1.36,0.14,1.36,STONE2); bx(0,2.1,-1.4,1.38,0.08,1.38,STONE2);
        for(var f=0;f<4;f++){ pushT(0,0,-1.4,f*Math.PI/2); gl(0,2.25,-0.66,0.26,0.4,0.05); popT(); }
        py(0,2.7,-1.4,1.5,1.5,1.8,0x7a9ccf,0);
        bx(0,4.5,-1.4,0.05,0.5,0.05,GOLD); bx(0,4.72,-1.4,0.24,0.05,0.05,GOLD);
        doorP(0,-2.05,0.55,0.9,0x8a6a44);
        put(cur.glass,cylCG(14),0,1.6,-2.06,0.2,0.06,0.2,0xffffff,Math.PI/2); put(cur.main,cylCG(14),0,1.6,-2.04,0.27,0.04,0.27,WHITE,Math.PI/2);
        for(var i=0;i<3;i++){ pushT(1.06,0,-0.3+i*1.0,-Math.PI/2); win(0,0.75,0,0.28,0.55,WHITE); popT(); pushT(-1.06,0,-0.3+i*1.0,Math.PI/2); win(0,0.75,0,0.28,0.55,WHITE); popT(); }
        bx(0,0,-2.5,1.0,0.12,0.7,STONE2);
        fenceLine(-2.0,-3.0,-0.9,-3.0,0xf7eee0); fenceLine(0.9,-3.0,2.0,-3.0,0xf7eee0);
        lampLocal(2.2,0,-2.5); lampLocal(-2.2,0,-2.5);
        bench(-2.3,-1.4,Math.PI/2,0xcfc4b2); bench(2.3,-1.4,Math.PI/2,0xcfc4b2); bellStand(-3.0,-0.2); flowerPatch(2.4,0,-0.4,0.45,8,3); flowerPatch(-2.0,0,-3.6,0.45,8,4); flowerPatch(2.0,0,-3.6,0.45,8,5); planterBig(-1.7,-2.0,[PINK,YEL,0xf5f0e0]); planterBig(1.7,-2.0,[LAV,PINK,YEL]);
        NEWSTATS.structs++;
      }
      function library(x,z,to){
        house({s:0.9,x:x,z:z,to:to,w:3.0,d:2.0,fl:2,fh:1.1,wall:0xe9dcc0,roof:0xa98bb5,rt:'mansard',rh:0.8,sign:'도서관',fbox:[0xe79ab0,0xf0d86a],door:0x8a6a44,base:0xcfc4b2,dx:0,room:'library',rname:'도서관',rtheme:'books',mat:0xa98bb5,rfz:-1.65});
        cy(-0.55,0,-1.08,0.07,1.05,WHITE,1,8); cy(0.55,0,-1.08,0.07,1.05,WHITE,1,8); bx(0,1.05,-1.08,1.3,0.08,0.3,WHITE);
        bx(0,0,-1.3,1.5,0.1,0.5,STONE2); bx(0,0,-1.5,1.7,0.06,0.3,STONE2);
        bookCart(-2.4,-1.7,0.2); bench(2.5,-1.8,0,0xa98bb5); lanternPost(3.0,-1.1,0xffd890); pot(-2.7,-0.8,0xb8775a,LAV); noticeL(2.6,-0.6,0,0xa98bb5);
      }
      function townHall(x,z,to){
        begin(x,z,faceRy(x,z,to),0,0.92); shade(3.0,1.8);
        cB(0,0,2.1,1.1,0); cB(0,-1.3,1.2,0.42,0); doorV('townhall','시청',0,-1.75,2.1,1.1,'civic',0xd98b7a);
        bx(0,0,0,4.2,1.6,2.2,0xf3e7d6); bx(0,0,0,4.28,0.16,2.28,STONE2); bx(0,1.5,0,4.3,0.12,2.3,WHITE);
        py(0,1.62,0.1,4.3,2.3,0.6,0x79b38a,0);
        bx(0,1.6,0.35,1.2,1.0,1.1,0xf3e7d6);
        cyc(0,2.2,-0.22,0.3,0.05,0xfaf6ec,'z',16); bx(0,2.2,-0.26,0.03,0.2,0.02,0x6a4a30); bx(0,2.2,-0.26,0.16,0.03,0.02,0x6a4a30);
        dm(0,2.6,0.35,0.7,0.65,0x79b38a); cy(0,3.2,0.35,0.02,0.5,GRAYB,1,5); tr(0,3.55,0.35,0.34,0.2,0xd98b7a,Math.PI/2);
        for(var s=0;s<5;s++) bx(0,s*0.09,-1.15-(5-s)*0.1,2.2,0.09,0.2,STONE2);
        for(var c=0;c<6;c++) cy(-1.0+c*0.4,0.1,-1.45,0.09,1.4,WHITE,1,10);
        bx(0,1.5,-1.2,2.4,0.14,1.0,WHITE);
        gb(0,1.64,-1.2,1.0,2.5,0.5,0xe3ddd0,Math.PI/2); tr(0,1.64,-1.72,1.25,0.5,0xf3e7d6,0); tr(0,1.64,-1.72,-1.25,0.5,0xf3e7d6,0);
        doorP(0,-1.12,0.6,0.95,0x8a6a44); sgn('시청',0,1.25,-1.16,0.8,0.26);
        for(var i=0;i<4;i++){ var wx=(i<2?-1:1)*(1.5+(i%2)*0.5); if(i%2===0) wx=(i<2?-1:1)*1.6; else wx=(i<2?-1:1)*0.0+(i<2?-1:1)*1.6; }
        [[-1.75,0.55],[-1.75,1.1],[1.75,0.55],[1.75,1.1]].forEach(function(p){ win(p[0],p[1]+0.05,-1.1,0.36,0.4,WHITE); });
        pushT(2.1,0,0,-Math.PI/2); win(0,0.75,0,0.4,0.5,WHITE); popT(); pushT(-2.1,0,0,Math.PI/2); win(0,0.75,0,0.4,0.5,WHITE); popT();
        flagPole(2.6,-2.3,0xd98b7a); flagPole(-2.6,-2.3,0x7a9ccf); lampLocal(-3.0,0,-1.6); lampLocal(3.0,0,-1.6);
        planterBig(2.2,-1.5,[PINK,YEL,0xf5f0e0]); planterBig(-2.2,-1.5,[LAV,PINK,YEL]); bench(-3.2,-2.7,0,0xcfc4b2); noticeL(3.3,-2.8,0,0x79b38a);
        NEWSTATS.structs++;
      }
      function observatory(x,z){
        begin(x,z,0,0,0.92); shade(3.2,3.2);
        cC(0,0,1.15,0); doorV('observatory','천문대',0,-1.2,1.2,1.2,'sky',0x7a9ccf);
        cy(0,0,0,3.1,0.75,0x86b974,0.7,22);
        for(var s=0;s<4;s++) bx(0,s*0.15,-1.9-(3-s)*0.3,1.0,0.15,0.3,STONE2);
        cy(0,0.75,0,1.15,1.7,0xf0e6d8,0.88,16); cy(0,0.75,0,1.2,0.12,0xcfc4b2,1,16);
        doorP(0,-1.2,0.45,0.8,0x7a9ccf);
        gl(0.55,1.9,-0.95,0.2,0.3,0.06); gl(-0.55,1.9,-0.95,0.2,0.3,0.06); gl(0,2.0,-0.98,0.2,0.3,0.06);
        cy(0,2.4,0,1.28,0.12,0x9aa0a8,0.96,16);
        var dome=animMesh(0,2.5,0,function(){
          put(cur.main,G.hemi,0,0,0,1.18,1.1,1.18,0xdce8f4);
          bx(0,0.12,-1.05,0.3,0.95,0.12,0x6a7aa0,0,0,0.42);
          cy(0,0.6,-0.4,0.09,0.95,GRAYB,1,8);
        },function(t){ dome.rotation.y=t*0.12; });
        bx(1.9,0,-0.6,0.6,0.35,0.2,WOOD_L); cy(-2.0,0,-1.8,0.04,1.0,GRAYB,1,5);
        lampLocal(2.0,0,-2.0);
        telescopeP(2.8,-2.6); bench(-2.8,-2.6,0,0xcfc4b2); lanternPost(3.6,-1.6,0xd0e0ff);
        NEWSTATS.structs++;
      }
      function manor(x,z,to){
        begin(x,z,faceRy(x,z,to),0,0.92); shade(3.0,2.2);
        cB(0,0,1.6,1.2,0); cC(-1.7,-1.0,0.7,0); cC(1.7,-1.0,0.7,0); cB(0,-1.3,0.6,0.25,0); doorV('manor','저택',0,-1.62,1.8,1.5,'hill',0xe8c06a);
        bx(0,0,0,3.2,2.0,2.4,0xe3ddd0); bx(0,0,0,3.26,0.18,2.46,0xc3bbac);
        bx(0,2.0,0,3.4,0.14,2.6,0xc3bbac);
        for(var i=0;i<9;i++){ bx(-1.6+i*0.4,2.14,-1.25,0.22,0.22,0.16,0xc3bbac); bx(-1.6+i*0.4,2.14,1.25,0.22,0.22,0.16,0xc3bbac); }
        for(var j=0;j<5;j++){ bx(-1.65,2.14,-1.0+j*0.5,0.16,0.22,0.22,0xc3bbac); bx(1.65,2.14,-1.0+j*0.5,0.16,0.22,0.22,0xc3bbac); }
        [-1,1].forEach(function(s){
          cy(s*1.7,0,-1.0,0.7,3.1,0xe9e2d4,1,14); cy(s*1.7,3.0,-1.0,0.8,0.14,0xc3bbac,1,14);
          cn(s*1.7,3.14,-1.0,0.88,1.0,s>0?0x7a9ccf:0xd98b7a,14); cy(s*1.7,4.1,-1.0,0.02,0.5,GRAYB,1,5); tr(s*1.7,4.4,-1.0,0.4,0.24,s>0?0xd98b7a:0x7a9ccf,0);
          gl(s*1.7,2.0,-1.69,0.2,0.4,0.05); gl(s*1.7,1.0,-1.69,0.2,0.34,0.05);
        });
        bx(0,0,-1.3,1.2,1.6,0.5,0xe3ddd0); for(var k=0;k<5;k++) bx(-0.5+k*0.25,1.6,-1.4,0.14,0.2,0.16,0xc3bbac);
        bx(0,0,-1.57,0.8,1.0,0.1,0x6a5a48); bx(0,1.0,-1.57,0.8,0.1,0.1,0x6a5a48); cy(0,0.9,-1.57,0.4,0.1,0x6a5a48,1,12);
        bx(0,1.3,-1.58,0.5,0.22,0.04,0xe8c06a);
        bx(-1.0,0,-1.6,0.1,0.1,0.1,DARK);
        win(-0.6,1.35,-1.2,0.3,0.4,WHITE); win(0.6,1.35,-1.2,0.3,0.4,WHITE);
        cy(0,2.14,0.6,0.025,0.9,GRAYB,1,5); tr(0,2.9,0.6,0.5,0.28,0xe8c06a,0);
        for(var g=0;g<4;g++){ var gx=(g<2?-1:1)*(g%2?0.7:1.2); }
        lampLocal(-1.0,0,-2.2); lampLocal(1.0,0,-2.2);
        NEWSTATS.structs++;
      }
      function logCabin(x,z,to,s,roofC){
        s=s||1; begin(x,z,faceRy(x,z,to)); shade(1.9*s,1.5*s);
        var w=3.0*s, d=2.2*s, h=1.3, c1=0xb4875a, c2=0x9e7448;
        cB(0,0,w/2,d/2,0);
        var cn_=++CAB_N; doorV('cabin'+cn_,'통나무 산장 '+cn_+'호',-w*0.18,-d/2-0.85,w/2,d/2,'cabin',roofC||0x6f9a78);
        if(s>=1){
          canoe(w/2+1.3,-0.9,0.12,0xe8a04a); woodpileL(-w/2-1.5,-1.4,0.25); lanternPost(w/2+0.4,-d/2-0.6,0xffc070); stonePath(-w*0.18,-d/2-1.2,-w*0.18,-d/2-3.0,4); }
        for(var i=0;i<6;i++) bx(0,i*0.22,0,w+(i%2)*0.1,0.22,d+(i%2)*0.1,i%2?c2:c1);
        gb(0,h,0,d+0.3,w+0.5,0.95,roofC||0x6f9a78,Math.PI/2);
        tr(0,h,-(d+0.3)/2-0.015,(w+0.5)/2*0.96,0.95,0xb4875a,0); tr(0,h,-(d+0.3)/2-0.015,-(w+0.5)/2*0.96,0.95,0xb4875a,0);
        doorP(-w*0.18,-d/2-0.02,0.44,0.78,0x6f9a78);
        win(w*0.22,0.7,-d/2-0.04,0.46,0.4,0x8a6a44);
        bx(w*0.22-0.32,0.5,-d/2-0.06,0.14,0.44,0.04,0x6f9a78); bx(w*0.22+0.32,0.5,-d/2-0.06,0.14,0.44,0.04,0x6f9a78);
        bx(w*0.35,0.5,d*0.2,0.5,h+0.7,0.5,0xb7b1a6); bx(w*0.35,h+1.1,d*0.2,0.6,0.08,0.6,0xa8a298);
        // 포치
        bx(0,0,-d/2-0.45,w*0.6,0.12,0.8,0x8a6a44); cy(-w*0.28,0.12,-d/2-0.75,0.05,0.9,WOOD,1,6); cy(w*0.28,0.12,-d/2-0.75,0.05,0.9,WOOD,1,6);
        bx(0,1.02,-d/2-0.45,w*0.64,0.06,0.95,roofC||0x6f9a78,0,0,-0.0);
        // 장작더미
        for(var r=0;r<3;r++) for(var q=0;q<3-r;q++) cyc(-w/2-0.3,0.12+r*0.2,-0.5+q*0.22+r*0.11,0.1,0.55,0x8a6238,'z',6);
        cB(-w/2-0.3,-0.25,0.12,0.35,1);
        if(s>=1) sgn('산장',-w*0.18,1.18,-d/2-0.9,0.7,0.24);
        NEWSTATS.structs++;
      }
      function teaHouse(x,z,to){
        begin(x,z,faceRy(x,z,to),0,0.85); shade(2.4,1.9);
        cB(0,0,1.2,0.8,0); doorV('teahouse','찻집',0.6,-1.3,1.7,1.3,'hill',0xc9675a);
        bx(0,0,0,3.4,0.2,2.6,0xcfc4b2);
        bx(0,0.2,0,2.4,0.95,1.6,0xf3e7d6);
        [[-1.2,-0.8],[1.2,-0.8],[-1.2,0.8],[1.2,0.8],[0,-0.8]].forEach(function(p){ cy(p[0],0.2,p[1],0.07,1.0,0xc9675a,1,8); });
        gl(-0.6,0.35,-0.82,0.8,0.6,0.05); gl(0.6,0.35,-0.82,0.8,0.6,0.05);
        bx(0,0.2,-0.84,0.04,0.95,0.04,0xc9675a); bx(-0.6,0.8,-0.84,1.2,0.04,0.04,0xc9675a); bx(0.6,0.8,-0.84,1.2,0.04,0.04,0xc9675a);
        bx(0,1.15,0,2.9,0.1,2.0,0x8a6a44);
        py(0,1.25,0,3.8,3.0,0.85,0x6f9a78,0);
        [[-1.9,-1.5],[1.9,-1.5],[-1.9,1.5],[1.9,1.5]].forEach(function(p){ cn(p[0],1.25,p[1],0.14,0.28,0x6f9a78,5); });
        cy(0,2.05,0,0.06,0.5,GOLD,0.5,6);
        sgn('찻집',-0.85,1.1,-1.35,0.8,0.26); bx(-0.85,0,-1.32,0.06,1.0,0.06,WOOD); doorP(0.6,-0.86,0.45,0.78,0xc9675a);
        [-1.3,1.3].forEach(function(lx){ cy(lx,0.2,-1.35,0.03,0.9,WOOD,1,5); lampBall(lx,1.2,-1.35,0.14,0xffb0a0); cC(lx,-1.35,0.06,1); });
        // 연못 + 징검돌
        put(cur.main,cylG(1,16),2.6,0.0,-1.2,1.0,0.04,0.7,0x8fc7d8);
        put(cur.main,cylG(1,16),2.6,0.0,-1.2,1.1,0.03,0.8,0xcfc4b2);
        for(var i=0;i<4;i++) cy(0.2+i*0.0,0.0,-1.9-i*0.35,0.2,0.05,0xb7b1a6,1,8);
        NEWSTATS.structs++;
      }
      function pagoda(x,z){
        begin(x,z,0,0,0.85); shade(1.8,1.8);
        cB(0,0,1.2,1.2,0); doorV('pagoda','오층탑',0,-1.2,1.2,1.2,'hill',0x79b38a);
        bx(0,0,0,2.4,0.25,2.4,0xcfc4b2); bx(0,0.25,-0.82,0.44,0.64,0.05,0x8a4a3a);
        var y=0.25, wd=1.6, cols=[0xe0a090,0xe8b8a0,0xf0c8a8];
        for(var i=0;i<4;i++){
          var hh=0.8;
          bx(0,y,0,wd,hh,wd,i%2?0xf3e7d6:0xe0a090);
          [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){ cy(c[0]*wd/2,y,c[1]*wd/2,0.06,hh,0xc9675a,1,6); });
          pushT(0,0,0,0); gl(0,y+0.2,-wd/2-0.0,wd*0.4,hh*0.55,0.05); popT();
          py(0,y+hh,0,wd+1.1,wd+1.1,0.38,0x79b38a,0);
          [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){ cn(c[0]*(wd+0.9)/2,y+hh+0.02,c[1]*(wd+0.9)/2,0.07,0.2,0x79b38a,5); });
          y+=hh+0.3; wd*=0.78;
        }
        cy(0,y,0,0.05,0.7,GOLD,0.5,6); sp(0,y+0.5,0,0.09,0.09,0.09,GOLD);
        lampLocal(1.6,0,-1.5); lampLocal(-1.6,0,-1.5);
        NEWSTATS.structs++;
      }
      function bridgeGate(x,z){
        begin(x,z,0);
        cB(-1.55,0,0.13,0.15,0); cB(1.55,0,0.13,0.15,0);
        [-1.55,1.55].forEach(function(px){ bx(px,0,0,0.26,2.0,0.3,0x8a6a44); bx(px,0,0,0.34,0.14,0.38,STONE2); });
        bx(0,1.7,0,3.5,0.22,0.34,0xa8785a); bx(0,1.35,0,3.1,0.12,0.2,0xa8785a);
        gb(0,1.92,0,4.0,1.2,0.75,0xd98b7a,0);
        tr(0,1.92,-0.6,2.0,0.7,0xf3e7d6,0); tr(0,1.92,-0.6,-2.0,0.7,0xf3e7d6,0);
        [-0.9,0.9].forEach(function(lx){ cy(lx,1.1,-0.05,0.01,0.25,GRAYB,1,4); lampBall(lx,1.0,-0.05,0.12,0xffb0a0); });
        NEWSTATS.structs++;
        // 관문 초소(문지기 오두막)
        house({s:0.95,x:x+3.3,z:z,ry:0,w:1.7,d:1.45,fl:1,fh:1.1,wall:0xcfc4b2,roof:0xd98b7a,rt:'gable',rh:0.62,door:0x8a6a44,dx:0,chim:true,base:0x9aa0a8,room:'gatehouse',rname:'관문 초소',rtheme:'small:gatehouse',mat:0xd98b7a});
      }
      var balloonG=(function(){
        var g=new THREE.SphereGeometry(1,18,12), pa=g.attributes.position, ua=g.attributes.uv, ca=new Float32Array(pa.count*3), cs=[0xe79ab0,0xf7eee0,0x8fc7d8,0xf0d86a], col=new THREE.Color();
        for(var i=0;i<pa.count;i++){ col.setHex(cs[Math.floor(ua.getX(i)*8+0.001)%4]); ca[i*3]=col.r; ca[i*3+1]=col.g; ca[i*3+2]=col.b; }
        g.setAttribute('color',new THREE.BufferAttribute(ca,3)); return g;
      })();
      function balloonPad(x,z){
        begin(x,z,0); shade(2.2,2.2);
        cB(0,0,0.5,0.5,0);
        cy(0,0,0,2.1,0.1,0xd8cdb8,1,20); cy(0,0.1,0,1.5,0.03,0xe6d2a8,1,20);
        for(var i=0;i<10;i++){ var a=i/10*Math.PI*2; sp(Math.cos(a)*2.1,0.1,Math.sin(a)*2.1,0.14,0.1,0.14,0xb7b1a6); }
        bx(0,0.1,0,0.96,0.5,0.96,0xb88f5e); bx(0,0.56,0,1.04,0.05,1.04,WOOD);
        doorP(0,-0.48,0.4,0.42,0xe79ab0); doorV('balloon','열기구 바구니',0,-0.5,0.52,0.52,'small:balloon',0xe79ab0);
        [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){ bx(c[0]*0.4,0.58,c[1]*0.4,0.025,1.15,0.025,0x8a6a44,0,c[0]*0.25,c[1]*0.0); });
        sp(1.3,0.2,0.4,0.2,0.16,0.2,STRAW); sp(-1.3,0.2,-0.5,0.2,0.16,0.2,STRAW);
        var bal=animMesh(0,3.0,0,function(){
          put(cur.main,balloonG,0,0,0,1.15,1.35,1.15,0xffffff);
          cy(0,-1.65,0,0.3,0.5,0xf0d86a,2.4,10);
        },function(t){ bal.rotation.y=t*0.15; bal.position.y=Math.sin(t*0.8)*0.07; bal.rotation.z=Math.sin(t*0.5)*0.03; });
        NEWSTATS.structs++;
      }
      function campsite(x,z,seed,noTents){
        begin(x,z,0);
        for(var i=0;i<8;i++){ var a=i/8*Math.PI*2; sp(Math.cos(a)*0.5,0.06,Math.sin(a)*0.5,0.12,0.09,0.12,0xb7b1a6); }
        cyc(0,0.1,0,0.07,0.8,0x8a6238,'x',6); put(cur.main,cylCG(6),0,0.14,0,0.07,0.8,0.07,0x7a5a38,0,0.9,Math.PI/2);
        for(var s=0;s<3;s++){ var sa=s*2.1+0.4; cyc(Math.cos(sa)*1.3,0.15,Math.sin(sa)*1.3,0.12,0.7,0xa8785a,'x',7); cC(Math.cos(sa)*1.3,Math.sin(sa)*1.3,0.2,1); }
        var fw=wpos(0,0.1,0);
        var fid='campfire_'+String.fromCharCode(97+(COLSTAT.fires||0)); COLSTAT.fires=(COLSTAT.fires||0)+1; (window.CAMPFIRES=window.CAMPFIRES||[]).push({id:fid,kind:'campfire',x:fw.x,z:fw.z});   /* 모닥불은 건물이 아닌 장식: BLD_REG 에서 뺌(배치 규칙) */
        cC(0,0,0.5,0);
        var cone=new THREE.Mesh(sharedFlame,fireMat), cone2=new THREE.Mesh(sharedFlame,fireMat2), halo=new THREE.Mesh(sharedHalo,haloMat);
        var pv=new THREE.Group(); pv.position.copy(fw); if(window.FIRE) FIRE.add({obj:pv,y:.06,s:.85}); else { pv.add(cone); pv.add(cone2); } pv.add(halo); curChunk.g.add(pv);
        halo.position.y=0.3; cone2.scale.set(0.6,0.6,0.6);
        var ph=(seed||0)*1.7;
        addAnim(function(t,dt,n){
          var f=1+Math.sin(t*11+ph)*0.12+Math.sin(t*17+ph)*0.08;
          cone.scale.set(0.9*f,1.0*(2-f),0.9*f); cone.position.y=0.3*(2-f); cone2.scale.set(0.5*f,0.7*(2-f),0.5*f); cone2.position.y=0.22;
          halo.visible=n>0.2;
        });
        var tc=[[0xe8a04a,0xf7eee0],[0x7a9ccf,0xf7eee0],[0x79b38a,0xf7eee0],[0xe79ab0,0xf7eee0]];
        for(var t=0;t<(noTents?0:3);t++){
          var ta=t*2.1+1.9+(seed||0)*0.2, tx=Math.cos(ta)*3.0, tz=Math.sin(ta)*3.0, face=Math.atan2(-(0-tx),-(0-tz));
          var _sv=baseM.clone(), _sry=curRy, _ss=curS, _scur=cur, _sch=curChunk, _ox=x+tx, _oz=z+tz;
          begin(_ox,_oz,face); cB(0,0,0.65,0.75,0);
          gb(0,0,0,1.5,1.3,0.95,tc[(t+(seed||0))%4][0],Math.PI/2);
          tr(0,0,-0.77,0.65,0.95,0xf7eee0,0); tr(0,0,-0.77,-0.65,0.95,0xf7eee0,0);
          tr(0,0,-0.78,0.3,0.7,0x8b7a88,0); tr(0,0,-0.78,-0.3,0.7,0x8b7a88,0);
          bx(0,0.95,0,0.05,0.05,1.55,WOOD);
          var tn=++TENT_N; doorV('tent'+tn,'캠핑장 '+'ABC'[(tn-1)%3]+'-'+Math.ceil(tn/3)+'번 텐트',0,-0.78,0.65,0.75,'small:tent',tc[(t+(seed||0))%4][0]);
          baseM=_sv; curRy=_sry; curS=_ss; cur=_scur; curChunk=_sch; stack.length=0; ryStack.length=0;
        }
        if(!noTents){ var la=1.9+(seed||0)*0.2+1.05; lampLocal(Math.cos(la)*3.1,0,Math.sin(la)*3.1); }
        NEWSTATS.structs++;
      }
      var sharedFlame=new THREE.ConeGeometry(0.2,0.6,7); sharedFlame.translate(0,0.3,0);
      var sharedHalo=new THREE.SphereGeometry(0.9,10,8);

      // ═══════════════════════ 배치 ═══════════════════════
      // ── 광장 (x-10..10, z24..40) ──
      var SQ=[0,32];
      fountain(0,32);
      clockTower(-3.9,38.6);
      bakery(-8.5,25.8,SQ); flowerShop(-8.6,29.8,SQ); postOffice(-8.6,33.8,SQ); pharmacy(-8.5,37.6,[0,34]);
      cafeTerrace(8.3,25.6,[0,29]); generalStore(8.5,30.0,SQ);
      marketStall(-5.2,28.0,faceRy(-5.2,28,SQ),0xd98b7a,WHITE,'fruit');
      marketStall(-5.4,31.8,faceRy(-5.4,31.8,SQ),0x79b38a,WHITE,'veg');
      marketStall(-5.0,35.2,faceRy(-5.0,35.2,SQ),0xe79ab0,WHITE,'flower');
      marketStall(5.3,28.4,faceRy(5.3,28.4,SQ),0xe8c06a,WHITE,'fruit');
      marketStall(5.4,31.8,faceRy(5.4,31.8,SQ),0x7a9ccf,WHITE,'veg');
      gazebo(4.4,35.6,0x79b38a);
      noticeBoard(2.2,38.4);
      statue(3.4,24.6,'knight'); statue(-3.4,24.6,'cat'); statue(-1.2,41.0,'girl',0xe3ddd0);
      [[3.4,28],[-3.4,28],[3.4,36],[-2.0,34.5],[-7.0,26.5],[7.0,33.5],[-7.0,40],[2.5,24.0]].forEach(function(p){ lampPost(p[0],p[1]); });
      cottage(-12.8,27.4,1); cottage(-13.2,33.2,2); cottage(-12.4,39.4,3); cottage(12.6,25.6,4,[0,22]);

      // ── 동쪽 해안 ──
      lighthouse(24.6,3.6);
      pier(25.0,9.0);
      fishMarket(21.2,5.8,[32,5.8]);
      harborCrane(23.0,13.0,[32,13]);
      beachCafe(22.6,18.2,[32,18.2]);
      surfShop(22.2,23.2,[32,23.2]);
      boatHouse(22.8,-2.8,[32,-2.8]);
      sailBoat(30.425,7.45,-Math.PI/2,0xe79ab0,WHITE,0x7a9ccf,-Math.PI/2);
      sailBoat(31.875,10.55,-Math.PI/2,0x7a9ccf,0xf0d86a,WHITE,Math.PI/2);
      sailBoat(35.1,9.0,-Math.PI/2,0x79b38a,WHITE,0xd98b7a,Math.PI);
      lampPost(20.0,9.0); lampPost(21.0,20.5); lampPost(18.8,3.0);
      cottage(20.4,0.4,5,[28,0.4]); cottage(12.8,-3.4,6); cottage(16.6,-1.4,7); cottage(13.2,2.8,8); cottage(17.2,5.6,9);
      cottage(13.4,8.8,10); cottage(17.8,10.4,11); cottage(12.8,14.6,12); cottage(17.4,15.6,13); cottage(14.2,20.2,14);
      cottage(18.8,21.0,15); cottage(16.4,25.6,16);

      // ── 농장 ──
      farmHouse(-17.5,9.0,[-17.5,0]);
      barn(-24.5,7.0,[-24.5,-3]);
      silo(-28.4,5.4,0.8,3.2); silo(-28.4,8.4,0.7,2.7);
      windmill(-30.2,14.8,[-30.2,5]);
      waterTower(-31.6,3.2);
      greenhouse(-15.2,18.2,[-15.2,8]);
      chickenCoop(-19.8,16.6,[-19.8,8]);
      stable(-23.8,18.0,[-23.8,8]);
      farmStand(-12.8,22.0,[-12.8,12]);
      tractor(-20.6,2.4,0.7);
      haystack(-26.6,13.0,0); haystack(-28.6,18.0,1); haystack(-26.2,22.4,0);
      cottage(-17.4,25.2,17); cottage(-17.6,30.6,18); cottage(-21.6,27.6,19); cottage(-26.0,30.8,20);
      cottage(-30.4,26.6,21); cottage(-14.2,36.6,22); cottage(-20.6,36.2,23); cottage(-26.6,37.2,24);

      // ── 북서 언덕 마을 ──
      school(-26.0,47.0,[-26,36]);
      townHall(-18.6,47.8,[-18.6,36]);
      churchB(-22.4,58.6,[-22.4,48]);
      library(-30.4,57.0,[-30,46]);
      observatory(-28.6,69.4);
      manor(-20.6,70.4,[-20.6,60]);
      campsite(-31.0,41.8,1);
      logCabin(-33.0,51.6,[-30,45],0.8,0x7a9ccf);
      cottage(-17.8,54.4,25); cottage(-27.4,52.8,26); cottage(-26.6,63.6,27); cottage(-18.8,63.6,28); cottage(-32.6,63.8,29);
      lampPost(-22.0,51.5); lampPost(-24.4,52.2); lampPost(-18.0,51.5);

      // ── 북동 언덕 마을 ──
      bridgeGate(0,46.3);
      teaHouse(17.0,52.4,[17,42]);
      pagoda(12.6,59.0);
      balloonPad(27.6,52.4);
      logCabin(24.0,68.0,[24,58],1.15,0x6f9a78);
      logCabin(29.6,64.4,[29.6,54],0.75,0xd98b7a); logCabin(18.6,64.6,[18.6,54],0.75,0x7a9ccf);
      logCabin(31.2,71.4,[31.2,61],0.7,0x79b38a); logCabin(15.6,71.6,[15.6,61],0.7,0xe8c06a);
      campsite(12.4,66.2,2); campsite(33.0,57.6,3);
      house({s:0.9,x:22.4,z:45.6,to:[22.4,36],w:3.0,d:2.0,fl:2,fh:1.1,wall:0xf0d0bd,roof:0xa8785a,rt:'gable',rh:0.8,shop:true,awn:[0xa8785a,WHITE],sign:'여관',chim:true,fbox:[0xe79ab0,0xf0d86a],door:0xa8785a,room:'inn',rname:'여관',rtheme:'inn',mat:0xa8785a});
      lanternPost(-2.2,-1.4,0xffc070); barrel(-2.5,-2.3,0.22,0x8a6238); barrel(-2.15,-2.7,0.22,0xa8785a); trough(3.4,-1.7,Math.PI/2,1.4); hitchPost(3.0,-2.6); bench(3.2,-0.6,0,0xa8785a);
      cottage(13.6,44.6,30); cottage(28.0,46.0,31); cottage(32.6,50.2,32); cottage(10.8,50.6,33); cottage(21.6,58.6,34); cottage(28.4,59.4,35);
      lampPost(16.0,48.5); lampPost(23.0,50.0);


      // ── 코어: 입장 4채 + 장식 10채 충돌·출입구·앞마당 ──
      (function(){
        var COREB={
          xmas:function(){ cC(0,0,0.72,0); doorV('xmas','크리스마스',0,-0.74,0.74,0.74,'xmas',0x2f8a56); },
          photo:function(){ cB(0,0,0.76,0.63,0); doorV('photo','사진관',0,-0.63,0.76,0.63,'photo',0x8a5a9c); },
          jai:function(){ cB(0,0,0.6,0.56,0); doorV('jai','광장 앞집',0,-0.56,0.6,0.56,'home',0x4a6aa0); },
          letter:function(){ cB(0,0,0.63,0.58,0); doorV('letter','편지집',0,-0.58,0.63,0.58,'letter',0xc25a6e); }
        };
        B.forEach(function(b){ begin(b.px,b.pz,0); if(COREB[b.id]) COREB[b.id](); });
        var statues=[];
        Dc.forEach(function(d){
          begin(d.px,d.pz,0);
          switch(d.style){
            case 'services': cC(0,0,0.56,0); doorV('info','안내소',0,-0.56,0.56,0.56,'info',0x3f8f5e);
              mapBoard(-2.4,-1.0,0.1); brochure(2.2,-1.0); pot(-1.9,-0.6,0xb8775a,YEL); pot(1.9,-0.5,0xb8775a,PINK); break;
            case 'museum': cB(0,-0.08,0.82,0.6,0); doorV('museum','박물관',0,-0.5,0.82,0.5,'museum',0x9a8a6c);
              banner(-1.8,-0.95,0xd98b7a); banner(1.8,-0.95,0x7a9ccf); planterBig(-2.3,-0.2,[PINK,YEL]); planterBig(2.3,-0.2,[LAV,PINK]);
              statues.push([d.px-2.4,d.pz-0.4,'knight',0xd6d0c4],[d.px+2.4,d.pz-0.4,'girl',0xe3ddd0]); break;
            case 'able': cB(0,0,0.56,0.5,0); doorV('tailor','재봉소',-0.38,-0.5,0.56,0.5,'tailor',0xb5688c);
              mannequin(-2.3,-0.8,PINK); mannequin(-2.3,-1.6,SKY); mannequin(1.5,-0.9,YEL); fabricRack(-2.9,-2.4,0); pot(1.6,-1.6,0xb8775a,LAV); break;
            case 'cafe': cB(0,0,0.51,0.48,0); doorV('corecafe','카페',-0.3,-0.48,0.51,0.48,'cafe',0xa9774a);
              parasolTable(1.75,-0.95,0xe79ab0); parasolTable(-2.35,-1.0,0x8fc7d8); cafeSign(2.0,-2.4,'찻집'); break;
            case 'house': cB(0,0,0.5,0.48,0); var hn_=++HUT_N; doorV('hut'+hn_,'다락방 민박 '+hn_+'호',0,-0.5,0.5,0.48,'small:house',parseInt(String(d.c1).replace('#',''),16)||0xd98b7a); break;
            case 'tent': cB(0,0,0.55,0.75,0); doorV('camp','캠핑',0,-0.75,0.55,0.75,'camp',0xe08a4a); break;
            default: cB(0,0,0.5,0.48,0);
          }
        });
        statues.forEach(function(q){ statue(q[0],q[1],q[2],q[3]); });
        campsite(9.9,8.4,4,true);
      })();

      // ── 마무리: 청크별 메시 생성 ──
      Object.keys(chunks).forEach(function(k){
        var c=chunks[k];
        var sets=[['main',mainMat,0],['glass',glassMat(),0],['lamp',lampMat,0],['glow',glowMat,1],['trans',transMat,2],['sign',signMat,0]];
        sets.forEach(function(p){ var b=c[p[0]]; b.flush(); b.list.forEach(function(g){ var ms=new THREE.Mesh(g,p[1]); if(p[2]) ms.renderOrder=p[2]; c.g.add(ms); }); b.list=[]; });
      });
      window.MINI_EXTRA=window.MINI_EXTRA||[];
      [[0,32,6.5,'#e8c06a'],[-8.5,32,2.5,'#e79ab0'],[18,10,7,'#d98b7a'],[24.6,3.6,1.6,'#f7eee0'],[28,9,2.2,'#a8785a'],
       [-22,16,9,'#c9675a'],[-22,28,6,'#d98b7a'],[-24,57,8,'#a98bb5'],[-28.6,69.4,2.5,'#9aa8bc'],[21,56,8,'#79b38a'],[24,68,4,'#6f9a78'],[17,52,2.5,'#8fa86a']
      ].forEach(function(m){ if(XO_ON) return; /* 배치 규칙: 건물이 신시가지로 옮겨졌으므로 옛 마을 블록 표시는 생략 */ window.MINI_EXTRA.push({px:m[0],pz:m[1],r:m[2],color:m[3]}); });
      self._structCount=NEWSTATS.structs;
    }
    try{ buildVillage(); }catch(e){ console.warn('[buildings] village', e); }
    window.BLD_REG = REG; self._reg = REG;
    try{ flushCol(); }catch(e){ console.warn('[buildings] collide', e); }

    G3.scene.add(root);
  },

  update:function(dt, G3){
    var w = this._winMats;
    var n = G3.night();
    var lit = n > 0.4 ? Math.min(1,(n-0.4)/0.45) : 0;
    if(w && w.length){
      for(var i=0;i<w.length;i++){
        var m = w[i];
        if(lit>0){ m.emissive.setHex(0xffc772); m.emissiveIntensity = 0.7*lit; }
        else { m.emissiveIntensity = 0; }
      }
    }
    if(this._lampMat){
      var lm=this._lampMat;
      if(lit>0){ lm.emissive.setHex(0xffc772); lm.emissiveIntensity=0.95*lit; } else lm.emissiveIntensity=0;
    }
    if(this._mainMat) this._mainMat.emissiveIntensity=0.5*(1-Math.min(1,n*1.6));
    if(this._glowMat) this._glowMat.opacity=0.72+0.26*Math.sin((this._t||0)*3.2);
    if(this._beamMat) this._beamMat.opacity=0.2*lit;
    if(this._haloMat) this._haloMat.opacity=0.32*lit;
    var ch=this._chunks; if(!ch) return;
    this._t=(this._t||0)+dt;
    var P=G3.state().P, px=P.px, pz=P.pz, k, c, dx, dz, vr=(window.FPV&&FPV.on)?125*125:71*71;
    for(k=0;k<ch.length;k++){
      c=ch[k]; dx=c.cx-px; dz=c.cz-pz;
      c.g.visible = (dx*dx+dz*dz) < vr;
    }
    var an=this._anims, t=this._t;
    for(k=0;k<an.length;k++){ c=an[k]; if(c.ch.g.visible) c.fn(t,dt,n); }
  }
});
