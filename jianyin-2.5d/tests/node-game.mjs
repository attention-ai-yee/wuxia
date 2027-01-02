import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { A } from '../src/engine/assets.js';
import { View, measureProps } from '../src/engine/view.js';
import { terrainGrid } from '../src/engine/terrain.js';
import { FOV, G, rng, angDiff } from '../src/engine/common.js';
import { Fx, T } from '../src/engine/fx.js';
import { closerChoices } from '../src/game/combos.js';
import { Controls } from '../src/game/controls.js';
import { replaySamples } from './sample-stream.mjs';
import { Game, NEW } from '../src/game/game.js';
import { stepHorse } from '../src/game/escort.js';
import { makeFoe } from '../src/game/foe.js';
import { readSettings } from '../src/data/controls.js';
import { FOES } from '../src/data/foes.js';
import { TIERS } from '../src/data/gear.js';
import { SKILLS, INNER, RESO } from '../src/data/arts.js';
import { POST } from '../src/data/post.js';
import { makeMap, cover } from '../src/data/maps.js';
import * as RULES from '../src/data/rules.js';
import * as SUMMIT from '../src/data/summit.js';
import * as SCHOOL from '../src/data/schools.js';
import * as COMBOS from '../src/data/combos.js';
import * as story from '../src/data/story.js';
import * as scenes from '../src/data/scenes.js';
import * as LORE from '../src/data/heart_lore.js';
import * as REALM_DATA from '../src/data/realm.js';
import * as REALM_SYS from '../src/game/realm.js';
import { SIDE, TRACES } from '../src/data/side.js';
import { createTests } from './systems.js';

A.meta = JSON.parse(readFileSync(new URL('../assets/meta.json', import.meta.url), 'utf8'));
const layouts = new Map();

// 只复用同种子的地形和布局模板。每次进入都重置地图随机序列，重建所有可变对象。
function copyMap(id) {
  if (!layouts.has(id)) {
    const map = makeMap(id);
    const { height, rise, paint, r, ...data } = map;
    // 铺地和野外精英用同一条地图随机序列。只记录铺地消耗的部分，不生成纹理。
    const rolls = [];
    map.r = () => { const n = r(); rolls.push(n); return n; };
    paint({ fill: noop, rect: noop, path: noop, blob: noop });
    const painted = rolls.length;
    layouts.set(id, {
      grid: terrainGrid(map),
      copy() {
        let index = 0;
        return Object.assign(Object.create(Object.getPrototypeOf(map)), structuredClone(data), {
          height, rise,
          paint() { index = painted; },
          r() {
            if (index === rolls.length) rolls.push(r());
            return rolls[index++];
          },
        });
      },
    });
  }
  return layouts.get(id).copy();
}
const noop = () => {};

// 只构造投影与碰撞所需的数据，不创建 WebGL 上下文、画布、纹理或音频设备。
function logicView(effects) {
  const fx = Object.assign(Object.create(Fx.prototype), {
    random: rng(51621), list: [], n: 0, put: noop,
    ...(!effects && { spawn: noop, burst: noop, step: noop }),
  });
  return Object.assign(Object.create(View.prototype), {
    fx, w: 640, h: 360, focus: new THREE.Vector3(), zoom: 1, shake: 0, kx: 0, kz: 0,
    cam: new THREE.PerspectiveCamera(FOV, 640 / 360, 4, 90),
    top: { position: { set: noop }, updateMatrixWorld: noop },
    grade: { uInk: { value: 0 }, uHurt: { value: 0 } },
    load(map) {
      // 与 View.load 一致，同图复用地形，换图才重新布景。
      if (this.map?.id !== map.id || this.map.seed !== map.seed) {
        map.paint();
        measureProps(map);
      } else this.shake = 0;
      this.ter = layouts.get(map.id).grid;
      this.map = map;
      fx.list.length = 0;
    },
    begin(time) { G.uTime.value = time; fx.begin(); },
    lamp: noop, occlude: noop, contact: noop,
    sprite: noop,
  });
}

class LogicControls extends Controls {
  watch() {} // 不注册 DOM 事件，键位映射、按住、松开走正式输入逻辑。
}

function makeSession(name) {
  const view = logicView(name === '武学规范');
  const audio = { music: noop, ambient: noop, play: noop };
  const game = new Game(view, audio, copyMap);
  game.sounds = noop;
  const replay = replaySamples(name, game);
  game.drawWorld = function(dt) {
    replay?.(dt);
    if (this.escort) stepHorse(this.escort, dt);
    const p = this.player;
    p.gy = view.ground(p.x, p.z);
    for (const f of this.foes) if (!(f.alpha < .03) && !f.dummy) f.gy = view.ground(f.x, f.z);
  };
  const ui = game.ui = {
    set: readSettings(null), title: true, root: { dataset: {} },
    close() {
      game.controls.reset(!!this.win || !!this.dlg || game.paused);
      this.win = null;
      if (!this.dlg && !this.title) game.paused = false;
    },
    begin(save, slot) {
      this.close();
      this.title = false;
      game.start({ ...NEW(), ...save }, slot);
    },
    // 对话文字与选择都来自游戏。跳过打字动画，仍按关闭、完成、选择的顺序结算。
    dialogue(pages, choices, done) {
      if (!pages.length) throw new Error('对话没有正文');
      this.close();
      game.paused = true;
      this.dlg = { choices, done, remove: noop };
    },
    options() {
      const finish = () => {
        const { done } = this.dlg;
        this.dlg = null;
        game.paused = false;
        done?.();
      };
      while (this.dlg && !this.dlg.choices) finish();
      return (this.dlg?.choices || []).map(([label, pick]) => [label, () => { finish(); pick?.(); }]);
    },
    refreshHints: noop, scroll: noop, fade: noop,
  };
  game.controls = new LogicControls(game, ui);
  return {
    game, ui, view, NEW, rng, angDiff, closerChoices, makeFoe, makeMap, cover, FOES, TIERS, SKILLS, INNER, RESO,
    REALM: { ...REALM_DATA, ...REALM_SYS }, RULES, SCHOOL, SUMMIT, COMBOS, LORE, SIDE, TRACES, T, A, POST, DANGER: story.DANGER, STORY: { ...scenes, ...story },
  };
}

// 每项独立开局。战斗中的延时仍由 Game.update 推进，离场后清理待弹出的结算窗口。
export async function runLogic(name, inspect) {
  const random = Math.random, timer = globalThis.setTimeout;
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const pending = [], slots = new Map();
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: key => slots.get(key) ?? null,
      removeItem: key => slots.delete(key),
      setItem: (key, value) => slots.set(key, String(value)),
    } });
    globalThis.setTimeout = (...args) => {
      const handle = timer(...args);
      pending.push(handle);
      return handle;
    };
    const session = makeSession(name);
    const J = () => session;
    return await (inspect ? inspect(J) : createTests(J)[name]());
  } finally {
    for (const handle of pending) clearTimeout(handle);
    globalThis.setTimeout = timer;
    Math.random = random;
    if (saved) Object.defineProperty(globalThis, 'localStorage', saved);
    else delete globalThis.localStorage;
  }
}
