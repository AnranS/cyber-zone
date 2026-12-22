import * as THREE from 'three';

// A single indexed surface per stretch of road. All distances and texture scales in metres.
export function addCliffs(scene, {path, height, length, texture, stage = 0, seed = 1}) {
  let state = (seed >>> 0) ^ Math.imul(stage + 1, 0x741d94c3);
  function rand(a = 0, b = 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return a + (b - a) * (state / 4294967296);
  }
  const tau = 2 * Math.PI, {sin, cos, max, min} = Math;
  const open = stage === 1 || stage === 4;
  const valley = stage === 2 || stage === 3;
  const map = texture.clone();
  map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.repeat.set(1,1);
  map.anisotropy = 2;
  map.needsUpdate = true;
  const stone = new THREE.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: .074, roughness: .96, metalness: 0, vertexColors: true
  });
  const shade = new THREE.MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, polygonOffset:true,
    polygonOffsetFactor:-1, polygonOffsetUnits:-2
  });

  const chunks = new Map();
  function batch(d,distant) {
    const key = distant ? -1-Math.floor((d+20)/125) : Math.floor((d+20)/64);
    if (!chunks.has(key)) chunks.set(key, {
      p:[], c:[], uv:[], i:[], seams:[], shadow:{p:[], c:[], i:[]}
    });
    return chunks.get(key);
  }

  // The terrain mesh interpolates between widely spaced cross-sections at
  // the road edge. Sample the same strip, so a decal can't hover on a crest
  // which was filtered out of the coarser ground mesh.
  const shoulders = [6.6,7.8,9,11,13,16,20,24,32,43,60,90,155];
  function surface(d,off) {
    const x=Math.abs(off), side=Math.sign(off);
    let i=1;
    while(i<shoulders.length-1 && x>shoulders[i]) ++i;
    const lo=shoulders[i-1], hi=shoulders[i], f=(x-lo)/(hi-lo);
    return height(d,side*lo)*(1-f)+height(d,side*hi)*f;
  }
  // Contact shading follows the terrain instead of requiring shadow-map passes.
  function contact(b, x, d, side, footprint, h) {
    const n = footprint.length, start = b.p.length / 3;
    const spread = min(2.1, h * .25);
    const vertex = (xx, dd, opacity) => {
      const base = path(dd);
      const offset = side * max(7.65, side * (xx - base));
      b.p.push(base + offset, surface(dd, offset) + .022, -dd);
      b.c.push(.045, .022, .016, opacity);
    };
    vertex(x, d, .55);
    for (const [dx,dz] of footprint) {
      vertex(x + dx * .82, d - dz * .82, .41);
      vertex(x + dx * 1.27 + spread, d - dz * 1.27 - spread, 0);
    }
    for (let k=0; k<n; k++) {
      const a=start+1+k*2, b2=start+1+((k+1)%n)*2;
      b.i.push(start,b2,a, a,b2,a+1, a+1,b2,b2+1);
    }
  }

  // The softer beds recede under harder shelves. A common wind direction sculpts
  // the tails, but every outcrop has independent faults, summit and taper.
  function outcrop(side, d, offset, rx, rz, h, type, tint) {
    if (d < -20 || d > length + 130) return;
    const block = type === 0, distant = type === 1, b=batch(d,distant);
    const x = path(d) + offset * side, y = height(d, offset * side);
    const n = block ? (h < .65 ? 5 : 8) : distant ? 14 : (h < 6 ? 14 : 21);
    const ledge = rand(.34,.6), neck=rand(.63,.76), rim = rand(.86,.93);
    // Relative elevation, amount cut away, cavity darkening.
    const rows = block ? (h < .65 ?
      [[0,0,.48],[.73,.11,.91]] :
      [[0,0,.46],[.28,-.06,.77],[.78,.04,.98],[1,rand(.2,.47),1.08]]) :
      distant ? [[0,0,.54],[.2,.13,.87],[.5,.18,.93],[.63,.25,.74],
        [.69,.17,1],[.9,.21,1],[1,.35,1.08]] :
      [[0,0,.48],[.095,.06,.79],[.22,.16,.93],
        [ledge-.07,.18,.86],[ledge-.024,.23,.69],[ledge,.16,.99],
        [neck,.2,.91],[neck+.02,.17,1],
        [rim-.035,.26,.73],[rim,.19,1.01],[1,.31,1.09]];
    const tilt=rand(-.13,.13), taper=block?0:rand(-.09,.27);
    const twist=block?rand(0,tau):rand(-.36,.16);
    const ct=cos(twist), st=sin(twist);
    const leanX=rand(-.16,.16)*rx, leanZ=rand(-.23,.1)*rz;
    const f=rand(0,tau), g=rand(0,tau), flute=rand(.07,.18), slope=rand(.025,.19);
    const scale=block?rand(1.65,3.4):distant?rand(7.7,11):rand(4.9,7.5);
    const u0=rand(0,2), v0=rand(0,2), phase=(side===1?0:Math.PI)-twist;
    const cols=[], base=[], top=[];
    let u=u0;
    for (let k=0; k<n; k++) {
      const a=phase+tau*(k+rand(-.21,.21))/n;
      const cut=sin(a*5+f)*.056+sin(a*3+g)*.083+rand(-flute,flute);
      const xx=rx*cos(a)*(1+cut)*(block?1:1+.19*sin(a));
      const zz=rz*sin(a)*(1+cut*.63);
      const dx=xx*ct-zz*st, dz=zz*ct+xx*st;
      if (k) u+=.8*Math.hypot(xx-cols[k-1].xx,zz-cols[k-1].zz)/scale;
      cols.push({xx,zz,dx,dz,u,cut,shape:sin(a*2+f)*.042+cos(a)*tilt+sin(a)*slope+rand(-.05,.05)});
      base.push([dx,dz]);
    }
    const uEnd=u+.8*Math.hypot(cols[0].xx-cols[n-1].xx,cols[0].zz-cols[n-1].zz)/scale;
    if (!distant && h>.67) contact(b.shadow,x,d,side,base,h);

    let start = b.p.length / 3;
    for (let j=0; j<rows.length; j++) {
      const [t,cut,ao]=rows[j], row=start+j*(n+1);
      const bed=rand(.93,1.06), crust=rand(-.026,.026);
      for (let k=0; k<=n; k++) {
        if (k===n) {
          // UV split on the outer face, positions and normals remain continuous.
          const p=row*3;
          b.p.push(b.p[p],b.p[p+1],b.p[p+2]);
          b.c.push(b.c[p],b.c[p+1],b.c[p+2]);
          b.uv.push(uEnd,b.uv[row*2+1]);
          b.seams.push(row,row+n);
          continue;
        }
        const col=cols[k];
        const scaleR = 1-cut-t*taper + crust + rand(-.035,.035);
        const dx=col.dx*scaleR+leanX*t, dz=col.dz*scaleR+leanZ*t;
        const dd=d-dz, road=path(dd);
        // Keep the road clear through bends as well as at the centre of each rock.
        const off=side*max(7.85,side*(x+dx-road));
        const worldX=road+off;
        const ground=t<.65?surface(dd,off):y;
        const drift=col.shape*t*(.43+.57*t*t);
        const H=y+h*(t+drift+rand(-.006,.006))+(ground-y)*max(0,1-t/.65)
             -(j===0?max(.32,h*.11,rz*.125):0);
        const sediment=H-y-.016*dx-.024*dz+.055*sin(.56*dx+.23*dz+f);
        const value=ao*bed*tint*(1+col.cut*.85)*rand(.95,1.05);
        const patina=.044*sin(.73*sediment+.42*dx+g)+.04*sin(.25*dz+f);
        b.p.push(worldX,H,-dd);
        b.c.push(value*(.97+patina), value*1.04, value*(1.10-patina));
        b.uv.push(col.u,v0+sediment/scale);
        if (j===rows.length-1) top.push([worldX,H,-dd]);
        if (j) {
          const a=row+k-(n+1), c=row+k;
          if ((j+k)%2) b.i.push(a,c,a+1, c,c+1,a+1);
          else b.i.push(a,c,c+1, a,c+1,a+1);
        }
      }
    }
    // Project a separate texture onto the top; avoid stretching the side UVs.
    start=b.p.length/3;
    const cap=(X,Y,Z) => {
      b.p.push(X,Y,Z);
      b.c.push(tint*1.05,tint*1.14,tint*1.17);
      b.uv.push(u0+(X-x)/scale,v0+(Z+d)/scale);
    };
    cap(x+leanX, y+h*rand(1.015,1.09), -d+leanZ);
    for(let k=0; k<n; k++) {
      cap(...top[k]);
      b.i.push(start,start+1+(k+1)%n,start+1+k);
    }
  }

  for (const side of [1,-1]) {
    const left=side<0;
    // Distant broken skyline, lower on the sunset side.
    for (let d=rand(-18,20);d<length+130;) {
      const rx=rand(9,19), rz=rand(16,33), off=rand(47,79);
      const h=rand(9,26)*(left ? .57 : 1)*(open ? .6 : 1);
      outcrop(side,d,off,rx,rz,h,1,rand(.8,1.1));
      if(rand()<.68) outcrop(side,d+rz*.72,off-7,rx*.76,rz*.7,h*rand(.4,1.17),1,rand(.74,1));
      d+=rand(36,74)*(open?1.48:1);
    }
    // Interlocking windward heads, spurs and undercut satellite rocks.
    for (let d=left?rand(49,87):rand(23,38);d<length+130;) {
      const rx=rand(4.6,9.2), rz=rand(8,18);
      const off=rx+rand(valley?9:11,open?26:18);
      const h=rand(6,14.5)*(left ? .68 : 1)*(valley ? 1.2 : open ? .63 : 1);
      const tint=rand(.79,1.07);
      outcrop(side,d,off,rx,rz,h,2,tint);
      const spurs=rand(1,3.2);
      for (let i=0;i<spurs;i++) {
        const radius=rx*rand(.28,.68);
        outcrop(side,d+rz*(i%2?-1:1)*rand(.48,1.22),max(radius+8.3,off-rx*rand(.24,1.14)),
          radius,rz*rand(.24,.61),h*rand(.27,.91),2,tint*rand(.82,1.03));
      }
      d+=rand(39,76)*(left ? 1.3 : 1)*(open ? 2.6 : valley ? .82 : 1);
    }
    // Rubble is clustered in talus fans instead of evenly spaced along the road.
    for(let d=rand(-17,4);d<length+130;d+=rand(11,30)*(open?1.8:1)) {
      const off=rand(9.8,18), size=rand(.65,2.4), count=rand(4,10), tint=rand(.56,.93);
      for(let i=0;i<count;i++) {
        const r=i===0?size:size*rand(.13,.57);
        outcrop(side,d+rand(-5,5),max(8.1+r,off+rand(-3,3)),r,r*rand(.56,1.46),
          r*rand(.61,1.81),0,tint*rand(.77,1.17));
      }
    }
  }
  function add(b, material) {
    if (!b.i.length) return;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(b.c,b.uv?3:4));
    geo.setIndex(b.i);
    if (b.uv) {
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));
      geo.computeVertexNormals();
      const normal=geo.attributes.normal, v=new THREE.Vector3(), v2=new THREE.Vector3();
      for(let i=0;i<b.seams.length;i+=2) {
        const a=b.seams[i], z=b.seams[i+1];
        v.fromBufferAttribute(normal,a).add(v2.fromBufferAttribute(normal,z)).normalize();
        normal.setXYZ(a,v.x,v.y,v.z);
        normal.setXYZ(z,v.x,v.y,v.z);
      }
    }
    geo.computeBoundingSphere();
    const mesh=new THREE.Mesh(geo,material);
    mesh.name=b.uv?'Yardang':'Talus contact';
    mesh.matrixAutoUpdate=false;
    scene.add(mesh);
  }
  for(const b of chunks.values()) {
    add(b,stone);
    add(b.shadow,shade);
  }
}
