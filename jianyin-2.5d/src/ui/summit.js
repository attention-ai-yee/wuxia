import { JOINT, JOINT_LEVEL, CHALLENGE, TRIAL_BONUS } from '../data/summit.js';
import { SCHOOLS } from '../data/schools.js';
import { active, available, challenge, recordKey } from '../game/challenge.js';
import { jointLock } from '../game/joint.js';

const make = (tag, text, cls = '') => {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  return el;
};

export function challengeBar(g, list) {
  const a = g.arena, s = g.save;
  if (!available(s)) return;
  const box = list.after, hint = list.hint = make('p', '', 'dim trial-hint');
  box.classList.add('trial-controls');
  const buttons = new Map();
  for (const card of list) card.record = make('small', '');
  for (const [id, q] of Object.entries(CHALLENGE)) {
    const b = make('button', q.name, 'ghost');
    b.dataset.challenge = id;
    b.title = q.how;
    b.setAttribute('aria-label', q.name + '。' + q.how);
    b.onclick = () => { if (challenge(a, s, id)) render(id); };
    b.onmouseenter = b.onfocus = () => explain(id);
    b.onmouseleave = b.onblur = () => explain();
    buttons.set(id, b);
    box.append(b);
  }
  const score = make('small', '', 'trial-score');
  box.append(score);
  function explain(id) {
    hint.textContent = id ? CHALLENGE[id].name + '　' + CHALLENGE[id].how :
      '选一派试招，下台换回原来的内功。下方可叠加禁药、限时和护卫。每种组合单记战绩。';
  }
  function render(id) {
    const chosen = active(a);
    explain(id);
    for (const [key, b] of buttons) b.setAttribute('aria-pressed', String(chosen.includes(key)));
    for (const c of list) {
      const mark = s.arenaRecords[recordKey(c.id, a)];
      c.record.textContent = c.small + (mark ? ' · 最好 ' + mark + ' 阵' : '');
    }
    const n = chosen.reduce((sum, k) => sum + CHALLENGE[k].score, 0);
    score.textContent = n ? '过阵银两 +' + Math.round(n * TRIAL_BONUS.silver * 100) +
      '%　历练 +' + Math.round(n * TRIAL_BONUS.xp * 100) + '%' : '可任选数项';
  }
  render();
}

export function challengeHud(hud, g, u, x) {
  const a = g.arena, s = g.save, v = g.rematch;
  if (a?.wave || v) {
    const labels = v ? [v.title, v.rule.name, v.rule.lone ? '禁药' : ''] :
      ['第 ' + a.wave + ' 阵', ...active(a).map(k => CHALLENGE[k].name)];
    hud.text(labels.filter(Boolean).join(' · '), x, 155 * u, 16 * u, '#ffe5a4', { w: 600 });
    if (a?.left != null) {
      const late = a.left <= 10;
      hud.text('余时 ' + Math.ceil(a.left) + ' 息', x, 179 * u, 17 * u, late ? '#ff9b78' : '#fff2d5', { w: 600 });
    }
  }
  if (!a && !g.escort && !g.quests.duel && s.lv >= JOINT_LEVEL &&
      !jointLock(s, s.inner) && (g.player.combatT > 0 || v)) {
    const left = Math.ceil(g.flow.jointAt - g.time);
    hud.text(JOINT[s.inner].name + (left > 0 ? '　' + left + ' 息' : '　可合招'),
      x, 135 * u, 14 * u, left > 0 ? '#ead4ad' : SCHOOLS[s.inner].c);
  }
}
