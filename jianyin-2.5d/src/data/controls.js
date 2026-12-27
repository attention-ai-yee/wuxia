export const ACTIONS = {
  up: ['向上','KeyW','左摇杆','ArrowUp'],
  down: ['向下','KeyS','左摇杆','ArrowDown'],
  left: ['向左','KeyA','左摇杆','ArrowLeft'],
  right: ['向右','KeyD','左摇杆','ArrowRight'],
  sprint: ['疾跑','ShiftLeft','L3','ShiftRight'],
  attack: ['普攻','Mouse0','RB','KeyG'],
  guard: ['格挡','Mouse2','LB','KeyH'],
  dash: ['闪避','Space','LT'],
  ult: ['绝技','KeyR','R3'],
  arm: ['换兵器','KeyX','X'],
  art1: ['武学一','Digit1','RT+X'],
  art2: ['武学二','Digit2','RT+Y'],
  art3: ['武学三','Digit3','RT+A'],
  art4: ['武学四','Digit4','RT+B'],
  art5: ['武学五','Digit5','RT+RB'],
  art6: ['武学六','Digit6','RT+LB'],
  art7: ['武学七','KeyZ','RT+十字上'],
  art8: ['武学八','KeyV','RT+十字下'],
  close: ['收尾','KeyE','RT+LT'],
  set: ['换套路','KeyC','RT+十字左'],
  target: ['切换目标','Backquote','RT+R3'],
  pill: ['疗伤药','KeyQ','十字上'],
  second: ['副药','KeyT','十字下'],
  equip: ['换上拾取物','KeyY','RT+L3'],
  use: ['交互','KeyF','A'],
  bag: ['行囊','Tab','B','KeyB'],
  arts: ['武学','KeyK','Y'],
  journal: ['任务簿','KeyJ','十字右'],
  notebook: ['见闻录','KeyN','RT+十字右'],
  map: ['舆图','KeyM','十字左'],
  menu: ['菜单','Escape','菜单键'],
  fullscreen: ['全屏','F11','视图键'],
};
export const PAD = {
  normal:{0:'use',1:'bag',2:'arm',3:'arts',4:'guard',5:'attack',6:'dash',8:'fullscreen',9:'menu',
    10:'sprint',11:'ult',12:'pill',13:'second',14:'map',15:'journal'},
  arts:{2:'art1',3:'art2',0:'art3',1:'art4',5:'art5',4:'art6',12:'art7',13:'art8',14:'set',15:'notebook',6:'close',10:'equip',11:'target'},
  dead:.22, edge:.56, delay:.36, repeat:.135, reach:12, cursor:9,
};
export const DEFAULTS = {
  diff:1, q:2, music:50, sfx:80, amb:70, shake:100, scale:100,
  numbers:true, dim:false, hold:true, autoAim:false,
};
const names = {
  Mouse0:'左键',Mouse1:'中键',Mouse2:'右键',Mouse3:'侧键一',Mouse4:'侧键二',
  Space:'空格',ShiftLeft:'左Shift',ShiftRight:'右Shift',Escape:'Esc',
  ControlLeft:'左Ctrl',ControlRight:'右Ctrl',AltLeft:'左Alt',AltRight:'右Alt',
  ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Backspace:'退格',Enter:'回车',
  CapsLock:'大写',BracketLeft:'[',BracketRight:']',Comma:',',Period:'.',Slash:'/',
  Backslash:'\\',Equal:'=',Minus:'-',Backquote:'~',Quote:"'",Semicolon:'分号',
  PageUp:'上页',PageDown:'下页',Delete:'删除',Insert:'插入',
};
export const keyName=code=>names[code] || code?.replace(/^(Key|Digit)/,'').replace('Numpad','小键') || '空';
export const defaultKeys=()=>Object.fromEntries(Object.entries(ACTIONS).map(([id,a])=>[id,[a[1],a[3] || '']]));

export function readSettings(raw) {
  let saved;
  try { saved=JSON.parse(raw); } catch { saved=null; }
  const result={...DEFAULTS,...saved,keys:defaultKeys()};
  for (const [id,keys] of Object.entries(result.keys)) {
    const pair=saved?.keys?.[id];
    if (Array.isArray(pair) && pair[0] && pair.every(code=>typeof code==='string' && /^\w*$/.test(code))) {
      keys[0]=pair[0]; keys[1]=pair[1] || '';
    }
  }
  // 只给尚未提供攻防副键的旧设置补一次。玩家主动清空、占用或改过主键的都保留。
  if (saved?.keys && !saved.combatKeys) {
    for (const id of ['attack', 'guard']) {
      if (saved.keys[id]?.[1]) continue;
      const [, primary, , secondary] = ACTIONS[id], keys = result.keys[id];
      const taken = Object.entries(result.keys).some(([k, pair]) => k !== id && pair.includes(secondary));
      keys[1] = keys[0] === primary && !taken ? secondary : '';
    }
  }
  result.combatKeys = true;
  // 旧设置里没有的新动作：默认键若已被别的动作占用，就换一个空键，保留玩家的旧改键
  // E 从交互的副键改成收尾键
  if(saved && !saved.keys?.close && result.keys.use[1]==='KeyE') result.keys.use[1]='';
  for(const id of ['notebook','art6','art7','art8','set','close','target','equip']) if(saved && !saved.keys?.[id]) {
    const used=new Set(Object.entries(result.keys).filter(([k])=>k!==id).flatMap(([,pair])=>pair));
    result.keys[id][0]=[ACTIONS[id][1],...[...'NLOGHPIUYVZ'].map(k=>'Key'+k)].find(k=>!used.has(k)) || '';
  }
  return result;
}
