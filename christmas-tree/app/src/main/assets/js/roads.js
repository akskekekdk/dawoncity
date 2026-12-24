/* roads.js — 확장 지역을 잇는 도로망 (아스팔트 + 중앙선 + 갓길). 막히는 구간(건물·물)은 자동으로 비워 둠. */
(function(){
  // 도로 중심선 [x,z] 목록
  var ROADS=[
    {w:4.2, pts:[[-3,172],[-2,190],[-2,214],[8,232],[16,250],[20,272],[22,296],[22,336]]},          // 중앙 간선: 신도시 → DSR → 여수
    {w:3.6, pts:[[36,86],[36,110],[35,134],[35,158],[34,174],[28,184]]},                             // 동탄 호수공원 서쪽 도로
    {w:3.6, pts:[[-3,172],[16,176],[34,176]]},                                                       // 동서 연결로
    {w:3.4, pts:[[-34,175],[-24,196],[-20,216],[-14,236],[-2,240],[8,232]]},                         // 산악 지대 → 간선
    {w:3.2, pts:[[22,252],[34,258],[42,262]]},                                                       // 여수 항구 진입로
    {w:3.6, pts:[[-38,-10],[-38,40],[-38,100],[-38,150],[-36,172],[-34,175]]},                       // 서쪽 외곽도로
    {w:3.6, pts:[[-38,-12],[-10,-12],[20,-12],[30,-10]]},                                              // 남쪽 외곽도로
    {w:3.2, pts:[[-46,118],[-40,150],[-30,168],[-34,175]]}                                           // 연구실 방면
  ];
  window.WORLD_RESERVE=window.WORLD_RESERVE||[];
  ROADS.forEach(function(r){ var P=r.pts; for(var i=0;i<P.length-1;i++){ var a=P[i], b=P[i+1], L=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.max(1,Math.ceil(L/3)); for(var k=0;k<=n;k++){ var f=k/n; WORLD_RESERVE.push([a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f, r.w*0.5+1.4]); } } });
  window.ROADS=ROADS;
  function gy(x,z){ return window.GH?GH(x,z):0; }
  G3.register('roads',{
    build:function(G3){
      var T=G3.THREE, g=new T.Group(); g.name='roads'; G3.scene.add(g);
      var asphalt=G3.mat(0x585b63,{roughness:0.95}), lineM=G3.mat(0xf4e27a,{roughness:0.8}), edgeM=G3.mat(0xe8e8e8,{roughness:0.8});
      function blocked(x,z){
        if(Math.hypot(x+6,z-236)<9||Math.hypot(x+30,z-168)<9) return false;   // 배치 뒤 걷어 낼 못 두 곳(streetfill.js pools): 길은 이어 둔다
        return !!(window.COL&&COL.inWater&&COL.inWater(x,z));   // 물 위만 비운다(예전에는 덤불 하나에도 길이 끊겼다)
      }
      function ribbon(pts,off,hw,y,m){   // pts: [[x,z,ok]], 중심선에서 off 만큼 옆, 폭 hw
        var pos=[], idx=[], n=pts.length;
        for(var i=0;i<n;i++){ var a=pts[Math.max(0,i-1)], b=pts[Math.min(n-1,i+1)], dx=b[0]-a[0], dz=b[1]-a[1], l=Math.hypot(dx,dz)||1, nx=-dz/l, nz=dx/l, cx=pts[i][0]+nx*off, cz=pts[i][1]+nz*off;
          pos.push(cx+nx*hw,gy(cx+nx*hw,cz+nz*hw)+y,cz+nz*hw, cx-nx*hw,gy(cx-nx*hw,cz-nz*hw)+y,cz-nz*hw); }
        for(i=0;i<n-1;i++){ if(!pts[i][2]||!pts[i+1][2]) continue; var q=i*2; idx.push(q,q+1,q+2, q+1,q+3,q+2); }
        var geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(pos,3)); geo.setIndex(idx); geo.computeVertexNormals();
        var mesh=new T.Mesh(geo,m); mesh.material.side=T.DoubleSide; mesh.frustumCulled=false; g.add(mesh); return mesh; }
      ROADS.forEach(function(r){
        var S=[], P=r.pts;
        for(var i=0;i<P.length-1;i++){ var a=P[i], b=P[i+1], L=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.max(1,Math.ceil(L/1.2)); for(var k=(i?1:0);k<=n;k++){ var f=k/n, x=a[0]+(b[0]-a[0])*f, z=a[1]+(b[1]-a[1])*f; S.push([x,z,!blocked(x,z)]); } }
        /* 꺾인 점을 반경 몇 m 의 둥근 굽이로 편다(원래 선에서 1.1m 넘게는 벗어나지 않는다) */
        for(var it=0;it<16;it++){ var Q=S.map(function(q){ return [q[0],q[1],q[2],q[3]||q]; }); for(i=1;i<S.length-1;i++){ var o=Q[i][3], nx=(S[i-1][0]+S[i][0]*2+S[i+1][0])/4, nz=(S[i-1][1]+S[i][1]*2+S[i+1][1])/4; if(Math.hypot(nx-o[0],nz-o[1])<1.1){ Q[i][0]=nx; Q[i][1]=nz; } } S=Q; }
        ribbon(S,0,r.w/2,0.045,asphalt);
        /* 연구실 길 끝은 서쪽 외곽도로와 나란히 붙는다: 사이 틈을 메워 한 길로 만들고 겹치는 구간의 선은 긋지 않는다 */
        if(r===ROADS[7]){ var J=[]; for(i=0;i<=15;i++) J.push([-35.4+Math.sin(i/15*Math.PI)*1.6,155+i*1.25,true]); ribbon(J,0,1.9,0.045,asphalt); S=S.filter(function(q){ return q[1]<139; }); }
        ribbon(S,r.w/2-0.28,0.07,0.06,edgeM); ribbon(S,-r.w/2+0.28,0.07,0.06,edgeM);
        // 점선 중앙선
        for(i=0;i<S.length-3;i+=4){ ribbon(S.slice(i,i+3),0,0.06,0.065,lineM); }
      });
    }
  });
})();
