const viewport = document.querySelector('.viewport');
const lab = document.querySelector('#lab');
const art = document.querySelector('#lab-art');
const passage = document.querySelector('.azze-passage');
const emblem = art.querySelector('.azze-object');
const descentFallback = emblem.querySelector('.azze-descent-fallback');
const track = document.querySelector('.scroll-track');
const intro = document.querySelector('.intro');
const cue = document.querySelector('.cue');
const wave = document.querySelector('.wave');
const back = document.querySelector('.back');
const menu = document.querySelector('.menu');
const processor = document.querySelector('#processor');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

let frame = 0;
let framing;
let scene;
let lastDraw = -Infinity;
let lastProgress;
const clamp = value => Math.max(0, Math.min(1, value));

function schedule() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(render);
}

function render(time) {
  frame = 0;
  const raw = clamp(scrollY / Math.max(1, track.offsetHeight));
  const progress = motion.matches ? Number(raw >= .5) : raw;
  const moved = progress !== lastProgress;
  if (moved) {
    const opacity = 1 - clamp(progress / .38);
    for (const item of [intro, cue]) {
      item.inert = opacity === 0;
      item.style.opacity = opacity;
      item.style.visibility = opacity === 0 ? 'hidden' : 'visible';
    }
    back.hidden = progress < .9;
    wave.style.opacity = opacity;
    lastProgress = progress;
  }

  if (scene) {
    if (moved || time - lastDraw >= 24 || motion.matches) {
      scene.render(progress, motion.matches ? 0 : time / 1000);
      const entry = clamp((progress - .57) / .18);
      passage.style.opacity = entry * entry * (3 - 2 * entry);
      lab.classList.add('has-emblem-scene');
      lastDraw = time;
    }
    if (!motion.matches) schedule();
    return;
  }

  if (progress === 0) {
    art.style.transform = 'none';
    return;
  }
  const { centerX, centerY, targetX, targetY, maxZoom } = framing;
  const zoom = 1 + progress * (maxZoom - 1);
  const aimX = centerX + progress * (targetX - centerX);
  const aimY = centerY + progress * (targetY - centerY);
  art.style.transform = 'translate(' + (centerX - aimX * zoom) + 'px, '
    + (centerY - aimY * zoom) + 'px) scale(' + zoom + ')';
}

function measure() {
  const { offsetWidth: width, offsetHeight: height } = art;
  const emblemWidth = Math.max(1, emblem.offsetWidth);
  const emblemHeight = Math.max(1, emblem.offsetHeight);
  const maxZoom = Math.max(1, Math.min(width * .95 / emblemWidth, height * .81 / emblemHeight));
  const chartWidth = descentFallback.offsetWidth;
  const chartHeight = descentFallback.offsetHeight;
  // The fallback SVG uses a 1000 × 260 viewBox, with its minimum at (510, 218).
  const fit = Math.min(chartWidth / 1000, chartHeight / 260);
  const chartLeft = emblem.offsetLeft - emblemWidth / 2 + descentFallback.offsetLeft + (chartWidth - 1000 * fit) / 2;
  const chartTop = emblem.offsetTop - emblemHeight + descentFallback.offsetTop + (chartHeight - 260 * fit) / 2;
  framing = {
    centerX: width / 2,
    centerY: height / 2,
    targetX: chartLeft + 510 * fit,
    targetY: chartTop + 218 * fit,
    maxZoom,
  };
  scene?.resize(width, height);
  lastDraw = -Infinity;
  schedule();
}

new ResizeObserver(measure).observe(viewport);
addEventListener('scroll', schedule, { passive: true });
motion.addEventListener('change', schedule);
document.addEventListener('visibilitychange', schedule);
measure();

document.addEventListener('click', event => {
  const link = event.target.closest('a[href="#processor"], a[href="#home"]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const approach = link.hash === '#processor';
  const fromMenu = menu.contains(link);
  menu.open = false;
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  scrollTo({ top: approach ? track.offsetHeight : 0, behavior: motion.matches ? 'instant' : 'smooth' });
  if (approach) processor.focus({ preventScroll: true });
  else if (fromMenu || link === back) document.querySelector('.brand').focus({ preventScroll: true });
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
document.addEventListener('pointerdown', event => {
  if (!menu.contains(event.target)) menu.open = false;
});
if (location.hash === '#processor') scrollTo(0, track.offsetHeight);
schedule();

lab.classList.add('loading-emblem');
import('./emblem-scene.js')
  .then(({ createEmblemScene }) => createEmblemScene(lab))
  .then(world => {
    if (!world) {
      lab.classList.remove('loading-emblem');
      return;
    }
    scene = world;
    world.canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      world.dispose();
      scene = undefined;
      passage.style.opacity = '0';
      lab.classList.remove('has-emblem-scene', 'loading-emblem');
      schedule();
    }, { once: true });
    measure();
  })
  .catch(error => {
    lab.classList.remove('loading-emblem');
    console.warn('AZZE is using the static emblem.', error);
  });
