/* roadbridge.js — 🌉 하천이 끊어 놓은 도로를 다리로 잇는다.
 *  citynet.js 가 도로 계획(plans)을 다 세운 뒤, 그리기 직전에 부른다: 마주 보는 두 끝은 곡선 다리로 잇고(폭이 같으면 한 도로로 합침),
 *  짝이 없으면 건너편 도로 옆구리에 T자로 붙인다. 이후 차선·인도·난간·교통 연결은 보통 도로와 똑같이 처리된다.
 *  window.ROADBRIDGE: {n,merged,tee,skip,list}
 */
(function(){
'use strict';
var RB=window.ROADBRIDGE={n:0,merged:0,tee:0,skip:0,list:[]};
RB.link=function(plans,half,SW){ var COL=window.COL; if(!COL) return plans;
  /* 끝이 옆이나 뒤로 꺾인 갈고리·건너뛴 끝점은 톱니와 떠 있는 차선을 만든다 → 끝점을 버리고, 그래서 남는 짧은 외톨이는 없앤다 */
  RB.hook=[]; plans.forEach(function(pl){ var P=pl.P, cut=0; for(var e=0;e<2;e++){ var g=0; while(P.length>3&&g++<4){ var a=P[0], b=P[1], c=P[2], h1=Math.atan2(b[0]-a[0],b[1]-a[1]), h2=Math.atan2(c[0]-b[0],c[1]-b[1]), d=Math.abs(h2-h1); if(d>Math.PI) d=Math.PI*2-d; if(d<.95&&Math.hypot(b[0]-a[0],b[1]-a[1])<8) break; P=P.slice(1); cut++; } P=P.slice().reverse(); } if(cut){ RB.hook.push([Math.round(pl.P[0][0]),Math.round(pl.P[0][1]),pl.P.length,cut]); pl.P=P; if(P.length<7) pl.drop=1; } });
  plans=plans.filter(function(pl){ return !pl.drop; });
  function wet(x,z){ return COL.inWater(x,z); } function carved(x,z){ return !!(window.RIVER&&RIVER.inWater&&RIVER.inWater(x,z)); }
  function ends(){ var E=[]; plans.forEach(function(pl){ var P=pl.P, n=P.length; if(n<5) return; [[0,Math.min(3,n-1)],[n-1,Math.max(0,n-4)]].forEach(function(q,k){ var a=P[q[0]], b=P[q[1]], l=Math.hypot(a[0]-b[0],a[1]-b[1])||1, e={pl:pl,k:k,x:a[0],z:a[1],dx:(a[0]-b[0])/l,dz:(a[1]-b[1])/l,w:half(pl.L.k)}, w=0; for(var s=0;s<=9;s+=1.5) if(wet(e.x+e.dx*s,e.z+e.dz*s)) w=1; if(w) E.push(e); }); }); return E; }
  /* 두 끝을 잇는 3차 곡선(약 3m 간격) */
  function curve(e,fx,fz,tx,tz){ var d=Math.hypot(fx-e.x,fz-e.z), h=d*.36, n=Math.max(3,Math.round(d/3)), o=[]; for(var i=0;i<=n;i++){ var t=i/n, u=1-t, a=u*u*u, b=3*u*u*t, c=3*u*t*t, g=t*t*t; o.push([a*e.x+b*(e.x+e.dx*h)+c*(fx+tx*h)+g*fx,a*e.z+b*(e.z+e.dz*h)+c*(fz+tz*h)+g*fz]); } return o; }
  /* 자리 검사: 건물·난간 등에 닿거나, 다른 도로와 비스듬히 겹치거나, 물길을 따라 길게 눕는 다리는 놓지 않는다 */
  function okPath(P,w,own,isTee){ var n=P.length, wn=0; for(var i=0;i<n;i++){ var a=P[Math.max(0,i-1)], b=P[Math.min(n-1,i+1)], tx=b[0]-a[0], tz=b[1]-a[1], l=Math.hypot(tx,tz)||1, x=P[i][0], z=P[i][1]; if(z<10||z>1046||x<-284||x>290) return 'edge'; if(wet(x,z)) wn++;
      for(var f=-1;f<=1;f+=.5){ var X=x-tz/l*(w+.4)*f, Z=z+tx/l*(w+.4)*f; if(carved(X,Z)) return 'river'; var q=COL.resolve(X,Z,.5); if(Math.abs(q[0]-X)+Math.abs(q[1]-Z)>.06) return 'solid'; }
      if(i>1&&i<n-2&&wet(x,z)) /* 땅 위에서 겹치는 것은 교차로일 뿐 */ for(var j=0;j<plans.length;j++){ var pl=plans[j]; if(own.indexOf(pl)>=0) continue; var Q=pl.P, R=w+half(pl.L.k)+1; for(var k=5;k<Q.length-5;k++) if(wet(Q[k][0],Q[k][1])||COL.onBridge(Q[k][0],Q[k][1])) /* 물가로 튀어나온 끝토막은 새 다리가 덮는다 */ if(Math.abs(Q[k][0]-x)<R&&Math.abs(Q[k][1]-z)<R&&Math.hypot(Q[k][0]-x,Q[k][1]-z)<R){ RB.at=[Math.round(x),Math.round(z),Math.round(half(pl.L.k)*2),pl.L.bridge?1:0]; return 'road'; } }
      if(i>0&&i<n-1){ var h1=Math.atan2(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]), h2=Math.atan2(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]), dh=Math.abs(h2-h1); if(dh>Math.PI) dh=Math.PI*2-dh; if(dh>Math.min(.34,3/(w+SW+1.5))) return 'bend'; } }
    return wn?'':'dry'; }
  function deck(P,w){ var W=w+SW+.4; for(var i=0;i+1<P.length;i++){ var a=P[i], b=P[i+1], tx=b[0]-a[0], tz=b[1]-a[1], l=Math.hypot(tx,tz)||1, m=Math.max(1,Math.round(l/1.5)); for(var s=0;s<=m;s++) for(var f=-W+.8;f<=W-.8+.01;f+=(2*W-1.6)/Math.ceil((2*W-1.6)/1.5)) COL.bridge(a[0]+tx*s/m-tz/l*f,a[1]+tz*s/m+tx/l*f,1.15,1.15); } }
  function note(P,w,t){ var m=P[P.length>>1]; RB.list.push([Math.round(m[0]),Math.round(m[1]),t,Math.round(w*2),P.length*3]); RB.n++; }
  var E=ends(), C=[], used=[], i, j; RB.ends=E.length; RB.why={}; RB.fail=[];
  for(i=0;i<E.length;i++) for(j=i+1;j<E.length;j++){ var e=E[i], f=E[j]; if(e.pl===f.pl) continue; var dx=f.x-e.x, dz=f.z-e.z, d=Math.hypot(dx,dz); if(d<5||d>58) continue; var a=(e.dx*dx+e.dz*dz)/d, b=-(f.dx*dx+f.dz*dz)/d; if(a<.72||b<.72||-(e.dx*f.dx+e.dz*f.dz)<.55) continue; C.push([d*(3-a-b)+Math.abs(e.w-f.w)*2-Math.min(e.w,f.w)*8,e,f]); }
  C.sort(function(p,q){ return p[0]-q[0]; });
  C.forEach(function(c){ var e=c[1], f=c[2]; if(e.used||f.used) return; var mx=(e.x+f.x)/2, mz=(e.z+f.z)/2; if(used.some(function(q){ return Math.hypot(q[0]-mx,q[1]-mz)<q[2]+Math.min(e.w,f.w)+3; })) return; var w=Math.min(e.w,f.w), P=curve(e,f.x,f.z,f.dx,f.dz), y=okPath(P,w,[e.pl,f.pl]); if(y){ RB.skip++; RB.why[y]=(RB.why[y]||0)+1; if(w>5) RB.fail.push([Math.round(e.x),Math.round(e.z),Math.round(f.x),Math.round(f.z),y,RB.at]); return; }
    e.used=f.used=1; used.push([mx,mz,w]); deck(P,w); note(P,w,e.pl.L.k===f.pl.L.k?'이음':'연결'); if(e.pl!==f.pl&&e.pl.L.k===f.pl.L.k){ /* 한 도로로 합치기 */ var A=e.k?e.pl.P:e.pl.P.slice().reverse(), B=f.k?f.pl.P.slice().reverse():f.pl.P, keep=e.pl, gone=f.pl; keep.P=A.concat(P.slice(1,-1),B); gone.P=[]; E.forEach(function(g){ if(g===e||g===f) return; if(g.pl===gone){ g.pl=keep; g.k=1; } else if(g.pl===keep) g.k=0; }); RB.merged++; }
    else plans.push({L:{k:(e.w<=f.w?e:f).pl.L.k,art:true,bridge:true},P:P}); });
  plans=plans.filter(function(pl){ return pl.P.length>1; });
  /* T자: 짝이 없는 끝 → 물 건너 가장 가까운 도로 옆 */
  E.sort(function(a,b){ return b.w-a.w; }); E.forEach(function(e){ if(e.used) return; var best=null, bs=1e9; plans.forEach(function(pl){ if(pl===e.pl) return; for(var k=2;k<pl.P.length-2;k++){ var q=pl.P[k], dx=q[0]-e.x, dz=q[1]-e.z, d=Math.hypot(dx,dz); if(d<8||d>52) continue; var a=(dx*e.dx+dz*e.dz)/d; if(a<.8) continue; var t0=pl.P[k-1], t1=pl.P[k+1], l=Math.hypot(t1[0]-t0[0],t1[1]-t0[1])||1, cr=Math.abs((t1[0]-t0[0])/l*dz/d-(t1[1]-t0[1])/l*dx/d); if(cr<.6) continue; var s=d*(3.4-a*1.4-cr); if(s<bs){ bs=s; best=[pl,q,(t1[0]-t0[0])/l,(t1[1]-t0[1])/l]; } } });
    if(!best) return; var q=best[1], nx=-best[3], nz=best[2]; if(nx*(e.x-q[0])+nz*(e.z-q[1])<0){ nx=-nx; nz=-nz; } var mx=(e.x+q[0])/2, mz=(e.z+q[1])/2; if(used.some(function(u){ return Math.hypot(u[0]-mx,u[1]-mz)<u[2]+e.w+4; })) return; var P=curve(e,q[0],q[1],nx,nz), y=okPath(P,e.w,[e.pl,best[0]],true); if(y){ RB.skip++; RB.why['T'+y]=(RB.why['T'+y]||0)+1; if(e.w>5) RB.fail.push([Math.round(e.x),Math.round(e.z),Math.round(q[0]),Math.round(q[1]),'T'+y,RB.at]); return; }
    e.used=1; used.push([mx,mz,e.w]); deck(P,e.w); note(P,e.w,'T자'); RB.tee++; if(e.k) e.pl.P=e.pl.P.concat(P.slice(1)); else e.pl.P=P.slice(1).reverse().concat(e.pl.P); });
  RB.left=E.filter(function(e){ return !e.used; }).map(function(e){ return [Math.round(e.x),Math.round(e.z),Math.round(e.w*2)]; });
  return plans; };
})();
