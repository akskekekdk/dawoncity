/* collide.js — 월드 충돌/출입구 레지스트리 (전역 COL). engine/모듈보다 먼저 로드된다.
 * 좌표는 월드(x,z). 모듈이 build()에서 등록하고, index.html 의 이동 로직이 COL.move 로 사용한다.
 *
 *  COL.circle(x,z,r)           둥근 고체(나무 몸통, 바위, 가로등, 분수 …)
 *  COL.box(x,z,hw,hd)          축정렬 사각 고체(건물 외곽, 울타리 …). hw/hd = 반폭/반깊이
 *  COL.fence(x1,z1,x2,z2,t)    선분형 고체(울타리·담장). t = 두께(기본 0.25)
 *  COL.water(fn)               fn(x,z)=true 면 물(걸을 수 없음). 바다/호수/강
 *  COL.bridge(x,z,hw,hd)       물 위라도 걸을 수 있는 사각 영역(다리·부두)
 *  COL.door({id,room,x,z,r})   출입구. 플레이어가 (x,z) 반경 r 안에 들어오면 room 으로 입장
 *  COL.count()                 등록 수(디버그)
 */
(function(){
  var CELL=4, grid={}, waters=[], bridges=[], doors=[], n=0;
  function key(i,j){ return (i+256)*1024+(j+256); }
  function put(s,x0,x1,z0,z1){
    var i0=Math.floor(x0/CELL), i1=Math.floor(x1/CELL), j0=Math.floor(z0/CELL), j1=Math.floor(z1/CELL);
    for(var i=i0;i<=i1;i++) for(var j=j0;j<=j1;j++){ var k=key(i,j); (grid[k]||(grid[k]=[])).push(s); }
    n++;
  }
  function clamp(v,a,b){ return v<a?a:(v>b?b:v); }

  // 한 점(반지름 r)을 모든 고체 밖으로 밀어낸다.
  function resolve(x,z,r){
    for(var it=0; it<2; it++){
      var i0=Math.floor((x-r-1)/CELL), i1=Math.floor((x+r+1)/CELL), j0=Math.floor((z-r-1)/CELL), j1=Math.floor((z+r+1)/CELL);
      for(var i=i0;i<=i1;i++) for(var j=j0;j<=j1;j++){
        var list=grid[key(i,j)]; if(!list) continue;
        for(var q=0;q<list.length;q++){ var s=list[q]; if(s.dead) continue;
          if(s.t===0){ // circle
            var dx=x-s.x, dz=z-s.z, d=Math.sqrt(dx*dx+dz*dz), m=s.r+r;
            if(d<m){ if(d<1e-5){ dx=1; dz=0; d=1; } var k=(m-d)/d; x+=dx*k; z+=dz*k; }
          } else if(s.t===1){ // box
            var cx=clamp(x,s.x-s.hw,s.x+s.hw), cz=clamp(z,s.z-s.hd,s.z+s.hd);
            var ex=x-cx, ez=z-cz, dd=Math.sqrt(ex*ex+ez*ez);
            if(dd<r){
              if(dd>1e-5){ var kk=(r-dd)/dd; x+=ex*kk; z+=ez*kk; }
              else { // 박스 안쪽: 가장 가까운 면으로
                var px=s.hw-Math.abs(x-s.x), pz=s.hd-Math.abs(z-s.z);
                if(px<pz) x+=(x>=s.x?1:-1)*(px+r); else z+=(z>=s.z?1:-1)*(pz+r);
              }
            }
          } else { // fence segment
            var ax=s.x1, az=s.z1, bx=s.x2-s.x1, bz=s.z2-s.z1, L2=bx*bx+bz*bz||1e-9;
            var tt=clamp(((x-ax)*bx+(z-az)*bz)/L2,0,1), qx=ax+bx*tt, qz=az+bz*tt;
            var fx=x-qx, fz=z-qz, fd=Math.sqrt(fx*fx+fz*fz), mm=s.th+r;
            if(fd<mm){ if(fd<1e-5){ fx=-bz; fz=bx; fd=Math.sqrt(fx*fx+fz*fz)||1; } var k2=(mm-fd)/fd; x+=fx*k2; z+=fz*k2; }
          }
        }
      }
    }
    return [x,z];
  }

  function onBridge(x,z){
    var i,b; for(i=0;i<bigB.length;i++){ b=bigB[i]; if(Math.abs(x-b.x)<=b.hw && Math.abs(z-b.z)<=b.hd) return true; }
    var l=bGrid[key(Math.floor(x/BC),Math.floor(z/BC))]; if(l) for(i=0;i<l.length;i++){ b=l[i]; if(Math.abs(x-b.x)<=b.hw && Math.abs(z-b.z)<=b.hd) return true; }
    return false;
  }
  /* 다리·부두 격자 색인(로딩 중 수백만 번 불린다). 아주 넓은 영역은 따로 훑는다 */
  var BC=16, bGrid={}, bigB=[];
  function addBridge(b){ bridges.push(b); var i0=Math.floor((b.x-b.hw)/BC), i1=Math.floor((b.x+b.hw)/BC), j0=Math.floor((b.z-b.hd)/BC), j1=Math.floor((b.z+b.hd)/BC); if(!((i1-i0+1)*(j1-j0+1)<=600)){ bigB.push(b); return; } for(var i=i0;i<=i1;i++) for(var j=j0;j<=j1;j++){ var k=key(i,j); (bGrid[k]||(bGrid[k]=[])).push(b); } }
  var _over=null;
  var carves=[];   // 다리/섬 사각 영역 위라도 물로 취급하는 하천(COL.carve) — 동쪽 평원처럼 바다 위 '땅'에 하천을 팔 때 사용
  var _fix=null;   // 화면과 어긋난 물 판정을 바로잡는 마지막 규칙(waterfix.js). undefined = 원래 규칙대로
  function inWater0(x,z){
    if(_fix){ var fx=_fix(x,z); if(fx!==undefined) return fx; }
    for(var ci=0;ci<carves.length;ci++){ if(carves[ci](x,z)) return true; }
    if(waters.length===0) return false;
    if(onBridge(x,z)) return false;
    if(_over){ var ov=_over(x,z); if(ov!==undefined) return ov; }
    for(var i=0;i<waters.length;i++){ if(waters[i](x,z)) return true; }
    return false;
  }

  // 물 판정이 true 여도 그 자리의 걷는 높이(GH)가 물면(0.14)보다 0.3m 이상 높으면(산·언덕이 바다/호수 가장자리를 덮은 곳) 땅이다 → 산비탈에서 수영으로 잘못 전환·묻힘 방지
  function inWater(x,z){ var w=inWater0(x,z); if(w&&window.GH){ var g=window.GH(x,z); if(g>0.3) return false; } return w; }
  window.COL={
    circle:function(x,z,r){ var s={t:0,x:x,z:z,r:r}; put(s, x-r,x+r,z-r,z+r); return s; },
    box:function(x,z,hw,hd){ var s={t:1,x:x,z:z,hw:hw,hd:hd}; put(s, x-hw,x+hw,z-hd,z+hd); return s; },
    fence:function(x1,z1,x2,z2,t){ t=(t==null?0.25:t); put({t:2,x1:x1,z1:z1,x2:x2,z2:z2,th:t}, Math.min(x1,x2)-t,Math.max(x1,x2)+t,Math.min(z1,z2)-t,Math.max(z1,z2)+t); },
    water:function(fn){ waters.push(fn); },
    overrideWater:function(fn){ _over=fn; },
    fixWater:function(fn){ _fix=fn; },
    fixWaterAdd:function(fn){ var o=_fix; _fix=function(x,z){ var v=fn(x,z); return v!==undefined?v:o?o(x,z):undefined; }; },   /* 앞선 규칙보다 먼저 본다. undefined = 앞선 규칙대로 */
    carve:function(fn){ carves.push(fn); },
    rawWater:function(x,z){ for(var i=0;i<waters.length;i++){ if(waters[i](x,z)) return true; } return false; },
    bridge:function(x,z,hw,hd){ addBridge({x:x,z:z,hw:hw,hd:hd}); },
    door:function(d){ doors.push(d); },
    doors:function(){ return doors; },
    inWater:inWater,
    rawWet:inWater0,
    onBridge:onBridge,   // 다리·부두 사각 영역 안인지(하천 배치가 기존 다리를 피하는 데 사용)
    resolve:resolve,
    // (ox,oz)→(nx,nz) 이동을 고체/물에 맞게 보정해 [x,z] 반환(벽 따라 미끄러짐)
    dyn:[],   // 움직이는 둥근 고체 [{x,z,r,id}] (NPC 등) — 플레이어/차가 투과하지 못함
    move:function(ox,oz,nx,nz,r,opt){
      var p=resolve(nx,nz,r), x=p[0], z=p[1];
      if(window.GH){ // 너무 가파른 비탈은 못 오름(미끄러짐)
        var d0=Math.hypot(x-ox,z-oz), h0=GH(ox,oz), lim=1.25*d0+0.03;
        if(Math.abs(GH(x,z)-h0)>lim){ if(Math.abs(GH(x,oz)-h0)<=1.25*Math.abs(x-ox)+0.03) z=oz; else if(Math.abs(GH(ox,z)-h0)<=1.25*Math.abs(z-oz)+0.03) x=ox; else { x=ox; z=oz; } } }
      { var D=COL.dyn; for(var q=0;q<D.length;q++){ var c=D[q]; if(c.skip) continue; if(opt&&opt.nodyn&&!c.hard) continue; var dx=x-c.x, dz=z-c.z, m=c.r+r, dd=dx*dx+dz*dz;
        if(dd<m*m){ var d=Math.sqrt(dd); if(d<1e-5){ dx=ox-c.x; dz=oz-c.z; d=Math.sqrt(dx*dx+dz*dz)||1; } var k=(m-d)/d; x+=dx*k; z+=dz*k; } } }
      if(!(opt&&opt.swim)&&inWater(x,z)){
        if(!inWater(x,oz)) z=oz; else if(!inWater(ox,z)) x=ox; else { x=ox; z=oz; }
        p=resolve(x,z,r); x=p[0]; z=p[1];
      }
      return [x,z];
    },
    doorAt:function(x,z){
      for(var i=0;i<doors.length;i++){ var d=doors[i]; if(d.dead||d.closed) continue; var dx=x-d.x, dz=z-d.z; if(dx*dx+dz*dz<d.r*d.r) return d; }
      return null;
    },
    _at:function(x,z,r){ var l=grid[key(Math.floor(x/CELL),Math.floor(z/CELL))]||[]; return l.filter(function(s){ if(s.dead) return false; if(s.t===0) return Math.hypot(x-s.x,z-s.z)<s.r+r; if(s.t===1) return Math.abs(x-s.x)<s.hw+r&&Math.abs(z-s.z)<s.hd+r; return false; }); },   // 디버그
    count:function(){ return {solids:n, waters:waters.length, bridges:bridges.length, doors:doors.length}; }
  };
})();
