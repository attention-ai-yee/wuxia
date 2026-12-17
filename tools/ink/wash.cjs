// Paint a cylindrical landscape and 4 translucent foliage cards. No photos.
const {chromium}=require('playwright-core')
const fs=require('fs'),path=require('path')
async function create(){
const browser=await chromium.launch({channel:'chrome'})
try {
const page=await browser.newPage()
for(const key of ['shore','maple','pine','bamboo','grass']){
const pixels=await page.evaluate(key=>{
const c=document.createElement('canvas'),w=c.width=key==='shore'?6144:768,h=c.height=768
const ctx=c.getContext('2d')
const {sin,cos,PI,max,min,pow,abs,sqrt,round,floor}=Math, T=PI*2
let n=96624
const R=(a=0,b=1)=>a+(b-a)*(n=n*16807%2147483647)/2147483647
const gray=(v,opacity=1)=>'rgba('+round(v)+','+round(v)+','+round(v)+','+opacity+')'
const fill=(p,k)=>{ctx.fillStyle=k;ctx.fill(p)}
const stroke=(p,k,w)=>{ctx.lineWidth=w;ctx.strokeStyle=k;ctx.stroke(p)}
ctx.lineCap='round'
const dot=(x,y,a,r,h,t)=>{ctx.beginPath();ctx.ellipse(x,y,r,h,a,0,T);ctx.fillStyle=t;ctx.fill()}
function dry(x,y,endX,endY,k,v,strokeWidth) {
 const p=new Path2D();p.moveTo(x,y);p.bezierCurveTo(x+(endX-x)*.57+k,y+(endY-y)*.33,endX-k,y+(endY-y)*.76,endX,endY);
 stroke(p,v,strokeWidth)
}
function pine(x,y,size,b){
 let bend=size*R(-.18,.18)
 dry(x,y+1,x+bend,y-size,bend*.15,gray(b,.914),max(.61,size*.059))
 for(let j=1;j<=6;j++){
  let k=j/7,s=j%2===0?1:-1
  let yy=y-size*(.28+.7*k), xx=x+bend*k
  let span=size*(.41-.24*k)*R(.74,1.19)
  dry(xx,yy+size*.056,xx+s*span,yy-size*.047,0,gray(b,.91),max(.36,size*.035))
  for(let i=0;i<9;i++)dot(xx+s*R(.35,1.1)*span,yy-size*R(.024,.124),R(-.28,.24),span*R(.3,.65),size*R(.016,.074),gray(b,.67))
 }
 dot(x+bend,y-size,-.1,.164*size,.072*size,gray(b,.93))
}
if(key==='shore'){
 ctx.fillStyle='#000';ctx.fillRect(0,0,w,h)
 // Ridges turn away from the viewer in several intervals. The ink is
 // carried down each face in granular vertical washes and split strokes.
 const smooth=t=>t*t*(3-2*t)
 for(let layer=0;layer<4;layer++){
   const lattices=[13,25,57,111,255,553,1472].map(n=>Array.from({length:n},()=>R(-1,1)))
   const waves=(j,x)=>{
     const row=lattices[j], a=(((x/w)%1+1)%1)*row.length, k=floor(a), s=smooth(a-k)
     return row[k%row.length]*(1-s)+row[(k+1)%row.length]*s
   }
   function ridge(x){
     const a=x*T/w
     let q=.53*waves(0,x)+.24*waves(1,x)+.144*waves(2,x)+.092*waves(3,x)+.041*waves(4,x)+.021*waves(5,x)+.012*waves(6,x)
     q=q*Math.pow(1.11-abs(q),.29)
     return 278+layer*86-q*(229-27*layer)+52*sin(a*5+layer)+21*cos(a*12-layer*.7)
   }
   let mask=document.createElement('canvas');mask.width=w;mask.height=h
   let p=new Path2D();p.moveTo(-1,768)
   for(let x=-1;x<=w+1;x++)p.lineTo(x,ridge(x))
   p.lineTo(w+2,768);p.closePath()
   const v=42+layer*41
   ctx.save();ctx.clip(p)
   let g=ctx.createLinearGradient(0,228+layer*91,0,445+layer*68)
   g.addColorStop(0,gray(v));g.addColorStop(.66,gray(v*.585));g.addColorStop(1,gray(v*.092))
   ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
   for(let q=0;q<6200;q++){
      let x=R(-28,w+28), y=ridge(x)-R(-11,17), k=R(.102,.46)
      let sep=waves(3,x)*38, len=R(25,135)*(1.-.38*waves(3,x))
      let tone=(waves(3,x)*.923+.65*waves(2,x-10)+.57*waves(4,x)+R(-.36,.42))>0?gray(v*1.31,.18):gray(v*.311,.19)
      dry(x,y,x+sep,y+len,sep*.45,tone,R(1,11))
      for(let i=0;i<3;i++) {
        let x0=x+R(-12,12)
        dry(x0,y,x0+sep*.773,y+len*R(.51,1.09),R(-2,5),gray(v*1.44,.14),R(.31,1.259))
      }
   }
   ctx.restore()
   for(let j=0;j<2450;j++){
      let x=R(0,w),y=ridge(x)+R(-.84,5)
      dot(x,y,-.2,R(.42,3.48),R(.42,1.52),gray(v*1.281,R(.18,.84)))
      if(layer>0&&R()>.87&&abs(ridge(x-3)-ridge(x+4))<5)pine(x,y,R(4,8+layer*2.8),v*1.29)
   }
   ctx.save()
   let fog=ctx.createLinearGradient(0,328+layer*78,0,531+layer*64)
   fog.addColorStop(0,'#0000');fog.addColorStop(.53,'#00000054');fog.addColorStop(1,'#000000db')
   ctx.fillStyle=fog;ctx.fillRect(0,0,w,h)
   for(let j=0;j<1940;j++){
     let x=R(-200,w+200), y=456+layer*71+24*sin(x/162)+R(-78,56)
     dot(x,y,-.018,R(12,122),R(1.8,14.),gray(0,R(.012,.116)))
   }
   ctx.restore()
 }
 // Fade the atlas join toward a break in the mountain range.
 const edge=ctx.createLinearGradient(0,0,w,0)
 for(let [u,a] of [[0,1],[.018,.05],[.038,0],[.962,0],[.982,.05],[1,1]])edge.addColorStop(u,gray(0,a))
 ctx.fillStyle=edge;ctx.fillRect(0,0,w,h)
}else{
 const leaf=(x,y,a,len,broad,v,variance=.32)=>{
   ctx.save();ctx.translate(x,y);ctx.rotate(a)
   let p=new Path2D(), tilt=len*R(-variance,variance)
   p.moveTo(0,0)
   p.bezierCurveTo(len*.28,tilt*.22-broad,len*.55,tilt-broad*.63,len,tilt)
   p.quadraticCurveTo(len*.42,broad+tilt,0,0)
   fill(p,gray(v,R(.66,1)))
   ctx.restore()
 }
 if(key==='grass'){
   for(let n=0;n<18;n++){
    let x=R(137,649),k=R(-1.019,-2.18)
    leaf(x,763,k,R(148,673),R(7,20),R(135,247),.164)
   }
   for(let j=0;j<27;j++){
     let x=R(198,634), len=R(80,322)
     dry(x,768,x+R(-148,157),768-len,R(-79,80),gray(R(92,227),.886),R(1.3,6.4))
   }
 }else{
  let reeds=key==='bamboo', conifer=key==='pine'
  for(let i=0;i<(reeds?8:15);i++){
   let ang=i*T/(reeds?8:15)+R(-.38,.28)
   let len=R(92,274)
   let xt=373+len*cos(ang),yt=388+len*sin(ang)*(conifer?.47:reeds?.66:.87)
   dry(378,404,xt,yt,R(-13,16),gray(68),R(2.2,5.6))
   let count=reeds?5:13
   for(let j=0;j<count;j++){
    let p=j/count, x=xt+(p-.5)*R(146,242), y=yt+R(-39,31)
    if(!reeds){
      dry(xt,yt,x,y,R(-11,7),gray(75,.68),R(1.5,3.4))
      if(conifer){
        for(let z=0;z<58;z++){
          let a=z*T/58
          leaf(x+R(-4,4),y+R(-4,4),a,R(16,48),R(1,5),R(71,239),.055)
        }
      }else{
        for(let k=0;k<34;k++){
          let xx=x+R(-46,50),yy=y+R(-32,40),alpha=R(0,T),base=R(48,224)
          dot(xx,yy,alpha*.31,R(3,27),R(1,9),gray(base,R(.34,.87)))
          for(let z=0;z<3;z++)leaf(xx+R(-8,9),yy+R(-15,12),R(-.66,1.11),R(7,28),R(2,10),base)
        }
      }
    }else{
      dry(xt,yt,x,y,R(-11,9),gray(68,.881),R(1.5,3.7))
      let tilt=ang+R(-1.013,.97)
      for(let z=0;z<5;z++){
        leaf(x,y,tilt+(z-2)*.41,R(49,148),R(7,18),R(91,243),.274)
      }
    }
   }
  }
 }
}
return c.toDataURL().split(',')[1];
},key)
fs.writeFileSync(path.join(__dirname,'../../game/ink/'+key+'.png'),Buffer.from(pixels,'base64'))
}
}finally{await browser.close()}
}
create()
