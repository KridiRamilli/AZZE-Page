import interiorPhotos from './assets/products/azze-vision-feeds-interiors.webp?url';
import accessPhotos from './assets/products/azze-vision-feeds-access.webp?url';

const views = {
  dining: { source: interiorPhotos, crop: '0 0 887 887', name: 'restaurant dining room', detections: [['Staff', 'Serving table'], ['Table T12', 'Occupied · 28 min']] },
  tables: { source: interiorPhotos, crop: '88 170 728 693', name: 'restaurant table area', detections: [['Table', 'Occupied'], ['Table service', 'In progress']] },
  shop: { source: accessPhotos, crop: '0 0 887 887', name: 'retail floor', detections: [['Display', 'Zone A'], ['Customer', 'Browsing']] },
  entrance: { source: accessPhotos, crop: '18 88 674 726', name: 'store entrance', detections: [['Entrance', 'Normal footfall'], ['Customer', 'Entering']] },
  warehouse: { source: interiorPhotos, crop: '887 0 887 887', name: 'warehouse aisle', detections: [['Worker', 'Pedestrian lane'], ['Forklift', 'Pallet in transit']] },
  loading: { source: interiorPhotos, crop: '1057 144 717 704', name: 'warehouse loading area', detections: [['Loading', 'Zone 04'], ['Forklift', 'Carrying pallet']] },
  forecourt: { source: accessPhotos, crop: '887 0 887 887', name: 'outdoor access lane', detections: [['Vehicle', 'Entering'], ['Parking', 'Space occupied']] },
  access: { source: accessPhotos, crop: '903 35 738 738', name: 'building entry and frontage', detections: [['Gate', 'Entry detected'], ['Access lane', 'Vehicle in transit']] },
};

const restaurantCues = [
  { kind: 'staff', label: 'Staff performance', value: '82%', area: [.73, .32, .18, .55] },
  { kind: 'waiter', label: 'Searching for waiter', area: [.42, .45, .17, .31] },
  { kind: 'table', label: 'Table not cleaned for 5 min', area: [.075, .50, .28, .23] },
];

const sceneCues = {
  dining: restaurantCues,
  tables: restaurantCues,
  warehouse: [{ kind: 'loading', label: 'Loading lane occupied', area: [.45, .52, .43, .31] }],
  loading: [{ kind: 'loading', label: 'Loading lane occupied', area: [.26, .51, .58, .35] }],
  shop: [{ kind: 'heatmap', label: 'Entrance footfall', area: [.18, .62, .54, .28] }],
  entrance: [{ kind: 'heatmap', label: 'Entrance footfall', area: [.16, .71, .67, .23] }],
};

const sectors = {
  restaurants: {
    cameras: ['dining', 'tables', 'entrance', 'access'],
    firstPair: ['dining', 'tables'],
    metrics: [['Footfall', '134', '↑ +9%'], ['Queue', '3', '↑ +1'], ['Time to Serve', '3:45', '↓ −12%'], ['Table Cleaning', '2:10', '↓ −19%']],
    insights: [['Assign a staff member to Table T12.', 'Three people are waiting at the entrance.'], ['Prepare Zone A for the next rush.', 'Average service time is falling.']],
  },
  retail: {
    cameras: ['shop', 'entrance', 'access', 'forecourt'],
    firstPair: ['shop', 'entrance'],
    metrics: [['Footfall', '182', '↑ +8%'], ['Queue', '4', '↑ +2'], ['Entry Flow', '21/m', '↑ +11%'], ['Dwell Time', '5:18', '↑ +6%']],
    insights: [['Open an additional service point.', 'Foot traffic is rising near the entrance.'], ['Check the display area.', 'Visitors are spending more time in Zone A.']],
  },
  industries: {
    cameras: ['dining', 'warehouse', 'shop', 'loading'],
    firstPair: ['dining', 'warehouse'],
    metrics: [['Footfall', '238', '↑ +12%'], ['Queue', '5', '↑ +3'], ['Time to Serve', '4:21', '↓ −18%'], ['Table Cleaning', '2:14', '↓ −27%']],
    insights: [['Assign one staff member to the queue.', 'Wait time is expected to rise 15% in 10 minutes.'], ['Check the warehouse lane.', 'A forklift is crossing the loading zone.']],
  },
  warehouses: {
    cameras: ['warehouse', 'loading', 'forecourt', 'access'],
    firstPair: ['warehouse', 'loading'],
    metrics: [['Movements', '86', '↑ +7%'], ['Queue', '2', '↑ +1'], ['Loading Time', '5:32', '↓ −10%'], ['Active Zones', '4', '↑ +1']],
    insights: [['Keep the loading zone clear.', 'A moving forklift was detected.'], ['Split the workload between two zones.', 'The loading queue has grown.']],
  },
  parking: {
    cameras: ['forecourt', 'access', 'entrance', 'loading'],
    firstPair: ['forecourt', 'access'],
    metrics: [['Entries', '72', '↑ +6%'], ['Queue', '3', '↑ +1'], ['Entry Time', '0:41', '↓ −9%'], ['Exit Flow', '12/m', '↑ +5%']],
    insights: [['Monitor the entrance lane.', 'Traffic is expected to increase in 10 minutes.'], ['Keep the exit lane clear.', 'Traffic in Zone 01 is normal.']],
  },
  buildings: {
    cameras: ['access', 'entrance', 'forecourt', 'shop'],
    firstPair: ['access', 'entrance'],
    metrics: [['Footfall', '158', '↑ +8%'], ['Queue', '2', '↑ +1'], ['Access Time', '0:24', '↓ −11%'], ['Active Entries', '3', '↑ +1']],
    insights: [['Monitor the main entrance.', 'People are moving through faster.'], ['Direct visitors to Entrance 02.', 'The main area is nearing capacity.']],
  },
};

const dashboard = document.querySelector('.vision-dashboard');
const buttons = [...dashboard.querySelectorAll('[data-vision-sector]')];
const camera = dashboard.querySelector('select');
const monitor = dashboard.querySelector('.vision-dashboard__monitor');
const inferenceLayer = monitor.querySelector('.vision-dashboard__inferences');
const labelLayer = dashboard.querySelector('.vision-dashboard__labels');
const scanner = [
  dashboard.querySelector('.vision-dashboard__lens'),
  monitor.querySelector('.vision-dashboard__scan'),
];
const feeds = [...dashboard.querySelectorAll('.vision-dashboard__feeds > svg')];
const detections = [...monitor.querySelectorAll('.vision-detection')];
const metrics = [...dashboard.querySelectorAll('.vision-dashboard__metrics > div')];
const metricsLayer = dashboard.querySelector('.vision-dashboard__metrics');
const feedControls = [...dashboard.querySelectorAll('.vision-dashboard__live, .vision-dashboard__picker')];
const insightCopy = dashboard.querySelector('.vision-dashboard__insight-copy');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let sector = sectors.industries;
let insightIndex = 0;
let tick = 0;
let updateTimer;
let labelPlacements = [];

function renderFeeds() {
  const index = Number(camera.value);
  const pair = index === 0 ? sector.firstPair : [sector.cameras[index], sector.cameras[(index + 1) % sector.cameras.length]];
  const [left, right] = pair.map(name => views[name]);
  for (const [i, view] of [left, right].entries()) {
    feeds[i].setAttribute('viewBox', view.crop);
    feeds[i].querySelector('image').setAttribute('href', view.source);
  }
  labelPlacements = [];
  [...left.detections, ...right.detections].forEach(([label, detail], i) => {
    addLabel(detections[i], label, detail);
  });
  const inferences = renderInferences(pair);
  const description = inferences.length ? ` Demo inferences: ${inferences.join(', ')}.` : '';
  monitor.setAttribute('aria-label', `Illustrated demo feeds showing the ${left.name} and ${right.name}.${description}`);
  labelLayer.replaceChildren(...labelPlacements.map(({ badge }) => badge));
  positionLabels();
}

function addLabel(frame, label, detail, delay) {
  const badge = document.createElement('span');
  badge.className = 'vision-badge';
  badge.dataset.kind = frame.dataset.kind;
  badge.textContent = label;
  if (delay) {
    badge.classList.add('vision-badge--inference');
    badge.style.setProperty('--signal-delay', delay);
  }

  if (detail) {
    const note = document.createElement(delay ? 'strong' : 'small');
    note.textContent = detail;
    badge.append(' ', note);
  }
  labelPlacements.push({ anchor: frame.firstElementChild, badge });
}

function positionLabels() {
  const screen = monitor.getBoundingClientRect();
  const layer = labelLayer.getBoundingClientRect();
  const stats = metricsLayer.getBoundingClientRect();
  const gap = 2;
  const occupied = [...feedControls.map(control => control.getBoundingClientRect()), stats];
  const positions = [];

  for (const { anchor, badge } of labelPlacements) {
    const point = anchor.getBoundingClientRect();
    const width = badge.offsetWidth;
    const height = badge.offsetHeight;
    const alignEnd = anchor.classList.contains('vision-label-anchor--end');
    const minTop = screen.top + gap;
    const maxTop = screen.bottom - height - gap;
    const preferred = Math.max(minTop, Math.min(point.top - height - gap, maxTop));
    const edge = preferred < stats.bottom && preferred + height > stats.top ? Math.min(screen.right, stats.left) : screen.right;
    const left = Math.max(screen.left + gap, Math.min(point.left - (alignEnd ? width : 0), edge - width - gap));
    const right = left + width;
    const conflicts = occupied.filter(box => left < box.right + gap && right > box.left - gap);
    const candidates = [preferred, ...conflicts.flatMap(box => [box.top - height - gap, box.bottom + gap])];
    candidates.sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred));
    const top = candidates.find(y => y >= minTop && y <= maxTop &&
      conflicts.every(box => y + height + gap <= box.top || y >= box.bottom + gap)) ?? preferred;

    positions.push({ badge, top, left });
    if (reducedMotion.matches || !badge.classList.contains('vision-badge--inference')) {
      occupied.push({ top, bottom: top + height, left, right });
    }
  }

  for (const { badge, top, left } of positions) {
    badge.style.left = `${Math.round(left - layer.left)}px`;
    badge.style.top = `${Math.round(top - layer.top)}px`;
  }
}

function renderInferences(pair) {
  // The two clipped camera panes occupy 61% and 50% of the monitor.
  const panes = [{ start: 0, width: .61 }, { start: .50, width: .50 }];
  const seen = new Set();
  const cues = [];

  pair.forEach((view, index) => {
    if (view === 'shop' && pair.includes('entrance')) return;
    const pane = panes[index];
    for (const cue of sceneCues[view] ?? []) {
      if (seen.has(cue.kind)) continue;
      seen.add(cue.kind);
      const [x, y, width, height] = cue.area;
      cues.push({ ...cue, x: pane.start + x * pane.width, y, width: width * pane.width, height });
    }
  });
  cues.sort((a, b) => (b.x + b.width / 2) - (a.x + a.width / 2));

  let previous = 0;
  const nodes = cues.map(cue => {
    const center = cue.x + cue.width / 2;
    const phase = Math.max(.13 + .65 * (1 - center), previous + .13);
    previous = phase;

    const frame = document.createElement('div');
    frame.className = 'vision-inference';
    frame.dataset.kind = cue.kind;
    frame.style.setProperty('--signal-x', `${cue.x * 100}%`);
    frame.style.setProperty('--signal-y', `${cue.y * 100}%`);
    frame.style.setProperty('--signal-w', `${cue.width * 100}%`);
    frame.style.setProperty('--signal-h', `${cue.height * 100}%`);
    const delay = `calc(var(--vision-scan-cycle) * ${phase})`;
    frame.style.setProperty('--signal-delay', delay);

    const anchor = document.createElement('i');
    anchor.className = 'vision-label-anchor';
    if (cue.kind === 'staff') anchor.classList.add('vision-label-anchor--bottom', 'vision-label-anchor--end');
    if (cue.kind === 'loading') anchor.classList.add('vision-label-anchor--end', 'vision-label-anchor--loading');
    frame.append(anchor);
    addLabel(frame, cue.label, cue.value, delay);
    return frame;
  });
  inferenceLayer.replaceChildren(...nodes);
  for (const layer of scanner) {
    for (const animation of layer.getAnimations()) animation.currentTime = 0;
  }
  return cues.map(({ label, value }) => value ? `${label} ${value}` : label);
}

function renderMetrics() {
  const change = [0, 1, 2, 1, 0][tick];
  sector.metrics.forEach(([label, value, delta], i) => {
    const card = metrics[i];
    card.querySelector('dt').textContent = label;
    card.querySelector('strong').textContent = i < 2 ? Number(value) + Math.min(i === 0 ? 2 : 1, change) : value;
    card.querySelector('dd span').textContent = delta;
  });
}

function renderInsight() {
  const [headline, detail] = sector.insights[insightIndex];
  insightCopy.replaceChildren(headline, document.createElement('br'), detail);
}

for (const button of buttons) {
  button.addEventListener('click', () => {
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
    sector = sectors[button.dataset.visionSector];
    camera.value = '0';
    insightIndex = 0;
    tick = 0;
    renderFeeds();
    renderMetrics();
    renderInsight();
  });
}

camera.addEventListener('change', renderFeeds);
dashboard.querySelector('.vision-tour').addEventListener('click', () => {
  const active = buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true');
  buttons[(active + 1) % buttons.length].click();
});
dashboard.querySelector('.vision-dashboard__insights button').addEventListener('click', () => {
  insightIndex = (insightIndex + 1) % sector.insights.length;
  renderInsight();
});

function updatePlayback() {
  clearInterval(updateTimer);
  if (reducedMotion.matches || document.hidden || !dashboard.classList.contains('is-in-view')) return;
  updateTimer = setInterval(() => {
    tick = (tick + 1) % 5;
    renderMetrics();
  }, 4200);
}

new IntersectionObserver(([entry]) => {
  dashboard.classList.toggle('is-in-view', entry.isIntersecting);
  updatePlayback();
}, { threshold: .5 }).observe(dashboard);

reducedMotion.addEventListener('change', () => {
  updatePlayback();
  positionLabels();
});
document.addEventListener('visibilitychange', updatePlayback);
const labelObserver = new ResizeObserver(positionLabels);
labelObserver.observe(monitor);
labelObserver.observe(labelLayer);
document.fonts.ready.then(positionLabels);
renderFeeds();
