/* lm_r3.js — 명소 3라운드: 🌏 아시아 (도쿄타워+후지산 · 타이베이 101 · 앙코르와트 · 타지마할 · 만리장성) */
(function(){
'use strict'; if(!window.LM) return;
var PI=Math.PI, T=LM.T, box=LM.box, cyl=LM.cyl, cone=LM.cone, sph=LM.sph;
G3.register('lm_r3',{ build:function(G){ if(!LM.ready) return;
  /* 🗼 도쿄타워 + 🗻 후지산 */
  LM.site(G,{id:'tokyo',name:'도쿄타워·후지산',emoji:'🗼',pin:'🗼 도쿄타워',fact:'333m 붉은 전파탑, 멀리 눈 덮인 후지산',hw:9,hd:7,seed:91,r:7,
    collide:[[3,0,1.6]],
    build:function(g){ var RD=0xe0452f, WH=0xf4f0ea; var lv=[[2.6,0],[1.9,3.5],[1.2,7],[0.6,10.5]];
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ for(var i=0;i<3;i++){ var y0=i*3.6, y1=y0+3.6, a=2.5-i*0.6, b=2.5-(i+1)*0.6, len=Math.hypot(a-b,3.6); var m=new T.Mesh(new T.CylinderGeometry(0.1,0.1,len,5),LM.M(i%2?WH:RD)); m.position.set(3+q[0]*(a+b)/2,(y0+y1)/2,q[1]*(a+b)/2); m.rotation.z=-q[0]*Math.atan2(a-b,3.6); m.rotation.x=q[1]*Math.atan2(a-b,3.6); g.add(m); } });
      [0,3.6,7.2].forEach(function(y,i){ box(g,(2.5-i*0.6)*2+0.2,0.18,(2.5-i*0.6)*2+0.2,RD,3,y+0.1,0); });
      box(g,3.4,0.8,3.4,WH,3,5.2,0); box(g,2.4,0.7,2.4,RD,3,9.5,0); cyl(g,0.3,0.7,3,RD,3,11.4,0,8); cyl(g,0.06,0.28,5,WH,3,14.2,0,6); cyl(g,0.05,0.05,1,RD,3,17.2,0,6);
      // 후지산
      var f=new T.Mesh(new T.ConeGeometry(4.2,6.4,24),LM.M(0x5a6f95)); f.position.set(-6.5,3.2,-5); g.add(f); var sn=new T.Mesh(new T.ConeGeometry(2.1,3,24),LM.M(0xf6f8fc)); sn.position.set(-6.5,4.9,-5); g.add(sn);
      for(var k=0;k<7;k++){ var a2=k/7*PI*2; cone(g,0.3,1.2,0xf6f8fc,-6.5+Math.cos(a2)*1.6,4.4,-5+Math.sin(a2)*1.6,4); }
      for(k=0;k<5;k++) sph(g,0.7,0xf8c8d8,-1.5+k*1.0,0.9,5+((k*7)%3)*0.5,1,1,1);   // 벚꽃
      LM.plate(g,'🗼 도쿄타워','후지산과 함께','#c0392b',3,2,5.6); } });

  /* 🏙️ 타이베이 101 */
  LM.site(G,{id:'taipei101',name:'타이베이 101',emoji:'🏙️',pin:'🏙️ 타이베이101',fact:'대나무 마디를 닮은 8단 초고층 (509m)',hw:5,hd:5,seed:97,r:5,
    collide:[[0,0,2.6]],
    build:function(g){ box(g,5.6,2,5.6,0x2c4a5a,0,1,0); box(g,4,1.4,4,0x38606c,0,2.7,0);
      for(var i=0;i<8;i++){ var y=3.4+i*2.1; cyl(g,1.9,1.5,0.5,0x2f8a6a,0,y,0,4).rotation.y=PI/4; box(g,2.9,1.55,2.9,[0x3a9a78,0x4aa88a][i%2],0,y+1.1,0).rotation.y=0; box(g,2.2,0.12,2.2,0xd8c880,0,y+0.35,0); }
      box(g,2.2,2,2.2,0x3a9a78,0,20.4,0); box(g,1.5,1.8,1.5,0x2f8a6a,0,22.2,0); cyl(g,0.08,0.4,5,0xdddddd,0,25.4,0,6);
      [-1,1].forEach(function(s){ var c=new T.Mesh(new T.TorusGeometry(0.5,0.1,6,12),LM.glow(0xf0c040,0.6)); c.position.set(s*1.55,16,0); c.rotation.y=PI/2; g.add(c); });
      LM.plate(g,'🏙️ 타이베이 101','대만','#2a6a5a',0,1.8,3.2); } });

  /* 🛕 앙코르와트 */
  LM.site(G,{id:'angkor',name:'앙코르와트',emoji:'🛕',pin:'🛕 앙코르와트',fact:'캄보디아 크메르 제국의 거대한 사원 (12세기)',hw:9,hd:8,seed:101,r:7.5,
    collide:[[0,0,5.5,5.2]],
    build:function(g){ var SS=0xb9a888, S2=0x9f9070; box(g,17,0.5,15,0x7a8f5a,0,0.2,0); box(g,15,1.2,13,SS,0,0.9,0); box(g,11.4,1.2,9.6,S2,0,2.1,0); box(g,8,1.2,6.4,SS,0,3.3,0);
      function tower(x,z,h,r){ var y=0; for(var i=0;i<5;i++){ var rr=r*(1-i*0.16); cyl(g,rr*0.85,rr,h/5,i%2?SS:S2,x,4+i*h/5+h/10,z,8); } sph(g,r*0.3,0xd8b24a,x,4+h+0.1,z,1,1.8,1); }
      tower(0,0,6.2,1.45); [[-3.4,-2.6],[3.4,-2.6],[-3.4,2.6],[3.4,2.6]].forEach(function(p){ tower(p[0],p[1],3.6,0.9); });
      for(var s=0;s<7;s++) box(g,2.4,0.16,0.5,SS,0,0.12+s*0.1,-7.4-s*0.12);
      [-1,1].forEach(function(sd){ for(var p=0;p<5;p++) cyl(g,0.25,0.3,1.2,SS,sd*7.9,1.6,-6.8+p*2.4,8); });
      var moat=box(g,19,0.04,2.2,0x4f90b8,0,0.05,-8.8); moat.material=LM.M(0x4f90b8,{transparent:true,opacity:0.8});
      LM.plate(g,'🛕 앙코르와트','캄보디아','#6a5a3a',0,1.6,-9.8,0); } });

  /* 🕌 타지마할 */
  LM.site(G,{id:'tajmahal',name:'타지마할',emoji:'🕌',pin:'🕌 타지마할',fact:'인도 아그라의 흰 대리석 무덤, 사랑의 건축물',hw:8,hd:9,seed:103,r:7.5,
    collide:[[0,0,4.8,3.6],[-8.2,0,0.5],[8.2,0,0.5]],
    build:function(g){ var W=0xf6f2ea, W2=0xe4ded0; box(g,8,1.6,8,W2,0,0.8,0);
      box(g,5.6,4,5.6,W,0,3.6,0); box(g,2,3.2,0.3,0x6a5a4a,0,3.4,2.9); box(g,2.4,0.3,0.4,W2,0,5.2,2.9);
      var dome=new T.Mesh(new T.SphereGeometry(2.6,20,14,0,PI*2,0,PI/2*1.15),LM.M(W)); dome.position.set(0,5.6,0); dome.scale.set(1,1.25,1); g.add(dome); cyl(g,0.06,0.2,2,0xd8b24a,0,9.8,0,6); sph(g,0.2,0xd8b24a,0,9.2,0);
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ var x=q[0]*3.8, z=q[1]*3.8; sph(g,0.75,W,x,6.1,z); cyl(g,0.8,0.8,3.6,W,x,3.8,z,10); cyl(g,0.4,0.5,5,W,x,3.8,z,10); sph(g,0.6,W,x,8.8,z,1,0.7,1); });
      [-1,1].forEach(function(s){ for(var i=0;i<3;i++) box(g,0.8,3.3,0.9,W2,s*3.9,0.5+i*2,0.4+i*0.001); });
      box(g,2.2,0.12,12,0x4f90b8,0,0.12,7.6).material=LM.M(0x4f90b8,{transparent:true,opacity:0.8}); box(g,12,0.1,12,0x9aae7a,0,0.04,7.2).position.y=0.04;
      for(var k=0;k<6;k++){ cyl(g,0.1,0.14,2,0x6a5a3a,-1.8,1,4.2+k*1.3,6); sph(g,0.45,0x4a7a3a,-1.8,2.2,4.2+k*1.3); cyl(g,0.1,0.14,2,0x6a5a3a,1.8,1,4.2+k*1.3,6); sph(g,0.45,0x4a7a3a,1.8,2.2,4.2+k*1.3); }
      LM.plate(g,'🕌 타지마할','인도 아그라','#c9a86a',0,1.8,13.6); } });

  /* 🧱 만리장성 */
  LM.site(G,{id:'greatwall',name:'만리장성',emoji:'🧱',pin:'🧱 만리장성',fact:'산등성이를 따라 이어진 길이 2만km의 성벽',hw:12,hd:5,seed:107,r:9,
    collide:[[0,0,11,1.5]],
    build:function(g){ var ST=0x9b9486, ST2=0x857e70;
      for(var i=0;i<12;i++){ var x=-11+i*2, y=((i*37)%7)*0.15+Math.sin(i*0.7)*0.9+1.2; box(g,2.05,2.4+y*0.5,3,ST,x,(2.4+y*0.5)/2,0); box(g,2.05,0.18,3.2,ST2,x,2.5+y*0.5,0);
        for(var k=0;k<3;k++) box(g,0.45,0.55,0.4,ST2,x-0.6+k*0.6,2.8+y*0.5,1.4); box(g,2,0.55,0.2,ST2,x,2.8+y*0.5,-1.45); }
      [-8,0,8].forEach(function(x,i){ box(g,3.2,4.6,3.8,ST,x,2.3,0); box(g,3.6,0.3,4.2,ST2,x,4.7,0); box(g,2.6,1.6,3,0xb8432f,x,5.6,0); box(g,3.6,0.3,3.6,0x2f5d57,x,6.5,0); box(g,2,0.5,2.2,0x2f5d57,x,6.9,0); box(g,0.9,1,0.06,0x2a2a2e,x,1.4,1.93); box(g,0.8,0.8,0.06,0x2a2a2e,x,5.6,1.53); });
      for(i=0;i<8;i++) cone(g,1.8+((i*7)%3)*0.4,3+((i*5)%3),0x6e8a5a,-9+i*2.6,1.5,-4,5);
      LM.plate(g,'🧱 만리장성','중국','#6a5a4a',0,1.8,3.6); } });
}});
})();
