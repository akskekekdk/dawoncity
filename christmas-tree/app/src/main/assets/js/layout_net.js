/* layout_net.js — 🛣️ 동쪽 신시가지(Annex) 도로망 설계: 곡선 대로 + 방사·원호 중로 + 단지 순환로 + 막다른 골목(소수) + 하천 + 공원·구릉.
 *  네이버지도(동탄)처럼 굵은 곡선 대로가 완만하게 굽고, 그 사이를 중간 도로(부채꼴 방사·원호·타원 순환로·곡선 격자)가 잇는다.
 *  · layout.js 바로 뒤에 불러온다(순수 계산만; 지면·메시는 layout_world.js, 도로 그리기는 citynet.js).
 *  · 설계는 결정적(난수 없음, 해시만)이며 모든 중로·골목은 대로/하안도로에 끝점이 닿도록 영역 클리핑으로 만든다 → 끊어진 길이 없다.
 *  · 6개 물띠(BANDS)는 N–S 대로 3줄이 다리로 건넌다(L.net.bridges). 하천(L.net.river)은 S0(z 8~457)를 N–S 로 굽이쳐 흐르고 E–W 도로가 다리로 건넌다.
 *  · 건물 필지는 도로변(양쪽)에서 30m 간격 후보점으로 만들고, annexSpot 이 크기에 맞춰 도로에서 일정 거리(setback)로 세운다.
 *  Node 에서도 그대로 불러 시험할 수 있다(module.exports). */
(function(root){
'use strict';
var PI=Math.PI;
function H(n){ var x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); }
function sm(a,b,x){ var t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); }
var BANDS=[[457,472],[602,623],[739,763],[797,839],[897,921],[957,975]];
var KH={L2:0.14+2.9, L4:0.14+2*2.9, L6:0.8+3*2.9}, SWK=1.5;        // citynet 의 half(kind) + 인도
function bandDist(z){ var d=1e9; for(var i=0;i<BANDS.length;i++){ var b=BANDS[i]; d=Math.min(d,z<b[0]?b[0]-z:(z>b[1]?z-b[1]:0)); } return d; }
function damp(z){ return sm(26,72,bandDist(z)); }
function S(a,b,t){ return a+(b-a)*t; }

/* ───────── 대로 함수 ───────── */
var XW=262;                                                  // E–W 도로의 서쪽 시작(기존 마을 도로에 이어 붙는다)
function T1(z){ var d=damp(z); return 468+d*(40*Math.sin(2*PI*z/380+0.7)+9*Math.sin(2*PI*z/139+2.2)); }
function T2(z){ var d=damp(z); return 812+d*(44*Math.sin(2*PI*z/430+2.0)+8*Math.sin(2*PI*z/151+0.4)); }
function T3(z){ var d=damp(z); return 1092+d*(26*Math.sin(2*PI*z/330+4.1)); }
var XE=1386;
function T4(z){ var d=damp(z); return 1296+d*(22*Math.sin(2*PI*z/310+1.3)); }
function W0(z){ return 300+9*Math.sin(z/52+0.9); }
function Es(x){ return 17+5*Math.sin(x/31+0.3); }
function E1(x){ return 122+26*Math.sin(2*PI*x/540+0.4)+6*Math.sin(x/37); }
function E2(x){ return 256+30*Math.sin(2*PI*x/610+2.3)+5*Math.sin(x/41+1); }
function E3(x){ return 372+22*Math.sin(2*PI*x/470+4.0)+5*Math.sin(x/33); }
function En(x){ return 442+5*Math.sin(x/33+0.8); }

/* ───────── 하천(S0): 신갈천풍 굽이 ───────── */
var RZ0=42, RZ1=459;
function RX(z){ return 648+34*Math.sin(2*PI*z/340+0.5)+13*Math.sin(2*PI*z/127+1.2); }
function RW(z){ return 5.8+1.3*Math.sin(z/41+0.8)+0.7*Math.sin(z/17); }

function polyFromFn(fn,t0,t1,step){ var pts=[], n=Math.max(2,Math.ceil(Math.abs(t1-t0)/step)), p, prev=null; for(var i=0;i<=n;i++){ p=fn(t0+(t1-t0)*i/n); pts.push(p); } return pts; }
function plen(P){ var L=0; for(var i=1;i<P.length;i++) L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); return L; }
function resample(P,step){ var out=[P[0]], acc=0, i, a, b, d, f; for(i=1;i<P.length;i++){ a=P[i-1]; b=P[i]; d=Math.hypot(b[0]-a[0],b[1]-a[1]); while(acc+d>=step){ f=(step-acc)/d; a=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]; out.push(a); d=Math.hypot(b[0]-a[0],b[1]-a[1]); acc=0; } acc+=d; } var l=P[P.length-1], q=out[out.length-1]; if(Math.hypot(l[0]-q[0],l[1]-q[1])>0.5) out.push(l); return out; }
function offsetPoly(P,off){ var out=[], n=P.length; for(var i=0;i<n;i++){ var a=P[Math.max(0,i-1)], b=P[Math.min(n-1,i+1)], dx=b[0]-a[0], dz=b[1]-a[1], l=Math.hypot(dx,dz)||1; out.push([P[i][0]-dz/l*off,P[i][1]+dx/l*off]); } return out; }

/* 곡선 fn(t)→[x,z] 를 영역 inside(x,z) 안의 조각으로 자른다. 끝점은 이분법으로 경계(대로 중심선)에 맞춘다. 반환: [[t_a,t_b],...] */
function clipCurve(fn,t0,t1,inside,n,closed){
  n=n||160; var ts=[], st=[], i, p;
  for(i=0;i<=n;i++){ var t=t0+(t1-t0)*i/n; ts.push(t); p=fn(t); st.push(!!inside(p[0],p[1])); }
  function bis(ta,tb,sa){ for(var k=0;k<26;k++){ var tm=(ta+tb)/2, pm=fn(tm), s=!!inside(pm[0],pm[1]); if(s===sa) ta=tm; else tb=tm; } return sa?ta:tb; }   // 반환: 안쪽 상태 쪽 경계 t
  var out=[], cur=null;
  for(i=0;i<=n;i++){
    if(st[i]){ if(!cur){ cur=[i===0?ts[0]:bis(ts[i-1],ts[i],false),null]; } }
    if(cur&&(!st[i]||i===n)){ cur[1]=st[i]?ts[i]:bis(ts[i-1],ts[i],true); out.push(cur); cur=null; } }
  if(closed&&out.length>1&&out[0][0]===ts[0]&&out[out.length-1][1]===ts[n]){ var a=out.pop(), b=out.shift(); out.unshift([a[0],b[1]+(t1-t0)]); }
  return out; }

function build(){
  var roads=[], id=0, cells=[], parks=[], bridges=[], notes={};
  function add(kind,pts,o){ o=o||{}; if(pts.length<2||plen(pts)<22) return null; var r={id:'n'+(id++),kind:kind,pts:resample(pts,5),art:(kind!=='L2')}; for(var k in o) r[k]=o[k]; roads.push(r); return r; }
  function addFn(kind,fn,t0,t1,o,step){ return add(kind,polyFromFn(fn,t0,t1,step||5),o); }
  function emitClipped(kind,fn,t0,t1,inside,o,minLen,n,closed){ var pcs=clipCurve(fn,t0,t1,inside,n,closed); pcs.forEach(function(pc){ var P=polyFromFn(fn,pc[0],pc[1],5); if(plen(P)>=(minLen||30)) add(kind,P,o); }); }

  /* ── 하천 ── */
  var rp=[]; for(var rz=RZ0;rz<=RZ1;rz+=3) rp.push([RX(rz),rz]);
  var river={P:rp,hw:rp.map(function(p){ return RW(p[1]); }),z0:RZ0,z1:RZ1};

  /* ── S0 대로 ── */
  addFn('L4',function(z){ return [T1(z),z]; },8,1043,{tag:'T1'});
  addFn('L6',function(z){ return [T2(z),z]; },8,1043,{tag:'T2',nofront:true});
  addFn('L4',function(z){ return [T3(z),z]; },8,1043,{tag:'T3'});
  addFn('L4',function(z){ return [T4(z),z]; },8,1043,{tag:'T4'});
  // E–W: 서쪽 XW 부터 T3 까지(T3 에서 자른다)
  function ewRoad(kind,g,tag,o){ emitClipped(kind,function(x){ return [x,g(x)]; },XW,1330,function(x,z){ return x<T4(z); },Object.assign({tag:tag},o||{}),60,300); }
  ewRoad('L2',Es,'Es'); ewRoad('L4',E1,'E1'); ewRoad('L4',E2,'E2'); ewRoad('L4',E3,'E3'); ewRoad('L2',En,'En');
  // N–S 하안도로(좌안·우안) · 서측 연결로 W0
  var bankW=resample(offsetPoly(rp,-(18+6.5)),5), bankE=resample(offsetPoly(rp,18+6.5),5);
  function clipNS(P,tag,lo,hi){ // 하안도로를 Es(아래)·En(위) 사이로 자름: 끝이 두 도로에 닿는다
    var fn=function(t){ var i=Math.max(0,Math.min(P.length-1.0001,t)), a=Math.floor(i), f=i-a; return [S(P[a][0],P[a+1][0],f),S(P[a][1],P[a+1][1],f)]; };
    emitClipped('L2',fn,0,P.length-1.0001,function(x,z){ return z>Es(x)&&z<En(x); },{tag:tag},60,P.length*4); }
  clipNS(bankW,'WB'); clipNS(bankE,'EB');
  emitClipped('L2',function(z){ return [W0(z),z]; },8,457,function(x,z){ return z>Es(x)&&z<En(x); },{tag:'W0'},60,200);

  /* ── S0 셀 채우기 ── */
  var cols=[ {n:'W0',f:W0}, {n:'T1',f:T1}, {n:'WB',f:function(z){ return RX(z)-24.5; }}, {n:'EB',f:function(z){ return RX(z)+24.5; }}, {n:'T2',f:T2}, {n:'T3',f:T3}, {n:'T4',f:T4} ];
  var rows=[ {n:'Es',g:Es}, {n:'E1',g:E1}, {n:'E2',g:E2}, {n:'E3',g:E3}, {n:'En',g:En} ];
  // 셀 유형표(열 0:W0–T1, 1:T1–WB, 3:EB–T2, 4:T2–T3 / 행 0..3)
  var TYPE={ '0,0':'fan', '0,1':'grid', '0,2':'loop', '0,3':'grid',
             '1,0':'grid', '1,1':'cul', '1,2':'grid', '1,3':'cul',
             '3,0':'cul', '3,1':'grid', '3,2':'cul', '3,3':'grid',
             '4,0':'fan', '4,1':'park', '4,2':'loop', '4,3':'grid',
             '5,0':'fan', '5,1':'park', '5,2':'park', '5,3':'grid' };
  function cellDef(ci,ri){ var cl=cols[ci], cr=cols[ci+1], rb=rows[ri], rt=rows[ri+1];
    var c={ci:ci,ri:ri,fl:cl.f,fr:cr.f,gb:rb.g,gt:rt.g,type:TYPE[ci+','+ri]||'none'};
    c.inside=function(x,z){ return x>c.fl(z)&&x<c.fr(z)&&z>c.gb(x)&&z<c.gt(x); };
    c.insideM=function(m){ return function(x,z){ return x>c.fl(z)+m&&x<c.fr(z)-m&&z>c.gb(x)+m&&z<c.gt(x)-m; }; };
    var zm=(c.gb(500)+c.gt(500))/2; c.zm=(rb.g((cl.f(250)+cr.f(250))/2)+rt.g((cl.f(250)+cr.f(250))/2))/2; c.xm=(cl.f(c.zm)+cr.f(c.zm))/2; c.w=cr.f(c.zm)-cl.f(c.zm); c.h=rt.g(c.xm)-rb.g(c.xm); return c; }
  var seed=7;
  [0,1,3,4,5].forEach(function(ci){ for(var ri=0;ri<4;ri++){ var c=cellDef(ci,ri); cells.push(c); var tp=c.type, s=seed++; fillCell(c,tp,s); } });
  function fillCell(c,tp,s){
    var ins=c.inside, w=c.w, h=c.h;
    if(tp==='grid'||tp==='grid1'){
      var nU=tp==='grid1'?(H(s)>0.5?1:0):Math.max(1,Math.round(w/58)-1), nV=tp==='grid1'?(nU?0:1):Math.max(1,Math.round(h/52)-1);
      for(var i=1;i<=nU;i++){ var u=i/(nU+1)+(H(s*7+i)-0.5)*0.14; emitClipped('L2',function(z){ return [S(c.fl(z),c.fr(z),u),z]; },c.zm-170,c.zm+170,ins,{tag:'g'},40,200); }
      for(var j=1;j<=nV;j++){ var v=j/(nV+1)+(H(s*11+j)-0.5)*0.12; emitClipped('L2',function(x){ var zz=S(c.gb(x),c.gt(x),v); return [x,zz]; },c.xm-w,c.xm+w,ins,{tag:'g'},40,200); } }
    else if(tp==='fan'){
      // 부채꼴: 허브는 서쪽(작은 x) 대로 위. 원호 3겹 + 방사로 5줄
      var hz=c.zm+(H(s)-0.5)*20, hx=c.fl(hz), dirx=1, ang0=0;
      var HUB=[hx,hz];
      for(var k=0;k<5;k++){ var th=(-62+31*k+(H(s*3+k)-0.5)*8)*PI/180; (function(th){ var fn=function(t){ return [HUB[0]+Math.cos(th)*t,HUB[1]+Math.sin(th)*t]; }; var pcs=clipCurve(fn,3,320,ins,160); pcs.forEach(function(pc){ var P=polyFromFn(fn,pc[0],pc[1],5); P.unshift(HUB.slice()); if(plen(P)>=40) add('L2',P,{tag:'fs'}); }); })(th); }
      [38,70,102].forEach(function(r,ri){ var fn=function(a){ return [HUB[0]+Math.cos(a)*r,HUB[1]+Math.sin(a)*r]; }; emitClipped('L2',fn,-PI*0.5,PI*0.5,ins,{tag:'fr'},34,90); }); }
    else if(tp==='loop'){
      var cx=c.xm+(H(s)-0.5)*10, cz=c.zm+(H(s+3)-0.5)*8, rx=Math.min(w*0.28,62), rz=Math.min(h*0.30,38);
      var ef=function(a){ return [cx+Math.cos(a)*rx,cz+Math.sin(a)*rz*(1+0.12*Math.cos(2*a))]; };
      var P=polyFromFn(ef,0,2*PI,5); P.push(P[0].slice()); add('L2',P,{tag:'lp'});
      // 연결로: 타원 좌·우·상·하 끝에서 4 방향 대로로
      [[PI,'W'],[0,'E'],[PI/2,'N'],[-PI/2,'S']].forEach(function(q){ var a=q[0], p0=ef(a), dx=Math.cos(a), dz=Math.sin(a); if(q[1]==='N'||q[1]==='S'){ if(H(s*5+a)<0.35) return; } var fn=function(t){ return [p0[0]+dx*t,p0[1]+dz*t]; }; var pcs=clipCurve(fn,0.5,260,function(x,z){ return ins(x,z); },200); pcs.forEach(function(pc){ var Q=polyFromFn(fn,pc[0],pc[1],5); Q.unshift(p0.slice()); if(plen(Q)>=22) add('L2',Q,{tag:'lc'}); }); }); }
    else if(tp==='cul'){
      // 막다른 골목(의도한 소수): 대로에서 들어와 둥근 회전부에서 끝난다. 그 밖에 곡선 중로 1줄
      fillCell(c,'grid',s+50); 
      var sd=(s%2)?1:-1, L0=Math.min(c.h*0.28,36), xa=S(c.fl(c.zm),c.fr(c.zm),0.22+H(s*9)*0.1), za=(sd>0?c.gb(xa):c.gt(xa)), P0=[];
      for(var q=0;q<=L0;q+=5) P0.push([xa+3*Math.sin(q/14),za+sd*q]);
      var e=P0[P0.length-1], bulb=polyFromFn(function(a){ return [e[0]+Math.cos(a)*7,e[1]+sd*(7+Math.sin(a)*7)]; },-PI/2,PI*1.5,3);
      add('L2',P0.concat(bulb.slice(1)),{tag:'cul',cul:true}); }
    else if(tp==='park'){ parks.push({ins:c.insideM(34),insB:c.insideM(46),kind:'hill',c:c}); }
  }
  /* ── IC 램프(T2 고속화도로 진출입): T2 에서 E2 까지 삼차 베지어 ── */
  function ramp(zr,side,tag){ var A=[T2(zr),zr], dz=(zr<E2(T2(zr))?1:-1), tA=[ (T2(zr+dz*4)-T2(zr))/4, dz ], tl=Math.hypot(tA[0],tA[1]); tA=[tA[0]/tl,tA[1]/tl];
    var bx=A[0]+side*105, B=[bx,E2(bx)], tB=[side,0];
    var P1=[A[0]+tA[0]*48,A[1]+tA[1]*48], P2=[B[0]-tB[0]*56,B[1]-tB[1]*56];
    var pts=polyFromFn(function(t){ var m=1-t; return [m*m*m*A[0]+3*m*m*t*P1[0]+3*m*t*t*P2[0]+t*t*t*B[0], m*m*m*A[1]+3*m*m*t*P1[1]+3*m*t*t*P2[1]+t*t*t*B[1]]; },0,1,5); pts[0]=A.slice(); pts[pts.length-1]=B.slice(); add('L2',pts,{tag:tag,ramp:true,nofront:true}); }
  ramp(196,-1,'icA'); ramp(318,1,'icB');
  ramp(196,1,'icC'); ramp(318,-1,'icD');

  /* ── 좁은 땅(S1~S6): E–W 도로 + 곡선 사다리 ── */
  var STR=[[472,602],[623,739],[763,797],[839,897],[921,957],[975,1043]];
  STR.forEach(function(st,si){ var z0=st[0], z1=st[1], h=z1-z0, k=7+si*3;
    var lanes=[];
    if(h<76){ lanes.push((z0+z1)/2+(H(k)-0.5)*Math.max(0,h-44)*0.25); }
    else if(h>=108){ lanes.push(z0+14,(z0+z1)/2,z1-14); } else { lanes.push(z0+14, z1-14); }
    var ampOf=function(li){ if(h<76) return Math.max(1.5,Math.min(13,h/2-11)); return (li===0||li===lanes.length-1)?3.6:13; };   // 좁은 땅도 도로가 눈에 띄게 굽이치도록(물가·인도 여유만 남기고 진폭 확대; 바깥 줄은 물가라 작게)
    lanes.forEach(function(zc,li){ var ph=H(k*3+li)*6.28, ph2=H(k*5+li+2)*6.28; var g=function(x){ return zc+ampOf(li)*(Math.sin(x/(27+3*li)+ph)+0.42*Math.sin(x/(12.5+li)+ph2))/1.2; };
      emitClipped(h<76?'L2':'L2',function(x){ return [x,g(x)]; },XW,1330,function(x,z){ return x<T4(z); },{tag:'S'+(si+1)+'e'+li},60,300); });
    if(lanes.length>=2){ // 사다리 가로대: 이웃한 두 E–W 도로 사이를 잇는 S 곡선(끝점은 도로 중심선 위)
      var gzf=function(x,li){ var ph=H(k*3+li)*6.28, ph2=H(k*5+li+2)*6.28; return lanes[li]+ampOf(li)*(Math.sin(x/(27+3*li)+ph)+0.42*Math.sin(x/(12.5+li)+ph2))/1.2; };
      for(var pi=0;pi<lanes.length-1;pi++) [330,420,545,640,745,880,960,1030].forEach(function(xc0,ri){ var xc=xc0+(pi%2)*34+(H(k*5+ri+pi*9)-0.5)*30, dx=(H(k*5+ri)-0.5)*70, dzz=lanes[pi+1]-lanes[pi], n=Math.max(6,Math.round(dzz/5)), Q=[];
        if(ri%2&&lanes.length===2) return;
        for(var i=0;i<=n;i++){ var t=i/n, xx=xc+dx*(2*sm(0,1,t)-1); Q.push([xx,S(gzf(xc-dx,pi),gzf(xc+dx,pi+1),t)]); }
        Q[0]=[Q[0][0],gzf(Q[0][0],pi)]; Q[n]=[Q[n][0],gzf(Q[n][0],pi+1)]; add('L2',Q,{tag:'rg'}); }); } });

  // 기존 마을(서쪽) 육지끼리도 이어지도록: 옛 인도교(x=±150) 자리에 남북 4차선 두 줄(z 438~1046)을 놓는다
  [-150,150].forEach(function(xm,mi){ addFn('L4',function(z){ return [xm+3*Math.sin(z/70+mi*2)*damp(z),z]; },438,1046,{tag:'M'+(mi+1)}); });
  /* ── 다리: 세 대로가 6개 물띠를 건넌다 ── */
  [T1,T2,T3,T4].forEach(function(f,ti){ BANDS.forEach(function(b){ var zc=(b[0]+b[1])/2, x=f(zc), hw=(ti===1?KH.L6:KH.L4)+SWK+3; bridges.push({x:x,z:zc,hw:hw,hd:(b[1]-b[0])/2+7,road:['T1','T2','T3','T4'][ti],band:b}); }); });

  [-150,150].forEach(function(xm){ BANDS.forEach(function(b){ bridges.push({x:xm,z:(b[0]+b[1])/2,hw:KH.L4+SWK+3,hd:(b[1]-b[0])/2+14,road:'M',band:b}); }); });
  return {roads:roads,river:river,bridges:bridges,parks:parks,cells:cells,bands:BANDS,XE:XE,fns:{T4:T4,T1:T1,T2:T2,T3:T3,W0:W0,Es:Es,E1:E1,E2:E2,E3:E3,En:En,RX:RX,RW:RW},KH:KH,SWK:SWK};
}


/* ───────── 도로 거리·땅 판정·필지 후보 ───────── */
function indexNet(NET){
  var CS=20, RH={}, i, j, k;
  NET.roads.forEach(function(r,ri){ var w=NET.KH[r.kind]+NET.SWK; for(i=0;i<r.pts.length;i++){ var p=r.pts[i], key=Math.floor(p[0]/CS)+','+Math.floor(p[1]/CS); (RH[key]||(RH[key]=[])).push([p[0],p[1],w,ri]); } });
  NET.roadClear=function(x,z,lim){ var cx=Math.floor(x/CS), cz=Math.floor(z/CS), best=1e9, rr=Math.ceil((lim+12)/CS); for(i=-rr;i<=rr;i++) for(j=-rr;j<=rr;j++){ var l=RH[(cx+i)+','+(cz+j)]; if(!l) continue; for(k=0;k<l.length;k++){ var q=l[k], d=Math.hypot(x-q[0],z-q[1])-q[2]-1.5; if(d<best) best=d; } } return best; };   // 가장 가까운 도로 가장자리(인도 포함)까지 여유(−2.6: 5 m 간격 표본 오차)
  var RV=NET.river, RHh={}; RV.P.forEach(function(p,ii){ var key=Math.floor(p[0]/CS)+','+Math.floor(p[1]/CS); (RHh[key]||(RHh[key]=[])).push(ii); });
  NET.riverClear=function(x,z){ var cx=Math.floor(x/CS), cz=Math.floor(z/CS), best=1e9; for(i=-2;i<=2;i++) for(j=-2;j<=2;j++){ var l=RHh[(cx+i)+','+(cz+j)]; if(!l) continue; for(k=0;k<l.length;k++){ var p=RV.P[l[k]], d=Math.hypot(x-p[0],z-p[1])-RV.hw[l[k]]; if(d<best) best=d; } } if(z>RV.z1+8||z<RV.z0-14) return 1e9; return best; };
  var LAND=[[8,457],[472,602],[623,739],[763,797],[839,897],[921,957],[975,1043]];
  NET.land=function(x,z,m){ if(x<306+m||x>XE-m) return false; for(i=0;i<LAND.length;i++) if(z>LAND[i][0]+m&&z<LAND[i][1]-m) return true; return false; };
  NET.inPark=function(x,z){ for(i=0;i<NET.parks.length;i++) if(NET.parks[i].ins(x,z)) return true; return false; };
  /* 필지 후보: 모든 도로(고속화도로·램프 제외)의 양쪽에서 30m 간격. depth 0 = 도로변, 1 = 한 줄 뒤. 문은 -z(정면)이므로 도로가 남쪽에 있는 쪽(nz>0)을 먼저 쓴다 */
  var C=[], SP=30, PACT=0.86, rank=NET.roads.map(function(_,ri){ return H(ri*17.7+3); });
  NET.roads.forEach(function(r,ri){ if(r.nofront) return; var P=r.pts, L=plen(P), w=NET.KH[r.kind]+NET.SWK;
    for(var sd=-1;sd<=1;sd+=2){ var acc=0, a=0, s=H(ri*13+5)*SP+(sd>0?0:SP/2);
      for(;s<L-6;s+=SP+H(ri*7.3+s*0.173+sd)*1.2){ while(a<P.length-2&&acc+Math.hypot(P[a+1][0]-P[a][0],P[a+1][1]-P[a][1])<s){ acc+=Math.hypot(P[a+1][0]-P[a][0],P[a+1][1]-P[a][1]); a++; }
        var A=P[a], B=P[a+1], seg=Math.hypot(B[0]-A[0],B[1]-A[1])||1, f=(s-acc)/seg, x=A[0]+(B[0]-A[0])*f, z=A[1]+(B[1]-A[1])*f, tx=(B[0]-A[0])/seg, tz=(B[1]-A[1])/seg, nx=-tz*sd, nz=tx*sd, act=H(C.length*3.7+ri)<PACT;
        for(var dp=0;dp<3;dp++) C.push({x:x,z:z,nx:nx,nz:nz,w:w,jit:H(C.length*1.93+ri)*0.7,dp:dp,face:(nz>0.3?0:(nz>-0.3?1:2)),s:s,pass:dp*2+(act?0:1),rank:rank[ri],used:false,dead:false,road:ri}); } } });
  C.sort(function(a,b){ return (a.dp-b.dp)||(Math.min(a.face,1)-Math.min(b.face,1))||(a.pass-b.pass)||(a.rank-b.rank)||(a.face-b.face)||(a.s-b.s); });   // 도로별로 차례로(1차원 빈틈없이) 채우되 문이 도로를 향하는 쪽 먼저
  NET.roadSouth=function(x,z){ var cx=Math.floor(x/CS), cz=Math.floor(z/CS), best=false; for(i=-2;i<=2&&!best;i++) for(j=-2;j<=1&&!best;j++){ var l=RH[(cx+i)+','+(cz+j)]; if(!l) continue; for(k=0;k<l.length;k++){ var q=l[k], vx=q[0]-x, vz=q[1]-(z-2), d=Math.hypot(vx,vz); if(d<26&&vz/d<-0.5){ best=true; break; } } } return best; };
  NET.cands=C;
  /* 하천–도로 교차(다리 자리): 도로 접선 기준 직사각형 틈에서는 하천이 물이 아니다 */
  var X=[]; function segI(a,b,c,d){ var r=[b[0]-a[0],b[1]-a[1]], t=[d[0]-c[0],d[1]-c[1]], den=r[0]*t[1]-r[1]*t[0]; if(Math.abs(den)<1e-9) return null; var u=((c[0]-a[0])*t[1]-(c[1]-a[1])*t[0])/den, v=((c[0]-a[0])*r[1]-(c[1]-a[1])*r[0])/den; return (u>=0&&u<=1&&v>=0&&v<=1)?[a[0]+r[0]*u,a[1]+r[1]*u,v]:null; }
  NET.roads.forEach(function(r){ var P=r.pts; for(i=0;i<P.length-1;i++){ if(P[i][1]<RV.z0-30||P[i][1]>RV.z1+30) continue; for(j=0;j<RV.P.length-1;j++){ var q=segI(P[i],P[i+1],RV.P[j],RV.P[j+1]); if(!q) continue; var tl=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1])||1, tx=(P[i+1][0]-P[i][0])/tl, tz=(P[i+1][1]-P[i][1])/tl, rl=Math.hypot(RV.P[j+1][0]-RV.P[j][0],RV.P[j+1][1]-RV.P[j][1])||1, rx=(RV.P[j+1][0]-RV.P[j][0])/rl, rz=(RV.P[j+1][1]-RV.P[j][1])/rl, sn=Math.max(0.5,Math.abs(tx*rz-tz*rx)), half=NET.KH[r.kind]+NET.SWK, dup=false; for(k=0;k<X.length;k++) if(Math.hypot(X[k].x-q[0],X[k].z-q[1])<8) dup=true; if(!dup) X.push({x:q[0],z:q[1],tx:tx,tz:tz,half:half,la:(RV.hw[j]+9)/sn,kind:r.kind}); } } });
  NET.crossings=X;
  NET.inGap=function(x,z,pad){ for(var g=0;g<X.length;g++){ var c=X[g], dx=x-c.x, dz=z-c.z, al=dx*c.tx+dz*c.tz, lat=-dx*c.tz+dz*c.tx; if(Math.abs(al)<c.la+(pad||0)&&Math.abs(lat)<c.half+2+(pad||0)) return true; } return false; };
  NET.riverWater=function(x,z){ if(z>RV.z1+14||z<RV.z0-16) return false; var cx=Math.floor(x/CS), cz=Math.floor(z/CS), hit=false, ii; if(Math.hypot(x-RV.P[0][0],z-(RV.P[0][1]-4))<12) hit=true;
    for(i=-1;i<=1&&!hit;i++) for(j=-1;j<=1&&!hit;j++){ var l=RHh[(cx+i)+','+(cz+j)]; if(!l) continue; for(k=0;k<l.length;k++){ ii=l[k]; if(Math.hypot(x-RV.P[ii][0],z-RV.P[ii][1])<RV.hw[ii]){ hit=true; break; } } }
    return hit&&!NET.inGap(x,z,0); };
  /* 구릉: 공원 칸마다 완만한 언덕(최대 2.4m) */
  NET.hillH=function(x,z){ var h=0; for(var q=0;q<NET.parks.length;q++){ var c=NET.parks[q].c; if(!c) continue; var rx=c.w*0.40, rz=c.h*0.36, u=(x-c.xm)/rx, v=(z-c.zm)/rz, r=u*u+v*v; if(r<1){ var t=1-r; h+=2.4*t*t; } } return h; };
  NET.place=function(c,hw,hd,jit){ var ext=Math.abs(c.nx)*hw+Math.abs(c.nz)*hd, off=c.w+3.2+ext+(jit||0)+(c.dp*30); return [c.x+c.nx*off,c.z+c.nz*off]; };
  NET.siteOK=function(x,z,hw,hd,f){   // 땅·물·하천·공원·도로 여유(건물 발자국 + 문 앞 4m). f=문이 향하는 방향(기본 -z)
    f=f||[0,-1]; var xs=[x-hw,x,x+hw], zs=[z-hd,z,z+hd], a, b, ext=(f[0]?hw:hd);
    for(a=0;a<3;a++) for(b=0;b<3;b++){ var px=xs[a], pz=zs[b]; if(!NET.land(px,pz,3)) return false; if(NET.riverClear(px,pz)<7) return false; if(NET.inPark(px,pz)) return false; if(NET.roadClear(px,pz,6)<1.0) return false; }
    for(a=1.5;a<=4.5;a+=1.5){ var qx=x+f[0]*(ext+a), qz=z+f[1]*(ext+a); if(!NET.land(qx,qz,2)||NET.riverClear(qx,qz)<4||NET.inPark(qx,qz)) return false; }
    return true; };
  NET.quant=function(nx,nz){ return Math.abs(nx)>Math.abs(nz)?[-(nx>0?1:-1),0]:[0,-(nz>0?1:-1)]; };
  NET.nearDir=function(x,z){ var cx=Math.floor(x/CS), cz=Math.floor(z/CS), best=null, bd=1e9; for(i=-3;i<=3;i++) for(j=-3;j<=3;j++){ var l=RH[(cx+i)+','+(cz+j)]; if(!l) continue; for(k=0;k<l.length;k++){ var q=l[k], d=Math.hypot(q[0]-x,q[1]-z); if(d<bd){ bd=d; best=q; } } } if(!best) return null; return [(best[0]-x)/(bd||1),(best[1]-z)/(bd||1),bd]; };
}

var NET=build(); indexNet(NET);

/* ───────── LAYOUT 에 연결: 필지(annexSpot)·도로 목록(roadLines) 교체 ───────── */
function install(L,NET){
  var A=L.annex; L.net=NET; A.lots=[]; A.roadX=[]; A.roadZ=[]; A.xMax=NET.XE-1; A.bands=NET.bands; A.x0=312;
  var inf=null;
  function infill(){ if(inf) return inf; inf=[]; var st=6, x, z; for(z=10;z<1044;z+=st) for(x=308;x<NET.XE-2;x+=st){ if(!NET.siteOK(x,z,1.0,1.0)) continue; inf.push({x:x,z:z,d:NET.roadClear(x,z,70),fs:NET.roadSouth(x,z),dead:false,used:false}); } inf.sort(function(a,b){ return (a.fs?0:1)-(b.fs?0:1)||(a.d<12?0:1)-(b.d<12?0:1)||(a.z-b.z)||(a.x-b.x); }); return inf; }
  L.siteInfo={};
  L.canRot=function(id){ return /^(fm|fa|lux)_/.test(id||''); };
  function wsz(hw,hd,f){ return f[0]?[hd,hw]:[hw,hd]; }
  function rec(id,p,hw,hd,f,rot,face,dp,tag){ L.lotsUsed++; var w=wsz(hw,hd,f); L.pend.push({id:id||('pend_'+L.pend.length),x:p[0],z:p[1],hw:w[0],hd:w[1],tag:tag}); if(id) L.siteInfo[id]={face:face,dp:dp,f:f,rot:rot,sw:!!f[0],yaw:Math.atan2(-f[0],-f[1])}; return [p[0],p[1]]; }
  /* 구역 선호(분산): L.PREF[id]=[x0,x1,z0,z1] 이면 그 상자 안의 후보를 먼저 찾고, 없으면 제한 없이 찾는다.
   * 모듈(건물 단위가 아니라 거리/그룹 단위)마다 다른 구역에 서도록 하는 표 — 좌표는 필지 후보 탐색에서 정해지므로 문 방향·진입로 계획은 그대로 따라간다. */
  L.PREF=L.PREF||{};
  var annexSpot0=function(hw,hd,tag,id,box){   // box 가 있으면 문이 도로를 향하는(1차) 후보만, infill 은 건너뜀
    var C=NET.cands, rot=L.canRot(id), i, c, p, f, w, pass, tiny=[0.7,0.7];
    for(pass=0;pass<(box?1:2);pass++) for(i=0;i<C.length;i++){ c=C[i]; if(c.used||c.dead) continue; if(pass===0){ if(rot){ if((c.face===0&&c.dp===0)||Math.min(Math.abs(c.nx),Math.abs(c.nz))>0.5) continue; } else if(c.nz<0.7) continue; }
      f=rot?NET.quant(c.nx,c.nz):[0,-1]; w=wsz(hw,hd,f); p=NET.place(c,w[0],w[1],c.jit); if(box&&(p[0]<box[0]||p[0]>=box[1]||p[1]<box[2]||p[1]>=box[3])) continue; if(rot&&c.dp>0){ var nd0=NET.nearDir(p[0],p[1]); if(nd0){ f=NET.quant(-nd0[0],-nd0[1]); w=wsz(hw,hd,f); } }
      if(!NET.siteOK(p[0],p[1],w[0],w[1],f)){ if(!NET.siteOK(p[0],p[1],1,1,f)) c.dead=true; continue; }
      if(L.near(p[0],p[1],w[0],w[1],id)){ if(L.near(p[0],p[1],0.7,0.7,id)) c.dead=true; continue; }
      c.used=true; return rec(id,p,hw,hd,f,rot,c.face,c.dp,tag); }
    if(box) return null;
    var F=infill(); for(i=0;i<F.length;i++){ c=F[i]; if(c.used||c.dead) continue; if(box&&(c.x<box[0]||c.x>=box[1]||c.z<box[2]||c.z>=box[3])) continue; f=[0,-1]; if(rot){ var nd=NET.nearDir(c.x,c.z); if(nd) f=NET.quant(-nd[0],-nd[1]); } w=wsz(hw,hd,f);
      if(!NET.siteOK(c.x,c.z,w[0],w[1],f)) continue; if(L.near(c.x,c.z,w[0],w[1],id)){ if(L.near(c.x,c.z,0.7,0.7,id)) c.dead=true; continue; }
      c.used=true; L.infillUsed=(L.infillUsed||0)+1; return rec(id,[c.x,c.z],hw,hd,f,rot,3,9,tag); }
    return null; };
  L.annexSpotIn=function(hw,hd,tag,id,box){ return annexSpot0(hw,hd,tag,id,box); };   // 상자 안에서만 찾는다(없으면 null, 상자 밖으로 새지 않음)
  L.annexSpot=function(hw,hd,tag,id){ var box=id&&L.PREF[id], r=null; if(box){ r=annexSpot0(hw,hd,tag,id,box); if(r) L.prefHit=(L.prefHit||0)+1; else L.prefMiss=(L.prefMiss||[]).concat([id]); } if(!r) r=annexSpot0(hw,hd,tag,id,null); if(!r) L.annexFull=(L.annexFull||0)+1; return r; };
  /* 분산 표: 테마별로 서로 다른 구역(x 4칸 × z 3칸)에 나눠 세운다. 주거는 옛 마을 서쪽에 몰려 있어 15채를 신시가지 12구역에 돌려 놓고,
   * 항구·해변은 물길 앞 줄에 붙여 두고, 캠핑 텐트는 동쪽·북쪽으로 흩는다. 키는 건물 id, 값은 [x0,x1,z0,z1]. */
  (function(){ var XB=[[300,570],[570,840],[840,1110],[1110,1390]], ZB=[[0,350],[350,700],[700,1060]];
    function bx(xi,zi,z0,z1){ return [XB[xi][0],XB[xi][1],z0==null?ZB[zi][0]:z0,z1==null?ZB[zi][1]:z1]; }
    var HOMES=['home1','home4','home6','home7','home9','home11','home17','home19','home22','home26','home29','home33','home35','home24','home28'],
        HC=[[0,0],[1,1],[2,2],[3,0],[0,1],[1,2],[2,0],[3,1],[0,2],[1,0],[2,1],[3,2],[0,0],[1,1],[2,2]];
    var HZ=[[70,350],[515,590],[985,1040]];   // 항구(z≈450)·포차 거리(z≈880)·남쪽 가장자리 야시장 줄(z≈25)의 물가 필지를 빼앗지 않도록 z 범위를 좁힌다
    HOMES.forEach(function(id,j){ var zi=HC[j][1]; L.PREF[id]=bx(HC[j][0],zi,HZ[zi][0],HZ[zi][1]); });
    ['lighthouse','pier','fish','crane','beachcafe','surfshop','boathouse','boat1','boat2'].forEach(function(id){ L.PREF[id]=[650,1390,444,457]; });   // 남쪽 항구: 물길(z 457~472) 바로 앞 줄에 붙인다(물가에서 12 이내)
    L.PREF.tent6=bx(3,0); L.PREF.tent7=bx(2,2); L.PREF.tent8=bx(3,2);
    (window.WORLD_RESERVE=window.WORLD_RESERVE||[]).push([-172,988,18.5,'nlake']);   // 북쪽 호수(northland LK 14m): 옛 땅 건물(fm_*)이 호수 자리를 먼저 차지하지 않게 비워 둔다
  })();
  /* 문 위치·방향(월드): build 좌표의 문 오프셋(dxo,-hd-.75)을 방향 f 로 돌린다 */
  L.doorOf=function(id,x,z,hw,hd,dxo){ var si=L.siteInfo[id]||null, f=si?si.f:[0,-1], th=si?si.yaw:0, rx=(dxo||0), rz=-hd-0.75, c=Math.cos(th), s=Math.sin(th); return {x:x+rx*c+rz*s,z:z-rx*s+rz*c,fx:f[0],fz:f[1],sw:si?si.sw:false,yaw:th}; };
  L.roadLines=function(){ return NET.roads.map(function(r){ return {kind:r.kind,art:r.art,pts:r.pts,cul:!!r.cul,tag:r.tag,ramp:!!r.ramp}; }); };
}
if(root&&root.LAYOUT){ install(root.LAYOUT,NET); }
if(typeof module!=='undefined'&&module.exports) module.exports={NET:NET,build:build};
})(typeof window!=='undefined'?window:null);
