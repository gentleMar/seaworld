// Conservative bathymetry from the same triangles used by the renderer.
const ceilingMap=new Float32Array(320*640).fill(-120)
function footprint(x,z){return (Math.floor(z*4)+40)*320+Math.floor(x*4)+160}
function scanStatic(){
  for(let i=0;i<I.length;i+=3){
    const a=10*I[i],b=10*I[i+1],c=10*I[i+2]
    const margin=.38*max(0,V[a+9],V[b+9],V[c+9])
    const x0=max(-160,Math.floor(4*(min(V[a],V[b],V[c])-margin)))
    const x1=min(159,Math.floor(4*(max(V[a],V[b],V[c])+margin)))
    if(x0>x1)continue
    const z0=max(-40,Math.floor(4*(min(V[a+2],V[b+2],V[c+2])-margin)))
    const z1=min(599,Math.floor(4*(max(V[a+2],V[b+2],V[c+2])+margin)))
    const top=max(V[a+1],V[b+1],V[c+1])
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
      const k=(z+40)*320+x+160
      if(top>ceilingMap[k])ceilingMap[k]=top
    }
  }
}
function obstacle(x,z,rx,rz=rx){
  let y=-120
  const start=footprint(x-rx,z-rz),end=footprint(x+rx,z+rz)
  const w=(end%320)-(start%320)
  for(let j=start;j<=end;j+=320)for(let k=j;k<=j+w;k++)y=max(y,ceilingMap[k])
  return y
}
