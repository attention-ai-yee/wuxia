// 云存档：本机照旧存在浏览器里，这里只负责和网站对账。只有网站版打开（页面里写了 CLOUD）
import { EXTRA_SLOT } from './legacy.js';

const KEY = 'jianyin25-cloud', LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', SLOTS = Array.from({ length: EXTRA_SLOT }, (_, i) => i + 1), EVERY = 20;
/** 认得玩家手抄时常见的写法：小写、空格、横线，O 当 0，I 和 L 当 1 */
export const tidy = text => String(text).toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
export const show = code => code.match(/.{4}/g).join('-');
const make = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => LETTERS[b & 31]).join('');

export class Cloud {
  constructor(store, { on = !!globalThis.CLOUD, ask = (...a) => fetch(...a) } = {}) {
    this.store = store; this.on = on; this.ask = ask; this.state = 'idle'; this.wait = 0;
    let me; try { me = JSON.parse(store.get(KEY)); } catch { /* 坏了就重新来 */ }
    this.code = me?.code || null; this.seen = me?.seen || {};
  }
  keep() { this.store.set(KEY, JSON.stringify({ code: this.code, seen: this.seen })); }
  local(n) { try { const text = this.store.get('jianyin25-' + n), s = JSON.parse(text); return s ? { when: s.when || 0, data: text } : null; } catch { return null; } }
  async call(method, slot, body, last) {
    const r = await this.ask('/api/saves' + (slot ? '/' + slot : ''), { method, body, headers: { Authorization: 'Bearer ' + this.code }, keepalive: !!last });
    if (!r.ok && r.status !== 409) throw new Error('云存档 ' + r.status);
    return r;
  }
  /** 同一时间只对一次账，后来的排在前一次后面 */
  line(job) { return this.busy = (this.busy || Promise.resolve()).then(job).then(() => { this.state = 'ok'; return true; }, () => { this.state = 'fail'; return false; }); }
  async push(n, last) {
    const mine = this.local(n);
    if (mine) { const r = await this.call('PUT', n, mine.data, last); if (r.ok) this.seen[n] = mine.when; }
    else { await this.call('DELETE', n, undefined, last); delete this.seen[n]; }
    this.keep();
  }
  /** 本机哪几格和上次对账时不一样 */
  changed() { return SLOTS.filter(n => this.local(n)?.when !== this.seen[n]); }

  /** 打开游戏或换存档码时，两边逐格比：谁新用谁；一边删了，另一边没再动过，就跟着删 */
  sync() {
    if (!this.on || !this.code) return Promise.resolve(false);
    return this.line(async () => {
      const far = await (await this.call('GET')).json();
      for (const n of SLOTS) {
        const mine = this.local(n), theirs = far[n], old = this.seen[n];
        if (theirs && (mine ? theirs.when > mine.when : theirs.when !== old)) { this.store.set('jianyin25-' + n, theirs.data); this.seen[n] = theirs.when; }
        else if (theirs && mine?.when === theirs.when) this.seen[n] = mine.when;
        else if (!theirs && mine && mine.when === old) { this.store.del('jianyin25-' + n); delete this.seen[n]; }
        else if (theirs || mine) await this.push(n);
        else delete this.seen[n];
      }
      this.keep();
    });
  }
  /** 玩的时候只往上送。第一次有存档时才生成存档码 */
  send(last) {
    if (!this.on) return Promise.resolve(false);
    const list = this.changed(); if (!list.length) return Promise.resolve(false);
    if (!this.code) { this.code = make(); this.keep(); }
    return this.line(async () => { for (const n of list) await this.push(n, last); });
  }
  step(dt) { if (this.on && (this.wait += dt) > EVERY) { this.wait = 0; this.send(); } }
  /** 换成另一台电脑上的存档码。对不上网就退回原来的 */
  async use(text) {
    const code = tidy(text); if (code.length !== 16 || [...code].some(c => !LETTERS.includes(c))) return 'bad';
    const old = [this.code, this.seen]; if (code === this.code) return await this.sync() ? 'ok' : 'fail';
    await this.busy; this.code = code; this.seen = {};
    if (await this.sync()) return 'ok';
    [this.code, this.seen] = old; this.keep(); return 'fail';
  }
}
