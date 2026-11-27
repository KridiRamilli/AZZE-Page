const viewport = document.querySelector('.viewport');
const container = document.querySelector('#lab');
const fallback = document.querySelector('#fallback');
const track = document.querySelector('.scroll-track');
const intro = document.querySelector('.intro');
const cue = document.querySelector('.cue');
const back = document.querySelector('.back');
const menu = document.querySelector('.menu');
const processor = document.querySelector('#processor');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

let lab;
let frame = 0;
let visible = !document.hidden;
let lastTime = -Infinity;
let lastProgress;
let lastAnimate;
let layoutDirty = true;
let width;
let height;
const clamp = value => Math.max(0, Math.min(1, value));
const easing = value => value * value * (3 - 2 * value);

function schedule() {
  if (!frame && visible) frame = requestAnimationFrame(render);
}

function render(time) {
  frame = 0;
  const raw = clamp(scrollY / Math.max(1, track.offsetHeight));
  const progress = motion.matches ? Number(raw >= .5) : easing(raw);
  const showIntro = progress < .44;
  const opacity = 1 - clamp(progress / .44);
  for (const item of [intro, cue]) {
    item.inert = !showIntro;
    item.style.opacity = opacity;
    item.style.visibility = showIntro ? 'visible' : 'hidden';
  }
  back.hidden = progress < .9;

  const resized = layoutDirty;
  if (resized) {
    width = container.clientWidth;
    height = container.clientHeight;
    lab?.resize(width, height);
    layoutDirty = false;
  }

  if (lab) {
    const animate = !motion.matches && progress < .95;
    const redraw = animate && time - lastTime > 55;
    if (redraw) lastTime = time;
    if (resized || redraw || progress !== lastProgress || animate !== lastAnimate) {
      lab.render(progress, time / 1000, animate, redraw);
      lastProgress = progress;
      lastAnimate = animate;
    }
    fallback.hidden = true;
    if (animate) schedule();
  } else {
    const mobile = width <= 720;
    const zoom = 1 + progress * (mobile ? 2.03 : 3.05);
    const chipY = height * (mobile ? .698 : .79);
    const offset = -(chipY - height / 2) * zoom * progress;
    fallback.style.transform = 'translateY(' + offset + 'px) scale(' + zoom + ')';
  }
}

new ResizeObserver(() => {
  layoutDirty = true;
  schedule();
}).observe(viewport);
addEventListener('scroll', schedule, { passive: true });
motion.addEventListener('change', schedule);
document.addEventListener('visibilitychange', () => {
  visible = !document.hidden;
  if (visible) schedule();
});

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

async function startLab() {
  const context = document.createElement('canvas').getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return;
  try {
    const { createLab } = await import('./lab.js');
    lab = createLab(container, context, () => {
      layoutDirty = true;
      schedule();
    });
    lab.canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      lab.dispose();
      lab.canvas.remove();
      lab = undefined;
      fallback.hidden = false;
      schedule();
    }, { once: true });
    layoutDirty = true;
    schedule();
  } catch (error) {
    console.warn('AZZE is using its static laboratory scene.', error);
  }
}

startLab();
