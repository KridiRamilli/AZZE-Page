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
    
function emblemLight(parent, pixelRatio) {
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
      .replace('#include <common>', '#include <common>\nattribute float middleStroke;\nvarying float vMiddleStroke;\nvarying vec3 glyphPosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nglyphPosition=position;\nvMiddleStroke=middleStroke;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `
        #include <common>
        varying float vMiddleStroke;
        varying vec3 glyphPosition;
        uniform float clock;
        ${logoPalette}

        vec2 glassReflection(vec2 p, vec2 center, vec2 axis, vec2 spread) {
          vec2 offset=p-center;
          vec2 ellipse=vec2(dot(offset,axis),dot(offset,vec2(-axis.y,axis.x)))/spread;
          vec2 distanceSquared=ellipse*ellipse;
          return exp(-vec2(dot(distanceSquared,vec2(1.)),dot(distanceSquared,vec2(2.8,3.9))));
        }
      `)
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
        float grazing=1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);
        float uplift=exp(-p.y*4.1);
        float sideDepth=1.-smoothstep(.04,.24,glyphPosition.z);
        outgoingLight*=mix(vec3(1.),ink,.31)*(1.-sideDepth*.13);
        vec3 footLight=mix(ink,vec3(.71,.95,1.),.13);
        float broadReflection=exp(-pow((p.y+.34*p.x-.91)*6.5,2.));
        float lowerReflection=exp(-pow((p.y-.12*p.x-.12)*14.,2.));
        outgoingLight+=footLight*uplift*.91;
        outgoingLight+=mix(ink,vec3(.60,.83,1.),.28)*centerGlow*exp(-p.y*2.1)*.42;
        outgoingLight+=vec3(.74,.85,1.)*(broadReflection*.34+lowerReflection*.18);
        float edgeRoll=pow(grazing,.8);
        float edgeLight=edgeRoll*(.65+.35*uplift);
        outgoingLight+=mix(ink,vec3(.88,.98,1.),.82)*edgeLight*1.55*(1.-.30*vMiddleStroke);
        float crownX=(p.x-.5)*6.4;
        float crown=smoothstep(.76,1.015,p.y)*exp(-crownX*crownX);
        vec3 crownLight=mix(vec3(.96,.76,1.),vec3(.74,.98,1.),smoothstep(.39,.61,p.x));
        outgoingLight+=crownLight*crown*(.35+1.14*edgeRoll);
        float ribbonX=(p.x-.45-.13*sin(p.y*4.5))*6.;
        float ribbonLight=exp(-ribbonX*ribbonX);
        vec3 lilacFill=vec3(.43,.24,1.);
        outgoingLight+=vMiddleStroke*lilacFill*(.14+.22*ribbonLight+.20*uplift+.10*broadReflection);
        diffuseColor.a=clamp(.68+.26*edgeRoll+.05*broadReflection+.035*vMiddleStroke,0.,.96);
        #include <opaque_fragment>
      `)
      .replace('#include <tonemapping_fragment>', `
        #include <tonemapping_fragment>
        // Each reflection follows a short stretch of the front bevel.
        if (vMiddleStroke>.5) {
          vec2 crownSpot=glassReflection(p,vec2(.447,.941),vec2(.47,.88),vec2(.096,.040));
          vec2 tipSpot=glassReflection(p,vec2(.402,.514),vec2(.46,.89),vec2(.082,.036));
          vec2 diagonalSpot=glassReflection(p,vec2(.434,.326),vec2(.43,.90),vec2(.122,.044));
          vec2 footSpot=glassReflection(p,vec2(.659,-.017),vec2(.999,.04),vec2(.086,.040));
          vec2 roseReflection=max(tipSpot*.95,diagonalSpot);
          vec2 coolReflection=max(crownSpot,footSpot*.96);
          float frontGlass=smoothstep(.025,.19,glyphPosition.z);
          vec2 reflection=max(roseReflection,coolReflection)*frontGlass;
          float bevelSpecular=.58+.42*smoothstep(.035,.54,grazing);
          vec3 tint=mix(vec3(1.,.48,.86),vec3(.57,.67,1.),smoothstep(.43,.62,p.x));
          vec3 pearl=mix(tint,vec3(1.),.86);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,tint,reflection.x*.62);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,pearl,reflection.y*.95*bevelSpecular);
          gl_FragColor.a=mix(gl_FragColor.a,.97,reflection.x*.46);
        }
      `);
  };
  for (const [index, contour] of outline.contours.entries()) {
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
    const middleStroke = new Float32Array(geometry.attributes.position.count).fill(index === 1 ? 1 : 0);
    geometry.setAttribute('middleStroke', new THREE.BufferAttribute(middleStroke, 1));
    mesh(parent,geometry,material);

  }

  const crownHalo = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 haloUV;
      void main(){ haloUV=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
    `,
    fragmentShader: `
      varying vec2 haloUV;
      void main(){
        vec2 p=(haloUV-.5)*2.;
        float radius=length(p);
        float falloff=(1.-smoothstep(.1,1.,radius))*exp(-2.2*radius*radius);
        vec3 tint=mix(vec3(.77,.58,1.),vec3(.51,.80,1.),smoothstep(.1,.9,haloUV.x));
        gl_FragColor=vec4(tint,falloff*.31);
        #include <colorspace_fragment>
      }
    `,
  });
  const crownReflection = mesh(parent, new THREE.PlaneGeometry(1.33,.92), crownHalo, 0, logoBottom + logoHeight - .07, -.29);
  crownReflection.name = 'azze-crown-light';
  crownReflection.renderOrder = -1;

  return { clock, updateSparkles: createEmblemSparkles(parent, pixelRatio) };
}

function createEmblemSparkles(parent, pixelRatio) {
  // Centerlines in the same normalized coordinates as the glass emblem.
  // The light goes out at a stroke's endpoint and reappears on the next one.
  const strokes = [
    [[.073,.048],[.112,.128],[.168,.242],[.225,.362]],
    [[.328,.544],[.381,.651],[.436,.765],[.491,.875],[.513,.889],
      [.548,.838],[.597,.734],[.642,.632],[.646,.593]],
    [[.780,.372],[.824,.286],[.879,.176],[.939,.051]],
    [[.676,.055],[.566,.055],[.454,.050],[.353,.050]],
  ];
  const glassDepth = .313;
  const routes = strokes.map((stroke, index) => {
    const curve = new THREE.CatmullRomCurve3(stroke.map(point => new THREE.Vector3(...coordinates(point), glassDepth)));
    const outlinePoints = outline.contours[index === 3 ? 1 : index].map(coordinates);
    const edges = outlinePoints.map(([x, y], i) => {
      const [nextX, nextY] = outlinePoints[(i + 1) % outlinePoints.length];
      return { x, y, dx: nextX - x, dy: nextY - y };
    });
    return { curve, length: curve.getLength(), edges };
  });
  const circuitLength = routes.reduce((sum, route) => sum + route.length, 0);
  const cycleSeconds = 12;
  const sparkleSpan = 1.26;
  // The three lanes share the route and speed. Uneven spacing, cross-track
  // offsets, and sizes soften the lanes into one group of moving glints.
  const glints = [
    [0,-.01,1.04],[.024,.016,.72],[.059,-.023,1.12],[.081,.01,.83],
    [.115,-.017,.93],[.148,.023,.68],[.178,.004,1.07],
    [.207,-.019,.83],[.243,.014,1.11],[.284,.008,.75],[.326,-.021,.96],
    [.012,-.089,.78],[.044,-.110,.98],[.063,-.061,.68],
    [.101,-.116,1.06],[.149,-.073,.77],[.173,-.103,.89],
    [.206,-.073,.91],[.252,-.115,.74],[.279,-.087,1.05],[.331,-.106,.83],
    [.008,.077,.69],[.033,.111,1.03],[.073,.067,.82],
    [.096,.119,.73],[.137,.080,1.09],[.184,.101,.87],
    [.223,.066,.76],[.259,.113,1.09],[.297,.079,.82],[.339,.104,.97],
  ];
  const positions = new THREE.Float32BufferAttribute(new Float32Array(glints.length * 3), 3);
  const headings = new THREE.Float32BufferAttribute(new Float32Array(glints.length * 3), 3);
  const intensities = new THREE.Float32BufferAttribute(new Float32Array(glints.length), 1);
  positions.setUsage(THREE.DynamicDrawUsage);
  headings.setUsage(THREE.DynamicDrawUsage);
  intensities.setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', positions);
  geometry.setAttribute('heading', headings);
  geometry.setAttribute('intensity', intensities);
  geometry.setAttribute('glintSize', new THREE.Float32BufferAttribute(glints.map(([, , size]) => size), 1));

  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { pixelRatio: { value: pixelRatio } },
    vertexShader: `
      uniform float pixelRatio;
      attribute float intensity, glintSize;
      attribute vec3 heading;
      varying float light;
      varying vec3 tint;
      varying vec2 direction;
      void main() {
        light=intensity;
        float x=position.x/3.57+.5;
        tint=mix(vec3(1.,.65,.88),vec3(.74,.64,1.),smoothstep(.16,.51,x));
        tint=mix(tint,vec3(.56,.92,1.),smoothstep(.57,.91,x));
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        vec2 screenHeading=(modelViewMatrix*vec4(heading,0.)).xy;
        direction=normalize(vec2(screenHeading.x,-screenHeading.y)+vec2(.00001,0.));
        gl_PointSize=clamp((106.+25.*intensity)*glintSize/max(.5,-p.z),4.5,16.)*pixelRatio;
      }
    `,
    fragmentShader: `
      varying float light;
      varying vec3 tint;
      varying vec2 direction;
      void main() {
        vec2 p=(gl_PointCoord-.5)*2.;
        float radius=length(p);
        float along=dot(p,direction);
        float across=dot(p,vec2(-direction.y,direction.x));
        float center=1.-smoothstep(.07,.24,radius);
        float ray=(1.-smoothstep(.025,.11,min(abs(along),abs(across))))
          *(1.-smoothstep(.11,.79,radius));
        float tail=(1.-smoothstep(.018,.12,abs(across)))
          *smoothstep(-.98,-.17,along)*(1.-smoothstep(-.08,.12,along));
        float glow=exp(-5.4*dot(p,p))*(1.-smoothstep(.58,1.,radius));
        float opacity=min(1.,center*.91+ray*.56+tail*.53+glow*.37)*light;
        gl_FragColor=vec4(mix(tint,vec3(1.),center),opacity);
        #include <colorspace_fragment>
      }
    `,
  });
  const sparkles = new THREE.Points(geometry, material);
  sparkles.name = 'azze-sparkle-circuit';
  sparkles.renderOrder = 4;
  sparkles.frustumCulled = false;
  parent.add(sparkles);

  const point = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  function fitLane(edges, normalX, normalY, lateral) {
    const side = Math.sign(lateral);
    let width = Math.abs(lateral);
    for (const { x, y, dx, dy } of edges) {
      const determinant = normalX * dy - normalY * dx;
      if (Math.abs(determinant) < 1e-6) continue;
      const originX = x - point.x;
      const originY = y - point.y;
      const edgeProgress = (originX * normalY - originY * normalX) / determinant;
      if (edgeProgress < 0 || edgeProgress > 1) continue;
      const distance = side * (originX * dy - originY * dx) / determinant;
      if (distance > 0) width = Math.min(width, Math.max(0, distance - .027));
    }
    return side * width;
  }
  function update(time) {
    const phase = (time % cycleSeconds) / cycleSeconds;
    for (let i = 0; i < glints.length; i++) {
      const [offset, lateral] = glints[i];
      let distance = ((phase + offset * sparkleSpan) % 1) * circuitLength;
      let strokeIndex = 0;
      while (strokeIndex < routes.length - 1 && distance >= routes[strokeIndex].length) {
        distance -= routes[strokeIndex++].length;
      }
      const { curve, length, edges } = routes[strokeIndex];
      const progress = THREE.MathUtils.clamp(distance / length, 0, 1);
      curve.getPointAt(progress, point);
      curve.getTangentAt(progress, tangent);
      const lane = fitLane(edges, -tangent.y, tangent.x, lateral);
      positions.setXYZ(i, point.x - tangent.y * lane, point.y + tangent.x * lane, point.z);
      headings.setXYZ(i, tangent.x, tangent.y, tangent.z);
      const edge = Math.min(distance, length - distance);
      const fade = THREE.MathUtils.smoothstep(edge, 0, .17);
      const shimmer = .91 + .09 * Math.sin(time * 1.8 + i * 2.1);
      intensities.setX(i, fade * shimmer);
    }
    positions.needsUpdate = true;
    headings.needsUpdate = true;
    intensities.needsUpdate = true;
  }
  update(0);
  return update;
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

function passage(parent, pixelRatio) {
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
  cloud.frustumCulled = false;
  cloud.renderOrder = 2;
  parent.add(cloud);
  return { cloud, ...material.uniforms };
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
  const hologram = emblemLight(scene, pixelRatio);
  projectionLight(scene);
  const innerFlow = passage(scene, pixelRatio);
  const camera = new THREE.PerspectiveCamera(34, 1, .025, 110);
  const initial = new THREE.Vector3();
  const stillAim = new THREE.Vector3();
  const minimum = new THREE.Vector3();
  const enter = new THREE.Vector3();
  const aim = new THREE.Vector3();

  function resize(width, height, renderHeight = height) {
    if (!width || !height) return;
    camera.aspect = width / height;
    if (renderHeight === height) camera.clearViewOffset();
    // Extend the render below the original frame as mobile toolbars retract.
    else camera.setViewOffset(width, height, 0, 0, width, renderHeight);
    descent.resize(camera.aspect, width);
    descent.getMinimumPosition(minimum);
    enter.copy(minimum);
    enter.y += .34;
    enter.z += 1.22;
    innerFlow.cloud.position.copy(minimum);
    const span = Math.max(6.55, 5.17 / (camera.aspect * .89));
    const focus = 1.53 + (span - 6.55) * .115;
    const distance = span / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    initial.set(0, focus + distance * .075, distance);
    stillAim.set(0, focus, 0);
    renderer.setSize(width, renderHeight, false);
  }

  function render(progress, time) {
    const toward = THREE.MathUtils.smoothstep(progress, 0, .57);
    const through = THREE.MathUtils.smoothstep(progress, .57, 1);
    if (through > 0) {
      camera.position.copy(minimum);
      camera.position.y = THREE.MathUtils.lerp(enter.y, minimum.y, through);
      camera.position.z = THREE.MathUtils.lerp(enter.z, minimum.z - 12.2, through);
    } else {
      camera.position.copy(initial).lerp(enter, toward);
    }
    aim.copy(stillAim).lerp(minimum, THREE.MathUtils.smoothstep(progress, 0, .40));
    // Look past the marker once the camera begins to enter it.
    aim.z -= 24 * through;
    camera.lookAt(aim);
    hologram.clock.value = time;
    hologram.updateSparkles(time);
    descent.update(time);
    innerFlow.clock.value = time;
    innerFlow.strength.value = THREE.MathUtils.smoothstep(progress, .57, .83);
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

