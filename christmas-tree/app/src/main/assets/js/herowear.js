/* herowear.js — 👚 옷 가게 옷 모양. 주인공 몸 치수(herobody.js 의 단면 표)에서 바로 뽑아 몸에 꼭 맞는다. window.HEROWEAR
 *  반팔 = 진짜 짧은 소매 + 맨팔, 반바지·치마 = 짧은 단 + 맨다리, 패딩 = 누빔, 코트 = 깃·자락·허리띠, 후드 = 모자·끈·앞주머니 …
 *  HEROWEAR.put(ch,slot,st,c1,c2,ctx) : fashion.js 의 빌더가 부른다(색은 0xRRGGBB). 한 부위에 한 덩어리만 붙인다(그리기 횟수 절약)
 *  HEROWEAR.mark(T0,…) : 몸 곡면을 따라 붙는 상표 천 조각
 */
(function(){
'use strict';
var H=window.HEROBODY; if(!H||!H.tool||typeof THREE==='undefined') return; var T=THREE, X=H.tool, PI=Math.PI, W={}; window.HEROWEAR=W;
var loft=X.loft, patch=X.patch, tube=X.tube, ball=X.ball, torus=X.torus, bx=X.bx, merge=X.merge, mirror=X.mirror, rgb=X.rgb, g1=X.g1, at=X.at, rowAt=X.rowAt, SLV=X.SLV, PNT=X.PNT, HIPS=X.HIPS;
var MK=null, GEO={}; function cloth(){ if(!MK){ MK=X.addon(.9); MK.map=X.weave('knit'); } return MK; }
function g0(k,f){ return GEO[k]||(GEO[k]=f()); }
function dk(c,q){ return [Math.min(1,c[0]*q),Math.min(1,c[1]*q),Math.min(1,c[2]*q)]; } function mx(a,b,k){ return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]; }
/* 단면 표를 고르게 부풀린다(겉옷) / 아래를 잘라 새 밑단을 만든다 */
function fat(R,k,ky){ return R.map(function(r){ return [r[0]+(ky||0),r[1],r[2],r[3]+k,r[4]+k,r[5]+k]; }); }
function cutLow(R,y,ext){ var o=R.slice(2).filter(function(r){ return r[0]>(ext&&ext.length?.300:y+.012); }), b=rowAt(R,Math.max(y,R[2][0])); return [[y+.004,b[1],b[2],b[3]*.90,b[4]*.90,b[5]*.90],[y,b[1],b[2],b[3]*.985,b[4]*.985,b[5]*.985],[y+.006,b[1],b[2],b[3],b[4],b[5]]].concat(ext||[],o); }
/* 몸을 빙 두르는 띠 / 앞(또는 각도 a)에 붙는 조각 */
function band(T0,y,h,off,c,seg){ return patch(T0,0,seg||36,3,function(u,v){ return [u*PI*2,y-h+2*h*v,off*(v===0||v===1?.45:1)]; },function(u,v){ return v===0||v===1?dk(c,.82):c; }); }
function piece(T0,a,w,y0,y1,off,c,nu,nv){ return patch(T0,0,nu||6,nv||8,function(u,v){ return [a+(u-.5)*w,y0+(y1-y0)*v,off*(u===0||u===1||v===0||v===1?.15:1)]; },function(u,v){ return c.call?c(u,v):c; }); }
function pocketC(T0,a,w,y0,y1,off,c,flap){ return piece(T0,a,w,y0,y1,off,function(u,v){ return flap&&v>.66?(v<.78?dk(c,.62):dk(c,.96)):(u<.13||u>.87||v<.13?dk(c,.76):dk(c,.92)); },8,9); }
function dots(R,ys,off,c,r,a){ return ys.map(function(y){ var p=at(rowAt(R,y),a||PI/2,off); return ball(p[0],p[1],p[2],r,r,r*.45,c,12,7); }); }
function neckRib(c,y,r,k){ return torus(0,y||.664,.008,r||.074,k||.0075,c,PI/2,0,1,1,26); }
function tintCol(L,c){ L.forEach(function(g){ var a=g.attributes.color; for(var i=0;i<a.count;i++) a.setXYZ(i,a.getX(i)*c[0],a.getY(i)*c[1],a.getZ(i)*c[2]); }); return L; }
/* 소매: 짧은 소매 / 맨팔 / 겉옷 소매 */
var SHORT=[[.040,.004,0,.006,.006,.006],[.036,.003,0,.024,.024,.024],[.022,.001,0,.041,.041,.041],[0,-.001,0,.0475,.0475,.0475],[-.030,-.001,0,.0462,.0462,.0462],[-.070,0,.001,.0452,.0456,.0452],[-.094,0,.001,.0462,.0466,.0462],[-.099,0,.001,.0452,.0456,.0452],[-.090,0,.001,.0360,.0360,.0360]];
function shortSleeve(){ return loft(SHORT,26,2,function(t,y){ return .0012*Math.sin(y*150+Math.cos(t)*2)*g1(y+.05,.03); },function(t,y){ return y<-.096?.6:(y<-.083&&y>-.0865?.80:1); }); }
function bareArm(){ return loft([[-.060,0,.001,.0335,.0335,.0335],[-.095,0,.001,.0320,.0325,.0320],[-.122,0,-.001,.0295,.0290,.0305],[-.145,0,-.004,.0305,.0305,.0300],[-.175,0,-.007,.0275,.0280,.0275],[-.200,0,-.010,.0235,.0250,.0245],[-.214,0,-.011,.0215,.0235,.0230]],22,2,null,function(t,y){ return 1-.09*g1(y+.122,.010)*(Math.sin(t)<0?1:.4); }); }
function bareLeg(){ return loft([[-.040,0,.001,.0450,.0460,.0480],[-.090,0,.000,.0415,.0420,.0425],[-.128,0,-.002,.0385,.0405,.0370],[-.142,0,-.002,.0375,.0395,.0365],[-.170,0,.003,.0385,.0360,.0430],[-.205,0,.005,.0330,.0320,.0360],[-.240,0,.007,.0290,.0290,.0310]],24,2,null,function(t,y){ return 1-.08*g1(y+.136,.012)*(Math.sin(t)>0?1:0)-.10*g1(y+.134,.010)*(Math.sin(t)<-.4?1:0); }); }
function shortPants(i){ return loft([[.030,0,.002,.050,.082,.088],[0,0,.002,.0660,.0950,.1000],[-.030,0,.002,.0665,.0880,.0920],[-.062,0,.001,.0630,.0730,.0770],[-.095,0,0,.0600,.0640,.0650],[-.118,0,0,.0595,.0630,.0635],[-.122,0,0,.0580,.0615,.0620],[-.112,0,0,.0440,.0460,.0460]],28,2,function(t,y){ return .0016*Math.sin(t*4+y*60)*(y<-.05?1:0); },function(t,y){ var c=Math.cos(t)*(i?1:-1); return 1-(c>.985?.24:0)-(y<-.1185?.4:0)-(y<-.106&&y>-.110?.16:0); }); }
/* 겉옷 소매: 부풀림 k, 누빔 q */
function outSleeve(k,q,c,cuff){ var R=fat(SLV.slice(0,10),k).concat([[-.209,0,-.010,.0400+k*.8,.0400+k*.8,.0400+k*.8],[-.213,0,-.010,.0375+k*.7,.0375+k*.7,.0375+k*.7],[-.203,0,-.010,.0310,.0310,.0310]]); R[0]=[.052+k*.3,.004,0,.008,.008,.008]; R[1]=[.046+k*.3,.003,0,.030+k*.6,.030+k*.6,.030+k*.6];
  return loft(R,28,3,function(t,y){ return q?q*(Math.pow(Math.abs(Math.sin((y+.02)/.046*PI)),.55)-.6)*(y<.03&&y>-.2?1:0):.0022*Math.sin(y*170+Math.cos(t)*2)*g1(y+.118,.032); },function(t,y){ if(cuff&&y<-.190) return y<-.211?dk(cuff,.55):cuff; if(y<-.211) return dk(c,.5); var s=q?Math.pow(Math.abs(Math.sin((y+.02)/.046*PI)),.5):1; return dk(c,(.72+.28*s)*(Math.cos(t)>.55&&y>-.09?.88:1)); }); }
/* 겉옷 몸판 */
function outBody(R,k,lo,ext,c,q,qh,fz){ var P=cutLow(fat(R,k),lo,ext); P=P.filter(function(r){ return r[0]<.655; }); P.push([.668,0,.008,.088+k*.45,.084+k*.45,.092+k*.45]); return loft(P,44,3,function(t,y){ if(q) return q*(Math.pow(Math.abs(Math.sin((y-lo)/qh*PI)),.55)-.55)*g1(Math.max(0,y-.60),.05); return (fz?.0024*(Math.sin(t*31+y*210)+Math.sin(t*17-y*160)):.0024*Math.sin(t*6+y*40)*g1(y-.36,.09)); },function(t,y){ var s=q?Math.pow(Math.abs(Math.sin((y-lo)/qh*PI)),.5):1; return dk(c,(.70+.30*s)*(1-.18*g1(Math.abs(Math.cos(t))-1,.2)*g1(y-.50,.07))*(y<lo+.003?.7:1)*(fz?1-.06*Math.sin(t*29+y*190):1)); }); }
/* 세운 깃 */
function stand(c,r,y0,y1,out){ return loft([[y0,0,.008,r,r*.97,r],[(y0+y1)/2,0,.008,r*1.0,r*.99,r],[y1,0,.010,r*1.02,r*1.02,r*1.04],[y1+.004,0,.010,r*.97,r*.97,r*.99],[y1-.012,0,.010,r*.86,r*.86,r*.88]],30,2,null,function(t,y){ return Math.sin(t)>.995?dk(c,.55):c; }); }
function hood(c,k){ return [ball(0,.640,.108+k,.108,.062,.062,c,20,12),torus(0,.668,.045+k*.6,.088,.021,dk(c,.92),PI/2-.42,0,1,1.05,26),ball(0,.652,.120+k,.060,.030,.030,dk(c,.6),14,8)]; }
function zip(R,off,y0,y1,c){ var L=[piece(R,PI/2,.085,y0,y1,off,function(u){ return u>.3&&u<.7?c:dk(c,.75); },6,16)], p=at(rowAt(R,y1-.012),PI/2,off+.004); L.push(bx(p[0],p[1]-.008,p[2],.008,.020,.004,[.82,.82,.85])); return L; }

/* ── 위 ── */
var TOP={};
TOP.tee=function(R,c,d){ return [neckRib(dk(c,.90)),band(R,R[2][0]+.004,.0035,.0040,dk(c,.90))]; };
TOP.graphic=function(R,c,d){ var w=rgb(0xf6f6f6); return TOP.tee(R,c,d).concat([piece(R,PI/2,1.02,.375,.480,.0050,function(u,v){ var a=(u-.5)*2, b=(v-.5)*2, q=a*a*1.15+b*b; return q<.30?mx(d,w,.82):q<.42?mx(d,w,.25):(Math.abs(b)>.80||Math.abs(a)>.90?mx(d,w,.45):d); },38,24)]); };
TOP.polo=function(R,c,d){ return tintCol(X.collar(R,false),c).concat([neckRib(dk(c,.85),.667,.073,.0055),X.strip&&piece(R,PI/2,.19,.520,.652,.0048,function(u){ return u<.15||u>.85?dk(c,.8):dk(c,.96); },6,10)],dots(R,[.605,.570,.535],.0062,d,.0070),[band(R,R[2][0]+.004,.0035,.0040,dk(c,.90))]); };
TOP.shirt=function(R,c,d,o){ if(o&&o.outer) return tintCol(X.collar(fat(R,.006),false),[.93,.92,.90]); return tintCol(X.collar(R,false),mx(c,[.95,.94,.92],.35)).concat([neckRib(dk(c,.85),.667,.073,.0055),piece(R,PI/2,.17,R[2][0]+.010,.650,.0046,function(u){ return u<.15||u>.85?dk(c,.80):dk(c,.97); },6,18),pocketC(R,PI/2+.62,.38,.485,.560,.0042,c)],dots(R,[.310,.362,.414,.466,.518,.570,.615],.0062,d,.0068)); };
TOP.hoodie=function(R,c,d,o){ var L=hood(c,o&&o.outer?o.k*.8:0); if(o&&o.outer) return L; L.push(neckRib(dk(c,.86),.660,.082,.0125),band(R,R[2][0]+.010,.0115,.0055,dk(c,.84)),piece(R,PI/2,1.22,R[2][0]+.030,.415,.0085,function(u,v){ var e=Math.abs(u-.5)*2; return (v>.93||v<.07||e>.94||Math.abs(e-.78)<.035)?dk(c,.70):dk(c,.92); },26,12)); [1,-1].forEach(function(s){ var P=[], i; for(i=0;i<=6;i++){ var y=.640-.105*i/6, p=at(rowAt(R,y),PI/2-s*(.20-.02*Math.sin(i)),.0068); P.push(p); } L.push(tube(P,.0036,6,d),ball(P[6][0],P[6][1]-.004,P[6][2],.0046,.0080,.0046,dk(d,.75),8,6)); }); return L; };
TOP.knit=function(R,c,d,o){ var L=[neckRib(dk(c,.92),.664,.076,.0125)]; if(o&&o.outer) return L; for(var y=R[2][0]+.022;y<.60;y+=.0235) L.push(band(R,y,.0062,.0052,dk(c,.90),40)); L.push(band(R,R[2][0]+.006,.0075,.0055,dk(c,.80))); [-.36,-.12,.12,.36].forEach(function(a){ var P=[], i; for(i=0;i<=26;i++){ var yy=.295+.295*i/26; P.push(at(rowAt(R,yy),PI/2+a+.035*Math.sin(i*1.05),.0068)); } L.push(tube(P,.0066,6,dk(c,1.04),.7)); }); return L; };
TOP.stripe=function(R,c,d,o){ var L=[neckRib(dk(c,.92))]; if(o&&o.outer) return L; for(var y=R[2][0]+.026;y<.585;y+=.046) L.push(band(R,y,.0095,y<.40?.0066:.0052,d,40)); return L; };
TOP.trackjacket=function(R,c,d,o){ if(o&&o.outer) return [stand(c,.082,.650,.690)]; return [stand(c,.084,.650,.694),band(R,R[2][0]+.008,.0095,.0052,dk(c,.78))].concat(zip(R,.0062,R[2][0]+.004,.655,d)); };
var ARM={};   /* 소매 덧장식: 왼팔 기준(바깥 = -x) */
ARM.stripe=function(c,d){ var L=[]; for(var y=-.030;y>-.19;y-=.040) L.push(band(SLV,y,.0082,.0048,d,24)); return L; };
ARM.knit=function(c){ var L=[]; for(var y=-.040;y>-.17;y-=.022) L.push(band(SLV,y,.0055,.0042,dk(c,.90),24)); L.push(band(SLV,-.192,.0120,.0050,dk(c,.82),24)); return L; };
ARM.hoodie=function(c){ return [band(SLV,-.192,.0135,.0048,dk(c,.84),24)]; };
ARM.trackjacket=function(c,d){ var L=[band(SLV,-.194,.0110,.0046,dk(c,.78),24)]; [-.42,0,.42].forEach(function(a){ L.push(piece(SLV,PI+a,.20,-.178,.004,.0044,d,3,14)); }); return L; };
ARM.shirt=function(c,d){ return [band(SLV,-.192,.0140,.0046,dk(c,.95),24),ball(-.0425,-.194,-.009,.0030,.0052,.0052,d,8,6)]; };
/* ── 아래 ── */
var HIP={}, LEG={};
function tie(c,d){ var L=[band(HIPS,.252,.0130,.0045,dk(c,.84))]; [1,-1].forEach(function(s){ var P=[], i; for(i=0;i<=5;i++){ P.push(at(rowAt(HIPS,.250-.042*i/5),PI/2+s*(.05+.045*i/5),.0070)); } L.push(tube(P,.0030,6,d)); }); return L; }
HIP.shorts=tie; HIP.jogger=tie;
HIP.skirt=function(c,d){ return [loft([[.296,0,.002,.126,.106,.114],[.290,0,.002,.146,.126,.132],[.262,0,.002,.153,.133,.140],[.246,0,.002,.158,.139,.147],[.215,0,.002,.172,.158,.166],[.170,0,.002,.188,.178,.186],[.125,0,.002,.200,.192,.200],[.100,0,.002,.206,.198,.206],[.097,0,.002,.203,.195,.203],[.110,0,.002,.188,.180,.188]],72,3,function(t,y){ return .0085*Math.sin(t*18)*Math.min(1,Math.max(0,(.245-y)/.10)); },function(t,y){ var k=Math.min(1,Math.max(0,(.245-y)/.10)); return y>.246?dk(c,.80):(Math.abs(y-.112)<.0045&&d?mx(c,d,.85):dk(c,(1-.26*k*(.5-.5*Math.sin(t*18)))*(y<.099?.55:1))); })]; };
LEG.jogger=function(c,d){ return [loft([[-.196,0,.002,.0500,.0500,.0510],[-.208,0,.002,.0490,.0490,.0500],[-.216,0,.003,.0440,.0445,.0455],[-.236,0,.003,.0425,.0430,.0440],[-.2385,0,.003,.0405,.0410,.0420],[-.232,0,.003,.0360,.0360,.0370]],26,2,function(t,y){ return y<-.214?.0009*Math.sin(t*26):.0016*Math.sin(t*9); },function(t,y){ return y<-.212?dk(d,.90-.10*Math.sin(t*26)):dk(c,.94); }),piece(PNT,PI,.26,-.190,.0,.0044,d,3,12)]; };
LEG.cargo=function(c){ return [pocketC(PNT,PI,1.30,-.128,-.058,.0110,c,1),band(PNT,-.226,.0050,.0040,dk(c,.80),24)]; };
LEG.slacks=function(c){ return [piece(PNT,PI/2,.055,-.232,-.020,.0040,dk(c,1.10),2,14),piece(PNT,-PI/2,.055,-.232,-.050,.0040,dk(c,1.10),2,14)]; };
LEG.jeans=function(c){ var st=rgb(0xc89040); return [band(PNT,-.2255,.0070,.0034,dk(c,.92),24),band(PNT,-.2195,.0010,.0044,st,24),piece(PNT,PI-.05,.022,-.215,-.030,.0046,st,2,12),piece(PNT,PI+.05,.022,-.215,-.030,.0046,st,2,12),piece(PNT,PI/2,.72,-.150,-.060,.0036,function(u,v){ var q=Math.max(0,1-Math.pow((u-.5)*2,2)-Math.pow((v-.5)*2,2)); return mx(c,[.95,.96,1],.09*q); },10,10)]; };
/* ── 겉옷 ── 몸판·소매·한 벌 장식. k=부풀림 */
var OUT={ puffer:{k:.034,s:.020}, longpuffer:{k:.034,s:.020}, coat:{k:.021,s:.0095}, blazer:{k:.018,s:.0085}, denim:{k:.016,s:.0080}, fleece:{k:.021,s:.0110}, windbreaker:{k:.015,s:.0080} };
W.inf=function(st){ return OUT[st]?OUT[st].k:0; };
var LONG=[[.110,0,.004,.212,.202,.206],[.170,0,.004,.202,.190,.194],[.225,0,.003,.193,.178,.182]], COAT=[[.030,0,.004,.214,.206,.212],[.100,0,.004,.203,.192,.198],[.170,0,.003,.190,.176,.182],[.225,0,.002,.180,.163,.170]], BLZ=[[.225,0,.002,.180,.163,.170]];
function lapels(R,k,c,d,yb,inner){ var F=fat(R,k), L=[]; /* 안의 셔츠 */ L.push(patch(F,0,12,14,function(u,v){ var y=yb+(.658-yb)*v; return [PI/2+(u-.5)*(.06+.86*v),y,.0030]; },function(u){ return Math.abs(u-.5)<.05?dk(inner,.78):inner; }));
  [1,-1].forEach(function(s){ L.push(patch(F,0,8,16,function(u,v){ var y=yb-.006+(.664-yb)*v, e=.03+.43*v, w=(v<.68?.10+.62*v:.52-.75*(v-.68)); return [PI/2+s*(e+w*u),y,.0050+.0055*Math.sin(u*PI*.85+.2)]; },function(u,v){ return u>.86||(v>.66&&v<.71)?dk(c,.62):dk(c,.90); })); }); L.push(stand(c,.090+k*.3,.645,.678)); return L; }
function outer(st,R,c,d,o){ var q=OUT[st], F=fat(R,q.k), L=[], y0; if(st==='puffer'||st==='longpuffer'){ var lg=st==='longpuffer', lo=lg?.075:.205; L.push(outBody(R,q.k,lo,lg?LONG:[[.225,0,.003,.190,.172,.178]],c,.017,.062)); L.push(stand(c,.106,.640,.700)); L=L.concat(zip(F,.0185,.252,.650,d)); L.push(pocketC(F,PI/2+.72,.34,.300,.360,.0190,dk(c,.9)),pocketC(F,PI/2-.72,.34,.300,.360,.0190,dk(c,.9))); if(/hood/.test(o.o||'')) L=L.concat(hood(c,.040)); if(/fur/.test(o.o||'')){ for(var i=0;i<26;i++){ var a=i/26*PI*2; L.push(ball(Math.cos(a)*.118,.686+Math.sin(a)*.052,.072-Math.sin(a)*.110,.026,.024,.026,[.88-.08*(i%2),.82-.08*(i%2),.74-.08*(i%2)],8,6)); } } }
  else if(st==='coat'||st==='blazer'){ var co=st==='coat'; L.push(outBody(R,q.k,co?.030:.195,co?COAT:BLZ,c)); L=L.concat(lapels(R,q.k,c,d,co?.450:.430,o.inner||[.92,.91,.89])); if(co){ L=L.concat(dots(F,[.440,.385],.0060,d,.0085,PI/2+.20),dots(F,[.440,.385],.0060,d,.0085,PI/2-.20)); L.push(band(F,.330,.0140,.0070,d,44)); var p=at(rowAt(F,.330),PI/2,.011); L.push(bx(p[0],p[1]+.016,p[2],.040,.005,.006,[.75,.62,.38]),bx(p[0],p[1]-.016,p[2],.040,.005,.006,[.75,.62,.38]),bx(p[0]-.018,p[1],p[2],.005,.036,.006,[.75,.62,.38]),bx(p[0]+.018,p[1],p[2],.005,.036,.006,[.75,.62,.38])); } else L=L.concat(dots(F,[.400,.345],.0055,d,.0085)); [1,-1].forEach(function(s){ L.push(pocketC(F,PI/2+s*.80,.40,co?.262:.292,co?.300:.322,.0062,c,1)); }); }
  else if(st==='denim'){ var sc=rgb(0xc89040); L.push(outBody(R,q.k,.262,null,c)); L=L.concat(tintCol(X.collar(fat(R,q.k-.002),false),dk(c,.92))); L.push(neckRib(dk(c,.8),.668,.084,.0070)); L=L.concat([piece(F,PI/2,.15,.272,.648,.0048,function(u){ return u<.15||u>.85?sc:dk(c,.96); },8,18),band(F,.278,.0130,.0048,dk(c,.90),44),band(F,.294,.0009,.0056,sc,44),pocketC(F,PI/2+.66,.42,.470,.555,.0055,c,1),pocketC(F,PI/2-.66,.42,.470,.555,.0055,c,1)],dots(F,[.300,.355,.410,.465,.520,.575,.625],.0068,d,.0068),dots(F,[.542],.0082,d,.0050,PI/2+.66),dots(F,[.542],.0082,d,.0050,PI/2-.66)); }
  else if(st==='fleece'){ L.push(outBody(R,q.k,.250,null,c,0,0,1),stand(d,.100,.640,.692),band(F,.264,.0110,.0078,d,40)); L=L.concat(zip(F,.0080,.255,.650,d)); L.push(pocketC(F,PI/2+.62,.44,.480,.560,.0075,d,1)); }
  else { L.push(outBody(R,q.k,.246,null,c),stand(c,.096,.640,.694),band(F,.258,.0110,.0045,dk(c,.74),40),band(F,.500,.0145,.0042,d,44),band(F,.470,.0050,.0042,d,44)); L=L.concat(zip(F,.0066,.250,.650,dk(d,.95)),hood(dk(c,.94),.014)); [1,-1].forEach(function(s){ L.push(pocketC(F,PI/2+s*.76,.30,.300,.365,.0055,dk(c,.95),0)); }); }
  return merge(L.filter(Boolean)); }
function outArm(st,c,d){ var q=OUT[st], pf=/puffer/.test(st), L=[outSleeve(q.s,pf?.011:0,c,pf?dk(c,.72):st==='fleece'?d:st==='denim'?dk(c,.86):st==='windbreaker'?dk(c,.74):null)], F=fat(SLV,q.s); if(st==='windbreaker') L.push(band(F,-.060,.0100,.0040,d,24)); if(st==='coat') L.push(band(F,-.176,.0075,.0045,dk(c,.78),24)); if(st==='blazer') [-.196,-.184,-.172].forEach(function(y){ L.push(ball(-.0385-q.s,y,-.004,.0028,.0048,.0048,d,8,6)); }); return merge(L); }

/* ── 붙이기 ── */
W.put=function(ch,slot,st,c1,c2,o){ var hb=ch.hb; if(!hb) return []; o=o||{}; var w=hb.W, k=[w?'w':'m',slot,st,c1,c2,o.outer?1:0,o.o||'',(o.inner||[]).join()].join('|'), a=rgb(c1), b=rgb(c2), out=[], hand=ch.armL.children[1].material, k0=0;
  function add(p,g,m,x){ var e=new T.Mesh(g,m||cloth()); e.userData.fx=1; e.userData.slot=slot; if(x) e.userData[x]=1; p.add(e); out.push(e); return e; }
  if(slot==='top'){ if(o.outer) o.k=W.inf(o.outer); var f=TOP[st]||TOP.tee; add(ch.group,g0(k,function(){ return merge(f(hb.R,a,b,o).filter(Boolean)); }));
    if(/tee|polo|graphic/.test(st)&&!o.outer){ [ch.armL,ch.armR].forEach(function(m,i){ m.children[0].geometry=g0('ss'+i,function(){ return i?mirror(g0('ss0',shortSleeve)):shortSleeve(); }); add(m,g0('ba'+i,function(){ return i?mirror(g0('ba0',bareArm)):bareArm(); }),m.children[1].material); }); }
    else if(ARM[st]&&!o.outer) [ch.armL,ch.armR].forEach(function(m,i){ add(m,g0(k+'a'+i,function(){ return i?mirror(g0(k+'a0',function(){ return merge(ARM[st](a,b)); })):merge(ARM[st](a,b)); })); }); }
  else if(slot==='bottom'){ if(HIP[st]&&!(o.outer&&/long|coat/.test(o.outer))) add(ch.group,g0(k,function(){ return merge(HIP[st](a,b)); }),null,st==='skirt'?'skirt':0);
    [ch.legL,ch.legR].forEach(function(l,i){ if(st==='shorts'||st==='skirt'){ if(st==='skirt') l.children[0].visible=false; else l.children[0].geometry=g0('sp'+i,function(){ return shortPants(i); }); add(l,g0('bl',bareLeg),l===ch.legL?ch.armL.children[1].material:ch.armR.children[1].material); } else if(LEG[st]) add(l,g0(k+'l'+i,function(){ return i?mirror(g0(k+'l0',function(){ return merge(LEG[st](a,b)); })):merge(LEG[st](a,b)); })); }); }
  else if(slot==='outer'){ add(ch.group,g0(k,function(){ return outer(st,hb.R,a,b,o); }),null,/coat|longpuffer/.test(st)?'skirt':0); [ch.armL,ch.armR].forEach(function(m,i){ add(m,g0(k+'a'+i,function(){ return i?mirror(g0(k+'a0',function(){ return outArm(st,a,b); })):outArm(st,a,b); })); }); }
  return out; };
/* 곡면을 따라 붙는 상표: front(가운데 x) / side(sd=±1 바깥) */
W.markFront=function(ch,x,y,w,h,off,hips){ var T0=hips?HIPS:ch.hb.R; return g0(['mf',ch.hb.W?1:0,x,y,w,h,off,hips?1:0].join('|'),function(){ return patch(T0,0,10,8,function(u,v){ var yy=y+(v-.5)*h, R=rowAt(T0,yy), xx=x+(.5-u)*w; return [Math.acos(Math.max(-1,Math.min(1,xx/(R[3]+off)))),yy,off]; }); }); };
W.markSide=function(which,sd,y,w,h,off,turn){ var T0=which==='arm'?SLV:PNT; return g0(['ms',which,sd,y,w,h,off,turn||0].join('|'),function(){ return patch(T0,0,8,8,function(u,v){ var yy=y+(v-.5)*h, R=rowAt(T0,yy); return [(sd>0?0:PI)+(u-.5)*w/(R[3]+off),yy,off]; }); }); };
W.clearCache=function(){ for(var k in GEO) if(k.indexOf('|')>0){ GEO[k].dispose(); delete GEO[k]; } };
W.count=function(){ return Object.keys(GEO).length; };
})();
