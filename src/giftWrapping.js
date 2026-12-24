import * as THREE from 'three';

// Sampled from the supplied palette: pine, forest, dusty blue, pink, orange-red, gold, cream.
export const giftPalette=['#1e3d27','#284c3d','#79acba','#f49eae','#f43c04','#ffb21e','#faf5e3'];
const cache=new Map();
export function giftMaterials(index=0){
  const i=index%giftPalette.length;if(cache.has(i))return cache.get(i);
  const background=giftPalette[i],ink=giftPalette[(i+3)%7],ribbonColor=giftPalette[(i+5)%7];
  const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=background;ctx.fillRect(0,0,256,256);ctx.fillStyle=ink;ctx.strokeStyle=ink;
  for(let y=24;y<256;y+=64)for(let x=24;x<256;x+=64){
    if(i%4===0){ctx.beginPath();ctx.arc(x+(y%128?16:0),y,7,0,Math.PI*2);ctx.fill()}
    else if(i%4===1){ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x-12,y);ctx.quadraticCurveTo(x,y-4,x+12,y);ctx.moveTo(x,y-13);ctx.quadraticCurveTo(x+3,y,x,y+13);ctx.stroke()}
    else if(i%4===2){ctx.beginPath();ctx.moveTo(x,y-18);ctx.lineTo(x-14,y+6);ctx.lineTo(x-8,y+6);ctx.lineTo(x-18,y+17);ctx.lineTo(x+18,y+17);ctx.lineTo(x+8,y+6);ctx.lineTo(x+14,y+6);ctx.closePath();ctx.fill()}
  }
  if(i%4===3){ctx.lineWidth=12;for(let x=-256;x<512;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+256,256);ctx.stroke()}}
  // Fine paper grain, deliberately low contrast so the drawn pattern stays readable.
  for(let p=0;p<2200;p++){ctx.fillStyle=p%2?'#ffffff0b':'#00000008';ctx.fillRect((p*73)%256,(p*131)%256,1,1)}
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;
  const paper=new THREE.MeshStandardMaterial({map,roughness:.86});paper.name=`holiday-wrapping-${i}`;
  const ribbon=new THREE.MeshStandardMaterial({color:ribbonColor,roughness:.67});ribbon.name=`holiday-ribbon-${i}`;
  const materials={paper,ribbon};cache.set(i,materials);return materials;
}
export function restyleSuppliedGifts(root){
  root.traverse(object=>{
    if(!object.isMesh)return;
    const recolor=material=>{
      const match=material.name?.match(/^MI_gift_box_(\d+)(?:_(\d+))?$/);if(!match)return material;
      const {paper,ribbon}=giftMaterials((Number(match[1])-1)%7);
      return match[2]?ribbon:paper;
    };
    object.material=Array.isArray(object.material)?object.material.map(recolor):recolor(object.material);
  });
}
