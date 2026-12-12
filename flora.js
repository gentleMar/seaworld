// Three shared meshes, two detail levels each. Per-instance position,
// scale, heading and spring row occupy attributes 5 and 6.
const flora=(()=>{
  const raw=atob('__FLORA__'),bytes=new Uint8Array(raw.length)
  for(let j=0;j<raw.length;j++)bytes[j]=raw.charCodeAt(j)
  const packed=new DataView(bytes.buffer)
  const plants=[],models=[],rows=17
  function plant(x,z,h,kind,rot,tint){
    const y=floor(x,z)-.085
    const height=min(h,(-y-.55)*.86)
    if(height<.45)return
    const width=kind?cl(height/8,.74,1.23):cl(height/1.1,.68,1.4)
    plants.push({x,y,z,height,width,kind,rot,tint,id:plants.length,awake:false})
  }
  for(const [x,z,h,rot,kind] of meadow){
    if(abs(x)>82||z< -50||z>63)continue
    plant(x,z,h,kind,rot,.5+.42*sin(x*3+z))
  }
  // Broken meadow edges and open channels around the first dive route.
  const savedSeed=seed;seed=36519
  for(let i=0;i<84;i++){
    const z=2+r()*20,x=(i%2?1:-1)*(1.28+r()*4)
    plant(x,z,.52+r()*.86,0,r()*T,r())
  }
  for(let i=0;i<44;i++){
    const z=22+r()*22,x=(i%2?1:-1)*(2.1+r()*4.5)
    plant(x,z,5.2+r()*9.6,1+i%2,r()*T,r())
  }
  plant(-2.65,24.3,10.6,1,.5,.81)
  plant(2.9,25.7,11.5,2,1.7,.38)
  seed=savedSeed
  const capacity=plants.length
  const field=new Float32Array(capacity*rows*4),velocity=new Float32Array(field.length)
  const bendMap=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+9);gl.bindTexture(gl.TEXTURE_2D,bendMap)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,rows,capacity,0,gl.RGBA,gl.FLOAT,field)
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
  gl.uniform1i(gl.getUniformLocation(prog,'bends'),9)
  function atlas(key,url,index,placeholder){
    const tex=gl.createTexture()
    function bind(){gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,tex)}
    bind();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(placeholder))
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.uniform1i(gl.getUniformLocation(prog,key),index)
    if(typeof Image==='undefined')return
    const im=new Image()
    im.onload=()=>{
      bind();gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)
      gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
      gl.activeTexture(gl.TEXTURE0);dirty=true
    }
    im.src='data:image/png;base64,'+url
  }
  atlas('bladeMap','__BLADE__',10,[65,142,51,255])
  atlas('reliefMap','__RELIEF__',12,[128,128,128,255])
  atlas('ribMap','__RIBS__',11,[128,128,255,255])
  gl.activeTexture(gl.TEXTURE0)
  let off=0
  for(let model=0;model<6;model++){
    const nv=packed.getUint32(off,true),count=packed.getUint32(off+4,true)
    off+=8
    const vao=gl.createVertexArray();gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(bytes.buffer,off,nv*9),gl.STATIC_DRAW)
    off+=nv*36
    for(const [a,n,k] of [[0,3,0],[1,3,3],[4,2,6],[3,1,8]]){
      gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,36,k*4)
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(bytes.buffer,off,count),gl.STATIC_DRAW)
    off+=count*2
    const instances=gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER,instances)
    gl.bufferData(gl.ARRAY_BUFFER,capacity*32,gl.DYNAMIC_DRAW)
    for(const a of [5,6]){
      gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,4,gl.FLOAT,false,32,(a-5)*16);gl.vertexAttribDivisor(a,1)
    }
    models.push({vao,count,instances,used:0,list:new Float32Array(capacity*8)})
  }
  if(off!==bytes.length)throw Error('Invalid plant mesh')
  function draw(shadow=false){
    for(const m of models)m.used=0
    for(const g of plants){
      const dx=g.x-(shadow?0:eye[0]),dz=g.z-(shadow?0:eye[2])
      const dy=shadow?0:max(g.y-eye[1],eye[1]-g.y-g.height*1.18,0)
      const d2=dx*dx+dy*dy+dz*dz
      if(!shadow&&(d2>(g.kind?55**2:30**2)||(d2>100&&abs(pitch)<.92&&dx*sin(yaw)+dz*cos(yaw)<-4)))continue
      const far=shadow||d2>(g.kind?17**2:9**2)*(fx[1]===0?.48:1)
      const m=models[g.kind*2+Number(far)],i=m.used++*8
      m.list.set([g.x,g.y,g.z,g.id,g.rot,g.height,g.width,g.kind+g.tint*.78],i)
    }
    f('mode',shadow?9:8);f('angle',0);gl.uniform3fv(U.offset,O)
    for(const m of models)if(m.used){
      gl.bindVertexArray(m.vao)
      gl.bindBuffer(gl.ARRAY_BUFFER,m.instances)
      gl.bufferSubData(gl.ARRAY_BUFFER,0,m.list.subarray(0,m.used*8))
      gl.drawElementsInstanced(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0,m.used)
    }
  }
  // Damped elastic spans. Each height can be deflected independently.
  // Limit lateral separation between consecutive spans and shorten the
  // vertical projection so the stalk cannot stretch without bound.
  function step(g,dt,player,speed,time,visitors){
    const base=g.id*rows*4,dh=g.height/16
    let energy=0,contact=0,drop=0
    const [x,y,z]=player
    for(let n=1;n<=16;n++){
      const k=base+n*4,u=n/16
      const flow=u*(g.kind?.47:.16)
      const py=g.y+dh*n+field[k+1]
      const px=g.x+flow*sin(.82*time+g.x*.34+g.z*.18+py*.61)
      const pz=g.z+flow*.61*cos(.71*time+py*.5+g.z*.29)
      const dx=px-x,dz=pz-z,dy=py-y
      const width=g.kind?1.64:1.08
      const d=hypot(dx,dz,dy*.86)
      const hit=cl(1-d/width)
      const gain=hit*hit*(3-2*hit)*cl(4*u)
      const lateral=hypot(dx,dz)
      const force=gain*(g.kind?1.52:.84)
      let tx=force*((lateral>.09?dx/lateral:cos(g.rot))+.042*speed[0])
      let tz=force*((lateral>.09?dz/lateral:sin(g.rot))+.042*speed[2])
      contact=max(contact,gain)
      for(const [ax,ay,az,r] of visitors){
        const a=px-ax,b=pz-az,l=hypot(a,b)
        const v=cl(1-hypot(l,py-ay)/r)*min(.52,r*.28)*u
        tx+=v*a/max(.09,l);tz+=v*b/max(.09,l)
      }
      const spring=g.kind?43:75,damping=g.kind?8.3:11
      for(const c of [0,2]){
        const i=k+c
        const curve=field[i-4]+(n<16?field[i+4]:field[i])-2*field[i]
        velocity[i]+=dt*(spring*((c?tz:tx)-field[i])+57*curve-damping*velocity[i])
        field[i]+=velocity[i]*dt
      }
      let a=field[k]-field[k-4],b=field[k+2]-field[k-2],stretch=hypot(a,b)
      if(stretch>dh*.88){
        field[k]=field[k-4]+a*dh*.88/stretch
        field[k+2]=field[k-2]+b*dh*.88/stretch
        stretch=dh*.88
      }
      drop+=dh-sqrt(max(0,dh*dh-stretch*stretch))
      field[k+1]=-drop
      field[k+3]=min(1,hypot(velocity[k],velocity[k+2])*.24)
      energy=max(energy,abs(field[k]),abs(field[k+2]),field[k+3])
    }
    g.awake=energy>.0007||contact>.001
    if(!g.awake){field.fill(0,base,base+68);velocity.fill(0,base,base+68)}
    return contact
  }
  let drag=0
  function update(dt){
    if(dt<=0)return
    const steps=Math.ceil(dt*90),h=dt/steps
    let first=capacity,last=-1,hit=0
    const bodies=[]
    for(const a of animals)if(abs(a.p[0]-eye[0])<14&&abs(a.p[2]-eye[2])<14)bodies.push([...a.p,.62*a.scale+.24])
    for(const m of patrols)if(abs(m.p[2]-eye[2])<22){
      for(let j=-4;j<=4;j++){
        const x=j*m.scale
        bodies.push([m.p[0]+x*cos(m.angle),m.p[1],m.p[2]-x*sin(m.angle),1.22*m.scale])
      }
    }
    for(const g of plants){
      const dx=abs(g.x-eye[0]),dz=abs(g.z-eye[2])
      if(!g.awake&&(dx>16||dz>16))continue
      const visitors=[]
      for(const b of bodies)if(abs(g.x-b[0])<b[3]+.6&&abs(g.z-b[2])<b[3]+.6&&b[1]>g.y-b[3]&&b[1]<g.y+g.height+b[3])visitors.push(b)
      if(!g.awake&&!visitors.length&&(dx>2.3||dz>2.3||eye[1]<g.y-2||eye[1]>g.y+g.height+2))continue
      for(let j=0;j<steps;j++)hit=max(hit,step(g,h,eye,vel,t,visitors))
      first=min(first,g.id);last=max(last,g.id)
    }
    drag+=(hit-drag)*(1-exp(-dt*9))
    if(last>=first){
      gl.activeTexture(gl.TEXTURE0+9);gl.bindTexture(gl.TEXTURE_2D,bendMap)
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,first,rows,last-first+1,gl.RGBA,gl.FLOAT,field.subarray(first*68,(last+1)*68))
      gl.activeTexture(gl.TEXTURE0)
    }
  }
  return {draw,update,plants,field,step,get drag(){return drag}}
})()
