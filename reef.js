const luminousTips=[]
const up=[0,1,0],solid=[],chunks=[]
function ball(p,size,c,w=0,k=10,rough=0){
patch(k,Math.ceil(k*.6),(u,v)=>{
let a=u*T,b=(v-.5)*PI,n=[cos(a)*cos(b),sin(b),sin(a)*cos(b)],s=1+rough*(sin(5*n[0]+p[0])*cos(6*n[1])+sin(4*n[2]))
vertex(add(p,n.map((x,i)=>x*size[i]*s)),unit(n.map((x,i)=>x/size[i])),mul(c,.83+.17*n[1]),w)})}
function tube(a,b,s,e,c,w=0,k=7){
let d=unit(sub(b,a)),u=unit(cross(d,abs(d[1])>.9?[1,0,0]:up)),v=cross(d,u)
patch(k,1,(x,y)=>{let n=add(mul(u,cos(T*x)),mul(v,sin(T*x)));vertex(add(y?b:a,mul(n,y?e:s)),n,mul(c,.72+y*.28),w)})}
const depth=z=>10+cl((z-19)/54)*25+cl((z-73)/52)*54
function floor(x,z){return -depth(z)+1.35*sin(.21*x+.11*z)*sin(z*.25)+.38*sin(x*.52-z*.41)+.14*cos(x*1.5+z*.54)+cl((z-40)/55)*min(39,x*x*.065)+cl((abs(x)-49)/28)*6}
const ground=(x,z,h=0)=>[x,floor(x,z)+h,z]
function rock(p,s){
  const base=col(r()<.5?0x315761:0x4a6869)
  function surface(a,b){
    const y=sin(b),x=cos(a)*cos(b),z=sin(a)*cos(b)
    const k=1+.084*sin(5*x+p[0])*cos(6*y)+.064*sin(6*z+2*x)+.037*sin(y*19+x*3+p[2])
    return add(p,[x*s[0]*k,y*s[1]*(.98+.08*cos(4*x+z)),z*s[2]*k])
  }
  const n=s[0]>1.5?22:12
  patch(n,n*.5+2,(u,v)=>{
    const a=u*T,b=(v-.5)*PI,q=surface(a,b),e=.012
    const normal=unit(cross(sub(surface(a,b+e),surface(a,b-e)),sub(surface(a+e,b),surface(a-e,b))))
    const moss=normal[1]>.52&&p[2]<60
    vertex(q,normal,mul(moss?col(0x60895b):base,.81+.15*sin(q[1]*12+q[0])+.22*v),-20)
  })
  solid.push([p,s])
}
function coral(p,h,c,d=3){
for(let j=0;j<3;j++){
let b=add(p,[R(h*.83),h*(.46+r()*.57),R(h*.35)])
tube(p,b,h*.125,h*.072,c,-.47,6)
if(d)coral(b,h*.62,c,d-1)
else ball(b,[h*.114,h*.15,h*.114],mul(c,1.6),-.38,4)}}
const meadow=[]
// Low-cost navigation reserve for the shoals, discarded before drawing.
function weed(p,h,c,k){
let a=r()*T
patch(2,k,(x,y)=>{
let b=a+y*5,d=(x-.5)*h*(k>5?.048:.17)*(.15+sin(PI*y)**.6),l=y*h
vertex(add(p,[d*cos(b)+l*.084*sin(a+l),l,d*sin(b)+l*.076*cos(a+l)]),[sin(b),.56,cos(b)],mul(c,(.38+.75*y)*(x==.5?1.27:1)),min(2,l))})}
// Ruffled foliose corals have a raised growth rim and radial ridges.
function plate(p,a,c){
  tube(add(p,[0,-.28*a,0]),p,.17*a,.26*a,mul(c,.54),-.18,8)
  // The curled lip rolls under the cap. The last rings form the shaded underside.
  patch(48,11,(u,j)=>{
    const i=Math.round(j*11),v=i<=7?i/7:[1.012,.99,.75,0][i-8]
    const t=u*T,phase=t*7+p[0],r=a*v*(.89+.09*cos(phase)+.06*sin(3*t))
    const y=a*(.18*v*v+.066*v*sin(phase)+.027*v*cos(t*13)+.014*v*sin(24*t+p[2])-(i>7?[.019,.045,.07,.12][i-8]:0))
    const tilt=i<8?-.36*v:i===8?1:.42
    const n=unit([tilt*cos(t)+.19*sin(phase),i<8?1:i===8?0:-1,tilt*sin(t)+.21*cos(phase)])
    const pigment=i>=7&&i<=9?col(0xffc69b):mul(c,(i>9?.36:.44+.48*v)*(.91+.09*cos(13*t)))
    vertex(add(p,[r*cos(t),y,r*sin(t)]),n,pigment,-30-v)
  })
}
function garden(p,s){
let q=r(),c=col(q<.25?0xff5835:q<.49?0xff9a32:q<.7?0xf14992:0x9959e0)
if(q<.49)coral(p,s*.62,c,2)
else if(q<.7)for(let i=0;i<6;i++){
let b=add(p,[R(s*.51),(.35+r())*s,R(s*.42)]),a=s*(.08+r()*.12)
tube(p,b,a*.5,a,c,-.36);tube(b,add(b,[0,.045,0]),a,a*.73,col(0xffc49e),-.42)
tube(add(b,[0,.045,0]),b,a*.73,0,mul(c,.24))}
else for(let i=0;i<6;i++){let a=s*(.27+r()*.47);plate(add(p,[R(s*.42),i*s*.135,R(s*.4)]),a,mul(c,1+i*.095))}}
for(let X=-90;X<90;X+=30)for(let Z=-60;Z<180;Z+=30){
patch(60,60,(u,v)=>{let x=X+30*u,z=Z+30*v,y=floor(x,z),n=unit([floor(x-.25,z)-floor(x+.25,z),.5,floor(x,z-.25)-floor(x,z+.25)])
vertex([x,y,z],n,mul(col(z>72?0x456073:0xbdd3b7),.86+.13*sin(x*.53+z*.55)+R(.055)),-10)})
for(let j=0;j<28;j++){
let x=X+r()*30,z=Z+r()*30,s=.36+r()**2*3
if(abs(x)<4&&z>-5&&z<138)continue
if(z<18&&z>-4&&abs(x)<13)continue
let h=s*(.44+r()*(z>50?2:.85))
rock(ground(x,z),[s,h,s*.86])
if(z<58&&j%3==0)garden(ground(x,z,h*.87),1+r())
if(z>60){for(let i=0;i<5;i++){let p=ground(x+R(s),z+R(s),h),b=add(p,[R(.32),r()*2,0]);tube(p,b,.047,.022,col(0x518397));luminousTips.push(b);ball(b,[.14,.24,.14],col(0x52ffea),-1.55,8)}}
}
const nv=V.length,ni=I.length
for(let j=0;j<54;j++){
let x=X+r()*30,z=Z+r()*30
if(z>64)break
let tall=z>23&&abs(x)>3&&j%2
for(let k=0;k<(tall?4:8);k++){
  const p=ground(x+R(.56),z+R(.56),-.12),h=tall?4+r()*10:.49+r()*.99
  weed(p,h,up,tall?18:4)
  if(k===0||tall&&k===2)meadow.push([p[0],p[2],h,seed%628*.01,tall?1+(seed%2):0])
}}
scanStatic();V.length=nv;I.length=ni;chunks.push([[X+15,Z+15],mesh()])}
for(let side of [-1,1])for(let j=0;j<29;j++){
let z=2+r()*16,x=side*(3.7+z*.26+r()*4.5),s=1+r()*2,h=s*(.59+r()*.67)
rock(ground(x,z),[s,h,s]);garden(ground(x,z,h*.88),.81+r()*1.26)}
for(let i=0;i<18;i++)garden(ground(R(4),2+r()*5),.46+r()*.6)
for(let z=46;z<59;z+=2.7)for(let i=0;i<=8;i++){
let a=i*PI/8
rock(ground(6*cos(a),z,7*sin(a)),[2.6,2.25,2.9])}
const wreck=ground(0,69,2.4),gate=ground(0,123,4)
const metal=col(0x995941),gold=col(0xffad46),cyan=col(0x43ffef)
for(let j=0;j<9;j++){
let z=j*1.38
for(let i=0;i<19;i++){
let pt=a=>add(wreck,[4*cos(a)+z*.32,3.4*sin(a),z]),a=i*T/20
if(i>1&&i<9&&j<4&&i>j+1)continue
tube(pt(a),pt(a+T/20),.18,.18,metal,-50)
if(r()<.72)tube(pt(a),add(pt(a),[.44,0,1.4]),.53,.59,i%4?metal:gold,-50)}
}
for(let j=0;j<2;j++)for(let i=0;i<48;i++){
let a=i*T/48,pt=b=>add(gate,[5*cos(b),5*sin(b),j*2])
tube(pt(a),pt(a+T/48),.74,.74,col(0x224459))
tube(pt(a),add(pt(a),[0,0,-.88]),.11,.11,cyan,-2)
tube(add(pt(a),[0,0,-.77]),add(pt(a+T/48),[0,0,-.77]),.054,.054,cyan,-2.3)
if(i%3==0)solid.push([pt(a),[1,1,1]])}
for(let i=0;i<7;i++)solid.push([add(wreck,[1+i*.32,0,2+i*1.42]),[3.7,3,1.6]])
// Pressure hatches, hull ribs, broken antenna and signal beacons.
for(let j=0;j<6;j++){
  const p=add(wreck,[-3.55+j*.42,1.42,3.6+j*1.3])
  ball(p,[.21,.5,.5],col(0xd7b68b),0,14)
  ball(add(p,[-.09,0,0]),[.18,.4,.4],col(0x123953),-.43,14)
}
for(let j=0;j<3;j++){
  const p=add(wreck,[1+j*.92,2.83,6+j])
  const b=add(p,[.52,2.2+j*.82,.5])
  tube(p,b,.14,.06,col(0xe09054))
  tube(add(b,[-1,0,0]),add(b,[1,0,0]),.045,.045,metal)
  ball(b,[.12,.16,.12],gold,-2)
}
for(let j=0;j<22;j++){
  const a=T*j/22
  const p=add(wreck,[4*cos(a),3.4*sin(a),0])
  if(j>1&&j<10)continue
  tube(p,add(p,[3.5,0,11]),.094,.094,col(0xc38b60))
}
scanStatic();const features=mesh()
function crystal(c){
  for(let j=0;j<6;j++){
    const dx=R(.31),dz=R(.31),h=.77+r()*.68
    const phase=j*2.4,size=.112+.031*cos(phase),lean=.64
    const rings=[[0,.83],[.08,1],[.74,1],[.77,.95],[.94,.3],[.97,.2]]
    function point(k,i){
      const [y,w]=rings[k],a=i*T/6+phase
      return [dx*(1+y*lean)+size*w*cos(a),-.38+y*h,dz*(1+y*lean)+size*w*sin(a)]
    }
    for(let i=0;i<6;i++)for(let k=0;k<6;k++){
      const A=point(k,i),B=point(k,i+1),C=k===5?[dx*1.64,h-.38,dz*1.64]:point(k+1,i)
      const n=unit(cross(sub(C,A),sub(B,A)))
      patch(1,1,(u,v)=>{
        const q=k===5&&v?C:point(k+v,i+u)
        vertex(q,n,mul(c,.72+.16*cos(i*4+j)+.1*(k+v)/6),-40-(q[1]+.38)/h)
      })
    }
  }
  // A fractured mineral matrix joins the six prisms at their roots.
  for(let i=0;i<11;i++){
    let a=i*2.4,d=.36*sqrt(i/10),s=.145+.042*sin(a*3)
    ball([cos(a)*d,-.415+.036*cos(a*7),sin(a)*d],[s,1.12*s,s*.83],add([.085,.113,.144],mul(c,.17+.09*cos(a))),-20,8,.145)
  }
  return mesh()
}
const gems=[crystal(cyan),crystal(gold),crystal(col(0xc28aff))]
const items=[]
function put(x,z,type,h=.43){items.push({p:ground(x,z,h),type,taken:false})}
for(let [x,z] of [[0,6],[-2,10],[2,14],[0,18],[-1,21],[1,24]])put(x,z,0)
for(let z=28;z<47;z+=4)put(R(2),z,1)
put(-4.6,68,2,2);put(0,122,3,4)
for(let i=0;i<65;i++)put(R(47),R(44),i%2)
// All luminous polyps share a single additive draw.
for(const b of luminousTips)patch(1,1,(x,y)=>vertex(b,[2*x-1,2*y-1,0],O))
const polypLight=mesh()



