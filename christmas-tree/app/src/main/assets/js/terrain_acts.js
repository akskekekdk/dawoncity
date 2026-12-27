/* terrain_acts.js — 🌍 지형에 맞는 야외 활동. 물가·해변에는 "🪨 물수제비 / 🏰 모래성", 탁 트인 언덕에는 "🪁 연날리기".
 *  월드를 훑어 (물에 닿은 마른 땅 / 높고 트인 언덕) 후보를 찾고, 건물·길·다른 상호작용 지점과 겹치지 않는 곳에만 놓는다.
 *  점수·보상 없음. 가까이 가면 "행동" 칩이 뜨고 눌러서 체험. */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL||!window.T2||!window.RIDE||!window.EXP||!window.EXP.ov6) return;
var G3=window.G3, COL=window.COL, T2=window.T2, EXP=window.EXP, ov=EXP.ov6, tone=EXP.tone6, thud=EXP.thud6;
function GHf(x,z){ return window.GH?window.GH(x,z):0; }
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function solid(x,z,r){ var q=COL.resolve(x,z,r||0.4); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.05; }
function nearWater(x,z,d){ for(var k=0;k<12;k++){ var a=k/12*PI*2; if(COL.inWater(x+Math.cos(a)*d,z+Math.sin(a)*d)) return true; } return false; }

/* ─────── 체험 1: 🪨 물수제비 ─────── */
function openSkip(){
  var S=ov('🪨 물수제비 — 두 번 눌러요: ① 던지는 각도(수평이 좋아요) ② 힘','#6aa8d8',function(){ EXP.active=null; }), g=S.g, phase=0, aVal=0.5, pVal=0.5, tt=0, stone=null, best=0, last=0, ripples=[], throws=0, msg='';
  function throwStone(){ var flat=1-Math.abs(aVal-0.35)*2.2; flat=clamp(flat,0,1); var pw=clamp(1-Math.abs(pVal-0.72)*2.4,0.1,1); var hops=Math.max(0,Math.round(flat*pw*9+(Math.random()-0.4)*2)); stone={t:0,hops:hops,x:0.14,spd:0.55+pVal*0.5,n:0}; throws++; tone(260,0.12,'triangle',0.2); }
  S.ptr.down=function(){ if(stone) return; if(phase===0){ phase=1; tone(500,0.06,'sine',0.15); } else if(phase===1){ phase=2; throwStone(); } };
  S.bar([['🔄 다시 던지기',function(){ if(!stone){ phase=0; msg=''; } }]]);
  S.loop(function(dt,t){ var W=S.W,H=S.H, wy=H*0.5; tt+=dt;
    var sk=g.createLinearGradient(0,0,0,wy); sk.addColorStop(0,'#8cc8f0'); sk.addColorStop(1,'#dff2ff'); g.fillStyle=sk; g.fillRect(0,0,W,wy);
    g.fillStyle='#8aa88a'; g.beginPath(); g.moveTo(0,wy); for(var x=0;x<=W;x+=30) g.lineTo(x,wy-H*0.06-Math.sin(x*0.013+1)*H*0.03); g.lineTo(W,wy); g.fill();
    var wg=g.createLinearGradient(0,wy,0,H); wg.addColorStop(0,'#5aa8d0'); wg.addColorStop(1,'#2a6a98'); g.fillStyle=wg; g.fillRect(0,wy,W,H-wy);
    g.strokeStyle='rgba(255,255,255,.25)'; g.lineWidth=2; for(var i=0;i<14;i++){ var yy=wy+10+i*(H-wy)/14; g.beginPath(); for(var x2=0;x2<=W;x2+=20) g.lineTo(x2,yy+Math.sin(x2*0.03+tt*1.5+i)*2); g.stroke(); }
    g.fillStyle='#c8b080'; g.fillRect(0,H*0.82,W*0.22,H*0.18); g.fillStyle='#e8d8a8'; g.beginPath(); g.ellipse(W*0.08,H*0.82,W*0.14,10,0,0,PI*2); g.fill();
    // 게이지
    var gx=W*0.2, gw=W*0.6, gy=H*0.9;
    if(phase<2&&!stone){ var v=(Math.sin(tt*(phase===0?2.2:2.8))+1)/2; if(phase===0) aVal=v; else pVal=v; g.fillStyle='rgba(0,0,0,.4)'; g.fillRect(gx,gy,gw,16); var sw=phase===0?[0.35,0.12]:[0.72,0.12]; g.fillStyle='#6ac060'; g.fillRect(gx+gw*(sw[0]-sw[1]),gy,gw*sw[1]*2,16); g.fillStyle='#fff'; g.fillRect(gx+gw*v-3,gy-4,6,24); S.text(phase===0?'각도 — 초록 구간에서 눌러요':'힘 — 초록 구간에서 눌러요',W/2,gy-14,Math.min(16,W/22)); }
    if(stone){ stone.t+=dt*stone.spd; var segs=Math.max(1,stone.hops), total=segs+1, u=stone.t/total, x3=W*(0.14+u*0.78), hopT=(stone.t%1), hi=Math.floor(stone.t), amp=H*0.16*Math.pow(0.62,Math.min(hi,8));
      var y3=(hi<stone.hops)?wy+H*0.18-Math.sin(hopT*PI)*amp:wy+H*0.18+Math.min(1,(stone.t-stone.hops))*20; if(hi>stone.n&&hi<=stone.hops){ stone.n=hi; ripples.push({x:x3,y:wy+H*0.18,l:0}); tone(380+hi*40,0.1,'sine',0.18); }
      if(hi>stone.hops){ y3=wy+H*0.18+(stone.t-stone.hops)*26; }
      g.fillStyle='#8a8a90'; g.beginPath(); g.ellipse(x3,y3,12,6,0,0,PI*2); g.fill();
      if(u>=1){ if(stone.hops>best) best=stone.hops; last=stone.hops; msg=stone.hops>=7?'🎉 '+stone.hops+'번! 물수제비 달인!':stone.hops>=4?'👏 '+stone.hops+'번 통통!':stone.hops>0?stone.hops+'번 — 조금만 더 납작하게':'풍덩… 😅'; ripples.push({x:x3,y:wy+H*0.18,l:0}); stone=null; phase=0; } }
    ripples=ripples.filter(function(r){ r.l+=dt; var a=1-r.l/1.4; if(a<=0) return false; g.strokeStyle='rgba(255,255,255,'+a*0.8+')'; g.lineWidth=2; g.beginPath(); g.ellipse(r.x,r.y,10+r.l*50,3+r.l*12,0,0,PI*2); g.stroke(); return true; });
    S.text('던진 횟수 '+throws+' · 최고 '+best+'번',W/2,H*0.12,Math.min(18,W/20),'#10304a'); if(msg) S.text(msg,W/2,H*0.2,Math.min(24,W/14),'#10304a','900'); });
}

/* ─────── 체험 2: 🏰 모래성 ─────── */
function openSand(){
  var S=ov('🏰 모래성 — 끌어서 모래를 쌓고, 장식을 골라 눌러 놓아요','#8ac8e8',function(){ EXP.active=null; }), g=S.g, N=60, h=[], deco=[], sel=null, drag=false, wave=-1;
  for(var i=0;i<N;i++) h.push(0);
  function geo(){ var W=S.W,H=S.H; return {x:W*0.08,w:W*0.84,base:H*0.78,maxH:H*0.34}; }
  function pile(x,y){ var G=geo(), c=(x-G.x)/G.w*N; if(c<0||c>=N) return; var tgt=clamp((G.base-y)/G.maxH,0,1); for(var d=-4;d<=4;d++){ var k=Math.round(c)+d; if(k<0||k>=N) continue; var w=Math.exp(-d*d/5); h[k]+=(Math.max(h[k],tgt)-h[k])*0.45*w; } }
  S.ptr.down=function(x,y){ if(sel){ var G=geo(), c=(x-G.x)/G.w*N, k=clamp(Math.round(c),0,N-1); if(x>G.x&&x<G.x+G.w){ deco.push({e:sel,x:x,y:G.base-h[k]*G.maxH+6}); tone(520,0.1,'triangle',0.18); } return; } drag=true; pile(x,y); tone(160,0.05,'triangle',0.05); };
  S.ptr.move=function(x,y){ if(drag) pile(x,y); }; S.ptr.up=function(){ drag=false; };
  var bar=[['⛏️ 모래 쌓기',function(){ sel=null; }]]; ['🚩','🏰','🐚','🦀','⭐','🪣'].forEach(function(e){ bar.push([e,function(){ sel=e; },'font-size:22px;padding:4px 12px']); }); bar.push(['🌊 파도',function(){ wave=0; tone(200,0.8,'sawtooth',0.05); }]); bar.push(['🧹 처음부터',function(){ for(var i=0;i<N;i++) h[i]=0; deco=[]; }]);
  S.bar(bar);
  S.loop(function(dt,t){ var W=S.W,H=S.H, G=geo();
    var sk=g.createLinearGradient(0,0,0,H*0.55); sk.addColorStop(0,'#78c0f0'); sk.addColorStop(1,'#e4f6ff'); g.fillStyle=sk; g.fillRect(0,0,W,H*0.55); g.fillStyle='#f6e8b8'; g.beginPath(); g.arc(W*0.84,H*0.16,26,0,PI*2); g.fill();
    var sea=H*0.5; g.fillStyle='#4aa8d0'; g.fillRect(0,sea,W,H*0.12); g.strokeStyle='rgba(255,255,255,.5)'; g.lineWidth=2; g.beginPath(); for(var x=0;x<=W;x+=16) g.lineTo(x,sea+H*0.12+Math.sin(x*0.04+t*2)*3); g.stroke();
    g.fillStyle='#ecd9a0'; g.fillRect(0,sea+H*0.12,W,H-sea); g.fillStyle='#e2cb8e'; g.fillRect(0,G.base+4,W,H);
    // 모래 더미
    g.fillStyle='#d8b878'; g.beginPath(); g.moveTo(G.x,G.base); for(var i2=0;i2<N;i2++){ g.lineTo(G.x+i2/(N-1)*G.w,G.base-h[i2]*G.maxH); } g.lineTo(G.x+G.w,G.base); g.fill(); g.strokeStyle='rgba(150,110,50,.4)'; g.lineWidth=2; g.beginPath(); for(var i3=0;i3<N;i3++){ var yy=G.base-h[i3]*G.maxH; if(i3===0) g.moveTo(G.x,yy); else g.lineTo(G.x+i3/(N-1)*G.w,yy); } g.stroke();
    deco.forEach(function(d){ g.font='34px "Noto Color Emoji",system-ui'; g.textAlign='center'; g.fillStyle='#fff'; g.fillText(d.e,d.x,d.y); });
    if(wave>=0){ wave+=dt/2.2; var wx=W*(1.1-wave*1.3); g.fillStyle='rgba(120,200,235,.75)'; g.beginPath(); g.moveTo(W,H); g.lineTo(W,G.base-30); for(var x3=W;x3>=Math.max(0,wx);x3-=14) g.lineTo(x3,G.base-30+Math.sin(x3*0.05+t*5)*6+(W-x3)*0.02); g.lineTo(Math.max(0,wx),H); g.fill();
      for(var k=0;k<N;k++){ var px=G.x+k/(N-1)*G.w; if(px>wx) h[k]*=Math.pow(0.35,dt*2); } if(wave>1.1){ wave=-1; deco=deco.filter(function(d){ return Math.random()<0.5; }); } }
    S.text(sel?'놓을 곳을 눌러요 · 선택: '+sel:'모래를 끌어서 높이 쌓아 보세요 · 파도가 오면 허물어져요',W/2,H*0.12,Math.min(16,W/22),'#10405a'); });
}

/* ─────── 체험 3: 🪁 연날리기 ─────── */
function openKite(){
  var S=ov('🪁 연날리기 — 화면을 끌어 연을 움직여요 (바람을 타면 높이 떠요)','#7ab8f0',function(){ EXP.active=null; }), g=S.g, kx=0.5, ky=0.55, vx=0, vy=0, tx=0.5, ty=0.5, wind=0.5, wt=0, tail=[], best=0, clouds=[];
  for(var i=0;i<6;i++) clouds.push({x:Math.random(),y:0.1+Math.random()*0.4,s:0.6+Math.random()});
  S.ptr.down=function(x,y){ tx=x/S.W; ty=y/S.H; }; S.ptr.move=function(x,y,e){ if(e.buttons||e.pressure>0) { tx=x/S.W; ty=y/S.H; } };
  S.loop(function(dt,t){ var W=S.W,H=S.H; wt+=dt; wind=0.5+Math.sin(wt*0.7)*0.3+Math.sin(wt*1.9)*0.15;
    kx+=((tx+Math.sin(t*1.3)*0.03*wind)-kx)*Math.min(1,dt*2.2); var lift=(wind-0.35)*0.18; ky+=(((ty)-ky)*1.6-lift*0.8)*dt; ky=clamp(ky,0.05,0.85);
    var sk=g.createLinearGradient(0,0,0,H); sk.addColorStop(0,'#5aa0e8'); sk.addColorStop(0.7,'#cfe8fa'); g.fillStyle=sk; g.fillRect(0,0,W,H);
    clouds.forEach(function(c){ c.x=(c.x+dt*0.01*wind*c.s+1.2)%1.4-0.2; g.fillStyle='rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(c.x*W,c.y*H,60*c.s,20*c.s,0,0,PI*2); g.ellipse(c.x*W+30*c.s,c.y*H-8*c.s,40*c.s,18*c.s,0,0,PI*2); g.fill(); });
    g.fillStyle='#6ab060'; g.beginPath(); g.moveTo(0,H); g.lineTo(0,H*0.86); for(var x=0;x<=W;x+=20) g.lineTo(x,H*0.86-Math.sin(x*0.01)*H*0.03); g.lineTo(W,H); g.fill();
    var X=kx*W, Y=ky*H, bx0=W*0.2, by0=H*0.9, ang=(Math.sin(t*2.1)*0.18+(X-W/2)/W*0.5)*(0.6+wind*0.6);
    g.strokeStyle='rgba(255,255,255,.8)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(bx0,by0); g.quadraticCurveTo((bx0+X)/2,(by0+Y)/2+60*(1-wind),X,Y); g.stroke();
    tail.unshift({x:X,y:Y+36}); if(tail.length>14) tail.pop(); g.lineWidth=3; for(var k=1;k<tail.length;k++){ g.strokeStyle=k%2?'#f0504a':'#f2c230'; g.beginPath(); g.moveTo(tail[k-1].x-Math.sin(k+t*6)*3*k*0.3,tail[k-1].y+(k-1)*8); g.lineTo(tail[k].x-Math.sin(k+1+t*6)*3*k*0.3,tail[k].y+k*8); g.stroke(); }
    g.save(); g.translate(X,Y); g.rotate(ang); g.fillStyle='#e8453a'; g.beginPath(); g.moveTo(0,-38); g.lineTo(26,0); g.lineTo(0,38); g.lineTo(-26,0); g.closePath(); g.fill(); g.fillStyle='#f4c430'; g.beginPath(); g.moveTo(0,-38); g.lineTo(26,0); g.lineTo(0,0); g.closePath(); g.fill(); g.fillStyle='#2a6ac8'; g.beginPath(); g.moveTo(0,38); g.lineTo(-26,0); g.lineTo(0,0); g.closePath(); g.fill(); g.strokeStyle='#4a2a10'; g.lineWidth=2; g.beginPath(); g.moveTo(0,-38); g.lineTo(0,38); g.moveTo(-26,0); g.lineTo(26,0); g.stroke(); g.restore();
    var alt=Math.round((0.9-ky)*80); if(alt>best) best=alt;
    g.fillStyle='#fff'; g.fillRect(bx0-8,by0-2,16,6); S.text('바람 '+(wind>0.7?'강함 💨':wind>0.4?'적당 🍃':'약함')+' · 고도 '+alt+' m · 최고 '+best+' m',W/2,H*0.12,Math.min(18,W/20),'#10304a'); });
}

/* ─────── 월드에 놓기 ─────── */
G3.register('terrain_acts',{ build:function(G){
  var root=new T.Group(); root.name='terrain_acts'; G.scene.add(root); this._r=root;
  var R=window.WORLD_RESERVE||[], B=window.BLD_REG||[], S=RIDE.stops;
  function busy(x,z,r){ for(var i=0;i<R.length;i++){ var q=R[i]; if(Math.hypot(x-q[0],z-q[1])<r+q[2]) return true; } for(i=0;i<B.length;i++){ var b=B[i]; if(isFinite(b.hw)&&Math.abs(x-b.x)<r+b.hw+2.5&&Math.abs(z-b.z)<r+b.hd+2.5) return true; } for(i=0;i<S.length;i++){ if(Math.hypot(x-S[i].x,z-S[i].z)<r+3) return true; } return false; }
  function clear(x,z){ if(COL.inWater(x,z)||solid(x,z,0.6)||busy(x,z,2.2)) return false; for(var k=0;k<8;k++){ var a=k/8*PI*2; if(solid(x+Math.cos(a)*1.6,z+Math.sin(a)*1.6,0.4)) return false; } return true; }
  var TW=G.state().TOWN, X0=Math.max(-280,TW.minX+6), X1=Math.min(280,TW.maxX-6), Z0=4, Z1=Math.min(1100,TW.maxZ-6);
  var shores=[], hills=[];
  for(var z=Z0;z<=Z1;z+=5) for(var x=X0;x<=X1;x+=5){ var jx=x+(T2.hash(x*7+z*13)-0.5)*3, jz=z+(T2.hash(x*11+z*5)-0.5)*3; if(COL.inWater(jx,jz)) continue;
    var gh=GHf(jx,jz); if(nearWater(jx,jz,2.6)&&gh<0.8) shores.push([jx,jz,T2.hash(jx*3+jz*17)]); else if(gh>2.6&&!nearWater(jx,jz,6)) hills.push([jx,jz,gh,T2.hash(jx*5+jz*3)]); }
  shores.sort(function(a,b){ return a[2]-b[2]; }); hills.sort(function(a,b){ return b[2]-a[2]+(b[3]-a[3])*0.8; });
  var placed=[], nSkip=0, nSand=0, nKite=0;
  function far(x,z,d){ return placed.every(function(p){ return Math.hypot(x-p[0],z-p[1])>d; }); }
  function mat(c){ return G.mat(c); }
  function addProp(kind,x,z){ var gy=GHf(x,z), g=new T.Group(); g.position.set(x,gy,z); root.add(g);
    var ring=new T.Mesh(new T.CylinderGeometry(1.6,1.6,0.05,24),G.mat(kind==='kite'?0xf2c230:0x6ac0e8,{transparent:true,opacity:0.5})); ring.position.y=0.04; g.add(ring);
    function m(geo,c,px,py,pz){ var o=new T.Mesh(geo,mat(c)); o.position.set(px,py,pz); g.add(o); return o; }
    if(kind==='skip'){ for(var i=0;i<5;i++) m(new T.SphereGeometry(0.16+i%2*0.05,8,6),0x9a9aa2,Math.cos(i*1.3)*0.5,0.12,Math.sin(i*1.3)*0.5).scale.y=0.45; m(new T.BoxGeometry(0.1,1.1,0.1),0x8a6a44,0,0.55,-1.1); m(new T.BoxGeometry(0.7,0.4,0.06),0x6ab0d8,0,1.1,-1.1); }
    else if(kind==='sand'){ m(new T.ConeGeometry(0.7,0.7,10),0xd8b878,0,0.35,0); m(new T.CylinderGeometry(0.22,0.18,0.3,10),0xe85a4a,0.9,0.15,0.3); m(new T.CylinderGeometry(0.03,0.03,1.0,6),0x8a6a44,-0.9,0.5,0.3); m(new T.ConeGeometry(0.35,0.3,4),0xe8453a,-0.9,1.0,0.3).rotation.y=0.8; }
    else { m(new T.CylinderGeometry(0.05,0.05,1.5,6),0x8a6a44,0,0.75,0); var k=m(new T.ConeGeometry(0.45,0.8,4),0xe8453a,0,1.8,0); k.rotation.y=PI/4; m(new T.BoxGeometry(0.9,0.06,0.5),0xf2c230,0.7,0.1,0.3); }
    var lbl=kind==='skip'?'물수제비':kind==='sand'?'모래성':'연날리기'; try{ T2.plate(g,(kind==='skip'?'🪨 ':kind==='sand'?'🏰 ':'🪁 ')+lbl,kind==='kite'?'바람이 좋은 언덕':'물가 놀이터','#3a7ab0',1.9,0.46,0,2.3,0,PI); }catch(e){}
    return g; }
  function reg(kind,x,z){ var lab=kind==='skip'?'🪨 물수제비 던지기':kind==='sand'?'🏰 모래성 쌓기':'🪁 연날리기'; var pg=addProp(kind,x,z); placed.push([x,z]); try{ T2.reserve(x,z,2.4); }catch(e){}
    T2.spot({id:'ta_'+kind+'_'+Math.round(x)+'_'+Math.round(z),x:x,z:z,r:2.4,prop:pg,label:lab,act:function(){ if(EXP.active) return; EXP.active={id:'terrain'}; try{ joy.active=false; joy.dx=joy.dy=0; }catch(e){} (kind==='skip'?openSkip:kind==='sand'?openSand:openKite)(); }}); }
  var SK=26, SA=26, KT=18;
  for(var i=0;i<shores.length&&(nSkip<SK||nSand<SA);i++){ var s=shores[i]; if(!far(s[0],s[1],42)) continue; if(!clear(s[0],s[1])) continue; if((nSkip<=nSand&&nSkip<SK)||nSand>=SA){ reg('skip',s[0],s[1]); nSkip++; } else { reg('sand',s[0],s[1]); nSand++; } }
  for(var j=0;j<hills.length&&nKite<KT;j++){ var h=hills[j]; if(!far(h[0],h[1],70)) continue; if(!clear(h[0],h[1])) continue; reg('kite',h[0],h[1]); nKite++; }
  window.__terrainActs={skip:nSkip,sand:nSand,kite:nKite,shoreCands:shores.length,hillCands:hills.length};
}, update:function(dt,G){ if(this._r) this._r.visible=G.state().MODE==='hub'; } });
})();
