import { hamper } from './market.js';
import { WOOD, roof } from './portico.js';

const herb = 'p_herbcart', cloth = 'p_drying_rack', wagon = 'p_cart', well = 'p_well';
const tau = Math.PI*2;
export const ROAD_PAINT = {
  ...WOOD,
  plank:[herb,[318,142,341,171],1.07],
  rimWood:[herb,[326,121,367,96,326,131,367,106]],
  seed:[herb,[238,26,302,45]],
  pack:[wagon,[292,105,346,151],.95],
  trunk:[wagon,[265,76,292,110]],
  rivet:[wagon,[375,236,396,258]],
  bamboo:[cloth,[56,333,75,336,25,512,47,512]],
  blueCloth:[cloth,[171,74,411,77,171,461,409,470],.941],
  whiteCloth:[cloth,[491,83,725,79,499,469,730,469],.81],
  blocks:[well,[168,383,228,427],1.06],
  crank:[well,[283,163,301,312]],
  wellTop:[well,[99,36,300,45,33,121,238,134],.9,2],
  wellTile:[well,[140,276,161,294],.79],
  bucket:[well,[160,296,219,319]],
};

function wheel(b,x,z,r) {
  const point=(t,a=1,d=0)=>[x+Math.cos(t*tau)*r*a,r+Math.sin(t*tau)*r*a,z+d];
  for (const d of [-.046,.046])
    b.grid('rimWood',16,1,(u,v)=>point(u,1-.135*v,d),.795,(u,v)=>[1-Math.abs(u*2-1),v],true);
  for (const a of [1,.865])
    b.grid('trunk',16,1,(u,v)=>point(u,a,v*.092-.046),.84,(u,v)=>[1-Math.abs(u*2-1),v],true);
  for (let i=0;i<7;i++) b.pole('plank',point(i/14,.89),point(.5+i/14,.89),.016,.94,5);
  b.pole('crank',point(0,0,-.082),point(0,0,.066),.096,.95,10);
  b.turn('rivet',x,r,z+.069,[[.061,0],[.043,.044],[-.038,.051],[-.065,0]],.81,6);
}

// 车把朝向跟随原图镜像。车轮和把手都收在原有的通行边界内。
export function cart(b,p) {
  const medicine = p.k==='herbcart', x=.212, z=-.502;
  for (const d of [-1,1]) {
    wheel(b,x,z+d*.507,.402);
    b.pole('plank',[-.863,.078,z+d*.247],[-.21,.576,z+d*.39],.036);
    b.turn('cord',-.529,.16,z+d*.315,[[.181,.028],[.096,.017],[.09,.035],[-.183,.042]],.87,6);
    b.box('plank',x,.687,z+d*.428,1.19,.262,.052);
    b.box('rimWood',x,.852,z+d*.432,1.231,.069,.078);
    for (const a of [-1,1]) b.box('trunk',x+a*.542,.677,z+d*.434,.068,.441,.074);
  }
  b.pole('crank',[x,.411,-1.03],[x,.411,.027],.049);
  b.box('plank',x,.509,z,1.253,.15,.907);
  b.box('plank',x+.547,.71,z,.063,.31,.82);
  b.box('rimWood',-.752,.157,z,.063,.041,.557);
  if (medicine) {
    for (const [a,c,r,h] of [[-.13,-.29,.18,.403],[-.144,-.703,.184,.539],
      [.275,-.653,.246,.801],[.246,-.234,.192,.507]]) hamper(b,a,.583,c,r,h,'seed');
    b.box('trunk',.592,.913,z,.237,.664,.66);
    b.box('plank',.592,1.236,z,.258,.058,.676);
  } else {
    for (const [a,c,y,w,h,mat] of [[.014,-.492,.575,.661,.478,'trunk'],[.54,-.483,.575,.367,.655,'pack'],
      [.042,-.487,1.062,.515,.379,'pack'],[.564,-.49,1.235,.329,.237,'trunk']]) {
      b.box(mat,a,y+h/2,c,w,h,.706);
      for (const d of [-1,1]) {
        b.box('cord',a+d*w*.29,y+h/2,c,.031,h+.017,.724);
        b.box('cord',a,y+h/2,c+d*.209,w+.017,h+.018,.031);
      }
    }
  }
}

export function dryingRack(b) {
  for (const a of [-1,1]) {
    const x=a*1.018;
    for (const d of [-1,1]) b.pole('bamboo',[x,-.06,-.5+d*.47],[x,1.893,-.5-d*.079],.054,.91);
    b.box('cane',x,.322,-.5,.072,.067,.816);
    for (const y of [1.468,1.685]) b.turn('rope',x,y,-.5,[[.032,.089],[-.037,.089]]);
  }
  b.pole('cane',[-1.27,1.612,-.5],[1.27,1.612,-.5],.056);
  for (const d of [-1,1]) {
    const cloth=d<0?'blueCloth':'whiteCloth';
    for (const side of [-1,1]) b.grid(cloth,16,7,(u,v)=>{
      const arc=Math.cos(3*Math.PI*u+.6*d), x=.48*d+.723*(u-.5)*(1+.07*v);
      return [x,1.614-(side>0 ? 1.214 : 1.14)*v+.033*arc*v,-.5+side*(.062+.075*v+.043*arc*v)];
    },side>0 ? 1 : .73);
    b.grid(cloth,16,6,(u,v)=>[.48*d+.723*(u-.5),1.614+.068*Math.sin(v*Math.PI),-.5+.064*Math.cos(v*Math.PI)]);
  }
}

export function villageWell(b) {
  // 井栏分三层错缝。井中保留水面、绳和提桶。
  for (let j=0;j<3;j++) for (let i=0;i<10;i++) {
    const pt=(u,v,r)=>[r*Math.cos((i+.5*j+.989*u)*tau/10),j*.278-.049+.281*v,r*Math.sin((i+.5*j+.989*u)*tau/10)];
    for (const r of [.628,.927]) b.grid('blocks',3,1,(u,v)=>pt(u,v,r),r>.8 ? .94 : .58);
    b.grid('marble',3,1,(u,v)=>pt(u,1,.627+.299*v),.89);
  }
  for (const x of [-.811,.811]) {
    b.box('crank',x,1.03,.098,.16,2.189,.159,.787);
    for (const d of [-1,1]) b.pole('plank',[x,1.814,.098],[x,2.126,.098+d*.394],.057);
  }
  b.box('plank',0,2.119,.098,1.966,.165,1.054);
  roof(b,0,2.235,.016,2.531,.974,.624,{tile:'wellTop',beam:'plank',tone:.854});
  b.turn('wellTile',0,.285,0,[[0,0],[0,.655]],.588,16);
  b.pole('crank',[-.983,1.683,.092],[1.035,1.683,.092],.073);
  for (let j=-4;j<=4;j++) b.pole('cord',[j*.047-.021,1.683,.092],[j*.047+.021,1.683,.092],.13);
  b.pole('cord',[0,1.583,.21],[0,1.169,.21],.018);
  for (const d of [-1,1]) b.pole('rope',[0,1.18,.21],[d*.164,.978,.21],.017);
  b.turn('bucket',0,.686,.21,[[.321,.165],[0,.146]]);
  b.turn('wellTile',0,.686,.21,[[.316,0],[.316,.161]],.46);
  b.pole('crank',[1.019,1.683,.092],[1.019,1.372,.092],.028);
  b.pole('plank',[1.019,1.372,.092],[1.224,1.372,.092],.051);
}
