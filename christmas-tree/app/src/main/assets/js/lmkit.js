/* lmkit.js — 🗺️ 명소 공용 도구: 빈터 찾기(site) · 도형 헬퍼 · 안내판 · 방문 도장(스탬프) · 지도 핀
 *  각 lm_r*.js 가 LM.site(...) 로 건물·길·물과 겹치지 않는 평평한 곳에 세계/전국 명소를 세운다. */
(function(){
'use strict';
var T=window.THREE, PI=Math.PI;
if(!T||!window.G3||!window.COL||!window.T2||!window.RIDE) return;
var COL=window.COL, T2=window.T2, LM=window.LM={ placed:[], pins:[], root:null };
function GHf(x,z){ return window.GH?window.GH(x,z):0; }
function solid(x,z,r){ var q=COL.resolve(x,z,r||0.5); return Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.05; }
LM.GH=GHf; LM.PI=PI; LM.T=T;
var mats={}; LM.M=function(c,o){ var k=c+(o?JSON.stringify(o):''); return mats[k]||(mats[k]=G3.mat(c,o)); };
LM.glow=function(c,i){ var m=G3.mat(c,{roughness:0.4}); m.emissive=new T.Color(c); m.emissiveIntensity=i||0.8; return m; };
LM.grp=function(x,z,parent){ var g=new T.Group(); g.position.set(x,GHf(x,z),z); (parent||LM.root).add(g); return g; };
LM.box=function(g,w,h,d,c,x,y,z,o){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),LM.M(c,o)); m.position.set(x,y,z); g.add(m); return m; };
LM.cyl=function(g,rt,rb,h,c,x,y,z,seg,o){ var m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg||12),LM.M(c,o)); m.position.set(x,y,z); g.add(m); return m; };
LM.cone=function(g,r,h,c,x,y,z,seg,o){ var m=new T.Mesh(new T.ConeGeometry(r,h,seg||8),LM.M(c,o)); m.position.set(x,y,z); g.add(m); return m; };
LM.sph=function(g,r,c,x,y,z,sx,sy,sz,o){ var m=new T.Mesh(new T.SphereGeometry(r,14,10),LM.M(c,o)); m.position.set(x,y,z); m.scale.set(sx||1,sy||1,sz||1); g.add(m); return m; };
/* 바위 봉우리: 결(세로 홈)과 둥근 머리를 가진 울퉁불퉁한 바위기둥 여러 개를 한 덩어리로 만든다.
 *  P=[[x,z,높이,밑반지름,머리반지름 비율]…], o={a:밝은색,b:어두운색,cap:윗면 풀색(없으면 바위색),y:밑 높이,seed} */
LM.crag=function(g,P,o){ o=o||{}; var A=new T.Color(o.a||0xb9b1a4), B=new T.Color(o.b||0x6f685e), C=o.cap?new T.Color(o.cap):null, MS=new T.Color(0x66754a), pos=[], col=[], c=new T.Color(), y0=o.y==null?-.3:o.y, H=T2.hash;
  P.forEach(function(p,pi){ var S=(o.seed||1)*31+pi*17, n=Math.max(9,Math.min(16,Math.round(p[3]*7))), m=Math.max(6,Math.min(12,Math.round(p[2]*1.1))), top=p[4]==null?.62:p[4], s1=H(S)*6.3, s2=H(S+1)*6.3, s3=H(S+2)*6.3, lx=(H(S+3)-.5)*p[3]*.5, lz=(H(S+4)-.5)*p[3]*.35, R=[], i, j;
    for(j=0;j<=m;j++){ var t=j/m, dome=t>.78?Math.sqrt(Math.max(.02,1-Math.pow((t-.78)/.22,2)*.94)):1, rr=p[3]*(1+(top-1)*Math.pow(t,1.25))*dome, row=[]; for(i=0;i<n;i++){ var a=i/n*PI*2, k=1+.15*Math.sin(a*3+s1+t*1.1)+.11*Math.sin(a*5+s2-t*1.7)+.13*(H(S*7+j*31+i*13)-.5); var yy=y0+(p[2]-y0)*t+(j&&j<m?(H(S*5+j*11+i*29)-.5)*p[2]/m*.7:0); row.push([p[0]+lx*t+Math.cos(a)*rr*k,yy,p[1]+lz*t+Math.sin(a)*rr*k,Math.sin(a*5+s2-t*1.7)+.6*Math.sin(a*8+s3)]); } R.push(row); }
    R.push([[p[0]+lx,p[2]+.04*p[3],p[1]+lz,0]]);
    function tri(u,v,w,q){ var ux=v[0]-u[0], uy=v[1]-u[1], uz=v[2]-u[2], vx=w[0]-u[0], vy=w[1]-u[1], vz=w[2]-u[2], nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, l=Math.hypot(nx,ny,nz)||1, up=ny/l, f=(u[3]+v[3]+w[3])/3; c.copy(A).lerp(B,Math.max(0,Math.min(1,.28-f*.34+(H(q)-.5)*.5))); if(C&&up>.45) c.copy(C).multiplyScalar(.86+H(q+3)*.28); else if(up>.35&&H(q+5)<.4) c.lerp(MS,.55); else if(u[1]<p[2]*.22&&H(q+7)<.35) c.lerp(MS,.4); [u,v,w].forEach(function(e){ pos.push(e[0],e[1],e[2]); col.push(c.r,c.g,c.b); }); }
    for(j=0;j<m;j++) for(i=0;i<n;i++){ var i2=(i+1)%n, q=S*101+j*57+i*7; tri(R[j][i],R[j+1][i],R[j][i2],q); tri(R[j][i2],R[j+1][i],R[j+1][i2],q+1); } for(i=0;i<n;i++) tri(R[m][i],R[m+1][0],R[m][(i+1)%n],S*77+i); });
  var ge=new T.BufferGeometry(); ge.setAttribute('position',new T.Float32BufferAttribute(pos,3)); ge.setAttribute('color',new T.Float32BufferAttribute(col,3)); ge.computeVertexNormals(); if(!LM.cragM){ var cm=new T.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0}); LM.cragM=G3.curveMat?(G3.curveMat(cm)||cm):cm; } var me=new T.Mesh(ge,LM.cragM); me.castShadow=me.receiveShadow=true; me.name='crag'; g.add(me); return me; };
LM.plate=function(g,t,s,bg,x,y,z,ry){ try{ if(g&&g.position&&window.COL&&COL.inWater){ var gx=g.position.x,gz=g.position.z; for(var k=1;k>=0&&COL.inWater(gx+x*k,gz+z*k);k-=0.25){} if(k<1){ k=Math.max(0,k); x*=k; z*=k; } }   /* 간판이 물 위에 걸리지 않게 기념물 쪽으로 당긴다 */ T2.plate(g,t,s,bg,2.2,0.5,x,y,z,ry==null?PI:ry); }catch(e){} };
// 방문 도장
LM.visited=function(){ var D=T2.data(); D.lm=D.lm||{}; return D.lm; };
LM.stamp=function(id,name,emoji,fact){
  var V=LM.visited(), first=!V[id]; V[id]=1; if(first){ try{ T2.persist(); }catch(e){} }
  var n=Object.keys(V).length;
  try{ showToast((first?'🎫 새 명소 도장! ':'')+emoji+' '+name+' — '+fact+'  ('+n+'/'+(LM.total||'?')+')'); }catch(e){}
  try{ popBubble(emoji,'hero'); }catch(e){} };
// 지형 후보
var cands=null, usedCount=0;
function initCands(G){ var TW=G.state().TOWN, X0=Math.max(-270,TW.minX+16), X1=Math.min(270,TW.maxX-16); cands=[];
  for(var z=14;z<=TW.maxZ-16;z+=8) for(var x=X0;x<=X1;x+=8) cands.push([x+(T2.hash(x*7+z*3)-0.5)*5,z+(T2.hash(x*5+z*11)-0.5)*5,x,z]); }
var R=window.WORLD_RESERVE||[], B=window.BLD_REG||[], S=RIDE.stops;
function busy(x,z,r){ var i; for(i=0;i<R.length;i++){ var q=R[i]; if(Math.hypot(x-q[0],z-q[1])<r+q[2]) return true; }
  for(i=0;i<B.length;i++){ var b=B[i]; if(isFinite(b.hw)&&Math.abs(x-b.x)<r+b.hw+2&&Math.abs(z-b.z)<r+b.hd+2) return true; }
  for(i=0;i<S.length;i++){ if(Math.hypot(x-S[i].x,z-S[i].z)<r+3) return true; } return false; }
function rectFree(cx,cz,hw,hd){ var lo=1e9,hi=-1e9;
  for(var x=-hw;x<=hw+0.01;x+=2.5) for(var z=-hd;z<=hd+0.01;z+=2.5){ var px=cx+x, pz=cz+z; if(COL.inWater(px,pz)||solid(px,pz,0.6)) return false; var g=GHf(px,pz); if(g<lo) lo=g; if(g>hi) hi=g; }
  if(hi-lo>0.5||Math.abs(lo)>2.4) return false; return !busy(cx,cz,Math.hypot(hw,hd)); }
function farFrom(x,z,d){ for(var i=0;i<LM.placed.length;i++) if(Math.hypot(x-LM.placed[i][0],z-LM.placed[i][1])<d) return false; return true; }
/* 분산 표: 명소 id → [x0,x1,z0,z1] (신시가지 구역). 신시가지 도로변 필지(LAYOUT.annexSpot)에서 도로·하천·물·경사 여유를 확인해 세우고, 자리가 없으면 옛 땅 탐색으로 돌아간다 */
LM.ZONE={cheomseongdae:[300,570,20,350],taipei101:[570,840,20,350],redeemer:[840,1110,20,350],gwangan:[1110,1390,20,350],seongsan:[1110,1390,20,350],
  angkor:[300,570,360,700],dokdo:[300,570,360,700],goldengate:[570,840,360,700],ulsanbawi:[840,1110,360,700],liberty:[1110,1390,360,700],pisa:[1110,1390,360,700],
  eiffel:[300,570,700,1043],giza:[300,570,700,1043],colosseum:[570,840,700,1043],bulguksa:[570,840,700,1043],hwaseong:[840,1110,700,1043],bigben:[840,1110,700,1043],sydney:[1110,1390,700,1043],santorini:[1110,1390,700,1043]};
/* 지도 이름표(건물 id 를 따라가므로 건물이 옮겨져도 현재 좌표에 표시): [표시 이름, BLD_REG id] */
window.MAP_NAMED=[['신도시 중심','fountain'],['성균관대','skku'],['동탄역','dongtan'],['삼성 DSR','dsr_dsr'],['여수 EXPO','yeosu_expo'],
  ['시청','townhall'],['노작문학관','dongtan_nojak'],['올리브영','oliveyoung'],['CJ 블로썸파크','cjpark'],
  ['롯데월드타워','lotte'],['월드컵경기장','wc_stadium'],['천문대','observatory'],
  ['케이블카','dx_cablecar'],['산장 롯지','dx_lodge'],['스키 대여점','dx_skirent'],['도서관 별관','dx_libann'],
  ['CGV','cgv'],['박물관','museum'],['N서울타워','nseoul'],['아쿠아플라넷','yeosu_aqua'],
  ['DDP','ddp_hall'],['오동도 등대','yeosu_light'],['명동교자','myeong'],['오층탑','pagoda'],
  ['산속 온천','dx_onsen'],['폭포 찻집','dx_tea'],['해상케이블카','yeosu_cable'],
  ['스린야시장','nightmarket'],['시청역','metro'],['홍대 클럽','club'],['학교','school'],
  ['화성행궁','haenggung'],['방화수류정','banghwa'],['운해정','dx_pavilion'],
  ['CJ 타워','cjtower'],['돌산대교','yeosu_view'],['현자의 정원','dongtan_garden'],
  ['KT 위즈 파크','kt_park'],['항구 크레인','crane'],['크리스마스','xmas'],['연무대','yeonmu']];
function annexPick(def,hw,hd,box){ var L=window.LAYOUT; if(!L||!L.annexSpotIn||!L.net) return null; var NET=L.net, bi, t, p, ok, gx, gz, tries=0,
      boxes=[box,[300,1390,box[2],box[3]],[300,1390,20,1043]];   // 같은 구역 → 같은 z 줄의 신시가지 전체 → 신시가지 어디든
  for(bi=0;bi<boxes.length;bi++) for(t=0;t<3;t++){ var pid='lmk_'+def.id+(tries?'_'+tries:''); tries++; p=L.annexSpotIn(hw+1.5,hd+1.5,'lmk',pid,boxes[bi]); if(!p) break;
    if(hw*hd<95) (L.pend||[]).forEach(function(q){ if(q.id===pid){ q.hw=0.3; q.hd=0.3; } });   // 명소는 건물이 아니라 25m 간격 규칙은 중심점 기준(필지 낭비 최소화). 가장 큰 명소(발자국 95㎡ 이상)는 진입로가 발자국을 지나지 않게 실제 크기를 유지
    var why=''; ok=rectFree(p[0],p[1],hw,hd); if(!ok) why='free';
    for(gx=-hw;ok&&gx<=hw+0.01;gx+=Math.max(2,hw/2)) for(gz=-hd;ok&&gz<=hd+0.01;gz+=Math.max(2,hd/2)){ var qx=p[0]+gx, qz=p[1]+gz; if(NET.roadClear(qx,qz,6)<0.6){ ok=false; why='road'; } else if(NET.riverClear(qx,qz)<5){ ok=false; why='river'; } else if(COL.inWater(qx,qz)){ ok=false; why='water'; } }
    (LM.dbg=LM.dbg||[]).push([def.id,bi,why||'ok',Math.round(p[0]),Math.round(p[1])]);
    if(ok) return [p[0],p[1],p[0],p[1]]; }
  return null; }
/* LM.site(def): def={id,name,emoji,fact,pin,hw,hd,sp,seed,build(g,cx,cz),collide:[[dx,dz,r]|{box}] } 하나를 세운다. 성공하면 true */
LM.site=function(G,def){
  if(!cands) initCands(G);
  var seed=def.seed||1, order=cands.slice().sort(function(a,b){ return T2.hash(a[2]*seed+a[3]*3.1)-T2.hash(b[2]*seed+b[3]*3.1); });
  var hw=def.hw||6, hd=def.hd||6, sp=def.sp||34;
  var pre=LM.ZONE&&LM.ZONE[def.id]?annexPick(def,hw,hd,LM.ZONE[def.id]):null;   // 분산: 신시가지 구역 표(LM.ZONE)에 있으면 도로변 필지에서 먼저 찾고, 없으면 옛 땅 탐색
  for(var i=pre?-1:0;i<order.length;i++){ var s=i<0?pre:order[i]; if(i>=0){ if(def.zmin!=null&&s[1]<def.zmin) continue; if(def.zmax!=null&&s[1]>def.zmax) continue;
    if(def.xmin!=null&&s[0]<def.xmin) continue; if(def.xmax!=null&&s[0]>def.xmax) continue;
    if(!farFrom(s[0],s[1],sp)||!rectFree(s[0],s[1],hw,hd)) continue; }
    LM.placed.push([s[0],s[1]]); try{ T2.reserve(s[0],s[1],Math.hypot(hw,hd)+1.5); }catch(e){}
    var g=LM.grp(s[0],s[1]); try{ def.build(g,s[0],s[1]); }catch(e){ console.warn('[lm] '+def.id,e); }
    (def.collide||[]).forEach(function(c){ if(c.length===3) COL.circle(s[0]+c[0],s[1]+c[1],c[2]); else if(c.length===4) COL.box(s[0]+c[0],s[1]+c[1],c[2],c[3]); });
    T2.spot({id:'lm_'+def.id,x:s[0],z:s[1]+(def.sz||0),r:def.r||Math.max(hw,hd)*0.6+2.2,label:def.emoji+' '+def.name+' 구경하기',act:function(){ LM.stamp(def.id,def.name,def.emoji,def.fact); }});
    LM.pins.push([def.pin||def.name,s[0],s[1]]); window.LM_PINS=LM.pins; LM.total=(LM.total||0)+1;
    (window.__lmSites=window.__lmSites||[]).push([def.id,Math.round(s[0]),Math.round(s[1])]);
    return true; }
  console.warn('[lm] no site for '+def.id); return false; };
G3.register('lmkit',{ build:function(G){ LM.root=new T.Group(); LM.root.name='landmarks_world'; G.scene.add(LM.root); LM.ready=true; } });
})();
