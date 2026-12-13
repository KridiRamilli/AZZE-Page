// Fictional source excerpts for the local demo. Positions refer to the 1671 × 941 art.
export const sources = [
  {
    file: 'Launch.png', x: 218, y: 220,
    route: 'M350 299C470 348 480 488 650 518',
    questions: [
      ['When is the launch?', 'June 12 at 6 PM.', 'Date', 'June 12 · 18:00'],
      ['Where is the event?', 'Studio 4 in Tirana.', 'Venue', 'Studio 4, Tirana'],
      ['How much is admission?', 'Entry is free.', 'Tickets', 'Free admission'],
    ],
  },
  {
    file: 'Demo.mp4', x: 151, y: 398,
    route: 'M260 407C398 366 452 517 650 518',
    questions: [
      ['What does the demo show?', 'AI counts store visits.', '0:14', '“We count every visit.”'],
      ['How often do stats update?', 'Every 10 seconds.', '0:32', '“Stats refresh every 10s.”'],
      ['When is an alert sent?', 'At 5 people in line.', '1:08', '“At five, we alert staff.”'],
    ],
  },
  {
    file: 'Returns.pdf', x: 159, y: 583,
    route: 'M260 654C436 760 463 530 650 518',
    questions: [
      ['What is our return policy?', 'Return items within 30 days.', '§ 1', '“30 days from purchase.”'],
      ['Can I return online orders in store?', 'Yes, with your receipt.', '§ 2', '“Bring your receipt to any store.”'],
      ['When will I get a refund?', 'In 3–5 business days.', '§ 3', '“Allow 3–5 business days.”'],
    ],
  },
  {
    file: 'Sales.xlsx', x: 372, y: 536,
    route: 'M435 522Q487 513 650 518',
    questions: [
      ['What were our total sales?', 'Sales totaled €84,200.', 'B8', 'Total · €84,200'],
      ['Which product sold best?', 'Nova led with 340 units.', 'C3', 'Nova · 340 units'],
      ['How much did sales grow?', 'Up 12% last quarter.', 'D8', 'Quarterly growth · +12%'],
    ],
  },
];

// The incoming signal and the network light up before typing begins.
export function replyFrame(text, elapsed) {
  if (elapsed < 850) return 'Searching…';
  if (elapsed < 1750) return 'Reading…';
  const count = Math.floor((elapsed - 1750) / 35);
  return count < text.length ? text.slice(0, count) + '▏' : text;
}

export function createAktiDemo(visual, copy, clearFeature) {
  const panel = visual.closest('#azze-rag');
  const menu = document.createElement('div');
  menu.className = 'akti-menu';
  menu.innerHTML = `
    <small>Choose a file to try the demo</small>
    <div class="akti-questions" hidden>
      <div class="akti-heading"><strong></strong><button type="button" aria-label="Close demo">×</button></div>
      <div role="group" aria-label="Suggested questions"></div>
    </div>`;
  copy.after(menu);
  const hint = menu.querySelector('small');
  const questions = menu.querySelector('.akti-questions');
  const choices = questions.querySelector('[role="group"]');
  const demo = document.createElement('div');
  demo.className = 'akti-demo';
  demo.innerHTML = `
    <div class="akti-files" role="group" aria-label="Sample files"></div>
    <svg viewBox="0 0 1671 941" aria-hidden="true">
      <path class="akti-retrieve" pathLength="1"/>
      <g class="akti-network">
        <path d="M648 518L693 353L925 311L1042 375L1129 466M648 518L699 639L814 709L1058 588"/>
        ${[[648,518],[693,353],[699,639],[925,311],[814,709],[1042,375],[1058,588],[1129,466]]
          .map(([x,y],i) => `<circle cx="${x}" cy="${y}" r="19" style="--i:${i}"/>`).join('')}
      </g>
      <path class="akti-send" pathLength="1" d="M1009 520Q1095 518 1190 506"/>
    </svg>
    <div class="akti-reply" hidden>
      <div aria-hidden="true"></div>
      <button type="button"></button>
    </div>
    <span class="visually-hidden" role="status" aria-atomic="true"></span>`;
  visual.append(demo);
  const reply = demo.querySelector('.akti-reply');
  const answer = reply.querySelector('div');
  const cite = reply.querySelector('button');
  const status = demo.querySelector('[role="status"]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active, question, frame;

  const files = sources.map(source => {
    const file = document.createElement('button');
    file.type = 'button';
    file.title = source.file;
    file.setAttribute('aria-label', source.file);
    file.setAttribute('aria-pressed', 'false');
    file.style.left = source.x / 1671 * 100 + '%';
    file.style.top = source.y / 941 * 100 + '%';
    file.addEventListener('click', event => {
      if (source === active) return reset();
      clearFeature();
      reset();
      active = source;
      file.setAttribute('aria-pressed', 'true');
      panel.dataset.akti = 'choose';
      copy.hidden = hint.hidden = true;
      questions.hidden = false;
      questions.querySelector('strong').textContent = 'Demo · ' + source.file;
      demo.querySelector('.akti-retrieve').setAttribute('d', source.route);
      choices.replaceChildren(...source.questions.map(item => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = item[0];
        button.setAttribute('aria-pressed', 'false');
        button.addEventListener('click', () => ask(item, button));
        return button;
      }));
      if (!event.detail) choices.firstElementChild.focus({ preventScroll: true });
    });
    demo.querySelector('.akti-files').append(file);
    return file;
  });

  function reset() {
    if (!active) return;
    cancelAnimationFrame(frame);
    delete panel.dataset.akti;
    files.forEach(file => file.setAttribute('aria-pressed', 'false'));
    questions.hidden = reply.hidden = true;
    copy.hidden = hint.hidden = false;
    status.textContent = '';
    active = question = null;
  }

  function showReply(excerpt) {
    const [, text, location, quote] = question;
    const reference = active.file + ' · ' + location;
    panel.dataset.akti = excerpt ? 'source' : 'answer';
    answer.textContent = excerpt ? quote : text;
    cite.textContent = excerpt ? '← Answer' : reference;
    cite.setAttribute('aria-label', excerpt ? 'Back to answer' : 'Show source ' + reference);
    status.textContent = answer.textContent + ' ' + reference;
  }

  function ask(item, button) {
    cancelAnimationFrame(frame);
    question = item;
    for (const choice of choices.children) choice.setAttribute('aria-pressed', String(choice === button));
    reply.hidden = false;
    if (reduced.matches) return showReply(false);
    answer.textContent = replyFrame(item[1], 0);
    status.textContent = 'Searching ' + active.file;
    panel.dataset.akti = 'search';
    // Restart the signal even when a second question interrupts the same phase.
    for (const animation of demo.querySelector('svg').getAnimations({ subtree: true })) animation.currentTime = 0;
    const start = performance.now();
    function draw(now) {
      const text = replyFrame(item[1], now - start);
      if (text === item[1] || reduced.matches) return showReply(false);
      if (answer.textContent !== text) answer.textContent = text;
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }

  cite.addEventListener('click', () => showReply(panel.dataset.akti !== 'source'));
  function close() {
    const file = files[sources.indexOf(active)];
    reset();
    file?.focus({ preventScroll: true });
  }
  questions.querySelector('button').addEventListener('click', close);
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && active) close();
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) reset();
  }).observe(visual);
  return { reset };
}
