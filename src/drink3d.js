import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {drinkConfig,drinkOption,normalizeDrink,readDrink} from '../config/drinkConfig.js';

export function createDrink3D(){
  const group=new THREE.Group();group.name='christmas-hot-drink';
  const standard=(color,roughness=.55)=>new THREE.MeshStandardMaterial({color,roughness});
  const ivory=standard('#fff1d6'),brown=standard('#965632'),red=standard('#b33d43'),green=standard('#5c7c53');
  const mesh=(parent,geometry,material,pos=[0,0,0])=>{const o=new THREE.Mesh(geometry,material);o.position.set(...pos);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o};
  const sphere=(p,r,m,pos)=>mesh(p,new THREE.SphereGeometry(r,12,8),m,pos);
  const tube=(p,points,r,m)=>mesh(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(a=>new THREE.Vector3(...a))),48,r,8,false),m);
  const drawCup=(plaid)=>{
    const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');
    ctx.fillStyle=plaid?'#a73d41':'#f3e6cf';ctx.fillRect(0,0,512,256);
    if(plaid){ctx.strokeStyle='#254c39';ctx.lineWidth=18;ctx.beginPath();for(let x=0;x<512;x+=100){ctx.moveTo(x,0);ctx.lineTo(x,256)}for(let y=0;y<256;y+=80){ctx.moveTo(0,y);ctx.lineTo(512,y)}ctx.stroke();ctx.strokeStyle='#d2b06c';ctx.lineWidth=3;ctx.beginPath();for(let x=40;x<512;x+=100){ctx.moveTo(x,0);ctx.lineTo(x,256)}for(let y=35;y<256;y+=80){ctx.moveTo(0,y);ctx.lineTo(512,y)}ctx.stroke()}
    else{for(const x of [110,370]){ctx.fillStyle='#69856b';ctx.beginPath();ctx.moveTo(x,68);ctx.lineTo(x-42,146);ctx.lineTo(x-25,146);ctx.lineTo(x-52,181);ctx.lineTo(x+52,181);ctx.lineTo(x+25,146);ctx.lineTo(x+42,146);ctx.closePath();ctx.fill();ctx.fillStyle='#b98e57';ctx.fillRect(x-5,178,10,18);ctx.beginPath();ctx.arc(x,60,6,0,Math.PI*2);ctx.fill()}}
    const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;return texture;
  };
  const materials={plaid:new THREE.MeshStandardMaterial({map:drawCup(true),roughness:.4}),cream:new THREE.MeshStandardMaterial({map:drawCup(false),roughness:.3}),glass:new THREE.MeshPhysicalMaterial({color:'#e3eee8',transparent:true,opacity:.24,roughness:.12,metalness:0,clearcoat:1,side:THREE.DoubleSide,depthWrite:false})};
  const profile=[[0,0],[.12,0],[.15,.02],[.165,.10],[.165,.24],[.154,.26],[.140,.26],[.141,.235],[.135,.04],[0,.04]].map(p=>new THREE.Vector2(...p));
  const cup=mesh(group,new THREE.LatheGeometry(profile,40),materials.cream);
  const handle=tube(group,[[.153,.215,0],[.265,.224,0],[.284,.13,0],[.237,.058,0],[.152,.067,0]],.020,materials.cream);
  const liquid=mesh(group,new THREE.CylinderGeometry(.138,.13,.175,40),standard('#5C3317',.24),[0,.137,0]);
  const toppings={},garnishes={};
  for(const key of ['cream','marshmallow','latteArt','orange']){toppings[key]=new THREE.Group();toppings[key].name=`topping-${key}`;group.add(toppings[key])}
  for(const key of ['candyCane','gingerbread','cinnamon','rosemary']){garnishes[key]=new THREE.Group();garnishes[key].name=`garnish-${key}`;group.add(garnishes[key])}
  const creamPoints=Array.from({length:75},(_,i)=>{const t=i/74,a=t*Math.PI*8,r=.1*(1-t);return [Math.cos(a)*r,.247+t*.15,Math.sin(a)*r]});
  tube(toppings.cream,creamPoints,.026,ivory);
  for(const [x,y,z,angle] of [[-.065,.256,0,-.2],[.015,.26,.055,.1],[.07,.255,-.035,.2],[-.01,.27,-.055,-.1]]){
    const m=mesh(toppings.marshmallow,new RoundedBoxGeometry(.054,.046,.049,2,.009),ivory,[x,y,z]);m.rotation.z=angle;
  }
  mesh(toppings.latteArt,new THREE.CylinderGeometry(.136,.136,.006,32),standard('#d7b98c'),[0,.229,0]);
  const heart=new THREE.Shape();heart.moveTo(0,-.055);heart.bezierCurveTo(-.11,.01,-.06,.08,0,.04);heart.bezierCurveTo(.06,.08,.11,.01,0,-.055);
  const heartMesh=mesh(toppings.latteArt,new THREE.ShapeGeometry(heart),ivory,[0,.234,0]);heartMesh.rotation.x=-Math.PI/2;
  const orangeGroup=toppings.orange;orangeGroup.position.set(-.025,.25,0);orangeGroup.rotation.z=.15;
  mesh(orangeGroup,new THREE.CylinderGeometry(.092,.092,.012,32),standard('#f5c972'));
  mesh(orangeGroup,new THREE.CylinderGeometry(.080,.080,.014,32),standard('#eaa23d'));
  for(let i=0;i<8;i++){const a=i*Math.PI/4;tube(orangeGroup,[[0,.009,0],[Math.cos(a)*.075,.009,Math.sin(a)*.075]],.0025,ivory)}
  const candyPoints=[[.095,.20,-.03],[.12,.32,-.03],[.13,.41,-.03],[.16,.44,-.03],[.20,.42,-.03],[.20,.385,-.03]];
  const candy=tube(garnishes.candyCane,candyPoints,.013,ivory);
  const path=new THREE.CatmullRomCurve3(candyPoints.map(p=>new THREE.Vector3(...p)));
  for(let i=1;i<15;i+=2){const pts=[path.getPoint(i/16),path.getPoint((i+.75)/16)];mesh(garnishes.candyCane,new THREE.TubeGeometry(new THREE.LineCurve3(...pts),2,.0134,8),red)}
  const ginger=new THREE.Shape();ginger.moveTo(-.023,.02);ginger.bezierCurveTo(-.065,.07,-.01,.11,.015,.075);ginger.lineTo(.026,.05);ginger.lineTo(.07,.032);ginger.quadraticCurveTo(.086,.009,.052,.008);ginger.lineTo(.025,.02);ginger.lineTo(.042,-.05);ginger.quadraticCurveTo(.02,-.08,.005,-.045);ginger.lineTo(-.008,-.02);ginger.lineTo(-.035,-.063);ginger.quadraticCurveTo(-.064,-.073,-.05,-.035);ginger.lineTo(-.03,.002);ginger.lineTo(-.068,-.008);ginger.quadraticCurveTo(-.089,.015,-.053,.025);ginger.closePath();
  const biscuit=mesh(garnishes.gingerbread,new THREE.ExtrudeGeometry(ginger,{depth:.014,bevelEnabled:true,bevelSize:.003,bevelThickness:.002,bevelSegments:1}),standard('#b27b4c'),[.09,.31,.02]);biscuit.rotation.z=-.3;
  for(const x of [-.021,.0])sphere(biscuit,.004,ivory,[x,.055,.019]);for(const y of [.015,-.005])sphere(biscuit,.005,red,[-.012,y,.019]);
  for(const x of [.085,.11])tube(garnishes.cinnamon,[[x,.205,-.035],[x+.04,.4,-.035]],.01,brown);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const seed=mesh(garnishes.cinnamon,new THREE.SphereGeometry(.018,8,6),brown,[.075+Math.cos(a)*.024,.245,.055+Math.sin(a)*.024]);seed.scale.set(.45,.4,1);seed.rotation.y=-a+Math.PI/2}
  tube(garnishes.rosemary,[[.085,.23,-.03],[.12,.44,-.03]],.003,green);
  for(let i=0;i<7;i++)for(const side of [-1,1]){const leaf=sphere(garnishes.rosemary,.012,green,[.09+i*.004+side*.012,.26+i*.023,-.03]);leaf.scale.set(.35,1.8,.35);leaf.rotation.z=-side*.65}
  for(const [x,y,z] of [[.08,.25,.03],[.11,.26,.04],[.09,.28,.055]])sphere(garnishes.rosemary,.021,red,[x,y,z]);
  const steamCanvas=document.createElement('canvas');steamCanvas.width=32;steamCanvas.height=32;const context=steamCanvas.getContext('2d');const g=context.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff6dfb0');g.addColorStop(1,'#fff6df00');context.fillStyle=g;context.fillRect(0,0,32,32);const steamTexture=new THREE.CanvasTexture(steamCanvas);
  const steam=Array.from({length:5},()=>{const p=new THREE.Sprite(new THREE.SpriteMaterial({map:steamTexture,transparent:true,depthWrite:false,opacity:.22}));p.scale.set(.09,.15,1);group.add(p);return p});
  let state={...drinkConfig.default};
  function apply(value){state=normalizeDrink(value);cup.material=handle.material=materials[state.cup];liquid.material.color.set(drinkOption('base',state.base).color);for(const [key,o]of Object.entries(toppings))o.visible=key===state.topping;for(const [key,o]of Object.entries(garnishes))o.visible=key===state.garnish;group.userData.drink={...state};return {...state}}
  function update(_dt,t){steam.forEach((p,i)=>{const progress=(t*.3+i*.2)%1;p.position.set(Math.sin(t+i)*.04,.40+progress*.30,Math.cos(t*.6+i)*.025);p.material.opacity=Math.sin(progress*Math.PI)*.22})}
  apply(readDrink());
  return {group,apply,update,getState:()=>({...state})};
}
