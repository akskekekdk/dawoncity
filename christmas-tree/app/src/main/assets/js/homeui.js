/* homeui.js — 🏠 우리집 방 런타임: 가구 배치 데이터 → 3D 객체, 꾸미기 모드(카탈로그·미리보기·드래그·회전·삭제), 가전 상호작용 버튼, 인테리어 점수 칩.
 *  HomeRoom(opt) 은 home.js 가 방마다 하나씩 만든다. 저장 키 home_layout(schemaVersion 1).
 *  UI: 한글, 터치 영역 44px 이상, 닫기(완료)는 항상 보임, 모달은 T2.modal(중복 방지 T2.anyModal()). */
(function(){
'use strict';
var T=window.THREE, HF=window.HOMEFURN; if(!T||!HF||!window.G3) return;
var PI=Math.PI, BY=HF.by, GRID=HF.GRID, FONT='"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
var HUI=window.HOMEUI={rooms:{},cur:null,editing:false};
function toast(t){ try{ if(window.showToast) showToast(t); }catch(e){} }
function q2(n){ return Math.round(n*100)/100; }

/* ───────── 가구 → 월드 변환 ───────── */
function xform(g,it,d,R){ if(d.mount==='wall'){ if(it.w==='B'){ g.position.set(it.s,it.y,R.zB); g.rotation.y=0; } else if(it.w==='W'){ g.position.set(-R.hx,it.y,it.s); g.rotation.y=-PI/2; } else { g.position.set(R.hx,it.y,it.s); g.rotation.y=PI/2; } }
  else if(d.mount==='ceil'){ g.position.set(it.x,R.H-d.h,it.z); g.rotation.y=(it.r|0)*PI/2; } else { g.position.set(it.x,0,it.z); g.rotation.y=(it.r|0)*PI/2; } }
function clean(it){ var o={t:it.t,v:it.v|0}; if(it.w){ o.w=it.w; o.s=q2(it.s); o.y=q2(it.y); } else { o.x=q2(it.x); o.z=q2(it.z); o.r=it.r|0; } if(it.on) o.on=1; return o; }

/* ───────── 방 ───────── */
function HomeRoom(o){ this.key=o.key; this.name=o.name; this.R=o.R; this.g=o.group; this.itemsG=new T.Group(); this.g.add(this.itemsG); this.items=[]; this.objs=[]; this.uid=1; this.defaults=o.defaults||[]; this.t=0; this.onChange=o.onChange; HUI.rooms[this.key]=this; }
HomeRoom.prototype.add=function(it){ var d=BY[it.t]; if(!d) return null; var g=HF.build(it.t,it.v); if(!g) return null; xform(g,it,d,this.R); var obj={uid:this.uid++,it:it,def:d,g:g}; g.userData.hid=obj.uid; this.itemsG.add(g); HF.prime(obj); this.items.push(it); this.objs.push(obj); return obj; };
HomeRoom.prototype.drop=function(obj){ var i=this.objs.indexOf(obj); if(i<0) return; this.objs.splice(i,1); this.items.splice(i,1); this.itemsG.remove(obj.g); if(obj.scr){ obj.scr.tx.dispose(); obj.scr.mat.dispose(); } HF.dispose(obj.g); };
HomeRoom.prototype.clear=function(){ while(this.objs.length) this.drop(this.objs[this.objs.length-1]); };
HomeRoom.prototype.fill=function(list){ this.clear(); var self=this, n=0; list.forEach(function(raw){ if(self.items.length>=HF.MAXITEMS) return; var it={t:raw.t,v:raw.v|0}; if(raw.w){ it.w=raw.w; it.s=+raw.s; it.y=+raw.y; } else { it.x=+raw.x; it.z=+raw.z; it.r=raw.r|0; } if(raw.on) it.on=1; if(!BY[it.t]) return; var why=HF.check(it,self.R,self.items); if(why&&it.x!=null){ var ab=HF.aabb(it,self.R), RR=self.R; it.x+=(ab.x0<-RR.hx?-RR.hx-ab.x0:0)+(ab.x1>RR.hx?RR.hx-ab.x1:0); it.z+=(ab.z0<RR.zF?RR.zF-ab.z0:0)+(ab.z1>RR.zB?RR.zB-ab.z1:0); it.x=Math.round(it.x*1000)/1000; it.z=Math.round(it.z*1000)/1000; why=HF.check(it,self.R,self.items); } if(why){ if(window.__homeDebug) console.warn('[home] drop '+it.t+' '+why); return; } self.add(it); n++; }); return n; };
HomeRoom.prototype.load=function(){ var s=HF.loadAll(); var sv=s&&s.rooms&&s.rooms[this.key]; this.fill(sv&&Array.isArray(sv.items)?sv.items:this.defaults); this.afterChange(true); };
HomeRoom.prototype.reset=function(){ this.fill(this.defaults); this.afterChange(); };
HomeRoom.prototype.toJSON=function(){ return {items:this.items.map(clean)}; };
HomeRoom.prototype.save=function(){ var s=HF.loadAll(), rooms=(s&&s.rooms)||{}; for(var k in HUI.rooms) if(HUI.rooms[k]._loaded) rooms[k]=HUI.rooms[k].toJSON(); HF.saveAll(rooms); };
HomeRoom.prototype.score=function(){ return HF.score(this.items,this.R); };
HomeRoom.prototype.afterChange=function(noSave){ this._loaded=true; if(!noSave) this.save(); if(this.onChange) this.onChange(this); updateChip(); };
HomeRoom.prototype.find=function(id){ return this.objs.filter(function(o){ return o.it.t===id; }); };
HomeRoom.prototype.update=function(dt){ this.t+=dt; for(var i=0;i<this.objs.length;i++){ var o=this.objs[i]; if(o.def.act&&o.def.act!=='house') HF.fx(o,dt,this.t); } if(HUI.hold) pulseGhost(this.t); };
HomeRoom.prototype.reach=function(px,pz){ var out=[]; for(var i=0;i<this.objs.length;i++){ var o=this.objs[i]; if(!o.def.act) continue; var a=HF.aabb(o.it,this.R), dx=Math.max(a.x0-px,0,px-a.x1), dz=Math.max(a.z0-pz,0,pz-a.z1), d=Math.hypot(dx,dz), lim=o.def.mount==='wall'?1.35:o.def.mount==='ceil'?.6:o.def.act==='house'?1.4:1.0; if(d<lim) out.push([d,o]); } out.sort(function(x,y){ return x[0]-y[0]; }); return out.slice(0,3).map(function(x){ return x[1]; }); };
HomeRoom.prototype.toggle=function(o){ var k=o.def.act; if(k==='house'){ if(HUI.onHouse) HUI.onHouse(this,o); HF.sfx('door'); return; } o.it.on=o.it.on?0:1; HF.applyOn(o); HF.sfx(HF.acts[k].snd); this.save(); updateAct(); };
HF.Room=HomeRoom;

/* ───────── DOM 도우미 ───────── */
function h(tag,css,txt,fn){ var e=document.createElement(tag); if(css) e.style.cssText=css; if(txt!=null) e.textContent=txt; if(fn){ e.addEventListener('click',function(ev){ ev.stopPropagation(); fn(ev); }); } ['pointerdown','touchstart','mousedown'].forEach(function(ev){ e.addEventListener(ev,function(x){ x.stopPropagation(); }); }); return e; }
var BTN='border:0;border-radius:14px;min-height:46px;min-width:46px;padding:0 14px;font:800 14px '+FONT+';cursor:pointer;color:#3a2a20;background:#fffaf0;box-shadow:0 2px 8px rgba(0,0,0,.28);touch-action:manipulation;';
var ui=null;
function ensureUI(){ if(ui) return ui; ui={};
  var sa='env(safe-area-inset-bottom,0px)', st='env(safe-area-inset-top,0px)';
  ui.edit=h('button',BTN+'position:fixed;right:12px;bottom:calc('+sa+' + 16px);z-index:31;display:none;min-width:84px;min-height:52px;font-size:15px;background:#ffd27a',null,function(){ openEdit(); }); ui.edit.innerHTML='🛋️ 꾸미기';
  ui.act=h('div','position:fixed;left:50%;transform:translateX(-50%);bottom:calc('+sa+' + 78px);z-index:31;display:none;flex-direction:column-reverse;gap:6px;align-items:center;max-width:86vw');
  ui.chip=h('button',BTN+'position:fixed;left:50%;transform:translateX(-50%);top:calc('+st+' + 10px);z-index:31;display:none;min-height:44px;font-size:13px;background:rgba(255,253,247,.94)',null,function(){ openScore(); });
  [ui.edit,ui.act,ui.chip].forEach(function(e){ document.body.appendChild(e); });
  /* 꾸미기 모드 */
  ui.root=h('div','position:fixed;inset:0;z-index:36;display:none;touch-action:none;font-family:'+FONT);
  ui.ov=h('div','position:absolute;inset:0;touch-action:none;background:transparent'); ui.root.appendChild(ui.ov);
  ui.top=h('div','position:absolute;left:0;right:0;top:calc('+st+' + 8px);display:flex;gap:8px;padding:0 10px;align-items:center;justify-content:space-between;pointer-events:none');
  ui.done=h('button',BTN+'pointer-events:auto;background:#7fd48a;min-width:84px','✔ 완료',function(){ closeEdit(); });
  ui.chip2=h('button',BTN+'pointer-events:auto;font-size:13px;background:rgba(255,253,247,.95);flex:1;max-width:260px',null,function(){ openScore(); });
  ui.reset=h('button',BTN+'pointer-events:auto;min-width:60px;font-size:13px','↺ 기본',function(){ askReset(); });
  ui.cnt=h('div','position:absolute;right:12px;top:calc('+st+' + 62px);font:800 12px '+FONT+';color:#fff;background:rgba(0,0,0,.45);border-radius:10px;padding:4px 9px;pointer-events:none');
  ui.top.appendChild(ui.done); ui.top.appendChild(ui.chip2); ui.top.appendChild(ui.reset); ui.root.appendChild(ui.top); ui.root.appendChild(ui.cnt);
  /* 카탈로그 */
  ui.cat=h('div','position:absolute;left:0;right:0;bottom:0;padding:6px 8px calc('+sa+' + 8px);background:linear-gradient(#0000,#000b 16%);display:flex;flex-direction:column;gap:6px');
  ui.tabs=h('div','display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;touch-action:pan-x'); ui.cards=h('div','display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;touch-action:pan-x;padding-bottom:2px');
  ui.catHint=h('div','font:700 11px '+FONT+';color:#ffe9b8;padding:0 4px','카드를 눌러 놓고, 이미 놓인 가구는 눌러서 옮기거나 치울 수 있어요'); ui.cat.appendChild(ui.catHint); ui.cat.appendChild(ui.tabs); ui.cat.appendChild(ui.cards); ui.root.appendChild(ui.cat);
  /* 들고 있을 때 */
  ui.hold=h('div','position:absolute;left:0;right:0;bottom:0;padding:6px 10px calc('+sa+' + 10px);display:none;flex-direction:column;gap:8px;align-items:center;background:linear-gradient(#0000,#000a 20%)');
  ui.hint=h('div','font:800 13px '+FONT+';color:#fff;background:rgba(0,0,0,.55);border-radius:12px;padding:6px 12px;min-height:20px;text-align:center'); ui.nm=h('div','font:800 12px '+FONT+';color:#ffe9b8');
  var row=h('div','display:flex;gap:8px;align-items:flex-end;justify-content:center;flex-wrap:wrap');
  ui.bRot=h('button',BTN,'⟲ 회전',function(){ holdRot(); }); ui.bCol=h('button',BTN,'🎨 색',function(){ holdColor(); }); ui.bDel=h('button',BTN+'background:#ffd0cc','🗑 삭제',function(){ holdDelete(); }); ui.bOk=h('button',BTN+'background:#7fd48a;min-width:96px','✔ 놓기',function(){ holdConfirm(); }); ui.bNo=h('button',BTN,'✖ 취소',function(){ holdCancel(); });
  [ui.bRot,ui.bCol,ui.bDel,ui.bNo,ui.bOk].forEach(function(b){ row.appendChild(b); });
  var pad=h('div','display:grid;grid-template-columns:repeat(3,46px);grid-template-rows:repeat(3,46px);gap:3px;position:absolute;right:10px;bottom:calc('+sa+' + 76px)');
  function pb(txt,gx,gy,dx,dy){ var b=h('button',BTN+'min-width:46px;padding:0;font-size:18px;grid-column:'+gx+';grid-row:'+gy,txt,function(){ nudge(dx,dy); }); pad.appendChild(b); }
  pb('▲',2,1,0,1); pb('◀',1,2,-1,0); pb('▶',3,2,1,0); pb('▼',2,3,0,-1); ui.pad=pad;
  ui.hold.appendChild(ui.nm); ui.hold.appendChild(ui.hint); ui.hold.appendChild(row); ui.root.appendChild(ui.hold); ui.root.appendChild(pad); pad.style.display='none';
  document.body.appendChild(ui.root);
  /* 포인터 */
  var drag=false; ui.ov.addEventListener('pointerdown',function(e){ e.stopPropagation(); e.preventDefault(); var r=HUI.cur; if(!r) return; if(HUI.hold){ drag=true; holdTo(e); } else { var o=pickObj(e); if(o) startHold(o); } },{passive:false});
  ui.ov.addEventListener('pointermove',function(e){ if(drag&&HUI.hold){ e.preventDefault(); holdTo(e); } },{passive:false}); window.addEventListener('pointerup',function(){ drag=false; }); ui.ov.addEventListener('pointercancel',function(){ drag=false; });
  return ui; }

/* ───────── 레이 ───────── */
var RC=new T.Raycaster(), NDC=new T.Vector2(), PL=new T.Plane(new T.Vector3(0,1,0),0), HIT=new T.Vector3();
function ray(e){ NDC.set(e.clientX/window.innerWidth*2-1,-(e.clientY/window.innerHeight*2-1)); G3.camera.updateMatrixWorld(); RC.setFromCamera(NDC,G3.camera); return RC; }
function pickObj(e){ var r=HUI.cur; if(!r) return null; var rc=ray(e), hits=rc.intersectObjects(r.itemsG.children,true); for(var i=0;i<hits.length;i++){ var o=hits[i].object; while(o&&!(o.userData&&o.userData.hid)) o=o.parent; if(!o) continue; for(var j=0;j<r.objs.length;j++) if(r.objs[j].uid===o.userData.hid) return r.objs[j]; } return null; }
function snap(c,w,lo,hi){ var e0=Math.round((c-w/2)/GRID)*GRID; var v=e0+w/2; v=Math.max(lo+w/2,Math.min(hi-w/2,v)); return Math.round(v*1000)/1000; }

/* ───────── 들고 있기(배치 미리보기) ───────── */
var decalMat=null;
function startHold(obj,def,spot){ var r=HUI.cur; if(!r) return; var it, isNew=!obj;
  if(obj){ it=JSON.parse(JSON.stringify(obj.it)); HUI.holdOrig=JSON.parse(JSON.stringify(obj.it)); r.drop(obj); }
  else { if(r.items.length>=HF.MAXITEMS){ toast('가구는 방마다 '+HF.MAXITEMS+'개까지 놓을 수 있어요'); HF.sfx('bad'); return; } it=spot||HF.findSpot(def.id,r.R,r.items); HUI.holdOrig=null; if(!it){ toast('놓을 자리가 없어요. 가구를 정리해 보세요'); HF.sfx('bad'); return; } if(def.mount==='floor'||def.mount==='ceil'){ it.r=it.r|0; } }
  it.v=it.v|0; HUI.hold={it:it,isNew:isNew,g:null,ok:null}; buildGhost(); refreshHold(); }
function buildGhost(){ var H=HUI.hold, r=HUI.cur; if(H.g){ r.g.remove(H.g); HF.dispose(H.g); H.g=null; } var d=BY[H.it.t]; var g=HF.build(H.it.t,H.it.v); var wrap=new T.Group(); wrap.add(g); HF.setGhost(g,true);
  if(d.mount==='floor'||d.mount==='ceil'){ if(!decalMat) decalMat=HF.M(0x5fe08a,{r:1,e:.5,ec:0x2fc060,o:.35}); var dm=new T.Mesh(HF.geo.pl(d.w,d.d),decalMat); dm.rotation.x=-PI/2; dm.position.y=0.015; dm.userData.keepMat=true; dm.userData.decal=true; wrap.add(dm); H.decal=dm; if(d.mount==='ceil') dm.position.y=-(r.R.H-d.h)+0.015; } else H.decal=null;
  H.g=wrap; H.ok=null; r.g.add(wrap); placeGhost(); }
function placeGhost(){ var H=HUI.hold, r=HUI.cur, d=BY[H.it.t]; xform(H.g,H.it,d,r.R); var why=HF.check(H.it,r.R,r.items); H.why=why; var ok=!why; if(H.ok!==ok){ H.ok=ok; HF.setGhost(H.g.children[0],ok); if(H.decal) H.decal.material=HF.M(ok?0x5fe08a:0xff5a5a,{r:1,e:.5,ec:ok?0x2fc060:0xd03030,o:.35}); } refreshHold(); }
function pulseGhost(t){ var H=HUI.hold; if(!H||!H.g) return; H.g.children[0].position.y=0.0; }
function holdTo(e){ var H=HUI.hold, r=HUI.cur; if(!H) return; var d=BY[H.it.t], R=r.R, rc=ray(e), it=H.it;
  if(d.mount==='wall'){ var best=null, bd=1e9, ws=['B','W','E'];
    ws.forEach(function(w){ var pl=w==='B'?new T.Plane(new T.Vector3(0,0,-1),R.zB):w==='W'?new T.Plane(new T.Vector3(1,0,0),R.hx):new T.Plane(new T.Vector3(-1,0,0),R.hx); var p=rc.ray.intersectPlane(pl,HIT); if(!p) return; var s=w==='B'?HIT.x:HIT.z, y=HIT.y;
      var lo=w==='B'?-R.hx:R.zF, hi=w==='B'?R.hx:R.zB; var cs=snap(s,d.w,lo,hi), cy=Math.max(0,Math.min(R.H-d.h,Math.round((y-d.h/2)/GRID)*GRID)); var pt=new T.Vector3(w==='B'?cs:(w==='W'?-R.hx:R.hx),cy+d.h/2,w==='B'?R.zB:cs); var dist=rc.ray.distanceToPoint(pt); if(dist<bd){ bd=dist; best={w:w,s:cs,y:Math.round(cy*1000)/1000}; } });
    if(best){ it.w=best.w; it.s=best.s; it.y=best.y; } }
  else { var p2=rc.ray.intersectPlane(PL,HIT); if(!p2) return; var f=HF.footprint(d,it.r|0); it.x=snap(HIT.x,f.w,-R.hx,R.hx); it.z=snap(HIT.z,f.d,R.zF,R.zB); }
  placeGhost(); }
function nudge(dx,dy){ var H=HUI.hold, r=HUI.cur; if(!H) return; var it=H.it, d=BY[H.it.t], R=r.R;
  if(d.mount==='wall'){ if(dy){ it.y=Math.max(0,Math.min(R.H-d.h,Math.round((it.y+dy*GRID)*100)/100)); } else { var lo=it.w==='B'?-R.hx:R.zF, hi=it.w==='B'?R.hx:R.zB, ns=it.w==='B'?it.s-dx*GRID:it.s+dx*GRID; it.s=Math.max(lo+d.w/2,Math.min(hi-d.w/2,Math.round(ns*100)/100)); } }
  else { var f=HF.footprint(d,it.r|0); it.x=Math.max(-R.hx+f.w/2,Math.min(R.hx-f.w/2,Math.round((it.x-dx*GRID)*100)/100)); it.z=Math.max(R.zF+f.d/2,Math.min(R.zB-f.d/2,Math.round((it.z+dy*GRID)*100)/100)); }
  placeGhost(); }
function holdRot(){ var H=HUI.hold; if(!H) return; var d=BY[H.it.t]; if(d.mount==='wall') return; H.it.r=((H.it.r|0)+1)&3; var R=HUI.cur.R, f=HF.footprint(d,H.it.r); H.it.x=Math.max(-R.hx+f.w/2,Math.min(R.hx-f.w/2,H.it.x)); H.it.z=Math.max(R.zF+f.d/2,Math.min(R.zB-f.d/2,H.it.z)); placeGhost(); HF.tone(700,.05,'sine',.04); }
function holdColor(){ var H=HUI.hold; if(!H) return; var d=BY[H.it.t]; H.it.v=((H.it.v|0)+1)%d.vs.length; buildGhost(); HF.tone(900,.05,'sine',.04); }
function endHold(){ var H=HUI.hold, r=HUI.cur; if(H&&H.g){ r.g.remove(H.g); HF.dispose(H.g); } HUI.hold=null; HUI.holdOrig=null; refreshHold(); }
function holdConfirm(){ var H=HUI.hold, r=HUI.cur; if(!H) return; if(H.why){ toast('⚠️ '+H.why); HF.sfx('bad'); return; } var it=H.it; endHold(); r.add(it); r.afterChange(); HF.sfx('place'); renderCat(); }
function holdCancel(){ var H=HUI.hold, r=HUI.cur; if(!H) return; var orig=HUI.holdOrig; endHold(); if(orig){ r.add(orig); r.afterChange(true); } renderCat(); }
function holdDelete(){ var H=HUI.hold, r=HUI.cur; if(!H) return; if(H.isNew){ holdCancel(); return; } endHold(); HUI.holdOrig=null; r.afterChange(); HF.sfx('bad'); toast('🗑 치웠어요'); renderCat(); }
function refreshHold(){ if(!ui) return; var H=HUI.hold; ui.hold.style.display=H?'flex':'none'; ui.cat.style.display=H?'none':'flex'; ui.pad.style.display=H?'grid':'none';
  if(H){ var d=BY[H.it.t]; var cm=Math.round(d.w*100)+'×'+Math.round(d.d*100)+'×'+Math.round(d.h*100)+'cm'; ui.nm.textContent=d.e+' '+d.ko+' ('+d.vs[H.it.v|0][0]+' · '+cm+')'; ui.hint.textContent=H.why?('⚠️ '+H.why):'✅ 여기에 놓을 수 있어요 — 화면을 끌어서 옮기세요'; ui.hint.style.background=H.why?'rgba(190,40,40,.8)':'rgba(30,110,60,.8)';
    ui.bRot.style.display=d.mount==='floor'?'':'none'; ui.bCol.style.display=d.vs.length>1?'':'none'; ui.bDel.style.display=H.isNew?'none':''; ui.bNo.style.display=''; ui.bOk.style.opacity=H.why?.55:1; } }

/* ───────── 카탈로그 ───────── */
var curTab='sleep';
function renderCat(){ if(!ui||!HUI.cur) return; var r=HUI.cur; ui.tabs.innerHTML=''; ui.cards.innerHTML='';
  HF.CATS.forEach(function(c){ var list=HF.catDefs(c[0],r.key); if(!list.length) return; var on=c[0]===curTab; ui.tabs.appendChild(h('button',BTN+'flex:0 0 auto;min-height:44px;font-size:13px;padding:0 12px;'+(on?'background:#ffd27a':'background:#ffffffd0'),c[1]+' '+c[2],function(){ curTab=c[0]; renderCat(); })); });
  if(!HF.catDefs(curTab,r.key).length) curTab='sleep';
  HF.catDefs(curTab,r.key).forEach(function(d){ var n=r.items.filter(function(i){ return i.t===d.id; }).length; var card=h('button','flex:0 0 auto;width:92px;min-height:88px;border:2px solid transparent;border-radius:12px;background:#fffffff0;padding:4px 3px;font:700 11px/1.25 '+FONT+';color:#3a2a20;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:1px;touch-action:manipulation',null,function(){ startHold(null,d); });
    var sw=d.vs[0][1]; card.appendChild(h('div','font-size:26px;line-height:30px',d.e)); card.appendChild(h('div','max-width:86px;max-height:28px;overflow:hidden;text-align:center',d.ko)); card.appendChild(h('div','font:600 10px '+FONT+';color:#7a6a58',Math.round(d.w*100)+'×'+Math.round(d.d*100)+'×'+Math.round(d.h*100)));
    var dot=h('div','width:34px;height:6px;border-radius:3px;background:#'+('000000'+sw.toString(16)).slice(-6)); card.appendChild(dot); if(n){ var bd=h('div','position:absolute;margin:-2px 0 0 62px;background:#ff8a4c;color:#fff;border-radius:9px;min-width:18px;height:18px;font:800 11px/18px '+FONT+';text-align:center',n+''); card.appendChild(bd); } ui.cards.appendChild(card); }); }

/* ───────── 점수 ───────── */
function scoreText(s){ return '🏅 인테리어 '+s.total+'점 · '+s.rank; }
function updateChip(){ if(!ui||!HUI.cur) return; var s=HUI.cur.score(); var t=scoreText(s); ui.chip.textContent=t; ui.chip2.textContent=t; ui.cnt.textContent='가구 '+HUI.cur.items.length+'/'+HF.MAXITEMS; }
function openScore(){ var r=HUI.cur; if(!r||!window.T2||!T2.modal||T2.anyModal()) return; var s=r.score();
  T2.modal('🏅 '+r.name+' 인테리어 점수',function(b){ var rows=[['종류 다양성 (40)',s.div+'점','분류 '+s.cats+'/9종 · 가구 종류 '+s.types+'/24종'],['색 조화 (35)',s.col+'점','색 계열 '+(s.hueClusters||0)+'가지'+(s.hueClusters===0?' (무채색 위주)':'')],['빈 공간 (25)',s.space+'점','바닥 점유율 '+Math.round(s.ratio*100)+'% (적정 18~40%)']];
    var tb=document.createElement('div'); tb.style.cssText='font:700 14px '+FONT+';color:#3a2a20;line-height:1.5'; var big=document.createElement('div'); big.style.cssText='font:900 34px '+FONT+';text-align:center;color:#d9602a'; big.textContent=s.total+'점 · '+s.rank; tb.appendChild(big);
    rows.forEach(function(x){ var d=document.createElement('div'); d.style.cssText='display:flex;justify-content:space-between;gap:8px;border-top:1px solid #f0e2c8;padding:7px 0'; d.innerHTML='<span><b>'+x[0]+'</b><br><small style="color:#7a6a58">'+x[2]+'</small></span><b style="color:#d9602a">'+x[1]+'</b>'; tb.appendChild(d); });
    var tip=document.createElement('div'); tip.style.cssText='margin-top:6px;font:600 12px '+FONT+';color:#7a6a58'; tip.textContent=s.cats<9?'💡 침대·수납·책상·거실·가전·조명·러그·소품·반려견 9가지 분류를 모두 채워 보세요.':s.col<28?'💡 색 계열을 2가지 이내로 맞추면 점수가 올라가요.':s.space<25?'💡 바닥의 18~40%만 가구로 채우면 가장 좋아요.':'💡 훌륭해요! 가구 종류를 24가지까지 늘려 보세요.'; tb.appendChild(tip); b.appendChild(tb); }); }
function askReset(){ var r=HUI.cur; if(!r||T2.anyModal()) return; T2.modal('기본 배치로 되돌릴까요?',function(b){ var p=document.createElement('div'); p.style.cssText='font:700 14px '+FONT+';color:#3a2a20;padding:6px 0 12px'; p.textContent=r.name+'의 가구가 모두 처음 배치로 돌아가요.'; b.appendChild(p); var row=document.createElement('div'); row.style.cssText='display:flex;gap:8px;justify-content:flex-end'; var api=null; var no=T2.btn('취소','',function(){ b.parentNode.parentNode.querySelector('.t2x').click(); }); var yes=T2.btn('되돌리기','',function(){ if(HUI.hold) holdCancel(); r.reset(); renderCat(); b.parentNode.parentNode.querySelector('.t2x').click(); }); [no,yes].forEach(function(x){ x.style.minHeight='46px'; x.style.minWidth='90px'; row.appendChild(x); }); b.appendChild(row); }); }

/* ───────── 꾸미기 모드 열기/닫기 ───────── */
function hideChars(on){ var C=G3.chars; if(!C) return; ['P','M3','D3'].forEach(function(k){ var c=C[k]; if(!c||!c.group) return; if(on){ HUI['_v'+k]=c.group.visible; c.group.visible=false; } else if(HUI['_v'+k]!==undefined){ c.group.visible=HUI['_v'+k]; HUI['_v'+k]=undefined; } }); }
function openEdit(){ var r=HUI.cur; if(!r||HUI.editing||(window.T2&&T2.anyModal&&T2.anyModal())) return; ensureUI(); HUI.editing=true; document.body.classList.add('hedit'); hideChars(true); try{ if(window.joy){ joy.active=false; joy.dx=joy.dy=0; } }catch(e){} ui.root.style.display='block'; ui.edit.style.display='none'; ui.act.style.display='none'; ui.chip.style.display='none'; renderCat(); refreshHold(); updateChip(); }
function closeEdit(){ if(!HUI.editing) return; document.body.classList.remove('hedit'); if(HUI.hold) holdCancel(); HUI.editing=false; hideChars(false); if(ui) ui.root.style.display='none'; poll(); }
HUI.openEdit=openEdit; HUI.closeEdit=closeEdit;

/* ───────── 상호작용 버튼·HUD 갱신 ───────── */
var actKey='';
function updateAct(){ if(!ui) return; var r=HUI.cur, list=[]; HUI.nearObj=null; HUI.nearList=[]; if(r&&!HUI.editing&&!(window.T2&&T2.anyModal&&T2.anyModal())){ var P=G3.state().P; list=r.reach(P.px,P.pz); }
  HUI.nearList=list; HUI.nearObj=list[0]||null; var key=list.map(function(o){ return o.uid+':'+(o.it.on?1:0); }).join(',');
  if(key!==actKey){ actKey=key; ui.act.innerHTML=''; list.forEach(function(o){ var a=HF.acts[o.def.act]; var bt=h('button',BTN+'min-height:48px;font-size:14px;background:#fff;border:2px solid #ffb84a;max-width:86vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap',(o.it.on?a.off:a.on)+' · '+o.def.ko,function(){ var rr=HUI.cur; if(rr) rr.toggle(o); }); ui.act.appendChild(bt); }); }
  ui.act.style.display=list.length?'flex':'none'; }
function poll(){ var inf=null; try{ inf=window.engine3d&&engine3d._info(); }catch(e){} var rid=inf&&inf.mode==='room'?inf.room:null; var r=null; for(var k in HUI.rooms) if(HUI.rooms[k].roomId===rid) r=HUI.rooms[k]; if(!r&&!ui) return; ensureUI();
  if(r!==HUI.cur){ if(HUI.editing) closeEdit(); HUI.cur=r; }
  var modal=window.T2&&T2.anyModal&&T2.anyModal(); ui.edit.style.display=(r&&!HUI.editing&&!modal)?'block':'none'; ui.chip.style.display=(r&&!HUI.editing&&!modal)?'block':'none'; if(r) updateChip(); updateAct(); }
setInterval(poll,200);
HUI.poll=poll;
})();
