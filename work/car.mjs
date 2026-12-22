import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const V=T.Vector3, PI=Math.PI, TAU=PI*2, HALF=PI/2, clamp=T.MathUtils.clamp;
const vec=a=>new V(...a);
function texture(w,h,pixel,srgb=false) {
  let arr=new Uint8Array(w*h*4);
  for(let j=0,p=0;j<h;j++)for(let i=0;i<w;i++){
    const c=pixel(i,j);for(let k=0;k<4;k++)arr[p++]=Math.round(clamp(c[k]??255,0,255));
  }
  const t=new T.DataTexture(arr,w,h);
  if(srgb)t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.generateMipmaps=true;t.anisotropy=2;
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;
  return t;
}
function patina(){
  let seed=312;
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const n=256, blend=new Float32Array(n*n);
  for (const cell of [1,3,8,16,32,64]) {
    const k=Math.ceil(n/cell);
    const data=Float32Array.from({length:k*k},()=>random()-.5);
    const v=(i,j)=>data[(j%k)*k+(i%k)];
    for(let j=0;j<n;j++) for(let i=0;i<n;i++){
      const x=i*k/n,y=j*k/n,x0=x|0,y0=y|0,u=x-x0,b=y-y0;
      blend[j*n+i]+=((1-b)*(v(x0,y0)*(1-u)+v(x0+1,y0)*u)+b*(v(x0,y0+1)*(1-u)+v(x0+1,y0+1)*u));
    }
  }
  return texture(n,n,(i,j)=>{
    const noise=blend[j*n+i], chip=(noise<-1.3||random()<.007)?92:0;
    const a=235+noise*28-chip;
    return [a+chip*.18,a,a-chip*.18];
  });
}
function smokedGlass(){
  // Reflected sun glancing off polarized glass above ridges in the far distance.
  return texture(256,128,(x,y)=>{
    const u=x/256,v=y/128;
    const skyline=.291+.035*Math.sin(u*31)+.021*Math.sin(u*53)+.012*Math.sin(u*85);
    const sky=clamp((v-skyline)*48+.42,0,1);
    const rim=clamp(1-Math.abs(v-skyline-.074)*3.4,0,1)**2;
    const glare=Math.exp(-((u-.763)**2*29+(v-.516)**2*12));
    const streak=Math.pow(Math.max(0,Math.cos(x*.057-y*.049)),9);
    const value=21+v*85+sky*23+streak*18+glare*55-(y%15===2?24:0);
    return [value+rim*112+glare*40,value+rim*49,value+7+rim*20];
  });
}
function plateTexture(index) {
  const glyphs={L:[16,16,16,16,16,16,31],B:[30,17,17,30,17,17,30],
    0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],7:[31,1,2,4,4,8,8],X:[17,17,10,4,10,17,17]};
  const code='LBX07'+(1+index);
  return texture(164,44,(x,y)=>{
    let letter=Math.floor((x-12)/24),column=Math.floor((x-12-letter*24)/4),row=Math.floor((35-y)/4);
    const white=letter>=0&&letter<6&&column<5&&row>=0&&row<7&&((glyphs[code[letter]][row]>>(4-column))&1);
    const border=x<3||x>160||y<3||y>40;
    return white||border?[236,211,163]:[26,37,41];
  },true);
}
export function buildCar(index=1){
  const van=index===0, truck=index===2, armored=index===3;
  const root=new T.Group(), body=new T.Group();
  root.name=['Minivan','Expedition 4x4','Double cab','Heavy 4x4'][index];root.add(body);
  const paint=[0xe4d6b9,0xe5d3ac,0xd76932,0x777348][index];
  const tire=0x302b27, trim=0x272726, dark=0x161514, seal=0x101314, steel=0x625c51, alloy=0xb0a48b, rust=0x8f5837, red=0xcb3a1a, ochre=0xf19523;
  const map=patina();
  const mat=(roughness,metalness,props={})=>new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,map,...props});
  const base=mat(.76,.12), metal=mat(.48,.38), glass=mat(.25,.23,{emissive:0x081014,map:smokedGlass()}), glow=mat(.29,.11,{emissive:0xfd1b04,emissiveIntensity:.7});
  const lens=mat(.27,.15,{emissive:0xffb55d,emissiveIntensity:.8});
  const label=mat(.63,.08,{map:plateTexture(index)});
  const geomCache=new Map();
  function cached(k,create){if(!geomCache.has(k)) geomCache.set(k,create());return geomCache.get(k)}
  const up=new V(0,1,0);
  // Pack locally transformed meshes into indexed buffers grouped by finish.
  function kit(parent,local=false){
    const batches=new Map();
    function add(g,color,where,rot=[0,0,0],finish=base,warp=null){
      if(!batches.has(finish))batches.set(finish,{p:[],n:[],c:[],uv:[],i:[]});
      const b=batches.get(finish), offset=b.p.length/3;
      const q=rot.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...rot));
      const pos=g.attributes.position,norm=g.attributes.normal,uv=g.attributes.uv;
      const v=new V(),n=new V(),col=new T.Color(color),tr=vec(where);
      for(let i=0;i<pos.count;i++){
        v.fromBufferAttribute(pos,i);n.fromBufferAttribute(norm,i);
        if(warp)warp(v,n);
        v.applyQuaternion(q).add(tr);n.applyQuaternion(q).normalize();
        const {x,y,z}=v;
        b.p.push(x,y,z);b.n.push(n.x,n.y,n.z);
        let ao=clamp(.78+n.y*.24,.49,1);
        if(!local && finish!==glow && finish!==label){
          ao*=clamp(.57+y*.43,.44,1);
          if(color===paint && y<1.38)ao*=clamp(.48+(y-.52)*.82,.48,1);
          if(z>2.08&&z<2.205&&y<1.75&&!van&&!truck){
            ao*=clamp(.39+Math.hypot(x-.235,y-1.22)*1.05,.35,1);
          }
        }
        if(finish===glass){
          b.c.push(.129,.159,.17);
          b.uv.push(.5+(Math.abs(n.x)>.71?z*.24:x*.53),clamp((y-belt)/h,.01,.99));
        }else{
          b.c.push(col.r*ao,col.g*ao,col.b*ao);
          if(finish===label)b.uv.push(uv.getX(i),uv.getY(i));
          else b.uv.push((x+.69*z)*.83,(y-.49*z+.3*x)*.87);
        }
      }
      if(g.index){const idx=g.index.array;for(let k=0;k<idx.length;k++)b.i.push(idx[k]+offset);}
      else for(let i=0;i<pos.count;i++)b.i.push(i+offset);
    }
    function box(col,x,y,z,w,h,d,r=0,rot,finish=base,warp){
      add(cached([w,h,d,r].join('/'),()=>r?new RoundedBoxGeometry(w,h,d,r>.034?2:1,r):new T.BoxGeometry(w,h,d)),col,[x,y,z],rot,finish,warp);
    }
    function bar(col,a,b,r,finish=metal,s=8){
      const start=vec(a),v=vec(b).sub(start),l=v.length();
      if(l<.00001)return;
      const q=new T.Quaternion().setFromUnitVectors(up,v.clone().normalize());
      const g=cached('c'+s,()=>new T.CylinderGeometry(1,1,1,s));
      add(g,col,start.addScaledVector(v,.5).toArray(),q,finish,p=>p.set(p.x*r,p.y*l,p.z*r));
    }
    function cable(col,points,r,s=7,finish=base){
      add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(vec)),s,r,6,false),col,[0,0,0],undefined,finish);
    }
    function ring(col,x,y,z,r,t,rot,finish=metal,count=16){
      add(cached('t'+[r,t,count],()=>new T.TorusGeometry(r,t,6,count)),col,[x,y,z],rot,finish);
    }
    function done(){
      for(const [material,b] of batches){
        const g=new T.BufferGeometry();
        for(const [a,v,s] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]])g.setAttribute(a,new T.Float32BufferAttribute(v,s));
        g.setIndex(b.i);
        const mesh=new T.Mesh(g,material); mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
      }
    }
    return {add,box,bar,cable,ring,done};
  }
  const {add,box,bar,cable,ring,done}=kit(body);
  const R=[.388,.459,.46,.485][index],tw=van?.235:.333;
  const W=[.858,.934,.965,.971][index];
  const baseY=van?.46:.59, roofY=[2.015,1.955,1.913,1.89][index];
  const belt=van?1.20:1.28, front=van?-1.988:-1.286, cabEnd=truck?.532:2.139;
  const rear=2.14, nose=-2.211, axles=[van?-1.404:-1.433,van?1.542:truck?1.463:1.469];
  const slopeF=van?.395:armored?.54:.44, slopeR=armored?.254:van?.106:.064, taper=armored?.133:.073;
  // Mud tires with a continuous profiled sidewall, staggered blocks and deep steel wheels.
  const wheel=new T.Group(),wk=kit(wheel,true);
  const profile=[[.47,-.36],[.54,-.48],[.79,-.49],[.878,-.433],[.943,-.365],[.955,-.269],[.955,.262],[.943,.355],[.874,.44],[.82,.49],[.65,.51],[.535,.47],[.48,.38],[.47,-.36]];
  wk.add(new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r*R,z*tw)),36),tire,[0,0,0],[HALF,0,0]);
  const lugs=van?32:27;
  for(let j=0;j<lugs;j++){
    const a=j/lugs*TAU;
    for(const s of [-1,1]){
      const b=a+(s+1)*.023;
      wk.box(j%4?0x302b25:0x3c3228,Math.sin(b)*R*.944,Math.cos(b)*R*.944,tw*.19*s,R*.178,R*.11,tw*.37,0,[0,.32*s,-b,'ZXY']);
      wk.box(0x3e342d,Math.sin(a)*R*.902,Math.cos(a)*R*.902,tw*.386*s,R*.12,R*.116,tw*.195,0,[-.29*s,0,-a,'ZXY']);
    }
  }
  wk.ring(0x463d34,0,0,.49*tw,.776*R,.006,undefined,base,36);
  for(const offset of [0,PI])for(let j=-7;j<=7;j++){
    const a=offset+j*.051;
    wk.box(0x867967,Math.sin(a)*R*.701,Math.cos(a)*R*.701,tw*.508,.009,j%3?.022:.014,.006,0,[0,0,-a]);
  }
  wk.ring(0x28221f,0,0,.48*tw,.639*R,.012,undefined,base,36);
  wk.ring(0x171516,0,0,.475*tw,.57*R,.012,undefined,base,36);
  wk.bar(dark,[0,0,-tw*.44],[0,0,tw*.36],R*.532,base,28);
  wk.bar(armored?trim:steel,[0,0,tw*.34],[0,0,tw*.394],R*.493,metal,32);
  wk.ring(armored?steel:alloy,0,0,.456*tw,.497*R,.019,undefined,metal,32);
  wk.ring(trim,0,0,.412*tw,.445*R,.015,undefined,metal,30);
  for(let j=0;j<8;j++){
    const c=Math.cos(j*PI/4),s=Math.sin(j*PI/4);
    wk.bar(seal,[c*.348*R,s*.348*R,.391*tw],[c*.348*R,s*.348*R,.405*tw],R*.077,base);
    wk.bar(alloy,[c*.193*R,s*.193*R,.394*tw],[c*.193*R,s*.193*R,.457*tw],.015,metal,6);
  }
  wk.bar(trim,[0,0,.383*tw],[0,0,.524*tw],R*.142,metal,12);
  wk.bar(steel,[0,0,.524*tw],[0,0,.54*tw],R*.098,metal,12);
  wk.done();
  const wheels=[];
  for(const z of axles){
    bar(dark,[-W+.08,R,z],[W-.08,R,z],.07);
    box(trim,0,R,z,.342,.245,.311,.087);
    for(const s of [-1,1]){
      const hub=new T.Group(),t=wheel.clone();
      hub.position.set(s*(W-.046),R,z);hub.rotation.y=s*HALF;
      hub.add(t);root.add(hub);wheels.push({s,hub,t,front:z===axles[0]});
      box(dark,s*.54,.502,z,.085,.08,1.215,.015);
      bar(ochre,[s*.663,R,z],[s*.582,.865,z+.076],.036);
    }
  }
  // Ladder frame, plates and mudflaps. Body and wings have real wheel openings.
  box(dark,0,.69,-.02,W*1.47,.338,4.01,.085);
  box(paint,0,(R*2+belt+.071)*.5,-.025,W*1.99,belt-R*2-.071,4.337,.06,undefined,metal);
  for(const s of [-1,1]){
    box(trim,s*.49,.465,-.051,.109,.154,4.156,.021);
    box(steel,s*(W-.09),baseY-.066,0,.281,.092,1.683,.025);
    bar(trim,[s*(W+.044),baseY-.07,-.805],[s*(W+.044),baseY-.07,.813],.042);
    for(const z of axles) {
      box(tire,s*(W-.068),.41,z+R+.112,tw+.032,.413,.039,.015,[.127,0,0]);
      box(steel,s*(W-.068),.252,z+R+.145,tw-.032,.024,.014);
    }
  }
  const archR=R+.102;
  const shape=new T.Shape();shape.moveTo(nose,baseY);
  for(const z of axles){
    shape.lineTo(z-archR,baseY);
    for(let i=0;i<=16;i++){const a=i*PI/16;shape.lineTo(z-archR*Math.cos(a),baseY+archR*.835*Math.sin(a));}
  }
  shape.lineTo(rear,baseY);shape.lineTo(rear,belt-.038);shape.lineTo(nose,belt-.038);shape.closePath();
  const shell=new T.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelSegments:2,bevelThickness:.024,bevelSize:.025});
  for(const s of [-1,1]){
    add(shell,paint,[s*(W-.046)+.0225,0,0],[0,-HALF,0],metal);
    for(const z of axles){
      const arc=new T.Shape();
      for(let j=0;j<=13;j++){
        const a=j*PI/13;arc[j?'lineTo':'moveTo'](z-archR*Math.cos(a),baseY+archR*.835*Math.sin(a));
      }
      for(let j=13;j>=0;j--){
        const a=j*PI/13;arc.lineTo(z-(archR+.071)*Math.cos(a),baseY-.033+(archR+.126)*.835*Math.sin(a));
      }
      arc.closePath();
      add(new T.ExtrudeGeometry(arc,{depth:.125,bevelThickness:.018,bevelSize:.013,bevelSegments:1}),van?paint:0x393633,[s*(W+.007)+.0625,0,0],[0,-HALF,0],metal);
      for(let j=1;j<7;j++){
        const a=j*PI/7;
        const y=baseY-.014+(archR+.062)*.835*Math.sin(a),p=z-(archR+.038)*Math.cos(a);
        bar(alloy,[s*(W+.077),y,p],[s*(W+.094),y,p],.013,metal,6);
      }
    }
    const x=s*(W+.005);
    for(const z of [-.91,.093,.979]){
      const bottom=z===.093?baseY+.015:baseY+.414;
      box(0x544737,x,(bottom+belt)*.5,z,.01,belt-bottom,.012);
    }
    for(const z of [-.067,truck?.327:.817]){
      box(trim,x,1.141,z,.041,.066,.193,.014);
      box(steel,s*(W+.018),1.163,z,.042,.024,.157,.01);
    }
    box(van?0x006568:paint,x,van?.995:1.245,-.009,.022,van?.088:.025,4.227,.008);
    if(van)box(0x216864,x,.917,-.009,.022,.026,4.22);
    box(seal,s*(W+.122),belt+.206,front+.38,.185,.244,.132,.053,[0,s*.239,0]);
    box(steel,s*(W+.122),belt+.205,front+.447,.152,.208,.014,.006,[0,s*.239,0]);
    bar(trim,[s*(W-.012),belt+.049,front+.28],[s*(W+.118),belt+.143,front+.38],.034);
  }
  // Hood, grille, running lights and winch.
  box(paint,0,(belt+baseY)*.5,nose+.139,W*1.982,belt-baseY,.318,.056,undefined,metal);
  box(paint,0,belt-.01,(front+nose)*.5,W*1.962,.127,front-nose+.04,.053,[-.036,0,0],metal);
  box(trim,0,belt-.242,nose-.019,W*1.952,.297,.088,.034);
  for(let j=0;j<4;j++)box(steel,0,belt-.15-.061*j,nose-.071,1.141,.018,.046);
  box(trim,0,baseY+.02,nose-.034,W*2.093,.244,.231,.044,undefined,metal);
  for(const s of [-1,1]){
    bar(alloy,[s*.711,belt-.244,nose-.087],[s*.711,belt-.244,nose-.103],.136,metal,18);
    bar(0xffe1a6,[s*.711,belt-.244,nose-.11],[s*.711,belt-.244,nose-.121],.111,lens,18);
  }
  // Tapered cabin and stepped weather seals.
  const roof=roofY-.07, h=roof-belt, frontTop=front+slopeF,rearTop=cabEnd-slopeR;
  const cabinWidth=W-.013;
  const warp=(p,n)=>{
    const f=clamp(p.y/h+.5,0,1);
    p.x*=1-taper*f/cabinWidth;
    p.z+=f*(p.z<0?slopeF:-slopeR);
    n.y+=n.x*Math.sign(p.x)*taper/h+n.z*(p.z>0?slopeR:-slopeF)/h;
  };
  box(paint,0,belt+h*.5,(front+cabEnd)*.5,cabinWidth*2,h,cabEnd-front,.066,undefined,metal,warp);
  box(paint,0,roof+.008,(frontTop+rearTop)*.5,(cabinWidth-taper+.037)*2,.124,rearTop-frontTop+.112,.058,undefined,metal);
  for(const s of [-1,1]){
    box(trim,s*(cabinWidth-taper+.01),roof-.021,(frontTop+rearTop)*.5,.04,.028,rearTop-frontTop+.08,.012);
    const sides=truck?[front,front+.99,cabEnd]:[front,van?-.64:-.103,van?.698:.954,cabEnd];
    for(let j=0;j<sides.length-1;j++){
      const z0=sides[j],z1=sides[j+1],a=j?0:slopeF,b=j===sides.length-2?slopeR:0;
      for(let i=0;i<2;i++){
        box(i?seal:trim,s*(cabinWidth-taper*.5+.004+i*.009),belt+h*.5,(z0+z1)*.5,.033,h-.109-i*.045,z1-z0-.116-i*.051,.016,undefined,i?glass:base,(v,n)=>{
          const f=v.y/h+.5;v.x-=s*taper*(f-.5);
          v.z+=f*(v.z<0?a:-b);n.y+=Math.abs(n.x)*taper/h;
        });
      }
    }
  }
  for(const i of [0,1])box(seal,0,belt+h*.5,front+slopeF*.5-.018-i*.012,(cabinWidth-taper)*2-.08-i*.053,Math.hypot(h,slopeF)-.098-i*.056,.036,.017,[Math.atan2(slopeF,h),0,0],i?glass:base);
  const rearA=-Math.atan2(slopeR,h),rw=2*(cabinWidth-taper)-.052;
  const backMid=cabEnd-slopeR*.5;
  for(const i of [0,1])box(trim,0,belt+h*.5,backMid+.011+i*.018,rw-i*.063,Math.hypot(h,slopeR)-.091-i*.054,.05,.025,[rearA,0,0],i?glass:base);
  const wz=y=>backMid-(y-belt-h*.5)*slopeR/h+.061;
  const badgeX=rw*.5-.186,badgeY=roof-.149;
  box(0xe9bf6c,badgeX,badgeY,wz(badgeY)+.01,.167,.076,.009,0,[rearA,0,-.045]);
  for(const x of [-.042,0,.042])bar(dark,[badgeX+x-.019,badgeY-.024,wz(badgeY-.024)+.021],[badgeX+x+.019,badgeY+.024,wz(badgeY+.024)+.021],.011);
  if(!van&&!armored)box(trim,truck?0:-.152,belt+h*.5,backMid+.052,.034,h-.065,.032,.009,[rearA,0,0]);
  const wy=belt+.128;
  bar(dark,[.524,wy-.064,wz(wy-.064)+.016],[.178,wy+.042,wz(wy+.042)+.02],.014);
  bar(seal,[-.182,wy+.049,wz(wy+.049)+.025],[.393,wy+.037,wz(wy+.037)+.025],.011);
  box(seal,0,roof-.021,rearTop+.054,.471,.066,.05,.016);
  box(red,0,roof-.021,rearTop+.088,.399,.035,.019,.009,undefined,glow);
  // Pressed tailgate, brass catches, tow eyes, reverse housings and stop lenses.
  box(paint,0,(baseY+belt)*.5,rear-.114,W*1.985,belt-baseY+.012,.243,.052,undefined,metal);
  const doorH=belt-baseY-.09,doorY=belt-.037-doorH*.5;
  box(trim,0,doorY,rear+.006,W*1.497,doorH,.035,.017);
  box(paint,0,doorY,rear+.021,W*1.467,doorH-.027,.051,.024,undefined,metal);
  if(van){
    box(0x06615e,0,1,rear+.054,W*1.467,.089,.014);
    box(0x216864,0,.924,rear+.054,W*1.467,.023,.014);
  }
  if(truck){
    box(trim,0,1.285,rear,1.9,.046,.092,.022);
    for(const y of [.812,.881,1.024])box(paint,0,y,rear+.055,1.323,.039,.031,.014,undefined,metal);
  }
  box(trim,0,belt-.113,rear+.063,.321,.071,.051,.016);
  box(steel,0,belt-.094,rear+.092,.203,.027,.021,.008);
  const bumperY=baseY+.005;
  box(0x37302a,0,bumperY,2.192,2*W+.086,.244,.213,.045,undefined,metal);
  box(steel,0,bumperY+.101,2.225,2*W-.008,.031,.178,.012,undefined,metal);
  box(dark,0,bumperY-.119,2.188,1.304,.083,.134,.021);
  const plateY=van?.77:bumperY;
  box(trim,0,plateY,2.305,.575,.172,.046,.014,undefined,metal);
  add(new T.PlaneGeometry(.515,.134),0xffffff,[0,plateY,2.332],undefined,label);
  for(let i=0;i<4;i++){
    bar(alloy,[(i%2?1:-1)*.243,plateY+(i<2?1:-1)*.048,2.331],[(i%2?1:-1)*.243,plateY+(i<2?1:-1)*.048,2.342],.009);
  }
  const halos=[];
  const haloMap=texture(64,64,(i,j)=>{
    const radius=Math.hypot(i-31.5,j-31.5)/31;
    return [255,55,14,255*Math.max(0,1-radius)**3];
  },true);
  const haloMaterial=new T.SpriteMaterial({map:haloMap,transparent:true,opacity:.65,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
  for(const s of [-1,1]){
    const x=s*(W-.128),y=van?.82:.974;
    box(dark,x,y,2.153,.224,.47,.112,.041);
    box(0x682112,x,y+.035,2.195,.18,.368,.067,.029);
    box(0xf28522,x,y+.155,2.236,.165,.081,.055,.018,undefined,metal);
    box(0xe11108,x,y+.018,2.237,.171,.167,.06,.02,undefined,glow);
    box(0xd7baa3,x,y-.128,2.237,.169,.061,.055,.016,undefined,metal);
    box(red,x,y-.186,2.233,.161,.037,.047,.011,undefined,glow);
    for(const d of [-.07,-.024,.023,.07])box(0x6a1710,x,y+d+.016,2.269,.153,.008,.006);
    for(const d of [-.06,0,.06])box(0xff7242,x+d,y+.031,2.269,.016,.115,.007,0,undefined,glow);
    const halo=new T.Sprite(haloMaterial);halo.position.set(x,y+.022,2.313);halo.scale.setScalar(.634);halos.push(halo);body.add(halo);
    box(dark,s*(W-.021),bumperY,2.226,.166,.251,.236,.035);
    box(red,s*(W-.227),bumperY,2.303,.167,.065,.043,.015,undefined,glow);
    box(dark,s*.483,bumperY-.028,2.297,.136,.131,.143,.017);
    ring(0xb75922,s*.483,bumperY-.107,2.382,.069,.017,[.19,0,0]);
    bar(alloy,[s*.483-.079,bumperY-.032,2.367],[s*.483+.079,bumperY-.032,2.367],.018);
    for(const y of [baseY+.207,belt-.096])box(steel,s*.63,y,2.207,.116,.041,.052,.012);
  }
  bar(steel,[-.697,baseY-.194,1.816],[-.697,baseY-.225,2.253],.064);
  bar(seal,[-.697,baseY-.226,2.25],[-.697,baseY-.227,2.263],.051);
  function jerry(x,y,z,col){
    box(col,x,y,z,.308,.462,.173,.038,undefined,metal);
    for(const s of [-1,1]){
      bar(col,[x+s*.114,y-.159,z+.086],[x-s*.109,y+.129,z+.086],.021);
      bar(trim,[x+s*.096,y+.197,z],[x+s*.08,y+.272,z],.019);
    }
    bar(trim,[x-.082,y+.278,z],[x+.084,y+.278,z],.021);
    bar(steel,[x+.109,y+.22,z+.029],[x+.117,y+.241,z+.032],.041);
    box(trim,x,y-.177,z,.335,.047,.213,.014);
    box(0x43301f,x-.068,y,z+.109,.041,.47,.018,.006);
    box(alloy,x-.068,y+.038,z+.121,.052,.07,.025,.007);
  }
  if(!van&&!truck){
    box(dark,.198,1.186,2.23,.525,.317,.142,.03);
    bar(trim,[-.42,.809,2.261],[.67,.809,2.261],.039);
    bar(steel,[.195,.803,2.264],[.195,1.237,2.284],.055);
    const spare=wheel.clone();
    spare.position.set(.209,1.233,2.365);body.add(spare);
    jerry(-.459,.991,2.313,armored?0x58633d:red);
    box(trim,-.466,.737,2.303,.377,.045,.259,.015);
    if(armored){
      // Rear ladder
      for(const x of [-.716,-.437])cable(trim,[[x,1.242,2.223],[x,1.867,2.097],[x,1.949,2.04],[x,1.991,1.813]],.021);
      for(let j=0;j<4;j++)bar(steel,[-.716,1.329+j*.147,2.194-j*.029],[-.437,1.329+j*.147,2.194-j*.029],.016);
    }
  }
  function bag(x,y,z,w,h,d,color) {
    const n=26,m=15,positions=[],uv=[],idx=[];
    const path=(f,a,extra=0)=>{
      const b=f*2-1;
      let size=1-.26*b**8-.119*Math.exp(-Math.pow((Math.abs(b)-.575)*23,2));
      const wave=.044*Math.sin(5*a+f*8)+.031*Math.cos(8*a-f*3)+.027*Math.cos(9*a+f*11);
      const round=v=>Math.sign(v)*Math.abs(v)**.676;
      return [x+b*w*.5,y+round(Math.cos(a))*(h*.5*(size+wave)+extra),z+round(Math.sin(a))*(d*.5*(size+wave)+extra)];
    };
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const a=i*(m+1)+j;
      positions.push(...path(i/n,j*TAU/m));uv.push(i/n,j/m);
      if(i<n&&j<m)idx.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1);
    }
    for(const i of [0,n]){
      const center=positions.length/3;
      positions.push(x+((i?1:-1)*(w/2+.018)),y,z);uv.push(0,0);
      for(let j=0;j<m;j++){const a=i*(m+1)+j;if(!i)idx.push(center,a+1,a);else idx.push(center,a,a+1)}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    add(g,color,[0,0,0]);
    for(const f of [.21,.79]){
      const pts=Array.from({length:15},(_,j)=>path(f,j*TAU/14,.014));
      cable(0x47301c,pts,.025,23);cable(0xc8813e,pts,.017,21);
      const a=path(f,HALF,.032);
      box(steel,...a,.077,.067,.025,.008,undefined,metal);
      box(0xe0a355,a[0],a[1],a[2]+.014,.041,.039,.014);
    }
    cable(0x51371f,Array.from({length:15},(_,j)=>path(j/14,HALF+.28,.009)),.009,19);
  }
  function hardcase(x,y,z,w,h,d,col){
    box(col,x,y,z,w,h,d,.043);box(steel,x,y+.082,z,w+.014,.022,d+.015,.009);
    for(const s of [-1,1]){
      box(trim,x+s*w*.318,y,z,.042,h+.021,d+.016,.011);
      box(alloy,x+s*w*.318,y+.045,z+d*.5+.014,.058,.092,.025,.007);
    }
    box(trim,x,y,z+d*.5+.023,.139,.055,.031,.009);
  }
  // Tray and folded camping equipment use the roof on wagons and the bed on the pickup.
  const tray=truck?1.308:roofY+.104, back=truck?1.983:rearTop-.144, start=truck?.649:frontTop+.18;
  const rw2=truck?.844:.758;
  box(0x25231f,0,tray-.025,(back+start)*.5,rw2*2,.041,back-start,.015);
  for(const s of [-1,1]){
    for(const y of [tray,tray+(truck?.432:.183)]){
      bar(trim,[s*rw2,y,start],[s*rw2,y,back],.022);
      if(s>0)for(const z of [start,back])bar(trim,[-rw2,y,z],[rw2,y,z],.021);
    }
    for(let j=0;j<5;j++){
      const z=start+(back-start)*j/4;
      bar(steel,[s*rw2,tray-(truck?.075:.166),z],[s*rw2,tray+(truck?.427:.181),z],.017);
    }
  }
  if(truck){
    box(trim,0,1.328,.686,1.704,.094,.081,.024);
    for(const x of [-.741,.741])bar(trim,[x,1.302,.711],[x,1.928,.729],.039);
    bar(trim,[-.742,1.928,.729],[.742,1.928,.729],.04);
    const spare=wheel.clone();spare.position.set(-.34,1.543,.914);body.add(spare);
    hardcase(-.278,1.502,1.654,.892,.379,.512,0x896b42);
    jerry(.338,1.568,1.851,0xd84313);jerry(.676,1.568,1.851,0x77723b);
    bag(.397,1.612,1.194,.673,.514,.729,0x816240);
    bag(-.276,1.886,1.655,.935,.312,.489,0xb08b54);
  } else {
    bag(-.161,tray+.207,back-.378,1.058,.407,.626,van?0x767342:0xa87843);
    if(van)bag(.193,tray+.177,back-1.227,.986,.359,.528,0x6b5837);
    else hardcase(-.203,tray+.169,start+.334,.926,.297,.497,armored?0x706736:0x685840);
    if(armored){
      for(const z of [start+.565,back-.64])bag(.183,tray+.19,z,.898,.365,.562,0x85713f);
      bar(0x92603a,[.838,tray+.172,start],[.838,tray+.172,back],.108,base,15);
      for(const z of [start+.197,back-.215])ring(trim,.838,tray+.172,z,.109,.016);
      box(trim,0,tray+.055,start-.054,1.401,.159,.161,.031);
      for(let i=-8;i<=8;i++)box(ochre,i*.077,tray+.061,start-.146,.066,.075,.046,.01,undefined,lens);
    }
    jerry(.533,tray+.24,back-.241,van?0x755530:0x64603b);
    for(const x of [-.596,.255]){
      cable(0xb88547,[[x,tray+.095,back+.025],[x-.08,tray+.373,back-.158],[x-.096,tray+.38,back-.526],[x-.085,tray+.124,back-.837]],.014,17);
    }
  }
  // Mud flecks and stone chips, concentrated near the arch lips, sills and hatch edges.
  let state=376347;
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const fleck=new T.BufferGeometry();
  fleck.setAttribute('position',new T.Float32BufferAttribute([-.67,0,0,.29,-.48,0,.09,.61,0],3));
  fleck.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));fleck.computeVertexNormals();
  for(let j=0;j<1574;j++){
    const side=j>510,x=(rand()-.5)*1.339,sign=rand()>.5?1:-1;
    const y=baseY+.064+rand()**2*(belt-baseY-.153),z=-2.106+rand()*4.129;
    if(side&&axles.some(a=>Math.hypot(a-z,(y-baseY)*1.18)<archR+.089))continue;
    const r=.006+rand()**3*.04;
    add(fleck,rand()>.67?0x62422b:0xae7745,side?[sign*(W+.001),y,z]:[x,y,2.188],side?[0,sign*HALF,rand()*.75-.375]:[0,0,rand()+.37],base,v=>v.set(v.x*r,v.y*r*1.6,.002));
  }
  done();
  // Bend a sprung rod, and advect waves down a frayed red pennant in local coordinates.
  const aerial=new T.Group();
  const anchor=truck?1.696:back-.061, top=truck?1.748:tray+.169;
  aerial.position.set(-rw2,top,anchor);body.add(aerial);
  const mast=kit(aerial,true),len=3.051-top;
  mast.bar(trim,[0,0,0],[0,len,0],.009,metal,6);
  mast.bar(steel,[0,0,0],[0,.107,0],.024);
  for(let i=0;i<6;i++)mast.ring(steel,0,.11+i*.015,0,.013,.006,[HALF,0,0],metal,8);
  mast.bar(ochre,[0,len-.04,0],[0,len+.002,0],.014);
  mast.done();
  const cloth=new T.PlaneGeometry(1,1,17,5);
  const flag=new T.Mesh(cloth,new T.MeshStandardMaterial({color:0xeb350b,emissive:0x431304,map,roughness:.83,side:T.DoubleSide}));
  flag.frustumCulled=false;flag.castShadow=true;aerial.add(flag);
  const uv=cloth.attributes.uv,xyz=cloth.attributes.position;
  const torn=Array.from({length:xyz.count},()=>rand()*.076);
  let spin=0, accel=0;
  function update({dt=.016,time=0,wind=0,speed=0,steer=0,brake=false,hit=0,rough=0}={}){
    const travel=clamp(speed/20,0,1.5), vib=.25+.75*travel;
    spin=(spin-dt*speed/R)%TAU;
    const spring=Math.sin(23*time)*Math.exp(-3*(1-hit))*hit;
    accel+=((brake?1:0)-accel)*(1-Math.exp(-dt*7));
    const heave=(.006+rough*.029)*vib*(Math.sin(time*8.7)+.52*Math.sin(time*27));
    body.position.y=(van?.132:.084)+heave+.088*spring;
    body.rotation.x=.005*Math.cos(time*6.7)*vib+rough*.011*Math.sin(time*10)-accel*.028+.048*spring;
    body.rotation.z=.048*steer*travel+.005*vib*Math.sin(time*12)+rough*.018*Math.sin(time*8.27);
    glow.emissiveIntensity=(brake||hit>.48)?3.8:.64;
    haloMaterial.opacity=(brake||hit>.48)?.96:.48;
    for(const halo of halos)halo.scale.setScalar(brake?.97:.686);
    for(const {s,hub,t,front} of wheels){
      hub.rotation.y=s*HALF-(front?steer*.338:0);
      hub.position.y=R+rough*.017*Math.sin(time*18+s+(front?1:0));
      t.rotation.z=s*spin;
    }
    aerial.rotation.x=.069*travel+.045*vib*Math.sin(time*7.65)+spring*.18;
    aerial.rotation.z=-.032*wind+.073+.075*steer+.032*Math.cos(time*5.1);
    for(let i=0;i<xyz.count;i++){
      const u=uv.getX(i),v=uv.getY(i),wave=time*(8+travel*13)-u*9+.72*v;
      const reach=.712*u-torn[i]*u**9;
      xyz.setXYZ(i,(-.49-steer*.235+.275*wind)*reach+.058*u*Math.sin(wave),
        len-.022-.245*(1-v)*(1-u*.266)+u*(.038*Math.sin(wave+.6)-.072+.04*travel),reach*.733+u*.08*Math.sin(wave-1));
    }
    xyz.needsUpdate=true;cloth.computeVertexNormals();
  }
  update({dt:0});
  return {root,update};
}
