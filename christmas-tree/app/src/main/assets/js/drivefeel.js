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
D.turn=function(V,w,dt){ V._w=(V._w||0)+cl((w-(V._w||0))*(1-Math.exp(-dt*10)),-15*dt,15*dt); /* 갑자기 홱 돌지 않게 회전이 서서히 붙는다 */ if(w===0&&Math.abs(V._w)<.01) V._w=0; V.h=wrap(V.h+V._w*dt); };
/* 차 길이 방향 다섯 점의 평균 높이: 턱을 한 번에 튀지 않고 앞바퀴·뒷바퀴 순서로 넘는 느낌 */
function gl(x,z,fx,fz,L){ var c=gh(x,z), s=c, n=1; for(var k=-2;k<=2;k++) if(k){ var g=gh(x+fx*L*k/2,z+fz*L*k/2); if(Math.abs(g-c)<1.2){ s+=g; n++; } } return s/n; }
/* 정해진 길을 따라가는 차(남의 차·버스·택시): 높이와 앞뒤 기울기만 부드럽게 */
D.ride=function(V,x,z,h,dt,half){ var fx=Math.sin(h), fz=Math.cos(h), L=half||.8, g=gl(x,z,fx,fz,L); if(V.gy==null||Math.abs(g-V.gy)>1.5){ V.gy=g; V.sp=0; } V.gy+=(g-V.gy)*(1-Math.exp(-dt*9)); var s=-Math.atan(cl((gh(x+fx*L,z+fz*L)-gh(x-fx*L,z-fz*L))/(2*L),-.5,.5)); V.sp=(V.sp||0)+(s-(V.sp||0))*(1-Math.exp(-dt*6)); return V.gy; };
D.after=function(V,mx,mz,dt){ var d=Math.hypot(mx,mz), sp=Math.abs(V.speed);
  var al=0; if(d>.004&&sp>.35){ var m=Math.atan2(mx,mz), df=wrap((V.speed<0?wrap(m+PI):m)-V.h); if(Math.abs(df)>.02&&Math.abs(df)<1.25) al=cl(df*4.5,-3,3); }
  /* 벽에 닿는 순간 한 번에 꺾지 않고 돌아가는 속도를 이어 준다 */ V._al=(V._al||0)+(al-(V._al||0))*(1-Math.exp(-dt*9)); if(al===0&&Math.abs(V._al)<.02) V._al=0; if(V._al) V.h=wrap(V.h+V._al*dt);
  var fx=Math.sin(V.h), fz=Math.cos(V.h), g=gl(V.x,V.z,fx,fz,.8); if(V.gy==null||Math.abs(g-V.gy)>2) V.gy=g; V.gy+=(g-V.gy)*(1-Math.exp(-dt*13));
  var sp1=-Math.atan(cl((gh(V.x+fx*.8,V.z+fz*.8)-gh(V.x-fx*.8,V.z-fz*.8))/1.6,-.6,.6)), bk=Math.atan(cl((gh(V.x+fz*.5,V.z-fx*.5)-gh(V.x-fz*.5,V.z+fx*.5)),-.4,.4)), k=1-Math.exp(-dt*8); V.sp=(V.sp||0)+(sp1-(V.sp||0))*k; V.bk=(V.bk||0)+(bk-(V.bk||0))*k; };
})();
