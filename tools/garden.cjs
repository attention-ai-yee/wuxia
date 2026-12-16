// Procedural leaf cards and roadside plant silhouettes, generated from paths.
const { chromium }=require('playwright-core'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try {
 const p=await b.newPage()
 for (const kind of ['maple','pine','bamboo','grass','petal']){
 let raw=await p.evaluate(kind=>{
 let c=document.createElement('canvas')
 let n=(kind==='grass'||kind==='petal')?384:768;c.width=c.height=n
 let g=c.getContext('2d'),seed=6641
 const R=(a=0,b=1)=>{seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}
 const {sin,cos,PI}=Math
 g.scale(n/768,n/768)
 function leaf(x,y,a,r,k){
 g.save();g.translate(x,y);g.rotate(a)
 let j=R(.57,1)
 g.fillStyle='rgb('+[255*j,250*j,239*j].map(Math.round).join(',')+')'
 g.beginPath()
 if(k==='maple'||k==='petal'){
 let z=k==='maple'?7:5
 for(let i=0;i<z*2;i++){
 let d=i*PI/z,h=r*(i%2?.41:R(.82,1.21))
 g.lineTo(h*cos(d),h*sin(d))
 }
 }else{
 g.moveTo(0,0)
 g.bezierCurveTo(r*.176,-r*.355,r*.17,-r*.54,r*.076,-r)
 g.quadraticCurveTo(-r*.2,-r*.48,0,0)
 }
 g.fill()
 g.restore()
 }
 function sprig(x,y,a,len,w,d){
 let u=x+len*sin(a),v=y-len*cos(a)
 g.strokeStyle='#665239'
 g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+len*.65*sin(a),y-len*.60*cos(a),u,v);g.stroke()
 if(d){
 for(let i=0;i<3;i++)sprig(u,v,a+R(-.29,.25)+(i-1)*.66,len*R(.55,.76),w*.58,d-1)
 }else for(let j=0;j<22;j++){
 let dx=R(-52,52),dy=R(-46,46)
 leaf(u+dx,v+dy,a+R(-1.3,1.3),kind==='maple'?R(9,27):kind==='pine'?R(12,27):R(39,108),kind)
 }
 }
 if(kind==='grass'){
 for(let j=0;j<74;j++){
 let x=R(186,590),h=R(213,721),dx=R(-156,156)
 let col=R(.67,1)
 let grad=g.createLinearGradient(x,768,x,768-h)
 grad.addColorStop(0,'#57472c');grad.addColorStop(1,'rgb('+[236*col,251*col,151*col].map(Math.round).join(',')+')')
 g.fillStyle=grad;g.beginPath();g.moveTo(x-7,768);g.quadraticCurveTo(x,768-h*.78,x+dx,768-h);g.quadraticCurveTo(x+27,768-h*.67,x+12,768);g.fill()
 if(j%8===0)for(let i=0;i<14;i++)leaf(x+dx+R(-12,12),766-h+i*4,R(-1.4,1.4),27,'spear')
 }
 }else if(kind==='petal'){leaf(384,384,.3,293,'maple')}
 else{
 for(let i=0;i<7;i++)sprig(384,397,i*2*PI/7,122,7,3)
 for(let i=0;i<240;i++)leaf(R(209,560),R(236,524),R(0,6.28),kind==='maple'?R(11,22):R(19,48),kind)
 }
 return c.toDataURL().split(',')[1]
 },kind)
 fs.writeFileSync('game/assets/textures/'+kind+'.png',Buffer.from(raw,'base64'))
 }
 }finally{await b.close()}
})()
