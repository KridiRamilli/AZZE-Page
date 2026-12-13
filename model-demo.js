// Input and output indices follow the connectors in the Models illustration.
const inputs = ['Text', 'Video', 'Images', 'Audio', 'Data'];
const outputs = [[1353, 384], [1356, 572], [1353, 765]];
const neurons = [[714, 553], [739, 622], [784, 575], [796, 508], [850, 595], [837, 655], [889, 548], [920, 626]];
const duration = 4600;

export function modelFor(selected) {
  if (!selected.length) return null;
  const text = selected.includes('Text');
  const vision = selected.includes('Images') || selected.includes('Video');
  const audio = selected.includes('Audio');
  if (vision && audio) return [0, 'Multimodal', 'Multimodal model', 'Find key moments using sound and visuals.'];
  if (vision && text) return [1, 'VLM', 'Vision-language model (VLM)', 'Answer questions about an image or video.'];
  if (vision) return [1, 'Vision', 'Vision model', 'Identify objects and classify visual scenes.'];
  if (audio && text) return [2, 'Speech', 'Speech recognition model', 'Turn spoken words into written transcripts.'];
  if (audio) return [2, 'Audio', 'Audio model', 'Recognize sounds in a recording.'];
  if (text) return [0, 'LLM', 'Language model (LLM)', 'Generate replies in your team’s tone of voice.'];
  return [0, 'Predictive', 'Predictive model', 'Learn patterns in structured data to forecast demand.'];
}

const clamp = t => Math.max(0, Math.min(1, t));
export function trainingFrame(elapsed) {
  const progress = clamp(elapsed / duration);
  const phase = progress < .22 ? 'Reading inputs' : progress < .76 ? 'Fine-tuning'
    : progress < .88 ? 'Evaluating' : progress < 1 ? 'Preparing model' : 'Simulation complete';
  return { progress, phase, chart: clamp((progress - .22) / .54) };
}

function trainingOverlay(paths) {
  const overlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  overlay.setAttribute('viewBox', '0 0 1536 1024');
  overlay.setAttribute('class', 'model-simulation');
  overlay.setAttribute('aria-hidden', 'true');
  // Redraw just the loss plot so the curve can grow over a clean, empty grid.
  overlay.innerHTML = `
    <defs>
      <linearGradient id="loss-bg" x2="1" y2="1">
        <stop stop-color="#f2d5ff"/><stop offset=".55" stop-color="#cbd1ff"/><stop offset="1" stop-color="#96dffa"/>
      </linearGradient>
      <linearGradient id="loss-fill" x2=".4" y2="1">
        <stop stop-color="#f454d9"/><stop offset=".65" stop-color="#976cff"/><stop offset="1" stop-color="#29d8fb"/>
      </linearGradient>
      <clipPath id="loss-plot"><path d="M515 160L846 212Q858 214 858 227V355Q858 372 842 370L516 342Q505 341 505 329V173Q505 159 515 160Z"/></clipPath>
      <clipPath id="loss-progress"><rect x="510" y="160" width="0" height="214"/></clipPath>
      <path id="loss-line" d="M514 172 C542 177 544 216 566 231 S587 264 618 281 S682 324 731 330 S773 344 847 351"/>
    </defs>
    <g clip-path="url(#loss-plot)">
      <path fill="url(#loss-bg)" d="M500 150H860V380H500Z"/>
      <path fill="none" stroke="white" stroke-opacity=".38" stroke-width="2"
        d="M500 189L860 242M500 229L860 276M500 269L860 310M500 309L860 344
           M552 150V360M600 160V360M648 166V362M696 180V366M744 187V372M792 189V379M840 195V375"/>
      <g clip-path="url(#loss-progress)">
        <path fill="url(#loss-fill)" opacity=".8"/>
        <use href="#loss-line" stroke="white" stroke-width="6" fill="none"/>
      </g>
    </g>
    <circle class="loss-point" r="10" fill="white"/>
    <g class="model-links" transform="scale(1.536 1.024)" fill="none" stroke-linecap="round">
      ${paths.map(d => `<g><path d="${d}" stroke="#7052ff" opacity=".65" stroke-width="11" pathLength="1" stroke-dasharray=".18 1"/>
        <path d="${d}" stroke="white" stroke-width="9" pathLength="1" stroke-dasharray=".012 .064 .008 .05 .005 1"/></g>`).join('')}
    </g>
    <g class="model-neurons" fill="#fff">
      ${neurons.map(([x,y]) => `<circle cx="${x}" cy="${y}" r="21"/>`).join('')}
    </g>
    <g class="model-output">
      <path d="M-91 -46Q-91 -57 -77 -62L-15 -91Q0 -97 15 -91L77 -62Q91 -57 91 -46V42Q91 57 76 64L15 92Q0 98 -15 92L-76 64Q-91 57 -91 42Z"
        fill="none" stroke="white" stroke-width="7"/>
      <circle cx="72" cy="-58" r="32" fill="#6144e6" stroke="white" stroke-width="4"/>
      <path d="M58 -59l10 11 18 -21" fill="none" stroke="white" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    </g>`;
  const line = overlay.querySelector('#loss-line');
  overlay.querySelector('[fill="url(#loss-fill)"]').setAttribute('d', line.getAttribute('d') + 'L847 368L514 335Z');
  return overlay;
}

export function createModelDemo(visual, copy, paths, clearFeature) {
  const description = copy.textContent;
  const overlay = trainingOverlay(paths);
  const hint = document.createElement('small');
  hint.className = 'model-hint';
  hint.textContent = 'Select inputs to simulate training';
  copy.after(hint);
  const group = document.createElement('div');
  group.className = 'model-inputs';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Select training inputs for the simulation');
  const buttons = inputs.map((name, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-pressed', 'false');
    button.title = name;
    button.style.top = [28.5, 42, 56.3, 70.4, 84.4][i] + '%';
    button.addEventListener('click', () => {
      clearFeature();
      button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
      run();
    });
    group.append(button);
    return button;
  });
  visual.append(overlay, group);
  const links = [...overlay.querySelector('.model-links').children];
  const neurons = [...overlay.querySelector('.model-neurons').children];
  const line = overlay.querySelector('#loss-line');
  const point = overlay.querySelector('.loss-point');
  const reveal = overlay.querySelector('#loss-progress rect');
  const output = overlay.querySelector('.model-output');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const values = [...visual.parentElement.querySelectorAll('.product-features strong')];
  const defaults = values.map(el => el.textContent);
  let frame;

  function reset() {
    cancelAnimationFrame(frame);
    if (!visual.hasAttribute('data-training')) return;
    visual.removeAttribute('data-training');
    for (const button of buttons) button.setAttribute('aria-pressed', 'false');
    values.forEach((el, i) => el.textContent = defaults[i]);
    copy.textContent = description;
    hint.textContent = 'Select inputs to simulate training';
  }

  function run() {
    cancelAnimationFrame(frame);
    const selected = inputs.filter((_, i) => buttons[i].getAttribute('aria-pressed') === 'true');
    if (!selected.length) return reset();
    const [destination, type, name, example] = modelFor(selected);
    const [x, y] = outputs[destination];
    output.setAttribute('transform', `translate(${x} ${y})`);
    visual.dataset.training = 'running';
    const title = document.createElement('strong');
    const sources = selected.length > 3 ? selected.length + ' inputs' : selected.join(' + ');
    title.textContent = sources;
    copy.replaceChildren(title, document.createElement('br'), 'Simulating a training run with these inputs.');
    values[0].textContent = selected.length > 1 ? selected.length + ' inputs' : sources;
    values[1].textContent = 'Fine-tuning';
    values[2].textContent = 'Pending';
    values[3].textContent = 'Training…';
    const length = line.getTotalLength();
    const start = performance.now();

    function draw(time) {
      const { progress: p, phase, chart } = trainingFrame(motion.matches ? duration : time - start);
      links.forEach((link, i) => {
        const input = i < inputs.length;
        const enabled = input ? selected.includes(inputs[i]) : i - inputs.length === destination;
        const t = input ? (p - .012 * i) / .22 : (p - .83) / .17;
        link.style.opacity = enabled && t > 0 && t < 1 ? Math.min(1, 12 * t, 12 * (1 - t)) : 0;
        if (enabled) link.style.strokeDashoffset = .18 - t * 1.2;
      });
      neurons.forEach((node, i) => {
        const wave = .5 + .5 * Math.cos(30 * p - i * .87);
        node.style.opacity = wave * clamp((p - .16) * 12) * clamp((.93 - p) * 10);
      });
      const tip = line.getPointAtLength(chart * length);
      reveal.setAttribute('width', tip.x - 510);
      point.setAttribute('transform', `translate(${tip.x} ${tip.y})`);
      point.style.opacity = chart > 0 && chart < 1 ? 1 : 0;
      output.style.opacity = clamp((p - .93) / .07);
      if (p < 1) {
        const status = phase + ' · ' + Math.floor(p * 100) + '%';
        if (hint.textContent !== status) hint.textContent = status;
        if (p >= .76 && values[2].textContent === 'Pending') values[2].textContent = 'Checking…';
        frame = requestAnimationFrame(draw);
      } else {
        visual.dataset.training = 'complete';
        title.textContent = name;
        copy.replaceChildren(title, document.createElement('br'), example);
        hint.textContent = phase + ' · ' + sources;
        values[2].textContent = 'Complete';
        values[3].textContent = type;
      }
    }
    draw(start);
  }
  group.addEventListener('keydown', event => { if (event.key === 'Escape') reset(); });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) reset();
  }).observe(visual);
  return { reset };
}
