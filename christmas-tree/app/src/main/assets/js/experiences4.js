/* experiences4.js — 🍳 요리 · 🐴 말 솔질 · 🌾 맷돌. 점수·보상 없음. */
(function(){ if(!window.EXP) return;
var PI=Math.PI;
function fontKR(px,w){ return (w||'700')+' '+px+'px "Noto Sans KR","Noto Color Emoji",system-ui,sans-serif'; }
var AC=null; function tone(f,d,type,v){ try{ AC=AC||new (window.AudioContext||window.webkitAudioContext)(); if(AC.state==='suspended') AC.resume(); var o=AC.createOscillator(), g=AC.createGain(), t=AC.currentTime; o.type=type||'sine'; o.frequency.value=f; g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(v||0.25,t+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t+(d||2)); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+(d||2)+0.05); }catch(e){} }
function ov(title,bg,done){ var o=EXP.overlay(bg), cv=document.createElement('canvas'); cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none'; o.appendChild(cv);
  var S={g:cv.getContext('2d'),W:0,H:0,alive:true}; function fit(){ var d=Math.min(2,devicePixelRatio||1); S.W=innerWidth; S.H=innerHeight; cv.width=S.W*d; cv.height=S.H*d; S.g.setTransform(d,0,0,d,0,0); } fit(); addEventListener('resize',fit);
  var tp=document.createElement('div'); tp.style.cssText='position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);display:flex;align-items:center;gap:8px;pointer-events:none'; var tt=document.createElement('div'); tt.style.cssText='flex:1;color:#fff;font:700 15px system-ui;text-shadow:0 1px 6px #000'; tt.textContent=title; tp.appendChild(tt); o.appendChild(tp);
  S.close=function(){ S.alive=false; removeEventListener('resize',fit); try{ document.body.removeChild(o); }catch(e){} done(); }; var xb=EXP.btn('✕ 나가기','pointer-events:auto',S.close); tp.appendChild(xb);
  S.loop=function(fn){ var l=performance.now(); (function f(){ if(!S.alive) return; requestAnimationFrame(f); var n=performance.now(), dt=Math.min(0.1,(n-l)/1000); l=n; fn(dt,n/1000); })(); };
  S.down=function(fn){ cv.addEventListener('pointerdown',function(e){ fn(e.clientX,e.clientY); }); }; return S; }

EXP.reg({id:'cook',match:/^(inn|farmhouse|manor|farmstand|tlj|nm_hall|nightmarket.*)$/,label:'🍳 요리하기',open:function(done){
  var S=ov('🍳 요리 — 팬을 흔들고 재료를 눌러 넣어요','#3a2a22',done), g=S.g, items=[], t0=0, food=['🥚','🥓','🍄','🥕','🧅'], flip=0, msg='';
  S.down(function(x,y){ var W=S.W,H=S.H; if(y>H*0.7){ var i=Math.min(food.length-1,Math.floor(x/(W/food.length))); items.push({e:food[i],x:W/2+(Math.random()-0.5)*80,y:-20,vy:0,done:0,c:0}); tone(300+i*60,0.12,'triangle',0.2); } else { flip=0.6; items.forEach(function(it){ if(it.y>=H*0.46) it.vy=-420; }); tone(180,0.2,'square',0.1); } });
  S.loop(function(dt,t){ var W=S.W,H=S.H; g.fillStyle='#3a2a22'; g.fillRect(0,0,W,H); g.fillStyle='#2a2018'; g.fillRect(0,H*0.62,W,H); var px=W/2, py=H*0.5; flip=Math.max(0,flip-dt);
    g.save(); g.translate(px,py+10); g.rotate(-flip*0.25); g.fillStyle='#222'; g.beginPath(); g.ellipse(0,0,Math.min(W*0.32,180),34,0,0,6.3); g.fill(); g.fillStyle='#3a3a3a'; g.beginPath(); g.ellipse(0,-3,Math.min(W*0.3,170),28,0,0,6.3); g.fill(); g.fillStyle='#4a3020'; g.fillRect(Math.min(W*0.3,170),-8,110,16); g.restore();
    var fl=Math.min(W*0.3,170); items.forEach(function(it){ it.vy+=900*dt; it.y+=it.vy*dt; var fy=py-4; if(it.y>fy){ it.y=fy; it.vy=0; it.c=Math.min(1,it.c+dt*0.18); } if(it.y===fy&&Math.random()<0.05) tone(2000+Math.random()*800,0.04,"sawtooth",0.03); g.globalAlpha=1; g.font=fontKR(38,'400'); g.textAlign='center'; g.fillText(it.e,Math.max(px-fl+20,Math.min(px+fl-20,it.x)),it.y); if(it.c>0){ g.fillStyle='rgba(60,30,10,'+(it.c*0.5)+')'; g.fillRect(it.x-14,it.y-6,28,10); } });
    for(var i=0;i<6;i++){ var sy=py-50-((t*60+i*40)%140); g.fillStyle='rgba(255,255,255,'+(0.25*(1-((py-50-sy)/140)))+')'; g.beginPath(); g.arc(px-60+i*24+Math.sin(t*3+i)*8,sy,8,0,6.3); g.fill(); }
    food.forEach(function(e,i){ g.font=fontKR(40,'400'); g.textAlign='center'; g.fillText(e,(i+0.5)*W/food.length,H*0.88); });
    g.fillStyle='rgba(255,255,255,.7)'; g.font=fontKR(Math.min(16,W/22),'700'); g.fillText('아래 재료를 눌러 넣고, 위쪽을 눌러 뒤집어요  (재료 '+items.length+'개)',W/2,H*0.14); });
}});

EXP.reg({id:'horse',match:/^(stable|barn|farmhouse|farmstand|coop)$/,label:'🐴 말 솔질',open:function(done){
  var S=ov('🐴 말 솔질 — 쓰다듬듯 쓸어줘요','#4a6a3a',done), g=S.g, clean=0, lx=null, sp=[], tail=0;
  var cv=g.canvas; cv.addEventListener('pointermove',function(e){ if(e.pointerType==='mouse'&&e.buttons===0){ lx=null; return; } if(lx!==null){ var d=Math.abs(e.clientX-lx); clean=Math.min(1,clean+d*0.0006); if(Math.random()<0.2){ tone(90+Math.random()*30,0.1,'sawtooth',0.04); } if(Math.random()<0.4) sp.push({x:e.clientX,y:e.clientY,l:0}); } lx=e.clientX; }); cv.addEventListener('pointerup',function(){ lx=null; });
  S.loop(function(dt,t){ var W=S.W,H=S.H; var gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#8ac0e8'); gr.addColorStop(0.6,'#cfe8f0'); gr.addColorStop(0.6,'#5a8a3a'); gr.addColorStop(1,'#3a6a2a'); g.fillStyle=gr; g.fillRect(0,0,W,H);
    var cx=W/2, cy=H*0.55, s=Math.min(W,H)/520, br=Math.round(110+clean*50), col='rgb('+br+','+Math.round(60+clean*40)+','+Math.round(30+clean*15)+')'; tail=Math.sin(t*2)*0.1; g.save(); g.translate(cx,cy); g.scale(s,s);
    g.fillStyle=col; g.beginPath(); g.ellipse(0,0,170,80,0,0,6.3); g.fill(); [[-110,60],[-70,60],[80,60],[120,60]].forEach(function(l,i){ g.fillRect(l[0]-10,l[1],20,110+Math.sin(t*1.5+i)*2); g.fillStyle='#2a1a10'; g.fillRect(l[0]-11,l[1]+100,22,14); g.fillStyle=col; });
    g.beginPath(); g.moveTo(130,-40); g.lineTo(190,-120); g.lineTo(240,-100); g.lineTo(250,-60); g.lineTo(200,-40); g.lineTo(160,40); g.closePath(); g.fill(); g.fillStyle='#1a1008'; g.beginPath(); g.arc(215,-92,6,0,6.3); g.fill(); g.fillStyle='#2a1a10'; g.beginPath(); g.moveTo(150,-60); g.lineTo(190,-125); g.lineTo(175,-60); g.fill();
    g.save(); g.translate(-165,-20); g.rotate(tail); g.fillStyle='#2a1a10'; g.beginPath(); g.ellipse(-20,40,16,60,0.2,0,6.3); g.fill(); g.restore(); g.restore();
    sp=sp.filter(function(p){ p.l+=dt; return p.l<0.7; }); sp.forEach(function(p){ g.fillStyle='rgba(255,240,200,'+(0.8*(1-p.l/0.7))+')'; g.fillRect(p.x+(Math.random()-0.5)*20,p.y-p.l*40,3,3); });
    if(clean>=1&&!S.said){ S.said=1; tone(660,.3); tone(880,.4); } g.fillStyle='rgba(255,255,255,.9)'; g.font=fontKR(Math.min(20,W/18),'800'); g.textAlign='center'; g.fillText(clean>=1?'반짝반짝! 말이 기분 좋아해요 🐴':'좌우로 쓸어줘요 ('+Math.round(clean*100)+'%)',cx,H*0.14); });
}});

EXP.reg({id:'mill',match:/^(windmill|silo|coop|watertower|barn)$/,label:'🌾 맷돌 돌리기',open:function(done){
  var S=ov('🌾 맷돌 — 손잡이를 빙글빙글 돌려요','#6a5a44',done), g=S.g, ang=0, last=null, flour=0, grains=[];
  var cv=g.canvas; cv.addEventListener('pointermove',function(e){ if(e.pointerType==='mouse'&&e.buttons===0){ last=null; return; } var cx=S.W/2, cy=S.H*0.5, a=Math.atan2(e.clientY-cy,e.clientX-cx); if(last!==null){ var d=a-last; while(d>PI)d-=2*PI; while(d<-PI)d+=2*PI; ang+=d; flour=Math.min(1,flour+Math.abs(d)*0.004); if(Math.random()<0.3) tone(70+Math.random()*30,0.15,'sawtooth',0.05); } last=a; }); cv.addEventListener('pointerup',function(){ last=null; });
  S.loop(function(dt,t){ var W=S.W,H=S.H, cx=W/2, cy=H*0.5, r=Math.min(W,H)*0.28; g.fillStyle='#6a5a44'; g.fillRect(0,0,W,H);
    g.fillStyle='#e8dcc0'; g.beginPath(); g.ellipse(cx,cy+r*0.9,r*1.5*(0.5+flour*0.5),r*0.2,0,0,6.3); g.fill();
    g.fillStyle='#8a8a90'; g.beginPath(); g.ellipse(cx,cy+r*0.25,r*1.1,r*0.4,0,0,6.3); g.fill(); g.fillStyle='#a8a8ae'; g.beginPath(); g.ellipse(cx,cy,r*1.1,r*0.4,0,0,6.3); g.fill(); g.strokeStyle='#76767c'; g.lineWidth=2; for(var i=0;i<8;i++){ var a=ang*0.4+i*PI/4; g.beginPath(); g.moveTo(cx,cy); g.lineTo(cx+Math.cos(a)*r*1.0,cy+Math.sin(a)*r*0.36); g.stroke(); }
    var hx=cx+Math.cos(ang)*r*0.8, hy=cy+Math.sin(ang)*r*0.3; g.fillStyle='#5a3a22'; g.fillRect(hx-5,hy-60,10,60); g.beginPath(); g.arc(hx,hy-60,9,0,6.3); g.fill();
    if(Math.random()<0.3) grains.push({x:cx,y:cy-r*0.9,vy:0}); grains=grains.filter(function(p){ p.vy+=500*dt; p.y+=p.vy*dt; g.fillStyle='#e8c860'; g.fillRect(p.x,p.y,4,4); return p.y<cy; });
    g.fillStyle='rgba(255,255,255,.85)'; g.font=fontKR(Math.min(20,W/18),'800'); g.textAlign='center'; g.fillText(flour>=1?'고운 가루가 가득! 🌾':'원을 그리며 돌려요 ('+Math.round(flour*100)+'%)',cx,H*0.14); });
}});
})();
