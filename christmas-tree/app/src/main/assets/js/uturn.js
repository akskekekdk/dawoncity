/* uturn.js — 🔄 U턴 지점(회차로) 생성·조회
 *  차·버스가 막다른 길/노선 끝에서 아무 데서나 되돌지 않고, 지정된 U턴 곡선으로만 반대 차선으로 돌아가게 한다.
 *  · 곡선 = [차선에서 바깥으로 완만히 빠지는 램프] → [반경 R 반원(회차 원)] → [반대 차선으로 돌아오는 램프]. 곡률 상한(차 1/2.6, 버스 1/7.2)을 지킨다.
 *  · 도로 끝에서 setback(−5…110m)만큼 안쪽으로 물려 가며, 반경·옆 이동을 바꿔 건물·물에 걸리지 않는 첫 자리를 고른다. 모두 걸리면 걸린 점이 가장 적은 곳(soft).
 *  · 도로 데이터는 런타임에 TRAFFIC.routes 에서 읽는다(하드코딩 없음). 전역 UTURNS: [{x,z,r,end,cls,ok,soft,s0,ri,kind}]
 *  UTURN.get(rt,end,lane,cls) → 곡선 경로(route 꼴: pts,cum,L,isUT,ret) / UTURN.gen(...,sStart) 동적 / UTURN.free(...) 도로 한가운데 되접힘용 / UTURN.step(ms) 점진 사전 생성 */
(function(){
'use strict';
var PI=Math.PI;
if(!window.COL) return;
var CLS={
  car:{R:[3.6,3.2,2.7],k:0.38,rad:1.0,hw:.7},
  bus:{R:[8.0,7.2],k:0.138,rad:1.8},
  small:{R:[2.6,2.2],k:0.48,rad:0.6,hw:.2}
};
var SB=[0,-5,6,12,20,30,45,65,90,120,160,220];
var SH=[0,-2.5,2.5,-5,5];
var UT=window.UTURN={CLS:CLS,list:[],ev:[],stats:{gen:0,ok:0,soft:0,start:0,dyn:0,free:0,freeSoft:0},_q:null,_qi:0};
window.UTURNS=UT.list;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function segAt(rt,s,dir,lane,o){ s=clamp(s,0,rt.L); var P=rt.pts, c=rt.cum, i=1; while(i<P.length-1&&c[i]<s) i++;
  var a=P[i-1], b=P[i], seg=c[i]-c[i-1]||1, f=(s-c[i-1])/seg, tx=(b[0]-a[0])/seg*dir, tz=(b[1]-a[1])/seg*dir;
  o.x=a[0]+(b[0]-a[0])*f-tz*lane; o.z=a[1]+(b[1]-a[1])*f+tx*lane; o.h=Math.atan2(tx,tz); return o; }
function blocked(x,z,rad){ var q=COL.resolve(x,z,rad); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.06||COL.inWater(x,z); }
/* 아스팔트 밖으로 나가는 정도(0 이면 바퀴까지 모두 찻길 위). 바닥 격자가 다 만들어진 뒤에만 잰다 */
function offAsp(P,hw){ var F=window.T2&&T2.pave, n=0; if(!hw||!F||!window.SOLIDFILL||!SOLIDFILL.done) return 0; for(var i=0;i<P.length;i++){ var a=P[Math.max(0,i-1)], b=P[Math.min(P.length-1,i+1)], dx=b[0]-a[0], dz=b[1]-a[1], l=Math.hypot(dx,dz)||1, nx=-dz/l*hw, nz=dx/l*hw, x=P[i][0], z=P[i][1]; if(F(x,z)!==1) n+=2; if(F(x+nx,z+nz)!==1) n++; if(F(x-nx,z-nz)!==1) n++; } return n; }
function laneKey(l){ return Math.round(l*2)/2; }

/* 국소 좌표(u=진행 방향, y=옆)에서 (0,y0) 진행 +u → (u1,y1) 진행 −u 로 도는 곡선. y0>y1(−y 쪽으로 좌회전). 램프(코사인)+반원+램프. */
function bulb(cx,cz,tx,tz,y0,y1,u1,R,k,shift,rad){
  var lx=-tz, lz=tx, half=(y0-y1)/2; R=Math.max(R,half+1.2); var yc=(y0+y1)/2+shift, d1=yc+R-y0, d2=y1-(yc-R);
  if(d1<0.4||d2<0.4) return null;
  var Lr1=Math.max(5,PI*Math.sqrt(d1/2/k)), Lr2=Math.max(5,PI*Math.sqrt(d2/2/k)), uc=Math.max(Lr1,u1+Lr2), pts=[], i, n;
  function put(u,y){ pts.push([cx+tx*u+lx*y,cz+tz*u+lz*y]); }
  // 램프 1: (0,y0) → (uc, yc+R) — 길이 uc, 코사인 이징(시작·끝 기울기 0)
  n=Math.max(4,Math.ceil(uc/0.9)); for(i=0;i<=n;i++){ var f=i/n; put(uc*f,y0+d1*(1-Math.cos(PI*f))/2); }
  n=Math.max(8,Math.ceil(PI*R/0.9)); for(i=1;i<=n;i++){ var ph=PI*i/n; put(uc+R*Math.sin(ph),yc+R*Math.cos(ph)); }
  var Lr=uc-u1; n=Math.max(4,Math.ceil(Lr/0.9)); for(i=1;i<=n;i++){ var g=i/n; put(uc-Lr*g,(yc-R)+d2*(1-Math.cos(PI*g))/2); }
  var cum=[0], L=0; for(i=1;i<pts.length;i++){ L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]); cum.push(L); }
  var bad=0; for(i=0;i<pts.length;i++) if(blocked(pts[i][0],pts[i][1],rad)) bad++;
  return {pts:pts,cum:cum,L:L,types:['car','bike','kick'],w:3,nl:0,med:0,isUT:true,R:R,front:uc+R,ccx:cx+tx*uc+lx*yc,ccz:cz+tz*uc+lz*yc,bad:bad}; }

/* 후보들을 돌며 첫 유효(bad=0) 곡선, 없으면 bad 최소 */
function bestBulb(cx,cz,tx,tz,y0,y1,u1,cp){ var best=null, ri, si; for(ri=0;ri<cp.R.length;ri++) for(si=0;si<SH.length;si++){ var c=bulb(cx,cz,tx,tz,y0,y1,u1,cp.R[ri],cp.k,SH[si],cp.rad); if(!c) continue; c.off=c.bad?0:offAsp(c.pts,cp.hw); if(!c.bad&&!c.off) return c; if(!best||worse(best,c)) best=c; } return best; }
function worse(a,b){ return a.bad*1000+a.off>b.bad*1000+b.off; }

function dimsFront(cp,lane){ var R=Math.max(cp.R[0],lane+1.2), d=R-lane; return Math.max(5,PI*Math.sqrt(Math.max(d,0.5)/2/cp.k))+R; }
function routeCurve(rt,e,lane,cp,s0){ var d=e?1:-1, o={x:0,z:0,h:0}; segAt(rt,s0,d,0,o); var c=bestBulb(o.x,o.z,Math.sin(o.h),Math.cos(o.h),lane,-lane,0,cp);
  if(!c) return null; c.s0=s0; c.d=d; c.ret={rt:rt,s:s0,dir:-d}; return c; }

/* sStart 가 주어지면 그 위치에서 바로 시작(동적), 아니면 setback 후보를 순서대로 */
UT.gen=function(rt,e,lane,cls,sStart){
  var cp=CLS[cls]||CLS.car, Lend=e?rt.L:0, d=e?1:-1, best=null, k, c;
  UT.stats.gen++;
  if(sStart!=null){ c=routeCurve(rt,e,lane,cp,clamp(sStart,0,rt.L)); if(c){ c.dyn=true; return c; } }
  var front=dimsFront(cp,lane);
  for(k=0;k<SB.length;k++){ var s0=Lend-d*(front+SB[k]); if(s0<0||s0>rt.L) continue; c=routeCurve(rt,e,lane,cp,s0); if(!c) continue;
    if(!c.bad&&!c.off){ c.ok=true; return c; } if(!best||worse(best,c)) best=c; }
  if(best&&!best.bad){ if(best.off>8) best.soft=true; /* 잔디를 밟아야 도는 끝에는 마을 차가 들어가지 않는다 */ else best.ok=true; return best; }
  if(!best) best=routeCurve(rt,e,lane,cp,clamp(Lend-d*Math.min(front,rt.L*0.5),0,rt.L));
  if(best) best.soft=true; return best; };

/* 곡선을 만들 수 없을 때(드문 경우) 끝에서 반대 차선으로 바로 건너는 짧은 경로 — soft 로 표시돼 NPC 는 이 끝으로 향하지 않는다 */
function fallback(rt,e,lane){ var d=e?1:-1, s0=e?rt.L:0, a={x:0,z:0,h:0}, b={x:0,z:0,h:0}; segAt(rt,s0,d,lane,a); segAt(rt,s0,-d,lane,b);
  return {pts:[[a.x,a.z],[b.x,b.z]],cum:[0,Math.hypot(a.x-b.x,a.z-b.z)||1],L:Math.hypot(a.x-b.x,a.z-b.z)||1,isUT:true,R:2,front:2,ccx:a.x,ccz:a.z,s0:s0,d:d,ret:{rt:rt,s:s0,dir:-d},soft:true,bad:99}; }
UT.get=function(rt,e,lane,cls){
  var key=(rt._ri!=null?rt._ri:'x')+'|'+e+'|'+laneKey(lane)+'|'+cls; if(rt._uc===undefined) rt._uc={}; var c=rt._uc[key];
  if(c) return c; c=UT.gen(rt,e,laneKey(lane),cls); if(!c){ c=fallback(rt,e,laneKey(lane)); } rt._uc[key]=c;
  if(c.soft) UT.stats.soft++; else UT.stats.ok++;
  UT.list.push({x:c.ccx,z:c.ccz,r:c.R,end:e,cls:cls,ok:!!c.ok,soft:!!c.soft,s0:c.s0,ri:rt._ri,lane:laneKey(lane),L:c.L,front:c.front,kind:'end'});
  return c; };

/* 도로 한가운데에서 되접히는 경로(교차로 연결로 반대 방향이 되는 경우)용: A(접근점, 진행 tx,tz) → B(반대 차선의 같은 위치 근처). 지정 U턴 지점으로 등록한다 */
UT.free=function(ax,az,tx,tz,bx,bz,cls){ var cp=CLS[cls]||CLS.car, lx=-tz, lz=tx, dx=bx-ax, dz=bz-az, u1=dx*tx+dz*tz, y=dx*lx+dz*lz, sgn=y<0?1:-1, ly=sgn>0?1:-1;
  // y<0 이면 그대로(−y 쪽으로 돈다), y>0 이면 좌우를 뒤집어 같은 식으로 만든다
  var c;
  if(sgn>0) c=bestBulb(ax,az,tx,tz,0,y,u1,cp); else c=bestBulb(ax,az,tx,tz,0,-y,u1,{R:cp.R,k:cp.k,rad:cp.rad,mirror:1});
  if(!c) return null;
  if(sgn<0){ // 거울상: 국소 y 를 뒤집어 다시 월드 좌표로
    var m=[]; for(var i=0;i<c.pts.length;i++){ var px=c.pts[i][0]-ax, pz=c.pts[i][1]-az, u=px*tx+pz*tz, yy=px*lx+pz*lz; m.push([ax+tx*u-lx*yy,az+tz*u-lz*yy]); } c.pts=m; var cxx=c.ccx-ax, czz=c.ccz-az, cu=cxx*tx+czz*tz, cy=cxx*lx+czz*lz; c.ccx=ax+tx*cu-lx*cy; c.ccz=az+tz*cu-lz*cy;
    var bad=0; for(i=0;i<m.length;i++) if(blocked(m[i][0],m[i][1],cp.rad)) bad++; c.bad=bad; }
  if(c.bad>0){ c.soft=true; UT.stats.freeSoft++; } else c.ok=true; UT.stats.free++;
  UT.list.push({x:c.ccx,z:c.ccz,r:c.R,end:-1,cls:cls,ok:!!c.ok,soft:!!c.soft,L:c.L,front:c.front,kind:'free'});
  return c; };

/* 막다른 끝(링크 없는 끝)인가? 같은 종류 차가 통과할 수 있는 연결이 끝 6m 안에 있으면 열린 끝 */
UT.endOpen=function(rt,e,type){ var lk=rt.links||[], Lend=e?rt.L:0; for(var i=0;i<lk.length;i++){ if(Math.abs(lk[i].s-Lend)<=6&&lk[i].rt.types.indexOf(type)>=0) return true; } return false; };

/* 도로망 전체의 막다른 끝마다 승용차 U턴 지점을 점진적으로 만든다(프레임당 ms 예산) */
UT.step=function(ms){ var TR=window.TRAFFIC; if(!TR||!TR.routes) return true; var t0=Date.now();
  if(!UT._q){ UT._q=[]; TR.routes.forEach(function(rt,ri){ rt._ri=ri; if(rt.types.indexOf('car')<0&&!rt.alley) return; [0,1].forEach(function(e){ if(!UT.endOpen(rt,e,'car')&&rt.L>=10) UT._q.push([rt,e]); }); }); UT._qi=0; }
  while(UT._qi<UT._q.length&&Date.now()-t0<ms){ var q=UT._q[UT._qi++], rt=q[0], lane=rt.nl?rt.med+1.45:rt.ln||1.0; try{ UT.get(rt,q[1],lane,rt.types.indexOf('car')>=0?'car':'small'); }catch(err){ console.warn('[uturn]',err); } }
  return UT._qi>=UT._q.length; };
/* 소프트(안전한 U턴 자리 없음) 끝 현황: NPC 는 이런 끝으로 향하지 않는다(스폰 방향 보정·링크 진입 거부). 양 끝이 모두 막혀 NPC 가 전혀 못 들어가는 도로도 센다 */
UT.report=function(){ var TR=window.TRAFFIC, ends=0, soft=0, closed=0, both=0; if(!TR) return null; TR.routes.forEach(function(rt){ var sf=0, n=0; [0,1].forEach(function(e){ if(UT.endOpen(rt,e,'car')||rt.L<10) return; n++; var lane=rt.nl?rt.med+1.45:rt.ln||1.0, c=UT.get(rt,e,lane,rt.types.indexOf('car')>=0?'car':'small'); ends++; if(c.soft){ soft++; sf++; } }); if(n===2&&sf===2) both++; if(sf) closed++; }); return {deadEnds:ends,soft:soft,routesWithSoftEnd:closed,routesUnusableByNPC:both}; };
/* 충돌이 새로 생기면(solidfill) 저장해 둔 곡선을 버리고 다시 잰다 */
UT.refresh=function(){ try{ window.T2&&T2.bld&&T2.bld.edit&&T2.bld.edit.late&&T2.bld.edit.late(); }catch(e){ console.warn('[bld_edit]',e); } try{ window.T2&&T2.lateRun&&T2.lateRun(); }catch(e){ console.warn('[late]',e); } var TR=window.TRAFFIC; if(!TR||!TR.routes) return; if(TR.refit&&!TR.fit) try{ TR.refit(); }catch(e){ console.warn('[traffic] refit',e); } TR.routes.forEach(function(rt){ rt._uc={}; }); UT.list.length=0; UT._q=null; UT._qi=0; UT.again=true; };
UT.done=function(){ return !!UT._q&&UT._qi>=UT._q.length; };
})();
