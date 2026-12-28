import { createCanvas, loadImage, cut, points, joint, offset, polar, length, angle, rad, clamp } from '../hero/parts.mjs';
import { STANCE } from '../../src/data/posture.js';
import { portraits } from './portraits.mjs';

const waist = key => [320 + STANCE[key][2], STANCE[key][3]];
const head = key => [320 + STANCE[key][0], STANCE[key][1]];

// 拆袖后用同一排的衣料补衣身。保留领口和腰带，不让原来的手跟着腰转。
function lining(image, spec, belt) {
  const c = createCanvas(640,512), g = c.getContext('2d');
  g.drawImage(image,0,0);
  const pixels = g.getImageData(0,0,640,512);
  g.globalCompositeOperation = 'destination-out';
  for (const name of ['cuff','sleeve']) {
    g.beginPath();
    for (const p of spec[name].split(' ')) g.lineTo(...p.split(',').map(Number));
    g.closePath();
    g.lineWidth = 4;
    g.fill();
    g.stroke();
  }
  const body = g.getImageData(0,0,640,512);
  for (let y=98; y<377; y++) {
    const index = x => (y*640+x)*4;
    const solid = x => body.data[index(x)+3] > 150;
    // 裙摆边界和领口外保留原来留白。
    for (let x=belt[0]-66; x<=belt[0]+56; x++) {
      const k = index(x);
      if (solid(x) || pixels.data[k+3] < 150) continue;
      let n = 1;
      while (n < 96 && !solid(x+n) && !solid(x-n)) n++;
      const sign = solid(x+n) ? 1 : -1;
      let sample = x+n*sign;
      if (n >= 96) continue;
      for (let j=1; j<=n && solid(sample+sign); j++) sample += sign;
      const z = index(sample);
      for (let i=0; i<4; i++) pixels.data[k+i] = body.data[z+i];
    }
  }
  g.putImageData(pixels,0,0);
  return c;
}

async function cell(root, key, char) {
  const sheet = await loadImage(root+'/char/'+key+'.webp');
  const { cols, rows } = char[key];
  const c = createCanvas(640,512);
  c.getContext('2d').drawImage(sheet,0,0,sheet.width/cols,sheet.height/rows,0,0,640,512);
  return c;
}

// 长衫人物的原画没有画出袖后的衣襟。从领下补到腰，再接原画的束带。
function placket(g,key,hip,lean,image) {
  const white = key === 'xie';
  const paint = (path, color) => {
    g.beginPath();
    for (const point of path) g.lineTo(...point);
    g.closePath();
    g.fillStyle = color;
    g.strokeStyle = '#494044';
    g.lineWidth = 1.8;
    g.fill();
    g.stroke();
  };
  g.save();
  g.translate(...hip);
  g.rotate(lean*rad);
  const base = g.createLinearGradient(-38,0,45,0);
  base.addColorStop(0,white ? '#b1a9a0' : '#858287');
  base.addColorStop(.67,white ? '#efe5db' : '#bdb3aa');
  base.addColorStop(1,white ? '#c6bbb0' : '#888187');
  if (white) {
    paint([[-25,-101],[7,-109],[26,-89],[39,-47],[32,-4],[-26,3],[-42,-21]],base);
    paint([[-28,-110],[8,-96],[38,-56],[35,-43],[7,-81]],'#7c7d85');
    g.save();
    g.globalAlpha = .48;
    g.drawImage(image,319,314,43,87,-23,-100,49,88);
    g.restore();
    paint([[-23,-26],[31,-13],[37,-8],[-28,-13]],'#98979a');
    paint([[-28,-9],[34,-12],[34,6],[-30,8]],'#764239');
  } else {
    g.save();
    g.beginPath();
    g.moveTo(-53,-13);
    g.lineTo(32,-8);
    g.lineTo(45,102);
    g.lineTo(-37,166);
    g.lineTo(-60,160);
    g.clip();
    g.fillStyle = base;
    g.fillRect(-64,-18,112,187);
    paint([[-47,-11],[-31,-9],[-38,61],[-57,116]],'#868084');
    paint([[10,-5],[21,6],[-13,154],[-37,161]],'#ded1bc');
    g.drawImage(image,260,348,99,116,-63,-15,113,185);
    g.restore();
    paint([[-57,-13],[35,-11],[36,5],[-55,8]],'#665a56');
    paint([[-54,1],[35,-5],[36,0],[-55,6]],'#b3987d');
  }
  g.restore();
}

const fabrics = {
  blade: ['#40383a','#605456','#443938'], xie: ['#d4c6ba','#eee2d6','#59515a'],
  lady: ['#a19991','#c9baaa','#635653'], chief: ['#4d3932','#63473c','#5a443b'],
};
function seam(g,from,to,width,color) {
  g.beginPath();
  g.moveTo(...from);
  g.lineTo(...to);
  g.lineCap = 'round';
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}

function panel(g,key,hip,bend,foot,image) {
  const [base,light,dark] = fabrics[key];
  const hang = offset(foot,(bend[0]-foot[0])*.5,(bend[1]-foot[1])*.5);
  const paper = key === 'lady' || key === 'xie';
  const c = g.createLinearGradient(hip[0],hip[1],bend[0],bend[1]);
  c.addColorStop(0,dark);
  c.addColorStop(.4,light);
  c.addColorStop(1,base);
  const width = paper ? 42 : 37;
  // 裙边伏在膝上，内摆连到靴筒。弯膝时轮廓不能从中断开。
  g.beginPath();
  g.moveTo(hip[0]-38,hip[1]-45);
  g.lineTo(hip[0]+38,hip[1]-45);
  g.quadraticCurveTo(bend[0]+width+2,bend[1]-29,bend[0]+width,bend[1]-10);
  g.quadraticCurveTo(bend[0]+width,bend[1]+7,hang[0]+33,hang[1]-6);
  g.quadraticCurveTo(hang[0]+3,hang[1]+2,hang[0]-41,hang[1]-2);
  g.lineTo(bend[0]-width,bend[1]+3);
  g.closePath();
  g.fillStyle = c;
  g.fill();
  const cloth = { xie: [298,316,89,104], lady:[266,367,104,107], blade:[292,280,70,91] }[key];
  g.save();
  g.clip();
  const left = Math.min(hip[0],bend[0],hang[0])-width;
  g.globalAlpha = .85;
  g.drawImage(image,...cloth,left,hip[1]-50,Math.max(hip[0],bend[0],hang[0])+width-left,hang[1]-hip[1]+76);
  g.restore();
  g.strokeStyle = '#453937';
  g.lineWidth = 1.8;
  g.stroke();
  seam(g,hip,[bend[0]+19,bend[1]-12],3,light);
  seam(g,offset(bend,22,0),offset(hang,10,-5),3,light);
  seam(g,offset(bend,14,-6),offset(hang,2,-4),2,dark);
  seam(g,offset(hang,-38,-9),offset(hang,29,-12),4,light);
}

function legs(image, spec, robe, key, cloth=image) {
  const { knee, ankle, ground } = spec;
  const boot = cut(image, ankle, spec.boot);
  const shin = cut(image, knee, spec.shin, ankle);
  const pants = cut(image, knee, spec.pants);
  // 裙下原来被遮住的大腿，要在抬膝时仍连到胯下。取裤管中段向上延伸。
  const patch = createCanvas(112,128), p = patch.getContext('2d');
  const w = robe ? 40 : 75;
  p.beginPath();
  p.roundRect(56-w/2,0,w,128,[26,26,9,9]);
  p.clip();
  const h = robe ? 17 : 37;
  for (let i=0; i<5; i++) {
    p.save();
    p.translate(56,128-i*29);
    p.scale(1,i%2 ? 1 : -1);
    p.drawImage(image,knee[0]-w/2,knee[1]-h,w,h,-w/2,i%2 ? -31 : 0,w,32);
    p.restore();
  }
  return (g, hip, [x,y,pitch=0], depth, still) => {
    const foot = offset([x,y], -3, ankle[1]-ground, pitch);
    const bend = joint(hip,foot,109,98,-1);
    if (depth || still) {
      bend[0] = (hip[0]+foot[0])*.5 + (still ? 6 : 2);
      bend[1] = hip[1]+(foot[1]-hip[1])*.53;
    }
    seam(g,bend,foot,32,'#403536');
    seam(g,bend,foot,28,fabrics[key]?.[2] || '#625144');
    seam(g,hip,bend,54,'#513c34');
    g.save();
    g.translate(...hip);
    g.rotate((angle(hip,bend)-180)*rad);
    g.drawImage(patch,-56,-12,112,length(hip,bend)+31);
    g.restore();
    if (robe) {
      // 只露一小截靴筒。不要把不足二十像素的绑腿拉成整条腿。
      const mid = offset(foot, (bend[0]-foot[0])*.53,(bend[1]-foot[1])*.53);
      shin(g,mid,foot);
    } else {
      shin(g,bend,foot);
      pants(g,bend,angle(hip,bend)-180);
    }
    // 纵步按视线收窄靴头，不把侧面长靴朝画面外侧翻开。
    boot(g,foot,pitch,depth ? .68 : still && x<0 ? .8 : 1);
    if (robe) panel(g,key,hip,bend,foot,cloth);
  };
}

export async function rig(root,key,char) {
  const image = await cell(root,key,char), s = portraits[key];
  const belt = waist(key), skull = head(key), torso = lining(image,s,belt);
  const coat = cut(torso,belt,s.coat), lap = cut(torso,belt,s.lap);
  const face = cut(image,skull,s.skull);
  const cloak = s.cloak && cut(image,...s.cloak), trail = s.trail && cut(image,...s.trail);
  const sleeve = cut(image,s.shoulder,s.sleeve,s.elbow);
  const cuff = cut(image,s.elbow,s.cuff,s.fist);
  const robe = !!s.shoe || key === 'xie' || key === 'blade';
  const leg = s.shoe ? legs(await cell(root,s.shoe,char),portraits[s.shoe],true,key,image) : legs(image,s,robe,key);
  const height = length(skull,belt), bias = angle(belt,skull);
  const wide = key === 'chief' || key === 'raider';
  const base = key === 'xie' ? 5 : wide ? -30 : -27;
  const drawArm = (g, [a,b,c], dim) => {
    g.save();
    if (dim) g.filter = 'brightness(85%)';
    seam(g,a,b,29,fabrics[key]?.[0] || '#57473f');
    cuff(g,b,c);
    sleeve(g,a,b);
    g.restore();
  };

  return (g,v) => {
    const { x, y, lean, turn, upper, lower, counter, fold, front, back, tail, scarf } = v;
    const hip = [x,y], chin = polar(hip,height,lean);
    const near = offset(hip,base+turn*(wide ? 51 : 47),s.shoulder[1]-belt[1]+turn*5,lean);
    const far = offset(hip,(v.still ? 34 : 17)-turn*30,-65-turn*3,lean);
    const shoulder = wide ? 80 : 74, forearm = key === 'lady' ? 81 : 73;
    const elbow = polar(near,shoulder,upper), hand = polar(elbow,forearm,lower);
    let rear = polar(far,shoulder*.96,counter), palm = polar(rear,forearm*.96,fold);
    if (v.two) {
      // 弓弦和棍身上另一只手的落点也由握点量出，肘随之弯折。
      palm = v.two(hand,near,far);
      rear = joint(far,palm,shoulder,forearm,1);
    }
    if (cloak) cloak(g,offset(hip,-33,-82,lean),tail*.58,1,1);
    if (!v.draw) drawArm(g,[far,rear,palm],true);
    leg(g,offset(hip,v.depth ? 16 : -16,44),back,v.depth,v.still);
    leg(g,offset(hip,v.depth ? -16 : 16,44),front,v.depth,v.still);
    const skew = (key === 'lady' ? .54 : key === 'xie' ? .4 : .89) * tail;
    const spread = Math.abs(front[0]-back[0])/300;
    const bottom = key === 'lady' ? 496 : key === 'xie' ? 446 : key === 'blade' ? 417 : 370;
    const fall = s.shoe ? (494-hip[1]-(v.depth || 0))/(bottom-belt[1]) : clamp((bottom-belt[1] - (hip[1]-belt[1])*.68 - (v.depth || 0))/(bottom-belt[1]),.66,1.07);
    g.save();
    g.translate(...hip);
    g.transform(1+spread*(robe ? .39 : .08),0,-Math.tan(skew*rad),fall,0,0);
    lap(g,[0,0]);
    g.restore();
    coat(g,hip,lean-bias,1+turn*.058);
    if (s.shoe || key === 'xie') placket(g,key,hip,lean,image);
    if (trail) trail(g,offset(chin,...s.trail[0].map((v,i)=>v-skull[i])),scarf,.92,1);
    face(g,chin,lean*.34-1);
    if (v.draw) drawArm(g,[far,rear,palm],true);
    drawArm(g,[near,elbow,hand],false);
    const marks = points(chin,hip,hand,elbow,[front.slice(0,2),back.slice(0,2)]);
    marks.hand.push(Math.round(v.wrist*rad*1000)/1000);
    return marks;
  };
}
