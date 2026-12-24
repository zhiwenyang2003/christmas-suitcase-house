import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {scheduleModel} from './assetLoading.js';
import {batchStaticParts} from './staticBatching.js';

const loader = new GLTFLoader();
const textures = new Map();
const textureLoader = new THREE.TextureLoader();

function texture(path, srgb = false) {
  if (!textures.has(path)) {
    const map = textureLoader.load(path);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;
    if (srgb) map.colorSpace = THREE.SRGBColorSpace;
    textures.set(path, map);
  }
  return textures.get(path);
}

export function applyPBR(material, paths) {
  if (!paths?.color) return material;
  material.map = texture(paths.color, true);
  material.color.set(paths.tint ?? '#ffffff');
  if (paths.albedoLift) material.color.multiplyScalar(paths.albedoLift);
  if (paths.normal) {
    material.normalMap = texture(paths.normal);
    material.normalScale.setScalar(.67);
    material.bumpMap = null;
  }
  if (paths.arm) {
    material.aoMap = material.roughnessMap = texture(paths.arm);
    material.aoMapIntensity = .42;
    material.roughness = 1;
  } else if (paths.roughness) material.roughnessMap = texture(paths.roughness);
  if (paths.metalness) material.metalnessMap = texture(paths.metalness);
  material.userData.tileSize = paths.tileSize;
  material.needsUpdate = true;
  return material;
}

// Mapping by size gives a cabinet leg and a tabletop the same wood grain scale.
export function projectMaterialUV(geometry, material, grainAxis = 'x') {
  const tile = material.userData.tileSize;
  if (!tile) return geometry;
  const { position, normal } = geometry.attributes;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    let u, v;
    if (ay >= ax && ay >= az) {
      [u, v] = grainAxis === 'z' ? [z, x * Math.sign(ny)] : [x, -z * Math.sign(ny)];
    } else if (ax >= az) {
      [u, v] = grainAxis === 'y' ? [y, z * Math.sign(nx)] : [-z * Math.sign(nx), y];
    } else {
      [u, v] = grainAxis === 'y' ? [y, -x * Math.sign(nz)] : [x * Math.sign(nz), y];
    }
    uv[i * 2] = u / tile[0];
    uv[i * 2 + 1] = v / tile[1];
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

export function replaceWithSupplied(slot, path, build) {
  if (!path) return Promise.resolve(false);
  return scheduleModel(()=>loader.loadAsync(path).then(gltf => {
    gltf.scene.traverse(object => {
      if (!object.isMesh) return;
      object.castShadow = object.material.transparent !== true;
      object.receiveShadow = true;
    });
    const replacement = build(gltf.scene);
    if (!replacement) return false;
    let animated=gltf.animations.length>0;
    replacement.traverse(o=>{if(o.isSkinnedMesh)animated=true});
    if(!animated)batchStaticParts(replacement);
    slot.clear();
    slot.add(replacement);
    window.dispatchEvent(new CustomEvent('house-assets-changed'));
    return true;
  }).catch(error => {
    console.warn(`Could not load ${path}`, error);
    return false;
  }));
}

export function sourcePart(group, id) {
  const object = group.children.find(child => child.userData.sourceNode === id);
  if (!object) throw new Error(`Missing source node ${id}`);
  return object;
}

export function replaceWood(object, material, choice = 'x') {
  object.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.geometry = projectMaterialUV(mesh.geometry.clone(), material, choice);
    mesh.material = material;
  });
  return object;
}
