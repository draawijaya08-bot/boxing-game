// Continuous muscle cross sections. Smooth radius and normal at every control ring.
const cache=new WeakMap()
export function subdivide(profile,detail){
 const count=detail>=60?4:detail>=32?3:detail>=20?2:1
 if(count===1)return profile
 if(!cache.has(profile))cache.set(profile,[])
 const levels=cache.get(profile)
 if(levels[count])return levels[count]
 const out=[]
 const slopes=profile.map(([x,y],i)=>{
  const a=profile[i-1],b=profile[i+1]
  if(!a)return (b[1]-y)/(b[0]-x)
  if(!b)return (y-a[1])/(x-a[0])
  const u=(y-a[1])/(x-a[0]),v=(b[1]-y)/(b[0]-x)
  return u*v<=0?0:2*u*v/(u+v)
 })
 for(let i=1;i<profile.length;i++){
  const [x,y]=profile[i-1], [end,next]=profile[i],dx=end-x
  for(let j=0;j<count;j++){
   const t=j/count,q=1-t
   out.push([x+dx*t,y+(next-y)*t*t*(3-2*t)+dx*q*t*(q*slopes[i-1]-t*slopes[i])])
  }
 }
 out.push(profile.at(-1))
 return levels[count]=out
}
const armShape=[[-.167,.002],[-.15,.067],[-.114,.118],[-.055,.151],[.011,.162],[.065,.157],[.138,.137],[.205,.126],[.28,.123],[.36,.107],[.415,.093],[.485,.086],[.54,.089],[.622,.106],[.695,.101],[.765,.089],[.86,.072],[.955,.068],[1.05,.058]]
const unit=(x,y,z)=>{const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]}
const cross=(a,b)=>unit(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
const dir=(a,b)=>unit(b[0]-a[0],b[1]-a[1],b[2]-a[2])
const {max,min,sin,cos,PI}=Math
export function sculptArm(root,joint,wrist,scale,ring,point,quad,skin,detail){
 const a=dir(root,joint),b=dir(joint,wrist),axis=cross(a,b)
 const mid=.491,span=.138,N=ring.length
 const shape=subdivide(armShape,detail)
 for(let j=0;j<shape.length;j++){
  const [p,r]=shape[j],prev=shape[max(0,j-1)],next=shape[min(shape.length-1,j+1)]
  const slope=scale*(prev[1]-next[1])/(next[0]-prev[0]),inv=1/Math.sqrt(1+slope*slope)
  const f=max(0,min(1,(p-mid+span)/(2*span))),q=1-f
  const t=unit(q*a[0]+f*b[0],q*a[1]+f*b[1],q*a[2]+f*b[2]),across=cross(axis,t)
  // Follow the humerus, rounding the elbow into the forearm with a tangent-continuous bend.
  const da=min(0,p-mid+span)-span*q*q,db=max(0,p-mid-span)+span*f*f
  const x=joint[0]+a[0]*da+b[0]*db,y=joint[1]+a[1]*da+b[1]*db,z=joint[2]+a[2]*da+b[2]*db
  const muscle=sin(PI*max(0,min(1,(p-.095)/.34))),deltoid=sin(PI*max(0,min(1,(p+.16)/.328)))
  for(let k=0;k<N;k++){
   const [u,v]=ring[k]
   const radius=r*scale*(1+.081*muscle*(v*v-u*u)+.032*deltoid*v)
   const dx=axis[0]*u+across[0]*v,dy=axis[1]*u+across[1]*v,dz=axis[2]*u+across[2]*v
   const nx=(dx+slope*t[0])*inv,ny=(dy+slope*t[1])*inv,nz=(dz+slope*t[2])*inv
   const key=.39*nx+.76*ny+.52*nz
   const rim=max(0,-.75*nx+.6*ny+.16*nz)
   const spec=max(0,.23*nx+.53*ny+.81*nz)
   const light=.44+.53*max(0,key)+.15*max(0,nz)+.03*cos(24*p+3*v)-.055*muscle*(1-v*v)
   const shine=78*spec**16+85*rim**6+22*max(0,ny)
   const id=point(x+radius*dx,y+radius*dy,z+radius*dz,skin,light,shine)
   if(j){const last=k?id-1:id+N-1;quad(id-N,last-N,id,last)}
  }
 }
}
