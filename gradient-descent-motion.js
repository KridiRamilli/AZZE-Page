import * as THREE from 'three';

const NODE_PROGRESS = [.15, .29, .45, .60, .75, 1];
const DESCENT_SECONDS = 10.5;
const CYCLE_SECONDS = DESCENT_SECONDS + .32;
const AMBIENT_RIPPLE_SECONDS = 3.6;
const RING_SEGMENTS = 64;
const RADIUS_SAMPLES = 128;
const MAX_RADIUS = .23;

export const descentNodeRadius = index => index === 5 ? .041 : .063 - index * .0055;

/** Local-only glow: none of these effects alter the scene lighting or logo. */
export function createDescentMotion({
  group, surface, normalAt, onSurface, pathUV, minimumV, glowTexture,
}) {
  const motion = new THREE.Group();
  motion.name = 'gradient-descent-motion';
  group.add(motion);

  const pink = new THREE.Color('#ffd0f2');
  const cyan = new THREE.Color('#adffff');
  const planeNormal = new THREE.Vector3(0, 0, 1);
  const coreGeometry = new THREE.SphereGeometry(1, 20, 12);
  const minimumGeometry = new THREE.SphereGeometry(1, 72, 48);
  const contactGeometry = new THREE.PlaneGeometry(1, 1);
  const glowOptions = {
    map: glowTexture, transparent: true, depthWrite: false, toneMapped: false,
  };

  function createMarker(name, radius, haloSize, color, geometry = coreGeometry) {
    const core = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      color: '#ffffff', transparent: true, opacity: .93,
      depthWrite: false, toneMapped: false,
    }));
    core.name = name;
    core.scale.setScalar(radius);
    core.renderOrder = 6;

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      ...glowOptions, color, opacity: .38, blending: THREE.AdditiveBlending,
    }));
    halo.name = `${name}-halo`;
    halo.scale.setScalar(haloSize);
    halo.renderOrder = 4;

    const contact = new THREE.Mesh(contactGeometry, new THREE.MeshBasicMaterial({
      ...glowOptions, color, opacity: .6, blending: THREE.AdditiveBlending,
    }));
    contact.name = `${name}-contact`;
    contact.scale.set(haloSize * 1.3, haloSize * .85, 1);
    contact.renderOrder = 3;

    const shadow = new THREE.Mesh(contactGeometry, new THREE.MeshBasicMaterial({
      ...glowOptions, color: '#6a469b', opacity: .24,
    }));
    shadow.name = `${name}-contact-shadow`;
    shadow.scale.set(radius * 2.7, radius * 1.8, 1);
    shadow.renderOrder = 4;
    motion.add(core, halo, contact, shadow);
    return { core, halo, contact, shadow, radius, haloSize };
  }

  function placeMarker(marker, progress) {
    const [u, v] = pathUV(progress);
    const p = surface(u, v);
    const normal = normalAt(u, v);
    marker.core.position.copy(p).addScaledVector(normal, marker.radius);
    marker.halo.position.copy(marker.core.position);
    marker.contact.position.copy(p).addScaledVector(normal, .002);
    marker.contact.quaternion.setFromUnitVectors(planeNormal, normal);
    marker.shadow.position.copy(p).addScaledVector(normal, .003);
    marker.shadow.quaternion.copy(marker.contact.quaternion);
  }

  const nodes = NODE_PROGRESS.map((progress, index) => {
    const color = pink.clone().lerp(cyan, progress);
    const radius = descentNodeRadius(index);
    const marker = createMarker(
      `descent-node-${index + 1}`, radius, index > 3 ? .28 : .34, color,
      progress === 1 ? minimumGeometry : coreGeometry,
    );
    placeMarker(marker, progress);
    return { ...marker, progress };
  });
  const minimum = nodes[nodes.length - 1];
  const minimumScale = new THREE.Vector3();

  const traveler = createMarker('descent-traveler', .021, .15, '#ffffff');
  traveler.core.renderOrder = 7;
  traveler.contact.scale.set(.18, .12, 1);

  // Cache all ring radii once. Only the existing position buffers are updated
  // during arrival, with no per-frame geometry, material, or vector creation.
  const verticesPerRing = RING_SEGMENTS + 1;
  const stride = verticesPerRing * 3;
  const minimumU = pathUV(1)[0];
  const ringSamples = new Float32Array((RADIUS_SAMPLES + 1) * stride);
  for (let sample = 0; sample <= RADIUS_SAMPLES; sample++) {
    const radius = MAX_RADIUS * sample / RADIUS_SAMPLES;
    for (let i = 0; i <= RING_SEGMENTS; i++) {
      const angle = i / RING_SEGMENTS * Math.PI * 2;
      const p = onSurface(
        minimumU + Math.cos(angle) * radius,
        minimumV + Math.sin(angle) * radius * .95,
        .005,
      );
      p.toArray(ringSamples, sample * stride + i * 3);
    }
  }

  function makeRing(name, opacity) {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(stride);
    const attribute = new THREE.BufferAttribute(positions, 3);
    attribute.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', attribute);
    const material = new THREE.LineBasicMaterial({
      color: '#b7ffff', transparent: true, opacity,
      depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
    });
    const line = new THREE.Line(geometry, material);
    line.name = name;
    line.frustumCulled = false;
    line.renderOrder = 2;
    motion.add(line);
    return { line, attribute, positions };
  }

  function setRadius(ring, radius) {
    const sample = THREE.MathUtils.clamp(radius / MAX_RADIUS, 0, 1) * RADIUS_SAMPLES;
    const first = Math.floor(sample);
    const second = Math.min(first + 1, RADIUS_SAMPLES);
    const mix = sample - first;
    const offsetA = first * stride;
    const offsetB = second * stride;
    for (let i = 0; i < stride; i++) {
      const a = ringSamples[offsetA + i];
      ring.positions[i] = a + (ringSamples[offsetB + i] - a) * mix;
    }
    ring.attribute.needsUpdate = true;
  }

  const contours = [.032, .071, .12, .18, .23].map((radius, index) => {
    const opacity = .35 - index * .057;
    const ring = makeRing(`descent-minimum-contour-${index + 1}`, opacity);
    setRadius(ring, radius);
    return { line: ring.line, opacity };
  });
  const ripples = Array.from({ length: 3 }, (_, index) => {
    const ring = makeRing(`descent-arrival-ripple-${index + 1}`, 0);
    setRadius(ring, 0);
    ring.line.visible = false;
    return ring;
  });
  const ambientRipples = Array.from({ length: 2 }, (_, index) => {
    const ring = makeRing(`descent-ambient-ripple-${index + 1}`, 0);
    ring.line.visible = false;
    return ring;
  });

  function update(time, steady = 0, traceProgress) {
    const elapsed = Number.isFinite(time) ? Math.max(0, time) : 0;
    const movement = 1 - steady;
    const tracing = traceProgress !== undefined;
    const phase = tracing ? traceProgress * DESCENT_SECONDS : elapsed % CYCLE_SECONDS;
    const progress = Math.min(phase / DESCENT_SECONDS, 1);
    const fadeIn = THREE.MathUtils.smoothstep(phase, 0, .22);
    const fadeOut = 1 - THREE.MathUtils.smoothstep(phase, DESCENT_SECONDS + .04, CYCLE_SECONDS);
    const visibility = fadeIn * fadeOut * movement;
    if (movement > 0) placeMarker(traveler, progress);
    traveler.core.material.opacity = visibility;
    traveler.halo.material.opacity = visibility * (tracing ? 1 : .78);
    traveler.halo.scale.setScalar(traveler.haloSize * (tracing ? 1.5 : 1));
    traveler.contact.material.opacity = visibility * .76;
    traveler.shadow.material.opacity = visibility * .14;
    traveler.halo.material.color.copy(pink).lerp(cyan, progress);
    traveler.contact.material.color.copy(traveler.halo.material.color);

    nodes.forEach(node => {
      const pass = node.progress * DESCENT_SECONDS;
      const delta = phase - pass;
      const afterPass = !tracing && elapsed >= pass && delta < -CYCLE_SECONDS / 2 ? delta + CYCLE_SECONDS : delta;
      const spread = afterPass < 0 ? .32 : .8;
      const pulse = Math.exp(-Math.pow(afterPass / spread, 2)) * movement;
      const settledGlow = node === minimum ? steady : 0;
      const presence = node === minimum ? 1 : movement;
      node.core.material.opacity = (.90 + pulse * .10) * presence + settledGlow * .08;
      node.halo.material.opacity = (.37 + pulse * .43) * presence + settledGlow * .10;
      node.contact.material.opacity = (.57 + pulse * .33) * presence + settledGlow * .17;
      node.shadow.material.opacity = .24 * presence;
      node.halo.scale.setScalar(node.haloSize * (1 + pulse * .18));
    });

    for (const { line, opacity } of contours) line.material.opacity = opacity * (1 + .42 * steady);

    ambientRipples.forEach((ring, index) => {
      ring.line.visible = elapsed > 0;
      if (!ring.line.visible) return;
      const t = (elapsed / AMBIENT_RIPPLE_SECONDS + index * .5) % 1;
      setRadius(ring, .026 + .185 * t);
      ring.line.material.opacity = (.27 + .09 * steady) * Math.sin(Math.PI * t) ** 2;
    });

    ripples.forEach((ring, index) => {
      const sinceFirstArrival = elapsed - DESCENT_SECONDS - index * .32;
      const age = sinceFirstArrival % CYCLE_SECONDS;
      const duration = 2.65;
      const active = !tracing && sinceFirstArrival >= 0 && age < duration && movement > 0;
      ring.line.visible = active;
      if (!active) return;
      const t = age / duration;
      const radius = .012 + (MAX_RADIUS - .012) * (1 - Math.pow(1 - t, 1.4));
      setRadius(ring, radius);
      ring.line.material.opacity = .4 * THREE.MathUtils.smoothstep(t, 0, .08) * Math.pow(1 - t, 1.6) * movement;
    });
  }

  update(0);
  // The owning scene disposes traversed geometries and materials. The shared
  // glowTexture remains owned by the caller.
  return {
    update,
    getMinimumPosition(target) {
      return minimum.core.getWorldPosition(target);
    },
    getMinimumRadius() {
      return minimum.core.getWorldScale(minimumScale).y;
    },
    setHorizontalScale(scale) {
      // The chart narrows on phones, while the sphere retains its round shape.
      minimum.core.scale.x = minimum.radius / scale;
    },
  };
}
