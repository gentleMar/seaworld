// Include collectible crystals on the bottom in the navigation surface.
for(const o of items){
  const [x,y,z]=o.p
  for(let u=-4;u<=4;u++)for(let v=-4;v<=4;v++){
    const k=footprint(x+.25*u,z+.25*v)
    if(abs(x)<38&&z>-8&&z<148)ceilingMap[k]=max(ceilingMap[k],y+1.1)
  }
}
// A circle enclosing the entire swept wing and curved tail, including the
// offset of the body from the centre of the orbit.
function patrol(z,radius,scale,rate,start,preferred){
  const reach=max(radius+4.55*scale,hypot(radius+.2*scale,5.55*scale))+.13
  let bottom=-120
  for(let x=-Math.ceil(reach*4);x<=Math.ceil(reach*4);x++){
    const span=sqrt(max(0,reach**2-(x*.25)**2))+.35
    bottom=max(bottom,obstacle(x*.25,z,.15,span))
  }
  const amplitude=scale*.14
  const base=max(preferred,bottom+1.64*scale+amplitude+.25)
  return {z,radius,scale,rate,start,reach,bottom,base,amplitude,p:O,angle:0}
}
const patrols=[patrol(15,1.55,1.14,.32,1.17,-2.95),patrol(109,4.5,3.1,.16,.25,-45)]
// Keep formations in separate corridors. Reserve the whole formation
// including a full tail stroke, even between frames.
const lanes=[[0,16],[-15,9],[15,12],[19,0],[-13,35],[13,37],[0,47],[-15,53],[15,55],[0,63],[-19,71],[16,73],[0,81],[0,137]]
const shoals=lanes.map(([x,z],j)=>{
  let best=-Infinity,cx=x,cz=z
  for(let dx of [0,-2,2,-4,4,-6,6])for(let dz of [0,-1,1]){
    if((j===0&&dz)||(x===0&&dx)||(j===0&&dz>0))continue
    const bottom=obstacle(x+dx,z+dz,6.15,4.46)
    const score=-bottom-.19*abs(dx)-.26*abs(dz)
    if(score>best){best=score;cx=x+dx;cz=z+dz}
  }
  const bottom=obstacle(cx,cz,6.15,4.46)
  return {x:cx,z:cz,bottom,y:max(bottom+1.52,j===0?-6.5:-depth(cz)*.61)}
})
let rayPos,monster
function swim(time){
  for(const m of patrols){
    // Integrate a periodic thrust pulse analytically; large rays beat more slowly.
    const beat=1.92/sqrt(m.scale),cycle=time*beat+m.start
    m.phase=cycle+.18*sin(cycle)
    m.direction=m.scale>2?-1:1
    const b=m.start+m.direction*(time*m.rate+.21*m.rate/beat*sin(cycle-.8))
    m.angle=b+m.direction*PI/2
    aster.pose(m,time)
    m.p=[m.radius*sin(b),m.base+m.amplitude*(.62*sin(2*b)+.38*sin(m.phase-.6)),m.z+m.radius*cos(b)]
  }
  rayPos=patrols[0].p;monster=patrols[1].p
  updateFlock(time)
}
initFlock()
swim(0)
