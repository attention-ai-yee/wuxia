// 贴图取自原画内部。四点时依次为左上、右上、左下、右下。
// 最后一项区分地面、器物、屋面和灯火。地面只受影，屋面不接自己的投影。
const tea = 'p_teastall', parasol = 'p_umbrella', cart = 'p_stall';
const jar = 'p_jars', basket = 'p_baskets', stone = 'p_bank', table = 'p_table';
export const PAINT = {
  canopy: [tea, [148,43, 566,100, 224,105, 616,140], 1.035, 2],
  flap: [tea, [252,112, 595,138, 266,132, 578,149], .94, 2],
  reed: [tea, [251,153,422,189]],
  cane: [tea, [112,163,117,281], 1.03],
  cord: [tea, [109,176,125,188], .82],
  red: [tea, [235,183,243,211], 1.17],
  silk: [tea, [611,174,634,253]],
  tea: [tea, [190,313,200,318], .61],
  blue: [tea, [176,329,220,357]],
  lamp: [tea, [155,168,197,222], 1, 3],
  brass: [tea, [347,201,370,224]],
  kettle: [tea, [278,246,304,275]],
  panel: [cart, [169,319,210,366], .91],
  beam: [cart, [272,272,378,248, 273,280,379,257], .79],
  char: [tea, [248,335,317,349], .52],
  oak: [table, [94,108,155,140]],
  drawer: [parasol, [42,383,101,419]],
  china: [table, [237,55,274,90], 1.06],
  lid: [table, [168,86,183,92]],
  linen: [table, [185,135,246,151]],
  glaze: [jar, [203,83,306,144], 1.27],
  cloth: [jar, [214,10,285,26], 1.2],
  rope: [jar, [81,88,140,94]],
  leaves: [jar, [181,201,277,233]],
  weave: [basket, [178,91,259,155]],
  fruit: [basket, [169,34,266,58]],
  crate: [basket, [327,276,386,326]],
  tile: [parasol, [149,53,472,46, 73,125,406,116], 1.07, 2],
  ridge: [parasol, [160,43,370,43,160,52,370,53], 1.04, 2],
  apron: [parasol, [85,159,363,148, 33,189,334,179], .94, 2],
  banner: [parasol, [149,367,233,402]],
  sun: [parasol, [25,250,144,349]],
  jade: [parasol, [131,247,244,358]],
  peach: [parasol, [240,251,359,359]],
  gold: [parasol, [369,263,470,359]],
  sail: [cart, [112,75,353,31, 170,112,418,66], 1, 2],
  hem: [cart, [188,130,304,104, 193,151,301,126], 1, 2],
  grain: [cart, [214,228,268,241]],
  paving: ['slabs', [304,118,524,176], .86, 0],
  worn: ['slabs', [471,41,607,92], .88, 0],
  step: ['slabs', [848,76,1020,134], .78],
  moss: [stone, [16,86,358,134], 1.12],
  rock: [stone, [617,86,956,135], 1.12],
  vine: [stone, [380,77,435,91]],
  wall: [stone, [62,47,196,66]],
  rail: [stone, [62,39,227,44]],
  flag: ['teaFlag', [0,0,192,288]],
};

const tau = 2 * Math.PI;
export function lantern(b, x, top, z, scale) {
  const y = top - .82*scale, r = .225*scale;
  b.pole('char',[x,top,z],[x,y,z],.016);
  b.turn('lamp',x,y,z,[[.59,.53],[.52,.92],[.37,1],[.13,.95],[.06,.68]]
    .map(([h,k]) => [h*scale,r*k]), 1, 12);
  for (const h of [.06,.59]) b.turn('beam', x,y+h*scale,z,[[.025,0],[.025,r*.73],[-.025,r*.73],[-.025,0]], .68);
  for (const h of [.14,.24,.34,.44,.51]) {
    b.turn('cord', x,y+h*scale,z,[[.006,r*1.012],[-.006,r*1.012]], .8, 12);
  }
  b.turn('red',x,y,z,[[.06,.018],[-.02,.05],[-.07,.024],[-.27,.05],[-.27,0]]);
  b.light(x,y+.31*scale,z,3.45*scale,[1,.51,.17],.94);
}

export function bowl(b, x, y, z, r) {
  b.turn('china',x,y,z,[[r,r],[r*.7,r],[.01,r*.53],[0,r*.48]]);
  b.turn('tea',x,y,z,[[r*.93,0],[r*.93,r*.9]]);
  b.turn('linen',x,y,z,[[r*.93,r*.9],[r,r],[r*.93,r]],.88);
}

function teapot(b,x,y,z) {
  b.turn('china',x,y,z,[[.324,.115],[.28,.19],[.208,.215],[.12,.206],[.04,.144],[0,.125]],.85,14);
  b.turn('brass',x,y,z,[[.42,0],[.406,.049],[.36,.028],[.336,.155],[.311,.155],[.307,.104]],1.11,14);
  b.turn('blue',x,y,z,[[.234,.211],[.183,.22],[.146,.211]],.98,14);
  b.turn('cord',x,y,z,[[.032,.144],[0,.126]],.74);
  b.pole('china',[x-.14,y+.14,z],[x-.34,y+.27,z],.052);
  b.pole('china',[x-.33,y+.253,z],[x-.35,y+.35,z],.043);
  b.turn('brass',x-.35,y+.35,z,[[.012,0],[.012,.049],[-.012,.048]]);
  b.grid('cord', 9, 4, (u,v) => {
    const r = .185+.02*Math.cos(tau*v);
    return [x-Math.cos(u*Math.PI)*r,y+.23+Math.sin(u*Math.PI)*r*1.42,z+.02*Math.sin(tau*v)];
  });
}

export function wine(b, x, y, z, r, h, mat='glaze') {
  const shape = [[.84,.48],[.76,.74],[.66,.96],[.5,1],[.26,.89],[.04,.72],[0,.69]];
  b.turn(mat,x,y,z,shape.map(([v,k])=>[h*v,r*k]), 1, 12);
  b.turn('cloth',x,y,z,[[h,0],[h*.98,r*.57],[h*.89,r*.49],[h*.86,r*.53],[h*.78,r*.92]], 1, 12);
  b.turn('rope',x,y,z,[[h*.90,r*.55],[h*.87,r*.56]], .9, 12);
  b.pole('rope',[x,y+h*.88,z+r*.49],[x+r*.31,y+h*.65,z+r*.94], r*.045);
}

export function hamper(b,x,y,z,r,h,fruit='fruit') {
  b.turn('weave',x,y,z,[[h,r],[h*.88,r],[0,r*.79]]);
  b.turn('cord',x,y,z,[[h+.02,r*.97],[h+.01,r*1.05],[h-.03,r*1.03]]);
  b.turn(fruit,x,y+h,z,[[r*.38,0],[r*.31,r*.57],[0,r*.96]], 1.02);
}

export function bench(b,x,z) {
  b.box('oak',x,.53,z,1.48,.105,.31,1.08);
  b.box('beam',x,.16,z,1.18,.064,.065);
  for (const s of [-1,1]) {
    b.box('beam',x+s*.53,.45,z,.15,.11,.3);
    for (const d of [-1,1])
      b.pole('panel',[x+s*.52,.47,z+d*.06],[x+s*.59,0,z+d*.12],.048,1.08,5);
  }
}

function teaHouse(b) {
  // 台阶和凳脚留在原碰撞里，向街上伸出的只是棚和横梁。
  b.box('step',0,.078,-.72,4.24,.156,.71);
  b.box('step',0,.04,-.19,4.25,.08,.35,.94);
  for (const s of [-1,1]) {
    for (const z of [-1.005,-.01]) {
      const x = s*1.99, h = z < -.5 ? 3.41 : 3.12;
      b.box('step',x,.14,z,.215,.28,.205,1.06);
      b.pole('cane',[x,h,z],[x,.23,z],.082,1,8);
      for (const y of [.29,.72,1.32,1.94,2.52,h-.11])
        b.turn('cord',x,y,z,[[.035,.085],[.02,.098],[-.03,.098],[-.04,.083]], .93, 8);
      b.pole('cane',[x,2.09,z],[s*1.43,2.72,z],.048);
    }
    b.pole('cane',[s*1.99,3.195,-1.17],[s*1.99,2.826,1.07],.069);
    b.pole('cane',[s*1.99,2.14,0],[s*1.99,2.83,.88],.049);
    b.pole('cord',[s*2.36,3.055,.93],[s*2.36,2.41,.93],.014);
    b.turn('red',s*2.36,2.43,.93,[[.15,.04],[.12,.055],[.07,.03],[-.16,.062]]);
  }
  for (const [y,z] of [[3.33,-.76],[2.995,0],[2.834,.947]]) b.pole('cane',[-2.54,y,z],[2.54,y,z],.078);
  // 架子、卷帘和瓷罐都在柜台后，侧看能见到层间的空隙。
  for(let i=0;i<16;i++) b.box('panel',-1.79+i*.239,1.43,-1.05,.238,2.54,.08,.69+.044*(i%4));
  b.box('reed',0,2.43,-.96,3.78,.57,.09,.97);
  for (const x of [-1.68,-.84,0,.84,1.68]) b.box('beam',x,1.08,-.87,.075,1.9,.245);
  for (const y of [.43,.942,1.33,1.91]) b.box('oak',0,y,-.85,3.51,.07,.29,.8);
  for (let i=0;i<9;i++) {
    const x=(i-4)*.375;
    if(i===2 || i===3 || i===8) wine(b,x,1.365,-.85,.131,.304+(i%3)*.053,'brass');
    else if(i===1 || i===6) {
      for(let n=0;n<=2;n++) bowl(b,x,1.365+.066*n,-.84,.138);
    } else {
      b.turn(i%2?'kettle':'china',x,1.365,-.85,[[.292,.098],[.236,.081],[.189,.135],[.094,.133],[0,.074]],.992);
      b.turn('cord',x,1.365,-.85,[[.31,0],[.31,.098],[.289,.099]]);
    }
    if(i%3) wine(b,x,.977,-.85,.14,.325);
    else hamper(b,x,.977,-.85,.151,.246);
  }
  for (let i=0;i<9;i++) b.box('panel',-1.6+i*.317,.558,-.45,.312,.82,.32,.88+.06*(i%3));
  for (const y of [.194,.912]) b.box('beam',-.33,y,-.275,2.92,.087,.094);
  b.box('oak',-.33,.997,-.431,2.98,.107,.54);
  b.box('blue',-1.13,.672,-.142,.431,.755,.025);
  b.box('blue',-1.13,1.055,-.399,.462,.015,.543);
  b.box('linen',-1.13,.314,-.123,.47,.041,.02);
  b.box('char',-.591,1.064,-.38,.812,.024,.333);
  for (const x of [-1.45,-.835,-.46,.55]) bowl(b,x,1.081,-.37,.105);
  b.box('cord',-.68,1.09,-.251,.55,.015,.016);
  teapot(b, .064,1.054,-.44);
  b.box('beam',.86,1.12,-.475,.35,.136,.327);
  wine(b,.86,1.188,-.475,.122,.302,'brass');
  wine(b,1.48,.151,-.68,.387,1.13);
  bench(b,-.3,-.067);
  lantern(b,-1.48,2.82,.514,.971);
  for (const x of [-1.48,-.91,-.09,.81,1.75]) {
    const z=x===-1.48?.514:.708;
    b.pole('cord',[x,2.967,z],[x,x===-1.48?2.73:2.54,z],.013);
    if (x!==-1.48) b.turn('red',x,2.6,.71,[[.09,0],[.059,.045],[.011,.025],[-.13,.055],[-.131,0]]);
  }
  b.pole('cane',[1.97,2.53,0],[2.34,2.53,.75],.043);
  // 招子两端略垂，和后面的木柱保持真实的间距。
  b.grid('flag',8,6,(u,v)=>[1.46+.683*u+.035*v,2.48-v*1.024-.03*Math.sin(u*Math.PI),.64+.065*Math.sin(u*tau+v)]);
  b.pole('beam',[1.41,2.51,.65],[2.34,2.51,.65],.039);
  // 柜顶留少许空处给提壶和斟茶，果筐、花瓶放两头。
  b.turn('china',-1.67,1.053,-.521,[[.282,.056],[.225,.045],[.135,.112],[.044,.098],[0,.072]]);
  sprig(b,-1.67,1.278,-.521,.36);
  b.box('crate',1.322,.281,-.152,.492,.394,.442);
  hamper(b,1.33,.482,-.156,.245,.204,'fruit');
  for(let i=0;i<6;i++) {
    const x=1.33+.143*Math.sin(tau*i/6),z=-.156+.133*Math.cos(tau*i/6);
    b.turn(i%2?'cloth':'fruit',x,.682,z,[[.137,0],[.104,.069],[.061,.078],[0,.035]],1.06,7);
  }
  const roof = (u,v) => {
    const a=u*2-1;
    const seam = Math.sin(u*5*Math.PI)**2;
    const lift = .124*a**4-.064*a;
    return [a*(2.39+.151*v),3.59-.53*v-.191*Math.sin(v*Math.PI)+lift-.041*seam,-.755+1.79*v+.037*seam];
  };
  // 原画从侧面看布面，深度方向被压短。沿弧长分三幅，接缝处反向取样。
  const lengths = [0];
  for (let j=1;j<=12;j++) {
    const [,y,z] = roof(.5,j/12), [,a,c] = roof(.5,(j-1)/12);
    lengths.push(lengths[j-1]+Math.hypot(y-a,z-c));
  }
  const cut = t => {
    const d = t*lengths[12];
    let i=1;
    while (i<12 && lengths[i]<d) i++;
    return (i-1+(d-lengths[i-1])/(lengths[i]-lengths[i-1]))/12;
  };
  b.grid('canopy',30,12,(u,v)=>roof(u,cut(v)),1,(u,v)=>[u,1-Math.abs(v*3%2-1)]);
  // 横缝和包边贴着同一张曲面走，镜头移到侧面也要能看见缝线。
  for(const v of [cut(1/3),cut(2/3),.945]) b.grid('flap',30,1,(u,d)=>{
    const [x,y,z]=roof(u,v+.018*d);
    return [x,y+.011,z];
  },v>.9?.87:.83);
  b.grid('canopy',30,3,(u,v)=>{
    const [x,y,z]=roof(u,0);
    return [x,y-.745*v,z-.81*v];
  },.83);
  b.grid('cord',30,6,(u,v)=>{
    const [x,y,z]=roof(u,0);
    return [x*1.034,y+.043*Math.cos(tau*v),z+.041*Math.sin(tau*v)];
  });
  for (const side of [0,1]) {
    b.grid('flap',1,7,(u,v)=>{
      const [x,y,z]=roof(side,v);
      return [x,y-(1-v)*.51*u,z];
    },.78);
  }
  b.grid('flap',30,1,(u,v)=>{
    const [x,y,z]=roof(u,1);
    return [x,y-v*(.103+.077*Math.sin(u*5*Math.PI)**2),z+.034*v];
  });
  for(let i=0;i<=5;i++) {
    const u=i/5;
    b.grid('cord',1,12,(du,v)=>{
      const [x,y,z]=roof(u,cut(v));
      return [x+.025*(du-.5),y+.009,z];
    },1.1);
  }
}

function parasolStand(b) {
  for (const s of [-1,1]) {
    for (const z of [-.98,-.035]) {
      b.box('panel',1.775*s,1.365,z,.163,2.73,.148);
      b.box('step',1.775*s,.118,z,.25,.236,.222);
      b.box('beam',1.775*s,2.47,z,.24,.34,.21);
    }
    b.box('beam',s*1.76,2.69,-.33,.205,.194,2.25);
    b.pole('panel',[s*1.78,1.93,0],[s*1.78,2.6,.63],.052);
    b.pole('beam',[s*1.76,2.6,.19],[s*1.18,2.62,.81],.052);
  }
  b.box('panel',0,1.33,-1.04,3.59,2.58,.096,.68);
  b.box('beam',0,2.59,.14,3.99,.21,.17);
  b.box('beam',0,2.5,.075,3.83,.08,.096,.7);
  b.box('char',0,.48,-.58,3.22,.816,.755);
  for(const y of [.29,.643]) for(let i=0;i<4;i++) b.box('drawer',(i-1.5)*.795,y,-.136,.777,.342,.13);
  for(const x of [-1.592,0,1.592]) b.box('beam',x,.438,-.054,.093,.855,.084);
  b.box('beam',0,.153,-.065,3.19,.098,.079);
  b.box('oak',0,.899,-.427,3.46,.108,.82,.98);
  b.box('banner',-.72,.746,-.007,.9,.346,.03);
  b.box('banner',.087,.812,-.007,.51,.222,.03);
  const skin = ['sun','jade','peach','gold'];
  for (let i=0;i<4;i++) {
    const x=-1.275+i*.85, z=-.222+.086*(i%2), y=1.31+.062*(i%2);
    b.pole('beam',[x,1.32,z],[x,1.01,z-.66],.032);
    b.grid(skin[i],20,3,(u,v)=>{
      const dx=Math.cos(u*tau)*v, dy=Math.sin(u*tau)*v;
      return [x+.455*dx,y+.389*dy+.06*(1-v),z-.2*dy+.134*(1-v)];
    },1.17,(u,v)=>[.5+.485*Math.cos(u*tau)*v,.5-.49*Math.sin(u*tau)*v]);
    b.pole('cord',[x,y+.044,z+.11],[x,y+.09,z+.181],.04);
    const h=i%2?.12:0;
    b.turn(i%2?'banner':'apron',x+.22,1.73,-.733,[[.703,.036],[.62,.14],[.47,.144],[h,.032]]);
  }
  // 两面瓦坡和卷起的角檐共用屋脊。瓦垄只起一小道弧，细纹留给原画。
  for (const dir of [-1,1]) {
    const tile=(u,v)=>{
      const a=u*2-1;
      const y=3.52-.74*v-.137*Math.sin(v*Math.PI)+.212*a**6+.041*Math.cos(u*tau*18);
      return [a*(2.18+v*.129),y,-.81+dir*v*(dir>0?1.81:.77)];
    };
    b.grid('tile',72,5,tile);
    for(const k of [0,1]) b.grid('ridge',8,5,(u,v)=>{
      const [x,y,z] = tile(k,v);
      return [x+.097*Math.cos(tau*u),y+.078*Math.sin(tau*u),z];
    });
    b.grid('beam',36,1,(u,v)=>{
      const [x,y,z]=tile(u,1);
      return [x,y-.139*v,z];
    });
    if(dir===1) {
      for(let i=0;i<=18;i++) {
        const [x,y,z]=tile(i/18,1);
        b.pole('ridge',[x,y-.024,z-.01],[x,y-.027,z+.065],.057,.78);
      }
    }
  }
  b.grid('ridge',18,8,(u,v)=>[4.616*(u-.5),3.59+.21*(2*u-1)**6+.073*Math.cos(v*tau),-.81+.086*Math.sin(v*tau)]);
  b.grid('apron',16,3,(u,v)=>[-1.916+2.81*u,2.78-.133*v-.049*Math.sin(u*4*Math.PI)**2,.298+.57*v]);
  b.grid('apron',24,1,(u,v)=>[-1.916+2.81*u,2.647-.049*Math.sin(u*4*Math.PI)**2-v*(.077+.074*Math.sin(u*4*Math.PI)**2),.868]);
  lantern(b,1.64,2.679,.644,.865);
}

function grocer(b) {
  for(let i=0;i<8;i++) b.box('panel',(i-3.5)*.237,.59,-.61,.233,.718,.728);
  b.box('beam',0,.931,-.178,1.923,.087,.112);
  b.box('oak',0,.997,-.578,1.964,.108,.941);
  b.box('beam',0,.274,-.57,1.967,.13,.827);
  for (const s of [-1,1]) {
    for (const z of [-.96,-.206])
      b.pole('beam',[s*.86,.071,z],[s*.86,2.226,z],.042);
    b.pole('beam',[s*.86,2.15,-1.24],[s*.86,2.15,.553],.049);
    b.pole('beam',[s*.86,1.72,-.21],[s*.86,2.13,.285],.035);
  }
  b.pole('beam',[-1.178,2.23,-.62],[1.178,2.23,-.62],.051);
  b.grid('sail',12,8,(u,v)=>[2.265*(u-.5),2.545-.222*Math.abs(v*2-1)-.067*Math.sin(u*Math.PI)+.14*(u-.5),-1.319+v*1.667]);
  b.grid('hem',24,1,(u,v)=>[2.265*(u-.5),2.323-.067*Math.sin(u*Math.PI)+.14*(u-.5)-v*(.104+.052*Math.sin(u*6*Math.PI)**2),.348]);
  for (const [x,r,mat] of [[-.59,.281,'fruit'],[0,.284,'grain'],[.551,.213,'leaves']])
    hamper(b,x,1.055,-.52,r,.245,mat);
  b.grid('beam',20,6,(u,v)=>{
    const r=.457+.049*Math.sin(v*tau);
    return [.34+Math.cos(u*tau)*r,.51+Math.sin(u*tau)*r,-.01+.063*Math.cos(v*tau)];
  });
  for(let i=0;i<6;i++) {
    const x=.442*Math.cos(i*Math.PI/6),y=.442*Math.sin(i*Math.PI/6);
    b.pole('oak',[.34-x,.51-y,-.018],[.34+x,.51+y,-.018],.023);
  }
  b.pole('char',[.34,.51,-.2],[.34,.51,.084],.113);
  b.box('linen',-.501,.812,-.101,.276,.497,.043);
  lantern(b,.868,2.24,.267,.758);
}

function streetTable(b) {
  b.turn('oak',0,0,0,[[.865,0],[.865,.625],[.819,.64],[.756,.633],[.756,0]],1.05,16);
  b.turn('beam',0,0,0,[[.793,.64],[.744,.64],[.74,.515],[.646,.493]],.84,16);
  for(const s of [-1,1]) for (const d of [-1,1]) {
    b.box('panel',s*.338,.368,d*.331,.09,.736,.09);
    b.box('beam',s*.338,.252,0,.042,.055,.696);
    b.box('beam',0,.25,d*.331,.692,.055,.042);
  }
  b.box('linen',-.195,.871,.055,.367,.012,.32);
  teapot(b,.097,.882,-.124);
  bowl(b,.322,.872,.215,.085);
  bowl(b,-.347,.884,.026,.082);
  for(const [x,z] of [[-.59,-.16],[.582,-.143],[.01,.603]]) {
    b.turn('oak',x,0,z,[[.465,0],[.465,.196],[.391,.195],[.391,0]]);
    for(let i=0;i<3;i++) b.box('panel',x+Math.cos(i*tau/3)*.117,.2,z+Math.sin(i*tau/3)*.117,.06,.4,.06);
  }
}

function sprig(b,x,y,z,h) {
  b.pole('cord',[x,y,z],[x+.094,y+h,z+.056],.012,.73,4);
  for(let i=0;i<9;i++) {
    const d=i%2?-1:1, t=i/9;
    const w=.178+.072*Math.sin(t*12+x);
    b.grid('vine',2,3,(u,v)=>[
      x+.094*t+d*v*w,
      y+h*t+(u-.5)*.129*Math.sin(Math.PI*v)+v*.048-v*v*.11,
      z+.066*t+.045*v,
    ],.87+.321*Math.sin(t*11));
  }
}

function stoneBank(b) {
  b.box('moss',0,.587,-.081,8.5,1.221,.178,.89);
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*2.125;
    b.box(i%2?'rock':'moss',x,.616,.001,2.118,1.231,.1,1.03+(i%3)*.046);
    b.box('wall',x,1.59,-.16,2.12,.574,.176,1.02);
    b.box('wall',x,1.287,-.135,2.12,.145,.382,.91);
    b.box('rail',x,1.94,-.137,2.125,.153,.268);
    for (const h of [1.407,1.823]) b.box('step',x,h,-.036,2.122,.044,.09);
    const post=x-.97;
    b.box('wall',post,1.698,-.099,.271,.93,.311,.94);
    b.box('step',post,1.388,-.12,.303,.161,.341,1.13);
    b.box('step',post,2.117,-.138,.324,.091,.341);
    b.turn('wall',post,2.136,-.138,[[.163,0],[.107,.123],[.055,.157],[.014,.134]],.99,8);
    if(i%2===0) for(let j=0;j<3;j++) sprig(b,x+.171*j,1.334,.084,-.24-.146*j);
  }
}

export const WEST = {
  paints: PAINT,
  models: {
    teastall: teaHouse, umbrella: parasolStand, stall: grocer, table: streetTable, bank: stoneBank,
    baskets(b) {
      hamper(b,-.235,0,-.189,.282,.766);
      hamper(b,.145,0,.231,.26,.478);
      b.box('crate',.285,.34,-.218,.386,.68,.382);
      for (const y of [.064,.618]) b.box('beam',.285,y,-.218,.419,.067,.415);
    },
    jars(b) {
      wine(b,0,0,-.21,.416,1.41);
      wine(b,.269,0,.174,.322,.931);
      wine(b,-.319,0,.131,.283,1.063);
      hamper(b,-.078,0,.471,.16,.323,'leaves');
      sprig(b,-.078,.357,.471,.297);
    },
  },
  // 只在原来平坦的地面加石板。可行走处的石板只露出一两厘米。
  street(b) {
    b.origin(-31.4,0,-2.42);
    for (const [cx,n] of [[-7.02,3],[0,6],[6.02,5]]) {
      for(let j=0;j<2;j++) for(let i=0;i<n-j;i++) {
        const t = Math.sin(11*i+3*j+cx);
        const x = cx+(i-(n-j-1)*.5)*.864;
        const z = (cx<-5?.185:0)+j*.438+.279;
        b.box((i+j)%2?'worn':'paving',x,-.026+t*.004,z,.854,.079,.418+t*.017,.903+t*.113);
      }
    }
  },
  steam: [-31.69,1.396,-3.036],
  bounds: [-40.1,-5.6,-20.4,5.1],
};
