// Deterministic, tileable xuan paper and a dry brush alpha mask.
// Run with node. The game only loads the emitted PNGs.
const fs=require("fs"), zlib=require("zlib"), path=require("path");
const target=path.join(__dirname,'../../game/ink');
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
let seed=390737;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
const N=1024;
let grid=Float32Array.from({length:N*N},random);
function noise(u,v,n,m=n) {
 let x=u*n, y=v*m, i=Math.floor(x), j=Math.floor(y), a=x-i,b=y-j;
 const at=(s,t)=>grid[(((i+s)%n+n)%n)+N*(((j+t)%m+m)%m)];
 a=a*a*(3-2*a); b=b*b*(3-2*b);
 return (at(0,0)*(1-a)+at(1,0)*a)*(1-b)+(at(0,1)*(1-a)+at(1,1)*a)*b;
}
function png(name,w,h,channels,sample) {
 function dword(x){let b=Buffer.alloc(4); b.writeUInt32BE(x>>>0);return b}
 function chunk(key,bytes) {
  const data=Buffer.concat([Buffer.from(key),bytes]);
  let crc=-1;
  for (let c of data) {
   crc^=c;
   for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  return Buffer.concat([dword(bytes.length),data,dword(crc^-1)]);
 }
 const buf=Buffer.alloc(h*(w*channels+1));
 let k=0;
 for(let y=0;y<h;y++){
  buf[k++]=0;
  for(let x=0;x<w;x++) for(let value of sample(x/w,y/h,y*w+x))buf[k++]=Math.round(255*clamp(value));
 }
 fs.writeFileSync(path.join(target,name+'.png'), Buffer.concat([
  Buffer.from([137,80,78,71,13,10,26,10]),
  chunk('IHDR',Buffer.concat([dword(w),dword(h),Buffer.from([8,channels===4?6:2,0,0,0])])),
  chunk('IDAT',zlib.deflateSync(buf,{level:8})),chunk('IEND',Buffer.alloc(0))]));
}
let threads=new Float32Array(N*N);
for(let i=0;i<6900;i++){
 const u=N*random(), v=N*random(), a=random()*Math.PI*2, len=4+58*random()**3;
 const strength=(random()-.54)*.25, curve=(random()-.5)*.82;
 for(let j=0;j<len;j+=.62){
  const x=u+j*Math.cos(a+curve*j/len),y=v+j*Math.sin(a+curve*j/len);
  const ix=Math.floor(x),iy=Math.floor(y);
  for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
    threads[((iy+dy+N)%N)*N+((ix+dx+N)%N)]+=strength*Math.sin(Math.PI*j/len)*(1-Math.abs(x-ix-dx))*(1-Math.abs(y-iy-dy));
  }
 }
}
png('xuan',N,N,3,(x,y,i)=>{
 const grain=random()-.5, h=noise(x,y,508)-.5, d=noise(x,y,133)-.5;
 const fiber=.5+.29*grain+.2*h+.13*d+.13*(noise(x,y,277,59)-.5)+threads[i];
 const wet=.44*noise(x,y,9)+.24*noise(x,y,19)+.175*noise(x,y,41)+.095*noise(x,y,86)+.05*noise(x,y,165);
 const stroke=.4*noise(x,y,4,163)+.33*noise(x,y+.014*noise(x,y,6),16,427)+.27*noise(x,y,38,808);
 return [fiber,wet,stroke];
});
png('sweep',768,140,4,(u,v)=>{
 let y=v+.019*Math.sin(6.28*u)+.022*noise(u,v,4)-.012;
 const strand=noise(u,y,7,74), fringe=noise(u,y,73,107);
 const front=.008+.08*Math.pow(strand,3)+.015*Math.sin(8*Math.PI*y);
 const end=1.-.24*Math.pow(1.-strand,3)-.043*fringe;
 const taper=1.-Math.max(0,u-.45)*.33;
 let fall=clamp((.483*taper-Math.abs(y-.49)+.075*(strand-.45))/.068);
 let shape=clamp((u-front)*73)*clamp((end-u)*44)*fall;
 let pigment=(.86+.135*strand+.085*fringe)*(.72+.28*clamp((strand+.4*fringe-u*.29)*5.));
 return [1,1,1,shape*pigment];
});
console.log("Brush and grain created.");
png('seal',336,336,4,(u,v)=>{
  let x=u-.5,y=v-.5, a=Math.atan2(y,x)/Math.PI*.5+.5, r=Math.sqrt(x*x+y*y)*2;
  let d=r-.019*Math.sin(a*12.566)-.012*Math.cos(a*31.4)-.022*(noise(u,v,32)-.5)-(random()-.5)*.017;
  let band=clamp((.911-d)*50), dry=noise(a,r,23,174), v0=.74+.26*noise(u,v,4);
  let mist=clamp(1.-Math.abs(d-.926)*28)*clamp((dry-.26)*2.1)
  let alpha=Math.max(band*(.86+.14*v0),mist*.87,clamp(.067-Math.abs(r-.937))*7*dry);
  return [1,1,1,alpha];
});
