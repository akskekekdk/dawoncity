/* lm_r1.js — 명소 1라운드: 🇰🇷 대한민국 대표 명소 5곳 (광화문 · N서울타워 · 불국사 석가탑/다보탑 · 첨성대 · 광안대교) */
(function(){
'use strict'; if(!window.LM) return;
var PI=Math.PI, T=LM.T, box=LM.box, cyl=LM.cyl, cone=LM.cone, sph=LM.sph;
var GRAY=0xb9b6ae, GRAY2=0x9c998f, RED=0xb8432f, TEAL=0x2f5d57, GOLD=0xd8b24a, WOOD=0x8a5a3a;
G3.register('lm_r1',{ build:function(G){ if(!LM.ready) return;
  // 한옥식 지붕: 겹쳐 쌓은 처마
  function roof(g,w,d,y,c){ box(g,w+1.6,0.25,d+1.4,c,0,y,0); box(g,w+0.4,0.4,d+0.2,c,0,y+0.3,0); box(g,w-1.2,0.35,d-1,c,0,y+0.65,0); box(g,w-3,0.3,0.5,0x233f3b,0,y+0.95,0);
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ box(g,0.9,0.15,0.9,c,q[0]*(w/2+0.75),y+0.28,q[1]*(d/2+0.65)).rotation.z=q[0]*-0.3; }); }

  /* 🏯 광화문 */
  LM.site(G,{id:'gwanghwamun',name:'광화문',emoji:'🏯',pin:'🏯 광화문',fact:'조선 법궁 경복궁의 정문, 육조거리의 시작',hw:9,hd:6,seed:11,r:6,
    collide:[[-6.2,0,2.6,2.2],[6.2,0,2.6,2.2]],
    build:function(g){ box(g,17,3.4,4.6,GRAY,0,1.7,0); box(g,17.6,0.3,5.2,GRAY2,0,3.5,0);
      [-5.5,0,5.5].forEach(function(x,i){ var w=i===1?3.2:2.6; box(g,w,2.5,4.8,0x2a2a30,x,1.25,0); box(g,w-0.6,0.5,4.9,0x2a2a30,x,2.55,0); });
      box(g,11,2.6,3.2,RED,0,4.9,0); for(var i=-4;i<=4;i++) box(g,0.34,2.6,0.34,0x7a2a20,i*1.3,4.9,1.7); box(g,10,1,0.1,0xd8b27a,0,4.6,1.7);
      roof(g,11,3.2,6.3,TEAL); box(g,6.4,1.8,2.6,RED,0,7.9,0); roof(g,6.4,2.6,8.9,TEAL); cone(g,0.25,0.7,GOLD,0,10.9,0,6);
      LM.plate(g,'🏯 광화문','경복궁의 정문','#7a2a20',0,3.2,3.2); } });

  /* 🗼 N서울타워 */
  LM.site(G,{id:'nseoultower',name:'N서울타워',emoji:'🗼',pin:'🗼 N서울타워',fact:'남산 위 전망 타워, 사랑의 자물쇠로 유명',hw:6,hd:6,seed:23,r:5,
    collide:[[0,0,1.6]],
    build:function(g){ sph(g,5,0x6b8f55,0,-1.2,0,1,0.45,1); cyl(g,0.7,1.2,16,0xe8e4dc,0,8.6,0,16); cyl(g,1.6,1,0.5,0xcfcac0,0,3.5,0); cyl(g,0.9,0.7,0.5,0xcfcac0,0,12,0);
      var pod=cyl(g,2.4,2.0,1.4,0xf4f0e8,0,16.2,0,20); cyl(g,2.5,2.5,0.9,0x6aa6c8,0,16.2,0,20,{transparent:true,opacity:0.75}); cyl(g,2.0,2.4,0.4,0xcfcac0,0,17.1,0,20);
      cyl(g,0.1,0.35,6,0xd8d8d8,0,20.2,0,8); cyl(g,0.14,0.14,0.5,0xd8402f,0,23.4,0,8);
      for(var i=0;i<18;i++){ var a=i/18*PI*2, lk=box(g,0.22,0.18,0.06,[0xd8402f,0xe8b83a,0xc86a9a,0x4a9ad8][i%4],Math.cos(a)*6.2,0.8+(i%3)*0.35,Math.sin(a)*6.2); }
      for(var k=0;k<14;k++){ var a2=k/14*PI*2; box(g,0.08,1.2,0.08,0x7a6a58,Math.cos(a2)*6.3,0.7,Math.sin(a2)*6.3); } } });

  /* 🛕 불국사 석가탑·다보탑 */
  LM.site(G,{id:'bulguksa',name:'불국사 석가탑·다보탑',emoji:'🛕',pin:'🛕 불국사',fact:'경주 불국사 대웅전 앞의 두 석탑 (신라, 국보)',hw:9,hd:6,seed:37,r:7,
    collide:[[-4,0,1.5],[4,0,1.7]],
    build:function(g){ box(g,18,0.6,11,0xaaa79e,0,0.3,0); for(var s=0;s<5;s++) box(g,4,0.12,0.5,0x9a978e,0,0.06+s*0.1,-5.8-s*0.1); box(g,18,1.4,0.7,GRAY2,0,0.7,-5.3);
      // 석가탑: 3층 + 상륜
      box(g,3.4,0.5,3.4,GRAY,-4,0.85,0); [0,1,2].forEach(function(t){ var w=2.6-t*0.45; box(g,w,1.5,w,0xd0cdc4,-4,1.9+t*2.1,0); box(g,w+0.7,0.28,w+0.7,GRAY2,-4,2.8+t*2.1,0); });
      cyl(g,0.12,0.2,2.2,0xaaa79e,-4,8.3,0,6); sph(g,0.25,GOLD,-4,9.4,0);
      // 다보탑: 팔각 + 사각 난간
      box(g,4,0.5,4,GRAY,4,0.85,0); box(g,3.2,0.9,3.2,0xd0cdc4,4,1.5,0); box(g,3.6,0.2,3.6,GRAY2,4,2,0);
      for(var i=0;i<4;i++){ var a=i*PI/2; box(g,0.15,0.9,0.15,0xe0ddd4,4+Math.cos(a)*1.55,2.55,Math.sin(a)*1.55); }
      cyl(g,1.2,1.4,1.3,0xd8d5cc,4,2.9,0,8); cyl(g,1.8,1.4,0.3,GRAY2,4,3.7,0,8); cyl(g,1.1,1.2,1,0xd8d5cc,4,4.3,0,8); cyl(g,1.9,1.1,0.3,GRAY2,4,5,0,8);
      cyl(g,0.9,1.1,0.9,0xd8d5cc,4,5.5,0,8); cyl(g,1.5,0.9,0.25,GRAY2,4,6.1,0,8); cone(g,0.9,0.8,0xaaa79e,4,6.6,0,8); sph(g,0.22,GOLD,4,7.2,0);
      LM.plate(g,'🛕 불국사','석가탑 · 다보탑','#5a5a50',0,2.2,-6.6,0); } });

  /* 🔭 첨성대 */
  LM.site(G,{id:'cheomseongdae',name:'경주 첨성대',emoji:'🔭',pin:'🔭 첨성대',fact:'신라 선덕여왕 때 세운 동양에서 가장 오래된 천문대',hw:5,hd:5,seed:41,r:4.5,
    collide:[[0,0,2.2]],
    build:function(g){ box(g,6,0.4,6,0xa8a59a,0,0.2,0); box(g,4.6,1.4,4.6,0xc9c5b8,0,1.1,0);
      for(var i=0;i<12;i++){ var r0=1.9-i*0.07, ry=1.7+i*0.52; cyl(g,r0-0.07,r0,0.52,i%2?0xd4d0c2:0xc4c0b2,0,ry+0.26,0,18); }
      box(g,1.1,1.1,0.2,0x2a2a2e,0,4.3,1.35); box(g,1.3,0.12,0.3,0xa8a59a,0,3.7,1.4); box(g,1.3,0.12,0.3,0xa8a59a,0,4.9,1.4);
      box(g,3.2,0.25,0.4,0xa8a59a,0,8.3,1.35); box(g,3.2,0.25,0.4,0xa8a59a,0,8.3,-1.35); box(g,0.4,0.25,3.2,0xa8a59a,1.35,8.3,0); box(g,0.4,0.25,3.2,0xa8a59a,-1.35,8.3,0);
      LM.plate(g,'🔭 첨성대','신라의 천문대','#4a5a7a',0,1.8,3.4); } });

  /* 🌉 광안대교 (부산) */
  LM.site(G,{id:'gwangan',name:'광안대교',emoji:'🌉',pin:'🌉 광안대교',fact:'부산의 이층 해상 현수교, 밤 조명쇼가 유명',hw:15,hd:4,seed:53,r:8,
    collide:[[-10,0,1.2],[10,0,1.2]],
    build:function(g){ var gl=LM.glow(0xfff0c0,0.9); box(g,34,0.5,4,0x55585f,0,3.2,0); box(g,34,0.5,4,0x45484f,0,5.2,0); box(g,34,0.3,0.15,0xe8e8e0,0,3.5,0); 
      [-1,1].forEach(function(s){ box(g,34,0.08,0.08,0xd8d8d0,0,5.9,s*1.9); });
      [-10,10].forEach(function(x){ [-1.7,1.7].forEach(function(z){ box(g,0.7,12,0.7,0xe0e0d8,x,6,z); }); box(g,0.7,0.7,4.2,0xe0e0d8,x,12,0); box(g,0.7,0.7,4.2,0xe0e0d8,x,8,0);
        for(var i=1;i<=7;i++){ [-1,1].forEach(function(sd){ var dx=sd*(i*1.35), len=Math.hypot(dx,8.4), c=new T.Mesh(new T.CylinderGeometry(0.035,0.035,len,4),gl); c.position.set(x+dx/2,8.1,-1.7); c.rotation.z=Math.atan2(dx,8.4)*-1; var c2=c.clone(); c2.position.z=1.7; g.add(c); g.add(c2); }); } });
      [-14.5,-5,5,14.5].forEach(function(x){ cyl(g,0.5,0.6,3.2,0x8a8d95,x,1.6,0); });
      LM.plate(g,'🌉 광안대교','부산 야경 명소','#2a4a7a',0,2.2,3.2); } });
}});
})();
