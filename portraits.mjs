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
import {once} from 'node:events'
const w=1248,h=702,depth=new Float32Array(w*h),data=new Uint32Array(w*h)
const id=Number(process.argv[2]),side=Number(process.argv[3])
const bgImage=PNG.sync.read(fs.readFileSync('/tmp/bg'+side+'.png'))
const bg=new Uint32Array(bgImage.data.buffer,bgImage.data.byteOffset,w*h)
const g=game([id,id],1,60)
const quality=Number(process.env.DETAIL||52)
for(let i=0;i<150;i++){
 const t=i/30
 g.delay=(side?10:15)-t
 build(g,t,1/30,quality)
 const [n,m]=size()
 if(!i)console.error(n,'vertices',m/3,'triangles')
 assert(n<=40000&&m<=240000)
 if(process.env.CHECK&&![0,26,47,67,110,141].includes(i))continue
 raster(w,h,h/4.09,data,depth)
 // Match camera movement in the distant crowd, with a smaller travel than the fighter.
 const q=.99-.095*Math.sin(t*.59)**2
 for(let y=0,l=0;y<h;y++){
  const src=Math.floor(h*.5+(y-h*.5)*q)*w
  let x0=w*.5*(1-q)*(1+(side?-1:1)*.43)
  for(let x=0;x<w;x++,l++,x0+=q)if(!data[l])data[l]=bg[src+(x0|0)]
 }
 if(process.env.CHECK)fs.writeFileSync('/tmp/portrait'+side+'-'+i+'.png',PNG.sync.write({width:w,height:h,data:Buffer.from(data.buffer)}))
 else if(!process.stdout.write(Buffer.from(data.buffer.slice(0))))await once(process.stdout,'drain')
}
