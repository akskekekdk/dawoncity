/* ss_far.js — 🌆 성수동 바깥 배경 도시(리드). 동쪽·남쪽 담 너머로 이어져 보이는 낮은 건물·아파트 덩어리와 둘레 나무. 들어갈 수 없는 곳이라 덩어리와 창 띠만 만든다(한 채 100삼각형 이하). */
(function(){
'use strict';
var SS=window.SS; if(!SS||!SS.module) return; var K=SS.K, r=SS.rng('far'), U=[];
function add(x,z,ry,row){ var ap=row===2&&r()<.55; U.push({x:x,z:z,ry:ry,w:ap?22+r()*8:10+r()*9,d:ap?9:9+r()*4,h:ap?26+r()*16:row===2?11+r()*9:6+r()*7,ap:ap,c:ap?[0xa8a498,0x9a9da0,0xaaa08e][r()*3|0]:SS.tint([0x7a3a2a,0x6a3226,0x84503c,0x8a8478,0x77736c,0x9a8f7e][r()*6|0],.08,r)}); }
/* 동쪽 두 줄(앞면이 −x), 남쪽 두 줄(앞면이 +z). 고가철도 자리는 비운다 */
for(var z=K.Z0-8;z<K.Z1-10;z+=17){ if(Math.abs(z-K.RAIL.z)>20) add(K.X1+13+r()*2,z,Math.PI/2,1); }
for(z=K.Z0;z<K.Z1-20;z+=31){ if(Math.abs(z-K.RAIL.z)>26) add(K.X1+42+r()*6,z,Math.PI/2,2); }
for(var x=K.X0+12;x<K.X1;x+=17) add(x,K.Z0-13-r()*2,Math.PI,1);
for(x=K.X0+20;x<K.X1;x+=31) add(x,K.Z0-41-r()*4,Math.PI,2);
SS.module('far',{units:U,build:function(o,B,near){ B.at(o.x,K.Y,o.z,o.ry); B.stage('09_far'); var w=o.w,d=o.d,h=o.h,fh=o.ap?2.7:2.9,n=Math.floor((h-1)/fh),i;
  B.box('m',o.c,0,0,0,w,h,d,{top:0x55575a}); B.box('m',SS.mix(o.c,0x303030,.35),0,h,0,w,.45,d,{top:0x4a4c50}); if(o.ap) B.box('m',0x8d8a82,-w*.2,h+.45,0,4,2.6,4);
  /* 창 띠: 앞은 층마다, 옆은 가운데 한 칸 */ for(i=0;i<n&&i<13;i++){ var y=1+i*fh, k=(i*7+(o.x|0))%5<2?'w':'g'; B.quad(k,0x2c3a46,[w*.42,y,-d/2-.05],[-w*.42,y,-d/2-.05],[-w*.42,y+1.3,-d/2-.05],[w*.42,y+1.3,-d/2-.05]); }
  if(near) for(i=1;i<4;i++) B.box('m',o.c,-w*.42+w*.84*i/4,0,-d/2-.06,.5,h,.12,{no:'bt'}); }});
})();
