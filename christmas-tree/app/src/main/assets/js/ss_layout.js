/* ss_layout.js — 🧱 성수동(벽돌·공장 동네) 숫자 파일. 치수·길·필지·타워 자리는 모두 여기에만 있다(다른 ss_*.js 는 복사해 적지 않고 읽기만 한다).
 *  신시가지 동쪽 바깥(x>1397)에 붙은 땅. 단위 m. 큰길은 z 방향(북 +z), 고가철도는 z=310 에서 큰길을 가로지른다.
 *  사람 키 1.5m·차 길이 2.9m 인 마을이라 높이는 실제의 0.8배, 길 폭은 실제 그대로.
 *  건물 간격 규칙(25m)은 골목으로 둘러싸인 '블록' 하나를 건물 하나로 보고 지킨다(SS.blocks: 붙어 선 가게들이 한 채). 난수는 씨앗 고정.
 */
(function(){
'use strict';
var SS=window.SS={};
SS.hash=function(s){ var h=2166136261, i; s=String(s); for(i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; };
SS.rng=function(seed){ var a=SS.hash(seed); function r(){ a=(a+0x6D2B79F5)|0; var t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; } r.r=function(a,b){ return a+(b-a)*r(); }; r.i=function(a,b){ return a+Math.floor(r()*(b-a+1)); }; r.pick=function(l){ return l[Math.floor(r()*l.length)]; }; r.w=function(l){ var t=0,i,x; for(i=0;i<l.length;i++) t+=l[i][1]; x=r()*t; for(i=0;i<l.length;i++){ x-=l[i][1]; if(x<=0) return l[i][0]; } return l[0][0]; }; return r; };
var K=SS.K={
  X0:1397.5, X1:1806, Z0:-15, Z1:657,          // 걸을 수 있는 땅
  RZ1:1064,                                     // 강이 끝나는 북쪽(마을 경계)
  CX:1610,                                      // 큰길 중심선 x
  LANE:3.2, GUT:.4, ROAD:3.6, WALK:3.0, LINE:6.6, CURB:.12,   // 차로 폭 · 배수 띠 · 차도 반폭 · 보도 · 건축선 · 경계석
  Y:.13,                                        // 차도 높이(신시가지 땅과 같다). 보도 = Y+CURB
  MAIN0:-6, MAIN1:640,                          // 큰길 구간
  BACK:54.5, BACKW:5, OUT:110, OUTW:6, RING:189, RINGW:6,     // 뒷골목·바깥 골목·둘레길: 큰길에서 떨어진 거리와 폭
  F1:3.4, F2:2.7,                               // 1층 · 위층 높이
  FA1:4.8, FA2:3.6,                             // 공장 처마 높이 · 층마다 더함
  RAIL:{z:310, w:9, deck:7.2, th:1.1, pier:24, gauge:1.435, tr:2.3 /* 선로 중심 ± */, cars:6, car:15.6, cw:2.5, ch:3.1, x0:1424, x1:1900, stop:1470 /* 승강장 가운데 */, plat:52},
  FULL:60, MID:112                              // |x-CX| 디테일 구역
};
/* 큰길을 가로지르는 골목: [z, 폭] */
SS.alleys=[[28,6],[82,5],[136,6],[190,5],[248,6],[310,14],[366,5],[420,6],[474,5],[528,6],[582,5]];
SS.river=640;                                    // 강변길 z(폭 7)
/* 세로 골목: [x, 폭, 종류] */
SS.lanes=[[K.CX-K.RING,K.RINGW,'ring'],[K.CX-K.OUT,K.OUTW,'out'],[K.CX-K.BACK,K.BACKW,'back'],[K.CX,K.ROAD*2,'main'],[K.CX+K.BACK,K.BACKW,'back'],[K.CX+K.OUT,K.OUTW,'out'],[K.CX+K.RING,K.RINGW,'ring']];
/* 차가 다니는 길(가운데 선). gate: 신시가지 T4 대로로 나가는 길 */
SS.roads=(function(){ var L=[], xa=K.CX-K.RING, xb=K.CX+K.RING, st=function(a,b,n){ var o=[],i; for(i=0;i<=n;i++) o.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]); return o; };
  SS.lanes.forEach(function(l){ var z0=l[2]==='main'?K.MAIN0:SS.alleys[0][0], z1=SS.river; L.push({k:l[2],w:l[1],nl:1,med:0,pts:st([l[0],z0],[l[0],z1],Math.round((z1-z0)/12))}); });
  SS.alleys.forEach(function(a){ var gate=a[0]===28?1316.9:a[0]===310?1317.1:0; L.push({k:a[1]>10?'rail':'alley',gate:!!gate,w:a[1]>10?7.2:a[1],nl:1,med:0,pts:st([gate||xa,a[0]],[xb,a[0]],Math.round((xb-(gate||xa))/12))}); });
  L.push({k:'river',w:7,nl:1,med:0,pts:st([xa,SS.river],[xb,SS.river],32)});
  return L; })();
/* 블록(골목으로 둘러싸인 땅) */
SS.blocks=(function(){ var B=[], cols=[], i, j;
  var e=SS.lanes.map(function(l){ return l[2]==='main'?[l[0]-K.LINE,l[0]+K.LINE]:[l[0]-l[1]/2,l[0]+l[1]/2]; });
  for(i=0;i+1<e.length;i++) cols.push([e[i][1],e[i+1][0]]);
  var zs=[[K.Z0+.6,0]]; zs[0]=[0,K.Z0+.6]; SS.alleys.forEach(function(a){ zs.push([a[0]-a[1]/2,a[0]+a[1]/2]); }); zs.push([SS.river-3.5-2.4,0]);
  for(j=0;j+1<zs.length;j++) for(i=0;i<cols.length;i++) B.push({id:'b'+i+'_'+j,col:i,row:j,x0:cols[i][0],x1:cols[i][1],z0:zs[j][1],z1:zs[j+1][0]});
  return B; })();
/* 필지. 건물의 앞면 가운데가 (x,z), 앞은 yaw 방향의 −z 쪽(마을 건물과 같은 규칙), 안쪽으로 깊이 d, 좌우 폭 w.
 *  kind: brick | factory | tower | apt · street: main(큰길) back out ring alley · lod: 0 전체 1 중간 2 단순 */
SS.BRICK=[0x9c4a34,0xa8553a,0x8a3f30,0xb5634a,0x7c3a2e,0xa04c40];     // 벽돌 색 6종
SS.lots=(function(){ var L=[], R=SS.rng('seongsu-lots'), id=0;
  var TW=SS.towers=[ /* [칸(col), 줄(row), 종류, 양식, 층] 큰길에서 떨어진 블록과 북쪽 끝 */
    [0,1,'tower',0,17],[5,1,'tower',1,15],[0,3,'apt',0,20],[5,3,'tower',2,19],[0,4,'tower',3,16],[5,5,'apt',1,21],[0,6,'tower',1,20],[5,6,'tower',0,22],[0,8,'tower',2,18],[5,8,'apt',2,20],[0,9,'apt',0,22],[5,10,'tower',3,21],[0,10,'tower',0,24],[1,11,'tower',1,22],[4,11,'tower',2,24],[5,11,'apt',1,22]];
  function lot(b,x,z,yaw,w,d,street){ var big=w>=22, dx=Math.abs(x-K.CX), o={id:'L'+(id++),b:b.id,x:x,z:z,yaw:yaw,w:w,d:d,street:street,kind:big?'factory':'brick'};
    o.lod=dx<=K.FULL+2?0:dx<=K.MID?1:2;
    if(big){ o.fl=R.w([[1,6],[2,3],[3,1]]); o.h=K.FA1+K.FA2*(o.fl-1); o.roof=R.w([['saw',4],['gable',3],['vault',2],['truss',1.5]]); o.skin=R.w([['brick',5],['rust',2],['white',1.5],['conc',1.5]]); o.cafe=R()<.65; o.col=R.pick(SS.BRICK); o.use=o.cafe?'cafe':'plant'; }
    else { o.fl=R.w([[2,1.6],[3,4],[4,3.4],[5,1.4],[6,.7]]); if(d<14&&o.fl>4) o.fl=4; o.h=K.F1+K.F2*(o.fl-1); o.col=R.pick(SS.BRICK); o.use=R.w([['cafe',35],['shop',25],['home',15],['office',13],['craft',12]]); o.roof=R.w([['terrace',45],['flat',40],['pitch',15]]); }
    o.seed='ss'+o.id; L.push(o); return o; }
  /* 길 하나를 따라 필지를 자른다. ax: 'z' 면 세로 길을 보는 줄. a..b 구간, p 앞면 좌표, yaw, 깊이 */
  function row(b,ax,a,z1,p,yaw,d,street,bigP){ var s=a; while(z1-s>7.5){ var left=z1-s, w=R.r(9,17); if(left>=27&&R()<bigP) w=Math.min(left,R.r(26,38)); if(left-w<9) w=left<=17.5||w>=22?left:left/2; var c=s+w/2; if(ax==='z') lot(b,p,c,yaw,w-.25,d-R()*1.6,street); else lot(b,c,p,yaw,w-.25,d-R()*1.6,street); s+=w; } }
  var H=Math.PI/2;
  SS.blocks.forEach(function(b){ var t=TW.filter(function(q){ return q[0]===b.col&&q[1]===b.row; })[0], W=b.x1-b.x0, D=b.z1-b.z0, cx=(b.x0+b.x1)/2, cz=(b.z0+b.z1)/2;
    if(b.row===5||b.row===6) b.rail=true;
    if(t){ /* 타워 블록: 가운데 한 동 + 앞마당. 나머지 필지는 비운다 */
      var tw=t[2]==='apt'?Math.min(W-14,40):Math.min(W-12,30), td=t[2]==='apt'?13:Math.min(D-16,24), west=cx<K.CX, f=west?-H:H; b.tower=true;
      L.push({id:'L'+(id++),b:b.id,x:cx+(west?1:-1)*td/2,z:cz,yaw:f,w:Math.min(tw,D-10),d:td,street:'yard',kind:t[2],style:t[3],fl:t[4],h:3.8+2.7*(t[4]-1),lod:2,seed:'ssT'+id}); return; }
    /* yaw: 앞(−z)이 −x 를 보려면 +90°, +x 를 보려면 −90° (THREE 회전: (0,0,−1)·Ry(θ)=(−sinθ,0,−cosθ)) */
    var mw=b.col===3, me=b.col===2, dep=(W-3)/2, bigP=(b.col===2||b.col===3)?.20:(b.col===1||b.col===4)?.17:.24;
    var stW=['ring','out','back','main','back','out'][b.col], stE=['out','back','main','back','out','ring'][b.col];
    if(W>60){ dep=22; }
    row(b,'z',b.z0+.3,b.z1-.3,b.x0+.15,H,dep,stW,bigP); row(b,'z',b.z0+.3,b.z1-.3,b.x1-.15,-H,dep,stE,bigP);
    if(W>60) row(b,'x',b.x0+dep+4,b.x1-dep-4,b.z0+.3,0,Math.min(20,D/2-2),'alley',.1), row(b,'x',b.x0+dep+4,b.x1-dep-4,b.z1-.3,Math.PI,Math.min(20,D/2-2),'alley',.1);
  });
  /* 그래픽 벽 4곳: 큰길에 붙은 공장 가운데 고가철도에서 가까운 순(양쪽 두 채씩). 이 벽은 창 없이 비워 두고 간판 담당이 큰 그림을 그린다 */
  var G=L.filter(function(o){ return o.kind==='factory'&&o.street==='main'; }).sort(function(a,b){ return Math.abs(a.z-250)-Math.abs(b.z-250); }), n={};
  G.forEach(function(o){ var s=o.x<K.CX?'w':'e'; n[s]=n[s]||0; if(n[s]<2){ n[s]++; o.graphic=1; } });
  return L; })();
/* 앞면 기준 좌표(u: 앞면을 따라 오른쪽 +, v: 밖으로 −/안으로 +)를 세계 좌표로 */
SS.w=function(o,u,v){ var c=Math.cos(o.yaw), s=Math.sin(o.yaw); return [o.x+u*c+v*s, o.z-u*s+v*c]; };
/* 들어갈 수 있는 가게(문을 여는 필지)는 ss_main.js 가 SS.shops 로 정한다 */
SS.in=function(x,z){ return x>K.X0&&x<K.X1&&z>K.Z0&&z<K.Z1; };
/* 길까지: 찻길 1 · 보도 2 · 필지 0 */
SS.pave=function(x,z){ if(!SS.in(x,z)) return 0; var i,l,d; d=Math.abs(x-K.CX); if(z<=K.MAIN1&&d<=K.ROAD) return 1; for(i=0;i<SS.alleys.length;i++){ l=SS.alleys[i]; var hw=l[1]>10?3.6:l[1]/2, dz=Math.abs(z-l[0]); if(dz<=hw&&d<=K.RING+3) return 1; if(dz<=l[1]/2) return 2; } for(i=0;i<SS.lanes.length;i++){ l=SS.lanes[i]; if(l[2]!=='main'&&Math.abs(x-l[0])<=l[1]/2&&z>=SS.alleys[0][0]-3) return 1; } if(Math.abs(z-SS.river)<=3.5) return 1; if(d<=K.LINE) return 2; return z>SS.river?2:0; };
/* 발 높이: 차도 Y, 큰길 보도·건물 밑은 Y+CURB. 골목·고가 아래는 턱 없이 Y */
SS.gh=function(x,z){ if(z>K.Z1) return 0; var d=Math.abs(x-K.CX); if(d>K.ROAD&&d<=K.LINE+.05){ for(var i=0;i<SS.alleys.length;i++){ var a=SS.alleys[i], e=Math.abs(z-a[0])-a[1]/2; if(e<=0) return K.Y; if(e<1.2) return K.Y+K.CURB*e/1.2; } if(z>SS.river-4.5) return K.Y; var q=Math.min(1,(d-K.ROAD)/.12); return K.Y+K.CURB*q; } return K.Y; };
/* 강: 강변 산책로 북쪽 전부. 성수동 밖 동쪽으로는 신시가지 물띠가 이어지지 않는다 */
SS.wet=function(x,z){ return x>K.X0&&z>K.Z1; };
SS.cams={ S1:{p:[1610.5,30,200],t:[1610.5,4,310]}, S2:{p:[1612.4,1.75,235],t:[1610.8,6,310]}, S3:{p:[1609,7,160],t:[1610,10,310],fov:20} };
})();
