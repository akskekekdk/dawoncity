/* median.js — 🌿 중앙분리대: 네모나게 잘린 초록 띠를 실제처럼 둥근 끝과 연석이 있는 화단으로 다시 만든다.
 *  횡단보도·정지선과 겹치는 부분, 다른 도로가 지나는 부분은 비우고, 6m 보다 짧은 토막은 중앙선으로 바꾼다. 충돌·교통은 그대로. 결과: window.MEDIAN
 */
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3) return; var st=window.MEDIAN={runs:0,len:0,drop:0}, grp=null, done=false, wait=0;
function build(G){ var gy=window.GH_NOLIFT||window.GH, R=(window.ROADS2||[]).filter(function(r){ return r.pts&&r.pts.length>2; }), meds=[], WH={}, MD={}, HR={}, CR={p:[],i:[]}, GR={p:[],i:[]}, YL={p:[],i:[]};
  function key(x,z,s){ return Math.floor(x/s)+','+Math.floor(z/s); }
  function put(H,k,v){ (H[k]||(H[k]=[])).push(v); }
  G.scene.updateMatrixWorld(true); G.scene.traverse(function(o){ if(!o.isMesh||o.isInstancedMesh) return; var sg=o.parent&&o.parent.name==='signals'&&o.material.color&&o.material.color.getHex()===0xeeeeee, wh=/^(cn|lr_joint)_wht$/.test(o.name), md=o.name==='cn_med'; if(!sg&&!wh&&!md) return; if(md) meds.push(o);
    var p=o.geometry.attributes.position.array, ix=o.geometry.index?o.geometry.index.array:null, n=ix?ix.length:p.length/3; for(var f=0;f+2<n;f+=3){ var a=(ix?ix[f]:f)*3, b=(ix?ix[f+1]:f+1)*3, c=(ix?ix[f+2]:f+2)*3;
      if(md){ var t=[p[a],p[a+2],p[b],p[b+2],p[c],p[c+2]]; for(var gx=Math.floor(Math.min(t[0],t[2],t[4])/4);gx<=Math.floor(Math.max(t[0],t[2],t[4])/4);gx++) for(var gz=Math.floor(Math.min(t[1],t[3],t[5])/4);gz<=Math.floor(Math.max(t[1],t[3],t[5])/4);gz++) put(MD,gx+','+gz,t); continue; }
      if(!sg){ var L=Math.max(Math.hypot(p[a]-p[b],p[a+2]-p[b+2]),Math.hypot(p[b]-p[c],p[b+2]-p[c+2]),Math.hypot(p[a]-p[c],p[a+2]-p[c+2])), ar=Math.abs((p[b]-p[a])*(p[c+2]-p[a+2])-(p[b+2]-p[a+2])*(p[c]-p[a])); if(!(L>.3)||ar/L<.22) continue; }
      [[a,b],[b,c],[c,a]].forEach(function(e){ var x0=p[e[0]], z0=p[e[0]+2], x1=p[e[1]], z1=p[e[1]+2], m=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/.6)); for(var q=0;q<m;q++){ var x=x0+(x1-x0)*q/m, z=z0+(z1-z0)*q/m; put(WH,key(x,z,2),[x,z]); } }); } });
  if(!meds.length) return;
  function onMed(x,z){ var l=MD[key(x,z,4)]; if(!l) return false; for(var q=0;q<l.length;q++){ var t=l[q], s1=(t[2]-t[0])*(z-t[1])-(t[3]-t[1])*(x-t[0]), s2=(t[4]-t[2])*(z-t[3])-(t[5]-t[3])*(x-t[2]), s3=(t[0]-t[4])*(z-t[5])-(t[1]-t[5])*(x-t[4]); if((s1>=-.02&&s2>=-.02&&s3>=-.02)||(s1<=.02&&s2<=.02&&s3<=.02)) return true; } return false; }
  function white(x,z){ var a=Math.floor(x/2), b=Math.floor(z/2); for(var u=-1;u<2;u++) for(var v=-1;v<2;v++){ var l=WH[(a+u)+','+(b+v)]; if(l) for(var q=0;q<l.length;q++) if(Math.hypot(l[q][0]-x,l[q][1]-z)<1.5) return true; } return false; }
  R.forEach(function(r,ri){ for(var i=1;i<r.pts.length;i++){ var a=r.pts[i-1], b=r.pts[i], m=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.5)); for(var q=0;q<m;q++){ var x=a[0]+(b[0]-a[0])*q/m, z=a[1]+(b[1]-a[1])*q/m; put(HR,key(x,z,8),[x,z,r.w/2+(r.spur?0:1),ri]); } } });
  function cross(x,z,ri){ var a=Math.floor(x/8), b=Math.floor(z/8); for(var u=-1;u<2;u++) for(var v=-1;v<2;v++){ var l=HR[(a+u)+','+(b+v)]; if(l) for(var q=0;q<l.length;q++) if(l[q][3]!==ri&&Math.hypot(l[q][0]-x,l[q][1]-z)<l[q][2]) return true; } return false; }
  R.forEach(function(r,ri){ if(!(r.med>.5)||r.spur) return; var Q=window.ROADCURVE?window.ROADCURVE(r.pts,0,r.pts.length-1,1):r.pts, P=[], i; for(i=1;i<Q.length;i++){ var a=Q[i-1], b=Q[i], m=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.5)); for(var q=0;q<m;q++) P.push([a[0]+(b[0]-a[0])*q/m,a[1]+(b[1]-a[1])*q/m]); } if(P.length<14) return;
    /* 화단을 못 놓는 토막은 중앙선(이중 황색선)으로 잇는다 */
    var s0=-1, use=new Uint8Array(P.length), OK=P.map(function(p){ return onMed(p[0],p[1])?(white(p[0],p[1])?1:(cross(p[0],p[1],ri)?2:3)):0; });
    for(i=0;i<=P.length;i++){ var ok=i<P.length&&OK[i]===3; if(ok&&s0<0) s0=i; if(!ok&&s0>=0){ if(i-s0>=12&&draw(P,s0,i-1,r.med)){ for(q=s0;q<i;q++) use[q]=1; } else st.drop++; s0=-1; } }
    s0=-1; for(i=0;i<=P.length;i++){ ok=i<P.length&&OK[i]>1&&!use[i]; if(ok&&s0<0) s0=i; if(!ok&&s0>=0){ if(i-s0>=5) yel(P,s0,i-1); s0=-1; } } });
  function yel(P,s,e){ st.yel=(st.yel||0)+(e-s)/2; [-.15,.15].forEach(function(o){ var c=YL.p.length/3; for(var i=s;i<=e;i++){ var a=P[Math.max(s,i-1)], b=P[Math.min(e,i+1)], l=Math.hypot(b[0]-a[0],b[1]-a[1])||1, nx=-(b[1]-a[1])/l, nz=(b[0]-a[0])/l; [-.05,.05].forEach(function(w){ var x=P[i][0]+nx*(o+w), z=P[i][1]+nz*(o+w); YL.p.push(x,gy(x,z)+.172,z); }); if(i>s){ var k=c+(i-s)*2; YL.i.push(k-2,k-1,k,k-1,k+1,k); } } }); }
  function draw(P,s,e,W){ var S=[0], i, L; for(i=s+1;i<=e;i++) S.push(S[S.length-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])); L=S[S.length-1]; if(L<5) return false; st.runs++; st.len+=L;
    function at(d){ var k=1; while(k<S.length-1&&S[k]<d) k++; var f=(d-S[k-1])/((S[k]-S[k-1])||1), a=P[s+k-1], b=P[s+k], l=Math.hypot(b[0]-a[0],b[1]-a[1])||1; return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,(b[0]-a[0])/l,(b[1]-a[1])/l]; }
    var D=[], k; for(k=0;k<=6;k++) D.push(W*(1-Math.cos(k*Math.PI/12))); for(k=W+1;k<L-W-.4;k+=1) D.push(k); for(k=6;k>=0;k--) D.push(L-W*(1-Math.cos(k*Math.PI/12)));
    var c0=CR.p.length/3, g0=GR.p.length/3, n=D.length, IN=.17; D.forEach(function(d,j){ var q=at(d), e=Math.min(d,L-d), w=e<W?Math.sqrt(Math.max(0,W*W-(W-e)*(W-e))):W, nx=-q[3], nz=q[2], w2=Math.max(0,w-IN), sh=e<IN?(IN-e)*(d<L/2?1:-1):0, y=gy(q[0],q[1]);
      [[-w,.13,0],[-w,.27,0],[-w2,.27,sh],[w2,.27,sh],[w,.27,0],[w,.13,0]].forEach(function(o){ CR.p.push(q[0]+nx*o[0]+q[2]*o[2],y+o[1],q[1]+nz*o[0]+q[3]*o[2]); });
      [[-w2,.265],[0,.3],[w2,.265]].forEach(function(o){ GR.p.push(q[0]+nx*o[0]+q[2]*sh,y+o[1],q[1]+nz*o[0]+q[3]*sh); });
      if(j) { var A=c0+(j-1)*6, B=c0+j*6; [0,1,3,4].forEach(function(o){ CR.i.push(A+o,A+o+1,B+o,A+o+1,B+o+1,B+o); }); var E=g0+(j-1)*3, F=g0+j*3; [0,1].forEach(function(o){ GR.i.push(E+o,E+o+1,F+o,E+o+1,F+o+1,F+o); }); } }); return true; }
  grp=new T.Group(); grp.name='median'; function mk(q,c,nm){ if(!q.i.length) return; var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(q.p,3)); g.setIndex(q.i); g.computeVertexNormals(); var N=g.attributes.normal; for(var j=0;j<N.count;j++) if(N.getY(j)<0) N.setXYZ(j,-N.getX(j),-N.getY(j),-N.getZ(j)); var m=G.mat(c,{roughness:1}); if(m.clone) m=m.clone(); if(G.curveMat) m=G.curveMat(m)||m; m.side=T.DoubleSide; m.polygonOffset=true; m.polygonOffsetFactor=m.polygonOffsetUnits=-20; var o=new T.Mesh(g,m); o.name=nm; o.receiveShadow=true; grp.add(o); }
  mk(CR,0xb9b5aa,'md_curb'); mk(GR,0x6aa860,'md_grass'); mk(YL,0xf4d03a,'md_yel'); G.scene.add(grp); meds.forEach(function(o){ o.visible=false; }); st.len=Math.round(st.len); }
window.G3.register('median',{build:function(){},update:function(dt,G){ G=G&&G.scene?G:window.G3; if(grp) grp.visible=!G.state||G.state().MODE==='hub'; if(done||!window.ROADSMOOTH||!ROADSMOOTH.done) return; if((!(window.SIGNALS&&(SIGNALS.ready||SIGNALS.bad))||window.STREETFILL&&!STREETFILL.done&&!STREETFILL.bad)&&++wait<1500) return; done=true; var t=performance.now(); try{ build(G); }catch(e){ console.warn('[median]',e); } st.ms=Math.round(performance.now()-t); }});
})();
