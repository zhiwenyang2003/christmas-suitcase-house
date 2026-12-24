import * as THREE from 'three';

// Upper-floor coordinates: keep the study chair at x≈3.65 and the stair landing
// at |x|<1.02, z>1.78 clear. Gift pairs sit between the sofa/tree and in front of the tree.
export const treeGiftLayout = [
  {id:141,x:-.05,z:.10,span:.60},
  {id:142,x:.70,z:-.15,span:.66},
  {id:143,x:.70,z:-.15,span:.29,on:142},
  {id:144,x:-.05,z:.85,span:.55},
  {id:145,x:.67,z:.60,span:.45},
  {id:146,x:1.35,z:.72,span:.44},
  {id:147,x:1.90,z:.70,span:.62},
  {id:148,x:2.57,z:.55,span:.62},
  {id:149,x:2.55,z:1.29,span:.65},
  {id:150,x:1.82,z:1.42,span:.60},
  {id:151,x:2.57,z:.55,span:.40,on:148},
];

export function arrangeTreeGifts(model,upperFloor,{floorY=3.115,sourceScale=1.2*1.23}={}){
  const gifts=new Map(model.children.filter(o=>treeGiftLayout.some(p=>p.id===o.userData.sourceNode)).map(o=>[o.userData.sourceNode,o]));
  const placed=new Map();
  upperFloor.updateWorldMatrix(true,false);
  const parentInverse=upperFloor.matrixWorld.clone().invert();
  const boundsOf=object=>{object.updateWorldMatrix(true,true);return new THREE.Box3().setFromObject(object).applyMatrix4(parentInverse)};
  for(const layout of treeGiftLayout){
    const object=gifts.get(layout.id);if(!object)continue;
    // Keep the imported shape, rotations and materials; change only its resting place and size.
    upperFloor.add(object);object.position.set(0,0,0);object.scale.multiplyScalar(sourceScale);object.updateMatrix();
    let bounds=boundsOf(object);const size=bounds.getSize(new THREE.Vector3());
    object.scale.multiplyScalar(Math.min(1,layout.span/Math.max(size.x,size.z)));
    object.updateMatrix();bounds=boundsOf(object);
    const center=bounds.getCenter(new THREE.Vector3());
    const restingY=layout.on?(placed.get(layout.on)?.max.y??floorY):floorY;
    object.position.add(new THREE.Vector3(layout.x-center.x,restingY+.006-bounds.min.y,layout.z-center.z));
    object.updateMatrix();bounds=boundsOf(object);placed.set(layout.id,bounds);
    object.userData.giftLayout={x:layout.x,z:layout.z,stackedOn:layout.on??null};
  }
  return placed;
}
