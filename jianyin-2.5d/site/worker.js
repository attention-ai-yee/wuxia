// 云存档。一串存档码对应四格行迹，库里只记存档码的摘要。页面和素材由 Cloudflare 直接发，不经过这里
const SLOT = 4, MAX = 256 * 1024, CODE = /^[0-9A-HJKMNP-TV-Z]{16}$/;
const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

const TABLE = 'CREATE TABLE IF NOT EXISTS saves (owner TEXT NOT NULL, slot INTEGER NOT NULL, at INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (owner, slot))';
let ready;
const open = db => ready ??= db.prepare(TABLE).run().catch(e => { ready = null; throw e; });

async function owner(request) {
  const code = request.headers.get('Authorization')?.replace(/^Bearer /, '') || '';
  if (!CODE.test(code)) return null;
  const sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return [...new Uint8Array(sum)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function api(request, db) {
  const m = /^\/api\/saves(?:\/(\d))?$/.exec(new URL(request.url).pathname), slot = m?.[1] && +m[1];
  if (!m || slot !== undefined && !(slot >= 1 && slot <= SLOT)) return json({ error: 'not found' }, 404);
  const who = await owner(request);
  if (!who) return json({ error: 'bad code' }, 401);
  await open(db);
  if (request.method === 'GET' && !slot) {
    const { results } = await db.prepare('SELECT slot, at, data FROM saves WHERE owner = ?').bind(who).all();
    return json(Object.fromEntries(results.map(r => [r.slot, { when: r.at, data: r.data }])));
  }
  if (request.method === 'PUT' && slot) {
    const data = await request.text(); let save;
    if (data.length > MAX) return json({ error: 'too large' }, 413);
    try { save = JSON.parse(data); } catch { /* 下面一并回绝 */ }
    if (!Number.isInteger(save?.v) || !Number.isSafeInteger(save?.when)) return json({ error: 'bad save' }, 400);
    // 只收更新的，免得另一台电脑上的旧进度盖掉新进度
    const r = await db.prepare('INSERT INTO saves (owner, slot, at, data) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (owner, slot) DO UPDATE SET at = ?3, data = ?4 WHERE saves.at <= ?3').bind(who, slot, save.when, data).run();
    return r.meta.changes ? json({ ok: true }) : json({ error: 'older' }, 409);
  }
  if (request.method === 'DELETE' && slot) {
    await db.prepare('DELETE FROM saves WHERE owner = ? AND slot = ?').bind(who, slot).run();
    return json({ ok: true });
  }
  return json({ error: 'method' }, 405);
}

export default {
  async fetch(request, env) {
    try { return await api(request, env.DB); } catch (e) { console.error(e); return json({ error: 'server' }, 500); }
  },
};
