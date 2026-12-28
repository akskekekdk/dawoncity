/* paint.js — 🎨 페인트 스튜디오: 건물 · 사람 · 바닥 · 방 안 — 눈에 보이는 건 전부 직접 칠하고 도배
 *  🪣 칠하기  조각(벽·지붕·문…) / 같은 색 전부 / 통째로(음영 유지) — 사람은 상의·하의·신발·피부·머리색까지
 *  🧱 도배    줄무늬·체크·벽돌·꽃·하트… 무늬를 벽·지붕·바닥에 깔기 (바닥은 끊김 없이 이어지는 타일)
 *  🖌️ 붓      아무 면에나 자유롭게 그리기  ·  ⭐ 스티커(이모지·글씨)  ·  🧪 스포이드  ·  🧽 지우개
 *  원리: 곡면 월드 셰이더를 보정한 레이캐스트로 탭한 곳을 찾고, 병합 지오메트리(CG.bake)는 "조각" 단위로 정점색을 바꿈.
 *        무늬·붓·스티커는 면 위에 얹는 데칼(batch 메시). 저장: localStorage 'paint1' — 다시 켜도 유지(마을·건물 안 모두).
 */
(function(){
'use strict';
if(!window.G3||!window.T2||!window.T2.ac||!window.engine3d) return;
var T2=window.T2, T=window.THREE, PI=Math.PI, toast=T2.toast, G=window.G3, CG=T2.cg;
var KEY='paint1', OFF=0.02;
var SAVE={fills:[],dec:{}}; try{ var raw=localStorage.getItem(KEY); if(raw) SAVE=Object.assign(SAVE,JSON.parse(raw)); }catch(e){} SAVE.fills=SAVE.fills||[]; SAVE.dec=SAVE.dec||{};
var saveT=null; function persist(){ clearTimeout(saveT); saveT=setTimeout(function(){ try{ localStorage.setItem(KEY,JSON.stringify(SAVE)); }catch(e){ toast('🎨 저장 공간이 가득 찼어요'); } },350); }
function lin(hex){ return new T.Color(hex).convertSRGBToLinear(); }
function hexs(c){ return '#'+('000000'+c.toString(16)).slice(-6); }
function h6(c){ return ('000000'+c.toString(16)).slice(-6); }
function rd(x){ return Math.round(x*100)/100; }
function GHf(x,z){ try{ return window.GH?GH(x,z):0; }catch(e){ return 0; } }
function lum(c){ return .3*c.r+.59*c.g+.11*c.b; }

function flushNow(){ try{ localStorage.setItem(KEY,JSON.stringify(SAVE)); }catch(e){} }
window.addEventListener('pagehide',flushNow); document.addEventListener('visibilitychange',function(){ if(document.hidden) flushNow(); });
/* ───────────── 상태 ───────────── */
var S={on:false,tool:'fill',scope:0,color:0xe8453f,size:.6,cell:1,tile:3,pat:'stripe',pc1:0xf4ead0,pc2:0xe8453f,stk:'🌸',moveMode:false,fold:false};
var UNDO=[], IDC=0, MOD=new Set(), IDX=null, inited=false, frames=0;
Object.keys(SAVE.dec).forEach(function(c){ SAVE.dec[c].forEach(function(r){ if(r.id>IDC) IDC=r.id; }); });
function ctxNow(){ var e=window.engine3d; if(!e) return 'hub'; try{ if(e.mode()==='room') return e._info().room||'room'; }catch(x){} return 'hub'; }
function ctxOf(o){ for(var p=o;p;p=p.parent) if(p.userData&&p.userData.roomId) return p.userData.roomId; return 'hub'; }

/* ───────────── 레이캐스트(곡면 셰이더 보정) ───────────── */
var DYN_NAMES={car:1,balloon:1,transit:1,events:1,events2:1,weather:1};
function dynRoots(){ var m=new Map(), c=G.chars||{}; Object.keys(c).forEach(function(k){ if(c[k]&&c[k].group) m.set(c[k].group,'ch:'+k); }); try{ var RT=T2.vil.RT; Object.keys(RT).forEach(function(id){ if(RT[id]&&RT[id].g) m.set(RT[id].g,'v:'+id); }); }catch(e){} return m; }
function walk(o,out,cam,dm){ if(!o.visible) return; if(o.userData&&(o.userData.decal||o.userData.nopick)) return;
  if(o.isMesh&&!o.isInstancedMesh){ var m=o.material; if(m&&!Array.isArray(m)&&m.visible!==false&&!(m.transparent&&m.opacity<.3)){ var g=o.geometry; if(g){ if(!g.boundingSphere) g.computeBoundingSphere(); var bs=g.boundingSphere; if(bs){ var sc=o.matrixWorld.getMaxScaleOnAxis(), d=cam.distanceTo(new T.Vector3().copy(bs.center).applyMatrix4(o.matrixWorld))-bs.radius*sc; if(d<130) out.push(o); } } } }
  for(var i=0;i<o.children.length;i++) walk(o.children[i],out,cam,dm); }
function cands(){ var out=[], cam=G.camera.position; G.scene.updateMatrixWorld(true); G.scene.children.forEach(function(c){ walk(c,out,cam); }); return out; }
/* 마을 전체를 합친 큰 묶음: '골라 그리기'(nearcull)가 나눠 둔 24m 칸 가운데 광선 토막이 지나는 칸의 삼각형만 잰다. 통째로 재면 한 번 누르는 데 1초가 넘게 걸린다 */
var _im=null, _ray=null, _pa=null;
function bigHit(r,a,b,dir,len){ var c=window.NEARCULL.cfg, o=r.o, P=o.geometry.attributes.position, S=r.src, B=r.b, pad=c.CLS[r.c]+.5, x0=Math.min(a.x,b.x)-pad, x1=Math.max(a.x,b.x)+pad, z0=Math.min(a.z,b.z)-pad, z1=Math.max(a.z,b.z)+pad, best=null, bd=len+.002, sd=o.material&&o.material.side; if(!_im){ _im=new T.Matrix4(); _ray=new T.Ray(); _pa=[new T.Vector3(),new T.Vector3(),new T.Vector3(),new T.Vector3(),new T.Vector3()]; } _im.copy(o.matrixWorld).invert(); _ray.origin.copy(a); _ray.direction.copy(dir); _ray.applyMatrix4(_im);
  for(var i=0;i<B.ids.length;i++){ var id=B.ids[i]; if(id!==c.NC){ var cx=c.X0+(id%c.NX)*c.C, cz=c.Z0+Math.floor(id/c.NX)*c.C; if(cx>x1||cx+c.C<x0||cz>z1||cz+c.C<z0) continue; }
    for(var q=B.at[i],e=q+B.num[i];q<e;q++){ var A=S[q*3], D=S[q*3+1], E=S[q*3+2]; _pa[0].fromBufferAttribute(P,A); _pa[1].fromBufferAttribute(P,D); _pa[2].fromBufferAttribute(P,E); var h=sd===T.BackSide?_ray.intersectTriangle(_pa[2],_pa[1],_pa[0],true,_pa[3]):_ray.intersectTriangle(_pa[0],_pa[1],_pa[2],sd!==T.DoubleSide,_pa[3]); if(!h) continue; _pa[4].copy(h).applyMatrix4(o.matrixWorld); var ds=_pa[4].distanceTo(a); if(ds<bd){ bd=ds; best={distance:ds,point:_pa[4].clone(),object:o,face:{a:A,b:D,c:E,normal:new T.Vector3().crossVectors(_pa[2].clone().sub(_pa[1]),_pa[0].clone().sub(_pa[1])).normalize()}}; } } }
  return best; }
function pickAt(cx,cy,list){ var cam=G.camera; cam.updateMatrixWorld(); var k=G.curve?G.curve():0.0042, nx=cx/window.innerWidth*2-1, ny=-(cy/window.innerHeight)*2+1, ty=Math.tan(cam.fov*PI/360), tx=ty*cam.aspect;
  function V(t){ return new T.Vector3(nx*tx*t,ny*ty*t+k*t*t,-t).applyMatrix4(cam.matrixWorld); }
  list=list||cands(); var bigs=list._big, rest=list._rest; if(!bigs){ bigs=[]; rest=[]; var NCR=window.NEARCULL&&NEARCULL.rec&&NEARCULL.cfg?NEARCULL.rec:null; list.forEach(function(o){ var r=NCR&&NCR(o); if(r&&r.src) bigs.push(r); else rest.push(o); }); list._big=bigs; list._rest=rest; } var rc=new T.Raycaster(), t0=.25, N=32, tmax=120, r=Math.pow(tmax/t0,1/N), a=V(t0);
  for(var i=0;i<N;i++){ var t1=t0*Math.pow(r,i+1), b=V(t1), d=b.clone().sub(a), len=d.length(); d.normalize(); rc.set(a,d); rc.near=0; rc.far=len+.002; var hits=rc.intersectObjects(rest,false); for(var bi=0;bi<bigs.length;bi++){ var bh=bigHit(bigs[bi],a,b,d,len); if(bh) hits.push(bh); } if(bigs.length&&hits.length>1) hits.sort(function(p,q){ return p.distance-q.distance; });
    for(var j=0;j<hits.length;j++){ var h=hits[j]; if(!h.face) continue; var nm=new T.Matrix3().getNormalMatrix(h.object.matrixWorld), n=h.face.normal.clone().applyMatrix3(nm).normalize(); if(n.dot(d)>0) n.negate(); h.wn=n; h.dir=d; return h; }
    a=b; }
  return null; }

/* ───────────── 조각(ref): 병합 메시의 한 부품 / 일반 메시 / 움직이는 인물 ───────────── */
var DM=null;
function dynOf(o){ for(var p=o;p;p=p.parent){ if(DM&&DM.has(p)) return {root:p,id:DM.get(p)}; if(p.name&&DYN_NAMES[p.name]) return {root:p,id:null}; } return null; }
function refOfHit(h){ var o=h.object, P=o.userData.parts, ref; DM=dynRoots();
  if(P&&P.length){ var v=h.face.a, lo=0, hi=P.length/8-1; while(lo<hi){ var mid=(lo+hi+1)>>1; if(P[mid*8]<=v) lo=mid; else hi=mid-1; } ref={t:'b',mesh:o,i:lo}; } else ref={t:'m',mesh:o};
  var d=dynOf(o); if(d){ ref.dyn=d; ref.t=ref.t==='b'?'b':'m'; } return ref; }
function flat(root){ var a=[]; root.traverse(function(o){ if(o.isMesh&&!o.userData.fx&&!o.userData.decal&&!o.isInstancedMesh) a.push(o); }); return a; }
function keyOf(ref){ var m=ref.mesh; if(ref.dyn){ if(!ref.dyn.id) return null; return 'd|'+ref.dyn.id+'|'+flat(ref.dyn.root).indexOf(m); }
  m.updateWorldMatrix(true,false); var c, tag; if(ref.t==='b'){ var P=m.userData.parts, i=ref.i*8; c=new T.Vector3(P[i+2],P[i+3],P[i+4]).applyMatrix4(m.matrixWorld); tag='b'+P[i+1]; } else { c=new T.Vector3().setFromMatrixPosition(m.matrixWorld); var g=m.geometry; tag='m'+(g.attributes.position?g.attributes.position.count:0)+'s'+Math.round(m.matrixWorld.getMaxScaleOnAxis()*10); }
  return tag+'|'+ctxOf(m)+'|'+Math.round(c.x*10)+','+Math.round(c.y*10)+','+Math.round(c.z*10); }
function sizeOf(ref){ var m=ref.mesh, s=m.matrixWorld.getMaxScaleOnAxis(); if(ref.t==='b'){ var P=m.userData.parts, i=ref.i*8; return Math.max(P[i+5],P[i+6],P[i+7])*s; } var g=m.geometry; if(!g.boundingBox) g.computeBoundingBox(); var b=g.boundingBox; return Math.max(b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z)*s; }
function colorOf(ref,orig){ var m=ref.mesh; if(ref.t==='b'){ var P=m.userData.parts, s=P[ref.i*8], src=(orig&&m.userData.col0)||m.geometry.attributes.color.array; return new T.Color(src[s*3],src[s*3+1],src[s*3+2]); } var mat=(orig&&m.userData.m0)||m.material; return mat.color?mat.color.clone():new T.Color(1,1,1); }
function setColor(ref,c){ var m=ref.mesh;
  if(ref.t==='b'){ var ca=m.geometry.attributes.color, P=m.userData.parts, s=P[ref.i*8], n=P[ref.i*8+1]; if(!m.userData.col0) m.userData.col0=new Float32Array(ca.array); MOD.add(m); for(var v=s;v<s+n;v++) ca.setXYZ(v,c.r,c.g,c.b); ca.needsUpdate=true; }
  else { if(!m.userData.m0){ m.userData.m0=m.material; var nm=m.material.clone(); try{ G.curveMat(nm); }catch(e){} m.material=nm; MOD.add(m); } m.material.color.copy(c); } }
function resetRef(ref){ var m=ref.mesh; if(ref.t==='b'){ if(!m.userData.col0) return; var ca=m.geometry.attributes.color, P=m.userData.parts, s=P[ref.i*8], n=P[ref.i*8+1], o=m.userData.col0; for(var v=s;v<s+n;v++) ca.setXYZ(v,o[v*3],o[v*3+1],o[v*3+2]); ca.needsUpdate=true; } else if(m.userData.m0){ m.material.color.copy(m.userData.m0.color); } }
function restoreAll(){ MOD.forEach(function(m){ if(m.userData.col0){ var ca=m.geometry.attributes.color; ca.array.set(m.userData.col0); ca.needsUpdate=true; } if(m.userData.m0){ var cur=m.material; m.material=m.userData.m0; m.userData.m0=null; try{ cur.dispose(); }catch(e){} } }); MOD.clear(); }
function objRoot(ref){ if(ref.dyn) return ref.dyn.root; var chain=[]; for(var o=ref.mesh;o&&o!==G.scene;o=o.parent) chain.unshift(o); return chain.length>=3?chain[1]:chain[chain.length-1]; }
function gather(root){ var out=[]; root.traverse(function(o){ if(out.length>9000||!o.isMesh||o.userData.fx||o.userData.decal||o.isInstancedMesh) return; var P=o.userData.parts; if(P&&P.length){ for(var i=0;i<P.length/8;i++) out.push({t:'b',mesh:o,i:i}); } else out.push({t:'m',mesh:o}); }); return out; }
function expand(ref,sc){ if(!sc) return [ref]; var all=gather(objRoot(ref)).filter(function(r){ return sizeOf(r)<=40; }); if(sc===2) return all; var hc=colorOf(ref,true); return all.filter(function(r){ var c=colorOf(r,true); return Math.abs(c.r-hc.r)+Math.abs(c.g-hc.g)+Math.abs(c.b-hc.b)<.1; }); }
function applyRefs(ref,op){ var list=expand(ref,op.sc); if(op.r){ list.forEach(resetRef); return list.length; }
  var tc=lin(op.c); if(op.sc===2){ var Lh=lum(colorOf(ref,true)); list.forEach(function(r){ var f=Math.max(.5,Math.min(1.5,(lum(colorOf(r,true))+.12)/(Lh+.12))); setColor(r,new T.Color(Math.min(1,tc.r*f),Math.min(1,tc.g*f),Math.min(1,tc.b*f))); }); } else list.forEach(function(r){ setColor(r,tc); });
  return list.length; }
function buildIdx(){ var M=new Map(); G.scene.traverse(function(o){ if(!o.isMesh||o.userData.fx||o.userData.decal||o.isInstancedMesh) return; for(var p=o;p;p=p.parent) if(p.name&&DYN_NAMES[p.name]) return; var P=o.userData.parts, list=[]; if(P&&P.length){ for(var i=0;i<P.length/8;i++) list.push({t:'b',mesh:o,i:i}); } else list.push({t:'m',mesh:o}); list.forEach(function(r){ var k=keyOf(r); if(!M.has(k)) M.set(k,[]); M.get(k).push(r); }); }); return M; }
function resolve(k){ if(k.indexOf('d|')===0){ var p=k.split('|'), id=p[1], idx=+p[2], root=null; DM=dynRoots(); DM.forEach(function(v,g){ if(v===id) root=g; }); if(!root) return null; var m=flat(root)[idx]; return m?[{t:m.userData.parts?'b':'m',mesh:m,dyn:{root:root,id:id}}]:null; } if(!IDX) IDX=buildIdx(); return IDX.get(k)||null; }
function replay(){ restoreAll(); IDX=null; var n=0; SAVE.fills.forEach(function(op){ var rs=resolve(op.k); if(rs){ rs.forEach(function(r){ n+=applyRefs(r,op); }); } }); return n; }

/* ───────────── 무늬 텍스처 ───────────── */
var PATS=[['stripe','줄무늬'],['check','체크'],['dots','물방울'],['brick','벽돌'],['flower','꽃'],['heart','하트'],['star','별'],['grid','격자'],['plank','마루'],['tile','타일'],['zigzag','지그재그'],['diag','사선'],['argyle','마름모'],['camo','카모'],['wave','물결'],['stone','돌길'],['grass','잔디'],['solid','단색']];
function drawPat(x,id,c1,c2){ x.fillStyle=c1; x.fillRect(0,0,128,128); x.fillStyle=c2; x.strokeStyle=c2; x.lineWidth=5; x.lineJoin='round'; x.lineCap='round';
  function star(cx,cy,r){ x.beginPath(); for(var i=0;i<10;i++){ var a=-PI/2+i*PI/5, rr=i%2?r*.45:r; x.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr); } x.closePath(); x.fill(); }
  function heart(cx,cy,s){ x.beginPath(); x.moveTo(cx,cy+s*.9); x.bezierCurveTo(cx-s*1.3,cy-s*.1,cx-s*.6,cy-s*1.0,cx,cy-s*.35); x.bezierCurveTo(cx+s*.6,cy-s*1.0,cx+s*1.3,cy-s*.1,cx,cy+s*.9); x.fill(); }
  switch(id){
   case 'stripe': x.fillRect(0,0,32,128); x.fillRect(64,0,32,128); break;
   case 'check': x.fillRect(0,0,64,64); x.fillRect(64,64,64,64); break;
   case 'dots': [[32,32],[96,96]].forEach(function(p){ x.beginPath(); x.arc(p[0],p[1],17,0,7); x.fill(); }); [[96,32],[32,96]].forEach(function(p){ x.beginPath(); x.arc(p[0],p[1],8,0,7); x.fill(); }); break;
   case 'brick': for(var r=0;r<4;r++){ var y=r*32, o=(r%2)*32; x.fillRect(0,y,128,4); x.fillRect(o,y,4,32); x.fillRect(o+64,y,4,32); } break;
   case 'flower': [[32,32],[96,96]].forEach(function(p){ for(var i=0;i<5;i++){ var a=i/5*6.283; x.beginPath(); x.arc(p[0]+Math.cos(a)*11,p[1]+Math.sin(a)*11,8,0,7); x.fill(); } x.fillStyle='#f0c828'; x.beginPath(); x.arc(p[0],p[1],6,0,7); x.fill(); x.fillStyle=c2; }); break;
   case 'heart': heart(32,36,15); heart(96,100,15); break;
   case 'star': star(32,32,20); star(96,96,20); break;
   case 'grid': x.fillRect(0,0,128,5); x.fillRect(0,0,5,128); x.fillRect(0,62,128,3); x.fillRect(62,0,3,128); break;
   case 'plank': for(var q=0;q<4;q++){ x.fillRect(0,q*32,128,3); x.fillRect(((q*53)%100)+8,q*32,3,32); } x.globalAlpha=.25; for(var w=0;w<8;w++) x.fillRect((w*37)%120,w*16+6,28,2); x.globalAlpha=1; break;
   case 'tile': x.fillRect(0,0,128,4); x.fillRect(0,0,4,128); x.fillRect(0,62,128,4); x.fillRect(62,0,4,128); x.globalAlpha=.3; x.fillStyle='#fff'; [[10,10],[72,10],[10,72],[72,72]].forEach(function(p){ x.fillRect(p[0],p[1],20,8); }); x.globalAlpha=1; break;
   case 'zigzag': for(var z=0;z<2;z++){ x.beginPath(); for(var i=0;i<=4;i++){ x.lineTo(i*32,z*64+(i%2?16:48)); } x.stroke(); } break;
   case 'diag': x.lineWidth=16; for(var k=-4;k<=4;k++){ x.beginPath(); x.moveTo(k*32,0); x.lineTo(k*32+128,128); x.stroke(); } break;
   case 'argyle': x.beginPath(); x.moveTo(64,6); x.lineTo(122,64); x.lineTo(64,122); x.lineTo(6,64); x.closePath(); x.fill(); x.strokeStyle=c1; x.lineWidth=3; x.beginPath(); x.moveTo(0,0); x.lineTo(128,128); x.moveTo(128,0); x.lineTo(0,128); x.stroke(); break;
   case 'camo': var s=7; function rn(){ s=(s*16807)%2147483647; return s/2147483647; } x.fillStyle=c2; for(var b=0;b<9;b++){ var bx=rn()*128, by=rn()*128, rx=14+rn()*16, ry=10+rn()*12; for(var ox=-128;ox<=128;ox+=128) for(var oy=-128;oy<=128;oy+=128){ x.beginPath(); x.ellipse(bx+ox,by+oy,rx,ry,rn()*3,0,7); x.fill(); } } break;
   case 'wave': x.lineWidth=7; for(var l=0;l<2;l++){ x.beginPath(); for(var u=0;u<=128;u+=4) x.lineTo(u,l*64+32+Math.sin(u/128*PI*4)*14); x.stroke(); } break;
   case 'stone': var cs=[[0,0,58,40],[62,0,64,40],[0,44,40,38],[44,44,50,38],[98,44,28,38],[0,86,64,40],[68,86,58,40]]; cs.forEach(function(c){ x.beginPath(); x.rect(c[0]+3,c[1]+3,c[2]-6,c[3]-6); x.lineWidth=5; x.stroke(); }); break;
   case 'grass': var g=11; function gr(){ g=(g*16807)%2147483647; return g/2147483647; } x.lineWidth=3; for(var t=0;t<26;t++){ var gx=gr()*128, gy=gr()*128; x.beginPath(); x.moveTo(gx,gy); x.lineTo(gx-3,gy-10); x.moveTo(gx,gy); x.lineTo(gx+3,gy-12); x.stroke(); } break;
   default: break; } }
var TEX={}, MATS={}, THUMB={};
function makeTex(key){ if(TEX[key]) return TEX[key]; var i=key.indexOf(':'), kind=key.slice(0,i), rest=key.slice(i+1), cv=document.createElement('canvas'), w=128, hh=128; if(kind==='tx'){ w=256; } cv.width=w; cv.height=hh; var x=cv.getContext('2d'), rep=false;
  if(kind==='pt'){ var p=rest.split(':'); drawPat(x,p[0],'#'+p[1],'#'+p[2]); rep=true; }
  else if(kind==='dab'){ x.fillStyle='#'+rest; x.beginPath(); x.arc(64,64,60,0,7); x.fill(); }
  else if(kind==='em'){ x.font='92px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(rest,64,70); }
  else if(kind==='tx'){ var j=rest.lastIndexOf(':'), txt=rest.slice(0,j), col='#'+rest.slice(j+1); x.font='900 84px "Noto Sans KR","Malgun Gothic",sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineWidth=14; x.strokeStyle='rgba(255,255,255,.95)'; x.lineJoin='round'; var sc=Math.min(1,236/Math.max(1,x.measureText(txt).width)); x.save(); x.translate(128,66); x.scale(sc,1); x.strokeText(txt,0,0); x.fillStyle=col; x.fillText(txt,0,0); x.restore(); }
  var t=new T.CanvasTexture(cv); t.encoding=T.sRGBEncoding; t.anisotropy=4; if(rep){ t.wrapS=t.wrapT=T.RepeatWrapping; } TEX[key]=t; return t; }
function makeMat(key){ if(MATS[key]) return MATS[key]; var solid=key.indexOf('pt:')===0, m=new T.MeshStandardMaterial({map:makeTex(key),roughness:.9,metalness:0,side:T.DoubleSide,transparent:!solid,alphaTest:solid?0:.04,depthWrite:solid,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}); try{ G.curveMat(m); }catch(e){} MATS[key]=m; return m; }
function thumb(pat,c1,c2){ var k=pat+c1+c2; if(THUMB[k]) return THUMB[k]; var cv=document.createElement('canvas'); cv.width=cv.height=128; drawPat(cv.getContext('2d'),pat,hexs(c1),hexs(c2)); return THUMB[k]=cv.toDataURL(); }

/* ───────────── 데칼(면 위에 얹는 장식) ───────────── */
var DEC={};   // ctx → {group, B:{key:batch}}
function dctx(c){ if(DEC[c]) return DEC[c]; var g=new T.Group(); g.name='paintdecal_'+c; g.userData.decal=1; G.scene.add(g); DEC[c]={group:g,B:{}}; return DEC[c]; }
function basis(n){ var U,V; if(Math.abs(n.y)>.9){ U=new T.Vector3(1,0,0); V=new T.Vector3(0,0,1); } else { U=new T.Vector3().crossVectors(new T.Vector3(0,1,0),n).normalize(); V=new T.Vector3().crossVectors(n,U).normalize(); } return [U,V]; }
function emit(r,A){ var P=A.pos, UV=A.uv, N=A.nor;
  function tri(a,b,c,ua,ub,uc,n){ [a,b,c].forEach(function(v,i){ P.push(v.x,v.y,v.z); N.push(n.x,n.y,n.z); }); [ua,ub,uc].forEach(function(u){ UV.push(u[0],u[1]); }); }
  if(r.t==='q'){ var n=new T.Vector3(r.n[0],r.n[1],r.n[2]), b=basis(n), c=Math.cos(r.r||0), s=Math.sin(r.r||0), U=b[0].clone().multiplyScalar(c).addScaledVector(b[1],s), V=b[1].clone().multiplyScalar(c).addScaledVector(b[0],-s), hw=r.s/2*(r.a||1), hh=r.s/2, C=new T.Vector3(r.p[0],r.p[1],r.p[2]).addScaledVector(n,OFF);
    var p0=C.clone().addScaledVector(U,-hw).addScaledVector(V,-hh), p1=C.clone().addScaledVector(U,hw).addScaledVector(V,-hh), p2=C.clone().addScaledVector(U,hw).addScaledVector(V,hh), p3=C.clone().addScaledVector(U,-hw).addScaledVector(V,hh); tri(p0,p1,p2,[0,0],[1,0],[1,1],n); tri(p0,p2,p3,[0,0],[1,1],[0,1],n); }
  else if(r.t==='g'){ var NN=Math.max(2,Math.min(10,Math.ceil(r.s/1))), cc=Math.cos(r.r||0), ss=Math.sin(r.r||0), up=new T.Vector3(0,1,0), pts=[]; for(var j=0;j<=NN;j++){ for(var i=0;i<=NN;i++){ var lu=(i/NN-.5)*r.s, lv=(j/NN-.5)*r.s, x=r.p[0]+lu*cc-lv*ss, z=r.p[1]+lu*ss+lv*cc; pts.push({v:new T.Vector3(x,GHf(x,z)+.03,z),uv:r.cell?[x/r.cell,z/r.cell]:[i/NN,j/NN]}); } }
    for(j=0;j<NN;j++) for(i=0;i<NN;i++){ var a=pts[j*(NN+1)+i], b2=pts[j*(NN+1)+i+1], c2=pts[(j+1)*(NN+1)+i+1], d2=pts[(j+1)*(NN+1)+i]; tri(a.v,b2.v,c2.v,a.uv,b2.uv,c2.uv,up); tri(a.v,c2.v,d2.v,a.uv,c2.uv,d2.uv,up); } }
  else if(r.t==='p'){ var nn=new T.Vector3(r.n[0],r.n[1],r.n[2]); for(var t=0;t<r.v.length/9;t++){ var v=[0,1,2].map(function(k){ return new T.Vector3(r.v[t*9+k*3],r.v[t*9+k*3+1],r.v[t*9+k*3+2]).addScaledVector(nn,OFF); }); tri(v[0],v[1],v[2],[r.u[t*6],r.u[t*6+1]],[r.u[t*6+2],r.u[t*6+3]],[r.u[t*6+4],r.u[t*6+5]],nn); } } }
function flush(b){ if(!b.dirty) return; b.dirty=false; var geo=b.mesh.geometry; if(geo) geo.dispose(); geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(b.A.pos,3)); geo.setAttribute('normal',new T.Float32BufferAttribute(b.A.nor,3)); geo.setAttribute('uv',new T.Float32BufferAttribute(b.A.uv,2)); b.mesh.geometry=geo; b.mesh.visible=b.A.pos.length>0; }
function batchOf(c,k){ var D=dctx(c), b=D.B[k]; if(b) return b; var m=new T.Mesh(new T.BufferGeometry(),makeMat(k)); m.frustumCulled=false; m.userData.decal=1; D.group.add(m); b={recs:[],A:{pos:[],uv:[],nor:[]},mesh:m,dirty:false}; D.B[k]=b; return b; }
function rebatch(c,k){ var b=batchOf(c,k); b.A={pos:[],uv:[],nor:[]}; b.recs.forEach(function(r){ emit(r,b.A); }); b.dirty=true; flush(b); }
function addRec(c,rec,silent){ rec.id=++IDC; if(!silent){ (SAVE.dec[c]=SAVE.dec[c]||[]).push(rec); } var b=batchOf(c,rec.k); b.recs.push(rec); emit(rec,b.A); b.dirty=true; flush(b); if(!silent) persist(); return rec; }
function removeRecs(c,pred){ var arr=SAVE.dec[c]||[], gone=[], keep=[]; arr.forEach(function(r){ (pred(r)?gone:keep).push(r); }); if(!gone.length) return gone; SAVE.dec[c]=keep; var ks={}; gone.forEach(function(r){ ks[r.k]=1; var b=batchOf(c,r.k); b.recs=b.recs.filter(function(q){ return q.id!==r.id; }); }); Object.keys(ks).forEach(function(k){ rebatch(c,k); }); persist(); return gone; }
function mountAll(){ Object.keys(SAVE.dec).forEach(function(c){ SAVE.dec[c].forEach(function(r){ addRec(c,r,true); r.id=r.id||++IDC; }); }); }
function recCenter(r){ if(r.t==='q') return new T.Vector3(r.p[0],r.p[1],r.p[2]); if(r.t==='g') return new T.Vector3(r.p[0],GHf(r.p[0],r.p[1]),r.p[1]); return new T.Vector3(r.c[0],r.c[1],r.c[2]); }
function recRad(r){ return r.t==='p'?r.rad:r.s*.72*(r.a||1); }

/* ───────────── 면(도배) 계산 ───────────── */
function wallPoly(h,ref){ var o=h.object, geo=o.geometry, pos=geo.attributes.position, idx=geo.index, n=h.wn, M=o.matrixWorld, a0=0, a1; var tris=[];
  if(ref.t==='b'){ var P=o.userData.parts; a0=P[ref.i*8]; a1=a0+P[ref.i*8+1]; } else a1=idx?idx.count:pos.count; if(a1-a0>120) return null;
  var vs=[], A=new T.Vector3(), B=new T.Vector3(), C=new T.Vector3();
  for(var i=a0;i<a1;i+=3){ var ia=idx?idx.getX(i):i, ib=idx?idx.getX(i+1):i+1, ic=idx?idx.getX(i+2):i+2; A.fromBufferAttribute(pos,ia).applyMatrix4(M); B.fromBufferAttribute(pos,ib).applyMatrix4(M); C.fromBufferAttribute(pos,ic).applyMatrix4(M);
    var tn=new T.Vector3().crossVectors(B.clone().sub(A),C.clone().sub(A)); if(tn.lengthSq()<1e-10) continue; tn.normalize(); if(tn.dot(n)<.985) continue; if(Math.abs(A.clone().sub(h.point).dot(n))>.05) continue; tris.push([A.clone(),B.clone(),C.clone()]); }
  if(!tris.length) return null; var bs=basis(n), U=bs[0], V=bs[1], umin=1e9, vmin=1e9, cen=new T.Vector3(), cnt=0, tot=0;
  tris.forEach(function(t){ t.forEach(function(p){ var d=p.clone().sub(h.point); var u=d.dot(U), v=d.dot(V); if(u<umin) umin=u; if(v<vmin) vmin=v; cen.add(p); cnt++; }); });
  cen.multiplyScalar(1/cnt); var rad=0; var cell=S.cell, vv=[], uu=[];
  tris.forEach(function(t){ t.forEach(function(p){ var d=p.clone().sub(h.point); vv.push(rd(p.x),rd(p.y),rd(p.z)); uu.push(rd((d.dot(U)-umin)/cell),rd((d.dot(V)-vmin)/cell)); rad=Math.max(rad,p.distanceTo(cen)); }); });
  return {t:'p',v:vv,u:uu,n:[rd(n.x),rd(n.y),rd(n.z)],c:[rd(cen.x),rd(cen.y),rd(cen.z)],rad:rd(rad)}; }

/* ───────────── 도구 동작 ───────────── */
var strokeOps=null, seen=null, lastDab=null;
function pushOp(o){ if(strokeOps) strokeOps.push(o); else UNDO.push([o]); }
function patKey(){ return 'pt:'+S.pat+':'+h6(S.pc1)+':'+h6(S.pc2); }
function isGroundHit(h,ref){ return h.wn.y>.85&&(sizeOf(ref)>14||h.object.name==='_ground'||h.object.name==='_path'); }
function addDab(h,key,size,ground,extra){ var c=ctxNow(), rec; if(ground&&c==='hub') rec={t:'g',k:key,p:[rd(h.point.x),rd(h.point.z)],s:rd(size),r:0}; else rec={t:'q',k:key,p:[rd(h.point.x),rd(h.point.y),rd(h.point.z)],n:[rd(h.wn.x),rd(h.wn.y),rd(h.wn.z)],s:rd(size),r:0}; if(extra) Object.assign(rec,extra); addRec(c,rec); pushOp({t:'dec',c:c,id:rec.id}); return rec; }
function charPart(ref){ var m=ref.mesh; var who=T2.fa&&T2.fa.whoOf?T2.fa.whoOf(m):null; if(!who) return null; var part=m.userData.slot||m.userData.part; return part?{who:who,part:part}:null; }
function doFill(h){ var ref=refOfHit(h), cp=charPart(ref);
  if(cp){ var old=T2.fa.getDye(cp.who,cp.part); T2.fa.setDye(cp.who,cp.part,S.color); pushOp({t:'dye',who:cp.who,part:cp.part,old:old}); return; }
  if(sizeOf(ref)>40||isGroundHit(h,ref)){ addDab(h,'dab:'+h6(S.color),Math.max(.8,S.size*2),true); return; }
  var k=keyOf(ref); var key=(k||'')+'#'+S.scope; if(seen){ if(seen[key]) return; seen[key]=1; }
  if(S.scope===0){ var rec=null; DECS_UNDER_CHECK(h); }
  var op={k:k,sc:S.scope,c:S.color}; if(!k){ var n=applyRefs(ref,op); if(!n) return; return; }
  applyRefs(ref,op); SAVE.fills.push(op); persist(); pushOp({t:'fill'}); }
function DECS_UNDER_CHECK(h){ var c=ctxNow(); (SAVE.dec[c]||[]).some(function(r){ if(r.t!=='p') return false; if(recCenter(r).distanceTo(h.point)<r.rad){ toast('🧱 도배지가 붙은 곳이에요 — 🧽 지우개로 떼면 칠한 색이 보여요'); return true; } return false; }); }
function doPat(h){ var ref=refOfHit(h), c=ctxNow();
  if(isGroundHit(h,ref)&&c==='hub'){ var cell=S.cell, side=Math.max(cell,Math.round(S.tile/cell)*cell), cx=Math.floor(h.point.x/side)*side+side/2, cz=Math.floor(h.point.z/side)*side+side/2, key=patKey(); var kk=cx+','+cz+','+key; if(seen){ if(seen[kk]) return; seen[kk]=1; }
    var old=removeRecs(c,function(r){ return r.t==='g'&&r.cell&&Math.abs(r.p[0]-cx)<.05&&Math.abs(r.p[1]-cz)<.05; }); if(old.length) pushOp({t:'erase',c:c,recs:old});
    var rec={t:'g',k:key,p:[rd(cx),rd(cz)],s:rd(side),r:0,cell:cell}; addRec(c,rec); pushOp({t:'dec',c:c,id:rec.id}); return; }
  if(sizeOf(ref)>40||(sizeOf(ref)>14&&!isGroundHit(h,ref))){ toast('🧱 이 면은 너무 커서 도배할 수 없어요. 🖌️ 붓을 써 보세요'); return; }
  var poly=wallPoly(h,ref); if(poly){ var key2=poly.c.join(',')+patKey(); if(seen){ if(seen[key2]) return; seen[key2]=1; } poly.k=patKey();
    var old2=removeRecs(c,function(r){ return r.t==='p'&&Math.abs(r.c[0]-poly.c[0])<.06&&Math.abs(r.c[1]-poly.c[1])<.06&&Math.abs(r.c[2]-poly.c[2])<.06; }); if(old2.length) pushOp({t:'erase',c:c,recs:old2});
    addRec(c,poly); pushOp({t:'dec',c:c,id:poly.id}); return; }
  var cp=charPart(ref); if(cp){ var old3=T2.fa.getDye(cp.who,cp.part); T2.fa.setDye(cp.who,cp.part,S.pc2); pushOp({t:'dye',who:cp.who,part:cp.part,old:old3}); return; }
  var k=keyOf(ref); if(!k) return; var key3=k+'#p'; if(seen){ if(seen[key3]) return; seen[key3]=1; } var op={k:k,sc:0,c:S.pc2}; applyRefs(ref,op); SAVE.fills.push(op); persist(); pushOp({t:'fill'}); }
function doBrush(h){ var ref=refOfHit(h), ground=isGroundHit(h,ref); if(lastDab&&lastDab.distanceTo(h.point)<Math.max(.08,S.size*.3)) return; lastDab=h.point.clone(); addDab(h,'dab:'+h6(S.color),S.size,ground); }
function doSticker(h){ var ref=refOfHit(h), ground=isGroundHit(h,ref), key=S.stk.indexOf('tx:')===0?S.stk:'em:'+S.stk, ex=S.stk.indexOf('tx:')===0?{a:2}:null; addDab(h,key,Math.max(.5,S.size*2.2),ground,ex); }
function doErase(h){ var c=ctxNow(), rad=Math.max(.3,S.size*1.1), gone=removeRecs(c,function(r){ var d=recCenter(r).distanceTo(h.point); return r.t==='p'?d<r.rad:d<rad+recRad(r)*.6; });
  if(gone.length){ pushOp({t:'erase',c:c,recs:gone}); return; }
  var ref=refOfHit(h), cp=charPart(ref); if(cp){ var old=T2.fa.getDye(cp.who,cp.part); if(old!=null){ T2.fa.clearDye(cp.who,cp.part); pushOp({t:'dye',who:cp.who,part:cp.part,old:old}); } return; }
  var k=keyOf(ref); if(!k) return; if(!SAVE.fills.some(function(o){ return o.k===k||true; })) return; var op={k:k,sc:S.scope,r:1}; applyRefs(ref,op); SAVE.fills.push(op); persist(); pushOp({t:'fill'}); }
function doEye(h){ var ref=refOfHit(h), c=colorOf(ref,false); var cp=charPart(ref); if(cp&&T2.fa){ } var s=c.clone().convertLinearToSRGB(); S.color=(Math.round(s.r*255)<<16)|(Math.round(s.g*255)<<8)|Math.round(s.b*255); toast('🧪 색을 가져왔어요 '+hexs(S.color)); renderUI(); }
function paintAt(x,y,first){ var h=pickAt(x,y,LIST); if(!h){ if(first) toast('여기엔 칠할 게 없어요'); return null; } try{ ({fill:doFill,pat:doPat,brush:doBrush,stk:doSticker,er:doErase,eye:doEye})[S.tool](h); }catch(e){ if(window.console) console.warn('[paint]',e); } return h; }
function undoOne(o){ var c;
  if(o.t==='dec'){ removeRecs(o.c,function(r){ return r.id===o.id; }); }
  else if(o.t==='erase'){ o.recs.forEach(function(r){ (SAVE.dec[o.c]=SAVE.dec[o.c]||[]).push(r); var b=batchOf(o.c,r.k); b.recs.push(r); emit(r,b.A); b.dirty=true; flush(b); }); persist(); }
  else if(o.t==='fill'){ SAVE.fills.pop(); replay(); persist(); }
  else if(o.t==='dye'){ if(o.old==null) T2.fa.clearDye(o.who,o.part); else T2.fa.setDye(o.who,o.part,o.old); } }
function undo(){ var s=UNDO.pop(); if(!s){ toast('되돌릴 게 없어요'); return; } for(var i=s.length-1;i>=0;i--) undoOne(s[i]); toast('↩ 되돌렸어요'); }
function resetAll(){ SAVE.fills=[]; Object.keys(DEC).forEach(function(c){ var D=DEC[c]; Object.keys(D.B).forEach(function(k){ D.B[k].recs=[]; D.B[k].A={pos:[],uv:[],nor:[]}; D.B[k].dirty=true; flush(D.B[k]); }); }); SAVE.dec={}; restoreAll(); IDX=null; persist(); UNDO=[]; toast('🗑 전부 원래대로 돌렸어요'); }

/* ───────────── UI ───────────── */
var FONT='"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
function el(tag,css,txt){ var e=document.createElement(tag); if(css) e.style.cssText=css; if(txt!=null) e.textContent=txt; return e; }
var PAL=[0xe8453f,0xf0902a,0xf0d040,0x8ac84a,0x2a8a4a,0x4ab8a0,0x5aaae8,0x2a5ac8,0x3a3a9a,0x7a4ac8,0xc84ab8,0xf08ab8,0xfbd5d5,0xffffff,0xd8d8de,0x8d8d95,0x4a4a52,0x1a1a1e,0x7a5540,0xb8864a,0xe8c898,0xf4ead0,0xa8d8f0,0xc8f0c8,0xf8e0a0,0x5a3a26,0x9a1a2a,0x1a4a3a,0x0a2a5a,0xffd0a8];
var STK=['🌸','⭐','❤️','🔥','🌈','🍀','🐱','🐶','🦋','🎵','💎','👑','🌙','☀️','⚡','🍓','🎈','✨','💀','👻','🚀','🌻','🍕','🎃','❄️','🐾','💋','😀'];
var TOOLS=[['fill','🪣','칠하기'],['pat','🧱','도배'],['brush','🖌️','붓'],['stk','⭐','스티커'],['er','🧽','지우개'],['eye','🧪','스포이드']];
var bar=null, ov=null, ring=null, fab=null, LIST=null, drag=null, lastMove=0;
function colorBtn(c,cur,fn){ var b=el('button','width:22px;height:22px;flex:none;border-radius:50%;padding:0;cursor:pointer;border:'+(cur===c?'3px solid #3a2f24':'2px solid #fff')+';box-shadow:0 0 0 1px #8a7a64;background:'+hexs(c)); b.onclick=function(){ fn(c); }; return b; }
function pickerBtn(cur,fn){ var w=el('label','position:relative;width:26px;height:26px;flex:none;border-radius:50%;overflow:hidden;cursor:pointer;box-shadow:0 0 0 2px #fff,0 0 0 3px #8a7a64;background:conic-gradient(#e8453f,#f0c828,#2a8a4a,#2a5ac8,#c84ab8,#e8453f);display:inline-block'); var i=el('input','position:absolute;inset:-6px;width:40px;height:40px;opacity:0;cursor:pointer'); i.type='color'; i.value=hexs(cur); i.oninput=function(){ fn(parseInt(i.value.slice(1),16)); }; w.appendChild(i); return w; }
function palRow(cur,fn){ var r=el('div','display:flex;gap:4px;align-items:center;overflow-x:auto;padding:2px 0;-webkit-overflow-scrolling:touch'); r.appendChild(pickerBtn(cur,function(c){ fn(c); })); PAL.forEach(function(c){ r.appendChild(colorBtn(c,cur,fn)); }); return r; }
function chip(txt,on,fn,css){ var b=el('button','flex:none;border:0;border-radius:10px;padding:5px 9px;font:800 12px '+FONT+';cursor:pointer;background:'+(on?'#ff8a4c':'#efe4cf')+';color:'+(on?'#fff':'#5a4a38')+';'+(css||''),txt); b.onclick=fn; return b; }
function slider(label,min,max,step,val,fn){ var w=el('div','display:flex;align-items:center;gap:6px;flex:1;min-width:130px;font:700 11px '+FONT+';color:#5a4a38'); w.appendChild(el('span','flex:none',label)); var i=el('input','flex:1;min-width:60px'); i.type='range'; i.min=min; i.max=max; i.step=step; i.value=val; var v=el('span','flex:none;width:30px;text-align:right',''+val); i.oninput=function(){ v.textContent=i.value; fn(+i.value); }; w.appendChild(i); w.appendChild(v); return w; }
function renderUI(){ if(!bar) return; bar.innerHTML=''; var wrap=el('div','max-width:760px;margin:0 auto;padding:6px 8px calc(6px + env(safe-area-inset-bottom,0px))');
  var r1=el('div','display:flex;gap:4px;overflow-x:auto;align-items:center;-webkit-overflow-scrolling:touch'); TOOLS.forEach(function(t){ r1.appendChild(chip(t[1]+' '+t[2],S.tool===t[0],function(){ S.tool=t[0]; renderUI(); })); });
  r1.appendChild(chip(S.moveMode?'🖌️ 그리기':'🚶 이동',S.moveMode,function(){ S.moveMode=!S.moveMode; ov.style.pointerEvents=S.moveMode?'none':'auto'; renderUI(); toast(S.moveMode?'🚶 걸어서 이동해요 — 다시 누르면 그리기':'🖌️ 화면을 눌러 칠해요'); },'background:'+(S.moveMode?'#4a8ad0':'#d8e8f8')+';color:'+(S.moveMode?'#fff':'#2a4a7a')));
  r1.appendChild(chip('↩',false,undo)); r1.appendChild(chip('🗑',false,function(){ T2.modal('🗑 전부 원래대로?',function(el2,api){ el2.appendChild(el('div','margin-bottom:8px','칠한 색·도배·붓·스티커를 모두 지워요. (옷장의 옷은 그대로예요)')); el2.appendChild(T2.btn('네, 전부 지우기','g',function(){ api.close(); resetAll(); })); el2.appendChild(T2.btn('아니요','k',api.close)); }); }));
  r1.appendChild(chip('🏗️',false,function(){ try{ if(T2.bld&&T2.bld.edit) T2.bld.edit.open(); }catch(e){} })); r1.appendChild(chip(S.fold?'▲':'▼',false,function(){ S.fold=!S.fold; renderUI(); })); r1.appendChild(chip('✖ 끝',false,function(){ setOn(false); },'background:#e8453f;color:#fff;position:sticky;right:0;margin-left:auto;box-shadow:-8px 0 8px #fff8ea')); wrap.appendChild(r1);
  if(!S.fold){ var op=el('div','margin-top:5px;display:flex;flex-direction:column;gap:4px'); var t=S.tool;
    if(t==='fill'||t==='brush'||t==='stk'||t==='eye'){ var cr=el('div','display:flex;align-items:center;gap:6px'); cr.appendChild(el('div','flex:none;width:28px;height:28px;border-radius:8px;box-shadow:0 0 0 2px #fff,0 0 0 3px #8a7a64;background:'+hexs(S.color))); var pr=palRow(S.color,function(c){ S.color=c; renderUI(); }); pr.style.flex='1'; cr.appendChild(pr); op.appendChild(cr); }
    if(t==='fill'){ var sr=el('div','display:flex;gap:4px;align-items:center;flex-wrap:wrap'); sr.appendChild(el('span','font:800 11px '+FONT+';color:#5a4a38','범위')); [['조각만',0],['같은 색 전부',1],['통째로',2]].forEach(function(s){ sr.appendChild(chip(s[0],S.scope===s[1],function(){ S.scope=s[1]; renderUI(); })); }); sr.appendChild(el('span','font:600 10px '+FONT+';color:#8a7a64','벽·지붕·문 하나씩 / 같은 색 모두 / 건물 전체(음영 유지)')); op.appendChild(sr); }
    if(t==='brush'||t==='er') op.appendChild(slider(t==='er'?'지우개 크기':'붓 크기',.15,4,.05,S.size,function(v){ S.size=v; }));
    if(t==='stk'){ var sk=el('div','display:flex;gap:3px;overflow-x:auto;align-items:center'); sk.appendChild(chip('🔤 글씨',S.stk.indexOf('tx:')===0,function(){ askText(); })); STK.forEach(function(e){ var b=el('button','flex:none;border:'+(S.stk===e?'2px solid #ff8a4c':'2px solid transparent')+';border-radius:8px;background:#fff;font-size:20px;padding:1px 3px;cursor:pointer',e); b.onclick=function(){ S.stk=e; renderUI(); }; sk.appendChild(b); }); op.appendChild(sk); op.appendChild(slider('스티커 크기',.2,3,.05,S.size,function(v){ S.size=v; })); }
    if(t==='er'){ var sr2=el('div','display:flex;gap:4px;align-items:center;flex-wrap:wrap'); sr2.appendChild(el('span','font:800 11px '+FONT+';color:#5a4a38','범위')); [['조각만',0],['같은 색 전부',1],['통째로',2]].forEach(function(s){ sr2.appendChild(chip(s[0],S.scope===s[1],function(){ S.scope=s[1]; renderUI(); })); }); sr2.appendChild(el('span','font:600 10px '+FONT+';color:#8a7a64','장식(도배·붓·스티커)을 먼저 떼고, 없으면 칠한 색을 원래대로')); op.appendChild(sr2); }
    if(t==='pat'){ var pt=el('div','display:flex;gap:4px;overflow-x:auto;-webkit-overflow-scrolling:touch;padding:2px 0'); PATS.forEach(function(p){ var b=el('button','flex:none;width:46px;border:'+(S.pat===p[0]?'3px solid #ff8a4c':'2px solid #fff')+';border-radius:8px;background:#fff;padding:0;cursor:pointer;overflow:hidden;box-shadow:0 0 0 1px #b8a888'); var im=el('div','width:100%;height:34px;background:url('+thumb(p[0],S.pc1,S.pc2)+');background-size:34px'); b.appendChild(im); b.appendChild(el('div','font:700 9px '+FONT+';color:#5a4a38;padding:1px 0',p[1])); b.onclick=function(){ S.pat=p[0]; renderUI(); }; pt.appendChild(b); }); op.appendChild(pt);
      var cr2=el('div','display:flex;align-items:center;gap:4px'); cr2.appendChild(el('span','font:800 10px '+FONT+';color:#5a4a38','바탕')); var a=palRow(S.pc1,function(c){ S.pc1=c; renderUI(); }); a.style.flex='1'; cr2.appendChild(a); op.appendChild(cr2);
      var cr3=el('div','display:flex;align-items:center;gap:4px'); cr3.appendChild(el('span','font:800 10px '+FONT+';color:#5a4a38','무늬')); var b2=palRow(S.pc2,function(c){ S.pc2=c; renderUI(); }); b2.style.flex='1'; cr3.appendChild(b2); op.appendChild(cr3);
      var sl=el('div','display:flex;gap:8px;flex-wrap:wrap'); sl.appendChild(slider('무늬 크기',.3,3,.1,S.cell,function(v){ S.cell=v; })); sl.appendChild(slider('바닥 타일',1,8,1,S.tile,function(v){ S.tile=v; })); op.appendChild(sl); }
    wrap.appendChild(op); }
  bar.appendChild(wrap); }
function askText(){ T2.modal('🔤 글씨 스티커',function(el2,api){ var i=el('input','width:100%;box-sizing:border-box;font:800 18px '+FONT+';padding:10px;border-radius:12px;border:2px solid #e8d8b8'); i.maxLength=10; i.placeholder='예) 우리집, I♥U'; el2.appendChild(i); el2.appendChild(T2.btn('확인','g',function(){ var v=i.value.trim(); if(v){ S.stk='tx:'+v+':'+h6(S.color); } api.close(); renderUI(); })); el2.appendChild(T2.btn('취소','k',api.close)); setTimeout(function(){ try{ i.focus(); }catch(e){} },100); }); }
function mkBar(){ bar=el('div','position:fixed;left:0;right:0;bottom:0;z-index:62;background:rgba(255,250,240,.97);box-shadow:0 -4px 16px rgba(0,0,0,.28);border-radius:16px 16px 0 0;font-family:'+FONT+';display:none;-webkit-user-select:none;user-select:none'); ['pointerdown','touchstart','mousedown','click'].forEach(function(ev){ bar.addEventListener(ev,function(e){ e.stopPropagation(); },false); }); document.body.appendChild(bar);
  ov=el('div','position:fixed;inset:0;z-index:58;touch-action:none;display:none;-webkit-user-select:none;user-select:none'); document.body.appendChild(ov);
  ring=el('div','position:fixed;z-index:59;pointer-events:none;border:2px solid #fff;box-shadow:0 0 0 1.5px #000;border-radius:50%;display:none;transform:translate(-50%,-50%)'); document.body.appendChild(ring);
  ov.addEventListener('pointerdown',function(e){ e.preventDefault(); try{ ov.setPointerCapture(e.pointerId); }catch(x){} LIST=cands(); strokeOps=[]; seen={}; lastDab=null; drag={id:e.pointerId}; var h=paintAt(e.clientX,e.clientY,true); showRing(e.clientX,e.clientY,h); });
  ov.addEventListener('pointermove',function(e){ if(!drag||e.pointerId!==drag.id) return; var now=performance.now(); if(now-lastMove<55) return; lastMove=now; if(S.tool==='stk'||S.tool==='eye'){ showRing(e.clientX,e.clientY,null); return; } var h=paintAt(e.clientX,e.clientY,false); showRing(e.clientX,e.clientY,h); });
  function end(e){ if(!drag||e.pointerId!==drag.id) return; drag=null; ring.style.display='none'; if(strokeOps&&strokeOps.length){ UNDO.push(strokeOps); if(UNDO.length>80) UNDO.shift(); } strokeOps=null; seen=null; LIST=null; persist(); }
  ov.addEventListener('pointerup',end); ov.addEventListener('pointercancel',end); }
function showRing(x,y,h){ if(!(S.tool==='brush'||S.tool==='er'||S.tool==='stk')){ ring.style.display='none'; return; } var d=40; if(h){ try{ var a=G.toScreen(h.point.x,h.point.y,h.point.z), r=new T.Vector3(1,0,0).transformDirection(G.camera.matrixWorld), b=G.toScreen(h.point.x+r.x*S.size,h.point.y+r.y*S.size,h.point.z+r.z*S.size); d=Math.max(14,Math.min(260,Math.hypot(b.x-a.x,b.y-a.y)*(S.tool==='stk'?2.2:S.tool==='er'?2.2:1))); }catch(e){} } ring.style.width=ring.style.height=d+'px'; ring.style.left=x+'px'; ring.style.top=y+'px'; ring.style.display='block'; }
function setOn(v){ S.on=v; if(!bar) mkBar(); bar.style.display=v?'block':'none'; ov.style.display=v?'block':'none'; ov.style.pointerEvents=S.moveMode?'none':'auto'; if(!v){ ring.style.display='none'; drag=null; } else { renderUI(); toast('🎨 페인트 스튜디오 — 화면을 눌러 칠해요. 🚶 이동으로 걸어 다닐 수 있어요'); } }
function mkFab(){ if(!document.body) return setTimeout(mkFab,200); fab=el('button','position:fixed;right:10px;top:184px;width:44px;height:44px;border-radius:50%;border:none;background:rgba(255,255,255,.92);box-shadow:0 2px 8px rgba(0,0,0,.25);font-size:22px;z-index:30;display:none','🎨'); fab.id='pnBtn'; fab.title='페인트 스튜디오'; fab.onclick=function(){ setOn(true); }; ['pointerdown','touchstart','mousedown'].forEach(function(ev){ fab.addEventListener(ev,function(e){ e.stopPropagation(); }); }); document.body.appendChild(fab); }
mkFab();

/* ───────────── 구동 ───────────── */
var lastCtx=null;
function tick(){ var gl=document.getElementById('gl'), ok3d=gl&&gl.style.display!=='none', g=document.getElementById('gate'), gated=g&&getComputedStyle(g).display!=='none';
  if(fab) fab.style.display=(ok3d&&!gated&&!S.on&&!T2.anyModal())?'block':'none';
  if(S.on&&!ok3d) setOn(false);
  var c=ctxNow(); Object.keys(DEC).forEach(function(k){ DEC[k].group.visible=(k===c); });
  if(c!==lastCtx){ lastCtx=c; if(inited) setTimeout(function(){ replay(); },250); } }
setInterval(tick,300);
function init(){ if(inited) return; inited=true; mountAll(); var n=replay(); window.__paint={fills:SAVE.fills.length,applied:n}; }
G.register('paint',{ build:function(){}, update:function(){ if(!inited&&++frames>25) init(); } });
setTimeout(function(){ if(!inited&&G.state&&G.state().MODE) init(); },9000);
if(CG&&CG.bake&&!CG.bake.__pw){ var b0=CG.bake, bt=null; CG.bake=function(){ var r=b0.apply(this,arguments); if(inited){ clearTimeout(bt); bt=setTimeout(function(){ replay(); },500); } return r; }; CG.bake.__pw=1; }
/* ───────────── 공사(bld_edit)로 건물이 바뀔 때: 칠·도배·스티커가 새 벽을 따라간다 ─────────────
 *  hold(옛 모형, [가운데x,가운데z,반폭x,반폭z]) → 다시 지은 뒤 move(기억, 새 모형, 새 크기). 헐면 새 모형 자리에 null → 벽에 붙인 것도 없앤다 */
function under(o,g){ for(;o;o=o.parent) if(o===g) return true; return false; }
function cenOf(ref){ var m=ref.mesh; m.updateWorldMatrix(true,false); if(ref.t==='b'){ var P=m.userData.parts, i=ref.i*8; return new T.Vector3(P[i+2],P[i+3],P[i+4]).applyMatrix4(m.matrixWorld); } return new T.Vector3().setFromMatrixPosition(m.matrixWorld); }
function hold(g,e){ var H={e:e,f:[],d:[]}; IDX=null; SAVE.fills.forEach(function(op){ if(!op.k||op.k.indexOf('|hub|')<0) return; var rs=resolve(op.k); if(!rs) return; for(var i=0;i<rs.length;i++) if(under(rs[i].mesh,g)){ H.f.push({op:op,c:cenOf(rs[i]),oc:colorOf(rs[i],true),s:sizeOf(rs[i])}); break; } });
  (SAVE.dec.hub||[]).forEach(function(r){ if(r.t==='g') return; var c=recCenter(r); if(Math.abs(c.x-e[0])<e[2]+.7&&Math.abs(c.z-e[1])<e[3]+.7) H.d.push(r); }); return H; }
function move(H,g,e){ if(!H||!H.f.length&&!H.d.length) return; IDX=null; if(!g){ var ids={}; H.d.forEach(function(r){ ids[r.id]=1; }); removeRecs('hub',function(r){ return ids[r.id]; }); return; }
  function mp(v,a){ var o=v-H.e[a], q=H.e[2+a], w=e[2+a]; return Math.abs(o)>=q-.03?e[a]+Math.sign(o)*(w+Math.abs(o)-q):e[a]+o*w/q; }
  if(H.f.length){ var L=gather(g), K={}; L.forEach(function(r){ K[keyOf(r)]=1; }); H.f.forEach(function(q){ if(K[q.op.k]) return; var x=mp(q.c.x,0), z=mp(q.c.z,1), best=null, bs=1e9; L.forEach(function(r){ var c=cenOf(r), oc=colorOf(r,true), sc=Math.abs(c.x-x)+Math.abs(c.z-z)+Math.abs(c.y-q.c.y)*.6+(Math.abs(oc.r-q.oc.r)+Math.abs(oc.g-q.oc.g)+Math.abs(oc.b-q.oc.b))*6+Math.abs(sizeOf(r)-q.s)*.3; if(sc<bs){ bs=sc; best=r; } }); if(best&&bs<6) q.op.k=keyOf(best); }); }
  var ks={}; H.d.forEach(function(r){ ks[r.k]=1; if(r.t==='q'){ r.p[0]=rd(mp(r.p[0],0)); r.p[2]=rd(mp(r.p[2],1)); } else { for(var i=0;i<r.v.length;i+=3){ r.v[i]=rd(mp(r.v[i],0)); r.v[i+2]=rd(mp(r.v[i+2],1)); } r.c[0]=rd(mp(r.c[0],0)); r.c[2]=rd(mp(r.c[2],1)); } }); Object.keys(ks).forEach(function(k){ rebatch('hub',k); }); persist(); }
T2.paint={hold:hold,move:move,S:S,SAVE:SAVE,pickAt:pickAt,open:function(){ setOn(true); },close:function(){ setOn(false); },replay:replay,undo:undo,paintAt:paintAt,cands:cands,refOfHit:refOfHit,keyOf:keyOf,DEC:DEC,resetAll:resetAll};
})();
