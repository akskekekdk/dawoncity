/* worldext.js — 땅 4배 확장 + 오를 수 있는 산/호수/숲  (조사 서브에이전트 지형 보고서 반영)
 * - window.GH(x,z): 걷는 높이(기존 언덕 GH_BASE + 새 산). 플레이어/차/NPC/카메라가 이 높이를 따라감.
 * - 산: 둥근 돔 + 3단 테라스 색띠(잔디→바위벽→눈), 비탈이 완만해 걸어서 정상까지 오름. 가파른 테두리는 COL.move 가 막음.
 * - 호수는 COL.water 로 입수 금지, 모래 해안 띠. 숲 나무는 줄기마다 COL.circle.
 * 팔레트(조사): 잔디 #8FD16B/#6DBE57, 절벽 #9B7B5A, 모래 #F2E3A8, 물 #7FD6E8/#3FA9D6, 눈 #EEF3F8.
 */
(function(){
  var PI=Math.PI;
  // ── 새 산 목록(영역 확장부) [x,z,rx,rz,h] ──
  var MT=[
    // 북서쪽 산악 지역 (x -68..-8, z 175..338)
    [-34,215,22,18,12],[-30,265,28,22,17],[-46,305,20,18,13],[-54,248,12,10,8],[-16,322,16,12,9],
    // 서쪽 가장자리
    [-60,150,12,14,9],[-62,185,12,12,7],
    // 남쪽 낮은 언덕
    [-50,-8,12,6,3.2],[50,-6,12,6,3],
    // 다양한 지형: 사막 사구 · 붉은 메사(고원) · 화산 · 계단식 논밭   [x,z,rx,rz,h,종류]  종류 2=사구 1=메사 4=화산 3=계단밭
    [-56,28,12,22,4.2,2],[-52,64,10,14,3.6,2],[-56,84,11,13,5.5,1],[-62,108,7,9,7.5,4],[-12,296,11,11,5.4,3],[-40,330,10,8,4.8,1]
  ];
  // 호수 [x,z,r] — 산 위 작은 연못(동탄 호수공원·여수 바다는 각 지역 모듈이 만든다)
  var LK=[[-6,236,8],[-30,168,8]];
  var ext=MT.map(function(a){ return {x:a[0],z:a[1],rx:a[2],rz:a[3],h:a[4],t:a[5]||0}; });
  // 코사인 종 모양: 가장자리 경사 0 → 완만하게 걸어 올라감(최대 경사 ≈ 1.57·h/R)
  function eh(x,z){ var hh=0; for(var i=0;i<ext.length;i++){ var H=ext[i], dx=(x-H.x)/H.rx, dz=(z-H.z)/H.rz, r2=dx*dx+dz*dz;
    if(r2<1){ var v=prof(H,x,z,Math.sqrt(r2)); if(v>hh) hh=v; } } return hh; }
  function sm(a,b,x){ var t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); }
  function prof(H,x,z,t){            // 종류별 높이 곡선(t=0 중심 → 1 가장자리). 가장자리 경사 0 이라 걸어서 오를 수 있음
    var b=0.5*(1+Math.cos(PI*t)), k=H.t;
    if(k===1){ return H.h*(t<0.5?1:0.5*(1+Math.cos(PI*(t-0.5)/0.5))); }                                  // 메사: 평평한 꼭대기
    if(k===2){ return H.h*b*(0.55+0.45*Math.pow(Math.sin(x*0.42+z*0.23),2)); }                             // 사구: 물결 능선
    if(k===3){ var q=b*4, f=Math.floor(q), fr=q-f; return H.h*(f+sm(0.55,1,fr))/4*(b>0.999?1:1); }          // 계단밭: 4단
    if(k===4){ return H.h*(b-0.42*0.5*(1+Math.cos(PI*Math.min(1,t/0.38)))); }                              // 화산: 분화구
    return H.h*b; }
  window.GH=function(x,z){ var b=window.GH_BASE?GH_BASE(x,z):0, e=eh(x,z); return b>e?b:e; };
  window.WORLD_RESERVE=window.WORLD_RESERVE||[];   // 다른 모듈이 [x,z,반경] 을 push 하면 그 둘레엔 숲·꽃·바위를 심지 않음
  window.WORLD_EXT={mountains:ext,lakes:LK};
  function inLake(x,z,m){ for(var i=0;i<LK.length;i++){ var L=LK[i], dx=x-L[0], dz=z-L[1]; if(dx*dx+dz*dz<(L[2]+(m||0))*(L[2]+(m||0))) return true; } return false; }

  var seed=777; function R(){ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }

  G3.register('worldext',{
    build:function(G3){
      var T=G3.THREE, g=new T.Group(); g.name='terrain_ext'; G3.scene.add(g);
      // ── 산 메시: 위쪽 반구, 높이에 따라 정점색(잔디 → 바위 → 눈), 3단 테라스 느낌의 색띠 ──
      var cG1=new T.Color(0x8fd16b), cG2=new T.Color(0x6dbe57), cRock=new T.Color(0x9b7b5a), cRock2=new T.Color(0x7c5f45), cSnow=new T.Color(0xeef3f8), col=new T.Color();
      ext.forEach(function(H,hi){
        var RING=26, SEG=44, pos=[], cs=[], idx=[];
        for(var ri=0;ri<=RING;ri++){ var rr=ri/RING; for(var si=0;si<=SEG;si++){ var an=si/SEG*PI*2, x=H.x+Math.cos(an)*rr*H.rx, z=H.z+Math.sin(an)*rr*H.rz;
            var y=Math.max(0,prof(H,x,z,rr))+0.012, t=Math.max(0,Math.min(1,y/H.h)); pos.push(x,y,z);
            var band=(t*3)%1;
            if(t<0.34) col.copy(cG1).lerp(cG2,Math.sin(x*0.7+z*0.5+hi)*0.5+0.5);
            else if(t<0.7){ col.copy(cG2).lerp(cRock,Math.min(1,(t-0.34)/0.2)); if(band>0.82) col.copy(cRock2); }
            else col.copy(cRock).lerp(cSnow,Math.min(1,(t-0.7)/0.15));
            if(H.h<6 && t>0.6) col.copy(cG1);
            if(H.t===2){ col.setHex(0xe9cf8a).lerp(new T.Color(0xd9b46a),Math.sin(x*0.42+z*0.23)*0.5+0.5); }
            else if(H.t===1){ col.setHex(t>0.97?0xb7d46a:(((Math.floor(y*2.2))%2)?0xc9683f:0xb5532f)); }
            else if(H.t===3){ col.setHex(((Math.floor(t*4.2))%2)?0x86c24d:0xc8b85a); }
            else if(H.t===4){ col.setHex(rr<0.4?0xe0502a:(t>0.5?0x4a3f3a:0x6a5a50)); }
            cs.push(col.r,col.g,col.b); } }
        for(var r3=0;r3<RING;r3++) for(var s3=0;s3<SEG;s3++){ var a0=r3*(SEG+1)+s3, b0=a0+1, c0=a0+SEG+1, d0=c0+1; idx.push(a0,b0,c0, b0,d0,c0); }
        var geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(pos,3)); geo.setAttribute('color',new T.Float32BufferAttribute(cs,3)); geo.setIndex(idx); geo.computeVertexNormals();
        var m=G3.mat(0xffffff,{roughness:0.95}); m.vertexColors=true; m.side=T.DoubleSide;
        g.add(new T.Mesh(geo,m));
      });
      // ── 호수 + 모래 해안 ──
      var wm=G3.mat(0x5fc4e0,{transparent:true,opacity:0.82}), sm=G3.mat(0xf2e3a8);
      LK.forEach(function(L){
        var sand=new T.Mesh(new T.CircleGeometry(L[2]+1.8,36),sm); sand.rotation.x=-PI/2; sand.position.set(L[0],0.02,L[1]); g.add(sand);
        var w=new T.Mesh(new T.CircleGeometry(L[2],36),wm); w.rotation.x=-PI/2; w.position.set(L[0],0.05,L[1]); g.add(w);
        (function(L){ COL.water(function(x,z){ var dx=x-L[0], dz=z-L[1]; return dx*dx+dz*dz<(L[2]-0.4)*(L[2]-0.4); }); })(L);
      });
      // ── 숲(인스턴스) ──
      var trees=[], tries=0;
      function okTree(x,z){
        if(inLake(x,z,2.5)) return false;
        for(var ei=0;ei<ext.length;ei++){ var EH=ext[ei]; if(EH.t){ var ex=(x-EH.x)/EH.rx, ez=(z-EH.z)/EH.rz; if(ex*ex+ez*ez<1.25) return false; } }
        if(Math.abs(x)<34 && z>-9 && z<172) return false;          // 기존 마을 구역은 그대로
        if(x>6 && z>176) return false;                               // 여수 구역(바다·항구·포차거리)
        if(x>32 && z>80 && z<176) return false;                     // 동탄 구역(호수공원)
        var RS=window.WORLD_RESERVE||[]; for(var ri=0;ri<RS.length;ri++){ var r=RS[ri], rx=x-r[0], rz=z-r[1]; if(rx*rx+rz*rz<r[2]*r[2]) return false; }
        if(x<-67||x>67||z<-15||z>338) return false;
        for(var i=0;i<trees.length;i++){ var t=trees[i], dx=x-t[0], dz=z-t[1]; if(dx*dx+dz*dz<12) return false; }
        return true;
      }
      while(trees.length<340 && tries<14000){ tries++;
        var x=-66+R()*132, z=-14+R()*350;
        var gh=GH(x,z); if(gh>9) continue;                          // 높은 곳은 눈 덮인 민둥산
        // 숲 밀도: 산자락·북쪽에서 짙게
        if(z<172 && R()<0.8) continue;
        if(!okTree(x,z)) continue; trees.push([x,z,gh,0.8+R()*0.7,R()<0.3?1:0]); }
      var n=trees.length;
      var trunkG=new T.CylinderGeometry(0.12,0.17,1,6), c1=new T.ConeGeometry(0.85,1.5,7), c2=new T.ConeGeometry(0.62,1.2,7);
      var trunk=new T.InstancedMesh(trunkG,G3.mat(0x8a5e3c),n), top1=new T.InstancedMesh(c1,G3.mat(0x4caf50),n), top2=new T.InstancedMesh(c2,G3.mat(0x5cbc5c),n);
      var d=new T.Object3D(), cc=new T.Color();
      trees.forEach(function(t,i){ var s=t[3], y=t[2];
        d.rotation.set(0,i,0); d.scale.set(s,s*0.9,s); d.position.set(t[0],y+0.45*s,t[1]); d.updateMatrix(); trunk.setMatrixAt(i,d.matrix);
        d.scale.set(s,s,s); d.position.set(t[0],y+1.5*s,t[1]); d.updateMatrix(); top1.setMatrixAt(i,d.matrix);
        d.position.set(t[0],y+2.25*s,t[1]); d.updateMatrix(); top2.setMatrixAt(i,d.matrix);
        if(t[4]){ top1.setColorAt(i,cc.setHex(0xd9b050)); top2.setColorAt(i,cc.setHex(0xe8c868)); } else { top1.setColorAt(i,cc.setHex(0x4caf50).offsetHSL(0,0,(R()-0.5)*0.08)); top2.setColorAt(i,cc.setHex(0x5cbc5c).offsetHSL(0,0,(R()-0.5)*0.08)); }
        COL.circle(t[0],t[1],0.28*s); });
      [trunk,top1,top2].forEach(function(m){ m.frustumCulled=false; g.add(m); });
      // ── 꽃밭/바위 ──
      var fl=new T.InstancedMesh(new T.SphereGeometry(0.16,6,5),G3.mat(0xffffff),320), rk=new T.InstancedMesh(new T.DodecahedronGeometry(0.45,0),G3.mat(0xa8a49a,{flat:true}),90);
      var fc=[0xe85d75,0xf7d44c,0xf5a3c7,0xffffff,0xb99be0], fi=0, ri=0, q=0;
      while((fi<320||ri<90) && q<8000){ q++; var x2=-66+R()*132, z2=-14+R()*350; if(Math.abs(x2)<34&&z2>-9&&z2<172) continue; if((x2>6&&z2>176)||(x2>32&&z2>80&&z2<176)) continue; if(inLake(x2,z2,1.2)) continue;
        var y2=GH(x2,z2);
        if(fi<320 && y2<3 && R()<0.8){ d.rotation.set(0,0,0); d.scale.set(1,0.8,1); d.position.set(x2,y2+0.12,z2); d.updateMatrix(); fl.setMatrixAt(fi,d.matrix); fl.setColorAt(fi,cc.setHex(fc[fi%5])); fi++; }
        else if(ri<90){ var s2=0.6+R()*1.2; d.rotation.set(R(),R()*6,R()); d.scale.set(s2,s2*0.8,s2); d.position.set(x2,y2+0.2*s2,z2); d.updateMatrix(); rk.setMatrixAt(ri,d.matrix); COL.circle(x2,z2,0.4*s2); ri++; } }
      fl.count=fi; rk.count=ri; [fl,rk].forEach(function(m){ m.frustumCulled=false; g.add(m); });
      // ── 정상 깃발(오르는 재미) ──
      ext.forEach(function(H){ if(H.h<12||H.t) return; var f=new T.Group(); f.position.set(H.x,H.h*1.0,H.z);
        var pole=new T.Mesh(new T.CylinderGeometry(0.05,0.05,2.2,6),G3.mat(0xdddddd)); pole.position.y=1.1; f.add(pole);
        var flag=new T.Mesh(new T.PlaneGeometry(0.9,0.55),G3.mat(0xe85d75)); flag.material.side=T.DoubleSide; flag.position.set(0.45,1.95,0); f.add(flag); g.add(f); });
    }
  });
})();
