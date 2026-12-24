/* corehouse.js — 🏠 시작 광장의 작은 집(크리스마스·사진관·집·편지집·안내소·박물관·카페·작은 집·캠핑)
 *  방 입구가 외곽으로 옮겨지면서 광장에는 문 없는 집만, 외곽에는 집 없는 문만 남아 있었다.
 *  ① 외곽의 입구 자리에 같은 모양의 집을 세우고 ② 광장의 집에도 문과 벽 충돌을 되살린다. window.COREHOUSE: {far,near}
 */
(function(){
'use strict';
var T=window.THREE; if(!T||!window.G3||!window.COL) return; var st=window.COREHOUSE={far:0,near:0,log:[]}, wait=0, done=false;
function list(){ var S=G3.state(), o=[], hut=0, c=0; (S.BUILDINGS||[]).forEach(function(b){ o.push([b.id,b.px,b.pz]); }); (S.DECOR||[]).forEach(function(d){ var id={services:'info',museum:'museum',cafe:'corecafe',tent:'camp'}[d.style]; if(d.style==='tent'&&c++) id=null; if(d.style==='house') id='hut'+(++hut); if(id) o.push([id,d.px,d.pz]); }); return o; }
function run(){ var root=G3.scene.getObjectByName('buildings'); if(!root) return; var reg={}, box=new T.Box3(), gh=window.GH_NOLIFT||window.GH; (window.BLD_REG||[]).forEach(function(b){ reg[b.id]=b; });
  list().forEach(function(q){ var id=q[0], x=q[1], z=q[2], b=reg[id]; if(!b||!b.door||Math.hypot(b.x-x,b.z-z)<4) return; var src=null; root.children.forEach(function(c){ if(!src&&c.children.length>4&&Math.hypot(c.position.x-x,c.position.z-z)<.12) src=c; }); if(!src){ st.log.push('원본 없음 '+id); return; }
    /* ① 외곽: 문이 있는 쪽(원본은 -z)을 바라보게 */
    var g=src.clone(true), ry=Math.atan2(-(b.door.x-b.x),-(b.door.z-b.z)); ry=Math.round(ry/(Math.PI/2))*Math.PI/2; g.name='corehouse'; g.position.set(b.x,gh(b.x,b.z)+src.position.y-gh(x,z),b.z); g.rotation.y=src.rotation.y+ry; g.traverse(function(o){ o.layers.enable(0); }); root.add(g); st.far++;
    /* ② 광장: 문과 벽. 길을 새로 막지 않게 원래 크기 그대로 */
    if(COL.doors().some(function(d){ return Math.hypot(d.x-x,d.z-z)<1.6; })) return; var hw=Math.min(b.hw,b.hd), hd=hw; if(id==='museum'){ hw=.82; hd=.5; } var dz=z-hd-.55; COL.box(x,z,hw-.02,hd-.02); COL.door({id:id,room:id,x:x,z:dz,r:.5}); st.near++; }); }
G3.register('corehouse',{build:function(){},update:function(){ if(done||!(window.ROADSMOOTH&&ROADSMOOTH.done)||++wait<4) return; done=true; try{ run(); }catch(e){ console.warn('[corehouse]',e); } }});
})();
