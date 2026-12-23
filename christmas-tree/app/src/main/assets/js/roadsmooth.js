/* roadsmooth.js — 🛣️ 도로가 모두 확정된 뒤: 교차로·합류부의 뾰족한 안쪽 모서리를 실제 도로처럼 둥글게(가각) 채운다.
 *  ① 정지(grade): 언덕을 타고 넘던 도로를 실제 도로처럼 깎고 메운다. 도로망 전체의 높이를 2m 격자에서 부드럽게 풀고(교차로에서도 이어짐), 길가 12m 에 걸쳐 원래 땅과 잇는다.
 *     걷는 높이(GH)는 window.ROAD_GRADE 로, 땅·도로·건물·나무 메시는 같은 양만큼 옮겨 맞춘다.
 *  ② 각 도로의 양쪽 가장자리를 따라가며 다른 도로 안으로 들어가는 지점(=모서리)을 찾아, 두 가장자리에 접하는 곡선까지 아스팔트와 연석을 깐다.
 *  건물·물·벽이 걸리면 반경을 줄이고, 그래도 걸리면 건너뛴다. 충돌·교통은 건드리지 않는다. 결과: window.ROADSMOOTH
 */
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3||!window.COL) return; var COL=window.COL, C=10, grp=null, done=-1, seen=-1, wait=0, graded=false; window.ROADSMOOTH={corners:0};
/* ───────── ① 도로 정지 ───────── */
function grade(G){ var t0=performance.now(), H=2, x0=1e9,x1=-1e9,z0=1e9,z1=-1e9, RR=(window.ROADS||[]).concat(window.ROADS2||[]).filter(function(r){ return r.pts&&r.pts.length>1; }), i,j,k,c;
  RR.forEach(function(r){ r.pts.forEach(function(p){ x0=Math.min(x0,p[0]); x1=Math.max(x1,p[0]); z0=Math.min(z0,p[1]); z1=Math.max(z1,p[1]); }); }); x0-=24; z0-=24; var NX=Math.ceil((x1+24-x0)/H)+1, NZ=Math.ceil((z1+24-z0)/H)+1, n=NX*NZ, road=new Uint8Array(n), D=new Float32Array(n), GHo=window.GH_NOLIFT||window.GH;
  /* 도로(인도 포함) 칸 */
  RR.forEach(function(r){ var W=r.w/2+2.2; for(i=0;i+1<r.pts.length;i++){ var a=r.pts[i], b=r.pts[i+1], dx=b[0]-a[0], dz=b[1]-a[1], L2=dx*dx+dz*dz||1e-9; for(var gx=Math.max(0,Math.floor((Math.min(a[0],b[0])-W-x0)/H));gx<=Math.min(NX-1,Math.ceil((Math.max(a[0],b[0])+W-x0)/H));gx++) for(var gz=Math.max(0,Math.floor((Math.min(a[1],b[1])-W-z0)/H));gz<=Math.min(NZ-1,Math.ceil((Math.max(a[1],b[1])+W-z0)/H));gz++){ var x=x0+gx*H-a[0], z=z0+gz*H-a[1], u=(x*dx+z*dz)/L2; u=u<0?0:(u>1?1:u); if(Math.hypot(x-dx*u,z-dz*u)<W) road[gz*NX+gx]=1; } } });
  var cells=[], id=new Int32Array(n).fill(-1), g0, p, q; for(c=0;c<n;c++) if(road[c]){ id[c]=cells.length; cells.push(c); } var m=cells.length; g0=new Float32Array(m); p=new Float32Array(m); q=new Float32Array(m); var fix=new Uint8Array(m), NB=new Int32Array(m*4).fill(-1);
  for(k=0;k<m;k++){ c=cells[k]; i=c%NX; j=(c-i)/NX; g0[k]=GHo(x0+i*H,z0+j*H); p[k]=g0[k]; if(i>0) NB[k*4]=id[c-1]; if(i<NX-1) NB[k*4+1]=id[c+1]; if(j>0) NB[k*4+2]=id[c-NX]; if(j<NZ-1) NB[k*4+3]=id[c+NX]; }
  /* 높이를 도로 칸끼리만 퍼뜨린다. 다리·물가는 원래 높이에 고정 */
  for(k=0;k<m;k++) if(g0[k]<.02){ c=cells[k]; i=c%NX; j=(c-i)/NX; if(COL.onBridge(x0+i*H,z0+j*H)) fix[k]=1; }
  for(var it=0;it<170;it++){ for(k=0;k<m;k++){ if(fix[k]){ q[k]=p[k]; continue; } var s=p[k], w=1; for(i=0;i<4;i++){ var o=NB[k*4+i]; if(o>=0){ s+=p[o]; w++; } } q[k]=s/w; } var tm=p; p=q; q=tm; }
  /* PF=목표 높이, WF=비중(도로 1 → 길가 12m 에서 0). 도로 안에서는 원래 땅 모양과 상관없이 목표 높이를 그대로 쓴다 */
  var near=new Int32Array(n).fill(-1), R=6, dist=new Float32Array(n).fill(99), PF=new Float32Array(n), WF=new Float32Array(n); for(k=0;k<m;k++){ c=cells[k]; PF[c]=p[k]; WF[c]=1; near[c]=c; dist[c]=0; }
  for(var pass=0;pass<2;pass++){ var f=pass===0, jj, ii; for(jj=0;jj<NZ;jj++){ j=f?jj:NZ-1-jj; for(ii=0;ii<NX;ii++){ i=f?ii:NX-1-ii; c=j*NX+i; if(!dist[c]) continue; var sn=f?-1:1; for(var e=0;e<4;e++){ var di=e===0?sn:(e===1?0:(e===2?sn:-sn)), dj=e===0?0:sn, a2=i+di, b2=j+dj; if(a2<0||b2<0||a2>=NX||b2>=NZ) continue; var nr=near[b2*NX+a2]; if(nr<0) continue; var ri=nr%NX, rj=(nr-ri)/NX, dd=Math.hypot(ri-i,rj-j); if(dd<dist[c]){ dist[c]=dd; near[c]=nr; } } } } }
  for(c=0;c<n;c++){ if(road[c]||near[c]<0) continue; PF[c]=PF[near[c]]; if(dist[c]<=R){ var t=1-Math.max(0,dist[c]-.5)/R; WF[c]=t*t*(3-2*t); } }
  var src; for(it=0;it<6;it++){ src=PF.slice(); for(j=1;j<NZ-1;j++) for(i=1;i<NX-1;i++){ c=j*NX+i; if(road[c]||dist[c]>R+1) continue; PF[c]=(src[c]+src[c-1]+src[c+1]+src[c-NX]+src[c+NX])/5; } }
  /* 물 위를 덮은 언덕은 땅(0.3 초과)으로 남긴다. D=격자점의 실제 보정량(바뀌지 않는 곳을 빨리 거르는 용도) */
  var kept=0; for(c=0;c<n;c++){ if(!WF[c]) continue; i=c%NX; j=(c-i)/NX; var gx0=x0+i*H, gz0=z0+j*H, gh=GHo(gx0,gz0); if(gh>.3&&PF[c]<.45&&COL.rawWet&&COL.rawWet(gx0,gz0)){ PF[c]=.45; kept++; } D[c]=(PF[c]-gh)*WF[c]; }
  function cal(x,z,b){ var fx=(x-x0)/H, fz=(z-z0)/H, a=Math.floor(fx), e=Math.floor(fz); if(!(a>=0&&e>=0&&a<NX-1&&e<NZ-1)) return 0; var c=e*NX+a, c2=c+NX; if(Math.abs(D[c])<.004&&Math.abs(D[c+1])<.004&&Math.abs(D[c2])<.004&&Math.abs(D[c2+1])<.004) return 0;
    var u=fx-a, v=fz-e, w=(WF[c]*(1-u)+WF[c+1]*u)*(1-v)+(WF[c2]*(1-u)+WF[c2+1]*u)*v; if(!w) return 0; return ((PF[c]*(1-u)+PF[c+1]*u)*(1-v)+(PF[c2]*(1-u)+PF[c2+1]*u)*v-(b==null?GHo(x,z):b))*w; }
  function at(x,z){ return cal(x,z,null); }
  /* 40m 덩어리별 최대 보정량: 바뀌지 않는 곳의 물체는 바로 건너뛴다 */
  var Q=20, QX=Math.ceil(NX/Q), QZ=Math.ceil(NZ/Q), big=new Float32Array(QX*QZ); for(c=0;c<n;c++){ i=c%NX; j=(c-i)/NX; k=((j/Q)|0)*QX+((i/Q)|0); var ab=Math.abs(D[c]); if(ab>big[k]) big[k]=ab; }
  function touched(ax,bx,az,bz){ var i0=Math.max(0,Math.floor((ax-x0)/H/Q)), i1=Math.min(QX-1,Math.floor((bx-x0)/H/Q)), j0=Math.max(0,Math.floor((az-z0)/H/Q)), j1=Math.min(QZ-1,Math.floor((bz-z0)/H/Q)); for(var b=j0;b<=j1;b++) for(var a=i0;a<=i1;a++) if(big[b*QX+a]>.01) return true; return false; }
  var st={cells:m,ms:0,verts:0,objs:0,inst:0,max:0,kept:kept}; for(c=0;c<n;c++) st.max=Math.max(st.max,Math.abs(D[c]));
  var old=GHo; /* 메시 옮기기: 넓은 메시는 꼭짓점마다, 작은 물체는 통째로 */
  var S=G.scene, use=new Map(), bx=new T.Box3(), v=new T.Vector3(), M4=new T.Matrix4(), P3=new T.Vector3(); S.updateMatrixWorld(true); S.traverse(function(o){ if(o.geometry) use.set(o.geometry,(use.get(o.geometry)||0)+1); });
  function fade(y,g){ var t=(y-g-5)/9; return t<=0?1:(t>=1?0:1-t); }
  function box(o,b){ if(o.geometry&&!o.isInstancedMesh){ var g=o.geometry; if(!g.boundingBox) g.computeBoundingBox(); if(g.boundingBox&&isFinite(g.boundingBox.min.x)){ bx.copy(g.boundingBox).applyMatrix4(o.matrixWorld); b.union(bx); } } else if(o.isInstancedMesh){ b.big=true; } for(var i=0;i<o.children.length;i++) box(o.children[i],b); return b; }
  function lift(o,dy){ var sy=1; if(o.parent){ v.setFromMatrixScale(o.parent.matrixWorld); sy=v.y||1; } o.position.y+=dy/sy; if(!o.matrixAutoUpdate) o.updateMatrix(); o.updateMatrixWorld(true); st.objs++; }
  function visit(o){ if(o.isLight||o.isCamera) return; if(o.isInstancedMesh){ inst(o); return; } var b=box(o,new T.Box3()); if(b.isEmpty()&&!b.big){ if(o.isSprite||!o.children.length) single(o); else o.children.slice().forEach(visit); return; }
    if(!b.isEmpty()&&!b.big&&!touched(b.min.x,b.max.x,b.min.z,b.max.z)) return; if(b.big||Math.max(b.max.x-b.min.x,b.max.z-b.min.z)>16){ if(o.geometry) verts(o); o.children.slice().forEach(visit); return; }
    var X=(b.min.x+b.max.x)/2, Z=(b.min.z+b.max.z)/2, d=at(X,Z); if(Math.abs(d)<.005) return; d*=fade(b.min.y,old(X,Z)); if(Math.abs(d)>.005) lift(o,d); }
  function single(o){ P3.setFromMatrixPosition(o.matrixWorld); var d=at(P3.x,P3.z); if(Math.abs(d)>.005){ d*=fade(P3.y,old(P3.x,P3.z)); lift(o,d); } }
  function inst(o){ var ch=false, e=o.matrixWorld.elements, sy=Math.hypot(e[4],e[5],e[6])||1; for(var i=0;i<o.count;i++){ o.getMatrixAt(i,M4); P3.setFromMatrixPosition(M4).applyMatrix4(o.matrixWorld); var d=at(P3.x,P3.z); if(Math.abs(d)<.005) continue; d*=fade(P3.y,old(P3.x,P3.z)); M4.elements[13]+=d/sy; o.setMatrixAt(i,M4); ch=true; st.inst++; } if(ch) o.instanceMatrix.needsUpdate=true; }
  function verts(o){ var gp=o.geometry.parameters, sp=gp&&gp.widthSegments&&gp.width?Math.max(gp.width/gp.widthSegments,(gp.height||0)/(gp.heightSegments||1)):0; if(o.name==='waterround') return; /* 강·호수 수면은 늘 수평 */ var g=o.geometry, A=g.attributes.position; if(!A||A.isInterleavedBufferAttribute) return; bx.copy(g.boundingBox).applyMatrix4(o.matrixWorld); if(!touched(bx.min.x,bx.max.x,bx.min.z,bx.max.z)) return; if((use.get(g)||0)>1){ g=o.geometry=g.clone(); A=g.attributes.position; }
    var inv=M4.copy(o.matrixWorld).invert(), ch=0, road=o.material&&!Array.isArray(o.material)&&o.material.polygonOffset, iv=inv.clone(), wet=/water/i.test(o.name)||(o.material&&o.material.color&&/^(4a8ac8|8fc7d8|5fc4e0)$/.test(o.material.color.getHexString())); for(var i=0;i<A.count;i++){ P3.fromBufferAttribute(A,i).applyMatrix4(o.matrixWorld); var d=at(P3.x,P3.z), ad=Math.abs(d); if(sp>5&&!road){ /* 꼭짓점이 듬성한 바닥판은 사이가 솟지 않게 둘레의 가장 낮은 값 */ for(var ka=0;ka<8;ka++) d=Math.min(d,at(P3.x+Math.cos(ka*.785)*sp*.6,P3.z+Math.sin(ka*.785)*sp*.6)); if(d>0) d=0; ad=Math.abs(d); } if(ad<.003) continue; var g1=old(P3.x,P3.z); if(P3.y<g1-.3){ /* 언덕 밑에 묻혀 있던 평평한 판(잔디·물): 새 땅 위로 드러날 때만 내린다 */ var lim=g1+d+(wet?-.12:.125); if(P3.y<=lim) continue; d=lim-P3.y; } else { d*=fade(P3.y,g1); if(!road&&P3.y-g1<.12) d-=.09*Math.min(1,ad*8); /* 맨땅은 살짝 더 낮춰 노면 위로 삐져나오지 않게 */ } P3.y+=d; P3.applyMatrix4(iv); A.setXYZ(i,P3.x,P3.y,P3.z); ch++; }
    if(ch){ A.needsUpdate=true; st.verts+=ch; if(g.attributes.normal&&g.index) g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); } }
  S.children.slice().forEach(visit); var hh=window.__hillH; window.ROAD_GRADE=function(x,z,b){ return cal(x,z,b==null?null:(hh?b+hh(x,z):b)); }; st.ms=Math.round(performance.now()-t0); return st; }

function run(G){ var R2=window.ROADS2||[], st=window.ROADSMOOTH; if(!graded){ graded=true; try{ st.grade=grade(G); }catch(e){ console.warn('[roadsmooth] grade',e); } } st.corners=0; st.skipped=0; st.n=R2.length; var t0=performance.now(); done=R2.length;
  var gy=window.GH_NOLIFT||window.GH||function(){ return 0; }, roads=[], cell={}, i, k;
  (window.ROADS||[]).concat(R2).forEach(function(r){ if(!r.pts||r.pts.length<2) return; var P=window.ROADCURVE?window.ROADCURVE(r.pts,0,r.pts.length-1,1.2):r.pts, D=[]; for(i=0;i<P.length;i++){ D.push([P[i][0],P[i][1]]); if(i+1<P.length){ var L=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]), m=Math.ceil(L/1.2); for(k=1;k<m;k++) D.push([P[i][0]+(P[i+1][0]-P[i][0])*k/m,P[i][1]+(P[i+1][1]-P[i][1])*k/m]); } } roads.push({P:D,W:r.w/2}); });
  roads.forEach(function(r,ri){ for(i=0;i+1<r.P.length;i++){ var a=r.P[i], K=Math.floor(a[0]/C)+','+Math.floor(a[1]/C); (cell[K]||(cell[K]=[])).push(ri,i); } });
  /* (x,z) 를 덮는 다른 도로 중 가장 깊이 들어간 것 → [깊이(음수=안), 도로, 접선x, 접선z, 옆거리] */
  function inside(x,z,self){ var cx=Math.floor(x/C), cz=Math.floor(z/C), best=null; for(var a=-1;a<=1;a++) for(var b=-1;b<=1;b++){ var l=cell[(cx+a)+','+(cz+b)]; if(l) for(var q=0;q<l.length;q+=2){ if(l[q]===self) continue; var r=roads[l[q]], p=r.P[l[q+1]], n=r.P[l[q+1]+1], dx=n[0]-p[0], dz=n[1]-p[1], L2=dx*dx+dz*dz; if(L2<1e-6) continue; var u=((x-p[0])*dx+(z-p[1])*dz)/L2; if(u<-.001||u>1.001) continue; var ex=x-p[0]-dx*u, ez=z-p[1]-dz*u, d=Math.hypot(ex,ez)-r.W; if(d<.0&&(!best||d<best[0])){ var L=Math.sqrt(L2); best=[d,l[q],dx/L,dz/L,ex,ez]; } } } return best; }
  var A={p:[],i:[]}, E={p:[],i:[]}, used={};
  function corner(P0,d1,d2,room){ var key=Math.round(P0[0]/1.5)+','+Math.round(P0[1]/1.5); if(used[key]) return; var dot=d1[0]*d2[0]+d1[1]*d2[1]; if(dot>.88||dot<-.86) return;   // 거의 나란하거나 곧게 이어지는 곳은 둥글릴 모서리가 없다
    used[key]=1; for(var f=0;f<3;f++){ var r=Math.min(room,[4.2,2.8,1.7][f]), N=8, pts=[], bad=false; if(r<1.2) break;
      for(k=0;k<=N;k++){ var t=k/N, a=(1-t)*(1-t)*r, b=t*t*r, x=P0[0]+d1[0]*a+d2[0]*b, z=P0[1]+d1[1]*a+d2[1]*b; pts.push([x,z]); if(COL.inWater(x,z)){ bad=true; break; } var q=COL.resolve(x,z,.25); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>.05){ bad=true; break; } }
      if(bad) continue; var b0=A.p.length/3, c0=[P0[0]-(d1[0]+d2[0])*.35,P0[1]-(d1[1]+d2[1])*.35], g0=gy(c0[0],c0[1]); if(Math.abs(gy(pts[4][0],pts[4][1])-g0)>.8) break;
      /* 안쪽 점→곡선 부채꼴을 두 겹으로 나눠 땅을 따라간다 */
      A.p.push(c0[0],g0+.150,c0[1]); pts.forEach(function(p){ var mx=(p[0]+c0[0])/2, mz=(p[1]+c0[1])/2; A.p.push(mx,gy(mx,mz)+.150,mz,p[0],gy(p[0],p[1])+.150,p[1]); });
      for(k=0;k<N;k++){ var s=b0+1+k*2; A.i.push(b0,s,s+2, s,s+1,s+2, s+1,s+3,s+2); }
      var e0=E.p.length/3; pts.forEach(function(p,j){ var u=pts[Math.max(0,j-1)], v=pts[Math.min(N,j+1)], tx=v[0]-u[0], tz=v[1]-u[1], l=Math.hypot(tx,tz)||1, nx=-tz/l, nz=tx/l; if(nx*(P0[0]-p[0])+nz*(P0[1]-p[1])>0){ nx=-nx; nz=-nz; } var y=gy(p[0],p[1]); E.p.push(p[0],y+.10,p[1], p[0],y+.232,p[1], p[0],y+.232,p[1], p[0]-nx*.17,y+.232,p[1]-nz*.17); });
      for(k=0;k<N;k++){ var w=e0+k*4; E.i.push(w,w+1,w+4, w+1,w+5,w+4, w+2,w+3,w+6, w+3,w+7,w+6); }
      st.corners++; return; } st.skipped++; }
  roads.forEach(function(r,ri){ var P=r.P, n=P.length; if(n<4) return; for(var sg=-1;sg<=1;sg+=2){ var pin=null, px=0, pz=0; for(i=0;i<n;i++){ var a=P[Math.max(0,i-1)], b=P[Math.min(n-1,i+1)], tx=b[0]-a[0], tz=b[1]-a[1], l=Math.hypot(tx,tz)||1; tx/=l; tz/=l; var x=P[i][0]-tz*r.W*sg, z=P[i][1]+tx*r.W*sg, h=inside(x,z,ri), now=h||false;
        if(i&&!!now!==!!pin){ var In=now||pin, xo=now?px:x, zo=now?pz:z, xi=now?x:px, zi=now?z:pz, lo=0, hi=1; for(k=0;k<7;k++){ var m=(lo+hi)/2; if(inside(xo+(xi-xo)*m,zo+(zi-zo)*m,ri)) hi=m; else lo=m; }
          var P0=[xo+(xi-xo)*hi,zo+(zi-zo)*hi], out=now?-1:1, d1=[tx*out,tz*out], nx=-tz*sg, nz=tx*sg, B=inside(P0[0]+(xi-xo)*.06,P0[1]+(zi-zo)*.06,ri)||In, s2=(B[2]*nx+B[3]*nz)>0?1:-1, d2=[B[2]*s2,B[3]*s2], run2=now?i:n-1-i;
          corner(P0,d1,d2,Math.min(4.2,run2*1.0)); }
        pin=now; px=x; pz=z; } } });
  /* ③ 맞닿을 듯 벌어진 두 차도 사이의 얇은 풀밭 조각(1.7m 이하)을 아스팔트로 메운다 */
  var GAP=1.7, F={p:[],i:[]}; st.fill=0;
  roads.forEach(function(r,ri){ var P=r.P, n=P.length; if(n<3) return; for(var sg=-1;sg<=1;sg+=2){ var pv=null; for(i=0;i<n;i++){ var a=P[Math.max(0,i-1)], b=P[Math.min(n-1,i+1)], tx=b[0]-a[0], tz=b[1]-a[1], l=Math.hypot(tx,tz)||1, nx=-tz/l*sg, nz=tx/l*sg, ex=P[i][0]+nx*r.W, ez=P[i][1]+nz*r.W, hit=0, h; if(!inside(ex,ez,ri)){ hit=-1; for(k=1;k<=6;k++) if(inside(ex+nx*GAP*k/6,ez+nz*GAP*k/6,ri)){ hit=GAP*k/6; break; } }
        var cur=null; if(hit>=0){ var qx=ex+nx*(hit+.1), qz=ez+nz*(hit+.1), wx=ex-nx*.12, wz=ez-nz*.12, y0=gy(wx,wz), y1=gy(qx,qz); if(Math.abs(y0-y1)<.35&&!COL.inWater(ex+nx*hit/2,ez+nz*hit/2)) cur=[wx,y0+.150,wz,qx,y1+.150,qz,hit]; }
        if(cur&&pv&&(cur[6]>0||pv[6]>0)&&Math.hypot(cur[3]-pv[3],cur[5]-pv[5])<3.5){ var o=F.p.length/3; F.p.push(pv[0],pv[1],pv[2],pv[3],pv[4],pv[5],cur[0],cur[1],cur[2],cur[3],cur[4],cur[5]); F.i.push(o,o+1,o+2,o+1,o+3,o+2); st.fill++; }
        pv=cur; } } });
  /* ④ 물 위를 지나는 차도 가장자리에 다리 난간(돌 받침 + 가로대 + 기둥). 다른 도로와 만나는 곳은 비운다 */
  function rails(){ var WM=window.WATERMASK; if(!WM) return 0; var B={p:[],i:[]}, S={p:[],i:[]}, cnt=0, HC={};
    roads.forEach(function(r){ r.P.forEach(function(q){ var K=Math.floor(q[0]/11)+','+Math.floor(q[1]/11); (HC[K]||(HC[K]=[])).push(q[0],q[1],r.W); }); });
    function clear(x,z,m){ var a=Math.floor(x/11), b=Math.floor(z/11); for(var u=-1;u<2;u++) for(var v=-1;v<2;v++){ var l=HC[(a+u)+','+(b+v)]; if(l) for(var q=0;q<l.length;q+=3){ var dx=l[q]-x, dz=l[q+1]-z, R=l[q+2]+m; if(dx*dx+dz*dz<R*R) return false; } } return true; }
    function wall(q,a,b,y0,y1,t){ var o=q.p.length/3; [a,b].forEach(function(e){ var x=e[0], z=e[1], g=e[4], X=x+e[2]*t, Z=z+e[3]*t; q.p.push(x,g+y0,z, x,g+y1,z, x,g+y1,z, X,g+y1,Z, X,g+y1,Z, X,g+y0,Z); }); for(var f=0;f<3;f++) q.i.push(o+f*2,o+f*2+1,o+f*2+6, o+f*2+1,o+f*2+7,o+f*2+6); }
    roads.forEach(function(r,ri){ var P=r.P, n=P.length; if(n<4||r.W<2.6) return; for(var sg=-1;sg<=1;sg+=2){ var pv=null, run2=0; for(i=0;i<n;i++){ var a=P[Math.max(0,i-1)], b=P[Math.min(n-1,i+1)], tx=b[0]-a[0], tz=b[1]-a[1], l=Math.hypot(tx,tz)||1, nx=-tz/l*sg, nz=tx/l*sg, off=r.W+.22, x=P[i][0]+nx*off, z=P[i][1]+nz*off, cur=null;
          if(WM(x+nx*1.2,z+nz*1.2)&&clear(x,z,.05)&&clear(x+nx*1.5,z+nz*1.5,.05)) cur=[x,z,nx,nz,gy(x,z)];
          if(cur&&pv){ wall(B,pv,cur,.05,.34,.22); wall(S,pv,cur,.78,.86,.10); wall(S,pv,cur,.55,.60,.06); if(run2++%2===0){ var k2=.05, e=[cur[0]+tx/l*k2*2,cur[1]+tz/l*k2*2,nx,nz,cur[4]]; wall(S,cur,e,.30,.84,.09); wall(S,e,cur,.30,.84,.09); } cnt++; } pv=cur; } } });
    mk(B,0xb9b4a8,0,'rs_rail'); mk(S,0x8d979e,0,'rs_rail'); return cnt; }
  /* ⑤ 노면인데 물로 판정되는 틈: 다리로 등록해 차가 빠지거나 멈추지 않게 */
  st.dry=0; roads.forEach(function(r){ var P=r.P, n=P.length; for(i=0;i<n;i++){ var a=P[Math.max(0,i-1)], b=P[Math.min(n-1,i+1)], tx=b[0]-a[0], tz=b[1]-a[1], l=Math.hypot(tx,tz)||1; for(var f=-.92;f<=.93;f+=.23){ var x=P[i][0]-tz/l*r.W*f, z=P[i][1]+tx/l*r.W*f; if(COL.inWater(x,z)){ COL.bridge(x,z,.9,.9); st.dry++; } } } });
  if(grp){ G.scene.remove(grp); grp.traverse(function(o){ if(o.geometry) o.geometry.dispose(); }); } grp=new T.Group(); grp.name='roadsmooth'; G.scene.add(grp);
  function mk(q,c,po,nm){ if(!q.i.length) return; var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(q.p,3)); g.setIndex(q.i); g.computeVertexNormals(); var N=g.attributes.normal; for(var j=0;j<N.count;j++) if(N.getY(j)<0) N.setXYZ(j,-N.getX(j),-N.getY(j),-N.getZ(j)); var m=G.mat(c,{roughness:.95}); m.polygonOffset=true; m.polygonOffsetFactor=m.polygonOffsetUnits=po; m.side=T.DoubleSide; var me=new T.Mesh(g,m); me.name=nm; me.receiveShadow=true; grp.add(me); }
  mk(A,0x585b63,-16,'rs_asp'); mk(E,0xa8a49a,-17,'rs_curb'); mk(F,0x585b63,-16,'rs_asp'); st.rail=rails(); st.ms=Math.round(performance.now()-t0); }
window.G3.register('roadsmooth',{build:function(){},update:function(dt,G){ G=G&&G.scene?G:window.G3; if(grp) grp.visible=!G.state||G.state().MODE==='hub'; var n=(window.ROADS2||[]).length; if(!n||n===done) return; if(n!==seen){ seen=n; wait=0; return; } if(++wait<6) return; var W=window.WALKLIFT; if(!graded&&W&&!W.ready&&!W.off&&wait<4000) return; try{ run(G); }catch(e){ done=n; console.warn('[roadsmooth]',e); } window.ROADSMOOTH.done=true; }});
})();
