/* dsr.js — 삼성전자 DSR·A·B·C 타워 (외관 4동 + 각 1~29층 실내 116개 방)
 * 조사 메모: 공식 기사로 확인된 것은 'DSR동(부품연구동) 2개동·지하4층·지상27층, 2018.3 입주(A타워에서 입주식)' 정도.
 *            A/B/C 타워별 정확한 외관·층수는 검색으로 확인하지 못해 '푸른 유리 커튼월 고층' 이미지와 요청 사양(29층)으로 구성한 추정 디자인.
 * 외관: G3.register('dsrcampus') / 내부: ROOM_BUILDERS['dsr_<t>'](1층 로비), ['dsr_<t>_f<n>'](2~29층), t=dsr|a|b|c
 * 층 이동: ROOM_META[방].floors → index.html 우측 엘리베이터 패널(1F~29F) + 바닥 ▲▼ 계단 포털.
 * 분위기: 퀘퀘하고 밤샌 듯한 엔지니어들(다크서클·구부정·하품·엎드려 자는 사람·컵라면·에너지드링크).
 * 공용 키트는 interiors_x.js 의 window.XKIT (빌더는 입장 시 지연 호출).
 */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3) return;
window.ROOM_BUILDERS=window.ROOM_BUILDERS||{};
window.ROOM_PORTALS=window.ROOM_PORTALS||{};
window.ROOM_META=window.ROOM_META||{};
window.STORIES=window.STORIES||{};
window.WORLD_RESERVE=window.WORLD_RESERVE||[];
var R=window.ROOM_BUILDERS;
var FONT='"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';

/* ═════════════ 타워 정의 ═════════════ */
var CX0=13, CZ0=192;                       // 캠퍼스 중심

var TW=[
  {k:'dsr',name:'DSR TOWER',kr:'삼성전자 DSR타워',dept:'반도체 설계(Design) 센터',x:-1.5, glass:'#2b4f88',acc:0x2a5ac8,accS:'#7ab0ff',shape:0},
  {k:'a',  name:'A TOWER',  kr:'삼성전자 A타워',  dept:'메모리 개발실',   x:7.2,  glass:'#2f6f8c',acc:0x2a9a8a,accS:'#7ae8d8',shape:1},
  {k:'b',  name:'B TOWER',  kr:'삼성전자 B타워',  dept:'파운드리·공정기술',x:15.9, glass:'#3b4c80',acc:0x8a4ac0,accS:'#c8a0ff',shape:2},
  {k:'c',  name:'C TOWER',  kr:'삼성전자 C타워',  dept:'테스트·패키징',   x:24.6, glass:'#4a6074',acc:0xc07a2a,accS:'#ffc27a',shape:3}
];
var TZ=203, THW=2.9, THD=2.9, FLOORS=29, FH=1.18, PODH=3.4;
var DOORZ=TZ-THD-1.9;
// 배치 규칙(반경 25): 네 타워를 서로 25 이상 떨어뜨려 신시가지 로트에 각각 세운다(공용 포디움은 폐지).
TW.forEach(function(t){ t.x0=t.x; t.z=TZ; if(window.LAYOUT&&LAYOUT.annexSpot){ var p=LAYOUT.annexSpot(3.4,3.4,'dsr',entryId(t)); if(p){ t.x=p[0]; t.z=p[1]; } } });                       // 현관 앞(포디움 전면 바깥)
var SH={k:'abc',name:'A·B·C TOWER',kr:'삼성전자 A·B·C타워 공용',dept:'A·B·C 타워 공용층 (1~6F)',x:15.9,glass:'#3b4c80',acc:0x2a5ac8,accS:'#7ab0ff',shape:0};
function isAbc(t){ return t.k==='a'||t.k==='b'||t.k==='c'; }
function entryId(t){ return 'dsr_'+t.k; }          // 문/미니맵 id (방 id 아님)
// DSR 은 단독 29층, A·B·C 는 1~6층 공용(dsr_abc*) + 7~29층 타워별
function floorId(t,n){ if(t.k==='dsr') return n===1?'dsr_dsr':'dsr_dsr_f'+n; if(t.k==='abc'||n<=6) return n===1?'dsr_abc':'dsr_abc_f'+n; return 'dsr_'+t.k+'_f'+n; }
function twOf(k){ for(var i=0;i<TW.length;i++) if(TW[i].k===k) return TW[i]; return TW[0]; }

/* ═════════════ 외관 ═════════════ */
var ext={g:null,mats:[],lamps:[],fx:[],t:0};
function mkTex(w,h,draw){ var c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); var t=new T.CanvasTexture(c); if(T.sRGBEncoding) t.encoding=T.sRGBEncoding; return t; }
function wallTex(tw,lit){
  return mkTex(256,512,function(c,W,H){
    var cols=6, rows=FLOORS, pw=W/cols, ph=H/rows, seed=(tw.x0!=null?tw.x0:tw.x)*13+(lit?7:1), s=seed;
    function rnd(){ s=(s*16807+11)%2147483647; return s/2147483647; }
    if(lit){ c.fillStyle='#000'; c.fillRect(0,0,W,H); }
    else { var gr=c.createLinearGradient(0,0,W,H); gr.addColorStop(0,tw.glass); gr.addColorStop(.5,'#8fb4d8'); gr.addColorStop(1,tw.glass); c.fillStyle=gr; c.fillRect(0,0,W,H); }
    for(var r=0;r<rows;r++) for(var q=0;q<cols;q++){
      var x=q*pw, y=H-(r+1)*ph;
      if(lit){ var on=rnd(); c.fillStyle=on<.62?'#ffe9a0':(on<.7?'#bfe6ff':'#000'); if(on<.7) c.fillRect(x+3,y+3,pw-6,ph-6); }
      else { c.fillStyle='rgba(255,255,255,'+(0.05+rnd()*.14)+')'; c.fillRect(x+2,y+2,pw-4,ph-4); }
    }
    if(!lit){ c.fillStyle='#c9d6e4'; for(var q2=0;q2<=cols;q2++) c.fillRect(q2*pw-1.5,0,3,H); for(var r2=0;r2<=rows;r2++) c.fillRect(0,r2*ph-1,W,2.4); }
  });
}
function signTex(w,h,draw){ return mkTex(Math.round(w*160),Math.round(h*160),draw); }
function samsungLogo(c,W,H,fg){ // 파란 타원 + SAMSUNG
  c.fillStyle='#1428a0'; c.beginPath(); c.ellipse(W/2,H/2,W*.48,H*.46,0,0,7); c.fill();
  c.fillStyle=fg||'#fff'; c.textAlign='center'; c.textBaseline='middle'; c.font='900 '+Math.round(H*.4)+'px '+FONT; c.fillText('SAMSUNG',W/2,H*.52,W*.84); }

G3.register('dsrcampus',{
  build:function(G3){
    var g=new T.Group(); g.name='lm_dsr'; ext.g=g;
    function M(geo,col,x,y,z,o){ var m=new T.Mesh(geo,G3.mat(col,o||{})); m.position.set(x,y,z); g.add(m); return m; }
    function B(w,h,d,col,x,y,z,o){ return M(new T.BoxGeometry(w,h,d),col,x,y,z,o); }
    function CY(a,b,h,col,x,y,z,s,o){ return M(new T.CylinderGeometry(a,b,h,s||12),col,x,y,z,o); }
    function glow(w,h,d,col,x,y,z,i){ var m=G3.mat(col,{roughness:.4}); m.emissive=new T.Color(col); m.emissiveIntensity=i; var me=new T.Mesh(new T.BoxGeometry(w,h,d),m); me.position.set(x,y,z); g.add(me); return me; }
    function sign(w,h,draw,x,y,z,ry,gl){ var t=signTex(w,h,draw); var m=G3.curveMat(new T.MeshStandardMaterial({map:t,roughness:.7,side:T.DoubleSide,transparent:true})); m.emissive=new T.Color(0xffffff); m.emissiveMap=t; m.emissiveIntensity=gl||.4; var me=new T.Mesh(new T.PlaneGeometry(w,h),m); me.position.set(x,y,z); me.rotation.y=ry||0; g.add(me); return me; }

    // 배치 규칙: 광장(장식)도 신시가지 로트로 옮긴다. 광장 요소는 pg 그룹에 담는다.
    var gT=g, pg=new T.Group(); pg.name='dsr_plaza'; gT.add(pg); var PO=[0,0];
    if(window.LAYOUT&&LAYOUT.annexSpot){ var _pp=LAYOUT.annexSpot(20,14,'dsr','dsr_plaza'); if(_pp) PO=[_pp[0]-CX0,_pp[1]-189.3]; }
    pg.position.set(PO[0],0,PO[1]); ext.plaza=[CX0+PO[0],CZ0+PO[1]];
    var PCOL={box:function(x,z,a,b){ COL.box(x+PO[0],z+PO[1],a,b); },circle:function(x,z,r){ COL.circle(x+PO[0],z+PO[1],r); }};
    g=pg;
    // 광장 바닥
    B(40,.08,27,0xd6d9dc,CX0,.04,189.3);
    B(40,.1,2,0xb8c0c8,CX0,.05,199.6);
    for(var sx=-4;sx<=30;sx+=4) B(.1,.09,25.4,0xc4cacf,sx,.046,189.3);
    // 도로 쪽 진입로 띠
    B(5,.09,22,0xb4babf,CX0,.052,186);

    g=gT;
    TW.forEach(function(tw,ti){
      var pod=isAbc(tw)?6*FH:PODH, bodyH=(isAbc(tw)?FLOORS-6:FLOORS)*FH, H=bodyH;   // A·B·C: 6층 높이 공용 포디움 위에 7~29층
      // 커튼월
      var map=wallTex(tw,false), em=wallTex(tw,true);
      var wm=G3.curveMat(new T.MeshStandardMaterial({map:map,emissiveMap:em,emissive:0xffffff,emissiveIntensity:0,roughness:.28,metalness:.15}));
      ext.mats.push(wm);
      var roofM=G3.mat(0x8c9aa8);
      function tower(w,d,h,y0,x,z){ var b=new T.Mesh(new T.BoxGeometry(w,h,d),[wm,wm,roofM,roofM,wm,wm]); b.position.set(x,y0+h/2,z); g.add(b); return b; }
      var cx=tw.x; TZ=tw.z; DOORZ=TZ-THD-1.9;
      var topY;
      if(tw.shape===0){ tower(5.4,5.4,H,pod,cx,TZ); B(4.2,1.4,4.2,0x7a8896,cx,pod+H+.7,TZ); topY=pod+H+1.4; }
      else if(tw.shape===1){ tower(5.0,5.4,H,pod,cx,TZ); var sl=B(5.0,.4,5.8,0x7a8896,cx,pod+H+.4,TZ); sl.rotation.x=.18; topY=pod+H+.9; B(1.2,2.2,1.2,0x9aa6b2,cx+1.2,topY+1.1,TZ-.8); topY+=2.2; }
      else if(tw.shape===2){ var h1=H*.68; tower(5.6,5.6,h1,pod,cx,TZ); tower(4.2,4.2,H-h1,pod+h1,cx,TZ); B(3.4,.8,3.4,0x7a8896,cx,pod+H+.4,TZ); topY=pod+H+.8; }
      else { tower(2.9,5.4,H,pod,cx-1.35,TZ); tower(2.9,5.4,H*.86,pod,cx+1.35,TZ); B(3.2,.5,5.8,0x7a8896,cx-1.35,pod+H+.25,TZ); topY=pod+H+.5; }
      // 옥상 설비/안테나
      CY(.9,.9,.7,0xaab4be,cx+.8,topY+.35,TZ+.9,16); B(1.4,.6,1.0,0x98a4b0,cx-.8,topY+.3,TZ-.6);
      CY(.04,.04,3.2,0xdadde2,cx-1.0,topY+1.6,TZ+1.0,6); var beacon=CY(.12,.12,.12,0xff3a3a,cx-1.0,topY+3.2,TZ+1.0,8); beacon.material.emissive=new T.Color(0xff0000); ext.fx.push({m:beacon.material,ph:ti});
      // 포디움(2층 높이 로비) + 유리 입구
      B(6.8,pod,6.8,0x5a6a7c,cx,pod/2,TZ);
      B(6.9,.28,6.9,tw.acc,cx,pod+.02,TZ);
      var pw=G3.mat(0x9fd6e6,{roughness:.2}); pw.emissive=new T.Color(0xfff0b8); pw.emissiveIntensity=0; ext.lamps.push(pw);
      var gl1=new T.Mesh(new T.BoxGeometry(5.6,2.3,.1),pw); gl1.position.set(cx,1.55,TZ-THD-.5); g.add(gl1);
      B(5.7,.14,.16,0xe8eef2,cx,2.78,TZ-THD-.5); [-2.8,-.95,.95,2.8].forEach(function(dx){ B(.08,2.3,.14,0xe8eef2,cx+dx,1.55,TZ-THD-.5); });
      B(1.5,2.2,.12,0x3a5060,cx,1.15,TZ-THD-.55);                              // 문
      B(3.6,.18,1.7,tw.acc,cx,2.9,TZ-THD-1.35); [-1.6,1.6].forEach(function(dx){ CY(.07,.07,2.85,0xdfe6ea,cx+dx,1.45,TZ-THD-2.1,8); });
      glow(1.6,.05,1.3,0xffe08a,cx,.1,DOORZ+.15,.8);
      // 간판: 현관 위 이름판 + 큰 로고(상층)
      sign(4.6,.9,function(c,W,H){ c.fillStyle='#0d1b3a'; c.fillRect(0,0,W,H); c.fillStyle=tw.accS; c.fillRect(0,H-10,W,10); c.textAlign='center'; c.textBaseline='middle';
        c.fillStyle='#fff'; c.font='900 '+Math.round(H*.5)+'px '+FONT; c.fillText(tw.name,W/2,H*.4,W-30); c.fillStyle=tw.accS; c.font='700 '+Math.round(H*.22)+'px '+FONT; c.fillText(tw.kr+' · '+tw.dept,W/2,H*.78,W-30); },
        cx,4.4,TZ-2.84,PI,.5);
      sign(3.4,1.0,function(c,W,H){ c.fillStyle='rgba(255,255,255,0)'; c.clearRect(0,0,W,H); samsungLogo(c,W,H); },cx,pod+H*.86,TZ-(tw.shape===2?2.16:2.76),PI,.6);
      sign(1.1,5.4,function(c,W,H){ c.fillStyle='#0d1b3a'; c.fillRect(0,0,W,H); c.fillStyle=tw.accS; c.textAlign='center'; c.textBaseline='middle'; var tx=tw.name.replace(' TOWER','').replace('TOWER','').trim()||'DSR'; c.font='900 '+Math.round(W*.62)+'px '+FONT; for(var i=0;i<tx.length;i++) c.fillText(tx[i],W/2,H*(.14+i*.11)); c.fillStyle='#fff'; c.font='800 '+Math.round(W*.3)+'px '+FONT; c.fillText('TOWER',W/2,H*.82); },
        cx+(tw.shape===1?2.56:(tw.shape===0?2.76:2.86)),pod+7.0,TZ,PI/2,.4);
      // 충돌 + 출입구 + 미니맵
      COL.box(cx,TZ,3.35,3.35);
      COL.door({id:entryId(tw),room:floorId(tw,1),x:cx,z:DOORZ,r:.55});
      window.BLD_REG=window.BLD_REG||[]; window.BLD_REG.push({id:entryId(tw),name:tw.kr,x:cx,z:TZ,hw:3.4,hd:3.4,door:{x:cx,z:DOORZ},theme:'landmark'});
    });
    g=pg;
    // ── 광장: 분수 / 가로수 / 셔틀 정류장 / 흡연구역 / 커피트럭 / 가로등 ──
    var FX=CX0, FZ=187.5;
    CY(2.7,2.7,.5,0xd8dde2,FX,.25,FZ,28); var water=CY(2.45,2.45,.12,0x6fd0e8,FX,.52,FZ,28,{transparent:true,opacity:.85}); CY(.35,.5,1.1,0xc8d0d6,FX,.9,FZ,12);
    var jets=[]; for(var j=0;j<6;j++){ var a=j/6*PI*2, jm=CY(.07,.05,1.3,0xbfefff,FX+Math.cos(a)*1.2,1.0,FZ+Math.sin(a)*1.2,6,{transparent:true,opacity:.7}); jets.push(jm); }
    ext.jets=jets; PCOL.circle(FX,FZ,2.75);
    // 가로수
    [[-4.5,178],[4,177],[22,177],[30.5,178],[-4.5,191],[30.8,191],[3.5,196],[24.5,196],[8.5,181.5],[17.5,181.5]].forEach(function(p,i){
      CY(.14,.2,1.5,0x7a5a3a,p[0],.75,p[1],7); var cr=M(new T.SphereGeometry(.95,12,9),i%3===0?0x6a9a5a:0x5a8a5a,p[0],2.1,p[1]); cr.scale.set(1,1.1,1); COL.circle(p[0],p[1],.35); });
    // 가로등
    [[0,184],[26,184],[0,196],[26,196],[13,180],[7,190],[19,190]].forEach(function(p){ CY(.05,.06,3.0,0x555e68,p[0],1.5,p[1],6); var gm=M(new T.SphereGeometry(.2,10,8),0xfff2c0,p[0],3.1,p[1]); gm.material.emissive=new T.Color(0xffd890); gm.material.emissiveIntensity=0; ext.lamps.push(gm.material); COL.circle(p[0],p[1],.12); });
    // 벤치
    [[9,184.2,0],[17,184.2,0],[4.5,190,PI/2],[21.5,190,PI/2]].forEach(function(p){ var b=B(1.5,.12,.5,0x8a6a44,p[0],.5,p[1]); b.rotation.y=p[2]; var l=B(1.5,.4,.08,0x7a5a3a,p[0]+(p[2]?-.25:0),.78,p[1]+(p[2]?0:.25)); l.rotation.y=p[2]; COL.box(p[0],p[1],p[2]?.35:.8,p[2]?.8:.35); (window.BENCH=window.BENCH||[]).push({x:p[0],z:p[1],h:p[2]?PI/2:PI,y:.56,w:.75}); });
    // 셔틀버스 정류장 + 셔틀
    B(3.2,.14,1.2,0x2a5ac8,-2.2,2.5,181); [-3.6,-.8].forEach(function(x){ CY(.05,.05,2.5,0x445,x,1.25,181,6); }); B(1.6,.1,.45,0x8a6a44,-2.2,.5,181.3);
    sign(1.2,.5,function(c,W,H){ c.fillStyle='#2a5ac8'; c.fillRect(0,0,W,H); c.fillStyle='#fff'; c.textAlign='center'; c.textBaseline='middle'; c.font='900 '+H*.42+'px '+FONT; c.fillText('셔틀 정류장',W/2,H*.5,W-12); },-2.2,2.9,180.9,PI,.3);
    var bus=new T.Group(); bus.position.set(2.6,0,180); g.add(bus);
    function BB(w,h,d,col,x,y,z,o){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),G3.mat(col,o||{})); m.position.set(x,y,z); bus.add(m); return m; }
    BB(1.6,1.5,4.4,0x2a5ac8,0,1.1,0); BB(1.62,.5,4.42,0xffffff,0,.55,0); var bw=BB(1.64,.6,3.9,0x9fd6e6,0,1.55,0); bw.material.emissive=new T.Color(0xfff0b8); bw.material.emissiveIntensity=0; ext.lamps.push(bw.material);
    [[-.7,.3,1.5],[.7,.3,1.5],[-.7,.3,-1.5],[.7,.3,-1.5]].forEach(function(p){ var w=new T.Mesh(new T.CylinderGeometry(.3,.3,.2,12),G3.mat(0x222228)); w.rotation.z=PI/2; w.position.set(p[0],p[1],p[2]); bus.add(w); });
    PCOL.box(2.6,180,.95,2.3);
    // 흡연구역(지붕 달린 구획 + 재떨이 + 연기)
    B(3.4,.12,2.0,0x7a828c,28,2.4,186); [[26.4,185.1],[29.6,185.1],[26.4,186.9],[29.6,186.9]].forEach(function(p){ CY(.05,.05,2.4,0x667,p[0],1.2,p[1],6); });
    B(3.2,.7,.06,0x9aa4ae,28,.5,185.0,{transparent:true,opacity:.6});
    [[27,186],[28,186],[29,186]].forEach(function(p){ CY(.1,.12,.9,0x444a52,p[0],.45,p[1]-.2,8); });
    sign(1.5,.4,function(c,W,H){ c.fillStyle='#c03a2a'; c.fillRect(0,0,W,H); c.fillStyle='#fff'; c.textAlign='center'; c.textBaseline='middle'; c.font='900 '+H*.55+'px '+FONT; c.fillText('흡연구역',W/2,H*.52); },28,2.0,184.9,PI,.3);
    var smoke=[]; for(var s=0;s<6;s++){ var sm=new T.Mesh(new T.SphereGeometry(.1,8,6),G3.mat(0xe8ecee,{transparent:true,opacity:.5})); sm.userData.ph=s/6; sm.userData.sx=27+(s%3); g.add(sm); smoke.push(sm); } ext.smoke=smoke;
    PCOL.box(28,186,1.8,1.1);
    // 커피트럭
    var tr=new T.Group(); tr.position.set(21,0,181.5); g.add(tr);
    function TB(w,h,d,col,x,y,z,o){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),G3.mat(col,o||{})); m.position.set(x,y,z); tr.add(m); return m; }
    TB(2.8,1.5,1.6,0xe8a030,0,1.05,0); TB(1.0,1.1,1.5,0xe8a030,1.9,.9,0); TB(2.0,.6,.04,0x3a2a20,-.1,1.35,-.82); TB(2.6,.1,.5,0xd8452a,-.1,1.85,-1.0).rotation.x=.4;
    [-1.0,1.0,1.9].forEach(function(x){ var w=new T.Mesh(new T.CylinderGeometry(.3,.3,.2,12),G3.mat(0x222228)); w.rotation.x=PI/2; w.position.set(x,.3,-.8); tr.add(w); var w2=w.clone(); w2.position.z=.8; tr.add(w2); });
    sign(2.2,.5,function(c,W,H){ c.fillStyle='#3a2216'; c.fillRect(0,0,W,H); c.fillStyle='#ffd890'; c.textAlign='center'; c.textBaseline='middle'; c.font='900 '+H*.5+'px '+FONT; c.fillText('☕ 야근 커피 24H',W/2,H*.5,W-12); },21,2.2,180.6,PI,.5);
    PCOL.box(21.5,181.5,2.3,.95);
    // 입구 안내 큰 표지
    sign(5.4,1.2,function(c,W,H){ c.fillStyle='#0d1b3a'; c.fillRect(0,0,W,H); c.fillStyle='#ffd24a'; c.fillRect(0,0,W,8); c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#fff'; c.font='900 '+H*.38+'px '+FONT; c.fillText('SAMSUNG ELECTRONICS',W/2,H*.38,W-20); c.fillStyle='#9ab4e0'; c.font='700 '+H*.2+'px '+FONT; c.fillText('DS부문 · DSR 캠퍼스  DSR · A · B · C',W/2,H*.74,W-20); },CX0,3.0,176.6,PI,.45);
    B(5.8,.6,.3,0x233,CX0,.3,176.9);
    G3.scene.add(gT);
  },
  update:function(dt,G3){
    var g=ext.g; if(!g) return; var P=G3.state().P; var d=ext.plaza?Math.hypot(P.px-ext.plaza[0],P.pz-ext.plaza[1]):1e9; for(var _k=0;_k<TW.length;_k++){ var _d=Math.hypot(P.px-TW[_k].x,P.pz-TW[_k].z); if(_d<d) d=_d; } g.visible=d<240; if(!g.visible) return;
    ext.t+=dt; var na=G3.night(), t=ext.t;
    for(var i=0;i<ext.mats.length;i++) ext.mats[i].emissiveIntensity=na*.95;
    for(i=0;i<ext.lamps.length;i++) ext.lamps[i].emissiveIntensity=na*1.0;
    for(i=0;i<ext.fx.length;i++){ ext.fx[i].m.emissiveIntensity=(Math.sin(t*3+ext.fx[i].ph*2)>0.5)?2:0.15; }
    if(ext.jets) for(i=0;i<ext.jets.length;i++){ var j=ext.jets[i], k=1+Math.sin(t*3+i)*.25; j.scale.set(1,k,1); j.position.y=.52+.65*k; }
    if(ext.smoke) for(i=0;i<ext.smoke.length;i++){ var s=ext.smoke[i], u=(t*.18+s.userData.ph)%1; s.position.set(s.userData.sx+Math.sin(t+i)*.2,1.3+u*1.2,185.6+Math.cos(t*.7+i)*.2); s.scale.setScalar(.6+u*1.6); s.material.opacity=.5*(1-u); }
  }
});

/* ═════════════ 내부 공용 ═════════════ */
function K(){ return window.XKIT; }
var MC2={};
function RNG(seed){ var s=seed>>>0; return function(){ s=(Math.imul(s,1664525)+1013904223)>>>0; return s/4294967296; }; }
function hashS(str){ var h=2166136261; for(var i=0;i<str.length;i++){ h^=str.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function pickR(r,a){ return a[(r()*a.length)|0]; }
function lit(G3b,tex,glow){ var m=G3b.curveMat(new T.MeshStandardMaterial({map:tex,roughness:.8,side:T.DoubleSide})); m.emissive=new T.Color(0xffffff); m.emissiveMap=tex; m.emissiveIntensity=glow==null?.7:glow; return m; }

/* 모니터 화면(오류 로그/코드/파형) */
function scrMat(G3b,v){ var k='scr'+v; if(MC2[k]) return MC2[k]; var X=K();
  var tex=X.cv(256,176,function(c,W,H){ c.fillStyle=v===0?'#220808':(v===1?'#08140c':'#0a1020'); c.fillRect(0,0,W,H); c.font='700 13px monospace';
    if(v===0){ for(var i=0;i<10;i++){ c.fillStyle=i%3===0?'#ff5a4a':'#d89a8a'; c.fillText(['ERROR: yield < 82%','Segfault (core dumped)','BUILD FAILED  x17','Timeout: lot#A4471','FAIL tc_0293','assert(0) @ sim.cc:88','retry 9/9 ...','WARN: ECC fail','JIRA-48213 reopened','FATAL: no coffee'][i],8,18+i*16); } }
    else if(v===1){ for(var j=0;j<10;j++){ c.fillStyle=j%4===0?'#7aff9a':'#3aa860'; c.fillText(['module top(clk,rst);','  always @(posedge clk)','  if(!rst) q<=0;','  else q<=d^(q>>1);','// TODO: fix timing','// 야근 3일차','endmodule','$ make -j8 ...','[ 82%] Building','git commit -m "fix"'][j],8,18+j*16); } }
    else { c.strokeStyle='#4ac8ff'; c.lineWidth=2; c.beginPath(); for(var x=0;x<W;x+=4){ var y=H*.5+Math.sin(x*.07)*30*Math.sin(x*.013)+((x*7)%11)-5; if(x===0)c.moveTo(x,y); else c.lineTo(x,y); } c.stroke(); c.fillStyle='#ff9a4a'; c.fillText('Vth distribution',8,16); c.fillText('σ = 41mV  (!)',8,34); } });
  return MC2[k]=lit(G3b,tex,.75); }

/* 어질러진 소품 */
function litter(g,X,r,x,y,z){
  var c=r();
  if(c<.28){ X.cy(g,.075,.055,.11,0xf4f0e8,x,y+.055,z,0,10); X.cy(g,.076,.076,.02,0xd8453a,x,y+.12,z,0,10); X.bx(g,.14,.004,.1,0xd8453a,x+.1,y+.12,z).rotation.y=r()*3; }      // 컵라면
  else if(c<.52){ X.cy(g,.03,.03,.11,pickR(r,[0xc8ccd2,0x3a6ad8,0xd8453a,0x4ab050]),x,y+.055,z,0,8); }                                                                        // 에너지드링크
  else if(c<.74){ X.cy(g,.036,.03,.08,0xffffff,x,y+.04,z,0,8); X.cy(g,.03,.03,.01,0x5a3a22,x,y+.082,z,0,8); }                                                                   // 식은 커피
  else if(c<.9){ for(var i=0;i<3;i++){ var b=X.bx(g,.06,.004,.06,pickR(r,[0xfff070,0xff9ac0,0x8af0a0]),x+i*.03,y+.003+i*.004,z+i*.02); b.rotation.y=r()*1.5; } }                 // 포스트잇
  else { var t=X.M(X.TORG(.05,.008,PI*2),X.MAT(0x22252a),g,x,y+.01,z); t.rotation.x=PI/2; t.rotation.z=r()*3; }                                                                 // 엉킨 케이블
}

/* 책상 세트: 모니터는 +z 를 향하고, 사람은 +z 쪽에 앉아 -z(카메라) 방향을 본다. 반환: 앉는 월드 위치 */
function deskSet(g,X,G3b,r,x,z,ry,v){
  ry=ry||0; var u=X.grp(g,x,0,z,ry);
  X.bx(u,1.0,.05,.56,0xa89878,0,.74,0); X.bx(u,.05,.72,.5,0x7a6a52,-.46,.36,0); X.bx(u,.05,.72,.5,0x7a6a52,.46,.36,0);
  X.bx(u,1.04,.5,.03,0x9aa0a8,0,1.0,-.24);                                       // 파티션(앞쪽)
  var mon=X.grp(u,0,.77,-.04); X.bx(mon,.4,.28,.03,0x22262c,0,.22,0); var sc=new T.Mesh(new T.PlaneGeometry(.36,.24),scrMat(G3b,v==null?(r()*3|0):v)); sc.position.set(0,.22,.017); mon.add(sc); X.bx(mon,.05,.1,.05,0x30343c,0,.05,0);
  X.bx(u,.34,.015,.12,0x2a2a30,0,.77,.16);                                        // 키보드
  for(var i=0;i<3+(r()*3|0);i++) litter(u,X,r,-.4+r()*.8,.765,-.15+r()*.38);
  // 포스트잇 덕지덕지(모니터 테두리)
  for(i=0;i<3;i++){ var p=X.bx(u,.05,.05,.004,pickR(r,[0xfff070,0xff9ac0,0x8af0a0]),-.22+i*.22+(r()-.5)*.04,1.0+(r()-.5)*.1,-.06); p.rotation.z=(r()-.5)*.5; }
  // 의자
  X.bx(u,.44,.06,.42,0x3a3e48,0,.46,.62); X.bx(u,.4,.5,.06,0x3a3e48,0,.74,.84); X.cy(u,.03,.03,.42,0x666,0,.23,.62,0,6); X.cy(u,.2,.2,.03,0x444,0,.02,.62,0,10);
  if(r()<.4) X.bx(u,.46,.12,.2,pickR(r,[0x6a7a9a,0x9a6a6a,0x6a9a7a]),0,.58,.9);                 // 담요/목베개
  var s=Math.sin(ry), c=Math.cos(ry);
  return {x:x+0*c+.62*s, z:z-0*s+.62*c, face:ry+PI, g:u};
}

/* 피곤한 사람: 다크서클 + 반쯤 감긴 눈 */
function tire(X,P){ var h=P.head; P.eyes.forEach(function(e){ e.scale.y=.4; }); [-1,1].forEach(function(s){ X.sp(h,.04,0x6a566a,s*.075,-.05,.183,1.4,.5,.4,{roughness:1}); }); }
var YAWN=0;
function tiredFx(X,mode){
  return function(a,t,mv,dt){
    var P=a.P, ph=a.ph||0;
    if(mode==='walk'||mode==='coffee'){
      P.up.rotation.x=.17+Math.sin(t*.8+ph)*.03; P.head.rotation.x=.32+Math.sin(t*.6+ph)*.05; P.head.rotation.z=Math.sin(t*.5+ph)*.1;
      if(mv){ P.arms[0].rotation.x*=.4; P.arms[1].rotation.x*=.4; P.up.position.y=Math.abs(Math.sin(t*3.2+ph))*.012; }
      if(mode==='coffee'){ P.arms[1].rotation.x=-1.85+Math.sin(t*.9+ph)*.06; P.arms[1].rotation.z=.3; }
      a._yw=(a._yw==null?3+ph*1.3:a._yw)-dt; if(a._yw<0){ a._yw=8+Math.random()*6; a._yu=0; }
      if(a._yu!=null){ a._yu+=dt*.7; if(a._yu>1) a._yu=null; else { var k=Math.sin(a._yu*PI); P.arms[0].rotation.x=-2.4*k+P.arms[0].rotation.x*(1-k); P.head.rotation.x-=.3*k; if(P.mouth) P.mouth.scale.set(1+.6*k,1+1.6*k,1); } }
    } else {
      P.legs[0].rotation.x=P.legs[1].rotation.x=-1.5;
      if(mode==='type'){ P.arms[0].rotation.x=-1.2+Math.sin(t*9+ph)*.1; P.arms[1].rotation.x=-1.2+Math.cos(t*8+ph)*.1; P.arms[0].rotation.z=-.1; P.arms[1].rotation.z=.1; P.up.rotation.x=.14+Math.sin(t*.4+ph)*.03; P.head.rotation.x=.22+Math.sin(t*.7+ph)*.06; }
      else if(mode==='stare'){ P.arms[0].rotation.x=-.5; P.arms[1].rotation.x=-.5; P.up.rotation.x=.04; P.head.rotation.x=-.12; P.head.rotation.z=Math.sin(t*.4+ph)*.08; if(P.mouth) P.mouth.scale.set(1,1.6+Math.sin(t*.6)*.4,1); P.eyes.forEach(function(e){ e.scale.y=.28; }); }
      else if(mode==='sleep'){ P.up.rotation.x=.55; P.head.rotation.x=.95; P.arms[0].rotation.x=-1.5; P.arms[1].rotation.x=-1.5; P.arms[0].rotation.z=-.2; P.arms[1].rotation.z=.2; P.up.position.y=Math.sin(t*1.4+ph)*.012; P.eyes.forEach(function(e){ e.scale.y=.1; }); if(a.zzz){ var u=((t*.5+ph)%1); a.zzz.position.set(.15+u*.1,1.0+u*.4,0); a.zzz.material.opacity=1-u; } }
    }
  }; }

/* ═════════════ 층 종류 ═════════════ */
var NAMES=['김과장','박대리','이책임','최수석','정사원','한주임','오팀장','윤선임','서연구원','강사원'];
var LINES={
  all:['야근 3일차…','빌드 또 깨졌네…','커피… 커피 한 잔만…','집에 가고 싶다','이거 내일 데모인데','퇴근이 뭐예요?','릴리즈 노트… 쓰다 잠들었네','수율이… 수율이…','어제가 오늘이고 오늘이 어제…','눈이 안 떠져…','샤워 언제 했더라','주말? 그게 뭐죠'],
  lab:['웨이퍼 또 깨졌네…','이 장비 점검 중인데…','로트 번호가 뭐였지…','클린룸 3일째…'],
  design:['타이밍이 안 맞네…','DRC 에러 또 떴어…','레이아웃 다시 짜야 돼…','테이프아웃이 내일인데…','시뮬레이션 3일째 도는 중…','P&R 결과가 또 망했어…','이 마진으로 되겠냐…'],
  meet:['다음 슬라이드…','회의가 회의를 부르네','회의록은 누가…','네? 방금 뭐라고…'],
  sleep:['5분만… 5분만…','퇴근 안 하고 출근한 기분','자도 잔 게 아냐…'],
  eat:['이게 점심인지 야식인지…','식권이 남았네…','국이 짜다… 그래도 먹자']
};
function mkLines(r,extra){ var pool=(extra||[]).concat(LINES.all), out=[]; for(var i=0;i<3;i++) out.push(pickR(r,pool)); return out; }

var SK=[0xdcc4a8,0xd8bea0,0xe0ccb0,0xcdb398], HAIR=[0x2a2018,0x3a2a1a,0x1c1c22,0x4a3a2a], TOPS=[0x7a8aa0,0x8a8a78,0x6a7a6a,0x9a8a7a,0x6a6a84,0xa09080], BOTS=[0x4a4a58,0x3a3a44,0x5a5448,0x40485a];
function mkEng(X,r,o){ o=o||{}; var opt={skin:pickR(r,SK),hair:pickR(r,HAIR),top:o.top||pickR(r,TOPS),bot:pickR(r,BOTS),hs:pickR(r,['short','short','long','bun','short']),glasses:r()<.45?1:0,pack:r()<.2?0x3a3a44:0}; Object.assign(opt,o.opt||{}); var p=X.person(opt); tire(X,p.userData.P); return p; }

function base(ctx){
  var X=K(), G3b=ctx.G3b, Kit=ctx.Kit, tw=ctx.tw, n=ctx.n, r=ctx.r, g=new T.Group(), pulse=[];
  var o=ctx.pal||{};
  g.add(Kit.shell(o.floor||0x8c8e7c,o.wall||0xc6c8ae,{side:o.side||0xbcbea6,base:o.base||0x6a6c5c,rug:o.rug}));
  var L1=X.light(g,o.light||0xdfe8b0,o.li||.62,0,2.4,1.6,10);
  // 천장 형광등(누런 연녹 + 하나는 깜빡)
  var fl=[]; [-1.4,1.4].forEach(function(x,i){ fl.push(X.eb(g,1.1,.04,.2,0xe8f0b8,x,2.78,1.5+i*.2,.9)); });
  // 바닥 얼룩
  for(var i=0;i<4;i++){ var st=X.cy(g,.22+r()*.3,.22+r()*.3,.006,0x5a4c38,-2+r()*4,.012,.1+r()*2.6,{transparent:true,opacity:.35},14); }
  // 제목판
  X.board(g,3.3,.62,[[tw.name+'  ·  '+n+'F',.46,'#fff','900'],[(ctx.title||tw.dept),.3,tw.accS,'700']],{bg:'#242a36',bd:tw.accS},0,2.52,3.56,PI);
  // 엘리베이터 (왼쪽 벽)
  var eb=X.grp(g,-2.62,0,1.55,0); X.bx(eb,.12,2.15,1.9,0x5a6068,0,1.08,0);
  [-.45,.45].forEach(function(dz){ X.bx(eb,.06,1.95,.82,0xaab0b8,.08,1.0,dz); }); X.bx(eb,.04,1.95,.02,0x30343a,.1,1.0,0);
  X.board(g,.7,.26,[[''+n,.82,'#ff7a30','900']],{bg:'#14100c',glow:1.0},-2.62+.1,2.38,1.55,PI/2);
  X.board(g,.34,.3,[['▲',.5,'#7aff9a','900'],['▼',.5,'#ff7a7a','900']],{bg:'#14100c',glow:.8},-2.62+.1,1.1,2.58,PI/2);
  X.board(g,1.0,.2,[['엘리베이터 → 우측 패널에서 층 선택',.7,'#e8e8c8','700']],{bg:'#3a3a30'},-2.69,2.72,1.55,PI/2);
  // 창(도시 야경)
  var vt=X.cv(256,200,function(c,W,H){ var hi=n/FLOORS; var gr=c.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#0a1230'); gr.addColorStop(1,hi>.7?'#2a3a68':'#1a2448'); c.fillStyle=gr; c.fillRect(0,0,W,H);
    var s=hashS(tw.k+n); function rn(){ s=(Math.imul(s,1664525)+1013904223)>>>0; return s/4294967296; }
    for(var i=0;i<60;i++){ c.fillStyle='rgba(255,255,255,'+(.2+rn()*.7)+')'; c.fillRect(rn()*W,rn()*H*.5,1.6,1.6); }
    var base0=H*(.9-hi*.35); for(var b=0;b<10;b++){ var bw=18+rn()*30, bh=20+rn()*(70-hi*40), bx0=b*26+rn()*8; c.fillStyle='#0c1022'; c.fillRect(bx0,base0-bh+ (hi*40),bw,H); for(var wy=0;wy<bh-6;wy+=9) for(var wx=3;wx<bw-3;wx+=8){ if(rn()<.5){ c.fillStyle=rn()<.7?'#ffd870':'#9ad0ff'; c.fillRect(bx0+wx,base0-bh+(hi*40)+wy+4,3,5); } } }
    if(hi>.5){ c.fillStyle='rgba(120,190,230,.5)'; c.fillRect(0,H*.82,W,H*.1); } });
  [[0.9],[2.3]].forEach(function(zz){ var m=new T.Mesh(new T.PlaneGeometry(1.15,.9),lit(G3b,vt,.55)); m.position.set(2.69,1.75,zz[0]+.0); m.rotation.y=-PI/2; g.add(m); X.bx(g,.04,.98,1.22,0x8a8c80,2.68,1.75,zz[0]); });
  // 계단 포털 + 나가기
  var P=[];
  if(n<FLOORS && !(tw.k==='abc' && n===6)){ var d1=X.M(X.CYLG(.4,.4,.03,20),X.EMI(0xffe08a,0xffd060,.9),g,-1.75,.02,.4); pulse.push(d1); var tg=X.tag('▲ '+(n+1)+'층 계단',null,'#ffe08a'); tg.position.set(-1.75,.7,.4); tg.scale.set(.95,.27,1); g.add(tg); P.push({x:-1.75,z:.4,r:.4,to:floorId(tw,n+1),label:(n+1)+'층'}); }
  if(n>1){ var d2=X.M(X.CYLG(.4,.4,.03,20),X.EMI(0x8ae0ff,0x60c8ff,.9),g,1.75,.02,.4); pulse.push(d2); var tg2=X.tag('▼ '+(n-1)+'층 계단',null,'#9ae0ff'); tg2.position.set(1.75,.7,.4); tg2.scale.set(.95,.27,1); g.add(tg2); P.push({x:1.75,z:.4,r:.4,to:floorId(tw,n-1),label:(n-1)+'층'}); }
  window.ROOM_PORTALS[floorId(tw,n)]=P;
  var ex=X.M(X.CYLG(.4,.4,.03,20),X.EMI(0xffe08a,0xffd060,.7),g,0,.02,-.05); ex.scale.set(1.2,1,1.2);
  var et=X.tag(n===1?'▼ 밖으로 나가기':'▼ 1층 로비로',null,'#9ae0ff'); et.position.set(0,.55,-.05); et.scale.set(.95,.27,1); g.add(et);
  return {g:g,X:X,pulse:pulse,fl:fl,L1:L1};
}

/* 사람 배치 도우미: 책상 앉은 사람 / 걷는 사람 */
function seated(ctx,B,ds,mode,label){ var X=ctx.X, r=ctx.r; var p=mkEng(X,r); var a={g:p,label:label||'',sub:label?'':'',lines:mkLines(r,ctx.extra),sp:.2,x:ds.x,z:ds.z,y:.27,face:ds.face,still:true,col:'#d8d8b0'};
  var fx=tiredFx(X,mode); a.fx=fx; if(mode==='sleep'){ a.zzz=X.emoji('💤',.3); a.zzz.material.opacity=1; }
  a.init=function(a){ if(a.zzz) a.root.add(a.zzz); }; ctx.A.push(a); return a; }
function walker(ctx,mode,label,x,z,opt){ var X=ctx.X, r=ctx.r; var p=mkEng(X,r,opt); var a={g:p,label:label||'',lines:mkLines(r,ctx.extra),sp:.2+r()*.08,x:x,z:z,col:'#d8d8b0'};
  a.fx=tiredFx(X,mode); if(mode==='coffee'){ a.init=function(a){ X.cy(a.P.arms[1],.032,.027,.07,0xffffff,0,-.25,.04,0,8); X.cy(a.P.arms[1],.03,.03,.01,0x5a3a22,0,-.215,.04,0,8); }; } ctx.A.push(a); return a; }

function finish(ctx,box,extraUpd){
  var X=ctx.X, A=ctx.A, g=ctx.g;
  A.forEach(function(a){ a.col=a.col||'#d8d8b0'; });
  var crowd=X.crowd(g,A,box);
  A.forEach(function(a){ if(!a.label&&a.tagS) a.tagS.visible=false; });
  var pf=X.pulser(ctx.pulse), t=0, fl=ctx.fl, L1=ctx.L1, base1=L1.intensity;
  g.userData.update=function(dt){ dt=dt||.016; t+=dt; crowd(dt); pf(dt);
    var f=(Math.sin(t*37)*Math.sin(t*11.3)>.93)?.35:1; L1.intensity=base1*f; for(var i=0;i<fl.length;i++) fl[i].material.emissiveIntensity=.9*f;
    if(extraUpd) extraUpd(dt,t); };
}

/* ── 1층 로비 ── */
function F_lobby(ctx){ var X=ctx.X,r=ctx.r,g=ctx.g,tw=ctx.tw;
  X.board(g,2.6,.9,null||[['SAMSUNG',.5,'#fff','900'],[tw.kr+' · '+tw.dept,.22,tw.accS,'700']],{bg:'#14284a',bd:'#7ab0ff'},0,1.55,3.58,PI);
  // 보안 게이트 3대
  [-.9,0,.9].forEach(function(x,i){ var u=X.grp(g,x,0,2.55); X.bx(u,.1,1.0,.8,0x9aa4b0,-.3,.5,0); X.bx(u,.1,1.0,.8,0x9aa4b0,.3,.5,0); X.eb(u,.08,.06,.08,i===1?0xff4a4a:0x4aff7a,-.3,1.05,-.2,1); X.eb(u,.08,.06,.08,i===1?0xff4a4a:0x4aff7a,.3,1.05,-.2,1); X.bx(u,.5,.4,.02,i===1?0xc03a3a:0x3aa86a,0,.8,.0,{transparent:true,opacity:.45}); });
  // 안내 데스크 + 카페 카운터
  var d=X.grp(g,1.7,0,3.1,0); X.bx(d,1.5,.9,.5,0xb8b8a8,0,.45,0); X.bx(d,1.6,.06,.58,0x4a5060,0,.92,0); monitorSmall(X,ctx.G3b,d,.3,.95,0,1);
  var cf=X.grp(g,-1.5,0,3.15,0); X.bx(cf,1.7,.9,.5,0x6a4a34,0,.45,0); X.bx(cf,1.8,.06,.58,0xe8d8b8,0,.92,0); X.cy(cf,.12,.1,.3,0xb8b8c0,-.4,1.1,0,0,10); X.bx(cf,.6,.35,.2,0x3a3a42,.3,1.1,0); X.board(cf,.9,.3,[['☕ 아메리카노 0원',.55,'#ffd890','800']],{bg:'#2a1a10'},0,1.5,-.1,PI);
  // 소파·화분(먼지 낀)
  X.PR.sofa(g,2.15,1.6,PI/2,0x7a7a6a); X.PR.plant(g,-2.2,2.9,0,0x6a8a5a); litter(g,X,r,2.1,.5,1.5);
  seated2(ctx,'guard',1.7,2.7);
  walker(ctx,'coffee','경비 이씨',-.6,1.3,{opt:{top:0x2a3a5a,hat:'cap',hatc:0x2a3a5a}});
  walker(ctx,'walk',null,.8,1.4); walker(ctx,'walk',null,-1.2,.9);
  ctx.extra=['출입증 어디 뒀지…','게이트가 또 안 열려…']; }
function seated2(ctx,kind,x,z){ var X=ctx.X,r=ctx.r; var p=mkEng(X,r,{top:0x2a3a5a,opt:{hat:'cap',hatc:0x2a3a5a}}); var a={g:p,label:'경비 박씨',sub:'졸음 근무',lines:['…zzz','출입증 찍으세요…','교대는 언제…'],sp:.2,x:x,z:z+.45,face:PI,still:true,col:'#ffd890'}; a.fx=function(a,t,mv,dt){ var P=a.P; P.up.rotation.x=.3; P.head.rotation.x=.7+Math.sin(t*.8)*.05; P.arms[0].rotation.x=-1.0; P.arms[1].rotation.x=-1.0; P.eyes.forEach(function(e){e.scale.y=.12;}); }; ctx.A.push(a); }
function monitorSmall(X,G3b,p,x,y,z,v){ var u=X.grp(p,x,y,z); X.bx(u,.34,.24,.03,0x22262c,0,.2,0); var sc=new T.Mesh(new T.PlaneGeometry(.3,.2),scrMat(G3b,v)); sc.position.set(0,.2,-.017); sc.rotation.y=PI; u.add(sc); return u; }

/* ── 2층 구내식당 ── */
function F_cafeteria(ctx){ var X=ctx.X,r=ctx.r,g=ctx.g;
  X.board(g,3.0,.5,[['오늘의 야식 메뉴 — 제육 · 미역국 · 김치',.46,'#ffe8a0','800']],{bg:'#2a2418',bd:'#c8a860'},-.4,2.0,3.57,PI);
  var ln=X.grp(g,.2,0,3.2); X.bx(ln,3.4,.9,.55,0x9a9a90,0,.45,0); X.bx(ln,3.5,.06,.62,0xd8d8d0,0,.92,0); for(var i=0;i<4;i++){ X.cy(ln,.2,.18,.1,pickR(r,[0xd8a050,0x8aa058,0xc86a4a,0xe8d8a0]),-1.2+i*.8,1.0,0,0,12); X.cy(ln,.06,.06,.01,0xffffff,-1.2+i*.8,1.12,0,0,6); }
  [[-1.0,1.55],[1.0,1.55]].forEach(function(p,ti){ var t=X.PR.table(g,p[0],p[1],0); for(var k=0;k<2;k++){ var tr=X.bx(t,.3,.02,.2,0x7a7a8a,-.2+k*.45,.76,0); litter(t,X,r,.2+k*.1,.76,.2); } });
  vend(X,g,2.4,2.4,0xd8302a,'COLA');
  var ps=[[-1.0,2.2,'sleep'],[1.0,2.2,'stare'],[-.5,.9,'coffee']]; ctx.obs=[[-1,1.55,.62],[1,1.55,.62]];
  ps.forEach(function(p,i){ if(p[2]==='coffee') walker(ctx,'coffee',i===2?'박대리':'',p[0],p[1]); else { var ds={x:p[0],z:p[1]+.0,face:PI}; var a=seated(ctx,0,ds,p[2],i===0?'이책임':''); a.y=.2; } });
  walker(ctx,'walk',null,.3,.5); ctx.extra=LINES.eat; }
function vend(X,g,x,z,col,lab){ var v=X.grp(g,x,0,z,-PI/2); X.bx(v,.62,1.55,.5,col,0,.78,0); X.bx(v,.5,.9,.02,0x1c2430,0,1.0,.26); X.eb(v,.46,.86,.01,0xe8f0c8,0,1.0,.272,.5); X.board(v,.5,.12,[[lab,.8,'#fff','900']],{bg:'#8a1a14'},0,1.57,.265,0); }

/* ── 3층 편의점 + 헬스장 ── */
function F_store(ctx){ var X=ctx.X,r=ctx.r,g=ctx.g;
  X.board(g,1.3,.4,[['CU 편의점 24H',.5,'#fff','900']],{bg:'#6a2a9a'},-1.1,2.3,3.57,PI); X.board(g,1.3,.4,[['FITNESS 헬스장',.5,'#ffe08a','900']],{bg:'#2a2a30'},1.5,2.3,3.57,PI);
  [-1.7,-.9].forEach(function(x){ var s=X.grp(g,x,0,3.2); X.bx(s,.7,1.6,.4,0xdcdcd0,0,.8,0); for(var rr=0;rr<4;rr++) for(var c=0;c<4;c++) X.bx(s,.12,.2,.1,pickR(r,[0xe05a4a,0x4a8ae0,0xf0c040,0x5ab060,0xf0f0f0]),-.25+c*.17,.25+rr*.38,-.2); });
  var cn=X.grp(g,-.1,0,3.1); X.bx(cn,.8,.9,.4,0x8a6aa8,0,.45,0); X.bx(cn,.85,.05,.45,0xe8e0d0,0,.92,0);
  [1.3,2.0].forEach(function(x){ var tm=X.grp(g,x,0,3.0); X.bx(tm,.6,.1,1.1,0x30343a,0,.3,0); X.bx(tm,.7,.6,.12,0x4a4e56,0,.9,.5); X.bx(tm,.05,.7,.05,0x888,-.3,.65,-.4); X.bx(tm,.05,.7,.05,0x888,.3,.65,-.4); X.bx(tm,.6,.04,.08,0x222,0,1.0,-.4); });
  var runner=walker(ctx,'walk','한주임',1.3,2.3); runner.still=true; runner.sp=0; runner.fx=function(a,t,mv,dt){ var P=a.P; var s=Math.sin(t*5); P.legs[0].rotation.x=s*.7; P.legs[1].rotation.x=-s*.7; P.arms[0].rotation.x=-s*.7; P.arms[1].rotation.x=s*.7; P.up.rotation.x=.25; P.head.rotation.x=.4; P.eyes.forEach(function(e){e.scale.y=.3;}); runner.g.rotation.y=PI; };
  var clerk=seated(ctx,0,{x:-.1,z:3.45,face:PI},'stare','알바 최군'); clerk.y=.0; clerk.fx=function(a,t){ var P=a.P; P.up.rotation.x=.1; P.head.rotation.x=.4; P.arms[0].rotation.x=-.8; P.arms[1].rotation.x=-.8; P.eyes.forEach(function(e){e.scale.y=.2;}); };
  walker(ctx,'coffee',null,-.4,1.2); litter(g,X,r,-.1,.95,3.05); ctx.extra=['컵라면이 저녁…','샌드위치 폐기 시간까지 기다림']; }

/* ── 일반 사무층 ── */
function F_office(ctx){ var X=ctx.X,r=ctx.r,g=ctx.g,G3b=ctx.G3b,n=ctx.n;
  var v=(n+ctx.tw.k.length)%3;
  var xs=v===1?[-1.5,-.5,.5,1.5]:[-1.9,-.95,0,.95,1.9], modes=['type','sleep','type','stare','type'];
  xs.forEach(function(x,i){ var ds=deskSet(g,X,G3b,r,x,3.0,0,null); var mode=pickR(r,['type','type','stare','sleep','type']); seated(ctx,0,ds,mode,i===1?pickR(r,NAMES):''); });
  // 측면 데스크 1
  if(v!==1){ var ds2=deskSet(g,X,G3b,r,2.1,1.6,-PI/2,0); seated(ctx,0,ds2,'type',''); }
  // 화이트보드 (D-day)
  X.board(g,1.5,.9,[['D-'+(n%4+1)+'  마감',.4,'#d82a2a','900'],['버그 '+(40+(n*7)%60)+'개 남음',.3,'#223','800']],{bg:'#f2f4ee',bd:'#9a9a90'},-2.69,1.7,2.8,PI/2);
  // 야전침대(접이식) + 박스
  if(v===2){ X.bx(g,.6,.12,1.2,0x6a7a5a,-2.0,.25,2.2); X.bx(g,.56,.1,.6,0x8a6a5a,-2.0,.35,2.45); }
  var w1=walker(ctx,'walk',pickR(r,NAMES),-.5,1.1); walker(ctx,'coffee',null,.9,1.0);
  for(var i=0;i<5;i++) litter(g,X,r,-1.7+r()*3.4,.01,.5+r()*1.6);   // 바닥에 굴러다니는 캔/컵
  ctx.extra=[]; }

/* ── 연구 랩층 (클린룸 창 + 장비) ── */
function F_lab(ctx){ var X=ctx.X,r=ctx.r,g=ctx.g,tw=ctx.tw,n=ctx.n;
  var wall=X.grp(g,0,0,3.55); X.bx(wall,5.4,1.2,.08,0x70787e,0,.6,0); X.bx(wall,5.4,.9,.04,0xf0e0a0,0,1.7,0,{transparent:true,opacity:.28}); X.bx(wall,5.4,.1,.1,0x70787e,0,2.2,0);
  X.board(g,1.8,.26,[['⚠ CLEAN ROOM · CLASS 10',.7,'#222','900']],{bg:'#e8c020'},0,2.5,3.5,PI);
  var tools=[]; for(var i=0;i<4;i++){ var u=X.grp(g,-1.9+i*1.25,0,3.85); X.bx(u,.9,.9,.7,i%2?0xd8dce0:0xc0c8d0,0,.45,0); X.bx(u,.9,.14,.7,0x9aa0a8,0,1.0,0); var lamp=X.es(u,.04,0xffa030,.35,.7,-.36,1.0); tools.push(lamp); X.bx(u,.3,.4,.02,0x20303a,-.15,.5,-.36); }
  // 웨이퍼 FOUP 선반(실내 앞 벽)
  var sh=X.grp(g,2.55,0,.7,-PI/2); X.bx(sh,1.2,1.5,.4,0x8a9098,0,.75,0); for(var rr=0;rr<3;rr++) for(var c=0;c<3;c++) X.bx(sh,.3,.3,.28,0xe8d8a0,-.4+c*.4,.25+rr*.45,-.02,{transparent:true,opacity:.8});
  // 방진복 입은 사람(안쪽) + 복도 사람
  [[-1.0,3.55,'type'],[.6,3.55,'stare']].forEach(function(p,i){ var q=mkEng(X,r,{top:0xf4f4f0,opt:{hat:'net',mask:1,coat:0xf4f4f0,glasses:1}}); var a={g:q,label:i?'':'엄책임',lines:mkLines(r,LINES.lab),sp:.2,x:p[0],z:p[1]-.5,face:PI,still:true,y:0,col:'#f0e8b0'}; a.fx=function(a,t){ var P=a.P; P.up.rotation.x=.2+Math.sin(t*.5)*.03; P.head.rotation.x=.3; P.arms[0].rotation.x=-1.1+Math.sin(t*3+i)*.08; P.arms[1].rotation.x=-1.0; }; ctx.A.push(a); });
  walker(ctx,'coffee','권연구원',.2,1.2,{top:0xf4f4f0,opt:{coat:0xf4f4f0}}); walker(ctx,'walk',null,-1.2,.8);
  litter(g,X,r,.5,.01,1.6); litter(g,X,r,-.8,.01,2.0); ctx.extra=LINES.lab;
  ctx.upd=function(dt,t){ for(var i=0;i<tools.length;i++) tools[i].material.emissiveIntensity=(Math.sin(t*4+i*1.7)>0)?1.5:.2; }; }

/* ── 설계 랩(DSR): 칩 레이아웃·타이밍 리포트 모니터월 ── */
function F_design(ctx){ var X=ctx.X,r=ctx.r,g=ctx.g,G3b=ctx.G3b,n=ctx.n; F_office(ctx);
  var lay=X.cv(768,256,function(c,W,H){ c.fillStyle='#08121c'; c.fillRect(0,0,W,H);
    var s=n*977+13; function rn(){ s=(Math.imul(s,1664525)+1013904223)>>>0; return s/4294967296; }
    var cols=['#3ad0ff','#ff6aa0','#ffd24a','#7aff9a','#b890ff'];
    for(var i=0;i<70;i++){ c.fillStyle=cols[i%5]+'55'; c.fillRect(rn()*W,rn()*H,10+rn()*70,6+rn()*28); }
    c.strokeStyle='#3ad0ff'; c.lineWidth=1; for(i=0;i<40;i++){ c.beginPath(); var x0=rn()*W,y0=rn()*H; c.moveTo(x0,y0); c.lineTo(x0+rn()*120-60,y0); c.lineTo(x0+rn()*120-60,y0+rn()*60-30); c.stroke(); }
    c.fillStyle='#ff4a4a'; c.font='700 18px '+FONT; c.fillText('DRC ERR: '+(30+(n*13)%90),12,H-12); c.fillStyle='#7aff9a'; c.fillText('WNS -0.0'+(n%9+1)+'ns',W-150,H-12); });
  var pm=new T.Mesh(new T.PlaneGeometry(2.6,.9),lit(G3b,lay,.9)); pm.position.set(0,1.85,3.56); pm.rotation.y=PI; g.add(pm); X.bx(g,2.7,1.0,.05,0x2a2a30,0,1.85,3.6);
  X.board(g,2.2,.28,[['TAPE-OUT D-'+(n%5+1)+' · DSR 설계',.62,'#ffd24a','900']],{bg:'#14202c'},0,2.5,3.55,PI);
  ctx.extra=LINES.design; ctx.title='설계 랩 · 반도체 설계(Design)'; }

/* ── 회의실층 ── */
function F_meeting(ctx){ var X=ctx.X,r=ctx.r,g=ctx.g,n=ctx.n;
  var rm=X.grp(g,0,0,3.0); X.bx(rm,4.6,.1,.04,0x8a9098,0,2.2,0); X.bx(rm,4.6,1.5,.03,0xbfe0e8,0,1.4,-.55,{transparent:true,opacity:.22}); X.bx(rm,.06,2.2,1.2,0x8a9098,-2.3,1.1,0); X.bx(rm,.06,2.2,1.2,0x8a9098,2.3,1.1,0);
  X.bx(rm,2.8,.07,.9,0xb8a47a,0,.72,0); [-1.2,1.2].forEach(function(x){ X.bx(rm,.07,.7,.8,0x6a5a42,x,.35,0); });
  X.board(rm,1.8,1.0,[['Q'+(n%4+1)+' Yield Review',.28,'#1a3a8a','900'],['수율 ▼ 3.2%p',.22,'#c02020','800'],['원인: 미상',.2,'#333','700']],{bg:'#f4f4ee',bd:'#999',glow:.4},0,1.5,1.4,0);
  var seats=[[-1.1,-.6,'sleep'],[-.35,-.6,'stare'],[.4,-.6,'sleep'],[1.1,-.6,'stare'],[-.7,.58,'type'],[.9,.58,'stare']];
  seats.forEach(function(s,i){ var fz=(s[1]<0?PI:0); var p=mkEng(X,r); var a={g:p,label:i===1?'오팀장':'',lines:mkLines(r,LINES.meet),sp:.2,x:s[0],z:3.0+s[1]*1.0+(s[1]<0?-.1:.1),face:fz,still:true,y:.25,col:'#d8d8b0'}; a.fx=tiredFx(X,s[2]); if(s[2]==='sleep'){ a.zzz=X.emoji('💤',.3); a.init=function(a){ a.root.add(a.zzz); }; } ctx.A.push(a); litter(rm,X,r,s[0]+(r()-.5)*.2,.76,s[1]*.5); });
  walker(ctx,'coffee','신입 정군',-.6,1.0); walker(ctx,'walk',null,1.1,1.3);
  ctx.extra=LINES.meet; ctx.title='대회의실 · 수율 회의 (또)'; }

/* ── 수면실층 ── */
function F_sleep(ctx){ var X=ctx.X,r=ctx.r,g=ctx.g,tw=ctx.tw; ctx.pal={floor:0x6a6c60,wall:0xaeb09a,side:0xa4a690,light:0xc8d0a0,li:.45};
  var sleepers=[]; var cots=[[-1.5,3.0],[0,3.0],[1.5,3.0],[2.0,1.9]];
  cots.forEach(function(c,i){ var u=X.grp(g,c[0],0,c[1],i===3?-PI/2:0); X.bx(u,.7,.18,1.5,0x5a6050,0,.22,0); X.bx(u,.66,.1,1.4,pickR(r,[0x7a8aa8,0x8a7a6a,0x6a8a7a]),0,.32,.05); X.bx(u,.4,.1,.26,0xe8e8e0,0,.4,-.3);
    var p=mkEng(X,r); p.rotation.x=-PI/2; p.position.set(0,.46,.78); u.add(p); var z=X.emoji('💤',.3); z.position.set(0,1.0,-.3); u.add(z); sleepers.push({p:p,z:z,ph:i}); });
  X.board(g,1.8,.4,[['휴게·수면실  😴 조용히',.5,'#ffd890','800']],{bg:'#2a2a24'},0,1.9,3.56,PI);
  X.PR.plant(g,-2.3,2.8,0,0x6a8a5a); X.bx(g,1.2,.04,.5,0x9a9a8a,-.8,.8,.3);
  walker(ctx,'walk','이주임',-.4,1.2,{opt:{}}); walker(ctx,'coffee',null,.9,1.0); ctx.title='휴게·수면실'; ctx.extra=LINES.sleep;
  ctx.upd=function(dt,t){ for(var i=0;i<sleepers.length;i++){ var s=sleepers[i]; s.p.position.y=.46+Math.sin(t*1.3+s.ph)*.012; var u=((t*.4+s.ph*.3)%1); s.z.position.y=1.0+u*.35; s.z.material.opacity=1-u; } }; }

/* ── 서버실/데이터센터 ── */
function F_server(ctx){ var X=ctx.X,r=ctx.r,g=ctx.g; ctx.pal={floor:0x6a7078,wall:0xaab4bc,side:0xa0aab2,light:0xbfd8ff,li:.55};
  var led=[]; for(var i=0;i<5;i++){ var u=X.grp(g,-2.0+i*1.0,0,3.35); X.bx(u,.7,1.9,.7,0x20242a,0,.95,0); for(var rr=0;rr<9;rr++){ X.bx(u,.6,.12,.02,0x3a4048,0,.2+rr*.19,-.36); for(var k=0;k<4;k++){ var l=X.es(u,.012,pickR(r,[0x4aff7a,0xffa030,0x4ab8ff,0xff4a4a]),-.22+k*.06,.2+rr*.19,-.37,1); led.push(l); } } }
  X.board(g,2.0,.3,[['SERVER ROOM  ❄ 18℃  · 출입 주의',.6,'#9ad8ff','800']],{bg:'#10202a'},0,2.4,3.56,PI);
  var cot=X.grp(g,1.6,0,1.3,-PI/2); X.bx(cot,.6,.1,1.3,0x6a7a5a,0,.15,0); X.bx(cot,.5,.12,.9,0x8a6a5a,0,.25,.1);
  var p=mkEng(X,r,{opt:{}}); p.rotation.x=-PI/2; p.position.set(0,.34,.75); cot.add(p); var z=X.emoji('💤',.3); z.position.set(1.6,1.0,.9); g.add(z);
  walker(ctx,'coffee','인프라 김',-.6,1.2); walker(ctx,'walk',null,.5,.8); litter(g,X,r,1.4,.01,2.0); ctx.title='서버실 · 인프라'; ctx.extra=['서버가 또 죽었대…','알람 소리가 환청처럼…','로그 보다 잠들었네…'];
  ctx.upd=function(dt,t){ for(var i=0;i<led.length;i+=3) led[i].material.emissiveIntensity=(Math.sin(t*5+i)>-.2)?1.4:.2; z.position.y=1.0+((t*.4)%1)*.35; }; }

/* ── 임원층 ── */
function F_exec(ctx){ var X=ctx.X,r=ctx.r,g=ctx.g; ctx.pal={floor:0x7a6a52,wall:0xd4ccb0,side:0xc8c0a4,base:0x5a4a34,light:0xffe8b8,li:.75,rug:0x6a5a4a};
  X.PR.bookshelf(g,-1.9,3.3,0); X.PR.bookshelf(g,1.9,3.3,0); var d=X.grp(g,0,0,3.1); X.bx(d,1.9,.08,.8,0x5a3a28,0,.78,0); X.bx(d,.1,.78,.7,0x4a2a1a,-.85,.39,0); X.bx(d,.1,.78,.7,0x4a2a1a,.85,.39,0); X.bx(d,.5,.3,.03,0x22262c,.3,1.0,-.1); X.es(d,.04,0xff4a4a,-.5,.84,-.2,.6);
  X.PR.sofa(g,2.15,1.6,PI/2,0x5a4a3a); X.PR.plant(g,-2.2,1.2,0,0x5a8a5a); X.PR.plant(g,-2.2,2.8,0,0x5a8a5a);
  X.board(g,1.5,.5,[['상무 · 전무실  (결재 대기 47)',.5,'#ffe8b0','800']],{bg:'#2a1a10',bd:'#c8a860'},0,2.05,3.56,PI);
  var ex=mkEng(X,r,{top:0x2a2a38,opt:{hs:'short',hair:0xb0b0b0}}); var a={g:ex,label:'전무님',sub:'꾸벅꾸벅',lines:['결재… 결재…','내가 왜 이 자리에…','올해도 보너스는…','회의가… 또…'],sp:.2,x:2.0,z:1.6,face:PI/2+PI,still:true,y:.3,col:'#ffe8b0'}; a.fx=function(a,t){ var P=a.P; P.legs[0].rotation.x=P.legs[1].rotation.x=-1.5; P.up.rotation.x=.3; P.head.rotation.x=.8; P.arms[0].rotation.x=-.9; P.arms[1].rotation.x=-.9; P.eyes.forEach(function(e){e.scale.y=.1;}); }; ctx.A.push(a);
  walker(ctx,'coffee','비서 윤씨',-.5,1.2); walker(ctx,'walk',null,.8,.9); ctx.title='임원층 (조금 쾌적)'; ctx.extra=['보고서 올렸는데 또 반려…']; }

/* ── 29층 옥상 정원 ── */
function F_roof(ctx){ var X=ctx.X,r=ctx.r,g=ctx.g,G3b=ctx.G3b; ctx.pal={floor:0x7a8a78,wall:0x2a3450,side:0x242c46,base:0x4a5a4a,light:0xaabce8,li:.5};
  var pano=X.cv(1024,256,function(c,W,H){ var gr=c.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#0c1840'); gr.addColorStop(.55,'#4a4a8a'); gr.addColorStop(.8,'#e89a6a'); gr.addColorStop(1,'#2a2030'); c.fillStyle=gr; c.fillRect(0,0,W,H);
    var s=777; function rn(){ s=(Math.imul(s,1664525)+1013904223)>>>0; return s/4294967296; } for(var i=0;i<90;i++){ c.fillStyle='rgba(255,255,255,'+(.3+rn()*.6)+')'; c.fillRect(rn()*W,rn()*H*.45,2,2); }
    c.fillStyle='#ffe8b0'; c.beginPath(); c.arc(W*.8,H*.2,16,0,7); c.fill();
    c.fillStyle='#1a1630'; for(var b=0;b<40;b++){ var bw=14+rn()*30, bh=20+rn()*80, bx0=b*26+rn()*8; c.fillRect(bx0,H*.8-bh,bw,bh+H*.2); for(var wy=6;wy<bh-6;wy+=10) for(var wx=3;wx<bw-3;wx+=8) if(rn()<.5){ c.fillStyle=rn()<.7?'#ffd070':'#9ad0ff'; c.fillRect(bx0+wx,H*.8-bh+wy,3,5); c.fillStyle='#1a1630'; } }
    c.fillStyle='rgba(80,160,200,.55)'; c.beginPath(); c.ellipse(W*.35,H*.86,200,16,0,0,7); c.fill(); c.fillStyle='#fff'; c.font='700 15px '+FONT; c.fillText('동탄 호수공원 ▸',W*.28,H*.93); });
  var pm=new T.Mesh(new T.PlaneGeometry(5.4,1.5),lit(G3b,pano,.9)); pm.position.set(0,1.75,3.56); pm.rotation.y=PI; g.add(pm); X.bx(g,5.5,1.6,.05,0x3a3a40,0,1.75,3.6);
  X.board(g,1.6,.34,[['🌌 29F 옥상 정원 · 전망',.5,'#ffe8b0','800']],{bg:'#222a40'},0,2.62,3.55,PI);
  for(var i=0;i<3;i++){ var b=X.grp(g,-1.7+i*1.7,0,2.7,0); X.bx(b,1.2,.08,.4,0x8a6a44,0,.45,0); X.bx(b,.08,.45,.34,0x5a4a34,-.55,.22,0); X.bx(b,.08,.45,.34,0x5a4a34,.55,.22,0); X.bx(b,1.2,.4,.06,0x8a6a44,0,.7,.2); }
  X.PR.plant(g,-2.3,3.0,0,0x4a7a4a); X.PR.plant(g,2.3,3.0,0,0x4a7a4a); X.PR.plant(g,2.3,.6,0,0x4a7a4a);
  [[-1.7,'stare'],[0,'sleep']].forEach(function(s,i){ var p=mkEng(X,r); var a={g:p,label:i?'':'송사원',lines:['여기서 보는 야경이 유일한 낙…','저기 호수공원이다…','내려가기 싫다…'],sp:.2,x:s[0],z:2.42+.0,face:PI,still:true,y:.2,col:'#d8d8b0'}; a.fx=tiredFx(X,s[1]); if(s[1]==='sleep'){ a.zzz=X.emoji('💤',.3); a.init=function(a){ a.root.add(a.zzz); }; } ctx.A.push(a); });
  walker(ctx,'coffee','담배 끊은 김',.9,1.0); ctx.title='옥상 정원 · 도시 전망'; ctx.extra=['퇴근하는 불빛들이 부럽다…']; }

/* ═════════════ 층 방 빌더 ═════════════ */
function kindOf(n){ if(n===1) return 'lobby'; if(n===2) return 'cafe'; if(n===3) return 'store'; if(n===29) return 'roof'; if(n===28) return 'exec';
  if(n===10||n===20) return 'sleep'; if(n%7===0) return 'lab'; if(n%9===0) return 'server'; if(n%5===0) return 'meet'; return 'office'; }
var KT={lobby:'로비 · 보안게이트',cafe:'구내식당',store:'편의점 · 헬스장',roof:'옥상 정원',exec:'임원층',sleep:'휴게·수면실',lab:'클린룸 · 연구랩',design:'설계 랩 · 검증/시뮬레이션',server:'서버실',meet:'회의실',office:'개발 사무실'};
function build(tw,n,G3b,Kit){
  var X=K(); X.init(G3b); var kind=kindOf(n), r=RNG(hashS(tw.k+':'+n)); if(tw.k==='dsr'&&kind==='lab') kind='design';
  var ctx={G3b:G3b,Kit:Kit,tw:tw,n:n,r:r,X:X,A:[],extra:[],title:KT[kind]+' · '+tw.dept};
  // pal 은 종류별 함수가 base 이전에 정해야 하므로 선(先)패스
  var pre={sleep:{floor:0x6a6c60,wall:0xaeb09a,side:0xa4a690,light:0xc8d0a0,li:.45},server:{floor:0x6a7078,wall:0xaab4bc,side:0xa0aab2,light:0xbfd8ff,li:.55},exec:{floor:0x7a6a52,wall:0xd4ccb0,side:0xc8c0a4,base:0x5a4a34,light:0xffe8b8,li:.75},roof:{floor:0x7a8a78,wall:0x2a3450,side:0x242c46,base:0x4a5a4a,light:0xaabce8,li:.5}};
  ctx.pal=pre[kind]; var b=base(ctx); ctx.g=b.g; ctx.pulse=b.pulse; ctx.fl=b.fl; ctx.L1=b.L1;
  var f={design:F_design,lobby:F_lobby,cafe:F_cafeteria,store:F_store,roof:F_roof,exec:F_exec,sleep:F_sleep,lab:F_lab,server:F_server,meet:F_meeting,office:F_office}[kind];
  f(ctx);
  finish(ctx,{x0:-1.5,x1:1.5,z0:.55,z1:1.9,obs:ctx.obs||[]},ctx.upd);
  return ctx.g;
}

/* ═════════════ 등록 ═════════════ */
function regFloor(tw,n,floors,parent){
  var id=floorId(tw,n), fn=function(G3b,Kit){ return build(tw,n,G3b,Kit); }; fn._xw=1; R[id]=fn;
  window.ROOM_META[id]={parent:(n===1&&(tw.k==='dsr'||tw.k==='abc'))?undefined:parent,spawn:[0,.9],floors:floors};
  window.ROOM_PORTALS[id]=window.ROOM_PORTALS[id]||[];
  var kd=kindOf(n); if(tw.k==='dsr'&&kd==='lab') kd='design';
  var intro=n===1?('삼성전자 '+tw.kr+' 1층 로비. 엘리베이터(우측 패널)로 층을 오갈 수 있어요.<br>'):'';
  if(n===1&&tw.k==='abc') intro='A·B·C 타워는 1~6층을 함께 쓰고, 7층부터 29층까지는 타워마다 따로 올라가요. 우측 패널에서 A/B/C를 고르세요.<br>';
  window.STORIES[id]={t:(tw.k==='abc'?'A·B·C 공용 ':tw.name+' ')+n+'층 · '+KT[kd],s:intro+(tw.k==='dsr'?'반도체를 설계하는 곳이에요. ':'')+'형광등은 깜빡이고 공기는 퀘퀘해요. 밤샌 엔지니어들이 힘없이 돌아다니거나 책상에 엎드려 있어요.'};
}
var DSRT=TW[0];
var fD={label:'DSR타워',n:FLOORS,tower:'dsr',id:function(n){ return floorId(DSRT,n); }};
for(var n1=1;n1<=FLOORS;n1++) regFloor(DSRT,n1,fD,floorId(DSRT,1));
var fS={label:'A·B·C 공용',n:FLOORS,tower:null,towers:[{k:'a',label:'A'},{k:'b',label:'B'},{k:'c',label:'C'}],id:function(n,sel){ return n<=6?floorId(SH,n):floorId(twOf(sel||'a'),n); }};
for(var n2=1;n2<=6;n2++) regFloor(SH,n2,fS,'dsr_abc');
TW.forEach(function(tw){ if(!isAbc(tw)) return;
  var fT={label:tw.name.replace(' TOWER','')+'타워',n:FLOORS,tower:tw.k,id:function(n){ return floorId(tw,n); }};
  for(var n3=7;n3<=FLOORS;n3++) regFloor(tw,n3,fT,'dsr_abc');
  R['dsr_'+tw.k]=R['dsr_abc'];   // 옛 방 id 호환
});
})();
