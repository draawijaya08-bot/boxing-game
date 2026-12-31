import {game,advance} from './engine.mjs'
import {motion,update,remoteFrame} from './motion.js'
import assert from 'node:assert/strict'
let baseline
for(const rate of [30,60,120]){
 const g=game([0,7],3,60),m=motion(),hits=[]
 const input=[{at:-1,move:1},{at:-1,move:0}]
 g.delay=0
 for(let frame=0;frame<rate*5;frame++){
 const t=frame/rate
 input[0].move=t<.6?1:t>=3?-1:0
 if(t===1||t===1.5||t===2||t===2.5)input[0].at=(t-1)*2
 advance(g,input,1/rate,(i,s,b,a)=>hits.push(a))
 update(m,g.f[0],0,t,1/rate,g.f[1].x-g.f[0].x,g.round)
 assert(m.feet.every(f=>Math.abs(f.local)<1.48&&f.lift>=0))
 assert(m.feet.filter(f=>f.lift>.001).length<=1)
 }
 const result=[hits,g.f[1].h,g.t,g.f[0].x]
 if(baseline)assert.deepEqual(result,baseline)
 baseline=result
 assert(hits.length>=2)
 console.log(rate,'Hz simulation',result)
}
const a=game([0,7],3,60),b=structuredClone(a)
b.f[0].x+=.5
assert.equal(remoteFrame(a,b,.017).f[0].x,a.f[0].x+.25)
import {solve} from './joints.js'
for(const [u,v] of [[.466,.565],[.827,.835]]){
 for(let j=0;j<200;j++){
 const from=[.02,.51,.04],target=[Math.sin(j*.1),Math.cos(j*.1),.32]
 const [joint,end]=solve(from,target,u,v,[.35,-1,.36])
 const length=(a,b)=>Math.hypot(...a.map((q,k)=>q-b[k]))
 assert(Math.abs(length(from,joint)-u)<1e-6)
 assert(Math.abs(length(joint,end)-v)<1e-6)
 }
}
console.log('400 two-link poses passed')
for (const rate of [30,60,90,120]){
 const state=game([0,7],1,45),body=motion()
 state.delay=0
 let swaps=0,last=-1
 for(let frame=0;frame<6*rate;frame++){
  const dir=Math.floor(frame/rate)%2===0?-1:1
  advance(state,[{move:dir,at:-1},{move:0,at:-1}],1/rate)
  update(body,state.f[0],0,frame/rate,1/rate,state.f[1].x-state.f[0].x,1)
  const moving=body.feet.findIndex(f=>f.lift>.001)
  if(moving!==-1&&moving!==last){swaps++;last=moving}
  assert(body.feet.filter(f=>f.lift>.001).length<=1)
  assert(body.feet.every(f=>Number.isFinite(f.pitch)&&Math.abs(f.local)<1.52))
  assert(body.feet[0].x<body.feet[1].x)
 }
 assert(swaps>=12)
 console.log(rate,'Hz direction changes and foot placement passed')
}
for(const rate of [30,60,90,120]){
 for(let a=0;a<4;a++){
 const body=motion(),b=game([0,7],1,60).f[0]
 b.a=a
 const peaks={}
 for(let j=0;j<=rate;j++){
 b.p=j/rate
 update(body,b,0,j/rate,1/rate,2.32,1)
 for(const key of ['plant','transfer','turn','drive']){
 assert(Number.isFinite(body[key]))
 if(body[key]>.99)peaks[key]??=j
 }
 }
 assert(peaks.plant<peaks.transfer&&peaks.transfer<peaks.turn&&peaks.turn<peaks.drive)
 assert(body.drive<.001&&body.pivot<.001)
 }
}
console.log('All four punches: foot, pelvis, shoulder, extension, recovery passed')
