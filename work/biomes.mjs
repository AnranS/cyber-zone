import * as T from 'three';
import {randomStream,clamp} from './dynamics.mjs';

const {sin,cos,abs,pow,max,min,PI}=Math, tau=PI*2;
const plus=([x,y,z],a,b,c)=>[x+a,y+b,z+c];
const tint=(c,f)=>[c[0]*f,c[1]*f,c[2]*f];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const colors=new Map();
function rgb(n) {
 if(!colors.has(n))colors.set(n,new T.Color(n).toArray());
 return colors.get(n);
}

// Small cutout atlas for tree crowns, fir boughs, meadow grass and hanging moss.
function leaves(){
 const c=document.createElement('canvas');c.width=c.height=1024;
 const g=c.getContext('2d'),r=randomStream(774);
 function sprig(x,y,a,w,h,t){
  g.fillStyle='rgb('+t+','+t+','+t+')';
  g.beginPath();g.ellipse(x,y,w,h,a,0,tau);g.fill();
 }
 function line(x,y,u,v,w){
  g.strokeStyle='#abaaa0';g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
 }
 g.translate(256,256);
 g.save();g.beginPath();g.rect(-253,-253,506,506);g.clip();
 for(let i=0;i<112;i++){
   const a=r()*tau,b=pow(r(),.59),x=191*cos(a)*b,y=166*sin(a)*b;
   line(0,92,x,y,2+r()*5);
   for(let j=0;j<95;j++){
    const u=r()*tau,l=r()*49;
    sprig(x+cos(u)*l,y+sin(u)*l,r()*PI,4+r()*9,3+r()*3,Math.floor(166+78*r()-y*.06));
   }
 }
 g.restore();g.translate(512,0);
 g.save();g.beginPath();g.rect(-253,-253,506,506);g.clip();
 for(let k=0;k<24;k++){
   const x=(k%2?1:-1)*(105+121*r()),y=200-k*12+r()*36;
   line(0,-221,x,y,6);
   for(let j=0;j<22;j++){
    const f=j/22,u=x*f,v=-221+(y+221)*f;
    const u1=u+Math.sign(x)*(25+r()*27)*(1-f),v1=v+r()*48;
    line(u,v,u1,v1,3);
    for(let i=0;i<14;i++){
     const q=r();
     sprig(u+(u1-u)*q,v+(v1-v)*q,Math.sign(x)*r(),2+r()*3,6+r()*18,Math.floor(115+134*r()));
    }
   }
 }
 g.restore();g.translate(-512,512);
 for(let k=0;k<110;k++){
  const a=(r()-.5)*425,n=(r()-.5)*175,h=77+r()*354;
  g.fillStyle='hsl(54,9%,'+(53+r()*45)+'%)';
  g.beginPath();g.moveTo(n,252);g.quadraticCurveTo(n+a*.21,255-h*.67,a,252-h);
  g.quadraticCurveTo(n+a*.25,255-h*.69,n+4+r()*8,252);g.fill();
 }
 g.translate(512,0);
 for(let k=0;k<17;k++){
   const x=(r()-.5)*420,h=r()*360+95;
   for(let i=0;i<h;i+=5){
    const u=x+sin(i*.045+x)*11;
    line(u,-248+i,u,-241+i,3);
    sprig(u+sin(i)*6,-248+i,r()*PI,6+r()*6,4,Math.floor(128+r()*112));
   }
 }
 const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;return m;
}

function buffer(path){
 const p=[],c=[],uv=[],idx=[];
 let side=1;
 function put(v,f,u=0,w=0){
  // Compress overhanging crowns and twisting branches softly as they approach
  // the verge. All three vertices of each face stay on the same side of a bend.
  let x=v[0];
  if(path){
   const center=path(-v[2]),off=side*(x-center);
   if(off<8.15)x=center+side*(6.3+1.85*Math.exp((off-8.15)/1.85));
  }
  p.push(x,v[1],v[2]);c.push(...f);uv.push(u,w);return p.length/3-1;
 }
 function quad(a,b,d,e,col,slot=-1){
  const u=slot<0?0:.003+(slot%2)*.5,v=slot<0?0:slot<2?.503:.003;
  const t=put(a,col,u,v);
  put(b,col,u+.494,v);put(d,col,u+.494,v+.494);put(e,col,u,v+.494);
  idx.push(t,t+1,t+2,t+2,t+3,t);
 }
 function rod(a,b,r,s,col,n=4){
  const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
  const v=new T.Vector3(0,1,0);
  if(abs(axis.y)>.92)v.set(1,0,0);
  v.cross(axis).normalize();
  const w=v.clone().cross(axis);
  for(let i=0;i<n;i++){
   const angle=tau*i/n,q=v.clone().multiplyScalar(cos(angle)).addScaledVector(w,sin(angle));
   const rough=tint(col,.93+.2*sin(i*3.72+a[0]*5.2));
   const j=put(plus(a,q.x*r,q.y*r,q.z*r),tint(rough,.83));
   put(plus(b,q.x*s,q.y*s,q.z*s),rough);
   const k=(i===n-1?j+2-n*2:j+2);
   idx.push(j,j+1,k,k,j+1,k+1);
  }
 }
 function mount(scene,material,cast){
  if(!p.length)return;
  const g=new T.BufferGeometry();
  for(const [name,array,size] of [['position',p,3],['uv',uv,2],['color',c,3]])g.setAttribute(name,new T.Float32BufferAttribute(array,size));
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,material);
  m.castShadow=cast;m.receiveShadow=true;m.matrixAutoUpdate=false;
  m.name='Biome';scene.add(m);
 }
 return {put,quad,rod,idx,mount,set side(s){side=s}};
}

export function addBiome(scene,sim,stone){
 const {chapter:C,stage,route,length,height,path}=sim;
 const rand=randomStream((sim.seed^0x14a5)+stage*9991+route*81+C*2789);
 const R=(a,b)=>a+(b-a)*rand();
 const forest=C===1||C===4,grass=forest||C===3||C===6;
 const strip=[5.8,6.6,7.8,9,11,13,16,20,24,32,43,60,90,155];
 function here(d,x,h=0){
  // Match the road mesh's interpolation at broad shoulders.
  const u=abs(x),s=Math.sign(x);
  let k=1;
  while(k<strip.length-1&&strip[k]<u)k++;
  const l=strip[k-1],r=strip[k],f=(u-l)/(r-l);
  return [path(d)+x,height(d,l*s)*(1-f)+height(d,r*s)*f+h,-d];
 }
 const body=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 if(C===6){
  body.map=stone;
  body.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 trunkP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n trunkP=position;');
   shader.fragmentShader='varying vec3 trunkP;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    float t=trunkP.y;
    vec2 bark=trunkP.xz+vec2(.08*sin(t*1.7+trunkP.z),.06*sin(trunkP.x*4.+t*1.26));
    float knot=texture2D(map,vec2(t*.57,bark.x*2.75)).r;
    float crack=texture2D(map,vec2(t*.38,bark.y*2.27)).r;
    float rib=sin(103.*bark.x+72.*bark.y+8.*knot);
    diffuseColor.rgb*=.22+1.54*knot+1.24*crack+.15*rib;
    diffuseColor.rgb+=vec3(.24,.20,.14)*smoothstep(.54,.83,knot+crack);
   `);
  };
 }
 const veg=grass?new T.MeshLambertMaterial({map:leaves(),side:T.DoubleSide,vertexColors:true,alphaTest:.32,alphaToCoverage:true}):null;
 const wind={value:0};
 function sway(mat,code,key){
  mat.onBeforeCompile=shader=>{
   shader.uniforms.uGust=wind;
   shader.vertexShader='uniform float uGust;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n'+code);
  };
  mat.customProgramCacheKey=()=>key;
 }
 if(C===2)sway(body,`
    float flutter=sin(uGust*5.7+position.z*3.9+position.y*.8)+.45*sin(uGust*9.6+position.z*8.4);
    transformed.x+=.24*flutter*uv.y;
    transformed.y+=.07*flutter*uv.y;
  `,'prayerFlags');
 if(veg)sway(veg,`
    float flutter=sin(uGust*2.1+position.z*.87+position.x*.34)+.33*sin(uGust*4.4+position.x*2.7);
    float anchor=uv.y>.50?(uv.y-.50):uv.y;
    if(uv.x>.5&&uv.y<.5)anchor=.5-uv.y;
    transformed.x+=.16*flutter*anchor;
  `,'foliageWind');
 const alpine=C===2||C===5;
 const hills=new T.MeshStandardMaterial({map:stone,bumpMap:alpine?stone:null,bumpScale:.23,roughness:.96,side:T.DoubleSide,vertexColors:true});
 hills.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    float grain=dot(texture2D(map,vMapUv).rgb,vec3(.46,.42,.12));
    float veil=texture2D(map,vMapUv.yx*.37).r;
    diffuseColor.rgb*= ${C===6?'(.90+grain*.31+veil*.14)':'(.53+grain*1.54+veil*.36)'};
    ${alpine?`float shale=texture2D(map,vMapUv*vec2(2.16,4.4)+veil*.057).r;
    float fault=smoothstep(.37,.62,grain*.72+shale*.72);
    float basalt=1.-smoothstep(.18,.62,diffuseColor.b);
    diffuseColor.rgb*=.68+.81*shale+.14*veil;
    diffuseColor.rgb+=vec3(.33,.27,.16)*fault*basalt+vec3(.11,.13,.14)*smoothstep(.55,.72,shale);`:''}
  `);
 };
 hills.customProgramCacheKey=()=>C===6?'windSand':alpine?'frost':'crags';
 const groups=[],glints=[],side=(route+stage)%2?-1:1;
 let rock,obj,plant;
 function card(p,w,h,angle,col,slot,lean=0){
   const x=cos(angle)*w*.5,z=sin(angle)*w*.5;
   plant.quad(plus(p,-x,0,-z),plus(p,x,0,z),plus(p,x+lean,h,z),plus(p,-x+lean,h,-z),col,slot);
 }
 function tuft(d,o){
  const p=here(d,o,-.14),h=R(.36,forest?1.6:.94);
  const a=R(-1.6,1.6),f=tint(rgb(C===3?0xbba453:C===6?0xc69a52:C===1?0x70a33f:0x526c40),R(.52,1.19));
  card(p,h*2,h,a,f,2,.11);card(p,h*1.7,h*.93,a+1.61,f,2,.13);
 }
 // Offset crest lines and secondary spurs create parallax around each bend.
 function ridge(s,d0){
  const sand=C===6, Q=sand?31:alpine?31:20,N=alpine?55:32;
  for(let i=0;i<=N;i++){
   const d=d0+64*i/N,f=d*.095+C*1.74+s*2;
   for(let j=0;j<=Q;j++){
    const a=alpine?pow(j/Q,1.37):j/Q;
    let o=0,y=0,col;
    if(sand){
     const b=sin(.73*f)*2.4+sin(f*.32)*3.8;
     o=9+90*a+b*a;
     const q=(o-8)*.191+.85*sin(f*.62)+.59*sin(f*.93+o*.043);
     const wave=pow(.5+.5*sin(q+.43*sin(q+1.3)),.79);
     y=-1.1+min(1,a*7)*(1.1+wave*(6+3.3*sin(f*.31)+12*a)+3.1*a);
     col=tint(rgb(0xffc56e),.74+wave*.31+.055*sin(q*4));
    }else{
     const snow=C===2||C===5;
     const foot=C===5?9:forest?16:C===3?43:13.5+2.4*sin(.39*f);
     o=foot+a*76+a*(5.1*sin(f*.61)+2.6*sin(f*1.21));
     const ridge=.5+.5*cos(f*.75+2.7*a+sin(f*.51+a*11));
     const gaps=.52+.22*sin(f*.53)+.18*sin(f*.29+.5)+.08*sin(f*1.75);
     const flank=C===5?.54*min(1,a*6):C===2?.23*min(1,a*5):0;
     const shape=min(1,a*3.2)*(.13+.28*ridge)+a*.68;
     const H=forest?22:C===3?19:C===2?64:52;
     y=-2.5+H*(shape+flank*(1-a))*(gaps*.84+.24)+a*(1.28*sin(f*4.4+j*.91)+2.4*sin(f*.51+j*1.38));
     if(snow){
      const phase=f*1.68+sin(f*.51)*1.6+4.1*a;
      const crest=1-abs(sin(phase+.33*sin(phase*2.17)));
      const rift=1-abs(cos(phase*2.37+sin(phase*1.23+a*6)));
      const crack=abs(sin(phase*4.4+j*.075+sin(j*.52+f)));
      const noise=sin(d*31.13+j*71.15+s*8.35)*sin(d*18.51+j*1.51);
      const lift=min(1,a*12);
      const ledge=.65*sin(j*1.49+.7*sin(f*.93))+.4*sin(j*3.1+f*.12);
      y+=lift*((crest-.43)*(9+17*a)+(rift-.43)*(4+5*a)+(crack-.64)*2.4+ledge+noise*(.81+1.65*a));
      o+=lift*(.75*ledge+.51*noise)-min(1,a*5)*(3.8*crest+2.2*rift);
      const ice=rgb(C===2?0xf0fbff:0xdbe8f2);
      const stone=mix(rgb(C===2?0x374551:0x272830),rgb(C===2?0xaa9e83:0x93856b),
        clamp(.29+.39*ledge+.47*rift+.16*noise));
      const frost=clamp((a-(C===2?.21:.56))*4+.32*sin(f*2+j*.78)+.36*noise+.63*(crest-.26)+.25*ledge);
      col=mix(stone,ice,frost);
      col=tint(col,.68+.29*crack+.27*rift+.17*noise);
     }else col=rgb(C===3?0xa49672:C===1?0x30532c:0x223e35);
     col=tint(col,.64+.31*ridge+.15*sin(f*1.67+j*1.12));
    }
    const x=path(d)+o*s;
    const k=rock.put([x,y+height(d,s*o)*max(0,1-a*4),-d],col,d/10+y*.019,(o*.51+y)/9);
    if(i&&j){
     const v=k-Q-1;
     if(s===1)rock.idx.push(v-1,v,k,k,k-1,v-1);
     else rock.idx.push(v-1,k,v,k,v-1,k-1);
    }
   }
  }
 }
 function tree(d,o,far=false){
  const p=here(d,o,-.48),h=R(7,16.6)*(far?1.27:1);
  const fir=C===4,wood=rgb(fir?0x47372b:0x51452d);
  const bark=tint(wood,R(.57,1.21));
  const fork=plus(p,R(-.64,.64),h*(fir?.63:.41),R(-.81,.81));
  const crown=plus(fork,R(-.93,.93),h*(fir?.32:.42),0);
  obj.rod(p,fork,h*.027,h*.014,bark,far?4:6);
  obj.rod(fork,crown,h*.014,.055,bark);
  const color=tint(rgb(fir?0x366040:rand()>.55?0x548a32:0x39702b),R(.64,1.16));
  if(fir){
   for(let i=0;i<(far?3:5);i++){
    const k=i/(far?3:5),base=mix(p,crown,.115+.68*k),w=h*(.53-.32*k);
    const a=R(-1.3,1.3),h1=h*(far?.56:.39);
    card(base,w,h1,a,tint(color,.59+k*.61),1);
    card(base,w*1.05,h1*.97,a+1.52,tint(color,.7+k*.68),1);
   }
  }else{
   for(let j=0;j<(far?2:4);j++){
    const a=j*2.25+sin(d),l=j?h*R(.13,.26):0;
    const b=j?plus(fork,cos(a)*l,h*R(.13,.33),sin(a)*l):crown;
    if(j)obj.rod(fork,b,.15,.045,bark);
    const leaf=plus(b,0,-h*.2,0);
    card(leaf,h*.71,h*.48,a,color,0);
    card(leaf,h*.67,h*.53,a+1.71,tint(color,1.22),0);
    if(j&&!far&&rand()<.73){
     const k=R(1.6,5.3);
     card(plus(b,0,-k,0),R(.8,2.3),k,a*.48,tint(color,.93),3);
     const dip=plus(b,.21,-k*.69,.18);
     obj.rod(b,dip,.037,.03,rgb(0x49462c),3);
     obj.rod(dip,plus(dip,-.26,-k*.36,.12),.03,.009,rgb(0x384631),3);
    }
   }
  }
 }
 function sandFloor(d,o){
  const s=Math.sign(o),f=d*.095+C*1.74+s*2;
  const a=clamp((abs(o)-9)/(90+sin(.73*f)*2.4+sin(f*.32)*3.8));
  const q=(abs(o)-8)*.191+.85*sin(f*.62)+.59*sin(f*.93+abs(o)*.043);
  const w=pow(.5+.5*sin(q+.43*sin(q+1.3)),.79);
  const dune=-1.1+min(1,a*7)*(1.1+w*(6+3.3*sin(f*.31)+12*a)+3.1*a);
  const v=here(d,o);
  v[1]=max(v[1],dune+height(d,o)*max(0,1-a*4));
  return v;
 }
 function poplar(d,o){
  const p=sandFloor(d,o),h=R(2.35,7.3),color=tint(rgb(rand()<.33?0xb5a182:0x836044),R(.57,1.18));
  const w=h*R(.044,.088),axis=R(0,tau),tilt=R(.04,.28);
  const point=t=>plus(p,h*tilt*t*cos(axis)+w*.69*sin(t*9),h*t,h*tilt*t*sin(axis)+w*.46*sin(t*13));
  const trunk=[plus(p,0,-.86,0),point(.1),point(.24),point(.39),point(.53),point(.74)];
  for(let i=1;i<trunk.length;i++){
   obj.rod(trunk[i-1],trunk[i],w*(1.43-.17*i),w*(1.29-.17*i),color,9);
  }
  for(let k=0;k<7;k++){
   const a=axis+k*2.4,b=R(.8,1.7);
   const base=plus(p,cos(a)*w*1.36,.17,sin(a)*w*1.36);
   const toe=sandFloor(d+b*sin(a),o+b*cos(a));
   obj.rod(trunk[1],base,w*.61,w*.46,tint(color,.7),5);
   obj.rod(base,plus(toe,0,-.39,0),w*.49,.033,color,5);
  }
  const n=Math.floor(R(3,7));
  for(let j=0;j<n;j++){
   const a=j*2.38+axis,start=trunk[Math.floor(R(2,6))];
   const b=plus(start,cos(a)*h*R(.1,.29),h*R(-.07,.22),sin(a)*h*.22);
   const tip=plus(b,cos(a+.6)*h*.08,h*R(.06,.23),sin(a+.62)*h*.07);
   obj.rod(start,b,w*.43,w*.29,color,6);
   obj.rod(b,tip,w*.32,w*.17,color,5);
   if(rand()<.22)continue;
   for(let k=0;k<3;k++){
    const l=a+R(-1.7,1.7),c=plus(tip,cos(l)*h*R(.04,.17),h*R(.03,.21),sin(l)*h*.11);
    obj.rod(tip,c,w*.19,w*.074,tint(color,.73),4);
    obj.rod(c,plus(c,R(-.47,.41),R(.08,.84),R(-.38,.38)),w*.091,.006,color,3);
   }
  }
 }
 // Barycentric elevation of the actual triangle used by the graded shoulder.
 function grade(x,z){
  const d=-z,d0=Math.floor(d/.75)*.75,t=(d-d0)/.75;
  const o=x-path(d0)*(1-t)-path(d0+.75)*t;
  const s=Math.sign(o),u=abs(o);
  let i=1;
  while(i<strip.length-1&&strip[i]<u)i++;
  const l=strip[i-1],r=strip[i],a=s>0?l:-r,b=s>0?r:-l,f=(o-a)/(b-a);
  const A=height(d0,a),D=height(d0+.75,b);
  return f>t ? (1-f)*A+(f-t)*height(d0,b)+t*D : (1-t)*A+(t-f)*height(d0+.75,a)+f*D;
 }
 function animal(d,o){
  const p=here(d,o,-.055),a=R(-.72,.72)+(rand()<.5?PI:0),scale=R(.92,1.26);
  p[1]=grade(p[0],p[2]);
  const sx=scale*cos(a),sz=scale*sin(a);
  const tilt=clamp(grade(p[0]+.5*sx,p[2]+.5*sz)-grade(p[0]-.5*sx,p[2]-.5*sz),-.32,.32);
  const q=(x,y,z=0)=>plus(p,sx*x-sz*z,scale*y+x*tilt,sz*x+sx*z);
  const fur=tint(rgb(0xca8b49),R(.8,1.3)),dark=rgb(0x38271e);
  obj.rod(q(-.52,.74),q(.36,.82),.188,.217,fur,7);
  obj.rod(q(-.46,.64),q(.28,.68),.13,.145,rgb(0xede0be));
  obj.rod(q(-.48,.79),q(-.64,.63),.066,.027,dark,5);
  obj.rod(q(-.53,.74),q(-.58,.75),.186,.069,fur,7);
  const grazing=rand()<.21;
  const head=grazing?q(.81,.31):q(.58,1.23);
  obj.rod(q(.34,.84),head,.162,.081,fur,6);
  obj.rod(head,plus(head,cos(a)*.21,-.108,sin(a)*.21),.112,.06,dark,5);
  for(const s of [-1,1]){
    if(!grazing){
     const tip=q(.51,1.52,.096*s);
     obj.rod(q(.57,1.27,.053*s),tip,.031,.021,dark);
     obj.rod(tip,q(.58,1.78,.12*s),.021,.005,dark,3);
    }
    obj.rod(head,plus(head,-.095,.124,s*.089),.045,.014,fur,3);
    for(const m of [-1,1]){
     const knee=q(m*.39,.395,.139*s);
     const hoof=q(m*.43+R(-.117,.117),0,.134*s);
     hoof[1]=grade(hoof[0],hoof[2])-.082;
     obj.rod(q(m*.334,.75,.112*s),knee,.111,.052,fur,6);
     obj.rod(knee,hoof,.054,.04,dark,5);
     obj.rod(plus(hoof,.016,.133,0),hoof,.048,.064,dark,5);
    }
  }
 }
 function ice(d,o){
  // Tilted cleaved shards with separate dirty bases and fractured snow crusts.
  const h=R(1.7,5),r=R(1.13,3.1),shift=R(-.46,.46);
  const n=Math.floor(R(2,5));
  for(let k=0;k<n;k++){
   const p=here(d+R(-1.36,1.36),o+R(-1,1),-.89);
   const H=h*(k?R(.33,.88):1),w=r*(k?R(.29,.58):.86);
   const a0=R(0,tau);
   let prev;
   const lengths=Array.from({length:7},()=>R(.7,1.18));
   for(const t of [0,.48,.86,1]){
    const row=[];
    for(let i=0;i<7;i++){
     const a=tau*i/7+a0,rad=w*lengths[i]*(1-.62*t*t)*R(.87,1.13);
     const x=rad*cos(a)+shift*t*H;
     const y=t*H*(1+.17*sin(a+a0)+R(-.087,.087));
     const z=rad*sin(a)*.83+t*w*.22;
     const col=mix(rgb(0x465361),rgb(0xe6f4fb),clamp(t*1.21+.24*sin(a*3.18)));
     row.push(rock.put(plus(p,x,y,z),tint(col,R(.79,1.19)),(x+z*.62)/3,y/4));
    }
    if(prev)for(let i=0;i<7;i++){
     const j=(i+1)%7;
     rock.idx.push(prev[i],row[i],row[j],prev[i],row[j],prev[j]);
    }
    prev=row;
   }
   const tip=rock.put(plus(p,shift*H,H*1.09,w*.22),rgb(0xeaf6fd),.5,H*.27);
   for(let i=0;i<7;i++)rock.idx.push(prev[i],tip,prev[(i+1)%7]);
  }
 }
 const water=new T.MeshStandardMaterial({vertexColors:true,roughness:.29,metalness:.06,side:T.DoubleSide});
 water.onBeforeCompile=shader=>{
   shader.uniforms.uGust=wind;
   shader.vertexShader='varying vec2 lakeXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n lakeXZ=position.xz;');
   shader.fragmentShader='varying vec2 lakeXZ; uniform float uGust;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float wave=sin(lakeXZ.y*9.1+uGust*2.6+sin(lakeXZ.x*1.72+uGust))+
               sin(lakeXZ.y*17.+cos(lakeXZ.x*3.1+lakeXZ.y*.33)-uGust*1.4);
    diffuseColor.rgb *= .96+.08*wave;
    diffuseColor.rgb += vec3(.34,.40,.39)*smoothstep(1.72,2.,wave);
   `);
 };
 function lake(d0,s,b){
  // Flat water intersects a graded shingle bank. Its outer edges are buried,
  // never folded down as a vertical skirt.
  const level=.48,bank=[8,10,12,14,17,19,20,22,25];
  for(let i=0;i<=48;i++){
   const d=d0+i*64/48,shore=20+2.76*sin(d*.088)+1.76*sin(d*.15)+.55*cos(d*.47);
   for(let j=0;j<bank.length;j++){
    const u=bank[j],w=u+(shore-20)*clamp((u-10)/8);
    const a=here(d,s*w),slope=[-.48,-.22,.31,.59,.47,.18,-.017,-.39,-1.46][j];
    const k=clamp((u-9)/8);
    a[1]=a[1]*(1-k)+k*level+slope+.083*sin(d*.62+j*.52);
    const tintA=mix(rgb(0x758142),rgb(0xc6b37e),clamp((u-11)/7));
    const n=rock.put(a,tint(tintA,.79+.18*sin(j+d*.66)),d/6,w/6);
    if(i&&j){
     const v=n-bank.length;
     if(s>0)rock.idx.push(v-1,v,n,n,n-1,v-1);
     else rock.idx.push(v-1,n,v,n,v-1,n-1);
    }
   }
   for(let j=0;j<=16;j++){
    const f=j/16,w=shore-2.3+f*(82+3*cos(d*.18));
    const deep=clamp(f*4.3+.017*sin(d+j));
    const col=mix(rgb(0x7fcbc2),rgb(0x246586),deep);
    const n=b.put([path(d)+s*w,level,-d],tint(col,.93+.06*sin(d*1.68+j*.42)));
    if(i&&j){
     if(s>0)b.idx.push(n-18,n-17,n,n,n-1,n-18);
     else b.idx.push(n-18,n,n-17,n,n-18,n-1);
    }
   }
  }
 }
 const anchors=[];
 function pylon(d,o){
  const p=here(d,o,-.54),steel=rgb(0x566170),c=rgb(0x655643),tower=C===5;
  const rail=(u,v,r=.075)=>obj.rod(u,v,r,r,steel,3);
  if(tower){
   const levels=[[0,2.44],[4.8,1.75],[9.4,.98],[13.7,.63],[17.5,.52],[20,.08]];
   const corner=(i,k)=>plus(p,levels[i][1]*(k%3===0?-1:1),levels[i][0],levels[i][1]*(k<2?-1:1));
   for(let j=1;j<levels.length;j++)for(let k=0;k<4;k++){
    const u=corner(j-1,k),v=corner(j,k),w=corner(j,(k+1)%4);
    rail(u,v,.108);rail(v,w,.067);rail(u,w,.054);rail(v,corner(j-1,(k+1)%4),.052);
   }
   for(const t of [-1,1])for(const h of [13.7,17.5]){
    const k=plus(p,t*(h<16?4.45:3.28),h,0);
    rail(plus(p,0,h,0),k,.112);rail(plus(p,0,h+2.32,0),k);
    obj.rod(k,plus(k,0,-.86,0),.14,.14,rgb(0x24383c));
   }
  }else{
   obj.rod(p,plus(p,.06,7.89,0),.17,.1,c,7);
   obj.rod(plus(p,-1.41,7.22,0),plus(p,1.41,7.22,0),.1,.1,c);
   for(const s of [-1,1])obj.rod(plus(p,s*1.22,7.22,0),plus(p,s*1.22,7.54,0),.084,.1,rgb(0x33434a));
  }
  const ends=tower?[[4.45,12.84],[-4.45,12.84],[3.28,16.64],[-3.28,16.64]]:[[1.22,7.54],[-1.22,7.54]];
  ends.forEach(([x,y],i)=>{
    const next=plus(p,x,y,0),before=anchors[i];
    anchors[i]=next;
    if(!before)return;
    const wire=t=>plus(mix(before,next,t),0,-sin(t*PI)*(tower?2.15:.94),0);
    for(let k=0;k<9;k++)obj.rod(wire(k/9),wire((k+1)/9),.024,.024,rgb(0x2d333a),3);
  });
 }
 function flags(d,s){
  const cord=rgb(0x624f38),a=here(d,s*8.5,-.52),b=here(d+14,s*10,-.52);
  const u=plus(a,.18,4.86,.25),v=plus(b,-.04,4.57,0);
  obj.rod(a,u,.102,.061,cord,6);obj.rod(b,v,.102,.061,cord,6);
  const colors=[0x204fc5,0xf6f3dd,0xf53021,0x129348,0xf6ad09];
  for(let j=0;j<3;j++){
   const q=t=>plus(mix(u,v,t),.33*sin(t*PI),-sin(t*PI)*1.05-.59*j,0);
   for(let i=0;i<19;i++){
    const p=q(i/19),z=q((i+1)/19);
    obj.rod(p,z,.018,.018,cord,3);
    const c=rgb(colors[(i+j)%5]),dx=R(-.65,-.18);
    const l=plus(p,dx,R(-.53,-.32),-.08),r=plus(mix(p,z,.82),dx*.84,-.42,-.03);
    obj.quad(p,mix(p,z,.82),r,l,c);
    obj.quad(mix(l,p,.72),mix(r,z,.72),mix(r,z,.68),mix(l,p,.68),tint(c,.5));
   }
  }
 }
 function sign(d,s){
   const p=here(d,8*s,-.49),wood=rgb(0x533724);
   obj.rod(p,plus(p,0,3.19,0),.14,.1,wood,6);
   for(let j=0;j<2;j++){
    const k=j?-s:s,h=2.45-.57*j;
    const a=plus(p,-.73,h,0),b=plus(p,.73,h,0);
    obj.quad(a,b,plus(b,0,.49,0),plus(a,0,.49,0),rgb(0x92603b));
    const q=plus(p,.73*k,h,0);
    obj.quad(q,plus(q,.34*k,.23,0),plus(q,0,.49,0),q,rgb(0x966341));
    const v=plus(p,.56*k,h+.24,.024),paint=rgb(0xfde8b3);
    for(const t of [-1,1])obj.rod(v,plus(v,-.22*k,.151*t,0),.043,.043,paint);
    obj.rod(v,plus(v,-.64*k,0,0),.036,.036,paint);
   }
 }
 for(let origin=-22;origin<length+136;origin+=64){
  rock=buffer();obj=buffer(path);plant=buffer(path);
  const plane=buffer(),start=scene.children.length;
  for(const s of [-1,1]){
   obj.side=s;plant.side=s;
   ridge(s,origin);
   if(forest){
    for(let d=origin+R(.3,2.4);d<origin+64;d+=R(3,6.2))tree(d,R(8.5,15.6)*s);
    for(let d=origin+R(.3,3.1);d<origin+64;d+=R(3.2,5.6))tree(d,R(17,29)*s,true);
    for(let j=0;j<24;j++){
     const d=origin+R(0,64),o=R(6.8,12.9)*s;
     const q=here(d,o,-.31);
     card(q,R(2,4.9),R(1.22,2.75),R(-.98,.98),tint(rgb(C===4?0x425636:0x609543),R(.5,1)),0);
    }
   }
   if(grass)for(let j=0;j<(forest?92:C===3?130:12);j++)tuft(origin+R(0,64),s*R(6.2,C===3?14:12.6));
   if(C===2){
    if(s===side)flags(origin+R(22,29),s);
    for(let j=0;j<(s===side?3:6);j++)ice(origin+R(2,60),s*R(14,26));
   }
   if(C===3){
    if(s===side)lake(origin,s,plane);
    else{
      pylon(origin+27,s*10.8);
      if(rand()<.81||origin<0){
       const row=R(13.8,16.5);
       for(let j=0;j<7;j++){
        const d=origin+19+j*5.6+R(-1.1,1.1);
        animal(d,s*(row+(j%2)*4.6+R(-1.1,1.3)));
       }
      }
    }
   }
   if(C===4){
    if(s===side)sign(origin+R(34,53),s);
    for(let j=0;j<22;j++)glints.push(...here(origin+R(0,64),s*R(6.4,14.8),R(.32,3.3)));
   }
   if(C===5&&s===side)pylon(origin+R(23,29),s*16);
   if(C===6){
    const n=rand()<.23?0:Math.ceil(pow(rand(),1.77)*5);
    const center=origin+R(14,50);
    for(let j=0;j<n;j++)poplar(center+(j-.5*n)*R(3.6,6.9),s*R(12.8,23));
   }
  }
  rock.mount(scene,hills,false);obj.mount(scene,body,true);plant.mount(scene,veg,true);
  plane.mount(scene,water,false);
  groups.push({origin,nodes:scene.children.slice(start)});
 }
 let glow;
 if(glints.length){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(glints,3));
  glow=new T.ShaderMaterial({uniforms:{time:{value:0}},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`uniform float time;
      varying float v;
      void main(){
       float t=time+position.x*.89;
       vec3 p=position+.27*vec3(sin(t*1.26),cos(t*.78),sin(t*.71));
       vec4 mv=modelViewMatrix*vec4(p,1.);
       gl_PointSize=clamp(250./max(1.,-mv.z),1.,18.);
       gl_Position=projectionMatrix*mv;
       v=(.52+.48*sin(time*2.+p.z+p.x))*smoothstep(0.,8.,-mv.z)*(1.-smoothstep(28.,61.,-mv.z));
      }`,
    fragmentShader:`varying float v;
      void main(){
       float a=1.-smoothstep(.05,.5,length(gl_PointCoord-.5));
       gl_FragColor=vec4(1.,1.,.26,a*a*v);
      }`});
  const points=new T.Points(g,glow);scene.add(points);
 }
 function update(t){
   wind.value=t;
   if(glow)glow.uniforms.time.value=t;
   const d=sim.state?.d||0;
   for(const b of groups){
     const z=b.origin-d;
     for(const m of b.nodes)m.visible=z>-99&&z<216;
   }
 }
 update(0);
 return update;
}
