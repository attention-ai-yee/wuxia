// 石构件从道观前的望柱、栏板和旧护岸上取色。台阶和桥面沿用地形里的网格。
const tao='b_tao';
export const STONE = {
  limestone:[tao,[985,652,1011,718],.847],
  scroll:[tao,[385,737,450,731,385,763,450,757],.944],
  sill:[tao,[758,739,832,734,758,755,832,750],.891],
  paleLotus:[tao,[343,659,365,679],.895],
  footing:['p_bank',[658,88,898,130],.914,0],
  bridgeCord:['p_table',[95,102,158,127],1.14],
};

function lotus(b,x,y,z,r=.13) {
  b.box('sill',x,y,z,2.24*r,.091,2.24*r);
  b.turn('paleLotus',x,y,z,[[2.16,0],[1.72,.6],[1.12,1],[.68,.926],[.27,.541]]
    .map(([h,s])=>[h*r,s*r]),1,8);
}

// 相邻顶点的投影各以当地路面为准，桥端不抬高，坡下不拉长。
function restOn(b,first,base) {
  for (let i=first;i<b.ground.length;i++) {
    b.ground[i]=base(b.positions[i*3]-b.x,b.positions[i*3+2]-b.z)+b.y;
  }
}

export function stairAt(m,x) {
  const k=m.stairs.find(s=>s.x===x);
  return {k:'banister',x,z:k.z0,y:k.y1,stair:k,herbs:m.herbs};
}

export function banister(b,{stair:s,herbs},floor,split) {
  const first=b.ground.length;
  // 两侧只占既有垂带石的四十厘米。顺着上、下石面的实际坡度布柱。
  const length=s.z1-s.z0+.15, rise=s.y0-s.y1;
  const y=t=>.32+(rise+.1)*(1-t);
  for (const side of [-1,1]) {
    const x=side*s.wid*.5;
    // 武当东侧石带上长有草药，栏杆从药株前方低一级处起，留出采集视线。
    let start=.036;
    for (const h of herbs) if (Math.abs(h.x-s.x-x)<.45 && h.z>=s.z0 && h.z<=s.z1)
      start=Math.max(start,(h.z-s.z0+.77)/length);
    const span=.964-start;
    if (span<.16) continue;
    const n=Math.ceil(span*length/1.57);
    for (let i=0;i<=n;i++) {
      const t=start+span*i/n, z=t*length, h=y(t);
      b.box('limestone',x,h+.182,z,.217,.607,.207,.95);
      b.box('sill',x,h+.054,z,.323,.108,.291);
      lotus(b,x,h+.481,z,i===0 || i===n?.158:.124);
      if (!i) continue;
      const pt=(u,h)=>[x,y(u)+h,u*length], a=t-span/n;
      b.pole('limestone',pt(a,.407),pt(t,.407),.073,1,8);
      b.pole('sill',pt(a,.077),pt(t,.077),.049,.921);
      for (const d of [-1,1]) {
        b.grid('scroll',1,1,(u,v)=>{
          const p=pt(a+(t-a)*u,.365-.271*v);
          p[0]+=d*.038;
          return p;
        },.876);
      }
    }
    split();
  }
  restOn(b,first,(_,z)=>rise*(1-Math.min(1,z/(s.z1-s.z0))));
}

export function bridgeAt(m,x,z) {
  return {k:'crowns',x,z,y:0,bridge:m.decks.find(k=>k.c[0]===x && k.c[1]===z)};
}

export function crowns(b,{bridge:k},floor,split) {
  const first=b.ground.length;
  const along=k.axis==='x', n=Math.max(3,Math.round(k.len/2.1));
  const at=(a,c)=>along?[a,c]:[c,a];
  const top=a=>floor(...at(Math.max(-.5,Math.min(.5,a/k.len))*k.len,0));
  const stone=!k.wood, trim=stone?'sill':'bridgeCord';
  for (const d of [-1,1]) {
    const side=d*(k.wid/2-.12);
    for (let i=0;i<=n;i++) {
      const a=(i/n-.5)*k.len, [x,z]=at(a*.985,side);
      const h=top(a)+(stone?1.11:1.05);
      b.box(trim,x,h-.074,z,.387,.068,.387);
      if (stone) lotus(b,x,h+.026,z,.173);
      else {
        for (const dy of [-.16,-.211,-.262]) b.box('rope',x,h+dy,z,.362,.036,.362);
        b.box('bracket',x,h+.029,z,.386,.074,.389);
        b.turn('brass',x,h+.068,z,[[.164,0],[.11,.084],[.039,.119],[0,.127]],.83,8);
      }
      if (!i) continue;
      const start=a-k.len/n;
      if (!stone) {
        b.grid('bridgeCord',8,1,(u,v)=>{
          const s=start+(a-start)*u;
          const [px,pz]=at(s,side+.229*(v-.5));
          return [px,top(s)+.762,pz];
        },.842);
        const pt=(t,h)=>{
          const c=start+(a-start)*t, [px,pz]=at(c,side+d*.128);
          return [px,top(c)+h,pz];
        };
        b.pole('cedar',pt(.09,.052),pt(.91,.664),.048);
        b.pole('cedar',pt(.09,.664),pt(.91,.052),.048);
      }
      // 原有曲栏保留，浮雕贴在栏板两面，不给通行面加第二层。
      for (const face of [-1,1]) {
        b.grid(stone?'scroll':'bridgeCord',8,1,(u,v)=>{
          const s=start+(a-start)*(.114+.772*u);
          const [px,pz]=at(s,side+face*.13);
          return [px,top(s)+.578-.271*v,pz];
        },stone?.851:.819);
      }
    }
    split();
  }
  restOn(b,first,(x,z)=>top(along?x:z));
}

// 从内侧朝南找脚下网格的断面，保留入口、桥头和山石间的缺口。
export function ledge(b,{width,n},floor,split) {
  const count=12, last=count*n;
  const edge=Array.from({length:last+1},(_,i)=>{
    const x=(i/last-.5)*width;
    let z=0;
    while (z<12 && floor(x,z)>-.7) z+=.25;
    for (let step=.125;step>.0005;step*=.5) if (floor(x,z-step)<=-.7) z-=step;
    return [x,z];
  });
  for (let j=0;j<=n;j++) {
    const [x,z]=edge[j*count];
    b.box('footing',x,-1.511,z+.309,.396,3.038,.409,.812);
    b.box('sill',x,-.083,z+.313,.413,.197,.433,.846);
    b.box('limestone',x,.333,z+.392,.227,.71,.221,.928);
    lotus(b,x,.684,z+.392,.149);
    if (j===n) break;
    const curve=(u,y,off)=>{
      const [a,c]=edge[j*count+Math.round(u*count)];
      return [a,y,c+off];
    };
    b.grid('footing',count,1,(u,v)=>curve(u,-.239-3.412*v,.435),.873+.037*(j%2));
    b.grid('sill',count,1,(u,v)=>curve(u,-.037-.221*v,.459),.827);
    b.grid('sill',count,1,(u,v)=>curve(u,-.173+.136*v,-.46+.919*v),.928);
    for (const h of [.09,.589]) {
      b.grid('limestone',count,8,(u,v)=>{
        const a=2*Math.PI*v;
        return curve(u,h+.057*Math.cos(a),.392+.057*Math.sin(a));
      },.96);
    }
    for (const u of [.333,.667]) {
      const [x,,z]=curve(u,0,.392);
      b.box('sill',x,.344,z,.085,.506,.094);
    }
    split();
  }
}
