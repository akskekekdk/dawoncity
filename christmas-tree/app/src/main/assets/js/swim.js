/* swim.js — 🏊 강·호수·바다 수영: 물가에서 물 쪽으로 걸어 들어가면 엎드려 접영(버터플라이)으로 헤엄쳐 건널 수 있다.
 *   · 물에 들어가면 SWIM.on=true — 걷기보다 느리고(×0.62) 물결 링이 퍼지며, 땅에 닿으면 자동으로 걸어서 올라온다.
 *   · 이동은 index.html 이 SWIM.step() 으로 한다(고체·건물은 그대로 막고 '물' 판정만 무시).
 *   · 포즈는 characters.js 가 s.swim 을 보고 그린다(두 팔 동시 스트로크 + 돌고래 발차기). 파트너·강아지도 물에 들어가면 따라 헤엄. */
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3||!window.COL) return;
var S=window.SWIM={on:false,speedK:0.62,t:0,toastT:0};
var WY=0.14, rings=[], grp=null, last=0;
function inW(x,z){ return COL.inWater(x,z); }
/* 이동용 '수영 허용' 판정(index.html 이 남자·강아지 COL.move 에 넘김): 여자가 헤엄치는 동안은 두 동행도 물에 들어갈 수 있다(물가에서 막혀 순간이동하는 것 방지) */
S.wet=function(s){ if(inW(s.px,s.pz)) return true; var g=window.G3&&G3.state(); return !!(S.on&&g&&(s===g.M3||s===g.D3)&&!s.seat); };
S.surfaceY=function(x,z){ return WY; };
S.step=function(P,nx,nz,r){
  if(!S.on){
    var carried=window.PIGGY&&PIGGY.on;
    if(!carried){
      if(inW(P.px,P.pz)) S.on=true;                                   // 물 위에 서 있게 된 경우(스폰·하차 등) → 헤엄으로 빠져나온다
      else if((nx!==P.px||nz!==P.pz)&&inW(nx,nz)){ var q=COL.resolve(nx,nz,r); if(Math.abs(q[0]-nx)+Math.abs(q[1]-nz)<0.05) S.on=true; }
    }
    if(S.on) S.t=0;
  }
  var res=COL.move(P.px,P.pz,nx,nz,r,S.on?{swim:true}:undefined);
  if(S.on&&!inW(res[0],res[1])&&S.t>0.25) S.on=false;                  // 땅에 닿음
  return res; };
G3.register('swim',{
  build:function(G){
    grp=new T.Group(); grp.name='swimfx'; G.scene.add(grp);
    for(var i=0;i<9;i++){ var m=new T.Mesh(new T.RingGeometry(0.62,0.74,28),G.mat(0xffffff,{transparent:true,opacity:0.5,depthWrite:false})); m.rotation.x=-Math.PI/2; m.visible=false; m.renderOrder=6; m.material.side=T.DoubleSide; grp.add(m); rings.push(m); } },
  update:function(dt,G){ var st=G.state(), P=st.P; if(dt>0.1) dt=0.1;
    if(st.MODE!=='hub'){ if(S.on) S.on=false; P.swim=false; if(grp) grp.visible=false; return; }
    grp.visible=true; S.t+=dt; S.toastT-=dt;
    if(S.on!==!!P.swim){ if(S.on&&S.toastT<=0){ try{ showToast('🏊 접영으로 헤엄쳐요! 반대편 땅까지 가 보세요'); }catch(e){} S.toastT=25; } }
    P.swim=S.on; st.M3.swim=!st.M3.seat&&inW(st.M3.px,st.M3.pz); st.D3.swim=!st.D3.seat&&inW(st.D3.px,st.D3.pz)&&!(window.PIGGY&&PIGGY.on);   // 자세는 실제로 물 위에 있을 때만
    if(S.on&&(window.TAXI&&TAXI.active)){ S.on=false; }
    var any=S.on||st.M3.swim||st.D3.swim; last+=dt;
    var src=[]; if(S.on) src.push([P.px,P.pz,Math.hypot(P.vx||0,P.vz||0)>0.3?1:0.55]); if(st.M3.swim) src.push([st.M3.px,st.M3.pz,st.M3.moving?1:0.55]); if(st.D3.swim) src.push([st.D3.px,st.D3.pz,st.D3.moving?0.8:0.5]);
    for(var i=0;i<rings.length;i++){ var m=rings[i], q=src[Math.floor(i/3)];
      if(!any||!q){ m.visible=false; continue; }
      var u=((performance.now()*0.0009+(i%3)/3)%1), sp=q[2];
      m.visible=true; m.position.set(q[0],WY+0.05+i*0.004,q[1]); var sc=0.7+u*1.9*sp+0.2; if(Math.floor(i/3)>0) sc*=0.7; m.scale.set(sc,sc,sc); m.material.opacity=0.55*(1-u)*(1-u); } }
});
})();
