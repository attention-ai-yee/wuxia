import { manuals, levels, cost, stats } from './progression.js'
import { towns, jobs, byKey, people, finds, objects, roads, camps, river, gap } from './atlas.js'
import { destination, targetOf, jobReady } from './journey.js'
import { angle, delta, distance } from './combat.js'
export const $ = (id) => document.getElementById(id)
const btn = (go, label, hot = false, disabled = false) =>
  '<button data-go="' +
  go +
  '" class="' +
  (hot ? 'hot' : '') +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  label +
  '</button>'
const actions = (...a) => '<div class="actions">' + a.join('') + '</div>'
const line = '<div class="line"></div>'
const title = (s, c) => '<div class="caption">' + c + '</div><h1>' + s + '</h1>'
const keys = [
  ['WASD', '移动'],
  ['左键 / J', '疾势连击'],
  ['右键 / K', '守势弹反'],
  ['L', '破势重击'],
  ['空格', '二段轻功'],
  ['Shift', '疾行'],
  ['Ctrl', '闪避'],
  ['E', '互动'],
  ['M', '江湖地图'],
  ['B', '行囊见闻'],
  ['T', '武学修炼'],
  ['R', '回春散'],
  ['← →', '转动视角'],
  ['鼠标拖动', '转动视角'],
  ['F', '剑意绝招'],
  ['Tab', '切换目标'],
  ['Z', '潜行'],
  ['Q', '回正视角'],
  ['Esc', '暂停'],
  ['F11', '全屏'],
]
const keymap =
  '<div class="keys">' + keys.map(([k, v]) => '<div><kbd>' + k + '</kbd>' + v + '</div>').join('') + '</div>'
const statline = (a) =>
  '<div class="statline">' + a.map(([k, v]) => '<span>' + k + '　<b>' + v + '</b></span>').join('') + '</div>'
const chosen = (s, i) => manuals[i][s.selected[i]].name
const kit = (s) =>
  statline([
    ['内功', chosen(s, 0)],
    ['剑法', chosen(s, 1)],
    ['修为', s.xp],
  ])
export function panel(mode, s, d, model) {
  const area = $('panel')
  $('home').hidden = mode !== 'home'
  $('hud').hidden = $('tags').hidden = mode !== 'play'
  area.hidden = mode === 'home' || mode === 'play'
  area.className = mode
  if (area.hidden) {
    area.innerHTML = ''
    return
  }
  let html = ''
  if (mode === 'learn') {
    let st = stats(s)
    html = title('武学修炼', '修 为　 ' + s.xp + '　·　声 望　 ' + (s.repute || 0))
    html += statline([
      ['气血', st.hp],
      ['回气', st.regen + '/秒'],
      ['剑招威力', Math.round(100 * st.atk) + '%'],
      ['弹反时机', Math.round(st.parry * 1000) + ' 毫秒'],
    ])
    html += manuals
      .map(
        (a, i) =>
          '<div class="section"><h3>' +
          (i ? '武学 · 剑法' : '功法 · 内功') +
          '</h3><span class="tip">' +
          (i ? '剑随心动，择一套习练' : '内外兼修，择一门运转') +
          '</span></div><div class="cards">' +
          a
            .map((m, j) => {
              let r = s.rank[i][j],
                on = s.selected[i] === j,
                n = cost(s, i, j)
              return (
                '<div class="card ' +
                (on ? 'selected' : '') +
                '"><span class="glyph">' +
                m.glyph +
                '</span><div class="row" style="margin:0"><h3>' +
                m.name +
                '</h3><span class="gold">' +
                levels[r] +
                '</span></div><p class="desc">' +
                m.note +
                '</p><div class="tip">' +
                m.gain +
                '</div><div class="row">' +
                btn('equip' + i + j, on ? '已装备' : '装备', on, on) +
                btn('rank' + i + j, r === 3 ? '已圆满' : '修炼 · ' + n, false, s.xp < n) +
                '</div></div>'
              )
            })
            .join('') +
          '</div>',
      )
      .join('')
    html += actions(btn('back', '返回'), btn('start', '行走江湖', true))
  } else if (mode === 'settings') {
    html =
      title('系统设置', '江 湖 行 囊') +
      line +
      '<div class="settings"><div class="row">乐声与音效<input id="volume" type="range" min="0" max="100" value="' +
      Math.round(s.volume * 100) +
      '"></div>' +
      [
        ['画面品质', 'quality', ['流畅', '标准', '精细'][s.quality]],
        ['受击震动', 'shake', s.shake ? '开启' : '关闭'],
        ['战斗按键提示', 'aid', s.aid ? '开启' : '关闭'],
        ['屏幕模式', 'fullscreen', document.fullscreenElement ? '退出全屏' : '进入全屏'],
      ]
        .map(([n, k, v]) => '<div class="row">' + n + btn(k, v) + '</div>')
        .join('') +
      '</div>' +
      keymap +
      actions(btn('back', '返回', true))
  } else if (mode === 'look') {
    const [name, text] = [
      ['沈行舟', '一顶箬笠，一袭青衫。<br>故人托他携剑上山，赴十年之约。'],
      ['赤衣卫', '赤霞寨的劫道剑客。<br>两人常错开出招，须留意身后。'],
      ['听雨使', '灰衣斗笠，踏雨无声。<br>待其出招之时，弹反可破其势。'],
      ['谢孤鸿', '问雪峰上，白衣独立。<br>气血过半后，剑招愈发凌厉。'],
    ][model]
    html =
      title(name, '侠 客 鉴 赏　 /　0' + (model + 1)) +
      line +
      '<p>' +
      text +
      '</p><div class="tip">拖动旋转　·　滚轮缩放<br>上下拖动可调整视角</div>' +
      actions(btn('prev', '上一位'), btn('nextModel', '下一位')) +
      actions(btn('hat', '斗笠开关', false, model === 1 || model === 3), btn('back', '返回', true))
  } else if (mode === 'pause') {
    html =
      title('暂歇片刻', d.currentName() + '　 /　第 ' + s.day + ' 日') +
      kit(s) +
      line +
      keymap +
      '<div class="tip">进度自动保存。拖动右键或中键转动镜头，滚轮调节远近。远离对手即可脱身。</div>' +
      actions(
        btn('home', '保存退出'),
        btn('settings', '系统设置'),
        btn('map', '江湖地图'),
        btn('resume', '继续探索', true),
      )
  }
  area.innerHTML = '<section class="sheet">' + html + '</section>'
}
const bar = (name) => '<div class="bar ' + name + '"><i id="' + name + '"></i></div>'
export function setupHUD(s, d) {
  $('hud').innerHTML =
    '<div class="vitals"><div class="row"><h3>沈行舟</h3><span id="hpText"></span></div>' +
    bar('hp') +
    bar('qi') +
    bar('focus') +
    '<div class="details" id="details"></div></div>' +
    '<div class="objective"><h2>' +
    '<span id="place"></span>' +
    '</h2><div id="goal"></div></div><div class="combo" id="combo"></div>' +
    '<div class="help" id="keys"></div><canvas id="compass" width="334" height="334"></canvas><div id="guide"></div><div id="prompt"></div><div class="skills" id="moves">' +
    [
      ['疾势', '左键 / J'],
      ['守势', '右键 / K'],
      ['破势', 'L'],
      ['闪避', 'Ctrl'],
      ['万剑归宗', 'F'],
    ]
      .map(
        ([t, k], i) =>
          '<div id="skill' +
          i +
          '"><strong>' +
          t +
          '</strong>' +
          (s.aid ? '<kbd>' + k + '</kbd>' : '') +
          '</div>',
      )
      .join('') +
    '</div>'
  $('tags').innerHTML = d.foes
    .map(
      (e) =>
        '<div class="foe" id="foe' +
        e.index +
        '"><span></span>' +
        bar('e' + e.index) +
        bar('posture' + e.index).replace('bar posture', 'bar posture posture') +
        '</div>',
    )
    .join('')
}
function width(k, n) {
  $(k).style.width = Math.max(0, n) + '%'
}
function content(k, v) {
  if ($(k).innerHTML !== v) $(k).innerHTML = v
}
export function updateHUD(d, fx) {
  let p = d.p
  width('hp', (p.hp / p.max) * 100)
  width('qi', p.qi)
  width('focus', p.focus)
  content('hpText', p.hp + ' / ' + p.max)
  content('details', '真气 ' + Math.floor(p.qi) + '　 ·　剑意 ' + p.focus + ' / 100')
  content('combo', d.hits > 1 ? '<b>' + d.hits + '</b> 连击' : '')
  ;['attack', 'guard', 'heavy', 'dash', 'ult'].forEach(
    (a, i) =>
      ($('skill' + i).className =
        p.action === a || (i === 4 && p.focus === 100)
          ? 'ready'
          : i === 4 || (i === 2 && p.qi < 30) || (i === 3 && (p.dashCD || p.qi < d.stats.dash))
            ? 'dim'
            : ''),
  )
  for (let e of d.foes) {
    let el = $('foe' + e.index)
    if (!e.hp) {
      el.hidden = true
      continue
    }
    fx.locate(el, fx.point(e.x, e.y + (e.id === 3 ? 3.27 : 2.88), e.z))
    width('e' + e.index, (e.hp / e.max) * 100)
    width('posture' + e.index, e.posture)
    let text =
      e.action === 'broken'
        ? '<em>破绽</em>'
        : e.action === 'wind'
          ? '<em>' + (e.nova ? '回风斩' : e.power ? '重斩' : '出招') + '</em>'
          : e.shield
            ? '<em class="ward">架剑 · 用破势</em>'
            : ['', '赤衣卫', '听雨使', e.enraged ? '谢孤鸿 · 狂澜' : '谢孤鸿'][e.id]
    if (el.firstChild.innerHTML !== text) el.firstChild.innerHTML = text
  }
}

function mapDraw(canvas, d, yaw, small = false) {
  const p = d.p,
    s = d.save,
    size = canvas.width,
    c = canvas.getContext('2d'),
    scale = size / (small ? 78 : 384)
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, size, size)
  c.fillStyle = small ? '#18262be8' : '#e4d0a6'
  c.fillRect(0, 0, size, size)
  c.translate(size * 0.5, size * 0.5)
  c.scale(scale, scale)
  if (small) c.translate(-p.x, -p.z)
  const path = (pts, color, width) => {
    c.beginPath()
    for (let [x, z] of pts) c.lineTo(x, z)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function dot(x, z, r, col) {
    c.beginPath()
    c.arc(x, z, r, 0, Math.PI * 2)
    c.fillStyle = col
    c.fill()
  }
  c.lineCap = 'round'
  if (!small) {
    const rnd = (i) => (((Math.sin(i * 128.413) * 4567.89) % 1) + 1) % 1
    for (let i = 0; i < 6100; i++) {
      c.fillStyle = '#916f4221'
      c.fillRect(rnd(i) * 384 - 192, rnd(-i) * 384 - 192, rnd(i + 30), 0.3)
    }
    for (let i = 0; i < 750; i++) {
      let x = rnd(i) * 384 - 192,
        z = rnd(i + 28) * 384 - 192
      if (Math.abs(x) < 157 && Math.abs(z) < 153 && z > -81 && x > -67) continue
      let r = 2 + rnd(i * 3) * 9
      c.beginPath()
      c.moveTo(x - r, z)
      c.lineTo(x, z - r * 1.34)
      c.lineTo(x + r, z)
      c.fillStyle = z < -82 ? '#485f6836' : x < -74 && z > 68 ? '#b0533626' : '#445f4930'
      c.fill()
    }
    c.strokeStyle = '#866239'
    c.lineWidth = 0.55
    c.strokeRect(-188, -188, 376, 376)
    c.fillStyle = '#8d4f32'
    c.font = '8px serif'
    c.textAlign = 'center'
    c.fillText('北', 0, -174)
  }
  const water = small ? '#41798d' : '#739a9b'
  path(
    Array.from({ length: 101 }, (_, i) => [river(i * 4 - 200), i * 4 - 200]),
    water,
    small ? 13 : 12.5,
  )
  dot(128, 143, 16, water)
  for (let list of roads) path(list, small ? '#c0a579' : '#946b3c', small ? 1.27 : 1.07)
  for (let o of camps)
    if (!s.defeated.includes(o.key)) dot(o.x, o.z, small ? 1.54 : 2.49, small ? '#fc7056' : '#9a281d')
  for (let o of towns) {
    const found = s.visited.includes(o.i)
    if (small) {
      dot(o.x, o.z, 1.51, '#ffcc78')
      continue
    }
    dot(o.x, o.z, 4.19, '#f8edcc')
    dot(o.x, o.z, 3.17, found ? '#8b2116' : '#6d573e')
    dot(o.x, o.z, 1.52, found ? '#ffd99a' : '#e9d6ad')
    c.font = 'bold 7.2px "Microsoft YaHei"'
    c.textAlign = 'center'
    c.lineWidth = 2.7
    c.strokeStyle = '#eadab7'
    c.strokeText(o.name, o.x, o.z - 6)
    c.fillStyle = found ? '#8b2116' : '#302d29'
    c.fillText(o.name, o.x, o.z - 6)
  }
  if (small) {
    for (let o of objects) {
      if (s.found.includes(o.key) || distance(o, p) > 42) continue
      dot(
        o.x,
        o.z,
        o.type === 'npc' ? 1.03 : 0.68,
        o.type === 'npc' ? '#fff4bb' : o.type === 'herb' ? '#70f2b5' : '#e8a045',
      )
    }
  }
  let dest = destination(s, p)
  if (dest) {
    c.beginPath()
    c.arc(dest.x, dest.z, small ? 2.36 : 6, 0, 6.29)
    c.lineWidth = small ? 0.5 : 1.4
    c.strokeStyle = small ? '#fffeb1' : '#116c65'
    c.stroke()
    if (!small) {
      c.setLineDash([2, 3])
      path(
        [
          [p.x, p.z],
          [dest.x, dest.z],
        ],
        '#257a7a',
        0.83,
      )
      c.setLineDash([])
    }
  }
  c.save()
  c.translate(p.x, p.z)
  c.rotate(yaw)
  c.scale(small ? 0.65 : 1.11, small ? 0.65 : 1.11)
  c.beginPath()
  c.moveTo(0, -5.7)
  c.lineTo(3.6, 3.9)
  c.lineTo(0, 2.03)
  c.lineTo(-3.6, 3.9)
  c.closePath()
  c.lineWidth = 1
  c.strokeStyle = '#fff4d9'
  c.stroke()
  c.fillStyle = small ? '#72e5ff' : '#136075'
  c.fill()
  c.restore()
  if (small) {
    c.fillStyle = '#ffecb5'
    c.textAlign = 'center'
    c.font = 'bold 4px serif'
    c.fillText('北', p.x, p.z - 33.6)
  }
}
export function atlas(d, yaw, selected) {
  const s = d.save,
    near = typeof selected === 'number' ? towns[selected] : null
  $('panel').innerHTML =
    '<div class="map-layout"><canvas width="1280" height="1280" id="atlas"></canvas><div class="map-side">' +
    title('千山舆图', '已 至　' + s.visited.length + ' / ' + towns.length) +
    '<p class="tip">点击地点查看详情，点击空地设下路标。</p><div class="town-list">' +
    towns.map((t) => btn('select:' + t.i, t.name, selected === t.i)).join('') +
    '</div><div class="place-card">' +
    (near
      ? '<h3>' +
        near.name +
        '　' +
        (s.visited.includes(near.i) ? '已至' : '未至') +
        '</h3><p>' +
        near.note +
        '</p>'
      : '<h3>' +
        (destination(s, d.p)?.name || '自由行走') +
        '</h3><p>青色箭头标示你和镜头的方向。红点是山贼出没处，可绕行。走访过的地点可以快行。</p>') +
    '</div>' +
    (near
      ? actions(
          btn('pin:' + near.i, '标记', true),
          btn('warp:' + near.i, '快行', false, !s.visited.includes(near.i) || !!d.active),
        )
      : actions(btn('unpin', '取消路标', false, s.track === null))) +
    actions(btn('book', '行囊见闻'), btn('resume', '收起', true)) +
    '</div></div>'
  mapDraw($('atlas'), d, yaw)
}
export function journal(d) {
  const s = d.save
  let jobsHTML = jobs
    .map((j) => {
      let done = s.contracts[j.id] === 'done',
        npc = byKey(j.giver),
        active = s.contracts[j.id] === 'active'
      return (
        '<article><div><h3>' +
        j.name +
        '　<small>' +
        (done ? '已了结' : active ? '已应下' : '江湖传闻') +
        '</small></h3><p>' +
        (done ? j.done : active ? j.ask : '向 ' + npc.name + ' 打听消息。') +
        '</p></div>' +
        (!done
          ? btn('guide:' + (active ? j.id : npc.key), '指路', s.track === (active ? j.id : npc.key))
          : '') +
        '</article>'
      )
    })
    .join('')
  const extras = [
    s.mercy === 'carry'
      ? '拾到何记行李，交给长乐集的何九。'
      : s.mercy === 'return'
        ? '物归原主，何记记下了这份人情。'
        : s.mercy === 'take'
          ? '在桥东的行囊中取得 72 钱。'
          : '',
    s.moonArt ? '月下回锋 · 弹反额外获得 10 点剑意。' : '',
    s.melody ? '鹤凌空 · 轻功可三段腾空。' : '',
  ].filter(Boolean)
  let records =
    extras.map((t) => '<p class="entry">' + t + '</p>').join('') +
    finds
      .filter((o) => s.found.includes(o.key) && o.text && o.type !== 'relic')
      .map((o) => '<p class="entry"><b>' + o.name + '</b>　' + o.text + '</p>')
      .join('')
  $('panel').innerHTML =
    '<div class="sheet journal">' +
    title('江湖见闻', '侠 名　' + s.repute + '　·　修 为　' + s.xp) +
    statline([
      ['银钱', s.coins],
      ['碧心草', s.herbs],
      ['银鳞鱼', s.fish],
      ['回春散', s.potions],
      ['寻宝', s.found.filter((k) => k.startsWith('chest')).length + '/12'],
    ]) +
    '<div class="ledger">' +
    jobsHTML +
    '</div>' +
    actions(
      btn('map', '舆图'),
      btn('learn', '武学修炼', false, !!d.active),
      btn('use', '服药', false, !s.potions || d.p.hp === d.p.max),
      btn('resume', '返回江湖', true),
    ) +
    (records ? line + '<h3>随手录</h3>' + records : '') +
    '</div>'
}
export function dialog(d, o, message = '') {
  const s = d.save
  let choices = [],
    words = message || o.words || o.text
  if (o.type === 'npc') {
    if (o.key === 'shop' && s.mercy === 'carry') choices.push(btn('returnBag', '物归原主', true))
    const job = jobs.find((j) => j.giver === o.key),
      ready = jobs.find(
        (j) => (j.end || j.giver) === o.key && s.contracts[j.id] === 'active' && jobReady(s, j.id),
      )
    if (ready) choices.push(btn('hand:' + ready.id, '交付 · ' + ready.name, true))
    if (job && !s.contracts[job.id]) choices.push(btn('accept:' + job.id, '应下 · ' + job.name, true))
    if (job && s.contracts[job.id] === 'active' && !ready)
      choices.push(btn('guide:' + job.id, '追踪委托', true))
    if (!message && job && s.contracts[job.id] === 'done') words = job.done
    if (['inn', 'shop', 'doctor'].includes(o.key))
      choices.push(btn('buy', '回春散 · 15 钱', false, s.coins < 15))
    if (o.key === 'doctor') choices.push(btn('craft', '制药 · 2 株草', false, s.herbs < 2))
    if (o.key === 'inn') choices.push(btn('rest', '歇到明早'), btn('evening', '等到夜里'))
    if (o.key === 'master') choices.push(btn('challenge', '切磋剑法', true))
    if (o.key === 'boat') choices.push(btn('ferry', '乘舟到青溪镇'))
  } else if (o.type === 'relic' && !s.found.includes(o.key)) {
    if (o.key === 'relic0') choices.push(btn('relic:moon', '借月观镜', true))
    if (o.key === 'relic1') choices.push(btn('relic:return', '送还失主', true), btn('relic:take', '取走钱串'))
    if (o.key === 'relic2')
      choices.push(btn('relic:1', '低弦'), btn('relic:2', '中弦'), btn('relic:3', '高弦'))
  } else if (o.type === 'rest') {
    words = '歇到明早，气血和真气回满。山间会长出新草，路上也会有新的劫匪。'
    choices.push(btn('rest', '歇到明早', true), btn('evening', '等到夜里'))
  }
  $('panel').innerHTML =
    '<div class="conversation"><small>' +
    (o.role || d.currentName()) +
    '</small><h2>' +
    o.name +
    '</h2><p>' +
    words +
    '</p>' +
    actions(...choices, btn('resume', '告辞')) +
    '</div>'
}
export function roamHUD(d, fx, yaw, t, labels) {
  const s = d.save,
    p = d.p
  updateHUD(d, fx)
  content('place', d.currentName())
  content(
    'goal',
    '第 ' +
      s.day +
      ' 日　' +
      String(Math.floor(s.hour)).padStart(2, '0') +
      ':' +
      String(Math.floor((s.hour % 1) * 60)).padStart(2, '0'),
  )
  $('moves').hidden = !d.active
  content(
    'keys',
    !s.aid
      ? ''
      : d.active
        ? '<kbd>Tab</kbd> 换敌　<kbd>R</kbd> 回春散 ×' + s.potions
        : '<kbd>WASD</kbd> 移动　 <kbd>Shift</kbd> 疾行　 <kbd>空格</kbd> 轻功　 <kbd>右键拖动</kbd> 视角<br><kbd>M</kbd> 舆图　<kbd>B</kbd> 见闻　<kbd>T</kbd> 修炼　<kbd>Z</kbd> 潜行　<kbd>Esc</kbd> 暂歇',
  )
  let obj = d.interactable()
  $('prompt').hidden = !obj
  if (obj)
    content(
      'prompt',
      '<kbd>E</kbd> ' +
        {
          npc: '交谈',
          chest: '开启',
          herb: '采集',
          tablet: '参悟',
          box: '拾取',
          lore: '阅读',
          fish: '垂钓',
          rest: '歇脚',
          relic: '查看',
        }[obj.type] +
        '　' +
        obj.name,
    )
  let dest = destination(s, p)
  if (dest) {
    let a = delta(yaw, angle(p, dest))
    content(
      'guide',
      '<span style="transform:rotate(' +
        a +
        'rad)">➤</span> ' +
        dest.name +
        '　' +
        Math.ceil(distance(p, dest)) +
        ' 米',
    )
  } else content('guide', '')
  if (!d.lastCompass || t - d.lastCompass > 0.066) {
    mapDraw($('compass'), d, yaw, true)
    d.lastCompass = t
  }
  for (let { o, el, v } of labels) {
    let r = distance(o, p)
    if (r > (o.type === 'npc' ? 17 : 11) || s.found.includes(o.key) || d.active) {
      el.hidden = true
      continue
    }
    fx.locate(el, v)
    el.style.opacity = clamp01((o.type === 'npc' ? 17 : 11) - r)
  }
}
function clamp01(v) {
  return Math.max(0, Math.min(1, v))
}
