// Standalone, lossless expedition print. The cover is already loaded by the game.
async function reportPoster(s, cover) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080; canvas.height = 1440;
  const c = canvas.getContext('2d');
  const bg = '#0b2020', orange = '#ff853c', paper = '#fff0d4', grey = '#adc0b6';
  const sans = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  const mono = '"Menlo","Consolas",monospace';
  const chapter=book(s),nodes=chapter.nodes;
  const [title, storyText, badge] = chapter.endings[s.end];
  const complete = ['home','voice','pair','signal'].includes(s.end);
  const status = complete ? '穿越完成' : s.end === 'evac' ? '安全撤离' : '穿越中断';
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color; c.fillRect(x,y,w,h);
  };
  function type(text, x, y, px, color = paper, weight = 500, align = 'left', family = sans, max = 960) {
    c.fillStyle = color; c.textAlign = align; c.font = weight+' '+px+'px '+family;
    c.fillText(text,x,y,max);
    return Math.min(max,c.measureText(text).width);
  }
  function stripes(x, y, h, n) {
    c.save(); c.translate(x,y); c.transform(1,0,-.36,1,0,0);
    for (let i=0; i<n; i++) rect(i*16,0,9,h,orange);
    c.restore();
  }
  function disc(x,y,r,color) {
    c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fill();
  }
  rect(0,0,1080,1440,bg);
  const w = 688 * cover.naturalWidth / cover.naturalHeight;
  if(s.chapter)c.drawImage(cover,0,0,cover.naturalWidth*.5,cover.naturalHeight/3,0,0,1080,688);
  else c.drawImage(cover,1080-w,0,w,688);
  const shade = c.createLinearGradient(0,0,630,0);
  shade.addColorStop(0,'#03161680'); shade.addColorStop(1,'#03161600');
  rect(0,0,1080,688,shade);
  const fade = c.createLinearGradient(0,431,0,686);
  fade.addColorStop(0,'#0b202000'); fade.addColorStop(.72,'#0b2020df'); fade.addColorStop(1,bg);
  rect(0,431,1080,257,fade);
  stripes(74,55,28,3);
  type(chapter.number+' / '+chapter.title,137,81,30,paper,700);
  c.save(); c.translate(52,217); c.transform(1,0,-.107,1,0,0);
  c.lineWidth = 4; c.strokeStyle = paper;
  type('赛博禁区',0,0,122,paper,900);
  c.strokeText('赛博禁区',0,0);
  c.restore();

  // The stamped title and the reached leg are specific to this run.
  rect(64,593,158,48,orange);
  type(status,143,627,28,bg,800,'center');
  type(cars[s.car].name+'   /   '+stamp(s),1016,627,28,paper,500,'right');
  type(title,59,742,84,paper,800,'left',sans,630);
  c.save(); c.translate(876,707); c.rotate(-.062);
  c.strokeStyle=orange; c.lineWidth=3;
  c.strokeRect(-133,-43,266,86); c.lineWidth=1; c.strokeRect(-126,-36,252,72);
  type(badge,0,15,41,orange,800,'center',sans,233);
  c.restore();

  // Leave punctuation with its preceding line and prevent a stranded opening quote.
  c.font='500 32px '+sans;
  const lines=[];
  let line='';
  for (const ch of storyText) {
    if (line && c.measureText(line+ch).width>912 && !'，。？！、”）…'.includes(ch)) {
      const carry = '“（'.includes(line.slice(-1)) ? line.slice(-1) : '';
      lines.push(line.slice(0,line.length-carry.length)); line=carry;
    }
    line+=ch;
  }
  if (line) lines.push(line);
  const step=Math.min(49,145/Math.max(lines.length,1));
  lines.forEach((l,i)=>type(l,64,815+step*i,Math.min(32,step*.8),'#d9e0d3',500,'left',sans,951));

  rect(64,968,952,2,'#38504b');
  const data = [
    [64,'行驶里程',s.km,'km'], [355,'用时',s.hours-8,'小时'],
    [607,'拾取补给',s.loot,'箱'], [855,'收集线索',s.clues.length,'条']
  ];
  for(const [x,label,value,unit] of data) {
    type(label,x,1025,28,grey);
    const width=type(String(value),x-3,1100,66,paper,700,'left',mono);
    type(unit,x+width+9,1098,26,orange,600);
  }
  rect(64,1138,952,2,'#38504b');
  const pitch=872/(nodes.length-1), row=1207;
  rect(104,row-2,872,4,'#37504c');
  rect(104,row-2,pitch*s.stage,4,orange);
  nodes.forEach((node,i)=>{
    const x=104+pitch*i;
    disc(x,row,i===s.stage?19:11,bg);
    disc(x,row,i===s.stage?15:8,i<=s.stage?orange:'#526b64');
    if(i===s.stage) disc(x,row,7,bg);
    type(node,x,1269,25,i===s.stage?orange:i<s.stage?paper:grey,i===s.stage?800:500,'center',sans,139);
  });
  rect(0,1331,1080,109,'#071817');
  stripes(73,1372,26,3);
  type('禁区行车档案',137,1396,26,paper,700);
  type('游戏路线与情节均为虚构，请勿在现实中模仿',1016,1396,24,grey,500,'right');
  return canvas.toDataURL('image/png');
}
