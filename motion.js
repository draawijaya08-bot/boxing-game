// All durations are in seconds. Foot anchors are fixed in ring coordinates until toe-off.
const {abs,exp,sin,PI,min,max}=Math
const clamp=x=>max(0,min(1,x))
const S=x=>(x=clamp(x),x*x*(3-2*x))
const mix=(a,b,x)=>a+(b-a)*x
const curves=[
 // load, release, reach, recovery, hip drive, shoulder yaw, dip, fist arc
 [.11,.085,.46,.88,.074,.092,.012,.006],
 [.17,.145,.46,.98,.184,.225,.075,.035],
 [.185,.16,.46,.99,.09,.28,.097,.13],
 [.206,.164,.46,.99,.106,.205,.151,-.19]
]
export function motion(){return {spine:0,follow:0,plant:0,brace:0,turn:0,transfer:0,arc:0,p:0,feet:[{},{}],cover:0,phase:0,sway:0,speed:0,drive:0,load:0,kind:-1,recoil:0}}
export function update(m,b,i,t,dt,gap,round){
 const d=i?-1:1,local=b.x*d
 if(m.round!==round||m.id!==b.id||abs(local-m.last)>1||dt>.23){
 Object.assign(m,motion(),{round,id:b.id,last:local,clock:i*1.81+b.id*.71,guardReset:0,balance:0,retract:0,trail:0})
 }
 dt=min(.08,max(0,dt))
 const vel=max(-2.1,min(2.1,(local-m.last)/max(.002,dt)))
 m.last=local
 m.speed+= (vel-m.speed)*(1-exp(-dt*19))
 m.cover+=((b.guard?1:0)-m.cover)*(1-exp(-dt*28))
 m.clock+=dt*(.94+.04*(b.id%4)+.2*(1-b.s/100))
 const evade=1-b.dodge/.34
 m.duck=S(evade/.39)*(1-S((evade-.48)/.52))
 m.slip=sin(2*PI*evade)*m.duck
 m.guardReset=(m.guardReset||0)*exp(-dt*21)
 if(b.a===-1&&m.kind>=0&&m.drive>.3)m.guardReset=m.drive
 m.breath=sin(m.clock*3.94)*.015+.007*sin(m.clock*2.2)
 m.feint=.5*(1+sin(m.clock*2.61))*sin(m.clock*6.17+.35)*(1-m.cover)*(1-m.turn)*(1-m.duck)
 m.sway=.026*m.feint+.029*sin(m.clock*5.65)+.021*sin(m.clock*3.33)+.036*m.speed+.046*m.slip
 m.roll=.017*m.feint+.019*sin(m.clock*5.65+.75)+.015*m.speed+.034*m.slip
 m.recoil=b.flash>0?sin(PI*S(1-b.flash/.18)**.65)*b.power:0
 if(b.a>=0){
 m.kind=b.a
 const [load,release,reach,recovery]=curves[b.a]
 m.load=S(b.p/load)*(1-S((b.p-load)/.23))
 const out=clamp((b.p-release)/(reach-release)),back=clamp((b.p-.485)/(recovery-.485))
 // Acceleration through the target, followed by a quick recoil and softer settle.
 m.drive=(out*out*(2.21-1.21*out))*(1-S(1-(1-back)**1.42))
 m.drive=clamp(m.drive)
 // Start the weight transfer before extending the arm.
 m.plant=S(b.p/.233)*(1-S((b.p-.50)/.50))
 m.transfer=S((b.p-.032)/.293)*(1-S((b.p-.456)/.544))
 m.turn=S((b.p-.095)/.302)*(1-S((b.p-.475)/.50))
 m.arc=sin(PI*S((b.p-.105)/.365))-.4*sin(PI*S((b.p-.49)/.456))
 m.p=b.p
 }else{
 const k=exp(-dt*31)
 m.plant*=k;m.transfer=(m.transfer||0)*k;m.turn=(m.turn||0)*k;m.load*=k;m.drive*=k;m.arc=(m.arc||0)*k
 if(m.drive+m.load<.002)m.kind=-1
 }
 const c=curves[max(0,m.kind)]
 m.twist=(m.kind===0||m.kind===2?1:-1)*c[5]*(m.turn-.42*m.load)
 m.hip=c[4]*m.transfer-.065*m.load
 m.dip=c[6]*(m.kind===3?S(b.p/.18)*(1-S((b.p-.19)/.25)):m.load)
 m.sweep=c[7]*m.arc
 m.pivot=(m.kind===1||m.kind===3?1:m.kind===0?.1:.29)*m.plant
 m.brace+=(m.cover*m.recoil-m.brace)*(1-exp(-dt*26))
 m.frontPivot=m.kind===2?.105*m.plant:.012*m.load
 m.counter=(m.kind===2?-.066:.038)*m.turn-.032*(m.retract||0)
 m.spring=.018*sin(2*m.clock*5.65-.62)*(1-m.drive)*(1-m.duck)
 m.retract=sin(PI*S((m.p-.48)/.5))*(m.kind>=0?1:0)
 m.bob=0;m.stride=0
 const frontDist=min(.855,gap/2-.352)
 const desired=[local-.919+.081*S(abs(m.speed)/.95)+.045*m.speed,local+frontDist+.039*m.speed]
 let free=!m.feet.some(f=>f.step)
 const backErr=abs(desired[0]-(m.feet[0].x??desired[0]))
 const frontErr=abs(desired[1]-(m.feet[1].x??desired[1]))
 const first=abs(frontErr-backErr)<.082?(m.speed>=0?1:0):Number(frontErr>backErr)
 for(let slot=0;slot<2;slot++){
 const j=slot===0?first:1-first
 const foot=m.feet[j],want=desired[j]
 foot.x??=want
 const error=want-foot.x
 if(free&&abs(error)>(abs(m.speed)>.35?.124:.065)){
 const travel=max(-.58,min(.58,error+m.speed*.125))
 foot.step={from:foot.x,to:foot.x+travel,u:0,duration:.093+.055*S(abs(travel)/.49),lift:.092*S(abs(travel)/.35)}
 free=false
 }
 if(foot.step){
 let q=foot.step
 q.u=min(1,q.u+dt/q.duration)
 // Shorten an airborne step when the boxer brakes or reverses.
 if(q.u<.62&&Math.sign(q.to-q.from)*vel<-.35){
 q.to+= (want-q.to)*(1-exp(-dt*13))*(1-S(q.u/.62))
 }
 const ease=q.u*q.u*q.u*(10+q.u*(-15+6*q.u))
 foot.x=mix(q.from,q.to,ease)
 foot.lift=sin(PI*q.u)**2*q.lift*(1.19-.38*q.u)
 foot.pitch=sin(2*PI*q.u)*foot.lift*.64*Math.sign(q.to-q.from)
 m.stride=(j?1:-1)*foot.lift
 m.bob=foot.lift*.29
 if(q.u===1)foot.step=null
 }else{foot.lift=0;foot.pitch=0}
 if(j)foot.x=min(foot.x,local+gap*.5-.352)
 foot.local=foot.x-local
 }
 const target=(m.feet[1].lift-m.feet[0].lift)*.94
 m.balance=(m.balance||0)+(target-(m.balance||0))*(1-exp(-dt*14))
 // The head settles after the rib cage on changes of direction.
 const lean=.026*m.speed+.052*m.slip-.034*m.load-.045*m.recoil-.34*m.balance
 m.spine+=(lean-m.spine)*(1-exp(-dt*18))
 m.follow+=(-.68*m.spine-.032*m.recoil+.012*sin(m.clock*3.94-.8)-m.follow)*(1-exp(-dt*12))
 return m
}
// Interpolate incoming snapshots in display time without changing combat clocks.
export function remoteFrame(previous,current,age){
 if(!previous||previous.round!==current.round||current.result)return current
 const u=clamp(age/.034)
 return {...current,f:current.f.map((b,i)=>{
 const a=previous.f[i],next={...b}
 for(const key of ['x','dodge','flash'])next[key]=mix(a[key],b[key],u)
 if(b.a===a.a&&b.p>=a.p)next.p=mix(a.p,b.p,u)
 return next
 })}
}
