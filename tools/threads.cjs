// Original surface painting for the Qingxi cast. All sizes below are UV space,
// in 1024 units per tile. Author textures first, then rebuild the editable .blend.
const { chromium } = require('playwright-core')
const fs = require('fs')

async function paint(page, name, size) {
  const data = await page.evaluate(({ name, size }) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const x = canvas.getContext('2d', { willReadFrequently: true })
    x.scale(size / 1024, size / 1024)
    x.lineJoin = x.lineCap = 'round'
    let seed = 477
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
    const tau = Math.PI * 2
    const {sin,cos,abs,pow} = Math
    const fill = c => {x.fillStyle = c; x.fillRect(0,0,1024,1024)}
    const path = (shape, c, line, width=1) => {
      const p = new Path2D(shape)
      if(c){ x.fillStyle=c; x.fill(p) }
      if(line){ x.strokeStyle=line; x.lineWidth=width; x.stroke(p) }
    }
    const stroke = (d,c,w) => path(d,null,c,w)
    const line = (a,b,c,d,t,w) => stroke('M'+a+' '+b+' L'+c+' '+d,t,w)
    const disk = (a,b,r,c) => {x.fillStyle=c; x.beginPath();x.arc(a,b,r,0,tau);x.fill()}
    function transform(a,b,angle,w,h,draw) {
      x.save();x.translate(a,b);x.rotate(angle);x.scale(w,h);draw();x.restore()
    }
    function grad(y, h, cols){
      let t=x.createLinearGradient(0,y,0,y+h)
      cols.forEach((c,i)=>t.addColorStop(i/(cols.length-1),c))
      return t
    }
    function smudge(u,v,rx,ry,hex,a=0) {
      transform(u,v,a,rx,ry,()=>{
        let g=x.createRadialGradient(0,0,0,0,0,1)
        g.addColorStop(0,hex);g.addColorStop(1,hex.slice(0,7)+'00')
        disk(0,0,1,g)
      })
    }
    if (name==='complexion'){
      // Planar head UV spans +/-120 mm horizontally and 1800..1520 vertically.
      fill(grad(0,1024,['#a5644b','#cd9874','#e0a37d','#c88c69','#ac755b']))
      transform(512,0,0,1024/240,1024/280,()=>{
        smudge(0,156,99,139,'#fff1d75c')
        smudge(0,118,75,68,'#ffedce5d')
        smudge(0,187,47,22,'#dc796c40')
        smudge(0,222,38,18,'#a3423d43')
        smudge(0,223,32,10,'#bc59456c')
        smudge(0,230,19,4,'#7d413454')
        smudge(0,245,26,10,'#ffefcc9b')
        smudge(0,91,99,21,'#9e49335e')
        smudge(0,194,24,15,'#cc635142')
        smudge(0,201,23,5,'#7c362b5b')
        for(const s of [-1,1])transform(0,0,0,s,1,()=>{
          smudge(89,173,29,114,'#88453468')
          smudge(56,181,37,23,'#c05f5339',-.2)
          smudge(55,197,34,13,'#77372d24',-.57)
          smudge(22,191,6,15,'#8b493626',-.21)
          smudge(48,151,38,16,'#9c4c4080',-.22)
          smudge(41,155,34,10,'#77312670',-.15)
          smudge(44,164.5,32,4,'#9c4b3940',-.1)
          smudge(49,165.7,28,2.5,'#ffdeae6e',-.1)
          smudge(44,136,41,7,'#a0513e61',-.14)
          smudge(42,144,22,5,'#fff0cf79',-.17)
          smudge(12,162,11,25,'#853d302e')
          smudge(10,179,7,23,'#a255443a')
          smudge(4,214,2.3,8,'#f3c09a79')
          smudge(46,233,12,29,'#8b4d3b37',.66)
          for(let i=0;i<57;i++) disk(27+rnd()*43,173+rnd()*15,.18+rnd()*.46,'#9c543927')
        })
        smudge(0,173,5.5,32,'#fff9d051')
        smudge(-2,191,8,6,'#ffe4cb80')
      })
    }
    const gold='#c89c59', warm='#eac47d', light='#ffe5a3', pearl='#ddd6b9', navy='#0d2130'
    function cloud(u,v,w,s=1,c=gold){
      transform(u,v,0,w*s,w,()=>{
        const a='M-106 18 C-58 12 -66 4 -51 0 C-38 -3 -32 8 -23 -4 C-40 -34 -9 -53 14 -37 Q31 -27 28 -11 C64 -30 68 0 63 5 Q73 2 93 2'
        stroke(a,c,3)
        stroke('M-72 23 C-39 23 -19 6 -10 -8 C-23 -29 -2 -38 9 -29 Q19 -21 12 -12 Q4 -4 -1 -15 M-43 22 Q-7 -4 15 9 C43 27 55 26 119 16 M24 3 Q49 -16 54 4',c,2.4)
        stroke('M-124 28 Q-93 32 -86 26 M-35 28 C-6 6 6 17 33 23 Q50 29 94 27',c,1.6)
      })
    }
    function blossom(x0,y0,k,c){
      transform(x0,y0,0,k,k,()=>{
        for(let i=0;i<5;i++)transform(0,0,i*tau/5,1,1,()=>{
          path('M0 0 C-18 -12 -14 -34 -4 -30 Q0 -26 4 -30 C10 -33 18 -8 0 0',c,gold,1.6)
          line(0,-3,1,-14,gold,1.7)
        })
        disk(0,0,5,warm)
      })
    }
    function mountains(y,h,co,strokeC,seed){
      let p='M-1 1050 '
      for(let i=0;i<=1024;i+=2){
        const a=i*tau/1024
        const z=.5+.29*sin(4*a+seed)+.13*sin(9*a+seed)+.07*cos(14*a)+.074*sin(21*a+seed)+.019*cos(57*a)
        const y0=y-h*(z+rnd()*.035)
        p+='L'+i+' '+y0
      }
      path(p+'L1026 1050Z',co,strokeC,2.5)
    }
    function waves(bottom,rows,step,col){
      for(let i=rows-1;i>=0;i--){
        for(let j=-1;j<1024/step+1;j++){
          let a=step*(j+i%2*.5), b=bottom-i*step*.25
          for(let k=0;k<5;k++){
            const r=step*(.5-.093*k)
            x.beginPath();x.arc(a,b,r,Math.PI,tau)
            x.lineWidth=(k===0?2.4:1.4);x.strokeStyle=col;x.stroke()
          }
        }
      }
    }
    function hem(y, w, tint) {
      x.fillStyle=tint;x.fillRect(0,y,1024,w)
      for (let b of [0,w]){
        line(0,y+b,1024,y+b,gold,3.8)
        line(0,y+b+(b?5:-5),1024,y+b+(b?5:-5),warm,1.4)
      }
      for(let i=0;i<32;i++){
        transform(i*32,y+w*.5,0,.85,w/36,()=>{
          stroke('M-18 0 L0 -13 L16 0 L0 11 Z',warm,1.7)
          disk(0,0,4,gold)
        })
      }
    }
    // Woven backing and seed-stitch pattern.
    if(['mantle','damask','placket','redsilk','patina','silkgrey'].includes(name)){
      const red=name==='redsilk', grey=name==='silkgrey', plate=name==='patina'
      fill(grad(0,1024,red?['#681726','#931329','#bf291f','#8a1325','#661325']:grey?['#e0ded8','#fefbf5','#e7dac6','#9699a2']:plate?['#223142','#35485c','#182339']:name==='mantle'?['#0b192b','#113043','#174454','#142f47','#091829']:['#163345','#214d5c','#21465d','#122941']))
      let pigment=red?'#ffbd7038':grey?'#afa0905e':'#88aba44a'
      for(let i=0;i<=32;i++)for(let j=-1;j<=32;j++){
        transform(32*i+(j%2)*16,32*j,0,1,1,()=>{
          stroke('M0 -16 L16 0 L0 16 L-16 0 Z M0 -11 L11 0 L0 11 L-11 0 Z',pigment,1.25)
          if((i+j)%2===0)disk(0,0,3,pigment)
        })
      }
      if(name==='placket'||plate){
        for(let j=0;j<=6;j++)for(let i=0;i<4;i++){
          cloud(i*256+((j%2)*128),j*171-69,1.24,i%2?1:-1,plate?'#e8b4648b':'#6fa99aba')
          blossom(i*256+((j%2)*128)-106,j*171,.88,plate?'#a36541ae':'#ca925e88')
        }
      }
      if(red){
        for(let j=0;j<4;j++){
          for(let i=0;i<5;i++)cloud((i+.38)*220,j*256+109,1.17,1,'#ffaf5c51')
        }
        for(let s of [13,1011])line(s,0,s,1024,'#e7a754',6)
      }
      if(name==='damask'||name==='mantle'){
        for(let i=0;i<9;i++)cloud(i*123,707+sin(i*2.1)*56,.64,i%2?1:-1,'#bfac745b')
        mountains(915,174,'#214958','#93a985',.9)
        mountains(951,140,'#1e3947','#e2bf7e',1.85)
        mountains(991,116,'#101d32','#a38454',4)
        waves(1020,4,64,'#dfbc73aa')
        hem(969,28,'#382533')
      }
    }
    if(name==='mantle'){
      for(const s of [1,-1]){
        transform(512,0,0,s,1,()=>{
          line(479,0,479,975,'#cf9f56',4)
          line(490,0,490,975,'#ffda91',1.9)
          for(let i=0;i<12;i++) {
            let q=71*i+80
            line(482,q,488,q+12,'#e6a967',4)
            line(488,q+12,482,q+24,'#e6a967',4)
          }
          path('M468 164 Q272 165 142 64 M456 195 Q274 161 223 158 M461 56 C313 45 307 139 343 143 C410 162 415 113 382 113 Q361 113 366 130',null,'#be955a',4.8)
          blossom(426,93,1.19,'#ab2930')
          blossom(301,147,.51,'#eed293')
          cloud(328,251,.97,1,'#c6a971aa')
          stroke('M427 855 C278 736 508 650 355 521 Q294 481 349 409 M424 755 Q376 634 202 653 M374 571 Q414 508 394 420',gold,5)
          for (let j=0;j<12;j++){
            let v=j/11
            transform(382+25*sin(v*5),728-v*263,v*6+2.04,.74,.62,()=>{
              path('M0 0 Q44 -62 128 -32 Q50 -43 14 4Z',j%3?'#739f88':'#b9a265',gold,2)
            })
          }
          for(const [u,v,r] of [[399,474,.83],[335,609,.97],[428,614,.73],[323,705,.55],[240,662,.85],[365,652,.46]]){
            blossom(u,v,r,'#b33128')
          }
        })
      }
      disk(585,400,145,'#b8894a')
      disk(585,400,140,'#0d2534')
      disk(585,400,134,grad(265,272,['#d66536','#b13228','#692634']))
      for(let i=0;i<45;i++){
        let y=i/45*248-122,hw=Math.sqrt(133*133-y*y)
        line(585-hw,y+400,585+hw,y+400,'#f4a35b66',.5+rnd()*2)
      }
      cloud(716,326,.72,1,light)
      cloud(256,506,.88,-1,gold)
      cloud(525,629,1.09,1,'#f1ca82aa')
      // Crane in descent. Separate fingers of flight feathers, dark outer vanes,
      // white coverts, vermilion crown, long neck and fine gold thread.
      transform(489,452,-.14,1,1,()=>{
        const feather = (u,v,r,scaleX,scaleY,c) => transform(u,v,r,scaleX,scaleY,()=>{
          path('M0 0 C-35 -12 -122 -11 -151 -88 C-132 -73 -63 -82 -9 -42 Q5 -23 0 0Z',c,'#946f42',2.15)
          stroke('M-3 -10 Q-73 -49 -132 -74',warm,1.95)
        })
        for(let j=0;j<2;j++)stroke('M-51 31 Q-116 57 -249 '+(120+15*j)+' l-45 15',warm,3.7)
        for(let i=0;i<13;i++)feather(-17-6*i,-57-2*i,1.14-.098*i,1.1,.91,i<4?'#1c3540':'#64928c')
        for(let j=0;j<3;j++)for(let i=0;i<9;i++)feather(22-7*i-j,-31-14*j+2*i,.8-i*.126,1.04-.24*j,.8-.07*j, i%2?pearl:'#eadfb8')
        path('M-146 77 L-69 22 Q-46 -10 13 -21 C89 -42 146 78 193 -18 Q211 -86 272 -52 Q287 -47 304 -32 L265 -20 C222 -21 233 46 190 64 Q150 100 62 52 Q14 95 -28 64 L-86 100 L-78 68Z',pearl,'#a57849',4)
        path('M241 -30 Q212 -15 209 13 C185 85 124 77 93 55 Q179 87 203 -12 Q221 -52 250 -50Z',navy)
        path('M272 -49 L344 2 L269 -24Z',warm,navy,1.7)
        path('M218 -49 Q254 -75 275 -44 Q252 -47 235 -38Z','#9e1d22',warm,1)
        disk(259,-36,4,navy)
        for(let i=0;i<15;i++)feather(34-i*5,7+i*6,-1.87+i*.063,1.17-i*.008,.89,i<7?'#e3d6a8':'#152f40')
        for(let i=0;i<11;i++)feather(31-i*6,i*5-10,-1.66+i*.09,.83,.86,i%2?'#f7ecd1':'#d6c79c')
        path('M-60 29 Q-16 -58 38 -21 Q80 6 67 92 Q49 69 33 71 Q-33 70 -60 29',pearl,gold,3)
        for(let i=0;i<8;i++)stroke('M'+(-49+7*i)+' '+(28-i*4)+' q 54 -15 82 32',gold,2)
      })
    }
    if(name==='hairgrain'){
      fill('#171725')
      for(let i=0;i<800;i++){
        const u=rnd()*1024
        line(u,0,u,1024,['#503b3b6f','#3d364451','#100f1b8c','#211c26a5'][i%4],1+rnd()*6)
      }
      for (let i=0;i<172;i++){
        const u=rnd()*1024
        line(u,0,u,1024,'#8674633a',.8+rnd()*1.3)
      }
    }
    if(name==='rattan'){
      fill('#593921')
      for(let j=0;j<64;j++){
        for(let i=0;i<128;i++){
          const px=i*8,py=j*16+(i%2)*8
          let c=grad(py,16,[(i+j)%2?'#482514':'#64311d','#c89051','#a06936','#7c4a28'])
          x.fillStyle=c;x.fillRect(px+.32,py,7.89,15)
          line(px+3,py+1,px+3,py+15,'#eeb65c64',1.06)
        }
      }
    }
    if(name==='granite'||name==='bark'){
      const grid=Float32Array.from({length:65536},()=>rnd())
      function noise(u,v,n){
        let ix=Math.floor(u*n), iy=Math.floor(v*n)
        let a=u*n-ix,b=v*n-iy
        a=a*a*(3-2*a)
        b=b*b*(3-2*b)
        const at=(i,j)=>grid[((ix+i+n)%n)+256*((iy+j+n)%n)]
        return (1-b)*((1-a)*at(0,0)+a*at(1,0))+b*((1-a)*at(0,1)+a*at(1,1))
      }
      const tile=x.getImageData(0,0,size,size)
      for(let i=0;i<size*size;i++){
        let u=(i%size)/size,v=Math.floor(i/size)/size
        let broad=noise(u,v,4)
        let swirl=noise(u,v,8)+.25*noise(u,v,32)+.064*noise(u,v,128)
        let band=v+.078*sin(tau*u)+.133*swirl
        let g=noise(u,band,12),q=noise(u,.031*swirl+v,48)
        let grain=.5*noise(u,v,83)+.26*noise(u,band,232)+.24*rnd()
        let vein= Math.pow(Math.max(0.,1.-Math.abs(Math.sin(band*19*tau+.9*grain))),3.)
        let value=61+47*broad+31*g+77*grain+21*q+17*vein-29*pow(abs(2*g-1),4.)
        let moss= Math.max(0.,(noise(u,v,6)+.52*swirl+.22*grain-1.12))
        let a=[value*.984-moss*48,value+5+moss*6,value+9-moss*54]
        if(name==='bark'){
          let t=u+.021*sin(tau*2*v)+.026*noise(u,v,8)
          let shadow=pow(.5+.5*sin(t*tau*26+swirl*2.),3.)
          let fiber=noise(7*t,v,38)
          let b=68+65*noise(7*t,v,15)+12*grain+71*fiber-36*shadow
          a=[b,b*.834,b*.677]
        }
        for(let k=0;k<3;k++)tile.data[4*i+k]=a[k]
        tile.data[4*i+3]=255
      }
      x.putImageData(tile,0,0)
    }

    const pixels=x.getImageData(0,0,size,size)
    for(let i=0;i<size*size;i++){
      let u=i%size,v=Math.floor(i/size)
      let grit=(rnd()-.5)*(name==='complexion'?5:14)
      if(!['hairgrain','rattan','complexion'].includes(name))grit+=2.85*cos((u+v)*Math.PI/2)+1.47*sin(v*2.1)
      for(let j=0;j<3;j++)pixels.data[i*4+j]+=grit
    }
    x.putImageData(pixels,0,0)
    return canvas.toDataURL('image/jpeg',.962).split(',')[1]
  },{name,size})
  fs.writeFileSync('art/textures/'+name+'.jpg',Buffer.from(data,'base64'))
}

async function main(){
  const browser = await chromium.launch({channel:'chrome'})
  try{
    const page=await browser.newPage()
    const jobs={granite:1024,bark:512,mantle:2048,damask:1024,redsilk:512,complexion:1024,placket:768,hairgrain:512,patina:512,silkgrey:768,rattan:1024}
    for(const [k,s] of Object.entries(jobs)){
      if(process.argv.length>2&&!process.argv.slice(2).includes(k))continue
      await paint(page,k,s)
      console.log(k,s)
    }
  }finally{await browser.close()}
}
main()
