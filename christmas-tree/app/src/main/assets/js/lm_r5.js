/* lm_r5.js — 명소 5라운드: 🌎 아메리카·아프리카·오세아니아 (자유의 여신상 · 금문교 · 기자 피라미드+스핑크스 · 시드니 오페라하우스 · 리우 예수상) */
(function(){
'use strict'; if(!window.LM) return;
var PI=Math.PI, T=LM.T, box=LM.box, cyl=LM.cyl, cone=LM.cone, sph=LM.sph;
G3.register('lm_r5',{ build:function(G){ if(!LM.ready) return;
  /* 🗽 자유의 여신상 */
  LM.site(G,{id:'liberty',name:'자유의 여신상',emoji:'🗽',pin:'🗽 자유의 여신상',fact:'미국 뉴욕항의 청동상, 프랑스가 선물한 자유의 상징',hw:6,hd:6,seed:149,r:5.5,
    collide:[[0,0,2.6]],
    build:function(g){ var CP=0x6fb59a, CP2=0x5aa088, ST=0xbfb8a8;
      box(g,6.4,0.6,6.4,0x8f8a7c,0,0.3,0); box(g,4.8,1.2,4.8,ST,0,1.2,0); box(g,3.6,2.8,3.6,ST,0,3.2,0); box(g,4.2,0.3,4.2,0xa9a292,0,4.7,0);
      cyl(g,1.1,1.5,2.2,CP2,0,5.9,0,10); cyl(g,0.95,1.1,0.6,CP,0,6.9,0,10); sph(g,0.7,CP,0,7.7,0,1,1.1,1);
      for(var i=0;i<7;i++){ var a=-PI*0.55+i*PI*0.18, rr=0.78; cone(g,0.1,1.1,CP,Math.sin(a)*0.5,8.5+Math.cos(a)*0.35,Math.cos(a+PI)*0.1+0.0,5).rotation.z=-a*0.9; }
      // 횃불 든 팔
      var arm=cyl(g,0.22,0.3,3.2,CP2,0.9,8.1,0,8); arm.rotation.z=-0.25; cyl(g,0.28,0.2,0.5,CP,1.3,9.8,0,8); sph(g,0.35,LM.glow(0xffc040,1).color.getHex(),1.3,10.4,0); var fl=new T.Mesh(new T.ConeGeometry(0.28,0.8,8),LM.glow(0xffb030,1)); fl.position.set(1.3,10.9,0); g.add(fl);
      // 서판 든 팔
      box(g,0.95,1.3,0.22,CP,-1.0,6.8,0.35); box(g,0.2,0.9,0.5,CP2,-0.7,6.2,0.4);
      cyl(g,0.9,0.9,0.2,CP2,0,5.15,0,14);
      LM.plate(g,'🗽 자유의 여신상','미국 뉴욕','#3a7a6a',0,1.6,3.6); } });

  /* 🌁 금문교 */
  LM.site(G,{id:'goldengate',name:'금문교',emoji:'🌁',pin:'🌁 금문교',fact:'샌프란시스코 만을 가로지르는 주황빛 현수교',hw:16,hd:4,seed:151,r:8,
    collide:[[-12,0,1.2],[12,0,1.2]],
    build:function(g){ var OR=0xc8472a; box(g,38,0.5,3.6,0x5a5d64,0,2.6,0); box(g,38,0.2,0.2,0xe8e0c8,0,2.9,0);
      [-12,12].forEach(function(x){ [-1.5,1.5].forEach(function(z){ box(g,0.9,14,0.9,OR,x,7,z); }); [4.6,8.6,12.6].forEach(function(y){ box(g,0.7,0.5,4.1,OR,x,y,0); }); });
      [-1.5,1.5].forEach(function(z){ var pts=[]; for(var k=0;k<=24;k++){ var x=-19+k*38/24, t=(x+12)/24, y=(Math.abs(x)>12)?(14-(Math.abs(x)-12)*1.55):(4+(14-4)*Math.pow(2*Math.abs(t)-1,2)*0+ (Math.pow(x/12,2)*10)); pts.push([x,Math.max(3.2,y)]); }
        for(k=0;k<pts.length-1;k++){ var a=pts[k], b=pts[k+1], L=Math.hypot(b[0]-a[0],b[1]-a[1]); var c=new T.Mesh(new T.CylinderGeometry(0.1,0.1,L,5),LM.M(OR)); c.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,z); c.rotation.z=Math.atan2(b[0]-a[0],b[1]-a[1])*-1+PI/2*0-0; c.rotation.z=-Math.atan2(b[0]-a[0],b[1]-a[1]); g.add(c); if(k%2===0&&a[1]>3.6&&Math.abs(a[0])<12) box(g,0.04,a[1]-2.7,0.04,0xe8c0a0,a[0],(a[1]+2.7)/2,z); } });
      for(var f=0;f<8;f++) sph(g,2.6+(f%3)*0.5,0xe8e4de,-16+f*4.6,0.6,-4.6+(f%2)*9.6,1.4,0.3,1,{transparent:true,opacity:0.55});   // 안개
      [-17,-6,6,17].forEach(function(x){ cyl(g,0.5,0.6,2.6,0x8a8d95,x,1.3,0); });
      LM.plate(g,'🌁 금문교','미국 샌프란시스코','#b0432a',0,1.8,3.2); } });

  /* 🔺 기자 피라미드 + 스핑크스 */
  LM.site(G,{id:'giza',name:'기자 피라미드·스핑크스',emoji:'🔺',pin:'🔺 피라미드',fact:'4500년 전 이집트 파라오의 무덤, 쿠푸왕 대피라미드는 147m',hw:11,hd:9,seed:157,r:9,
    collide:[[-3,-2,4.6,4.4],[6.4,-3.4,2.6,2.6],[-5,6,1.9,1.2]],
    build:function(g){ var SA=0xe2c88a, SA2=0xd2b676;
      function pyr(x,z,s,h){ var p=new T.Mesh(new T.ConeGeometry(s*0.72,h,4),LM.M(SA)); p.position.set(x,h/2,z); p.rotation.y=PI/4; g.add(p); for(var i=1;i<6;i++){ var y=i*h/6.5, w=s*(1-i/6.5); box(g,w+0.02,0.07,w+0.02,SA2,x,y,z); } }
      pyr(-3,-2,9,8.4); pyr(6.4,-3.4,5.2,5); pyr(10,3,3,3);
      // 스핑크스
      box(g,1.4,0.9,3.2,SA2,-5,0.45,6.5); box(g,1.1,0.9,1.4,SA,-5,1.2,5.2); box(g,0.9,0.9,0.9,SA,-5,2.1,5.1); sph(g,0.5,SA2,-5,2.6,5.1,1,1,1); box(g,0.35,0.3,0.1,0x1a1a1a,-5,2.62,4.6);
      box(g,0.4,0.3,0.7,SA2,-5.5,0.35,4.1); box(g,0.4,0.3,0.7,SA2,-4.5,0.35,4.1);
      // 낙타
      [-9,-7.8].forEach(function(x,i){ box(g,0.5,0.55,1.1,0x9b7a4a,x,0.8,8); box(g,0.25,0.6,0.25,0x9b7a4a,x,1.35,8.7).rotation.x=-0.4; sph(g,0.2,0x9b7a4a,x,1.7,8.95); sph(g,0.28,0x9b7a4a,x,1.3,8); for(var l=0;l<4;l++) box(g,0.1,0.55,0.1,0x7a5a3a,x+(l%2?0.15:-0.15),0.28,8+(l<2?0.4:-0.4)); });
      for(var p=0;p<2;p++) cyl(g,0.12,0.15,2.6,0x6a5a3a,-10+p*1.2,1.3,-8,6), sph(g,0.7,0x4a7a3a,-10+p*1.2,2.8,-8,1.2,0.5,1.2);
      LM.plate(g,'🔺 기자 피라미드','이집트','#9a7a3a',0,1.8,10.4); } });

  /* 🎭 시드니 오페라하우스 */
  LM.site(G,{id:'sydney',name:'시드니 오페라하우스',emoji:'🎭',pin:'🎭 오페라하우스',fact:'조개껍데기 지붕이 겹쳐진 호주의 공연장',hw:9,hd:6,seed:163,r:7.5,
    collide:[[0,0,7.5,3.6]],
    build:function(g){ var SH=0xf6f3ea, SH2=0xe6e2d6; box(g,18,1.2,8,0xcfc8b8,0,0.6,0);
      function shell(x,z,s,rot,h){ for(var i=0;i<3;i++){ var m=new T.Mesh(new T.SphereGeometry(s*(1-i*0.14),16,10,0,PI*0.5,0,PI/2),LM.M(i%2?SH:SH2,{side:T.DoubleSide})); m.position.set(x+i*s*0.28*Math.cos(rot),1.2,z+i*s*0.1); m.rotation.set(0,rot+PI,-0.0); m.scale.set(1.2,h/s,0.7); g.add(m);
          var m2=m.clone(); m2.rotation.y=rot; m2.position.x=x-i*s*0.28*Math.cos(rot); g.add(m2); } }
      shell(-4.2,-0.4,3.4,0.2,6.8); shell(2.6,0.2,3.0,-0.2,5.8); shell(7,0.6,1.7,0.3,3);
      box(g,17,0.25,0.2,0x6a8a9a,0,1.4,3.9); for(var i=0;i<9;i++) box(g,0.1,1.1,0.1,0x6a8a9a,-8+i*2,1.9,3.9);
      for(i=0;i<9;i++){ sph(g,0.5,0x3a9ab8,-9+i*2.3,0.3,5.4+((i*7)%3)*0.4,1,0.3,1,{transparent:true,opacity:0.0}); }
      LM.plate(g,'🎭 시드니 오페라하우스','호주','#3a7a9a',0,1.8,4.6); } });

  /* ⛪ 리우 예수상 */
  LM.site(G,{id:'redeemer',name:'리우 예수상',emoji:'⛪',pin:'⛪ 코르코바두 예수상',fact:'브라질 코르코바두 산 위에서 두 팔을 벌린 높이 30m 상',hw:6,hd:6,seed:167,r:5.5,
    collide:[[0,0,2.6]],
    build:function(g){ var W=0xf2efe8;
      var m=new T.Mesh(new T.ConeGeometry(5.5,3.4,10),LM.M(0x6a8f55)); m.position.y=1.7; g.add(m); for(var i=0;i<6;i++) cone(g,0.7,1.6,0x4a7a46,-3+i*1.2,3.2,2.2+((i*5)%3)*0.4,5);
      box(g,3.6,0.9,3.6,0xcfc9ba,0,3.5,0); box(g,2.6,0.8,2.6,0xdad4c6,0,4.35,0); box(g,1.7,2.2,1.4,W,0,5.9,0);
      cone(g,0.95,3.4,W,0,8.6,0,12).scale.set(1,1,0.8); sph(g,0.45,W,0,10.6,0,1,1.15,0.95); box(g,9,0.5,0.55,W,0,9.7,0); box(g,1.2,0.6,0.7,W,0,9.7,0);
      var halo=new T.Mesh(new T.TorusGeometry(1.5,0.05,6,24),LM.glow(0xfff0a0,0.9)); halo.position.set(0,9.6,0.1); g.add(halo);
      sph(g,0.8,0xe8f0f8,3,1.2,-3.4,1.8,0.4,1,{transparent:true,opacity:0.7});
      LM.plate(g,'⛪ 리우 예수상','브라질','#4a7a5a',0,1.6,4); } });
}});
})();
