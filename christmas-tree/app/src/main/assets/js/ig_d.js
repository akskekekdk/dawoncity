/* ig_d.js — 🎲 실내 미니게임 4/7: 오락실 1 — 크레인 인형뽑기 · 에어하키 · 농구 슛 · 동전 밀기
 *  공용 도우미 IG.cv(캔버스+포인터) · IG.hold(누르는 버튼) 도 여기서 만든다 (ig_e~ig_g 가 사용).
 *  모든 게임은 ig_core 의 컨텍스트(c.on / c.tick / c.after)만 써서 판이 끝나거나 창을 닫으면 타이머·rAF·리스너가 전부 정리된다.
 */
(function(){
'use strict';
if(!window.IG) return;
var IG=window.IG, h=window.T2.ac.api.h, clamp=IG.clamp, PI=Math.PI;
var FONT='"Noto Sans KR",system-ui,sans-serif,"Noto Color Emoji"';
IG.FONT=FONT;
/* 캔버스 도우미: w×h 논리 좌표, 화면 폭에 맞춰 늘어남. drag(down,move,up)은 논리 좌표로 호출 */
IG.cv=function(c,w,hh,bg){ var cv=document.createElement('canvas'); cv.width=w; cv.height=hh; c.box.style.cssText+=';width:min(94%,'+w+'px)'; cv.style.cssText='width:100%;display:block;border-radius:14px;background:'+(bg||'#fff')+';touch-action:none;user-select:none;-webkit-user-select:none'; c.box.appendChild(cv);
  var o={cv:cv,g:cv.getContext('2d'),w:w,h:hh,xy:function(e){ var r=cv.getBoundingClientRect(); return {x:(e.clientX-r.left)/Math.max(1,r.width)*w,y:(e.clientY-r.top)/Math.max(1,r.height)*hh}; }};
  o.drag=function(down,move,up){ var on=false; c.on(cv,'pointerdown',function(e){ e.preventDefault(); on=true; try{ cv.setPointerCapture(e.pointerId); }catch(x){} var q=o.xy(e); if(down) down(q.x,q.y,e); });
    c.on(cv,'pointermove',function(e){ if(!on) return; var q=o.xy(e); if(move) move(q.x,q.y,e); });
    var u=function(e){ if(!on) return; on=false; var q=o.xy(e); if(up) up(q.x,q.y,e); }; c.on(cv,'pointerup',u); c.on(cv,'pointercancel',u); };
  o.text=function(t,x,y,px,col,al){ var g=o.g; g.font='800 '+px+'px '+FONT; g.textAlign=al||'center'; g.textBaseline='middle'; g.fillStyle=col||'#000'; g.fillText(t,x,y); };
  return o; };
/* 누르고 있는 동안만 켜지는 버튼 */
IG.hold=function(c,b,fn){ c.on(b,'pointerdown',function(e){ e.preventDefault(); fn(true); }); ['pointerup','pointercancel','pointerleave'].forEach(function(ev){ c.on(b,ev,function(){ fn(false); }); }); };
IG.row=function(c,css){ var r=h('div','display:flex;gap:8px;margin-top:8px;'+(css||'')); c.box.appendChild(r); return r; };
function circ(g,x,y,r,fill,stroke,lw){ g.beginPath(); g.arc(x,y,r,0,7); if(fill){ g.fillStyle=fill; g.fill(); } if(stroke){ g.strokeStyle=stroke; g.lineWidth=lw||2; g.stroke(); } }

/* ═════════ 🧸 크레인 인형뽑기 (오락실·장난감) ═════════ */
IG.def({id:'crane',e:'🧸',name:'크레인 인형뽑기',label:'크레인 인형뽑기',stages:3,
 rule:'◀ ▶ 로 집게를 인형 위로 옮기고 <b>⬇ 내리기</b>!<br>집게 <b>가운데</b>로 잡을수록 힘이 세요. 무거운 인형(⚖️)은 정확히 가운데를 잡아야 떨어지지 않아요. 3번 도전, 출구 구멍까지 옮겨요.',
 sets:{toy:{em:['🧸','🐰','🐼','🦆','🐸','🐙','🦖','🐱','🐶','🦊'],bg:'#ffe8f2'}},
 start:function(c){ var S=this.sets.toy, W=330, H=400, FY=330, CHX=34, N=3, R=0, pts=0, cvs=IG.cv(c,W,H,S.bg), g=cvs.g, P=[], fall=[], cl, strength=[2.6,2.1,1.7], WT=[[1,1,1,2,2,2,3],[1,1,2,2,2,3,3],[1,2,2,3,3,3,2]], msg='', mv=0, busy=false, flash=0, held=null;
  var ST={x:210,tx:null,y:50,jaw:28,st:'move',grab:null,q:0,mvdir:0,t:0,slip:false,botY:0};
  function newMachine(){ P=[]; fall=[]; var ws=c.shuffle(WT[R]); for(var i=0;i<7;i++){ var w=ws[i], r=[0,13,18,24][w], x=0, ok=false, tr=0; while(!ok&&tr<60){ x=92+c.rnd()*(W-92-r-14); ok=true; for(var k=0;k<P.length;k++) if(Math.abs(P[k].x-x)<P[k].r+r-8){ ok=false; break; } tr++; } P.push({x:x,r:r,w:w,pts:w,e:c.pick(S.em),y:FY-r,vy:0}); }
    ST.x=W-50; ST.tx=null; ST.y=50; ST.jaw=28; ST.st='move'; ST.grab=null; ST.t=0; busy=false; c.setStage(R,N,'시도 '+(R+1)+'/'+N+' · 획득 '+pts+'점'); c.say('◀ ▶ 로 옮기고 ⬇ 내리기 (가운데로 잡아요!)'); }
  /* 조작 버튼 */
  var row=IG.row(c); var bl=c.btn('◀','flex:1;font-size:22px;touch-action:none;min-height:54px'), bd=c.btn('⬇ 내리기','flex:1.6;font-size:17px;background:#e0503a;min-height:54px',function(){ drop(); }), br=c.btn('▶','flex:1;font-size:22px;touch-action:none;min-height:54px'); [bl,bd,br].forEach(function(b){ row.appendChild(b); });
  IG.hold(c,bl,function(v){ ST.mvdir=v?-1:(ST.mvdir===-1?0:ST.mvdir); }); IG.hold(c,br,function(v){ ST.mvdir=v?1:(ST.mvdir===1?0:ST.mvdir); });
  cvs.drag(function(x){ if(ST.st==='move') ST.tx=clamp(x,22,W-22); },function(x){ if(ST.st==='move') ST.tx=clamp(x,22,W-22); },null);
  function drop(){ if(ST.st!=='move'||busy) return; ST.st='down'; ST.tx=null; ST.mvdir=0; c.tone(220,.3,'sawtooth',.06); }
  function tipY(){ return ST.y+34; }
  function lowest(){ /* 집게 몸통이 닿는 가장 높은 인형 위 */ var lim=FY; for(var i=0;i<P.length;i++){ var p=P[i]; if(Math.abs(p.x-ST.x)<p.r*.7+5) lim=Math.min(lim,p.y-p.r*.85); } return lim; }
  function nudge(dt){ /* 열린 집게가 인형을 옆으로 밀어낸다 */ for(var s=-1;s<=1;s+=2){ var xj=ST.x+s*ST.jaw; for(var i=0;i<P.length;i++){ var p=P[i]; if(p===ST.grab) continue; var d=p.x-xj; if(Math.abs(d)<p.r*.8&&tipY()>p.y-p.r*.5){ p.x+=(d>=0?1:-1)*(p.r*.8-Math.abs(d)+1)*Math.min(1,dt*14); p.x=clamp(p.x,82+p.r*.3,W-12); } } } }
  c.tick(function(dt){ ST.t+=dt; flash=Math.max(0,flash-dt);
    if(ST.st==='move'){ if(ST.mvdir) { ST.x+=ST.mvdir*130*dt; ST.tx=null; } else if(ST.tx!=null){ var d=ST.tx-ST.x; ST.x+=clamp(d,-150*dt,150*dt); } ST.x=clamp(ST.x,22,W-22); if(ST.t>16&&!busy) drop(); }
    else if(ST.st==='down'){ var lim=lowest()-34; ST.y+=150*dt; nudge(dt); if(ST.y>=lim){ ST.y=lim; ST.botY=ST.y; ST.st='close'; ST.t=0; c.tone(160,.12,'square',.08);
        /* 잡힘 판정: 집게 가운데에서 가장 가까운 인형 */ var best=null,bd=1e9; P.forEach(function(p){ var d=Math.abs(p.x-ST.x); if(d<bd&&p.y+p.r>tipY()-10&&d<=p.r*.55+6){ bd=d; best=p; } }); if(best){ ST.grab=best; ST.q=1-bd/(best.r*.55+6); ST.slip=best.w*(1.2-.7*ST.q)>strength[R]; } else { ST.grab=null; } } }
    else if(ST.st==='close'){ var tj=ST.grab?ST.grab.r*.9:3; ST.jaw+=(tj-ST.jaw)*Math.min(1,dt*7); if(ST.t>.6){ ST.st='up'; ST.t=0; if(ST.grab) c.say(ST.slip?'⚠️ 힘이 모자란 것 같아요…':'💪 단단히 잡았어요!',ST.slip?'#c06a2a':'#3a8a4a'); else c.say('빈 집게예요…','#c03a3a'); } }
    else if(ST.st==='up'){ ST.y-=140*dt; if(ST.grab){ ST.grab.x=ST.x; ST.grab.y=tipY()+ST.grab.r*.2; if(ST.slip&&ST.y<=ST.botY-(ST.botY-50)*.45){ var p=ST.grab; ST.grab=null; fall.push(p); c.bad(); c.say('😭 미끄러졌어요! 다시 가운데를 노려요','#c03a3a'); } } if(ST.y<=50){ ST.y=50; ST.st=ST.grab?'carry':'back'; ST.t=0; } }
    else if(ST.st==='carry'){ ST.x-=110*dt; ST.grab.x=ST.x; ST.grab.y=tipY()+ST.grab.r*.2; if(ST.x<=CHX){ ST.x=CHX; ST.st='release'; ST.t=0; } }
    else if(ST.st==='release'){ ST.jaw+=(34-ST.jaw)*Math.min(1,dt*10); if(ST.grab){ ST.grab.y+=260*dt; if(ST.grab.y>=FY-ST.grab.r){ var p2=ST.grab; pts+=p2.pts; P.splice(P.indexOf(p2),1); ST.grab=null; flash=.8; c.win(); c.say('🎉 '+p2.e+' 획득! +'+p2.pts+'점','#3a8a4a'); c.setInfo('획득 '+pts+'점'); try{ window.T2.confetti(8); }catch(e){} } } if(ST.t>.5&&!ST.grab){ ST.st='back'; ST.t=0; } }
    else if(ST.st==='back'){ ST.jaw+=(28-ST.jaw)*Math.min(1,dt*6); if(!busy&&ST.t>.35){ busy=true; R++; c.after(900,function(){ if(R>=N) c.finish({rate:clamp(pts/6,0,1),lines:['뽑은 점수 '+pts+'점 (큰 인형 3 · 중간 2 · 작은 1)'],best:{val:pts,higher:true}}); else { newMachine(); } }); } }
    fall.forEach(function(p){ p.vy+=700*dt; p.y+=p.vy*dt; if(p.y>=FY-p.r){ p.y=FY-p.r; p.vy=0; if(P.indexOf(p)<0) P.push(p); } }); fall=fall.filter(function(p){ return P.indexOf(p)<0; });
    /* 그리기 */ g.clearRect(0,0,W,H); var gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#fff6fb'); gr.addColorStop(1,'#ffd0e4'); g.fillStyle=gr; g.fillRect(0,0,W,H);
    g.fillStyle='#e8b0cc'; g.fillRect(0,FY,W,H-FY); g.fillStyle='#a05a80'; g.fillRect(0,FY+14,W,6); g.fillStyle='#2a1a2a'; g.fillRect(8,FY,CHX*2-8,H-FY); cvs.text('출구',CHX,FY+30,13,'#ffd0e4'); g.fillStyle='rgba(120,60,100,.5)'; g.fillRect(CHX*2+2,FY-30,3,34);
    g.fillStyle='#a05a80'; g.fillRect(0,26,W,8); g.fillStyle='#cdb'; g.fillRect(0,26,W,2);
    P.concat(fall).forEach(function(p){ circ(g,p.x,p.y,p.r,'rgba(255,255,255,.55)','rgba(160,90,128,.5)',2); cvs.text(p.e,p.x,p.y+1,p.r*1.45); if(p.w>=2) cvs.text('⚖️'.repeat(p.w-1),p.x,p.y-p.r-8,11,'#8a3a60'); });
    if(ST.grab) circ(g,ST.grab.x,ST.grab.y,ST.grab.r,'rgba(255,255,255,.55)','#e0503a',3),cvs.text(ST.grab.e,ST.grab.x,ST.grab.y+1,ST.grab.r*1.45);
    g.strokeStyle='#666'; g.lineWidth=3; g.beginPath(); g.moveTo(ST.x,30); g.lineTo(ST.x,ST.y); g.stroke(); g.fillStyle='#555'; g.fillRect(ST.x-12,ST.y-6,24,12); g.strokeStyle='#d03a3a'; g.lineWidth=5; g.lineCap='round'; [-1,1].forEach(function(s){ g.beginPath(); g.moveTo(ST.x+s*10,ST.y); g.lineTo(ST.x+s*ST.jaw,ST.y+20); g.lineTo(ST.x+s*(ST.jaw-8),ST.y+36); g.stroke(); });
    if(ST.st==='move'){ g.setLineDash([4,5]); g.strokeStyle='rgba(120,60,100,.4)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(ST.x,ST.y+40); g.lineTo(ST.x,FY); g.stroke(); g.setLineDash([]); }
    if(flash>0){ g.fillStyle='rgba(255,230,120,'+flash*.4+')'; g.fillRect(0,0,W,H); } });
  newMachine(); c.v3=function(){ return {W:W,H:H,FY:FY,CHX:CHX,P:P,fall:fall,ST:ST,flash:flash,pts:pts,R:R,cvs:cvs}; }; c.st.get=function(){ return {P:P,ST:ST,pts:pts,R:R,drop:drop,setX:function(x){ ST.x=x; }}; }; },
 fmt:function(v){ return v+'점'; }});

/* ═════════ 🏒 에어하키 ═════════ */
IG.def({id:'airhockey',e:'🏒',name:'에어하키 대결',label:'에어하키',stages:3,
 rule:'손가락으로 내 <b>패들(아래쪽)</b>을 끌어 퍽을 쳐서 상대 골대에 넣어요.<br>먼저 3점! 상대는 판마다 빨라져요. 퍽을 패들 옆면으로 치면 방향이 바뀌어요.',
 sets:{air:{t:'에어하키',pc:'#e0503a',ai:'#3a7ad0'},punch:{t:'에어하키(스트레스 해소!)',pc:'#e0503a',ai:'#8a3ad0'}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.air, W=300, H=440, R=0, N=3, cvs=IG.cv(c,W,H,'#12304a'), g=cvs.g, GW=120, PR=26, UR=13, pk, pa, pp, my=0, oy=0, over=false, time, win=0, per=[], goalFlash=0, serve=0, hold=false, lastTouch=0, lx=W/2;
  var AIS=[110,165,230], AIR=[.35,.2,.1];
  var pad={x:W/2,y:H-60,vx:0,vy:0}, ai={x:W/2,y:60,vx:0,vy:0}, puck={x:W/2,y:H/2,vx:0,vy:0}, sc=[0,0];
  function reset(dir){ puck.x=W/2; puck.y=H/2+dir*40; puck.vx=0; puck.vy=0; serve=.9; }
  function roundStart(){ sc=[0,0]; time=45; over=false; pad.x=W/2; pad.y=H-60; ai.x=W/2; ai.y=60; reset(1); c.setStage(R,N,S.t+' · 나 0 : 0 상대'); c.say('내 패들(아래)을 끌어 퍽을 쳐요!'); }
  cvs.drag(function(x,y){ hold=true; tgt(x,y); },function(x,y){ tgt(x,y); },function(){ hold=false; });
  var tx=pad.x, ty=pad.y; function tgt(x,y){ tx=clamp(x,PR,W-PR); ty=clamp(y,H/2+PR,H-PR); }
  function hit(pd,isMine){ var dx=puck.x-pd.x, dy=puck.y-pd.y, d=Math.hypot(dx,dy), md=PR+UR; if(d<md&&d>.001){ var nx=dx/d, ny=dy/d; puck.x=pd.x+nx*md; puck.y=pd.y+ny*md; var rv=(puck.vx-pd.vx)*nx+(puck.vy-pd.vy)*ny; if(rv<0){ puck.vx-=1.9*rv*nx; puck.vy-=1.9*rv*ny; } var sp=Math.hypot(puck.vx,puck.vy); if(sp<150){ puck.vx=nx*150; puck.vy=ny*150; } if(sp>560){ puck.vx*=560/sp; puck.vy*=560/sp; } c.tone(isMine?520:380,.05,'square',.1); if(isMine) lastTouch=0; } }
  function score(me){ sc[me?0:1]++; goalFlash=.7; me?c.win():c.bad(); c.setStage(R,N,S.t+' · 나 '+sc[0]+' : '+sc[1]+' 상대'); if(sc[0]>=3||sc[1]>=3){ endRound(); } else reset(me?-1:1); }
  function endRound(){ if(over) return; over=true; var w=sc[0]>sc[1], tie=sc[0]===sc[1]; if(w) win++; per.push(w?1:tie?.6:Math.min(.45,.15*sc[0])); c.say(w?'🏆 이겼어요! '+sc[0]+':'+sc[1]:tie?'🤝 비겼어요 '+sc[0]+':'+sc[1]:'😅 졌어요 '+sc[0]+':'+sc[1],w?'#3a8a4a':tie?'#4a6a9a':'#c03a3a'); R++; c.after(1400,function(){ if(R>=N){ var tot=per.reduce(function(a,b){ return a+b; },0); c.finish({rate:clamp(tot/3,0,1),lines:['승리 '+win+'/'+N+'판','판별 점수 '+per.map(function(v){ return Math.round(v*100); }).join(' / ')],best:{val:win*10+sc[0],higher:true}}); } else roundStart(); }); }
  c.tick(function(dt){ dt=Math.min(dt,.034); if(over){ draw(); return; } time-=dt; goalFlash=Math.max(0,goalFlash-dt);
    /* 내 패들 */ var ox=pad.x, oy2=pad.y; var dd=Math.hypot(tx-pad.x,ty-pad.y), mx=620*dt; if(dd>mx){ pad.x+=(tx-pad.x)/dd*mx; pad.y+=(ty-pad.y)/dd*mx; } else { pad.x=tx; pad.y=ty; } pad.vx=(pad.x-ox)/Math.max(dt,.001); pad.vy=(pad.y-oy2)/Math.max(dt,.001);
    /* 상대 AI */ var ox2=ai.x, oy3=ai.y, ax=lx+=(puck.x-lx)*Math.min(1,dt*[2.6,4.2,6.5][R]), ay=60; if(puck.y<H/2&&puck.vy<0&&serve<=0){ ay=clamp(puck.y-30,40,H/2-PR-6); } if(serve>0) ax=W/2; ax+=Math.sin(performance.now()/300)*(14+R*0); var ex=ax-ai.x, ey=ay-ai.y, ed=Math.hypot(ex,ey), em=AIS[R]*dt*(Math.abs(puck.y-ai.y)<80?1.5:1); if(ed>em){ ai.x+=ex/ed*em; ai.y+=ey/ed*em; } else { ai.x=ax; ai.y=ay; } ai.x=clamp(ai.x,PR,W-PR); ai.y=clamp(ai.y,PR,H/2-PR); ai.vx=(ai.x-ox2)/Math.max(dt,.001); ai.vy=(ai.y-oy3)/Math.max(dt,.001);
    if(serve>0){ serve-=dt; } else { puck.x+=puck.vx*dt; puck.y+=puck.vy*dt; puck.vx*=1-.18*dt; puck.vy*=1-.18*dt; if(puck.x<UR){ puck.x=UR; puck.vx=Math.abs(puck.vx); c.tone(300,.03,'sine',.06); } if(puck.x>W-UR){ puck.x=W-UR; puck.vx=-Math.abs(puck.vx); c.tone(300,.03,'sine',.06); }
      var inG=Math.abs(puck.x-W/2)<GW/2; if(puck.y<UR){ if(inG){ score(true); } else { puck.y=UR; puck.vy=Math.abs(puck.vy); } } if(puck.y>H-UR){ if(inG){ score(false); } else { puck.y=H-UR; puck.vy=-Math.abs(puck.vy); } } hit(pad,true); hit(ai,false); /* 상대가 못 치면 막힘 방지: 중앙에 멈추면 살짝 밀기 */ lastTouch+=dt; if(Math.hypot(puck.vx,puck.vy)<14&&lastTouch>1.2){ puck.vy+=(puck.y<H/2?1:-1)*-90; } }
    if(time<=0&&!over){ endRound(); }
    c.setInfo(Math.max(0,Math.ceil(time))+'초'); draw(); });
  function draw(){ g.clearRect(0,0,W,H); g.fillStyle='#16507a'; g.fillRect(0,0,W,H); g.strokeStyle='rgba(255,255,255,.35)'; g.lineWidth=3; g.strokeRect(2,2,W-4,H-4); g.beginPath(); g.moveTo(0,H/2); g.lineTo(W,H/2); g.stroke(); circ(g,W/2,H/2,38,null,'rgba(255,255,255,.35)',3);
    g.fillStyle='#050d18'; g.fillRect(W/2-GW/2,0,GW,8); g.fillRect(W/2-GW/2,H-8,GW,8); if(goalFlash>0){ g.fillStyle='rgba(255,230,100,'+goalFlash*.35+')'; g.fillRect(0,0,W,H); }
    circ(g,ai.x,ai.y,PR,S.ai,'#fff',4); circ(g,ai.x,ai.y,PR*.5,'rgba(255,255,255,.4)'); circ(g,pad.x,pad.y,PR,S.pc,'#fff',4); circ(g,pad.x,pad.y,PR*.5,'rgba(255,255,255,.4)'); circ(g,puck.x,puck.y,UR,'#222','#ffe27a',3);
    cvs.text(sc[1]+'',22,H/2-28,34,'rgba(255,255,255,.45)'); cvs.text(sc[0]+'',22,H/2+28,34,'rgba(255,255,255,.7)'); }
  roundStart(); c.v3=function(){ return {S:S,pad:pad,ai:ai,puck:puck,sc:sc,goalFlash:goalFlash,PR:PR,UR:UR,GW:GW,W:W,H:H,cvs:cvs,over:over,R:R}; }; c.st.get=function(){ return {puck:puck,pad:pad,ai:ai,sc:sc,setT:function(x,y){ tx=clamp(x,PR,W-PR); ty=clamp(y,H/2+PR,H-PR); },R:function(){ return R; },over:function(){ return over; }}; }; },
 fmt:function(v){ return Math.floor(v/10)+'승'; }});

/* ═════════ 🏀 농구 슛 (포물선 드래그) ═════════ */
IG.def({id:'hoops',e:'🏀',name:'포물선 슛',label:'농구 슛',stages:3,
 rule:'공을 <b>뒤로 끌었다가 놓으면</b> 반대 방향으로 날아가요. 점선이 가는 길을 보여 줘요.<br>골대가 움직이고 점선이 짧아져도 감각으로 넣어요! 총 12번.',
 sets:{ball:{t:'농구 슛',em:'🏀',hoop:'🏀',net:'#fff'},dart:{t:'펍 다트(포물선)',em:'🎯',hoop:'🎯',net:'#e0503a'}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.ball, W=330, H=430, N=3, R=0, shot=0, made=0, per=[0,0,0], cvs=IG.cv(c,W,H,'#2a3a5a'), g=cvs.g, GR=620, BX=165, BY=368, ball={x:BX,y:BY,vx:0,vy:0,fly:false,scored:false,t:0,prev:0}, aimOn=false, aim=null, hoop={x:165,y:150,vx:0,w:44}, wind=0, trail=[], busy=false, preview=[26,16,9], flashT=0;
  var PER=4;
  function setHoop(){ hoop.x=R===0?165:60+c.rnd()*210; hoop.y=R===0?150:110+c.rnd()*70; hoop.vx=R>=1?(R===1?55:85)*(c.rnd()<.5?-1:1):0; hoop.w=R===2?38:44; }
  function newShot(){ ball.x=BX; ball.y=BY; ball.vx=ball.vy=0; ball.fly=false; ball.scored=false; trail=[]; busy=false; if(shot%PER===0&&shot>0){ R++; setHoop(); } c.setStage(R,N,S.t+' · 성공 '+made+' · '+(shot+1)+'/12'); c.say(R===2?'골대가 움직여요! 점선이 짧아요':'공을 뒤로 끌었다 놓아요'); }
  cvs.drag(function(x,y){ if(ball.fly||busy) return; aimOn=true; aim={x:x,y:y}; },function(x,y){ if(aimOn) aim={x:x,y:y}; },function(x,y){ if(!aimOn) return; aimOn=false; if(ball.fly||busy) return; var vx=(BX-x)*3.2, vy=(BY-y)*3.2; var sp=Math.hypot(vx,vy); if(sp<120) { aim=null; return; } if(sp>900){ vx*=900/sp; vy*=900/sp; } launch(vx,vy); aim=null; });
  function launch(vx,vy){ ball.vx=vx; ball.vy=vy; ball.fly=true; ball.t=0; ball.prev=ball.y; c.tone(300,.12,'triangle',.1); busy=true; }
  function pathPts(vx,vy,n){ var o=[],x=BX,y=BY,dt=.04; for(var i=0;i<n;i++){ vy+=GR*dt; x+=vx*dt; y+=vy*dt; o.push([x,y]); } return o; }
  function endShot(ok){ if(ok){ made++; per[R]++; c.win(); c.say('🎉 골인!','#3a8a4a'); flashT=.6; } else { c.bad(); c.say('아쉬워요! 점선을 다시 봐요','#c03a3a'); } shot++; c.after(900,function(){ if(shot>=PER*N) c.finish({rate:clamp(made/8,0,1),lines:['성공 '+made+'/12 (단계별 '+per.join(' · ')+')'],best:{val:made,higher:true}}); else newShot(); }); }
  c.tick(function(dt){ flashT=Math.max(0,flashT-dt); if(R>=1){ hoop.x+=hoop.vx*dt; if(hoop.x<hoop.w+20){ hoop.x=hoop.w+20; hoop.vx=Math.abs(hoop.vx); } if(hoop.x>W-hoop.w-20){ hoop.x=W-hoop.w-20; hoop.vx=-Math.abs(hoop.vx); } }
    if(ball.fly&&!ball.scored){ ball.t+=dt; var sub=2; for(var s=0;s<sub;s++){ var d2=dt/sub; ball.prev=ball.y; ball.vy+=GR*d2; ball.x+=ball.vx*d2; ball.y+=ball.vy*d2;
        /* 링 양끝 튕김 */ [-1,1].forEach(function(sd){ var rx=hoop.x+sd*hoop.w/2, ry=hoop.y, dx=ball.x-rx, dy=ball.y-ry, d=Math.hypot(dx,dy); if(d<12+3&&d>.01){ var nx=dx/d, ny=dy/d, dv=ball.vx*nx+ball.vy*ny; if(dv<0){ ball.vx-=1.5*dv*nx; ball.vy-=1.5*dv*ny; ball.vx*=.75; ball.vy*=.75; c.tone(180,.05,'square',.08); } ball.x=rx+nx*15; ball.y=ry+ny*15; } });
        if(ball.vy>0&&ball.prev<hoop.y&&ball.y>=hoop.y&&Math.abs(ball.x-hoop.x)<hoop.w/2-6){ ball.scored=true; ball.vx*=.2; ball.vy=Math.max(ball.vy,120); endShot(true); } }
      trail.push([ball.x,ball.y]); if(trail.length>14) trail.shift(); if(!ball.scored&&(ball.y>H+30||ball.x<-30||ball.x>W+30)){ ball.fly=false; endShot(false); } }
    else if(ball.scored){ ball.vy+=GR*dt; ball.y+=ball.vy*dt; ball.x+=ball.vx*dt; if(ball.y>H+30){ ball.scored=false; ball.fly=false; } }
    draw(); });
  function draw(){ g.clearRect(0,0,W,H); var gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#3a4a78'); gr.addColorStop(1,'#1a2440'); g.fillStyle=gr; g.fillRect(0,0,W,H); g.fillStyle='#a0642a'; g.fillRect(0,BY+22,W,H); if(flashT>0){ g.fillStyle='rgba(255,230,100,'+flashT*.4+')'; g.fillRect(0,0,W,H); }
    /* 골대 */ g.fillStyle='rgba(255,255,255,.9)'; g.fillRect(hoop.x-hoop.w/2-6,hoop.y-58,hoop.w+12,48); g.strokeStyle='#e0503a'; g.lineWidth=2; g.strokeRect(hoop.x-14,hoop.y-30,28,20); g.strokeStyle='#e0803a'; g.lineWidth=5; g.beginPath(); g.moveTo(hoop.x-hoop.w/2,hoop.y); g.lineTo(hoop.x+hoop.w/2,hoop.y); g.stroke(); g.strokeStyle=S.net; g.lineWidth=1.5; for(var i=0;i<=4;i++){ g.beginPath(); g.moveTo(hoop.x-hoop.w/2+i*hoop.w/4,hoop.y); g.lineTo(hoop.x-hoop.w/3+i*hoop.w/6,hoop.y+30); g.stroke(); }
    if(aim&&aimOn){ var vx=(BX-aim.x)*3.2, vy=(BY-aim.y)*3.2, sp=Math.hypot(vx,vy); if(sp>900){ vx*=900/sp; vy*=900/sp; } var pts=pathPts(vx,vy,preview[R]); g.fillStyle='rgba(255,255,255,.85)'; pts.forEach(function(p,i){ circ(g,p[0],p[1],3.2-i*.04,'rgba(255,255,255,'+(0.9-i*.02)+')'); }); g.strokeStyle='rgba(255,230,120,.7)'; g.lineWidth=3; g.beginPath(); g.moveTo(BX,BY); g.lineTo(aim.x,aim.y); g.stroke(); }
    trail.forEach(function(p,i){ circ(g,p[0],p[1],2+i*.3,'rgba(255,200,100,'+i*.03+')'); }); cvs.text(S.em,ball.x,ball.y+1,30); }
  setHoop(); newShot(); c.v3=function(){ return {S:S,ball:ball,hoop:hoop,aim:aim,aimOn:aimOn,preview:preview,R:R,pathPts:pathPts,GR:GR,BX:BX,BY:BY,W:W,H:H,busy:busy}; }; c.st.get=function(){ return {ball:ball,hoop:hoop,launch:launch,pathPts:pathPts,R:function(){ return R; },busy:function(){ return busy; },BX:BX,BY:BY,GR:GR,made:function(){ return made; }}; }; },
 fmt:function(v){ return v+'골'; }});

/* ═════════ 🪙 동전 밀기 (푸셔) ═════════ */
IG.def({id:'pusher',e:'🪙',name:'동전 밀기',label:'동전 밀기',stages:3,
 rule:'위쪽을 눌러 <b>동전을 떨어뜨리면</b> 앞뒤로 움직이는 밀대가 쌓인 동전을 앞으로 밀어요.<br>선반 끝에서 떨어진 동전이 내 점수! 💎는 4점. 동전은 판마다 6개.',
 start:function(c){ var W=330, H=420, SY=250, N=3, R=0, left=6, pts=0, cvs=IG.cv(c,W,H,'#2a1e3a'), g=cvs.g, coins=[], pyBase=[104,100,96], t=0, py=0, busy=false, fx=[], speed=[1.35,1.7,2.1], sinceDrop=0, wait=0;
  function mk(x,y,v){ return {x:x,y:y,vx:0,vy:0,r:v>1?12:11,v:v}; }
  function fillShelf(){ coins=[]; var n=[80,76,72][R], y0=pyBase[R]+28; for(var i=0;i<n;i++){ var x=24+c.rnd()*(W-48), y=y0+c.rnd()*(SY-y0-12); coins.push(mk(x,y,(i%9===4)?4:1)); } for(var k=0;k<40;k++){ relax(); coins.forEach(function(q){ q.y=clamp(q.y,y0,SY-3); }); } left=6; busy=false; c.setStage(R,N,'동전 '+left+'개 · 획득 '+pts+'점'); c.say('위쪽 노란 줄을 눌러 동전을 떨어뜨려요'); }
  function relax(){ for(var it=0;it<3;it++){ for(var i=0;i<coins.length;i++) for(var j=i+1;j<coins.length;j++){ var a=coins[i], b=coins[j], dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy), md=a.r+b.r; if(d<md&&d>.001){ var o=(md-d)/2, nx=dx/d, ny=dy/d; a.x-=nx*o; a.y-=ny*o; b.x+=nx*o; b.y+=ny*o; } } coins.forEach(function(q){ q.x=clamp(q.x,q.r+6,W-q.r-6); }); } }
  cvs.drag(function(x,y){ drop(x,y); },null,null);
  function drop(x,y){ if(busy||left<=0||y>pyBase[R]+10) return; left--; var cx=clamp(x,24,W-24); var q=mk(cx,py+22,1); q.vy=60; coins.push(q); c.tone(900,.05,'triangle',.1); c.tone(700,.05,'triangle',.08,.06); c.setStage(R,N,'동전 '+left+'개 · 획득 '+pts+'점'); sinceDrop=0; }
  function fin(){ busy=true; R++; c.after(1300,function(){ if(R>=N) c.finish({rate:clamp(pts/17,0,1),lines:['받은 점수 '+pts+'점 (동전 1 · 💎 4)'],best:{val:pts,higher:true}}); else fillShelf(); }); }
  c.tick(function(dt){ t+=dt*speed[R]; var mid=pyBase[R]; py=mid-24+Math.sin(t*2.2)*24; var pv=Math.cos(t*2.2)*24*2.2*speed[R]; sinceDrop+=dt;
    /* 밀대: 앞으로 갈 때만 동전을 민다 */ coins.forEach(function(q){ q.vy+=0; q.x+=q.vx*dt; q.y+=q.vy*dt; q.vx*=.9; q.vy*=.9; if(q.y-q.r<py+16){ if(pv>0) q.y=py+16+q.r; else if(q.y-q.r<py+16-4) q.y=Math.max(q.y,py+16+q.r-2); } });
    for(var it=0;it<3;it++){ for(var i=0;i<coins.length;i++) for(var j=i+1;j<coins.length;j++){ var a=coins[i], b=coins[j], dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy), md=a.r+b.r; if(d<md&&d>.001){ var o=(md-d)/2, nx=dx/d, ny=dy/d; a.x-=nx*o; a.y-=ny*o; b.x+=nx*o; b.y+=ny*o; a.vx-=nx*o*8; a.vy-=ny*o*8; b.vx+=nx*o*8; b.vy+=ny*o*8; } } coins.forEach(function(q){ if(q.x<q.r+6){ q.x=q.r+6; q.vx=Math.abs(q.vx)*.3; } if(q.x>W-q.r-6){ q.x=W-q.r-6; q.vx=-Math.abs(q.vx)*.3; } if(q.y-q.r<py+16){ q.y=py+16+q.r; } }); }
    for(var k=coins.length-1;k>=0;k--){ var q=coins[k]; if(q.y>SY+2){ coins.splice(k,1); pts+=q.v; fx.push({x:q.x,y:SY+20,t:0,v:q.v}); c.tone(q.v>1?1100:760,.1,'triangle',.12); c.tone(q.v>1?1400:960,.1,'triangle',.1,.07); c.setInfo('획득 '+pts+'점'); c.setStage(R,N,'동전 '+left+'개 · 획득 '+pts+'점'); } }
    if(left<=0&&!busy&&sinceDrop>3.2){ fin(); }
    fx.forEach(function(f){ f.t+=dt; }); fx=fx.filter(function(f){ return f.t<.8; });
    g.clearRect(0,0,W,H); var gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#3a2a5a'); gr.addColorStop(1,'#1a1228'); g.fillStyle=gr; g.fillRect(0,0,W,H); g.fillStyle='#d8b050'; g.fillRect(4,6,W-8,pyBase[R]-18); g.fillStyle='#9a7a30'; g.fillRect(4,py+4,W-8,16); g.fillStyle='#ffe27a'; g.fillRect(4,py+4,W-8,5); cvs.text('⬇ 여기를 눌러 떨어뜨리기',W/2,pyBase[R]/2-4,13,'#5a3a10'); g.fillStyle='#4a3a70'; g.fillRect(6,pyBase[R]-6,W-12,SY-pyBase[R]+10); g.fillStyle='#6a5a98'; g.fillRect(6,SY+2,W-12,10); g.fillStyle='#120a20'; g.fillRect(0,SY+12,W,H-SY-12); cvs.text('⬇ 받는 곳',W/2,SY+50,14,'#8a7ab0');
    coins.forEach(function(q){ circ(g,q.x,q.y,q.r,q.v>1?'#8ad8ff':'#f0c040',q.v>1?'#fff':'#a07a10',2); cvs.text(q.v>1?'💎':'',q.x,q.y+1,q.r*1.3); if(q.v===1) circ(g,q.x,q.y,q.r*.55,null,'#c89a20',1.5); });
    fx.forEach(function(f){ cvs.text('+'+f.v,f.x,f.y-f.t*40,20,'rgba(255,240,120,'+(1-f.t/.8)+')'); }); });
  fillShelf(); c.v3=function(){ return {W:W,H:H,SY:SY,py:py,mid:pyBase[Math.min(R,N-1)],coins:coins,fx:fx,left:left,pts:pts,cvs:cvs}; }; c.st.get=function(){ return {coins:coins,drop:function(x){ drop(x,10); },left:function(){ return left; },pts:function(){ return pts; },R:function(){ return R; }}; }; },
 fmt:function(v){ return v+'점'; }});
})();
