/* ig_c.js — 🎲 실내 미니게임 3/3: 따라 그리기 · 피자 자르기 · 초점 맞추기 · 움직이는 과녁 따라가기 · 튀김 온도 */
(function(){
'use strict';
if(!window.IG) return;
var IG=window.IG, h=window.T2.ac.api.h, clamp=IG.clamp;
function cvxy(cv,e,W,H){ var r=cv.getBoundingClientRect(); return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}; }

/* ═════════ ✏️ 따라 그리기 (미술관·공방) ═════════ */
IG.def({id:'trace',e:'✏️',name:'따라 그리기',label:'따라 그리기',stages:3,
 rule:'점선을 <b>손가락으로 따라</b> 그려요. 선 위를 넓게 덮을수록,<br>선 밖으로 삐져나오지 않을수록 점수가 높아요.',
 sets:{art:{t:'스케치 연습',bg:'#fff8ec',ink:'#3a6ad0'},wood:{t:'나무판 곡선 자르기',bg:'#e8d0a8',ink:'#8a3a1a'}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.art, N=3, R=0, score=0, size=300, cv, g, guide=[], pts=[], drawing=false, covered, done=false, tol=[16,13,11], name=['물결','하트','별'], fin;
  c.box.style.cssText+=';width:'+size+'px;max-width:100%'; cv=document.createElement('canvas'); cv.width=size; cv.height=size; cv.style.cssText='width:100%;border-radius:14px;background:'+S.bg+';touch-action:none;display:block;border:3px solid #6a5a44;box-sizing:border-box'; c.box.appendChild(cv); g=cv.getContext('2d');
  var row=h('div','display:flex;gap:8px;margin-top:8px'); row.appendChild(c.btn('↩ 지우기','flex:1;background:#8a8a96',function(){ if(!done){ pts=[]; covered=guide.map(function(){ return false; }); } })); row.appendChild(c.btn('✔ 다 그렸어요','flex:2;background:#5aa66a',function(){ if(!done) judge(); })); c.box.appendChild(row);
  function shape(k){ var a=[], i, n; if(k===0){ for(i=0;i<=60;i++){ var t=i/60; a.push([30+t*240,150+Math.sin(t*Math.PI*3)*55]); } } else if(k===1){ for(i=0;i<=80;i++){ var u=i/80*Math.PI*2, x=16*Math.pow(Math.sin(u),3), y=13*Math.cos(u)-5*Math.cos(2*u)-2*Math.cos(3*u)-Math.cos(4*u); a.push([150+x*8,145-y*8]); } } else { var P=[]; for(i=0;i<5;i++){ var ag=-Math.PI/2+i*Math.PI*4/5; P.push([150+Math.cos(ag)*110,155+Math.sin(ag)*110]); } P.push(P[0]); for(i=0;i<5;i++) for(var j=0;j<20;j++){ a.push([P[i][0]+(P[i+1][0]-P[i][0])*j/20,P[i][1]+(P[i+1][1]-P[i][1])*j/20]); } a.push(P[5]); } return a; }
  function newR(){ done=false; guide=shape(R); pts=[]; covered=guide.map(function(){ return false; }); c.setStage(R,N,name[R]+' 따라 그리기'); c.say('점선 위를 따라 쓱쓱'); }
  function near(p,q,t){ return Math.hypot(p[0]-q[0],p[1]-q[1])<=t; }
  function cover(){ var T=tol[R]; guide.forEach(function(q,i){ if(covered[i]) return; for(var k=Math.max(0,pts.length-80);k<pts.length;k++) if(pts[k]&&near(q,pts[k],T)){ covered[i]=true; break; } }); }
  function judge(){ done=true; var T=tol[R]*1.7, cv2=0, stray=0, tot=0; guide.forEach(function(q,i){ var ok=false; for(var k=0;k<pts.length;k++){ if(pts[k]&&near(q,pts[k],tol[R])){ ok=true; break; } } if(ok) cv2++; }); var cover=cv2/guide.length;
    pts.forEach(function(p){ if(!p) return; tot++; var best=1e9; for(var i=0;i<guide.length;i+=2){ var d=Math.hypot(p[0]-guide[i][0],p[1]-guide[i][1]); if(d<best) best=d; } if(best>T) stray++; }); var strayR=tot?stray/tot:1; var s=clamp(cover-strayR*.6,0,1); score+=s; c.st.last={cover:cover,stray:strayR,s:s};
    if(s>=.7){ c.ok(); c.say('🎯 선을 잘 따랐어요! '+Math.round(cover*100)+'%','#3a8a4a'); } else { c.bad(); c.say('덮은 선 '+Math.round(cover*100)+'% · 삐져나감 '+Math.round(strayR*100)+'%','#c03a3a'); } R++; c.after(1400,function(){ if(R>=N) c.finish({rate:score/N,lines:['그림 3점 완성'],best:{val:Math.round(score/N*100),higher:true}}); else newR(); }); }
  c.on(cv,'pointerdown',function(e){ if(done) return; drawing=true; var q=cvxy(cv,e,size,size); pts.push([q.x,q.y]); c.tone(300,.04,'sine',.04); });
  c.on(cv,'pointermove',function(e){ if(!drawing||done) return; var q=cvxy(cv,e,size,size); pts.push([q.x,q.y]); if(pts.length>4000) pts.shift(); cover(); });
  function up(){ if(drawing) pts.push(null); drawing=false; } c.on(cv,'pointerup',up); c.on(cv,'pointercancel',up); c.on(cv,'pointerleave',up);
  c.tick(function(){ g.clearRect(0,0,size,size); g.setLineDash([6,8]); g.strokeStyle='#8a8a96'; g.lineWidth=4; g.beginPath(); guide.forEach(function(q,i){ if(i===0) g.moveTo(q[0],q[1]); else g.lineTo(q[0],q[1]); }); g.stroke(); g.setLineDash([]);
    g.fillStyle='rgba(90,200,120,.55)'; guide.forEach(function(q,i){ if(covered[i]){ g.beginPath(); g.arc(q[0],q[1],5,0,7); g.fill(); } });
    g.strokeStyle=S.ink; g.lineWidth=5; g.lineCap='round'; g.lineJoin='round'; g.beginPath(); var pen=false; pts.forEach(function(p){ if(!p){ pen=false; return; } if(!pen){ g.moveTo(p[0],p[1]); pen=true; } else g.lineTo(p[0],p[1]); }); g.stroke(); });
  newR(); c.st.get=function(){ return {guide:guide,feed:function(a){ pts=a.slice(); pts.forEach(function(){}); cover(); },judge:judge,pts:function(){ return pts; }}; }; },
 fmt:function(v){ return v+'점'; }});

/* ═════════ 🍕 피자 자르기 (피자 가게) ═════════ */
IG.def({id:'cut',e:'🍕',name:'피자 똑같이 자르기',label:'피자 자르기',stages:3,
 rule:'손가락으로 <b>직선을 쭉 그어</b> 피자를 잘라요.<br>1단계: 넓이를 반반 · 2단계: 토핑을 반반 · 3단계: 두 번 그어 토핑 4등분!',
 start:function(c){ var N=3, R=0, score=0, size=300, cv, g, topp=[], cuts=[], drag=null, locked=false, cx=150, cy=150, rad=120;
  c.box.style.cssText+=';width:'+size+'px;max-width:100%'; cv=document.createElement('canvas'); cv.width=size; cv.height=size; cv.style.cssText='width:100%;border-radius:14px;background:#f1e2c6;touch-action:none;display:block'; c.box.appendChild(cv); g=cv.getContext('2d');
  function newR(){ locked=false; cuts=[]; topp=[]; var n=R===0?8:R===1?10:8; if(R===2){ /* 4등분이 가능한 배치 */ for(var q=0;q<4;q++) for(var k=0;k<2;k++){ var a=q*Math.PI/2+.3+c.rnd()*1.0, r=22+c.rnd()*85; topp.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r,'🍄']); } } else for(var i=0;i<n;i++){ var a2=c.rnd()*Math.PI*2, r2=18+Math.sqrt(c.rnd())*90; topp.push([cx+Math.cos(a2)*r2,cy+Math.sin(a2)*r2,R===0?'🍕':'🍄']); } if(R===1&&topp.length%2) topp.pop();
    c.setStage(R,N,['넓이 반반','토핑 반반','토핑 4등분'][R]); c.say(R===2?'두 번 그어서 4조각에 토핑이 2개씩!':'한 번 쭉 그어요'); }
  function side(p,l){ return (l.b[0]-l.a[0])*(p[1]-l.a[1])-(l.b[1]-l.a[1])*(p[0]-l.a[0])>0?1:0; }
  function dist0(l){ var dx=l.b[0]-l.a[0], dy=l.b[1]-l.a[1], L=Math.hypot(dx,dy)||1; return Math.abs(((cx-l.a[0])*dy-(cy-l.a[1])*dx)/L); }
  function diffPct(l){ var dd=clamp(dist0(l)/rad,0,1), seg=(Math.acos(dd)-dd*Math.sqrt(1-dd*dd))/Math.PI; return (1-2*seg)*100; }
  function judge(){ locked=true; var s=0, msg; if(R===0){ var dp=diffPct(cuts[0]); s=dp<4?1:clamp(1-dp/45,0,1); msg='두 조각 넓이 차이 '+Math.round(dp)+'%'; }
    else if(R===1){ var l1=cuts[0], a=0; topp.forEach(function(p){ a+=side(p,l1); }); var b=topp.length-a; s=a===b?1:Math.abs(a-b)<=2?.5:0; msg='토핑 '+a+' : '+b; }
    else { var cnt=[0,0,0,0]; topp.forEach(function(p){ cnt[side(p,cuts[0])*2+side(p,cuts[1])]++; }); var dev2=0; cnt.forEach(function(v){ dev2+=Math.abs(v-2); }); s=clamp(1-dev2/8,0,1); if(dev2===0) s=1; msg='조각별 토핑 '+cnt.join('·'); }
    score+=s; if(s>=.7){ c.ok(); c.say('🎉 '+msg,'#3a8a4a'); } else { c.bad(); c.say(msg,'#c03a3a'); } R++; c.after(1500,function(){ if(R>=N) c.finish({rate:score/N,lines:['피자 3판 완성'],best:{val:Math.round(score/N*100),higher:true}}); else newR(); }); }
  function clip(a,b){ /* 선분 a-b 를 피자 원과 맞닿게 연장 */ var dx=b[0]-a[0], dy=b[1]-a[1], L=Math.hypot(dx,dy)||1; return {a:[a[0]-dx/L*400,a[1]-dy/L*400],b:[a[0]+dx/L*400,a[1]+dy/L*400]}; }
  c.on(cv,'pointerdown',function(e){ if(locked) return; var q=cvxy(cv,e,size,size); drag={a:[q.x,q.y],b:[q.x,q.y]}; });
  c.on(cv,'pointermove',function(e){ if(!drag) return; var q=cvxy(cv,e,size,size); drag.b=[q.x,q.y]; });
  function up(){ if(!drag) return; var d=drag; drag=null; if(Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1])<30) return; cuts.push(clip(d.a,d.b)); c.tone(260,.12,'sawtooth',.08); if(cuts.length>=(R===2?2:1)) judge(); }
  c.on(cv,'pointerup',up); c.on(cv,'pointercancel',function(){ drag=null; });
  c.tick(function(){ g.clearRect(0,0,size,size); g.fillStyle='#e8b04a'; g.beginPath(); g.arc(cx,cy,rad+8,0,7); g.fill(); g.fillStyle='#f7d27a'; g.beginPath(); g.arc(cx,cy,rad,0,7); g.fill(); g.fillStyle='#e05a3a'; g.beginPath(); g.arc(cx,cy,rad-8,0,7); g.globalAlpha=.35; g.fill(); g.globalAlpha=1;
    g.font='24px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; topp.forEach(function(p){ g.fillText(p[2],p[0],p[1]); });
    g.lineWidth=4; g.lineCap='round'; cuts.forEach(function(l){ g.strokeStyle='#fff'; g.setLineDash(locked?[]:[]); g.beginPath(); g.moveTo(l.a[0],l.a[1]); g.lineTo(l.b[0],l.b[1]); g.stroke(); g.strokeStyle='rgba(0,0,0,.45)'; g.lineWidth=1; g.stroke(); g.lineWidth=4; }); if(drag){ g.strokeStyle='#e03a3a'; g.beginPath(); g.moveTo(drag.a[0],drag.a[1]); g.lineTo(drag.b[0],drag.b[1]); g.stroke(); } });
  newR(); c.st.get=function(){ return {topp:topp,cuts:cuts,R:R,cx:cx,cy:cy,addCut:function(a,b){ cuts.push(clip(a,b)); if(cuts.length>=(R===2?2:1)) judge(); }}; }; },
 fmt:function(v){ return v+'점'; }});

/* ═════════ 📷 초점 맞추기 (사진관) ═════════ */
IG.def({id:'focus',e:'📷',name:'초점 맞추기',label:'초점 맞추기',stages:3,
 rule:'렌즈 링을 돌려 <b>흐릿한 사진이 또렷해지는 곳</b>을 찾아요.<br>가장 선명할 때 📸 셔터! 3단계는 피사체가 천천히 움직여요.',
 start:function(c){ var N=3, shots=0, R=0, score=0, sweet, ring, pic, sl, locked=false, drift=0, subj=['🌸','🧑‍🎨','🦢'], t=0;
  c.box.style.cssText+=';width:min(94%,330px);background:#2a2a32;border-radius:16px;padding:12px;box-sizing:border-box';
  pic=h('div','height:170px;background:#fffbe8;border-radius:12px;text-align:center;line-height:170px;font-size:92px;overflow:hidden'); c.box.appendChild(pic); var rdout=h('div','color:#fff;text-align:center;font-weight:800;font-size:12px;margin-top:6px;height:18px'); c.box.appendChild(rdout);
  sl=document.createElement('input'); sl.type='range'; sl.min=0; sl.max=1000; sl.value=500; sl.style.cssText='width:100%;height:44px'; c.box.appendChild(sl); c.box.appendChild(h('div','display:flex;justify-content:space-between;color:#aaa;font-size:11px;font-weight:700','<span>가까이</span><span>멀리</span>'));
  c.box.appendChild(c.btn('📸 찰칵','width:100%;margin-top:8px;height:50px;background:#e0503a',function(){ shoot(); }));
  function blur(){ return Math.abs(+sl.value-sweet)/1000*[16,22,28][R]; }
  function upd(){ pic.style.filter='blur('+blur().toFixed(1)+'px)'; }
  function newR(){ locked=false; shots=0; sweet=100+c.int(800); sl.value=c.int(1000); pic.textContent=subj[R]; drift=0; t=0; c.setStage(R,N,'피사체 '+(R+1)+'/'+N); c.say(R===2?'피사체가 움직여요! 빨리 찾아요':'링을 돌려 또렷한 곳을 찾아요'); upd(); }
  function shoot(){ if(locked) return; locked=true; var b=blur(), s=clamp(1-b/5,0,1); if(b<.45) s=1; score+=s; c.tone(1200,.04,'square',.1); c.tone(800,.06,'square',.1,.05); if(s>=.7){ c.ok(); c.say('📸 선명해요! (흐림 '+b.toFixed(1)+')','#7ad08a'); } else { c.bad(); c.say('조금 흐려요 (흐림 '+b.toFixed(1)+')','#ff9a8a'); } pic.style.filter='blur(0px)'; R++; c.after(1300,function(){ if(R>=N) c.finish({rate:score/N,lines:['사진 3장 촬영'],best:{val:Math.round(score/N*100),higher:true}}); else newR(); }); }
  c.on(sl,'input',function(){ upd(); var b=blur(); rdout.textContent=b<1.2?'🔍 거의 다 왔어요!':b<4?'따뜻해요':'아직 흐려요'; });
  c.tick(function(dt){ if(locked) return; if(R===2){ t+=dt; sweet=clamp(sweet+Math.sin(t*.9)*60*dt,50,950); upd(); } });
  newR(); c.st.get=function(){ return {sweet:function(){ return sweet; },sl:sl,shoot:shoot}; }; },
 fmt:function(v){ return v+'점'; }});

/* ═════════ 🎯 과녁 따라가기 (활터·요가) ═════════ */
IG.def({id:'follow',e:'🎯',name:'흔들리는 과녁 따라가기',label:'과녁 따라가기',stages:3,
 rule:'움직이는 <b>과녁(원)</b> 안에 손가락 조준점을 계속 머물러요.<br>손가락을 대고 따라가면 돼요. 원 안에 머문 시간이 점수!',
 sets:{bow:{t:'활 조준',em:'🏹',bg:'#dcebc8',tgt:'#e04a3a'},yoga:{t:'균형 잡기',em:'🧘',bg:'#e8dcf4',tgt:'#8a5ad0'}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.bow, size=300, N=3, R=0, dur=9, tt=0, inside=0, total=0, cv, g, tx=150, ty=150, mx=150, my=150, touching=false, done=false, per=[], par=[[.5,.7,1.1,1.3,45,.9],[.8,1.0,1.5,1.9,50,1.1],[1.1,1.5,2.1,2.6,55,1.3]], rr=[46,38,32], ph=c.rnd()*6;
  c.box.style.cssText+=';width:'+size+'px;max-width:100%'; cv=document.createElement('canvas'); cv.width=size; cv.height=size; cv.style.cssText='width:100%;border-radius:14px;background:'+S.bg+';touch-action:none;display:block'; c.box.appendChild(cv); g=cv.getContext('2d');
  function stageStart(){ tt=0; inside=0; total=0; done=false; c.setStage(R,N,S.t+' · '+dur+'초'); c.say('손가락을 대고 과녁을 따라가요'); }
  function pos(t){ var p=par[R]; tx=150+Math.sin(t*p[0]+ph)*85+Math.sin(t*p[2])*30; ty=150+Math.cos(t*p[1]+ph)*85+Math.cos(t*p[3])*30; }
  function setM(e){ var q=cvxy(cv,e,size,size); mx=q.x; my=q.y; }
  c.on(cv,'pointerdown',function(e){ touching=true; setM(e); }); c.on(cv,'pointermove',function(e){ if(touching) setM(e); }); ['pointerup','pointercancel','pointerleave'].forEach(function(ev){ c.on(cv,ev,function(){ touching=false; }); });
  c.tick(function(dt){ if(!done){ tt+=dt; pos(tt); total+=dt; var ins=touching&&Math.hypot(mx-tx,my-ty)<=rr[R]; if(ins) inside+=dt; c.setInfo('명중 '+Math.round(inside/Math.max(.001,total)*100)+'% · '+Math.max(0,Math.ceil(dur-tt))+'초'); if(ins&&Math.floor(tt*6)%2===0) c.tone(600,.02,'sine',.015); if(tt>=dur){ done=true; var s=inside/total; per.push(s); if(s>=.6){ c.ok(); c.say('🎯 '+Math.round(s*100)+'% 머물렀어요!','#3a8a4a'); } else { c.bad(); c.say('아쉬워요 '+Math.round(s*100)+'%','#c03a3a'); } R++; c.after(1300,function(){ if(R>=N){ var avg=per.reduce(function(a,b){ return a+b; },0)/N; c.finish({rate:clamp(avg/.8,0,1),lines:['단계별 적중 '+per.map(function(v){ return Math.round(v*100)+'%'; }).join(' / ')],best:{val:Math.round(avg*100),higher:true}}); } else stageStart(); }); } }
    g.clearRect(0,0,size,size); g.strokeStyle='rgba(0,0,0,.08)'; g.lineWidth=1; for(var i=1;i<6;i++){ g.beginPath(); g.moveTo(i*50,0); g.lineTo(i*50,size); g.moveTo(0,i*50); g.lineTo(size,i*50); g.stroke(); }
    g.fillStyle=S.tgt; g.globalAlpha=.25; g.beginPath(); g.arc(tx,ty,rr[Math.min(R,N-1)],0,7); g.fill(); g.globalAlpha=1; g.strokeStyle=S.tgt; g.lineWidth=4; g.beginPath(); g.arc(tx,ty,rr[Math.min(R,N-1)],0,7); g.stroke(); g.font='28px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(S.em,tx,ty);
    if(touching){ g.strokeStyle='#222'; g.lineWidth=2; g.beginPath(); g.moveTo(mx-14,my); g.lineTo(mx+14,my); g.moveTo(mx,my-14); g.lineTo(mx,my+14); g.stroke(); g.beginPath(); g.arc(mx,my,9,0,7); g.stroke(); } });
  stageStart(); c.st.get=function(){ return {tx:function(){ return tx; },ty:function(){ return ty; },hold:function(x,y){ touching=true; mx=x; my=y; },R:function(){ return R; }}; }; },
 fmt:function(v){ return v+'%'; }});

/* ═════════ 🍗 튀김 온도 (치킨집·국밥집) ═════════ */
IG.def({id:'heat',e:'🍗',name:'튀김 온도 지키기',label:'튀김 온도',stages:3,
 rule:'🔥 버튼을 <b>꾹 누르면 온도가 오르고</b> 떼면 식어요.<br><b>초록 구간</b>에 온도를 머물게 해서 익힘 게이지를 채워요. 넘치면 타요!',
 sets:{chicken:{t:'통닭 튀기기',em:'🍗',lo:165,hi:185},soup:{t:'육수 끓이기',em:'🍲',lo:92,hi:100}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.chicken, N=3, R=0, score=0, temp, prog, burnt, hold=false, done=false, left, cool=[16,22,30], band=[1,.75,.55], base=S.lo-60, lim=[28,26,24], Tmax=S.hi+(S.hi-S.lo)*2.2, Tmin=S.lo-(S.hi-S.lo)*2.2, bar, fill, pb, probe=0;
  c.box.style.cssText+=';width:min(94%,330px);background:#f6e8d8;border-radius:16px;padding:12px;box-sizing:border-box';
  var em=h('div','text-align:center;font-size:56px;height:70px','');
  var gauge=h('div','position:relative;height:150px;width:56px;margin:4px auto;background:linear-gradient(#e0503a,#e0a030 40%,#6aa0e0);border-radius:12px;border:3px solid #6a5a44'); var g2=h('div','position:absolute;left:-6px;right:-6px;background:rgba(60,200,90,.65);border:2px solid #2a8a4a;border-radius:6px'); var nd=h('div','position:absolute;left:-12px;right:-12px;height:6px;background:#222;border-radius:3px'); gauge.appendChild(g2); gauge.appendChild(nd); var tx=h('div','text-align:center;font-weight:900;font-size:16px','');
  pb=h('div','height:14px;background:#e0d0b8;border-radius:8px;overflow:hidden;margin:8px 0'); fill=h('i','display:block;height:100%;width:0;background:#e0803a'); pb.appendChild(fill);
  var bt=c.btn('🔥 불 세게 (꾹)','width:100%;height:60px;font-size:18px;background:#e0503a;touch-action:none',function(){}); [em,gauge,tx,pb,bt].forEach(function(e){ c.box.appendChild(e); });
  c.on(bt,'pointerdown',function(e){ e.preventDefault(); hold=true; }); ['pointerup','pointercancel','pointerleave'].forEach(function(ev){ c.on(bt,ev,function(){ hold=false; }); });
  function yOf(t){ return 100-clamp((t-Tmin)/(Tmax-Tmin),0,1)*100; }
  function newR(){ done=false; temp=S.lo-(S.hi-S.lo)*1.2; prog=0; burnt=0; left=lim[R]; var mid=(S.lo+S.hi)/2, half=(S.hi-S.lo)/2*band[R]; c.cur={lo:mid-half,hi:mid+half}; g2.style.top=yOf(c.cur.hi)+'%'; g2.style.height=(yOf(c.cur.lo)-yOf(c.cur.hi))+'%'; em.textContent=S.em; c.setStage(R,N,S.t); c.say('초록 구간에 온도를 맞춰요'); }
  c.tick(function(dt){ if(done) return; if(hold) temp+=(S.hi-S.lo)*(cool[R]/20*.9+.42+.1*R)*dt; temp-=(S.hi-S.lo)*cool[R]/20*dt*.9; temp=clamp(temp,Tmin,Tmax); var inb=temp>=c.cur.lo&&temp<=c.cur.hi; if(inb) prog=Math.min(1,prog+dt/ (lim[R]*.5)); else if(temp>c.cur.hi+(S.hi-S.lo)*.6){ burnt+=dt; prog=Math.max(0,prog-dt*.05); } left-=dt;
    nd.style.top=yOf(temp)+'%'; tx.textContent=Math.round(temp)+'°'+(inb?' ✅':temp>c.cur.hi?' 🔺 너무 뜨거워요':' 🔻 식었어요'); fill.style.width=(prog*100)+'%'; em.style.transform=burnt>1.2?'scale(1.1)':''; if(burnt>1.2) em.textContent='🔥'; else em.textContent=prog>=.9?'😋':S.em; if(hold&&Math.random()<.2) c.tone(200+Math.random()*80,.04,'sawtooth',.02);
    c.setInfo('⏱ '+Math.max(0,Math.ceil(left))+' · 익힘 '+Math.round(prog*100)+'%'); if(prog>=1||left<=0||burnt>3){ done=true; var s=prog>=1?clamp(.76+.6*left/lim[R],0,1):prog*.6; if(burnt>3){ s=Math.min(s,.3); c.say('🔥 새까맣게 탔어요!','#c03a3a'); c.bad(); } else if(prog>=1){ c.ok(); c.say('🎉 노릇노릇 완성!','#3a8a4a'); } else { c.bad(); c.say('덜 익었어요','#c03a3a'); } score+=s; R++; c.after(1400,function(){ if(R>=N) c.finish({rate:score/N,lines:['3판 조리 완료'],best:{val:Math.round(score/N*100),higher:true}}); else newR(); }); } });
  newR(); c.st.get=function(){ return {temp:function(){ return temp; },band:function(){ return c.cur; },hold:function(v){ hold=v; },R:function(){ return R; }}; }; },
 fmt:function(v){ return v+'점'; }});
})();
