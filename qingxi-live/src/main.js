// 主循环、摄像机、直按瞬发键位调度与分区配乐控制

import {
  WORLD_W,
  WORLD_H,
  getRegionAt,
  createInitialHerbs,
  createInitialChests,
  createInitialNpcs,
  createInitialEnemies,
} from './world.js';
import { AssetBank } from './assets.js';
import { WuxiaRenderer } from './renderer.js';
import { WuxiaAudio } from './audio.js';
import {
  createInitialPlayer,
  updateCombatAndWorld,
  castSkill,
  triggerDash,
  addFloatText,
  spawnParticles,
} from './combat.js';
import { WuxiaUI } from './ui.js';

const WEATHERS = ['autumn', 'rain', 'mist'];

const canvas = document.getElementById('gameCanvas');
const minimapCanvas = document.getElementById('minimapCanvas');
const audio = new WuxiaAudio();
const assets = new AssetBank();

const state = {
  started: false,
  dialogueOpen: false,
  weather: 'autumn',
  hitstop: 0,
  currentRegionId: 'town',
  camera: { x: 1120, y: 1020, shake: 0 },
  mouseScreen: { x: window.innerWidth * 0.62, y: window.innerHeight * 0.5 },
  mouseWorld: { x: 1200, y: 1020 },
  player: createInitialPlayer(),
  npcs: createInitialNpcs(),
  enemies: createInitialEnemies(),
  herbs: createInitialHerbs(),
  chests: createInitialChests(),
  escort: null,
  slashes: [],
  projectiles: [],
  particles: [],
  floatTexts: [],
  caltrops: [],
  quests: {
    herbQuestDone: false,
    escortDone: false,
    bossDefeated: false,
  },
  showToast: null,
  onBossDefeated: null,
  onPlayerDefeated: null,
};

const input = { keys: new Set(), mouseDown: false };
let renderer;
let ui;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function cycleWeather() {
  const idx = (WEATHERS.indexOf(state.weather) + 1) % WEATHERS.length;
  state.weather = WEATHERS[idx];
  audio.setRain(state.weather === 'rain');
  const names = { autumn: '金秋斜阳', rain: '孤灯夜雨', mist: '远山江雾' };
  ui.showToast(`时辰变换：${names[state.weather]}`);
  ui.update();
}

function startEscortMission() {
  state.escort = {
    active: true,
    x: 1125,
    y: 955,
    hp: 150,
    maxHp: 150,
    wpIndex: 0,
    progress: 0,
    ambush1: false,
    ambush2: false,
  };
  audio.playRegionChime();
  ui.showToast('药镖车已启程！请贴身护送过青溪石拱桥前往回春谷！');
  ui.update();
}

function findNearestInteractable() {
  const p = state.player;
  let best = null;
  let bestDist = 82;

  for (const npc of state.npcs) {
    const d = Math.hypot(npc.x - p.x, npc.y - p.y);
    if (d < bestDist) {
      bestDist = d;
      best = { kind: 'npc', target: npc, label: `与 ${npc.name} 攀谈` };
    }
  }
  for (const h of state.herbs) {
    if (h.picked) continue;
    const d = Math.hypot(h.x - p.x, h.y - p.y);
    if (d < 60 && d < bestDist) {
      bestDist = d;
      best = { kind: 'herb', target: h, label: `采集 ${h.name}` };
    }
  }
  for (const c of state.chests) {
    if (c.opened) continue;
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < 68 && d < bestDist) {
      bestDist = d;
      best = { kind: 'chest', target: c, label: `开启 ${c.name}` };
    }
  }
  return best;
}

function handleInteract() {
  if (!state.started || !state.player.alive) return;
  if (state.dialogueOpen) {
    ui.closeDialogue();
    return;
  }
  const near = findNearestInteractable();
  if (!near) return;
  const p = state.player;

  if (near.kind === 'npc') {
    ui.openNpcDialogue(near.target);
  } else if (near.kind === 'herb') {
    near.target.picked = true;
    p.herbs += 1;
    audio.playPickup();
    addFloatText(state, near.target.x, near.target.y - 24, `采得 ${near.target.name}`, '#3f8458', true);
    spawnParticles(state, near.target.x, near.target.y, 8, { color: '#6ba876', speed: 70, size: 3, life: 0.45, shape: 'leaf' });
    ui.showToast(`采得【${near.target.name}】（行囊草药 ${p.herbs} 株）`);
    ui.update();
  } else if (near.kind === 'chest') {
    near.target.opened = true;
    const r = near.target.reward;
    if (r.silver) p.silver += r.silver;
    if (r.darts) p.darts += r.darts;
    if (r.caltrops) p.caltrops += r.caltrops;
    if (r.maxQi) {
      p.maxQi += r.maxQi;
      p.qi = p.maxQi;
    }
    if (r.maxHp) {
      p.maxHp += r.maxHp;
      p.hp = p.maxHp;
    }
    if (r.gourd) p.gourdCharges = Math.min(p.maxGourd, p.gourdCharges + r.gourd);
    audio.playPickup();
    addFloatText(state, near.target.x, near.target.y - 30, '开启宝箱！', '#c58f24', true);
    ui.showToast(r.msg);
    ui.update();
  }
}

function showEndOverlay(victory) {
  const overlay = document.getElementById('end-overlay');
  const title = document.getElementById('end-title');
  const desc = document.getElementById('end-desc');
  const btnCont = document.getElementById('btn-continue');
  const btnRespawn = document.getElementById('btn-respawn');
  overlay.classList.remove('hidden');

  if (victory) {
    title.textContent = '斩魁定渡 · 名震青溪';
    desc.textContent = `赤沙寨主雷震天伏诛！此行共击退贼寇 ${state.player.kills} 人、怀揣银两 ${state.player.silver} 两。青溪渡自此风平浪静，少侠亦可继续自由游历。`;
    btnCont.classList.remove('hidden');
    btnRespawn.textContent = '重新开局';
  } else {
    title.textContent = '力竭重伤';
    desc.textContent = '被赤沙贼众重创，幸得乡邻救回酒肆调养。重整行装，再出江湖！';
    btnCont.classList.add('hidden');
    btnRespawn.textContent = '在青溪酒肆醒来';
  }
}

function respawnAtTown(fullReset = false) {
  document.getElementById('end-overlay').classList.add('hidden');
  if (fullReset) {
    state.player = createInitialPlayer();
    state.enemies = createInitialEnemies();
    state.herbs = createInitialHerbs();
    state.chests = createInitialChests();
    state.escort = null;
    state.quests = { herbQuestDone: false, escortDone: false, bossDefeated: false };
    ui.showSlotHint(0);
  } else {
    const p = state.player;
    p.alive = true;
    p.x = 560;
    p.y = 975;
    p.hp = p.maxHp;
    p.qi = p.maxQi;
    p.gourdCharges = p.maxGourd;
    p.invulnTimer = 1.2;
  }
  state.projectiles = [];
  state.slashes = [];
  ui.update();
}

function bindInputs() {
  const getMoveVec = () => ({
    mx: (input.keys.has('KeyD') || input.keys.has('ArrowRight') ? 1 : 0) - (input.keys.has('KeyA') || input.keys.has('ArrowLeft') ? 1 : 0),
    my: (input.keys.has('KeyS') || input.keys.has('ArrowDown') ? 1 : 0) - (input.keys.has('KeyW') || input.keys.has('ArrowUp') ? 1 : 0),
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      ui.closeDialogue();
      document.getElementById('help-modal').classList.add('hidden');
      return;
    }
    if (!state.started) return;
    audio.unlock();
    input.keys.add(e.code);

    if (!state.dialogueOpen) {
      if (e.code === 'Digit1') {
        ui.showSlotHint(1);
        castSkill(state, audio, 1);
      } else if (e.code === 'Digit2') {
        ui.showSlotHint(2);
        castSkill(state, audio, 2);
      } else if (e.code === 'Digit3' || e.code === 'Space') {
        if (e.code === 'Space') e.preventDefault();
        ui.showSlotHint(3);
        const { mx, my } = getMoveVec();
        triggerDash(state, audio, mx, my);
      } else if (e.code === 'Digit4' || e.code === 'KeyQ') {
        ui.showSlotHint(4);
        castSkill(state, audio, 4);
      } else if (e.code === 'Digit5' || e.code === 'KeyR') {
        ui.showSlotHint(5);
        castSkill(state, audio, 5);
      }
    }

    if (e.code === 'KeyE' || e.code === 'KeyF') {
      handleInteract();
    } else if (e.code === 'KeyT') {
      cycleWeather();
    } else if (e.code === 'KeyM') {
      const muted = audio.toggleMute();
      document.getElementById('btn-bgm').textContent = muted ? '乐关' : '乐开';
    } else if (e.code === 'KeyH') {
      document.getElementById('help-modal').classList.toggle('hidden');
    }
  });

  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    state.mouseScreen.x = e.clientX;
    state.mouseScreen.y = e.clientY;
  });

  canvas.addEventListener('mousedown', (e) => {
    if (!state.started || state.dialogueOpen) return;
    audio.unlock();
    if (e.button === 0) {
      input.mouseDown = true;
      ui.showSlotHint(0);
      castSkill(state, audio, 0);
    } else if (e.button === 2) {
      ui.showSlotHint(3);
      const { mx, my } = getMoveVec();
      triggerDash(state, audio, mx, my);
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  document.getElementById('btn-start-game').addEventListener('click', () => {
    audio.unlock();
    audio.playRegionChime();
    audio.setRegionMusic(state.currentRegionId);
    state.started = true;
    document.getElementById('title-overlay').classList.add('hidden');
    ui.showRegionBanner(getRegionAt(state.player.x, state.player.y));
    ui.showToast('左键普攻连斩 · 按 1~5 直接放技能 · 过东边石拱桥即遇敌！');
  });

  document.getElementById('btn-respawn').addEventListener('click', () => respawnAtTown(state.quests.bossDefeated));
  document.getElementById('btn-continue').addEventListener('click', () => {
    document.getElementById('end-overlay').classList.add('hidden');
  });
}

let lastTime = performance.now();

function frame(now) {
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const timeSec = now * 0.001;

  state.mouseWorld.x = state.camera.x - canvas.width * 0.5 + state.mouseScreen.x;
  state.mouseWorld.y = state.camera.y - canvas.height * 0.5 + state.mouseScreen.y;

  if (state.hitstop > 0) {
    state.hitstop -= rawDt;
  } else if (state.started) {
    updateCombatAndWorld(state, audio, rawDt, input);

    // 帧率无关指数平滑跟随（丝滑零拉扯）
    const lookX = (state.mouseScreen.x - canvas.width * 0.5) * 0.065;
    const lookY = (state.mouseScreen.y - canvas.height * 0.5) * 0.065;
    const targetCamX = Math.max(canvas.width * 0.5, Math.min(WORLD_W - canvas.width * 0.5, state.player.x + lookX));
    const targetCamY = Math.max(canvas.height * 0.5, Math.min(WORLD_H - canvas.height * 0.5, state.player.y + lookY));
    const camFollow = 1 - Math.exp(-9.5 * rawDt);
    state.camera.x += (targetCamX - state.camera.x) * camFollow;
    state.camera.y += (targetCamY - state.camera.y) * camFollow;

    const reg = getRegionAt(state.player.x, state.player.y);
    if (reg.id !== state.currentRegionId) {
      state.currentRegionId = reg.id;
      ui.showRegionBanner(reg);
      audio.playRegionChime();
      audio.setRegionMusic(reg.id);
    }

    const near = state.dialogueOpen ? null : findNearestInteractable();
    ui.setInteractPrompt(near ? near.label : null);
  } else {
    // 开场背景镜头缓缓掠过青溪酒肆与青溪渡石桥
    state.camera.x = 1040 + Math.sin(timeSec * 0.22) * 280;
    state.camera.y = 975 + Math.cos(timeSec * 0.18) * 85;
  }

  if (state.weather === 'autumn' && Math.random() < 0.14) {
    state.particles.push({
      x: state.camera.x - canvas.width * 0.5 + Math.random() * canvas.width,
      y: state.camera.y - canvas.height * 0.5 - 10,
      vx: -24 - Math.random() * 25,
      vy: 26 + Math.random() * 24,
      size: 4 + Math.random() * 2.5,
      color: Math.random() > 0.4 ? '#c98e3b' : '#b24b28',
      shape: 'leaf',
      rot: Math.random() * Math.PI,
      vrot: (Math.random() - 0.5) * 3,
      life: 4.5,
      maxLife: 4.5,
    });
  }

  if (state.camera.shake > 0) state.camera.shake = Math.max(0, state.camera.shake - rawDt * 3.2);

  renderer.render(state, timeSec);
  ui.update();
  requestAnimationFrame(frame);
}

async function boot() {
  await assets.loadAll();
  renderer = new WuxiaRenderer(canvas, minimapCanvas, assets);
  ui = new WuxiaUI(state, audio, {
    onCycleWeather: cycleWeather,
    onStartEscort: startEscortMission,
    onCastSlot: (idx) => {
      if (!state.started || state.dialogueOpen) return;
      audio.unlock();
      ui.showSlotHint(idx);
      const mx = (input.keys.has('KeyD') ? 1 : 0) - (input.keys.has('KeyA') ? 1 : 0);
      const my = (input.keys.has('KeyS') ? 1 : 0) - (input.keys.has('KeyW') ? 1 : 0);
      castSkill(state, audio, idx, mx, my);
    },
  });
  state.showToast = (m) => ui.showToast(m);
  state.onBossDefeated = () => {
    audio.playLearn();
    showEndOverlay(true);
  };
  state.onPlayerDefeated = () => showEndOverlay(false);

  bindInputs();
  requestAnimationFrame(frame);
}

boot();
