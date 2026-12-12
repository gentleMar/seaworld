// Minimal reader for the packed, uncompressed Blender GLB exported by manta.py.
function loadSkin(encoded,species=-1){
  const fish=species>=0
  const raw=atob(encoded),buf=new ArrayBuffer(raw.length),bytes=new Uint8Array(buf)
  for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
  const header=new DataView(buf),end=20+header.getUint32(12,true)
  const g=JSON.parse(raw.slice(20,end)),bin=end+8
  const skin=g.skins[0],part=g.meshes[0].primitives[0],joints=skin.joints
  if(joints.length!==(fish?12:32))throw Error('Unexpected joint count')
  function read(id){
    const a=g.accessors[id],bv=g.bufferViews[a.bufferView]
    const T={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
    return new T(buf,bin+(bv.byteOffset||0)+(a.byteOffset||0),a.count*({VEC2:2,VEC3:3,VEC4:4,MAT4:16,SCALAR:1}[a.type]))
  }
  const inv=read(skin.inverseBindMatrices)
  const attrs=Object.fromEntries(Object.entries(part.attributes).map(([name,i])=>[name,read(i)]))
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao)
  for(const [name,index,width] of [['POSITION',0,3],['NORMAL',1,3],['TEXCOORD_0',4,2],['JOINTS_0',5,4],['WEIGHTS_0',6,4]]){
    const a=attrs[name]
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW)
    gl.enableVertexAttribArray(index)
    gl.vertexAttribPointer(index,width,a instanceof Float32Array?gl.FLOAT:gl.UNSIGNED_BYTE,false,0,0)
  }
  const ids=read(part.indices)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ids,gl.STATIC_DRAW)
  const mat=g.materials[part.material],pbr=mat.pbrMetallicRoughness
  const unit=fish?6+species:2
  const maps=fish?[[['haloMap','glacierMap','emberMap'][species],pbr.baseColorTexture,[97,156,184]]]:[['rayBase',pbr.baseColorTexture,[21,85,118]],['rayLight',mat.emissiveTexture,[0,20,30]],['rayNormal',mat.normalTexture,[128,128,255]],['rayORM',pbr.metallicRoughnessTexture,[255,134,0]]]
  maps.forEach(([key,ref,rgb],i)=>{
    const view=g.bufferViews[g.images[g.textures[ref.index].source].bufferView]
    const tex=gl.createTexture()
    gl.activeTexture(gl.TEXTURE0+unit+i);gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([...rgb,255]))
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.uniform1i(gl.getUniformLocation(prog,key),unit+i)
    if(typeof Image==='undefined')return
    const image=new Image()
    image.onload=()=>{
      gl.activeTexture(gl.TEXTURE0+unit+i);gl.bindTexture(gl.TEXTURE_2D,tex)
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
      gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
      gl.activeTexture(gl.TEXTURE0);URL.revokeObjectURL(image.src);dirty=true
    }
    image.src=URL.createObjectURL(new Blob([new Uint8Array(buf,bin+view.byteOffset,view.byteLength)],{type:'image/png'}))
  })
  gl.activeTexture(gl.TEXTURE0)
  const parents=joints.map(id=>joints.findIndex(j=>g.nodes[j].children?.includes(id)))
  const channels={}
  for(const action of g.animations){
    const tracks=channels[action.name]=[]
    for(const ch of action.channels)if(ch.target.path==='rotation'){
      const channel=action.samplers[ch.sampler]
      tracks[joints.indexOf(ch.target.node)]=read(channel.output)
    }
  }
  const palette=gl.getUniformLocation(prog,'joints[0]')
  const global=new Float32Array(512),local=new Float32Array(16)
  // Column-major parent * local, followed by inverse bind.
  function product(out,k,a,u,b,v){
    for(let c=0;c<16;c+=4)for(let row=0;row<4;row++){
      out[k+c+row]=a[u+row]*b[v+c]+a[u+4+row]*b[v+c+1]+a[u+8+row]*b[v+c+2]+a[u+12+row]*b[v+c+3]
    }
  }
  function pose(m,time){
    if(!m.bones)m.bones=new Float32Array(512)
    const fraction=(m.phase/T)%1
    const thrust=.5+.5*cos(m.phase-.8)
    const turn=.5+.5*sin(time*.39+m.start)
    const blends=fish?[[m.clip,1]]:[['Cruise',.29],['Glide',.37*(1-thrust)],['Surge',.37*thrust],
      [m.direction<0?'BankLeft':'BankRight',.26+.08*turn],['Breathe',.08]]
    for(let j=0;j<joints.length;j++){
      const node=g.nodes[joints[j]],q=node.rotation||[0,0,0,1]
      let X=0,Y=0,Z=0,W=0
      for(const [clip,w] of blends){
        const data=channels[clip][j],frame=fraction*(data.length/4-1)
        const index=Math.floor(frame),a=index*4,b=a+4
        const weight=w*(data[a]*q[0]+data[a+1]*q[1]+data[a+2]*q[2]+data[a+3]*q[3]<0?-1:1)
        const hi=weight*(frame-index),lo=weight-hi
        X+=lo*data[a]+hi*data[b];Y+=lo*data[a+1]+hi*data[b+1]
        Z+=lo*data[a+2]+hi*data[b+2];W+=lo*data[a+3]+hi*data[b+3]
      }
      const k=16*j,mul=2/(X*X+Y*Y+Z*Z+W*W),x=X*mul,y=Y*mul,z=Z*mul
      local.set([1-Y*y-Z*z,X*y+W*z,X*z-W*y,0,X*y-W*z,1-X*x-Z*z,Y*z+W*x,0,X*z+W*y,Y*z-W*x,1-X*x-Y*y,0,...(node.translation||O),1])
      if(parents[j]<0)global.set(local,k)
      else product(global,k,global,parents[j]*16,local,0)
      product(m.bones,k,global,k,inv,k)
    }
    m.contactReady=false
  }
  // Sample Blender clips once. Each fish interpolates its own time and thrust.
  const frames={}
  if(fish)for(const clip of ['Glide','Cruise','Escape']){
    frames[clip]=Array.from({length:24},(_,i)=>{
      const tmp={phase:i*T/24,clip}
      pose(tmp,0)
      return tmp.bones.slice(0,192)
    })
  }
  const poseBuffer=new Float32Array(192)
  function drawFish(a){
    const frame=24*(a.phase/T%1),i=Math.floor(frame),u=frame-i,j=(i+1)%24
    const power=cl((a.speed-.3)/.68,0,1)+cl((a.speed-1.05)/2.4,0,1)
    const lo=power<=1?frames.Glide:frames.Cruise,hi=power<=1?frames.Cruise:frames.Escape
    const w=power<=1?power:power-1
    const p=lo[i],q=lo[j],r=hi[i],s=hi[j]
    for(let k=0;k<192;k++)poseBuffer[k]=((1-u)*p[k]+u*q[k])*(1-w)+w*((1-u)*r[k]+u*s[k])
    gl.bindVertexArray(vao);gl.uniformMatrix4fv(palette,false,poseBuffer)
    gl.uniform3fv(U.offset,a.p);gl.uniform3f(motionUniform,a.scale,a.pitch,a.bank)
    gl.uniform3f(fishLook,species,a.tint,a.stress)
    f('angle',a.angle);f('mode',2)
    gl.drawElements(gl.TRIANGLES,ids.length,ids instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,0)
  }
  function draw(m){
    gl.bindVertexArray(vao);gl.uniformMatrix4fv(palette,false,m.bones)
    gl.uniform3fv(U.offset,m.p);gl.uniform3f(motionUniform,m.phase,m.scale,m.scale>2?1.62:1)
    f('angle',m.angle);f('mode',3)
    gl.drawElements(gl.TRIANGLES,ids.length,ids instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,0)
  }
  // The camera and clearance tests use the same transformed vertices as the GPU.
  const xyz=attrs.POSITION,bone=attrs.JOINTS_0,weight=attrs.WEIGHTS_0
  function deform(m){
    if(m.contactReady)return m.surface
    const b=m.bones,out=m.surface??=new Float32Array(xyz.length)
    for(let k=0,i=0;k<xyz.length;k+=3,i+=4){
      const x=xyz[k],y=xyz[k+1],z=xyz[k+2]
      let px=0,py=0,pz=0
      for(let j=i;j<i+4&&weight[j];j++){
        const r=16*bone[j],w=weight[j]
        px+=w*(b[r]*x+b[r+4]*y+b[r+8]*z+b[r+12])
        py+=w*(b[r+1]*x+b[r+5]*y+b[r+9]*z+b[r+13])
        pz+=w*(b[r+2]*x+b[r+6]*y+b[r+10]*z+b[r+14])
      }
      out[k]=px;out[k+1]=py;out[k+2]=pz
    }
    m.contactReady=true;return out
  }
  return {pose,draw,deform,drawFish}
}
const fishLook=gl.getUniformLocation(prog,'fishLook')
const aster=loadSkin('__ASTER_BINARY__')
const schools=[loadSkin('__HALO_BINARY__',0),loadSkin('__GLACIER_BINARY__',1),loadSkin('__EMBER_BINARY__',2)]
