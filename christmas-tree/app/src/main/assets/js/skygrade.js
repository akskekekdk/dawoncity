/* skygrade.js — 시간대별 하늘·안개·빛 색 보정(일출/한낮/골든아워/황혼). weather.js 보다 먼저 실행되어
 * 날씨 흐림(회색 섞기)이 이 색 위에 얹힌다. 엔진의 낮/밤 보간(applyDayNight) 결과에 색만 더 입힌다.
 * 기법 아이디어: 동물의 숲류의 부드러운 파스텔 하늘, 마인크래프트류의 일출/일몰 색띠(여기선 안개색으로 표현).
 * 끄기: window.GFX.tod=false
 */
(function(){
'use strict';
if(!window.G3) return;
var T=THREE; window.GFX=window.GFX||{}; if(GFX.tod==null) GFX.tod=true;
var C=function(h){ return new T.Color(h); };
var cDawnFog=C(0xf7c4c8), cDuskFog=C(0xffb98a), cTwi=C(0x4a3f7c), cNoonFog=C(0xa6d4f2);
var cWarmSun=C(0xff9c5a), cWarmHemi=C(0xffd8c0), cTwiAmb=C(0x6a5aa0);
var tmp=new T.Color();
function sstep(a,b,x){ x=Math.max(0,Math.min(1,(x-a)/(b-a))); return x*x*(3-2*x); }
function bump(h,c,w){ var d=(h-c)/w; return Math.exp(-d*d); }
var S=window.SKYTOD={g:0,dawn:0,dusk:0,tw:0,hour:12};
G3.register('skygrade',{
  update:function(dt,G){
    if(!GFX.tod||G.state().MODE!=='hub') return;
    var h=(window.T2&&T2.hour)?T2.hour():12, na=G.night(), L=G.lights, sc=G.scene;
    var dawn=bump(h,6.4,0.9), dusk=bump(h,18.3,1.15), g=Math.max(dawn,dusk);
    var tw=sstep(0.35,0.75,na)*(1-sstep(0.85,1,na))*(h>12?1:0.6);    // 황혼/여명의 보랏빛
    var noon=(1-na)*(1-g);
    S.g=g; S.dawn=dawn; S.dusk=dusk; S.tw=tw; S.hour=h;
    // 안개색(=지평선·멀리 보이는 땅 색)
    var f=sc.fog.color;
    f.lerp(cNoonFog,noon*0.32);
    f.lerp(dawn>dusk?cDawnFog:cDuskFog,Math.min(1,g*0.62));
    f.lerp(cTwi,tw*0.45);
    G.renderer.setClearColor(f,1);
    // 태양빛: 낮은 해는 주황, 방향도 시간에 따라 이동(낮은 해 = 옆에서 비스듬히)
    var L1=L.sun, ang=Math.max(0,Math.min(1,(h-6)/12))*Math.PI, el=Math.sin(ang);
    L1.color.lerp(cWarmSun,g*0.7*(1-na*0.6)); L1.intensity*=1+0.1*g;
    L1.position.set(6+Math.cos(ang)*10, 5+el*9, 4);
    L.hemi.color.lerp(cWarmHemi,g*0.5*(1-na)); L.hemi.groundColor.lerp(cWarmSun,g*0.18*(1-na));
    L.ambient.color.lerp(cTwiAmb,tw*0.5);
  }
});
})();
