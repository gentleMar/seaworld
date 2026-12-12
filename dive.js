const motionUniform=gl.getUniformLocation(prog,'motion')
let t=0,last=performance.now(),eye=[0,-5,0],yaw=0,pitch=-.06,active=false,started=false,light=false,scan=-9,quality=1
function frame(now){
if(started&&!active&&!dirty){last=now;requestAnimationFrame(frame);return}
let dt=min(.085,(now-last)/1000);last=now
if(active||!started)t+=dt
swim(t);if(active)update(dt);if(active||!started)flora.update(dt)
dirty=false;quality=min(fx[0]*.01,2880/innerWidth,1800/innerHeight);let w=Math.round(innerWidth*quality),h=Math.round(innerHeight*quality)
if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h;gl.viewport(0,0,w,h)}
if(view==='graphics')$('info').textContent=w+' × '+h+'　/　WebGL 2'
gl.uniform3f(effectsUniform,fx[1]*.01,fx[2]*.01,fx[3]*.01)
gl.uniform3f(toneUniform,fx[5]*.01,fx[6]*.01,fx[4]*.01)
gl.uniform3fv(U.eye,eye);gl.uniform3f(U.ori,yaw,pitch,0);f('aspect',w/h);f('t',t);f('flash',+light);f('pulse',t-scan<2?(t-scan)*36:-10)
gl.clear(gl.DEPTH_BUFFER_BIT);sky(O,0,1)
for(let [[x,z],draw] of chunks){
let dx=x-eye[0],dz=z-eye[2],d=hypot(dx,dz)
if(d<85&&(d<32||dx*sin(yaw)+dz*cos(yaw)>-21||abs(pitch)>1))draw()}
features();if(eye[2]<92)colonies();flora.draw()
for(let o of items)if(!o.taken&&len(sub(o.p,eye))<55)gems[o.type%3](o.p,o.p[0]*.62+o.p[2]*.39)
for(const a of animals)if(len(sub(a.p,eye))<43)schools[a.kind].drawFish(a)
for(const m of patrols)if(len(sub(m.p,eye))<75)aster.draw(m)
gl.enable(gl.BLEND)
gl.depthMask(false)
gl.blendFunc(gl.SRC_ALPHA,gl.ONE)
for(const o of items)if(!o.taken&&len(sub(o.p,eye))<36)sky(o.p,o.type,6)
if(eye[2]>28&&eye[1]<-8)polypLight(O,0,7)
gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
if(fx[4])dust(O,0,4);gl.depthMask(true);gl.disable(gl.BLEND)
requestAnimationFrame(frame)}
requestAnimationFrame(frame)




