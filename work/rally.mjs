import * as T from 'three';
import {expedition,clamp,chase} from './dynamics.mjs';
import {buildCar} from './car.mjs';
import {atmosphere} from './air.mjs';
import {buildTerrain} from './terrain.mjs';

function setup(canvas,gl,sim,opts){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.16,245);
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFShadowMap;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=[1.04,1.15,.99,.94,1.04,1.12][sim.stage];
 const C=sim.chapter,cold=C>0&&C<6,forest=C===1||C===4;
 const mobile=innerWidth<750,night=sim.stage===4,dusk=sim.stage===3;
 let quality=1;
 const resize=()=>{
  const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;
  cam.aspect=w/h;cam.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(1.75,devicePixelRatio,Math.sqrt(2280000/(w*h)))*quality);
  renderer.setSize(w,h,false);
 };
 resize();
 const light=new T.DirectionalLight(night?0xaeccff:dusk?0xffb071:0xffdfb1,1);
 const hemi=new T.HemisphereLight(night?0xabc3f0:0xfff1df,night?0x554138:0xba8061,night?.51:dusk?1.22:1.63);
 const fill=new T.DirectionalLight(night?0x809acb:0xffe9cc,night?.57:1.13);fill.position.set(4,4,7);
 scene.add(hemi,light,light.target,fill);
 light.castShadow=true;
 const size=mobile?1024:2048;
 light.shadow.mapSize.set(size,size);
 Object.assign(light.shadow.camera,{left:-20,right:20,top:22,bottom:-22,near:1,far:105});
 light.shadow.camera.updateProjectionMatrix();light.shadow.bias=-.00019;light.shadow.normalBias=.026;
 if(cold&&!night){
  light.color.set(dusk?0xffc08c:[0,0xfff1c1,0xe8f4ff,0xfff2da,0xd6e8fc,0xcee3ff][C]);
  hemi.color.set(C===1?0xcce4df:0xe0edff);hemi.groundColor.set(forest?0x4e644b:0x9b9c9e);fill.color.set(0xddeaff);
  renderer.toneMappingExposure*=[1,1.02,.9,1.01,.83,.9][C];
 }
 const ground=buildTerrain(scene,sim,opts.images);
 const mist=atmosphere(scene,sim,opts.images,canvas);
 const vehicle=buildCar(sim.car),car=vehicle.root;
 scene.add(car);
 const lamps=new T.SpotLight(0xffdfab,0,65,.47,.6,1.32);
 lamps.position.set(0,1.4,-1.83);lamps.target.position.set(0,-.6,-18);
 car.add(lamps,lamps.target);
 const rear=new T.PointLight(0xff1902,0,3.6,2);rear.position.set(0,.65,2.53);car.add(rear);
 // Contact occlusion stays beneath the suspension even on steep grades.
 const mask=document.createElement('canvas');mask.width=mask.height=128;
 const c=mask.getContext('2d'),g=c.createRadialGradient(64,64,15,64,64,64);
 g.addColorStop(0,'#080302e8');g.addColorStop(.55,'#10060299');g.addColorStop(1,'#11070100');c.fillStyle=g;c.fillRect(0,0,128,128);
 const contact=new T.Mesh(new T.PlaneGeometry(4.26,7.3),new T.MeshBasicMaterial({map:new T.CanvasTexture(mask),depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-2}));
 contact.rotation.x=-Math.PI/2;contact.position.y=.09;car.add(contact);
 let cx=0,cy=0,sy=0,angle=0,carAngle=0,roll=0,dip=0,first=true,frames=0,sampleTime=0;
 const {height,path,slope,crest,state:s}=sim;
 function render(dt,t,intro){
  const d=s.d,x=path(d)+s.x;
  const y=(height(d-1.36,s.x)+height(d+1.36,s.x))*.5;
  const grade=Math.atan((height(d+1.48,s.x)-height(d-1.48,s.x))/2.96);
  const cant=Math.atan((height(d,s.x+.85)-height(d,s.x-.85))/1.7);
  const course=slope(d);
  const blend=(a,b,r)=>first?b:chase(a,b,r,dt);
  const shake=opts.motion?1:.085;
  carAngle=blend(carAngle,-Math.atan(course+clamp(s.vel/Math.max(s.speed,14),-.3,.3)),13);
  car.position.set(x,y+.015,-d);
  car.rotation.set(grade,carAngle,cant,'YXZ');
  ground(t,car);
  vehicle.update({dt,time:t,wind:s.wind,speed:s.speed*(1-intro),steer:s.steer,brake:s.brake,hit:s.hit,rough:s.rough});
  rear.intensity=s.brake||s.hit>.6?3:night?.69:.22;
  lamps.intensity=night?420:forest?192:dusk?162:68*s.visibility;
  const travel=clamp(s.speed/33);
  const aspect=cam.aspect,portrait=clamp((1.16-aspect)/.65);
  const arm=8.62+travel*.91+portrait*1.16-1.22*intro;
  // Follow terrain in the direction of travel, not the steering wheel. Impulses never feed back.
  const yaw=Math.atan(course);
  const look=(path(d+21)-path(d))/21;
  const eyeX=x-Math.sin(yaw)*arm;
  cx=blend(cx,eyeX,9.8);
  cy=blend(cy,crest(d-2)+3.7+.12*travel+portrait*.62,9.8);
  angle=blend(angle,Math.atan(.4*look+.6*course),8.7);
  dip=blend(dip,-.159-.028*portrait+.64*Math.atan((crest(d+16)-crest(d-5))/21),7);
  roll=blend(roll,(-s.vel*.003+(slope(d+7)-course)*.12)*shake,6);
  sy=blend(sy,clamp(s.vel*.061,-.3,.3),6);
  const kick=shake*(s.hit*s.hit*.11+.015*s.rough);
  const orbit=intro*intro;
  cam.position.set(cx-4.9*orbit-sy+kick*Math.sin(62*t),
      cy-1.77*orbit+kick*Math.cos(t*47)+.011*Math.sin(t*19)*shake,
      -d+Math.cos(yaw)*arm);
  cam.rotation.set(dip+.083*orbit+kick*.119*Math.sin(45*t),-angle-orbit*.51,roll+kick*.19*Math.sin(t*33),'YXZ');
  cam.fov=blend(cam.fov,50.9+travel*6.1+portrait*10.5-5*orbit,6);
  cam.updateProjectionMatrix();
  light.position.set(x-32,y+(dusk?16:24),-d-41);
  light.target.position.set(x,y,-d-9);
  light.intensity=(night?.93:dusk?3.75:4.08)*(1-.51*s.visibility);
  mist(cam,car,t,dt);
  if(C===5&&opts.motion){
   const phase=s.elapsed%6.6;
   const flash=s.elapsed>6.59?Math.exp(-phase*4.3):0;
   light.intensity+=flash*(5+sim.risk*4);
   hemi.intensity=(night?.51:dusk?1.22:1.63)+flash*2.5;
  }
  renderer.render(scene,cam);first=false;
  if(!intro&&dt>0&&quality>.69){
   frames++;sampleTime+=dt;
   if(frames>26){
    if(sampleTime>1.02){quality*=.835;resize()}
    sampleTime=frames=0;
   }
  }
 }
 function dispose(){
  const resources=new Set();
  scene.traverse(o=>{
   if(o.geometry&&!o.isSprite)resources.add(o.geometry);
   if(o.material)for(const m of [].concat(o.material)){
    resources.add(m);
    for(const obj of Object.values(m))if(obj?.isTexture)resources.add(obj);
    for(const uni of Object.values(m.uniforms||{}))if(uni.value?.isTexture)resources.add(uni.value);
   }
   if(o.isInstancedMesh)o.dispose();
  });
  for(const a of resources)a.dispose();
  light.shadow.dispose();renderer.dispose();renderer.forceContextLoss()
 }
 return {render,resize,dispose}
}

window.startDrive=function(canvas,opts){
 const sim=expedition(opts),s=sim.state,w=opts.weather;
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
 if(!gl)throw new Error('WebGL 2 unavailable');
 const world=setup(canvas,gl,sim,opts);
 const down=new Set(),pointers=new Map(),off=[];
 const on=(node,event,fn)=>{node.addEventListener(event,fn);off.push(()=>node.removeEventListener(event,fn))};
 const clear=()=>{pointers.clear();down.clear();prior=0};
 const $=id=>document.getElementById(id);
 const groups={left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],brake:['Space','KeyS','ArrowDown'],gas:['KeyW','ArrowUp','ShiftLeft']};
 const pad=document.getElementById('rallyPad');
 const held=k=>groups[k].some(b=>down.has(b))||[...pointers.values()].includes(k);
 const handleKey=e=>{if(e.metaKey||e.altKey||e.ctrlKey||paused)return;
  if(Object.values(groups).some(list=>list.includes(e.code))){e.preventDefault();down.add(e.code)}
 };
 on(window,'keydown',handleKey);
 on(window,'keyup',e=>down.delete(e.code));
 function point(e){
  if(paused||e.button>0)return;
  const el=e.target.closest('[data-steer]');
  if(el||e.target===canvas){
   e.preventDefault();e.target.setPointerCapture?.(e.pointerId);
   pointers.set(e.pointerId,el?.dataset.steer||(e.clientX<innerWidth*.5?'left':'right'));
  }
 }
 on(canvas,'pointerdown',point);on(pad,'pointerdown',point);
 on(canvas,'pointermove',e=>{if(pointers.has(e.pointerId))pointers.set(e.pointerId,e.clientX<innerWidth*.5?'left':'right')});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(window,ev,e=>pointers.delete(e.pointerId));
 on(window,'blur',clear);on(document,'visibilitychange',clear);
 on(window,'resize',world.resize);
 let paused=false,done=false,raf=0,prior=0,t=0,accum=0,endT=0,sinceHud=0,lastMsg='';
 const introSec=opts.motion?1.73:1;
 function display(){
  const elapsed=s.elapsed;
  const left=Math.max(0,sim.length-s.d);
  $('metres').textContent=Math.ceil(left);
  $('deadline').textContent=Math.max(0,s.margin).toFixed(1);
  $('dial').textContent=Math.round(3.6*s.speed*clamp(t/introSec));
  $('dashhp').textContent=Math.max(0,opts.hp-s.damage)+'%';
  $('dashhp').classList.toggle('low',opts.hp-s.damage<=28);
  $('rpm').style.transform='scaleX('+clamp(s.speed/35)+')';
  $('rallyProgress').style.transform='scaleX('+clamp(s.d/sim.length)+')';
  $('raceUI').classList.toggle('urgent',s.margin<7||s.pressure>.69);
  $('raceUI').classList.toggle('impact',s.hit>.66);
  $('raceUI').classList.toggle('blackout',s.storm);
  $('raceUI').classList.toggle('intro',elapsed<2.6);
  $('raceUI').style.setProperty('--haze',(sim.chapter&&sim.chapter!==6?.19:night?.32:.56)*s.visibility**3);
  $('foundBox').textContent=s.loot;
  const alert=$('alert');
  const evade=s.near>0&&(s.warn<.95||s.near<31);
  const cue=(s.kind||'落石')+' '+Math.ceil(s.near)+' m　'+(s.avoid<0?'← 向左避让':s.avoid>0?'向右避让 →':'立即减速');
  const newMsg=s.storm?w.lost:s.damage>=opts.hp?'车况归零':s.done?'通过'+w.goal:evade?cue:s.warn>0?s.notice:s.rough>.48?'陷入'+w.edge+'　驶回路中':Math.abs(s.wind)>2.2?(s.wind<0?'← 强横风':'强横风 →'):s.margin<left/sim.cruise+.9?w.timer+'　加速！':'';
  alert.classList.toggle('imminent',evade&&s.near<s.speed*1.06);
  if(lastMsg!==newMsg){alert.textContent=newMsg;lastMsg=newMsg}
  for(const el of pad.children)el.classList.toggle('pressed',held(el.dataset.steer));
  opts.audio.telemetry?.({chapter:sim.chapter,elapsed:s.elapsed,speed:s.speed*clamp(t/introSec),steer:s.steer,brake:s.brake,rough:s.rough,danger:s.danger,paused});
 }
 const night=sim.stage===4;
 function frame(now){
  if(done||paused)return;
  const dt=prior?clamp((now-prior)/1000,0,.095):0;prior=now;
  if(!document.hidden){
   t+=dt;
   const intro=1-clamp(t/introSec);
   if(!intro&&!s.done){
    const input={turn:Number(held('right'))-Number(held('left')),gas:held('gas'),brake:held('brake')};
    accum+=dt;
    while(accum>=1/100){sim.step(.01,input);accum-=.01}
    while(sim.signals.length)opts.audio.play(sim.signals.shift());
   }
   world.render(dt,t,opts.motion?intro:0);
   sinceHud+=dt;if(sinceHud>=.047||!dt||s.done){display();sinceHud=0}
   if(s.done){
    endT+=dt;
    if(endT>(s.storm?1.85:.77)){
     const r=sim.result();destroy();opts.onFinish(r);return
    }
   }
  }
  raf=requestAnimationFrame(frame);
 }
 function destroy(){
  if(done)return;done=true;cancelAnimationFrame(raf);off.forEach(f=>f());world.dispose()
 }
 on(canvas,'webglcontextlost',e=>{e.preventDefault();if(!done){destroy();opts.failure()}});
 world.render(0,0,opts.motion?1:0);display();
 raf=requestAnimationFrame(frame);
 return {destroy,results:sim.result,pause(){if(done||paused)return;paused=true;clear();cancelAnimationFrame(raf);display()},
  resume(){if(!paused||done)return;paused=false;clear();display();raf=requestAnimationFrame(frame)}}
};
