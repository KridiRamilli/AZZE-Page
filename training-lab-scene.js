import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const pink = '#d461ea';
const cyan = '#43d8f0';
const violet = '#8c71ef';
const pearl = new THREE.MeshPhysicalMaterial({
  color: '#d5c9ef', metalness: .18, roughness: .25, clearcoat: .8, clearcoatRoughness: .19,
});
const topPearl = new THREE.MeshPhysicalMaterial({
  color: '#e8def7', metalness: .06, roughness: .23, clearcoat: .72,
});

function glass(color, opacity = .77) {
  return new THREE.MeshPhysicalMaterial({
    color, transparent: true, opacity, metalness: .13,
    roughness: .19, clearcoat: 1, clearcoatRoughness: .12,
    iridescence: .23, iridescenceIOR: 1.34, depthWrite: false,
  });
}

function light(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, toneMapped: false });
}

function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function box(parent, size, material, x, y, z, radius = .075) {
  return add(parent, new RoundedBoxGeometry(...size, 3, radius), material, x, y, z);
}

function texture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const result = new THREE.CanvasTexture(canvas);
  result.colorSpace = THREE.SRGBColorSpace;
  return result;
}

function tintPlane(parent, width, height, map, x, y, z) {
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
  const plane = add(parent, new THREE.PlaneGeometry(width, height), material, x, y, z);
  plane.renderOrder = 6;
  return plane;
}

function pedestal(parent, color, shadowMap) {
  const surface = add(parent, new THREE.PlaneGeometry(3.22, 2.54), new THREE.MeshBasicMaterial({
    map: shadowMap, color: '#7966ad', transparent: true, opacity: .52, depthWrite: false,
  }), 0, .007, .055);
  surface.rotation.x = -Math.PI / 2;
  box(parent, [2.3, .18, 1.53], pearl, 0, .105, 0, .09);
  box(parent, [2.17, .101, 1.42], topPearl, 0, .211, 0, .05);
  const status = light(color, .83);
  box(parent, [.82, .021, .018], status, 0, .137, .76, .009);
  return status;
}

function makeAlm(root, shadowMap) {
  const status = pedestal(root, pink, shadowMap);
  const layers = new THREE.Group();
  layers.rotation.y = -.21;
  root.add(layers);
  const lower = box(layers, [1.67, .151, 1.03], glass('#b98cf7'), 0, .69, 0);
  const upper = new THREE.Group();
  upper.position.y = 1.12;
  layers.add(upper);
  box(upper, [1.67, .151, 1.03], glass('#f3a5ee'), 0, 0, 0);
  box(upper, [1.49, .026, .9], glass('#f8c9f7', .68), 0, .079, 0, .012);
  const bead = new THREE.SphereGeometry(.027, 9, 7);
  const coreNodes = [];
  const connections = [];
  const origin = new THREE.Vector3(-.56, .103, -.28);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 7; col++) {
      const x = origin.x + col * .19;
      const z = origin.z + row * .185;
      const selected = ((row * 3 + col * 2) % 7) < 3;
      const point = add(upper, bead, light(selected ? '#ffecfe' : '#9f5ae5', selected ? .72 : .49), x, origin.y, z);
      coreNodes.push({ point, selected, offset: col / 6 });
      if (col < 6) connections.push(x, origin.y, z, x + .19, origin.y, z);
      if (row < 3) connections.push(x, origin.y, z, x, origin.y, z + .185);
    }
  }
  const traces = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',
    new THREE.Float32BufferAttribute(connections, 3)), new THREE.LineBasicMaterial({
    color: '#ad5aec', transparent: true, opacity: .45, depthWrite: false,
  }));
  traces.renderOrder = 3;
  upper.add(traces);
  const feed = box(layers, [1.09, .026, .021], light('#f69fef', .85), 0, .706, .516, .01);
  return (progress, power) => {
    upper.position.y = 1.12 + .105 * power;
    lower.position.y = .69 - .034 * power;
    status.opacity = .56 + .44 * power;
    feed.scale.x = .7 + .3 * power;
    traces.material.opacity = .37 + .38 * power;
    for (const { point, selected, offset } of coreNodes) {
      const wave = selected ? Math.max(0, 1 - Math.abs(progress - offset) * 2.9) * power : 0;
      point.scale.setScalar(1 + wave * .84);
      point.material.opacity = (selected ? .73 : .46) + wave * .26;
    }
  };
}

function landscapeTexture() {
  return texture(252, 294, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, w, h);
    sky.addColorStop(0, '#ece2ff');
    sky.addColorStop(1, '#7fcce9');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff6ff';
    ctx.beginPath();
    ctx.arc(184, 71, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7889d8';
    ctx.beginPath();
    ctx.moveTo(0, 216);
    ctx.lineTo(81, 97);
    ctx.lineTo(182, 241);
    ctx.lineTo(221, 163);
    ctx.lineTo(w, 208);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();
    ctx.fillStyle = '#f1ecff';
    ctx.beginPath();
    ctx.moveTo(81, 97);
    ctx.lineTo(51, 141);
    ctx.lineTo(83, 131);
    ctx.lineTo(110, 145);
    ctx.fill();
    ctx.fillStyle = '#64b8d6b9';
    ctx.fillRect(0, 232, w, h - 232);
  });
}

function makeVlm(root, shadowMap) {
  const status = pedestal(root, cyan, shadowMap);
  const image = new THREE.Group();
  const prompt = new THREE.Group();
  root.add(image, prompt);
  box(image, [1.02, 1.21, .115], glass('#91def4'), 0, 0, 0, .057);
  box(prompt, [.93, 1.12, .115], glass('#bdadfa'), 0, 0, 0, .057);
  tintPlane(image, .79, .92, landscapeTexture(), 0, .016, .061);
  const marks = texture(232, 260, (ctx, w, h) => {
    ctx.fillStyle = '#f6f1fff0';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#59418b';
    ctx.font = '600 25px Arial';
    ctx.fillText('What do', 23, 72);
    ctx.fillText('you see?', 23, 107);
    ctx.fillStyle = '#a49bd7';
    ctx.fillRect(23, 151, 159, 8);
    ctx.fillRect(23, 178, 115, 8);
    ctx.fillRect(23, 205, 137, 8);
  });
  tintPlane(prompt, .75, .84, marks, 0, .015, .061);
  const highlighted = tintPlane(image, .4, .41, texture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#ceffff22';
    ctx.fillRect(6, 6, w - 12, h - 12);
    ctx.strokeStyle = '#d2ffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, w - 10, h - 10);
  }), -.135, .075, .067);
  return (progress, power) => {
    const connect = Math.sin(Math.PI * progress) * power;
    image.position.set(-.53 + .087 * connect, .99 + .05 * connect, .105);
    prompt.position.set(.57 - .084 * connect, .96 + .05 * connect, -.07);
    image.rotation.y = .18 - .14 * connect;
    prompt.rotation.y = -.22 + .19 * connect;
    highlighted.material.opacity = .53 + power * .47;
    status.opacity = .6 + power * .4;
  };
}

function makeLlm(root, shadowMap) {
  const status = pedestal(root, violet, shadowMap);
  const colors = ['#d79af0', '#ac97f7', '#95def8'];
  const pillars = colors.map((color, index) => {
    const stack = new THREE.Group();
    stack.position.set((index - 1) * .56, .91, -.135 - index * .075);
    stack.rotation.y = .24;
    root.add(stack);
    box(stack, [.34, 1.19 - index * .105, .79], glass(color), 0, 0, 0, .099);
    for (let row = 0; row < 5; row++) {
      box(stack, [.19, .022, .021], light('#f4eaff', .86), 0, .32 - row * .139, .399, .01);
    }
    return stack;
  });
  const tokens = ['Plan', 'the', 'day'].map((word, index) => {
    const token = new THREE.Group();
    root.add(token);
    box(token, [.35, .19, .09], glass(colors[index], .9), 0, 0, 0, .041);
    const tag = texture(144, 64, (ctx, w) => {
      ctx.fillStyle = '#2c1c64';
      ctx.font = '600 36px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(word, w / 2, 44);
    });
    tintPlane(token, .293, .13, tag, 0, 0, .048);
    return token;
  });
  return (progress, power) => {
    status.opacity = .53 + power * .47;
    pillars.forEach((pillar, index) => {
      const wave = Math.max(0, 1 - Math.abs(progress - (index + 1) / 4) * 5) * power;
      pillar.position.y = .91 + wave * .17;
    });
    tokens.forEach((token, index) => {
      const step = Math.max(0, progress - index * .16);
      token.position.set(-.82 + index * .52 + .32 * power * Math.sin(step * Math.PI),
        .49 + .12 * Math.sin(step * Math.PI) * power, .53 + index * .09);
    });
  };
}

export function createTrainingScene(host, stationLabels) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return null;

  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.09;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera();
  camera.near = .1;
  camera.far = 40;
  const studio = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio, .06, .1, 40, { size: 128 });
  scene.environment = environment.texture;
  scene.environmentIntensity = .84;
  studio.dispose();
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight('#fff4fc', '#bca8ff', 1.1));
  for (const [x, color] of [[-4, '#ffd6f1'], [4, '#c6f5ff']]) {
    const spotlight = new THREE.DirectionalLight(color, 1.62);
    spotlight.position.set(x, 6, 4);
    scene.add(spotlight);
  }
  const shadowMap = texture(128, 128, (ctx, w, h) => {
    const blur = ctx.createRadialGradient(w / 2, h / 2, 9, w / 2, h / 2, w / 2);
    blur.addColorStop(0, '#342458');
    blur.addColorStop(.63, '#50387e78');
    blur.addColorStop(1, '#50387e00');
    ctx.fillStyle = blur;
    ctx.fillRect(0, 0, w, h);
  });
  const stations = [makeAlm, makeVlm, makeLlm].map(make => {
    const root = new THREE.Group();
    scene.add(root);
    return { root, animate: make(root, shadowMap) };
  });
  const label = new THREE.Vector3();
  const stage = host.parentElement;
  let time = 0;

  function render(elapsed = time) {
    time = elapsed;
    stations.forEach(({ animate }, index) => {
      const progress = THREE.MathUtils.clamp((elapsed - index * 1.48) / 1.48, 0, 1);
      animate(progress, Math.sin(progress * Math.PI));
    });
    renderer.render(scene, camera);
  }

  function resize() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    const mobile = matchMedia('(orientation: portrait) and (max-width: 720px)').matches;
    const tall = height / width >= 1.55;
    const back = tall ? -1.97 : -1.69;
    const front = tall ? 2.45 : 1.75;
    const positions = mobile ? [[-1.23, back], [1.23, back], [0, front]] : [[-2.67, 0], [0, 0], [2.67, 0]];
    stations.forEach(({ root }, index) => {
      root.position.set(positions[index][0], 0, positions[index][1]);
      root.scale.setScalar(mobile ? .88 : 1);
    });
    camera.position.set(0, mobile ? 7.12 : 5.25, 8.5);
    camera.lookAt(0, mobile ? .46 : .62, mobile ? .09 : 0);
    const aspect = width / height;
    const halfHeight = Math.max(mobile ? 2.02 : 1.53, (mobile ? 4.9 : 8.55) / aspect / 2);
    camera.left = -halfHeight * aspect;
    camera.right = -camera.left;
    const lift = mobile ? -.24 : 0;
    camera.bottom = -halfHeight + lift;
    camera.top = halfHeight + lift;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    renderer.setSize(width, height, false);
    stations.forEach(({ root }, index) => {
      label.set(0, .035, .91).applyMatrix4(root.matrixWorld).project(camera);
      const element = stationLabels[index];
      const labelX = THREE.MathUtils.clamp((label.x + 1) * width / 2, element.offsetWidth / 2, width - element.offsetWidth / 2);
      const labelY = Math.min((1 - label.y) * height / 2 + 5, height - element.offsetHeight);
      element.style.setProperty('--station-x', labelX + 'px');
      element.style.setProperty('--station-y', labelY + 'px');
    });
    render();
  }
  host.append(canvas);
  stage.classList.add('has-models');
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  return {
    canvas,
    render,
    dispose() {
      observer.disconnect();
      const geometries = new Set();
      const materials = new Set();
      const maps = new Set([shadowMap]);
      scene.traverse(object => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) materials.add(object.material);
        if (object.material?.map) maps.add(object.material.map);
      });
      geometries.forEach(resource => resource.dispose());
      materials.forEach(resource => resource.dispose());
      maps.forEach(resource => resource.dispose());
      environment.dispose();
      renderer.dispose();
      canvas.remove();
      stage.classList.remove('has-models');
    },
  };
}
