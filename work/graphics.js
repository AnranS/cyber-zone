const paths={
 audio:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5',
 expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
 close:'M5 5l14 14M19 5 5 19',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 book:'M5 4q0-1 2-1h12v18H7q-2 0-2-2zM5 19q0-2 2-2h12M9 7h6m-6 4h4M3 7h3m-3 4h3',
 folder:'M3 18V5h7l2 3h9v11H3zM3 10h18',
 map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15M15 6v15',
 pin:'M12 22s8-8 8-13a8 8 0 0 0-16 0c0 5 8 13 8 13zM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 pause:'M7 5v14h3V5zM15 5v14h3V5z', play:'M6 4v16l13-8z',
 arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',check:'m4 12 5 5L20 6',
 next:'m5 5 7 7-7 7m8-14 7 7-7 7',chev:'m9 5 7 7-7 7',
 fuel:'M3 21h12M5 21V4q0-1 1-1h7q1 0 1 1v17M5 10h9m0 3h2q1.5 0 1.5 2v2a2 2 0 0 0 4 0V9l-4-4m1.5 1.5V9q0 1.5 2.5 1.5',
 water:'M12 2c-1 3-7 9-7 13a7 7 0 0 0 14 0c0-4-6-10-7-13zM9 15q0 2 2 3',
 wrench:'M21 6a6 6 0 0 1-7.5 7.5L6 21a2.5 2.5 0 0 1-3-3l7.5-7.5A6 6 0 0 1 18 3l-4 4 3 3z',
 car:'M3 17v-5l2-2 2-5h10l2 5 2 2v5H3zm3-7h12M5 18v2m14-2v2M6 14h2m8 0h2',
 tire:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M17.5 12a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0M12 2l1 2m9 8-2 1M12 22l-1-2m-9-8 2-1',
 drone:'M8 8 16 16M8 16 16 8M9 5.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0m13 0a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M9 18.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0m13 0a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 tent:'M2 20 14 3M22 20 10 3M7 20l5-8 5 8M2 20h20',
 radio:'M2 8h20v12H2zM2 8l15-6M13 14a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M17 12h2m-2 4h2',
 phone:'M6 8h11v14H6zM8 8V2m1 10h5m-5 3h5m-5 3h2M13 5a4 4 0 0 1 4 1m-4-4a7 7 0 0 1 7 3',
 box:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10M7 5l10 5',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M8 16l2-6 6-2-2 6zM10 10l4 4',
 settings:'M3 6h3m4 0h11M6 4h4v4H6zM3 12h11m4 0h3M14 10h4v4h-4ZM3 18h5m4 0h9M8 16h4v4H8z',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6m0-10v.4',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z',
 wind:'M2 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M2 16h7a3 3 0 1 1-3 3',
 flag:'M5 22V4c6-5 9 4 16 0v10c-7 4-10-5-16 0',
 save:'M3 15v6h18v-6M12 2v14m-5-5 5 5 5-5'
};
function ic(k,n=21){return '<svg aria-hidden="true" viewBox="0 0 24 24" width="'+n+'" height="'+n+'" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8"><path d="'+paths[k]+'"/></svg>'}
const emblem='<svg aria-hidden="true" viewBox="0 0 60 42" fill="currentColor"><path d="M0 38 23 4l9 13L41 4l19 34H40L24 15 13 31H25l5 7H0Zm35-16 8 10h6l-9-16Z" fill-rule="evenodd"/><path d="m19 28 5-8 14 18h-5l-9-11-1 1Z"/></svg>';
function inkLogo(){
 // Geometric display lettering cut from one slab of ink, with dry-brush weathering.
 const c=document.createElement('canvas');c.width=2120;c.height=520;const g=c.getContext('2d');
 g.setTransform(5,0,-.72,5,78,7);g.fillStyle='#f5efdd';
 function shape(d){g.fill(new Path2D(d),'evenodd')}
 shape('M39 0H56L59 5H95V23H83V15H14V23H2V5H41Z M20 17H33V21H63V17H76V21H81V28H76V32H87V39H76V43H95V52H77L97 63V75L79 66V87H65V71H31V87H17V66L1 75V63L19 52H2V43H20V39H9V32H20V28H15V21H20Z M33 28V32H63V28Z M33 39V43H63V39Z M37 52L28 61H68L59 52Z M41 74H55V79L92 90V101L48 89Q35 99 3 100V90Q36 88 41 79Z');
 g.translate(103,0);
 shape('M10 1H24V26H33V40H24V100H10V40H0V26H10Z M33 8H56V1H69V8H78L75 1H88L93 8H96V18H69V22H94V61H82V55H69V62H56V55H44V61H32V22H56V18H33Z M44 31V35H56V31Z M44 43V47H56V43Z M69 31V35H82V31Z M69 43V47H82V43Z M29 66H72V62H86V66H97V77H86V94L80 100H60V89H72V77H29Z M33 80H49L56 94H40Z');
 g.translate(103,0);
 for(const off of [0,50]){g.save();g.translate(off,0);shape('M1 9H17V1H30V9H45V20H34L46 32V46L30 31V47H17V32L0 48V33L12 20H1Z');g.restore()}
 shape('M9 50H86V61H9Z M1 66H95V77H56V94L50 100H30V89H41V77H1Z M15 80H32L17 98H0Z M64 80H81L96 98H79Z');
 g.translate(104,0);
 shape('M2 4H93V18H17V84H96V98H2Z M23 22H44L58 38L72 22H90L68 49L94 79H73L57 61L42 79H21L47 49Z');
 g.resetTransform();g.globalCompositeOperation='destination-out';
 let a=8579; const rand=()=>((a=Math.imul(a,16807)>>>0)/4294967296);
 for(let i=0;i<12500;i++){
  const x=rand()*c.width,y=rand()*c.height,k=rand()**5*4+.3;
  g.globalAlpha=.1+.85*rand();g.fillRect(x,y,k*(1+rand()),k*.86);
  if(i%24===0){g.beginPath();g.moveTo(x,y);g.lineTo(x+rand()*55,y-rand()*6);g.lineTo(x-4,y+k);g.fill()}
 }
 return c.toDataURL()
}
const logo=inkLogo();
// Abstract survey sheet. The curves are fictional routes, independent of geography.
function atlas(t,showCurrent=true){
 const pts=[[66,229],[152,152],[102,55],[269,86],[328,219],[455,160],[506,59]];
 const labels=[[67,261],[151,187],[98,34],[266,62],[326,253],[449,195],[508,36]];
 const forks=[['Q71 161 152 152','Q110 205 152 152'],['Q79 134 102 55','Q153 95 102 55'],['C198 130 175 21 269 86','Q207 68 269 86'],['C197 192 252 233 328 219','Q326 151 328 219'],['Q440 269 455 160','Q383 172 455 160'],['Q436 78 506 59','Q513 122 506 59']];
 let line='<defs><pattern id="tile" width="33" height="33" patternUnits="userSpaceOnUse"><path d="M0 33V0H33" fill="none" stroke="#fff3ce" opacity=".13"/></pattern></defs><rect width="570" height="290" fill="url(#tile)"/>';
 for(const [cx,cy,r] of [[36,83,33],[403,25,46],[180,277,29],[550,250,46],[245,167,22]]){
  for(let i=0;i<7;i++){
   const m= r*.45+i*8;let d='';
   for(let j=0;j<85;j++){
    const a=j/84*6.2832,q=m*(1+.13*Math.cos(a*3+cx)+.13*Math.sin(a*5+cy)+.045*Math.sin(a*9));
    d+=(j===0?'M':'L')+(cx+q*Math.sin(a)).toFixed(1)+' '+(cy+q*Math.cos(a)*.82).toFixed(1);
   }line+='<path fill="none" d="'+d+'Z" stroke="#c3a172" opacity=".235" stroke-width="1.2"/>';
  }
 }
 for(let i=0;i<6;i++){
  const drawn=t?.log?.find(e=>e.label.startsWith(book(t).legs[i][0][0])||e.label.startsWith(book(t).legs[i][1][0]));
  forks[i].forEach((d,j)=>{
   const past=drawn?.label.startsWith(book(t).legs[i][j][0]),now=showCurrent&&i===t?.stage&&t?.phase==='road'&&j===pathChoice;
   line+='<path fill="none" d="M'+pts[i].join(' ')+d+'" stroke="'+(past||now?'#ff933f':'#bbbfa7')+'" stroke-width="'+(past||now?4:2)+'" stroke-linecap="round" stroke-dasharray="'+(past?'none':now?'7 6':'3 5')+'"/>';
  })
 }
 pts.forEach(([x,y],i)=>{
  const now=(t?.stage??0)===i,hit=(t?.stage??0)>=i;
  if(now)line+='<circle cx="'+x+'" cy="'+y+'" r="16" fill="#ff792c44" stroke="#ff8b37"/>';
  line+='<circle cx="'+x+'" cy="'+y+'" r="8" fill="#102529" stroke="'+(hit?'#ff942e':'#e3dfcb')+'" stroke-width="3"/><text x="'+labels[i][0]+'" y="'+labels[i][1]+'" text-anchor="middle" font-size="19" font-weight="700" stroke="#132527" stroke-width="6" paint-order="stroke fill" fill="'+(now?'#ffac61':'#f8f0dc')+'">'+book(t).nodes[i]+'</text>';
 });
 return '<svg class="atlas" aria-label="'+book(t).name+'虚构路线图" viewBox="0 0 570 290">'+line+'<g transform="translate(536,231)"><path fill="#ff8934" d="M0-17 7 8 0 3 -7 8Z"/><text y="27" fill="#e7dccb" text-anchor="middle" font-size="13">N</text></g></svg>';
}
