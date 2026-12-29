/* experiences5.js — 🍢 어묵 꼬치 · 🔬 현미경 · 💎 수정 두드리기 · 🚄 차창 풍경. 점수·보상 없음. */
(function(){ if(!window.EXP) return;
var PI=Math.PI;
function fontKR(px,w){ return (w||'700')+' '+px+'px "Noto Sans KR",system-ui,sans-serif,"Noto Color Emoji"'; }
var AC=null; function tone(f,d,type,v){ try{ AC=AC||new (window.AudioContext||window.webkitAudioContext)(); if(AC.state==='suspended') AC.resume(); var o=AC.createOscillator(), g=AC.createGain(), t=AC.currentTime; o.type=type||'sine'; o.frequency.value=f; g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(v||0.25,t+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t+(d||2)); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+(d||2)+0.05); }catch(e){} }
function ov(title,bg,done){ var o=EXP.overlay(bg), cv=document.createElement('canvas'); cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none'; o.appendChild(cv);
  var S={g:cv.getContext('2d'),W:0,H:0,alive:true}; function fit(){ var d=Math.min(2,devicePixelRatio||1); S.W=innerWidth; S.H=innerHeight; cv.width=S.W*d; cv.height=S.H*d; S.g.setTransform(d,0,0,d,0,0); } fit(); addEventListener('resize',fit);
  var tp=document.createElement('div'); tp.style.cssText='position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);display:flex;align-items:center;gap:8px;pointer-events:none'; var tt=document.createElement('div'); tt.className='exT'; tt.style.cssText='flex:1;color:#fff;font:700 15px system-ui;word-break:keep-all;text-shadow:0 1px 6px #000'; tt.textContent=title; tp.appendChild(tt); o.appendChild(tp);
  S.close=function(){ S.alive=false; removeEventListener('resize',fit); try{ document.body.removeChild(o); }catch(e){} done(); }; var xb=EXP.btn('✕ 나가기','pointer-events:auto',S.close); tp.appendChild(xb);
  S.loop=function(fn){ var l=performance.now(); (function f(){ if(!S.alive) return; requestAnimationFrame(f); var n=performance.now(), dt=Math.min(0.1,(n-l)/1000); l=n; fn(dt,n/1000); })(); };
  S.down=function(fn){ cv.addEventListener('pointerdown',function(e){ fn(e.clientX,e.clientY); }); }; return S; }

EXP.reg({id:'skewer',match:/^(yeosu_pocha\d+.*|yeosu_market.*|nmstall.*)$/,label:'🍢 어묵 꼬치',open:function(done){
  var S=ov('🍢 어묵 꼬치 — 눌러서 뒤집으면 노릇노릇','#2a1a1a',done), g=S.g, sk=[0,0,0,0], steam=[];
  S.down(function(x,y){ var W=S.W,H=S.H; var i=Math.floor((x-W*0.15)/(W*0.7/4)); if(i>=0&&i<4&&y>H*0.3&&y<H*0.75){ sk[i]=Math.max(0,sk[i]-0.5); tone(500+i*80,0.1,'triangle',0.2); for(var k=0;k<6;k++) steam.push({x:x,y:y,vx:(Math.random()-0.5)*40,vy:-40-Math.random()*40,l:0}); } });
  S.loop(function(dt,t){ var W=S.W,H=S.H; g.fillStyle='#2a1a1a'; g.fillRect(0,0,W,H); g.fillStyle='#8a2a10'; g.fillRect(W*0.1,H*0.72,W*0.8,H*0.12); for(var i=0;i<24;i++){ g.fillStyle='rgba(255,'+Math.round(120+Math.sin(t*5+i)*60)+',30,.7)'; g.fillRect(W*0.1+i*(W*0.8/24),H*0.72+Math.sin(t*6+i*2)*5,W*0.8/26,H*0.12); }
    for(var j=0;j<4;j++){ sk[j]=Math.min(1.4,sk[j]+dt*0.12); var x=W*0.15+(j+0.5)*(W*0.7/4), c=sk[j]; g.strokeStyle='#b08a50'; g.lineWidth=4; g.beginPath(); g.moveTo(x,H*0.28); g.lineTo(x,H*0.72); g.stroke(); for(var k=0;k<3;k++){ var r=Math.round(220-c*120), gg=Math.round(190-c*130), bb=Math.round(150-c*110); g.fillStyle='rgb('+r+','+gg+','+bb+')'; g.beginPath(); g.ellipse(x,H*0.38+k*H*0.1,26,H*0.04,0,0,6.3); g.fill(); } g.fillStyle='rgba(255,255,255,.8)'; g.font=fontKR(13,'700'); g.textAlign='center'; g.fillText(c<0.35?'생':c<0.9?'맛있게 익음!':'너무 탔어요',x,H*0.9); }
    steam=steam.filter(function(s){ s.l+=dt; s.x+=s.vx*dt; s.y+=s.vy*dt; g.fillStyle='rgba(255,255,255,'+(0.4*(1-s.l/1))+')'; g.beginPath(); g.arc(s.x,s.y,5,0,6.3); g.fill(); return s.l<1; });
    g.fillStyle='rgba(255,255,255,.8)'; g.font=fontKR(Math.min(16,W/22),'700'); g.textAlign='center'; g.fillText('꼬치를 눌러 뒤집어요 · 타기 전에!',W/2,H*0.14); });
}});

EXP.reg({id:'micro',match:/^(lab.*|dx_sci.*|pharmacy|dx_herb.*)$/,label:'🔬 현미경',open:function(done){
  var S=ov('🔬 현미경 — 끌어서 슬라이드 이동, 아래 버튼으로 배율','#101418',done), g=S.g, ox=0, oy=0, zoom=1, cells=[]; for(var i=0;i<60;i++) cells.push({x:Math.random()*800-400,y:Math.random()*800-400,r:14+Math.random()*26,h:Math.random()*360,ph:Math.random()*6,k:(Math.random()*3)|0});
  var lx=null,ly=null; var cv=g.canvas; cv.addEventListener('pointerdown',function(e){ lx=e.clientX; ly=e.clientY; }); cv.addEventListener('pointermove',function(e){ if(lx===null) return; ox+=(e.clientX-lx)/zoom; oy+=(e.clientY-ly)/zoom; lx=e.clientX; ly=e.clientY; }); cv.addEventListener('pointerup',function(){ lx=null; });
  var bw=document.createElement('div'); bw.style.cssText='position:absolute;bottom:20px;left:0;right:0;display:flex;gap:8px;justify-content:center'; [['×1',1],['×4',4],['×10',10]].forEach(function(z){ bw.appendChild(EXP.btn(z[0],null,function(){ zoom=z[1]; tone(300+z[1]*30,0.1,'square',0.1); })); }); cv.parentNode.appendChild(bw);
  S.loop(function(dt,t){ var W=S.W,H=S.H, R=Math.min(W,H)*0.42; g.fillStyle='#101418'; g.fillRect(0,0,W,H); g.save(); g.beginPath(); g.arc(W/2,H/2,R,0,6.3); g.clip(); g.fillStyle='#e8efe0'; g.fillRect(0,0,W,H);
    cells.forEach(function(c){ var x=W/2+(c.x+ox)*zoom*0.6, y=H/2+(c.y+oy)*zoom*0.6, r=c.r*zoom*0.6*(1+Math.sin(t*2+c.ph)*0.05); g.fillStyle='hsla('+c.h+',50%,65%,.5)'; g.strokeStyle='hsla('+c.h+',60%,35%,.8)'; g.lineWidth=2; g.beginPath(); if(c.k===0) g.arc(x,y,r,0,6.3); else if(c.k===1) g.ellipse(x,y,r*1.6,r*0.7,c.ph,0,6.3); else g.rect(x-r,y-r,r*2,r*2); g.fill(); g.stroke(); if(zoom>=4){ g.fillStyle='hsla('+c.h+',60%,30%,.8)'; g.beginPath(); g.arc(x,y,r*0.3,0,6.3); g.fill(); } });
    g.restore(); g.strokeStyle='#444'; g.lineWidth=14; g.beginPath(); g.arc(W/2,H/2,R,0,6.3); g.stroke(); g.fillStyle='rgba(255,255,255,.7)'; g.font=fontKR(Math.min(16,W/22),'700'); g.textAlign='center'; g.fillText('배율 ×'+zoom,W/2,H*0.08+20); });
}});

EXP.reg({id:'crystal',match:/^(cave_crystal.*|cave_mine.*|dx_mushroom.*)$/,label:'💎 수정 두드리기',open:function(done){
  var S=ov('💎 수정 — 눌러서 소리를 내요','#0a0a1a',done), g=S.g, cr=[], glow=[]; for(var i=0;i<8;i++) cr.push({f:[262,294,330,392,440,523,587,659][i],h:200+i*18});
  S.down(function(x,y){ var W=S.W,H=S.H, i=Math.floor((x-W*0.08)/(W*0.84/8)); if(i>=0&&i<8&&y>H*0.2){ tone(cr[i].f*2,2,'sine',0.25); tone(cr[i].f*3,1.5,'sine',0.08); glow[i]=1; } });
  S.loop(function(dt,t){ var W=S.W,H=S.H; g.fillStyle='#0a0a1a'; g.fillRect(0,0,W,H); for(var i=0;i<8;i++){ var cx=W*0.08+(i+0.5)*(W*0.84/8), h=H*(0.3+0.25*Math.sin(i*1.7+1)*0.5+0.1), a=glow[i]||0; glow[i]=Math.max(0,a-dt*0.7); var base=H*0.85; g.fillStyle='hsl('+cr[i].h+',70%,'+(40+a*30)+'%)'; g.beginPath(); g.moveTo(cx-W*0.035,base); g.lineTo(cx-W*0.02,base-h); g.lineTo(cx,base-h-30); g.lineTo(cx+W*0.02,base-h); g.lineTo(cx+W*0.035,base); g.closePath(); g.fill(); if(a>0){ g.fillStyle='hsla('+cr[i].h+',90%,70%,'+(a*0.4)+')'; g.beginPath(); g.arc(cx,base-h*0.6,60*a+20,0,6.3); g.fill(); } }
    g.fillStyle='rgba(255,255,255,.7)'; g.font=fontKR(Math.min(16,W/22),'700'); g.textAlign='center'; g.fillText('수정마다 다른 음이 울려요',W/2,H*0.14); });
}});

EXP.reg({id:'train',match:/^(ktx_to_.*|bus|busstop2?|taxi\d|srt)$/,label:'🚄 차창 풍경',open:function(done){
  var S=ov('🚄 차창 밖 풍경 — 좌우로 끌면 속도 조절','#a8d4f0',done), g=S.g, off=0, spd=120, lx=null, hills=[]; for(var i=0;i<14;i++) hills.push({x:i*180,h:60+Math.random()*90,c:(Math.random()*40)|0});
  var cv=g.canvas; cv.addEventListener('pointerdown',function(e){ lx=e.clientX; }); cv.addEventListener('pointermove',function(e){ if(lx===null) return; spd=Math.max(0,Math.min(900,spd+(e.clientX-lx)*1.5)); lx=e.clientX; }); cv.addEventListener('pointerup',function(){ lx=null; });
  S.loop(function(dt,t){ var W=S.W,H=S.H; off+=spd*dt; var gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#78b8f0'); gr.addColorStop(0.65,'#d8ecf8'); g.fillStyle=gr; g.fillRect(0,0,W,H);
    g.fillStyle='#fff'; for(var c=0;c<5;c++){ var cx=((c*300-off*0.05)%(W+200)+W+200)%(W+200)-100; g.beginPath(); g.ellipse(cx,H*0.15+c*14,70,22,0,0,6.3); g.fill(); }
    function layer(par,col,hs,y){ g.fillStyle=col; var tot=14*180; for(var i=0;i<14;i++){ var x=((hills[i].x-off*par)%tot+tot)%tot-180; g.beginPath(); g.moveTo(x-120,y); g.quadraticCurveTo(x+90,y-hills[i].h*hs,x+300,y); g.fill(); } }
    layer(0.2,'#7aa8a0',1.4,H*0.65); layer(0.5,'#5a9a60',1,H*0.72); g.fillStyle='#4a8a4a'; g.fillRect(0,H*0.72,W,H*0.28);
    for(var p=0;p<20;p++){ var px=((p*120-off*1.4)%(W+100)+W+100)%(W+100)-50; g.fillStyle='#4a3a2a'; g.fillRect(px,H*0.62,5,H*0.13); }
    g.strokeStyle='#333'; g.lineWidth=3; g.beginPath(); g.moveTo(0,H*0.64); for(var q=0;q<=W;q+=20) g.lineTo(q,H*0.64+Math.sin(q*0.01+off*0.002)*4); g.stroke();
    g.strokeStyle='#2a2a30'; g.lineWidth=40; g.strokeRect(10,10,W-20,H-20); g.fillStyle='rgba(255,255,255,.75)'; g.font=fontKR(Math.min(16,W/22),'700'); g.textAlign='center'; g.fillText('시속 '+Math.round(spd*0.5)+' km  (좌우로 끌어 속도 조절)',W/2,H*0.14); });
}});

EXP.reg({id:'skyview',match:/^(dsr_.*|cjtower|dx_cablecar|yeosu_cable.*|yeosu_view.*|yeosu_expo|balloon|dx_pavilion|dx_southgate)$/,label:'🏙️ 전망 보기',open:function(done){
  var S=ov('🏙️ 전망 — 끌어서 둘러보고, 위아래로 시간대 변경','#101830',done), g=S.g, yaw=0, tod=0.5, lx=null, ly=null, bl=[], lights=[]; for(var i=0;i<60;i++) bl.push({x:i*70,w:40+Math.random()*50,h:60+Math.random()*200,s:Math.random()});
  var cv=g.canvas; cv.addEventListener('pointerdown',function(e){ lx=e.clientX; ly=e.clientY; }); cv.addEventListener('pointermove',function(e){ if(lx===null) return; yaw+=(e.clientX-lx); tod=Math.max(0,Math.min(1,tod-(e.clientY-ly)*0.002)); lx=e.clientX; ly=e.clientY; }); cv.addEventListener('pointerup',function(){ lx=null; });
  S.loop(function(dt,t){ var W=S.W,H=S.H, n=1-Math.abs(tod-0.5)*2; var d=Math.max(0,Math.min(1,tod<0.5?tod*2:2-tod*2)); var sky=g.createLinearGradient(0,0,0,H); var k=tod; var c1=k<0.25?'#0a1030':k<0.45?'#f08a50':k<0.75?'#7ac0f0':'#0a1030'; var c2=k<0.25?'#1a2a50':k<0.45?'#ffd090':k<0.75?'#d8eefc':'#1a2a50'; sky.addColorStop(0,c1); sky.addColorStop(1,c2); g.fillStyle=sky; g.fillRect(0,0,W,H);
    var dark=(k<0.25||k>0.75); if(dark){ g.fillStyle='#fff'; for(var s=0;s<50;s++) g.fillRect((s*97+yaw*0.1)%W,(s*53)%(H*0.5),2,2); }
    var tot=60*70; for(var l=0;l<3;l++){ var par=0.5+l*0.4, col=dark?'rgb('+(14+l*8)+','+(18+l*8)+','+(40+l*10)+')':'rgb('+(110+l*30)+','+(130+l*28)+','+(160+l*20)+')'; for(var i=0;i<60;i++){ var b=bl[(i+l*7)%60], x=(((b.x*(1+l*0.3))+yaw*par)%tot+tot)%tot-100, h=b.h*(0.6+l*0.35), y=H*0.88-l*H*0.04-h; g.fillStyle=col; g.fillRect(x,y,b.w,h+H); if(dark&&l>0){ g.fillStyle='rgba(255,220,120,.8)'; for(var w=0;w<h/22;w++) if(((i*7+w*13)%5)>1) g.fillRect(x+6+((w*17)%Math.max(8,b.w-14)),y+8+w*20,4,6); } } }
    g.fillStyle='rgba(255,255,255,.8)'; g.font=fontKR(Math.min(16,W/22),'700'); g.textAlign='center'; g.fillText((k<0.25?'🌙 밤':k<0.45?'🌇 노을':k<0.75?'☀️ 낮':'🌙 밤')+' · 끌어서 돌아보기',W/2,H*0.14); });
}});
})();
