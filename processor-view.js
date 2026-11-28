import {
  DirectionalLight, HemisphereLight, NeutralToneMapping, OrthographicCamera,
  PMREMGenerator, Scene, SRGBColorSpace, Texture, Vector2, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function createProcessorView(modelUrl) {
  const canvas = document.createElement('canvas');
  canvas.className = 'processor-canvas';
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return null;

  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearAlpha(0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = .96;

  const scene = new Scene();
  const environmentSource = new RoomEnvironment();
  const generator = new PMREMGenerator(renderer);
  const environment = generator.fromScene(environmentSource, .045, .1, 100, { size: 128 });
  environmentSource.dispose();
  generator.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = .67;
  const key = new DirectionalLight('#fff4ff', 1.74);
  key.position.set(5, 8, 4.5);
  const fill = new DirectionalLight('#c8d6ff', .58);
  fill.position.set(-6, 5, 1);
  const rim = new DirectionalLight('#e6d9ff', .68);
  rim.position.set(2, 7, -4);
  scene.add(key, fill, rim, new HemisphereLight('#f7f0ff', '#b5a8e0', 1.07));

  // The final offline frame carries the studio reflections at the handoff camera.
  const capture = new Texture();
  capture.colorSpace = SRGBColorSpace;
  const frameUniform = { value: capture };
  const cropUniform = { value: new Vector2(1, 1) };
  let lastImage;

  function useCapturedFinish(material) {
    material.toneMapped = false;
    material.onBeforeCompile = shader => {
      shader.uniforms.azzeFrame = frameUniform;
      shader.uniforms.azzeCrop = cropUniform;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform vec2 azzeCrop;\nvarying vec2 azzeCaptureUv;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nazzeCaptureUv = 0.5 + gl_Position.xy / gl_Position.w * azzeCrop * 0.5;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D azzeFrame;\nvarying vec2 azzeCaptureUv;')
        .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, texture2D(azzeFrame, azzeCaptureUv).rgb, 0.95);\n#include <opaque_fragment>');
    };
  }

  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 125);
  const dispose = () => {
    scene.traverse(object => {
      object.geometry?.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(material => material?.dispose());
    });
    capture.dispose();
    environment.dispose();
    renderer.dispose();
  };
  try {
    const { scene: model } = await new GLTFLoader().loadAsync(modelUrl);
    model.traverse(object => {
      if (object.isMesh) {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach(useCapturedFinish);
      }
    });
    scene.add(model);
  } catch (error) {
    dispose();
    throw error;
  }

  function draw(width, height, layout, finalImage) {
    if (lastImage !== finalImage) {
      capture.image = finalImage;
      capture.needsUpdate = true;
      lastImage = finalImage;
    }
    const cover = Math.max(width / layout.width, height / layout.height);
    const unit = layout.camera.width / (layout.width * cover);
    cropUniform.value.set(width / (layout.width * cover), height / (layout.height * cover));
    camera.left = -width * unit / 2;
    camera.right = width * unit / 2;
    camera.top = height * unit / 2;
    camera.bottom = -height * unit / 2;
    camera.position.fromArray(layout.camera.position);
    camera.lookAt(...layout.camera.target);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  }

  return { canvas, draw, dispose };
}
