import * as THREE from 'three';

const paint=(color,roughness=.75,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const red=paint('#aa2630',.91), green=paint('#327020',.9), white=paint('#f5eee1',.65);

function mesh(parent,geometry,material,x=0,y=0,z=0){
  const object=new THREE.Mesh(geometry,material);
  object.position.set(x,y,z);object.castShadow=true;object.receiveShadow=true;parent.add(object);return object;
}
function slab(parent,w,h,d,x,y,z,material){
  return mesh(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z);
}
function tube(parent,points,radius,material){
  return mesh(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),points.length*6,radius,6,false),material);
}
function mug(parent,x,z,color){
  const group=new THREE.Group();group.position.set(x,.026,z);parent.add(group);
  const ceramic=paint(color,.22), drink=paint('#483126',.34);
  const profile=[new THREE.Vector2(0,0),new THREE.Vector2(.075,0),new THREE.Vector2(.087,.018),new THREE.Vector2(.084,.158),new THREE.Vector2(.075,.170),new THREE.Vector2(.069,.168),new THREE.Vector2(.068,.028),new THREE.Vector2(0,.024)];
  mesh(group,new THREE.LatheGeometry(profile,32),ceramic);
  const liquid=mesh(group,new THREE.CircleGeometry(.066,28),drink,0,.144,0);liquid.rotation.x=-Math.PI/2;
  const handle=mesh(group,new THREE.TorusGeometry(.062,.013,8,20,Math.PI*1.9),ceramic,.119,.091,0);
  handle.rotation.z=Math.PI/2;
  return group;
}

function runner(parent,length){
  // The thin hem hangs over both short ends of the tabletop.
  const lightCoffee=paint('#b99b80',.93), gold=paint('#c7ae91',.66);
  slab(parent,length,.013,.54,0,.015,0,lightCoffee);
  slab(parent,length+.002,.016,.426,0,.026,0,white);
  for(const z of [-.205,.205]) slab(parent,length,.004,.008,0,.037,z,gold);
  for(const side of [-1,1]){
    const hem=slab(parent,.012,.26,.54,side*(length/2+.009),-.127,0,lightCoffee);
    hem.rotation.z=side*.02;
    slab(parent,.014,.236,.426,side*(length/2+.018),-.129,0,white);
    for(let i=-2;i<=2;i++) slab(parent,.014,.05,.005,side*(length/2+.027),-.18,i*.09,gold);
  }
}

function cake(parent){
  const stand=paint('#faf7ef',.2), crust=paint('#ad6535',.78), icing=paint('#fff8e8',.45), berry=paint('#a6272d',.42);
  mesh(parent,new THREE.CylinderGeometry(.293,.286,.026,48),stand,0,.048,0);
  mesh(parent,new THREE.CylinderGeometry(.258,.24,.016,48),paint('#e9dfcf',.58),0,.067,0);
  // The fluted cake ring and irregular dripping sugar glaze are geometric.
  const segments=96,rings=13,positions=[],normals=[],indices=[];
  for(let iy=0;iy<=rings;iy++) for(let ia=0;ia<=segments;ia++){
    const t=iy/rings,angle=ia/segments*Math.PI*2;
    const flute=Math.cos(angle*12)*.009;
    const radius=.197+.045*Math.sin(Math.PI*t)+flute;
    positions.push(Math.cos(angle)*radius,.079+t*.226,Math.sin(angle)*radius);
    normals.push(Math.cos(angle),.25,Math.sin(angle));
    if(iy<rings&&ia<segments){const a=iy*(segments+1)+ia,b=a+segments+1;indices.push(a,b,a+1,b,b+1,a+1)}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();mesh(parent,geometry,crust);
  const glazePos=[],glazeIndex=[];
  for(let iy=0;iy<=4;iy++)for(let ia=0;ia<=segments;ia++){
    const a=ia/segments*Math.PI*2,t=iy/4;
    const drip=(Math.sin(a*9)+Math.sin(a*17+1.3)+2)*.013;
    const y=.31-t*(.047+drip),radius=.211+t*.022;
    glazePos.push(radius*Math.cos(a),y,radius*Math.sin(a));
    if(iy<4&&ia<segments){const k=iy*(segments+1)+ia,b=k+segments+1;glazeIndex.push(k,b,k+1,b,b+1,k+1)}
  }
  const glaze=new THREE.BufferGeometry();glaze.setAttribute('position',new THREE.Float32BufferAttribute(glazePos,3));glaze.setIndex(glazeIndex);glaze.computeVertexNormals();mesh(parent,glaze,icing);
  mesh(parent,new THREE.CylinderGeometry(.205,.205,.014,48),icing,0,.311,0);
  for(let i=0;i<8;i++){
    const angle=i*Math.PI*2/8,radius=.145;
    mesh(parent,new THREE.SphereGeometry(.021,8,6),berry,Math.cos(angle)*radius,.331,Math.sin(angle)*radius);
    const leaf=mesh(parent,new THREE.SphereGeometry(.028,8,6),green,Math.cos(angle+.26)*radius,.324,Math.sin(angle+.26)*radius);
    leaf.scale.set(1.3,.28,.55);leaf.rotation.y=angle;
  }
}

function candle(parent,x){
  const holder=paint('#b79256',.34,.65),wax=paint('#fffaf0',.8),flame=new THREE.MeshBasicMaterial({color:'#ffd47a'});
  mesh(parent,new THREE.CylinderGeometry(.068,.08,.022,16),holder,x,.057,0);
  mesh(parent,new THREE.CylinderGeometry(.025,.031,.245,16),wax,x,.188,0);
  const tip=mesh(parent,new THREE.SphereGeometry(.019,10,8),flame,x,.333,0);tip.scale.set(.72,1.55,.72);
}

export function addDiningDecor(parent,{length=2.35,cups=true}={}){
  const group=new THREE.Group();group.name='dining-christmas-centrepiece';parent.add(group);
  runner(group,length);
  cake(group);
  candle(group,-.45);candle(group,.45);
  for(let i=0;i<6;i++){
    const a=i*Math.PI*2/6;
    const leaf=mesh(group,new THREE.SphereGeometry(.024,8,6),green,Math.cos(a)*.36,.052,Math.sin(a)*.14);
    leaf.scale.set(1.6,.3,.7);leaf.rotation.y=a;
  }
  if(cups){
    // Four mugs sit in the free spaces between settings, away from the bowls.
    for(const [x,z,color] of [[-.64,.24,'#a63837'],[-.59,-.24,'#e8e1d4'],[.63,.24,'#327020'],[.61,-.24,'#a63837']]) mug(group,x,z,color);
  }
  return group;
}
