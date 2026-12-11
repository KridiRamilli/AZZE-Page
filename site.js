import { createChapterScroll } from './chapter-scroll.js';
import { createProductShowcase } from './product-showcase.js';

const journey = document.querySelector('.journey');
const viewport = journey.querySelector('.viewport');
const lab = document.querySelector('#lab');
const art = document.querySelector('#lab-art');
const emblem = art.querySelector('.azze-object');
const descentFallback = emblem.querySelector('.azze-descent-fallback');
const transitionPulse = lab.querySelector('.transition-pulse');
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
const desktopMenu = document.querySelector('.desktop-menu');
const sectionDots = [...document.querySelectorAll('.section-dots a')];
const mobileExplore = document.querySelector('.mobile-explore');
const cue = document.querySelector('.cue');
const mobileMenu = document.querySelector('#mobile-menu');
const menuToggle = document.querySelector('.mobile-menu-toggle');
const processor = document.querySelector('#processor');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const supportsSphereMask = CSS.supports('mask-image', 'radial-gradient(circle, transparent, black)');
const mobileLayout = matchMedia('(max-width: 720px)');
const hasPopover = typeof mobileMenu.hidePopover === 'function';
const chapterLinks = {
  '#home': 0, '#processor': 1, '#products': 2, '#training-lab': 3, '#alm': 3,
  '#journey-summary': 2 + productPanels.length,
};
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
  if (Math.max(from, to) <= overview) return 1160;
  const firstProduct = showcase.positions[0];
  const lower = Math.min(from, to);
  const upper = Math.max(from, to);
  return lower >= overview - 2 && lower < firstProduct - 2 && upper >= firstProduct - 2 ? 1420 : 920;
});

let frame = 0;
let fallbackChart;
let waveReach = 0;
let scene;
let lastDraw = -Infinity;
let lastProgress;
let lastPortal;
let currentDot = sectionDots[0];
let productsBoundary = 0;
let summaryBoundary = 0;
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

function syncSectionDots(y, overview) {
  let dot = overview ? sectionDots[1] : sectionDots[0];
  if (y >= summaryBoundary) dot = sectionDots[3];
  else if (y >= productsBoundary) dot = sectionDots[2];
  if (dot === currentDot) return;
  currentDot.removeAttribute('aria-current');
  dot.setAttribute('aria-current', 'location');
  currentDot = dot;
}

function render(time) {
  frame = 0;
  const y = scrollY;
  const raw = clamp(y / Math.max(1, track.offsetHeight));
  const progress = motion.matches ? Number(raw >= .5) : raw;
  // Swap the two fixed frames at the low point of the dissolve.
  const overview = progress >= .64;
  syncSectionDots(y, overview);
  const tracing = progress > 0 && !overview;
  const pulse = tracing ? smooth(progress / .49) : undefined;
  const portal = motion.matches ? 0 : clamp((y - portalStart) / portalLength);
  const portalComplete = portal === 1;
  const advance = smooth(portal);
  const aperture = smooth((portal - .27) / .73) ** 1.45;
  const moved = progress !== lastProgress;
  const enteredPortal = portal !== lastPortal;
  showcase.render(y, aperture, !motion.matches);
  if (moved) {
    const opacity = 1 - clamp(progress / .38);
    for (const item of [desktopMenu, mobileExplore, cue]) {
      item.inert = opacity === 0;
      item.style.opacity = opacity;
      item.style.visibility = opacity === 0 ? 'hidden' : 'visible';
    }
    everything.hidden = progress < .76;
    const homeOpacity = 1 - smooth((progress - .48) / .16);
    const overviewOpacity = smooth((progress - .64) / .20);
    const wave = clamp((progress - .48) / .45);
    viewport.style.setProperty('--hero-reveal', opacity);
    viewport.style.setProperty('--scene-lift-weight', Number(!overview));
    viewport.style.setProperty('--close-up', smooth((progress - .48) / .42));
    viewport.style.setProperty('--home-art-opacity', homeOpacity);
    viewport.style.setProperty('--overview-art-opacity', overviewOpacity);
    viewport.style.setProperty('--chapter-art-opacity', overview ? overviewOpacity : homeOpacity);
    viewport.style.setProperty('--overview-wave-radius', waveReach * (1 - (1 - wave) ** 1.5) + 'px');
    viewport.style.setProperty('--overview-wave-opacity', smooth(wave / .12) * (1 - smooth((wave - .57) / .43)));
    drawFallbackPulse(pulse, homeOpacity);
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
    viewport.inert = portalComplete;
    lastPortal = portal;
  }
  if (moved || enteredPortal) {
    everything.inert = progress < 1 || portal > .24;
    viewport.toggleAttribute('data-close-up-ripples', progress === 1 && !portalComplete);
  }

  if (scene) {
    if (portalComplete || viewport.getBoundingClientRect().bottom <= 0) return;
    const animate = !motion.matches;
    const interval = progress === 1 ? 32 : 24;
    if (moved || enteredPortal || lastDraw === -Infinity || (animate && time - lastDraw >= interval)) {
      scene.render(overview, motion.matches ? 0 : time / 1000, advance, pulse);
      lab.classList.add('has-emblem-scene');
      lastDraw = time;
    }
    if (animate) schedule();
  }
}

function drawFallbackPulse(pulse, homeOpacity) {
  transitionPulse.hidden = !!scene || pulse === undefined;
  if (transitionPulse.hidden) return;
  const { x, y, scale, plotScale } = fallbackChart;
  // Match the cubic trajectory in assets/gradient-descent.svg.
  const remaining = 1 - pulse;
  const startWeight = remaining ** 3;
  const firstControlWeight = 3 * remaining ** 2 * pulse;
  const secondControlWeight = 3 * remaining * pulse ** 2;
  const endWeight = pulse ** 3;
  const pathX = 110 * startWeight + 250 * firstControlWeight + 295 * secondControlWeight + 510 * endWeight;
  const pathY = 53 * startWeight + 25 * firstControlWeight + 220 * secondControlWeight + 218 * endWeight;
  transitionPulse.style.left = x + (510 + (pathX - 510) * plotScale) * scale + 'px';
  transitionPulse.style.top = y + (218 + (pathY - 218) * plotScale) * scale + 'px';
  transitionPulse.style.opacity = homeOpacity * smooth(pulse / .12);
}

function measure() {
  showcase.measure();
  const { offsetWidth: width, offsetHeight: height } = art;
  const sphere = { x: width / 2, y: height * .485, radius: Math.min(width * .088, height * .065) };
  const homeArtworkScale = mobileLayout.matches ? 1 : .9;
  const firstProduct = showcase.positions[0];
  productsBoundary = (track.offsetHeight + firstProduct) / 2;
  summaryBoundary = (showcase.positions.at(-1) + productList.offsetTop) / 2;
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
  const chartWidth = descentFallback.offsetWidth;
  const chartHeight = descentFallback.offsetHeight;
  // The fallback SVG uses a 1000 × 260 viewBox, with its minimum at (510, 218).
  const fit = Math.min(chartWidth / 1000, chartHeight / 260);
  const chartLeft = emblem.offsetLeft - emblemWidth / 2 + descentFallback.offsetLeft + (chartWidth - 1000 * fit) / 2;
  const chartTop = emblem.offsetTop - emblemHeight + descentFallback.offsetTop + (chartHeight - 260 * fit) / 2;
  art.style.scale = homeArtworkScale;
  fallbackChart = {
    x: width / 2 + (chartLeft - width / 2) * homeArtworkScale,
    y: height / 2 + (chartTop - height / 2) * homeArtworkScale,
    scale: fit * homeArtworkScale,
    plotScale: chartWidth <= 640 ? .945 : 1,
  };
  const homeMinimum = scene?.resize(width, height, lab.offsetHeight, sphere, homeArtworkScale) ?? {
    x: fallbackChart.x + 510 * fallbackChart.scale,
    y: fallbackChart.y + 218 * fallbackChart.scale,
  };
  viewport.style.setProperty('--home-node-x', homeMinimum.x + 'px');
  viewport.style.setProperty('--home-node-y', homeMinimum.y + 'px');
  waveReach = Math.hypot(Math.max(homeMinimum.x, width - homeMinimum.x), Math.max(homeMinimum.y, height)) + 80;
  lastDraw = -Infinity;
  lastProgress = undefined;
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
    else if (link.hash === '#journey-summary') productList.focus({ preventScroll: true });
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
      measure();
    }, { once: true });
    measure();
  })
  .catch(error => {
    lab.classList.remove('loading-emblem');
    console.warn('AZZE is using the static emblem.', error);
  });
