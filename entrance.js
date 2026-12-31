// Host and guest use the same clock for narration, camera and simulation.
export const showLength=16,countdown=showLength+2
export const shotAt=d=>d>15?3:d>10?0:d>5?1:d>2?2:-1
export function entrance(g){
 const stage=shotAt(g.delay),hero=stage===0||stage===1?stage:-1
 const time=countdown-g.delay
 return {stage,hero,time,beat:time-(hero===0?3:8)}
}
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
export function camera(stage,beat,time){
 if(stage===3)return [.86+.14*ease(time/3),0]
 if(stage===2)return [1+.18*(1-ease((time-13)/2.85)),0]
 if(stage<0)return [1,0]
 const drive=ease(beat/1.6),recover=ease((beat-2.45)/2.45)
 // Negative space on the outside of each corner for the fighter's title.
 const drift=.34*drive-.23*recover
 return stage===0?[1.03+.43*drive+.21*recover,-.19+drift]:[1.82-.57*drive+.52*recover,.18-drift]
}
export function warmup(b,hero,t){
 const style=b.id%4
 const offset=[0,-.09,.055,-.045][style]+.038*Math.floor(b.id/4)
 const second=t>=2.03+offset
 const p=(t-offset-(second?2.03:1.35))/(second?.61:.49)
 const a=p>=0&&p<1?(second?[1,0,2,3][style]:0):-1
 const slip=(hero===1||style===2)&&t>.55&&t<1.17?.34*(1-(t-.55)/.62):0
 const salute=ease((t-2.73)/.8)*(1-ease((t-4.04)/.8))
 const stride=.39*ease(t/1.12)-.39+.09*ease((t-1.22)/.31)-.09*ease((t-2.56)/.58)
 return {...b,x:b.x+(hero?-1:1)*stride,guard:t<.42||t>4.57,a,p:a<0?0:p,dodge:slip,
  salute:hero?0:salute,nod:hero?salute*(.88+.12*Math.cos((t-3.48)*10)):0,ritual:.6*Math.sin(Math.PI*ease((t-2.65)/2.18))*(hero?-1:1)}
}
