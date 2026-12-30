import { checkTravelWidth } from './case-axis.js';

// 动作流畅检查：验证角色图集帧数密度、贴图尺寸上限、连续衣摆/躯干驱动与多帧出招过渡

export function motion({ J, begin, full, steps }) {
  const { game: g, view, A, POSE, makeFoe } = J();
  const bad = [];
  const check = (v, m) => { if (!v) bad.push(m); };

  // 一、检查图集尺寸与加密帧数
  for (const [k, m] of Object.entries(A.meta.char)) {
    const im = A.tex[k].image;
    check(im.width <= 4096 && im.height <= 4096, `${k} 图集尺寸超限 ${im.width}×${im.height}`);
    if (m.bout) {
      // 直接读成品，防止裁袖、缩小或图集换行后握点落到透明区。
      const canvas = new OffscreenCanvas(im.width,im.height);
      const ctx = canvas.getContext('2d', {willReadFrequently:true});
      ctx.translate(0,im.height);
      ctx.scale(1,-1);
      ctx.drawImage(im,0,0);
      const w = im.width/m.cols, h = im.height/m.rows;
      for (let i=m.bout.side[0]; i<m.n; i++) {
        const [x,y] = m.hand[i];
        const u = Math.floor((i%m.cols+.5+x/640)*w);
        const v = Math.floor((Math.floor(i/m.cols)+(500-y)/512)*h);
        const pixels = ctx.getImageData(u-1,v-1,3,3).data;
        let ink = 0;
        for (let j=3; j<pixels.length; j+=4) if (pixels[j]>127) ink++;
        check(ink>=6,k+' 第 '+i+' 帧握点离开掌心');
      }
      canvas.width = 1;
    }
    if (k === 'hero') {
      const P = POSE.hero;
      const hold = P.hold;
      check(m.n === P.exchange.end && P.exchange.raise===P.trail.draw+P.trail.count && P.trail.stride===hold.bow+hold.count && P.stride.count >= 16 && P.cut.count >= 14,
        '主角走跑、出招或持械图集不完整');
      // 量成品纹理的透明度，防止坐标表本身对得上，画出来的拳心却是空的。
      const canvas = new OffscreenCanvas(im.width, im.height);
      const ctx = canvas.getContext('2d', {willReadFrequently:true});
      ctx.translate(0,im.height);
      ctx.scale(1,-1);
      ctx.drawImage(im,0,0);
      const w = im.width/m.cols, h = im.height/m.rows;
      for (let f = P.stride.side[0]; f < m.n; f++) {
        const hands = [m.hand[f]];
        if (f >= P.cut.first && f < P.cut.exit) hands.push(m.off[f]);
        for (const hand of hands) {
          if (!hand) { bad.push('主角第 '+f+' 帧缺少手位'); continue; }
          const x = (f % m.cols + .5 + hand[0]/640)*w;
          const y = (Math.floor(f/m.cols) + (500-hand[1])/512)*h;
          const pixels = ctx.getImageData(x-1,y-1,3,3).data;
          let ink = 0;
          for (let i=3; i<pixels.length; i+=4) if (pixels[i] > 127) ink++;
          check(ink >= 6, '主角第 '+f+' 帧手位落到拳心之外');
        }
      }
      canvas.width = 1;
      const layers=A.tex.hero.userData;
      check(A.tex.heroSteps && A.tex.heroSteps===layers.steps && m.cels,'主角独立画格没有随人物就绪');
      check(A.tex.heroOblique && A.tex.heroOblique===layers.oblique && m.oblique && m.links,
        '斜向与收步画格没有随人物就绪');
      // 只在两只靴子分开时取样。沿鞋跟到前掌量成品轮廓，排除圆弧鞋尖。
      function sole(art,frame,cell) {
        const {feet,air,rect:[cx,bottom,,h]}=cell;
        if (Math.abs(feet[0]-feet[2])<100) return;
        const k=h/512;
        for (const j of [0,2]) {
          const left=Math.round(cx+(feet[j]-9)*k);
          const floor=art.height-bottom-h+feet[j+1]*k;
          const y=Math.round(floor-22*k), w=Math.round(39*k), n=Math.ceil(38*k);
          const data=ctx.getImageData(left,y,w,n).data;
          const edge=[];
          for (let col=0;col<w;col++) for (let row=n-1;row>=0;row--) {
            if (data[(row*w+col)*4+3]>127) {edge.push([col,row]);break;}
          }
          check(edge.length>=w-1,'主角第 '+frame+' 帧靴底不完整');
          const mean=edge.reduce((sum,[x])=>sum+x,0)/edge.length;
          const xx=edge.reduce((sum,[x])=>sum+(x-mean)**2,0);
          const xy=edge.reduce((sum,[x,v])=>sum+(x-mean)*v,0);
          const angle=Math.abs(Math.atan(xy/xx))*180/Math.PI;
          check(angle<(air[j/2]?16:10),'主角第 '+frame+' 帧靴尖弯曲 '+angle.toFixed(1));
          const contact=Math.max(...edge.map(([,v])=>v))+y+1;
          if (!air[j/2]) check(Math.abs(contact-floor)<1.5,'主角第 '+frame+' 帧靴底没有踩实');
        }
      }
      function verify(art,sets) {
        check(art.width===art.height && art.width<=4096,'主角独立图集尺寸超限');
        canvas.width=art.width;
        canvas.height=art.height;
        ctx.translate(0,art.height);
        ctx.scale(1,-1);
        ctx.drawImage(art,0,0);
        for (const table of sets) for (const [frame,cells] of Object.entries(table)) {
          const moving=(frame>=P.stride.side[0] && frame<P.cut.first) ||
            (frame>=P.trail.stride && frame<P.trail.side);
          if (moving) check(cells.length>=4,'主角第 '+frame+' 帧缺少过渡步');
          for (const cell of cells) {
            const {rect:[cx,bottom,r,h],hand:[dx,dy],pad=0}=cell;
            if (moving && !pad) sole(art,frame,cell);
            check(cx>=r && cx+r<=art.width && bottom>=0 && bottom+h<=art.height,
              '主角第 '+frame+' 帧越出图集');
            const k=h/(512+pad);
            const x=cx+dx*k, y=art.height-bottom-(dy+12+pad)*k;
            const pixels=ctx.getImageData(Math.floor(x)-1,Math.floor(y)-1,3,3).data;
            let ink=0;
            for (let i=3; i<pixels.length; i+=4) if (pixels[i]>127) ink++;
            check(ink>=6 && Math.abs(cx-x)<r,'主角第 '+frame+' 帧独立画格的握点落到掌外');
          }
        }
        canvas.width=1;
      }
      if (layers.steps && m.cels) verify(layers.steps.image,[m.cels]);
      if (layers.oblique && m.oblique && m.links) {
        const transitions={};
        for(const dir of ['side','front','back','away','toward']) {
          check(m.links[dir]?.length===2,dir+' 接步姿势缺失');
          for (const [i,group] of m.links[dir].entries()) {
            check(group.change.length===16 && group.stop.length>=2,dir+' 接步姿势不足');
            transitions[dir+i]=[...group.change,...group.stop.flat()];
          }
        }
        verify(layers.oblique.image,[m.oblique.away,m.oblique.toward,transitions]);
      }
      check(P.warm?.length >= 12, `hero 持兵器走路帧数不足（${P.warm?.length}）`);
      check(P.windSeq?.length >= 3 && P.strikeSeq?.length >= 3, 'hero 空手蓄势/出击缺少多帧序列');
      for (let i = 0; i < 10; i++) {
        check(!!m.hand?.[String(P.swing + i)], `hero 挥兵器第 ${P.swing + i} 帧缺手位`);
      }
    } else {
      check(Array.isArray(m.walk) && m.walk[1] >= 12, `${k} 走路帧数不足 12：${JSON.stringify(m.walk)}`);
      if (m.run) check(Array.isArray(m.run) && m.run[1] >= 10, `${k} 跑步帧数不足 10：${JSON.stringify(m.run)}`);
    }
  }
  for (const k of ['chief', 'scout', 'youth', 'raider', 'lady']) {
    const m = A.meta.char[k];
    check(Array.isArray(m.wind) && m.wind[1] >= 3, `${k} 蓄势帧数不足 3`);
    check(Array.isArray(m.strike) && m.strike[1] >= 3, `${k} 出招帧数不足 3`);
    check(Array.isArray(m.hurt) && m.hurt[1] >= 2, `${k} 受击帧数不足 2`);
  }

  // 二、拦截绘制数据，验证实时奔跑衣摆、出招蓄势/前送驱动与多帧过渡
  const raw = view.sprite;
  const frameOf = (s, key) => {
    const m = A.meta.char[key];
    const col = Math.round(s.uv[0] * m.cols);
    const row = Math.round((1 - s.uv[1] - 1 / m.rows) * m.rows);
    return row * m.cols + col;
  };
  let samples = [];
  view.sprite = function (key, s) {
    if (key === 'hero' || key === 'chief') {
      samples.push({ key, f: frameOf(s, key), w: Math.abs(s.w * s.face), hem: s.hem || 0, drive: s.drive || 0 });
    }
    return raw.call(this, key, s);
  };

  try {
    // 1. 主角奔跑衣摆后飘
    begin(full({ map: 'town', weapon: 'iron', armed: true }));
    g.foes = [];
    const p = g.player;
    g.place(p, 0, 2);
    samples = [];
    g.keys.add('ShiftLeft');
    g.keys.add('KeyD');
    steps(35);
    g.keys.clear();
    const runHems = samples.filter(q => q.key === 'hero').map(q => q.hem);
    check(runHems.some(v => v < -0.02), `奔跑时衣摆未向后飘动（最小 ${Math.min(...runHems).toFixed(3)}）`);

    // 2. 主角持剑普攻：多帧挥砍 + 躯干后蓄/前送 + 宽度恒定
    steps(20);
    samples = [];
    p.act = null;
    p.combatT = 4;
    p.aim = 0;
    p.face = 1;
    p.comboGap = 9;
    g.mouse.x = view.w * 0.78;
    g.mouse.y = view.h * 0.5;
    g.tap();
    steps(26);
    const heroAtk = samples.filter(q => q.key === 'hero');
    const widths = new Set(heroAtk.map(q => q.w.toFixed(3)));
    const { first, count } = POSE.hero.cut;
    const swingFrames = new Set(heroAtk.filter(q => q.f >= first && q.f < first + count).map(q => q.f));
    const drives = heroAtk.map(q => q.drive);
    check(widths.size === 1, `出招时人物宽度发生挤压（${[...widths].join(',')}）`);
    check(swingFrames.size >= 10, `持剑普攻经过的挥砍帧太少（仅 ${swingFrames.size} 帧：${[...swingFrames]}）`);
    check(Math.min(...drives) < -0.005, `出招蓄势缺少向后蓄力驱动（最小 ${Math.min(...drives).toFixed(3)}）`);
    check(Math.max(...drives) > 0.02, `出手瞬间缺少向前驱动（最大 ${Math.max(...drives).toFixed(3)}）`);

    // 3. 主角拳掌普攻：经过多帧空手蓄势与出击序列
    begin(full({ map: 'town', weapon: 'fist', armed: false }));
    g.foes = [];
    const pf = g.player;
    g.place(pf, 0, 2);
    pf.combatT = 4;
    pf.aim = 0;
    pf.face = 1;
    pf.step = 3; // 第四下蓄势较长，易于观察完整多帧过渡
    pf.comboGap = 0;
    samples = [];
    g.tap();
    steps(32);
    const fistFrames = new Set(samples.filter(q => q.key === 'hero' && q.f >= first + 3*count && q.f < first + 4*count).map(q => q.f));
    check(fistFrames.size >= 11, `拳掌普攻经过的多帧动作不足（仅 ${fistFrames.size} 帧：${[...fistFrames]}）`);

    // 4. 敌人（赤沙寨主）挥刀：经过多帧蓄势与出招
    begin(full({ map: 'fort', main: 9 }));
    const f = makeFoe('chief', 16, 1, 12, { aggro: true, seen: 99, leashless: true, rest: 0 });
    f.boss = 0;
    f.moves = [{ t: 'slash', dmg: 1, r: 2.8, wind: .55, cd: 2, range: 3.2 }];
    g.foes = [f];
    g.place(g.player, 14, 1);
    g.place(f, 16, 1);
    samples = [];
    for (let i = 0; i < 80; i++) {
      g.player.hp = g.stats.maxHp;
      g.player.inv = 1;
      g.update(1 / 60);
    }
    const chiefRows = samples.filter(q => q.key === 'chief');
    const sweep = A.meta.char.chief.bout.sweep;
    const cWind = new Set(chiefRows.filter(q => q.f>=sweep && q.f<sweep+6).map(q => q.f));
    const cStrike = new Set(chiefRows.filter(q => q.f>=sweep+6 && q.f<sweep+14).map(q => q.f));
    check(cWind.size >= 5, `敌人蓄势未经过多帧过渡（${[...cWind]}）`);
    check(cStrike.size >= 7, `敌人出招未经过多帧过渡（${[...cStrike]}）`);
  } finally {
    view.sprite = raw;
    g.keys.clear();
  }

  checkTravelWidth(J(), begin, full, check);
  return bad;
}
