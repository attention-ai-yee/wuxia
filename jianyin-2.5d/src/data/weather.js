// 动态天气数据：七种天象、各地权重与变化节奏。clear 保持全 1/0 恒等，避免改变初入场景的光照基准
export const WEATHER_ORDER = ['clear', 'cloudy', 'rain', 'storm', 'fog', 'sand', 'snow'];

export const WEATHER_TYPES = {
  clear: {
    name: '晴朗', tag: '晴', color: '#f3d999',
    sun: [1, 1, 1], shade: [1, 1, 1], fog: [1, 1, 1],
    fogNear: 0, fogFar: 0, fogMax: 0, lowFog: 0,
    gain: [1, 1, 1], lift: [0, 0, 0], sat: 1, haze: 0, wind: 1,
    rain: 0, snow: 0, dust: 0, mist: 0, leaf: 1, storm: 0,
    windAudio: 0, birdScale: 1,
  },
  cloudy: {
    name: '阴云', tag: '阴', color: '#cfd6dd',
    sun: [.84, .86, .9], shade: [.92, .95, 1.02], fog: [.92, .94, .97],
    fogNear: -1.5, fogFar: -3, fogMax: .04, lowFog: .08,
    gain: [.96, .97, 1.0], lift: [.01, .012, .02], sat: .88, haze: .015, wind: 1.2,
    rain: 0, snow: 0, dust: 0, mist: .03, leaf: 1.25, storm: 0,
    windAudio: .22, birdScale: .75,
  },
  rain: {
    name: '细雨', tag: '细雨', color: '#a8d6e8',
    sun: [.74, .8, .88], shade: [.84, .92, 1.04], fog: [.84, .9, .96],
    fogNear: -2.5, fogFar: -5, fogMax: .08, lowFog: .18,
    gain: [.92, .96, 1.03], lift: [.01, .016, .03], sat: .82, haze: .03, wind: 1.5,
    rain: 1, snow: 0, dust: 0, mist: .06, leaf: .5, storm: 0,
    windAudio: .5, birdScale: .25,
  },
  storm: {
    name: '雷雨', tag: '雷雨', color: '#9ac0ee',
    sun: [.58, .64, .76], shade: [.72, .8, .96], fog: [.7, .76, .86],
    fogNear: -3.5, fogFar: -8, fogMax: .12, lowFog: .25,
    gain: [.86, .9, 1.02], lift: [.01, .015, .038], sat: .74, haze: .045, wind: 2.2,
    rain: 1.85, snow: 0, dust: 0, mist: .09, leaf: .8, storm: 1,
    windAudio: 1, birdScale: 0,
  },
  fog: {
    name: '浓雾', tag: '浓雾', color: '#dfe5e0',
    sun: [.84, .86, .86], shade: [.96, .99, 1.0], fog: [.98, 1.0, .99],
    fogNear: -5.5, fogFar: -12, fogMax: .16, lowFog: .72,
    gain: [.95, .97, .98], lift: [.032, .036, .038], sat: .78, haze: .09, wind: .7,
    rain: 0, snow: 0, dust: 0, mist: .22, leaf: .4, storm: 0,
    windAudio: .15, birdScale: .55,
  },
  sand: {
    name: '风沙', tag: '风沙', color: '#e6b87f',
    sun: [1.04, .88, .68], shade: [1.02, .86, .68], fog: [1.06, .88, .64],
    fogNear: -4, fogFar: -9, fogMax: .12, lowFog: .22,
    gain: [1.06, .95, .82], lift: [.04, .022, .005], sat: .92, haze: .07, wind: 2.4,
    rain: 0, snow: 0, dust: .38, mist: .02, leaf: 1.4, storm: 0,
    windAudio: .95, birdScale: 0,
  },
  snow: {
    name: '飞雪', tag: '飞雪', color: '#e8f2fc',
    sun: [.9, .95, 1.02], shade: [.92, .98, 1.1], fog: [.96, 1.0, 1.06],
    fogNear: -2.5, fogFar: -6, fogMax: .09, lowFog: .16,
    gain: [.94, .98, 1.06], lift: [.025, .03, .048], sat: .8, haze: .035, wind: 1.7,
    rain: 0, snow: 2.2, dust: 0, mist: .06, leaf: .2, storm: 0,
    windAudio: .65, birdScale: .15,
  },
};

/** 各地天气权重：[天气, 权重]。契合风土地理 */
export const MAP_WEATHER = {
  town:   [['clear', 4], ['cloudy', 2], ['rain', 2], ['fog', 1], ['storm', 1]],
  grove:  [['clear', 3], ['cloudy', 2], ['rain', 2], ['fog', 2], ['storm', 1]],
  valley: [['clear', 3], ['cloudy', 2], ['fog', 3], ['rain', 2]],
  fort:   [['clear', 3], ['cloudy', 1], ['sand', 4], ['storm', 1]],
  temple: [['clear', 3], ['cloudy', 2], ['fog', 2], ['rain', 2], ['storm', 1]],
  wudang: [['clear', 2], ['cloudy', 2], ['fog', 3], ['rain', 2], ['snow', 1]],
  snow:   [['snow', 5], ['fog', 2], ['cloudy', 2], ['clear', 1]],
};

export const WEATHER_RULE = {
  minDur: 75,
  maxDur: 135,
  blend: 7.5,
  lightningMin: 8,
  lightningMax: 17,
  lightningAlpha: .22,
  dimAlpha: .08,
};

export const WEATHER_CHOICES = [
  ['auto', '自动流转'],
  ...WEATHER_ORDER.map(k => [k, WEATHER_TYPES[k].name]),
];
