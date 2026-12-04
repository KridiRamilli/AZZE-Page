import * as THREE from 'three';

const width = 1672;
const height = 941;
const pivot = new THREE.Vector3(491, -303, 2);
const lensOnHead = new THREE.Vector3(539 - pivot.x, -310 - pivot.y, 0);
const headOutline = [
  [463, 277], [467, 270], [475, 266], [485, 266], [498, 269],
  [551, 287], [563, 293], [565, 297], [560, 306], [555, 317],
  [548, 325], [541, 329], [532, 327], [519, 323], [505, 315],
  [476, 302], [468, 296], [466, 287], [463, 283],
];

function cameraHeadGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(headOutline[0][0], -headOutline[0][1]);
  headOutline.slice(1).forEach(([x, y]) => shape.lineTo(x, -y));
  const geometry = new THREE.ShapeGeometry(shape);
  const positions = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let index = 0; index < positions.count; index++) {
    uv.setXY(index, positions.getX(index) / width, 1 + positions.getY(index) / height);
  }
  return geometry;
}

function createCameraHead(scene, image) {
  const texture = new THREE.Texture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  const sky = new THREE.Mesh(cameraHeadGeometry(), new THREE.ShaderMaterial({
    uniforms: { plate: { value: texture } },
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 photoUv;
      void main() {
        photoUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D plate;
      varying vec2 photoUv;
      void main() {
        vec3 left = texture2D(plate, vec2(.27, photoUv.y)).rgb;
        vec3 right = texture2D(plate, vec2(.347, photoUv.y)).rgb;
        gl_FragColor = vec4(mix(left, right, smoothstep(.27, .347, photoUv.x)), 1.);
        #include <colorspace_fragment>
      }
    `,
  }));
  sky.renderOrder = 1;
  scene.add(sky);

  const headGeometry = cameraHeadGeometry();
  headGeometry.translate(-pivot.x, -pivot.y, 0);
  const head = new THREE.Mesh(headGeometry, new THREE.MeshBasicMaterial({
    map: texture, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
  }));
  head.position.copy(pivot);
  head.renderOrder = 3;
  scene.add(head);
  return { head, texture };
}

function createBeam(scene) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      lens: { value: new THREE.Vector2() },
      target: { value: new THREE.Vector2() },
      time: { value: 0 },
      strength: { value: 1 },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform vec2 lens, target;
      varying vec2 beamUv;
      void main() {
        beamUv = uv;
        vec2 axis = target - lens;
        vec2 across = normalize(vec2(-axis.y, axis.x));
        float spread = mix(3., .24 * length(axis), uv.x);
        vec2 p = lens + axis * uv.x + (uv.y - .5) * spread * across;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0., 1.);
      }
    `,
    fragmentShader: `
      uniform float time, strength;
      varying vec2 beamUv;
      void main() {
        float x = beamUv.x;
        float y = abs(beamUv.y * 2. - 1.);
        float edge = 1. - smoothstep(.45, 1., y);
        float rays = .80 + .20 * cos(beamUv.y * 49. + x * 4. - time * .8);
        float falloff = (1. - smoothstep(.12, 1., x)) * exp(-x * 1.65);
        vec3 color = mix(vec3(.10, .48, .98), vec3(.44, .91, 1.), falloff * .77);
        gl_FragColor = vec4(color, edge * rays * falloff * strength);
        #include <colorspace_fragment>
      }
    `,
  });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  beam.renderOrder = 2;
  beam.frustumCulled = false;
  scene.add(beam);
  return material.uniforms;
}

function skyWaves(scene) {
  const points = [];
  const coordinates = [];
  const steps = 92;
  const rows = 21;
  for (let side = 0; side < 2; side++) {
    for (let row = 0; row < rows; row++) {
      const v = row / (rows - 1);
      for (let step = 0; step < steps; step++) {
        const u = step / (steps - 1);
        const x = side ? 1050 + 657 * u : -42 + 517 * u;
        const ridge = side
          ? 349 - 301 * (u * u * (3 - 2 * u)) + 27 * Math.sin(u * 7.4)
          : 85 + 164 * Math.sin(u * Math.PI * .56);
        const breadth = side ? 26 + 45 * u : 13 + 75 * (1 - u);
        const y = ridge + (v - .5) * breadth;
        points.push(x, -y, 0);
        coordinates.push(u, v, side);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('ribbon', new THREE.Float32BufferAttribute(coordinates, 3));
  const uniforms = { time: { value: 0 }, scale: { value: 1 } };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `
      attribute vec3 ribbon;
      uniform float time, scale;
      varying vec3 tint;
      varying float alpha;
      void main() {
        float u = ribbon.x;
        float v = ribbon.y;
        float side = ribbon.z;
        float flow = sin(u * 11. - time * .61 + v * 4.);
        float ridge = .5 + .5 * sin(v * 4. + u * 9. - time * 1.15);
        vec3 p = position;
        p.y += flow * mix(2., 9., side) * (sin(v * 6.) * .35 + .65);
        p.x += sin(v * 8. + u * 11.5 - time * .48) * 3.;
        float edge = sin(v * 3.141593);
        float taper = mix(1. - smoothstep(.16, .93, u), smoothstep(.02, .55, u), side);
        alpha = pow(max(0., edge), .73) * taper * (.20 + ridge * .58);
        tint = mix(vec3(.025, .19, .82), vec3(.025, .64, 1.), side * (.37 + ridge * .48));
        gl_PointSize = max(1., (1.4 + ridge * 2.4 + side * .65) * scale);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }
    `,
    fragmentShader: `
      varying vec3 tint;
      varying float alpha;
      void main() {
        float distance = length(gl_PointCoord - .5);
        float halo = 1. - smoothstep(.11, .5, distance);
        float core = 1. - smoothstep(.045, .25, distance);
        gl_FragColor = vec4(mix(tint, vec3(.48, .86, 1.), core * .5), alpha * halo);
        #include <colorspace_fragment>
      }
    `,
  });
  const ribbons = new THREE.Points(geometry, material);
  ribbons.frustumCulled = false;
  scene.add(ribbons);
  return uniforms;
}

const scanStops = [
  [0, 819, 364],
  [1.4, 744, 381],
  [3.5, 826, 376],
  [6.2, 1028, 402],
  [7.2, 994, 403],
  [9, 819, 364],
];

export function createPerceptionOptics(panorama, image) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return null;

  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, width, 0, -height, .01, 30);
  camera.position.z = 10;
  const waves = skyWaves(scene);
  const { head, texture } = createCameraHead(scene, image);
  const beam = createBeam(scene);
  const lens = new THREE.Vector3();
  let lastTime = 0;

  function render(time) {
    lastTime = time;
    const scan = time % scanStops.at(-1)[0];
    const index = scanStops.findIndex((stop, index) => index > 0 && scan <= stop[0]);
    const [start, x, y] = scanStops[index - 1];
    const [end, nextX, nextY] = scanStops[index];
    const progress = THREE.MathUtils.smoothstep(scan, start, end);
    const targetX = THREE.MathUtils.lerp(x, nextX, progress);
    const targetY = THREE.MathUtils.lerp(y, nextY, progress);
    head.rotation.y = (targetX - 819) * .00074;
    head.rotation.z = (364 - targetY) * .00074;
    lens.copy(lensOnHead).applyEuler(head.rotation).add(pivot);
    beam.lens.value.set(lens.x, lens.y);
    beam.target.value.set(targetX + Math.sin(time * .39) * 5, -targetY);
    beam.time.value = time;
    beam.strength.value = (.68 + .046 * Math.sin(time * 1.41)) * (1 - (targetX - 800) * .0011);
    waves.time.value = time;
    renderer.render(scene, camera);
  }

  function resize() {
    renderer.setSize(panorama.clientWidth, panorama.clientHeight, false);
    waves.scale.value = panorama.clientWidth * renderer.getPixelRatio() / width;
    render(lastTime);
  }
  panorama.insertBefore(canvas, panorama.querySelector('.perception-effects'));
  const observer = new ResizeObserver(resize);
  observer.observe(panorama);
  resize();

  return {
    canvas,
    render,
    dispose() {
      observer.disconnect();
      scene.traverse(item => {
        item.geometry?.dispose();
        item.material?.dispose();
      });
      texture.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
