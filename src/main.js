import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import {PageOutputPass,attachPageDepth} from './pageOutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { assetsConfig } from '../config/assetsConfig.js';
import {publicAsset} from '../config/publicAsset.js';
import { lightingConfig } from '../config/lightingConfig.js';
import { createHouse } from './scene.js';
import {mountCatVideoPanel} from './catVideoPanel.js';
import { mountDrinkPanel } from './drinkPanel.js';
import {performanceConfig} from '../config/performanceConfig.js';
import {observeModelLoading,startModelLoading,modelsAreSettled} from './assetLoading.js';
import {expandedInteractionHit,interactionVisible,interactionCenter} from './interactionHotspots.js';
import './style.css';

const canvas=document.querySelector('#scene');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
// The old 2x pixel ratio quadrupled the pixels used by every post-processing pass.
const renderRatio=()=>Math.min(devicePixelRatio,performanceConfig.maxPixelRatio,Math.sqrt(performanceConfig.maxRenderPixels/(canvas.clientWidth*canvas.clientHeight)));
renderer.setPixelRatio(renderRatio());renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.91;
const scene=new THREE.Scene();scene.background=new THREE.Color(lightingConfig.exterior.background);
const pmrem=new THREE.PMREMGenerator(renderer);const roomEnvironment=new RoomEnvironment();const studioIBL=pmrem.fromScene(roomEnvironment,.04).texture;scene.environment=studioIBL;scene.environmentIntensity=.29;roomEnvironment.dispose();pmrem.dispose();
if(assetsConfig.environmentHDRI)new RGBELoader().load(assetsConfig.environmentHDRI,texture=>{texture.mapping=THREE.EquirectangularReflectionMapping;scene.environment=texture;studioIBL.dispose();},undefined,error=>console.warn('HDRI 无法加载，继续使用内置环境光',error));
const camera=new THREE.PerspectiveCamera(39,1,.1,120);camera.position.set(-11,16.35,22.4);
// The wall-only lights live on layer 2. The camera must include that layer,
// otherwise Three.js omits those lights from the render entirely.
camera.layers.enable(2);
const controls=new OrbitControls(camera,canvas);
controls.target.set(0,3.99,1.68);
controls.cursor.copy(controls.target);
controls.maxTargetRadius=7.8;
controls.enableDamping=true;
controls.dampingFactor=.08;
controls.minDistance=2.75;
controls.maxDistance=38;
controls.minPolarAngle=.48;
controls.maxPolarAngle=1.43;
controls.maxAzimuthAngle=Math.PI*.38;
controls.minAzimuthAngle=-Math.PI*.38;
controls.zoomToCursor=true;
controls.update();
const house=createHouse(scene);let night=false,snow=false,activeCat=null,dragging=false,pointerDown=null,hovered=null,lastCatTouch=0;
const composer=new EffectComposer(renderer);
const scenePass=new RenderPass(scene,camera);composer.addPass(scenePass);
const ao=new SSAOPass(scene,camera,canvas.clientWidth,canvas.clientHeight,16);
// Large SSAO samples made entire wall sections and the suitcase gap unnaturally grey.
ao.kernelRadius=.4;ao.minDistance=.005;ao.maxDistance=.12;
const bloomPass=new UnrealBloomPass(new THREE.Vector2(canvas.clientWidth,canvas.clientHeight),.16,.32,1.02);
ao.enabled=false;bloomPass.enabled=false;
const pageOutput=new PageOutputPass(scene);attachPageDepth(composer,scenePass,pageOutput);
composer.addPass(ao);composer.addPass(bloomPass);composer.addPass(pageOutput);
const modal=document.querySelector('#modal-backdrop'),body=document.querySelector('#modal-body'),hoverLabel=document.querySelector('#hover-label'),toast=document.querySelector('#toast');
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight,ratio=renderRatio();renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);composer.setPixelRatio(ratio);composer.setSize(w,h);ao.setSize(Math.max(1,Math.round(w*ratio*performanceConfig.ambientOcclusionScale)),Math.max(1,Math.round(h*ratio*performanceConfig.ambientOcclusionScale)));camera.aspect=w/h;camera.updateProjectionMatrix()};window.addEventListener('resize',resize);resize();
function setPointer(e){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1)}
function hit(e){setPointer(e);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(house.interactives,true);for(const h of hits){let obj=h.object;while(obj&&!obj.userData.interaction)obj=obj.parent;if(obj?.userData.interaction&&interactionVisible(obj))return obj.userData.interaction}return expandedInteractionHit(house.interactives,camera,pointer,canvas.clientWidth,canvas.clientHeight)}
function surface(event,cat) {
  setPointer(event);
  raycaster.setFromCamera(pointer,camera);
  const upper = cat.group.position.y>2;
  if (upper) {
    const furniture = raycaster.intersectObjects(house.dropSurfaces,false)
      .find(hit=>hit.normal?.y>.7);
    if (furniture) return furniture.point.add(new THREE.Vector3(0,.018,0));
  }
  const floor=new THREE.Plane(new THREE.Vector3(0,1,0),upper?-3.115:-.715);
  const point=raycaster.ray.intersectPlane(floor,new THREE.Vector3());
  if (!point) return null;
  if (upper && point.z>2.25 && Math.abs(point.x)<1.02) {
    floor.constant=-.715;
    if (!raycaster.ray.intersectPlane(floor,point)) return null;
  }
  const onUpperFloor=point.y>2;
  point.x=THREE.MathUtils.clamp(point.x,-5.46,5.46);
  point.z=THREE.MathUtils.clamp(point.z,onUpperFloor?-1.78:1.7,onUpperFloor?1.82:6.8);
  return point;
}
function notice(t){toast.textContent=t;toast.hidden=false;clearTimeout(notice.timer);notice.timer=setTimeout(()=>toast.hidden=true,2400)}
let panelCleanup=null;
function releasePanel(){panelCleanup?.();panelCleanup=null;document.querySelector('.modal').classList.remove('drink-modal')}
function open(title,content,eyebrow='INTERACTIVE MOMENT'){releasePanel();body.innerHTML=`<div class="eyebrow">${eyebrow}</div><h2 id="modal-title">${title}</h2>${content}`;modal.hidden=false;controls.enabled=false}
function close(){releasePanel();modal.hidden=true;controls.enabled=activeCat===null}document.querySelector('#modal-close').onclick=close;modal.onclick=e=>{if(e.target===modal)close()};window.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
function paperNote(text){const [sentence,...citation]=String(text).split(/\n|\s+(?=摘自)/);const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');return `<span class="note-sentence">${escape(sentence)}</span>${citation.length?`<small class="note-citation">${escape(citation.join(' '))}</small>`:''}`}
let cameraFlight=null;
const homeCamera=camera.position.clone(),homeTarget=controls.target.clone();
const returnView=document.createElement('button');returnView.className='pill return-view';returnView.textContent='✦ 返回小屋全景';returnView.hidden=true;document.querySelector('#app').append(returnView);
function startFlight(target,position,onComplete){
  releasePanel();modal.hidden=true;controls.enabled=false;hoverLabel.hidden=true;
  // Clear residual OrbitControls damping before interpolating camera and target together.
  const damping=controls.enableDamping;controls.enableDamping=false;controls.update();controls.enableDamping=damping;
  cameraFlight={start:performance.now(),from:camera.position.clone(),fromTarget:controls.target.clone(),target,position,onComplete};
  document.querySelector('#app').classList.add('flying');
}
function updateCameraFlight(now){
  const f=cameraFlight,p=Math.min(1,(now-f.start)/1250),e=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
  camera.position.lerpVectors(f.from,f.position,e);controls.target.lerpVectors(f.fromTarget,f.target,e);
  // A small arc makes the approach feel like gliding through the room.
  camera.position.y+=Math.sin(p*Math.PI)*.45;camera.lookAt(controls.target);
  if(p===1){cameraFlight=null;controls.cursor.copy(controls.target);document.querySelector('#app').classList.remove('flying');controls.enabled=true;controls.update();f.onComplete?.();}
}
function renderPanel(action){
  const key=typeof action==='string'?action:action?.type;
  const obj=house.focusObjects[key];
  if(!obj){showPanel(action);return}
  house.root.updateMatrixWorld(true);
  const target=obj.getWorldPosition(new THREE.Vector3());
  if(key==='food')target.y+=.8;
  if(key==='drink')target.y+=.55;
  if(key==='gift')target.y+=.3;
  if(key==='cat')target.y+=.35;
  const offset=['photo','glow'].includes(key)?new THREE.Vector3(-3.7,.65,2.5):key==='food'?new THREE.Vector3(-2.5,3.5,4.4):new THREE.Vector3(-3,2.1,4.2);
  returnView.hidden=false;
  startFlight(target,target.clone().add(offset),()=>{if(key==='cat')renderCatPanel();else if(key!=='glow')showPanel(action)});
}
returnView.onclick=()=>{startFlight(homeTarget.clone(),homeCamera.clone(),()=>{returnView.hidden=true})};
function showPanel(action){const cfg=house.cfg;if(action==='food'){open('今天吃什么？',`<div class="food-gallery" aria-label="做饭照片，可左右滑动">${cfg.dishes.map((d,i)=>`<div class="food-slide"><img src="${d.image||publicAsset('/images/dish-1.svg')}" alt="做饭照片 ${i+1}" loading="lazy"></div>`).join('')}</div><div class="food-gallery-nav"><button type="button" id="food-prev" aria-label="上一张">‹</button><span id="food-count">1 / ${cfg.dishes.length}</span><button type="button" id="food-next" aria-label="下一张">›</button></div><p class="food-blessing">${cfg.foodBlessing||''}</p>`);const gallery=body.querySelector('.food-gallery');const slides=[...gallery.children];const counter=body.querySelector('#food-count');const move=dir=>gallery.scrollTo({left:Math.max(0,Math.min(slides.length-1,Math.round(gallery.scrollLeft/gallery.clientWidth)+dir))*gallery.clientWidth,behavior:'smooth'});body.querySelector('#food-prev').onclick=()=>move(-1);body.querySelector('#food-next').onclick=()=>move(1);gallery.onscroll=()=>counter.textContent=`${Math.min(slides.length,Math.round(gallery.scrollLeft/gallery.clientWidth)+1)} / ${slides.length}`}
  else if(action==='music')notice('唱片机暂作小屋装饰');
  else if(action==='gift'){open('送给你的圣诞祝福',`${cfg.gift.image?`<img class="preview" src="${cfg.gift.image}" alt="礼物">`:'<div class="gift-placeholder">🎁</div>'}<div class="gift-message">${paperNote(cfg.gift.message)}</div>`, 'A LITTLE GIFT FOR YOU')}
  else if(action==='drink'){
    open('圣诞热饮特调','<div id="drink-workshop-root"></div>','A CUP OF CHRISTMAS');
    document.querySelector('.modal').classList.add('drink-modal');
    panelCleanup=mountDrinkPanel(body.querySelector('#drink-workshop-root'),{onPreview:house.setDrink,onServed:()=>notice('专属热饮已端上茶几'),onStorageError:()=>notice('饮品已端上茶几，但浏览器未能保存，下次刷新需重新调配')});
  }
  else if(action?.type==='photo'){
    const i=action.index,src=localStorage.getItem(`suitcase-photo-${i}`)||cfg.photos[i];
    open(`照片墙 · ${i+1} / ${cfg.photos.length}`,`<div class="photo-keepsake"><div class="pinned-note handwritten">${paperNote(cfg.photoHeaderNote)}</div><div class="paperclip" aria-hidden="true"></div>${src?`<img class="preview photo-original" src="${src}" alt="照片 ${i+1}">`:'<div class="preview photo-placeholder">✦</div>'}</div><div class="photo-navigation"><button class="choice" id="photo-prev">上一张</button><button class="choice" id="photo-next">下一张</button></div>`);
    body.querySelector('#photo-prev').onclick=()=>showPanel({type:'photo',index:(i+cfg.photos.length-1)%cfg.photos.length});
    body.querySelector('#photo-next').onclick=()=>showPanel({type:'photo',index:(i+1)%cfg.photos.length});
  }

}
function renderCatPanel(){
  open('陪小猫玩','<div id="cat-video-root"></div>','MEOW');
  panelCleanup=mountCatVideoPanel(body.querySelector('#cat-video-root'));
}
let hoverHideTimer;
canvas.addEventListener('pointermove',e=>{
  if(activeCat&&pointerDown&&e.buttons){lastCatTouch=performance.now();const dx=e.clientX-pointerDown.x,dy=e.clientY-pointerDown.y;if(Math.hypot(dx,dy)>5){dragging=true;const p=surface(e,activeCat);if(p)activeCat.place(p)}return}
  const found=hit(e);hovered=found;canvas.style.cursor=found?'pointer':'grab';clearTimeout(hoverHideTimer);
  if(!found){hoverHideTimer=setTimeout(()=>hoverLabel.hidden=true,350);return}
  hoverLabel.hidden=false;hoverLabel.textContent=found.label;
  const point=interactionCenter(found).project(camera),r=canvas.getBoundingClientRect();
  const x=r.left+(point.x+1)*r.width/2,y=r.top+(1-point.y)*r.height/2;
  hoverLabel.style.left=`${Math.max(12,Math.min(window.innerWidth-hoverLabel.offsetWidth-12,x-hoverLabel.offsetWidth/2))}px`;
  hoverLabel.style.top=`${Math.max(12,Math.min(window.innerHeight-hoverLabel.offsetHeight-12,y+22))}px`;
});
canvas.addEventListener('pointerleave',()=>{clearTimeout(hoverHideTimer);hoverLabel.hidden=true});
canvas.addEventListener('pointerdown',e=>{pointerDown={x:e.clientX,y:e.clientY,found:hit(e)};dragging=false;if(activeCat){controls.enabled=false;canvas.setPointerCapture(e.pointerId)}});
canvas.addEventListener('pointerup',event=>{
  if(!pointerDown) return;
  const selected=pointerDown.found;
  const distance=Math.hypot(event.clientX-pointerDown.x,event.clientY-pointerDown.y);
  pointerDown=null;
  if(activeCat && dragging){
    const drop=surface(event,activeCat);
    if(drop) activeCat.place(drop);
    lastCatTouch=performance.now();
    dragging=false;
    notice('小猫已放好，点击它可以抚摸');
    return;
  }
  if(distance>6) return;
  if(!selected){
    if(activeCat){
      activeCat.resume();
      activeCat=null;
      controls.enabled=true;
      notice('小猫继续自由活动');
    }
    return;
  }
  const action=selected.onClick();
  if(action?.type==='cat'){
    lastCatTouch=performance.now();
    if(activeCat){
      activeCat.startPet();
      notice('♥ 小猫眯起了眼睛，摇了摇尾巴');
      if(cfgPurr) cfgPurr.play().catch(()=>{});
    } else {
      activeCat=house.cat;
      activeCat.takeOver();
      controls.enabled=false;
      notice('拖动小猫摆放；再点它可以抚摸，点空白处退出');
    }
    return;
  }
  renderPanel(action);
});
canvas.addEventListener('pointercancel',()=>{pointerDown=null;dragging=false;});
const cfgPurr=house.cfg.audio.catPurr?new Audio(house.cfg.audio.catPurr):null;
document.querySelector('#light-toggle').onclick=e=>{night=!night;house.setNight(night);document.querySelector('#app').classList.toggle('night-mode',night);e.currentTarget.textContent=night?'☾ 关灯':'☀ 开灯';e.currentTarget.setAttribute('aria-pressed',String(!night))};
document.querySelector('#snow-toggle').onclick=e=>{snow=!snow;house.setSnow(snow);e.currentTarget.textContent=snow?'❄ 下雪中':'❄ 下雪';e.currentTarget.setAttribute('aria-pressed',String(snow))};
document.querySelectorAll('[data-moment]').forEach(button=>button.addEventListener('click',()=>{
  const moment=button.dataset.moment;
  renderPanel(moment==='photo'?{type:'photo',index:0}:moment==='glow'?{type:'glow',index:0}:moment);
}));
const assetStatus=document.querySelector('#asset-status');
let readyToRender=false,compilePending=false,compileRunning=false,firstFrame=false,lastShadow=0;
const bootStart=performance.now();
observeModelLoading(({active,pending,completed,requested})=>{
  assetStatus.hidden=false;assetStatus.textContent=active||pending?`正在布置小屋 · ${completed} / ${requested}`:'正在准备光影…';
});
async function warmMaterials(){
  compilePending=true;if(compileRunning)return;
  compileRunning=true;readyToRender=false;
  try{
    do{compilePending=false;await new Promise(resolve=>setTimeout(resolve,16));await renderer.compileAsync(scene,camera)}while(compilePending);
  }catch(error){console.warn('材质预热未完成，将在绘制时继续准备',error)}
  compileRunning=false;readyToRender=true;renderer.shadowMap.needsUpdate=true;
  if(modelsAreSettled()){
    ao.enabled=true;bloomPass.enabled=true;assetStatus.hidden=true;
    console.info('小屋已准备完成',{milliseconds:Math.round(performance.now()-bootStart),drawCalls:renderer.info.render.calls,geometries:renderer.info.memory.geometries});
  }
}
window.addEventListener('house-assets-changed',()=>warmMaterials());
const clock=new THREE.Clock();let lastFrame=0;
function animate(now=0){
  requestAnimationFrame(animate);
  if(document.hidden){clock.getDelta();return}
  const fps=modal.hidden?performanceConfig.targetFPS:performanceConfig.modalFPS;
  if(now-lastFrame<1000/fps)return;lastFrame=now;
  const dt=Math.min(clock.getDelta(),.08),t=clock.elapsedTime;
  if(activeCat&&!pointerDown&&performance.now()-lastCatTouch>10000){activeCat.resume();activeCat=null;controls.enabled=modal.hidden}
  house.update(dt,t);if(cameraFlight)updateCameraFlight(now);else if(controls.enabled)controls.update();
  if(!readyToRender)return;
  if(now-lastShadow>1000/performanceConfig.shadowUpdatesPerSecond){renderer.shadowMap.needsUpdate=true;lastShadow=now}
  composer.render();
  if(!firstFrame){firstFrame=true;setTimeout(startModelLoading,40)}
  if(modelsAreSettled()&&!compileRunning&&!ao.enabled){ao.enabled=true;bloomPass.enabled=true;assetStatus.hidden=true}
}
requestAnimationFrame(animate);warmMaterials();
