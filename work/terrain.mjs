import * as T from 'three';
import {randomStream,clamp} from './dynamics.mjs';
import {obstacle} from './hazards.mjs';
import {addBiome} from './biomes.mjs';
import {addCliffs} from './cliffs.mjs';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

function painted(w,h,fn){
 const tile=document.createElement('canvas');tile.width=w;tile.height=h;
 fn(tile.getContext('2d'),w,h);const tex=new T.CanvasTexture(tile);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function road(scene,sim,map,stone){
 const {path,height,length,stage,chapter}=sim;
 const wet=[1,4,5].includes(chapter);
 const near=Array.from({length:29},(_,i)=>(i-14)*.38),far=[5.8,6.6,7.8,9,11,13,16,20,24,32,43,60,90,155];
 const cross=[...far.map(x=>-x).reverse(),...near,...far];
 const uniform={value:0};
 const mat=new T.MeshStandardMaterial({map,roughness:wet?.42:1,bumpMap:map,bumpScale:.048,vertexColors:true});
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uStone={value:stone};shader.uniforms.uTime=uniform;
  shader.fragmentShader='uniform sampler2D uStone;uniform float uTime;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 sUV = vMapUv;
    float shoulder=smoothstep(.28,.50,abs(sUV.x-.5)+.018*sin(11.*sUV.y)+.012*sin(sUV.y*25.));
    vec3 rubble=texture2D(uStone, sUV.yx*1.65+0.12*vec2(sin(5.3*sUV.x),cos(2.1*sUV.y))).rgb;
    vec3 grit=texture2D(map, sUV*vec2(.39,.74)+.038*vec2(sin(9.*sUV.y),cos(14.*sUV.x))).rgb;
    vec3 base=texture2D(map, sUV).rgb;
    vec3 bed=mix(base,mix(grit,rubble,.32),shoulder);
    float grey=dot(bed,vec3(.30,.57,.13));
    float ridge=abs(abs(sUV.x-.5)-.086);
    float rut=1.-smoothstep(.009,.036,ridge);
    float verges=smoothstep(.24,.49,abs(sUV.x-.5)+.026*sin(sUV.y*14.)+.032*sin(sUV.y*17.));
    ${[
     '',
     'bed=vec3(grey)*mix(vec3(.69,.52,.39), vec3(.23,.38,.099),verges);bed*=1.-rut*.42;',
     'bed=vec3(.43+grey*.68,.52+grey*.68,.61+grey*.68)*(1.-rut*.6); bed*=.85+verges*.38;',
     'bed=vec3(grey)*mix(vec3(1.38,1.06,.64),vec3(.87,.94,.23),verges);',
     'bed=vec3(grey)*mix(vec3(.53,.52,.46),vec3(.11,.25,.16),verges);bed*=1.-rut*.42;',
     'bed=vec3(grey)*mix(vec3(.78,.69,.68),vec3(.31,.33,.38),verges);bed*=1.-rut*.23;',
     'bed=mix(vec3(.76,.42,.137),bed,.40); bed*=1.-rut*.24;'
    ][chapter]}
    vec3 detail=texture2D(map, 2.38*sUV.yx).rgb;
    bed*=.74+detail.r*.6;
    float trailMask=.5+.5*sin(sUV.y*1.8+sin(sUV.x*3.2)+1.48*sin(sUV.y*.97));
    bed*=.9+.16*trailMask;
    float windShade=.5+.5*sin(sUV.y*1.3+sin(.64*sUV.y)+1.3*sUV.x+.7*uTime);
    diffuseColor.rgb*=bed*(1.-windShade*windShade*.18);
  `);
 };
 const mult=new T.Color(chapter?0xffffff:stage===1?0xfff6e3:stage===4?0xf0e1d8:0xffd3b3);
 for(let start=-24;start<length+180;start+=48){
  const pos=[],uv=[],col=[],idx=[];
  for(let j=0;j<=64;j++){
   const d=start+j*.75;
   cross.forEach((off,i)=>{
    const x=path(d)+off;
    const y=height(d,off);
    const rough=clamp((Math.abs(off)-3.3)/2.4);
    const edge=1-.33*rough-.14*clamp(Math.abs(off)/30);
    pos.push(x,y,-d);
    uv.push(.5+(off+.114*Math.sin(d*.33)+.32*Math.cos(d*.087))/(11.2+.83*Math.sin(d*.172)),d/12.8+.085*Math.sin(d*.295));
    const f=edge*(1+.057*Math.cos(x*3.57+d*4.03)+rough*.11*Math.sin(x*41.07+d*.27));
    col.push(mult.r*f,mult.g*f,mult.b*f);
    if(j&&i){
     const a=j*cross.length+i,b=a-cross.length;
     idx.push(b-1,b,a,a,a-1,b-1);
    }
   });
  }
  const g=new T.BufferGeometry();
  for(const [k,a,n] of [['position',pos,3],['color',col,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));
  g.setIndex(idx);g.computeVertexNormals();
  const patch=new T.Mesh(g,mat);patch.receiveShadow=true;scene.add(patch)
 }
 return uniform;
}
function rockForm(seed,large){
 const g=new T.SphereGeometry(1,large?28:8,large?18:6);
 const p=g.attributes.position,c=[],tex=g.attributes.uv;
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const lobe=Math.sin(x*3.1+seed+z*1.2)*Math.sin(z*3.8+y*2.4)*.16+.05*Math.cos(y*12+x*5+seed)+.04*Math.sin(x*17+z*7+y*13+seed*2);
  const pow=t=>Math.sign(t)*Math.pow(Math.abs(t),.71);
  const r=1+lobe;
  p.setXYZ(i,pow(x)*r+.13*y,pow(y)*r+.17*x-.11*z,pow(z)*r*.81);
  const k=(.55+.32*y+.13*Math.sin(y*22+2.5*x+seed))*(.77+.2*Math.sin(seed));
  c.push(k,k*.94,k*.88);tex.setXY(i,tex.getX(i)*2.7,tex.getY(i)*1.35);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g;
}
function cases(){
 const a=[],color=new T.Color();
 function piece(x,y,z,w,h,depth,paint){
  const g=new T.BoxGeometry(w,h,depth);g.translate(x,y,z);color.set(paint);
  let cols=[];for(let i=0;i<g.attributes.position.count;i++)cols.push(color.r,color.g,color.b);
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));a.push(g);
 }
 piece(0,.395,0,1.34,.79,.86,0xff6207);
 piece(0,.79,0,1.39,.18,.88,0xff7610);
 piece(0,.686,0,1.38,.044,.885,0x29241a);
 for(const side of [-1,1]){
  piece(side*.41,.433,0,.092,.89,.91,0x201f1a);
  piece(side*.41,.64,.46,.106,.135,.025,0x8b9290);
  piece(side*.63,.435,0,.095,.85,.865,0xa8430e);
 }
 piece(0,.395,.44,.46,.18,.022,0xfff3dc);
 piece(0,.395,.447,.18,.47,.02,0xfff3dc);
 piece(.56,1.43,-.36,.036,1.5,.04,0x222122);
 piece(.36,2.03,-.36,.44,.26,.02,0xff5205);
 const g=mergeGeometries(a);a.forEach(i=>i.dispose());return g;
}
function roadFurniture(scene,sim,rnd,stone){
 const {path,height,length,objects,stage}=sim;
 const local=(d,x,y=0)=>[path(d)+x,height(d,x)+y,-d];
 const rockMat=new T.MeshStandardMaterial({color:[0xffffff,0x8fa49a,0xa9d6ff,0xdfd4b8,0x89a7ae,0x849fbb,0xffd69a][sim.chapter],map:stone,vertexColors:true,bumpMap:stone,bumpScale:.12,roughness:.96});
 const stones=Array.from({length:4},(_,i)=>rockForm(i*43+2,true));
 const boxGeo=cases(),boxMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.64,emissive:0x431300});
 const beacons=[],hazeMap=painted(96,96,c=>{
  const b=c.createRadialGradient(48,48,0,48,48,48);
  b.addColorStop(0,'#fff');b.addColorStop(.1,'#ffb440c0');b.addColorStop(.31,'#ff630639');b.addColorStop(1,'#f84b0000');c.fillStyle=b;c.fillRect(0,0,96,96)
 });
 const glow=(size,color=0xff7c18)=>{
  const l=new T.Sprite(new T.SpriteMaterial({map:hazeMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color,toneMapped:false}));
  l.scale.set(size,size,1);return l
 };
 for(const o of objects){
  const special=!o.loot&&o.kind!=='落石';
  const b=special?obstacle(o.kind,sim.seed+o.d*52,stone):new T.Mesh(o.loot?boxGeo:stones[Math.floor(rnd()*4)],o.loot?boxMat:rockMat);
  b.position.set(...local(o.d,o.x,o.loot?0:.17));
  if(special){b.scale.setScalar(o.r);b.rotation.y=(rnd()>.5?1:-1)*(.21+rnd()*.49)}else if(!o.loot){
   b.scale.set(o.r,o.r*(.67+rnd()*.24),o.r*.88);b.rotation.y=rnd()*4;
  }else{
   const l=glow(2.15,0xffd573);l.position.set(.52,2.2,-.33);b.add(l);beacons.push(l)
  }
  b.castShadow=b.receiveShadow=true;scene.add(b);o.body=b;
 }
 const shapes=[rockForm(31,false),rockForm(15,false)];
 const dummy=new T.Object3D();
 const peg=painted(32,256,(c,w,h)=>{
  c.fillStyle='#382e25';c.fillRect(0,0,w,h);
  c.fillStyle='#e6d5af';c.fillRect(0,0,w,120);
  c.fillStyle='#ed5324';c.fillRect(0,13,w,46);
  c.fillStyle='#25221c';c.fillRect(0,70,w,18);
  c.fillStyle='#ffd697';c.fillRect(0,11,w,4)
 });
 const pegGeo=new T.CylinderGeometry(.044,.055,1.25,7),pegMat=new T.MeshStandardMaterial({map:peg,roughness:.82});
 const pegs=new T.InstancedMesh(pegGeo,pegMat,Math.ceil(length/27)*2+16);
 let q=0;
 for(let d=16;d<length+49;d+=27){
  for(const side of [-1,1]){
   if(rnd()<.23)continue;
   dummy.position.set(...local(d,side*(5.22+rnd()*.33),.47));dummy.rotation.set((rnd()-.5)*.28,0,rnd()*.28-.14);
   dummy.updateMatrix();pegs.setMatrixAt(q++,dummy.matrix)
  }
 }
 pegs.count=q;pegs.castShadow=true;scene.add(pegs);
 // Sparse stones on the driving line, crumbled scree and slabs on the embankments.
 for(let v=-20;v<length+120;v+=48){
  const batch=new T.InstancedMesh(shapes[rnd()>.5?0:1],rockMat,250);
  batch.count=[250,105,124,82,122,250,37][sim.chapter];
  for(let i=0;i<batch.count;i++){
   const d=v+rnd()*48;
   const off=(rnd()>.5?-1:1)*(i<50?rnd()*4.4:4.5+rnd()**2*9);
   let r=i<50?.016+rnd()*.058:.025+rnd()**3*(Math.abs(off)<5.85?.24:1.22);
   dummy.position.set(...local(d,off,-r*.11));
   dummy.rotation.set((rnd()-.5)*.54,rnd()*5,(rnd()-.5)*.51);
   dummy.scale.set(r*(1+rnd()*.48),r*(.31+rnd()*.64),r);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix)
  }
  batch.receiveShadow=true;batch.castShadow=true;scene.add(batch);
 }
 // Elevated reflective chevron boards on the outside of long bends.
 const chevron=painted(128,156,(c,w,h)=>{
   c.fillStyle='#191b1a';c.fillRect(0,0,w,h);c.fillStyle='#efaa26';c.fillRect(4,4,120,148);c.fillStyle='#1e1e1d';
   c.beginPath();c.moveTo(14,11);c.lineTo(61,11);c.lineTo(117,78);c.lineTo(61,145);c.lineTo(14,145);c.lineTo(69,78);c.fill();
 });
 const signMat=new T.MeshStandardMaterial({map:chevron,roughness:.71,emissiveMap:chevron,emissive:0x4a3011,side:T.DoubleSide});
 const panel=new T.PlaneGeometry(1.02,1.21),rail=new T.CylinderGeometry(.052,.054,1.67,8),railMat=new T.MeshStandardMaterial({color:0x867766});
 for(let d=45;d<length;d+=34){
  const k=sim.slope(d+12)-sim.slope(d-12);
  if(Math.abs(k)<.079)continue;
  const side=-Math.sign(k);
  for(const at of [d,d+8]){
   const board=new T.Mesh(panel,signMat),post=new T.Mesh(rail,railMat);
   board.position.set(...local(at,side*5.7,1.68));board.scale.x=-side;board.rotation.y=-Math.atan(sim.slope(at))+side*-.16;
   post.position.set(...local(at,side*5.7,.79));post.position.z-=.12;post.castShadow=board.castShadow=true;
   scene.add(board,post)
  }
 }
 for(const side of [-1,1]){
  const flagpole=new T.Mesh(new T.CylinderGeometry(.047,.075,4.4,9),railMat);flagpole.position.set(...local(length,side*5.22,2.12));scene.add(flagpole);
  const flag=new T.Mesh(new T.PlaneGeometry(.63,3.15),new T.MeshBasicMaterial({color:0xfa4b05,side:T.DoubleSide}));
  flag.position.copy(flagpole.position);flag.position.x+=side*.32;flag.position.y+=.62;scene.add(flag);
  const lamp=glow(4,0xffdd9f);lamp.position.copy(flagpole.position);lamp.position.y+=2.28;scene.add(lamp);beacons.push(lamp)
 }
 // A glancing blow kicks up shale from the point of contact.
 const chips=new T.InstancedMesh(shapes[0],rockMat,64);
 const shards=Array.from({length:32},()=>[rnd(),rnd(),rnd(),rnd()]);
 chips.frustumCulled=false;chips.count=0;scene.add(chips);
 return t=>{
  chips.count=0;
  for(const o of objects){
   const dist=sim.state.d-o.d;
   o.body.visible=dist<9&&!(o.loot&&o.touched);
   if(!o.impact||dist>9)continue;
   const h=o.impact,age=sim.state.elapsed-h.time;
   const force=clamp(h.speed/27,.48,1.23),side=h.side;
   const move=1-Math.exp(-age*7);
   const x=o.x+side*move*1.45*force,d=o.d+move*1.78*force;
   o.body.position.set(...local(d,x,.1-.45*move));
   o.body.rotation.z=-side*move*1.28;
   if(age>.85)continue;
   for(const [u,v,w,b] of shards){
    const z=o.d-.6+age*(v*10-1)*force;
    const offset=o.x+side*(.5-u+age*(u*16-3)*force);
    const y=.28+age*(1.4+4.7*w)*force-6.4*age*age;
    if(y<0)continue;
    dummy.position.set(...local(z,offset,y));
    dummy.rotation.set(age*13*u,v*11,age*17*w);
    const size=.025+.109*b*b;
    dummy.scale.set(size*1.42,size,size*.7);
    dummy.updateMatrix();chips.setMatrixAt(chips.count++,dummy.matrix);
   }
  }
  if(chips.count)chips.instanceMatrix.needsUpdate=true;
  for(const b of beacons)b.material.opacity=.85+.15*Math.sin(t*6);
 };
}
function tirePrints(scene,sim){
 const texture=painted(64,64,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,0);
  g.addColorStop(0,'#33150000');g.addColorStop(.16,'#2a1308cd');
  g.addColorStop(.84,'#281306cd');g.addColorStop(1,'#33150000');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  c.globalCompositeOperation='destination-out';c.fillStyle='#0006';
  for(let i=0;i<4;i++){
   c.beginPath();c.moveTo(6,16*i);c.lineTo(32,16*i+7);c.lineTo(58,16*i);
   c.lineTo(56,16*i+7);c.lineTo(32,16*i+13);c.lineTo(5,16*i+7);c.fill();
  }
 });
 texture.wrapT=T.RepeatWrapping;
 const mat=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.32,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 const span=[.812,.888,.919,.925][sim.car],half=sim.car?.195:.144;
 const g=new T.BufferGeometry(),idx=[],rows=60;
 const xyz=new T.BufferAttribute(new Float32Array(rows*4*3),3).setUsage(T.DynamicDrawUsage);
 const uv=new T.BufferAttribute(new Float32Array(rows*4*2),2).setUsage(T.DynamicDrawUsage);
 for(let i=4;i<rows*4;i+=2)idx.push(i-4,i-3,i+1,i-4,i+1,i);
 g.setIndex(idx);g.setAttribute('position',xyz);g.setAttribute('uv',uv);
 const mesh=new T.Mesh(g,mat);
 mesh.frustumCulled=false;scene.add(mesh);
 let last=-10,n=0;
 return car=>{
  const s=sim.state;
  if(s.d-last<.21)return;
  const yaw=car.rotation.y,cos=Math.cos(yaw),sin=Math.sin(yaw);
  const cx=car.position.x+1.47*sin,cd=s.d-1.47*cos;
  if(n===rows){
   xyz.array.copyWithin(0,12);uv.array.copyWithin(0,8);n--;
  }
  for(let i=0;i<4;i++){
   const across=(i<2?-span:span)+(i%2?half:-half);
   const x=cx+across*cos,d=cd+across*sin;
   xyz.setXYZ(n*4+i,x,sim.height(d,x-sim.path(d))+.016,-d);
   uv.setXY(n*4+i,i%2,s.d/.512);
  }
  mat.opacity=.29+.11*s.slip+(s.brake?.12:0);
  g.setDrawRange(0,n*12);n++;last=s.d;
  xyz.needsUpdate=uv.needsUpdate=true;
 };
}
export function buildTerrain(scene,sim,images){
 const rnd=randomStream(sim.seed^12908);
 function texture(img){
  const t=new T.Texture(img);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.needsUpdate=true;return t;
 }
 const stone=texture(images.shale),map=texture(images.dirt);
 const timer=road(scene,sim,map,stone);
 const biome=sim.chapter?addBiome(scene,sim,stone):addCliffs(scene,{...sim,texture:stone});
 const props=roadFurniture(scene,sim,rnd,stone);
 const print=tirePrints(scene,sim);
 return (t,car)=>{timer.value=t;biome?.(t);props(t);print(car)};
}
