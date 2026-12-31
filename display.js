import {init as localInit,draw as localDraw} from './render.js'
let worker,busy,watchdog,ring,effects,width,height,dpr,completed=0,work=0
let pending=null,lastFrame=0
const intervals=[]
function complete(ms){
 const now=performance.now()
 if(lastFrame)intervals.push(now-lastFrame)
 lastFrame=now;completed++;work+=ms
}
function resize(){
 width=ring.clientWidth;height=ring.clientHeight;dpr=devicePixelRatio||1
}
function fallback(){
 clearTimeout(watchdog)
 pending=null
 if(worker){
 worker.terminate();worker=null
 for(const old of [ring,effects])old.replaceWith(old.cloneNode(false))
 ring=document.getElementById('ring');effects=document.getElementById('fx')
 }
 resize()
 localInit(ring,effects,width,dpr)
}
export function init(el){
 ring=el;effects=document.getElementById('fx')
 resize()
 window.addEventListener('resize',resize)
 if(!window.Worker||!ring.transferControlToOffscreen||!window.createImageBitmap||!window.OffscreenCanvas)return fallback()
 // Transfer both canvases before creating a context so WebGL can run off-thread.
 try{
 worker=new Worker('worker.js')
 busy=true
 worker.onerror=fallback
 worker.onmessage=({data})=>{
 if(data==='fallback'){fallback();return}
 clearTimeout(watchdog)
 busy=false
 if(data!=='ready')complete(data)
 if(pending){
 const {game,time}=pending
 pending=null
 draw(game,time)
 }
 }
 const a=ring.transferControlToOffscreen(),b=effects.transferControlToOffscreen()
 worker.postMessage({ring:a,effects:b,width,height,dpr},[a,b])
 watchdog=setTimeout(fallback,3500)
 }catch{fallback()}
}
export function draw(game,time){
 if(!width||!height)resize()
 if(worker){
 // No backlog. When rendering lags, only the latest simulation state is used.
 if(busy){pending={game,time};return}
 busy=true
 worker.postMessage({game,time,width,height,dpr})
 }else{
 const start=performance.now()
 localDraw(game,time,width,height,dpr)
 complete(performance.now()-start)
 }
}
export function sample(reset=true){
 intervals.sort((a,b)=>a-b)
 const p95=intervals[Math.ceil(intervals.length*.95)-1]||0
 intervals.length=0
 if(reset){lastFrame=0;pending=null}
 const result={completed,work,p95,thread:!!worker}
 completed=0;work=0
 return result
}
