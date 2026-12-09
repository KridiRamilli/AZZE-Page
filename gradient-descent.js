import * as THREE from 'three';
import { createDescentMotion, descentNodeRadius } from './gradient-descent-motion.js';

// Modelling calibration only: the existing hero camera is never modified.
const halfFov = THREE.MathUtils.degToRad(17);
const distance = 6.55 / (2 * Math.tan(halfFov));
const pitch = Math.atan(.075);
const eyeY = 1.53 + distance * .075;
const referenceAspect = 1672 / 941;
const width = .372;

// Independently traced cross-sections, not translated copies of one parabola.
const profiles = [
  [[165,510],[250,475],[393,515],[575,539],[716,519],[817,518],[990,481],[1090,492],[1154,510]],
  [[170,529],[245,524],[390,586],[595,613],[805,573],[985,494],[1098,497],[1154,512]],
  [[170,554],[245,548],[400,623],[615,649],[815,613],[992,506],[1098,500],[1154,514]],
  [[175,583],[290,612],[445,651],[639,662],[815,636],[1005,532],[1098,504],[1154,517]],
];

function interpolate(points, x) {
  let i = 0;
  while (i < points.length - 2 && x > points[i + 1][0]) i++;
  const a = points[i], b = points[i + 1];
  const before = points[Math.max(0, i - 1)], after = points[Math.min(points.length - 1, i + 2)];
  const span = b[0] - a[0], t = THREE.MathUtils.clamp((x - a[0]) / span, 0, 1);
  const m0 = (b[1] - before[1]) / (b[0] - before[0]);
  const m1 = (after[1] - a[1]) / (after[0] - a[0]);
  return (2*t*t*t-3*t*t+1)*a[1] + (t*t*t-2*t*t+t)*span*m0
    + (-2*t*t*t+3*t*t)*b[1] + (t*t*t-t*t)*span*m1;
}

function fromReference(x, y, z) {
  const ndcY = 1 - 2*y/720;
  const worldY = eyeY + (Math.sin(pitch)-ndcY*Math.tan(halfFov)*Math.cos(pitch))
    * (z-distance)/(Math.cos(pitch)+ndcY*Math.tan(halfFov)*Math.sin(pitch));
  const viewDepth = -Math.sin(pitch)*(worldY-eyeY)-Math.cos(pitch)*(z-distance);
  return new THREE.Vector3((2*x/1280-1)*Math.tan(halfFov)*referenceAspect*viewDepth,worldY,z);
}

function referenceX(u) {
  return (.5 + width * u + .033 * Math.max(0, u) ** 4) * 1280;
}

function referenceY(u, v) {
  const x = referenceX(u);
  return interpolate(profiles.map((profile,i)=>[i/3,interpolate(profile,x)]),v);
}

const minimumU = (639/1280-.5)/width;
function findV(fn, target) {
  let lo=0, hi=1;
  for(let i=0;i<28;i++) { const mid=(lo+hi)/2; if(fn(mid)<target)lo=mid;else hi=mid; }
  return (lo+hi)/2;
}
const minimumV = findV(v=>referenceY(minimumU,v),647);
const rawSurface = (u,v) => fromReference(referenceX(u),referenceY(u,v),-1.3+2.35*v);
const minimumHeight = rawSurface(minimumU, minimumV).y;
const slopeU = (rawSurface(minimumU+.0001,minimumV).y-rawSurface(minimumU-.0001,minimumV).y)/.0002;
const slopeV = (rawSurface(minimumU,minimumV+.0001).y-rawSurface(minimumU,minimumV-.0001).y)/.0002;

function surface(u,v) {
  const p=rawSurface(u,v), du=u-minimumU, dv=v-minimumV;
  // Locally flatten the marked optimum without moving its reference anchor.
  p.y -= (slopeU*du+slopeV*dv)*Math.exp(-((du/.24)**2)-((dv/.25)**2));
  p.y = Math.max(p.y, minimumHeight + .028 * (du*du + dv*dv));
  return p;
}
function normalAt(u,v) {
  const du=surface(u+.0005,v).sub(surface(u-.0005,v));
  const dv=surface(u,v+.0005).sub(surface(u,v-.0005));
  const n=du.cross(dv).normalize();
  return n.y<0?n.negate():n;
}
const onSurface=(u,v,lift=.003)=>surface(u,v).addScaledVector(normalAt(u,v),lift);

function projectedY(p) {
  const cy=Math.cos(pitch)*(p.y-eyeY)-Math.sin(pitch)*(p.z-distance);
  const depth=-Math.sin(pitch)*(p.y-eyeY)-Math.cos(pitch)*(p.z-distance);
  return (1-cy/(depth*Math.tan(halfFov)))*360;
}
const trajectory = [[0,250,477],[.15,336,502],[.29,403,551],[.45,473,590],[.60,534,616],[.75,580,633],[1,639,643]];
const pathKnots = trajectory.map(([t,x,y], index)=>{
  const u=(x/1280-.5)/width;
  const radius = index === 0 ? .004 : descentNodeRadius(index - 1);
  const v = index === trajectory.length - 1 ? minimumV
    : findV(depth=>projectedY(onSurface(u,depth,radius)),y);
  return [t,u,v];
});
const pathU = pathKnots.map(([t,u])=>[t,u]);
const pathV = pathKnots.map(([t,,v])=>[t,v]);
const pathUV = t => [interpolate(pathU, t), interpolate(pathV, t)];
const pathByU = Array.from({ length: 193 }, (_, i) => pathUV(i / 192));
const pathStartU = pathByU[0][0];
const sheetSeparation = [0, .018, .054, .090, .116];

export function createGradientDescent(parent) {
  const group=new THREE.Group(); group.name='gradient-descent'; parent.add(group);
  const plot = new THREE.Group();
  plot.name = 'descent-plot';
  group.add(plot);
  const textures=[];
  const clock={value:0};
  const closeUp={value:0};
  const layerRanges=[[0,1/3],[.17,2/3],[.48,.91],[.68,1]];

  function terrainGeometry(start,end,layer) {
    const nx=160, ny=24;
    const positions=[], uv=[], local=[], movement=[], pathOffsets=[], indices=[];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++) {
      const u=-1+2*i/nx, t=j/ny, v=start+(end-start)*t;
      const pathOffset = v - interpolate(pathByU, u);
      const left = THREE.MathUtils.smoothstep(u, -.99, -.80)
        * (1 - THREE.MathUtils.smoothstep(u, -.48, -.13));
      const underPath = THREE.MathUtils.smoothstep(pathOffset, .035, .16);
      const gap = sheetSeparation[layer] * left * underPath * (1 - THREE.MathUtils.smoothstep(v, .87, 1) * .48);
      const p = onSurface(u, v, layer * .0015 - gap);
      positions.push(p.x,p.y,p.z); uv.push(u,v); local.push(t);
      pathOffsets.push(pathOffset);
      const pathDistance = u >= pathStartU && u <= minimumU ? Math.abs(pathOffset) : 1;
      const minDistance=Math.hypot(u-minimumU,v-minimumV);
      movement.push(Math.sin(Math.PI*t)**2 * (1-u*u)**2
        * THREE.MathUtils.smoothstep(pathDistance,.025,.08)
        * THREE.MathUtils.smoothstep(minDistance,.04,.12));
      if(i<nx&&j<ny) {
        const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;
        indices.push(a,c,b,b,c,d);
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('terrainUV',new THREE.Float32BufferAttribute(uv,2));
    geometry.setAttribute('layerT',new THREE.Float32BufferAttribute(local,1));
    geometry.setAttribute('motionWeight',new THREE.Float32BufferAttribute(movement,1));
    geometry.setAttribute('pathOffset',new THREE.Float32BufferAttribute(pathOffsets,1));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    return geometry;
  }

  const vertexShader=`
    attribute vec2 terrainUV;
    attribute float layerT, motionWeight, pathOffset;
    uniform float clock, phase;
    varying vec2 q;
    varying float layerDepth, distanceToPath;
    varying vec3 viewNormal, viewPosition;
    void main(){
      q=terrainUV; layerDepth=layerT; distanceToPath=pathOffset;
      vec3 p=position+normal*(sin(clock*.22+q.x*1.7+phase)*.002*motionWeight);
      viewNormal=normalize(normalMatrix*normal);
      vec4 mv=modelViewMatrix*vec4(p,1.); viewPosition=-mv.xyz;
      gl_Position=projectionMatrix*mv;
    }`;
  const fragmentShader=`
    uniform float opacity, edgeStrength, minimumV, minimumU, pathStart, clock, closeUp;
    varying vec2 q;
    varying float layerDepth, distanceToPath;
    varying vec3 viewNormal, viewPosition;
    void main(){
      vec3 n=normalize(viewNormal),v=normalize(viewPosition);
      if(dot(n,v)<0.)n=-n;
      vec3 r=reflect(-v,n);
      float across=smoothstep(-.65,.7,q.x);
      vec3 tint=mix(vec3(.97,.29,.75),vec3(.08,.86,1.),across);
      float bank=smoothstep(.08,.8,abs(q.x));
      vec3 color=mix(vec3(.19,.115,.63),tint,.16+bank*.48);
      float interior=(1.-smoothstep(.17,.75,abs(q.x)))*smoothstep(.05,.38,q.y);
      color=mix(color,vec3(.08,.064,.68),interior*.88);
      color*=.84+.16*max(dot(n,normalize(vec3(-.3,.85,.45))),0.);
      float sheenL=1.-smoothstep(.008,.04,abs(r.y-.515));
      float sheenR=1.-smoothstep(.008,.04,abs(r.y+.42*r.x-.419));
      float sheen=mix(sheenL,sheenR,across)*(1.-smoothstep(.13,.26,abs(q.y-(.12+.65*(.78-abs(q.x))))));
      sheen*=smoothstep(.06,.18,q.y);
      color+=mix(vec3(1.,.8,.94),vec3(.7,.97,1.),across)*sheen*.16;
      // A tinted rolloff and a finer pearl highlight both follow each real edge.
      vec3 edgeTint=mix(vec3(1.,.44,.78),vec3(.24,.92,1.),across);
      vec3 edgePearl=mix(edgeTint,vec3(1.),.66);
      float edgeDistance=1.-layerDepth;
      float edge=1.-smoothstep(.003,.041,edgeDistance);
      float edgeColor=1.-smoothstep(.008,.16,edgeDistance);
      float edgeExposure=mix(.72,1.,bank);
      color=mix(color,edgeTint,edgeColor*edgeExposure*.30);
      color=mix(color,edgePearl,edge*edgeExposure*.65);

      // Warm reflected light rolls off each lower sheet on the left bank.
      float leftBank=smoothstep(-.99,-.77,q.x)*(1.-smoothstep(-.60,-.18,q.x));
      float lowerBank=leftBank*smoothstep(.16,.45,q.y);
      float lowerRoll=lowerBank*(1.-smoothstep(.025,.27,edgeDistance));
      float glint=.83+.17*sin(clock*.84+q.x*6.5-q.y*5.);
      float lowerLip=lowerBank*edge*glint;
      color=mix(color,vec3(.87,.37,.77),lowerRoll*.68);
      color=mix(color,vec3(1.,.78,.98),lowerLip*.89);

      // The crest light is long along the profile and narrow across it.
      float crestSpan=smoothstep(.30,.72,abs(q.x))*(1.-smoothstep(.82,.995,abs(q.x)));
      float crestDistance=abs(q.y-.023);
      float crest=crestSpan*(1.-smoothstep(.008,.162,crestDistance));
      float crestCore=crestSpan*(1.-smoothstep(.003,.027,crestDistance));
      vec3 crestTint=mix(vec3(1.,.42,.93),vec3(.30,1.,1.),across);
      color=mix(color,crestTint,crest*.78);
      color=mix(color,mix(crestTint,vec3(1.),.68),crestCore*.91);
      float cyanWash=crestSpan*smoothstep(.16,.62,q.x)*(1.-smoothstep(.04,.49,q.y));
      color=mix(color,vec3(.50,1.,1.),cyanWash*.80);
      float frontRoll=smoothstep(.59,.95,q.y)*(1.-smoothstep(.74,.995,abs(q.x)));
      vec3 frontTint=mix(vec3(.72,.48,1.),vec3(.57,.73,1.),across);
      color=mix(color,frontTint,frontRoll*.78);
      float rim=(1.-smoothstep(.006,.16,1.-q.y))*(1.-smoothstep(.43,.94,abs(q.x)));
      color=mix(color,mix(vec3(.81,.57,1.),vec3(.53,.91,1.),across),rim*.86);
      vec2 poolDistance=vec2((q.x-minimumU)/.245,(q.y-minimumV)/.20);
      float pool=exp(-dot(poolDistance,poolDistance));
      color=mix(color,vec3(.095,.95,1.),pool*.87);

      // The trajectory lights the glass itself, aligned with the contact points.
      float pathSpan=smoothstep(pathStart-.025,pathStart+.055,q.x)*(1.-smoothstep(-.18,minimumU,q.x));
      float pathBed=pathSpan*(1.-smoothstep(.013,.094,abs(distanceToPath-.007)));
      float pathLight=pathSpan*(1.-smoothstep(.004,.024,abs(distanceToPath)));
      color=mix(color,vec3(.39,.21,.77),pathBed*.49);
      color=mix(color,vec3(.93,.56,.89),pathLight*.64);
      float ends=1.-smoothstep(.9,1.,abs(q.x));
      float boundary=smoothstep(0.,.011,q.y)*(1.-smoothstep(.994,1.,q.y));
      float softFront=1.-smoothstep(.68,1.,q.y)*smoothstep(.35,.95,abs(q.x))*.7;
      float layerFade=edgeStrength==0.?1.:smoothstep(0.,.17,layerDepth);
      float sheetLight=edgeStrength*edgeExposure*(edge*.86+edgeColor*.31);
      float bankLight=lowerRoll*.085+lowerLip*.30;
      float contactLight=pathBed*.09+pathLight*(.14+.12*leftBank);
      float transmission=opacity+interior*.13+sheetLight+sheen*.025;
      float reflection=pool*.12+crest*.27+crestCore*.41+rim*.24+cyanWash*.21+frontRoll*.12;
      float a=(transmission+reflection+bankLight+contactLight)*ends*boundary*softFront*layerFade;
      gl_FragColor=vec4(color,a*mix(1.,.28,closeUp));
      #include <colorspace_fragment>
    }`;
  const addLayer=(start,end,index,opacity,edgeStrength)=>{
    const mesh=new THREE.Mesh(terrainGeometry(start,end,index),new THREE.ShaderMaterial({
      uniforms:{clock,closeUp,phase:{value:index*.83},opacity:{value:opacity},edgeStrength:{value:edgeStrength},minimumV:{value:minimumV},minimumU:{value:minimumU},pathStart:{value:pathStartU}},
      vertexShader,fragmentShader,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    }));
    mesh.name=index===0?'descent-base':`descent-layer-${index}`;
    mesh.renderOrder=index===0?-1:index*.15;
    plot.add(mesh);
  };
  addLayer(0,1,0,.17,0);
  layerRanges.forEach(([start,end],i)=>addLayer(start,end,i+1,.09+i*.014,[.14,.16,.18,.10][i]));

  function line(points,color,opacity=1,parent=plot) {
    const object=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false}));
    parent.add(object); return object;
  }
  for(const v of [0,1]) {
    const extent=v===1?.72:.96;
    line(Array.from({length:161},(_,i)=>onSurface(-extent+i*2*extent/160,v,.006)),
      v<.5?'#efd2ff':'#bbf7ff',v===1?.3:.19);
  }
  const glowCanvas=document.createElement('canvas'); glowCanvas.width=glowCanvas.height=128;
  const ctx=glowCanvas.getContext('2d');
  const glow=ctx.createRadialGradient(64,64,0,64,64,64);
  glow.addColorStop(0,'#ffffffff');glow.addColorStop(.15,'#ffffffd0');
  glow.addColorStop(.45,'#ffffff50');glow.addColorStop(1,'#ffffff00');
  ctx.fillStyle=glow;ctx.fillRect(0,0,128,128);
  const glowTexture=new THREE.CanvasTexture(glowCanvas);glowTexture.colorSpace=THREE.SRGBColorSpace;textures.push(glowTexture);
  for(const [u,color,size,strength] of [[-.64,'#ffc1f3',2.1,.24],[.64,'#8cfaff',2.1,.16],[minimumU,'#91ffff',2.05,.39]]) {
    const reflection=new THREE.Mesh(new THREE.PlaneGeometry(size,1.5),new THREE.MeshBasicMaterial({map:glowTexture,color,transparent:true,opacity:strength,depthWrite:false,toneMapped:false}));
    reflection.rotation.x=-Math.PI/2;reflection.position.copy(surface(u,minimumV));
    reflection.position.y=surface(minimumU,minimumV).y-.12;reflection.position.z+=.3;
    reflection.renderOrder=-2;plot.add(reflection);
  }
  // Reflected light below the valley is a local part of the visualization.
  const floorLights = [
    [157,669,.45,.84,'#ffdcf4',.63],
    [336,674,.75,1.09,'#ffd0fb',.80],
    [478,677,.72,1.54,'#ffd1f6',.41],
    [639,674,1.00,1.82,'#c2ffff',.52],
    [866,676,.86,1.58,'#cbceff',.23],
  ];
  for (const [x,y,lightWidth,depth,color,opacity] of floorLights) {
    const reflection = new THREE.Mesh(new THREE.PlaneGeometry(lightWidth,depth), new THREE.MeshBasicMaterial({
      map:glowTexture,color,opacity,transparent:true,depthWrite:false,toneMapped:false,
    }));
    reflection.position.copy(fromReference(x,y,2.18));
    reflection.rotation.x = -Math.PI / 2;
    reflection.renderOrder = -3;
    plot.add(reflection);
  }

  const curve = new THREE.CatmullRomCurve3(pathByU.map(([u,v])=>onSurface(u,v,.004)));
  const trailHalo = new THREE.Mesh(new THREE.TubeGeometry(curve,192,.046,12,false), new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 viewNormal, viewPosition;
      varying float along;
      void main(){
        along=uv.x;
        vec4 p=modelViewMatrix*vec4(position,1.);
        viewPosition=-p.xyz;
        viewNormal=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader:`
      varying vec3 viewNormal, viewPosition;
      varying float along;
      void main(){
        float softness=pow(max(dot(normalize(viewNormal),normalize(viewPosition)),0.),2.7);
        float entry=1.-smoothstep(.21,.67,along);
        vec3 tint=mix(vec3(1.,.48,.86),vec3(.54,.96,1.),smoothstep(.25,1.,along));
        float leadIn=smoothstep(0.,.035,along);
        gl_FragColor=vec4(tint,softness*leadIn*(.13+.40*entry));
        #include <colorspace_fragment>
      }
    `,
  }));
  trailHalo.renderOrder=1.9;
  plot.add(trailHalo);
  const trail = new THREE.Mesh(new THREE.TubeGeometry(curve,192,.0036,8,false),new THREE.MeshBasicMaterial({
    color:'#fff2ff',transparent:true,opacity:.96,depthWrite:false,toneMapped:false,
  }));
  trail.name='descent-trajectory';trail.renderOrder=2;plot.add(trail);
  const motion=createDescentMotion({group:plot,surface,normalAt,onSurface,pathUV,minimumV,glowTexture});
  const minimumAnchor = plot.worldToLocal(motion.getMinimumPosition(new THREE.Vector3()));

  const front=2.05;
  const ref=(x,y)=>fromReference(x,y,front);
  const labels = [];
  const guides = new THREE.Group();
  group.add(guides);
  const axisOrigin = ref(158,664);
  line([ref(158,470),axisOrigin,ref(1083,664)],'#fffaff',.95,guides).name = 'descent-axes';
  for (const points of [[[153,480],[158,468],[158,475],[163,480]],[[1072,658],[1085,664],[1078,664],[1072,670]]]) {
    const geometry = new THREE.BufferGeometry().setFromPoints(points.map(([x,y])=>ref(x,y)));
    geometry.setIndex([0,1,2,2,1,3]);
    const arrow = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:'#fffaff',side:THREE.DoubleSide,transparent:true,opacity:.87,depthWrite:false,toneMapped:false}));
    guides.add(arrow);
  }
  function label(text,x,y,pixelWidth,pixelHeight,pill=false,mobile=false) {
    const canvas=document.createElement('canvas');canvas.width=pill||mobile?960:256;canvas.height=128;
    const context=canvas.getContext('2d');
    if (pill) {
      context.strokeStyle = '#effaffd8';
      context.lineWidth = 4.5;
      context.beginPath();
      context.roundRect(3, 3, canvas.width - 6, 122, 61);
      context.stroke();
    }
    context.fillStyle='#ffffff';context.textAlign='center';context.textBaseline='middle';
    context.font = mobile ? '600 70px Arial' : pill ? '64px Arial' : 'italic 100px Georgia';
    if (mobile) context.fillText(text, canvas.width / 2, 64, canvas.width - 68);
    else context.fillText(text, canvas.width / 2, 64);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.push(texture);
    const labelMaterial = new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false,depthTest:false,toneMapped:false});
    // Use the glyph coverage as alpha, keeping thin white lettering crisp when minified.
    if (!mobile) labelMaterial.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        #ifdef USE_MAP
          diffuseColor.a *= texture2D(map, vMapUv).a;
        #endif`);
    };
    const sprite=new THREE.Sprite(labelMaterial);
    sprite.position.copy(ref(x,y));
    sprite.scale.set(ref(x+pixelWidth/2,y).x-ref(x-pixelWidth/2,y).x,ref(x,y-pixelHeight/2).y-ref(x,y+pixelHeight/2).y,1);
    sprite.renderOrder=9;sprite.name=mobile?'descent-label-mobile-callout':`descent-label-${text}`;group.add(sprite);
    sprite.visible = !mobile;
    labels.push({ sprite, scale: sprite.scale.clone() });
    return sprite;
  }
  guides.add(label('L(θ)',159,447,61,29), label('θ',1103,662,53,29));
  const caption = 'AI Built for the Real World!';
  const desktopCaption = label(caption,810,575,212,27,true);
  const mobileCaption = label(caption,810,570,212,27,false,true);
  const captionLeader = line([onSurface(...pathUV(1),.02),ref(687,586),ref(704,586)],'#edffff',.8,group);
  captionLeader.name = 'descent-caption-leader';
  captionLeader.renderOrder = 2;
  return {
    group,
    getMinimumPosition: motion.getMinimumPosition,
    getMinimumRadius: motion.getMinimumRadius,
    update(time, steady = 0) {
      if (steady < 1 || time === 0) clock.value = time;
      closeUp.value = steady;
      captionLeader.material.opacity = .8 * (1 - steady);
      captionLeader.visible = steady < 1;
      motion.update(time, steady);
    },
    resize(screenAspect, viewportWidth = Infinity) {
      const portrait = screenAspect < 1;
      const mobile = viewportWidth <= 720;
      const plotScale = mobile ? .78 : 1;
      group.scale.x = THREE.MathUtils.clamp(screenAspect / 1.55, .62, 1);
      // Scale the landscape around its minimum so the line and zoom stay attached.
      plot.scale.setScalar(plotScale);
      plot.position.copy(minimumAnchor).multiplyScalar(1 - plotScale);
      guides.scale.x = mobile && portrait ? 1.045 : 1;
      guides.position.set(axisOrigin.x * (1 - guides.scale.x), mobile && portrait ? -.085 : 0, 0);
      motion.setHorizontalScale(group.scale.x);
      for (const { sprite, scale } of labels) sprite.scale.copy(scale).multiplyScalar(portrait ? 1.22 : 1);
      desktopCaption.visible = !mobile;
      mobileCaption.visible = mobile;
      if (mobile) {
        const fontBoost = THREE.MathUtils.clamp(500 / viewportWidth, 1.2, 1.5);
        mobileCaption.scale.multiplyScalar(fontBoost * 1.07);
        mobileCaption.scale.x /= group.scale.x;
      }
    },
    dispose(){textures.forEach(texture=>texture.dispose());},
  };
}
