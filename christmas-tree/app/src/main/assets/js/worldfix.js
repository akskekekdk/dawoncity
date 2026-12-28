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
  var steel=G.mat(0x6a727c), edge=G.mat(0xf2c230), tower=G.mat(0xd8d2c4), red=G.mat(0xd8402f), white=G.mat(0xf6f4ee), gates=[], GATE={215:60,240:59.6,265:60.4,290:57.2,312:52.1}; /* 크루즈 뱃길(activities.js CR_PTS)과 만나는 x */
  function box(w,h,d,m,x,y,z){ var o=new T.Mesh(new T.BoxGeometry(w,h,d),m); o.position.set(x,y,z); root.add(o); return o; }
  var made=[], later=[], segs=[], ZS=[4,26,50,100,128,152,176, 190,215,240,265,290,312, [352,2,148],[385,2,148],[418,2,148],[446,2,148]];
  ZS.forEach(function(zz){ var z0=zz.length?zz[0]:zz, sx0=zz.length?zz[1]:16, sx1=zz.length?zz[2]:110;
    // 이미 걸을 수 있는 다리(해상 대교 등)가 있으면 건너뜀: 이 z 에서 x=20..90 구간을 걸어 보며 끊기는지 확인
    var ws=null, we=null; for(var x=sx0;x<=sx1;x+=0.5){ if(COL.inWater(x,z0)){ if(ws==null) ws=x; we=x; } }
    if(ws==null) return;                    // 물이 없음
    ws-=2.5; we+=2.5; var len=we-ws, cx=(ws+we)/2;
    COL.bridge(cx,z0,len/2,2.0);
    /* 배가 다니는 바다(여수)의 다리는 가운데 5m 가 위로 열리는 도개교다 */ var gx=GATE[z0], G0=gx-2.5, G1=gx+2.5, has=gx!=null&&ws<G0-1&&we>G1+1;
    made.push([Math.round(cx),z0,Math.round(len)]);
    function span(par,x0,x1,ox){ var l=x1-x0, c=(x0+x1)/2-ox; function pt(w,h,d,m,x,y,z){ var o=new T.Mesh(new T.BoxGeometry(w,h,d),m); o.position.set(x,y,z); par.add(o); } pt(l,.3,3.6,wood,c,.28,par===root?z0:0); return pt; }
    function rails(x0,x1){ [-1.8,1.8].forEach(function(rz){ /* 오동도 방파제(x 36)와 만나는 곳은 난간을 터서 지나다닌다 */ var P=z0===312&&x0<34&&x1>38?[[x0,34.5],[37.5,x1]]:[[x0,x1]]; P.forEach(function(q){ box(q[1]-q[0],.5,.14,rail,(q[0]+q[1])/2,.72,z0+rz); }); }); }
    if(has){ var g={x:gx,z:z0,o:0,leaf:[],bar:[],wall:[]}; [[G0,1],[G1,-1]].forEach(function(q){ var L=new T.Group(), s=q[1]; L.position.set(q[0],0,z0); root.add(L); var pt=span(L,Math.min(q[0],q[0]+s*2.47),Math.max(q[0],q[0]+s*2.47),q[0]); [-1.8,1.8].forEach(function(rz){ pt(2.46,.5,.14,rail,s*1.24,.72,rz); }); for(var k=0;k<3;k++) pt(.14,.1,3.4,steel,s*(.4+k*.85),.09,0); pt(.1,.02,3.5,edge,s*2.4,.44,0); L.userData.s=s; g.leaf.push(L);
      [-1.95,1.95].forEach(function(rz){ box(.42,2.5,.42,tower,q[0]-s*.3,.8,z0+rz); box(.54,.14,.54,red,q[0]-s*.3,2.1,z0+rz); }); var l1=new T.Mesh(new T.SphereGeometry(.13,8,6),G.mat(0x3ad06a)); l1.material.emissive=new T.Color(0x2ad05a); l1.material.emissiveIntensity=.9; l1.position.set(q[0]-s*.3,2.3,z0-1.95); root.add(l1); g.lamp=(g.lamp||[]).concat([l1.material]);
      var bar=new T.Group(); bar.position.set(q[0]-s*.62,1.0,z0-1.8); for(k=0;k<6;k++){ var o=new T.Mesh(new T.BoxGeometry(.07,.09,.6),k%2?white:red); o.position.set(0,0,.3+k*.6); bar.add(o); } bar.rotation.x=-PI/2; root.add(bar); g.bar.push(bar); var w=COL.box(q[0]-s*.62,z0,.12,1.9); w.dead=true; g.wall.push(w); }); gates.push(g); }
    /* 상판은 도로가 다 놓인 뒤에 깐다(lay): 물 위에만, 찻길이 지나는 자리는 비운다 */ later.push(function(){ var N=Math.ceil((we-ws)/.5), R=[], W=[], a=null, i, k; for(i=0;i<=N;i++){ var x=ws+i*.5; R.push([-1.7,0,1.7].some(function(d){ return DRIVEREAL.at(x,z0+d)==='r'; })||has&&x>G0-.05&&x<G1+.05); W.push(COL.inWater(x,z0-2.6)||COL.inWater(x,z0+2.6)); }
      function ok(i){ if(i<0||i>N||R[i]) return false; for(k=-4;k<=4;k++) if(W[i+k]) return true; return false; }
      for(i=0;i<=N+1;i++){ if(ok(i)){ if(a==null) a=i; continue; } if(a==null) continue; var x0=ws+a*.5, x1=ws+(i-1)*.5; a=null; if(has){ if(Math.abs(x1-G0)<.8) x1=G0; if(Math.abs(x0-G1)<.8) x0=G1; } if(x1-x0<1.2) continue; span(root,x0,x1,0); rails(x0,x1); segs.push([x0,x1,z0]);
        for(var p=x0+1.5;p<x1-.4;p+=6){ if(has&&p>G0-.6&&p<G1+.6) continue; box(0.4,1.4,0.4,pile,p,-0.2,z0-1.7); box(0.4,1.4,0.4,pile,p,-0.2,z0+1.7); var l=new T.Mesh(new T.SphereGeometry(0.14,8,6),lamp); l.position.set(p,1.3,z0-1.8); root.add(l); } } });
  });
  window.__worldfix={bridges:made,gates:gates,segs:segs,lay:function(){ this.lay=null; later.forEach(function(f){ f(); }); }};
}, update:function(dt,G){ if(this._r) this._r.visible=G.state().MODE==='hub'; var W=window.__worldfix; if(!W||!W.gates||G.state().MODE!=='hub') return; var S=G.state(), P=S.P, ship=window.RIDE&&RIDE.VEH&&RIDE.VEH.cruise, B=window.BOAT;
  W.gates.forEach(function(g){ if(Math.abs(P.pz-g.z)>90||Math.abs(P.px-g.x)>110) return; var by=B&&B.riding&&Math.abs(B.z-g.z)<13&&Math.abs(B.x-g.x)<9, dz=ship?ship.position.z-g.z:99, mv=ship&&g.sz!=null?Math.abs(ship.position.z-g.sz)/Math.max(.001,dt):0, sh=ship&&ship.visible&&Math.abs(ship.position.x-g.x)<6&&(Math.abs(dz)<7||Math.abs(dz)<15&&(g.mt=mv>.25?1.5:Math.max(0,(g.mt||0)-dt))>0), want=by||sh?1:0; g.sz=ship?ship.position.z:null; /* 옆 부두에 서 있는 배에는 닫아 두고, 움직일 때만 연다 */
    /* 열릴 때 가운데에 서 있으면 가까운 쪽으로 물러난다 */ var on=want&&!P.seat&&!(B&&B.riding)&&Math.abs(P.pz-g.z)<2.2&&Math.abs(P.px-g.x)<3.35; if(on){ P.px+=(P.px<g.x?-1:1)*Math.min(.1,dt)*3.4; want=g.o; if(!g.say){ g.say=true; if(window.showToast) try{ showToast('🌉 도개교가 열려요! 배가 지나갈 때까지 잠깐 기다려요'); }catch(e){} } } if(!want&&!g.o) g.say=false;
    if(want===g.o) return; g.o+=Math.max(-dt*.42,Math.min(dt*.62,want-g.o)); if(Math.abs(g.o-want)<.004) g.o=want; var e=g.o*g.o*(3-2*g.o); g.leaf.forEach(function(L){ L.rotation.z=L.userData.s*e*1.18; }); g.bar.forEach(function(b){ b.rotation.x=-PI/2*(1-Math.min(1,g.o*4)); }); g.wall.forEach(function(w){ w.dead=g.o<.04; }); g.lamp.forEach(function(m){ var c=g.o>.02?0xff3a2a:0x2ad05a; m.color.setHex(c); m.emissive.setHex(c); }); }); } });
})();
