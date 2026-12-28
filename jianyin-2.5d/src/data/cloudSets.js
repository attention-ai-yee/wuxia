import { COURT_MATERIALS, COURT_MODELS } from './courtSets.js';
import { WEST } from './market.js';
import { column, panel, roof } from './portico.js';
import { platform } from './courtyard.js';
import { STONE, stairAt, banister, bridgeAt, crowns, ledge } from './terrace.js';

const tao='b_tao';
const paints={
  ...COURT_MATERIALS, ...STONE,
  darkTile:[tao,[250,137,1001,127,410,314,1154,294],.838,2],
  endTile:[tao,[378,333,1152,304,378,362,1152,333],.886,2],
  crestBar:[tao,[316,86,903,79,316,119,903,113],.99,2],
  twinDoor:[tao,[622,458,879,442,622,689,879,676]],
  whiteLime:[tao,[225,465,268,603],.858],
  framed:[tao,[945,448,1135,436,945,597,1135,585]],
  apronDoor:[tao,[1037,591,1127,639]],
  eaveBand:[tao,[344,427,555,419,344,452,555,445]],
  darkPost:[tao,[282,463,314,636],1.09],
  trigrams:[tao,[727,379,799,451],1.145],
  ormolu:[tao,[644,43,671,65]],
};

function monastery(b,p) {
  const w=p.w*.87;
  platform(b,w,-2.071,2.071,.805);
  b.box('whiteLime',0,2.757,-2.476,w-.54,3.931,2.087);
  b.box('darkPost',0,2.577,-1.404,w-.754,3.426,.144);
  for (const x of [-3.342,0,3.342]) {
    if (x) {
      panel(b,'framed',x,2.751,-1.324,3.148,2.266);
      for (const d of [-1,0,1]) panel(b,'apronDoor',x+d*1.049,1.21,-1.324,1.048,.811);
    } else panel(b,'twinDoor',0,2.344,-1.324,3.148,3.081);
    for (const y of [4.026,4.307]) b.box('eaveBand',x,y,-.902,3.236,.285,1.168);
  }
  for (const x of [-5.017,-1.671,1.671,5.017]) {
    column(b,x,.813,-.627,3.676,.213,'darkPost');
    for (const d of [-1,1])
      b.pole('darkPost',[x,4.176,-.624],[x+d*.719,4.607,-.624],.091,.934);
    b.box('bracket',x,4.671,-.598,1.242,.157,1.432);
  }
  for (const d of [-1,1]) {
    for (const x of [2.445,4.889]) {
      b.box('limestone',d*x,1.211,-.411,.309,.806,.317);
      b.box('sill',d*x,.889,-.411,.427,.161,.421);
      b.turn('paleLotus',d*x,1.603,-.411,[[.317,0],[.251,.116],[.156,.167],[.053,.148],[0,.104]]);
    }
    for (const x of [3.101,4.229]) b.box('scroll',x*d,1.157,-.402,1.114,.487,.169);
    b.box('sill',d*3.653,1.454,-.411,2.534,.154,.211);
    b.box('sill',d*3.653,.881,-.411,2.534,.169,.236);
    for (const z of [-3.27,-1.565]) column(b,d*5.293,.821,z,3.769,.145,'darkPost');
  }
  // 八角牌在檐底单独取样，避免横梁把阴阳图拉成长条。
  b.grid('trigrams',8,1,(u,v)=>{
    const a=u*Math.PI*2+Math.PI/8;
    return [.479*Math.cos(a)*v,4.155+.479*Math.sin(a)*v,-.281];
  },1,(u,v)=>{
    const a=u*Math.PI*2+Math.PI/8;
    return [.5+.5*v*Math.cos(a),.5-.5*v*Math.sin(a)];
  },true);
  b.box('darkPost',0,4.724,-1.969,w+.066,.249,3.429);
  roof(b,0,4.984,-1.668,w+1.532,2.573,2.342,
    {tile:'darkTile',ridge:'crestBar',lip:'endTile',course:6.37});
  b.turn('ormolu',0,7.438,-1.668,
    [[1.021,0],[.881,.064],[.786,.132],[.673,.14],[.551,.096],[.432,.282],[.251,.326],[.058,.242],[0,.394]],.985,12);
  for (const d of [-1,1]) {
    for (let i=0;i<8;i++) {
      const q=t=>[d*(.361+.124*t),7.486+Math.sin(.827*t)*.15,-1.668];
      b.pole('crestBar',q(i),q(i+1),.065);
    }
  }
}

function cloud(places,bounds,terrain) {
  return {map:'wudang',places,bounds,terrain,paints,
    models:{...COURT_MODELS,table:WEST.models.table,jars:WEST.models.jars,tao:monastery,
      banister,crowns,ledge}};
}

export const CLOUD_SETS={
  cloudGate: cloud([['archway',-27,13.4]],[-32.3,11.2,-21.7,15.6]),
  cloudRoad: cloud([],[-22.7,9.1,-12.9,12.9],m=>[bridgeAt(m,-17.8,11)]),
  cloudCross: cloud([],[1.1,-.91,10.9,2.91],m=>[bridgeAt(m,6,1)]),
  cloudSouth: cloud([],[20.1,5.1,23.9,12.9],m=>[bridgeAt(m,22,9)]),
  southRim: cloud([],[8.7,6.4,20.29,10.8],()=>[{k:'ledge',x:14.52,z:0,width:11.04,n:8}]),
  eastRim: cloud([],[25.4,1,30.1,4.2],()=>[{k:'ledge',x:27.72,z:0,width:4.16,n:3}]),
  cloudHall: cloud([['tao',18,-17.6],['incense',15.1,-14.8],
    ['lampstone',12.7,-14.2],['lampstone',23.2,-14.2]],[11.4,-22.3,24.6,-13.6]),
  cloudRise: cloud([],[14.7,-13.3,21.3,-9.8],m=>[stairAt(m,18)]),
  cloudTea: cloud([['table',27,19]],[25.7,18.1,28.3,20]),
  pineSeat: cloud([['pavilion',54.9,35.6],['table',48,36.2],['jars',45,39.2]],[43.7,33.2,57.5,39.96]),
  eastSeat: cloud([['pavilion',132,-3],['lampstone',128.8,-2],
    ['lampstone',135.1,-2]],[128.2,-5.5,135.8,-1.3]),
};
