import { clamp, smooth } from './common.js';

// 共用水底高度图的空通道。岸距和桥影只在进图时算一次，不参与通行判断。
export function riverbed(map, ter, deckTop, sun) {
  const { H, nx, nz, x0, z0, W, D } = ter;
  const cell = W / (nx - 1), water = map.water.y;
  const px = new Uint8Array(nx * nz * 4);
  const step = Math.round(cell * 255 / 2.8), diagonal = Math.round(step * Math.SQRT2);
  const row = nx * 4;
  for (let j=0, k=0; j<nz; j++) {
    for (let i=0; i<nx; i++, k+=4) {
      const h = H[k/4];
      px[k] = clamp((h+4)/8,0,1)*255;
      px[k+3] = 255;
      if (h>=water) continue;
      px[k+1] = Math.min(255,
        i ? px[k-3]+step : 255,
        j ? px[k-row+1]+step : 255,
        i && j ? px[k-row-3]+diagonal : 255,
        i<nx-1 && j ? px[k-row+5]+diagonal : 255);
    }
  }
  for (let j=nz-1; j>=0; j--) {
    for (let i=nx-1; i>=0; i--) {
      const k = (j*nx+i)*4+1;
      if (!px[k]) continue;
      px[k] = Math.min(px[k],
        i<nx-1 ? px[k+4]+step : 255,
        j<nz-1 ? px[k+row]+step : 255,
        j<nz-1 && i ? px[k+row-4]+diagonal : 255,
        j<nz-1 && i<nx-1 ? px[k+row+4]+diagonal : 255);
    }
  }

  // 阴影只落在水面，桥面上的人物不会被脚下的桥遮暗。
  for (const deck of map.decks || []) {
    const [x,z] = deck.c, alongX = deck.axis==='x';
    const reach = deck.len/2 + 5;
    const loX = Math.max(0,Math.floor((x-x0-reach)/cell));
    const loZ = Math.max(0,Math.floor((z-z0-reach)/cell));
    const hiX = Math.min(nx-1,Math.ceil((x-x0+reach)/cell));
    const hiZ = Math.min(nz-1,Math.ceil((z-z0+reach)/cell));
    for(let j=loZ; j<=hiZ; j++) for(let i=loX; i<=hiX; i++) {
      const k=(j*nx+i)*4;
      if (!px[k+1]) continue;
      const dx=x0+i*cell-x, dz=z0+j*D/(nz-1)-z;
      const t=clamp((alongX?dx:dz)*2/deck.len,-1,1);
      const rise=Math.max(0,deckTop(deck,t)-water);
      const a=dx-sun.x*rise*.58, b=dz-sun.y*rise*.58;
      const margin=Math.max(Math.abs(alongX?a:b)-deck.len/2, Math.abs(alongX?b:a)-deck.wid/2);
      px[k+2]=Math.max(px[k+2],255*(1-smooth(-.23,.38,margin)));
    }
  }
  return px;
}
