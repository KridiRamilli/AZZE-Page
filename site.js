import { createChapterScroll } from './chapter-scroll.js';
import { createProductShowcase } from './product-showcase.js';
import { createOverviewWaves } from './overview-waves.js';

const journey = document.querySelector('.journey');
const viewport = journey.querySelector('.viewport');
const lab = document.querySelector('#lab');
const art = document.querySelector('#lab-art');
const emblem = art.querySelector('.azze-object');
const descentFallback = emblem.querySelector('.azze-descent-fallback');
const transitionPulse = lab.querySelector('.transition-pulse');
const sceneLiftGuide = lab.querySelector('.scene-lift-guide');
const track = document.querySelector('.scroll-track');
const everything = document.querySelector('.everything');
const everythingActions = everything.querySelector('.everything-actions');
const waveLayer = lab.querySelector('.overview-wave-layer');
const waveReference = waveLayer.querySelector('img');
const overviewWaves = createOverviewWaves(waveLayer.querySelector('.overview-waves'));
const products = document.querySelector('#products');
const trainingLab = document.querySelector('#training-lab');
const productPanels = [...document.querySelectorAll('.product-panel')];
const showcase = createProductShowcase(productPanels);
const productList = document.querySelector('.products');
const sectionDots = [...document.querySelectorAll('.section-dots a')];
const mobileExplore = document.querySelector('.mobile-explore');
const cue = document.querySelector('.cue');
const mobileMenu = document.querySelector('#mobile-menu');
const menuToggle = document.querySelector('.mobile-menu-toggle');
const processor = document.querySelector('#processor');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const supportsPortalMask = CSS.supports('mask-image', 'radial-gradient(circle, transparent, black)');
const mobileLayout = matchMedia('(max-width: 720px)');
const hasPopover = typeof mobileMenu.hidePopover === 'function';
const chapterLinks = {
  '#home': 0, '#processor': 1, '#products': 2, '#training-lab': 3, '#alm': 3,
  '#journey-summary': 2 + productPanels.length,
};
const syncWaveReference = () => {
  waveLayer.toggleAttribute('data-reference-ready', waveReference.complete && waveReference.naturalWidth > 0);
};
waveReference.addEventListener('load', syncWaveReference);
waveReference.addEventListener('error', syncWaveReference);
syncWaveReference();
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
let liquidWave;
const waveStart = .42;
const waveEnd = .94;
let scene;
let lastDraw = -Infinity;
let lastProgress;
let lastPortal;
let measuredOverview = 0;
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

function drawLiquid(progress) {
  const active = progress > waveStart && progress < waveEnd;
  viewport.toggleAttribute('data-liquid-reveal', active);
  if (!active) return;

  const phase = (progress - waveStart) / (waveEnd - waveStart);
  const { feather, reach } = liquidWave;
  const radius = -feather + (reach + feather) * (1 - (1 - phase) ** 1.28);
  const strength = smooth(phase / .10) * (1 - smooth((phase - .73) / .27));
  Object.assign(liquidWave, { radius, progress: phase, strength });
  viewport.style.setProperty('--liquid-radius', Math.max(0, radius * 1.2) + 'px');
  viewport.style.setProperty('--liquid-strength', strength);
}

function revealEverything(progress) {
  everything.hidden = progress <= .54;
  everything.style.setProperty('--title-in', smooth((progress - .66) / .20));
  everything.style.setProperty('--summary-in', smooth((progress - .74) / .19));
  everythingActions.style.setProperty('--action-in', smooth((progress - .82) / .18));
}

function render(time) {
  frame = 0;
  const y = scrollY;
  const raw = clamp(y / Math.max(1, track.offsetHeight));
  const progress = motion.matches ? Number(raw >= .5) : raw;
  const overview = progress >= .68;
  const overviewFrame = progress >= waveEnd;
  syncSectionDots(y, overview);
  const pulse = progress > 0 && progress <= waveStart ? smooth(progress / waveStart) : undefined;
  const wave = progress > waveStart && progress < waveEnd ? liquidWave : undefined;
  const portal = motion.matches ? 0 : clamp((y - portalStart) / portalLength);
  const portalComplete = portal === 1;
  const advance = smooth(portal);
  const aperture = smooth((portal - .27) / .73) ** 1.45;
  const moved = progress !== lastProgress;
  const enteredPortal = portal !== lastPortal;
  showcase.render(y, aperture, !motion.matches);
  if (moved) {
    const opacity = 1 - clamp(progress / .38);
    for (const item of [mobileExplore, cue]) {
      item.inert = opacity === 0;
      item.style.opacity = opacity;
      item.style.visibility = opacity === 0 ? 'hidden' : 'visible';
    }
    drawLiquid(progress);
    revealEverything(progress);
    const homeOpacity = 1 - smooth((progress - .46) / .30);
    viewport.style.setProperty('--hero-reveal', opacity);
    viewport.toggleAttribute('data-overview-frame', overviewFrame);
    viewport.style.setProperty('--overview-in', smooth((progress - .46) / .44));
    viewport.style.setProperty('--waves-in', smooth((progress - .46) / .29));
    const wavePhase = smooth((progress - waveStart) / (waveEnd - waveStart));
    overviewWaves.draw(wavePhase);
    waveLayer.style.setProperty('--wave-reference-in', smooth((wavePhase - .72) / .28));
    viewport.style.setProperty('--home-art-opacity', homeOpacity);
    drawFallbackPulse(pulse, homeOpacity);
    lastProgress = progress;
  }
  if (enteredPortal) {
    viewport.style.setProperty('--vision-advance', advance);
    const passing = portal > 0 && !portalComplete;
    const masking = supportsPortalMask && aperture > 0 && passing;
    viewport.toggleAttribute('data-vision-portal', masking);
    viewport.style.setProperty('--vision-lift', passing ? '0 ' + Math.max(0, y - stickyEnd) + 'px' : 'none');
    viewport.style.setProperty('--vision-open', supportsPortalMask ? Number(portalComplete) : smooth((portal - .52) / .48));
    if (masking) {
      const radius = aperture * apertureReach;
      viewport.style.setProperty('--vision-inner', Math.max(0, radius - apertureFeather) + 'px');
      viewport.style.setProperty('--vision-outer', radius + apertureFeather + 'px');
      viewport.style.setProperty('--vision-veil', smooth((portal - .27) / .15) * (1 - smooth((portal - .88) / .12)));
      viewport.style.setProperty('--vision-waves-opacity', 1 - .78 * smooth((portal - .29) / .51));
    }
    viewport.inert = portalComplete;
    lastPortal = portal;
  }
  if (moved || enteredPortal) {
    everything.inert = progress < 1 || portal > .24;
    viewport.toggleAttribute('data-overview-settled', progress === 1 && portal === 0);
  }

  if (scene) {
    if (overviewFrame || viewport.getBoundingClientRect().bottom <= 0) {
      scene.clearReveal();
      return;
    }
    const animate = !motion.matches;
    if (moved || lastDraw === -Infinity || (animate && !wave && time - lastDraw >= 24)) {
      scene.render(animate ? time / 1000 : 0, pulse, wave);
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
  const overviewTop = track.offsetHeight;
  if (overviewTop !== measuredOverview && measuredOverview > 0 && Math.abs(scrollY - measuredOverview) <= 1) {
    scrollTo({ top: overviewTop, behavior: 'instant' });
  }
  measuredOverview = overviewTop;
  showcase.measure();
  const { offsetWidth: width, offsetHeight: height } = art;
  const portrait = mobileLayout.matches && height > width;
  const visionX = width * (portrait ? .56 : .59);
  const visionY = height * (portrait ? .85 : .91);
  viewport.style.setProperty('--vision-origin-x', visionX + 'px');
  viewport.style.setProperty('--vision-origin-y', visionY + 'px');
  const homeArtworkScale = mobileLayout.matches ? 1 : .9;
  const firstProduct = showcase.positions[0];
  productsBoundary = (overviewTop + firstProduct) / 2;
  summaryBoundary = (showcase.positions.at(-1) + productList.offsetTop) / 2;
  portalStart = overviewTop + (firstProduct - overviewTop) * .08;
  portalLength = Math.max(1, firstProduct - portalStart);
  stickyEnd = firstProduct - viewport.offsetHeight;
  apertureFeather = Math.max(12, Math.min(width, height) * .025);
  apertureReach = Math.hypot(Math.max(visionX, width - visionX),
    Math.max(visionY, viewport.offsetHeight - visionY)) + apertureFeather * 2;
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
  const homeMinimum = scene?.resize(width, height, lab.offsetHeight, homeArtworkScale) ?? {
    x: fallbackChart.x + 510 * fallbackChart.scale,
    y: fallbackChart.y + 218 * fallbackChart.scale,
  };
  const lift = parseFloat(getComputedStyle(sceneLiftGuide).top) || 0;
  const waveHeight = lab.offsetHeight;
  const { x } = homeMinimum;
  const y = homeMinimum.y - lift;
  overviewWaves.resize(x, y, portrait);
  const feather = Math.max(24, Math.min(58, Math.min(width, height) * .064));
  const reach = Math.hypot(Math.max(x, width - x) / 1.2, Math.max(y, waveHeight - y)) + 2.2 * feather;
  liquidWave = { x, y, width, height: waveHeight, lift, feather, reach };
  viewport.style.setProperty('--liquid-center', x + 'px ' + y + 'px');
  viewport.style.setProperty('--liquid-feather', 1.6 * feather + 'px');
  const fallbackX = (x - width / 2) / homeArtworkScale + width / 2;
  const fallbackY = (homeMinimum.y - height / 2) / homeArtworkScale + height / 2;
  art.style.setProperty('--liquid-fallback-center', fallbackX + 'px ' + fallbackY + 'px');
  art.style.setProperty('--liquid-fallback-scale', homeArtworkScale);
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
    lab.classList.remove('loading-emblem');
    lab.classList.add('has-emblem-scene');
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
