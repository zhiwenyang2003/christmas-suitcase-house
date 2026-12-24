import * as THREE from 'three';

// Thin sculpted pendants hanging in front of the felt board, based on the supplied references.
export function addGlowCharms(board){
  const group=new THREE.Group();group.name='felt-board-glow-charms';group.position.set(0,-.67,.22);group.scale.setScalar(1/3);board.add(group);
  const glowing=[];
  const dark=new THREE.MeshStandardMaterial({color:'#35303b',roughness:.9});
  const ivory=new THREE.MeshStandardMaterial({color:'#f6eed5',roughness:.86});
  const luminous=new THREE.MeshStandardMaterial({color:'#e4edcc',emissive:'#75edb9',emissiveIntensity:.08,roughness:.8});
  function flat(parent,shape,material,x=0,y=0,z=0){
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:.022,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.007,bevelThickness:.005});
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh;
  }
  function stroke(parent,points,material=dark,r=.004){const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const mesh=new THREE.Mesh(new THREE.TubeGeometry(path,24,r,6,false),material);parent.add(mesh)}
  function oval(parent,x,y,rx,ry,material,z=.035){const s=new THREE.Shape();s.absellipse(0,0,rx,ry,0,Math.PI*2,false,0);return flat(parent,s,material,x,y,z)}
  function star(){const s=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.073:.14;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y)}s.closePath();return s}
  for(const [i,x] of [-.66,-.22,.22,.66].entries()){
    const pendant=new THREE.Group();pendant.position.set(x,i%2?-.13:0,0);group.add(pendant);
    stroke(pendant,[[0,.49,0],[-.009,.34,.015],[.01,.23,.02],[0,.15,.02]],ivory,.005);
    if(i%2===0){const mesh=flat(pendant,star(),luminous);glowing.push(mesh);const outline=star().getPoints(20).map(p=>[p.x*.78,p.y*.78,.032]);stroke(pendant,outline,dark,.003);continue}
    const s=new THREE.Shape();s.moveTo(-.09,-.11);s.bezierCurveTo(-.18,-.08,-.18,.02,-.1,.07);s.bezierCurveTo(-.11,.15,-.12,.25,-.07,.25);s.bezierCurveTo(-.025,.25,-.025,.13,0,.12);s.bezierCurveTo(.025,.13,.025,.25,.075,.25);s.bezierCurveTo(.13,.25,.1,.12,.1,.07);s.bezierCurveTo(.19,.01,.17,-.11,.09,-.14);s.quadraticCurveTo(0,-.18,-.09,-.11);
    flat(pendant,s,i===1?ivory:dark);
    if(i===1){oval(pendant,-.05,.01,.02,.028,dark);oval(pendant,.05,.01,.02,.028,dark);oval(pendant,-.05,.014,.009,.014,ivory,.066);oval(pendant,.05,.014,.009,.014,ivory,.066)}
    else{oval(pendant,0,.025,.095,.074,ivory);oval(pendant,-.043,.02,.008,.012,dark,.07);oval(pendant,.043,.02,.008,.012,dark,.07);stroke(pendant,[[-.012,-.012,.075],[.012,-.03,.075]],dark);stroke(pendant,[[.012,-.012,.075],[-.012,-.03,.075]],dark);for(let j=0;j<5;j++)stroke(pendant,[[-.068+j*.03,.08,.075],[-.052+j*.028,.04,.075]],dark,.003);const crown=flat(pendant,star(),luminous,0,.24,.03);crown.scale.setScalar(.5);glowing.push(crown)}
    oval(pendant,-.055,-.16,.035,.015,dark);oval(pendant,.055,-.16,.035,.015,dark);
  }
  return {group,glowing};
}
