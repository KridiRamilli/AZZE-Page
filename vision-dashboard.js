import demoArtwork from './assets/products/azze-vision.jpg?url';

const views = {
  dining: { crop: '46 322 379 218', name: 'restaurant dining room', detections: [['Staf', '#W03'], ['Tabela T12', 'E zënë · 28 min']] },
  tables: { crop: '120 358 239 155', name: 'restaurant table area', detections: [['Tavolinë', 'E zënë'], ['Shërbim', 'Në proces']] },
  shop: { crop: '381 421 509 211', name: 'retail floor', detections: [['Ekspozim', 'Zona A'], ['Dyqan', 'Aktiv']] },
  entrance: { crop: '606 412 286 209', name: 'store entrance', detections: [['Hyrje', 'Fluks normal'], ['Kalim', 'Zona 02']] },
  warehouse: { crop: '904 302 353 229', name: 'warehouse aisle', detections: [['Punëtor', '#P24'], ['Forklift', 'Në lëvizje']] },
  loading: { crop: '993 365 193 153', name: 'warehouse loading area', detections: [['Ngarkim', 'Zona 04'], ['Forklift', 'Aktiv']] },
  forecourt: { crop: '724 451 546 206', name: 'outdoor access lane', detections: [['Korsi', 'E lirë'], ['Hyrje', 'Zona 01']] },
  access: { crop: '22 267 536 300', name: 'building entry and frontage', detections: [['Hyrje', 'E hapur'], ['Qarkullim', 'Normal']] },
};

const sectors = {
  restaurants: {
    cameras: ['dining', 'tables', 'entrance', 'access'],
    firstPair: ['dining', 'tables'],
    metrics: [['Footfall', '134', '↑ +9%'], ['Queue', '3', '↑ +1'], ['Time to Serve', '3:45', '↓ −12%'], ['Table Cleaning', '2:10', '↓ −19%']],
    insights: [['Cakto një punonjës për tavolinën T12.', 'Radha në hyrje është 3 persona.'], ['Përgatit zonën A për fluksin e radhës.', 'Koha mesatare e shërbimit po ulet.']],
  },
  retail: {
    cameras: ['shop', 'entrance', 'access', 'forecourt'],
    firstPair: ['shop', 'entrance'],
    metrics: [['Footfall', '182', '↑ +8%'], ['Queue', '4', '↑ +2'], ['Entry Flow', '21/m', '↑ +11%'], ['Dwell Time', '5:18', '↑ +6%']],
    insights: [['Hap një pikë shtesë shërbimi.', 'Fluksi po rritet pranë hyrjes.'], ['Kontrollo zonën e ekspozimit.', 'Vizitorët po qëndrojnë më gjatë te zona A.']],
  },
  industries: {
    cameras: ['dining', 'warehouse', 'shop', 'loading'],
    firstPair: ['dining', 'warehouse'],
    metrics: [['Footfall', '238', '↑ +12%'], ['Queue', '5', '↑ +3'], ['Time to Serve', '4:21', '↓ −18%'], ['Table Cleaning', '2:14', '↓ −27%']],
    insights: [['Riadrejto 1 staf tek radha.', 'Parashikohet +15% kohë pritjeje në 10 min.'], ['Kontrollo korsinë e magazinës.', 'Forklift-i po kalon në zonën e ngarkimit.']],
  },
  warehouses: {
    cameras: ['warehouse', 'loading', 'forecourt', 'access'],
    firstPair: ['warehouse', 'loading'],
    metrics: [['Movements', '86', '↑ +7%'], ['Queue', '2', '↑ +1'], ['Loading Time', '5:32', '↓ −10%'], ['Active Zones', '4', '↑ +1']],
    insights: [['Mbaje të lirë zonën e ngarkimit.', 'Është identifikuar një forklift në lëvizje.'], ['Shpërndaj ngarkesën mes dy zonave.', 'Radha e ngarkimit është rritur.']],
  },
  parking: {
    cameras: ['forecourt', 'access', 'entrance', 'loading'],
    firstPair: ['forecourt', 'access'],
    metrics: [['Entries', '72', '↑ +6%'], ['Queue', '3', '↑ +1'], ['Entry Time', '0:41', '↓ −9%'], ['Exit Flow', '12/m', '↑ +5%']],
    insights: [['Monitoro korsinë e hyrjes.', 'Fluksi parashikohet të shtohet në 10 min.'], ['Mbaje të lirë korsinë e daljes.', 'Qarkullimi në zonën 01 është normal.']],
  },
  buildings: {
    cameras: ['access', 'entrance', 'forecourt', 'shop'],
    firstPair: ['access', 'entrance'],
    metrics: [['Footfall', '158', '↑ +8%'], ['Queue', '2', '↑ +1'], ['Access Time', '0:24', '↓ −11%'], ['Active Entries', '3', '↑ +1']],
    insights: [['Monitoro hyrjen kryesore.', 'Shpejtësia e kalimit është përmirësuar.'], ['Oriento vizitorët te hyrja 02.', 'Zona kryesore po afrohet me kapacitetin.']],
  },
};

const dashboard = document.querySelector('.vision-dashboard');
const buttons = [...dashboard.querySelectorAll('[data-vision-sector]')];
const camera = dashboard.querySelector('select');
const monitor = dashboard.querySelector('.vision-dashboard__monitor');
const feeds = [...dashboard.querySelectorAll('.vision-dashboard__feeds > svg')];
const annotations = [...dashboard.querySelectorAll('.vision-detection span')];
const metrics = [...dashboard.querySelectorAll('.vision-dashboard__metrics > div')];
const insightCopy = dashboard.querySelector('.vision-dashboard__insight-copy');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let sector = sectors.industries;
let insightIndex = 0;
let tick = 0;
let updateTimer;

for (const feed of feeds) feed.querySelector('image').setAttribute('href', demoArtwork);

function renderFeeds() {
  const index = Number(camera.value);
  const pair = index === 0 ? sector.firstPair : [sector.cameras[index], sector.cameras[(index + 1) % sector.cameras.length]];
  const [left, right] = pair.map(name => views[name]);
  feeds[0].setAttribute('viewBox', left.crop);
  feeds[1].setAttribute('viewBox', right.crop);
  monitor.setAttribute('aria-label', `Illustrated demo feeds showing the ${left.name} and ${right.name}.`);
  [...left.detections, ...right.detections].forEach(([label, detail], i) => {
    const note = document.createElement('small');
    note.textContent = detail;
    annotations[i].replaceChildren(label + ' ', note);
  });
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

reducedMotion.addEventListener('change', updatePlayback);
document.addEventListener('visibilitychange', updatePlayback);
renderFeeds();
