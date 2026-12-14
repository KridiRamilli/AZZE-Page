// Fictional calls and accelerated travel times. Paths follow liferoute-map.svg.
export const calls = [
  {
    unit: 'Ambulance', type: 'Medical', speaker: 'Patient', destination: 'Sheshi Skënderbej',
    transcript: 'I hurt my leg at Sheshi Skënderbej, by Pallati i Kulturës.', incident: 'hurt my leg',
    question: 'Is your leg bleeding?', reply: 'Yes, below my knee.', landmark: 'Pallati i Kulturës',
    symptom: 'Bleeding', detail: 'Below the knee',
    pin: 'Skënderbej',
    color: '#ce237c', position: [26.6, 73],
    routes: [
      { seconds: 182, delay: 128, bridge: 107, path: 'M90 448H102Q138 448 138 412V147Q138 107 178 107H866' },
      { seconds: 212, delay: 0, bridge: 270, path: 'M90 448H282Q322 448 322 408V310Q322 270 362 270H624Q664 270 664 230V147Q664 107 704 107H866',
        signals: [[.20, 238, 352], [.35, 239, 199], [.66, 739, 353], [.80, 747, 62]] },
    ],
  },
  {
    unit: 'Police', type: 'Traffic', speaker: 'Caller', destination: 'Rruga e Kavajës',
    transcript: 'A car is blocking traffic on Rruga e Kavajës.', incident: 'blocking traffic',
    question: 'Which intersection is the car near?', reply: 'It’s at 21 Dhjetori.', landmark: '21 Dhjetori',
    pin: '21 Dhjetori',
    color: '#3257ed', position: [51.3, 73],
    routes: [
      { seconds: 168, delay: 0, bridge: 270, path: 'M138 107V230Q138 270 178 270H826Q866 270 866 310V448',
        signals: [[.15, 63, 186], [.32, 280, 358], [.64, 701, 358], [.84, 932, 184]] },
      { seconds: 152, delay: 84, bridge: 107, path: 'M138 107H624Q664 107 664 147V408Q664 448 704 448H866' },
    ],
  },
  {
    unit: 'Fire engine', type: 'Fire', speaker: 'Caller', destination: 'Rruga e Dibrës',
    transcript: 'I see smoke on Rruga e Dibrës.', incident: 'smoke',
    question: 'What landmark can you see nearby?', reply: 'I’m near Medreseja.', landmark: 'Medreseja',
    pin: 'Medreseja',
    color: '#df402e', position: [77, 67],
    routes: [
      { seconds: 157, delay: 162, bridge: 270, path: 'M322 448V310Q322 270 362 270H866' },
      { seconds: 246, delay: 0, bridge: 107, path: 'M322 448V147Q322 107 362 107H624Q664 107 664 147V230Q664 270 704 270H866',
        signals: [[.17, 240, 332], [.32, 235, 68], [.65, 748, 65], [.81, 696, 351]] },
    ],
  },
];

export function compareRoutes(routes) {
  const [fastest, alternate] = routes.map(route => ({ ...route, time: route.seconds + route.delay }))
    .sort((a, b) => a.time - b.time);
  return { fastest, alternate, saved: alternate.time - fastest.time };
}

function clock(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

const callTime = 10100;
const compareTime = 2700;
const startDrive = callTime + compareTime + 2500;
const driveTime = 8500;

// The illustrated route uses normalized distance. Each light clears just
// before the vehicle reaches it, independent of viewport and frame rate.
export function greenLights(signals, progress) {
  return signals.filter(([stop]) => progress >= stop - .13).length;
}

function buildSignals(track, length, signals) {
  // Each tuple gives the crossing distance and the housing's x/y in map units.
  return signals.map(([stop, x, y]) => {
    const point = track.getPointAtLength(stop * length);
    return `<g class="dispatch-signal">
      <path d="M${point.x} ${point.y}L${x} ${y}" stroke="currentColor" stroke-width="5"/>
      <circle cx="${point.x}" cy="${point.y}" r="14" fill="currentColor" stroke="white" stroke-width="5"/>
      <g transform="translate(${x} ${y})">
        <rect x="-28" y="-54" width="56" height="108" rx="20" fill="#1d1a3f" stroke="white" stroke-width="4"/>
        <circle class="dispatch-red" cy="-32" r="14"/>
        <circle r="12" fill="#56536e"/>
        <circle class="dispatch-green" cy="32" r="14"/>
      </g>
    </g>`;
  }).join('');
}

export function dispatchFrame(elapsed, travelSeconds) {
  const phase = elapsed < 2900 ? 'listening' : elapsed < 6300 ? 'suggesting'
    : elapsed < callTime ? 'confirmed' : elapsed < callTime + compareTime ? 'comparing'
    : elapsed < startDrive ? 'routing'
    : elapsed < startDrive + driveTime ? 'moving' : 'arrived';
  const t = Math.max(0, Math.min(1, (elapsed - startDrive) / driveTime));
  const progress = t * t * (3 - 2 * t);
  const eta = clock(Math.ceil(travelSeconds * (1 - progress)));
  const drawn = Math.max(0, Math.min(1, (elapsed - callTime) / 1600));
  return { phase, progress, eta, drawn };
}

function routeMap() {
  const map = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  map.setAttribute('viewBox', '0 0 1000 564');
  map.setAttribute('aria-hidden', 'true');
  map.classList.add('dispatch-map');
  map.innerHTML = `
    <g fill="none" stroke-linecap="round">
      <path class="dispatch-alternate" stroke="#a15c23" stroke-width="12" pathLength="1" stroke-dasharray="1 1"/>
      <path class="dispatch-track" stroke="currentColor" opacity=".28" stroke-width="25"/>
      <path class="dispatch-route" stroke="currentColor" stroke-width="15" pathLength="1" stroke-dasharray="1 1"/>
      <path class="dispatch-corridor" stroke="#00ac7e" stroke-width="19" pathLength="1" stroke-dasharray="1 1"/>
      <path class="dispatch-trail" stroke="#ffffffba" stroke-width="7" pathLength="1" stroke-dasharray="1 1"/>
    </g>
    <g class="dispatch-times">
      <g class="dispatch-slow">
        <path d="M-65 0H65" stroke="#ff9335" stroke-width="16" stroke-linecap="round"/>
        <rect x="-141" y="-86" width="282" height="62" rx="31" fill="#71370e"/>
        <path d="M-12-26L0-12L12-26" fill="#71370e"/>
        <text y="-43"></text>
      </g>
      <g class="dispatch-fast">
        <rect x="-141" y="-86" width="282" height="62" rx="31" fill="#4334bd"/>
        <path d="M-12-26L0-12L12-26" fill="#4334bd"/>
        <text y="-43"></text>
      </g>
    </g>
    <circle class="dispatch-origin" r="14" fill="white" stroke="currentColor" stroke-width="7"/>
    <g class="dispatch-pin">
      <circle r="22" fill="currentColor" opacity=".24"/>
      <circle r="11" fill="currentColor" stroke="white" stroke-width="5"/>
      <rect x="-116" y="54" width="232" height="54" rx="27" fill="#231951"/>
      <path d="M-12 56L0 44L12 56" fill="#231951"/>
      <text y="92" text-anchor="middle" fill="white" font-size="34" font-weight="600"></text>
    </g>
    <g class="dispatch-signals"></g>
    <g class="dispatch-vehicle">
      <circle r="51" fill="#fff" stroke="currentColor" stroke-width="3" opacity=".78"/>
      <path d="M-25-20H-15M17-20H25M-25 20H-15M17 20H25" stroke="#271f52" stroke-linecap="round" stroke-width="8"/>
      <rect x="-38" y="-20" width="76" height="40" rx="10" fill="white" stroke="currentColor" stroke-width="4"/>
      <path d="M-32-16H3V16H-32Q-36 16-36 10V-10Q-36-16-32-16" fill="currentColor"/>
      <path d="M14-15L26-12V12L14 15Z" fill="#253366"/>
      <path d="M33-13V-7M33 7V13" stroke="#ffd970" stroke-width="5"/>
      <path class="dispatch-symbol" fill="none" stroke="white" stroke-width="5"/>
      <g class="dispatch-lights" stroke-width="9" stroke-linecap="round">
        <path stroke="#00bcff" d="M7-13V-4"/><path stroke="#fe294e" d="M7 4V13"/>
      </g>
    </g>`;
  return map;
}

export function createLifeRouteDemo(visual, copy, clearFeature) {
  const panel = visual.closest('#liferoute-ai');
  const description = copy.textContent;
  const controls = document.createElement('div');
  controls.className = 'dispatch-controls';
  controls.hidden = true;
  controls.innerHTML = `
    <button type="button">← Vehicles</button><button type="button">Pause</button><button type="button">↻ Replay</button>`;
  copy.after(controls);
  const [back, pause, replay] = controls.querySelectorAll('button');

  const pick = document.createElement('div');
  pick.className = 'dispatch-pick';
  pick.setAttribute('role', 'group');
  pick.setAttribute('aria-label', 'Simulate an emergency response');
  const buttons = calls.map(call => {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = call.unit;
    button.setAttribute('aria-label', 'Simulate dispatch: ' + call.unit);
    button.style.left = call.position[0] + '%';
    button.style.top = call.position[1] + '%';
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5L19 12L8 19Z"/></svg>';
    button.addEventListener('click', () => {
      clearFeature();
      run(call);
      back.focus({ preventScroll: true });
    });
    pick.append(button);
    return button;
  });
  const conversation = document.createElement('div');
  conversation.className = 'dispatch-call';
  conversation.innerHTML = `
    <div class="dispatch-caller">
      <span class="dispatch-avatar"></span>
      <b>Tiranë · Simulated call</b>
      <div class="dispatch-waveform" aria-hidden="true"></div>
    </div>
    <div class="dispatch-transcript"><b></b> <span></span></div>
    <div class="dispatch-prompt"><b></b><span></span></div>
    <div class="dispatch-reply"><b></b> <span></span></div>`;
  const avatar = visual.querySelector('img').cloneNode();
  avatar.removeAttribute('class');
  avatar.alt = '';
  conversation.querySelector('.dispatch-avatar').append(avatar);
  const waveform = conversation.querySelector('.dispatch-waveform');
  const transcript = conversation.querySelector('.dispatch-transcript');
  const prompt = conversation.querySelector('.dispatch-prompt');
  const reply = conversation.querySelector('.dispatch-reply');
  waveform.innerHTML = [28, 55, 84, 48, 95, 70, 44, 62, 90, 52, 28]
    .map((height, i) => `<i style="height:${height}%;animation-delay:-${i * 83}ms"></i>`).join('');
  const map = routeMap();
  visual.append(pick, conversation, map);
  const track = map.querySelector('.dispatch-track');
  const alternatePath = map.querySelector('.dispatch-alternate');
  const slow = map.querySelector('.dispatch-slow');
  const fast = map.querySelector('.dispatch-fast');
  const route = map.querySelector('.dispatch-route');
  const trail = map.querySelector('.dispatch-trail');
  const corridor = map.querySelector('.dispatch-corridor');
  const lights = map.querySelector('.dispatch-signals');
  const vehicle = map.querySelector('.dispatch-vehicle');
  const pin = map.querySelector('.dispatch-pin');
  const cards = [...panel.querySelectorAll('.product-features button')];
  const labels = cards.map(card => card.querySelector('span'));
  const values = cards.map(card => card.querySelector('strong'));
  const defaults = cards.map((_, i) => [labels[i].textContent, values[i].textContent]);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let active, frame, pausedAt, start, draw;

  function resumeControls() {
    pausedAt = null;
    delete visual.dataset.paused;
    pause.textContent = 'Pause';
  }

  function reset() {
    if (!active) return;
    cancelAnimationFrame(frame);
    resumeControls();
    delete visual.dataset.dispatch;
    delete visual.dataset.call;
    pick.hidden = false;
    controls.hidden = true;
    copy.textContent = description;
    defaults.forEach(([label, value], i) => {
      cards[i].disabled = false;
      labels[i].textContent = label;
      values[i].textContent = value;
    });
    active = null;
  }

  function run(call) {
    cancelAnimationFrame(frame);
    active = call;
    resumeControls();
    pause.hidden = false;
    pick.hidden = true;
    controls.hidden = false;
    cards.forEach(card => card.disabled = true);
    const { fastest, alternate, saved } = compareRoutes(call.routes);
    const address = call.destination + ' · ' + call.landmark;
    const savings = Math.floor(saved / 60) + 'm ' + saved % 60 + 's';
    transcript.querySelector('b').textContent = reply.querySelector('b').textContent = call.speaker;
    const [lead, rest] = call.transcript.split(call.incident);
    const [middle, end] = rest.split(call.destination);
    const incident = document.createElement('mark');
    const location = document.createElement('mark');
    incident.textContent = call.incident;
    location.textContent = call.destination;
    transcript.querySelector('span').replaceChildren(lead, incident, middle, location, end);
    prompt.querySelector('span').textContent = call.question;
    reply.querySelector('span').textContent = call.reply;
    map.style.color = call.color;
    for (const line of [track, route, trail, corridor]) line.setAttribute('d', fastest.path);
    alternatePath.setAttribute('d', alternate.path);
    slow.setAttribute('transform', `translate(490 ${alternate.bridge})`);
    fast.setAttribute('transform', `translate(490 ${fastest.bridge})`);
    slow.querySelector('text').textContent = 'Traffic · ' + clock(alternate.time);
    const length = track.getTotalLength();
    const signals = fastest.signals;
    lights.innerHTML = buildSignals(track, length, signals);
    corridor.style.strokeDashoffset = 1;
    const from = track.getPointAtLength(0);
    const to = track.getPointAtLength(length);
    map.querySelector('.dispatch-origin').setAttribute('transform', `translate(${from.x} ${from.y})`);
    pin.setAttribute('transform', `translate(${to.x} ${to.y})`);
    pin.querySelector('text').textContent = call.pin;
    vehicle.querySelector('.dispatch-symbol').setAttribute('d', {
      Medical: 'M-26 0H-6M-16-10V10',
      Traffic: 'M-24-7H-13L-7 0L-13 7H-24Z',
      Fire: 'M-31-7H-3M-31 7H-3M-25-7V7M-15-7V7M-6-7V7',
    }[call.type]);

    function showPhase(phase) {
      visual.dataset.dispatch = phase;
      const inCall = ['listening', 'suggesting', 'confirmed'].includes(phase);
      visual.toggleAttribute('data-call', inCall);
      const confirmed = phase === 'confirmed';
      const comparing = phase === 'comparing';
      const arrived = phase === 'arrived';
      pause.hidden = arrived;
      prompt.querySelector('b').textContent = confirmed ? 'Operator asks · AI suggestion' : '✦ AI suggests asking';
      fast.querySelector('text').textContent = (comparing ? 'Clear' : 'AI pick') + ' · ' + clock(fastest.time);
      const [heading, detail] = {
        listening: ['AI extracts call details', 'It identifies the incident and location as the caller speaks.'],
        suggesting: ['AI suggests a question', call.symptom
          ? 'AI prompts the operator to ask about the leg injury.'
          : 'The operator needs a more precise location.'],
        confirmed: call.symptom
          ? ['Patient response', 'The patient reports bleeding below the knee.']
          : ['Location confirmed', address],
        comparing: ['AI compares two routes', 'Traffic adds ' + clock(alternate.delay) + ' on one bridge.'],
        routing: ['AI picks the fastest route', 'LifeRoute requests green lights along the route.'],
        moving: ['LifeRoute · Green wave', 'Lights turn green ahead of the ' + call.unit.toLowerCase() + '.'],
        arrived: ['On scene · ' + savings + ' saved', address],
      }[phase];
      const title = document.createElement('strong');
      title.textContent = heading;
      copy.replaceChildren(title, document.createElement('br'), detail);
      const stats = inCall ? [
        ['AI · Incident', phase === 'listening' ? 'Listening…' : call.type],
        ['AI · Location', phase === 'listening' ? 'Listening…' : call.destination],
        call.symptom
          ? [call.symptom, confirmed ? call.detail : 'Unknown']
          : ['Exact spot', confirmed ? call.landmark : 'Unconfirmed'],
        ['Unit', call.unit],
      ] : [
        comparing ? ['With traffic', clock(alternate.time)] : ['Green lights', '0 / ' + signals.length],
        [comparing ? 'Clear route' : 'AI route', clock(fastest.time)],
        ['Time saved', comparing ? 'Comparing…' : savings], ['Simulated ETA', arrived ? 'Arrived' : '—'],
      ];
      stats.forEach(([label, value], i) => {
        labels[i].textContent = label;
        values[i].textContent = value;
      });
    }

    let lastPhase, lastCount;
    start = performance.now();
    draw = now => {
      const elapsed = now - start;
      const { phase, progress, eta, drawn } = dispatchFrame(elapsed, fastest.time);
      if (phase !== lastPhase) {
        showPhase(phase);
        lastCount = undefined;
      }
      lastPhase = phase;
      if (phase === 'listening') {
        if (elapsed >= 650 && values[0].textContent !== call.type) values[0].textContent = call.type;
        if (elapsed >= 1400 && values[1].textContent !== call.destination) values[1].textContent = call.destination;
      }
      if (elapsed >= callTime) {
        const position = motion.matches ? Number(phase === 'arrived') : progress;
        if (phase !== 'comparing') {
          const count = greenLights(signals, progress);
          if (count !== lastCount) {
            lastCount = count;
            values[0].textContent = count + ' / ' + signals.length;
            Array.from(lights.children).forEach((light, i) => light.classList.toggle('is-green', i < count));
          }
          // Let the green wave reach each crossing ahead of the vehicle.
          const cleared = count === signals.length ? 1 : count ? signals[count - 1][0] : 0;
          corridor.style.strokeDashoffset = 1 - Math.max(position, cleared);
        }
        if ((phase === 'routing' || phase === 'moving') && values[3].textContent !== eta) values[3].textContent = eta;
        route.style.strokeDashoffset = alternatePath.style.strokeDashoffset = motion.matches ? 0 : 1 - drawn;
        trail.style.strokeDashoffset = 1 - position;
        const distance = position * length;
        const point = track.getPointAtLength(distance);
        const before = track.getPointAtLength(Math.max(0, distance - 10));
        const after = track.getPointAtLength(Math.min(length, distance + 10));
        const angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
        vehicle.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle})`);
      }
      if (phase !== 'arrived') frame = requestAnimationFrame(draw);
    };
    draw(start);
  }

  function chooseAgain() {
    const button = buttons[calls.indexOf(active)];
    reset();
    button?.focus({ preventScroll: true });
  }
  back.addEventListener('click', chooseAgain);
  pause.addEventListener('click', () => {
    const now = performance.now();
    if (pausedAt === null) {
      pausedAt = now;
      cancelAnimationFrame(frame);
      visual.dataset.paused = '';
      pause.textContent = 'Resume';
    } else {
      start += now - pausedAt;
      resumeControls();
      draw(now);
    }
  });
  replay.addEventListener('click', () => run(active));
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && active) chooseAgain();
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) reset();
  }).observe(visual);
  return { reset };
}
