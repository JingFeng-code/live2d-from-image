// R8 eye correction in evaluated canvas coordinates. Restore the runtime buffers after drawing.
export function installLids(player) {
 const sides=['R','L'].map(side=>({
   eye:player.parameters.indexOf('ParamEye'+side+'Open'),
   meshes:['Eyelash','Eyewhite','Irides'].map(k=>player.meshIds.indexOf('ArtMesh'+k+side))
 }))
 if(sides.some(s=>s.eye<0||s.meshes.includes(-1)))return
 player.eyeCoverage=new Map()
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
       const coverage=Math.min(1,Math.max(0,(.86-q)/.09))
       for(const m of s.meshes.slice(1))player.eyeCoverage.set(m,coverage)
       if(q<.001)continue
       for(const [k,m] of s.meshes.entries()){
         const v=player.meshVertices(m)
         saved.push([m,v.slice()])
         const ys=v.filter((_,i)=>i%2===1)
         const cy=(Math.max(...ys)+Math.min(...ys))/2
         for(let i=0;i<v.length;i+=2){
           const height=(v[i+1]-cy)*Math.cos(roll)-(v[i]-centers[j])*Math.sin(roll)
           // Reduce the outer corner slope along the rolled eye axis.
           const outward=(j?1:-1)*((v[i]-centers[j])*Math.cos(roll)+(v[i+1]-cy)*Math.sin(roll))
           const lift=15*q+(k===0?q*q*(.36*height-.119*outward+2*q):0)
           v[i]+=lift*Math.sin(roll)
           v[i+1]-=lift*Math.cos(roll)
         }
       }
     }
     const c=Math.cos(roll),d=Math.sin(roll)
     for(const side of sides){
       const q=Math.max(0,Math.min(1,1-values[side.eye]))
       for(const m of [side.meshes[0],side.meshes[2]]){
         const iris=m===side.meshes[2],closed=!iris&&q>=.84
         const v=player.meshVertices(m),xs=[],ys=[]
         for(let i=0;i<v.length;i+=2){
           xs.push(v[i]*c+v[i+1]*d)
           ys.push(v[i+1]*c-v[i]*d)
         }
         const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2
         const w=Math.max(...xs)-Math.min(...xs),h=iris?(Math.max(...ys)-Math.min(...ys))*.89:closed?18:12-2*q
         const xy=[],uv=[]
         for(let j=0;j<=24;j++){
           const u=j/24,a=x+w*(u-.5)
           const bend=iris?0:(q*5-(closed?13:-1))*(4*u*(1-u)-.5)
           for(const t of [0,1]){
             const b=y+(t-.5)*h+bend+(iris?-.2+2.2*Math.min(0,values[player.parameters.indexOf('ParamEyeBallY')]):10*q*q*(1-q)*4)
             xy.push(a*c-b*d,a*d+b*c);uv.push(u,t)
           }
         }
         player.eyeParts.set(m,{xy,uv,tex:player.eyeBase+(iris?1:closed?2:0)})
       }
     }
     // The original closed-mouth mesh has a central gap. Span its animated bounds.
     const mouth=player.meshIds.indexOf('ArtMeshMouthClose')
     const vertices=player.meshVertices(mouth),xs=[],ys=[]
     for(let i=0;i<vertices.length;i+=2){
       xs.push(vertices[i]*c+vertices[i+1]*d)
       ys.push(vertices[i+1]*c-vertices[i]*d)
     }
     const x0=Math.min(...xs),w=Math.max(...xs)-x0,y0=(Math.max(...ys)+Math.min(...ys))/2
     const form=values[player.parameters.indexOf('ParamMouthForm')]
     const xy=[],uv=[]
     for(let i=0;i<=32;i++){
       const u=i/32,x=x0+w*u
       for(const t of [0,1]){
         const y=y0+(t-.5)*8+(form*(form<0?5.2:3.6)-1.2)*(4*u*(1-u)-.5)
         xy.push(x*c-y*d,x*d+y*c)
         uv.push((163+31*u)/256,(2+8*t)/64)
       }
     }
     player.eyeParts.set(mouth,{xy,uv,tex:player.eyeBase+4})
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
        const t=blinkTime-.435
        const open=.5-.5*Math.cos(Math.PI*Math.min(1,Math.abs(t)/(t<0?.11:.21)))
        player.rt.p2l_set_parameter_override(player.rig,player.parameters.indexOf(id),next*open,1)
      }
      player.setParameter(id,next)
    }
  }
}
