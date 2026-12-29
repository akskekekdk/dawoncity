/* engine.js — 3D 허브 엔진 코어 + 모듈 드라이버(G3 API)
 * 책임: Three 렌더러/씬/카메라/조명/곡면 셰이더/낮밤/베이스 지면 + 모듈 build/update 호출.
 * 콘텐츠(지형·조경/캐릭터/건물)는 각 모듈 파일이 window.G3로 등록한다.
 * 기존 게임 상태(P, M3, D3, BUILDINGS, DECOR, SCENERY, TOWN, MODE, imgs, nightAmt)는
 * 같은 전역에서 바로 읽는다. 2D는 USE_3D=false로 보존.
 */
(function(){
  if(typeof THREE==='undefined'){ console.warn('[engine] THREE 미로딩'); return; }

  /* 묶음 그림은 태어날 때부터 색 칸(흰색)을 갖는다. 색을 쓰는 묶음과 안 쓰는 묶음이 재질을 함께 쓰면
     r128 은 색 없는 쪽을 그리다 멈춘다(새와 나비가 함께 나오는 날 등) */
  (function(){ var B=THREE.InstancedMesh; if(!B||B._white) return; class InstancedMesh extends B{ constructor(g,m,n){ super(g,m,n||0); if(!this.instanceColor){ var c=new Float32Array((n||0)*3); c.fill(1); this.instanceColor=new THREE.InstancedBufferAttribute(c,3); } } } InstancedMesh._white=1; try{ THREE.InstancedMesh=InstancedMesh; }catch(e){ console.warn('[engine] 묶음 색',e); } })();

  // ── 조정 상수(카메라/곡률) ──
  var FOV=36, CAM_H=7.2, CAM_BACK=6.2, LOOK_AHEAD=2.6, LOOK_H=0.35;
  var CURVE=0.0016;        // 뷰공간 곡률(깊이²에 곱)
  var FOLLOW=0.22;        // 카메라 추적(클수록 바짝 따라옴 → 캐릭터가 중앙 유지)

  var gl=document.getElementById('gl');
  if(!gl){ gl=document.createElement('canvas'); gl.id='gl'; document.body.insertBefore(gl, document.body.firstChild); }

  var renderer=new THREE.WebGLRenderer({canvas:gl, antialias:true, alpha:false});
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio||1));
  /* 길·보도·선은 겹친 면의 순서를 polygonOffset(-13~-24)으로 정한다. 첫 값(기울기 배수)이 그대로면 비스듬히 볼 때 길이 화면에서 16픽셀쯤 앞으로 나와
     바퀴·발·난간 밑동이 길에 묻혔다 → 순서는 그대로 두고 기울기 배수만 1/10(선·건널목·그림자는 길에 묻히지 않게 3/10) */
  (function(){ var gl=renderer.getContext(), po=gl.polygonOffset; gl.polygonOffset=function(f,u){ po.call(gl,f*(f<-17.6?.3:.1),u); }; })();
  renderer.outputEncoding=THREE.sRGBEncoding;
  var scene=new THREE.Scene();
  scene.fog=new THREE.Fog(0xbfd7ea, 120, 330);   // 멀리까지 보이도록 안개를 멀리
  var camera=new THREE.PerspectiveCamera(FOV, 1, 0.1, 620);
  var gyS=0, upS=0, camK={d:0,l:0,e:0};   // 이동 기반 카메라 보정(아래 이동량, 좌우 이동량, 운전 여유)
  var camPos=new THREE.Vector3(0,CAM_H,-CAM_BACK), camLook=new THREE.Vector3(0,LOOK_H,LOOK_AHEAD);

  // ── 곡면 월드 셰이더 주입 (모든 재질이 공유 uniform 사용 → 실내선 0으로 평탄화) ──
  /* 모듈 하나가 멈춰도 나머지는 돌게 오류를 삼키되, 무엇이 몇 번 났는지는 적어 둔다(처음 한 번은 콘솔에도) */
  var OOPS={}; function oops(n,e){ var k=n+' '+(e&&e.message), o=OOPS[k]; if(o) o.n++; else { OOPS[k]={n:1,at:String(e&&e.stack||'').split('\n').slice(0,3).join(' ')}; if(Object.keys(OOPS).length<40&&window.console) console.warn('[update]',k); } }
  var uCurveU={value:CURVE};
  // 구름 그림자(skyfx.js 가 텍스처·세기를 채움): x=시간, y=세기(0이면 건너뜀). 실내(곡률≈0)에서는 꺼짐.
  var uCS={value:new THREE.Vector4(0,0,0,0)}, tCS={value:null};
  var uOut={value:1};   // 1=야외(마을), 0=실내 — 실내 벽그림은 이미 좌우 보정이 되어 있어 뒷면 뒤집기를 하지 않는다
  // 날씨 덮임·창문 불빛(realtown.js 가 채움): x=쌓인 눈, y=젖음, z=불 켜진 창 비율, w=마른 잔디(겨울·늦가을). 재질마다 uSn(눈·비를 맞나)·uLt(창문: 1=색으로, 2=아파트 그림)로 켠다
  var uWx={value:new THREE.Vector4(0,0,0,0)}, WGL=['7f9fb0','9dbccb','5f8294','7596a8','7a9ccf','9fc0d8'].map(function(h){ var c=new THREE.Color('#'+h); return 'step(distance(c,vec3('+c.r.toFixed(4)+','+c.g.toFixed(4)+','+c.b.toFixed(4)+')),.012)'; });
  var WXF=['#include <normal_fragment_maps>','#ifdef STANDARD','if(uTm>.5&&uTx.x+uTx.y>0.){ txGo(diffuseColor.rgb,normal,roughnessFactor); }','if(uCh>0.){ float ch=uCh*smoothstep(.42,.66,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b))); metalnessFactor=mix(metalnessFactor,.92,ch); roughnessFactor=mix(roughnessFactor,.10,ch); }','if(uOut>.5&&(uSn>0.||uLt>0.)){','  float wy=inverseTransformDirection(normal,viewMatrix).y;','  if(uSn>0.&&vCsW.w>-1.5&&(uWx.x>0.||uWx.y>0.||uWx.w>0.)){ vec2 q=vCsW.xy;','    float gn=smoothstep(.02,.12,diffuseColor.g-max(diffuseColor.r,diffuseColor.b)); float up=smoothstep(mix(.42,.10,gn),mix(.8,.62,gn),wy); up*=1.-step(.2,diffuseColor.b-diffuseColor.r)*step(vCsW.w,1.2); float dry=uWx.w*gn*step(.9,wy)*step(vCsW.w,1.2); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.945,.54)*dot(diffuseColor.rgb,vec3(.32,.56,.12)),dry); float w=uWx.y*up*min(1.,uSn*2.); diffuseColor.rgb*=1.-w*mix(.36,.16,gn); roughnessFactor=mix(roughnessFactor,.34,w*(1.-gn*.7));','    float n=.5+.25*sin(q.x*.9+1.7*sin(q.y*.53))+.25*sin(q.y*1.1+1.9*sin(q.x*.47)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.745,.82)+vec3(.075)*n,clamp(uWx.x*uSn*1.7-n*.7,0.,.96)*up); }','  if(uLt>0.&&uWx.z>0.&&abs(wy)<.4) uLit=wxLit(diffuseColor.rgb);','}','#endif'].join('\n');
  /* PBR 텍스처(texmap.js 가 그림을 채운다: 색 변화·노멀·거칠기 × 재질 8가지): k.x=바닥 세기, k.y=벽 세기, k.z=요철 세기. 재질마다 uTm(0 없음 1 땅 2 건물·소품 3 찻길 4 방) */
  var TX={p:{value:null},k:{value:new THREE.Vector4(0,0,0,0)}};
  var TXF=['float txV=0.;','#if defined(STANDARD) && __VERSION__==300','precision mediump sampler2DArray;','uniform sampler2DArray tPB;',
    'void txGo(inout vec3 c,inout vec3 n,inout float ro){ vec3 wn=inverseTransformDirection(n,viewMatrix);','  float up=wn.y, y=vCsW.w; vec2 xz=vCsW.xy; float hz=length(wn.xz); vec2 t=hz>.05?vec2(-wn.z,wn.x)/hz:vec2(1.,0.); bool bd=uTm>1.5, rm=uTm>3.5, sl=bd&&!rm&&up>.22&&up<.93&&y>1.2, fl=up>.6&&!sl, ax=abs(wn.x)>abs(wn.z);',
    '  vec2 q=fl?xz:bd?vec2(dot(xz,t),sl?y/max(hz,.2):y):vec2(ax?xz.y:xz.x,y);',
    '  float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b)), g=rm?0.:smoothstep(.02,.10,c.g-max(c.r,c.b)), gr=c.g/(c.r+.001), bg=c.b/(c.g+.001), L=3., ka=0., kn=0., km=0.;',
    '  bool wd=gr>.58&&gr<.88&&bg<.725&&mx<.86, br=!wd&&gr>.36&&gr<.72&&bg>.62&&bg<.93&&mx<.90;',   // 색으로 나무·벽돌을 가린다
    '  /* 재질 번호 L, 색 세기 ka, 요철 세기 kn, 넓은 얼룩 km */',
    '  if(rm){ wd=wd||gr>.62&&gr<.86&&bg<.80&&mx<.75; if(fl){ if(y>.0085&&y<.2){ L=0.; ka=.45; kn=.5; } else if(wd){ L=5.; ka=.95; kn=.45; } else if(y<.3){ L=2.; ka=.5; kn=.35; } else { ka=.3; kn=.2; } } else if(br){ L=4.; ka=1.; kn=1.; } else if(wd){ L=5.; ka=.8; kn=.4; } else { ka=.24; kn=.35; } if(c.b-c.r>.3) ka=kn=0.; }',   // 방 안: 마루·타일·깔개(바닥보다 살짝 높다)·벽지 결은 은은하게
    '  else if(fl){ if(mx<.47&&mx-mn<.075){ L=0.; ka=.85; kn=1.; km=.55; }',   // 어두운 회색 바닥 = 아스팔트(어느 묶음에 있든)
    '    else if(c.b-c.r>.10) ka=0.;',   // 물·하늘빛 바닥에는 무늬 없음
    '    else if(g>.5){ L=1.; ka=.82; kn=.8; km=.7; } else if((up<.93||y>1.8)&&!bd){ L=7.; ka=.7; kn=1.; km=.4; } else if(y>1.6&&bd){ ka=.4; kn=.4; } else if(!bd&&c.r-c.b>.16){ ka=.55; kn=.6; km=.4; } else if(wd){ L=5.; ka=.9; kn=.8; } else { L=2.; ka=.62; kn=.9; km=.2; } }',
    '  else if(sl){ if(g>.5){ L=1.; ka=.8; kn=.6; } else { L=6.; ka=.95; kn=1.-.6*uWx.y; } }',
    '  else if(g>.3){ L=1.; ka=.8; kn=.7; km=.25; } else if(!bd){ L=7.; ka=.72; kn=1.; km=.35; } else if(c.b-c.r<=.10){ km=.16; if(br){ L=4.; ka=1.05; kn=1.; } else if(wd){ L=5.; ka=.95; kn=.8; } else { ka=.34; kn=.6; } }',
    '  float k=rm?1.:fl||sl?uTx.x:uTx.y; ka*=k; kn*=k*uTx.z; vec4 s=texture(tPB,vec3(q*.4167,L));',
    '  float ma=km>0.?.13*sin(xz.x*.43+1.7*sin(xz.y*.29+y*.2))*sin(xz.y*.51+1.3*sin(xz.x*.21))+.05*sin(xz.x*1.9+2.*sin(xz.y*1.3))*sin(xz.y*2.1+y):0.;',   // 넓은 얼룩
    '  txV=(s.r-.5)*ka+ma*km*k; c*=max(.25,1.+txV); if(ka>0.) ro=clamp(mix(ro,s.a,.75*k),.05,1.);',
    '  if(kn>0.){ vec2 d=(s.gb*2.-1.)*kn; vec3 A, B; if(fl){ A=vec3(1.,0.,0.); B=vec3(0.,0.,1.); } else if(bd){ A=vec3(t.x,0.,t.y); B=vec3(-wn.x*wn.y,hz*hz,-wn.z*wn.y)/max(hz,.05); } else { A=ax?vec3(0.,0.,1.):vec3(1.,0.,0.); B=vec3(0.,1.,0.); } n=normalize((viewMatrix*vec4(normalize(wn+A*d.x+B*d.y),0.)).xyz); }',
    '}','#else','void txGo(inout vec3 c,inout vec3 n,inout float ro){}','#endif'].join('\n');
  /* 물리 기반 재질: 매끈한 것(거칠기 0.55 아래: 차 페인트·유리·크롬·젖은 길)은 하늘·구름·건물 윤곽·해를 비춘다. 프레넬 때문에 비스듬할수록 또렷하다. 그림을 따로 읽지 않는다 */
  var EV={k:{value:1},z:{value:new THREE.Color()},h:{value:new THREE.Color()},g:{value:new THREE.Color()},s:{value:new THREE.Vector4(0,1,0,1)}};
  var EVF=['uniform vec3 evZ,evH,evG;','uniform vec4 evS;','uniform float evK,uCh;',
    '#ifdef STANDARD',
    'vec3 evSky(vec3 r,float ro){ float w=.02+ro*.5, up=smoothstep(-w,w,r.y); vec3 c=mix(evH,evZ,pow(clamp(r.y,0.,1.),.55));',
    '  float cl=texture2D(tCS,r.xz/(abs(r.y)+.35)*.16+vec2(uCS.x*.004,0.)).r; c+=evH*(.35*smoothstep(.45,.75,cl)*smoothstep(.05,.35,r.y));',
    '  float az=atan(r.z,r.x)*5.7296, i=floor(az), f=fract(az), h=.05+.17*fract(sin(i*12.9898)*43758.5453)*step(.12,f); float b=(1.-smoothstep(h-w*.35,h+w*.35,r.y))*up; c=mix(c,evG*.8+evH*.16,b*.85);',
    '  c=mix(mix(evG,evG*.45,clamp(-r.y,0.,1.)),c,up); float sn=max(dot(r,evS.xyz),0.); return c+evS.w*pow(sn,mix(700.,60.,ro))*1.5*(1.-smoothstep(.12,.30,ro)); }',
    'vec3 evGo(vec3 n,vec3 alb,float ro,float me){ float gl=1.-smoothstep(.06,.58,ro); if(gl<=0.||evK<=0.) return vec3(0.); vec3 v=normalize(vec3(vCsW.x,vCsW.w,vCsW.y)-cameraPosition), w=inverseTransformDirection(n,viewMatrix); float c=clamp(-dot(v,w),0.,1.); vec3 f0=mix(vec3(.045),alb,me), f=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-c,5.); return evSky(reflect(v,w),ro)*f*gl*evK; }',
    '#endif'].join('\n');
  function curveMat(m){
    var sn={value:0}, lt={value:0}, tm={value:0}; m._sn=sn; m._lt=lt; m._tx=tm; var ch={value:m._ch||0}; m._chr=ch;
    m.onBeforeCompile=function(sh){
      sh.uniforms.uWx=uWx; sh.uniforms.uSn=sn; sh.uniforms.uLt=lt; sh.uniforms.uTm=tm; sh.uniforms.uTx=TX.k; sh.uniforms.tPB=TX.p; sh.uniforms.evK=EV.k; sh.uniforms.evZ=EV.z; sh.uniforms.evH=EV.h; sh.uniforms.evG=EV.g; sh.uniforms.evS=EV.s; sh.uniforms.uCh=ch;
      sh.uniforms.uCurve=uCurveU; sh.uniforms.uOut=uOut; sh.uniforms.uCS=uCS; sh.uniforms.tCS=tCS;
      sh.vertexShader='uniform float uCurve;\nuniform float uOut;\nvarying vec4 vCsW;\nvarying float vFlp;\n'+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n  vFlp=0.0;\n#ifdef USE_UV\n  if(uvTransform[0][0]>0.0) vFlp=uOut;\n#endif').replace('#include <project_vertex>',
        [ 'vec4 mvPosition = vec4( transformed, 1.0 );',
          '#ifdef USE_INSTANCING','  mvPosition = instanceMatrix * mvPosition;','#endif',
          'vec4 csw = modelMatrix * mvPosition; vCsW = vec4(csw.xz, step(0.001,uCurve), csw.y);',
          'mvPosition = modelViewMatrix * mvPosition;',
          'mvPosition.y -= uCurve * mvPosition.z * mvPosition.z;',
          'gl_Position = projectionMatrix * mvPosition;' ].join('\n'));
      // 양면 간판: 뒤에서 봐도 글자가 거꾸로 보이지 않게 뒷면에서는 그림을 좌우로 뒤집는다
      sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',['#if defined(USE_UV) && defined(DOUBLE_SIDED)','  vec2 uvS = (gl_FrontFacing || vFlp < 0.5) ? vUv : vec2( 1.0 - vUv.x, vUv.y );','#elif defined(USE_UV)','  vec2 uvS = vUv;','#endif',THREE.ShaderChunk.map_fragment.replace('vUv','uvS')].join('\n')).replace('#include <emissivemap_fragment>',THREE.ShaderChunk.emissivemap_fragment.replace('vUv','uvS')+'\n#ifdef STANDARD\n totalEmissiveRadiance+=uLit+evGo(normal,diffuseColor.rgb,roughnessFactor,metalnessFactor);\n#endif').replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\n'+TXF+'\n'+EVF+'\n'+['#ifdef STANDARD','vec3 wxLit(vec3 c){ float k; vec3 id;','  if(uLt>1.5){','    #ifdef USE_UV','    k=step(.05,c.b-c.r); id=vec3(floor(vUv.x*2.),floor(vUv.y*4.),floor(vCsW.x*.02)+floor(vCsW.y*.02)*7.);','    #else','    k=0.; id=vec3(0.);','    #endif','  } else { k=max(max(max('+WGL[0]+','+WGL[1]+'),max('+WGL[2]+','+WGL[3]+')),max('+WGL[4]+','+WGL[5]+')); id=vec3(floor(vCsW.x*.27),floor(vCsW.w*.36),floor(vCsW.y*.27)); }','  if(k<.5) return vec3(0.); float h=wxH(id+3.7); if(h>uWx.z) return vec3(0.); float t=wxH(id+91.3); return (t<.68?vec3(1.,.66,.30):t<.9?vec3(.95,.86,.68):vec3(.55,.72,1.))*(.45+.45*wxH(id+17.9)); }','#endif',''].join('\n')).replace('#include <normal_fragment_maps>',WXF);
      sh.fragmentShader='uniform vec4 uCS;\nuniform sampler2D tCS;\nvarying vec4 vCsW;\nvarying float vFlp;\nuniform vec4 uWx;\nuniform float uSn,uLt,uOut,uTm;\nuniform vec4 uTx;\nvec3 uLit=vec3(0.);\nfloat wxH(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }\n'+
        sh.fragmentShader.replace('#include <encodings_fragment>','#include <encodings_fragment>\n /* 바깥 3인칭: 하얗게 바랜 색을 눌러 준다(밤에는 약하게) */ if(vCsW.z>.5) gl_FragColor.rgb*=mix(vec3(1.),gl_FragColor.rgb,uCS.w);').replace('#include <dithering_fragment>',
        [ '#include <dithering_fragment>',
          'if(uCS.y>0.001 && vCsW.z>0.5){',
          '  float csn=texture2D(tCS, vCsW.xy*0.026-vec2(uCS.x*0.017,0.0)).r;',
          '  float css=smoothstep(0.60,0.72,csn)*uCS.y;',
          '  #ifdef USE_FOG','  css*=1.0-smoothstep(fogNear,fogFar,fogDepth);','  #endif',
          '  gl_FragColor.rgb*=mix(vec3(1.0),vec3(0.74,0.80,0.92),css);',
          '}' ].join('\n'));
    };
    return m;
  }
  function mat(color,opt){ opt=opt||{}; return curveMat(new THREE.MeshStandardMaterial({
    color:color, roughness:(opt.roughness!=null?opt.roughness:0.95), metalness:0.0,
    transparent:!!opt.transparent, opacity:(opt.opacity!=null?opt.opacity:1), flatShading:!!opt.flat })); }

  // ── 조명 ──
  var hemi=new THREE.HemisphereLight(0xdfeaff, 0xcdbfae, 0.5); scene.add(hemi);
  var sun=new THREE.DirectionalLight(0xffe9c8, 0.72); sun.position.set(6,12,4); scene.add(sun);
  var ambient=new THREE.AmbientLight(0xffffff, 0.16); scene.add(ambient);

  // ── 베이스 지면/길(모듈이 그 위에 지형/소품 올림) ──
  var ground=new THREE.Mesh(new THREE.PlaneGeometry(130,130,56,56), mat(0x9ec98a)); ground.rotation.x=-Math.PI/2; ground.name='_ground'; scene.add(ground);
  /* 먼 바탕: 땅판은 사람 둘레 65m 만 깔려 있어, 그 너머 지역 경계의 빈틈이 하늘색 띠로 보였다 → 넓은 바탕을 조금 아래에 한 장 더 */
  var farGround=new THREE.Mesh(new THREE.PlaneGeometry(700,700,40,40), ground.material); farGround.rotation.x=-Math.PI/2; farGround.position.y=-.16; farGround.name='_ground_far'; farGround.renderOrder=5; scene.add(farGround);
  var path=new THREE.Mesh(new THREE.PlaneGeometry(1.7,130,1,56), mat(0xc69f68)); path.rotation.x=-Math.PI/2; path.position.y=0.012; path.name='_path'; scene.add(path);

  // ── 낮/밤 ──
  var skyDay=new THREE.Color(0xbfd7ea), skyNight=new THREE.Color(0x14204a);
  var sunDay=new THREE.Color(0xffe9c8), sunNight=new THREE.Color(0x6a78b8);
  var hemiSkyDay=new THREE.Color(0xdfeaff), hemiSkyNight=new THREE.Color(0x2a3a66);
  var hemiGndDay=new THREE.Color(0xcdbfae), hemiGndNight=new THREE.Color(0x202a44);
  var ambDay=new THREE.Color(0xffffff), ambNight=new THREE.Color(0x44508a);
  function lerpC(a,b,t){ return a.clone().lerp(b,t); }
  function night(){ try{ return nightAmt(); }catch(e){ return 0; } }
  var evA=new THREE.Color(), evV=new THREE.Vector3();
  function applyDayNight(){ var na=night();
    var sky=lerpC(skyDay,skyNight,na); renderer.setClearColor(sky,1); scene.fog.color.copy(sky);
    // 밤엔 전반적으로 어둡고 푸르게(앰비언트/헤미 낮춤 → 창문·가로등 발광이 살아남)
    sun.color.copy(lerpC(sunDay,sunNight,na)); sun.intensity=0.72*(1-na)+0.20*na;
    hemi.color.copy(lerpC(hemiSkyDay,hemiSkyNight,na)); hemi.groundColor.copy(lerpC(hemiGndDay,hemiGndNight,na));
    hemi.intensity=0.5*(1-na)+0.18*na;
    ambient.color.copy(lerpC(ambDay,ambNight,na)); ambient.intensity=0.16*(1-na)+0.13*na;
    /* 반사에 비치는 하늘·땅 */ var wt=uWx.value.y; EV.z.value.setRGB(.30,.50,.80).lerp(evA.setRGB(.02,.035,.09),na).lerp(evA.setRGB(.52,.56,.60),wt*.7*(1-na)); EV.h.value.setRGB(.86,.92,.98).lerp(evA.setRGB(.10,.13,.24),na).lerp(evA.setRGB(.70,.73,.76),wt*.7*(1-na)); EV.g.value.setRGB(.34,.35,.33).lerp(evA.setRGB(.035,.04,.06),na); evV.copy(sun.position).sub(sun.target.position).normalize(); EV.s.value.set(evV.x,evV.y,evV.z,(1-.8*na)*(1-.85*Math.min(1,wt)));
  }

  /* 방 안 조명: 낮에는 바깥 햇빛 그대로라 흰 벽·깔개가 날아갔고, 밤에는 불 켠 가게도 어두웠다 → 낮은 조금 낮추고 밤은 따뜻한 등불빛으로. 동굴은 어둑하게 */
  var rmW=new THREE.Color(0xfff1de), rmG=new THREE.Color(0xa58a72), rmS=new THREE.Color(0xffe6c8);
  function roomLight(){ var na=night(), cv=/^cave_|^tunnel/.test(roomId||''), k=cv?.75:1; sun.intensity=(.34*(1-na)+(cv?.12:.26)*na)*k; hemi.intensity=(.36*(1-na)+(cv?.2:.34)*na)*k; ambient.intensity=(.13*(1-na)+(cv?.1:.15)*na)*k; if(!cv){ sun.color.lerp(rmS,.85*na); hemi.color.lerp(rmW,.9*na); hemi.groundColor.lerp(rmG,.9*na); ambient.color.lerp(rmW,.9*na); } }

  function toScreen(x,y,z){ camera.updateMatrixWorld(); var v=new THREE.Vector3(x,y||0,z).applyMatrix4(camera.matrixWorldInverse);
    v.y-=uCurveU.value*v.z*v.z;   // 곡면 셰이더와 동일하게 보정
    v.applyMatrix4(camera.projectionMatrix);
    return { x:(v.x*0.5+0.5)*window.innerWidth, y:(-v.y*0.5+0.5)*window.innerHeight, vis:v.z<1 }; }

  function resize(){ var w=window.innerWidth, h=window.innerHeight;
    renderer.setSize(w,h,false); camera.aspect=w/h; if(mode==='room') camera.fov=roomFov(); camera.updateProjectionMatrix(); }
  // 방 안 전체가 잘리지 않도록 화면 비율에 맞춰 시야각 보정 (가로가 넓은 화면은 위아래, 세로 화면은 좌우)
  function roomFov(){ var a=window.innerWidth/Math.max(1,window.innerHeight), f=52;
    if(a>1.25) f=52+Math.min(26,(a-1.25)*22);
    else if(a<0.9) f=52+Math.min(30,(0.9-a)*60);
    return f; }
  window.addEventListener('resize',resize); resize();

  // ── 모듈 API ──
  var modules=[], built=false;
  var G3={ WX:uWx, TX:TX, EV:EV,
    THREE:THREE, scene:scene, camera:camera, renderer:renderer,
    oops:OOPS, mat:mat, curveMat:curveMat, cloudShadow:{u:uCS,tex:tCS}, lights:{hemi:hemi,sun:sun,ambient:ambient}, toScreen:toScreen, night:night, curve:function(){ return uCurveU.value; }, setCurveOnly:function(v){ uCurveU.value=v; }, setOut:function(v){ uOut.value=v==null?(mode==='room'?0:1):v; },
    CAM:{ get H(){return CAM_H;}, get BACK(){return CAM_BACK;} },
    // 게임 상태 읽기(쓰기 금지)
    state:function(){ return {
      P:P, M3:M3, D3:D3,
      BUILDINGS:(typeof BUILDINGS!=='undefined'?BUILDINGS:[]),
      DECOR:(typeof DECOR!=='undefined'?DECOR:[]),
      SCENERY:(typeof SCENERY!=='undefined'?SCENERY:[]),
      TOWN:(typeof TOWN!=='undefined'?TOWN:{minX:-9.5,maxX:9.5,minZ:-3,maxZ:22}),
      MODE:MODE, imgs:imgs };
    },
    dot:function(){ if(!this._dot){ var c=document.createElement('canvas'); c.width=c.height=32; var g=c.getContext('2d'), r=g.createRadialGradient(16,16,2,16,16,15); r.addColorStop(0,'rgba(255,255,255,1)'); r.addColorStop(.55,'rgba(255,255,255,.95)'); r.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=r; g.fillRect(0,0,32,32); this._dot=new THREE.CanvasTexture(c); } return this._dot; },   // 둥근 입자(눈·꽃가루·반딧불)
    register:function(name,m){ m._name=name; modules.push(m); if(built && m.build){ try{m.build(G3);}catch(e){console.warn('[mod '+name+'] build',e);} } }
  };
  window.G3=G3;

  function buildOnce(){ if(built) return; built=true;
    modules.forEach(function(m){ if(m.build){ try{m.build(G3);}catch(e){console.warn('[mod '+m._name+'] build',e);} } });
    if(roomsMod && roomsMod.build){ try{roomsMod.build(G3);}catch(e){console.warn('[rooms] build',e);} } }

  // ── 방(실내 3D 디오라마) 지원 ──
  var roomsMod=null, mode='hub', roomId=null;
  G3.registerRooms=function(m){ roomsMod=m; if(built && m.build){ try{m.build(G3);}catch(e){console.warn('[rooms] build',e);} } };
  // 마을(지형/건물/지면/길) 표시 토글. 캐릭터(charactersRoot)와 조명은 유지.
  var HIDE=['terrain','buildings','life','_ground','_ground_far','_path'];
  // 실내에서는 방/캐릭터/조명만 그린다. 마을 모듈이 수십 개로 늘어서(건물·명소·도로·파티클 등 수백 개 오브젝트)
  // 이름 목록으로는 못 숨기므로, 유지할 것(KEEP)만 남기고 전부 숨겼다가 나갈 때 원래 가시성으로 되돌린다.
  var KEEP=['charactersRoot','roomsRoot','fashion'], hidden=null;
  function townVisible(v){
    if(!v){ if(hidden) return; hidden=[];
      scene.children.forEach(function(c){ if(c.isLight||KEEP.indexOf(c.name)>=0) return; if(c.visible){ hidden.push(c); c.visible=false; } }); }
    else { if(hidden){ hidden.forEach(function(c){ c.visible=true; }); hidden=null; }
      scene.children.forEach(function(c){ if(HIDE.indexOf(c.name)>=0) c.visible=true; }); } }
  function enterRoom(id){ mode='room'; roomId=id; buildOnce(); townVisible(false); uCurveU.value=0.0005; uOut.value=0; camera.fov=roomFov(); camera.updateProjectionMatrix();
    camera.position.set(0,3.6,-5.9); roomCamPos.set(0,3.6,-5.9); roomCamLook.set(0,1.25,0.85);
    if(roomsMod && roomsMod.show){ try{roomsMod.show(id,G3);}catch(e){} } }
  function exitRoom(){ mode='hub'; roomId=null; townVisible(true); uCurveU.value=CURVE; uOut.value=1; camera.fov=FOV; camera.updateProjectionMatrix();
    if(roomsMod && roomsMod.hide){ try{roomsMod.hide(G3);}catch(e){} } }

  var active=false;
  function setActive(on){ if(on===active) return; active=on; gl.style.display=on?'block':'none'; if(on) resize(); }

  // 방 카메라(고정, 실내를 비스듬히 내려다봄)
  var roomCamPos=new THREE.Vector3(0,3.6,-5.9), roomCamLook=new THREE.Vector3(0,1.25,0.85);
  /* 가구·점원 뒤에 서서 주인공이 안 보이면 방 카메라가 올라가 내려다본다(움직였을 때만, 0.2초에 한 번 잰다) */
  var rUp=0, rWant=0, rT=0, rX=9, rZ=9, rId=null, RRY=null, rA=new THREE.Vector3(), rB=new THREE.Vector3();
  function roomBlocked(wide){ var root=window.ROOM_ROOT&&ROOM_ROOT(roomId); if(!root) return false; if(!RRY) RRY=new THREE.Raycaster(); RRY.camera=camera; rA.set(0,wide?4.7:3.6,wide?-8.5:-5.9);
    for(var y=.6;y<1;y+=.3){ rB.set(P.px,y,P.pz).sub(rA); var d=rB.length(); RRY.set(rA,rB.normalize()); RRY.far=d-.24; var h=RRY.intersectObject(root,true); for(var i=0;i<h.length;i++){ var o=h[i].object, m=o.material; if(o.isSprite||!m||!Array.isArray(m)&&(m.transparent&&m.opacity<.6||m.visible===false)) continue; return true; } } return false; }
  function roomUp(wide,dt){ dt=Math.min(dt||.016,.1); rT-=dt; if(rId!==roomId){ rId=roomId; rUp=rWant=0; rT=0; rX=99; } if(rT<=0&&Math.hypot(P.px-rX,P.pz-rZ)>.05){ rT=.2; rX=P.px; rZ=P.pz; try{ rWant=roomBlocked(wide)?1:0; }catch(e){ rWant=0; } } rUp+=(rWant-rUp)*(1-Math.exp(-dt*3.2)); return rUp; }
  function render(ts,dt){
    var igc=window.IG&&IG.cur&&IG.cur.c; if(igc&&igc._v3&&!igc.dead) return; /* 실내 3D 게임 중에는 바깥 마을을 그리지 않는다 */
    buildOnce();
    if(mode==='room'){
      { var rf=Math.min(dt||.033,.1)*30, rk=1-Math.pow(.85,rf); var wide=window.ROOM_WIDE&&window.ROOM_WIDE[roomId]; var ru=roomUp(wide,dt); roomCamPos.y+=((wide?4.7+ru*2.7:3.6+ru*1.9)-roomCamPos.y)*rk; roomCamPos.z+=((wide?-8.5+ru*1.7:-5.9+ru*1.1)-roomCamPos.z)*rk; roomCamLook.y+=((wide?1.05:1.25)-roomCamLook.y)*rk; }   // 넓은 방(앞 라운지 포함)은 카메라를 뒤로
      camera.position.lerp(roomCamPos, 1-Math.pow(.8,Math.min(dt||.033,.1)*30)); camera.lookAt(roomCamLook);
      applyDayNight(); roomLight();
      // 캐릭터 모듈만 갱신(마을 소품은 숨김), 방 모듈 갱신
      for(var j=0;j<modules.length;j++){ if(modules[j]._name==='characters' && modules[j].update){ try{modules[j].update(dt,G3);}catch(e){ oops('characters',e); } } }
      if(roomsMod && roomsMod.update){ try{roomsMod.update(dt,G3,roomId);}catch(e){ oops('rooms',e); } }
      if(window.TEXMAP&&TEXMAP.room) try{ TEXMAP.room(roomId); }catch(e){ oops('texmap',e); }
      uCS.value.w=0; renderer.render(scene,camera); return;
    }
    try{ ground.position.set(P.px,0,P.pz); farGround.position.set(P.px,-.16,P.pz); path.position.set(0,0.012,P.pz); }catch(e){}
    // 카메라 팔로우 — 이동 방향에 따라 부드럽게 이동(아래/−z 로 갈 때 뒤로·위로 빠지고 시선은 진행 쪽으로)
    try{ var tx=P.px, tz=P.pz;
      var cm=window.CAM_MOVE||{vx:0,vz:0,ref:1.87,extra:0}, ref=cm.ref||1.87, kk=1-Math.exp(-Math.min(dt||0.016,0.1)*2.4);
      var dn=Math.max(0,Math.min(1.6,-cm.vz/ref)), lt=Math.max(-1.6,Math.min(1.6,cm.vx/ref)), ex=cm.extra||0, nf=Math.min(dt||0.033,0.1)*30, KF=1-Math.pow(1-FOLLOW,nf), KY=1-Math.pow(0.75,nf), KG=1-Math.pow(0.88,nf), KU=1-Math.pow(0.92,nf);   /* 화면 주기가 흔들려도 같은 빠르기로 따라간다 */
      camK.d+=(dn-camK.d)*kk; camK.l+=(lt-camK.l)*kk; camK.e+=(ex-camK.e)*kk;
      var cz=window.CAM_ZOOM||1, back=(CAM_BACK+2.2*camK.d+1.8*camK.e)*cz, hh=(CAM_H+1.1*camK.d+0.9*camK.e)*cz, ahead=LOOK_AHEAD-2.8*camK.d;
      camPos.x+=((tx+camK.l*0.3)-camPos.x)*KF; camPos.z+=((tz-back)-camPos.z)*KF; camPos.y+=(hh-camPos.y)*KY;
      camLook.x+=((tx+camK.l*0.7)-camLook.x)*KF; camLook.z+=((tz+ahead)-camLook.z)*KF; camLook.y=LOOK_H;
      var gy=0, up=0; if(window.GH){ gy=GH(P.px,P.pz)+(window.CAM_Y||0); up=Math.max(0,GH(P.px,P.pz+4.5)-gy); } gyS+=(gy-gyS)*KG; upS+=(up-upS)*KU; camera.position.set(camPos.x,camPos.y+gyS+upS*0.55,camPos.z); camera.lookAt(camLook.x,camLook.y+gyS+upS*0.12,camLook.z);
    }catch(e){}
    applyDayNight();
    if(window.FPV) try{ FPV.pre(dt); }catch(e){}   // 👁️ 1인칭 시점 켜기/끄기(js/fpv.js)
    for(var i=0;i<modules.length;i++){ if(modules[i].update){ try{modules[i].update(dt,G3);}catch(e){ oops(modules[i]._name,e); } } }
    if(window.FPV&&FPV.on){ FPV.frame(renderer,scene,camera,dt); if(window.AVM) AVM.frame(renderer,scene,dt); return; }
    uCS.value.w=.52*(1-.75*night());
    renderer.render(scene,camera); if(window.CUTAWAY) try{ CUTAWAY.frame(renderer,scene,camera,dt); }catch(e){ CUTAWAY.on=false; console.warn('[cutaway]',e); } if(window.AVM) AVM.frame(renderer,scene,dt);
  }

  window.engine3d={ render:render, setActive:setActive, resize:resize, toScreen:toScreen,
    enterRoom:enterRoom, exitRoom:exitRoom, mode:function(){return mode;},
    setCurve:function(v){ CURVE=v; uCurveU.value=v; }, setCam:function(o){ if(o.H!=null)CAM_H=o.H; if(o.BACK!=null)CAM_BACK=o.BACK; if(o.AHEAD!=null)LOOK_AHEAD=o.AHEAD; if(o.FOV!=null){camera.fov=o.FOV;camera.updateProjectionMatrix();} },
    _info:function(){ return {active:active, built:built, mode:mode, room:roomId, modules:modules.map(function(m){return m._name;}), rooms:!!roomsMod}; } };
  console.log('[engine] core ready (three r'+THREE.REVISION+')');
})();
