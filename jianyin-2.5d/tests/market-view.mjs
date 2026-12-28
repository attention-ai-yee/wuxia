// 只用于交付前检查画面和短途帧率，不参加日常快检。
import { mkdir, writeFile } from 'node:fs/promises';
import { NEW } from '../src/game/game.js';
import { withGame } from './browser.mjs';

const out = 'dist/output/playwright/market';
await mkdir(out, { recursive: true });
process.env.JY_GPU ??= 'native';

await withGame(async (page, check) => {
  const gpu = await page.evaluate(save => {
    const { ui, game:g, view:v, tick } = window.__jy;
    ui.close();
    ui.tEl?.remove();
    ui.tEl = null;
    ui.title = false;
    g.start(save, 3);
    g.cine = g.paused = false;
    g.scenes.off = true;
    g.banner = null;
    tick(1/60);
    const gl = v.r.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    return gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
  }, { ...NEW(), map:'town', main:3, lv:3, time:33, guide:null });
  console.log('显卡', gpu);
  const results = [];
  for (const [key,x,z,side] of [['d',-33.37,-2.01,'front'],['a',-29.39,-4.53,'back']]) {
    await page.evaluate(async ([x,z]) => {
      const { game:g, view:v, tick } = window.__jy;
      const p=g.player;
      g.place(p,x,z);
      p.vel = g.ldx = g.ldz = 0;
      v.look(p.x,p.gy,p.z-1.6,0,true);
      // 同一回调里连交多帧会堵住显卡队列，第一步会把前面几帧的等待也算进去。
      for(let i=0;i<5;i++){
        await new Promise(r=>requestAnimationFrame(r));
        tick(1/60);
      }
    },[x,z]);
    await page.keyboard.down(key);
    let r;
    try {
      r=await page.evaluate(async () => {
        const { game:g, view:v, tick } = window.__jy;
        const gl=v.r.getContext(), timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
        const raf=()=>new Promise(r=>requestAnimationFrame(r));
        const ms=[], queries=[], gpu=[], calls=[], cpu=[];
        const p=g.player, start=[p.x,p.z];
        let t=await raf();
        for(let i=0;i<48;i++){
          const q=timer && gl.createQuery();
          if(q) gl.beginQuery(timer.TIME_ELAPSED_EXT,q);
          const begin=performance.now();
          tick(1/60);
          cpu.push(performance.now()-begin);
          if(q){
            gl.endQuery(timer.TIME_ELAPSED_EXT);
            queries.push(q);
          }
          calls.push(v.r.info.render.calls);
          const next=await raf();
          ms.push(next-t);
          t=next;
        }
        const valid=timer && !gl.getParameter(timer.GPU_DISJOINT_EXT);
        for(const q of queries){
          if(valid && gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))
            gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);
          gl.deleteQuery(q);
        }
        return { start, end:[p.x,p.z], ms, gpu, cpu, calls, error:gl.getError(), ...v.r.info.memory };
      });
    } finally {
      await page.keyboard.up(key);
    }
    check();
    if(r.error || (r.end[0]-x)*(key==='d'?1:-1)<2) throw Error('移动或绘制中断');
    const pct=(values,p)=>values.length?+values.toSorted((a,b)=>a-b)[Math.ceil(p*values.length)-1].toFixed(2):null;
    const fps=1000*r.ms.length/r.ms.reduce((sum,x)=>sum+x,0);
    const stats={ fps:+fps.toFixed(2), p95:pct(r.ms,.95), worst:pct(r.ms,1), cpuMs:pct(r.cpu,.5), gpuMs:pct(r.gpu,.5),
      draws:[Math.min(...r.calls),Math.max(...r.calls)], geometries:r.geometries, textures:r.textures };
    console.log(key==='d'?'前檐下':'摊后',JSON.stringify(stats), r.start, r.end);
    results.push({side,stats,...r});
    await page.screenshot({path:out+'/play-'+side+'.jpg', quality:94, type:'jpeg'});
  }
  await writeFile(out+'/move.json',JSON.stringify({gpu,results},null,2));
}, {viewport:{width:1920,height:1080}});
