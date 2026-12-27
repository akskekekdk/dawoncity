/* characters.js — 캐릭터 모듈 (Agent B)
 * 책임: 여자(P)·남자(M3)·강아지(D3)를 치비(2~2.5등신) 3D 모델로.
 * 머리 정면에 얼굴 사진(G3.state().imgs.woman/man/dog = HTMLImageElement) 텍스처.
 * update에서 매 프레임 상태(px,pz,dir,bob,moving)를 읽어 위치/바라보는 방향/걷기 애니메이션 반영.
 *
 * 좌표 메모: 카메라는 캐릭터 뒤(-z)·위에서 +z 를 본다 → 얼굴 정면은 로컬 -z(카메라 쪽)에 둔다.
 * 재질은 전부 G3.mat / G3.curveMat 로 생성(곡면 월드 셰이더 주입).
 */
G3.register('characters', {
  build:function(G3){
    var THREE=G3.THREE;

    // ── 팔레트 ──
    var SKIN   = 0xf2c9a6;
    var SKIN_M = 0xe8bf9c;
    var HAIR_W = 0x7a5540;   // 여자 머리(모자색)
    var HAIR_M = 0x4a3a2e;   // 남자 머리(짙은)
    var PINK   = 0xe79ab0;   // 여자 상의
    var PINK2  = 0xd98b7a;   // 여자 하의/포인트
    var BLUE   = 0x7a9ccf;   // 남자 상의
    var BLUE2  = 0x4a6aa0;   // 남자 하의
    var DOG    = 0xb98a5a;   // 강아지 본체
    var DOG2   = 0xa6744a;   // 강아지 귀/주둥이 음영
    var NOSE   = 0x5a4636;

    function M(color, rough){ return G3.mat(color, {roughness:(rough!=null?rough:0.9)}); }

    // 끝이 원점(피벗)인 팔다리 그룹 — 어깨/엉덩이에서 회전시키기 위함
    function makeLimb(len, rad, color, footColor){
      var grp=new THREE.Group();
      var geo=new THREE.CylinderGeometry(rad*0.85, rad, len, 10);
      geo.translate(0, -len/2, 0);            // 위쪽 끝을 피벗(0)에 맞춤
      var m=new THREE.Mesh(geo, M(color));
      m.userData.limb=1; grp.add(m);
      if(footColor!=null){
        var f=new THREE.Mesh(new THREE.SphereGeometry(rad*1.25, 12, 10), M(footColor));
        f.position.y=-len; f.scale.set(1.15,0.8,1.3); f.userData.limbEnd=1;
        grp.add(f);
      }
      return grp;
    }

    // 얼굴 = 머리 구의 "앞면 캡"(로컬 -z). 사진을 평면(정사영) UV로 입혀 왜곡 0,
    // 실루엣은 머리 구면과 일치 → 접시처럼 튀지 않고 둥근 머리에 그대로 얹힘.
    // HR=머리 반지름, (cx,cy,cz)=머리 중심, capAng=캡 반각(rad).
    function makeFace(HR, skin, cx, cy, cz, capAng, tilt){
      capAng = capAng || 1.05; tilt = tilt||0;
      var R = HR*1.008;                       // 머리보다 아주 살짝 밖(z-파이팅 방지)
      var RINGS=10, SEG=44, row=SEG+1;
      var pos=[], uv=[], idx=[];
      var maxR = Math.sin(capAng)*R;          // 캡 가장자리의 반경(UV 정규화용)
      for(var ri=0; ri<=RINGS; ri++){
        var ang = capAng*ri/RINGS;            // -z축에서의 극각
        var sinA=Math.sin(ang), cosA=Math.cos(ang);
        for(var si=0; si<=SEG; si++){
          var az = si/SEG*Math.PI*2;
          var x = sinA*Math.cos(az)*R;
          var y = sinA*Math.sin(az)*R;
          var z = -cosA*R;                    // 앞면(-z, 카메라 쪽)
          pos.push(x, y, z);
          uv.push(0.5 + x/(2*maxR), 0.5 + y/(2*maxR));  // 평면 정사영 UV → 사진 왜곡 없음
        }
      }
      for(var r2=0; r2<RINGS; r2++){
        for(var s2=0; s2<SEG; s2++){
          var a=r2*row+s2, b=a+1, c=a+row, d=c+1;
          idx.push(a,c,b, b,c,d);
        }
      }
      var geo=new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(idx); geo.computeVertexNormals();
      var mat=G3.curveMat(new THREE.MeshStandardMaterial({color:skin, roughness:0.9, metalness:0.0, side:THREE.DoubleSide}));
      var mesh=new THREE.Mesh(geo, mat);
      mesh.rotation.x=tilt;                   // 위(높은 카메라) 쪽으로 기울여 얼굴이 잘 보이게
      mesh.position.set(cx, cy, cz);
      return { mesh:mesh, mat:mat, done:false };
    }

    // ── 사람 치비(여자/남자 공용) ── 발=y0, 총키≈1.02 (그룹 scale 로 키 조절)
    function makePerson(opt){
      var g=new THREE.Group();
      var skin=opt.skin, hair=opt.hair, top=opt.top, bottom=opt.bottom;

      // 다리(짧게)
      var legLen=0.24, legRad=0.055;
      var hipY=0.24, hipX=0.075;
      var legL=makeLimb(legLen, legRad, bottom, bottom); legL.position.set(-hipX, hipY, 0);
      var legR=makeLimb(legLen, legRad, bottom, bottom); legR.position.set( hipX, hipY, 0);
      g.add(legL); g.add(legR);
      [legL,legR].forEach(function(l){ l.children[0].userData.part='bottom'; l.children[1].userData.part='shoes'; });

      // 몸통(달걀형) — 구를 세로로 늘려 둥글둥글
      var torso=new THREE.Mesh(new THREE.SphereGeometry(0.20, 22, 18), M(top));
      torso.scale.set(1.0, 1.28, 0.86); torso.position.y=0.44; torso.userData.part='top';
      g.add(torso);
      // 허리 포인트(하의 색 밴드)
      var hips=new THREE.Mesh(new THREE.SphereGeometry(0.175, 18, 14), M(bottom));
      hips.scale.set(1.0,0.7,0.9); hips.position.y=0.27; hips.userData.part='bottom';
      g.add(hips);

      // 팔(어깨에서 아래로, 살짝 벌림)
      var armLen=0.24, armRad=0.042;
      var shY=0.555, shX=0.185;
      var armL=makeLimb(armLen, armRad, top, skin); armL.position.set(-shX, shY, 0); armL.rotation.z= 0.18;
      var armR=makeLimb(armLen, armRad, top, skin); armR.position.set( shX, shY, 0); armR.rotation.z=-0.18;
      g.add(armL); g.add(armR);
      [armL,armR].forEach(function(a){ a.children[0].userData.part='top'; a.children[1].userData.part='skin'; });

      // 목(살짝)
      var neck=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.07,0.07,10), M(skin));
      neck.position.y=0.655; neck.userData.part='skin'; g.add(neck);

      // 머리(살색 구) + 뒤/옆 머리카락 캡(정면은 넓게 비워 사진이 꽉 차게)
      var headY=0.83, headR=0.21;
      var head=new THREE.Mesh(new THREE.SphereGeometry(headR, 24, 20), M(skin));
      head.position.y=headY; head.userData.part='skin'; g.add(head);
      var cap=new THREE.Mesh(new THREE.SphereGeometry(headR*1.05, 24, 20), M(hair));
      cap.position.set(0, headY+0.035, 0.085);    // 더 뒤(+z)로 밀어 정면을 크게 비움
      cap.scale.set(1.0,1.0,0.96); cap.userData.part='hair';
      g.add(cap);
      if(opt.hairTuft){ // 여자: 윗머리 라인만 살짝(얼굴은 안 가림)
        var tuft=new THREE.Mesh(new THREE.SphereGeometry(headR*0.9,18,14), M(hair));
        tuft.position.set(0, headY+0.145, 0.0); tuft.scale.set(1.05,0.5,1.0); tuft.userData.part='hair'; g.add(tuft);
      }

      // 얼굴 = 머리 앞면 캡(크게 + 위로 기울여 높은 카메라에서도 사진이 꽉 보임)
      var face=makeFace(headR, skin, 0, headY, 0, 1.32, 0.42);
      g.add(face.mesh);

      g.visible=true;
      return { group:g, legL:legL, legR:legR, armL:armL, armR:armR, face:face };
    }

    // ── 강아지 치비(네발) ── 길이≈0.7, 높이≈0.5, 갈색
    function makeDog(){
      var g=new THREE.Group();
      // 몸통(가로 캡슐 = 구를 z축으로 늘림)
      var body=new THREE.Mesh(new THREE.SphereGeometry(0.14, 22, 16), M(DOG));
      body.scale.set(1.0, 0.92, 1.95); body.position.set(0, 0.235, 0.02);
      g.add(body);

      // 다리 4개(앞=-z, 뒤=+z)
      var legLen=0.18, legRad=0.034;
      var lx=0.085, fz=-0.14, bz=0.16, ly=0.185;
      var fl=makeLimb(legLen, legRad, DOG, DOG2); fl.position.set(-lx, ly, fz);
      var fr=makeLimb(legLen, legRad, DOG, DOG2); fr.position.set( lx, ly, fz);
      var bl=makeLimb(legLen, legRad, DOG, DOG2); bl.position.set(-lx, ly, bz);
      var br=makeLimb(legLen, legRad, DOG, DOG2); br.position.set( lx, ly, bz);
      g.add(fl); g.add(fr); g.add(bl); g.add(br);

      // 머리(앞쪽 -z)
      var headR=0.125, headY=0.33, headZ=-0.255;
      var head=new THREE.Mesh(new THREE.SphereGeometry(headR, 22, 18), M(DOG));
      head.position.set(0, headY, headZ); g.add(head);
      // 주둥이(사진 아래쪽 턱으로 작게 — 사진을 뚫지 않도록 낮춤)
      var snout=new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), M(DOG));
      snout.scale.set(1.0,0.8,1.1); snout.position.set(0, headY-0.085, headZ-0.085); g.add(snout);
      var nose=new THREE.Mesh(new THREE.SphereGeometry(0.026,12,10), M(NOSE));
      nose.position.set(0, headY-0.075, headZ-0.14); g.add(nose);
      // 귀 2개(납작 구)
      var earGeo=new THREE.SphereGeometry(0.055,14,12);
      var earL=new THREE.Mesh(earGeo, M(DOG2)); earL.scale.set(0.6,1.1,0.4); earL.position.set(-0.085, headY+0.09, headZ+0.02); earL.rotation.z=0.3; g.add(earL);
      var earR=new THREE.Mesh(earGeo, M(DOG2)); earR.scale.set(0.6,1.1,0.4); earR.position.set( 0.085, headY+0.09, headZ+0.02); earR.rotation.z=-0.3; g.add(earR);
      // 꼬리(뒤 +z, 위로)
      var tail=makeLimb(0.16, 0.028, DOG, null); tail.position.set(0, 0.30, 0.30); tail.rotation.x=-1.05; g.add(tail);

      // 얼굴 = 머리 앞면 캡(사진, 크게+위로 기울임). 주둥이는 그 아래 턱으로.
      var face=makeFace(headR, DOG, 0, headY+0.02, headZ, 1.08, 0.3);
      g.add(face.mesh);

      return { group:g, legL:fl, legR:fr, legBL:bl, legBR:br, tail:tail, face:face };
    }

    // ── 조립 ──
    var root=new THREE.Group();
    root.name='charactersRoot';

    var woman=makePerson({skin:SKIN,   hair:HAIR_W, top:PINK, bottom:PINK2, hairTuft:true});
    var man  =makePerson({skin:SKIN_M, hair:HAIR_M, top:BLUE, bottom:BLUE2, hairTuft:false});
    man.group.scale.setScalar(1.08);     // 남자 ≈1.08 키
    var dog  =makeDog();

    try{ if(window.RealHead){ woman.real=RealHead.apply(THREE,G3.mat,woman,'woman'); man.real=RealHead.apply(THREE,G3.mat,man,'man'); } }catch(e){ console.warn('[realhead]',e); }
    root.add(woman.group); root.add(man.group); root.add(dog.group);
    G3.scene.add(root);

    this._root=root;
    this._chars={ P:woman, M3:man, D3:dog }; G3.chars=this._chars;
    this._faceKey={ P:'woman', M3:'man', D3:'dog' };
    this._yaw={ P:0, M3:0, D3:0 };

    // 빌드 시점에 이미 로드된 이미지는 즉시 적용
    try{ var imgs=G3.state().imgs||{}; this._applyFaces(G3, imgs); }catch(e){}
  },

  // 준비된 얼굴 사진을 1회씩 디스크에 매핑
  _applyFaces:function(G3, imgs){
    var THREE=G3.THREE;
    var map={ P:imgs.woman, M3:imgs.man, D3:imgs.dog };
    for(var k in this._chars){
      var rec=this._chars[k].face;
      if(rec.done) continue;
      var img=map[k];
      if(img && img.complete && img.naturalWidth>0){
        var tex=new THREE.Texture(img);
        tex.needsUpdate=true;
        if(THREE.sRGBEncoding) tex.encoding=THREE.sRGBEncoding;
        rec.mat.map=tex;
        rec.mat.color.set(0xffffff);
        rec.mat.needsUpdate=true;
        rec.done=true;
        if(this._chars[k].real){ try{ this._chars[k].real.setPhoto(img); }catch(e){} }
      }
    }
  },

  update:function(dt,G3){
    if(!this._chars) return;
    function isDogKey(k){ return k==='D3'; }
    if(dt>0.1) dt=0.1;
    var st=G3.state();
    if(this._root&&(this._root.position.x||this._root.position.y||this._root.position.z)) this._root.position.set(0,0,0);   // 기준점은 늘 원점(어디선가 바뀌면 셋이 모두 떠 보인다)

    // 아직 안 올라온 얼굴 사진 체크(로드되면 1회 매핑)
    this._applyFaces(G3, st.imgs||{});

    var data={ P:st.P, M3:st.M3, D3:st.D3 };
    for(var k in this._chars){
      var s=data[k]; if(!s) continue;
      var c=this._chars[k];
      var g=c.group;

      // 자동차 좌석: s.seat={x,y,z}(월드). 얼굴은 카메라 쪽 유지, 팔다리는 가만히.
      if(s.seat){
        g.position.set(s.seat.x, s.seat.y, s.seat.z);
        if(s.seat.h!=null&&window.RIDEMODEL){ this._yaw[k]=s.seat.h+Math.PI; g.rotation.y=this._yaw[k]; s.seat.man=k==='M3'; RIDEMODEL.pose(c,s.seat,isDogKey(k),dt); continue; }   // 탈것: 진행 방향을 보고 앉아 핸들·페달에 손발을 댄다
        if(c._pose) RIDEMODEL.unpose(c,isDogKey(k));
        this._yaw[k]+=(0-this._yaw[k])*Math.min(1,dt*8); g.rotation.y=this._yaw[k];
        if(isDogKey(k)){ c.legL.rotation.x=c.legR.rotation.x=c.legBL.rotation.x=c.legBR.rotation.x=0; }
        else { c.legL.rotation.x=c.legR.rotation.x=0; c.armL.rotation.x=c.armR.rotation.x=0; }
        continue;
      }

      if(c._pose) RIDEMODEL.unpose(c,isDogKey(k));
      // 절대 월드 배치(발=y0). 걷기 바운스 + 아이들 호흡.
      g.position.x=s.px+(s.xoff||0);
      g.position.z=s.pz+(s.zoff||0);
      var bounce;
      if(s.moving){ bounce=Math.abs(Math.sin(s.bob))*0.035; }
      else { bounce=Math.sin(performance.now()*0.002 + (k.length))*0.006; }
      g.position.y=bounce+(s.yoff||0)+(window.GH?GH(s.px,s.pz):0);

      // 바라보는 방향: 실제로 걸어가는 방향을 본다(북=뒷머리, 남=정면, 동/서=옆얼굴, 대각선=45°).
      // 얼굴은 로컬 -z → rotation.y=θ 일 때 얼굴 방향 = (-sinθ, -cosθ). 가만히 서 있으면 잠시 뒤 카메라(정면)로 천천히 돌아선다.
      var isDog=(k==='D3');
      var pp=this._pp||(this._pp={}), hp=pp[k]||(pp[k]={x:s.px,z:s.pz,idle:0,hd:0});
      var mdx=s.px-hp.x, mdz=s.pz-hp.z; hp.x=s.px; hp.z=s.pz;
      var spd=Math.sqrt(mdx*mdx+mdz*mdz)/Math.max(dt,1e-3), target;
      if(spd>0.25 && spd<40 && !s.carried){ hp.hd=Math.atan2(-mdx,-mdz); hp.idle=0; target=hp.hd; }
      else { hp.idle+=dt; target=(hp.idle>2.5)?0:hp.hd; if(hp.idle>2.5) hp.hd=this._yaw[k]; }
      var dA=target-this._yaw[k]; while(dA>Math.PI) dA-=Math.PI*2; while(dA<-Math.PI) dA+=Math.PI*2;
      this._yaw[k]+=dA*Math.min(1, dt*(spd>0.25?10:3.5));
      g.rotation.y=this._yaw[k]; g.rotation.x=s.tumble||0;   // 차에 치여 날아갈 때 공중제비
      if(g.rotation.order!=='XYZ') g.rotation.order='XYZ';
      // 🏊 수영: 엎드려서 접영(두 팔을 동시에 크게 돌리고 돌고래 발차기). 개는 개헤엄.
      if(s.swim && !s.carried && !s.seat){ s.swimPrev=true; var tt=performance.now()*0.001*(s.moving?1.0:0.45), ph=tt*(isDog?7:3.6), mv=s.moving?1:0.35;
        g.rotation.order='YXZ'; var yawS=this._yaw[k], sY=Math.sin(yawS), cY=Math.cos(yawS);
        if(isDog){ g.rotation.x=-0.12+Math.sin(ph*0.5)*0.04; g.position.y=(window.SWIM?SWIM.surfaceY(s.px,s.pz):0.14)-0.24+Math.sin(ph)*0.015; c.legL.rotation.x=Math.sin(ph)*0.7; c.legR.rotation.x=-Math.sin(ph)*0.7; c.legBL.rotation.x=-Math.sin(ph)*0.7; c.legBR.rotation.x=Math.sin(ph)*0.7; continue; }
        var und=Math.sin(ph-0.9);                                   // 몸 물결(가슴→엉덩이)
        g.rotation.x=-1.38+und*0.16*mv; g.position.x+=sY*0.46; g.position.z+=cY*0.46;
        var rise=Math.max(0,Math.sin(ph+0.35));                      // 팔을 당길 때 상체가 솟음
        g.position.y=(window.SWIM?SWIM.surfaceY(s.px,s.pz):0.14)+0.06+rise*0.2*mv+und*0.03;
        var arm=1.45+Math.sin(ph)*1.55*mv; c.armL.rotation.x=arm; c.armR.rotation.x=arm;
        if(c.armL.rotation.z!==undefined){ var sp=0.12+0.14*Math.max(0,Math.sin(ph)); c.armL.rotation.z=-sp; c.armR.rotation.z=sp; }
        var kick=Math.sin(ph*2-0.4)*0.55*mv; c.legL.rotation.x=kick; c.legR.rotation.x=kick; continue; }
      if(s.swimPrev){ s.swimPrev=false; if(!isDog&&c.armL){ c.armL.rotation.z=0.18; c.armR.rotation.z=-0.18; } }

      // 걷기 애니메이션
      var sw = (s.moving&&!s.carried) ? Math.sin(s.bob) : 0;
      if(s.carried&&!isDog){ c.legL.rotation.x=0.9; c.legR.rotation.x=0.9; c.armL.rotation.x=-1.1; c.armR.rotation.x=-1.1; continue; }
      if(s.carried&&isDog){ continue; }
      if(isDog){
        // 트롯: 대각선 다리 동위상
        var a=sw*(s.moving?0.85:0.6), tt2=performance.now()*0.001;
        if(s.moving){ g.position.y+=Math.abs(Math.sin(s.bob))*0.035; g.rotation.z=Math.sin(s.bob)*0.05; g.rotation.x=Math.sin(s.bob*2)*0.035; }
        else { g.rotation.z=0; }
        if(c.tail){ c.tail.rotation.z=Math.sin(tt2*(s.moving?14:5))*(s.moving?0.55:0.3); c.tail.rotation.x=-1.05+(s.moving?-0.25:0); }
        c.legL.rotation.x =  a;    // 앞좌
        c.legR.rotation.x = -a;    // 앞우
        c.legBL.rotation.x= -a;    // 뒤좌
        c.legBR.rotation.x=  a;    // 뒤우
      } else {
        var la=sw*0.6;
        c.legL.rotation.x =  la;
        c.legR.rotation.x = -la;
        // 팔은 다리 반대 위상
        c.armL.rotation.x = -la*0.8;
        c.armR.rotation.x =  la*0.8;
      }
    }
    // 업어달라하기: 여자는 남자(파랑) 등에, 강아지는 여자 등에 — 남자의 위치·방향·출렁임을 그대로 따라 한 몸처럼 이동
    if(data.P && data.P.carried && this._chars.M3 && this._chars.P && this._chars.D3){
      var mg=this._chars.M3.group, wg=this._chars.P.group, dg=this._chars.D3.group, yw=mg.rotation.y, sy=Math.sin(yw), cy=Math.cos(yw);
      var zo=data.P.zoff||0.2, yo=data.P.yoff||0.5;
      wg.position.set(mg.position.x+sy*zo, mg.position.y+yo, mg.position.z+cy*zo); wg.rotation.y=yw;
      var dz2=(data.D3.zoff||0.42)-zo, dy2=(data.D3.yoff||1.0)-yo;
      dg.position.set(wg.position.x+sy*dz2, wg.position.y+dy2, wg.position.z+cy*dz2); dg.rotation.y=yw;
    }
  }
});
