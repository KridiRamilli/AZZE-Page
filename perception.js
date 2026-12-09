const section = document.querySelector('.perception');
const stage = section.querySelector('.perception-stage');
const host = stage.querySelector('.vision-models');
const diorama = host.parentElement;
const detections = [...stage.querySelectorAll('.vision-tracking')];
const zones = [...stage.querySelectorAll('.vision-zone')];
const trainingLab = document.querySelector('#training-lab');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const supportsReveal = CSS.supports('mask-image', 'radial-gradient(circle, transparent, #000)');

let scene;
let visible = false;
let frame = 0;
let departureFrame = 0;
let departure = 0;
let elapsed = 0;
let previousTime;
let lastDraw = -Infinity;

function render(time) {
  if (previousTime !== undefined) elapsed += Math.min(.10, (time - previousTime) / 1000);
  previousTime = time;
  if (time - lastDraw >= 32) {
    scene.render(elapsed);
    lastDraw = time;
  }
  frame = requestAnimationFrame(render);
}

function updatePlayback() {
  const enabled = !motion.matches;
  const active = enabled && visible && departure === 0 && !document.hidden;
  section.toggleAttribute('data-prepared', enabled);
  section.toggleAttribute('data-suspended', !active);
  if (active) {
    section.setAttribute('data-started', '');
    if (scene && !frame) {
      lastDraw = -Infinity;
      frame = requestAnimationFrame(render);
    }
    return;
  }
  cancelAnimationFrame(frame);
  frame = 0;
  previousTime = undefined;
  if (motion.matches) scene?.render(0, 0, false);
}

function smoothProgress(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function updateScanReveal(progress, target) {
  const reveal = smoothProgress((progress - .40) / .58);
  const open = supportsReveal && !!target && reveal > 0 && progress < 1;
  stage.classList.toggle('is-scan-reveal', open);
  if (!open) return;

  const { clientWidth: width, clientHeight: height } = stage;
  const center = smoothProgress((progress - .61) / .32);
  const screenX = diorama.offsetLeft + diorama.clientWidth * target.x;
  const screenY = diorama.offsetTop + diorama.clientHeight * target.y;
  const x = screenX + (width * .5 - screenX) * center;
  const y = screenY + (height * .5 - screenY) * center;
  const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  const feather = Math.min(width, height) * (.054 + reveal * .035);
  const radius = (reach + feather * 1.1) * reveal;
  stage.style.setProperty('--vision-reveal-x', x + 'px');
  stage.style.setProperty('--vision-reveal-y', y + 'px');
  stage.style.setProperty('--vision-reveal-inner', Math.max(0, radius - feather) + 'px');
  stage.style.setProperty('--vision-reveal-outer', radius + feather * .42 + 'px');
  stage.style.setProperty('--vision-reveal-feather', feather + 'px');
  stage.style.setProperty('--vision-reveal-light', smoothProgress(reveal * 7) * (1 - smoothProgress((reveal - .64) / .36)));
}

function updateDeparture() {
  departureFrame = 0;
  const distance = scrollY - section.offsetTop;
  const travel = Math.max(1, trainingLab.offsetTop - section.offsetTop);
  const progress = motion.matches || distance <= 1 ? 0 : distance >= travel - 1 ? 1 : distance / travel;
  if (progress === departure && (progress === 0 || progress === 1)) return;

  const wasStable = departure === 0;
  departure = progress;
  if (wasStable !== (progress === 0)) updatePlayback();
  section.toggleAttribute('data-camera-complete', progress === 1);
  if (progress === 0 || progress === 1) {
    updateScanReveal(progress);
    stage.style.removeProperty('--vision-handoff');
    stage.style.removeProperty('--vision-copy');
    trainingLab.style.removeProperty('--vision-lab-offset');
    if (progress === 0) scene?.render(elapsed, 0, !motion.matches);
    return;
  }

  stage.style.setProperty('--vision-handoff', smoothProgress((progress - .56) / .44));
  stage.style.setProperty('--vision-copy', 1 - smoothProgress(progress / .36));
  const offset = (distance - travel) * smoothProgress((progress - .13) / .26);
  trainingLab.style.setProperty('--vision-lab-offset', offset + 'px');
  const target = scene?.render(elapsed, smoothProgress(progress / .87), true);
  updateScanReveal(progress, target);
}

function scheduleDeparture() {
  if (!departureFrame) departureFrame = requestAnimationFrame(updateDeparture);
}

const preload = new IntersectionObserver(async ([entry]) => {
  if (!entry.isIntersecting) return;
  preload.disconnect();
  try {
    const { createPerceptionScene } = await import('./perception-scene.js');
    scene = createPerceptionScene(host, detections, zones);
    if (!scene) return;
    scene.render(elapsed, departure, !motion.matches);
    scene.canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      section.classList.remove('has-vision-scene');
      scene.dispose();
      scene = undefined;
      updateScanReveal(departure);
      cancelAnimationFrame(frame);
      frame = 0;
    }, { once: true });
    section.classList.add('has-vision-scene');
    updatePlayback();
  } catch (error) {
    console.warn('AZZE Vision is using its image fallback.', error);
  }
}, { rootMargin: '50% 0px' });
preload.observe(stage);

new IntersectionObserver(([entry]) => {
  visible = entry.intersectionRatio >= .96;
  updatePlayback();
}, { threshold: .96 }).observe(stage);

motion.addEventListener('change', () => {
  if (motion.matches) section.removeAttribute('data-started');
  updatePlayback();
  scheduleDeparture();
});
addEventListener('scroll', scheduleDeparture, { passive: true });
addEventListener('resize', scheduleDeparture);
document.addEventListener('visibilitychange', updatePlayback);
updatePlayback();
scheduleDeparture();
