/* exp_tune.js — 🎣🔨🏹🥩 체험 오버레이(EXP) 4종의 조작을 서로 다르게 바꾼다 (experiences*.js 가 먼저 로드되어야 함)
 *  · 낚시   : 입질 방향 힌트 → 챔질 → 누른 채 릴 감기 + 손가락으로 물고기가 당기는 쪽을 따라가 장력 관리
 *  · 망치질 : 모루 위로 흘러오는 박자(●)에 맞춰 치기 + 풀무질(꾹)로 쇠의 온도를 붉게 유지
 *  · 국궁   : 누르고 있는 동안 활을 당겨 숨 고르기(흔들림 감소) + 바람 깃발 읽고 반대쪽으로 보정 → 떼면 발사
 *  · 굽기   : 6칸 불판, 한쪽 면이 익을 때 눌러 뒤집고 반대 면이 익으면 꺼내기(칸마다 불 세기가 달라요)
 *  체험 id·match·label 은 그대로라서 방 연결과 저장·보상(원래 없음)은 달라지지 않는다. 오버레이는 닫으면 rAF 가 멈춘다.
 */
(function(){
'use strict';
if(!window.EXP||!EXP.ov6||!EXP.list) return;
var PI=Math.PI, tone=EXP.tone6;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function F(px,w){ return (w||'700')+' '+px+'px "Noto Sans KR",system-ui,sans-serif,"Noto Color Emoji"'; }
function find(id){ for(var i=0;i<EXP.list.length;i++) if(EXP.list[i].id===id) return EXP.list[i]; return null; }
function circ(g,x,y,r,fill,stroke,lw){ g.beginPath(); g.arc(x,y,r,0,7); if(fill){ g.fillStyle=fill; g.fill(); } if(stroke){ g.strokeStyle=stroke; g.lineWidth=lw||2; g.stroke(); } }
EXP.tune={live:0};
function reg(id,fn){ var e=find(id); if(e){ e.open=function(done){ EXP.tune.live++; fn(function(){ EXP.tune.live--; done(); }); }; e.tuned=true; } }

/* ═════════ 🎣 낚시 ═════════ */
reg('fishing',function(done){
  var S=EXP.ov6('🎣 낚시 — 던지고 → 입질 방향을 보고 챔질 → 누른 채 감으며 물고기를 따라가요','#0a3a5a',done), g=S.g;
  var FISH=[['🐟','붕어',.34,1.3],['🐠','열대어',.42,1.0],['🐡','복어',.52,.9],['🦑','오징어',.58,.8],['🐙','문어',.68,.65],['🐢','거북이',.6,1.2],['🥾','낡은 장화',.1,2]];
  var st='idle', t=0, biteAt=0, nibbleDir=1, hookT=0, fish=null, dir=1, dirT=0, T=.3, prog=.25, px=null, reel=false, rx=0, msg='화면을 눌러 낚싯줄을 던져요', msgT=0, caught=[], wave=0, snaps=0, bob=0;
  function say(m,s){ msg=m; msgT=s||2.4; }
  function say0(){ }
  S.ptr.down=function(x){ if(st==='idle'||st==='done'){ st='wait'; t=0; biteAt=1.6+Math.random()*3.4; say('…찌를 지켜봐요',3); tone(300,.15,'sine',.15); }
    else if(st==='nibble'){ if(t<1.1){ st='fight'; var r=Math.random(), ft=FISH[Math.floor(Math.random()*FISH.length)]; fish={e:ft[0],n:ft[1],s:ft[2],q:ft[3]}; dir=nibbleDir; dirT=.9; T=.3; prog=.28; reel=true; px=x; say('🎣 걸렸다! 누른 채 감고, 물고기 쪽으로 손가락을 따라가요',3.5); tone(660,.12,'triangle',.2); } }
    else if(st==='fight'){ reel=true; px=x; }
    else if(st==='wait'){ if(t<biteAt-.7){ st='idle'; say('너무 일렀어요. 다시 던져요'); } } };
  S.ptr.move=function(x){ if(st==='fight'&&reel) px=x; }; S.ptr.up=function(){ reel=false; };
  S.bar([['🔄 처음부터',function(){ st='idle'; caught=[]; say('다시 던져요'); }]]);
  S.loop(function(dt,tm){ var W=S.W,H=S.H; wave+=dt; t+=dt; msgT=Math.max(0,msgT-dt); var bx=W*.5, by=H*.52;
    if(st==='wait'&&t>=biteAt){ st='nibble'; t=0; nibbleDir=Math.random()<.5?-1:1; tone(180,.25,'square',.12); }
    else if(st==='nibble'&&t>1.3){ st='idle'; say('입질을 놓쳤어요. 다시 던져요'); }
    if(st==='fight'){ dirT-=dt; if(dirT<=0){ dir=Math.random()<.5?-1:1; dirT=(.7+Math.random()*.9)/fish.q; if(fish.s>.5&&Math.random()<.4) dir=-dir; tone(dir>0?330:260,.06,'square',.08); }
      var a=0; if(reel&&px!=null){ var r=clamp((px-W/2)/(W*.3),-1,1); a=clamp(r*dir,-1,1); } var follow=Math.max(0,a), against=Math.max(0,-a); var base=reel?(.42+.5*fish.s*(1-follow)+.12*against):(.12+.3*fish.s*(1-follow)); T+=(base-T)*Math.min(1,dt*2.6);
      if(reel&&T>=.25&&T<=.88) prog+=dt*.17*(1-fish.s*.35); else if(reel&&T>.88) prog+=dt*.03; else prog-=dt*.09*fish.s*(reel?.5:1);
      rx+=(dir*(W*.2)-rx)*Math.min(1,dt*3); if(T>=1){ st='done'; snaps++; say('💥 줄이 끊어졌어요! 장력이 너무 높았어요',3); tone(150,.4,'sawtooth',.2); fish=null; reel=false; }
      else if(prog<=0){ st='done'; say('😢 놓쳤어요… 물고기가 멀리 갔어요',3); fish=null; reel=false; }
      else if(prog>=1){ st='done'; caught.push(fish.e); say(fish.e+' '+fish.n+' 잡았다! ('+caught.length+'마리)',3.2); tone(660,.2,'triangle',.25); tone(990,.3,'triangle',.22); reel=false; hookT=2; } }
    var gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#ffcf9a'); gr.addColorStop(.38,'#ffa87a'); gr.addColorStop(.39,'#2a8ab8'); gr.addColorStop(1,'#0a2a4a'); g.fillStyle=gr; g.fillRect(0,0,W,H); g.fillStyle='#ffe8a0'; circ(g,W*.8,H*.3,30,'#ffe8a0');
    g.strokeStyle='rgba(255,255,255,.25)'; g.lineWidth=2; for(var i=0;i<9;i++){ g.beginPath(); for(var x=0;x<=W;x+=20) g.lineTo(x,H*.42+i*36+Math.sin(x*.02+wave*1.5+i)*5); g.stroke(); }
    var fx=bx+(st==='fight'?rx:0), fy=by+(st==='fight'?(1-prog)*60-20:0)+Math.sin(wave*1.6)*3+(st==='nibble'?Math.abs(Math.sin(t*14))*9:0); if(st==='nibble') fx+=nibbleDir*Math.sin(t*9)*10;
    g.fillStyle='#6a4a2a'; g.fillRect(W*.06,H*.1,8,H*.4); var tip=[W*.06+4,H*.1]; if(st!=='idle'&&st!=='done'){ g.strokeStyle='rgba(255,255,255,.8)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(tip[0],tip[1]); g.quadraticCurveTo(W*.25,H*.05,fx,fy-10); g.stroke(); circ(g,fx,fy,11,'#e8584a'); g.fillStyle='#fff'; g.fillRect(fx-11,fy-1,22,5); }
    if(st==='nibble'){ g.fillStyle='rgba(255,230,120,.95)'; g.font=F(30,'900'); g.textAlign='center'; g.fillText((nibbleDir<0?'⬅ ':'')+'입질! 지금 눌러요!'+(nibbleDir>0?' ➡':''),W/2,H*.3); }
    if(st==='fight'){ g.font=F(44,'400'); g.textAlign='center'; g.fillStyle='#fff'; g.fillText(fish.e,fx,fy+44); g.font=F(26,'900'); g.fillStyle='rgba(255,255,255,.9)'; g.fillText(dir<0?'⬅ 물고기가 왼쪽으로':'물고기가 오른쪽으로 ➡',W/2,H*.2);
      var mx=W*.88, my=H*.3, mh=H*.4; g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(mx-14,my,28,mh); g.fillStyle='rgba(80,200,100,.55)'; g.fillRect(mx-14,my+mh*(1-.88),28,mh*(.88-.25)); g.fillStyle=T>.88?'#ff5a4a':'#fff'; g.fillRect(mx-20,my+mh*(1-T)-4,40,8); g.fillStyle='#fff'; g.font=F(12,'800'); g.fillText('장력',mx,my-8);
      g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(W*.15,H*.86,W*.7,12); g.fillStyle='#ffb84a'; g.fillRect(W*.15,H*.86,W*.7*clamp(prog,0,1),12); g.fillStyle='#fff'; g.fillText('끌어올린 정도',W/2,H*.86-6);
      if(px!=null&&reel){ circ(g,px,H*.74,18,'rgba(255,255,255,.25)','#fff',3); g.font=F(16,'900'); g.fillText(dir<0?'◀ 이쪽으로':'이쪽으로 ▶',W/2,H*.72); } }
    if(hookT>0){ hookT-=dt; g.font=F(90,'400'); g.textAlign='center'; g.fillText(caught[caught.length-1]||'',W/2,H*.4+Math.sin(wave*5)*8); }
    g.font=F(Math.min(22,W/17),'800'); g.textAlign='center'; g.fillStyle='rgba(255,255,255,'+(msgT>0||st==='idle'?.95:.6)+')'; g.fillText(msg,W/2,H*.8); if(caught.length){ g.font=F(20,'400'); g.fillText(caught.slice(-8).join(' '),W/2,H*.07+30); } });
  S.dbg={state:function(){ return st; },nibbleDir:function(){ return nibbleDir; },fish:function(){ return {dir:dir,T:T,prog:prog,fish:fish}; },press:function(x){ S.ptr.down(x); },move:function(x){ S.ptr.move(x); },release:function(){ S.ptr.up(); },caught:function(){ return caught.length; }}; EXP.tune.fishing=S.dbg; });

/* ═════════ 🔨 망치질 ═════════ */
reg('forge',function(done){
  var S=EXP.ov6('🔨 대장간 — 풀무질(꾹)로 쇠를 붉게 달구고, 흘러오는 ● 박자에 맞춰 모루를 쳐요','#1a0e08',done), g=S.g;
  var ITEMS=[['⚔️','단검'],['🔪','식칼'],['⛏️','곡괭이'],['🪓','도끼'],['🔱','작살']];
  var temp=.7, shape=0, notes=[], clock=0, beat=0, BPM=96, pats=[[1,0,1,1],[1,1,0,1],[1,0,1,0],[1,1,1,0]], pat=null, pi=0, bumped=false, flash=0, sparks=[], msg='풀무질 버튼을 누르고 있어요', msgT=0, made=[], item=0, good=0, miss=0, wait=0, lastHit=0;
  function nextPat(){ pat=pats[Math.floor(Math.random()*pats.length)]; pi=0; }
  nextPat(); var HZ=function(){ return S.W*.28; }; var SPD=function(){ return S.W*.34; };
  function addNote(){ notes.push({x:S.W+30,hit:false}); }
  var holdBtn=document.createElement('button'); holdBtn.textContent='🌬️ 풀무질 (꾹)'; holdBtn.style.cssText='position:absolute;left:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 16px);min-height:56px;min-width:150px;border-radius:28px;border:2px solid #fff;background:#d8502a;color:#fff;font:800 16px system-ui;touch-action:none;z-index:3'; var pump=false;
  holdBtn.addEventListener('pointerdown',function(e){ e.stopPropagation(); pump=true; }); ['pointerup','pointercancel','pointerleave'].forEach(function(ev){ holdBtn.addEventListener(ev,function(){ pump=false; }); }); S.cv.parentNode.appendChild(holdBtn);
  function hit(){ if(wait>0) return; flash=.18; lastHit=clock; var tn=null,best=1e9; notes.forEach(function(n){ var d=Math.abs(n.x-HZ()); if(!n.hit&&d<best){ best=d; tn=n; } }); var okT=temp>=.4&&temp<=.88; for(var i=0;i<12;i++) sparks.push({x:S.W*.55,y:S.H*.58,vx:(Math.random()-.3)*420,vy:-Math.random()*380,l:0}); tone(okT?520:260,.5,'square',.18);
    if(tn&&best<S.W*.07){ tn.hit=true; if(!okT){ miss++; msg=temp<.4?'쇠가 식었어요! 풀무질!':'너무 뜨거워서 물러져요!'; shape=Math.max(0,shape-.03); tone(140,.2,'sawtooth',.15); } else { good++; shape=Math.min(1,shape+(best<S.W*.035?.075:.05)); msg=best<S.W*.035?'👍 박자 딱!':'좋아요'; temp=Math.max(0,temp-.05); } }
    else { miss++; msg='박자가 아니에요 (● 가 초록 원에 올 때)'; } msgT=1.2;
    if(shape>=1){ made.push(ITEMS[item%ITEMS.length][0]); msg=ITEMS[item%ITEMS.length][0]+' '+ITEMS[item%ITEMS.length][1]+' 완성! 정확도 '+Math.round(good/Math.max(1,good+miss)*100)+'%'; msgT=3; item++; shape=0; good=0; miss=0; notes=[]; wait=2.2; tone(880,.25,'triangle',.25); tone(1320,.3,'triangle',.2); } }
  S.ptr.down=function(){ hit(); };
  S.bar([['🔄 새로 달구기',function(){ shape=0; temp=.7; notes=[]; msg='새 쇠를 달궈요'; msgT=1.5; }]]); holdBtn.parentNode&&(function(){ var bs=holdBtn.parentNode.querySelectorAll('button'); for(var i=0;i<bs.length;i++) if(/새로 달구기/.test(bs[i].textContent)){ bs[i].parentNode.style.justifyContent='flex-end'; bs[i].style.minHeight='48px'; } })();
  S.loop(function(dt){ var W=S.W,H=S.H; clock+=dt; msgT=Math.max(0,msgT-dt); wait=Math.max(0,wait-dt); flash=Math.max(0,flash-dt); if(pump) temp=Math.min(1.05,temp+dt*.4); temp=Math.max(0,temp-dt*.07);
    if(wait<=0){ beat+=dt*BPM/60; if(beat>=1){ beat-=1; if(pat[pi]) addNote(); pi++; if(pi>=pat.length) nextPat(); } } notes.forEach(function(n){ n.x-=SPD()*dt; if(!n.hit&&n.x<HZ()-W*.08&&!n.miss){ n.miss=true; miss++; } }); notes=notes.filter(function(n){ return n.x>-30&&!(n.hit&&n.x<HZ()-60); });
    g.fillStyle='#1a0e08'; g.fillRect(0,0,W,H); var gl=g.createRadialGradient(W/2,H*.6,10,W/2,H*.6,H*.6); gl.addColorStop(0,'rgba(255,120,40,'+(.12+temp*.3)+')'); gl.addColorStop(1,'rgba(255,120,40,0)'); g.fillStyle=gl; g.fillRect(0,0,W,H);
    var ly=H*.22; g.fillStyle='rgba(255,255,255,.12)'; g.fillRect(12,ly-14,W-24,28); circ(g,HZ(),ly,22,'rgba(110,240,130,.35)','#7af08a',4); notes.forEach(function(n){ circ(g,n.x,ly,12,n.hit?'#777':'#ffd24a','#fff',2); });
    g.fillStyle='#3a3a40'; g.fillRect(W*.55-110,H*.62,220,70); g.fillRect(W*.55-65,H*.62+70,130,60); g.fillStyle='#4a4a52'; g.fillRect(W*.55-140,H*.62-10,280,18); var wd=56+shape*150, hh=40-shape*18, hc=clamp(temp,0,1); g.fillStyle='rgb('+Math.round(110+145*hc)+','+Math.round(50+90*hc*(1-flash))+','+Math.round(40+10*hc)+')'; g.beginPath(); g.moveTo(W*.55-wd,H*.62-10); g.lineTo(W*.55+wd,H*.62-10); g.lineTo(W*.55+wd*(1+shape*.4),H*.62-10-hh*(1-shape*.5)); g.lineTo(W*.55-wd,H*.62-10-hh); g.fill();
    g.save(); g.translate(W*.55+60,H*.44); g.rotate(flash>0?.3:-.9); g.fillStyle='#8a5a30'; g.fillRect(-6,0,12,130); g.fillStyle='#6a6a72'; g.fillRect(-34,-26,68,30); g.restore();
    sparks.forEach(function(s){ s.l+=dt; s.vy+=900*dt; s.x+=s.vx*dt; s.y+=s.vy*dt; g.fillStyle='rgba(255,'+Math.max(0,180-s.l*200|0)+',60,'+Math.max(0,1-s.l/.8)+')'; g.fillRect(s.x,s.y,4,4); }); sparks=sparks.filter(function(s){ return s.l<.8; });
    var gx=24, gy=H*.34, gh=H*.3; g.fillStyle='rgba(255,255,255,.15)'; g.fillRect(gx,gy,22,gh); g.fillStyle='rgba(110,240,130,.5)'; g.fillRect(gx,gy+gh*(1-.88),22,gh*(.88-.4)); g.fillStyle='#ff7a3a'; g.fillRect(gx-4,gy+gh*(1-clamp(temp,0,1))-3,30,6); S.text('온도',gx+11,gy-8,12); S.text('초록 = 칠 때',gx+34,gy+gh+16,11);
    S.text(msg,W/2,H*.12,Math.min(20,W/17),'#fff','800'); S.text('완성도 '+Math.round(shape*100)+'%  '+made.join(' '),W/2,H*.34,14,'rgba(255,255,255,.7)'); });
  S.dbg={temp:function(){ return temp; },notes:function(){ return notes; },hit:hit,pump:function(v){ pump=v; },HZ:HZ,shape:function(){ return shape; },made:function(){ return made.length; }}; EXP.tune.forge=S.dbg; });

/* ═════════ 🏹 국궁 활쏘기 (숨 고르기 + 바람 보정) ═════════ */
reg('archery',function(done){
  var S=EXP.ov6('🏹 국궁 — 누르고 있으면 활을 당기며 숨이 고르게 돼요. 바람 깃발을 읽고 보정해서 손을 떼요','#cfe6c0',done), g=S.g;
  var shots=[], fly=null, arrows=0, wind=0, aim={x:0,y:0}, down=false, draw=0, msg='깃발(바람)을 보고, 반대쪽으로 겨눠 보세요', msgT=0, sway=0, total=0, ptsLast=0, tt=0, rounds=0;
  function geo(){ var W=S.W,H=S.H, R=Math.min(W*.19,H*(H<520?.2:.28)); return {tx:W*.5,ty:H*(H<520?.49:.38),R:R,bx:W*.5,by:H*.9}; }
  function newWind(){ wind=Math.round((Math.random()*2-1)*50)/10; if(Math.abs(wind)<.8) wind=wind<0?-.8:.8; }
  newWind();
  function ring(x,y){ var G=geo(), d=Math.hypot(x-G.tx,y-G.ty)/G.R; return d<.2?10:d<.4?8:d<.6?6:d<.8?4:d<1?2:0; }
  S.ptr.down=function(x,y){ if(fly||arrows>=5) return; down=true; draw=0; aim.x=x; aim.y=y-60; };
  S.ptr.move=function(x,y){ if(down){ aim.x=x; aim.y=y-60; } };
  S.ptr.up=function(){ if(!down) return; down=false; fire(); };
  function jit(){ var steady=draw<2.2?1-draw/2.2*.8:.2+Math.min(1,(draw-2.2)/1.6)*.8; return 26*steady; }
  function fire(){ if(fly||arrows>=5) return; var J=jit(), G=geo(), ax=aim.x+Math.sin(tt*7.3)*J+Math.sin(tt*3.1)*J*.5, ay=aim.y+Math.cos(tt*5.9)*J; var ex=ax+wind*G.R*.13, ey=ay+G.R*.18; fly={sx:G.bx,sy:G.by,ex:ex,ey:ey,t:0}; arrows++; tone(300,.12,'sawtooth',.15); }
  S.bar([['🔄 다시 한 순',function(){ shots=[]; arrows=0; fly=null; total=0; newWind(); msg='새 한 순! 바람이 바뀌었어요'; msgT=2; }]]);
  S.loop(function(dt,t){ var W=S.W,H=S.H,G=geo(); tt=t; msgT=Math.max(0,msgT-dt); if(down) draw+=dt;
    var sk=g.createLinearGradient(0,0,0,H*.55); sk.addColorStop(0,'#8cc8f0'); sk.addColorStop(1,'#e4f4ff'); g.fillStyle=sk; g.fillRect(0,0,W,H*.55); g.fillStyle='#7ab0a0'; g.beginPath(); g.moveTo(0,H*.55); for(var x=0;x<=W;x+=30) g.lineTo(x,H*.45+Math.sin(x*.011)*H*.04); g.lineTo(W,H*.55); g.fill(); g.fillStyle='#8ac26a'; g.fillRect(0,H*.55,W,H*.45);
    g.fillStyle='#6a4a30'; g.fillRect(G.tx-6,G.ty,12,H*.2); var cols=['#f4f0e0','#222','#3a6ab8','#d8403a','#f2c230']; for(var i=0;i<5;i++){ circ(g,G.tx,G.ty,G.R*(1-i*.2),cols[i]); } circ(g,G.tx,G.ty,G.R,null,'#6a4a30',5);
    /* 바람 깃발 */ var fx=W*.14, fy=H*.2; g.fillStyle='#6a4a30'; g.fillRect(fx-3,fy,6,H*.3); var fl=wind*Math.min(1,Math.abs(wind)/2+.2)*14; g.fillStyle='#e0402a'; g.beginPath(); g.moveTo(fx,fy); g.lineTo(fx+wind/5*60+Math.sin(t*6)*4*Math.abs(wind)/5,fy+8+Math.sin(t*5)*3); g.lineTo(fx,fy+30); g.fill(); S.text('바람 '+(wind<0?'◀ ':'')+Math.abs(wind).toFixed(1)+'m/s'+(wind>0?' ▶':''),Math.max(fx,62),fy-12,15,'#2a3a4a','800');
    shots.forEach(function(s){ g.strokeStyle='#4a3020'; g.lineWidth=3; g.beginPath(); g.moveTo(s.x,s.y); g.lineTo(s.x,s.y+40); g.stroke(); g.fillStyle='#d8403a'; g.fillRect(s.x-5,s.y+36,10,8); });
    if(fly){ fly.t+=dt/.55; var f=Math.min(1,fly.t), x=fly.sx+(fly.ex-fly.sx)*f, y=fly.sy+(fly.ey-fly.sy)*f-Math.sin(f*PI)*H*.1; g.strokeStyle='#4a3020'; g.lineWidth=3; g.beginPath(); g.moveTo(x,y); g.lineTo(x,y+36); g.stroke(); circ(g,x,y,3,'#999'); if(f>=1){ var sc=ring(fly.ex,fly.ey); shots.push({x:fly.ex,y:fly.ey,sc:sc}); total+=sc; EXP.thud6&&EXP.thud6(); msg=sc>=8?'🎯 관중! '+sc+'점':sc>0?'관중 '+sc+'점 ('+(fly.ex>G.tx?'오른쪽':'왼쪽')+'으로 치우쳤어요)':'빗나갔어요 ('+(fly.ex>G.tx?'오른쪽':'왼쪽')+')'; msgT=2.4; fly=null; if(arrows>=5){ msg+='  ·  한 순 합계 '+total+'점 / 50'; rounds++; } else newWind(); } }
    if(down&&!fly&&arrows<5){ var J=jit(), ax=aim.x+Math.sin(t*7.3)*J+Math.sin(t*3.1)*J*.5, ay=aim.y+Math.cos(t*5.9)*J; g.strokeStyle='#e0302a'; g.lineWidth=2; circ(g,ax,ay,16+J*.4,null,'#e0302a',2); g.beginPath(); g.moveTo(ax-24,ay); g.lineTo(ax+24,ay); g.moveTo(ax,ay-24); g.lineTo(ax,ay+24); g.stroke(); var br=clamp(1-Math.max(0,draw-2.2)/1.6,0,1); g.fillStyle='rgba(0,0,0,.3)'; g.fillRect(W*.2,H*.82,W*.6,10); g.fillStyle=draw<2.2?'#6ac060':'#e0a030'; g.fillRect(W*.2,H*.82,W*.6*(draw<2.2?draw/2.2:br),10); S.text(draw<2.2?'숨을 고르는 중… (꽉 차면 가장 안정)':'숨이 차요! 어서 놓아요',W/2,H*.8,13); }
    g.font=F(34,'400'); g.textAlign='center'; g.fillText('🏹',G.bx,G.by); S.text(msg,W/2,H*.07+30,Math.min(18,W/20),'#2a3a4a','800'); S.text('화살 '+(5-arrows)+'개 남음 · 합계 '+total+'점',W/2,H*.07+54,14,'#2a3a4a'); });
  S.dbg={wind:function(){ return wind; },aim:function(x,y){ aim.x=x; aim.y=y; down=true; draw=2.2; },release:function(){ down=false; fire(); },geo:geo,arrows:function(){ return arrows; },total:function(){ return total; },fly:function(){ return fly; }}; EXP.tune.archery=S.dbg; });

/* ═════════ 🥩 굽기 (6칸 · 뒤집기 → 꺼내기) ═════════ */
reg('grill',function(done){
  var id=''; try{ id=MODE; }catch(e){}
  var FD={galbi:['🥩','갈비'],booth4:['🥞','호떡'],nl_waffle:['🧇','와플'],myeong:['🥟','만두'],nl_cafe:['🥐','크루아상'],hanok_tea:['🍘','가래떡'],palsal_market:['🍢','꼬치']}, Fd=FD[id]||(/^chicken/.test(id)?['🍗','통닭']:['🥩','고기']);
  var S=EXP.ov6('🥩 '+Fd[1]+' 굽기 — 한 면이 노릇해지면 눌러 뒤집고, 다른 면도 노릇해지면 다시 눌러 꺼내요','#201410',done), g=S.g;
  var heat=[1.25,1,.8,.8,1,1.25], cells=[], TL=60, tl=TL, over=false, tally={pairs:0,perfect:0,burnt:0,score:0}, fx=[], clockT=0;
  function mk(i){ return {side:0,d:0,r:[0,0],rate:.2*heat[i]*(.85+Math.random()*.35),cool:Math.random()*.8,st:'wait'}; }
  for(var i=0;i<6;i++){ cells.push(mk(i)); }
  function pos(i){ var W=S.W,H=S.H, cw=Math.min(W*.2,H*.19), c=i%3, r=Math.floor(i/3); return {x:W/2+(c-1)*cw*1.6,y:H*.4+r*cw*1.75,r:cw*.5}; }
  function judge(d){ return d>=.8&&d<1.2?2:(d>=.55&&d<1.45?1:0); }
  S.ptr.down=function(x,y){ if(over) return; for(var i=0;i<6;i++){ var p=pos(i), s=cells[i]; if(s.st!=='cook') continue; if(Math.hypot(x-p.x,y-p.y)<p.r*1.15){ act(i,p); break; } } };
  function act(i,p){ var s=cells[i], q=judge(s.d); s.r[s.side]=q; var lab=q===2?'딱 좋아요! 😋':q===1?(s.d<1?'조금 덜 익었어요':'살짝 탔어요'):(s.d<1?'덜 익었어요 😬':'숯이 됐어요 🔥'); if(q===2){ tone(880,.15,'triangle',.22); } else tone(220,.2,'sawtooth',.1); fx.push({x:p.x,y:p.y-p.r,t:lab,l:0}); if(s.side===0){ s.side=1; s.d=0; tone(500,.06,'square',.12); } else { tally.pairs++; var sc=s.r[0]+s.r[1]; tally.score+=sc; if(sc===4) tally.perfect++; if(s.r[0]===0||s.r[1]===0) tally.burnt++; s.st='wait'; s.cool=1; s.side=0; s.d=0; s.r=[0,0]; fx.push({x:p.x,y:p.y,t:sc===4?'⭐ 완벽!':sc>=3?'좋아요':'다음엔 더 잘!',l:0}); } }
  S.bar([['🔄 처음부터',function(){ tl=TL; over=false; cells=[]; for(var i=0;i<6;i++) cells.push(mk(i)); tally={pairs:0,perfect:0,burnt:0,score:0}; }]]);
  S.loop(function(dt,t){ var W=S.W,H=S.H; clockT=t; if(!over){ tl-=dt; if(tl<=0){ over=true; tl=0; tone(660,.2,'triangle',.2); } } g.fillStyle='#201410'; g.fillRect(0,0,W,H); var gr=g.createLinearGradient(0,H*.2,0,H); gr.addColorStop(0,'#3a2a22'); gr.addColorStop(1,'#a02a10'); g.fillStyle=gr; g.fillRect(W*.06,H*.2,W*.88,H*.72); g.strokeStyle='rgba(0,0,0,.5)'; g.lineWidth=3; for(var l=0;l<22;l++){ g.beginPath(); g.moveTo(W*.06+l*(W*.88/21),H*.2); g.lineTo(W*.06+l*(W*.88/21),H*.92); g.stroke(); }
    for(var i=0;i<6;i++){ var s=cells[i], p=pos(i); circ(g,p.x,p.y,p.r*1.15,'rgba(255,'+Math.round(60+heat[i]*40)+',20,'+(.1+heat[i]*.12)+')'); if(s.st==='wait'){ if(!over){ s.cool-=dt; if(s.cool<=0){ s.st='cook'; } } continue; }
      if(!over) s.d+=dt*s.rate; var d=s.d; g.save(); g.translate(p.x,p.y); g.font=F(p.r*1.6,'400'); g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='#000'; g.fillText(Fd[0],0,0); g.globalAlpha=clamp(d*.5,0,.6); g.fillStyle=d<1.2?'#8a5a20':'#1a1008'; g.beginPath(); g.arc(0,0,p.r*.8,0,7); g.fill(); g.globalAlpha=1; g.restore(); g.textBaseline='alphabetic';
      var gw=p.r*1.7, gx=p.x-gw/2, gy=p.y+p.r*1.02; g.fillStyle='rgba(0,0,0,.55)'; g.fillRect(gx,gy,gw,9); g.fillStyle='#6ac060'; g.fillRect(gx+gw*.8/1.8,gy,gw*.4/1.8,9); g.fillStyle='#fff'; g.fillRect(gx+gw*Math.min(1,d/1.8)-2,gy-3,4,15); S.text(s.side===0?'① 앞면':'② 뒷면',p.x,p.y-p.r*1.05,12,'#ffe9a0'); if(s.side===1) S.text(s.r[0]===2?'앞면 ✔':'앞면 ✖',p.x,p.y+p.r*1.5,11,s.r[0]===2?'#9af09a':'#ff9a8a'); if(d>.8&&d<1.2&&Math.random()<.2) fx.push({x:p.x+(Math.random()-.5)*p.r,y:p.y-p.r*.6,t:'♨',l:.4,sm:1}); }
    fx=fx.filter(function(f){ f.l+=dt; f.y-=40*dt; var a=1-f.l/(f.sm?1:1.6); if(a<=0) return false; g.globalAlpha=a; g.font=F(f.sm?20:Math.min(22,W/18),'900'); g.textAlign='center'; g.fillStyle=f.sm?'#fff':'#ffe9a0'; g.fillText(f.t,f.x,f.y); g.globalAlpha=1; return true; });
    S.text('⏱ '+Math.ceil(tl)+'초 · 끝낸 '+Fd[1]+' '+tally.pairs+'개 · 완벽 '+tally.perfect+'개',W/2,H*.13,Math.min(17,W/20)); if(over){ g.fillStyle='rgba(0,0,0,.6)'; g.fillRect(0,H*.3,W,H*.3); S.text('시간 끝! 완벽하게 구운 '+Fd[1]+' '+tally.perfect+'개 · 탄 면이 있는 것 '+tally.burnt+'개',W/2,H*.43,Math.min(20,W/18),'#fff','800'); S.text('「처음부터」로 다시 구울 수 있어요',W/2,H*.5,14); } });
  S.dbg={cells:function(){ return cells; },act:function(i){ var p=pos(i); act(i,p); },tally:function(){ return tally; },over:function(){ return over; },tl:function(){ return tl; }}; EXP.tune.grill=S.dbg; });
})();
