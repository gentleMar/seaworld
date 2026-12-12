// Conservative envelope of nearby skinned vertices in ray-local space.
function avoidAnimals(){
  for(const m of patrols){
    const scale=m.scale,dx=eye[0]-m.p[0],dy=eye[1]-m.p[1],dz=eye[2]-m.p[2]
    if(abs(dy)>2.5*scale||dx*dx+dz*dz>36*scale*scale)continue
    const x=(dx*cos(m.angle)-dz*sin(m.angle))/scale
    const z=(dx*sin(m.angle)+dz*cos(m.angle))/scale
    const shape=aster.deform(m)
    let bottom=Infinity,top=-Infinity
    const rr=(.16+.24/scale)**2
    for(let i=0;i<shape.length;i+=3){
      const u=shape[i]-x,v=shape[i+2]-z
      if(u*u+v*v>rr)continue
      const y=shape[i+1]*scale
      if(y<bottom)bottom=y
      if(y>top)top=y
    }
    if(dy>bottom-.25&&dy<top+.25){
      const above=dy>(bottom+top)*.5
      eye[1]=m.p[1]+(above?top+.25:bottom-.25)
      if(above?vel[1]<0:vel[1]>0)vel[1]=0
    }
  }
  clearDiver()
}
