import {game,step} from './engine.mjs'
import assert from 'node:assert/strict'
const input=()=>({at:-1,move:0})
for(const n of [1,2,3,12]){
 const g=game([0,7],n,15)
 for(let i=0;i<20*n*60;i++) step(g,[input(),input()],1/60)
 assert(g.done);assert.equal(g.round,n);assert.deepEqual(g.w,[0,0])
}
const g=game([0,7],3,61)
for(let i=0;i<60*90&&!g.done;i++)step(g,[{at:i%26===0?1:-1,move:1},input()],1/60)
assert.deepEqual(g.w,[2,0]);assert(g.done)
console.log('Timers, draws, knockout and majority wins passed')
for (const sec of [10,60,90,600]){
 const m=game([2,15],2,sec)
 m.delay=0
 for(let j=0;j<60*(sec-1);j++)step(m,[input(),input()],1/60)
 assert(Math.abs(m.t-1)<.00001)
}
const duel=game([0,7],1,30)
duel.delay=0;duel.f[0].x=-.7;duel.f[1].x=.7
let count=0
for(const a of [0,1,2])for(let i=0;i<34;i++)step(duel,[{at:i?-1:a,move:0},input()],1/60,(_,s)=>{if(s)count++})
assert.equal(count,1)
console.log('Custom seconds and signature combo passed')
for(const hz of [30,60,90,120]){
 const g=game([0,7],1,60);g.delay=0
 g.f[0].x=-.8;g.f[1].x=.8
 const hits=[]
 for(let j=0;j<hz*1.6;j++)step(g,[{at:j<3?j:-1,move:0},input()],1/hz,(_,sig,block,a)=>hits.push(a))
 assert.deepEqual(hits,[0,1,2])
 const walk=game([0,7],1,60);walk.delay=0
 for(let j=0;j<hz;j++)step(walk,[{at:-1,move:.5},input()],1/hz)
 assert(walk.f[0].x>-.55&&walk.f[0].x<-.4)
}
console.log('Rapid combo and proportional movement passed')
import {countdown,shotAt,warmup} from './entrance.js'
for(const hz of [30,60,120]){
 const match=game([0,7],1,60);match.delay=countdown
 const stages=new Set()
 for(let j=0;j<countdown*hz;j++){
 stages.add(shotAt(match.delay))
 step(match,[input(),input()],1/hz)
 assert.equal(match.t,60)
 }
 assert.deepEqual([...stages],[3,0,1,2,-1])
 assert.equal(warmup(match.f[0],0,1.57).a,0)
 for(let id=0;id<16;id++)assert.equal(warmup({...match.f[1],id},1,2.3).a,[1,0,2,3][id%4])
}
console.log('Entrance shots, punches and clock passed')
import {keyFor,readiness,punches} from './controls.js'
import {camera} from './entrance.js'
assert.deepEqual(punches,['W','Q','E','R'])
assert.equal(keyFor('S'),' ')
for(const order of [['confirm','receive'],['receive','confirm']]){
 const gate=readiness(false)
 gate[order[0]]();gate[order[0]]();assert(!gate.ready)
 gate[order[1]]();assert(gate.ready)
}
const alone=readiness(true);assert(!alone.ready);alone.confirm();assert(alone.ready)
for(let i=0;i<960;i++){
 const t=i/60,stage=shotAt(countdown-t)
 const [scale,x]=camera(stage,t-(stage===0?3:8),t)
 assert(scale>=.8&&scale<2&&Math.abs(x)<.7)
}
console.log('Control mapping, AI, both readiness orders and camera passed')
assert.equal(shotAt(countdown-3.3),0)
assert.equal(shotAt(countdown-8.3),1)
assert.equal(shotAt(countdown-13.1),2)
assert.equal(shotAt(2),-1)
assert.equal(warmup(matchBody(),0,3.7).salute,1)
assert(warmup(matchBody(),1,3.7).nod>=.76)
assert(warmup(matchBody(),1,3.53).nod>warmup(matchBody(),1,3.7).nod)
function matchBody(){return {id:2,x:0}}
console.log('Announcer cues and both corner poses passed')
import {localRoom} from './local-room.js'
await new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>reject(Error('Room handshake timed out')),2500)
 const id=crypto.randomUUID()
 localRoom(id,true,host=>{
  host.on('data',data=>{
   assert.equal(data.pick,7)
   host.send({state:game([0,data.pick],3,60)})
  })
  host.on('close',()=>{clearTimeout(timer);resolve()})
 })
 localRoom(id,false,guest=>{
  guest.on('open',()=>guest.send({pick:7}))
  guest.on('data',({state})=>{assert.deepEqual(state.ids,[0,7]);guest.close()})
 })
})
console.log('Same-browser room connection, exchange and cleanup passed')
import {presentation} from './film.js'
let videos=[]
global.document={createElement(){return {currentTime:0,readyState:0,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},removeAttribute(){},load(){},remove(){this.removed=true}}}}
const show=presentation({before(v){videos.push(v)}})
show.load([0,7])
assert.deepEqual(videos.map(v=>v.src),['intros/0-0.mp4','intros/7-1.mp4'])
assert(!show.sync(0,15))
videos[0].readyState=4
assert(show.sync(0,14.9))
videos[1].readyState=4
assert(show.sync(1,10))
assert(videos[0].paused&&videos[0].hidden)
show.stop()
assert(videos[1].paused&&videos[1].hidden)
assert(!show.sync(1,8))
assert.equal(videos[1].currentTime,2)
assert(show.sync(1,7.94))
show.dispose()
assert(videos.every(v=>v.paused&&v.hidden&&v.removed))
console.log('Video selection, fallback, switching, pause, sync and cleanup passed')
