// 用离线声轨验证播放分支。测试页即使没有启用扬声器，也要选变体并安排环境声。
export async function soundChoice({ J }) {
  const { game, SOUNDS, AMBIENT } = J();
  const bad = [];
  const off = new OfflineAudioContext(2, 4096, 44100);
  const sample = off.createBuffer(1, 256, 44100);
  sample.getChannelData(0)[0] = .25;
  const audio = new game.audio.constructor();
  let time = 0;
  audio.ctx = {
    state: 'running',
    get currentTime() { return time; },
    createBufferSource: () => off.createBufferSource(),
    createGain: () => off.createGain(),
    createStereoPanner: () => off.createStereoPanner(),
  };
  audio.sfx = off.createGain();
  audio.sfx.connect(off.destination);
  audio.amb = off.createGain();
  for (const key of ['hit_blade', 'swing_sword', 'bird']) {
    for (const file of SOUNDS[key].f) audio.buf[file] = sample;
  }
  for (const [file] of AMBIENT.town.loop) audio.buf[file] = sample;

  const random = Math.random;
  let used = 0;
  try {
    Math.random = () => { used++; return random(); };
    audio.ambient('town');
    audio.update(12, 0, 0);
    if (!audio.loops.length || audio.pick.bird == null) bad.push('环境声没有实际起播');
    let last;
    for (let i = 0; i < 6; i++) {
      time += .3;
      audio.play('swing_sword');
      audio.play('hit_blade', { x: 1, z: 0 });
      if (audio.pick.hit_blade === last) bad.push('刀剑命中音效连续重复');
      last = audio.pick.hit_blade;
    }
  } finally {
    Math.random = random;
  }
  if (used) bad.push('音效与环境声占用了 ' + used + ' 次战斗随机数');
  const track = await off.startRendering();
  if (!track.getChannelData(0).some(v => v !== 0)) bad.push('离线声轨没有命中声');
  return bad;
}
