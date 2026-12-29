import { currentCase, walkFolk, townClock } from './folkLife.js';
// 青溪镇日常：按时段换位、头顶短对话、茶摊与杂货摊交互
import { TOWN_FOLK, TOWN_CHATS, TOWN_STALLS, TOWN_DUMMY, TEA_HEAL, townPeriod } from '../data/town.js';

/** 判断位置是否落在桥头、石阶或固定人物/摊位近旁，路人不得站入 */
export function townForbidden(map, npcs, x, z) {
  for (const d of map.decks || []) {
    const L = d.len / 2 + 3.6, W = d.wid / 2 + 1.4;
    const [a, b] = d.axis === 'x' ? [x - d.c[0], z - d.c[1]] : [z - d.c[1], x - d.c[0]];
    if (Math.abs(a) < L && Math.abs(b) < W) return true;
  }
  for (const s of map.stairs || []) {
    if (Math.abs(x - s.x) < s.wid / 2 + 1.2 && z > s.z0 - 1.6 && z < s.z1 + 1.6) return true;
  }
  for (const n of npcs) {
    if (n.talk && Math.hypot(x - n.x, z - n.z) < 2.4) return true;
  }
  for (const st of TOWN_STALLS) {
    if (Math.hypot(x - st.x, z - st.z) < 2.1) return true;
  }
  return false;
}

/** 在青溪镇镖局院里放一个试招木桩 */
export function spawnDummy(g) {
  if (g.map?.id !== 'town' || g.guide?.active) return;
  if (g.foes.some(f => f.dummy)) return;
  const d = {
    id: 90001, kind: 'dummy', dummy: true, spare: true, asleep: true, aggro: false,
    name: TOWN_DUMMY.name, x: TOWN_DUMMY.x, z: TOWN_DUMMY.z, hx0: TOWN_DUMMY.x, hz0: TOWN_DUMMY.z,
    maxHp: 999999, hp: 999999, atkV: 0, rad: .48, poise: 60, poiseV: 60,
    face: -1, dir: 'side', dist: 0, pose: 'idle', cds: {}, kx: 0, kz: 0, xp: 0, silver: 0, moves: [],
  };
  g.place(d, d.x, d.z);
  g.foes.push(d);
}

/** 进入青溪镇时挂载路人与日常状态 */
export function enterTown(g) {
  if (g.map.id !== 'town') { g.town = null; return; }
  const per = townPeriod(townClock(g.save));
  // 固定的主线和商店人物不参加轮班。
  g.npcs = g.npcs.filter(n => n.talk);
  const c=currentCase(g.save);
  const folk = TOWN_FOLK.map((f, i) => {
    const [hx,hz]=f.spots[per.id];
    const n = {
      id: 'walker', folkId: f.id, sheet: f.sprite, name: f.name, dye: f.dye,
      talk:null, index:i, x:hx, z:hz, hx0:hx, hz0:hz,
      face: i % 2 ? 1 : -1, dir: 'side', dist: 0, pose: 'idle',
      rad:.4, chat:null,
    };
    walkFolk(g,n,i,0,c);
    return n;
  });
  g.npcs.push(...folk);
  spawnDummy(g);
  g.town = { period: per.id, teaDone: false, chatCd: 2.5, chatIdx: 0 };
}

/** 每帧更新：时段换位、安全走动边界与路人头顶对话 */
export function stepTown(g, dt) {
  if (g.map.id !== 'town' || !g.town) return;
  if (!g.guide?.active && !g.quests?.duel && !g.foes.some(f => f.dummy) && Math.hypot(g.player.x - TOWN_DUMMY.x, g.player.z - TOWN_DUMMY.z) < 22) spawnDummy(g);
  const per = townPeriod(townClock(g.save));
  const folk = g.npcs.filter(n => n.folkId);
  if (per.id!==g.town.period) {
    g.town.period=per.id;
    g.town.reply=null;
    for(const n of folk) n.chat=null;
  }
  const c=currentCase(g.save);
  for (const n of folk) {
    if(n.chat && (n.chat.t+=dt)>=3.6)n.chat=null;
    const passing=townForbidden(g.map,g.npcs,n.x,n.z);
    walkFolk(g,n,n.index,dt,c,passing);
  }
  const r = g.town.reply;
  if(r && (r.a.errand || r.b.errand)) {
    g.town.reply=null;
    return;
  }
  if (r && (r.t -= dt) <= 0) {
    r.b.face = r.a.x >= r.b.x ? 1 : -1;
    r.b.chat = { s: r.s, t: 0 };
    g.town.reply = null;
  }

  g.town.chatCd -= dt;
  if (g.town.chatCd <= 0) {
    g.town.chatCd = 6.5 + Math.random() * 4;
    triggerChat(g, folk, per.id);
  }
}

/** 挑一对靠得近的路人说一两句头顶闲聊 */
export function triggerChat(g, folk, periodId) {
  const idle = folk.filter(n => !n.chat && !n.errand && n.pose==='idle');
  const pairs = [];
  for (let i = 0; i < idle.length; i++) {
    for (let j = i + 1; j < idle.length; j++) {
      const d = Math.hypot(idle[i].x - idle[j].x, idle[i].z - idle[j].z);
      if (d >= 1.1 && d <= 7.5) pairs.push([idle[i], idle[j]]);
    }
  }
  if (!pairs.length) return false;
  const [a, b] = pairs[g.town.chatIdx % pairs.length];
  const lines = TOWN_CHATS[periodId] || TOWN_CHATS.morning;
  const [first, reply] = lines[g.town.chatIdx % lines.length];
  g.town.chatIdx++;
  a.face = b.x >= a.x ? 1 : -1;
  b.face = a.x >= b.x ? 1 : -1;
  a.chat = { s: first, t: 0 };
  // 回话记在镇子自己身上，不进招式的延时队列，免得清空招式时把话也吞了
  g.town.reply = { t: 1.6, a, b, s: reply };
  return true;
}

/** 镇外原有的漫步人物仍在出生点附近活动。 */
export function pickWalkTarget(n) {
  n.tx=n.hx0+(Math.random()-.5)*n.roam*2;
  n.tz=n.hz0+(Math.random()-.5)*3;
}

/** 检测玩家附近的可交互摊子 */
export function testTownStalls(g, test) {
  if (g.map.id !== 'town') return;
  for (const st of TOWN_STALLS) {
    const label = st.id === 'tea' && g.town?.teaDone ? '茶摊歇脚' : st.label;
    test('stall', st, .3, label);
  }
}

/** 玩家与茶摊或杂货摊交互 */
export function useTownStall(g, st) {
  if (st.id === 'tea') {
    if (!g.town) return;
    if (g.town.teaDone) {
      g.toast('这趟茶已喝过，歇脚便好');
      return;
    }
    g.town.teaDone = true;
    const p = g.player, add = Math.max(TEA_HEAL.min, Math.round(g.stats.maxQi * TEA_HEAL.ratio));
    const before = p.qi;
    p.qi = Math.min(g.stats.maxQi, p.qi + add);
    const got = Math.round(p.qi - before);
    g.audio.play('heal', p);
    g.text(p.x, p.gy + 2.6, p.z, got > 0 ? `茶香入喉 内力 +${got}` : '茶香入喉', { c: '#9fe6d2' });
    g.toast(got > 0 ? `在茶摊喝了碗热茶，内力 +${got}` : '在茶摊喝了碗热茶');
    return;
  }
  if (st.id === 'grocer') {
    g.audio.play('click');
    g.ui.grocerShop();
  }
}
