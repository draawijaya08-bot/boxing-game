// Analytic two-link solve. The pole determines the plane of the bend.
export function solve(start,goal,upper,lower,pole){
 const x=goal[0]-start[0],y=goal[1]-start[1],z=goal[2]-start[2]
 const D=Math.hypot(x,y,z)||.00001,nx=x/D,ny=y/D,nz=z/D
 const d=Math.max(Math.abs(upper-lower)+.001,Math.min(upper+lower-.0006,D))
 const a=(upper*upper-lower*lower+d*d)/(2*d),r=Math.sqrt(Math.max(0,upper*upper-a*a))
 const dot=nx*pole[0]+ny*pole[1]+nz*pole[2]
 let bx=pole[0]-nx*dot,by=pole[1]-ny*dot,bz=pole[2]-nz*dot
 if(Math.hypot(bx,by,bz)<.0001){bx=-ny;by=nx;bz=0;if(!bx&&!by)bx=1}
 const f=r/Math.hypot(bx,by,bz)
 return [[start[0]+nx*a+bx*f,start[1]+ny*a+by*f,start[2]+nz*a+bz*f],
 [start[0]+nx*d,start[1]+ny*d,start[2]+nz*d]]
}
