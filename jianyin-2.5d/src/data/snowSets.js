import { COURT_MATERIALS, COURT_MODELS } from './courtSets.js';
import { WEST } from './market.js';
import { STONE, banister, stairAt } from './terrace.js';

// 檐口和向上的石面能积雪。石面还要接住柱影，沿用器物的投影层。
const paints={
  ...COURT_MATERIALS,...STONE,
  sill:[...STONE.sill,1.25],
  paleLotus:[...STONE.paleLotus,1.25],
  coping:['p_bank',[62,47,196,66],.86,1.25],
  granite:['p_bank',[509,90,559,106],.955],
  basalt:['p_bank',[571,90,623,105],.896],
  shale:['p_bank',[782,91,824,108],.894],
  marble:['p_pavilion',[331,505,425,531],1.081],
  snowStep:['p_pavilion',[303,721,481,734],1.253,1.25],
};

function lightLine(b,p,floor) {
  for (const x of [-p.w*.43,p.w*.43]) {
    const low=floor(x,0)-.067;
    b.box('limestone',x,(.134+low)/2,0,.278,.134-low,.386);
  }
  COURT_MODELS.lanterns(b,p);
}

// 杯盘和桌面保持水平。斜坡只延长朝谷底一侧的凳脚、石座。
function footed(model) {
  return (b,p,floor)=>{
    const start=b.positions.length;
    model(b,p);
    for (let i=start;i<b.positions.length;i+=3) {
      if (b.positions[i+1]>b.y+.001) continue;
      const y=floor((b.positions[i]-b.x)*b.face,b.positions[i+2]-b.z);
      b.positions[i+1]+=Math.min(0,y-.014);
    }
  };
}

// 西侧两处石脊比雪道高两米多，栏板在岩肩收头。东侧沿旧挡墙连续铺到尽头。
const banks={
  4:[[-.25,4.27,2]],
  11:[[5.91,13.33,4],[14.98,16.45,1]],
  29.6:[[23.55,33.3,5]],
  37:[[33.3,41.22,4]],
};

// 按砖缝取三种石色。下层石块错开半块，避免把护岸原画的一排砖拉到整面墙高。
function masonry(b,x,w,start,upper,floor) {
  const rock=['granite','shale','basalt'];
  for (let j=0;j<6;j++) {
    const a=j%2?.5:0;
    for (let i=0;i<3+a;i++) {
      const left=Math.max(0,i-a),right=Math.min(3,i+1-a);
      b.grid(rock[(start+2*i+j)%3],2,1,(u,v)=>{
        const t=(j+v)/6, px=x+(left+(right-left)*u)*w/3;
        const h=(1-t)*(upper(px)+.033)+t*(floor(px,0)-.126);
        return [px,h,-.69];
      },.952+.098*Math.sin(start*4.72+2.8*i+j*5.33));
    }
  }
}

function retainingWall(b,p,floor,split) {
  const start=b.ground.length;
  const upper=x=>floor(x,-1.49);
  for (const [left,right,n] of banks[p.x]) {
    const w=(right-left)/n;
    for (let i=0;i<=n;i++) {
      const x=left+i*w-p.x, h=upper(x);
      if (i<n || right!==33.3) {
        b.box('limestone',x,h+.329,-.851,.252,.884,.307,.91);
        b.box('sill',x,h+.116,-.851,.306,.118,.365);
        b.box('coping',x,h+.777,-.851,.337,.117,.364);
        b.turn('paleLotus',x,h+.83,-.851,[[.139,0],[.084,.088],[.036,.129],[0,.103]],.916,8);
      }
      if (i===n) break;
      // 墙面只在上下两层之间的陡坎内，不能挤进阶口或延伸到下层路面。
      const at=(u,dy,z)=>[x+w*u,upper(x+w*u)+dy,z];
      masonry(b,x,w,i,upper,floor);
      b.grid('wall',6,1,(u,v)=>at(u,.584-.549*v,-.764),.814);
      b.grid('sill',6,1,(u,v)=>at(u,.096-.224*v,-.637),.857);
      b.grid('sill',6,1,(u,v)=>at(u,.096,-1.062+.425*v));
      b.grid('coping',6,1,(u,v)=>at(u,.67-.127*v,-.705));
      b.grid('coping',6,1,(u,v)=>at(u,.67,-1.001+.296*v));
      for (const y of [.184,.524]) b.pole('rail',at(0,y,-.758),at(1,y,-.758),.031);
      split();
    }
  }
  for (let i=start;i<b.ground.length;i++) b.ground[i]=b.y+upper(b.positions[i*3]-b.x);
}

function snowPavilion(b,p,floor) {
  COURT_MODELS.pavilion(b,p);
  // 亭台下方补六面台基，沿坡收脚。正对雪路的一面藏在原石阶后面。
  b.grid('platform',6,1,(u,v)=>{
    const x=1.746*Math.cos(u*Math.PI*2)*p.w/4.61;
    const z=.579*Math.sin(u*Math.PI*2)-.535;
    return [x,v?floor(x,z)-.089:.13,z];
  },.826);
  // 暗色台基与冷灰衣料重合。按原画留出浅石踏步，止于原来能走到的台口内侧。
  b.box('snowStep',0,.061,.074,1.242,.24,.236);
  b.box('snowStep',0,.003,.279,1.241,.186,.202);
  for (const d of [-1,1]) {
    b.grid('limestone',1,1,(u,v)=>[d*(.617+.177*u),.242-.121*v,-.02+.403*v],1.105);
    b.box('limestone',d*.706,.033,.181,.177,.184,.396);
  }
}

const models={
  ...COURT_MODELS, pavilion:snowPavilion, banister, lanterns:lightLine, bank:retainingWall,
  table:footed(WEST.models.table), lampstone:footed(COURT_MODELS.lampstone),
};

function snow(places,bounds,terrain) {
  return {map:'snow',places,bounds,terrain,models,paints};
}

export const SNOW_SETS={
  snowGate:snow([['archway',20,2.4]],[14.7,.2,25.3,4.6]),
  snowRise:snow([],[16.5,-8.4,23.5,-3.98],m=>[stairAt(m,20)]),
  westBank:snow([['bank',4,-6.8],['bank',11,-6.8]],[-.5,-8,16.67,-7.39]),
  eastBank:snow([['bank',29.6,-6.8],['bank',37,-6.8]],[23.33,-8,41.45,-7.39]),
  snowHall:snow([['escort',20,-20.4]],[14.9,-25.3,25.1,-19.4]),
  snowWest:snow([['manor',3,-20.6]],[-3,-25.7,9,-19.6]),
  snowEast:snow([['manor',37,-20.6]],[31,-25.7,43,-19.6]),
  snowRed:snow([['lanterns',9.4,-13]],[6.8,-13.4,12,-12.6]),
  snowGold:snow([['lanterns',31,-13]],[28.4,-13.4,33.6,-12.6]),
  driftLights:snow([['lanterns',101.2,-11.4]],[98.6,-11.8,103.8,-11]),
  snowSeat:snow([['pavilion',121,49.3],['lampstone',117.7,50],
    ['table',124.5,50.6]],[117,46.86,125.6,51.6]),
  snowWatch:snow([['tower',78.8,-18.3]],[76.8,-20.9,80.8,-16.8]),
  driftWatch:snow([['tower',134,-13]],[132,-15.6,136,-11.5]),
  farWatch:snow([['tower',103,76.3],['weapons',101,79.2]],[99.5,73.7,105,79.7]),
};
