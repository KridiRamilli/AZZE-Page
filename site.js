import { initNavigation } from './navigation.js';
import { createChapterScroll } from './chapter-scroll.js';
import { createProductShowcase } from './product-showcase.js';
import { createTransitionBrand, depthFrame, ramp, setDepth } from './product-signal.js';
import { createOverviewWaves } from './overview-waves.js';
import { initContact } from './contact.js';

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
const everythingContent = everything.querySelector('.everything-content');
const waveLayer = everything.querySelector('.overview-wave-layer');
const waveReference = waveLayer.querySelector('img');
const overviewWaves = createOverviewWaves(waveLayer.querySelector('.overview-waves'));
const productPanels = [...document.querySelectorAll('.product-panel')];
const productList = document.querySelector('#journey-summary');
const homeLogo = document.querySelector('.brand-heading .brand');
for (const slot of document.querySelectorAll('.product-brand, .vision-dashboard__brand, .contact-bar')) {
  const name = slot.querySelector('strong');
  if (name?.textContent === 'AZZE') name.remove();
  const logo = homeLogo.cloneNode(true);
  if (slot.matches('.contact-bar')) {
    slot.prepend(logo);
    continue;
  }
  // Anchor the wordmark to the whole panel, independent of the artwork grid.
  const header = document.createElement('div');
  header.className = 'header product-header';
  slot.closest('.product-panel__face').prepend(header);
  header.append(logo, slot);
}
const revealContact = initContact(productList);
// Keep the wordmark in focus alongside the fixed navigation.
const pinnedBrand = document.createElement('div');
pinnedBrand.className = 'header pinned-brand';
pinnedBrand.inert = true;
pinnedBrand.append(homeLogo.cloneNode(true));
journey.before(pinnedBrand);
const brand = createTransitionBrand(pinnedBrand);
const showcase = createProductShowcase(productPanels, brand, viewport);
const sectionDots = [...document.querySelectorAll('.section-dots a')];
const mobileExplore = document.querySelector('.mobile-explore');
const cue = document.querySelector('.cue');
initNavigation(document.querySelector('.site-navigation'));
const processor = document.querySelector('#processor');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const mobileLayout = matchMedia('(max-width: 720px)');
const chapterLinks = {
  '#home': 0, '#processor': 1, '#alm': 3,
  ...Object.fromEntries(productPanels.map((panel, index) => ['#' + panel.id, index + 2])),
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
  ].map(top => Math.min(top, maxScroll));
}, motion, (from, to) => Math.min(from, to) >= showcase.positions.at(-2) - 2 ? 1280 : 1100, (time, y) => {
  if (y >= measuredOverview || lastPortal > 0) {
    cancelAnimationFrame(frame);
    render(time, y);
  }
});

let frame = 0;
let fallbackChart;
let scene;
let lastDraw = -Infinity;
let lastProgress;
let lastPortal;
let measuredOverview = 0;
let currentDot = sectionDots[0];
let productsBoundary = 0;
let summaryBoundary = 0;
let portalLength = 1;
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

function revealEverything(progress, portal) {
  const leavingHome = progress > 0 && progress < 1;
  setDepth(lab, leavingHome ? depthFrame(progress) : null);

  // Keep both backgrounds edge-to-edge. Only the foreground changes scale.
  everything.hidden = progress === 0;
  everything.style.opacity = leavingHome ? ramp(progress, .16, .56) : '';
  viewport.style.opacity = portal > 0 ? 1 - ramp(portal, .13, .59) : '';
  const distance = 1 - progress + portal;
  const frame = distance > 0 && distance < 1 ? depthFrame(distance) : null;
  setDepth(everythingContent, frame);
}

function render(time, y = scrollY) {
  frame = 0;
  const raw = y >= measuredOverview - 1 ? 1 : clamp(y / Math.max(1, measuredOverview));
  const progress = motion.matches ? Number(raw >= .5) : raw;
  const overview = progress >= .5;
  const overviewFrame = progress === 1;
  syncSectionDots(y, overview);
  const pulse = progress > 0 ? smooth(progress / .24) : undefined;
  const distance = y - measuredOverview;
  const arrived = distance >= portalLength - 1;
  const portal = motion.matches || arrived || distance <= 1 ? Number(arrived) : distance / portalLength;
  const moved = progress !== lastProgress;
  const enteredPortal = portal !== lastPortal;
  if (progress === 0 || progress === 1 || enteredPortal) showcase.render(y, portal, !motion.matches);
  if (moved) {
    const opacity = 1 - ramp(progress, .04, .46);
    for (const item of [mobileExplore, cue]) {
      item.inert = opacity === 0;
      item.style.opacity = opacity;
      item.style.visibility = opacity === 0 ? 'hidden' : 'visible';
    }
    viewport.style.setProperty('--hero-reveal', opacity);
    viewport.toggleAttribute('data-overview-frame', overviewFrame);
    drawFallbackPulse(pulse, opacity);
    lastProgress = progress;
  }
  if (enteredPortal) {
    viewport.inert = portal >= .81;
    lastPortal = portal;
  }
  if (moved || enteredPortal) {
    revealEverything(progress, portal);
    everything.inert = progress < 1 || portal > .24;
    viewport.toggleAttribute('data-overview-settled', progress === 1 && portal === 0);
  }

  if (scene) {
    if (overviewFrame || viewport.getBoundingClientRect().bottom <= 0) {
      scene.clearReveal();
      return;
    }
    const animate = !motion.matches;
    if (moved || lastDraw === -Infinity || (animate && time - lastDraw >= 24)) {
      scene.render(animate ? time / 1000 : 0, pulse);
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
  const homeArtworkScale = mobileLayout.matches ? 1 : .9;
  const firstProduct = showcase.positions[0];
  productsBoundary = (overviewTop + firstProduct) / 2;
  summaryBoundary = (showcase.positions.at(-2) + showcase.positions.at(-1)) / 2;
  portalLength = Math.max(1, firstProduct - overviewTop);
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
  const { x } = homeMinimum;
  const y = homeMinimum.y - lift;
  overviewWaves.resize(x, y, portrait);
  overviewWaves.draw(1);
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

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  const chapter = chapterLinks[link?.hash];
  if (chapter === undefined || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const approach = link.hash === '#processor';
  const directContact = link.hash === '#contact' && scrollY < showcase.positions.at(-2) - 2;
  if (productList.open) productList.close();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  goToChapter(chapter, () => {
    if (directContact && !motion.matches) revealContact();
    if (approach) processor.focus({ preventScroll: true });
    else if (productPanels[chapter - 2]) productPanels[chapter - 2].focus({ preventScroll: true });
    else if (link.hash === '#home') homeLogo.focus({ preventScroll: true });
  });
});
if (location.hash === '#processor') scrollTo(0, track.offsetHeight);
if (location.hash === '#journey-summary') {
  scrollTo(0, showcase.positions.at(-1));
  productList.showModal();
}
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
