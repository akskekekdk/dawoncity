/* car.js — 베이지 기아 모닝풍 자동차 (Agent: car)
 * 전역 CAR: {x,z,h,speed,driving, board(), park(), drive(dt,joy), solid(), spawn:{x,z,h}}
 *  - 주차 중: 월드에 서 있고 COL.move/resolve 를 감싸 "방향 있는 박스"로 충돌(주차 방향이 바뀔 수 있어 정적 COL.box 대신).
 *  - 타기: P=운전석(+x 로컬), M3=조수석, D3=뒷좌석. P/M3/D3.seat={x,y,z} 를 매 프레임 채우면 characters.js 가 그 자리에 앉힘.
 *  - 운전: 조이스틱(입력 x 반전: 월드 +x 는 화면 왼쪽) → 차 방향이 부드럽게 회전, 최대 5.5 u/s, 놓으면 ~2.4초에 정지.
 * 월드 전방 = (sin h, cos h). 차 로컬 +x = 운전석(왼쪽, 전방 +z 일 때 월드 +x).
 */
(function(){
  var GV=[1.6,3.0,4.6,6.4,8.4];   // 1~5단 최고속도(u/s)
  var SC=0.74; var MAXV=5.5, RAD=0.75*SC, HW=0.70*SC, HD=1.10*SC;
  var CAR=window.CAR={ x:4.4, z:-1.2, h:0, speed:0, vx:0, vz:0, driving:false, gear:3, steer:0, spin:0, pitch:0, roll:0, bob:0, _t:0,
    HW:HW, HD:HD, RAD:RAD };
  function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
  function wrap(a){ while(a>Math.PI)a-=Math.PI*2; while(a<-Math.PI)a+=Math.PI*2; return a; }

  // 로컬(lx,lz) → 월드
  CAR.toWorld=function(lx,lz){ var s=Math.sin(CAR.h), c=Math.cos(CAR.h); return [CAR.x+lx*c+lz*s, CAR.z-lx*s+lz*c]; };

  // ── 주차 중 충돌: 방향 있는 박스를 COL.move/resolve 에 얹는다 ──
  CAR.solid=function(){ return !CAR.driving; };
  function pushOut(x,z,r){
    var s=Math.sin(CAR.h), c=Math.cos(CAR.h), dx=x-CAR.x, dz=z-CAR.z;
    var lx=dx*c-dz*s, lz=dx*s+dz*c;
    var cx=clamp(lx,-HW,HW), cz=clamp(lz,-HD,HD), ex=lx-cx, ez=lz-cz, dd=Math.sqrt(ex*ex+ez*ez);
    if(dd>=r) return null;
    if(dd>1e-5){ var k=(r-dd)/dd; lx+=ex*k; lz+=ez*k; }
    else { var px=HW-Math.abs(lx), pz=HD-Math.abs(lz); if(px<pz) lx+=(lx>=0?1:-1)*(px+r); else lz+=(lz>=0?1:-1)*(pz+r); }
    return [CAR.x+lx*c+lz*s, CAR.z-lx*s+lz*c];
  }
  if(window.COL){
    var om=COL.move, orr=COL.resolve;
    COL.move=function(ox,oz,nx,nz,r,opt){
      var p=om(ox,oz,nx,nz,r,opt);
      if(CAR.solid()){ var q=pushOut(p[0],p[1],r); if(q){ q=orr(q[0],q[1],r); if(COL.inWater(q[0],q[1])) q=[ox,oz]; p=q; } }
      return p;
    };
    COL.resolve=function(x,z,r){
      var p=orr(x,z,r);
      if(CAR.solid()){ var q=pushOut(p[0],p[1],r); if(q) p=orr(q[0],q[1],r); }
      return p;
    };
  }

  // ── 좌석(월드) ──
  var SEATS={ P:[0.34*SC,0.2*SC,0.2*SC,0.2], M3:[-0.34*SC,0.2*SC,0.2*SC,0.2], D3:[0,0.74*SC,-0.22*SC] };
  function placeSeats(P,M3,D3){
    var by=CAR.bob+(CAR.gy!=null?CAR.gy:(window.GH?GH(CAR.x,CAR.z):0)); // 약간의 출렁임
    var a=CAR.toWorld(SEATS.P[0],SEATS.P[2]); P.seat={x:a[0],y:SEATS.P[1]+by,z:a[1]};
    a=CAR.toWorld(SEATS.M3[0],SEATS.M3[2]); M3.seat={x:a[0],y:SEATS.M3[1]+by,z:a[1]};
    a=CAR.toWorld(SEATS.D3[0],SEATS.D3[2]); D3.seat={x:a[0],y:SEATS.D3[1]+by,z:a[1]};
    P.px=CAR.x; P.pz=CAR.z; M3.px=a[0]; M3.pz=a[1]; D3.px=a[0]; D3.pz=a[1];
    a=CAR.toWorld(SEATS.M3[0],SEATS.M3[2]); M3.px=a[0]; M3.pz=a[1];
  }
  CAR.board=function(P,M3,D3){
    if(CAR.driving) return;
    CAR.driving=true; CAR.speed=0; CAR._a=CAR._w=0; CAR.gy=null; P.vx=P.vz=0; P.moving=false; M3.moving=false; D3.moving=false;
    placeSeats(P,M3,D3);
  };
  CAR.park=function(P,M3,D3){
    if(!CAR.driving) return;
    CAR.driving=false; CAR.speed=0; CAR.vx=CAR.vz=0;
    P.seat=M3.seat=D3.seat=null; P.vx=P.vz=0;
    var T=G3.state().TOWN;
    function spot(lx,lz,rr){
      var w=CAR.toWorld(lx,lz), p=COL.resolve(w[0],w[1],rr);
      if(COL.inWater(p[0],p[1])){ w=CAR.toWorld(-lx,lz); p=COL.resolve(w[0],w[1],rr); }
      p[0]=clamp(p[0],T.minX,T.maxX); p[1]=clamp(p[1],T.minZ,T.maxZ); return p;
    }
    var a=spot(1.0,0.2,0.3); P.px=a[0]; P.pz=a[1];
    a=spot(-1.0,0.2,0.25); M3.px=a[0]; M3.pz=a[1];
    a=spot(0.9,-0.6,0.18); D3.px=a[0]; D3.pz=a[1];
    P.moving=M3.moving=D3.moving=false;
  };

  // ── 운전(매 프레임, index.html updateHub3 에서 호출) ──
  CAR.drive=function(dt,joy,P,M3,D3){
    if(dt>0.1) dt=0.1;
    var MAXV=GV[(CAR.gear||3)-1];
    var T=G3.state().TOWN;
    var mag=joy.active?Math.hypot(joy.dx,joy.dy):0, tvx=-joy.dx, tvz=-joy.dy;
    var throttle=mag>0.1;
    var dh=0;
    var prev=CAR.speed, FP=window.AVM&&AVM.auto?AVM.phys(CAR,dt,joy):joy.phys&&window.FPV?FPV.phys(CAR,dt,MAXV):null;   // 1인칭: 운전대·가속·브레이크/후진 물리
    if(FP){ dh=FP.dh; throttle=FP.thr; }
    else { if(throttle){ var hd=Math.atan2(tvx,tvz); dh=wrap(hd-CAR.h);
      var rate=1.6+2.2*Math.min(1,Math.abs(CAR.speed)/2.5);
      DRIVE.turn(CAR,clamp(dh*5,-rate,rate),dt); } else DRIVE.turn(CAR,0,dt);
    var target=throttle? MAXV*Math.min(1,mag*1.15)*Math.max(0.3,Math.cos(dh)) : 0;
    DRIVE.speed(CAR,target,2.4+MAXV*0.35,throttle?5:2.3,dt); }
    var nx=CAR.x+Math.sin(CAR.h)*CAR.speed*dt, nz=CAR.z+Math.cos(CAR.h)*CAR.speed*dt;
    var r=COL.move(CAR.x,CAR.z,nx,nz,RAD,{nodyn:true});
    r[0]=clamp(r[0],T.minX+0.8,T.maxX-0.8); r[1]=clamp(r[1],T.minZ+1.0,T.maxZ-1.0);
    var mx=r[0]-CAR.x, mz=r[1]-CAR.z, moved=Math.hypot(mx,mz)/Math.max(dt,1e-4);
    if(moved<Math.abs(CAR.speed)) CAR.speed+=((CAR.speed<0?-moved:moved)-CAR.speed)*Math.min(1,dt*8);   // 벽에 막히면 감속
    // ── 갇힘 해소: 고체 속에 끼었거나(바로) 한참 막혀 있으면(2.5초) 가장 가까운 빈 자리로 빼 준다 ──
    { var emb=orr(r[0],r[1],RAD); var embedded=Math.abs(emb[0]-r[0])+Math.abs(emb[1]-r[1])>0.03;
      if(throttle && moved<0.35) CAR._stk=(CAR._stk||0)+dt; else CAR._stk=Math.max(0,(CAR._stk||0)-dt*2);
      if(!embedded && CAR._stk>3 && window.AVM && !AVM.auto && AVM.escape()) { r=[CAR.x,CAR.z]; }
      else if((embedded && CAR._stk>0.4) || CAR._stk>4.5){ var best=null, g0=window.GH?GH(CAR.x,CAR.z):0;
        for(var rad=1.0; rad<=9 && !best; rad+=0.7) for(var k=0;k<24;k++){ var an=k/24*Math.PI*2+rad, cx=CAR.x+Math.sin(an)*rad, cz=CAR.z+Math.cos(an)*rad;
          if(cx<T.minX+1||cx>T.maxX-1||cz<T.minZ+1||cz>T.maxZ-1) continue; if(COL.inWater(cx,cz)) continue;
          var q=orr(cx,cz,RAD+0.1); if(Math.abs(q[0]-cx)+Math.abs(q[1]-cz)>0.02) continue;
          if(window.GH && Math.abs(GH(cx,cz)-g0)>0.6*rad) continue; best=[cx,cz,an]; break; }
        if(best){ r=[best[0],best[1]]; CAR.speed=0; CAR._stk=0; CAR.h=wrap(best[2]+Math.PI); if(window.showToast) try{ showToast('🚗 막힌 곳에서 빠져나왔어요'); }catch(er){} } } }
    CAR.x=r[0]; CAR.z=r[1]; if(!(window.AVM&&AVM.auto)) DRIVE.after(CAR,mx,mz,dt); else DRIVE.after(CAR,0,0,dt);
    CAR.vx=mx/Math.max(dt,1e-4); CAR.vz=mz/Math.max(dt,1e-4);
    // 연출용 상태
    var acc=(CAR.speed-prev)/Math.max(dt,1e-4), k=Math.min(1,dt*8);
    CAR.pitch+=(clamp(-acc*0.012,-0.05,0.05)-CAR.pitch)*k;
    CAR.roll+=(clamp(-dh*CAR.speed*0.012,-0.08,0.08)*(throttle?1:0)-CAR.roll)*k;
    CAR.steer+=(clamp(dh,-0.6,0.6)*(throttle?1:0)-CAR.steer)*Math.min(1,dt*7);
    CAR._t+=dt; CAR.bob=Math.sin(CAR._t*9)*0.006*Math.min(1,Math.abs(CAR.speed)/MAXV);
    CAR.spin+=CAR.speed*dt/0.26;
    placeSeats(P,M3,D3);
    P.vx=CAR.vx; P.vz=CAR.vz; P.moving=false; P.dir=CAR.vx>0.3?-1:(CAR.vx<-0.3?1:P.dir);
  };

  // ═════════ 3D 모델 ═════════
  G3.register('car',{
    build:function(G3){
      var THREE=G3.THREE, root=new THREE.Group(); root.name='car';
      var BEIGE=0xe8d5ae, BEIGE2=0xd9c293, GLASS=0xb9dcec, DARK=0x3a3a40, GREY=0xa9a79f, RED=0xd8453a, TAN=0xc4a878;
      function rrShape(w,l,r){ var s=new THREE.Shape(), x=-w/2, y=-l/2;
        s.moveTo(x+r,y); s.lineTo(x+w-r,y); s.quadraticCurveTo(x+w,y,x+w,y+r); s.lineTo(x+w,y+l-r);
        s.quadraticCurveTo(x+w,y+l,x+w-r,y+l); s.lineTo(x+r,y+l); s.quadraticCurveTo(x,y+l,x,y+l-r);
        s.lineTo(x,y+r); s.quadraticCurveTo(x,y,x+r,y); return s; }
      function slab(w,l,r,depth,b){ var g=new THREE.ExtrudeGeometry(rrShape(w,l,r),{depth:depth,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:6}); g.rotateX(-Math.PI/2); return g; }
      // 여러 지오메트리를 정점색으로 한 덩어리로 병합(draw call 절약)
      function Merger(){ this.pos=[]; this.nor=[]; this.col=[]; this.idx=[]; this.n=0; }
      Merger.prototype.add=function(geo,color,x,y,z,rx,ry,rz,sx,sy,sz){
        var m=new THREE.Matrix4().compose(new THREE.Vector3(x||0,y||0,z||0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)), new THREE.Vector3(sx||1,sy||1,sz||1));
        var nm=new THREE.Matrix3().getNormalMatrix(m), c=new THREE.Color(color);
        var P=geo.attributes.position, N=geo.attributes.normal, v=new THREE.Vector3(), nn=new THREE.Vector3(), i;
        for(i=0;i<P.count;i++){ v.fromBufferAttribute(P,i).applyMatrix4(m); nn.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();
          this.pos.push(v.x,v.y,v.z); this.nor.push(nn.x,nn.y,nn.z); this.col.push(c.r,c.g,c.b); }
        if(geo.index){ for(i=0;i<geo.index.count;i++) this.idx.push(geo.index.getX(i)+this.n); }
        else { for(i=0;i<P.count;i++) this.idx.push(i+this.n); }
        this.n+=P.count; geo.dispose(); return this; };
      Merger.prototype.geo=function(){ var g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(this.nor,3));
        g.setAttribute('color',new THREE.Float32BufferAttribute(this.col,3)); g.setIndex(this.idx); return g; };
      function vmat(opt){ var m=G3.mat(0xffffff,opt); m.vertexColors=true; return m; }
      function box(w,h,d){ return new THREE.BoxGeometry(w,h,d); }

      var tilt=new THREE.Group(); root.add(tilt);
      // 불투명 차체(하부 + 범퍼 + 기둥 + 좌석 + 핸들 + 미러)
      var B=new Merger();
      B.add(slab(1.36,2.1,0.34,0.46,0.07), BEIGE, 0,0.24,0);
      B.add(box(1.1,0.15,0.1),GREY, 0,0.36,1.12); B.add(box(1.1,0.15,0.1),GREY, 0,0.36,-1.12);   // 범퍼
      B.add(box(0.5,0.12,0.05),DARK, 0,0.56,1.13);                                               // 그릴
      B.add(box(0.2,0.1,0.05),RED, -0.5,0.58,-1.14); B.add(box(0.2,0.1,0.05),RED, 0.5,0.58,-1.14); // 테일램프
      [[-0.5,0.55],[0.5,0.55],[-0.5,-0.6],[0.5,-0.6]].forEach(function(p){ B.add(box(0.06,0.62,0.06),BEIGE2, p[0],1.04,p[1]); });
      B.add(box(0.4,0.12,0.36),TAN, 0.34,0.8,0.0); B.add(box(0.4,0.12,0.36),TAN, -0.34,0.8,0.0); B.add(box(1.0,0.1,0.34),TAN, 0,0.8,-0.5); // 시트 방석
      B.add(new THREE.TorusGeometry(0.11,0.025,6,14),DARK, 0.34,0.98,0.5,-0.5,0,0);              // 핸들
      B.add(box(0.12,0.09,0.07),BEIGE2, 0.82,0.9,0.42); B.add(box(0.12,0.09,0.07),BEIGE2, -0.82,0.9,0.42); // 사이드미러
      B.add(box(0.1,0.04,0.04),DARK, 0.7,0.62,0.05); B.add(box(0.1,0.04,0.04),DARK, -0.7,0.62,0.05);       // 손잡이
      var body=new THREE.Mesh(B.geo(), vmat({roughness:0.5})); tilt.add(body);

      // 유리 캐빈 + 반투명 지붕(위에서 내려다봐도 탑승자가 보이게)
      var Gm=new Merger();
      Gm.add(slab(1.18,1.3,0.3,0.5,0.05), GLASS, 0,0.76,-0.05);
      Gm.add(slab(1.26,1.38,0.32,0.03,0.025), BEIGE, 0,1.31,-0.05);
      var glass=new THREE.Mesh(Gm.geo(), vmat({roughness:0.15,transparent:true,opacity:0.28})); glass.material.depthWrite=false; tilt.add(glass);

      // 헤드라이트(밤에 발광)
      var H=new Merger();
      H.add(new THREE.SphereGeometry(0.11,12,8),0xfff6d0, -0.46,0.58,1.1,0,0,0,1,1,0.6);
      H.add(new THREE.SphereGeometry(0.11,12,8),0xfff6d0, 0.46,0.58,1.1,0,0,0,1,1,0.6);
      var headMat=G3.mat(0xffffff,{roughness:0.2}); headMat.vertexColors=true; headMat.emissive=new THREE.Color(0xfff0b0); headMat.emissiveIntensity=0.1;
      tilt.add(new THREE.Mesh(H.geo(),headMat));

      // 번호판 '다윤'(뒤)
      var cv=document.createElement('canvas'); cv.width=128; cv.height=48; var cx=cv.getContext('2d');
      cx.fillStyle='#f6f6f0'; cx.fillRect(0,0,128,48); cx.strokeStyle='#2c3a55'; cx.lineWidth=3; cx.strokeRect(2,2,124,44);
      cx.fillStyle='#2c3a55'; cx.font='bold 30px system-ui,sans-serif'; cx.textAlign='center'; cx.textBaseline='middle'; cx.fillText('다윤',64,26);
      var tex=new THREE.CanvasTexture(cv);
      var plate=new THREE.Mesh(new THREE.PlaneGeometry(0.46,0.17), G3.mat(0xffffff,{roughness:0.6})); plate.material.map=tex;
      plate.position.set(0,0.46,-1.2); plate.rotation.y=Math.PI; tilt.add(plate);

      // 바퀴(스핀) — 앞바퀴는 조향 피벗
      var wheels=[], pivots=[];
      function wheelGeo(){ var W=new Merger();
        var tire=new THREE.CylinderGeometry(0.26,0.26,0.2,18); tire.rotateZ(Math.PI/2); W.add(tire,0x2a2a2e);
        var hub=new THREE.CylinderGeometry(0.15,0.15,0.22,12); hub.rotateZ(Math.PI/2); W.add(hub,0xcfcfc8);
        W.add(box(0.24,0.06,0.3),0x8a8a86, 0,0,0); W.add(box(0.24,0.3,0.06),0x8a8a86, 0,0,0);
        return W.geo(); }
      var wg=wheelGeo(), wm=vmat({roughness:0.7});
      [[-0.68,0.68,true],[0.68,0.68,true],[-0.68,-0.68,false],[0.68,-0.68,false]].forEach(function(w){
        var piv=new THREE.Group(); piv.position.set(w[0],0.26,w[1]); var m=new THREE.Mesh(wg,wm); piv.add(m); tilt.add(piv);
        wheels.push(m); if(w[2]) pivots.push(piv); });

      // 그림자 + 밤 헤드라이트 빛
      function radTex(inner,outer){ var c=document.createElement('canvas'); c.width=c.height=64; var g=c.getContext('2d');
        var gr=g.createRadialGradient(32,32,2,32,32,32); gr.addColorStop(0,inner); gr.addColorStop(1,outer); g.fillStyle=gr; g.fillRect(0,0,64,64); return new THREE.CanvasTexture(c); }
      var shMat=G3.curveMat(new THREE.MeshBasicMaterial({map:radTex('rgba(0,0,0,0.55)','rgba(0,0,0,0)'),transparent:true,depthWrite:false}));
      var shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.1,3.0),shMat); shadow.rotation.x=-Math.PI/2; shadow.position.y=0.03; root.add(shadow);
      var poolMat=G3.curveMat(new THREE.MeshBasicMaterial({map:radTex('rgba(255,236,170,0.9)','rgba(255,236,170,0)'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));
      var pool=new THREE.Mesh(new THREE.PlaneGeometry(2.6,4.0),poolMat); pool.rotation.x=-Math.PI/2; pool.position.set(0,0.04,3.0); pool.visible=false; root.add(pool);

      root.scale.setScalar(SC);
      G3.scene.add(root); CAR._root=root;
      this._r={root:root,tilt:tilt,wheels:wheels,pivots:pivots,headMat:headMat,pool:pool,poolMat:poolMat};
    },
    update:function(dt,G3){
      var R=this._r; if(!R) return;
      R.root.position.set(CAR.x,CAR.driving&&CAR.gy!=null?CAR.gy:(window.GH?GH(CAR.x,CAR.z):0),CAR.z); R.root.rotation.y=CAR.h;
      R.tilt.rotation.x=CAR.pitch+(CAR.sp||0); R.tilt.rotation.z=CAR.roll+(CAR.bk||0); R.tilt.position.y=CAR.bob;
      for(var i=0;i<R.wheels.length;i++) R.wheels[i].rotation.x=CAR.spin;
      for(var j=0;j<R.pivots.length;j++) R.pivots[j].rotation.y=CAR.steer;
      var n=G3.night(), k=clamp((n-0.25)/0.5,0,1);
      R.headMat.emissiveIntensity=0.1+1.7*k;
      R.pool.visible=k>0.02; R.poolMat.opacity=0.45*k;
    }
  });
})();
