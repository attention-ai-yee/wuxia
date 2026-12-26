import { READ } from '../data/fieldnotes.js';
import { MAIN, NPC } from '../data/story.js';
import { FOES } from '../data/foes.js';
import { RESO } from '../data/arts.js';

export function prepareBook(s) {
  const b=s.book ??= {};
  b.people ??= {};
  b.foes ??= {};
  b.links ??= {};
  // 旧档只恢复主线和已结旧事能确定的见闻，不推测共鸣或杂兵击败数。
  for(const m of MAIN.slice(0,s.main)) {
    if(m.type==='talk' && NPC[m.to]) b.people[m.to] ??= m.map;
    if(m.type==='boss' && FOES[m.to]) b.foes[m.to] ??= {at:m.map,wins:1};
  }
  if(s.flags.granny) b.people.granny ??= 'town';
}
export function notice(g,f,won=false) {
  if(f.practice || f.duel || !FOES[f.kind]) return;
  const item=g.save.book.foes[f.kind] ??= {at:g.map.id,wins:0};
  if(won) item.wins=(item.wins || 0)+1;
}
export function discover(g,id) {
  const s=g.save,key=s.inner+'+'+id;
  if(!RESO[key] || s.book.links[key]) return;
  s.book.links[key]=true;
  if(!g.guide.active) g.toast('见闻录新记 · '+RESO[key][0],'gold');
}
export function observe(g) {
  const {book}=g.save, p=g.player;
  for(const n of g.npcs) {
    if(n.talk && !book.people[n.talk] && Math.hypot(n.x-p.x,n.z-p.z)<READ.sight)
      book.people[n.talk]=g.map.id;
  }
  for(const f of g.foes) {
    if(!f.hidden && !f.dead && !book.foes[f.kind] && Math.hypot(f.x-p.x,f.z-p.z)<READ.sight)
      notice(g,f);
  }
}
