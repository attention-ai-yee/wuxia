import { cast, travel, herbs } from './set-probes.mjs';
import { wudang, snow } from './peak-sets.mjs';
import { fort, temple } from './court-sets.mjs';
import * as THREE from 'three';
import { G } from '../src/engine/common.js';
import { attachSets, detachSets, updateSets } from '../src/engine/district.js';
import { SITES, SET_BUDGET } from '../src/data/districts.js';
import { MAP_IDS } from '../src/data/maps.js';

const counts = { town:31, grove:14, valley:20, fort:11, temple:15, wudang:12, snow:18 };

// 省去显卡和贴图，只提供读图时 SpriteBatch 里被接管的两项属性。
function collect(v) {
  return v.map.props.filter(p=>p.site).map(p=>{
    const b = { a:{ aFx:new THREE.BufferAttribute(new Float32Array(4),4) },
      veiled:new THREE.BufferAttribute(new Float32Array(1),1) };
    return { p, o:{ b,i:0,y:(p.y ?? v.ground(p.x,p.z))-.06 } };
  });
}

function checkMesh(s, bad) {
  const geo=s.main.geometry, { position, uv, aPaint }=geo.attributes;
  const count=position.count, [x0,z0,x1,z1]=s.def.bounds;
  const keys=Object.keys(s.main.material.uniforms).filter(n=>n.startsWith('paint'));
  if (count>65535 || geo.index.count>90000 || keys.length>12 || !count ||
      !geo.index.array.every(i=>i<count) || Object.values(geo.attributes).some(a=>
        a.count!==count || !a.array.every(Number.isFinite))) bad.push(s.key+' 几何或面数越界');
  if (!uv.array.every(x=>x>=0 && x<=1) || !aPaint.array.every((x,i)=>i%3 || keys[x]))
    bad.push(s.key+' 原画取样越界');
  if (s.box.min.x<x0 || s.box.min.z<z0 || s.box.max.x>x1 || s.box.max.z>z1)
    bad.push(s.key+' 视野范围漏掉构件');
  if ([s.shadow,s.veil,s.depth,s.mirror].some(m=>m && m.geometry!==geo)) bad.push(s.key+' 没有复用顶点');
  for (const [i,{p,o}] of s.rows.entries()) {
    const { min,max }=s.bounds[i];
    if (p.x<min.x || p.x>max.x || max.y<=o.y+.12 || min.y>o.y+.14)
      bad.push(s.key+' '+p.k+' 偏离落点');
  }
}

function town(g,v,sets,bad) {
  for (const x of [14,-31]) travel(g,v,bad,[[x,7],[x,20.2]],.033);
  for (const x of [-17,2,21]) travel(g,v,bad,[[x,-2.5],[x,-6.45]],.05);
  travel(g,v,bad,[[-24,-8.33],[-10,-8.33]]);
  travel(g,v,bad,[[-2.7,-44],[2.7,-44]]);
  travel(g,v,bad,[[21,-38.2],[35,-38.2]]);
  for (const [key,x,post] of [['stoneBridge',14,11.6],['woodBridge',-31,-32.8]]) {
    const s=sets[key];
    if (!s.mirror || Math.abs(s.imageBox.min.y-(2*g.map.water.y-s.box.max.y-.08))>.001 ||
        cast(s.main,x,6,9).length || !cast(s.main,x-3,6,9).some(p=>p.y>.73 && p.y<.75) ||
        !cast(s.main,post,6,9).some(p=>p.y>.93))
      bad.push(key+' 桥口、栏杆或水面倒影错位');
  }
  const porch=cast(sets.inn.main,-17,14,-8.5);
  if (!porch.length || porch.some(q=>q.y<3.5) ||
      !cast(sets.inn.main,-17+1.542,2.5,-7.7,0,0,-1).some(q=>q.z>-9.6))
    bad.push('门廊没有净空或柱子离开台基');
  if (!cast(sets.northHall.main,0,10,-45.135).some(q=>q.y>6.4)) bad.push('北市亭顶离位');
  // 在真实茶棚网格上找中线，用每段弧长和贴图进深比检查拉伸。
  const {position:a,uv}=sets.west.main.geometry.attributes;
  const line=[];
  for (let i=0;i<a.count;i++) {
    if (Math.abs(a.getX(i)+31.4)<.001 && a.getY(i)>2.95 && a.getZ(i)>-3.37 &&
        a.getZ(i)<-1.5 && uv.getY(i)>.61 && Math.abs(uv.getX(i)-.5)<.18) line.push(i);
  }
  const first=line.find(i=>i+12*31<a.count && Math.abs(a.getZ(i+12*31)-a.getZ(i)-1.79)<.002);
  if (first==null) bad.push('找不到棚布中线');
  else {
    const rates=[];
    for (let i=first;i<first+12*31;i+=31) {
      const d=Math.hypot(a.getY(i)-a.getY(i+31),a.getZ(i)-a.getZ(i+31));
      rates.push(Math.abs(uv.getY(i)-uv.getY(i+31))/d);
    }
    if (Math.min(...rates)<.14 || Math.max(...rates)>Math.min(...rates)*1.02)
      bad.push('棚布纵向取样不匀');
  }
}

function grove(g,v,sets,bad) {
  travel(g,v,bad,[[-16.6,88.6],[-7.3,88.6]]);
  travel(g,v,bad,[[-15,93],[-9,93]]);
  travel(g,v,bad,[[31.2,82.1],[36.6,82.1]]);
  travel(g,v,bad,[[30,84],[39,84]]);
  travel(g,v,bad,[[-37,62],[-31,62]]);
  travel(g,v,bad,[[23.8,65.8],[31,65.8]]);
  const pavilion=sets.groveLookout.main;
  const y=v.ground(33.5,81.5);
  if (!cast(pavilion,33.5,8,81.58).some(q=>q.y>y+2.6) ||
      cast(pavilion,33.5,8,81.58).some(q=>q.y>y+.2 && q.y<y+2.49))
    bad.push('竹林亭顶或正面开口不符');
  herbs(g,v,bad,[[37.3,91.4]]);
}

function valley(g,v,sets,bad) {
  travel(g,v,bad,[[-42,-13],[-26,-13]]);
  travel(g,v,bad,[[38,37.6],[52,37.6]]);
  travel(g,v,bad,[[-16,36.7],[-10.6,36.7]]);
  travel(g,v,bad,[[57.8,41.6],[65.8,41.6]]);
  travel(g,v,bad,[[53.8,-8.26],[61,-8.26]]);
  travel(g,v,bad,[[78,-6.5],[85,-6.5]]);
  const y=v.ground(-34,-14), rack=cast(sets.herbHall.main,-30.45,7,-14.8);
  if (![.96,1.61].every(h=>rack.some(q=>Math.abs(q.y-y-h)<.128))) bad.push('两层药盘错位');
  if (!cast(sets.herbWell.main,-8.5,9,-9.6).some(q=>q.y>3.4) ||
      !cast(sets.dryingYard.main,46.5,1,37,0,0,-1).some(q=>q.z>35 && q.z<35.5))
    bad.push('井亭或晾架有缺口');
  herbs(g,v,bad,[[54.6,28.6],[60,-8]]);
}

function viewChecks(v,rows,bad) {
  for (const s of v.sections) {
    const {x,z}=s.rows[0]?.p ?? s.box.getCenter(new THREE.Vector3());
    v.look(x,v.ground(x,z),z-1,0,true);
    v.watch=[{x,z,gy:v.ground(x,z)}];
    for (const q of [0,1,2]) {
      v.quality=q;
      updateSets(v,0);
      if (!s.main.visible || !s.shadow.visible || (s.mirror && !s.mirror.visible)) bad.push(s.key+' 近看缺件');
      if (v.sections.filter(k=>k.resident && !k.shadow.visible && !k.main.visible && !k.mirror?.visible).length>1)
        bad.push('视野外缓存无上限');
      const lights=G.uPoints.value.slice(0,G.uPointCount.value);
      const distance=l=>(l.x-x)**2+(l.z-z)**2;
      if (lights.length>q+2 || lights.some((l,i)=>i && distance(l)<distance(lights[i-1]))) bad.push(s.key+' 灯位排序或数量错误');
      if (s.lamps.length && !lights.length) bad.push(s.key+' 灯光丢失');
    }
  }
  for (const on of [false,true]) {
    for (const s of v.sections) s.enable(on);
    updateSets(v,.25);
    for (const {o} of rows) if (o.replaced!==on || o.b.a.aFx.getW(0)!==Number(!on) ||
        o.b.veiled.getX(0)!==Number(on)) bad.push('原画切换错位');
    if (!on && (G.uPointCount.value || v.sections.some(s=>s.resident || s.shadow.visible ||
        s.meshes.some(m=>m.visible)))) bad.push('切回原画后仍有立体布景');
  }
}

export function districts({ J,begin,full }) {
  const bad=[], {game:g,view:v,A}=J();
  Object.assign(v,{sections:[],setCache:new Map(),setFrame:0,watch:[],scene:new THREE.Scene(),
    shadowScene:new THREE.Scene(),rtMain:{height:1080},scenery:true,atmosphere:true});
  A.tex.teaFlag={};
  begin(full({map:'town',main:3}));
  const checks={town,grove,valley,fort,temple,wudang,snow};
  for (const id of MAP_IDS) {
    if (g.map.id!==id) g.enter(id);
    const rows=collect(v);
    if (rows.length!==(counts[id]||0)) bad.push(id+' 接管数量错误 '+rows.length);
    if (!rows.length) continue;
    const before=JSON.stringify([g.cols,g.map.decks,g.map.stairs,g.map.props]);
    G.uWater.value=g.map.water?.y ?? -99;
    G.uShadowDir.value.set(...(g.map.light?.dir || [.95,.5]));
    const random=Math.random;
    let draws=0;
    const probe=()=>{draws++;return random();};
    try {
      Math.random=probe;
      attachSets(v,rows);
      if (draws || Math.random!==probe) bad.push(id+' 建模影响战斗随机数 '+draws);
    } finally { Math.random=random; }
    const sets=Object.fromEntries(v.sections.map(s=>[s.key,s]));
    if (v.setPrograms) for (const s of v.sections) {
      if (![...v.setPrograms].some(m=>m.fragmentShader===s.veil.material.fragmentShader && m.defines?.WINDOW))
        bad.push(s.key+' 首次遮挡需要另编程序');
    }
    for (const [key,def] of Object.entries(SITES)) {
      if (def.map!==id) continue;
      if (!sets[key] || sets[key].rows.length!==(def.places?.length ?? 8)) bad.push(key+' 缺少摆放');
    }
    for (const s of v.sections) {
      if (s.def.map!==id) bad.push('跨图误接管 '+s.key);
      checkMesh(s,bad);
    }
    checks[id](g,v,sets,bad);
    viewChecks(v,rows,bad);
    if (JSON.stringify([g.cols,g.map.decks,g.map.stairs,g.map.props])!==before) bad.push(id+' 布景改动地图');
    let freed=0;
    const live=v.sections.filter(s=>s.resident);
    for (const s of live) s.main.geometry.addEventListener('dispose',()=>freed++);
    v.keep=id==='town';
    detachSets(v);
    if (v.setPrograms.size!==11) bad.push('读图预热材质数量异常');
    if (v.scene.children.length || v.shadowScene.children.length || G.uPointCount.value || freed!==live.length ||
        v.setCache.size>SET_BUDGET.parked || [...v.setCache.values()].some(s=>s.rows || s.resident))
      bad.push(id+' 换图残留');
  }
  delete A.tex.teaFlag;
  return bad;
}
