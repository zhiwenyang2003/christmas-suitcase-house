import assert from 'node:assert/strict';
import {drinkConfig,normalizeDrink,readDrink,saveDrink,describeDrink} from '../config/drinkConfig.js';
import {drinkLayers,drinkPreviewSvg} from '../src/drinkPreview.js';
// Canvas drawing isn't under test here; this small stand-in allows Three.js geometry checks in Node.
const context=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(target,key)=>target[key]||(()=>{})});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
const {createDrink3D}=await import('../src/drink3d.js');
const drink=createDrink3D();let initialMeshes=0;drink.group.traverse(o=>{if(o.isMesh)initialMeshes++});
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
let count=0;
for(const cup of drinkConfig.groups[0].options)for(const base of drinkConfig.groups[1].options)for(const topping of drinkConfig.groups[2].options)for(const garnish of drinkConfig.groups[3].options){
  const state={cup:cup.id,base:base.id,topping:topping.id,garnish:garnish.id};
  assert.deepEqual(drink.apply(state),state);assert.equal(drinkLayers(state).length,5);
  assert.equal((drinkPreviewSvg(state).match(/data-drink-layer=/g)||[]).length,5);
  assert.equal(saveDrink(state,storage),true);assert.deepEqual(readDrink(storage),state);
  for(const g of [drinkConfig.groups[2],drinkConfig.groups[3]]){
    const prefix=g.key==='topping'?'topping-':'garnish-';
    for(const option of g.options)assert.equal(drink.group.getObjectByName(prefix+option.id).visible,option.id===state[g.key]);
  }
  const info=describeDrink(state);assert.ok(info.name.includes(base.label));assert.ok(drinkConfig.fortunes.includes(info.fortune));
  count++;
}
let finalMeshes=0;drink.group.traverse(o=>{if(o.isMesh){finalMeshes++;for(const n of o.geometry.attributes.position.array)assert.ok(Number.isFinite(n))}});
assert.equal(initialMeshes,finalMeshes);assert.equal(count,192);
storage.setItem(drinkConfig.storageKey,'not JSON');assert.deepEqual(readDrink(storage),drinkConfig.default);
assert.deepEqual(normalizeDrink({cup:'nonexistent',base:'matcha'}),{...drinkConfig.default,base:'matcha'});
assert.equal(saveDrink(drinkConfig.default,{setItem:()=>{throw Error('quota')}}),false);
console.log(`Verified ${count} drink combinations: SVG layers, 3D visibility, geometry stability, naming, storage round-trip and invalid-storage fallback.`);
