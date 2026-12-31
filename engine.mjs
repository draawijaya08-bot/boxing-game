import {punches} from './controls.js'
export const names='Iron Bishop|Kaito Jin|Dante Cruz|Luca Stone|Viktor Kane|Leo Santos|Arthur Hayes|Marcus King|Andre West|Rico Silva|Jonas Wilder|Malik Reed|Erik Frost|Adrian Gold|Diego Vega|Ken Park'.toUpperCase().split('|')
export const moves=['JAB','CROSS','HOOK','UPPER'], codes=punches
export const combos=[[0,1,2],[0,0,1],[1,2,3],[0,2,1],[2,1,2],[0,1,0],[1,0,3],[0,0,2],[3,2,1],[2,0,1],[0,3,2],[1,2,0],[1,0,2],[0,1,3],[2,3,1],[3,1,2]]
export const styles=['Pressure','Speed','Counter','Out-boxer']
export function fresh(g){
 g.t=g.sec;g.delay=2;g.result='';g.f=g.ids.map((id,i)=>({id,x:i?1.35:-1.35,h:100,s:100,a:-1,p:0,stun:0,dodge:0,cd:0,guard:false,chain:[],since:9,walk:0,vx:0,push:0,buffer:-1,exp:0,flash:0,hold:0,power:0}))
}
export function game(ids,n,sec){let g={ids,n,sec,round:1,w:[0,0],done:false};fresh(g);return g}
export function step(g,inputs,dt,hit=()=>{}){
 if(g.done)return
 if(g.delay>0){g.delay-=dt;if(g.delay<=0&&g.result){if(g.round===g.n||Math.max(...g.w)>g.n/2)g.done=true;else{g.round++;fresh(g)}}return}
 g.t=Math.max(0,g.t-dt)
 const f=g.f
 for(let i=0;i<2;i++){
 const b=f[i],m=inputs[i],d=i?-1:1,style=b.id%4
 b.since+=dt;if(b.since>1.1)b.chain=[]
 for(let k of ['cd','dodge','stun','flash','hold'])b[k]=Math.max(0,b[k]-dt)
 b.guard=false;b.walk=0
 const mobile=b.a<0&&!b.stun&&!b.dodge&&!m.dodge&&m.at<0
 const desired=mobile?m.move*(m.guard?.7:1.85)*(style===3?1.13:1):0
 b.vx+=(desired-b.vx)*(1-Math.exp(-dt*(mobile&&desired!==0?(desired*b.vx<0?56:34):44)))
 const travel=b.push*(1-Math.exp(-dt*31))
 b.push-=travel
 b.x=Math.max(-3.4,Math.min(3.4,b.x+b.vx*dt+travel))
 if(b.a>=0&&!b.hold){b.p+=dt/([.32,.41,.46,.5][b.a]*(style===1?.86:1))
 if(b.p>=1){b.a=-1;b.p=0}}
 b.queue??=[]
 if(m.at>=0){if(b.queue.length<2)b.queue.push(m.at);m.at=-1}
 if(m.guard||b.stun||m.dodge)b.queue.length=0
 b.buffer=b.queue[0]
 if(b.stun||b.a>=0||b.dodge)continue
 if(m.dodge&&b.cd<=0&&b.s>=14){b.dodge=.34;b.cd=.86;b.s-=14;continue}
 b.guard=m.guard&&b.s>2
 if(!b.guard&&b.queue.length&&b.s>=[7,11,13,15][b.buffer]){
 b.a=b.queue.shift();b.s-=[7,11,13,15][b.a];b.struck=false;continue}
 if(!b.guard)b.queue.length=0
 b.walk=m.move

 b.s=Math.min(100,b.s+dt*(b.guard?7:23))
 }
 let gap=f[1].x-f[0].x
 if(gap<1.56){let center=Math.max(-2.62,Math.min(2.62,(f[0].x+f[1].x)/2));f[0].x=center-.78;f[1].x=center+.78}
 for(let i=0;i<2;i++){
 let b=f[i],o=f[1-i],a=b.a
 if(a<0||b.p<.46||b.struck)continue
 b.struck=true
 if(o.x*(i?-1:1)-b.x*(i?-1:1)>[2.29,2.19,1.8,1.66][a]+(b.id%4===3?.14:0)||o.dodge&&a!==3){b.chain=[];continue}
 b.since=0;b.chain.push(a);b.chain=b.chain.slice(-3)
 let sig=b.chain.join()==combos[b.id].join()
 let dmg=([6,10,12,15][a]+(sig?9:0))*(b.id%4===0?1.12:b.id%4===2&&o.a>=0?1.3:1)
 if(o.guard){dmg*=.15;o.s=Math.max(0,o.s-15);b.chain=[]}
 else{o.stun=.12;o.flash=.18;o.power=sig?1.16:[.44,.78,.92,1][a];if(o.a>=0&&o.p<.37)o.a=-1}
 o.h=Math.max(0,o.h-dmg);o.push+=(i?-1:1)*(o.guard?.035:sig?.245:[.059,.092,.105,.109][a])
 b.hold=o.guard?.016:sig?.066:[.021,.034,.045,.05][a];b.p=.46;hit(1-i,sig,o.guard,a)
 }
 if(!g.t||f.some(b=>!b.h)){
 let w=Math.sign(f[0].h-f[1].h)
 if(w)g.w[w>0?0:1]++
 g.result=(!g.t?'TIME':'KO')+' • '+(w?names[f[w>0?0:1].id]:'SERI');g.delay=2
 }
}

// Keep contact, recovery and stamina independent of display refresh.
export function advance(g,inputs,elapsed,hit,before){
 const tick=1/120
 g.carry=(g.carry||0)+elapsed
 while(g.carry+1e-10>=tick&&!g.done){
  before?.(tick)
  step(g,inputs,tick,hit)
  g.carry-=tick
 }
}
