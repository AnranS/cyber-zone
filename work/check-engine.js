'use strict';
const vm = require('node:vm'), fs = require('node:fs'), path=require('node:path');
const assert=require('node:assert/strict');
const game=vm.runInNewContext(['engine','routes-a','routes-b','world'].map(f=>fs.readFileSync(path.join(__dirname,f+'.js'),'utf8')).join('\n;\n')+'\n;({cars,items,nodes,endings,emptyPack,cost,load,recommended,newRun,routes,encounter,chooseEvent,travel,stopReason,approachHP})');
const {cars,items,nodes,endings,emptyPack,cost,load,recommended,newRun,routes,encounter,chooseEvent,travel,stopReason,approachHP}=game;
const win=['signal','pair','voice','home'];
for(let i=0;i<4;i++){
  const p=recommended(i), c=cars[i];
  if (load(p)>c.slots || cost(i,p)>100000) { console.error('预设超限',i); process.exitCode=1; }
  console.log(c.name,'预设', cost(i,p),load(p)+'/'+c.slots);
}
const all={}, witnesses={}, chancePairs=new Set(), hours=nodes.map(()=>[Infinity,0]);
let random=0x47cd2;
function roll(n){random=(Math.imul(random,1664525)+1013904223)>>>0;return Math.floor(n*random/4294967296)}
function simulate(car,p,seed,mode,rule,repair,count) {
  const s=newRun(car,p,seed);
  const steps=[], events=[];
  for(let n=0;n<16 && s.phase!=='end';n++){
    if(repair && s.hp<=70 && s.p.repair){s.hp+=30;s.p.repair--;}
    if(s.phase==='road'){
      const [lo,hi]=hours[s.stage]; hours[s.stage]=[Math.min(s.hours,lo),Math.max(s.hours,hi)];
      const routesNow=routes(s), i=rule==='safest'?0:rule==='short'?1:roll(2);
      steps.push(i);
      const hits=mode==='rough'?1:mode==='mixed' ? roll(3):0;
      const loot=mode==='good'?1:mode==='perfect'?2:mode==='mixed'?roll(3):0;
      travel(s,i,hits,loot,mode!=='auto');
    }else{
      const [title,body,options]=encounter(s);
      if(s.phase==='chance') events.push(title);
      const list=options.map((o,i)=>o.lock?-1:i).filter(i=>i>=0);
      assert(list.length>0);
      const i=(rule==='random') ? list[roll(list.length)] :list[0];
      steps.push(i);
      chooseEvent(s,i);
    }
  }
  assert.equal(s.phase,'end');
  if(events.length===2)chancePairs.add(events.join(' / '));
  count[s.end]=(count[s.end]||0)+1; all[s.end]=(all[s.end]||0)+1;
  if(s.stage===nodes.length-1){
    const [lo,hi]=hours[s.stage];
    hours[s.stage]=[Math.min(s.hours,lo),Math.max(s.hours,hi)];
  }
  if(!witnesses[s.end] && mode==='auto' && !repair && load(p)<=cars[car].slots && cost(car,p)<=100000)witnesses[s.end]={car,p,seed,mode,rule,repair,steps:steps.join('')};
  assert(s.end in endings);
  if(win.includes(s.end)){
    assert(!stopReason(s));assert(s.stage===6);
  }
  return s;
}
let result=[];
for(let car=0;car<4;car++){
  let row={车:cars[car].name};
  const p=recommended(car);
  for (const [mode,repair] of [['auto',false],['auto',true],['mixed',true],['rough',true],['good',true],['perfect',false]]) {
    const count={};const samples=2400;
    for(let i=0;i<samples;i++)simulate(car,p,i,mode,'random',repair,count);
    row[mode+(repair?'修':'')]=Math.round(1000*win.reduce((a,k)=>a+(count[k]||0),0)/samples)/10;
    if(mode==='auto'&&repair)console.log('修车+随机路线及事件',car,count);
  }
  for(const rule of ['safest','short']) {
    let scenarios=[];
    for(let i=0;i<3;i++){
      const s=simulate(car,p,i,'auto',rule,true,{});
      scenarios.push(s.end+'('+[s.fuel,s.water,s.hp].join(',')+')');
    }
    row[rule]=scenarios.join(' ');
  }
  result.push(row);
}
for(let car=0;car<4;car++)for(let i=0;i<2000;i++){
  const p=Object.assign(emptyPack(),{gas:roll(3),water:roll(4),tape:roll(2),phone:roll(2)});
  if(load(p)>cars[car].slots||cost(car,p)>100000)continue;
  simulate(car,p,i,'auto','random',false,{});
}
console.table(result);
console.log('结局',all);
console.log('事件序列', [...chancePairs]);
console.log('路段小时',hours);
console.log('样本路径',Object.fromEntries(Object.entries(witnesses).map(([k,{car,p,seed,mode,steps}])=>[k,[car,Object.keys(p).map(i=>p[i]).join(''),seed,mode,steps].join('/')])));
assert.deepEqual(Object.keys(witnesses).sort(),Object.keys(endings).sort());
for(const [wanted,{car,p,seed,steps}] of Object.entries(witnesses)){
  const s=newRun(car,p,seed);
  for(const i of steps) s.phase==='road'?travel(s,+i):chooseEvent(s,+i);
  assert.equal(s.end,wanted);
}
for (const car of [0,1,2,3]){
  const s=newRun(car,recommended(car),10);s.stage=5;
  const initial=routes(s);s.flags.code=true;
  console.log('三角标记末段实际节约量',cars[car].name,routes(s).map((r,i)=>[initial[i].fuel-r.fuel,initial[i].water-r.water,initial[i].hp-r.hp,initial[i].hours-r.hours]));
}
const probe=newRun(0,emptyPack(),1);probe.fuel=10;probe.water=3;
travel(probe,0,0,2,true);
console.log('起始油10L，预期消耗11L，拿两箱后',probe.phase,probe.fuel,probe.log[0]);
assert.equal(probe.fuel,7);
assert.equal(probe.water,2);
// Gameplay reports total damage, including any storm penalty. Apply it exactly once.
for(const storm of [true,false]){
  for(const box of [0,1,2]){
    const run=newRun(1,recommended(1),617);
    const r=routes(run)[1],expense={storm,damage:9+(storm?12:0)};
    const {water,fuel,hp}=run;
    travel(run,1,1,box,true,expense);
    assert.equal(run.water,water-r.water+box-(storm?2:0));
    assert.equal(run.hp,hp-r.hp-expense.damage);
    assert.equal(run.fuel,fuel-r.fuel+4*box);
    assert.equal(run.hits,1);
    assert.equal(run.drives,1);
    assert.equal(run.loot,box);
    assert.equal(run.stage,1);
  }
}

// The dash HUD and travel settlement must agree when a hit consumes the last few percent.
for(const hp of [4,5,12,14]){
 const run=newRun(1,recommended(1),461581);
 run.hp=hp;run.stage=4;
 const shown=approachHP(run,0);
 assert.equal(shown,Math.max(0,hp-5));
 assert.equal(run.hp,hp);
 const damage=shown?8:0;
 travel(run,0,0,0,true,{damage});
 assert.equal(run.hp,Math.max(0,shown-damage));
 assert.equal(run.cause==='broke',shown<=damage);
}
