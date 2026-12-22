'use strict';
// Ordinary game API only. No direct manipulation of in-run stats, flags or stage.
// node work/check-chapters.js --paths prints reproducible witnesses. Indices are zero-based.
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const code=['engine.js','routes-a.js','routes-b.js','world.js'].map(file=>fs.readFileSync(path.join(__dirname,file),'utf8')).join('\n;\n');
const {cars,expeditions,emptyPack,load,cost,newRun,recommended,encounter,routes,travel,chooseEvent}=vm.runInNewContext(code+';({cars,expeditions,emptyPack,load,cost,newRun,recommended,encounter,routes,travel,chooseEvent})');
const win=['signal','pair','voice','home'], endings=[...win,'hazard','evac','broke','fuel','water'];
assert.equal(expeditions.length,7);
const records=expeditions.flatMap(c=>Object.values(c.endings));
assert.equal(records.length,62);
for(const col of [0,1])assert.equal(new Set(records.map(e=>e[col])).size,62,'重复的结局标题或正文');
const car1=recommended(1);
const packs=[
  [1,car1],
  [1,{gas:1,water:2,tent:1,drone:1,tire:1,tape:1,repair:1}],
  [0,{gas:1,water:3,repair:1,tape:1,tent:1}],
  [1,{phone:1}],
  [2,{water:3}],
  [1,{gas:2}],
  [3,recommended(3)],
  [2,recommended(2)]
].map(([car,p])=>[car,{...emptyPack(),...p}]);
for(const [car,p] of packs)assert(load(p)<=cars[car].slots&&cost(car,p)<=100000);
const range=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const text=s=>typeof s==='string'&&s.trim()&&!/undefined|NaN/.test(s);
const summaries=[];
let fails=0;
for(const c of expeditions.slice(1)){
  const id=c.id;
  const check=(ok,msg)=>{if(!ok){fails++;console.error('FAIL',id,c.name,msg)}};
  for(const key of ['nodes','temps','climates'])check(c[key].length===7,key);
  check(c.legs.length===6&&c.story.length===6&&c.events.length===5,'wrong node count');
  check(c.nodes.every(text)&&c.story.every(text)&&c.climates.every(text),'missing text');
  check(c.temps.every(Number.isInteger),'bad temperature');
  check(c.title.length<=7&&c.nodes.every(n=>n.length>=2&&n.length<=5),'title or node label too long');
  check(Object.keys(c.endings).length===9 && endings.every(k=>c.endings[k]?.length===3&&c.endings[k].every(text)),'endings');
  c.legs.forEach((leg,i)=>{
    check(leg.length===2,'leg '+i);
    for(const [j,[name,km,w,h,d,r]] of leg.entries()){
      check(text(name)&&text(d)&&range(km,j?42:65,j?56:78)&&range(h,j?9:3,j?16:6)&&range(w,2,3)&&Number.isInteger(r),'leg data '+i+'/'+j);
    }
  });
  const seen={road:new Set(),event:new Set(),chance:new Set(),chanceTypes:new Set(),locked:new Set(),all:new Set(),selected:new Set()};
  const samples={},count={};
  function simulate(pack,seed,replay){
    const [car,p]=packs[pack], s=newRun(car,p,seed,id), choices=[];
    const stops=new Set();
    let random=(seed*13891+4485741+id*773)>>>0;
    const pick=n=>Math.floor(n*((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296));
    for(let t=0;t<15&&s.phase!=='end';t++){
      const before=s.stage, phase=s.phase;
      assert.equal(s.passed.length,s.stage);
      if(phase==='road'){
        const rr=routes(s);
        assert.equal(rr.length,2);
        const chosen=replay?replay[t]:(seed<64?(seed>>before)&1:pick(2));
        choices.push(chosen);seen.road.add(before+'/'+chosen);
        const r=rr[chosen];assert([r.fuel,r.km,r.hp,r.hours,r.water,r.risk].every(Number.isFinite));
        travel(s,chosen);
        assert.equal(s.stage,before+1);
        assert.equal(s.passed[before],chosen);
      }else{
        assert(phase==='chance'||phase==='event');
        const [title,desc,opts]=encounter(s);
        assert(text(title)&&text(desc)&&opts.length>=2);
        seen[phase].add(before);
        if(phase==='chance'){assert(!stops.has(title));stops.add(title);seen.chanceTypes.add(title)}
        const valid=[];
        for(const [i,o] of opts.entries()){
          assert(text(o.hint)&&text(o.body)&&text(o.title));
          const key=phase+'/'+before+'/'+o.title;
          seen.all.add(key);
          if(o.lock){
            if(!seen.locked.has(key)){
              const pre=JSON.stringify(s);chooseEvent(s,i);assert.equal(JSON.stringify(s),pre);
              seen.locked.add(key);
            }
          }else valid.push(i);
        }
        assert(valid.length);
        const chosen=replay?replay[t]:valid[pick(valid.length)];
        assert(valid.includes(chosen));
        choices.push(chosen);
        seen.selected.add(phase+'/'+before+'/'+opts[chosen].title);
        chooseEvent(s,chosen);assert.equal(s.stage,before);
      }
      assert([s.hp,s.fuel,s.water,s.risk,s.hours,s.km].every(v=>Number.isFinite(v)&&v>=0));
      assert(s.hp<=100&&s.risk<=100&&Object.values(s.p).every(v=>Number.isInteger(v)&&v>=0));
      assert.equal(s.stage,s.passed.length);
    }
    assert(s.phase==='end'&&endings.includes(s.end));
    assert(s.log.every(l=>text(l.label)&&text(l.at)&&text(l.what)));
    if(win.includes(s.end))assert(s.stage===6&&s.risk<100&&s.hp>0);
    if(s.end==='hazard')assert(s.risk===100);
    if(!replay){
      if(!pack)count[s.end]=(count[s.end]||0)+1;
      if(!samples[s.end]&&(!win.includes(s.end)||pack===0))samples[s.end]={pack,seed,choices};
    }
    return s.end;
  }
  for(let pack=0;pack<packs.length;pack++){
    const n=pack===0?2200:pack===1?560:180;
    for(let seed=0;seed<n;seed++)simulate(pack,seed);
  }
  for(const key of endings){
    const w=samples[key];
    check(!!w,'missing ending '+key);
    if(w){
      assert.equal(simulate(w.pack,w.seed,w.choices),key);
      if(process.argv.includes('--paths'))console.log(c.name,key,'car',packs[w.pack][0],'pack',w.pack,'seed',w.seed,'steps',w.choices.join(''));
    }
  }
  check(seen.road.size===12&&seen.event.size===5&&seen.chance.size===2&&seen.chanceTypes.size===2,'incomplete scene coverage');
  for(const key of seen.all)check(seen.selected.has(key),'unreachable '+key);
  summaries.push({章:c.name,结局数:Object.keys(samples).length,路线:seen.road.size,主事件:seen.event.size,随机事件:seen.chanceTypes.size,已选项:seen.selected.size+'/'+seen.all.size,锁定测试:seen.locked.size,预设成功结局:win.filter(k=>count[k]>0).length,推荐配装模拟:JSON.stringify(count)});
}
console.table(summaries);
if(fails)process.exitCode=1;
