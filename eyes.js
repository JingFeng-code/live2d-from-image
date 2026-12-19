// R8 eye correction in evaluated canvas coordinates. Restore the runtime buffers after drawing.
export function installLids(player) {
 const sides=['R','L'].map(side=>({
   eye:player.parameters.indexOf('ParamEye'+side+'Open'),
   meshes:['Eyelash','Eyewhite','Irides'].map(k=>player.meshIds.indexOf('ArtMesh'+k+side))
 }))
 if(sides.some(s=>s.eye<0||s.meshes.includes(-1)))return
 const draw=player.draw.bind(player)
 player.draw=()=>{
   const values=player.parameterValues()
   const saved=[]
   try{
     const centers=sides.map(s=>{
       const v=player.meshVertices(s.meshes[0])
       return (Math.max(...v.filter((_,j)=>j%2===0))+Math.min(...v.filter((_,j)=>j%2===0)))/2
     })
     const roll=values[player.parameters.indexOf('ParamAngleZ')]*Math.PI/180
     for(const [j,s] of sides.entries()){
       const q=Math.max(0,Math.min(1,1-values[s.eye]))
       if(q<.001)continue
       for(const [k,m] of s.meshes.entries()){
         const v=player.meshVertices(m)
         saved.push([m,v.slice()])
         const ys=v.filter((_,i)=>i%2===1)
         const cy=(Math.max(...ys)+Math.min(...ys))/2
         for(let i=0;i<v.length;i+=2){
           const height=(v[i+1]-cy)*Math.cos(roll)-(v[i]-centers[j])*Math.sin(roll)
           const lift=15*q+(k===0?.29*q*q*height:0)
           v[i]+=lift*Math.sin(roll)
           v[i+1]-=lift*Math.cos(roll)
         }
       }
     }
     draw()
   }finally{for(const [m,v] of saved)player.meshVertices(m).set(v)}
 }
}
const expressions={
  "smile": {
    "MouthForm": 1,
    "EyeLOpen": 1.13,
    "EyeROpen": 1.13,
    "Cheek": 0.5,
    "BrowLY": 0.3,
    "BrowRY": 0.3,
    "BrowLAngle": 0.2,
    "BrowRAngle": 0.2
  },
  "sad": {
    "MouthForm": -0.89,
    "BrowLAngle": 0.68,
    "BrowRAngle": 0.68,
    "BrowLY": 0.08,
    "BrowRY": 0.08
  },
  "angry": {
    "MouthForm": -0.92,
    "BrowLAngle": -0.72,
    "BrowRAngle": -0.72,
    "BrowLY": -0.42,
    "BrowRY": -0.42
  },
  "surprised": {
    "MouthOpenY": 0.34,
    "BrowLY": 0.9,
    "BrowRY": 0.9
  },
  "shy": {
    "Cheek": 1,
    "MouthForm": 0.4,
    "EyeBallY": -0.4,
    "BrowLAngle": 0.5,
    "BrowRAngle": 0.5
  },
  "sleepy": {
    "EyeLOpen": 0.64,
    "EyeROpen": 0.64,
    "BrowLY": -0.45,
    "BrowRY": -0.45
  },
  "exp_wink": {
    "EyeLOpen": 0,
    "MouthForm": 0.65,
    "BrowRY": 0.3
  },
  "exp_smile": {
    "MouthOpenY": 0.66,
    "MouthForm": 0.8,
    "EyeLOpen": 0.86,
    "EyeROpen": 0.86,
    "Cheek": 0.4
  },
  "exp_surprised": {
    "MouthOpenY": 0.85,
    "MouthForm": 0.3,
    "BrowLY": 0.72,
    "BrowRY": 0.72
  },
  "exp_thinking": {
    "MouthForm": -0.7,
    "BrowLY": 0.42,
    "BrowRY": -0.1
  }
}
export function connectEyes(player){
  installLids(player)
  const defaults = new Map(player.parameterRanges().map(r => [r.id,r.default]))
  const face = new Map()
  for(const props of Object.values(expressions))
    for(const key of Object.keys(props)) face.set(key, defaults.get('Param'+key))
  let last, start, elapsed
  return (name,dt,blinkTime)=>{
    const props=expressions[name] || {}
    if(name!==last){
      start=new Map(face)
      last=name
      elapsed=0
    }
    elapsed+=dt
    for(const key of face.keys()){
      const id='Param'+key
      const end=props[key] ?? defaults.get(id)
      const duration=key==='EyeLOpen' && end===0 ? .12 : .5
      const mix=.5-.5*Math.cos(Math.PI*Math.min(1,elapsed/duration))
      const next=start.get(key)+(end-start.get(key))*mix
      face.set(key,next)
      // One shared blink envelope preserves an intentional wink.
      if(blinkTime!=null && (key==='EyeLOpen'||key==='EyeROpen')){
        const t=blinkTime-.435-(key==='EyeROpen'?.006:0)
        const open=.5-.5*Math.cos(Math.PI*Math.min(1,Math.abs(t)/(t<0?.11:.21)))
        player.rt.p2l_set_parameter_override(player.rig,player.parameters.indexOf(id),next*open,1)
      }
      player.setParameter(id,next)
    }
  }
}
