import {sculptArm,subdivide} from './anatomy.js'
import {entrance,warmup,camera} from './entrance.js'
import {solve} from './joints.js'
import {motion,update} from './motion.js'
import {split,skulls,vertex,quad,hasKit,ready,gpu,render,reset,init as setup} from './mesh.js'
const {cos,sin,PI,min,max,hypot}=Math
const skins=[0x884b34,0xb67859,0x78432c,0xd79770,0x72391f,0xce8967,0xb57254,0xb56b47,0x80472d,0xcc8a65,0xb7785d,0x70391e,0xcc8665,0x79422f,0xb17351,0xc78660]
const smooth=x=>(x=max(0,min(x,1)),x*x*(3-2*x))
const mix=(a,b,f)=>a+(b-a)*f
const upper=[[0,.56],[.06,.93],[.17,1.1],[.31,1.06],[.52,.92],[.73,.96],[.9,.77],[1,.68]]
const lower=[[0,.83],[.14,1.02],[.28,1],[.5,.86],[.84,.63],[1,.68]]
const oval=[[0,.01],[.05,.46],[.16,.78],[.34,.96],[.56,1],[.75,.91],[.92,.57],[1,.01]]
const tube=[[0,.99],[.07,1],[.92,1],[1,.99]]
const legs=[[0,1.16],[.38,1.05],[.68,.91],[.9,.75],[1,.7]]
const calf=[[0,.88],[.1,.92],[.23,1.09],[.38,1],[.65,.7],[.9,.58],[1,.61]]
const boot=[[0,.92],[.14,1],[.27,.97],[.44,.82],[.68,.77],[.86,.93],[1,1]]
const mitt=[[0,.55],[.1,.72],[.25,.89],[.47,1.02],[.7,1],[.87,.84],[.96,.57],[1,.08]]
const trunk=[[0,.93],[.12,1],[.31,1.03],[.64,1.05],[.91,1.08],[.96,1.12],[1,1.11]]
const tor=[[0,.87],[.09,1.01],[.19,.984],[.28,.94],[.37,.955],[.48,1.02],[.55,1.12],[.63,1.17],[.71,1.22],[.76,1.255],[.81,1.24],[.87,1.17],[.94,.99],[1,.55]]
let headroom=0,orbit=0,orbitCos=1,orbitSin=0,zoom=1,focus=0,steps=16,center=0
const reduced=new WeakMap(),simplified=new Set([oval,upper,lower,tor,calf,legs,mitt,trunk,boot])
function lightProfile(profile){
 if(profile.length<6)return profile
 if(!reduced.has(profile))reduced.set(profile,profile.filter((p,i)=>i===0||i===profile.length-1||i%2===1))
 return reduced.get(profile)
}
// Horizontal sections follow the sole, arch, lacing and ankle as a single boot.
const shoe=[[0,-.11,.319,.093],[.035,-.138,.346,.117],[.061,-.139,.349,.119],[.095,-.139,.348,.117],[.126,-.129,.32,.113],[.147,-.13,.255,.109],[.185,-.123,.164,.105],[.213,-.118,.133,.099],[.255,-.113,.11,.098],[.314,-.117,.109,.106],[.383,-.13,.118,.113],[.402,-.129,.118,.116]]
const tables={}
function circle(N){
 if(!tables[N])tables[N]=Array.from({length:N},(_,j)=>[cos(j*2*PI/N),sin(j*2*PI/N)])
 return tables[N]
}
function fighter(b,i,time,fall,gap,motion){
 const dir=i?-1:1,k=b.id,skin=skins[k],cloth=i?0x20222b:0xb60919,white=0xeae4dc,black=0x24232a,glove=i?white:0xd00b1d
 const buildScale=[1.04,.94,.99,.96,1.06,.93,1.02,.975,.98,1.02,1.04,.98,1.03,.96,1.01,.97][k]
 const rise=smooth(fall/.74),angle=rise*1.53,cs=cos(angle),sn=sin(angle)
 const origin=b.x-center+dir*rise*1.02
 function point(x,y,z,color,light,luster,u,v){
 return vertex((origin+dir*((cs*x-sn*y)*orbitCos+orbitSin*z)-focus)*zoom,(y*cs+x*sn*.19+rise*.35-1.69)*zoom-max(0,zoom-1)*1.18-headroom,z*orbitCos-x*orbitSin,color,light,luster,u,v)
 }
 // Sweep tapered cross sections on the bone's orthonormal frame.
 function loft(A,B,r,profile,c,depth=1,finish=0,N=steps,material=-1){
 const tile=!hasKit()?-1:material>=0?material:profile===tor?(i?1:0):profile===upper?2:profile===lower||profile===calf||profile===legs?3:profile===boot?12+i:profile===mitt?8+i:profile===trunk?(A[2]<0?6+i:4+i):finish===2?6+i:finish===3?10+i:finish===4?14+i:finish===1?8+i:-1
 const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],L=hypot(dx,dy,dz)||.001,R=hypot(dx,dy)||.001
 const ax=dy/R,ay=-dx/R,bx=-dx/R*dz/L,by=-dy/R*dz/L,bz=R/L
 const ring=circle(N),samples=steps<=10&&simplified.has(profile)?lightProfile(profile):simplified.has(profile)?subdivide(profile,steps):profile
 const invL=1/L
 const torso=profile===tor
 for(let j=0;j<samples.length;j++){
 const [f,w]=samples[j],prev=samples[max(0,j-1)],next=samples[min(samples.length-1,j+1)]
 let slope=(prev[1]-next[1])*r/((next[0]-prev[0])*L),norm=1/Math.sqrt(1+slope*slope)
 // Rotate the rib cage around the spine with less rotation at the waist.
 const rib=torso?smooth((f-.15)/.72):0
 const theta=torso?(i?-1:1)*(.25+.83*twist+.7*roll)*rib:0
 const ct=cos(theta),st=sin(theta)
 const arc=torso?sin(PI*f)*(.03+.091*duck+.042*load+.034*motion.turn):0
 const offX=slope*dx*invL,offY=slope*dy*invL,offZ=slope*dz*invL
 for(let l=0;l<N;l++){
 const u=ring[l][0],v=ring[l][1],fold=finish===2?.036*sin(l*2.62+f*2)+.016*cos(l*3-f*4):0
 const rad=w*r*(torso?1+rib*breath*1.4:1)*(1+fold+(profile===tor?.039*sin(f*8+u*2+twist)+.057*u*max(0,1-Math.abs(f-.745)*8):0))
 const bow=profile===tor?-arc+.026*sin(PI*f*2):0
 const lateral=u*ct-v*depth*st,deep=v*depth*ct+u*st
 const normalX=u*ct-v*st,normalZ=v*ct+u*st
 let nx=(normalX*ax+v*bx+offX)*norm,ny=(normalX*ay+v*by+offY)*norm,nz=(normalZ*bz+offZ)*norm
 const key=.39*nx+.76*ny+.52*nz,spec=max(0,.26*nx+.54*ny+.80*nz)
 const rim=max(0,-.86*nx+.48*ny-.09*nz)
 const s2=spec*spec,s4=s2*s2,s8=s4*s4,r2=rim*rim
 let shine=(finish===1?s8*s8*128:s8*s4*72)+r2*r2*rim*130
 let light=.31+.69*max(0,key)+.17*max(0,nz)+fold*6
 let color=finish===2&&l===Math.floor(N*.25)&&profile===trunk?(i?white:0x25212a):c
 if(profile===tor){
 const lat=sin(PI*f)
 const ribs=sin(PI*min(1,f*1.57))
 light+=.084*lat*cos(16*f+u*3)+.068*cos(u*5)*lat+.063*ribs*cos(39*f+u*3+twist)
 }
 let U=-1,V=0
 if(tile>=0){
 const skinMap=tile<4
 let tx=.5+.47*u,ty=f
 if(tile===0){ty=1-f;tx=.26+.225*u+.045*twist}
 if(tile===1){ty=1-f;tx=.49-.418*u+.056*twist}
 if(tile===2){tx=.42+.20*u;ty=.105+.83*f}
 if(tile===3){tx=.565-.165*f+.145*u;ty=.068+.866*f}
 if(tile===8||tile===9){ty=1-f;tx=.47+.43*u}
 if(tile===10||tile===11)ty=1-f
 if(finish===4){tx=.07+.85*f;ty=.53+.42*u}
 U=2+(tile%4+.019+.962*tx)/4;V=((tile>>2)+.019+.962*ty)/4
 color=skinMap?skin:0xffffff
 light=skinMap?.27+.72*light:.31+.54*light
 shine*=skinMap?1.15:.39
 if(skinMap){
 const edge=1-Math.abs(nz)
 shine+=edge*edge*max(0,ny*.6-nx*.55+.12)*89
 light*=.95+.08*ny
 }
 }
 const id=point(A[0]+dx*f+bow+rad*(lateral*ax+deep*bx),A[1]+dy*f+rad*(lateral*ay+deep*by),A[2]+dz*f+rad*deep*bz,color,light,shine,U,V)
 if(j){let other=l===0?id+N-1:id-1;quad(id-N,other-N,id,other)}
 }
 }
 }
 function footwear(s,foot,lift,heel,knee){
 const N=max(12,steps),ring=circle(N)
 const angle=Math.asin(min(.65,heel/.46)),cc=cos(angle),ss=sin(angle)
 const toe=foot+.335
 const z=s*.245
 for(let j=0;j<shoe.length;j++){
 const [h,left,right,width]=shoe[j]
 const flex=smooth((h-.18)/.21)
 const top=mix(foot+.022+.34*heel,knee[0],.24)
 for(let k=0;k<N;k++){
 const u=ring[k][0],v=ring[k][1],x=mix(left,right,.5+.5*u)-.335
 const X=mix(toe+x*cc+h*ss,top+x+.335,flex)
 const Y=lift+.006+h*cc-x*ss
 const tile=14+i,U=.5+.47*u,V=1-h/.428
 const lit=.50+.23*v+.14*u+(j===5?.18:0)
 const mapped=hasKit()
 const id=point(X,Y,z+width*v*.94,j<=1?0x302e37:mapped?0xffffff:i?white:black,lit,j===2?24:3,mapped?2+(tile%4+.026+.945*U)*.25:-1,(3+.025+.92*V)*.25)
 if(j){const p=k?id-1:id+N-1;quad(id-N,p-N,id,p)}
 }
 }
 }
 function shorts(hipCenter,hem,s){
 const N=steps,ring=circle(N)
 const forward=s>0
 const tile=forward?4+i:6+i
 const slope=Math.atan2(hem[0]-hipCenter[0],hipCenter[1]-hem[1])
 for(let j=0;j<=9;j++){
 const f=j===9?1:min(j,7)/7*.943,fall=smooth(f),tilt=slope*(.35+.65*smooth(f*2.4))
 for(let k=0;k<N;k++){
 const u=ring[k][0],v=ring[k][1]
 const pleat=.012*sin(6.28*k*4/N+f*2.4)+.008*sin(k*2.17-f*3+motion.stride*4)
 const radius=.171+.052*f+.021*sin(f*PI)+pleat
 const x=mix(hipCenter[0]+s*.011,hem[0],f)+u*radius*cos(tilt)
 const y=mix(hipCenter[1]-.018,hem[1],f)+u*radius*sin(tilt)+.009*v*fall
 const z=mix(s*.139,hem[2],f)+v*(radius+.049)
 const light=.49+.15*v+.05*u+pleat*4+.075*cos(13*f+2*v)
 const trim=i&&j>=8
 const id=point(x,y,z,trim?white:hasKit()?0xffffff:cloth,trim?.75+.21*v:light,j===7?12:0,hasKit()&&!trim?2+(tile%4+.5+.473*u)*.25:-1,(1+.018+.964*f)*.25)
 if(j&&j!==8){const prev=k?id-1:id+N-1;quad(prev-N,id-N,prev,id)}
 }
 }
 }
 function ball(x,y,z,r,h,c,d=1,tile=-1){loft([x,y-h,z],[x,y+h,z],r,oval,c,d,0,steps,tile)}
 const {kind:a,load,drive,twist,recoil,breath,sway,roll}=motion
 const isHook=a===2,isUp=a===3,lead=a===0||isHook
 const duck=motion.duck,guard=motion.cover
 const buckle=sin(PI*rise)
 let hip=1.601+motion.spring-.33*buckle+motion.bob+breath+roll-duck*.295-motion.dip+drive*(isUp?.098:.017)-.07*recoil
 const hx=motion.hip+.52*sway-.055*recoil-.052*drive*(1-smooth((gap-1.6)/.52))-.71*motion.balance
 const bootPose=motion.feet.map(({local:foot,lift,pitch},j)=>{
 const heel=(j?motion.frontPivot:.035+motion.pivot*.138+.014*sin(motion.clock*5))+pitch
 const ankle=[foot+.022+.34*heel,.211+lift+.72*heel,j?.226:-.226]
 const offset=(j?1:-1)*(.124+.25*twist)
 // Keep the weight-bearing leg within reach before solving the knee.
 const dx=ankle[0]-hx-offset
 hip=min(hip,ankle[1]+.018+Math.sqrt(max(.7,1.654**2-dx*dx-.011)))
 return {foot,lift,heel,ankle,offset}
 })
 const chest=hx+motion.spine+.172+breath+sway+motion.turn*(isUp?.037:isHook?.079:.156)-.217*recoil+.198*duck-.032*load
 const sy=hip+.921+(1-buildScale)*.44-.172*duck-.038*drive+.014*sin(motion.clock*4.2)
 const ritual=b.ritual||0,salute=b.salute||0,nod=b.nod||0
 const headX=chest+motion.follow+.045*ritual+.161-.05*salute+motion.counter-.091*recoil+.3*sway+.024*guard,headY=sy+.343-.05*Math.abs(ritual)-.06*nod+.05*recoil-.104*duck-.048*guard-.04*motion.turn
 for(let s of [-1,1]){
 const {foot,lift,heel,ankle,offset}=bootPose[s===1?1:0]
 const pelvis=[hx+offset,hip-.018,s*.122]
 const [knee]=solve(pelvis,ankle,.827,.835,[1,.05,s*(s>0?.55:1.03)])
 loft(knee,ankle,.113,calf,skin)
 ball(...knee,.107,.116,skin,1,3)
 loft(pelvis.map((x,j)=>mix(x,knee[j],.48)),knee,.126,legs,skin)
 let hem=[mix(pelvis[0],knee[0],.74)+.1*motion.stride,mix(pelvis[1],knee[1],.74)+.12*motion.bob,mix(pelvis[2],knee[2],.74)]
 shorts(pelvis,hem,s)
 footwear(s,foot,lift,heel,knee)
 }
 const waist=[hx,hip,0],shoulders=[chest,sy+.08,0]
 loft(waist,shoulders,.239*buildScale,tor,skin,1.29)
 loft([chest-.043,sy-.055,0],[headX-.048,headY+.015,0],.128,[[0,1.63],[.15,1.45],[.29,1.21],[.45,1.03],[.65,.99],[1,1.06]],skin)
 loft([hx,hip-.379,0],[hx,hip-.028,0],.262,[[0,.48],[.13,.77],[.4,.99],[.78,1.05],[1,.97]],cloth,1.22,2)
 loft([hx,hip-.097,0],[hx,hip+.048,0],.282,[[0,1.04],[.11,1.08],[.2,1],[.8,1],[.9,1.04],[1,1]],i?white:black,1.17,3)
 if(ready()&&skulls[k]){
 const pitch=.114+.19*nod-.08*salute+duck*.32-.31*recoil+.049*drive+roll*.85
 const yaw=orbit*.35+twist*.42+roll*1.35
 const contour=skulls[k],N=max(14,steps+4),ring=circle(N)
 for(let j=0;j<contour.length;j+=steps<=10?2:1){
 const [left,right,row]=contour[j],radius=(right-left)*.5
 const vertical=.532*(.5-row)
 for(let l=0;l<N;l++){
 const u=ring[l][0],v=ring[l][1],col=left+radius*(1+u)
 let depth=.49*radius*v*(1-.23*max(0,u))
 const local=(col-.5)*.541,x=local*cos(yaw)+depth*sin(yaw)
 const id=point(headX+x*cos(pitch)+vertical*sin(pitch),headY+vertical*cos(pitch)-x*sin(pitch),depth*cos(yaw)-local*sin(yaw),skin,1,0,(k%4+col)/4,((k>>2)+row)/4)
 if(j){const prev=l?id-1:id+N-1;quad(id-N,prev-N,id,prev)}
 }
 }
 }else ball(headX,headY,0,.22,.27,skin)
 for(let s of [-1,1]){
 const sideZ=i?s:-s,front=s===1,attack=front===lead&&a>=0,extend=attack?drive:0
 const straight=!isHook&&!isUp
 const reach=straight?extend:0
 const reachRoom=smooth((gap-1.55)/.69)
 const shoulderAngle=.465-.14*salute+.09*nod+1.76*twist+.85*roll
 const shoulder=[chest+s*.306*sin(shoulderAngle)+reach*(reachRoom-.51)*.205,sy+.02*motion.sway+(front?.105*salute:0)+.023*guard+.078*extend-.073*s*twist+s*roll,sideZ*.306*cos(shoulderAngle)]
 const hookArc=attack&&isHook?motion.arc:0
 const march=min(gap-.54,[1.786,1.72,1.375,1.21][max(0,a)]+(k%4===3?.14:0))
 const cover=attack?0:motion.turn
 const handX=mix(mix(headX+(front?.062:-.011)*motion.feint+(front?min(.61,gap*.5-.395):.251)-guard*(front?.2:.066)-.08*load+s*roll ,headX+.203,cover),march,extend)-.124*hookArc+(attack&&isUp?.068*motion.arc:0)
 const handY=mix(headY+s*.025*motion.feint-(front?.256:.157)+cover*(front?.17:.085)+guard*.208-.06*motion.brace-(attack&&isUp?.324*load:0)+s*.029*sin(7*motion.clock+s),2.857-(isUp?.086:0),extend)+(attack?motion.sweep-.035*motion.retract:.055*drive)
 const target=[handX-.085*Math.abs(ritual),handY+(front?.092:-.064)*ritual,sideZ*(.286-.26*extend+.29*hookArc)+(front?.024:-.023)]
 // Salute from the lead shoulder. In the opposite corner bring gloves together.
 if(salute&&front){
 target[0]=mix(target[0],shoulder[0]+.17,salute)
 target[1]=mix(target[1],shoulder[1]+.94,salute)
 target[2]=mix(target[2],sideZ*.4,salute)
 }
 if(nod){
 target[0]=mix(target[0],chest+.48,nod)
 target[1]=mix(target[1],sy+.08,nod)
 target[2]=mix(target[2],sideZ*.145,nod)
 }
 const side=isHook?.98:isUp?.36:.245
 const [elbow,hand]=solve(shoulder,target,.491,.585,[-.29-.44*guard-.26*cover+(front?.45*salute:0),-1+extend*(isHook?.96:straight?.62:.04),sideZ*(.16-.08*guard+side*extend+reach*.51)])
 // Keep the knuckles in line with the target when the forearm turns into a punch.
 const fistTurn=extend*(isUp?.08:isHook?.38:.84)
 const knuckle=hand
 loft([chest-.035,sy-.039,0],shoulder,.123*buildScale,[[0,1.27],[.35,1.18],[.7,1.03],[1,.87]],skin)
 sculptArm(shoulder,elbow,hand,buildScale,circle(steps),point,quad,skin,steps)
 const ex=mix(hand[0]-elbow[0],.54,fistTurn),ey=mix(hand[1]-elbow[1],.036,fistTurn),ez=(hand[2]-elbow[2])*(1-fistTurn),d=hypot(ex,ey,ez)||1
 const along=t=>[knuckle[0]+t*ex/d,knuckle[1]+t*ey/d,knuckle[2]+t*ez/d]
 loft([mix(hand[0],elbow[0],.49),mix(hand[1],elbow[1],.49),mix(hand[2],elbow[2],.49)],along(-.104),.104,tube,glove,1,1)
 loft(along(-.167),along(-.139),.115,tube,i?black:white)
 loft(along(-.168),along(.201),.155,mitt,glove,1,1)
 ball(knuckle[0]-.054*ey/d-.039*ex/d,knuckle[1]+.054*ex/d-.039*ey/d,hand[2]+sideZ*.094,.077,.086,glove,1,8+i)
 }
 }
let canvas,fx,paint,ratio=1,avg=16,measure=0,last=0,work=0,good=0
const anim=[motion(),motion()]
export function init(el,effects,W,dpr){
 canvas=el;setup(el);fx=effects;paint=fx.getContext('2d')
 ratio=gpu()?Math.min(1.25,dpr):Math.min(1,700/W)
}
export function build(g,t,dt,detail=16){
 reset();steps=detail
 const {stage,hero,beat,time}=entrance(g)
 const solo=hero>=0,u=smooth(beat/5)
 const [scale,offset]=camera(stage,beat,time)
 orbit=solo?(hero?1:-1)*.26*cos(PI*u):0
 orbitCos=cos(orbit);orbitSin=sin(orbit)
 headroom=hero===0?.99*smooth((beat-2.62)/.83)*(1-smooth((beat-4.03)/.84)):0
 zoom=scale
 focus=offset+(solo?g.f[hero].x-center:0)
 for(let i=0;i<2;i++){
 if(i)split()
 if(solo&&i!==hero)continue
 const b=solo?warmup(g.f[i],hero,beat):g.f[i]
 const a=update(anim[i],b,i,t,dt,g.f[1].x-g.f[0].x,g.round)
 fighter(b,i,t,b.h?0:2-g.delay,g.f[1].x-g.f[0].x,a)
 }
}
export function draw(g,t,W,H,dpr){
 const begin=performance.now()
 let dt=t-last;last=t

 if(!W||!H)return
 if(dt>0){
 // Ignore long browser scheduling stalls when estimating graphics load.
 if(dt<.082)avg+=.07*(dt*1000-avg)
 if(++measure>=(work>15?6:15)){
 measure=0
 const floor=min(1,(gpu()?560:416)/W)
 const limit=gpu()?min(1.25,dpr):min(1,768/W)
 if(work>11.5||(avg>19.6&&(work>8.3||gpu()))){ratio=max(floor,ratio*(work>17?.76:.90));good=0}
 else if(avg<17.5&&work<8.1){if(++good>=5){ratio=min(limit,ratio*1.07);good=0}}
 else good=0
 }}
 const density=min(ratio,(gpu()?1760:768)/W),w=Math.round(W*density),h=Math.round(H*density)
 const mid=(g.f[1].x+g.f[0].x)*.5
 center+=(mid-center)*(g.delay>1.8&&!g.result?1:1-Math.exp(-dt*9))
 const span=g.f[1].x-g.f[0].x+3.38
 const s=min(h/4.09,w/max(6.53,span))

 build(g,t,min(.06,dt),gpu()?(ratio<.73?14:ratio<.96?18:work>8?20:26):w<600?10:w<800?12:16)
 if(fx.width!==w||fx.height!==h){fx.width=w;fx.height=h}
 paint.clearRect(0,0,w,h)
 for(let [idx,b] of g.f.entries()){
 if(g.delay>5&&g.delay<=15)continue
 if(b.h)for(const foot of anim[idx].feet){
 const x=w*.5+(b.x-center-focus+(idx?-1:1)*(foot.local+.08))*s*zoom,y=h*.5+(1.674*zoom+max(0,zoom-1)*1.18)*s
 paint.save();paint.translate(x,y);paint.scale(.34*s,.047*s)
 const contact=paint.createRadialGradient(0,0,.22,0,0,1)
 contact.addColorStop(0,'rgba(0,0,0,'+(.84-6*foot.lift)+')');contact.addColorStop(1,'#0000')
 paint.fillStyle=contact;paint.fillRect(-1,-1,2,2);paint.restore()
 }
 paint.save();paint.translate(w/2+(b.x-center-focus)*s*zoom,h/2+(1.68*zoom+max(0,zoom-1)*1.18)*s);paint.scale(1.26*s,.127*s)
 const shadow=paint.createRadialGradient(0,0,.14,0,0,1);shadow.addColorStop(0,'#000b');shadow.addColorStop(1,'#0000')
 paint.fillStyle=shadow;paint.fillRect(-1,-1,2,2);paint.restore()
 if(b.flash>0&&b.power>.5&&!g.result){
 const age=1-b.flash/.18,side=b===g.f[0]?-1:1
 paint.fillStyle='rgba(244,247,255,'+(.86*(1-age))+')'
 for(let j=0;j<15;j++){
 const seed=j*13.371,x=w/2+(b.x-center+side*(-.16+(.31+.25*sin(seed))*age))*s
 const y=h/2-(1.32+age*(.35+.27*cos(seed*1.81))-.19*age*age)*s
 paint.fillRect(x,y,max(1,s*.01),max(1,s*.007))
 }
 }
 }
 render(w,h,s)
 work+=.1*(performance.now()-begin-work)
}
