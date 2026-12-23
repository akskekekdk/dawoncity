/* ig_e.js — 🎲 실내 미니게임 5/7: 오락실 2 — 레인 레이싱 · 이동 과녁 사격 · 핀볼 · 몰이(닭·쥐·물고기) */
(function(){
'use strict';
if(!window.IG||!window.IG.cv) return;
var IG=window.IG, h=window.T2.ac.api.h, clamp=IG.clamp, PI=Math.PI;
function circ(g,x,y,r,fill,stroke,lw){ g.beginPath(); g.arc(x,y,r,0,7); if(fill){ g.fillStyle=fill; g.fill(); } if(stroke){ g.strokeStyle=stroke; g.lineWidth=lw||2; g.stroke(); } }

/* ═════════ 🏎️ 레인 레이싱 (오락실·자전거·카약·수영·치즈) ═════════ */
IG.def({id:'racer',e:'🏎️',name:'레인 레이싱',label:'레인 레이싱',stages:3,
 rule:'3개 길 중에 <b>왼쪽·오른쪽을 눌러</b>(또는 화면을 옆으로 밀어) 장애물을 피하고 ⭐을 모아요.<br>하트 3개. 갈수록 빨라지고 기름 웅덩이에 미끄러져요!',
 sets:{car:{t:'레인 레이싱',pl:'🏎️',ob:['🚗','🚙','🚧','🛻'],co:'🪙',bg:'#3a3a44',ln:'#fff'},bike:{t:'자전거 곡예',pl:'🚴',ob:['🚧','🪨','🕳️','🐕'],co:'⭐',bg:'#7a9a60',ln:'#e8e0b0'},cheese:{t:'치즈 굴리기',pl:'🧀',ob:['🪨','🌳','🐑','🪵'],co:'🍅',bg:'#8ab060',ln:'#d8f0b0'},swim:{t:'자유형 레이스',pl:'🏊',ob:['🪼','🦆','🛟','🐟'],co:'⭐',bg:'#2a8ad0',ln:'#bfe8ff'},ski:{t:'수상스키',pl:'🏄',ob:['🛟','🪨','🚤','🦈'],co:'⭐',bg:'#2a78b8',ln:'#bfe8ff'}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.car, W=300, H=440, LW=90, X0=15, N=3, cvs=IG.cv(c,W,H,S.bg), g=cvs.g, lane=1, px=X0+LW*1.5, hearts=3, coins=0, tt=0, T=14, R=0, objs=[], spawn=0, inv=0, slide=0, dist=0, off=0, over=false, shake=0, got=0, SP=[190,250,320], PY=372;
  function lx(l){ return X0+LW*(l+.5); }
  function go(d){ if(over) return; lane=clamp(lane+d,0,2); }
  var row=IG.row(c); var bl=c.btn('◀','flex:1;font-size:22px;min-height:54px',function(){ go(-1); }), br=c.btn('▶','flex:1;font-size:22px;min-height:54px',function(){ go(1); }); row.appendChild(bl); row.appendChild(br);
  var sx=null; cvs.drag(function(x){ sx=x; },function(x){ if(sx!=null&&Math.abs(x-sx)>34){ go(x>sx?1:-1); sx=x; } },function(x){ if(sx!=null&&Math.abs(x-sx)<=34) go(x<W/2?-1:1); sx=null; });
  function hp(){ return '❤️'.repeat(hearts)+'🖤'.repeat(3-hearts); }
  function st(){ c.setStage(R,N,S.t+' · '+hp()+' · '+S.co+coins); }
  function row2(){ var free=c.int(3), blocked=[0,1,2].filter(function(l){ return l!==free; }); var nb=R===0?1:(c.rnd()<.45?2:1); c.shuffle(blocked).slice(0,nb).forEach(function(l){ objs.push({l:l,y:-40,k:'ob',e:c.pick(S.ob)}); }); if(c.rnd()<.7) objs.push({l:free,y:-40-(c.rnd()<.5?0:46),k:'co',e:S.co}); if(R>=1&&c.rnd()<.25){ var l3=c.int(3); if(!objs.some(function(o){ return o.l===l3&&o.y<-30; })) objs.push({l:l3,y:-90,k:'oil',e:'🛢️'}); } }
  c.tick(function(dt){ if(over){ draw(); return; } tt+=dt; var sp=SP[R]; dist+=sp*dt; off=(off+sp*dt)%60; spawn-=dt; if(spawn<=0){ row2(); spawn=(R===0?.95:R===1?.78:.62)*(190/sp)*1.35; } if(inv>0) inv-=dt; shake=Math.max(0,shake-dt); if(slide>0){ slide-=dt; if(slide<=0) go(c.rnd()<.5?-1:1); }
    px+=(lx(lane)-px)*Math.min(1,dt*14); objs.forEach(function(o){ o.y+=sp*dt; if(!o.done&&Math.abs(o.y-PY)<30&&Math.abs(lx(o.l)-px)<34){ o.done=true; if(o.k==='co'){ coins++; got++; c.tone(880,.07,'triangle',.12); c.tone(1180,.08,'triangle',.1,.06); st(); } else if(o.k==='oil'){ slide=.35; c.tone(240,.2,'sawtooth',.06); c.say('🛢️ 미끄러워요!','#c06a2a'); } else if(inv<=0){ hearts--; inv=1.2; shake=.4; c.bad(); st(); if(hearts<=0){ over=true; c.say('💥 충돌! 게임 끝','#c03a3a'); c.after(900,fin); } else c.say('💥 부딪혔어요!','#c03a3a'); } } }); objs=objs.filter(function(o){ return o.y<H+60&&!(o.done&&o.k!=='ob'); });
    if(tt>=T&&!over){ tt=0; R++; if(R>=N){ over=true; c.after(500,fin); c.say('🏁 결승선!','#3a8a4a'); } else { c.say('⚡ 더 빨라져요!','#e0803a'); st(); } }
    c.setInfo((over?'끝':Math.ceil(T-tt)+'초')); draw(); });
  function fin(){ var surv=(R*T+Math.min(tt,T))/(N*T); if(R>=N) surv=1; c.finish({rate:clamp(surv*.55+Math.min(1,coins/14)*.45,0,1),lines:['달린 거리 '+Math.round(dist/10)+'m',S.co+' '+coins+'개 · 남은 하트 '+hearts],best:{val:Math.round(dist/10)+coins*5,higher:true}}); }
  function draw(){ g.clearRect(0,0,W,H); g.fillStyle=S.bg; g.fillRect(0,0,W,H); g.save(); if(shake>0) g.translate((Math.random()-.5)*8,0); g.fillStyle='rgba(0,0,0,.18)'; g.fillRect(X0,0,LW*3,H); g.strokeStyle=S.ln; g.lineWidth=3; g.setLineDash([20,20]); g.lineDashOffset=-off; [1,2].forEach(function(i){ g.beginPath(); g.moveTo(X0+LW*i,-20); g.lineTo(X0+LW*i,H); g.stroke(); }); g.setLineDash([]); g.strokeStyle=S.ln; g.beginPath(); g.moveTo(X0,0); g.lineTo(X0,H); g.moveTo(X0+LW*3,0); g.lineTo(X0+LW*3,H); g.stroke();
    objs.forEach(function(o){ cvs.text(o.e,lx(o.l),o.y,o.k==='co'?30:42); }); if(inv<=0||Math.floor(inv*10)%2===0) cvs.text(S.pl,px,PY,46); g.restore(); cvs.text(hp(),48,18,16,'#fff'); cvs.text(S.co+coins,W-34,18,16,'#fff'); }
  st(); c.say('◀ ▶ 로 길을 바꿔요'); c.v3=function(){ return {S:S,objs:objs,px:px,PY:PY,inv:inv,shake:shake,dist:dist,over:over,SP:SP,R:R,X0:X0,LW:LW,W:W,H:H,hearts:hearts,lane:lane,slide:slide}; }; c.st.get=function(){ return {objs:objs,lane:function(){ return lane; },go:go,hearts:function(){ return hearts; },PY:PY,coins:function(){ return coins; },R:function(){ return R; },over:function(){ return over; }}; }; },
 fmt:function(v){ return v+'점'; }});

/* ═════════ 🔫 이동 과녁 사격 (오락실·PC방·성벽) ═════════ */
IG.def({id:'clay',e:'🔫',name:'이동 과녁 사격',label:'이동 과녁 사격',stages:3,
 rule:'<b>손가락을 끌어 조준</b>하고 <b>떼면 발사</b>! 총알이 날아가는 시간이 있어서 움직이는 과녁의 <b>조금 앞</b>을 쏴야 해요.<br>🕊️ 비둘기를 맞히면 감점. 탄알은 단계마다 10발.',
 sets:{arcade:{t:'사격 연습',tg:'🥏',bg:'#9ad0f0',gr:'#6a9a50'},aim:{t:'에임 연습',tg:'🎯',bg:'#2a2a38',gr:'#1a1a24'},wall:{t:'성벽 사격',tg:'🛡️',bg:'#e8c890',gr:'#8a6a48'},militia:{t:'민병대 사격 대회',tg:'🥏',bg:'#d8c8a8',gr:'#7a6a50'}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.arcade, W=330, H=380, GY=330, N=3, R=0, score=0, shells=10, cvs=IG.cv(c,W,H,S.bg), g=cvs.g, T=[], B=[], ax=165, ay=160, aim=false, hits=0, launched=0, tl=0, wait=0, over=false, fx=[], rad=[17,15,13], total=[8,9,10], per=[0,0,0], clock=0, gr;
  function launch(){ var fromL=c.rnd()<.5, dove=R>=1&&c.rnd()<.28, k=dove?'dove':'clay'; var vx=(80+c.rnd()*(60+R*35))*(fromL?1:-1), vy=-(250+c.rnd()*70+R*20); var o={k:k,x:fromL?-10:W+10,y:GY-10,vx:vx,vy:vy,g:230,e:dove?'🕊️':S.tg,r:rad[R],t:0}; if(dove){ o.y=60+c.rnd()*120; o.vy=0; o.g=0; o.vx=(fromL?1:-1)*(70+c.rnd()*40); } T.push(o); launched++; }
  cvs.drag(function(x,y){ aim=true; ax=clamp(x,6,W-6); ay=clamp(y-46,6,GY-8); },function(x,y){ ax=clamp(x,6,W-6); ay=clamp(y-46,6,GY-8); },function(){ if(aim){ aim=false; fire(); } });
  function fire(){ if(over||shells<=0||wait>0) return; shells--; wait=.25; B.push({x:ax,y:ay,t:0}); c.tone(140,.12,'sawtooth',.12); c.tone(520,.05,'square',.06,.01); setStage(); }
  function setStage(){ c.setStage(R,N,S.t+' · 탄알 '+shells+' · 점수 '+score); }
  var nextAt=0, spawned=0, trans=false;
  c.tick(function(dt){ if(over){ draw(); return; } clock+=dt; wait=Math.max(0,wait-dt); if(spawned<total[R]&&clock>=nextAt){ launch(); spawned++; nextAt=clock+(1.5-R*.25)+c.rnd()*.7; if(R===2&&c.rnd()<.4){ launch(); spawned++; } }
    T.forEach(function(o){ o.t+=dt; o.vy+=o.g*dt; o.x+=o.vx*dt; o.y+=o.vy*dt; }); B.forEach(function(b){ b.t+=dt; if(!b.done&&b.t>=.2){ b.done=true; var best=null,bd=1e9; T.forEach(function(o){ var d=Math.hypot(o.x-b.x,o.y-b.y); if(!o.dead&&d<o.r+5&&d<bd){ bd=d; best=o; } }); if(best){ best.dead=true; if(best.k==='dove'){ score=Math.max(0,score-1); c.bad(); c.say('🕊️ 비둘기는 안 돼요! -1','#c03a3a'); } else { score++; per[R]++; hits++; c.ok(); c.say('💥 명중! +1','#3a8a4a'); } fx.push({x:best.x,y:best.y,t:0,e:best.k==='dove'?'🪶':'💥'}); setStage(); c.setInfo('점수 '+score); } else { fx.push({x:b.x,y:b.y,t:0,e:'·'}); } } }); B=B.filter(function(b){ return b.t<.4; });
    T=T.filter(function(o){ return !o.dead&&o.x>-40&&o.x<W+40&&o.y<GY+20&&o.y>-60; }); fx.forEach(function(f){ f.t+=dt; }); fx=fx.filter(function(f){ return f.t<.5; });
    if(!trans&&(spawned>=total[R]&&T.length===0||(shells<=0&&B.length===0))){ { var cur=R; trans=true; wait=99; R++; c.say(cur<N-1?'다음 단계!':'끝!','#3a8a4a'); c.after(900,function(){ if(R>=N){ over=true; c.finish({rate:clamp(score/17,0,1),lines:['명중 '+hits+' · 점수 '+score,'단계별 '+per.join(' · ')],best:{val:score,higher:true}}); } else { shells=10; spawned=0; nextAt=clock+.8; wait=0; trans=false; T=[]; setStage(); } }); } }
    draw(); });
  function draw(){ g.clearRect(0,0,W,H); g.fillStyle=S.bg; g.fillRect(0,0,W,H); g.fillStyle=S.gr; g.fillRect(0,GY,W,H-GY); T.forEach(function(o){ cvs.text(o.e,o.x,o.y,o.r*2.2); }); B.forEach(function(b){ if(!b.done) circ(g,b.x,b.y,3+b.t*14,'rgba(255,255,255,.35)'); }); fx.forEach(function(f){ cvs.text(f.e,f.x,f.y,28-f.t*20); });
    if(aim||shells>0){ g.strokeStyle='#e0302a'; g.lineWidth=2; circ(g,ax,ay,16,null,'#e0302a',2); g.beginPath(); g.moveTo(ax-24,ay); g.lineTo(ax+24,ay); g.moveTo(ax,ay-24); g.lineTo(ax,ay+24); g.stroke(); } cvs.text('🔫',W/2,GY+30,34); }
  setStage(); c.say('끌어서 조준, 떼면 발사!'); c.v3=function(){ return {S:S,T:T,B:B,ax:ax,ay:ay,fx:fx,wait:wait,shells:shells,GY:GY,W:W,H:H}; }; c.st.get=function(){ return {T:T,aim:function(x,y){ ax=x; ay=y; },fire:fire,shells:function(){ return shells; },score:function(){ return score; },R:function(){ return R; },wait:function(){ return wait; }}; }; },
 fmt:function(v){ return v+'점'; }});

/* ═════════ 📌 핀볼 ═════════ */
IG.def({id:'pinball',e:'📌',name:'핀볼',label:'핀볼',stages:3,
 rule:'<b>🚀 꾹 눌렀다 떼서</b> 공을 쏘고, ◀ ▶ 로 <b>플리퍼</b>를 올려 공이 떨어지지 않게 쳐요.<br>범퍼를 맞히면 점수! 공은 3개, 갈수록 공이 빨라져요.',
 start:function(c){ var W=300, H=470, cvs=IG.cv(c,W,H,'#14102a'), g=cvs.g, R=0, N=3, score=0, GR=[520,580,640], ball={x:274,y:450,vx:0,vy:0,in:true,live:true}, charge=0, ch=false, fl=[{px:100,py:432,a:.49,up:false,w:0,len:41,s:1},{px:200,py:432,a:.49,up:false,w:0,len:41,s:-1}], trapT=0, over=false, hitFx=[], BR=7;
  var walls=[[14,92,64,24],[64,24,236,24],[236,24,286,100],[14,92,14,392],[14,392,100,432],[258,100,258,468],[258,382,200,432],[286,100,286,468]];
  var bump=[{x:108,y:170,r:20,p:100},{x:192,y:170,r:20,p:100},{x:150,y:238,r:20,p:150},{x:56,y:300,r:9,p:25},{x:244,y:300,r:9,p:25},{x:150,y:100,r:12,p:50}];
  var UP=-.42, REST=.49;
  var row=IG.row(c); var bl=c.btn('◀ 플리퍼','flex:1;min-height:58px;touch-action:none;font-size:16px'), bp=c.btn('🚀 꾹→발사','flex:1.2;min-height:58px;touch-action:none;background:#e0503a;font-size:16px'), br=c.btn('플리퍼 ▶','flex:1;min-height:58px;touch-action:none;font-size:16px'); [bl,bp,br].forEach(function(b){ row.appendChild(b); });
  IG.hold(c,bl,function(v){ fl[0].up=v; if(v) c.tone(200,.04,'square',.06); }); IG.hold(c,br,function(v){ fl[1].up=v; if(v) c.tone(200,.04,'square',.06); }); IG.hold(c,bp,function(v){ if(v){ if(ball.in&&ball.live&&Math.hypot(ball.vx,ball.vy)<60) ch=true; } else if(ch){ ch=false; plunge(); } });
  function plunge(){ if(!ball.in||Math.hypot(ball.vx,ball.vy)>=60) return; ball.vy=-(520+charge*560); ball.vx=0; charge=0; c.tone(180,.2,'sawtooth',.12); }
  function st(){ c.setStage(R,N,'공 '+(R+1)+'/'+N+' · '+score+'점'); }
  function newBall(){ ball.x=274; ball.y=450; ball.vx=ball.vy=0; ball.in=true; ball.live=true; charge=0; st(); c.say('🚀 버튼을 꾹 눌렀다 떼요 (오래 누를수록 세게)'); }
  function segHit(x1,y1,x2,y2,e,sv){ var dx=x2-x1, dy=y2-y1, l2=dx*dx+dy*dy, t=clamp(((ball.x-x1)*dx+(ball.y-y1)*dy)/l2,0,1), cx=x1+dx*t, cy=y1+dy*t, nx=ball.x-cx, ny=ball.y-cy, d=Math.hypot(nx,ny), th=BR+(sv?4:1.5); if(d<th&&d>.0001){ nx/=d; ny/=d; ball.x=cx+nx*th; ball.y=cy+ny*th; var rvx=ball.vx-(sv?sv.vx(cx,cy):0), rvy=ball.vy-(sv?sv.vy(cx,cy):0), vn=rvx*nx+rvy*ny; if(vn<0){ ball.vx-=(1+e)*vn*nx; ball.vy-=(1+e)*vn*ny; if(!sv&&-vn>140) c.tone(260,.03,'sine',.05); } return true; } return false; }
  c.tick(function(dt0){ if(over){ draw(); return; } if(ch) charge=Math.min(1,charge+dt0*1.1);
    fl.forEach(function(f){ var tg=f.up?UP:REST, rate=16; var da=tg-f.a; f.w=clamp(da*18,-rate,rate); f.a+=f.w*dt0; if((f.w<0&&f.a<tg)||(f.w>0&&f.a>tg)){ f.a=tg; } });
    if(ball.live){ if(!ball.in&&Math.hypot(ball.vx,ball.vy)<28){ ball.still=(ball.still||0)+dt0; if(ball.still>2.4){ ball.still=0; ball.vy=-260; ball.vx=(ball.x<150?1:-1)*130; c.tone(300,.1,'square',.08); } } else ball.still=0; var steps=clamp(Math.ceil(Math.hypot(ball.vx,ball.vy)*dt0/2.5),4,48), dt=dt0/steps; for(var s=0;s<steps;s++){ ball.vy+=GR[R]*dt; ball.x+=ball.vx*dt; ball.y+=ball.vy*dt; if(ball.in&&ball.x>258&&ball.y>450&&ball.vy>0){ ball.y=450; ball.vx=0; ball.vy=ball.vy>90?-ball.vy*.25:0; } /* 발사 통로 바닥(스프링) */ var sp=Math.hypot(ball.vx,ball.vy); if(sp>880){ ball.vx*=880/sp; ball.vy*=880/sp; }
        walls.forEach(function(w){ segHit(w[0],w[1],w[2],w[3],.5,null); }); if(ball.in&&ball.x<256&&ball.y<110) ball.in=false; if(ball.x<=256) ball.in=false; else if(!ball.in&&ball.y>380){ ball.in=true; c.say('🚀 발사 통로로 돌아왔어요! 다시 쏘아요'); }
        bump.forEach(function(b){ var dx=ball.x-b.x, dy=ball.y-b.y, d=Math.hypot(dx,dy); if(d<BR+b.r&&d>.001){ var nx=dx/d, ny=dy/d; ball.x=b.x+nx*(BR+b.r); ball.y=b.y+ny*(BR+b.r); var vn=ball.vx*nx+ball.vy*ny; if(vn<0){ ball.vx-=2*vn*nx; ball.vy-=2*vn*ny; } var sp2=Math.hypot(ball.vx,ball.vy); if(sp2<300){ ball.vx=nx*300; ball.vy=ny*300; } score+=b.p; c.tone(b.p>=100?700:900,.07,'triangle',.12); hitFx.push({x:b.x,y:b.y,t:0,p:b.p}); st(); c.setInfo(score+'점'); } });
        fl.forEach(function(f){ var ux=f.s*Math.cos(f.a), uy=Math.sin(f.a), x2=f.px+ux*f.len, y2=f.py+uy*f.len; segHit(f.px,f.py,x2,y2,.35,{vx:function(cx,cy){ var rho=(cx-f.px)*ux+(cy-f.py)*uy; return rho*f.w*(-f.s*Math.sin(f.a)); },vy:function(cx,cy){ var rho=(cx-f.px)*ux+(cy-f.py)*uy; return rho*f.w*Math.cos(f.a); }}); }); }
      if(ball.y>H+10){ ball.live=false; c.bad(); R++; if(R>=N){ over=true; c.say('게임 끝! '+score+'점','#3a8a4a'); c.after(1000,function(){ c.finish({rate:clamp(score/1800,0,1),lines:['핀볼 점수 '+score+'점'],best:{val:score,higher:true}}); }); } else { c.say('공이 빠졌어요!','#c03a3a'); c.after(900,newBall); } } }
    hitFx.forEach(function(f){ f.t+=dt0; }); hitFx=hitFx.filter(function(f){ return f.t<.5; }); draw(); });
  function draw(){ g.clearRect(0,0,W,H); var gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#2a1a5a'); gr.addColorStop(1,'#0e0a20'); g.fillStyle=gr; g.fillRect(0,0,W,H); g.strokeStyle='#8a7ae0'; g.lineWidth=4; g.lineCap='round'; walls.forEach(function(w){ g.beginPath(); g.moveTo(w[0],w[1]); g.lineTo(w[2],w[3]); g.stroke(); });
    bump.forEach(function(b){ circ(g,b.x,b.y,b.r,b.p>=100?'#e0503a':'#e0b020','#fff',3); cvs.text(b.p>=100?(''+b.p):'',b.x,b.y,11,'#fff'); }); hitFx.forEach(function(f){ circ(g,f.x,f.y,f.r||(24+f.t*40),null,'rgba(255,255,255,'+(.8-f.t*1.6)+')',3); cvs.text('+'+f.p,f.x,f.y-30-f.t*30,15,'rgba(255,240,120,'+(1-f.t*2)+')'); });
    fl.forEach(function(f){ g.strokeStyle=f.up?'#ffd24a':'#e8e8f0'; g.lineWidth=9; g.beginPath(); g.moveTo(f.px,f.py); g.lineTo(f.px+f.s*Math.cos(f.a)*f.len,f.py+Math.sin(f.a)*f.len); g.stroke(); circ(g,f.px,f.py,6,'#6a5ab0'); });
    if(ball.live) circ(g,ball.x,ball.y,BR,'#f4f4ff','#8ac0ff',2); g.fillStyle='#4a3a88'; g.fillRect(262,456-charge*18,20,6); g.fillStyle='#ffd24a'; g.fillRect(262,462,20,3); if(ball.in&&ball.live&&Math.hypot(ball.vx,ball.vy)<60) cvs.text('↑',274,396,16,'#ffd24a'); }
  newBall(); c.v3=function(){ return {W:W,H:H,walls:walls,bump:bump,fl:fl,ball:ball,BR:BR,charge:charge,hitFx:hitFx,score:score,R:R,N:N}; }; c.st.get=function(){ return {ball:ball,fl:fl,score:function(){ return score; },hold:function(i,v){ fl[i].up=v; },plunge:function(p){ ch=false; charge=p==null?1:p; plunge(); },R:function(){ return R; },over:function(){ return over; }}; }; },
 fmt:function(v){ return v+'점'; }});

/* ═════════ 🐕 몰이 (닭 몰이 · 쥐 몰이 · 물고기 몰이) ═════════ */
IG.def({id:'herd',e:'🐕',name:'몰이',label:'몰이',stages:3,
 rule:'손가락을 대면 그 자리에서 동물들이 <b>멀리 도망가요</b>. 반대편에서 눌러 <b>우리(🏠)로 몰아넣어요!</b><br>시간 안에 모두 몰면 성공. 갈수록 많고 빨라져요.',
 sets:{chicken:{t:'닭 몰이',an:'🐔',pen:'🏠',pn:'닭장',bg:'#c8e8a0',dog:'🐕',fx:'🪶'},rat:{t:'쥐 몰이',an:'🐀',pen:'🪤',pn:'쥐덫',bg:'#d8c8a8',dog:'🐈',fx:'💨'},fish:{t:'물고기 몰이',an:'🐟',pen:'🥅',pn:'그물',bg:'#7ac0e8',dog:'🤿',fx:'🫧'}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.chicken, W=330, H=400, cvs=IG.cv(c,W,H,S.bg), g=cvs.g, N=3, R=0, A=[], px=null, py=0, tm=0, over=false, per=[], CNT=[5,6,7], TL=[40,36,32], fox=null, ticks=0, PL=108, PR=222, PT=76;
  function setup(){ A=[]; var n=CNT[R]; for(var i=0;i<n;i++) A.push({x:50+c.rnd()*(W-100),y:150+c.rnd()*190,vx:0,vy:0,in:false,ph:c.rnd()*6}); tm=TL[R]; fox=R===2?{x:W-40,y:330,vx:-40,vy:0}:null; over=false; c.setStage(R,N,S.t+' · 0/'+n); c.say('손가락으로 동물을 '+S.pn+'(위쪽)으로 몰아요'); }
  c.on(cvs.cv,'pointerdown',function(e){ e.preventDefault(); var q=cvs.xy(e); px=q.x; py=q.y; try{ cvs.cv.setPointerCapture(e.pointerId); }catch(x){} }); c.on(cvs.cv,'pointermove',function(e){ if(px!=null){ var q=cvs.xy(e); px=q.x; py=q.y; } }); ['pointerup','pointercancel'].forEach(function(ev){ c.on(cvs.cv,ev,function(){ px=null; }); });
  function cnt(){ return A.filter(function(a){ return a.in; }).length; }
  function endStage(){ if(over) return; over=true; var k=cnt(), f=k/A.length; per.push(f); R++; c.say(k===A.length?'🎉 전부 몰았어요!':'⏰ '+k+'/'+A.length+' 마리',k===A.length?'#3a8a4a':'#c06a2a'); k===A.length?c.win():c.bad(); c.after(1300,function(){ if(R>=N){ var avg=per.reduce(function(a,b){ return a+b; },0)/N; c.finish({rate:avg,lines:['단계별 '+per.map(function(v){ return Math.round(v*100)+'%'; }).join(' / ')],best:{val:Math.round(avg*100),higher:true}}); } else setup(); }); }
  c.tick(function(dt){ if(!over){ tm-=dt; ticks+=dt; A.forEach(function(a){ a.ph+=dt; if(a.in){ a.vx+=Math.sin(a.ph*3)*30*dt; a.vy+=Math.cos(a.ph*2.4)*30*dt; a.x+=a.vx*dt; a.y+=a.vy*dt; a.vx*=.96; a.vy*=.96; a.x=clamp(a.x,PL+14,PR-14); a.y=clamp(a.y,18,PT-12); return; }
        var ax=Math.sin(a.ph*1.3+a.x)*18, ay=Math.cos(a.ph*1.1+a.y)*18; if(px!=null){ var dx=a.x-px, dy=a.y-py, d=Math.hypot(dx,dy); if(d<90&&d>1){ var f=(1-d/90)*620; ax+=dx/d*f; ay+=dy/d*f; } } if(fox){ var fx=a.x-fox.x, fy=a.y-fox.y, fd=Math.hypot(fx,fy); if(fd<70&&fd>1){ ax+=fx/fd*320; ay+=fy/fd*320; } }
        a.vx+=ax*dt; a.vy+=ay*dt; var sp=Math.hypot(a.vx,a.vy), mx=130+R*18; if(sp>mx){ a.vx*=mx/sp; a.vy*=mx/sp; } a.vx*=.97; a.vy*=.97; a.x+=a.vx*dt; a.y+=a.vy*dt;
        /* 우리 벽 */ if(a.y<PT+2){ if(a.x>PL-6&&a.x<PL+8&&a.y<PT){ a.x=PL-6; a.vx=-Math.abs(a.vx)*.5; } if(a.x<PR+6&&a.x>PR-8&&a.y<PT){ a.x=PR+6; a.vx=Math.abs(a.vx)*.5; } } if(a.x>PL+8&&a.x<PR-8&&a.y<PT-8){ a.in=true; a.vx=a.vy=0; c.tone(660+a.x,.1,'triangle',.12); c.tone(990,.1,'triangle',.1,.07); c.setStage(R,N,S.t+' · '+cnt()+'/'+A.length); }
        if(a.x<14){ a.x=14; a.vx=Math.abs(a.vx); } if(a.x>W-14){ a.x=W-14; a.vx=-Math.abs(a.vx); } if(a.y>H-14){ a.y=H-14; a.vy=-Math.abs(a.vy); } if(a.y<14){ a.y=14; a.vy=Math.abs(a.vy); } });
      if(fox){ fox.x+=fox.vx*dt; fox.y+=fox.vy*dt+Math.sin(ticks*2)*20*dt; if(fox.x<20||fox.x>W-20) fox.vx*=-1; if(px!=null&&Math.hypot(fox.x-px,fox.y-py)<80){ fox.vx+=(fox.x-px)*dt*4; fox.vx=clamp(fox.vx,-90,90); } fox.y=clamp(fox.y,130,380); }
      c.setInfo('⏱ '+Math.max(0,Math.ceil(tm))); if(cnt()===A.length||tm<=0) endStage(); }
    g.clearRect(0,0,W,H); g.fillStyle=S.bg; g.fillRect(0,0,W,H); g.fillStyle='rgba(0,0,0,.14)'; g.fillRect(PL,0,PR-PL,PT); g.strokeStyle='#7a5a30'; g.lineWidth=6; g.beginPath(); g.moveTo(PL,0); g.lineTo(PL,PT); g.moveTo(PR,0); g.lineTo(PR,PT); g.stroke(); cvs.text(S.pen,(PL+PR)/2,14,22); cvs.text(S.pn+' 입구',(PL+PR)/2,PT+12,11,'rgba(60,40,10,.7)');
    A.forEach(function(a){ cvs.text(S.an,a.x,a.y+(a.in?0:Math.sin(a.ph*8)*1.2),26); }); if(fox) cvs.text('🦊',fox.x,fox.y,32); if(px!=null){ circ(g,px,py,26,'rgba(255,255,255,.18)','rgba(255,255,255,.5)',2); cvs.text(S.dog,px,py,28); } });
  setup(); c.st.get=function(){ return {A:A,S:S,press:function(x,y){ px=x; py=y; },rel:function(){ px=null; },cnt:cnt,R:function(){ return R; },PT:PT,PL:PL,PR:PR,W:W,over:function(){ return over; }}; }; },
 fmt:function(v){ return v+'%'; }});
})();
