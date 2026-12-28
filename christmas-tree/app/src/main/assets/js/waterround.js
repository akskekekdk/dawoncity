/* waterround.js — 🌊 강·호수를 둥글고 자연스럽게
 *  · 직사각형 호수/연못 → 모서리가 둥근 타원형(가우시안 블러 후 경계)으로 바꾼다.
 *  · 직선 띠 모양 강(지역 사이 물길) → 완만하게 굽이치고 폭이 변하는 강으로 바꾼다.
 *  · 충돌(COL.overrideWater)과 화면(알파 텍스처 물판)을 같은 래스터 필드에서 만들어 서로 정확히 일치.
 *  이미 둥근 연못·바다 벽 등은 건드리지 않는다. */
(function(){
'use strict';
if(!window.G3||!window.COL||!window.COL.overrideWater) return;
var COL=window.COL, ST=2, X0=-306, Z0=-20, NX=313, NZ=546, XE=300;   /* 물 판정은 x≤300 칸까지, 그림은 302 까지. 그 동쪽은 layout_world.js 의 강둑(L.annex.shore)이 이어받는다 */
var W=null, F=null, A=null, MOD=null, DEEP=null, info={comps:0,lakes:0,rivers:0,skipped:0};

function idx(ix,iz){ return iz*NX+ix; }
function boxBlur(src,w,h,r){ // 분리형 박스 블러(Float32)
  var tmp=new Float32Array(w*h), out=new Float32Array(w*h), x, y, k, s, n=2*r+1;
  for(y=0;y<h;y++){ s=0; for(k=-r;k<=r;k++) s+=src[y*w+Math.min(w-1,Math.max(0,k))]; for(x=0;x<w;x++){ tmp[y*w+x]=s/n; s+=src[y*w+Math.min(w-1,x+r+1)]-src[y*w+Math.max(0,x-r)]; } }
  for(x=0;x<w;x++){ s=0; for(k=-r;k<=r;k++) s+=tmp[Math.min(h-1,Math.max(0,k))*w+x]; for(y=0;y<h;y++){ out[y*w+x]=s/n; s+=tmp[Math.min(h-1,y+r+1)*w+x]-tmp[Math.max(0,y-r)*w+x]; } }
  return out; }
function blur3(src,w,h,r){ var a=boxBlur(src,w,h,r); a=boxBlur(a,w,h,r); return boxBlur(a,w,h,r); }

function compute(){
  if(W) return; var i,j;
  // 지역 사이 물길(fillmap)은 아직 등록 전이므로 먼저 등록해 둔다
  [[743,759],[901,917],[458,467]].forEach(function(g){ COL.water(function(x,z){ return z>g[0]&&z<g[1]; }); });
  W=new Uint8Array(NX*NZ); for(j=0;j<NZ;j++) for(i=0;i<NX;i++) W[idx(i,j)]=COL.rawWater(X0+i*ST,Z0+j*ST)?1:0;
  F=new Uint8Array(W); A=new Uint8Array(NX*NZ); MOD=new Uint8Array(NX*NZ); DEEP=new Float32Array(NX*NZ);
  // 수정 대상(알려진 직사각형 물): 호수 박스와 지역 사이 강 띠
  var ANCH=[[-40,799],[-52,797],[-10,961],[-5,912],[27,299],[23,380]];   // 선착장·유람선 정류장 주변은 강을 옮기지 않음
  function taper(xw,z0,z1){ var t=Math.min(1,Math.max(0,(288-Math.abs(xw))/50)); for(var an=0;an<ANCH.length;an++){ if(ANCH[an][1]>z0-24&&ANCH[an][1]<z1+24) t=Math.min(t,Math.min(1,Math.max(0,(Math.abs(xw-ANCH[an][0])-12)/40))); } return t; }
  var LAKES=[[2,150,330,457],[146,212,56,124]], LAKE_MOUTH=[null,[181,104,183,121,5.4]], BUSYL=function(x,z){ var q=COL.resolve(x,z,0.8); if(Math.abs(q[0]-x)+Math.abs(q[1]-z)>0.05) return true; var B=window.BLD_REG||[]; for(var i=0;i<B.length;i++){ var b=B[i]; if(isFinite(b.hw)&&Math.abs(x-b.x)<b.hw+3&&Math.abs(z-b.z)<b.hd+3) return true; } return false; }, BANDS=[[457,472],[602,623],[739,763],[797,839],[897,921],[957,975]];
  function boxCells(x0,x1,z0,z1){ var out=[]; for(var jz=Math.max(0,Math.floor((z0-Z0)/ST));jz<=Math.min(NZ-1,Math.ceil((z1-Z0)/ST));jz++) for(var ix=Math.max(0,Math.floor((x0-X0)/ST));ix<=Math.min(NX-1,Math.ceil((x1-X0)/ST));ix++) out.push(idx(ix,jz)); return out; }
  var owned=new Uint8Array(NX*NZ);
  function mark(cells,pad){ cells.forEach(function(c){ owned[c]=1; }); }
  LAKES.forEach(function(L,li){
    var cells=boxCells(L[0],L[1],L[2],L[3]), mx0=1e9,mx1=-1,mz0=1e9,mz1=-1, nW=0; var WB={}; cells.forEach(function(c){ var cx0=c%NX, cz0=(c-cx0)/NX; if(W[c]&&!COL.onBridge(X0+cx0*ST,Z0+cz0*ST)) WB[c]=1; });
    /* 두 물판 사이에 남은 폭 6m 이하의 곧은 땅 틈은 물로 잇는다(호수를 가로지르던 풀 띠) */ var fillC=[]; cells.forEach(function(c){ var cx1=c%NX, cz1=(c-cx1)/NX; if(WB[c]||cx1<3||cx1>NX-4||COL.onBridge(X0+cx1*ST,Z0+cz1*ST)) return; if((WB[c-1]||WB[c-2])&&(WB[c+1]||WB[c+2])) fillC.push(c); }); fillC.forEach(function(c){ var n4=0; for(var q=-4;q<=4;q++) if(fillC.indexOf(c+q*NX)>=0) n4++; if(n4>=6){ WB[c]=1; W[c]=1; info.gap=(info.gap||0)+1; } });   // 다리판(땅 타일·부두) 위는 호수가 아니다
    cells.forEach(function(c){ if(WB[c]){ nW++; var cx=c%NX, cz=(c-cx)/NX; if(cx<mx0)mx0=cx; if(cx>mx1)mx1=cx; if(cz<mz0)mz0=cz; if(cz>mz1)mz1=cz; } }); if(nW<200) return;
    // 호수 윤곽: 원래 물 상자에 내접하는 타원 + 부드러운 반경 변화(2·3·5차 조화) → 직각 모서리 없이 동그란 호숫가.
    // 상자 안의 원래 육지(다리·부두 줄, 섬)는 그대로 육지로 두고, 상자 모서리 물만 걷어낸다(호수는 줄어들기만 함).
    var w=mx1-mx0+1, h=mz1-mz0+1, ccx=(mx0+mx1)/2, ccz=(mz0+mz1)/2, ea=w/2, eb=h/2, ph=li*1.7+0.4, minR=Math.min(ea,eb);
    function radF(th){ return 0.945+0.032*Math.sin(2*th+ph)+0.02*Math.sin(3*th+ph*2.3)+0.011*Math.sin(5*th+ph*0.7); }
    (window.WATERROUND_LAKES=window.WATERROUND_LAKES||[]).push({cx:X0+ccx*ST,cz:Z0+ccz*ST,ea:ea*ST,eb:eb*ST,ph:ph,rad:radF,mouth:LAKE_MOUTH[li]||null});   // 호안 장식(lakeshore)이 윤곽을 따라가도록 공개
    var mouth=LAKE_MOUTH[li];   // 하천이 들어오는 입구(작은 물길로 호수와 잇는다)
    var mxc=mouth?(mouth[0]-X0)/ST:0, mzc=mouth?(mouth[1]-Z0)/ST:0, mxe=mouth?(mouth[2]-X0)/ST:0, mze=mouth?(mouth[3]-Z0)/ST:0, mhw=mouth?mouth[4]/ST:0;
    cells.forEach(function(c){ var cx=c%NX, cz=(c-cx)/NX; if(owned[c]||!WB[c]) return;
      var dx=(cx-ccx)/ea, dz=(cz-ccz)/eb, rho=Math.hypot(dx,dz)||1e-6, th=Math.atan2(dz,dx), dm=(radF(th)-rho)*Math.hypot(dx*ea,dz*eb)/rho*ST;   // 경계까지 거리(m, 안쪽 +)
      if(mouth){ var vx=mxe-mxc, vz=mze-mzc, tt=Math.max(0,Math.min(1,((cx-mxc)*vx+(cz-mzc)*vz)/(vx*vx+vz*vz))), dd=(mhw-Math.hypot(cx-mxc-tt*vx,cz-mzc-tt*vz))*ST; if(dd>dm) dm=dd; }
      var av=Math.max(0,Math.min(255,Math.round(128+dm*70))); if(av>0){ A[c]=Math.max(A[c],av); MOD[c]=1; DEEP[c]=Math.max(DEEP[c],Math.max(0,dm)/Math.max(6,minR*ST*0.55)); } });
    if(mouth){ var mc0=Math.floor(Math.min(mxc,mxe)-mhw-2), mc1=Math.ceil(Math.max(mxc,mxe)+mhw+2), mz0b=Math.floor(Math.min(mzc,mze)-mhw-2), mz1b=Math.ceil(Math.max(mzc,mze)+mhw+2);
      for(var jz=Math.max(0,mz0b); jz<=Math.min(NZ-1,mz1b); jz++) for(var ix=Math.max(0,mc0); ix<=Math.min(NX-1,mc1); ix++){ var gi2=idx(ix,jz); if(owned[gi2]||A[gi2]>128) continue; var vx2=mxe-mxc, vz2=mze-mzc, t2=Math.max(0,Math.min(1,((ix-mxc)*vx2+(jz-mzc)*vz2)/(vx2*vx2+vz2*vz2))), d2=(mhw-Math.hypot(ix-mxc-t2*vx2,jz-mzc-t2*vz2))*ST; if(d2<=-1.5) continue; var av2=Math.max(0,Math.min(255,Math.round(128+d2*70))); if(av2>0&&(W[gi2]||!COL.rawWater(X0+ix*ST,Z0+jz*ST)&&!BUSYL(X0+ix*ST,Z0+jz*ST))){ A[gi2]=Math.max(A[gi2],av2); MOD[gi2]=1; DEEP[gi2]=Math.max(DEEP[gi2],0.15); } } }
    cells.forEach(function(c){ owned[c]=1; MOD[c]=1; if(W[c]) F[c]=0; }); info.lakes++; });
  BANDS.forEach(function(Bd,bi){
    var z0=Bd[0], z1=Bd[1], ph=bi*1.9+0.7, amp=6, pad=14, bz0=Math.max(0,Math.floor((z0-Z0)/ST)-pad), bz1=Math.min(NZ-1,Math.ceil((z1-Z0)/ST)+pad), bw=NX, bh=bz1-bz0+1, loc=new Float32Array(bw*bh), any=false;
    var cells=boxCells(-290,312,z0,z1);
    cells.forEach(function(c){ if(!W[c]||owned[c]) return; var cx=c%NX, cz=(c-cx)/NX, xw=X0+cx*ST, edge=Math.min(1,Math.max(0,(288-Math.abs(xw))/50)); for(var an=0;an<ANCH.length;an++){ if(ANCH[an][1]>z0-24&&ANCH[an][1]<z1+24) edge=Math.min(edge,Math.min(1,Math.max(0,(Math.abs(xw-ANCH[an][0])-12)/40))); } var sh=Math.round((amp*edge*(Math.sin(xw/57+ph)*0.65+Math.sin(xw/23+ph*2.1)*0.35))/ST), nz2=cz+sh; if(nz2<bz0||nz2>bz1) return; loc[(nz2-bz0)*bw+cx]=1; any=true; });
    if(!any) return; var S2=boxBlur(boxBlur(loc,bw,bh,2),bw,bh,2);
    for(var z=0;z<bh;z++) for(var x=0;x<bw;x++){ var xw2=X0+x*ST; if(xw2<-290||xw2>XE+2) continue; var gi=idx(x,bz0+z), iso=0.5+0.18*taper(xw2,z0,z1)*Math.sin(xw2/41+ph*1.7), v=S2[z*bw+x]; if(owned[gi]) continue; var av=Math.max(0,Math.min(255,Math.round(128+(v-iso)*500))); if(av>0){ A[gi]=Math.max(A[gi],av); if(xw2<=XE) MOD[gi]=1; } }
    cells.forEach(function(c){ if(X0+(c%NX)*ST>XE) return; MOD[c]=1; if(W[c]&&!owned[c]) F[c]=0; }); info.rivers++; });
  for(i=0;i<NX*NZ;i++){ if(A[i]>128) F[i]=1; }
  COL.overrideWater(function(x,z){ if(x>7&&x<69&&z>326&&z<340&&window.YEOSEA&&YEOSEA(x,z)) return true; /* 여수 앞바다 끝자락: 물은 보이는데 걸어졌다 */ var ix=Math.round((x-X0)/ST), iz=Math.round((z-Z0)/ST); if(ix<0||iz<0||ix>=NX||iz>=NZ) return undefined; var k=iz*NX+ix; if(!MOD[k]) return undefined; return F[k]===1; });
  window.__water=info; window.WATERMASK=function(x,z){ var ix=Math.round((x-X0)/ST), iz=Math.round((z-Z0)/ST); return ix>=0&&iz>=0&&ix<NX&&iz<NZ&&A[iz*NX+ix]>128; };   // 화면에 물로 보이는 곳(다리 밑 포함)
}

var made=false;
function mesh(G){
  if(made||!W) return; made=true; var T=G.THREE, y;
  var any=false; for(var i=0;i<A.length;i++) if(A[i]){ any=true; break; } if(!any) return;
  var data=new Uint8Array(NX*NZ*4); for(var iz=0;iz<NZ;iz++) for(var ix=0;ix<NX;ix++){ var r=(NZ-1-iz)*NX+ix, a=A[iz*NX+ix]; var dp=Math.min(1,DEEP[iz*NX+ix]); dp=dp*dp*(3-2*dp); data[r*4]=Math.round(255*(1-0.30*dp)); data[r*4+1]=Math.round(255*(1-0.20*dp)); data[r*4+2]=Math.round(255*(1-0.08*dp)); data[r*4+3]=a; }
  var tex=new T.DataTexture(data,NX,NZ,T.RGBAFormat); tex.magFilter=T.LinearFilter; tex.minFilter=T.LinearFilter; tex.generateMipmaps=false; tex.needsUpdate=true;
  var wd=NX*ST, hd=NZ*ST, geo=new T.PlaneGeometry(wd,hd,40,80), mat=G.mat(0x4a8ac8,{roughness:0.2,metalness:0.1});
  mat.map=tex; mat.alphaTest=0.5; mat.polygonOffset=true; mat.polygonOffsetFactor=-15; mat.polygonOffsetUnits=-15; /* 도로(-16)보다 뒤: 다리 위 노면을 물이 덮지 않게 */ mat.side=T.DoubleSide; mat.needsUpdate=true;
  var m=new T.Mesh(geo,mat); m.rotation.x=-Math.PI/2; m.position.set(X0-ST/2+wd/2, 0.14, Z0-ST/2+hd/2); m.name='waterround'; m.frustumCulled=false; G.scene.add(m); window.__wrMesh=m;
  // 대체된 직사각형 물판은 숨김
  var hid=0; G.scene.traverse(function(o){ if(o===m||!o.isMesh||!o.geometry||o.geometry.type!=='PlaneGeometry'||!o.material||!o.material.color) return; var c=o.material.color; if(!(c.b>c.r+0.15&&c.b>=c.g-0.05)) return; o.geometry.computeBoundingBox(); var bb=o.geometry.boundingBox, sx=bb.max.x-bb.min.x, sy=bb.max.y-bb.min.y; if(sx<14||sy<6) return; var wp=new T.Vector3(); o.getWorldPosition(wp); if(Math.abs(o.rotation.x+Math.PI/2)>0.01) return;
    var cx=wp.x+(bb.max.x+bb.min.x)/2, cz=wp.z-(bb.max.y+bb.min.y)/2, ix=Math.round((cx-X0)/ST), iz=Math.round((cz-Z0)/ST); if(ix<0||iz<0||ix>=NX||iz>=NZ) return; if(MOD[iz*NX+ix]){ o.visible=false; hid++; } });
  info.hidden=hid; }

window.WATERROUND={compute:compute,info:info};
G3.register('waterround',{ build:function(G){ }, update:function(dt,G){ if(W&&!made) mesh(G); if(window.__wrMesh) window.__wrMesh.visible=G.state().MODE==='hub'; } });
})();
