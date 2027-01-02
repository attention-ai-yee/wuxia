import { T } from './engine/fx.js';
import { POST } from './data/post.js';
import * as SUMMIT from './data/summit.js';
import * as SCHOOL from './data/schools.js';
import { preload as preloadPortraits } from './ui/portrait.js';
import { HERBS } from './data/materials.js';
import * as THREE from 'three';
import { loadMeta, want, wantAll, onLoad, share, upload, A } from './engine/assets.js';
import { needs } from './game/needs.js';
import { View } from './engine/view.js';
import { Audio } from './engine/audio.js';
import { initWeapons, WTEX, HAND, POSE } from './game/actor.js';
import { makeFoe } from './game/foe.js';
import { wildSheet } from './game/wildlife.js';
import { FOES } from './data/foes.js';
import { TIERS } from './data/gear.js';
import { SKILLS, INNER, RESO } from './data/arts.js';
import * as RULES from './data/rules.js';
import { SOUNDS, AMBIENT, SOUND_RULE } from './data/sounds.js';
import { makeMap, cover } from './data/maps.js';
import * as COMBOS from './data/combos.js';
import { LESSONS, ARENA } from './data/lessons.js';
import * as scenes from './data/scenes.js';
import * as story from './data/story.js';
import { TRACES, SIDE } from './data/side.js';
import * as ENCOUNTERS from './data/encounters.js';
import * as ENC_SYS from './game/encounters.js';
import * as FISHING from './data/fishing.js';
import * as FISH_SYS from './game/fishing.js';
import * as REALM_DATA from './data/realm.js';
import * as REALM_SYS from './game/realm.js';
import * as DEED_DATA from './data/deeds.js';
import * as DEED_SYS from './game/deeds.js';
import * as CHATTER from './data/chatter.js';
import * as LORE from './data/heart_lore.js';
import * as ZONE_DATA from './data/zones.js';
import * as ZONE_SYS from './game/zones.js';
import * as WEATHER_DATA from './data/weather.js';
import { Controls } from './game/controls.js';
import { clockLimit } from './engine/optics.js';
import { Game } from './game/game.js';
import { Hud } from './ui/hud.js';
import { at } from './engine/files.js';
import { iconsReady } from './ui/icons.js';
import { UI, store } from './ui/panels.js';
import { Cloud } from './game/cloud.js';

const $ = id => document.getElementById(id);
const boot = document.createElement('div'); boot.className = 'boot'; boot.innerHTML = '<b>剑隐千山</b><i><u></u></i>'; $('ui').append(boot);
try {
  // 先要字、图标和标题画，贴图等标题出来再取
  const still = new Image(); still.src = at('assets/ui/title.webp');
  await Promise.all([loadMeta(), iconsReady, still.decode().catch(() => {}), document.fonts.load('40px Brush', '剑'), document.fonts.load('16px Noto', '剑')]);
  main();
} catch (e) { boot.innerHTML = `<b>未能启动</b><p>${/webgl/i.test(e.message) ? '这台电脑的浏览器没有启用 WebGL2 显卡加速。请更新显卡驱动，或换用新版 Chrome、Edge。' : '素材载入失败：' + e.message}</p>`; console.error(e); }

function main() {
  const view = new View($('gl')), audio = new Audio(), game = new Game(view, audio), hud = new Hud($('hud')), ui = new UI($('ui'), game, audio);
  game.controls = new Controls(game,ui); game.hotbar = hud.hotbar; const cloud = ui.cloud = new Cloud(store);
  initWeapons(); hud.resize(); ui.applySet(); boot.remove(); ui.showTitle();
  // 贴图后台取：先是开场要预热的青溪镇，再是其余的图。点了进江湖还没取齐，就在黑幕上走进度
  let gate = null, wanted = [];
  const bar = document.createElement('div'); bar.className = 'boot wait'; bar.innerHTML = '<i><u></u></i>';
  onLoad(() => { bar.querySelector('u').style.width = share(wanted) * 100 + '%'; });
  const lost = e => { bar.remove(); boot.innerHTML = `<b>未能启动</b><p>素材载入失败：${e.message}</p>`; $('ui').append(boot); console.error(e); throw e; };
  const warmed = want(needs('town')).then(() => { view.warm(makeMap('town'), [['hero'], ...Object.keys(WTEX).map(k => ['wpn_' + k, WTEX[k]]), ['wild', wildSheet()]]); });
  const rest = warmed.then(() => wantAll());
  game.need = async id => {
    if (gate === 'open') return;
    wanted = [...needs('town'), ...needs(id)];
    const late = setTimeout(() => { bar.querySelector('u').style.width = share(wanted) * 100 + '%'; $('ui').append(bar); }, 500);
    try { await Promise.all([warmed, want(needs(id))]); upload(view.r); } catch (e) { lost(e); } finally { clearTimeout(late); bar.remove(); }
  };
  rest.then(async () => { gate = 'open'; if (location.hash.includes('manual')) upload(view.r); expose(); await audio.preload(); preloadPortraits(Object.keys(A.meta.char)); }).catch(lost);
  let last=performance.now();
  // 标题先出来，云端有更新的行迹再刷新；切走或关掉页面时补送一次
  cloud.sync().then(ok => { if (ok && ui.title && !ui.win) ui.showTitle(); }); setInterval(() => cloud.step(1), 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cloud.send(true); });
  addEventListener('resize', () => { view.resize(); hud.resize(); });
  let auto = 0, sm = 1 / 60, debt = 0, avg = 1 / 60, slow = 0, best = null;
  // 先约好下一帧再算这一帧：万一某一帧出错，游戏还能继续，不会整个定住
  const due = clockLimit();
  const frame = now => {
    requestAnimationFrame(frame);
    if (!due(now, ui.set.fps)) return;
    const raw = Math.min(.1, (now - last) / 1000); last = now;
    // 抹平逐帧时间的细小抖动，欠下的时间慢慢补上，移动和镜头更匀
    let dt = raw; if (Math.abs(raw - sm) < .006) { sm += (raw - sm) * .12; debt += raw - sm; const c = debt * .1; debt -= c; dt = sm + c; } else { sm = raw; debt = 0; }
    if (game.paused && !game.fishing) upload(view.r, 1);
    tick(dt); if (!game.paused && document.hasFocus()) pace(raw);
  };
  /** 跑不满五十帧时逐级降低内部分辨率；降了没有用（例如屏幕本身只有三十赫兹）就退回去，不再尝试 */
  const pace = raw => {
    if (view.fixed) return; avg += (raw - avg) * (1 - Math.exp(-raw / .6)); slow = avg > .02 ? slow + raw : 0; if (slow < 2.4) return; slow = 0;
    if (best && avg > best.avg * .93) { view.auto = best.auto; view.fixed = true; view.resize(); return; }
    if (view.auto <= .55) return; best = { avg, auto: view.auto }; view.auto = Math.max(.55, view.auto - .15); view.resize();
  };
  // 水墨垂钓有独立画布。全屏覆盖期间暂停背后的主地图绘制。
  const tick = dt => { game.controls.poll(dt); if (!game.map || ui.title || game.fishing) return; game.update(dt); view.render(); hud.draw(game, dt); if (!game.paused) { auto += dt; if (auto > 60) { auto = 0; if (game.player.hp > 0) game.persist(true); } } };
  if (!location.hash.includes('manual')) requestAnimationFrame(frame);
  // 贴图取齐之后才放出来，检查和调试拿到的总是完整的游戏
  const expose = () => { window.__jy = { T, Cloud, HERB_KINDS: Object.keys(HERBS), game, view, ui, hud, tick, A, THREE, HAND, POSE, FOES, TIERS, SKILLS, INNER, RESO, COMBOS, makeMap, cover, TRACES, SIDE, LESSONS, ARENA, SCHOOL, SUMMIT, POST, DANGER: story.DANGER, RULES, SOUNDS, AMBIENT, SOUND_RULE, makeFoe, STORY: { ...scenes, ...story }, ENCOUNTERS, ENC_SYS, FISHING, FISH_SYS, REALM: { ...REALM_DATA, ...REALM_SYS }, DEED_DATA, DEED_SYS, CHATTER, LORE, ZONE_DATA, ZONE_SYS, WEATHER_DATA }; };
}
