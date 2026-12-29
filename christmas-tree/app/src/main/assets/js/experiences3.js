/* experiences3.js — 체험 2차 모음. 점수·보상 없음.
 *  🖍️ 칠판 낙서(학교·동아리)  ✉️ 엽서 쓰기(우체국)  🎣 낚시(배·등대·보트하우스·오리배)  ♨️ 온천(온천)  🔨 대장간 망치질(대장간)
 *  🦴 화석 발굴(박물관·과학관)  👗 코디(재단사)  📖 책 읽기(도서관)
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
  top.appendChild(EXP.btn('✕ 나가기','pointer-events:auto',function(){ S.close(); })); o.appendChild(top);
  var bar=document.createElement('div'); bar.style.cssText='position:absolute;left:0;right:0;bottom:0;display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:center;padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 12px)'; o.appendChild(bar); S.bar=bar;
  S.close=function(){ if(!S.alive) return; S.alive=false; window.removeEventListener('resize',fit); if(S.onClose) S.onClose(); try{ document.body.removeChild(o); }catch(e){} onDone(); };
  S.loop=function(fn){ var l=performance.now(); (function f(){ if(!S.alive) return; requestAnimationFrame(f); var n=performance.now(), dt=Math.min(0.1,(n-l)/1000); l=n; fn(dt,n/1000); })(); };
  S.pointer=function(down,move,up){ var d=false; cv.addEventListener('pointerdown',function(e){ d=true; try{ cv.setPointerCapture(e.pointerId); }catch(er){} down&&down(e.clientX,e.clientY,e); }); cv.addEventListener('pointermove',function(e){ move&&move(e.clientX,e.clientY,d,e); }); function u(e){ if(d){ d=false; up&&up(e.clientX,e.clientY,e); } } cv.addEventListener('pointerup',u); cv.addEventListener('pointercancel',u); };
  return S; }
var AC=null; function audio(){ if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } if(AC&&AC.state==='suspended') AC.resume(); return AC; }
function tone(f,d,type,v){ var a=audio(); if(!a) return; var o=a.createOscillator(), g=a.createGain(); o.type=type||'triangle'; o.frequency.value=f; var t=a.currentTime; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v||0.25,t+0.005); g.gain.exponentialRampToValueAtTime(0.001,t+(d||0.4)); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t+(d||0.4)+0.05); }
function noise(d,v){ var a=audio(); if(!a) return; var n=a.sampleRate*d, b=a.createBuffer(1,n,a.sampleRate), x=b.getChannelData(0); for(var i=0;i<n;i++) x[i]=(Math.random()*2-1)*(1-i/n); var s=a.createBufferSource(), g=a.createGain(); s.buffer=b; g.gain.value=v||0.2; s.connect(g); g.connect(a.destination); s.start(); }

/* ═════════ 🖍️ 칠판 낙서 ═════════ */
EXP.reg({id:'chalk',match:/^(school|studentunion|dx_clubs.*|dx_dorm.*|skku.*|dongtan_kids.*)$/,label:'🖍️ 칠판 낙서',open:function(done){
  var S=canvasOverlay('#1a1a1a','🖍️ 칠판 — 마음껏 그려 보세요',done), g=S.g, strokes=[], col='#ffffff', w=6, last=null, cur=null;
  S.pointer(function(x,y){ cur={c:col,w:w,p:[[x,y]]}; strokes.push(cur); },function(x,y,d){ if(d&&cur) cur.p.push([x,y]); },function(){ cur=null; });
  [['#ffffff','하양'],['#ffe27a','노랑'],['#ff9ab0','분홍'],['#8ad8ff','파랑'],['#9aef9a','초록']].forEach(function(c){ S.bar.appendChild(EXP.btn('●',"color:"+c[0]+";font-size:20px;padding:4px 12px",function(){ col=c[0]; w=6; })); });
  S.bar.appendChild(EXP.btn('굵게',null,function(){ w=w>=14?4:w+4; })); S.bar.appendChild(EXP.btn('지우개',null,function(){ col='#14301f'; w=26; })); S.bar.appendChild(EXP.btn('다 지우기',null,function(){ strokes=[]; }));
  S.bar.appendChild(EXP.btn('★ 별/하트 스탬프',null,function(){ var e=['★','♥','♪','☀','✿'][(Math.random()*5)|0]; strokes.push({stamp:e,x:60+Math.random()*(S.W-120),y:100+Math.random()*(S.H-260),c:col}); }));
  S.loop(function(){ var W=S.W,H=S.H; g.fillStyle='#14301f'; g.fillRect(0,0,W,H); g.strokeStyle='#8a6a44'; g.lineWidth=14; g.strokeRect(7,7,W-14,H-14); g.fillStyle='rgba(255,255,255,.08)'; for(var i=0;i<30;i++) g.fillRect((i*97)%W,(i*53)%H,60,2);
    g.lineCap='round'; g.lineJoin='round'; strokes.forEach(function(s){ if(s.stamp){ g.fillStyle=s.c; g.font=fontKR(60,'800'); g.textAlign='center'; g.fillText(s.stamp,s.x,s.y); return; } g.strokeStyle=s.c; g.lineWidth=s.w; g.globalAlpha=0.92; g.beginPath(); s.p.forEach(function(p,i){ if(i) g.lineTo(p[0],p[1]); else g.moveTo(p[0],p[1]); if(s.p.length===1) g.lineTo(p[0]+0.1,p[1]); }); g.stroke(); g.globalAlpha=1; });
    if(!strokes.length){ g.fillStyle='rgba(255,255,255,.4)'; g.font=fontKR(22,'700'); g.textAlign='center'; g.fillText('오늘의 수업',W/2,H*0.4); } });
}});

/* ═════════ ✉️ 엽서 쓰기 ═════════ */
EXP.reg({id:'postcard',match:/^(post|gatehouse|info|busstop2?|dongtan_info|skkustation)$/,label:'✉️ 엽서 쓰기',open:function(done){
  var S=canvasOverlay('#c8d8e8','✉️ 엽서 — 글을 쓰고 우표를 붙여요',done), stamp='🌸', pic=0, bg=['#f6f0e0','#e0f0f6','#f6e0e8','#e8f6e0'];
  var NW=innerWidth<480; /* 좁은 화면: 글 위, 받는 사람 아래 */ var wrap=document.createElement('div'); wrap.style.cssText='position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);width:min(92vw,520px);height:min(62vh,340px);border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.35);display:flex;overflow:hidden;font-family:"Noto Sans KR",system-ui';
  var left=document.createElement('div'); left.style.cssText='flex:'+(NW?1.25:1)+';min-height:0;min-width:0;border-'+(NW?'bottom':'right')+':2px dashed #b09a80;padding:14px;display:flex;flex-direction:column'; var ta=document.createElement('textarea'); ta.placeholder='여기에 마음을 적어 보세요...'; ta.style.cssText='flex:1;border:0;background:transparent;resize:none;font:600 17px "Noto Sans KR",system-ui;color:#4a3a2a;outline:none;line-height:1.7'; left.appendChild(ta);
  var right=document.createElement('div'); right.style.cssText='flex:1;min-width:0;min-height:0;padding:14px;position:relative'; var st=document.createElement('div'); st.style.cssText='position:absolute;right:14px;top:'+(NW?8:14)+'px;width:'+(NW?44:56)+'px;height:'+(NW?52:68)+'px;border:3px dotted #c06a6a;display:grid;place-items:center;font-size:'+(NW?27:34)+'px;background:#fff8f0'; st.textContent=stamp; right.appendChild(st);
  var to=document.createElement('input'); to.placeholder='받는 사람'; to.style.cssText='position:absolute;left:14px;right:14px;bottom:'+(NW?12:40)+'px;min-width:0;border:0;border-bottom:2px solid #b09a80;background:transparent;font:600 16px "Noto Sans KR",system-ui;color:#4a3a2a;outline:none'; right.appendChild(to);
  var pc=document.createElement('div'); pc.style.cssText='position:absolute;left:14px;top:'+(NW?4:14)+'px;font-size:'+(NW?38:44)+'px'; pc.textContent='🏝️'; right.appendChild(pc);
  wrap.style.flexDirection=NW?'column':'row'; to.maxLength=16; ta.maxLength=200; wrap.appendChild(left); wrap.appendChild(right); wrap.style.background=bg[0]; S.o.appendChild(wrap);
  ['🌸','🐶','⭐','🚂','🌈','🍀'].forEach(function(e){ S.bar.appendChild(EXP.btn(e,'font-size:22px;padding:4px 10px',function(){ st.textContent=e; })); });
  S.bar.appendChild(EXP.btn('엽서 그림',null,function(){ pic=(pic+1)%4; wrap.style.background=bg[pic]; pc.textContent=['🏝️','🏔️','🌅','🌃'][pic]; }));
  S.bar.appendChild(EXP.btn('📮 부치기',null,function(){ if(!ta.value.trim()){ try{ showToast('엽서에 글을 먼저 적어 주세요'); }catch(e){} return; } wrap.style.transition='transform .9s ease-in,opacity .9s'; wrap.style.transform='translate(60vw,-80vh) rotate(25deg) scale(.2)'; wrap.style.opacity='0'; tone(660,.2); setTimeout(function(){ tone(880,.3); try{ showToast('📮 엽서가 우체통으로 들어갔어요'); }catch(e){} S.close(); },950); }));
}});

/* ═════════ 🎣 낚시 ═════════ */
EXP.reg({id:'fishing',match:/^(boathouse|lighthouse|beachcafe|surfshop|boat\d+|dongtan_duck|yeosu_light|yeosu_bigo.*|fish)$/,label:'🎣 낚시하기',open:function(done){
  var S=canvasOverlay('#0a3a5a','🎣 낚시 — 찌가 쑥 내려가면 눌러요!',done), g=S.g, st='idle', t0=0, bite=0, msg='화면을 눌러 낚싯줄을 던져요', caught=null, wave=0;
  var FISH=[['🐟','붕어'],['🐠','열대어'],['🐡','복어'],['🦑','오징어'],['🐙','문어'],['🦀','꽃게'],['🥾','낡은 장화']];
  S.pointer(function(){ var now=performance.now()/1000;
    if(st==='idle'||st==='show'){ st='wait'; t0=now; bite=now+1.5+Math.random()*3.5; msg='…기다리는 중'; caught=null; tone(300,.15,'sine'); }
    else if(st==='wait'){ if(now<bite){ st='idle'; msg='너무 일렀어요. 다시 던져 보세요'; } }
    else if(st==='bite'){ if(now<bite+1.2){ st='show'; caught=FISH[(Math.random()*FISH.length)|0]; msg=caught[1]+' 잡았다!'; tone(660,.2); tone(990,.3); } else { st='idle'; msg='놓쳤어요'; } } },null,null);
  S.loop(function(dt,t){ var W=S.W,H=S.H; wave+=dt; if(st==='wait'&&t>=bite){ st='bite'; tone(180,.25,'square',.12); } if(st==='bite'&&t>bite+1.2){ st='idle'; msg='놓쳤어요'; }
    var gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#ffcf9a'); gr.addColorStop(0.42,'#ffa87a'); gr.addColorStop(0.43,'#2a8ab8'); gr.addColorStop(1,'#0a2a4a'); g.fillStyle=gr; g.fillRect(0,0,W,H);
    g.fillStyle='#ffe8a0'; g.beginPath(); g.arc(W*0.75,H*0.34,34,0,6.3); g.fill();
    g.strokeStyle='rgba(255,255,255,.25)'; g.lineWidth=2; for(var i=0;i<10;i++){ g.beginPath(); for(var x=0;x<=W;x+=20) g.lineTo(x,H*0.44+i*36+Math.sin(x*0.02+wave*1.5+i)*5); g.stroke(); }
    var fx=W*0.5, fy=H*0.5+(st==='bite'?Math.sin(t*40)*6+16:Math.sin(wave*1.6)*3);
    if(st!=='idle'&&st!=='show'){ g.strokeStyle='rgba(255,255,255,.7)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(W*0.15,H*0.1); g.quadraticCurveTo(W*0.3,H*0.05,fx,fy-18); g.stroke(); g.fillStyle='#e8584a'; g.beginPath(); g.arc(fx,fy,13,0,6.3); g.fill(); g.fillStyle='#fff'; g.fillRect(fx-13,fy-1,26,6); }
    if(st==='show'&&caught){ g.font=fontKR(90,'400'); g.textAlign='center'; g.fillText(caught[0],W/2,H*0.42+Math.sin(wave*5)*8); }
    g.fillStyle='rgba(255,255,255,.9)'; g.font=fontKR(Math.min(24,W/16),'800'); g.textAlign='center'; g.fillText(msg,W/2,H*0.86); });
}});

/* ═════════ ♨️ 온천 ═════════ */
EXP.reg({id:'onsen',match:/^(dx_onsen.*|yeosu_cafe_t)$/,label:'♨️ 온천 담그기',open:function(done){
  var S=canvasOverlay('#1a2a3a','♨️ 온천 — 폭 쉬어요. 화면을 쓸어서 김을 흩어 봐요',done), g=S.g, steam=[], ripples=[], mx=-1, my=-1;
  S.pointer(function(x,y){ ripples.push({x:x,y:y,t:0}); noise(0.25,0.05); },function(x,y,d){ mx=x; my=y; if(d&&Math.random()<0.4) ripples.push({x:x,y:y,t:0}); },null);
  S.loop(function(dt,t){ var W=S.W,H=S.H; var gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#2a3a5a'); gr.addColorStop(0.5,'#5a7a9a'); gr.addColorStop(1,'#2a6a7a'); g.fillStyle=gr; g.fillRect(0,0,W,H);
    g.fillStyle='#4a4a52'; for(var i=0;i<14;i++){ g.beginPath(); g.ellipse((i*83+30)%W,H*0.52+(i%3)*8,60+(i%4)*14,30,0,0,6.3); g.fill(); }
    g.fillStyle='rgba(120,220,220,.55)'; g.fillRect(0,H*0.55,W,H); g.strokeStyle='rgba(255,255,255,.3)'; for(i=0;i<9;i++){ g.beginPath(); for(var x=0;x<=W;x+=20) g.lineTo(x,H*0.6+i*30+Math.sin(x*0.02+t+i)*4); g.stroke(); }
    ripples.forEach(function(r){ r.t+=dt; g.strokeStyle='rgba(255,255,255,'+(0.6*(1-r.t/1.5))+')'; g.lineWidth=2; g.beginPath(); g.ellipse(r.x,r.y,r.t*80,r.t*30,0,0,6.3); g.stroke(); }); ripples=ripples.filter(function(r){ return r.t<1.5; });
    g.fillStyle='#000'; g.textAlign='center'; [['🧖',.5,.64,1,74],['🐵',.26,.7,1.3,70],['🐶',.74,.71,1.1,62],['🍊',.62,.63,1.7,34],['🍊',.4,.75,1.5,30]].forEach(function(q){ var ex=W*q[1], ey=H*q[2]+Math.sin(t*q[3])*3, z=q[4]; g.fillStyle='#000'; g.font=fontKR(z,'400'); g.fillText(q[0],ex,ey); /* 몸 아래쪽은 물에 잠긴다 */ g.fillStyle='rgba(96,186,194,.72)'; g.fillRect(ex-z*.75,ey-z*.12,z*1.5,z*.4); g.strokeStyle='rgba(255,255,255,.55)'; g.lineWidth=2; g.beginPath(); g.ellipse(ex,ey-z*.12,z*(.62+.05*Math.sin(t*2+ex)),z*.1,0,0,6.3); g.stroke(); });
    if(Math.random()<dt*14) steam.push({x:Math.random()*W,y:H*0.7,r:30+Math.random()*50,v:20+Math.random()*30,life:0});
    steam.forEach(function(s){ s.life+=dt; s.y-=s.v*dt; if(mx>=0&&Math.hypot(s.x-mx,s.y-my)<90){ s.x+=(s.x-mx)*dt*4; } var a=0.22*(1-s.life/5); if(a<0) a=0; var rg=g.createRadialGradient(s.x,s.y,2,s.x,s.y,s.r); rg.addColorStop(0,'rgba(255,255,255,'+a+')'); rg.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=rg; g.fillRect(s.x-s.r,s.y-s.r,s.r*2,s.r*2); }); steam=steam.filter(function(s){ return s.life<5; }); });
}});

/* ═════════ 🔨 대장간 ═════════ */
EXP.reg({id:'forge',match:/^(dx_forge.*|crane|workshop)$/,label:'🔨 망치질',open:function(done){
  var S=canvasOverlay('#1a0e08','🔨 대장간 — 빨갛게 달궈진 쇳덩이를 리듬 맞춰 두드려요',done), g=S.g, heat=1, sparks=[], shape=0, hits=0, bar=0, dir=1, flash=0, msg='';
  S.pointer(function(){ var good=Math.abs(bar-0.5)<0.14; hits++; flash=0.2; noise(0.15,0.4); tone(good?520:300,.5,'square',.15); for(var i=0;i<14;i++) sparks.push({x:S.W/2,y:S.H*0.55,vx:(Math.random()-0.5)*420,vy:-Math.random()*380,l:0}); if(good){ shape=Math.min(1,shape+0.12); heat=Math.max(0,heat-0.03); msg='좋아요!'; } else { msg='박자가 어긋났어요'; } if(shape>=1) msg='완성! 멋진 칼이 되었어요 ⚔️'; },null,null);
  S.bar.appendChild(EXP.btn('다시 달구기',null,function(){ heat=1; shape=0; msg='다시 시작!'; }));
  S.loop(function(dt,t){ var W=S.W,H=S.H; g.fillStyle='#1a0e08'; g.fillRect(0,0,W,H); var gl=g.createRadialGradient(W/2,H*0.6,10,W/2,H*0.6,H*0.6); gl.addColorStop(0,'rgba(255,120,40,'+(0.25+heat*0.3)+')'); gl.addColorStop(1,'rgba(255,120,40,0)'); g.fillStyle=gl; g.fillRect(0,0,W,H);
    bar+=dir*dt*0.9; if(bar>1){ bar=1; dir=-1; } if(bar<0){ bar=0; dir=1; } heat=Math.min(1,heat+dt*0.03);
    g.fillStyle='#3a3a40'; g.fillRect(W/2-120,H*0.62,240,70); g.fillRect(W/2-70,H*0.62+70,140,60); g.fillStyle='#4a4a52'; g.fillRect(W/2-150,H*0.62-10,300,18);
    var wd=60+shape*160, hh=40-shape*18, hc=heat; g.fillStyle='rgb('+Math.round(120+135*hc)+','+Math.round(60+90*hc*(1-flash))+','+Math.round(40+10*hc)+')'; g.beginPath(); g.moveTo(W/2-wd,H*0.62-10); g.lineTo(W/2+wd,H*0.62-10); g.lineTo(W/2+wd*(1+shape*0.4),H*0.62-10-hh*(1-shape*0.5)); g.lineTo(W/2-wd,H*0.62-10-hh); g.fill();
    var ang=flash>0?0.3:-0.9; g.save(); g.translate(W/2+60,H*0.45); g.rotate(ang); g.fillStyle='#8a5a30'; g.fillRect(-6,0,12,130); g.fillStyle='#6a6a72'; g.fillRect(-34,-26,68,30); g.restore(); flash=Math.max(0,flash-dt);
    sparks.forEach(function(s){ s.l+=dt; s.vy+=900*dt; s.x+=s.vx*dt; s.y+=s.vy*dt; g.fillStyle='rgba(255,'+(180-s.l*200|0)+',60,'+(1-s.l/0.8)+')'; g.fillRect(s.x,s.y,4,4); }); sparks=sparks.filter(function(s){ return s.l<0.8; });
    var bw=Math.min(W*0.7,360); g.fillStyle='rgba(255,255,255,.15)'; g.fillRect(W/2-bw/2,H*0.2,bw,16); g.fillStyle='#7af08a'; g.fillRect(W/2-bw*0.14,H*0.2,bw*0.28,16); g.fillStyle='#fff'; g.fillRect(W/2-bw/2+bw*bar-4,H*0.2-6,8,28);
    g.fillStyle='#fff'; g.font=fontKR(20,'800'); g.textAlign='center'; g.fillText(msg||'초록 칸에서 화면을 누르세요',W/2,H*0.14); g.fillStyle='rgba(255,255,255,.5)'; g.font=fontKR(13,'600'); g.fillText('완성도 '+Math.round(shape*100)+'%',W/2,H*0.27); });
}});

/* ═════════ 🦴 화석 발굴 ═════════ */
EXP.reg({id:'dig',match:/^(museum|dx_sci|cjpark|dx_temple|dx_mushroom)$/,label:'🦴 화석 발굴',open:function(done){
  var S=canvasOverlay('#3a2a1a','🦴 발굴 — 솔로 흙을 살살 털어 내요',done), g=S.g, dirt=document.createElement('canvas'), dg=null, found=0, bones=[], pick=null;
  var KINDS=[['🦴','뼈'],['🐚','조개 화석'],['🦖','공룡 이빨'],['🪨','호박 조각'],['🦕','큰 뼈']];
  function fillDirt(){ dirt.width=S.W; dirt.height=S.H; dg=dirt.getContext('2d'); var gr=dg.createLinearGradient(0,0,S.W,S.H); gr.addColorStop(0,'#a07848'); gr.addColorStop(1,'#7a5a34'); dg.fillStyle=gr; dg.fillRect(0,0,S.W,S.H); dg.fillStyle='rgba(0,0,0,.12)'; for(var i=0;i<500;i++) dg.fillRect(Math.random()*S.W,Math.random()*S.H,2+Math.random()*4,2+Math.random()*4); }
  function place(){ pick=KINDS[(Math.random()*KINDS.length)|0]; bones=[{x:S.W*(0.3+Math.random()*0.4),y:S.H*(0.35+Math.random()*0.3),k:pick,a:(Math.random()-0.5)*1.2}]; } fillDirt(); place();
  S.onResize=function(){ fillDirt(); };
  S.pointer(function(x,y){ brush(x,y); },function(x,y,d){ if(d) brush(x,y); },null);
  function brush(x,y){ dg.globalCompositeOperation='destination-out'; var rg=dg.createRadialGradient(x,y,4,x,y,46); rg.addColorStop(0,'rgba(0,0,0,.9)'); rg.addColorStop(1,'rgba(0,0,0,0)'); dg.fillStyle=rg; dg.beginPath(); dg.arc(x,y,46,0,6.3); dg.fill(); dg.globalCompositeOperation='source-over'; if(Math.random()<0.15) noise(0.06,0.05); }
  S.bar.appendChild(EXP.btn('새 구덩이',null,function(){ fillDirt(); place(); found=0; }));
  S.loop(function(dt,t){ var W=S.W,H=S.H; g.fillStyle='#5a3a1a'; g.fillRect(0,0,W,H); bones.forEach(function(b){ g.save(); g.translate(b.x,b.y); g.rotate(b.a); g.font=fontKR(110,'400'); g.textAlign='center'; g.textBaseline='middle'; g.fillText(b.k[0],0,0); g.restore(); }); g.textBaseline='alphabetic'; g.drawImage(dirt,0,0,W,H);
    var px=dirt.getContext('2d').getImageData(Math.floor(bones[0].x),Math.floor(bones[0].y),1,1).data[3]; if(px<30&&!S.said){ S.said=1; tone(784,.3); tone(1046,.4); found++; try{ S.fos=T2.ac.findFossil(); }catch(e){ S.fos=false; } } if(px>=30) S.said=0;
    g.fillStyle='rgba(255,240,210,.9)'; g.font=fontKR(Math.min(22,W/16),'800'); g.textAlign='center'; g.fillText(S.said?JOSA('발견! '+pick[1]+'이(가) 나왔어요 ✨'):'뭔가 묻혀 있어요… 살살 털어 봐요',W/2,H*0.12); if(S.said){ g.font=fontKR(Math.min(15,W/27),'700'); var fl=S.fos?['🦴 미감정 화석 하나를 챙겼어요','부엉 박물관에서 감정받아요']:['오늘은 화석을 넉넉히 챙겼어요','내일 또 와요!']; g.fillText(fl[0],W/2,H*0.12+27); g.fillText(fl[1],W/2,H*0.12+48); } });
}});

/* ═════════ 👗 코디 ═════════ */
EXP.reg({id:'outfit',match:/^(tailor|oliveyoung|surfshop|dx_gear|dx_skirent)$/,label:'👗 코디하기',open:function(done){
  var S=canvasOverlay('#f4e8f0','👗 코디 — 옷과 모자를 골라 입혀 보세요',done), g=S.g, st={top:'#f08aa0',bot:'#4a6aa0',hat:0,acc:0,hair:'#5a3a28',skin:'#f2c9a6'};
  var tops=['#f08aa0','#6ab0e8','#f0c840','#8ac88a','#c8a0e0','#e8e8e8','#e86a4a'], bots=['#4a6aa0','#3a3a48','#c89a6a','#8a5a8a','#5a8a6a','#e8d8c0'], hats=['','🎩','👒','🧢','🎀','👑','⛑️'], accs=['','🕶️','🧣','🎒','🌸'];
  function row(lbl,arr,key,isEmoji){ var wrap=document.createElement('div'); wrap.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:center'; var l=document.createElement('span'); l.textContent=lbl; l.style.cssText='font:700 12px system-ui;color:#4a3a4a'; wrap.appendChild(l); arr.forEach(function(v,i){ wrap.appendChild(EXP.btn(isEmoji?(v||'없음'):'●',isEmoji?'font-size:20px;padding:3px 9px':'color:'+v+';font-size:22px;padding:2px 10px;background:#fff',function(){ st[key]=isEmoji?i:v; })); }); S.bar.appendChild(wrap); }
  row('상의',tops,'top'); row('하의',bots,'bot'); row('모자',hats,'hat',true); row('소품',accs,'acc',true);
  S.loop(function(dt,t){ var W=S.W,H=S.H, cx=W/2, low=S.bar.offsetHeight+16, sc=Math.min(W/430,(H-low-74)/384), by=Math.max(52,(H-low+30-378*sc)/2); g.fillStyle='#f4e8f0'; g.fillRect(0,0,W,H); g.fillStyle='#e8d8e8'; g.fillRect(0,by+352*sc,W,H); g.fillStyle='rgba(90,60,90,.16)'; g.beginPath(); g.ellipse(cx,by+374*sc,92*sc,11*sc,0,0,7); g.fill();
    g.save(); g.translate(cx,by); g.scale(sc,sc); var bob=Math.sin(t*2)*3;
    g.fillStyle=st.skin; g.fillRect(-15,116+bob,30,24); g.beginPath(); g.arc(-55,78+bob,10,0,6.3); g.arc(55,78+bob,10,0,6.3); g.fill(); g.beginPath(); g.arc(0,70+bob,56,0,6.3); g.fill(); g.fillStyle='rgba(240,120,130,.35)'; g.beginPath(); g.ellipse(-33,90+bob,9,6,0,0,7); g.ellipse(33,90+bob,9,6,0,0,7); g.fill(); g.fillStyle=st.hair; g.beginPath(); g.arc(0,56+bob,58,PI,0); g.fill(); g.fillStyle='#3a2a2a'; g.beginPath(); g.arc(-20,76+bob,5,0,6.3); g.arc(20,76+bob,5,0,6.3); g.fill(); g.strokeStyle='#c06a6a'; g.lineWidth=3; g.beginPath(); g.arc(0,90+bob,10,0.2,PI-0.2); g.stroke();
    g.fillStyle=st.top; g.beginPath(); g.roundRect?g.roundRect(-52,132+bob,104,120,22):g.rect(-52,132+bob,104,120); g.fill(); var sw=Math.sin(t*2)*.03; [-1,1].forEach(function(q){ g.save(); g.translate(q*44,146+bob); g.rotate(-q*(.16+sw)); g.lineCap='round'; g.strokeStyle=st.skin; g.lineWidth=20; g.beginPath(); g.moveTo(0,0); g.lineTo(0,92); g.stroke(); g.fillStyle=st.skin; g.beginPath(); g.arc(0,100,13,0,6.3); g.fill(); g.strokeStyle=st.top; g.lineWidth=28; g.beginPath(); g.moveTo(0,2); g.lineTo(0,58); g.stroke(); g.restore(); }); g.fillStyle='rgba(0,0,0,.10)'; g.fillRect(-52,232+bob,104,5); g.fillStyle=st.skin; g.beginPath(); g.moveTo(-17,132+bob); g.quadraticCurveTo(0,152+bob,17,132+bob); g.fill();
    g.fillStyle=st.bot; g.fillRect(-49,246+bob,98,26); g.beginPath(); g.moveTo(-49,262+bob); g.lineTo(-3,262+bob); g.lineTo(-6,358); g.lineTo(-44,358); g.fill(); g.beginPath(); g.moveTo(49,262+bob); g.lineTo(3,262+bob); g.lineTo(6,358); g.lineTo(44,358); g.fill(); g.fillStyle='#fff'; g.fillRect(-46,368,42,6); g.fillRect(4,368,42,6); g.fillStyle='#3a3030'; [-1,1].forEach(function(q){ g.beginPath(); g.moveTo(q*4,370); g.lineTo(q*4,356); g.lineTo(q*36,354); g.quadraticCurveTo(q*50,358,q*48,370); g.fill(); });
    g.font='64px "Noto Color Emoji",system-ui'; g.textAlign='center'; g.textBaseline='middle'; if(st.hat) g.fillText(hats[st.hat],0,6+bob); if(st.acc===1) g.fillText('🕶️',0,74+bob); if(st.acc===2) g.fillText('🧣',0,140+bob); if(st.acc===3) g.fillText('🎒',-70,190+bob); if(st.acc===4) g.fillText('🌸',44,30+bob);
    g.restore(); });
}});

/* ═════════ 📖 책 읽기 ═════════ */
var TALES=[['달빛 도서관','밤마다 도서관 책들은 몰래 이야기를 바꿔요. 어느 날 사서가 아침에 와 보니 모든 책의 마지막 장이 "그리고 모두 행복했다"로 바뀌어 있었어요. 사서는 한참 웃다가, 그 문장을 지우지 않기로 했어요.'],
 ['구름 우체부','구름 위 우체부는 언제나 한 통은 주소가 없는 편지를 들고 있어요. "받는 사람이 아직 모르는 사람이면 어떡해요?" 하고 물으면 우체부는 웃어요. "그럼 좋은 일이 생기려는 거죠."'],
 ['고양이의 등대','등대지기 고양이는 밤마다 불을 켜고, 아침마다 불을 꺼요. 배는 한 척도 지나가지 않아도요. 어느 새벽 작은 배 한 척이 와서 말했어요. "당신 덕분에 집에 왔어요."'],
 ['별을 줍는 아이','아이는 잠들기 전에 창밖으로 손을 내밀어요. 그러면 별 하나가 손바닥에 내려와 앉아요. 아침이면 별은 사라지지만, 손바닥은 하루 종일 따뜻해요.']];
EXP.reg({id:'read',match:/^(library|dx_libann.*|skku|skkuhall|museum|dongtan_cafe_2f)$/,label:'📖 책 읽기',open:function(done){
  var S=canvasOverlay('#3a2a1a','📖 책 한 권 — 넘겨 가며 읽어요',done), g=S.g, bi=0, pg=0, lines=[], fade=0;
  function layout(){ var W=S.W, bw=Math.min(W*0.78,460); g.font=fontKR(19,'600'); var words=TALES[bi][1].split(' '), cur='', out=[]; words.forEach(function(w){ var t=cur?cur+' '+w:w; if(g.measureText(t).width>bw-70){ out.push(cur); cur=w; } else cur=t; }); if(cur) out.push(cur); lines=out; pg=0; fade=0; } S.onResize=layout; layout();
  S.bar.appendChild(EXP.btn('◀ 이전 책',null,function(){ bi=(bi+TALES.length-1)%TALES.length; layout(); tone(440,.1); })); S.bar.appendChild(EXP.btn('다음 책 ▶',null,function(){ bi=(bi+1)%TALES.length; layout(); tone(520,.1); }));
  S.loop(function(dt){ var W=S.W,H=S.H, bw=Math.min(W*0.78,460), bh=Math.min(H*0.7,Math.max(330,112+lines.length*34)), x=W/2-bw/2, y=H/2-bh/2-10; fade=Math.min(1,fade+dt*2); g.fillStyle='#3a2a1a'; g.fillRect(0,0,W,H); var gl=g.createRadialGradient(W/2,H*0.4,10,W/2,H*0.4,H*0.6); gl.addColorStop(0,'rgba(255,200,120,.25)'); gl.addColorStop(1,'rgba(255,200,120,0)'); g.fillStyle=gl; g.fillRect(0,0,W,H);
    g.fillStyle='#8a5a30'; g.fillRect(x-14,y-10,bw+28,bh+24); g.fillStyle='#f6ecd2'; g.fillRect(x,y,bw,bh); g.fillStyle='rgba(0,0,0,.08)'; g.fillRect(W/2-1,y,2,bh);
    g.globalAlpha=fade; g.fillStyle='#6a3a2a'; g.font=fontKR(24,'800'); g.textAlign='center'; g.fillText(TALES[bi][0],W/2,y+44); var lh=Math.min(34,(bh-96)/Math.max(1,lines.length)); g.fillStyle='#4a3a2a'; g.font=fontKR(Math.min(19,lh*.62),'600'); g.textAlign='left'; lines.forEach(function(l,i){ g.fillText(l,x+34,y+90+i*lh); }); g.globalAlpha=1; });
}});
})();
/* ═════════ 🎬 영화관 ═════════ */
(function(){
var PI=Math.PI;
function fontKR(px,w){ return (w||'700')+' '+px+'px "Noto Sans KR",system-ui,sans-serif,"Noto Color Emoji"'; }
EXP.reg({id:'cinema',match:/^(cgv|dx_clubs.*|nm_hall|townhall)$/,label:'🎬 영화 보기',open:function(done){
  var o=EXP.overlay('#05050a'), cv=document.createElement('canvas'); cv.style.cssText='position:absolute;inset:0;width:100%;height:100%'; o.appendChild(cv);
  var g=cv.getContext('2d'), W=0,H=0, alive=true, film=0, t0=performance.now()/1000;
  function fit(){ var d=Math.min(2,window.devicePixelRatio||1); W=innerWidth; H=innerHeight; cv.width=W*d; cv.height=H*d; g.setTransform(d,0,0,d,0,0); } fit(); window.addEventListener('resize',fit);
  var top=document.createElement('div'); top.style.cssText='position:absolute;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);display:flex;gap:8px'; o.appendChild(top);
  function close(){ alive=false; window.removeEventListener('resize',fit); try{ document.body.removeChild(o); }catch(e){} done(); }
  top.appendChild(EXP.btn('🎞 다음 영화',null,function(){ film=(film+1)%3; t0=performance.now()/1000; })); top.appendChild(EXP.btn('✕ 나가기',null,close));
  var title=['달 위의 고양이','바다로 간 우체부','별 모으는 곰'];
  (function f(){ if(!alive) return; requestAnimationFrame(f); var t=performance.now()/1000-t0; g.fillStyle='#05050a'; g.fillRect(0,0,W,H);
    var sw=Math.min(W*0.86,H*(H>W?.86:.56)*1.78), sh=sw/1.78, sx=(W-sw)/2, sy=Math.max(74,H*(H>W?.16:.1)); g.save(); g.beginPath(); g.rect(sx,sy,sw,sh); g.clip(); g.translate(sx,sy);
    if(film===0){ g.fillStyle='#10163a'; g.fillRect(0,0,sw,sh); for(var i=0;i<40;i++){ g.fillStyle='rgba(255,255,255,'+(0.4+0.4*Math.sin(t*2+i))+')'; g.fillRect((i*73)%sw,(i*41)%(sh*0.7),2,2); } g.fillStyle='#f6efd2'; g.beginPath(); g.arc(sw*0.5,sh*0.95,sh*0.55,PI,0); g.fill(); g.font=fontKR(sh*0.22,'400'); g.textAlign='center'; g.fillText('🐈',sw*0.5+Math.sin(t*0.6)*sw*0.2,sh*0.45+Math.abs(Math.sin(t*1.8))*-12); g.fillText('🚀',((t*0.08)%1.2)*sw,sh*0.2); }
    else if(film===1){ var gr=g.createLinearGradient(0,0,0,sh); gr.addColorStop(0,'#ffd8a0'); gr.addColorStop(0.55,'#ff9a7a'); gr.addColorStop(0.56,'#2a7ab0'); gr.addColorStop(1,'#0a3a6a'); g.fillStyle=gr; g.fillRect(0,0,sw,sh); g.font=fontKR(sh*0.2,'400'); g.textAlign='center'; g.fillText('⛵',((t*0.07)%1.2-0.1)*sw,sh*0.55+Math.sin(t*2)*6); g.fillText('✉️',sw*0.5+Math.sin(t)*sw*0.3,sh*0.25+Math.cos(t*1.3)*20); g.fillText('🐦',((t*0.1+0.5)%1.2)*sw,sh*0.15); }
    else { g.fillStyle='#14283a'; g.fillRect(0,0,sw,sh); g.fillStyle='#2a4a3a'; g.fillRect(0,sh*0.75,sw,sh); g.font=fontKR(sh*0.2,'400'); g.textAlign='center'; g.fillText('🐻',sw*0.3+Math.sin(t*0.7)*sw*0.1,sh*0.72); for(var k=0;k<5;k++){ var u=((t*0.25+k*0.2)%1); g.fillText('⭐',sw*(0.2+k*0.15),sh*(0.05+u*0.65)); } }
    g.restore(); g.fillStyle='rgba(255,255,255,.7)'; g.font=fontKR(Math.min(20,W/20),'800'); g.textAlign='center'; g.fillText('🎬 '+title[film],W/2,sy+sh+36);
    var gl=g.createRadialGradient(W/2,sy+sh/2,10,W/2,sy+sh/2,sw*0.7); gl.addColorStop(0,'rgba(255,255,255,.05)'); gl.addColorStop(1,'rgba(0,0,0,.6)'); g.fillStyle=gl; g.fillRect(0,0,W,H);
    /* 붉은 막과 주름, 맨 앞줄에 나란히 앉은 우리 셋 */ var cw=Math.max(sx+4,W*.09), ch=sy+sh+70; [0,1].forEach(function(m){ g.save(); if(m){ g.translate(W,0); g.scale(-1,1); } for(var f=0;f<4;f++){ var q=g.createLinearGradient(f*cw/4,0,(f+1)*cw/4,0); q.addColorStop(0,'#5a0f18'); q.addColorStop(.5,'#a3202e'); q.addColorStop(1,'#4a0c14'); g.fillStyle=q; g.fillRect(f*cw/4,0,cw/4+.6,ch-Math.sin(f*1.2)*6); } g.restore(); }); g.fillStyle='#7a1622'; g.fillRect(0,0,W,sy*.5); g.fillStyle='#c79a3a'; g.fillRect(0,sy*.5,W,4);
    var fl=g.createLinearGradient(0,ch,0,H); fl.addColorStop(0,'rgba(150,170,220,.16)'); fl.addColorStop(1,'rgba(20,20,40,0)'); g.fillStyle=fl; g.beginPath(); g.moveTo(sx,ch); g.lineTo(sx+sw,ch); g.lineTo(W*1.1,H); g.lineTo(-W*.1,H); g.fill();
    var R=Math.max(3,Math.min(7,Math.floor((H-ch-40)/64))); for(var r=0;r<R;r++){ var ry=ch+44+(H-ch-30)*Math.pow((r+.4)/R,1.25), z=.5+.75*(r+1)/R, sp0=46*z, n=Math.ceil(W/sp0)+1; for(var c=0;c<n;c++){ var x0=(c-(n-1)/2)*sp0+W/2, cc=c-((n-1)>>1), mid=r===R-1&&Math.abs(cc)<2; if(((c*7+r*5)%4)<2&&!mid){ g.fillStyle='#0f0f18'; g.beginPath(); g.arc(x0,ry-14*z,10*z,0,7); g.fill(); } if(mid){ var who=cc; g.fillStyle=who===0?'#2a1a16':who<0?'#16110f':'#a87848'; g.beginPath(); g.arc(x0,ry-15*z,12*z,0,7); g.fill(); if(who>0){ g.beginPath(); g.moveTo(x0-11*z,ry-20*z); g.lineTo(x0-8*z,ry-32*z); g.lineTo(x0-2*z,ry-25*z); g.moveTo(x0+11*z,ry-20*z); g.lineTo(x0+8*z,ry-32*z); g.lineTo(x0+2*z,ry-25*z); g.fill(); } else if(who===0) g.fillRect(x0-12*z,ry-15*z,24*z,14*z); } g.fillStyle='rgb('+Math.round(70+r*9)+',18,30)'; g.beginPath(); g.moveTo(x0-sp0*.42,ry+30*z); g.lineTo(x0-sp0*.42,ry); g.quadraticCurveTo(x0,ry-12*z,x0+sp0*.42,ry); g.lineTo(x0+sp0*.42,ry+30*z); g.fill(); } } })();
}});
})();
/* ═════════ 🔔 종 울리기 / 🌿 약 빻기 ═════════ */
(function(){
var PI=Math.PI;
function fontKR(px,w){ return (w||'700')+' '+px+'px "Noto Sans KR",system-ui,sans-serif,"Noto Color Emoji"'; }
var AC=null; function tone(f,d,type,v){ try{ AC=AC||new (window.AudioContext||window.webkitAudioContext)(); if(AC.state==='suspended') AC.resume(); var o=AC.createOscillator(), g=AC.createGain(), t=AC.currentTime; o.type=type||'sine'; o.frequency.value=f; g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(v||0.25,t+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t+(d||2)); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+(d||2)+0.05); }catch(e){} }
function ov(title,bg,done){ var o=EXP.overlay(bg), cv=document.createElement('canvas'); cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none'; o.appendChild(cv);
  var S={g:cv.getContext('2d'),W:0,H:0,alive:true}; function fit(){ var d=Math.min(2,devicePixelRatio||1); S.W=innerWidth; S.H=innerHeight; cv.width=S.W*d; cv.height=S.H*d; S.g.setTransform(d,0,0,d,0,0); } fit(); addEventListener('resize',fit);
  var tp=document.createElement('div'); tp.style.cssText='position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);display:flex;align-items:center;gap:8px;pointer-events:none'; var tt=document.createElement('div'); tt.className='exT'; tt.style.cssText='flex:1;color:#fff;font:700 15px system-ui;word-break:keep-all;text-shadow:0 1px 6px #000'; tt.textContent=title; tp.appendChild(tt); o.appendChild(tp);
  S.close=function(){ S.alive=false; removeEventListener('resize',fit); try{ document.body.removeChild(o); }catch(e){} done(); }; var xb=EXP.btn('✕ 나가기','pointer-events:auto',S.close); tp.appendChild(xb);
  S.loop=function(fn){ var l=performance.now(); (function f(){ if(!S.alive) return; requestAnimationFrame(f); var n=performance.now(), dt=Math.min(0.1,(n-l)/1000); l=n; fn(dt,n/1000); })(); };
  S.down=function(fn){ cv.addEventListener('pointerdown',function(e){ fn(e.clientX,e.clientY); }); }; return S; }

EXP.reg({id:'bell',match:/^(church|clocktower|pagoda|dx_temple.*|yeosu_temple.*|lighthouse|yeosu_light.*)$/,label:'🔔 종 울리기',open:function(done){
  var S=ov('🔔 종 — 줄을 당기듯 화면을 눌러요','#1a2038',done), g=S.g, swing=0, vel=0, rings=[], stars=[]; for(var i=0;i<60;i++) stars.push([Math.random(),Math.random()*0.6,Math.random()*6]);
  S.down(function(){ vel+=2.6; tone(392,3,'sine',0.3); tone(784,2,'sine',0.12); tone(1180,1.2,'sine',0.06); rings.push(0); });
  S.loop(function(dt,t){ var W=S.W,H=S.H; var gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#0c1230'); gr.addColorStop(1,'#3a3a5a'); g.fillStyle=gr; g.fillRect(0,0,W,H); stars.forEach(function(s){ g.fillStyle='rgba(255,255,255,'+(0.4+0.4*Math.sin(t*2+s[2]))+')'; g.fillRect(s[0]*W,s[1]*H,2,2); });
    vel+=(-swing*18-vel*0.9)*dt; swing+=vel*dt; var cx=W/2, top=H*0.12, len=Math.min(H*0.5,300);
    g.fillStyle='#5a3a22'; g.fillRect(cx-Math.min(W*0.35,240),top-14,Math.min(W*0.7,480),20);
    g.save(); g.translate(cx,top); g.rotate(swing*0.4); g.strokeStyle='#8a6a44'; g.lineWidth=8; g.beginPath(); g.moveTo(0,0); g.lineTo(0,40); g.stroke();
    g.fillStyle='#d8a838'; g.beginPath(); g.moveTo(-70,len); g.quadraticCurveTo(-70,len*0.45,-30,len*0.3); g.lineTo(30,len*0.3); g.quadraticCurveTo(70,len*0.45,70,len); g.closePath(); g.fill(); g.fillStyle='#f0c860'; g.fillRect(-60,len*0.55,120,8); g.fillStyle='#8a6a20'; g.beginPath(); g.arc(Math.sin(swing*3)*14,len+8,14,0,6.3); g.fill(); g.restore();
    rings=rings.map(function(r){ return r+dt; }).filter(function(r){ return r<2; }); rings.forEach(function(r){ g.strokeStyle='rgba(255,230,160,'+(0.5*(1-r/2))+')'; g.lineWidth=3; g.beginPath(); g.arc(cx,top+len,40+r*180,0,6.3); g.stroke(); });
    g.fillStyle='rgba(255,255,255,.55)'; g.font=fontKR(15,'600'); g.textAlign='center'; g.fillText('댕~ 소리가 멀리멀리 퍼져요',cx,H*0.92); });
}});

EXP.reg({id:'mortar',match:/^(pharmacy|dx_herb.*|dx_apiary.*|teahouse|dx_tea)$/,label:'🌿 약재 빻기',open:function(done){
  var S=ov('🌿 약재 빻기 — 절구를 빙글빙글 돌려요','#2a3a2a',done), g=S.g, ang=0, last=null, prog=0, dust=[], herb=['🌿','🍃','🌸','🍂'][(Math.random()*4)|0], msg='';
  var cv=S.g.canvas; cv.addEventListener('pointermove',function(e){ if(e.buttons===0&&e.pointerType==='mouse') return; var cx=S.W/2, cy=S.H*0.58, a=Math.atan2(e.clientY-cy,e.clientX-cx); if(last!==null){ var d=a-last; while(d>PI)d-=2*PI; while(d<-PI)d+=2*PI; ang+=d; prog=Math.min(1,prog+Math.abs(d)*0.008); if(Math.random()<0.3) tone(140+Math.random()*60,0.15,'triangle',0.08); if(Math.random()<0.5) dust.push({x:cx+Math.cos(a)*60,y:cy+Math.sin(a)*30,l:0,vx:(Math.random()-0.5)*40,vy:-30-Math.random()*40}); } last=a; });
  cv.addEventListener('pointerup',function(){ last=null; }); cv.addEventListener('pointerleave',function(){ last=null; });
  var rb=EXP.btn('새 약재',null,function(){ prog=0; herb=['🌿','🍃','🌸','🍂'][(Math.random()*4)|0]; msg=''; }); rb.style.cssText+=';position:absolute;bottom:20px;left:50%;transform:translateX(-50%)'; S.g.canvas.parentNode.appendChild(rb);
  S.loop(function(dt){ var W=S.W,H=S.H, cx=W/2, cy=H*0.58; g.fillStyle='#2a3a2a'; g.fillRect(0,0,W,H); g.fillStyle='#4a3a2a'; g.fillRect(0,H*0.75,W,H);
    g.fillStyle='#8a8a8e'; g.beginPath(); g.ellipse(cx,cy+20,130,70,0,0,PI); g.lineTo(cx-100,cy+20); g.fill(); g.fillStyle='#5a5a60'; g.beginPath(); g.ellipse(cx,cy,130,46,0,0,6.3); g.fill(); var gp=prog; g.fillStyle='rgb('+(Math.round(90-gp*30))+','+Math.round(140-gp*60)+','+Math.round(70-gp*20)+')'; g.beginPath(); g.ellipse(cx,cy+4,110*(1-0.1*gp),36,0,0,6.3); g.fill();
    g.font=fontKR(34*(1-gp*0.8),'400'); g.textAlign='center'; if(gp<0.95) for(var i=0;i<4;i++) g.fillText(herb,cx-40+i*26,cy+10+(i%2)*6);
    g.save(); g.translate(cx+Math.cos(ang)*50,cy-30+Math.sin(ang)*18); g.rotate(Math.sin(ang)*0.3); g.fillStyle='#9a9aa0'; g.fillRect(-9,-90,18,90); g.fillStyle='#b0b0b6'; g.beginPath(); g.arc(0,2,16,0,6.3); g.fill(); g.restore();
    dust.forEach(function(d){ d.l+=dt; d.x+=d.vx*dt; d.y+=d.vy*dt; g.fillStyle='rgba(160,220,120,'+(0.7*(1-d.l/0.9))+')'; g.fillRect(d.x,d.y,4,4); }); dust=dust.filter(function(d){ return d.l<0.9; });
    if(prog>=1&&!msg){ msg='곱게 갈렸어요! 향긋한 냄새 🌿'; tone(660,.4); tone(880,.5); } g.fillStyle='rgba(255,255,255,.8)'; g.font=fontKR(Math.min(20,W/18),'800'); g.textAlign='center'; g.fillText(msg||'원을 그리며 문질러요 ('+Math.round(prog*100)+'%)',cx,H*0.14); });
}});
})();
