// The fight clock is authoritative, including in a guest tab.
export const pathFor=(id,side)=>'intros/'+id+'-'+side+'.mp4'
export function presentation(ui){
 let films=[],current=-1,attempted=false
 function stop(){
  for(const video of films){video.pause();video.hidden=true}
  current=-1;attempted=false
 }
 function dispose(){
  stop()
  for(const video of films){video.removeAttribute('src');video.load();video.remove()}
  films=[]
 }
 function load(ids){
  dispose()
  films=ids.map((id,side)=>{
   const video=document.createElement('video')
   video.hidden=true;video.muted=true;video.playsInline=true
   video.disablePictureInPicture=true;video.preload='auto'
   video.className='film';video.src=pathFor(id,side)
   // Video can start between two animation frames on a busy device.
   video.onplaying=video.onseeked=()=>{
    if(films[current]===video&&!video.paused&&!video.seeking&&video.readyState>=2)video.hidden=false
   }
   video.onended=video.onwaiting=video.onerror=()=>{video.hidden=true}
   ui.before(video)
   return video
  })
 }
 function sync(stage,delay){
  if(stage!==current)stop()
  const video=films[stage]
  if(!video||video.error||video.ended){if(video)video.hidden=true;return false}
  current=stage
  const at=Math.min(4.96,Math.max(0,(stage?10:15)-delay))
  if(!attempted){
   attempted=true
   video.play().catch(()=>{video.hidden=true})
  }
  const drift=at-video.currentTime
  if(video.readyState>=2&&!video.seeking&&Math.abs(drift)>.22){
   video.currentTime=at
  }
  video.hidden=video.paused||video.seeking||video.readyState<2||Math.abs(drift)>.22
  return !video.hidden
 }
 return {load,sync,stop,dispose}
}
