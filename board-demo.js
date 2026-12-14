const lessons = {
  triangle: {
    name: 'Right triangle',
    hint: 'Square both lengths, add them, then take the square root.',
    wrong: ['Square each side before adding.', 'That’s c². Take the square root.'],
  },
  cube: {
    name: 'Cube volume',
    hint: 'Count one layer, then multiply by the number of layers.',
    wrong: ['That’s one layer. Count both layers.', 'Multiply the three lengths together.'],
  },
};

export function boardProblem(shape, practice = false) {
  if (shape === 'triangle') {
    const [a, b] = practice ? [6, 8] : [3, 4];
    const sum = a * a + b * b;
    const answer = Math.sqrt(sum);
    return {
      a, b, answer, choices: [a + b, answer, sum],
      question: `The legs measure ${a} and ${b}. How long is the hypotenuse?`,
      ink: `${a}²+${b}²=c²`, working: `${a * a} + ${b * b} = ${sum}`,
      result: 'c = ' + answer, explanation: 'The square root of ' + sum + ' is ' + answer + '.',
    };
  }
  const n = practice ? 2 : 3;
  return {
    n, answer: n ** 3, choices: [n * n, n * (n + 1), n ** 3],
    question: `How many unit cubes fit in a ${n} × ${n} × ${n} cube?`,
    ink: 'V=' + n + '³', working: `${n} × ${n} = ${n * n}`,
    result: 'V = ' + n ** 3, explanation: n + ' layers of ' + n*n + ' cubes make ' + n ** 3 + ' unit cubes.',
  };
}

const clamp = t => Math.max(0, Math.min(t, 1));
export function boardFrame(ms) {
  const ink = clamp(ms / 2100);
  const diagram = clamp((ms - 2100) / 2100);
  const phase = ms < 2100 ? 'write' : ms < 4200 ? 'draw' : ms < 6000 ? 'solve' : 'complete';
  return { ink, diagram, phase };
}

// Single-line pen strokes, in a 40 × 60 writing cell.
const glyphs = {
  '2': 'M4 15C7-4 40-5 35 14Q32 26 3 53Q16 50 38 54',
  '3': 'M3 8Q34-10 35 7Q35 19 13 25C55 17 31 71 1 50',
  '4': 'M24 0L1 37L40 34M31 8L26 58',
  '6': 'M33 2C8 10-10 58 18 56C43 55 45 20 22 26Q14 27 5 35',
  '8': 'M17 25C-8 14 14-5 30 3C54 15 1 32 3 46C8 70 65 51 17 25',
  '+': 'M1 32L39 31M22 11L18 51',
  '=': 'M2 23L39 22M1 38L38 37',
  c: 'M35 25C31 9 4 25 4 45Q5 65 34 49',
  V: 'M4 3L13 57Q22 36 42 0',
};

function penStrokes(text) {
  let x = 0;
  return [...text].map(char => {
    const power = char === '²' || char === '³';
    const glyph = power ? char.normalize('NFKC') : char;
    const stroke = `<path transform="translate(${x} ${power ? -10 : 0}) scale(${power ? .56 : 1})"
      d="${glyphs[glyph]}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>`;
    x += power ? 32 : 53;
    return stroke;
  }).join('');
}

function triangle({ a, b }) {
  return `<g transform="translate(882 306)">
    <path class="lesson-area" d="M0 0V174H232Z" fill="url(#lesson-sky)"/>
    <path class="lesson-edge" d="M0 0V174H232Z" fill="none" stroke="white" stroke-width="7"
      stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1"/>
    <g class="lesson-labels" text-anchor="middle">
      <path d="M0 145H29V174" fill="none" stroke="white" stroke-width="5"/>
      <text x="-34" y="110">${a}</text><text x="116" y="237">${b}</text>
    </g>
    <text class="lesson-unknown" x="157" y="75" fill="#a8fbff" text-anchor="middle">c</text>
  </g>`;
}

// Orthographic projection. Draw the farthest unit cubes first within each layer.
function cube(n) {
  const layers = [];
  for (let level = 0; level < n; level++) {
    const blocks = [];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        blocks.push(`<use href="#lesson-block" x="${(i-j)*48}" y="${(i+j)*20 - level*54}"/>`);
      }
    }
    layers.push(`<g class="lesson-layer">${blocks.join('')}</g>`);
  }
  return `<g transform="translate(993 422) scale(${3/n}) translate(0 ${(n-3)*7})">${layers.join('')}</g>`;
}

function screen() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 1568 1003');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('board-lesson');
  svg.innerHTML = `
    <defs>
      <linearGradient id="lesson-glass" x2=".8" y2="1">
        <stop stop-color="#50439e"/><stop offset=".55" stop-color="#293576"/><stop offset="1" stop-color="#2767a0"/>
      </linearGradient>
      <linearGradient id="lesson-sky" x2=".9" y2="1">
        <stop stop-color="#ff92f5"/><stop offset=".52" stop-color="#9676ff"/><stop offset="1" stop-color="#44e5ff"/>
      </linearGradient>
      <radialGradient id="lesson-tip">
        <stop offset=".16" stop-color="white"/><stop offset=".35" stop-color="#8af9ff" stop-opacity=".75"/>
        <stop offset="1" stop-color="#36cfff" stop-opacity="0"/>
      </radialGradient>
      <pattern id="lesson-grid" width="42" height="42" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="2.5" fill="#bddeff" opacity=".32"/>
      </pattern>
      <g id="lesson-block" stroke="#e5f6ff" stroke-width="3" stroke-linejoin="round">
        <path d="M0-20L48 0L0 20L-48 0Z" fill="#acdeff"/>
        <path d="M-48 0L0 20V74L-48 54Z" fill="#9772ef"/>
        <path d="M48 0L0 20V74L48 54Z" fill="#358fdb"/>
      </g>
      <!-- The notch on the right leaves the original stylus in front of the lesson. -->
      <path id="lesson-display" d="M262 130Q262 90 297 94L1221 204Q1249 205 1247 242L1241 482
        L1136 544L1096 580L1148 573L1240 531L1233 742Q1232 775 1198 776L327 810
        Q292 811 291 778Z"/>
    </defs>
    <use href="#lesson-display" fill="url(#lesson-glass)"/>
    <use href="#lesson-display" fill="url(#lesson-grid)" stroke="#b5caff" stroke-width="4"/>
    <g fill="white" font-size="62" font-weight="600">
      <g class="lesson-ink" transform="translate(344 266) scale(1.24) skewX(-6)" fill="none"
        stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="5"/>
      <g class="lesson-diagram"/>
      <g class="lesson-ai">
        <path d="M352 411Q355 437 379 440Q355 444 352 469Q349 444 325 440Q349 437 352 411" fill="#8af9ff"/>
        <text x="390" y="458" font-size="49" fill="#a2faff">AI</text>
        <path d="M470 441H763" stroke="#adfaff" stroke-opacity=".5" stroke-width="3"/>
      </g>
      <text class="lesson-work" x="334" y="557"/>
      <g class="lesson-result">
        <text x="334" y="690" fill="#91fcff" font-size="96"/>
        <path d="M333 716Q463 709 597 713" fill="none" stroke="#91fcff" stroke-width="6" stroke-linecap="round"/>
      </g>
    </g>`;
  return svg;
}

export function createBoardDemo(visual, copy, clearFeature) {
  const panel = visual.closest('#azze-smart-board');
  const description = copy.textContent;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stats = [...visual.parentElement.querySelectorAll('.product-features strong')];
  const defaults = stats.map(el => el.textContent);
  const board = screen();
  const ink = board.querySelector('.lesson-ink');
  const diagram = board.querySelector('.lesson-diagram');
  const ai = board.querySelector('.lesson-ai');
  const work = board.querySelector('.lesson-work');
  const result = board.querySelector('.lesson-result');
  const controls = document.createElement('div');
  controls.className = 'board-controls';
  controls.hidden = true;
  controls.innerHTML = `
    <div role="group" aria-label="Possible answers" hidden></div>
    <button type="button">Try one</button>
    <button type="button"></button>
    <button type="button" aria-label="Replay lesson">↻</button>
    <button type="button" aria-label="Close lesson">×</button>`;
  copy.after(controls);
  const [answers, practice, swap, replay, close] = controls.children;
  let frame, shape, problem, opener;

  function entry(kind, label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'board-start board-' + kind;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => {
      clearFeature();
      opener = button;
      start(kind === 'cube' ? 'cube' : 'triangle');
    });
    visual.append(button);
  }
  entry('chip', 'Play the AI Smart Board lesson');
  entry('triangle', 'Explore the right triangle');
  entry('cube', 'Explore cube volume');
  entry('pen', 'Show the handwritten solution');

  function caption(title, detail, values) {
    const strong = document.createElement('strong');
    strong.textContent = title;
    copy.replaceChildren(strong, document.createElement('br'), detail);
    stats.forEach((el, i) => el.textContent = values[i]);
  }

  function reset() {
    if (controls.hidden) return;
    cancelAnimationFrame(frame);
    controls.hidden = true;
    board.remove();
    delete visual.dataset.lesson;
    copy.textContent = description;
    stats.forEach((el, i) => el.textContent = defaults[i]);
  }

  function finish(correct = false) {
    work.style.opacity = result.style.opacity = 1;
    const unknown = diagram.querySelector('.lesson-unknown');
    if (unknown) unknown.textContent = problem.answer;
    caption(correct ? 'Correct!' : lessons[shape].name, problem.explanation,
      [problem.ink, problem.n ? '3D cube' : 'Triangle', 'Recognized', problem.result]);
  }

  function quiz() {
    const lesson = lessons[shape];
    const values = [problem.ink, problem.n ? '3D cube' : 'Triangle', 'Recognized', 'Your turn'];
    caption('Your turn', problem.question, values);
    answers.replaceChildren(...problem.choices.map(value => {
      const choice = document.createElement('button');
      choice.type = 'button';
      choice.textContent = value;
      choice.addEventListener('click', () => {
        if (value === problem.answer) {
          finish(true);
          answers.hidden = true;
          swap.hidden = false;
          replay.focus({ preventScroll: true });
        } else {
          const wrong = problem.choices.filter(v => v !== problem.answer);
          caption('Try again', lesson.wrong[wrong.indexOf(value)], values);
          choice.disabled = true;
          answers.querySelector('button:enabled').focus({ preventScroll: true });
        }
      });
      return choice;
    }));
    answers.hidden = false;
    answers.firstElementChild.focus({ preventScroll: true });
  }

  function start(kind, interactive = false) {
    cancelAnimationFrame(frame);
    shape = kind;
    problem = boardProblem(shape, interactive);
    const lesson = lessons[shape];
    visual.dataset.lesson = shape;
    if (!board.isConnected) visual.append(board);
    controls.hidden = false;
    answers.hidden = true;
    practice.hidden = swap.hidden = interactive;
    swap.textContent = shape === 'triangle' ? 'Cube' : 'Triangle';
    ink.innerHTML = penStrokes(problem.ink);
    diagram.innerHTML = problem.n ? cube(problem.n) : triangle(problem);
    work.textContent = problem.working;
    result.querySelector('text').textContent = problem.result;
    const strokes = [...ink.children].map(path => ({ path, length: path.getTotalLength() }));
    const tip = document.createElementNS(ink.namespaceURI, 'circle');
    tip.setAttribute('r', '24');
    tip.setAttribute('fill', 'url(#lesson-tip)');
    tip.setAttribute('stroke', 'none');
    ink.append(tip);
    const layers = [...diagram.querySelectorAll('.lesson-layer')];
    const edge = diagram.querySelector('.lesson-edge');
    const area = diagram.querySelector('.lesson-area');
    const labels = diagram.querySelector('.lesson-labels');
    const unknown = diagram.querySelector('.lesson-unknown');
    const visualName = problem.n ? '3D cube' : 'Triangle';
    const started = performance.now();
    let last;
    function draw(now) {
      const elapsed = interactive || reduced.matches ? 6000 : now - started;
      const { ink: written, diagram: built, phase } = boardFrame(elapsed);
      const cursor = written * strokes.length;
      tip.style.opacity = phase === 'write' ? 1 : 0;
      strokes.forEach(({ path, length }, i) => {
        const progress = clamp(cursor - i);
        path.style.strokeDashoffset = 1 - progress;
        if (cursor >= i && cursor < i + 1) {
          const point = path.getPointAtLength(length * progress);
          tip.setAttribute('transform', path.getAttribute('transform'));
          tip.setAttribute('cx', point.x);
          tip.setAttribute('cy', point.y);
        }
      });
      ai.style.opacity = clamp(built * 4);
      work.style.opacity = interactive ? 0 : clamp((elapsed - 4200) / 350);
      result.style.opacity = interactive ? 0 : clamp((elapsed - 5500) / 500);
      if (edge) {
        edge.style.strokeDashoffset = 1 - built;
        area.style.opacity = clamp(built * 2 - 1);
        labels.style.opacity = clamp(built * 3 - 2);
        unknown.style.opacity = labels.style.opacity;
      }
      layers.forEach((layer, i) => {
        const t = clamp(built * layers.length - i);
        layer.style.opacity = t;
        layer.setAttribute('transform', 'translate(0 ' + (-80 * (1-t)**2) + ')');
      });
      if (phase !== last) {
        last = phase;
        if (phase === 'write') caption('Digital pen', 'A student writes an equation on the board.',
          ['Writing…', '—', 'Reading…', '—']);
        if (phase === 'draw') caption('AI reads the handwriting', problem.n ? 'The board builds the cube one layer at a time.' : 'The board draws a triangle with sides 3 and 4.',
          [problem.ink, visualName, 'Recognized', 'Drawing…']);
        if (phase === 'solve') caption(lesson.name, lesson.hint, [problem.ink, visualName, 'Recognized', 'Solving…']);
        if (phase === 'complete') interactive ? quiz() : finish();
      }
      if (phase !== 'complete') frame = requestAnimationFrame(draw);
    }
    draw(started);
    if (!interactive && document.activeElement === opener) practice.focus({ preventScroll: true });
  }

  function exit() {
    reset();
    opener.focus({ preventScroll: true });
  }
  practice.addEventListener('click', () => start(shape, true));
  swap.addEventListener('click', () => start(shape === 'triangle' ? 'cube' : 'triangle'));
  replay.addEventListener('click', () => start(shape));
  close.addEventListener('click', exit);
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !controls.hidden) exit();
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) reset();
  }).observe(visual);
  return { reset };
}
