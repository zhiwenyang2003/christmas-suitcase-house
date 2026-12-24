import * as THREE from 'three';

let wovenBump;
function weaveTexture(){
  if(wovenBump) return wovenBump;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#888';ctx.fillRect(0,0,128,128);
  for(let i=0;i<128;i+=4){
    ctx.fillStyle='#a9a9a9';ctx.fillRect(i,0,1,128);ctx.fillRect(0,i,128,1);
    ctx.fillStyle='#686868';ctx.fillRect(i+2,0,1,128);ctx.fillRect(0,i+2,128,1);
  }
  wovenBump=new THREE.CanvasTexture(canvas);
  wovenBump.wrapS=wovenBump.wrapT=THREE.RepeatWrapping;
  wovenBump.repeat.set(5,5);
  return wovenBump;
}

// A padded, stitched cushion with an actual depressed centre and soft corners.
export function makeCushion(width, height, depth, color, tuft = false) {
  const group = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({color,roughness:.94,side:THREE.DoubleSide,bumpMap:weaveTexture(),bumpScale:.012});
  const seam = cloth.clone();
  seam.color.multiplyScalar(.68);
  const segments = 20, vertices = [], uv = [], indices = [];
  for (const face of [1,-1]) {
    const start = vertices.length/3;
    for (let iy=0;iy<=segments;iy++) for (let ix=0;ix<=segments;ix++) {
      const u=ix/segments*2-1, v=iy/segments*2-1;
      const px=width*.5*u*(1-.065*Math.abs(v)**6);
      const py=height*.5*v*(1-.065*Math.abs(u)**6);
      const round=Math.sqrt(Math.max(0,(1-Math.abs(u)**4)*(1-Math.abs(v)**4)));
      const centre=Math.exp(-(u*u+v*v)*16);
      const wrinkles=tuft ? .012*Math.cos(Math.atan2(v,u)*8)*Math.exp(-(u*u+v*v)*5) : 0;
      const pz=face*(depth*(.13+.39*round)- (tuft ? .055*centre : .014*centre)+wrinkles);
      vertices.push(px,py,pz); uv.push(ix/segments,iy/segments);
      if(ix<segments && iy<segments){const a=start+iy*(segments+1)+ix,b=a+1,c=a+segments+1,d=c+1;
        if(face===1) indices.push(a,b,c,b,d,c); else indices.push(a,c,b,b,c,d);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  const shell=new THREE.Mesh(geometry,cloth); shell.castShadow=shell.receiveShadow=true; group.add(shell);
  const outline=[];
  for(let i=0;i<=64;i++){
    const angle=i*Math.PI*2/64, dx=Math.cos(angle),dy=Math.sin(angle);
    const denom=Math.max(Math.abs(dx),Math.abs(dy));
    const u=dx/denom,v=dy/denom;
    outline.push(new THREE.Vector3(width*.5*u*(1-.065*Math.abs(v)**6),height*.5*v*(1-.065*Math.abs(u)**6),0));
  }
  const sideVertices=[],sideUv=[],sideIndices=[];
  for(let i=0;i<outline.length;i++){
    const p=outline[i];sideVertices.push(p.x,p.y,depth*.13,p.x,p.y,-depth*.13);sideUv.push(i/64,0,i/64,1);
    if(i<outline.length-1){const k=i*2;sideIndices.push(k,k+1,k+2,k+1,k+3,k+2);}
  }
  const sideGeometry=new THREE.BufferGeometry();
  sideGeometry.setAttribute('position',new THREE.Float32BufferAttribute(sideVertices,3));
  sideGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(sideUv,2));
  sideGeometry.setIndex(sideIndices);sideGeometry.computeVertexNormals();
  group.add(new THREE.Mesh(sideGeometry,cloth));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outline),96,.007,5,false),seam));
  if(tuft){
    const button=new THREE.Mesh(new THREE.SphereGeometry(.022,8,6),seam);
    button.position.z=depth*.10-.055; button.scale.z=.25;group.add(button);
  }
  return group;
}

// Recolour only the foliage while retaining the supplied model's alpha texture,
// needles and baked light/dark variation. Ornaments keep their original colours.
export function tintEvergreen(root, target='#327020') {
  const tint=new THREE.Color(target);
  const cache=new Map();
  root.traverse(object=>{
    if(!object.isMesh) return;
    const source=object.material;
    if(Array.isArray(source)) return;
    if(!/christmas_tree_branch|pine|needle/i.test(source?.name||'')) return;
    if(!cache.has(source)){
      const material=source.clone();
      material.color.copy(tint);
      if(material.map){
        material.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>\n#ifdef USE_MAP\nfloat needleShade = clamp(dot(sampledDiffuseColor.rgb,vec3(0.2126,0.7152,0.0722))*1.65,0.67,1.35);\nfloat needleTip = clamp(length(vMapUv - vec2(0.5))*1.4,0.0,1.0);\ndiffuseColor.rgb = mix(vec3(0.0056,0.0782,0.0), diffuse, smoothstep(0.12,0.88,needleTip)) * needleShade;\n#endif`
          );
        };
        material.customProgramCacheKey=()=>`christmas-needle-${target}`;
      }
      material.needsUpdate=true;
      cache.set(source,material);
    }
    object.material=cache.get(source);
  });
}

export function softenTreeOrnaments(root){
  const cache=new Map();
  root.traverse(object=>{
    if(object.isMesh && /luminous_garland/i.test(object.material?.name||'')){object.visible=false;return;}
    if(!object.isMesh || !/Christmas_tree_toys/i.test(object.material?.name||''))return;
    if(cache.has(object.material)){object.material=cache.get(object.material);return}
    const source=object.material,material=source.clone();
    if(material.emissive)material.emissive.set('#000000');
    material.emissiveIntensity=0;
    material.toneMapped=true;
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
#ifdef USE_MAP
if(sampledDiffuseColor.g > sampledDiffuseColor.r*1.18 && sampledDiffuseColor.g > sampledDiffuseColor.b*1.12) discard;
if(sampledDiffuseColor.r > sampledDiffuseColor.b*1.15 || sampledDiffuseColor.b > sampledDiffuseColor.r*1.15) diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.78,0.72,0.65),0.24);
#endif`);
    };
    material.customProgramCacheKey=()=> 'muted-ornaments-v1';
    cache.set(source,material);
    object.material=material;
  });
}
