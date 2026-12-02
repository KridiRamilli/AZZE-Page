import * as THREE from 'three';
import { createGradientDescent } from './gradient-descent.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import outline from './assets/azze-brand-outline.json';
import maskUrl from './brand/logoicon.svg?url';
import wordmarkUrl from './brand/logo.svg?url';

const logoWidth = 3.57;
const logoHeight = logoWidth / outline.aspect;
const logoBottom = .51;
const baseRadius = 2.57;
const coordinates = ([x, y]) => [(x - .5) * logoWidth, logoBottom + y * logoHeight];
const logoPalette = `
  vec3 logoTint(vec2 p) {
    vec3 rose = vec3(.98,.035,.55);
    vec3 lilac = vec3(.22,.035,.91);
    vec3 cyan = vec3(.015,.64,.98);
    vec3 tint = mix(rose, lilac, smoothstep(.02,.51,p.x+.12*p.y));
    return mix(tint, cyan, smoothstep(.57,.96,p.x));
  }
`;

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

function pearl(color, metalness, roughness) {
  return new THREE.MeshPhysicalMaterial({
    color, metalness, roughness, clearcoat: .65, clearcoatRoughness: .22,
  });
}

function wordmark(parent, texture) {
  const width = .85;
  const height = width * 127 / 502;
  const geometry = new THREE.PlaneGeometry(width, height, 32, 1);
  const vertices = geometry.attributes.position;
  for (let index = 0; index < vertices.count; index++) {
    const x = vertices.getX(index);
    vertices.setZ(index, Math.sqrt(baseRadius ** 2 - x ** 2) + .019);
  }
  geometry.computeVertexNormals();
  const material = new THREE.MeshBasicMaterial({
    map: texture, transparent: true, depthWrite: false, toneMapped: false, alphaTest: .03,
  });
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.rgb = vec3(0.95, 0.94, 1.0);');
  };
  const mark = mesh(parent, geometry, material, 0, .254, 0);
  mark.renderOrder = 3;
}

function stand(parent, logo) {
  const shell = pearl('#cfc3e3', .78, .24);
  shell.onBeforeCompile = shader => {
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 shellPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nshellPosition=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 shellPosition;')
      .replace('#include <opaque_fragment>',`
        float x=shellPosition.x;
        float softbox=exp(-pow((x+1.85)*4.0,2.))*.58+exp(-pow((x-2.25)*6.0,2.))*.36;
        vec3 reflected=mix(vec3(.94,.57,.87),vec3(.56,.84,1.),smoothstep(-2.,2.,x));
        outgoingLight+=reflected*(.08+softbox);
        #include <opaque_fragment>
      `);
  };
  const top = pearl('#d9cef2', .56, .23);
  const edge = pearl('#eadff5', .53, .17);
  const lathe = points => new THREE.LatheGeometry(points.map(([x,y]) => new THREE.Vector2(x,y)), 176);
  mesh(parent, lathe([[0,.021],[2.35,.021],[2.43,.033],[2.51,.062],[2.56,.112],
    [baseRadius,.157],[baseRadius,.385],[2.555,.433],[2.52,.474],[2.46,.493]]), shell);
  mesh(parent, lathe([[2.46,.493],[2.35,.505],[0,.505]]), top);
  mesh(parent, lathe([[2.535,.111],[2.555,.12],[2.56,.132],[2.567,.136]]), edge);
  mesh(parent, lathe([[2.49,.483],[2.48,.493],[2.44,.501],[2.39,.504]]), edge);

  // The light ring and front indicators sit on the model's curved surface.
  const lightRing = new THREE.MeshBasicMaterial({ color: '#fff1fc', toneMapped: false });
  mesh(parent, new THREE.TorusGeometry(2.23, .013, 12, 176), lightRing, 0, .514)
    .rotation.x = -Math.PI / 2;
  const colors = ['#fcadf7', '#91efff'];
  for (let lane = 0; lane < colors.length; lane++) {
    const material = new THREE.MeshBasicMaterial({ color: colors[lane], toneMapped: false });
    const halo = new THREE.MeshBasicMaterial({
      color: colors[lane], transparent: true, opacity: .35, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false,
    });
    const arc = new THREE.TorusGeometry(2.23, .031, 8, 100, Math.PI);
    const glow = mesh(parent, arc, halo, 0, .515);
    glow.rotation.set(-Math.PI / 2, 0, lane * Math.PI - Math.PI / 2);
    const led = new RoundedBoxGeometry(.017, .149, .018, 4, .008);
    const ledGlow = new RoundedBoxGeometry(.028, .173, .014, 4, .006);
    for (let i = 0; i < 9; i++) {
      const x = (lane ? 1 : -1) * (.798 + i * .097);
      const z = Math.sqrt((baseRadius + .008) ** 2 - x ** 2);
      const normal = Math.atan2(x,z);
      mesh(parent, ledGlow, halo, x, .224, z + .011).rotation.y = normal;
      mesh(parent, led, material, x, .224, z + .024).rotation.y = normal;
    }
  }
  wordmark(parent, logo);
}

function contactShadow(parent) {
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: [
      'varying vec2 vGroundUv;', 'void main() {',
      'vGroundUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);', '}',
    ].join('\n'),
    fragmentShader: [
      'varying vec2 vGroundUv;',
      'float lightAt(vec2 p, vec2 c, vec2 spread) { vec2 d=(p-c)/spread; return exp(-dot(d,d)*1.45); }',
      'void main() {',
      'float contact = lightAt(vGroundUv, vec2(.48,.57), vec2(.32,.24));',
      'float pink = lightAt(vGroundUv, vec2(.29,.28), vec2(.13,.23));',
      'float blue = lightAt(vGroundUv, vec2(.70,.28), vec2(.14,.24));',
      'float border = smoothstep(0.0,.19,vGroundUv.x)*smoothstep(0.0,.19,1.0-vGroundUv.x)',
      '*smoothstep(0.0,.21,vGroundUv.y)*smoothstep(0.0,.21,1.0-vGroundUv.y);',
      'vec3 tint = mix(vec3(.33,.26,.53), vec3(.84,.31,.73), pink*.69);',
      'tint = mix(tint, vec3(.28,.72,.91), blue*.70);',
      'gl_FragColor=vec4(tint, (contact*.40 + pink*.27 + blue*.26)*border);',
      '#include <colorspace_fragment>',
      '}',
    ].join('\n'),
  });
  const shadow = mesh(parent, new THREE.PlaneGeometry(8.2, 6.0), material, -.31, .007, .57);
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = -4;
}

function reflectPedestal(scene,pedestal) {
  const reflection=pedestal.clone(true);
  reflection.scale.y=-.85;
  reflection.position.y=-.025;
  reflection.traverse(part=>{
    if(!part.isMesh) return;
    if(part.geometry.type==='TorusGeometry') part.visible=false;
    const originalCompile=part.material.onBeforeCompile;
    part.material=part.material.clone();
    part.material.transparent=true;
    part.material.depthWrite=false;
    part.material.onBeforeCompile=shader=>{
      originalCompile.call(part.material,shader);
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nvarying float reflectionDepth;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nreflectionDepth=position.y;');
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>','#include <common>\nvarying float reflectionDepth;')
        .replace('#include <opaque_fragment>',`
          diffuseColor.a*=.13*exp(-reflectionDepth*5.0);
          #include <opaque_fragment>
        `);
    };
    part.renderOrder=-2;
  });
  scene.add(reflection);
}

function floorReflection(parent) {
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec2 reflectionUv;
      void main(){reflectionUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 reflectionUv;
      void main(){
        vec2 p=reflectionUv;
        float fade=pow(p.y,2.)*(1.-smoothstep(.91,1.,p.y));
        float left=exp(-pow((p.x-.29)*8.,2.));
        float right=exp(-pow((p.x-.71)*8.,2.));
        float bars=pow(.5+.5*cos(p.x*260.),10.);
        vec3 color=mix(vec3(.96,.49,.94),vec3(.46,.85,1.),smoothstep(.3,.7,p.x));
        float alpha=(left+right)*fade*(.20+.16*bars);
        gl_FragColor=vec4(color,alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  const reflection=mesh(parent,new THREE.PlaneGeometry(5.9,2.9),material,0,.012,3.15);
  reflection.rotation.x=-Math.PI/2;
}
    
function emblemLight(parent) {
  const clock = { value: 0 };
  const material = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', metalness: 0, roughness: .13, ior: 1.46,
    clearcoat: 1, clearcoatRoughness: .19, iridescence: .17,
    specularIntensity: 1.25, envMapIntensity: 1.15,
    transparent: true, opacity: .7, side: THREE.FrontSide,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.clock = clock;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 glyphPosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nglyphPosition=position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 glyphPosition;\nuniform float clock;\n' + logoPalette)
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 p=vec2(glyphPosition.x/3.57+.5,(glyphPosition.y-.51)/3.105);
        vec3 ink=logoTint(p);
        float centerGlow=exp(-pow((p.x-.53)*5.8,2.));
        ink=mix(ink,vec3(.29,.24,.95),centerGlow*.18);
        float innerTint=exp(-pow((p.y-.48)*2.4,2.));
        ink*=mix(vec3(1.),vec3(.76,.65,.94),innerTint*.44);
        diffuseColor.rgb*=ink;
      `)
      .replace('#include <opaque_fragment>', `
        float rim=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.);
        float uplift=exp(-p.y*4.1);
        float sideDepth=1.-smoothstep(.04,.24,glyphPosition.z);
        outgoingLight*=mix(vec3(1.),ink,.31)*(1.-sideDepth*.13);
        vec3 footLight=mix(ink,vec3(.71,.95,1.),.13);
        float broadReflection=exp(-pow((p.y+.34*p.x-.91)*6.5,2.));
        float lowerReflection=exp(-pow((p.y-.12*p.x-.12)*14.,2.));
        outgoingLight+=footLight*uplift*.91;
        outgoingLight+=mix(ink,vec3(.60,.83,1.),.28)*centerGlow*exp(-p.y*2.1)*.42;
        outgoingLight+=vec3(.74,.85,1.)*(broadReflection*.34+lowerReflection*.18);
        float edgeRoll=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),.8);
        float edgeLight=edgeRoll*(.65+.35*uplift);
        outgoingLight+=mix(ink,vec3(.88,.98,1.),.82)*edgeLight*1.55;
        diffuseColor.a=clamp(.68+.26*edgeRoll+.05*broadReflection,0.,.96);
        #include <opaque_fragment>
      `);
  };
  for (const contour of outline.contours) {
    const corners=contour.map(point=>new THREE.Vector2(...coordinates(point)));
    const shape=new THREE.Shape();
    corners.forEach((corner,index)=>{
      const previous=corners[(index+corners.length-1)%corners.length];
      const next=corners[(index+1)%corners.length];
      const toward=point=>corner.clone().lerp(point,Math.min(.32,.16/corner.distanceTo(point)));
      const start=toward(previous), end=toward(next);
      if(index===0) shape.moveTo(start.x,start.y);
      else shape.lineTo(start.x,start.y);
      shape.quadraticCurveTo(corner.x,corner.y,end.x,end.y);
    });
    shape.closePath();
    const raw=new THREE.ExtrudeGeometry(shape,{
      depth:.42,bevelEnabled:true,bevelSize:.11,bevelThickness:.15,
      bevelSegments:16,curveSegments:28,steps:1,
    });
    raw.deleteAttribute('normal');
    raw.deleteAttribute('uv');
    const geometry=mergeVertices(raw);
    raw.dispose();
    geometry.computeVertexNormals();
    geometry.translate(0,0,-.27);
    mesh(parent,geometry,material);

  }

  // Surface streams follow each stroke, with a slow travelling crest.
  const positions=[], seeds=[], cornersA=[], cornersB=[], cornersC=[];
  for(const contour of outline.contours) {
    const shape=new THREE.Shape(contour.map(point=>new THREE.Vector2(...coordinates(point))));
    const triangulated=new THREE.ShapeGeometry(shape,24);
    const vertices=triangulated.attributes.position;
    const index=triangulated.index;
    for(let i=0;i<index.count;i+=3) {
      const a=new THREE.Vector3().fromBufferAttribute(vertices,index.getX(i));
      const b=new THREE.Vector3().fromBufferAttribute(vertices,index.getX(i+1));
      const c=new THREE.Vector3().fromBufferAttribute(vertices,index.getX(i+2));
      const area=b.clone().sub(a).cross(c.clone().sub(a)).length()*.5;
      for(let n=0;n<Math.ceil(area*1300);n++) {
        const r=Math.sqrt((n*.61803398875+.21)%1), t=(n*.41421356237+.37)%1;
        const point=a.clone().multiplyScalar(1-r).addScaledVector(b,r*(1-t)).addScaledVector(c,r*t);
        positions.push(point.x,point.y,.272);
        seeds.push(r,t);
        cornersA.push(a.x,a.y);
        cornersB.push(b.x,b.y);
        cornersC.push(c.x,c.y);
      }
    }
    triangulated.dispose();
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('seed',new THREE.Float32BufferAttribute(seeds,2));
  geometry.setAttribute('cornerA',new THREE.Float32BufferAttribute(cornersA,2));
  geometry.setAttribute('cornerB',new THREE.Float32BufferAttribute(cornersB,2));
  geometry.setAttribute('cornerC',new THREE.Float32BufferAttribute(cornersC,2));
  const particles=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{clock},
    vertexShader:`
      uniform float clock;
      attribute vec2 seed;
      attribute vec2 cornerA,cornerB,cornerC;
      varying float light;
      void main(){
        float phase=position.x*2.2-clock*.34;
        float r=clamp(seed.x+.07*sin(phase+seed.y*2.),.015,.985);
        float t=clamp(seed.y+.08*cos(phase+.6+seed.x*2.),.015,.985);
        vec2 xy=cornerA*(1.-r)+cornerB*r*(1.-t)+cornerC*r*t;
        float u=xy.x/3.57+.5;
        float crest=.94+.92*sin(u*3.14159)+.14*sin(u*7.-clock*.34);
        float band=(xy.y-crest)/(.24+.29*sin(u*3.14159));
        float stream=.68+.32*cos(xy.y*5.0-u*7.0-clock*.34);
        light=exp(-band*band*1.15)*stream;
        vec3 p=vec3(xy,.313+.009*sin(phase));
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((27.+9.*light)/max(.5,-v.z),1.5,8.);
      }
    `,
    fragmentShader:`
      varying float light;
      void main(){
        float d=length(gl_PointCoord-.5);
        float alpha=(1.-smoothstep(.1,.48,d))*(.10+.90*light);
        gl_FragColor=vec4(.94,.97,1.,alpha);
      }
    `,
  });
  const points=new THREE.Points(geometry,particles);
  points.renderOrder=4;
  parent.add(points);
  return {clock};
}

function projectionLight(parent) {
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: `
      varying vec2 beamUv;
      void main() {
        beamUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec2 beamUv;
      ${logoPalette}
      void main() {
        vec2 p=beamUv;
        float width=mix(.31,.49,p.y);
        float side=1.-smoothstep(width*.55,width,abs(p.x-.5));
        float fade=pow(1.-p.y,2.4);
        float shaft=.72+.28*pow(.5+.5*cos((p.x-.5)/(width+.01)*29.),8.);
        vec3 tint=mix(logoTint(vec2(p.x,.1)),vec3(.94,.88,1.),.3);
        gl_FragColor=vec4(tint,side*fade*shaft*.28);
        #include <colorspace_fragment>
      }
    `,
  });
  mesh(parent,new THREE.PlaneGeometry(4.45,3.45),material,0,2.23,-.18).renderOrder=0;
  for (const [x,color] of [[-1.15,'#e993ff'],[1.15,'#79eaff']]) {
    const light=new THREE.PointLight(color,3.2,4.8,2);
    light.position.set(x,.67,.48);
    parent.add(light);
  }
}

function passage(parent, x, y, pixelRatio) {
  const count = 1650;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const seeds = [];
  const sequence = i => (Math.sin(i * 19.831 + 9.4) * 42805.867) % 1;
  for (let i = 0; i < count; i++) {
    seeds.push(Math.abs(sequence(i)), Math.abs(sequence(i + 213)), Math.abs(sequence(i + 639)));
  }
  geometry.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { clock: { value: 0 }, strength: { value: 0 }, density: { value: pixelRatio } },
    vertexShader: [
      'uniform float clock,density;',
      'attribute vec3 seed;',
      'varying float kind, fade;',
      'void main(){',
      'float t=fract(seed.x-clock*(.051+seed.z*.027));',
      'float z=-.40-t*41.0;',
      'float angle=seed.y*6.283185+z*.27+(seed.z-.5)*.62;',
      'float r=.30+pow(seed.z,.7)*1.63;',
      'vec3 p=vec3(cos(angle)*r*1.19+.17*sin(z*.29),sin(angle)*r+.10*cos(z*.33),z);',
      'vec4 v=modelViewMatrix*vec4(p,1.0);',
      'gl_Position=projectionMatrix*v;',
      'gl_PointSize=clamp(37.0/max(.20,-v.z),1.0,13.0)*density;',
      'fade=smoothstep(0.0,.085,t)*(1.0-smoothstep(.77,1.0,t));',
      'kind=seed.y;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform float strength;',
      'varying float kind, fade;',
      'void main(){',
      'float d=length(gl_PointCoord-.5);',
      'float a=(1.0-smoothstep(.06,.5,d))*fade*strength;',
      'vec3 glow=mix(vec3(.75,.36,.94),vec3(.35,.86,1.0),kind);',
      'gl_FragColor=vec4(mix(glow,vec3(.98,.97,1.),1.0-smoothstep(.08,.25,d)),a);',
      '#include <colorspace_fragment>',
      '}',
    ].join('\n'),
  });
  const cloud = new THREE.Points(geometry, material);
  cloud.position.set(x, y, 0);
  cloud.frustumCulled = false;
  cloud.renderOrder = 2;
  parent.add(cloud);
  return material.uniforms;
}

export async function createEmblemScene(host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'emblem-canvas';
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!context) return null;

  const loader = new THREE.TextureLoader();
  const [silhouette, wordmarkTexture] = await Promise.all([loader.loadAsync(maskUrl), loader.loadAsync(wordmarkUrl)]);
  wordmarkTexture.colorSpace = THREE.SRGBColorSpace;
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  const pixelRatio = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearAlpha(0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = .96;

  const scene = new THREE.Scene();
  const studio = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio, .05, .1, 100, { size: 128 });
  pmrem.dispose();
  studio.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = .78;

  const key = new THREE.DirectionalLight('#fff3f8', 1.56);
  key.position.set(6, 9, 6);
  const fill = new THREE.DirectionalLight('#b5dfff', .87);
  fill.position.set(-4, 5, 8);
  const rim = new THREE.DirectionalLight('#edb9ff', .71);
  rim.position.set(-2, 8, -6);
  scene.add(key, fill, rim, new THREE.HemisphereLight('#f6ebff', '#b7a6e1', 1.17));

  const hiddenStand = new THREE.Group();
  hiddenStand.visible = false;
  scene.add(hiddenStand);
  contactShadow(hiddenStand);
  floorReflection(hiddenStand);
  const pedestal=new THREE.Group();
  stand(pedestal, wordmarkTexture);
  hiddenStand.add(pedestal);
  reflectPedestal(hiddenStand,pedestal);
  const descent = createGradientDescent(scene);
  const hologram = emblemLight(scene, silhouette);
  projectionLight(scene);
  const [entranceX, entranceY] = coordinates(outline.opening);
  const innerFlow = passage(scene, entranceX, entranceY, pixelRatio);
  const camera = new THREE.PerspectiveCamera(34, 1, .025, 110);
  const initial = new THREE.Vector3();
  const stillAim = new THREE.Vector3();
  const enter = new THREE.Vector3(entranceX, entranceY, .88);
  const farAim = new THREE.Vector3(entranceX, entranceY, -24);
  const aim = new THREE.Vector3();

  function resize(width, height) {
    if (!width || !height) return;
    camera.aspect = width / height;
    descent.resize(camera.aspect);
    const span = Math.max(6.55, 5.17 / (camera.aspect * .89));
    const focus = 1.53 + (span - 6.55) * .115;
    const distance = span / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    initial.set(0, focus + distance * .075, distance);
    stillAim.set(0, focus, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function render(progress, time) {
    const toward = THREE.MathUtils.smoothstep(progress, 0, .57);
    const through = THREE.MathUtils.smoothstep(progress, .57, 1);
    if (through > 0) {
      camera.position.copy(enter);
      camera.position.z = THREE.MathUtils.lerp(enter.z, -12.2, through);
    } else {
      camera.position.copy(initial).lerp(enter, toward);
    }
    aim.copy(stillAim).lerp(farAim, toward);
    camera.lookAt(aim);
    hologram.clock.value = time;
    descent.update(time);
    innerFlow.clock.value = time;
    innerFlow.strength.value = THREE.MathUtils.smoothstep(progress, .38, .83);
    renderer.render(scene, camera);
  }

  function dispose() {
    descent.dispose();
    scene.traverse(object => {
      object.geometry?.dispose();
      object.material?.dispose();
    });
    silhouette.dispose();
    wordmarkTexture.dispose();
    environment.dispose();
    renderer.dispose();
    canvas.remove();
  }
  host.append(canvas);
  return { canvas, resize, render, dispose };
}

