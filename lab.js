import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import iconUrl from './brand/logoicon.svg?url';

const violet = '#ab99eb';
const white = '#ece5f7';
const pearl = '#ded5f1';
const navy = '#393887';
const cyan = '#88edff';

const finish = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: .37, ...options });
const ceramic = new THREE.MeshPhysicalMaterial({
  color: white, roughness: .37, clearcoat: .36, clearcoatRoughness: .32,
});
const pearlTrim = new THREE.MeshPhysicalMaterial({
  color: pearl, metalness: .19, roughness: .32, clearcoat: .42, clearcoatRoughness: .27,
});
const accent = finish(violet);
const lens = new THREE.MeshPhysicalMaterial({
  color: '#f2ebff', transparent: true, opacity: .28, depthWrite: false,
  roughness: .21, clearcoat: .86, clearcoatRoughness: .22,
});
lens.onBeforeCompile = shader => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', [
    'float glassFacing = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);',
    'float glassEdge = pow(1.0 - glassFacing, 2.35);',
    'float softbox = pow(max(dot(normal, normalize(vec3(-0.66, 0.16, 0.74))), 0.0), 19.0);',
    'diffuseColor.a = clamp(0.11 + 0.48 * glassEdge + 0.36 * softbox, 0.0, 0.78);',
    'outgoingLight = mix(outgoingLight, vec3(0.96, 0.92, 1.0), 0.22 + 0.38 * softbox + 0.25 * glassEdge);',
    '#include <opaque_fragment>',
  ].join('\n'));
};

function addMesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function box(parent, w, h, d, radius, material, x, y, z) {
  return addMesh(parent, new RoundedBoxGeometry(w, h, d, 3, radius), material, x, y, z);
}

function sphere(parent, r, material, x, y, z) {
  return addMesh(parent, new THREE.SphereGeometry(r, 40, 28), material, x, y, z);
}

function cylinder(parent, top, bottom, h, material, x, y, z) {
  return addMesh(parent, new THREE.CylinderGeometry(top, bottom, h, 48), material, x, y, z);
}

function rod(parent, a, b, width, material) {
  const direction = b.clone().sub(a);
  const middle = a.clone().lerp(b, .5);
  const mesh = cylinder(parent, width, width, direction.length(), material, ...middle.toArray());
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
}

function painted(width, height) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const context = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { context, texture };
}

function text(ctx, value, x, y, size, color = '#fff', weight = 500) {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px Arial, sans-serif';
  ctx.fillText(value, x, y);
}

function line(ctx, points, color, width = 1) {
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function chart(ctx, t) {
  text(ctx, 'Gradient Descent', 264, 144, 33, '#faf7ff', 700);
  const gridColor = ctx.createLinearGradient(125, 0, 706, 0);
  gridColor.addColorStop(0, '#e693ff');
  gridColor.addColorStop(.5, '#8480ff');
  gridColor.addColorStop(1, '#49f4ff');
  const point = (x, z) => [
    414 + x * (232 + 60 * z) + 34 * z,
    347 - x * x * (149 + 29 * z) + z * 48 - x * 16,
  ];
  const surface = Array.from({ length: 41 }, (_, i) => point(-1 + i / 20, -1))
    .concat(Array.from({ length: 41 }, (_, i) => point(1 - i / 20, 1)));
  ctx.beginPath();
  surface.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = gridColor;
  ctx.globalAlpha = .48;
  ctx.fill();
  ctx.globalAlpha = .82;
  ctx.lineJoin = 'round';
  for (let z = -1; z <= 1.01; z += .2) {
    const points = Array.from({ length: 31 }, (_, i) => point(-1 + i / 15, z));
    line(ctx, points, gridColor, z < -.98 || z > .98 ? 4 : 1.8);
  }
  for (let x = -1; x <= 1.01; x += .125) {
    line(ctx, [point(x, -1), point(x, 1)], gridColor, 2);
  }
  ctx.globalAlpha = 1;
  const path = Array.from({ length: 8 }, (_, i) => point(-.96 + i * .138, .06));
  const [endX, endY] = path.at(-1);
  ctx.save();
  ctx.shadowBlur = 28;
  ctx.shadowColor = cyan;
  ctx.beginPath();
  ctx.ellipse(endX, endY + 9, 27, 7, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#82f8ff';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
  line(ctx, path, '#e6e1ff', 4);
  path.forEach(([x, y], i) => {
    ctx.beginPath();
    ctx.arc(x, y, i === Math.floor(t * 2) % 8 ? 11 : 7, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.shadowColor = i === 7 ? cyan : '#e4a8ff';
    ctx.shadowBlur = 16;
    ctx.fill();
  });
  ctx.shadowBlur = 0;
  line(ctx, [[76, 167], [76, 452], [731, 452]], '#eeeaff', 2.5);
  line(ctx, [[70, 177], [76, 166], [82, 177]], '#fff', 2);
  line(ctx, [[721, 447], [732, 452], [721, 457]], '#fff', 2);
  text(ctx, 'L(θ)', 51, 153, 21);
  text(ctx, 'θ', 744, 458, 23);
}

function cnn(ctx, time) {
  text(ctx, 'CNN', 49, 79, 49, '#fff', 700);
  const layers = [
    [185, '#9adfff', '#589dda'], [169, '#90c8fb', '#6c94dc'],
    [153, '#c2b0fb', '#8779d8'], [137, '#b69cf2', '#8663ce'],
    [121, '#c9bbfd', '#9986db'], [103, '#a3c4fb', '#6f97d9'],
    [85, '#9ae9ff', '#63b0df'], [68, '#f0c9fb', '#bc82d6'],
  ];
  const face = (points, color) => {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  layers.forEach(([height, color, side], index) => {
    const x = 106 + index * 64;
    const y = 349 - height;
    ctx.shadowColor = color;
    ctx.shadowBlur = Math.floor(time * 2) % layers.length === index ? 17 : 0;
    face([[x, y], [x + 36, y], [x + 36, 349], [x, 349]], color);
    ctx.shadowBlur = 0;
    face([[x,y], [x+19,y-12], [x+55,y-12], [x+36,y]], '#e9f2ff');
    face([[x+36,y], [x+55,y-12], [x+55,337], [x+36,349]], side);
  });
  text(ctx, 'Conv  →  ReLU  →  Pool  →  FC', 64, 413, 31);
}

function pedestalFinish(size, rim) {
  const material = new THREE.MeshPhysicalMaterial({
    color: rim ? '#c2b4e0' : '#bfb3e6',
    metalness: rim ? .54 : .36,
    roughness: rim ? .26 : .34,
    clearcoat: .52,
    clearcoatRoughness: .24,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.pedestalWidth = { value: size };
    shader.uniforms.rimBlend = { value: rim ? .69 : .51 };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 plinthPosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nplinthPosition = position.xy;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 plinthPosition;\nuniform float pedestalWidth;\nuniform float rimBlend;')
      .replace('#include <opaque_fragment>', [
        'vec2 deck = plinthPosition / pedestalWidth;',
        'float offset = deck.x + 0.31 + deck.y * 0.41;',
        'float bounceOffset = deck.x - 0.30;',
        'float panel = exp(-34.0 * offset * offset);',
        'float bounce = exp(-58.0 * bounceOffset * bounceOffset);',
        'float falloff = smoothstep(-0.13, 0.13, deck.y);',
        'float studioMix = clamp(0.19 + 0.65 * panel + 0.32 * bounce + 0.13 * falloff, 0.0, 1.0);',
        'vec3 studioReflection = mix(vec3(0.31, 0.26, 0.48), vec3(0.95, 0.89, 1.0), studioMix);',
        'outgoingLight = mix(outgoingLight, studioReflection, rimBlend);',
        '#include <opaque_fragment>',
      ].join('\n'));
  };
  return material;
}

const monitorGlass = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  toneMapped: false,
  vertexShader: [
    'varying vec2 glassUv;',
    'varying float viewYaw;',
    'void main() {',
    '  glassUv = uv;',
    '  viewYaw = normalize(normalMatrix * normal).x;',
    '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
    '}',
  ].join('\n'),
  fragmentShader: [
    'varying vec2 glassUv;',
    'varying float viewYaw;',
    'void main() {',
    '  vec2 edge = abs(glassUv - 0.5) - vec2(0.48, 0.466);',
    '  float corner = length(max(edge, vec2(0.0)));',
    '  float cover = 1.0 - smoothstep(0.016, 0.022, corner);',
    '  float diagonal = glassUv.x * 0.71 + (1.0 - glassUv.y) * 0.67 - viewYaw * 0.34;',
    '  float panel = smoothstep(0.04, 0.23, diagonal) * (1.0 - smoothstep(0.40, 0.78, diagonal));',
    '  float edgeLight = pow(glassUv.y, 23.0) * (0.25 + 0.75 * (1.0 - glassUv.x));',
    '  float reflected = cover * (panel * 0.19 + edgeLight * 0.14);',
    '  gl_FragColor = vec4(mix(vec3(0.76, 0.79, 0.99), vec3(0.94, 0.84, 1.0), glassUv.x), reflected);',
    '  #include <colorspace_fragment>',
    '}',
  ].join('\n'),
});

function screen(size, isSmall, icon, animations) {
  const group = new THREE.Group();
  const h = size * (isSmall ? .66 : .64);
  const bottom = size * .16;
  const foot = new THREE.Shape();
  const half = size * .46;
  const inset = size * .126;
  foot.moveTo(-half + inset, -inset);
  foot.lineTo(half - inset, -inset);
  foot.absarc(half - inset, 0, inset, -Math.PI / 2, Math.PI / 2, false);
  foot.lineTo(-half + inset, inset);
  foot.absarc(-half + inset, 0, inset, Math.PI / 2, 3 * Math.PI / 2, false);
  const base = addMesh(group, new THREE.ExtrudeGeometry(foot, {
    depth: size * .034, bevelSize: size * .014, bevelThickness: size * .014,
    bevelSegments: 4, curveSegments: 24,
  }), [pedestalFinish(size, false), pedestalFinish(size, true)], 0, size * .014, .03);
  base.rotation.x = -Math.PI / 2;
  box(group, size * .16, bottom, size * .115, .049, ceramic, 0, bottom / 2, -.041);
  box(group, size, h, size * .071, .13, ceramic, 0, bottom + h / 2, 0);
  box(group, size * .987, h * .981, size * .069, .108, pearlTrim, 0, bottom + h / 2, .013);
  const { context, texture } = painted(800, 500);
  const screenGeometry = new THREE.PlaneGeometry(size * .956, h * .938);
  const screenZ = size * .043 + .018;
  const screenMaterial = new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false });
  addMesh(group, screenGeometry, screenMaterial, 0, bottom + h / 2, screenZ);
  const glass = addMesh(group, screenGeometry, monitorGlass, 0, bottom + h / 2, screenZ + .003);
  glass.renderOrder = 1;
  animations.push(time => {
    context.clearRect(0, 0, 800, 500);
    const fill = context.createLinearGradient(0, 0, 750, 500);
    fill.addColorStop(0, '#6571bd');
    fill.addColorStop(.51, '#4e58a7');
    fill.addColorStop(1, '#7783c9');
    context.fillStyle = fill;
    context.beginPath();
    context.roundRect(0, 0, 800, 500, 20);
    context.fill();
    if (isSmall) cnn(context, time);
    else {
      if (icon.width > 0) context.drawImage(icon, 47, 37, 72, 62);
      text(context, 'AZZE', 127, 87, 62, '#fff', 800);
      text(context, 'AI Research Lab', 602, 72, 23);
      chart(context, time);
    }
    texture.needsUpdate = true;
  });
  group.rotation.y = isSmall ? -.21 : .105;
  return group;
}

function processor(size, icon) {
  const group = new THREE.Group();
  const depth = size * .91;
  box(group, size, .24, depth, .16, pearlTrim, 0, .12, 0);
  box(group, size * .80, .28, depth * .80, .11, accent, 0, .35, 0);
  box(group, size * .82, .14, depth * .82, .11, ceramic, 0, .54, 0);
  const pin = finish('#eed5ff', { emissive: '#c79bff', emissiveIntensity: .78 });
  for (let i = -8; i <= 8; i++) {
    const x = i * size * .041;
    box(group, .029, .132, .016, .007, pin, x, .36, depth * .402);
    box(group, .016, .132, .029, .007, pin, size * .402, .36, x * .9);
  }
  const badge = new THREE.CanvasTexture(icon);
  badge.colorSpace = THREE.SRGBColorSpace;
  group.userData.badge = badge;
  const face = addMesh(group, new THREE.PlaneGeometry(size * .31, size * .26), new THREE.MeshBasicMaterial({ map: badge, transparent: true, toneMapped: false }), 0, .613, 0);
  face.rotation.x = -Math.PI / 2;
  group.rotation.y = -.64;
  return group;
}

function molecule(size, enclosed) {
  const group = new THREE.Group();
  const y = enclosed ? size * .47 : size * .105;
  if (enclosed) {
    cylinder(group, size * .50, size * .49, .25, pearlTrim, 0, .125, 0);
    cylinder(group, size * .461, size * .461, .024, accent, 0, .255, 0);
    const profile = [[.45,.13],[.46,.19],[.46,.88],[.45,.99],[.42,1.10],[.375,1.18],[.32,1.22]];
    const glass = addMesh(group, new THREE.LatheGeometry(profile.map(
      ([r,h]) => new THREE.Vector2(r * size,h * size)), 64), lens);
    glass.renderOrder = 3;
    const lid = [[0,1.214],[.34,1.214],[.367,1.235],[.36,1.266],[.326,1.29],[.246,1.304],[0,1.304]];
    addMesh(group, new THREE.LatheGeometry(lid.map(
      ([r,h]) => new THREE.Vector2(r * size,h * size)), 64), pearlTrim);
    const rim = addMesh(group, new THREE.TorusGeometry(size * .303, size * .012, 12, 64),
      ceramic, 0, size * 1.291, 0);
    rim.rotation.x = -Math.PI / 2;
    const { context, texture } = painted(192, 64);
    context.textAlign = 'center';
    text(context, 'AZZE', 96, 46, 37, '#646189', 800);
    addMesh(group, new THREE.PlaneGeometry(size * .43, .17),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
      0, .128, size * .501);
  }
  const nodes = [
    [-.32, 0, .05], [.31, .10, -.08], [.05, .36, 0], [0, -.05, .27],
    ...enclosed ? [[.03, .20, .10], [-.31, .36, -.10], [.31, .32, .10], [0, .61, -.08]] : [],
  ].map(([x, h, z]) => new THREE.Vector3(x * size * (enclosed ? .78 : 1), y + h * size * (enclosed ? .77 : 1), z * size));
  nodes.forEach((node, i) => {
    sphere(group, size * (i % 2 ? .079 : .095), i % 2 ? accent : ceramic, ...node.toArray());
    nodes.slice(i + 1).forEach(next => {
      if (next.distanceTo(node) < size * .65) rod(group, node, next, size * .013, pearlTrim);
    });
  });
  return group;
}

function paper(title, spine = false) {
  const { context, texture } = painted(512, 128);
  context.textAlign = 'center';
  if (title === 'AI Research') {
    text(context, 'AI', 256, 54, 43, navy, 700);
    text(context, 'Research', 256, 107, 39, navy, 700);
  } else text(context, title, 256, 89, 70, spine ? '#fff' : navy, 700);
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false });
}

function books(size, notebook = false) {
  const group = new THREE.Group();
  const covers = notebook ? [ceramic] : [accent, ceramic];
  const titles = notebook ? ['AI Research'] : ['Optimization', 'Deep Learning'];
  covers.forEach((cover, i) => {
    const thickness = notebook ? .195 : .262;
    const y = i * (thickness + .012);
    const middle = y + thickness / 2;
    box(group, size, thickness, size * .60, .042, cover, i * .05, middle, 0);
    box(group, size * .93, thickness * .66, size * .58, .016, ceramic, i * .05, middle, -.020);
    if (notebook) {
      const label = addMesh(group, new THREE.PlaneGeometry(size * .65, size * .31), paper(titles[i]), 0, y + .201, -.075);
      label.rotation.x = -Math.PI / 2;
      cylinder(group, .028, .028, size * .68, pearlTrim, -size * .63, .035, .04).rotation.x = Math.PI / 2;
    } else {
      addMesh(group, new THREE.PlaneGeometry(size * .83, .229), paper(titles[i], i === 0), i * .05, middle, size * .302 + .019);
    }
  });
  group.rotation.y = notebook ? -.32 : .31;
  return group;
}

function flask(size) {
  const group = new THREE.Group();
  const points = [[0, 0], [.31,0],[.345,.025],[.354,.07],[.33,.15],[.124,.67],[.115,.935],[.145,.955],[.145,.977],[.105,.983]];
  addMesh(group, new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x * size, y * size)), 40), ceramic);
  addMesh(group, new THREE.LatheGeometry(points.slice(0, 5).concat([[.228,.42],[0,.42]]).map(([x, y]) => new THREE.Vector2((x + .006) * size, y * size)), 40), accent);
  cylinder(group, size * .100, size * .100, .014, pearlTrim, 0, size * .965, 0);
  return group;
}

function tubes(size) {
  const group = new THREE.Group();
  const row = ['#8ee7f6', '#aaa5fa', '#b49af5', '#f3acf0'];
  const span = size * .32;
  box(group, size, .08, span, .018, pearlTrim, 0, .04, 0);
  box(group, size, .07, span, .018, ceramic, 0, size * .37, 0);
  [-.46, .46].forEach(x => box(group, .062, size * .37, span, .015, ceramic, x * size, size * .19, 0));
  row.forEach((color, i) => {
    const x = (i - 1.5) * size * .23;
    cylinder(group, size * .057, size * .057, size * .46, finish(color), x, size * .31, 0);
    cylinder(group, size * .075, size * .075, .037, ceramic, x, size * .55, 0);
  });
  group.rotation.y = -.12;
  return group;
}

function plant(size) {
  const group = new THREE.Group();
  cylinder(group, size * .30, size * .24, size * .39, ceramic, 0, size * .195, 0);
  cylinder(group, size * .26, size * .26, .013, finish('#766786'), 0, size * .396, 0);
  const green = finish('#629442');
  const stem = new THREE.Vector3(0, size * .38, 0);
  const tip = new THREE.Vector3(size * .18, size * 1.17, 0);
  rod(group, stem, tip, size * .022, green);
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(.40, -.17, .76, .01);
  leafShape.quadraticCurveTo(.42, .30, 0, 0);
  const geometry = new THREE.ShapeGeometry(leafShape, 20);
  const vertices = geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    vertices.setZ(i, .22 * vertices.getY(i) + .065 * Math.sin(vertices.getX(i) * Math.PI / .76));
  }
  geometry.computeVertexNormals();
  const colors = ['#719a51', '#84a957'].map(color =>
    finish(color, { side: THREE.DoubleSide, roughness: .58 }));
  const leaves = [[.56,2.65],[.67,.41],[.81,2.5],[.92,.53],[1.03,1.04]];
  leaves.forEach(([height, angle], index) => {
    const leaf = addMesh(group, geometry, colors[index % 2],
      size * ((height - .38) * .21), size * height, 0);
    leaf.rotation.set(index % 2 ? -.27 : .27, .10, angle);
    leaf.scale.setScalar(size * .57);
  });
  return group;
}

function orb(size, animations) {
  const group = new THREE.Group();
  cylinder(group, size * .49, size * .49, .14, pearlTrim, 0, .07, 0);
  sphere(group, size * .49, ceramic, 0, size * .49 + .14, 0);
  const vertices = [];
  const colors = [];
  for (let row = 0; row < 9; row++) {
    for (let column = 0; column < 37; column++) {
      vertices.push(column / 36, row / 8, 0);
      colors.push(...new THREE.Color().setRGB(.95 - column / 90, .42 + column / 77, 1).toArray());
    }
  }
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.Float32BufferAttribute(vertices, 3);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const dots = new THREE.Points(geometry, new THREE.PointsMaterial({ vertexColors: true, size: size * .026, depthWrite: false }));
  dots.frustumCulled = false;
  group.add(dots);
  animations.push(time => {
    for (let index = 0; index < positions.count; index++) {
      const u = (index % 37) / 36;
      const v = Math.floor(index / 37) / 8;
      const x = (u - .5) * .92;
      const y = .13 + .087 * Math.sin(u * 8 - time * 1.9) + (v - .5) * .15 * Math.sin(u * Math.PI);
      positions.setXYZ(index, x * size, (y + .5) * size + .14, Math.sqrt(Math.max(0, .502 ** 2 - x * x - y * y)) * size);
    }
    positions.needsUpdate = true;
  });
  return group;
}

function shadow(size, depth, plinth) {
  const { context, texture } = painted(64, 64);
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, '#5c438783');
  gradient.addColorStop(.48, '#7056a53b');
  gradient.addColorStop(1, '#7056a500');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  if (plinth) {
    context.save();
    context.translate(33, 33);
    context.scale(1.06, .32);
    const contact = context.createRadialGradient(0, 0, 3, 0, 0, 27);
    contact.addColorStop(0, '#4c376c99');
    contact.addColorStop(.64, '#5b447d57');
    contact.addColorStop(1, '#5b447d00');
    context.fillStyle = contact;
    context.fillRect(-28, -28, 56, 56);
    context.restore();
  }
  texture.needsUpdate = true;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, depth), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export async function createLab(container, context) {
  const brand = new Image();
  brand.src = iconUrl;
  await brand.decode().catch(() => {});

  const renderer = new THREE.WebGLRenderer({ canvas: context.canvas, context, alpha: true, antialias: true });
  renderer.setClearAlpha(0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = .87;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const studio = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio, .065, .1, 100, { size: 128 });
  scene.environment = environment.texture;
  scene.environmentIntensity = .43;
  studio.dispose();
  pmrem.dispose();
  const camera = new THREE.OrthographicCamera();
  const eye = new THREE.Vector3(0, 17.2, 34);
  const center = new THREE.Vector3();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0));
  const ray = new THREE.Raycaster();
  const icon = Object.assign(document.createElement('canvas'), { width: 380, height: 320 });
  const animations = [];
  const light = new THREE.DirectionalLight('#fffaff', 1.29);
  light.position.set(8, 13, 5);
  const fill = new THREE.DirectionalLight('#f2ecff', .47);
  fill.position.set(-8, 4, 11);
  const rim = new THREE.DirectionalLight('#d5dcff', .61);
  rim.position.set(8, 6, -6);
  scene.add(new THREE.HemisphereLight('#fcf8ff', '#d3c7f2', 1.6), light, fill, rim);
  const items = [
    [molecule(1.76, true), 27, 62.5, 16, 59.9, 1.63, 2.9, 2.13],
    [screen(4.18, false, icon, animations), 49.85, 64.5, 47.5, 61.7, 1.72, 5.65, 1.83, true],
    [screen(2.65, true, icon, animations), 74.8, 62.75, 84.8, 61.0, 1.58, 3.55, 1.54, true],
    [plant(1.31), 89, 61.5, 94, 50.5, 1.46, 1.47, 1.32],
    [flask(1.49), 16.3, 72, 9.2, 67.7, 1.39, 1.6, 1.48],
    [tubes(1.43), 31.6, 77.5, 25.5, 66.8, 1.63, 1.83, 1.05],
    [books(2.03), 22, 81.7, 19.5, 74.2, 1.82, 3.25, 1.77],
    [orb(1.07, animations), 66.2, 76.7, 73.5, 69, 1.67, 1.8, 1.41],
    [books(2.15, true), 83.0, 79.8, 89.8, 72.5, 1.7, 3.08, 2],
    [molecule(1.82, false), 62.6, 86.4, 66.9, 76.5, 1.45, 2.1, 1.12],
    [processor(2.27, icon), 50.1, 80.2, 50, 70.2, 1.67, 3.70, 3.2],
  ].map(([object, x, y, mobileX, mobileY, mobileScale, w, d, plinth]) => {
    const contact = shadow(w, d, plinth);
    scene.add(contact, object);
    return { object, contact, x, y, mobileX, mobileY, mobileScale };
  });
  let lastMode;
  const chip = items.at(-1).object;
  if (brand.naturalWidth) {
    const ctx = icon.getContext('2d');
    const scale = Math.min(icon.width / brand.naturalWidth, icon.height / brand.naturalHeight);
    const w = brand.naturalWidth * scale;
    const h = brand.naturalHeight * scale;
    ctx.drawImage(brand, (icon.width - w) / 2, (icon.height - h) / 2, w, h);
    ctx.globalCompositeOperation = 'source-in';
    const color = ctx.createLinearGradient(30, 260, 335, 70);
    color.addColorStop(0, '#d78bff');
    color.addColorStop(.48, '#7774ef');
    color.addColorStop(1, '#56e4fa');
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, icon.width, icon.height);
    chip.userData.badge.needsUpdate = true;
  }
  const focus = new THREE.Vector3();
  let mobile;

  function resize(width, height) {
    mobile = width <= 720;
    const half = 8 * height / width;
    camera.left = -8;
    camera.right = 8;
    camera.top = half;
    camera.bottom = -half;
    camera.near = .1;
    camera.far = 150;
    camera.position.copy(eye);
    camera.lookAt(center);
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.setSize(width, height, false);
    items.forEach(item => {
      const x = mobile ? item.mobileX : item.x;
      const y = mobile ? item.mobileY : item.y;
      const scale = mobile ? item.mobileScale : 1;
      ray.setFromCamera(new THREE.Vector2(x / 50 - 1, 1 - y / 50), camera);
      ray.ray.intersectPlane(plane, item.object.position);
      item.object.scale.setScalar(scale);
      item.contact.position.copy(item.object.position).add(new THREE.Vector3(-.18 * scale, .006, .06 * scale));
      item.contact.scale.setScalar(scale);
    });
    focus.copy(chip.position);
    focus.y = mobile ? .45 : .28;
  }

  function render(progress, time, animate, redraw) {
    const target = center.clone().lerp(focus, progress);
    const angle = eye.clone().lerp(new THREE.Vector3(-1.7, 27.8, 25.6), progress);
    camera.position.copy(target).add(angle);
    camera.lookAt(target);
    camera.zoom = 1 + progress * (mobile ? 1.98 : 2.73);
    camera.updateProjectionMatrix();
    if (redraw || lastMode !== animate) animations.forEach(draw => draw(animate ? time : 0));
    lastMode = animate;
    renderer.render(scene, camera);
  }

  const canvas = renderer.domElement;
  const dispose = () => {
    environment.dispose();
    renderer.dispose();
  };
  container.append(canvas);
  return { resize, render, canvas, dispose };
}
