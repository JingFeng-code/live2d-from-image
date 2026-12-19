import {connectEyes} from './eyes.js?v=r8e6'
import {P2LPlayer} from './p2l.js?v=r8e6'
import {BodyFollow,breathValue} from './procedural.js'
const $=s=>document.querySelector(s), stage=$('#stage'), follow=$('#follow'), demo=$('#demo')
const mark=(box,i)=>[...$(box).children].forEach((b,j)=>b.classList.toggle('active',i===j))
for(const [x,y,s] of [[13,18,32],[17,21,13],[80,32,40],[86,27,17],[23,70,24],[72,79,23],[8,57,14],[65,10,15]]){
 const star=document.createElement('i')
 star.textContent='✦'
 star.style.cssText='left:'+x+'%;top:'+y+'%;font-size:'+s+'px'
 $('.sky').append(star)
}
function camera(i){
 stage.classList.toggle('half',i===1)
 stage.classList.toggle('close',i===2)
 mark('#camera',i)
}
;[...$('#camera').children].forEach((b,i)=>b.onclick=()=>camera(i))
;[...$('nav').children].forEach((b,i)=>b.onclick=()=>{
 mark('nav',i)
 $('#actions').hidden=i===1
 $('#params').hidden=!i
})
let background=0
$('#bg').onclick=()=>{
 background=(background+1)%3
 stage.classList.toggle('night',background===1)
 stage.classList.toggle('paper',background===2)
}
function expand(on){
 stage.classList.toggle('big',on)
 document.body.style.overflow=on?'hidden':''
 $('#full').textContent=on?'×':'⛶'
 $('#full').ariaLabel=$('#full').title=on?'退出放大':'放大舞台'
}
$('#full').onclick=()=>expand(!stage.classList.contains('big'))
document.addEventListener('keydown',e=>{if(e.key==='Escape')expand(false)})
async function init(){
 const p=await P2LPlayer.create($('#art'),'p2l_runtime.wasm','rig.p2lrt?v=r8e6')
 p.stop()
 const updateEyes=connectEyes(p)
 const body=new BodyFollow(),rt=p.rt,ranges=p.parameterRanges(),pins=new Map()
 const ids=new Map(p.parameters.map((id,i)=>[id,i]))
 const clips=[null,'Idle','Blink','Nod','Shake','Talk',null]
 const faces=[null,'smile','sad','angry','surprised','shy','sleepy','exp_wink','exp_smile','exp_surprised','exp_thinking']
 if(clips.some(c=>c&&!p.clips.includes(c))||faces.slice(1).some(c=>!p.expressions.includes(c)))throw Error('模型版本不符')
 const durations=[Infinity,12,1.2,1.58,1.67,6.04,Infinity]
 let clip=0,face=0,elapsed=0,time=0,last=performance.now(),auto=false,index=0,until=0
 let tx=0,ty=0,pose=[0,0,0,0],base={}
 function play(i){
  if(i) {tx=ty=0;pins.clear()}
  clip=i;elapsed=0;p.play(clips[i]);mark('#clips',i===0&&!follow.checked?-1:i)}
 function express(i){face=i;mark('#faces',i)}
 function tour(on){
  auto=on;index=0;until=0
  demo.textContent=on?'Ⅱ　停止展示':'▷　自動展示'
  demo.classList.toggle('active',on)
  if(on)pins.clear()
  else{tx=ty=0;play(0);express(0)}
 }
 demo.onclick=()=>tour(!auto)
 function choices(box,labels,action){
  labels.split(' ').forEach((name,i)=>{
   const b=document.createElement('button')
   if(box==='#faces'){
    const img=new Image()
    img.alt='';img.src='faces/'+i+'.png?v=r8e6';b.append(img)
   }
   b.append(name);b.onclick=()=>{if(auto)tour(false);if(action===play&&!i)follow.checked=true;action(i)}
   $(box).append(b)
  })
 }
 choices('#clips','跟隨 待機 眨眼 點頭 搖頭 說話 側傾',play)
 choices('#faces','自然 微笑 難過 生氣 驚訝 害羞 睏倦 眨單眼 開懷 驚喜 思考',express)
 const labels='頭部左右 頭部上下 頭部側傾 臉紅 左眼開合 右眼開合 視線左右 視線上下 虹膜形狀 左眼笑意 右眼笑意 左眼形狀 右眼形狀 左眼瞇起 右眼瞇起 左眉上下 右眉上下 左眉左右 右眉左右 左眉角度 右眉角度 左眉形狀 右眉形狀 嘴角 嘴巴開合 母音Ａ 母音Ｉ 母音Ｕ 母音Ｅ 母音Ｏ 嘴部左右 嘴唇寬度 嘴唇上提 雙唇緊閉 嘴唇前伸 左嘴角 右嘴角 左唇寬度 右唇寬度 鼓腮 下顎開合 身體轉向 身體前後 肩膀側傾 軀幹傾斜 身形比例 呼吸 胸部上下 胸部左右 左臂擺動 右臂擺動'.split(' ')
 const controls=ranges.map(({id,min,max},i)=>{
  const row=document.createElement('label'),input=document.createElement('input'),out=document.createElement('button')
  row.title=id;input.type='range';input.min=min;input.max=max;input.step=(max-min)/500
  input.oninput=()=>{if(auto)tour(false);pins.set(i,+input.value)}
  out.title='恢復自動控制';out.onclick=e=>{e.preventDefault();pins.delete(i)}
  row.append(labels[i],input,out);$('#sliders').append(row)
  return {input,out}
 })
 $('#reset').onclick=()=>{
  pins.clear();tour(false);follow.checked=true;camera(0);background=2;$('#bg').click()
  pose.fill(0);p.resetSimulation()
 }
 function move(e){
  if(!follow.checked||clip||auto||e.target.closest('button'))return
  const r=stage.getBoundingClientRect()
  tx=2*(e.clientX-r.left)/r.width-1;ty=1-2*(e.clientY-r.top)/r.height
 }
 stage.onpointermove=stage.onpointerdown=move
 stage.onpointerleave=e=>{if(!auto&&e.pointerType!=='touch')tx=ty=0}
 stage.onpointercancel=()=>{if(!auto)tx=ty=0}
 follow.onchange=()=>{if(auto)tour(false);tx=ty=0;play(0)}
 function next(){
  if(index===16){tour(false);return}
  if(index<6){play(index+1);express(0);until=time+([3,1.2,1.58,1.67,6.04,4.91][index])+.25}
  else{play(0);express(index-5);until=time+2.15}
  index++
 }
 function tick(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;time+=dt;elapsed+=dt
  if(auto&&time>=until)next()
  if(clip&&elapsed>=durations[clip])play(0)
  if(auto){tx=clip?0:.87*Math.sin(time*1.45);ty=clip?0:.68*Math.sin(time*.96)}
  const a=clip===6?Math.sin(elapsed*1.28):0
  const target=[3*a,-3*a*a,14*a,10*a]
  for(let i=0;i<4;i++)pose[i]+=(target[i]-pose[i])*(1-Math.exp(-dt/.065))
  rt.p2l_clear_parameter_overrides(p.rig)
  for(const [key,v] of Object.entries(base))p.setParameter(key,v)
  p.setParameter('ParamBreath',breathValue(time))
  for(let i=0;i<3;i++)p.setParameter('ParamAngle'+'XYZ'[i],pose[i])
  updateEyes(faces[face],dt,clip===2?elapsed:null)
  for(const [i,v] of pins)rt.p2l_set_parameter_override(p.rig,i,v,1)
  const manualGaze=clip!==0||!follow.checked||[0,1,2,6,7].some(i=>pins.has(i))
  // Compensate the extra roll of the ±30° rig against the ±15° reference.
  if(!manualGaze){
   const prev=p.parameterValues()
   p.setParameter('ParamAngleZ',prev[0]*prev[1]/40)
  }
  p.lookAt(manualGaze?0:tx,manualGaze?0:ty);p.behaviors(((clip>0&&clip<6)||pins.has(4)||pins.has(5)?0:1)|(manualGaze?0:4));p.update(dt);p.draw()
  const vals=p.parameterValues()
  base=body.step(dt,{X:vals[ids.get('ParamAngleX')],Y:vals[ids.get('ParamAngleY')],Z:clip===6&&!pins.has(2)?pose[3]/.33:vals[ids.get('ParamAngleZ')]})
  if(!$('#params').hidden)controls.forEach(({input,out},i)=>{
   if(!pins.has(i))input.value=vals[i]
   out.textContent=vals[i].toFixed(2);out.classList.toggle('active',pins.has(i))
  })
  requestAnimationFrame(tick)
 }
 play(0);express(0);$('#loading').hidden=true
 requestAnimationFrame(tick)
}
init().catch(error=>{console.error(error);$('#loading').textContent='無法載入模型，請確認瀏覽器支援 WebGL，並重新整理。'})
