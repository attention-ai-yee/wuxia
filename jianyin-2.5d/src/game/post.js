// 驿站：走近就打通，找驿夫选去处
import { POST } from '../data/post.js';
import { UNLOCK } from '../data/story.js';

export const posted = (s, id) => !!s.posts?.[id];
/** 走到驿站跟前，记下这一处 */
export function stepPost(g) {
  const s = g.save, at = POST.at[g.map.id], p = g.player;
  if (!at || posted(s, g.map.id) || g.arena || g.guide.active || Math.hypot(p.x - at[0], p.z - at[1]) > POST.near) return;
  (s.posts ??= {})[g.map.id] = 1; const n = Object.keys(s.posts).length;
  g.toast(`${POST.name[g.map.id]}已打通${n > 1 ? '，各处驿站都能送你来这里' : '，再走到别处的驿站，就能两头来往'}`, 'gold'); g.audio.play('good'); g.persist(true);
}
/** 能不能从这里坐马去那里。返回不行的原因，行就返回空 */
export function postBlock(g, id) {
  if (id === g.map.id) return '身在此处';
  return posted(g.save, id) ? '' : '驿站还没走到过';
}
/** 舆图上点了去不了的地方，说给玩家听的原因。能去就返回空 */
export function atlasBlock(g, id, atPost) {
  if (id === g.map.id) return '你就在此处';
  if (g.save.main < UNLOCK[id]) return '后山有白衣剑谢孤鸿守着，胜过他才能过去';
  const first = posted(g.save, id) ? '' : `${POST.name[id]}还没走到过，要先步行去一趟`;
  if (!atPost) return first || '远行请到驿站，找驿夫送你过去';
  if (g.foes.some(f => f.aggro && !f.dead)) return '身边还有敌人，先脱身再上路';
  if (g.escort) return '正在护镖，走完这趟再上路';
  if (g.guide.active || g.arena || g.rematch) return '眼下有事在身，了结了再上路';
  return first;
}
export function ride(g, id) {
  if (postBlock(g, id)) return;
  const [x, z] = POST.at[id]; g.audio.play('coins'); g.travel(id, [x + .4, z + 1.6]);
}
export function drawPost(g) {
  const at = POST.at[g.map.id]; if (!at) return; const v = g.view, x = at[0] - POST.horse, z = at[1] - .5, y = v.ground(x, z);
  v.sprite('p_packhorse', { x, y, ground: y, z, w: POST.horseWidth, h: POST.horseHeight, face: 1 });
}
