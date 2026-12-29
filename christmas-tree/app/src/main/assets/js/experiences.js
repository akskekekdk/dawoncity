/* experiences.js — 건물 안 체험 활동 (전역 EXP)
 *  방(MODE)이 등록된 체험과 맞으면 화면 아래에 체험 버튼이 뜨고, 누르면 전체화면 체험이 열린다.
 *  EXP.reg({id, match:RegExp, label, open(done)}) — open 은 전체화면 오버레이를 만들고, 끝낼 때 done() 호출.
 *  돈 모으기/퀘스트 같은 반복 요소 없음. 그냥 해 보는 체험.
 *
 *  ① stars  : 천문대 별 관측 — 지금 시각·위치(동탄 37.2°N)의 실제 별자리(밝은 별 ~70개, 별자리선), 달, 은하수.
 *             드래그로 하늘을 돌리고, 슬라이더로 망원경 배율. 화면 가득 별.
 */
(function(){
  var EXP=window.EXP={ list:[], active:null };
  EXP.reg=function(e){ EXP.list.push(e); return e; };
  var PI=Math.PI, D2R=PI/180;
  function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
  function fontKR(px,w){ return (w||'700')+' '+px+'px "Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif'; }

  /* ───────── UI: 체험 버튼(맞는 체험이 여럿이면 세로로 쌓임) ───────── */
  var box=document.createElement('div'); box.id='btnExp'; box.hidden=true;
  box.style.cssText='position:fixed;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 76px);display:flex;flex-direction:column;gap:8px;align-items:flex-end;z-index:60';
  function attach(){ if(document.body&&!box.parentNode) document.body.appendChild(box); } document.addEventListener('DOMContentLoaded',attach); attach();
  box.addEventListener('pointerdown',function(e){ e.stopPropagation(); });
  var cur=[], curKey='';
  function roomId(){ try{ return (typeof MODE!=='undefined')?MODE:'hub'; }catch(e){ return 'hub'; } }
  setInterval(function(){
    var id=roomId(), f=[]; if(id!=='hub' && !EXP.active){ for(var i=0;i<EXP.list.length;i++){ if(EXP.list[i].match.test(id)) f.push(EXP.list[i]); } }
    var key=f.map(function(e){ return e.id; }).join(',');
    if(key!==curKey){ curKey=key; cur=f; box.innerHTML=''; f.forEach(function(e){ var b=document.createElement('button'); b.textContent=e.label;
        b.style.cssText='height:46px;padding:0 18px;border-radius:23px;border:2px solid #fff;background:#5a6ad8;color:#fff;font:800 16px system-ui,sans-serif;box-shadow:0 3px 10px rgba(0,0,0,.35);touch-action:manipulation';
        b.addEventListener('click',function(ev){ ev.stopPropagation(); open(e); }); box.appendChild(b); }); box.hidden=!f.length; } },300);
  function open(e){ if(EXP.active) return; box.hidden=true; try{ joy.active=false; joy.dx=joy.dy=0; }catch(er){}
    EXP.active=e; e.open(function(){ EXP.active=null; box.hidden=!cur.length; }); }

  /* 전체화면 오버레이 만들기 공통 */
  { var st=document.createElement('style'); st.textContent='@media (orientation:landscape) and (max-height:520px){.exT{flex:0 1 26vw!important;font-size:12.5px!important;line-height:1.35}.exT+*{margin-left:auto}}'; document.head.appendChild(st); }   /* 가로로 눕힌 전화기: 제목을 왼쪽 좁은 칸에 모아 가운데 안내 글과 겹치지 않게 */
  EXP.overlay=function(bg){ var o=document.createElement('div'); o.style.cssText='position:fixed;inset:0;z-index:9000;background:'+(bg||'#000')+';touch-action:none;user-select:none;-webkit-user-select:none';
    ['pointerdown','pointermove','pointerup','touchstart','touchmove','click'].forEach(function(t){ o.addEventListener(t,function(e){ e.stopPropagation(); },{passive:true}); });
    document.body.appendChild(o); /* 두 줄 넘게 접힌 제목은 7초 뒤 이름만 남긴다(안내 글과 겹치지 않게) */ setTimeout(function(){ var t=o.querySelector('.exT'); if(!t||t.offsetHeight<26) return; var x=t.textContent; setTimeout(function(){ if(t.textContent===x&&x.indexOf(' — ')>0) t.textContent=x.split(' — ')[0]; },7000); },60); return o; };
  EXP.btn=function(txt,css,fn){ var b=document.createElement('button'); b.textContent=txt; b.style.cssText='border:1.5px solid rgba(255,255,255,.8);background:rgba(20,28,60,.72);color:#fff;border-radius:18px;padding:7px 14px;font:700 14px system-ui,sans-serif;'+(css||''); b.addEventListener('click',function(e){ e.stopPropagation(); fn(e); }); return b; };

  /* ═════════ ① 별 관측 ═════════ */
  // [ra(h), dec(°), mag, 이름]
  var ST=[
   [6.752,-16.716,-1.46,'시리우스'],[14.261,19.182,-0.05,'아크투루스'],[18.616,38.784,0.03,'직녀성(베가)'],[5.278,45.998,0.08,'카펠라'],[5.242,-8.202,0.13,'리겔'],
   [7.655,5.225,0.34,'프로키온'],[5.919,7.407,0.5,'베텔게우스'],[19.846,8.868,0.77,'견우성(알타이르)'],[4.599,16.509,0.85,'알데바란'],[16.490,-26.432,1.06,'안타레스'],
   [13.420,-11.161,0.97,'스피카'],[7.755,28.026,1.14,'폴룩스'],[22.961,-29.622,1.16,'포말하우트'],[20.690,45.280,1.25,'데네브'],[10.140,11.967,1.35,'레굴루스'],
   [7.577,31.888,1.58,'카스토르'],[5.419,6.350,1.64,'벨라트릭스'],[5.438,28.608,1.65,'엘나트'],[5.603,-1.202,1.69,'알닐람'],[5.679,-1.943,1.74,'알니탁'],
   [5.533,-0.299,2.23,'민타카'],[5.796,-9.670,2.06,'사이프'],[11.062,61.751,1.79,'두베'],[11.031,56.382,2.37,'메라크'],[11.897,53.695,2.44,'페크다'],
   [12.257,57.033,3.31,'메그레즈'],[12.900,55.960,1.77,'알리오스'],[13.399,54.925,2.27,'미자르'],[13.792,49.313,1.86,'알카이드'],[2.530,89.264,1.98,'북극성'],
   [0.675,56.537,2.24,'쉐달'],[0.153,59.150,2.27,'카프'],[0.945,60.717,2.47,'감마 카시오페이아'],[1.430,60.235,2.68,'루크바'],[1.907,63.670,3.35,'세긴'],
   [11.818,14.572,2.14,'데네볼라'],[10.333,19.842,2.28,'알기에바'],[3.405,49.861,1.79,'미르파크'],[0.140,29.090,2.06,'알페라츠'],[1.162,35.621,2.05,'미라크'],
   [2.065,42.330,2.1,'알마크'],[2.120,23.463,2.0,'하말'],[20.370,40.257,2.2,'사드르'],[19.512,27.960,3.2,'알비레오'],[20.770,33.970,2.5,'기에나'],
   [17.560,-37.104,1.6,'샤울라'],[17.622,-42.998,1.87,'사르가스'],[16.005,-22.622,2.3,'디슈바'],[16.091,-19.805,2.6,'그라피아스'],[18.403,-34.385,1.85,'카우스 오스트랄리스'],
   [18.921,-26.297,2.05,'눈키'],[9.460,-8.659,2.0,'알파르드'],[17.582,12.560,2.07,'라스알하게'],[14.845,74.156,2.08,'코카브'],[15.345,71.834,3.0,'페르카드'],
   [17.943,51.489,2.2,'엘타닌'],[15.578,26.715,2.2,'알페카'],[21.736,9.875,2.4,'에니프'],[23.079,15.205,2.5,'마르카브'],[23.063,28.083,2.4,'쉬트'],[0.220,15.184,2.8,'알게니브'],
   [20.188,-0.82,3.0,'알레스카'],[19.771,10.613,2.7,'감마 독수리'],[17.5,-37.3,3.0,'레사스'],[15.283,-9.383,2.6,'주벤엘게누비'],[14.111,-36.37,2.1,'므누'],[9.220,2.31,3.1,'히드라']
  ];
  var BYN={}; ST.forEach(function(s,i){ BYN[s[3]]=i; });
  // 별자리선 (이름 쌍)
  var CON=[
   ['오리온',[['베텔게우스','벨라트릭스'],['벨라트릭스','민타카'],['민타카','알닐람'],['알닐람','알니탁'],['알니탁','베텔게우스'],['알니탁','사이프'],['민타카','리겔'],['리겔','사이프']]],
   ['북두칠성',[['두베','메라크'],['메라크','페크다'],['페크다','메그레즈'],['메그레즈','두베'],['메그레즈','알리오스'],['알리오스','미자르'],['미자르','알카이드']]],
   ['카시오페이아',[['카프','쉐달'],['쉐달','감마 카시오페이아'],['감마 카시오페이아','루크바'],['루크바','세긴']]],
   ['백조',[['데네브','사드르'],['사드르','알비레오'],['기에나','사드르']]],
   ['거문고',[['직녀성(베가)','알비레오']]],
   ['전갈',[['그라피아스','디슈바'],['디슈바','안타레스'],['안타레스','샤울라'],['샤울라','사르가스']]],
   ['사자',[['레굴루스','알기에바'],['알기에바','데네볼라'],['레굴루스','데네볼라']]],
   ['쌍둥이',[['카스토르','폴룩스']]],
   ['페가수스',[['마르카브','쉬트'],['쉬트','알페라츠'],['알페라츠','알게니브'],['알게니브','마르카브']]],
   ['안드로메다',[['알페라츠','미라크'],['미라크','알마크']]],
   ['독수리',[['알레스카','견우성(알타이르)'],['견우성(알타이르)','감마 독수리']]],
   ['작은곰',[['북극성','코카브'],['코카브','페르카드']]],
   ['궁수',[['카우스 오스트랄리스','눈키']]]
  ];
  var CONLAB={'오리온':'베텔게우스','북두칠성':'메그레즈','카시오페이아':'감마 카시오페이아','백조':'사드르','거문고':'직녀성(베가)','전갈':'안타레스','사자':'알기에바','쌍둥이':'카스토르','페가수스':'알페라츠','안드로메다':'미라크','독수리':'견우성(알타이르)','작은곰':'코카브','궁수':'눈키'};
  var INFO={'시리우스':'밤하늘에서 가장 밝은 별. 약 8.6광년.','북극성':'거의 움직이지 않아 북쪽을 알려 줘요. 약 430광년.','직녀성(베가)':'칠월칠석의 직녀. 약 25광년.','견우성(알타이르)':'칠월칠석의 견우. 약 17광년.','베텔게우스':'곧 폭발할지도 모르는 붉은 초거성.','리겔':'오리온의 푸른 발끝. 약 860광년.','안타레스':'전갈의 붉은 심장.','스피카':'처녀자리의 푸른 별. 약 250광년.','아크투루스':'봄 하늘의 주황빛 별. 약 37광년.','데네브':'백조의 꼬리. 약 2,600광년.','카펠라':'마차부자리에서 가장 밝은 별. 약 43광년.','알데바란':'황소의 붉은 눈. 약 65광년.','프로키온':'작은개자리의 별. 약 11광년.','레굴루스':'사자의 심장. 약 79광년.','미자르':'육안으로 쌍성(알코르)을 볼 수 있어요.','두베':'북두칠성 국자의 끝. 이걸 이어 북극성을 찾아요.','카스토르':'쌍둥이자리의 형. 사실 여섯 개의 별.','폴룩스':'쌍둥이자리의 동생. 약 34광년.','알비레오':'망원경으로 보면 금빛과 푸른빛 쌍성.'};
  // 은하(갈락틱) → 적도 변환 행렬(전치)
  var GR=[[-0.0548755604,-0.8734370902,-0.4838350155],[0.4941094279,-0.4448296300,0.7469822445],[-0.8676661490,-0.1980763734,0.4559837762]];

  function jd(d){ return d.getTime()/86400000+2440587.5; }
  function lst(d,lonDeg){ var D=jd(d)-2451545.0, g=18.697374558+24.06570982441908*D; return (((g+lonDeg/15)%24)+24)%24; }   // 시
  function eqToHor(raH,decDeg,lstH,latDeg){
    var H=(lstH-raH)*15*D2R, dec=decDeg*D2R, lat=latDeg*D2R;
    var sa=Math.sin(dec)*Math.sin(lat)+Math.cos(dec)*Math.cos(lat)*Math.cos(H), alt=Math.asin(sa);
    var az=Math.atan2(-Math.cos(dec)*Math.sin(H), Math.sin(dec)*Math.cos(lat)-Math.cos(dec)*Math.sin(lat)*Math.cos(H));   // 북=0, 동=90°
    return [az,alt]; }
  function moonPos(d){ var D=jd(d)-2451545.0, Lm=(218.316+13.176396*D)*D2R, M=(134.963+13.064993*D)*D2R, F=(93.272+13.229350*D)*D2R;
    var lon=Lm+6.289*D2R*Math.sin(M), lat=5.128*D2R*Math.sin(F), eps=23.439*D2R;
    var ra=Math.atan2(Math.sin(lon)*Math.cos(eps)-Math.tan(lat)*Math.sin(eps),Math.cos(lon)), dec=Math.asin(Math.sin(lat)*Math.cos(eps)+Math.cos(lat)*Math.sin(eps)*Math.sin(lon));
    var Ls=(280.460+0.9856474*D)*D2R, phase=((lon-Ls)%(2*PI)+2*PI)%(2*PI);     // 0=삭 π=보름
    return {ra:((ra/D2R/15)%24+24)%24, dec:dec/D2R, phase:phase}; }

  function rng(seed){ var s=seed>>>0; return function(){ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }

  EXP.reg({ id:'stars', match:/^(observatory|dx_obs.*|dx_sci__up|dx_sci_up)$/, label:'🔭 별 관측하기', open:function(done){
    var LAT=37.2, LON=127.1;                         // 동탄(화성) 부근
    var o=EXP.overlay('#02030a'), cv=document.createElement('canvas'); cv.style.cssText='position:absolute;inset:0;width:100%;height:100%'; o.appendChild(cv);
    var W=0,H=0,dpr=Math.min(2,window.devicePixelRatio||1), g=cv.getContext('2d');
    function fit(){ W=window.innerWidth; H=window.innerHeight; cv.width=W*dpr; cv.height=H*dpr; g.setTransform(dpr,0,0,dpr,0,0); } fit(); window.addEventListener('resize',fit);
    // 은하수/희미한 별(은하면에 몰려 있음)
    var R=rng(20241209), FAINT=[]; for(var i=0;i<9000;i++){
      var onBand=R()<0.62, l=R()*2*PI, b=onBand?(R()+R()+R()-1.5)*0.34:Math.asin(R()*2-1);
      var xg=Math.cos(b)*Math.cos(l), yg=Math.cos(b)*Math.sin(l), zg=Math.sin(b);
      var xe=GR[0][0]*xg+GR[0][1]*yg+GR[0][2]*zg, ye=GR[1][0]*xg+GR[1][1]*yg+GR[1][2]*zg, ze=GR[2][0]*xg+GR[2][1]*yg+GR[2][2]*zg;
      FAINT.push({ra:((Math.atan2(ye,xe)/D2R/15)%24+24)%24, dec:Math.asin(ze)/D2R, m:3.4+R()*3.4, glow:onBand&&R()<0.07, tw:R()*6}); }
    var flow=0, t0=new Date(), offH=0, A0=180*D2R, a0=42*D2R, fov=60, sel=-1, showLines=true, showNames=true, meteors=[], tw=0, alive=true, lastT=performance.now();
    // 처음 시각이 낮이면 밤 시각으로(천문대 돔은 늘 밤)
    function now(){ return new Date(t0.getTime()+offH*3600000+(performance.now()-lastT0)*0); }
    var lastT0=performance.now();
    var proj=[];   // 화면에 그려진 별 {x,y,i}
    // 입력
    var drag=null, pinch=null, pts={};
    o.addEventListener('pointerdown',function(e){ pts[e.pointerId]=[e.clientX,e.clientY]; var n=Object.keys(pts).length; if(n===1){ drag={x:e.clientX,y:e.clientY,mv:0}; } else if(n===2){ var k=Object.keys(pts), p=pts[k[0]], q=pts[k[1]]; pinch={d:Math.hypot(p[0]-q[0],p[1]-q[1]),f:fov}; drag=null; } });
    o.addEventListener('pointermove',function(e){ if(!pts[e.pointerId]) return; pts[e.pointerId]=[e.clientX,e.clientY];
      if(pinch&&Object.keys(pts).length>=2){ var k=Object.keys(pts), p=pts[k[0]], q=pts[k[1]], d=Math.hypot(p[0]-q[0],p[1]-q[1]); fov=clamp(pinch.f*pinch.d/Math.max(20,d),1.5,90); zoomSl.value=fovToSl(fov); return; }
      if(drag){ var dx=e.clientX-drag.x, dy=e.clientY-drag.y; drag.mv+=Math.abs(dx)+Math.abs(dy); var rad=fov*D2R/H;   // 화면 높이 = fov
        A0-=dx*rad; a0=clamp(a0+dy*rad,-10*D2R,89*D2R); A0=((A0%(2*PI))+2*PI)%(2*PI); drag.x=e.clientX; drag.y=e.clientY; } });
    function up(e){ var was=drag; delete pts[e.pointerId]; if(Object.keys(pts).length<2) pinch=null; if(was&&was.mv<8&&!Object.keys(pts).length) pick(e.clientX,e.clientY); drag=null; }
    o.addEventListener('pointerup',up); o.addEventListener('pointercancel',up);
    o.addEventListener('wheel',function(e){ fov=clamp(fov*(e.deltaY>0?1.12:0.89),1.5,90); zoomSl.value=fovToSl(fov); },{passive:true});
    function pick(x,y){ var best=-1, bd=26; for(var i=0;i<proj.length;i++){ var p=proj[i], d=Math.hypot(p.x-x,p.y-y); if(d<bd){ bd=d; best=p.i; } } sel=best; }

    // UI
    var top=document.createElement('div'); top.style.cssText='position:absolute;left:0;right:0;top:0;display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 0;color:#cfe0ff;font:600 13px system-ui,sans-serif;pointer-events:none';
    var title=document.createElement('div'); title.style.cssText='flex:1;text-shadow:0 1px 6px #000;pointer-events:none'; top.appendChild(title);
    var x=EXP.btn('✕ 나가기','pointer-events:auto',function(){ close(); }); top.appendChild(x); o.appendChild(top);
    var bar=document.createElement('div'); bar.style.cssText='position:absolute;left:0;right:0;bottom:0;display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:center;padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 12px);background:linear-gradient(transparent,rgba(0,0,10,.7))';
    var zoomSl=document.createElement('input'); zoomSl.type='range'; zoomSl.min=0; zoomSl.max=100; zoomSl.style.cssText='width:min(260px,40vw)';
    function fovToSl(f){ return Math.round(100*(1-Math.log(f/1.5)/Math.log(90/1.5))); } function slToFov(s){ return 1.5*Math.pow(90/1.5,1-s/100); }
    zoomSl.value=fovToSl(fov); zoomSl.addEventListener('input',function(){ fov=slToFov(+zoomSl.value); });
    var lab=document.createElement('span'); lab.style.cssText='color:#cfe0ff;font:600 12px system-ui'; lab.textContent='🔭 배율'; bar.appendChild(lab); bar.appendChild(zoomSl);
    bar.appendChild(EXP.btn('별자리선',null,function(){ showLines=!showLines; }));
    bar.appendChild(EXP.btn('이름',null,function(){ showNames=!showNames; }));
    bar.appendChild(EXP.btn('⏩ 시간 흐르기',null,function(){ flow=flow?0:1; this.style.background=flow?'rgba(90,106,216,.9)':''; }));
    bar.appendChild(EXP.btn('−1시간',null,function(){ offH-=1; })); bar.appendChild(EXP.btn('지금',null,function(){ offH=0; })); bar.appendChild(EXP.btn('+1시간',null,function(){ offH+=1; }));
    bar.appendChild(EXP.btn('🎯 북극성',null,function(){ var l=lst(now(),LON), h=eqToHor(ST[BYN['북극성']][0],ST[BYN['북극성']][1],l,LAT); A0=h[0]; a0=clamp(h[1],0,89*D2R); }));
    bar.appendChild(EXP.btn('🌙 달',null,function(){ var d=now(), m=moonPos(d), h=eqToHor(m.ra,m.dec,lst(d,LON),LAT); if(h[1]>-5*D2R){ A0=h[0]; a0=clamp(h[1],0,89*D2R); } else toast('달은 지금 지평선 아래에 있어요'); }));
    o.appendChild(bar);
    var card=document.createElement('div'); card.style.cssText='position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 92px);max-width:86vw;padding:10px 16px;border-radius:14px;background:rgba(14,20,50,.82);border:1px solid rgba(160,190,255,.6);color:#fff;font:600 14px system-ui;text-align:center;display:none;pointer-events:none';
    o.appendChild(card);
    function toast(t){ try{ showToast(t); }catch(e){} }
    function close(){ alive=false; window.removeEventListener('resize',fit); try{ document.body.removeChild(o); }catch(e){} done(); }

    // 투영
    function view(d){ var cA=Math.cos(A0), sA=Math.sin(A0), ca=Math.cos(a0), sa=Math.sin(a0);
      return {dx:ca*sA,dy:ca*cA,dz:sa, rx:cA,ry:-sA,rz:0, ux:-sa*sA,uy:-sa*cA,uz:ca}; }
    function toScreen(az,alt,V,f){ var ca=Math.cos(alt), vx=ca*Math.sin(az), vy=ca*Math.cos(az), vz=Math.sin(alt);
      var dd=vx*V.dx+vy*V.dy+vz*V.dz; if(dd<0.05) return null; var sx=(vx*V.rx+vy*V.ry)/dd*f, sy=(vx*V.ux+vy*V.uy+vz*V.uz)/dd*f; return [W/2+sx, H/2-sy]; }
    function dirName(a){ var n=['북','북동','동','남동','남','남서','서','북서']; return n[Math.round(((a/D2R)%360)/45)%8]; }

    function frame(){
      if(!alive) return; requestAnimationFrame(frame);
      var tNow=performance.now(), dt=Math.min(0.1,(tNow-lastT)/1000); lastT=tNow; tw+=dt; if(flow) offH+=dt*0.25;
      var d=now(), L=lst(d,LON), f=(H/2)/Math.tan(fov*D2R/2), V=view(d), i;
      // 하늘 배경: 천정은 짙은 남색, 지평선 쪽은 살짝 밝게
      var gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#01020a'); gr.addColorStop(1,'#0a1030'); g.fillStyle=gr; g.fillRect(0,0,W,H);
      proj.length=0;
      var maxMag=Math.min(7.2,5.4+Math.log(90/fov)*0.9);     // 배율이 높을수록 더 어두운 별까지
      // 희미한 별 + 은하수
      for(i=0;i<FAINT.length;i++){ var s=FAINT[i]; if(s.m>maxMag) continue; var h=eqToHor(s.ra,s.dec,L,LAT); if(h[1]<-0.02) continue; var p=toScreen(h[0],h[1],V,f); if(!p||p[0]<-5||p[0]>W+5||p[1]<-5||p[1]>H+5) continue;
        var a=clamp((maxMag-s.m)*0.42+0.3,0.28,0.95)*(0.8+0.2*Math.sin(tw*2.3+s.tw)); if(s.glow){ g.fillStyle='rgba(150,170,255,'+(0.05*Math.min(3,60/fov))+')'; g.beginPath(); g.arc(p[0],p[1],6+f*0.006,0,6.3); g.fill(); }
        g.fillStyle='rgba(235,240,255,'+a+')'; var r=Math.max(1.1,(7.6-s.m)*0.36*(1+Math.log(90/fov)*0.12)); g.fillRect(p[0]-r/2,p[1]-r/2,r,r); }
      // 밝은 별 위치 계산
      var pos=[]; for(i=0;i<ST.length;i++){ var st=ST[i], hh=eqToHor(st[0],st[1],L,LAT); pos.push({h:hh,p:(hh[1]>-0.03?toScreen(hh[0],hh[1],V,f):null)}); }
      if(showLines){ g.strokeStyle='rgba(120,170,255,.38)'; g.lineWidth=1.2; g.beginPath(); CON.forEach(function(c){ c[1].forEach(function(l){ var a=pos[BYN[l[0]]], b=pos[BYN[l[1]]]; if(a&&b&&a.p&&b.p){ g.moveTo(a.p[0],a.p[1]); g.lineTo(b.p[0],b.p[1]); } }); }); g.stroke();
        g.fillStyle='rgba(150,190,255,.55)'; g.font=fontKR(13,'600'); g.textAlign='center'; CON.forEach(function(c){ var q=pos[BYN[CONLAB[c[0]]]]; if(q&&q.p&&fov>8) g.fillText(c[0]+'자리',q.p[0],q.p[1]-14); }); }
      // 밝은 별
      for(i=0;i<ST.length;i++){ var q=pos[i]; if(!q.p) continue; var px=q.p[0], py=q.p[1]; if(px<-30||px>W+30||py<-30||py>H+30) continue; var mg=ST[i][2], rr=Math.max(1.2,(5.2-mg)*1.15)*(1+Math.log(90/fov)*0.18), tl=0.88+0.12*Math.sin(tw*3+i);
        var col=(ST[i][3]==='안타레스'||ST[i][3]==='베텔게우스'||ST[i][3]==='알데바란'||ST[i][3]==='아크투루스')?'255,190,140':(ST[i][3]==='리겔'||ST[i][3]==='직녀성(베가)'||ST[i][3]==='시리우스'||ST[i][3]==='스피카')?'190,215,255':'255,250,240';
        var gl=g.createRadialGradient(px,py,0,px,py,rr*4); gl.addColorStop(0,'rgba('+col+','+(0.55*tl)+')'); gl.addColorStop(1,'rgba('+col+',0)'); g.fillStyle=gl; g.beginPath(); g.arc(px,py,rr*4,0,6.3); g.fill();
        g.fillStyle='rgba('+col+',1)'; g.beginPath(); g.arc(px,py,rr*0.7*tl,0,6.3); g.fill();
        if(mg<2.2){ g.strokeStyle='rgba('+col+',.5)'; g.lineWidth=1; g.beginPath(); g.moveTo(px-rr*2.4,py); g.lineTo(px+rr*2.4,py); g.moveTo(px,py-rr*2.4); g.lineTo(px,py+rr*2.4); g.stroke(); }
        proj.push({x:px,y:py,i:i}); if(showNames&&(mg<1.6||fov<30||i===sel)){ g.fillStyle='rgba(225,235,255,.85)'; g.font=fontKR(12,'600'); g.textAlign='left'; g.fillText(ST[i][3],px+rr+4,py+4); } }
      // 달
      var mp=moonPos(d), mh=eqToHor(mp.ra,mp.dec,L,LAT); if(mh[1]>-0.03){ var mm=toScreen(mh[0],mh[1],V,f); if(mm){ var mr=Math.max(6,0.26*D2R*f); drawMoon(mm[0],mm[1],mr,mp.phase); if(showNames){ g.fillStyle='rgba(255,245,210,.9)'; g.font=fontKR(12,'600'); g.textAlign='left'; g.fillText('달',mm[0]+mr+6,mm[1]+4); } proj.push({x:mm[0],y:mm[1],i:-2}); } }
      // 지평선 방위 표시(아래쪽 눈금)
      g.fillStyle='rgba(180,200,255,.65)'; g.font=fontKR(13,'700'); g.textAlign='center';
      for(var k=0;k<8;k++){ var az=k*45*D2R, hp=toScreen(az,0,V,f); if(hp&&hp[0]>20&&hp[0]<W-20&&hp[1]>20&&hp[1]<H-20){ g.fillRect(hp[0]-0.5,hp[1]-8,1,16); g.fillText(dirName(az),hp[0],hp[1]+24); } }
      // 지평선 아래는 어둡게
      var hz=[]; for(k=0;k<=72;k++){ var pp=toScreen(k*5*D2R,0,V,f); hz.push(pp); }
      // 유성
      if(Math.random()<dt*0.12) meteors.push({x:Math.random()*W,y:Math.random()*H*0.5,vx:(Math.random()<0.5?-1:1)*(500+Math.random()*500),vy:200+Math.random()*250,t:0});
      for(i=meteors.length-1;i>=0;i--){ var mt=meteors[i]; mt.t+=dt; mt.x+=mt.vx*dt; mt.y+=mt.vy*dt; var al=1-mt.t/0.7; if(al<=0){ meteors.splice(i,1); continue; }
        var ml=g.createLinearGradient(mt.x,mt.y,mt.x-mt.vx*0.14,mt.y-mt.vy*0.14); ml.addColorStop(0,'rgba(255,255,255,'+al+')'); ml.addColorStop(1,'rgba(255,255,255,0)'); g.strokeStyle=ml; g.lineWidth=2; g.beginPath(); g.moveTo(mt.x,mt.y); g.lineTo(mt.x-mt.vx*0.14,mt.y-mt.vy*0.14); g.stroke(); }
      // 접안렌즈 비네트(망원경 느낌)
      if(fov<30){ var vg=g.createRadialGradient(W/2,H/2,Math.min(W,H)*0.34,W/2,H/2,Math.max(W,H)*0.62); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(0.55,'rgba(0,0,0,.82)'); vg.addColorStop(1,'rgba(0,0,0,1)'); g.fillStyle=vg; g.fillRect(0,0,W,H);
        g.strokeStyle='rgba(120,150,255,.22)'; g.lineWidth=1; g.beginPath(); g.arc(W/2,H/2,Math.min(W,H)*0.34,0,6.3); g.stroke(); g.beginPath(); g.moveTo(W/2-14,H/2); g.lineTo(W/2+14,H/2); g.moveTo(W/2,H/2-14); g.lineTo(W/2,H/2+14); g.stroke(); }
      // 정보
      var hh2=new Date(d.getTime()); title.textContent='🔭 별 관측 · 동탄  '+(hh2.getMonth()+1)+'/'+hh2.getDate()+' '+('0'+hh2.getHours()).slice(-2)+':'+('0'+hh2.getMinutes()).slice(-2)+'  ·  '+dirName(A0)+'쪽 고도 '+Math.round(a0/D2R)+'°  ·  시야 '+(fov<10?fov.toFixed(1):Math.round(fov))+'°';
      if(sel>=0){ var s2=ST[sel]; card.style.display='block'; card.innerHTML='<b>'+s2[3]+'</b> · '+s2[2].toFixed(1)+'등급<br><span style="font-weight:500;color:#cfe0ff">'+(INFO[s2[3]]||'밤하늘의 밝은 별 중 하나예요.')+'</span>'; }
      else if(sel===-2){ card.style.display='block'; card.innerHTML='<b>달</b><br><span style="font-weight:500;color:#cfe0ff">달 모양을 오늘의 위상으로 그려요. 매일 조금씩 늦게 떠요.</span>'; } else card.style.display='none';
    }
    function drawMoon(x,y,r,ph){ var gl=g.createRadialGradient(x,y,r*0.8,x,y,r*3.2); gl.addColorStop(0,'rgba(255,245,210,.35)'); gl.addColorStop(1,'rgba(255,245,210,0)'); g.fillStyle=gl; g.beginPath(); g.arc(x,y,r*3.2,0,6.3); g.fill();
      g.save(); g.beginPath(); g.arc(x,y,r,0,6.3); g.clip(); g.fillStyle='#2a2f40'; g.fillRect(x-r,y-r,2*r,2*r);
      // 위상: 밝은 쪽 반원 + 터미네이터 타원
      var k=Math.cos(ph), waxing=ph<PI; g.fillStyle='#f6efd2'; g.beginPath(); g.arc(x,y,r,-PI/2,PI/2,!waxing); g.closePath(); g.fill();
      g.fillStyle=k>0?'#2a2f40':'#f6efd2'; g.beginPath(); g.ellipse(x,y,Math.max(0.5,Math.abs(k)*r),r,0,0,PI*2); g.fill();
      g.fillStyle='rgba(150,140,110,.35)'; [[-0.3,-0.2,0.22],[0.25,0.15,0.3],[0.0,-0.5,0.14],[-0.35,0.4,0.16]].forEach(function(c){ g.beginPath(); g.arc(x+c[0]*r,y+c[1]*r,c[2]*r,0,6.3); g.fill(); }); g.restore(); }
    requestAnimationFrame(frame);
  }});
})();
