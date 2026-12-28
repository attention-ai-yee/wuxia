// 交付前手工点名一批。单页面顺序读两个成品，也可以直接和当前成品的原画档对照。
import { mkdirSync, writeFileSync } from 'node:fs';
import { withBrowser } from './browser.mjs';
import { NEW } from '../src/game/game.js';

const cases={
  snow:[
    ['gate','snow',20,5.25,'KeyW'],
    ['step','snow',20,-3.95,'KeyW',1,'cloth'],
    ['bank','snow',29.1,-5.28],
    ['west','snow',15.3,-5.22],
    ['high','snow',18,-12.97,'KeyD',1.4],
    ['lantern','snow',33.9,-12.25,null,1.34],
    ['seat','snow',121,51.4,'KeyS',1,'cloth'],
    ['tower','snow',103,79.7,null,1.16],
  ],
  peaks:[
    ['door','wudang',-27,16.6],
    ['span','wudang',3.72,1,'KeyD'],
    ['south','wudang',22,10.89],
    ['rim','wudang',13.63,6.82,'KeyD'],
    ['steps','wudang',18,-8.81,'KeyW'],
    ['tao','wudang',18,-8,null,1.62],
    ['herb','wudang',20.15,-12.4,null,.75],
    ['lookout','wudang',132,-.53],
  ],
  courts:[
    ['gate','fort',18,-3.2,'KeyW'],
    ['sight','fort',18,-8.1,null,.84,'group'],
    ['foe','fort',18,-3.7,null,1,'warning'],
    ['red','fort',19.7,-15.2],
    ['forge','fort',61.4,41.4],
    ['arch','temple',0,20.14,'KeyW'],
    ['hall','temple',-2.26,-9.08,'KeyD'],
    ['west','temple',-19.8,-13.4],
  ],
  forest:[
    ['ferry','grove',-13.5,88.6,'KeyD'],
    ['bamboo','grove',33.4,83.94],
    ['charge','grove',-35.7,62,null,1,'warning'],
    ['pharmacy','valley',-34.9,-11.8,'KeyD'],
    ['well','valley',-9.79,-8.25],
    ['racks','valley',45,37.6,'KeyD'],
    ['hall','valley',62,40.95],
    ['pick','valley',59.15,-8],
  ],
  town:[
    ['inn','town',-18.83,-6.83,'KeyD'],
    ['stone','town',14,12.77,'KeyS'],
    ['wood','town',-31,12.16],
    ['pavilion','town',0,-42.25],
    ['fair','town',28,-36.56,'KeyA'],
    ['canopy','town',-31.45,-1.28,null,.61],
  ],
};
const [group,old]=process.argv.slice(2);
if (!cases[group]) throw Error('请点名一组布景 '+Object.keys(cases).join(' '));
const dir='dist/output/playwright/district/'+group;
mkdirSync(dir,{recursive:true});
process.env.JY_GPU ??= 'native';

function setup(save) {
  const {ui,game:g,view:v,hud,tick}=window.__jy;
  const gl=v.r.getContext(), debug=gl.getExtension('WEBGL_debug_renderer_info');
  const raf=()=>new Promise(r=>requestAnimationFrame(r));
  let seed;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  ui.close();ui.tEl?.remove();ui.tEl=null;ui.title=false;
  function place([,map,x,z,,zoom=1],q,scenery) {
    seed=27312;
    v.setQuality(q,{...ui.set,scenery,dof:true,bloom:true,atmosphere:true});
    v.auto=1;
    v.resize(); hud.resize();
    g.start({...structuredClone(save),map},3);
    g.time=v.kx=v.kz=v.shake=g.ldx=g.ldz=0;
    g.cine=g.paused=false;
    g.scenes.off=true;
    g.banner=null;
    g.keys.clear();
    const p=g.player;
    g.place(p,x,z);
    p.vel=0;
    v.zoom=zoom;
    v.look(x,p.gy,z-1.6,0,true);
    v.occlude([p],0,true);
    g.update(1/60);
    if (g.map.id!==map) throw Error('未进目标地图 '+map);
  }
  const stats=()=>{
    const {calls,triangles}=v.r.info.render;
    return { calls,triangles,programs:v.r.info.programs.length,...v.r.info.memory,res:[v.rtMain.width,v.rtMain.height],
      pos:[g.player.x,g.player.gy,g.player.z], focus:v.focus.toArray(), error:gl.getError(),
      lights:v.sections[0]?.main.material.uniforms.uPointCount.value || 0,
      shown:v.sections.filter(s=>s.main.visible).map(s=>s.key??'west'),
      shadows:v.sections.filter(s=>s.shadow.visible).length,
      windows:v.sections.filter(s=>s.depth.visible).length,
      openings:v.sections.map(s=>s.main.material.uniforms.uCount.value).filter(Boolean),
      mirrors:v.sections.filter(s=>s.mirror?.visible).length,
      resident:v.sections.filter(s=>s.resident).length };
  };
  window.streetShot=async ([row,scenery])=>{
    place(row,2,scenery);
    let alert;
    if (row[6]==='group') {
      // 门后作固定站位，单独核对一名主角与两名近处敌人的局部让位。
      const on={aggro:true,rest:99,leashless:true};
      g.foes=[window.__jy.makeFoe('blade',16,-7.8,9,on),window.__jy.makeFoe('archer',19.6,-7.8,9,on)];
      g.update(0);
      v.occlude(v.watch,0,true);
      if (v.watch.length!==3) throw Error('门后站位错误');
    }
    if (row[6]==='warning') {
      // 只停在第一记真实前摇取一帧，避免手填特效位置或在浏览器里跑对局。
      for (let i=0;i<100;i++) {
        g.update(1/60);
        const foe=g.foes.find(f=>f.aggro && f.act && f.act.t<f.act.wind && f.act.wind-f.act.t<.16);
        if (foe) {
          alert={kind:foe.kind,move:foe.act.m.t,at:[foe.x,foe.z],i};
          break;
        }
      }
      if (!alert) throw Error('没有拍到敌招预兆');
      v.look(row[2],g.player.gy,row[3]-1.6,0,true);
      v.occlude(v.watch,0,true);
    }
    await raf();
    const cn=v.cn,ln=v.ln,n=v.fx.n;
    v.render();
    const canvas=v.r.domElement;
    const data={url:canvas.toDataURL('image/png'),alert,near:g.near?.t,...stats()};
    if (row[6]==='cloth') {
      const {actorSampler}=await import('/case-blend.js');
      const {sampleActor,captureBg}=actorSampler(g,v);
      const {TIERS,RULES:{BLEND_RULE:r,SCENE_RULE:s}}=window.__jy;
      const p=g.player,dye=p.dye,set=a=>{p.alpha=a;};
      const bg=captureBg(set);
      data.tones=TIERS.map(t=>{
        p.dye=t.dye || undefined;
        const m=sampleActor(p,set,bg);
        if (!m) throw Error('雪地人物取样不足 '+t.name);
        const {contrast,cP95,hiDiff}=m;
        const clear=contrast>=s.contrast && cP95<=r.snowPeak && hiDiff>=r.hi[0] && hiDiff<=r.hi[1];
        return {name:t.name,contrast,cP95,hiDiff,clear};
      });
      p.dye=dye;
    }
    if (data.mirrors && ['stone','wood'].includes(row[0])) {
      const pixels=()=>{
        const a=new Uint8Array(canvas.width*canvas.height*4);
        gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,a);
        return a;
      };
      const a=pixels();
      v.cn=cn; v.ln=ln; v.fx.n=n;
      const meshes=v.sections.map(s=>s.mirror).filter(Boolean);
      for (const m of meshes) m.removeFromParent();
      v.render();
      const b=pixels();
      v.scene.add(...meshes);
      let diff=0;
      for (let i=0;i<a.length;i+=4) {
        if (Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>9) diff++;
      }
      data.reflected=diff;
    }
    return data;
  };
  window.pineLight=async scenery=>{
    // 取同一件布衣、同一棵松树。用正式人物融入检查的取样范围和亮度口径。
    const {actorSampler}=await import('/case-blend.js');
    const {sampleActor}=actorSampler(g,v);
    const {TIERS,RULES}=window.__jy;
    const {context}=await import('/systems.js');
    const {begin,full}=context(()=>window.__jy);
    v.setQuality(ui.set.q,{...ui.set,scenery});
    v.resize();
    begin(full({map:'wudang',main:13}));
    g.foes=[]; g.banner=null; g.toasts=[];
    const p=g.player;
    v.zoom=1;
    p.face=1; p.dir='front';
    // 移动采样会留下镜头跟随量，低分辨率下同一棵树的细影会偏到另一排像素。
    g.ldx=g.ldz=v.kx=v.kz=v.shake=0;
    g.time=1;
    const focus=[];
    const light=(x,z)=>{
      g.place(p,x,z);
      v.look(x,p.gy,z-1.6,0,true);
      v.occlude([p],0,true);
      for (let i=0;i<6;i++) g.update(1/60);
      focus.push(...v.focus.toArray());
      p.dye=TIERS[0].dye;
      return sampleActor(p,a=>{p.alpha=a;}).cP90;
    };
    const sun=light(-24,21.8), shade=light(-36,20.5);
    return {width:v.w,height:v.h,sun,shade,focus,drop:sun-shade,min:RULES.BLEND_RULE.shade};
  };
  window.streetMove=async ([row,q,scenery])=>{
    place(row,q,scenery);
    const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
    const ms=[],queries=[],gpu=[],calls=[],cpu=[],faces=[],lights=[];
    for(let i=0;i<8;i++){await raf();tick(1/60);}
    const start=stats(), transitions=[];
    let count=start.programs,windows=start.windows;
    g.keys.add(row[4]);
    let t=await raf();
    for(let i=0;i<48;i++){
      const query=timer && gl.createQuery();
      if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
      const begin=performance.now();
      tick(1/60);
      cpu.push(performance.now()-begin);
      if (query) {
        gl.endQuery(timer.TIME_ELAPSED_EXT);
        queries.push(query);
      }
      calls.push(v.r.info.render.calls);
      faces.push(v.r.info.render.triangles);
      lights.push(v.sections[0]?.main.material.uniforms.uPointCount.value || 0);
      const next=await raf();
      ms.push(next-t);
      const programs=v.r.info.programs.length,shown=v.sections.filter(s=>s.veil.visible).length;
      if (programs!==count || shown!==windows || next-t>23)
        transitions.push([i,programs,shown,+(next-t).toFixed(1)]);
      count=programs;
      windows=shown;
      t=next;
    }
    g.keys.clear();
    const end=stats();
    const valid=timer && !gl.getParameter(timer.GPU_DISJOINT_EXT);
    for (const query of queries) {
      if (valid && gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))
        gpu.push(gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6);
      gl.deleteQuery(query);
    }
    const pct=(vs,p)=>vs.length?+vs.toSorted((a,b)=>a-b)[Math.ceil(p*vs.length)-1].toFixed(2):null;
    const fps=+(1000*ms.length/ms.reduce((a,b)=>a+b,0)).toFixed(2);
    return { name:row[0],q,scenery,fps,p95:pct(ms,.95),worst:pct(ms,1),cpu:pct(cpu,.5),gpu:pct(gpu,.5),
      draw:[Math.min(...calls),Math.max(...calls)],tri:Math.max(...faces),points:Math.max(...lights),
      dist:+Math.hypot(start.pos[0]-end.pos[0],start.pos[2]-end.pos[2]).toFixed(2),start,end,ms,transitions };
  };
  return gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
}

await withBrowser(async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  const errors=[], images={},results=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
  const check=()=>{if(errors.length)throw Error(errors.join('\n'));};
  try {
    let gpu;
    const samples=[];
    const measureShadow=async before=>{
      if (group!=='peaks') return;
      for (const [width,height] of [[1920,1080],[1024,600],[640,360]]) {
        await page.setViewportSize({width,height});
        const m=await page.evaluate(on=>window.pineLight(on),Boolean(!before||old));
        if (m.width!==width || m.height!==height) throw Error('松影窗口未切换');
        samples.push({...m,before});
        console.log(before?'改前松影':'立体松影',m.width,m.height,m.drop.toFixed(3));
      }
      await page.setViewportSize({width:1920,height:1080});
    };
    for (const before of [true,false]) {
      if (before && old) await page.route('**/game.js',r=>r.fulfill({path:old,contentType:'text/javascript'}));
      if (before || old) {
        if (!before) await page.unroute('**/game.js');
        await page.goto(url.replace('/#','/?sample='+Number(before)+'#'));
        await page.waitForFunction(()=>window.__jy || document.querySelector('.boot p'),null,{timeout:60000});
        check();
        gpu=await page.evaluate(setup,{...NEW(),main:3,lv:3,time:33,guide:null});
        console.log(gpu);
      }
      for (const row of cases[group]) {
        const id=(before?'old-':'new-')+row[0];
        const {url:image,...data}=await page.evaluate(arg=>window.streetShot(arg),[row,Boolean(!before||old)]);
        writeFileSync(dir+'/'+id+'.png',Buffer.from(image.split(',')[1],'base64'));
        images[id]=data;
        if (data.tones) console.log(id,data.tones.map(t=>[t.name,+t.contrast.toFixed(3),+t.cP95.toFixed(3)]));
        console.log(id,data.calls,data.shown.join(' '),data.windows,data.reflected??data.alert??data.near??'');
        check();
        if (data.error) throw Error('绘制错误 '+data.error);
        if (!before) {
          for (const t of data.tones || []) if (!t.clear) throw Error(id+' 衣色 '+JSON.stringify(t));
          const prev=images['old-'+row[0]];
          if (prev.focus.some((x,i)=>Math.abs(x-data.focus[i])>.001)) throw Error('镜头不一致 '+id);
        }
      }
      if (before) await measureShadow(true);
    }
    writeFileSync(dir+'/shots.json',JSON.stringify(images,null,2));
    for (const row of cases[group].filter(r=>r[4])) {
      for (const [q,on] of [[2,false],[2,true],[1,true],[0,true]]) {
        const result=await page.evaluate(arg=>window.streetMove(arg),[row,q,on]);
        results.push(result);
        const {start,end,ms,...out}=result;
        console.log(JSON.stringify(out));
        check();
        if (start.error || end.error || (on && !start.shown.length) || (!on && start.shown.length))
          throw Error('立体切换异常 '+row[0]);
      }
    }
    await measureShadow(false);
    writeFileSync(dir+'/move.json',JSON.stringify({gpu,results},null,2));
    if (group==='peaks') {
      writeFileSync(dir+'/shade.json',JSON.stringify(samples,null,2));
      for (const m of samples.filter(m=>!m.before)) {
        const old=samples.find(a=>a.before && a.width===m.width);
        if (!old || m.focus.some((f,i)=>Math.abs(f-old.focus[i])>.001)) throw Error('松影机位不一致');
      }
      if (samples.some(m=>!m.before && !(m.drop>=m.min))) throw Error('云台入口松影不足');
    }
    check();
  } finally {
    await page.close();
  }
});
