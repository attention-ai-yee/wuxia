// 独立水墨垂钓。四张手绘钓场，仅使用二维水面坐标，不读取地图、人物、地势或相机。
import { FISHING_RULE as R } from '../data/fishing.js';
import { fishArt, preloadFishArt } from './fishArt.js';
import { at } from '../engine/files.js';
const W=1120,H=630;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;

export const INK_WATERS=['town','grove','valley','snow'];
const paintings=new Map();
function inkWater(map) {
  const key=INK_WATERS.includes(map)?map:'town';
  if(!paintings.has(key)){
    const pic=new Image();
    pic.src=at('assets/fishing/water-'+key+'.webp');
    paintings.set(key,pic);
  }
  return {key,pic:paintings.get(key)};
}

/** 画面是独立的第一视角写意水域，全部交互点都固定在空旷水面。 */
export function fishingPosition(s) {
  if(s.phase==='reel'){
    const pull=clamp(s.progress/100,0,1),side=clamp(s.fishPos/100,0,1);
    return {x:W*mix(.43+side*.25,.68,pull*.75),y:H*mix(.43,.71,pull)+Math.sin(side*Math.PI*2)*8*(1-pull)};
  }
  const power=clamp(s.castPower/100,0,1);
  return {x:W*mix(.66,.49,power),y:H*mix(.72,.39,power)};
}

function brushWater(ctx,t) {
  // 在手绘水面上轻绘几道波光，留下足够空白给鱼漂和鱼线。
  ctx.save();ctx.lineWidth=1.1;
  for(let i=0;i<13;i++){
    const p=i/13,y=H*(.32+p*.57)+Math.sin(t*.9+i)*3;
    const x=((i*.263+t*.022/(1+p))%1)*W;
    const width=36+p*110;
    ctx.globalAlpha=.07+.04*Math.sin(t*1.1+i*2);
    ctx.strokeStyle=i%2?'#f7efda':'#324e49';
    ctx.beginPath();ctx.moveTo(x-width*.4,y);ctx.quadraticCurveTo(x,y-2,x+width*.6,y);ctx.stroke();
  }ctx.restore();
}

/** 渐细的竹竿从画面右下伸出，压弯、收竿与甩竿都跟手。 */
function drawRod(ctx,base,tip,tension,load) {
  const control={x:mix(base.x,tip.x,.6)-32-tension*22,y:mix(base.y,tip.y,.52)-80+load*28+tension*45};
  const point=t=>{const k=1-t;return {x:k*k*base.x+2*k*t*control.x+t*t*tip.x,y:k*k*base.y+2*k*t*control.y+t*t*tip.y};};
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  for(let i=0;i<24;i++){
    const t=i/24,a=point(t),b=point((i+1)/24),w=mix(15,2.6,t);
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle='#46392a';ctx.lineWidth=w+1.2;ctx.stroke();
    ctx.strokeStyle=i<5?'#405348':i%2?'#b49b60':'#c8ad6b';ctx.lineWidth=w*.82;ctx.stroke();
  }
  for(const t of [.16,.30,.46,.63,.79,.91]){
    const a=point(t),b=point(t+.012),ang=Math.atan2(b.y-a.y,b.x-a.x)+Math.PI/2,w=mix(7.5,1.5,t);
    ctx.beginPath();ctx.moveTo(a.x+Math.cos(ang)*w,a.y+Math.sin(ang)*w);ctx.lineTo(a.x-Math.cos(ang)*w,a.y-Math.sin(ang)*w);ctx.strokeStyle='#4c4938';ctx.lineWidth=1.8;ctx.stroke();
  }ctx.restore();
}

function ellipse(ctx,x,y,rx,ry,col,alpha=1,width=1.5) {
  ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.stroke();ctx.restore();
}
function paintedWater(ctx) {
  const c=ctx.createLinearGradient(0,0,0,H);c.addColorStop(0,'#e8e1cc');c.addColorStop(.31,'#98b0a0');c.addColorStop(1,'#638c82');ctx.fillStyle=c;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.globalAlpha=.24;ctx.fillStyle='#84958b';
  for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(0,H*.22+j*4);for(let i=0;i<30;i++){const x=i*W/29;ctx.lineTo(x,H*.18-Math.sin(i*.33+j*.9)*28-Math.sin(i*1.1)*11+j*6);}ctx.lineTo(W,H*.25);ctx.lineTo(0,H*.25);ctx.fill();}
  ctx.restore();
}
function paintFloat(ctx,x,y,active,t) {
  ctx.save();ctx.translate(x,y);ctx.rotate(active?Math.sin(t*22)*.18:Math.sin(t*2)*.045);
  ctx.shadowColor='rgba(13,27,24,.6)';ctx.shadowBlur=4;
  ctx.lineWidth=1.5;ctx.strokeStyle='#332f29';ctx.fillStyle='#f8efdc';
  ctx.beginPath();ctx.ellipse(0,-6,4.5,10,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.save();ctx.beginPath();ctx.rect(-7,-18,14,13);ctx.clip();ctx.fillStyle='#a9352b';ctx.beginPath();ctx.ellipse(0,-6,4.5,10,0,0,Math.PI*2);ctx.fill();ctx.restore();
  ctx.strokeStyle='#dfc798';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(0,-15);ctx.stroke();ctx.restore();
}

// 鱼嘴为鱼线连接点。抛出水面后自然朝下悬垂，尾部单独弯动；不放大成图标。
function leapingFish(ctx,fish,mouthX,mouthY,length,angle,t) {
  const image=fishArt(fish?.shape),ready=image.complete&&image.naturalWidth>0;
  ctx.save();ctx.translate(mouthX,mouthY);ctx.rotate(angle);
  if(ready){
    const h=length*image.naturalHeight/image.naturalWidth,iw=image.naturalWidth,ih=image.naturalHeight;
    const cut=Math.round(iw*.30),tail=length*cut/iw,body=length-tail;
    ctx.drawImage(image,cut,0,iw-cut,ih,-body,-h*.5,body,h);
    // 沿画稿尾部连接处摆动，不改变鱼的整体长度。
    ctx.save();ctx.translate(-body,0);ctx.rotate(Math.sin(t*26)*.26);
    ctx.drawImage(image,0,0,cut,ih,-tail,-h*.5,tail+.15,h);ctx.restore();
  }else{
    ctx.globalAlpha=.8;ctx.fillStyle='#839488';
    ctx.beginPath();ctx.ellipse(-length*.45,0,length*.43,length*.15,0,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
function catchSplash(ctx,x,y,t){
  const duration=.78;
  if(t>=duration)return;
  const k=t/duration,alpha=1-k;
  ellipse(ctx,x,y,8+k*60,2+k*18,'#f7ecda',alpha*.8,1.8);
  ellipse(ctx,x,y,5+k*39,2+k*13,'#e5e3cf',alpha*.4,1.2);
  ctx.save();ctx.fillStyle='#f3ecd4';for(let i=0;i<14;i++){
    const a=(i*2.4+.2),speed=19+(i%5)*5,px=x+Math.cos(a)*speed*k,py=y+Math.sin(a)*speed*k*.32-32*Math.sin(k*Math.PI)*(1+(i%3)*.23);
    ctx.globalAlpha=alpha*(.5+(i%4)*.1);ctx.beginPath();ctx.ellipse(px,py,1.1+(i%3)*.45,2.1+(i%2)*.7,a,0,Math.PI*2);ctx.fill();
  }ctx.restore();
}

/** 纯二维画本模式，四类水墨钓场与主地图彻底分离。 */
export class FishingScene {
  constructor(spot,cv) {
    preloadFishArt();this.paint=inkWater(spot.map);
    this.cv=cv;cv.dataset.scene='ink';cv.dataset.paint=this.paint.key;cv.dataset.paintReady='false';
    this.ctx=cv.getContext('2d');
    const dpr=Math.min(1.5,window.devicePixelRatio||1);
    cv.width=W*dpr;cv.height=H*dpr;this.ctx.setTransform(dpr,0,0,dpr,0,0);
    this.t=0;this.ripples=[];this.lastWave=0;this.phase='cast';this.changed=0;this.position=null;this.landed=null;
  }
  draw(s,dt,holding=false) {
    const ctx=this.ctx;this.t+=dt;
    const paint=this.paint.pic;
    if(paint.complete&&paint.naturalWidth>0){ctx.drawImage(paint,0,0,W,H);this.cv.dataset.paintReady='true';}
    else paintedWater(ctx);
    brushWater(ctx,this.t);
    if(this.phase!==s.phase){
      if(s.done)this.landed=this.position;
      this.phase=s.phase;this.changed=this.t;this.lastWave=-1;
    }
    const since=this.t-this.changed,reel=s.phase==='reel',warning=s.resistance==='warning',danger=s.surging,ready=s.stunT>0;
    const q=fishingPosition(s);
    if(!this.position||!reel)this.position={x:q.x,y:q.y};
    else{const k=1-Math.exp(-dt*12);this.position={x:mix(this.position.x,q.x,k),y:mix(this.position.y,q.y,k)};}
    let {x,y}=this.position;
    x=clamp(x,20,W-20);y=clamp(y,20,H-20);
    const active=s.phase==='bite'||warning||danger;
    const shift=active?Math.sin(this.t*23)*5:Math.sin(this.t*3)*1.8;
    y+=s.phase==='bite'?17+shift:shift*(s.nibbleFx>0?2:1);
    const hand={x:W*.99,y:H*1.035},tip={x:W*.695,y:H*.35},tension=clamp(s.tension/100,0,1);
    const load=s.phase==='cast'&&holding?s.castPower/100:0,throwT=s.phase==='wait'?clamp(since/.38,0,1):1;
    const lift=s.phase==='caught'?Math.sin(Math.min(1,since/1.2)*Math.PI)*28:reel&&holding?10:0;
    let tx=tip.x+(reel?Math.sin(this.t*13)*(danger?5:1.5):0);
    let ty=tip.y+(reel?tension*34:0)-lift-load*45;
    if(s.phase==='wait'&&throwT<1)ty-=Math.sin(throwT*Math.PI)*50;
    drawRod(ctx,hand,{x:tx,y:ty},tension,load);
    if(s.phase==='cast'){
      // 水面落点是准星而非仪表，按住时在远近水域间移动，金圈表示良好落点。
      const gold=s.castPower>=R.castSweet[0]&&s.castPower<=R.castSweet[1];
      ellipse(ctx,x,y,24,9,gold?'#b78935':'#e9ecd8',.97,gold?3.2:2.2);
      ellipse(ctx,x,y,11,4,gold?'#fff0ba':'#365b50',.75,1.5);
    }
    if(!s.done&&s.phase!=='cast'){
      const fs=throwT<1?throwT:1;
      const fx=mix(tx,x,fs),fy=mix(ty,y,fs)-Math.sin(fs*Math.PI)*90;
      ctx.strokeStyle=tension>.7?'#a3432e':danger?'#a87d3c':'#536b5c';ctx.lineWidth=tension>.7?2.8:1.5;
      ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo(mix(tx,fx,.54),mix(ty,fy,.54)+(reel?(1-tension)*26:18),fx,fy-8);ctx.stroke();
      if(fs<1)paintFloat(ctx,fx,fy,true,this.t);
    }
    if(!s.done&&s.phase!=='cast'&&this.t-this.lastWave>(active?.14:s.nibbleFx>0?.25:.85)){
      this.ripples.push({x,y,t:0,c:ready?'#ffe3a2':active?'#e4d1a7':'#f7f3dc'});this.lastWave=this.t;
    }
    for(const r of this.ripples){r.t+=dt;ellipse(ctx,r.x,r.y,10+r.t*64,4+r.t*20,r.c,(1-r.t)*.85,active?2.2:1.3);}
    this.ripples=this.ripples.filter(r=>r.t<1);
    if(!s.done&&s.phase!=='cast'&&throwT>=1) {
      if(reel||s.phase==='bite'){
        ctx.save();ctx.translate(x,y+11);ctx.globalAlpha=.55;ctx.fillStyle=ready?'#78582b':'#193b33';
        if(s.fishVel<0)ctx.scale(-1,1);
        ctx.beginPath();ctx.ellipse(0,0,17,6,-.12,0,Math.PI*2);ctx.fill();
        ctx.beginPath();ctx.moveTo(-15,0);ctx.lineTo(-28,-7+shift);ctx.lineTo(-25,6+shift);ctx.closePath();ctx.fill();ctx.restore();
      }
      if(s.phase!=='bite'||Math.sin(this.t*16)>.5)paintFloat(ctx,x,y,active,this.t);
      if(active){
        const col=danger?'#fff4c2':warning?'#f9dfa5':'#ffe5a4';
        ellipse(ctx,x,y-4,25+Math.sin(this.t*11)*7,8+Math.sin(this.t*11)*3,col,.95,2.7);
        for(let j=0;j<5;j++){const a=j*1.26+this.t*2,rr=20+Math.sin(this.t*13+j)*12;ctx.fillStyle=col;ctx.globalAlpha=.75;ctx.beginPath();ctx.arc(x+Math.cos(a)*rr,y+Math.sin(a)*rr*.35-8*Math.abs(Math.sin(this.t*12+j)),2.2,0,Math.PI*2);ctx.fill();}
        ctx.globalAlpha=1;
      }
    }
    if(s.joltFx>0)ellipse(ctx,x,y,15+(1-s.joltFx)*75,5+(1-s.joltFx)*24,'#fff3b9',s.joltFx,3);
    if(s.phase==='caught'&&since<1.3){
      const p=this.landed||{x,y},k=clamp(since/.95,0,1),eased=k*k*(3-2*k);
      const fishLength=clamp(22+Math.sqrt(Math.max(1,s.weight))*6.1,26,70);
      // 从水面起鱼到竿尖附近，鱼嘴连线，轻摆尾后收线入篓。
      const fx=mix(p.x,tx+22,eased),fy=mix(p.y,ty+82,eased)-Math.sin(k*Math.PI)*75;
      const swing=(1-eased)*.35*Math.sin(since*13)+.13*Math.sin(since*17);
      const angle=mix(-.30,-Math.PI/2,eased)+swing;
      catchSplash(ctx,p.x,p.y,since);
      ctx.save();ctx.globalAlpha=1-clamp((since-1.04)/.26,0,1);
      ctx.strokeStyle='#536b5c';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(fx,fy);ctx.stroke();
      leapingFish(ctx,s.fish,fx,fy,fishLength,angle,since);ctx.restore();
    }
    return {x:x/W,y:y/H};
  }
}
