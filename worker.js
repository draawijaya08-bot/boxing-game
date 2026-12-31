import {init,draw} from './render.js'
self.onmessage=({data})=>{
 const {ring,effects,width,height,dpr,game,time}=data
 if(ring){
 init(ring,effects,width,dpr)
 self.postMessage('ready')
 }else{
 const start=performance.now()
 draw(game,time,width,height,dpr)
 self.postMessage(performance.now()-start)
 }
}
