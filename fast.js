export async function accelerator(bytes){
 const {instance}=await WebAssembly.instantiate(bytes)
 const {memory,paint}=instance.exports
 const xyz=new Float32Array(memory.buffer,65536,120000),rgb=new Float32Array(memory.buffer,600000,120000),uv=new Float32Array(memory.buffer,1100000,80000),idx=new Uint16Array(memory.buffer,1450000,240000)
 let face,kit
 return function(w,h,s,n,m,boundary,positions,colors,tex,indices,atlas,tw,th,cloth,cw,ch,out){
 if(w*h>1000000||!atlas||!cloth||atlas.length>1660000||cloth.length>1690000)return false
 if(face!==atlas){new Uint32Array(memory.buffer,2300000,atlas.length).set(atlas);face=atlas}
 if(kit!==cloth){new Uint32Array(memory.buffer,9000000,cloth.length).set(cloth);kit=cloth}
 xyz.set(positions.subarray(0,n*3));rgb.set(colors.subarray(0,n*3));uv.set(tex.subarray(0,n*2));idx.set(indices.subarray(0,m))
 paint(w,h,s,n,m,boundary,tw,th,cw,ch)
 out.set(new Uint32Array(memory.buffer,15800000,w*h))
 return true
 }
}
