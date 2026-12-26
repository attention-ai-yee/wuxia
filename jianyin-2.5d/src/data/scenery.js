import { FISH_SPOTS } from './fishing.js';

// 建筑高度按切图中的门比换算，和 PROP_RULE 的标尺一起改。
export const SCENERY = {
  temple: ['b_temple', 8.7],
  tao: ['b_tao', 8.5],
  tent: ['p_tent', 2.84],
  tower: ['p_watchtower', 6.35],
  weapons: ['p_weapon_rack', 2.36],
  cage: ['p_cage', 2.26],
  incense: ['p_incense', 1.48],
  lampstone: ['p_stone_lantern', 1.72],
  stele: ['p_stele', 2.88],
  ruin: ['p_ruin_wall', 1.64],
  pavilion: ['p_pavilion', 4.72],
  hay: ['p_hay', 1.87],
  angling: ['p_fishing_spot', 1.25],
  pagoda: ['p_pagoda', 3.58],
  stone: ['p_wudao_stone', 1.14],
  flag: ['p_camp_flag', 3.04, .48],
};

// 旗杆在切图的左部，横向翻转后也要对准影子和碰撞圆心。
export const FLAG_SHIFT = .245;
// 四柱牌坊的柱心、寨门的净空均按透明区域量取，影子和碰撞共用。
export const ARCH_POSTS = [-.369, -.19, .195, .37];
export const FORT_OPENING = [.47, .69];
export const SMALL_PROP = {
  stele: .63, pagoda: .71, lampstone: .37, incense: .53, stone: .76, flag: .21,
};

// 不在主路中央摆高物，留出绕到营地背后和贴近守关人的位置。
const detail = {
  town: [
    ['weapons', 17.6, -6.8], ['hay', -12.8, 26.65], ['hay', -43.5, -18.7, -1],
    ['incense', -44.6, 27.4], ['lampstone', -48.2, 26.7],
  ],
  grove: [
    ['tent', -36.1, 53.4], ['weapons', -44.7, 58.7], ['flag', -38.9, 57.2],
    ['ruin', 33.4, 50.5], ['incense', 40.8, 53], ['stele', -42.1, 1.1],
  ],
  valley: [
    ['cage', 82.7, -13.9], ['tent', 79.3, -14.5], ['ruin', 74.6, 16.4],
    ['incense', 81.5, 19], ['hay', -21, -11],
  ],
  fort: [
    ['tower', 9.8, -8], ['flag', 26.7, -7.6], ['weapons', 8.6, -2.4],
    ['tent', -24.2, -7.6], ['tower', 83.4, -19], ['cage', 76.6, -18.4],
    ['flag', 79.6, -20.1], ['ruin', 75.3, 6.7], ['hay', 56.7, 20.7],
  ],
  temple: [
    ['incense', 0, -14.9], ['lampstone', -5.1, -14], ['lampstone', 5.1, -14],
    ['weapons', -13.7, -13.6], ['stele', -75.5, -17.1], ['incense', -68, -12.6],
    ['lampstone', -61.3, -8.5], ['lampstone', 15.3, 49.4],
    ['tent', -69, 16.3], ['flag', -98.8, -19], ['cage', -101.8, -18.4],
  ],
  wudang: [
    ['incense', 15.1, -14.8], ['lampstone', 23.2, -14.2], ['lampstone', 12.7, -14.2],
    ['weapons', 70.8, 16.8], ['stele', 77.9, 13.2], ['tent', 63.8, -2.35],
    ['flag', 73.6, 37.1], ['pavilion', 54.9, 35.6], ['stone', 102, 24.3],
  ],
  snow: [
    ['flag', 13.1, -20.1], ['flag', 26.9, -20.1, -1], ['weapons', 32.9, 11.1],
    ['ruin', 76.1, 10.3], ['stele', 83.6, 11.2], ['tower', 78.8, -18.3],
    ['tent', 97.2, 36.4], ['cage', 101.2, 37.1], ['hay', 59, 24.6],
  ],
};

export function furnish(m) {
  for (const [kind, x, z, f = 1] of detail[m.id]) {
    const tint = m.snow ? [.84, .88, .97, 0] : undefined;
    m.add(kind, x, z, { f, tint });
    if (kind === 'lampstone') m.lamp(x, z, 2.6, .34);
  }
  // 鱼篓落在提示圈外，竿尖朝着水面。
  for (const spot of FISH_SPOTS) if (spot.map === m.id) {
    const f = spot.face ?? 1;
    m.add('angling', spot.x - f * .96, spot.z - .18, { f });
  }
  return m;
}
