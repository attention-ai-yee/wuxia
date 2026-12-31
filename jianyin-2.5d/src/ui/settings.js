import { CAMERA_SIZES } from '../data/graphics.js';
import { ACTIONS, keyName } from '../data/controls.js';
import { WEATHER_CHOICES } from '../data/weather.js';
import { version } from '../../package.json';
import { MODE } from '../data/rules.js';

function element(tag,text,cls) {
  const node=document.createElement(tag);
  if(text) node.textContent=text;
  if(cls) node.className=cls;
  return node;
}

export function help(ui) {
  const box=element('div','','help');
  const rows=[
    ['身手',['move','移动'],['sprint','疾跑'],['dash','轻功闪避，学到新身法可连闪'],['attack',ui.set.hold?'按住连招':'点按一击'],['closes','按提示选招，主路线可连按成套。也可用鼠标侧键'],['guard','面向来招按住格挡，击中前按下弹反，连按弹不出来']],
    ['武学',['aim',ui.set.autoAim?'无目标时瞄准':'瞄准'],['target',ui.set.autoAim?'切换目标':'需开启自动瞄准'],['skills','施放武学'],['set','换一套武学和内功'],...(ui.G.hasUlt() ? [['ult','怒气满时放绝技']] : []),['arm','换兵器或空手'],['pill','疗伤药'],['second','副药']],
    ['行走',['use','交谈、采药、开匣、换图'],['equip','掉落自动入袋，按键换上更好的装备'],['bag','行囊'],['arts','武学与内功'],['map','舆图'],['journal','任务簿与支线追踪'],['notebook','见闻录'],['menu','选单']],
  ];
  for (const [title,...lines] of rows) {
    const group=element('div'); group.append(element('h3',title));
    for (const [id,desc] of lines) {
      const p=element('p'), key=element('kbd');
      key.dataset.hint=id;
      p.append(key,desc);group.append(p);
    }
    box.append(group);
  }
  ui.frame('入江湖',box,'wide');
  ui.refreshHints();
}

export function settings(ui) {
  const control=ui.G.controls, s=ui.set;
  const box=element('div','','preferences');
  const tabs=element('div','','pref-tabs'), page=element('div','','pref-page');
  box.append(tabs,page);
  const categories=['游玩','按键','手柄','画面'];
  for(const [i,t] of categories.entries()) {
    const button=element('button',t);
    button.onclick=()=>open(i);
    tabs.append(button);
  }
  function open(i) {
    control.capture=null;
    [...tabs.children].forEach((b,k)=>{
      b.className=k===i?'on':'ghost';
      b.setAttribute('aria-pressed',String(k===i));
    });
    page.replaceChildren();
    if(i===0) general();
    if(i===1) bindings();
    if(i===2) gamepad();
    if(i===3) graphics();
  }
  function select(parent,title,k,entries) {
    const row=element('label',title), input=element('select');
    for (const [v,text] of entries) input.add(new Option(text,String(v)));
    input.value=String(s[k]);
    input.dataset.setting=k;
    input.onchange=()=>{
      s[k]=entries[input.selectedIndex][0];
      if(k==='cameraSize') ui.G.view.setDistance(s[k]);
      if(['q','scenery','dof','bloom','atmosphere','dim','weather','inkWash'].includes(k)) ui.applySet();
      else ui.applySet2();
    };
    row.append(input);
    parent.append(row);
    return input;
  }
  function graphics() {
    const cols=element('div','','pref-cols');
    const left=element('div'), right=element('div');
    const choices=[[true,'开'],[false,'关']];
    cols.append(left,right);
    page.append(cols);
    const quality=select(left,'画质','q',[[0,'流畅'],[1,'均衡'],[2,'精致']]);
    select(left,'帧率上限','fps',[[60,'60 帧'],[0,'跟随屏幕']]);
    select(left,'立体布景','scenery',[[true,'立体'],[false,'原画']]);
    select(left,'天气','weather',WEATHER_CHOICES);
    select(right,'镜头距离','cameraSize',CAMERA_SIZES);
    select(right,'画风','inkWash',[[true,'淡彩水墨'],[false,'原画色彩']]);
    const extra=[
      select(right,'景深','dof',choices),
      select(right,'泛光','bloom',choices),
      select(right,'薄雾与飞叶','atmosphere',choices),
    ];
    const note=element('p','','dim');
    const refresh=()=>{
      for(const input of extra) input.disabled=s.q===0;
      note.textContent=s.q===0?'流畅画质暂停景深、泛光、薄雾与飞叶。切回后恢复。':'景深随主角移动。想让远近都清楚，可关闭景深。';
    };
    quality.addEventListener('change',refresh);
    refresh();
    left.append(element('p','近景为原距离。拉远镜头不缩小界面。','dim'));
    right.append(note);
  }
  function general() {
    const cols=element('div','','pref-cols');
    page.append(cols);
    const left=element('div'),right=element('div');
    cols.append(left,right);
    function range(parent,title,k,min=0,max=100,step=5) {
      const row=element('label',title),input=element('input'),out=element('output',s[k]+'%');
      input.type='range';input.min=min;input.max=max;input.step=step;
      input.value=s[k];input.dataset.setting=k;
      input.oninput=()=>{s[k]=Number(input.value);out.textContent=s[k]+'%';ui.applySet2();};
      row.append(input,out);parent.append(row);
    }
    select(left,'难度','diff',MODE.map((m,i)=>[i,m.name]));
    const note=element('p',MODE[s.diff].note,'dim');
    left.lastChild.querySelector('select').addEventListener('change',()=>{ note.textContent=MODE[s.diff].note; });
    left.append(note);
    select(left,'画质','q',[[0,'流畅'],[1,'均衡'],[2,'精致']]);
    range(left,'配乐','music');
    range(left,'音效','sfx');
    range(left,'环境','amb');
    range(right,'震屏强度','shake');
    range(right,'界面大小','scale',80,125);
    select(right,'伤害数字','numbers',[[true,'显示'],[false,'隐藏']]);
    select(right,'减少闪光','dim',[[false,'关'],[true,'开']]);
    select(right,'普通攻击','hold',[[true,'长按连招'],[false,'点按一招']]);
    select(right,'自动瞄准','autoAim',[[false,'关'],[true,'开']]);
    const b=element('button','切换全屏','ghost');
    b.onclick=()=>control.perform('fullscreen');
    page.append(b);
  }
  function bindings() {
    const top=element('div','','pref-bar');
    const status=element('span','选中键位再按新键。副键可用退格清空。');
    status.setAttribute('role','status');
    const cancel=element('button','取消','ghost');
    cancel.hidden=true;cancel.dataset.cancel='';
    const restore=element('button','恢复默认');
    restore.onclick=()=>{control.restore();bindingsRefresh();};
    function bindingsRefresh() { open(1); }
    top.append(status,cancel,restore);
    const list=element('div','','keys-grid');
    page.append(top,list);
    for(const [id,[name]] of Object.entries(ACTIONS)) {
      if (id === 'ult' && !ui.G.hasUlt()) continue;   // 没领悟之前不提
      const row=element('div');row.append(element('span',name));
      for(const i of [0,1]) {
        const b=element('button',keyName(s.keys[id][i]),'ghost');
        b.dataset.bind=id+'-'+i;
        b.title=name+(i?'副键':'主键');
        b.onclick=()=>{
          if(control.capture) return;
          const finish=()=>{
            control.capture=null;
            cancel.hidden=true;
            b.classList.remove('capturing');
            b.textContent=keyName(s.keys[id][i]);
          };
          cancel.hidden=false;
          cancel.onclick=()=>{finish();status.textContent='已取消';};
          b.classList.add('capturing');b.textContent='请按键';
          status.textContent='按下键盘或鼠标键';
          control.capture=code=>{
            if(code===null) {cancel.click();return;}
            const problem=control.bind(id,i,i && code==='Backspace'?'':code);
            status.textContent=problem || ('已更改「'+name+'」');
            finish();
          };
        };
        row.append(b);
      }
      list.append(row);
    }
  }
  function gamepad() {
    const title=element('p','左摇杆移动，右摇杆瞄准。松开右摇杆会选取前方最近的敌人。');
    const list=element('div','','pad-list');
    for(const [k,[name,,button]] of Object.entries(ACTIONS)) {
      if (['up','down','left','right'].includes(k) || (k === 'ult' && !ui.G.hasUlt())) continue;
      const row=element('div',name);row.append(element('kbd',button));list.append(row);
    }
    page.append(title,list,element('p','菜单中用十字键或左摇杆选择，左右调节数值。A 确定，B 返回。','dim'),element('p','交手时 A、Y、B 接招，Y、B 不弹窗口；RT+LT 仍接第一招。','dim'));
  }
  open(0);
  const header = ui.frame('设置',box,'wide').querySelector('header');
  if (!header.querySelector('.build-version')) {
    header.querySelector('h2').after(element('span', '当前版本 v' + version, 'build-version'));
  }
  ui.kind='settings';
}

export function refreshHints(ui) {
  const controls=ui.G.controls;
  for (const key of ui.root.querySelectorAll('[data-hint]'))
    key.textContent=controls.hint(key.dataset.hint);
  const hint=ui.root.querySelector('.dlg i');
  if(hint) hint.textContent='按 '+controls.name('use')+' 继续';
  const label=ui.root.querySelector('.ver');
  if(label) label.textContent='动态江湖 v'+version+' · 第六版行迹　'+controls.name('move')+' 移动，'+controls.name('aim')+'瞄准';
}
