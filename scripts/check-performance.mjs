import assert from 'node:assert/strict';
import * as THREE from 'three';
import {batchStaticParts} from '../src/staticBatching.js';
import {scheduleModel,startModelLoading,modelsAreSettled} from '../src/assetLoading.js';
import {expandedInteractionHit} from '../src/interactionHotspots.js';

// Batching must preserve world-space geometry, interactions and lamp children.
const root=new THREE.Group();root.rotation.y=.3;root.position.set(1,2,3);
const geometry=new THREE.BoxGeometry(.3,.4,.2),material=new THREE.MeshStandardMaterial();
for(let i=0;i<4;i++){const mesh=new THREE.Mesh(geometry,material);mesh.position.x=i*.5;mesh.rotation.z=i*.12;root.add(mesh)}
const interactive=new THREE.Mesh(geometry,material);interactive.userData.interaction={};root.add(interactive);
const holder=new THREE.Mesh(geometry,material),lamp=new THREE.PointLight();holder.add(lamp);root.add(holder);
root.updateMatrixWorld(true);const before=new THREE.Box3().setFromObject(root);
assert.equal(batchStaticParts(root),3);root.updateMatrixWorld(true);const after=new THREE.Box3().setFromObject(root);
assert.ok(before.min.distanceTo(after.min)<1e-6);assert.ok(before.max.distanceTo(after.max)<1e-6);
assert.equal(interactive.parent,root);assert.equal(lamp.parent,holder);assert.equal(holder.parent,root);

// A tiny utensil remains selectable just outside its exact projected mesh.
const camera=new THREE.PerspectiveCamera(45,16/9,.1,100);camera.position.z=4;camera.updateMatrixWorld();
const small=new THREE.Mesh(new THREE.BoxGeometry(.015,.08,.015),material);small.userData.interaction={label:'fork',group:small};small.updateMatrixWorld();
assert.equal(expandedInteractionHit([small],camera,new THREE.Vector2(40/1280,0),1280,720),small.userData.interaction);
assert.equal(expandedInteractionHit([small],camera,new THREE.Vector2(.5,0),1280,720),null);
small.visible=false;assert.equal(expandedInteractionHit([small],camera,new THREE.Vector2(0,0),1280,720),null);

let running=0,peak=0,started=0;
const jobs=Array.from({length:5},(_,i)=>scheduleModel(async()=>{
  started++;running++;peak=Math.max(peak,running);
  try{await new Promise(resolve=>setTimeout(resolve,5));if(i===2)throw Error('test load failure');return i}finally{running--}
}));
const resultsPromise=Promise.allSettled(jobs);
await new Promise(resolve=>setTimeout(resolve,5));assert.equal(started,0,'No GLBs start before the first frame');
startModelLoading();const results=await resultsPromise;await new Promise(resolve=>setTimeout(resolve,0));
assert.equal(peak,2);assert.equal(started,5);assert.equal(results.filter(r=>r.status==='rejected').length,1);assert.equal(modelsAreSettled(),true);
console.log('Verified static batching bounds and interaction/lamp preservation; model loading waits for first frame, respects concurrency=2 and continues after failures.');
