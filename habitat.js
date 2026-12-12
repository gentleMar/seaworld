// Local colonies use an independent random stream to preserve quest positions.
function seaFan(p,height,angle){
  function branch(base,h,a,d){
    let tip=add(base,[cos(angle)*sin(a)*h,h*cos(a),sin(angle)*sin(a)*h+R(h*.19)])
    let c=d<2?col(0xff874a):col(0xd63535)
    tube(base,tip,h*.078,h*.061,c,-.48,6)
    if(d>0){
      branch(tip,h*(.73+r()*.18),a*.74-.31-R(.23),d-1)
      branch(tip,h*(.76+r()*.17),a*.74+.34+R(.21),d-1)
    }else ball(tip,[.017,.025,.017],col(0xffda87),-.81,5)
  }
  for(let j=-2;j<=2;j++)branch(p,height*.245,j*.54,5)
}
function anemone(p,s){
  for(let i=0;i<44;i++){
    let a=i*2.4,q=s*sqrt(i/44),h=(.32+r()*.48)*s
    let curve=u=>add(p,[cos(a)*q*(.4+.48*u)+.1*s*sin(5*u+a),h*u,sin(a)*q*(.43+.35*u)])
    patch(6,7,(v,u)=>{
      let n=[cos(T*v),.12,sin(T*v)]
      vertex(add(curve(u),mul(n,s*(.059-.029*u))),n,[.55+.44*u,.11+.42*u,.22+.36*u],u*.19)
    })
    ball(curve(1),[.048*s,.055*s,.048*s],col(0xffd79b),.19,5)
  }
}
const originalSeed=seed
seed=372
for(const [x,z,h] of [[-3.5,3.6,1.63],[4.1,4.8,2.05],[-4.2,8,1.42],[3.8,10,1.72],[-2.5,15,1.55],[-3.7,25,2.1],[4,36,2.1]]){
  seaFan(ground(x,z,-.08),h,R(.25))
  anemone(ground(x*.86,z-.33),.64)
}
for(let j=0;j<160;j++){
  let z=2+r()*19,x=(j%2?1:-1)*(1.65+r()*4.8),s=.034+r()**2*.21
  ball(ground(x,z),[s,.64*s,.82*s],col(j%3?0x608b84:0xc3a67f),0,7,.08)
}
anemone(ground(2.42,5.48),.82)
anemone(ground(-3.5,6.8),.88)
seed=originalSeed
scanStatic();const colonies=mesh()

