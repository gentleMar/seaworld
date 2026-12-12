let keys={},vel=O,hp=100,air=75,level=0,bag=[0,0],core=false,won=false,near=null,book=new Set(),tagged=new Set(),message='',noteEnd=0,view='',audio,hum,pan,sonar,impact=0,breath=0
const names=['蓝晶','琥珀矿','远航号 · 航行记录','潮汐之门 · 发射信号'],cap=()=>level?150:75,limit=()=>[20,45,105][level]
function sound(){
if(audio){audio.resume();return}
audio=new AudioContext()
let buffer=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate),d=buffer.getChannelData(0)
for(let i=0;i<d.length;i++)d[i]=R(1)
let src=audio.createBufferSource(),gain=audio.createGain()
src.buffer=buffer;src.loop=true;hum=audio.createBiquadFilter();hum.frequency.value=310;gain.gain.value=.26
src.connect(hum).connect(gain).connect(audio.destination);src.start()
pan=audio.createStereoPanner();pan.connect(audio.destination)}
function ping(a,b,d=.35,v=.15,x=0){
if(!audio)return
let s=audio.createOscillator(),g=audio.createGain(),time=audio.currentTime
s.frequency.value=a;s.frequency.exponentialRampToValueAtTime(b,time+d)
g.gain.value=.001;g.gain.linearRampToValueAtTime(v,time+d*.09);g.gain.exponentialRampToValueAtTime(.0001,time+d)
pan.pan.value=cl(x,-1,1);s.connect(g).connect(pan);s.start();s.stop(time+d)}
function note(msg,n=3){$('toast').innerHTML=message=msg;noteEnd=t+n}
function pause(page=''){
active=false;keys={};view=page;$('panel').className='';$('status').textContent=started?'PAUSED':'LINK ONLINE';document.exitPointerLock?.();audio?.suspend()
$('menu').hidden=!!page;$('hud').hidden=true;$('panel').hidden=!page
if(started)$('go').textContent='继续下潜　→'
let html='<small>PELAGIC　/　潜航手册</small><h3>追踪深海信号</h3>鼠标环视 · WASD 游动 · Shift 加速<br>空格上浮 · C 下潜 · 方向键也可环视<br>E 拾取或观察 · Q 声呐定位 · F 潜灯<br>Tab 制作 · Esc 暂停 · H 帮助 · V 视效设置<p>沿金色航标寻找矿物。上浮至 1 米内补氧并恢复生命。超过耐压深度会持续受伤。遇到巨型生物时熄灯绕行。</p>'

if(page=='craft'){
  const recipes=['扩容气瓶与强化面罩','深潜外骨骼与推进鳍','深潜装备已就绪']
  html='<small>PELAGIC　 /　 EQUIPMENT　 0'+(level+1)+'</small><h3>潜航装备</h3>'+
    '<div class="row"><span>蓝晶　× '+bag[0]+'</span><span>琥珀矿　× '+bag[1]+'</span></div>'+
    '<div class="bay"><small>耐压 '+limit()+' m　 /　供氧 '+cap()+' s</small><br>'+recipes[level]+
    (level<2?'<br>'+['耐压提升至 45 m，供氧延长至 150 秒','耐压提升至 105 m，游速提升 36%'][level]+'<i><em style="width:'+min(100,100*bag[level]/3)+'%"></em></i>'+names[level]+'　'+bag[level]+' / 3':'')+'</div>'+
    '<small>生物图鉴　'+book.size+' / 5　 ·　 已辨认 '+tagged.size+' 条小鱼</small><p>'+([...book].join(' · ')||'靠近生物，按 E 记录观察结果')+'</p>'+
    (level<2?'<button id="make">'+(bag[level]>=3?'制作并装备 [1]':'材料不足')+'</button>':'')
}
if(page=='end')html='<small>SIGNAL RECEIVED　 /　 07</small><h3>回声抵达了海面</h3><p>远航号的最后一段声纹穿过遗迹，沉睡的巨鳐群逐一回应。失联七年的航道，重新出现在海图上。</p>已记录 '+book.size+' 种生物　 ·　 主线完成<br>'
$('panel').innerHTML=html+'<button id="back">返回　→</button>'
$('back').onclick=()=>started?start():pause()
if($('make')){$('make').onclick=craft;$('make').disabled=bag[level]<3}}
function craft(){if(level<2&&bag[level]>=3){bag[level]-=3;level++;air=cap();start();ping(350,1060);note('装备已安装　 /　 耐压 '+limit()+' m')}}
function start(){
sound();started=active=true;view='';$('menu').hidden=$('panel').hidden=true;$('hud').hidden=false
try{cv.requestPointerLock()?.catch(()=>note('按住鼠标拖动视角'))}catch{}}
$('go').onclick=start;$('help').onclick=()=>pause('help')
document.onpointerlockchange=()=>{if(!document.pointerLockElement&&active)pause()}
window.onblur=()=>{if(active)pause()}
document.onmousemove=e=>{if(active&&(document.pointerLockElement||e.buttons)){yaw+=e.movementX*.0023;pitch=cl(pitch-e.movementY*.0023,-1.54,1.54)}}
function use(){
if(!near)return
if(near.label){
  book.add(near.label)
  if(near.fish)tagged.add(near.fish.id)
  note('已记录　 /　 '+near.label+(near.fish?'　'+fishTag(near.fish)+'　 ·　 已辨认 '+tagged.size+' 条':''))
  ping(520,830);return
}
let n=near.type
if(n===3){if(won){note('信号已送达');return}if(core&&level==2){won=true;pause('end')}else note('缺少远航号记录或深潜装备');return}
if(n===2){core=true;note('远航号 07　「那不是海底地震……它们在回应门的歌声。」<br>已获得声纹密钥，前往峡谷尽头。',7)}
else{bag[n]++;note(names[n]+' +1　 /　 库存 '+bag[n])}
near.taken=true;near=null;ping(730,1340)}
onkeydown=e=>{
let k=e.code;if(k=='Tab')e.preventDefault();if(e.repeat)return
if(k=='KeyV'&&view!='graphics'){openGraphics();return}
if(k=='Escape'){pause();return}
if(!active){if(k=='Digit1'&&view=='craft')craft();else if(k=='Enter'||started&&(k=='Tab'||k=='KeyH'))start();return}
keys[k]=1
if(k=='Tab'||k=='KeyH')pause(k=='Tab'?'craft':'help')
if(k=='KeyF')light=!light
if(k=='KeyE')use()
if(k=='KeyQ'){scan=t;ping(1340,320,1.6);note('声呐脉冲　 /　 已锁定最近目标')}}
onkeyup=e=>keys[e.code]=0
function update(dt){
const axis=(a,b)=>(keys[a]||0)-(keys[b]||0)
yaw+=axis('ArrowRight','ArrowLeft')*dt*1.7;pitch=cl(pitch+axis('ArrowUp','ArrowDown')*dt*1.4,-1.54,1.54)
let sy=sin(yaw),cy=cos(yaw),sp=sin(pitch),cp=cos(pitch),fw=[sy*cp,sp,cy*cp],rt=[cy,0,-sy],rush=keys.ShiftLeft||keys.ShiftRight
const thrusting=axis('KeyW','KeyS')||axis('KeyD','KeyA')||axis('Space','KeyC')
moveDiver(dt,fw,rt,axis('KeyW','KeyS'),axis('KeyD','KeyA'),axis('Space','KeyC'),rush)
let depthNow=-eye[1],surface=depthNow<1.1,dist=len(sub(eye,monster)),danger=dist<(light?14:8)
air=cl(air+dt*(surface?20:rush&&thrusting&&effort>.3?-1.55:-1),0,cap())
let loss=(depthNow>limit()?16:0)+(air<=0?12:0)+(danger?19:0)
hp=cl(hp+dt*(surface?14:-loss),0,100)
if(hp<=0){eye=[0,-5,0];stopDiver();air=cap();hp=100;yaw=0;pitch=-.17;note('救援浮标已召回　 /　 物资保留',5)}
hum.frequency.value=120+300*exp(-depthNow/27)+len(vel)*16+flora.drag*min(len(vel),6)*57
if(t>breath){breath=t+(dist<29?2.6:4.3);if(dist<29)ping(105,26,2.45,.35,(monster[0]-eye[0])/15);else ping(170,56,1.44,.05)}
$('veil').style.setProperty('--hurt',loss?'#ff321b99':'transparent')
let required=level<2?level:core?3:2,ready=level<2&&bag[level]>=3
let best=Infinity,goal,close=3.35;near=null
for(let o of items)if(!o.taken){
let l=len(sub(o.p,eye));if(l<close){near=o;close=l}
if(o.type==required&&l<best){best=l;goal=o}}
if(!near){
  // Select the fish closest to the reticle, keep species and individual records separate.
  let bestScore=.905
  for(const a of animals){
    const delta=sub(a.p,eye),d=len(delta)
    if(d>6.5||d<.01)continue
    const score=dot3(delta,fw)/d-.006*d
    if(score>bestScore){near={label:['金环鲷','冰纹梭鱼','橙尾雀'][a.kind],fish:a};bestScore=score}
  }
  if(!near&&len(sub(eye,rayPos))<5)near={label:'星翼鳐'}
  if(!near&&len(sub(eye,monster))<19)near={label:'渊海巨鳐'}
}
let m=$('marker');m.hidden=ready||won||!goal
if(!m.hidden){
let [x,y,z]=sub(goal.p,eye),d=x*sy+z*cy,b=d*cp+y*sp,dx=x*cy-z*sy,dy=y*cp-d*sp
let u=b<.1?(dx>=0?.42:-.42):cl(dx*.62*innerHeight/innerWidth/b,-.42,.42),v=cl(-dy*.62/max(.1,b),-.33,.32)
m.style.left=(50+100*u)+'%';m.style.top=(50+100*v)+'%'
m.innerHTML=(b<0?(u>0?'转向 ››':'‹‹ 转向') :'<span class="target"></span>')+(b<0?'<br>':'')+Math.ceil(best)+' m'+(t-scan<5?' · '+names[required]:'')}
$('task').innerHTML='<small>◇　'+(won?'自由探索':'追踪失联信号')+'</small><br>'+(won?'生物图鉴 '+book.size+' / 5':ready?'Tab　制作升级装备':level<2?'采集'+names[level]+'　'+bag[level]+' / 3':core?'穿越暗谷，激活潮汐之门':'回收沉船航行记录')
instruments(depthNow)
$('hint').innerHTML=near?'[ E ]　'+(near.label?'观察 '+near.label+(near.fish?'　'+fishTag(near.fish)+(near.fish.stress>.35?' · 受惊':''):''):names[near.type]):''
$('toast').innerHTML=loss?danger?'巨鳐逼近　熄灯并避让':air<=0?'缺氧！立即上浮':'超出耐压极限！立即上浮':air<23?'氧气不足　按住空格上浮':t>noteEnd?'':message
}



function fishTag(a){return '#'+String(a.id).padStart(3,'0')}
