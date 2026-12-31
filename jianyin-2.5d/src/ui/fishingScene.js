// 垂钓使用本地图实景而非另一张卡通图。取景一次，水纹和浮漂按实际水面坐标绘制，不推进世界时间。
import { FISHING_RULE as R } from '../data/fishing.js';
import { fishArt, preloadFishArt } from './fishArt.js';
const W=1120,H=630;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;

function wetPoints(g,spot) {
  const m=g.map,v=g.view,points=[];
  if(!m.water) return points;
  for(let dz=-13;dz<=13;dz+=.6) for(let dx=-13;dx<=13;dx+=.6) {
    const x=spot.x+dx,z=spot.z+dz,d=Math.hypot(dx,dz);
    if(d>12 || Math.abs(x-m.ox)>m.w/2-1 || Math.abs(z-m.oz)>m.d/2-1) continue;
    if(v.ter.height(x,z)<m.water.y-.24) points.push({x,z,d});
  }
  return points.sort((a,b)=>a.d-b.d);
}

function cropFor(w,h) {
  const width=Math.min(w,h*W/H),height=Math.min(h,w*H/W);
  return {x:(w-width)/2,y:(h-height)/2,w:width,h:height};
}

/** 独立取景后恢复世界镜头，保存的是实际成品渲染结果，不保存玩家位置或资源。 */
export function captureFishingScene(g,spot) {
  const v=g.view,points=wetPoints(g,spot),water=g.map.water?.y??0;
  const snap=document.createElement('canvas');snap.width=W;snap.height=H;
  const sc=snap.getContext('2d'),previous=v.focus.clone(),oldZoom=v.cam.zoom,oldTarget=v.zoomTarget,oldView=v.cam.view?{...v.cam.view}:null;
  // 用最近水域的平均方向辨认岸线，而不是取远处任意一点。
  const nearest=points.filter(p=>p.d<=(points[0]?.d??0)+1.5);
  const normal=nearest.reduce((v,p)=>({x:v.x+p.x-spot.x,z:v.z+p.z-spot.z}),{x:0,z:0});
  const nlen=Math.hypot(normal.x,normal.z)||1;
  const wx=spot.x+normal.x/nlen*5.5,wz=spot.z+normal.z/nlen*5.5;
  const center=points.reduce((best,p)=>(p.x-wx)**2+(p.z-wz)**2<(best.x-wx)**2+(best.z-wz)**2?p:best,points[0]||{x:spot.x,z:spot.z,d:0});
  const p=g.player,near=Math.hypot(p.x-spot.x,p.z-spot.z)<2.5;
  const shore=near?p:{x:spot.x,z:spot.z,gy:v.ground(spot.x,spot.z)};
  const dx=center.x-spot.x,dz=center.z-spot.z,length=Math.hypot(dx,dz)||1;
  let frame=null, project=null, line=null,cast=[],waterPoints=[],hand=null,tip=null,actorHeight=84;
  try {
    // 让岸边人物和真实的水域一起进入画面，避免在狭窄河岸把视线移到陆地。
    // 钓鱼用独立近景，优先水面占比大；南岸等朝向不同的钓点自动退一档，
    // 保证岸上人物、鱼竿和实际可抛水域同时进入构图。
    const crop=cropFor(v.w,v.h);
    const preview=(x,y,z)=>{const q=v.project(x,y,z);return {x:(q.x-crop.x)*W/crop.w,y:(q.y-crop.y)*H/crop.h};};
    for(const [zoom,kx,kz] of [[1.22,1.18,1.29],[1.22,.87,.85],[1.08,.80,.82],[1,.72,.62],[.8,.58,.52]]) {
      v.zoomTarget=zoom;v.cam.zoom=zoom;v.cam.clearViewOffset();v.cam.updateProjectionMatrix();
      v.look(mix(spot.x,center.x,kx),mix(shore.gy??0,water,.6),mix(spot.z,center.z,kz)-.25,0,true);
      const h=preview(shore.x,(shore.gy??0)+1.05,shore.z);
      const t=preview(shore.x+dx/length*2.8,(shore.gy??0)+2.75,shore.z+dz/length*2.8);
      const actorVisible=h.x>65&&h.x<W-65&&h.y>55&&h.y<H-75;
      const rodVisible=t.x>25&&t.x<W-25&&t.y>20&&t.y<H-25;
      const visibleWater=points.filter(a=>{const q=preview(a.x,water+.025,a.z);return q.x>48&&q.x<W-48&&q.y>78&&q.y<H-100;}).length;
      if(actorVisible&&rodVisible&&visibleWater>6)break;
    }
    v.occlude([p],0,true);g.drawWorld(0);v.render();
    const gl=v.r.domElement;
    sc.drawImage(gl,crop.x*gl.width/v.w,crop.y*gl.height/v.h,crop.w*gl.width/v.w,crop.h*gl.height/v.h,0,0,W,H);
    // 实景可能因设备失去图形上下文而是一片黑，不能把坏画面当成功。
    const pixel=sc.getImageData(W/2|0,H/2|0,1,1).data;
    if(pixel[0]+pixel[1]+pixel[2]>4) {
      frame=snap;
      project=(x,y,z)=>{const q=v.project(x,y,z);return {x:(q.x-crop.x)*W/crop.w,y:(q.y-crop.y)*H/crop.h};};
      const visible=q=>q.x>48&&q.x<W-48&&q.y>78&&q.y<H-100;
      const wet=(x,z)=>v.ter.height(x,z)<water-.24;
      const candidates=points.map(a=>({...a,...project(a.x,water+.025,a.z),wx:a.x,wz:a.z})).filter(visible);
      // 抛竿距离仅从与岸边相连的水域取，画面上的落点不会跑到岸上。
      const pool=candidates.length?candidates:points.map(a=>({...project(a.x,water+.025,a.z),wx:a.x,wz:a.z,d:a.d}));
      if(pool.length) {
        const ordered=pool.sort((a,b)=>a.d-b.d);waterPoints=ordered;
        cast=ordered.slice(Math.floor((ordered.length-1)*.18),Math.max(1,Math.ceil(ordered.length*.82)));
        // 取较中间的水面点，用连续的水面直线表达游鱼来回牵扯。
        const c=pool.reduce((best,q)=>Math.abs(q.d-5)<Math.abs(best.d-5)?q:best,pool[0]);let best=null;
        for(let i=0;i<16;i++){
          const rad=i*Math.PI/16,ux=Math.cos(rad),uz=Math.sin(rad);
          let low=0,high=0;
          for(let n=.5;n<=5;n+=.5){const x=c.wx-n*ux,z=c.wz-n*uz;if(!wet(x,z)||!visible(project(x,water+.025,z)))break;low=n;}
          for(let n=.5;n<=5;n+=.5){const x=c.wx+n*ux,z=c.wz+n*uz;if(!wet(x,z)||!visible(project(x,water+.025,z)))break;high=n;}
          const l={...project(c.wx-low*ux,water+.025,c.wz-low*uz),wx:c.wx-low*ux,wz:c.wz-low*uz},r={...project(c.wx+high*ux,water+.025,c.wz+high*uz),wx:c.wx+high*ux,wz:c.wz+high*uz};
          const score=Math.abs(r.x-l.x)+Math.abs(r.y-l.y)*.25;
          if(!best||score>best.score)best={score,ends:l.x<=r.x?[l,r]:[r,l]};
        }
        line=best?.ends;
      }
      const base=shore.gy??v.ground(shore.x,shore.z);
      hand=project(shore.x,base+1.05,shore.z);
      actorHeight=Math.abs(project(shore.x,base+1.75,shore.z).y-project(shore.x,base,shore.z).y);
      tip=project(shore.x+dx/length*2.8,(shore.gy??0)+2.75,shore.z+dz/length*2.8);
    }
  } catch {/* 图形设备临时不可用时保留水面操作，不影响垂钓状态机。 */}
  finally {
    v.zoomTarget=oldTarget;v.cam.zoom=oldZoom;
    if(oldView?.enabled)v.cam.setViewOffset(oldView.fullWidth,oldView.fullHeight,oldView.offsetX,oldView.offsetY,oldView.width,oldView.height);else v.cam.clearViewOffset();
    v.cam.updateProjectionMatrix();v.look(previous.x,previous.y,previous.z,0,true);v.occlude([p],0,true);
  }
  const defaultPoint={x:W*.53,y:H*.52};
  return {frame,cast,line,actorHeight,waterX:cast.length?cast.reduce((sum,p)=>sum+p.x,0)/cast.length/W:.5,hand:hand||{x:W*.92,y:H*.78},tip:tip||{x:W*.69,y:H*.32},point(s){
    if(s.phase==='reel'&&line&&waterPoints.length) {
      // 收线过程中鱼往最近的实际水面靠岸，仍能横向挣扎；不沿陆地或无关水面插值。
      const k=clamp(s.fishPos/100,0,1),inward=clamp(s.progress/110,0,.88);
      const end=waterPoints[Math.min(3,waterPoints.length-1)];
      const wx=mix(mix(line[0].wx,line[1].wx,k),end.wx,inward);
      const wz=mix(mix(line[0].wz,line[1].wz,k),end.wz,inward);
      return waterPoints.reduce((best,a)=>(a.wx-wx)**2+(a.wz-wz)**2<(best.wx-wx)**2+(best.wz-wz)**2?a:best,waterPoints[0]);
    }
    if(cast.length) {
      // 选一个实际水面点，不能在两个不相邻的水域之间插值。
      return cast[Math.round(clamp(s.castPower/100,0,1)*(cast.length-1))];
    }
    return defaultPoint;
  }};
}

function ellipse(ctx,x,y,rx,ry,col,alpha=1,width=1.5) {
  ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.stroke();ctx.restore();
}
function paintedWater(ctx) {
  const c=ctx.createLinearGradient(0,0,0,H);c.addColorStop(0,'#91a69c');c.addColorStop(1,'#294d48');ctx.fillStyle=c;ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#d1dcc3';ctx.globalAlpha=.18;for(let i=0;i<24;i++){ctx.beginPath();ctx.ellipse((i*91)%W,25+i*15,30+(i%4)*13,3,0,0,Math.PI);ctx.stroke();}ctx.globalAlpha=1;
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

/** 取景画面铺满屏幕，操作的主要反馈就在水面。 */
export class FishingScene {
  constructor(g,spot,cv) {
    preloadFishArt();this.bg=captureFishingScene(g,spot);
    cv.dataset.scene=this.bg.frame?'world':'fallback';
    const hand=this.bg.hand;cv.dataset.shore=hand.x>10&&hand.x<W-10&&hand.y>10&&hand.y<H-10?'visible':'outside';cv.dataset.wet=String(this.bg.cast.length);
    this.ctx=cv.getContext('2d');
    const dpr=Math.min(1.5,window.devicePixelRatio||1);
    cv.width=W*dpr;cv.height=H*dpr;this.ctx.setTransform(dpr,0,0,dpr,0,0);
    this.t=0;this.ripples=[];this.lastWave=0;this.phase='cast';this.changed=0;this.position=null;this.landed=null;
  }
  draw(s,dt,holding=false) {
    const ctx=this.ctx,bg=this.bg;this.t+=dt;
    if(bg.frame)ctx.drawImage(bg.frame,0,0,W,H);else paintedWater(ctx);
    const shade=ctx.createRadialGradient(W*.5,H*.45,W*.20,W*.5,H*.5,W*.71);
    shade.addColorStop(0,'rgba(19,32,26,0)');shade.addColorStop(1,'rgba(15,30,25,.22)');ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
    if(this.phase!==s.phase){
      if(s.done)this.landed=this.position;
      this.phase=s.phase;this.changed=this.t;this.lastWave=-1;
    }
    const since=this.t-this.changed,reel=s.phase==='reel',warning=s.resistance==='warning',danger=s.surging,ready=s.stunT>0;
    const q=bg.point(s);
    if(!this.position||!reel)this.position={x:q.x,y:q.y};
    else{const k=1-Math.exp(-dt*12);this.position={x:mix(this.position.x,q.x,k),y:mix(this.position.y,q.y,k)};}
    let {x,y}=this.position;
    x=clamp(x,20,W-20);y=clamp(y,20,H-20);
    const active=s.phase==='bite'||warning||danger;
    const shift=active?Math.sin(this.t*23)*5:Math.sin(this.t*3)*1.8;
    y+=s.phase==='bite'?17+shift:shift*(s.nibbleFx>0?2:1);
    const {hand,tip}=bg,tension=clamp(s.tension/100,0,1);
    const load=s.phase==='cast'&&holding?s.castPower/100:0,throwT=s.phase==='wait'?clamp(since/.38,0,1):1;
    const lift=s.phase==='caught'?Math.sin(Math.min(1,since/1.2)*Math.PI)*28:reel&&holding?10:0;
    let tx=tip.x+(reel?Math.sin(this.t*13)*(danger?5:1.5):0);
    let ty=tip.y+(reel?tension*34:0)-lift-load*45;
    if(s.phase==='wait'&&throwT<1)ty-=Math.sin(throwT*Math.PI)*50;
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    ctx.strokeStyle='#403126';ctx.lineWidth=4.2;
    ctx.beginPath();ctx.moveTo(hand.x,hand.y);ctx.quadraticCurveTo(mix(hand.x,tx,.65),mix(hand.y,ty,.65)-26+tension*18,tx,ty);ctx.stroke();
    ctx.lineWidth=1.4;ctx.strokeStyle='#dcc28b';ctx.stroke();ctx.restore();
    if(s.phase==='cast'){
      // 水面落点是准星而非仪表，按住时在远近水域间移动，金圈表示良好落点。
      const gold=s.castPower>=R.castSweet[0]&&s.castPower<=R.castSweet[1];
      ellipse(ctx,x,y,22,8,gold?'#ffe39a':'#f2f3d8',.9,gold?3:2);
      ellipse(ctx,x,y,10,4,gold?'#ffe39a':'#f2f3d8',.55,1.2);
    }
    if(!s.done&&s.phase!=='cast'){
      const fs=throwT<1?throwT:1;
      const fx=mix(tx,x,fs),fy=mix(ty,y,fs)-Math.sin(fs*Math.PI)*90;
      ctx.strokeStyle=tension>.7?'#d65338':danger?'#ffcf91':'#fff8df';ctx.lineWidth=tension>.7?2.8:1.8;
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
      const fishLength=clamp(bg.actorHeight*(.15+.06*Math.sqrt(Math.max(1,s.weight))),18,56);
      // 从最后的实际水面跃起，线头连接鱼嘴，然后小幅摆尾落向岸边。
      const fx=mix(p.x,hand.x,eased),fy=mix(p.y,hand.y+10,eased)-Math.sin(k*Math.PI)*Math.min(58,bg.actorHeight*.67);
      const swing=(1-eased)*.35*Math.sin(since*13)+.13*Math.sin(since*17);
      const angle=mix(-.30,-Math.PI/2,eased)+swing;
      catchSplash(ctx,p.x,p.y,since);
      ctx.save();ctx.globalAlpha=1-clamp((since-1.04)/.26,0,1);
      ctx.strokeStyle='#f6ecd3';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(fx,fy);ctx.stroke();
      leapingFish(ctx,s.fish,fx,fy,fishLength,angle,since);ctx.restore();
    }
    return {x:x/W,y:y/H};
  }
}
