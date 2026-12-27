// 单独跑各任务的鼠标键盘验收，不动玩家本机存档。
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { installDuelist } from './arena-player.js';
import { withGames } from './browser.mjs';

const cases = {};
const dir = new URL(process.argv.includes('--docs')?'../docs/checks/':'../dist/qa/screens/',import.meta.url);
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
  await page.screenshot({path:fileURLToPath(new URL(name+'.jpg',dir)), quality:86});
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
  assert.match(await page.getByRole('status').textContent(),/已用于.*武学七/);
  assert.equal(await key.textContent(),'空格');
  const seventh=page.locator('[data-bind="art7-0"]');
  await seventh.click();await press(page,'g');
  assert.equal(await seventh.textContent(),'G');
  await key.click();await press(page,'z');
  assert.equal(await key.textContent(),'Z');
  await page.locator('[data-bind="attack-0"]').click();
  await page.mouse.click(650,325,{button:'middle'});
  assert.equal(await page.locator('[data-bind="attack-0"]').textContent(),'中键');
  await photo(page,'keys-1024x600');
  await button(page,'恢复默认');
  assert.equal(await key.textContent(),'空格');
  assert.equal(await seventh.textContent(),'Z');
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

// 先在台上选北冥，开场与二、四阵后都要选心诀。点选界面时不重置计时。
async function toLesson(page) {
  const limit = 60 * 420;
  let frames = 0;
  while (frames < limit) {
    const state = await page.evaluate(left => {
      const { game: g } = window.__jy;
      let n = 0;
      while (n < left && g.arena && g.player.hp > 0 && !g.arena.choices.length) {
        if (g.arena.ask && g.paused) break;
        if (!g.arena.ask) window.__duel(1 / 60);
        g.update(1 / 60);
        n++;
      }
      return {
        frames: n, ask: g.arena?.ask, picked: g.arena?.hearts.length,
        result: [g.arena?.wave, g.arena?.choices.length, Math.ceil(g.player.hp), g.save.arenaBest],
      };
    }, limit - frames);
    frames += state.frames;
    if (!state.ask) {
      assert.equal(state.picked, 3);
      return state.result;
    }
    assert.equal(state.ask, 'heart');
    const cards = page.locator('button[data-heart]');
    const ids = await cards.evaluateAll(list => list.map(n => n.dataset.heart));
    assert.equal(new Set(ids).size, 3);
    const k = ['huajin', 'tiegu', 'daoliu', 'tonggui', 'jingtun', 'nimai'].find(id => ids.includes(id));
    await page.locator('[data-heart="' + k + '"]').click();
    assert.ok(await page.evaluate(() => !window.__jy.game.paused && !window.__jy.game.arena.ask));
  }
  assert.fail('未在七分钟内取得论剑心得');
}

cases.arena=async page=>{
  await page.evaluate(installDuelist);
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
    g.enter('wudang');g.startArena();g.update(1/60);
  });
  await page.locator('[data-school="beiming"]').click();
  for(let i=1;i<=3;i++) {
    const done=await toLesson(page);
    console.log('论剑阵数、可选心得、剩余气血、最高阵数',done);
    assert.deepEqual([done[0],done[1],done[3]],[5*i,3,5*i]);
    assert.ok(done[2]>0);
    if(i===1) await photo(page,'lessons');
    const ids = await page.locator('[data-lesson]').evaluateAll(list => list.map(n => n.dataset.lesson));
    assert.equal(new Set(ids).size, 3);
    const chosen = ['last','lion','storm','recover','opening','spring','cleanse','return','remedy']
      .find(k => ids.includes(k)) || ids[1];
    await page.locator('[data-lesson="' + chosen + '"]').click();
  }
  await press(page,'Escape');await button(page,'收剑离台');
  await press(page,'Tab');
  await button(page,'药品与材料');
  await button(page,'再入江湖');
  await photo(page,'inherit');
  await button(page,'另存并出发');
  await page.waitForFunction(()=>window.__jy.game.slot===4 && !window.__jy.ui.title);
  assert.deepEqual(await page.evaluate(()=>{
    const g=window.__jy.game;
    return [g.save.cycle,g.save.main,g.map.id,g.save.inner,g.save.arenaBest];
  }),[1,0,'town','beiming',15]);
};
async function practice(page,n,expect) {
  const result=await page.evaluate(({n,expect})=>{
    const {game:g}=window.__jy;
    for(let i=0;i<n;i++) {
      if(expect==='cue'?g.guide.trainer?.cued:g.save.guide===expect) break;
      g.update(1/60);
    }
    const f=g.guide.trainer,p=g.player;
    return [f?.cued?'cue':g.save.guide,f?.x,p.x,f?.z,p.z,f?.act?.t,p.aim];
  },{n,expect});
  if(expect) assert.equal(result[0],expect,JSON.stringify(result));
}
async function point(page) {
  const pos=await page.evaluate(()=>{
    const {game:g,view}=window.__jy;
    const f=g.guide.trainer,o=view.project(f.x,g.player.gy+.6,f.z);
    return [o.x,o.y];
  });
  await page.mouse.move(...pos);
  await practice(page,2);
}
cases.guide=async page=>{
  await practice(page,30,'walk');
  await photo(page,'guide-walk');
  await page.keyboard.down('d');await practice(page,80,'hit');await page.keyboard.up('d');
  await point(page);await page.mouse.down();await practice(page,70,'dash');await page.mouse.up();
  await page.keyboard.down('a');await press(page,'Space');await page.keyboard.up('a');
  await practice(page,84);await point(page);
  await page.mouse.down({button:'right'});await practice(page,250,'parry');
  await page.mouse.up({button:'right'});await point(page);
  await practice(page,250,'cue');
  await photo(page,'guide-parry');
  await page.mouse.down({button:'right'});await practice(page,120,'skill');await page.mouse.up({button:'right'});
  await practice(page,100);await point(page);
  await press(page,'1');await practice(page,160,'pair');
  await press(page,'k');
  await page.locator('.tile[data-k="liumai"]').hover();
  await photo(page,'guide-pair');
  await button(page,'运转');
  await practice(page,100);await point(page);
  await press(page,'1');await practice(page,200,'done');
  assert.equal(await page.locator('.practice').count(),0);
  await press(page,'n');
  await page.locator('[data-book="links"]').click();
  assert.ok((await page.locator('.note-body').innerText()).includes('童子功'));
  await photo(page,'book-link');
  await page.locator('[data-book="people"]').click();
  await page.locator('[data-note="escortmaster"]').click();
  await photo(page,'book-mentor');
  await press(page,'Escape');
  await page.evaluate(()=>{
    const {game:g}=window.__jy;
    g.save.main=4;g.enter('grove');
    const f=g.foes.find(f=>f.kind==='archer');
    g.place(g.player,f.x+2,f.z);g.update(1/60);
    g.hitFoe(f,{mul:1000,type:'fist'});
  });
  await press(page,'n');
  await page.locator('[data-note="archer"]').click();
  await photo(page,'book-foe');
};
cases.skip=async page=>{
  await button(page,'跳过练习');
  await practice(page,1,'skipped');
  await press(page,'Escape');await button(page,'操作说明');
  await page.getByRole('heading',{name:'入江湖'}).waitFor();
  await press(page,'Escape');
  await page.reload();await page.getByRole('button',{name:/继续江湖/}).click();
  await page.waitForFunction(()=>window.__jy.game.player && !window.__jy.ui.title);
  assert.equal(await page.locator('.practice,.dlg,.win').count(),0);
};
const runs = process.argv.slice(2).filter(k=>k!=='--docs').map(name => {
  assert.ok(cases[name],name);
  return async page=>{
    page.setDefaultTimeout(8000);
    await button(page,'新的旅程');
    await page.locator('.dlg').waitFor();
    await speak(page);
    if(await page.locator('.win').count()) await press(page,'Escape');
    if(name!=='guide' && name!=='skip') await page.locator('[data-skip]').click();
    await cases[name](page);
    console.log('浏览器操作通过',name);
  };
});
await withGames(runs);
