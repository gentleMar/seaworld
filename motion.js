// SI-like game units. Neutral trim at depth, slight positive buoyancy near air.
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
let kick=0,effort=0
function stopDiver(){vel=[0,0,0];effort=0;kick=0}
function slide(normal){
  const vn=dot3(vel,normal)
  if(vn>=0)return
  if(vn<-3.7&&impact<t){ping(91,34);impact=t+.55}
  // Dissipate normal momentum; keep the tangential component.
  vel=sub(vel,mul(normal,vn))
}
function limitDive(){
  for(const axis of [0,2]){
    const value=cl(eye[axis],axis===0?-78:-48,axis===0?78:163)
    if(value!==eye[axis]){eye[axis]=value;vel[axis]=0}
  }
  const x=eye[0],z=eye[2],bed=floor(x,z)+.84
  if(eye[1]<bed){
    eye[1]=bed
    slide(unit([floor(x-.12,z)-floor(x+.12,z),.24,floor(x,z-.12)-floor(x,z+.12)]))
  }
  if(eye[1]>-.38){eye[1]=-.38;vel[1]=min(0,vel[1])}
}
function moveDiver(dt,forward,right,throttle,strafe,lift,rush){
  const drive=add(add(mul(forward,throttle),mul(right,strafe)),mul(up,lift))
  const dir=unit(drive),engaged=len(drive)>.01
  // Fin thrust is strongest ahead. Normalization prevents diagonal boosts.
  const weight=abs(throttle)+abs(strafe)+abs(lift)
  const efficiency=(abs(throttle)*(throttle>0?1:.69)+.72*abs(strafe)+.86*abs(lift))/max(1,weight)
  const cruise=(rush?8:4.6)*(level===2?1.36:1)*efficiency
  const nearby=[]
  for(const entry of solid){
    const [p,s]=entry
    if(abs(p[2]-eye[2])<s[2]+2&&abs(p[0]-eye[0])<s[0]+2&&abs(p[1]-eye[1])<s[1]+2)nearby.push(entry)
  }
  const n=max(1,Math.ceil(dt*120)),h=dt/n
  for(let step=0;step<n;step++){
    effort+=((engaged?1:0)-effort)*(1-exp(-h*(engaged?8:15)))
    kick+=h*(rush?11:7.6)*effort
    const linear=1.62,quadratic=.23
    const thrust=cruise*(linear+quadratic*cruise)*effort*(1+.085*sin(kick))
    const speed=len(vel),drag=linear+quadratic*speed+flora.drag*.83
    const across=sub(vel,mul(dir,dot3(vel,dir)))
    const accel=sub(mul(dir,thrust),mul(across,engaged?1.75:0))
    accel[1]+=.42*cl((eye[1]+1.6)/1.2)
    const old=vel
    vel=mul(add(old,mul(accel,h)),1/(1+h*drag))
    eye=add(eye,mul(add(old,vel),h*.5))
    limitDive()
    for(const [p,s] of nearby){
      const delta=sub(eye,p),q=delta.map((v,i)=>v/(s[i]+.31)),l=len(q)
      if(l>=1)continue
      const normal=l>1e-6?unit(q.map((v,i)=>v/(s[i]+.31))):up
      eye=l>1e-6?add(p,mul(delta,1/l)):add(p,mul(up,s[1]+.31))
      slide(normal)
    }
    avoidAnimals()
    limitDive()
  }
}
