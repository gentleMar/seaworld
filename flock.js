// Local schooling with a bounded reef habitat. No assigned slot or return path.
const animals=[],groups=[]
let lastSwim=0
function initFlock(){
  let state=913
  const random=()=>((state=state*16807%2147483647)/2147483647)
  for(const [j,g] of shoals.entries()){
    const group=[]
    groups.push(group)
    for(let i=0;i<13;i++){
      const kind=j%3,theta=i*2.4,rad=.76*sqrt(i),angle=j*1.21+.32*(random()-.5)
      const scale=[.85,1.07,.68][kind]*(.86+.24*random())
      const cruise=(.86+random()*.32)*[1.05,1.26,.94][kind]
      const p=[g.x+rad*cos(theta),g.y+.64*(random()-.5),g.z+.81*rad*sin(theta)]
      const a={i,j,kind,id:animals.length+1,p,scale,cruise,angle,phase:T*random(),tint:.32*(random()-.5),
        alert:3.2+random()*1.18,burst:4.5+random()*1.6,nerve:1.1+random()*.95,
        stress:0,speed:cruise,bank:0,pitch:0,seed:T*random(),side:random()<.5?-1:1,
        v:[sin(angle)*cruise,0,cos(angle)*cruise],acc:[0,0,0]}
      animals.push(a);group.push(a)
    }
  }
}
function habitat(a,g){
  const p=a.p,v=a.v
  for(let k=0;k<3;k++){
    const origin=k===0?g.x:k===1?g.y:g.z,radius=k===0?5.25:k===1?.76:3.54
    const target=cl(p[k],origin-radius,origin+radius)
    if(target!==p[k]){p[k]=target;v[k]*=-.16}
  }
}
function steer(a,group,g,time,dt,playerSpeed){
  const [x,y,z]=a.p
  let dx=x-eye[0],dy=y-eye[1],dz=z-eye[2]
  const distance=hypot(dx,dy,dz)||.001
  const closing=cl((vel[0]*dx+vel[1]*dy+vel[2]*dz)/distance,0,8)
  const radius=a.alert+.21*closing+.066*playerSpeed
  const alarm=cl((radius-distance)/1.28)
  let sx=0,sy=0,sz=0,cx=0,cy=0,cz=0,vx=0,vy=0,vz=0,w=0,warn=0
  for(const b of group){
    if(a===b)continue
    const X=x-b.p[0],Y=y-b.p[1],Z=z-b.p[2]
    const d2=X*X+Y*Y+Z*Z
    if(d2>4.4*4.4)continue
    const d=sqrt(d2)||.001,weight=1-d/4.4
    const space=(a.scale+b.scale)*.79
    const away=max(0,space-d)*3.7/d
    sx+=X*away;sy+=Y*away;sz+=Z*away
    cx-=X*weight;cy-=Y*weight;cz-=Z*weight
    vx+=b.v[0]*weight;vy+=b.v[1]*weight;vz+=b.v[2]*weight
    w+=weight;warn=max(warn,b.stress*weight)
  }
  // A nearby startle travels through local neighbours and decays with distance.
  const threat=max(alarm,.59*warn)
  a.nextStress=max(threat,a.stress*exp(-dt*a.nerve))
  const fear=a.nextStress,quiet=1-fear
  const cohesion=quiet*.87/max(w,.001),align=quiet*1.14/max(w,.001)
  const beat=time*.65+a.seed
  let X=sin(a.angle)*.74+sx+cx*cohesion+vx*align+.43*cos(beat)
  let Z=cos(a.angle)*.74+sz+cz*cohesion+vz*align+.43*sin(beat)
  let Y=sy+cy*cohesion+vy*align+.39*sin(beat*1.3)-1.1*(y-g.y)
  if(fear>.025){
    // Bias to one side of the approach vector, then peel around the diver.
    const lateral=dx*vel[2]-dz*vel[0]
    if(alarm>.12&&a.stress<.12&&abs(lateral)>.2)a.side=Math.sign(lateral)
    const f=fear*5.4/distance
    X+=f*(dx+a.side*.88*dz)
    Z+=f*(dz-a.side*.88*dx)
    Y+=f*(.45*dy+.39*sin(a.seed))
    if(distance<1.6){X+=dx*4;Z+=dz*4;Y+=dy*4}
  }
  // Steer into open water ahead of the soft habitat edges.
  const tx=x-g.x+.6*a.v[0],tz=z-g.z+.6*a.v[2]
  X-=tx*.19+Math.sign(tx)*max(0,abs(tx)-3.78)**2*2.35
  Z-=tz*.22+Math.sign(tz)*max(0,abs(tz)-2.1)**2*2.35
  Y-=3.3*(y-g.y+.23*a.v[1])
  const horiz=hypot(X,Z)||.001
  const speed=a.cruise*(.94+.13*sin(beat))+(a.burst-a.cruise)*fear
  const turn=atan2(sin(atan2(X,Z)-a.angle),cos(atan2(X,Z)-a.angle))
  const maxTurn=(2.27+6.9*fear)*dt
  const yawStep=cl(turn,-maxTurn,maxTurn)
  const heading=a.angle+yawStep
  const pitch=cl(atan2(Y,horiz),-.54,.54)
  const thrust=speed*(.45+.55*max(0,cos(turn)))
  const response=1-exp(-(4+8*fear)*dt)
  a.acc[0]=(thrust*sin(heading)*cos(pitch)-a.v[0])*response
  a.acc[1]=(thrust*sin(pitch)-a.v[1])*response
  a.acc[2]=(thrust*cos(heading)*cos(pitch)-a.v[2])*response
  a.bank+=(cl(-yawStep/dt*.16,-.52,.52)-a.bank)*(1-exp(-dt*6))
  a.angle=heading
}
function updateFlock(time){
  const elapsed=cl(time-lastSwim,0,.1)
  lastSwim=time
  if(!elapsed)return
  const steps=Math.ceil(elapsed*30),dt=elapsed/steps,playerSpeed=len(vel)
  for(let step=0;step<steps;step++)for(const [j,group] of groups.entries()){
    const g=shoals[j]
    for(const a of group)steer(a,group,g,time,dt,playerSpeed)
    for(const a of group){
      a.stress=a.nextStress
      for(let d=0;d<3;d++){a.v[d]+=a.acc[d];a.p[d]+=a.v[d]*dt}
      a.speed=len(a.v)
      a.phase+=dt*(3.5+4.4*a.speed/a.scale+.42*sin(a.seed))
      a.pitch+=(cl(atan2(a.v[1],hypot(a.v[0],a.v[2])),-.45,.45)-a.pitch)*(1-exp(-dt*7))
      habitat(a,g)
    }
    for(let pass=0;pass<2;pass++){
      for(let k=0;k<group.length;k++){
        const a=group[k]
        for(let l=0;l<k;l++){
          const b=group[l],dx=a.p[0]-b.p[0],dy=a.p[1]-b.p[1],dz=a.p[2]-b.p[2]
          const d2=dx*dx+dy*dy+dz*dz,spacing=.575*(a.scale+b.scale)
          if(d2>=spacing*spacing)continue
          const d=sqrt(d2)||.001,push=(spacing-d)*.5/d
          a.p[0]+=dx*push;a.p[1]+=dy*push;a.p[2]+=dz*push
          b.p[0]-=dx*push;b.p[1]-=dy*push;b.p[2]-=dz*push
        }
      }
      for(const a of group)habitat(a,g)
    }
  }
}
// Fast approaches are resolved on the fish side, never by displacing the camera.
function clearDiver(){
  for(const a of animals){
    const dx=a.p[0]-eye[0],dy=a.p[1]-eye[1],dz=a.p[2]-eye[2]
    const rr=.76*a.scale+.22,d2=dx*dx+dy*dy+dz*dz
    if(d2>=rr*rr)continue
    const g=shoals[a.j],d=sqrt(d2)||.001
    const candidates=[[dx/d,dy/d,dz/d],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0]]
    for(const n of candidates){
      const x=eye[0]+n[0]*rr,y=eye[1]+n[1]*rr,z=eye[2]+n[2]*rr
      if(abs(x-g.x)>5.25||abs(z-g.z)>3.54||abs(y-g.y)>.76||len(n)<.9)continue
      a.p=[x,y,z];a.stress=1
      const into=dot3(a.v,n)
      if(into<0)a.v=sub(a.v,mul(n,into))
      break
    }
  }
}
