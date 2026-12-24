// Repeatable structural profile of the first-frame procedural scene, without network or GPU.
// Canvas calls are stubbed: timings describe JS geometry creation, not real texture drawing.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const context=new Proxy({
  createLinearGradient:()=>({addColorStop(){}}),
  createRadialGradient:()=>({addColorStop(){}}),
  measureText:()=>({width:20})
},{get:(target,key)=>target[key]||(()=>{})});
globalThis.document={
  createElement:()=>({getContext:()=>context,width:0,height:0}),
  createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(_value){}})
};
globalThis.localStorage={getItem:()=>null};
THREE.TextureLoader.prototype.load=function(){return new THREE.Texture()};
GLTFLoader.prototype.loadAsync=function(){return new Promise(()=>{})};
const start=performance.now();
const {createHouse}=await import('../src/scene.js');
const imported=performance.now();
const scene=new THREE.Scene();
createHouse(scene);
const created=performance.now();
const stats={meshes:0,instancedMeshes:0,locallyVisibleMeshes:0,lights:0,spot:0,point:0,castShadow:0,triangles:0,lightsShadow:0,batchedDrawsSaved:0};
const materials=new Set(),geometries=new Set();
scene.traverse(object=>{
  stats.batchedDrawsSaved+=object.userData.batchedDrawsSaved||0;
  if(object.isMesh){
    stats.meshes++;if(object.isInstancedMesh)stats.instancedMeshes++;
    if(object.castShadow)stats.castShadow++;
    geometries.add(object.geometry);
    for(const material of Array.isArray(object.material)?object.material:[object.material])materials.add(material);
    if(object.visible){stats.locallyVisibleMeshes++;stats.triangles+=(object.geometry.index?.count??object.geometry.attributes.position.count)/3*(object.isInstancedMesh?object.count:1)}
  }
  if(object.isLight){stats.lights++;if(object.isSpotLight)stats.spot++;if(object.isPointLight)stats.point++;if(object.castShadow)stats.lightsShadow++}
});
console.log(JSON.stringify({
  ...stats,materials:materials.size,geometries:geometries.size,
  moduleImportMs:Math.round(imported-start),sceneBuildMs:Math.round(created-imported),
  note:'No GLBs, texture decoding, Canvas drawing or GPU rendering; timings are not page-load measurements.'
},null,2));
