/* terrain_more.js — 🏞️ 다양한 지형: 🌉 흔들다리(깊은 골짜기) · ⛰️ 산굴(산을 뚫은 터널) · 🐠 해저(수중) 유리터널 연못 · 🪨 징검다리 개울 · 🎋 대나무 숲
 *  fillmap(빈터 건물 채우기)보다 먼저 실행해 넓은 빈터를 차지하고, 건물·길·다른 지점과 겹치지 않는 평평한 곳에만 놓는다.
 *  흔들다리는 걷는 동안 판자가 출렁이고, 연못 가운데·산굴 안·대나무 숲에는 "행동" 칩으로 체험이 열린다. */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL||!window.T2||!window.RIDE) return;
var COL=window.COL, T2=window.T2;
function GHf(x,z){ return window.GH?window.GH(x,z):0; }
function solid(x,z,r){ var q=COL.resolve(x,z,r||0.5); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.05; }
function openExp(id,pre){ var E=window.EXP; if(!E||E.active) return; var e=E.list.filter(function(x){ return x.id===id; })[0]; if(!e) return; if(pre) pre(); E.active=e; try{ joy.active=false; joy.dx=joy.dy=0; }catch(er){} e.open(function(){ E.active=null; E.roomOverride=null; }); }

G3.register('terrain_more',{ build:function(G){
  var root=new T.Group(); root.name='terrain_more'; G.scene.add(root); this._r=root; var self=this;
  var R=window.WORLD_RESERVE||[], B=window.BLD_REG||[], S=RIDE.stops;
  function busy(x,z,r){ var i; for(i=0;i<R.length;i++){ var q=R[i]; if(Math.hypot(x-q[0],z-q[1])<r+q[2]) return true; } for(i=0;i<B.length;i++){ var b=B[i]; if(isFinite(b.hw)&&Math.abs(x-b.x)<r+b.hw+2&&Math.abs(z-b.z)<r+b.hd+2) return true; } for(i=0;i<S.length;i++){ if(Math.hypot(x-S[i].x,z-S[i].z)<r+3) return true; } return false; }
  function rectFree(cx,cz,hw,hd){ var lo=1e9,hi=-1e9; for(var x=-hw;x<=hw+0.01;x+=2.5) for(var z=-hd;z<=hd+0.01;z+=2.5){ var px=cx+x, pz=cz+z; if(COL.inWater(px,pz)||solid(px,pz,0.6)) return false; var g=GHf(px,pz); if(g<lo) lo=g; if(g>hi) hi=g; } if(hi-lo>0.45||Math.abs(lo)>2.2) return false; return !busy(cx,cz,Math.hypot(hw,hd)); }
  var TW=G.state().TOWN, X0=Math.max(-270,TW.minX+16), X1=Math.min(270,TW.maxX-16), cands=[];
  for(var z=14;z<=TW.maxZ-16;z+=8) for(var x=X0;x<=X1;x+=8) cands.push([x+(T2.hash(x*7+z*3)-0.5)*5,z+(T2.hash(x*5+z*11)-0.5)*5,T2.hash(x*13+z*17)]);
  cands.sort(function(a,b){ return a[2]-b[2]; });
  var placed=[], planks=[], fish=[], bamboo=[], counts={};
  function farFrom(x,z,d){ for(var i=0;i<placed.length;i++) if(Math.hypot(x-placed[i][0],z-placed[i][1])<d) return false; return true; }
  function site(kind,n,hw,hd,sp,build){ var c=0; for(var i=0;i<cands.length&&c<n;i++){ var s=cands[i]; if(!farFrom(s[0],s[1],sp)) continue; if(!rectFree(s[0],s[1],hw,hd)) continue; placed.push([s[0],s[1]]); (window.__tmSites=window.__tmSites||[]).push([kind,Math.round(s[0]),Math.round(s[1])]); try{ T2.reserve(s[0],s[1],Math.hypot(hw,hd)+1.5); }catch(e){} build(s[0],s[1],c); c++; } counts[kind]=c; }
  var mats={}; function M(c,o){ var k=c+(o?JSON.stringify(o):''); return mats[k]||(mats[k]=G.mat(c,o)); }
  function box(g,w,h,d,c,x,y,z,o){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),M(c,o)); m.position.set(x,y,z); g.add(m); return m; }
  function grp(x,z){ var g=new T.Group(); g.position.set(x,GHf(x,z),z); root.add(g); return g; }
  function plate(g,t,s,bg,x,y,z){ try{ T2.plate(g,t,s,bg,2.2,0.5,x,y,z,PI); }catch(e){} }

  /* 🌉 흔들다리: 골짜기(깊은 틈)를 가로지르는 출렁이는 판자 다리 */
  site('suspension',10,16,7.5,46,function(cx,cz){ var g=grp(cx,cz), L=26, W=9;   // 골짜기 L(x방향) × W(z방향) 은 폭 6 짜리 틈
    box(g,L,0.05,6,0x1a1a26,0,0.07,0); box(g,L-3,0.05,4,0x0a0a14,0,0.09,0);
    for(var i=0;i<14;i++){ var rx=-L/2+1+i*(L-2)/13, s=0.8+((i*37)%5)*0.25; box(g,s*1.3,0.5+((i*53)%4)*0.18,0.9,0x7a6a5a,rx,0.25,-3.2-((i*29)%3)*0.15); box(g,s*1.3,0.5+((i*41)%4)*0.18,0.9,0x7a6a5a,rx+0.4,0.25,3.2+((i*17)%3)*0.15); }
    COL.water(function(x,z){ return Math.abs(x-cx)<L/2-0.5&&Math.abs(z-cz)<3.0; }); COL.bridge(cx,cz,L/2+2,1.2);
    var deck=new T.Group(); g.add(deck); var np=Math.floor((L+4)/0.55); for(i=0;i<np;i++){ var px=-(L+4)/2+0.3+i*0.55; var pl=box(deck,0.46,0.07,2.0,i%2?0xa88458:0x98744a,px,0.34,0); pl.userData.px=px; planks.push({m:pl,g:g,x:cx+px,z:cz,i:i}); }
    [-1,1].forEach(function(sd){ box(g,L+4,0.06,0.06,0xd8c8a0,0,1.05,sd*1.05); for(var k=0;k<=np;k+=3){ var px2=-(L+4)/2+0.3+k*0.55; box(g,0.05,0.7,0.05,0xd8c8a0,px2,0.7,sd*1.05); } box(g,0.3,2.4,0.3,0x6a4a30,-(L+4)/2,1.2,sd*1.2); box(g,0.3,2.4,0.3,0x6a4a30,(L+4)/2,1.2,sd*1.2); });
    plate(g,'🌉 흔들다리','살살 건너요','#7a5a30',-(L+4)/2-1.5,2.8,-3.5); });

  /* ⛰️ 산굴: 산을 뚫은 터널(z방향으로 지나감) */
  site('tunnel',8,8,6,46,function(cx,cz,n){ var g=grp(cx,cz); var rock=[0x8a8478,0x7a7468,0x9a9488];
    [-1,1].forEach(function(sd){ box(g,5.4,5.4,8.4,rock[n%3],sd*4.4,2.7,0); var c=new T.Mesh(new T.SphereGeometry(3.4,12,8),M(rock[(n+1)%3])); c.position.set(sd*4.6,5.2,0); c.scale.set(1.1,0.8,1.5); g.add(c); COL.box(cx+sd*4.4,cz,2.7,4.2); });
    box(g,4,2.4,8.4,rock[(n+2)%3],0,4.5,0); var top=new T.Mesh(new T.SphereGeometry(5,14,8),M(rock[n%3])); top.position.set(0,5.8,0); top.scale.set(1.5,0.7,1.1); g.add(top);
    box(g,3.4,0.04,8.2,0x5a4a3a,0,0.05,0);
    for(var k=-3;k<=3;k+=3) [-1,1].forEach(function(sd){ var l=new T.Mesh(new T.SphereGeometry(0.16,8,6),M(0xffd890,{roughness:0.4})); l.material.emissive=new T.Color(0xffc060); l.material.emissiveIntensity=0.8; l.position.set(sd*1.55,2.2,k); g.add(l); });
    for(var q=0;q<6;q++){ var cr=new T.Mesh(new T.ConeGeometry(0.2,0.7,5),M([0x9ae8ff,0xff9ae8,0xb8a0ff][q%3])); cr.material.emissive=new T.Color([0x9ae8ff,0xff9ae8,0xb8a0ff][q%3]); cr.material.emissiveIntensity=0.5; cr.position.set(((q*53)%7-3)*0.45,3.2,((q*31)%7-3)*1.0); cr.rotation.x=PI; g.add(cr); }
    plate(g,'⛰️ 산굴','불을 켜고 들어가요','#5a5448',0,6.9,-5.45);   /* 바위 언덕(반경 z 5.5)의 앞면 바깥에 붙여 안에 묻히지 않게 */
    T2.spot({id:'tm_tunnel_'+Math.round(cx)+'_'+Math.round(cz),x:cx,z:cz,r:2.2,label:'🔦 산굴 탐험하기',act:function(){ openExp(window.CAVE3D?'cave3d':'cavelight',function(){ EXP.roomOverride='cave_'+(101+n); if(window.CAVE3D) CAVE3D.over='이름 없는 산굴'; }); }}); });

  /* 🐠 해저(수중) 유리터널 연못: 연못 한가운데를 가로지르는 유리 터널 */
  site('glass',6,14,11,50,function(cx,cz){ if(Math.abs(cx+268)<3&&Math.abs(cz-452)<3) return; /* 비탈이라 물이 기울어진다 */ var g=grp(cx,cz), r=8.5, wat=new T.Mesh(new T.CircleGeometry(r,32),M(0x3a9ad0,{roughness:0.2,transparent:true,opacity:0.8})); wat.rotation.x=-PI/2; wat.position.y=0.06; g.add(wat);
    var dp=new T.Mesh(new T.CircleGeometry(r*0.7,28),M(0x1a5a90,{transparent:true,opacity:0.7})); dp.rotation.x=-PI/2; dp.position.y=0.08; g.add(dp);
    COL.water(function(x,z){ var dx=x-cx, dz=z-cz; return dx*dx+dz*dz<(r-0.3)*(r-0.3); }); COL.bridge(cx,cz,r+3.2,1.4);
    box(g,2*(r+3),0.25,3,0xcfd8e0,0,0.2,0); var tube=new T.Mesh(new T.CylinderGeometry(1.7,1.7,2*(r+2.6),14,1,true,0,PI),M(0xbfe8ff,{roughness:0.1,transparent:true,opacity:0.3})); tube.material.side=T.DoubleSide; tube.rotation.z=PI/2; tube.position.set(0,0.3,0); g.add(tube);
    for(var i=-3;i<=3;i++) box(g,0.08,2.4,0.08,0xe8f0f8,i*(r+2.6)/3.2,1.2,0).scale.set(1,1,1);
    for(var f=0;f<14;f++){ var fm=new T.Mesh(new T.SphereGeometry(0.22,8,6),M([0xff8a4a,0xffd24a,0x7ad0ff,0xff6a9a][f%4])); fm.scale.set(1.6,0.8,0.7); fm.position.y=0.25; g.add(fm); fish.push({m:fm,g:g,rr:2+(f*0.37)%5.5,sp:0.4+((f*29)%7)*0.12,ph:f*0.9,dir:f%2?1:-1,y:0.2+((f*13)%4)*0.04}); }
    for(var s2=0;s2<4;s2++) box(g,0.7,0.5,0.7,0x8a8a92,Math.cos(s2*1.6)*(r+0.6),0.2,Math.sin(s2*1.6)*(r+0.6));
    plate(g,'🐠 해저 유리터널','물속을 걸어요','#2a6a9a',0,3.2,-r-1);
    T2.spot({id:'tm_glass_'+Math.round(cx)+'_'+Math.round(cz),x:cx,z:cz-0.3,r:2.2,label:'🐠 수중 터널 구경하기',act:function(){ openExp('aquarium'); }}); });

  /* 🪨 징검다리 개울 */
  site('stones',8,9,7,40,function(cx,cz){ var g=grp(cx,cz), w=new T.Mesh(new T.PlaneGeometry(20,3.6),M(0x5aaee0,{roughness:0.2,transparent:true,opacity:0.8})); w.rotation.x=-PI/2; w.position.y=0.06; g.add(w);
    COL.water(function(x,z){ return Math.abs(x-cx)<10&&Math.abs(z-cz)<1.8; }); COL.bridge(cx,cz,1.4,1.9);
    for(var i=0;i<5;i++){ var st=new T.Mesh(new T.CylinderGeometry(0.62,0.7,0.35,9),M(0x9a9aa0)); st.position.set(((i*47)%5-2)*0.18,0.18,-1.5+i*0.75); g.add(st); }
    for(i=0;i<10;i++) box(g,1.2+(i%3)*0.4,0.35,1.0,0x8a8a90,-9.5+i*2.1,0.17,(i%2?-1:1)*2.2);
    plate(g,'🪨 징검다리','첨벙 조심!','#5a7a6a',0,1.7,-3.8); });

  /* 🎋 대나무 숲 */
  site('bamboo',8,9,9,44,function(cx,cz){ var g=grp(cx,cz); var BM=M(0x7ab85a,{roughness:0.7}), BM2=M(0x5a9a46,{roughness:0.7});
    for(var i=0;i<70;i++){ var a=i*2.399, rr=2.6+Math.sqrt((i*0.618)%1)*6.4; var x=Math.cos(a)*rr, zz=Math.sin(a)*rr; if(zz<-3&&Math.abs(x)<1.6) continue; var h=5+((i*37)%7)*0.55;
      var st=new T.Group(); st.position.set(x,0,zz); var cyl=new T.Mesh(new T.CylinderGeometry(0.08,0.1,h,6),i%2?BM:BM2); cyl.position.y=h/2; st.add(cyl); for(var k=1;k<4;k++){ var nd=new T.Mesh(new T.CylinderGeometry(0.11,0.11,0.05,6),BM2); nd.position.y=k*h/4; st.add(nd); } var lf=new T.Mesh(new T.ConeGeometry(0.6,0.9,5),BM); lf.position.y=h; st.add(lf); g.add(st); bamboo.push({m:st,g:g,ph:i*0.7}); COL.circle(cx+x,cz+zz,0.14); }
    box(g,0.6,0.06,3.4,0x8a7a5a,0,0.05,-3.6); plate(g,'🎋 대나무 숲','바람 소리를 들어요','#4a7a3a',0,2.6,-5.2);
    T2.spot({id:'tm_bamboo_'+Math.round(cx)+'_'+Math.round(cz),x:cx,z:cz,r:2.3,label:'🎋 대나무 숲 바람 소리',act:function(){ openBamboo(); }}); });

  self._planks=planks; self._fish=fish; self._bamboo=bamboo; window.__terrainMore=counts;
}, update:function(dt,G){ if(!this._r) return; var hub=G.state().MODE==='hub'; this._r.visible=hub; if(!hub) return; var P=G.state().P, t=performance.now()/1000, i;
  var pl=this._planks; for(i=0;i<pl.length;i++){ var p=pl[i]; if(Math.abs(p.x-P.px)>12||Math.abs(p.z-P.pz)>12){ continue; } var near=Math.max(0,1-Math.abs(p.x-P.px)/6)*(Math.abs(p.z-P.pz)<2.5?1:0.3); p.m.position.y=0.34+Math.sin(t*3+p.i*0.5)*(0.02+0.05*near); p.m.rotation.z=Math.sin(t*2.4+p.i*0.7)*0.03*(1+near*2); }
  var fi=this._fish; for(i=0;i<fi.length;i++){ var f=fi[i]; if(Math.abs(f.g.position.x-P.px)>40||Math.abs(f.g.position.z-P.pz)>40) continue; var a=t*f.sp*f.dir+f.ph; f.m.position.set(Math.cos(a)*f.rr,f.y,Math.sin(a)*f.rr*0.9); f.m.rotation.y=-a+(f.dir>0?PI/2:-PI/2); }
  var bb=this._bamboo; for(i=0;i<bb.length;i++){ var b=bb[i]; if(Math.abs(b.g.position.x-P.px)>45||Math.abs(b.g.position.z-P.pz)>45) continue; b.m.rotation.z=Math.sin(t*1.2+b.ph)*0.05; b.m.rotation.x=Math.cos(t*0.9+b.ph)*0.04; } } });

/* 🎋 체험: 대나무 숲 — 줄기를 눌러 음을 내고 바람에 흔들림 */
function openBamboo(){ var E=window.EXP; if(!E||E.active||!E.ov6) return; E.active={id:'bamboo'}; try{ joy.active=false; joy.dx=joy.dy=0; }catch(er){}
  var S=E.ov6('🎋 대나무 숲 — 줄기를 눌러 소리를 내요 (바람이 불면 함께 흔들려요)','#cfe8c0',function(){ E.active=null; }), g=S.g, N=9, sw=[], tones=[261.6,293.7,329.6,392,440,523.3,587.3,659.3,784];
  for(var i=0;i<N;i++) sw.push(0);
  S.ptr.down=function(x){ var i=Math.floor((x-S.W*0.06)/(S.W*0.88/N)); if(i>=0&&i<N){ sw[i]=1; E.tone6(tones[i],1.2,'triangle',0.3); E.tone6(tones[i]*2,0.8,'sine',0.08); } };
  S.loop(function(dt,t){ var W=S.W,H=S.H; var sk=g.createLinearGradient(0,0,0,H); sk.addColorStop(0,'#e8f6d8'); sk.addColorStop(1,'#9ac880'); g.fillStyle=sk; g.fillRect(0,0,W,H);
    var wind=Math.sin(t*0.6)*0.5+0.5; for(var i=0;i<N;i++){ sw[i]=Math.max(0,sw[i]-dt*0.8); var x=W*0.06+(i+0.5)*(W*0.88/N), sway=Math.sin(t*1.3+i)*0.03*(0.5+wind)+sw[i]*Math.sin(t*14)*0.05, h=H*(0.7+0.1*((i*37)%3)/3); g.save(); g.translate(x,H); g.rotate(sway); g.fillStyle=i%2?'#5a9a46':'#6aaa52'; g.fillRect(-W*0.02,-h,W*0.04,h); g.fillStyle='#3a7a30'; for(var k=1;k<5;k++) g.fillRect(-W*0.024,-h*k/5,W*0.048,5); g.fillStyle='#8ac868'; g.beginPath(); g.ellipse(W*0.04,-h+10,W*0.05,10,0.4,0,6.3); g.ellipse(-W*0.04,-h+30,W*0.05,10,-0.4,0,6.3); g.fill(); if(sw[i]>0){ g.strokeStyle='rgba(255,255,255,'+sw[i]+')'; g.lineWidth=3; g.beginPath(); g.arc(0,-h*0.5,W*0.04+(1-sw[i])*30,0,6.3); g.stroke(); } g.restore(); }
    S.text('줄기를 눌러 연주해 보세요 · 바람 '+(wind>0.6?'세요 💨':'살랑 🍃'),W/2,H*0.1,Math.min(18,W/20),'#2a4a20'); }); }
})();
