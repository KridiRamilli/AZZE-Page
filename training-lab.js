const trainingLab = document.querySelector('#training-lab');
const host = trainingLab.querySelector('.training-lab__entrance');
const stations = [...trainingLab.querySelectorAll('.training-lab__stations li')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const duration = 4.45;
let scene;
let prepared = false;
let loading = false;
let visible = false;
let played = false;
let frame = 0;
let lastTime;
let elapsed = 0;
let lastDraw = -Infinity;

trainingLab.setAttribute('data-entrance-ready', '');

function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
  lastTime = undefined;
  elapsed = 0;
  lastDraw = -Infinity;
}

function render(now) {
  if (lastTime !== undefined) elapsed += Math.min(.10, (now - lastTime) / 1000);
  lastTime = now;
  if (elapsed >= duration) {
    scene.render(duration);
    stop();
    return;
  }
  if (now - lastDraw >= 28) {
    scene.render(elapsed);
    lastDraw = now;
  }
  frame = requestAnimationFrame(render);
}

function update() {
  const active = visible && prepared && !motion.matches && !document.hidden;
  trainingLab.toggleAttribute('data-stations-active', active);
  if (!active) {
    stop();
    if (motion.matches) scene?.render(0);
    return;
  }
  if (played || !scene) return;
  played = true;
  frame = requestAnimationFrame(render);
}

async function loadScene() {
  if (loading || prepared) return;
  loading = true;
  try {
    const { createTrainingScene } = await import('./training-lab-scene.js');
    scene = createTrainingScene(host, stations);
    scene?.canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      stop();
      scene.dispose();
      scene = undefined;
    }, { once: true });
  } catch (error) {
    console.warn('The training lab is using its static illustration.', error);
  } finally {
    loading = false;
    prepared = true;
    update();
  }
}

new IntersectionObserver(([entry]) => {
  if (entry.intersectionRatio >= .18) loadScene();
  visible = entry.intersectionRatio >= .68;
  if (entry.intersectionRatio < .18) played = false;
  trainingLab.toggleAttribute('data-entrance-active', entry.intersectionRatio >= .18);
  update();
}, { threshold: [0, .18, .68] }).observe(trainingLab);

motion.addEventListener('change', update);
document.addEventListener('visibilitychange', update);
