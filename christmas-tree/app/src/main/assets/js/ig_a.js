/* ig_a.js — 🎲 실내 미니게임 1/3: 레시피 순서 기억 · 저울 균형 · 물 붓기(온도) · 슬라이드 퍼즐 · 음 맞추기 · 손전등 미로 · 스택 쌓기 */
(function(){
'use strict';
if(!window.IG) return;
var IG=window.IG, h=window.T2.ac.api.h, clamp=IG.clamp;
function comma(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,','); }

/* ═════════ 🥐 레시피 순서 기억 (빵집·아이스크림) ═════════ */
IG.def({id:'recipe',e:'🥐',name:'레시피 순서 기억',label:'레시피 순서 기억',stages:4,
 rule:'반짝이는 재료의 <b>순서를 외웠다가</b> 똑같은 순서로 눌러요.<br>하트 3개 · 틀리면 처음부터 다시 보여 줘요.',
 sets:{bread:{t:'빵 반죽',ing:['🌾','🥚','🥛','🧈','🍯','🧂'],bg:'#fff3df'},ice:{t:'아이스크림 콘',ing:['🍓','🍫','🍋','🫐','🍵','🥜'],bg:'#eaf6ff'},cake:{t:'케이크',ing:['🥚','🍓','🍫','🧁','🥄','🍰'],bg:'#ffeef2'}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.bread, ing=S.ing, R=0, hearts=3, seq=[], pos=0, busy=true, btns=[], N=4;
  c.box.style.cssText+=';background:'+S.bg+';border-radius:16px;padding:12px;width:min(92%,330px)';
  var cur=h('div','text-align:center;font-size:44px;height:56px;line-height:56px','👩‍🍳'); c.box.appendChild(cur);
  var grid=h('div','display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px'); c.box.appendChild(grid);
  ing.forEach(function(e,i){ var b=c.btn(e,'font-size:34px;height:68px;background:#fff;color:#000;box-shadow:inset 0 -4px 0 rgba(0,0,0,.12);border-radius:16px',function(){ press(i); }); grid.appendChild(b); btns.push(b); });
  function hp(){ return '❤️'.repeat(hearts)+'🖤'.repeat(3-hearts); }
  function flash(i,on){ btns[i].style.background=on?'#ffd24a':'#fff'; btns[i].style.transform=on?'scale(1.1)':''; }
  function mkSeq(){ seq=[]; var L=3+R; for(var k=0;k<L;k++){ var v; do{ v=c.int(ing.length); }while(k&&v===seq[k-1]); seq.push(v); } }
  function show(){ busy=true; pos=0; c.setStage(R,N,S.t+' · '+hp()); c.say('👀 순서를 잘 봐요…'); var gap=Math.max(380,720-R*90);
    seq.forEach(function(v,k){ c.after(600+k*gap,function(){ flash(v,true); c.tone(392*Math.pow(2,v/6),.22,'triangle',.16); c.after(gap*.6,function(){ flash(v,false); }); }); });
    c.after(600+seq.length*gap+200,function(){ busy=false; c.say('🙌 같은 순서로 눌러요! (0/'+seq.length+')'); }); }
  function press(i){ if(busy) return; flash(i,true); c.after(140,function(){ flash(i,false); });
    if(i===seq[pos]){ c.tone(392*Math.pow(2,i/6),.18,'triangle',.16); pos++; c.say('🙌 '+pos+'/'+seq.length); if(pos>=seq.length){ busy=true; R++; c.ok(); cur.textContent='🎉'; if(R>=N){ c.after(700,function(){ c.finish({rate:.7+.3*hearts/3,lines:['완성한 레시피 '+R+'/'+N,'남은 하트 '+hearts],best:{val:R*10+hearts,higher:true}}); }); } else { c.say('✨ 성공! 다음 레시피…','#3a8a4a'); c.after(900,function(){ cur.textContent='👩‍🍳'; mkSeq(); show(); }); } } }
    else { hearts--; c.bad(); cur.textContent='😵'; busy=true; c.setStage(R,N,S.t+' · '+hp()); if(hearts<=0){ c.after(700,function(){ c.finish({rate:R/N*.7*(0.9),lines:['완성한 레시피 '+R+'/'+N,'하트를 모두 잃었어요'],best:{val:R*10,higher:true}}); }); } else { c.say('❌ 틀렸어요! 다시 보여 줄게요','#c03a3a'); c.after(1000,function(){ cur.textContent='👩‍🍳'; show(); }); } } }
  mkSeq(); show(); c.st.get=function(){ return {seq:seq,busy:busy,btns:btns,R:R,hearts:hearts}; }; },
 fmt:function(v){ return Math.floor(v/10)+'단계'; }});

/* ═════════ ⚖️ 저울 균형 (시장) ═════════ */
IG.def({id:'scale',e:'⚖️',name:'저울 균형 맞추기',label:'저울 균형',stages:3,
 rule:'왼쪽 접시의 무게와 <b>똑같도록</b> 추를 오른쪽 접시에 올려요.<br>추는 한 번씩만! 올린 추를 다시 누르면 내려가요.',
 sets:{market:{it:['🍉','🎃','🍍','🥬'],unit:'g'},post:{it:['📦','📮','🧳'],unit:'g'}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.market, N=3, R=0, score=0, W, on, target, left, limit, beam, panL, panR, tray=[], lblL, lblR, ang=0, goal=0, locked=false, tsum=0;
  var RW=[[1,2,5,10,20,50],[1,2,4,8,16,32,64],[1,3,4,9,16,27,50]];
  c.box.style.cssText+=';width:min(94%,330px);height:340px;background:#fff7e6;border-radius:16px;overflow:hidden';
  beam=h('div','position:absolute;left:35px;top:96px;width:260px;height:8px;background:#8a5a38;border-radius:4px;transform-origin:50% 50%'); var post=h('div','position:absolute;left:157px;top:96px;width:16px;height:120px;background:#6a4a30;border-radius:6px'); var base=h('div','position:absolute;left:115px;top:210px;width:100px;height:14px;background:#6a4a30;border-radius:8px');
  panL=h('div','position:absolute;width:104px;height:46px;border-radius:0 0 40px 40px;background:#d8b878;text-align:center;font-size:26px;line-height:44px'); panR=h('div','position:absolute;width:104px;height:46px;border-radius:0 0 40px 40px;background:#d8b878;display:flex;flex-wrap:wrap;gap:2px;justify-content:center;align-content:flex-start;padding:2px 4px;box-sizing:border-box;overflow:hidden');
  var tl=h('div','position:absolute;left:0;right:0;top:4px;text-align:center;font-weight:900;font-size:14px;color:#5a4632'); var tm=h('div','position:absolute;left:0;right:0;top:24px;text-align:center;font-size:12px;font-weight:800;color:#8a7a64');
  [beam,post,base,panL,panR,tl,tm].forEach(function(e){ c.box.appendChild(e); }); var trayEl=h('div','position:absolute;left:6px;right:6px;bottom:6px;display:flex;flex-wrap:wrap;gap:6px;justify-content:center'); c.box.appendChild(trayEl);
  function place(){ var a=ang*Math.PI/180, dx=Math.cos(a)*115, dy=Math.sin(a)*115; beam.style.transform='rotate('+ang+'deg)'; panL.style.left=(165-dx-52)+'px'; panL.style.top=(100-dy)+'px'; panR.style.left=(165+dx-52)+'px'; panR.style.top=(100+dy)+'px'; }
  function refresh(){ tsum=0; panR.innerHTML=''; tray.forEach(function(t){ if(t.on){ tsum+=t.w; panR.appendChild(h('span','display:inline-block;background:#8a8a96;color:#fff;border-radius:6px;padding:1px 5px;font-size:11px;font-weight:900',t.w)); } t.b.style.opacity=t.on?.35:1; }); tm.textContent='오른쪽 '+tsum+S.unit+' / 목표 '+target+S.unit; }
  function newRound(){ locked=false; var set=RW[R]; var k=R===0?3:R===1?4:5, pick=c.shuffle(set).slice(0,k); target=0; pick.forEach(function(w){ target+=w; }); limit=[40,38,36][R]; left=limit; c.setStage(R,N,'⏱ '+limit); panL.textContent=c.pick(S.it)+' '+target; tl.textContent=['쉬운 저울','추가 늘었어요','까다로운 추!'][R]; c.say('오른쪽 접시를 '+target+S.unit+'으로!');
    trayEl.innerHTML=''; tray=set.map(function(w){ var t={w:w,on:false}; t.b=c.btn(w,'min-width:50px;height:46px;background:#8a8a96;font-size:16px',function(){ if(locked) return; t.on=!t.on; c.tone(t.on?520:380,.07,'square',.08); refresh(); judge(); }); trayEl.appendChild(t.b); return t; }); refresh(); goal=0; }
  function judge(){ if(tsum===target){ locked=true; c.ok(); var bonus=.6+.4*left/limit; score+=bonus; c.say('⚖️ 딱 맞아요!','#3a8a4a'); R++; c.after(1000,function(){ if(R>=N) c.finish({rate:score/N,lines:['균형 성공 '+R+'/'+N],best:{val:Math.round(score/N*100),higher:true}}); else newRound(); }); } }
  c.tick(function(dt){ if(!locked){ left-=dt; c.setInfo('⏱ '+Math.max(0,Math.ceil(left))+' · 오른쪽 '+tsum+S.unit); if(left<=0){ locked=true; c.bad(); c.say('⏰ 시간 끝! 다음 저울로','#c03a3a'); R++; c.after(1000,function(){ if(R>=N) c.finish({rate:score/N,lines:['균형 성공 '+Math.round(score+.0001>0?Math.floor(score+.4):0)+'/'+N],best:{val:Math.round(score/N*100),higher:true}}); else newRound(); }); } }
    var diff=tsum-target; var want=clamp(diff/Math.max(8,target*.35),-1,1)*22; ang+=(want-ang)*Math.min(1,dt*6); place(); });
  newRound(); place(); c.st.get=function(){ return {target:target,tray:tray,tsum:function(){ return tsum; },R:R,locked:locked}; }; },
 fmt:function(v){ return v+'점'; }});

/* ═════════ 🍵 물 붓기·온도 맞추기 (카페·찻집) ═════════ */
IG.def({id:'pour',e:'🍵',name:'물 붓기 · 온도 맞추기',label:'물 붓기 온도',stages:3,
 rule:'🔥뜨거운 물과 🧊찬물을 <b>꾹 눌러</b> 따라요.<br>선까지 채우고 온도를 목표 범위에 맞춘 뒤 ✔를 눌러요. 넘치면 실패!',
 sets:{tea:{n:['녹차','홍차','보리차'],T:[[70,80],[88,96],[55,65]],c:'#9ad07a'},coffee:{n:['아메리카노','라떼','아이스 커피'],T:[[85,92],[60,70],[5,14]],c:'#8a5a38'}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.tea, N=3, R=0, vol=0, temp=22, sum=0, done=false, hold=0, score=0, line, tr, cup, liq, lineEl, therm, band;
  c.box.style.cssText+=';width:min(94%,330px);height:330px;background:#eaf3f7;border-radius:16px;overflow:hidden';
  cup=h('div','position:absolute;left:105px;top:50px;width:120px;height:170px;border:5px solid #6a7a8a;border-top:0;border-radius:0 0 22px 22px;background:rgba(255,255,255,.55);overflow:hidden'); liq=h('div','position:absolute;left:0;right:0;bottom:0;height:0;background:#e0a050'); cup.appendChild(liq);
  lineEl=h('div','position:absolute;left:-5px;right:-5px;height:3px;background:#e03a3a;box-shadow:0 0 0 1px #fff'); cup.appendChild(lineEl);
  var spoutH=h('div','position:absolute;left:24px;top:40px;font-size:34px','🔥'), spoutC=h('div','position:absolute;left:262px;top:40px;font-size:34px','🧊');
  therm=h('div','position:absolute;left:0;right:0;top:8px;text-align:center;font-weight:900;font-size:15px;color:#4a5a6a'); band=h('div','position:absolute;left:0;right:0;top:30px;text-align:center;font-weight:800;font-size:12px;color:#c0602a');
  var bh=c.btn('🔥 뜨거운 물','position:absolute;left:8px;bottom:62px;width:112px;max-width:calc(50% - 12px);padding-left:4px;padding-right:4px;height:54px;background:#e0643a;touch-action:none',function(){}), bc=c.btn('🧊 찬물','position:absolute;right:8px;bottom:62px;width:112px;max-width:calc(50% - 12px);padding-left:4px;padding-right:4px;height:54px;background:#3a8ad0;touch-action:none',function(){});
  var okb=c.btn('✔ 다 따랐어요','position:absolute;left:60px;right:60px;bottom:6px;height:48px;background:#5aa66a',function(){ if(!done) judge(); }); [cup,spoutH,spoutC,therm,band,bh,bc,okb].forEach(function(e){ c.box.appendChild(e); });
  var pourH=false, pourC=false; function hook(b,setf){ c.on(b,'pointerdown',function(e){ e.preventDefault(); setf(true); }); ['pointerup','pointerleave','pointercancel'].forEach(function(ev){ c.on(b,ev,function(){ setf(false); }); }); }
  hook(bh,function(v){ pourH=v; }); hook(bc,function(v){ pourC=v; });
  function newRound(){ done=false; vol=0; temp=22; sum=0; var T=S.T[R]; tr=[T[0],T[1]]; var tolF=[.09,.07,.055][R]; line=[.78,.7,.82][R]; line=line; lineEl.style.bottom=(line*100)+'%'; cup.dataset.tol=tolF; c.setStage(R,N,S.n[R]+' · 목표 '+tr[0]+'~'+tr[1]+'°C'); band.textContent='목표 '+tr[0]+'~'+tr[1]+'°C · 빨간 선까지'; liq.style.height='0'; c.say('버튼을 꾹 눌러 따라요'); }
  function judge(){ done=true; var tolF=+cup.dataset.tol, fillOK=Math.abs(vol-line)<=tolF, tOK=temp>=tr[0]&&temp<=tr[1]; var s=(fillOK&&tOK)?1:((fillOK||tOK)?.4:0); if(vol>1) s=0; score+=s; if(s>=1){ c.ok(); c.say('🎉 완벽한 '+S.n[R]+'!','#3a8a4a'); } else { c.bad(); c.say(vol>1?'💦 넘쳤어요!':(!fillOK?'양이 안 맞아요':'온도가 안 맞아요 ('+Math.round(temp)+'°C)'),'#c03a3a'); } R++; c.after(1200,function(){ if(R>=N) c.finish({rate:score/N,lines:['성공한 잔 '+Math.floor(score+.001)+'/'+N],best:{val:Math.round(score/N*100),higher:true}}); else newRound(); }); }
  c.tick(function(dt){ if(done) return; var dv=0; if(pourH) dv+=.3*dt; if(pourC) dv+=.3*dt; if(dv>0){ var T=0, f=0; if(pourH){ T+=95*.3*dt; f+=.3*dt; } if(pourC){ T+=8*.3*dt; f+=.3*dt; } var nt=(temp*vol+T)/(vol+f); temp=vol<=0?T/f:nt; vol+=f; if(!hold){ hold=1; } c.tone(300+vol*300,.05,'sine',.03); }
    if(R===2&&vol>0){ temp+=(22-temp)*Math.min(1,.05*dt); }
    liq.style.height=Math.min(100,vol*100)+'%'; var k=clamp((temp-5)/90,0,1); liq.style.background=S.c; liq.style.boxShadow='inset 0 0 0 100px rgba('+Math.round(40+k*215)+',90,'+Math.round(255-k*215)+',.38)'; therm.textContent='🌡️ '+Math.round(temp)+'°C  ·  채움 '+Math.round(vol*100)+'%';
    if(vol>1.02){ done=true; judgeOver(); } });
  function judgeOver(){ done=false; judge(); }
  newRound(); c.st.get=function(){ return {vol:function(){ return vol; },temp:function(){ return temp; },tr:function(){ return tr; },line:function(){ return line; },R:function(){ return R; },done:function(){ return done; },hot:function(v){ pourH=v; },cold:function(v){ pourC=v; },judge:function(){ judge(); }}; }; },
 fmt:function(v){ return v+'점'; }});

/* ═════════ 🧩 슬라이드 퍼즐 (장난감·보드게임) ═════════ */
IG.def({id:'slide',e:'🧩',name:'슬라이드 퍼즐',label:'슬라이드 퍼즐',stages:3,
 rule:'빈칸 옆 조각을 눌러 밀어서 <b>번호 순서대로</b> 맞춰요.<br>적게 움직일수록 높은 점수!',
 sets:{toy:['🧸','🚂','🎈','🪀','🎨','🪁','🚗','🎲','🧩','🪅','🚀','🎠','🪆','🛹','🎯'],board:['♟️','🎲','🃏','🧩','🎯','🪙','🔔','🎴','🀄','🎰','🔮','🧿','💎','🗝️','👑']},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.toy, cfg=[{n:3,sh:14,lim:80},{n:3,sh:34,lim:100},{n:4,sh:50,lim:140}], R=0, N=3, tiles, blank, moves, par, left, lock=false, score=0, grid, hist=[];
  c.box.style.cssText+=';width:min(92%,300px)'; grid=h('div','position:relative;width:100%;aspect-ratio:1/1;background:#d8c8a8;border-radius:12px;overflow:hidden'); c.box.appendChild(grid);
  function build(){ var n=cfg[R].n; grid.innerHTML=''; tiles=[]; for(var i=0;i<n*n;i++) tiles.push(i); blank=n*n-1; var last=-1; hist=[blank]; for(var k=0;k<cfg[R].sh;k++){ var nb=[], bx=blank%n, by=Math.floor(blank/n); if(bx>0) nb.push(blank-1); if(bx<n-1) nb.push(blank+1); if(by>0) nb.push(blank-n); if(by<n-1) nb.push(blank+n); nb=nb.filter(function(p){ return p!==last; }); var p=c.pick(nb); tiles[blank]=tiles[p]; tiles[p]=n*n-1; last=blank; blank=p; hist.push(p); }
    par=cfg[R].sh; moves=0; left=cfg[R].lim; lock=false; c.setStage(R,N,'움직임 0'); paint(); c.say(R===0?'빈칸 옆 조각을 눌러요':R===1?'조금 더 섞였어요':'4×4 도전!'); }
  function paint(){ var n=cfg[R].n; grid.innerHTML=''; for(var p=0;p<n*n;p++){ var v=tiles[p]; if(v===n*n-1) continue; (function(p,v){ var t=h('button','position:absolute;border:0;border-radius:10px;background:'+(v===p?'#bfe6b0':'#fff4d8')+';font-size:'+(n===3?32:24)+'px;box-shadow:inset 0 -4px 0 rgba(0,0,0,.14);cursor:pointer;touch-action:manipulation;transition:left .12s,top .12s;padding:0;line-height:1.05',S[v%S.length]+'<div style="font-size:11px;font-weight:900;color:#6a5a44">'+(v+1)+'</div>'); var w=100/n; t.style.width='calc('+w+'% - 4px)'; t.style.height='calc('+w+'% - 4px)'; t.style.left='calc('+(p%n)*w+'% + 2px)'; t.style.top='calc('+Math.floor(p/n)*w+'% + 2px)'; c.on(t,'click',function(){ move(p); }); grid.appendChild(t); })(p,v); } }
  function move(p){ if(lock) return; var n=cfg[R].n, px=p%n, py=Math.floor(p/n), bx=blank%n, by=Math.floor(blank/n); if(Math.abs(px-bx)+Math.abs(py-by)!==1){ c.tone(180,.08,'square',.06); return; } tiles[blank]=tiles[p]; tiles[p]=n*n-1; blank=p; moves++; c.tone(440+moves%6*40,.06,'triangle',.1); paint(); c.setInfo('움직임 '+moves+' · ⏱ '+Math.ceil(left));
    var okk=true; for(var i=0;i<n*n;i++) if(tiles[i]!==i){ okk=false; break; } if(okk){ lock=true; c.ok(); c.say('🎉 완성!','#3a8a4a'); var sc=Math.max(.55,1-Math.max(0,moves-par)/(par*2.2)); score+=sc; R++; c.after(1000,next); } }
  function next(){ if(R>=N) c.finish({rate:score/N,lines:['퍼즐 '+R+'개 완성','움직임을 아껴 보세요'],best:{val:Math.round(score/N*100),higher:true}}); else build(); }
  c.tick(function(dt){ if(lock) return; left-=dt; c.setInfo('움직임 '+moves+' · ⏱ '+Math.max(0,Math.ceil(left))); if(left<=0){ lock=true; c.bad(); c.say('⏰ 시간이 다 됐어요','#c03a3a'); R++; c.after(1000,next); } });
  build(); c.st.get=function(){ return {solution:function(){ var r=[]; for(var i=hist.length-2;i>=0;i--) r.push(hist[i]); return r; },move:move,R:function(){ return R; }}; }; },
 fmt:function(v){ return v+'점'; }});

/* ═════════ 🎻 음 맞추기 (노래방) ═════════ */
IG.def({id:'tune',e:'🎻',name:'소리 듣고 음 맞추기',label:'음 맞추기',stages:3,
 rule:'<b>기준음</b>을 듣고, 슬라이더로 <b>내 음</b>을 같은 높이로 맞춰요.<br>두 소리를 같이 켜면 가까울수록 울림이 느려져요. 눈보다 귀로!',
 start:function(c){ var N=3, R=0, score=0, tCents, base, ref=null, me=null, refOn=false, meOn=false, locked=false, sl, hint, f0=0;
  c.box.style.cssText+=';width:min(94%,330px);background:#f3ecff;border-radius:16px;padding:12px;box-sizing:border-box';
  hint=h('div','text-align:center;font-weight:900;font-size:16px;min-height:40px;line-height:40px;color:#5a3a8a'); c.box.appendChild(hint);
  var row=h('div','display:flex;gap:8px;margin:8px 0'); c.box.appendChild(row); var br=c.btn('🔊 기준음 켜기','flex:1;background:#8a5ad0',function(){ refOn=!refOn; sync(); }), bm=c.btn('🎵 내 음 켜기','flex:1;background:#e0803a',function(){ meOn=!meOn; sync(); }); row.appendChild(br); row.appendChild(bm);
  sl=document.createElement('input'); sl.type='range'; sl.min=0; sl.max=1200; sl.step=1; sl.value=600; sl.style.cssText='width:100%;height:44px;margin:6px 0'; c.box.appendChild(sl);
  var lab=h('div','display:flex;justify-content:space-between;font-size:11px;color:#8a7a9a;font-weight:700','<span>낮은 음</span><span>높은 음</span>'); c.box.appendChild(lab);
  var go=c.btn('✔ 이 음으로 확정','width:100%;margin-top:8px;background:#5aa66a',function(){ judge(); }); c.box.appendChild(go);
  function freq(cents){ return f0*Math.pow(2,cents/1200); }
  function sync(){ br.textContent=refOn?'🔊 기준음 끄기':'🔊 기준음 켜기'; bm.textContent=meOn?'🎵 내 음 끄기':'🎵 내 음 켜기'; ref.v(refOn?1:0); me.v(meOn?1:0); me.f(freq(+sl.value)); }
  function err(){ return +sl.value-tCents; }
  function upd(){ me.f(freq(+sl.value)); var e=err(), a=Math.abs(e); if(R===0){ hint.textContent=a<20?'👍 거의 같아요!':(e<0?'▲ 더 높게':'▼ 더 낮게'); } else if(R===1){ hint.textContent=a<25?'🔥 뜨거워요!':a<80?'☀️ 따뜻해요':a<200?'🌤️ 미지근해요':'🧊 차가워요'; } else hint.textContent='🎧 귀로만 맞춰요'; }
  function newRound(){ locked=false; f0=196*Math.pow(2,c.int(8)/12); tCents=150+c.int(900); sl.value=c.int(1200); c.setStage(R,N,['힌트: 화살표','힌트: 온도','힌트 없음'][R]); c.say('두 소리를 켜고 맞춰 봐요'); refOn=true; meOn=true; ref.f(freq(tCents)); upd(); sync(); }
  function judge(){ if(locked) return; locked=true; var a=Math.abs(err()), s=a<=20?1:a<=50?.7:a<=100?.4:.1; score+=s; refOn=false; meOn=false; sync(); if(s>=.7){ c.ok(); c.say((a<=20?'🎯 완벽! ':'👍 좋아요! ')+'차이 '+Math.round(a)+'센트','#3a8a4a'); } else { c.bad(); c.say('차이 '+Math.round(a)+'센트 · 조금 더 귀 기울여요','#c03a3a'); } R++; c.after(1400,function(){ if(R>=N) c.finish({rate:score/N,lines:['음 3번 맞추기 완료'],best:{val:Math.round(score/N*100),higher:true}}); else newRound(); }); }
  ref=c.hum('sine',.12); me=c.hum('triangle',.12); c.on(sl,'input',upd); newRound(); c.st.get=function(){ return {target:function(){ return tCents; },sl:sl,judge:judge,R:function(){ return R; }}; }; },
 fmt:function(v){ return v+'점'; }});

/* ═════════ 🔦 손전등 미로 (방탈출·동굴) ═════════ */
IG.def({id:'maze',e:'🔦',name:'손전등 미로',label:'손전등 미로',stages:3,
 rule:'어두운 미로를 손전등으로 비추며 걸어요. <b>▲ 앞으로 · ◀▶ 몸 돌리기 · ▼ 뒤로</b>.<br><b>🔑 열쇠</b>를 먼저 줍고 <b>🚪 출구</b>로! 💡번쩍은 3번만 쓸 수 있어요.',
 start:function(c){ var cfg=[{n:7,t:60,r:2.8},{n:9,t:80,r:2.5},{n:11,t:100,r:2.2}], N=3, R=0, score=0, n, W, E, px, py, key, kx, ky, ex, ey, seen, flash, left, lim, locked=false, cv, g, size=300, bolts=3, hasKey=false, bl, face=1;
  c.box.style.cssText+=';width:'+size+'px;max-width:100%'; cv=document.createElement('canvas'); cv.width=size; cv.height=size; cv.style.cssText='width:100%;border-radius:12px;background:#111;touch-action:none;display:block'; c.box.appendChild(cv); g=cv.getContext('2d');
  var pad=h('div','display:grid;grid-template-columns:repeat(3,56px);grid-template-rows:repeat(2,50px);gap:4px;justify-content:center;margin-top:8px'); c.box.appendChild(pad);
  function mk(t,dx,dy,col){ var b=c.btn(t,'padding:0;font-size:20px;background:#4a5a7a;grid-column:'+col[0]+';grid-row:'+col[1],function(){ go(dx,dy); }); pad.appendChild(b); return b; }
  mk('▲',0,-1,[2,1]); mk('◀',-1,0,[1,2]); mk('▼',0,1,[2,2]); mk('▶',1,0,[3,2]); var bb=c.btn('💡 번쩍 ×3','padding:0;font-size:11px;background:#e0b020;grid-column:1;grid-row:1',function(){ if(bolts>0&&!locked){ bolts--; flash=1.2; bb.textContent='💡 번쩍 ×'+bolts; c.tone(900,.2,'sine',.1); } }); pad.appendChild(bb);
  /* 1인칭 3D 화면: ▲▼ 는 보는 방향으로 걷기, ◀▶ 는 몸 돌리기. 2D 화면: 예전처럼 상하좌우 */
  function go(dx,dy){ if(!c._v3) return step(dx,dy); if(locked) return; if(dx){ face+=dx; c.tone(240,.03,'triangle',.04); return; } var d=[[0,-1],[1,0],[0,1],[-1,0]][((face%4)+4)%4]; step(-dy*d[0],-dy*d[1]); }
  function gen(){ n=cfg[R].n; W=[]; for(var i=0;i<n*n;i++) W.push(15); var vis={}; var st=[[0,0]]; vis[0]=1; while(st.length){ var cu=st[st.length-1], x=cu[0], y=cu[1], nb=[]; [[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]].forEach(function(d){ var nx=x+d[0], ny=y+d[1]; if(nx>=0&&ny>=0&&nx<n&&ny<n&&!vis[ny*n+nx]) nb.push([nx,ny,d[2],d[3]]); }); if(!nb.length){ st.pop(); continue; } var q=c.pick(nb); W[y*n+x]&=~q[2]; W[q[1]*n+q[0]]&=~q[3]; vis[q[1]*n+q[0]]=1; st.push([q[0],q[1]]); }
    /* 벽 몇 개 더 뚫어 샛길 만들기 */ for(var k=0;k<n;k++){ var rx=c.int(n-1), ry=c.int(n); W[ry*n+rx]&=~2; W[ry*n+rx+1]&=~8; }
    px=0; py=0; ex=n-1; ey=n-1; do{ kx=c.int(n); ky=c.int(n); }while(Math.abs(kx-ex)+Math.abs(ky-ey)<n-1||Math.abs(kx)+Math.abs(ky)<3); hasKey=false; face=W[0]&2?2:1; seen={}; flash=0; lim=cfg[R].t; left=lim; locked=false; bolts=3; bb.textContent='💡 번쩍 ×3'; c.setStage(R,N,'⏱ '+lim); c.say('🔑 열쇠를 찾아요'); }
  function step(dx,dy){ if(locked) return; var bit=dx===1?2:dx===-1?8:dy===1?4:1; if(W[py*n+px]&bit){ c.tone(150,.05,'square',.05); return; } px+=dx; py+=dy; c.tone(300+((px+py)%5)*30,.04,'triangle',.05);
    if(!hasKey&&px===kx&&py===ky){ hasKey=true; c.ok(); c.say('🔑 열쇠를 얻었어요! 🚪로 가요','#3a8a4a'); }
    if(px===ex&&py===ey){ if(hasKey){ locked=true; c.win(); var sc=.6+.4*left/lim; score+=sc; c.say('🚪 탈출 성공!','#3a8a4a'); R++; c.after(1100,function(){ if(R>=N) c.finish({rate:score/N,lines:['탈출한 미로 '+R+'/'+N,'남은 번쩍 '+bolts],best:{val:Math.round(score/N*100),higher:true}}); else gen(); }); } else c.say('🔒 잠겼어요… 열쇠가 필요해요','#c03a3a'); } }
  function draw(dt){ var cs=size/n, r=cfg[Math.min(R,N-1)].r*cs; g.fillStyle='#0a0a12'; g.fillRect(0,0,size,size); flash=Math.max(0,flash-dt);
    for(var y=0;y<n;y++) for(var x=0;x<n;x++){ var d=Math.hypot(x-px,y-py)*cs, vis=d<r||flash>0; if(d<r) seen[y*n+x]=1; var mem=seen[y*n+x]; if(!vis&&!mem) continue; var a=vis?(flash>0?.95:clamp(1-d/r*.6,.35,1)):.22; g.globalAlpha=a; g.fillStyle='#2a3250'; g.fillRect(x*cs,y*cs,cs,cs); g.strokeStyle='#e8e0c0'; g.lineWidth=2; g.beginPath(); var w=W[y*n+x], X=x*cs, Y=y*cs; if(w&1){ g.moveTo(X,Y); g.lineTo(X+cs,Y); } if(w&2){ g.moveTo(X+cs,Y); g.lineTo(X+cs,Y+cs); } if(w&4){ g.moveTo(X,Y+cs); g.lineTo(X+cs,Y+cs); } if(w&8){ g.moveTo(X,Y); g.lineTo(X,Y+cs); } g.stroke(); }
    g.globalAlpha=1; g.font=(cs*.7)+'px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; function it(x,y,e){ var d=Math.hypot(x-px,y-py)*cs; if(d<r||flash>0||seen[y*n+x]){ g.globalAlpha=(d<r||flash>0)?1:.5; g.fillText(e,(x+.5)*cs,(y+.5)*cs+1); g.globalAlpha=1; } }
    if(!hasKey) it(kx,ky,'🔑'); it(ex,ey,'🚪'); if(c._v3){ g.save(); g.translate((px+.5)*cs,(py+.5)*cs); g.rotate(face*Math.PI/2); g.fillStyle='#ff5a4a'; g.beginPath(); g.moveTo(0,-cs*.36); g.lineTo(cs*.27,cs*.3); g.lineTo(0,cs*.14); g.lineTo(-cs*.27,cs*.3); g.fill(); g.restore(); } else g.fillText('🧑',(px+.5)*cs,(py+.5)*cs+1); }
  var sx=null, sy=null; c.on(cv,'pointerdown',function(e){ sx=e.clientX; sy=e.clientY; }); c.on(cv,'pointermove',function(e){ if(sx==null) return; var dx=e.clientX-sx, dy=e.clientY-sy; if(Math.max(Math.abs(dx),Math.abs(dy))>22){ if(Math.abs(dx)>Math.abs(dy)) go(dx>0?1:-1,0); else go(0,dy>0?1:-1); sx=e.clientX; sy=e.clientY; } }); ['pointerup','pointercancel','pointerleave'].forEach(function(ev){ c.on(cv,ev,function(){ sx=null; }); });
  c.on(document,'keydown',function(e){ var m={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]; if(m) go(m[0],m[1]); });
  c.tick(function(dt){ if(!locked){ left-=dt; c.setInfo('⏱ '+Math.max(0,Math.ceil(left))+(hasKey?' · 🔑':'')); if(left<=0){ locked=true; c.bad(); c.say('⏰ 시간이 다 됐어요','#c03a3a'); R++; c.after(1100,function(){ if(R>=N) c.finish({rate:score/N,lines:['탈출한 미로 '+Math.floor(score+.4)+'/'+N],best:{val:Math.round(score/N*100),higher:true}}); else gen(); }); } } draw(dt); });
  gen(); c.v3=function(){ return {W:size,H:size,n:n,w:W,px:px,py:py,kx:kx,ky:ky,ex:ex,ey:ey,hasKey:hasKey,face:face,flash:flash,cv:cv}; }; c.st.dbg=function(){ return {px:px,py:py,kx:kx,ky:ky,ex:ex,ey:ey,n:n,W:W,hasKey:hasKey}; }; c.st.step=step; },
 fmt:function(v){ return v+'점'; }});

/* ═════════ 🏗️ 스택 쌓기 (기념품·베이커리) ═════════ */
IG.def({id:'stack',e:'🏗️',name:'스택 쌓기',label:'스택 쌓기',stages:3,
 rule:'움직이는 판을 <b>누르면 떨어져요</b>. 아래 판과 겹친 만큼만 남아요!<br>정확히 맞추면 콤보 · 판이 없어지면 끝. 높이 쌓아요.',
 sets:{box:{em:'🎁',hue:20},cake:{em:'🍰',hue:330},brick:{em:'🧱',hue:10}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.box, W0=130, size=300, H=400, cv=document.createElement('canvas'), g, stack, cur, dir=1, cx, w, floors=0, combo=0, over=false, scroll=0, sc=0, parts=[], hue=S.hue, bh=22, best;
  c.box.style.cssText+=';width:'+size+'px;max-width:100%'; cv.width=size; cv.height=H; cv.style.cssText='width:100%;border-radius:14px;background:linear-gradient(#bfe0ff,#fff0d8);touch-action:manipulation;display:block'; c.box.appendChild(cv); g=cv.getContext('2d');
  stack=[{x:size/2,w:W0}]; cx=0; w=W0; function spd(){ return 120+floors*9; }
  function stageOf(){ return floors<6?0:floors<14?1:2; } c.setStage(0,3,'높이 0');
  function drop(){ if(over) return; var top=stack[stack.length-1], x=cx, dx=x-top.x, ov=w-Math.abs(dx); if(ov<=0){ over=true; c.bad(); c.say('💥 판이 없어졌어요','#c03a3a'); parts.push({x:x,w:w,vy:0,dy:0,hue:hue}); c.after(1300,function(){ c.finish({rate:Math.min(1,floors/18),lines:['쌓은 높이 '+floors+'층','최고 콤보 '+(c.st.bc||0)],best:{val:floors,higher:true}}); }); return; }
    var perfect=Math.abs(dx)<4; if(perfect){ combo++; c.st.bc=Math.max(c.st.bc||0,combo); x=top.x; ov=w; if(combo>=3) w=Math.min(W0,w+6); c.tone(520+Math.min(combo,8)*70,.14,'triangle',.14); c.say(combo>=2?'✨ 콤보 '+combo+'!':'✨ 딱!','#3a8a4a'); }
    else { combo=0; var L=Math.max(cx-w/2,top.x-w/2), Rr=Math.min(cx+w/2,top.x+w/2), pl=dx>0?Rr:cx-w/2, pr=dx>0?cx+w/2:L; parts.push({x:(pl+pr)/2,w:Math.abs(pr-pl),vy:0,dy:0,hue:hue}); x=(L+Rr)/2; w=ov; c.tone(330,.1,'square',.08); c.say(''); }
    stack.push({x:x,w:w,hue:hue}); floors++; hue=(hue+14)%360; dir=floors%2?-1:1; cx=dir>0?w/2:size-w/2; var s=stageOf(); c.setStage(s,3,'높이 '+floors+(combo>1?' · 콤보 '+combo:'')); }
  function frame(dt){ if(!over){ cx+=dir*spd()*dt; if(cx>size-w/2){ cx=size-w/2; dir=-1; } if(cx<w/2){ cx=w/2; dir=1; } }
    var targetScroll=Math.max(0,(stack.length-6))*bh; scroll+=(targetScroll-scroll)*Math.min(1,dt*6);
    g.clearRect(0,0,size,H); function Y(i){ return H-30-(i+1)*bh+scroll; }
    g.fillStyle='#8aa86a'; g.fillRect(0,H-30+scroll,size,60);
    stack.forEach(function(b,i){ var hh=b.hue==null?S.hue:b.hue; g.fillStyle='hsl('+hh+',70%,'+(60-Math.min(20,i))+'%)'; g.fillRect(b.x-b.w/2,Y(i),b.w,bh-2); g.fillStyle='rgba(255,255,255,.35)'; g.fillRect(b.x-b.w/2,Y(i),b.w,4); });
    if(!over){ g.fillStyle='hsl('+hue+',75%,60%)'; g.fillRect(cx-w/2,Y(stack.length),w,bh-2); }
    parts.forEach(function(p){ p.vy+=900*dt; p.dy=(p.dy||0)+p.vy*dt; g.fillStyle='hsl('+p.hue+',60%,55%)'; g.globalAlpha=Math.max(0,1-p.dy/260); g.fillRect(p.x-p.w/2,Y(stack.length-1)+p.dy,p.w,bh-2); g.globalAlpha=1; }); parts=parts.filter(function(p){ return (p.dy||0)<300; });
    g.font='22px sans-serif'; g.textAlign='center'; g.fillStyle='#4a3a28'; g.fillText(S.em+' '+floors,size/2,24); }
  c.on(cv,'pointerdown',function(e){ e.preventDefault(); drop(); }); c.tick(frame); c.st.drop=drop; c.st.pos=function(){ return {cx:cx,w:w,top:stack[stack.length-1],floors:floors}; }; cx=w/2; },
 fmt:function(v){ return v+'층'; }});
})();
