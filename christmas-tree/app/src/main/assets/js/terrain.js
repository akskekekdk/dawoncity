/* terrain.js — 지형·조경 모듈 (Agent A) — 확장판
 * 큰 미니어처 풍경: 바다/해변, 호수+섬, 강+다리, 언덕/산, 숲, 농장, 꽃밭, 길 네트워크, 광장 바닥.
 * 설계: 모든 정적 지오메트리는 16x16 청크로 나눠 "정점 컬러 재질"로 병합(청크당 draw call 1~4).
 *       청크는 update 에서 거리/시야 컬링. 물/바다/리플은 전역 소수 메시.
 *       모든 재질은 G3.mat 로만 생성(곡면 셰이더). 전체가 하나의 Group 'terrain'.
 */
(function(){
  var THREE = (typeof G3!=='undefined' && G3.THREE) ? G3.THREE : window.THREE;
  var PI = Math.PI;
  var swayers = [];   // {o, ph, amp, spd}
  var lamps   = [];   // {mat}
  var chunkArr = [], chunkMap = {};
  var anim = {};
  var T = 0;
  var CH = 16;

  // ── 결정적 난수 ──
  var seed = 20241204;
  function R(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function rr(a,b){ return a + R()*(b-a); }
  function pick(a){ return a[(R()*a.length)|0]; }
  function hsh(a,b,c){ var s = Math.sin(a*127.1 + b*311.7 + c*74.7)*43758.5453; return s - Math.floor(s); }

  var _c = new THREE.Color();
  function J(hex, amt){ _c.setHex(hex); var f = 1 + (R()*2-1)*(amt==null?0.06:amt); _c.r *= f; _c.g *= f; _c.b *= f; return _c; }
  var _c2 = new THREE.Color(), _c3 = new THREE.Color();
  function mix(h1,h2,t){ _c2.setHex(h1); _c3.setHex(h2); _c2.lerp(_c3, Math.max(0,Math.min(1,t))); return _c2; }

  // ── 지오메트리 빌더(청크용) ──
  function Builder(){ this.k = {}; this.ext = 0; this.mx = 0; this.mz = 0; }
  Builder.prototype.cur = function(key, need){
    var a = this.k[key]; if(!a) a = this.k[key] = [];
    var o = a[a.length-1];
    if(!o || o.v + need > 60000){ o = {p:[], n:[], c:[], i:[], v:0}; a.push(o); }
    return o;
  };
  var _nm = new THREE.Matrix3();
  function addGeo(b, key, geo, m, col, gr){
    var pa = geo.attributes.position.array, na = geo.attributes.normal.array, n = pa.length/3;
    var ix = geo.index ? geo.index.array : null;
    var o = b.cur(key, n), e = m.elements; _nm.getNormalMatrix(m); var ne = _nm.elements;
    var fn = (typeof col === 'function'), r0 = 0, g0 = 0, b0 = 0;
    if(!fn){ r0 = col.r; g0 = col.g; b0 = col.b; }
    var base = o.v, P = o.p, N = o.n, C = o.c;
    for(var i=0;i<n;i++){
      var x = pa[i*3], y = pa[i*3+1], z = pa[i*3+2], lx = na[i*3], ly = na[i*3+1], lz = na[i*3+2];
      P.push(e[0]*x + e[4]*y + e[8]*z + e[12], e[1]*x + e[5]*y + e[9]*z + e[13], e[2]*x + e[6]*y + e[10]*z + e[14]);
      var nx = ne[0]*lx + ne[3]*ly + ne[6]*lz, ny = ne[1]*lx + ne[4]*ly + ne[7]*lz, nz = ne[2]*lx + ne[5]*ly + ne[8]*lz;
      var l = Math.sqrt(nx*nx + ny*ny + nz*nz) || 1; N.push(nx/l, ny/l, nz/l);
      var sh = 1 + gr*ly;
      if(fn){ var cc = col(x,y,z,ly); C.push(cc.r*sh, cc.g*sh, cc.b*sh); }
      else C.push(r0*sh, g0*sh, b0*sh);
    }
    if(ix){ for(var j=0;j<ix.length;j++) o.i.push(base + ix[j]); }
    else { for(var j2=0;j2<n;j2++) o.i.push(base + j2); }
    o.v += n;
    var rad = geo.boundingSphere ? geo.boundingSphere.radius : 1;
    var d = Math.sqrt((e[12]-b.mx)*(e[12]-b.mx) + (e[14]-b.mz)*(e[14]-b.mz)) + rad*m.getMaxScaleOnAxis();
    if(d > b.ext) b.ext = d;
  }
  function addQuad(b, key, col, p0, p1, p2, p3){
    var o = b.cur(key, 4), base = o.v;
    var a = [p0,p1,p2,p3];
    for(var i=0;i<4;i++){ o.p.push(a[i][0], a[i][1], a[i][2]); o.n.push(0,1,0); o.c.push(col.r, col.g, col.b);
      var d = Math.sqrt((a[i][0]-b.mx)*(a[i][0]-b.mx) + (a[i][2]-b.mz)*(a[i][2]-b.mz)); if(d > b.ext) b.ext = d; }
    var cy = (p1[2]-p0[2])*(p2[0]-p0[0]) - (p1[0]-p0[0])*(p2[2]-p0[2]);
    if(cy >= 0) o.i.push(base,base+1,base+2, base,base+2,base+3);
    else o.i.push(base,base+2,base+1, base,base+3,base+2);
    o.v += 4;
  }
  function chunkRec(x, z){
    var cx = Math.floor(x/CH), cz = Math.floor(z/CH), k = cx + ',' + cz, c = chunkMap[k];
    if(!c){
      c = chunkMap[k] = {g:new THREE.Group(), b:new Builder(), mx:(cx+0.5)*CH, mz:(cz+0.5)*CH, r:12};
      c.b.mx = c.mx; c.b.mz = c.mz; c.g.name = 'chunk' + k; chunkArr.push(c);
    }
    return c;
  }
  function chunkB(x, z){ return chunkRec(x, z).b; }

  G3.register('terrain', {
    build: function(G3){
      var group = new THREE.Group();
      group.name = 'terrain';
      var V3 = THREE.Vector3, YAX = new V3(0,1,0);

      // ── 재질 ──
      function vcMat(opt, extra){ var m = G3.mat(0xffffff, opt); m.vertexColors = true; if(extra) extra(m); return m; }
      var MAT = {
        solid: vcMat({roughness:0.92}),
        flat:  vcMat({roughness:1.0, flat:true}),
        decal: vcMat({roughness:1.0}, function(m){ m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }),
        glow:  vcMat({roughness:0.5}, function(m){ m.emissive = new THREE.Color(0xffd79a); m.emissiveIntensity = 0.12; })
      };
      lamps.push({mat:MAT.glow});

      // ── 충돌 등록 헬퍼 (COL, js/collide.js) ──
      var COLL = window.COL;
      function cin(x,z){ return x > -62 && x < 46 && z > -22 && z < 100; }
      /* 서쪽·남쪽 외곽도로(roads.js 와 같은 좌표; roads.js 는 나중에 로드됨) */
      var RDS = [[-38,-10,-38,150,1.8],[-38,-12,30,-12,1.8],[-38,150,-36,172,1.8],[-36,172,-34,175,1.8]];
      function onRd(x,z,m){ for(var q=0;q<RDS.length;q++){ var A=RDS[q], dx=A[2]-A[0], dz=A[3]-A[1], u=Math.max(0,Math.min(1,((x-A[0])*dx+(z-A[1])*dz)/(dx*dx+dz*dz))); if(Math.hypot(x-A[0]-dx*u, z-A[1]-dz*u) < A[4]+m) return true; } return false; }
      function cCirc(x,z,r){ if(r<1 && onRd(x,z,r)) return; if(COLL && cin(x,z)) COLL.circle(x,z,r); }
      function cBox(x,z,hw,hd){ if(COLL && cin(x,z)) COLL.box(x,z,hw,hd); }
      function cSeg(x1,z1,x2,z2,t){ if(COLL && cin(x1,z1)) COLL.fence(x1,z1,x2,z2,t); }
      var TH = {};
      function tnear(x,z,d){ var cx = Math.floor(x/2), cz = Math.floor(z/2);
        for(var a=-1;a<=1;a++) for(var b=-1;b<=1;b++){ var l = TH[(cx+a)+','+(cz+b)]; if(!l) continue;
          for(var q=0;q<l.length;q++){ var dx = x-l[q][0], dz = z-l[q][1]; if(dx*dx+dz*dz < d*d) return true; } }
        return false; }
      function tadd(x,z){ var k = Math.floor(x/2)+','+Math.floor(z/2); (TH[k] || (TH[k] = [])).push([x,z]); }

      // ── 공유 단위 지오메트리 ──
      function bs(g){ g.computeBoundingSphere(); return g; }
      var U = {
        sph:  bs(new THREE.SphereGeometry(1, 8, 6)),
        sphl: bs(new THREE.SphereGeometry(1, 16, 10)),
        cyl:  bs(new THREE.CylinderGeometry(1, 1, 1, 8)),
        cyl6: bs(new THREE.CylinderGeometry(1, 1, 1, 6)),
        cone: bs(new THREE.ConeGeometry(1, 1, 8)),
        cone5:bs(new THREE.ConeGeometry(1, 1, 5)),
        cone4:bs(new THREE.ConeGeometry(1, 1, 4, 1, true)),
        box:  bs(new THREE.BoxGeometry(1, 1, 1)),
        oct:  bs(new THREE.OctahedronGeometry(1, 0)),
        disc: bs(new THREE.CircleGeometry(1, 18).rotateX(-PI/2)),
        quad: bs(new THREE.PlaneGeometry(1, 1).rotateX(-PI/2))
      };

      // ── 스탬프 ──
      var _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new V3(), _s = new V3();
      var FR = null;
      function S(key, geo, col, x,y,z, sx,sy,sz, rx,ry,rz){
        _e.set(rx||0, ry||0, rz||0, 'YXZ'); _q.setFromEuler(_e);
        _m.compose(_p.set(x,y,z), _q, _s.set(sx,sy,sz));
        if(FR) _m.premultiply(FR);
        var el = _m.elements;
        if(onRd(el[12],el[14],0.15) && el[13]<3.4 && !(key==='decal'&&geo!==U.disc)){ if(key==='decal' ? Math.max(sx,sz)<4 : Math.max(sx,sz)<2.2) return; }   // 외곽도로 차도 위에는 덤불·돌·눈 얼룩을 놓지 않는다(난수 순서는 그대로)
        var b = chunkB(el[12], el[14]);
        addGeo(b, key, geo, _m, col, (key==='solid'||key==='flat') ? 0.12 : 0);
      }
      function frame(x, z, yaw){
        FR = new THREE.Matrix4().compose(new V3(x,0,z), new THREE.Quaternion().setFromAxisAngle(YAX, yaw||0), new V3(1,1,1));
      }
      function noFrame(){ FR = null; }
      function DS(col, x, z, rx, rz, y, rot){ S('decal', U.disc, col, x, y, z, rx, 1, rz, 0, rot||0, 0); }
      function RECT(col, cx, cz, w, d, y, rot){ S('decal', U.quad, col, cx, y, cz, w, 1, d, 0, rot||0, 0); }
      function QD(col, a, b, c, d){ var p0 = a, bb = chunkB((a[0]+c[0])/2, (a[2]+c[2])/2); addQuad(bb, 'decal', col, p0, b, c, d); }

      // ── 월드 함수 ──
      function sst(a,b,v){ var t = Math.max(0,Math.min(1,(v-a)/(b-a))); return t*t*(3-2*t); }
      function xs(z){ return 27.4 + 0.6*Math.sin(z*0.21) + 0.35*Math.sin(z*0.53+1) + 12*sst(38,52,z); }          // 해안선(물 시작)
      function xi(z){ return 21.8 + 0.8*Math.sin(z*0.17+2) + 0.4*Math.sin(z*0.43) + 12*sst(38,52,z); }           // 해변 안쪽 경계
      var LAKE = {x:-4, z:58, r:11};
      function RL(th){ return LAKE.r*(1 + 0.07*Math.sin(3*th+0.5) + 0.04*Math.sin(5*th+2)); }
      function lakeD(x,z){ var dx = x-LAKE.x, dz = z-LAKE.z; return Math.sqrt(dx*dx+dz*dz) - RL(Math.atan2(dz,dx)); }

      // 강 스플라인
      var rctrl = [[-4,48.8],[-1.8,45],[1.5,42],[6,38],[11,34.2],[16,30],[21.5,27.8],[29,26.3]];
      var rcurve = new THREE.CatmullRomCurve3(rctrl.map(function(a){ return new V3(a[0],0,a[1]); }), false, 'centripetal');
      var rpts = rcurve.getSpacedPoints(110);
      function riverD(x,z){ var m = 1e9; for(var i=0;i<rpts.length;i+=1){ var dx = x-rpts[i].x, dz = z-rpts[i].z, d = dx*dx+dz*dz; if(d<m) m = d; } return Math.sqrt(m); }
      function riverIdx(x,z){ var m = 1e9, bi = 0; for(var i=0;i<rpts.length;i++){ var dx = x-rpts[i].x, dz = z-rpts[i].z, d = dx*dx+dz*dz; if(d<m){ m = d; bi = i; } } return bi; }
      function riverTan(i){ var a = rpts[Math.max(0,i-1)], b = rpts[Math.min(rpts.length-1,i+1)], tx = b.x-a.x, tz = b.z-a.z, l = Math.sqrt(tx*tx+tz*tz)||1; return [tx/l, tz/l]; }

      // 언덕 목록(지면 높이 함수용)
      var hills = [];
      function addHill(x,z,rx,rz,h){ if(z>70 && x>-62 && x<62) return; hills.push({x:x,z:z,rx:rx,rz:rz,h:h}); }
      function gh(x,z){ var hh = 0; for(var i=0;i<hills.length;i++){ var H = hills[i], dx = (x-H.x)/H.rx, dz = (z-H.z)/H.rz, d = 1-dx*dx-dz*dz;
        if(d>0){ var v = H.h*(-0.15 + 1.15*Math.sqrt(d)); if(v>hh) hh = v; } } return hh; }

      // 먼 산(원뿔 메시): 메시와 같은 삼각형을 0.6m 격자에 구워 GH 에 반영 → 산 안으로 걸어 들어가 묻히지 않고, 완만한 곳은 오르고 가파른 곳(경사>1.25)은 COL.move 가 막는다
      var cones = [];
      function addCone(geo, px,py,pz, sx,sy,sz, ry){
        var p = geo.attributes.position, ix = geo.index, n = p.count, cs = Math.cos(ry), sn = Math.sin(ry), wx = new Array(n), wy = new Array(n), wz = new Array(n), i, x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
        for(i=0;i<n;i++){ var lx = p.getX(i)*sx, lz = p.getZ(i)*sz; wx[i] = px + lx*cs + lz*sn; wz[i] = pz - lx*sn + lz*cs; wy[i] = py + p.getY(i)*sy;
          if(wx[i]<x0) x0=wx[i]; if(wx[i]>x1) x1=wx[i]; if(wz[i]<z0) z0=wz[i]; if(wz[i]>z1) z1=wz[i]; }
        var CS = 0.6, nx = Math.ceil((x1-x0)/CS)+2, nz = Math.ceil((z1-z0)/CS)+2, H = new Float32Array(nx*nz), cnt = ix ? ix.count : n;
        for(var t=0;t<cnt;t+=3){ var a = ix?ix.getX(t):t, b = ix?ix.getX(t+1):t+1, c = ix?ix.getX(t+2):t+2;
          var ax=wx[a], az=wz[a], bx=wx[b], bz=wz[b], cx=wx[c], cz=wz[c], den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz); if(Math.abs(den)<1e-9) continue;
          var i0=Math.max(0,Math.floor((Math.min(ax,bx,cx)-x0)/CS)), i1=Math.min(nx-1,Math.ceil((Math.max(ax,bx,cx)-x0)/CS)), j0=Math.max(0,Math.floor((Math.min(az,bz,cz)-z0)/CS)), j1=Math.min(nz-1,Math.ceil((Math.max(az,bz,cz)-z0)/CS));
          for(var j=j0;j<=j1;j++){ var qz = z0+j*CS; for(var ii=i0;ii<=i1;ii++){ var qx = x0+ii*CS, w1=((bz-cz)*(qx-cx)+(cx-bx)*(qz-cz))/den, w2=((cz-az)*(qx-cx)+(ax-cx)*(qz-cz))/den, w3=1-w1-w2;
            if(w1<-1e-4||w2<-1e-4||w3<-1e-4) continue; var y = wy[a]*w1+wy[b]*w2+wy[c]*w3; if(y>H[j*nx+ii]) H[j*nx+ii] = y; } } }
        cones.push({x0:x0,x1:x1,z0:z0,z1:z1,nx:nx,nz:nz,CS:CS,H:H});
      }
      function coneH(x,z){ var best = 0; for(var k=0;k<cones.length;k++){ var C = cones[k]; if(x<C.x0||x>C.x1||z<C.z0||z>C.z1) continue;
          var fx = (x-C.x0)/C.CS, fz = (z-C.z0)/C.CS, i = Math.min(C.nx-2,Math.floor(fx)), j = Math.min(C.nz-2,Math.floor(fz)), u = fx-i, v = fz-j, q = j*C.nx+i, H = C.H;
          var h = (H[q]*(1-u)+H[q+1]*u)*(1-v)+(H[q+C.nx]*(1-u)+H[q+C.nx+1]*u)*v; if(h>best) best = h; } return best; }
      window.GH_BASE=function(x,z){ var h = gh(x,z), c = cones.length ? coneH(x,z) : 0; return Math.max(0, h>c?h:c); };   // 언덕 표면 높이(걸어서 오를 수 있음)
      // 길 네트워크 정의(스플라인)
      var PATHS = [];
      function mkPath(ctrl, w){
        var c = new THREE.CatmullRomCurve3(ctrl.map(function(a){ return new V3(a[0],0,a[1]); }), false, 'centripetal');
        var len = c.getLength(), n = Math.max(4, Math.ceil(len/0.7)), pts = c.getSpacedPoints(n);
        var p = {pts:pts, w:w||1.2, len:len}; PATHS.push(p); return p;
      }
      function pathD(x,z){ var m = 1e9; for(var k=0;k<PATHS.length;k++){ var pts = PATHS[k].pts, hw = PATHS[k].w*0.5;
        for(var i=0;i<pts.length;i+=2){ var dx = x-pts[i].x, dz = z-pts[i].z, d = dx*dx+dz*dz - hw*hw; if(d<m) m = d; } }
        m = Math.sqrt(Math.max(0,m)); var dc = Math.abs(x) - 0.85; return Math.min(m, Math.max(0, dc)); }

      // 구역 판정
      function inCore(x,z){ return Math.abs(x) <= 10.5 && z > -3.2 && z < 22.6; }
      function inPlaza(x,z){ return Math.abs(x) <= 10.6 && z >= 23.4 && z <= 40.6; }
      function inSea(x,z,m){ return x > xs(z) - (m||0); }
      function onBeach(x,z,m){ return x > xi(z) - (m||0); }
      function wet(x,z,m){ m = m||0; return lakeD(x,z) < m || riverD(x,z) < 1.5 + m || inSea(x,z,m); }
      var BLD = [[0,32,4.3],[-3.9,38.6,1.6],[-8.5,25.8,2.2],[-8.6,29.8,2.2],[-8.6,33.8,2.2],[-8.5,37.6,2.2],[8.3,25.6,2.4],[8.5,30,2.2],[4.4,35.6,1.8],[-12.8,27.4,1.8],[-13.2,33.2,1.8],[-12.4,39.4,1.8],[12.6,25.6,1.8],
        [24.6,3.6,2.2],[28,9,5],[21.2,5.8,2.4],[23,13,2.2],[22.6,18.2,2.6],[22.2,23.2,2.6],[22.8,-2.8,2.6],[29,7.2,1.8],[30.6,10.9,1.8],[34,14.5,1.8],
        [20.4,0.4,1.8],[12.8,-3.4,1.8],[16.6,-1.4,1.8],[13.2,2.8,1.8],[17.2,5.6,1.8],[13.4,8.8,1.8],[17.8,10.4,1.8],[12.8,14.6,1.8],[17.4,15.6,1.8],[14.2,20.2,1.8],[18.8,21,1.8],[16.4,25.6,1.8],
        [-17.5,9,3.2],[-24.5,7,4.2],[-28.4,5.4,1.4],[-28.4,8.4,1.4],[-30.2,14.8,2.6],[-31.6,3.2,1.6],[-15.2,18.2,2.6],[-19.8,16.6,1.6],[-23.8,18,2.6],[-12.8,22,1.8],[-20.6,2.4,1.5],[-26.6,13,1.3],[-28.6,18,1.3],[-26.2,22.4,1.3],
        [-13.6,28,1.8],[-17.6,30.6,1.8],[-21.6,27.6,1.8],[-26,30.8,1.8],[-30.4,26.6,1.8],[-14.2,36.6,1.8],[-20.6,36.2,1.8],[-26.6,37.2,1.8],
        [-26,47,3.2],[-18.6,47.8,3.2],[-22.4,58.6,3.2],[-30.4,57,2.8],[-28.6,69.4,2.6],[-20.6,70.4,3.4],[-31,41.8,2.2],[-33,51.6,2.2],[-17.8,54.4,1.8],[-27.4,52.8,1.8],[-26.6,63.6,1.8],[-18.8,63.6,1.8],[-32.6,63.8,1.8],
        [0,46.3,1.8],[17,52.4,2.8],[12.6,59,3],[27.6,52.4,2.8],[24,68,2.4],[29.6,64.4,1.8],[18.6,64.6,1.8],[31.2,71.4,1.7],[15.6,71.6,1.7],[12.4,66.2,2.2],[33,57.6,2.2],[22.4,45.6,2.6],
        [13.6,44.6,1.8],[28,46,1.8],[32.6,50.2,1.8],[10.8,50.6,1.8],[21.6,58.6,1.8],[28.4,59.4,1.8]];
      function inDoor(x,z,m){ m = m||0; for(var q=0;q<BLD.length;q++){ var b = BLD[q];
        if(Math.abs(x-b[0]) < 1.7+m && z > b[1]-b[2]-2.4-m && z < b[1]-b[2]*0.35+m) return true; } return false; }
      function bfree(x,z,m){ m = m||0; if(inDoor(x,z,m)) return false; for(var q=0;q<BLD.length;q++){ var b = BLD[q], dx = x-b[0], dz = z-b[1], rr_ = b[2]+m; if(dx*dx+dz*dz < rr_*rr_) return false; } return true; }
      function ok(x,z,m){ m = m||0; return bfree(x,z,m) && !wet(x,z,m+0.6) && !onBeach(x,z,m) && !inCore(x,z) && !inPlaza(x,z) && pathD(x,z) > 0.7+m*0.5 && x > -60 && x < 60 && z < 71; }

      // ═════════════ 데이터: 언덕 ═════════════
      var i, j;
      // 북쪽 숲 속 완만한 언덕(건물 영역 z<72 은 피함)
      addHill(-26, 77, 8, 4.5, 1.9); addHill(22, 79, 6, 4, 1.8); addHill(-9, 80.5, 5, 3, 1.5); addHill(10, 80, 5, 3, 1.4);
      // 북쪽 뒤 배경 언덕(큼)
      for(i=-64;i<=60;i+=13){ var hx = i + rr(-3,3); if(Math.abs(hx) < 6) hx += 9; addHill(hx, 87 + rr(0,7), rr(10,16), rr(8,12), rr(4,8.5)); }
      // 서쪽 바깥 언덕
      var wz = [-6, 8, 22, 36, 50, 64, 78];
      for(i=0;i<wz.length;i++) addHill(-51.5 + rr(-2,2), wz[i], rr(8,11), rr(9,12), rr(3,5.5));
      // 서쪽/남쪽 먼 언덕
      addHill(-58, 30, 14, 16, 8); addHill(-60, 66, 14, 14, 9); addHill(-30, -21, 12, 7, 2.6); addHill(6, -20, 14, 7, 3); addHill(32, -17, 12, 7, 3.2);

      // ═════════════ 지면 패치(잔디 3색) ═════════════
      var greens = [0x92c07e, 0x86b974, 0xa6d08f, 0x9ec98a];
      for(i=0;i<130;i++){
        var gx = rr(-52, 28), gz = rr(-14, 84);
        if(lakeD(gx,gz) < 2 || inSea(gx,gz,3) || inCore(gx,gz) || riverD(gx,gz) < 3) continue;
        DS(J(pick(greens), 0.03), gx, gz, rr(2.5,7), rr(2,5.5), 0.004 + R()*0.004, rr(0,PI));
      }
      // 눈/서리 패치 (북쪽·언덕·숲 근처 위주)
      for(i=0;i<46;i++){
        var sx0 = rr(-48, 26), sz0 = rr(50, 90);
        if(i < 12){ sx0 = rr(-34, 24); sz0 = rr(-10, 70); }
        if(lakeD(sx0,sz0) < 1 || inSea(sx0,sz0,2) || inCore(sx0,sz0) || inPlaza(sx0,sz0) || pathD(sx0,sz0) < 1 || riverD(sx0,sz0) < 2.5) continue;
        var sr = rr(0.7, 2.2);
        DS(J(0xeaf1f6, 0.02), sx0, sz0, sr, sr*rr(0.6,0.95), 0.009 + R()*0.003, rr(0,PI));
        if(R() < 0.5) DS(J(0xdbe8f0, 0.02), sx0 + rr(-0.4,0.4), sz0 + rr(-0.4,0.4), sr*1.5, sr*1.1, 0.0075, rr(0,PI));
      }

      // ═════════════ 모델 함수 ═════════════
      function trunk(x,z,y0,h,r,col){ if(!FR) (window.TREE_SPOTS=window.TREE_SPOTS||[]).push([x,z]); cCirc(x,z,Math.min(0.3,Math.max(0.18,r*2.6))); BT.x=x; BT.z=z; BT.y=y0+h*.8; BT.r=r; S('solid', U.cyl6, col||J(0x8a6a44,0.05), x, y0+h/2, z, r, h, r); }
      /* 계절: 겨울엔 잎 지는 나무가 가지만 남고, 봄에만 벚꽃·가을에만 단풍이 든다(난수 순서는 그대로라 배치는 늘 같다) */
      var _mo=new Date().getMonth()+1, SZN=_mo>=3&&_mo<=5?'spring':_mo>=6&&_mo<=8?'summer':_mo>=9&&_mo<=11?'autumn':'winter', BT={x:0,z:0,y:0,r:.1}, BARE=0, _tw=new THREE.Color(0x7a6250);
      function twig(ax,ay,az,bx,by,bz,w){ var dx=bx-ax, dy=by-ay, dz=bz-az, L=Math.hypot(dx,dy,dz); if(L<.05) return; S('solid', U.cyl6, _tw, (ax+bx)/2, (ay+by)/2, (az+bz)/2, w, L, w, Math.acos(Math.max(-1,Math.min(1,dy/L))), Math.atan2(dx,dz), 0); }
      function blob(x,y,z,rx,ry,rz,col){ var a=rr(0,0.3), b=rr(0,PI); if(BARE){ var mx=(BT.x+x)/2+Math.cos(b)*rx*.25, mz=(BT.z+z)/2+Math.sin(b)*rz*.25, my=(BT.y+y)/2+ry*.2; twig(BT.x,BT.y,BT.z,mx,my,mz,BT.r*.42); for(var k=0;k<4;k++){ var q=b+k*1.7, u=.75+.25*Math.sin(q*3); twig(mx,my,mz,x+Math.cos(q)*rx*u,y+ry*(.15+.28*k),z+Math.sin(q)*rz*u,BT.r*.17); } return; } S('solid', U.sph, col, x, y, z, rx, ry, rz, a, b, 0); }

      function treeFir(x,z,s,snowy,y0){
        y0 = y0||0; var sw=SZN==='winter'; var c = snowy ? (sw?0xa9cdb0:0x86b48e) : pick([0x74a67f, 0x6f9f78, 0x7fae86]);
        trunk(x,z,y0,0.45*s,0.07*s);
        for(var l=0;l<3;l++){
          var r = (0.58-0.14*l)*s, h = 0.75*s, by = y0 + (0.28+0.4*l)*s;
          S('solid', U.cone, J(c,0.05), x, by+h/2, z, r, h, r, 0, rr(0,PI), 0);
          if(snowy) S('solid', U.cone, J(sw?0xeaf1f6:0x95c09c,0.02), x, by+h*0.68, z, r*0.62, h*0.55, r*0.62);
        }
        if(snowy) DS(J(sw?0xeaf1f6:0x86b974,0.02), x, z, 0.65*s, 0.55*s, y0+0.007, rr(0,PI));
      }
      function treePine(x,z,s,y0){
        y0 = y0||0; var c = pick([0x5f8f72, 0x6a9a78]);
        trunk(x,z,y0,0.8*s,0.06*s);
        for(var l=0;l<5;l++){
          var r = (0.42-0.065*l)*s, h = 0.62*s, by = y0 + (0.45+0.38*l)*s;
          S('solid', U.cone, J(c,0.05), x, by+h/2, z, r, h, r, 0, rr(0,PI), 0);
        }
        if(R()<0.5) S('solid', U.cone, J(SZN==='winter'?0xeaf1f6:0x74a47e,0.02), x, y0+2.35*s, z, 0.14*s, 0.3*s, 0.14*s);
      }
      function treeRound(x,z,s,col,y0,trunkCol){
        y0 = y0||0; trunk(x,z,y0,0.62*s,0.09*s, trunkCol); BARE=SZN==='winter';
        blob(x, y0+0.95*s, z, 0.55*s, 0.44*s, 0.55*s, J(col,0.05));
        blob(x+0.22*s, y0+1.18*s, z+0.08*s, 0.38*s, 0.34*s, 0.38*s, J(col,0.07));
        blob(x-0.2*s, y0+1.12*s, z-0.1*s, 0.36*s, 0.32*s, 0.36*s, J(col,0.07));
        blob(x, y0+1.4*s, z, 0.3*s, 0.26*s, 0.3*s, J(col,0.05)); BARE=0;
      }
      function treeCherry(x,z,s,y0){
        y0 = y0||0; var pc = pick([0xf0b6c8, 0xe79ab0, 0xf4c6d2]);
        trunk(x,z,y0,0.6*s,0.085*s, J(0x8f6a58,0.04)); BARE=SZN==='winter'; var P1=0xf4c6d2, P2=0xe79ab0, P3=0xf3c9d6; if(SZN!=='spring'){ var au=SZN==='autumn'; pc=au?0xc8603e:0x74a662; P1=au?0xdc8048:0x8bbf76; P2=au?0xb84e3a:0x679a58; P3=au?0xd07a48:0x86b974; }
        blob(x, y0+0.98*s, z, 0.62*s, 0.46*s, 0.6*s, J(pc,0.05));
        blob(x+0.3*s, y0+1.12*s, z+0.1*s, 0.4*s, 0.34*s, 0.4*s, J(P1,0.05));
        blob(x-0.28*s, y0+1.08*s, z-0.12*s, 0.4*s, 0.34*s, 0.4*s, J(P2,0.05));
        blob(x, y0+1.38*s, z, 0.34*s, 0.26*s, 0.34*s, J(P1,0.04)); BARE=0; var gz=SZN==='winter'||SZN==='summer'?.02:1;
        DS(J(P3,0.03), x, z, 0.85*s*gz, 0.75*s*gz, y0+0.008, rr(0,PI));
      }
      function treeAutumn(x,z,s,y0){
        var c = pick([0xe8a05a, 0xe8c06a, 0xd98b6a, 0xe3b04e]); if(SZN==='spring') c=0x9ccc7a; else if(SZN==='summer') c=0x7fae6e; var gz=SZN==='autumn'?1:.02;
        treeRound(x,z,s,c,y0);
        DS(J(c,0.05), x, z, 0.8*s*gz, 0.7*s*gz, (y0||0)+0.008, rr(0,PI));
      }
      function treeBirch(x,z,s,y0){
        y0 = y0||0; trunk(x,z,y0,1.0*s,0.055*s, J(0xeee8dc,0.02)); BARE=SZN==='winter';
        for(var k=0;k<3;k++) S('solid', U.box, J(0x6a5a4a,0.05), x, y0+(0.25+0.25*k)*s, z+0.055*s, 0.05*s, 0.03*s, 0.015*s);
        var c = pick([0xa8d08a, 0xb6d494, 0xcbd88a]);
        blob(x, y0+1.2*s, z, 0.4*s, 0.46*s, 0.4*s, J(c,0.05));
        blob(x+0.16*s, y0+1.5*s, z, 0.28*s, 0.32*s, 0.28*s, J(c,0.07));
        blob(x-0.14*s, y0+0.95*s, z+0.05*s, 0.26*s, 0.24*s, 0.26*s, J(c,0.07)); BARE=0;
      }
      function treeApple(x,z,s,y0){
        y0 = y0||0; treeRound(x,z,s,0x8bbf86,y0);
        for(var k=0;k<6;k++){ var a = rr(0,PI*2), rd = rr(0.2,0.5)*s;
          S('solid', U.oct, J(pick([0xd98b7a,0xe27a6a,0xe8a05a]),0.04), x+Math.cos(a)*rd, y0+(0.95+rr(0,0.35))*s, z+Math.sin(a)*rd, SZN==='autumn'?0.045*s:.001, 0.045*s, 0.045*s); }
      }
      function palm(x,z,s,dir,lean){
        cCirc(x,z,0.16);
        var n = 9, tx = x, tz = z, ty = 0;
        for(var k=0;k<n;k++){ var t = k/(n-1);
          var px = x + Math.cos(dir)*lean*t*t, pz = z + Math.sin(dir)*lean*t*t, py = 0.15 + t*1.65*s;
          S('solid', U.sph, J(k%2?0x8f6f48:0x9a7a50,0.04), px, py, pz, (0.07-0.01*t)*s, 0.2*s, (0.07-0.01*t)*s);
          tx = px; tz = pz; ty = py + 0.1; }
        for(var f=0;f<8;f++){ var ang = f/8*PI*2 + rr(-0.2,0.2), th = rr(1.05,1.4), len = rr(0.7,0.95)*s;
          var ax = Math.sin(th)*Math.sin(ang), ay = Math.cos(th), az = Math.sin(th)*Math.cos(ang);
          S('solid', U.cone, J(pick([0x6fa874,0x78b07a,0x84b884]),0.05), tx+ax*len/2, ty+ay*len/2, tz+az*len/2, 0.12*s, len, 0.03*s, th, ang, 0); }
        S('solid', U.sph, J(0x6a4a30,0.05), tx+0.06, ty-0.05, tz, 0.06*s, 0.06*s, 0.06*s);
        S('solid', U.sph, J(0x6a4a30,0.05), tx-0.05, ty-0.08, tz+0.05, 0.055*s, 0.055*s, 0.055*s);
      }
      function bushAt(x,z,s,col){
        var offs = [[0,0.2,0,0.22],[0.19,0.16,0.05,0.18],[-0.17,0.17,-0.04,0.19],[0.06,0.28,0.14,0.16],[-0.07,0.23,-0.13,0.15]];
        for(var k=0;k<offs.length;k++){ var o = offs[k]; blob(x+o[0]*s, o[1]*s, z+o[2]*s, o[3]*s, o[3]*s*0.9, o[3]*s, J(col,0.06)); }
      }
      function berryBush(x,z,s){ bushAt(x,z,s,0x7fae86); for(var k=0;k<5;k++) S('solid', U.oct, J(0xd98b7a,0.05), x+rr(-0.2,0.2)*s, rr(0.15,0.35)*s, z+rr(-0.2,0.2)*s, 0.035*s, 0.035*s, 0.035*s); }
      function rockAt(x,z,s,y0){
        cCirc(x,z,Math.max(0.2,0.34*s));
        y0 = y0||0; var c1 = pick([0x9aa0a8, 0x8a7f70, 0xa3a8ac]);
        S('flat', U.sph, J(c1,0.05), x, y0+0.13*s, z, rr(0.3,0.42)*s, rr(0.2,0.28)*s, rr(0.28,0.4)*s, rr(0,0.4), rr(0,PI), rr(0,0.4));
        if(R()<0.8) S('flat', U.sph, J(pick([0x8a7f70, 0x9aa0a8]),0.05), x+rr(0.25,0.4)*s, y0+0.07*s, z+rr(-0.2,0.2)*s, rr(0.14,0.2)*s, rr(0.1,0.14)*s, rr(0.13,0.18)*s, 0, rr(0,PI), 0);
      }
      function boulders(x,z,s,n,y0){ for(var k=0;k<n;k++) rockAt(x+rr(-1,1)*s, z+rr(-1,1)*s, s*rr(0.8,1.6), y0); }
      function mushroom(x,z,s){
        cCirc(x,z,0.1*s);
        var cc = pick([0xd98b7a, 0xd9b48a, 0xe79ab0]);
        S('solid', U.cyl6, J(0xf3e7d6,0.03), x, 0.05*s, z, 0.035*s, 0.1*s, 0.035*s);
        S('solid', U.sph, J(cc,0.04), x, 0.11*s, z, 0.09*s, 0.06*s, 0.09*s);
        S('solid', U.oct, J(0xf3e7d6,0.02), x+0.03*s, 0.16*s, z, 0.018*s, 0.012*s, 0.018*s);
      }
      function log(x,z,len,yaw){
        var dx = Math.sin(yaw), dz = Math.cos(yaw);
        cSeg(x-dx*len/2, z-dz*len/2, x+dx*len/2, z+dz*len/2, 0.13);
        S('solid', U.cyl6, J(0x8a6a44,0.05), x, 0.13, z, 0.13, len, 0.13, PI/2, yaw, 0);
        S('solid', U.cyl6, J(0xc9a574,0.03), x+dx*len/2, 0.13, z+dz*len/2, 0.115, 0.02, 0.115, PI/2, yaw, 0);
        S('solid', U.cyl6, J(0xc9a574,0.03), x-dx*len/2, 0.13, z-dz*len/2, 0.115, 0.02, 0.115, PI/2, yaw, 0);
      }
      function stump(x,z,s){
        cCirc(x,z,0.17*s);
        S('solid', U.cyl6, J(0x8a6a44,0.05), x, 0.09*s, z, 0.15*s, 0.18*s, 0.15*s);
        S('solid', U.cyl6, J(0xc9a574,0.03), x, 0.185*s, z, 0.14*s, 0.02*s, 0.14*s);
      }
      function reeds(x,z,s){
        var n = 4 + ((R()*4)|0);
        for(var k=0;k<n;k++){ var h = rr(0.45,0.85)*s, ox = rr(-0.12,0.12), oz = rr(-0.12,0.12), tl = rr(-0.18,0.18), tz = rr(-0.18,0.18);
          S('solid', U.cone4, J(pick([0x8aa86a,0xa8b878,0x7fa070]),0.05), x+ox, h/2, z+oz, 0.03, h, 0.03, tl, 0, tz);
          if(k%3===0) S('solid', U.cyl6, J(0x8a6a44,0.05), x+ox+tz*-h*0.45, h*0.92, z+oz+tl*h*0.45, 0.02, 0.13, 0.02, tl, 0, tz); }
      }
      function lily(x,z,y,s){
        DS(J(0x8bbf86,0.06), x, z, 0.28*s, 0.28*s, y, rr(0,PI));
        if(R()<0.3) S('solid', U.oct, J(pick([0xe79ab0,0xf3e7d6]),0.03), x, y+0.04, z, 0.07, 0.05, 0.07);
      }
      function shell(x,z){
        var t = R();
        if(t < 0.55) S('solid', U.cone5, J(pick([0xf2c9c2,0xf5e1c8,0xe8c6d0]),0.03), x, 0.025, z, 0.05, 0.05, 0.05, 1.45, rr(0,PI), 0);
        else if(t < 0.9) S('solid', U.sph, J(pick([0xf5e1c8,0xe9d7c4]),0.03), x, 0.02, z, 0.045, 0.025, 0.04, 0, rr(0,PI), 0);
        else S('solid', U.oct, J(0xe8a07a,0.04), x, 0.02, z, 0.08, 0.014, 0.08, 0, rr(0,PI), 0);
      }
      function umbrella(x,z,pal,tilt){
        var c1 = pal[0], c2 = pal[1];
        cCirc(x,z,0.1);
        S('solid', U.cyl6, J(0xf3e7d6,0.02), x, 0.55, z, 0.016, 1.1, 0.016, tilt*0.5, 0, 0);
        S('solid', U.cone, function(lx,ly,lz){ var a = Math.atan2(lx,lz); var idx = Math.floor((a+PI)/(PI/4)); return _c2.setHex(idx%2?c1:c2); }, x, 1.15, z, 0.78, 0.34, 0.78, tilt*0.5, 0, 0);
        S('solid', U.sph, J(0xf3e7d6,0.02), x, 1.33, z, 0.04, 0.04, 0.04);
      }
      function towel(x,z,yaw,c1,c2){
        S('decal', U.quad, J(c1,0.02), x, 0.03, z, 0.5, 1, 0.95, 0, yaw, 0);
        S('decal', U.quad, J(c2,0.02), x, 0.034, z, 0.14, 1, 0.96, 0, yaw, 0);
      }
      function lampPost(x,z,s){
        s = s||1; cCirc(x,z,0.13);
        S('solid', U.cyl6, J(0x7a6e60,0.03), x, 0.55*s, z, 0.035, 1.1*s, 0.035);
        S('solid', U.cyl6, J(0x7a6e60,0.03), x, 0.02, z, 0.08, 0.04, 0.08);
        S('glow', U.sph, J(0xffe0a8,0.0), x, 1.15*s, z, 0.1, 0.12, 0.1);
        S('solid', U.cone, J(0x7a6e60,0.03), x, 1.3*s, z, 0.14, 0.12, 0.14);
      }
      function stoneLantern(x,z,s){
        s = s||1; cCirc(x,z,0.2*s);
        S('solid', U.box, J(0xa3a8ac,0.03), x, 0.04*s, z, 0.3*s, 0.08*s, 0.3*s);
        S('solid', U.cyl6, J(0x9aa0a8,0.03), x, 0.28*s, z, 0.07*s, 0.4*s, 0.07*s);
        S('solid', U.box, J(0xb0b6bc,0.03), x, 0.55*s, z, 0.2*s, 0.18*s, 0.2*s);
        S('glow', U.sph, J(0xffe0a8,0.0), x, 0.55*s, z, 0.1*s, 0.1*s, 0.1*s);
        S('solid', U.cone4, J(0x9aa0a8,0.03), x, 0.73*s, z, 0.2*s, 0.16*s, 0.2*s, 0, PI/4, 0);
        S('solid', U.sph, J(0xb0b6bc,0.03), x, 0.83*s, z, 0.04*s, 0.04*s, 0.04*s);
      }
      function benchAt(x,z,yaw){
        (window.BENCH=window.BENCH||[]).push({x:x,z:z,h:yaw||0,y:.295,w:.45});   /* sit.js */
        cSeg(x-0.4*Math.cos(yaw), z+0.4*Math.sin(yaw), x+0.4*Math.cos(yaw), z-0.4*Math.sin(yaw), 0.18);
        frame(x,z,yaw);
        S('solid', U.box, J(0xb7905c,0.04), 0, 0.26, 0, 0.9, 0.07, 0.34);
        S('solid', U.box, J(0xb7905c,0.04), 0, 0.42, -0.14, 0.9, 0.28, 0.06);
        var lx = [[-0.38,-0.12],[0.38,-0.12],[-0.38,0.12],[0.38,0.12]];
        for(var k=0;k<4;k++) S('solid', U.cyl6, J(0x9c7a4e,0.04), lx[k][0], 0.13, lx[k][1], 0.045, 0.26, 0.045);
        noFrame();
      }
      function signpost(x,z,yaw){
        cCirc(x,z,0.1);
        frame(x,z,yaw);
        S('solid', U.cyl6, J(0x9c7a4e,0.04), 0, 0.5, 0, 0.045, 1.0, 0.045);
        S('solid', U.box, J(0xd8b98a,0.04), 0.1, 0.85, 0.05, 0.5, 0.15, 0.03, 0, 0, 0.04);
        S('solid', U.box, J(0xe8c06a,0.04), -0.08, 0.62, 0.05, 0.46, 0.14, 0.03, 0, 0, -0.04);
        S('solid', U.sph, J(0x9c7a4e,0.04), 0, 1.02, 0, 0.06, 0.06, 0.06);
        noFrame();
      }
      function mailbox(x,z,yaw){
        cCirc(x,z,0.13);
        frame(x,z,yaw);
        S('solid', U.cyl6, J(0x9c7a4e,0.04), 0, 0.3, 0, 0.035, 0.6, 0.035);
        S('solid', U.box, J(0x7a9ccf,0.04), 0, 0.66, 0, 0.2, 0.17, 0.3);
        S('solid', U.sph, J(0x7a9ccf,0.04), 0, 0.745, 0, 0.1, 0.05, 0.15);
        S('solid', U.box, J(0xd98b7a,0.04), 0.12, 0.72, 0.05, 0.02, 0.1, 0.05);
        noFrame();
      }
      function flower(x,z,col,h,y0){
        y0 = y0||0; h = h||0.22;
        S('solid', U.cone4, J(0x86b974,0.05), x, y0+h/2, z, 0.014, h, 0.014);
        S('solid', U.oct, J(col,0.05), x, y0+h, z, 0.065, 0.05, 0.065, 0, rr(0,PI), 0);
      }
      var FPAL = [0xe79ab0, 0xf0d86a, 0xf3e7d6, 0xb9a4e0, 0x9ec1e8, 0xf2b48a, 0xf4c6d2];
      function tuft(x,z,y0){
        y0 = y0||0; var c = pick([0x86b974, 0x7fae6e, 0x93c47e]);
        for(var k=0;k<3;k++){ var h = rr(0.14,0.28);
          S('solid', U.cone4, J(c,0.06), x+rr(-0.06,0.06), y0+h/2, z+rr(-0.06,0.06), 0.045, h, 0.045, rr(-0.2,0.2), 0, rr(-0.2,0.2)); }
      }
      function planter(x,z,yaw){
        cSeg(x-0.3*Math.cos(yaw), z+0.3*Math.sin(yaw), x+0.3*Math.cos(yaw), z-0.3*Math.sin(yaw), 0.18);
        frame(x,z,yaw);
        S('solid', U.box, J(0xb7905c,0.04), 0, 0.12, 0, 0.55, 0.24, 0.24);
        S('solid', U.box, J(0x7a5a3a,0.04), 0, 0.245, 0, 0.5, 0.02, 0.2);
        for(var k=0;k<5;k++) flower(-0.2+k*0.1, rr(-0.05,0.05), pick(FPAL), 0.16, 0.24);
        noFrame();
      }
      function hay(x,z,s,yaw){
        cCirc(x,z,0.38*s);
        S('solid', U.cyl, J(0xe3c57a,0.04), x, 0.3*s, z, 0.32*s, 0.55*s, 0.32*s, PI/2, yaw, 0);
        var dx = Math.sin(yaw)*0.27*s, dz = Math.cos(yaw)*0.27*s;
        S('solid', U.cyl, J(0xf0dc9a,0.03), x+dx, 0.3*s, z+dz, 0.27*s, 0.02, 0.27*s, PI/2, yaw, 0);
        S('solid', U.cyl, J(0xf0dc9a,0.03), x-dx, 0.3*s, z-dz, 0.27*s, 0.02, 0.27*s, PI/2, yaw, 0);
      }
      function scarecrow(x,z){
        cCirc(x,z,0.18);
        S('solid', U.cyl6, J(0x9c7a4e,0.03), x, 0.55, z, 0.04, 1.1, 0.04);
        S('solid', U.box, J(0x9c7a4e,0.03), x, 0.8, z, 0.8, 0.05, 0.05);
        S('solid', U.box, J(0xd98b7a,0.04), x, 0.7, z, 0.34, 0.34, 0.16);
        S('solid', U.sph, J(0xe8d48a,0.04), x, 1.05, z, 0.14, 0.14, 0.14);
        S('solid', U.cone, J(0x8a6a44,0.04), x, 1.24, z, 0.2, 0.18, 0.2);
        S('solid', U.cyl6, J(0x8a6a44,0.04), x, 1.15, z, 0.24, 0.03, 0.24);
        S('solid', U.cone4, J(0xe8c06a,0.04), x+0.42, 0.78, z, 0.05, 0.14, 0.05, 0, 0, -1.4);
        S('solid', U.cone4, J(0xe8c06a,0.04), x-0.42, 0.78, z, 0.05, 0.14, 0.05, 0, 0, 1.4);
      }
      function fenceLine(x0,z0,x1,z1,step){
        var dx = x1-x0, dz = z1-z0, L = Math.sqrt(dx*dx+dz*dz), n = Math.max(1, Math.round(L/(step||0.9))), yaw = Math.atan2(dx,dz), sl = L/n;
        for(var k0=0;k0<n;k0++){ var mx = x0+dx*(k0+0.5)/n, mz = z0+dz*(k0+0.5)/n;
          if(!inDoor(mx,mz,0.4)) cSeg(x0+dx*k0/n, z0+dz*k0/n, x0+dx*(k0+1)/n, z0+dz*(k0+1)/n, 0.08); }
        for(var k=0;k<=n;k++){ var px = x0+dx*k/n, pz = z0+dz*k/n;
          S('solid', U.cyl6, J(0x9c7a4e,0.04), px, 0.25, pz, 0.04, 0.5, 0.04); }
        for(var k2=0;k2<n;k2++){ var cx = x0+dx*(k2+0.5)/n, cz = z0+dz*(k2+0.5)/n;
          S('solid', U.box, J(0xb7905c,0.04), cx, 0.2, cz, 0.04, 0.05, sl, 0, yaw, 0);
          S('solid', U.box, J(0xb7905c,0.04), cx, 0.38, cz, 0.04, 0.05, sl, 0, yaw, 0); }
      }
      function fenceRect(x0,z0,x1,z1,gapSide){
        fenceLine(x0,z0,x1,z0); fenceLine(x1,z0,x1,z1); fenceLine(x1,z1,x0,z1); fenceLine(x0,z1,x0,z0);
      }
      function bridge(x,z,yaw,len,w){
        if(COLL){
          var sy = Math.sin(yaw), cy2 = Math.cos(yaw);
          if(Math.abs(sy) < 0.02) COLL.bridge(x, z, w*0.47, len/2);
          else if(Math.abs(cy2) < 0.02) COLL.bridge(x, z, len/2, w*0.47);
          else for(var bt=-len/2; bt<=len/2+0.01; bt+=0.4) COLL.bridge(x+sy*bt, z+cy2*bt, w*0.4, w*0.4);
        }
        frame(x,z,yaw);
        var n = Math.round(len/0.34), pl = len/n;
        for(var k=0;k<n;k++) S('solid', U.box, J(k%2?0xb7905c:0xa98550,0.05), 0, 0.085, -len/2+(k+0.5)*pl, w, 0.05, pl*0.92);
        S('solid', U.box, J(0x8a6a44,0.03), -w*0.38, 0.045, 0, 0.09, 0.07, len);
        S('solid', U.box, J(0x8a6a44,0.03), w*0.38, 0.045, 0, 0.09, 0.07, len);
        var np = Math.max(2, Math.round(len/1.4));
        for(var side=-1; side<=1; side+=2){
          for(var k2=0;k2<=np;k2++){ var lz = -len/2 + len*k2/np;
            S('solid', U.cyl6, J(0x9c7a4e,0.04), side*w/2, 0.33, lz, 0.045, 0.46, 0.045);
            if(k2===0 || k2===np){ S('solid', U.sph, J(0xb7905c,0.03), side*w/2, 0.58, lz, 0.065, 0.065, 0.065);
              S('glow', U.sph, J(0xffe0a8,0.0), side*w/2, 0.7, lz, 0.07, 0.08, 0.07); } }
          S('solid', U.box, J(0xb7905c,0.04), side*w/2, 0.5, 0, 0.04, 0.05, len);
          S('solid', U.box, J(0xb7905c,0.04), side*w/2, 0.3, 0, 0.035, 0.04, len);
        }
        for(var k3=0;k3*2.0 <= len; k3++){ var pz2 = -len/2 + k3*2.0 + 0.3;
          S('solid', U.cyl6, J(0x7a5a3a,0.04), -w*0.38, -0.12, pz2, 0.07, 0.5, 0.07);
          S('solid', U.cyl6, J(0x7a5a3a,0.04), w*0.38, -0.12, pz2, 0.07, 0.5, 0.07); }
        noFrame();
      }

      // ═════════════ 격자 지오 헬퍼(전역 리본/물) ═════════════
      function gridGeo(grids, useCol){
        var pos = [], col = [], nor = [], idx = [], base = 0;
        for(var g=0; g<grids.length; g++){
          var grid = grids[g], RN = grid.length, CN = grid[0].length, flip = null;
          for(var r=0;r<RN;r++) for(var c=0;c<CN;c++){ var v = grid[r][c]; pos.push(v[0],v[1],v[2]); nor.push(0,1,0); col.push(v[3]==null?1:v[3], v[4]==null?1:v[4], v[5]==null?1:v[5]); }
          for(var r2=0;r2<RN-1;r2++) for(var c2=0;c2<CN-1;c2++){
            var a = base + r2*CN + c2, b = a+1, d = a+CN, e = d+1;
            if(flip===null){ var pa = grid[r2][c2], pb = grid[r2][c2+1], pd = grid[r2+1][c2];
              var cy = (pd[2]-pa[2])*(pb[0]-pa[0]) - (pd[0]-pa[0])*(pb[2]-pa[2]); if(Math.abs(cy) > 1e-7) flip = cy < 0; }
            if(flip) idx.push(a,b,d, b,e,d); else idx.push(a,d,b, b,d,e);
          }
          base += RN*CN;
        }
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor,3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(col,3));
        geo.setIndex(idx);
        return geo;
      }
      function hexRGB(h){ _c.setHex(h); return [_c.r,_c.g,_c.b]; }
      function gmesh(geo, mat, ro){ var m = new THREE.Mesh(geo, mat); m.frustumCulled = false; if(ro) m.renderOrder = ro; group.add(m); return m; }
      // 점열 리본: widthFn(i)
      function ribbonGrid(pts, wf, y, hex){
        var grid = [], rgb = hexRGB(hex);
        for(var k=0;k<pts.length;k++){
          var a = pts[Math.max(0,k-1)], b = pts[Math.min(pts.length-1,k+1)], tx = b.x-a.x, tz = b.z-a.z, l = Math.sqrt(tx*tx+tz*tz)||1; tx/=l; tz/=l;
          var w = wf(k)/2, nx = -tz, nz = tx;
          grid.push([[pts[k].x+nx*w, y, pts[k].z+nz*w, rgb[0],rgb[1],rgb[2]], [pts[k].x-nx*w, y, pts[k].z-nz*w, rgb[0],rgb[1],rgb[2]]]);
        }
        return grid;
      }

      // ═════════════ 바다 + 해변 ═════════════
      var seaGrid = [], zS = -40, zE = 84 /* 그 북쪽은 호수공원 땅: 물판이 땅 틈으로 비쳐 가짜 물띠가 됐다 */, offs = [-0.4, 1.5, 4, 10, 30, 160];
      var scol = [0xa8dce0, 0x93cddc, 0x84c1d6, 0x78b4cf, 0x6fa9c6, 0x6a9fc0];
      for(var zz = zS; zz <= zE; zz += 2){
        var row = [];
        for(j=0;j<offs.length;j++){ var rg = hexRGB(scol[j]); row.push([xs(zz)+offs[j], 0.046, zz, rg[0],rg[1],rg[2]]); }
        seaGrid.push(row);
      }
      var mSea = G3.mat(0xffffff, {roughness:0.35}); mSea.vertexColors = true;
      var seaMesh = gmesh(gridGeo([seaGrid]), mSea, 0);
      var shGrid = [];
      for(zz = zS; zz <= zE; zz += 2){ var rr2 = hexRGB(0xc4eceb), rr3 = hexRGB(0xaee2e4); shGrid.push([[xs(zz)-0.6,0.056,zz,rr2[0],rr2[1],rr2[2]],[xs(zz)+3.4,0.056,zz,rr3[0],rr3[1],rr3[2]]]); }
      var mShallow = G3.mat(0xffffff, {roughness:0.3, transparent:true, opacity:0.5}); mShallow.vertexColors = true; mShallow.depthWrite = false;
      gmesh(gridGeo([shGrid]), mShallow, 2);
      // 모래 해변
      var sandG = [], fringe = [], wetG = [];
      for(zz = -16; zz <= 110; zz += 1.2){
        var a0 = hexRGB(0xe6d2a8), a1 = hexRGB(0xe0cb9f), w0 = hexRGB(0xd2bc90), f0 = hexRGB(0xcfd9a4), f1 = hexRGB(0xe3d6aa);
        sandG.push([[xi(zz),0.016,zz,a0[0],a0[1],a0[2]],[xs(zz)+0.6,0.016,zz,a1[0],a1[1],a1[2]]]);
        fringe.push([[xi(zz)-0.9,0.0145,zz,f0[0],f0[1],f0[2]],[xi(zz)+0.3,0.0145,zz,f1[0],f1[1],f1[2]]]);
        wetG.push([[xs(zz)-1.4,0.0185,zz,a1[0],a1[1],a1[2]],[xs(zz)+0.6,0.0185,zz,w0[0],w0[1],w0[2]]]);
      }
      gmesh(gridGeo([fringe]), MAT.decal);
      gmesh(gridGeo([sandG]), MAT.decal);
      gmesh(gridGeo([wetG]), MAT.decal);
      // 거품선
      var foamG = [], mFoam = G3.mat(0xf4f8fb, {roughness:0.6, transparent:true, opacity:0.6}); mFoam.depthWrite = false;
      var foamGrid = [];
      for(zz = -30; zz <= 83; zz += 1.5){ foamGrid.push([[xs(zz)-0.3,0.07,zz,1,1,1],[xs(zz)+0.2+0.15*Math.sin(zz*1.3),0.07,zz,1,1,1]]); }
      mFoam.vertexColors = true;
      anim.foam = gmesh(gridGeo([foamGrid]), mFoam, 3); anim.foamMat = mFoam;
      // 파도 대시(안쪽으로 밀려오는 물결)
      anim.waves = [];
      for(i=0;i<4;i++){
        var strips = [], zc = -30 + R()*6;
        while(zc < 120){
          var dl = rr(4,9), g2 = [];
          for(var q=0;q<=Math.ceil(dl);q++){ var zq = zc + dl*q/Math.ceil(dl), wd = 0.1 + 0.14*Math.sin(PI*q/Math.ceil(dl)); g2.push([[xs(zq)-wd,0.066,zq,1,1,1],[xs(zq)+wd,0.066,zq,1,1,1]]); }
          strips.push(g2); zc += dl + rr(3,9);
        }
        var wm = G3.mat(0xffffff, {roughness:0.6, transparent:true, opacity:0.4}); wm.vertexColors = true; wm.depthWrite = false;
        anim.waves.push({mesh:gmesh(gridGeo(strips), wm, 3), mat:wm, ph:i/4});
      }
      // 해변 소품
      for(zz = -5; zz < 82; zz += rr(9,14)){
        var px0 = xi(zz) + rr(0.5,1.6);
        if(!bfree(px0, zz, 1.2)) continue;
        palm(px0, zz, rr(0.95,1.2), rr(0,PI*2), rr(0.2,0.5)*pick([-1,1]));
        if(R() < 0.1) palm(px0 + rr(0.6,1.2), zz + rr(0.8,1.6), rr(0.8,1.0), rr(0,PI*2), rr(0.1,0.4));
        if(R() < 0.7) tuft(px0-0.8, zz+0.3);
      }
      var umbPal = [[0xe79ab0,0xf3e7d6],[0x7a9ccf,0xf3e7d6],[0xe8c06a,0xf3e7d6],[0x79b38a,0xf3e7d6],[0xd98b7a,0xf3e7d6]];
      for(zz = -3; zz < 33; zz += rr(4,6.5)){
        var ux = xs(zz) - rr(1.8,3.0);
        if(!bfree(ux, zz, 1.5)) continue;
        umbrella(ux, zz, pick(umbPal), rr(-0.15,0.15));
        var ty = rr(0,PI);
        towel(ux+rr(-0.8,-0.4), zz+rr(0.6,1.0), ty, pick([0xf2b48a,0xb9d4e8,0xe9b8c8]), 0xf3e7d6);
        if(R()<0.5) towel(ux+rr(0.4,0.8), zz-rr(0.6,1.0), rr(0,PI), pick([0xe8c06a,0x9ed0b4]), 0xf3e7d6);
        if(R() < 0.3) S('solid', U.sph, J(pick([0xe79ab0,0x9ec1e8]),0.03), ux+0.9, 0.12, zz-0.5, 0.12, 0.12, 0.12);
      }
      for(i=0;i<230;i++){ var shz = rr(-12,100), shx = rr(xi(shz)+0.8, xs(shz)); shell(shx, shz); }
      for(i=0;i<46;i++){ var rz0 = rr(-12,100); var rx0 = xs(rz0) + rr(-1.5,5); if(!bfree(rx0,rz0,1.5)) continue; rockAt(rx0, rz0, rr(0.7,1.6), 0.01); }
      for(i=0;i<9;i++){ var bz = rr(-8,90), bx = xs(bz)+rr(6,16); if(bz>70||!bfree(bx,bz,2.5)){ continue; } S('flat', U.sph, J(0x9aa0a8,0.04), bx, 0.0, bz, rr(0.9,1.8), rr(0.5,1.2), rr(0.9,1.6), 0, rr(0,PI), 0); S('flat', U.sph, J(0x8a7f70,0.04), bx+1.2, 0.0, bz+0.4, 0.7, 0.45, 0.6); cCirc(bx,bz,1.1); cCirc(bx+1.2,bz+0.4,0.6); }
      // 부표
      var buoys = [[xs(0)+12,0],[xs(60)+14,60],[xs(30)+18,30],[xs(80)+10,80]];
      for(i=0;i<buoys.length;i++){ S('solid', U.sph, J(0xd98b7a,0.02), buoys[i][0], 0.12, buoys[i][1], 0.2, 0.22, 0.2); S('solid', U.cone, J(0xf3e7d6,0.02), buoys[i][0], 0.34, buoys[i][1], 0.1, 0.22, 0.1); }
      // 먼 섬
      addHill(88, 22, 10, 7, 4); addHill(96, 64, 12, 8, 5); addHill(80, 110, 14, 9, 2);
      for(i=0;i<3;i++){ var hh0 = hills[hills.length-1-i]; for(j=0;j<3;j++){ var a = rr(0,PI*2), d = rr(0,0.7);
        treeRound(hh0.x+Math.cos(a)*d*hh0.rx*0.7, hh0.z+Math.sin(a)*d*hh0.rz*0.7, rr(1.4,2.0), 0x8bbf86, gh(hh0.x+Math.cos(a)*d*hh0.rx*0.7, hh0.z+Math.sin(a)*d*hh0.rz*0.7)-0.05); } }

      // ═════════════ 호수 + 섬 ═════════════
      var NA = 72, lakeGrid = [], lakeRim = [];
      var lfr = [0, 0.4, 0.75, 0.93, 1.0], lcol = [0x5f9bb8, 0x6aa8c4, 0x7fbad0, 0x93cbdb, 0xa6d6de];
      var rfr = [0.97, 1.03, 1.12, 1.24], rcol = [0xcdc29a, 0xe6d2a8, 0xdcd6a8, 0xc2d9a0];
      for(i=0;i<=NA;i++){
        var th = i/NA*PI*2, rad = RL(th), rowL = [], rowR = [];
        for(j=0;j<lfr.length;j++){ var cl = hexRGB(lcol[j]); rowL.push([LAKE.x+Math.cos(th)*rad*lfr[j], 0.05, LAKE.z+Math.sin(th)*rad*lfr[j], cl[0],cl[1],cl[2]]); }
        for(j=0;j<rfr.length;j++){ var cr = hexRGB(rcol[j]); rowR.push([LAKE.x+Math.cos(th)*rad*rfr[j], 0.02, LAKE.z+Math.sin(th)*rad*rfr[j], cr[0],cr[1],cr[2]]); }
        lakeGrid.push(rowL); lakeRim.push(rowR);
      }
      gmesh(gridGeo([lakeRim]), MAT.decal);
      var mLake = G3.mat(0xffffff, {roughness:0.3}); mLake.vertexColors = true;
      gmesh(gridGeo([lakeGrid]), mLake, 1); anim.lakeMat = mLake;
      // 섬
      var IS = {x:-8.6, z:60.6};
      DS(J(0xe6d2a8,0.02), IS.x, IS.z, 3.5, 3.0, 0.056, 0.3);
      S('solid', U.sphl, function(lx,ly){ return mix(0x86b974, 0xa6d08f, ly); }, IS.x, 0.02, IS.z, 2.6, 0.75, 2.2, 0, 0.3, 0);
      treeCherry(IS.x+0.2, IS.z+0.1, 1.5, 0.45);
      bushAt(IS.x+1.5, IS.z-0.8, 1.0, 0x8bbf86); rockAt(IS.x-1.9, IS.z+0.9, 1.1, 0.0); rockAt(IS.x+2.2, IS.z+1.2, 0.9, 0.0); rockAt(IS.x-0.8, IS.z-1.9, 0.9, 0.0);
      for(i=0;i<8;i++) flower(IS.x+rr(-1.6,1.6), IS.z+rr(-1.3,1.3), pick(FPAL), 0.2, 0.4);
      reeds(IS.x-2.5, IS.z-0.4, 1.0); reeds(IS.x+2.6, IS.z-0.5, 1.0); reeds(IS.x+0.3, IS.z+2.6, 1.0);
      // 징검다리
      var stones = [[-14.0,57.6],[-13.0,58.5],[-12.0,59.3],[-11.0,60.0]];
      for(i=0;i<stones.length;i++) if(COLL) COLL.bridge(stones[i][0], stones[i][1], 0.65, 0.65);
      for(i=0;i<stones.length;i++) S('flat', U.cyl, J(0xaab0b4,0.04), stones[i][0], 0.06, stones[i][1], 0.34, 0.1, 0.3, 0, rr(0,PI), 0);
      // 갈대/연잎
      for(i=0;i<46;i++){ var ra = rr(0,PI*2); if(Math.abs(Math.cos(ra)*RL(ra)+LAKE.x) < 2.6 && Math.sin(ra) < 0) { continue; }
        var rd = RL(ra) + rr(-0.5,0.25); var rxp = LAKE.x+Math.cos(ra)*rd, rzp = LAKE.z+Math.sin(ra)*rd; if(Math.abs(rxp) < 2.0) continue; reeds(rxp, rzp, rr(0.8,1.2)); }
      for(i=0;i<34;i++){ var la = rr(0,PI*2), ld = RL(la)*rr(0.45,0.92); var lxp = LAKE.x+Math.cos(la)*ld, lzp = LAKE.z+Math.sin(la)*ld;
        if(Math.abs(lxp) < 2.0) continue; if(Math.abs(lxp-IS.x) < 3.2 && Math.abs(lzp-IS.z) < 3) continue; lily(lxp, lzp, 0.06, rr(0.7,1.3)); }

      // ═════════════ 강 ═════════════
      var rBank = ribbonGrid(rpts, function(k){ return 3.9 + 0.3*Math.sin(k*0.4); }, 0.02, 0xdccb9e);
      gmesh(gridGeo([rBank]), MAT.decal);
      var mRim = G3.mat(0x6fa9bd, {roughness:0.5, transparent:true, opacity:0.85}); mRim.vertexColors = true; mRim.depthWrite = false;
      gmesh(gridGeo([ribbonGrid(rpts, function(k){ return 3.1 + 0.2*Math.sin(k*0.4); }, 0.032, 0x6fa9bd)]), mRim, 1);
      var mRiv = G3.mat(0x8fc7d8, {roughness:0.3, transparent:true, opacity:0.82}); mRiv.vertexColors = true; mRiv.depthWrite = false;
      gmesh(gridGeo([ribbonGrid(rpts, function(k){ return 2.4 + 0.12*Math.sin(k*0.4+1); }, 0.046, 0x9fd3e2)]), mRiv, 2);
      anim.riverMat = mRiv;

      // 다리
      var bridgesInfo = [];
      function riverBridge(px, pz, len, w, forceYaw){
        var idx = riverIdx(px, pz), t = riverTan(idx), nx = -t[1], nz = t[0]; if(nz < 0){ nx = -nx; nz = -nz; }
        var yaw = (forceYaw != null) ? forceYaw : Math.atan2(nx, nz);
        bridge(rpts[idx].x, rpts[idx].z, yaw, len, w);
        bridgesInfo.push({x:rpts[idx].x, z:rpts[idx].z, nx:nx, nz:nz});
        return {x:rpts[idx].x, z:rpts[idx].z, nx:nx, nz:nz};
      }
      var B1 = riverBridge(6, 38, 6.6, 1.5), B2 = riverBridge(16, 30, 6.6, 1.5);
      var iCross = 0; for(i=0;i<rpts.length;i++){ if(Math.abs(rpts[i].x) < Math.abs(rpts[iCross].x)) iCross = i; }
      var B0 = {x:0, z:rpts[iCross].z}; bridge(0, B0.z, 0, 7.4, 1.9); bridgesInfo.push({x:0,z:B0.z,nx:0,nz:1});
      bridge(0, 58, 0, 26, 1.9);   // 호수 나무다리 z 45..71
      for(i=0;i<rpts.length;i+=3){ var rp = rpts[i], tt = riverTan(i), ok2 = true;
        for(j=0;j<bridgesInfo.length;j++){ var bi = bridgesInfo[j]; if(Math.abs(rp.x-bi.x)+Math.abs(rp.z-bi.z) < 4.4) ok2 = false; }
        if(!ok2 || rp.x > 24.5) continue;
        var side = pick([-1,1]), off = rr(1.7,2.3);
        var bxp = rp.x + (-tt[1])*off*side, bzp = rp.z + tt[0]*off*side;
        if(!bfree(bxp,bzp,0.8) || inPlaza(bxp,bzp)) continue;
        if(R() < 0.6) reeds(bxp, bzp, rr(0.8,1.2));
        if(R() < 0.3) rockAt(bxp + rr(-0.3,0.3), bzp + rr(-0.3,0.3), rr(0.5,0.9), 0.01);
        if(R() < 0.2) flower(bxp+0.4, bzp+0.3, pick(FPAL), 0.2);
      }

      // ═════════════ 산·언덕 ═════════════
      function mountGeo(sv){
        var g = new THREE.ConeGeometry(1, 1, 9, 5), p = g.attributes.position;
        for(var k=0;k<p.count;k++){ var x = p.getX(k), y = p.getY(k), z = p.getZ(k), t = y + 0.5;
          if(t < 0.97){ var h1 = hsh(Math.round(x*50), Math.round(y*50)+sv, Math.round(z*50)), h2 = hsh(Math.round(z*50)+9, Math.round(y*50), Math.round(x*50)+sv);
            var f = 1 + (h1-0.5)*0.45; x *= f; z *= f; if(t > 0.02) y += (h2-0.5)*0.09; p.setXYZ(k,x,y,z); } }
        g.computeVertexNormals(); g.computeBoundingSphere(); return g;
      }
      var mgeos = [mountGeo(1), mountGeo(23), mountGeo(57)];
      // 예전에 '마을 바깥 배경'이던 먼 산이 지금은 지도 한가운데라서, 동탄호수공원·도로를 덮는 것은 세우지 않는다(난수 순서는 그대로)
      function mtClear(x,z,r){ if(x+r*0.92 > 35 && x-r*0.92 < 71 && z+r*0.92 > 84 && z-r*0.92 < 174) return false;
        var RS = (window.ROADS||[]).concat([{w:3.6,pts:[[-38,-10],[-38,150],[-34,175]]},{w:3.2,pts:[[-46,118],[-40,150]]}]); /* 옛 도로 목록이 아직 없을 때도 서쪽 외곽도로는 비운다 */ for(var q=0;q<RS.length;q++){ var P = RS[q].pts, hw = (RS[q].w||4)/2+1.2; for(var w=0;w+1<P.length;w++){ var ax=P[w][0], az=P[w][1], dx=P[w+1][0]-ax, dz=P[w+1][1]-az, u=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))); if(Math.hypot(x-ax-dx*u, z-az-dz*u) < r*0.9+hw) return false; } }
        return true; }
      function SM(key, geo, col, x,y,z, sx,sy,sz, rx,ry,rz){ if(!mtClear(x,z,Math.max(sx,sz))) return; addCone(geo, x,y,z, sx,sy,sz, ry||0); return S(key, geo, col, x,y,z, sx,sy,sz, rx,ry,rz); }
      function mountCol(tint, snowy){
        var oc = new THREE.Color();
        return function(x,y,z){ var t = y + 0.5, ang = Math.atan2(x,z), sl = 0.64 + 0.07*Math.sin(ang*4+tint) + 0.04*Math.sin(ang*9);
          if(t < 0.3) oc.setHex(0x8fb08c); else if(t < 0.55) oc.setHex(0x8fb08c).lerp(_c3.setHex(tint), (t-0.3)/0.25);
          else oc.setHex(tint);
          if(snowy && t > sl){ oc.lerp(_c3.setHex(0xeef3f8), Math.min(1,(t-sl)/0.06)); }
          return oc; };
      }
      var tints = [0xa7b4cc, 0xb4aec8, 0x9fb6c4, 0xb8b4c6];
      for(i=-72;i<=72;i+=11){
        var mh = rr(18,30), mw = rr(12,19);
        SM('flat', pick(mgeos), mountCol(pick(tints), true), i + rr(-3,3), mh*0.5 - 0.6, 108 + rr(0,12), mw, mh, mw*rr(0.8,1.1), 0, rr(0,PI*2), 0);
      }
      for(i=-70;i<=70;i+=9){
        var mh2 = rr(9,15), mw2 = rr(9,14);
        SM('flat', pick(mgeos), mountCol(pick(tints), mh2 > 11), i + rr(-3,3), mh2*0.5 - 0.5, 99 + rr(-2,3), mw2, mh2, mw2*rr(0.8,1.1), 0, rr(0,PI*2), 0);
      }
      // 서쪽/동쪽 먼 산
      for(i=0;i<5;i++){ var mh3 = rr(14,22), mw3 = rr(11,16); SM('flat', pick(mgeos), mountCol(pick(tints), true), -78 - rr(0,8), mh3*0.5 - 0.6, 5 + i*22 + rr(-4,4), mw3, mh3, mw3, 0, rr(0,PI*2), 0); }
      for(i=0;i<4;i++){ var mh4 = rr(10,16); SM('flat', pick(mgeos), mountCol(pick(tints), true), 96 + rr(0,10), mh4*0.5 - 0.5, 8 + i*30 + rr(-4,4), 13, mh4, 13, 0, rr(0,PI*2), 0); }
      // 부드러운 언덕
      for(i=0;i<hills.length;i++){
        var H = hills[i], hs = H.h*1.15;
        if(false && COLL && H.x+H.rx > -36 && H.x-H.rx < 36 && H.z+H.rz > -10 && H.z-H.rz < 84){
          var alongX = H.rx >= H.rz, ra = alongX ? H.rx : H.rz, rb = alongX ? H.rz : H.rx;
          for(var ht=-ra*0.92; ht<=ra*0.92; ht+=0.8){ var hr = Math.min(0.82*rb*Math.sqrt(Math.max(0,1-(ht/ra)*(ht/ra))), 0.95*ra-Math.abs(ht));
            if(hr > 0.3) cCirc(alongX ? H.x+ht : H.x, alongX ? H.z : H.z+ht, hr); }
        }
        S('solid', U.sphl, (function(hh){ return function(lx,ly){ if(hh > 6.5 && ly > 0.78) return mix(0xdbe6ea, 0xeef3f8, (ly-0.78)*4); return mix(0x7fae6e, 0xa6d08f, Math.max(0,Math.min(1,ly*1.1))); }; })(H.h),
          H.x, -0.15*H.h, H.z, H.rx, hs, H.rz, 0, 0, 0);
      }

      // ═════════════ 길 네트워크 ═════════════
      function sp(b, k){ return [b.x + b.nx*k, b.z + b.nz*k]; }
      var B1s = sp(B1,-3.5), B1n = sp(B1,3.5), B2s = sp(B2,-3.5), B2n = sp(B2,3.5), B0s = [0, B0.z-3.8], B0n = [0, B0.z+3.8];
      mkPath([[3.2,34.2],B1s,B1n,[9.8,42.5],[11.5,47],[14.5,48.8],[19,49.3],[24.5,50.2],[26.2,53]], 1.2);
      mkPath([[9.6,6],[14.8,7.2],[15.3,13],[15.5,18],[15.5,22.5],B2s,B2n,[19.5,37],[19.8,42],[19.2,49.3]], 1.2);
      mkPath([[9.6,6],[14.8,7.2],[19.4,8.2]], 1.1);
      mkPath([[19.2,-4],[19.2,3],[19.9,9],[20.4,15],[20.2,21],[15.5,22.5]], 1.1);
      mkPath([[-9.6,10],[-14,11.2],[-19,12.6],[-23,14],[-27,14.6]], 1.3);
      mkPath([[-9.6,36],[-14,38.8],[-22.3,40.5],[-22.3,45],[-22.3,52]], 1.2);
      mkPath([[0,71.2],[-6,74],[-13,73.6]], 1.1);
      mkPath([[0,71.2],[6,74],[13,73.8]], 1.1);
      mkPath([[-12.5,-2],[-6,-5],[0,-5.5],[8,-5],[16,-3.5]], 1.0);
      for(var pk=0;pk<PATHS.length;pk++){
        var pt = PATHS[pk], pp = pt.pts;
        for(i=0;i<pp.length-1;i++){
          var a = pp[Math.max(0,i-1)], b2 = pp[i], c2 = pp[i+1], d2 = pp[Math.min(pp.length-1,i+2)];
          function lr(p0, p1, w){ var tx = p1.x-p0.x, tz = p1.z-p0.z, l = Math.sqrt(tx*tx+tz*tz)||1; return [-tz/l*w/2, tx/l*w/2]; }
          var n1 = lr(a, c2, pt.w+0.4), n2 = lr(b2, d2, pt.w+0.4);
          QD(J(0xbf9f6e,0.03), [b2.x+n1[0],0.014,b2.z+n1[1]], [c2.x+n2[0],0.014,c2.z+n2[1]], [c2.x-n2[0],0.014,c2.z-n2[1]], [b2.x-n1[0],0.014,b2.z-n1[1]]);
          var m1 = lr(a, c2, pt.w-0.1), m2 = lr(b2, d2, pt.w-0.1);
          QD(J(0xd6bc8e,0.03), [b2.x+m1[0],0.018,b2.z+m1[1]], [c2.x+m2[0],0.018,c2.z+m2[1]], [c2.x-m2[0],0.018,c2.z-m2[1]], [b2.x-m1[0],0.018,b2.z-m1[1]]);
          if(R() < 0.45){ var ox = (R()*2-1)*pt.w*0.42; S('solid', U.oct, J(pick([0xcfc6b8,0xbdb2a2,0xe0d6c4]),0.05), b2.x+m1[0]/(pt.w/2)*ox, 0.02, b2.z+m1[1]/(pt.w/2)*ox, rr(0.035,0.07), 0.02, rr(0.035,0.07), 0, rr(0,PI), 0); }
        }
      }
      // 길가 소품
      function alongPath(pt, step, off, fn, t0, t1){
        var acc = 0, side = 1, pp = pt.pts, cnt = 0;
        for(var k=1;k<pp.length-1;k++){
          acc += Math.hypot(pp[k].x-pp[k-1].x, pp[k].z-pp[k-1].z);
          if(acc >= step*(cnt) + (t0==null?step*0.5:t0) && acc <= pt.len - (t1==null?2:t1)){
            var tx = pp[k+1].x-pp[k-1].x, tz = pp[k+1].z-pp[k-1].z, l = Math.sqrt(tx*tx+tz*tz)||1;
            var x = pp[k].x + (-tz/l)*off*side, z = pp[k].z + (tx/l)*off*side;
            cnt++; side = -side;
            if(wet(x,z,0.5) || inCore(x,z) || inPlaza(x,z) || x > xi(z) || !bfree(x,z,0.9)) continue;
            var bad = false; for(var q=0;q<bridgesInfo.length;q++){ if(Math.hypot(x-bridgesInfo[q].x, z-bridgesInfo[q].z) < 5) bad = true; }
            if(!bad) fn(x, z, Math.atan2(tx,tz), cnt);
          }
        }
      }
      for(pk=0;pk<PATHS.length;pk++){
        var pth = PATHS[pk]; if(pth.len < 8) continue;
        alongPath(pth, 9, 1.05, function(x,z,yaw,cnt){ lampPost(x,z); });
        alongPath(pth, 17, 1.25, function(x,z,yaw,cnt){ if(cnt%2) benchAt(x,z,yaw+PI/2*(R()<0.5?1:-1)); else { planter(x,z,yaw); } }, 6);
        alongPath(pth, 7, 1.0, function(x,z,yaw,cnt){ if(R()<0.55) stoneLantern(x,z,0.8); else tuft(x,z); }, 3.5);
        alongPath(pth, 2.6, 1.35, function(x,z){ var r = R(); if(r < 0.35) flower(x+rr(-0.2,0.2), z+rr(-0.2,0.2), pick(FPAL), rr(0.14,0.26)); else if(r < 0.7) tuft(x,z); else if(r < 0.75) bushAt(x,z,0.9,0x8bbf86); }, 1);
      }
      // 이정표/우체통
      var signs = [[2.6,30.5,0.4],[-8.8,33,0.9],[12.5,41.5,-0.6],[21.4,10.2,2.3],[-21.6,15.6,-2.2],[-18.2,28.2,0.2],[1.8,70,1.2],[-1.8,70.5,-1.2],[-12.6,12,0.3],[10.8,8,0.2]];
      for(i=0;i<signs.length;i++) if(bfree(signs[i][0],signs[i][1],1.0) && !inPlaza(signs[i][0],signs[i][1]) && !inCore(signs[i][0],signs[i][1])) signpost(signs[i][0], signs[i][1], signs[i][2]);
      var mails = [[-21.2,12.2,PI/2],[20.4,11,-PI/2],[-24.4,26,PI/2],[17.6,39,-PI/2],[19.8,64,-PI/2],[-21.4,60,PI/2]];
      for(i=0;i<mails.length;i++) if(bfree(mails[i][0],mails[i][1],1.0) && wet(mails[i][0],mails[i][1],0)===false) mailbox(mails[i][0], mails[i][1], mails[i][2]);
      // 다리/호수 입구 돌 등롱
      stoneLantern(1.7, 71.2, 1.0); stoneLantern(-1.7, 71.2, 1.0);
      stoneLantern(B1s[0]+0.9, B1s[1]-0.5, 0.9); stoneLantern(B2s[0]+0.9, B2s[1]-0.5, 0.9);

      // ═════════════ 광장 바닥 ═════════════
      var tcA = 0xdcd2c0, tcB = 0xd0c5b2;
      for(var tx0=-10; tx0<10; tx0++) for(var tz0=24; tz0<40; tz0++){
        var cx = tx0+0.5, cz = tz0+0.5;
        if(riverD(cx,cz) < 2.55) continue;
        var rc = Math.hypot(cx, cz-32), col1;
        if(rc < 2.2) col1 = 0xe8d3a8; else if(rc < 3.2) col1 = ((tx0+tz0)&1) ? 0xd9b88a : 0xe0c39a; else col1 = ((tx0+tz0)&1) ? tcA : tcB;
        RECT(J(0xb9ac96,0.02), cx, cz, 1.0, 1.0, 0.021);
        RECT(J(col1,0.025), cx, cz, 0.9, 0.9, 0.027);
      }

      // ═════════════ 농장 (건물 배치 사이의 빈 땅) ═════════════
      function soilField(x0,z0,x1,z1,col){ RECT(J(col||0xb89466,0.02), (x0+x1)/2, (z0+z1)/2, x1-x0, z1-z0, 0.011); }
      // A: 밀밭 x -33..-26.6, z -5..1.2 (이랑은 x 방향)
      soilField(-33,-5,-26.6,1.2);
      for(var wr=0; wr<11; wr++){ var wzz = -4.6 + wr*0.55;
        RECT(J(0x9d7a52,0.03), -29.8, wzz, 6.0, 0.2, 0.015);
        for(var wx=-32.6; wx<-26.8; wx+=0.4){ var hh2 = rr(0.4,0.6), lean = rr(-0.15,0.15);
          S('solid', U.cone5, J(0xe3c46a,0.05), wx+rr(-0.06,0.06), hh2/2, wzz+rr(-0.05,0.05), 0.04, hh2, 0.04, lean, 0, rr(-0.1,0.1));
          S('solid', U.cone5, J(0xefd27a,0.05), wx+rr(-0.08,0.08), hh2*0.45, wzz+0.1, 0.03, hh2*0.85, 0.03, rr(-0.2,0.2), 0, rr(-0.15,0.15)); } }
      scarecrow(-29.8, -1.6);
      fenceRect(-33.4,-5.4,-26.2,1.6);
      // B: 양배추밭 x -22..-13.6, z -5..-0.6
      soilField(-22,-5,-13.6,-0.6);
      for(var cr=0; cr<4; cr++){ var czz = -4.2 + cr*1.05;
        RECT(J(0x9d7a52,0.03), -17.8, czz, 8.0, 0.4, 0.015);
        for(var cx2=-21.4; cx2<-14; cx2+=0.75){ S('solid', U.sph, J(0x9acb8a,0.05), cx2+rr(-0.05,0.05), 0.1, czz, 0.17, 0.12, 0.17);
          S('solid', U.sph, J(0xc4e3ab,0.04), cx2, 0.15, czz, 0.1, 0.09, 0.1); } }
      fenceRect(-22.4,-5.4,-13.2,-0.2);
      // C: 해바라기 x -33.6..-30.4, z 19.5..25
      soilField(-33.6,19.5,-30.4,25,0xb08a5a);
      for(var sr=0; sr<4; sr++){ var sxx0 = -33.1 + sr*0.9;
        for(var sz2=19.9; sz2<24.8; sz2+=0.95){ var sh0 = rr(0.85,1.15), sxx = sxx0 + rr(-0.1,0.1), szq = sz2 + rr(-0.12,0.12);
          S('solid', U.cyl6, J(0x86b974,0.05), sxx, sh0/2, szq, 0.025, sh0, 0.025);
          S('solid', U.oct, J(0x86b974,0.05), sxx+0.12, sh0*0.5, szq, 0.1, 0.02, 0.05, 0, 0, 0.3);
          S('solid', U.cyl, J(0xf0d86a,0.04), sxx, sh0+0.02, szq-0.04, 0.2, 0.04, 0.2, -1.26, 0, 0);
          S('solid', U.cyl, J(0x8a6a44,0.04), sxx, sh0+0.03, szq-0.07, 0.11, 0.05, 0.11, -1.26, 0, 0); } }
      fenceRect(-34,19.1,-30,25.4);
      // D: 호박밭 x -21.4..-14.6, z 21.4..25.6
      soilField(-21.4,21.4,-14.6,25.6,0xb08a5a);
      for(i=0;i<16;i++){ var ppx = rr(-21,-15), ppz = rr(21.9,25.1), ps = rr(0.8,1.3);
        S('solid', U.sph, J(0xe8a05a,0.05), ppx, 0.14*ps, ppz, 0.2*ps, 0.15*ps, 0.2*ps);
        S('solid', U.sph, J(0xeeb06a,0.05), ppx+0.05*ps, 0.14*ps, ppz+0.02, 0.14*ps, 0.15*ps, 0.18*ps, 0, 0.6, 0);
        S('solid', U.cone4, J(0x7fae6e,0.04), ppx, 0.3*ps, ppz, 0.04, 0.1, 0.04);
        if(R() < 0.7) S('solid', U.sph, J(0x86b974,0.05), ppx+rr(-0.4,0.4), 0.04, ppz+rr(-0.4,0.4), 0.24, 0.05, 0.18); }
      fenceRect(-21.8,21,-14.2,26);
      // E: 과수원(한 줄) z 33.3 + 건물 사이 빈 곳
      for(var ox2=-33; ox2<=-12; ox2+=2.5){ var xx = ox2 + rr(-0.15,0.15), zz2 = 33.3 + rr(-0.12,0.12);
        if(!bfree(xx,zz2,1.2)) continue; if(((ox2/2.5)|0)%2===0){ DS(J(0x86b974,0.04), xx, zz2, 0.9, 0.8, 0.007, 0); continue; }
        if(((ox2/2.5)|0)%3===0) treeCherry(xx, zz2, rr(0.85,1.0)); else treeApple(xx, zz2, rr(0.85,1.05));
        DS(J(0x86b974,0.04), xx, zz2, 0.9, 0.8, 0.007, 0); }
      // F: 채소 텃밭(코어 서쪽 빈 땅)
      for(i=0;i<2;i++){ var vx = -11.8, vz = 11.5 + i*2.6;
        S('solid', U.box, J(0xb7905c,0.04), vx, 0.08, vz, 1.3, 0.16, 2.0);
        S('solid', U.box, J(0x7a5a3a,0.03), vx, 0.165, vz, 1.1, 0.02, 1.8);
        for(var vk=0; vk<5; vk++){ var vzz = vz-0.75+vk*0.38;
          if(i===0) { S('solid', U.cone4, J(0x86b974,0.05), vx, 0.3, vzz, 0.07, 0.26, 0.07); S('solid', U.cone, J(0xe8a05a,0.04), vx+0.2, 0.2, vzz, 0.04, 0.1, 0.04, PI, 0, 0); }
          else { S('solid', U.cyl6, J(0x9c7a4e,0.04), vx, 0.32, vzz, 0.012, 0.3, 0.012); S('solid', U.sph, J(0xd98b7a,0.04), vx, 0.28, vzz, 0.055, 0.055, 0.055); S('solid', U.sph, J(0xe27a6a,0.04), vx+0.04, 0.38, vzz, 0.05, 0.05, 0.05); } } }
      for(i=0;i<3;i++) hay(-33.4, -7.2 + i*0.9, 1.0, 0.2);
      hay(-12.2,-6.5,1.0,0.5); hay(-11.2,-5.8,0.9,1.2);
      // 농장 가장자리 꽃
      for(i=0;i<50;i++){ var fx = rr(-34,-11), fz = rr(-7,40); if(ok(fx,fz,0.5) && !((fx>-34&&fx<-26&&fz>-6&&fz<2)||(fx>-22.6&&fx<-13&&fz>-6&&fz<0)||(fx>-34.2&&fx<-29.8&&fz>18.8&&fz<25.6)||(fx>-22.2&&fx<-13.8&&fz>20.8&&fz<26.2))) { if(R()<0.6) flower(fx,fz,pick(FPAL),rr(0.14,0.25)); else tuft(fx,fz); } }

      // ═════════════ 꽃밭 / 풀밭 ═════════════
      function flowerField(cx0, cz0, rx0, rz0, count, pal, blocked){
        for(var k=0;k<count;k++){
          var a = R()*PI*2, d = Math.sqrt(R()), x = cx0 + Math.cos(a)*d*rx0, z = cz0 + Math.sin(a)*d*rz0;
          if(!ok(x,z,0.1) || (blocked && blocked(x,z))) continue;
          var col = pal ? pick(pal) : pick(FPAL), y0 = gh(x,z);
          flower(x, z, col, rr(0.16,0.3), y0);
          if(R() < 0.4) tuft(x+0.07, z+0.05, y0);
        }
      }
      // 남쪽 들판(입구)
      for(i=0;i<3;i++){ flowerField(-6+i*10, -5.6, 6, 2.2, 150, [[0xe79ab0,0xf4c6d2,0xf3e7d6],[0xf0d86a,0xf2b48a,0xf3e7d6],[0xb9a4e0,0x9ec1e8,0xf3e7d6]][i]); }
      flowerField(-16, -6, 5, 2, 90, [0xf0d86a,0xe79ab0,0xf3e7d6]);
      flowerField(18, -5.5, 4, 2.2, 80, null);
      // 곳곳의 대형 꽃밭
      flowerField(-14, 45, 5.5, 4.5, 200, null);
      flowerField(13, 44, 3.5, 3, 110, [0xe79ab0,0xf4c6d2,0xf3e7d6,0xb9a4e0]);
      flowerField(-13, 76, 4.5, 3.5, 170, null);
      flowerField(13, 76, 4.5, 3.5, 170, [0xf0d86a,0xf2b48a,0xf3e7d6,0xe79ab0]);
      flowerField(-38, 20, 5, 7, 140, null);
      flowerField(-38, 52, 5, 7, 120, [0xb9a4e0,0x9ec1e8,0xf3e7d6]);
      flowerField(-7, 44.6, 4, 1.4, 60, null);
      flowerField(23, 42, 1.8, 6, 40, [0xf0d86a,0xf3e7d6]);
      // 일반 풀 뭉치
      var gcnt = 0;
      for(i=0;i<1400 && gcnt<700;i++){
        var tx2 = rr(-50,26), tz2 = rr(-12,84);
        if(!ok(tx2,tz2,0.2)) continue; gcnt++; tuft(tx2, tz2, gh(tx2,tz2));
      }
      // 버섯/통나무/그루터기/바위 군집
      for(i=0;i<26;i++){ var mxx = rr(-48,24), mzz = rr(-10,82);
        if(!ok(mxx,mzz,0.6)) continue; var y0m = gh(mxx,mzz); var kind = R();
        if(kind < 0.35){ for(j=0;j<3+((R()*3)|0);j++) mushroom(mxx+rr(-0.3,0.3), mzz+rr(-0.3,0.3), rr(0.8,1.4)); }
        else if(kind < 0.55) log(mxx, mzz, rr(0.9,1.5), rr(0,PI));
        else if(kind < 0.75) { stump(mxx, mzz, rr(0.9,1.5)); if(R()<0.5) stump(mxx+0.5, mzz+0.3, 0.8); }
        else boulders(mxx, mzz, 0.8, 2 + ((R()*3)|0), y0m);
      }

      // ═════════════ 숲 ═════════════
      function treeMix(x,z,mix_){
        if(R()<0.5) return; if(tnear(x,z,2.2)) return; tadd(x,z);
        var y0 = gh(x,z) - 0.04, r = R(), s = rr(1.0,1.55);
        if(mix_ === 'north'){
          if(r < 0.30) treeFir(x,z,s*1.1,true,y0); else if(r < 0.48) treeFir(x,z,s*1.05,false,y0); else if(r < 0.68) treePine(x,z,s*0.95,y0);
          else if(r < 0.78) treeRound(x,z,s,0x8bbf86,y0); else if(r < 0.86) treeBirch(x,z,s,y0); else if(r < 0.93) treeAutumn(x,z,s,y0); else treeCherry(x,z,s,y0);
        } else {
          if(r < 0.28) treeRound(x,z,s,pick([0x8bbf86,0x7fae6e,0x9ec98a]),y0); else if(r < 0.45) treeCherry(x,z,s,y0); else if(r < 0.62) treeAutumn(x,z,s,y0);
          else if(r < 0.78) treeBirch(x,z,s,y0); else if(r < 0.9) treeFir(x,z,s,R()<0.5,y0); else treePine(x,z,s,y0);
        }
      }
      function grove(x0,z0,x1,z1,spacing,mixName,accept,keepP){
        for(var gx = x0; gx < x1; gx += spacing) for(var gz = z0; gz < z1; gz += spacing){
          var x = gx + rr(-0.45,0.45)*spacing, z = gz + rr(-0.45,0.45)*spacing;
          if(R() > (keepP==null?0.9:keepP)) continue;
          if(!ok(x,z,0.5)) continue;
          if(accept && !accept(x,z)) continue;
          treeMix(x,z,mixName);
        }
      }
      var clear1 = function(x,z){ return Math.hypot(x+13,z-76) > 5 && Math.hypot(x-13,z-76) > 5 && pathD(x,z) > 1.4; };
      grove(-38, 70.5, 27, 83, 2.6, 'north', clear1, 0.9);
      grove(-48, 83, 20, 96, 3.6, 'north', function(x,z){ return gh(x,z) > 0.4 && pathD(x,z) > 1; }, 0.8);
      grove(-54, -14, -35, 96, 3.8, 'mix', function(x,z){ return true; }, 0.9);
      grove(-35, 42, -29.5, 72, 3.6, 'mix', null, 0.7);
      grove(-35.5, 4, -33, 20, 3.0, 'mix', null, 0.7);
      // 호수 둘레
      for(i=0;i<56;i++){
        var ta = i/56*PI*2 + rr(-0.05,0.05), tr = RL(ta) + rr(1.6,4.5), txx = LAKE.x + Math.cos(ta)*tr, tzz = LAKE.z + Math.sin(ta)*tr;
        if(Math.abs(txx) < 3.2 || txx > 9.6 || R() < 0.7) continue;
        if(ok(txx,tzz,0.5)) treeMix(txx,tzz,'mix');
      }
      // 군데군데 작은 숲(건물 구역 사이 여백)
      grove(10.5, 40.5, 13.5, 44.5, 2.6, 'mix', null, 0.6);
      grove(-14.5, 40.5, -10.5, 43.5, 2.6, 'mix', null, 0.6);
      grove(-34, 40.5, -14, 41.8, 2.6, 'mix', function(x,z){ return true; }, 0.5);
      for(i=0;i<20;i++){ var wx0 = rr(-34,-11), wz0 = rr(-6,20); if(!ok(wx0,wz0,0.6)) continue;
        if((wx0>-34&&wx0<-22&&wz0>-6.5&&wz0<6.5)||(wx0>-23&&wx0<-13&&wz0>-6.5&&wz0<5)||(Math.abs(wx0+24)<6.5&&Math.abs(wz0-14)<5.5)) continue;
        if(R()<0.5) berryBush(wx0,wz0,1.1); else bushAt(wx0,wz0,rr(0.9,1.3),0x8bbf86); }
      // 길/숲 가장자리 덤불
      for(i=0;i<70;i++){ var bx2 = rr(-46,25), bz2 = rr(-10,84); if(!ok(bx2,bz2,0.4)) continue;
        if(R()<0.25) berryBush(bx2,bz2,1.0); else bushAt(bx2,bz2,rr(0.8,1.4),pick([0x8bbf86,0x7fae6e,0xa9cdb0])); }
      // 북쪽 눈 덮인 바위
      for(i=0;i<14;i++){ var rx2 = rr(-34,24), rz2 = rr(72,84); if(!ok(rx2,rz2,1)) continue; boulders(rx2, rz2, 0.9, 2, gh(rx2,rz2)); S('solid', U.sph, J(0xeaf1f6,0.02), rx2, 0.3, rz2, 0.28, 0.07, 0.26); }

      // ═════════════ 기존 SCENERY ═════════════
      var mTrunk = G3.mat(0x8a6a44), mLeaf = G3.mat(0xa9cdb0), mLeaf2 = G3.mat(0x8bbf86), mBush = G3.mat(0x8bbf86), mStem = G3.mat(0x86b974);
      var mPink = G3.mat(0xe79ab0), mYellow = G3.mat(0xf0d86a), mGrass = G3.mat(0x86b974);
      var mWood = G3.mat(0x9c7a4e,{roughness:0.85}), mWoodL = G3.mat(0xb7905c,{roughness:0.85}), mRattan = G3.mat(0xd8b98a,{roughness:0.8});
      var mSnow = G3.mat(0xeaf1f6,{roughness:0.7}), mRock1 = G3.mat(0x9aa0a8,{roughness:1.0}), mRock2 = G3.mat(0x8a7f70,{roughness:1.0});
      var mNose = G3.mat(0xd9a06a), mEye = G3.mat(0x5a5048);
      var mWater = G3.mat(0x8fc7d8,{transparent:true,opacity:0.8,roughness:0.35}), mWRim = G3.mat(0x6fa9bd,{transparent:true,opacity:0.85,roughness:0.5});
      var mSand = G3.mat(0xe6d2a8,{roughness:1.0}), mDirt = G3.mat(0xc69f68,{roughness:1.0});
      var SPH = new THREE.SphereGeometry(1,10,8), CYL = new THREE.CylinderGeometry(1,1,1,12), CONE = new THREE.ConeGeometry(1,1,9), BOX = new THREE.BoxGeometry(1,1,1), DISC = new THREE.CircleGeometry(1,28);
      function msh(geo, mat){ return new THREE.Mesh(geo, mat); }
      // 기존 지형 블롭(눈/모래/흙) — 데칼 병합
      DS(mSnow.color, 1.2, 2.7, 1.9, 1.5, 0.016, 0.3); DS(mSnow.color, -4.0, 8.0, 1.7, 1.4, 0.016, -0.2);
      DS(mSand.color, -1.1, 9.6, 1.5, 1.1, 0.018, 0.4);
      DS(mDirt.color, 1.45, 7.0, 1.7, 1.35, 0.020, 0); DS(mDirt.color, -1.4, 4.6, 1.3, 1.1, 0.020, 0.5);
      function mkTree(){ var g = new THREE.Group();
        var tr = msh(CYL,mTrunk); tr.scale.set(0.11,0.6,0.11); tr.position.y = 0.3; g.add(tr);
        var l1 = msh(SPH,mLeaf); l1.scale.set(0.62,0.44,0.62); l1.position.y = 0.86; g.add(l1);
        var l2 = msh(SPH,mLeaf); l2.scale.set(0.50,0.38,0.50); l2.position.y = 1.18; g.add(l2);
        var l3 = msh(SPH,mLeaf); l3.scale.set(0.36,0.32,0.36); l3.position.y = 1.46; g.add(l3);
        g.scale.setScalar(rr(0.9,1.15)); g.rotation.y = rr(0,6.28); return g; }
      function mkPalm(){ var g = new THREE.Group();
        var tr = msh(CYL,mTrunk); tr.scale.set(0.08,1.6,0.08); tr.position.y = 0.8; tr.rotation.z = 0.07; g.add(tr);
        var top = msh(SPH,mLeaf2); top.scale.set(0.14,0.12,0.14); top.position.set(0.11,1.58,0); g.add(top);
        var crown = new THREE.Group(); crown.position.set(0.11,1.56,0);
        for(var k=0;k<7;k++){ var fr = msh(CONE,mLeaf2); fr.scale.set(0.1,0.66,0.05); fr.rotation.order = 'YXZ'; fr.rotation.y = k/7*Math.PI*2; fr.rotation.x = 1.25; fr.position.y = -0.02; crown.add(fr); }
        g.add(crown); return g; }
      function mkBush(){ var g = new THREE.Group();
        var o = [[0,0.20,0,0.22],[0.19,0.16,0.05,0.18],[-0.17,0.17,-0.04,0.19],[0.06,0.28,0.14,0.16],[-0.07,0.23,-0.13,0.15]];
        for(var k=0;k<o.length;k++){ var b = msh(SPH,mBush); b.scale.setScalar(o[k][3]); b.position.set(o[k][0],o[k][1],o[k][2]); g.add(b); }
        g.rotation.y = rr(0,6.28); return g; }
      function mkFlower(mat){ var g = new THREE.Group();
        var st = msh(CYL,mStem); st.scale.set(0.022,0.2,0.022); st.position.y = 0.1; g.add(st);
        var bl = msh(SPH,mat); bl.scale.set(0.095,0.085,0.095); bl.position.y = 0.25; g.add(bl);
        var p1 = msh(SPH,mat); p1.scale.setScalar(0.055); p1.position.set(0.07,0.24,0); g.add(p1);
        var p2 = msh(SPH,mat); p2.scale.setScalar(0.055); p2.position.set(-0.05,0.25,0.05); g.add(p2); return g; }
      function mkGrassO(){ var g = new THREE.Group(); var pts = [[0,0],[0.08,0.05],[-0.07,0.04],[0.02,-0.08]];
        for(var k=0;k<4;k++){ var c = msh(CONE,mGrass); c.scale.set(0.045,0.22,0.045); c.position.set(pts[k][0],0.11,pts[k][1]); c.rotation.z = rr(-0.18,0.18); c.rotation.x = rr(-0.18,0.18); g.add(c); }
        return g; }
      function mkBenchO(){ var g = new THREE.Group();
        var seat = msh(BOX,mWoodL); seat.scale.set(0.9,0.07,0.34); seat.position.y = 0.26; g.add(seat);
        var back = msh(BOX,mWoodL); back.scale.set(0.9,0.28,0.06); back.position.set(0,0.42,-0.14); g.add(back);
        var lx = [[-0.38,-0.12],[0.38,-0.12],[-0.38,0.12],[0.38,0.12]];
        for(var k=0;k<4;k++){ var lg = msh(CYL,mWood); lg.scale.set(0.045,0.26,0.045); lg.position.set(lx[k][0],0.13,lx[k][1]); g.add(lg); }
        g.rotation.y = Math.PI; return g; }
      function mkLamp(){ var g = new THREE.Group();
        var post = msh(CYL,mWood); post.scale.set(0.05,1.0,0.05); post.position.y = 0.5; g.add(post);
        var cap = msh(CONE,mWood); cap.scale.set(0.16,0.14,0.16); cap.position.y = 1.28; g.add(cap);
        var ml = G3.mat(0xffe0a8,{roughness:0.5}); ml.emissive = new THREE.Color(0xffd79a); ml.emissiveIntensity = 0.12;
        var lant = msh(SPH,ml); lant.scale.set(0.14,0.17,0.14); lant.position.y = 1.12; g.add(lant);
        lamps.push({mat:ml}); return g; }
      function mkSnowman(){ var g = new THREE.Group();
        var bot = msh(SPH,mSnow); bot.scale.setScalar(0.24); bot.position.y = 0.24; g.add(bot);
        var head = msh(SPH,mSnow); head.scale.setScalar(0.17); head.position.y = 0.56; g.add(head);
        var nose = msh(CONE,mNose); nose.scale.set(0.035,0.14,0.035); nose.rotation.x = Math.PI/2; nose.position.set(0,0.57,0.17); g.add(nose);
        var e1 = msh(SPH,mEye); e1.scale.setScalar(0.028); e1.position.set(-0.06,0.62,0.14); g.add(e1);
        var e2 = msh(SPH,mEye); e2.scale.setScalar(0.028); e2.position.set(0.06,0.62,0.14); g.add(e2); return g; }
      function mkTable(){ var g = new THREE.Group();
        var base = msh(CYL,mRattan); base.scale.set(0.22,0.04,0.22); base.position.y = 0.02; g.add(base);
        var ped = msh(CYL,mRattan); ped.scale.set(0.08,0.5,0.08); ped.position.y = 0.26; g.add(ped);
        var top = msh(CYL,mRattan); top.scale.set(0.42,0.055,0.42); top.position.y = 0.53; g.add(top); return g; }
      function mkFence(){ var g = new THREE.Group(); var px = [-0.36,0,0.36];
        for(var k=0;k<3;k++){ var p = msh(CYL,mWood); p.scale.set(0.05,0.5,0.05); p.position.set(px[k],0.25,0); g.add(p); }
        var r1 = msh(BOX,mWoodL); r1.scale.set(0.78,0.06,0.05); r1.position.y = 0.20; g.add(r1);
        var r2 = msh(BOX,mWoodL); r2.scale.set(0.78,0.06,0.05); r2.position.y = 0.38; g.add(r2);
        g.rotation.y = rr(-0.3,0.3); return g; }
      function mkRock(){ var g = new THREE.Group(); var r = msh(SPH, R()<0.5?mRock1:mRock2);
        r.scale.set(rr(0.28,0.36),rr(0.17,0.22),rr(0.26,0.32)); r.position.y = 0.11; r.rotation.set(rr(0,0.4),rr(0,6.28),rr(0,0.4)); g.add(r);
        var r2 = msh(SPH,mRock2); r2.scale.set(0.14,0.1,0.13); r2.position.set(0.28,0.05,0.1); g.add(r2); return g; }
      function mkPond(){ var g = new THREE.Group();
        var sand = msh(DISC,mSand); sand.rotation.x = -Math.PI/2; sand.position.y = 0.022; sand.scale.set(1.75,1.4,1); g.add(sand);
        var rim = msh(DISC,mWRim); rim.rotation.x = -Math.PI/2; rim.position.y = 0.032; rim.scale.set(1.5,1.2,1); g.add(rim);
        var water = msh(DISC,mWater); water.rotation.x = -Math.PI/2; water.position.y = 0.042; water.scale.set(1.3,1.02,1); g.add(water); return g; }
      var builders = {
        tree:{f:mkTree, sw:[0.035,1.0,1.4]}, palm:{f:mkPalm, sw:[0.05,0.8,1.1]}, bush:{f:mkBush}, grass:{f:mkGrassO, sw:[0.06,1.5,2.0]},
        rose:{f:function(){ return mkFlower(mPink); }, sw:[0.07,1.4,1.9]}, flowerY:{f:function(){ return mkFlower(mYellow); }, sw:[0.07,1.4,1.9]},
        bench:{f:mkBenchO}, lamp:{f:mkLamp, keep:true}, snowman:{f:mkSnowman}, table:{f:mkTable}, fence:{f:mkFence}, rock:{f:mkRock}, pond:{f:mkPond, keep:true}
      };
      function bakeTo(builder, g, gr){ g.updateMatrixWorld(true); g.traverse(function(m){ if(m.isMesh) addGeo(builder, 'solid', m.geometry, m.matrixWorld, m.material.color, 0.12); }); }
      var SC = G3.state().SCENERY || [];
      for(i=0;i<SC.length;i++){
        var o = SC[i], bd = builders[o.t]; if(!bd) continue;
        var g = bd.f();
        var coreSkip = o.px>-6.6 && o.px<6.6 && o.pz>3.6 && o.pz<8.6 && o.t!=='pond';
        if(coreSkip){} else if(o.t==='tree') cCirc(o.px,o.pz,0.2); else if(o.t==='palm') cCirc(o.px,o.pz,0.16);
        else if(o.t==='bench') cBox(o.px,o.pz,0.42,0.18); else if(o.t==='table') cCirc(o.px,o.pz,0.4);
        else if(o.t==='lamp') cCirc(o.px,o.pz,0.13); else if(o.t==='snowman') cCirc(o.px,o.pz,0.26);
        else if(o.t==='rock') cCirc(o.px,o.pz,0.34);
        else if(o.t==='fence'){ var fy = g.rotation.y; cSeg(o.px-0.4*Math.cos(fy), o.pz+0.4*Math.sin(fy), o.px+0.4*Math.cos(fy), o.pz-0.4*Math.sin(fy), 0.08); }
        else if(o.t==='pond' && COLL){ var pdx = o.px, pdz = o.pz; COLL.water(function(x,z){ var a = (x-pdx)/1.15, b = (z-pdz)/0.88; return a*a+b*b < 1; }); }
        if(bd.keep){ g.position.set(o.px,0,o.pz); chunkRec(o.px,o.pz).g.add(g); g.traverse(function(m){ m.frustumCulled = false; }); continue; }
        if(bd.sw){
          var tb = new Builder(); tb.mx = 0; tb.mz = 0; bakeTo(tb, g);
          var part = tb.k.solid[0], geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(part.p,3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(part.n,3));
          geo.setAttribute('color', new THREE.Float32BufferAttribute(part.c,3)); geo.setIndex(part.i);
          var mesh = new THREE.Mesh(geo, MAT.solid); mesh.frustumCulled = false; mesh.position.set(o.px,0,o.pz);
          chunkRec(o.px,o.pz).g.add(mesh);
          swayers.push({o:mesh, ph:rr(0,6.28), amp:bd.sw[0], spd:rr(bd.sw[1], bd.sw[2])});
        } else {
          g.position.set(o.px,0,o.pz); bakeTo(chunkB(o.px,o.pz), g);
        }
      }

      // ═════════════ 청크 확정 ═════════════
      var nVerts = 0;
      for(i=0;i<chunkArr.length;i++){
        var ch = chunkArr[i], keys = Object.keys(ch.b.k);
        for(j=0;j<keys.length;j++){
          var parts = ch.b.k[keys[j]];
          for(var pi=0; pi<parts.length; pi++){
            var pr = parts[pi], gg = new THREE.BufferGeometry();
            gg.setAttribute('position', new THREE.Float32BufferAttribute(pr.p,3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(pr.n,3));
            gg.setAttribute('color', new THREE.Float32BufferAttribute(pr.c,3)); gg.setIndex(pr.i);
            var mm = new THREE.Mesh(gg, MAT[keys[j]]); mm.frustumCulled = false; ch.g.add(mm); nVerts += pr.v;
          }
        }
        ch.r = Math.max(11.5, ch.b.ext); ch.b = null; if(ch.mz < 76 || Math.abs(ch.mx) > 62) group.add(ch.g);
      }
      anim.nVerts = nVerts;

      // ═════════════ 물결 리플(인스턴스 1 draw call) ═════════════
      var RN = 72; var rip = [];
      for(i=0;i<RN;i++){
        var rx, rz, sc;
        if(i < 34){ rz = rr(-6,90); rx = xs(rz) + rr(3,40); sc = rr(0.5,1.1); }
        else if(i < 56){ var ra2 = rr(0,PI*2), rd2 = RL(ra2)*rr(0.2,0.85); rx = LAKE.x + Math.cos(ra2)*rd2; rz = LAKE.z + Math.sin(ra2)*rd2; sc = rr(0.3,0.6); if(Math.abs(rx) < 1.8) rx += 3; }
        else { var ri = (rr(0,rpts.length-1))|0; rx = rpts[ri].x + rr(-0.5,0.5); rz = rpts[ri].z + rr(-0.5,0.5); sc = rr(0.2,0.4); }
        rip.push({x:rx, z:rz, s:sc, ph:rr(0,PI*2), sp:rr(0.7,1.4), y:(i<34?0.075:0.064)});
      }
      var mRip = G3.mat(0xffffff, {roughness:0.5, transparent:true, opacity:0.4}); mRip.depthWrite = false;
      var ripMesh = new THREE.InstancedMesh(U.disc, mRip, RN); ripMesh.frustumCulled = false; ripMesh.renderOrder = 4; group.add(ripMesh);
      anim.rip = rip; anim.ripMesh = ripMesh; anim.ripMat = mRip;

      // ── 물 충돌 (해안에서 약간 안쪽에서 막는다) ──
      if(COLL){
        COLL.water(function(x,z){ return x > xs(z) - 0.2 && !(window.NORTH_W && z>338 && x>69.5) && !(window.LAYOUT && x>window.LAYOUT.annex.x0); });
        COLL.water(function(x,z){
          if(x < -17 || x > 9 || z < 44 || z > 73) return false;
          var dx = x-IS.x, dz = z-IS.z; if(dx*dx+dz*dz < 9.0) return false;   // 섬은 걸을 수 있다
          return lakeD(x,z) < -0.2; });
        COLL.water(function(x,z){ if(x < -8 || x > 32 || z < 22 || z > 52) return false; return riverD(x,z) < 1.1; });
        if(COLL.bridge) COLL.bridge(68.75, 164.0, 1.25, 9.7);   // 하천 다리 구간(z 155~173) 다리판 사이 폭 0.5m 물 조각(바다 경계선) 정리 — 하천 자체(COL.carve)는 그대로 물
        if(COLL.bridge) COLL.bridge(52.8, 173.1, 15.4, 1.3);   // 같은 모양의 폭 2m 물 조각(z≈172~174, x 38~67)
      }

      G3.scene.add(group);

      // ── 미니맵 ──
      window.MINI_EXTRA = window.MINI_EXTRA || [];
      var ME = window.MINI_EXTRA, sea = 'rgba(120,180,214,0.75)', wat = 'rgba(120,180,214,0.8)', fst = 'rgba(90,150,110,0.55)', frm = 'rgba(222,196,110,0.65)';
      ME.push({px:35, pz:6, r:9, color:sea}); ME.push({px:35, pz:34, r:9, color:sea}); ME.push({px:35, pz:62, r:9, color:sea});
      ME.push({px:-4, pz:58, r:11, color:wat});
      ME.push({px:-1.5, pz:45, r:1.6, color:wat}); ME.push({px:6, pz:38, r:1.6, color:wat}); ME.push({px:16, pz:30, r:1.6, color:wat});
      ME.push({px:0, pz:76, r:7, color:fst}); ME.push({px:-24, pz:2, r:6, color:frm}); ME.push({px:-24, pz:27, r:6, color:frm}); ME.push({px:-24, pz:37, r:5, color:fst});
    },

    update: function(dt, G3){
      T += dt;
      var st = G3.state(), P = st.P, cam = G3.camera;
      // 청크 컬링(거리 + 좌우 시야)
      var hv = Math.tan(cam.fov*PI/360) * cam.aspect * 1.15 + 0.12, cpx = cam.position.x, cpz = cam.position.z;
      for(var i=0;i<chunkArr.length;i++){
        var c = chunkArr[i]; if(window.FPV&&FPV.on){ c.g.visible = Math.hypot(c.mx-P.px, c.mz-P.pz) - c.r < 175; continue; }
        var dz = c.mz - cpz, dx = c.mx - cpx, d = Math.hypot(c.mx-P.px, c.mz-P.pz) - c.r;
        c.g.visible = d < 130 && (dz + c.r) > 0 && (Math.abs(dx) - c.r) < (Math.max(dz,0) + c.r)*hv + 3;
      }
      for(var s=0;s<swayers.length;s++){ var sw = swayers[s]; sw.o.rotation.z = Math.sin(T*sw.spd + sw.ph)*sw.amp; }
      if(lamps.length){
        var n = G3.night(), on = n > 0.4, inten = on ? (0.35 + n*1.05) : 0.1;
        for(var j=0;j<lamps.length;j++) lamps[j].mat.emissiveIntensity = inten;
      }
      // 물 애니메이션
      if(anim.foam){
        anim.foam.position.x = Math.sin(T*0.8)*0.22; anim.foamMat.opacity = 0.45 + 0.2*Math.sin(T*0.8+1);
        for(var w=0; w<anim.waves.length; w++){ var wv = anim.waves[w], u = (T*0.045 + wv.ph) % 1;
          wv.mesh.position.x = 2 + u*13; wv.mat.opacity = 0.5*Math.sin(PI*u); }
        var sh = 0.5 + 0.5*Math.sin(T*0.6);
        anim.lakeMat.color.setRGB(0.97+0.03*sh, 0.98+0.02*sh, 1.0);
        anim.riverMat.opacity = 0.78 + 0.06*Math.sin(T*0.9);
        anim.ripMat.opacity = 0.3 + 0.12*Math.sin(T*1.1);
        var M = anim.mtmp || (anim.mtmp = new THREE.Matrix4()), Q = anim.qtmp || (anim.qtmp = new THREE.Quaternion()), Pp = anim.ptmp || (anim.ptmp = new THREE.Vector3()), Sc = anim.stmp || (anim.stmp = new THREE.Vector3());
        for(var k=0;k<anim.rip.length;k++){ var r = anim.rip[k], ph = Math.sin(T*r.sp + r.ph)*0.5 + 0.5, sc = r.s*(0.4 + 0.9*ph);
          Pp.set(r.x + Math.sin(T*0.2 + r.ph)*0.5, r.y, r.z); Sc.set(sc*1.8, 1, sc*0.5); M.compose(Pp, Q, Sc); anim.ripMesh.setMatrixAt(k, M); }
        anim.ripMesh.instanceMatrix.needsUpdate = true;
      }
    }
  });
})();

/* ═════════════ 걷는 높이 보정(WALKLIFT) ═════════════
 * 문제: 캐릭터 발은 GH(x,z)(=게임 로직 높이)에 놓이는데, 실제로 화면에 그려지는 바닥(신시가지 땅판 0.13, 옛 마을 풀/도로 판,
 *       다리 상판 0.3~0.45, 공원 판 …)은 그보다 높아서 다리·하반신이 바닥에 묻혀 보였다.
 * 해법: 모든 모듈이 build 를 마친 뒤(첫 update) 씬의 '걸을 수 있는 넓은 윗면'(도로·보도·땅판·다리 상판·공원 판)만 골라
 *       1m 격자에 최고 높이로 굽고(프레임당 시간 예산으로 나눠서), GH 를 한 번 감싸 (그 높이 − 기존 GH) 만큼 더한다.
 *       → 플레이어·NPC·차·카메라가 모두 렌더된 지면을 그대로 따른다(단일 진실 소스 = 렌더 메시).
 *       다른 파일(layout*·citynet 등)이 바닥 높이를 바꿔도 자동으로 따라간다. 단차는 완만한 경사로(≤0.4)로 번지게 한다. */
(function(){
'use strict';
if(!window.G3||!window.THREE) return;
var T=window.THREE, CS=1.0, X0=-340, Z0=-60, NX=Math.ceil((1480-X0)/CS), NZ=Math.ceil((1120-Z0)/CS);
var ROOTS=/^(layout_annex|citynet|layout_roads|worldfix|northland|bigmap|hangang|dongtan|suwon|seoul|terrain_more|terrain|landmarks_world|bld_kit|buildings|annex_.*)$/;
var PROPY=/^(terrain_more|terrain|landmarks_world|seoul|suwon|dongtan|hangang|bigmap|bld_kit|buildings)$/, SKIP=/(water|sea|lake|pond|rail|fence|wall|curb|roof|cave)/i, MAXD=1.0, MIND=0.02, SLOPE=0.9;
var S=null, G0=null, L=null, state=0, tasks=null, ti=0, tj=0, stat={meshes:0,tris:0,cells:0,ms:0,max:0};
function cellOf(x,z){ var i=Math.floor((x-X0)/CS), j=Math.floor((z-Z0)/CS); return (i<0||j<0||i>=NX||j>=NZ)?-1:j*NX+i; }
var LG=null, LW=0;   // 4칸(4m) 간격 격자의 GH: 네 모서리가 거의 같은(평평한) 곳은 보간값을 쓰고, 아니면 정확히 계산 → GH 호출 수 대폭 감소
function lg(i,j){ var k=j*LW+i, v=LG[k]; if(v!==v) v=LG[k]=window.GH_PRE(X0+(i*4+0.5)*CS, Z0+(j*4+0.5)*CS); return v; }
function g0at(c){ var v=G0[c]; if(v!==v){ var i=c%NX, j=(c-i)/NX, i0=i>>2, j0=j>>2, a=lg(i0,j0), b=lg(i0+1,j0), d=lg(i0,j0+1), e=lg(i0+1,j0+1), mx=Math.max(a,b,d,e), mn=Math.min(a,b,d,e);
    if(mx-mn<0.004) v=(a+b+d+e)*0.25; else v=window.GH_PRE(X0+(i+0.5)*CS, Z0+(j+0.5)*CS); G0[c]=v; } return v; }
var curMax=MAXD, A=new T.Vector3(), B=new T.Vector3(), C=new T.Vector3(), E1=new T.Vector3(), E2=new T.Vector3(), NN=new T.Vector3();
// 삼각형이 덮는 격자 '중심점'에서 표면 높이를 구해, 기존 GH 보다 MIND~MAXD 만큼 높은 칸에 (표면−GH)의 최댓값을 남긴다
function tri(a,b,c,dbl){
  E1.subVectors(b,a); E2.subVectors(c,a); NN.crossVectors(E1,E2); var ar=NN.length()*0.5; if(ar<1.0) return; NN.normalize();
  if(dbl? Math.abs(NN.y)<0.7 : NN.y<0.7) return;
  var l1=a.distanceTo(b), l2=b.distanceTo(c), l3=c.distanceTo(a), lm=Math.max(l1,l2,l3); if(2*ar/lm<0.5) return; stat.tris++;
  var i0=Math.max(0,Math.floor((Math.min(a.x,b.x,c.x)-X0)/CS-0.5)), i1=Math.min(NX-1,Math.ceil((Math.max(a.x,b.x,c.x)-X0)/CS-0.5)),
      j0=Math.max(0,Math.floor((Math.min(a.z,b.z,c.z)-Z0)/CS-0.5)), j1=Math.min(NZ-1,Math.ceil((Math.max(a.z,b.z,c.z)-Z0)/CS-0.5));
  var den=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z); if(Math.abs(den)<1e-9) return; var eps=-1e-4;
  for(var j=j0;j<=j1;j++){ var pz=Z0+(j+0.5)*CS; for(var i=i0;i<=i1;i++){ var px=X0+(i+0.5)*CS;
    var w1=((b.z-c.z)*(px-c.x)+(c.x-b.x)*(pz-c.z))/den, w2=((c.z-a.z)*(px-c.x)+(a.x-c.x)*(pz-c.z))/den, w3=1-w1-w2;
    if(w1<eps||w2<eps||w3<eps) continue;
    var y=a.y*w1+b.y*w2+c.y*w3, k=j*NX+i, d=y-g0at(k); if(d<MIND||d>curMax) continue; if(d>S[k]) S[k]=d; } }
}
function meshTask(m){
  var g=m.geometry, pos=g.attributes&&g.attributes.position; if(!pos) return null; var idx=g.index, n=idx?idx.count:pos.count, dbl=m.material&&m.material.side===T.DoubleSide;
  return {m:m,pos:pos,idx:idx,n:n,dbl:dbl,k:0,mx:MAXD}; }
function collect(){
  var G=window.G3; G.scene.updateMatrixWorld(true); tasks=[];
  G.scene.traverse(function(o){ if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.geometry) return; var mt=o.material; if(!mt||Array.isArray(mt)) { if(!mt) return; mt=mt[0]; }
    if(mt.transparent&&mt.opacity<0.99) return; if(SKIP.test(o.name||'')) return;
    var q=o, root=null, nm=[]; while(q&&q.parent){ if(q.parent.type==='Scene'){ root=q; break; } q=q.parent; } if(!root) return; if(!ROOTS.test(root.name||'')) return;
    var t=meshTask(o); if(t){ if(PROPY.test(root.name||'')) t.mx=0.5; tasks.push(t); stat.meshes++; } });
}
function work(ms){
  var t0=performance.now();
  while(ti<tasks.length){ var t=tasks[ti], pos=t.pos, idx=t.idx, M=t.m.matrixWorld; curMax=t.mx;
    while(t.k<t.n){ var a=idx?idx.getX(t.k):t.k, b=idx?idx.getX(t.k+1):t.k+1, c=idx?idx.getX(t.k+2):t.k+2; t.k+=3;
      A.fromBufferAttribute(pos,a).applyMatrix4(M); B.fromBufferAttribute(pos,b).applyMatrix4(M); C.fromBufferAttribute(pos,c).applyMatrix4(M); tri(A,B,C,t.dbl);
      if((t.k&63)===0 && performance.now()-t0>ms) return false; }
    ti++; t.pos=null; t.idx=null; if(performance.now()-t0>ms) return false; }
  return true;
}
function finish(){
  var n=NX*NZ, c, i, j, mx=0; L=new Float32Array(n);
  for(c=0;c<n;c++){ if(S[c]>-1e8){ L[c]=S[c]; stat.cells++; } }
  // 단차를 완만한 경사로로 번지게(2패스 챔퍼): 이웃 − SLOPE·거리
  var s1=SLOPE*CS, s2=SLOPE*CS*1.4142;
  for(j=0;j<NZ;j++) for(i=0;i<NX;i++){ c=j*NX+i; var v=L[c];
    if(i>0&&L[c-1]-s1>v) v=L[c-1]-s1; if(j>0){ if(L[c-NX]-s1>v) v=L[c-NX]-s1; if(i>0&&L[c-NX-1]-s2>v) v=L[c-NX-1]-s2; if(i<NX-1&&L[c-NX+1]-s2>v) v=L[c-NX+1]-s2; } L[c]=v; }
  for(j=NZ-1;j>=0;j--) for(i=NX-1;i>=0;i--){ c=j*NX+i; var w=L[c];
    if(i<NX-1&&L[c+1]-s1>w) w=L[c+1]-s1; if(j<NZ-1){ if(L[c+NX]-s1>w) w=L[c+NX]-s1; if(i<NX-1&&L[c+NX+1]-s2>w) w=L[c+NX+1]-s2; if(i>0&&L[c+NX-1]-s2>w) w=L[c+NX-1]-s2; } L[c]=w; if(w>mx) mx=w; }
  /* 차도 안에 남은 작은 발판 높이(옛 소품·난간 자국)는 차가 덜컥거리게 하므로 지운다. 높은 구조물(.8m 이상)은 그대로 */
  stat.roadClear=0; (window.ROADS2||[]).concat(window.ROADS||[]).forEach(function(r){ if(!r.pts) return; var W=r.w/2-.2, TOP=.8; for(var p=1;p<r.pts.length;p++){ var a=r.pts[p-1], b=r.pts[p], l=Math.hypot(b[0]-a[0],b[1]-a[1]), m=Math.max(1,Math.ceil(l/(CS*.7))), tx=(b[0]-a[0])/(l||1), tz=(b[1]-a[1])/(l||1); for(var q=0;q<=m;q++) for(var f=-W;f<=W;f+=CS*.7){ var ii=Math.floor((a[0]+tx*l*q/m-tz*f-X0)/CS), jj=Math.floor((a[1]+tz*l*q/m+tx*f-Z0)/CS); if(ii<0||jj<0||ii>=NX||jj>=NZ) continue; var cc=jj*NX+ii; if(L[cc]>.02&&L[cc]<TOP){ L[cc]=0; stat.roadClear++; } } } });
  stat.max=mx; S=null; G0=null; LG=null; state=3; window.WALKLIFT.ready=true;
}
function lift(x,z){
  if(!L) return 0; var fx=(x-X0)/CS-0.5, fz=(z-Z0)/CS-0.5, i=Math.floor(fx), j=Math.floor(fz); if(i<0||j<0||i>=NX-1||j>=NZ-1) return 0;
  var u=fx-i, v=fz-j, c=j*NX+i; return (L[c]*(1-u)+L[c+1]*u)*(1-v)+(L[c+NX]*(1-u)+L[c+NX+1]*u)*v;
}
window.WALKLIFT={ lift:lift, ready:false, stat:stat, off:false };
function step(budget){
  if(state===3||window.WALKLIFT.off) return; var t0=performance.now();
  if(state===0){ if(!window.GH) return; window.GH_PRE=window.GH; var pre=window.GH_PRE;
    S=new Float32Array(NX*NZ); S.fill(-1e9); G0=new Float32Array(NX*NZ); G0.fill(NaN); LW=(NX>>2)+3; LG=new Float32Array(LW*((NZ>>2)+3)); LG.fill(NaN);
    window.GH=function(x,z){ return pre(x,z)+lift(x,z); }; window.GH.__wl=1; state=1; collect(); stat.ms+=performance.now()-t0; return; }
  if(state===1){ if(work(budget)){ state=2; } stat.ms+=performance.now()-t0; return; }
  if(state===2){ finish(); stat.ms+=performance.now()-t0; }
}
// 첫 update 이후에는 프레임 속도와 무관하게 타이머로도 구워, 로딩 오버레이가 걷히기 전에 끝나게 한다(WALKLIFT.ready 로 확인 가능)
function pump(){ if(state===3||window.WALKLIFT.off) return; step(30); if(state!==3) setTimeout(pump,0); }
var pumping=false;
window.G3.register('walklift',{ update:function(dt){ step(40); if(!pumping&&state>=1&&state<3){ pumping=true; setTimeout(pump,0); } } });
})();
