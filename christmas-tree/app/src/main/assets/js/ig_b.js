/* ig_b.js — 🎲 실내 미니게임 2/3: 거스름돈 · 색 섞기 · 낱말 조합 · 줄 잇기 · 우편 분류 · 회전 접시 · 상성 대결 · 반응속도 */
(function(){
'use strict';
if(!window.IG) return;
var IG=window.IG, h=window.T2.ac.api.h, clamp=IG.clamp;
function comma(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,','); }

/* ═════════ 💴 거스름돈 (편의점·분식집) ═════════ */
IG.def({id:'change',e:'💴',name:'거스름돈 계산',label:'거스름돈',stages:3,
 rule:'손님이 낸 돈에서 물건값을 뺀 <b>거스름돈</b>을 동전·지폐를 눌러 쟁반에 담아요.<br>정확히 맞으면 [건네기]! 손님은 오래 못 기다려요.',
 sets:{cvs:['🥤 음료','🍙 삼각김밥','🍫 초콜릿','🍜 컵라면','🧃 주스','🥐 빵'],snack:['🍢 어묵','🌶️ 떡볶이','🍤 튀김','🥟 만두','🍙 김밥','🍥 순대']},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.cvs, N=5, R=0, hearts=3, ok=0, tray=0, price=0, paid=0, left=0, lim=0, locked=false, coins=[10000,5000,1000,500,100,50,10], plan, gv=0, tot=0, who;
  c.box.style.cssText+=';width:min(94%,330px);background:#eef6ea;border-radius:16px;padding:10px;box-sizing:border-box';
  who=h('div','text-align:center;font-size:42px;height:50px'); var info=h('div','text-align:center;font-weight:900;font-size:15px;line-height:1.6;background:#fff;border-radius:12px;padding:6px;margin:4px 0'); var trayEl=h('div','text-align:center;font-weight:900;font-size:20px;background:#ffe9a8;border-radius:12px;padding:8px;margin:6px 0'); [who,info,trayEl].forEach(function(e){ c.box.appendChild(e); });
  var grid=h('div','display:grid;grid-template-columns:repeat(4,1fr);gap:6px'); c.box.appendChild(grid);
  coins.forEach(function(v){ var b=c.btn((v>=1000?'💵 ':'🪙 ')+comma(v),'padding:0 2px;font-size:13px;height:46px;background:'+(v>=1000?'#4a9a6a':'#c89a3a'),function(){ if(locked) return; tray+=v; c.tone(v>=1000?500:760,.06,'triangle',.1); show(); }); grid.appendChild(b); });
  grid.appendChild(c.btn('↩ 비우기','font-size:13px;height:46px;background:#8a8a96',function(){ if(locked) return; tray=0; show(); })); var give=c.btn('✔ 건네기','grid-column:span 3;height:46px;background:#e0643a',function(){ if(locked) return; judge(); }); grid.appendChild(give);
  function show(){ trayEl.textContent='🧺 쟁반 '+comma(tray)+'원'; }
  function mk(){ locked=false; tray=0; var st=R<2?0:R<4?1:2, step=st===0?100:st===1?50:10; var pr=0; do{ pr=(c.int(R<2?30:R<4?95:150)+8)*step+(st===2?c.int(5)*10:0); }while(pr<500); pr=Math.round(pr/step)*step; var pays=st===0?[5000,10000]:st===1?[5000,10000,20000?10000:10000]:[10000,50000]; paid=c.pick(pays); while(paid<=pr) paid+=5000; if(paid>20000&&st<2) paid=10000; if(paid<=pr) paid=Math.ceil((pr+1)/1000)*1000+5000; price=pr; plan=paid-price; lim=[22,18,14][st]; left=lim; who.textContent=c.pick(['🧑','👩','👴','🧒','👨‍🎓','👩‍🦰']); info.innerHTML=c.pick(S)+' <b>'+comma(price)+'원</b><br>손님이 <b>'+comma(paid)+'원</b>을 냈어요'; c.setStage(st,3,'손님 '+(R+1)+'/'+N+' · ❤️'+hearts); show(); c.say('거스름돈은 얼마일까요?'); }
  function nextC(){ R++; if(R>=N||hearts<=0) c.finish({rate:(ok/N)*(hearts<=0?.8:1),lines:['정확히 거슬러 준 손님 '+ok+'/'+N],best:{val:ok*10+hearts,higher:true}}); else mk(); }
  function judge(){ locked=true; if(tray===plan){ ok++; c.ok(); who.textContent='😄'; c.say('🎉 정확해요!','#3a8a4a'); } else { hearts--; c.bad(); who.textContent='😠'; c.say('틀렸어요! 정답은 '+comma(plan)+'원 (쟁반 '+comma(tray)+'원)','#c03a3a'); } c.after(1500,nextC); }
  c.tick(function(dt){ if(locked) return; left-=dt; c.setInfo('⏱ '+Math.max(0,Math.ceil(left))+' · ❤️'+hearts+' · 정확 '+ok); if(left<=0){ locked=true; hearts--; c.bad(); who.textContent='😤'; c.say('손님이 떠났어요 (정답 '+comma(plan)+'원)','#c03a3a'); c.after(1500,nextC); } });
  mk(); c.st.plan=function(){ return {plan:plan,add:function(v){ tray+=v; show(); },judge:judge}; }; },
 fmt:function(v){ return Math.floor(v/10)+'명 정확'; }});

/* ═════════ 🎨 색 섞기 (꽃집·과학관) ═════════ */
IG.def({id:'mix',e:'🎨',name:'색 섞기',label:'색 섞기',stages:3,
 rule:'빨강·노랑·파랑 <b>물감 방울</b>을 섞어 왼쪽 <b>목표 색</b>과 똑같이 만들어요.<br>방울 수가 많아질수록 어려워져요.',
 sets:{flower:{t:'꽃물 들이기',names:['🌸','🌻','🪻']},lab:{t:'시약 배합',names:['🧪','⚗️','🔬']}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.flower, N=3, R=0, score=0, drops, tgt, tcol, locked=false, BASE=[[224,42,42],[244,210,42],[42,90,224],[250,250,250]], NM=['🔴 빨강','🟡 노랑','🔵 파랑','⚪ 하양'], tswatch, mswatch, cnt;
  c.box.style.cssText+=';width:min(94%,330px);background:#fff;border-radius:16px;padding:10px;box-sizing:border-box';
  var row=h('div','display:flex;gap:10px;justify-content:center;align-items:center'); tswatch=h('div','width:120px;height:110px;border-radius:14px;border:3px solid #6a5a44;text-align:center;font-size:12px;font-weight:900;color:#fff;text-shadow:0 1px 3px #000;line-height:20px','목표 색'); mswatch=h('div','width:120px;height:110px;border-radius:14px;border:3px solid #6a5a44;text-align:center;font-size:12px;font-weight:900;color:#fff;text-shadow:0 1px 3px #000;line-height:20px','내 색'); row.appendChild(tswatch); row.appendChild(mswatch); c.box.appendChild(row);
  cnt=h('div','text-align:center;font-weight:800;margin:6px 0;font-size:13px'); c.box.appendChild(cnt); var grid=h('div','display:grid;grid-template-columns:repeat(2,1fr);gap:6px'); c.box.appendChild(grid); var btn=[];
  BASE.forEach(function(b,i){ var bt=c.btn(NM[i]+' 방울','height:48px;background:rgb('+b[0]+','+b[1]+','+b[2]+');color:'+(i===3||i===1?'#333':'#fff')+';border:2px solid #fff;box-shadow:0 0 0 1px #aaa',function(){ if(locked) return; drops[i]++; c.tone(500+i*90,.07,'sine',.1); paint(); }); btn.push(bt); grid.appendChild(bt); });
  grid.appendChild(c.btn('↩ 비우기','height:46px;background:#8a8a96',function(){ if(locked) return; drops=[0,0,0,0]; paint(); })); grid.appendChild(c.btn('✔ 완성','height:46px;background:#5aa66a',function(){ if(locked) judge(); else judge(); }));
  function mixc(d){ var s=d[0]+d[1]+d[2]+d[3]; if(!s) return [30,30,40]; var r=0,g=0,b=0; for(var i=0;i<4;i++){ r+=BASE[i][0]*d[i]; g+=BASE[i][1]*d[i]; b+=BASE[i][2]*d[i]; } return [Math.round(r/s),Math.round(g/s),Math.round(b/s)]; }
  function css(a){ return 'rgb('+a[0]+','+a[1]+','+a[2]+')'; }
  function paint(){ var m=mixc(drops), s=drops[0]+drops[1]+drops[2]+drops[3]; mswatch.style.background=css(m); mswatch.textContent='내 색 · '+s+'방울'; cnt.textContent='🔴'+drops[0]+' 🟡'+drops[1]+' 🔵'+drops[2]+(R>=2?' ⚪'+drops[3]:''); }
  function newR(){ locked=false; drops=[0,0,0,0]; var tot=[4,6,8][R], t=[0,0,0,0], i; for(i=0;i<tot;i++) t[c.int(R>=2?4:3)]++; tgt=t; tcol=mixc(t); tswatch.style.background=css(tcol); tswatch.textContent='목표 색'; btn[3].style.display=R>=2?'':'none'; c.setStage(R,N,S.t+' · 방울 약 '+tot+'개'); c.say(R===0?'목표와 같은 색을 만들어요':R===1?'조금 더 섞어야 해요':'하양으로 연하게도 만들어요'); paint(); }
  function judge(){ if(locked) return; locked=true; var m=mixc(drops), d=Math.hypot(m[0]-tcol[0],m[1]-tcol[1],m[2]-tcol[2]), s=clamp(1-d/150,0,1); if(d<14) s=1; else if(d<30) s=Math.max(s,.75); score+=s; if(s>=.75){ c.ok(); c.say((d<14?'🎯 완벽한 색! ':'👍 거의 같아요! ')+'차이 '+Math.round(d),'#3a8a4a'); } else { c.bad(); c.say('색이 좀 달라요 (차이 '+Math.round(d)+')','#c03a3a'); } tswatch.textContent='정답 방울 🔴'+tgt[0]+' 🟡'+tgt[1]+' 🔵'+tgt[2]+(tgt[3]?' ⚪'+tgt[3]:''); R++; c.after(1600,function(){ if(R>=N) c.finish({rate:score/N,lines:['색 3번 만들기 완료'],best:{val:Math.round(score/N*100),higher:true}}); else newR(); }); }
  newR(); c.st.get=function(){ return {tgt:tgt,drops:drops,set:function(d){ drops=d; paint(); },judge:judge}; }; },
 fmt:function(v){ return v+'점'; }});

/* ═════════ 🔤 낱말 조합 (서점·도서관) ═════════ */
IG.def({id:'word',e:'🔤',name:'낱말 조합',label:'낱말 조합',stages:3,
 rule:'섞여 있는 <b>글자 조각</b>을 순서대로 눌러 뜻풀이에 맞는 낱말을 만들어요.<br>틀리면 처음부터! 시간 안에 많이.',
 bank:[['서점','📖','책을 파는 곳'],['도서','📚','책의 다른 이름'],['우표','📮','편지에 붙이는 작은 종이'],['연필','✏️','글씨를 쓰는 나무 도구'],['독서','📖','책을 읽는 일'],
  ['도서관','🏛️','책을 빌려주는 공공 건물'],['편의점','🏪','밤에도 여는 작은 가게'],['소설책','📕','지어낸 이야기 책'],['사전','📔','낱말 뜻을 찾아보는 책'],['만화책','📗','그림으로 된 이야기 책'],['책갈피','🔖','읽던 곳을 표시하는 것'],['그림책','🖼️','아이들이 보는 그림 위주의 책'],
  ['도서관장','👩‍🏫','도서관을 책임지는 사람'],['베스트셀러','🏆','가장 많이 팔린 책'],['독서감상문','📝','읽은 느낌을 적은 글'],['책읽기대회','🥇','독서 실력을 겨루는 행사']],
 start:function(c){ var N=6, R=0, ok=0, tiles=[], ans, hit, left, lim, locked=false, slots, trayEl, bank=this.bank, used={};
  c.box.style.cssText+=';width:min(94%,330px);background:#fdf3e0;border-radius:16px;padding:12px;box-sizing:border-box';
  var hint=h('div','text-align:center;font-weight:900;font-size:15px;line-height:1.6;background:#fff;border-radius:12px;padding:8px'); slots=h('div','display:flex;gap:6px;justify-content:center;margin:12px 0;min-height:54px'); trayEl=h('div','display:flex;gap:8px;flex-wrap:wrap;justify-content:center'); [hint,slots,trayEl].forEach(function(e){ c.box.appendChild(e); });
  function pickWord(){ var L=R<2?2:R<4?3:4, pool=bank.filter(function(w){ return (L===4?w[0].length>=4:w[0].length===L)&&!used[w[0]]; }); if(!pool.length) pool=bank.filter(function(w){ return !used[w[0]]; }); var w=c.pick(pool.length?pool:bank); used[w[0]]=1; return w; }
  function mk(){ locked=false; var w=pickWord(); ans=w[0].split(''); hit=0; var order; do{ order=c.shuffle(ans.map(function(ch,i){ return i; })); }while(order.length>1&&order.every(function(v,i){ return v===i; })); lim=[24,26,30][R<2?0:R<4?1:2]; left=lim; hint.innerHTML=w[1]+' '+w[2]+' <span style="color:#8a7a64">('+ans.length+'글자)</span>'; slots.innerHTML=''; trayEl.innerHTML=''; tiles=[];
    ans.forEach(function(){ slots.appendChild(h('div','width:48px;height:52px;border-radius:12px;border:3px dashed #c8a878;background:#fff;text-align:center;line-height:52px;font-size:28px;font-weight:900;color:#3a2f24','')); });
    order.forEach(function(oi){ var t={ch:ans[oi],oi:oi,used:false}; t.b=c.btn(t.ch,'width:56px;height:56px;font-size:26px;background:#e0803a;padding:0',function(){ press(t); }); trayEl.appendChild(t.b); tiles.push(t); }); c.setStage(R<2?0:R<4?1:2,3,'낱말 '+(R+1)+'/'+N+' · ⏱ '+lim); c.say('글자를 순서대로 눌러요'); }
  function press(t){ if(locked||t.used) return; if(t.ch===ans[hit]){ t.used=true; t.b.style.opacity=.25; slots.children[hit].textContent=t.ch; slots.children[hit].style.borderStyle='solid'; slots.children[hit].style.borderColor='#5aa66a'; c.tone(500+hit*90,.09,'triangle',.12); hit++; if(hit>=ans.length){ locked=true; ok++; c.ok(); c.say('🎉 '+ans.join('')+'!','#3a8a4a'); c.after(1000,nextW); } }
    else { c.bad(); c.say('앗, 그 글자가 아니에요','#c03a3a'); hit=0; tiles.forEach(function(x){ x.used=false; x.b.style.opacity=1; }); for(var i=0;i<slots.children.length;i++){ slots.children[i].textContent=''; slots.children[i].style.borderStyle='dashed'; slots.children[i].style.borderColor='#c8a878'; } } }
  function nextW(){ R++; if(R>=N) c.finish({rate:ok/N,lines:['만든 낱말 '+ok+'/'+N],best:{val:ok,higher:true}}); else mk(); }
  c.tick(function(dt){ if(locked) return; left-=dt; c.setInfo('⏱ '+Math.max(0,Math.ceil(left))+' · 성공 '+ok); if(left<=0){ locked=true; c.bad(); c.say('⏰ 정답은 “'+ans.join('')+'”','#c03a3a'); c.after(1400,nextW); } });
  mk(); c.st.ans=function(){ return ans.join(''); }; c.st.press=function(ch){ for(var i=0;i<tiles.length;i++) if(!tiles[i].used&&tiles[i].ch===ch){ press(tiles[i]); return true; } return false; }; },
 fmt:function(v){ return v+'개'; }});

/* ═════════ 🧵 줄 잇기 (기념품·도서관·박물관) ═════════ */
IG.def({id:'link',e:'🧵',name:'줄 잇기',label:'줄 잇기',stages:3,
 rule:'왼쪽 칸에서 오른쪽 칸까지 <b>손가락으로 줄</b>을 이어 짝을 맞춰요.<br>[확인]을 누르면 채점! 첫 확인에 맞힐수록 높은 점수.',
 sets:{souvenir:{t:'기념품과 고장',P:[['🏯 화성 열쇠고리','수원'],['🌊 해녀 인형','제주'],['🍬 엿 세트','여수'],['🏔️ 단풍 책갈피','설악산'],['🐢 돌하르방','제주'],['🌉 야경 엽서','부산'],['⛩️ 첨성대 모형','경주'],['🍓 딸기 잼','논산'],['🎐 한지 부채','전주']]},
  books:{t:'책과 지은이',P:[['📕 운수 좋은 날','현진건'],['📗 동백꽃','김유정'],['📘 난중일기','이순신'],['📙 동의보감','허준'],['📓 훈민정음','세종대왕'],['📔 열하일기','박지원'],['📒 목민심서','정약용'],['📕 별 헤는 밤','윤동주']]},
  relic:{t:'유물과 시대',P:[['🏺 빗살무늬 토기','신석기'],['🗡️ 비파형 동검','청동기'],['👑 금관','신라'],['📜 훈민정음 해례본','조선'],['🏯 수원 화성','조선'],['⚱️ 고려청자','고려'],['🪨 반구대 암각화','선사'],['🔔 성덕대왕 신종','통일신라']]}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.souvenir, cfg=[4,5,6], N=3, R=0, score=0, n, left, right, links, drag=null, cv, g, size=300, H=300, checks, locked=false, firstOK=0, tot=0;
  c.box.style.cssText+=';width:'+size+'px;max-width:100%'; cv=document.createElement('canvas'); cv.width=size; cv.height=H; cv.style.cssText='width:100%;border-radius:14px;background:#fff7e0;touch-action:none;display:block'; c.box.appendChild(cv); g=cv.getContext('2d'); var cb=c.btn('✔ 확인','width:100%;margin-top:8px;background:#5aa66a',function(){ check(); }); c.box.appendChild(cb);
  function pos(side,i){ var step=(H-30)/n; return {x:side===0?76:size-76,y:20+step*(i+.5)}; }
  function newR(){ locked=false; checks=0; n=cfg[R]; var seenA={}, P=c.shuffle(S.P).filter(function(q){ if(seenA[q[1]]) return false; seenA[q[1]]=1; return true; }).slice(0,n); left=P.map(function(p,i){ return {t:p[0],a:p[1],id:i}; }); right=c.shuffle(P.map(function(p,i){ return {t:p[1],id:i}; })); right=[]; var ans=c.shuffle(P.map(function(p,i){ return i; })); ans.forEach(function(k){ right.push({t:P[k][1],id:k}); }); links={}; c.setStage(R,N,S.t+' · '+n+'쌍'); c.say('왼쪽에서 오른쪽으로 끌어서 이어요'); }
  function hitNode(x,y,side){ for(var i=0;i<n;i++){ var p=pos(side,i); if(Math.abs(x-p.x)<70&&Math.abs(y-p.y)<(H-30)/n/2) return i; } return -1; }
  function xy(e){ var r=cv.getBoundingClientRect(); return {x:(e.clientX-r.left)*size/r.width,y:(e.clientY-r.top)*H/r.height}; }
  c.on(cv,'pointerdown',function(e){ if(locked) return; var q=xy(e), i=hitNode(q.x,q.y,0); if(i>=0&&q.x<size/2){ drag={i:i,x:q.x,y:q.y}; delete links[i]; c.tone(600,.05,'sine',.08); } });
  c.on(cv,'pointermove',function(e){ if(!drag) return; var q=xy(e); drag.x=q.x; drag.y=q.y; });
  function up(e){ if(!drag) return; var q=xy(e), j=q.x>size/2?hitNode(q.x,q.y,1):-1; if(j>=0){ for(var k in links) if(links[k]===j) delete links[k]; links[drag.i]=j; c.tone(760,.07,'triangle',.1); } drag=null; }
  c.on(cv,'pointerup',up); c.on(cv,'pointercancel',function(){ drag=null; });
  function check(){ if(locked) return; var cnt=0, linked=Object.keys(links).length; if(linked<n){ c.say('아직 안 이은 줄이 있어요','#c03a3a'); return; } checks++; var wrong=[]; for(var i=0;i<n;i++){ if(right[links[i]].id===left[i].id) cnt++; else wrong.push(i); } if(checks===1){ firstOK+=cnt; tot+=n; }
    if(cnt===n){ locked=true; c.ok(); c.say('🎉 모두 맞았어요!','#3a8a4a'); score+=checks===1?1:checks===2?.7:.5; R++; c.after(1100,function(){ if(R>=N) c.finish({rate:score/N,lines:['첫 확인 정답 '+firstOK+'/'+tot],best:{val:Math.round(score/N*100),higher:true}}); else newR(); }); }
    else { c.bad(); c.say('❌ '+(n-cnt)+'개가 틀렸어요! 다시 이어요 ('+cnt+'/'+n+')','#c03a3a'); wrong.forEach(function(i){ delete links[i]; }); if(checks>=3){ locked=true; R++; c.after(1200,function(){ if(R>=N) c.finish({rate:score/N,lines:['첫 확인 정답 '+firstOK+'/'+tot],best:{val:Math.round(score/N*100),higher:true}}); else newR(); }); } } }
  function text(t,x,y,w){ g.fillText(t,x,y,w); }
  c.tick(function(){ g.clearRect(0,0,size,H); g.textBaseline='middle'; g.textAlign='center'; for(var i=0;i<n;i++){ var a=pos(0,i), b=pos(1,i), hh=(H-30)/n-6; g.fillStyle='#fff'; g.strokeStyle='#c8a878'; g.lineWidth=2; [[a,left[i].t,'#ffe9a8'],[b,right[i].t,'#d8ecff']].forEach(function(q){ g.fillStyle=q[2]; g.beginPath(); g.roundRect?g.roundRect(q[0].x-68,q[0].y-hh/2,136,hh,10):g.rect(q[0].x-68,q[0].y-hh/2,136,hh); g.fill(); g.stroke(); g.fillStyle='#3a2f24'; g.font='800 '+Math.min(13,hh*.42)+'px sans-serif'; text(q[1],q[0].x,q[0].y,128); }); }
    g.lineWidth=5; g.lineCap='round'; for(var k in links){ var a2=pos(0,+k), b2=pos(1,links[k]); g.strokeStyle='#e0803a'; g.beginPath(); g.moveTo(a2.x+68,a2.y); g.lineTo(b2.x-68,b2.y); g.stroke(); } if(drag){ var a3=pos(0,drag.i); g.strokeStyle='#e0b020'; g.beginPath(); g.moveTo(a3.x+68,a3.y); g.lineTo(drag.x,drag.y); g.stroke(); } });
  newR(); c.st.get=function(){ return {left:left,right:right,links:links,n:n,set:function(i,j){ links[i]=j; },check:check}; }; },
 fmt:function(v){ return v+'점'; }});

/* ═════════ 📮 분류 컨베이어 (우체국·박물관) ═════════ */
IG.def({id:'sort',e:'📮',name:'분류 컨베이어',label:'분류 컨베이어',stages:3,
 rule:'벨트를 타고 내려오는 물건을 <b>규칙대로 ◀ / ▶</b> 눌러 분류해요.<br>맨 아래 물건부터! 점점 빨라져요.',
 sets:{post:{t:'우편 분류',L:['✉️ 편지·엽서','◀'],R:['📦 소포·상자','▶'],a:['✉️','💌','📮','📬'],b:['📦','🎁','🧳','🛍️'],bg:'#e8f0ff'},relic:{t:'유물 분류',L:['🏺 삼국 이전','◀'],R:['📜 고려·조선','▶'],a:['🏺','🗡️','👑','🪨'],b:['📜','⚱️','🏯','🎎'],bg:'#f6ecd8'}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.post, N=20, spawned=0, done=0, okc=0, bad=0, items=[], H=300, speed=[70,100,140], timeS=0, nextAt=0.4, locked=false, belt;
  c.box.style.cssText+=';width:min(94%,320px)'; belt=h('div','position:relative;height:'+H+'px;background:'+S.bg+';border-radius:14px;overflow:hidden;border:3px solid #6a6a76'); for(var i=0;i<7;i++) belt.appendChild(h('div','position:absolute;left:0;right:0;height:3px;background:rgba(0,0,0,.12);top:'+(i*50)+'px')); belt.appendChild(h('div','position:absolute;left:0;right:0;bottom:30px;height:3px;background:#e03a3a')); c.box.appendChild(belt);
  var row=h('div','display:flex;gap:8px;margin-top:8px'); var bl=c.btn('◀ '+S.L[0],'flex:1;height:54px;background:#4a8ad0;font-size:14px',function(){ cls(0); }), br=c.btn(S.R[0]+' ▶','flex:1;height:54px;background:#e0803a;font-size:14px',function(){ cls(1); }); row.appendChild(bl); row.appendChild(br); c.box.appendChild(row);
  function stg(){ return done<7?0:done<14?1:2; }
  function spawn(){ var side=c.int(2), e=c.pick(side?S.b:S.a); var el=h('div','position:absolute;left:50%;margin-left:-26px;width:52px;height:52px;font-size:38px;text-align:center;line-height:52px;background:#fff;border-radius:12px;box-shadow:0 2px 6px rgba(0,0,0,.25)',e); belt.appendChild(el); items.push({y:-54,side:side,el:el}); spawned++; }
  function cls(side){ if(locked||!items.length) return; var it=items[0]; items.shift(); var good=it.side===side; it.el.style.transition='transform .25s,opacity .25s'; it.el.style.transform='translateX('+(side?110:-110)+'px)'; it.el.style.opacity=0; var el=it.el; c.after(260,function(){ if(el.parentNode) el.parentNode.removeChild(el); }); done++; if(good){ okc++; c.tone(side?700:520,.07,'triangle',.12); c.say(''); } else { bad++; c.bad(); c.say('앗, 반대쪽이에요!','#c03a3a'); } c.setStage(stg(),3,'분류 '+done+'/'+N+' · 정확 '+okc); chk(); }
  function miss(it){ done++; bad++; c.bad(); c.say('놓쳤어요!','#c03a3a'); if(it.el.parentNode) it.el.parentNode.removeChild(it.el); c.setStage(stg(),3,'분류 '+done+'/'+N+' · 정확 '+okc); chk(); }
  function chk(){ if(done>=N&&!locked){ locked=true; c.finish({rate:clamp((okc-bad*.5)/N,0,1),lines:['정확히 분류 '+okc+'/'+N,'실수 '+bad],best:{val:okc,higher:true}}); } }
  c.tick(function(dt){ if(locked) return; timeS+=dt; var sp=speed[stg()]; if(spawned<N&&timeS>=nextAt){ spawn(); nextAt=timeS+(stg()===0?1.6:stg()===1?1.15:.85); } for(var i=items.length-1;i>=0;i--){ var it=items[i]; it.y+=sp*dt; it.el.style.top=it.y+'px'; if(it.y>H-24){ items.splice(i,1); miss(it); } } c.setInfo('분류 '+done+'/'+N+' · 정확 '+okc); });
  c.setStage(0,3,''); c.st.front=function(){ return items.length?items[0].side:-1; }; c.st.cls=cls; },
 fmt:function(v){ return v+'개'; }});

/* ═════════ 🍣 회전 접시 (스시·수족관) ═════════ */
IG.def({id:'belt',e:'🍣',name:'회전 접시 골라 집기',label:'회전 접시',stages:3,
 rule:'손님의 <b>주문</b>과 같은 접시가 지나갈 때 <b>톡 눌러</b> 집어요.<br>다른 접시를 집으면 감점! 벨트는 점점 빨라져요.',
 sets:{sushi:{t:'회전초밥',E:['🍣','🍤','🍙','🍱','🥚','🍥','🥢','🦐'],cust:['🧑','👩','👴','👧']},fish:{t:'먹이 주기',E:['🦐','🐛','🥬','🐟','🍞','🐚','🦀','🌽'],cust:['🐠','🐢','🦭','🐧']}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.sushi, N=9, served=0, strikes=0, order=null, dishes=[], speed=[85,120,165], timeS=0, W=300, lane, locked=false, nextAt=0, ordEl, custEl, tries=0;
  c.box.style.cssText+=';width:min(94%,330px)'; custEl=h('div','text-align:center;font-size:36px;height:44px'); ordEl=h('div','text-align:center;font-weight:900;font-size:16px;background:#fff;border-radius:12px;padding:6px;margin-bottom:8px'); lane=h('div','position:relative;height:96px;background:#e8d8c0;border-radius:14px;overflow:hidden;border:3px solid #8a6a48'); [custEl,ordEl,lane].forEach(function(e){ c.box.appendChild(e); });
  function stg(){ return served<3?0:served<6?1:2; }
  function mkOrder(){ order=c.pick(S.E.slice(0,3+stg()+(stg()>=1?1:0))); custEl.textContent=c.pick(S.cust)+' …'; ordEl.innerHTML='주문: <span style="font-size:30px">'+order+'</span> 하나 주세요!'; c.setStage(stg(),3,'손님 '+(served+1)+'/'+N+' · ❌'+strikes); }
  function spawn(){ var useOrder=c.rnd()<.4, e=useOrder?order:c.pick(S.E.slice(0,3+stg()+1)); var el=h('button','position:absolute;top:18px;left:'+W+'px;width:58px;height:58px;border-radius:50%;border:3px solid #fff;background:#fff8ee;font-size:34px;padding:0;cursor:pointer;touch-action:manipulation;box-shadow:0 2px 4px rgba(0,0,0,.25)',e); var d={x:W+10,e:e,el:el,dead:false}; c.on(el,'pointerdown',function(ev){ ev.preventDefault(); take(d); }); lane.appendChild(el); dishes.push(d); }
  function take(d){ if(locked||d.dead) return; d.dead=true; d.el.style.opacity=0; if(d.e===order){ served++; c.ok(); c.say('😋 맛있게 드세요!','#3a8a4a'); if(served>=N){ locked=true; c.finish({rate:clamp(served/N-strikes*.06,0,1),lines:['주문 완료 '+served+'/'+N,'잘못 집은 접시 '+strikes],best:{val:served*10-strikes,higher:true}}); } else mkOrder(); } else { strikes++; c.bad(); c.say('이건 주문한 게 아니에요!','#c03a3a'); c.setStage(stg(),3,'손님 '+(served+1)+'/'+N+' · ❌'+strikes); if(strikes>=5){ locked=true; c.finish({rate:clamp(served/N-.2,0,1),lines:['주문 완료 '+served+'/'+N,'너무 많이 틀렸어요'],best:{val:served*10-strikes,higher:true}}); } } }
  c.tick(function(dt){ if(locked) return; timeS+=dt; var sp=speed[stg()]; if(timeS>=nextAt){ spawn(); nextAt=timeS+(70/sp)*(1.2+c.rnd()*.8)+0.25; } for(var i=dishes.length-1;i>=0;i--){ var d=dishes[i]; d.x-=sp*dt; d.el.style.left=d.x+'px'; if(d.x<-70){ if(d.el.parentNode) d.el.parentNode.removeChild(d.el); dishes.splice(i,1); } } c.setInfo('손님 '+(served+1)+'/'+N+' · ❌'+strikes); });
  mkOrder(); c.st.order=function(){ return order; }; c.st.dishes=function(){ return dishes; }; c.st.take=take; },
 fmt:function(v){ return Math.floor(v/10)+'명'; }});

/* ═════════ 🔥 상성 대결 (오락실·동물원·PC방) ═════════ */
IG.def({id:'rps',e:'🔥',name:'상성 대결',label:'상성 대결',stages:3,
 rule:'🔥불 > 🌿풀 > 💧물 > 🔥불. 상대를 이기는 속성을 골라요!<br>상대에게는 <b>버릇</b>이 있어요. 기록을 읽어 보세요.',
 start:function(c){ var E=['🔥','🌿','💧'], N=3, per=5, R=0, rd=0, pts=0, hist=[], opp=null, last=null, locked=false, pl=[], tell, stageW=[0,0,0];
  c.box.style.cssText+=';width:min(94%,330px);background:#fbeedd;border-radius:16px;padding:12px;box-sizing:border-box';
  var ob=h('div','text-align:center;font-size:56px;height:76px;line-height:76px;background:#fff;border-radius:14px'); var tl=h('div','text-align:center;font-size:12px;font-weight:800;color:#8a6a48;height:20px;margin:4px 0'); var hs=h('div','text-align:center;font-size:20px;min-height:30px;letter-spacing:1px;margin-bottom:6px'); [ob,tl,hs].forEach(function(e){ c.box.appendChild(e); });
  var row=h('div','display:flex;gap:8px'); E.forEach(function(e,i){ row.appendChild(c.btn(e,'flex:1;height:64px;font-size:32px;background:#fff;color:#000;box-shadow:inset 0 -4px 0 rgba(0,0,0,.14)',function(){ play(i); })); }); c.box.appendChild(row);
  function wins(a,b){ return (a+1)%3===b; }   /* 🔥(0)>🌿(1)>💧(2)>🔥(0) */
  function nextOpp(){ if(R===0){ opp=c.int(3); tell=c.rnd()<.75?opp:c.int(3); tl.textContent='👀 상대의 눈빛이 '+E[tell]+' 쪽으로 흔들려요…'; }
    else if(R===1){ opp=last==null?c.int(3):(last+2)%3; tell=null; tl.textContent='상대는 내 직전 수를 이길 속성을 내요 (기록을 봐요)'; }
    else { var lr=pl[pl.length-1]; tell=null; tl.textContent='상대는 이기면 그대로, 지면 다음 속성으로 바꿔요'; if(!lr) opp=c.int(3); else if(lr.r<0) opp=lr.o; else if(lr.r>0) opp=(lr.o+1)%3; else opp=c.int(3); } }
  function play(i){ if(locked) return; locked=true; var o=opp, res=wins(i,o)?1:(i===o?0:-1); pl.push({m:i,o:o,r:res}); pts+=res>0?1:res===0?.5:0; stageW[R]+=res>0?1:0; ob.textContent=E[o]; hist.push((res>0?'✅':res===0?'➖':'❌')+E[i]+E[o]); hs.textContent=hist.slice(-5).join('  '); if(res>0) c.ok(); else if(res<0) c.bad(); else c.tone(440,.1,'sine',.1); c.say(res>0?'이겼어요!':res===0?'비겼어요':'졌어요…',res>0?'#3a8a4a':'#c03a3a'); last=i; rd++;
    c.after(1000,function(){ ob.textContent='❓'; if(rd>=per){ R++; rd=0; hist=[]; pl=[]; last=null; if(R>=N){ c.finish({rate:pts/(N*per),lines:['승리 '+stageW.reduce(function(a,b){ return a+b; },0)+'번 · 점수 '+pts+'/'+(N*per)],best:{val:Math.round(pts*2),higher:true}}); return; } } c.setStage(R,N,'라운드 '+(rd+1)+'/'+per+' · 점수 '+pts); nextOpp(); locked=false; hs.textContent=hist.slice(-5).join('  '); }); }
  ob.textContent='❓'; c.setStage(0,N,'라운드 1/'+per); nextOpp(); c.st.opp=function(){ return opp; }; c.st.play=play; c.st.wins=wins; },
 fmt:function(v){ return (v/2)+'점'; }});

/* ═════════ 🚨 반응속도 (소방서·자전거 수리) ═════════ */
IG.def({id:'react',e:'🚨',name:'반응속도 출동',label:'반응속도',stages:3,
 rule:'신호가 <b>초록</b>으로 바뀌는 순간 눌러요. 너무 일찍 누르면 실격!<br>2단계는 속임수 신호, 3단계는 <b>화살표 방향</b>까지 맞춰야 해요.',
 sets:{fire:{t:'출동 벨',sig:'🚨',idle:'🚒 출동 대기…'},bike:{t:'신호등 출발',sig:'🚦',idle:'🚲 신호 대기…'}},
 start:function(c){ var S=this.sets[c.o.set]||this.sets.fire, T=9, tr=0, sc=0, locked=true, sigAt=0, armed=false, dir=0, kind='go', times=[], pad, big, rt=null, timer=null, rowD;
  c.box.style.cssText+=';width:min(94%,330px)'; pad=h('button','display:block;width:100%;height:190px;border:0;border-radius:18px;background:#8a8a96;color:#fff;font:900 22px inherit;font-family:inherit;touch-action:manipulation;cursor:pointer','준비…'); big=h('div','text-align:center;font-size:44px;margin-top:6px;height:52px'); c.box.appendChild(pad); c.box.appendChild(big);
  rowD=h('div','display:none;gap:8px;margin-top:6px'); var bL=c.btn('◀ 왼쪽','flex:1;height:54px;background:#4a8ad0',function(){ pick(-1); }), bR=c.btn('오른쪽 ▶','flex:1;height:54px;background:#e0803a',function(){ pick(1); }); rowD.appendChild(bL); rowD.appendChild(bR); c.box.appendChild(rowD);
  function stg(){ return tr<3?0:tr<6?1:2; }
  function start1(){ locked=false; armed=false; kind='go'; pad.style.background='#c0504a'; pad.textContent=S.idle; big.textContent='⏳'; rowD.style.display=stg()===2?'flex':'none'; c.setStage(stg(),3,'시도 '+(tr+1)+'/'+T); c.say(stg()===0?'초록이 되면 누르세요':stg()===1?'주황 속임수는 누르면 안 돼요':'초록이 되면 화살표 방향 버튼!'); var d=1200+c.int(2600);
    if(stg()===1&&c.rnd()<.6){ c.after(d*.5,function(){ if(locked) return; kind='fake'; pad.style.background='#e0a020'; pad.textContent='🟠 속임수!'; c.tone(300,.15,'square',.08); c.after(700,function(){ if(locked) return; kind='go'; pad.style.background='#c0504a'; pad.textContent=S.idle; }); }); d+=1000; }
    rt=c.after(d,function(){ if(locked) return; armed=true; kind='go'; sigAt=performance.now(); dir=c.rnd()<.5?-1:1; pad.style.background='#3aa65a'; pad.textContent=stg()===2?(dir<0?'⬅️ 왼쪽!':'➡️ 오른쪽!'):S.sig+' 지금!'; big.textContent=S.sig; c.tone(880,.18,'square',.12); c.after(1600,function(){ if(armed&&!locked) result(null,'너무 느려요'); }); }); }
  function result(ms,why){ if(locked) return; locked=true; armed=false; var s; if(ms==null){ s=0; c.bad(); c.say('❌ '+why,'#c03a3a'); pad.style.background='#8a8a96'; big.textContent='💥'; } else { s=ms<300?1:ms<420?.8:ms<600?.5:.2; times.push(ms); c.ok(); c.say('⚡ '+Math.round(ms)+'ms','#3a8a4a'); pad.style.background='#3a8a6a'; big.textContent=s>=.8?'🏅':'👍'; } sc+=s; tr++; c.setInfo('평균 '+(times.length?Math.round(times.reduce(function(a,b){ return a+b; },0)/times.length):'-')+'ms');
    c.after(1200,function(){ if(tr>=T){ var avg=times.length?Math.round(times.reduce(function(a,b){ return a+b; },0)/times.length):0; c.finish({rate:sc/T,lines:['평균 반응 '+(avg?avg+'ms':'-'),'성공 '+times.length+'/'+T],best:{val:avg?-avg:-9999,higher:true}}); } else start1(); }); }
  function tap(){ if(locked) return; if(!armed){ if(kind==='fake'){ result(null,'속임수에 속았어요!'); } else { c.cancel(rt); result(null,'너무 일찍 눌렀어요!'); } return; } if(stg()===2) return; result(performance.now()-sigAt); }
  function pick(d){ if(locked||!armed){ if(!locked&&!armed) result(null,'너무 일찍 눌렀어요!'); return; } if(d===dir) result(performance.now()-sigAt); else result(null,'방향이 반대예요!'); }
  c.on(pad,'pointerdown',function(e){ e.preventDefault(); tap(); }); c.after(500,start1); c.st.arm=function(){ return {armed:armed,dir:dir,tr:tr}; }; c.st.tap=tap; c.st.pick=pick; },
 fmt:function(v){ return (-v)+'ms'; }});
})();
