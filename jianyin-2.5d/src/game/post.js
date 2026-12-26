// 驿站：走近就打通，找驿夫选去处
import { POST } from '../data/post.js';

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
export function ride(g, id) {
  if (postBlock(g, id)) return;
  const [x, z] = POST.at[id]; g.audio.play('coins'); g.travel(id, [x + .4, z + 1.6]);
}
export function drawPost(g) {
  const at = POST.at[g.map.id]; if (!at) return; const v = g.view, x = at[0] - POST.horse, z = at[1] - .5, y = v.ground(x, z);
  v.sprite('p_packhorse', { x, y, ground: y, z, w: POST.horseWidth, h: POST.horseHeight, face: 1 });
}
