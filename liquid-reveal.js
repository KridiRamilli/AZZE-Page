import * as THREE from 'three';

// Refract the stationary Home view at the crest. The transparent area behind
// the wave lets the pastel overview underneath show through.
export function createLiquidReveal(renderer) {
  const size = new THREE.Vector2();
  const uniforms = {
    uHome: { value: null },
    uSize: { value: new THREE.Vector2() },
    uOrigin: { value: new THREE.Vector2() },
    uWave: { value: new THREE.Vector4() },
    uLift: { value: 0 },
  };
  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.ShaderMaterial({
    uniforms,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D uHome;
      uniform vec2 uSize, uOrigin;
      uniform vec4 uWave; // radius, feather, progress, strength
      uniform float uLift;

      void main() {
        vec2 delta = (vUv * uSize - uOrigin) / vec2(1.2, 1.);
        float distanceFromOrigin = length(delta);
        float angle = atan(delta.y, delta.x + 0.0001);
        float shape = .54 * sin(3. * angle - 2.8 * uWave.z)
                    + .28 * cos(5. * angle + 3.4 * uWave.z)
                    + .18 * sin(2. * angle + 1.1);
        float front = uWave.x + .72 * uWave.y * shape
                    * smoothstep(.85 * uWave.y, 3.4 * uWave.y, uWave.x);
        float edge = (distanceFromOrigin - front) / uWave.y;
        float pinned = (1. - smoothstep(.04, .20, uWave.z))
                     * (1. - smoothstep(0., uWave.y * .47, distanceFromOrigin));
        float reveal = (1. - smoothstep(-1., 1., edge)) * (1. - pinned);
        float swell = exp(-edge * edge * 1.9);
        float foldWidth = (edge + .62) * 1.75;
        float fold = exp(-foldWidth * foldWidth);
        float directionLight = .63 + .27 * sin(angle * 2. + 1.1) + .10 * cos(angle * 5.);
        vec2 radial = delta / max(distanceFromOrigin, 1.);
        vec2 offset = radial * (swell - .6 * fold) * uWave.y * .41 * uWave.w / uSize;
        vec2 homeUV = vUv + offset - vec2(0., uLift / uSize.y);
        vec4 home = texture2D(uHome, homeUV) * step(0., homeUV.y);
        vec4 base = home * (1. - reveal);

        // A pearly crest and a cyan fold behind it. The highlight is
        // premultiplied to match the transparent canvas framebuffer.
        float crestWidth = (edge - .08) * 7.;
        float crest = exp(-crestWidth * crestWidth);
        float pulse = smoothstep(0., .065, uWave.z) * (1. - smoothstep(.065, .245, uWave.z));
        float proximity = distanceFromOrigin / max(1., .53 * uWave.y);
        float contact = pulse * exp(-proximity * proximity) * .52;
        float sheen = uWave.w * (directionLight * (.31 * crest + .09 * swell) + .11 * fold) + contact;
        vec3 tint = mix(vec3(.53, .88, 1.), vec3(.96, .97, 1.), crest);
        gl_FragColor = vec4(tint * sheen, sheen) + base * (1. - sheen);
      }
    `,
  });
  const quad = new THREE.Mesh(geometry, material);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const camera = new THREE.Camera();

  function clearFrames() {
    uniforms.uHome.value?.dispose();
    uniforms.uHome.value = null;
  }

  return {
    draw(wave, renderView) {
      if (!uniforms.uHome.value) {
        renderer.getDrawingBufferSize(size);
        const texture = new THREE.FramebufferTexture(size.x, size.y);
        texture.minFilter = texture.magFilter = THREE.LinearFilter;
        renderView();
        renderer.copyFramebufferToTexture(texture);
        uniforms.uHome.value = texture;
      }
      uniforms.uSize.value.set(wave.width, wave.height);
      uniforms.uOrigin.value.set(wave.x, wave.height - wave.y);
      uniforms.uLift.value = wave.lift;
      uniforms.uWave.value.set(wave.radius, wave.feather, wave.progress, wave.strength);
      renderer.render(scene, camera);
    },
    clearFrames,
    dispose() {
      clearFrames();
      geometry.dispose();
      material.dispose();
    },
  };
}
