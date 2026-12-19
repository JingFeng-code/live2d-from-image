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
    "MouthForm": 0.7,
    "EyeLOpen": 0.91,
    "EyeROpen": 0.91,
    "Cheek": 0.3,
    "BrowLY": 0.22,
    "BrowRY": 0.22
  },
  "sad": {
    "MouthForm": -1,
    "BrowLAngle": 0.45,
    "BrowRAngle": 0.45,
    "BrowLY": -0.12,
    "BrowRY": -0.12,
    "EyeLOpen": 0.88,
    "EyeROpen": 0.88
  },
  "angry": {
    "MouthForm": -1,
    "BrowLAngle": -0.5,
    "BrowRAngle": -0.5,
    "BrowLY": -0.4,
    "BrowRY": -0.4
  },
  "surprised": {
    "MouthOpenY": 0.44,
    "MouthForm": 0,
    "BrowLY": 0.5,
    "BrowRY": 0.5
  },
  "shy": {
    "Cheek": 0.75,
    "MouthForm": 0.4,
    "EyeLOpen": 0.84,
    "EyeROpen": 0.84,
    "BrowLAngle": 0.16,
    "BrowRAngle": 0.16
  },
  "sleepy": {
    "EyeLOpen": 0.4,
    "EyeROpen": 0.4,
    "MouthForm": -0.2,
    "BrowLY": -0.12,
    "BrowRY": -0.12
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
  return (name,dt)=>{
    const props=expressions[name] || {}
    for(const [key,current] of face){
      const id='Param'+key
      const end=props[key] ?? defaults.get(id)
      const tau=key==='EyeLOpen' && props[key]===0 ? .055 : .105
      const next=current+(end-current)*(1-Math.exp(-dt/tau))
      face.set(key,next)
      player.setParameter(id,next)
    }
  }
}
