/* lm_r2.js — 명소 2라운드: 🇰🇷 자연·성곽·마을 (성산일출봉+돌하르방 · 수원화성 팔달문 · 독도 · 울산바위 · 감천문화마을) */
(function(){
'use strict'; if(!window.LM) return;
var PI=Math.PI, T=LM.T, box=LM.box, cyl=LM.cyl, cone=LM.cone, sph=LM.sph;
G3.register('lm_r2',{ build:function(G){ if(!LM.ready) return;
  /* 🌋 제주 성산일출봉 + 돌하르방 */
  LM.site(G,{id:'seongsan',name:'성산일출봉·돌하르방',emoji:'🌋',pin:'🌋 성산일출봉',fact:'제주의 수성 화산 분화구, 유네스코 세계자연유산',hw:9,hd:8,seed:61,r:7,
    collide:[[0,0,6.2],[-7.5,-6,0.7],[7.5,-6,0.7]],
    build:function(g){ var ring=new T.Mesh(new T.CylinderGeometry(5.2,7.6,5.8,18,3,true),LM.M(0x6f8f4f,{side:T.DoubleSide})); ring.position.y=2.9; g.add(ring);
      for(var i=0;i<18;i++){ var a=i/18*PI*2, h=1.7+((i*37)%5)*0.35; var c=new T.Mesh(new T.ConeGeometry(1.35,h,5),LM.M(i%3?0x7a9a58:0x62854a)); c.position.set(Math.cos(a)*4.9,h/2+4.9,Math.sin(a)*4.9); c.rotation.y=a; c.scale.set(1,1,1.3); g.add(c); }
      cyl(g,4.6,4.8,0.3,0x8aa45a,0,5.4,0,18); cyl(g,3.8,3.8,0.12,0xb9d89a,0,5.45,0,18); sph(g,3.4,0x4f8fb0,0,3,0,1,0.04,1);   // 분화구 + 호수빛
      for(i=0;i<8;i++){ var a2=i/8*PI*2; cyl(g,0.9,1.1,0.8,0x2a2a2e,Math.cos(a2)*8,0.3,Math.sin(a2)*8,6); }   // 현무암
      [-7.5,7.5].forEach(function(x){ var hg=new T.Group(); hg.position.set(x,0,-6); hg.rotation.y=x>0?PI*0.85:PI*1.15; g.add(hg);
        cyl(hg,0.5,0.6,1.5,0x4a4a4e,0,0.75,0,10); sph(hg,0.55,0x4a4a4e,0,1.8,0,1,1.05,1); cyl(hg,0.7,0.7,0.2,0x3a3a3e,0,2.35,0,12); cyl(hg,0.35,0.5,0.5,0x3a3a3e,0,2.55,0,12);
        sph(hg,0.09,0x1a1a1a,-0.18,1.88,0.5); sph(hg,0.09,0x1a1a1a,0.18,1.88,0.5); box(hg,0.2,0.15,0.2,0x3a3a3e,0,1.72,0.52); box(hg,0.9,0.18,0.3,0x4a4a4e,0,1.15,0.5); });
      LM.plate(g,'🌋 성산일출봉','제주 · 돌하르방','#3a5a3a',0,2,8.6); } });

  /* 🏯 수원화성 팔달문 + 성곽 */
  LM.site(G,{id:'hwaseong',name:'수원화성 팔달문',emoji:'🏯',pin:'🏯 화성 팔달문',fact:'정조가 쌓은 계획도시 성곽, 유네스코 세계문화유산',hw:11,hd:5,seed:67,r:7,
    collide:[[-8,0,3,1.8],[8,0,3,1.8],[0,0,3.2,0.4]],
    build:function(g){ var ST=0xb9b0a0, ST2=0x9e9686;
      [-1,1].forEach(function(s){ for(var i=0;i<4;i++){ box(g,2.6,3,1.6,ST,s*(6.2+i*2.7),1.5,0); for(var k=0;k<3;k++) box(g,0.6,0.6,1.6,ST2,s*(6.2+i*2.7)+(k-1)*0.85,3.3,0); } });   // 성벽+여장
      box(g,6.6,2.6,3.2,ST,0,1.3,0); box(g,3.4,2,3.4,0x2a2a30,0,1,0); box(g,2.6,0.4,3.2,ST2,0,2.2,0);
      for(var i2=0;i2<2;i2++){ var y=2.8+i2*2.6; box(g,6.8-i2*1.2,0.35,3.8-i2*0.4,ST2,0,y,0); }
      box(g,5.4,2,2.8,0xb8432f,0,3.8,0); for(var i3=-2;i3<=2;i3++) box(g,0.3,2,0.3,0x7a2a20,i3*1.15,3.8,1.5);
      function eave(y,w,d){ box(g,w+1.5,0.25,d+1.3,0x2f5d57,0,y,0); box(g,w,0.35,d-0.2,0x2f5d57,0,y+0.3,0); } eave(5,5.4,2.8);
      box(g,3.6,1.6,2.2,0xb8432f,0,6.1,0); eave(7,3.6,2.2); box(g,1.8,0.3,0.3,0x233f3b,0,7.65,0);
      cone(g,0.3,0.8,0xd8b24a,0,8.3,0,6);
      for(var f=0;f<2;f++) box(g,0.06,3,0.06,0x6a4a30,(f?5:-5),1.5,3.6); [-5,5].forEach(function(x){ box(g,0.9,0.55,0.04,f?0xd8402f:0x2f5da8,x+0.5,2.7,3.6); });
      LM.plate(g,'🏯 팔달문','수원화성','#6a5a3a',0,1.4,3.4); } });

  /* 🪨 독도 */
  LM.site(G,{id:'dokdo',name:'독도',emoji:'🇰🇷',pin:'🇰🇷 독도',fact:'동해 가장 동쪽의 우리 땅, 동도와 서도',hw:9,hd:6,seed:71,r:6.5,xmin:60,
    collide:[[-3.2,0,2.6],[4.4,0.2,1.8]],
    build:function(g){ sph(g,9,0x3f78a8,0,-0.1,0,1,0.02,0.7);
      var W=new T.Mesh(new T.ConeGeometry(3,7.6,7),LM.M(0x8a8478)); W.position.set(-3.2,3.8,0); W.scale.set(1,1,0.9); g.add(W); var W2=new T.Mesh(new T.ConeGeometry(1.9,5,6),LM.M(0x78726a)); W2.position.set(-5.2,2.5,0.7); g.add(W2);
      var E=new T.Mesh(new T.ConeGeometry(2.2,5.2,7),LM.M(0x938d80)); E.position.set(4.4,2.6,0.2); g.add(E);
      [[-3.2,7.2],[4.4,5.2]].forEach(function(p){ sph(g,1.0,0x5f9a4a,p[0],p[1]-1,0,1.2,0.4,1); });
      for(var i=0;i<7;i++){ var a=i*0.9; sph(g,0.5+((i*13)%3)*0.2,0x7a7468,Math.cos(a)*6.5,0.2,Math.sin(a)*4.5,1,0.7,1); }
      box(g,0.08,2.6,0.08,0xd8d8d8,4.4,6.2,0.2); box(g,1.2,0.8,0.04,0xf4f4f4,4.9,7.2,0.2); sph(g,0.14,0xd8402f,4.9,7.2,0.25);
      for(i=0;i<5;i++){ var a3=i*1.3; var bird=new T.Mesh(new T.ConeGeometry(0.12,0.4,4),LM.M(0xf2f2f2)); bird.rotation.z=PI/2; bird.position.set(-2+Math.cos(a3)*3,8+i*0.4,Math.sin(a3)*2); g.add(bird); }
      LM.plate(g,'🇰🇷 독도','동해의 우리 땅','#2a5a8a',0,1.6,5); } });

  /* ⛰️ 설악산 울산바위 */
  LM.site(G,{id:'ulsanbawi',name:'설악산 울산바위',emoji:'⛰️',pin:'⛰️ 울산바위',fact:'설악산의 6개 암봉으로 이뤄진 거대한 병풍 바위',hw:9,hd:6,seed:79,r:7,
    collide:[[0,0,6.5,3.6]],
    build:function(g){ var G1=0xa8a498, G2=0x8e8a7e, G3c=0xb8b4a6;
      for(var i=0;i<6;i++){ var x=-7.5+i*3, h=8+((i*37)%5)*1.2; var r=new T.Mesh(new T.CylinderGeometry(1.4-((i*13)%3)*0.2,1.9,h,6),LM.M(i%2?G1:G3c)); r.position.set(x,h/2,((i*29)%3-1)*0.8); r.rotation.y=i; g.add(r);
        var t=new T.Mesh(new T.ConeGeometry(1.4,2.2,6),LM.M(G2)); t.position.set(x,h+0.8,((i*29)%3-1)*0.8); t.rotation.y=i; g.add(t); }
      box(g,18,2,5,0x7a8a6a,0,0.8,0); for(i=0;i<10;i++) cone(g,0.8,2.4,0x3f6f46,-8+i*1.8,2.4,2.6+((i*17)%3)*0.4,6);
      sph(g,1.4,0xe8f0f8,-1.5,9.6,0,1,0.4,1); sph(g,1.0,0xe8f0f8,4.5,10.5,0,1,0.4,1);
      LM.plate(g,'⛰️ 울산바위','설악산','#5a5a50',0,1.6,4.2); } });

  /* 🏘️ 부산 감천문화마을 */
  LM.site(G,{id:'gamcheon',name:'감천문화마을',emoji:'🏘️',pin:'🏘️ 감천문화마을',fact:'산비탈에 알록달록 계단식으로 모인 부산의 마을',hw:9,hd:7,seed:83,r:8,
    collide:[[0,0,8,5.6]],
    build:function(g){ var cols=[0xf08a7a,0xf4c35a,0x6ab0d8,0x8ccf8a,0xc89ad8,0xf4a8c0,0x7ac8c0,0xe8e0a0];
      for(var r=0;r<4;r++) for(var c=0;c<7;c++){ var w=2+((r*5+c*3)%3)*0.25, h=1.5+((r*7+c*5)%3)*0.4, x=-8+c*2.6+(r%2)*0.9, z=-5.4+r*3.2, y=r*1.1;
        var col=cols[(r*3+c*5)%cols.length]; box(g,w,h,2.2,col,x,y+h/2,z); box(g,w+0.2,0.18,2.4,0x8a4a3a,x,y+h+0.08,z);
        if((r+c)%2) box(g,0.45,0.55,0.05,0x2a3a4a,x,y+h*0.6,z+1.12); else box(g,0.5,0.6,0.05,0xfff0a0,x+0.3,y+h*0.6,z+1.12); }
      for(var s=0;s<4;s++) box(g,1.1,0.12,3.1,0xcfc8b8,-1+((s*17)%3)*0.4,s*1.1+0.05,-4+s*3.2);
      LM.plate(g,'🏘️ 감천문화마을','부산의 마추픽추','#c0623a',0,1.8,-8.2,0); } });
}});
})();
