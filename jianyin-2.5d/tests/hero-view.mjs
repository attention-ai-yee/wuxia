// 仅供动作改动收口连拍。基线与新成品按顺序占用同一页，截图只截 WebGL 画面。
import fs from 'node:fs';
import path from 'node:path';
import { withBrowser } from './browser.mjs';
import { EXCHANGE } from '../src/data/exchange.js';
import { NEW } from '../src/game/game.js';
import { runLogic } from './node-game.mjs';
import { combatTrace } from './systems.js';

const root = process.argv[2], dir = 'dist/output/playwright/hero';
const version = JSON.parse(fs.readFileSync('package.json')).version;
fs.mkdirSync(dir,{recursive:true});
process.env.JY_GPU ??= 'native';

function prepare(save) {
  const {game:g,view:v,ui,A,T} = window.__jy;
  const gl = v.r.getContext(), debug = gl.getExtension('WEBGL_debug_renderer_info');
  ui.close();
  ui.tEl?.remove();
  ui.tEl = null;
  ui.title = ui.busy = false;
  v.setQuality(2,{...ui.set,scenery:true,dof:true,bloom:true,atmosphere:true});
  v.auto = 1;
  v.resize();
  const source = v.r.domElement;
  window.burst = async name => {
    let seed = 4963;
    const random = Math.random;
    Math.random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const combo = name === 'combo', turn = name === 'turn', join = name === 'join';
    const walk = name.startsWith('walk'), rest = name.startsWith('rest');
    const weapon = name.endsWith('Bow') ? 'hunt' : name.endsWith('Saber') ? 'wild' : 'iron';
    const fight = combo || join || turn;
    const shift = name === 'equip';
    g.start({...structuredClone(save),map:'grove',lv:3,main:3,weapon,armed:true,guide:null,
      weapons:{fist:0,iron:0,wild:0,hunt:0}},3);
    g.foes = [];
    g.controls.reset();
    g.controls.set.hold = true;
    g.cine = g.paused = false;
    g.scenes.off = true;
    g.time = v.kx = v.kz = v.shake = g.ldx = g.ldz = 0;
    const p = g.player;
    g.place(p,-12,4);
    p.combatT = fight ? 4 : 0;
    p.face = 1;
    if (walk) p.chill = 5;
    const look = () => {
      v.zoom = .69;
      v.look(p.x,p.gy,p.z-1.6,0,true);
    };
    look();
    const aim = v.project(p.x+5,p.gy,p.z);
    g.mouse.x = aim.x;
    g.mouse.y = aim.y;
    g.update(1/60);
    const attack = combo || join || rest;
    const w = attack ? 376 : 320, h = attack ? 308 : 228;
    const every = walk ? 3 : fight ? 1 : 2;
    const stills = rest ? [0,2,3,4,5,6,7,8,9,10,11,12,13,14,16,19,22,25,28,32,36,42,48,60,120,240,300,480] : null;
    const first = fight || shift ? 0 : 7;
    const take = stills?.length ?? (shift ? 5 : combo ? 103 : turn ? 48 : join ? 46 : 16);
    const cols = Math.ceil(Math.sqrt(take));
    const film = document.createElement('canvas');
    film.width = w*cols;
    film.height = h*Math.ceil(take/cols);
    const ctx = film.getContext('2d'), list = [];
    const cone = g.cone;
    let hit;
    g.cone = function(...args) { hit = true; return cone.apply(this,args); };
    try {
      for (let i = 0; list.length < take; i++) {
        hit = false;
        const key = turn ? (i<15 ? 'D' : i<25 ? 'A' : i<34 ? 'W' : '') :
          join ? (i<13 ? 'D' : '') : combo || rest || shift ? '' : name.slice(walk ? 4 : 3);
        g.keys.clear();
        for (const letter of key) g.keys.add('Key'+letter);
        if (i === (join ? 13 : rest ? 3 : 0) && attack) g.controls.perform('attack','KeyK');
        if (i === (join ? 19 : rest ? 5 : 72) && attack) g.controls.release('KeyK');
        if (shift) {
          g.paused = true;
          g.save.armed = i !== 3;
          g.save.weapon = ['iron','wild','hunt','hunt','iron'][i];
          g.calc();
        }
        g.update(1/60);
        if (stills ? i !== stills[list.length] : !shift && (i < first || (i-first)%every)) continue;
        look();
        v.render();
        const pos = v.projectActor(p,0);
        const x = Math.round(pos.x * source.width/v.w - w/2 + (attack ? 44 : 0));
        const y = Math.round(pos.y * source.height/v.h - h + (attack ? 34 : 36));
        const n = list.length;
        ctx.drawImage(source,x,y,w,h,n%cols*w,Math.floor(n/cols)*h,w,h);
        const batch = v.dyn.hero, uv = batch.a.aUv, m = A.meta.char.hero;
        const b = batch.n-1;
        const f = Math.round((1-uv.getY(b))*m.rows-1)*m.cols+Math.round(uv.getX(b)*m.cols);
        const edge = Array.from({length:v.fx.n},(_,j)=>v.fx.at.iSize.getZ(j)).includes(T.EDGE);
        const weapons = Object.entries(v.dyn).filter(([k,b])=>k.startsWith('wpn_') && b.n);
        const held = weapons.find(([k,b])=>k.startsWith('wpn_'+p.wpn) && Math.abs(b.a.aPos.getZ(0)-p.z)<.001);
        const visible = held ? p.wpn : null;
        if (A.meta.char.hero.n > 92 && visible !== (g.save.armed ? g.kind() : null))
          throw Error(name+' 实机持械状态不符 '+i);
        list.push({i, f, x:p.x, z:p.z, hit, edge, key, side:p.face, pose:p.pose, step:p.step,
          visible, depth:held?.[1].a.aSize.getW(0), armed:g.save.armed, warm:p.combatT,
          angle:p.sWa, zoom:v.zoom, focus:v.focus.toArray(), calls:v.r.info.render.calls});
        if (n%6 === 5) await new Promise(r=>requestAnimationFrame(r));
      }
      if (gl.getError()) throw Error('动作绘制出错 '+name);
      if (combo && list.filter(r=>r.hit).map(r=>r.i).join() !== '4,22,41,65') throw Error('连段时刻改变');
      if (!fight && !rest && !shift && list.some(r=>r.pose!==(walk?'walk':'run')))
        throw Error('移速不符合取样条件 '+name);
      if (rest && (p.combatT > 0 || p.act || !g.save.armed || !!list.at(-1).visible !== (A.meta.char.hero.n > 92)))
        throw Error('停攻后兵器表现不符 '+name);
      return { w,h,cols,list,png:film.toDataURL() };
    } finally {
      Math.random = random;
      g.cone = cone;
      g.controls.reset();
      g.paused = false;
    }
  };
  return { gpu:gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
    size:[source.width,source.height],frames:A.meta.char.hero.n };
}

const names = ['combo','runW','runS','runA','runD','turn','join','walkW','walkS','walkA','walkD',
  'walkWA','walkWD','walkSA','walkSD','runWA','runWD','runSA','runSD',
  'restSword','restSaber','restBow','equip'];
const smoke = ['人物规范','动作流畅','纵向跑姿','上下走步态','走路平稳','转身不变薄','战斗对照','键位','人物与版本'];
const expected = await runLogic('战斗对照',combatTrace);
await withBrowser(async(browser,url)=>{
  const page = await browser.newPage({ viewport:{width:1280,height:720} });
  const errors = [];
  page.on('pageerror',e=>errors.push(e.stack||e.message));
  page.on('console',m=>{
    if(m.type()==='error') errors.push(m.text());
    if(m.text().startsWith('侧跑 ')) console.log(m.text());
  });
  const check = () => { if (errors.length) throw Error(errors.join('\n')); };
  try {
    await page.addInitScript(value=>{window.__buildVersion=value;},version);
    await page.exposeFunction('__setViewport',(width,height)=>page.setViewportSize({width,height}));
    for (const old of root && !process.argv.includes('--reuse') ? [true,false] : [false]) {
      const prefix = old ? 'old-' : 'new-';
      if (old) {
        for (const [url, name] of [['game.js','base.js'],['assets/meta.json','meta.json'],['assets/char/hero.webp','hero.webp']])
          await page.route('**/'+url, route=>route.fulfill({path:path.resolve(root,name)}));
      } else await page.unrouteAll();
      // 只改 #manual 不会更换文档，同一页面用不同检索串重载两份成品。
      await page.goto(url.replace('#', '?take='+prefix+'#'),{timeout:90000});
      await page.waitForFunction(()=>window.__jy,null,{timeout:120000});
      check();
      const info = await page.evaluate(prepare,NEW());
      console.log(prefix, info);
      if (info.frames !== (old ? 92 : EXCHANGE.end)) throw Error('载入了错误的动作图集');
      for (const name of names) {
        const {png,...data} = await page.evaluate(key=>window.burst(key),name);
        check();
        const file = dir+'/'+prefix+name;
        fs.writeFileSync(file+'.png',Buffer.from(png.split(',')[1],'base64'));
        fs.writeFileSync(file+'.json',JSON.stringify(data));
        if (!old && root) {
          const before = JSON.parse(fs.readFileSync(dir+'/old-'+name+'.json'));
          for (const [i, row] of data.list.entries()) {
            const ref = before.list[i];
            if (row.hit !== ref.hit || row.x !== ref.x || row.z !== ref.z ||
                ref.focus.some((x,n)=>Math.abs(x-row.focus[n])>.001))
              throw Error(name+' 两次实机帧不一致 '+i);
            if (row.hit && !row.edge && name !== 'restBow') throw Error(name+' 未捕获贴刃抹帧 '+i);
          }
        }
        console.log(prefix+name,data.list.length,new Set(data.list.map(r=>r.f)).size);
      }
    }
    await page.setViewportSize({width:640,height:360});
    for (const name of smoke) {
      const issues = await page.evaluate(async ([n,expected]) =>
        (await import('/systems.js')).tests[n](n === '战斗对照' ? expected : null),[name,expected]);
      console.log(name,issues.length ? issues : '通过');
      errors.push(...issues);
    }
    check();
  } finally {
    await page.close();
  }
});
