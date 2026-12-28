import { PAINT, lantern } from './market.js';

const inn = 'b_winestreet', summer = 'p_pavilion', light = 'p_stone_lantern';
export const WOOD = {
  ...PAINT,
  rafters: [inn,[818,193,1104,214]],
  tiles: [inn,[730,87,1291,83,828,177,1399,173],.759,2],
  crown: [inn,[761,55,1243,57,761,78,1243,78],.95,2],
  rim: [inn,[756,176,1238,174,756,194,1238,193],1.02,2],
  plaster: [inn,[584,213,661,249],.92],
  wood: [inn,[756,442,780,590],1.06],
  window: [inn,[840,225,951,306]],
  eave: [summer,[361,88,389,88,235,285,513,285],.822,2],
  spine: [summer,[358,19,395,49],.97,2],
  cedar: [summer,[230,365,255,645]],
  bracket: [summer,[291,335,486,354]],
  marble: [summer,[315,650,429,691]],
  platform: [summer,[310,696,481,716],.97],
  carved: [light,[90,266,143,356]],
  candle: [light,[85,163,140,208],.94,3],
  lampCap: [light,[104,84,155,131],.761,2],
  lotus: [light,[28,423,165,457],1.06],
};

export function panel(b,mat,x,y,z,w,h,tone=1) {
  b.grid(mat,1,1,(u,v)=>[x+w*(u-.5),y+h*(.5-v),z],tone);
}

// 正脊、垂脊和檐口都沿瓦面的曲线取点，远看是轮廓，走到边上能看见檐底。
export function roof(b,x,y,z,width,depth,rise,m={},frontOnly=false) {
  const { tile='tiles', ridge='crown', lip='rim', beam='rafters', tone=1 }=m;
  const count = Math.max(1, Math.round(width/(m.course || 4.45)));
  const lift = Math.min(.52,rise*.37);
  for (const face of frontOnly ? [1] : [1,-1]) {
    const point = (u,v,h=0)=>{
      const t = u*2-1;
      const corner = (1+v*1.6)*.4*t**8;
      return [x+t*(width*.5-.31*(1-v)),y+rise*(1-v)**1.62+lift*corner+h,z+v*depth*face];
    };
    for (let i=0;i<count;i++) {
      b.grid(tile,12,6,(u,v)=>point((i+u)/count,v),tone,(u,v)=>[i%2 ? 1-u : u,v]);
      b.grid(lip,12,1,(u,v)=>point((i+u)/count,1,.016-v*.126),tone);
      b.grid(beam,12,6,(u,v)=>point((i+u)/count,v,-.125),.61);
    }
    for (const u of [0,1]) {
      for (let i=0;i<6;i++) b.pole(ridge,point(u,i/6),point(u,(i+1)/6),.096,tone);
      const [a,h,c]=point(u,1);
      b.pole(ridge,[a,h,c],[a+(u-.5)*.19,h+.146,c+face*.12],.077,tone);
    }
    if (!frontOnly) {
      for (const u of [.055,.945]) b.grid(beam,6,1,(v,t)=>{
        const [a,h,c]=point(u,v);
        return [a-(u-.5)*.62*v,h*(1-t)+(y-.125)*t,c];
      },.82);
    }
  }
  b.grid(ridge,24,8,(u,v)=>[
    x+(width-.62)*(u-.5), y+rise+.05+lift*.4*(2*u-1)**8+.108*Math.cos(2*Math.PI*v),
    z+.108*Math.sin(2*Math.PI*v),
  ],tone,(u,v)=>[u,1-Math.abs(2*v-1)]);
  for (const d of [-1,1]) {
    const a=x+d*(width*.5-.31), h=y+rise+lift*.4;
    b.turn(ridge,a,h,z,[[.43,.01],[.32,.105],[.19,.132],[.06,.098],[-.04,.14]],tone,6);
  }
}

export function column(b,x,y,z,h,r=.13,mat='cedar') {
  b.turn('marble',x,y,z,[[.264,r],[.227,1.39*r],[.09,r*1.48],[.018,r*1.33],[0,r]],.9,8);
  b.turn(mat,x,y,z,[[h,r*.93],[.237,r]],1,10);
  for (const a of [.26,h-.19]) b.turn('bracket',x,y+a,z,[[.033,r*1.1],[-.033,r*1.1]],.84,8);
  b.box('bracket',x,y+h-.09,z,r*3,.164,r*2.45);
  b.box('bracket',x,y+h+.047,z,r*4.8,.116,r*3.22);
  for (const d of [-1,1]) b.pole('bracket',[x,y+h-.314,z],[x+d*r*2.29,y+h+.017,z],r*.501,.87,5);
}

export function stoneLight(b,x,y,z,s=1) {
  const rect = (mat,h,w,d)=>b.box(mat,x,y+h*s,z,w*s,d*s,w*s);
  rect('marble',.066,.608,.132);
  rect('lotus',.21,.515,.181);
  rect('marble',.328,.572,.077);
  rect('carved',.552,.25,.4);
  rect('lotus',.786,.409,.112);
  rect('candle',.972,.308,.281);
  for (const a of [-1,1]) for (const c of [-1,1])
    b.box('marble',x+a*.161*s,y+.966*s,z+c*.161*s,.05*s,.292*s,.05*s);
  rect('lotus',1.139,.424,.084);
  b.turn('lampCap',x,y,z,[[1.638,.01],[1.57,.067],[1.486,.063],[1.434,.123],
    [1.38,.11],[1.219,.397],[1.17,.351],[1.16,0]].map(([h,r])=>[h*s,r*s]),1,8);
  b.light(x,y+.96*s,z,2.93*s,[1,.58,.22],.76);
}

export function lanternLine(b,p) {
  const x=p.w*.43,h=p.H;
  for (const d of [-x,x]) {
    b.pole('cane',[d,0,0],[d,h,0],.057,1.1);
    for (const y of [.19,.86,h-.26]) b.turn('cord',d,y,0,[[.047,.071],[-.045,.071]]);
    for (const z of [-1,1]) b.pole('cane',[d,.64,0],[d,0,z*.18],.047);
  }
  const wire = t=>[x*t,h-.23-(1-t*t)*.59,0];
  for (let i=-5;i<5;i++) b.pole('cord',wire(i/5),wire((i+1)/5),.018);
  for (let i=-4;i<=4;i++) {
    const [a,y]=wire(i/5);
    if (i%2===0) lantern(b,a,y,0,.72);
    else {
      b.pole('cord',[a,y,0],[a,y-.76,0],.012);
      b.turn('red',a,y-.42,0,[[.13,0],[0,.112],[-.18,.014],[-.41,.038]],1.28,8);
    }
  }
}

export function pavilion(b,p) {
  const s=p.w/4.61, h=p.H*.589;
  // 立柱立在台基内，檐角伸出到可以走过的路面上方。
  const corners = [[-.5,1],[.5,1],[1,0],[.5,-1],[-.5,-1],[-1,0]];
  const pos=(i,y,r=1.67,d=.493)=>{
    const [x,z]=corners[i%6];
    return [x*r*s,y,z*d-.535];
  };
  for (let i=0;i<6;i++) {
    const a=pos(i,0), c=pos(i+1,0);
    b.grid('marble',1,1,(u,v)=>[(a[0]*(1-u)+c[0]*u)*v*1.096,.235,
      -.535+((a[2]+.535)*(1-u)+(c[2]+.535)*u)*v*1.136]);
    b.pole('platform',pos(i,.122,1.75,.505),pos(i+1,.122,1.75,.505),.13,.96,8);
    column(b,a[0],.222,a[2],h-.289,.112*s);
    for (const y of [h-.086,h+.046]) b.pole('bracket',pos(i,y),pos(i+1,y),.103);
    if (i>0) {
      for (const y of [.313,.728]) b.pole('cedar',pos(i,y),pos(i+1,y),.052);
      for (const u of [.28,.72]) b.box('cedar',a[0]*(1-u)+c[0]*u,.522,a[2]*(1-u)+c[2]*u,.044,.425,.044);
    }
    const point=(u,v)=>{
      const t=(2*u-1)**6, rise=p.H*.299;
      const a=pos(i,0,.16+2.15*v,.116+1.477*v), c=pos(i+1,0,.16+2.15*v,.116+1.477*v);
      return [a[0]*(1-u)+c[0]*u,h+.158+rise*(1-v)**1.84+.219*t*v**4,a[2]*(1-u)+c[2]*u];
    };
    b.grid('eave',12,7,point);
    b.grid('bracket',12,1,(u,v)=>{
      const [x,y,z]=point(u,1);
      return [x,y-.121*v,z];
    });
    for (let j=0;j<7;j++) b.pole('spine',point(0,j/7),point(0,(j+1)/7),.064);
    const [x,y,z]=point(0,1);
    b.pole('spine',[x,y,z],[x*1.027,y+.136,z+(z+.535)*.045],.055);
  }
  b.turn('spine',0,h+.145+p.H*.299,-.535,[[.383,0],[.298,.139],[.158,.098],[.087,.232],[-.04,.162]]);
  for (const x of [0,-.68,.68]) {
    const top=x ? .68 : 1.033, r=x ? .178 : .446;
    b.turn('marble',x,.23,-.48,[[top-.23,0],[top-.23,r],[top-.35,r],[top-.378,.119],[.086,.12],[.062,.173],[0,.171]]);
  }
  b.box('marble',0,.072,.052,1.21,.151,.197);
}

export const timberModels = { pavilion, lanterns:lanternLine, lampstone:(b,p)=>stoneLight(b,0,0,0,p.H/1.72) };
