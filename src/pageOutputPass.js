import * as THREE from 'three';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

// Use the scene depth to distinguish the page from furniture. Only the page
// bypasses exposure/ACES; the house retains its original cinematic rendering.
export class PageOutputPass extends OutputPass{
  constructor(scene){
    super();this.scene=scene;this.sceneDepth=null;
    this.uniforms.pageDepth={value:null};
    this.uniforms.pageColor={value:new THREE.Color()};
    this.material.uniforms=this.uniforms;
    this.material.fragmentShader=this.material.fragmentShader.replace('uniform sampler2D tDiffuse;',`uniform sampler2D tDiffuse;
      uniform sampler2D pageDepth;
      uniform vec3 pageColor;`)
      .replace('// tone mapping',`// Empty scene pixels are the page, not a lit object.
        if(texture2D(pageDepth,vUv).r >= 0.9999999){
          // The shadow catcher doesn't write depth. Preserve its soft shadow
          // as attenuation of the intended background colour.
          float shadow = clamp(dot(gl_FragColor.rgb,pageColor)/max(dot(pageColor,pageColor),0.00001),0.0,1.0);
          gl_FragColor=vec4(pageColor*shadow,1.0);
          #ifdef SRGB_TRANSFER
            gl_FragColor=sRGBTransferOETF(gl_FragColor);
          #endif
          return;
        }
        // tone mapping`);
  }
  render(renderer,writeBuffer,readBuffer){
    this.uniforms.pageDepth.value=this.sceneDepth;
    this.uniforms.pageColor.value.copy(this.scene.background);
    super.render(renderer,writeBuffer,readBuffer);
  }
}

export function attachPageDepth(composer,renderPass,output){
  for(const target of [composer.renderTarget1,composer.renderTarget2]){
    target.depthTexture=new THREE.DepthTexture(target.width,target.height,THREE.UnsignedIntType);
  }
  const renderScene=renderPass.render.bind(renderPass);
  renderPass.render=(renderer,writeBuffer,readBuffer,...rest)=>{
    renderScene(renderer,writeBuffer,readBuffer,...rest);
    output.sceneDepth=readBuffer.depthTexture;
  };
}
