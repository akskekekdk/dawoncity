/* lm_r2.js — 명소 2라운드: 🇰🇷 자연·성곽·마을 (성산일출봉+돌하르방 · 수원화성 팔달문 · 독도 · 울산바위 · 감천문화마을) */
(function(){
'use strict'; if(!window.LM) return;
var PI=Math.PI, T=LM.T, box=LM.box, cyl=LM.cyl, cone=LM.cone, sph=LM.sph;
G3.register('lm_r2',{ build:function(G){ if(!LM.ready) return;
  /* 🌋 제주 성산일출봉 + 돌하르방 */
  LM.site(G,{id:'seongsan',name:'성산일출봉·돌하르방',emoji:'🌋',pin:'🌋 성산일출봉',fact:'제주의 수성 화산 분화구, 유네스코 세계자연유산',hw:9,hd:8,seed:61,r:7,
    collide:[[0,0,6.2],[-7.5,-6,0.7],[7.5,-6,0.7]],
    build:function(g){ var ring=new T.Mesh(new T.CylinderGeometry(5.2,7.6,5.8,18,3,true),LM.M(0x6f8f4f,{side:T.DoubleSide})); ring.position.y=2.9; g.add(ring);
      /* 분화구 테두리의 바위 봉우리들 + 바다 쪽 절벽 결 */ var RP=[], WP=[]; for(var i=0;i<26;i++){ var a=i/26*PI*2, h=6+((i*37)%5)*.3; RP.push([Math.cos(a)*5.1,Math.sin(a)*5.1,h,1.25,.5]); } for(i=0;i<18;i++){ a=(i+.5)/18*PI*2; WP.push([Math.cos(a)*6.05,Math.sin(a)*6.05,3.9+((i*23)%4)*.35,1.5,.5]); } LM.crag(g,WP,{a:0x9c957a,b:0x5f5a44,cap:0x7f9d50,seed:13}); LM.crag(g,RP,{a:0xa09a7c,b:0x645f49,cap:0x86a552,y:3.2,seed:11});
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
      /* 서도(뾰족)·동도(넓적) */ LM.crag(g,[[-3.3,0,7.6,2.5,.3],[-4.7,.6,5.4,1.75,.35],[-2,-.7,4.6,1.6,.4],[-3,1.3,3.4,1.3,.5],[-1.3,.9,2.2,.95,.5]],{a:0xa89f90,b:0x5d564d,cap:0x7f9a55,seed:3}); LM.crag(g,[[4.3,.1,5.3,2.2,.62],[5.7,.5,3.9,1.3,.6],[3,-.6,3.5,1.35,.55],[4.6,-1.3,2.6,1.1,.6]],{a:0xada392,b:0x635b50,cap:0x7f9a55,seed:8});
      for(var i=0;i<7;i++){ var a=i*0.9; LM.crag(g,[[Math.cos(a)*6.5,Math.sin(a)*4.5,.7+((i*13)%3)*.25,.55+((i*13)%3)*.12,.6]],{a:0x9a9184,b:0x5d564d,seed:20+i}); }
      box(g,0.08,2.6,0.08,0xd8d8d8,4.4,6.2,0.2); box(g,1.2,0.8,0.04,0xf4f4f4,4.9,7.2,0.2); sph(g,0.14,0xd8402f,4.9,7.2,0.25);
      for(i=0;i<5;i++){ var a3=i*1.3; var bird=new T.Mesh(new T.ConeGeometry(0.12,0.4,4),LM.M(0xf2f2f2)); bird.rotation.z=PI/2; bird.position.set(-2+Math.cos(a3)*3,8+i*0.4,Math.sin(a3)*2); g.add(bird); }
      LM.plate(g,'🇰🇷 독도','동해의 우리 땅','#2a5a8a',0,1.6,5); } });

  /* ⛰️ 설악산 울산바위 */
  LM.site(G,{id:'ulsanbawi',name:'설악산 울산바위',emoji:'⛰️',pin:'⛰️ 울산바위',fact:'설악산의 6개 암봉으로 이뤄진 거대한 병풍 바위',hw:9,hd:6,seed:79,r:7,
    collide:[[0,0,6.5,3.6]],
    build:function(g){ /* 병풍처럼 늘어선 여섯 암봉 + 사이를 메우는 작은 바위 */ var P=[], i, x, h; for(i=0;i<6;i++){ x=-7.3+i*2.95; h=8.2+((i*37)%5)*1.15; P.push([x,((i*29)%3-1)*.35,h,1.95,.6]); P.push([x+.95,.5-((i*13)%3)*.5,h*.8,1.25,.55]); if(i<5) P.push([x+1.55,((i*17)%3-1)*.6,h*.62,1.15,.6]); P.push([x-.35,-1.35,h*(.36+((i*7)%4)*.07),1.05,.5]); P.push([x+.5,1.35,h*(.42+((i*5)%3)*.08),1.1,.5]); }
      LM.crag(g,P,{a:0xc3bcb0,b:0x756e64,seed:5}); /* 밑동 숲: 단풍·소나무 */ for(i=0;i<22;i++){ var a=i/22*PI*2, px=Math.cos(a)*(8.5-(i%3)*.25), pz=Math.sin(a)*2.5, s=.7+((i*37)%5)*.12; cyl(g,.05*s,.07*s,.5*s,0x6a5038,px,.22*s,pz,6); for(var k=0;k<3;k++) cone(g,(.62-k*.15)*s,.75*s,i%4===1?0x6f8a3e:0x3f6b46,px,(.68+k*.42)*s,pz,8); }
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
