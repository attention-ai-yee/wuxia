import { source, rad } from './parts.mjs';

// 站姿从直身的衣领和腰带取材，保留原来的纸纹、发髻和墨线。
// 头在颈根上转动，不跟着跑步原画的下巴往胸前探。
const straight=await source('shen');
const profile=straight([271,60], '228,22 254,8 278,21 305,30 310,59 304,83 296,95 284,96 280,92 254,84 241,81 232,65');
const hair=straight([249,73],'247,56 256,62 254,82 241,118 225,128 233,112 242,89');
const tunic=straight([262,210],'213,110 236,94 249,84 276,87 291,105 300,118 286,142 286,176 289,216 230,217 227,182 219,154 214,134');
const sash=straight([262,210],'233,194 249,200 285,198 294,214 292,223 236,225 233,218');

export function jacket(g,hip,lean) {
  tunic(g,hip,lean-1,1.02,.97);
}

export function collar(g,hip,skull,lean,gaze,loose) {
  sash(g,hip,lean-3,1,.96);
  g.save();
  g.translate(...skull);
  g.rotate(lean*rad);
  const skin=g.createLinearGradient(0,14,0,40);
  skin.addColorStop(0,'#977151');
  skin.addColorStop(1,'#e1b792');
  g.fillStyle=skin;
  g.strokeStyle='#3d2a1e';
  g.lineWidth=1.65;
  g.beginPath();
  g.moveTo(-17,10);
  g.quadraticCurveTo(-13,29,-19,33);
  g.quadraticCurveTo(1,33,14,40);
  g.quadraticCurveTo(10,28,16,12);
  g.fill();
  g.stroke();
  g.restore();
  profile(g,skull,gaze,.99,.99);
  g.save();
  g.translate(...skull);
  g.rotate(lean*rad);
  hair(g,[-21,11],loose,.98,1.06);
  g.restore();
}

// 以原画握拳的指节包住握点。袖口不能遮掉整排手指。
const fist=straight([341,271],'304,225 334,213 346,252 360,269 354,286 326,294 325,278 326,261 313,244',[310,217]);
export function clenched(g,elbow,hand) {
  const from=[hand[0]+.98*(elbow[0]-hand[0]),hand[1]+.98*(elbow[1]-hand[1])];
  fist(g,hand,from,.91);
}
