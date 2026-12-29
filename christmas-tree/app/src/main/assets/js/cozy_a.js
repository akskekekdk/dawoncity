/* cozy_a.js — 🧶 아늑한 생활 확장 ①
 *  👗 옷장/염색/옷가게 · 📷 사진 모드·앨범 · 🏆 업적/일일·주간 퀘스트 · 🌤️ 날씨 놀이·🛏️ 잠/꿈 · 🛤️ 지형 편집(길·꽃밭·연못) · 🛒 마을 장터(시세·특가·물물교환)
 *  acnh.js 의 T2.ac.api 위에서 동작. 저장: T2.data().ac.cz   공유: window.T2.cz (cozy_b.js 가 확장)
 */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.T2.ac||!window.T2.ac.api) return;
var T2=window.T2, X=T2.ac.api, T=T2.T, PI=Math.PI, GH=T2.GH, bx=T2.bx, cy=T2.cy, sp=T2.sp, cn=T2.cn, M=T2.M, EM=T2.EM, toast=T2.toast, plate=T2.plate, padRing=T2.padRing, COL=T2.COL, RND=Math.random;
var item=X.item, A=X.A, addBag=X.addBag, bag=X.bag, gain=X.gain, st=X.st, save=X.save, h=X.h, row=X.row, sb=X.sb, comma=X.comma, Tabs=X.Tabs, ymd=X.ymd;
function CZ(){ var a=A(); a.cz=a.cz||{}; var c=a.cz; c.wear=c.wear||{}; c.ward=c.ward||{}; c.col=c.col||{}; c.tiles=c.tiles||[]; c.ach=c.ach||{}; c.album=c.album||[]; c.q=c.q||{d:0,base:{},done:{}}; c.dream=c.dream||{}; return c; }
function water(x,z){ return COL.inWater&&COL.inWater(x,z); }
function wk(){ return window.WEATHER&&WEATHER.kind||'clear'; }
function hubOK(){ return T2.hub()&&!(window.RIDE&&RIDE.riding)&&!(window.CAR&&CAR.driving)&&!(window.BOAT&&BOAT.riding)&&!(window.BALLOON&&BALLOON.riding)&&!(window.ACT&&ACT.riding); }
T2.STAMPS.push(['cloth','👗','패션 피플','옷가게 첫 방문'],['photo','📷','첫 사진','마을 사진 찍기'],['market','🛒','장터 손님','마을 장터 첫 방문'],['dream','💤','첫 꿈','잠들어 꿈 꾸기'],['snowman','⛄','눈사람','눈사람 만들기'],['rainbow','🌈','무지개 소원','무지개에 소원 빌기']);
var Z=T2.cz={CZ:CZ,CAT:{},COUNTERS:{},ACH:[],POOL:[]};
var HOOK_ITEM={};   // id → {n,e,p,k}
X.HOOKS.push(function(id){ return HOOK_ITEM[id]||null; });
Z.defItem=function(id,n,e,p,k,extra){ HOOK_ITEM[id]=Object.assign({n:n,e:e,p:p,k:k||'misc'},extra||{}); };
Z.defItem('wx_snowball','눈 뭉치','❄️',60,'misc'); Z.defItem('wx_leaf','단풍잎','🍁',70,'misc'); Z.defItem('wx_petal','벚꽃잎','🌸',80,'misc'); Z.defItem('wx_drop','빗방울 유리구슬','💧',90,'misc'); Z.defItem('wx_star','별똥별 조각','🌠',400,'misc');
Z.counter=function(k,fn){ Z.COUNTERS[k]=fn; };
function cnt(k){ try{ if(Z.COUNTERS[k]) return Z.COUNTERS[k](); }catch(e){} return (A().st[k]||0); }
Z.cnt=cnt;
Z.counter('fish',function(){ var D=T2.data(), n=0; Object.keys(D.fish||{}).forEach(function(k){ n+=D.fish[k].n||0; }); return n; });
Z.counter('donated',function(){ return Object.keys(A().don).length; });
Z.counter('stamps',function(){ return T2.stampCount(); });
Z.counter('clothes',function(){ return Object.keys(CZ().ward).length; });
Z.counter('tiles',function(){ return CZ().tiles.length; });
Z.counter('albumN',function(){ return CZ().album.length; });
Z.counter('dreams',function(){ return Object.keys(CZ().dream).length; });

/* ═══════════════ 👗 옷 카탈로그 ═══════════════ */
function ring(g,c,x,y,z,r,t,rx){ var o=new T.Mesh(new T.TorusGeometry(r,t,6,18),typeof c==='object'?c:M(c)); o.position.set(x,y,z); if(rx) o.rotation.x=rx; g.add(o); return o; }
var CLOTH={
 beanie:{n:'털모자',e:'🧢',s:'head',p:300,dye:1,f:function(g,c){ sp(g,c,0,0.97,0.01,0.235,0.17,0.235); cy(g,0xffffff,0,0.905,0.0,0.225,0.06); sp(g,0xffffff,0,1.15,0,0.05); }},
 cap:{n:'야구모자',e:'🧢',s:'head',p:350,dye:1,f:function(g,c){ sp(g,c,0,0.98,0.02,0.225,0.14,0.225); bx(g,c,0,0.935,-0.2,0.3,0.025,0.17); }},
 catears:{n:'고양이 귀',e:'🐱',s:'head',p:600,dye:1,f:function(g,c){ [-1,1].forEach(function(s){ cn(g,c,s*0.12,1.07,0.02,0.075,0.15); cn(g,0xffb0c0,s*0.12,1.06,-0.005,0.04,0.09); }); }},
 crown:{n:'황금 왕관',e:'👑',s:'head',p:2500,f:function(g){ cy(g,0xf0c030,0,0.995,0,0.17,0.08); for(var i=0;i<5;i++){ var a=i/5*PI*2; cn(g,0xf0c030,Math.cos(a)*0.145,1.075,Math.sin(a)*0.145,0.04,0.11); sp(g,EM(0xff4060,0.5),Math.cos(a)*0.145,1.14,Math.sin(a)*0.145,0.02); } }},
 straw:{n:'밀짚모자',e:'👒',s:'head',p:450,f:function(g){ cy(g,0xe8c878,0,0.935,0,0.36,0.03); sp(g,0xe8c878,0,0.98,0,0.19,0.1,0.19); cy(g,0xe0504a,0,0.955,0,0.195,0.03); }},
 santa:{n:'산타 모자',e:'🎅',s:'head',p:700,f:function(g){ var c=cn(g,0xe03a3a,0,1.1,0.02,0.2,0.34); c.rotation.z=-0.35; cy(g,0xffffff,0,0.94,0,0.23,0.06); sp(g,0xffffff,0.14,1.24,0.02,0.055); }},
 flower:{n:'꽃관',e:'💐',s:'head',p:520,dye:1,f:function(g,c){ for(var i=0;i<9;i++){ var a=i/9*PI*2; sp(g,i%2?c:0xffffff,Math.cos(a)*0.215,0.99,Math.sin(a)*0.215,0.045); sp(g,0x5aa84a,Math.cos(a+0.2)*0.215,0.985,Math.sin(a+0.2)*0.215,0.03); } }},
 ribbon:{n:'리본핀',e:'🎀',s:'head',p:260,dye:1,f:function(g,c){ [-1,1].forEach(function(s){ sp(g,c,s*0.07+0.1,1.04,-0.1,0.07,0.05,0.04); }); sp(g,c,0.1,1.04,-0.1,0.03); }},
 sprout:{n:'새싹 머리',e:'🌱',s:'head',p:380,f:function(g){ cy(g,0x5aa84a,0,1.08,0,0.012,0.16); sp(g,0x6bc060,-0.05,1.17,0,0.06,0.025,0.035); sp(g,0x6bc060,0.05,1.18,0,0.06,0.025,0.035); }},
 halo:{n:'천사 고리',e:'😇',s:'head',p:1400,f:function(g){ ring(g,EM(0xffe070,0.9),0,1.2,0,0.12,0.012,PI/2); }},
 round:{n:'동그란 안경',e:'👓',s:'face',p:280,dye:1,f:function(g,c){ ring(g,c,-0.08,0.835,-0.205,0.06,0.007); ring(g,c,0.08,0.835,-0.205,0.06,0.007); bx(g,c,0,0.84,-0.21,0.04,0.01,0.01); }},
 sun:{n:'선글라스',e:'🕶️',s:'face',p:420,dye:1,f:function(g,c){ bx(g,c,-0.08,0.835,-0.208,0.115,0.065,0.012); bx(g,c,0.08,0.835,-0.208,0.115,0.065,0.012); bx(g,0x222222,0,0.845,-0.208,0.05,0.01,0.012); }},
 blush:{n:'볼터치',e:'😊',s:'face',p:150,dye:1,f:function(g,c){ [-1,1].forEach(function(s){ sp(g,c,s*0.12,0.77,-0.185,0.04,0.025,0.01); }); }},
 scarf:{n:'목도리',e:'🧣',s:'neck',p:380,dye:1,f:function(g,c){ ring(g,c,0,0.64,0,0.1,0.035,PI/2); bx(g,c,0.07,0.52,-0.1,0.08,0.22,0.035); }},
 bowtie:{n:'나비넥타이',e:'🎀',s:'neck',p:240,dye:1,f:function(g,c){ [-1,1].forEach(function(s){ var o=cn(g,c,s*0.045,0.63,-0.1,0.04,0.08); o.rotation.z=s*PI/2; }); sp(g,c,0,0.63,-0.1,0.02); }},
 cape:{n:'망토',e:'🦸',s:'back',p:900,dye:1,f:function(g,c){ var o=bx(g,c,0,0.38,0.115,0.34,0.52,0.025); o.rotation.x=0.12; sp(g,0xf0c030,0,0.62,0.0,0.03); }},
 wings:{n:'천사 날개',e:'🪽',s:'back',p:1800,f:function(g){ [-1,1].forEach(function(s){ var w=sp(g,0xffffff,s*0.13,0.44,0.13,0.1,0.2,0.02); w.rotation.z=s*0.5; var w2=sp(g,0xf4f4ff,s*0.2,0.36,0.13,0.07,0.14,0.02); w2.rotation.z=s*0.8; }); }},
 pack:{n:'작은 배낭',e:'🎒',s:'back',p:480,dye:1,f:function(g,c){ bx(g,c,0,0.4,0.13,0.22,0.28,0.1); bx(g,0xffffff,0,0.34,0.185,0.14,0.1,0.02); }},
 tail:{n:'여우 꼬리',e:'🦊',s:'back',p:650,f:function(g){ var t=sp(g,0xe88a3a,0,0.2,0.17,0.07,0.07,0.17); t.rotation.x=-0.6; var t2=sp(g,0xffffff,0,0.12,0.28,0.05,0.05,0.07); t2.rotation.x=-0.6; }}
};
var SLOTS=[['head','🎩 머리'],['face','👓 얼굴'],['neck','🧣 목'],['back','🎒 등']];
var SW=[['빨강',0xe0404a],['주황',0xf0902a],['노랑',0xf0d040],['초록',0x5ab45a],['하늘',0x5aaae8],['남색',0x3a4a9a],['보라',0x9a5ad0],['분홍',0xf08ab8],['검정',0x2a2a30],['하양',0xf4f4f4]];
var DEFC=0xe0646a;
Z.addCloth=function(id,def){ CLOTH[id]=def; };
Z.CLOTH=CLOTH;
function clothItemName(id){ var c=CLOTH[id]; return c?c.e+' '+c.n:id; }
function colOf(id){ var c=CZ().col[id]; return c==null?DEFC:c; }
var outfit={P:{},M3:{}}, outfitDirty=true, umbrella={};
function applyOutfit(){ var G3c=window.G3&&G3.chars; if(!G3c) return; var W=CZ().wear;
  ['P','M3'].forEach(function(k){ var ch=G3c[k]; if(!ch||!ch.group) return;
    SLOTS.forEach(function(sl){ var s=sl[0], old=outfit[k][s]; if(old){ ch.group.remove(old); outfit[k][s]=null; } var id=W[s]; if(id&&CLOTH[id]){ var g=new T.Group(); try{ CLOTH[id].f(g,colOf(id)); }catch(e){} ch.group.add(g); outfit[k][s]=g; } }); });
  outfitDirty=false; }
function equip(id){ var c=CLOTH[id]; if(!c) return; var W=CZ().wear; W[c.s]=(W[c.s]===id)?null:id; save(); outfitDirty=true; T2.beep&&T2.beep(700,0.08,'triangle',0.05); st('dressed'); }
function mkUmbrella(){ var g=new T.Group(), SEG=8, geo=new T.SphereGeometry(0.5,SEG,6,0,PI*2,0,PI/2), pos=geo.attributes.position, cols=[], c1=new T.Color(0xe8453f), c2=new T.Color(0xfff4e0);
  for(var i=0;i<pos.count;i++){ var a=Math.atan2(pos.getZ(i),pos.getX(i)); var seg=Math.floor(((a+PI)/(PI*2))*SEG+1e-4)%SEG; var c=(seg%2?c2:c1); cols.push(c.r,c.g,c.b); }
  geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  var mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide}); try{ window.G3.curveMat(mat); }catch(e){}
  var dome=new T.Mesh(geo,mat); dome.scale.set(1,0.42,1); dome.position.set(0.34,1.12,0.18); dome.rotation.z=-0.18; g.add(dome);
  cy(g,0x6a4a30,0.34,0.72,0.18,0.012,0.85); sp(g,0x6a4a30,0.34,1.32,0.18,0.02);
  var hk=new T.Mesh(new T.TorusGeometry(0.05,0.012,6,10,PI),M(0x6a4a30)); hk.position.set(0.34,0.3,0.18); hk.rotation.z=PI; g.add(hk); return g; }
Tabs.wardrobe={label:'👗 옷장',render:function(el,re){ var cz=CZ(); el.appendChild(X.bellBar());
  el.appendChild(h('div','font-size:12px;color:#8a7a64;margin-bottom:8px','옷가게(🧵)에서 산 옷을 입어 보세요. 염색할 수 있는 옷은 색을 바꿀 수 있어요. 입은 모습은 두 캐릭터 모두에게 적용돼요.'));
  var owned=Object.keys(cz.ward).filter(function(k){ return CLOTH[k]; });
  if(!owned.length){ el.appendChild(h('div','text-align:center;color:#8a7a64;padding:20px','아직 옷이 없어요. 👗 옷가게나 🎉 이벤트 교환소에서 구해 보세요!')); return; }
  SLOTS.forEach(function(sl){ var list=owned.filter(function(k){ return CLOTH[k].s===sl[0]; }); if(!list.length) return; el.appendChild(h('div','font-weight:900;margin:8px 0 4px',sl[1]));
    list.forEach(function(id){ var c=CLOTH[id], on=cz.wear[sl[0]]===id; var btns=[sb(on?'벗기':'입기',on?'k':'g',function(){ equip(id); re(); })];
      var r=row(el,c.e,c.n+(on?' <span style="color:#d9602a">· 착용 중</span>':''),btns);
      if(c.dye){ var sw=h('div','display:flex;gap:4px;flex-wrap:wrap;margin:-2px 0 6px 38px'); SW.forEach(function(s){ var b=h('button','width:24px;height:24px;border-radius:50%;border:'+(colOf(id)===s[1]?'3px solid #3a2f24':'2px solid #fff')+';box-shadow:0 0 0 1px #c8b898;background:#'+('000000'+s[1].toString(16)).slice(-6)+';cursor:pointer'); b.title=s[0]; b.onclick=function(){ if(cz.col[id]===s[1]) return; var cost=(cz.col[id]==null)?0:50; if(cost&&A().bells<cost){ toast('염색 비용 '+cost+'벨이 부족해요'); return; } if(cost) gain(-cost); cz.col[id]=s[1]; save(); outfitDirty=true; st('dyed'); toast('🎨 '+s[0]+'색으로 물들였어요'+(cost?' (-'+cost+'벨)':' (첫 염색 무료)')); re(); }; sw.appendChild(b); }); el.appendChild(sw); } }); });
  var b=sb('모두 벗기','k',function(){ cz.wear={}; save(); outfitDirty=true; re(); }); b.style.margin='8px 0 0'; el.appendChild(b); }};
var CLOTHES_SHOP=null;
function clothStock(){ var d=ymd(), ids=Object.keys(CLOTH).filter(function(k){ return !CLOTH[k].ev; }), out=[], used={}; for(var i=0;out.length<7&&i<60;i++){ var k=ids[Math.floor(T2.hash(d*7+i*13)*ids.length)]; if(!used[k]){ used[k]=1; out.push(k); } } return out; }
function openClothShop(){ if(T2.anyModal()) return; var hr=T2.hour(); if(hr<10||hr>=21){ toast('🧵 옷가게는 10시~21시에 열어요'); return; } T2.stamp&&T2.stamp('cloth');
  T2.modal('🧵 아기자기 옷가게',function(el,api){ function draw(){ el.innerHTML=''; el.appendChild(X.bellBar()); el.appendChild(h('div','font-size:12px;color:#8a7a64;margin-bottom:8px','오늘의 진열대는 매일 바뀌어요. 이미 가진 옷은 다시 살 수 없어요.'));
    clothStock().forEach(function(id){ var c=CLOTH[id], has=CZ().ward[id]; row(el,c.e,c.n+'<br><span style="font-weight:600;font-size:11px;color:#8a7a64">'+(SLOTS.filter(function(s){ return s[0]===c.s; })[0][1])+(c.dye?' · 🎨 염색 가능':'')+'</span>',[sb(has?'보유 중':'🔔 '+comma(c.p),has?'k':'',function(){ if(has) return; if(A().bells<c.p){ toast('벨이 부족해요 🔔'); return; } gain(-c.p); CZ().ward[id]=1; save(); st('clothBought'); toast('🛍️ '+c.n+' 구매!'); T2.confetti(8); draw(); })]); }); } draw(); },{wide:true}); }
Z.openClothShop=openClothShop;

/* ═══════════════ 📷 사진 모드 ═══════════════ */
var SNAP=null, camBar=null, photoOpt={frame:'polaroid',filter:'none'};
(function wrapRender(){ var r=window.G3&&G3.renderer; if(!r||r.__czw) return; var r0=r.render.bind(r); r.render=function(a,b){ r0(a,b); if(SNAP){ var cb=SNAP; SNAP=null; var url=null; try{ url=r.domElement.toDataURL('image/png'); }catch(e){} cb(url); } }; r.__czw=1; })();
var FRAMES={polaroid:'📷 폴라로이드',film:'🎞️ 필름',heart:'💗 하트',stamp:'✉️ 우표',none:'⬜ 없음'}, FILTERS={none:['원본','none'],warm:['따뜻한','sepia(.35) saturate(1.3) brightness(1.04)'],cool:['시원한','hue-rotate(-12deg) saturate(1.15) brightness(1.03)'],vivid:['선명한','saturate(1.55) contrast(1.08)'],mono:['흑백','grayscale(1) contrast(1.1)'],dream:['몽글몽글','brightness(1.12) contrast(.92) saturate(1.2) blur(.4px)']};
function placeName(){ var P=T2.player(), best=null, bd=14; (window.BLD_REG||[]).forEach(function(b){ var d=Math.hypot(b.x-P.px,b.z-P.pz); if(d<bd){ bd=d; best=b; } }); if(best) return best.name; if(P.pz>=620) return '서울'; if(P.pz>=345) return '수원'; if(P.pz>=180&&P.px>8) return '여수'; if(P.pz>=84&&P.px>36) return '동탄호수공원'; if(P.pz>=180) return '산자락 마을'; if(P.pz>=72) return '신도시'; return '다윤숲 마을'; }
function nearbyNames(){ var out=[], P=T2.player(); try{ (T2.vil&&T2.vil.VIL||[]).forEach(function(v){ var r=T2.vil.RT[v.id]; if(r&&!r.sleep&&r.g.visible&&Math.hypot(r.x-P.px,r.z-P.pz)<7) out.push(v.n); }); }catch(e){} return out; }
/* 사진을 기기에 저장: 앱(웹뷰)은 a[download] 가 아무 일도 하지 않으므로 앱 쪽 통로(MainActivity.saveImage)로 갤러리에 쓴다. 정말 저장됐을 때만 저장했다고 말한다 */
T2.savePic=function(url,name){ name=name||'town_'+Date.now(); var A=window.AndroidApp, r='', no='저장하지 못했어요 — 📒 앨범에 저장해 보세요';
  if(A){ try{ r=A.saveImage?String(A.saveImage(url,name)):'none'; }catch(e){ r='fail'; } toast(r==='ok'?'⬇ 갤러리에 저장했어요 (사진 > 다윤마을)':r==='none'?'새 버전의 앱에서 저장할 수 있어요 — 앱을 업데이트해 주세요':r==='old'?'안드로이드 9 이하에서는 갤러리 저장을 지원하지 않아요 — 📒 앨범에 저장해 보세요':no); return r==='ok'; }
  try{ var a=document.createElement('a'); a.href=url; a.download=name+(/^data:image\/png/.test(url)?'.png':'.jpg'); document.body.appendChild(a); a.click(); a.remove(); toast('⬇ 저장했어요 (다운로드 폴더 확인)'); return true; }catch(e){ toast(no); return false; } };
Z.snap=function(cb){ SNAP=cb; }; Z.addPhoto=function(place,url){ var al=CZ().album; al.unshift({d:Date.now(),p:place,u:url}); if(al.length>10) al.length=10; st('photos'); save(); return al.length; };
function startCam(){ if(!hubOK()) { toast('지금은 사진을 찍을 수 없어요'); return; } if(!camBar){ camBar=h('div','position:fixed;left:50%;bottom:130px;transform:translateX(-50%);z-index:60;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;max-width:94vw;background:rgba(255,253,247,.95);padding:8px;border-radius:18px;box-shadow:0 4px 14px rgba(0,0,0,.3)'); ['pointerdown','touchstart','mousedown','click'].forEach(function(ev){ camBar.addEventListener(ev,function(e){ e.stopPropagation(); }); }); document.body.appendChild(camBar); }
  function bar(){ camBar.innerHTML=''; camBar.appendChild(T2.btn('📸 찰칵','g',shoot)); var fs=h('select','border-radius:10px;padding:6px;font:700 13px inherit'); Object.keys(FRAMES).forEach(function(k){ var o=h('option'); o.value=k; o.textContent=FRAMES[k]; if(photoOpt.frame===k) o.selected=true; fs.appendChild(o); }); fs.onchange=function(){ photoOpt.frame=fs.value; }; camBar.appendChild(fs);
    var ff=h('select','border-radius:10px;padding:6px;font:700 13px inherit'); Object.keys(FILTERS).forEach(function(k){ var o=h('option'); o.value=k; o.textContent='🎨 '+FILTERS[k][0]; if(photoOpt.filter===k) o.selected=true; ff.appendChild(o); }); ff.onchange=function(){ photoOpt.filter=ff.value; }; camBar.appendChild(ff); camBar.appendChild(T2.btn('✖ 닫기','k',function(){ camBar.style.display='none'; })); }
  bar(); camBar.style.display='flex'; toast('📷 걸어 다니며 구도를 잡고 "찰칵"을 눌러요'); }
function shoot(){ camBar.style.display='none'; var hc=document.getElementById('t2chip'); setTimeout(function(){ SNAP=function(url){ camBar.style.display='flex'; if(!url){ toast('사진을 찍지 못했어요'); return; } composePhoto(url); }; },80); }
function composePhoto(url){ var img=new Image(); img.onload=function(){ var W=720, H=Math.round(W*img.height/img.width), pad=photoOpt.frame==='polaroid'?34:photoOpt.frame==='film'?46:photoOpt.frame==='heart'?24:photoOpt.frame==='stamp'?40:0, bt=photoOpt.frame==='polaroid'?120:pad, cw=W+pad*2, ch=H+pad+bt, c=document.createElement('canvas'); c.width=cw; c.height=ch; var x=c.getContext('2d'); var fr=photoOpt.frame;
    x.fillStyle=fr==='film'?'#1a1a1e':fr==='heart'?'#ffe0ea':fr==='stamp'?'#fff8e8':'#fffdf6'; x.fillRect(0,0,cw,ch);
    if(fr==='film'){ x.fillStyle='#fffdf0'; for(var i=0;i<ch/34;i++){ x.fillRect(10,10+i*34,16,20); x.fillRect(cw-26,10+i*34,16,20); } }
    if(fr==='stamp'){ x.fillStyle='#fff'; for(var j=0;j<cw/22;j++){ x.beginPath(); x.arc(8+j*22,6,6,0,7); x.arc(8+j*22,ch-6,6,0,7); x.fill(); } for(var k=0;k<ch/22;k++){ x.beginPath(); x.arc(6,8+k*22,6,0,7); x.arc(cw-6,8+k*22,6,0,7); x.fill(); } }
    try{ x.filter=FILTERS[photoOpt.filter][1]; }catch(e){} x.drawImage(img,pad,pad,W,H); x.filter='none';
    var now=new Date(), ds=now.getFullYear()+'.'+(now.getMonth()+1)+'.'+now.getDate()+' '+('0'+now.getHours()).slice(-2)+':'+('0'+now.getMinutes()).slice(-2), place=placeName(), nb=nearbyNames();
    x.textAlign='center'; x.fillStyle=fr==='film'?'#ffd24a':'#6a5340'; x.font='700 26px "Noto Sans KR",sans-serif'; var cap=place+(nb.length?'  ·  '+nb.join(', ')+'와 함께':''); x.fillText(cap,cw/2,H+pad+(fr==='polaroid'?52:pad*0.7)); x.font='500 18px "Noto Sans KR",sans-serif'; x.fillText(ds+'  '+({clear:'☀️',rain:'🌧️',storm:'⛈️',snow:'❄️',fog:'🌫️'}[wk()]||'☀️'),cw/2,H+pad+(fr==='polaroid'?86:pad*0.7+22));
    if(fr==='heart'){ x.font='34px serif'; [[30,30],[cw-40,36],[34,ch-36],[cw-44,ch-30]].forEach(function(p){ x.fillText('💗',p[0],p[1]); }); }
    st('photos'); save(); T2.stamp&&T2.stamp('photo'); T2.beep&&T2.beep(1200,0.05,'square',0.04); var out=c.toDataURL('image/jpeg',0.86);
    T2.modal('📷 사진',function(el,api){ var im=h('img','width:100%;border-radius:8px;box-shadow:0 2px 10px rgba(0,0,0,.25)'); im.src=out; el.appendChild(im); var bar=h('div','text-align:center;margin-top:8px');
      bar.appendChild(T2.btn('📒 앨범에 저장','g',function(){ var t=document.createElement('canvas'); t.width=cw>420?420:cw; t.height=Math.round(ch*t.width/cw); t.getContext('2d').drawImage(c,0,0,t.width,t.height); var al=CZ().album; al.unshift({d:Date.now(),p:place,u:t.toDataURL('image/jpeg',0.6)}); if(al.length>10) al.length=10; try{ save(); }catch(e){} toast('📒 앨범에 저장했어요 ('+al.length+'/10)'); api.close(); }));
      bar.appendChild(T2.btn('⬇ 기기에 저장','b',function(){ T2.savePic(out); }));
      if(navigator.share&&window.fetch) bar.appendChild(T2.btn('📤 공유','b',function(){ fetch(out).then(function(r){ return r.blob(); }).then(function(b){ var f=new File([b],'town.jpg',{type:'image/jpeg'}); return navigator.share({files:[f],title:'다윤숲 마을'}); }).catch(function(){}); }));
      bar.appendChild(T2.btn('닫기','k',api.close)); el.appendChild(bar); },{wide:true}); };
  img.src=url; }
Tabs.photo={label:'📷 사진',render:function(el,re,api){ var al=CZ().album; el.appendChild(h('div','font-size:12px;color:#8a7a64;margin-bottom:8px','마을 풍경을 찍어 앨범에 모아 보세요. 프레임·필터를 고르고, 근처에 주민이 있으면 사진에 이름이 들어가요.'));
  var b=T2.btn('📸 카메라 켜기','g',function(){ if(api) api.close(); startCam(); }); el.appendChild(b); el.appendChild(h('div','font-weight:900;margin:12px 0 6px','📒 앨범 ('+al.length+'/10)'));
  if(!al.length){ el.appendChild(h('div','color:#8a7a64;padding:10px','아직 저장한 사진이 없어요.')); return; }
  var g=h('div','display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px'); al.forEach(function(p,i){ var c=h('div','background:#fff;border:2px solid #f0e2c8;border-radius:10px;padding:4px;text-align:center;font-size:11px'); var im=h('img','width:100%;border-radius:6px;cursor:pointer'); im.src=p.u; im.onclick=function(){ T2.modal('📷 '+p.p,function(e2,a2){ var big=h('img','width:100%;border-radius:8px'); big.src=p.u; e2.appendChild(big); e2.appendChild(T2.btn('🗑 삭제','k',function(){ al.splice(i,1); save(); a2.close(); re(); })); },{wide:true}); }; c.appendChild(im); c.appendChild(h('div','margin-top:3px',p.p+'<br>'+new Date(p.d).toLocaleDateString())); g.appendChild(c); }); el.appendChild(g); }};

/* ═══════════════ 🏆 업적 / 일일·주간 퀘스트 ═══════════════ */
var QPOOL=[['bugs','🦋 곤충 잡기','bugs',4,250],['fish','🎣 물고기 낚기','fish',3,300],['pick','🪑 벤치에 앉아 쉬기','rested',2,200],['plant','🌱 씨앗·묘목 심기','planted',3,200],['water','💧 물 주기','watered',5,220],['sell','🔔 물건 팔기','sold',5,200],['place','🪑 가구 놓기','placed',2,200],['mail','✉️ 편지 확인','mails',1,150],['photo','📷 사진 찍기','photos',2,250],['harvest','🥕 농작물 수확','harvest',4,300],['feed','🐔 가축 돌보기','livestock',3,260],['talk','💬 주민과 대화','talks',4,250],['cook','🍳 요리하기','cooked',1,250],['tile','🛤️ 길 깔기','tilesPut',8,220]];
Z.POOL=QPOOL;
function qToday(){ var q=CZ().q, d=ymd(); if(q.d!==d){ q.d=d; q.base={}; q.done={}; QPOOL.forEach(function(p){ q.base[p[2]]=cnt(p[2]); }); q.ids=[]; var pool=QPOOL.slice(), n=0; while(n<3&&pool.length){ var i=Math.floor(T2.hash(d*31+n*7+3)*pool.length); q.ids.push(pool[i][0]); pool.splice(i,1); n++; } var wkn=T2.week(); if(q.wk!==wkn){ q.wk=wkn; q.wbase={}; QPOOL.forEach(function(p){ q.wbase[p[2]]=cnt(p[2]); }); q.wdone=0; } save(); } return q; }
function prog(p,q){ return Math.max(0,cnt(p[2])-(q.base[p[2]]||0)); }
Z.ACH=[
 ['bug10','🦋','곤충 채집가','곤충 10마리 잡기','bugs',10,300],['bug60','🦋','나비 박사','곤충 60마리 잡기','bugs',60,1500],['bug200','🦋','곤충왕','곤충 200마리 잡기','bugs',200,5000],
 ['fish8','🎣','낚시 입문','물고기 8마리 낚기','fish',8,300],['fish50','🎣','낚시꾼','물고기 50마리 낚기','fish',50,2000],
 ['earn5k','🔔','첫 저금통','누적 5,000벨 벌기','earned',5000,500],['earn100k','💰','알부자','누적 100,000벨 벌기','earned',100000,5000],
 ['plant15','🌱','초록 손','꽃·나무 15번 심기','planted',15,600],['bred5','🧬','꽃 연구가','꽃 교배 5번 성공','bred',5,1000],['fruit20','🍎','과수원지기','과일 20개 수확','fruit',20,800],
 ['place20','🪑','인테리어','가구 20번 놓기','placed',20,800],['don10','🦉','박물관 후원자','박물관에 10점 기증','donated',10,1000],['don30','🦉','박물관 단골','박물관에 30점 기증','donated',30,3000],
 ['mail10','✉️','편지 친구','편지 10통 읽기','mails',10,500],['stamp15','🎖️','도장 수집가','도장 15개 모으기','stamps',15,1500],['photo5','📷','포토그래퍼','사진 5장 찍기','photos',5,500],
 ['cloth6','👗','패셔니스타','옷 6벌 모으기','clothes',6,1200],['tile40','🛤️','마을 설계자','길·꽃밭 40칸 깔기','tiles',40,1000],['dream8','💤','꿈나라 여행자','꿈 8가지 꾸기','dreams',8,1500],
 ['harv20','🥕','농부','작물 20개 수확','harvest',20,800],['harv100','🌾','대농','작물 100개 수확','harvest',100,3000],['pet','🐾','집사','반려동물 입양','pets',1,500],['island3','🏝️','섬 탐험가','무인도 3번 여행','islands',3,1200],
 ['contest','🏆','대회 우승','낚시/곤충 대회 1등','contestWin',1,2000],['event5','🎉','축제 마니아','계절 이벤트 5번 참여','eventPlay',5,1500],['move','🏘️','새 이웃','주민 초대하기','invited',1,1500],['art4','🖼️','안목 있는 컬렉터','진품 그림 4점 기증','artDon',4,3000]];
function achState(a){ var cur=Math.min(a[5],cnt(a[4])); return {cur:cur,done:cur>=a[5],got:!!CZ().ach[a[0]]}; }
Tabs.quest={label:'🏆 퀘스트',render:function(el,re){ var q=qToday(), cz=CZ(); el.appendChild(X.bellBar()); el.appendChild(h('div','font-weight:900;margin-bottom:4px','📅 오늘의 퀘스트'));
  q.ids.forEach(function(id){ var p=QPOOL.filter(function(x){ return x[0]===id; })[0], g=prog(p,q), ok=g>=p[3], got=q.done[id]; row(el,'📌',p[1]+' <b>'+Math.min(g,p[3])+'/'+p[3]+'</b><br><span style="font-weight:600;font-size:11px;color:#8a7a64">보상 🔔'+p[4]+'</span>',[sb(got?'✔ 완료':ok?'🎁 받기':'진행 중',got?'k':ok?'g':'k',function(){ if(got||!ok) return; q.done[id]=1; gain(p[4]); st('qdone'); save(); toast('🎁 퀘스트 완료! +'+p[4]+'벨'); T2.confetti(10); re(); })]); });
  var nd=Object.keys(q.done).length; var wkOk=nd>=3||(q.wdone>0); el.appendChild(h('div','font-weight:900;margin:10px 0 4px','🗓️ 이번 주 도전'));
  var wp=0; QPOOL.forEach(function(p){ wp+=Math.min(p[3]*3,Math.max(0,cnt(p[2])-((q.wbase||{})[p[2]]||0)))>0?1:0; }); var weeklyDone=q.wdone||0;
  var totalQ=(q.wq||0); var wreach=Math.min(10,wp*2); row(el,'🏅','이번 주에 서로 다른 활동 5가지 이상 하기 <b>'+Math.min(5,wp)+'/5</b><br><span style="font-weight:600;font-size:11px;color:#8a7a64">보상 🔔1500 + 🍀 행운 버프</span>',[sb(weeklyDone?'✔ 완료':wp>=5?'🎁 받기':'진행 중',weeklyDone?'k':wp>=5?'g':'k',function(){ if(weeklyDone||wp<5) return; q.wdone=1; gain(1500); X.setBuff('luck',3600000); save(); toast('🏅 주간 도전 완료! +1500벨'); T2.confetti(24); re(); })]);
  el.appendChild(h('div','font-weight:900;margin:12px 0 4px','🏆 업적 ('+Z.ACH.filter(function(a){ return cz.ach[a[0]]; }).length+'/'+Z.ACH.length+')'));
  Z.ACH.forEach(function(a){ var s=achState(a), pct=Math.round(s.cur/a[5]*100); var r=row(el,a[1],a[2]+'<br><span style="font-weight:600;font-size:11px;color:#8a7a64">'+a[3]+' · '+comma(s.cur)+'/'+comma(a[5])+'</span><div class="t2bar" style="margin-top:3px"><i style="width:'+pct+'%"></i></div>',[sb(s.got?'✔':s.done?'🎁 '+comma(a[6]):'🔔 '+comma(a[6]),s.got?'k':s.done?'g':'k',function(){ if(s.got||!s.done) return; cz.ach[a[0]]=Date.now(); gain(a[6]); st('achGot'); save(); toast('🏆 업적 달성! '+a[2]+' +'+comma(a[6])+'벨'); T2.confetti(18); re(); })]); }); }};
function achPending(){ var n=0, q=qToday(); Z.ACH.forEach(function(a){ var s=achState(a); if(s.done&&!s.got) n++; }); q.ids.forEach(function(id){ var p=QPOOL.filter(function(x){ return x[0]===id; })[0]; if(!q.done[id]&&prog(p,q)>=p[3]) n++; }); return n; }
Z.achPending=achPending;

/* ═══════════════ 🌤️ 날씨 놀이 · 🛏️ 잠/꿈 ═══════════════ */
var DREAMS=[['🏝️','구름 위의 섬','푹신한 구름 섬에서 구름 양을 세었어요.'],['🐟','하늘을 나는 물고기','물고기 떼가 하늘에서 헤엄쳐요.'],['🍰','케이크 마을','집들이 전부 케이크였어요!'],['🚀','달나라 소풍','토끼와 달에서 도시락을 먹었어요.'],['🌈','무지개 미끄럼틀','무지개를 타고 쭉 미끄러졌어요.'],['🐻','곰돌과 낚시','곰돌이와 별 낚시를 갔어요.'],['🎪','한밤의 서커스','주민들이 서커스 공연을 해요.'],['🌸','벚꽃 눈보라','꽃잎이 눈처럼 내리는 꿈.'],['🦉','부엉이 학교','부엉이 선생님이 퀴즈를 내요.'],['🎈','풍선 여행','풍선 100개를 매달고 날았어요.'],['🐢','거북이 택시','거북이가 바다를 건너 태워 줬어요.'],['🔥','캠프파이어 노래','모닥불 곁에서 함께 노래해요.'],['🏰','과자 성','초콜릿 성의 왕이 되었어요.'],['🌌','별자리 퍼즐','별을 이어 새 별자리를 만들었어요.'],['🐿️','도토리 부자','도토리가 산처럼 쌓였어요.'],['🎻','숲속 음악회','나무들이 악기를 연주해요.']];
function sleepNow(o){ if(T2.anyModal()) return; var cz=CZ(), d=ymd(), hr=T2.hour(), night=(hr>=20||hr<6);
  T2.modal('😴 잠자리',function(el,api){ el.appendChild(h('div','text-align:center;font-size:54px;margin:8px','🌙')); el.appendChild(h('div','text-align:center;font-weight:800;margin-bottom:6px',night?'포근한 이불… 스르르 잠이 와요.':'낮잠을 잘까요? 꿈은 하루에 한 번만 꿀 수 있어요.')); var fresh=cz.dreamDay!==d;
    el.appendChild(T2.btn(night?'💤 잠들기':'💤 낮잠 자기','g',function(){ el.innerHTML=''; var z=h('div','text-align:center;font-size:48px;padding:30px','💤'); el.appendChild(z); var n=0, iv=setInterval(function(){ n++; z.textContent=['💤','💤💤','💤💤💤','🌙'][n%4]; }, 400);
      setTimeout(function(){ clearInterval(iv); el.innerHTML=''; X.setBuff('calm',1800000); st('slept'); var msg;
        if(fresh){ cz.dreamDay=d; var idx=Math.floor(RND()*DREAMS.length), dr=DREAMS[idx], isNew=!cz.dream[idx]; cz.dream[idx]=(cz.dream[idx]||0)+1; var rw=isNew?400+Math.floor(RND()*300):120; gain(rw); var pick=['seed_tulip','wood','clay','shell']; if(RND()<0.5) addBag(pick[Math.floor(RND()*4)]); save(); msg='<div style="font-size:46px">'+dr[0]+'</div><b>'+dr[1]+'</b><br>'+dr[2]+'<br><br>'+(isNew?'✨ 새 꿈 일기가 적혔어요!':'(이미 꾼 꿈이에요)')+' <b>+'+rw+'벨</b>'; T2.stamp&&T2.stamp('dream'); }
        else msg='<div style="font-size:46px">😌</div>푹 잤어요! 🌸 평온 버프 30분.<br>(오늘의 꿈은 이미 꿨어요)'; el.appendChild(h('div','text-align:center;line-height:1.6',msg+'<br><span style="font-size:12px;color:#8a7a64">🌸 평온 버프(주민 호감도 +50%) 30분 획득</span>')); el.appendChild(T2.btn('일어나기','b',api.close)); },2200); })); el.appendChild(T2.btn('취소','k',api.close)); }); }
X.MODELS.bed=function(g){ bx(g,0x9c7a4e,0,0.22,0,1.0,0.25,1.9); bx(g,0xf4efe6,0,0.42,0.05,0.92,0.16,1.74); bx(g,0xe8808a,0,0.46,-0.1,0.9,0.05,1.1); bx(g,0xffffff,0,0.5,0.68,0.6,0.1,0.3); bx(g,0x7a5a38,0,0.55,0.98,1.0,0.7,0.08); };
X.FURN.bed=['침대','🛏️',{wood:8,weed:6,clay:1},700]; X.FACT.bed=function(o,add){ add('😴 자러 가기','g',function(){ setTimeout(function(){ sleepNow(o); },60); }); };
X.RECIPE_PRICE=X.RECIPE_PRICE||{}; try{ X.A().rec.bed=1; }catch(e){}
X.MODELS.snowman=function(g){ sp(g,0xffffff,0,0.35,0,0.38); sp(g,0xffffff,0,0.88,0,0.27); sp(g,0xffffff,0,1.3,0,0.2); sp(g,0x222222,-0.07,1.34,-0.17,0.03); sp(g,0x222222,0.07,1.34,-0.17,0.03); var c=cn(g,0xff8a2a,0,1.28,-0.22,0.03,0.2); c.rotation.x=-PI/2; cy(g,0x2a2a30,0,1.52,0,0.2,0.18); cy(g,0x2a2a30,0,1.43,0,0.3,0.03); ring(g,0xe03a3a,0,1.1,0,0.19,0.04,PI/2); };
X.FURN.snowman=['눈사람','⛄',{},400,1];
X.MODELS.rainbow_lamp=function(g){ cy(g,0x7a5a38,0,0.5,0,0.05,1.0); ['0xe03a3a','0xf0902a','0xf0d040','0x5ab45a','0x4a8ad0'].forEach(function(c,i){ var r=ring(g,EM(+c,0.55),0,1.15,0,0.34-i*0.045,0.025); r.scale.set(1,1,1); r.rotation.x=0; }); };
X.FURN.rainbow_lamp=['무지개 등','🌈',{},1500,1];
var WXA={snow:['⛄ 눈사람 만들기','눈을 굴려 눈사람을 만들어요. 하루 한 번 가구로 가질 수 있어요.',function(done){ rollGame('❄️',done); }],
 rain:['🐸 물웅덩이 첨벙','빗속을 첨벙첨벙! 개구리나 달팽이를 만날지도 몰라요.',null],clear:['🌈 하늘 올려보기','맑은 날엔 무지개나 별똥별을 볼 수 있어요.',null]};
function rollGame(em,done){ T2.modal('⛄ 눈 굴리기',function(el,api){ var n=0, need=18, left=8; var info=h('div','text-align:center;font-weight:800','연타! '+left+'초 안에 '+need+'번 눌러요'); var big=h('button','display:block;margin:12px auto;font-size:64px;border:0;background:#eaf4ff;border-radius:50%;width:140px;height:140px;cursor:pointer;transition:transform .05s',em); var bar=h('div','height:10px;background:#eadcc2;border-radius:6px;overflow:hidden'); var fill=h('i','display:block;height:100%;width:0;background:#4aa8e8'); bar.appendChild(fill); el.appendChild(info); el.appendChild(big); el.appendChild(bar); var t0=T2.now(), fin=false;
  big.onclick=function(){ if(fin) return; n++; big.style.transform='scale('+(0.8+Math.min(0.9,n/need))+')'; fill.style.width=Math.min(100,n/need*100)+'%'; T2.beep&&T2.beep(400+n*20,0.04); if(n>=need) end(true); };
  var iv=setInterval(function(){ var l=Math.max(0,8-(T2.now()-t0)/1000); info.textContent='연타! '+Math.ceil(l)+'초 · '+n+'/'+need; if(l<=0) end(false); },100);
  function end(ok){ if(fin) return; fin=true; clearInterval(iv); big.disabled=true; info.textContent=ok?'🎉 대성공!':'😅 아쉽다! 다시 도전해요'; setTimeout(function(){ api.close(); done(ok); },700); } },{onClose:function(){}}); }
function wxDaily(k){ var cz=CZ(); cz.wxd=cz.wxd||{}; return cz.wxd[k]===ymd(); }
function wxMark(k){ var cz=CZ(); cz.wxd=cz.wxd||{}; cz.wxd[k]=ymd(); save(); }
Tabs.wx={label:'🌤️ 날씨',render:function(el,re,api){ var w=wk(), sn=T2.season(), hr=T2.hour(), night=T2.night()>0.5; var names={clear:'☀️ 맑음',rain:'🌧️ 비',storm:'⛈️ 폭풍',snow:'❄️ 눈',fog:'🌫️ 안개'}; el.appendChild(h('div','font-weight:900;font-size:16px;margin-bottom:4px',(names[w]||'☀️ 맑음')+' · '+({spring:'봄',summer:'여름',autumn:'가을',winter:'겨울'}[sn])+' · '+Math.floor(hr)+'시'));
  el.appendChild(h('div','font-size:12px;color:#8a7a64;margin-bottom:8px','날씨와 계절, 시간대에 맞는 놀이가 열려요. 비 오는 날엔 우산을 쓰고 다녀요 ☔'));
  function act(name,desc,key,fn,disabled){ var done=wxDaily(key); row(el,name.split(' ')[0],'<b>'+name.slice(name.indexOf(' ')+1)+'</b><br><span style="font-weight:600;font-size:11px;color:#8a7a64">'+desc+'</span>',[sb(disabled?'지금은 불가':done?'오늘 완료':'해보기',disabled||done?'k':'g',function(){ if(disabled||done) return; fn(); })]); }
  if(w==='snow') act('⛄ 눈사람 만들기','연타해서 눈을 굴려요 → 눈사람 가구','snow',function(){ api.close(); setTimeout(function(){ rollGame('❄️',function(ok){ if(ok){ wxMark('snow'); addBag('furn_snowman'); addBag('wx_snowball',3); st('wxplay'); save(); toast('⛄ 눈사람 완성! 주머니에 넣었어요 (+눈 뭉치 3)'); T2.confetti(14); T2.stamp&&T2.stamp('snowman'); } else toast('눈이 뭉쳐지지 않았어요. 다시!'); }); },80); },false);
  else act('⛄ 눈사람 만들기','눈이 오는 날에만 가능해요','snow',function(){},true);
  if(w==='rain'||w==='storm') act('🐸 물웅덩이 첨벙','개구리·달팽이를 만날지도 몰라요','rain',function(){ wxMark('rain'); st('wxplay'); var r=RND(); if(r<0.4){ addBag('bug_snail'); toast('🐌 달팽이를 찾았어요!'); } else if(r<0.7){ addBag('wx_drop',2); toast('💧 빗방울 유리구슬 2개!'); } else { gain(150); toast('🐸 개구리가 개굴! 팁 +150벨'); } save(); re(); },false);
  else act('🐸 물웅덩이 첨벙','비 오는 날에만 가능해요','rain',function(){},true);
  var rb=window.WEATHER&&WEATHER.rainbow>0.25; act('🌈 무지개 소원','무지개가 뜬 날, 소원을 빌면 행운 버프 20분','rainbow',function(){ wxMark('rainbow'); X.setBuff('luck',1200000); st('wxplay'); T2.stamp&&T2.stamp('rainbow'); toast('🌈 소원을 빌었어요! 🍀 행운 버프 20분'); re(); },!rb);
  act('🌠 별똥별 소원','맑은 밤(20시~4시)에 별똥별 조각을 주워요','star',function(){ wxMark('star'); addBag('wx_star'); st('wxplay'); X.setBuff('luck',900000); toast('🌠 별똥별 조각을 주웠어요! 🍀 행운 15분'); save(); re(); },!(night&&w==='clear'));
  act(sn==='spring'?'🌸 벚꽃잎 모으기':sn==='autumn'?'🍁 낙엽 모으기':sn==='summer'?'🍉 시원한 수박 먹기':'🧤 따끈한 코코아','계절 간식과 소품을 얻어요','season',function(){ wxMark('season'); st('wxplay'); if(sn==='spring'){ addBag('wx_petal',3); toast('🌸 벚꽃잎 3장!'); } else if(sn==='autumn'){ addBag('wx_leaf',3); toast('🍁 단풍잎 3장!'); } else { gain(200); X.setBuff('calm',900000); toast('😋 기분 좋아졌어요! +200벨'); } save(); re(); },false);
  el.appendChild(h('div','font-weight:900;margin:12px 0 4px','💤 꿈 일기 ('+Object.keys(CZ().dream).length+'/'+DREAMS.length+')')); var g=h('div','display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:6px'); DREAMS.forEach(function(d,i){ var has=CZ().dream[i]; var c=h('div','background:#fff;border:2px solid #f0e2c8;border-radius:12px;padding:6px 3px;text-align:center;font-size:11px;'+(has?'':'filter:grayscale(1);opacity:.45'),'<div style="font-size:24px">'+(has?d[0]:'❔')+'</div>'+(has?d[1]:'???')); g.appendChild(c); }); el.appendChild(g); el.appendChild(h('div','font-size:11px;color:#8a7a64;margin-top:6px','🛏️ DIY로 침대를 만들어 마을에 놓고 누우면 꿈을 꿔요.')); }};
/* 비 올 때 우산 */
function umbrellaTick(){ var G3c=window.G3&&G3.chars; if(!G3c) return; var wet0=hubOK()&&!(window.BUS&&BUS.riding)&&!(window.TAXI&&TAXI.active)&&!(window.TRAFFIC&&TRAFFIC.riding)&&!(window.CABLE&&CABLE.riding)&&(wk()==='rain'||wk()==='storm'||wk()==='snow'), W=CZ().wear, st3=window.G3&&G3.state(); ['P','M3'].forEach(function(k){ var ch=G3c[k]; if(!ch||!ch.group) return; var sq=st3&&st3[k], rainy=wet0&&!(sq&&COL.inWater(sq.px,sq.pz)&&window.SWIM&&SWIM.on); /* 헤엄칠 때와 버스·택시 안에서는 접는다 */ if(rainy&&!umbrella[k]){ try{ umbrella[k]=mkUmbrella(); umbrella[k].position.set(-0.033,0,-0.031); ch.group.add(umbrella[k]); }catch(e){ console.warn('[umbrella]',e&&e.message); umbrella[k]=new T.Group(); } } else if(!rainy&&umbrella[k]){ ch.group.remove(umbrella[k]); umbrella[k]=null; if(ch.armR) ch.armR.rotation.set(0,0,-0.18); }
    // 우산을 쓰는 동안: 오른팔을 앞으로 올려 손잡이를 쥔다 (걸을 때는 살짝 출렁)
    if(umbrella[k]&&ch.armR){ var wob=ch.group.userData&&ch.group.userData.moving?Math.sin(performance.now()*0.008)*0.04:Math.sin(performance.now()*0.002)*0.012; ch.armR.rotation.set(-0.8+wob,0,0.535); } }); }

/* ═══════════════ 🛤️ 지형 편집 (길·꽃밭·연못) ═══════════════ */
var TILE={stone:['돌길',0x9a9aa2,6],brick:['벽돌길',0xc0643c,8],wood:['나무길',0xa8824e,6],sand:['모랫길',0xe8d49a,4],bed:['꽃밭',0x7a5238,14],pond:['연못',0x5ab0e8,25],grass:['잔디 패치',0x6bc060,3]};
var TMAX=400, tileMesh={}, root=null, brush={on:false,type:'stone',paint:false,last:null,erase:false}, brushBar=null, ghost=null, lastDir=[0,1];
function tileMat(k){ var m=window.G3.mat(TILE[k][1],{roughness:k==='pond'?0.25:0.95}); if(k==='pond'){ m.emissive=new T.Color(0x2a78c0); m.emissiveIntensity=0.35; } return m; }
function rebuildTiles(){ var tiles=window.CZ_TILES=CZ().tiles; if(window.SCATTER) SCATTER.reset(); Object.keys(TILE).forEach(function(k){ var im=tileMesh[k]; if(!im){ im=new T.InstancedMesh(new T.BoxGeometry(1,1,1),tileMat(k),TMAX); im.frustumCulled=false; root.add(im); tileMesh[k]=im; } var n=0, m4=new T.Matrix4(), q=new T.Quaternion(), s=new T.Vector3(), p=new T.Vector3();
    tiles.forEach(function(t){ if(t.t!==k||n>=TMAX) return; var gy=GH(t.x,t.z), hgt=k==='pond'?0.03:0.07; p.set(t.x,gy+(k==='pond'?0.015:0.035),t.z); s.set(k==='bed'?0.98:1.0,hgt,k==='bed'?0.98:1.0); m4.compose(p,q,s); im.setMatrixAt(n++,m4); });
    im.count=n; im.instanceMatrix.needsUpdate=true; });
  // 꽃밭 꽃 장식
  if(!root.userData.bedDeco){ root.userData.bedDeco=new T.Group(); root.add(root.userData.bedDeco); } var bd=root.userData.bedDeco; while(bd.children.length) bd.remove(bd.children[0]);
  tiles.forEach(function(t,i){ if(t.t!=='bed') return; var gy=GH(t.x,t.z), cols=[0xff5a7a,0xffd23a,0xff9acb,0xffffff,0x8a5ad0]; for(var k=0;k<3;k++){ var a=T2.hash(i*9+k)*PI*2, rr=0.22+T2.hash(i*5+k)*0.18; sp(bd,M(cols[(i+k)%5]),t.x+Math.cos(a)*rr,gy+0.14,t.z+Math.sin(a)*rr,0.07,0.07,0.07); cy(bd,M(0x4aa04a),t.x+Math.cos(a)*rr,gy+0.08,t.z+Math.sin(a)*rr,0.012,0.14); } }); }
function cellOf(x,z){ return [Math.round(x),Math.round(z)]; }
function tileAt(x,z){ var tl=CZ().tiles; for(var i=0;i<tl.length;i++) if(tl[i].x===x&&tl[i].z===z) return i; return -1; }
function putTile(x,z,type,silent){ var cz=CZ(); if(water(x,z)||!hubOK()) return false; if(!brush.erase){ var why=T2.pave(x,z)?'찻길과 인도에는 깔 수 없어요':(function(){ var q=COL.resolve(x,z,.08); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>.01; })()?'물건이 있는 자리예요':''; if(why){ if(!silent) toast('🛤️ '+why); return false; } } var i=tileAt(x,z); if(brush.erase){ if(i>=0){ cz.tiles.splice(i,1); rebuildTiles(); save(); return true; } return false; }
  if(i>=0&&cz.tiles[i].t===type) return false; if(cz.tiles.length>=TMAX&&i<0){ if(!silent) toast('더 깔 수 없어요 (최대 '+TMAX+'칸)'); return false; } var c=TILE[type][2]; if(A().bells<c){ toast('벨이 부족해요 🔔'); brush.paint=false; barRefresh(); return false; } gain(-c); if(i>=0) cz.tiles[i].t=type; else cz.tiles.push({x:x,z:z,t:type}); st('tilesPut'); rebuildTiles(); save(); return true; }
function frontCell(){ var P=T2.player(); return cellOf(P.px+lastDir[0]*1.2,P.pz+lastDir[1]*1.2); }
function barRefresh(){ if(!brushBar) return; brushBar.innerHTML=''; Object.keys(TILE).forEach(function(k){ var b=T2.btn(TILE[k][0]+' '+TILE[k][2],!brush.erase&&brush.type===k?'':'k',function(){ brush.type=k; brush.erase=false; barRefresh(); }); b.style.cssText+=';padding:6px 9px;font-size:12px;margin:2px'; brushBar.appendChild(b); });
  var e=T2.btn('🧽 지우기',brush.erase?'':'k',function(){ brush.erase=!brush.erase; barRefresh(); }); e.style.cssText+=';padding:6px 9px;font-size:12px;margin:2px'; brushBar.appendChild(e); var pn=T2.btn(brush.paint?'🖌️ 칠하는 중':'🖌️ 걸으며 칠하기',brush.paint?'g':'b',function(){ brush.paint=!brush.paint; brush.last=null; barRefresh(); }); pn.style.cssText+=';padding:6px 9px;font-size:12px;margin:2px'; brushBar.appendChild(pn);
  var pl=T2.btn('📍 앞에 놓기','g',function(){ var c=frontCell(); if(putTile(c[0],c[1],brush.type)) T2.beep&&T2.beep(560,0.05,'triangle',0.04); }); pl.style.cssText+=';padding:6px 9px;font-size:12px;margin:2px'; brushBar.appendChild(pl); var ex=T2.btn('✖ 끝내기','k',function(){ endBrush(); }); ex.style.cssText+=';padding:6px 9px;font-size:12px;margin:2px'; brushBar.appendChild(ex); brushBar.appendChild(h('div','width:100%;text-align:center;font-size:11px;font-weight:700;color:#6a5a44','🔔 '+comma(A().bells)+' · 한 칸 비용은 버튼 숫자')); }
function startBrush(){ if(!hubOK()){ toast('지금은 편집할 수 없어요'); return; } brush.on=true; brush.erase=false; if(!brushBar){ brushBar=h('div','position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:60;display:flex;flex-wrap:wrap;justify-content:center;max-width:96vw;background:rgba(255,253,247,.95);padding:6px;border-radius:16px;box-shadow:0 4px 14px rgba(0,0,0,.3)'); ['pointerdown','touchstart','mousedown','click'].forEach(function(ev){ brushBar.addEventListener(ev,function(e){ e.stopPropagation(); }); }); document.body.appendChild(brushBar); } brushBar.style.display='flex'; barRefresh(); toast('🛤️ 지형 편집: 타일을 고르고 앞에 놓거나 걸으며 칠해요'); }
function endBrush(){ brush.on=false; brush.paint=false; if(brushBar) brushBar.style.display='none'; if(ghost) ghost.visible=false; }
Tabs.terrain={label:'🛤️ 지형',render:function(el,re,api){ var tl=CZ().tiles, cnts={}; tl.forEach(function(t){ cnts[t.t]=(cnts[t.t]||0)+1; }); el.appendChild(X.bellBar());
  el.appendChild(h('div','font-size:12px;color:#8a7a64;margin-bottom:8px','길·꽃밭·연못 타일을 깔아 마을을 직접 설계해요. 타일은 걸어 다닐 수 있고, 걸으며 칠하기로 길을 쭉 그릴 수 있어요. (최대 '+TMAX+'칸)'));
  el.appendChild(T2.btn('🛤️ 편집 시작','g',function(){ api.close(); setTimeout(startBrush,80); }));
  var g=h('div','display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:6px;margin-top:8px'); Object.keys(TILE).forEach(function(k){ g.appendChild(h('div','background:#fff;border:2px solid #f0e2c8;border-radius:12px;padding:6px;text-align:center;font-size:12px','<div style="width:34px;height:34px;margin:0 auto 4px;border-radius:6px;background:#'+('000000'+TILE[k][1].toString(16)).slice(-6)+'"></div>'+TILE[k][0]+'<br>🔔'+TILE[k][2]+' · 보유 '+(cnts[k]||0))); }); el.appendChild(g);
  if(tl.length) el.appendChild(T2.btn('🗑 전부 지우기','k',function(){ T2.ask('깐 타일 '+tl.length+'칸을 모두 지울까요?',function(){ CZ().tiles=[]; rebuildTiles(); save(); re(); }); })); }};

/* ═══════════════ 🛒 마을 장터 ═══════════════ */
var CATN={bug:'🦋 곤충',fish:'🐟 물고기',fossil:'🦴 화석',flower:'💐 꽃',mat:'🪵 재료',dish:'🍳 요리',crop:'🥕 작물',animal:'🥚 축산물',isl:'🏝️ 섬 특산물',misc:'✨ 잡화'};
Z.defCat=function(k,n){ CATN[k]=n; };
function mkt(){ var d=ymd(), ks=Object.keys(CATN); var hot=ks[Math.floor(T2.hash(d*3+1)*ks.length)], cold=ks[Math.floor(T2.hash(d*3+2)*ks.length)]; if(cold===hot) cold=ks[(ks.indexOf(hot)+1)%ks.length]; return {hot:hot,cold:cold}; }
var STOCK=[['seed_tulip',60],['seed_rose',80],['seed_sunflower',70],['seed_cosmos',90],['sapling',320],['wood',90],['stone',110],['clay',140],['iron',220],['shell',110],['furn_pot',200],['furn_fence',120],['furn_chair',180]];
Z.MARKET_STOCK=STOCK;
function marketStock(){ var d=ymd(), out=[], used={}; for(var i=0;out.length<5&&i<40;i++){ var k=STOCK[Math.floor(T2.hash(d*11+i*5)*STOCK.length)]; if(!used[k[0]]){ used[k[0]]=1; out.push([k[0],Math.max(10,Math.round(k[1]*(0.8+T2.hash(d*17+i)*0.5)))]); } } return out; }
function barters(){ var d=ymd(), vs=(T2.vil&&T2.vil.VIL)||[], out=[]; var wants=['fruit'].concat(marketStock().map(function(s){ return s[0]; }).filter(function(k){ return item(k).k==='mat'; })),   /* 구할 수 있는 것만: 과일과 오늘 장터에 나온 재료 */ gives=[['furn_lamp',1,'가로등'],['furn_pot',1,'화분'],['seed_cosmos',3,'코스모스 씨앗'],['sapling',2,'묘목'],['iron',2,'철광석'],['wx_star',1,'별똥별 조각']]; for(var i=0;i<3&&vs.length;i++){ var v=vs[Math.floor(T2.hash(d*5+i)*vs.length)], w=wants[Math.floor(T2.hash(d*7+i*3)*wants.length)], n=2+Math.floor(T2.hash(d*9+i)*4), gv=gives[Math.floor(T2.hash(d*13+i*2)*gives.length)]; out.push({i:i,v:v,w:w,n:n,g:gv}); } return out; }
function openMarket(){ if(T2.anyModal()) return; var hr=T2.hour(); if(hr<8||hr>=21){ toast('🛒 장터는 08시~21시에 열어요'); return; } T2.stamp&&T2.stamp('market');
  X.tabsModal('🛒 마을 장터',{sell:{label:'📈 시세',render:function(el,re){ var m=mkt(); el.appendChild(X.bellBar()); el.appendChild(h('div','background:#fff3dc;border-radius:12px;padding:8px 10px;margin-bottom:8px;font-size:13px;font-weight:700','🔥 오늘의 인기: <b>'+CATN[m.hot]+'</b> (+40%) &nbsp; ❄️ 오늘의 비인기: <b>'+CATN[m.cold]+'</b> (−20%)<br><span style="font-size:11px;font-weight:600;color:#8a7a64">장터에서 팔면 너굴 상점과 다른 시세로 계산돼요. 인기 품목은 모아서 팔아 보세요!</span>'));
      var ids=Object.keys(A().bag).filter(function(k){ return A().bag[k]>0; }); var any=false; ids.sort(function(a,b){ return X.kindOrder(item(a).k)-X.kindOrder(item(b).k); }).forEach(function(id){ var it=item(id); if(!it.p||it.raw||it.k==='furn'&&false) return; any=true; var cat=it.k==='isl'||id.indexOf('isl_')===0?'isl':it.k, mul=cat===m.hot?1.4:cat===m.cold?0.8:1.0; var pr=Math.round(it.p*mul*(X.buffOn('rich')?1.15:1)); row(el,it.e,it.n+' ×'+A().bag[id]+'<br><span style="font-weight:600;font-size:11px;color:'+(mul>1?'#d9602a':mul<1?'#4a7ab0':'#8a7a64')+'">'+(mul>1?'▲ ':mul<1?'▼ ':'')+comma(pr)+'벨'+(mul!==1?' (기본 '+comma(it.p)+')':'')+'</span>',[sb('1개','',function(){ sellHere(id,1,pr,re); }),sb('모두','g',function(){ sellHere(id,A().bag[id],pr,re); })]); }); if(!any) el.appendChild(h('div','text-align:center;color:#8a7a64;padding:20px','팔 물건이 없어요.')); }},
   buy:{label:'🏷️ 오늘의 특가',render:function(el,re){ el.appendChild(X.bellBar()); el.appendChild(h('div','font-size:12px;color:#8a7a64;margin-bottom:6px','매일 5가지가 다른 가격으로 나와요.')); marketStock().forEach(function(s){ var it=item(s[0]); row(el,it.e,it.n,[sb('🔔 '+comma(s[1]),'',function(){ X.buy(s[0],1,s[1],re); })]); }); }},
   barter:{label:'🤝 물물교환',render:function(el,re){ var done=CZ().barter&&CZ().barter.d===ymd()?CZ().barter.done:{}; el.appendChild(h('div','font-size:12px;color:#8a7a64;margin-bottom:6px','주민들이 장터에 와서 물건을 맞바꾸자고 해요. 교환하면 호감도도 올라요! (하루 1번씩)')); var bs=barters(); if(!bs.length) el.appendChild(h('div','padding:14px;color:#8a7a64','오늘은 거래 제안이 없어요.')); bs.forEach(function(b){ var wi=item(b.w), has=bag(b.w)>=b.n, dn=done[b.i]; row(el,b.v.e,'<b>'+b.v.n+'</b>: “'+wi.e+' '+wi.n+' '+b.n+'개 주면 '+(b.g[0]==='wx_star'?'🌠':item(b.g[0]).e)+' '+b.g[2]+' '+b.g[1]+'개 줄게!”',[sb(dn?'완료':has?'교환':'재료 부족',dn?'k':has?'g':'k',function(){ if(dn||!has) return; var cz=CZ(); if(!cz.barter||cz.barter.d!==ymd()) cz.barter={d:ymd(),done:{}}; cz.barter.done[b.i]=1; addBag(b.w,-b.n); addBag(b.g[0],b.g[1]); try{ T2.vil.addFr(b.v,3); }catch(e){} st('barter'); save(); toast('🤝 교환 성공! '+b.v.n+'와(과) 더 친해졌어요'); re(); })]); }); }}},'sell'); }
function sellHere(id,n,pr,re){ var c=Math.min(n,bag(id)); if(c<=0) return; addBag(id,-c); gain(pr*c); st('sold',c); save(); toast('🔔 +'+comma(pr*c)+'벨'); T2.beep&&T2.beep(740,0.06,'triangle',0.05); re(); }
Z.openMarket=openMarket; Z.stockHas=function(id){ return marketStock().some(function(s){ return s[0]===id; }); };

/* ═══════════════ 월드 빌드/업데이트 ═══════════════ */
var CLO=null, MKT=null;
G3.register('cozy_a',{
  build:function(G){ root=new T.Group(); root.name='cozy_a'; G.scene.add(root);
    var P0=T2.freeSpot; var cp=P0(-12,-4,3,30); /* 찾은 자리는 나중에 난 찻길(z -14~-10)에 앞이 걸친다 → 집 하나 깊이만큼 물린다 */ if(cp[1]<-8) cp=[cp[0],cp[1]+4]; var cg=GH(cp[0],cp[1]); T2.reserve(cp[0],cp[1],4.5); X.house(root,cp[0],cp[1],cg,0xf6d8e0,0xd0648a,4.0,3.0); plate(root,'아기자기 옷가게','👗 10~21시 · 옷/염색','#c0507a',3.2,0.7,cp[0],cg+2.28,cp[1]-1.8,PI); if(COL.box) COL.box(cp[0],cp[1],2.1,1.5); var cx=cp[0], cz2=cp[1]-3.0; padRing(root,cx,cz2,0xe8809a,GH(cx,cz2)); CLO={x:cx,z:cz2}; T2.spot({id:'cz_cloth',x:cx,z:cz2,r:2.0,label:function(){ var hr=T2.hour(); return (hr>=10&&hr<21)?'👗 옷가게 들어가기':'🔒 옷가게 (10~21시 영업)'; },act:openClothShop});
    var mp=P0(13,16,2.8,26), mg=GH(mp[0],mp[1]); T2.reserve(mp[0],mp[1],4); [-1.3,0,1.3].forEach(function(s,i){ bx(root,0xb88a58,mp[0]+s*1.0,mg+0.5,mp[1],0.9,0.8,0.9); sp(root,M([0xe8453f,0x6bc060,0xffd24a][i]),mp[0]+s*1.0,mg+1.0,mp[1],0.34,0.2,0.34); }); [-1.9,1.9].forEach(function(s){ bx(root,0x6a4a30,mp[0]+s,mg+1.3,mp[1],0.1,2.6,0.1); }); bx(root,0xe8453f,mp[0],mg+2.6,mp[1],4.2,0.1,1.6); bx(root,0xffffff,mp[0],mg+2.58,mp[1],0.7,0.11,1.62); [-1.4,0.7].forEach(function(s){ bx(root,0xffffff,mp[0]+s,mg+2.58,mp[1],0.7,0.11,1.62); }); plate(root,'마을 장터','🛒 시세 · 특가 · 물물교환','#d9602a',2.8,0.6,mp[0],mg+3.1,mp[1]-0.8,PI); if(COL.box) COL.box(mp[0],mp[1],1.9,0.6); var mx=mp[0], mz=mp[1]-2.0; padRing(root,mx,mz,0xf0902a,GH(mx,mz)); MKT={x:mx,z:mz}; T2.spot({id:'cz_market',x:mx,z:mz,r:2.0,label:function(){ var hr=T2.hour(); return (hr>=8&&hr<21)?'🛒 마을 장터 둘러보기':'🔒 장터 (08~21시 영업)'; },act:openMarket});
    T2.late(rebuildTiles); applyOutfit();
    // 편집 고스트
    ghost=new T.Mesh(new T.BoxGeometry(1,0.08,1),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.4})); ghost.visible=false; root.add(ghost);
    X.tabsModal; Tabs.quest.badge=achPending;
  },
  update:function(dt,G){ if(!root) return; var S=G.state(), P=S.P, hub=S.MODE==='hub'; root.visible=hub; if(!hub){ if(brush.on) endBrush(); return; }
    if(Math.abs(P.vx||0)+Math.abs(P.vz||0)>0.05){ var l=Math.hypot(P.vx,P.vz); lastDir=[P.vx/l,P.vz/l]; }
    if(outfitDirty) applyOutfit(); umbrellaTick();
    if(brush.on){ var c=frontCell(); ghost.visible=true; ghost.position.set(c[0],GH(c[0],c[1])+0.08,c[1]); ghost.material.color.setHex(brush.erase?0xff4a4a:TILE[brush.type][1]);
      if(brush.paint){ var cp2=cellOf(P.px,P.pz); if(!brush.last||brush.last[0]!==cp2[0]||brush.last[1]!==cp2[1]){ brush.last=cp2; putTile(cp2[0],cp2[1],brush.type,true); } } }
  }
});
// 폰 탭 순서/배지: 폰이 열릴 때 퀘스트 완료 알림
setInterval(function(){ try{ if(!T2.hub()||T2.anyModal()) return; var n=achPending(); if(n>0&&Date.now()-(Z._lastNote||0)>600000){ Z._lastNote=Date.now(); toast('🏆 받을 수 있는 퀘스트·업적 보상이 '+n+'개 있어요! (📱 폰 > 🏆)'); } }catch(e){} },30000);
Z.startCam=startCam; Z.startBrush=startBrush; Z.sleepNow=sleepNow; Z.applyOutfit=function(){ outfitDirty=true; }; Z.equip=equip;
})();
