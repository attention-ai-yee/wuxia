import * as THREE from 'three';
import { WEST } from '../src/data/market.js';
import { MAP_IDS, makeMap } from '../src/data/maps.js';
import { TOWN_STALLS } from '../src/data/town.js';
import { readSettings } from '../src/data/controls.js';
import { FOCUS } from '../src/data/graphics.js';
import { buildSet } from '../src/engine/district.js';
import { clockLimit, lensDistance } from '../src/engine/optics.js';

// 不创建渲染器。既要能在真实透视射线上碰到屋面，也要能在棚下从东西两边走通。
export function market({ J, begin, full, steps }) {
  const bad = [];
  const { A, game:g, view:v } = J();
  begin(full({ map: 'town', main: 3 }));
  const p = g.player, props = g.map.props.filter(o => o.site === 'west');
  if (props.length !== 8 || MAP_IDS.some(k=>k!=='town' && makeMap(k).props.some(o=>o.site==='west')))
    bad.push('西市外的布景被替换，或西市样板缺少物件');
  const tea = props.find(o => o.k==='teastall');
  const other = g.map.props.filter(o=>o.k==='teastall' && o!==tea);
  if (!tea || other.length!==1 || other[0].site!=='northTea' || other[0].relief)
    return bad.concat('茶摊位置不符');
  const expected = TOWN_STALLS.find(o=>o.id==='tea');
  const solid = g.cols.find(c=>c.x===tea.x && c.z===tea.z);
  if (!solid || Math.abs(solid.hw-2.14043764)>.0001 || solid.z0!==-3.7 || solid.z1!==-2.5)
    bad.push('茶摊碰撞已变');
  const old = JSON.stringify(g.cols);
  const { geometry, textures, lamps, bounds } = buildSet(WEST, props, A.meta.world);
  const { position, uv, aPaint } = geometry.attributes;
  const count = position.count;
  if (Object.values(geometry.attributes).some(a => a.count!==count || !a.array.every(Number.isFinite)) ||
      !geometry.index.array.every(i=>i<count)) bad.push('网格有错位或无效顶点');
  if (!uv.array.every(x=>x>=0 && x<=1) || textures.length>12 ||
      !aPaint.array.every((x,i)=>i%3 || textures[x])) bad.push('贴图或材质编号越界');
  if (geometry.index.count/3>30000 || count>65535) bad.push('一段西市超过三万面或需要大索引');
  if (lamps.length!==3 || lamps.some(l=>l.r<=0 || l.y<1.4)) bad.push('檐下灯光位置有误');
  const box = bounds[props.indexOf(tea)];
  if (box.max.z< -1.8 || box.min.z> -3.6 || box.max.y<3) bad.push('茶摊缺少探出的棚沿或后排');
  const model = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side:THREE.DoubleSide }));
  const cast = (x,y,z,dx,dy,dz) => new THREE.Raycaster(
    new THREE.Vector3(x,y,z), new THREE.Vector3(dx,dy,dz)
  ).intersectObject(model,false).map(hit=>hit.point);
  const roof = cast(tea.x,5,-2.01,0,-1,0);
  if (!roof.some(q=>q.y>2.45) || roof.some(q=>q.y>.035 && q.y<2.25)) bad.push('檐下有物件穿过人物通道');
  const row = cast(tea.x-.29,.52,0,0,0,-1);
  if (![[-2.57,-2.5],[-3,-2.75],[-3.7,-3.45]].every(([l,r])=>row.some(q=>q.z>=l && q.z<=r)))
    bad.push('长凳、柜面和后架未在不同深度');
  for (const sign of [-1,1]) {
    const post = cast(tea.x+sign*1.99,1.32,0,0,0,-1);
    if (!post.some(q=>q.z>=-2.72 && q.z<=-2.51)) bad.push('檐柱偏离碰撞');
  }
  geometry.dispose();
  model.material.dispose();
  if (JSON.stringify(g.cols)!==old) bad.push('布景生成改动了碰撞');

  const route = [[-35.72,-1.6],[-33.42,-1.6],[-33.42,-2.01],[-29.44,-2.01],[-29.44,-1.6],
    [-22.72,-1.6],[-22.72,-4.53],[-35.72,-4.53],[-35.72,-1.6]];
  const travel = points => {
    for (const [x,z] of points) {
      const dx=x-p.x, dz=z-p.z;
      const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.06));
      for(let i=1;i<=n;i++){
        g.move(p,dx/n,dz/n);
        if(Math.hypot(p.x-(x-dx*(1-i/n)),p.z-(z-dz*(1-i/n)))>.01 || Math.abs(v.ground(p.x,p.z))>.01)
          return bad.push('沿街绕行受阻 '+x+'，'+z);
      }
    }
  };
  g.place(p,...route[0]);
  travel(route.slice(1));
  travel(route.toReversed().slice(1));
  g.place(p, expected.x, expected.z);
  steps(2);
  if(g.near?.o?.id!=='tea') bad.push('茶摊原落点不能喝茶');
  g.move(p,0,-2);
  if (Math.abs(p.z+2.1)>.01) bad.push('从前方能穿过柜台');
  v.watch=[p];
  for(const air of [0,.7,1.48]) {
    p.air=air;
    v.look(p.x+3, .22, p.z-1.6, 0, true);
    const pt = new THREE.Vector3(p.x,p.gy+air+FOCUS.center,p.z).applyMatrix4(v.cam.matrixWorldInverse);
    if(Math.abs(lensDistance(v)+pt.z)>.001) bad.push('跳起或横移时焦点不在主角身上');
  }
  const pref = readSettings('{"q":1,"music":25}');
  if(pref.q!==1 || pref.music!==25 || !pref.scenery || !pref.dof || !pref.bloom)
    bad.push('旧设置未补上画面选项');
  for (const hz of [40,60,90,120,144,165]) {
    const due = clockLimit();
    // 前一秒认屏幕，之后每次间隔都要一样长，帧率不低于 60 或屏幕本身的刷新率
    const at = [];
    for (let i=0;i<hz*4;i++) if (due(i*1000/hz,60) && i>=hz) at.push(i);
    const gaps = new Set(at.slice(1).map((v,i)=>v-at[i]));
    if(gaps.size!==1 || at.length/3<Math.min(60,hz)-1 || at.length/3>100 || !due(9000,0) || !due(9001,0)) bad.push(hz+' 赫兹限帧错误');
  }
  return bad;
}
