import { tapGuard } from './footwork.js';
import { ACTIONS, PAD, defaultKeys, keyName } from '../data/controls.js';
import { CLOSE_KEYS, CLOSE_GRACE } from '../data/combos.js';
import { closerChoices } from './combos.js';

const windows=['bag','arts','map','journal','notebook'];
const dirs=['up','down','left','right'];
const SHARE_USE = new Set(CLOSE_KEYS);
const canShare = (a, b) => (a === 'use' && SHARE_USE.has(b)) || (b === 'use' && SHARE_USE.has(a));
const visible=root=>[...root.querySelectorAll('button:not(:disabled),select,input,[tabindex="0"]')]
  .filter(el=>el.getClientRects().length && !el.hidden);
const keyboardCode=e=>e.code || e.key;
const mouseCode=e=>'Mouse'+e.button;
const axis=v=>Math.abs(v)>PAD.dead ? Math.sign(v)*(Math.abs(v)-PAD.dead)/(1-PAD.dead) : 0;

export class Controls {
  constructor(game,ui) {
    this.g=game;
    this.ui=ui;
    this.device='keys';
    this.held=new Map();
    this.down=new Set();
    this.padMove=null;
    this.padAim=null;
    this.repeat=0;
    this.watch();
  }
  get set() {return this.ui.set;}
  name(id) {
    if(id==='move') return this.device==='pad'?'左摇杆':['up','left','down','right'].map(k=>this.name(k)).join(' ');
    if(id==='aim') return this.device==='pad'?'右摇杆':'鼠标';
    if(id==='skills') return this.g.save.slots.map((_,i)=>this.name('art'+(i+1))).join(' ');
    if(id==='closes') return CLOSE_KEYS.map(k=>this.name(k)).join(' / ');
    if (this.device==='pad') return ACTIONS[id][2];
    return keyName(this.set.keys[id]?.[0]);
  }
  hint(id, separator = '/') {
    if (id === 'closes') return this.name('closes');
    const main = this.name(id);
    if (this.device === 'pad' || (id !== 'attack' && id !== 'guard')) return main;
    const alt = this.set.keys[id]?.[1];
    return alt ? main + separator + keyName(alt) : main;
  }
  actions(code) { return Object.keys(this.set.keys).filter(k => this.set.keys[k].includes(code)); }
  action(code) {
    const list = this.actions(code);
    if (list.length <= 1) return list[0];
    // 窗口/对话打开时交互键优先；平常和交手时接招键优先
    if (this.ui?.busy && list.includes('use')) return 'use';
    return list.find(k => k !== 'use') || list[0];
  }
  bind(id,index,code) {
    if(!ACTIONS[id] || (index!==0 && index!==1)) return '无此操作';
    if(!code && !index) return '主键不能留空';
    if(code && !/^\w+$/.test(code)) return '这个键无法使用';
    if (code) {
      const owners = this.actions(code);
      const clash = owners.find(o => !canShare(id, o) && (id !== o || code !== this.set.keys[id][index]));
      if (clash) return keyName(code)+' 已用于「'+ACTIONS[clash][0]+'」';
    }
    this.reset();
    this.set.keys[id][index]=code;
    this.ui.applySet2();
    return '';
  }
  restore() {
    this.reset();
    this.set.keys=defaultKeys();
    this.ui.applySet2();
  }
  deviceIs(device) {
    if(this.device===device) return;
    this.device=device;
    this.ui.root.dataset.device=device;
    if(device==='keys') {
      this.padMove=this.padAim=null;
      this.releasePad();
    }
    this.ui.refreshHints();
  }
  reset(cancel = true) {
    this.held.clear();
    this.g.keys.clear();
    this.g.mouse.l=this.g.mouse.r=false;
    if (cancel && this.g.player) this.g.player.guardTap = 0;
    if (cancel && this.g.want?.k !== 'close') this.g.want = null;
    this.padMove=this.padAim=null;
  }
  /** 这个动作的键是不是正按着 */
  holding(id) { return [...this.held.values()].includes(id); }
  releasePad() {
    for(const key of [...this.held.keys()]) if(key.startsWith('pad')) this.release(key);
  }
  release(key) {
    const id=this.held.get(key);
    this.held.delete(key);
    if(!id || [...this.held.values()].includes(id)) return;
    if(id==='attack') this.g.mouse.l=false;
    else if(id==='guard') this.g.mouse.r=false;
    else this.g.keys.delete(ACTIONS[id][1]);
  }
  perform(id,key) {
    const u=this.ui, g=this.g;
    if (!id) return;
    if (id==='fullscreen') {
      const op=document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      op.catch(()=>g.toast('请用全屏键切换'));
      return;
    }
    if(u.dlg) {
      const choices=u.dlg.querySelectorAll('.ch button');
      if (!choices.length && (id==='use'||id==='dash')) u.dlgNext?.();
      else if(choices.length && id==='use') (u.dlg.contains(document.activeElement) ? document.activeElement : choices[0]).click();
      return;
    }
    if(id==='menu') {
      if(u.kind === 'profile') u.menu();
      else if(u.win) { if(u.win.querySelector('.x')) u.close(); }
      else u.open('menu');
      return;
    }
    if(windows.includes(id) && !u.title) { u.open(id);return; }
    if(u.busy || u.title || g.paused) return;
    // 鼠标、键盘同时按住同一招，只认第一次按下和最后一次松开。
    const held = (id === 'attack' || id === 'guard') && this.holding(id);
    this.held.set(key,id);
    if (held) return;
    if(id==='attack') { g.mouse.l=this.set.hold; g.tap(); }
    else if(id==='guard') { g.mouse.r=true; tapGuard(g); }
    else if(SHARE_USE.has(id)) {
      const idx = CLOSE_KEYS.indexOf(id);
      const shared = id === 'close' || (this.set.keys.use?.includes(key)) || key === 'pad0';
      g.pressClose(idx, shared);
    }
    else {
      const code=ACTIONS[id][1];
      g.keys.add(code);
      g.press(code);
    }
  }
  watch() {
    const g=this.g, u=this.ui;
    const mouse=e=>{g.mouse.x=e.clientX;g.mouse.y=e.clientY;this.deviceIs('keys');};
    addEventListener('mousemove',mouse);
    addEventListener('contextmenu',e=>e.preventDefault());
    addEventListener('auxclick',e=>e.preventDefault());
    addEventListener('mousedown',e=>{
      mouse(e);
      if(this.capture) {
        if(e.target.closest?.('[data-cancel]')) return;
        e.preventDefault();e.stopPropagation();
        this.suppress=true;
        this.capture(mouseCode(e)); return;
      }
      if(e.target.closest?.('#ui *') || (g.paused && !u.dlg)) return;
      if(!u.busy && !u.title && !g.paused && g.hotbar?.click(g,e.button,e.clientX,e.clientY)) { e.preventDefault();return; }
      // 鼠标侧键没改过就都当第一个接招键
      const id=this.action(mouseCode(e)) || (e.button>2 ? 'close' : null);
      if(id) { e.preventDefault();this.perform(id,mouseCode(e)); }
    },true);
    addEventListener('click',e=>{
      if(this.suppress){e.preventDefault();e.stopImmediatePropagation();this.suppress=false;}
    },true);
    addEventListener('mouseup',e=>{if(e.button>2) e.preventDefault();this.release(mouseCode(e));if(e.button!==0) this.suppress=false;});
    addEventListener('keydown',e=>{
      const code=keyboardCode(e);
      this.deviceIs('keys');
      if(this.capture) {
        e.stopPropagation();e.preventDefault();
        if(!e.repeat)this.capture(code);
        return;
      }
      const id=this.action(code);
      if(e.altKey && code==='Enter') return;
      if(e.target.matches?.('select,input') && ['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Space','Enter'].includes(code)) return;
      if(e.repeat) { if(id) e.preventDefault(); return; }
      if(u.dlg) {
        if(code==='Enter') {e.preventDefault();this.perform('use',code);return;}
        const n=/^Digit([1-9])$/.exec(code);
        if(n && u.dlg.querySelector('.ch button')) {
          u.dlg.querySelectorAll('.ch button')[n[1]-1]?.click();return;
        }
      }
      if(id) {
        e.preventDefault();
        this.perform(id,code);
      } else if(u.win && code==='Escape' && u.win.querySelector('.x')) u.close();
    });
    addEventListener('keyup',e=>this.release(keyboardCode(e)));
    addEventListener('blur',()=>{
      this.reset();this.down.clear();
      if (!u.title && !u.busy && g.map && g.player.hp > 0) u.open('menu');
    });
  }
  stick() {
    const v=this.padMove;
    if(!v) return null;
    return {x:v.x,z:v.z,l:v.len,a:Math.atan2(v.z,v.x)};
  }
  aim() {
    if(this.device!=='pad') return;
    const g=this.g,p=g.player;
    if(!p || g.paused) return;
    let dir=this.padAim;
    if(!dir) {
      const front=this.padMove || {x:p.face || 1,z:0};
      let nearest=PAD.reach;
      for(const f of g.foes) {
        if(f.dead || f.hidden || f.friendly) continue;
        const x=f.x-p.x,z=f.z-p.z,d=Math.hypot(x,z);
        if(d<nearest && x*front.x+z*front.z>0) { nearest=d; dir={x,z}; }
      }
      dir ||= {x:front.x*PAD.cursor,z:front.z*PAD.cursor};
    }
    const mark=g.view.project(p.x+dir.x,p.gy+.6,p.z+dir.z);
    g.mouse.x=mark.x;g.mouse.y=mark.y;
  }
  focusMenu(root,dir,pressed) {
    const items=visible(root);
    let i=items.indexOf(document.activeElement);
    if(root!==this.lastRoot) {
      this.lastRoot=root;
      if(i<0)i=Math.max(0,items.findIndex(el=>!el.classList.contains('x')));
    }
    const current=items[i];
    if(current && (dir==='left' || dir==='right') && current.matches('select,input[type="range"]')) {
      const step=dir==='left'?-1:1;
      if(current.tagName==='SELECT') current.selectedIndex=Math.max(0,Math.min(current.length-1,current.selectedIndex+step));
      else if(step<0) current.stepDown(); else current.stepUp();
      current.dispatchEvent(new Event('input',{bubbles:true}));
      current.dispatchEvent(new Event('change',{bubbles:true}));
    } else if(dir && items.length) {
      const reverse=dir==='up' || dir==='left';
      i=(Math.max(0,i)+(reverse?-1:1)+items.length)%items.length;
    }
    const focus=items[i] || items[0];
    if(focus && document.activeElement!==focus) {focus.focus({preventScroll:true});focus.scrollIntoView({block:'nearest'});}
    if(pressed.has(1) || pressed.has(9)) {
      if(this.capture) this.capture(null);
      else if(this.ui.dlg) {
        const opts=root.querySelectorAll('.ch button');
        if(opts.length && opts[opts.length-1].textContent==='告辞') opts[opts.length-1].click();
      } else if(root.querySelector('.x')) this.ui.close();
    } else if(pressed.has(0)) {
      if(focus) focus.click();
      else if(this.ui.dlg) this.ui.dlgNext?.();
    }
  }
  poll(dt,pad=Array.from(navigator.getGamepads?.() || []).find(p=>p?.connected && p.mapping==='standard')) {
    if(!pad) {
      if(this.device==='pad') {this.down.clear();this.deviceIs('keys');}
      return;
    }
    const down=new Set();
    pad.buttons.forEach((b,i)=>{if(b.pressed || b.value>PAD.edge) down.add(i);});
    const pressed=new Set([...down].filter(i=>!this.down.has(i)));
    for(const i of this.down)if(!down.has(i))this.release('pad'+i);
    this.down=down;
    const [x=0,z=0,r=0,v=0]=pad.axes.map(axis);
    if(pressed.size || x || z || r || v) this.deviceIs('pad');
    if(this.device!=='pad') return;
    const u=this.ui, g=this.g;
    const root=u.dlg || u.win || u.tEl;
    if(root) {
      this.releasePad();
      this.padMove=this.padAim=null;
      const dir=dirs.find((d,i)=>down.has(12+i) || [z<-.5,z>.5,x<-.5,x>.5][i]);
      this.repeat-=dt;
      const change=!!dir && (dir!==this.padDir || this.repeat<=0);
      if(change) this.repeat=dir===this.padDir?PAD.repeat:PAD.delay;
      this.padDir=dir;
      this.focusMenu(root,change?dir:null,pressed);
      return;
    }
    const len=Math.hypot(x,z), look=Math.hypot(r,v);
    this.padMove=len ? {x:x/len,z:z/len,len:Math.min(1,len)} : null;
    this.padAim=look ? {x:r/ look*PAD.cursor,z:v/look*PAD.cursor} : null;
    this.aim();
    const fighting = g.foes.some(f => f.aggro && !f.dead);
    const choices = down.has(7) ? [] : closerChoices(g);
    for(const i of pressed) {
      if (down.has(7)) {
        const action = PAD.arts[i] || PAD.normal[i];
        if (action) this.perform(action, 'pad' + i);
        continue;
      }
      // 交手时 A/Y/B 对应三个接招键，Y/B 不打开武学和行囊窗口
      if (i === 0) {
        if (choices[0] || (fighting && !g.near)) this.perform('close', 'pad0');
        else if (g.time - (g._closeLitAt?.[0] ?? -9) <= CLOSE_GRACE) continue;
        else this.perform('use', 'pad0');
        continue;
      }
      if (i === 3) {
        if (choices[1]) this.perform('close2', 'pad3');
        else if (fighting) continue;
        else this.perform('arts', 'pad3');
        continue;
      }
      if (i === 1) {
        if (choices[2]) this.perform('close3', 'pad1');
        else if (fighting) continue;
        else this.perform('bag', 'pad1');
        continue;
      }
      const action = PAD.normal[i];
      if (action) this.perform(action, 'pad' + i);
    }
  }
}
