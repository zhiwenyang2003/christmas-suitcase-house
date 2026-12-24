import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assetsConfig as cfg } from '../config/assetsConfig.js';
import { lightingConfig } from '../config/lightingConfig.js';
import { createCatMotion, mountBlackCat } from './blackCat.js';
import { addBrickArch, applyHearthMasonry, createBrickMaterial, createHearthFire } from './hearth.js';
import { makeStairRunner } from './stairRunner.js';
import { addGlowCharms } from './glowCharms.js';
import { createDrink3D } from './drink3d.js';
import { giftMaterials, restyleSuppliedGifts } from './giftWrapping.js';
import { arrangeTreeGifts } from './giftPlacement.js';
import { addDiningDecor } from './diningDecor.js';
import { makeCushion, tintEvergreen, softenTreeOrnaments } from './furnishings.js';
import { applyPBR, projectMaterialUV, replaceWithSupplied, replaceWood, sourcePart } from './suppliedAssets.js';
import {batchStaticParts} from './staticBatching.js';

const TAU = Math.PI * 2;
const loader = new GLTFLoader();
const rand = (a,b) => a + Math.random()*(b-a);
const mat = (color,roughness=.75,metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
const brass = new THREE.MeshStandardMaterial({color:'#b69761',roughness:.3,metalness:.85}), darkWood=mat('#714329',.65), paleWood=mat('#a77349',.65), cream=mat('#eadbc4'), pine=mat('#327020'), red=mat('#a34134');
function canvasTexture(draw,w=512,h=512){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
function noiseTexture(base,lines,kind){return canvasTexture((c,w,h)=>{c.fillStyle=base;c.fillRect(0,0,w,h);if(kind==='wood'){for(let i=0;i<lines;i++){const y=rand(0,h);c.strokeStyle=`rgba(48,23,11,${rand(.035,.19)})`;c.lineWidth=rand(.35,2.2);c.beginPath();c.moveTo(-20,y);c.bezierCurveTo(w*.28,y+rand(-13,13),w*.65,y+rand(-13,13),w+20,y+rand(-6,6));c.stroke()}for(let j=0;j<8;j++){const x=rand(0,w),y=rand(0,h);c.strokeStyle='rgba(61,31,17,.22)';for(let k=0;k<4;k++){c.beginPath();c.ellipse(x,y,8+k*5,2+k*3,.1,0,TAU);c.stroke()}}}else if(kind==='fabric'){for(let y=0;y<h;y+=5){c.fillStyle='rgba(219,240,227,.09)';c.fillRect(0,y,w,1)}for(let x=0;x<w;x+=5){c.fillStyle='rgba(14,47,55,.15)';c.fillRect(x,0,1,h)}for(let i=0;i<lines/3;i++){c.fillStyle=`rgba(255,255,255,${rand(.02,.09)})`;c.fillRect(rand(0,w),rand(0,h),rand(1,3),rand(1,3))}}else{for(let i=0;i<lines;i++){const x=rand(0,w),y=rand(0,h),r=rand(.35,1.7);c.fillStyle=`rgba(${Math.random()<.5?'25,10,5':'220,162,112'},${rand(.035,.16)})`;c.beginPath();c.ellipse(x,y,r,r*.65,0,0,TAU);c.fill()}for(let i=0;i<30;i++){c.strokeStyle='rgba(42,19,9,.14)';c.lineWidth=rand(.4,1);const x=rand(0,w),y=rand(0,h);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+rand(8,30),y+rand(-4,4),x+rand(25,75),y+rand(-5,5));c.stroke()}}},512,512)}
const leatherTex=noiseTexture('#84583e',7000,'leather'), woodTex=noiseTexture('#ad7850',400,'wood'), fabricTex=noiseTexture('#427e85',7000,'fabric');
const leather=new THREE.MeshPhysicalMaterial({map:leatherTex,color:'#ffffff',roughness:.55,bumpMap:leatherTex,bumpScale:.045,clearcoat:.12,clearcoatRoughness:.75});
const wood=new THREE.MeshPhysicalMaterial({map:woodTex,color:'#ffffff',roughness:.65,bumpMap:woodTex,bumpScale:.022,clearcoat:.18,clearcoatRoughness:.58});
const fabric=new THREE.MeshStandardMaterial({map:fabricTex,roughness:.92,bumpMap:fabricTex,bumpScale:.015});
const brick = createBrickMaterial(cfg.materials.brick);
const wallTex=canvasTexture((ctx,w,h)=>{ctx.fillStyle=cfg.wallPaintColor;ctx.fillRect(0,0,w,h);for(let i=0;i<9500;i++){const shade=i%3===0?'255,255,255':'112,96,76';ctx.fillStyle=`rgba(${shade},${rand(.012,.045)})`;ctx.fillRect(rand(0,w),rand(0,h),rand(.3,1.5),rand(.3,1.5))}},256,256);
const wallPaint=new THREE.MeshStandardMaterial({map:wallTex,bumpMap:wallTex,bumpScale:.004,roughness:1});wallPaint.userData.tileSize=[2.8,2.8];
darkWood.map=woodTex;darkWood.bumpMap=woodTex;darkWood.bumpScale=.016;paleWood.map=woodTex;
brass.bumpMap=noiseTexture('#b5b3ad',3000,'leather');brass.bumpScale=.009;
const knitTex=canvasTexture((c,w,h)=>{c.fillStyle='#c9aa88';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=30)for(let x=0;x<w;x+=30){c.strokeStyle='#8f5e50';c.lineWidth=4;c.beginPath();c.moveTo(x+15,y+2);c.lineTo(x+28,y+15);c.lineTo(x+15,y+28);c.lineTo(x+2,y+15);c.closePath();c.stroke();c.fillStyle='#457476';c.fillRect(x+12,y+12,6,6)}});
const knit=new THREE.MeshStandardMaterial({map:knitTex,roughness:.94,bumpMap:knitTex,bumpScale:.012});
const armchairFabric = fabric.clone();
const oak = wood.clone(), coatedPine = wood.clone(), teak = wood.clone(), rosewood = wood.clone(), studyWood=wood.clone(), diningWood=wood.clone();
for (const [key, material] of Object.entries({ leather, wood, fabric, armchair: armchairFabric,
  floor: oak, pine: coatedPine, teak, stairs: rosewood, study:studyWood, dining:diningWood, brass })) {
  applyPBR(material, cfg.materials[key]);
}
fabric.roughness=1;armchairFabric.roughness=1;
// The linen albedo is strongly coloured, so multiplying it by a tint makes the
// sofa unexpectedly saturated. Keep its normal and roughness detail, but use
// the editable tint as the actual base colour.
fabric.map=null;armchairFabric.map=null;
fabric.needsUpdate=armchairFabric.needsUpdate=true;
// Lift the texture albedo without flattening the normal and roughness detail.
const felt=mat('#9c7d62',.97);
const geometryCache=new Map();
function geometryFor(key,build){if(!geometryCache.has(key))geometryCache.set(key,build());return geometryCache.get(key)}
function box(parent,w,h,d,x,y,z,m,r=.04){const axis=h>w&&h>d?'y':d>w?'z':'x';const key=`box:${w},${h},${d},${r},${axis},${m.userData.tileSize??''}`;const geometry=geometryFor(key,()=>projectMaterialUV(r?new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/3,h/3,d/3)):new THREE.BoxGeometry(w,h,d),m,axis));const mesh=new THREE.Mesh(geometry,m);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh}
function sphere(parent,r,x,y,z,m){const o=new THREE.Mesh(geometryFor(`sphere:${r}`,()=>new THREE.SphereGeometry(r,12,8)),m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o}
function cyl(parent,rt,rb,h,x,y,z,m,n=16){const o=new THREE.Mesh(geometryFor(`cyl:${rt},${rb},${h},${n}`,()=>new THREE.CylinderGeometry(rt,rb,h,n)),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function line(parent,a,b,r,m){const d=new THREE.Vector3().subVectors(new THREE.Vector3(...b),new THREE.Vector3(...a));const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),8),m);o.position.copy(new THREE.Vector3(...a).add(new THREE.Vector3(...b)).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());parent.add(o);return o}
function plane(parent,w,h,x,y,z,m){return box(parent,w,h,.025,x,y,z,m,0)}
function stitch(parent,a,b){const [x1,y1,z1]=a,[x2,y2,z2]=b;let length=Math.hypot(x2-x1,y2-y1,z2-z1);for(let i=0;i<length/.16;i++){let t=i/(length/.16);const p=[x1+(x2-x1)*t,y1+(y2-y1)*t,z1+(z2-z1)*t],q=[x1+(x2-x1)*(t+.008),y1+(y2-y1)*(t+.008),z1+(z2-z1)*(t+.008)];line(parent,p,q,.013,cream)}}
function modelSlot(parent,name,path,placeholder,scale=1){const root=new THREE.Group();root.name=name;parent.add(root);placeholder(root);if(path)loader.load(path,g=>{root.clear();g.scene.scale.setScalar(scale);root.add(g.scene)},e=>console.warn(`Model ${name}:`,e),()=>{});return root}
function floorRug(parent,x,z,w,d,color){box(parent,w,.035,d,x,3.085,z,mat(color,.97),.08);for(let i=0;i<24;i++){let xx=x-w/2+i*w/23;line(parent,[xx,3.09,z-d/2],[xx,3.09,z+d/2],.003,cream)}}
function addPineNeedles(parent,count,positionAt){const mesh=new THREE.InstancedMesh(new THREE.ConeGeometry(.014,.16,3),pine,count);const dummy=new THREE.Object3D();for(let i=0;i<count;i++){dummy.position.copy(positionAt(i));dummy.rotation.set(rand(-1.5,1.5),rand(0,TAU),rand(-1.5,1.5));dummy.scale.setScalar(rand(.65,1.25));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color().setScalar(rand(.76,1.18)))}mesh.castShadow=true;parent.add(mesh)}

export function createHouse(scene){
  const root=new THREE.Group();scene.add(root);const interactives=[],updates=[],lights={};
  let nightMode=false;
  function register(group,label,onClick){const interaction={group,label,onClick};group.userData.interaction=interaction;group.traverse(o=>{if(o.isMesh)o.userData.interaction=interaction});interactives.push(group)}
  // The lower half is a shallow, horizontal tray; the upper half is a thick upright lid.
  // In side view the two shells form an L: the upright lid meets the rear rim of the tray.
  box(root,12.7,.55,6.0,0,.15,4.3,leather,.22);box(root,12.45,.23,5.75,0,.55,4.3,wood,.04);
  for(const x of [-6.2,6.2])box(root,.48,1.65,5.92,x,1.22,4.3,leather,.15);
  box(root,12.5,1.65,.45,0,1.22,7.17,leather,.13);
  box(root,12.5,1.65,.45,0,1.22,1.43,leather,.13);
  for(const x of [-6.05,6.05])for(const z of [1.55,7.05]){box(root,.58,.32,.55,x,1.1,z,brass,.06);sphere(root,.065,x,1.18,z+.3,brass)}
  box(root,12.65,7.10,.54,0,5.975,-2.42,leather,.21);
  box(root,11.82,6.20,.06,0,5.995,-2.14,wallPaint,.015);
  for(const x of [-6.08,6.08])box(root,.48,7.00,4.55,x,5.945,-.25,leather,.14);
  box(root,12.65,.5,4.65,0,9.32,-.22,leather,.16);
  box(root,12.3,.32,4.6,0,2.78,-.25,wood,.05);
  box(root,11.95,.12,4.3,0,3.01,-.25,wood,.02);
  box(root,11.90,.025,4.25,0,3.08,-.25,oak,.004);
  box(root,11.90,.025,5.62,0,.68,4.3,oak,.004);
  // Side gussets connect the shells beside the open space below the upper deck.
  for(const x of [-6.07,6.07])box(root,.42,1.02,.7,x,2.52,1.68,leather,.07);
  for(const x of [-5.9,5.9]){const rivet=sphere(root,.085,x,2.48,2.2,brass);rivet.scale.z=.3}
  for(const x of [-5.86,5.86])box(root,.12,6.45,4.1,x,6.075,-.24,wood,.02);
  for(const x of [-5.77,5.77])box(root,.035,6.10,3.93,x,6.115,-.3,wallPaint,.005);
  box(root,12.05,.11,.15,0,8.97,1.99,darkWood,.02);
  for (const x of [-3.57,3.57]) box(root,4.74,.14,.15,x,3.02,2.025,darkWood,.02);
  for(const x of [-5.78,5.78])box(root,.12,6.22,.15,x,6.20,2,darkWood,.02);
  // Leather straps, top handle, locks, hinges, and two brass stays.
  for(const x of [-5.35,5.35]){box(root,.42,4.1,.06,x,7.16,-2.73,darkWood,.05);box(root,.57,.45,.18,x,9.41,1.77,brass,.06);box(root,.57,.45,.18,x,1.6,7.48,brass,.06)}
  line(root,[-5.8,1.77,6.62],[-5.9,5.15,2.05],.075,brass);line(root,[5.8,1.77,6.62],[5.9,5.15,2.05],.075,brass);
  for(const x of [-4.5,4.5]){const hinge=cyl(root,.16,.16,.7,x,2.04,1.64,brass);hinge.rotation.z=Math.PI/2}
  for (const x of [-1.09,1.09]) {
    box(root,.57,.075,.45,x,9.593,-.25,leather,.065);
    line(root,[x,9.59,-.25],[x*.9,9.79,-.25],.072,brass);
  }
  const handleCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(-1,9.68,-.25),new THREE.Vector3(-.72,10.10,-.25),new THREE.Vector3(0,10.23,-.25),new THREE.Vector3(.72,10.10,-.25),new THREE.Vector3(1,9.68,-.25)]);const leatherHandle=new THREE.Mesh(new THREE.TubeGeometry(handleCurve,24,.13,10,false),leather);leatherHandle.castShadow=true;root.add(leatherHandle);
  stitch(root,[-6.2,9.55,1.85],[6.2,9.55,1.85]);stitch(root,[-6.25,1.87,7.44],[6.25,1.87,7.44]);
  for(const x of [-4.35,4.35]){box(root,.84,.58,.11,x,1.28,7.5,brass,.06);cyl(root,.09,.09,.035,x,1.29,7.58,mat('#3b2b21',.45,.3));for(const dx of [-.3,.3])for(const dy of [-.2,.2])sphere(root,.045,x+dx,1.28+dy,7.57,brass)}
  const frontGrip = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.08,.95,7.47),new THREE.Vector3(-.84,.83,7.69),
    new THREE.Vector3(0,.73,7.81),new THREE.Vector3(.84,.83,7.69),new THREE.Vector3(1.08,.95,7.47),
  ]);
  const grip = new THREE.Mesh(new THREE.TubeGeometry(frontGrip,28,.111,10),leather);
  grip.castShadow = true;
  root.add(grip);
  for(const x of [-1.12,1.12]){
    const tab = box(root,.55,.37,.115,x,.9,7.46,leather,.09);
    tab.rotation.z = Math.sign(x)*.24;
    sphere(root,.051,x*1.12,.91,7.535,brass);
  }
  const edgeTrim = mat('#563827',.62);
  for (const y of [.49,1.985]) {
    line(root,[-6.15,y,7.405],[6.15,y,7.405],.032,edgeTrim);
    for(const x of [-6.45,6.45]) {
      line(root,[x,y,1.57],[x,y,7.18],.030,edgeTrim);
    }
  }
  stitch(root,[-6.19,.554,7.418],[6.19,.554,7.418]);
  for (const x of [-6.454,6.454]) stitch(root,[x,.57,1.57],[x,.57,7.15]);
  const travelTag = new THREE.Group();
  travelTag.position.set(1.36,9.54,2.125);
  travelTag.rotation.set(-.37,0,.33);
  root.add(travelTag);
  box(travelTag,.62,.35,.062,0,0,0,leather,.046);
  box(travelTag,.49,.245,.01,0,0,.036,cream,.024);
  for(const y of [-.052,0,.052]) line(travelTag,[-.169,y,.045],[.168,y,.045],.004,edgeTrim);
  line(root,[1.10,9.63,-.16],[1.41,9.67,2.04],.018,edgeTrim);
  for(const x of [-6.12,6.12]){for(const y of [3.36,9.30]){box(root,.36,.4,.3,x,y,1.94,brass,.06);sphere(root,.045,x,y,2.11,mat('#5e4627',.4,.65))}for(const z of [1.5,7.05]){box(root,.34,.33,.38,x,1.83,z,brass,.055);sphere(root,.045,x,1.9,z+.21,mat('#5e4627',.4,.65))}}
  // The shell receives a separate light layer, keeping the miniature room unchanged.
  root.traverse(object=>{if(object.isMesh && (object.material===leather || object.material===brass || object.material===darkWood))object.layers.enable(1)});
  const staircase = new THREE.Group();
  staircase.name = 'staircase';
  root.add(staircase);
  const stairRoute = [new THREE.Vector3(0,3.108,1.78)];
  const treadCount = 9, treadDepth = 2.66/treadCount, runStart = 2;
  const floorTop = .6925, landingTop = 3.0925;
  const rise = (landingTop-floorTop)/(treadCount+1);
  for (let index=0; index<treadCount; index++) {
    const z = runStart+(index+.5)*treadDepth;
    const y = landingTop-(index+1)*rise;
    box(staircase,2.04,.09,treadDepth+.03,0,y-.045,z,rosewood,.012);
    box(staircase,1.98,rise-.035,.07,0,y-rise/2-.016,z+treadDepth/2-.029,rosewood,.004);
    const rodZ = z-treadDepth/2+.048;
    line(staircase,[-.635,y+.026,rodZ],[.635,y+.026,rodZ],.012,brass);
    for(const x of [-.638,.638]) sphere(staircase,.019,x,y+.026,rodZ,brass);
    stairRoute.push(new THREE.Vector3(0,y+.024,z));
  }
  box(staircase,2.04,rise-.02,.068,0,landingTop-rise/2,runStart,rosewood,.008);
  box(staircase,2.04,.074,.20,0,landingTop-.037,runStart-.093,rosewood,.008);
  staircase.add(makeStairRunner({landingTop,floorTop,runStart,treadDepth,treadCount,rise}));
  stairRoute.push(new THREE.Vector3(0,.718,runStart+treadCount*treadDepth+.24));
  for (const x of [-.91,.91]) {
    const topZ = 1.82, bottomZ = 4.66;
    const topRailY = 4.10, bottomRailY = 1.73;
    const railMidpoint = (topRailY+bottomRailY)/2;
    const railLength = Math.hypot(topRailY-bottomRailY,bottomZ-topZ);
    const slope = Math.atan2(topRailY-bottomRailY,bottomZ-topZ);
    const rail = box(staircase,.12,.1,railLength,x,railMidpoint,(topZ+bottomZ)/2,rosewood,.022);
    rail.rotation.x = slope;
    const stringer = box(staircase,.15,.23,railLength,x,railMidpoint-1.10,(topZ+bottomZ)/2,rosewood,.014);
    stringer.rotation.x = slope;
    for (const [z,base,top] of [[topZ,landingTop,topRailY+.14],[bottomZ,floorTop,bottomRailY+.14]]) {
      box(staircase,.17,top-base,.17,x,(base+top)/2,z,rosewood,.018);
      box(staircase,.23,.075,.23,x,base+.05,z,rosewood,.012);
      box(staircase,.21,.055,.21,x,top-.018,z,rosewood,.01);
      sphere(staircase,.077,x,top+.064,z,rosewood);
    }
    for (let index=0; index<treadCount; index++) {
      const z = runStart+(index+.5)*treadDepth;
      const base = stairRoute[index+1].y-.02;
      const top = topRailY+(bottomRailY-topRailY)*(z-topZ)/(bottomZ-topZ);
      box(staircase,.057,top-base,.057,x,(base+top)/2,z,rosewood,.008);
    }
  }
  // Window: snowy backdrop sits behind glass so snow can only exist there.
  const winter=canvasTexture((c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#263f5b');g.addColorStop(.55,'#718ba5');g.addColorStop(1,'#d7dee2');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#bfcbd5';c.beginPath();c.moveTo(0,360);c.lineTo(125,200);c.lineTo(240,320);c.lineTo(370,190);c.lineTo(512,340);c.lineTo(512,512);c.fill();c.fillStyle='#eef0ed';c.beginPath();c.moveTo(0,405);c.quadraticCurveTo(250,335,512,405);c.lineTo(512,512);c.lineTo(0,512);c.fill();for(let i=0;i<32;i++){const x=rand(0,512),y=rand(230,450),s=rand(5,21);c.fillStyle='#284657';c.beginPath();c.moveTo(x,y-s*2);c.lineTo(x-s,y+s);c.lineTo(x+s,y+s);c.fill()}for(const [x,y] of [[125,385],[380,350]]){c.fillStyle='#634d48';c.fillRect(x,y,37,28);c.fillStyle='#ead5a0';c.fillRect(x+11,y+8,11,12);c.fillStyle='#f6f3ee';c.beginPath();c.moveTo(x-7,y);c.lineTo(x+18,y-20);c.lineTo(x+45,y);c.fill()}},512,512);
  const winGroup = new THREE.Group();
  winGroup.name = 'winter-window';
  winGroup.position.x = 1.58;
  root.add(winGroup);
  const winMap = cfg.winterWindow ? new THREE.TextureLoader().load(cfg.winterWindow) : winter;
  winMap.colorSpace=THREE.SRGBColorSpace;
  winMap.anisotropy=8;
  // Keep the upper edge at its original height while enlarging the opening downward.
  const windowWidth=5.04,windowHeight=4.38,windowCenterY=6.285;
  plane(winGroup,windowWidth,windowHeight,0,windowCenterY,-2.08,new THREE.MeshBasicMaterial({map:winMap}));
  // Clear glass: the former blue translucent plane washed out the artwork.
  const frameY=[4.095,5.19,6.285,7.38,8.475];
  for(let i=0;i<frameY.length;i++) box(winGroup,5.20,i===0||i===4?.18:i===2?.16:.055,.19,0,frameY[i],-1.91,studyWood,.018);
  for(let i=0;i<5;i++){
    const x=-2.52+i*1.26;
    box(winGroup,i===0||i===4||i===2?.17:.055,4.52,.19,x,windowCenterY,-1.91,studyWood,.018);
  }
  // Deep sill inside the room, matching the desk's oak finish.
  box(winGroup,5.30,.14,.59,0,4.015,-1.69,studyWood,.018);
  const snowGroup=new THREE.Group();snowGroup.name='window-snow';winGroup.add(snowGroup);const flakes=[];
  for(let i=0;i<110;i++){
    const depth=rand(0,1),r=.012+depth*.034,z=-2.065+depth*.07;
    const o=new THREE.Mesh(new THREE.IcosahedronGeometry(r,0),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.45+depth*.45}));
    o.position.set(rand(-2.40,2.40),rand(4.18,8.43),z);snowGroup.add(o);
    flakes.push({o,s:rand(.3,.65)*(1+depth*.7),phase:rand(0,TAU),x:o.position.x,spin:rand(-2,2)});
  }
  snowGroup.visible=false;
  updates.push((dt,t)=>{if(!snowGroup.visible)return;for(const f of flakes){f.o.position.y-=dt*f.s;f.o.position.x=f.x+Math.sin(t*.7+f.phase)*.12+Math.sin(t*2+f.phase)*.018;f.o.rotation.z+=dt*f.spin;if(f.o.position.y<4.14){f.o.position.y=8.45;f.x=rand(-2.40,2.40)}}});
  // Fireplace and left lounge.
  const fireplace = new THREE.Group();
  fireplace.name = 'fireplace';
  fireplace.position.x = -2.84;
  root.add(fireplace);
  const fireplaceFallback = new THREE.Group();
  const fireplaceModel = new THREE.Group();
  fireplace.add(fireplaceFallback,fireplaceModel);
  const mantelDrop = .50;
  const fallbackMantel = new THREE.Group();
  fallbackMantel.position.y = -mantelDrop;
  fireplaceFallback.add(fallbackMantel);
  box(fireplaceFallback,2.14,3.43,.21,0,7.36,-1.99,brick,.012);
  const archRadius = .57, archCenter = 4.09, fireboxFloor = 3.21;
  const surround = new THREE.Shape();
  surround.moveTo(-.85,fireboxFloor);
  surround.lineTo(-archRadius,fireboxFloor);
  surround.lineTo(-archRadius,archCenter);
  surround.absarc(0,archCenter,archRadius,Math.PI,0,true);
  surround.lineTo(archRadius,fireboxFloor);
  surround.lineTo(.85,fireboxFloor);
  surround.lineTo(.85,5.65);
  surround.lineTo(-.85,5.65);
  surround.closePath();
  const surroundGeometry = new THREE.ExtrudeGeometry(surround,{depth:.53,bevelEnabled:false,curveSegments:24});
  projectMaterialUV(surroundGeometry,brick);
  const masonry = new THREE.Mesh(surroundGeometry,brick);
  masonry.position.z = -2.06;
  masonry.castShadow = masonry.receiveShadow = true;
  masonry.scale.x=1.25;
  fireplaceFallback.add(masonry);
  box(fireplaceFallback,1.24,1.6,.065,0,4.0,-2.0,mat('#35221b',.96),.006);
  for (let index=0; index<11; index++) {
    const angle = (index+.5)*Math.PI/11;
    const block = box(fireplaceFallback,.166,.135,.12,Math.cos(angle)*.65,archCenter+Math.sin(angle)*.65,-1.51,brick,.009);
    block.rotation.z = angle;
  }
  box(fallbackMantel,2.40,.19,.75,0,5.69,-1.71,brick,.025);
  box(fireplaceFallback,2.39,.133,1.13,0,3.16,-1.55,brick,.018);
  const fire = createHearthFire();
  fire.group.position.set(0,3.34,-1.70);
  fireplace.add(fire.group);
  for(let i=0;i<4;i++) {
    line(fireplaceFallback,[-.42+i*.23,3.32,-1.28],[-.18+i*.19,3.72,-1.42],.055,darkWood);
  }
  updates.push((dt,t)=>fire.update(t,nightMode));
  for(const x of [-.48,.48]){box(fallbackMantel,.2,.42,.08,x,5.3,-1.07,red,.04);box(fallbackMantel,.28,.1,.09,x,5.5,-1.07,cream,.03);cyl(fallbackMantel,.045,.052,.22,x,5.88,-1.43,cream);sphere(fallbackMantel,.035,x,6.03,-1.43,new THREE.MeshBasicMaterial({color:'#ffdb89'}))}
  for(const x of [-.46,.46])line(fireplaceFallback,[x,3.24,-1.13],[x,3.55,-1.13],.018,mat('#29241f',.65,.5));
  for(let i=0;i<6;i++)line(fireplaceFallback,[-.48+i*.19,3.3,-1.12],[-.48+i*.19,3.51,-1.12],.015,mat('#29241f',.65,.5));
  for(let i=0;i<8;i++)sphere(fallbackMantel,.065,-.68+i*.19,5.83,-1.28,pine);
  const wreath = new THREE.Group();
  wreath.name = 'fireplace-wreath';
  wreath.position.set(0,6.91,-1.52);
  fireplace.add(wreath);
  const wreathCore = new THREE.Mesh(new THREE.TorusGeometry(.44,.077,9,40),pine);
  wreath.add(wreathCore);
  addPineNeedles(wreath,790,()=>{
    const angle = rand(0,TAU), radius = rand(.373,.538);
    return new THREE.Vector3(Math.cos(angle)*radius,Math.sin(angle)*radius,rand(-.04,.105));
  });
  const wreathBulb = new THREE.MeshBasicMaterial({color:'#ffdfa3'});
  for (let i=0;i<22;i++) {
    const angle = i*TAU/22;
    sphere(wreath,.016,Math.cos(angle)*.49,Math.sin(angle)*.49,.118,wreathBulb);
  }
  const ribbonMaterial = mat('#8a1d29',.46);
  ribbonMaterial.side = THREE.DoubleSide;
  function ribbon(points,width) {
    const path = new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point)));
    const vertices=[], triangles=[];
    for (let i=0;i<=18;i++) {
      const t=i/18, p=path.getPoint(t), tangent=path.getTangent(t);
      const half=width*(.48+.52*Math.sin(Math.PI*t))/2;
      vertices.push(p.x-tangent.y*half,p.y+tangent.x*half,p.z,p.x+tangent.y*half,p.y-tangent.x*half,p.z+.016);
      if(i>0) {const a=i*2;triangles.push(a-2,a-1,a,a-1,a+1,a);}
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geometry.setIndex(triangles);
    geometry.computeVertexNormals();
    wreath.add(new THREE.Mesh(geometry,ribbonMaterial));
  }
  for(const side of [-1,1]) {
    ribbon([[0,.45,.15],[side*.18,.55,.21],[side*.29,.56,.14],[side*.21,.43,.155],[0,.45,.17]],.163);
    ribbon([[0,.435,.17],[side*.065,.22,.205],[side*.083,-.17,.16],[side*.124,side===1?-.51:-.65,.11]],.115);
  }
  sphere(wreath,.062,0,.45,.177,ribbonMaterial);
  replaceWithSupplied(fireplaceModel,cfg.models.fireplace,model=>{
    const sourceFireplace = sourcePart(model,379);
    const inverse = new THREE.Matrix4().compose(sourceFireplace.position,sourceFireplace.quaternion,sourceFireplace.scale).invert();
    const placed = new THREE.Group();
    model.applyMatrix4(inverse);
    placed.position.set(0,3.10,-2.08);
    const scale = [1.07,1.63,.93];
    placed.scale.set(...scale);
    placed.add(model);
    const bodyMasonry = sourceFireplace.children.find(part=>part.userData.sourceNode===368);
    const localDrop = mantelDrop / scale[1];
    applyHearthMasonry(bodyMasonry,brick,scale,y=>{
      // Translate the ledge and keep the opening and chimney cap at their current heights.
      const below = THREE.MathUtils.clamp((y-1.27)/.28,0,1);
      const above = THREE.MathUtils.clamp((3.30-y)/1.26,0,1);
      return y-localDrop*Math.min(below,above);
    });
    for(const id of [104,105,129,172,173,380,420,427,434,451]) {
      sourcePart(model,id).position.y -= localDrop;
    }
    const oldMantel=[];
    model.traverse(object=>{
      if(/mantel_clock|christmas_angel|BP_garland|BP_candle/i.test(object.name))oldMantel.push(object);
      if(object.isMesh && /SM_candle_\d/i.test(object.name)) object.material=cream;
    });
    oldMantel.forEach(object=>object.removeFromParent());
    addBrickArch(sourceFireplace,brick,scale);
    const grate = sourceFireplace.children.find(part=>part.userData.sourceNode===378);
    grate.scale.y *= .31;
    grate.material = mat('#2c211c',.78,.32);
    fireplaceFallback.visible = false;
    wreath.position.set(0,7.51,-1.145);
    fire.group.position.set(0,3.42,-1.78);
    return placed;
  });
  floorRug(root,-3.59,.53,4.25,2.61,'#c5ab88');
  // The former foliage and candles were suspended in front of the imported mantel.
  // Omit them until a reliably measured resting surface is available.
  const dropSurfaces = [];
  function upholsteredSeat(name,x,z,angle,width,count) {
    const seat = new THREE.Group();
    seat.name = name;
    seat.position.set(x,3.115,z);
    seat.rotation.y = angle;
    root.add(seat);
    const upholstered = count === 1 ? armchairFabric : fabric;
    const seam = mat(count === 1 ? '#253f55' : '#41637a',.91);
    box(seat,width,.32,1.09,0,.30,0,upholstered,.105);
    box(seat,width-.035,.065,1.03,0,.16,.02,darkWood,.025);
    const back = box(seat,width,.9,.22,0,.72,-.45,upholstered,.095);
    back.rotation.x = -.14;
    for (const side of [-1,1]) {
      box(seat,.225,.58,1.14,side*(width/2-.12),count===1?.515:.475,.015,upholstered,count===1?.14:.085);
      for (const legZ of [-.36,.37]) {
        line(seat,[side*(width/2-.18),.02,legZ],[side*(width/2-.23),.23,legZ*.89],.043,darkWood);
      }
    }
    const cushionWidth = (width-.46)/count;
    for (let i=0;i<count;i++) {
      const cushionX = (i-(count-1)/2)*cushionWidth;
      dropSurfaces.push(box(seat,cushionWidth-.025,.18,.81,cushionX,.53,.087,upholstered,.079));
      box(seat,cushionWidth-.051,.014,.009,cushionX,.545,.492,seam,.002);
      const pad = box(seat,cushionWidth-.025,.60,.20,cushionX,.82,-.315,upholstered,.078);
      pad.rotation.x = -.18;
    }
    return seat;
  }
  const mainSofa = upholsteredSeat('sofa',-1.91,.03,-Math.PI*.29,2.14,2);
  const chair = upholsteredSeat('armchair',-5.05,1.13,Math.PI*.43,1.23,1);
  mainSofa.scale.setScalar(1.2);
  mainSofa.translateX(.31);
  chair.scale.setScalar(1.2);
  const pillowSlots=[];
  for (const [parent,x,y,z,angle,color] of [[mainSofa,-.65,.83,.04,.13,'#6e9faf'],[mainSofa,0,.83,.04,-.06,'#f0d078'],[mainSofa,.65,.83,.04,-.14,'#f4ae90'],[chair,0,.82,.035,.10,'#f0d078']]){
    const slot=new THREE.Group();slot.position.set(x,y,z);slot.rotation.set(-.17,0,angle);parent.add(slot);
    slot.add(makeCushion(.42,.42,.17,color,true));pillowSlots.push({slot,color,shape:[.42,.42,.17]});
  }
  const coffee = new THREE.Group();
  const coffeeFallback = new THREE.Group();
  coffee.add(coffeeFallback);
  coffee.name = 'coffee-table';
  coffee.position.set(-3.61,3.12,.86);
  coffee.rotation.y = -Math.PI/2;
  coffee.scale.setScalar(1.2);
  root.add(coffee);
  box(coffeeFallback,1.72,.075,.88,0,.51,0,coatedPine,.012);
  box(coffeeFallback,1.49,.045,.68,0,.20,0,coatedPine,.008);
  for (const x of [-.73,.73]) for (const z of [-.33,.33]) line(coffeeFallback,[x*1.10,.014,z*1.12],[x,.49,z],.037,coatedPine);
  const coffeeModel = new THREE.Group();
  coffee.add(coffeeModel);
  replaceWithSupplied(coffeeModel,null,model=>{
    const sourceTable = sourcePart(model,156);
    const placed = new THREE.Group();
    placed.scale.setScalar(1.13);
    model.position.copy(sourceTable.position).negate();
    placed.rotation.y = Math.PI/2;
    placed.add(model);
    replaceWood(sourceTable,coatedPine);
    coffeeFallback.visible = false;
    return placed;
  });
  const hotDrink=createDrink3D();hotDrink.group.position.set(-.31,.552,.155);coffee.add(hotDrink.group);updates.push(hotDrink.update);
  register(hotDrink.group,'圣诞热饮特调',()=> 'drink');
  cyl(coffeeFallback,.22,.22,.025,.36,.56,.05,cream);for(let i=0;i<4;i++)cyl(coffeeFallback,.055,.06,.027,.24+i*.08,.59,.05,mat('#9d653d'));
  for(let i=0;i<3;i++)cyl(coffee,.045,.06,.16,-.66+i*.125,.602,-.16,mat(['#ad6c40','#a78c61','#b6504c'][i]));
  const drinkHotspot = box(coffee,.68,.28,.30,-.50,.654,-.1,new THREE.MeshBasicMaterial({visible:false}),0);
  drinkHotspot.castShadow = false;
  register(drinkHotspot,'调一杯圣诞特饮',()=> 'drink');
  const guitar=modelSlot(root,'guitar',cfg.models.guitar,g=>{g.position.set(-5.47,3.13,1.42);const body=sphere(g,.22,0,.35,0,mat('#b1783d'));body.scale.set(.8,1.2,.34);line(g,[0,.43,0],[0,1.38,0],.045,darkWood)},1);
  // Christmas tree, lights and gifts.
  const treeFallback = modelSlot(root,'christmasTree',null,g=>{g.position.set(.72,3.1,-.84);cyl(g,.16,.2,.5,0,.22,0,darkWood);for(let i=0;i<4;i++){const radius=1.11-i*.25;const tier=new THREE.Mesh(new THREE.ConeGeometry(radius,1.05,12),pine);tier.position.set(0,.75+i*.66,0);tier.castShadow=true;g.add(tier);for(let j=0;j<22;j++){const a=j*TAU/22+i*.3,y=.34+i*.66+rand(0,.45),r=radius*(.8-(y-(.34+i*.66))*.28);line(g,[Math.cos(a)*r*.72,y,Math.sin(a)*r*.72],[Math.cos(a)*r,y-.12,Math.sin(a)*r],.02,pine)}}const starShape=new THREE.Shape();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=k%2?.11:.23;const x=Math.cos(a)*r,y=Math.sin(a)*r;if(k===0)starShape.moveTo(x,y);else starShape.lineTo(x,y)}starShape.closePath();const star=new THREE.Mesh(new THREE.ExtrudeGeometry(starShape,{depth:.035,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:1}),brass);star.position.set(0,3.25,0);g.add(star);for(let i=0;i<66;i++){const y=rand(.65,3.0),a=rand(0,TAU),r=(3.25-y)*.38;const ball=sphere(g,.038+rand(0,.017),Math.cos(a)*r,y,Math.sin(a)*r,mat(['#e0b567','#b8443a','#f1e7bd','#5c8792'][i%4],.25,.25));if(i%5===0)ball.material.emissive=new THREE.Color('#ffcd72'),ball.material.emissiveIntensity=.7}},1);
  const gift = new THREE.Group();
  gift.name = 'openable-gift-under-tree';
  gift.position.set(.65,3.115,1.36);
  gift.rotation.y = -.18;
  gift.scale.setScalar(.76);
  root.add(gift);
  const {paper:wrapping,ribbon:giftRibbon} = giftMaterials(0);
  box(gift,.58,.45,.58,0,.23,0,wrapping,.022);
  box(gift,.092,.45,.589,0,.23,0,giftRibbon,.003);
  box(gift,.589,.45,.092,0,.23,0,giftRibbon,.003);
  const lid = new THREE.Group();
  lid.position.y=.48;
  gift.add(lid);
  box(lid,.615,.11,.615,0,.018,0,wrapping,.024);
  box(lid,.092,.111,.618,0,.018,0,giftRibbon,.004);
  box(lid,.618,.111,.092,0,.018,0,giftRibbon,.004);
  for(const side of [-1,1]){
    const bow=new THREE.Mesh(new THREE.TorusGeometry(.074,.016,6,18),giftRibbon);
    bow.scale.set(1.16,.63,.8);
    bow.position.set(side*.069,.114,0);
    bow.rotation.set(-.51,0,side*.3);
    lid.add(bow);
  }
  register(gift,'打开圣诞礼物',()=>{
    gift.userData.closeAt=performance.now()+3600;
    return 'gift';
  });
  updates.push(dt=>{
    const open=performance.now()<(gift.userData.closeAt??0);
    lid.position.y=THREE.MathUtils.damp(lid.position.y,open?.80:.48,6,dt);
    lid.rotation.z=THREE.MathUtils.damp(lid.rotation.z,open?-.38:0,5,dt);
  });
  const fallbackGifts = new THREE.Group();
  root.add(fallbackGifts);
  for(const [i,[x,z]] of [[-.05,.10],[.7,-.15],[1.9,.70]].entries()){const h=rand(.25,.48),materials=giftMaterials(i+1);box(fallbackGifts,.45,h,.45,x,3.12+h/2,z,materials.paper,.025);box(fallbackGifts,.08,h+.01,.46,x,3.12+h/2,z,materials.ribbon,.006);box(fallbackGifts,.46,h+.01,.08,x,3.12+h/2,z,materials.ribbon,.006)}
  // The desk, chair and wall fixtures use the same right-wall orientation.
  const study = new THREE.Group();
  study.name = 'study';
  study.position.set(4.9,3.1,.27);
  study.rotation.y = -Math.PI/2;
  study.scale.setScalar(1.2);
  root.add(study);
  const deskTop = 1.21;
  dropSurfaces.push(box(study,2.38,.115,1.14,0,deskTop-.0575,0,studyWood,.025));
  for (const x of [-1.03,1.03]) for (const z of [-.445,.445]) {
    box(study,.106,deskTop-.09,.106,x,(deskTop-.09)/2,z,studyWood,.015);
  }
  for (const z of [-.46,.46]) box(study,2.13,.20,.078,0,1.008,z,studyWood,.01);
  for (const x of [-.54,.54]) {
    box(study,.99,.144,.055,x,1.01,.51,studyWood,.011);
    sphere(study,.032,x,1.012,.55,brass);
    box(study,.09,.08,.92,x*1.92,.27,0,studyWood,.009);
  }
  const laptop = new THREE.Group();
  laptop.position.set(.73,deskTop,-.05);
  laptop.rotation.y=.13;
  study.add(laptop);
  box(laptop,.57,.034,.42,0,.017,0,mat('#a7a7a4',.38,.62),.012);
  box(laptop,.46,.007,.19,0,.038,-.053,mat('#292c30',.65),.004);
  for(let row=0;row<4;row++)for(let col=0;col<10;col++)box(laptop,.031,.003,.026,-.186+col*.041,.043,-.132+row*.038,mat('#4b5053',.65),.002);
  box(laptop,.15,.007,.08,0,.038,.105,mat('#b2afa6',.5),.005);
  box(laptop,.57,.37,.027,0,.206,-.205,mat('#8e9292',.33,.55),.012).rotation.x = -.19;
  box(laptop,.49,.30,.005,0,.218,-.185,mat('#24323c',.24),.002).rotation.x=-.19;
  const deskLamp = new THREE.Group();
  deskLamp.name = 'desk-lamp';
  deskLamp.position.set(-.76,deskTop,-.25);
  study.add(deskLamp);
  cyl(deskLamp,.135,.168,.048,0,.024,0,brass);
  cyl(deskLamp,.064,.086,.063,0,.070,0,brass);
  line(deskLamp,[0,.089,0],[0,.46,0],.024,brass);
  line(deskLamp,[-.25,.445,.035],[.25,.445,.035],.017,brass);
  // Thin tinted glass + the actual lamp light supplies translucency without
  // forcing a second full-scene refraction render for this tiny lampshade.
  const shade = new THREE.MeshPhysicalMaterial({color:'#2b8b59',roughness:.25,metalness:0,transmission:0,transparent:true,opacity:.84,side:THREE.DoubleSide,emissive:'#175533',emissiveIntensity:.12});
  const glassShade=new THREE.Mesh(new THREE.SphereGeometry(.34,28,14,0,TAU,0,Math.PI/2),shade);
  glassShade.position.set(0,.44,.065);glassShade.scale.set(1,.47,.58);deskLamp.add(glassShade);
  const lampRim=new THREE.Mesh(new THREE.TorusGeometry(.29,.012,8,32),brass);lampRim.rotation.x=Math.PI/2;lampRim.position.set(0,.44,.065);lampRim.scale.z=.58;deskLamp.add(lampRim);
  const diffuser=box(deskLamp,.42,.01,.23,0,.427,.065,new THREE.MeshBasicMaterial({color:'#ffe2ae'}),.004);
  const lampConfig=lightingConfig.deskLamp;
  lights.lamp = new THREE.SpotLight(lampConfig.color,lampConfig.dayIntensity,lampConfig.distance,lampConfig.angle,lampConfig.penumbra,lampConfig.decay);
  lights.lamp.position.set(0,.404,.075);
  lights.lamp.target.position.set(...lampConfig.target);
  deskLamp.add(lights.lamp,lights.lamp.target);
  for (const x of [-.30,-.013]) box(study,.28,.038,.37,x,deskTop+.019,.19,cream,.006);
  line(study,[-.16,deskTop+.047,.029],[-.16,deskTop+.047,.36],.008,studyWood);
  const penCup=cyl(study,.067,.061,.13,.13,deskTop+.065,-.34,mat('#777673',.82));
  cyl(study,.057,.057,.004,.13,deskTop+.132,-.34,mat('#373839',.9));
  for (let i=0;i<4;i++) line(study,[.10+i*.02,1.29,-.34],[.07+i*.033,1.48,-.34],.01,i%2?red:darkWood);
  const studyChair = new THREE.Group();
  studyChair.position.set(-.12,0,1.04);
  study.add(studyChair);
  box(studyChair,.69,.083,.64,0,.68,0,studyWood,.025);
  box(studyChair,.63,.074,.54,0,.75,-.028,cream,.05);
  for (const x of [-.27,.27]) {
    line(studyChair,[x,.012,-.27],[x,.69,-.23],.042,studyWood);
    line(studyChair,[x,.012,.31],[x,1.39,.34],.038,studyWood);
  }
  box(studyChair,.64,.238,.072,0,1.266,.337,studyWood,.029);
  for (const y of [2.72,3.79]) {
    box(study,1.84,.09,.71,-1.62,y,-.37,studyWood,.012);
    for (const x of [-2.38,-.86]) {
      // A wall-mounted triangular bracket: vertical rear, horizontal shelf arm, diagonal brace.
      line(study,[x,y-.37,-.78],[x,y-.045,-.78],.025,studyWood);
      line(study,[x,y-.045,-.78],[x,y-.045,-.08],.025,studyWood);
      line(study,[x,y-.37,-.78],[x,y-.045,-.08],.025,studyWood);
    }
  }
  const booksSlot = new THREE.Group();
  booksSlot.name = 'study-books';
  study.add(booksSlot);
  replaceWithSupplied(booksSlot,cfg.models.books,books=>{
    const shelves = new THREE.Group();
    const arrangements = [
      { y:3.79, ids:[209,205,208,206,207] },
      { y:2.72, ids:[215,217,224,225,226] },
    ];
    for (const shelf of arrangements) {
      const volumes = shelf.ids.map(id=>{
        const book = sourcePart(books,id).clone();
        book.position.set(0,0,0);
        book.rotation.set(0,0,id===207?-.13:0);
        book.scale.setScalar(1.75);
        const pastel=['#e9d995','#e7b8c4','#adcede','#f0dbac','#b8cbdc'][shelf.ids.indexOf(id)];
        book.traverse(part=>{if(!part.isMesh)return;part.material=new THREE.MeshStandardMaterial({color:pastel,roughness:.78,side:THREE.DoubleSide});});
        const bounds = new THREE.Box3().setFromObject(book);
        return {book,bounds,width:bounds.max.x-bounds.min.x};
      });
      const gap = .015;
      const rowWidth = volumes.reduce((total,volume)=>total+volume.width,0) + gap*(volumes.length-1);
      let x = -1.62-rowWidth/2;
      for (const {book,bounds,width} of volumes) {
         book.position.set(x-bounds.min.x,shelf.y+.005-bounds.min.y,-.34-(bounds.min.z+bounds.max.z)/2);
        x += width+gap;
        shelves.add(book);
      }
    }
    return shelves;
  });
  const photos=[];
  const board = new THREE.Group();
  board.name = 'felt-photo-board';
  board.position.set(.21,2.30,-.53);
  study.add(board);
  box(board,1.91,1.49,.12,0,0,0,studyWood,.021);
  box(board,1.77,1.35,.055,0,0,.079,felt,.008);
  function photoTex(index){const saved=localStorage.getItem(`suitcase-photo-${index}`);const src=saved||cfg.photos[index];return src?Object.assign(new THREE.TextureLoader().load(src),{colorSpace:THREE.SRGBColorSpace}):canvasTexture((c,w,h)=>{const k=index%4;const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,['#8cb0ac','#d6a390','#9baec4','#c8a67f'][k]);g.addColorStop(1,'#e5d6bf');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#ffffff88';c.beginPath();c.arc(250,160,70,0,TAU);c.fill();c.fillStyle='#65554f';c.font='bold 90px serif';c.fillText(['❄','♥','✦','★'][k],220,310)})}
  const photoLayout=[[-.61,.39,.35,.44,-.11],[-.20,.37,.43,.49,.08],[.45,.39,.36,.43,-.08],[-.59,-.12,.38,.45,.09],[.03,-.18,.46,.50,-.04],[.57,-.14,.33,.40,.12],[-.26,-.43,.30,.35,.06]];
  for (let i=0;i<photoLayout.length;i++) {
    const photo = new THREE.Group();
    const [x,y,w,h,angle]=photoLayout[i];
    photo.position.set(x,y,.13);
    photo.rotation.z=angle;
    board.add(photo);
    box(photo,w,h,.022,0,0,0,cream,.006);
    // Photos receive the room light; MeshBasicMaterial previously made them look self-lit at night.
    const pic = plane(photo,w-.065,h-.15,0,.036,.021,new THREE.MeshStandardMaterial({map:photoTex(i),roughness:1,metalness:0,emissive:'#000000'}));
    sphere(photo,.018,0,h*.47,.027,brass);
    photos.push({pic});
    register(photo,`照片 ${i+1}`,()=>({type:'photo',index:i}));
  }
  for(const [x,y,w,h] of [[.55,-.49,.29,.31],[-.74,-.43,.21,.28],[.05,.04,.25,.24]]){
    const note=box(board,w,h,.013,x,y,.15,mat('#e9dfbd',.92),.003);
    note.rotation.z=x*.11;
    sphere(board,.018,x,y+h*.44,.17,red);
    for(let k=0;k<4;k++)line(board,[x-w*.35,y+h*.22-k*.046,.164],[x+w*.33,y+h*.22-k*.046,.164],.002,mat('#8c7f6c',.96));
  }
  const charms=addGlowCharms(board);
  const glows = [...charms.glowing];
  register(charms.group,'夜光挂件',()=>({type:'glow',index:0}));
  box(study,1.08,.074,.32,-1.57,2.08,-.675,studyWood,.01);
  // Top-edge evergreen and tiny lights.
  const garlandFallback = new THREE.Group();
  root.add(garlandFallback);
  addPineNeedles(garlandFallback,1700,i=>{const x=rand(-5.65,5.65);return new THREE.Vector3(x,8.77-.24*Math.sin((x+5.6)/.205/7)+rand(-.09,.09),1.85+rand(-.07,.1))});
  treeFallback.position.set(1.68,3.1,-.28);
  treeFallback.scale.set(1.08,1.24,1.08);
  treeFallback.scale.multiplyScalar(1.2);
  const treeSlot = new THREE.Group();
  treeSlot.name = 'supplied-christmas-tree';
  treeSlot.position.copy(treeFallback.position);
  treeSlot.scale.setScalar(1.2);
  root.add(treeSlot);
  const treeBulbMaterial=new THREE.MeshStandardMaterial({color:'#fff1c8',emissive:'#ffd18b',emissiveIntensity:1.15,roughness:.7});
  replaceWithSupplied(treeSlot,cfg.models.christmasTree,model=>{
    restyleSuppliedGifts(model);
    arrangeTreeGifts(model,root);
    const tree = sourcePart(model,782);
    // The source spline has repeated straight meshes. Curve the original ribbon geometry in place.
    for (const [id,y,turns,phase] of [[28,.70,.93,1.4],[36,1.62,1.10,4.3]]) {
      const ribbonGroup = sourcePart(model,id);
      const strip = ribbonGroup.children[0];
      const geometry = strip.geometry.clone();
      const position = geometry.attributes.position;
      const {x:cx,y:cy,z:cz} = tree.position;
      for (let i=0;i<position.count;i++) {
        const t = THREE.MathUtils.clamp(position.getY(i)/1.8,0,1);
        const height = y+t*.94;
        const angle = phase+t*TAU*turns;
        const radius = (1.16-height*.30)+.037*Math.sin(angle*4);
        position.setXYZ(i,cx+Math.cos(angle)*radius,cy+height+position.getZ(i),cz+Math.sin(angle)*radius);
      }
      geometry.computeVertexNormals();
      const material = strip.material.clone();
      material.side = THREE.DoubleSide;
      model.add(new THREE.Mesh(geometry,material));
      model.remove(ribbonGroup);
    }
    tintEvergreen(model);
    softenTreeOrnaments(model);
    // Illuminate a few existing baubles; there is no suspended light string.
    const glowingOrnaments=new Set(['01','010','011','012','02','03','030','032','0118','0121','0126','0132']);
    model.traverse(part=>{
      const suffix=part.name?.match(/Christmas_tree_toys_(\d+)$/)?.[1];
      if(!suffix||!glowingOrnaments.has(suffix))return;
      part.traverse(piece=>{if(piece.isMesh)piece.material=new THREE.MeshStandardMaterial({color:'#f6e7ba',emissive:'#ffe1a1',emissiveIntensity:.65,metalness:.12,roughness:.36});});
      const bulb=new THREE.Mesh(new THREE.SphereGeometry(.062,12,8),new THREE.MeshBasicMaterial({color:'#ffe6ad'}));
      part.add(bulb);
      const glow=new THREE.PointLight('#ffe3ad',.42,1.4,2);
      part.add(glow);
    });
    model.position.copy(tree.position).negate();
    const placed = new THREE.Group();
    placed.scale.setScalar(1.23);
    placed.add(model);
    treeFallback.visible = false;
    fallbackGifts.visible = false;
    return placed;
  });
  for(let i=0;i<55;i++){const x=-5.6+i*.205;const y=8.83-.24*Math.sin(i/7);sphere(garlandFallback,.07,x,y,1.85,pine);if(i%4===0){const bulb=sphere(root,.055,x,y-.11,1.99,new THREE.MeshBasicMaterial({color:'#ffe1a0'}));const glow=new THREE.PointLight('#ffe2a4',.18,.5);glow.position.copy(bulb.position);root.add(glow)}}
  const roofWire=[];
  for(let i=0;i<=60;i++){
    const x=-5.7+i*11.4/60,y=8.77-.18*Math.cos(i/60*TAU*4);
    roofWire.push(new THREE.Vector3(x,y,1.96));
    if(i%3===0){sphere(root,.024,x,y-.055,2.01,treeBulbMaterial);if(i%12===0){const glow=new THREE.PointLight('#ffcf89',.12,.8,2);glow.position.set(x,y-.055,2.02);root.add(glow)}}
  }
  root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(roofWire),120,.007,4),mat('#4a3d2b',.9)));
  const garlandSlot = new THREE.Group();
  root.add(garlandSlot);
  replaceWithSupplied(garlandSlot,cfg.models.evergreen,model=>{
    tintEvergreen(model);
    softenTreeOrnaments(model);
    const ornaments = sourcePart(model,137);
    const branch = sourcePart(model,490);
    const garland = new THREE.Group();
    const points = [];
    const decorationCount = 5, width = 11.3;
    for (let i=0;i<=100;i++) {
      const u=i/100;
      points.push(new THREE.Vector3((u-.5)*width,8.85-.29*Math.abs(Math.sin(u*decorationCount*Math.PI)),1.91));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve,100,.026,5),pine);
    garland.add(wire);
    const branchCount = 138;
    const material = branch.material;
    const leaves = new THREE.InstancedMesh(branch.geometry,material,branchCount);
    leaves.castShadow = false;
    const dummy = new THREE.Object3D(), axis = new THREE.Vector3(0,1,0);
    for (let i=0;i<branchCount;i++) {
      const u=(i+.4)/branchCount;
      dummy.position.copy(curve.getPoint(u));
      const dir = new THREE.Vector3(i%2 ? 1 : -1,-.65+Math.sin(i*8)*.23,.15+Math.sin(i*14)*.36).normalize();
      dummy.quaternion.setFromUnitVectors(axis,dir);
      dummy.rotateY(i*2.4);
      dummy.scale.setScalar(.37+.09*Math.sin(i*9));
      dummy.updateMatrix();
      leaves.setMatrixAt(i,dummy.matrix);
    }
    garland.add(leaves);
    for (let i=0;i<decorationCount;i++) {
      const ornamentGroup = ornaments.clone();
      ornamentGroup.position.copy(curve.getPoint(i/decorationCount+.01));
      ornamentGroup.position.z += .055;
      ornamentGroup.scale.set(.99,.8,.8);
      garland.add(ornamentGroup);
    }
    garlandFallback.visible = false;
    return garland;
  });
  // Lower dining zone.
  const table = new THREE.Group();
  table.name = 'dining-table';
  table.position.set(-3.11,.697,4.27);
  table.rotation.y = -Math.PI/2;
  table.scale.setScalar(1.2);
  root.add(table);
  const diningModel = new THREE.Group();
  diningModel.position.set(-3.56,.695,4.53);
  diningModel.scale.setScalar(1.2);
  root.add(diningModel);
  box(table,3.02,.115,1.59,0,1.071,0,coatedPine,.024);
  for (const x of [-1.31,1.31]) for (const z of [-.63,.63]) {
    box(table,.112,1.02,.112,x,.511,z,coatedPine,.012);
  }
  for (const z of [-.66,.66]) box(table,2.66,.18,.073,0,.96,z,coatedPine,.01);
  for (const x of [-1.32,1.32]) box(table,.08,.18,1.28,x,.96,0,coatedPine,.01);
  const fallbackDiningDecor=addDiningDecor(table,{length:3.02});
  fallbackDiningDecor.position.y=1.137;
  let dishMeshes = [];
  let activeDish = null;
  for (const [x,z,angle] of [[-.96,-.54,0],[.96,-.54,0],[-.96,.54,Math.PI],[.96,.54,Math.PI],[-1.29,0,Math.PI/2],[1.29,0,-Math.PI/2]]) {
    cyl(table,.19,.15,.031,x,1.151,z,cream);
    dishMeshes.push(cyl(table,.13,.123,.021,x,1.177,z,mat(cfg.dishes[0].color)));
    const fork = new THREE.Group();
    fork.position.set(x+(z===0?0:.241),1.15,z+(z===0?.247:0));
    fork.rotation.y=angle;
    table.add(fork);
    line(fork,[0,.014,.115],[0,.014,-.035],.011,brass);
    box(fork,.082,.018,.047,0,.012,-.055,brass,.006);
    for (const tine of [-.028,0,.028]) line(fork,[tine,.013,-.051],[tine,.013,-.13],.007,brass);
    register(fork,'今天吃什么 · 叉子',()=> 'food');
  }
  for (const [x,z,angle] of [[-1.95,0,-Math.PI/2],[1.95,0,Math.PI/2],[-.61,-1.11,Math.PI],[.61,-1.11,Math.PI]]) {
    const chair = new THREE.Group();
    chair.position.set(x,0,z);
    chair.rotation.y=angle;
    table.add(chair);
    box(chair,.56,.076,.53,0,.56,0,coatedPine,.025);
    for (const side of [-1,1]) {
      line(chair,[side*.24,0,-.227],[side*.207,.56,-.20],.038,coatedPine);
      line(chair,[side*.24,0,.237],[side*.214,1.045,.27],.035,coatedPine);
    }
    box(chair,.56,.12,.067,0,1.017,.263,coatedPine,.027);
    for (const backX of [-.12,0,.12]) line(chair,[backX,.586,.218],[backX,.96,.26],.017,coatedPine);
  }
  const benchZ=1.13;
  box(table,2.48,.103,.47,0,.53,benchZ,coatedPine,.021);
  for (const x of [-.99,.99]) for (const z of [benchZ-.155,benchZ+.155]) box(table,.082,.48,.082,x,.24,z,coatedPine,.01);
  box(table,2.01,.08,.07,0,.223,benchZ,coatedPine,.01);
  const placeholderForks = interactives.filter(object=>object.parent===table);
  replaceWithSupplied(diningModel,cfg.models.diningSet,model=>{
    const placed = new THREE.Group();
    placed.scale.setScalar(1.12);
    model.position.set(-.6,-.3,-4.00);
    placed.add(model);
    for (const id of [460,461,462,463,464,465,466]) replaceWood(sourcePart(model,id),coatedPine);
    for(const id of [486,487,493]) sourcePart(model,id).removeFromParent();
    const oldCentre=[];
    model.traverse(object=>{
      if(/SM_wineglass|SM_candle_|SM_angels|SM_garland/i.test(object.name)) oldCentre.push(object);
    });
    for(const object of oldCentre) object.removeFromParent();
    const diningDecor=addDiningDecor(model,{length:2.30});
    diningDecor.position.set(.60,1.272,4.008);
    diningDecor.rotation.y=-Math.PI/2;
    const nextDishes = [];
    for(const id of [494,515,522,530,536,543]) {
      const plate = sourcePart(model,id);
      const food = new THREE.Group();
      food.position.copy(plate.position);
      food.position.y += .038;
      model.add(food);
      const dish = cyl(food,.080,.076,.019,0,0,0,mat(cfg.dishes[0].color),24);
      dish.visible = false;
      nextDishes.push(dish);
    }
    // The fork is the first utensil on the left of each place setting.
    for(const id of [511,518,526,533,540,547]) {
      const fork = sourcePart(model,id);
      const area = box(fork,.36,.08,.095,0,.018,0,new THREE.MeshBasicMaterial({visible:false}),0);
      area.castShadow = false;
      register(fork,'今天吃什么 · 叉子',()=> 'food');
    }
    for(const fork of placeholderForks) interactives.splice(interactives.indexOf(fork),1);
    root.remove(table);
    dishMeshes = nextDishes;
    if(activeDish!==null) setDish(activeDish);
    return placed;
  });
  // Lower leisure zone, record player, rug, low table and cushions.
  const rug=new THREE.Mesh(new THREE.CylinderGeometry(1.48,1.48,.035,48),mat('#b49a72',.98));rug.position.set(3.82,.7,4.76);root.add(rug);for(let i=0;i<6;i++){const ring=new THREE.Mesh(new THREE.RingGeometry(.45+i*.18,.46+i*.18,48),mat('#9e815d'));ring.rotation.x=-Math.PI/2;ring.position.set(3.82,.728+i*.001,4.76);root.add(ring)}
  const cabinet=new THREE.Group();cabinet.position.set(3.52,.68,2.68);cabinet.scale.setScalar(1.2);root.add(cabinet);box(cabinet,2.7,.13,.88,0,1.25,0,coatedPine,.03);for(const x of [-1.27,0,1.27])box(cabinet,.1,1.2,.82,x,.64,0,coatedPine,.015);box(cabinet,2.7,.08,.82,0,.12,0,coatedPine,.015);for(let i=0;i<13;i++)box(cabinet,.035,.65,.58,.38+i*.07,.59,0,mat(['#6d4839','#bb8f64','#455b5b'][i%3]),.004);
  for(const z of [3.65,4.89]){const candleGlow=new THREE.PointLight('#ffb36a',.43,1.35,2);candleGlow.position.set(-3.12,2.23,z);root.add(candleGlow)}
  const player=new THREE.Group();player.position.set(0,1.41,.10);player.scale.setScalar(.8);cabinet.add(player);box(player,1.12,.20,.77,0,0,0,oak,.025);box(player,1.0,.14,.035,0,-.015,.39,mat('#533729',.7),.006);const grill=box(player,.46,.078,.007,-.25,-.02,.412,mat('#292521',.9),.002);for(const x of [.18,.38]){const knob=cyl(player,.055,.055,.028,x,-.015,.422,brass);knob.rotation.x=Math.PI/2}const disc=cyl(player,.31,.31,.023,-.13,.125,-.03,mat('#181b1d',.3),48);cyl(player,.09,.09,.024,-.13,.14,-.03,mat('#607e72',.46));line(player,[.39,.13,-.22],[.09,.15,.03],.012,mat('#303036',.4));const lidMat=new THREE.MeshPhysicalMaterial({color:'#151a1e',roughness:.16,metalness:0,transparent:true,opacity:.38,depthWrite:false,side:THREE.DoubleSide});box(player,1.13,.02,.77,0,.56,-.09,lidMat,.005).rotation.x=-.26;for(const x of [-.55,.55])line(player,[x,.12,-.38],[x,.55,-.47],.012,lidMat);register(player,'打开唱片机',()=> 'music');
  const speakerMaterial = mat('#252627',.81);
  const speakerCone = mat('#18191b',.85);
  for(const x of [-.91,.91]){
    box(cabinet,.38,.70,.35,x,1.62,.17,speakerMaterial,.018);
    for(const [y,r] of [[1.78,.08],[1.52,.145]]){const driver=cyl(cabinet,r,r,.014,x,y,.355,speakerCone,32);driver.rotation.x=Math.PI/2;sphere(cabinet,r*.33,x,y,.369,mat('#53575a',.61));}
  }
  const loungeTable=new THREE.Group();loungeTable.name='leisure-coffee-table';loungeTable.position.set(3.85,.72,4.85);loungeTable.scale.setScalar(1.2);root.add(loungeTable);
  box(loungeTable,1.84,.11,.98,0,.555,0,coatedPine,.018);
  box(loungeTable,1.61,.052,.78,0,.235,0,coatedPine,.009);
  for(const x of [-1,1])for(const z of [-1,1]){
    const a=[x*.82,.055,z*.42],b=[x*.74,.51,z*.36];
    line(loungeTable,a,b,.047,coatedPine);
  }
  for(const [x,z,w,c] of [[-.38,.18,.40,'#eee6d3'],[.37,-.03,.35,'#5b7776']]){
    box(loungeTable,w,.026,.31,x,.285,z,mat(c,.81),.004);
    box(loungeTable,w,.007,.31,x,.301,z,mat('#c9b69a',.79),.002);
  }
  box(loungeTable,.36,.035,.28,.40,.628,-.17,mat('#638886',.82),.006);
  box(loungeTable,.37,.027,.25,.42,.659,-.18,mat('#d6c3a5',.86),.003);
  const consoleGroup=new THREE.Group();consoleGroup.name='handheld-console';consoleGroup.position.set(-.36,.647,.07);consoleGroup.rotation.y=.21;loungeTable.add(consoleGroup);
  box(consoleGroup,.48,.025,.25,0,0,0,mat('#242d33',.48),.025);
  box(consoleGroup,.27,.028,.20,0,.016,0,mat('#353d40',.27),.006);
  box(consoleGroup,.12,.033,.26,-.29,0,0,mat('#19a6c0',.42),.034);
  box(consoleGroup,.12,.033,.26,.29,0,0,mat('#ce6265',.42),.034);
  for(const x of [-.30,.30])for(const z of [-.04,.055])sphere(consoleGroup,.018,x,.023,z,mat('#303337',.4));
  // A loose arrangement: some cushions lie on the floor; others lean on the case.
  const loungePillows=[
    {x:2.27,z:4.91,c:'#f0d078',y:.79,rx:-Math.PI/2,rz:.16,w:.90,h:.82},
    {x:5.44,z:4.92,c:'#f4ae90',y:.79,rx:-Math.PI/2,rz:-.25,w:.78,h:.76},
    {x:2.52,z:6.04,c:'#6e9faf',y:.79,rx:-Math.PI/2,rz:.28,w:.82,h:.76},
    {x:3.36,z:6.70,c:'#6e9faf',y:1.09,rx:.20,rz:-.13,w:.90,h:.82},
    {x:4.55,z:6.70,c:'#f0d078',y:1.09,rx:.20,rz:.10,w:.88,h:.82},
    {x:5.62,z:6.70,c:'#f4ae90',y:1.09,rx:.20,rz:-.12,w:.88,h:.82},
  ];
  for(const {x,z,c,y,rx,rz,w,h} of loungePillows){
    const slot=new THREE.Group();slot.position.set(x,y,z);slot.rotation.set(rx,0,rz);root.add(slot);
    slot.add(makeCushion(w,h,.24,c,true));pillowSlots.push({slot,color:c,shape:[w,h,.24]});
  }
  // The supplied GLB contains individual sub-meshes, not complete cushions. Its
  // former per-mesh placement caused every cushion to pierce the sofa; use the
  // stitched and recessed cushion geometry above until the pieces are assembled.
  const catGroup = new THREE.Group();
  catGroup.name = 'black-cat';
  root.add(catGroup);
  const cat = createCatMotion(catGroup,stairRoute,{floorTop,landingTop,runStart,treadDepth,treadCount,rise});
  replaceWithSupplied(catGroup,cfg.models.blackCat,model=>{
    const rig = mountBlackCat(model);
    cat.attach(rig);
    register(catGroup,'黑猫 · 点击接管',()=>({type:'cat'}));
    return rig.body;
  });
  // Lighting components controlled externally.
  lights.ambient=new THREE.AmbientLight('#fff0d8',.18);scene.add(lights.ambient);
  const bounce=lightingConfig.interiorBounce;
  lights.roomBounce=new THREE.HemisphereLight(bounce.skyColor,bounce.groundColor,bounce.intensity);
  scene.add(lights.roomBounce);
  lights.gapBounce=[];
  for(const x of [-4.1,4.1]){
    const gapLight=new THREE.PointLight(bounce.gapColor,bounce.gapIntensity,bounce.gapDistance,2);
    gapLight.position.set(x,2.34,1.85);gapLight.castShadow=false;
    scene.add(gapLight);lights.gapBounce.push(gapLight);
  }
  lights.exterior=new THREE.HemisphereLight('#fff7e9','#a77d58',lightingConfig.exterior.fillIntensity);
  lights.exterior.layers.set(1);scene.add(lights.exterior);
  lights.main=new THREE.DirectionalLight('#ffdeb5',.78);lights.main.position.set(-4,12,10);lights.main.target.position.set(0,2.7,3.7);scene.add(lights.main.target);lights.main.castShadow=true;lights.main.shadow.mapSize.set(2048,2048);lights.main.shadow.bias=-.00015;lights.main.shadow.normalBias=.028;lights.main.shadow.radius=2;lights.main.shadow.camera.left=-13;lights.main.shadow.camera.right=13;lights.main.shadow.camera.top=14;lights.main.shadow.camera.bottom=-10;scene.add(lights.main);
  lights.blue=new THREE.PointLight('#8baedb',.72,8,2);lights.blue.position.set(0,6,-1);winGroup.add(lights.blue);
  // A wide spotlight with full penumbra gives a soft spill without a visible
  // rectangular border on the wall. width/height describe the intended spread
  // at the target, not a luminous panel that projects its shape into the room.
  function softAreaFill(settings,defaultTarget){
    const target=new THREE.Vector3(...(settings.target??defaultTarget));
    const position=new THREE.Vector3(...settings.position);
    const reach=position.distanceTo(target);
    const angle=THREE.MathUtils.clamp(Math.atan(Math.max(settings.width,settings.height)/(2*reach)),.35,1.35);
    const light=new THREE.SpotLight(settings.color,settings.intensity,Math.max(reach*2.5,12),angle,1,1.35);
    light.position.copy(position);light.target.position.copy(target);light.castShadow=false;
    scene.add(light.target,light);return light;
  }
  const area=lightingConfig.studyAreaLight;
  lights.area=softAreaFill(area,[0,3.1,0]);
  const front=lightingConfig.frontAreaLight;
  lights.front=softAreaFill(front,[0,3.1,0]);
  const lower=lightingConfig.lowerFloorAreaLight;
  lights.lower=softAreaFill(lower,[0,.69,4.3]);
  lights.zones={};
  for(const [name,settings] of Object.entries(lightingConfig.zoneAreaLights)){
    const zoneLight=softAreaFill(settings,settings.target);
    zoneLight.userData.dayIntensity=settings.intensity;
    lights.zones[name]=zoneLight;
  }
  // Layer 2 limits these wall washes to painted walls; furniture stays on layer 0.
  root.traverse(object=>{if(object.isMesh&&object.material===wallPaint)object.layers.enable(2)});
  lights.wallWash={};
  for(const [name,settings] of Object.entries(lightingConfig.wallWashLights)){
    const wallLight=softAreaFill(settings,settings.target);
    wallLight.layers.set(2);
    wallLight.userData.dayIntensity=settings.intensity;
    lights.wallWash[name]=wallLight;
  }
  lights.floorAccents={};
  for(const [name,settings] of Object.entries(lightingConfig.floorAccentLights)){
    const floorLight=softAreaFill(settings,settings.target);
    floorLight.userData.dayIntensity=settings.intensity;
    lights.floorAccents[name]=floorLight;
  }
  const backdrop=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.14,depthWrite:false}));backdrop.rotation.x=-Math.PI/2;backdrop.position.y=-.2;backdrop.receiveShadow=true;scene.add(backdrop);
  function setNight(night){nightMode=night;scene.environmentIntensity=night?.04:.29;lights.ambient.intensity=night?.07:.18;lights.roomBounce.intensity=night?0:bounce.intensity;for(const gapLight of lights.gapBounce)gapLight.intensity=night?0:bounce.gapIntensity;lights.exterior.intensity=night?.16:lightingConfig.exterior.fillIntensity;lights.main.intensity=night?.04:.78;lights.area.intensity=night?0:area.intensity;lights.front.intensity=night?0:front.intensity;lights.lower.intensity=night?0:lower.intensity;for(const zone of Object.values(lights.zones))zone.intensity=night?0:zone.userData.dayIntensity;for(const wallLight of Object.values(lights.wallWash))wallLight.intensity=night?0:wallLight.userData.dayIntensity;for(const floorLight of Object.values(lights.floorAccents))floorLight.intensity=night?0:floorLight.userData.dayIntensity;lights.blue.intensity=night?.45:.72;lights.lamp.intensity=night?lightingConfig.deskLamp.nightIntensity:lightingConfig.deskLamp.dayIntensity;for(const o of glows)o.material.emissiveIntensity=night?.47:.08;scene.background=new THREE.Color(night?'#172438':lightingConfig.exterior.background)}
  function setSnow(on){snowGroup.visible=on}
  function setDish(i){activeDish=i;dishMeshes.forEach(o=>{o.visible=true;o.material=mat(cfg.dishes[i].color);if(cfg.dishes[i].image){o.material.map=new THREE.TextureLoader().load(cfg.dishes[i].image);o.material.needsUpdate=true}})}
  function setPhoto(i,data){localStorage.setItem(`suitcase-photo-${i}`,data);const map=new THREE.TextureLoader().load(data);map.colorSpace=THREE.SRGBColorSpace;photos[i].pic.material.map=map;photos[i].pic.material.needsUpdate=true}
  function setDrink(value){return hotDrink.apply(value)}
  const staticGroups=[];
  root.traverse(o=>{if(o.isGroup)staticGroups.push(o)});
  for(const group of staticGroups){
    let p=group,dynamic=false;
    while(p&&p!==root){if(['black-cat','christmas-hot-drink','openable-gift-under-tree','window-snow'].includes(p.name)){dynamic=true;break}p=p.parent}
    if(!dynamic)batchStaticParts(group,true);
  }
  function update(dt,t){
    for(const f of updates)f(dt,t);
    cat.update(dt,t);
  }
  return {root,interactives,cat,dropSurfaces,update,setNight,setSnow,setDish,setPhoto,setDrink,cfg,focusObjects:{food:table,drink:coffee,gift,photo:board,glow:charms.group,cat:catGroup}};
}
