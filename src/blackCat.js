import * as THREE from 'three';

const TAU = 2 * Math.PI;
const forward = new THREE.Vector3(0,0,1);
const smooth = t => t * t * (3 - 2 * t);
const point = (object) => object.getWorldPosition(new THREE.Vector3());

function blueIris() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  // Keep the pupil aligned with the existing UVs on both eyes.
  const x = 123, y = 128;
  ctx.fillStyle='#171b23';
  ctx.fillRect(0,0,256,256);
  const color = ctx.createRadialGradient(x,y,7,x,y,42);
  for (const [stop, tint] of [[0,'#476b91'],[.26,'#6099c6'],[.49,'#3973a7'],[.8,'#214b78'],[1,'#132d4b']]) {
    color.addColorStop(stop,tint);
  }
  ctx.fillStyle = color;
  ctx.beginPath();ctx.arc(x,y,42,0,TAU);ctx.fill();
  for (let i=0;i<60;i++) {
    const angle = i * TAU / 60;
    const r = 10 + Math.sin(i*147.7)*1.5;
    const end = 29 + Math.sin(i*17.33)*8;
    ctx.strokeStyle = i%3 ? '#a4d3ec37' : '#132c6190';
    ctx.lineWidth = .5 + (i%4)*.13;
    ctx.beginPath();
    ctx.moveTo(x+r*Math.cos(angle),y+r*Math.sin(angle));
    ctx.lineTo(x+end*Math.cos(angle+.03),y+end*Math.sin(angle+.03));
    ctx.stroke();
  }
  ctx.fillStyle = '#080d17';
  ctx.beginPath();
  ctx.ellipse(x,y,7,9.7,0,0,TAU);
  ctx.fill();
  ctx.fillStyle='#d9f4ff';ctx.beginPath();ctx.ellipse(x-11,y-13,3.4,2.2,-.3,0,TAU);ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  return texture;
}

// Aim a deformation joint at a world-space point, retaining its twist.
function aim(joint, child, target) {
  const center = point(joint);
  const from = point(child).sub(center).normalize();
  const to = target.clone().sub(center).normalize();
  if (from.lengthSq()<.5 || to.lengthSq()<.5) return;
  const turn = new THREE.Quaternion().setFromUnitVectors(from,to);
  const world = joint.getWorldQuaternion(new THREE.Quaternion());
  joint.quaternion.copy(joint.parent.getWorldQuaternion(new THREE.Quaternion()).invert())
    .multiply(turn).multiply(world).normalize();
}

function makeLeg(find, side, front, phase, scale, body) {
  const upper = find((front ? 'DEF-upper_arm.' : 'DEF-thigh.') + side);
  const knee = find((front ? 'DEF-forearm.' : 'DEF-shin.') + side);
  const ankle = find((front ? 'DEF-hand.' : 'DEF-foot.') + side);
  const toe = find((front ? 'DEF-f_toe.' : 'DEF-r_toe.') + side);
  if (!upper || !knee || !ankle || !toe) return null;

  const a = point(upper), b = point(knee), c = point(ankle), d = point(toe);
  const axis = c.clone().sub(a).normalize();
  const bend = b.clone().sub(a);
  bend.addScaledVector(axis,-bend.dot(axis)).normalize();
  return {
    upper,knee,ankle,toe,phase,front,bend,
    roots:[upper,knee,ankle].map(bone=>bone.quaternion.clone()),
    first:a.distanceTo(b)*scale, second:b.distanceTo(c)*scale,
    restToe:body.worldToLocal(d.clone()).multiplyScalar(scale),
    ankleOffset:c.sub(d).multiplyScalar(scale),
  };
}

function placePaw(leg, toeGoal, heading, bodyRotation) {
  [leg.upper,leg.knee,leg.ankle].forEach((bone,i)=>bone.quaternion.copy(leg.roots[i]));
  const hip = point(leg.upper);
  const ankleGoal = leg.ankleOffset.clone().applyQuaternion(heading).add(toeGoal);
  const axis = ankleGoal.clone().sub(hip);
  const length = THREE.MathUtils.clamp(axis.length(),.015,leg.first+leg.second-.001);
  axis.normalize();
  const bend = leg.bend.clone().applyQuaternion(bodyRotation);
  bend.addScaledVector(axis,-bend.dot(axis)).normalize();
  const firstAlong = (leg.first**2-leg.second**2+length**2)/(2*length);
  const sideways = Math.sqrt(Math.max(0,leg.first**2-firstAlong**2));
  const kneeGoal = hip.clone().addScaledVector(axis,firstAlong).addScaledVector(bend,sideways);
  aim(leg.upper,leg.knee,kneeGoal);
  aim(leg.knee,leg.ankle,ankleGoal);
  aim(leg.ankle,leg.toe,toeGoal);
}

export function mountBlackCat(model, scale = 1.46) {
  const body = new THREE.Group();
  body.name = 'black-cat-rig';
  body.add(model);
  body.updateMatrixWorld(true);
  const bones = new Map();
  const faces = [];
  const iris = blueIris();
  model.traverse(mesh=>{
    if (mesh.isBone) bones.set(mesh.name,mesh);
    if (!mesh.isSkinnedMesh) return;
    mesh.frustumCulled = false;
    const name = mesh.material.name;
    if (/^maincat_eye_[LR]$/i.test(name)) {
      mesh.material = mesh.material.clone();
      mesh.material.map = iris;
      mesh.material.color.set('#ffffff');
      mesh.material.metalness = 0;
      mesh.material.roughness = .58;
    }
    if (/maincat_eyeshine/i.test(mesh.name) || /maincat_eyeshine/i.test(name)) mesh.visible=false;
    if (/maincat_tongue/i.test(mesh.name)) mesh.visible=false;
    if (mesh.morphTargetDictionary?.L_blink !== undefined) faces.push(mesh);
  });
  const find = name => bones.get(name.replaceAll('.',''));
  const legs = [
    makeLeg(find,'L',true,.06,scale,body),makeLeg(find,'R',true,.56,scale,body),
    makeLeg(find,'L',false,.81,scale,body),makeLeg(find,'R',false,.31,scale,body),
  ].filter(Boolean);
  // The supplied face and mouth keep their neutral rig pose. Tail bones bend
  // successively, with the tip trailing the hips instead of forming a rod.
  const tail = ['tail.001','tail.002','tail.003','tail.004'].map(name=>{
    const bone = find(name);
    if (!bone) return null;
    const inverse = bone.getWorldQuaternion(new THREE.Quaternion()).invert();
    return {bone,rest:bone.quaternion.clone(),lift:new THREE.Vector3(1,0,0).applyQuaternion(inverse),sway:new THREE.Vector3(0,1,0).applyQuaternion(inverse)};
  });
  const turn = new THREE.Quaternion(),swayTurn=new THREE.Quaternion();
  body.scale.setScalar(scale);

  function pose({t,travel,pace,crouch,pet,pitch,airborne,terrain,group,treadDepth}) {
    const stairs = Math.abs(pitch)>.08;
    const stride = stairs ? treadDepth : .29;
    const cycle = travel/stride;
    body.rotation.x = pitch;
    body.rotation.z = pace*.037*Math.sin(cycle*TAU)+.009*Math.sin(t*1.9);
    body.rotation.y = pace*.018*Math.sin(cycle*TAU+.6);
    body.position.y = .003 - crouch*.052 + pace*.006*Math.sin(cycle*TAU*2)
      + .003*Math.sin(t*4) + pet*.014;
    for(const [index, joint] of tail.entries()) {
      if (!joint) continue;
      const lift=[.28,.19,-.13,-.19][index]+.07*Math.sin(t*1.8-index*.75)+pace*.055*Math.sin(cycle*TAU-index*.65);
      const sweep=Math.sin(t*2.05-index*.83)*(.10+pace*.13+pet*.14);
      joint.bone.quaternion.copy(joint.rest)
        .multiply(turn.setFromAxisAngle(joint.lift,lift))
        .multiply(swayTurn.setFromAxisAngle(joint.sway,sweep));
    }
    const blinkCycle = (t+.8)%4.6;
    const blink = blinkCycle<.21 ? Math.sin(blinkCycle/.21*Math.PI) : 0;
    for (const mesh of faces) {
      const {L_blink,R_blink} = mesh.morphTargetDictionary;
      mesh.morphTargetInfluences[L_blink]=mesh.morphTargetInfluences[R_blink]=Math.min(1,.27+.73*blink+.36*crouch+.28*pet);
    }

    const heading = group.getWorldQuaternion(new THREE.Quaternion());
    const bodyRotation = body.getWorldQuaternion(new THREE.Quaternion());
    const center = point(group);
    const support = (x,z) => stairs
      ? Math.max(terrain(x,z-.024),terrain(x,z),terrain(x,z+.024))
      : terrain(x,z);
    for (const leg of legs) {
      const fraction = (cycle+leg.phase)%1;
      const stance = .64;
      const swing = THREE.MathUtils.clamp((fraction-stance)/(1-stance),0,1);
      const offset = fraction < stance ? (.5*stance-fraction)*stride
        : THREE.MathUtils.lerp(-.5*stance,.5*stance,smooth(swing))*stride;
      const paw = leg.restToe.clone();
      paw.z += offset*pace + (leg.front?.06:-.022)*crouch;
      paw.z += (leg.front?-.058:.043)*airborne;
      paw.applyQuaternion(heading).add(center);
      let y = support(paw.x,paw.z);
      if (swing>0 && pace>.02) {
        const direction = forward.clone().applyQuaternion(heading);
        const currentStride = offset + (fraction-stance)*stride;
        const back = (-.5*stance*stride-currentStride)*pace;
        const ahead = ((.5*stance + 1-stance)*stride-currentStride)*pace;
        const takeoff = support(paw.x+direction.x*back,paw.z+direction.z*back);
        const landing = support(paw.x+direction.x*ahead,paw.z+direction.z*ahead);
        y = Math.max(y,THREE.MathUtils.lerp(takeoff,landing,smooth(swing)));
        y += Math.sin(swing*Math.PI)*pace*(stairs?.085:.045);
      }
      paw.y = y + leg.restToe.y + .004 + .088*airborne;
      placePaw(leg,paw,heading,bodyRotation);
    }
  }
  return {body,pose,legCount:legs.length};
}
export function createCatMotion(group, stairRoute, stairs) {
  const {floorTop,landingTop,runStart,treadDepth,treadCount,rise} = stairs;
  const lower = [[2.65,6.02],[1.43,5.72],[.04,5.20],[0,stairRoute.at(-1).z]]
    .map(([x,z])=>new THREE.Vector3(x,floorTop,z));
  const upper = [[3.18,1.61],[2.15,1.78],[.96,1.78],[0,stairRoute[0].z]]
    .map(([x,z])=>new THREE.Vector3(x,landingTop,z));

  // Floor routes use the available aisles, clear of the furniture and the sides of the stairs.
  const obstacles = {
    upper: [[-5.76,-4.46,.43,1.70],[-4.00,-3.22,-.12,1.55],[-3.15,-.82,-1.7,1.50],
      [.09,.77,.91,1.59],[.2,3.62,-1.83,1.38],[3.52,5.73,-1.31,1.48]],
    lower: [[-5.80,-1.12,2.40,6.78],[-1.10,1.10,1.68,4.72],[1.75,5.20,2.08,3.39],
      [2.81,4.91,4.26,5.45],[2.10,2.64,5.04,5.60],[4.74,5.45,4.92,5.56]],
  };
  const floorHeight = (level,x,z) => level === 'upper' ? landingTop
    : (x-3.82)**2+(z-4.76)**2<1.46**2 ? .724 : floorTop;
  const stairHeight = z => {
    if (z<runStart) return landingTop;
    const step = Math.floor((z-runStart)/treadDepth);
    return step<treadCount ? landingTop-(step+1)*rise+.018 : floorTop;
  };
  function guideHeight(z) {
    for(let i=1;i<stairRoute.length;i++){
      const a=stairRoute[i-1], b=stairRoute[i];
      if(z<=b.z) return THREE.MathUtils.lerp(a.y,b.y,THREE.MathUtils.clamp((z-a.z)/(b.z-a.z),0,1));
    }
    return floorTop;
  }

  function onOpenFloor(p, level) {
    if (p.x < -5.55 || p.x > 5.55 || p.z < (level==='upper'?-1.83:1.69) || p.z > (level==='upper'?1.83:6.75)) return false;
    return !obstacles[level].some(([left,right,back,front])=>p.x>left&&p.x<right&&p.z>back&&p.z<front);
  }
  function clearSegment(a,b,level) {
    const p = new THREE.Vector3();
    for(let i=1, checks=Math.ceil(a.distanceTo(b)/.07);i<=checks;i++){
      if(!onOpenFloor(p.lerpVectors(a,b,i/checks),level)) return false;
    }
    return true;
  }
  function routeOnFloor(start,end,level) {
    const vertices = [start,end];
    for(const [left,right,back,front] of obstacles[level]){
      for (const x of [left-.06,right+.06]) for (const z of [back-.06,front+.06]) {
        const corner=new THREE.Vector3(x,start.y,z);
        if(onOpenFloor(corner,level)) vertices.push(corner);
      }
    }
    const cost=vertices.map(()=>Infinity), previous=vertices.map(()=>-1);
    const visited=new Set();
    cost[0]=0;
    for (let count=0;count<vertices.length;count++) {
      let next=-1;
      for (let i=0;i<vertices.length;i++) {
        if(!visited.has(i) && cost[i]<(cost[next]??Infinity)) next=i;
      }
      if(next===-1 || next===1) break;
      visited.add(next);
      for(let i=1;i<vertices.length;i++){
        const total=cost[next]+vertices[next].distanceTo(vertices[i]);
        if(!visited.has(i) && total<cost[i] && clearSegment(vertices[next],vertices[i],level)){
          cost[i]=total;
          previous[i]=next;
        }
      }
    }
    if(previous[1]===-1) return [];
    const route=[];
    for(let i=1;i!==0;i=previous[i]) route.unshift({point:vertices[i],stairs:false});
    return route;
  }

  let rig = null, route = [], level = 'lower', phase = 'wait', timer = 1.5;
  let travel = 0, pace = 0, pitch = 0, crouch = 0, petTime = 0, perch = false;
  let stairBlend = 0, hop = null;
  const motion = {
    group,
    mode:'auto',
    attach(nextRig){rig=nextRig;},
    startPet(){petTime=.95;},
    takeOver(){this.mode='interact';route=[];hop=null;},
    place(where) {
      group.position.copy(where);
      level = where.y > 2 ? 'upper' : 'lower';
      pitch=stairBlend=0;
      perch = where.y-floorHeight(level,where.x,where.z)>.12;
    },
    resume() {
      this.mode='auto';
      phase='wait';
      timer=.55;
      route=[];
    },
    update(dt,t) {
      if (!rig) return;
      let advance=0, desiredPitch=0, stairMotion=false, airborne=0;
      petTime=Math.max(0,petTime-dt);
      if(this.mode==='auto'){
        timer-=dt;
        if(!route.length && !hop && timer<=0) {
          if(phase==='walk'){
            phase='rest';
            timer=2.7;
          } else {
            const from = level==='upper' ? upper : lower;
            const to = level==='upper' ? lower : upper;
            const origin = group.position.clone();
            if (perch || !onOpenFloor(origin,level)) {
              const exits=[];
              for(let dx=-1.2;dx<=1.21;dx+=.17) for(let dz=-1.2;dz<=1.21;dz+=.17){
                const candidate=new THREE.Vector3(origin.x+dx,origin.y,origin.z+dz);
                if(onOpenFloor(candidate,level)) exits.push(candidate);
              }
              exits.sort((a,b)=>a.distanceToSquared(origin)-b.distanceToSquared(origin));
              if(exits.length){
                const end=exits[0];
                end.y=floorHeight(level,end.x,end.z);
                hop={origin,end,time:0,duration:.36+origin.distanceTo(end)*.22};
              } else timer=3;
            } else {
              const entrance=from.at(-1);
              const approach=routeOnFloor(origin,entrance,level);
              if(approach.length || origin.distanceTo(entrance)<.12) {
                const steps=level==='upper' ? stairRoute.slice(1) : stairRoute.slice(0,-1).reverse();
                const nextLevel=level==='upper'?'lower':'upper';
                route=approach.concat(steps.map((point,i)=>({point,stairs:true,arrive:i===steps.length-1?nextLevel:null})),
                  [...to].reverse().slice(1).map(point=>({point,stairs:false})));
                phase='walk';
              } else timer=2;
            }
          }
        }
        if(hop){
          const yaw=Math.atan2(hop.end.x-hop.origin.x,hop.end.z-hop.origin.z);
          const turn=THREE.MathUtils.euclideanModulo(yaw-group.rotation.y+Math.PI,TAU)-Math.PI;
          group.rotation.y+=THREE.MathUtils.clamp(turn,-dt*10,dt*10);
          if(Math.abs(turn)<.17 || hop.time>0) {
            const p=Math.min(1,(hop.time+=dt)/hop.duration);
            airborne=Math.sin(p*Math.PI);
            group.position.lerpVectors(hop.origin,hop.end,p);
            group.position.y+=p*(1-p)*.66;
            if(p===1){hop=null;perch=false;timer=.4;}
          }
        } else if(route.length){
          const step=route[0], p=group.position;
          const dx=step.point.x-p.x, dz=step.point.z-p.z;
          const distance=Math.hypot(dx,dz);
          stairMotion=step.stairs;
          if(distance<.008) {
            if(step.arrive) level=step.arrive;
            route.shift();
          } else {
            const yaw=Math.atan2(dx,dz);
            const turn=THREE.MathUtils.euclideanModulo(yaw-group.rotation.y+Math.PI,TAU)-Math.PI;
            const direction=Math.sign(dz)||1;
            group.rotation.y+=THREE.MathUtils.clamp(turn,-dt*5.6,dt*5.6);
            const speed = stairMotion ? (direction>0?.50:.58) : .66;
            // Finish large turns before stepping, keeping the head in front of the motion.
            if(Math.abs(turn)<.24) {
              advance=Math.min(distance,speed*dt);
              p.x+=dx/distance*advance;
              p.z+=dz/distance*advance;
              travel+=advance;
            }
            if(stairMotion){
              p.y=guideHeight(p.z);
              desiredPitch=THREE.MathUtils.clamp(Math.atan2(
                guideHeight(p.z-direction*.21)-guideHeight(p.z+direction*.21),.42),-.63,.63);
            } else p.y=THREE.MathUtils.damp(p.y,floorHeight(level,p.x,p.z),15,dt);
          }
        }
      }

      pace=THREE.MathUtils.damp(pace,advance>0?1:0,17,dt);
      pitch=THREE.MathUtils.damp(pitch,desiredPitch,13,dt);
      stairBlend=THREE.MathUtils.damp(stairBlend,stairMotion?1:0,18,dt);
      crouch=THREE.MathUtils.damp(crouch,phase==='rest' && this.mode==='auto' && !hop?1:0,5.5,dt);
      const pet=Math.sin(petTime/.95*Math.PI);
      const terrain=(x,z)=>{
        if(hop||perch) return group.position.y;
        if(stairBlend>.12 && Math.abs(x)<.84) return stairHeight(z);
        return floorHeight(level,x,z);
      };
      rig.pose({t,travel,pace,crouch,pet,pitch,airborne,terrain,group,treadDepth});
    },
  };
  group.position.copy(lower[0]);
  group.rotation.y=-Math.PI*.54;
  return motion;
}
