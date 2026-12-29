// 举剑、卸力、挑开、移步与受创。时间按战斗秒计算，画格不决定防御生效时间。
export const EXCHANGE = {
  raise: 374, brace: 379, parry: 383, step: 388, hurt: 392, end: 396,
  angle: [
    2.55, 2.03, 1.41, .83, .36,
    .20, .09, .21, .32,
    .18, .48, .88, 1.10, .73,
    .38, .34, .31, .36,
    1.64, 1.94, 2.34, 2.59,
  ],
  lift: .103, lower: .132, slide: .96, hurtTime: .22,
  counter: 1.6,
  braceKeys: [0, .18, .53, .83],
  parryKeys: [0, .15, .35, .61, .81],
  hurtKeys: [0, .20, .50, .79],
  hitPulse: .107, heavyPulse: .158,
  recoil: .023, hardRecoil: .043, contactAngle: .078,
  recoverWalk: .064,
};
