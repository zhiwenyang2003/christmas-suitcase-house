import * as THREE from 'three';
import {performanceConfig} from '../config/performanceConfig.js';

// Keep the model's geometry and materials; combine repeated rigid parts into
// instanced draws. Animated characters and individually interactive pieces are excluded.
export function batchStaticParts(root,directOnly=false){
  root.updateMatrixWorld(true);
  const inverse=new THREE.Matrix4().copy(root.matrixWorld).invert(),buckets=new Map();
  root.traverse(object=>{
    if(directOnly&&object.parent!==root)return;
    if(!object.isMesh||object.isInstancedMesh||object.isSkinnedMesh||object.morphTargetInfluences||Array.isArray(object.material))return;
    if(object.children.length||object.userData.interaction)return;
    if(object.matrixWorld.determinant()<0)return;
    let p=object;
    while(p&&p!==root){if(!p.visible||p.isBone||p.userData.interaction)return;p=p.parent}
    // Transparent meshes must retain their individual depth sorting.
    if(object.material.transparent)return;
    const key=[object.geometry.uuid,object.material.uuid,object.castShadow,object.receiveShadow,object.layers.mask,object.renderOrder].join('|');
    if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(object);
  });
  let saved=0;
  for(const originals of buckets.values()){
    if(originals.length<performanceConfig.staticBatchMinimum)continue;
    const first=originals[0],batch=new THREE.InstancedMesh(first.geometry,first.material,originals.length);
    batch.name='static-batch';batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;batch.layers.mask=first.layers.mask;batch.renderOrder=first.renderOrder;
    const transform=new THREE.Matrix4();
    originals.forEach((object,i)=>{transform.multiplyMatrices(inverse,object.matrixWorld);batch.setMatrixAt(i,transform);object.removeFromParent()});
    batch.computeBoundingSphere();root.add(batch);saved+=originals.length-1;
  }
  root.userData.batchedDrawsSaved=saved;
  return saved;
}
