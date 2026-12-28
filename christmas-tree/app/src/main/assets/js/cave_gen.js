/* cave_gen.js — 🕳️ 걸어 들어가는 3D 동굴 만들기(window.CAVEGEN).
 *  동굴마다 정해진 씨앗으로 길(굴·방·절벽·물길·협곡)을 이어 붙이고, 0.42m 칸의 거리장(양수=바위, 음수=빈 곳)으로 구운 뒤 매끈한 바위 껍질을 뽑는다.
 *  걷기·암벽·카메라 충돌도 모두 같은 거리장으로 재므로 보이는 바위와 막히는 곳이 정확히 같다. 단위는 m.
 *  CAVEGEN.make(id,kind,cb(진행)) → Promise<{f,grad,floor,ray,route,zones,feat,water,plat,chunks,...}>
 */
(function(){
'use strict';
var T=window.THREE; if(!T) return;
var PI=Math.PI, G=window.CAVEGEN={}, CELL=.42;
function clamp(v,a,b){ return v<a?a:v>b?b:v; } function mix(a,b,t){ return a+(b-a)*t; } function sst(a,b,v){ v=clamp((v-a)/(b-a),0,1); return v*v*(3-2*v); }
function smin(a,b,k){ var h=Math.max(k-Math.abs(a-b),0)/k; return Math.min(a,b)-h*h*k*.25; } function smax(a,b,k){ return -smin(-a,-b,k); }
G.hash=function(s){ var h=2166136261; s=String(s); for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; };
G.rng=function(s){ var a=s>>>0; return function(){ a=(a+0x6D2B79F5)>>>0; var t=a; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }; };
/* 3D 값 잡음 */
var NT=null; function n3(x,y,z){ if(!NT){ NT=new Float32Array(32768); var r=G.rng(77); for(var i=0;i<32768;i++) NT[i]=r()*2-1; } var a=Math.floor(x), b=Math.floor(y), c=Math.floor(z), u=x-a, v=y-b, w=z-c; u=u*u*(3-2*u); v=v*v*(3-2*v); w=w*w*(3-2*w); var a1=(a+1)&31, b1=((b+1)&31)<<5, c1=((c+1)&31)<<10; a&=31; b=(b&31)<<5; c=(c&31)<<10;
  return mix(mix(mix(NT[a|b|c],NT[a1|b|c],u),mix(NT[a|b1|c],NT[a1|b1|c],u),v),mix(mix(NT[a|b|c1],NT[a1|b|c1],u),mix(NT[a|b1|c1],NT[a1|b1|c1],u),v),w); }
G.n3=n3;

/* ───────── 길 그리기(거북이) ───────── */
function Lay(rng,K){ this.R=rng; this.K=K; this.P=[]; this.S=[]; this.route=[]; this.zones=[]; this.feat=[]; this.water=[]; this.plat=[]; this.x=0; this.y=0; this.z=0; this.h=0; this.zi=0; }
Lay.prototype={
  fw:function(d,s){ var a=Math.sin(this.h), c=Math.cos(this.h); return [this.x+a*d-c*(s||0),this.z+c*d+a*(s||0)]; },   // 앞으로 d, 오른쪽으로 s
  node:function(x,y,z,t){ this.route.push({x:x,y:y,z:z,t:t||'walk',zi:this.zones.length-1}); },
  cap:function(a,b,r0,r1,H0,H1,o){ var q={t:0,a:a,b:b,r0:r0,r1:r1,H0:H0,H1:H1}; for(var k in o||{}) q[k]=o[k]; this.P.push(q); return q; },
  zone:function(name,kind,o){ var z={name:name,k:kind,x:this.x,y:this.y,z:this.z,h:this.h,i:this.zones.length,r0:this.route.length}; for(var k in o||{}) z[k]=o[k]; this.zones.push(z); return z; },
  tun:function(len,r,H,o){ o=o||{}; var n=Math.max(1,Math.round(len/3)), R=this.R; for(var i=0;i<n;i++){ this.h+=(o.turn||0)/n+(R()-.5)*(o.wig==null?.42:o.wig); this.h=clamp(this.h,-.95,.95); var p=this.fw(len/n), y=this.y+(o.dy||0)/n, r1=r*(.88+R()*.26), H1=H*(.92+R()*.2); if(i===n-1&&o.endR){ r1=o.endR; }
      this.cap([this.x,this.y,this.z],[p[0],y,p[1]],this.lr||r,r1,this.lH||H,H1,o.p); this.lr=r1; this.lH=H1; this.x=p[0]; this.y=y; this.z=p[1]; this.node(p[0],y,p[1]); } this.lr=this.lH=0; },
  room:function(rx,H,rz,o){ o=o||{}; var c=this.fw(rz*.66), q={t:1,c:[c[0],this.y,c[1]],rx:rx,rz:rz,H:H,h:this.h}; for(var k in o) q[k]=o[k]; this.P.push(q); this.cap([this.x,this.y,this.z],[c[0],this.y,c[1]],1.7,2.2,2.6,3); var m=this.fw(rz*.2); this.node(m[0],this.y,m[1]); m=this.fw(rz*.66,o.side||0); if(!o.noMid) this.node(m[0],this.y,m[1]); q.ci=this.route.length-1; var e=this.fw(rz*1.34); this.x=e[0]; this.z=e[1]; this.node(e[0],this.y,e[1]); return q; },
  climb:function(h,o){ o=o||{}; var R=o.r||3, c=this.fw(R*.55), y=this.y; this.P.push({t:2,c:[c[0],y,c[1]],r0:R*.86,r1:R*1.04,y0:y,y1:y+h+2.8}); this.cap([this.x,y,this.z],[c[0],y,c[1]],1.6,1.8,2.5,2.8); this.node(c[0],y,c[1]); var b=this.fw(R*.55+R*.86-.95); this.node(b[0],y,b[1],'base'); var L=this.fw(R*.55+R+1.5); this.node(L[0],y+h,L[1],'climb');
    var l0=this.fw(R*.55+R-.35), l1=this.fw(R*.55+R+2.4); this.cap([l0[0],y+h,l0[1]],[l1[0],y+h,l1[1]],1.7,1.7,2.7,2.6); var W=this.fw(R*.55+R*.95); this.feat.push({k:'wall',x:W[0],y:y,z:W[1],h:h,hd:this.h,r:R,cx:c[0],cz:c[1],up:1,fall:o.fall}); this.x=l1[0]; this.z=l1[1]; this.y=y+h; this.node(l1[0],y+h,l1[1]); },
  drop:function(h,o){ o=o||{}; var R=o.r||3, y=this.y, d0=1.2+R, c=this.fw(d0), yb=y-h; this.P.push({t:2,c:[c[0],yb,c[1]],r0:R*.88,r1:R*1.04,y0:yb,y1:y+2.6}); var l1=this.fw(1.7); this.cap([this.x,y,this.z],[l1[0],y,l1[1]],1.7,1.6,2.6,2.6); var e=this.fw(d0-R*1.04-.25); this.node(e[0],y,e[1],'edge'); var b=this.fw(d0-R*.88+.9); this.node(b[0],yb,b[1],'drop'); this.feat.push({k:'wall',x:this.fw(d0-R*.96)[0],y:yb,z:this.fw(d0-R*.96)[1],h:h,hd:this.h+PI,r:R,cx:c[0],cz:c[1],up:0,fall:o.fall});
    this.node(c[0],yb,c[1]); var n=this.fw(d0+R*.55); this.x=n[0]; this.z=n[1]; this.y=yb; this.node(n[0],yb,n[1]); },
  river:function(len,r,H,dep,o){ var z0=this.route.length; o=o||{}; var y=this.y, x0=this.x, zz0=this.z, i0=this.P.length; this.tun(len,r,H,{wig:.5,turn:o.turn,p:{tr:dep}}); var b={x0:1e9,x1:-1e9,z0:1e9,z1:-1e9}; for(var i=i0;i<this.P.length;i++){ var p=this.P[i]; [p.a,p.b].forEach(function(q){ b.x0=Math.min(b.x0,q[0]); b.x1=Math.max(b.x1,q[0]); b.z0=Math.min(b.z0,q[2]); b.z1=Math.max(b.z1,q[2]); }); } this.water.push({y:y-.16,x0:b.x0-r-1,x1:b.x1+r+1,z0:b.z0-r-1,z1:b.z1+r+1,flow:o.flow==null?1:o.flow,pr:this.P.slice(i0),n0:z0,n1:this.route.length}); for(i=z0;i<this.route.length;i++) this.route[i].t='wade'; },
  lake:function(rx,H,rz,dep){ var y=this.y, q=this.room(rx,H,rz,{bowl:dep}); this.water.push({y:y-.18,x0:q.c[0]-rz-rx,x1:q.c[0]+rz+rx,z0:q.c[2]-rz-rx,z1:q.c[2]+rz+rx,flow:0,pr:[q]}); this.route[q.ci].t='swim'; return q; },
  bridge:function(len,o){ o=o||{}; var y=this.y, g0=this.fw(2.2); this.cap([this.x,y,this.z],[g0[0],y,g0[1]],1.7,1.7,2.7,2.7); this.x=g0[0]; this.z=g0[1]; this.node(g0[0],y,g0[1]); var s=this.fw(.4), e=this.fw(len-.4), c=this.fw(len/2), dp=o.dep||6; this.cap([this.x,y,this.z],[s[0],y,s[1]],1.7,1.7,2.7,2.7); this.P.push({t:1,c:[c[0],y-dp,c[1]],rx:o.rx||4.2,rz:len*.5,H:dp+(o.top||5),h:this.h,bri:1}); var f=this.fw(len+2.4); this.cap([e[0],y,e[1]],[f[0],y,f[1]],1.7,1.8,2.7,2.7);
    var a=this.fw(-1.3), b=this.fw(len+1.3); this.plat.push({a:[a[0],y+.06,a[1]],b:[b[0],y+.06,b[1]],w:1.15,sag:o.sag==null?.35:o.sag,kind:o.kind||'plank',h:this.h}); this.water.push({y:y-dp+.5,x0:c[0]-len,x1:c[0]+len,z0:c[1]-len,z1:c[1]+len,flow:.5,pr:[this.P[this.P.length-2]]});
    for(var i=1;i<6;i++){ var m=this.fw(len*i/6); this.node(m[0],y-.2,m[1],'bridge'); } this.x=f[0]; this.z=f[1]; this.node(f[0],y,f[1]); this.feat.push({k:'chasm',x:c[0],y:y-dp,z:c[1],r:len*.5}); },
  solid:function(x,y,z,r,h){ this.S.push([x,y,z,r,h||r]); }
};

/* ───────── 종류별 대본 ───────── z:[이름, 만드는 법, 설명] */
var KD=G.KINDS={
 crystal:{n:'석회·수정 동굴',rib:.30,big:.62,sm:.2,str:.05,zones:[
  ['종유석 대성당','hall','천장에서 떨어진 물방울이 석회를 조금씩 남겨요. 손가락만 한 종유석 하나에 천 년쯤 걸려요.'],['허리 굽힌 길','squeeze','천장이 낮아요. 몸을 숙이고 지나가요.'],['흰 커튼 절벽','climb','얇게 겹쳐 흐른 석회 막을 커튼 종유석이라고 해요. 두드리면 맑은 소리가 나요.'],['수정 개울','river','동굴 물은 일 년 내내 13도쯤으로 온도가 거의 바뀌지 않아요.'],['자수정 방','gem','수정이 자랄 때 철이 조금 섞이고 자연 방사선을 받으면 보랏빛 자수정이 돼요.'],['깊은 우물 절벽','drop','물이 바위 틈을 녹여 만든 수직굴이에요. 줄을 잡고 천천히 내려가요.'],['거인 수정 방','giant','따뜻한 물속에서 오십만 년 넘게 자란 석고 수정은 사람 키의 몇 배까지 커져요.'],['푸른 호수','lake','빛이 닿지 않는 물이라 바닥까지 맑아요.']]},
 bat:{n:'박쥐 석회 동굴',rib:.26,big:.7,sm:.24,str:.07,zones:[
  ['박쥐 천장','bats','관박쥐는 입과 코로 초음파를 내서 어둠 속을 날아요. 불빛을 오래 비추지 않는 것이 예의예요.'],['지하 개울','river','눈이 퇴화한 하얀 새우와 물고기가 살아요.'],['층층 절벽','climb','층층이 쌓인 석회암은 틈이 많아 손 짚을 곳이 넉넉해요.'],['출렁다리 협곡','bridge','지하 강이 바닥을 깎아 만든 협곡이에요.'],['석주 숲','columns','종유석과 석순이 만나면 돌기둥, 석주가 돼요.'],['배 깔고 가는 길','squeeze','탐험가들은 이런 곳을 개구멍이라고 불러요.'],['종유관 방','straw','빨대처럼 속이 빈 가는 종유석이에요. 살짝만 닿아도 부러져요.'],['벼랑 내려가기','drop','줄은 두 군데 이상에 묶는 것이 안전 규칙이에요.']]},
 mine:{n:'옛 광산',big:.28,sm:.2,str:.02,zones:[
  ['갱도 레일길','rails','광차가 다니던 길이에요. 레일 사이가 좁은 협궤예요.'],['권양기 방','winch','깊은 곳에서 캔 광석을 줄로 끌어 올리던 곳이에요.'],['수직 갱도','drop','옛 광부들은 사다리로 하루에 몇 번씩 오르내렸어요.'],['반짝이는 광맥','vein','하얀 석영 줄기를 따라 금이 들어 있어요. 노란 황철석은 바보의 금이라고 불러요.'],['나무 다리','bridge','광석을 캐낸 빈자리 위에 놓은 다리예요.'],['물 찬 갱도','river','펌프가 멈추면 갱도에는 지하수가 차올라요.'],['무너진 구간','squeeze','무너진 돌 사이로 빠져나가요. 새 받침목이 튼튼하게 받치고 있어요.'],['채굴 벽','climb','정으로 쪼아 낸 자리가 그대로 발 디딜 곳이 돼요.'],['광부 쉼터','camp','광부들이 도시락을 먹던 곳이에요. 카나리아는 나쁜 공기를 먼저 알려 줬어요.']]},
 moss:{n:'이끼 동굴',rib:.24,big:.66,sm:.26,str:.05,zones:[
  ['하늘 창','sky','천장이 무너져 하늘이 보이는 곳을 돌리네 창이라고 해요. 빛이 드는 만큼만 풀이 자라요.'],['이끼 개울','river','이끼는 뿌리가 없어서 잎으로 물을 마셔요.'],['폭포 절벽','fall','물이 떨어지는 옆을 타고 올라요. 바위가 미끄러워요.'],['빛나는 버섯 정원','shroom','받침애주름버섯 같은 버섯은 밤에 스스로 초록빛을 내요.'],['뿌리 다리','bridge','땅 위 나무의 뿌리가 바위 틈을 지나 물을 찾아 내려왔어요.'],['반디 호수','lake','뉴질랜드 동굴의 글로웜은 빛으로 날벌레를 불러 끈끈한 실로 잡아요.'],['나무뿌리 절벽','drop','굵은 뿌리에 줄을 걸고 내려가요.'],['낮은 물굴','squeeze','비가 많이 오면 물에 잠기는 길이에요.']]},
 ice:{n:'얼음 동굴',rib:.10,big:.5,sm:.12,str:.03,zones:[
  ['얼음 기둥 방','columns','천장에서 떨어진 물이 바로 얼어 기둥으로 자라요.'],['빙벽','climb','양손에 얼음도끼를 들고 찍으며 올라요.'],['얼음 틈','squeeze','빙하가 움직이며 벌어진 틈이에요.'],['푸른 빙하 방','blue','두꺼운 얼음은 붉은빛을 빨아들여서 푸르게 보여요.'],['얼어붙은 강','frozen','얼음 아래로 아직 물이 흘러요. 미끄러우니 천천히 걸어요.'],['눈다리','bridge','바람에 날린 눈이 틈 위에 쌓여 굳은 다리예요.'],['얼음 우물','drop','빙하 위에서 녹은 물이 뚫은 구멍을 물랭이라고 해요.'],['서리꽃 방','frost','물기가 얼음 결정으로 바로 자라 꽃처럼 피었어요.']]},
 amber:{n:'용암·사암 동굴',big:.42,sm:.13,str:.16,zones:[
  ['용암 길','tube','겉이 먼저 굳고 속의 용암이 빠져나가면 이런 둥근 굴이 남아요. 제주 만장굴이 그래요.'],['주상절리 방','hex','용암이 천천히 식으며 줄어들 때 육각기둥으로 갈라져요.'],['물결 협곡','slot','갑자기 불어난 물이 사암을 깎아 물결무늬를 만들었어요.'],['온천 개울','river','땅속 열로 데워진 물이라 김이 올라와요.'],['용암 절벽','climb','굳은 용암은 거칠어서 손이 미끄러지지 않아요. 장갑을 꼭 껴요.'],['호박 방','gem','호박은 나무 진이 수천만 년 동안 굳은 보석이에요. 벌레가 든 것도 있어요.'],['좁은 바람굴','squeeze','굴 안팎의 온도가 달라 바람이 불어요.'],['용암 폭포 자리','drop','용암이 폭포처럼 떨어지며 굳은 자국이에요.'],['붉은 온천','lake','유황 냄새가 살짝 나는 따뜻한 물이에요.']]}
};
var MK={
 hall:function(L,z){ var R=L.R, q=L.room(7+R()*2,8.5+R()*1.5,9+R()*2,{side:1.2}); z.deco='stal'; z.big=1; pil(L,q,3); },
 columns:function(L,z){ var q=L.room(7+L.R()*2,6.2+L.R(),9+L.R()*2); z.deco='col'; pil(L,q,6); },
 straw:function(L,z){ L.room(5.5,4.2,7.5); z.deco='straw'; },
 gem:function(L,z){ L.room(5+L.R(),4.6,6.5+L.R()); z.deco='gem'; }, giant:function(L,z){ L.room(7,7.6,9); z.deco='giant'; }, bats:function(L,z){ L.room(7,8,9,{side:-1}); z.deco='bats'; z.big=1; },
 squeeze:function(L,z){ L.tun(3,1.5,2.1,{wig:.2}); L.tun(5+L.R()*3,1.15,1.35,{wig:.7}); L.tun(3,1.6,2.3,{wig:.2}); z.deco='low'; },
 climb:function(L,z){ L.climb(z.kd==='ice'?8.5:7+L.R()*2.6,{r:3+L.R()*.7}); z.deco='wall'; }, fall:function(L,z){ L.climb(8+L.R()*1.5,{r:3.8,fall:1}); z.deco='wall'; },
 drop:function(L,z){ L.drop(7+L.R()*3,{r:3+L.R()*.7}); z.deco='wall'; },
 river:function(L,z){ L.river(17+L.R()*5,2.5,3.3,.75,{turn:(L.R()-.5)*.8}); z.deco='water'; }, frozen:function(L,z){ L.tun(18,2.9,3.4,{wig:.4}); z.deco='slip'; },
 lake:function(L,z){ L.lake(7+L.R(),6.5,9.5,2.6); z.deco='lake'; },
 bridge:function(L,z){ L.bridge(9+L.R()*2,{kind:{mine:'plank',moss:'root',ice:'snow'}[z.kd]||'rope',sag:{mine:0,ice:.15}[z.kd]}); z.deco='deep'; },
 sky:function(L,z){ var q=L.room(8,8,10,{side:1}); var c=q.c; L.P.push({t:2,c:[c[0],L.y,c[2]],r0:2.3,r1:2.9,y0:L.y+5,y1:L.y+15,nofl:1}); L.feat.push({k:'sky',x:c[0],y:L.y,z:c[2],r:2.6,top:L.y+14}); z.deco='sky'; z.big=1; },
 shroom:function(L,z){ L.room(6.5,5,8.5,{side:.8}); z.deco='shroom'; },
 rails:function(L,z){ L.tun(20,1.7,2.7,{wig:.16}); z.deco='rail'; }, winch:function(L,z){ L.room(5,5.4,6.5); z.deco='winch'; }, vein:function(L,z){ L.tun(8,1.9,2.9,{wig:.3}); L.room(4.6,4.4,5.6); z.deco='vein'; }, camp:function(L,z){ L.room(4.6,3.6,5.6,{side:.9}); z.deco='camp'; },
 blue:function(L,z){ L.room(7,6.4,9); z.deco='blue'; z.big=1; }, frost:function(L,z){ L.room(5.5,4.4,7); z.deco='frost'; },
 tube:function(L,z){ L.tun(22,2.6,3.9,{wig:.28,p:{sm:.25}}); z.deco='tube'; }, hex:function(L,z){ L.room(6.4,6,8,{side:.6}); z.deco='hex'; }, slot:function(L,z){ L.tun(18,1.25,7.5,{wig:.8,p:{slot:1}}); z.deco='slot'; }
};
function pil(L,q,n){ /* 바닥에서 천장까지 이어진 돌기둥: 길(가운데 줄)에서 떨어뜨린다 */ for(var i=0,k=0;k<n&&i<40;i++){ var a=L.R()*2*PI, d=.35+L.R()*.42, lx=Math.cos(a)*q.rx*d, lz=Math.sin(a)*q.rz*d; if(Math.abs(lx-(q.side||0)*(1-Math.abs(lz)/q.rz))<2.1) continue; var s=Math.sin(q.h), c=Math.cos(q.h); L.solid(q.c[0]+s*lz-c*lx,q.c[1],q.c[2]+c*lz+s*lx,.55+L.R()*.45,99); k++; } }

function plan(id,kind){ var K=KD[kind], R=G.rng(G.hash(id)), L=new Lay(R,K), zs=K.zones.slice(), i;
  /* 이어지는 순서를 동굴마다 바꾼다(첫 방은 그대로) */ var first=zs.shift(); for(i=zs.length-1;i>0;i--){ var j=Math.floor(R()*(i+1)), t=zs[i]; zs[i]=zs[j]; zs[j]=t; }
  /* 오르기와 내려가기가 번갈아 오게 */ var lift=0; for(i=0;i<zs.length;i++){ var k=zs[i][1], up=k==='climb'||k==='fall', dn=k==='drop'; if(dn&&lift<=0&&zs.some(function(q,w){ return w>i&&(q[1]==='climb'||q[1]==='fall'); })){ var w=zs.findIndex(function(q,w){ return w>i&&(q[1]==='climb'||q[1]==='fall'); }), tt=zs[i]; zs[i]=zs[w]; zs[w]=tt; up=true; dn=false; } lift+=up?1:dn?-1:0; }
  zs.unshift(first);
  L.zone('동굴 입구','mouth',{tx:'햇빛이 닿는 데까지만 풀이 자라요. 안쪽은 헤드램프를 켜고 들어가요.',deco:'mouth',kd:kind}); L.y=0; L.z=-7; L.node(0,0,-5.4); L.tun(7,2.5,3.6,{wig:0}); L.tun(8,2,2.9,{dy:-.8,wig:.3});
  zs.forEach(function(s,i){ var z=L.zone(s[0],s[1],{tx:s[2],kd:kind}); MK[s[1]](L,z); z.r1=L.route.length-1; if(i<zs.length-1){ L.zone('굴길','link',{deco:'link',kd:kind}); L.tun(6+R()*5,1.75+R()*.35,2.6+R()*.5,{dy:(R()-.5)*2.2,turn:(R()-.5)*1.1-L.h*.35}); } });
  L.zone('바깥 빛','exit',{tx:'앞에서 바람과 햇빛이 들어와요. 동굴을 지나왔어요!',deco:'exit',kd:kind}); L.tun(9,1.9,2.8,{dy:1.6,wig:.2,turn:-L.h}); L.tun(8,2.5,3.6,{wig:0}); L.end=[L.x,L.y,L.z]; return L; }

/* ───────── 거리장 굽기 ───────── */
function bake(L,step){ var K=L.K, B={x0:1e9,y0:1e9,z0:1e9,x1:-1e9,y1:-1e9,z1:-1e9}, PR=L.P;
  PR.forEach(function(p){ var b; if(p.t===0){ var r=Math.max(p.r0,p.r1), H=Math.max(p.H0,p.H1); b=[Math.min(p.a[0],p.b[0])-r,Math.min(p.a[1],p.b[1])-(p.tr||0)-.4,Math.min(p.a[2],p.b[2])-r,Math.max(p.a[0],p.b[0])+r,Math.max(p.a[1],p.b[1])+H,Math.max(p.a[2],p.b[2])+r]; } else if(p.t===1){ var m=Math.max(p.rx,p.rz); b=[p.c[0]-m,p.c[1]-(p.bowl||0)-.4,p.c[2]-m,p.c[0]+m,p.c[1]+p.H,p.c[2]+m]; } else { var q=Math.max(p.r0,p.r1); b=[p.c[0]-q,p.y0-.4,p.c[2]-q,p.c[0]+q,p.y1+q*.5,p.c[2]+q]; }
    p.bb=b; B.x0=Math.min(B.x0,b[0]); B.y0=Math.min(B.y0,b[1]); B.z0=Math.min(B.z0,b[2]); B.x1=Math.max(B.x1,b[3]); B.y1=Math.max(B.y1,b[4]); B.z1=Math.max(B.z1,b[5]); });
  var M=2.5, ox=Math.floor(B.x0-M), oy=Math.floor(B.y0-M), oz=Math.floor(B.z0-M), nx=Math.ceil((B.x1+M-ox)/CELL)+1, ny=Math.ceil((B.y1+M-oy)/CELL)+1, nz=Math.ceil((B.z1+M-oz)/CELL)+1, A=new Int16Array(nx*ny*nz).fill(3000), Q=1000;   // 1/1000 m
  var big=K.big, sm=K.sm, str=K.str, rib=K.rib||0, sl=nx*ny;
  function prim(p){ var i0=Math.max(0,Math.floor((p.bb[0]-1.9-ox)/CELL)), i1=Math.min(nx-1,Math.ceil((p.bb[3]+1.9-ox)/CELL)), j0=Math.max(0,Math.floor((p.bb[1]-1.6-oy)/CELL)), j1=Math.min(ny-1,Math.ceil((p.bb[4]+1.9-oy)/CELL)), k0=Math.max(0,Math.floor((p.bb[2]-1.9-oz)/CELL)), k1=Math.min(nz-1,Math.ceil((p.bb[5]+1.9-oz)/CELL));
    var ab=p.sm!=null?p.sm:p.slot?.5:1, bx,bz,by,bl, sh=Math.sin(p.h||0), ch=Math.cos(p.h||0); if(p.t===0){ bx=p.b[0]-p.a[0]; by=p.b[1]-p.a[1]; bz=p.b[2]-p.a[2]; bl=bx*bx+bz*bz||1e-6; }
    for(var k=k0;k<=k1;k++){ var z=oz+k*CELL; for(var i=i0;i<=i1;i++){ var x=ox+i*CELL, u=0, r, H, fl, hd, cy, ry, nr, lx, lz, rho; 
        if(p.t===0){ u=clamp(((x-p.a[0])*bx+(z-p.a[2])*bz)/bl,0,1); r=mix(p.r0,p.r1,u); H=mix(p.H0,p.H1,u); fl=p.a[1]+by*u; hd=Math.hypot(x-p.a[0]-bx*u,z-p.a[2]-bz*u); if(hd>r+1.9) continue; cy=fl+H*.42; ry=H*.58; if(p.tr) fl-=p.tr*(1-sst(r*.25,r*.8,hd)); }
        else if(p.t===1){ var dx=x-p.c[0], dz=z-p.c[2]; lz=dx*sh+dz*ch; lx=-dx*ch+dz*sh; rho=Math.hypot(lx/p.rx,lz/p.rz); if(rho>1.45) continue; fl=p.c[1]; cy=fl+p.H*.34; ry=p.H*.66; if(p.bowl) fl-=p.bowl*(1-sst(.42,.8,rho)); }
        else { hd=Math.hypot(x-p.c[0],z-p.c[2]); if(hd>p.r1+1.9) continue; fl=p.y0; }
        for(var j=j0;j<=j1;j++){ var y=oy+j*CELL, d; if(p.t===0){ var e=(y-cy)/ry*r; d=Math.sqrt(hd*hd+e*e)-r; if(Math.abs(y-cy)>hd) d*=Math.min(1,ry/r); } else if(p.t===1){ var e1=(y-cy)/ry, k0_=Math.sqrt(rho*rho+e1*e1), q1=Math.sqrt(lx*lx/Math.pow(p.rx,4)+lz*lz/Math.pow(p.rz,4)+(y-cy)*(y-cy)/Math.pow(ry,4)); d=q1>1e-5?k0_*(k0_-1)/q1:-Math.min(p.rx,ry); } else { var ty=(y-p.y0)/(p.y1-p.y0); nr=mix(p.r0,p.r1,clamp(ty,0,1)); d=hd-nr; if(y>p.y1-nr*.4) d=Math.max(d,Math.hypot(Math.min(hd,nr),(y-p.y1+nr*.4)*1.1)-nr); if(p.nofl) d=Math.max(d,p.y0-y); }
          if(d>2.4) continue; var a=n3(x*.36,y*.42,z*.36)*big*ab+n3(x*1.05+9,y*1.15,z*1.05)*sm*1.5*ab; if(rib&&y>fl+.4) a+=(1-Math.abs(n3(x*1.05+3,y*.16,z*1.05)*1.9))*rib*sst(.4,1.6,y-fl)*ab; if(str) a+=Math.sin(y*(p.slot?2.6:3.4)+n3(x*.25,y*.2,z*.25)*3)*str*(p.slot?1.6:1);
          d+=a*.9; if(!p.nofl) d=smax(d,fl-y+n3(x*.8,3,z*.8)*.09+n3(x*.22,7,z*.22)*.1,.5);
          var id=(k*ny+j)*nx+i, o=A[id]/Q; if(o-d>1.2) o=d; else if(d-o<=1.2) o=smin(o,d,1.2); A[id]=clamp(o,-3,3)*Q; } } } }
  PR.forEach(prim);
  /* 걷는 길은 몸이 지나갈 만큼은 꼭 비운다 */ L.route.forEach(function(q,i){ var p=L.route[i-1]; if(!p||/climb|drop|edge|bridge|swim|base/.test(q.t)||/climb|edge|bridge/.test(p.t)&&q.t!=='walk') return; if(p.t==='edge'||Math.abs(q.y-p.y)>1.5) return; var bx=q.x-p.x, bz=q.z-p.z, bl=bx*bx+bz*bz||1e-6, r=.66; for(var k=Math.max(0,Math.floor((Math.min(p.z,q.z)-1.6-oz)/CELL));k<=Math.min(nz-1,(Math.max(p.z,q.z)+1.6-oz)/CELL);k++) for(var a=Math.max(0,Math.floor((Math.min(p.x,q.x)-1.6-ox)/CELL));a<=Math.min(nx-1,(Math.max(p.x,q.x)+1.6-ox)/CELL);a++){ var x=ox+a*CELL, z=oz+k*CELL, u=clamp(((x-p.x)*bx+(z-p.z)*bz)/bl,0,1), hd=Math.hypot(x-p.x-bx*u,z-p.z-bz*u); if(hd>1.6) continue; var fy=mix(p.y,q.y,u); for(var j=Math.max(0,Math.floor((fy-.6-oy)/CELL));j<=Math.min(ny-1,(fy+2.6-oy)/CELL);j++){ var y=oy+j*CELL, d=Math.hypot(hd,Math.max(0,Math.abs(y-fy-.80)-.12))-r, id=(k*ny+j)*nx+a, o=A[id]/Q; if(d>1||d-o>.5) continue; A[id]=clamp(smin(o,d,.5),-3,3)*Q; } } });
  L.S.forEach(function(s){ var r=s[3]; for(var k=Math.floor((s[2]-r-1.5-oz)/CELL);k<=(s[2]+r+1.5-oz)/CELL;k++) for(var i=Math.floor((s[0]-r-1.5-ox)/CELL);i<=(s[0]+r+1.5-ox)/CELL;i++){ if(i<0||k<0||i>=nx||k>=nz) continue; var x=ox+i*CELL, z=oz+k*CELL; for(var j=0;j<ny;j++){ var y=oy+j*CELL, id=(k*ny+j)*nx+i; if(A[id]>=2900) continue; var d; if(s[4]>50){ var up=clamp((y-s[1])/6,0,1); d=Math.hypot(x-s[0],z-s[2])-r*(1.25-.5*Math.sin(up*PI))-n3(x*1.4,y*.9,z*1.4)*.18; } else d=Math.hypot(x-s[0],(y-s[1])*r/s[4],z-s[2])-r-n3(x*1.1,y*1.1,z*1.1)*r*.35; if(d<1.5) A[id]=clamp(smax(A[id]/Q,-d,.5),-3,3)*Q; } } });
  return {A:A,nx:nx,ny:ny,nz:nz,ox:ox,oy:oy,oz:oz,Q:Q}; }

/* ───────── 껍질(서피스 네트) ───────── */
function shell(F){ var A=F.A, nx=F.nx, ny=F.ny, nz=F.nz, sl=nx*ny, ox=F.ox, oy=F.oy, oz=F.oz, pos=[], CH={}, V=[new Int32Array(sl).fill(-1),new Int32Array(sl).fill(-1)];
  var E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]], C=[0,1,nx,nx+1,sl,sl+1,sl+nx,sl+nx+1], v=new Float32Array(8);
  function quad(a,b,c,d,fl,x,z){ if(a<0||b<0||c<0||d<0) return; var key=Math.floor(x/12)+'_'+Math.floor(z/12), q=CH[key]||(CH[key]=[]); if(fl) q.push(a,b,c,b,d,c); else q.push(a,c,b,b,c,d); }
  for(var k=0;k<nz-1;k++){ var cur=V[k&1], prv=V[(k+1)&1]; cur.fill(-1); for(var j=0;j<ny-1;j++) for(var i=0,id=(k*ny+j)*nx;i<nx-1;i++,id++){ if(A[id]>=2900) continue; var m=0; for(var c=0;c<8;c++){ v[c]=A[id+C[c]]; if(v[c]<0) m|=1<<c; } if(m===0||m===255) continue;
        var sx=0,sy=0,sz=0,n=0; for(c=0;c<12;c++){ var a=E[c][0], b=E[c][1]; if((m>>a&1)===(m>>b&1)) continue; var t=v[a]/(v[a]-v[b]); sx+=(a&1)+((b&1)-(a&1))*t; sy+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t; sz+=(a>>2&1)+((b>>2&1)-(a>>2&1))*t; n++; }
        var vi=pos.length/3; pos.push(ox+(i+sx/n)*CELL,oy+(j+sy/n)*CELL,oz+(k+sz/n)*CELL); var ij=j*nx+i; cur[ij]=vi; var X=ox+i*CELL, Z=oz+k*CELL, s0=m&1;
        if(j>0&&k>0&&s0!==(m>>1&1)) quad(vi,cur[ij-nx],prv[ij],prv[ij-nx],!s0,X,Z);
        if(i>0&&k>0&&s0!==(m>>2&1)) quad(vi,prv[ij],cur[ij-1],prv[ij-1],!s0,X,Z);
        if(i>0&&j>0&&s0!==(m>>4&1)) quad(vi,cur[ij-1],cur[ij-nx],cur[ij-nx-1],!s0,X,Z); } }
  return {pos:new Float32Array(pos),ch:CH}; }

function wait(){ return new Promise(function(r){ setTimeout(r,0); }); }
G.plan=plan;
/* ───────── 마을 쪽 동굴 입구: 바위 언덕에 뚫린 아치. 앞 = -z, 바닥 = y 0. col = 바위 색(sRGB 16진수) ───────── */
var MC={}; G.mouth=function(kind,seed,rock){ var key=kind+seed%3, SC=1.75, m=MC[key]; if(!m){ var R=G.rng(seed%3*77+5), o1=R()*50, nx=34, ny=27, nz=32, ox=-7.1, oy=-2.1, oz=-3.6, A=new Int16Array(nx*ny*nz), Q=1000, wv=(R()-.5)*.5;
    for(var k=0;k<nz;k++) for(var j=0;j<ny;j++) for(var i=0;i<nx;i++){ var x=(ox+i*CELL)/SC, y=(oy+j*CELL)/SC, z=(oz+k*CELL)/SC, a=x/3.15, b=(y-.1)/3.95, c=(z-1.55)/2.75, r=Math.sqrt(a*a+b*b+c*c), md=(1-r)*2.6+n3(x*.9+o1,y*.9,z*.9)*.34+n3(x*2.1,y*2.1+o1,z*2.1)*.15-Math.max(0,y-3.5)*.9+Math.sin(y*4.2+n3(x*.6,o1,z*.6)*2)*.05;
      var dp=Math.max(0,z+.9), cx=wv*Math.max(0,dp-.6), hw=1.18-dp*.05, H=2.42-dp*.10, e=y>H-hw?Math.hypot(x-cx,y-(H-hw))-hw:Math.max(Math.abs(x-cx)-hw,.10-y); e+=n3(x*1.3,y*1.3+9,z*1.1+o1)*.20*(y>.25?1:.2); if(z>2.1) e=Math.max(e,z-2.1); /* 뒤쪽 얇은 곳까지 파면 바위 뒤가 뚫린다 */ A[(k*ny+j)*nx+i]=clamp(Math.min(md,e)*SC,-3,3)*Q; }
    var F={A:A,nx:nx,ny:ny,nz:nz,ox:ox,oy:oy,oz:oz,Q:Q}, S=shell(F), n=S.pos.length/3, N=new Float32Array(n*3), P=new Float32Array(n*3), I=[], sl=nx*ny; function f(x,y,z){ var i=clamp((x-ox)/CELL,0,nx-1.01), j=clamp((y-oy)/CELL,0,ny-1.01), k=clamp((z-oz)/CELL,0,nz-1.01), a=Math.floor(i), b=Math.floor(j), c=Math.floor(k), q=(c*ny+b)*nx+a; i-=a; j-=b; k-=c; return mix(mix(mix(A[q],A[q+1],i),mix(A[q+nx],A[q+nx+1],i),j),mix(mix(A[q+sl],A[q+sl+1],i),mix(A[q+sl+nx],A[q+sl+nx+1],i),j),k)/Q; }
    for(i=0;i<n;i++){ x=S.pos[i*3]; y=S.pos[i*3+1]; z=S.pos[i*3+2]; a=f(x+.3,y,z)-f(x-.3,y,z); b=f(x,y+.3,z)-f(x,y-.3,z); c=f(x,y,z+.3)-f(x,y,z-.3); r=Math.hypot(a,b,c)||1; N[i*3]=-a/r; N[i*3+1]=-b/r; N[i*3+2]=-c/r; P[i*3]=x/SC; P[i*3+1]=y/SC; P[i*3+2]=z/SC; } for(var q in S.ch) I=I.concat(S.ch[q]); m=MC[key]={P:P,N:N,I:I}; }
  var C=new Float32Array(m.P.length), rr=(rock>>16&255)/255, rg=(rock>>8&255)/255, rb=(rock&255)/255; for(i=0;i<C.length/3;i++){ x=m.P[i*3]; y=m.P[i*3+1]; z=m.P[i*3+2]; var in_=Math.abs(x)<1.55&&y<2.75&&z>-.75&&z<2.16 /* 굴은 z 2.1 에서 끝난다: 바위 뒷면까지 까맣게 칠하지 않는다 */, dk=in_?Math.pow(clamp(1-(z+.8)/1.35,0,1),1.2)*.9+.015:1, v=.86+n3(x*1.7,y*3.2,z*1.7)*.30-(1-Math.min(1,(y+.4)*.8))*.18, ms=in_?0:clamp((m.N[i*3+1]-.35)*1.6+n3(x*1.2,3,z*1.2)*.7,0,1)*(kind==='ice'?.0:kind==='mine'?.45:.8), sn=kind==='ice'&&!in_?clamp(m.N[i*3+1]*1.5+n3(x,1,z)*.5,0,1):0; v*=dk; C[i*3]=mix(mix(rr*v,.38*v,ms),.93,sn); C[i*3+1]=mix(mix(rg*v,.56*v,ms),.97,sn); C[i*3+2]=mix(mix(rb*v,.27*v,ms),1,sn); }
  return {P:m.P,N:m.N,C:C,I:m.I}; };
G.make=async function(id,kind,cb){ cb=cb||function(){}; var L=plan(id,kind); cb(.1); await wait(); var F=bake(L); cb(.45); await wait();
  var A=F.A, nx=F.nx, ny=F.ny, nz=F.nz, ox=F.ox, oy=F.oy, oz=F.oz, IC=1/CELL, W={id:id,kind:kind,K:L.K,route:L.route,zones:L.zones,feat:L.feat,water:L.water,plat:L.plat,end:L.end,solids:[],F:F};
  function f(x,y,z){ x=(x-ox)*IC; y=(y-oy)*IC; z=(z-oz)*IC; var i=Math.floor(x), j=Math.floor(y), k=Math.floor(z); if(i<0||j<0||k<0||i>=nx-1||j>=ny-1||k>=nz-1) return 3; x-=i; y-=j; z-=k; var q=(k*ny+j)*nx+i, s=nx*ny; return mix(mix(mix(A[q],A[q+1],x),mix(A[q+nx],A[q+nx+1],x),y),mix(mix(A[q+s],A[q+s+1],x),mix(A[q+s+nx],A[q+s+nx+1],x),y),z)/1000; }
  function grad(x,y,z,o,h){ h=h||.3; o=o||[0,0,0]; var a=f(x+h,y,z)-f(x-h,y,z), b=f(x,y+h,z)-f(x,y-h,z), c=f(x,y,z+h)-f(x,y,z-h), l=Math.hypot(a,b,c)||1; o[0]=-a/l; o[1]=-b/l; o[2]=-c/l; return o; }   // 바위에서 빈 곳 쪽
  /* 발밑 바닥: y 에서 아래로 */ function floor(x,y,z,max){ var s=.18, p=f(x,y,z), lim=max||30; if(p>0) return null; for(var d=s;d<lim;d+=s){ var q=f(x,y-d,z); if(q>0) return y-d+s*q/(q-p); p=q; s=Math.max(.12,Math.min(.6,-q*.7)); } return null; }
  function ray(x,y,z,dx,dy,dz,max){ var t=0, p=f(x,y,z); if(p>0) return 0; while(t<max){ var s=Math.max(.1,Math.min(1.2,-p*.75)); t+=s; var q=f(x+dx*t,y+dy*t,z+dz*t); if(q>0) return t-s*q/(q-p); p=q; } return max; }
  W.f=f; W.grad=grad; W.floor=floor; W.ray=ray;
  var S=shell(F); cb(.7); await wait(); var n=S.pos.length/3, nor=new Float32Array(n*3), ao=new Float32Array(n), g=[0,0,0]; for(var i=0;i<n;i++){ var x=S.pos[i*3], y=S.pos[i*3+1], z=S.pos[i*3+2]; grad(x,y,z,g,.42); nor[i*3]=g[0]; nor[i*3+1]=g[1]; nor[i*3+2]=g[2]; ao[i]=clamp(.28+clamp(-f(x+g[0]*.55,y+g[1]*.55,z+g[2]*.55)/.55,0,1)*.42+clamp(-f(x+g[0]*1.6,y+g[1]*1.6,z+g[2]*1.6)/1.6,0,1)*.34,.25,1); if(i%60000===59999){ cb(.7+.15*i/n); await wait(); } }
  W.pos=S.pos; W.nor=nor; W.ao=ao; W.ch=S.ch; W.nTri=0; for(var k in S.ch) W.nTri+=S.ch[k].length/3; cb(.86); await wait(); return W; };
})();
