import * as THREE from 'three';
import { applyPBR, projectMaterialUV } from './suppliedAssets.js';

function canvasMap(size, draw, color) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'),size);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  if (color) map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function randomSource(seed) {
  return () => ((seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}

export function createBrickMaterial(paths) {
  // PBR already supplies the surface: don't draw two large temporary brick maps
  // only to overwrite them immediately below.
  if(paths?.color){const material=new THREE.MeshStandardMaterial({roughness:.91});applyPBR(material,paths);return material}
  const drawBricks = (ctx,size,relief) => {
    const rand=randomSource(1430);
    const palette = ['#995a46','#9f614c','#8d503e','#a05c46','#854838','#9b5941','#a5664f','#8c5344'];
    ctx.fillStyle = relief ? '#545454' : '#a08471';
    ctx.fillRect(0,0,size,size);
    const width=size/6, height=size/12;
    for(let row=-1;row<=12;row++){
      for(let col=-1;col<=6;col++){
        const shade=palette[Math.floor(rand()*palette.length)];
        const x=(col+(row%2)*.5)*width+3+rand()*3;
        const y=row*height+3+rand()*2;
        const w=width-7+rand()*2;
        const h=height-7+rand()*1.6;
        ctx.beginPath();
        ctx.roundRect(x,y,w,h,4+rand()*3);
        ctx.fillStyle=relief?'#a6a6a6':shade;
        ctx.fill();
        ctx.save();
        ctx.clip();
        const face=ctx.createLinearGradient(x,y,x+w*.25,y+h);
        face.addColorStop(0,relief?'#929292':'#ffffff24');
        face.addColorStop(.25,relief?'#bdbdbd':'#ffffff00');
        face.addColorStop(.80,relief?'#b8b8b8':'#2e0c0300');
        face.addColorStop(1,relief?'#828282':'#37170843');
        ctx.fillStyle=face;
        ctx.fillRect(x,y,w,h);
        for(let i=0;i<425;i++){
          const px=x+rand()*w, py=y+rand()*h;
          const grain=rand()>.43?'235,205,173':'54,29,22';
          ctx.fillStyle=relief? `rgba(30,30,30,${.04+rand()*.13})` : `rgba(${grain},${.035+rand()*.11})`;
          ctx.fillRect(px,py,.5+rand()*3.8,.6+rand()*2.6);
        }
        ctx.restore();
      }
    }
  };
  const map = canvasMap(1024,(ctx,size)=>drawBricks(ctx,size,false),true);
  const bumpMap = canvasMap(1024,(ctx,size)=>drawBricks(ctx,size,true),false);
  const material = new THREE.MeshStandardMaterial({map,bumpMap,bumpScale:.026,roughness:.91});
  material.userData.tileSize = [1.92,1.48];
  applyPBR(material,paths);
  return material;
}

export function applyHearthMasonry(object, material, scale, mapHeight) {
  const transform = new THREE.Matrix4().makeScale(...scale);
  const inverse = transform.clone().invert();
  object.traverse(mesh=>{
    if(!mesh.isMesh) return;
    mesh.geometry = mesh.geometry.clone();
    if (mapHeight) {
      const positions = mesh.geometry.attributes.position;
      for (let i=0;i<positions.count;i++) positions.setY(i,mapHeight(positions.getY(i)));
      mesh.geometry.computeVertexNormals();
    }
    mesh.geometry.applyMatrix4(transform);
    projectMaterialUV(mesh.geometry,material,'x');
    mesh.geometry.applyMatrix4(inverse);
    mesh.material=material;
  });
}

export function addBrickArch(parent, material, scale) {
  const center=.583, inner=.549, outer=.675, top=center+outer+.015;
  const fill=new THREE.Shape();
  fill.moveTo(-inner,center);
  fill.absarc(0,center,inner,Math.PI,0,true);
  fill.lineTo(inner,top);
  fill.lineTo(-inner,top);
  fill.closePath();
  const overDoor=new THREE.Mesh(new THREE.ExtrudeGeometry(fill,{depth:.055,bevelEnabled:false,curveSegments:32}),material);
  overDoor.position.z=.94;
  overDoor.castShadow=overDoor.receiveShadow=true;
  parent.add(overDoor);
  applyHearthMasonry(overDoor,material,scale);

  const archMats=['#e8c6b7','#d1a68c','#e8cebe','#c2a08e','#f3dcd0'].map(color=>{
    const tone=material.clone();
    tone.color.set(color);
    return tone;
  });
  const width=Math.PI/11;
  for(let i=0;i<11;i++){
    const a=i*width+.015, b=(i+1)*width-.015;
    const wedge=new THREE.Shape();
    const pair=(radius,angle)=>[Math.cos(angle)*radius,center+Math.sin(angle)*radius];
    wedge.moveTo(...pair(inner+.003,a));
    wedge.absarc(0,center,inner+.003,a,b,false);
    wedge.lineTo(...pair(outer,b));
    wedge.absarc(0,center,outer,b,a,true);
    wedge.closePath();
    const tone=archMats[i%archMats.length];
    const stone=new THREE.Mesh(new THREE.ExtrudeGeometry(wedge,{
      depth:.044,curveSegments:5,bevelEnabled:true,bevelSize:.005,bevelThickness:.005,bevelSegments:1,
    }),tone);
    stone.position.z=.996;
    stone.castShadow=stone.receiveShadow=true;
    parent.add(stone);
    applyHearthMasonry(stone,tone,scale);
  }
}

const flameVertex = `
  varying vec2 flameUv;
  void main(){
    flameUv=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
const flameFragment = `
  varying vec2 flameUv;
  uniform float time;
  uniform float seed;
  uniform float strength;
  uniform vec3 orange;
  uniform vec3 gold;
  uniform vec3 whiteHot;

  float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float noise(vec2 p){
    vec2 i=floor(p), f=fract(p);
    vec2 u=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),
               mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
  }
  void main(){
    float y=flameUv.y;
    float x=flameUv.x-.5;
    float gust=noise(vec2(seed+1.3,time*1.9));
    float reach=.69+.25*gust;
    float h=y/reach;
    float sway=(noise(vec2(y*3.8+seed,time*2.75-y*2.9))-.5)*.53*h;
    sway+=.09*sin(y*9.-time*3.2+seed)*h;
    float curl=noise(vec2(x*5.+seed,y*9.-time*4.6));
    float width=.29*pow(max(.0,1.-h),.68)*mix(.66,1.14,curl);
    float d=abs(x-sway);
    float shape=1.-smoothstep(width*.39,width+.032,d);
    shape*=smoothstep(0.,.055,y)*(1.-smoothstep(.81,1.02,h));
    float turbulence=noise(vec2(x*8.+seed,y*6.-time*5.3));
    float hot=clamp(1.-h*.83-d/max(width,.06)*.57+(turbulence-.4)*.30,0.,1.);
    vec3 color=mix(orange,gold,smoothstep(.12,.59,hot));
    color=mix(color,whiteHot,smoothstep(.54,.92,hot));
    gl_FragColor=vec4(color,shape*strength*(.76+.24*turbulence));
    #include <colorspace_fragment>
  }
`;

export function createHearthFire() {
  const group=new THREE.Group();
  group.name='hearth-flames';
  const planes = [
    [-.29,.00,-.09,.45,.72,.55], [.23,.006,-.08,.44,.80,-.61],
    [-.12,.018,.05,.53,1.13,-.27], [.12,.018,.02,.46,1.01,.49],
    [.02,.0,-.015,.62,.94,1.13], [-.37,.012,.10,.32,.53,-.21],
    [.35,.005,.105,.29,.54,.19],
  ];
  const flames=planes.map(([x,y,z,w,h,angle],i)=>{
    const material=new THREE.ShaderMaterial({
      vertexShader:flameVertex,fragmentShader:flameFragment,side:THREE.DoubleSide,
      transparent:true,depthWrite:false,toneMapped:false,
      uniforms:{
        time:{value:0},seed:{value:12.6+i*4.71},strength:{value:i<2?.67:.88},
        orange:{value:new THREE.Color('#ff6917')},gold:{value:new THREE.Color('#ffbe38')},whiteHot:{value:new THREE.Color('#fff6c3')},
      },
    });
    const geometry=new THREE.PlaneGeometry(w,h).translate(0,h/2,0);
    const tongue=new THREE.Mesh(geometry,material);
    tongue.position.set(x,y,z);
    tongue.rotation.y=angle;
    group.add(tongue);
    return tongue;
  });
  const rng=randomSource(819);
  const particles=Array.from({length:28},()=>({
    x:(rng()-.5)*.83,z:(rng()-.5)*.38,y:rng(),speed:.28+rng()*.48, phase:rng()*Math.PI*2,
  }));
  const geometry=new THREE.BufferGeometry();
  const position=new THREE.BufferAttribute(new Float32Array(particles.length*3),3);
  const heat=new THREE.BufferAttribute(new Float32Array(particles.length),1);
  geometry.setAttribute('position',position);
  geometry.setAttribute('heat',heat);
  const sparkMaterial=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      attribute float heat;
      varying float glow;
      void main(){
        glow=heat;
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp((5.+glow*15.)/max(-p.z,1.),1.,8.);
      }
    `,
    fragmentShader:`
      varying float glow;
      void main(){
        float light=1.-smoothstep(.08,.50,length(gl_PointCoord-.5));
        gl_FragColor=vec4(1.,.45+glow*.22,.09,light*glow);
        #include <colorspace_fragment>
      }
    `,
  });
  const sparks=new THREE.Points(geometry,sparkMaterial);
  sparks.frustumCulled=false;
  group.add(sparks);
  const light = new THREE.PointLight('#ff9c43',4.5,3.9,2.0);
  light.position.set(0,.33,.35);
  group.add(light);

  function update(t,night) {
    for(const flame of flames) flame.material.uniforms.time.value=t;
    for(let i=0;i<particles.length;i++){
      const p=particles[i],life=(p.y+t*p.speed)%1;
      position.setXYZ(i,p.x+Math.sin(t*2+p.phase)*.10*life,.06+life*1.54,p.z+.075*life);
      heat.setX(i,Math.sin(Math.PI*life)*(.66+.34*Math.sin(p.phase+life*18)));
    }
    position.needsUpdate=heat.needsUpdate=true;
    light.intensity=(night?6.0:4.6)+.44*Math.sin(t*11)+.31*Math.sin(t*6.3+.2);
    light.position.x=.075*Math.sin(t*4.5);
  }
  return {group,update};
}
