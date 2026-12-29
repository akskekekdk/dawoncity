/* experiences2.js — 건물별 체험 모음 (experiences.js 의 EXP.reg 사용). 점수·보상 없는 그냥 해 보는 체험.
 *  🎹 피아노(음악당·교회·학교·학생회관)  🔥 캠프파이어 마시멜로(캠프·텐트·산장)  ☕ 라떼 아트(카페)  🎂 케이크 꾸미기(빵집)
 *  💐 꽃다발(꽃집)  🐠 수족관 구경(수족관·해저터널)
 */
(function(){
if(!window.EXP) return;
var PI=Math.PI;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function fontKR(px,w){ return (w||'700')+' '+px+'px "Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif,"Noto Color Emoji"'; }
function canvasOverlay(bg,title,onDone){
  var o=EXP.overlay(bg), cv=document.createElement('canvas'); cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none'; o.appendChild(cv);
  var S={o:o,cv:cv,g:cv.getContext('2d'),W:0,H:0,alive:true,dpr:Math.min(2,window.devicePixelRatio||1)};
  function fit(){ S.W=window.innerWidth; S.H=window.innerHeight; cv.width=S.W*S.dpr; cv.height=S.H*S.dpr; S.g.setTransform(S.dpr,0,0,S.dpr,0,0); if(S.onResize) S.onResize(); } fit(); window.addEventListener('resize',fit);
  var top=document.createElement('div'); top.style.cssText='position:absolute;left:0;right:0;top:0;display:flex;gap:8px;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 0;pointer-events:none';
  var t=document.createElement('div'); t.className='exT'; t.style.cssText='flex:1;color:#fff;font:700 15px system-ui;word-break:keep-all;text-shadow:0 1px 6px #000'; t.textContent=title; top.appendChild(t);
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
  var keys=[]; function layout(){ keys=[]; var bb=S.bar?S.bar.offsetHeight:60, w=S.W/14, h=Math.min(S.H*0.55,300), y=Math.max(70,S.H-h-Math.max(60,bb+6)); h=Math.min(h,S.H-y-Math.max(60,bb+6)); WH.forEach(function(s,i){ keys.push({x:i*w,y:y,w:w,h:h,s:s,black:false,n:NOTE[i]}); });
    [[0,1],[1,3],[3,6],[4,8],[5,10],[7,13],[8,15],[10,18],[11,20],[12,22]].forEach(function(b){ var i=b[0]; keys.push({x:(i+1)*w-w*0.3,y:y,w:w*0.6,h:h*0.6,s:b[1],black:true}); }); }
  S.onResize=layout; layout();
  function hit(px,py){ for(var i=keys.length-1;i>=0;i--){ var k=keys[i]; if(k.black&&px>=k.x&&px<=k.x+k.w&&py>=k.y&&py<=k.y+k.h) return k; } for(i=0;i<keys.length;i++){ k=keys[i]; if(!k.black&&px>=k.x&&px<=k.x+k.w&&py>=k.y&&py<=k.y+k.h) return k; } return null; }
  var last=null; function play(k){ if(!k||last===k) return; last=k; tone(freq(k.s),1.2,'triangle',0.32); tone(freq(k.s)*2,0.6,'sine',0.08); pressed[k.s]=1; sparks.push({x:k.x+k.w/2,y:k.y,t:0,c:'hsl('+(k.s*17%360)+',90%,70%)',s:k.s}); hist.push(k.n||'♯'); if(hist.length>14) hist.shift(); }
  S.pointer(function(x,y){ play(hit(x,y)); },function(x,y,d){ if(d) play(hit(x,y)); },function(){ last=null; pressed={}; });
  // 간단 곡 연주 버튼
  var SONGS={'반짝반짝 작은 별':[0,0,7,7,9,9,7,5,5,4,4,2,2,0],'학교 종이 땡땡땡':[7,7,9,9,7,7,4,7,7,4,4,2,7,7,9,9,7,7,4,7,5,4,2,0],'비행기':[4,2,0,2,4,4,4,2,2,2,4,7,7]};
  Object.keys(SONGS).forEach(function(n){ S.bar.appendChild(EXP.btn('♪ '+n,null,function(){ var seq=SONGS[n], i=0; (function nx(){ if(!S.alive||i>=seq.length) return; var s=seq[i++]; var k=keys.filter(function(k){ return !k.black&&k.s===s; })[0]; last=null; play(k); setTimeout(function(){ last=null; pressed={}; nx(); },380); })(); })); });
  layout();   /* 곡 단추 줄 높이를 안 다음에 다시 자리를 잡아 건반이 가리지 않게 */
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
  S.pointer(function(x,y){ var W=S.W,H=S.H, z=Math.min(1,H/640), cx=W/2, cy=H*(H<520?.47:.5), rx=Math.min(W*0.4,300,H*.46), ry=rx*0.38, u=60*z; if(((x-cx)/rx)*((x-cx)/rx)+((y-(cy-u))/(ry*1.1))*((y-(cy-u))/(ry*1.1))<1.1) items.push({e:sel,x:x,y:y,s:0}); },null,null);
  S.loop(function(dt,t){ var W=S.W,H=S.H, z=Math.min(1,H/640), cx=W/2, cy=H*(H<520?.47:.5), rx=Math.min(W*0.4,300,H*.46), ry=rx*0.38, u=60*z; g.fillStyle='#4a2a38'; g.fillRect(0,0,W,H);
    g.fillStyle='#d8c0b0'; g.beginPath(); g.ellipse(cx,cy+120*z,rx*1.3,ry*1.1,0,0,6.3); g.fill();
    g.fillStyle=cake; g.fillRect(cx-rx,cy-u,rx*2,150*z); g.beginPath(); g.ellipse(cx,cy+90*z,rx,ry,0,0,PI); g.fill(); g.fillStyle='rgba(0,0,0,.08)'; g.fillRect(cx-rx,cy+20*z,rx*2,12*z);
    g.fillStyle=cake; g.beginPath(); g.ellipse(cx,cy-u,rx,ry,0,0,6.3); g.fill(); g.fillStyle='rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(cx,cy-u,rx*0.9,ry*0.85,0,0,6.3); g.fill();
    g.fillStyle='rgba(255,255,255,.9)'; for(var i=0;i<16;i++){ var a=i/16*PI+0.1; g.beginPath(); g.arc(cx+Math.cos(a)*rx*0.98,cy-u+Math.sin(a)*ry*0.98+4,Math.min(16,rx*.1),0,6.3); g.fill(); }
    items.forEach(function(it){ it.s=Math.min(1,it.s+dt*6); g.font=fontKR(36*it.s+4,'400'); g.textAlign='center'; g.textBaseline='middle'; g.fillText(it.e,it.x,it.y); }); g.textBaseline='alphabetic';
    g.fillStyle='rgba(255,255,255,.6)'; g.font=fontKR(15,'600'); g.textAlign='center'; g.fillText('아래에서 장식을 고르고 케이크를 눌러요',cx,H<520?26:H*0.14); });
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
/* 바다 동물 그리기: 오른쪽을 보고, 길이 L */
function seaBody(g,k,L,t,x){ var P=function(c){ g.fillStyle=c; g.beginPath(); }, eye=function(ex,ey,r){ P('#fff'); g.arc(ex,ey,r,0,7); g.fill(); P('#10181f'); g.arc(ex+r*.25,ey,r*.55,0,7); g.fill(); }, w=Math.sin(t*4+x.ph), i; g.lineCap='round';
  if(k===0){ var f=Math.sin(t*2.4+x.ph)*L*.16; g.strokeStyle='#5d6f86'; g.lineWidth=L*.035; g.beginPath(); g.moveTo(-L*.3,0); g.quadraticCurveTo(-L*.6,w*L*.05,-L*.95,-w*L*.06); g.stroke(); var q=g.createLinearGradient(0,-L*.4,0,L*.4); q.addColorStop(0,'#7f93ab'); q.addColorStop(1,'#dfe8ef'); P(q); g.moveTo(L*.42,0); g.quadraticCurveTo(L*.2,-L*.1,-L*.02,-L*.42-f); g.quadraticCurveTo(-L*.16,-L*.12,-L*.36,0); g.quadraticCurveTo(-L*.16,L*.1,-L*.02,L*.3+f); g.quadraticCurveTo(L*.2,L*.1,L*.42,0); g.fill(); eye(L*.24,-L*.05,L*.03); g.strokeStyle='#50627a'; g.lineWidth=L*.018; g.beginPath(); g.arc(L*.27,L*.03,L*.06,.3,2.6); g.stroke(); }
  else if(k===1){ q=g.createLinearGradient(0,-L*.2,0,L*.2); q.addColorStop(0,'#5a7488'); q.addColorStop(.55,'#8aa2b2'); q.addColorStop(.6,'#eef4f6'); P(q); g.moveTo(L*.52,L*.01); g.bezierCurveTo(L*.34,-L*.17,-L*.1,-L*.17,-L*.42,-L*.02); g.lineTo(-L*.42,L*.04); g.bezierCurveTo(-L*.1,L*.16,L*.34,L*.14,L*.52,L*.01); g.fill(); P('#5a7488'); g.moveTo(L*.08,-L*.12); g.lineTo(-L*.04,-L*.3); g.lineTo(-L*.1,-L*.1); g.fill(); g.save(); g.translate(-L*.4,0); g.rotate(w*.22); P('#5a7488'); g.moveTo(0,-L*.03); g.lineTo(-L*.18,-L*.24); g.lineTo(-L*.09,0); g.lineTo(-L*.14,L*.15); g.lineTo(0,L*.04); g.fill(); g.restore(); P('#4d6577'); g.moveTo(L*.12,L*.08); g.lineTo(-L*.04,L*.26); g.lineTo(0,L*.08); g.fill(); g.strokeStyle='#4d6577'; g.lineWidth=L*.012; for(i=0;i<3;i++){ g.beginPath(); g.moveTo(L*(.24-i*.035),-L*.05); g.lineTo(L*(.23-i*.035),L*.05); g.stroke(); } eye(L*.38,-L*.04,L*.022); g.strokeStyle='#3a4c5a'; g.beginPath(); g.arc(L*.4,L*.0,L*.07,.4,1.7); g.stroke(); }
  else if(k===2){ f=Math.sin(t*1.8+x.ph)*.5; [[.2,-.02,.9+f,.34],[-.24,.0,2.2-f*.5,.2]].forEach(function(z){ g.save(); g.translate(L*z[0],L*.08); g.rotate(z[2]); P('#6f9a5a'); g.ellipse(L*z[3]*.5,0,L*z[3]*.55,L*.07,0,0,7); g.fill(); g.restore(); }); P('#86b06a'); g.ellipse(L*.44,-L*.02,L*.12,L*.09,-.1,0,7); g.fill(); eye(L*.48,-L*.05,L*.022); P('#c8b478'); g.ellipse(0,L*.06,L*.34,L*.13,0,0,7); g.fill(); q=g.createRadialGradient(-L*.05,-L*.16,L*.05,0,0,L*.4); q.addColorStop(0,'#a8763f'); q.addColorStop(1,'#5d4022'); P(q); g.moveTo(-L*.36,L*.06); g.bezierCurveTo(-L*.32,-L*.3,L*.3,-L*.3,L*.36,L*.06); g.quadraticCurveTo(0,L*.14,-L*.36,L*.06); g.fill(); g.strokeStyle='rgba(240,210,150,.55)'; g.lineWidth=L*.014; g.beginPath(); for(i=-1;i<2;i++){ g.moveTo(L*i*.13-L*.05,-L*.17); g.lineTo(L*i*.16,L*.08); } g.moveTo(-L*.3,-L*.05); g.quadraticCurveTo(0,-L*.1,L*.3,-L*.05); g.stroke(); }
  else if(k===3){ f=1+Math.sin(t*2.2+x.ph)*.1; g.strokeStyle='rgba(255,190,225,.6)'; g.lineWidth=L*.03; for(i=-3;i<4;i++){ g.beginPath(); g.moveTo(L*i*.08,0); g.bezierCurveTo(L*(i*.08+.05*Math.sin(t*2+i)),L*.25,L*(i*.08-.05*Math.sin(t*2+i)),L*.4,L*(i*.07+.04*Math.sin(t*1.5+i)),L*(.62-Math.abs(i)*.05)); g.stroke(); } q=g.createRadialGradient(0,-L*.15,L*.03,0,-L*.05,L*.36); q.addColorStop(0,'rgba(255,240,250,.95)'); q.addColorStop(1,'rgba(240,130,190,.7)'); P(q); g.moveTo(-L*.32*f,L*.04); g.bezierCurveTo(-L*.34*f,-L*.42/f,L*.34*f,-L*.42/f,L*.32*f,L*.04); for(i=3;i>-4;i--) g.quadraticCurveTo(L*(i*.09+.045)*f,L*.1,L*i*.09*f,L*.03); g.fill(); }
  else if(k===4||k===5){ var c1=k===4?'#8f8a5e':'#f0776a', c2=k===4?'#d9d2a0':'#ffd9cf'; g.save(); g.translate(-L*.34,0); g.rotate(w*.3); P(c1); g.moveTo(0,0); g.lineTo(-L*.2,-L*.17); g.quadraticCurveTo(-L*.13,0,-L*.2,L*.17); g.fill(); g.restore(); q=g.createLinearGradient(0,-L*.25,0,L*.25); q.addColorStop(0,c1); q.addColorStop(1,c2); P(c1); if(k===4){ g.moveTo(L*.08,-L*.2); g.lineTo(L*.02,-L*.4); g.lineTo(-L*.02,-L*.2); g.fill(); P(c1); } g.moveTo(L*.12,-L*.2); g.quadraticCurveTo(-L*.12,-L*.38,-L*.28,-L*.08); g.fill(); P(c1); g.moveTo(-L*.02,L*.2); g.lineTo(-L*.2,L*.3); g.lineTo(-L*.24,L*.06); g.fill(); P(q); g.moveTo(L*.44,L*.0); g.bezierCurveTo(L*.26,-L*.3,-L*.12,-L*.3,-L*.36,0); g.bezierCurveTo(-L*.12,L*.28,L*.26,L*.26,L*.44,0); g.fill(); if(k===5){ g.fillStyle='rgba(120,210,255,.75)'; for(i=0;i<9;i++) g.fillRect(-L*.2+(i%5)*L*.09,-L*.12+(i/5|0)*L*.07,L*.02,L*.02); } else { g.fillStyle='rgba(70,64,36,.45)'; for(i=0;i<4;i++){ g.beginPath(); g.ellipse(-L*.18+i*L*.12,-L*.04+(i%2)*L*.09,L*.06,L*.03,0,0,7); g.fill(); } } g.save(); g.translate(L*.08,L*.04); g.rotate(.5+w*.35); P(c2); g.ellipse(-L*.06,0,L*.09,L*.045,0,0,7); g.fill(); g.restore(); eye(L*.27,-L*.06,L*.04); }
  else if(k===6){ var pf=1+(x.puff||0)*.55; P('#e0b04a'); g.moveTo(-L*.24*pf,0); g.lineTo(-L*.42*pf,-L*.12); g.lineTo(-L*.42*pf,L*.12); g.fill(); if(x.puff>.2){ g.strokeStyle='#f6e6b0'; g.lineWidth=L*.02; for(i=0;i<18;i++){ var a=i*.349; g.beginPath(); g.moveTo(Math.cos(a)*L*.28*pf,Math.sin(a)*L*.26*pf); g.lineTo(Math.cos(a)*L*(.28*pf+.09*x.puff),Math.sin(a)*L*(.26*pf+.09*x.puff)); g.stroke(); } } q=g.createLinearGradient(0,-L*.25,0,L*.25); q.addColorStop(0,'#e8bc52'); q.addColorStop(.6,'#fff3cc'); P(q); g.ellipse(0,0,L*.3*pf,L*.24*pf,0,0,7); g.fill(); P('rgba(130,86,30,.55)'); [[-.1,-.12],[.02,-.15],[-.18,-.04],[.12,-.1]].forEach(function(z){ g.moveTo(L*z[0]*pf+L*.03,L*z[1]*pf); g.arc(L*z[0]*pf,L*z[1]*pf,L*.03,0,7); }); g.fill(); eye(L*.17*pf,-L*.05,L*.045); P('#d9805a'); g.ellipse(L*.3*pf,L*.03,L*.03,L*.04,0,0,7); g.fill(); g.save(); g.translate(0,L*.05); g.rotate(w*.6); P('#d8a040'); g.ellipse(-L*.05,0,L*.07,L*.04,0,0,7); g.fill(); g.restore(); }
  else { var h=x.hue==null?14:x.hue, cc='hsl('+h+',62%,58%)'; g.strokeStyle='hsl('+h+',60%,50%)'; for(i=0;i<8;i++){ var ax=(i-3.5)*L*.075; g.lineWidth=L*.055; g.beginPath(); g.moveTo(ax,L*.08); g.bezierCurveTo(ax*1.6+Math.sin(t*2+i)*L*.06,L*.24,ax*2.2,L*.3,ax*2.4+Math.sin(t*2.2+i)*L*.09,L*.42+Math.cos(t*2+i)*L*.03); g.stroke(); } q=g.createRadialGradient(-L*.06,-L*.2,L*.03,0,-L*.08,L*.34); q.addColorStop(0,'hsl('+h+',80%,76%)'); q.addColorStop(1,cc); P(q); g.ellipse(0,-L*.1,L*.22,L*.26,0,0,7); g.fill(); eye(-L*.08,-L*.02,L*.045); eye(L*.08,-L*.02,L*.045); g.strokeStyle='#7a2f22'; g.lineWidth=L*.016; g.beginPath(); g.arc(0,L*.03,L*.04,.3,2.8); g.stroke(); } }
EXP.reg({id:'aquarium',match:/^(yeosu_aqua.*|yeosu_turtle.*|tunnel_sea.*|fish|dx_sci)$/,label:'🐠 수족관 구경',open:function(done){
  var S=canvasOverlay('#052a4a','🐠 수족관 — 물고기를 눌러 보세요',done), g=S.g, info='', infoT=0;
  var SP=[['가오리','바닥을 미끄러지듯 헤엄쳐요. 배가 웃는 얼굴처럼 보여요.',2,1.9],['상어','상어 중에도 순한 종류가 많아요.',1,3.1],['바다거북','숨을 쉬러 가끔 수면으로 올라와요.',2,1.9],['해파리','뇌도 심장도 없지만 수억 년을 살아왔어요.',4,1.2],['쥐치','작은 입으로 바위를 톡톡 쪼아요.',5,1],['도미','무리 지어 천천히 돌아요.',6,1.15],['복어','놀라면 몸을 부풀려요.',2,1.15],['문어','몸 색깔을 바꿀 수 있어요.',1,1.7]];
  var F=[]; SP.forEach(function(s,si){ var dir=Math.random()<.5?-1:1, x0=Math.random(), y0=.24+Math.random()*.42; for(var i=0;i<s[2];i++){ var sc=si===4||si===5; F.push({si:si,sp:s,x:sc?x0+(i%3)*.13+Math.random()*.04:Math.random()*1.2-.1,y:si===0||si===7?.8+Math.random()*.06:si===2?.2+Math.random()*.3:sc?y0+(i/3|0)*.06+(i%3)*.018:.2+Math.random()*.55,v:(sc?.032:si===3?.006:si===7?.008:.018+Math.random()*.02)*(sc?dir:Math.random()<.5?-1:1),ph:Math.random()*6,L:46*s[3],bo:0}); } }); F.sort(function(a,b){ return a.L*(a.si===1?.5:1)-b.L; });
  var bub=[]; for(var i=0;i<34;i++) bub.push([Math.random(),Math.random(),Math.random()*.7+.3]);
  S.pointer(function(x,y){ var best=null,bd=60; F.forEach(function(f){ var d=Math.hypot(f.px-x,f.py-y)-f.L*.25; if(d<bd){ bd=d; best=f; } }); if(best){ info=best.sp[0]+' — '+best.sp[1]; infoT=4.5; tone(520+best.si*60,.12,'sine',.12); if(best.si===6) best.pt=1; else if(best.si===7) best.hue=(Math.random()*360)|0; else best.bo=1; for(var i=0;i<5;i++) bub.push([(x+Math.random()*20-10)/S.W,y/S.H,Math.random()*.5+.8,1]); } },null,null);
  S.loop(function(dt,t){ var W=S.W,H=S.H,x; var gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#3aa0d8'); gr.addColorStop(.5,'#1262a4'); gr.addColorStop(1,'#06304f'); g.fillStyle=gr; g.fillRect(0,0,W,H);
    for(var k=0;k<5;k++){ g.fillStyle='rgba(255,255,255,'+(.05+.03*Math.sin(t+k))+')'; g.beginPath(); g.moveTo(W*(.1+k*.2),0); g.lineTo(W*(.2+k*.2),0); g.lineTo(W*(.1+k*.2+Math.sin(t*.3+k)*.05),H); g.lineTo(W*k*.2,H); g.fill(); }
    /* 뒤쪽 바위와 산호 */ g.fillStyle='#0d4468'; g.beginPath(); g.moveTo(0,H); for(x=0;x<=W+20;x+=20) g.lineTo(x,H*.84-Math.sin(x*.011+1)*H*.05-Math.sin(x*.031)*10); g.lineTo(W,H); g.fill();
    var sand=function(x){ return H-34-Math.sin(x*.02)*8; }; for(x=16;x<W;x+=46){ var n=(x*7)%3, bh=H*(.1+n*.05); if(n===2){ g.strokeStyle=(x*13)%2?'#e8708a':'#f0a04a'; g.lineWidth=7; g.lineCap='round'; [-.7,-.25,.2,.65].forEach(function(a){ g.beginPath(); g.moveTo(x,sand(x)+8); g.quadraticCurveTo(x+a*16,sand(x)-bh*.25,x+a*34,sand(x)-bh*.48); g.stroke(); }); } else { g.strokeStyle=n?'#2f9a62':'#47b070'; g.lineWidth=6; g.lineCap='round'; for(var b=0;b<3;b++){ g.beginPath(); g.moveTo(x+b*7,sand(x)+8); g.bezierCurveTo(x+b*7+Math.sin(t+x)*8,sand(x)-bh*.4,x+b*7-Math.sin(t+x+b)*12,sand(x)-bh*.7,x+b*7+Math.sin(t*.9+x+b)*18,sand(x)-bh*(1-b*.15)); g.stroke(); } } }
    F.forEach(function(f){ f.bo=Math.max(0,f.bo-dt*.6); f.pt=Math.max(0,(f.pt||0)-dt*.22); f.puff=(f.puff||0)+((f.pt>0?1:0)-(f.puff||0))*Math.min(1,dt*6); f.x+=f.v*dt*(1+f.bo*7); if(f.x>1.25) f.x=-.24; if(f.x<-.25) f.x=1.24; f.px=f.x*W; f.py=f.y*H+Math.sin(t*(f.si===3?.7:1.2)+f.ph)*(f.si===3?22:f.si===0||f.si===7?4:9); g.save(); g.translate(f.px,f.py); if(f.si!==7&&f.si!==3) g.scale(f.v>0?1:-1,1); seaBody(g,f.si,f.L,t*(1+f.bo*2),f); g.restore(); });
    bub=bub.filter(function(b){ b[1]-=dt*.08*b[2]*(b[3]?2:1); if(b[1]<-.05){ if(b[3]) return false; b[1]=1.05; b[0]=Math.random(); } g.strokeStyle='rgba(210,244,255,.55)'; g.lineWidth=1.5; g.beginPath(); g.arc(b[0]*W+Math.sin(t*2+b[0]*9)*6,b[1]*H,2+b[2]*4,0,6.3); g.stroke(); return true; });
    g.fillStyle='#d8c898'; g.beginPath(); g.moveTo(0,H); for(x=0;x<=W+15;x+=15) g.lineTo(x,sand(x)+4); g.lineTo(W,H); g.fill(); g.fillStyle='rgba(150,130,90,.5)'; for(x=8;x<W;x+=23) g.fillRect(x,sand(x)+12+(x%5)*3,3,2);
    if(infoT>0){ infoT-=dt; g.fillStyle='rgba(0,20,50,.78)'; g.fillRect(W*.05,H*.1,W*.9,64); g.fillStyle='#ffe9a0'; g.textAlign='center'; g.font=fontKR(17,'900'); var q=info.split(' — '); g.fillText(q[0],W/2,H*.1+26); g.fillStyle='#fff'; g.font=fontKR(Math.min(15,W/25),'700'); g.fillText(q[1],W/2,H*.1+48,W*.86); } });
}});
})();
