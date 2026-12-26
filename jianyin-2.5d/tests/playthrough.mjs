import { withGame } from './browser.mjs';
import { installBot } from './bot.js';
import { MAIN } from '../src/data/story.js';

await withGame(async (page, check) => {
  await page.getByRole('button', { name: '新的旅程' }).click();
  await page.waitForFunction(() => window.__jy.game.player && !window.__jy.ui.title);
  await clearStory(page,check);
  if (process.argv.includes('--again')) {
    await page.keyboard.press('Escape');
    await page.keyboard.press('Tab');
    await page.getByRole('button',{name:'药品与战绩'}).click();
    await page.getByRole('button',{name:'再入江湖'}).click();
    await page.getByRole('button',{name:'另存并出发'}).click();
    await page.waitForFunction(()=>window.__jy.game.slot===4);
    console.log('开始再入江湖');
    await clearStory(page,check);
    const main=await page.evaluate(()=>JSON.parse(localStorage.getItem('jianyin25-1')).main);
    if(main!==MAIN.length) throw new Error('再入江湖改动了原行迹');
  }
});

async function clearStory(page,check) {
  await page.evaluate(installBot);
  const started = Date.now();
  console.log('主线试玩    用时为游戏内秒数，倒下次数按每步计算');
  let done = false;
  while (!done) {
    check();
    const batch = await page.evaluate(total => {
      const b = window.__bot, { game: g, ui } = window.__jy;
      const lines = [];
      b.previous ??= 0;
      b.lastLv ??= g.save.lv;
      b.lastDeaths ??= 0;
      // 换图、复起和首领收场要让出事件循环，等待真实计时器。
      for (let i = 0; i < 120; i++) {
        if (!ui.busy && (g.moving || g.cine || g.player.hp <= 0 || g.paused)) break;
        b.step();
        const s = g.save;
        if (b.deaths > 15) throw new Error('累计倒下超过 15 次');
        if (b.t - b.stepT > 360) {
          throw new Error('第 ' + (s.main + 1) + ' 步超过 6 分钟未推进。地点 ' + g.map.id +
            '，位置 ' + [g.player.x, g.player.z].map(Math.round) + '，目标 ' + JSON.stringify(g.marker()) + '，倒下 ' + b.deaths + ' 次，气血 ' + Math.ceil(g.player.hp) + '，首领 ' + g.boss?.hp);
        }
        if (s.main !== b.previous || s.lv !== b.lastLv) {
          b.prepare();
          b.grow();
          b.lastLv = s.lv;
        }
        if (s.main !== b.previous) {
          if (s.main !== b.previous + 1) throw new Error('主线步数异常');
          lines.push([b.previous, b.t - b.stepT, s.lv, b.deaths - b.lastDeaths]);
          b.previous = s.main;
          b.stepT = b.t;
          b.lastDeaths = b.deaths;
          if (s.main === total) break;
        }
      }
      return { lines, index: g.save.main, time: b.t, deaths: b.deaths, ended: !!g.save.flags.end,
        waiting: !ui.busy && (g.moving || g.cine || g.player.hp <= 0 || g.paused) };
    }, MAIN.length);
    for (const [i, seconds, level, down] of batch.lines) {
      console.log(String(i + 1).padStart(2, '0'), MAIN[i].title, seconds.toFixed(2) + ' 秒', '等级 ' + level, '倒下 ' + down);
    }
    if (batch.index === MAIN.length) {
      if (!batch.ended) throw new Error('未触发结局');
      await page.locator('.end').waitFor({ timeout: 10000 });
      check();
      console.log('通关 ' + batch.index + ' 步，共 ' + batch.time.toFixed(2) + ' 秒，倒下 ' + batch.deaths + ' 次');
      done = true;
    } else if (Date.now() - started > 12 * 60 * 1000) {
      throw new Error('页面长时间未响应，停在第 ' + (batch.index + 1) + ' 步');
    } else if (batch.waiting) await new Promise(r => setTimeout(r, 32));
  }
}
