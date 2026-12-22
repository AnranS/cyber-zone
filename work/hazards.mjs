import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {randomStream} from './dynamics.mjs';

// Keep a compact footprint so a fallen trunk or a chunk of ice still fits the driving gap.
export function obstacle(kind,seed,stone){
 const rand=randomStream(seed),parts=[],v=(...a)=>new T.Vector3(...a);
 function push(g,color){
  const base=new T.Color(color),p=g.attributes.position,colors=[];
  for(let i=0;i<p.count;i++){
   const gain=.52+Math.min(1,Math.max(0,p.getY(i)))*.61+rand()*.19;
   colors.push(base.r*gain,base.g*gain,base.b*gain);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  parts.push(g);
 }
 function rod(a,b,rad,tip,col){
  const axis=b.clone().sub(a),center=b.clone().lerp(a,.5);
  const g=new T.CylinderGeometry(tip,rad,axis.length(),13,3);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(v(0,1,0),axis.normalize()));
  g.translate(...center.toArray());push(g,col);
 }
 const ice=kind==='冰块';
 if(ice){
  for(let i=0;i<7;i++){
   const g=new T.DodecahedronGeometry(.7,0);
   const p=g.attributes.position;
   for(let j=0;j<p.count;j++){
    let x=p.getX(j),y=p.getY(j),z=p.getZ(j);
    p.setXYZ(j,x+.18*y,y+.13*Math.sin(x*4.9+z*1.47),z);
   }
   const scale=i?.43+rand()*.36:1;
   g.scale(scale*.97,scale*(1+rand()*.72),.92*scale);
   g.rotateZ(rand()-.5);g.rotateY(rand()*6.28);
   g.translate(i?(rand()-.5)*1.45:0,.15,i?(rand()-.5)*.92:0);
   g.computeVertexNormals();
   push(g,[0x4bb0e5,0x6babc3,0xd5faff][i%3]);
  }
 }else{
  const a=v(-.94,.19,-.03),b=v(.92,.27,.05);
  rod(a,b,.39,.27,0x916449);
  for(let i=0;i<12;i++){
   const t=i*6.28/12;
   rod(a.clone().add(v(.04,.36*Math.cos(t),.35*Math.sin(t))),b.clone().add(v(-.08,.26*Math.cos(t),.26*Math.sin(t))),.047,.023,i%2?0x5a4227:0x887446);
  }
  for(let i=0;i<5;i++){
   const q=-.73+.29*i+rand()*.18,dir=i%2?-1:1;
   const joint=v(q+.17,.44+rand()*.18,dir*(.13+rand()*.19));
   const tip=joint.clone().add(v(.21+rand()*.28,.13+rand()*.26,dir*.17));
   rod(v(q,.28,.03),joint,.113,.078,0x644023);
   rod(joint,tip,.077,.033,0x694939);
   if(i%2)rod(joint,tip.clone().add(v(-.39,.17,.12)),.044,.016,0x5c371b);
   rod(tip,tip.clone().add(v(.04,.031,-.014)),.033,.015,0xfdbd74);
  }
  rod(a,a.clone().add(v(-.02,0,0)),.312,.312,0xffbc79);
  rod(b,b.clone().add(v(.02,0,0)),.215,.215,0xffc97a);
 }
 const g=mergeGeometries(parts);
 for(const p of parts)p.dispose();
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:ice?.26:.92,bumpMap:stone,bumpScale:ice?.09:.24});
 mat.onBeforeCompile=shader=>{
  shader.uniforms.debris={value:stone};
  shader.fragmentShader='uniform sampler2D debris;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 marks=texture2D(debris,vBumpMapUv*vec2(2.1,.51)).rgb;
   diffuseColor.rgb*=.57+marks.r*1.21;
  `);
 };
 return new T.Mesh(g,mat);
}
