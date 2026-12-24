import * as THREE from 'three';

export function interactionVisible(group){for(let p=group;p;p=p.parent)if(!p.visible)return false;return true}
export function interactionCenter(interaction){
  interaction.group.updateWorldMatrix(true,true);
  return new THREE.Box3().setFromObject(interaction.group).getCenter(new THREE.Vector3());
}
// Screen-sized padding stays usable on a large monitor even when a fork is
// only a few pixels wide. Exact mesh intersections retain priority in main.js.
export function expandedInteractionHit(interactions,camera,pointer,width,height){
  const mouse=new THREE.Vector2((pointer.x+1)*width/2,(1-pointer.y)*height/2);
  let nearest=null,best=Infinity;
  for(const group of interactions){
    if(!interactionVisible(group))continue;
    const interaction=group.userData.interaction;if(!interaction)continue;
    group.updateWorldMatrix(true,true);
    const box=new THREE.Box3().setFromObject(group);if(box.isEmpty())continue;
    const center=box.getCenter(new THREE.Vector3()).project(camera);if(center.z< -1||center.z>1)continue;
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
      const p=new THREE.Vector3(x,y,z).project(camera);const px=(p.x+1)*width/2,py=(1-p.y)*height/2;
      left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
    }
    const halfWidth=Math.max(32,(right-left)/2+17),halfHeight=Math.max(29,(bottom-top)/2+17);
    const cx=(left+right)/2,cy=(top+bottom)/2;
    if(Math.abs(mouse.x-cx)>halfWidth||Math.abs(mouse.y-cy)>halfHeight)continue;
    const distance=Math.hypot(mouse.x-cx,mouse.y-cy);
    if(distance<best){best=distance;nearest=interaction}
  }
  return nearest;
}
