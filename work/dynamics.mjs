// The simulation is in metres and seconds. A section of road is the exposed final dash of each leg.
export const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(v,h));
export const mix=(a,b,k)=>a+(b-a)*k;
export const chase=(a,b,hz,dt)=>mix(a,b,1-Math.exp(-hz*dt));
export function randomStream(n){return ()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296)}
export function expedition({stage=0,route=0,seed=1,car=1,hp=100,chapter=0,risk=0}){
 const rnd=randomStream((seed+chapter*5289+5381+stage*51+route*883)>>>0);
 const phi=rnd()*6.28,sign=rnd()>.5?-1:1;
 const length=(route?445:525)+[0,35,20,10,45,65][stage];
 const load=clamp(risk/100);
 const glide=chapter===2?.15+load*.2:chapter===4?.08+load*.13:0;
 const sand=chapter===6?1+load*2.35:0;
 const hills=[1,1.52,1.35,.54,1.46,1.19,1.63][chapter];
 const curve=[1,1.16,1.05,.72,1.18,1.03,.89][chapter];
 const cruise=[24,26,25,27][car]-sand;
 const limit=length/cruise+[4,3.4,2.8,3.1,2.7,2.4][stage]-.55*route;
 const path=d=>curve*sign*((route?9:7)*Math.sin(d/39+phi)+12.4*Math.sin(d/83+phi*2.3)+1.2*Math.sin(d/19+phi*.42));
 const slope=d=>(path(d+1)-path(d-1))*.5;
 const crest=d=>hills*1.38*Math.sin(d/31+phi)+.39*Math.cos(d/13-phi)+Math.sin(d/5.1)*.062+.027*Math.sin(d/1.14-phi);
 function height(d,x){
  let edge=clamp((Math.abs(x)-3.7)/7),out=clamp((Math.abs(x)-5)/22);
  const bank=.112*Math.sin(d/12+x*.76)+.053*Math.sin(d/1.46+x*2.1+phi)+.06*Math.cos(d*.7-x*.7);
  const wide=1.1+1.4*Math.sin(d*.11+x*.12)+1.12*Math.cos(d/8.2-x*.414)+.44*Math.sin(d/2.86+x);
  return crest(d)+.014*Math.sin(x*2.4+d*.58)-.0048*x*x*(1-out)+bank*(.08+edge*2)+out*wide;
 }
 const objects=[];const add=(z,x,loot=false,r=1.11)=>objects.push({d:z,x,loot,r,passed:false});
 const count=5+route+Math.floor(stage/2);
 const lanes=[0,2.62,-2.62,0,-2.66,2.66,0,2.5,0];
 let previous=0;
 for(let i=0;i<count;i++){
  const d=78+i*(length-121)/(count-1)+(rnd()-.5)*10;
  let block=(i===0?0:lanes[(i+stage+route)%lanes.length]*sign);
  if(i>0&&block===previous)block=-block;
  previous=block;
  add(d,block,false,.97+rnd()*.47);
  if((i===1||i===count-2))add(d+1,Math.abs(block)<.2?sign*2.75:-Math.sign(block)*2.7,true,.7);
  else if(i>1&&i<count-1&&(route||stage>1)){
   add(d+2.1,Math.abs(block)<.2?2.89*sign:0,false,1.03);
  }
 }
 // Treat adjacent boulders as one obstruction. Recommend a gap that clears both mirrors.
 let order=0;
 for(const o of objects){
  if(o.loot)continue;
  const alt=order++%3!==1;
  o.kind=alt&&[1,4].includes(chapter)?'倒木':alt&&chapter===2?'冰块':'落石';
  const row=objects.filter(b=>Math.abs(b.d-o.d)<6);
  o.clear=[-2.94,0,2.94].filter(x=>row.every(b=>b.loot||Math.abs(x-b.x)>b.r*.78+1.06));
 }
 const state={d:0,x:0,vel:0,speed:17,brake:false,gas:false,steer:0,hit:0,fling:0,rough:0,elapsed:0,avoid:0,
   hits:0,loot:0,damage:0,storm:false,done:false,margin:limit,visibility:0,danger:0,pressure:0,slip:0,wind:0,notice:'',warn:0,near:0};
 const s=state;
 function message(text,secs=1.55){s.notice=text;s.warn=secs}
 const signals=[];
 function step(dt,input){
  if(s.done)return;
  s.elapsed+=dt;s.margin=limit-s.elapsed;
  s.warn=Math.max(0,s.warn-dt);s.hit=Math.max(0,s.hit-dt*1.7);
  s.fling*=Math.exp(-dt*6);s.near=0;s.avoid=0;
  const t=s.elapsed;
  const bend=(slope(s.d+7)-slope(s.d-7))/14;
  const gust=Math.sin(t*.94+phi)*Math.max(0,Math.sin(t*1.76+phi*.7));
  s.wind=gust*[stage===2?1.7:.84,.39,1.35,2.42+load*2.47,.63,1.75+load*1.85,1.66][chapter];
  if(chapter===5&&t%6.6<1.54)s.wind+=(Math.floor(t/6.6)%2?1:-1)*(1.64+load);
  s.brake=input.brake;s.gas=input.gas&&!s.brake;
  const response=[.91,1,.93,1.08][car];
  s.steer=chase(s.steer,input.turn,11*response,dt);
  const edge=clamp((Math.abs(s.x)-3.15)/1.05);
  s.rough=.09+edge*.84+route*.07;
  const target=s.brake?7:(s.gas?cruise+7:cruise);
  const accel=s.brake?19:s.gas?6.8-sand*.33:5.1-sand*.25;
  s.speed+=clamp(target-s.speed,-(s.brake?22-25*glide:4)*dt,accel*dt)-edge*dt*(6.5+sand*1.6);
  s.speed=Math.max(7,s.speed);
  const dx=s.steer*(5.85+Math.min(1,s.speed/22)*1.6)*response;
  const drift=clamp(-bend*s.speed*s.speed*.16,-1.3,1.3)+s.wind*.74;
  s.vel=chase(s.vel,dx+drift+s.fling,(s.brake?10:7)*response*(1-glide)-edge*1.65,dt);
  s.x+=s.vel*dt;
  if(Math.abs(s.x)>4.24){s.x=4.24*Math.sign(s.x);s.vel*=.17}
  s.d+=dt*s.speed;
  s.slip=clamp((Math.abs(s.vel)*.065+Math.abs(bend)*s.speed*.49)*s.speed/24+edge*.3);
  s.pressure=clamp(1-(s.margin-(length-s.d)/cruise)/5);
  s.danger=clamp(.11+s.d/length*.44+s.pressure*.3+.32*clamp(1-s.margin/6)+(stage===2?.14:0));
  s.visibility=clamp((chapter===1?.21*load:chapter?.12*load:0)+.16+s.danger*.64+.09*Math.sin(s.elapsed*1.8)+.19*clamp(1-s.margin/4),0,.97);
  for(const o of objects){
   if(o.passed)continue;
   const gap=o.d-s.d;
   if(gap<Math.max(51,s.speed*2.16)&&gap>1.94&&!o.loot&&Math.abs(o.x-(s.x+s.vel*.12))<o.r*.78+1.08){
    if(!s.near||s.near>gap){
     s.near=gap;s.kind=o.kind;
     const aim=s.x+s.vel*.14;
     if(o.clear.length){
      const safe=o.clear.reduce((a,b)=>Math.abs(a-aim)<=Math.abs(b-aim)?a:b);
      s.avoid=Math.sign(safe-s.x);
     }
    }
    if(!o.warned&&gap<45){signals.push('warn');o.warned=true}
   }
   if(gap>1.94)continue;
   o.passed=true;
   if(Math.abs(s.x-o.x)<(o.loot?1.67:o.r*.78+.87)){
    o.touched=true;
    if(o.loot){s.loot++;message('应急物资　油 +4 L · 水 +1 L');signals.push('loot')}
    else{
      const penalty=Math.max(2,Math.round((s.speed/26)**1.6*[10,8,7,5][car]));
      o.impact={time:s.elapsed,speed:s.speed,side:Math.sign(o.x-s.x||-1)};
      s.damage+=penalty;s.hits++;s.hit=1;s.speed=Math.max(6.8,s.speed*.44);
      s.fling=Math.sign(s.x-o.x||1)*4.8;
      message('撞击　车况 −'+penalty+'%');signals.push('hit');
    }
   }
  }
  if(s.margin<=0&&s.d<length){
    s.storm=true;s.damage+=12;signals.push('storm');message('道路封闭　车况 −12% · 饮水 −2 L',3);
  }
  if(s.d>=length||s.storm||s.damage>=hp){s.done=true;s.near=0}
 }
 function result(){return {hits:s.hits,loot:s.loot,damage:s.damage,storm:s.storm,margin:s.margin,left:Math.max(0,length-s.d)}}
 return {chapter,risk:load,height,path,slope,crest,step,objects,signals,state,stage,car,seed,route,length,limit,result,cruise};
}
