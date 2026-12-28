/* seoul_rooms.js — 🏢 서울 건물 내부 (14개 방)
 *  롯데월드타워(로비→117층 전망대) · 경복궁 근정전(+수문장청) · N서울타워(홀→전망대) · DDP(전시관+미디어관)
 *  북촌 한옥(+온돌방) · 명동교자 · 홍대 라이브클럽 · 한강 편의점 · 지하철역(승강장→목적지 이동)
 *  방 안 활동은 "스테이션"(바닥의 노란 원)에 서면 나타나는 버튼으로 실행 — 모두 cities_lib 의 실제 미니게임.
 */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.T2.cg||!window.XKIT||!window.ROOM_BUILDERS) return;
var T2=window.T2, T=T2.T, PI=Math.PI, XK=window.XKIT, CG=T2.cg, AX=T2.ac.api, Z=T2.cz, CZ=Z.CZ, COL=T2.COL, toast=T2.toast, h=AX.h, gain=AX.gain, st=AX.st, save=AX.save, comma=AX.comma;
var R=window.ROOM_BUILDERS, META=window.ROOM_META=window.ROOM_META||{}, PORT=window.ROOM_PORTALS=window.ROOM_PORTALS||{}, STORY=window.STORIES=window.STORIES||{};
var Z0=592, FONT='"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
T2.STAMPS.push(['sky117','🛗','서울스카이','117층 전망대 올라가기'],['glass','🪟','유리바닥','유리바닥 걸어보기'],['aqua','🐠','아쿠아리움','롯데 아쿠아리움'],['throne','👑','어좌 체험','근정전 어좌에 앉기'],['guardx','🎺','수문장 체험','수문장청 체험'],['letter','📮','느린 우체통','편지 보내기'],['hanbok','👘','한복 체험','한복 빌려 입기'],['tea','🍵','다도 체험','한옥 다도'],['ddp_in','🎨','DDP 전시관','DDP 전시 관람'],['live','🎹','라이브 공연','홍대 라이브클럽'],['metro','🚇','지하철 여행','지하철로 이동'],['dumpling','🥟','만두 빚기','명동교자 만두']);
/* 한복·수문장 옷 */
function ring(g,c,x,y,z,r,t,rx){ var o=new T.Mesh(new T.TorusGeometry(r,t,6,18),T2.M(c)); o.position.set(x,y,z); if(rx) o.rotation.x=rx; g.add(o); return o; }
Z.addCloth('gat',{n:'갓',e:'🎩',s:'head',p:0,ev:1,f:function(g){ T2.cy(g,T2.M(0x1c1c20),0,0.95,0,0.34,0.02); T2.cy(g,T2.M(0x2a2a30),0,1.04,0,0.13,0.15); T2.cy(g,T2.M(0x8a2a2a),0,0.99,0,0.135,0.02); }});
Z.addCloth('goreum',{n:'한복 고름',e:'🎀',s:'neck',p:0,ev:1,f:function(g){ T2.bx(g,T2.M(0xe8506a),0.04,0.52,-0.1,0.05,0.26,0.03); T2.bx(g,T2.M(0x4a8ad8),-0.04,0.5,-0.1,0.05,0.3,0.03); T2.sp(g,T2.M(0xe8506a),0,0.63,-0.1,0.03); }});
Z.addCloth('sumun',{n:'수문장 전립',e:'🪖',s:'head',p:0,ev:1,f:function(g){ T2.cy(g,T2.M(0xb8362e),0,0.96,0,0.26,0.03); T2.cn(g,T2.M(0xb8362e),0,1.08,0,0.17,0.2); var f=T2.cy(g,T2.M(0xf0f0f0),0.08,1.28,0,0.012,0.3); f.rotation.z=-0.3; T2.sp(g,T2.M(0xf0c030),0,1.17,0,0.025); }});
function grant(id){ var w=CZ().ward; if(w[id]) return false; w[id]=1; save(); return true; }
/* ── 스테이션(방 안 활동 버튼) ── */
var ST={}, cur=null, btn=document.createElement('button'); btn.id='srBtn';
btn.style.cssText='position:fixed;left:50%;bottom:118px;transform:translateX(-50%);z-index:60;display:none;padding:11px 20px;border:0;border-radius:24px;background:#ff8a3c;color:#fff;font:900 15px '+FONT+';box-shadow:0 4px 14px rgba(0,0,0,.35);max-width:88vw';
btn.addEventListener('pointerdown',function(e){ e.stopPropagation(); }); btn.addEventListener('click',function(e){ e.stopPropagation(); if(cur&&!T2.anyModal()){ btn.style.display='none'; cur.act(); } }); document.body.appendChild(btn);
setInterval(function(){ var L=null; try{ L=ST[G3.state().MODE]; }catch(e){} if(!L||T2.anyModal()){ btn.style.display='none'; cur=null; return; } var P=T2.player(), b=null, bd=1e9; L.forEach(function(s){ var d=Math.hypot(P.px-s.x,P.pz-s.z); if(d<s.r&&d<bd&&(!s.when||s.when())){ bd=d; b=s; } }); cur=b; if(b){ btn.textContent=b.e+' '+b.l; btn.style.display='block'; } else btn.style.display='none'; },140);
function menu(t,e,sub,items){ CG.menu(t,e,sub,items); } var res=CG.res, QZ=CG.QZ;
function bestOf(k,v){ return CG.bestOf(k,v); }
/* ── 방 공통 ── */
function titleBoard(g,main,sub,bg,col){ XK.board(g,3.3,.62,[[main,.5,'#fff','900'],[sub,.3,col,'700']],{bg:bg,bd:col},0,2.52,3.56,PI); }
function mark(g,s,pulse){ var d=XK.M(XK.CYLG(.4,.4,.03,20),XK.EMI(0xffe08a,0xffd060,.8),g,s.x,.02,s.z); pulse.push(d); var em=XK.emoji(s.e,.42); em.position.set(s.x,1.05,s.z); g.add(em); var f=XK.tag(s.l,null,'#ffe27a'); f.position.set(s.x,1.5,s.z); f.scale.set(.95,.27,1); g.add(f); }
function portal(g,kind,label,col,pulse){ if(kind==='stairs') XK.stairs(g,-2.0,2.25,col||0xc8a070,label,pulse); else XK.door(g,1,1.9,col||0x9a7040,label,pulse); }
function link(parent,sub,kind,label){ META[sub]={parent:parent,spawn:[0,.9],backAt:kind==='stairs'?[-1.35,1.5]:[1.35,1.5]}; (PORT[parent]=PORT[parent]||[]).push(kind==='stairs'?{x:-2.0,z:1.87,r:.42,to:sub,label:label}:{x:2.0,z:1.9,r:.42,to:sub,label:label}); }
function skyline(g,w,hh,x,y,z,ry,hr,tag){ var night=hr>=18||hr<5.5; var tex=XK.cv(Math.round(w*200),Math.round(hh*200),function(c,W,H){ var gr=c.createLinearGradient(0,0,0,H); if(night){ gr.addColorStop(0,'#070d28'); gr.addColorStop(1,'#2a2a60'); } else { gr.addColorStop(0,'#78b8ee'); gr.addColorStop(1,'#d8ecff'); } c.fillStyle=gr; c.fillRect(0,0,W,H);
    if(night) for(var i=0;i<40;i++){ c.fillStyle='rgba(255,255,255,'+(.3+.5*((i*37)%10)/10)+')'; c.fillRect((i*97)%W,(i*53)%(H*.5),2,2); } else { c.fillStyle='#fff'; for(var k=0;k<5;k++) c.fillRect((k*163)%W,(k*47)%(H*.3)+10,70,16); }
    c.fillStyle=night?'#14143a':'#8aa8c8'; for(var b=0;b<26;b++){ var bw=18+(b*13)%28, bh=H*(.18+((b*29)%40)/100); c.fillRect(b*W/26,H*.75-bh,bw,bh+H); if(night){ c.fillStyle='#ffe08a'; for(var q=0;q<5;q++) c.fillRect(b*W/26+4,H*.75-bh+8+q*14,3,4); c.fillStyle='#14143a'; } }
    c.fillStyle=night?'#ffd24a':'#e8c060'; c.fillRect(W*.62,H*.1,10,H*.65); c.fillStyle=night?'#8ab0ff':'#9aa8c0'; c.fillRect(W*.2,H*.45,8,H*.3); c.fillRect(W*.2-6,H*.45,20,10);
    c.fillStyle=night?'#0a1a3a':'#58a0d8'; c.fillRect(0,H*.78,W,H*.22); c.strokeStyle=night?'#ffd890':'#fff'; c.lineWidth=3; c.beginPath(); c.moveTo(0,H*.8); c.lineTo(W,H*.8); c.stroke();
    c.fillStyle=night?'#ffe9a8':'#2a4a6a'; c.font='900 '+H*.08+'px '+FONT; c.textAlign='center'; c.fillText(tag||'서울 전경',W/2,H*.95); });
  var m=G3.curveMat(new T.MeshStandardMaterial({map:tex,roughness:.9,side:T.DoubleSide})); m.emissive=new T.Color(0xffffff); m.emissiveMap=tex; m.emissiveIntensity=night?.8:.55; var me=new T.Mesh(new T.PlaneGeometry(w,hh),m); me.position.set(x,y,z); me.rotation.y=ry; g.add(me); }
var ACT={};
function room(S){ var id=S.id; ST[id]=S.st||[]; if(S.story) STORY[id]={t:S.story[0],s:S.story[1]};
  R[id]=function(G3b,Kit){ XK.init(G3b); var g=new T.Group(); g.add(Kit.shell(S.f,S.w,{side:S.w,base:S.b,rug:S.r})); XK.light(g,S.lc||0xfff0d0,.85,0,2.4,1.6,9); titleBoard(g,S.t[0],S.t[1],S.t[2],S.t[3]); if(S.deco) S.deco(g,XK,S); var pulse=[]; (S.st||[]).forEach(function(s){ mark(g,s,pulse); });
    if(S.link) portal(g,S.link[0],S.link[1],S.link[2],pulse); if(S.up) portal(g,'stairs',S.up,0xc8a070,pulse);
    var acts=(S.who||[]).map(function(a){ var o=Object.assign({},XK.PRE[a[2]]||a[2]||{}); return {g:XK.person(o),label:a[0],sub:a[1],lines:a[3],sp:.32,x:a[4],z:a[5],col:'#ffd890'}; }); var cr=acts.length?XK.crowd(g,acts,S.B||{x0:-1.4,x1:1.4,z0:.5,z1:1.5}):null; var pf=XK.pulser(pulse), t=0;
    g.userData.update=function(dt){ dt=dt||.016; t+=dt; if(cr) cr(dt); pf(dt); if(S.tick) S.tick(t,dt); }; return g; }; R[id]._xw=1; }
function B(g,w,hh,d,c,x,y,z){ return XK.bx(g,w,hh,d,c,x,y,z); }
var EAT=function(o){ return function(){ CG.eat(o); }; };
function need(n){ return true; }
function pad2(n){ return n<10?'0'+n:''+n; }

/* ═════════ 🏙️ 롯데월드타워 ═════════ */
function ymd(){ var d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
QZ.view=[['롯데월드타워의 높이는 약 몇 미터일까요?',['555m','350m','442m','828m'],0,'123층, 555m로 국내에서 가장 높은 빌딩이에요.'],['서울을 가로질러 흐르는 강은?',['한강','낙동강','금강','영산강'],0,'한강은 서울 한가운데를 동서로 흘러요.'],['서울 지하철 2호선의 특징은?',['순환선','직선 노선','지상 전용','공항 전용'],0,'서울 시내를 한 바퀴 도는 순환선이에요.'],['서울의 옛 이름은?',['한양','한성부 아님: 평양','개경','탐라'],0,'조선 시대 서울의 이름은 한양(한성)이었어요.'],['남산에 있는 서울의 상징 탑 이름은?',['N서울타워','63빌딩','동방명주','도쿄타워'],0,'남산 정상의 N서울타워예요.']];
QZ.nam=[['N서울타워가 서 있는 산은?',['남산','북악산','인왕산','관악산'],0,'서울 도심 한가운데의 남산(목멱산)이에요.'],['남산 봉수대는 무엇에 쓰였을까?',['불과 연기로 소식 전달','곡식 저장','물 길어오기','종 울리기'],0,'전국의 봉수가 모이던 중앙 봉수대였어요.'],['우리나라 최초의 케이블카가 남산에 놓인 해는?',['1962년','1980년','1945년','2002년'],0,'1962년 남산 케이블카가 개통했어요.'],['사랑의 자물쇠를 걸어 두는 곳의 이름은?',['난간(펜스)','우체통','분수대','종탑'],0,'전망대 난간에 연인들이 자물쇠를 걸어요.']];
QZ.ddp=[['DDP를 설계한 건축가는?',['자하 하디드','안도 다다오','르 코르뷔지에','렘 콜하스'],0,'곡선의 건축가 자하 하디드가 설계했어요.'],['DDP의 정식 이름은?',['동대문디자인플라자','동대문운동장','서울디자인센터','종로아트센터'],0,'Dongdaemun Design Plaza의 줄임말이에요.'],['DDP의 LED 장미정원에는 장미 모양 LED가 몇 송이?',['약 2만 5천 송이','약 100송이','약 1천 송이','약 10만 송이'],0,'25,550송이의 LED 장미가 밤을 밝혀요.'],['DDP가 있는 자리에 원래 있던 시설은?',['동대문운동장','남대문시장','서울역','종묘'],0,'1925년에 문을 연 동대문운동장 자리예요.']];
room({id:'lotte',f:0xd8dce8,w:0xf4f6fb,b:0x9aa8c8,r:0x7aa0d8,lc:0xe8f0ff,t:['롯데월드타워','서울스카이 · 1F 로비','#1f4a8a','#9ad0ff'],story:['롯데월드타워','2017년 문을 연 123층 · 555m 초고층 빌딩. 117~123층의 서울스카이 전망대와 1층 롯데 아쿠아리움이 유명해요.'],
  B:{x0:-1.2,x1:1.2,z0:.6,z1:1.6},who:[['안내원 다온','서울스카이','clerk',['서울스카이는 입장권이 있어야 올라가요!','날씨 좋은 날은 롯데타워에서 인천까지 보여요'],-.6,1.2],['관광객 유나','관광객','traveler',['유리바닥 무서워요 ㅠㅠ','엘리베이터가 1분 만에 117층!'],.8,1.0]],
  deco:function(g,X){ X.PR.counter(g,-1.2,3.1,PI,0x4a6a9a); X.PR.aquarium(g,-2.1,.9,PI/2); X.PR.aquarium(g,-2.1,1.7,PI/2); B(g,1.8,2.4,.1,0x9aa8b8,1.3,1.2,3.45); B(g,.84,2.2,.06,0xd0d8e0,1.0,1.1,3.38); B(g,.84,2.2,.06,0xd0d8e0,1.6,1.1,3.38); X.es(g,.07,0xff8a4a,1.3,2.55,3.35,1); X.board(g,1.4,.5,[['117F ▲ SKY',.3,'#9ae8ff']],{bg:'#10204a',bd:'#9ae8ff',glow:.6},1.3,2.8,3.5,PI); X.PR.plant(g,2.3,3.1,0,0x5aa070); },
  st:[{x:-1.2,z:2.55,r:.8,e:'🎫',l:'서울스카이 입장권 (🔔400)',act:function(){ var cz=CZ(); if(cz.ticket===ymd()){ toast('오늘 입장권을 이미 샀어요!'); return; } if(!need(400)) return; cz.ticket=ymd(); save(); toast('🎫 입장권 구매! 엘리베이터로 가요'); }},
   {x:1.3,z:2.55,r:.8,e:'🛗',l:'117층 전망대 엘리베이터',act:function(){ if(CZ().ticket!==ymd()){ toast('🎫 먼저 입장권을 사야 해요 (왼쪽 매표소)'); return; } CG.watch({title:'서울스카이 엘리베이터',emoji:'🛗',dur:9000,frames:[['🛗','1층: 스카이 셔틀 탑승'],['🔼','40층… 귀가 먹먹'],['🔼','80층… 서울이 작아져요'],['🌆','117층 도착!']]},function(){ T2.stamp('sky117'); window.gotoRoom('lotte_sky',0,1.0); }); }},
   {x:-1.7,z:1.3,r:.85,e:'🐠',l:'아쿠아리움 먹이주기',act:function(){ CG.rounds({title:'아쿠아리움 먹이주기',emoji:'🐠',rounds:3,w:.26,speed:.0017,bg:'#bfe6f6',btn:'🐟 먹이!',labels:['열대어 무리','가오리','상어 수조'],perfect:'🐠 모두 모였어요',ok:'🐟 먹었어요',miss:'💨 놓쳤어요'},function(hh,n,gd){ var b=hh*90+gd*50; CG.reward({bells:b,stamp:'aqua'}); res('먹이주기 결과',['성공 '+hh+' / '+n,'🔔 +'+b],'🐠'); }); }},
   {x:1.9,z:.9,r:.8,e:'☕',l:'롯데 카페',act:EAT({title:'롯데월드몰 카페',emoji:'☕',sub:'전망 좋은 카페!',menu:[['아메리카노','☕',160,'진한 한 잔',['forage',15]],['딸기 케이크','🍰',240,'달콤',['sweet',15]],['시그니처 라떼','🥛',220,'크림 가득',['calm',15]]]})}]});
room({id:'lotte_sky',f:0x2a3050,w:0x1a2040,b:0x101830,r:0x303a70,lc:0xaac8ff,t:['서울스카이','117F · 555m','#10204a','#9ad0ff'],story:['서울스카이','해발 500m 높이의 전망대. 바닥이 유리인 “스카이 데크”에서 발아래 서울이 보여요.'],
  deco:function(g,X){ var hr=T2.hour(); skyline(g,5.1,1.8,0,1.55,3.5,PI,hr,'SEOUL SKY 555m'); skyline(g,2.2,1.5,-2.68,1.5,2.2,PI/2,hr,''); skyline(g,2.2,1.5,2.68,1.5,2.2,-PI/2,hr,''); X.M(X.BOXG(2.0,.04,2.0),X.MAT(0x9ad8ff,{transparent:true,opacity:.4}),g,0,.05,1.7); for(var i=-1;i<=1;i++){ X.bx(g,.03,.05,2.0,0xffffff,i*.66,.06,1.7); X.bx(g,2.0,.05,.03,0xffffff,0,.06,1.7+i*.66); } X.PR.telescope(g,-1.8,2.9,0); },
  st:[{x:0,z:1.7,r:1.0,e:'🪟',l:'유리바닥 걸어보기',act:function(){ CG.rounds({title:'스카이 데크 유리바닥',emoji:'🪟',rounds:3,w:.3,speed:.0016,bg:'#cfe8ff',btn:'🦶 한 걸음',labels:['첫 발','두 번째 발','가운데까지!'],perfect:'😎 당당하게!',ok:'😰 덜덜…',miss:'😱 으악! 주저앉음'},function(hh,n,gd){ var b=hh*120+gd*60; CG.reward({bells:b,stamp:hh===n?'glass':null}); res('유리바닥 도전',['성공 '+hh+' / '+n,'🔔 +'+b+(hh===n?'<br>도장 획득!':'')],'🪟'); }); }},
   {x:-1.8,z:2.5,r:.8,e:'🔭',l:'서울 전망 퀴즈',act:function(){ CG.quiz({title:'서울 전망대 퀴즈',emoji:'🔭',qs:QZ.view,n:3},function(ok,n){ CG.reward({bells:ok*140}); res('퀴즈 결과',['정답 '+ok+' / '+n,'🔔 +'+ok*140]); }); }},
   {x:1.8,z:2.5,r:.8,e:'📸',l:'전망 사진 찍기',act:function(){ if(Z.startCam) Z.startCam(); else toast('📱 너굴폰 → 사진 탭'); }},
   {x:-1.9,z:.9,r:.8,e:'🍽️',l:'스카이 레스토랑',act:EAT({title:'서울스카이 레스토랑',emoji:'🍽️',sub:'555m 위의 식사!',menu:[['스테이크 코스','🥩',620,'야경과 함께',['rich',30]],['파스타','🍝',360,'크림 파스타',['forage',20]],['샴페인 에이드','🥂',280,'달콤 상큼',['luck',20]]]})},
   {x:1.9,z:.9,r:.8,e:'🛗',l:'1층으로 내려가기',act:function(){ window.gotoRoom('lotte',0,1.0); }}]});
META.lotte_sky={parent:'lotte',spawn:[0,1.0],backAt:[0,1.4]};

/* ═════════ 👑 경복궁 근정전 · 수문장청 ═════════ */
QZ.geun=[['근정전은 경복궁의 무엇일까요?',['정전(왕의 공식 행사장)','왕의 침전','연못 정자','왕비의 거처'],0,'왕의 즉위식, 신하들의 조회 같은 중요한 의식을 치르던 곳이에요.'],['어좌 뒤에 있는 병풍 그림은?',['일월오봉도','화성능행도','몽유도원도','세한도'],0,'해·달·다섯 봉우리를 그려 왕권을 상징해요.'],['근정전 마당에 늘어선 “품계석”은?',['신하의 서열 표시 돌','왕의 무덤 돌','연못 장식','일꾼 쉼터'],0,'정1품~종9품 신하가 서는 자리를 표시했어요.'],['신문고는 무엇을 위한 북일까요?',['억울한 백성의 호소','군대 출정','시간 알림','잔치 알림'],0,'억울한 일을 임금께 직접 알리도록 둔 북이에요.']];
room({id:'gyeongbok',f:0xb08a58,w:0xe8d8b0,b:0x8a3a2a,r:0xb8362e,lc:0xffe0a0,t:['근정전','경복궁 · 조선의 정전','#8a2a1a','#ffd88a'],story:['근정전','1395년 창건된 경복궁의 정전. 왕의 즉위식과 큰 행사가 열린 곳이에요. 어좌 뒤 병풍은 해·달·다섯 봉우리를 그린 “일월오봉도”.'],
  link:['door','◀ 수문장청',0x9a4a3a],who:[['내관 만복','내시','scholar',['전하께서 납시오~','어좌에는 아무나 앉으면 안 되옵니다'],-.5,1.0],['궁녀 연화','궁녀','clerk',['근정전 구경 오셨나요?','신문고를 쳐 보시겠어요?'],.9,1.4]],B:{x0:-1.4,x1:1.0,z0:.5,z1:1.6},
  deco:function(g,X){ B(g,2.8,.3,1.5,0x8a2a2a,0,.15,3.0); B(g,.9,.9,.5,0xd8a030,0,.75,3.2); B(g,.9,.4,.5,0xb8362e,0,.45,3.1); X.board(g,2.3,1.5,[['日月五峯圖',.3,'#ffe08a'],['☀️   🌙',.4,'#fff']],{bg:'#1a3a6a',bd:'#d8a030'},0,1.55,3.55,PI); [-2.3,2.3].forEach(function(x){ [.6,1.7,2.8].forEach(function(z){ X.cy(g,.14,.14,2.4,0xb8362e,x,1.2,z,0,12); }); }); [-1.9,1.9].forEach(function(x){ [1.0,1.7,2.4].forEach(function(z,i){ B(g,.3,.5,.3,0x8a8a82,x*.82,.25,z+.2); }); });
    X.cy(g,.32,.32,.5,0xb8362e,1.7,.75,1.0,0,16); X.cy(g,.33,.33,.04,0xe8d8a0,1.7,.74,1.0,0,16).rotation.x=PI/2; B(g,.06,.9,.06,0x6a3a2a,1.38,.45,1.0); B(g,.06,.9,.06,0x6a3a2a,2.02,.45,1.0); },
  st:[{x:0,z:2.3,r:.8,e:'👑',l:'어좌에 앉아 보기',act:function(){ CG.watch({title:'어좌 체험',emoji:'👑',dur:8000,frames:[['🚶','한 걸음씩 월대에 올라요'],['🪑','어좌에 앉았어요'],['📜','신하들이 인사를 올려요: “통촉하시옵소서!”'],['👏','체험 완료!']]},function(){ T2.stamp('throne'); CG.reward({bells:200,buff:['rich',20]}); toast('💰 부자 버프 20분 · 🔔 +200'); }); }},
   {x:-1.7,z:1.0,r:.8,e:'🪨',l:'품계석 · 근정전 퀴즈',act:function(){ CG.quiz({title:'근정전 퀴즈',emoji:'👑',qs:QZ.geun,n:3},function(ok,n){ CG.reward({bells:ok*150}); res('퀴즈 결과',['정답 '+ok+' / '+n,'🔔 +'+ok*150]); }); }},
   {x:1.7,z:1.2,r:.8,e:'🥁',l:'신문고 두드리기',act:function(){ CG.rounds({title:'신문고',emoji:'🥁',rounds:3,w:.24,speed:.002,bg:'#f0d8b0',btn:'🥁 둥!',labels:['첫 번째 북소리','두 번째','세 번째 큰 북'],perfect:'🥁 둥— 궁궐이 울려요',ok:'🥁 둥',miss:'😅 북채가 미끄러졌어요'},function(hh,n){ var b=hh*110; CG.reward({bells:b}); res('신문고 결과',['북소리 '+hh+' / '+n,'🔔 +'+b],'🥁'); }); }}]});
room({id:'gwang_guard',f:0x9a7a52,w:0xd8c49a,b:0x6a3a2a,r:0x8a3a2a,lc:0xffe0b0,t:['수문장청','광화문 · 문을 지키는 곳','#2a3a5a','#ffd88a'],story:['수문장청','궁궐 문을 여닫고 지키던 수문장이 머무는 곳. 지금도 광화문에서 교대 의식을 재현해요.'],
  who:[['수문장 강철','수문장','guard',['문을 열어라!','교대 시간이다!'],0,1.2],['군졸 돌쇠','군졸','worker',['창 들고 서 있기 힘들어요','교대는 언제…'],-1,1.0]],B:{x0:-1.3,x1:1.3,z0:.5,z1:1.6},
  deco:function(g,X){ [-1,1].forEach(function(s){ X.cy(g,.03,.03,2.2,0x6a4a2a,s*2.2,1.1,2.9,0,6); X.cn&&0; B(g,.1,.3,.02,0xc0c0c8,s*2.2,2.3,2.9); }); B(g,1.8,.1,.5,0x8a6a44,0,.7,3.2); X.board(g,1.2,.7,[['守門將',.4,'#ffe08a']],{bg:'#2a1a14',bd:'#d8a030'},0,1.6,3.5,PI); X.bx(g,.5,.5,.5,0x6a3a2a,-2.0,.25,2.9); },
  st:[{x:-1.5,z:2.6,r:.8,e:'🎺',l:'취타대 연주',act:function(){ CG.rhythm({title:'취타대 연주',emoji:'🎺',secs:18,gap:.55,speed:190,bg:'#3a1a1a'},function(hit,tot,best){ var acc=tot?hit/tot:0, b=Math.round(acc*380)+best*8; CG.reward({bells:b,stamp:acc>=.6?'guardx':null}); res('취타 연주 끝',['적중 '+hit+'/'+tot+' · 콤보 '+best,'🔔 +'+b],'🎺'); }); }},
   {x:0,z:2.6,r:.8,e:'📜',l:'수문장 교대 의식',act:function(){ CG.watch({title:'교대 의식 참여',emoji:'📜',dur:9000,frames:[['🥁','북소리와 함께 입장'],['📜','“문을 열어라!” 열쇠 인계'],['⚔️','신구 수문장 교대'],['👏','수고했소!']]},function(){ T2.stamp('guardx'); CG.reward({bells:180,buff:['luck',15]}); toast('🍀 행운 15분 · 🔔 +180'); }); }},
   {x:1.5,z:2.6,r:.8,e:'🪖',l:'수문장 전립 받기',act:function(){ var n=grant('sumun'); toast(n?'🪖 수문장 전립을 받았어요! (옷장에서 착용)':'이미 가지고 있어요 🪖'); }}]});

/* ═════════ 🗼 N서울타워 ═════════ */
function lettersUI(){ var cz=CZ(); cz.letters=cz.letters||[]; T2.modal('📮 느린 우체통',function(el,api){ el.appendChild(h('div','font-size:12px;color:#8a7a64;margin-bottom:8px;line-height:1.5','지금의 나에게 편지를 써서 넣으면, 24시간 뒤에 열어 볼 수 있어요. (최대 80자)')); var inp=document.createElement('textarea'); inp.maxLength=80; inp.rows=3; inp.placeholder='예: 내일의 나야, 오늘도 수고했어!'; inp.style.cssText='width:100%;box-sizing:border-box;padding:10px;border:2px solid #f0e2c8;border-radius:10px;font:700 14px '+FONT; el.appendChild(inp); var gb=T2.btn('📮 편지 넣기 (🔔100)','g',function(){ var s=inp.value.trim(); if(!s){ toast('내용을 적어 주세요'); return; } if(!need(100)) return; cz.letters.push({w:s,t:Date.now()}); T2.stamp('letter'); st('cityAct'); save(); toast('📮 편지를 넣었어요. 내일 열어 봐요!'); api.close(); }); gb.style.margin='8px 0'; el.appendChild(gb);
    var wait=T2.fakeMailMs!=null?T2.fakeMailMs:86400000; cz.letters.slice(-5).reverse().forEach(function(l){ var left=l.t+wait-Date.now(); el.appendChild(h('div','background:#fff;border:2px solid #f0e2c8;border-radius:10px;padding:8px 10px;margin-top:6px;font-size:13px;line-height:1.5',left<=0?'📬 <b>도착!</b> '+String(l.w).replace(/</g,'&lt;'):'🕐 '+Math.ceil(left/3600000)+'시간 뒤 도착 · 봉인 중')); }); el.appendChild(T2.btn('닫기','k',api.close)); }); }
room({id:'nseoul',f:0xcfd2e0,w:0xeef0f8,b:0x8a8ea8,r:0x6a7ac0,lc:0xe8ecff,t:['N서울타워','남산 · 1F 홀','#1c2250','#9ac0ff'],story:['N서울타워','남산 정상(해발 약 480m)의 서울 대표 전망 타워. 위층 전망대에는 연인들의 사랑의 자물쇠 난간이 있어요.'],up:'▲ 전망대',
  who:[['안내원 서윤','남산 가이드','clerk',['남산은 옛 이름이 목멱산이에요','위층에 올라가면 서울이 한눈에!'],.6,1.0],['커플 도윤·하늘','연인','student',['자물쇠 걸러 왔어요 ♥'],1.2,1.5]],B:{x0:-.5,x1:1.5,z0:.5,z1:1.5},
  deco:function(g,X){ X.PR.counter(g,1.4,3.1,PI,0x6a7ac0); X.board(g,1.8,1.0,[['남산 이야기',.2,'#ffe27a'],['봉수대 · 케이블카 1962',.13,'#fff','700'],['남산 둘레길 7.5km',.13,'#cfe','700']],{bg:'#1a2250',bd:'#9ac0ff'},-2.69,1.6,2.3,PI/2); X.PR.plant(g,2.3,1.0,0,0x5aa070); },
  st:[{x:-.4,z:2.7,r:.8,e:'🎞️',l:'남산 이야기 퀴즈',act:function(){ CG.quiz({title:'남산 · N서울타워 퀴즈',emoji:'🗼',qs:QZ.nam,n:3},function(ok,n){ CG.reward({bells:ok*140}); res('퀴즈 결과',['정답 '+ok+' / '+n,'🔔 +'+ok*140]); }); }},
   {x:1.4,z:2.55,r:.8,e:'📮',l:'느린 우체통',act:lettersUI}]});
room({id:'nseoul_deck',f:0x1c2040,w:0x141838,b:0x0c1028,r:0x2a3a8a,lc:0xaac0ff,t:['N서울타워 전망대','서울 전경 · 사랑의 자물쇠','#10143a','#9ac0ff'],story:['N서울 전망대','해가 지면 서울의 불빛이 보석처럼 펼쳐져요. 난간에는 방문객이 건 자물쇠가 가득해요.'],
  deco:function(g,X,S){ var hr=T2.hour(); skyline(g,5.1,1.8,0,1.55,3.5,PI,hr,'N SEOUL TOWER'); B(g,.08,1.0,3.2,0x8a8aa8,-2.5,.5,1.8); var n=Math.min(40,CG.locks().length+6); for(var i=0;i<n;i++){ var cc=[0xe8453f,0xf0c040,0x5ab8e8,0x8ad06a,0xf09ac8,0xc8a0f0][i%6]; B(g,.1,.16,.12,cc,-2.44,.3+Math.floor(i/10)*.2,.4+(i%10)*.28); } X.PR.telescope(g,0,2.9,0); },
  st:[{x:-1.8,z:2.5,r:.85,e:'🔒',l:'사랑의 자물쇠 걸기',act:function(){ CG.lockDlg(); }},
   {x:0,z:2.5,r:.8,e:'🔭',l:'서울 야경·전경 보기',act:function(){ var hr=T2.hour(), n=hr>=18||hr<5.5; CG.watch({title:'N서울 전망',emoji:'🔭',dur:8000,frames:n?[['🌃','서울의 불빛이 펼쳐져요'],['✨','한강이 보석처럼 반짝여요'],['🗼','롯데타워도 보여요']]:[['🌆','서울 전경이 한눈에'],['🌉','한강과 다리들'],['⛰️','북한산이 멀리 보여요']]},function(){ CG.reward({bells:n?220:120,buff:n?['luck',20]:null}); toast(n?'🍀 야경 감상! 행운 20분':'🔔 +120'); }); }},
   {x:1.9,z:2.5,r:.8,e:'🍽️',l:'N그릴 레스토랑',act:EAT({title:'N그릴',emoji:'🍽️',sub:'남산 위 레스토랑',menu:[['함박 스테이크','🍖',520,'육즙 가득',['rich',25]],['돈가스 세트','🍛',380,'남산 돈가스',['forage',20]],['커피 + 케이크','🍰',300,'전망 맛집',['calm',20]]]})}]});
link('nseoul','nseoul_deck','stairs','▲ 전망대'); link('gyeongbok','gwang_guard','door','◀ 수문장청'); link('ddp_hall','ddp_media','door','◀ 미디어관'); link('bukchon_hanok','hanok_ondol','door','◀ 온돌방');

/* ═════════ 🌀 DDP ═════════ */
room({id:'ddp_hall',f:0xe8eaf0,w:0xffffff,b:0xc0c4d0,r:0xb0b8d8,lc:0xf8f8ff,t:['DDP','동대문디자인플라자 · 전시관','#4a5a88','#e8eeff'],story:['DDP','건축가 자하 하디드가 설계한 곡선의 복합 문화공간. 2014년 개관, 패션쇼와 디자인 전시가 열려요.'],link:['door','◀ 미디어관',0x6a7ab0],
  who:[['큐레이터 서아','도슨트','artist',['오늘 전시는 “곡선의 건축”이에요','사진 찍어도 괜찮아요!'],-.5,1.0],['디자이너 지호','관람객','musician',['곡선이 정말 멋져요','이 의자는 한정판이래요'],.9,1.4]],B:{x0:-1.2,x1:1.2,z0:.5,z1:1.5},
  deco:function(g,X){ [[-1.6,0xe8506a],[0,0x4a8ad8],[1.6,0xf0c040]].forEach(function(p){ X.board(g,1.2,1.4,[['🎨',.6,'#fff'],['작품',.18,'#fff','700']],{bg:'#'+('000000'+p[1].toString(16)).slice(-6),bd:'#fff'},p[0],1.5,3.5,PI); }); X.sp(g,.3,0xffffff,-1.0,.9,1.4,1,1.6,1); X.sp(g,.3,0xdce4ff,1.0,.9,1.2,1,1.8,1); },
  st:[{x:-1.6,z:2.75,r:.8,e:'🖼️',l:'디자인 전시 퀴즈',act:function(){ CG.quiz({title:'DDP 퀴즈',emoji:'🌀',qs:QZ.ddp,n:3},function(ok,n){ CG.reward({bells:ok*150,stamp:'ddp_in'}); res('퀴즈 결과',['정답 '+ok+' / '+n,'🔔 +'+ok*150]); }); }},
   {x:0,z:2.75,r:.8,e:'🎨',l:'포스터 디자인 체험',act:function(){ CG.rounds({title:'포스터 만들기',emoji:'🎨',rounds:3,w:.24,speed:.0019,bg:'#f0e6ff',btn:'🎨 확정!',labels:['색 고르기','레이아웃 맞추기','인쇄 타이밍'],perfect:'🎨 감각적이에요!',ok:'👍 깔끔해요',miss:'😅 얼룩이 졌어요'},function(hh,n,gd){ var b=hh*120+gd*80; CG.reward({bells:b,stamp:'ddp_in'}); res('포스터 완성',['성공 '+hh+' / '+n,'🔔 +'+b],'🎨'); }); }},
   {x:1.6,z:2.75,r:.8,e:'👗',l:'패션쇼 관람',act:function(){ CG.watch({title:'서울 패션위크',emoji:'👗',dur:9000,frames:[['🎶','런웨이에 조명이 켜져요'],['👗','첫 번째 모델 등장'],['🧥','겨울 컬렉션 공개'],['📸','플래시 세례!'],['👏','박수 갈채']]},function(){ T2.stamp('ddp_in'); CG.reward({bells:200,buff:['luck',15]}); toast('🍀 행운 15분 · 🔔 +200'); }); }}]});
room({id:'ddp_media',f:0x16182a,w:0x10122a,b:0x08091a,r:0x2a2a6a,lc:0x8ab0ff,t:['DDP 미디어관','빛과 소리의 전시','#10122a','#8ab0ff'],story:['미디어관','벽과 바닥이 빛으로 반응하는 몰입형 전시. 빛의 건반을 눌러 보세요.'],
  deco:function(g,X){ for(var i=0;i<24;i++) X.eb(g,.3,.02,.3,[0xff6aa8,0x6ad8ff,0xffd24a,0x8aff9a][i%4],-1.8+(i%6)*.72,.03,.7+Math.floor(i/6)*.6,.9); X.board(g,4,1.2,[['LIGHT · SOUND',.5,'#8ab0ff']],{bg:'#10122a',bd:'#8ab0ff',glow:.8},0,1.5,3.5,PI); },
  tick:function(t){ },
  st:[{x:0,z:2.4,r:.9,e:'🎹',l:'빛의 피아노 연주',act:function(){ CG.rhythm({title:'빛의 피아노',emoji:'🎹',secs:20,gap:.5,speed:200,bg:'#10122a'},function(hit,tot,best){ var acc=tot?hit/tot:0, b=Math.round(acc*420)+best*8; CG.reward({bells:b}); res('연주 끝',['적중 '+hit+'/'+tot,'🔔 +'+b],'🎹'); }); }},
   {x:-1.7,z:1.2,r:.8,e:'🌌',l:'몰입형 미디어아트',act:function(){ CG.watch({title:'몰입형 미디어아트',emoji:'🌌',dur:9000,frames:[['🌌','별빛이 바닥에서 피어나요'],['🌊','파도가 벽을 타고 흘러요'],['🌸','꽃잎이 흩날려요'],['✨','빛이 사라지며 끝']]},function(){ CG.reward({bells:120,buff:['calm',20]}); toast('🌸 평온 20분'); }); }}]});

/* ═════════ 🏘️ 북촌 한옥 ═════════ */
room({id:'bukchon_hanok',f:0xb8885a,w:0xeadfc2,b:0x6a4a30,r:0xa84a3a,lc:0xffe8b8,t:['북촌 한옥','대청마루 · 체험관','#5a3a28','#ffe0a0'],story:['북촌 한옥마을','600년 전통의 한옥 골목. 대청마루에서 한복을 입고 차를 마셔 보세요.'],link:['door','◀ 온돌방',0x9a7040],
  who:[['주인 정순','한옥 주인','old',['어서 오세요, 신발은 벗고~','차 한 잔 하고 가요'],-.5,1.0],['외국인 케빈','관광객','traveler',['Hanok is so beautiful!','한복 입어 볼래요'],.9,1.4]],B:{x0:-1.2,x1:1.2,z0:.5,z1:1.5},
  deco:function(g,X){ X.PR.window(g,-1.5,3.5,PI,0xf8f0d8); X.PR.window(g,1.5,3.5,PI,0xf8f0d8); X.board(g,.7,1.5,[['福',.8,'#b8362e']],{bg:'#f8ecd0',bd:'#8a5a38'},0,1.5,3.5,PI); X.PR.table(g,-.5,2.2,0,0x8a5a38); X.cy(g,.04,.04,.5,0x2a2a2a,-1.0,.5,2.4,0,8); },
  st:[{x:-1.7,z:2.7,r:.85,e:'👘',l:'한복 빌려 입기',act:function(){ var a=grant('gat'), b=grant('goreum'); T2.stamp('hanbok'); toast(a||b?'👘 한복 소품(갓·고름)을 받았어요! 옷장에서 착용해요':'이미 받았어요 👘 옷장에서 착용해요'); }},
   {x:1.7,z:2.7,r:.85,e:'🍵',l:'다도 체험',act:function(){ CG.rounds({title:'한옥 다도 체험',emoji:'🍵',rounds:3,w:.26,speed:.0016,bg:'#e8f0d0',btn:'🍵 지금',labels:['물 온도 맞추기','차 우리기','찻잔에 따르기'],perfect:'🍵 향이 그윽해요',ok:'🍵 괜찮아요',miss:'💦 넘쳤어요'},function(hh,n,gd){ var b=hh*110+gd*50; CG.reward({bells:b,stamp:'tea',buff:hh>=2?['calm',25]:null}); res('다도 체험',['성공 '+hh+' / '+n,'🔔 +'+b+(hh>=2?'<br>🌸 평온 25분':'')],'🍵'); }); }},
   {x:0,z:1.1,r:.8,e:'🏺',l:'투호 던지기',act:function(){ CG.rounds({title:'투호 놀이',emoji:'🏺',rounds:5,w:.18,speed:.0026,bg:'#f0e0b8',btn:'🏹 던지기!',perfect:'🏺 쏙!',ok:'🏺 들어갔어요',miss:'💨 빗나갔어요'},function(hh,n,gd){ var b=hh*80+gd*40; CG.reward({bells:b}); res('투호 결과',['넣은 화살 '+hh+' / '+n,'🔔 +'+b],'🏺'); }); }}]});
room({id:'hanok_ondol',f:0xc89a60,w:0xf4ead0,b:0x7a5a38,r:0x8a6a48,lc:0xffd8a0,t:['온돌방','따뜻한 아랫목','#4a3220','#ffd0a0'],story:['온돌방','바닥을 데우는 전통 난방 “온돌”. 아랫목에 누우면 스르르 잠이 와요.'],
  deco:function(g,X){ X.PR.bed(g,-1.5,2.6,0,0xc86a6a); X.PR.bookshelf(g,1.8,3.2,PI); X.board(g,1.4,.7,[['書',.8,'#2a2a2a']],{bg:'#f4e8c8',bd:'#8a5a38'},0,1.6,3.5,PI); },
  st:[{x:-1.3,z:2.2,r:.9,e:'😴',l:'온돌 낮잠',act:function(){ CG.watch({title:'온돌방 낮잠',emoji:'😴',dur:8000,frames:[['🔥','아랫목이 따끈해요'],['😴','스르르 잠이 와요'],['💭','포근한 꿈…'],['🌤️','개운하게 일어났어요']]},function(){ CG.reward({bells:80,buff:['calm',30]}); toast('🌸 평온 30분'); }); }},
   {x:1.6,z:2.3,r:.85,e:'🖌️',l:'붓글씨 쓰기',act:function(){ CG.rounds({title:'붓글씨',emoji:'🖌️',rounds:3,w:.26,speed:.0017,bg:'#f4ecd0',btn:'🖌️ 획!',labels:['가로획','세로획','마무리 점'],perfect:'🖌️ 힘 있는 필체!',ok:'🖌️ 단정해요',miss:'💧 먹이 번졌어요'},function(hh,n,gd){ var b=hh*100+gd*60; CG.reward({bells:b}); res('붓글씨',['성공 '+hh+' / '+n,'🔔 +'+b],'🖌️'); }); }}]});

/* ═════════ 🥟 명동교자 ═════════ */
room({id:'myeong',f:0xd8c8a8,w:0xf8e8c8,b:0xa84a2a,r:0xc8402a,lc:0xffe4b0,t:['명동교자','칼국수 · 만두','#a8321a','#ffe0a0'],story:['명동교자','1966년부터 이어진 명동의 칼국수·만두 맛집. 마늘 향 진한 김치와 함께 먹는 것이 포인트예요.'],
  who:[['사장님 순자','주인','chef',['칼국수 나왔습니다~','김치는 셀프예요!'],0,1.0],['직장인 박과장','점심','worker',['여기 줄이 길어요','만두가 최고지'],-1,1.5],['관광객 사쿠라','관광객','traveler',['おいしい!','마늘 김치 매워요!'],1,1.4]],B:{x0:-1.4,x1:1.4,z0:.5,z1:1.5},
  deco:function(g,X){ [-1.5,0,1.5].forEach(function(x){ X.PR.table(g,x,2.6,0,0xa87a50); X.cy(g,.2,.2,.1,0xf4f0e8,x+.1,.8,2.6,0,14); }); X.board(g,1.8,1.0,[['메 뉴',.2,'#ffe27a'],['칼국수 12,000',.13,'#fff','700'],['만두 12,000',.13,'#fff','700']],{bg:'#1a1a22',bd:'#ffe27a'},-2.69,1.6,1.3,PI/2); },
  st:[{x:0,z:2.0,r:.9,e:'🍜',l:'주문하기',act:EAT({title:'명동교자 메뉴',emoji:'🍜',stamp:'myeong',sub:'점심시간엔 줄이 길어요!',menu:[['칼국수','🍜',240,'닭육수 + 쫄깃한 면',['forage',20]],['만두','🥟',240,'속이 꽉 찬 왕만두',['rich',20]],['비빔국수','🥢',230,'매콤새콤',['forage',20]],['마늘 김치 추가','🥬',60,'진한 마늘맛',['luck',10]]]})},
   {x:-1.7,z:2.0,r:.85,e:'🥟',l:'만두 빚기 체험',act:function(){ CG.rounds({title:'만두 빚기',emoji:'🥟',rounds:3,w:.24,speed:.0019,bg:'#f8ecd0',btn:'🥟 지금!',labels:['소 넣기','피 접기','모양 잡기'],perfect:'🥟 예쁜 모양!',ok:'🥟 먹을 만해요',miss:'😅 터졌어요'},function(hh,n,gd){ var b=hh*110+gd*70; CG.reward({bells:b,stamp:'dumpling'}); res('만두 완성',['성공 '+hh+' / '+n,'🔔 +'+b],'🥟'); }); }}]});

/* ═════════ 🎹 홍대 라이브클럽 ═════════ */
room({id:'club',f:0x2a2038,w:0x3a2a58,b:0x1a1228,r:0x5a2a8a,lc:0xc89aff,t:['홍대 라이브클럽','LIVE · 인디밴드','#2a1a4a','#ff9ad0'],story:['홍대 라이브클럽','홍대 앞은 인디 음악의 성지. 작은 무대에서 매일 밤 라이브가 열려요.'],
  who:[['기타리스트 도하','밴드','musician',['오늘 셋리스트 기대해요','한 곡 같이 할래요?'],0,1.1],['관객 민지','관객','student',['라이브는 역시 현장이죠','앙코르~!'],-1.1,1.5]],B:{x0:-1.4,x1:1.4,z0:.5,z1:1.5},
  deco:function(g,X){ B(g,4.4,.35,1.4,0x3a2a50,0,.18,3.0); X.PR.piano(g,-1.3,3.0,PI); X.cy(g,.28,.28,.4,0xc8402a,1.2,.55,3.0,0,16); X.cy(g,.02,.02,1.0,0x888,1.7,1.0,2.9,0,6); [-1.8,-.6,.6,1.8].forEach(function(x,i){ X.es(g,.1,[0xff4a8a,0x4aa8ff,0xffd24a,0x8aff9a][i],x,2.4,2.4,1.1); }); X.board(g,2.2,.7,[['LIVE TONIGHT',.3,'#ff9ad0']],{bg:'#14091f',bd:'#ff9ad0',glow:.7},0,1.9,3.5,PI); X.bx(g,1.2,.8,.5,0x2a2a30,2.0,.4,1.0); },
  st:[{x:0,z:2.35,r:.9,e:'🎹',l:'무대에서 라이브 연주',act:function(){ CG.rhythm({title:'홍대 라이브 무대',emoji:'🎹',secs:25,gap:.42,speed:230,bg:'#1a0f2a'},function(hit,tot,best){ var acc=tot?hit/tot:0, b=Math.round(acc*600)+best*12; var nb=bestOf('live',hit); CG.reward({bells:b,stamp:acc>=.5?'live':null,token:acc>=.85?1:0}); res('라이브 끝!',['적중 '+hit+'/'+tot+' ('+Math.round(acc*100)+'%) · 콤보 '+best,'🔔 +'+b+(acc>=.85?' · 🎟️ +1':'')+(nb?'<br>신기록!':'')],'🎹'); }); }},
   {x:-1.8,z:1.3,r:.8,e:'🎧',l:'DJ 믹싱',act:function(){ CG.rounds({title:'DJ 믹싱',emoji:'🎧',rounds:4,w:.2,speed:.0024,bg:'#2a1a4a',btn:'🎚️ 믹스!',labels:['비트 맞추기','크로스페이드','드롭!','마무리 스크래치'],perfect:'🔥 클럽이 들썩!',ok:'👍 박자 좋아요',miss:'😬 박자가 어긋났어요'},function(hh,n,gd){ var b=hh*100+gd*70; CG.reward({bells:b}); res('믹싱 결과',['성공 '+hh+' / '+n,'🔔 +'+b],'🎧'); }); }},
   {x:1.9,z:1.2,r:.8,e:'🍹',l:'바 (음료)',act:EAT({title:'클럽 바',emoji:'🍹',menu:[['모히또(무알콜)','🍹',200,'상큼 시원',['forage',15]],['콜라','🥤',90,'탄산 톡',['sweet',10]],['나초','🌮',160,'공연 안주',['forage',15]]]})}]});

/* ═════════ 🏪 한강 편의점 ═════════ */
room({id:'conv',f:0xe8ecf0,w:0xffffff,b:0xa0b0c0,r:0x6ac08a,lc:0xf4fff8,t:['한강 24시 편의점','라면 · 도시락 · 치킨','#2a8a4a','#e8ffd8'],story:['한강 편의점','한강공원 편의점의 명물은 라면 조리기! 한강 바람을 맞으며 먹는 라면은 서울의 낭만이에요.'],
  who:[['알바생 하준','편의점','clerk',['어서 오세요~','라면 끓이는 기계 쓰세요!'],.8,1.1],['러너 소연','한강 러너','athlete',['러닝하고 라면 먹으러!','한강 야경 최고'],-.9,1.4]],B:{x0:-1.2,x1:1.2,z0:.5,z1:1.5},
  deco:function(g,X){ X.PR.rack(g,-2.0,3.0,0); X.PR.rack(g,2.0,3.0,0); X.PR.jars(g,0,3.2,0); X.PR.counter(g,1.4,.9,PI/2,0x3a8a5a); B(g,1.0,.8,.6,0xdce4ec,-2.0,.4,1.2); X.cy(g,.2,.2,.3,0xf0f0f0,-2.0,1.0,1.2,0,12); },
  st:[{x:0,z:2.2,r:.9,e:'🛒',l:'편의점 쇼핑',act:EAT({title:'편의점 메뉴',emoji:'🛒',stamp:'han',menu:[['삼각김밥 + 컵라면','🍙',160,'한강 정석',['forage',15]],['핫바','🌭',100,'따끈',['forage',10]],['치킨 도시락','🍱',260,'든든한 한 끼',['rich',15]],['아이스크림','🍦',90,'후식',['sweet',10]]]})},
   {x:-1.6,z:1.5,r:.85,e:'🍜',l:'라면 조리기',act:function(){ CG.rounds({title:'편의점 라면 조리기',emoji:'🍜',rounds:3,w:.24,speed:.0019,bg:'#f8e8b8',btn:'🍜 지금!',labels:['물 붓기','3분 기다리기','국물 따르기'],perfect:'🍜 꼬들꼬들!',ok:'🍜 먹을 만해요',miss:'🫠 퍼졌어요'},function(hh,n,gd){ var b=hh*100+gd*60; CG.reward({bells:b,stamp:'han',buff:hh>=2?['forage',20]:null}); res('라면 완성',['성공 '+hh+' / '+n,'🔔 +'+b],'🍜'); }); }}]});

/* ═════════ 🚇 지하철 ═════════ */
var DEST=[['시청 · 서울광장',0,Z0+34],['명동',18,Z0+32],['홍대입구',-30,Z0+46],['동대문역사문화공원 (DDP)',40,Z0+66],['잠실 (롯데월드타워)',50,Z0+36],['광화문 (경복궁)',0,Z0+120]];
room({id:'metro',f:0x9aa0a8,w:0xd0d8e0,b:0x4a5a78,r:0x2a8a4a,lc:0xf0f4ff,t:['서울 지하철','2호선 · 순환선','#1a6a3a','#d8ffd8'],story:['서울 지하철','서울 지하철 2호선은 시내를 한 바퀴 도는 순환선이에요. 카드 한 장이면 어디든!'],
  who:[['직장인 서진','출근','worker',['지하철이 제일 빨라요','환승은 어느 쪽이더라…'],-1,1.2],['학생 아라','통학','student',['이번 역은 홍대입구~'],1,1.3]],B:{x0:-1.4,x1:1.4,z0:.5,z1:1.5},
  deco:function(g,X){ B(g,5.0,1.6,.5,0x2a9a4a,0,1.0,3.3); B(g,5.0,.2,.52,0xe8e8f0,0,1.9,3.3); for(var i=0;i<5;i++) X.eb(g,.7,.7,.04,0xcfe4f6,-2+i*1.0,1.1,3.05,.5); X.board(g,2.6,.8,[['2',.5,'#fff'],['순환선 · CITY HALL',.18,'#d8ffd8','700']],{bg:'#1a8a3a',bd:'#fff'},0,2.35,3.5,PI); [-2,2].forEach(function(x){ X.cy(g,.12,.12,2.6,0x8a8a92,x,1.3,2.0,0,10); }); X.board(g,1.8,1.0,[['노선도',.2,'#fff'],['시청→을지로→동대문',.1,'#cfe','700']],{bg:'#1a3a6a',bd:'#9ad0ff'},-2.69,1.6,1.6,PI/2); },
  st:[{x:0,z:2.4,r:1.0,e:'🚇',l:'지하철 타기 (🔔120)',act:function(){ var items=DEST.map(function(d){ return {t:'🚇 '+d[0]+'역으로',f:function(){ if(!need(120)) return; CG.watch({title:'2호선 승차',emoji:'🚇',dur:7500,frames:[['🚇','열차가 들어옵니다'],['🚉','이번 역은 '+d[0]+'… 다음 역은 순환선'],['💨','터널을 달려요'],['🔔','내리실 문은 오른쪽입니다']]},function(){ T2.stamp('metro'); st('cityAct'); save(); if(window.__setLastDoor) window.__setLastDoor({x:d[1],z:d[2]+0.95,id:'metro',room:'metro'}); window.exitToHub(); setTimeout(function(){ toast('🚉 '+d[0]+'에 도착했어요!'); },900); }); }}; }); menu('지하철 2호선','🚇','가고 싶은 역을 골라요. 요금 120벨!',items); }}]});

/* ═════════ 건물 외관 + 출입구 ═════════ */
function door(def){ var dz=def.dz!=null?def.dz:def.cz-def.hd-.75; COL.door({id:def.id,room:def.id,x:def.cx,z:dz,r:.6}); window.BLD_REG=window.BLD_REG||[]; window.BLD_REG.push({id:def.id,name:def.name,x:def.cx,z:def.cz,hw:def.hw,hd:def.hd,door:{x:def.cx,z:dz},theme:'landmark'}); return dz; }
G3.register('seoul_rooms',{ build:function(G){ var root=new T.Group(); root.name='seoul_rooms'; G.scene.add(root); this._r=root; var M=T2.M, bx=T2.bx, plate=T2.plate, padRing=T2.padRing;
  function SHX(id,x,z,hw,hd){ return (window.LAYOUT&&LAYOUT.shiftXY)?LAYOUT.shiftXY(id,x,z,hw,hd):[x,z]; }
  function enter(def,sign,own){ var _p=SHX(def.id,def.cx,def.cz,def.hw,def.hd); def.cx=_p[0]; def.cz=_p[1]; var dz=door(def); if(!def.sy) padRing(root,def.cx,dz,0xffb84a,0.04); if(!own) plate(root,sign,def.name,'#a8501a',def.sy?3.4:2.6,def.sy?0.8:0.6,def.cx,def.sy||2.3,def.sy?def.sz:dz+0.2,PI); }
  /* 기존 외관에 출입구 */
  enter({id:'lotte',name:'롯데월드타워',cx:50,cz:Z0+44,hw:2.6,hd:2.6},'롯데월드타워');
  enter({id:'nseoul',name:'N서울타워',cx:-4,cz:Z0+66,hw:1.6,hd:.9},'N서울타워');
  /* 광화문 앞으로 찻길이 나면서 문만 길 건너 풀밭에 남아 있었다 → 문·바닥판·간판을 광화문 홍예문 앞으로 */ enter({id:'gyeongbok',name:'근정전 (경복궁)',cx:0,cz:Z0+120,hw:2.9,hd:.9,dz:Z0+128.55,sy:4.2,sz:Z0+128.4},'경복궁');
  enter({id:'ddp_hall',name:'DDP 전시관',cx:40,cz:Z0+78,hw:10,hd:5.5},'DDP');
  enter({id:'bukchon_hanok',name:'북촌 한옥',cx:-48,cz:Z0+78,hw:3.2,hd:2.4},'북촌 한옥');
  enter({id:'conv',name:'한강 편의점',cx:-30,cz:Z0+7,hw:1.7,hd:1.4},'한강 편의점');
  /* 새 건물 */
  function shop(id,name,cx,cz,hw,hd,wall,roof,sign){ var _p=SHX(id,cx,cz,hw,hd); cx=_p[0]; cz=_p[1]; var g=new T.Group(); root.add(g); bx(g,wall,cx,1.6,cz,hw*2,3.2,hd*2); bx(g,roof,cx,3.35,cz,hw*2+.5,.3,hd*2+.5); var f=cz-hd-.02; bx(g,0x3a3e44,cx,1.2,f,hw*2-.3,2.3,.05); [-.42,.42].forEach(function(q){ bx(g,0xb9d2dc,cx+q,1.15,f-.04,.76,2.1,.04); bx(g,0xd8dade,cx+q*.3,1.1,f-.08,.04,.5,.04); }); [-1,1].forEach(function(q){ var w0=hw-1.12, xm=cx+q*(.95+w0/2); bx(g,0xa9c4d0,xm,1.5,f-.04,w0,1.5,.04); bx(g,roof,xm,.42,f-.04,w0,.5,.04); }); plate(g,sign[0],sign[1],sign[2],hw*1.8,.8,cx,3.9,cz-hd-.1,PI); COL.box(cx,cz,hw-.05,hd-.05); enter({id:id,name:name,cx:cx,cz:cz,hw:hw,hd:hd},name,1); return g; }
  shop('myeong','명동교자',12,Z0+46,2.6,2.2,0xf0d8a8,0xc8402a,['🍜 명동교자','칼국수 · 만두','#a8321a']);
  shop('club','홍대 라이브클럽',-26,Z0+50,2.8,2.2,0x4a3a6a,0x2a1a4a,['🎹 LIVE CLUB','홍대 인디 라이브','#2a1a4a']);
  shop('metro','지하철 시청역',12,Z0+31,2.2,1.6,0x6a7a8a,0x2a9a4a,['🚇 시청역','2호선 · 타는 곳','#1a8a3a']);
  var _cp=SHX('club',-26,Z0+50,2.8,2.2); for(var i=0;i<6;i++) bx(root,i%2?0x3a2a5a:0x5a3a8a,_cp[0]+(i-2.5)*.9,4.44,_cp[1]-2.26,.3,.16,.05);
}, update:function(dt,G){ if(this._r) this._r.visible=G.state().MODE==='hub'; } });
T2.rm={room:room,link:link,skyline:skyline,need:need,grant:grant,menu:menu,res:res,QZ:QZ,B:B,ST:ST,META:META,EAT:EAT,door:door,lettersUI:lettersUI,ymd:ymd};
T2.seoulRooms={ST:ST,ids:['lotte','lotte_sky','gyeongbok','gwang_guard','nseoul','nseoul_deck','ddp_hall','ddp_media','bukchon_hanok','hanok_ondol','myeong','club','conv','metro']};
})();
