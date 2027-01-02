// 驿站：每张图一处，走到才打通；平时看舆图不能传送；在驿夫那里只能去打通过的
export function post({ J, begin, full, steps }) {
  const { game: g, ui, makeMap, POST } = J(), bad = [], check = (v, m) => { if (!v) bad.push(m); }, travel = g.travel;
  try {
    for (const id of Object.keys(POST.at)) {
      begin(full({ map: id, main: 17, posts: {} })); const [x, z] = POST.at[id], n = g.npcs.find(q => q.talk === 'post');
      check(n && Math.hypot(n.x - x, n.z - z) < .3, `${id} 的驿夫站不住脚`); check(g.walkable(x - POST.horse, z - .5), `${id} 的马站在水里或坡上`);
      check(makeMap(id).spawns.every(s => Math.hypot(s[1] - x, s[2] - z) > 5), `${id} 的驿站挨着敌人`);
      steps(2); check(!g.save.posts[id], `${id} 没走到就打通了`);
      g.foes = []; g.place(g.player, x + .4, z + 1.4); steps(3); check(g.save.posts[id], `${id} 走到了没有打通`); check(g.near?.t === 'npc' && g.near.o.talk === 'post', `${id} 走近不能和驿夫说话`);
    }
    begin(full({ map: 'town', main: 17, posts: { town: 1, grove: 1 } })); let went = null; g.travel = id => { went = id; };
    ui.atlas(); check([...ui.win.querySelectorAll('.pin')].every(b => b.getAttribute('aria-disabled') === 'true'), '平时看舆图还能传送');
    const say = id => { ui.win.querySelector(`[data-map="${id}"]`).click(); return ui.win?.querySelector('.atlas-say').textContent || ''; };
    check(say('grove').includes('驿夫') && went === null, '平时点舆图没有说要找驿夫'); ui.close();
    ui.atlas(true); const on = [...ui.win.querySelectorAll('.pin')].filter(b => b.getAttribute('aria-disabled') !== 'true').map(b => b.dataset.map); check(on.join() === 'grove', '驿站能去的地方不对 ' + on);
    check(say('fort').includes('还没走到过') && went === null, '点没到过的驿站没有说原因');
    ui.win.querySelector('[data-map="grove"]').click(); check(went === 'grove', '选了去处没有动身');
    // 按下时若改 transform，会冲掉靠它居中的按钮的位置，按钮从鼠标下挪走，点击落空
    for (const sheet of document.styleSheets) for (const r of sheet.cssRules) if (r.selectorText?.includes(':active') && r.style.transform) bad.push(`${r.selectorText} 按下时改了 transform`);
  } finally { g.travel = travel; ui.close(); }
  return bad;
}
