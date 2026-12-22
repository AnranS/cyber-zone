// Run with node work/check-drive.mjs. This tests physics at the fixed step used by rally.mjs.
import {strict as assert} from 'node:assert';
import {expedition} from './dynamics.mjs';
const seeds=[0,1,291,7919,94630,12345678,0x39bc9604,0xbee0ef19];
const dt=.01, cars=['面包车','经典越野','皮卡','重装'], lanes=[-2.7,0,2.7];
const table={}, verdicts=[], margin={gap:Infinity,clearance:Infinity}, risks=[];
const variants=[];
for(let car=0;car<4;car++)for(let stage=0;stage<6;stage++)for(let route=0;route<2;route++)for(const seed of seeds)variants.push({car,stage,route,seed});
function gates(sim) {
  const groups=[];
  for(const o of sim.objects){
    if(!groups.length || o.d-groups.at(-1).d>5)groups.push({d:o.d,rocks:[],box:null});
    if(o.loot)groups.at(-1).box=o;else groups.at(-1).rocks.push(o);
  }
  for(const [i,g] of groups.entries()){
    g.lanes=lanes.map(x=>({x,gap:Math.min(...g.rocks.map(a=>Math.abs(x-a.x)-(.78*a.r+.87)))}))
      .filter(l=>l.gap>0);
    assert(g.lanes.length>=1);
    if(g.box)assert(g.lanes.some(l=>Math.abs(l.x-g.box.x)<1.67));
    if(i>0)margin.gap=Math.min(margin.gap,g.d-groups[i-1].d);
    margin.clearance=Math.min(margin.clearance,Math.max(...g.lanes.map(l=>l.gap)));
    g.end=Math.max(...g.rocks.map(o=>o.d), g.box?.d || 0);
  }
  assert(groups.filter(g=>g.box).length===2);
  return groups;
}
// Only the next gate is observed. Aim for a crate if present, otherwise nearest open lane.
// Commands are discrete key presses, no position or other physics state edits.
function run(o,mode){
  const sim=expedition(o), s=sim.state, gs=gates(sim);
  let input={turn:0,brake:mode==='brake',gas:mode==='floor'||mode==='edge'};
  if(mode==='edge')input.turn=1;
  const assisted=['smooth','simple','rush','late','slow','shortSight'].includes(mode);
  const stepEvery=mode==='smooth'?5:mode==='slow'?30:20;
  const ahead=({smooth:65,late:28,shortSight:20})[mode]??38;
  let target=0, waiting=-1;
  for(let tick=0;!s.done;tick++){
    assert(tick<4000);
    if(assisted&&tick%stepEvery===0){
      const g=gs.find(g=>g.end-s.d>=1.94);
      if(g && g.d-s.d<=ahead && waiting!==g.d){
        target=g.box?.x??g.lanes.reduce((best,l)=>Math.abs(l.x-s.x)<Math.abs(best.x-s.x)?l:best).x;
        waiting=g.d;
      }
      const delta=target-(s.x+s.vel*.17+s.steer*.64);
      input.turn=Math.abs(delta)>(mode==='smooth'?.18:.63)?Math.sign(delta):0;
      input.gas=mode==='rush'||s.margin<(sim.length-s.d)/sim.cruise+.5;
    }
    sim.step(dt,input);
  }
  const result=sim.result();
  assert(Number.isFinite(s.x+s.elapsed+s.speed+s.damage+s.d+s.margin));
  assert(Math.abs(s.x)<=4.241);
  assert(result.loot<=2);assert(result.damage>=0);
  assert(s.storm||s.d>=sim.length||s.damage>=100);
  if(mode==='brake')assert(s.storm&&s.damage>=12);
  sim.step(dt,input); assert.deepEqual(result,sim.result());
  return {...o,...result,mode,won:s.d>=sim.length&&s.damage<100,spare:s.margin,time:s.elapsed};
}
function summary(data){
  const mean=func=>Math.round(100*data.reduce((n,v)=>n+Number(func(v)),0)/data.length)/100;
  const pct=func=>Math.round(1000*data.filter(func).length/data.length)/10;
  return {n:data.length,完赛:pct(s=>s.won),沙暴:pct(s=>s.storm),无损双箱:pct(s=>s.won&&s.loot===2&&!s.hits),平均撞击:mean(s=>s.hits),车损:mean(s=>s.damage),补给:mean(s=>s.loot),用时:mean(s=>s.time),剩秒:mean(s=>s.spare)};
}
for(const car of [0,1,2,3]){
  const damage=speed=>{
    const sim=expedition({car,stage:1,route:0,seed:233});
    const obj=sim.objects[0];assert.equal(obj.x,0);
    Object.assign(sim.state,{d:obj.d-1.95,speed});
    sim.step(dt,{gas:speed>24,brake:speed<=7,turn:0});
    assert.equal(sim.state.hits,1);
    return sim.state.damage;
  };
  const row=[7,17,26,31].map(damage);
  assert(row[0]<row[3]);assert(row.every((v,i)=>!i||v>=row[i-1]));
  risks.push({car:cars[car],...Object.fromEntries(row.map((v,i)=>[[7,17,26,31][i]+'m/s',v]))});
}
for(const mode of ['idle','brake','floor','edge','simple','rush','smooth','late','slow','shortSight']){
  const data=variants.map(o=>run(o,mode));
  table[mode]=summary(data);
  verdicts.push(...data);
}
console.table(risks);console.table(table);console.log('最少间距与最小安全余量',margin);
for(const mode of process.argv.includes('--details') ? ['idle','simple','rush','smooth','late','slow','shortSight'] : []){
  const data=verdicts.filter(s=>s.mode===mode);
  console.log(mode);
  console.table([0,1,2,3].map(car=>({car:cars[car],...summary(data.filter(s=>s.car===car))})));
  console.table([0,1,2,3,4,5].map(stage=>({stage,...summary(data.filter(s=>s.stage===stage))})));
}
const fail=verdicts.filter(s=>s.mode==='smooth'&&(!s.won||s.hits||s.loot!==2));
console.log('精确追线失败样本',fail.length,fail.slice(0,3));
assert.equal(fail.length,0,'At least one route failed the controlled no-contact double pickup run');
assert(table.simple.完赛>table.idle.完赛 && table.simple.车损<table.idle.车损);
for(let chapter=1;chapter<7;chapter++){
 const results=variants.map((v,i)=>run({...v,chapter,risk:10+(i%8)*11},'smooth'));
 console.log('第'+(chapter+1)+'章',summary(results));
 for(const sample of results)assert(sample.won&&sample.loot===2&&!sample.hits,JSON.stringify(sample));
}
const {obstacle}=await import('./hazards.mjs');
for(const kind of ['倒木','冰块'])for(const seed of seeds){
 const o=obstacle(kind,seed,null);
 for(const attr of Object.values(o.geometry.attributes))assert(attr.array.every(Number.isFinite));
 o.geometry.computeBoundingSphere();
 assert(o.geometry.boundingSphere.radius<2);
 o.geometry.dispose();o.material.dispose();
}
