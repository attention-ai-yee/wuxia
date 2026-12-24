// 全快捷键直按瞬发自然战斗、敌方分离AI、暗器、轻功与实时护镖

import {
  resolveWorldCollision,
  ESCORT_WAYPOINTS,
  makeEnemy,
} from './world.js';

export const HOTBAR_DEFS = [
  {
    id: 'sword',
    keyLabel: '左键',
    name: '直剑',
    title: '左键（按住连斩）：青锋直剑三连斩，可劈落来箭',
    cd: 0.25,
    qiCost: 0,
  },
  {
    id: 'dart',
    keyLabel: '1',
    name: '飞镖',
    title: '按 1（可按住连发）：柳叶飞镖直射鼠标方向，专克弓手',
    cd: 0.22,
    qiCost: 3,
  },
  {
    id: 'sweep',
    keyLabel: '2',
    name: '横扫',
    title: '按 2 瞬发：墨锋横扫，消耗内息打出大范围干墨剑弧与强击退',
    cd: 1.35,
    qiCost: 24,
  },
  {
    id: 'dash',
    keyLabel: '3/右键',
    name: '轻功',
    title: '按 3 / 右键 / 空格 瞬发：掠影轻功瞬步闪避，带无敌帧',
    cd: 0.85,
    qiCost: 15,
  },
  {
    id: 'gourd',
    keyLabel: '4/Q',
    name: '酒葫芦',
    title: '按 4 / Q 瞬发：杏花酒葫芦即时饮酒回血回气',
    cd: 1.1,
    qiCost: 0,
  },
  {
    id: 'caltrop',
    keyLabel: '5/R',
    name: '铁蒺藜',
    title: '按 5 / R 瞬发：撒下铁蒺藜迟滞并扎伤追兵',
    cd: 0.75,
    qiCost: 0,
  },
];

export function createInitialPlayer() {
  return {
    x: 825,
    y: 1035,
    vx: 0,
    vy: 0,
    moveVx: 0,
    moveVy: 0,
    radius: 16,
    facing: 1,
    moveDir: 'side', // 'side' | 'front' | 'back'
    aimAngle: 0,
    hp: 120,
    maxHp: 120,
    qi: 100,
    maxQi: 100,
    speed: 225,
    sprintSpeed: 315,
    isSprinting: false,
    silver: 30,
    herbs: 0,
    darts: 18,
    gourdCharges: 3,
    maxGourd: 3,
    caltrops: 5,
    swordTier: 0,
    swordSkillUpgraded: false,
    lastCastSlot: -1,
    lastCastFlash: 0,
    cooldowns: [0, 0, 0, 0, 0, 0],
    bufferedSkill: -1,
    bufferTimer: 0,
    comboStep: 0,
    comboResetTimer: 0,
    swingDir: 1,
    attackAnim: 0,
    combatTimer: 0,
    dashTimer: 0,
    dashVx: 0,
    dashVy: 0,
    invulnTimer: 0,
    hurtTimer: 0,
    hitFlash: 0,
    strideDist: 0,
    stepDustTimer: 0,
    lean: 0,
    animTime: 0,
    isMoving: false,
    afterimages: [],
    kills: 0,
    alive: true,
  };
}

export function spawnParticles(state, x, y, count, opts = {}) {
  for (let i = 0; i < count; i++) {
    const ang = opts.angle !== undefined ? opts.angle + (Math.random() - 0.5) * (opts.spread || 1.2) : Math.random() * Math.PI * 2;
    const spd = (opts.speed || 90) * (0.45 + Math.random() * 0.85);
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - (opts.upward || 15),
      size: (opts.size || 3) * (0.7 + Math.random() * 0.6),
      color: opts.color || '#2a241f',
      shape: opts.shape || 'dot',
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 6,
      life: (opts.life || 0.4) * (0.7 + Math.random() * 0.5),
      maxLife: opts.life || 0.4,
    });
  }
}

export function addFloatText(state, x, y, text, color = '#241e18', big = false) {
  state.floatTexts.push({
    x: x + (Math.random() - 0.5) * 14,
    y,
    vy: -42,
    text,
    color,
    big,
    life: 0.95,
  });
}

export function triggerDash(state, audio, moveDx = 0, moveDy = 0) {
  const p = state.player;
  if (!p.alive || p.cooldowns[3] > 0 || p.dashTimer > 0) return false;
  if (p.qi < HOTBAR_DEFS[3].qiCost) {
    addFloatText(state, p.x, p.y - 78, '内息不足', '#2f7e7c');
    return false;
  }
  p.qi -= HOTBAR_DEFS[3].qiCost;
  p.cooldowns[3] = HOTBAR_DEFS[3].cd;
  p.lastCastSlot = 3;
  p.lastCastFlash = 0.22;
  // 轻功可立即取消攻击后摇（丝滑连段手感！）
  p.attackAnim = 0;
  const ang = Math.abs(moveDx) > 0.01 || Math.abs(moveDy) > 0.01 ? Math.atan2(moveDy, moveDx) : p.aimAngle;
  p.dashTimer = 0.19;
  p.invulnTimer = Math.max(p.invulnTimer, 0.3);
  p.dashVx = Math.cos(ang) * 580;
  p.dashVy = Math.sin(ang) * 580;
  if (Math.abs(Math.cos(ang)) > 0.15) p.facing = Math.cos(ang) >= 0 ? 1 : -1;
  p.moveDir = 'side';
  audio.playDash();
  spawnParticles(state, p.x, p.y - 6, 8, { color: '#7a705e', speed: 75, size: 3.5, life: 0.35, shape: 'leaf' });
  return true;
}

export function castSkill(state, audio, idx, moveDx = 0, moveDy = 0, allowBuffer = true) {
  const p = state.player;
  if (!p.alive) return false;
  const def = HOTBAR_DEFS[idx];
  if (!def) return false;
  if (p.cooldowns[idx] > 0) {
    // 输入缓冲：冷却即将结束前 0.15 秒内按键自动缓存，绝不吞操作！
    if (allowBuffer && p.cooldowns[idx] <= 0.15 && (idx === 0 || idx === 1 || idx === 2 || idx === 3)) {
      p.bufferedSkill = idx;
      p.bufferTimer = 0.16;
    }
    return false;
  }

  if (idx === 0) {
    p.cooldowns[0] = def.cd;
    p.lastCastSlot = 0;
    p.lastCastFlash = 0.2;
    p.attackAnim = 0.21;
    p.combatTimer = 2.6;
    p.swingDir = p.comboStep % 2 === 0 ? 1 : -1;
    p.comboStep = (p.comboStep + 1) % 3;
    p.comboResetTimer = 0.95;
    const isFinisher = p.comboStep === 0;
    const baseDmg = (p.swordTier === 2 ? 34 : p.swordTier === 1 ? 26 : 20) + (isFinisher ? 8 : 0);
    const radius = isFinisher ? 84 : 72;
    const span = isFinisher ? 2.15 : 1.75;

    // 柔和垫步前滑势头（不僵直）
    p.vx += Math.cos(p.aimAngle) * 165;
    p.vy += Math.sin(p.aimAngle) * 165;
    p.facing = Math.cos(p.aimAngle) >= 0 ? 1 : -1;
    p.moveDir = 'side';

    state.slashes.push({
      x: p.x,
      y: p.y,
      angle: p.aimAngle,
      radius,
      span,
      heavy: isFinisher,
      isEnemy: false,
      life: 0.17,
      maxLife: 0.17,
    });
    audio.playSwordSlash(p.comboStep);
    _applyMeleeHit(state, audio, p.x, p.y, p.aimAngle, radius + 12, span, baseDmg, isFinisher ? 240 : 145, isFinisher);
    return true;
  } else if (idx === 1) {
    if (p.darts <= 0) {
      addFloatText(state, p.x, p.y - 78, '飞镖已尽（回铁匠铺补充）', '#8b3228');
      return false;
    }
    if (p.qi < def.qiCost) {
      addFloatText(state, p.x, p.y - 78, '内息不足', '#2f7e7c');
      return false;
    }
    p.darts -= 1;
    p.qi -= def.qiCost;
    p.cooldowns[1] = def.cd;
    p.lastCastSlot = 1;
    p.lastCastFlash = 0.2;
    p.attackAnim = 0.13;
    p.combatTimer = 2.0;
    p.facing = Math.cos(p.aimAngle) >= 0 ? 1 : -1;
    p.moveDir = 'side';

    const dmg = p.swordTier >= 2 ? 26 : 20;
    state.projectiles.push({
      kind: 'dart',
      fromPlayer: true,
      x: p.x + Math.cos(p.aimAngle) * 22,
      y: p.y + Math.sin(p.aimAngle) * 22,
      vx: Math.cos(p.aimAngle) * 650,
      vy: Math.sin(p.aimAngle) * 650,
      angle: p.aimAngle,
      damage: dmg,
      life: 1.05,
    });
    audio.playDart();
    return true;
  } else if (idx === 2) {
    if (p.qi < def.qiCost) {
      addFloatText(state, p.x, p.y - 78, '内息不足', '#2f7e7c');
      return false;
    }
    p.qi -= def.qiCost;
    p.cooldowns[2] = def.cd;
    p.lastCastSlot = 2;
    p.lastCastFlash = 0.24;
    p.attackAnim = 0.24;
    p.combatTimer = 2.8;
    p.facing = Math.cos(p.aimAngle) >= 0 ? 1 : -1;
    p.moveDir = 'side';

    const upgraded = p.swordSkillUpgraded;
    const radius = upgraded ? 118 : 100;
    const span = upgraded ? 4.4 : 3.2;
    const dmg = (p.swordTier === 2 ? 50 : p.swordTier === 1 ? 42 : 34) + (upgraded ? 12 : 0);

    state.slashes.push({
      x: p.x,
      y: p.y,
      angle: p.aimAngle,
      radius,
      span,
      heavy: true,
      isEnemy: false,
      life: 0.25,
      maxLife: 0.25,
    });
    if (upgraded) {
      state.slashes.push({
        x: p.x,
        y: p.y,
        angle: p.aimAngle + Math.PI,
        radius: radius - 14,
        span: 3.1,
        heavy: true,
        isEnemy: false,
        life: 0.22,
        maxLife: 0.22,
      });
    }
    state.camera.shake = Math.max(state.camera.shake, 0.55);
    audio.playHeavySweep();
    spawnParticles(state, p.x, p.y - 10, 14, { color: '#2b251f', speed: 150, size: 3.6, life: 0.45, shape: 'leaf' });
    _applyMeleeHit(state, audio, p.x, p.y, p.aimAngle, radius + 16, upgraded ? Math.PI * 2 : span, dmg, 330, true);
    return true;
  } else if (idx === 3) {
    return triggerDash(state, audio, moveDx, moveDy);
  } else if (idx === 4) {
    if (p.gourdCharges <= 0) {
      addFloatText(state, p.x, p.y - 78, '酒葫芦空了（回酒肆/草庐添满）', '#8b3228');
      return false;
    }
    if (p.hp >= p.maxHp && p.qi >= p.maxQi) {
      addFloatText(state, p.x, p.y - 78, '气血充盈', '#4e7a56');
      return false;
    }
    p.gourdCharges -= 1;
    p.cooldowns[4] = def.cd;
    p.lastCastSlot = 4;
    p.lastCastFlash = 0.24;
    const healHp = Math.min(p.maxHp - p.hp, Math.round(p.maxHp * 0.48));
    const healQi = Math.min(p.maxQi - p.qi, 45);
    p.hp += healHp;
    p.qi += healQi;
    audio.playDrink();
    addFloatText(state, p.x, p.y - 82, `气血 +${healHp} 内息 +${healQi}`, '#397d54', true);
    spawnParticles(state, p.x, p.y - 28, 10, { color: '#5ca376', speed: 60, size: 3, life: 0.55 });
    return true;
  } else if (idx === 5) {
    if (p.caltrops <= 0) {
      addFloatText(state, p.x, p.y - 78, '铁蒺藜已用完（铁匠铺可补）', '#8b3228');
      return false;
    }
    p.caltrops -= 1;
    p.cooldowns[5] = def.cd;
    p.lastCastSlot = 5;
    p.lastCastFlash = 0.22;
    const tx = p.x + Math.cos(p.aimAngle) * 34;
    const ty = p.y + Math.sin(p.aimAngle) * 34;
    state.caltrops.push({ x: tx, y: ty, radius: 26, uses: 3, life: 28, hitCooldown: 0 });
    audio.playHit(false);
    addFloatText(state, tx, ty - 20, '布下铁蒺藜', '#4d4337');
    return true;
  }
  return false;
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function _applyMeleeHit(state, audio, ox, oy, aimAng, range, span, damage, knockback, heavy) {
  let hitAny = false;

  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const pr = state.projectiles[i];
    if (pr.fromPlayer) continue;
    const dx = pr.x - ox;
    const dy = pr.y - oy;
    if (Math.hypot(dx, dy) <= range + 14 && Math.abs(angleDiff(Math.atan2(dy, dx), aimAng)) <= span * 0.65) {
      state.projectiles.splice(i, 1);
      audio.playParry();
      addFloatText(state, pr.x, pr.y - 36, '卸箭!', '#c98920', true);
      spawnParticles(state, pr.x, pr.y - 24, 9, { color: '#f3d478', speed: 140, size: 2.5, life: 0.3 });
    }
  }

  for (const e of state.enemies) {
    if (!e.alive) continue;
    const dx = e.x - ox;
    const dy = e.y - oy;
    if (Math.hypot(dx, dy) > range + e.radius) continue;
    const ang = Math.atan2(dy, dx);
    if (Math.abs(angleDiff(ang, aimAng)) > span * 0.56) continue;

    hitAny = true;
    const isCrit = Math.random() < (heavy ? 0.32 : 0.16);
    const finalDmg = Math.round(damage * (isCrit ? 1.35 : 1));
    damageEnemy(state, audio, e, finalDmg, ang, knockback, isCrit || heavy);
  }

  if (hitAny && heavy) {
    state.hitstop = 0.045;
    state.camera.shake = Math.max(state.camera.shake, 0.45);
  }
}

export function damageEnemy(state, audio, e, dmg, pushAngle, knockback, heavy) {
  if (!e.alive) return;
  e.hp -= dmg;
  e.hitFlash = 0.14;
  e.hurtTimer = heavy ? 0.24 : 0.14;
  e.vx += Math.cos(pushAngle) * knockback;
  e.vy += Math.sin(pushAngle) * knockback;
  if (e.state === 'idle' || e.state === 'patrol') {
    e.state = 'chase';
    e.alertTimer = 0.8;
  }
  audio.playHit(heavy);
  addFloatText(state, e.x, e.y - (e.kind === 'boss' ? 100 : 78), heavy ? `-${dmg}!` : `-${dmg}`, heavy ? '#b5281e' : '#261e18', heavy);
  spawnParticles(state, e.x, e.y - 34, heavy ? 11 : 6, { angle: pushAngle, spread: 1.1, color: '#b43026', speed: 130, size: 2.8, life: 0.32 });
  spawnParticles(state, e.x, e.y - 34, 4, { angle: pushAngle, spread: 1.4, color: '#f5dc82', speed: 150, size: 2.2, life: 0.22 });

  if (e.hp <= 0) {
    e.alive = false;
    e.state = 'dead';
    state.player.kills += 1;
    state.player.silver += e.silverDrop;
    audio.playPickup();
    addFloatText(state, e.x, e.y - 48, `银两 +${e.silverDrop}`, '#b07f24', e.kind === 'boss');
    spawnParticles(state, e.x, e.y - 24, 16, { color: '#3b332c', speed: 120, size: 4, life: 0.5, shape: 'leaf' });
    if (e.kind === 'boss') {
      state.quests.bossDefeated = true;
      state.onBossDefeated?.();
    }
  }
}

export function damagePlayer(state, audio, dmg, fromX, fromY) {
  const p = state.player;
  if (!p.alive || p.invulnTimer > 0) return;
  p.hp = Math.max(0, p.hp - dmg);
  p.invulnTimer = 0.55;
  p.hurtTimer = 0.22;
  p.hitFlash = 0.16;
  const ang = Math.atan2(p.y - fromY, p.x - fromX);
  p.vx += Math.cos(ang) * 190;
  p.vy += Math.sin(ang) * 190;
  state.camera.shake = Math.max(state.camera.shake, 0.5);
  audio.playHit(true);
  addFloatText(state, p.x, p.y - 82, `-${dmg}`, '#b8251d', true);
  spawnParticles(state, p.x, p.y - 34, 8, { angle: ang, color: '#b8251d', speed: 110, size: 2.8, life: 0.3 });

  if (p.hp <= 0) {
    p.alive = false;
    state.onPlayerDefeated?.();
  }
}

export function updateCombatAndWorld(state, audio, dt, input) {
  const p = state.player;

  for (let i = 0; i < p.cooldowns.length; i++) p.cooldowns[i] = Math.max(0, p.cooldowns[i] - dt);
  p.qi = Math.min(p.maxQi, p.qi + dt * (p.isMoving ? 10 : 16));
  if (p.comboResetTimer > 0) {
    p.comboResetTimer -= dt;
    if (p.comboResetTimer <= 0) p.comboStep = 0;
  }
  if (p.attackAnim > 0) p.attackAnim = Math.max(0, p.attackAnim - dt);
  if (p.combatTimer > 0) p.combatTimer = Math.max(0, p.combatTimer - dt);
  if (p.lastCastFlash > 0) p.lastCastFlash = Math.max(0, p.lastCastFlash - dt);
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.hurtTimer > 0) p.hurtTimer = Math.max(0, p.hurtTimer - dt);
  if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
  if (p.bufferTimer > 0) {
    p.bufferTimer -= dt;
    if (p.bufferTimer <= 0) p.bufferedSkill = -1;
  }

  for (let i = p.afterimages.length - 1; i >= 0; i--) {
    p.afterimages[i].alpha -= dt * 4.2;
    if (p.afterimages[i].alpha <= 0) p.afterimages.splice(i, 1);
  }

  if (p.alive && !state.dialogueOpen) {
    let mx = 0;
    let my = 0;
    if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) my -= 1;
    if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) my += 1;
    if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) mx -= 1;
    if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) mx += 1;
    const len = Math.hypot(mx, my);
    if (len > 0) {
      mx /= len;
      my /= len;
    }

    // Shift 疾行冲刺（极低内息消耗，切换 6 帧丝滑疾跑动画）
    const wantsSprint = (input.keys.has('ShiftLeft') || input.keys.has('ShiftRight')) && len > 0 && p.qi > 4;
    p.isSprinting = wantsSprint;
    if (wantsSprint) p.qi = Math.max(0, p.qi - dt * 11);

    // 丝滑阻尼加减速（告别僵硬瞬间启停！）
    const topSpeed = wantsSprint ? p.sprintSpeed : p.speed;
    const targetVx = mx * topSpeed;
    const targetVy = my * topSpeed;
    const accel = len > 0 ? 15.5 : 13.5;
    const blend = 1 - Math.exp(-accel * dt);
    p.moveVx += (targetVx - p.moveVx) * blend;
    p.moveVy += (targetVy - p.moveVy) * blend;
    const curSpd = Math.hypot(p.moveVx, p.moveVy);
    p.isMoving = curSpd > 16;

    // 瞄准角始终跟随鼠标，但平时行走朝向顺从移动方向（绝不倒着滑步或左右抖动！）
    p.aimAngle = Math.atan2(state.mouseWorld.y - (p.y - 42), state.mouseWorld.x - p.x);

    if (p.dashTimer <= 0 && p.attackAnim <= 0) {
      if (p.isMoving) {
        if (Math.abs(p.moveVx) > 18) {
          p.facing = p.moveVx > 0 ? 1 : -1;
        }
        // 上下走动自然切换背身/正面三四分步态，横向与斜向用 8 帧侧行/6 帧疾跑
        if (!wantsSprint && Math.abs(p.moveVy) > Math.abs(p.moveVx) * 1.25) {
          p.moveDir = p.moveVy > 0 ? 'front' : 'back';
        } else {
          p.moveDir = 'side';
        }
      } else if (p.combatTimer > 0) {
        // 交战待机时面向鼠标（带微小死区防抖）
        const dxAim = state.mouseWorld.x - p.x;
        if (Math.abs(dxAim) > 14) p.facing = dxAim >= 0 ? 1 : -1;
        p.moveDir = 'side';
      }
    }

    // 轻微身体前倾惯性（起跑/转向更有轻功身段）
    const targetLean = p.isMoving ? (p.moveVx / p.sprintSpeed) * 0.085 : 0;
    p.lean += (targetLean - p.lean) * (1 - Math.exp(-12 * dt));

    const prevX = p.x;
    const prevY = p.y;
    let stepX = p.x;
    let stepY = p.y;
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      stepX += p.dashVx * dt;
      stepY += p.dashVy * dt;
      if (Math.random() < 0.72) {
        p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, spriteKey: 'p_dash', alpha: 0.72 });
      }
    } else {
      stepX += (p.moveVx + p.vx) * dt;
      stepY += (p.moveVy + p.vy) * dt;
    }
    p.vx *= Math.pow(0.0008, dt);
    p.vy *= Math.pow(0.0008, dt);

    const pos = resolveWorldCollision(p, stepX, stepY);
    p.x = pos.x;
    p.y = pos.y;

    // 步幅驱动动画相位：走多少像素迈多少步，脚底严丝合缝零滑冰！
    const moved = Math.hypot(p.x - prevX, p.y - prevY);
    if (moved > 0.1) {
      p.strideDist += moved;
      p.animTime += dt;
      p.stepDustTimer -= dt;
      if (p.isSprinting && p.stepDustTimer <= 0) {
        p.stepDustTimer = 0.16;
        spawnParticles(state, p.x - p.facing * 8, p.y - 2, 2, { color: 'rgba(130,114,88,0.55)', speed: 35, size: 2.8, life: 0.28 });
      }
    }

    // 消费缓冲技能
    if (p.bufferedSkill >= 0 && p.cooldowns[p.bufferedSkill] <= 0) {
      const bIdx = p.bufferedSkill;
      p.bufferedSkill = -1;
      p.bufferTimer = 0;
      castSkill(state, audio, bIdx, mx, my, false);
    }

    // 按住即可持续连发：左键普攻连斩、按住 1 连发飞镖、按住 2 自动接横扫
    if (input.mouseDown) castSkill(state, audio, 0, mx, my, false);
    if (input.keys.has('Digit1')) castSkill(state, audio, 1, mx, my, false);
    if (input.keys.has('Digit2')) castSkill(state, audio, 2, mx, my, false);
  }

  for (let i = state.caltrops.length - 1; i >= 0; i--) {
    const trap = state.caltrops[i];
    trap.life -= dt;
    if (trap.hitCooldown > 0) trap.hitCooldown -= dt;
    if (trap.hitCooldown <= 0) {
      for (const e of state.enemies) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - trap.x, e.y - trap.y) < trap.radius + e.radius) {
          e.slowTimer = 2.6;
          damageEnemy(state, audio, e, 14, Math.atan2(e.y - trap.y, e.x - trap.x), 70, false);
          addFloatText(state, e.x, e.y - 60, '迟滞!', '#5d4d3a');
          trap.uses -= 1;
          trap.hitCooldown = 0.55;
          break;
        }
      }
    }
    if (trap.life <= 0 || trap.uses <= 0) state.caltrops.splice(i, 1);
  }

  if (state.escort && state.escort.active) {
    const cart = state.escort;
    const wp = ESCORT_WAYPOINTS[cart.wpIndex];
    if (wp) {
      if (Math.hypot(p.x - cart.x, p.y - cart.y) < 275) {
        const dx = wp.x - cart.x;
        const dy = wp.y - cart.y;
        const d = Math.hypot(dx, dy);
        if (d < 16) {
          cart.wpIndex += 1;
          if (cart.wpIndex === 3 && !cart.ambush1) {
            cart.ambush1 = true;
            state.enemies.push(makeEnemy('ambush_1', '劫镖山贼', 'bandit', 1865, 955));
            state.enemies.push(makeEnemy('ambush_2', '赤沙悍匪', 'raider', 1900, 1135));
            state.showToast?.('桥东竹影一动，劫镖山贼现身了！');
            audio.playAlert();
          } else if (cart.wpIndex === 5 && !cart.ambush2) {
            cart.ambush2 = true;
            state.enemies.push(makeEnemy('ambush_3', '竹林悍匪', 'raider', 2430, 1165));
            state.enemies.push(makeEnemy('ambush_4', '竹林暗弓', 'archer', 2530, 1245));
            state.showToast?.('听竹林中杀出伏兵，护住药镖车！');
            audio.playAlert();
          }
        } else {
          cart.x += (dx / d) * 78 * dt;
          cart.y += (dy / d) * 78 * dt;
        }
      }
      const segStart = cart.wpIndex === 0 ? { x: 1125, y: 955 } : ESCORT_WAYPOINTS[cart.wpIndex - 1];
      const segTotal = Math.max(1, Math.hypot(wp.x - segStart.x, wp.y - segStart.y));
      const segRem = Math.hypot(wp.x - cart.x, wp.y - cart.y);
      const frac = Math.max(0, Math.min(1, 1 - segRem / segTotal));
      cart.progress = Math.min(99, Math.round(((cart.wpIndex + frac) / ESCORT_WAYPOINTS.length) * 100));
    } else {
      cart.active = false;
      state.quests.escortDone = true;
      p.silver += 90;
      audio.playLearn();
      state.showToast?.('药镖安全送达回春谷！苏女医与镖局赏银 +90 两！');
    }
  }

  for (const e of state.enemies) {
    if (!e.alive) continue;
    e.animTime += dt;
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.hurtTimer > 0) e.hurtTimer = Math.max(0, e.hurtTimer - dt);
    if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
    if (e.alertTimer > 0) e.alertTimer = Math.max(0, e.alertTimer - dt);

    let target = p;
    let distToTarget = Math.hypot(p.x - e.x, p.y - e.y);
    if (state.escort && state.escort.active) {
      const dc = Math.hypot(state.escort.x - e.x, state.escort.y - e.y);
      if (dc < distToTarget * 0.85 && dc < 245) {
        target = state.escort;
        distToTarget = dc;
      }
    }

    const targetInSafeTown = target === p && p.x < 1185;
    const spdFactor = e.slowTimer > 0 ? 0.45 : 1;

    let nx = e.x + e.vx * dt;
    let ny = e.y + e.vy * dt;
    e.vx *= Math.pow(0.001, dt);
    e.vy *= Math.pow(0.001, dt);

    if (e.hurtTimer <= 0) {
      if (e.state === 'idle' || e.state === 'patrol') {
        if (!targetInSafeTown && distToTarget < e.detectRange && p.alive) {
          e.state = 'chase';
          e.alertTimer = 0.85;
          audio.playAlert();
          for (const ally of state.enemies) {
            if (ally.alive && ally !== e && (ally.state === 'idle' || ally.state === 'patrol')) {
              if (Math.hypot(ally.x - e.x, ally.y - e.y) < 175) {
                ally.state = 'chase';
                ally.alertTimer = 0.6;
              }
            }
          }
        } else {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            if (e.state === 'idle') {
              e.state = 'patrol';
              e.patrolAngle = Math.atan2(e.homeY - e.y, e.homeX - e.x) + (Math.random() - 0.5) * 2.2;
              e.stateTimer = 1.2 + Math.random() * 1.6;
            } else {
              e.state = 'idle';
              e.stateTimer = 1.0 + Math.random() * 1.5;
            }
          }
          if (e.state === 'patrol') {
            nx += Math.cos(e.patrolAngle) * (e.speed * 0.35) * dt;
            ny += Math.sin(e.patrolAngle) * (e.speed * 0.35) * dt;
            e.facing = Math.cos(e.patrolAngle) >= 0 ? 1 : -1;
          }
        }
      } else if (e.state === 'chase') {
        const distHome = Math.hypot(e.x - e.homeX, e.y - e.homeY);
        if (targetInSafeTown || !p.alive || (distToTarget > 480 && distHome > 520)) {
          e.state = 'patrol';
          e.patrolAngle = Math.atan2(e.homeY - e.y, e.homeX - e.x);
          e.stateTimer = 2.0;
        } else {
          const ang = Math.atan2(target.y - e.y, target.x - e.x);
          e.attackAngle = ang;
          e.facing = Math.cos(ang) >= 0 ? 1 : -1;
          if (distToTarget <= e.attackRange) {
            e.state = 'windup';
            e.attackType = e.kind === 'archer' ? 'arrow' : e.kind === 'boss' && Math.random() < 0.38 ? 'spin' : 'slash';
            e.stateTimer = e.kind === 'boss' ? 0.52 : e.kind === 'archer' ? 0.62 : 0.44;
          } else {
            nx += Math.cos(ang) * e.speed * spdFactor * dt;
            ny += Math.sin(ang) * e.speed * spdFactor * dt;
          }
        }
      } else if (e.state === 'windup') {
        e.stateTimer -= dt;
        if (e.stateTimer > 0.22) {
          e.attackAngle = Math.atan2(target.y - e.y, target.x - e.x);
          e.facing = Math.cos(e.attackAngle) >= 0 ? 1 : -1;
        }
        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.stateTimer = 0.22;
          _executeEnemyAttack(state, audio, e);
        }
      } else if (e.state === 'attack') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = e.kind === 'boss' ? 0.55 : e.kind === 'archer' ? 0.85 : 0.62;
        }
      } else if (e.state === 'recover') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.state = 'chase';
      }
    }

    if (nx < 1215 && e.homeX > 1250) nx = 1215;

    for (const other of state.enemies) {
      if (!other.alive || other === e) continue;
      const sx = nx - other.x;
      const sy = ny - other.y;
      const minSep = e.radius + other.radius + 10;
      const d2 = sx * sx + sy * sy;
      if (d2 < minSep * minSep && d2 > 0.001) {
        const d = Math.sqrt(d2);
        const push = (minSep - d) * 0.45;
        nx += (sx / d) * push;
        ny += (sy / d) * push;
      }
    }

    const pos = resolveWorldCollision(e, nx, ny);
    e.x = pos.x;
    e.y = pos.y;
  }

  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const pr = state.projectiles[i];
    pr.life -= dt;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;

    let hit = pr.life <= 0;
    if (!hit && pr.fromPlayer) {
      for (const e of state.enemies) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - pr.x, e.y - pr.y) < e.radius + 10) {
          damageEnemy(state, audio, e, pr.damage, pr.angle, 125, false);
          hit = true;
          break;
        }
      }
    } else if (!hit && !pr.fromPlayer) {
      if (Math.hypot(p.x - pr.x, p.y - pr.y) < p.radius + 10) {
        damagePlayer(state, audio, pr.damage, pr.x, pr.y);
        hit = true;
      }
    }
    if (hit) state.projectiles.splice(i, 1);
  }

  for (let i = state.slashes.length - 1; i >= 0; i--) {
    state.slashes[i].life -= dt;
    if (state.slashes[i].life <= 0) state.slashes.splice(i, 1);
  }
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.rot += pt.vrot * dt;
    pt.vx *= Math.pow(0.08, dt);
    pt.vy *= Math.pow(0.08, dt);
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.floatTexts.length - 1; i >= 0; i--) {
    const ft = state.floatTexts[i];
    ft.life -= dt;
    ft.y += ft.vy * dt;
    ft.vy *= 0.94;
    if (ft.life <= 0) state.floatTexts.splice(i, 1);
  }
}

function _executeEnemyAttack(state, audio, e) {
  if (e.attackType === 'arrow') {
    state.projectiles.push({
      kind: 'arrow',
      fromPlayer: false,
      x: e.x + Math.cos(e.attackAngle) * 16,
      y: e.y + Math.sin(e.attackAngle) * 16,
      vx: Math.cos(e.attackAngle) * 415,
      vy: Math.sin(e.attackAngle) * 415,
      angle: e.attackAngle,
      damage: e.damage,
      life: 1.25,
    });
    audio.playDart();
    return;
  }

  const isSpin = e.attackType === 'spin';
  const radius = e.kind === 'boss' ? (isSpin ? 108 : 90) : 64;
  const span = isSpin ? Math.PI * 2 : 1.7;

  e.vx += Math.cos(e.attackAngle) * (e.kind === 'boss' ? 235 : 140);
  e.vy += Math.sin(e.attackAngle) * (e.kind === 'boss' ? 235 : 140);

  state.slashes.push({
    x: e.x,
    y: e.y,
    angle: e.attackAngle,
    radius,
    span,
    heavy: e.kind === 'boss',
    isEnemy: true,
    life: 0.2,
    maxLife: 0.2,
  });
  audio.playSwordSlash(0);

  const p = state.player;
  if (Math.hypot(p.x - e.x, p.y - e.y) <= radius + p.radius) {
    const ang = Math.atan2(p.y - e.y, p.x - e.x);
    if (isSpin || Math.abs(angleDiff(ang, e.attackAngle)) <= span * 0.56) {
      damagePlayer(state, audio, isSpin ? e.damage + 6 : e.damage, e.x, e.y);
    }
  }

  if (state.escort && state.escort.active) {
    const cart = state.escort;
    if (Math.hypot(cart.x - e.x, cart.y - e.y) <= radius + 30) {
      cart.hp = Math.max(0, cart.hp - 16);
      addFloatText(state, cart.x, cart.y - 58, '镖车受损 -16', '#b83228');
      if (cart.hp <= 0) {
        cart.active = false;
        state.showToast?.('药镖车受损严重，可回青溪镇威远镖局重整再试！');
      }
    }
  }
}
