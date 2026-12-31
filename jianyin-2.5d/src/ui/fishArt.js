// 五种鱼形共用画稿。起鱼景中用实际长度绘制，鱼获小卷使用同一张原画。
import { at } from '../engine/files.js';

export const FISH_ART_SHAPES = ['broad','slim','long','perch','king'];
const art = new Map();
export function fishArtUrl(shape) {
  return at('assets/fishing/' + (FISH_ART_SHAPES.includes(shape) ? shape : 'broad') + '.webp');
}
export function fishArt(shape) {
  const key=FISH_ART_SHAPES.includes(shape)?shape:'broad';
  if(!art.has(key)){
    const image=new Image();
    image.src=fishArtUrl(key);
    art.set(key,image);
  }
  return art.get(key);
}
export function preloadFishArt() {
  for(const shape of FISH_ART_SHAPES)fishArt(shape);
}
