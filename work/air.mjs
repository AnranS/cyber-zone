import * as T from 'three';
import {clamp,randomStream} from './dynamics.mjs';
const V=T.Vector3;
function smoke(){
 const w=128,c=document.createElement('canvas');c.width=c.height=w;
 const g=c.getContext('2d'),im=g.createImageData(w,w),rand=randomStream(29);
 const grid=Array.from({length:4096},rand);
 function fb(x,y){
  let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
  const r=(dx,dy)=>grid[((i+dx)&63)+((j+dy)&63)*64];
  return (1-b)*((1-a)*r(0,0)+a*r(1,0))+b*((1-a)*r(0,1)+a*r(1,1));
 }
 for(let i=0;i<w*w;i++){
  const x=(i%w)/w,y=Math.floor(i/w)/w;
  const v=.46*fb(5*x,5*y)+.32*fb(x*11,y*11)+.17*fb(x*25,y*25)+.05*fb(x*57,y*57);
  const a=clamp(1-Math.hypot(x-.5,y-.5)*2);
  im.data.set([255,255,255,255*clamp(a*a*(v*3.6-.48))],i*4);
 }
 g.putImageData(im,0,0);return new T.CanvasTexture(c)
}
export function atmosphere(scene,sim,images,canvas){
 const C=sim.chapter,night=sim.stage===4,cool=C>0&&C<6,forest=C===1||C===4;
 const snowy=C===2, rain=forest||C===5;
 const cloudSky=[1,4,5].includes(C);
 const sunset=sim.stage===3;
 const powers=cool?[1.15,1.22,.92,.67,1,1.1]:[1.15,1.33,.8,.62,1,1.03];
 const skyMap=new T.Texture(night||cloudSky&&!sunset?images.night:!cool||sunset?images.tempest:images.summitSky);
 skyMap.colorSpace=T.SRGBColorSpace;skyMap.needsUpdate=true;
 const par={plate:{value:skyMap},aspect:{value:1},sun:{value:0},horizon:{value:.6},air:{value:0},fogTint:{value:new T.Color()},night:{value:night?1:0},exposure:{value:powers[sim.stage]*(cloudSky&&!night&&!sunset?4.7:1)}};
 const skySample=`
    uniform sampler2D plate;
    uniform float aspect,sun,horizon,air,night,exposure;
    uniform vec3 fogTint;
    vec3 skyRadiance(vec2 v){
      float fy=min(1.46,2.24/aspect);
      float fyScale=min(fy,.8/max(.23,1.-horizon));
      float fx=fyScale*aspect*.37;
      vec2 q=vec2(.465+(v.x-.5)*fx+sun, .135+(v.y-horizon)*fyScale);
      vec3 col=texture2D(plate,q).rgb*exposure;
      float dust=1.-smoothstep(-.024,.172,v.y-horizon);
      col=mix(col, fogTint,clamp(dust*.95+air*air*.46,0.,1.));
      return col;
    }`;
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:par,depthWrite:false,depthTest:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.99999,1.);}',
  fragmentShader:skySample+`
    varying vec2 v;
    void main(){
      gl_FragColor=vec4(skyRadiance(v),1.);
      #include <colorspace_fragment>
    }`
 }));
 sky.renderOrder=-500;sky.frustumCulled=false;scene.add(sky);
 // Match the sky pixel behind each distant ridge instead of a uniform fog colour.
 const pixels={value:new T.Vector2()};
 const rock=scene.getObjectByName('Yardang')?.material;
 if(rock)rock.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,par,{skySize:pixels});
   shader.fragmentShader=skySample+'\nuniform vec2 skySize;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
     #include <fog_fragment>
     float depthInDust=vFogDepth*fogDensity;
     if(depthInDust>.68){
       vec3 aerial=linearToOutputTexel(vec4(skyRadiance(gl_FragCoord.xy / skySize),1.)).rgb;
       gl_FragColor.rgb=mix(gl_FragColor.rgb,aerial,smoothstep(.68,1.7,depthInDust));
     }`);
 };
 const airTint=[0,0x9ab3a5,0xabcddd,0xc5d9dd,0x7b9ba2,0x8d9caf,0xf0b674];
 const tint=new T.Color(C&&!night?(sunset?0xc58b74:airTint[C]):night?0x44485a:[0xcc8954,0xe3b77e,0xb86d39,0xc57842,0x384053,0xdb9255][sim.stage]);
 const fog=scene.fog=new T.FogExp2(tint,.012);
 const skyColor=new T.Color(night?0x161f38:cool?(forest?0x92a7a5:snowy?0xe2f0fb:0x9eb4c6):C?0xe49442:0xb96326);
 // Windblown sand in world space plus a narrow dust plume from each rear tire.
 const rnd=randomStream(sim.seed^38);
 const tex=smoke();
 const cloud=(color,additive=false)=>{
   const mesh=new T.Sprite(new T.SpriteMaterial({map:tex,color,blending:additive?T.AdditiveBlending:T.NormalBlending,transparent:true,fog:false,toneMapped:false,depthWrite:false}));
   scene.add(mesh);return mesh;
 };
 const plume=Array.from({length:46},(_,i)=>{
  const p=cloud(cool?(snowy?0xf4fbff:forest?0x918b75:0xc8bfa2):night?0xb09b8d:i%3===0?0x99522b:0xffc079);
  p.visible=false;return {p,t:1,off:i%2?1:-1}
 });
 const veil=Array.from({length:17},(_,i)=>{
  const p=cloud(night?0x828797:cool?(snowy?0xddefff:0xadbebc):i%4?0xe19a58:0x784022);
  return {p,a:rnd(),b:rnd(),c:rnd(),r:rnd()}
 });
 const spray=new Float32Array(780*3);
 const grains=new T.BufferGeometry();grains.setAttribute('position',new T.BufferAttribute(spray,3));
 const grit=new T.Points(grains,new T.PointsMaterial({color:cool?0xedfaff:night?0xd3b07e:0xffdfa5,transparent:true,opacity:.6,depthWrite:false,size:snowy?.057:.024}));
 grit.frustumCulled=false;scene.add(grit);
 const bits=Array.from({length:780},()=>[rnd(),rnd(),rnd()]);
 let lastD=0,cur=0;
 const drops=new Float32Array(560*6);
 let rainMesh;
 if(rain){
  const lines=new T.BufferGeometry();
  lines.setAttribute('position',new T.BufferAttribute(drops,3).setUsage(T.DynamicDrawUsage));
  rainMesh=new T.LineSegments(lines,new T.LineBasicMaterial({color:0xc0ebff,transparent:true,opacity:.26,depthWrite:false}));
  rainMesh.frustumCulled=false;scene.add(rainMesh);
 }
 const color=new T.Color();
 return (cam,car,t,dt)=>{
  const s=sim.state,h=s.visibility,intense=s.storm?1:h;
  color.copy(tint).lerp(skyColor,clamp((intense-.44)*1.65));
  fog.color.copy(color);fog.density=s.storm?.103:[.0093,.018,.0046,.0043,.014,.0082,.008][C]+intense*intense*[.022,.019,.016,.007,.015,.015,.021][C];
  if(rainMesh){
   rainMesh.material.opacity=(C===4?.34:C===5?.26:.16)*(.64+sim.risk*.57+intense*.3);
   for(let i=0;i<560;i++){
    const [x,y,z]=bits[i],k=i*6;
    const a=car.position.x+((x-t*.22+64)%1-.5)*32;
    const b=car.position.y+((y-t*(1.45+z*.37)+128)%1)*13-1;
    const e=cam.position.z-2-((z-s.d/31+128)%1)*31;
    drops[k]=a;drops[k+1]=b;drops[k+2]=e;
    drops[k+3]=a-.065;drops[k+4]=b-.185-z*.149;drops[k+5]=e+.045;
   }
   rainMesh.geometry.attributes.position.needsUpdate=true;
  }
  pixels.value.set(canvas.width,canvas.height);
  par.air.value=intense;par.aspect.value=cam.aspect;par.fogTint.value.copy(color);
  const dir=cam.getWorldDirection(new V());par.sun.value=clamp(dir.x*.27,-.058,.088)+(s.d/sim.length)*.015;
  par.horizon.value=.5-dir.y*.5/Math.tan(cam.fov*Math.PI/360);
  for(const {p,a,b,c,r} of veil){
   const d=s.d+6+c*102;
   const u=((a+t*(.12+.15*r))%1);
   p.position.set(sim.path(d)+(.64-u)*88,sim.crest(d)+b*b*9,-d);
   p.scale.set(38+r*25,5+13*r+intense*5,1);
   p.material.opacity=(C===3?.33:1)*(.09+.29*intense*intense)*Math.sin(u*Math.PI)*(.55+b);
   p.material.rotation=.12*Math.sin(t*.65+a*18);
  }
  for(let i=0;i<780;i++){
   const [x,y,z]=bits[i];
   spray[i*3]=car.position.x+(((x-t*(.45+z*.25))%1+1)%1-.5)*32;
   spray[i*3+1]=car.position.y+((snowy?(y-t*.35+64)%1:y)-.19)*9+Math.sin(t*3+y*18)*.55;
   spray[i*3+2]=cam.position.z-((z-s.d*.026+2048)%1)*38;
  }
  grains.attributes.position.needsUpdate=true;grit.material.opacity=rain?.11:snowy?.75:.18+intense*.57;
  for(let i=0;i<Math.min(12,Math.floor((s.d-lastD)/.33)*2);i++){
   const a=plume[cur++%plume.length];
   const src=new V(a.off*.84,.27,1.76).applyQuaternion(car.quaternion).add(car.position);
   a.p.position.copy(src);a.t=0;a.p.visible=true;
   a.vel=(rnd()*1.5+1.4)*a.off-s.vel*.2;a.up=.8+rnd()*2;a.k=rnd();a.intensity=(rain?.29:C===3?.66:1)*(.43+s.slip*.22+intense*.16);
   if(i%2)lastD+=.33;
  }
  for(const a of plume){
   if(a.t>=1)continue;
   a.t+=dt*(1.33+.8*a.k);a.p.position.x+=dt*(a.vel-1.4*a.t);
   a.p.position.y+=a.up*dt;a.p.position.z-=dt*s.speed*.17;
   const k=.6+Math.sqrt(a.t)*(2.8+2*a.k);
   a.p.scale.set(k*1.3,k*.98,1);a.p.material.opacity=a.intensity*clamp(1-a.t);
   a.p.material.rotation=a.k*10+a.t*1.6;
  }
 };
}
