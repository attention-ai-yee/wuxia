// 武学与兵器始终取自这一场交手所用的行迹。
export function makePlayer(s) {
  return {
    x: 0, z: 0, face: 1, dir: 'side', aim: 0, mouseAim: 0,
    facing: 0, faceHold: 0, holdAim: 0, comboFoe: null, autoTarget: null,
    sheet: 'hero', dist: 0, pose: 'idle', hp: 1, qi: 1, rage: s.rage || 0, kx: 0, kz: 0,
    ghosts: [], step: 0, comboGap: 9, normalRest: 0,
    combo: 0, dashN: 1, dashCd: 0, parryCd: 0,
    cds: {}, rad: .4, skills: s.skills,
    get inners() { return s.inners; },
    get inner() { return s.inner; },
    get weapon() { return s.weapon; },
    get armed() { return s.armed; },
    get jade() { return s.jade; }
  };
}
