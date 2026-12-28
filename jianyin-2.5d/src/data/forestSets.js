import { WEST, hamper } from './market.js';
import { panel, roof, column, timberModels } from './portico.js';
import { ROAD_PAINT, cart, dryingRack, villageWell } from './wayside.js';

const herb = 'b_herbshop';
const paints = {
  ...ROAD_PAINT,
  shingle:[herb,[258,101,718,105,320,177,795,179],.921,2],
  roofBar:[herb,[296,176,940,180,296,197,939,196],1.02,2],
  lime:[herb,[978,108,1019,166],.94],
  post:[herb,[435,278,445,392],.96],
  screen:[herb,[112,276,181,389]],
  entry:[herb,[1065,277,1121,396]],
  pane:[herb,[1100,124,1172,178]],
  sign:[herb,[312,239,363,306]],
  teaTent:[herb,[377,206,930,209,414,235,964,235],.886,2],
  edge:[herb,[401,240,622,255],.9,2],
  chest:[herb,[528,295,590,392],1.083],
  crock:[herb,[482,335,502,351]],
  peachJar:[herb,[451,331,471,346]],
  sprigs:[herb,[766,278,780,307]],
  redRoot:[herb,[823,282,837,306]],
  petals:[herb,[848,366,883,372]],
  straw:[herb,[847,328,883,336]],
  tray:[herb,[837,339,886,344]],
  wallFoot:[herb,[467,417,589,432]],
  footing:['p_pavilion',[314,653,450,692],.831,0],
};

function crock(b,x,y,z,r,h,tone) {
  b.turn('crock',x,y,z,[[h*.775,r*.616],[h*.694,r*.96],[h*.541,r],[h*.082,r*.81],[0,r*.551]],tone);
  b.turn('peachJar',x,y,z,[[h,0],[h*.926,r*.592],[h*.808,r*.574],[h*.744,r*.873]],1.01);
  b.turn('rope',x,y+h*.864,z,[[.024,r*.633],[-.017,r*.633]],.89);
}

function herbRack(b) {
  for (const d of [-1,1]) for (const side of [-1,1])
    b.pole('crank',[4.055+d*1.043,.246,-.766+side*.321],[4.055+d*1.018,1.877,-.878+side*.283],.054);
  for (const y of [.819,1.464]) {
    b.box('plank',4.055,y,-.796,2.277,.074,.764,.77);
    for (const d of [-1,1]) {
      const x=4.055+d*.494;
      const mat=y<1 && d<0 ? 'petals' : d>0 ? 'straw' : 'seed';
      b.turn('tray',x,y+.029,-.831,[[.112,.376],[.078,.397],[0,.31]],.88,14);
      b.grid(mat,14,3,(u,v)=>{
        const t=2*Math.PI*u;
        return [x+.382*Math.cos(t)*v,y+.228-.091*v*v,-.831+.382*Math.sin(t)*v];
      },1,(u,v)=>[.5+.5*Math.cos(2*Math.PI*u)*v,.5+.5*Math.sin(2*Math.PI*u)*v],true);
    }
  }
  b.pole('plank',[2.399,2.493,-.368],[5.731,2.493,-.368],.042);
  for (let j=0;j<6;j++) {
    const x=2.81+j*.408;
    const mat=j%3===2?'redRoot':'sprigs';
    b.pole('rope',[x,2.539,-.368],[x,2.366,-.368],.019);
    for (let i=-2;i<=2;i++) {
      const dx=.084*i, y=1.792+.068*Math.sin(j*15+i*1.61);
      b.grid(mat,2,4,(u,v)=>[x+(u-.5)*.089+dx*v,2.39-(2.39-y)*v,
        -.368+.096*Math.sin(j+i+v*3)+.014*Math.sin(u*4)],1.08-.074*i);
    }
    b.turn('rope',x,2.374,-.368,[[.044,.085],[0,.071]]);
  }
}

function apothecary(b) {
  // 坡地上台基向下延伸，屋内地板水平。只在原有的墙根内做踏步。
  for (let i=-7;i<=7;i++) {
    b.box('wallFoot',i*1.166,-.076,-1.91,1.161,.696,3.332,.878+.047*Math.sin(i*9));
    b.grid('footing',1,1,(u,v)=>[(i+u-.5)*1.166,.274,-1.491+1.26*v],.97+.031*Math.cos(i*4));
  }
  for (const [x,w] of [[-1.73,2.52],[7.011,1.474]]) {
    b.box('marble',x,.119,-.067,w,.361,.299,.853);
    b.box('marble',x,.214,-.208,w,.122,.181,.942);
  }
  b.box('lime',-.833,2.068,-2.283,13.452,3.626,2.408,.86);
  b.box('screen',-7.752,1.481,-2.168,1.937,2.409,2.404,.841);
  b.box('lime',7.315,2.711,-2.37,2.93,4.99,2.464);
  const tile={tile:'shingle',lip:'roofBar',tone:.91,course:6.82};
  roof(b,7.359,5.281,-2.167,3.783,2.42,1.323,tile);
  roof(b,7.295,3.03,-1.34,3.577,1.783,.819,tile,true);
  roof(b,-.66,3.858,-2.122,14.035,2.39,1.477,tile);
  roof(b,-7.906,2.769,-2.382,2.764,1.857,.799,{tile:'teaTent',tone:.794});
  for (const x of [6.066,8.596]) b.box('post',x,4.406,-1.118,.127,1.62,.141,.805);
  for (const y of [3.63,5.147]) b.box('bracket',7.332,y,-1.108,2.659,.127,.153);
  b.box('bracket',7.339,2.935,-.512,2.846,.182,.317);
  for (const x of [6.29,8.339]) column(b,x,.276,-.438,2.586,.101,'post');
  panel(b,'entry',6.906,1.58,-1.113,1.008,2.59);
  for (const [x,y,w,h] of [[7.32,4.372,2.026,1.156],[8.052,1.808,.692,1.797]])
    panel(b,'pane',x,y,-1.117,w,h);
  for (const x of [-6.824,-3.606,-.032,2.131,5.784,8.674])
    column(b,x,.266,-.426,x>6?2.686:3.404,.126,'post');
  b.box('rafters',-.693,3.628,-.442,13.242,.219,.418);
  for (const x of [-4.932,1.14,5.241]) {
    b.box('screen',x,1.704,-1.067,1.634,2.87,.134);
    panel(b,'pane',x,2.022,-.99,1.41,1.61);
  }
  b.box('chest',-1.94,1.486,-1.004,1.319,2.371,.449,1.047);
  for (const x of [-2.998,-.681]) {
    b.box('screen',x,1.588,-1.062,.765,2.644,.164,.752);
    for (let j=0;j<3;j++) {
      const y=.731+j*.638;
      b.box('crank',x,y,-.793,.845,.066,.518,.889);
      for (const f of [-1,1]) crock(b,x+f*.184,y+.04,-.795,.172,.42+.064*Math.cos(j+x),1+j*.036);
    }
  }
  for (const d of [-1,1]) {
    b.pole('crank',[.989+d*.676,.268,-.536],[.989+d*.579,.862,-.536],.042);
    b.pole('cord',[-5.732+d*.409,2.921,.17],[-5.732,3.567,-.436],.02);
  }
  b.box('plank',.989,.874,-.536,1.688,.131,.411);
  hamper(b,-6.16,.273,-.628,.361,.633,'straw');
  hamper(b,2.671,.273,-.684,.329,.563,'seed');
  herbRack(b);
  for (let i=0;i<3;i++) {
    const x=-4.977+i*3.564;
    const cloth=(u,v)=>[x+u*3.571,3.543-v*.427-.047*Math.sin(u*21)-.126*Math.sin(v*Math.PI),-.911+1.642*v];
    b.grid('teaTent',18,5,cloth,.949-.027*i);
    b.grid('edge',18,1,(u,v)=>{
      const [x,y,z]=cloth(u,1);
      return [x,y-v*(.211+.037*Math.cos(17*u)),z+.015*Math.sin(22*u)];
    });
    b.pole('plank',cloth(0,0),cloth(0,1),.026);
  }
  b.pole('post',[-6.229,2.95,.168],[-5.198,2.95,.168],.04);
  panel(b,'sign',-5.728,2.307,.183,.817,1.231);
  for (let i=0;i<4;i++) {
    const x=-6.134+i*.204;
    b.grid('edge',2,1,(u,v)=>[x+u*.204,1.699-v*(.201-.184*Math.abs(u*2-1)),.181],.859);
  }
}

function wayside(map,places,bounds) {
  return { map, places, bounds, paints, models:{ ...WEST.models, ...timberModels,
    cart, herbcart:cart, drying_rack:dryingRack, well:villageWell, herbshop:apothecary } };
}

export const FOREST_SETS = {
  groveFerry: wayside('grove',[['teastall',-11.8,86.5],['table',-15.5,87.4],['baskets',-8.8,86.8],
    ['lanterns',-12.6,94.2],['jars',-4,95.7]],[-16.5,84.6,-3.2,96.6]),
  groveLookout: wayside('grove',[['pavilion',33.5,81.5],['lampstone',30.4,82.8],['cart',39.2,88.4]],
    [29.8,79,40.4,88.8]),
  groveCamp: wayside('grove',[['cart',-32.4,57.4],['baskets',-35,56],['jars',-45.4,61.4],
    ['table',-33.6,63.6]],[-46.2,55.1,-31.3,64.6]),
  groveRest: wayside('grove',[['table',26.6,68.4],['baskets',24.6,64.4]],[23.8,63.5,27.6,69.4]),
  herbHall: wayside('valley',[['herbshop',-34,-14],['herbcart',-24.4,-11]],[-43.5,-18.9,-23.3,-10.6]),
  herbWell: wayside('valley',[['well',-8.5,-9.6],['baskets',-11.6,-12]],[-12.4,-13,-7,-8.3]),
  southHall: wayside('valley',[['pavilion',-13,35.4],['lampstone',-9.7,36]],[-15.6,33,-9,36.6]),
  dryingYard: wayside('valley',[['herbcart',40,36.4],['drying_rack',46,35.7],['drying_rack',49.5,35.6],
    ['baskets',55,34]],[38.9,33,55.8,36.8]),
  eastHall: wayside('valley',[['pavilion',62,38],['table',58.6,40.2],['baskets',65,39.8]],
    [57.6,35.6,65.8,41.2]),
  herbShade: wayside('valley',[['umbrella',54,-12],['table',55.6,-9.6],['baskets',51.6,-11]],
    [50.7,-13.9,56.7,-8.5]),
  eastCamp: wayside('valley',[['cart',83.6,-10.6],['baskets',81,-12],['jars',70.6,-6.6],['table',82.4,-4.4]],
    [69.8,-13,84.7,-3.4]),
};
