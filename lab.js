import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import iconUrl from './brand/logoicon.svg?url';

const violet = '#ab99eb';
const white = '#ece7ff';
const silver = '#c7c3e4';
const navy = '#393887';
const cyan = '#88edff';

const finish = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: .37, ...options });
const ceramic = finish(white);
const metal = finish(silver, { metalness: .12 });
const accent = finish(violet);
const dark = finish(navy);
const lens = finish('#e4d9ff', { transparent: true, opacity: .25, depthWrite: false, roughness: .12 });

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
  return addMesh(parent, new THREE.SphereGeometry(r, 24, 16), material, x, y, z);
}

function cylinder(parent, top, bottom, h, material, x, y, z) {
  return addMesh(parent, new THREE.CylinderGeometry(top, bottom, h, 32), material, x, y, z);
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
  const point = (x, z) => [435 + x * (216 + 76 * z), 388 - x * x * (115 + 36 * z) + z * 38];
  const surface = Array.from({ length: 41 }, (_, i) => point(-1 + i / 20, -1))
    .concat(Array.from({ length: 41 }, (_, i) => point(1 - i / 20, 1)));
  ctx.beginPath();
  surface.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = gridColor;
  ctx.globalAlpha = .34;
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

function cnn(ctx, t) {
  text(ctx, 'CNN', 45, 83, 49, '#fff', 700);
  const layers = [
    [5, 112, 126, '#8edcff', '#5a96de'],
    [4, 263, 106, '#c79dfc', '#855bc9'],
    [3, 393, 80, '#a6baff', '#6d7bd0'],
    [2, 502, 62, '#a1ecff', '#53a9ce'],
    [1, 606, 47, '#ffccff', '#c382ce'],
  ];
  layers.forEach(([count, x, height, color, side], group) => {
    const y = 252 - height / 2;
    ctx.shadowBlur = Math.floor(t * 2) % layers.length === group ? 24 : 0;
    ctx.shadowColor = color;
    for (let i = 0; i < count; i++) {
      const left = x + i * 17;
      ctx.fillStyle = side;
      ctx.fillRect(left, y, 20, height);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(left + 37, y - 26);
      ctx.lineTo(left + 59, y - 26);
      ctx.lineTo(left + 20, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = color;
      ctx.globalAlpha = .8;
      ctx.beginPath();
      ctx.moveTo(left + 20, y);
      ctx.lineTo(left + 59, y - 26);
      ctx.lineTo(left + 59, y + height - 26);
      ctx.lineTo(left + 20, y + height);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  });
  ctx.shadowBlur = 0;
  text(ctx, 'Conv  →  ReLU  →  Pool  →  FC', 64, 421, 31);
}

function screen(size, isSmall, icon, animations) {
  const group = new THREE.Group();
  const h = size * (isSmall ? .66 : .64);
  const bottom = size * .2;
  box(group, size * .98, size * .075, size * .31, .095, metal, 0, size * .0375, .03);
  box(group, size * .25, bottom, size * .10, .035, ceramic, 0, bottom / 2, -.04);
  box(group, size, h, size * .071, .13, ceramic, 0, bottom + h / 2, 0);
  box(group, size * .979, h * .962, size * .074, .10, metal, 0, bottom + h / 2, .013);
  const { context, texture } = painted(800, 500);
  const plane = addMesh(group, new THREE.PlaneGeometry(size * .944, h * .904), new THREE.MeshBasicMaterial({ map: texture, transparent: true }), 0, bottom + h / 2, size * .043 + .018);
  plane.material.toneMapped = false;
  animations.push(time => {
    context.clearRect(0, 0, 800, 500);
    const fill = context.createLinearGradient(0, 0, 750, 500);
    fill.addColorStop(0, '#5867c1');
    fill.addColorStop(.52, '#4c55a8');
    fill.addColorStop(1, '#8788d8');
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
  group.rotation.y = isSmall ? -.15 : .14;
  return group;
}

function processor(size, icon) {
  const group = new THREE.Group();
  const depth = size * .86;
  box(group, size, .24, depth, .16, metal, 0, .12, 0);
  box(group, size * .80, .28, depth * .80, .11, accent, 0, .35, 0);
  box(group, size * .82, .14, depth * .82, .11, ceramic, 0, .54, 0);
  const pin = finish('#eed5ff', { emissive: '#c79bff', emissiveIntensity: .78 });
  for (let i = -5; i <= 5; i++) {
    const x = i * size * .057;
    box(group, .029, .132, .016, .007, pin, x, .36, depth * .402);
    box(group, .016, .132, .029, .007, pin, size * .402, .36, x * .9);
  }
  const badge = new THREE.CanvasTexture(icon);
  badge.colorSpace = THREE.SRGBColorSpace;
  group.userData.badge = badge;
  const face = addMesh(group, new THREE.PlaneGeometry(size * .31, size * .26), new THREE.MeshBasicMaterial({ map: badge, transparent: true, toneMapped: false }), 0, .613, 0);
  face.rotation.x = -Math.PI / 2;
  group.rotation.y = -.25;
  return group;
}

function molecule(size, enclosed) {
  const group = new THREE.Group();
  const height = enclosed ? size * .9 : size * .37;
  const y = enclosed ? size * .33 : size * .105;
  if (enclosed) {
    cylinder(group, size / 2, size / 2, .23, metal, 0, .115, 0);
    const glass = cylinder(group, size * .44, size * .45, height, lens, 0, y + height * .30, 0);
    glass.renderOrder = 3;
    cylinder(group, size * .39, size * .45, .12, metal, 0, y + height * .80, 0);
    sphere(group, size * .39, ceramic, 0, y + height * .80, 0).scale.y = .19;
  }
  const nodes = [
    [-.32, 0, .05], [.31, .10, -.08], [.05, .36, 0], [0, -.05, .27],
    ...enclosed ? [[.03, .20, .10], [-.31, .36, -.10], [.31, .32, .10], [0, .61, -.08]] : [],
  ].map(([x, h, z]) => new THREE.Vector3(x * size, y + h * size, z * size));
  nodes.forEach((node, i) => {
    sphere(group, size * (i % 2 ? .079 : .095), i % 2 ? accent : ceramic, ...node.toArray());
    nodes.slice(i + 1).forEach(next => {
      if (next.distanceTo(node) < size * .65) rod(group, node, next, size * .013, metal);
    });
  });
  return group;
}

function paper(title, spine = false) {
  const { context, texture } = painted(512, 128);
  context.textAlign = 'center';
  text(context, title, 256, 83, 56, spine ? '#fff' : navy, 700);
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false });
}

function books(size, notebook = false) {
  const group = new THREE.Group();
  const covers = notebook ? [ceramic] : [accent, ceramic];
  const titles = notebook ? ['AI Research'] : ['Optimization', 'Deep Learning'];
  covers.forEach((cover, i) => {
    const y = i * .205;
    box(group, size, .195, size * .60, .045, cover, i * .05, y + .10, 0);
    box(group, size * .93, .127, size * .58, .016, ceramic, i * .05, y + .10, .017);
    if (notebook) {
      const label = addMesh(group, new THREE.PlaneGeometry(size * .83, size * .20), paper(titles[i]), 0, y + .201, -.075);
      label.rotation.x = -Math.PI / 2;
      cylinder(group, .028, .028, size * .68, metal, -size * .63, .035, .04).rotation.x = Math.PI / 2;
    } else {
      addMesh(group, new THREE.PlaneGeometry(size * .83, .16), paper(titles[i], i === 0), i * .05, y + .10, size * .302 + .019);
    }
  });
  group.rotation.y = notebook ? -.32 : .31;
  return group;
}

function flask(size) {
  const group = new THREE.Group();
  const points = [[0, 0], [.31, 0], [.39, .06], [.40, .14], [.16, .68], [.14, .9], [.19, .95], [.19, 1], [.13, 1]];
  addMesh(group, new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x * size, y * size)), 40), ceramic);
  addMesh(group, new THREE.LatheGeometry(points.slice(0, 4).concat([[.28, .44], [0, .44]]).map(([x, y]) => new THREE.Vector2((x + .006) * size, y * size)), 40), accent);
  cylinder(group, size * .125, size * .125, .014, metal, 0, size * .985, 0);
  return group;
}

function tubes(size) {
  const group = new THREE.Group();
  const row = ['#8ee7f6', '#aaa5fa', '#b49af5', '#f3acf0'];
  const span = size * .32;
  box(group, size, .08, span, .018, metal, 0, .04, 0);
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
  for (let i = 0; i < 5; i++) {
    const leaf = sphere(group, size * .17, finish(i % 2 ? '#70983e' : '#8aa754'), (i % 2 ? .21 : -.13) * size, (.59 + i * .115) * size, 0);
    leaf.scale.set(1.15, .41, .36);
    leaf.rotation.z = (i % 2 ? .55 : -.56);
  }
  return group;
}

function orb(size, animations) {
  const group = new THREE.Group();
  cylinder(group, size * .49, size * .49, .14, metal, 0, .07, 0);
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
      const y = .11 * Math.sin(u * 8 - time * 1.9) + (v - .5) * .20 * Math.sin(u * Math.PI);
      positions.setXYZ(index, x * size, (y + .5) * size + .14, Math.sqrt(Math.max(0, .502 ** 2 - x * x - y * y)) * size);
    }
    positions.needsUpdate = true;
  });
  return group;
}

function shadow(size, depth) {
  const { context, texture } = painted(64, 64);
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, '#39316b88');
  gradient.addColorStop(.46, '#4f46784c');
  gradient.addColorStop(1, '#4f467800');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  texture.needsUpdate = true;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, depth), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function createLab(container, context, invalidate) {
  const renderer = new THREE.WebGLRenderer({ canvas: context.canvas, context, alpha: true, antialias: true });
  renderer.setClearAlpha(0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera();
  const eye = new THREE.Vector3(0, 17.2, 34);
  const center = new THREE.Vector3();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0));
  const ray = new THREE.Raycaster();
  const icon = Object.assign(document.createElement('canvas'), { width: 380, height: 320 });
  const animations = [];
  const light = new THREE.DirectionalLight('#fff3ff', 2.25);
  light.position.set(-7, 12, 6);
  const rim = new THREE.DirectionalLight('#adbbff', .77);
  rim.position.set(8, 5, -6);
  scene.add(new THREE.HemisphereLight('#f7edff', '#8d83cd', 2.25), light, rim);
  const items = [
    [molecule(1.88, true), 27, 63.5, 16, 60, 1.6, 2.9, 2.13],
    [screen(4.50, false, icon, animations), 49.8, 67, 48.8, 62.5, 1.63, 5.75, 1.55],
    [screen(2.75, true, icon, animations), 74.8, 64.6, 84.8, 61.5, 1.58, 3.6, 1.35],
    [plant(1.31), 89, 61.5, 94, 50.5, 1.46, 1.47, 1.32],
    [flask(1.55), 16.3, 72, 9.2, 67.7, 1.39, 1.6, 1.48],
    [tubes(1.43), 31.6, 77.5, 25.5, 66.8, 1.63, 1.83, 1.05],
    [books(2.18), 22, 83.1, 19.5, 74.2, 1.82, 3.25, 1.77],
    [orb(1.32, animations), 66.5, 78, 73.5, 69, 1.67, 1.8, 1.41],
    [books(2.30, true), 82.4, 77.9, 89.8, 72.5, 1.7, 3.08, 2],
    [molecule(1.82, false), 62.6, 86.4, 66.9, 76.5, 1.45, 2.1, 1.12],
    [processor(2.50, icon), 50.1, 79.5, 50, 69.5, 1.67, 3.70, 3.2],
  ].map(([object, x, y, mobileX, mobileY, mobileScale, w, d]) => {
    const contact = shadow(w, d);
    scene.add(contact, object);
    return { object, contact, x, y, mobileX, mobileY, mobileScale };
  });
  let lastMode;
  const brand = new Image();
  brand.addEventListener('load', () => {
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
    lastMode = undefined;
    invalidate();
  });
  brand.src = iconUrl;
  const chip = items.at(-1).object;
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
      item.contact.position.copy(item.object.position).add(new THREE.Vector3(-.09 * scale, .006, .11 * scale));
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
  const dispose = () => renderer.dispose();
  container.append(canvas);
  return { resize, render, canvas, dispose };
}
