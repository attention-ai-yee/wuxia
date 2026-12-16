// Authored textile motifs and seamless material tiles for the Blender originals.
const {chromium}=require('playwright-core')
const fs=require('fs')
async function create(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage()
 for(const [key,size] of Object.entries({crane:1536,robe:1024,cedar:768,straw:768,satin:512,stucco:512,slate:512,paving:1024})){
 const enc=await page.evaluate(({key,size})=>{
 let c=document.createElement('canvas');c.width=c.height=size
 let x=c.getContext('2d',{willReadFrequently:true})
 let seed=233,random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const n=size,T=Math.PI*2,F=(v)=>Math.floor(random()*v)
 let fill=(color)=>{x.fillStyle=color;x.fillRect(0,0,n,n)}
 function path(d,f,s,w){
 let p=new Path2D(d)
 if(f){x.fillStyle=f;x.fill(p)}
 if(s){x.lineWidth=w;x.strokeStyle=s;x.stroke(p)}
 }
 function disk(u,v,r,f){x.fillStyle=f;x.beginPath();x.arc(u,v,r,0,T);x.fill()}
 function line(a,b,d,e,c,h){x.lineWidth=h;x.strokeStyle=c;x.beginPath();x.moveTo(a,b);x.lineTo(d,e);x.stroke()}
 function waves(rows,color,h){
 for(let j=0;j<rows;j++){
 for(let i=-1;i<=12;i++){
 for(let z=0;z<5;z++){
 let r=8+6*z
 x.beginPath();x.arc(85.33*i+j%2*42.66,1014-j*21,r,Math.PI,T)
 x.lineWidth=h;x.strokeStyle=color;x.stroke()
 }
 }
 }
 }
 function mountain(y,col){
 x.fillStyle=col;x.beginPath();x.moveTo(0,1024)
 for(let j=0;j<1025;j++)x.lineTo(j,y-35*Math.sin(.017*j+y)-11*Math.sin(.074*j)-random()*11-80*Math.abs(Math.sin(.008*j+y))**8)
 x.lineTo(1024,1024);x.fill()
 }
 if(key==='crane'||key==='robe'||key==='satin'){
 fill(key==='satin'?'#b71d1a':key==='robe'?'#203a4b':'#0e2333')
 x.save();x.scale(n/1024,n/1024)
 for(let i=0;i<32;i++)for(let j=0;j<32;j++){
 let u=i*32,v=j*32
 path('M'+u+' '+v+'l16 -16 16 16 -16 16Z',null,'#dfc89416',1.3)
 disk(u+16,v,2,'#ffe1a518')
 }
 if(key!=='satin'){
 mountain(856,'#304854');mountain(923,'#21384a');mountain(977,'#132d3b')
 waves(5,'#cca76b88',1.28)
 }
 if(key==='crane'){
 // Roundel, a flying white crane, bamboo in brushed gold.
 disk(530,414,141,'#a86b35')
 disk(530,414,132,'#1e3846')
 disk(530,414,125,'#c7934a')
 for(let i=0;i<56;i++)line(300,300+i*4,751,300+i*4,'#1d384548',.38+random()*1.82)
 x.save();x.translate(511,444);x.rotate(-.28);x.scale(.88,.89)
 const pearl='#e4dcb4',slate='#627886',umber='#be8f50',dark='#132534'
 // Trailing legs and primary feathers
 for(let j=0;j<2;j++)path('M-60 18 Q-160 49 -290 '+(122+17*j)+'l-31 18',null,umber,4)
 for(let s of [-1,1]){
 x.save();x.scale(1,s)
 if(s===1){x.rotate(-.17);x.translate(0,-8)}else{x.rotate(.36);x.translate(-28,-16);x.scale(.83,.69)}
 for(let j=0;j<17;j++){
 x.save();x.translate(-43-j*4,-28-j*6);x.rotate(-.84+j*.075)
 path('M0 0 Q-70 -11 -142 -154 Q-115 -53 -78 -26 Q-168 -93 -172 -159 Q-156 -66 0 0',dark,'#ccb076',3)
 path('M0 0 Q-94 -37 -146 -162 Q-91 -38 0 -26Z',j%3?pearl:'#b1b79e',umber,1.3)
 x.restore()
 }
 path('M74 0 Q142 -98 34 -206 Q-32 -221 -129 -131 Q-42 -149 -68 -32 L-51 33Z',pearl,umber,5)
 for(let i=0;i<10;i++)path('M '+(51-i*8)+' -35 Q '+(38-i*9)+' -94 '+(-48-i*7)+' '+(-116-i*3),null,umber,1.66)
 x.restore()
 }
 path('M-148 68 Q-106 -30 -26 -10 Q31 -29 101 -19 C213 -12 204 -127 281 -124 Q309 -125 325 -109 L286 -100 Q256 -98 241 -53 C168 98 49 5 -8 53 Q-80 67 -148 68',pearl,umber,4)
 path('M284 -119 L324 -111 405 -80 307 -97Z',umber)
 path('M277 -110 Q226 -110 218 -38 Q257 -96 310 -100Z',dark)
 disk(287,-120,13,'#c43628');disk(303,-109,3,dark)
 x.restore()
 for(let s of [-1,1]){
 x.save()
 if(s===-1){x.translate(1024,0);x.scale(-1,1)}
 path('M144 950 Q111 699 354 582',null,'#bd995b',4)
 for(let j=0;j<31;j++){
 let k=j/31
 x.save();x.translate(145+205*k*k,922-348*k);x.rotate(-.64+random()*2.28)
 path('M0 0 Q-90 0 -109 -34 Q-78 -15 0 0',j%3?'#c3a36bcc':'#b68b58',null)
 x.restore()
 }
 x.restore()
 }
 }
 if(key!=='satin')for(let [y,w,color]of [[952,5,'#c6985c'],[961,3,'#aa834e'],[994,9,'#a87a3d'],[1007,4,'#e8c485']])line(0,y,1024,y,color,w)
 x.restore()
 }
 if(key==='straw'){
 fill('#956036')
 for(let i=0;i<96;i++)for(let j=0;j<36;j++){
 x.fillStyle=(i+j)%2?'#c49250':'#80532f'
 x.fillRect(i*8,j*n/36,7,n/36-2)
 }
 }
 if(key==='cedar'){
 fill('#81452a')
 for(let i=0;i<800;i++){
 let h=random()*n
 x.lineWidth=.25+random()*2.5;x.strokeStyle=i%3?'#35170e37':'#f9c58440'
 x.beginPath()
 for(let j=0;j<=n;j+=4)x.lineTo(j,h+5*Math.sin(j*T/n*2+h*.1)+Math.sin(j*T/n*6+h*.27)*1.6)
 x.stroke()
 }
 }
 if(key==='slate'||key==='stucco'){
 fill(key==='slate'?'#48545c':'#ddd2b8')
 for(let j=0;j<8000;j++)disk(F(n),F(n),F(6),'#795b3521')
 }
 if(key==='paving'){
 fill('#514d48')
 let h=n/12,w=n/5
 for(let j=0;j<12;j++)for(let i=-1;i<5;i++){
 let u=i*w+w*.5*(j%2),v=j*h
 const p=new Path2D();p.roundRect(u+2,v+2,w-4,h-4,4+F(8))
 x.fillStyle=['#b8a998','#bbad9e','#a99f90','#afa395','#b6a896','#b1a496'][F(6)]
 x.fill(p);x.strokeStyle='#726354';x.lineWidth=3;x.stroke(p)
 line(u+10,v+5,u+w-10,v+5,'#efdfc88f',3)
 line(u+9,v+h-4,u+w-8,v+h-4,'#433b3596',4)
 for(let k=0;k<90;k++)disk(u+F(w),v+F(h),F(9),k%2?'#e5dfcc1c':'#554e4119')
 }
 }
 let pixels=x.getImageData(0,0,n,n)
 for(let i=0;i<n*n;i++){
 let u=i%n,v=Math.floor(i/n),a=(random()-.5)*(key==='paving'?28:14)
 if(key==='robe'||key==='crane'||key==='satin')a+=3.2*Math.cos((u+v)*Math.PI*.5)+1.6*Math.sin(v*2.1)
 if(key==='paving'||key==='slate'||key==='stucco'||key==='cedar')a+=6*Math.sin(12*T*u/n+Math.cos(v*T*9/n))+4*Math.sin(v*7*T/n+Math.sin(u*7*T/n))
 for(let j=0;j<3;j++)pixels.data[i*4+j]+=a
 }
 x.putImageData(pixels,0,0)
 return c.toDataURL('image/jpeg',.94).split(',')[1]
 },{key,size})
 fs.writeFileSync('art/textures/'+key+'.jpg',Buffer.from(enc,'base64'))
 }
 }finally{await browser.close()}
}
create()
