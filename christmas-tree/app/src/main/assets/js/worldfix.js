/* worldfix.js — 🌉 남쪽 마을 동쪽 바다(지도에서는 왼쪽 파란 띠)를 건널 수 있게 다리를 놓는다.
 *  예전에는 해상 대교(z≈75) 하나뿐이라 그 밖에서는 동쪽(+x)으로 이동이 막혔다.
 *  물 판정(COL.inWater)을 직접 훑어 각 z 에서 물이 시작·끝나는 x 를 찾아 그 구간만 덮는다(모든 모듈이 물을 등록한 뒤 실행).
 */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL) return;
var COL=window.COL;
window.G3.register('worldfix',{ build:function(G){
  var root=new T.Group(); root.name='worldfix'; G.scene.add(root); this._r=root;
  var wood=G.mat(0xb8946a), rail=G.mat(0x8a6a44), pile=G.mat(0x7a5a3a), lamp=G.mat(0xffe08a,{roughness:0.4}); lamp.emissive=new T.Color(0xffe08a); lamp.emissiveIntensity=0.5; wood.polygonOffset=true; wood.polygonOffsetFactor=wood.polygonOffsetUnits=-16; /* 멀리서 물이 다리 판을 덮어 그리지 않게 */
  function box(w,h,d,m,x,y,z){ var o=new T.Mesh(new T.BoxGeometry(w,h,d),m); o.position.set(x,y,z); root.add(o); return o; }
  var made=[], ZS=[4,26,50,100,128,152,176, 190,215,240,265,290,312,330, [352,2,148],[385,2,148],[418,2,148],[446,2,148]];
  ZS.forEach(function(zz){ var z0=zz.length?zz[0]:zz, sx0=zz.length?zz[1]:16, sx1=zz.length?zz[2]:110;
    // 이미 걸을 수 있는 다리(해상 대교 등)가 있으면 건너뜀: 이 z 에서 x=20..90 구간을 걸어 보며 끊기는지 확인
    var ws=null, we=null; for(var x=sx0;x<=sx1;x+=0.5){ if(COL.inWater(x,z0)){ if(ws==null) ws=x; we=x; } }
    if(ws==null) return;                    // 물이 없음
    ws-=2.5; we+=2.5; var len=we-ws, cx=(ws+we)/2;
    COL.bridge(cx,z0,len/2,2.0);
    box(len,0.3,3.6,wood,cx,0.28,z0); /* 오동도 방파제(x 36)와 만나는 곳은 난간을 터서 지나다닌다 */ var gap=z0===312&&ws<34&&we>38; [-1.8,1.8].forEach(function(rz){ if(gap){ var l1=34.5-ws, l2=we-37.5; box(l1,0.5,0.14,rail,ws+l1/2,0.72,z0+rz); box(l2,0.5,0.14,rail,37.5+l2/2,0.72,z0+rz); } else box(len,0.5,0.14,rail,cx,0.72,z0+rz); });
    for(var p=ws+1.5;p<we;p+=6){ box(0.4,1.4,0.4,pile,p,-0.2,z0-1.7); box(0.4,1.4,0.4,pile,p,-0.2,z0+1.7); var l=new T.Mesh(new T.SphereGeometry(0.14,8,6),lamp); l.position.set(p,1.3,z0-1.8); root.add(l); }
    made.push([Math.round(cx),z0,Math.round(len)]);
  });
  window.__worldfix={bridges:made};
}, update:function(dt,G){ if(this._r) this._r.visible=G.state().MODE==='hub'; } });
})();
