// 全套原仓手绘连环画素材、26帧多向丝滑主角动画与无缝地表纹理加载器

const IMAGE_MANIFEST = {
  // 主角沈行舟 26 帧多向丝滑动画（8帧侧行 + 6帧疾奔 + 前后3/4步态 + 6帧武打）
  p_walk_0: './assets/sprites/p_walk_0.png',
  p_walk_1: './assets/sprites/p_walk_1.png',
  p_walk_2: './assets/sprites/p_walk_2.png',
  p_walk_3: './assets/sprites/p_walk_3.png',
  p_walk_4: './assets/sprites/p_walk_4.png',
  p_walk_5: './assets/sprites/p_walk_5.png',
  p_walk_6: './assets/sprites/p_walk_6.png',
  p_walk_7: './assets/sprites/p_walk_7.png',
  p_run_0: './assets/sprites/p_run_0.png',
  p_run_1: './assets/sprites/p_run_1.png',
  p_run_2: './assets/sprites/p_run_2.png',
  p_run_3: './assets/sprites/p_run_3.png',
  p_run_4: './assets/sprites/p_run_4.png',
  p_run_5: './assets/sprites/p_run_5.png',
  p_front_0: './assets/sprites/p_front_0.png',
  p_front_1: './assets/sprites/p_front_1.png',
  p_front_2: './assets/sprites/p_front_2.png',
  p_back_0: './assets/sprites/p_back_0.png',
  p_back_1: './assets/sprites/p_back_1.png',
  p_back_2: './assets/sprites/p_back_2.png',
  p_idle: './assets/sprites/p_idle.png',
  p_step: './assets/sprites/p_step.png',
  p_dash: './assets/sprites/p_dash.png',
  p_windup: './assets/sprites/p_windup.png',
  p_attack: './assets/sprites/p_attack.png',
  p_hurt: './assets/sprites/p_hurt.png',
  // 黑衣刀客 / 镖师 / 女医师 / 药镖车
  bandit_idle: './assets/sprites/bandit_idle.png',
  bandit_run: './assets/sprites/bandit_run.png',
  bandit_attack: './assets/sprites/bandit_attack.png',
  guard: './assets/sprites/guard.png',
  physician: './assets/sprites/physician.png',
  cart: './assets/sprites/cart.png',
  // 江湖众生 12 人
  npc_innkeeper: './assets/sprites/npc_innkeeper.png',
  npc_porter: './assets/sprites/npc_porter.png',
  npc_scholar: './assets/sprites/npc_scholar.png',
  npc_apothecary: './assets/sprites/npc_apothecary.png',
  boss_chief: './assets/sprites/boss_chief.png',
  bandit_scout: './assets/sprites/bandit_scout.png',
  npc_youth: './assets/sprites/npc_youth.png',
  bandit_raider: './assets/sprites/bandit_raider.png',
  npc_granny: './assets/sprites/npc_granny.png',
  npc_woman: './assets/sprites/npc_woman.png',
  npc_girl: './assets/sprites/npc_girl.png',
  npc_lady: './assets/sprites/npc_lady.png',
  // 手绘建筑与地标
  b_tavern: './assets/world/b_tavern.png',
  b_apothecary: './assets/world/b_apothecary.png',
  b_escort: './assets/world/b_escort.png',
  b_cottage: './assets/world/b_cottage.png',
  b_wine_street: './assets/world/b_wine_street.png',
  b_fort_gate: './assets/world/b_fort_gate.png',
  b_bridge: './assets/world/b_bridge.png',
  p_boat: './assets/world/p_boat.png',
  p_dock: './assets/world/p_dock.png',
  p_quay_wall: './assets/world/p_quay_wall.png',
  p_stone_rail: './assets/world/p_stone_rail.png',
  p_boat_lantern: './assets/world/p_boat_lantern.png',
  p_lion: './assets/world/p_lion.png',
  p_jars: './assets/world/p_jars.png',
  p_stall: './assets/world/p_stall.png',
  p_signpost: './assets/world/p_signpost.png',
  p_well: './assets/world/p_well.png',
  p_crates: './assets/world/p_crates.png',
  p_fence: './assets/world/p_fence.png',
  p_table: './assets/world/p_table.png',
  // 手绘植被山石与远山
  t_pine: './assets/world/t_pine.png',
  t_autumn: './assets/world/t_autumn.png',
  t_bamboo: './assets/world/t_bamboo.png',
  t_plum: './assets/world/t_plum.png',
  t_rock: './assets/world/t_rock.png',
  t_bush: './assets/world/t_bush.png',
  t_willow: './assets/world/t_willow.png',
  t_maple: './assets/world/t_maple.png',
  t_bamboo_dense: './assets/world/t_bamboo_dense.png',
  t_banyan: './assets/world/t_banyan.png',
  bg_hills: './assets/world/bg_hills.png',
  // 无缝手绘地表纹理
  tile_slabs: './assets/tiles/tile_slabs.jpg',
  tile_stone2: './assets/tiles/tile_stone2.jpg',
  tile_dirt: './assets/tiles/tile_dirt.jpg',
  tile_grass: './assets/tiles/tile_grass.jpg',
  tile_moss: './assets/tiles/tile_moss.jpg',
  tile_xuan: './assets/tiles/tile_xuan.jpg',
};

// 每帧精确躯干中心 anchorX（确保 8 帧步行与 6 帧疾跑头身稳如磐石、零左右跳动！）
export const FRAME_META = {
  p_walk_0: { anchorX: 0.517, fistX: 0.913, fistY: 0.471 },
  p_walk_1: { anchorX: 0.548, fistX: 0.992, fistY: 0.504 },
  p_walk_2: { anchorX: 0.625, fistX: 0.988, fistY: 0.512 },
  p_walk_3: { anchorX: 0.58, fistX: 0.975, fistY: 0.592 },
  p_walk_4: { anchorX: 0.527, fistX: 0.871, fistY: 0.454 },
  p_walk_5: { anchorX: 0.528, fistX: 0.984, fistY: 0.421 },
  p_walk_6: { anchorX: 0.64, fistX: 0.955, fistY: 0.588 },
  p_walk_7: { anchorX: 0.53, fistX: 0.992, fistY: 0.408 },
  p_run_0: { anchorX: 0.479, fistX: 0.803, fistY: 0.433 },
  p_run_1: { anchorX: 0.557, fistX: 0.992, fistY: 0.446 },
  p_run_2: { anchorX: 0.566, fistX: 0.992, fistY: 0.371 },
  p_run_3: { anchorX: 0.486, fistX: 0.824, fistY: 0.412 },
  p_run_4: { anchorX: 0.512, fistX: 0.992, fistY: 0.408 },
  p_run_5: { anchorX: 0.567, fistX: 0.993, fistY: 0.375 },
  p_front_0: { anchorX: 0.491, fistX: 0.974, fistY: 0.492 },
  p_front_1: { anchorX: 0.526, fistX: 0.99, fistY: 0.479 },
  p_front_2: { anchorX: 0.535, fistX: 0.99, fistY: 0.367 },
  p_back_0: { anchorX: 0.501, fistX: 0.987, fistY: 0.517 },
  p_back_1: { anchorX: 0.512, fistX: 0.99, fistY: 0.45 },
  p_back_2: { anchorX: 0.522, fistX: 0.978, fistY: 0.421 },
  p_idle: { anchorX: 0.482, fistX: 0.989, fistY: 0.529 },
  p_step: { anchorX: 0.465, fistX: 0.851, fistY: 0.525 },
  p_dash: { anchorX: 0.566, fistX: 0.897, fistY: 0.388 },
  p_windup: { anchorX: 0.387, fistX: 0.779, fistY: 0.142 },
  p_attack: { anchorX: 0.542, fistX: 0.996, fistY: 0.221 },
  p_hurt: { anchorX: 0.42, fistX: 0.851, fistY: 0.592 },
  bandit_idle: { anchorX: 0.61 },
  bandit_run: { anchorX: 0.54 },
  bandit_attack: { anchorX: 0.46 },
  boss_chief: { anchorX: 0.52 },
  bandit_raider: { anchorX: 0.5 },
};

export class AssetBank {
  constructor() {
    this.images = {};
  }

  async loadAll() {
    await Promise.all(
      Object.entries(IMAGE_MANIFEST).map(
        ([key, src]) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
              this.images[key] = img;
              resolve();
            };
            img.onerror = () => {
              this.images[key] = null;
              resolve();
            };
            img.src = src;
          })
      )
    );
  }

  get(key) {
    return this.images[key] || null;
  }
}

// 零 ctx.filter 卡顿的高性能锚点绘制（支持微小呼吸缩放与倾斜惯性）
export function drawSpriteAnchored(ctx, img, x, y, targetH, facing = 1, opts = {}) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return false;
  const scale = targetH / img.naturalHeight;
  const drawW = img.naturalWidth * scale;
  const drawH = targetH;
  const anchorX = opts.anchorX !== undefined ? opts.anchorX : 0.5;
  const footOffset = opts.footOffset !== undefined ? opts.footOffset : 3;

  ctx.save();
  ctx.translate(x, y);
  if (opts.bobY) ctx.translate(0, opts.bobY);
  if (opts.lean) ctx.transform(1, 0, opts.lean, 1, 0, 0);
  if (opts.scaleX || opts.scaleY) ctx.scale(opts.scaleX || 1, opts.scaleY || 1);
  if (facing < 0) ctx.scale(-1, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  ctx.drawImage(img, -drawW * anchorX, -drawH + footOffset, drawW, drawH);

  // 用轻量白光叠加替代高耗 ctx.filter，零 GPU 管线停顿
  if (opts.hitFlash > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(0.45, opts.hitFlash * 3);
    ctx.drawImage(img, -drawW * anchorX, -drawH + footOffset, drawW, drawH);
  }
  ctx.restore();
  return true;
}
