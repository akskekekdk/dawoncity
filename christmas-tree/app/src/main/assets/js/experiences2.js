/* experiences2.js — 건물별 체험 모음 (experiences.js 의 EXP.reg 사용). 점수·보상 없는 그냥 해 보는 체험.
 *  🎹 피아노(음악당·교회·학교·학생회관)  🔥 캠프파이어 마시멜로(캠프·텐트·산장)  ☕ 라떼 아트(카페)  🎂 케이크 꾸미기(빵집)
 *  💐 꽃다발(꽃집)  🐠 수족관 구경(수족관·해저터널)
 */
(function(){
if(!window.EXP) return;
var PI=Math.PI;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function fontKR(px,w){ return (w||'700')+' '+px+'px "Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic","Noto Color Emoji",system-ui,sans-serif'; }
function canvasOverlay(bg,title,onDone){
  var o=EXP.overlay(bg), cv=document.createElement('canvas'); cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none'; o.appendChild(cv);
  var S={o:o,cv:cv,g:cv.getContext('2d'),W:0,H:0,alive:true,dpr:Math.min(2,window.devicePixelRatio||1)};
  function fit(){ S.W=window.innerWidth; S.H=window.innerHeight; cv.width=S.W*S.dpr; cv.height=S.H*S.dpr; S.g.setTransform(S.dpr,0,0,S.dpr,0,0); if(S.onResize) S.onResize(); } fit(); window.addEventListener('resize',fit);
  var top=document.createElement('div'); top.style.cssText='position:absolute;left:0;right:0;top:0;display:flex;gap:8px;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 0;pointer-events:none';
  var t=document.createElement('div'); t.style.cssText='flex:1;color:#fff;font:700 15px system-ui;text-shadow:0 1px 6px #000'; t.textContent=title; top.appendChild(t);
  var x=EXP.btn('✕ 나가기','pointer-events:auto',function(){ S.close(); }); top.appendChild(x); o.appendChild(top);
  var bar=document.createElement('div'); bar.style.cssText='position:absolute;left:0;right:0;bottom:0;display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:center;padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 12px)'; o.appendChild(bar);
  S.bar=bar; S.title=t;
  S.close=function(){ if(!S.alive) return; S.alive=false; window.removeEventListener('resize',fit); if(S.onClose) S.onClose(); try{ document.body.removeChild(o); }catch(e){} onDone(); };
  S.loop=function(fn){ var l=performance.now(); (function f(){ if(!S.alive) return; requestAnimationFrame(f); var n=performance.now(), dt=Math.min(0.1,(n-l)/1000); l=n; fn(dt,n/1000); })(); };
  S.pointer=function(down,move,up){ var d=false; cv.addEventListener('pointerdown',function(e){ d=true; try{ cv.setPointerCapture(e.pointerId); }catch(er){} down&&down(e.clientX,e.clientY,e); }); cv.addEventListener('pointermove',function(e){ move&&move(e.clientX,e.clientY,d,e); }); function u(e){ if(d){ d=false; up&&up(e.clientX,e.clientY,e); } } cv.addEventListener('pointerup',u); cv.addEventListener('pointercancel',u); };
  return S; }
var AC=null; function audio(){ if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } if(AC&&AC.state==='suspended') AC.resume(); return AC; }
function tone(freq,dur,type,vol){ var a=audio(); if(!a) return; var o=a.createOscillator(), g=a.createGain(); o.type=type||'triangle'; o.frequency.value=freq; var t=a.currentTime; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol||0.3,t+0.01); g.gain.exponentialRampToValueAtTime(0.001,t+(dur||0.9)); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t+(dur||0.9)+0.05); }

/* ═════════ 🎹 피아노 ═════════ */
EXP.reg({id:'piano',match:/^(dongtan_music.*|church|school|studentunion|skkuhall|dx_clubs.*|nm_hall)$/,label:'🎹 피아노 치기',open:function(done){
  var S=canvasOverlay('linear-gradient(#1a1030,#3a2050)','🎹 피아노 — 건반을 눌러 보세요',done), g=S.g;
  var WH=[0,2,4,5,7,9,11,12,14,16,17,19,21,23], BL={0:1,1:3,3:6,4:8,5:10,7:13,8:15,10:18,11:20,12:22};   // 흰건반 반음 번호
  var NOTE=['도','레','미','파','솔','라','시','도','레','미','파','솔','라','시'], pressed={}, sparks=[], hist=[];
  function freq(semi){ return 261.63*Math.pow(2,semi/12); }
  var keys=[]; function layout(){ keys=[]; var w=S.W/14, h=Math.min(S.H*0.55,300), y=S.H-h-60; WH.forEach(function(s,i){ keys.push({x:i*w,y:y,w:w,h:h,s:s,black:false,n:NOTE[i]}); });
    [[0,1],[1,3],[3,6],[4,8],[5,10],[7,13],[8,15],[10,18],[11,20],[12,22]].forEach(function(b){ var i=b[0]; keys.push({x:(i+1)*w-w*0.3,y:y,w:w*0.6,h:h*0.6,s:b[1],black:true}); }); }
  S.onResize=layout; layout();
  function hit(px,py){ for(var i=keys.length-1;i>=0;i--){ var k=keys[i]; if(k.black&&px>=k.x&&px<=k.x+k.w&&py>=k.y&&py<=k.y+k.h) return k; } for(i=0;i<keys.length;i++){ k=keys[i]; if(!k.black&&px>=k.x&&px<=k.x+k.w&&py>=k.y&&py<=k.y+k.h) return k; } return null; }
  var last=null; function play(k){ if(!k||last===k) return; last=k; tone(freq(k.s),1.2,'triangle',0.32); tone(freq(k.s)*2,0.6,'sine',0.08); pressed[k.s]=1; sparks.push({x:k.x+k.w/2,y:k.y,t:0,c:'hsl('+(k.s*17%360)+',90%,70%)',s:k.s}); hist.push(k.n||'♯'); if(hist.length>14) hist.shift(); }
  S.pointer(function(x,y){ play(hit(x,y)); },function(x,y,d){ if(d) play(hit(x,y)); },function(){ last=null; pressed={}; });
  // 간단 곡 연주 버튼
  var SONGS={'반짝반짝 작은 별':[0,0,7,7,9,9,7,5,5,4,4,2,2,0],'학교 종이 땡땡땡':[7,7,9,9,7,7,4,7,7,4,4,2,7,7,9,9,7,7,4,7,5,4,2,0],'비행기':[4,2,0,2,4,4,4,2,2,2,4,7,7]};
  Object.keys(SONGS).forEach(function(n){ S.bar.appendChild(EXP.btn('♪ '+n,null,function(){ var seq=SONGS[n], i=0; (function nx(){ if(!S.alive||i>=seq.length) return; var s=seq[i++]; var k=keys.filter(function(k){ return !k.black&&k.s===s; })[0]; last=null; play(k); setTimeout(function(){ last=null; pressed={}; nx(); },380); })(); })); });
  S.loop(function(dt,t){ var W=S.W,H=S.H; var gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#1a1030'); gr.addColorStop(1,'#3a2050'); g.fillStyle=gr; g.fillRect(0,0,W,H);
    g.fillStyle='rgba(255,255,255,.75)'; g.font=fontKR(22,'800'); g.textAlign='center'; g.fillText(hist.join(' '),W/2,H*0.2);
    for(var i=sparks.length-1;i>=0;i--){ var p=sparks[i]; p.t+=dt; if(p.t>1.4){ sparks.splice(i,1); continue; } g.fillStyle=p.c; g.globalAlpha=1-p.t/1.4; g.font=fontKR(30+p.t*10,'700'); g.fillText('♪',p.x+Math.sin(p.t*4+p.s)*14,p.y-20-p.t*180); g.globalAlpha=1; }
    keys.filter(function(k){ return !k.black; }).forEach(function(k){ g.fillStyle=pressed[k.s]?'#ffe9a8':'#fffdf6'; g.fillRect(k.x+1,k.y,k.w-2,k.h); g.strokeStyle='#8a7a6a'; g.strokeRect(k.x+1,k.y,k.w-2,k.h); g.fillStyle='#7a6a5a'; g.font=fontKR(Math.min(18,k.w*0.4),'700'); g.fillText(k.n,k.x+k.w/2,k.y+k.h-14); });
    keys.filter(function(k){ return k.black; }).forEach(function(k){ g.fillStyle=pressed[k.s]?'#7a5ad0':'#1a1a24'; g.fillRect(k.x,k.y,k.w,k.h); g.fillStyle='rgba(255,255,255,.12)'; g.fillRect(k.x+3,k.y,k.w*0.2,k.h-10); }); });
}});

/* ═════════ 🔥 캠프파이어 + 마시멜로 ═════════ */
EXP.reg({id:'campfire',match:/^(camp|tent\d+|lodge|dx_lodge|dx_ranger)$/,label:'🔥 모닥불 마시멜로',open:function(done){
  var S=canvasOverlay('#070a18','🔥 모닥불 — 손가락으로 마시멜로 꼬치를 불 가까이로',done), g=S.g, stick={x:0,y:0}, heat=0, parts=[], stars=[], sm=0, msg='', msgT=0;
  var R=Math.random; for(var i=0;i<90;i++) stars.push([R(),R()*0.55,R()*1.6+0.3,R()*6]);
  S.pointer(function(x,y){ stick.x=x; stick.y=y; },function(x,y,d){ stick.x=x; stick.y=y; },function(){});
  stick.x=window.innerWidth*0.72; stick.y=window.innerHeight*0.45;
  S.bar.appendChild(EXP.btn('새 마시멜로',null,function(){ heat=0; msg='새 마시멜로!'; msgT=2; }));
  S.bar.appendChild(EXP.btn('🎵 기타 한 곡',null,function(){ [0,4,7,12,7,4,0,4,7,12].forEach(function(s,i){ setTimeout(function(){ tone(196*Math.pow(2,s/12),1.0,'sawtooth',0.12); },i*260); }); }));
  S.loop(function(dt,t){ var W=S.W,H=S.H, fx=W*0.4, fy=H*0.74;
    var gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#04061a'); gr.addColorStop(0.7,'#161a3a'); gr.addColorStop(1,'#1a1a1e'); g.fillStyle=gr; g.fillRect(0,0,W,H);
    stars.forEach(function(s){ g.fillStyle='rgba(255,255,255,'+(0.5+0.4*Math.sin(t*2+s[3]))+')'; g.fillRect(s[0]*W,s[1]*H,s[2],s[2]); });
    g.fillStyle='#0a0f1a'; g.beginPath(); g.moveTo(0,H*0.7); for(var x=0;x<=W;x+=40) g.lineTo(x,H*0.68+Math.sin(x*0.013)*18); g.lineTo(W,H); g.lineTo(0,H); g.fill();
    g.strokeStyle='#5a3a22'; g.lineWidth=14; g.lineCap='round'; [[-60,28],[60,28],[-35,16],[35,16]].forEach(function(l){ g.beginPath(); g.moveTo(fx+l[0],fy+l[1]); g.lineTo(fx-l[0]*0.2,fy-4); g.stroke(); });
    // 불꽃
    for(var k=0;k<5;k++) parts.push({x:fx+(R()-0.5)*70,y:fy,vx:(R()-0.5)*22,vy:-(80+R()*120),life:0,max:0.6+R()*0.7,r:10+R()*16});
    for(k=parts.length-1;k>=0;k--){ var p=parts[k]; p.life+=dt; if(p.life>p.max){ parts.splice(k,1); continue; } p.x+=p.vx*dt; p.y+=p.vy*dt; var u=p.life/p.max; g.fillStyle='rgba('+(255)+','+(Math.round(200-u*140))+','+(Math.round(60-u*50))+','+(0.6*(1-u))+')'; g.beginPath(); g.arc(p.x,p.y,p.r*(1-u*0.7),0,6.3); g.fill(); }
    var gl=g.createRadialGradient(fx,fy,10,fx,fy,260); gl.addColorStop(0,'rgba(255,160,60,.35)'); gl.addColorStop(1,'rgba(255,160,60,0)'); g.fillStyle=gl; g.fillRect(0,0,W,H);
    // 꼬치
    var dist=Math.hypot(stick.x-fx,stick.y-(fy-40)); var near=clamp(1-dist/170,0,1); heat=clamp(heat+near*dt*0.22-0.01*dt,0,1.4);
    var sx=W+40, sy=H*0.95; g.strokeStyle='#8a6a44'; g.lineWidth=5; g.beginPath(); g.moveTo(sx,sy); g.lineTo(stick.x,stick.y); g.stroke();
    var col=heat<0.35?[255,252,240]:heat<0.7?[240,210,150]:heat<1?[170,110,50]:[40,30,26]; g.fillStyle='rgb('+col+')'; g.beginPath(); g.ellipse(stick.x,stick.y,26,20,0.3,0,6.3); g.fill(); g.fillStyle='rgba(255,255,255,.25)'; g.fillRect(stick.x-12,stick.y-12,10,5);
    if(heat>=1&&!S.burnt){ S.burnt=1; msg='앗, 탔다! 😅'; msgT=2.5; } if(heat<0.9) S.burnt=0; if(heat>0.45&&heat<0.9&&!S.ready){ S.ready=1; msg='노릇노릇! 먹어도 돼요 😋'; msgT=2.5; } if(heat<0.4) S.ready=0;
    if(msgT>0){ msgT-=dt; g.fillStyle='#fff'; g.font=fontKR(24,'800'); g.textAlign='center'; g.fillText(msg,W/2,H*0.2); }
    g.fillStyle='rgba(255,255,255,.55)'; g.font=fontKR(14,'600'); g.textAlign='center'; g.fillText('불에 너무 오래 대면 타요',W/2,H*0.28); });
}});

/* ═════════ ☕ 라떼 아트 / 🎂 케이크 꾸미기 ═════════ */
EXP.reg({id:'latte',match:/^(cafe|corecafe|beachcafe|cjcafe|tlj|dongtan_cafe.*|yeosu_cafe|dx_cafe|dx_tea|teahouse)$/,label:'☕ 라떼 아트',open:function(done){
  var S=canvasOverlay('#3a2418','☕ 라떼 아트 — 손가락으로 우유를 부어 그려 보세요',done), g=S.g, pts=[], cur=0, last=null, col='#fff8ec';
  S.pointer(function(x,y){ last=[x,y]; },function(x,y,d){ if(!d||!last) return; var dx=x-last[0], dy=y-last[1], l=Math.hypot(dx,dy); if(l<2) return; pts.push([last[0],last[1],x,y]); last=[x,y]; },function(){ last=null; });
  S.bar.appendChild(EXP.btn('🤍 우유',null,function(){ col='#fff8ec'; })); S.bar.appendChild(EXP.btn('🍫 초코',null,function(){ col='#5a2a14'; })); S.bar.appendChild(EXP.btn('🍓 딸기',null,function(){ col='#f0a0b0'; }));
  S.bar.appendChild(EXP.btn('지우기',null,function(){ pts=[]; })); S.bar.appendChild(EXP.btn('♥ 하트',null,function(){ var cx=S.W/2, cy=S.H/2-10, r=Math.min(S.W,S.H)*0.12; for(var i=0;i<60;i++){ var a=i/60*PI*2, a2=(i+1)/60*PI*2; function hp(t){ return [16*Math.pow(Math.sin(t),3), -(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))]; } var p1=hp(a), p2=hp(a2); pts.push([cx+p1[0]*r/16,cy+p1[1]*r/16,cx+p2[0]*r/16,cy+p2[1]*r/16,col]); } }));
  S.loop(function(dt,t){ var W=S.W,H=S.H, cx=W/2, cy=H/2-10, R=Math.min(W,H)*0.36; g.fillStyle='#3a2418'; g.fillRect(0,0,W,H);
    g.fillStyle='#e8dcc8'; g.beginPath(); g.ellipse(cx,cy+8,R*1.18,R*1.05,0,0,6.3); g.fill(); g.fillStyle='#fffaf0'; g.beginPath(); g.ellipse(cx,cy,R*1.1,R*0.98,0,0,6.3); g.fill();
    var cf=g.createRadialGradient(cx,cy,R*0.1,cx,cy,R); cf.addColorStop(0,'#c07a40'); cf.addColorStop(1,'#7a4a24'); g.fillStyle=cf; g.beginPath(); g.arc(cx,cy,R,0,6.3); g.fill();
    g.save(); g.beginPath(); g.arc(cx,cy,R,0,6.3); g.clip(); g.lineCap='round'; pts.forEach(function(p){ g.strokeStyle=p[4]||col; g.lineWidth=18; g.globalAlpha=0.85; g.beginPath(); g.moveTo(p[0],p[1]); g.lineTo(p[2],p[3]); g.stroke(); if(!p[4]) p[4]=col; }); g.restore(); g.globalAlpha=1;
    g.fillStyle='rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(cx-R*0.45,cy-R*0.5,R*0.25,R*0.1,-0.6,0,6.3); g.fill();
    g.fillStyle='rgba(255,255,255,.5)'; g.font=fontKR(15,'600'); g.textAlign='center'; g.fillText('찻잔 안에 그려 보세요',cx,H*0.12); });
}});
EXP.reg({id:'cake',match:/^(bakery|dongtan_bakery|tlj)$/,label:'🎂 케이크 꾸미기',open:function(done){
  var S=canvasOverlay('#4a2a38','🎂 케이크 꾸미기 — 고르고 케이크 위를 탭하세요',done), g=S.g, items=[], sel='🍓', pal=['🍓','🍒','🍫','🍬','⭐','🌸','🕯️','🍋','🫐','❤️'], cake='#fff1e0';
  pal.forEach(function(e){ S.bar.appendChild(EXP.btn(e,'font-size:22px;padding:4px 10px',function(){ sel=e; })); });
  S.bar.appendChild(EXP.btn('🍰 바닐라',null,function(){ cake='#fff1e0'; })); S.bar.appendChild(EXP.btn('🍫 초코',null,function(){ cake='#7a4a30'; })); S.bar.appendChild(EXP.btn('🍓 딸기',null,function(){ cake='#f6b8c4'; })); S.bar.appendChild(EXP.btn('되돌리기',null,function(){ items.pop(); }));
  S.pointer(function(x,y){ var W=S.W,H=S.H, cx=W/2, cy=H*0.5, rx=Math.min(W*0.4,300), ry=rx*0.38; if(((x-cx)/rx)*((x-cx)/rx)+((y-(cy-60))/(ry*1.1))*((y-(cy-60))/(ry*1.1))<1.1) items.push({e:sel,x:x,y:y,s:0}); },null,null);
  S.loop(function(dt,t){ var W=S.W,H=S.H, cx=W/2, cy=H*0.5, rx=Math.min(W*0.4,300), ry=rx*0.38; g.fillStyle='#4a2a38'; g.fillRect(0,0,W,H);
    g.fillStyle='#d8c0b0'; g.beginPath(); g.ellipse(cx,cy+120,rx*1.3,ry*1.1,0,0,6.3); g.fill();
    g.fillStyle=cake; g.fillRect(cx-rx,cy-60,rx*2,150); g.beginPath(); g.ellipse(cx,cy+90,rx,ry,0,0,PI); g.fill(); g.fillStyle='rgba(0,0,0,.08)'; g.fillRect(cx-rx,cy+20,rx*2,12);
    g.fillStyle=cake; g.beginPath(); g.ellipse(cx,cy-60,rx,ry,0,0,6.3); g.fill(); g.fillStyle='rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(cx,cy-60,rx*0.9,ry*0.85,0,0,6.3); g.fill();
    g.fillStyle='rgba(255,255,255,.9)'; for(var i=0;i<16;i++){ var a=i/16*PI+0.1; g.beginPath(); g.arc(cx+Math.cos(a)*rx*0.98,cy-60+Math.sin(a)*ry*0.98+4,16,0,6.3); g.fill(); }
    items.forEach(function(it){ it.s=Math.min(1,it.s+dt*6); g.font=fontKR(36*it.s+4,'400'); g.textAlign='center'; g.textBaseline='middle'; g.fillText(it.e,it.x,it.y); }); g.textBaseline='alphabetic';
    g.fillStyle='rgba(255,255,255,.6)'; g.font=fontKR(15,'600'); g.textAlign='center'; g.fillText('아래에서 장식을 고르고 케이크를 눌러요',cx,H*0.14); });
}});

/* ═════════ 💐 꽃다발 ═════════ */
EXP.reg({id:'bouquet',match:/^(flower|farmstand|dongtan_garden|greenhouse)$/,label:'💐 꽃다발 만들기',open:function(done){
  var S=canvasOverlay('#d8e8d0','💐 꽃다발 — 꽃을 골라 한 송이씩 꽂아요',done), g=S.g, fl=[], sel='🌷', pal=['🌷','🌹','🌻','🌼','🌸','💮','🪻','🌿'], paper='#f6d8e0';
  pal.forEach(function(e){ S.bar.appendChild(EXP.btn(e,'font-size:22px;padding:4px 10px',function(){ sel=e; if(fl.length<22) fl.push({e:e,a:(Math.random()-0.5)*1.5,l:0.55+Math.random()*0.35,s:0,r:Math.random()}); })); });
  S.bar.appendChild(EXP.btn('포장지',null,function(){ paper=['#f6d8e0','#d8e8f6','#fff2c8','#d8f0d8','#e8d8f6'][(Math.random()*5)|0]; })); S.bar.appendChild(EXP.btn('비우기',null,function(){ fl=[]; }));
  S.loop(function(dt,t){ var W=S.W,H=S.H, cx=W/2, by=H*0.72; g.fillStyle='#d8e8d0'; g.fillRect(0,0,W,H); g.fillStyle='#c0d8b8'; g.fillRect(0,H*0.82,W,H);
    var len=Math.min(H*0.42,300); fl.sort(function(a,b){ return a.a-b.a; });
    fl.forEach(function(f,i){ f.s=Math.min(1,f.s+dt*4); var x=cx+Math.sin(f.a)*len*f.l*1.1+Math.sin(t*1.5+f.r*9)*2, y=by-Math.cos(f.a)*len*f.l*f.s; g.strokeStyle='#4a8a48'; g.lineWidth=4; g.beginPath(); g.moveTo(cx,by+20); g.lineTo(x,y); g.stroke(); g.font=fontKR(50,'400'); g.textAlign='center'; g.textBaseline='middle'; g.fillText(f.e,x,y); });
    g.textBaseline='alphabetic';
    g.fillStyle=paper; g.beginPath(); g.moveTo(cx-90,by-30); g.lineTo(cx+90,by-30); g.lineTo(cx+40,by+120); g.lineTo(cx-40,by+120); g.closePath(); g.fill(); g.strokeStyle='rgba(0,0,0,.08)'; g.lineWidth=2; g.stroke();
    g.fillStyle='#e85a7a'; g.beginPath(); g.moveTo(cx,by+30); g.lineTo(cx-34,by+10); g.lineTo(cx-34,by+50); g.closePath(); g.fill(); g.beginPath(); g.moveTo(cx,by+30); g.lineTo(cx+34,by+10); g.lineTo(cx+34,by+50); g.closePath(); g.fill();
    g.fillStyle='rgba(60,90,60,.65)'; g.font=fontKR(15,'600'); g.textAlign='center'; g.fillText('꽃을 눌러서 한 송이씩 더해 보세요 ('+fl.length+'송이)',cx,H*0.12); });
}});

/* ═════════ 🐠 수족관 구경 ═════════ */
EXP.reg({id:'aquarium',match:/^(yeosu_aqua.*|yeosu_turtle.*|tunnel_sea.*|fish|dx_sci)$/,label:'🐠 수족관 구경',open:function(done){
  var S=canvasOverlay('#052a4a','🐠 수족관 — 물고기를 눌러 보세요',done), g=S.g, info='', infoT=0;
  var SP=[['가오리','바닥을 미끄러지듯 헤엄쳐요. 배가 웃는 얼굴처럼 보여요.','🪼',3,1.4],['상어','상어 중에도 순한 종류가 많아요.','🦈',2,1.8],['바다거북','숨을 쉬러 가끔 수면으로 올라와요.','🐢',2,1.2],['해파리','뇌도 심장도 없지만 수억 년을 살아왔어요.','🪼',5,0.9],['쥐치','작은 입으로 바위를 톡톡 쪼아요.','🐟',8,0.8],['도미','무리 지어 천천히 돌아요.','🐠',8,0.9],['복어','놀라면 몸을 부풀려요.','🐡',3,0.8],['문어','몸 색깔을 바꿀 수 있어요.','🐙',2,1.0]];
  var F=[]; SP.forEach(function(s,si){ for(var i=0;i<s[3];i++) F.push({sp:s,x:Math.random()*1.2-0.1,y:0.15+Math.random()*0.7,v:(0.02+Math.random()*0.04)*(Math.random()<0.5?-1:1)*(si>1?1:0.7),ph:Math.random()*6,sz:s[4]}); });
  var bub=[]; for(var i=0;i<40;i++) bub.push([Math.random(),Math.random(),Math.random()*0.7+0.3]);
  S.pointer(function(x,y){ var best=null,bd=60; F.forEach(function(f){ var d=Math.hypot(f.px-x,f.py-y); if(d<bd){ bd=d; best=f; } }); if(best){ info='<'+best.sp[0]+'> '+best.sp[1]; infoT=4; } },null,null);
  S.loop(function(dt,t){ var W=S.W,H=S.H; var gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#2a8ac8'); gr.addColorStop(0.5,'#0a4a8a'); gr.addColorStop(1,'#03203a'); g.fillStyle=gr; g.fillRect(0,0,W,H);
    for(var k=0;k<5;k++){ g.fillStyle='rgba(255,255,255,'+(0.05+0.03*Math.sin(t+k))+')'; g.beginPath(); g.moveTo(W*(0.1+k*0.2),0); g.lineTo(W*(0.2+k*0.2),0); g.lineTo(W*(0.1+k*0.2+Math.sin(t*0.3+k)*0.05),H); g.lineTo(W*(0.0+k*0.2),H); g.fill(); }
    bub.forEach(function(b){ b[1]-=dt*0.08*b[2]; if(b[1]<-0.05){ b[1]=1.05; b[0]=Math.random(); } g.strokeStyle='rgba(200,240,255,.5)'; g.lineWidth=1.5; g.beginPath(); g.arc(b[0]*W+Math.sin(t*2+b[0]*9)*6,b[1]*H,3+b[2]*4,0,6.3); g.stroke(); });
    F.forEach(function(f){ f.x+=f.v*dt; if(f.x>1.15) f.x=-0.15; if(f.x<-0.15) f.x=1.15; f.px=f.x*W; f.py=f.y*H+Math.sin(t*1.2+f.ph)*10; g.save(); g.translate(f.px,f.py); g.scale(f.v>0?-1:1,1); g.font=fontKR(44*f.sz,'400'); g.textAlign='center'; g.textBaseline='middle'; g.fillText(f.sp[2],0,0); g.restore(); });
    g.fillStyle='#d8c898'; g.beginPath(); g.moveTo(0,H); for(var x=0;x<=W;x+=30) g.lineTo(x,H-26-Math.sin(x*0.02)*8); g.lineTo(W,H); g.fill(); g.fillStyle='#3a9a5a'; for(x=20;x<W;x+=70){ g.fillRect(x,H-70-(x%3)*14,5,60); }
    if(infoT>0){ infoT-=dt; g.fillStyle='rgba(0,20,50,.75)'; g.fillRect(W*0.08,H*0.1,W*0.84,52); g.fillStyle='#fff'; g.font=fontKR(Math.min(18,W/22),'700'); g.textAlign='center'; g.textBaseline='middle'; g.fillText(info,W/2,H*0.1+26,W*0.8); g.textBaseline='alphabetic'; } });
}});
})();
