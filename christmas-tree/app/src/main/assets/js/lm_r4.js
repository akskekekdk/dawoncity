/* lm_r4.js — 명소 4라운드: 🇪🇺 유럽 (에펠탑 · 피사의 사탑 · 빅벤 · 콜로세움 · 그리스 산토리니) */
(function(){
'use strict'; if(!window.LM) return;
var PI=Math.PI, T=LM.T, box=LM.box, cyl=LM.cyl, cone=LM.cone, sph=LM.sph;
G3.register('lm_r4',{ build:function(G){ if(!LM.ready) return;
  /* 🗼 에펠탑 */
  LM.site(G,{id:'eiffel',name:'에펠탑',emoji:'🗼',pin:'🗼 에펠탑',fact:'파리의 상징, 1889년 만국박람회를 위해 세운 철탑 (330m)',hw:8,hd:8,seed:113,r:7,
    collide:[[-3.6,-3.6,0.7],[3.6,-3.6,0.7],[-3.6,3.6,0.7],[3.6,3.6,0.7]],
    build:function(g){ var IR=0x6a5a4a, IR2=0x8a7a66;
      function leg(sx,sz,x0,x1,y0,y1,w){ var dx=x1-x0, dy=y1-y0, L=Math.hypot(dx,dy); var m=new T.Mesh(new T.BoxGeometry(w,L,w),LM.M(IR)); m.position.set(sx*(x0+x1)/2,(y0+y1)/2,sz*(x0+x1)/2); g.add(m); m.rotation.order='YXZ'; m.rotation.z=-sx*Math.atan2(dx,dy)*1; m.rotation.x=sz*Math.atan2(dx,dy)*1; }
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ leg(q[0],q[1],4.2,2.4,0,5.4,0.45); leg(q[0],q[1],2.4,1.0,5.4,12,0.36); leg(q[0],q[1],1.0,0.4,12,19,0.28); });
      [0,5.4].forEach(function(y,i){ var w=(i?2.4:4.2)*2+0.5; box(g,w,0.35,w,IR2,0,y+0.18,0); }); box(g,5.6,0.5,0.4,IR2,0,2.6,3.5); 
      // 아치 장식
      [[0,1],[0,-1],[1,0],[-1,0]].forEach(function(d){ var a=new T.Mesh(new T.TorusGeometry(2.6,0.18,6,16,PI),LM.M(IR2)); a.position.set(d[0]*3.6,2.5,d[1]*3.6); a.rotation.y=d[0]?PI/2:0; g.add(a); });
      box(g,3.4,0.4,3.4,IR2,0,12.2,0); box(g,1.8,0.4,1.8,IR2,0,19.2,0); box(g,1.2,1.2,1.2,IR,0,20,0);
      cyl(g,0.05,0.35,3.6,IR,0,22,0,6); cyl(g,0.04,0.04,1.2,0xd8d8d8,0,24.4,0,6);
      var star=LM.glow(0xfff0b0,0.7); [6,12,19].forEach(function(y){ var l=new T.Mesh(new T.SphereGeometry(0.16,8,6),star); l.position.set(0,y+0.6,0); g.add(l); });
      for(var i2=0;i2<10;i2++){ var a2=i2/10*PI*2; sph(g,0.7,0x4f8a4a,Math.cos(a2)*7,0.6,Math.sin(a2)*7,1,0.8,1); }
      LM.plate(g,'🗼 에펠탑','프랑스 파리','#5a4a3a',0,1.8,7.6); } });

  /* 🇮🇹 피사의 사탑 */
  LM.site(G,{id:'pisa',name:'피사의 사탑',emoji:'🇮🇹',pin:'🇮🇹 피사의 사탑',fact:'약 4도 기울어진 이탈리아 피사의 대성당 종탑',hw:6,hd:6,seed:127,r:5.5,
    collide:[[0,0,2.2],[-4,0,2.2,1.5]],
    build:function(g){ box(g,11,0.3,9,0x7ab05a,0,0.15,0); var tw=new T.Group(); tw.rotation.z=-0.07; g.add(tw);
      cyl(tw,2,2.2,1.2,0xefe9db,0,0.9,0,20); for(var i=0;i<6;i++){ var y=1.5+i*1.5; cyl(tw,1.7,1.7,1.3,0xf4efe2,0,y+0.65,0,20); cyl(tw,2.05,2.05,0.18,0xd8d0be,0,y+1.35,0,20);
        for(var k=0;k<14;k++){ var a=k/14*PI*2; cyl(tw,0.11,0.11,1.15,0xcfc7b4,Math.cos(a)*1.95,y+0.7,Math.sin(a)*1.95,6); } }
      cyl(tw,1.2,1.5,1.2,0xefe9db,0,10.8,0,16); cyl(tw,0.95,1.2,0.2,0xb8432f,0,11.55,0,16); cone(tw,0.8,0.9,0xb8432f,0,12,0,12);
      // 대성당
      box(g,6,2.6,3.2,0xf4efe2,-4,1.4,-0.2); for(i=0;i<4;i++){ box(g,5.8,0.1,0.25,0xd8d0be,-4,0.7+i*0.6,1.5); } sph(g,1.6,0xaaa79c,-4,2.9,-0.2,1,0.6,1.1); cyl(g,0.05,0.05,0.8,0xd8b24a,-4,4,-0.2,4);
      LM.plate(g,'🇮🇹 피사의 사탑','이탈리아','#4a7a4a',0,1.6,5); } });

  /* 🕰️ 빅벤 */
  LM.site(G,{id:'bigben',name:'빅벤',emoji:'🕰️',pin:'🕰️ 빅벤',fact:'런던 웨스트민스터 궁전의 시계탑 (엘리자베스 타워)',hw:5,hd:5,seed:131,r:5,
    collide:[[0,0,1.8],[3.5,0,2.2,1.5]],
    build:function(g){ var SD=0xcbb27a, SD2=0xb59c66;
      box(g,3,6,3,SD,0,3,0); for(var i=0;i<4;i++) box(g,3.2,0.12,3.2,SD2,0,1+i*1.4,0); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ box(g,0.35,6,0.35,SD2,q[0]*1.5,3,q[1]*1.5); });
      box(g,3.2,0.3,3.2,SD2,0,6.1,0); box(g,3.6,3.2,3.6,SD,0,7.9,0); box(g,3.9,0.3,3.9,SD2,0,9.65,0);
      [[0,1.85,0],[0,-1.85,0],[1.85,0,PI/2],[-1.85,0,PI/2]].forEach(function(p){ var f=cyl(g,1.1,1.1,0.1,0xf4f0e0,p[0],7.9,p[1],24); f.rotation.x=p[2]?0:PI/2; if(p[2]){ f.rotation.z=PI/2; } f.rotation.y=0; box(g,0.08,0.8,0.05,0x1a1a1a,p[0]*1.02,8.1,p[1]*1.02); });
      box(g,3,0.3,3,SD2,0,9.9,0); box(g,2.2,1.4,2.2,SD,0,10.7,0); cone(g,1.9,3.4,0x4a6a58,0,13.1,0,4).rotation.y=PI/4; cyl(g,0.04,0.08,1.2,0xd8b24a,0,15.4,0,4);
      // 의회
      box(g,7,2.2,2.6,SD,3.5,1.1,0); for(i=0;i<7;i++) box(g,0.5,1.2,0.1,0x4a4a50,0.6+i*0.95,1.2,1.35); box(g,7,0.3,2.8,SD2,3.5,2.3,0);
      LM.plate(g,'🕰️ 빅벤','영국 런던','#6a5a3a',0,1.6,4.4); } });

  /* 🏟️ 콜로세움 */
  LM.site(G,{id:'colosseum',name:'콜로세움',emoji:'🏟️',pin:'🏟️ 콜로세움',fact:'고대 로마의 원형 경기장, 약 5만 명 수용',hw:9,hd:9,seed:137,r:8.5,
    collide:[[0,0,7.2]],
    build:function(g){ var TR=0xd9c7a0, TR2=0xc2ad80, N=26;
      for(var f=0;f<3;f++){ var y=f*2.4; var ring=new T.Mesh(new T.CylinderGeometry(7.6-f*0.25,7.8-f*0.25,2.4,N,1,true),LM.M(TR,{side:T.DoubleSide})); ring.position.y=y+1.2; g.add(ring);
        for(var k=0;k<N;k++){ var a=k/N*PI*2+f*0.06, rr=7.7-f*0.25; if(f===2&&k%5===0) continue; var ar=box(g,0.8,1.5,0.25,0x3a342c,Math.cos(a)*(rr+0.05),y+1.1,Math.sin(a)*(rr+0.05)); ar.rotation.y=-a+PI/2; box(g,0.8,0.1,0.35,TR2,Math.cos(a)*(rr+0.08),y+1.9,Math.sin(a)*(rr+0.08)).rotation.y=-a+PI/2; }
        cyl(g,7.9-f*0.25,7.9-f*0.25,0.25,TR2,0,y+2.45,0,N); }
      cyl(g,6,6,0.3,0xb89a66,0,0.2,0,N); for(var i=0;i<14;i++){ var a2=i/14*PI*2; box(g,0.4,1.2,0.4,TR2,Math.cos(a2)*(i%2?4.2:3.6),0.8,Math.sin(a2)*(i%2?4.2:3.6)); }
      for(i=0;i<5;i++) cyl(g,5.8-i*0.3,6.2-i*0.3,0.34,i%2?TR:TR2,0,0.42+i*0.34,0,N,{});
      LM.plate(g,'🏟️ 콜로세움','이탈리아 로마','#7a5a3a',0,1.8,8.6); } });

  /* 🏝️ 산토리니 */
  LM.site(G,{id:'santorini',name:'산토리니',emoji:'🏝️',pin:'🏝️ 산토리니',fact:'에게해 절벽 위 하얀 집과 파란 돔의 그리스 섬',hw:9,hd:7,seed:139,r:8,
    collide:[[-4.8,-1,3,3],[4.8,0,3,2.8]],
    build:function(g){ var WH=0xf8f6f0, BL=0x2f6fc0;
      function house(x,z,w,h,d,dome){ box(g,w,h,d,WH,x,h/2,z); box(g,w+0.1,0.12,d+0.1,0xe8e6de,x,h+0.04,z); if(dome){ var m=new T.Mesh(new T.SphereGeometry(Math.min(w,d)*0.42,14,8,0,PI*2,0,PI/2),LM.M(BL)); m.position.set(x,h+0.1,z); g.add(m); cyl(g,0.05,0.05,0.5,0xd8d8d8,x,h+Math.min(w,d)*0.42+0.4,z,4); } box(g,0.5,0.7,0.05,BL,x,h*0.4,z+d/2+0.03); }
      for(var r=0;r<3;r++) for(var c=0;c<6;c++){ var x=-8+c*3.1+(r%2)*0.9, z=-4+r*3.4; var h=1.6+((r*7+c*3)%3)*0.5; house(x,z,2.4,h,2.4,(r+c)%3===0); }
      // 풍차·종탑
      box(g,1.2,5,1.2,WH,0,2.5,-6); cyl(g,0.9,0.9,0.1,BL,0,5.1,-6,12); cone(g,0.8,1.2,BL,0,5.8,-6,12); box(g,0.6,0.9,0.08,0x2a2a30,0,4,-5.37);
      for(var t=0;t<3;t++) cyl(g,0.07,0.07,3,0x8a6a4a,-7+t*0.01,2,-5,4);
      box(g,20,0.3,0.4,0xe8e6de,0,0.15,6.2); [-8,-4,0,4,8].forEach(function(x,i){ sph(g,0.55,[0xd8408a,0xf0a030,0xc040c0][i%3],x,0.7,6.7); });
      LM.plate(g,'🏝️ 산토리니','그리스','#2a5aa0',0,1.8,6.9); } });
}});
})();
