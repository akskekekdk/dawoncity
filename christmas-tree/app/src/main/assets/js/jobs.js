/* jobs.js — 🧭 운전하며 하는 일의 공용 틀 + 📦 배달·택배 일
 *  JOB: 길 안내(NAVR: 내비·지도·바닥 화살표·빛기둥), 오른쪽 위 안내판, 큰 행동 단추, 결과 화면, 저장(T2.data().jobs)
 *  시설(배달 사무소·주유소·시험장…)은 마을이 다 지어진 뒤(SOLIDFILL.done) JOB.ready(fn) 으로 세운다.
 */
(function(){
'use strict';
if(!window.THREE||!window.G3||!window.T2||!window.ACT||!window.COL) return;
var T=window.THREE, PI=Math.PI, COL=window.COL, J=window.JOB={cur:null,built:false,q:[]};
function clamp(v,a,b){ return v<a?a:v>b?b:v; } function wrap(a){ while(a>PI)a-=PI*2; while(a<-PI)a+=PI*2; return a; }
function gh(x,z){ return window.GH?GH(x,z):0; } J.clamp=clamp; J.wrap=wrap; J.gh=gh;
J.toast=function(t){ try{ showToast(t); }catch(e){} };
J.data=function(k,def){ var D=T2.data(); D.jobs=D.jobs||{}; if(!D.jobs[k]) D.jobs[k]=def||{}; return D.jobs[k]; };
J.save=function(){ T2.persist(); };
J.ready=function(f){ if(J.built) f(G3); else J.q.push(f); };

/* ── 지금 타고 있는 것 ── */
J.veh=function(){ if(window.CAR&&CAR.driving) return CAR; var R=window.TRAFFIC&&TRAFFIC.riding&&TRAFFIC.cur; return R||null; };
J.me=function(){ var v=J.veh(), P=T2.player(); return v?{x:v.x,z:v.z,h:v.h,v:Math.abs(v.speed||0),car:1}:{x:P.px,z:P.pz,h:null,v:Math.hypot(P.vx||0,P.vz||0),car:0}; };

/* ── 화면: 안내판 + 단추 ── */
var css=document.createElement('style'); css.textContent='#jobHud{position:fixed;z-index:58;display:none;right:calc(env(safe-area-inset-right,0px) + 10px);top:calc(env(safe-area-inset-top,0px) + 112px);width:max-content;max-width:min(46vw,250px);box-sizing:border-box;background:rgba(20,30,50,.82);color:#fff;border-radius:16px;padding:7px 12px 8px;font:800 13px/1.35 "Noto Sans KR",system-ui,sans-serif}#jobHud .s{font-weight:600;font-size:12px;opacity:.92}#jobHud .b{height:5px;border-radius:3px;background:rgba(255,255,255,.25);margin-top:5px;overflow:hidden}#jobHud .b i{display:block;height:100%;width:0;background:#7ad0ff}#jobHud .a{display:inline-block;width:18px;height:18px;margin-right:5px;vertical-align:-3px}#jobHud button{margin-top:5px;border:0;border-radius:10px;background:rgba(255,255,255,.18);color:#fff;font:700 12px "Noto Sans KR",system-ui;padding:6px 10px;min-height:32px}'
 +'#jobBtn{position:fixed;z-index:59;display:none;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 176px);border:3px solid #fff;border-radius:26px;background:#ff8a3a;color:#fff;font:900 17px "Noto Sans KR",system-ui,sans-serif;padding:12px 20px;min-height:52px;box-shadow:0 5px 16px rgba(0,0,0,.35);white-space:nowrap}#jobBtn:active{transform:translateX(-50%) scale(.95)}'
 +'@media (orientation:landscape){#jobHud{top:calc(env(safe-area-inset-top,0px) + 58px);max-width:min(30vw,250px)}#jobBtn{bottom:calc(env(safe-area-inset-bottom,0px) + 78px)}}'
 +'body.job #bldName,body.job #rideHud,body.job #t2chip{display:none!important}'; document.head.appendChild(css);
var hud=null, hT=null, hS=null, hB=null, hA=null, hX=null, btn=null, btnF=null, btnK='';
function mk(){ if(hud||!document.body) return; hud=document.createElement('div'); hud.id='jobHud'; hud.innerHTML='<div class="t"><svg class="a" viewBox="-10 -10 20 20"><path d="M0-9 7 8 0 4-7 8Z" fill="#ffd24a"/></svg><span></span></div><div class="s"></div><div class="b"><i></i></div><button>그만하기</button>'; document.body.appendChild(hud);
  hA=hud.querySelector('svg'); hT=hud.querySelector('.t span'); hS=hud.querySelector('.s'); hB=hud.querySelector('.b i'); hX=hud.querySelector('button'); hX.onclick=function(e){ e.stopPropagation(); if(J.cur&&J.cur.quit) J.cur.quit(); };
  btn=document.createElement('button'); btn.id='jobBtn'; document.body.appendChild(btn); btn.addEventListener('click',function(e){ e.stopPropagation(); if(btnF) btnF(); });
  [hud,btn].forEach(function(o){ ['pointerdown','touchstart','mousedown'].forEach(function(n){ o.addEventListener(n,function(e){ e.stopPropagation(); },{passive:true}); }); }); }
J.hud=function(t,s,f,col){ mk(); if(!hud) return; hud.style.display=t&&!T2.anyModal()?'block':'none'; document.body.classList.toggle('job',!!t); if(!t) return; if(hT.textContent!==t) hT.textContent=t; if(hS.textContent!==(s||'')) hS.textContent=s||''; hB.parentNode.style.display=f==null?'none':'block'; if(f!=null){ hB.style.width=Math.round(clamp(f,0,1)*100)+'%'; hB.style.background=col||'#7ad0ff'; } hX.style.display=J.cur&&J.cur.quit?'':'none'; };
J.btn=function(t,f){ mk(); if(!btn) return; var k=t||''; btnF=f||null; if(T2.anyModal()) k=''; if(k===btnK) return; btnK=k; btn.style.display=k?'block':'none'; if(k) btn.textContent=k; };

/* ── 길 안내 ── */
var rec=0, col=null, ch=[], ring=null, G0=null;
function trimPts(p){ var o=[p[0]]; for(var i=1;i<p.length;i++) if(Math.hypot(p[i][0]-o[o.length-1][0],p[i][1]-o[o.length-1][1])>.3||i===p.length-1) o.push(p[i]); return o; }
function best(TR,A,B){ var a=TR.roadPath(A,B), b; B.dir=-B.dir; b=TR.roadPath(A,B); B.dir=-B.dir; return !a?b:!b?a:J.len(b)<J.len(a)-25?b:a; }   // 길 건너편에 서도 되면 더 짧은 쪽
J.route=function(x0,z0,h0,x1,z1){ var TR=window.TRAFFIC; if(!TR||!TR.roadPath) return null; var A=TR.nearestRoad(x0,z0,h0,90), B=TR.nearestRoad(x1,z1,null,90); if(!A||!B) return null; var p=null; try{ p=best(TR,A,B); if(h0==null){ A.dir=-A.dir; var p2=best(TR,A,B); if(p2&&(!p||J.len(p2)<J.len(p))) p=p2; } }catch(e){} if(!p||!p.length) return null; return trimPts([[x0,z0]].concat(p,[[x1,z1]])); };
J.len=function(p,i){ var L=0; for(i=(i||0)+1;i<p.length;i++) L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]); return L; };
J.nav=function(x,z,label,pts){ var m=J.me(); window.NAVR={x:x,z:z,label:label||'',pts:pts||J.route(m.x,m.z,m.h,x,z)||[[m.x,m.z],[x,z]],i:0,fix:!!pts,off:0}; NAVR.L0=J.len(NAVR.pts); return NAVR; };
J.navOff=function(){ window.NAVR=null; if(col) col.visible=false; ch.forEach(function(c){ c.visible=false; }); };
function mk3(){ if(col) return; G0=new T.Group(); G0.name='act_job_nav'; G3.scene.add(G0); var bm=G3.curveMat(new T.MeshBasicMaterial({color:0x4ab0ff,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide})); col=new T.Mesh(new T.CylinderGeometry(1.5,1.5,16,20,1,true),bm); col.position.y=8; G0.add(col);
  var s=new T.Shape(); s.moveTo(0,.62); s.lineTo(.62,-.1); s.lineTo(.62,-.5); s.lineTo(0,.2); s.lineTo(-.62,-.5); s.lineTo(-.62,-.1); s.closePath(); var g=new T.ShapeGeometry(s); g.rotateX(-PI/2); g.rotateY(PI); var m=G3.curveMat(new T.MeshBasicMaterial({color:0x39a0ff,transparent:true,opacity:.85,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-40,polygonOffsetUnits:-40})); for(var i=0;i<14;i++){ var c=new T.Mesh(g,m); c.visible=false; c.renderOrder=3; G0.add(c); ch.push(c); } }
function navStep(dt){ var N=window.NAVR; if(!N||!J.cur){ if(col&&col.visible) J.navOff(); return; } mk3(); var m=J.me(), p=N.pts, bd=1e9, bi=N.i; for(var i=Math.max(0,N.i-2);i<Math.min(p.length-1,N.i+40);i++){ var a=p[i], b=p[i+1], dx=b[0]-a[0], dz=b[1]-a[1], u=clamp(((m.x-a[0])*dx+(m.z-a[1])*dz)/(dx*dx+dz*dz||1),0,1), d=Math.hypot(m.x-a[0]-dx*u,m.z-a[1]-dz*u); if(d<bd-.01){ bd=d; bi=u>.5||d<1?i+1:i; } }
  N.i=Math.min(bi,p.length-1); rec-=dt; if(bd>13&&rec<=0){ N.off+=dt; if(N.off>1.2){ N.off=0; rec=3; if(!N.fix){ var q=J.route(m.x,m.z,m.h,N.x,N.z); if(q){ N.pts=q; N.i=0; } } } } else if(bd<13) N.off=0;
  N.left=Math.hypot(p[N.i][0]-m.x,p[N.i][1]-m.z)+J.len(p,N.i); N.dev=bd; col.visible=true; col.position.set(N.x,gh(N.x,N.z)+8,N.z); col.material.opacity=.24+.1*Math.sin(performance.now()/260);
  /* 바닥 화살표: 앞쪽 4m 마다 */ var ph=(performance.now()/350)%4, want=3+ph, k=0, L=0, px=m.x, pz=m.z; for(i=N.i;i<p.length&&k<ch.length;i++){ var sx=p[i][0]-px, sz=p[i][1]-pz, sl=Math.hypot(sx,sz); if(sl<.01) continue; while(L+sl>=want&&k<ch.length){ var f=(want-L)/sl, X=px+sx*f, Z=pz+sz*f, c=ch[k++]; c.visible=true; c.position.set(X,gh(X,Z)+.1,Z); c.rotation.y=Math.atan2(sx,sz); want+=4; } L+=sl; px=p[i][0]; pz=p[i][1]; } for(;k<ch.length;k++) ch[k].visible=false;
  /* 안내판 화살표 */ var t=p[Math.min(p.length-1,N.i+2)], an=Math.atan2(t[0]-m.x,t[1]-m.z), ref=m.h!=null&&window.FPV&&FPV.on?m.h:0; if(hA) hA.style.transform='rotate('+Math.round(-wrap(an-ref)*180/PI)+'deg)'; }

/* ── 결과(탑승 상태를 건드리지 않는다) ── */
J.pay=function(id,bells){ var s=ACT.save(), r=ACT.payRate(id), n=Math.round(bells*r); s.day.n[id]=(s.day.n[id]||0)+1; s.runs[id]=(s.runs[id]||0)+1; ACT.persist(); try{ if(n>0) T2.ac.api.gain(n); }catch(e){} return {n:n,r:r}; };
J.finish=function(def,r){ var L=(r.lines||[]).slice(); if(r.bells){ var p=J.pay(def.id,r.bells); if(p.n>0) L.push('🪙 벨 +'+p.n+(p.r<1?' (오늘 많이 했어요 · 30%)':'')); } if(r.ok!==false&&def.stamp&&T2.stamp(def.stamp[0])) L.push('🎫 새 도장: '+def.stamp[1]+' '+def.stamp[2]); ACT.sfx2(r.ok===false?'fail':'fan'); J.end(); setTimeout(function(){ ACT.result(def,r,L); },300); };
J.begin=function(o){ if(J.cur&&J.cur!==o) J.end(); J.cur=o; ACT.audioPrime(); try{ if(window.CAR&&!CAR.driving) setCarUI(); }catch(e){} };
J.end=function(){ var c=J.cur; J.cur=null; J.navOff(); J.hud(null); J.btn(null); if(c&&c.clean) try{ c.clean(); }catch(e){} };
J.busy=function(){ if(J.cur){ J.toast('지금 하는 일('+J.cur.name+')을 먼저 끝내 주세요'); return true; } return false; };

/* ── 시설 바닥·간판 ── */
J.root=function(n){ return ACT.root(n); };
J.pad=function(g,x,z,w,d,c){ var y=-9; for(var i=-2;i<3;i++) for(var j=-2;j<3;j++) y=Math.max(y,gh(x+w*i/4,z+d*j/4)); var m=new T.Mesh(new T.BoxGeometry(w,.3,d),ACT.M(c||0x8a8f96,{roughness:.95})); m.position.set(x,y-.1,z); m.receiveShadow=true; g.add(m); return y+.05; };
J.line=function(g,x,z,w,d,y,c){ var m=new T.Mesh(new T.PlaneGeometry(w,d),ACT.M(c||0xffffff,{roughness:.8})); m.rotation.x=-PI/2; m.position.set(x,y+.012,z); g.add(m); return m; };
J.sign=function(g,text,sub,bg,x,y,z,w,h,ry){ var cv=document.createElement('canvas'); cv.width=512; cv.height=Math.round(512*h/w); var c=cv.getContext('2d'); c.fillStyle=bg; c.fillRect(0,0,512,cv.height); c.fillStyle='#fff'; c.textAlign='center'; c.textBaseline='middle'; var fs=cv.height*(sub?.44:.56); c.font='900 '+fs+'px "Noto Sans KR",sans-serif'; while(c.measureText(text).width>480&&fs>10){ fs-=2; c.font='900 '+fs+'px "Noto Sans KR",sans-serif'; } c.fillText(text,256,cv.height*(sub?.36:.52)); if(sub){ fs=cv.height*.22; c.font='700 '+fs+'px "Noto Sans KR",sans-serif'; while(c.measureText(sub).width>480&&fs>8){ fs-=1; c.font='700 '+fs+'px "Noto Sans KR",sans-serif'; } c.fillText(sub,256,cv.height*.76); } var t=new T.CanvasTexture(cv); if(T.sRGBEncoding) t.encoding=T.sRGBEncoding; var m=new T.Mesh(new T.PlaneGeometry(w,h),G3.curveMat(new T.MeshBasicMaterial({map:t}))); m.position.set(x,y,z); m.rotation.y=ry||0; g.add(m); return m; };
/* 시설과 찻길을 잇는 진입로(땅 높이를 따라간다) */ J.drive=function(g,x0,z0,x1,z1,w){ var L=Math.hypot(x1-x0,z1-z0), n=Math.ceil(L/.8), ge=new T.PlaneGeometry(w,L,6,n), p=ge.attributes.position, ux=(x1-x0)/L, uz=(z1-z0)/L; for(var i=0;i<p.count;i++){ var a=p.getX(i), t=p.getY(i)+L/2, X=x0+ux*t-uz*a, Z=z0+uz*t+ux*a; p.setXYZ(i,X,gh(X,Z)+.055,Z); } ge.computeVertexNormals(); var m=new T.Mesh(ge,ACT.M(0x7c8288,{roughness:.95,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6})); m.receiveShadow=true; g.add(m); return m; };
/* 밋밋한 벽 꾸미기: 창(밤에 불이 켜지는 색)·뒷문·실외기·홈통·걸레받이. nx,nz=바깥 방향, L=벽 길이, H=높이 */ J.wall=function(g,x,y,z,nx,nz,L,H,o){ o=o||{}; var ry=Math.atan2(nx,nz), q=new T.Group(); q.position.set(x,y,z); q.rotation.y=ry; g.add(q); ACT.bx(q,0x8f8a80,0,.12,.03,L,.24,.06); var n=o.win==null?Math.max(1,Math.round(L/2)):o.win, i; for(i=0;i<n;i++){ var X=-L/2+L*(i+.5)/n; if(o.door!=null&&Math.abs(X-o.door)<1) continue; ACT.bx(q,0xffffff,X,H*.6,.025,1.06,.82,.05); ACT.bx(q,0x7f9fb0,X,H*.6,.05,.94,.7,.03); ACT.bx(q,0xffffff,X,H*.6,.07,.04,.7,.02); ACT.bx(q,0xd8d2c6,X,H*.6-.45,.08,1.14,.06,.14); }
  if(o.door!=null){ ACT.bx(q,0x5a6670,o.door,1.02,.035,.9,2.04,.07); ACT.sp(q,0xd8dde2,o.door+.33,1,.09,.04); ACT.bx(q,0x3c4650,o.door,2.2,.3,1.2,.06,.6); } if(o.ac!=null){ ACT.bx(q,0xe8eaec,o.ac,.42,.24,.8,.62,.34); ACT.cy(q,0x50565c,o.ac-.12,.42,.415,.23,.23,.02,18).rotation.x=PI/2; ACT.cy(q,0xd8d8d4,o.ac+.5,H*.5,.05,.03,.03,H*.8,6); } ACT.cy(q,0xb8bcc0,L/2-.12,H/2,.06,.05,.05,H,8); return q; };
/* 앞뒤 양면 간판 */ J.sign2=function(g,t,s,bg,x,y,z,w,h,ry){ ry=ry||0; var a=J.sign(g,t,s,bg,x+Math.sin(ry)*.06,y,z+Math.cos(ry)*.06,w,h,ry); J.sign(g,t,s,bg,x-Math.sin(ry)*.06,y,z-Math.cos(ry)*.06,w,h,ry+PI); var b=ACT.bx(g,0x2a2e36,x,y,z,w+.1,h+.1,.1); b.rotation.y=ry; return a; };
G3.register('jobs',{build:function(){},update:function(dt,G){ dt=Math.min(dt||.016,.1); if(!J.built){ if(!ACT.ready||!(window.SOLIDFILL?SOLIDFILL.done||SOLIDFILL.bad:(window.GROUNDFIX&&GROUNDFIX.done))||!window.BUS||!BUS.ready) return; J.built=true; J.q.forEach(function(f){ try{ f(G3); }catch(e){ console.warn('[jobs]',e); } }); J.q=[]; return; }
  var hub=G3.state().MODE==='hub'; if(!hub){ if(J.cur) J.hud(null), J.btn(null); return; } if(J.steps) J.steps.forEach(function(f){ try{ f(dt); }catch(e){ if(!f._w){ f._w=1; console.warn('[jobs] step',e); } } }); var c=J.cur; if(c&&c.step) try{ c.step(dt); }catch(e){ console.warn('[jobs]',c.name,e); J.end(); } navStep(dt); if(!J.cur&&!J.zoneBtn) J.btn(null); }});
J.steps=[];

/* ═══════════ 📦 배달·택배 ═══════════ */
var SITE={x:85,z:124}, DEF=null, CT=null, CARGO=[
 ['택배','📦',['책 상자','겨울 이불','운동화','화분 받침','크리스마스 장식','고양이 사료','보드게임','커튼'],'par'],
 ['음식 배달','🍲',['김치찌개','치킨 한 마리','마라탕','잔치국수','떡볶이 세트','피자 라지','따끈한 붕어빵'],'hot'],
 ['깨지기 쉬운 물건','🏺',['백자 항아리','생크림 케이크','유리 화병','달걀 두 판','수족관 어항','거울'],'frag']];
var THX=['고마워요! 마침 기다리고 있었어요.','와, 벌써 왔어요?','추운데 고생 많으셨어요. 따뜻한 차 한 잔 하고 가요!','포장이 아주 말끔하네요.','다음에도 꼭 부탁할게요!','문 앞에 두면 돼요, 감사합니다!'];
function doors(){ return (window.BLD_REG||[]).filter(function(b){ return b.name&&b.door&&isFinite(b.door.x)&&b.x>-280&&b.z>10; }); }
function pickDest(from,mn,mx,used){ var D=doors(), TR=window.TRAFFIC; for(var i=0;i<60;i++){ var b=D[Math.floor(Math.random()*D.length)], d=Math.hypot(b.door.x-from.x,b.door.z-from.z); if(d<mn||d>mx||used.indexOf(b)>=0||COL.inWater(b.door.x,b.door.z)) continue; var R=TR.nearestRoad(b.door.x,b.door.z,null,14); if(!R) continue; return b; } return null; }
/* 문에 바로 서면 안으로 들어가 버리므로 문 앞 2.4m 에 놓는다 */ function front(b){ var dx=b.door.x-b.x, dz=b.door.z-b.z, l=Math.hypot(dx,dz)||1, q=COL.resolve(b.door.x+dx/l*2.4,b.door.z+dz/l*2.4,.4); return COL.inWater(q[0],q[1])?[b.door.x,b.door.z]:q; }
function offer(k){ var c=CARGO[k], tr=0, n=c[3]==='par'?1+Math.floor(Math.random()*3):1, used=[], at=SITE, len=0, S=[]; for(var i=0;i<n;i++){ var b=pickDest(at,c[3]==='hot'?50:60,c[3]==='hot'?190:i?170:330,used); if(!b) break; var p=J.route(at.x,at.z,null,b.door.x,b.door.z); if(!p||J.len(p)>(c[3]==='hot'?330:i?300:460)){ i--; if(++tr>25) break; continue; } used.push(b); len+=J.len(p); var F=front(b); S.push({b:b,x:F[0],z:F[1],name:String(b.name),item:c[2][Math.floor(Math.random()*c[2].length)]}); at=b.door; }
  if(!S.length) return null; var lim=Math.round(len/(c[3]==='hot'?4.4:3.5)+(c[3]==='hot'?28:36)*S.length); return {k:c[3],e:c[1],t:c[0],S:S,len:len,lim:lim,pay:Math.round(26+len*.16+S.length*16+(c[3]==='par'?0:18))}; }
function lvl(n){ return n>=60?'👑 배달왕':n>=30?'🥇 베테랑 기사':n>=12?'🚚 숙련 기사':n>=4?'🛵 일반 기사':'🔰 수습 기사'; }
function open(){ if(J.busy()) return; var d=J.data('dlv',{n:0,star:0,perf:0}), O=[]; T2.modal('📦 다윤 배달·택배 사무소',function(el,api){ function draw(){ el.innerHTML=''; var h=document.createElement('div'); h.style.cssText='font-size:13px;color:#6a5a44;margin-bottom:8px;line-height:1.5'; h.innerHTML='<b>'+lvl(d.n)+'</b> · 배달 '+d.n+'번 · 별점 '+(d.n?(d.star/d.n).toFixed(1):'-')+'★<br>차·오토바이·자전거 무엇이든 타고, 파란 길을 따라가 문 앞에 멈추면 돼요.'; el.appendChild(h);
    O.forEach(function(o){ if(!o) return; var c=document.createElement('div'); c.style.cssText='background:#fff;border:2px solid #f0e2c8;border-radius:14px;padding:10px 12px;margin-bottom:8px;font-size:13px;line-height:1.5'; c.innerHTML='<b style="font-size:15px">'+o.e+' '+o.t+'</b> · '+o.S.length+'곳 · '+Math.round(o.len*3)+'m · '+T2.fmt(o.lim)+'<br>'+o.S.map(function(s){ return s.item+' → '+esc(s.name); }).join('<br>')+'<br><span style="color:#a06a2a">'+({par:'시간 안에 모두 전달',hot:'식기 전에! 온도가 남을수록 팁',frag:'부딪히거나 급하게 몰면 금이 가요'})[o.k]+'</span> · 🪙 '+o.pay+'부터'; var b=T2.btn('이 일 맡기','g',function(){ api.close(); start(o); }); b.style.cssText+='display:block;width:100%;margin:8px 0 0;min-height:44px'; c.appendChild(b); el.appendChild(c); });
    el.appendChild(T2.btn('🔄 다른 일 보기','k',function(){ roll(); draw(); })); } function roll(){ O=[0,1,2].map(offer); } roll(); draw(); }); }
function esc(s){ return String(s).replace(/[<>&]/g,''); }
function hits(){ return (window.DRIVEREAL?DRIVEREAL.hits:0)+(window.CARSOLID?CARSOLID.hits:0); }
var PM=null; function parcel(x,z,k){ if(!PM){ PM=J.root('job_parcel'); ACT.bx(PM,0xc8965a,0,.24,0,.62,.46,.46); ACT.bx(PM,0xe8d0a0,0,.24,0,.12,.47,.47); } PM.position.set(x,gh(x,z)+.02,z); PM.visible=true; PM._t=12; }
J.steps.push(function(dt){ if(PM&&PM.visible){ PM._t-=dt; if(PM._t<=0) PM.visible=false; } });
function start(o){ var S={o:o,i:0,t:o.lim,cond:100,h0:hits(),pv:0,done:[]}; var job={name:'배달',S:S,quit:function(){ J.end(); J.toast('📦 배달을 그만뒀어요. 물건은 사무소로 돌려보냈어요'); },step:step}; function go(){ var s=o.S[S.i]; J.nav(s.x,s.z,s.name); }
  function step(dt){ var s=o.S[S.i], m=J.me(), N=window.NAVR; if(T2.anyModal()){ J.hud(null); return; } S.t-=dt; var h=hits(); if(h>S.h0){ var n=h-S.h0; S.h0=h; if(o.k==='frag') S.cond-=n*18; else S.cond-=n*6; ACT.sfx('bump'); } if(m.car&&o.k==='frag'){ var a=Math.abs(m.v-S.pv)/Math.max(dt,.01); if(a>7&&S.pv>1.5) S.cond-=dt*30; } S.pv=m.v; S.cond=clamp(S.cond,0,100); var hot=clamp(S.t/o.lim*1.25,0,1);
    var d=Math.hypot(m.x-s.x,m.z-s.z), near=m.car?d<11:d<4.5; J.hud(o.e+' '+esc(s.name),(o.S.length>1?(S.i+1)+'/'+o.S.length+' · ':'')+Math.round((N&&N.left||d)*3)+'m · ⏱ '+(S.t>0?T2.fmt(S.t):'늦었어요')+(o.k==='frag'?' · 상태 '+Math.round(S.cond)+'%':o.k==='hot'?' · 온도 '+Math.round(hot*100)+'%':''),clamp(S.t/o.lim,0,1),S.t<20?'#ff6a5a':null);
    if(near&&m.v<.7) J.btn('📦 문 앞에 전달하기',function(){ J.btn(null); parcel(s.x,s.z); ACT.sfx('bell'); J.toast('💬 '+THX[Math.floor(Math.random()*THX.length)]); S.done.push(s.name); S.i++; if(S.i<o.S.length) go(); else end(); }); else J.btn(near?'🅿️ 멈춰 주세요':null,null);
    if(S.t<-90){ J.finish(DEF,{ok:false,rank:'C',title:'배달 실패',emoji:'📦',lines:['너무 늦어서 손님이 주문을 취소했어요']}); } }
  function end(){ var late=S.t<0, star=5; if(late) star-=2; else if(S.t<o.lim*.1) star-=.5; star-=(100-S.cond)/28; if(o.k==='hot'&&!late) star-=S.t/o.lim<.2?.5:0; star=clamp(Math.round(star*2)/2,1,5); var lic=J.data('lic').pass, clean=window.CARCARE&&CAR===window.CAR0&&CARCARE.dirt()<.2, tip=star>=4.5?.3:star>=4?.12:0, b=o.pay*(star/5)*(1+tip+(lic?.1:0)+(clean?.05:0)), D=J.data('dlv',{n:0,star:0,perf:0}); D.n++; D.star+=star; if(star>=5) D.perf++; J.save();
    J.finish(DEF,{title:'배달 완료',emoji:o.e,rank:star>=5?'S':star>=4?'A':star>=3?'B':'C',scoreText:'★'.repeat(Math.floor(star))+(star%1?'☆':'')+' '+star,score:star,lines:['📍 '+S.done.map(esc).join(' → '),late?'⏱ '+T2.fmt(-S.t)+' 늦었어요':'⏱ '+T2.fmt(S.t)+' 남기고 도착',o.k==='frag'?'🏺 물건 상태 '+Math.round(S.cond)+'%':'📦 물건 상태 '+Math.round(S.cond)+'%'].concat(tip?['💝 팁 '+Math.round(tip*100)+'%']:[],lic?['🪪 면허 소지 수당 10%']:[],clean?['✨ 깨끗한 차 5%']:[],[lvl(D.n)+' · 배달 '+D.n+'번째']),bells:Math.round(b)}); }
  J.begin(job); go(); J.toast(o.e+' 물건을 실었어요! 파란 길을 따라가세요'); if(!J.veh()) setTimeout(function(){ J.toast('🚗 가까운 차·오토바이·자전거를 타면 빨라요'); },2600); J._dlv=job; return job; }
J.dlv={offer:offer,start:start,open:open,SITE:SITE};
DEF=ACT.define({id:'jobdlv',emoji:'📦',name:'배달·택배 일',kind:'job',stamp:['job_dlv','📦','첫 배달','배달·택배 일을 한 번 끝내기'],start:function(){ setTimeout(open,0); return false; }});
J.ready(function(){ var g=J.root('job_dlv'), x=SITE.x, z=SITE.z, y=J.pad(g,x,z,9.6,8.6,0x9aa0a6);
  J.drive(g,x+4.6,z-2.5,x+11.6,z-2.5,4.4);
  /* 사무소: 앞이 트인 창고 */ ACT.bx(g,0xf2efe6,x-2.6,y+1.5,z+2.2,.2,3,4); ACT.bx(g,0xf2efe6,x+2.6,y+1.5,z+2.2,.2,3,4); ACT.bx(g,0xe6e0d2,x,y+1.5,z+4.1,5.4,3,.2); ACT.bx(g,0x2f6fb5,x,y+3.1,z+2,6,.22,4.8); ACT.bx(g,0x7a5232,x,y+.5,z+.9,3.4,1,.6); ACT.bx(g,0xa87848,x,y+1.03,z+.9,3.6,.08,.75); J.sign2(g,'다윤 택배','배달 기사 모집 · 언제나 환영','#2f6fb5',x,y+3.75,z-.3,4.6,1.05,0);
  J.wall(g,x,y,z+4.2,0,1,5.4,3,{door:1.3,ac:-2}); J.wall(g,x-2.7,y,z+2.2,-1,0,4,3); J.wall(g,x+2.7,y,z+2.2,1,0,4,3);
  [[-1.9,3.3,.7],[-1.1,3.4,.55],[-1.5,3.35,.5,.75],[1.6,3.2,.8],[1.9,3.4,.45,.82],[.4,3.5,.6]].forEach(function(b){ ACT.bx(g,0xc8965a,x+b[0],y+(b[3]||0)+b[2]/2,z+b[1],b[2],b[2],b[2]); ACT.bx(g,0xe8d0a0,x+b[0],y+(b[3]||0)+b[2]/2,z+b[1],b[2]*.2,b[2]+.01,b[2]+.01); });
  /* 배달 트럭 */ (function(){ var t=new T.Group(); t.position.set(x-3.3,y,z-2.4); g.add(t); ACT.bx(t,0xffffff,0,1.05,-.5,1.5,1.5,2.4); ACT.bx(t,0x2f6fb5,0,.85,1.15,1.45,1.1,.9); ACT.bx(t,0x22303e,0,1.15,1.62,1.2,.45,.04); [[-.7,-1.2],[.7,-1.2],[-.7,1.1],[.7,1.1]].forEach(function(w){ var c=ACT.cy(t,0x222226,w[0],.3,w[1],.3,.3,.2,14); c.rotation.z=PI/2; }); J.sign(t,'다윤 택배','','#2f6fb5',.76,1.2,-.5,1.9,.6,PI/2); J.sign(t,'다윤 택배','','#2f6fb5',-.76,1.2,-.5,1.9,.6,-PI/2); })();
  COL.box(x-2.6,z+2.2,.12,2); COL.box(x+2.6,z+2.2,.12,2); COL.box(x,z+4.1,2.7,.12); COL.box(x,z+.9,1.75,.35); COL.box(x-1.5,z+3.35,.8,.4); COL.box(x+1.6,z+3.35,.75,.5); COL.box(x-3.3,z-2.2,.8,1.8);
  ACT.stop(DEF,x,z-.9,'📦 배달·택배 일 하기',0,{r:2.2,res:7}); });
})();
