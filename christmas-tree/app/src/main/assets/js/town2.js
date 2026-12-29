/* town2.js — 마을 공용 기반: 저장·도장·수첩 패널·모달·시간 도우미
 *  T2.save / T2.stamp / T2.modal / T2.hour / T2.season / T2.spot / T2.notebook
 */
(function(){
'use strict';
var T2=window.T2=window.T2||{};
var KEY='town2_v1', DATA=null;
/* 저장 안전장치: 본 저장(town2_v1) + 백업(town2_v1_bak) 이중 저장. 본 저장이 깨져도 백업에서 복구(옷·신발·펫·집 꾸밈이 업데이트/오류에도 유지). */
function readKey(k){ try{ var o=JSON.parse(localStorage.getItem(k)||'null'); return (o&&typeof o==='object')?o:null; }catch(e){ return null; } }
try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist(); }catch(e){}
function load(){ if(DATA) return DATA; DATA=readKey(KEY)||readKey(KEY+'_bak'); if(!DATA||typeof DATA!=='object') DATA={}; DATA.stamps=DATA.stamps||{}; DATA.fish=DATA.fish||{}; DATA.photos=DATA.photos||[]; DATA.best=DATA.best||{}; DATA.titles=DATA.titles||{}; return DATA; }
T2.data=load; /* 저장 공간이 꽉 차면 못 쓰는 사본(_bad)·백업을 비워 본 저장부터 지킨다. 그래도 안 되면 한 번 알린다 */
var fullT=0; T2.persist=function(){ var j, i, D=['town2_v1_bad','act_v1_bad','ig_v1_bad','capsule_v1_bad','paint1_bad',KEY+'_bak']; try{ j=JSON.stringify(DATA); }catch(e){ return false; }
  for(i=-1;i<D.length;i++){ if(i>=0) try{ localStorage.removeItem(D[i]); }catch(e){} try{ localStorage.setItem(KEY,j); T2.full=false; break; }catch(e){ T2.full=true; } }
  if(T2.full){ var n=performance.now(); if(!fullT||n-fullT>600000){ fullT=n; T2.toast('💾 휴대폰 저장 공간이 꽉 차서 기록을 저장하지 못했어요'); } return false; }
  try{ localStorage.setItem(KEY+'_bak',j); }catch(e){} return true; };
try{ document.addEventListener('visibilitychange',function(){ if(document.hidden&&DATA) T2.persist(); }); addEventListener('pagehide',function(){ if(DATA) T2.persist(); }); }catch(e){}
T2.toast=T2.toast||function(t){ try{ if(window.showToast) showToast(t); }catch(e){} };
var toast=function(t){ T2.toast(t); };
T2.hour=function(){ if(T2.fakeHour!=null) return T2.fakeHour; var d=new Date(); return d.getHours()+d.getMinutes()/60+d.getSeconds()/3600; };
T2.date=function(){ return new Date(); };
T2.season=function(){ if(T2.fakeSeason) return T2.fakeSeason; var m=new Date().getMonth()+1; return m>=3&&m<=5?'spring':m>=6&&m<=8?'summer':m>=9&&m<=11?'autumn':'winter'; };
T2.SEASON_KO={spring:'봄 🌸',summer:'여름 🌊',autumn:'가을 🍁',winter:'겨울 ❄️'};
T2.night=function(){ try{ return nightAmt(); }catch(e){ return 0; } };
T2.hub=function(){ try{ return MODE==='hub'; }catch(e){ return true; } };
T2.player=function(){ try{ return P; }catch(e){ return {px:0,pz:0}; } };
T2.spot=function(o){ o.r=o.r||2.4; (window.RIDE&&RIDE.stops?RIDE.stops:T2.stops).push(o); return o; };
/* 마을 배치(길·가게·충돌 지도)가 다 끝난 뒤에 할 일. 저장된 집·가구처럼 사람마다 다른 것은 여기서 놓아야 배치가 달라지지 않는다. 이미 끝났으면 바로 한다 */
var LATE=[]; T2.late=function(f){ if(LATE) LATE.push(f); else f(); }; T2.lateRun=function(){ var l=LATE||[]; LATE=null; l.forEach(function(f){ try{ f(); }catch(e){ console.warn('[late]',e); } }); }; setTimeout(function(){ T2.lateRun(); },240000);   /* 배치가 도중에 멈춰도 저장된 것은 보이게 */
/* 0 빈 땅 · 1 찻길 · 2 인도 */ T2.pave=function(x,z){ var L=window.LINEFILL&&LINEFILL.grid; if(!L||!L.A) return 0; return L.A[Math.round((z-L.Z0)*2)*L.W+Math.round((x-L.X0)*2)]||0; };
/* 문 앞인가(가게·집·주민 집) */ T2.nearDoor=function(x,z,r){ var i, d, L=window.BLD_REG||[]; for(i=0;i<L.length;i++){ d=L[i].door; if(d&&Math.abs(d.x-x)<r&&Math.abs(d.z-z)<r&&Math.hypot(d.x-x,d.z-z)<r) return true; } L=COL.doors?COL.doors():[]; for(i=0;i<L.length;i++) if(Math.hypot(L[i].x-x,L[i].z-z)<r) return true; return false; };
T2.reserve=function(x,z,r){ (window.WORLD_RESERVE=window.WORLD_RESERVE||[]).push([x,z,r]); };
T2.fmt=function(sec){ sec=Math.max(0,Math.ceil(sec)); var m=Math.floor(sec/60), s=sec%60; return (m?m+'분 ':'')+s+'초'; };
// 결정적 난수(날짜·시각 기반 날씨 등)
T2.hash=function(n){ n=n|0; n=Math.imul(n^(n>>>16),0x85ebca6b); n=Math.imul(n^(n>>>13),0xc2b2ae35); n^=n>>>16; n=Math.imul(n^(n>>>15),0x2c1b3c6d); n^=n>>>12; return (n>>>0)/4294967296; };

/* ─────────── CSS ─────────── */
var css=document.createElement('style'); css.textContent=
'.t2m{position:fixed;inset:0;z-index:120;background:rgba(15,20,35,.55);display:flex;align-items:center;justify-content:center;font-family:"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif;-webkit-user-select:none;user-select:none}'+
'.t2c{background:#fffaf0;color:#3a2f24;border-radius:22px;box-shadow:0 10px 40px rgba(0,0,0,.4);width:min(94vw,520px);max-height:92vh;display:flex;flex-direction:column;overflow:hidden}'+
'.t2c.wide{width:min(96vw,680px)}'+
'.t2h{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:linear-gradient(135deg,#ffd27a,#ffb36b);font-weight:900;font-size:17px}'+
'.t2x{border:0;background:rgba(255,255,255,.7);border-radius:50%;width:30px;height:30px;font-size:16px;font-weight:900;cursor:pointer}'+
'.t2b{padding:14px 16px;overflow:auto}'+
'.t2btn{border:0;border-radius:14px;padding:10px 16px;font:800 15px inherit;font-family:inherit;background:#ff8a4c;color:#fff;cursor:pointer;margin:3px}'+
'.t2btn.g{background:#5aa66a}.t2btn.b{background:#4a8ad0}.t2btn.k{background:#8a8a96}'+
'.t2grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}'+
'.t2card{background:#fff;border:2px solid #f0e2c8;border-radius:14px;padding:8px 4px;text-align:center;font-size:12px;line-height:1.3}'+
'.t2card.off{filter:grayscale(1);opacity:.45}.t2card b{display:block;font-size:26px;margin-bottom:2px}'+
'.t2tabs{display:flex;gap:4px;padding:8px 10px 0;background:#fff3dc;flex-wrap:wrap}'+
'.t2tab{border:0;border-radius:12px 12px 0 0;padding:8px 12px;font:800 13px inherit;font-family:inherit;background:#f3dfb8;color:#6a5a44;cursor:pointer}.t2tab.on{background:#fffaf0;color:#d9602a}'+
'body.hedit #bedBtn,body.hedit #pnBtn,body.hedit #faBtn,body.hedit #t2fab,body.hedit #acFab,body.hedit #acChip,body.hedit #btnEmote,body.hedit #btnAct,body.hedit #btnTalk{display:none!important}'+'#t2fab{position:fixed;left:12px;top:184px;z-index:55;width:46px;height:46px;border-radius:50%;border:0;background:#fffdf7;box-shadow:0 3px 10px rgba(0,0,0,.28);font-size:23px;cursor:pointer;display:none}'+
'#t2chip{position:fixed;right:12px;top:80px;z-index:55;background:rgba(255,253,247,.92);color:#45372a;border-radius:14px;padding:4px 10px;font:800 12px "Noto Sans KR",system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.2);display:none;pointer-events:none;text-align:right;line-height:1.35}'+
'.t2conf{position:fixed;z-index:130;pointer-events:none;font-size:24px;animation:t2f 1.6s ease-out forwards}'+
'@keyframes t2f{0%{transform:translate(0,0) scale(.6);opacity:1}100%{transform:translate(var(--dx),var(--dy)) rotate(var(--r)) scale(1.1);opacity:0}}'+
'.t2b input:not([type=range]):not([type=checkbox]):not([type=color]),.t2b textarea,.t2b select{background:#fff;color:#3a2a1a;color-scheme:light}.t2b input::placeholder,.t2b textarea::placeholder{color:#a89a84}'+
'.t2bar{height:10px;background:#eadcc2;border-radius:6px;overflow:hidden}.t2bar>i{display:block;height:100%;background:#ff8a4c}';
document.head.appendChild(css);

/* ─────────── 모달 ─────────── */
var openModals=[];
T2.modal=function(title,build,opt){ opt=opt||{}; var t0=Date.now(), last=openModals[openModals.length-1]; if(last&&last.title===title&&t0-last.t0<450) last.close();   /* 단추를 빠르게 두 번 누르면 같은 창이 두 겹 열렸다 */
  var m=document.createElement('div'); m.className='t2m'; var c=document.createElement('div'); c.className='t2c'+(opt.wide?' wide':'');
  var h=document.createElement('div'); h.className='t2h'; var ht=document.createElement('span'); ht.textContent=title; var x=document.createElement('button'); x.className='t2x'; x.textContent='✕'; h.appendChild(ht); h.appendChild(x);
  var b=document.createElement('div'); b.className='t2b'; c.appendChild(h); c.appendChild(b); m.appendChild(c); document.body.appendChild(m);
  ['pointerdown','touchstart','mousedown','click'].forEach(function(ev){ m.addEventListener(ev,function(e){ e.stopPropagation(); },false); });
  var api={el:b,head:ht,card:c,title:title,t0:t0,closed:false,close:function(){ if(api.closed) return; api.closed=true; try{ if(opt.onClose) opt.onClose(); }catch(e){} m.remove(); var i=openModals.indexOf(api); if(i>=0) openModals.splice(i,1); try{ if(window.joy){ joy.active=false; joy.dx=joy.dy=0; } }catch(e){} }};
  x.onclick=api.close; m.addEventListener('click',function(e){ if(e.target===m&&!opt.sticky&&Date.now()-t0>350) api.close(); /* 두 번째 누름이 방금 열린 창의 바깥을 눌러 바로 닫히지 않게 */ });
  openModals.push(api); build(b,api); return api; };
/* 되물어 보기: 브라우저 기본 confirm 창은 앱에서 웹 주소가 제목으로 뜨고 음악·화면이 멈춘다 */
/* 키보드가 올라와 화면이 줄면, 쓰고 있던 칸을 보이는 곳으로 데려온다 */ (function(){ var h0=innerHeight, t=null; function show(){ var e=document.activeElement; if(!e||!/^(INPUT|TEXTAREA)$/.test(e.tagName)||/^(range|checkbox|color|button)$/.test(e.type)) return; var r=e.getBoundingClientRect(); if(r.top<4||Math.min(r.bottom,r.top+60)>innerHeight-4) e.scrollIntoView({block:'center'}); } window.addEventListener('resize',function(){ var h=innerHeight; if(h<h0){ clearTimeout(t); show(); t=setTimeout(show,220); } h0=h; }); })();
T2.ask=function(msg,yes){ if(window.JOSA) msg=JOSA(msg); return T2.modal('🤔 확인',function(el,api){ var p=document.createElement('div'); p.style.cssText='font-weight:800;font-size:15px;line-height:1.5;margin:4px 2px 12px;word-break:keep-all'; p.textContent=msg; el.appendChild(p); var r=document.createElement('div'); r.style.cssText='display:flex;gap:8px;justify-content:flex-end'; r.appendChild(T2.btn('아니요','k',api.close)); r.appendChild(T2.btn('네','g',function(){ api.close(); yes(); })); el.appendChild(r); }); };
T2.anyModal=function(){ return openModals.length>0; };
/* 놀이 시계: 앱이 뒤에 있는 동안(전화·홈 단추)은 멈춘다. 제한 시간이 있는 놀이는 Date.now() 대신 이것을 쓴다 */
var hidAt=0, hidSum=0; document.addEventListener('visibilitychange',function(){ var n=Date.now(); if(document.hidden){ if(!hidAt) hidAt=n; } else if(hidAt){ hidSum+=Math.max(0,n-hidAt); hidAt=0; } }); T2.now=function(){ return (hidAt||Date.now())-hidSum; };
/* 두 번 톡톡 누를 때 생기는 사고를 막는다: ① 이미 화면에서 사라진 단추의 두 번째 누름은 버리고 ② 목록이 당겨져 손가락 아래에 '다른 줄'이 들어온 경우 0.35초 안의 누름은 받지 않는다(같은 줄을 연달아 누르는 것은 그대로 된다) */
var lastTap=null; function tapKey(b){ var p=b.parentElement, t=b.textContent; if(p&&p.textContent===t) p=p.parentElement; return (p?p.textContent:t).replace(/[\d,.\s]+/g,'').slice(0,60)+'|'+t.replace(/[\d,.\s]+/g,''); }
T2.btn=function(txt,cls,fn){ var b=document.createElement('button'); b.className='t2btn '+(cls||''); b.textContent=txt; b.onclick=function(e){ if(!b.isConnected||!fn) return; if(e&&e.isTrusted){ var n=performance.now(), k=tapKey(b), l=lastTap; if(l&&l.b!==b&&n-l.t<350&&Math.hypot(e.clientX-l.x,e.clientY-l.y)<30&&k!==l.k) return; lastTap={b:b,t:n,x:e.clientX,y:e.clientY,k:k}; } return fn.call(b,e); }; return b; };
T2.confetti=function(n){ var em=['🎉','✨','🎊','⭐','🌸','🎈']; n=n||22; for(var i=0;i<n;i++){ var e=document.createElement('div'); e.className='t2conf'; e.textContent=em[i%em.length]; e.style.left=(30+Math.random()*40)+'vw'; e.style.top=(30+Math.random()*20)+'vh'; e.style.setProperty('--dx',((Math.random()-.5)*60)+'vw'); e.style.setProperty('--dy',((Math.random()-.4)*55)+'vh'); e.style.setProperty('--r',((Math.random()-.5)*720)+'deg'); document.body.appendChild(e); setTimeout(function(el){ el.remove(); }.bind(null,e),1700); } };

/* ─────────── 도장 ─────────── */
var STAMPS=T2.STAMPS=[
 ['cruise','🛳️','낭만 크루즈','여수 낭만 크루즈 타기'],['train','🚂','동백열차','오동도 동백열차 타기'],['luge','🛷','산악 루지','루지 타고 내려오기'],['swan','🦢','백조 오리배','동탄호수 오리배 타기'],
 ['plane','✈️','하늘 관광','경비행기로 마을 하늘 한 바퀴'],['bus','🚌','마을버스','마을버스 타기'],['bike','🚲','호수 자전거','호숫가 자전거 한 바퀴'],['zip','🧗','짚라인','산 정상 짚라인'],
 ['bigoCruise','🌃','빅오 크루즈','밤 빅오 유람선 타기'],['bigoShow','🎆','빅오쇼 관람','빅오쇼를 끝까지 보기'],['lunaShow','🌙','루나쇼 관람','동탄 루나쇼 보기'],['dolphin','🐬','돌고래 만남','크루즈에서 돌고래 보기'],
 ['sunrise','🌅','일출 사진','일출 시각에 포토스팟 촬영'],['sunset','🌇','일몰 사진','일몰 시각에 포토스팟 촬영'],['fish','🎣','첫 낚시','물고기 한 마리 낚기'],['fish5','🐟','낚시 도감 5종','서로 다른 물고기 5종 수집'],
 ['cook','🍳','포차 요리사','포차 요리 미니게임 완료'],['toss','🎯','콩주머니 명사수','던지기 게임 완료'],['rhythm','🎵','버스킹 가수','리듬 게임 완료'],['camp','⛺','캠핑','캠프파이어에서 쉬기'],
 ['bbq','🍖','바비큐','바비큐 굽기 성공'],['festival','🎪','계절 축제','계절 축제 구경'],['weather','🌈','무지개','무지개 아래에서 사진'],['odongdo','🌺','오동도','오동도 방문'],['summit','⛰️','산 정상','운해정 정상 방문']];
var TITLES=[[3,'🌱 마을 새내기'],[8,'🧭 마을 탐험가'],[14,'🏅 마을 달인'],[20,'👑 마을 이장님'],[STAMPS.length,'🌟 전설의 여행자']];
/* 한 주의 번호: 이 전화기 시각으로 일요일 0시에 바뀐다(세계 표준시로 세면 한국에서는 일요일 아침 9시에 바뀌어, 새벽에 산 무가 9시에 썩었다) */
T2.week=function(t){ var d=t?new Date(t):new Date(); return Math.floor(((d.getTime()-d.getTimezoneOffset()*60000)/86400000+4)/7); };
T2.stamp=function(id){ var D=load(); if(D.stamps[id]) return false; var s=null; for(var i=0;i<STAMPS.length;i++) if(STAMPS[i][0]===id) s=STAMPS[i]; if(!s) return false; D.stamps[id]=Date.now(); var n=Object.keys(D.stamps).length;
  toast('🎫 도장 획득! '+s[1]+' '+s[2]+'  ('+n+'/'+STAMPS.length+')'); T2.persist(); TITLES.forEach(function(t){ if(n>=t[0]&&!D.titles[t[0]]){ D.titles[t[0]]=1; T2.persist(); setTimeout(function(){ toast('🏆 칭호 획득! '+t[1]); T2.confetti(30); },1800); } }); return true; };
T2.stampCount=function(){ return Object.keys(load().stamps).length; };
T2.title=function(){ var n=T2.stampCount(), t='🥚 방문객'; TITLES.forEach(function(x){ if(n>=x[0]) t=x[1]; }); return t; };

/* ─────────── 수첩(도장·도감·앨범·기록) ─────────── */
T2.tabs={};   // id → {label, render(el)}
T2.tabs.stamp={label:'🎫 도장',render:function(el){ var D=load(), n=T2.stampCount(); var h=document.createElement('div'); h.innerHTML='<div style="font-weight:900;margin-bottom:6px">'+T2.title()+' · 도장 '+n+' / '+STAMPS.length+'</div><div class="t2bar"><i style="width:'+Math.round(n/STAMPS.length*100)+'%"></i></div><div style="height:10px"></div>'; el.appendChild(h);
  var g=document.createElement('div'); g.className='t2grid'; STAMPS.forEach(function(s){ var c=document.createElement('div'); c.className='t2card'+(D.stamps[s[0]]?'':' off'); c.innerHTML='<b>'+s[1]+'</b><span style="font-weight:800">'+s[2]+'</span><br><span style="color:#8a7a64;font-size:11px">'+(D.stamps[s[0]]?'✔ 획득':s[3])+'</span>'; g.appendChild(c); }); el.appendChild(g); }};
T2.tabs.album={label:'📷 앨범',render:function(el){ var D=load(); if(!D.photos.length){ el.innerHTML='<div style="text-align:center;padding:30px;color:#8a7a64">아직 사진이 없어요.<br>일출·일몰 포토스팟이나 무지개 아래에서 📸 촬영해 보세요!</div>'; return; }
  var g=document.createElement('div'); g.className='t2grid'; g.style.gridTemplateColumns='repeat(auto-fill,minmax(150px,1fr))'; D.photos.slice().reverse().forEach(function(p){ var c=document.createElement('div'); c.className='t2card'; c.innerHTML='<img src="'+p.img+'" style="width:100%;border-radius:8px;display:block"><span>'+p.t+'</span>'; c.style.cursor='pointer'; c.onclick=function(){ T2.savePic(p.img,'town_'+p.id); }; g.appendChild(c); }); el.appendChild(g); var tip=document.createElement('div'); tip.style.cssText='font-size:11px;color:#8a7a64;margin-top:8px'; tip.textContent='사진을 누르면 저장돼요.'; el.appendChild(tip); }};
T2.tabs.record={label:'🏁 기록',render:function(el){ var D=load(), b=D.best, rows=[['🍳 포차 요리 최고점',b.cook],['🎯 콩주머니 최고점',b.toss],['🎵 리듬게임 최고점',b.rhythm],['🍖 바비큐 최고점',b.bbq],['🎣 낚은 물고기 수',Object.keys(D.fish).reduce(function(a,k){ return a+(D.fish[k].n||0); },0)],['🛷 루지 횟수',D.rides&&D.rides.luge||0],['✈️ 비행 횟수',D.rides&&D.rides.plane||0]]; el.innerHTML=rows.map(function(r){ return '<div style="display:flex;justify-content:space-between;padding:8px 4px;border-bottom:1px dashed #e8d6b0"><span>'+r[0]+'</span><b>'+(r[1]||0)+'</b></div>'; }).join(''); }};
T2.notebook=function(tab){ T2.modal('📒 마을 수첩',function(el,api){ var bar=document.createElement('div'); bar.className='t2tabs'; api.card.insertBefore(bar,el); var keys=Object.keys(T2.tabs); function show(k){ el.innerHTML=''; [].forEach.call(bar.children,function(b){ b.classList.toggle('on',b.dataset.k===k); }); T2.tabs[k].render(el,api); }
  keys.forEach(function(k){ var b=document.createElement('button'); b.className='t2tab'; b.dataset.k=k; b.textContent=T2.tabs[k].label; b.onclick=function(){ show(k); }; bar.appendChild(b); }); show(tab&&T2.tabs[tab]?tab:keys[0]); },{wide:true}); };
T2.countRide=function(id){ var D=load(); D.rides=D.rides||{}; D.rides[id]=(D.rides[id]||0)+1; T2.persist(); };

/* ─────────── 수첩 버튼 + 날씨 칩 ─────────── */
function mkUI(){ if(!document.body){ return setTimeout(mkUI,200); } var f=document.createElement('button'); f.id='t2fab'; f.textContent='📒'; f.title='마을 수첩'; f.onclick=function(e){ e.stopPropagation(); T2.notebook(); }; ['pointerdown','touchstart','mousedown'].forEach(function(ev){ f.addEventListener(ev,function(e){ e.stopPropagation(); }); }); document.body.appendChild(f);
  var chip=document.createElement('div'); chip.id='t2chip'; document.body.appendChild(chip); T2.chip=chip;
  setInterval(function(){ var ok=T2.hub()&&!(document.getElementById('gate')&&getComputedStyle(document.getElementById('gate')).display!=='none'); f.style.display=ok?'block':'none'; chip.style.display=ok&&chip.textContent?'block':'none'; },400); }
mkUI();

/* ─────────── 방문 도장(근접 자동) ─────────── */
var visits=[['odongdo',36,322,14],['summit',-34,214,8]];
setInterval(function(){ if(!T2.hub()) return; var p=T2.player(); visits.forEach(function(v){ if(Math.hypot(p.px-v[1],p.pz-v[2])<v[3]) T2.stamp(v[0]); }); },1500);
})();
