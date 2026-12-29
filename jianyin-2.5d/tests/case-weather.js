// 动态天气检查：七种天象切换、光照与粒子变化、暂停冻结、独立随机、存档恢复与设置切换
export async function weatherCheck({ J, begin, full, steps }) {
  const { game: g, ui, hud, view, T, WEATHER_DATA } = J();
  const { WEATHER_TYPES, WEATHER_ORDER, MAP_WEATHER, WEATHER_RULE } = WEATHER_DATA;
  const bad = [], check = (ok, m) => { if (!ok) bad.push(m); };
  const oldSize = [innerWidth, innerHeight], oldScale = ui.set.scale, oldWeather = ui.set.weather, oldAtm = ui.set.atmosphere;
  const rand = Math.random;

  try {
    // 1. 数据完整性
    for (const mapId of ['town', 'grove', 'valley', 'fort', 'temple', 'wudang', 'snow']) {
      const pool = MAP_WEATHER[mapId];
      check(Array.isArray(pool) && pool.length > 0, `${mapId} 缺少天气池`);
      for (const [id, w] of pool || []) {
        check(!!WEATHER_TYPES[id] && w > 0, `${mapId} 的天气项 ${id}/${w} 无效`);
      }
    }

    // 2. 初入场景保持晴朗基准，不偏离基础光照
    ui.set.weather = 'auto';
    ui.set.atmosphere = true;
    ui.applySet();
    begin(full({ map: 'town', flags: {} }));
    const info0 = g.weatherInfo();
    const base = view.baseLight;
    check(info0.id === 'clear' && info0.mode === 'auto', `初始天气应为晴朗自动，实际 ${JSON.stringify(info0)}`);
    check(!!base, 'view.baseLight 未建立');
    if (base) {
      const sunDiff = Math.abs(view.grade.uGain.value.x - base.gain[0]) + Math.abs(view.grade.uSat.value - base.sat);
      check(sunDiff < 1e-4, `晴朗天气偏离初始调色 ${sunDiff}`);
    }

    // 3. 各天气切换后光照和天气粒子生效
    const checkFx = (id, wantTypes, label) => {
      g.fx.list.length = 0;
      g.setWeather(id, true);
      steps(18);
      const list = g.fx.list.filter(p => p.weather);
      check(list.length > 0, `${label} 没有生成天气粒子`);
      for (const t of wantTypes) {
        check(list.some(p => p.type === t), `${label} 缺少粒子类型 ${t}`);
      }
      if (base && id !== 'clear') {
        const diff = Math.abs(view.grade.uGain.value.x - base.gain[0])
          + Math.abs(view.grade.uGain.value.z - base.gain[2])
          + Math.abs(view.grade.uSat.value - base.sat)
          + Math.abs(view.grade.uLift.value.x - base.lift[0]);
        check(diff > .02, `${label} 未改变画面色调`);
      }
    };
    checkFx('rain', [T.RAIN, T.RING], '细雨');
    checkFx('storm', [T.RAIN, T.RING], '雷雨');
    checkFx('fog', [T.SMOKE], '浓雾');
    checkFx('sand', [T.SMOKE, T.SPARK], '风沙');
    checkFx('snow', [T.SOFT], '飞雪');

    // 4. 暂停时不前进天气计时、不补发粒子；关闭薄雾与飞叶时不生成天气粒子
    g.setWeather('rain', true);
    g.fx.list.length = 0;
    const leftBefore = g.weather.left;
    g.paused = true;
    for (let i = 0; i < 20; i++) g.update(1 / 60);
    check(g.fx.list.filter(p => p.weather).length === 0, '暂停时仍生成了天气粒子');
    check(g.weather.left === leftBefore, '暂停时推进了天气计时');
    g.paused = false;

    ui.set.atmosphere = false;
    ui.applySet();
    g.fx.list.length = 0;
    steps(20);
    check(g.fx.list.filter(p => p.weather).length === 0, '关闭薄雾与飞叶后仍生成了天气粒子');
    ui.set.atmosphere = true;
    ui.applySet();

    // 5. 自动流转不使用 Math.random，并平滑过渡
    let calls = 0;
    Math.random = () => { calls++; return .5; };
    g.setWeather('clear', true);
    g.weather.left = .05;
    steps(6);
    check(calls === 0, `天气流转调用了 Math.random ${calls} 次`);
    check(g.weather.to !== 'clear', '天气到点后未自动切换');
    check(g.weather.mix > 0 && g.weather.mix < 1, `天气切换未平滑过渡 mix=${g.weather.mix}`);
    for (let i = 0; i < Math.ceil(WEATHER_RULE.blend * 60) + 10; i++) g.update(1 / 60);
    check(g.weather.mix === 1, '天气过渡结束后 mix 未回到 1');
    Math.random = rand;

    // 6. 存档与读档恢复当前天气
    g.setWeather('fog', true);
    g.persist(true);
    const saved = JSON.parse(localStorage.getItem('jianyin25-3'));
    check(saved?.flags?.weather?.id === 'fog', '存档未保存当前天气');
    begin(saved);
    check(g.weatherInfo().id === 'fog', `读档未恢复天气，实际 ${g.weatherInfo().id}`);

    // 7. 设置面板实时切换 & 1024×600 125% 缩放不溢出 & HUD 显示天气签
    if (window.__setViewport) await window.__setViewport(1024, 600);
    ui.set.scale = 125;
    ui.size();
    ui.settings();
    [...ui.win.querySelectorAll('button')].find(b => b.textContent === '画面')?.click();
    const sel = ui.win.querySelector('[data-setting="weather"]');
    const body = ui.win.querySelector('.body');
    check(!!sel, '画面设置里缺少天气下拉框');
    check(body.scrollHeight <= body.clientHeight + 1 && body.scrollWidth <= body.clientWidth + 1, '加入天气选项后 1024×600 画面设置溢出');
    if (sel) {
      check(sel.options.length === WEATHER_ORDER.length + 1, '天气选项数量不对');
      sel.value = 'sand';
      sel.dispatchEvent(new Event('change'));
      check(g.weatherInfo().id === 'sand' && g.weatherInfo().mode === 'fixed', '设置切换到风沙未实时生效');
      sel.value = 'auto';
      sel.dispatchEvent(new Event('change'));
      check(g.weatherInfo().mode === 'auto', '设置切回自动流转未生效');
    }
    ui.close();

    // HUD 文字核对
    g.setWeather('rain', true);
    const text = hud.text, said = [];
    hud.text = function (s, ...rest) { said.push(String(s)); return text.call(this, s, ...rest); };
    try { hud.draw(g, 1 / 60); } finally { hud.text = text; }
    check(said.includes('细雨'), '小地图旁未显示当前天气签「细雨」');
    check(!said.some(s => /undefined|null|NaN/.test(s)), '天气界面文字出现异常值');
  } finally {
    Math.random = rand;
    ui.close();
    ui.set.weather = oldWeather;
    ui.set.atmosphere = oldAtm;
    ui.set.scale = oldScale;
    ui.size();
    ui.applySet();
    if (window.__setViewport) await window.__setViewport(...oldSize);
  }
  return bad;
}
