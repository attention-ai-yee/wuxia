// 鼠标移到技能栏：朝向不动；平时点图标换招，交手时照常普攻、格挡
export function barMouse({ J, begin, full, steps }) {
  const { game: g, ui, hud, makeFoe, view } = J(), bad = [], check = (v, m) => { if (!v) bad.push(m); };
  const send = (type, button, s) => document.getElementById('hud').dispatchEvent(new MouseEvent(type, { button, clientX: s.x, clientY: s.cy ?? s.y, bubbles: true, cancelable: true }));
  const click = (button, s) => { send('mousedown', button, s); const r = g.mouse.r, l = g.mouse.l; send('mouseup', button, s); return [l, r]; };
  begin(full({ map: 'fort', slots: ['saotang', 'dianxue', 'tieshan', null, null, null] }));
  const p = g.player; g.foes = []; g.place(p, -28, 1); g.near = null; steps(30); const draw = () => hud.draw(g, 1 / 60); draw();
  const spot = i => hud.hotbar.spots.find(s => s.act === 'art' && s.i === i), q = view.project(p.x + 5, p.gy + .6, p.z - 1); send('mousemove', 0, q); steps(10);
  const was = p.aim; check(Math.abs(was) < .6, '测试没有瞄向右边 ' + was); send('mousemove', 0, spot(1)); steps(20); check(Math.abs(p.aim - was) < .05, '鼠标移到技能栏，朝向跟着转了');
  // 悬停出说明
  const said = [], text = hud.text; hud.text = function (s, ...r) { said.push(String(s)); return text.call(this, s, ...r); }; for (let i = 0; i < 30; i++) draw(); hud.text = text;
  check(said.some(s => s.includes('铺垫')) && said.some(s => s.includes('点一下换招')), '悬停没有显示说明'); check(said.every(s => !/undefined|NaN/.test(s)), '说明里有 undefined');
  for (const s of hud.hotbar.spots) { const d = hud.hotbar.info(g, s); check(d.title && !/undefined|NaN/.test(JSON.stringify(d)), `${s.act} 的说明不完整`); }
  // 平时点图标只打开武学，不放招
  for (const b of [0, 2]) { const [l, r] = click(b, spot(1)); steps(1); check(ui.kind === 'arts' && !l && !r && !(p.cds.dianxue > 0), `平时用鼠标 ${b} 键点图标没有打开武学，或放了招`); ui.close(); }
  // 交手时点到图标上，照常是普攻和格挡，方向不变
  const f = makeFoe('thug', p.x - 2, p.z, 1, { hp: 1e6, maxHp: 1e6, poise: 1e6, poiseV: 1e6, stun: 9, aggro: true }); g.foes = [f]; g.place(f, f.x, f.z); steps(2);
  const [hit] = click(0, spot(1)), [, guard] = click(2, spot(1)); steps(1); check(hit && guard && !ui.win && !(p.cds.dianxue > 0), '交手时点到图标上，普攻或格挡没有生效');
  // 没领悟绝技时不露这一格，按键也不提示
  g.save.main = 3; draw(); const talk = g.toast; let told = 0; g.toast = () => told++; g.ult(); g.toast = talk; check(!hud.hotbar.spots.some(s => s.act === 'ult') && !told, '没领悟绝技时露出了绝技格或提示'); g.save.main = 17; draw();
  // 侧键收尾
  steps(60); p.act = null; p.cds = {}; p.qi = 90; f.x = p.x - 2; f.z = p.z; f.stun = 9; f.mark = { k: 'off', t: 4, life: 4, tick: 9 }; click(3, q); steps(3); check(p.cds.tieshan > 0, '鼠标侧键不能收尾');
  g.mouse.l = g.mouse.r = false; return bad;
}

/** 格挡看得出来：架势用专门的帧，挪步换帧，挨打时一沉；每种药材都有自己的图 */
export function guardStance({ J, begin, full, steps }) {
  const { game: g, A } = J(), bad = [], p0 = full({ map: 'town' }); begin(p0); const p = g.player; g.near = null; steps(5);
  g.mouse.r = true; steps(20); if (p.pose !== 'block') bad.push('按住格挡没有架势：' + p.pose);
  p.inv = 0; p.parry = 0; g.hurtPlayer(5, { x: p.x + Math.cos(p.aim) * 2, z: p.z + Math.sin(p.aim) * 2, poise: 0 }); steps(8); if (p.pose !== 'jolt') bad.push('挡下一击没有后沉：' + p.pose);
  steps(40); g.keys.add('KeyD'); steps(20); if (p.pose !== 'shuffle') bad.push('架着走没有挪步：' + p.pose); g.keys.clear(); g.mouse.r = false; steps(20); if (p.pose === 'block') bad.push('松开后还架着');
  for (const k of J().HERB_KINDS) if (!A.tex['herb_' + k]) bad.push('药材没有自己的图：' + k);
  return bad;
}
