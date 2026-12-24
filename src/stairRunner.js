import * as THREE from 'three';

function weaveTexture(relief) {
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=relief?'#a7a7a7':'#ddc9a7';
  ctx.fillRect(0,0,512,256);
  if(!relief){
    ctx.fillStyle='#f4ae90';
    ctx.fillRect(0,0,10,256);
    ctx.fillRect(502,0,10,256);
    for(const x of [44,208,372]){
      ctx.beginPath();
      ctx.roundRect(x,37,96,176,3);
      ctx.fill();
    }
  }
  let seed=1528;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<13500;i++){
    ctx.fillStyle=i%2 ? 'rgba(255,245,226,.13)' : 'rgba(37,29,24,.15)';
    const x=rand()*512,y=rand()*256;
    ctx.fillRect(x,y,1+rand()*1.6,.5+rand()*1.2);
  }
  for(let x=0;x<512;x+=4) {
    ctx.fillStyle='rgba(74,52,26,.09)';
    ctx.fillRect(x,0,1,256);
  }
  const texture=new THREE.CanvasTexture(canvas);
  if(!relief) texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapT=THREE.RepeatWrapping;
  texture.anisotropy=8;
  return texture;
}

export function makeStairRunner({landingTop,floorTop,runStart,treadDepth,treadCount,rise}) {
  const material=new THREE.MeshStandardMaterial({
    name:'flax-stair-runner',map:weaveTexture(false),bumpMap:weaveTexture(true),bumpScale:.014,
    roughness:.98,side:THREE.DoubleSide,
  });
  const width=1.22;
  const vertices=[],uv=[],triangles=[];
  function crossSection(y,z,v) {
    const i=vertices.length/3;
    vertices.push(-width/2,y,z,width/2,y,z);
    uv.push(0,v,1,v);
    if(i) triangles.push(i-2,i,i-1,i-1,i,i+1);
  }
  crossSection(landingTop+.016,runStart-.175,.85);
  for(let index=0;index<=treadCount;index++){
    const edge=runStart+index*treadDepth;
    const top=landingTop-index*rise;
    const below=Math.max(floorTop,top-rise);
    const v=index+1;
    crossSection(top+.014,edge+.010,v);
    crossSection(top+.006,edge+.022,v+.025);
    crossSection(below+.022,edge+.022,v+.40);
    crossSection(below+.016,edge+.034,v+.44);
  }
  crossSection(floorTop+.016,runStart+treadCount*treadDepth+.113,treadCount+1.58);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  const runner=new THREE.Mesh(geometry,material);
  runner.name='patterned-stair-runner';
  runner.receiveShadow=true;
  return runner;
}
