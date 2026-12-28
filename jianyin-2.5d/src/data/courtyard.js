import { lantern } from './market.js';
import { WOOD, panel, roof, column } from './portico.js';
import { ARCH_POSTS } from './scenery.js';

const arch='b_archway', temple='b_temple', incense='p_incense', manor='b_manor', yard='b_escort';
export const HALLS = {
  ...WOOD,
  pillar:[arch,[383,579,436,679],1.15],
  gateBeam:[arch,[550,303,868,325]],
  gateTile:[arch,[389,108,959,99,460,244,1067,235],.772,2],
  crest:[arch,[572,333,855,366]],
  relief:[arch,[392,764,458,827]],
  joint:[arch,[548,260,659,287]],
  mudWall:[temple,[148,563,210,617]],
  joist:[temple,[367,486,575,517]],
  oakDoors:[temple,[339,562,543,729]],
  highWindow:[temple,[482,296,562,355]],
  redWood:[temple,[491,575,506,676]],
  sunTile:[temple,[353,98,939,95,428,235,1059,232],.737,2],
  tablet:[temple,[630,285,847,355]],
  terrazzo:[temple,[285,823,422,873],.929],
  topStep:[temple,[636,791,856,823],.918],
  parapet:[temple,[278,763,400,796],.873],
  copper:[incense,[60,243,381,338]],
  foot:[incense,[157,355,238,386]],
  censer:[incense,[124,170,293,186]],
  dust:[incense,[128,141,183,158]],
  lunar:[manor,[973,511,1142,678]],
  manorLime:[manor,[249,113,351,191],.893],
  lattice:[manor,[244,535,306,604]],
  entryWood:[manor,[542,536,713,722]],
  gardenTile:[manor,[389,150,877,136,524,247,988,222],.699,2],
  vermilion:[yard,[619,460,858,722]],
  whiteStone:[yard,[528,474,561,573]],
  slabWall:[yard,[268,720,444,771]],
  grille:[yard,[328,592,395,660]],
  fortressRoof:[yard,[519,110,922,108,631,244,1041,229],.843,2],
  scarfRed:[yard,[349,307,383,368]],
};

export function archway(b,p,floor) {
  const posts=ARCH_POSTS.map(t=>p.w*t);
  for (const [i,x] of posts.entries()) {
    const base=floor(x,0), h=i===1 || i===2 ? 4.869 : 4.183;
    // 脚座的外沿不超过原柱的碰撞半径，不横垫一整块台阶。
    b.turn('marble',x,base,0,[[.318,.362],[.207,.414],[-.16,.419]],.874,8);
    b.box('relief',x,base+.621,0,.573,.628,.572,.896);
    b.box('marble',x,base+.982,0,.622,.145,.619,.88);
    b.box('pillar',x,(base+1+h)/2,0,.416,h-1-base,.433);
    for (const [n,w] of [[0,.658],[.166,.917],[.338,1.181]]) {
      b.box('joint',x,h-.096+n,0,w,.178,.524+n);
      for (const d of [-1,1]) b.box('wood',x+d*w*.369,h+.033+n,.011,.148,.126,.687+n);
    }
    for (const d of [-1,1]) {
      b.pole('pillar',[x,h-.821,.073],[x+.637*d,h-.152,.073],.083);
      b.pole('joint',[x,h-.633,.292],[x+.519*d,h-.156,.292],.059);
    }
    b.box('bracket',x,h-.414,.011,.547,.146,.556);
  }
  const tile={tile:'gateTile',tone:1.026};
  for (const d of [-1,1]) {
    const x=2.923*d;
    b.box('gateBeam',x,4.102,0,1.869,.423,.453);
    roof(b,x,4.631,-.16,4.065,1.032,.827,tile);
    for (const a of [-.538,0,.538]) b.box('joint',x+a,4.321,.266,.151,.163,.499);
    lantern(b,x,3.872,.154,1.091);
  }
  b.box('gateBeam',.025,4.847,0,4.03,.832,.471);
  b.box('gateBeam',0,5.271,0,6.13,.293,1.376);
  b.box('crest',0,4.708,.358,2.439,.609,.206);
  for (const d of [-1,1]) {
    b.box('brass',0,4.708+d*.276,.473,2.408,.032,.042,.878);
    b.box('brass',d*1.168,4.708,.473,.037,.564,.042,.878);
  }
  for (let j=-6;j<=6;j++) b.box('joint',j*.439,5.462,.302,.167,.186,.753);
  roof(b,0,5.746,-.198,7.496,1.229,1.308,tile);
}

export function burner(b) {
  for (const x of [-.398,.398]) {
    for (const z of [-.223,.223]) b.turn('foot',x,0,z,[[.386,.076],[.121,.058],[.036,.107],[-.076,.116]],1,8);
    b.pole('copper',[1.14*x,.773,0],[1.392*x,1.122,0],.061);
    b.pole('foot',[1.392*x,1.122,0],[1.168*x,1.003,0],.048);
  }
  b.turn('copper',0,0,0,[[.892,.34],[.732,.521],[.522,.574],[.341,.492],[.228,.39],[.226,0]],1,16);
  b.turn('censer',0,0,0,[[.836,.395],[.886,.444],[.917,.366],[.874,.321]],1.075,16);
  b.turn('dust',0,.875,0,[[0,0],[0,.344]],1,12);
  for (let j=-1;j<=1;j++) {
    const x=j*.081,h=1.489-.061*Math.abs(j);
    b.pole('red',[x,.849,0],[x*1.874,h,0],.012);
    b.turn('lamp',x*1.874,h,0,[[.012,.011],[-.015,.021]],.76,6);
  }
}

export function platform(b,width,start,end,depth=.54) {
  const n=Math.ceil(width/1.44);
  for (let i=0;i<n;i++) {
    const w=width/n, x=(i-(n-1)/2)*w;
    b.box('terrazzo',x,(depth-.454)/2,-1.966,w-.001,depth+.454,3.132,.861+.062*Math.sin(6.98*i));
    b.box('marble',x,depth-.022,-1.956,w-.002,.062,3.132,.905);
  }
  for (let i=0;i<4;i++) {
    const h=(i+1)*depth/4;
    b.box('topStep',(start+end)/2,h-.143,-.019-.115*i,end-start,.286,.174,.811+.037*i);
  }
}

export function hall(b,p) {
  const w=p.w*.875;
  platform(b,w,-1.88,1.88,.748);
  b.box('mudWall',0,2.403,-2.427,w-.496,3.49,2.053,.841);
  b.box('mudWall',0,5.161,-2.173,w-2.131,2.633,2.507,.868);
  for (const x of [-3.364,0,3.364]) {
    panel(b,'oakDoors',x,2.194,-1.374,3.119,2.879,1.008);
    for (const d of [-1,1]) b.box('redWood',x+d*1.532,2.198,-1.324,.095,2.863,.101);
  }
  for (const x of [-5.064,-1.689,1.689,5.064]) {
    column(b,x,.755,-.595,2.964,.188,'pillar');
    b.box('joint',x,3.777,-.375,.269,.259,1.187);
    for (const d of [-1,1]) b.pole('pillar',[x,3.232,-.568],[x+d*.721,3.784,-.568],.078);
  }
  for (const d of [-1,1]) {
    for (const x of [2.171,3.486,4.823]) column(b,x*d,.755,-.427,.657,.082,'marble');
    b.box('parapet',3.482*d,1.129,-.418,2.637,.461,.128);
    b.box('topStep',3.482*d,1.407,-.418,2.673,.108,.197);
    for (const x of [1.924,3.444]) panel(b,'highWindow',x*d,5.594,-.903,1.342,1.039);
    for (const x of [1.201,2.723,4.204]) b.box('pillar',x*d,5.642,-.869,.124,1.361,.168);
  }
  b.box('tablet',0,5.595,-.887,2.215,.91,.122,.927);
  for (const d of [-1,1]) {
    b.box('brass',0,5.595+d*.437,-.797,2.234,.04,.067);
    b.box('brass',d*1.098,5.595,-.797,.044,.871,.067);
  }
  b.box('joist',0,3.766,-.56,w-.16,.293,.736);
  b.box('joist',0,6.263,-.856,w-1.902,.329,.72);
  b.box('gateBeam',0,4.802,-.854,w-2.298,.491,.141,.879);
  for (let i=-5;i<=5;i++) b.box('joint',i*.733,4.786,-.737,.127,.379,.188);
  const tiles={tile:'sunTile',course:6.6,tone:1.037};
  roof(b,0,4.001,-1.623,w+1.667,2.573,.942,tiles);
  roof(b,0,6.536,-1.804,w-.273,2.249,1.651,tiles);
  b.turn('spine',0,8.238,-1.804,[[.46,0],[.321,.181],[.215,.123],[.123,.346],[0,.355]]);
}

export function manorHouse(b,p) {
  const w=p.w*.886;
  platform(b,w,-2.839,.478,.522);
  b.box('manorLime',0,2.692,-2.613,w-.341,4.396,1.827,.883);
  for (const d of [-1,1]) {
    b.box('manorLime',d*3.508,1.814,-1.163,3.734,2.635,.933,.97);
    roof(b,d*3.504,3.277,-1.281,4.129,.952,.501,{tile:'gardenTile',tone:.973});
  }
  b.box('manorLime',-.539,1.835,-1.053,4.043,2.686,.706,.951);
  panel(b,'entryWood',-1.178,1.886,-.678,2.681,2.776);
  for (const x of [-4.199,.805,4.769]) panel(b,'lattice',x,1.947,-.682,.876,.981);
  // 月洞原本只是一面院景，保留背墙和门槛，不把它画成可走的出口。
  panel(b,'lunar',2.903,1.693,-.673,2.187,2.307,.829);
  for (let i=0;i<21;i++) {
    const pt=t=>[2.903+Math.cos(t)*1.168,1.697+Math.sin(t)*1.168,-.623];
    b.pole('marble',pt(i*.275-.898),pt((i+1)*.275-.898),.095,.91);
  }
  for (const x of [-2.939,.583]) {
    column(b,x,.521,-.427,2.792,.146,'pillar');
    lantern(b,x+(x<0 ? .39 : -.39),3.232,-.134,.864);
  }
  for (let j=-2;j<=2;j++) panel(b,'highWindow',j*1.474,4.342,-1.686,1.345,1.109);
  b.box('joist',0,4.925,-1.433,9.336,.332,.482);
  roof(b,0,5.21,-2.253,10.194,2.436,1.471,{tile:'gardenTile',course:6.271});
  b.box('gateBeam',-1.17,3.358,-.379,4.372,.219,.599);
  roof(b,-1.171,3.551,-.673,5.04,1.264,.777,{tile:'gardenTile'});
  for (const [x,y] of [[-4.155,7.28],[-4.942,6.631]]) {
    b.box('manorLime',x,y/2,-2.577,.516,y,1.736);
    roof(b,x,y,-2.518,1.281,1.267,.426,{tile:'gardenTile'});
  }
}

export function courtyard(b,p) {
  const w=p.w*.888;
  platform(b,w,-1.89,1.89,.861);
  b.box('whiteStone',0,2.316,-2.363,w,3.109,2.22,.835);
  b.box('slabWall',0,1.259,-1.214,w,.787,.18,.919);
  b.box('whiteStone',0,2.832,-1.35,3.78,4.133,1.232,.849);
  panel(b,'vermilion',0,2.362,-.722,2.971,3.021,1.091);
  b.box('relief',0,4.239,-.646,3.271,.545,.188);
  for (const d of [-1,1]) {
    column(b,1.752*d,.872,-.584,3.612,.208,'whiteStone');
    panel(b,'grille',3.013*d,2.551,-1.104,.891,.796);
    roof(b,3.024*d,3.627,-2.198,w*.356,1.453,.766,{tile:'fortressRoof',tone:.924});
    b.pole('wood',[3.283*d,3.525,-.978],[3.283*d,5.736,-.978],.045);
    for (let j=0;j<2;j++) b.grid('scarfRed',4,5,(u,v)=>[3.283*d-d*(u+j+.157)*.279,
      5.632-v*(1.44+.146*j-.201*u),-.981+.104*Math.sin(v*8+u*.486)]);
  }
  b.box('gateBeam',0,4.602,-.574,4.123,.316,.751);
  roof(b,0,4.875,-1.82,5.468,1.785,1.57,{tile:'fortressRoof'});
}
