const { chromium } = require('playwright-core'),
  esbuild = require('esbuild'),
  fs = require('fs')
const source = `
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createActor} from './src/actor.js'
import {resident} from './src/residents.js'
import {people} from './src/atlas.js'
window.folk=people.map(o=>o.name)
window.generate=async function(id){
 let a=id>=5?resident(new T.Scene(),id-5):createActor(new T.Scene(),id%4),root=a.root
 a.shade.removeFromParent()
 if(id===4){root=a.sword;root.removeFromParent();root.rotation.set(0,0,0)}
 let clips=[],parts=[]
 root.traverse(o=>{
 if(o.name)o.name=o.name.replace(/[^a-zA-Z0-9]/g,'_')
 if(o.isGroup&&o.name)parts.push(o)
 })
 if(id!==4)for(let [label,duration,mode,speed,combo] of [
 ['Breathe',2.4166,'',0,0],['Run',.491,'',1,0],['Light_01',.412,'attack',0,0],
 ['Light_02',.443,'attack',0,1],['Light_03',.588,'attack',0,2],['Guard',.6,'guard',0,0],
 ['Dash',.315,'dash',1,0],['Stagger',.31,'hit',0,0],['Jump',.75,'jump',.55,0],['Glide',1.3,'glide',.36,0],['Sneak',.84,'stealth',1,0]]){
 let tracks=[],frames=Math.ceil(duration*30),times=[],keys=parts.map(n=>({q:[],p:[]}))
 for(let i=0;i<=frames;i++){
 let t=duration*i/frames;times.push(t)
 a.pose(t,speed,mode,i/frames,combo)
 parts.forEach((n,j)=>{keys[j].q.push(...n.quaternion.toArray());keys[j].p.push(...n.position.toArray())})
 }
 parts.forEach((n,i)=>{
 const {q,p}=keys[i]
 if(q.some((x,j)=>x!==q[j%4]))tracks.push(new T.QuaternionKeyframeTrack(n.name+'.quaternion',times,q))
 if(p.some((x,j)=>x!==p[j%3]))tracks.push(new T.VectorKeyframeTrack(n.name+'.position',times,p))
 })
 clips.push(new T.AnimationClip(label,duration,tracks))
 }
 a.pose(0);root.updateMatrixWorld(true)
 const buffer=await new GLTFExporter().parseAsync(root,{binary:true,trs:true,animations:clips})
 const verify=await new GLTFLoader().parseAsync(buffer,'')
 let triangles=0
 verify.scene.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index||o.geometry.attributes.position).count/3})
 if(verify.animations.length!==clips.length||!triangles)throw Error('Model validation failed')
 const base64=await new Promise(done=>{const file=new FileReader();file.onload=()=>done(file.result.split(',')[1]);file.readAsDataURL(new Blob([buffer]))})
 return {base64,triangles,clips:verify.animations.length}
}`
;(async () => {
  fs.mkdirSync('models', { recursive: true })
  let b = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await b.newPage()
    await page.addScriptTag({
      content: esbuild.buildSync({
        stdin: { contents: source, resolveDir: process.cwd() },
        bundle: true,
        write: false,
      }).outputFiles[0].text,
    })
    let id = 0
    for (let name of [
      '沈行舟',
      '赤衣卫',
      '听雨使',
      '谢孤鸿',
      '青锋剑',
      ...(await page.evaluate(() => window.folk)),
    ]) {
      if (id >= 5 && name === '谢孤鸿') {
        id++
        continue
      }
      let { base64, triangles, clips } = await page.evaluate((id) => window.generate(id), id++)
      fs.writeFileSync('models/' + name + '.glb', Buffer.from(base64, 'base64'))
      console.log(name, triangles, 'triangles,', clips, 'animation clips')
    }
  } finally {
    await b.close()
  }
})()
