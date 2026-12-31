import {game} from './engine.mjs'
import {build} from './render.js'
import {raster,xyz,indices,size,enableFast,setKit,setPixels} from './mesh.js'
import {PNG} from 'pngjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
await enableFast(fs.readFileSync("dist/paint.wasm"))
const sheet=PNG.sync.read(fs.readFileSync('assets/heads.png'))
setPixels(new Uint32Array(sheet.data.buffer,sheet.data.byteOffset,sheet.width*sheet.height),sheet.width,sheet.height)
const kit=PNG.sync.read(fs.readFileSync('assets/kit.png'))
setKit(new Uint32Array(kit.data.buffer,kit.data.byteOffset,kit.width*kit.height),kit.width,kit.height)
const g=game([0,7],3,60)
let [b,o]=g.f
for(let i=0;i<16;i++){
 b.id=i;o.id=15-i
 for(let j=0;j<20;j++){
 b.a=i%4;b.p=j/20;o.dodge=.34*j/20
 build(g,j/60,1/60,18)
 const [n,m]=size()
 assert(n*3<xyz.length&&m<indices.length)
 for(let k=0;k<n*3;k++)assert(Number.isFinite(xyz[k])&&Math.abs(xyz[k])<7)
 }
}
b.id=0;o.id=7;o.dodge=0
for(const [w,h] of [[480,317],[672,310],[768,432],[844,390],[1050,600]]){
 const data=new Uint32Array(w*h),depth=new Float32Array(w*h)
 let start=0,latencies=[]
 for(let i=-35;i<100;i++){
 const begin=performance.now();if(i===0)start=begin
 b.a=i<20?-1:Math.floor(i/20)-1;b.p=i%20/20
 b.x=b.a<0?-1.28:b.a<2?-1.145:-.84;o.x=-b.x
 build(g,i/60,1/60,w<600?8:w<770?10:12)
 raster(w,h,Math.min(w/6.53,h/4.09),data,depth)
 if(i>=0)latencies.push(performance.now()-begin)
 if(process.env.SAMPLES&&[0,29,49,69,89].includes(i))fs.writeFileSync('/tmp/rig'+i+'.png',PNG.sync.write({width:w,height:h,data:Buffer.from(data.buffer)}))
 }
 console.log(w,h,size(),(performance.now()-start)/100,"ms per software frame, p95",latencies.sort((a,b)=>a-b)[94])
}
let soloSize=0
for(const [delay,sign] of [[13,1],[8,-1],[3,0]]){
 g.delay=delay
 build(g,8-delay,1/60,12)
 const n=size()[0]
 assert(n>0&&xyz.subarray(0,n*3).every(Number.isFinite))
 if(sign)soloSize=Math.max(soloSize,n)
 else assert(n>=soloSize*1.85)
}
for (const detail of [14,18,20,26]){
 build(g,1,.016,detail)
 const [n,m]=size()
 assert(n<40000&&m<240000)
 console.log('Live pair detail',detail,n,'vertices',m/3,'triangles')
}
console.log('Intro solo, opponent, face-off passed')
for(const hz of [30,60,120]){
 for(let frame=0;frame<16*hz;frame++){
 g.delay=18-frame/hz
 build(g,frame/hz,1/hz,12)
 const n=size()[0]
 assert(n>0&&xyz.subarray(0,n*3).every(Number.isFinite))
 }
}
console.log('Full intro pose sweep at 30, 60 and 120 Hz passed')
