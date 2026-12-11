import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createGradientDescent } from '../gradient-descent.js';

// Canvas textures are created by the real component; rendering remains the
// browser's responsibility. This stub supplies only its drawing surface.
const originalDocument = globalThis.document;
globalThis.document = {
  createElement(tag) {
    assert.equal(tag, 'canvas');
    return {
      width: 0,
      height: 0,
      getContext(type) {
        assert.equal(type, '2d');
        return {
          createRadialGradient() { return { addColorStop() {} }; },
          measureText() { return { width: 0 }; },
          fillRect() {}, beginPath() {}, roundRect() {}, stroke() {}, fillText() {},
        };
      },
    };
  },
};
test.after(() => {
  if (originalDocument === undefined) delete globalThis.document;
  else globalThis.document = originalDocument;
});

const NODE_PROGRESS = [.15, .29, .45, .60, .75, 1];
const up = new THREE.Vector3(0, 0, 1);

function fixture(t) {
  const scene = new THREE.Scene();
  const component = createGradientDescent(scene);
  t.after(() => {
    component.dispose();
    const geometries = new Set(), materials = new Set();
    scene.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) materials.add(object.material);
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
  });
  return { scene, component, group: component.group };
}

function matching(group, regex) {
  const objects = [];
  group.traverse(object => { if (regex.test(object.name)) objects.push(object); });
  return objects;
}

function transformSnapshot(object) {
  return {
    position: object.position.toArray(),
    quaternion: object.quaternion.toArray(),
    scale: object.scale.toArray(),
    visible: object.visible,
  };
}

function assertContact(group, core, trajectory, progress) {
  const contact = group.getObjectByName(`${core.name}-contact`);
  const normal = up.clone().applyQuaternion(contact.quaternion);
  const radius = core.scale.x;
  const actual = core.position.clone().sub(contact.position);
  const expected = normal.clone().multiplyScalar(radius - .002);
  assert(actual.distanceTo(expected) < 1e-9, `${core.name} must touch its tangent contact plane`);
  // The visible spline lies .004 above the surface; the contact plane is .002.
  const projectedContact = contact.position.clone().addScaledVector(normal, .002);
  assert(projectedContact.distanceTo(trajectory.getPoint(progress)) < .001,
    `${core.name} contact must sit on the independently rendered trajectory`);
}

test('integration adds one independent group without changing existing logo, camera or scene', t => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#a6b3ef');
  const logo = new THREE.Mesh(new THREE.BoxGeometry(2, 3, .2), new THREE.MeshPhysicalMaterial({
    color: '#b1a7fa', transmission: .4, roughness: .17,
  }));
  logo.name = 'existing-logo';
  logo.position.set(.2, 1.6, -.1);
  logo.rotation.set(.02, .15, -.04);
  logo.scale.set(.9, 1.1, 1);
  const camera = new THREE.PerspectiveCamera(34, 1672 / 941, .025, 110);
  camera.position.set(0, 2.33, 10.7);
  camera.lookAt(0, 1.53, 0);
  camera.updateMatrixWorld();
  scene.add(logo, camera);
  const logoBefore = transformSnapshot(logo);
  const materialBefore = { color: logo.material.color.toArray(), transmission: logo.material.transmission, roughness: logo.material.roughness };
  const cameraBefore = { ...transformSnapshot(camera), projection: camera.projectionMatrix.toArray() };
  const backgroundBefore = scene.background.toArray();
  const existingPositionBuffer = Array.from(logo.geometry.attributes.position.array);

  const component = createGradientDescent(scene);
  const desktopTarget = component.getMinimumPosition(new THREE.Vector3());
  component.update(5.25);
  component.resize(393 / 852);
  const portraitTarget = component.getMinimumPosition(new THREE.Vector3());
  assert(Math.abs(portraitTarget.x - desktopTarget.x * .62) < 1e-9);
  assert.equal(portraitTarget.y, desktopTarget.y);
  assert.equal(portraitTarget.z, desktopTarget.z);
  const minimumScale = component.group.getObjectByName('descent-node-6').getWorldScale(new THREE.Vector3());
  assert(Math.abs(minimumScale.x - minimumScale.y) < 1e-9);
  assert.equal(minimumScale.y, minimumScale.z);
  component.resize(393 / 852, 393);
  const fittedTarget = component.getMinimumPosition(new THREE.Vector3());
  const fittedPlot = component.group.getObjectByName('descent-plot');
  assert(fittedTarget.distanceTo(portraitTarget) < 1e-9);
  assert(fittedPlot.scale.x < 1);
  assert.equal(fittedPlot.scale.x, fittedPlot.scale.y);
  assert.equal(fittedPlot.scale.y, fittedPlot.scale.z);
  component.update(11.2);
  component.resize(1672 / 941);
  assert.deepEqual(component.getMinimumPosition(new THREE.Vector3()).toArray(), desktopTarget.toArray());
  component.dispose();

  assert.equal(scene.children.length, 3);
  assert.deepEqual(scene.children.slice(0, 2), [logo, camera]);
  assert.equal(scene.children[2], component.group);
  assert.deepEqual(transformSnapshot(logo), logoBefore);
  assert.deepEqual({ color: logo.material.color.toArray(), transmission: logo.material.transmission, roughness: logo.material.roughness }, materialBefore);
  assert.deepEqual(Array.from(logo.geometry.attributes.position.array), existingPositionBuffer);
  assert.deepEqual({ ...transformSnapshot(camera), projection: camera.projectionMatrix.toArray() }, cameraBefore);
  assert.deepEqual(scene.background.toArray(), backgroundBefore);
  t.after(() => {
    const geometries = new Set(), materials = new Set();
    scene.traverse(object => { if (object.geometry) geometries.add(object.geometry); if (object.material) materials.add(object.material); });
    geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose());
  });
});

test('six fixed nodes retain their positions while exactly one smaller particle travels and illuminates them', t => {
  const { component, group } = fixture(t);
  const nodes = matching(group, /^descent-node-\d+$/);
  const travelers = matching(group, /^descent-traveler$/);
  assert.equal(nodes.length, 6);
  assert.equal(travelers.length, 1);
  const traveler = travelers[0];
  assert(traveler.scale.x < Math.min(...nodes.map(node => node.scale.x)));
  const fixedPositions = nodes.map(node => node.position.toArray());
  const start = traveler.position.clone();
  const firstHalo = group.getObjectByName('descent-node-1-halo');
  const lastHalo = group.getObjectByName('descent-node-6-halo');
  const baseline = firstHalo.material.opacity;

  component.update(.15 * 10.5);
  assert(firstHalo.material.opacity > baseline + .3);
  assert(lastHalo.material.opacity < firstHalo.material.opacity - .3);
  component.update(5.25);
  assert(traveler.position.distanceTo(start) > 1);
  const trajectory = matching(group, /^descent-trajectory$/)[0].geometry.parameters.path;
  nodes.forEach((node, index) => assertContact(group, node, trajectory, NODE_PROGRESS[index]));
  assertContact(group, traveler, trajectory, .5);
  component.update(10.5);
  assert(lastHalo.material.opacity > .7);
  assert(traveler.position.distanceTo(nodes[5].position) < .03);
  component.update(11.5);
  assert(traveler.material.opacity > .9);
  assert(traveler.position.distanceTo(start) < 1.3);
  assert.deepEqual(nodes.map(node => node.position.toArray()), fixedPositions);
  component.update(10.5 + .32);
  assert.equal(traveler.material.opacity, 0);
  assert(traveler.position.distanceTo(start) < 1e-12);
});

test('arrival launches three expanding surface ripples and reuses their buffers across the seamless loop', t => {
  const { component, group } = fixture(t);
  const ripples = matching(group, /^descent-arrival-ripple-\d+$/);
  const ambient = matching(group, /^descent-ambient-ripple-\d+$/);
  assert.equal(ripples.length, 3);
  assert.equal(ambient.length, 2);
  assert(ripples.every(ripple => !ripple.visible));
  assert(ambient.every(ripple => !ripple.visible));
  const ripple = ripples[0];
  const geometry = ripple.geometry, attribute = geometry.attributes.position;
  function diameter() {
    const xs = Array.from(attribute.array).filter((_, index) => index % 3 === 0);
    return Math.max(...xs) - Math.min(...xs);
  }
  component.update(10.4);
  assert(ripples.every(ring => !ring.visible));
  assert(ambient.some(ring => ring.visible && ring.material.opacity > .1));
  const ambientRadius = ambient[0].geometry.attributes.position.getX(0);
  component.update(10.7);
  assert.equal(ripple.visible, true);
  assert(ripple.material.opacity > 0);
  const smallDiameter = diameter();
  component.update(11.3);
  assert(ripples.every(ring => ring.visible));
  assert.notEqual(ambient[0].geometry.attributes.position.getX(0), ambientRadius);
  assert(diameter() > smallDiameter * 1.5);
  assert.equal(ripple.geometry, geometry);
  assert.equal(ripple.geometry.attributes.position, attribute);
  for (const ring of ripples) assert(Array.from(ring.geometry.attributes.position.array).every(Number.isFinite));
  component.update(13.99);
  assert(ripples.every(ring => !ring.visible));
  component.update(14.02);
  assert(ripples.every(ring => !ring.visible));
  assert(ambient.some(ring => ring.visible && ring.material.opacity > .1));
});

test('terrain has a real base and four distinct curved layers whose motion leaves their boundaries fixed', t => {
  const { component, group } = fixture(t);
  const layers = matching(group, /^descent-(?:base|layer-\d+)$/);
  assert.equal(layers.length, 5);
  assert.equal(new Set(layers.map(layer => layer.geometry)).size, 5);
  const savedPositions = layers.map(layer => Array.from(layer.geometry.attributes.position.array));
  const depthRanges = [];
  for (const layer of layers) {
    const { geometry, material } = layer;
    assert.equal(geometry.isBufferGeometry, true);
    assert(geometry.index.count > 1000);
    assert.equal(material.isShaderMaterial, true);
    assert.equal(material.transparent, true);
    assert.equal(material.depthWrite, false);
    const uv = geometry.attributes.terrainUV;
    const depth = geometry.attributes.layerT;
    const weights = geometry.attributes.motionWeight;
    const normals = geometry.attributes.normal;
    let maxWeight = 0, normalMin = Infinity, normalMax = -Infinity;
    let vMin = Infinity, vMax = -Infinity;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = uv.getY(i), edge = depth.getX(i), weight = weights.getX(i);
      assert(Number.isFinite(weight) && weight >= 0);
      if (Math.abs(u) > .99999 || edge < .00001 || edge > .99999) {
        assert(Math.abs(weight) < 1e-10, `${layer.name} must not move a boundary vertex`);
      }
      maxWeight = Math.max(maxWeight, weight);
      normalMin = Math.min(normalMin, normals.getX(i)); normalMax = Math.max(normalMax, normals.getX(i));
      vMin = Math.min(vMin, v); vMax = Math.max(vMax, v);
    }
    assert(maxWeight > .1, `${layer.name} must allow subtle interior movement`);
    assert(normalMax - normalMin > .1, `${layer.name} must have curved normals`);
    depthRanges.push([vMin, vMax]);
  }
  assert.equal(new Set(depthRanges.map(range => range.join(','))).size, 5);
  component.update(8.5);
  layers.forEach((layer, index) => {
    assert.equal(layer.material.uniforms.clock.value, 8.5);
    assert.deepEqual(Array.from(layer.geometry.attributes.position.array), savedPositions[index]);
  });
});

test('time zero provides deterministic static reduced-motion state after animation has run', t => {
  const { component, group } = fixture(t);
  const nodes = matching(group, /^descent-node-\d+$/);
  const positions = nodes.map(node => node.position.toArray());
  component.update(11.4);
  component.update(0);
  assert.equal(group.getObjectByName('descent-traveler').material.opacity, 0);
  assert(matching(group, /^descent-arrival-ripple-\d+$/).every(ripple => !ripple.visible));
  const haloOpacities = nodes.map(node => group.getObjectByName(`${node.name}-halo`).material.opacity);
  component.update(0);
  assert.deepEqual(nodes.map(node => node.position.toArray()), positions);
  assert.deepEqual(nodes.map(node => group.getObjectByName(`${node.name}-halo`).material.opacity), haloOpacities);
  matching(group, /^descent-(?:base|layer-\d+)$/).forEach(layer => assert.equal(layer.material.uniforms.clock.value, 0));
});

test('the close-up keeps the sphere steady while only the ambient ripples expand', t => {
  const { component, group } = fixture(t);
  component.resize(390 / 844, 390);
  const position = component.getMinimumPosition(new THREE.Vector3()).clone();
  const radius = component.getMinimumRadius();
  const minimum = group.getObjectByName('descent-node-6');
  const halo = group.getObjectByName('descent-node-6-halo');
  const traveler = group.getObjectByName('descent-traveler');
  const captionLeader = group.getObjectByName('descent-caption-leader');
  const arrival = matching(group, /^descent-arrival-ripple-/);
  const ambient = matching(group, /^descent-ambient-ripple-/);
  const terrainClock = group.getObjectByName('descent-base').material.uniforms.clock;

  assert(Math.abs(radius - .041 * .78) < 1e-9);
  component.update(10.4, .9);
  component.update(10.6, 1);
  const steady = [minimum.material.opacity, halo.material.opacity, ...halo.scale.toArray()];
  assert(steady[0] > .95);
  assert.equal(traveler.material.opacity, 0);
  assert.equal(captionLeader.visible, false);
  assert(arrival.every(ripple => !ripple.visible));
  assert(ambient.some(ripple => ripple.visible && ripple.material.opacity > .1));
  const rippleEdge = ambient[0].geometry.attributes.position.getX(0);

  component.update(14.1, 1);
  assert.deepEqual([minimum.material.opacity, halo.material.opacity, ...halo.scale.toArray()], steady);
  assert.deepEqual(component.getMinimumPosition(new THREE.Vector3()).toArray(), position.toArray());
  assert.equal(terrainClock.value, 10.4);
  assert.notEqual(ambient[0].geometry.attributes.position.getX(0), rippleEdge);
  assert(arrival.every(ripple => !ripple.visible));

  component.update(0, 1);
  assert(ambient.every(ripple => !ripple.visible));

  component.update(10.6);
  assert(traveler.material.opacity > 0);
  assert.equal(captionLeader.visible, true);
  assert(arrival.some(ripple => ripple.visible));
});
