// A simulated edit using the stills and timeline in azze-clip-hd.webp.
// The source timecodes belong to a fictional eight-minute travel video.
const shots = [
  { name: 'Sunset walk', time: '00:42', duration: 12, subject: 'the presenter',
    crop: [362, 165, 207, 368], button: [80, 14], path: 'M1085 353Q1115 230 1215 188',
    outline: 'M1194 154Q1209 79 1278 68L1522 36Q1600 32 1606 112Q1605 184 1538 198L1265 227Q1182 233 1194 154Z' },
  { name: 'City panorama', time: '03:18', duration: 14, subject: 'the skyline',
    crop: [1447, 274, 74.25, 132], button: [84, 39], path: 'M1114 389Q1170 352 1267 351',
    outline: 'M1261 353L1302 282Q1310 268 1332 266L1596 242Q1619 239 1632 256L1681 321Q1694 339 1684 357L1640 426Q1630 443 1614 443L1324 450Q1310 450 1297 434L1260 383Q1251 370 1261 353Z' },
  { name: 'Castle tour', time: '06:51', duration: 10, subject: 'the flag',
    crop: [1395, 498, 83.25, 148], button: [80, 68], path: 'M1085 453Q1160 572 1277 588',
    outline: 'M1236 631L1397 492Q1434 461 1466 495L1562 625Q1599 681 1530 684L1251 675Q1205 672 1236 631Z' },
];
const cuts = [315, 640, 1018, 1330];
const scanMs = 4500;
const shotMs = 3600;
const totalSeconds = shots.reduce((sum, shot) => sum + shot.duration, 0);

// Preview a single highlight directly, or scan first and play all three.
export function clipFrame(elapsed, single = null) {
  const scan = single === null && elapsed < scanMs;
  const t = scan ? elapsed / scanMs * shots.length
    : single === null ? (elapsed - scanMs) / shotMs : elapsed / shotMs;
  const done = !scan && t >= (single === null ? shots.length : 1);
  const index = single ?? Math.min(shots.length - 1, Math.floor(t));
  const progress = done ? 1 : t % 1;
  return { phase: scan ? 'scan' : done ? 'done' : 'preview', index, progress,
    playhead: cuts[index] + (cuts[index + 1] - cuts[index]) * progress };
}

function clipOverlay(src) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 1752 897');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('clip-overlay');
  svg.innerHTML = `
    <defs>
      <clipPath id="clip-screen"><path d="M123 592L180 241Q185 190 244 181L917 99Q982 92 979 155L969 344L940 372Q917 400 940 427L961 448L954 554Q950 598 913 601L173 648Q117 652 123 592"/></clipPath>
      <clipPath id="clip-portrait"><rect x="-123.75" y="-220" width="247.5" height="440" rx="22"/></clipPath>
      <linearGradient id="clip-sweep">
        <stop stop-color="#83eaff" stop-opacity="0"/><stop offset="1" stop-color="#83ffff" stop-opacity=".7"/>
      </linearGradient>
    </defs>
    <g clip-path="url(#clip-screen)">
      <g class="clip-scanner">
        <rect x="0" y="90" width="1000" height="570" fill="#391266" opacity=".22"/>
        <g class="clip-beam">
          <rect x="-220" width="220" height="680" fill="url(#clip-sweep)"/>
          <path d="M0 0V680" stroke="white" stroke-width="9"/>
        </g>
      </g>
      <g class="clip-player" transform="translate(551 374) rotate(-5)">
        <svg class="clip-backdrop" x="-490" y="-300" width="980" height="600" preserveAspectRatio="xMidYMid slice"></svg>
        <rect x="-480" y="-280" width="960" height="560" fill="#21153d" opacity=".43"/>
        <g clip-path="url(#clip-portrait)">
          <svg class="clip-film" x="-123.75" y="-220" width="247.5" height="440"></svg>
          <path d="M-100 193H100" stroke="#201745" opacity=".5" stroke-width="10" stroke-linecap="round"/>
          <path class="clip-progress" d="M-100 193H100" stroke="white" stroke-width="10" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1"/>
        </g>
        <rect x="-123.75" y="-220" width="247.5" height="440" rx="22" fill="none" stroke="white" stroke-width="5"/>
        <text x="-269" y="15" fill="white" text-anchor="middle" font-size="56" font-weight="600">9:16</text>
        <text class="clip-number" x="268" y="15" fill="white" text-anchor="middle" font-size="56" font-weight="600"></text>
      </g>
    </g>
    <path class="clip-outline" fill="none" stroke="white" stroke-width="8"/>
    <path class="clip-link" pathLength="1" fill="none" stroke="white" stroke-width="11" stroke-linecap="round" stroke-dasharray=".19 1"/>
    <rect class="clip-range" y="735" height="83" rx="23" fill="#8dfaff" fill-opacity=".2" stroke="white" stroke-width="7"/>
    <path class="clip-cursor" d="M0 724V866M-15 720H15L0 744Z" stroke="white" stroke-width="8" fill="white"/>
    <text class="clip-scan-label" x="550" y="493" font-size="49" font-weight="600" text-anchor="middle" fill="white"></text>`;
  for (const layer of svg.querySelectorAll('.clip-film, .clip-backdrop')) {
    const still = document.createElementNS(svg.namespaceURI, 'image');
    still.setAttribute('href', src);
    still.setAttribute('width', 1752);
    still.setAttribute('height', 897);
    layer.append(still);
  }
  return svg;
}

export function createClipDemo(visual, copy, clearFeature) {
  const description = copy.textContent;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const overlay = clipOverlay(visual.querySelector('img').src);
  const beam = overlay.querySelector('.clip-beam');
  const scanLabel = overlay.querySelector('.clip-scan-label');
  const range = overlay.querySelector('.clip-range');
  const cursor = overlay.querySelector('.clip-cursor');
  const link = overlay.querySelector('.clip-link');
  const outline = overlay.querySelector('.clip-outline');
  const bar = overlay.querySelector('.clip-progress');
  const film = overlay.querySelector('.clip-film');
  const backdrop = overlay.querySelector('.clip-backdrop');
  const controls = document.createElement('div');
  controls.className = 'clip-controls';
  controls.hidden = true;
  controls.innerHTML = '<button type="button">Pause</button><button type="button">Replay</button><button type="button" aria-label="Close clip demo">×</button>';
  copy.after(controls);
  const [pause, replay, close] = controls.children;
  const stats = [...visual.parentElement.querySelectorAll('.product-features strong')];
  const defaults = stats.map(el => el.textContent);
  const panel = visual.closest('#azze-clip');
  let frame, start, pausedAt, selected, previous, opener;

  function hotspot(name, x, y, kind, index = null) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'clip-hotspot clip-' + kind;
    button.setAttribute('aria-label', name);
    button.style.left = x + '%';
    button.style.top = y + '%';
    button.addEventListener('click', () => {
      clearFeature();
      opener = button;
      run(index);
    });
    visual.append(button);
    return button;
  }

  // Mount the SVG only on first use, keeping the product illustration lazy.
  hotspot('Play the AI editing demo', 34.5, 43.6, 'play');
  hotspot('Find and cut three highlights', 58.5, 44.5, 'cut');
  const previews = shots.map((shot, i) =>
    hotspot('Preview ' + shot.name, ...shot.button, 'thumb', i));

  function reset() {
    if (controls.hidden) return;
    cancelAnimationFrame(frame);
    controls.hidden = true;
    delete visual.dataset.clip;
    overlay.remove();
    previews.forEach(button => button.removeAttribute('aria-current'));
    stats.forEach((el, i) => el.textContent = defaults[i]);
    copy.textContent = description;
  }

  function showShot({ phase, index }) {
    visual.dataset.clip = phase;
    const shot = shots[index];
    const scan = phase === 'scan';
    const summary = phase === 'done' && selected === null;
    const count = (index + 1) + ' / ' + shots.length;
    const title = document.createElement('strong');
    title.textContent = scan ? 'AI finds highlights' : summary ? 'Three clips ready' : shot.name;
    const detail = scan ? shot.time + ' · ' + shot.name
      : summary ? 'An 8-minute video becomes ' + totalSeconds + ' seconds of highlights.'
      : 'AI keeps ' + shot.subject + ' in the vertical frame.';
    copy.replaceChildren(title, document.createElement('br'), detail);
    const values = ['8:00', scan ? count : '3 highlights', scan ? shot.time : '9:16',
      scan ? 'Scanning…' : summary ? '3 clips' : shot.duration + ' sec'];
    stats.forEach((el, i) => el.textContent = values[i]);
    previews.forEach((button, i) => button.setAttribute('aria-current', String(i === index)));
    range.setAttribute('x', cuts[index]);
    range.setAttribute('width', cuts[index + 1] - cuts[index]);
    link.setAttribute('d', shot.path);
    outline.setAttribute('d', shot.outline);
    scanLabel.textContent = 'AI scan · ' + count;
    overlay.querySelector('.clip-number').textContent = count;
    backdrop.setAttribute('viewBox', shot.crop.join(' '));
    pause.hidden = phase === 'done';
    if (pause.hidden && document.activeElement === pause) replay.focus({ preventScroll: true });
  }

  function draw(now) {
    const state = clipFrame(now - start, selected);
    const changed = state.phase !== previous?.phase || state.index !== previous?.index;
    if (changed) showShot(state);
    const p = reduced.matches ? 1 : state.progress;
    if (!reduced.matches || changed) {
      if (state.phase === 'scan') {
        beam.setAttribute('transform', 'translate(' + (120 + p * 870) + ' 0)');
      } else {
        // Ease from a wider crop to the subject without stretching the still.
        const [x, y, w, h] = shots[state.index].crop;
        const inset = reduced.matches ? 0 : .035 * (1 - Math.cos(Math.PI * p));
        film.setAttribute('viewBox', [x + w * inset / 2, y + h * inset / 2, w * (1 - inset), h * (1 - inset)].join(' '));
        bar.style.strokeDashoffset = 1 - p;
      }
      cursor.setAttribute('transform', 'translate(' + (reduced.matches ? cuts[state.index] : state.playhead) + ' 0)');
      link.style.strokeDashoffset = .2 - p * 1.2;
    }
    previous = state;
    if (state.phase !== 'done') frame = requestAnimationFrame(draw);
  }

  function run(index) {
    cancelAnimationFrame(frame);
    selected = index;
    previous = pausedAt = null;
    if (!overlay.isConnected) visual.prepend(overlay);
    controls.hidden = false;
    pause.textContent = 'Pause';
    start = performance.now();
    draw(start);
  }

  function exit() {
    reset();
    opener.focus({ preventScroll: true });
  }
  pause.addEventListener('click', () => {
    const now = performance.now();
    if (pausedAt === null) {
      cancelAnimationFrame(frame);
      pausedAt = now;
      pause.textContent = 'Resume';
    } else {
      start += now - pausedAt;
      pausedAt = null;
      pause.textContent = 'Pause';
      draw(now);
    }
  });
  replay.addEventListener('click', () => run(selected));
  close.addEventListener('click', exit);
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !controls.hidden) exit();
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) reset();
  }).observe(visual);
  return { reset };
}
