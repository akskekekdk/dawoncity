/* make_scattermap.js — 마을을 위에서 내려다본 그림(색·높이)으로 땅을 분류해 js/scatter_data.js 를 만든다(풀포기·들꽃·돌을 놓을 자리, js/scatter.js).
 *  배치·땅을 바꾼 뒤에는 make_groundmap.js → make_solidmap.js 다음에  node christmas-tree/tools/make_scattermap.js  로 다시 돌린다(소프트웨어 그래픽으로 10분쯤).
 *  칸(1m) 값: 0 놓지 않음 / 1 잔디 / 2 모래 / 3 흙·바위 / 4 눈. 눈에 보이는 맨 위 면이 발 높이와 같고, 포장·물이 아닌 곳만.
 */
const fs=require('fs'), path=require('path'), {chromium}=require('playwright');
const A=path.join(__dirname,'../app/src/main/assets'), OUT=path.join(A,'js/scatter_data.js');
const scan=async function(){ const T=THREE,X0=-310,Z0=-20,W=1720,H=1100,TS=80,R=2,N=TS*R,GMP={A:new Uint8Array(W*H),n:0,cnt:[0,0,0,0,0]},PP=G3.state().P; let ts=1e6;
const NAT=/^(_ground|_ground_far|terrain|terrain_ext|terrain_more|terrain_acts|groundmap|layout_annex|northland|waterfall|worldfix|hangang|brooks|bigmap|regions|netherlands|yeosu|dongtan|suwon)$/,MOV=/^(charactersRoot|life|lm_npc|lm_steam|weather|roomsRoot|balloon|villagers|fpv|swim|swimfx|sky|clouds|job_folk|realtown|roomroot|traffic|bus|busdrive|car|transit|taxi|moto|act_.*|wake|wheeldust|headglow|lampglow|litter)$/i;
const RT=new T.WebGLRenderTarget(N,N),cam=new T.OrthographicCamera(-TS/2,TS/2,TS/2,-TS/2,1,90),dm=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:2}),gl=G3.renderer,S=G3.scene,b1=new Uint8Array(N*N*4),b2=new Uint8Array(N*N*4),b3=new Uint8Array(N*N*4);
T2.fakeHour=13;T2.fakeWeather='sun';T2.fakeSeason='summer';TEXMAP.on=0;if(window.SCATTER)SCATTER.on=0;const nx=Math.ceil(W/TS),nz=Math.ceil(H/TS),tot=nx*nz;
const hgt=(b,k)=>{const d=(b[k*4]/(256*256*256)+b[k*4+1]/(256*256)+b[k*4+2]/256+b[k*4+3])/255*(255/256)*1;return 60-(1+d*89)};
while(GMP.n<tot){const n=GMP.n++,tx=n%nx,tz=(n-tx)/nx,cx=X0+tx*TS+TS/2,cz=Z0+tz*TS+TS/2;PP.px=cx;PP.pz=cz;for(let f=0;f<14;f++)engine3d.render(ts+=33,.033);await new Promise(r=>setTimeout(r,0));
 const vis=[],lit=[];S.children.forEach(o=>{if(o.isLight||o===G3.camera)return;if(MOV.test(o.name)){vis.push([o,o.visible]);o.visible=false}});S.traverse(o=>{if(o.isLight){lit.push([o,o.visible,o.intensity,o.color.getHex()]);}});const al=G3.lights.ambient;lit.forEach(q=>{q[0].intensity=q[0]===al?1:0});al.color.setHex(0xffffff);
 const fg=S.fog&&[S.fog.near,S.fog.far];if(S.fog){S.fog.near=1e8;S.fog.far=1e9}const bg=S.background;S.background=null;const cu=G3.curve();G3.setCurveOnly(0);const cw=G3.cloudShadow.u.value.w;G3.cloudShadow.u.value.w=0;const wx=G3.WX.value.clone();G3.WX.value.set(0,0,0,0);const tk=G3.TX.k.value.clone();G3.TX.k.value.set(0,0,0,0);
 cam.position.set(cx,60,cz);cam.up.set(0,0,-1);cam.lookAt(cx,0,cz);cam.updateMatrixWorld(true);const cc=new T.Color();const ca=gl.getClearAlpha();gl.getClearColor(cc);
 gl.setRenderTarget(RT);gl.setClearColor(0,0);gl.clear();gl.render(S,cam);gl.readRenderTargetPixels(RT,0,0,N,N,b1);
 S.overrideMaterial=dm;gl.setClearColor(0xffffff,1);gl.clear();gl.render(S,cam);gl.readRenderTargetPixels(RT,0,0,N,N,b2);
 const v2=[];S.children.forEach(o=>{if(o.isLight||NAT.test(o.name))return;v2.push([o,o.visible]);o.visible=false});gl.clear();gl.render(S,cam);gl.readRenderTargetPixels(RT,0,0,N,N,b3);v2.forEach(q=>q[0].visible=q[1]);
 S.overrideMaterial=null;gl.setRenderTarget(null);gl.setClearColor(cc,ca);S.background=bg;if(fg){S.fog.near=fg[0];S.fog.far=fg[1]}G3.setCurveOnly(cu);G3.cloudShadow.u.value.w=cw;G3.WX.value.copy(wx);G3.TX.k.value.copy(tk);vis.forEach(q=>q[0].visible=q[1]);lit.forEach(q=>{q[0].intensity=q[2];q[0].color.setHex(q[3])});
 /* 그림의 위쪽 = -z, 아래줄이 k=0 */ const C=new Uint8Array(N*N),hh=new Float32Array(N*N);for(let k=0;k<N*N;k++)hh[k]=hgt(b2,k);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,x=cx-TS/2+(i+.5)/R,z=cz+TS/2-(j+.5)/R;const r=b1[k*4]/255,g=b1[k*4+1]/255,b=b1[k*4+2]/255;const h=hh[k];if(b1[k*4+3]<200)continue;if(Math.abs(h-GH(x,z))>.16)continue;if(i>0&&Math.abs(hh[k-1]-h)>.35||j>0&&Math.abs(hh[k-N]-h)>.35)continue;if(COL.inWater(x,z)||WATERMASK(x,z)||T2.pave(x,z)||STREETFILL.paved(x,z))continue;const nat=Math.abs(hgt(b3,k)-h)<.03,mx=Math.max(r,g,b),mn=Math.min(r,g,b);let c=0;if(g>Math.max(r,b)*1.12)c=1;else if(nat){if(mn>.78)c=4;else if(r>g&&g>b&&r-b>.12)c=r>.55?2:3;else if(mx-mn<.09&&mx<.6)c=3}C[k]=c}
 for(let v=0;v<TS;v++)for(let u=0;u<TS;u++){const a=[0,1].map(q=>[0,1].map(p=>C[(N-1-(v*2+q))*N+u*2+p])).flat();const ix=tx*TS+u,iz=tz*TS+v;if(ix>=W||iz>=H)continue;const c=a[0]===a[1]&&a[1]===a[2]&&a[2]===a[3]?a[0]:0;GMP.A[iz*W+ix]=c;GMP.cnt[c]++}
}

/* 외톨이 칸 정리 */const A=GMP.A,B=A.slice();for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;if(!A[k])continue;let n=0;for(const d of [1,-1,W,-W])if(A[k+d]===A[k])n++;if(n<1)B[k]=0}
const out=[];let c=-1,l=0;for(let k=0;k<=B.length;k++){const v=k<B.length?B[k]:-1;if(v===c)l++;else{if(l)out.push(c+(l>1?l.toString(36):''));c=v;l=1}}const d=out.join('.')+'.';const h=Math.round(BLD_REG.reduce((s,b)=>b.ext?s:s+b.x*7+b.z*13,0));

return {d,h,cnt:GMP.cnt}; };
(async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--no-sandbox','--allow-file-access-from-files']}), p=await b.newPage({viewport:{width:400,height:800}}); p.setDefaultTimeout(0); await p.goto('file://'+path.join(A,'index.html')); await p.waitForFunction(()=>window.__loadDone===true&&window.SOLIDFILL&&SOLIDFILL.done&&window.STREETFILL&&STREETFILL.done,null,{timeout:900000}); await p.waitForTimeout(1500); const r=await p.evaluate(scan); console.log(JSON.stringify(r.cnt),r.d.length,'글자',r.h);
  fs.writeFileSync(OUT,"/* scatter_data.js — 자동 생성(christmas-tree/tools/make_scattermap.js). 손으로 고치지 말 것. */\nwindow.SCATTER_DATA={h:"+r.h+",d:'"+r.d+"'};\n"); await b.close(); })().catch(e=>{ console.error(e); process.exit(1); });
