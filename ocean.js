const $=id=>document.getElementById(id),cv=document.querySelector('canvas'),gl=cv.getContext('webgl2',{alpha:false,antialias:true})
if(!gl){$('sub').textContent='需要开启 WebGL 2 硬件加速';throw Error('WebGL2')}
const {sin,cos,abs,sqrt,hypot,atan2,PI,min,max,exp}=Math,T=2*PI,cl=(x,a=0,b=1)=>min(b,max(a,x))
let seed=707
const r=()=> (seed=seed*16807%2147483647)/2147483647,R=a=>(2*r()-1)*a,add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),sub=(a,b)=>add(a,mul(b,-1)),len=a=>hypot(...a),unit=a=>mul(a,1/(len(a)||1)),cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u],col=h=>[h>>16,h>>8&255,h&255].map(x=>x/255)
const prog=gl.createProgram()
function shader(kind,src){let s=gl.createShader(kind);gl.shaderSource(s,'#version 300 es\nprecision highp float;\nuniform vec3 eye,ori,offset,effects,tone,motion; uniform float t,aspect,angle,mode,flash,pulse;\n'+src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(prog,s)}
shader(gl.VERTEX_SHADER,`
layout(location=4) in vec2 coord;
layout(location=5) in vec4 boneIDs;
layout(location=6) in vec4 weights;
uniform mat4 joints[32];
out vec2 texUV;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
layout(location=3) in float flex;
out vec3 P,N,C,D;
out float glow;
flat out float leafType;
uniform highp sampler2D bends;
void main(){
leafType=-1.;texUV=coord;vec3 p=pos;vec3 deformNormal=normal; C=color;glow=max(0.,-flex);if(mode==3.)glow+=.23;
// Static mesh tags share the otherwise unused negative flex range.
if(mode==0.&&flex<=-10.){
  leafType=floor(-flex*.1)*10.;
  texUV=vec2(-flex-leafType,pos.x*.73+pos.z*.41);
  glow=leafType==30.?.13:0.;
}
if(mode==8.||mode==9.){
  vec3 root=boneIDs.xyz;
  int row=int(boneIDs.w);
  float theta=weights.x,height=weights.y,width=weights.z;
  bool giant=weights.w>=1.;
  float tint=fract(weights.w);
  mat2 spin=mat2(cos(theta),-sin(theta),sin(theta),cos(theta));
  float baseHeight=giant?8.:1.1;
  float u=clamp(pos.y/baseHeight,0.,1.);
  vec3 q=pos;
  q.xz=spin*q.xz*width;
  q.y*=height/baseHeight;
  deformNormal.xz=spin*deformNormal.xz;
  p=q+root;
  if(mode==9.){
    vec2 uv=(p.xz-p.y*vec2(.48,.82)-vec2(30.,88.))/vec2(144.,176.);
    gl_Position=vec4(uv,(-p.y+8.)/64.-1.,1.);
    return;
  }
  float xf=u*16.;
  int section=min(int(xf),15);
  vec4 d0=texelFetch(bends,ivec2(section,row),0);
  vec4 d1=texelFetch(bends,ivec2(section+1,row),0);
  vec4 d=mix(d0,d1,xf-float(section));
  float flow=u*(giant?.47:.16);
  float sway=t*.82+root.x*.34+root.z*.18+p.y*.61;
  vec2 wave=vec2(sin(sway),.61*cos(t*.71+p.y*.5+root.z*.29));
  p+=d.xyz;
  p.xz+=flow*wave;
  float freeEnd=flex<.5?coord.y*coord.y:0.;
  float flutter=sin(theta+t*2.35+q.y*3.4+coord.y*4.)*(.04+.12*d.w);
  p+=deformNormal*(flutter*freeEnd);
  vec2 tangent=(d1.xz-d0.xz)*16./height;
  deformNormal.y-=dot(deformNormal.xz,tangent);
  // Independent leaf contact prevents a blade spanning the camera.
  vec3 delta=p-eye;
  float radius=length(delta);
  float repel=max(0.,.85-radius)*smoothstep(0.,.38,q.y);
  p+=repel*(delta+vec3(.01,0.,.01))/max(.035,radius);
  C=giant?mix(vec3(.91,1.02,.96),vec3(1.49,1.,.53),tint):mix(vec3(.52,.94,1.24),vec3(1.2,1.19,.69),tint);
  C*=.58+.49*sqrt(u);
  if(weights.w>=2.)C*=vec3(.68,1.05,1.18);
  if(flex>1.5){C=vec3(1.,.59,.105);glow=.68+.19*sin(1.66*t+root.x+p.y*.83);}
  else if(flex>.5)C=vec3(.27,.41,.12);
  leafType=flex;
}
if(mode==5.){
  vec2 uv=(p.xz-p.y*vec2(.48,.82)-vec2(30.,88.))/vec2(144.,176.);
  gl_Position=vec4(uv,(-p.y+8.)/64.-1.,1.);
  return;
}
if(mode==1.){gl_Position=vec4(p.xy,1.,1.);D=vec3(p.x*aspect,p.y,1.24);return;}
if(mode==3.||mode==2.){
  ivec4 j=ivec4(boneIDs);
  mat4 skin=weights.x*joints[j.x]+weights.y*joints[j.y]+weights.z*joints[j.z]+weights.w*joints[j.w];
  p=(skin*vec4(pos,1.)).xyz*(mode==3.?motion.y:motion.x);
  deformNormal=mat3(skin)*normal;
  C=vec3(1.);
}
if(mode==2.){
  mat2 tilt=mat2(cos(motion.y),-sin(motion.y),sin(motion.y),cos(motion.y));
  mat2 bank=mat2(cos(motion.z),sin(motion.z),-sin(motion.z),cos(motion.z));
  p.xy=bank*p.xy;p.yz=tilt*p.yz;
  deformNormal.xy=bank*deformNormal.xy;deformNormal.yz=tilt*deformNormal.yz;
}
if(mode==4.){p=eye+mod(p-eye+vec3(0,t*.17,0),32.)-16.;gl_PointSize=clamp(23./length(p-eye),1.,4.);}
if(mode==0.&&flex>0.)p.xz+=flex*vec2(sin(t*1.3+p.y*.67+p.z),cos(t+p.x))*.38;
mat2 rot=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));
p.xz=rot*p.xz;N=deformNormal;N.xz=rot*N.xz;
P=p+offset;vec3 a=P-eye;
a.xz=mat2(cos(ori.x),sin(ori.x),-sin(ori.x),cos(ori.x))*a.xz;
a.yz=mat2(cos(ori.y),sin(ori.y),-sin(ori.y),cos(ori.y))*a.yz;
if(mode==7.){
  float fade=smoothstep(8.,15.,-eye.y)*(1.-smoothstep(15.,33.,length(a)));
  C=vec3(normal.xy,fade*(.85+.15*sin(t*1.7+pos.x+pos.y)));
  a.xy+=normal.xy*1.21*fade;
  a.z-=.16;
}
if(mode==6.){a.xy+=pos.xy*(1.34+.085*sin(t*2.3+offset.z));a.z-=.21;C=pos;}
gl_Position=vec4(a.x*1.24/aspect,a.y*1.24,a.z*1.0005-.12,a.z);D=a;
}`)
shader(gl.FRAGMENT_SHADER,`
in vec3 P,N,C,D; in float glow;
flat in float leafType;
uniform sampler2D bladeMap,ribMap,reliefMap;
out vec4 frag;
in vec2 texUV;
uniform sampler2D rayBase,rayLight,rayNormal,rayORM;
uniform sampler2D tex,haloMap,glacierMap,emberMap;
uniform vec3 fishLook;
vec2 oceanNoise(vec2 x){return texture(tex,x).rg;}
uniform sampler2D shade;
uniform vec3 gateCenter;
const vec2 slope=vec2(.48,.82);
vec2 projectSun(vec3 p){return p.xz-p.y*slope;}
vec2 shadowUV(vec2 q){return (q-vec2(30.,88.))/vec2(288.,352.)+.5;}
float visibility(vec3 p,float nl){
  vec2 uv=shadowUV(projectSun(p));
  float z=(-p.y+8.)/128.;
  float bias=.0007+.002*(1.-nl);
  vec2 blend=fract(uv*2048.-.5);
  uv=(floor(uv*2048.-.5)+.5)/2048.;
  float lit=0.;
  for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){
    float d=texture(shade,uv+vec2(i,j)*.00049).r;
    vec2 weight=max(vec2(0.),2.-abs(vec2(i,j)-blend));
    lit+=weight.x*weight.y*smoothstep(-.0025,.001,d-z+bias);
  }
  return lit/16.;
}
// Soft shoulder retains the hue of bright water and fluorescent tips.
// Several travelling waves share their slope field across the waterline,
// refracted light on the bottom, and suspended light in the water column.
vec2 swell(vec2 p){
  vec3 a=vec3(dot(p,vec2(.78,.43)),dot(p,vec2(-.61,1.49)),dot(p,vec2(2.73,.86)));
  vec3 w=cos(a+t*vec3(1.03,-1.41,1.87));
  return vec2(dot(w,vec3(.067,-.036,.048)),dot(w,vec3(.041,.066,.022)));
}
vec2 wind(vec2 p){return vec2(.85*p.x+.53*p.y,-.53*p.x+.85*p.y);}
float detail(vec2 p){return texture(tex,p).r-.5;}
vec3 grade(vec3 c){
  c=max(c,vec3(0.));
  vec3 hot=max(c-.64,0.);
  return min(c,.64)+.36*hot/(hot+.36);
}
void main(){
if(mode==5.||mode==9.){frag=vec4(1.);return;}
if(mode==7.){
  float falloff=exp(-5.8*dot(C.xy,C.xy));
  frag=vec4(.075,.86,1.,C.z*.24*falloff);return;
}
if(mode==6.){
  float r=length(C.xy);
  float intensity=smoothstep(1.,5.,length(eye-offset))*exp(-7.2*r*r)*.23*exp(-.058*length(eye-offset));
  vec3 hue=angle==1.?vec3(1.,.55,.12):angle==2.?vec3(.73,.27,1.):vec3(.07,.98,1.);
  frag=vec4(hue,intensity*(1.-smoothstep(.78,1.,r)));return;
}
vec3 v=normalize(D);
v.yz=mat2(cos(ori.y),-sin(ori.y),sin(ori.y),cos(ori.y))*v.yz;
v.xz=mat2(cos(ori.x),-sin(ori.x),sin(ori.x),cos(ori.x))*v.xz;
vec3 sun=normalize(vec3(slope.x,1.,slope.y));
float s=max(dot(v,sun),0.);
float shallow=exp(min(0.,eye.y+4.)*.036);
float dist=mode==1.?95.:length(P-eye);
vec3 fog=mix(vec3(.008,.028,.075),mix(vec3(.009,.113,.248),vec3(.023,.47,.67),smoothstep(-.68,.68,v.y)),shallow);
fog+=vec3(.20,.45,.43)*pow(s,7.)*shallow;
vec3 c=fog;
if(mode==1.){
  if(v.y>.008){
    vec2 q=v.xz*(-eye.y+.22)/v.y;
    vec2 p=q+eye.xz;
    vec2 w=swell(p)*exp(-.041*length(q));
    vec2 bend=vec2(detail(p*.026+t*.012),detail(p.yx*.033-t*.015));
    vec2 uv=wind(p+1.65*w+1.22*bend)*vec2(.062,.109);
    vec2 chop=vec2(detail(uv+vec2(.017,-.058)*t),detail(uv.yx*1.52+t*.041));
    vec2 fine=vec2(detail(uv*3.1-t*.067),detail(uv.yx*4.6+t*.073));
    vec2 g=w+chop*.39+fine*.17+.11*bend;
    vec3 Nw=normalize(vec3(-g.x,1.,-g.y));
    float incidence=clamp(dot(v,Nw),0.,1.);
    // Critical angle for water to air, with a soft boundary for subpixel waves.
    float sky=smoothstep(.577,.673,incidence);
    float sparkle=pow(max(dot(normalize(v+vec3(g.x,-g.y,g.y)*.72),sun),0.),68.);
    float glitter=smoothstep(.45,.82,incidence)*pow(s,32.);
    vec3 reflection=mix(vec3(.013,.19,.33),vec3(.07,.58,.68),clamp(incidence*1.26,0.,1.));
    vec3 daylight=vec3(.22,.64,.83)+vec3(.18,.19,.16)*pow(s,10.);
    vec3 surface=mix(reflection,daylight,sky);
    surface+=vec3(1.,.93,.71)*(1.43*sparkle+.56*glitter);
    surface+=vec3(.105,.24,.24)*(chop.x+chop.y);
    float glint=smoothstep(.43,.66,incidence+.16*fine.x);
    surface+=vec3(.39,.59,.62)*glint*(.21+.44*s); 
    c=mix(fog,surface,shallow*smoothstep(.055,.38,v.y)*exp(-length(q)*.015));
  }
}else if(mode==4.){
  float mote=.14+.2*shallow+.33*flash*pow(max(normalize(D).z,0.),14.);
  frag=vec4(.57,.89,1.,mote*(1.-smoothstep(0.,15.,dist))*(1.-smoothstep(.15,.5,length(gl_PointCoord-.5))));return;
}else{
  vec3 n=normalize(N);
  float rough=.46;
  bool blade=mode==8.&&leafType<.5;
  vec3 pigmentLeaf=vec3(1.);
  if(blade){
    vec3 geom=cross(dFdx(P),dFdy(P));
    if(dot(geom,geom)>1e-12)n=normalize(normalize(geom)+.63*faceforward(n,v,n));
    vec2 uvLeaf=vec2(texUV.x,1.-texUV.y);
    pigmentLeaf=texture(bladeMap,uvLeaf).rgb;
    vec3 nm=texture(ribMap,uvLeaf).xyz*2.-1.;
    vec3 T=cross(n,abs(n.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.));
    n=normalize(n+.49*(nm.x*T+nm.y*cross(T,n)));
  }
  if(mode==3.){
    vec2 u=dFdx(texUV),v2=dFdy(texUV);
    vec3 a=dFdx(P),b=dFdy(P);
    float det=u.x*v2.y-u.y*v2.x;
    if(abs(det)>1e-10){
      vec3 T=normalize((a*v2.y-b*u.y)*sign(det));
      vec3 B=normalize((b*u.x-a*v2.x)*sign(det));
      vec3 nm=texture(rayNormal,texUV).xyz*2.-1.;
      n=normalize(n*nm.z+(T*nm.x+B*nm.y)*.8);
    }
    rough=texture(rayORM,texUV).g;
  }
  vec2 uv=P.xz+P.y*vec2(.42,.71);
  float b=oceanNoise(uv*.08).r;
  float grit=oceanNoise(uv*.61).r+oceanNoise(uv*2.4).r-1.;
  bool bed=leafType==10.,stone=leafType==20.,cap=leafType==30.;
  bool jewel=leafType==40.,hull=leafType==50.;
  bool polyp=mode==0.&&glow>.3&&glow<.82;
  float relief=.5,nearby=1.-smoothstep(8.,29.,dist);
  vec3 dpdx=dFdx(P),dpdy=dFdy(P);
  if(mode==0.){
    float scale=bed?.27:cap||polyp?1.53:hull?.72:.42;
    vec3 q=P*scale,xg=dpdx*scale,yg=dpdy*scale;
    if(nearby>0.&&(bed||stone||cap||polyp||hull)){
      vec3 texel=textureGrad(reliefMap,q.xz,xg.xz,yg.xz).rgb;
      if(!bed){
        vec3 w=n*n;w*=w;w/=max(dot(w,vec3(1.)),.0001);
        texel=texel*w.y+textureGrad(reliefMap,q.xy,xg.xy,yg.xy).rgb*w.z
              +textureGrad(reliefMap,q.zy,xg.zy,yg.zy).rgb*w.x;
      }
      relief=bed?texel.r:cap||polyp?texel.b:texel.g;
    }
    // Convert the screen-space height gradient into a tangent perturbation.
    float height=(relief-.5)*nearby*(bed?.019:stone?.026:hull?.009:.003);
    vec3 u=cross(dpdy,n),w=cross(n,dpdx);
    float det=dot(dpdx,u);
    vec3 slopeH=(u*dFdx(height)+w*dFdy(height))*sign(det)/max(abs(det),1.e-9);
    n=normalize(n-slopeH/max(1.,length(slopeH)*1.38));
  }
  float nl=max(0.,dot(n,sun));
  if(blade)nl=.18+.82*abs(dot(n,sun));
  float shadow=effects.x>.001?mix(1.,visibility(P,nl),effects.x):1.;
  vec2 entry=projectSun(P);
  vec2 slopeField=swell(entry);
  vec2 q=(entry+slopeField*1.64)*.043;
  vec2 warp=vec2(detail(q*.71+t*.011),detail(q*.83-t*.014));
  float line=oceanNoise(q+.11*warp+t*.006).g;
  float fine=oceanNoise(wind(q)*1.41-.09*warp-t*.009).g;
  float ca=(line*.86+fine*.48+line*fine*.92)*(.79+.65*warp.x);
  float water=exp(min(P.y+6.,0.)*.034);
  float cone=smoothstep(.84,.988,normalize(D).z);
  float lamp=flash*cone*(.32+.68*abs(dot(n,v)))/(1.+.005*dist*dist);
  vec3 albedo=C*(.79+.32*b+.155*grit);
  if(blade)albedo*=pigmentLeaf;
  float grain=(relief-.5)*nearby;
  if(bed){
    albedo*=mix(vec3(.74,.83,.81),vec3(1.09,1.01,.86),smoothstep(.19,.76,b))*(1.+.57*grain);
  }else if(stone){
    float patina=smoothstep(.42,.84,n.y+.31*grit+.48*grain)*smoothstep(-48.,-10.,P.y);
    albedo=mix(albedo,vec3(.29,.42,.19)*(.65+.68*b),patina*.68);
    albedo*=1.+1.18*grain;
  }else if(cap||polyp){
    albedo*=1.+.96*grain;
    if(cap)albedo*=.94+.06*sin(texUV.x*64.+grit*3.);
  }else if(hull){
    float oxide=smoothstep(.36,.64,b+.27*grit-grain);
    albedo=mix(albedo*vec3(.47,.73,.88),vec3(.52,.205,.083),oxide)*(1.+grain);
  }
  vec3 fill=mix(vec3(.14,.21,.32),vec3(.27,.55,.68),n.y*.5+.5)*(.46+.46*water);
  vec3 direct=vec3(1.34,1.12,.79)*water*shadow*max(0.,nl+grit*.09)*(.87+ca*2.12*water*effects.z);
  float rim=pow(1.-abs(clamp(dot(n,v),-1.,1.)),3.);
  c=albedo*(fill*(.86+.14*shadow)+direct+lamp*vec3(1.9,1.85,1.68)+glow+(mode==2.?.43:0.));
  if(blade){
    float through=pow(max(dot(v,sun),0.),2.)*(.3+.7*abs(dot(n,sun)));
    c+=pigmentLeaf*water*(.15+through*(.34+.76*shadow))*vec3(1.12,1.02,.58);
    c+=vec3(.20,.35,.12)*rim*water;
  }
  if(mode==3.){
    vec3 skin=texture(rayBase,texUV).rgb;
    vec3 lightMap=texture(rayLight,texUV).rgb;
    float breath=.91+.09*sin(motion.x*2.+texUV.x*6.);
    c=skin*(fill+direct+vec3(.19,.23,.26)+lamp*1.56)+lightMap*breath*motion.z;
  }
  if(mode==2.){
    vec3 pigment=fishLook.x<.5?texture(haloMap,texUV).rgb:(fishLook.x<1.5?texture(glacierMap,texUV).rgb:texture(emberMap,texUV).rgb);
    pigment*=vec3(1.+fishLook.y,.98,1.-fishLook.y);
    c=pigment*(fill+direct*.77+lamp*1.42+vec3(.39,.36,.34));
    c+=vec3(.14,.22,.24)*rim*(.58+.42*fishLook.z);
  }
  if(jewel){
    float y=texUV.x;
    float bands=sin(31.*y+texUV.y*22.+2.4*sin(y*12.+texUV.y*8.));
    float core=.39+.54*y+.031*bands+.18*cos(13.*n.x+7.*n.z);
    float glint=pow(max(0.,dot(reflect(v,n),sun)),38.);
    c=C*(core+.32*nl+.29*lamp)*(.58+.42*smoothstep(.02,.38,y))+mix(C,vec3(1.),.69)*(.62*rim+.92*glint+.22*smoothstep(.73,.8,y));
  }
  float sheen=pow(max(dot(n,normalize(sun-v)),0.),mode==3.?mix(96.,14.,rough):34.);
  c+=sheen*shadow*water*(mode==2.||mode==3.?.48:.084)*vec3(.58,.94,1.);
  c+=vec3(.23,.64,.76)*rim*(.11+water*(.22+.3*shadow)*s);
  c+=vec3(.09,.72,.92)*exp(-abs(dist-pulse)*2.);
  // Optical density depends on the depth along each sightline.
  float midWater=exp(min(0.,.5*(P.y+eye.y)+3.)*.038);
  vec3 attenuation=vec3(.077,.042,.032)*(1.29-.49*midWater);
  vec3 tr=exp(-dist*attenuation-.023*max(dist-24.,0.));
  vec3 scatterColor=fog*mix(.72+.28*midWater,1.,smoothstep(34.,62.,dist));
  c=mix(scatterColor,c,tr);
  if(C.g>C.r*1.3&&C.g>C.b*1.3)c+=vec3(.19,.23,.035)*water*shadow*pow(s,3.)*(1.-nl)*tr;

}
// Integrate light through the water only up to the first visible surface.
float reach=min(dist,25.);
// Project each water sample onto the sun plane. A one-dimensional
// angular lookup produces concentric bands when looking down.
float scatter=0.;
float phase=pow(s,2.1)*smoothstep(-.38,.23,v.y);
if(shallow>.09 && phase>.001 && effects.y>.001){
  float jitter=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  vec2 drift=vec2(.005,-.002)*t;
  vec2 start=projectSun(eye);
  vec2 travel=projectSun(v)*reach;
  vec2 shift=swell(start)*.3;
  for(int i=0;i<10;i++){
    float f=(float(i)+.45+.1*jitter)*.1;
    vec2 sq=start+travel*f;
    float d=textureLod(shade,shadowUV(sq),0.).r;
    float visible=smoothstep(-.004,.004,d+(eye.y+v.y*reach*f-8.)/128.);
    vec2 ribbons=vec2(.89*sq.x-.45*sq.y,.45*sq.x+.89*sq.y)+shift;
    float flux=textureLod(tex,ribbons*vec2(.046,.006)+drift,1.).r;
    flux+=.48*textureLod(tex,ribbons*vec2(.115,.015)-drift,1.5).r;
    scatter+=visible*max(flux-.69,0.)*.1;
  }
}
c+=vec3(.65,.91,.83)*shallow*phase*effects.y*1.54*scatter*(1.-exp(-reach*.11));
// The two luminous arcs tint the surrounding rock and suspended water.
if(eye.z>77.){
  vec3 origin=eye-gateCenter;
  for(int i=0;i<2;i++){
    float along=clamp(-origin.z/(abs(v.z)<.001?.001:v.z),0.,dist);
    vec3 q=origin+v*along;
    float radius=length(q.xy);
    float delta=length(vec2(radius-5.,q.z));
    float halo=.38*exp(-delta*2.1)+.21*exp(-delta*.39);
    float bounce=.38*exp(-.28*length(vec2(length(P.xy-gateCenter.xy)-5.,origin.z+v.z*dist)));
    c+=vec3(.04,.86,1.)*(halo*abs(v.z)+(mode==1.?0.:bounce))*exp(-.04*along);
    origin.z-=2.;
  }
}
c+=vec3(.022,.074,.098)*flash*pow(max(0.,normalize(D).z),15.)*(1.-exp(-.09*dist));
float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,tone.y)*tone.x;
frag=vec4(grade(c)+dither/255.,1.);
}`)
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
gl.useProgram(prog)
const U=Object.fromEntries('eye ori offset t aspect angle mode flash pulse'.split(' ').map(k=>[k,gl.getUniformLocation(prog,k)])),f=(k,x)=>gl.uniform1f(U[k],x)
let data=new Uint8Array(512*512*2),grid=Array.from({length:256},()=>[r(),r(),r()]),cell=(x,y)=>grid[(x&15)+16*(y&15)]
for(let i=0;i<512*512;i++){
let x=i%512/32,y=(i>>9)/32,u=x|0,v=y|0,m=20,h=20,a=0
for(let j=u-1;j<=u+1;j++)for(let k=v-1;k<=v+1;k++){
let [b,c,d]=cell(j,k),l=(j+b-x)**2+(k+c-y)**2
if(l<m){h=m;m=l}else h=min(h,l)
a+=d*max(0,1-abs(x-j))*max(0,1-abs(y-k))}
data[i*2]=a*255;data[i*2+1]=255*exp(-11*(sqrt(h)-sqrt(m)))}
gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,512,512,0,gl.RG,gl.UNSIGNED_BYTE,data);gl.generateMipmap(gl.TEXTURE_2D)
gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
let V=[],I=[],O=[0,0,0]
function vertex(p,n,c,w=0){V.push(...p,...n,...c,w)}
function mesh(){
let vao=gl.createVertexArray(),count=I.length,points=V.length/10;gl.bindVertexArray(vao)
for(let [type,d] of [[gl.ARRAY_BUFFER,new Float32Array(V)],[gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(I)]]){gl.bindBuffer(type,gl.createBuffer());gl.bufferData(type,d,gl.STATIC_DRAW)}
for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i==3?1:3,gl.FLOAT,false,40,i*12)}
V=[];I=[]
return (p=O,a=0,m=0)=>{gl.bindVertexArray(vao);gl.uniform3fv(U.offset,p);f('angle',a);f('mode',m);if(count)gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);else gl.drawArrays(gl.POINTS,0,Math.floor(points*fx[4]/100))}}
function patch(w,h,fn){let start=V.length/10
for(let i=0;i<=h;i++)for(let j=0;j<=w;j++){
let k=start+i*(w+1)+j;fn(j/w,i/h)
if(i*j)I.push(k-w-2,k-w-1,k,k,k-1,k-w-2)}}
patch(1,1,(x,y)=>vertex([2*x-1,2*y-1,0],O,O));const sky=mesh()
for(let i=0;i<2100;i++)vertex([R(16),R(16),R(16)],O,O)
const dust=mesh()




