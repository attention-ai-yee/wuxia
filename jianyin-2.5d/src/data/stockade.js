import { FORT_OPENING } from './scenery.js';
import { WOOD, panel, roof, column } from './portico.js';

const gate='b_gate_fort', watch='p_watchtower', rack='p_weapon_rack', forge='b_smithy';
export const STOCK = {
  ...WOOD,
  stake:[gate,[476,553,502,691],1.05],
  sharpen:[gate,[464,473,491,492]],
  ropeLoop:[gate,[277,561,371,561,277,576,371,575],.87],
  scarf:[gate,[577,490,613,523],1.091],
  flapRed:[gate,[332,61,375,88],.93],
  rafter:[watch,[169,321,190,452]],
  reedRoof:[watch,[214,61,245,65,100,153,374,145],.87,2],
  ropeKnot:[watch,[154,464,191,482],.828],
  iron:[rack,[307,184,319,240],1.07],
  tip:[rack,[130,33,141,53],1.25],
  tassel:[rack,[131,102,146,125]],
  blocksForge:[forge,[323,434,366,474]],
  wellBlue:[forge,[834,576,890,590]],
  forgeWall:[forge,[105,357,160,421]],
  ovens:[forge,[327,384,459,620]],
  tools:[forge,[517,375,707,526]],
  smith:[forge,[746,373,836,507]],
  coals:[forge,[377,509,406,531],.946,3],
  tank:[forge,[818,614,932,659],.836],
  forgeTile:[forge,[223,86,837,85,356,273,1021,275],.925,2],
};

function streamer(b,x,y,z,w) {
  b.pole('stake',[x,y-.126,z],[x,y+.982,z],.036);
  b.turn('brass',x,y+.998,z,[[.157,0],[.067,.076],[0,.054]]);
  for (let i=0;i<3;i++) b.grid('flapRed',9,2,(u,v)=>{
    const t=u*w*(1-.105*i+.127*Math.sin(i*2.7+v*2)*u**3);
    return [x+t,y+.887-(i+v)*.169-.21*t-.063*Math.sin(8*t),z+.081*Math.sin(t*7+i*.142)];
  },.965+i*.05);
}

function watchRoof(b,x,y,z,r,h) {
  for (let i=0;i<8;i++) {
    const point=(u,v)=>{
      const a=(u+i)*Math.PI*.25;
      const fringe=.072*Math.sin(45*a+.21)*v**6;
      return [x+Math.cos(a)*r*v,y+h*(1-v)**1.32+fringe,z+Math.sin(a)*r*v*.838];
    };
    b.grid('reedRoof',12,5,point,.963+.054*Math.cos(i*17));
    b.grid('reedRoof',12,1,(u,v)=>{
      const [x,y,z]=point(u,1);
      return [x,y-(.09+.058*Math.sin(91*u))*v,z];
    },.684);
  }
  b.turn('ropeKnot',x,y+h,z,[[.194,0],[.117,.078],[0,.084],[-.14,.235]]);
}

function lookout(b,x,y,z,width,depth,h,floor,flag=false) {
  const d=depth/2,a=width/2;
  const rail=h+.715, eave=h+(flag?1.48:1.689);
  for (const sign of [-1,1]) {
    const front=z+sign*d;
    for (const side of [-1,1]) {
      const foot=x+side*a, base=floor(foot,front), top=x+side*a*.793;
      b.box('marble',foot,base+.057,front,.332,.252,.316,.89);
      b.pole('rafter',[foot,base+.112,front],[top,h,front],.117);
      b.pole('stake',[top,h,front],[top,eave,front],.087);
      b.turn('ropeKnot',top,h+.69,front,[[.036,.108],[-.052,.107]]);
      if (sign>0) {
        b.pole('stake',[top,rail,z-d],[top,rail,z+d],.047);
        for (const t of [.33,.66]) b.box('rafter',top,h+.328,z+(2*t-1)*d,.063,.66,.065);
      }
    }
    b.pole('rafter',[x-a*.796,rail,front],[x+a*.796,rail,front],.058);
    b.pole('rafter',[x-a*.968,eave-.109,front],[x+a*.968,eave-.109,front],.086);
    for (let i=-2;i<=2;i++) b.box('rafter',x+i*a*.247,h+.364,front,.073,.74,.082);
    for (const f of [-1,1]) b.pole('rafter',[x+f*a*.914,y+h*.52,front],[x-f*a*.782,h,front],.064,.878);
    b.pole('ropeLoop',[x-a*.993,y+h*.518,front],[x+a*.993,y+h*.518,front],.062);
  }
  b.box('rafter',x,h-.042,z,width,.161,depth+.208);
  b.box('stake',x,eave-.086,z,width,.159,depth+.228);
  watchRoof(b,x,eave,z,width*.684,.826);
  if (flag) streamer(b,x,eave+.822,z,.902);
  else {
    const base=floor(x-a-.069,z+.069);
    for (const t of [-1,1]) b.pole('rafter',[x-a-.069,base-.035,z+.069+t*.187],[x-a+.147,h,z+.069+t*.187],.037);
    for (let i=1;i<12;i++) b.box('rafter',x-a-.069+.216*i/12,base+(h-base)*i/12,z+.069,.081,.061,.426);
  }
}

export function watchtower(b,p,floor) {
  lookout(b,0,0,-.498,2.539,.901,3.587,floor);
}

export function fortGate(b,p,floor) {
  const [a,c]=FORT_OPENING.map(t=>(t-.5)*p.w), center=(a+c)/2;
  for (const [l,r,sign] of [[-p.w/2,a,-1],[c,p.w/2,1]]) {
    const n=Math.round((r-l-.21)/.296);
    for (let j=0;j<n;j++) {
      const x=l+.176+(r-l-.352)*j/(n-1);
      const base=floor(x,-.943), h=2.176+.125*Math.cos(j*3.175);
      b.turn('stake',x,0,-.943,[[h,.143],[base-.099,.157]],.877+j%3*.047,8);
      b.turn('sharpen',x,h,-.943,[[.38,0],[0,.144]],.926,8);
    }
    for (const y of [.558,1.862]) b.box('rafter',(l+r)*.5,y,-.768,r-l,.181,.118,.814);
    const x=sign<0 ? l+1.482 : r-1.155;
    lookout(b,x,0,-.646,1.939,1.103,2.881,floor,true);
    const post=(sign<0?a:c)+sign*.265;
    for (const z of [-1.229,-.155]) {
      const base=floor(post,z);
      b.box('marble',post,base+.101,z,.526,.339,.492,.874);
      b.turn('stake',post,0,z,[[3.556,.186],[.3,.209],[base+.208,.234]],1.071,10);
      for (const y of [.319,2.612,3.344]) b.turn('ropeLoop',post,y,z,[[.047,.229],[-.068,.229]]);
    }
    b.box('rafter',post,3.329,-.685,.355,.271,2.071);
    for (let j=0;j<3;j++) b.grid('scarf',3,7,(u,v)=>[post+sign*((j+u)*.133-.178+.195*v*v),
      2.596-v*(1.109-.216*j-.137*u),.097+.083*Math.sin(5*v+j*.244)],1.029-.049*j);
  }
  b.box('stake',center,3.192,-.714,c-a+1.074,.331,1.599,.792);
  b.box('rafter',center,3.499,-.744,c-a+1.346,.149,1.76);
  roof(b,center,3.692,-.683,c-a+1.882,1.322,.99,{tone:.966});
}

export function weaponRack(b,p,floor) {
  for (const x of [-.947,.947]) {
    for (const z of [-.963,-.052]) b.pole('rafter',[x,floor(x,z)-.036,z],[x,1.45,-.499],.065);
    b.box('wood',x,.751,-.484,.105,.09,.717);
  }
  for (const y of [.92,1.286]) b.pole('wood',[-1.074,y,-.478],[1.074,y,-.478],.063);
  for (let i=0;i<5;i++) {
    const x=(i-2)*.323;
    b.turn('ropeLoop',x,1.286,-.369,[[.026,.054],[-.026,.054]]);
    b.pole('wood',[x,.746,-.372],[x,i<3?1.906:1.414,-.372],.025);
    if (i<3) {
      b.turn('tip',x,1.822,-.372,[[.51,0],[.246,.058],[.094,.024]],1,5);
      b.turn('tassel',x,1.92,-.372,[[.035,.021],[-.043,.051],[-.274,.104]],1,8);
    } else {
      b.grid('iron',2,6,(u,v)=>[x+.102*v**3+.109*(u-.5)*(1-v**6),1.41+v*.729,-.372+.022*(1-Math.abs(u*2-1))],1.2);
      b.box('brass',x,1.427,-.372,.208,.036,.065);
    }
  }
}

export function smithy(b) {
  b.box('marble',0,-.076,-1.771,6.714,.535,3.383,.773);
  b.box('forgeWall',0,1.857,-3.012,6.311,3.352,.379,.89);
  b.box('plaster',-3.037,1.836,-1.97,.177,3.31,2.383);
  for (const x of [-3.117,3.117]) for (const z of [-2.944,-.275]) column(b,x,.196,z,3.113,.143,'wood');
  panel(b,'tools',.423,2.024,-2.813,2.283,1.87);
  panel(b,'smith',2.227,2.24,-2.816,1.043,1.617);
  b.box('rafters',0,3.208,-.292,6.613,.221,.328);
  roof(b,0,3.46,-1.688,7.549,2.34,1.562,{tile:'forgeTile',tone:.88});
  b.box('blocksForge',-1.976,1.29,-2.159,1.393,2.289,1.247);
  panel(b,'ovens',-1.976,1.316,-1.527,1.389,2.23);
  b.box('coals',-1.976,1.209,-1.421,.574,.121,.392);
  b.light(-1.976,1.432,-1.194,3.374,[1,.324,.086],.961);
  for (const x of [-.639,1.264]) for (const z of [-1.911,-2.406]) b.box('wood',x,.635,z,.136,.872,.125);
  b.box('oak',.312,1.089,-2.163,2.313,.154,.792);
  for (const x of [-.389,.706]) b.pole('iron',[x,1.247,-2.351],[x+.506,1.247,-1.968],.033);
  b.turn('tank',2.179,.198,-.955,[[.842,.63],[0,.584]]);
  for (const y of [.447,.903]) b.turn('iron',2.179,y,-.955,[[.037,.634],[-.024,.634]]);
  b.turn('wellBlue',2.179,.198,-.955,[[.803,0],[.803,.621]],.634);
  b.turn('stake',-.837,.212,-.968,[[.609,0],[.577,.393],[0,.451]],1,10);
  b.box('iron',-.836,.982,-.967,.383,.42,.321,.63);
  b.box('iron',-.836,1.185,-.967,.87,.085,.391,.72);
}
