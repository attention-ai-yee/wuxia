// 鼠标移到技能栏：朝向不动，左键放招，右键平时换招、交手时格挡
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
  check(said.some(s => s.includes('铺垫')) && said.some(s => s.includes('左键施展')), '悬停没有显示说明'); check(said.every(s => !/undefined|NaN/.test(s)), '说明里有 undefined');
  for (const s of hud.hotbar.spots) { const d = hud.hotbar.info(g, s); check(d.title && !/undefined|NaN/.test(JSON.stringify(d)), `${s.act} 的说明不完整`); }
  // 左键放招，不带出普攻
  const [l] = click(0, spot(0)); steps(1); check(p.cds.saotang > 0 && !l && g.want?.k !== 'atk', '左键点图标没有施展，或带出了普攻'); steps(90);
  // 平时右键换招
  const [, r] = click(2, spot(1)); check(ui.kind === 'arts' && !r, '平时右键点图标没有打开武学'); ui.close();
  // 交手时右键仍是格挡
  const f = makeFoe('thug', p.x - 2, p.z, 1, { hp: 1e6, maxHp: 1e6, poise: 1e6, poiseV: 1e6, stun: 9, aggro: true }); g.foes = [f]; g.place(f, f.x, f.z); steps(2);
  const [, guard] = click(2, spot(1)); check(guard && !ui.win, '交手时右键点图标没有格挡');
  // 能收尾的图标：点了自动对准背后的人
  p.act = null; p.cds = {}; p.qi = 90; f.mark = { k: 'off', t: 4, life: 4, tick: 9 }; click(0, spot(2)); for (let i = 0; i < 40; i++) { g.freeze = 0; steps(1); } check(f.hp < 1e6, '点收尾图标没有对准敌人');
  // 侧键收尾
  steps(60); p.act = null; p.cds = {}; p.qi = 90; f.x = p.x - 2; f.z = p.z; f.stun = 9; f.mark = { k: 'off', t: 4, life: 4, tick: 9 }; click(3, q); steps(3); check(p.cds.tieshan > 0, '鼠标侧键不能收尾');
  g.mouse.l = g.mouse.r = false; return bad;
}
