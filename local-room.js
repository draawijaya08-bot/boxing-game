// A pair of tabs on one origin can communicate without ICE/NAT traversal.
// Each new room gets a unique channel after the discovery handshake.
export function localRoom(id,host,accept){
 const discovery=new BroadcastChannel('boxing-discovery-'+id)
 const ticket=crypto.randomUUID()
 let closed=false
 function close(){closed=true;discovery.close()}
 function pair(key){
  close()
  const pipe=new BroadcastChannel('boxing-match-'+key)
  const listeners={}
  const link={
   open:true,
   on(event,fn){listeners[event]=fn},
   send(data){if(link.open)pipe.postMessage({data})},
   close(){if(!link.open)return;link.open=false;pipe.postMessage({bye:true});pipe.close()}
  }
  pipe.onmessage=({data})=>{
   if(data.bye){link.open=false;pipe.close();listeners.close?.()}
   else listeners.data?.(data.data)
  }
  pipe.onmessageerror=()=>listeners.error?.()
  accept(link)
  queueMicrotask(()=>listeners.open?.())
 }
 discovery.onmessage=({data})=>{
  if(closed)return
  if(host&&data?.join){
   const key=crypto.randomUUID()
   discovery.postMessage({ticket:data.join,key})
   pair(key)
  }else if(!host&&data?.ticket===ticket&&data.key)pair(data.key)
 }
 if(!host)discovery.postMessage({join:ticket})
 return close
}
