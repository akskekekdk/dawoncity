/* cave_mouth.js — ⛰️ 마을의 동굴 입구 모양: 이끼 낀 바위 언덕에 뚫린 아치, 나무 문틀에 건 현판, 등불, 고사리와 돌.
 *  CAVEMOUTH(그룹, 종류, 씨앗, 바위색, {plate:function(그룹,x,y,z)}) — 앞 = -z, 바닥 = y 0. cave_gen.js 의 mouth 를 쓴다.
 */
(function(){
'use strict';
var T=window.THREE, G=window.CAVEGEN; if(!T||!G||!G.mouth) return; var PI=Math.PI, MT=null;
function vm(){ if(!MT){ MT=G3.mat(0xffffff,{roughness:.95}).clone(); MT.vertexColors=true; MT.side=T.DoubleSide; MT=G3.curveMat?G3.curveMat(MT):MT; } return MT; }
window.CAVEMOUTH=function(g,kind,seed,rock,o){ o=o||{}; var K=window.RIDEMODEL&&RIDEMODEL.kit, m=G.mouth(kind,seed,rock), q=new T.BufferGeometry(), R=G.rng(seed*31+7), L=[], i; q.setAttribute('position',new T.BufferAttribute(m.P,3)); q.setAttribute('normal',new T.BufferAttribute(m.N,3)); q.setAttribute('color',new T.BufferAttribute(m.C,3)); q.setIndex(m.I); var me=new T.Mesh(q,vm()); me.name='caveMouth'; g.add(me); if(!K) return g;
  var bx=K.bx, rod=K.rod, W=0x7a5634, W2=0x5e4026, hs=function(k){ return G.hash('m'+seed+k)/4294967296; };
  /* 문틀과 현판 받침 */ [-1,1].forEach(function(s){ L.push([bx(.17,3.3,.17,s*1.52,1.62,-1.06),W],[bx(.26,.14,.26,s*1.52,.05,-1.06),0x8a8680],[rod([s*1.52,2.62,-1.06],[s*1.05,3.12,-1.06],.05),W2]); }); L.push([bx(2.5,2.62,2.3,0,1.22,1.62),0x020203]); L.push([bx(3.70,.18,.22,0,3.28,-1.06),W],[bx(3.95,.07,.42,0,3.42,-1.06),W2],[bx(3.02,.64,.05,0,2.86,-1.00),W2]);
  /* 등불 */ [-1,1].forEach(function(s){ L.push([rod([s*1.52,2.30,-1.10],[s*1.52,2.30,-1.40],.018),0x3a3a40],[rod([s*1.52,2.30,-1.38],[s*1.52,2.18,-1.38],.010),0x3a3a40],[bx(.15,.03,.15,s*1.52,2.17,-1.38),0x3a3a40],[bx(.15,.03,.15,s*1.52,1.93,-1.38),0x3a3a40]); });
  /* 흩어진 돌과 고사리 */ for(i=0;i<9;i++){ var a=(i%2?1:-1)*(1.7+hs(i)*1.7), z=-1.5+hs(i+20)*1.3, s=.10+hs(i+40)*.16, d=new T.IcosahedronGeometry(s,0); d.scale(1.2,.7,1); d.rotateY(hs(i)*6); d.translate(a,s*.3,z); L.push([d.index?d.toNonIndexed():d,i%3?0x8c887e:0x77736a]); }
  if(kind!=='ice') for(i=0;i<6;i++){ var fx=(i%2?1:-1)*(1.95+hs(i+60)*1.1), fz=-1.2+hs(i+80)*.8; for(var k=0;k<7;k++){ var t=k/7*PI*2+hs(i), r=.30+hs(k+i*9)*.16, c=k%2?0x4c8a3c:0x3c7432; L.push([rod([fx,.03,fz],[fx+Math.cos(t)*r*.55,.26,fz+Math.sin(t)*r*.55],.022,.026,4),c],[rod([fx+Math.cos(t)*r*.55,.26,fz+Math.sin(t)*r*.55],[fx+Math.cos(t)*r,.16,fz+Math.sin(t)*r],.026,.004,4),c]); } }
  if(kind==='ice') for(i=0;i<11;i++){ var ix=-1.0+i*.2+(hs(i)-.5)*.1, H=2.42-1.18+Math.sqrt(Math.max(0,1.39-ix*ix)), l=.25+hs(i+9)*.5; L.push([rod([ix,H+.12,-.55],[ix,H-l,-.55],.05,.004,6),0xd8f0fa]); }
  if(kind==='mine'){ [-1,1].forEach(function(s){ L.push([rod([s*.30,.05,-2.2],[s*.30,.05,1.4],.028,.028,6),0x6a5a50]); L.push([bx(.16,2.3,.18,s*1.02,1.12,-.35),W2]); }); for(i=0;i<7;i++) L.push([bx(.95,.05,.16,0,.02,-2.0+i*.5),W2]); L.push([bx(2.3,.2,.22,0,2.28,-.35),W2]); }
  if(kind==='crystal'||kind==='amber') for(i=0;i<7;i++){ var gx=(i%2?1:-1)*(1.5+hs(i+3)*1.0), gz=-.9+hs(i+5)*.5, gl=.25+hs(i+7)*.45; L.push([rod([gx,.02,gz],[gx+(hs(i)-.5)*.3,gl,gz-.1],.075,.05,6),kind==='amber'?0xe89a3a:0xb48af0],[rod([gx+(hs(i)-.5)*.3,gl,gz-.1],[gx+(hs(i)-.5)*.36,gl+.12,gz-.12],.05,.003,6),kind==='amber'?0xf6bc6a:0xd0b2ff]); }
  if(kind==='moss'||kind==='bat') for(i=0;i<5;i++){ var vx=-1.1+i*.55+(hs(i)-.5)*.3, vh=2.55+hs(i)*.2; L.push([rod([vx,vh,-.62],[vx+.05,vh-.5-hs(i+2)*.6,-.72],.022,.008,5),0x4a7a38]); }
  var mm=new T.Mesh(K.merge(L.map(function(e){ return e; })),K.mat()); g.add(mm); var gm=new T.MeshBasicMaterial({color:0xffdf9a}), gb=[bx(.11,.20,.11,1.52,2.05,-1.38),bx(.11,.20,.11,-1.52,2.05,-1.38)]; gb.forEach(function(e){ g.add(new T.Mesh(e,G3.curveMat(gm))); }); if(o.plate) o.plate(g,0,2.86,-1.04); return g; };
})();
