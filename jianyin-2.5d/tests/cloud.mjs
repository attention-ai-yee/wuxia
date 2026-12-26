// 云存档：两台电脑、一个数据库。D1 用 node 自带的 sqlite 顶替，走的是同一份 site/worker.js
import { DatabaseSync } from 'node:sqlite';
import { api } from '../site/worker.js';
import { Cloud, tidy, show } from '../src/game/cloud.js';

const d1 = () => {
  const db = new DatabaseSync(':memory:');
  const wrap = (sql, args = []) => ({ bind: (...a) => wrap(sql, a), all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }) });
  return { prepare: sql => wrap(sql) };
};
const pc = () => { const m = new Map(); return { get: k => m.get(k) ?? null, set: (k, v) => m.set(k, v), del: k => m.delete(k) }; };

export async function cloud() {
  const bad = [], check = (ok, m) => { if (!ok) bad.push(m); }, db = d1(); let down = false;
  const ask = (path, o) => down ? Promise.reject(new Error('断网')) : api(new Request('http://x' + path, { method: o.method, body: o.body, headers: o.headers }), db);
  const save = (pc, n, when, lv = 1) => pc.set('jianyin25-' + n, JSON.stringify({ v: 4, when, lv })), lv = (pc, n) => JSON.parse(pc.get('jianyin25-' + n))?.lv;
  const a = pc(), b = pc(), A = new Cloud(a, { on: true, ask }); let B = new Cloud(b, { on: true, ask });
  await A.send(); check(!A.code, '没有存档就生成了存档码');
  save(a, 1, 100, 3); await A.send(); check(/^[0-9A-HJKMNP-TV-Z]{16}$/.test(A.code) && A.seen[1] === 100, '第一次没有存上去');
  check(tidy(show(A.code).toLowerCase()) === A.code && tidy('o1-iL') === '0111', '手抄的存档码认不出来');
  save(b, 2, 50, 7); check(await B.use(show(A.code)) === 'ok' && lv(b, 1) === 3, '另一台电脑没有接上'); await A.sync(); check(lv(a, 2) === 7, '另一台电脑原有的行迹没有并进来');
  save(b, 1, 200, 5); await B.send(); await A.sync(); check(lv(a, 1) === 5, '没有拿到更新的进度');
  save(a, 1, 150, 4); await A.sync(); check(lv(a, 1) === 5, '旧进度盖掉了新进度');
  check((await ask('/api/saves/1', { method: 'PUT', body: '{"v":4,"when":10}', headers: { Authorization: 'Bearer ' + A.code } })).status === 409, '网站收下了更旧的进度');
  a.del('jianyin25-1'); await A.send(); await B.sync(); check(!b.get('jianyin25-1'), '删掉的行迹在另一台电脑上还在');
  save(a, 3, 300, 9); down = true; check(!await A.send() && A.state === 'fail' && lv(a, 3) === 9, '断网时没有报出来'); check(await B.use('0000000000000000') === 'fail' && B.code === A.code, '断网时换码没有退回');
  down = false; await A.send(); B = new Cloud(b, { on: true, ask }); await B.sync(); check(lv(b, 3) === 9, '连上后没有补传，或重开后忘了存档码');
  check(await B.use('短码') === 'bad', '乱写的存档码没有拦下');
  const raw = (path, method, body, code) => ask(path, { method, body, headers: code ? { Authorization: 'Bearer ' + code } : {} }).then(r => r.status);
  check(await raw('/api/saves', 'GET') === 401 && await raw('/api/saves/9', 'GET', undefined, A.code) === 404 && await raw('/api/saves/1', 'PUT', 'x', A.code) === 400 && await raw('/api/saves/1', 'PUT', 'x'.repeat(300000), A.code) === 413, '网站没有挡住不合规的请求');
  check(Object.keys(await (await ask('/api/saves', { method: 'GET', headers: { Authorization: 'Bearer 1111111111111111' } })).json()).length === 0, '别的存档码看到了这份存档');
  check(!new Cloud(pc()).on, '不在网站上也打开了云存档');
  return bad;
}
