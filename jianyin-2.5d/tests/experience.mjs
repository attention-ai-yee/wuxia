// 单独跑各任务的鼠标键盘验收，不动玩家本机存档。
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { installBot } from './bot.js';
import { withGame } from './browser.mjs';

const cases = {};
const dir = new URL('../docs/checks/',import.meta.url);
await mkdir(dir,{recursive:true});

async function photo(page, name) {
  await page.evaluate(async () => {
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    window.__jy.tick(1/60);
    await document.fonts.ready;
    await Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations===1)
      .map(a=>a.finished.catch(()=>{})));
  });
  const box = await page.evaluate(() => {
    const root=document.querySelector('.win');
    if (!root) return [];
    const r=root.getBoundingClientRect();
    return [r.x,r.y,innerWidth-r.right,innerHeight-r.bottom,root.clientWidth-root.scrollWidth];
  });
  assert.ok(box.every(n=>n>=-1),name+' 窗口越界 '+box);
  const ink=await page.evaluate(()=>{
    const c=document.querySelector('#hud'), g=c.getContext('2d');
    return g.getImageData(0,0,Math.floor(c.width/3),120).data.some((v,i)=>i%4===3 && v);
  });
  assert.ok(ink,name+' 人物栏未绘制');
  await page.screenshot({path:'docs/checks/'+name+'.jpg', quality:86});
}
const press = (p,key)=>p.keyboard.press(key);
const button = (p,name)=>p.getByRole('button',{name,exact:true}).click({timeout:4500});
async function toNPC(page,npc) {
  const ok=await page.evaluate(id=>{
    const {game:g,tick}=window.__jy;
    const n=g.npcs.find(q=>q.talk===id);
    g.place(g.player,n.x+1,n.z);
    tick(1/60);
    return g.near?.o===n;
  },npc);
  assert.ok(ok,'靠近'+npc);
  await press(page,'f');
}
async function speak(page,label) {
  for(let i=0;i<28;i++) {
    if(!(await page.locator('.dlg').count()) || await page.locator('.dlg .ch button').count()) break;
    await press(page,'Space');
  }
  if(label) await button(page,label);
}
cases.journal=async page=>{
  await page.evaluate(()=>{const s=window.__jy.game.save; s.main=17; s.escorts=1; s.flags.granny=1;});
  for(const [id,title] of [['scholar','未寄的信'],['smith','断剑'],['elder','药渣']]) {
    await toNPC(page,id);
    await speak(page,'接下 · '+title);
    await speak(page,'应下此事');
  }
  await press(page,'j');
  await page.locator('.quest-row').filter({hasText:'药渣'}).getByRole('button').click();
  assert.equal(await page.evaluate(()=>window.__jy.game.save.tracked),'dregs');
  await photo(page,'journal');
  await press(page,'j');
  await page.evaluate(()=>window.__jy.tick(1/60));
};

cases.medicine=async page=>{
  await page.evaluate(()=>{const s=window.__jy.game.save;s.main=12;s.herbs=15;s.silver=200;s.side.dregs={done:true};});
  await toNPC(page,'elder');await speak(page,'炼药');
  const row=page.locator('.card').filter({hasText:'解毒丹'});
  await row.getByRole('button').click();
  await photo(page,'medicine');
  await press(page,'Escape'); await press(page,'Tab');
  await photo(page,'supplies');
  await press(page,'Escape'); await press(page,'t');
  assert.equal(await page.evaluate(()=>window.__jy.game.save.meds.clear),0);
};

cases.elites=async page=>{
  await page.evaluate(()=>{window.__jy.game.save.main=17;});
  await toNPC(page,'board');await speak(page);
  await photo(page,'orders');
  await page.locator('.ch button').filter({hasText:'缉拿'}).click();
  await page.evaluate(()=>{
    const {game:g,tick}=window.__jy;
    g.enter(g.save.bounty.map);
    const enemy=g.foes.find(f=>f.wanted);
    g.place(g.player,enemy.x-3,enemy.z+.25);
    g.view.look(g.player.x,g.player.gy,g.player.z-1.6,0,true);
    g.banner=null;
    for(let i=0;i<15;i++)g.update(1/60);
    tick(1/60);
  });
  await photo(page,'elite');
};
cases.bindings=async page=>{
  await press(page,'Escape');await button(page,'设置');
  await button(page,'按键');
  const key=page.locator('[data-bind="dash-0"]');
  await key.click(); await press(page,'q');
  assert.match(await page.getByRole('status').textContent(),/已用于/);
  await key.click();await press(page,'z');
  assert.equal(await key.textContent(),'Z');
  await page.locator('[data-bind="attack-0"]').click();
  await page.mouse.click(650,325,{button:'middle'});
  assert.equal(await page.locator('[data-bind="attack-0"]').textContent(),'中键');
  await photo(page,'keys-1024x600');
  await button(page,'恢复默认');
  await page.setViewportSize({width:1920,height:1080});
  await button(page,'游玩');
  await page.locator('[data-setting="dim"]').selectOption('true');
  await page.locator('[data-setting="numbers"]').selectOption('false');
  await page.locator('[data-setting="hold"]').selectOption('false');
  await photo(page,'comfort-1920x1080');
  await page.setViewportSize({width:3440,height:1440});
  await button(page,'手柄');
  await photo(page,'pad-3440x1440');
  await press(page,'Escape');
  for(const [width,height] of [[1024,600],[1920,1080],[3440,1440]]){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>{const {game:g,ui}=window.__jy;ui.set.scale=125;ui.applySet2();g.banner=null;});
    await photo(page,'hud-'+width+'x'+height);
  }
  await page.reload();
  await page.waitForFunction(()=>window.__jy);
  assert.ok(await page.evaluate(()=>{const s=window.__jy.ui.set;return s.dim && !s.hold && !s.numbers && s.scale===125;}));
};

cases.arena=async page=>{
  await page.evaluate(installBot);
  await page.evaluate(()=>{
    const {game:g}=window.__jy;
    // 准备一份通关后的练功存档。登台后只靠自动玩家，气血、敌人、计时照常计算。
    const slots=['luohan','jingang','liumai','xianglong','jinzhong'];
    Object.assign(g.save,{
      main:17,lv:36,slots,pill:18,jade:'jade_heart',jades:['jade_heart'],
      weapon:'heaven',weapons:{fist:0,heaven:9},armed:true,inner:'beiming',
    });
    Object.assign(g.save.inners,{beiming:5});
    for(const k of slots) g.save.skills[k]=5;
    g.calc();
    g.player.hp=g.stats.maxHp;g.player.qi=g.stats.maxQi;
    g.enter('wudang');g.startArena();
  });
  for(let i=1;i<=3;i++) {
    const done=await page.evaluate(()=>{
      const {game:g}=window.__jy;
      for(let n=0;n<60*420;n++) {
        if(!g.arena || g.player.hp<=0 || g.arena.choices.length) break;
        if(!window.__bot.fight(1/60)) g.keys.clear();
        g.update(1/60);
      }
      return [g.arena?.wave,g.arena?.choices.length,Math.ceil(g.player.hp),g.save.arenaBest];
    });
    console.log('论剑阵数、可选心得、剩余气血、最高阵数',done);
    assert.deepEqual([done[0],done[1],done[3]],[5*i,3,5*i]);
    assert.ok(done[2]>0);
    if(i===1) await photo(page,'lessons');
    await page.locator('[data-lesson]').nth(1).click();
  }
  await press(page,'Escape');await button(page,'收剑离台');
  await press(page,'Tab');await button(page,'再入江湖');
  await photo(page,'inherit');
  await button(page,'另存并出发');
  await page.waitForFunction(()=>window.__jy.game.slot===4);
};
for (const name of process.argv.slice(2)) {
  assert.ok(cases[name],name);
  await withGame(async page=>{
    page.setDefaultTimeout(8000);
    await button(page,'新的旅程');
    await page.locator('.dlg').waitFor();
    await speak(page);
    if(await page.locator('.win').count()) await press(page,'Escape');
    await cases[name](page);
    console.log('浏览器操作通过',name);
  });
}
