import {accelerator} from "./fast.js"
let fast
export async function enableFast(bytes){fast=await accelerator(bytes)}
// Shared dynamic triangle buffer for WebGL and the software fallback.
import * as T from 'three'
const cap=40000
export const xyz=new Float32Array(cap*3), rgb=new Float32Array(cap*3), uv=new Float32Array(cap*2), indices=new Uint16Array(cap*6)
let n=0,m=0,boundary=0
export function split(){boundary=m}
export function reset(){n=m=0}
export function size(){return [n,m]}
export function vertex(x,y,z,c,f,h=0,u=-1,v=0){
 let j=3*n
 xyz[j]=x;xyz[j+1]=y;xyz[j+2]=z
 rgb[j]=Math.min(1,((c>>16)*f+h)/255)
 rgb[j+1]=Math.min(1,(((c>>8)&255)*f+h)/255)
 rgb[j+2]=Math.min(1,((c&255)*f+h)/255)
 uv[2*n]=u;uv[2*n+1]=v
 return n++
}
export function quad(a,b,c,d){indices[m++]=a;indices[m++]=b;indices[m++]=c;indices[m++]=b;indices[m++]=d;indices[m++]=c}
let clothMap,clothPixels,cw,ch;
let el,r,ctx,zbuf,pixels,atlas,tw,th,geo,scene,cam,mat,tex
export function init(canvas){
 el=canvas
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false})
 if(gl){
 r=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true,premultipliedAlpha:false})
 scene=new T.Scene();cam=new T.OrthographicCamera(-5,5,2.5,-2.5,.1,40);cam.position.z=10
 geo=new T.BufferGeometry()
 for(const [k,src,w] of [['position',xyz,3],['tint',rgb,3],['uv',uv,2]])geo.setAttribute(k,new T.BufferAttribute(src,w).setUsage(T.DynamicDrawUsage))
 geo.setIndex(new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage))
 mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{sheet:{value:null},detail:{value:null}},vertexShader:`
 varying vec3 tone; varying vec2 coord; attribute vec3 tint;
 void main(){tone=tint;coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 tone;varying vec2 coord;uniform sampler2D sheet;uniform sampler2D detail;
 void main(){vec3 color=tone;if(coord.x>1.5){vec3 d=texture2D(detail,coord-vec2(2.,0.)).rgb; color=coord.y<.25?tone*(.44+1.02*d.r):tone*(.11+1.24*d);}else if(coord.x>=0.){vec4 p=texture2D(sheet,coord);if(p.a<.46)discard;color=p.rgb;}
 gl_FragColor=vec4(color,1.);}`})
 let mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;scene.add(mesh)
 }else {ctx=el.getContext('2d');fetch('paint.wasm').then(resp=>resp.arrayBuffer()).then(enableFast).catch(()=>{})}
 const buffer=(w,h)=>typeof document==='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas')
 function loadImage(path,fn){
 if(typeof document==='undefined'){
 fetch(path).then(res=>res.blob()).then(blob=>createImageBitmap(blob)).then(fn).catch(()=>postMessage('fallback'))
 }else{const img=new Image();img.onload=()=>fn(img);img.src=path}
 }
 loadImage('heads.webp',img=>{
 tw=th=512
 const c=buffer(tw,th);c.width=tw;c.height=th
 const a=c.getContext('2d');a.imageSmoothingQuality='high';a.drawImage(img,0,0,tw,th)
 setPixels(new Uint32Array(a.getImageData(0,0,tw,th).data.buffer),tw,th)
 if(r){tex=new T.Texture(img);tex.flipY=false;tex.needsUpdate=true;mat.uniforms.sheet.value=tex}

 if(!r)img.close?.()
 })
 loadImage('kit.webp',details=>{
 cw=details.width;ch=details.height
 if(r){clothMap=new T.Texture(details);clothMap.flipY=false;clothMap.needsUpdate=true;mat.uniforms.detail.value=clothMap}
 else{cw=ch=448;const c=buffer(cw,ch);c.width=cw;c.height=ch
 const a=c.getContext('2d');a.imageSmoothingQuality="high";a.drawImage(details,0,0,cw,ch);clothPixels=new Uint32Array(a.getImageData(0,0,cw,ch).data.buffer)}
 if(!r)details.close?.()
 })
}
export function ready(){return !!(atlas||tex)}
export function gpu(){return !!r}
export function hasKit(){return !!(clothMap||clothPixels)}
export function setKit(bytes,w,h){clothPixels=bytes;cw=w;ch=h}
const projected=new Float32Array(cap*2)
export function raster(w,h,s,data,depth){
 if(fast?.(w,h,s,n,m,boundary,xyz,rgb,uv,indices,atlas,tw,th,clothPixels,cw,ch,data))return
 depth.fill(-1e6);data.fill(0)
 for(let i=0;i<n;i++){projected[i*2]=w*.5+xyz[3*i]*s;projected[i*2+1]=h*.5-xyz[3*i+1]*s}
 for(let j=0;j<m;j+=3){
 const a=indices[j],b=indices[j+1],c=indices[j+2],A=3*a,B=3*b,C=3*c
 const x=projected[2*a],y=projected[2*a+1],x1=projected[2*b],y1=projected[2*b+1],x2=projected[2*c],y2=projected[2*c+1]
 const dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y,det=dx*ey-dy*ex
 if(Math.abs(det)<.001)continue
 const portrait=uv[2*a]>=0&&uv[2*a]<1.5
 if(!portrait&&(j<boundary?det>0:det<0))continue
 const lx=Math.max(0,Math.ceil(Math.min(x,x1,x2))),rx=Math.min(w-1,Math.max(x,x1,x2))
 const ly=Math.max(0,Math.ceil(Math.min(y,y1,y2))),ry=Math.min(h-1,Math.max(y,y1,y2))
 const u=ey/det,v=-dy/det,texture=uv[2*a]>=0
 for(let row=ly;row<=ry;row++){
 let f=(lx-x)*u-(row-y)*ex/det,g=(lx-x)*v+(row-y)*dx/det
 for(let col=lx;col<=rx;col++,f+=u,g+=v){
 let t=1-f-g
 if(f<-.0001||g<-.0001||t<-.0001)continue
 let at=row*w+col,z=xyz[A+2]*t+xyz[B+2]*f+xyz[C+2]*g
 if(z<depth[at])continue
 if(uv[2*a]>1.5){
 const px=((uv[2*a]*t+uv[2*b]*f+uv[2*c]*g-2)*cw)|0,py=((uv[2*a+1]*t+uv[2*b+1]*f+uv[2*c+1]*g)*ch)|0
 const src=clothPixels[py*cw+px]
 const skin=uv[2*a+1]<.25, mult=112+1.02*(src&255)
 const red=(rgb[A]*t+rgb[B]*f+rgb[C]*g)*(skin?mult:28+1.24*(src&255))
 const green=(rgb[A+1]*t+rgb[B+1]*f+rgb[C+1]*g)*(skin?mult:28+1.24*((src>>8)&255))
 const blue=(rgb[A+2]*t+rgb[B+2]*f+rgb[C+2]*g)*(skin?mult:28+1.24*((src>>16)&255))
 data[at]=0xff000000|Math.min(red,255)|(Math.min(green,255)<<8)|(Math.min(blue,255)<<16)
 }else if(texture){
 let tx=(uv[2*a]*t+uv[2*b]*f+uv[2*c]*g)*tw|0,ty=(uv[2*a+1]*t+uv[2*b+1]*f+uv[2*c+1]*g)*th|0
 let pixel=atlas[ty*tw+tx];if((pixel>>>24)<118)continue;data[at]=pixel
 }else data[at]=0xff000000|((rgb[A]*t+rgb[B]*f+rgb[C]*g)*255)|(((rgb[A+1]*t+rgb[B+1]*f+rgb[C+1]*g)*255)<<8)|(((rgb[A+2]*t+rgb[B+2]*f+rgb[C+2]*g)*255)<<16)
 depth[at]=z
 }
 }
 }
}
let topology=-1,raw
export function render(w,h,scale){
 if(!r&&!pixels||el.width!==w||el.height!==h){
 if(r)r.setSize(w,h,false)
 else{el.width=w;el.height=h;pixels=ctx.createImageData(w,h);raw=new Uint32Array(pixels.data.buffer);zbuf=new Float32Array(w*h)}
 }
 if(r){
 cam.right=w/scale/2;cam.left=-cam.right;cam.top=h/scale/2;cam.bottom=-cam.top;cam.updateProjectionMatrix()
 // At a fixed detail level, poses only change positions, colours and texture coordinates.
 for(const key in geo.attributes){
 const a=geo.attributes[key]
 a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true
 }
 if(topology!==m){
 geo.index.clearUpdateRanges();geo.index.addUpdateRange(0,m);geo.index.needsUpdate=true
 topology=m
 }
 geo.setDrawRange(0,m);r.render(scene,cam)
 }else{raster(w,h,scale,raw,zbuf);ctx.putImageData(pixels,0,0)}
}
// Derive cranial cross sections from the alpha silhouette of each portrait.
export const skulls=[]
export function setPixels(bytes,width,height){
 atlas=bytes;tw=width;th=height
 for(let k=0;k<16;k++){
 const outline=[],x0=Math.floor((k%4)*width/4),y0=Math.floor((k>>2)*height/4),w=Math.floor(width/4),h=Math.floor(height/4)
 for(let y=1;y<h-1;y++){
 let left=w,right=0
 for(let x=1;x<w-1;x++)if((bytes[(y0+y)*width+x+x0]>>>24)>159){left=Math.min(x,left);right=x}
 if(right-left>w*.11)outline.push([left/w,right/w,y/h])
 }
 if(outline.length<12)continue
 skulls[k]=Array.from({length:49},(_,row)=>outline[Math.round((outline.length-1)*row/48)])
 }
}
