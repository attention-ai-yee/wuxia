import { WEST, lantern, wine, hamper, bowl } from './market.js';
import { WOOD, roof, panel, column, stoneLight, timberModels } from './portico.js';

const inn = 'b_winestreet', stone = 'p_rail';
const paints = {
  ...WOOD,
  wineFlag: [inn,[818,437,896,535],1.08],
  herbFlag: [inn,[1545,431,1597,500]],
  inside: [inn,[1004,449,1219,603]],
  pantry: [inn,[296,502,699,657]],
  dining: [inn,[1643,458,1802,608]],
  silkRed: [inn,[1006,392,1059,407,1000,405,1057,422],1.25],
  cover: [inn,[306,424,680,418,324,469,701,454],.764,2],
  railPost: [stone,[10,43,52,137],.96],
  lotusStone: [stone,[60,83,266,139],.93],
  handRail: [stone,[64,51,257,65],.93],
};

// 三开间酒楼，两边铺面各退半步。檐下留出掌柜和来客的位置。
function wineHouse(b) {
  for (let i=-6;i<=6;i++) b.box('platform',i*1.358,.104,-1.98,1.355,.25,3.23,.869+.049*Math.sin(i*5));
  for (let i=0;i<3;i++) for (let j=-2;j<=2;j++)
    b.box('marble',j*1.46,.06+i*.069,-.046-i*.143,1.456,.118,.181,.871+.061*Math.cos(i*3-j));
  b.box('plaster',0,2.925,-2.425,7.28,5.414,2.213);
  b.box('rafters',0,3.804,-1.181,7.37,.397,.411);
  panel(b,'inside',0,1.557,-1.306,3.105,2.667,1.15);
  for (const f of [-1,1]) {
    panel(b,'window',2.571*f,1.72,-1.304,1.936,2.54,.76);
    b.box('bracket',2.565*f,.683,-1.227,1.893,.85,.14);
    b.box('plaster',6.234*f,1.864,-2.454,5.11,3.288,2.144);
    panel(b,f<0?'pantry':'dining',6.221*f,1.382,-1.371,4.184,2.31,1.09);
    roof(b,6.28*f,3.195,-2.177,5.87,2.28,1.372);
    for (const x of [4.19,8.44]) column(b,f*x,.231,-.642,2.884,.12,'wood');
    b.box('rafters',6.242*f,2.964,-.62,5.211,.305,.337);
    b.box('wood',f*6.244,.978,-.81,2.22,.124,.651);
    for (const x of [5.34,7.16]) b.box('cedar',f*x,.583,-.782,.14,.747,.467);
    for (const x of [5.51,6.32,6.77]) bowl(b,x*f,1.042,-.778,.127);
    lantern(b,3.381*f,3.096,.137,1.146);
    if (f>0) lantern(b,7.922,2.832,-.222,.95);
    else lantern(b,-7.922,2.407,.486,.777);
    for (const x of [1.542,3.579]) column(b,f*x,.23,-.416,2.961,.144,'wood');
    for (const x of [1.23,3.397]) b.box('wood',x*f,4.71,-1.012,.164,1.588,.172);
    b.box('wood',f*3.521,2.615,-.936,.181,.18,1.262);
    b.grid('silkRed',12,2,(u,v)=>[f*(u*1.587),3.052-.37*Math.sin(u*Math.PI)-v*.146,
      .051+.06*Math.sin(u*Math.PI)+v*.037],1.09);
  }
  b.box('rafters',0,3.129,-.402,7.683,.249,.417);
  for (const f of [-1,1]) {
    for (const x of [1.523,3.547]) {
      b.box('bracket',x*f,3.188,.043,.137,.129,1.01,.85);
      b.pole('wood',[x*f,2.786,-.426],[x*f,3.218,.381],.063,.771);
    }
  }
  for (const x of [-2.298,0,2.298]) panel(b,'window',x,4.714,-1.305,2.143,1.248,1.06);
  b.box('rafters',0,5.394,-1.083,7.61,.229,.641);
  roof(b,0,5.622,-2.151,8.792,2.49,1.428);
  roof(b,0,3.29,-1.346,7.959,1.946,.63,{},true);
  // 酒幌与布棚分开挂在檐下。字取自酒肆原画，不能随侧墙反写。
  for (const [x,mat,w,h,z] of [[-2.423,'wineFlag',.884,1.168,.126],[4.718,'herbFlag',.621,.842,-.27]]) {
    b.pole('bracket',[x-w*.664,2.739,z],[x+w*.664,2.739,z],.039);
    for (const d of [-1,1]) b.pole('cord',[x,3.21,z-.25],[x+w*.518*d,2.739,z],.017);
    b.grid(mat,8,3,(u,v)=>[x+(u-.5)*w,2.713-v*h+.044*(2*u-1)**2,z+.063*Math.sin(u*8)*v]);
    if (x<0) for (let i=-2;i<=2;i++) b.box('silkRed',x+i*.198,1.48,z+.05*Math.cos(i),.086,.237,.021);
  }
  b.turn('silkRed',0,3.017,.102,[[.215,0],[.102,.176],[-.064,.181],[-.161,0]],1.4,9);
  for (const d of [-1,1]) b.pole('silkRed',[0,3.018,.124],[d*.119,2.464,.196],.042);
  const shade = (u,v)=>[-8.398+4.147*u,2.852-.394*v-.079*Math.sin(v*Math.PI)+.034*Math.cos(21*u),-1.235+1.931*v];
  b.grid('cover',20,4,shade);
  b.grid('cover',20,1,(u,v)=>{
    const [x,y,z]=shade(u,1);
    return [x,y-v*(.09+.096*Math.sin(19*u)**2),z];
  },.86);
  for (const x of [-8.343,-4.367]) b.pole('cane',[x,.223,-.42],[x,2.465,.582],.046);
  wine(b,2.657,.23,-.751,.393,1.147);
  wine(b,1.974,.23,-.612,.291,.851);
  hamper(b,-3.122,.23,-.616,.269,.489);
  hamper(b,4.621,.23,-.68,.316,.547,'leaves');
}

function quay(bridge) {
  return (b,p)=>{
    const n = Math.round(p.w/1.52), w=p.w/n, side=p.x<bridge?1:-1;
    b.box('rock',0,-.53,0,p.w,1.088,.367,.806);
    for (let j=0;j<=n;j++) {
      const x=(j-n/2)*w;
      b.box('railPost',x,.438,0,.228,.792,.23);
      b.box('lotusStone',x,.103,0,.267,.192,.275,.78);
      b.box('handRail',x,.887,0,.273,.125,.268);
      if (j===n) continue;
      b.box('lotusStone',x+w/2,.298,0,w-.215,.412,.133);
      b.box('handRail',x+w/2,.686,0,w-.222,.107,.154);
      for (const d of [.31,.69]) b.box('marble',x+w*d,.562,0,.08,.159,.093);
      b.box('moss',x+w/2,-.234,.193,w,.356,.07,.716+j*.032);
    }
    stoneLight(b,side*(p.w*.5-.145),.944,0,.688);
    b.box('lotus',side*(p.w*.5-.145),.843,0,.423,.22,.384);
  };
}

function town(places,bounds,extra={},reflect=false) {
  return { map:'town', places, bounds, reflect, paints, models:{ ...WEST.models,...timberModels,...extra } };
}

export const TOWN_SETS = {
  inn: town([['winestreet',-17,-9],['jars',-24.6,-7.4],['table',-21,-1.8],['table',-12.4,-1.6]],
    [-27,-14,-7,-.8],{ winestreet:wineHouse }),
  stoneBridge: town([['rail',8.025,9],['rail',19.86667,9],['stall',6.4,5],['table',1.4,6.4]],
    [.3,3.6,23.6,9.4],{ rail:quay(14) },true),
  woodBridge: town([['rail',-35.95,9],['rail',-27.1,9],['stall',-36.6,5]],
    [-39.4,3.6,-24.8,9.4],{ rail:quay(-31) },true),
  northHall: town([['pavilion',0,-44.6],['lampstone',-3.3,-43],['lampstone',3.3,-43],['lanterns',13,-42]],
    [-4,-47,16,-41.5]),
  northTea: town([['teastall',24,-42],['table',23,-39.5],['table',28,-40.5],['stall',34,-41.4],['baskets',37,-39]],
    [21,-44,37.9,-38.2]),
  northFair: town([['umbrella',30,-31.5],['baskets',28,-30.7],['lanterns',36.7,-31.2]],
    [27,-33.2,39.5,-29.8]),
};
