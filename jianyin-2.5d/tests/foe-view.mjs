// 同一页依次加载基线和本次成品，只取指定画格。主角留在原位做追击和出招目标。
import fs from 'node:fs';
import path from 'node:path';
import { withBrowser } from './browser.mjs';
import { rng } from '../src/engine/common.js';
import { NEW } from '../src/game/game.js';
import { prepareGear } from '../src/game/gear.js';
import { runLogic } from './node-game.mjs';
import { combatTrace } from './systems.js';

const root = process.argv[2], dir = 'dist/output/playwright/foe';
const names = [
  ['thug','run',[7,10,13,16,19,22,25,28,31,34]],
  ['ghost','front',[6,9,12,15,18,21,24,27,30,33]],
  ['xie','run',[7,10,13,16,19,22,25,28,31,34]],
  ['disciple','back',[7,10,13,16,19,22,25,28,31,34]],
  ['thug','slash',[1,8,16,24,32,36,39,42,48,58]],
  ['archer','shoot',[1,10,20,29,37,44,48,49,54,65]],
  ['brute','slam',[1,13,24,35,42,50,54,55,63,82]],
  ['ghost','combo',[3,18,28,33,37,46,56,58,62,72,82,83,88,102]],
  ['chief','combo',[3,18,28,33,37,46,56,58,62,72,82,83,88,102]],
  ['xie','combo',[3,18,28,33,37,46,56,58,62,72,82,83,88,102,106,109,115,126]],
  ['chief','slam',[1,13,24,35,42,50,54,55,63,82]],
  ['luohan','palm',[2,10,19,26,35,43,45,46,51,65]],
  ['duniang','fan',[2,9,15,23,31,38,39,40,45,60]],
  ['master','spin',[3,21,28,30,34,41,42,48,54,60]],
  ['disciple','charge',[2,10,22,35,41,43,46,53,61,80]],
  ['master','rain',[1,9,17,24,27,50,74,81,143,184]],
  ['assassin','blink',[1,9,25,26,33,48,50,51,56,72]],
];
fs.mkdirSync(dir, {recursive:true});
process.env.JY_GPU ??= 'native';

function prepare(save) {
  const {game:g,view:v,ui,A,makeFoe} = window.__jy;
  const gl = v.r.getContext(), debug = gl.getExtension('WEBGL_debug_renderer_info');
  ui.close();
  ui.tEl?.remove();
  ui.tEl = null;
  ui.title = ui.busy = false;
  v.setQuality(2,{...ui.set,scenery:true,dof:true,bloom:true,atmosphere:true});
  v.auto = 1;
  v.resize();
  const source = v.r.domElement;
  g.start({...structuredClone(save),map:'grove',main:3,armed:true,guide:null},3);
  g.controls.reset();
  g.scenes.off = true;
  g.cine = g.paused = false;
  g.sites = [];
  window.burst = ([kind,type,times]) => {
    const random = Math.random;
    let seed = 477;
    Math.random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    try {
      g.foes = []; g.zones = []; g.queue = []; g.shots = []; g.fx.list = [];
      g.time = g.freeze = g.slow = v.kx = v.kz = v.shake = g.ldx = g.ldz = 0;
      const p = g.player;
      p.inv = 8;
      p.hp = g.stats.maxHp;
      p.aim = 0;
      const f = makeFoe(kind,-12,4,6,{aggro:true,seen:99,leashless:true,rest:0});
      const move = [...f.moves,...(f.rage || [])].find(m => m.t===type);
      f.phase = +(!!f.rage?.includes(move));
      if (move) f.moves = [move];
      else f.rest = 8;
      const d = !move ? 10 : move.min ? move.min+.5 : 1.55;
      const dz = type==='front' ? 1 : type==='back' ? -1 : 0;
      g.place(p,-12+(dz ? 0 : d),dz<0 ? -6 : dz>0 ? 12 : 4);
      g.foes = [f];
      g.place(f,-12,p.z-dz*d);
      const high = type==='slam', run = !move;
      const w = run ? 240 : 332, h = high ? 340 : 264;
      const cols = 5, film = document.createElement('canvas');
      film.width = w*cols;
      film.height = h*Math.ceil(times.length/cols);
      const ctx = film.getContext('2d'), list = [];
      for (let i=0;i<=times.at(-1);i++) {
        g.update(1/60);
        const j = list.length;
        if (times[j]!==i) continue;
        v.zoom = high ? .78 : .69;
        v.shake = v.kx = v.kz = 0;
        v.look(f.x,f.gy,f.z-1.6,0,true);
        v.render();
        const pos = v.projectActor({...f,air:0},0);
        const x = Math.round(pos.x*source.width/v.w-w/2+(run ? 0 : 39));
        const y = Math.round(pos.y*source.height/v.h-h+39);
        ctx.drawImage(source,x,y,w,h,j%cols*w,Math.floor(j/cols)*h,w,h);
        const m = A.meta.char[f.sheet], batch = v.dyn[f.sheet], idx = batch.n-1;
        const uv = batch.a.aUv;
        const frame = idx<0 ? null :
          Math.round((1-uv.getY(idx))*m.rows-1)*m.cols+Math.round(uv.getX(idx)*m.cols);
        list.push({i,frame,x:f.x,z:f.z,pose:f.pose,t:f.act?.t,hp:p.hp,focus:[v.focus.x,v.focus.z],clip:f.motion?.clip});
      }
      if (move && !list.some(row=>row.t>0)) throw Error(kind+' '+type+' 未起手');
      if (run && !list.some(row=>row.pose==='run')) throw Error(kind+' 没有追击');
      return {png:film.toDataURL(),list,cols,w,h};
    } finally {
      Math.random = random;
    }
  };
  return { gpu:gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
    size:[source.width,source.height],frames:A.meta.char.xie.n };
}

const smoke = ['人物融入','人物规范','动作流畅','纵向跑姿','上下走步态','走路平稳','转身不变薄',
  '战斗对照','战斗特效','战斗收势','键位','人物与版本'];
const expected = await runLogic('战斗对照',combatTrace);
await withBrowser(async (browser,url)=>{
  const page = await browser.newPage({viewport:{width:1280,height:720}});
  const errors = [];
  // 三级开局会随机生成护具词条。两次开局使用同一份测试装备，避免初始气血不同。
  const save = {...NEW(),lv:3,weapon:'iron',weapons:{fist:0,iron:0}};
  const random = Math.random;
  try { Math.random = rng(172); prepareGear(save); } finally { Math.random = random; }
  page.on('pageerror',e=>errors.push(e.stack||e.message));
  page.on('console',m=>{ if (m.type()==='error') errors.push(m.text()); });
  const check = () => { if (errors.length) throw Error(errors.join('\n')); };
  try {
    await page.addInitScript(value=>{window.__buildVersion=value;}, JSON.parse(fs.readFileSync('package.json')).version);
    await page.exposeFunction('__setViewport',(width,height)=>page.setViewportSize({width,height}));
    for (const old of root ? [true,false] : [false]) {
      const prefix = old ? 'old-' : 'new-';
      if (old) {
        const files = ['game.js','meta.json',...Object.keys(JSON.parse(fs.readFileSync('assets/meta.json')).char)
          .filter(id=>fs.existsSync(root+'/char/'+id+'.webp')).map(id=>'char/'+id+'.webp')];
        for (const file of files)
          await page.route('**/'+(file==='game.js' ? '' : 'assets/')+file,
            route=>route.fulfill({path:path.resolve(root,file)}));
      } else await page.unrouteAll();
      await page.goto(url.replace('#','?take='+prefix+'#'),{timeout:90000});
      await page.waitForFunction(()=>window.__jy,null,{timeout:120000});
      check();
      const info = await page.evaluate(prepare,save);
      console.log(prefix,info);
      if ((info.frames===36)!==old) throw Error('载入了错误的动作图集');
      for (const spec of names) {
        const name = spec[0]+'-'+spec[1];
        const {png,...data} = await page.evaluate(args=>window.burst(args),spec);
        check();
        const file = dir+'/'+prefix+name;
        fs.writeFileSync(file+'.png',Buffer.from(png.split(',')[1],'base64'));
        fs.writeFileSync(file+'.json',JSON.stringify(data));
        if (!old && root) {
          const before = JSON.parse(fs.readFileSync(dir+'/old-'+name+'.json'));
          for (const [i,r] of data.list.entries()) {
            const ref = before.list[i];
            if (['i','x','z','pose','t','hp'].some(k=>ref[k]!==r[k]) || ref.focus.some((v,k)=>Math.abs(v-r.focus[k])>.001))
              throw Error(name+' 新旧时间或坐标不一致 '+JSON.stringify([ref,r]));
          }
        }
        console.log(prefix+name,data.list.length,new Set(data.list.map(r=>r.frame)).size);
      }
    }
    // 连拍用近景和精致档。按正式检查的默认镜头重新载入同一页，避免把取景设置带入采色。
    await page.setViewportSize({width:640,height:360});
    await page.goto(url,{timeout:90000});
    await page.waitForFunction(()=>window.__jy,null,{timeout:120000});
    for (const name of smoke) {
      const issues = await page.evaluate(async ([n,expected])=>
        (await import('/systems.js')).tests[n](n==='战斗对照' ? expected : null),[name,expected]);
      console.log(name,issues.length ? issues : '通过');
      errors.push(...issues);
    }
    check();
  } finally {
    await page.close();
  }
});
