/* drivefeel.js — 🚗 직접 모는 탈것의 공통 움직임: 가속·회전을 부드럽게 잇고, 벽을 스치면 벽을 따라 돌고, 턱에서 덜컹거리지 않게 한다.
 *  DRIVE.speed(V,target,up,down,dt)  목표 속도로(가속도 자체가 서서히 변한다)
 *  DRIVE.turn(V,w,dt)                목표 회전 속도로 V.h 를 돌린다
 *  DRIVE.after(V,mx,mz,dt)           이동 뒤: 벽 따라 돌기, 바닥 높이·기울기(V.gy,V.sp,V.bk) 갱신
 */
(function(){
'use strict';
var PI=Math.PI, D=window.DRIVE={}; function cl(v,a,b){ return v<a?a:(v>b?b:v); } function wrap(a){ while(a>PI)a-=PI*2; while(a<-PI)a+=PI*2; return a; } function gh(x,z){ var h=window.GH?GH(x,z):0; return isFinite(h)?h:0; }
D.ease=function(V,v0,v1,dt){ var a=(v1-v0)/Math.max(dt,1e-4); V._a=(V._a||0)+(a-(V._a||0))*(1-Math.exp(-dt*9)); var v=v0+V._a*dt; if((v1===0&&Math.abs(v)<.05)||(v0>0&&v<0&&v1>=0)||(v0<0&&v>0&&v1<=0)){ v=v1===0?0:v; if(v1===0) V._a=0; } return v; };
D.speed=function(V,target,up,down,dt){ var v=V.speed, a=cl((target-v)*5,-down,up); V.speed=D.ease(V,v,v+a*dt,dt); if(target===0&&Math.abs(V.speed)<.03){ V.speed=0; V._a=0; } };
D.turn=function(V,w,dt){ V._w=(V._w||0)+(w-(V._w||0))*(1-Math.exp(-dt*10)); if(w===0&&Math.abs(V._w)<.01) V._w=0; V.h=wrap(V.h+V._w*dt); };
D.after=function(V,mx,mz,dt){ var d=Math.hypot(mx,mz), sp=Math.abs(V.speed);
  if(d>.004&&sp>.35){ var m=Math.atan2(mx,mz), df=wrap((V.speed<0?wrap(m+PI):m)-V.h); if(Math.abs(df)>.02&&Math.abs(df)<1.25) V.h=wrap(V.h+df*Math.min(1,dt*4.5)); }
  var g=gh(V.x,V.z), fx=Math.sin(V.h), fz=Math.cos(V.h); if(V.gy==null||Math.abs(g-V.gy)>2) V.gy=g; V.gy+=(g-V.gy)*(1-Math.exp(-dt*13));
  var sp1=-Math.atan(cl((gh(V.x+fx*.8,V.z+fz*.8)-gh(V.x-fx*.8,V.z-fz*.8))/1.6,-.6,.6)), bk=Math.atan(cl((gh(V.x+fz*.5,V.z-fx*.5)-gh(V.x-fz*.5,V.z+fx*.5)),-.4,.4)), k=1-Math.exp(-dt*8); V.sp=(V.sp||0)+(sp1-(V.sp||0))*k; V.bk=(V.bk||0)+(bk-(V.bk||0))*k; };
})();
