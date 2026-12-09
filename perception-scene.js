import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function group(parent, x = 0, y = 0, z = 0) {
  const child = new THREE.Group();
  child.position.set(x, y, z);
  parent.add(child);
  return child;
}

function box(parent, material, width, height, depth, x, y, z, radius = .055) {
  return add(parent, new RoundedBoxGeometry(width, height, depth, 2, radius), material, x, y, z);
}

function disc(parent, material, radius, height, x, y, z) {
  return add(parent, new THREE.CylinderGeometry(radius, radius, height, 32), material, x, y, z);
}

function solid(color, metalness = .08, roughness = .28) {
  return new THREE.MeshPhysicalMaterial({ color, metalness, roughness, clearcoat: .72, clearcoatRoughness: .24 });
}

function glass(color, opacity) {
  return new THREE.MeshPhysicalMaterial({
    color, transparent: true, opacity, depthWrite: false, roughness: .19,
    clearcoat: 1, clearcoatRoughness: .14, metalness: .09,
  });
}

function glow(color) {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false });
}

function softShadow(parent) {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const distance = Math.hypot((i % size + .5) / size - .5, (Math.floor(i / size) + .5) / size - .5);
    pixels.set([46, 40, 101, 150 * Math.max(0, 1 - distance * 2) ** 1.65], i * 4);
  }
  const map = new THREE.DataTexture(pixels, size, size);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  const plane = add(parent, new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), 0, -.355, 0);
  plane.rotation.x = -Math.PI / 2;
  return plane;
}

function figure(parent, palette, jacket, x, z, seated = false) {
  const body = group(parent, x, seated ? .3 : 0, z);
  const legs = [-.071, .071].map(offset =>
    box(body, palette.ink, .105, .31, .124, offset, .157, 0, .039));
  box(body, jacket, .28, .315, .174, 0, .455, 0, .078);
  const arms = [-1, 1].map(side => {
    const arm = box(body, jacket, .074, .263, .092, side * .182, .454, .018, .032);
    arm.rotation.z = side * .14;
    return arm;
  });
  add(body, new THREE.SphereGeometry(.108, 20, 14), palette.skin, 0, .732, 0);
  add(body, new THREE.SphereGeometry(.109, 18, 12, 0, Math.PI * 2, 0, 1.08),
    palette.ink, 0, .742, -.012);
  return { body, legs, arms };
}

function bay(root, palette, accent, floor) {
  box(root, palette.pearl, 2.91, .15, 2.68, 0, .08, 0, .095);
  box(root, floor, 2.82, .07, 2.57, 0, .175, 0, .068);
  box(root, palette.rail, 2.62, .021, .027, 0, .14, 1.334, .009);
  box(root, accent, 1.55, .027, .033, 0, .106, 1.337, .011);
  return group(root, 0, .213, 0);
}

function makeRestaurant(root, palette) {
  const room = bay(root, palette, palette.roseLight, palette.roseFloor);
  box(room, palette.roseGlass, 2.66, 1.3, .055, 0, .695, -1.14);
  box(room, palette.roseGlass, .052, 1.24, 1.15, -1.29, .66, -.56);
  box(room, palette.roseGlass, .052, 1.24, .71, 1.29, .66, -.78);
  for (const x of [-1.29, -.43, .43, 1.29]) {
    box(room, palette.rail, .067, 1.42, .075, x, .71, -1.115);
  }
  for (const z of [-.85, -.42, .01, .44, .87]) {
    box(room, palette.roseSeam, 2.6, .004, .011, 0, .001, z, .002);
  }
  box(room, palette.rose, 2.77, .15, .96, 0, 1.42, -.745, .073);
  box(room, palette.snow, 2.7, .036, .909, 0, 1.501, -.747, .025);
  box(room, palette.roseLight, 2.56, .021, .025, 0, 1.368, -.255, .01);
  for (const x of [-.86, .86]) {
    disc(room, palette.chrome, .022, .192, x, 1.269, -.42);
    disc(room, palette.brass, .149, .061, x, 1.154, -.42);
    disc(room, palette.warmLight, .115, .013, x, 1.117, -.42);
  }
  const table = group(room, 0, 0, .29);
  disc(table, palette.pearl, .27, .065, 0, .046, 0);
  disc(table, palette.chrome, .074, .49, 0, .27, 0);
  disc(table, palette.rose, .56, .105, 0, .558, 0);
  disc(table, palette.roseFloor, .531, .019, 0, .615, 0);
  for (const side of [-1, 1]) {
    const x = side * .734;
    box(table, palette.chrome, .29, .30, .31, x, .153, 0, .066);
    box(table, palette.rose, .38, .082, .37, x, .315, 0, .062);
    box(table, palette.rose, .087, .40, .37, x + side * .158, .497, 0, .04);
    const guest = figure(table, palette, side < 0 ? palette.cream : palette.violet, x, 0, true);
    guest.body.rotation.y = -side * Math.PI / 2;
    disc(table, palette.snow, .12, .018, side * .32, .624, .065);
    disc(table, palette.cyanGlass, .045, .09, side * .27, .661, -.118);
  }
  disc(table, palette.warmLight, .034, .13, 0, .681, .05);
  return { target: table, center: [0, .48, 0], size: [1.47, .83, 1.02] };
}

function makeRetail(root, palette) {
  const room = bay(root, palette, palette.cyanLight, palette.blueFloor);
  box(room, palette.cyanGlass, 2.64, 1.62, .07, 0, .815, -1.15);
  box(room, palette.cyanGlass, .06, 1.58, .83, 1.26, .798, -.72);
  box(room, palette.rail, 2.66, .068, .087, 0, 1.631, -1.13);
  box(room, palette.skyLight, 2.42, .014, .024, 0, 1.59, -1.079, .008);
  const shelf = group(room, -.59, 0, -.85);
  box(shelf, palette.rail, 1.3, 1.47, .14, 0, .735, -.14);
  const products = [palette.violet, palette.cream, palette.rose, palette.cyan, palette.snow];
  for (let row = 0; row < 4; row++) {
    const y = .17 + row * .35;
    box(shelf, palette.blueFloor, 1.38, .05, .51, 0, y, 0, .025);
    box(shelf, palette.skyLight, 1.26, .009, .014, 0, y - .019, .255, .005);
    for (let column = 0; column < 5; column++) {
      const x = -.5 + column * .25;
      const material = products[(row * 2 + column) % products.length];
      const height = .15 + (column % 3) * .018;
      box(shelf, material, .156, height, .18, x, y + .029 + height / 2, .089, .023);
      box(shelf, palette.snow, .096, .033, .009, x, y + .097, .18, .005);
    }
  }
  for (const x of [.33, 1.22]) {
    box(room, palette.pearl, .112, 1.62, .11, x, .825, .35, .037);
    box(room, palette.cyanLight, .025, 1.27, .016, x, .85, .414, .01);
  }
  box(room, palette.cyan, 1.04, .14, .21, .775, 1.65, .35);
  box(room, palette.cyanLight, .75, .022, .12, .775, .021, .43, .011);
  const shopper = figure(room, palette, palette.cyan, .778, .78);
  shopper.body.rotation.y = Math.PI * .9;
  return {
    target: shopper.body, center: [0, .43, 0], size: [.48, .89, .34],
    move(time) {
      const pace = time * Math.PI / 5;
      const stride = Math.sin(time * 4.2) * Math.abs(Math.cos(pace));
      shopper.body.position.z = .58 - .29 * Math.sin(pace);
      shopper.body.position.y = .014 * Math.abs(stride);
      shopper.body.rotation.y = Math.PI * THREE.MathUtils.smoothstep(Math.cos(pace), -.22, .22);
      shopper.legs.forEach((leg, index) => {
        const swing = (index ? 1 : -1) * stride;
        leg.rotation.x = .27 * swing;
        shopper.arms[index].rotation.x = -.20 * swing;
      });
    },
  };
}

function makeWarehouse(root, palette) {
  const room = bay(root, palette, palette.violetLight, palette.slateFloor);
  for (const x of [-1.28, .12, 1.28]) {
    box(room, palette.pearl, .092, 1.48, .11, x, .75, -1.13);
  }
  box(room, palette.violetGlass, 2.65, 1.42, .064, 0, .737, -1.15);
  box(room, palette.rail, .99, 1.3, .094, .69, .699, -1.116);
  for (let level = 0; level < 10; level++) {
    box(room, palette.chrome, .916, .026, .035, .69, .159 + level * .116, -1.056, .011);
  }
  box(room, palette.violet, 2.75, .12, .45, 0, 1.43, -.99);
  box(room, palette.violetLight, 2.52, .025, .024, 0, 1.39, -.75);
  const pallet = group(room, -.7, .012, -.58);
  for (const z of [-.3, 0, .3]) box(pallet, palette.chrome, .97, .085, .126, 0, .048, z, .026);
  for (let row = 0; row < 2; row++) {
    for (const x of [-.23, .23]) {
      box(pallet, row ? palette.cream : palette.rose, .43, .33, .59, x, .252 + row * .352, 0, .042);
      box(pallet, palette.snow, .074, .303, .012, x, .256 + row * .352, .299, .009);
    }
  }
  const lift = group(room, .41, 0, .58);
  lift.rotation.y = -.77;
  box(lift, palette.gold, .59, .28, .81, 0, .23, -.079, .108);
  box(lift, palette.ink, .33, .105, .34, 0, .416, -.12, .045);
  const wheels = [];
  for (const side of [-1, 1]) {
    for (const z of [-.35, .258]) {
      const wheel = group(lift, side * .28, .148, z);
      wheel.rotation.z = Math.PI / 2;
      disc(wheel, palette.ink, .153, .147, 0, 0, 0);
      disc(wheel, palette.chrome, .074, .151, 0, 0, 0);
      wheels.push(wheel);
    }
    box(lift, palette.chrome, .059, .625, .063, side * .219, .65, -.366, .019);
    box(lift, palette.chrome, .056, .699, .072, side * .186, .417, .353, .023);
    box(lift, palette.ink, .069, .046, .466, side * .178, .093, .552, .017);
  }
  box(lift, palette.gold, .566, .076, .492, 0, .967, -.17, .037);
  box(lift, palette.chrome, .429, .059, .062, 0, .756, .358, .019);
  box(lift, palette.warmLight, .13, .036, .032, 0, .306, .336, .01);
  for (const x of [-1.33, 1.32]) box(room, palette.warmLight, .022, .012, 1.4, x, .014, .47, .006);
  box(room, palette.warmLight, 1.57, .013, .023, .49, .014, 1.222, .009);
  return {
    target: lift, center: [0, .46, 0], size: [.88, 1, 1.12],
    move(time) {
      lift.position.x = .48 + .23 * Math.sin(time * Math.PI / 5);
      wheels.forEach(wheel => { wheel.rotation.y = time * .93; });
    },
  };
}

function makeScanner(world, palette) {
  const mount = group(world);
  disc(mount, palette.pearl, .25, .15, 0, .075, 0);
  disc(mount, palette.chrome, .053, 2.19, 0, 1.16, 0);
  disc(mount, palette.pearl, .123, .13, 0, 2.24, 0);
  const head = group(mount, 0, 2.39, 0);
  box(head, palette.chrome, .57, .40, .81, 0, 0, -.12, .12);
  box(head, palette.pearl, .61, .092, .95, 0, .20, -.084, .044);
  for (const side of [-1, 1]) {
    box(head, palette.snow, .022, .108, .50, side * .281, .035, -.10, .017);
    box(head, palette.cyanLight, .016, .037, .16, side * .295, .033, .022, .008);
  }
  const lens = disc(head, palette.ink, .174, .13, 0, -.012, .345);
  lens.rotation.x = Math.PI / 2;
  const rim = add(head, new THREE.TorusGeometry(.131, .014, 12, 40), palette.cyanLight, 0, -.012, .42);
  rim.renderOrder = 3;
  const lensGlass = disc(head, palette.cyanGlass, .123, .030, 0, -.012, .418);
  lensGlass.rotation.x = Math.PI / 2;
  const beam = add(world, new THREE.CylinderGeometry(.023, .48, 1, 30, 1, true),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { strength: { value: 0 } },
      vertexShader: `
        varying vec2 surface;
        varying vec3 normalDirection;
        varying vec3 eyeDirection;
        void main() {
          vec4 view = modelViewMatrix * vec4(position, 1.);
          surface = uv;
          normalDirection = normalize(normalMatrix * normal);
          eyeDirection = normalize(-view.xyz);
          gl_Position = projectionMatrix * view;
        }
      `,
      fragmentShader: `
        uniform float strength;
        varying vec2 surface;
        varying vec3 normalDirection;
        varying vec3 eyeDirection;
        void main() {
          float axialFade = smoothstep(.02, .25, surface.y);
          float rim = pow(1. - abs(dot(normalize(normalDirection), normalize(eyeDirection))), 2.);
          gl_FragColor = vec4(.08, .58, .86, strength * axialFade * (.4 + .6 * rim));
          #include <colorspace_fragment>
        }
      `,
    }));
  return { mount, head, beam };
}

function placeLabel(label, point, camera, width, height) {
  point.project(camera);
  label.style.left = `${(point.x + 1) * width / 2}px`;
  label.style.top = `${(1 - point.y) * height / 2}px`;
}

function placeDetection(label, model, camera, width, height, strength, point) {
  if (strength < .015) {
    label.style.opacity = 0;
    return;
  }
  let left = width, right = 0, top = height, bottom = 0;
  for (let corner = 0; corner < 8; corner++) {
    point.set(
      model.center[0] + (corner & 1 ? .5 : -.5) * model.size[0],
      model.center[1] + (corner & 2 ? .5 : -.5) * model.size[1],
      model.center[2] + (corner & 4 ? .5 : -.5) * model.size[2],
    ).applyMatrix4(model.target.matrixWorld).project(camera);
    const x = (point.x + 1) * width / 2;
    const y = (1 - point.y) * height / 2;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  label.style.left = `${left}px`;
  label.style.top = `${top}px`;
  label.style.width = `${right - left}px`;
  label.style.height = `${bottom - top}px`;
  label.style.opacity = strength;
}

export function createPerceptionScene(host, detections, zones) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, .045);
  scene.environment = environment.texture;
  scene.environmentIntensity = .93;
  room.dispose();
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight('#ecebff', '#73668f', 1.19));
  const key = new THREE.DirectionalLight('#fff1f8', 2.53);
  key.position.set(-4, 8, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -6.6, right: 6.6, top: 5.85, bottom: -5.85, near: .1, far: 22 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = .029;
  key.shadow.intensity = .60;
  scene.add(key);
  const rimLight = new THREE.DirectionalLight('#9ae9ff', .96);
  rimLight.position.set(5, 5, -4);
  scene.add(rimLight);

  const palette = {
    pearl: solid('#b4a9d8', .29), snow: solid('#e2d8f1', .1), chrome: solid('#7b6a9b', .64),
    rail: solid('#685780', .57), plinth: solid('#786b9b', .52, .24),
    roseFloor: solid('#cba5bc', .12, .34), blueFloor: solid('#9aaecb', .15, .24),
    slateFloor: solid('#928ab4', .23, .28), roseSeam: solid('#966880', .24, .43),
    ink: solid('#2b2348', .12, .42), rose: solid('#ad67a9', .17), violet: solid('#8369c1'),
    cyan: solid('#5799b8'), cream: solid('#edc487'), gold: solid('#e6a139', .31), skin: solid('#ce9a79', .04),
    brass: solid('#d1ab82', .62), roseGlass: glass('#be80b7', .39),
    cyanGlass: glass('#70b0dd', .51), violetGlass: glass('#8074c5', .54),
    cyanLight: glow('#79e8ff'), skyLight: glow('#c6e9ff'), roseLight: glow('#ffc1e8'),
    violetLight: glow('#c5b4ff'), warmLight: glow('#ffe3a4'),
  };
  const world = group(scene);
  const plinth = box(world, palette.plinth, 1, .28, 1, 0, -.184, 0, .12);
  const rim = box(world, palette.chrome, 1, .047, 1, 0, -.065, 0, .067);
  const deck = box(world, palette.snow, 1, .102, 1, 0, .004, 0, .075);
  const shadow = softShadow(scene);
  const roots = Array.from({ length: 3 }, () => group(world));
  const supports = roots.map(root => box(root, palette.plinth, 2.74, 1, 2.5, 0, -.5, 0, .10));
  const models = [makeRestaurant(roots[0], palette), makeRetail(roots[1], palette), makeWarehouse(roots[2], palette)];
  const { mount, head, beam } = makeScanner(world, palette);
  const scanRing = add(world, new THREE.RingGeometry(.88, .96, 72),
    new THREE.MeshBasicMaterial({ color: '#78e9ff', transparent: true, depthWrite: false, toneMapped: false }));
  scanRing.rotation.x = -Math.PI / 2;
  world.traverse(object => {
    if (!object.isMesh || !object.material.isMeshPhysicalMaterial || object.material.transparent) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });
  for (const moving of [head, models[1].target, models[2].target]) {
    moving.traverse(object => { object.castShadow = false; });
  }
  for (const model of models) {
    const contact = add(model.target, new THREE.PlaneGeometry(model.size[0] * 1.78, model.size[2] * 1.61),
      new THREE.MeshBasicMaterial({ map: shadow.material.map, transparent: true, depthWrite: false }), 0, .006, 0);
    contact.rotation.x = -Math.PI / 2;
  }
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 80);
  const sight = new THREE.Vector3();
  const screen = new THREE.Vector3();
  const lens = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const focus = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let width = 1, height = 1, halfHeight = 1;
  let compact = false;
  let lastTime = 0, lastExit = 0, lastMotion = true;

  function render(time, exit = 0, animate = true) {
    lastTime = time;
    lastExit = exit;
    lastMotion = animate;
    const cycle = animate ? time % 10.5 / 3.5 : .34;
    const index = Math.floor(cycle);
    const step = cycle - index;
    const sweep = THREE.MathUtils.smoothstep(step, 0, .29);
    const readout = THREE.MathUtils.smoothstep(step, .25, .38) * (1 - THREE.MathUtils.smoothstep(step, .9, 1));
    models.forEach((model, i) => {
      model.move?.(animate ? time : 0);
      model.target.updateWorldMatrix(true, false);
      focus[i].set(...model.center).applyMatrix4(model.target.matrixWorld);
    });
    sight.copy(focus[(index + 2) % 3]).lerp(focus[index], sweep);
    head.lookAt(sight);
    lens.set(0, -.012, .439);
    head.localToWorld(lens);
    direction.subVectors(lens, sight);
    beam.position.copy(lens).lerp(sight, .5);
    beam.quaternion.setFromUnitVectors(up, screen.copy(direction).normalize());
    beam.scale.set(1, direction.length(), 1);
    beam.material.uniforms.strength.value = (.15 + .18 * readout) * (1 - exit);
    const pulse = animate ? (step * 2.45) % 1 : .45;
    scanRing.position.set(sight.x, roots[index].position.y + .227, sight.z);
    scanRing.scale.setScalar(.30 + .55 * pulse + .22 * exit);
    scanRing.material.opacity = (.38 + .2 * exit) * readout * (1 - pulse);

    const level = compact ? .77 : 1.04;
    screen.set(exit * sight.x * .82, THREE.MathUtils.lerp(level, sight.y, exit * .65), exit * sight.z * .82);
    camera.lookAt(screen);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(halfHeight / camera.position.distanceTo(screen)));
    camera.zoom = 1 + .83 * exit;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    roots.forEach((root, i) => {
      placeLabel(zones[i], screen.set(0, .105, 1.53).applyMatrix4(root.matrixWorld), camera, width, height);
      zones[i].style.opacity = 1 - THREE.MathUtils.smoothstep(exit, .05, .40);
      placeDetection(detections[i], models[i], camera, width, height, i === index ? readout * (1 - exit) : 0, screen);
    });
    renderer.render(scene, camera);
    screen.copy(sight).project(camera);
    return { x: (screen.x + 1) / 2, y: (1 - screen.y) / 2 };
  }

  function resize() {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    compact = width / height < .90;
    const layout = compact
      ? [[-1.54, -1.38, .23], [1.56, -.96, .16], [.37, 2.02, .06]]
      : [[-3.17, -.63, .18], [0, .01, .26], [3.22, .67, .07]];
    layout.forEach(([x, z, rise], index) => {
      roots[index].position.set(x, .055 + rise, z);
      supports[index].scale.y = rise;
      supports[index].position.y = -rise / 2;
    });
    mount.position.set(compact ? -2.63 : -4.63, .06, .66);
    const baseWidth = compact ? 6.34 : 10.26;
    const baseDepth = compact ? 6.83 : 4.59;
    plinth.scale.set(baseWidth, 1, baseDepth);
    rim.scale.set(baseWidth - .07, 1, baseDepth - .07);
    deck.scale.set(baseWidth - .18, 1, baseDepth - .18);
    shadow.scale.set(baseWidth + 2.6, baseDepth + 1.94, 1);
    shadow.position.z = .22;
    const aspect = width / height;
    // Frame the resting scene between its headings while keeping the entire viewport available for the push-in.
    const framedHeight = height * (compact ? .63 : height < 480 ? .51 : .55);
    const framedAspect = Math.min(width, 1440) / framedHeight;
    halfHeight = Math.max(compact ? 3.54 : 2.36, (compact ? 3.88 : 5.85) / framedAspect) * height / framedHeight;
    camera.aspect = aspect;
    camera.position.set(compact ? 1.45 : 4.4, compact ? 11.5 : 8.9, 18.8);
    renderer.setSize(width, height, false);
    renderer.shadowMap.needsUpdate = true;
    render(lastTime, lastExit, lastMotion);
  }

  host.prepend(canvas);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  return {
    canvas, render,
    dispose() {
      observer.disconnect();
      const materials = new Set(Object.values(palette));
      scene.traverse(object => {
        object.geometry?.dispose();
        if (object.material) materials.add(object.material);
      });
      const maps = new Set();
      materials.forEach(material => {
        if (material.map) maps.add(material.map);
        material.dispose();
      });
      maps.forEach(map => map.dispose());
      environment.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
