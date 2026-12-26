import * as THREE from 'three';
import { loadAssets, A } from './engine/assets.js';
import { View } from './engine/view.js';
import { Audio } from './engine/audio.js';
import { initWeapons, WTEX, HAND, POSE } from './game/actor.js';
import { makeFoe } from './game/foe.js';
import { FOES } from './data/foes.js';
import { SKILLS, INNER, RESO } from './data/arts.js';
import * as RULES from './data/rules.js';
import { SOUNDS, AMBIENT, SOUND_RULE } from './data/sounds.js';
import { makeMap, cover } from './data/maps.js';
import * as COMBOS from './data/combos.js';
import { LESSONS } from './data/lessons.js';
import * as scenes from './data/scenes.js';
import * as story from './data/story.js';
import { TRACES, SIDE } from './data/side.js';
import { Controls } from './game/controls.js';
import { Game } from './game/game.js';
import { Hud } from './ui/hud.js';
import { iconsReady } from './ui/icons.js';
import { UI } from './ui/panels.js';

const $ = id => document.getElementById(id);
const boot = document.createElement('div'); boot.className = 'boot'; boot.innerHTML = '<b>剑隐千山</b><i><u></u></i>'; $('ui').append(boot);
try {
  await Promise.all([loadAssets(k => { boot.querySelector('u').style.width = k * 100 + '%'; }), iconsReady, document.fonts.load('40px Brush', '剑'), document.fonts.load('16px Noto', '剑')]);
  main();
} catch (e) { boot.innerHTML = `<b>未能启动</b><p>${/webgl/i.test(e.message) ? '这台电脑的浏览器没有启用 WebGL2 显卡加速。请更新显卡驱动，或换用新版 Chrome、Edge。' : '素材载入失败：' + e.message}</p>`; console.error(e); }

function main() {
  const view = new View($('gl')), audio = new Audio(), game = new Game(view, audio), hud = new Hud($('hud')), ui = new UI($('ui'), game, audio);
  game.controls = new Controls(game,ui); game.hotbar = hud.hotbar;
  initWeapons(); chestTex(); hud.resize(); ui.applySet(); view.warm(makeMap('town'), [['hero'], ...Object.keys(WTEX).map(k => ['wpn_' + k, WTEX[k]])]); boot.remove(); ui.showTitle();
  let last=performance.now();
  addEventListener('resize', () => { view.resize(); hud.resize(); });
  let auto = 0, sm = 1 / 60, debt = 0, avg = 1 / 60, slow = 0, best = null;
  // 先约好下一帧再算这一帧：万一某一帧出错，游戏还能继续，不会整个定住
  const frame = now => {
    const raw = Math.min(.1, (now - last) / 1000); last = now;
    // 抹平逐帧时间的细小抖动，欠下的时间慢慢补上，移动和镜头更匀
    let dt = raw; if (Math.abs(raw - sm) < .006) { sm += (raw - sm) * .12; debt += raw - sm; const c = debt * .1; debt -= c; dt = sm + c; } else { sm = raw; debt = 0; }
    requestAnimationFrame(frame); tick(dt); if (!game.paused && document.hasFocus()) pace(raw);
  };
  /** 跑不满五十帧时逐级降低内部分辨率；降了没有用（例如屏幕本身只有三十赫兹）就退回去，不再尝试 */
  const pace = raw => {
    if (view.fixed) return; avg += (raw - avg) * (1 - Math.exp(-raw / .6)); slow = avg > .02 ? slow + raw : 0; if (slow < 2.4) return; slow = 0;
    if (best && avg > best.avg * .93) { view.auto = best.auto; view.fixed = true; view.resize(); return; }
    if (view.auto <= .55) return; best = { avg, auto: view.auto }; view.auto = Math.max(.55, view.auto - .15); view.resize();
  };
  const tick = dt => { game.controls.poll(dt); if (!game.map || ui.title) return; game.update(dt); view.render(); hud.draw(game, dt); if (!game.paused) { auto += dt; if (auto > 60) { auto = 0; if (game.player.hp > 0) game.persist(true); } } };
  if (!location.hash.includes('manual')) requestAnimationFrame(frame);
  window.__jy = { game, view, ui, hud, tick, A, THREE, HAND, POSE, FOES, SKILLS, INNER, RESO, COMBOS, makeMap, cover, TRACES, SIDE, LESSONS, RULES, SOUNDS, AMBIENT, SOUND_RULE, makeFoe, STORY: { ...scenes, ...story } };
}
function chestTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 176; const g = c.getContext('2d'); g.lineJoin = 'round'; g.strokeStyle = '#2c211a'; g.lineWidth = 5; const w = g.createLinearGradient(0, 40, 0, 170); w.addColorStop(0, '#9a6a3c'); w.addColorStop(1, '#5f3c22');
  g.fillStyle = '#a97646'; g.beginPath(); g.moveTo(34, 26); g.lineTo(222, 26); g.lineTo(244, 74); g.lineTo(12, 74); g.closePath(); g.fill(); g.stroke(); g.fillStyle = w; g.fillRect(16, 74, 224, 92); g.strokeRect(16, 74, 224, 92); g.strokeStyle = 'rgba(50,30,18,.5)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(18, 92 + i * 20); g.bezierCurveTo(90, 88 + i * 20, 160, 98 + i * 20, 238, 91 + i * 20); g.stroke(); }
  g.fillStyle = '#c79a45'; g.strokeStyle = '#2c211a'; g.lineWidth = 3; for (const x of [40, 194]) { g.fillRect(x, 74, 20, 92); g.strokeRect(x, 74, 20, 92); } g.fillRect(108, 66, 40, 42); g.strokeRect(108, 66, 40, 42); g.fillStyle = '#2c211a'; g.beginPath(); g.arc(128, 84, 5, 0, 7); g.fill(); g.fillRect(126, 84, 4, 14);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; A.tex.chest = t;
}
