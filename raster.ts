// Offsets shared with fast.js, in bytes. No per-frame allocations.
const XYZ=65536, RGB=600000, UV=1100000, IDX=1450000, SCREEN=1950000
const FACE=2300000, KIT=9000000, IMAGE=15800000, Z=20000000
@inline function f(p:i32,i:i32):f32{return load<f32>(p+i*4)}
@inline function color(i:i32,j:i32,k:i32,t:f32,b:f32,c:f32,level:f32):i32{
 return i32(min<f32>(255,(f(RGB,i)*t+f(RGB,j)*b+f(RGB,k)*c)*level))
}
export function paint(w:i32,h:i32,s:f32,n:i32,m:i32,boundary:i32,tw:i32,th:i32,cw:i32,ch:i32):void{
 memory.fill(IMAGE,0,w*h*4)
 memory.fill(Z,0,w*h*4)
 for(let i=0;i<n;i++){
  store<f32>(SCREEN+i*8,f32(w)*.5+f(XYZ,i*3)*s)
  store<f32>(SCREEN+i*8+4,f32(h)*.5-f(XYZ,i*3+1)*s)
 }
 for(let j=0;j<m;j+=3){
  const a=i32(load<u16>(IDX+2*j)),b=i32(load<u16>(IDX+2*j+2)),c=i32(load<u16>(IDX+2*j+4))
  const A=a*3,B=b*3,C=c*3
  const x=f(SCREEN,2*a),y=f(SCREEN,2*a+1),x1=f(SCREEN,2*b),y1=f(SCREEN,2*b+1),x2=f(SCREEN,2*c),y2=f(SCREEN,2*c+1)
  const dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y,det=dx*ey-dy*ex
  const u0=f(UV,2*a),v0=f(UV,2*a+1),portrait=u0>=0&&u0<1.5
  if(abs(det)<.001||(!portrait&&(j<boundary?det>0:det<0)))continue
  const left=max(0,i32(ceil(min(x,min(x1,x2))))),right=min(w-1,i32(max(x,max(x1,x2))))
  const top=max(0,i32(ceil(min(y,min(y1,y2))))),bottom=min(h-1,i32(max(y,max(y1,y2))))
  const fu=ey/det,gu=-dy/det,fv=-ex/det,gv=dx/det
  for(let row=top;row<=bottom;row++){
   let p=(f32(left)-x)*fu+(f32(row)-y)*fv,q=(f32(left)-x)*gu+(f32(row)-y)*gv
   for(let col=left;col<=right;col++,p+=fu,q+=gu){
    const t:f32=1-p-q
    if(p<-.0001||q<-.0001||t<-.0001)continue
    const k=(row*w+col)*4,z:f32=4+f(XYZ,A+2)*t+f(XYZ,B+2)*p+f(XYZ,C+2)*q
    if(z<load<f32>(Z+k))continue
    const u=u0*t+f(UV,2*b)*p+f(UV,2*c)*q,v=v0*t+f(UV,2*b+1)*p+f(UV,2*c+1)*q
    let px:i32
    if(portrait){
     px=load<i32>(FACE+4*(i32(v*f32(th))*tw+i32(u*f32(tw))))
     if((px>>>24)<118)continue
    }else{
     let red:f32=255,green:f32=255,blue:f32=255
     if(u0>1.5){
      const src=load<i32>(KIT+4*(i32(v*f32(ch))*cw+i32((u-2)*f32(cw))))
      if(v0<.25){red=112+1.02*f32(src&255);green=red;blue=red}
      else{red=28+1.24*f32(src&255);green=28+1.24*f32((src>>8)&255);blue=28+1.24*f32((src>>16)&255)}
     }
     px=-16777216|color(A,B,C,t,p,q,red)|(color(A+1,B+1,C+1,t,p,q,green)<<8)|(color(A+2,B+2,C+2,t,p,q,blue)<<16)
    }
    store<i32>(IMAGE+k,px);store<f32>(Z+k,z)
   }
  }
 }
}
