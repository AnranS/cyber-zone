const $=id=>document.getElementById(id),app=$('app'),dlg=$('dialog');
const artImg={};for(const k in art){const img=new Image();img.src=art[k];artImg[k]=img}
const key='cyber.zone.lopnur.v1',readSave=()=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}};
let data={audio:false,motion:!matchMedia('(prefers-reduced-motion:reduce)').matches,manual:true,past:[],found:[],...readSave()};
data.runs??={0:data.run||null};
data.unlocked??={};
let region=expeditions[data.active]||expeditions[0];
let s=data.runs[region.id]||null,screen='',car=1,pack=recommended(1),pathChoice=0,driving=null,activeDialog='',timer,dustFrame,lastAction=null,dialogFocus,readOnly=null;
function storeGame(){
 data.runs[region.id]=s;data.run=data.runs[0]||null;
 try{localStorage.setItem(key,JSON.stringify(data))}catch{toast('浏览器未开放本地存储，关闭页面后进度会丢失')}
}
function toast(str,ms=2700){$('toast').textContent=str;$('toast').className='open';clearTimeout(timer);timer=setTimeout(()=>$('toast').className='',ms)}
const money=v=>'¥ '+v.toLocaleString('zh-CN');
const btn=(a,inner,cl='',attr='')=>'<button type="button" class="'+cl+'" data-act="'+a+'" '+attr+'>'+inner+'</button>';
const mini=(id,icon,label,cl='')=>btn(id,ic(icon,21),'mini '+cl,'aria-label="'+label+'" title="'+label+'"');
const action=(a,label,icon='arrow')=>btn(a,label+ic(icon,22),'action');
function toolsRow(home=false){
 return '<div class="tools">'+mini('audio',data.audio?'audio':'mute',data.audio?'关闭声音':'开启声音')+(home&&document.fullscreenEnabled?mini('expand','expand','切换全屏'):'')+mini(home?'settings':'pause',home?'settings':'pause',home?'游戏设置':'暂停游戏')+'</div>'
}
const flagTag=(txt)=>'<div class="tag"><i></i>'+txt+'</div>';
function root(page,body,scene,keep=false){
 cancelAnimationFrame(dustFrame);
 document.title='赛博禁区 · '+(page==='gallery'?'禁区地图':page==='finish'?book(readOnly).title:region.title);
 if(!keep){document.documentElement.scrollTop=0;app.scrollTop=0}
 screen=page;app.className=page;app.innerHTML=body;SFX.scene(scene);
 if(!keep)app.querySelector('.focus')?.focus({preventScroll:true});
}
function dust(){
 if(!data.motion)return;
 const c=$('dust');if(!c)return;
 const g=c.getContext('2d');let then=0;
 const specks=Array.from({length:135},()=>[Math.random(),.24+Math.random()*.73,Math.random()*.8+.2,Math.random()*2]);
 function loop(t){
  dustFrame=requestAnimationFrame(loop);
  if(t-then<32)return;
  then=t;
  if(c.width!==c.clientWidth||c.height!==c.clientHeight){c.width=c.clientWidth;c.height=c.clientHeight}
  g.clearRect(0,0,c.width,c.height);g.fillStyle=region.id&&region.id<6?'#dfedf7':'#ffc06a';
  for(let [x,y,v,h] of specks){
   let px=((x+100-(t*.000035*v)%1)%1)*c.width,py=y*c.height+Math.sin(t*.001*v+x*63)*14;
   g.globalAlpha=v*(.28+.21*Math.sin(t*.003+x*30));g.fillRect(px,py,h*v*3+.8,h*.65+.4)
  }
 }dustFrame=requestAnimationFrame(loop);
}
function pic(id,tile=0){
 if(!id)return '<div class="viewart sandCover"></div>';
 return '<div class="viewart"><div class="frame regionArt" style="--x:'+((tile%2)*100)+'%;--y:'+(Math.floor(tile/2)*50)+'%;--sheet:var(--region'+id+')"></div></div>';
}
function selectRegion(id){
 if(!expeditions[id])return;
 region=expeditions[id];data.active=id;
 s=data.runs[id]||null;pathChoice=0;readOnly=null;
 storeGame();
}
function foundIn(id){return id?(data.unlocked[id]||[]):data.found}
function gallery(focus=false){
 const resume=s&&s.phase!=='end',n=region.id;
 const choices=expeditions.map((c,i)=>{
  const run=data.runs[i],here=run&&run.phase!=='end';
  const status=here?'第 '+Math.min(6,run.stage+1)+' 段':foundIn(i).some(k=>['signal','pair','voice','home'].includes(k))?'已通关':'';
  return btn('region:'+i,pic(i)+'<small>0'+(i+1)+'</small>'+(status?'<em>'+status+'</em>':'')+'<b>'+c.name+'</b>','destination'+(n===i?' picked':''),'aria-pressed="'+(n===i)+'" aria-label="'+c.name+'"');
 }).join('');
 root('gallery',pic(n)+'<header class="homeHead">'+btn('home',ic('back')+'返回主页','plain')+'<strong>禁区地图</strong>'+toolsRow(true)+'</header>'+
 '<main class="brief">'+flagTag(region.number+'　/　全七章')+'<h2>'+region.title+'</h2><p>'+region.mission+'</p>'+
 '<div class="trailInfo">'+ic('pin',18)+region.nodes[0]+'　›　'+region.nodes[6]+'</div><div class="weatherLine">'+ic('wind',18)+region.guide+'</div>'+
 '<div class="join">'+action(resume?'resume':'new',resume?'继续探险':'开始探险')+btn('trial',ic('car',20)+region.trial,'soft')+'</div></main>'+
 '<div class="places">'+choices+'</div>','home');
 const el=app.querySelector('.picked');
 if(focus)el.focus({preventScroll:true});
 el.parentNode.scrollLeft=el.offsetLeft-(el.parentNode.clientWidth-el.offsetWidth)/2;
}
function home(){
 const resume=s&&s.phase!=='end';
 root('home',(region.id?pic(region.id):'')+'<canvas id="dust" aria-hidden="true"></canvas><header class="homeHead"><div class="brand">'+emblem+'<strong>CYBER ZONE <small>BY ASTRA</small></strong></div>'+toolsRow(true)+'</header>'+
 '<main class="titleblock"><h1><img src="'+logo+'" alt="赛博禁区"></h1>'+
 btn('atlas','<i></i><span>'+region.number+'</span><b>'+region.title+'</b>'+ic('chev',18),'episode')+
 '<div class="mainmenu">'+btn(resume?'resume':'new','<span>'+ic('compass',26)+(resume?'继续探险':'开始探险')+'</span>'+ic('next',27),'start focus')+
 (resume?btn('new','重新出发　/　'+region.nodes[s.stage]+' · '+s.km+' km','reset'):'')+
 '<div class="links">'+btn('atlas',ic('map',20)+'禁区地图<sup>7</sup>','','aria-label="禁区地图"')+'<em></em>'+btn('archive',ic('book',20)+'探险档案')+'</div></div></main>'+
 '<footer>'+btn('help',ic('info',16)+'本作为虚构生存游戏，请勿擅入无人区')+'<div class="demoentry">'+btn('trial',ic('wind',22)+region.trial+ic('chev',16),'trial')+'<span>V 3.1</span></div></footer>','home');dust();
}
function archive(){
 const found=foundIn(region.id),all=region.endings;
 pop('探险档案','<div class="shelf"><h3>'+region.name+'　'+found.length+' / '+Object.keys(all).length+' 个结局</h3><div class="collection">'+Object.entries(all).map(([id,v])=>'<span class="'+(found.includes(id)?'known':'')+'">'+(found.includes(id)?ic('flag',17)+v[0]:ic('lock',15)+'尚未发现')+'</span>').join('')+'</div></div><h3>七章旅程记录</h3>'+(data.past.length?data.past.map((r,i)=>btn('history:'+i,'<span>'+book(r).name+'　/　'+book(r).endings[r.end][0]+'<small>'+cars[r.car].name+'　/　'+r.km+' km</small></span>'+ic('chev',17),'switchrow')).join(''):'<p>探险结束后，你的路线、结局和称号会记录在这里。</p>')+action('atlas','切换章节','map'),'wide');
}
function help(){
 pop('探险手册','<h3>'+region.title+'</h3><p>'+region.mission+' 在禁区地图可以直接进入七个章节，每章都有自己的存档。用 10 万元选好车辆、装载物资，每段从两条路线中选一条，完成六段旅程。</p><h3>'+region.timer+'</h3><p>'+region.guide+(region.id?' 选择路线或处理事件会改变'+region.risk+'。达到 100 时本次旅程结束，即使有卫星电话也无法继续。':'')+'</p><h3>油、水与车况</h3><p>油水自动计入总量。结算时燃油或饮水不足、车况归零都会中断穿越。可以在后备箱使用修理工具，卫星电话可在物资耗尽或车辆损坏时求援。</p><h3>驾驶与选择</h3><p>车辆自动巡航，按方向键或 A、D 转向，W 或 ↑ 加速，空格或 ↓ 刹车。手机长按底部按钮。仪表上的车况已预扣本段基础路损。撞击会掉速，损伤取决于速度和车型。<br><br>橙箱补充 4 L 油和 1 L 水'+(region.id?'，降低 3 点'+region.risk:'')+'。超时损失 12% 车况和 2 L 水'+(region.id?'，额外增加 12 点'+region.risk:'')+'。自动驾驶只结算路线消耗，中途跳过保留已有损伤和补给。</p><p>每次选择后自动保存。驾驶中返回主页或刷新，会从该段起点继续。试驾不影响探险存档。</p><small>本游戏的任务、路线、危险指数与资源数据均属虚构，请勿用作现实活动指引。</small>');
}
function head(back,title,moneyLeft){
 return '<header class="setuphead">'+btn(back,ic('back',20)+title,'plain')+'<div class="balance">剩余预算 <b>'+money(moneyLeft)+'</b></div>'+mini('audio',data.audio?'audio':'mute',data.audio?'关闭声音':'开启声音')+'</header>';
}
function carArt(i){return '<div aria-hidden="true" class="vehicle v'+i+'"></div>'}
function garage(keep=false){
 const c=cars[car];
 root('setup garage',head('home','返回主页',100000-c.price)+
 '<main class="setupbody">'+flagTag('出发准备　01 / 02')+'<h2>选择车辆</h2><p>' +region.name+'　/　你有 10 万元，买完车后用剩余预算采购物资。</p>'+
 '<div class="fleet">'+cars.map((v,i)=>btn('car:'+i,'<div class="carIndex"><span>0'+(i+1)+'</span><small>'+v.tag+'</small></div>'+carArt(i)+'<h3>'+v.name+'</h3><b>'+money(v.price)+'</b><div class="specs"><span>百公里油耗<strong>'+v.rate+' L</strong></span><span>后备箱<strong>'+v.slots+' 格</strong></span></div><i>'+ic('check',17)+'</i>','carcard '+(car===i?'selected':''),'aria-pressed="'+(car===i)+'"')).join('')+'</div>'+
 '<div class="footrow"><p>'+ic('info',18)+c.perk+'</p>'+action('shop','装载物资')+'</div></main>','shop',keep);
}
function shop(keep=false){
 const c=cars[car],used=load(pack),bal=100000-cost(car,pack);
 root('setup shop',head('garage','重新选车',bal)+
 '<main class="setupbody">'+flagTag('出发准备　02 / 02')+'<h2>装载物资</h2><div class="storegrid"><div class="loadout">'+
 carArt(car)+'<h3>'+c.name+'</h3><div class="slots"><span>后备箱</span><b>'+used+' / '+c.slots+' 格</b></div><div class="meter">'+Array.from({length:c.slots},(_,i)=>'<i class="'+(i<used?'full':'')+'"></i>').join('')+'</div>'+
 '<div class="supply">'+ic('fuel',18)+' 燃油 <b>'+(c.tank+20*pack.gas)+' L</b>'+ic('water',18)+' 饮水 <b>'+(10+pack.water*6)+' L</b></div>'+
 '<p>随车含 '+c.tank+' L 油和 10 L 水。全程六段，建议备足 '+Math.ceil(c.rate*4.5)+' L 油、22 L 水。</p></div>'+
 '<div class="catalog"><div class="rack"><strong>驿站补给铺</strong>'+btn('empty','清空')+btn('preset','推荐配装','orange')+'</div>'+
 '<div class="goods">'+Object.entries(items).map(([k,[n,price,space,hint,icon]])=>{
 if(region.id)hint=({drone:'侦察环境，记录线索',tape:'留存声音，调查往事',tent:'休整时降低风险',tire:'应急换胎，改善车况'})[k]||hint;
 const num=pack[k],one=['drone','tape','tent','phone'].includes(k);
 return '<div class="good '+(num?'has':'')+'"><div class="gname">'+ic(icon,23)+'<div><strong>'+n+'</strong><small>'+hint+'</small></div></div><div class="buy"><div><b>'+money(price)+'</b><small>'+space+' 格</small></div>'+
 btn('less:'+k,ic('minus',15),'stepper','aria-label="减少'+n+'" '+(num?'':'disabled'))+'<span>'+num+'</span>'+btn('add:'+k,ic('plus',15),'stepper '+((space+used>c.slots||bal<price)?'muted':''),'aria-label="增加'+n+'" '+(num&&one?'disabled':''))+'</div></div>'
 }).join('')+'</div></div></div><div class="footrow"><p>'+ic('flag',18)+region.mission+'<span class="mobilecap">已装 '+used+' / '+c.slots+' 格 · '+(10+pack.water*6)+' L 水</span></p>'+action('launch','进入'+region.name)+'</div></main>','shop',keep);
}
function hud(){
 const stat=(icon,label,val,unit,warning)=>'<div class="stat '+(warning?'warning':'')+'">'+ic(icon,22)+'<div><small>'+label+'</small><b>'+val+unit+'</b></div></div>';
 return '<header class="hud"><div class="brand">'+emblem+'<strong>' +region.title+'</strong></div><div class="instruments">'+stat('fuel','燃油',s.fuel,' L',s.fuel<=17)+stat('water','饮水',s.water,' L',s.water<=4)+stat('wrench','车况',s.hp,'%',s.hp<=28)+(region.id?stat('wind',region.risk,s.risk,'/100',s.risk>=70):'')+'</div>'+toolsRow()+'</header>'
}
const panorama=()=>s.phase==='chance'?7:s.stage===2&&s.phase==='event'?4:[0,1,2,5,3,6][s.stage];
function pane(n){
 return '<div class="viewart"><div class="frame" style="--x:'+((n%2)*100)+'%;--y:'+(Math.floor(n%4/2)*100)+'%;--sheet:var(--'+(n<4?'stages':'more')+')"></div></div>';
}
function markRoute(t){
 return '<div class="strip">'+region.nodes.map((n,i)=>'<div class="'+(i===t.stage?'here':i<t.stage?'done':'')+'"><i></i><span>'+n+'</span></div>').join('')+'</div>';
}
function eventBody(){
 const [title,desc,choices]=encounter(s);
 return flagTag(s.phase==='chance'?'途中遭遇':'电台日志　0'+s.stage)+'<h2>'+title+'</h2><p class="narrate">'+desc+'</p><div class="events">'+choices.map((o,i)=>btn('choose:'+i,'<div><strong>'+o.title+'</strong><small>'+(o.lock||o.hint+deviation(s,o.effect.risk))+'</small></div>'+ic(o.lock?'lock':'chev',18),'option',''+(o.lock?'disabled':''))).join('')+'</div>';
}
function street(){
 return flagTag('路段　0'+(s.stage+1)+' / 06')+'<h2>前往'+region.nodes[s.stage+1]+'</h2><p class="narrate">'+region.story[s.stage]+'</p>'+
 '<div class="paths">'+routes(s).map((r,i)=>btn('route:'+i,'<div><strong>'+r.name+'</strong><b>'+r.km+' km</b></div><small>'+r.desc+'</small><div class="takes">'+
 ['fuel','water','wrench'].map((k,j)=>'<span class="'+([r.fuel>s.fuel,r.water>s.water,r.hp>=s.hp][j]?'orange':'')+'">'+ic(k,15)+' −'+[r.fuel+' L',r.water+' L',r.hp+'%'][j]+'</span>').join('')+(region.id?'<span class="dangerCost '+(s.risk+r.risk>=100?'orange':'')+'">'+region.risk+' +'+r.risk+'</span>':'')+'</div>','option path '+(i===pathChoice?'selected':''),'aria-pressed="'+(pathChoice===i)+'"')).join('')+'</div>'+
 '<div class="go">'+btn('mode',ic(data.manual?'compass':'car',21)+(data.manual?'手动驾驶':'自动驾驶')+ic('settings',16),'mode')+action('drive','出发')+'</div>';
}
function play(keep=false){
 const t=s.stage,weather=region.climates[t],last=s.log.at(-1);
 root('play',hud()+'<main class="gamegrid"><section class="vista">'+(region.id?pic(region.id,t):pane(panorama()))+
 '<div class="place"><div>'+ic('pin',23)+'<strong>'+region.nodes[t]+'</strong><span>'+s.km+' km</span></div><div>'+stamp(s)+'　'+ic(t===4?'moon':t===2?'wind':'sun',16)+weather+'　'+region.temps[t]+'°C</div></div>'+
 (last?'<div class="snippet">'+ic('radio',19)+'<span>'+last.what+'</span></div>':'')+
 '</section><article class="decision">'+(s.phase==='road'?street():eventBody())+'</article></main>'+
 '<div class="gamefoot">'+btn('track',ic('map')+'路线')+markRoute(s)+btn('bag',ic('box')+'后备箱','bag')+btn('journal',ic('book')+'日志')+'</div>',t===2?'storm':'desert',keep);
 if(!keep&&s.phase==='event')SFX.play('radio');
}
function launch(){
 s=newRun(car,pack,Math.floor(Math.random()*1e8),region.id);pathChoice=0;storeGame();SFX.play('start');play();
}
function update(){
 storeGame();pathChoice=0;
 if(s.phase==='end'){
  data.past.unshift(s);data.past=data.past.slice(0,42);
  const seen=region.id?(data.unlocked[region.id]??=[]):data.found;
  if(!seen.includes(s.end))seen.push(s.end);
  storeGame();SFX.play(s.cause?'lose':'win');result(s);
 }else{play()}
}
let trying=false,fromMap=false;
function trialEnd(r){
  trying=false;driving=null;
  const text=r.damage>=100?'车辆抛锚':r.storm?region.lost:'通过'+region.goal;
  const delta=r.left>0?'离'+region.goal+'还差 '+Math.ceil(r.left)+' 米。':'提前 '+Math.max(0,r.margin).toFixed(1)+' 秒通过。';
  if(fromMap)gallery();else home();pop('试驾结束','<h3>'+text+'</h3><p>'+delta+'碰撞 '+r.hits+' 次，车况 −'+Math.min(100,r.damage)+'%，获得补给 '+r.loot+' 箱。</p><small>试驾不会改动探险存档。</small><div class="pair">'+btn('close',fromMap?'返回地图':'返回主页','soft')+action('trial','再试一次')+'</div>');
}
function conclude(run={},manual=false){
 const {hits=0,loot=0}=run;
 if(trying){trialEnd(run);return}
 driving?.destroy();driving=null;
 travel(s,pathChoice,hits,loot,manual,run);update();
}
function drive(trial=false){
 fromMap=trial&&screen==='gallery';trying=trial;
 if(!trial&&!data.manual){conclude();return}
 const t=trial?{car:1,stage:2,seed:617,hp:100,risk:28}:s;
 const r=trial?1:pathChoice;
 const hp=trial?t.hp:approachHP(t,r);
 if(hp<=0){conclude();return}
 const pad=(act,label,keys)=>'<button type="button" data-steer="'+act+'" aria-label="'+label+'"><b>'+label+'</b><small>'+keys+'</small></button>';
 root('driving','<canvas id="drive" tabindex="-1" aria-label="越野驾驶"></canvas><div id="raceUI" class="intro terrain'+region.id+'">'+
  '<div class="shade"></div><div class="hurt"></div><div class="blown"></div>'+
  '<div class="topdrive"><div class="topleft">'+btn('pause',ic('pause',17),'minipause','aria-label="暂停"')+mini('audio',data.audio?'audio':'mute',data.audio?'关闭声音':'开启声音')+'</div>'+
  '<div class="timer"><div>'+ic('wind',19)+'<span>'+region.timer+'</span><b id="deadline">--</b><small>秒</small></div><div class="countbar"><i id="rallyProgress"></i></div></div>'+
  btn(trial?'exitTrial':'skip',trial?'结束试驾':'跳过驾驶','escape')+'</div>'+
  '<div class="roadID"><small>'+(trial?region.trial:region.nodes[t.stage]+'　›　'+region.nodes[t.stage+1])+'</small><div>'+region.goal+'剩余　<strong id="metres"></strong> m</div></div>'+
  '<div id="alert" aria-live="polite"></div>'+
  '<div class="dash"><div class="speed"><b id="dial">0</b> km/h<div><i id="rpm"></i></div></div>'+
  '<div class="condition"><div>'+ic('wrench',18)+(trial?'车况':'扣损后车况')+' <b id="dashhp"></b></div><div>'+ic('box',18)+'补给 <b id="foundBox">0</b> / 2</div></div></div>'+
  '<div class="startPrompt">' +region.prompt+'</div>'+
  '<div id="rallyPad">'+pad('left','左转','← / A')+pad('right','右转','→ / D')+pad('brake','刹车','空格')+pad('gas','加速','↑ / W')+'</div></div>','drive');
 SFX.play('start');
 const failure=()=>{
  driving=null;trying=false;
  if(trial){if(fromMap)gallery();else home()}else play();
  pop('无法启动 3D 驾驶','<p>当前浏览器未能启动 WebGL 2。请用开启硬件加速的浏览器重试，或使用自动驾驶继续剧情。</p>'+(trial?'':action('auto','自动通过本段')));
 };
 try{
  driving=window.startDrive($('drive'),{chapter:region.id,weather:region,risk:t.risk||0,stage:t.stage,route:r,seed:t.seed+t.stage*37,car:t.car,hp,images:artImg,motion:data.motion,onFinish:r=>conclude(r,true),audio:SFX,failure});
 }catch(e){console.error(e);failure()}
}
function result(t){
 readOnly=t;
 const c=book(t),[title,txt,badge]=c.endings[t.end];
 const why=t.cause?{water:'饮水耗尽',fuel:'燃油耗尽',broke:'车辆损坏',hazard:c.risk+'达到上限'}[t.cause]+'　/　'+(t.end==='evac'?'安全撤离':'穿越中断'):'完成穿越';
 root('finish',(c.id?pic(c.id,t.cause?2:5):'')+'<section class="summary">'+flagTag(c.name+'　探险报告　 /　'+why)+'<h2>'+title+'</h2><p>'+txt+'</p>'+
 '<div class="stats">'+[['行驶距离',t.km+' km'],['旅途用时',(t.hours-8)+' 小时'],['获得称号',badge]].map(v=>'<div><small>'+v[0]+'</small><b>'+v[1]+'</b></div>').join('')+'</div><div class="pair">'+btn('journal',ic('book',18)+'回顾日志','soft')+action('poster','生成战报','save')+'</div>'+
 '<div class="links">'+btn('home',ic('back',18)+'返回主页')+'<em></em>'+btn('replay:'+c.id,ic('compass',18)+'再来一次')+btn('atlas',ic('map',18)+'切换章节')+'</div></section>','end');
}
function pop(title,body,cl=''){
 if(!dlg.open){dialogFocus=document.activeElement;driving?.pause()}
 dlg.className=cl;dlg.innerHTML='<header><h2 id="dtitle">'+title+'</h2>'+mini('close','close','关闭')+'</header><div class="inside">'+body+'</div>';
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
}
function hide(){
 if(!dlg.open)return;
 dlg.close();activeDialog='';dialogFocus?.focus({preventScroll:true});driving?.resume();
}
function toggleSetting(key,label,hint){
 return btn(key,'<div><b>'+label+'</b><small>'+hint+'</small></div><span class="switch '+(data[key]?'on':'')+'"></span>','switchrow','aria-pressed="'+data[key]+'"');
}
function overlay(k){
 activeDialog=k;
 const t=screen==='finish'?readOnly:s;
 switch(k){
 case 'settings':case 'pause':case 'mode':
  pop(k==='settings'?'游戏设置':k==='mode'?'驾驶方式':'暂停探险',
   (k!=='mode'?toggleSetting('audio','环境音乐与音效','风声、短波电台和引擎声')+toggleSetting('motion','动态效果','开场飘沙、驾驶镜头晃动和进场运镜'):'')+
   (driving?'':toggleSetting('manual','手动驾驶',data.manual?region.prompt+'，避开障碍并收集补给。':'自动通过路段，无碰撞，也不会拾取补给。'))+
   (k==='pause'&&trying?'<p>试驾不影响探险存档。自动巡航，按住 W 加速，空格刹车。避开障碍，争取在倒计时结束前通过。</p>':k==='pause'?'<p>每次选择后自动保存。驾驶中返回主页，会从该段起点继续。</p>':'')+
   '<div class="pair">'+(k==='pause'?btn('home',trying?'结束试驾':'保存并返回主页','soft'):k==='settings'?btn('help','玩法说明','soft'):'')+action('close',k==='pause'?'继续游戏':'完成','check')+'</div>');break;
 case 'help':help();break;
 case 'atlas':hide();gallery();break;
 case 'archive':archive();break;
 case 'track':pop('穿越路线',atlas(s)+'<p>'+region.guide+' 当前位于'+region.nodes[s.stage]+'，已行驶 '+s.km+' km。橙色实线是走过的路。</p>'+(s.phase==='road'?'<div class="maproute"><h3>下一站　'+region.nodes[s.stage+1]+'</h3>'+routes(s).map((r,i)=>btn('mapselect:'+i,'<div><strong>'+r.name+'</strong><b>'+r.km+' km</b></div><small>燃油 −'+r.fuel+' L　饮水 −'+r.water+' L　车况 −'+r.hp+'%'+deviation(s,r.risk)+'</small>','option path '+(i===pathChoice?'selected':''))).join('')+'</div>':'<small>处理当前事件后可以选择下一段路线。</small>'),'wide');break;
 case 'journal':pop('行车日志','<div class="timeline">'+[...t.log].reverse().map(l=>'<section><small>'+l.time+'　/　'+l.at+'</small><b>'+l.label+'</b><p>'+l.what+'</p></section>').join('')+'<section><small>第 1 天　08:00　/　'+book(t).nodes[0]+'</small><b>驾驶'+cars[t.car].name+'出发</b><p>本次花费 '+money(t.spent)+'。'+book(t).story[0]+'</p></section></div>');break;
 case 'bag':pop('后备箱','<div class="baglist">'+Object.entries(items).filter(([id])=>!['gas','water'].includes(id)&&s.p[id]).map(([id,[n,price,slot,hint,icon]])=>'<div>'+ic(icon)+'<span>'+n+' × '+s.p[id]+'<small>'+hint+'</small></span>'+(id==='repair'?btn('fix','修车 +30','soft',s.hp===100?'disabled':''):'')+'</div>').join('')+'</div><p>油和水已计入仪表总量。修理工具手动使用，其他物资随事件生效。</p><h3>沿途发现</h3><p>'+(s.clues.join('　／　')||'还没有收集到线索。')+'</p>');break;
 }
}
function redo(f){
 const pos=app.scrollTop;const active=document.activeElement?.dataset?.act;f(true);app.scrollTop=pos;
 if(active)app.querySelector('[data-act="'+active+'"]')?.focus({preventScroll:true});
}
function confirmPop(title,desc,act,label){pop(title,'<p>'+desc+'</p><div class="pair">'+btn('close','返回','soft')+action(act,label)+'</div>')}
function setAudioIcons(){document.querySelectorAll('.mini[data-act="audio"]').forEach(b=>{b.title=data.audio?'关闭声音':'开启声音';b.setAttribute('aria-label',b.title);b.innerHTML=ic(data.audio?'audio':'mute')})}
async function handle(act){
 let [a,v]=act.split(':'),n=Number(v);
 if(data.audio)SFX.enable(true);
 if(a!=='audio')SFX.play('tap');
 if(a==='audio'||a==='manual'||a==='motion'){
  data[a]=!data[a];storeGame();
  if(a==='audio'){SFX.enable(data.audio);SFX.play('tap');setAudioIcons()}
  if(a==='motion'&&screen==='home'){cancelAnimationFrame(dustFrame);$('dust').width=0;dust()}
  if(a==='manual'&&screen==='play')redo(play);
  if(dlg.open){overlay(activeDialog);dlg.querySelector('[data-act="'+a+'"]')?.focus({preventScroll:true})}
  return;
 }
 switch(a){
 case 'close':hide();break;
 case 'home':case 'exitTrial':{const back=trying&&fromMap;trying=false;driving?.destroy();driving=null;hide();if(back)gallery();else home();break}
 case 'resume':hide();pathChoice=0;play();break;
 case 'region':selectRegion(n);gallery(true);break;
 case 'replay':selectRegion(n);
 case 'new':hide();car=1;pack=recommended(car);garage();break;
 case 'expand':try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('当前浏览器不支持全屏')}break;
 case 'garage':garage();break;
 case 'car':if(car!==n){car=n;pack=recommended(n);redo(garage)}break;
 case 'shop':shop();break;
 case 'empty':pack=emptyPack();redo(shop);break;
 case 'preset':pack=recommended(car);SFX.play('buy');redo(shop);break;
 case 'add':case 'less':{
  const next={...pack,[v]:Math.max(0,pack[v]+(a==='add'?1:-1))};
  if(cost(car,next)>100000)return toast('预算不足，试试减少其他物资');
  if(load(next)>cars[car].slots)return toast('后备箱空间不足，请先卸下其他物资');
  pack=next;SFX.play('buy');redo(shop);break}
 case 'launch':{
  const low=(pack.water<2||cars[car].tank+20*pack.gas<cars[car].rate*4.5);
  const replace=!!s&&s.phase!=='end';
  if(low||replace)confirmPop('确认出发',(low?'油水低于建议储备，途中可能耗尽。':'')+(replace?'新旅程将覆盖本章未完成的存档。':'')+'确认按当前配置出发吗？','begin','确认出发');
  else launch();break}
 case 'begin':hide();launch();break;
 case 'history':hide();result(data.past[n]);break;
 case 'mapselect':hide();pathChoice=n;redo(play);break;
 case 'route':pathChoice=n;redo(play);break;
 case 'choose':{
  const o=encounter(s)[2][n],e=o.effect;
  const risk=s.hp+(e.hp||0)<=0||s.water+(e.water||0)<0||s.fuel+(e.fuel||0)<0;
  if(s.risk+(e.risk||0)>=100)confirmPop('风险达到上限',region.risk+'将达到 100，这次探险会中断。','force:'+n,'仍然选择');
  else if(risk)confirmPop('这会中断穿越',s.p.phone?'你会耗尽物资或损坏车辆，卫星电话将呼叫接应。':'这项选择会使车况归零或消耗掉超过现有储备的物资。','force:'+n,'仍然选择');
  else{chooseEvent(s,n);update()}break}
 case 'force':hide();chooseEvent(s,n);update();break;
 case 'drive':{
  const r=routes(s)[pathChoice];
  if(r.hp>=s.hp)confirmPop('本段路损将使车况归零','当前车况 '+s.hp+'%，这条路要消耗 '+r.hp+'%。即使没有碰撞也无法通过。可以换路或先在后备箱修车。','go','仍然出发');
  else if(s.risk+r.risk>=100)confirmPop('风险预警',region.risk+'将达到上限，旅程可能中断。可换一条路，或手动拾取补给降低风险。','go','继续前进');
  else if(r.fuel>s.fuel||r.water>s.water)confirmPop('资源预警','当前路线的油水消耗超过了储备。可以更换路线、在后备箱修车，或承担中断穿越的风险。','go','继续前进');
  else drive();break}
 case 'go':hide();drive();break;
 case 'fix':if(s.hp<100&&s.p.repair>0){s.p.repair--;let h=Math.min(30,100-s.hp);s.hp+=h;entry(s,'使用修理工具','车况 +'+h+'，已恢复到 '+s.hp+'%。');SFX.play('buy');storeGame();hide();redo(play);toast('维修完成，车况 +'+h)}break;
 case 'trial':hide();drive(true);break;
 case 'skip':conclude(driving?.results()||{},true);break;
 case 'auto':hide();conclude();break;
 case 'poster':{
  const image=readOnly.chapter?artImg['region'+readOnly.chapter]:artImg.cover;await image.decode();const url=await reportPoster(readOnly,image);
  pop('分享战报','<div class="print"><img alt="本次穿越战报，可长按保存" src="'+url+'"><a class="action" href="'+url+'" download="赛博禁区-'+book(readOnly).endings[readOnly.end][0]+'.png">保存图片'+ic('save',18)+'</a></div>','poster');break}
 default:overlay(a)
 }
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-act]');
 if(target&&!target.disabled){handle(target.dataset.act);return}
 if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide()}
});
dlg.addEventListener('cancel',e=>{e.preventDefault();hide()});
document.addEventListener('keydown',e=>{
 document.querySelector('.start')?.classList.add('keyfocus');
 if(dlg.open)return;
 if(e.key==='Escape'){e.preventDefault();if(screen==='play'||screen==='driving')overlay('pause');else if(screen==='shop')garage();else if(['garage','finish','gallery'].includes(screen))home()}
 if(screen==='driving')return;
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 if(screen==='gallery'&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();selectRegion((7+region.id+(e.key==='ArrowLeft'?-1:1))%7);gallery(true);return}
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
  const list=[...app.querySelectorAll('button:not(:disabled)')];const i=list.indexOf(document.activeElement);
  if(list.length){e.preventDefault();list[(i+list.length+(e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1))%list.length].focus()}
 }
});
home();
