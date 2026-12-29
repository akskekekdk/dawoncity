/* sit.js — 🪑 앉아서 쉬기: 마을 벤치·정류장 의자·내가 놓은 의자에 실제로 앉는다.
 *  벤치를 만드는 모듈이 window.BENCH 에 {x,z,h(앞을 보는 방향),y(앉는 면 높이),w(반폭),abs(높이가 월드값),c(충돌),stop} 을 넣어 두면
 *  가까이 갔을 때 "앉기" 단추가 뜬다. 길 정리로 치워진 벤치는 충돌이 없으므로 저절로 빠진다. 조이스틱을 움직이면 일어난다. */
(function(){
'use strict';
var S=window.SIT={on:false,riding:false}, B=window.BENCH=window.BENCH||[], T2, G3=window.G3, COL, near=null, nt=0, mine=[], home=[0,0], say=0, up=0, t=0, last='';
function gy(x,z){ return window.GH?GH(x,z):0; }
function pick(a){ var s; for(var k=0;k<6;k++){ s=a[Math.random()*a.length|0]; if(s!==last) break; } return last=s; }
/* 앉아 있는 동안의 한마디: 시각·날씨·계절·앞에 보이는 것에 맞춘다 */
function line(b){ var h=T2.hour(), w=window.WEATHER&&WEATHER.kind, sn=T2.season(), L=[], x=b.x+Math.sin(b.h)*7, z=b.z+Math.cos(b.h)*7;
  if(b.fire) return pick(['🔥 타닥타닥, 장작 타는 소리가 포근해요','🍡 마시멜로가 노릇노릇 익어 가요','✨ 불티가 밤하늘로 올라가요','🧤 불 쪽으로 손을 뻗으니 따뜻해요','🐶 강아지가 불 앞에서 꾸벅꾸벅 졸아요','🎸 어디선가 기타 소리가 들려와요']);
  if(b.stop) L.push('🚌 버스가 오는지 길 저쪽을 내다봤어요','🚏 정류장 지붕 아래라 아늑해요');
  if(COL.inWater(x,z)) L.push('🌊 물결이 반짝이는 걸 한참 바라봤어요','🦆 물 냄새가 나는 바람이 불어와요');
  if(w==='rain'||w==='storm') L.push('🌧️ 우산에 떨어지는 빗소리가 좋아요'); else if(w==='snow') L.push('❄️ 어깨에 눈이 살짝 내려앉았어요','☕ 따뜻한 코코아 생각이 나요');
  else if(h>=5&&h<9) L.push('🌅 아침 공기가 상쾌해요','🐦 새들이 먼저 일어나 있네요'); else if(h>=17&&h<20) L.push('🌇 하늘이 노을빛으로 물들어요','🏠 저녁 짓는 냄새가 솔솔 나요'); else if(h>=20||h<5) L.push('🌙 가로등 아래 조용한 밤이에요','✨ 별이 하나둘 보여요'); else L.push('☀️ 볕이 등을 따뜻하게 데워 줘요','😌 지나가는 사람들을 구경했어요');
  L.push({spring:'🌸 꽃잎이 무릎 위에 내려앉았어요',summer:'🍃 나무 그늘에서 땀을 식혀요',autumn:'🍂 낙엽 구르는 소리가 들려요',winter:'🧣 셋이 꼭 붙어 앉으니 덜 추워요'}[sn]||'😌 잠깐 쉬었다 가요','🐶 강아지가 발치에 엎드려 하품을 해요'); return pick(L); }
function busy(){ return !!(window.ACT&&ACT.riding||window.CAR&&CAR.driving||window.TAXI&&TAXI.active||window.BUS&&BUS.riding||window.RIDE&&RIDE.riding||window.BOAT&&BOAT.riding||window.BALLOON&&BALLOON.riding||window.CABLE&&CABLE.riding||window.TRAFFIC&&TRAFFIC.riding); }
function drop(){ var s=G3.state(); [s.P,s.M3,s.D3].forEach(function(w,i){ if(w.seat&&w.seat===mine[i]) w.seat=null; }); mine=[]; S.on=S.riding=false; S.at=null; }
S.start=function(b){ if(S.on) return false; if(!window.ACT||!ACT.canStart()){ T2.toast('🪑 지금은 앉을 수 없어요'); return false; } var s=G3.state(), P=s.P, M3=s.M3, D3=s.D3, sn=Math.sin(b.h), cs=Math.cos(b.h), g0=gy(b.x,b.z), top=b.abs?b.y:g0+b.y, two=b.w>=.42, o=two?Math.min(.32,b.w*.48):0; home=[P.px,P.pz];
  function at(a,f){ return [b.x+a*cs+f*sn,b.z-a*sn+f*cs]; }
  function sit(a){ var q=at(a,.02), gr=gy(q[0]+sn*.3,q[1]+cs*.3); return {x:q[0],y:top-.25,z:q[1],h:b.h,fl:Math.max(-.16,gr+.05-(top-.25)),y0:top-.25,ph:a*9}; }
  mine=[sit(o),two?sit(-o):null,null]; if(!two){ var m=at(b.w+.5,.05), r=COL.resolve(m[0],m[1],.25); mine[1]={x:r[0],y:gy(r[0],r[1]),z:r[1]}; }
  var d=at(two?.02:-b.w-.45,two?.72:.35), dr=COL.resolve(d[0],d[1],.2); mine[2]={x:dr[0],y:gy(dr[0],dr[1]),z:dr[1],h:b.h+(two?PI2:0)};
  [P,M3,D3].forEach(function(w,i){ var q=mine[i]; w.seat=q; w.px=q.x; w.pz=q.z; w.moving=false; }); P.vx=P.vz=0; S.on=S.riding=true; S.at=b; S.px=P.px; S.pz=P.pz; up=0; t=0; say=5+Math.random()*3; T2.toast('🪑 앉아서 쉬어요 · 조이스틱을 움직이면 일어나요'); try{ T2.beep&&T2.beep(330,.08,'sine',.03); }catch(e){}
  try{ T2.ac.api.st('rested'); }catch(e){}
  if(b.k){ var D=T2.data(), m2=D.sits=D.sits||{}; if(!m2[b.k]){ m2[b.k]=1; if(Object.keys(m2).length>=5) T2.stamp&&T2.stamp('bench5'); T2.persist&&T2.persist(); } } return true; };
var PI2=Math.PI/2;
S.up=function(){ if(!S.on) return; var b=S.at, s=G3.state(), P=s.P; drop(); var x=b.x+Math.sin(b.h)*.95, z=b.z+Math.cos(b.h)*.95, q=COL.resolve(x,z,.3); if(Math.hypot(q[0]-x,q[1]-z)>.6||COL.inWater(q[0],q[1])) q=home; ACT.dismount(q[0],q[1]); };
/* index.html 의 걷기 단계에서 부른다 */
S.tick=function(dt,joy,P,M3,D3){ t+=dt; P.moving=M3.moving=D3.moving=false; P.vx=P.vz=0; window.CAM_MOVE={vx:0,vz:0,ref:1.87,extra:0}; mine.forEach(function(q){ if(q&&q.y0!=null) q.y=q.y0+Math.sin(t*1.7+q.ph)*.004; });
  up=joy.active&&Math.hypot(joy.dx,joy.dy)>.3?up+dt:0; if(up>.12){ S.up(); return; } if(T2.anyModal()) return; say-=dt; if(say<=0){ say=13+Math.random()*9; T2.toast(line(S.at)); } };
function solid(b){ if(b.c) return b.c.some(function(q){ return !q.dead; }); return COL._at(b.x,b.z,.25).length>0; }
function find(P){ var best=null, bd=1.45; for(var i=B.length-1;i>=0;i--){ var b=B[i]; if(b.c&&b.c.length&&!solid(b)){ B.splice(i,1); continue; } var dx=b.x-P.px, dz=b.z-P.pz; if(dx>1.5||dx<-1.5||dz>1.5||dz<-1.5) continue; var d=Math.hypot(dx,dz); if(d<bd&&solid(b)){ bd=d; best=b; } } return best; }
S.find=find;
/* 나중에 올려 깐 바닥에 묻힌 벤치·정류장을 바닥 높이로 올린다(벤치는 합쳐진 모양이라 같은 자리에 새로 놓는다) */
function raise(G){ (window.__RP_STOPS||[]).forEach(function(g){ var y=gy(g.position.x,g.position.z); if(y-g.position.y>.1){ g.position.y=y; g.updateMatrixWorld(true); } }); var g=null;
  B.forEach(function(b){ if(!b.abs||b.c||b.stop) return; var y=gy(b.x,b.z); if(b.y-y>.22||b.y-y<-.4) return; if(!g){ g=new THREE.Group(); g.name='sit_bench'; G.scene.add(g); } var u=new THREE.Group(), q=T2.bx; u.position.set(b.x,y,b.z); u.rotation.y=b.h; q(u,0x8a6a44,0,.32,0,b.w*2,.08,.42); q(u,0x8a6a44,0,.40,-.2,b.w*2,.56,.09); [-1,1].forEach(function(s){ q(u,0x4a4f58,s*b.w*.82,.14,0,.06,.28,.34); }); g.add(u); b.y=y+.36; }); }
G3.register('sit',{ build:function(G){ T2=window.T2; COL=T2.COL; T2.late(function(){ raise(G); (window.__RP_STOPS||[]).forEach(function(g){ var h=g.rotation.y, q=[g.position.x-Math.sin(h)*.2,g.position.z-Math.cos(h)*.2]; B.push({x:q[0],z:q[1],h:h,y:g.position.y+.54,abs:1,w:.65,stop:1}); }); B.forEach(function(b){ if(!b.c) b.k=Math.round(b.x)+','+Math.round(b.z); }); });
    ['enterRoom'].forEach(function(n){ var f=window[n]; if(typeof f==='function') window[n]=function(){ if(S.on) drop(); return f.apply(this,arguments); }; });   /* 앉은 채로 건물에 들어가면 일어난 모습으로 */
    T2.STAMPS&&T2.STAMPS.push(['bench5','🪑','벤치 탐험가','마을 벤치 5곳에 앉아 보기']);
    T2.ac.api.dynHooks.unshift(function(P){ if(S.on) return {x:P.px,z:P.pz,l:'🧍 일어나기',a:S.up}; if(!near||busy()||window.PIGGY&&PIGGY.on||P.swim) return null; if(near.stop&&window.BUS&&BUS.nearStop&&BUS.nearStop(P.px,P.pz)) return null; /* 체험 자리 한가운데에 더 가까우면 체험 단추가 먼저 */ var RS=window.RIDE&&RIDE.stops||[], nd=Math.hypot(near.x-P.px,near.z-P.pz); for(var i=0;i<RS.length;i++){ var q=RS[i], qd=Math.hypot(q.x-P.px,q.z-P.pz); if(qd<q.r&&qd<nd&&(!q.when||q.when())) return null; } return {x:P.px,z:P.pz,l:near.stop?'🚏 정류장 의자에 앉기':near.fire?'🔥 불가에 앉기':'🪑 벤치에 앉기',a:function(){ near&&S.start(near); }}; }); },
  update:function(dt,G){ var s=G.state(), P=s.P; if(S.on){ if(s.MODE!=='hub'||busy()||P.seat!==mine[0]||Math.hypot(P.px-S.px,P.pz-S.pz)>.6) drop(); return; } nt-=dt; if(nt<=0){ nt=.25; near=s.MODE==='hub'?find(P):null; } } });
})();
