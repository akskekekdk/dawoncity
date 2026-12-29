/* bgm.js — 🎵 공간별 BGM (동물의 숲식): 마을은 시간대(아침·낮·저녁·밤)·날씨(비·눈)별 곡, 호수·항구·오동도·산·캠핑장·상점·박물관·실내·탈것마다 다른 곡.
 *  WebAudio 로 실시간 작곡/연주(외부 음원 없음). 정시 종소리, 구역 이동 시 크로스페이드, 수첩폰(🎒)에서 곡 직접 선택·볼륨 조절.
 */
(function(){
'use strict';
if(!window.T2) return;
var T2=window.T2, AC=null, bus=null, wet=null, cur=null, timer=null, lastZone='', lastChime=-1;
function S(){ var D=T2.data(); var a=D.ac=D.ac||{}; a.bgm=a.bgm||{vol:0.55,mode:'auto',chime:1,amb:1}; return a.bgm; }
function mtof(m){ return 440*Math.pow(2,(m-69)/12); }
function rng(seed){ var a=seed>>>0; return function(){ a|=0; a=a+0x6D2B79F5|0; var t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

/* ─── 음계·화음 ─── */
var SC={hira:[0,1,5,7,8],mixo:[0,2,4,5,7,9,10],blues:[0,3,5,6,7,10],major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],pent:[0,2,4,7,9],mpent:[0,3,5,7,10],lyd:[0,2,4,6,7,9,11],dor:[0,2,3,5,7,9,10]};
var CH={maj:[0,4,7],min:[0,3,7],maj7:[0,4,7,11],min7:[0,3,7,10],dom7:[0,4,7,10],sus:[0,5,7],add9:[0,4,7,14]};

/* ─── 곡 설계도 ─── (bar: 한 마디의 16분음표 수, prog: [근음 반음, 화음])
   lead/comp/bass/perc: 악기·반주 방식 */
var TR={
 morning:{n:'🌅 아침 산책',bpm:84,bar:16,key:60,sc:'major',prog:[[0,'maj7'],[7,'maj'],[9,'min7'],[5,'maj7'],[0,'maj'],[7,'sus'],[5,'maj7'],[7,'dom7']],lead:'bell',comp:'arp',bass:1,perc:'shaker',dens:0.55,seed:11},
 day:{n:'☀️ 낮의 마을',bpm:96,bar:16,key:60,sc:'major',prog:[[0,'maj'],[9,'min'],[5,'maj'],[7,'dom7'],[0,'maj7'],[4,'min7'],[5,'maj7'],[7,'sus']],lead:'piano',comp:'bossa',bass:1,perc:'shaker',dens:0.62,seed:23},
 evening:{n:'🌇 노을 지는 마을',bpm:72,bar:16,key:58,sc:'major',prog:[[0,'maj7'],[2,'min7'],[4,'min7'],[5,'maj7'],[0,'add9'],[9,'min7'],[2,'min7'],[7,'dom7']],lead:'guitar',comp:'arp',bass:1,perc:'none',dens:0.5,seed:37},
 night:{n:'🌙 별 헤는 밤',bpm:58,bar:12,key:57,sc:'pent',prog:[[0,'min7'],[5,'maj7'],[7,'sus'],[0,'min7'],[3,'maj7'],[5,'maj7'],[7,'sus'],[0,'min']],lead:'music',comp:'music',bass:0,perc:'none',dens:0.42,seed:41},
 rain:{n:'🌧️ 비 오는 날',bpm:66,bar:16,key:63,sc:'lyd',prog:[[0,'maj7'],[2,'dom7'],[7,'maj7'],[9,'min7'],[0,'maj7'],[5,'maj7'],[7,'sus'],[2,'dom7']],lead:'piano',comp:'block',bass:1,perc:'none',dens:0.38,seed:53,dull:1},
 snow:{n:'❄️ 눈 내리는 마을',bpm:62,bar:12,key:67,sc:'major',prog:[[0,'maj'],[7,'maj'],[9,'min'],[5,'maj'],[0,'maj'],[5,'maj'],[7,'sus'],[0,'maj']],lead:'music',comp:'music',bass:0,perc:'none',dens:0.5,seed:67},
 lake:{n:'🦢 동탄호수 왈츠',bpm:92,bar:12,key:62,sc:'major',prog:[[0,'maj'],[7,'maj'],[9,'min7'],[5,'maj7'],[0,'maj'],[2,'min7'],[7,'dom7'],[0,'maj']],lead:'piano',comp:'waltz',bass:1,perc:'none',dens:0.6,seed:71},
 port:{n:'⚓ 여수 밤바다 항구',bpm:104,bar:12,key:57,sc:'dor',prog:[[0,'min7'],[5,'maj'],[10,'maj'],[7,'min7'],[0,'min7'],[3,'maj'],[10,'maj'],[7,'dom7']],lead:'accordion',comp:'sway',bass:1,perc:'shaker',dens:0.6,seed:83},
 odongdo:{n:'🌺 동백꽃 섬',bpm:64,bar:16,key:62,sc:'pent',prog:[[0,'sus'],[5,'maj7'],[7,'sus'],[0,'add9'],[2,'min7'],[5,'maj7'],[7,'sus'],[0,'maj7']],lead:'koto',comp:'music',bass:0,perc:'none',dens:0.5,seed:97},
 mountain:{n:'⛰️ 운해정 산바람',bpm:56,bar:16,key:57,sc:'pent',prog:[[0,'sus'],[7,'sus'],[5,'maj7'],[0,'add9']],lead:'koto',comp:'pad',bass:0,perc:'none',dens:0.34,seed:101},
 camp:{n:'🔥 캠프파이어',bpm:86,bar:16,key:55,sc:'major',prog:[[0,'maj'],[5,'maj'],[7,'maj'],[0,'maj'],[0,'maj'],[9,'min'],[5,'maj'],[7,'dom7']],lead:'guitar',comp:'arp',bass:1,perc:'none',dens:0.5,seed:113,crackle:1},
 shop:{n:'🔔 너굴 상점',bpm:112,bar:16,key:60,sc:'major',prog:[[0,'maj7'],[9,'min7'],[2,'min7'],[7,'dom7'],[0,'maj7'],[5,'maj7'],[2,'min7'],[7,'dom7']],lead:'piano',comp:'bossa',bass:1,perc:'shaker',dens:0.66,seed:127,swing:1},
 museum:{n:'🦉 부엉 박물관',bpm:60,bar:12,key:57,sc:'mpent',prog:[[0,'min7'],[3,'maj7'],[5,'min7'],[7,'dom7'],[0,'min7'],[8,'maj7'],[5,'min7'],[7,'sus']],lead:'music',comp:'pad',bass:0,perc:'none',dens:0.4,seed:131},
 indoor:{n:'🏠 아늑한 방',bpm:88,bar:16,key:53,sc:'major',prog:[[0,'maj7'],[9,'min7'],[2,'min7'],[7,'dom7'],[0,'maj7'],[5,'maj7'],[4,'min7'],[9,'dom7']],lead:'piano',comp:'bossa',bass:1,perc:'none',dens:0.5,seed:149},
 office:{n:'💻 야근 로파이',bpm:76,bar:16,key:48,sc:'minor',prog:[[0,'min7'],[8,'maj7'],[5,'min7'],[7,'dom7'],[0,'min7'],[3,'maj7'],[8,'maj7'],[7,'dom7']],lead:'piano',comp:'block',bass:1,perc:'shaker',dens:0.4,seed:157,dull:1},
 travel:{n:'✈️ 설레는 여행',bpm:122,bar:16,key:62,sc:'major',prog:[[0,'maj'],[7,'maj'],[9,'min'],[5,'maj'],[0,'maj'],[7,'maj'],[5,'maj'],[7,'dom7']],lead:'bell',comp:'arp',bass:1,perc:'shaker',dens:0.7,seed:163}
};
T2.BGM_TRACKS=TR;

/* 타악 무늬: [자리, 소리, 세기] */
function every(n,step,i,f){ var r=[]; for(var k=0;k<n;k+=step) r.push([k,i,f(k)]); return r; }
var PERC={
 drums:function(n,b){ return every(n,2,'hat',function(k){ return k%4?.2:.32; }).concat(n===16?[[0,'kick',.8],[7,'kick',.4],[8,'kick',.65],[4,'snare',.5],[12,'snare',.55]]:[[0,'kick',.75],[6,'snare',.5]],b%4===3?[[n-2,'snare',.3],[n-1,'snare',.38]]:[]); },
 soft:function(n){ return every(n,2,'hat',function(k){ return k%4?.1:.18; }).concat([[0,'kick',.35],[n/2,'rim',.28]]); },
 brush:function(n){ return n===16?[[0,'hat',.25],[4,'brush',.4],[7,'hat',.16],[8,'hat',.25],[12,'brush',.42],[15,'hat',.16],[0,'kick',.25]]:[[0,'kick',.3],[4,'brush',.35],[8,'brush',.3]]; },
 four:function(n){ var r=every(n,4,'kick',function(){ return .72; }); for(var k=2;k<n;k+=4) r.push([k,'hat',.38]); return r.concat([[4,'clap',.35],[12,'clap',.35]].filter(function(q){ return q[0]<n; })); },
 march:function(n){ return [[0,'kick',.7],[n/2,'kick',.6]].concat(every(n,2,'snare',function(k){ return k%4===0?.2:.36; }),[[n-1,'snare',.25]]); },
 conga:function(n){ return [[0,'kick',.4],[3,'conga',.45],[6,'conga',.35],[8,'rim',.3],[10,'conga',.5],[11,'conga',.32],[14,'conga',.4]].filter(function(q){ return q[0]<n; }).concat(every(n,2,'shk',function(k){ return k%4?.14:.28; })); },
 jang:function(n,b){ /* 장구: 덩 · 덕 · 쿵 · 더러러 */ return n===12?[[0,'deong',.75],[4,'deok',.4],[6,'kung',.55],[8,'deok',.45],[10,'deok',.25]].concat(b%2?[[11,'deok',.2]]:[]):[[0,'deong',.7],[6,'deok',.4],[8,'kung',.55],[12,'deok',.42],[14,'deok',.24]]; },
 chip:function(n){ return every(n,2,'hat',function(k){ return k%4?.24:.12; }).concat([[0,'kick',.55],[8,'kick',.5],[4,'snare',.34],[12,'snare',.36]].filter(function(q){ return q[0]<n; })); }
};
/* ─── 작곡: 곡 설계도 → 이벤트 목록 ─── */
function compose(sp,vr){ vr=vr||{};
  var MO={}, lead=vr.lead||sp.lead, R=rng(sp.seed+(vr.seed||0)*7919), bar=sp.bar, sc=SC[sp.sc], bars=sp.prog.length, ev=[], prev=0;
  var RH16=[[0,3,6,8,11,14],[0,4,6,8,12],[0,2,4,8,10,12],[0,3,8,10],[0,6,8,14],[0,4,8,12]], RH12=[[0,4,6,8],[0,3,6,9],[0,4,8],[0,2,4,6,8,10],[0,6,9]];
  function lvl(deg){ var o=Math.floor(deg/sc.length), i=((deg%sc.length)+sc.length)%sc.length; return sp.key+12+o*12+sc[i]; }
  prev=sc.length*0+2;
  for(var b=0;b<bars;b++){
    var ch=sp.prog[b], root=sp.key+ch[0]-12, tones=CH[ch[1]], o=b*bar;
    // 베이스
    if(sp.bass===2&&!vr.thin){ /* 걷는 베이스 */ var wk=[0,tones[1],tones[2],tones[1]+(b%2?2:-1)]; for(var w0=0;w0<bar/4;w0++) ev.push({s:o+w0*4,m:root+wk[w0%4]-(root>52?12:0),d:3,v:.62,i:'bass'}); }
    else if(sp.bass===3&&!vr.thin){ /* 8분 베이스 */ for(var w1=0;w1<bar;w1+=2) ev.push({s:o+w1,m:root-(root>47?12:0)+(w1%8===6?12:0),d:1.6,v:w1%4?.45:.62,i:'bass'}); }
    else if(sp.bass&&sp.bass<2){ ev.push({s:o,m:root-12+(root-12<28?12:0),d:bar>12?6:5,v:0.9,i:'bass'}); if(bar===16){ ev.push({s:o+8,m:root-12+7+(root+7<40?0:0),d:4,v:0.6,i:'bass'}); ev.push({s:o+12,m:root-12+7,d:3,v:0.4,i:'bass'}); } else if(sp.comp==='sway') ev.push({s:o+6,m:root-12+7,d:5,v:0.7,i:'bass'}); }
    // 반주
    var c=sp.comp, ct=tones.map(function(t){ return root+12+t; });
    if(c==='arp'){ for(var k=0;k<bar;k+=2){ var q=ct[(k/2)%ct.length]+(((k/2)%4>=ct.length)?12:0); ev.push({s:o+k,m:q,d:3,v:0.34+(k%8===0?0.12:0),i:'pluck'}); } }
    else if(c==='block'){ ct.forEach(function(t){ ev.push({s:o,m:t,d:bar-2,v:0.22,i:'pad'}); }); ev.push({s:o+8,m:ct[2],d:4,v:0.2,i:'pluck'}); }
    else if(c==='waltz'){ [4,8].forEach(function(k){ ct.forEach(function(t,j){ ev.push({s:o+k,m:t,d:3,v:0.25-j*0.02,i:'pluck'}); }); }); }
    else if(c==='sway'){ for(var k2=0;k2<bar;k2+=2) ev.push({s:o+k2,m:ct[(k2/2)%ct.length]+(k2%6===0?0:12),d:2,v:0.22+(k2%6===0?0.1:0),i:'pluck'}); }
    else if(c==='bossa'){ [0,3,6,10,12].forEach(function(k,j){ ct.slice(0,3).forEach(function(t,jj){ ev.push({s:o+k,m:t+(jj===0?0:0),d:2,v:0.2,i:'pluck'}); }); }); }
    else if(c==='music'){ for(var k3=0;k3<bar;k3+=4) ev.push({s:o+k3,m:ct[(k3/4)%ct.length]+12*((k3/4)%3===2?1:0),d:6,v:0.3,i:'music'}); }
    else if(c==='pad'){ ct.forEach(function(t){ ev.push({s:o,m:t-12,d:bar,v:0.2,i:'pad'}); }); }
    else if(c==='strum'){ (bar===16?[0,4,6,10,12,14]:[0,4,6,10]).forEach(function(k,j){ ct.forEach(function(t,jj){ ev.push({s:o+k+jj*.12,m:t+12,d:2,v:j%2?.14:.2,i:sp.ci||'uke'}); }); }); }
    else if(c==='stab'){ (bar===16?[2,6,10,14]:[2,6,10]).forEach(function(k){ ct.forEach(function(t){ ev.push({s:o+k,m:t+12,d:1.2,v:.15,i:sp.ci||'synth'}); }); }); }
    else if(c==='jazz'){ (b%2?[2,8]:[0,6,14]).forEach(function(k){ if(k<bar) ct.slice(1).concat(ct[0]+14).forEach(function(t){ ev.push({s:o+k,m:t,d:3,v:.17,i:sp.ci||'epiano'}); }); }); }
    else if(c==='roll'){ [0,2,3,4,6,7,8,10,11,12,14,15].forEach(function(k,j){ if(k<bar) ev.push({s:o+k,m:ct[[0,2,1,2][j%4]%ct.length]+12,d:2,v:.2+(k%4?0:.08),i:sp.ci||'guitar'}); }); }
    else if(c==='str'){ ct.forEach(function(t,j){ ev.push({s:o,m:t+(j?0:-12),d:bar,v:.6,i:sp.ci||'strings'}); }); }
    else if(c==='sanjo'){ (bar===12?[0,3,6,8]:[0,6,10,12]).forEach(function(k,j){ ev.push({s:o+k,m:ct[j%ct.length]-(j?0:12),d:4,v:j?.32:.5,i:'gaya'}); }); }
    // 타악(셰이커/브러시)
    var PC=vr.thin?null:PERC[vr.soft&&sp.perc!=='jang'&&sp.perc!=='none'?'soft':sp.perc]; if(PC) PC(bar,b).forEach(function(q){ ev.push({s:o+q[0],m:0,d:1,v:q[2],i:q[1]}); });
    if(sp.perc==='shaker'){ for(var k4=0;k4<bar;k4+=2) ev.push({s:o+k4,m:0,d:1,v:k4%(bar===12?6:4)===0?0.42:0.18,i:'shk'}); }
    // 멜로디: 박자 패턴 + 화음음/스케일음
    if(b%4===0||R()<0.3){ prev+=Math.floor(R()*3)-1; }
    var rh=(bar===16?RH16:RH12)[Math.floor(R()*(bar===16?RH16.length:RH12.length))]; if(b%4===2&&MO[b-2]) rh=MO[b-2]; else if(b>=4&&b%4<2&&MO[b-4]) rh=MO[b-4]; MO[b]=rh;   // 가락의 리듬을 되풀이해 귀에 남게
    var chordDeg=ct.map(function(t){ var d=0,best=99; for(var z=-8;z<16;z++){ var dd=Math.abs(lvl(z)-t); if(dd<best){ best=dd; d=z; } } return d; });
    rh.forEach(function(k,j){ if(R()>sp.dens*(vr.thin?.75:1)+(j===0?0.4:0)) return; var deg; if(R()<0.55) deg=chordDeg[Math.floor(R()*chordDeg.length)]; else deg=prev+(R()<0.5?-1:1)*(1+Math.floor(R()*2)); deg=Math.max(2,Math.min(sc.length+5,deg)); prev=deg; var nxt=rh[j+1]!=null?rh[j+1]:bar; ev.push({s:o+k,m:lvl(deg),d:Math.max(2,Math.min(8,nxt-k)),v:0.7+(k===0?0.15:0),i:lead,sw:k}); });
    if(b%4===3){ ev.push({s:o+(bar-4),m:lvl(chordDeg[0]),d:4,v:0.8,i:lead}); }
  }
  ev.sort(function(a,b){ return a.s-b.s; });
  return {ev:ev,total:bars*bar};
}

/* ─── 악기 ─── */
function env(g,t,a,peak,dur,rel){ g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002,peak),t+a); g.gain.exponentialRampToValueAtTime(0.0001,t+a+dur+(rel||0.1)); }
function osc(type,f,t,dur){ var o=AC.createOscillator(); o.type=type; o.frequency.value=f; o.start(t); o.stop(t+dur+0.05); return o; }
var NB=null; function noise(){ if(NB) return NB; NB=AC.createBuffer(1,AC.sampleRate*0.5,AC.sampleRate); var d=NB.getChannelData(0); for(var i=0;i<d.length;i++) d[i]=Math.random()*2-1; return NB; }
var VOICE={
 pluck:function(o,t,f,d,v,dst,dull){ var g=AC.createGain(), lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=dull?1100:2600; var x=osc('triangle',f,t,d+0.4); x.connect(g); g.connect(lp); lp.connect(dst); env(g,t,0.006,v*0.5,d*0.2+0.25,0.1); },
 piano:function(o,t,f,d,v,dst,dull){ var g=AC.createGain(), lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=dull?1300:3200; g.connect(lp); lp.connect(dst); [[1,'sine',1],[2,'sine',0.35],[3,'triangle',0.12]].forEach(function(p){ var x=osc(p[1],f*p[0],t,d+0.9), gg=AC.createGain(); gg.gain.value=p[2]; x.connect(gg); gg.connect(g); }); env(g,t,0.008,v*0.42,Math.max(0.4,d*0.35)+0.6,0.3); },
 bell:function(o,t,f,d,v,dst){ var g=AC.createGain(); g.connect(dst); [[1,1],[2.76,0.25],[5.4,0.1]].forEach(function(p){ var x=osc('sine',f*p[0],t,1.6), gg=AC.createGain(); gg.gain.value=p[1]; x.connect(gg); gg.connect(g); }); env(g,t,0.004,v*0.36,0.9,0.5); },
 music:function(o,t,f,d,v,dst){ var g=AC.createGain(); g.connect(dst); [[2,1],[6.02,0.18]].forEach(function(p){ var x=osc('sine',f*p[0]/2*2,t,1.5), gg=AC.createGain(); gg.gain.value=p[1]; x.connect(gg); gg.connect(g); }); env(g,t,0.003,v*0.3,0.8,0.5); },
 guitar:function(o,t,f,d,v,dst){ var g=AC.createGain(), lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.setValueAtTime(3000,t); lp.frequency.exponentialRampToValueAtTime(700,t+0.5); g.connect(lp); lp.connect(dst); var x=osc('sawtooth',f,t,1.2), x2=osc('triangle',f*2,t,1.2), g2=AC.createGain(); g2.gain.value=0.3; x.connect(g); x2.connect(g2); g2.connect(g); env(g,t,0.004,v*0.2,0.55,0.2); },
 koto:function(o,t,f,d,v,dst){ var g=AC.createGain(), lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=2200; g.connect(lp); lp.connect(dst); var x=osc('square',f,t,1.4), gg=AC.createGain(); gg.gain.value=0.35; x.connect(gg); gg.connect(g); var y=osc('sine',f*2,t,1.4); y.connect(g); env(g,t,0.003,v*0.26,0.6,0.35); },
 accordion:function(o,t,f,d,v,dst){ var g=AC.createGain(), lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=1700; g.connect(lp); lp.connect(dst); [0,6].forEach(function(c){ var x=osc('sawtooth',f,t,d+0.3); x.detune.value=c; var gg=AC.createGain(); gg.gain.value=0.5; x.connect(gg); gg.connect(g); }); var dur=Math.max(0.2,d); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v*0.14,t+0.06); g.gain.setValueAtTime(v*0.12,t+dur*0.85); g.gain.exponentialRampToValueAtTime(0.0001,t+dur+0.12); },
 bass:function(o,t,f,d,v,dst){ var g=AC.createGain(); g.connect(dst); var x=osc('sine',f,t,d+0.2); x.connect(g); var y=osc('triangle',f*2,t,d+0.2), gg=AC.createGain(); gg.gain.value=0.15; y.connect(gg); gg.connect(g); env(g,t,0.01,v*0.4,d*0.6,0.15); },
 pad:function(o,t,f,d,v,dst){ var g=AC.createGain(), lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=900; g.connect(lp); lp.connect(dst); [-7,7].forEach(function(c){ var x=osc('sawtooth',f,t,d+1.5); x.detune.value=c; x.connect(g); }); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v*0.05,t+Math.min(1.2,d*0.4)); g.gain.setValueAtTime(v*0.05,t+d*0.8); g.gain.exponentialRampToValueAtTime(0.0001,t+d+1.4); },
 shk:function(o,t,f,d,v,dst){ hiss(t,v*.1,'bandpass',6500,1.2,.05,dst); },
 _shk:function(o,t,f,d,v,dst){ var s=AC.createBufferSource(); s.buffer=noise(); var bp=AC.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=6500; bp.Q.value=1.2; var g=AC.createGain(); s.connect(bp); bp.connect(g); g.connect(dst); env(g,t,0.003,v*0.1,0.05,0.04); s.start(t); s.stop(t+0.2); }
};

function hiss(t,v,ty,fr,Q,dur,dst){ var s=AC.createBufferSource(); s.buffer=noise(); var b=AC.createBiquadFilter(); b.type=ty; b.frequency.value=fr; b.Q.value=Q; var g=AC.createGain(); s.connect(b); b.connect(g); g.connect(dst); env(g,t,.002,v,dur,.04); s.start(t,Math.random()*.2); s.stop(t+dur+.15); }
function drop(t,f0,f1,dur,v,dst,ty){ var o=AC.createOscillator(), g=AC.createGain(); o.type=ty||'sine'; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+dur*.6); o.connect(g); g.connect(dst); env(g,t,.003,v,dur*.6,dur*.4); o.start(t); o.stop(t+dur+.15); }
/* 길게 부는/켜는 소리: 떨림(비브라토) 포함 */
function sus(t,f,d,v,dst,parts,lpf,atk,vib,rate){ var g=AC.createGain(), lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=lpf; g.connect(lp); lp.connect(dst); var dur=Math.max(.18,d), lf=null, lg=null; if(vib){ lf=AC.createOscillator(); lf.frequency.value=rate||5.2; lg=AC.createGain(); lg.gain.setValueAtTime(0,t); lg.gain.linearRampToValueAtTime(vib,t+Math.min(.5,dur*.7)); lf.connect(lg); lf.start(t); lf.stop(t+dur+.4); } parts.forEach(function(p){ var x=osc(p[1],f*p[0],t,dur+.3), gg=AC.createGain(); gg.gain.value=p[2]; if(p[3]) x.detune.value=p[3]; if(lg) lg.connect(x.detune); x.connect(gg); gg.connect(g); }); g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(v,t+Math.min(atk,dur*.5)); g.gain.setValueAtTime(v*.85,t+dur*.8); g.gain.exponentialRampToValueAtTime(.0001,t+dur+.22); }
Object.assign(VOICE,{
 kick:function(o,t,f,d,v,dst){ drop(t,120,45,.22,v*.5,dst); }, snare:function(o,t,f,d,v,dst){ hiss(t,v*.2,'highpass',1600,.7,.09,dst); drop(t,210,150,.09,v*.12,dst,'triangle'); }, hat:function(o,t,f,d,v,dst){ hiss(t,v*.11,'highpass',7500,.8,.025,dst); }, rim:function(o,t,f,d,v,dst){ drop(t,1150,820,.05,v*.2,dst,'triangle'); }, clap:function(o,t,f,d,v,dst){ hiss(t,v*.2,'bandpass',1500,1,.07,dst); }, brush:function(o,t,f,d,v,dst){ hiss(t,v*.1,'bandpass',3600,.6,.14,dst); }, conga:function(o,t,f,d,v,dst){ drop(t,260+v*160,190,.16,v*.28,dst); },
 deong:function(o,t,f,d,v,dst){ drop(t,150,72,.34,v*.5,dst); hiss(t,v*.1,'bandpass',2400,1.2,.05,dst); }, kung:function(o,t,f,d,v,dst){ drop(t,125,66,.36,v*.5,dst); }, deok:function(o,t,f,d,v,dst){ hiss(t,v*.2,'bandpass',2500,2,.045,dst); drop(t,620,430,.06,v*.14,dst,'triangle'); },
 flute:function(o,t,f,d,v,dst){ sus(t,f,d,v*.2,dst,[[1,'sine',1],[2,'sine',.18],[3,'sine',.05]],3400,.06,9); hiss(t,v*.012,'bandpass',f*2,3,.06,dst); },
 daegeum:function(o,t,f,d,v,dst){ var g=v*.2; sus(t,f,d*1.15,g,dst,[[1,'sine',1],[2,'triangle',.3],[3,'sine',.14]],2600,.1,26,4.6); hiss(t,v*.03,'bandpass',f*2.5,2,.12,dst); },
 gaya:function(o,t,f,d,v,dst){ var g=AC.createGain(), lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.setValueAtTime(3600,t); lp.frequency.exponentialRampToValueAtTime(650,t+.6); g.connect(lp); lp.connect(dst); [[1,'triangle',1],[2,'sawtooth',.18]].forEach(function(p){ var x=osc(p[1],f*p[0],t,1.5), gg=AC.createGain(); gg.gain.value=p[2]; x.detune.setValueAtTime(-55,t); x.detune.linearRampToValueAtTime(8,t+.09); x.detune.linearRampToValueAtTime(0,t+.3); x.connect(gg); gg.connect(g); }); env(g,t,.003,v*.36,.8,.4); },
 strings:function(o,t,f,d,v,dst){ sus(t,f,d,v*.05,dst,[[1,'sawtooth',.6,-6],[1,'sawtooth',.6,6]],1900,.22,7); },
 violin:function(o,t,f,d,v,dst){ sus(t,f,d,v*.11,dst,[[1,'sawtooth',1],[2,'triangle',.2]],2700,.08,14,5.6); },
 organ:function(o,t,f,d,v,dst){ sus(t,f,d,v*.1,dst,[[1,'sine',1],[2,'sine',.6],[4,'sine',.3],[.5,'sine',.5]],4000,.04,0); },
 brass:function(o,t,f,d,v,dst){ sus(t,f,Math.min(d,.7),v*.12,dst,[[1,'sawtooth',1,-4],[1,'sawtooth',.6,5]],2000,.03,0); },
 harmonica:function(o,t,f,d,v,dst){ sus(t,f,d,v*.09,dst,[[1,'square',.8],[2,'sawtooth',.3]],2300,.05,18,6); },
 choir:function(o,t,f,d,v,dst){ sus(t,f,d,v*.13,dst,[[1,'triangle',1,-7],[1,'triangle',1,8],[2,'sine',.25]],1300,.2,12,4.8); },
 synth:function(o,t,f,d,v,dst){ var g=AC.createGain(), lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.Q.value=4; lp.frequency.setValueAtTime(3800,t); lp.frequency.exponentialRampToValueAtTime(800,t+.28); g.connect(lp); lp.connect(dst); [-8,8].forEach(function(c){ var x=osc('sawtooth',f,t,d+.4); x.detune.value=c; x.connect(g); }); env(g,t,.006,v*.11,d*.5+.12,.12); },
 chip:function(o,t,f,d,v,dst){ var g=AC.createGain(); g.connect(dst); var x=osc('square',f,t,d+.1); x.connect(g); env(g,t,.003,v*.085,Math.max(.08,d*.55),.03); },
 uke:function(o,t,f,d,v,dst){ var g=AC.createGain(), lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.setValueAtTime(4200,t); lp.frequency.exponentialRampToValueAtTime(1200,t+.22); g.connect(lp); lp.connect(dst); var x=osc('triangle',f,t,.7), y=osc('square',f,t,.7), y2=AC.createGain(); y2.gain.value=.16; x.connect(g); y.connect(y2); y2.connect(g); env(g,t,.003,v*.42,.26,.12); },
 epiano:function(o,t,f,d,v,dst){ var g=AC.createGain(); g.connect(dst); [[1,1],[2,.22],[7,.06]].forEach(function(p){ var x=osc('sine',f*p[0],t,d+1), gg=AC.createGain(); gg.gain.setValueAtTime(p[1],t); if(p[0]>2) gg.gain.exponentialRampToValueAtTime(.0005,t+.25); x.connect(gg); gg.connect(g); }); env(g,t,.006,v*.4,Math.max(.45,d*.6),.3); },
 vibra:function(o,t,f,d,v,dst){ var g=AC.createGain(), tr=AC.createGain(), lf=osc('sine',5,t,2), lg=AC.createGain(); lg.gain.value=.25; tr.gain.value=.75; lf.connect(lg); lg.connect(tr.gain); g.connect(tr); tr.connect(dst); [[1,1],[4,.16]].forEach(function(p){ var x=osc('sine',f*p[0],t,2), gg=AC.createGain(); gg.gain.value=p[1]; x.connect(gg); gg.connect(g); }); env(g,t,.004,v*.34,1.1,.5); },
 marimba:function(o,t,f,d,v,dst){ var g=AC.createGain(); g.connect(dst); [[1,1],[3.95,.22]].forEach(function(p){ var x=osc('sine',f*p[0],t,.6), gg=AC.createGain(); gg.gain.value=p[1]; x.connect(gg); gg.connect(g); }); env(g,t,.002,v*.5,.2,.14); }
});
/* ─── 재생기 ─── */
function ensure(){ if(AC) return true; try{ AC=new (window.AudioContext||window.webkitAudioContext)(); T2._bgctx=AC; bus=AC.createGain(); bus.gain.value=0; var comp=AC.createDynamicsCompressor(); bus.connect(comp); comp.connect(AC.destination);
  var conv=AC.createConvolver(), n=AC.sampleRate*1.4, buf=AC.createBuffer(2,n,AC.sampleRate); for(var c=0;c<2;c++){ var d=buf.getChannelData(c); for(var i=0;i<n;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6); } conv.buffer=buf; wet=AC.createGain(); wet.gain.value=0.22; bus.connect(conv); conv.connect(wet); wet.connect(comp); return true; }catch(e){ AC=null; return false; } }
/* 돌 때마다 가락을 새로 짓는다: 원곡 → 변주(다른 악기) → 조용한 대목 → 새 가락 … 그래서 오래 있어도 똑같이 되풀이되지 않는다 */
function vary(sp,n){ var k=n%4, v={seed:n, soft:T2.bgm&&T2.bgm.soft}; if(k===1&&sp.lead2) v.lead=sp.lead2; if(k===2) v.thin=1; if(k===3&&sp.lead2&&n%8===7) v.lead=sp.lead2; return v; }
function Player(id){ var sp=TR[id], n0=Math.floor(Date.now()/600000)%4*4, c=compose(sp,vary(sp,n0)); this.n0=n0; this.id=id; this.ev=c.ev; this.total=c.total; this.sd=60/(sp.bpm*(T2.bgm&&T2.bgm.soft?.94:1))/4;  this.sp=sp; this.g=AC.createGain(); this.g.gain.value=0.0001; this.g.connect(bus); this.g.gain.setTargetAtTime(1,AC.currentTime,0.5); this.t0=AC.currentTime+0.15; this.i=0; this.loop=0; this.dead=false;
  if(sp.crackle) this.crk=0; }
Player.prototype.tick=function(){ if(this.dead) return; var now=AC.currentTime, sp=this.sp; for(var guard=0;guard<80;guard++){ var e=this.ev[this.i]; var sw=(sp.swing&&(e.s%4===2))?this.sd*0.35:0; var t=this.t0+(this.loop*this.total+e.s)*this.sd+sw; if(t>now+0.4) break; if(t>=now-0.03){ var f=mtof(e.m); if(e.i==='shk') f=0; try{ VOICE[e.i](null,t,f,e.d*this.sd,e.v,this.g,sp.dull); }catch(x){} } this.i++; if(this.i>=this.ev.length){ this.i=0; this.loop++; this.ev=compose(sp,vary(sp,this.n0+this.loop)).ev; } }
  if(sp.crackle&&now>this.crk){ this.crk=now+0.12+Math.random()*0.35; try{ var s=AC.createBufferSource(); s.buffer=noise(); var hp=AC.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=3000; var gg=AC.createGain(); s.connect(hp); hp.connect(gg); gg.connect(this.g); env(gg,now,0.002,0.03+Math.random()*0.05,0.02,0.02); s.start(now,Math.random()*0.3); s.stop(now+0.1); }catch(x){} } };
Player.prototype.stop=function(){ var me=this; this.g.gain.setTargetAtTime(0.0001,AC.currentTime,0.35); setTimeout(function(){ me.dead=true; try{ me.g.disconnect(); }catch(e){} },2200); };
var bn=null, bnT=0;
function banner(txt){ if(!document.body) return; if(!bn){ bn=document.createElement('div'); bn.style.cssText='position:fixed;left:50%;top:128px;transform:translate(-50%,-14px);z-index:56;background:rgba(40,32,60,.82);color:#fff;border-radius:18px;padding:6px 16px;font:800 13px "Noto Sans KR",system-ui,sans-serif;opacity:0;transition:opacity .5s,transform .5s;pointer-events:none;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.3)'; document.body.appendChild(bn); }
  bn.id='bgmName'; bn.textContent='♪ '+txt; bn.style.opacity=1; bn.style.transform='translate(-50%,0)'; clearTimeout(bnT); bnT=setTimeout(function(){ bn.style.opacity=0; bn.style.transform='translate(-50%,-14px)'; },3800); }
var lastNote=0;
function play(id){ if(!ensure()) return; if(cur&&cur.id===id) return; if(cur) cur.stop(); cur=TR[id]?new Player(id):null; T2.bgmNow=id; var nw=Date.now(); if(cur&&nw-lastNote>8000&&T2.hub()&&AC.state==='running'){ lastNote=nw; banner(TR[id].n); } }
T2.bgm={compose:compose,vary:vary,voices:VOICE,PERC:PERC,play:play,tracks:TR,state:S,chime:function(){ chime(true); }};

/* 정시 종소리(웨스트민스터 풍 4음 + 시 수만큼 땡) */
function chime(force){ if(!AC||AC.state!=='running') return; var t=AC.currentTime+0.05, s=S(); if(!force&&!s.chime) return; [[76,0],[72,0.7],[74,1.4],[67,2.1]].forEach(function(n){ try{ VOICE.bell(null,t+n[1],mtof(n[0]),1,0.9,bus); }catch(e){} });
  var h=Math.floor(T2.hour())%12||12; for(var i=0;i<h&&i<12;i++){ try{ VOICE.bell(null,t+3.4+i*0.9,mtof(60),1,0.8,bus); }catch(e){} } }


/* ─── 환경음: 빗소리·바람·파도·새소리·귀뚜라미 ─── */
var AMB=null;
function ambInit(){ if(AMB) return; AMB={out:AC.createGain(),nx:0,nc:0}; AMB.out.gain.value=0; AMB.out.connect(AC.destination);
  var nb=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate), d=nb.getChannelData(0); for(var i=0;i<d.length;i++) d[i]=Math.random()*2-1;
  function layer(type,fr,q){ var sN=AC.createBufferSource(); sN.buffer=nb; sN.loop=true; var f=AC.createBiquadFilter(); f.type=type; f.frequency.value=fr; if(q) f.Q.value=q; var g=AC.createGain(); g.gain.value=0; sN.connect(f); f.connect(g); g.connect(AMB.out); sN.start(0,Math.random()*2); return g; }
  AMB.rain=layer('bandpass',4200,0.5); AMB.wind=layer('bandpass',480,0.7); AMB.wave=layer('lowpass',420);
  var lfo=AC.createOscillator(); lfo.frequency.value=0.13; var lg=AC.createGain(); lg.gain.value=0.05; lfo.connect(lg); lg.connect(AMB.wave.gain); lfo.start(); }
function chirp(t,base){ for(var k=0;k<2+Math.floor(Math.random()*3);k++){ var o=AC.createOscillator(), g=AC.createGain(), t0=t+k*0.13; o.type='sine'; o.frequency.setValueAtTime(base,t0); o.frequency.exponentialRampToValueAtTime(base*(1.25+Math.random()*0.2),t0+0.07); g.gain.setValueAtTime(0.0001,t0); g.gain.exponentialRampToValueAtTime(0.5,t0+0.015); g.gain.exponentialRampToValueAtTime(0.0001,t0+0.1); o.connect(g); g.connect(AMB.out); o.start(t0); o.stop(t0+0.12); } }
function cricket(t){ for(var k=0;k<4;k++){ var o=AC.createOscillator(), g=AC.createGain(), t0=t+k*0.085; o.type='sine'; o.frequency.value=4600; g.gain.setValueAtTime(0.0001,t0); g.gain.exponentialRampToValueAtTime(0.28,t0+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t0+0.06); o.connect(g); g.connect(AMB.out); o.start(t0); o.stop(t0+0.08); } }
function ambTick(z,on,s,hub){
  if(!AC) return; ambInit(); var now=AC.currentTime, w=window.WEATHER&&WEATHER.kind, rainy=(w==='rain'||w==='storm'), storm=w==='storm', h=T2.hour(), night=T2.night();
  var open=hub&&z!=='office', want=on&&s.amb!==0&&z!==null; AMB.out.gain.setTargetAtTime(want?Math.max(.0001,(s.av==null?.55:s.av)*0.7):0.0001,now,0.4);   /* 음악 크기와 따로: 음악을 꺼도 새·물결은 들린다 */
  var rv=rainy?(hub?(storm?0.22:0.13):0.04):0, E=T2.bgm.env||{}, wv=hub?(E.high?0.1:w==='snow'?0.05:0):0, wav=hub&&E.water?0.07:0;
  AMB.rain.gain.setTargetAtTime(rv,now,0.8); AMB.wind.gain.setTargetAtTime(wv*(0.75+0.25*Math.sin(now*0.5)),now,0.8); AMB.wave.gain.setTargetAtTime(wav,now,0.8);
  var calm=hub&&!rainy&&!E.busy;
  if(want&&calm&&h>=5&&h<18&&now>AMB.nx){ AMB.nx=now+2.5+Math.random()*6; chirp(now+0.05,2600+Math.random()*1800); }
  var sn=T2.season(); if(want&&hub&&!rainy&&night>0.45&&(sn==='summer'||sn==='autumn')&&!E.busy&&now>AMB.nc){ AMB.nc=now+1.1; cricket(now+0.05); } }

/* ─── 구역 판정 ─── */
var SH=null, MU=null; T2.bgmPlaces=function(a){ SH=a.shop; MU=a.museum; };
function zone(){ if(T2.bgm.zone) return T2.bgm.zone(SH,MU);   // js/bgm_world.js
  var hub=T2.hub(), md=''; try{ md=MODE; }catch(e){}
  if(!hub){ if(md==='xmas') return null; if(md.indexOf('dsr_')===0) return 'office'; if(/shop|market|store/.test(md)) return 'shop'; return 'indoor'; }
  try{ if(window.BOAT&&BOAT.riding) return 'port'; if((window.RIDE&&RIDE.riding)||(window.BALLOON&&BALLOON.riding)||(window.ACT&&ACT.riding)||(window.CABLE&&CABLE.riding)) return 'travel'; }catch(e){}
  var p=T2.player(), x=p.px, z=p.pz, h=T2.hour();
  if(T2.camp&&Math.hypot(x-T2.camp.x,z-T2.camp.z)<15) return 'camp';
  if(SH&&Math.hypot(x-SH.x,z-SH.z)<9) return 'shop';
  if(MU&&Math.hypot(x-MU.x,z-MU.z)<9) return 'museum';
  if(Math.hypot(x+34,z-214)<32) return 'mountain';
  if(Math.hypot(x-36,z-322)<24) return 'odongdo';
  if(x>=8&&z>=180) return 'port';
  if(x>=30&&z>=84&&z<=176) return 'lake';
  var w=window.WEATHER&&WEATHER.kind; if(w==='snow') return 'snow'; if(w==='rain'||w==='storm') return 'rain';
  return h>=5&&h<10?'morning':h>=10&&h<17?'day':h>=17&&h<20?'evening':'night';
}
function tick(){
  if(!ensure()) return; var s=S(), on=true; try{ on=soundOn!==false; }catch(e){}
  var z=zone();
  try{ if(typeof master!=='undefined'&&master&&master.gain){ if(z!==null) master.gain.value=0.0001; else if(master.gain.value<0.1) master.gain.value=0.42; } }catch(e){}   // 기존 크리스마스 곡은 크리스마스 방에서만
  var target=(on&&z!==null)?s.vol*0.8:0.0001; bus.gain.setTargetAtTime(target,AC.currentTime,0.25);
  if(AC.state==='suspended'&&on) AC.resume().catch(function(){});
  if(z==='hush'){ if(cur){ cur.stop(); cur=null; T2.bgmNow='hush'; } bus.gain.setTargetAtTime(.0001,AC.currentTime,.1); return; }   // 소리를 듣고 맞히는 게임
  if(z===null){ if(cur){ cur.stop(); cur=null; } return; }
  try{ ambTick(z,on,s,T2.hub()); }catch(e){}
  var id=(s.mode&&s.mode!=='auto'&&TR[s.mode])?s.mode:z; if(!cur||cur.id!==id) play(id);
  if(cur) cur.tick();
  var h=Math.floor(T2.hour()); if(lastChime!==h){ if(lastChime>=0&&T2.hub()&&on) chime(); lastChime=h; }
}
/* 시험용: 곡 하나를 오프라인으로 그려 크기를 돌려준다 */
T2.bgm._render=function(id,sec,n){ var keep=AC, kb=NB, sp=TR[id], c=compose(sp,vary(sp,n||0)), sd=60/sp.bpm/4, err=0; AC=new OfflineAudioContext(1,22050*sec,22050); NB=null; var g=AC.createGain(); g.connect(AC.destination); c.ev.forEach(function(e){ var t=.05+e.s*sd; if(t<sec) try{ VOICE[e.i](null,t,mtof(e.m),e.d*sd,e.v,g,sp.dull); }catch(x){ err++; T2.bgm._e=e.i+' '+x; } }); var A=AC; AC=keep; NB=kb; return A.startRendering().then(function(b){ var d=b.getChannelData(0), m=0, s=0, bad=0; for(var i=0;i<d.length;i++){ if(!isFinite(d[i])){ bad++; continue; } m=Math.max(m,Math.abs(d[i])); s+=d[i]*d[i]; } return {id:id,err:err,bad:bad,peak:+m.toFixed(2),rms:+Math.sqrt(s/d.length).toFixed(3),ev:c.ev.length,lead:c.ev.filter(function(e){ return e.sw!==undefined; }).length}; }); };
timer=setInterval(function(){ try{ tick(); }catch(e){} },120);
['pointerdown','touchstart','keydown'].forEach(function(ev){ window.addEventListener(ev,function(){ try{ ensure(); if(AC&&AC.state==='suspended') AC.resume(); }catch(e){} },{passive:true}); });
document.addEventListener('visibilitychange',function(){ try{ if(!AC) return; if(document.hidden) AC.suspend(); else AC.resume(); }catch(e){} });
})();
