export async function profileCheck({ J, begin, full }) {
  const { game: g, ui } = J(), bad = [];
  const size = [innerWidth, innerHeight], scale = ui.set.scale;
  const check = (v, m) => { if (!v) bad.push(m); };
  const click = label => [...ui.win.querySelectorAll('button')].find(b => b.textContent === label)?.click();
  const read = k => ui.win.querySelector('[data-stat="' + k + '"]')?.textContent;
  function inspect() {
    ui.open('menu');
    click('人物');
    const p = g.player, st = g.stats;
    check(g.paused && ui.kind === 'profile', '菜单没打开人物页');
    check(read('hp') === Math.ceil(p.hp) + ' / ' + st.maxHp && read('qi') === Math.ceil(p.qi) + ' / ' + st.maxQi, '气血或内力错误');
    check(+read('atk') === +st.atk.toFixed(2) && +read('regen') === +g.qiRegen().toFixed(2), '攻击或回气与实战不符');
    check(ui.win.textContent.includes('第 ' + g.save.lv + ' 重'), '境界未更新');
    const body = ui.win.querySelector('.body');
    check(body.scrollWidth <= body.clientWidth + 1, '人物页横向溢出');
  }
  try {
    if (window.__setViewport) await window.__setViewport(1024, 600);
    ui.set.scale = 125;
    ui.size();
    begin(full({ lv: 2, inner: 'chunyang', map: 'grove', main: 3 }));
    const p = g.player;
    p.qi = 43;
    g.hurtPlayer(24, { x: p.x + 1, z: p.z }, { el: 'poison' });
    g.buff('wine', 20, '杏花酒');
    g.calc();
    inspect();
    check(ui.win.textContent.includes('中毒') && ui.win.textContent.includes('杏花酒') && p.hp < g.stats.maxHp, '伤势和增减益缺失');
    click('返回菜单');
    check(g.paused && ui.kind === 'menu', '返回未保持暂停');
    click('继续');
    check(!g.paused, '无法继续');
    const atk = g.stats.atk;
    g.toggleArm();
    inspect();
    check(+read('atk') < atk, '收剑后攻击未变');
    ui.close();
    g.gainXp(240);
    inspect();
    check(g.save.lv > 2 && read('sp') === String(g.save.sp), '升级后修为未更新');
    ui.close();
    g.persist(true);
    begin(JSON.parse(localStorage.getItem('jianyin25-3')));
    inspect();
    check(!ui.win.textContent.includes('杏花酒') && !ui.win.textContent.includes('中毒'), '读档带回了过期状态');
    ui.close();
    ui.settings();
    const version = ui.win.querySelector('.build-version');
    check(version?.textContent === '当前版本 v' + window.__buildVersion, '版本不符');
    const body = ui.win.querySelector('.body');
    check(body.scrollHeight <= body.clientHeight + 1, '小窗口设置首页有控件被遮挡');
    if (version) {
      const rect = version.getBoundingClientRect(), close = ui.win.querySelector('.x').getBoundingClientRect();
      check(rect.top >= 0 && rect.right < close.left && rect.bottom <= ui.win.querySelector('.body').getBoundingClientRect().top, '版本遮挡控件');
    }
    click('画面');
    const setting = id => ui.win.querySelector('[data-setting="'+id+'"]');
    const prefs = ['q','fps','scenery','dof','bloom','atmosphere','cameraSize','inkWash'];
    check(prefs.every(k=>setting(k)) && body.scrollWidth<=body.clientWidth+1 && body.scrollHeight<=body.clientHeight+1,
      '画面设置缺项或小窗口被遮挡');
    const select = (id,value) => {
      const el=setting(id);
      el.value=String(value);
      el.dispatchEvent(new Event('change'));
    };
    const v=g.view;
    if(setting('inkWash')){
      const wash=v.ter.mesh.material.uniforms.uWash;
      check(ui.set.inkWash===true && wash.value===1,'默认画风不是淡彩水墨');
      select('inkWash',false);
      check(wash.value===0 && ui.set.inkWash===false,'没有恢复原画色彩');
      select('inkWash',true);
      check(wash.value===1 && ui.set.inkWash===true,'没有切回水墨');
    }
    if (setting('cameraSize')) {
      check(ui.set.cameraSize===80 && v.cam.zoom===.8,'默认镜头没有采用八成比例');
      const p=g.player;
      const measure=percent=>{
        select('cameraSize',percent);
        for(let i=0;i<25;i++) v.look(p.x,p.gy,p.z-1.6,.05,true);
        const foot=v.projectActor(p,0), head=v.projectActor(p,2);
        const a=v.project(p.x-3,p.gy+4,p.z-8), b=v.project(p.x+3,p.gy+4,p.z-8);
        const pick=v.pick(foot.x,foot.y,p.gy);
        check(Math.hypot(pick.x-p.x,pick.z-p.z)<.001,'缩放后鼠标地面选点偏移');
        return [foot.y-head.y,b.x-a.x];
      };
      const original=measure(100);
      for (const percent of [90,80]) {
        const size=measure(percent);
        check(size.every((n,i)=>Math.abs(n/original[i]-percent/100)<.001),
          '人物和远景没有按同一比例缩放 '+percent);
      }
    }
    if (setting('dof')) {
      const q=ui.set.q;
      select('q',0);
      check(setting('dof').disabled && !v.rtMain.depthTexture && !v.grade.uBloom.value,'流畅画质还在做景深或泛光');
      select('q',1);
      select('dof',false);
      check(!v.rtMain.resolveDepthBuffer && !v.grade.uDof.value && v.grade.uBloom.value>0,'关闭景深影响了泛光');
      select('dof',true);
      select('bloom',false);
      check(v.rtMain.depthTexture && v.grade.uDof.value>0 && !v.grade.uBloom.value,'关闭泛光影响了景深');
      select('bloom',true);
      select('q',q);
    }
  } finally {
    ui.close();
    if (window.__setViewport) await window.__setViewport(...size);
    ui.set.scale = scale;
    ui.size();
  }
  return bad;
}
