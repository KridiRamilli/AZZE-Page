import { createChapterScroll } from './chapter-scroll.js';
import { createProductShowcase } from './product-showcase.js';

const journey = document.querySelector('.journey');
const viewport = journey.querySelector('.viewport');
const lab = document.querySelector('#lab');
const art = document.querySelector('#lab-art');
const emblem = art.querySelector('.azze-object');
const descentFallback = emblem.querySelector('.azze-descent-fallback');
const track = document.querySelector('.scroll-track');
const everything = document.querySelector('.everything');
const leads = everything.querySelector('.everything-leads');
const messages = [...everything.querySelectorAll('.everything-messages span')];
const leadParts = [...leads.querySelectorAll('g')].map(group => [...group.children]);
const products = document.querySelector('#products');
const trainingLab = document.querySelector('#training-lab');
const productPanels = [...document.querySelectorAll('.product-panel')];
const showcase = createProductShowcase(productPanels);
const productList = document.querySelector('.products');
const explore = document.querySelector('.explore');
const mobileExplore = document.querySelector('.mobile-explore');
const cue = document.querySelector('.cue');
const mobileMenu = document.querySelector('#mobile-menu');
const menuToggle = document.querySelector('.mobile-menu-toggle');
const processor = document.querySelector('#processor');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const supportsSphereMask = CSS.supports('mask-image', 'radial-gradient(circle, transparent, black)');
const mobileLayout = matchMedia('(max-width: 720px)');
const hasPopover = typeof mobileMenu.hidePopover === 'function';
const chapterLinks = { '#home': 0, '#processor': 1, '#products': 2, '#training-lab': 3, '#alm': 3 };
const goToChapter = createChapterScroll(() => {
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  return [
    0,
    track.offsetHeight,
    ...showcase.positions,
    productList.offsetTop,
  ].map(top => Math.min(top, maxScroll));
}, motion, (from, to) => {
  const overview = track.offsetHeight;
  if (to === overview && from < to) return 1080;
  const firstProduct = showcase.positions[0];
  const lower = Math.min(from, to);
  const upper = Math.max(from, to);
  return lower >= overview - 2 && lower < firstProduct - 2 && upper >= firstProduct - 2 ? 1420 : 920;
});

let frame = 0;
let framing;
let scene;
let lastDraw = -Infinity;
let lastProgress;
let lastPortal;
let portalStart = 0;
let portalLength = 1;
let stickyEnd = 0;
let apertureReach = 0;
let apertureFeather = 0;
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

function schedule() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(render);
}

function render(time) {
  frame = 0;
  const y = scrollY;
  const raw = clamp(y / Math.max(1, track.offsetHeight));
  const progress = motion.matches ? Number(raw >= .5) : raw;
  const portal = motion.matches ? 0 : clamp((y - portalStart) / portalLength);
  const portalComplete = portal === 1;
  const advance = smooth(portal);
  const aperture = smooth((portal - .27) / .73) ** 1.45;
  const moved = progress !== lastProgress;
  const enteredPortal = portal !== lastPortal;
  showcase.render(y, aperture, !motion.matches);
  if (moved) {
    const opacity = 1 - clamp(progress / .38);
    for (const item of [explore, mobileExplore, cue]) {
      item.inert = opacity === 0;
      item.style.opacity = opacity;
      item.style.visibility = opacity === 0 ? 'hidden' : 'visible';
    }
    everything.hidden = progress < 1;
    viewport.style.setProperty('--hero-reveal', opacity);
    viewport.style.setProperty('--scene-lift-weight', 1 - smooth((progress - .12) / .64));
    viewport.style.setProperty('--close-up', smooth((progress - .30) / .70));
    lastProgress = progress;
  }
  if (enteredPortal) {
    viewport.style.setProperty('--sphere-advance', advance);
    const passing = portal > 0 && !portalComplete;
    const masking = supportsSphereMask && aperture > 0 && passing;
    viewport.toggleAttribute('data-sphere-portal', masking);
    viewport.style.setProperty('--sphere-lift', passing ? '0 ' + Math.max(0, y - stickyEnd) + 'px' : 'none');
    viewport.style.setProperty('--sphere-open', supportsSphereMask ? Number(portalComplete) : smooth((portal - .52) / .48));
    if (masking) {
      const radius = aperture * apertureReach;
      viewport.style.setProperty('--sphere-inner', Math.max(0, radius - apertureFeather) + 'px');
      viewport.style.setProperty('--sphere-outer', radius + apertureFeather + 'px');
      viewport.style.setProperty('--sphere-veil', smooth((portal - .27) / .15) * (1 - smooth((portal - .88) / .12)));
      viewport.style.setProperty('--sphere-scene-opacity', 1 - .78 * smooth((portal - .29) / .51));
    }
    everything.inert = portal > .24;
    viewport.inert = portalComplete;
    lastPortal = portal;
  }
  if (moved || enteredPortal) viewport.toggleAttribute('data-close-up-ripples', progress === 1 && !portalComplete);

  if (scene) {
    if (portalComplete || viewport.getBoundingClientRect().bottom <= 0) return;
    const animate = !motion.matches;
    const interval = progress === 1 ? 32 : 24;
    if (moved || enteredPortal || lastDraw === -Infinity || (animate && time - lastDraw >= interval)) {
      scene.render(progress, motion.matches ? 0 : time / 1000, advance);
      lab.classList.add('has-emblem-scene');
      lastDraw = time;
    }
    if (animate) schedule();
    return;
  }

  const { centerX, centerY, targetX, targetY, homeArtworkScale, maxZoom } = framing;
  if (progress === 0 && homeArtworkScale === 1) {
    art.style.transform = 'none';
    return;
  }
  const forward = progress * (.42 + .58 * progress);
  const aimProgress = smooth((progress - .04) / .61);
  const homeScale = homeArtworkScale + (1 - homeArtworkScale) * smooth((progress - .38) / .54);
  const zoom = homeScale * (1 + forward * (maxZoom - 1));
  const aimX = centerX + aimProgress * (targetX - centerX);
  const aimY = centerY + aimProgress * (targetY - centerY);
  art.style.transform = 'translate(' + (centerX - aimX * zoom) + 'px, '
    + (centerY - aimY * zoom) + 'px) scale(' + zoom + ')';
}

function measure() {
  showcase.measure();
  const { offsetWidth: width, offsetHeight: height } = art;
  const sphere = { x: width / 2, y: height * .485, radius: Math.min(width * .088, height * .065) };
  const homeArtworkScale = mobileLayout.matches ? 1 : .9;
  const firstProduct = showcase.positions[0];
  portalStart = track.offsetHeight + (firstProduct - track.offsetHeight) * .08;
  portalLength = Math.max(1, firstProduct - portalStart);
  stickyEnd = firstProduct - viewport.offsetHeight;
  apertureFeather = Math.max(12, Math.min(width, height) * .025);
  apertureReach = Math.hypot(width / 2, Math.max(sphere.y, viewport.offsetHeight - sphere.y)) + apertureFeather * 2;
  viewport.style.setProperty('--sphere-center-y', sphere.y + 'px');
  viewport.style.setProperty('--sphere-radius', sphere.radius + 'px');
  leads.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
  const labelSize = Math.max(11.52, Math.min(width * .0435, height * .04, 25.6));
  const labelDistanceX = Math.min(width * .26, 210);
  const labelDistanceY = height * .11;
  const diagonal = sphere.radius / Math.SQRT2;
  leadParts.forEach(([line, origin, tip], index) => {
    const side = index % 2 === 0 ? -1 : 1;
    const row = index < 2 ? -1 : 1;
    const isTrain = index === 2;
    // Bring Train off the bottom of the sphere, clear of the incoming trajectory.
    const startOffsetX = isTrain ? sphere.radius * .22 : diagonal;
    const startOffsetY = isTrain ? Math.sqrt(sphere.radius ** 2 - startOffsetX ** 2) : diagonal;
    const startX = sphere.x + side * startOffsetX;
    const startY = sphere.y + row * startOffsetY;
    const endX = sphere.x + side * (isTrain ? Math.min(width * .15, 125) : labelDistanceX);
    const labelY = sphere.y + row * labelDistanceY - (index === 3 ? height * .018 : 0);
    const endY = labelY - row * (labelSize * .58 + 5);
    messages[index].style.left = endX + 'px';
    messages[index].style.top = labelY + 'px';
    line.setAttribute('x1', startX);
    line.setAttribute('y1', startY);
    line.setAttribute('x2', endX);
    line.setAttribute('y2', endY);
    origin.setAttribute('cx', startX);
    origin.setAttribute('cy', startY);
    tip.setAttribute('cx', endX);
    tip.setAttribute('cy', endY);
  });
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
    homeArtworkScale,
    maxZoom,
  };
  scene?.resize(width, height, lab.offsetHeight, sphere, homeArtworkScale);
  lastDraw = -Infinity;
  lastPortal = undefined;
  schedule();
}

const observer = new ResizeObserver(measure);
observer.observe(lab);
observer.observe(art);
for (const panel of productPanels) observer.observe(panel);
addEventListener('scroll', schedule, { passive: true });
motion.addEventListener('change', () => {
  lastDraw = -Infinity;
  schedule();
});
document.addEventListener('visibilitychange', schedule);
measure();

function closeMobileMenu() {
  if (hasPopover) {
    if (mobileMenu.matches(':popover-open')) mobileMenu.hidePopover();
  } else {
    mobileMenu.removeAttribute('data-open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }
}

if (!hasPopover) {
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.addEventListener('click', () => {
    menuToggle.setAttribute('aria-expanded', String(mobileMenu.toggleAttribute('data-open')));
  });
  document.addEventListener('pointerdown', event => {
    if (!mobileMenu.contains(event.target) && !menuToggle.contains(event.target)) closeMobileMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobileMenu.hasAttribute('data-open')) {
      closeMobileMenu();
      menuToggle.focus();
    }
  });
}
mobileLayout.addEventListener('change', event => {
  if (!event.matches) closeMobileMenu();
});

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  const chapter = chapterLinks[link?.hash];
  if (chapter === undefined || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const approach = link.hash === '#processor';
  const fromMenu = mobileMenu.contains(link);
  if (fromMenu) closeMobileMenu();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  goToChapter(chapter, () => {
    if (approach) processor.focus({ preventScroll: true });
    else if (link.hash === '#products') products.focus({ preventScroll: true });
    else if (chapter === chapterLinks['#training-lab']) trainingLab.focus({ preventScroll: true });
    else if (fromMenu) document.querySelector('.brand').focus({ preventScroll: true });
  });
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
      lab.classList.remove('has-emblem-scene', 'loading-emblem');
      schedule();
    }, { once: true });
    measure();
  })
  .catch(error => {
    lab.classList.remove('loading-emblem');
    console.warn('AZZE is using the static emblem.', error);
  });
