/* experiences6.js — 아직 체험이 없던 건물에 활동 추가. 점수·보상·반복 요소 없음(그냥 해 보는 체험).
 *  🏹 국궁 활쏘기(연무대·국궁장·성문·행궁) · 🎤 노래방(노래방) · ⚾ 야구장 타격 / ⚽ 승부차기(경기장)
 *  🏺 도자기 빚기(공방·박물관) · 🎨 소용돌이 붓질(미술관·전시관) · 🔦 동굴 탐험(동굴 전부)
 *  🥩 굽기(갈비·통닭·호떡·와플) · 🛋️ 방 꾸미기(주민 집·작은 집·통나무집, 꾸민 모습은 저장됨)
 */
(function(){ if(!window.EXP) return;
var PI=Math.PI;
function fontKR(px,w){ return (w||'700')+' '+px+'px "Noto Sans KR","Noto Color Emoji",system-ui,sans-serif'; }
function curRoom(){ try{ return MODE; }catch(e){ return ''; } }
function roomName(id){ var L=window.BLD_REG||[]; for(var i=0;i<L.length;i++) if(L[i].id===id) return L[i].name||''; return ''; }
function rnd(seed){ var s=(seed>>>0)||1; return function(){ s=(Math.imul(s,1664525)+1013904223)>>>0; return s/4294967296; }; }
function hashStr(t){ var h=7; for(var i=0;i<t.length;i++) h=(Math.imul(h,31)+t.charCodeAt(i))>>>0; return h; }
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
var AC=null;
function tone(f,d,type,v,delay){ try{ AC=AC||new (window.AudioContext||window.webkitAudioContext)(); if(AC.state==='suspended') AC.resume(); var o=AC.createOscillator(), g=AC.createGain(), t=AC.currentTime+(delay||0); o.type=type||'sine'; o.frequency.value=f; g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(v||0.2,t+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t+(d||0.3)); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+(d||0.3)+0.05); }catch(e){} }
function thud(){ tone(120,0.18,'triangle',0.35); tone(70,0.25,'sine',0.3); }

/* 전체화면 캔버스 오버레이(공통). S.g 캔버스 컨텍스트, S.W/S.H 크기, S.loop(fn), S.ptr={down,move,up}, S.bar(버튼 줄) */
function ov(title,bg,done){
  var o=EXP.overlay(bg), cv=document.createElement('canvas'); cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none'; o.appendChild(cv);
  var S={g:cv.getContext('2d'),cv:cv,W:0,H:0,alive:true,ptr:{}};
  function fit(){ var d=Math.min(2,devicePixelRatio||1); S.W=innerWidth; S.H=innerHeight; cv.width=S.W*d; cv.height=S.H*d; S.g.setTransform(d,0,0,d,0,0); if(S.onfit) S.onfit(); } fit(); addEventListener('resize',fit);
  var tp=document.createElement('div'); tp.style.cssText='position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);display:flex;align-items:center;gap:8px;pointer-events:none;z-index:2';
  var tt=document.createElement('div'); tt.style.cssText='flex:1;color:#fff;font:700 15px system-ui;text-shadow:0 1px 6px #000'; tt.textContent=title; tp.appendChild(tt); o.appendChild(tp); S.title=tt;
  S.close=function(){ S.alive=false; removeEventListener('resize',fit); try{ document.body.removeChild(o); }catch(e){} done(); };
  tp.appendChild(EXP.btn('✕ 나가기','pointer-events:auto',S.close));
  S.loop=function(fn){ var l=performance.now(); (function f(){ if(!S.alive) return; requestAnimationFrame(f); var n=performance.now(), dt=Math.min(0.1,(n-l)/1000); l=n; try{ fn(dt,n/1000); }catch(e){ console.warn('[exp6]',e); } })(); };
  ['down','move','up'].forEach(function(k){ cv.addEventListener('pointer'+k,function(e){ if(S.ptr[k]) S.ptr[k](e.clientX,e.clientY,e); }); });
  cv.addEventListener('pointerleave',function(e){ if(S.ptr.up) S.ptr.up(e.clientX,e.clientY,e); });
  S.bar=function(items,pos){ var b=document.createElement('div'); b.style.cssText='position:absolute;left:0;right:0;'+(pos==='top'?'top:calc(env(safe-area-inset-top,0px) + 54px)':'bottom:calc(env(safe-area-inset-bottom,0px) + 16px)')+';display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:0 10px;z-index:2';
    items.forEach(function(it){ var x=EXP.btn(it[0],it[2]||'',it[1]); b.appendChild(x); }); o.appendChild(b); return b; };
  S.text=function(t,x,y,size,col,w){ var g=S.g; g.fillStyle=col||'rgba(255,255,255,.85)'; g.font=fontKR(size||16,w||'700'); g.textAlign='center'; g.fillText(t,x,y); };
  return S; }

EXP.ov6=ov; EXP.tone6=tone; EXP.thud6=thud; EXP.rnd6=rnd;   // 야외 지형 활동(terrain_acts.js)에서 재사용

/* ═════════ 🏹 국궁 활쏘기 ═════════ */
EXP.reg({id:'archery',match:/^(yeonmu|archery.*|gate_.*|haenggung|banghwa)$/,label:'🏹 국궁 활쏘기',open:function(done){
  var S=ov('🏹 국궁 — 조준점이 과녁 한가운데 올 때 화면을 눌러요 (한 순 = 5발)','#cfe6c0',done), g=S.g;
  var shots=[], flying=null, arrows=0, t0=0, speed=1, msg='', msgT=0;
  function geo(){ var W=S.W,H=S.H, R=Math.min(W*0.2,H*0.3); return {tx:W*0.78,ty:H*0.5,R:R,bx:W*0.14,by:H*0.62}; }
  function sight(t){ var G=geo(), s=speed; return {x:G.tx+Math.sin(t*1.7*s)*G.R*1.25+Math.sin(t*0.6*s)*G.R*0.2, y:G.ty+Math.cos(t*2.3*s)*G.R*1.25}; }
  function ring(x,y){ var G=geo(), d=Math.hypot(x-G.tx,y-G.ty)/G.R; return d<0.2?10:d<0.4?8:d<0.6?6:d<0.8?4:d<1?2:0; }
  function shoot(){ if(flying||arrows>=5) return; var s=sight(performance.now()/1000), G=geo(); flying={sx:G.bx,sy:G.by,ex:s.x,ey:s.y,t:0}; arrows++; tone(300,0.12,'sawtooth',0.15); }
  S.ptr.down=function(){ if(arrows>=5&&!flying){ return; } shoot(); };
  S.bar([['🔄 다시 한 순',function(){ shots=[]; arrows=0; flying=null; msg=''; speed=1; }],['⚡ 빠르게',function(){ speed=Math.min(2.2,speed+0.4); }],['🐢 느리게',function(){ speed=Math.max(0.5,speed-0.4); }]]);
  S.loop(function(dt,t){ var W=S.W,H=S.H, G=geo();
    var sk=g.createLinearGradient(0,0,0,H*0.55); sk.addColorStop(0,'#8cc8f0'); sk.addColorStop(1,'#e4f4ff'); g.fillStyle=sk; g.fillRect(0,0,W,H*0.55);
    g.fillStyle='#7ab0a0'; g.beginPath(); g.moveTo(0,H*0.55); for(var x=0;x<=W;x+=30) g.lineTo(x,H*0.42+Math.sin(x*0.011)*H*0.05+Math.sin(x*0.027)*H*0.02); g.lineTo(W,H*0.55); g.fill();
    g.fillStyle='#8ac26a'; g.fillRect(0,H*0.55,W,H*0.45); g.fillStyle='#78b258'; g.fillRect(0,H*0.75,W,H*0.25);
    // 과녁 받침
    g.fillStyle='#6a4a30'; g.fillRect(G.tx-6,G.ty,12,H*0.35); g.fillStyle='#8a6a48'; g.fillRect(G.tx-G.R*1.2,G.ty+G.R*0.9,G.R*2.4,10);
    var cols=['#f4f0e0','#222','#3a6ab8','#d8403a','#f2c230']; for(var i=0;i<5;i++){ g.fillStyle=cols[i]; g.beginPath(); g.arc(G.tx,G.ty,G.R*(1-i*0.2),0,PI*2); g.fill(); } g.strokeStyle='#6a4a30'; g.lineWidth=5; g.beginPath(); g.arc(G.tx,G.ty,G.R,0,PI*2); g.stroke();
    // 활 쏘는 사람(간단)
    g.fillStyle='#e8d8b8'; g.beginPath(); g.ellipse(G.bx-30,G.by-8,26,42,0,0,PI*2); g.fill(); g.fillStyle='#f4dcc0'; g.beginPath(); g.arc(G.bx-30,G.by-62,16,0,PI*2); g.fill(); g.fillStyle='#222'; g.fillRect(G.bx-48,G.by-80,36,10);
    g.strokeStyle='#5a3a20'; g.lineWidth=5; g.beginPath(); g.arc(G.bx+4,G.by-14,38,-PI*0.45,PI*0.45); g.stroke(); g.strokeStyle='rgba(60,40,20,.7)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(G.bx+4+38*Math.cos(-PI*0.45),G.by-14+38*Math.sin(-PI*0.45)); g.lineTo(G.bx+4+38*Math.cos(PI*0.45),G.by-14+38*Math.sin(PI*0.45)); g.stroke();
    shots.forEach(function(s){ g.strokeStyle='#4a3020'; g.lineWidth=3; g.beginPath(); g.moveTo(s.x,s.y); g.lineTo(s.x-46,s.y+8); g.stroke(); g.fillStyle='#d8403a'; g.beginPath(); g.moveTo(s.x-46,s.y+8); g.lineTo(s.x-60,s.y+2); g.lineTo(s.x-58,s.y+14); g.fill(); });
    if(flying){ flying.t+=dt/0.55; var f=Math.min(1,flying.t), x=flying.sx+(flying.ex-flying.sx)*f, y=flying.sy+(flying.ey-flying.sy)*f-Math.sin(f*PI)*H*0.12, a=Math.atan2((flying.ey-flying.sy)-Math.cos(f*PI)*PI*H*0.12,(flying.ex-flying.sx));
      g.save(); g.translate(x,y); g.rotate(a); g.strokeStyle='#4a3020'; g.lineWidth=3; g.beginPath(); g.moveTo(-40,0); g.lineTo(6,0); g.stroke(); g.fillStyle='#bbb'; g.beginPath(); g.moveTo(10,0); g.lineTo(2,-4); g.lineTo(2,4); g.fill(); g.restore();
      if(f>=1){ var sc=ring(flying.ex,flying.ey); shots.push({x:flying.ex,y:flying.ey,sc:sc}); thud(); msg=sc>=8?'🎯 관중!! '+sc+'점':sc>0?'관중 '+sc+'점':'아쉬워요… 빗나갔어요'; msgT=1.6; flying=null; } }
    else if(arrows<5){ var s=sight(t); g.strokeStyle='rgba(220,40,40,.9)'; g.lineWidth=2.5; g.beginPath(); g.arc(s.x,s.y,14,0,PI*2); g.moveTo(s.x-22,s.y); g.lineTo(s.x+22,s.y); g.moveTo(s.x,s.y-22); g.lineTo(s.x,s.y+22); g.stroke(); }
    var tot=shots.reduce(function(a,b){ return a+b.sc; },0), hit=shots.filter(function(b){ return b.sc>0; }).length;
    S.text('남은 화살 '+(5-arrows)+' · 합계 '+tot+' / 50 · 관중 '+hit+'발',W/2,H*0.14,Math.min(18,W/20),'#2a3a2a');
    if(msgT>0){ msgT-=dt; S.text(msg,W/2,H*0.24,Math.min(26,W/14),'#a02820','900'); }
    if(arrows>=5&&!flying&&shots.length>=5){ S.text(tot>=40?'🏅 명궁이세요!':tot>=25?'👏 훌륭한 한 순이에요':'🙂 한 순 더 해 볼까요?',W/2,H*0.32,Math.min(22,W/16),'#2a3a2a'); } });
}});

/* ═════════ 🎤 노래방 ═════════ */
EXP.reg({id:'karaoke',match:/^(s_noraebang|ys_noraebang|karaoke.*|.*noraebang.*)$/,label:'🎤 노래방',open:function(done){
  var S=ov('🎤 노래방 — 반짝반짝 작은 별 (화면을 눌러 박수·탬버린!)','#1a0a2a',done), g=S.g;
  var N={C:261.6,D:293.7,E:329.6,F:349.2,G:392,A:440};
  var L=[['반','짝','반','짝','작','은','별'],['아','름','답','게','비','치','네'],['동','쪽','하','늘','에','서','도'],['서','쪽','하','늘','에','서','도'],['반','짝','반','짝','작','은','별'],['아','름','답','게','비','치','네']];
  var PN=[['C','C','G','G','A','A','G'],['F','F','E','E','D','D','C'],['G','G','F','F','E','E','D'],['G','G','F','F','E','E','D'],['C','C','G','G','A','A','G'],['F','F','E','E','D','D','C']];
  var BEAT=[1,1,1,1,1,1,2];
  var tempo=0.5, playing=false, clock=0, idx=-1, notes=[], clap=[], conf=[];
  function build(){ notes=[]; var t=0; for(var l=0;l<6;l++){ for(var i=0;i<7;i++){ var d=BEAT[i]*tempo; notes.push({t:t,d:d,l:l,i:i,f:N[PN[l][i]]}); t+=d; } t+=tempo*0.5; } notes.total=t+tempo; } build();
  function start(){ playing=true; clock=-0.6; idx=-1; }
  S.ptr.down=function(x,y){ tone(900+Math.random()*500,0.08,'square',0.12); for(var k=0;k<10;k++) conf.push({x:x,y:y,vx:(Math.random()-0.5)*260,vy:-120-Math.random()*200,l:0,h:Math.random()*360}); };
  S.bar([['▶ 반주 시작',function(){ start(); }],['🐢 느리게',function(){ tempo=0.65; build(); if(playing) start(); }],['🎵 보통',function(){ tempo=0.5; build(); if(playing) start(); }],['⚡ 빠르게',function(){ tempo=0.35; build(); if(playing) start(); }]]);
  S.loop(function(dt,t){ var W=S.W,H=S.H;
    g.fillStyle='#1a0a2a'; g.fillRect(0,0,W,H);
    for(var i=0;i<5;i++){ var a=t*0.6+i*1.3, cx=W/2+Math.sin(a)*W*0.4, gr=g.createRadialGradient(cx,0,10,cx,H*0.5,H*0.9); gr.addColorStop(0,'hsla('+((t*40+i*70)%360)+',90%,60%,.35)'); gr.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gr; g.beginPath(); g.moveTo(cx,0); g.lineTo(cx-W*0.25,H); g.lineTo(cx+W*0.25,H); g.fill(); }
    var line=0, cur=null;
    if(playing){ clock+=dt; for(var n=0;n<notes.length;n++){ if(clock>=notes[n].t&&n>idx){ idx=n; tone(notes[n].f,notes[n].d*0.95,'triangle',0.22); tone(notes[n].f/2,notes[n].d*0.95,'sine',0.1); } } if(idx>=0){ cur=notes[idx]; line=cur.l; } if(clock>notes.total){ playing=false; idx=-1; } }
    var show=idx>=0?line:0, y=H*0.42, fs=Math.min(64,W/9);
    // 현재 줄 가사 + 부른 만큼 색칠
    var txt=L[show].join(''), sp=fs*1.05, x0=W/2-(7*sp)/2+sp/2;
    for(var k=0;k<7;k++){ var on=cur&&cur.l===show&&k<=cur.i, now=cur&&cur.l===show&&k===cur.i; g.font=fontKR(fs,'900'); g.textAlign='center'; g.lineWidth=7; g.strokeStyle='#000'; var yy=y+(now?-Math.abs(Math.sin((clock-cur.t)*PI/Math.max(0.2,cur.d)))*fs*0.35:0); g.strokeText(L[show][k],x0+k*sp,yy); g.fillStyle=on?'#ffe14a':'#fff'; g.fillText(L[show][k],x0+k*sp,yy); }
    var nxt=(show+1<6)?L[show+1].join(''):''; g.font=fontKR(Math.min(28,W/16),'700'); g.fillStyle='rgba(255,255,255,.55)'; g.textAlign='center'; g.fillText(nxt,W/2,y+fs*1.5);
    // 음 높이 표시(작은 점)
    if(cur){ var yp=H*0.31-({C:0,D:1,E:2,F:3,G:4,A:5}[PN[cur.l][cur.i]])*10; g.fillStyle='#7af0ff'; g.beginPath(); g.arc(W/2,yp,10,0,PI*2); g.fill(); }
    conf=conf.filter(function(c){ c.l+=dt; c.x+=c.vx*dt; c.y+=c.vy*dt; c.vy+=500*dt; g.fillStyle='hsla('+c.h+',90%,65%,'+(1-c.l/1.2)+')'; g.fillRect(c.x,c.y,7,7); return c.l<1.2; });
    S.text(playing?'🎶 함께 불러요':'▶ 반주 시작을 누르면 가사가 흘러요',W/2,H*0.14,Math.min(18,W/20)); });
}});

/* ═════════ ⚾ 야구장 / ⚽ 승부차기 ═════════ */
EXP.reg({id:'stadium',match:/^(kt_park|wc_stadium|stadium.*)$/,label:'⚽ 경기장 체험',open:function(done){
  var id=curRoom(), bat=(id==='kt_park'), g;
  var S=ov(bat?'⚾ 타격 연습 — 공이 커졌을 때 눌러서 스윙!':'⚽ 승부차기 — 골문 안을 눌러 슛! (골키퍼를 속여요)',bat?'#2a5a8a':'#2a7a3a',done); g=S.g;
  var n=0, goals=0, msg='', msgT=0;
  if(bat){
    var ball=null, hits=0, hr=0, swing=-1, fly=null, wait=0.8;
    function pitch(){ ball={t:0,dur:1.15-Math.min(0.35,n*0.03),cv:(Math.random()-0.5)*0.5}; swing=-1; }
    S.ptr.down=function(){ if(swing>=0||fly||!ball) return; swing=0; var p=ball.t/ball.dur;
      if(p>0.78&&p<1.0){ var q=Math.abs(p-0.9); if(q<0.045){ fly={t:0,hr:true}; hr++; hits++; msg='💥 홈런!!'; tone(520,0.3,'square',0.25); } else { fly={t:0,hr:false}; hits++; msg='👍 안타!'; tone(380,0.2,'square',0.2); } thud(); ball=null; }
      else { msg=p<=0.78?'스윙이 너무 빨라요':'조금 늦었어요'; ball.miss=1; } msgT=1.2; n++; };
    S.bar([['🔄 처음부터',function(){ n=0; hits=0; hr=0; ball=null; fly=null; wait=0.8; msg=''; }]]);
    S.loop(function(dt,t){ var W=S.W,H=S.H;
      var sk=g.createLinearGradient(0,0,0,H*0.5); sk.addColorStop(0,'#5aa8e8'); sk.addColorStop(1,'#cfe8f8'); g.fillStyle=sk; g.fillRect(0,0,W,H*0.5);
      g.fillStyle='#4a9a4a'; g.fillRect(0,H*0.4,W,H*0.6); g.fillStyle='#c8a070'; g.beginPath(); g.ellipse(W/2,H*0.78,W*0.3,H*0.14,0,0,PI*2); g.fill();
      for(var s=0;s<40;s++){ g.fillStyle='hsl('+(s*47%360)+',60%,60%)'; g.fillRect(W*0.04+s*(W*0.92/40),H*0.34-((s*7)%3)*8,10,12); } // 관중
      g.fillStyle='#3a6a3a'; g.fillRect(0,H*0.4,W,6);
      // 투수/포수 위치
      var zx=W/2, zy=H*0.62; g.strokeStyle='rgba(255,255,255,.6)'; g.lineWidth=2; g.strokeRect(zx-W*0.06,zy-H*0.09,W*0.12,H*0.18);
      if(!ball&&!fly&&n<10){ wait-=dt; if(wait<=0) pitch(); }
      if(ball){ ball.t+=dt; var p=Math.min(1.25,ball.t/ball.dur), r=4+p*34, bx=W/2+ball.cv*(1-p)*W*0.2, by=H*0.46+p*(H*0.2); g.fillStyle='#fff'; g.beginPath(); g.arc(bx,by,r,0,PI*2); g.fill(); g.strokeStyle='#c33'; g.lineWidth=2; g.beginPath(); g.arc(bx,by,r*0.7,-0.8,0.8); g.stroke();
        if(p>=1.25){ if(!ball.miss){ msg='스트라이크!'; msgT=1.2; n++; } ball=null; wait=0.9; } }
      if(fly){ fly.t+=dt; var f=fly.t/1.6, fx=W/2+f*W*(fly.hr?0.4:0.25), fy=H*0.62-Math.sin(Math.min(1,f)*PI)*H*(fly.hr?0.6:0.3)-f*H*0.1, fr=Math.max(3,26*(1-f)); g.fillStyle='#fff'; g.beginPath(); g.arc(fx,fy,fr,0,PI*2); g.fill(); if(f>=1){ fly=null; wait=0.9; } }
      // 타자(배트)
      if(swing>=0){ swing+=dt; if(swing>0.35) swing=-1; }
      var sa=swing<0?-1.2:-1.2+Math.min(1,swing/0.14)*2.6; g.save(); g.translate(W*0.36,H*0.8); g.rotate(sa); g.strokeStyle='#d8b070'; g.lineWidth=14; g.lineCap='round'; g.beginPath(); g.moveTo(0,0); g.lineTo(0,-H*0.3); g.stroke(); g.restore(); g.lineCap='butt';
      g.fillStyle='#d8403a'; g.beginPath(); g.ellipse(W*0.32,H*0.86,24,40,0,0,PI*2); g.fill();
      S.text('타석 '+Math.min(10,n)+' / 10 · 안타 '+hits+' · 홈런 '+hr,W/2,H*0.14,Math.min(18,W/20));
      if(msgT>0){ msgT-=dt; S.text(msg,W/2,H*0.24,Math.min(30,W/12),'#fff','900'); }
      if(n>=10&&!ball&&!fly) S.text(hr>=3?'🏆 거포 등장!':hits>=6?'👏 멋진 타격!':'🙂 한 번 더 해 볼까요?',W/2,H*0.32,Math.min(24,W/14),'#fff','900'); });
  } else {
    var kick=null, keeper={x:0.5,tx:0.5}, mark=null;
    function geo(){ var W=S.W,H=S.H; return {gx:W*0.2,gy:H*0.3,gw:W*0.6,gh:H*0.3}; }
    S.ptr.down=function(x,y){ if(kick||n>=5) return; var G=geo(); if(x<G.gx-40||x>G.gx+G.gw+40||y<G.gy-40||y>G.gy+G.gh+20) return;
      var u=(x-G.gx)/G.gw, v=(y-G.gy)/G.gh, zone=u<0.34?0:u<0.66?1:2, kz=[0.17,0.5,0.83];
      var dive=Math.random(), kk=dive<0.34?0:dive<0.67?1:2; if(Math.random()<0.25) kk=zone;
      kick={t:0,x:x,y:y,u:u,v:v,zone:zone,kz:kk}; keeper.tx=kz[kk]; n++; tone(180,0.15,'triangle',0.3); };
    S.bar([['🔄 처음부터',function(){ n=0; goals=0; kick=null; msg=''; keeper.x=keeper.tx=0.5; mark=null; }]]);
    S.loop(function(dt,t){ var W=S.W,H=S.H, G=geo();
      g.fillStyle='#2a7a3a'; g.fillRect(0,0,W,H); for(var i=0;i<8;i++){ g.fillStyle=i%2?'rgba(255,255,255,.04)':'rgba(0,0,0,.05)'; g.fillRect(0,H*0.2+i*H*0.1,W,H*0.1); }
      g.fillStyle='#1d5a2a'; g.fillRect(0,0,W,G.gy-10); for(var s=0;s<60;s++){ g.fillStyle='hsl('+(s*53%360)+',55%,60%)'; g.fillRect(W*0.02+s*(W*0.96/60),G.gy-50-((s*5)%4)*9,9,12); }
      // 골대
      g.strokeStyle='rgba(255,255,255,.35)'; g.lineWidth=1; for(var gx=0;gx<=12;gx++){ g.beginPath(); g.moveTo(G.gx+gx*G.gw/12,G.gy); g.lineTo(G.gx+gx*G.gw/12,G.gy+G.gh); g.stroke(); } for(var gy=0;gy<=6;gy++){ g.beginPath(); g.moveTo(G.gx,G.gy+gy*G.gh/6); g.lineTo(G.gx+G.gw,G.gy+gy*G.gh/6); g.stroke(); }
      g.strokeStyle='#fff'; g.lineWidth=8; g.beginPath(); g.moveTo(G.gx,G.gy+G.gh); g.lineTo(G.gx,G.gy); g.lineTo(G.gx+G.gw,G.gy); g.lineTo(G.gx+G.gw,G.gy+G.gh); g.stroke();
      // 골키퍼
      keeper.x+=(keeper.tx-keeper.x)*Math.min(1,dt*(kick?6:3)); var kx=G.gx+keeper.x*G.gw, ky=G.gy+G.gh*0.62; g.save(); g.translate(kx,ky); g.rotate((keeper.tx-0.5)*(kick?1.0:0)*0.8*(kick?Math.min(1,kick.t*3):0)); g.fillStyle='#f2c230'; g.beginPath(); g.ellipse(0,0,24,40,0,0,PI*2); g.fill(); g.fillStyle='#f4dcc0'; g.beginPath(); g.arc(0,-48,15,0,PI*2); g.fill(); g.strokeStyle='#f2c230'; g.lineWidth=9; g.beginPath(); g.moveTo(-22,-14); g.lineTo(-48,-40); g.moveTo(22,-14); g.lineTo(48,-40); g.stroke(); g.restore();
      // 공
      var bx=W/2, by=H*0.86, br=22;
      if(kick){ kick.t+=dt; var f=Math.min(1,kick.t/0.45); bx=W/2+(kick.x-W/2)*f; by=H*0.86+(kick.y-H*0.86)*f; br=22-12*f; if(kick.t>0.45&&!kick.done){ kick.done=1; var inGoal=kick.u>0.02&&kick.u<0.98&&kick.v>0.02&&kick.v<1, saved=inGoal&&kick.zone===kick.kz; if(!inGoal){ msg='😵 골문을 벗어났어요'; } else if(saved){ msg='🧤 막혔다!'; thud(); } else { msg='⚽ 골!!'; goals++; tone(660,0.25,'triangle',0.3); tone(880,0.3,'triangle',0.3,0.12); } msgT=1.5; mark={x:kick.x,y:kick.y}; } if(kick.t>1.3){ kick=null; keeper.tx=0.5; } }
      g.fillStyle='#fff'; g.beginPath(); g.arc(bx,by,br,0,PI*2); g.fill(); g.strokeStyle='#222'; g.lineWidth=2; g.beginPath(); g.arc(bx,by,br*0.45,0,PI*2); g.stroke();
      if(!kick&&n<5){ g.strokeStyle='rgba(255,255,255,.5)'; g.setLineDash([6,6]); g.lineWidth=2; g.strokeRect(G.gx,G.gy,G.gw,G.gh); g.setLineDash([]); }
      S.text('킥 '+n+' / 5 · 골 '+goals,W/2,H*0.12,Math.min(20,W/18));
      if(msgT>0){ msgT-=dt; S.text(msg,W/2,H*0.2,Math.min(30,W/12),'#fff','900'); }
      if(n>=5&&!kick) S.text(goals>=4?'🏆 최고의 키커!':goals>=2?'👏 잘 찼어요!':'🙂 한 번 더 해 볼까요?',W/2,H*0.7,Math.min(24,W/14),'#fff','900'); });
  }
}});

/* ═════════ 🏺 도자기 빚기 ═════════ */
EXP.reg({id:'pottery',match:/^(nl_delft|nl_clog|geojung|hs_museum|workshop|nl_cheese)$/,label:'🏺 도자기 빚기',open:function(done){
  var S=ov('🏺 물레 — 위아래로 끌며 좌우로 밀고 당겨 모양을 빚어요','#2a2018',done), g=S.g, N=44, prof=[], col='#f2ede4', delft=false, drag=false, spin=0, shade='#d8cfc0';
  for(var i=0;i<N;i++) prof.push(0.42);
  function geo(){ var W=S.W,H=S.H; return {cx:W/2,top:H*0.2,bot:H*0.78,maxR:Math.min(W*0.4,H*0.3)}; }
  function shape(x,y){ var G=geo(), row=Math.round((y-G.top)/(G.bot-G.top)*(N-1)); if(row<0||row>=N) return; var r=clamp(Math.abs(x-G.cx)/G.maxR,0.12,1); for(var d=-3;d<=3;d++){ var k=row+d; if(k<0||k>=N) continue; var w=Math.exp(-d*d/4); prof[k]+=(r-prof[k])*0.5*w; } }
  S.ptr.down=function(x,y){ drag=true; shape(x,y); }; S.ptr.move=function(x,y){ if(drag) shape(x,y); }; S.ptr.up=function(){ drag=false; };
  S.bar([['⚪ 흰색',function(){ col='#f2ede4'; shade='#d8cfc0'; }],['🔴 토기',function(){ col='#c8704a'; shade='#9a4a2a'; }],['🟢 청자',function(){ col='#9ac8b0'; shade='#6a9a84'; }],['🔵 델프트 무늬 켜기/끄기',function(){ delft=!delft; }],['🧽 처음 모양',function(){ for(var i=0;i<N;i++) prof[i]=0.42; }]]);
  S.loop(function(dt,t){ var W=S.W,H=S.H, G=geo(); spin+=dt*(drag?2.2:1.3); g.fillStyle='#2a2018'; g.fillRect(0,0,W,H);
    g.fillStyle='#5a4a3a'; g.beginPath(); g.ellipse(G.cx,G.bot+22,G.maxR*1.25,22,0,0,PI*2); g.fill(); g.fillStyle='#7a6a58'; g.fillRect(G.cx-14,G.bot+22,28,H*0.12); g.fillStyle='#9a8a74'; g.beginPath(); g.ellipse(G.cx,G.bot+14,G.maxR*1.25,20,0,0,PI*2); g.fill();
    var rowH=(G.bot-G.top)/(N-1);
    for(var i=N-1;i>=0;i--){ var r=prof[i]*G.maxR, y=G.top+i*rowH; var gr=g.createLinearGradient(G.cx-r,0,G.cx+r,0); gr.addColorStop(0,shade); gr.addColorStop(0.35,col); gr.addColorStop(0.6,col); gr.addColorStop(1,shade); g.fillStyle=gr; g.beginPath(); g.ellipse(G.cx,y,r,r*0.16+3,0,0,PI*2); g.fill();
      if(delft&&i>2&&i<N-3){ var band=(i%11); if(band===0||band===10){ g.fillStyle='#2a4a9a'; g.beginPath(); g.ellipse(G.cx,y,r,r*0.16+3,0,0,PI); g.fill(); } else if(band>=3&&band<=7){ for(var k=0;k<6;k++){ var a=spin+k*PI/3+(band%2)*PI/6, c=Math.cos(a); if(c>0.05){ g.fillStyle='rgba(42,74,154,'+(0.4+c*0.55)+')'; g.beginPath(); g.ellipse(G.cx+Math.sin(a)*r*0.93,y,Math.max(1.5,4*c),rowH*0.6,0,0,PI*2); g.fill(); } } } } }
    // 입구(윗면)
    g.fillStyle='#3a2a20'; g.beginPath(); g.ellipse(G.cx,G.top,prof[0]*G.maxR*0.9,prof[0]*G.maxR*0.14,0,0,PI*2); g.fill(); g.strokeStyle=col; g.lineWidth=3; g.beginPath(); g.ellipse(G.cx,G.top,prof[0]*G.maxR,prof[0]*G.maxR*0.16+3,0,0,PI*2); g.stroke();
    S.text('손가락으로 위아래를 훑으며 좌우로 밀고 당겨 보세요',W/2,H*0.12,Math.min(16,W/22)); });
}});

/* ═════════ 🎨 소용돌이 붓질 ═════════ */
EXP.reg({id:'swirl',match:/^(nl_vangogh|nl_rijks|nl_annefrank|ddp_hall|ddp_media|hg_sebit|s_book|suwon_lib)$/,label:'🎨 소용돌이 붓질',open:function(done){
  var S=ov('🎨 밤하늘에 붓질 — 끌어서 소용돌이 그리기','#0a1030',done), g=S.g, pal=['#f5d54a','#8fd0ff','#2a5ab8','#f4f4f0','#4aa890','#f08a3a'], ci=0, bs=10, last=null, ang=0;
  function paintBg(){ var W=S.W,H=S.H, gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#0a1440'); gr.addColorStop(1,'#1a3070'); g.fillStyle=gr; g.fillRect(0,0,W,H); var R=rnd(11); for(var i=0;i<26;i++){ var x=R()*W, y=R()*H*0.8, r=6+R()*16; for(var k=0;k<3;k++){ g.strokeStyle='rgba(245,213,74,'+(0.55-k*0.15)+')'; g.lineWidth=2.5; g.beginPath(); g.arc(x,y,r+k*6,0,PI*1.7); g.stroke(); } }
    g.fillStyle='#10182a'; g.beginPath(); g.moveTo(0,H); for(var x2=0;x2<=W;x2+=20) g.lineTo(x2,H*0.88-Math.sin(x2*0.012)*H*0.04); g.lineTo(W,H); g.fill(); }
  S.onfit=paintBg; paintBg();
  function dab(x,y){ ang+=0.5; var R=bs; g.strokeStyle=pal[ci]; g.lineWidth=Math.max(2,bs*0.28); g.lineCap='round'; for(var k=0;k<3;k++){ var a0=ang+k*2.1; g.beginPath(); g.arc(x+Math.cos(a0)*R*0.3,y+Math.sin(a0)*R*0.3,R*(0.5+k*0.28),a0,a0+PI*0.9); g.stroke(); } }
  S.ptr.down=function(x,y){ last={x:x,y:y}; dab(x,y); tone(300+Math.random()*100,0.05,'sine',0.04); };
  S.ptr.move=function(x,y){ if(!last) return; var d=Math.hypot(x-last.x,y-last.y); if(d>bs*0.5){ dab(x,y); last={x:x,y:y}; } };
  S.ptr.up=function(){ last=null; };
  var items=pal.map(function(c,i){ return ['●',function(){ ci=i; },'border-color:'+c+';color:'+c+';font-size:20px;padding:4px 12px']; });
  items.push(['작은 붓',function(){ bs=6; }]); items.push(['굵은 붓',function(){ bs=16; }]);
  items.push(['🧽 새 캔버스',function(){ paintBg(); }]);
  S.bar(items);
}});

/* ═════════ 🔦 동굴 탐험 ═════════ */
EXP.reg({id:'cavelight',match:/^(cave_\d+|cave_.*|tunnel_.*|dx_mushroom.*)$/,label:'🔦 동굴 탐험',open:function(done){
  var id=EXP.roomOverride||curRoom(), nm=roomName(id)||id, kind='crystal';
  if(/박쥐/.test(nm)) kind='bat'; else if(/광산/.test(nm)) kind='mine'; else if(/이끼/.test(nm)) kind='moss'; else if(/얼음/.test(nm)) kind='ice'; else if(/호박/.test(nm)) kind='amber';
  var K={crystal:{bg:'#241a3a',em:['💎','🔮','✨'],tx:'수정'},bat:{bg:'#1a1a24',em:['🦇','🦇','🕷️'],tx:'박쥐'},mine:{bg:'#2a2218',em:['⛏️','🪨','🔦','🪙'],tx:'광석'},moss:{bg:'#142418',em:['🍄','🌿','🐛'],tx:'이끼 버섯'},ice:{bg:'#18283a',em:['❄️','🧊','🐧'],tx:'얼음'},amber:{bg:'#2a1a10',em:['🟠','🪲','🦂'],tx:'호박'}}[kind];
  var S=ov(JOSA('🔦 '+nm+' — 손전등을 움직이며 숨은 '+K.tx+'을(를) 찾아 눌러요'),K.bg,done), g=S.g;
  var R=rnd(hashStr(id)), items=[], found=0, lx=0.5, ly=0.5, lit=false, off=document.createElement('canvas'), rock=[];
  for(var i=0;i<14;i++) items.push({u:0.08+R()*0.84,v:0.2+R()*0.7,e:K.em[i%K.em.length],f:0,ph:R()*6,s:30+R()*18});
  for(var j=0;j<90;j++) rock.push({u:R(),v:R(),r:6+R()*30,a:0.05+R()*0.12});
  S.ptr.move=function(x,y){ lx=x/S.W; ly=y/S.H; lit=true; }; S.ptr.down=function(x,y){ lx=x/S.W; ly=y/S.H; lit=true; var W=S.W,H=S.H, rad=Math.min(W,H)*0.22;
    items.forEach(function(it){ if(it.f) return; var ix=it.u*W, iy=it.v*H; if(Math.hypot(x-ix,y-iy)<it.s*0.9&&Math.hypot(x-ix,y-iy)<rad){ it.f=1; found++; tone(660+found*40,0.3,'triangle',0.25); tone(990+found*40,0.25,'sine',0.12,0.08); } }); };
  S.loop(function(dt,t){ var W=S.W,H=S.H, rad=Math.min(W,H)*0.22; if(off.width!==W||off.height!==H){ off.width=W; off.height=H; }
    g.fillStyle=K.bg; g.fillRect(0,0,W,H); rock.forEach(function(r){ g.fillStyle='rgba(255,255,255,'+r.a+')'; g.beginPath(); g.ellipse(r.u*W,r.v*H,r.r*1.4,r.r,r.u*3,0,PI*2); g.fill(); });
    g.fillStyle='rgba(0,0,0,.35)'; g.beginPath(); g.moveTo(0,0); for(var x=0;x<=W;x+=24) g.lineTo(x,H*0.1+Math.sin(x*0.03)*12); g.lineTo(W,0); g.fill(); for(var s=0;s<9;s++){ var sx=W*(s+0.5)/9; g.fillStyle='rgba(0,0,0,.4)'; g.beginPath(); g.moveTo(sx-14,0); g.lineTo(sx,H*0.1+Math.sin(sx*0.03)*12+30+(s%3)*14); g.lineTo(sx+14,0); g.fill(); }
    items.forEach(function(it){ var bob=kind==='bat'?Math.sin(t*3+it.ph)*8:0; g.font=fontKR(it.s*(it.f?1.25:1)); g.textAlign='center'; g.globalAlpha=it.f?1:0.95; g.fillText(it.e,it.u*W+(kind==='bat'?Math.cos(t*2+it.ph)*10:0),it.v*H+bob); g.globalAlpha=1; if(it.f){ g.strokeStyle='rgba(255,230,120,.9)'; g.lineWidth=3; g.beginPath(); g.arc(it.u*W,it.v*H-it.s*0.3,it.s*0.8,0,PI*2); g.stroke(); } });
    // 어둠 마스크 + 손전등 구멍
    var m=off.getContext('2d'); m.globalCompositeOperation='source-over'; m.fillStyle='rgba(0,0,0,'+(lit?0.965:0.985)+')'; m.fillRect(0,0,W,H); m.globalCompositeOperation='destination-out';
    var cx=(lit?lx:0.5)*W, cy=(lit?ly:0.55)*H, fl=1+Math.sin(t*9)*0.015, gr=m.createRadialGradient(cx,cy,rad*0.15,cx,cy,rad*fl); gr.addColorStop(0,'rgba(0,0,0,1)'); gr.addColorStop(0.7,'rgba(0,0,0,.85)'); gr.addColorStop(1,'rgba(0,0,0,0)'); m.fillStyle=gr; m.beginPath(); m.arc(cx,cy,rad*fl,0,PI*2); m.fill();
    items.forEach(function(it){ if(it.f){ var gr2=m.createRadialGradient(it.u*W,it.v*H,2,it.u*W,it.v*H,it.s*1.3); gr2.addColorStop(0,'rgba(0,0,0,.9)'); gr2.addColorStop(1,'rgba(0,0,0,0)'); m.fillStyle=gr2; m.beginPath(); m.arc(it.u*W,it.v*H,it.s*1.3,0,PI*2); m.fill(); } });
    g.drawImage(off,0,0,W,H); g.strokeStyle='rgba(255,240,180,.25)'; g.lineWidth=2; g.beginPath(); g.arc(cx,cy,rad*fl*0.98,0,PI*2); g.stroke();
    S.text(found>=items.length?'🎉 모두 찾았어요! ('+found+' / '+items.length+')':'찾은 '+K.tx+' '+found+' / '+items.length+(lit?'':' · 화면을 만져 손전등을 켜요'),W/2,H*0.94,Math.min(18,W/20)); });
}});

/* ═════════ 🥩 굽기 ═════════ */
EXP.reg({id:'grill',match:/^(galbi|chicken\d+|booth4|nl_waffle|nl_cafe|hanok_tea|palsal_market|myeong)$/,label:'🥩 굽기',open:function(done){
  var id=curRoom(), F={galbi:['🥩','갈비',0.16],booth4:['🥞','호떡',0.2],nl_waffle:['🧇','와플',0.2],myeong:['🥟','만두',0.22],nl_cafe:['🥐','크루아상',0.18],hanok_tea:['🍘','가래떡',0.18],palsal_market:['🍢','꼬치',0.2]}[id]||(/^chicken/.test(id)?['🍗','통닭',0.15]:['🥩','고기',0.17]);
  var S=ov('🥩 '+F[1]+' 굽기 — 노릇할 때(초록 구간) 눌러서 꺼내요','#201410',done), g=S.g, slots=[], fx=[], tally={perfect:0,total:0};
  for(var i=0;i<6;i++) slots.push({d:Math.random()*0.2,rate:F[2]*(0.8+Math.random()*0.5),cool:0});
  function pos(i){ var W=S.W,H=S.H, cw=Math.min(W*0.28,H*0.3), cols=3, c=i%cols, r=Math.floor(i/cols); return {x:W/2+(c-1)*cw*1.2,y:H*0.42+r*cw*1.25,r:cw*0.5}; }
  S.ptr.down=function(x,y){ for(var i=0;i<6;i++){ var p=pos(i), s=slots[i]; if(s.cool>0) continue; if(Math.hypot(x-p.x,y-p.y)<p.r*1.1){ var d=s.d, v=d<0.55?'덜 익었어요 😬':d<0.85?'조금만 더! 🙂':d<1.15?'딱 좋아요! 😋':d<1.4?'살짝 탔어요 😅':'숯이 됐어요 🔥'; tally.total++; if(d>=0.85&&d<1.15){ tally.perfect++; tone(880,0.2,'triangle',0.25); tone(1320,0.25,'triangle',0.2,0.08); } else tone(200,0.2,'sawtooth',0.12); fx.push({x:p.x,y:p.y-p.r,t:v,l:0}); s.cool=0.9; s.d=0; s.rate=F[2]*(0.8+Math.random()*0.5); } } };
  S.loop(function(dt,t){ var W=S.W,H=S.H; g.fillStyle='#201410'; g.fillRect(0,0,W,H);
    var gr=g.createLinearGradient(0,H*0.2,0,H); gr.addColorStop(0,'#3a2a22'); gr.addColorStop(1,'#a02a10'); g.fillStyle=gr; g.fillRect(W*0.08,H*0.2,W*0.84,H*0.72); g.strokeStyle='rgba(0,0,0,.5)'; g.lineWidth=3; for(var l=0;l<22;l++){ g.beginPath(); g.moveTo(W*0.08+l*(W*0.84/21),H*0.2); g.lineTo(W*0.08+l*(W*0.84/21),H*0.92); g.stroke(); }
    for(var e=0;e<30;e++){ g.fillStyle='rgba(255,'+Math.round(90+Math.sin(t*6+e)*60)+',20,.12)'; g.beginPath(); g.arc(W*0.1+(e*37%100)/100*W*0.8,H*0.9-((t*60+e*13)%40),4+(e%3)*2,0,PI*2); g.fill(); }
    for(var i=0;i<6;i++){ var s=slots[i], p=pos(i); if(s.cool>0){ s.cool-=dt; continue; } s.d+=dt*s.rate; var d=s.d;
      g.save(); g.translate(p.x,p.y); g.font=fontKR(p.r*1.6); g.textAlign='center'; g.textBaseline='middle'; g.fillText(F[0],0,0); g.globalAlpha=clamp(d*0.55,0,0.78); g.fillStyle=d<1.1?'#8a5a20':'#1a1008'; g.beginPath(); g.arc(0,0,p.r*0.8,0,PI*2); g.fill(); g.globalAlpha=1; g.restore(); g.textBaseline='alphabetic';
      var gw=p.r*1.6, gx=p.x-gw/2, gy=p.y+p.r*1.0; g.fillStyle='rgba(0,0,0,.55)'; g.fillRect(gx,gy,gw,9); g.fillStyle='#6ac060'; g.fillRect(gx+gw*(0.85/1.6),gy,gw*(0.3/1.6),9); g.fillStyle='#fff'; g.fillRect(gx+gw*Math.min(1,d/1.6)-2,gy-3,4,15);
      if(d>0.9&&d<1.2&&Math.random()<0.2) fx.push({x:p.x+(Math.random()-0.5)*p.r,y:p.y-p.r*0.6,t:'♨',l:0.4,sm:1}); }
    fx=fx.filter(function(f){ f.l+=dt; f.y-=40*dt; var a=1-f.l/(f.sm?1:1.6); if(a<=0) return false; g.globalAlpha=a; g.font=fontKR(f.sm?20:Math.min(22,W/18),'900'); g.textAlign='center'; g.fillStyle=f.sm?'#fff':'#ffe9a0'; g.fillText(f.t,f.x,f.y); g.globalAlpha=1; return true; });
    S.text('딱 좋은 '+F[1]+' '+tally.perfect+'개 / 꺼낸 '+F[1]+' '+tally.total+'개',W/2,H*0.13,Math.min(18,W/20)); });
}});

/* ═════════ 🛋️ 방 꾸미기 (저장됨) ═════════ */
EXP.reg({id:'homedeco',match:/^(home\d+|hut\d+|cabin\d+|jai)$/,label:'🛋️ 방 꾸미기',open:function(done){
  var id=curRoom(), KEY='xp6_deco_'+id, st={wall:'#f2e0c0',floor:'#c8a070',it:[]};
  try{ var sv=JSON.parse(localStorage.getItem(KEY)||'null'); if(sv&&sv.it) st=sv; }catch(e){}
  var S=ov('🛋️ 방 꾸미기 — 가구를 고르고 방을 눌러 놓아요 (자동 저장)','#3a2a20',done), g=S.g, sel='🛋️', walls=['#f2e0c0','#cfe6f0','#f4d0d8','#d6ecd0','#e6d8f4','#3a4a6a'], floors=['#c8a070','#a88458','#e8e0d0','#7a8a6a'];
  var items=['🛋️','🛏️','🪑','🪴','📚','🖼️','🕯️','🧸','🪞','🧺','🎹','🐈','⛲','📺','🖥️','🚲'];
  function save(){ try{ localStorage.setItem(KEY,JSON.stringify(st)); }catch(e){} }
  function geo(){ var W=S.W,H=S.H, rw=Math.min(W*0.92,(H*0.62)*1.7); return {x:(W-rw)/2,y:H*0.2,w:rw,h:H*0.56,hz:H*0.2+H*0.56*0.42}; }
  S.ptr.down=function(x,y){ var G=geo(); if(x<G.x||x>G.x+G.w||y<G.y||y>G.y+G.h) return;
    // 이미 놓인 것 위를 누르면 치움
    for(var i=st.it.length-1;i>=0;i--){ var it=st.it[i]; if(Math.hypot(x-it.x,y-it.y)<it.s*0.55){ st.it.splice(i,1); save(); tone(260,0.1,'triangle',0.15); return; } }
    var sz=26+Math.max(0,(y-G.hz))/(G.y+G.h-G.hz)*40; if(window.IKEA&&IKEA.byId[sel]) sz*=IKEA.scale(sel)*1.1; st.it.push({e:sel,x:x,y:y,s:sz}); if(st.it.length>80) st.it.shift(); save(); tone(520,0.1,'triangle',0.18); };
  var bar1=items.map(function(e){ return [e,function(){ sel=e; tone(400,0.05,'sine',0.1); },'font-size:22px;padding:4px 9px']; });
  var pn=window.IKEA?IKEA.panel(S.cv.parentNode,function(id){ sel=id; tone(400,0.05,'sine',0.1); },items):null; if(!pn) S.bar(bar1); else sel=IKEA.items[0].id;
  var wallBtns=walls.map(function(c){ return ['벽',function(){ st.wall=c; save(); },'background:'+c+';color:#222;padding:5px 10px']; }).concat(floors.map(function(c){ return ['바닥',function(){ st.floor=c; save(); },'background:'+c+';color:#222;padding:5px 10px']; })).concat([['🧹 비우기',function(){ st.it=[]; save(); }]]);
  S.bar(wallBtns,'top');
  S.loop(function(dt,t){ var W=S.W,H=S.H, G=geo(); g.fillStyle='#3a2a20'; g.fillRect(0,0,W,H);
    g.fillStyle=st.wall; g.fillRect(G.x,G.y,G.w,G.hz-G.y); g.fillStyle=st.floor; g.fillRect(G.x,G.hz,G.w,G.y+G.h-G.hz); g.fillStyle='rgba(0,0,0,.18)'; g.fillRect(G.x,G.hz-8,G.w,8);
    g.strokeStyle='rgba(0,0,0,.08)'; g.lineWidth=1; for(var k=1;k<10;k++){ g.beginPath(); g.moveTo(G.x+G.w/2+(k-5)*G.w*0.05,G.hz); g.lineTo(G.x+G.w/2+(k-5)*G.w*0.14,G.y+G.h); g.stroke(); }
    // 창문
    g.fillStyle='#bfe4ff'; g.fillRect(G.x+G.w*0.38,G.y+(G.hz-G.y)*0.18,G.w*0.24,(G.hz-G.y)*0.5); g.strokeStyle='#fff'; g.lineWidth=5; g.strokeRect(G.x+G.w*0.38,G.y+(G.hz-G.y)*0.18,G.w*0.24,(G.hz-G.y)*0.5); g.beginPath(); g.moveTo(G.x+G.w*0.5,G.y+(G.hz-G.y)*0.18); g.lineTo(G.x+G.w*0.5,G.y+(G.hz-G.y)*0.68); g.stroke();
    var L=st.it.slice().sort(function(a,b){ return a.y-b.y; }); L.forEach(function(it){ g.fillStyle='rgba(0,0,0,.15)'; g.beginPath(); g.ellipse(it.x,it.y+it.s*0.4,it.s*0.45,it.s*0.12,0,0,PI*2); g.fill(); if(window.IKEA&&IKEA.byId[it.e]){ IKEA.draw(g,it.e,it.x,it.y,it.s*1.0); return; } g.fillStyle='#fff'; g.font=fontKR(it.s); g.textAlign='center'; g.fillText(it.e,it.x,it.y+it.s*0.35); });
    S.text('선택: '+((window.IKEA&&IKEA.byId[sel])?IKEA.byId[sel].name:sel)+' · 다시 누르면 치워요',W/2,G.y+G.h+22,12,'rgba(255,255,255,.7)'); });
}});
})();
