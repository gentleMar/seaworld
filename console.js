const profiles={
  流畅:[70,0,65,75,25,100,100],
  均衡:[90,65,95,95,65,100,100],
  精细:[100,100,110,105,100,100,100],
  电影:[125,100,140,112,100,108,112]
}
const specs=[['渲染比例',50,150],['柔和阴影',0,100],['体积光',0,180],['水面焦散',0,180],['浮游颗粒',0,100],['曝光',65,145],['色彩饱和度',40,150]]
window.onresize=()=>{dirty=true}
let fx=[...profiles.精细],dirty=true,lastZone=-1
try{const arr=JSON.parse(localStorage.getItem('tide.graphics.2'));if(Array.isArray(arr)&&arr.length===specs.length&&arr.every((v,i)=>Number.isFinite(v)&&v>=specs[i][1]&&v<=specs[i][2]))fx=arr}catch{}
const effectsUniform=gl.getUniformLocation(prog,'effects'),toneUniform=gl.getUniformLocation(prog,'tone')
function openGraphics(){
  pause('graphics')
  const panel=$('panel')
  panel.className='settings'
  panel.innerHTML='<small>PELAGIC　/　DISPLAY</small><h3>视效设置</h3><div id="profiles">'+Object.keys(profiles).map((k,i)=>'<button id="preset'+i+'">'+k+'</button>').join('')+'</div>'+
    specs.map(([k,a,b],i)=>'<label class="row">'+k+'<input type="range" id="range'+i+'" min="'+a+'" max="'+b+'" step="5"><output id="value'+i+'"></output></label>').join('')+
    '<div id="info"></div><div class="actions"><button id="resume">'+(started?'继续潜航':'返回主菜单')+'</button><button id="reset">恢复默认</button></div>'
  function sync(){
    dirty=true
    specs.forEach((_,i)=>{$('range'+i).value=fx[i];$('value'+i).textContent=fx[i]+'%'})
    Object.values(profiles).forEach((arr,i)=>$('preset'+i).className=arr.every((v,j)=>v===fx[j])?'sel':'')
    try{localStorage.setItem('tide.graphics.2',JSON.stringify(fx))}catch{}
  }
  Object.values(profiles).forEach((arr,i)=>$('preset'+i).onclick=()=>{fx=[...arr];sync()})
  specs.forEach((_,i)=>$('range'+i).oninput=e=>{fx[i]=+e.target.value;sync()})
  $('reset').onclick=()=>{fx=[...profiles.精细];sync()}
  $('resume').onclick=()=>started?start():pause()
  sync()
}
$('options').onclick=openGraphics
const zones=['珊瑚浅滩','巨藻森林','断脊航道','静默深渊']
$('ticks').innerHTML=Array.from({length:39},(_,j)=>{
  const angle=(j-19)*10,d=(angle+360)%360
  return angle%30?'':'<span style="left:'+angle*4+'px">'+({0:'N',90:'E',180:'S',270:'W'}[d]||d)+'</span>'
}).join('')
function instruments(depthNow){
  const bearing=(yaw*180/PI%360+360)%360
  let zone=eye[2]<23?0:eye[2]<48?1:eye[2]<85?2:3
  if(zone!==lastZone){$('zone').textContent=zones[zone];$('place').textContent='0'+(zone+1)+'　'+zones[zone];lastZone=zone}
  const angle=((bearing+15)%30)-15
  $('ticks').style.transform='translateX('+(-angle*4)+'px)'
  const base=Math.round(bearing/30)*30
  if($('ticks').children)for(const [i,tick] of Array.from($('ticks').children).entries()){
    const d=(base+(i-6)*30+360)%360
    const text=String({0:'N',90:'E',180:'S',270:'W'}[d]||d)
    if(tick.textContent!==text)tick.textContent=text
  }
  $('bearing').textContent=String(Math.round(bearing)%360).padStart(3,'0')+'°'
  $('meters').textContent=depthNow.toFixed(1)
  $('depth').style.color=depthNow>limit()?'#ff906c':'white'
  $('o2').style.strokeDasharray=230*air/cap()+' 300'
  $('o2').style.stroke=air<23?'#ff855b':'var(--ice)'
  $('air').textContent=Math.ceil(air)
  $('capacity').textContent='/ '+cap()+' s'
  $('health').textContent='生命　'+Math.ceil(hp)+' %'
  $('hpFill').style.width=hp+'%'
  $('pressure').textContent='耐压 '+limit()+' m　'+(light?'灯亮':'灯灭')
}
