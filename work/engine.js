/* Expedition rules. Story locations, consumption and events are fictional. */
const cars = [
 {name:'旧城面包车',price:12000,tank:45,rate:14,slots:8,armor:1.55,tag:'轻装挑战',perk:'最省油，但底盘脆弱。多留一套修理工具。'},
 {name:'经典越野车',price:35000,tank:60,rate:18,slots:11,armor:1,tag:'推荐',perk:'车况扎实，油耗和载货空间均衡。适合第一次出发。'},
 {name:'四驱皮卡',price:55000,tank:72,rate:22,slots:14,armor:.86,tag:'大载量',perk:'能带上更多装备。大排量发动机格外耗油。'},
 {name:'重装越野车',price:85000,tank:65,rate:17,slots:10,armor:.52,tag:'高防护',perk:'加装底护板，越野受损减半。留给补给的预算很紧。'}
];
const items = {
 gas:['备用油桶',2500,2,'油量 +20 L','fuel'], water:['桶装饮用水',800,1,'饮水 +6 L','water'], repair:['修理工具',4200,1,'使用后车况 +30','wrench'], tire:['全地形备胎',3000,2,'爆胎时免受损伤','tire'],
 drone:['侦察无人机',12000,2,'侦察盐壳，定位信号','drone'],phone:['卫星电话',15000,1,'联络救援，保障撤离','phone'], tape:['录音机',3800,1,'读取旧磁带里的留言','radio'], tent:['防风帐篷',3200,1,'风暴中节省饮水','tent']
};
const nodes = ['白沙驿站','镜盐滩','红沙沟','旧中继站','七号营地','风蚀古城','西岸接应点'];
const climates=['晴朗','晴朗','沙暴','暮色','星夜','晨曦','晴朗'],temps=[23,37,42,30,9,14,27];
const legs = [
 [['沿着黑色路桩',76,3,4,'旧路虽远，碎石很少。'],['切过砾石坡',54,2,17,'抄近路，底盘会吃点苦头。']],
 [['绕行盐湖外缘',88,4,5,'多带的水终于派上了用场。'],['沿干涸河床前进',61,3,15,'尖锐的盐壳一路扎向轮胎。']],
 [['沿避风谷底走',68,3,7,'穿过风口后，谷底能挡住风沙。'],['追着旧车辙走',49,2,18,'沙墙紧咬车尾，路面已经看不清。']],
 [['跟随架空线',77,3,4,'昏黄的天空下，一根根电杆指向北方。'],['横穿石林',52,2,15,'穿过狭缝，岩壁几乎贴住车身。']],
 [['跟着营地路标',82,4,5,'路上散落着反光路标，夜里也好辨认。'],['走古道近路',59,3,20,'星空下，风把沙丘吹成了一道道坎。']],
 [['沿砂石公路行驶',83,3,6,'公路尽头就是接应车队。'],['穿越最后一片荒滩',57,2,16,'穿过乱石滩，赶在正午之前抵达。']]
];
const endings={
 signal:['最后的回音','你和小满把母带交给了接应车队。磁带的最后，有人对着话筒轻声说，“小满，等爸爸回来，给你听沙子唱歌。”她把那十秒钟放了三遍。','双频共振'],
 pair:['两个人的归途','西岸升起一枚橙色信号弹。小满降下车窗，用力挥着红围巾。车队的名单上，两个人的名字都被画了勾。','守望相助'],
 voice:['被听见的名字','老录音在西岸的扬声器里响起。二十年前那支调查队的每一个人，都在风声里重新报了一次名字。','声音收藏家'],
 home:['穿越罗布泊','地平线上出现一排蓝色的车顶。接应员递来一杯热茶，问你路上怎样。你低头看着手背上的盐霜，忽然不知道该从哪儿说起。','荒漠行者'],
 evac:['接应提前了','你报出了最后一个路标。几个小时后，水平线上亮起两束白光。穿越止步于此，车上的人都平安回家。','及时止损'],
 fuel:['熄火的荒原','油表早就指向了零。发动机咳嗽了两声，车厢里只剩下风的声音。下次出发，多装一桶备用油吧。','最后一滴油'],
 water:['干涸的水壶','水桶里只剩一层沙。你在车门上留了张便条，等待后续车队经过。下次出发，给意外多留些饮水。','望梅止渴'],
 broke:['荒漠抛锚','车轮停在了风里。接应车队听到的最后一句话，是你在找一把扳手。下次记得在车况见底前用修理工具。','底盘收藏家']
};
const emptyPack=()=>Object.fromEntries(Object.keys(items).map(k=>[k,0]));
const cost=(car,p)=>Object.keys(items).reduce((n,k)=>n+p[k]*items[k][1],cars[car].price);
const load=p=>Object.keys(items).reduce((n,k)=>n+p[k]*items[k][2],0);
function recommended(car){
 const p=emptyPack();
 Object.assign(p,[{gas:2,water:2,repair:1,tape:1},{gas:2,water:2,repair:1,tape:1,drone:1,phone:1},{gas:2,water:2,repair:1,tape:1,drone:1,phone:1,tire:1},{gas:1,water:2,repair:1,tape:1}][car]);return p;
}
function newRun(car,p,seed,chapter=0){
 return {chapter,risk:chapter?10:0,passed:[],car,p:{...p},seed,phase:'road',stage:0,km:0,log:[],fuel:cars[car].tank+p.gas*20,water:10+p.water*6,hp:100,clues:[],flags:{},hours:8,loot:0,hits:0,spent:cost(car,p),drives:0};
}
function stamp(s){return '第 '+(Math.floor(s.hours/24)+1)+' 天　'+String(s.hours%24).padStart(2,'0')+':00'}
function entry(s,label,what){s.log.push({time:stamp(s),at:book(s).nodes[s.stage],label,what})}
function routes(s){
 const c=cars[s.car];
 return book(s).legs[s.stage].map(([name,km,w,h,desc,risk=0],i)=>{
  if(!s.chapter){
  if(i&&s.flags.survey&&s.stage===1){h=3;desc='无人机标出了坚实的盐层，大幅降低损伤。'}
  if(i&&s.stage===3&&s.flags.chart){h=4;desc='从卡车里找到的手绘图标出了平缓的石缝。'}
  if(s.stage===5&&s.flags.code){km-=14;w-=2;desc='营地留下的标记帮你省去了 14 公里弯路。'}
  }
  return {name,km,risk,water:w,hp:Math.round(h*c.armor),desc,fuel:Math.ceil(km*c.rate/100),hours:[3,3,4,5,7,3][s.stage]-i};
 });
}
// The final dash happens after the ordinary road. Only travel() commits the cost.
function approachHP(s,index){return Math.max(0,s.hp-routes(s)[index].hp)}
const story=[
 '七号观测站要拆了。你的任务是穿过六段荒漠，把站里的最后一盘录音送到西岸。发车前，电台里传来一个女孩的声音。“七号呼叫……还有人听得见吗？”',
 '湖面把天空照得雪亮。无线电只剩下杂音，南边有一行浅得快看不清的车辙。',
 '沙墙遮住了整个后视镜。红色卡车的驾驶室里已经没有人了，前面还有一处中继站。',
 '入夜前的最后一线阳光落在桌角。远处的营地里，似乎亮起了一点火光。',
 '风小了，星河横过车顶。下一段古道穿过风蚀的城墙，在古城歇到天亮再去西岸。',
 '晨光越过土墙，把远处的公路也照亮了。最后一程，西岸的车队正在等你。'
];
function encounter(s){
 const has=k=>s.p[k]>0, f=s.flags;
 function opt(title,hint,body,effect={},lock=''){return {title,hint,body,effect,lock}}
 if(s.chapter){
  if(s.phase==='chance')return sideEvent(s,opt);
  const event=book(s).events[s.stage-1](s,opt);
  // Vary the position of key choices by chapter and scene. Reopening a save keeps their order.
  const options=event[2],offset=(s.chapter+2*s.stage+Math.floor(s.stage/2))%options.length;
  event[2]=options.slice(offset).concat(options.slice(0,offset));
  return event;
 }
 if(s.phase==='chance'){
  const roll=(s.seed+(s.stage===4?1:0))%3;
  if(roll===0)return ['右后轮的异响','碎石扎进胎壁，轮胎发出细细的漏气声。后备箱里的工具颠得叮当响。',[
   opt('取出备胎','备胎 −1','旧轮胎被绑上了车顶。咯噔声终于停了。',{use:'tire'},has('tire')?'':'需要备胎'),
   opt('用随车胶条补胎','车况 −12','气压勉强稳住了，烂路上还得多留个心眼。',{hp:-12}),
   opt('拆开工具箱修复','工具 −1 · 车况 +10','你顺手紧了紧松动的螺丝。',{use:'repair',hp:10},has('repair')?'':'需要修理工具')]];
  if(roll===1)return ['橙色铁皮箱','半截橙色铁皮箱露在沙面上，箱盖喷着接应车队的标记。锁扣锈死了，得花点工夫。',[
   opt('挖出补给箱','饮水 −1 L · 燃油 +9 L','你从箱子里拎出一个沉甸甸的小油壶。',{water:-1,fuel:9}),
   opt('检查底盘再走','车况 +5','你把一截快掉下来的护板重新固定好了。',{hp:5})]];
  return ['冷却管松了','白汽擦着挡风玻璃往上冒。发动机舱里有股甜丝丝的怪味，管夹不见了。',[
   opt('腾出一点饮水换时间','饮水 −2 L','等机器冷下来后，你用电台上的金属箍锁紧了管线。',{water:-2}),
   opt('卸下备用支架','车况 −8','管线固定住了，后备箱开始吱吱作响。',{hp:-8})]];
 }
 switch(s.stage){
 case 1:return ['盐壳下的蓝色','两行轮印在湖边分开。电台又响了，是那个女孩。“我叫小满。我爸以前就在七号站，你能不能帮我找一盘磁带？”',[
  opt('升起无人机看看','侦察近路 · 记录呼号','画面里出现了灰白色的硬盐带。你把小满的呼号抄在了地图背面。',{flag:'survey',clue:'小满的呼号'},has('drone')?'':'需要无人机'),
  opt('停车，记下她的呼号','饮水 −1 L · 获得线索','你回了两声短音。她也回了两声，像约好了一样。',{water:-1,clue:'小满的呼号'}),
  opt('关掉嘈杂的电台','保留物资','杂音没了。玻璃外面，只有一望无际的白。')]];
 case 2:return ['沙墙里的红卡车','风掀起了路边卡车的篷布，座椅下露出半张手绘图。再过几分钟，这辆车就会被风沙吞没。',[
  opt('扎起防风帐篷，等风小些','保留饮水 · 得到手绘图','风停时，车门已经露了出来。图上有一条穿过石林的小路。',{flag:'chart',clue:'石林手绘图'},has('tent')?'':'需要防风帐篷'),
  opt('挖开车门取图','饮水 −2 L · 得到手绘图','你用袖口抹掉纸上的细沙。几道铅笔线绕开了石林里的陡坡。',{water:-2,flag:'chart',clue:'石林手绘图'}),
  opt('回车里避风','车况 −5','沙子把车身上的漆磨掉了一层。',{hp:-5})]];
 case 3:return ['磁带的另一面','破窗下面压着一只铁盒，里面是七号站的母带。标签上有两排字。“日常观测”和“给小满，十岁生日”。',[
  opt('翻面播放，拷贝留言','收好母带 · 解锁私人录音','二十年前，有人把一把沙慢慢倒进铁盘。男声笑起来，“听，大海。”',{flag:'heard',clue:'生日留言'},has('tape')?'':'需要录音机'),
  opt('将母带装进防水袋','收好母带','铁盒在胸前口袋里轻轻磕了一下。到西岸再找设备吧。',{flag:'sealed',clue:'七号站母带'})]];
 case 4:return ['谁还在七号营地','两声短音后，电台里有人压低声音。“我是小满。车陷住了，我能看见一座倒掉的铁塔。”灯火就在沙丘的另一面。',[
  opt('对照呼号，引她到车边','饮水 −2 L · 带上小满','她钻进副驾驶，怀里还抱着父亲的旧工装。口袋里露出半支铅笔。',{water:-2,flag:'pair'},s.clues.includes('小满的呼号')?'':'缺少小满的呼号'),
  opt('绕过沙丘去接人','燃油 −8 L · 饮水 −2 L','你绕了好大一圈。沙坡下，红围巾正拼命向你挥动。',{fuel:-8,water:-2,flag:'pair'}),
  opt('转报接应队，留下路标','留在原路线','电台另一头传来接应员的声音。“收到，我们去接她。”')]];
 case 5:return ['最后一个路标',f.pair?'小满认出了土墙上歪歪斜斜的三角形。“我爸的记号。他每次出门，都会往家那边画一个角。”':'太阳刚露头，古城的断墙上浮出三角形刻痕。掉漆的补给箱就在墙根下，你还剩一点时间。',[
  opt('沿三角标记找近路','末段少走 14 km · 省水 2 L','一段被沙盖住的路面，一直伸向西岸。',{flag:'code'},f.pair||f.chart?'':'需要同伴或手绘图'),
  opt('取走应急燃油','燃油 +12 L','空桶上留了一行褪色的小字。“遇到下一辆车，记得搭把手。”',{fuel:12}),
  opt('取走饮水和配件','饮水 +3 L · 车况 +10','你收起瓶装水，换掉了一个碎裂的卡扣。',{water:3,hp:10})]];
 }
}
function end(s,key){
 s.fuel=Math.max(0,s.fuel);s.water=Math.max(0,s.water);s.hp=Math.max(0,s.hp);s.end=key;s.phase='end';entry(s,...book(s).endings[key]);
}
function stopReason(s){
 if(s.hp<=0)return 'broke';
 if(s.water<0)return 'water';
 if(s.fuel<0)return 'fuel';
 if(s.chapter&&s.risk>=100)return 'hazard';
}
function check(s){
 const reason=stopReason(s);
 if(reason){s.cause=reason;end(s,reason==='hazard'?'hazard':s.p.phone?'evac':reason);return true}
 return false;
}
function chooseEvent(s,i){
 const o=encounter(s)[2][i];if(!o||o.lock)return;
 const e=o.effect;
 for(const k of ['hp','fuel','water'])s[k]+=e[k]||0;
 s.hp=Math.min(s.hp,100);
 if(e.use)s.p[e.use]--;
 if(e.flag)s.flags[e.flag]=true;
 if(e.clue)s.clues.push(e.clue);
 if(s.chapter)s.risk=Math.max(0,Math.min(100,s.risk+(e.risk||0)));
 entry(s,o.title,o.body+deviation(s,e.risk));
 if(check(s))return;
 s.phase=s.phase==='chance'?'event':'road';
}
function travel(s,index,hits=0,loot=0,manual=false,run=null){
 const r=routes(s)[index];
 const extra=run?.damage??hits*4;
 const damage=r.hp+extra;
 let fuel=r.fuel, water=r.water+(run?.storm?2:0);
 let bonus=loot?(' · 补给箱 ×'+loot+'（每箱 +4 L 油、+1 L 水）'):'';
 s.fuel-=fuel;s.water-=water;s.hp-=damage;
 s.km+=r.km;s.hours+=r.hours;s.loot+=loot;s.hits+=hits;
 if(manual)s.drives++;
 (s.passed??=[]).push(index);
 const risk=s.chapter?r.risk+(run?.storm?12:0)-loot*3:0;
 if(s.chapter)s.risk=Math.max(0,Math.min(100,s.risk+risk));
 s.stage++;
 if(s.stage===3)s.hours=Math.max(18,s.hours);
 if(s.stage===5)s.hours=Math.max(31,s.hours);
 entry(s,r.name+'　'+r.km+' km',(run?.storm?book(s).lost+'，原地等待道路恢复。额外消耗 2 L 水，车况 −12%。合计 ':'')+'燃油 −'+fuel+' L · 饮水 −'+water+' L · 车况 −'+damage+'%'+(hits?'（含碰撞 ×'+hits+'）':'')+bonus+deviation(s,risk));
 s.fuel+=loot*4;s.water+=loot;
 if(check(s))return;
 if(s.stage===6&&s.chapter){end(s,book(s).finish(s));return}
 if(s.stage===6){const f=s.flags;end(s,f.pair?(f.heard?'signal':'pair'):(f.heard?'voice':'home'));return}
 s.phase=[2,4].includes(s.stage)?'chance':'event';
}
