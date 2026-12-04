const section = document.querySelector('.perception');
const stage = section.querySelector('.perception-stage');
const push = section.querySelector('.perception-push');
const panorama = section.querySelector('.perception-panorama');
const still = panorama.querySelector('img');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

let visible = false;
let optics;
let loadingOptics = false;
let frame = 0;
let runStarted;
let totalTime = 0;
let lastDraw = -Infinity;

function render(time) {
  frame = 0;
  if (runStarted === undefined || !optics) return;
  if (time - lastDraw >= 31) {
    optics.render((totalTime + Math.max(0, time - runStarted)) / 1000);
    lastDraw = time;
  }
  frame = requestAnimationFrame(render);
}

function updatePlayback() {
  const enabled = !motion.matches;
  const active = enabled && visible && !document.hidden;
  section.toggleAttribute('data-prepared', enabled);
  section.toggleAttribute('data-suspended', !active);

  if (active) {
    section.setAttribute('data-started', '');
    runStarted ??= performance.now();
    if (optics && !frame) {
      lastDraw = -Infinity;
      frame = requestAnimationFrame(render);
    }
  } else if (runStarted !== undefined) {
    totalTime += performance.now() - runStarted;
    runStarted = undefined;
    cancelAnimationFrame(frame);
    frame = 0;
  }
}

async function prepareOptics() {
  if (loadingOptics || motion.matches) return;
  loadingOptics = true;
  try {
    const [{ createPerceptionOptics }] = await Promise.all([
      import('./perception-optics.js'),
      still.decode(),
    ]);
    if (motion.matches) {
      loadingOptics = false;
      return;
    }
    optics = createPerceptionOptics(panorama, still);
    if (!optics) return;
    optics.canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      section.classList.remove('has-optics');
      optics.dispose();
      optics = undefined;
    }, { once: true });
    section.classList.add('has-optics');
    updatePlayback();
  } catch (error) {
    console.warn('AZZE Vision is using its SVG optics.', error);
  }
}

const observer = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) prepareOptics();
  visible = entry.intersectionRatio >= .96;
  updatePlayback();
}, { threshold: [0, .96] });

observer.observe(stage);
motion.addEventListener('change', () => {
  if (motion.matches) {
    section.removeAttribute('data-started');
    updatePlayback();
    totalTime = 0;
    if (optics) optics.render(0);
    return;
  }
  if (visible) prepareOptics();
  updatePlayback();
});
document.addEventListener('visibilitychange', updatePlayback);
updatePlayback();

if (!CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)')) {
  const copy = section.querySelector('.perception-copy');
  let zoomFrame = 0;
  function updateZoom() {
    zoomFrame = 0;
    if (motion.matches) {
      push.style.removeProperty('transform');
      copy.style.removeProperty('opacity');
      copy.style.removeProperty('translate');
      return;
    }
    const distance = Math.max(1, section.offsetHeight - stage.offsetHeight);
    const progress = Math.max(0, Math.min(1, -section.getBoundingClientRect().top / distance));
    const style = getComputedStyle(section);
    const maxScale = Number(style.getPropertyValue('--vision-zoom'));
    const rise = parseFloat(style.getPropertyValue('--vision-rise'));
    push.style.transform = 'translateY(' + rise * progress + 'svh) scale(' + (1 + progress * (maxScale - 1)) + ')';
    const titleProgress = Math.max(0, Math.min(1, (progress - .24) / .48));
    copy.style.opacity = 1 - titleProgress;
    copy.style.translate = '0 ' + (-20 * titleProgress) + 'px';
  }
  function scheduleZoom() {
    if (!zoomFrame) zoomFrame = requestAnimationFrame(updateZoom);
  }
  addEventListener('scroll', scheduleZoom, { passive: true });
  addEventListener('resize', scheduleZoom);
  motion.addEventListener('change', scheduleZoom);
  scheduleZoom();
}
