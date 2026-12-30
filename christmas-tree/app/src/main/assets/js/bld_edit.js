/* bld_edit.js — 🏗️ 건축 관리: 폐쇄 · 입구 막기 · 증축(층/폭/깊이/시설) · 변경(이름·색·종류·테마) · 철거/재건 · 신축
 *  - 건물 팩토리(bld_kit) 건물 전부가 대상. 원본 마을의 고정 건물은 이름·폐쇄만 가능(외관은 이미 월드에 구워져 있음).
 *  - 수정 내용은 localStorage 'bedit1' 에 저장 → 다시 켜도 유지.
 */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.T2.bld||!window.T2.bld.root||!window.T2.cg) return;
var T2=window.T2, T=T2.T, PI=Math.PI, COL=T2.COL, CG=T2.cg, AX=T2.ac.api, toast=T2.toast, bx=T2.bx, plate=T2.plate, BL=T2.bld, DEFS=BL.defs, KEY='bedit1';
var SAVE={ov:{},nw:[]}; try{ var raw=localStorage.getItem(KEY); if(raw) SAVE=Object.assign(SAVE,JSON.parse(raw)); }catch(e){}
function persist(){ try{ localStorage.setItem(KEY,JSON.stringify(SAVE)); }catch(e){} }
function S(k,e,l,o){ return Object.assign({k:k,e:e,l:l},o||{}); }
function R(title,e,rounds,o){ return Object.assign({title:title,emoji:e,rounds:rounds,w:.24,speed:.002},o||{}); }
var TN={shop:'🛍️ 상점',restaurant:'🍜 식당',chicken:'🍗 통닭집',hall:'🏯 전각',museum:'🏛️ 박물관',arcade:'🕹️ 오락실',bowling:'🎳 볼링장',karaoke:'🎤 노래방',cinema:'🎬 영화관',library:'📚 도서관',cafe:'☕ 카페',sauna:'♨️ 찜질방',pcbang:'🖥️ PC방',workshop:'🔨 공방',market:'🧺 시장',escape:'🔐 방탈출',tea:'🍵 찻집',archery:'🏹 활터'};
var STY={modern:'모던',hanok:'한옥',canal:'운하 하우스',cube:'큐브'};
var WALLS=[0xe8dcc8,0xf6e8e0,0xfff0c8,0xdce8f4,0xd8ecd0,0xf0d0d8,0xe8d0b0,0xc8785a,0x8a5a3a,0x6a7a9a,0x3a3a4a,0xf4f4f8], ROOFS=[0xc86a4a,0xd8302a,0xe8a030,0x4a8a4a,0x2a6ac8,0x6a4a8a,0x3a3a42,0x8a5a38];
function hex(c){ return '#'+('000000'+c.toString(16)).slice(-6); }
/* ── 시설(내부 활동) 목록 ── */
var FAC={
 eat:{n:'🍽️ 식당 메뉴',mk:function(){ return S('eat','🍽️','주문하기',{title:'우리 가게 메뉴',emoji:'🍽️',sub:'직접 만든 가게',menu:[['오늘의 메뉴','🍱',200,'든든해요',['forage',15]],['달콤 디저트','🍰',150,'후식',['sweet',15]],['시원한 음료','🥤',100,'갈증 해소',['calm',10]]]}); }},
 darts:{n:'🎯 다트',mk:function(){ return S('darts','🎯','다트',{title:'다트'}); }},
 bowling:{n:'🎳 볼링 레인',mk:function(){ return S('bowling','🎳','볼링',{title:'볼링'}); }},
 claw:{n:'🧸 인형뽑기',mk:function(){ return S('claw','🧸','인형뽑기',{title:'인형뽑기'}); }},
 whack:{n:'🔨 두더지 잡기',mk:function(){ return S('whack','🔨','두더지 잡기',{title:'두더지 잡기',e:'🔨',cfg:{title:'두더지 잡기',emoji:'🔨',bombs:true,secs:20}}); }},
 sing:{n:'🎤 노래 연습',mk:function(){ return S('rhythm','🎤','노래 연습',{cfg:{title:'노래 연습',emoji:'🎤',secs:18,gap:.5,speed:200,bg:'#2a1a4a'},b:420}); }},
 watch:{n:'🎬 영상 감상',mk:function(){ return S('watch','🎬','영상 감상',{title:'영상 감상',e:'🎬',b:150,frames:[['🎬','불이 꺼지고…'],['🍿','팝콘을 한 줌'],['😮','숨 막히는 장면'],['👏','엔딩 크레딧']]}); }},
 rest:{n:'♨️ 휴식 공간',mk:function(){ return S('rest','🛋️','쉬어가기',{title:'휴식',e:'🛋️',b:100,buff:['calm',20],frames:[['🛋️','푹신한 의자에 앉아요'],['☕','따뜻한 차 한 잔'],['😌','마음이 편안해져요']]}); }},
 quiz:{n:'❓ 퀴즈',mk:function(){ return S('quiz','❓','퀴즈',{title:'상식 퀴즈',bank:'seoul',e:'❓'}); }},
 cards:{n:'🃏 카드 짝맞추기',mk:function(){ return S('cards','🃏','카드 짝맞추기',{title:'카드 짝맞추기',e:'🃏',pairs:['🍎','🍋','🍇','🍓','🍑','🥝']}); }},
 craft:{n:'🛠️ 만들기 체험',mk:function(){ return S('rounds','🛠️','만들기',{cfg:R('만들기 체험','🛠️',4,{w:.22,speed:.0022,btn:'🔨 쾅!',bg:'#e8d8b0'}),b:90,g:60}); }}
};
var DEF_ST={ shop:['craft','quiz'], restaurant:['eat','cards'], chicken:['eat','whack'], hall:['quiz','watch'], museum:['quiz','watch'], arcade:['whack','claw','darts'], bowling:['bowling','eat'], karaoke:['sing','eat'], cinema:['watch','eat'], library:['quiz','cards'], cafe:['eat','rest'], sauna:['rest','eat'], pcbang:['cards','eat'], workshop:['craft','quiz'], market:['eat','whack'], escape:['quiz','cards'], tea:['eat','rest'], archery:['darts','quiz'] };
/* 시설 선택기: 분류 탭(가로 스크롤) + 한 번에 한 분류만 세로 스크롤 목록으로 보여 준다 (시설이 50개 가까이 늘어도 화면을 넘치지 않음) */
function facPicker(mkBtn){ var GR=(T2.bld.edit&&T2.bld.edit.FACG)||['기본']; var DEF=GR[0]; var groups={}; Object.keys(FAC).forEach(function(k){ var g=FAC[k].g||DEF; (groups[g]=groups[g]||[]).push(k); }); var names=GR.filter(function(g){ return groups[g]; }); Object.keys(groups).forEach(function(g){ if(names.indexOf(g)<0) names.push(g); }); var cur=names[0];
  var wrap=h('div','border:2px solid #f0e2c8;border-radius:12px;background:#fffaf0;margin:3px 0;overflow:hidden'), tabs=h('div','display:flex;gap:5px;overflow-x:auto;padding:6px;border-bottom:2px solid #f0e2c8;-webkit-overflow-scrolling:touch'), body=h('div','max-height:176px;overflow-y:auto;padding:6px;display:flex;flex-wrap:wrap;gap:5px;align-content:flex-start;-webkit-overflow-scrolling:touch'); wrap.appendChild(tabs); wrap.appendChild(body);
  function draw(){ tabs.innerHTML=''; names.forEach(function(g){ var b=T2.btn(g+' '+groups[g].length,g===cur?'g':'k',function(){ cur=g; draw(); }); b.style.cssText+=';white-space:nowrap;flex:0 0 auto;min-height:44px'; tabs.appendChild(b); }); body.innerHTML=''; groups[cur].forEach(function(k){ var b=mkBtn(k); b.style.minHeight='44px'; body.appendChild(b); }); }
  draw(); return wrap; }
function stFor(theme,xf){ var out=(DEF_ST[theme]||['quiz']).map(function(k){ return FAC[k].mk(); }); (xf||[]).forEach(function(k){ if(FAC[k]) out.push(FAC[k].mk()); }); return out.slice(0,6); }
/* ── 유틸 ── */
function byId(id){ for(var i=0;i<DEFS.length;i++) if(DEFS[i].id===id) return DEFS[i]; return null; }
function A(){ return AX.A(); }
function pay(n){ if(A().bells<n){ toast('벨이 부족해요 🔔 '+n+' 필요'); return false; } if(n) AX.gain(-n); return true; }
function dist(d){ var P=T2.player(); return Math.hypot(P.px-d.x,P.pz-d.z); }
function editable(d){ return !d.exists&&!d.interior; }
function baseOf(d){ if(!d._base) d._base={x:d.x,z:d.z,hw:d.hw,hd:d.hd,wall:d.wall,roof:d.roof,name:d.name,theme:d.theme,style:d.style,st:d.st,floors:d.floors||0}; return d._base; }
function ovOf(id){ return SAVE.ov[id]||(SAVE.ov[id]={}); }
/* ── 건물 방향(_yaw: 길 쪽을 보도록 돌려진 각도) ── 모형은 정면이 -z 인 상태로 짓고 건물 가운데를 축으로 돌린다 */
function eff(d,hw,hd){ hw=hw==null?d.hw:hw; hd=hd==null?d.hd:hd; return d._sw?[hd,hw]:[hw,hd]; }
function turn(d,x,z){ var c=Math.cos(d._yaw||0), s=Math.sin(d._yaw||0), a=x-d.x, b=z-d.z; return [d.x+a*c+b*s,d.z-a*s+b*c]; }
function spin(g,d){ var th=d._yaw||0; if(Math.abs(th)<1e-6) return g; var p=turn(d,0,0); g.rotation.y=th; g.position.set(p[0],0,p[1]); return g; }
function doorLocal(d){ return d.door?d.door:[d.x+(d.dox||0)*d.hw*.55,d.z-d.hd-.75]; }
function doorXZ(d){ return d.door?d.door:turn(d,d.x+(d.dox||0)*d.hw*.55,d.z-d.hd-.75); }
/* ── 폐쇄 · 봉쇄 표시 ── */
function clearX(d){ if(d._xg&&d._xg.parent) d._xg.parent.remove(d._xg); d._xg=null; if(d._xsol) d._xsol.dead=true; d._xsol=null; }
function drawX(d){ clearX(d); if(d.gone||!d._door) return; var root=BL.root(), g=new T.Group(); root.add(g); var tn=!d.door&&!d.exists&&!d.interior, dl=tn?doorLocal(d):[d._door.x,d._door.z], dx=dl[0], dz=dl[1];
  if(d.closed||d.sealed){ plate(g,'🚧 '+(d.sealed?'출입 금지':'폐쇄 중'),d.name,d.sealed?'#8a2a2a':'#c8602a',2.4,.5,dx,2.9,dz-.1,PI); }
  if(d.sealed){ [0,1,2].forEach(function(i){ bx(g,i%2?0xf0d040:0x2a2a30,dx,.4+i*.4,dz-.9,3.0,.18,.14,0,(i-1)*.12); }); bx(g,0x6a4a30,dx-1.5,.7,dz-.9,.18,1.4,.18); bx(g,0x6a4a30,dx+1.5,.7,dz-.9,.18,1.4,.18); var bc=tn?turn(d,dx,dz-.9):[dx,dz-.9]; d._xsol=tn&&d._sw?COL.box(bc[0],bc[1],.3,1.6):COL.box(bc[0],bc[1],1.6,.3); }
  if(tn) spin(g,d); d._xg=g; }
function setDoorState(d){ if(d._door){ d._door.closed=!!(d.closed||d.sealed); d._door.dead=!!d.gone; } drawX(d); }
/* ── 외관 다시 짓기 ── */
/* 모형에서 몸이 부딪히는 높이(0.35~1.25m)에 있는 부분을 0.25m 칸으로 잰다 → 계단·울타리·나무 기둥도 막고, 헐면 같이 없앤다 */
function cells(g){ var out=new Set(), A=[new T.Vector3(),new T.Vector3(),new T.Vector3()]; if(!g) return out; g.updateMatrixWorld(true); g.traverse(function(o){ if(!o.isMesh||!o.visible||o.isInstancedMesh||!o.geometry||!o.geometry.attributes.position||o.material&&o.material.transparent&&o.material.opacity<.3) return; var p=o.geometry.attributes.position, ix=o.geometry.index&&o.geometry.index.array, n=ix?ix.length:p.count; for(var i=0;i+2<n;i+=3){ for(var k=0;k<3;k++) A[k].fromBufferAttribute(p,ix?ix[i+k]:i+k).applyMatrix4(o.matrixWorld); if(Math.max(A[0].y,A[1].y,A[2].y)<.35||Math.min(A[0].y,A[1].y,A[2].y)>1.25) continue; var L=Math.max(A[0].distanceTo(A[1]),A[0].distanceTo(A[2]),A[1].distanceTo(A[2])), N=Math.min(60,Math.max(1,Math.ceil(L/.2))); for(var u=0;u<=N;u++) for(var w=0;w<=N-u;w++){ var a=u/N, b=w/N, y=A[0].y+(A[1].y-A[0].y)*a+(A[2].y-A[0].y)*b; if(y<.35||y>1.25) continue; out.add(Math.floor((A[0].x+(A[1].x-A[0].x)*a+(A[2].x-A[0].x)*b)*4)+','+Math.floor((A[0].z+(A[1].z-A[0].z)*a+(A[2].z-A[0].z)*b)*4)); } } }); return out; }
function dropParts(d){ (d._ps||[]).forEach(function(q){ q.dead=true; }); d._ps=null; if(d._pc||!COL._at) return; d._pc=1; /* 처음 헐 때: 마을 충돌 지도에 들어 있던 이 건물의 부속 칸 */ var e=eff(d); cells(d._g).forEach(function(k){ var q=k.split(','), x=(+q[0]+.5)/4, z=(+q[1]+.5)/4; COL._at(x,z,.02).forEach(function(s){ if(s!==d._sol&&(s.t===0?s.r<.8:Math.min(s.hw,s.hd)<.3&&Math.max(s.hw,s.hd)<3)) s.dead=true; }); });
  for(var gx=-e[0];gx<=e[0];gx+=.25) for(var gz=-e[1];gz<=e[1];gz+=.25) COL._at(d.x+gx,d.z+gz,.02).forEach(function(s){ if(s!==d._sol&&Math.abs(s.x-d.x)<e[0]+.1&&Math.abs(s.z-d.z)<e[1]+.1&&(s.t===0?s.r<1.2:s.hw<e[0]&&s.hd<e[1])) s.dead=true; }); }
/* 내가 지은 건물: 문 앞 돌바닥 + 가장 가까운 길까지 디딤돌 */
function pave(d){ if(d._wk&&d._wk.parent){ d._wk.parent.remove(d._wk); d._wk.traverse(function(o){ if(o.geometry) o.geometry.dispose(); }); } d._wk=null; if(!d.mine||d.gone||!d._door) return; var g=new T.Group(), y=d._yaw||0, fx=-Math.sin(y), fz=-Math.cos(y), px=d._door.x, pz=d._door.z, hy=function(x,z){ return window.GH?GH(x,z):0; }; BL.root().add(g); d._wk=g;
  for(var i=0;i<4;i++) for(var k=0;k<3;k++){ var a=(i-1.5)*.62+(k%2?.0:.0), b=-.35+k*.62, X=px+fx*b-fz*a, Z=pz+fz*b+fx*a, m=bx(g,[0xd8d0c2,0xcbc3b4,0xe0d9cc][(i*2+k)%3],X,hy(X,Z)+.07,Z,.59,.08,.59,y); }
  var P=null; try{ P=window.LAYOUT&&LAYOUT.planSpur&&LAYOUT.planSpur({x:px+fx*1.4,z:pz+fz*1.4,fx:fx,fz:fz},{clr:1.1,maxR:70,noAdj:true}); }catch(e){} if(P&&P.length>1){ for(var it=0;it<3;it++) P=P.map(function(q,j){ return j&&j<P.length-1?[(P[j-1][0]+2*q[0]+P[j+1][0])/4,(P[j-1][1]+2*q[1]+P[j+1][1])/4]:q; }); var acc=.5, lx=P[0][0], lz=P[0][1], n=0; for(i=1;i<P.length&&n<90;i++){ var dx=P[i][0]-lx, dz=P[i][1]-lz, L=Math.hypot(dx,dz); if(L<1e-3) continue; while(acc<=L&&n<90){ var sx=lx+dx*acc/L, sz=lz+dz*acc/L; acc+=.78; if(roadAt(sx,sz)||window.LINEFILL&&LINEFILL.grid&&LINEFILL.grid.A[Math.round((sz-LINEFILL.grid.Z0)*2)*LINEFILL.grid.W+Math.round((sx-LINEFILL.grid.X0)*2)]===2) continue; n++; var r=Math.sin(sx*12.9+sz*78.2)*.5; var st=T2.cy(g,T2.M([0xd2cabb,0xc6beae,0xdcd5c8][n%3]),sx-dz/L*r*.3,hy(sx,sz)+.065,sz+dx/L*r*.3,1,.08); st.scale.x*=.46+r*.1; st.scale.z*=.36; st.rotation.y=Math.atan2(dx,dz)+r*.5; } acc-=L; lx=P[i][0]; lz=P[i][1]; } d._wkn=n; }
  try{ CG.bake(g); }catch(e){} }
function addParts(d){ d._pc=1; d._ps=[]; if(d.exists||d.interior||!d._g) return; var e=eff(d), y=d._yaw||0, fx=-Math.sin(y), fz=-Math.cos(y), dr=doorXZ(d); cells(d._g).forEach(function(k){ var q=k.split(','), x=(+q[0]+.5)/4, z=(+q[1]+.5)/4; if(Math.abs(x-d.x)<e[0]&&Math.abs(z-d.z)<e[1]) return; var a=x-dr[0], b=z-dr[1], out=a*fx+b*fz, side=Math.abs(a*fz-b*fx); if(out>-.9&&out<4&&side<1) return; if(roadAt(x,z)) return; d._ps.push(COL.box(x,z,.125,.125)); }); }
function roadAt(x,z){ var g=window.LINEFILL&&LINEFILL.grid; return !!g&&g.A[Math.round((z-g.Z0)*2)*g.W+Math.round((x-g.X0)*2)]===1; }
var booting=false;
function rebuild(d,reroom){ var root=BL.root(), so=d._sol, pt=null; try{ if(!booting&&d._g&&so&&so.t===1&&T2.paint&&T2.paint.hold) pt=T2.paint.hold(d._g,[so.x,so.z,so.hw+.05,so.hd+.05]); }catch(e){ console.warn('[bld_edit] 칠',e); }
  function repaint(){ if(!pt) return; try{ var e=eff(d); T2.paint.move(pt,d.gone?null:d._g,[d.x,d.z,e[0],e[1]]); T2.paint.replay(); }catch(e2){ console.warn('[bld_edit] 칠',e2); } }
  if(d._g) dropParts(d); if(d._g&&d._g.parent) d._g.parent.remove(d._g); if(d._dg&&d._dg.parent) d._dg.parent.remove(d._dg); if(d._sol) d._sol.dead=true; d._g=d._dg=null;
  if(d.gone){ /* 헐린 건물은 택시·지도·배달 목록에서도 뺀다(다시 지으면 문을 만들 때 들어온다) */ var RG=window.BLD_REG||[]; for(var ri=RG.length-1;ri>=0;ri--) if(RG[ri].id===d.id) RG.splice(ri,1); pave(d); setDoorState(d); repaint(); return; }
  if(!d.exists&&!d.interior){ d._g=BL.ext(d); addParts(d); } var dp=d.exists&&d._door&&!d.door?[d._door.x,d._door.z]:doorXZ(d), dx=dp[0], dz=dp[1]; d._dg=BL.door(d,dx,dz); pave(d); if(reroom){ try{ BL.room(d); }catch(e){} } setDoorState(d); repaint(); }
function overlaps(d,x,z,hw,hd){ var oe; for(var i=0;i<DEFS.length;i++){ var o=DEFS[i]; if(o===d||o.interior||o.gone||o.hw==null||o.x==null) continue; oe=eff(o); if(Math.abs(o.x-x)<oe[0]+hw+.6&&Math.abs(o.z-z)<oe[1]+hd+.6) return o; } return null; }
/* ── 오버라이드 적용 ── */
function apply(d){ var o=SAVE.ov[d.id]; if(!o) return; baseOf(d); if(o.name) d.name=o.name; if(o.wall!=null) d.wall=o.wall; if(o.roof!=null) d.roof=o.roof; if(o.style) d.style=o.style; if(o.theme){ d.theme=o.theme; d.st=stFor(o.theme,o.xf); } else if(o.xf&&o.xf.length){ d.st=(d._base.st||[]).concat(o.xf.map(function(k){ return FAC[k].mk(); })).slice(0,6); }
  if(o.floors!=null) d.floors=o.floors; var b=d._base; if(o.dhw||o.dhd){ d.hw=b.hw+(o.dhw||0); d.hd=b.hd+(o.dhd||0); d.z=b.z+(o.dhd||0)*Math.cos(d._yaw||0); d.x=b.x+(o.dhd||0)*Math.sin(d._yaw||0); } d.closed=!!o.closed; d.sealed=!!o.sealed; d.gone=!!o.gone; }
/* ── 신축 ── */
var NID=0; SAVE.nw.forEach(function(n){ NID=Math.max(NID,+String(n.id).replace(/\D/g,'')||0); });
function mkNew(n){ var d={id:n.id,name:n.name,e:n.e||'🏠',x:n.x,z:n.z,hw:n.hw||2.6,hd:n.hd||2.2,style:n.style||'modern',wall:n.wall,roof:n.roof,theme:n.theme,sub:'내가 지은 건물',floors:n.floors||0,opt:n.opt||{},dox:n.dox||0,sign:[ (n.e||'🏠')+' '+n.name,n.sub||'내가 지은 건물',n.signbg||'#6a4a8a'],signbg:n.signbg||'#6a4a8a',story:[n.name,'내가 직접 설계해서 지은 건물이에요.'],st:stFor(n.theme,n.xf),mine:true,closed:!!n.closed,sealed:!!n.sealed,w:n.iw,f:n.ifc};
  BL.add(d); return d; }
function persistNew(d,x){ var n=SAVE.nw.filter(function(q){ return q.id===d.id; })[0]; if(!n){ n={id:d.id}; SAVE.nw.push(n); } n.name=d.name; n.e=d.e; n.x=d.x; n.z=d.z; n.hw=d.hw; n.hd=d.hd; n.style=d.style; n.wall=d.wall; n.roof=d.roof; n.theme=d.theme; n.floors=d.floors||0; n.xf=(x&&x.xf)||n.xf||[]; n.opt=d.opt||{}; n.signbg=d.signbg; n.iw=d.w; n.ifc=d.f; n.dox=d.dox||0; n.sub=(d.sign&&d.sign[1])||'내가 지은 건물'; n.closed=!!d.closed; n.sealed=!!d.sealed; n.gone=!!d.gone; persist(); }
function rec(d,patch){ if(d.mine){ if(patch.xf) d._xf=patch.xf; var n=SAVE.nw.filter(function(q){ return q.id===d.id; })[0]; persistNew(d,{xf:patch.xf||(n&&n.xf)||[]}); } else { Object.assign(ovOf(d.id),patch); persist(); } }
function xfOf(d){ if(d.mine){ var n=SAVE.nw.filter(function(q){ return q.id===d.id; })[0]; return (n&&n.xf)||[]; } return (SAVE.ov[d.id]&&SAVE.ov[d.id].xf)||[]; }
/* ═════ 🚧 공사 현장: 신축 · 증축/수정 · 철거 — 10초 동안 비계·펜스·크레인·인부·먼지 + 남은 시간 표시 ═════ */
var CONS_T=10, SITES=[], KIND={new:['🏗️ 신축 공사','터를 닦고 건물을 올리는 중'],up:['🔧 수리·증축 공사','공사가 끝날 때까지 출입할 수 없어요'],down:['🧨 철거 공사','건물을 허무는 중이에요']};
function pbar(c,x,y,w,h2,p){ c.fillStyle='rgba(0,0,0,.35)'; c.fillRect(x,y,w,h2); c.fillStyle='#ffd24a'; c.fillRect(x,y,w*p,h2); c.strokeStyle='#fff'; c.lineWidth=3; c.strokeRect(x,y,w,h2); }
function drawSign(S){ var c=S.cv, x=S.cx, W=c.width, H=c.height, left=Math.max(0,Math.ceil(CONS_T-S.t)), p=Math.min(1,S.t/CONS_T); x.clearRect(0,0,W,H); x.fillStyle='#f0b020'; x.fillRect(0,0,W,H); x.fillStyle='#1a1a1a'; for(var i=-2;i<W/40+2;i++){ x.beginPath(); x.moveTo(i*40,0); x.lineTo(i*40+20,0); x.lineTo(i*40+20-H*.18,H*.18); x.lineTo(i*40-H*.18,H*.18); x.fill(); x.beginPath(); x.moveTo(i*40,H); x.lineTo(i*40+20,H); x.lineTo(i*40+20+H*.18,H*.82); x.lineTo(i*40+H*.18,H*.82); x.fill(); }
  x.fillStyle='#fff8e0'; x.fillRect(14,H*.2,W-28,H*.6); x.strokeStyle='#1a1a1a'; x.lineWidth=5; x.strokeRect(14,H*.2,W-28,H*.6); x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#1a1a1a'; x.font='900 '+Math.round(H*.2)+'px "Noto Sans KR","Malgun Gothic",sans-serif'; x.fillText('🚧 '+KIND[S.kind][0],W/2,H*.34,W-60); x.font='800 '+Math.round(H*.13)+'px "Noto Sans KR","Malgun Gothic",sans-serif'; x.fillStyle='#8a2a1a'; x.fillText(S.nm+' · 완공까지 '+left+'초',W/2,H*.56,W-60); pbar(x,40,H*.66,W-80,H*.08,p); S.tex.needsUpdate=true; }
function startSite(d,kind,fin){ if(d._site) endSite(d._site,true); var root=BL.root(); if(!root){ if(fin) fin(); return; } var g=new T.Group(); root.add(g); var bx2=function(c,x,y,z,w,hh2,dd,ry,rz,rx){ return bx(g,c,x,y,z,w,hh2,dd,ry,rz,rx); };
  var hw=d.hw, hd=d.hd, x=d.x, z=d.z, hh=(d.h||3.2)+(d.floors||0)*2.4, top=hh+.8, cyM=function(c,px,py,pz,r,hgt){ return T2.cy(g,T2.M(c),px,py,pz,r,hgt); };
  var sw1=hw+.55, sd1=hd+.55; [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ cyM(0x8a8a92,x+q[0]*sw1,top/2,z+q[1]*sd1,.06,top); });
  for(var lv=0;lv*2.4+1.6<=top;lv++){ var y=1.2+lv*2.4; [-1,1].forEach(function(s){ bx2(0x6a6a72,x,y,z+s*sd1,sw1*2,.07,.07); bx2(0x6a6a72,x+s*sw1,y,z,.07,.07,sd1*2); }); bx2(0xb08a58,x,y+.04,z-sd1-.15,sw1*2,.07,.5); bx2(0xb08a58,x+sw1+.15,y+.04,z,.5,.07,sd1*2); }
  var net=new T.MeshBasicMaterial({color:kind==='down'?0x8a8a92:0x2a9a5a,transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false}); try{ G3.curveMat(net); }catch(e){} [[0,-sd1,sw1*2,0],[0,sd1,sw1*2,0],[-sw1,0,sd1*2,PI/2],[sw1,0,sd1*2,PI/2]].forEach(function(q){ var m=new T.Mesh(new T.PlaneGeometry(q[2],top),net); m.position.set(x+q[0],top/2,z+q[1]); m.rotation.y=q[3]; g.add(m); });
  var fw=hw+2.2, fd=hd+2.2, ns=Math.max(4,Math.round(fw/.9)), nd=Math.max(4,Math.round(fd/.9));
  for(var k=0;k<ns;k++){ var sx=x-fw+(k+.5)*(fw*2/ns); [-1,1].forEach(function(s2){ bx2(k%2?0xffffff:0xf08020,sx,.5,z+s2*fd,fw*2/ns-.06,.9,.08); }); }
  for(var k2=0;k2<nd;k2++){ var sz2=z-fd+(k2+.5)*(fd*2/nd); [-1,1].forEach(function(s3){ bx2(k2%2?0xffffff:0xf08020,x+s3*fw,.5,sz2,.08,.9,fd*2/nd-.06); }); }
  [[-fw,-fd],[fw,-fd],[-fw,fd],[fw,fd]].forEach(function(q){ T2.cn(g,T2.M(0xf08020),x+q[0],.35,z+q[1],.22,.7); });
  /* 크레인 */ var cr=new T.Group(); cr.position.set(x+hw+1.4,0,z+hd+1.4); g.add(cr); var ch=top+4; T2.cy(cr,T2.M(0xf0b020),0,ch/2,0,.14,ch); for(var ck=0;ck<ch;ck+=1.1) T2.bx(cr,0xd89a10,0,ck+.5,0,.5,.07,.5,PI/4); var jib=new T.Group(); jib.position.set(0,ch,0); cr.add(jib); T2.bx(jib,0xf0b020,-2.8,.2,0,7.5,.22,.22); T2.bx(jib,0x6a6a72,2.2,.2,0,1.0,.7,.7); T2.bx(jib,0xd89a10,-2.8,.55,0,7.2,.08,.08); var rope=T2.cy(jib,T2.M(0x2a2a30),-5.2,-1.2,0,.02,2.4), hook=T2.bx(jib,0xe8453f,-5.2,-2.5,0,.4,.3,.4); var load=T2.bx(jib,0xb08a58,-5.2,-3.0,0,.8,.5,.6); 
  /* 인부 */ var wk=[]; for(var wi=0;wi<4;wi++){ var w=new T.Group(); w.position.set(x+(-hw+wi*(hw*2/3)),0,z-sd1-.9); g.add(w); T2.cy(w,T2.M([0xe8803a,0x3a7ac8,0x8aa83a,0xd8503f][wi]),0,.45,0,.16,.6); T2.sp(w,T2.M(0xf2c9a6),0,.9,0,.14); var hm=T2.sp(w,T2.M(0xffd02a),0,.98,0,.16,.1,.16); var ar=T2.bx(w,0x6a4a2a,.2,.65,0,.05,.35,.05); w.userData={ar:ar,ph:wi*1.3,bx:w.position.x}; wk.push(w); }
  /* 먼지 */ var dust=[]; for(var di=0;di<14;di++){ var dm=new T.Mesh(new T.SphereGeometry(.4,6,5),new T.MeshBasicMaterial({color:kind==='down'?0xb8b0a4:0xe8dcc0,transparent:true,opacity:.0,depthWrite:false})); try{ G3.curveMat(dm.material); }catch(e){} dm.userData={ph:di/14,ox:(Math.random()-.5)*hw*2.2,oz:(Math.random()-.5)*hd*2.2}; g.add(dm); dust.push(dm); }
  /* 표지판 (남은 시간) */ var cv=document.createElement('canvas'); cv.width=640; cv.height=250; var cx=cv.getContext('2d'), tex=new T.CanvasTexture(cv); if(T.sRGBEncoding) tex.encoding=T.sRGBEncoding; var sm=new T.Mesh(new T.PlaneGeometry(4.6,1.8),G3.curveMat(new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))); sm.position.set(x,2.15,z-fd-.45); sm.rotation.y=PI; g.add(sm); cyM(0x6a6a72,x-2.1,1.1,z-fd-.4,.06,2.2); cyM(0x6a6a72,x+2.1,1.1,z-fd-.4,.06,2.2);
  spin(g,d); var S={d:d,kind:kind,g:g,t:0,fin:fin,cr:cr,jib:jib,rope:rope,hook:hook,load:load,wk:wk,dust:dust,cv:cv,cx:cx,tex:tex,nm:d.name||'건물',lastSec:-1,hw:hw,hd:hd,hh:hh,p0:d._g?d._g.position.clone():null,g0:d._g}; SITES.push(S); d._site=S; d._cons=true; if(d._door){ d._door.closed=true; }
  if(kind==='new'&&d._g) d._g.scale.y=.04; drawSign(S); try{ if(window.T2&&T2.beep) T2.beep('place'); }catch(e){} toast('🚧 '+KIND[kind][0]+' 시작! (약 '+CONS_T+'초)'); return S; }
function endSite(S,quick){ if(S.done) return; S.done=true; var d=S.d; if(S.g&&S.g.parent) S.g.parent.remove(S.g); var i=SITES.indexOf(S); if(i>=0) SITES.splice(i,1); d._site=null; d._cons=false;
  if(S.g0&&S.p0){ S.g0.scale.set(1,1,1); S.g0.position.copy(S.p0); }
  try{ if(S.fin) S.fin(); }catch(e){ if(window.console) console.warn('[site]',e); } setDoorState(d);
  if(!quick){ toast(S.kind==='down'?'🧱 철거 완료!':'🏗️ 공사 완료! '+d.name+' 준비됐어요'); try{ if(T2.confetti) T2.confetti(); }catch(e){} } }
function siteTick(dt){ for(var i=SITES.length-1;i>=0;i--){ var S=SITES[i]; S.t+=dt; var p=Math.min(1,S.t/CONS_T), t=S.t, d=S.d;
  var sec=Math.ceil(CONS_T-S.t); if(sec!==S.lastSec){ S.lastSec=sec; drawSign(S); } else if(((t*4)|0)!==S.q){ S.q=(t*4)|0; drawSign(S); }
  S.jib.rotation.y=Math.sin(t*.7)*.9; S.hook.position.y=-2.5-Math.sin(t*1.4)*.8; S.load.position.y=S.hook.position.y-.5; S.rope.scale.y=Math.abs(S.hook.position.y)+.3; S.rope.position.y=S.hook.position.y/2-.1;
  S.wk.forEach(function(w){ var u=w.userData; w.position.x=u.bx+Math.sin(t*.8+u.ph)*.8; w.children[3].rotation.z=Math.sin(t*10+u.ph)*.9; w.position.y=Math.abs(Math.sin(t*5+u.ph))*.05; });
  S.dust.forEach(function(m){ var u=m.userData, k=(t*.35+u.ph)%1; m.position.set(d.x+u.ox,.3+k*(S.hh*.6+1),d.z+u.oz+(S.kind==='down'?0:0)); var sc=.5+k*1.6; m.scale.set(sc,sc,sc); m.material.opacity=(S.kind==='down'?.5:.28)*(1-k)*Math.min(1,k*8); });
  if(d._g&&d._g===S.g0){ var e=p*p*(3-2*p); if(S.kind==='new'){ d._g.scale.y=.04+.96*e; } else if(S.kind==='down'){ d._g.scale.y=1-.95*e; d._g.position.x=S.p0.x+Math.sin(t*38)*.07*(1-p); d._g.position.z=S.p0.z+Math.cos(t*31)*.07*(1-p); } else if(S.kind==='up'){ d._g.position.x=S.p0.x+Math.sin(t*26)*.012; } }
  if(S.t>=CONS_T) endSite(S,false); } }
/* ── UI ── */
function h(tag,css,txt){ var e=document.createElement(tag); if(css) e.style.cssText=css; if(txt!=null) e.textContent=txt; return e; }
function row(el,label,btns){ var r=h('div','display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0'); r.appendChild(h('div','font-weight:800;flex:1;min-width:120px',label)); btns.forEach(function(b){ r.appendChild(b); }); el.appendChild(r); return r; }
function sw(list,cur,fn){ var w=h('div','display:flex;gap:4px;flex-wrap:wrap;margin:4px 0'); list.forEach(function(c){ var b=h('button','width:28px;height:28px;border-radius:50%;border:3px solid '+(c===cur?'#e8453f':'#fff')+';box-shadow:0 0 0 1px #8a7a64;background:'+hex(c)+';padding:0'); b.onclick=function(){ fn(c); }; w.appendChild(b); }); return w; }
function main(){ if(T2.anyModal()) return; if(G3.state().MODE!=='hub'){ toast('🏗️ 건축 관리는 마을 밖에서만 할 수 있어요'); return; } T2.modal('🏗️ 건축 관리',function(el,api){
  var info=h('div','font-size:12px;color:#8a7a64;margin-bottom:6px','가까운 건물을 폐쇄 · 증축 · 변경 · 철거하거나 새로 지을 수 있어요. 🔔 '+AX.comma(A().bells)); el.appendChild(info);
  el.appendChild(T2.btn('🏗️ 건축 스튜디오: 설계하고 빈 땅에 짓기','g',function(){ api.close(); design(); }));
  var list=DEFS.filter(function(d){ return !d.interior&&!d.gone&&!d.fixed&&d.x!=null&&d._door&&dist(d)<45; }).sort(function(a,b){ return dist(a)-dist(b); }).slice(0,8);
  el.appendChild(h('div','font-weight:900;margin:10px 0 2px','📍 내 주변 건물 ('+list.length+')'));
  if(!list.length) el.appendChild(h('div','color:#8a7a64;font-size:13px','45m 안에 관리할 수 있는 건물이 없어요.'));
  list.forEach(function(d){ var st=d.sealed?' 🧱봉쇄':d.closed?' 🚫폐쇄':'', r=row(el,(d.e||'🏠')+' '+d.name+st+' · '+Math.round(dist(d))+'m',[T2.btn('관리','g',function(){ api.close(); manage(d); })]); });
  var gone=DEFS.filter(function(d){ return d.gone; }); if(gone.length){ el.appendChild(h('div','font-weight:900;margin:12px 0 2px','🧱 철거된 건물')); gone.forEach(function(d){ row(el,(d.e||'🏠')+' '+d.name,[T2.btn('재건 (🔔1,500)','g',function(){ if(!pay(1500)) return; d.gone=false; rec(d,{gone:false}); rebuild(d,true); startSite(d,'new'); api.close(); })]); }); }
  el.appendChild(T2.btn('닫기','k',api.close)); }); }
function manage(d){ T2.modal((d.e||'🏠')+' '+d.name,function(el,api){
  var ed=editable(d); el.appendChild(h('div','font-size:12px;color:#8a7a64;margin-bottom:6px',(d.mine?'내가 지은 건물 · ':'')+(TN[d.theme]||d.theme||'')+' · '+(d.floors||0)+'층 증축 · 시설 '+(d.st?d.st.length:0)+'개'+(d.exists?' · 원본 건물(외관 변경 불가)':'')));
  function again(){ api.close(); manage(d); }
  /* 폐쇄 / 봉쇄 */
  row(el,'🚫 영업 상태',[T2.btn(d.closed?'다시 열기':'폐쇄하기','g',function(){ d.closed=!d.closed; rec(d,{closed:d.closed}); setDoorState(d); toast(d.closed?'🚫 폐쇄했어요. 안에 들어갈 수 없어요':'🚪 다시 열었어요'); again(); }),T2.btn(d.sealed?'봉쇄 해제':'입구 막기','g',function(){ d.sealed=!d.sealed; rec(d,{sealed:d.sealed}); setDoorState(d); toast(d.sealed?'🧱 입구를 바리케이드로 막았어요':'🧱 바리케이드를 치웠어요'); again(); })]);
  /* 이름 */
  var inp=h('input','flex:1;min-width:110px;padding:6px;border:2px solid #d8c8a8;border-radius:8px;font-size:14px'); inp.value=d.name; inp.maxLength=14; row(el,'✏️ 이름 바꾸기',[inp,T2.btn('저장 (🔔100)','g',function(){ var v=inp.value.trim(); if(!v) return; if(!pay(100)) return; d.name=v; if(d.sign) d.sign=[(d.e||'🏠')+' '+v,d.sign[1],d.sign[2]]; rec(d,{name:v}); startSite(d,'up',function(){ rebuild(d,true); }); again(); })]);
  if(ed&&d.mine) el.appendChild(T2.btn('🎨 건축 스튜디오로 전체 재설계','g',function(){ api.close(); design(fromD(d),d); }));
  if(ed){
   /* 증축 */
   el.appendChild(h('div','font-weight:900;margin:10px 0 2px','🏗️ 증축'));
   var fl=d.floors||0, dhw=(SAVE.ov[d.id]&&SAVE.ov[d.id].dhw)||(d.mine&&d._base?0:0)||0;
   row(el,'층 올리기 ('+fl+'/3)',[T2.btn('+1층 (🔔'+(1000+fl*500)+')','g',function(){ if(fl>=3){ toast('최대 3층까지예요'); return; } if(!pay(1000+fl*500)) return; d.floors=fl+1; rec(d,{floors:d.floors}); startSite(d,'up',function(){ rebuild(d,false); }); again(); }),T2.btn('−1층 (🔔0)','k',function(){ if(!fl){ toast('더 줄일 수 없어요'); return; } d.floors=fl-1; rec(d,{floors:d.floors}); startSite(d,'up',function(){ rebuild(d,false); }); again(); })]);
   function grow(dw,dd){ baseOf(d); var nhw=d.hw+dw, nhd=d.hd+dd, y=d._yaw||0, nz=d.z+dd*Math.cos(y), nx=d.x+dd*Math.sin(y); if(nhw>(d._base.hw+3)||nhd>(d._base.hd+3)||nhw<d._base.hw||nhd<d._base.hd){ toast('이 건물은 더 이상 키울 수 없어요 (최대 +3)'); return; } var bad=growBad(d,nx,nz,nhw,nhd); if(bad){ toast('🚫 '+bad+' — 더 키울 수 없어요'); return; } if(!pay(dw?600:700)) return; d.hw=nhw; d.hd=nhd; d.x=nx; d.z=nz; var dhw2=d.hw-d._base.hw, dhd2=d.hd-d._base.hd; if(d.mine){ persistNew(d,{xf:xfOf(d)}); } else { Object.assign(ovOf(d.id),{dhw:dhw2,dhd:dhd2}); persist(); } startSite(d,'up',function(){ rebuild(d,false); }); again(); }
   row(el,'넓히기 (폭 '+(d.hw*2).toFixed(1)+'m · 깊이 '+(d.hd*2).toFixed(1)+'m)',[T2.btn('폭 +1 (🔔600)','g',function(){ grow(.5,0); }),T2.btn('깊이 +1 (🔔700)','g',function(){ grow(0,.5); })]);
   /* 시설 */
   var n=d.st?d.st.length:0; row(el,'🧩 내부 시설 추가 ('+n+'/6)',[]);
   el.appendChild(facPicker(function(k){ return T2.btn(FAC[k].n+' 🔔400','k',function(){ if((d.st?d.st.length:0)>=6){ toast('시설은 최대 6개예요'); return; } if(!pay(400)) return; var xf=xfOf(d).concat([k]); d.st=(d.st||[]).concat([FAC[k].mk()]); rec(d,{xf:xf}); startSite(d,'up',function(){ BL.room(d); }); again(); }); }));
   /* 변경 */
   el.appendChild(h('div','font-weight:900;margin:10px 0 2px','🎨 변경'));
   el.appendChild(h('div','font-size:12px;color:#8a7a64','벽 색 (🔔150)')); el.appendChild(sw(WALLS,d.wall,function(c){ if(!pay(150)) return; d.wall=c; rec(d,{wall:c}); startSite(d,'up',function(){ rebuild(d,false); }); again(); }));
   el.appendChild(h('div','font-size:12px;color:#8a7a64','지붕 색 (🔔150)')); el.appendChild(sw(ROOFS,d.roof,function(c){ if(!pay(150)) return; d.roof=c; rec(d,{roof:c}); startSite(d,'up',function(){ rebuild(d,false); }); again(); }));
   var sr=h('div','display:flex;gap:5px;flex-wrap:wrap;margin:4px 0'); Object.keys(STY).forEach(function(k){ sr.appendChild(T2.btn((d.style||'modern')===k?'✔ '+STY[k]:STY[k],'k',function(){ if((d.style||'modern')===k) return; if(!pay(500)) return; d.style=k; if(k==='canal'&&!d.h) d.h=undefined; rec(d,{style:k}); startSite(d,'up',function(){ rebuild(d,false); }); again(); })); }); el.appendChild(h('div','font-size:12px;color:#8a7a64','외관 스타일 (🔔500)')); el.appendChild(sr);
   var tr=h('div','display:flex;gap:5px;flex-wrap:wrap;margin:4px 0'); Object.keys(TN).forEach(function(k){ tr.appendChild(T2.btn((d.theme===k?'✔ ':'')+TN[k],'k',function(){ if(d.theme===k) return; if(!pay(800)) return; d.theme=k; d.st=stFor(k,[]); d.who=null; rec(d,{theme:k,xf:[]}); startSite(d,'up',function(){ BL.room(d); }); again(); })); }); el.appendChild(h('div','font-size:12px;color:#8a7a64','내부 리모델링 (🔔800 · 시설도 새로 구성)')); el.appendChild(tr);
  }
  /* 철거: 원본 마을에 한 몸으로 지어진 건물은 헐 수 없다 */ if(ed){
  el.appendChild(h('div','font-weight:900;margin:12px 0 2px','🧱 철거'));
  el.appendChild(T2.btn('철거하기 (환급 🔔'+(d.mine?900:400)+')','k',function(){ T2.ask(d.name+'을(를) 철거할까요? 나중에 재건할 수 있어요.',function(){ d.gone=true; rec(d,{gone:true}); AX.gain(d.mine?900:400); startSite(d,'down',function(){ rebuild(d,false); clearX(d); }); api.close(); }); }));
  }
  el.appendChild(T2.btn('닫기','k',api.close)); }); }
/* ═════ 🏗️ 건축 스튜디오: 설계 → 배치 ═════ */
var SIZES={S:{n:'작게',hw:2,hd:1.8},M:{n:'보통',hw:2.6,hd:2.2},L:{n:'크게',hw:3.4,hd:2.8},XL:{n:'아주 크게',hw:4.2,hd:3.4}};
var STY2={modern:['모던',0],cottage:['오두막(뾰족지붕)',100],hanok:['한옥',400],canal:['운하 하우스',200],cube:['큐브',300],tower:['탑',500],brick:['벽돌 빌라',300],glass:['유리 빌딩',700],lodge:['통나무 롯지',400],pagoda:['오층탑(탑 지붕)',800]};
var OPTS={awn:['🏖️ 차양',150,0xe8453f],door:['🚪 문 색',100,0x8a4a2a],shut:['🪟 덧문',100,0x3a7a5a],chim:['🏭 굴뚝',150,1],flag:['🚩 깃발',100,1],lamp:['🏮 가로등',200,1],garden:['🌷 정원 울타리',300,1],neon:['💡 네온 간판',250,0xff4a9a],rs:['🏠 지붕 모양',0,null],
 bay:['🪟 돌출창',120,1],balc:['🌇 발코니',200,1],pbox:['🌼 화분창',120,1],stripe:['🎀 띠 장식',100,0xe8453f],base:['🧱 석재 기단',150,1],porch:['🏛️ 포치 기둥',250,1],steps:['🪜 계단·카펫',100,1],seat:['☂️ 야외 테이블',300,1],tree:['🌳 나무',200,1],terr:['🌿 옥상 정원',350,1],solar:['☀️ 태양광',300,1],tank:['🛢️ 물탱크',100,1],ac:['❄️ 에어컨 실외기',60,1],clock:['🕰️ 시계',150,1]};
var OGROUP=[['🏠 외벽·창',['awn','door','shut','bay','balc','pbox','stripe','base']],['🚪 입구',['porch','steps','neon','lamp','garden']],['🏙️ 지붕 위',['chim','flag','terr','solar','tank','ac','clock']],['🌳 앞마당',['seat','tree']]];
var SIGNBG=['#6a4a8a','#a8501a','#2a6ac8','#2a8a4a','#d8302a','#3a3a52','#c89a3a','#e8708a'];
var IWALLS=[0xf6ecd6,0xf8e8c8,0xe8d8b0,0xdce8f4,0xd8ecd0,0xf0d0d8,0x3a2a58,0x2a3a58], IFLOORS=[0xd8c8a8,0xb08a58,0xc8a070,0x8a8a92,0x6aa858,0x3a2a4a];
var TPL=[
 ['🏪 편의점',{e:'🏪',name:'우리 편의점',hw:2.8,hd:2.2,floors:0,style:'modern',wall:0xf4f4f8,roof:0x2a6ac8,theme:'shop',opt:{awn:0x2a6ac8,neon:0x4aa8ff,steps:1,lamp:1},signbg:'#2a6ac8',xf:[]}],
 ['☕ 브런치 카페',{e:'☕',name:'브런치 카페',hw:3.0,hd:2.4,floors:0,style:'modern',wall:0xfff0c8,roof:0xc88a5a,theme:'cafe',opt:{awn:0xe8a030,seat:1,pbox:1,lamp:1,tree:1},signbg:'#a8501a',xf:[]}],
 ['🏯 한옥 찻집',{e:'🍵',name:'다향 찻집',hw:3.2,hd:2.6,floors:0,style:'hanok',wall:0xe8d8b0,roof:0x3a3a42,theme:'tea',opt:{garden:1,lamp:1,tree:1},signbg:'#2a8a4a',xf:[]}],
 ['🏢 유리 상가',{e:'🏬',name:'스카이 상가',hw:3.6,hd:2.8,floors:2,style:'glass',wall:0xdce8f4,roof:0x3a3a42,theme:'shop',opt:{neon:0x4aa8ff,terr:1,solar:1,tank:1},signbg:'#2a6ac8',xf:[]}],
 ['🧱 벽돌 빌라',{e:'🏠',name:'벽돌 빌라',hw:3.0,hd:2.6,floors:2,style:'brick',wall:0xc8785a,roof:0x6a4a8a,theme:'library',opt:{balc:1,pbox:1,ac:1,steps:1,base:1,tree:1},signbg:'#6a4a8a',xf:[]}],
 ['🛖 통나무 롯지',{e:'🍖',name:'숲속 롯지',hw:3.2,hd:2.6,floors:0,style:'lodge',wall:0x9a6a3a,roof:0x4a8a4a,theme:'restaurant',opt:{garden:1,tree:1,lamp:1,seat:1},signbg:'#2a8a4a',xf:[]}],
 ['⛩️ 오층탑',{e:'🏯',name:'수호 탑',hw:2.8,hd:2.8,floors:2,style:'pagoda',wall:0xe8d0b0,roof:0xc83a2a,theme:'hall',opt:{lamp:1,garden:1},signbg:'#d8302a',xf:[]}],
 ['🏫 학교',{e:'🏫',name:'새싹 학교',hw:4.6,hd:3.2,floors:1,style:'modern',wall:0xfff0c8,roof:0xc86a4a,theme:'library',opt:{clock:1,flag:1,stripe:0x2a6ac8,steps:1,porch:1,tree:1},signbg:'#2a6ac8',xf:['quiz']}],
 ['🌇 도심 빌딩',{e:'🏨',name:'시티 타워',hw:3.0,hd:2.6,floors:4,style:'glass',wall:0xdce8f4,roof:0x3a3a42,theme:'pcbang',opt:{neon:0xff4a9a,terr:1,solar:1,ac:1},signbg:'#3a3a52',xf:[]}]
];
function dimsOf(f){ return {hw:f.hw||2.6,hd:f.hd||2.2}; }
function designCost(f){ var c=2500+Math.max(0,Math.round(((f.hw||2.6)*(f.hd||2.2)-5.7)*260))+(f.floors||0)*900+STY2[f.style][1]; Object.keys(f.opt).forEach(function(k){ if(f.opt[k]!=null&&OPTS[k]) c+=OPTS[k][1]; }); c+=(f.xf||[]).length*400; return c; }
function dOf(f,x,z){ return {id:f.id||'_pv',name:f.name||'새 건물',e:f.e,x:x||0,z:z||0,hw:f.hw,hd:f.hd,style:f.style,wall:f.wall,roof:f.roof,theme:f.theme,floors:f.floors,opt:f.opt,dox:f.dox||0,sign:[f.e+' '+(f.name||'새 건물'),f.sub||'내가 지은 건물',f.signbg],preview:true,bake:false}; }
var PV=null, PL=null;
function killPV(){ if(PV&&PV.parent) PV.parent.remove(PV); PV=null; }
function mkPV(f){ killPV(); var d=dOf(f,0,0); PV=BL.ext(d); PV.traverse(function(o){ if(o.isMesh&&o.material){ o.material=o.material.clone(); o.material.transparent=true; o.material.opacity=.62; o.material.depthWrite=false; } }); return PV; }
function fromD(d){ return {id:d.id,name:d.name,e:d.e,hw:d.hw,hd:d.hd,style:d.style||'modern',floors:d.floors||0,wall:d.wall,roof:d.roof,theme:d.theme,opt:Object.assign({},d.opt||{}),signbg:d.signbg||SIGNBG[0],sub:(d.sign&&d.sign[1])||'내가 지은 건물',dox:d.dox||0,iw:d.w,ifc:d.f,xf:xfOf(d).slice()}; }
function sld(el,label,min,max,step,get,set,fmt){ var w=h('div','display:flex;align-items:center;gap:8px;margin:6px 0'); w.appendChild(h('div','font-size:12px;color:#5a4a38;font-weight:800;min-width:46px',label)); var i=h('input','flex:1'); i.type='range'; i.min=min; i.max=max; i.step=step; i.value=get(); var v=h('div','min-width:52px;text-align:right;font-weight:900;font-size:12px',fmt(get())); i.oninput=function(){ set(+i.value); v.textContent=fmt(+i.value); }; i.onchange=function(){ if(sld.after) sld.after(); }; w.appendChild(i); w.appendChild(v); el.appendChild(w); }
function design(f,editD){ f=f||{name:'',e:'🏠',hw:2.6,hd:2.2,style:'modern',floors:0,wall:WALLS[0],roof:ROOFS[0],theme:'cafe',opt:{},signbg:SIGNBG[0],sub:'내가 지은 건물',dox:0,xf:[]}; if(!f.hw){ f.hw=SIZES[f.size||'M'].hw; f.hd=SIZES[f.size||'M'].hd; } f.opt=f.opt||{}; f.xf=f.xf||[];
  T2.modal(editD?'🎨 설계 변경':'🏗️ 건축 스튜디오',function(el,api){
   var total=h('div','position:sticky;top:0;background:#fff8e8;border-radius:10px;padding:6px 10px;font-weight:900;margin-bottom:6px;z-index:2;font-size:13px'); function upd(){ var c=designCost(f); if(editD){ var c0=designCost(fromD(editD)); c=Math.max(0,c-c0); } total.textContent=(editD?'변경 비용 ':'총 건설비 ')+'🔔 '+AX.comma(c)+' · '+(f.hw*2).toFixed(1)+'m × '+(f.hd*2).toFixed(1)+'m · '+((f.floors||0)+1)+'층'; } el.appendChild(total);
   function hd2(t){ el.appendChild(h('div','font-weight:900;margin:14px 0 2px;padding-top:8px;border-top:2px dashed #e8d8b8;color:#5a3a22',t)); }
   function lab(t){ el.appendChild(h('div','font-size:12px;color:#8a7a64;margin-top:8px',t)); }
   function reopen(){ api.close(); design(f,editD); }
   hd2('📐 템플릿으로 시작 (눌러서 불러오기 → 아래에서 자유롭게 수정)');
   var tw=h('div','display:flex;gap:5px;flex-wrap:wrap'); TPL.forEach(function(t){ tw.appendChild(T2.btn(t[0],'k',function(){ var nm=f.name; var c=JSON.parse(JSON.stringify(t[1])); var keep={id:f.id,iw:f.iw,ifc:f.ifc}; Object.keys(f).forEach(function(k){ delete f[k]; }); Object.assign(f,c,keep); f.sub=f.sub||'내가 지은 건물'; f.dox=0; reopen(); })); }); el.appendChild(tw);
   hd2('🏷️ 이름 · 간판');
   var inp=h('input','width:100%;box-sizing:border-box;padding:8px;border:2px solid #d8c8a8;border-radius:8px;font-size:15px'); inp.placeholder='건물 이름 (최대 12자)'; inp.maxLength=12; inp.value=f.name; inp.oninput=function(){ f.name=inp.value; }; el.appendChild(inp);
   var inp2=h('input','width:100%;box-sizing:border-box;padding:8px;border:2px solid #d8c8a8;border-radius:8px;font-size:13px;margin-top:5px'); inp2.placeholder='간판 부제 (예: 매일 10~22시)'; inp2.maxLength=16; inp2.value=f.sub||''; inp2.oninput=function(){ f.sub=inp2.value; }; el.appendChild(inp2);
   function chips(title,items,get,set){ lab(title); var w=h('div','display:flex;gap:4px;flex-wrap:wrap;margin:3px 0'); items.forEach(function(it){ var b=T2.btn(it[1],'k',function(){ set(it[0]); [].forEach.call(w.children,function(c){ c.style.outline=''; }); b.style.outline='3px solid #e8453f'; upd(); }); if(get()===it[0]) b.style.outline='3px solid #e8453f'; w.appendChild(b); }); el.appendChild(w); }
   chips('아이콘',['🏠','🏪','🍜','☕','🎮','📚','🎬','🎤','🏯','🧺','🔨','♨️','🍰','🏨','🎪','🏫','🥐','💈','🏥','🏦'].map(function(e){ return [e,e]; }),function(){ return f.e; },function(v){ f.e=v; });
   hd2('📏 규모');
   sld(el,'폭',1.6,5.2,.2,function(){ return f.hw; },function(v){ f.hw=v; upd(); },function(v){ return (v*2).toFixed(1)+'m'; });
   sld(el,'깊이',1.6,4.6,.2,function(){ return f.hd; },function(v){ f.hd=v; upd(); },function(v){ return (v*2).toFixed(1)+'m'; });
   var pw=h('div','display:flex;gap:4px;flex-wrap:wrap'); Object.keys(SIZES).forEach(function(k){ pw.appendChild(T2.btn(SIZES[k].n,'k',function(){ f.hw=SIZES[k].hw; f.hd=SIZES[k].hd; reopen(); })); }); el.appendChild(pw);
   chips('층수 (+900/층)',[[0,'1층'],[1,'2층'],[2,'3층'],[3,'4층'],[4,'5층']],function(){ return f.floors; },function(v){ f.floors=v; });
   hd2('🏠 외관');
   chips('외관 스타일',Object.keys(STY2).map(function(k){ return [k,STY2[k][0]+(STY2[k][1]?' +'+STY2[k][1]:'')]; }),function(){ return f.style; },function(v){ f.style=v; });
   chips('지붕 모양',[[undefined,'기본'],['flat','⬜ 평지붕'],['gable','🏠 박공'],['hip','🔺 우진각'],['dome','🔵 돔']],function(){ return f.opt.rs; },function(v){ if(v) f.opt.rs=v; else delete f.opt.rs; });
   lab('벽 색'); el.appendChild(sw(WALLS,f.wall,function(c){ f.wall=c; })); lab('지붕 색'); el.appendChild(sw(ROOFS,f.roof,function(c){ f.roof=c; }));
   lab('간판 색'); el.appendChild(sw(SIGNBG.map(function(c){ return parseInt(c.slice(1),16); }),parseInt(f.signbg.slice(1),16),function(c){ f.signbg=hex(c); }));
   chips('🚪 문 위치',[[-1,'◀ 왼쪽'],[0,'● 가운데'],[1,'오른쪽 ▶']],function(){ return f.dox||0; },function(v){ f.dox=v; });
   hd2('✨ 꾸밈 (눌러서 켜고 끄기)');
   OGROUP.forEach(function(gp){ lab(gp[0]); var ow=h('div','display:flex;gap:4px;flex-wrap:wrap;margin:3px 0'); gp[1].forEach(function(k){ var o=OPTS[k]; var b=T2.btn(o[0]+' +'+o[1],'k',function(){ if(f.opt[k]!=null){ delete f.opt[k]; b.style.outline=''; } else { f.opt[k]=o[2]; b.style.outline='3px solid #e8453f'; } upd(); }); if(f.opt[k]!=null) b.style.outline='3px solid #e8453f'; ow.appendChild(b); }); el.appendChild(ow); });
   hd2('🏠 내부');
   chips('내부 종류 (기본 시설 포함)',Object.keys(TN).map(function(k){ return [k,TN[k]]; }),function(){ return f.theme; },function(v){ f.theme=v; });
   lab('내부 벽 색'); el.appendChild(sw(IWALLS,f.iw,function(c){ f.iw=c; })); lab('내부 바닥 색'); el.appendChild(sw(IFLOORS,f.ifc,function(c){ f.ifc=c; }));
   lab('추가 시설 (+400, 최대 4개)'); el.appendChild(facPicker(function(k){ var b=T2.btn(FAC[k].n,'k',function(){ var i=f.xf.indexOf(k); if(i>=0){ f.xf.splice(i,1); b.style.outline=''; } else { if(f.xf.length>=4){ toast('추가 시설은 최대 4개예요'); return; } f.xf.push(k); b.style.outline='3px solid #e8453f'; } upd(); }); if(f.xf.indexOf(k)>=0) b.style.outline='3px solid #e8453f'; return b; }));
   upd();
   if(editD){ el.appendChild(T2.btn('✅ 설계 적용 (공사 10초)','g',function(){ var nm=(f.name||'').trim(); if(!nm){ toast('이름을 입력해 주세요'); return; } var nhw=f.hw, nhd=f.hd, front=editD.z-editD.hd, nz=front+nhd; var bad=growBad(editD,editD.x,nz,nhw,nhd); if(bad){ toast('🚫 '+bad+' — 이 크기로 바꿀 수 없어요'); return; } var c=Math.max(0,designCost(f)-designCost(fromD(editD))); if(!pay(c)) return; if(!editD._base) editD._base={hw:editD.hw,hd:editD.hd}; Object.assign(editD,{name:nm,e:f.e,hw:nhw,hd:nhd,z:nz,style:f.style,wall:f.wall,roof:f.roof,floors:f.floors,opt:f.opt,signbg:f.signbg,w:f.iw,f:f.ifc,theme:f.theme,dox:f.dox||0,door:null}); editD.sign=[f.e+' '+nm,f.sub||'내가 지은 건물',f.signbg]; editD.st=stFor(f.theme,f.xf); persistNew(editD,{xf:f.xf.slice()}); api.close(); startSite(editD,'up',function(){ rebuild(editD,true); }); }));
   } else { el.appendChild(T2.btn('📍 위치 정하러 가기','g',function(){ var nm=(f.name||'').trim(); if(!nm){ toast('이름을 입력해 주세요'); return; } f.name=nm; api.close(); place(f); })); }
   el.appendChild(T2.btn('취소','k',api.close)); }); }
/* ── 배치 모드: 반투명 미리보기가 따라다님 → 빈 땅에서 확정 ── */
/* 터 검사: 물·가장자리·옆 건물·찻길·언덕·나무와 물건·남의 문 앞. skip(x,z) 는 이미 내 건물인 자리 */
function siteBad(x,z,hw,hd,self,skip){ var T3=G3.state().TOWN, i, ix, iz, X, Z, q, g, lo=9, hi=-9, B=window.BLD_REG||[]; if(x-hw<T3.minX+2||x+hw>T3.maxX-2||z-hd<T3.minZ+2||z+hd>T3.maxZ-2) return '맵 가장자리예요';
  var o=overlaps(self,x,z,hw,hd); if(o) return '근처 건물('+o.name+')과 겹쳐요';
  var sol=self&&self._sol, ps=(self&&self._ps)||[], was=sol&&sol.dead; if(sol) sol.dead=true; ps.forEach(function(s){ s.dead=true; }); try{
  var nx=Math.max(2,Math.ceil(hw*2/.7)), nz=Math.max(2,Math.ceil(hd*2/.7)); for(ix=0;ix<=nx;ix++) for(iz=0;iz<=nz;iz++){ X=x-hw+hw*2*ix/nx; Z=z-hd+hd*2*iz/nz; g=window.GH?GH(X,Z):0; lo=Math.min(lo,g); hi=Math.max(hi,g); if(skip&&skip(X,Z)) continue; if(COL.inWater(X,Z)) return '물 위에는 지을 수 없어요'; if(roadAt(X,Z)) return '찻길 위에는 지을 수 없어요'; if(g>.5||g<-.5) return '비탈이라 지을 수 없어요. 평평한 땅을 찾아 주세요'; q=COL.resolve(X,Z,.25); if(Math.abs(q[0]-X)+Math.abs(q[1]-Z)>.05) return '나무·물건 등 장애물이 있어요'; }
  if(hi-lo>.35&&!skip) return '비탈이라 지을 수 없어요. 평평한 땅을 찾아 주세요';
  for(i=0;i<B.length;i++){ if(!B[i].door||self&&B[i].id===self.id) continue; if(Math.abs(B[i].door.x-x)<hw+1.3&&Math.abs(B[i].door.z-z)<hd+1.3) return '옆 건물('+B[i].name+') 문 앞이에요'; }
  var ST=((window.RIDE&&RIDE.stops)||[]).concat((window.BUS&&BUS.stops)||[]); for(i=0;i<ST.length;i++) if(Math.abs(ST[i].x-x)<hw+.8&&Math.abs(ST[i].z-z)<hd+.8) return '놀이·정류장 자리예요';
  } finally { if(sol) sol.dead=was; ps.forEach(function(s){ s.dead=false; }); } return ''; }
function growBad(d,x,z,hw,hd){ var e0=eff(d), e=eff(d,hw,hd), x0=d.x, z0=d.z; var b=siteBad(x,z,e[0],e[1],d,function(X,Z){ return Math.abs(X-x0)<e0[0]+.35&&Math.abs(Z-z0)<e0[1]+.35; }); return /장애물/.test(b)?'옆에 붙은 가게나 물건이 있어요':b; }
function footprintOK(x,z,hw,hd,self){ var b=siteBad(x,z,hw,hd,self); if(b) return b; if(COL.inWater(x,z-hd-1.2)) return '물 위에는 지을 수 없어요';
  for(var gx=-1;gx<=1;gx++){ var qq=COL.resolve(x+gx,z-hd-1.5,.3); if(Math.abs(qq[0]-(x+gx))+Math.abs(qq[1]-(z-hd-1.5))>.05) return '문 앞이 막혀 있어요'; }
  return ''; }
function place(f){ var P=T2.player(), hw=f.hw, hd=f.hd, off=[0,hd+5], root=BL.root(); mkPV(f);
  var ring=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x40d060,transparent:true,opacity:.35,depthWrite:false})); ring.rotation.x=-PI/2; ring.scale.set(hw*2+1.2,hd*2+3,1); root.add(ring);
  var bar=h('div','position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 104px);transform:translateX(-50%);z-index:40;background:rgba(255,248,232,.95);border-radius:14px;padding:5px 8px;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:6px;align-items:center;max-width:94vw'); var msg=h('div','font-weight:800;font-size:12px;text-align:center','걸어서 위치를 맞추고 ◀▶▲▼로 미세 조정'); bar.appendChild(msg);
  var pad=h('div','display:flex;gap:5px;align-items:center'); function nudge(dx,dz){ return T2.btn(dx<0?'◀':dx>0?'▶':dz>0?'▲':'▼','k',function(){ off[0]+=dx; off[1]+=dz; }); } pad.appendChild(nudge(-1,0)); pad.appendChild(nudge(0,-1)); pad.appendChild(nudge(0,1)); pad.appendChild(nudge(1,0)); bar.appendChild(pad);
  var br=h('div','display:flex;gap:6px'); var okb=T2.btn('✅ 여기에 짓기','g',function(){ if(!valid){ toast('🚫 '+why); return; } var c=designCost(f); if(!pay(c)) return; var d=mkNew({id:'my_'+(++NID),name:f.name,e:f.e,x:cx,z:cz,hw:hw,hd:hd,style:f.style,wall:f.wall,roof:f.roof,theme:f.theme,floors:f.floors,xf:f.xf.slice(),opt:f.opt,signbg:f.signbg,iw:f.iw,ifc:f.ifc,dox:f.dox||0,sub:f.sub}); addParts(d); pave(d); persistNew(d,{xf:f.xf.slice()}); try{ T2.reserve(cx,cz,Math.max(hw,hd)+1.5); }catch(e){} stop(); startSite(d,'new'); });
  br.appendChild(okb); br.appendChild(T2.btn('🎨 설계로','k',function(){ stop(); design(f); })); br.appendChild(T2.btn('✕ 취소','k',function(){ stop(); })); bar.appendChild(br); document.body.appendChild(bar);
  var cx=0,cz=0,valid=false,why='',acc=0; PL={tick:function(dt){ cx=Math.round((P.px+off[0])*2)/2; cz=Math.round((P.pz+off[1])*2)/2; PV.position.set(cx,0,cz); ring.position.set(cx,.35,cz-1); acc-=dt; if(acc<=0){ acc=.15; why=footprintOK(cx,cz,hw,hd,null); valid=!why; ring.material.color.setHex(valid?0x40d060:0xe8453f); msg.textContent=valid?'✅ 지을 수 있어요 · 🔔 '+AX.comma(designCost(f)):'🚫 '+why; msg.style.color=valid?'#2a8a3a':'#c83a2a'; } }};
  function stop(){ killPV(); if(ring.parent) ring.parent.remove(ring); if(bar.parentNode) bar.parentNode.removeChild(bar); PL=null; } PL.stop=stop; }
/* ── 저장해 둔 건축을 마을에 얹기 ──
 *  마을 배치(길·가게 줄·충돌 지도)는 건물 목록으로 정해지고 미리 구운 지도와 지문으로 맞춰 본다. 내 건물을 먼저 넣으면 지문이 달라져 지도가 통째로 버려진다.
 *  그래서 배치가 모두 끝난 뒤(solidfill → UTURN.refresh 직전)에 한 번 얹는다. 나중에 불리는 모듈이 만든 건물(은행·상가 등)의 수정도 이때는 빠지지 않는다. */
var lateDone=false;
function late(){ if(lateDone) return; lateDone=true; booting=true;
  SAVE.nw.forEach(function(n){ if(byId(n.id)) return; try{ var d=mkNew(n); if(n.gone){ d.gone=true; rebuild(d,false); } else { addParts(d); pave(d); setDoorState(d); } }catch(e){ console.warn('[bld_edit]',n.id,e); } });
  DEFS.forEach(function(d){ var o=SAVE.ov[d.id]; if(d.interior||d.mine||!o) return; try{ baseOf(d); if(d._g) dropParts(d); apply(d); if(d.gone||d.closed||d.sealed||o.floors!=null||o.dhw||o.dhd||o.wall!=null||o.roof!=null||o.style||o.name||o.theme||o.xf) rebuild(d,!!(o.name||o.theme||o.xf)); }catch(e){ console.warn('[bld_edit]',d.id,e); } }); booting=false; }
/* ── 등록 ── */
var tick=0, cd=0;
G3.register('bld_edit',{ build:function(G){
  var b=document.createElement('button'); b.id='bedBtn'; b.textContent='🏗️'; b.title='건축 관리'; b.style.cssText='position:fixed;right:10px;top:132px;width:44px;height:44px;border-radius:50%;border:none;background:rgba(255,255,255,.92);box-shadow:0 2px 8px rgba(0,0,0,.25);font-size:22px;z-index:30;display:none'; b.onclick=main; document.body.appendChild(b); this._b=b;
  var oe=window.enterRoom; if(typeof oe==='function'){ window.enterRoom=function(id){ var d=byId(id); if(d&&(d.closed||d.gone||d.sealed||d._cons)){ toast((d._cons?'🚧 ':'🚫 ')+d.name+(d._cons?' — 공사 중이라 들어갈 수 없어요':' — 지금은 들어갈 수 없어요')); return; } return oe.apply(this,arguments); }; }
  T2.bld.edit={late:late,siteBad:siteBad,growBad:growBad,stFor:stFor,FAC:FAC,open:main,manage:manage,byId:byId,save:SAVE,design:design,startSite:startSite,sites:SITES,TPL:TPL,quickBuild:function(f,x,z){ var d=mkNew({id:'my_'+(++NID),name:f.name,e:f.e,x:x,z:z,hw:f.hw,hd:f.hd,style:f.style,wall:f.wall,roof:f.roof,theme:f.theme,floors:f.floors,xf:(f.xf||[]).slice(),opt:f.opt||{},signbg:f.signbg,iw:f.iw,ifc:f.ifc,dox:f.dox||0,sub:f.sub}); addParts(d); pave(d); persistNew(d,{xf:(f.xf||[]).slice()}); try{ T2.reserve(x,z,Math.max(f.hw,f.hd)+1.5); }catch(e){} startSite(d,'new'); return d; },rebuild:rebuild};
}, update:function(dt,G){ var hub=G.state().MODE==='hub'; if(this._b) this._b.style.display=(hub&&!T2.anyModal()&&!PL)?'block':'none'; if(!hub){ if(PL) PL.stop(); return; } if(PL) PL.tick(dt); siteTick(dt); cd-=dt; if(cd>0) return; var P=T2.player(); for(var i=0;i<DEFS.length;i++){ var d=DEFS[i]; if(!d._door||d.gone||!(d.closed||d.sealed||d._cons)) continue; if(Math.hypot(P.px-d._door.x,P.pz-d._door.z)<2.2){ toast(d._cons?'🚧 '+d.name+' — 공사 중이에요 (곧 끝나요)':'🚫 '+d.name+(d.sealed?' — 출입 금지 구역이에요':' — 폐쇄 중이에요')); cd=3; break; } } } });
})();
