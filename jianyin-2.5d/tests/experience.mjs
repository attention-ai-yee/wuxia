// 单独跑各任务的鼠标键盘验收，不动玩家本机存档。
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { withGame } from './browser.mjs';

const cases = {};
const dir = new URL('../docs/checks/',import.meta.url);
await mkdir(dir,{recursive:true});

async function photo(page, name) {
  await page.evaluate(async () => {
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
