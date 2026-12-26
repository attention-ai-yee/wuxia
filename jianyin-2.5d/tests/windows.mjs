// 只测打包后的 Windows 版。用独立行迹、静音输出，不修改玩家的存档和声音设置。
import { _electron as electron } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

assert.equal(process.platform,'win32','请在 Windows 真机运行');
const root=fileURLToPath(new URL('..',import.meta.url));
const { productName,version }=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
const base=path.join(root,'dist','desktop',process.argv.includes('--versioned')?version:'');
const executablePath=path.join(base,productName+'-win32-x64',productName+'.exe');
const output=path.join(root,'dist','qa','windows-'+Date.now());
const profile=path.join(output,'profile');
await mkdir(output,{recursive:true});
console.log('本次记录目录',output);
const report={version,started:new Date().toISOString(),trial:process.argv.includes('--short'),os:os.release(),cpu:os.cpus()[0].model,memory:os.totalmem(),scenes:[]};
const write=(name,data)=>writeFile(path.join(output,name+'.json'),JSON.stringify(data,null,2));
const secondary=process.argv.includes('--second-display');
const errors=[];
const check=()=>assert.deepEqual(errors,[],'运行出错 '+errors.join(' '));
let instance;
async function launch() {
  const env={...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  const app=instance=await electron.launch({
    executablePath,env,timeout:35000,args:['--mute-audio','--user-data-dir='+profile,...(secondary?['--second-display']:[])],
  });
  const page=await app.firstWindow({timeout:20000});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
  page.on('crash',()=>errors.push('游戏窗口崩溃'));
  const native=await app.evaluate(({app,BrowserWindow})=>{
    const w=BrowserWindow.getAllWindows()[0];
    return {packaged:app.isPackaged,version:app.getVersion(),exe:app.getPath('exe'),
      profile:app.getPath('userData'),muted:w.webContents.isAudioMuted(),electron:process.versions.electron};
  });
  assert.equal(native.exe,executablePath);
  assert.equal(native.packaged,true);
  assert.equal(native.version,version);
  assert.equal(native.profile,profile);
  assert.equal(native.muted,true);
  report.electron=native.electron;
  page.setDefaultTimeout(20000);
  await page.waitForFunction(()=>window.__jy && document.querySelector('.title button'));
  assert.match(page.url(),/^jianyin:\/\/game\//);
  const adapter=await page.evaluate(()=>{
    const gl=window.__jy.view.r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'';
  });
  assert.ok(adapter && !/swiftshader|llvmpipe|software|basic render|warp/i.test(adapter),'没有硬件加速，停止采样');
  report.adapter=adapter;
  report.display=await app.evaluate(({app,screen,BrowserWindow},other)=>{
    const primary=screen.getPrimaryDisplay(),w=BrowserWindow.getAllWindows()[0];
    const d=other?screen.getAllDisplays().find(v=>v.id!==primary.id):primary;
    if(!d) throw Error("未接入副屏");
    // Windows 双屏下重开可能落到另一屏。只移动这次验收的游戏窗口。
    if(screen.getDisplayMatching(w.getBounds()).id!==d.id) {
      if(w.isMaximized()) w.unmaximize();
      const {x,y,width,height}=d.workArea;
      w.setBounds({x:x+20,y:y+20,width:Math.min(1600,width-40),height:Math.min(900,height-40)});
      w.maximize();
    }
    return {size:d.size,origin:[d.bounds.x,d.bounds.y],scale:d.scaleFactor,hz:d.displayFrequency,webgl:app.getGPUFeatureStatus().webgl};
  },secondary);
  await page.waitForFunction(({width,height})=>screen.width===width && screen.height===height,report.display.size);
  console.log('桌面版',version,adapter,report.display);
  check();
  return page;
}
const shot=(page,id)=>page.screenshot({path:path.join(output,id+'.jpg'),quality:89});
const click=(page,name)=>page.getByRole('button',{name,exact:true}).click();
async function fullscreen(page,enabled) {
  await page.keyboard.press('F11');
  await page.waitForFunction(flag=>!!document.fullscreenElement===flag,enabled);
  if(enabled) await page.waitForFunction(()=>innerWidth===screen.width && innerHeight===screen.height);
  else await page.waitForFunction(()=>innerHeight<screen.height || innerWidth<screen.width);
  return page.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio]);
}
async function converse(page) {
  await page.locator('.dlg').waitFor();
  for(let i=0;i<30 && await page.locator('.dlg').count();i++) await page.keyboard.press('Space');
  assert.equal(await page.locator('.dlg').count(),0);
}
async function sound(page) {
  await page.waitForFunction(()=>{
    const a=window.__jy.game.audio;
    return a.ctx?.state==='running' && a.cur?.readyState>=3 && a.cur.currentTime>.3 && a.cur.volume>0;
  });
  // 仅测是否有信号，不导出音频。外放由桌面容器静音。
  await page.evaluate(()=>{
    const a=window.__jy.game.audio,c=a.ctx;
    const levels={music:0,sfx:0,amb:0};
    const track=c.createMediaElementSource(a.cur);
    track.connect(c.destination);
    const taps=Object.entries({music:track,sfx:a.sfx,amb:a.amb}).map(([key,source])=>{
      const node=c.createAnalyser();
      node.fftSize=2048;
      source.connect(node);
      return {source,node,key,samples:new Float32Array(node.fftSize)};
    });
    const start=a.cur.currentTime;
    window.signalCheck=new Promise(resolve=>{
      const began=performance.now();
      const sample=()=>{
        for(const {node,key,samples} of taps) {
          node.getFloatTimeDomainData(samples);
          let sum=0;
          for(const x of samples) sum+=x*x;
          levels[key]=Math.max(levels[key],Math.sqrt(sum/samples.length));
        }
        if(performance.now()-began<2200) return requestAnimationFrame(sample);
        for(const {source,node} of taps) source.disconnect(node);
        resolve({levels,seconds:a.cur.currentTime-start,rate:c.sampleRate,context:c.state,files:Object.keys(a.buf).length});
      };
      sample();
    });
  });
  const [x,y]=await page.evaluate(()=>[innerWidth*.58,innerHeight*.51]);
  await page.mouse.move(x,y);
  await page.mouse.down();
  try { await page.waitForFunction(()=>window.__jy.game.player.act?.normal); }
  finally { await page.mouse.up(); }
  const result=await page.evaluate(()=>window.signalCheck);
  console.log('静音前的信号',result);
  assert.ok(result.seconds>1 && result.context==='running');
  for(const [id,v] of Object.entries(result.levels)) assert.ok(v>.00001,id+' 通道未检出信号');
  return result;
}
async function firstStart() {
  const page=await launch();
  await shot(page,'title');
  await click(page,'新的旅程');
  await converse(page);
  await click(page,'跳过练习');
  report.full=await fullscreen(page,true);
  report.audio=await sound(page);
  report.window=await fullscreen(page,false);
  await page.keyboard.down('w');
  try { await page.waitForFunction(()=>window.__jy.game.near?.o?.talk==='keeper'); }
  finally { await page.keyboard.up('w'); }
  await page.keyboard.press('f');
  await converse(page);
  await page.waitForFunction(()=>window.__jy.game.save.main===1);
  await page.keyboard.press('Escape');
  await click(page,'存档');
  report.saved=await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('jianyin25-1'));
    return {main:s.main,at:s.at,map:s.map,silver:s.silver,pill:s.pill,guide:s.guide,met:s.book.people.keeper};
  });
  assert.equal(report.saved.main,1);
  assert.equal(report.saved.met,'town');
  assert.equal(report.saved.guide,'skipped');
  console.log('全屏与窗口',report.full,report.window,'存档',report.saved);
  check();
  await instance.close();
  instance=null;
}
async function restart() {
  const page=await launch();
  await page.getByRole('button',{name:/继续江湖/}).click();
  await page.waitForFunction(()=>window.__jy.game.player && !window.__jy.ui.title);
  const loaded=await page.evaluate(()=>{
    const g=window.__jy.game,s=g.save;
    return {main:s.main,at:[g.player.x,g.player.z],map:s.map,silver:s.silver,pill:s.pill,
      guide:s.guide,met:s.book.people.keeper};
  });
  assert.deepEqual(loaded,report.saved);
  report.reopened=true;
  console.log('重开后进度、坐标、物品和见闻一致');
  assert.deepEqual(await fullscreen(page,true),report.full);
  await shot(page,'resume');
  check();
  return page;
}

try {
  await firstStart();
  const page=await restart();
  await write('result',report);
  if(!process.argv.includes('--smoke')) {
    const {measure}=await import('./windows-scenes.mjs');
    for (const id of ['town','grove','fort']) {
      const data=await measure(page,id,shot,process.argv.includes('--short'));
      const {frames,...summary}=data;
      await write(id,frames);
      report.scenes.push(summary);
      await write('result',report);
      console.log('场景记录',JSON.stringify(summary));
      check();
    }
  }
  await write('result',report);
  console.log('打包版检查通过');
} finally {
  await instance?.close();
}
