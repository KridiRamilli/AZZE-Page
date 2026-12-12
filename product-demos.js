// Coordinates follow the transparent WebP artwork in a 1000 × 1000 viewBox.
const stories = {
  'training-lab': {
    paths: [
      'M173 321 C260 355 234 563 387 575',
      'M173 443 C254 455 279 567 387 575',
      'M173 570 L387 575',
      'M173 705 C254 705 240 580 387 575',
      'M173 820 C220 798 250 580 387 575',
      'M670 545 C792 548 734 363 864 363',
      'M670 550 L868 565',
      'M670 555 C766 565 770 730 864 730',
    ],
    steps: [
      [130, 570, 'Prepare', 'Pair product photos with the descriptions your team has approved.'],
      [535, 565, 'Fine-tune', 'Train a vision-language model to describe each item in your brand’s voice.'],
      [862, 370, 'Evaluate', 'Compare the captions with expert examples on photos the model hasn’t seen.'],
    ],
  },
  'azze-rag': {
    paths: [
      'M112 277 Q260 500 405 462',
      'M175 390 Q265 477 405 462',
      'M254 477 L405 462',
      'M590 464 Q651 453 748 487',
      'M766 441 L871 402 M757 509 L863 470',
    ],
    steps: [
      [180, 384, 'Ask', '“Can I return an online order to a store?”'],
      [510, 385, 'Retrieve', 'Find the relevant passages in the returns policy and store handbook.'],
      [836, 512, 'Answer', '“Yes. Bring your receipt within 30 days.” Source: Returns policy, section 3.'],
    ],
  },
  'liferoute-ai': {
    paths: [
      'M248 265 Q276 280 255 339',
      'M208 830 Q290 779 456 703 T680 612 Q745 600 702 564 T751 538',
    ],
    steps: [
      [206, 246, 'Receive', 'A dispatcher confirms the caller’s location and records the incident.'],
      [393, 736, 'Coordinate', 'The crew receives the pickup point and follows the highlighted route.'],
      [752, 531, 'Arrive', 'The hospital sees the updated arrival time and can prepare for the handoff.'],
    ],
  },
  'azze-clip': {
    paths: [
      'M92 700 L502 647',
      'M218 904 L787 904',
      'M594 475 Q618 274 746 233',
      'M594 475 Q650 450 777 437',
      'M594 475 Q665 565 720 686',
    ],
    steps: [
      [337, 456, 'Find', 'Scan a travel video for moments where the scene or story changes.'],
      [580, 854, 'Cut', 'Set the cuts between the presenter, the city panorama and the castle.'],
      [835, 466, 'Preview', 'Review three separate clips and choose the one you want to share.'],
    ],
  },
  'azze-smart-board': {
    paths: [
      'M445 537 L568 537',
      'M450 247 L450 425 L564 425 Z',
      'M585 500 C618 388 626 215 650 395 S698 235 722 375',
      'M590 600 Q647 598 700 532',
    ],
    steps: [
      [702, 532, 'Write', 'Write a² + b² = c² on the board with a digital pen.'],
      [497, 370, 'Visualize', 'Connect each term to its corresponding side of a right triangle.'],
      [503, 522, 'Solve', 'Try legs of 3 and 4 units. Their squares add up to 25, so the hypotenuse is 5.'],
    ],
  },
};

export function createProductDemo(panel) {
  const { paths, steps } = stories[panel.id];
  const visual = panel.querySelector('.product-visual');
  const art = visual.querySelector('img');
  const width = Number(art.getAttribute('width'));
  const height = Number(art.getAttribute('height'));
  visual.style.setProperty('--art-ratio', width / height);
  const trace = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  trace.classList.add('product-trace');
  trace.setAttribute('viewBox', '0 0 1000 1000');
  trace.setAttribute('preserveAspectRatio', 'none');
  trace.setAttribute('aria-hidden', 'true');
  paths.forEach((line, index) => {
    const path = document.createElementNS(trace.namespaceURI, 'path');
    path.setAttribute('d', line);
    path.setAttribute('pathLength', '1');
    path.style.setProperty('--delay', index * .09 + 's');
    trace.append(path);
  });
  const spot = document.createElement('span');
  spot.className = 'product-spot';
  spot.hidden = true;
  visual.append(trace, spot);

  const explore = panel.querySelector('.product-explore');
  const controls = panel.querySelector('.product-demo');
  const copy = panel.querySelector('.product-copy p');
  copy.setAttribute('aria-live', 'polite');
  const description = copy.textContent;
  controls.innerHTML = `
    <button type="button" aria-label="Previous step">←</button>
    <output></output>
    <button type="button" aria-label="Next step">→</button>
    <button type="button" class="demo-close" aria-label="Close example">×</button>`;
  const [previous, next, close] = controls.querySelectorAll('button');
  const count = controls.querySelector('output');
  let current = 0;

  function showStep(index) {
    current = (index + steps.length) % steps.length;
    visual.dataset.step = current;
    const [x, y, title, detail] = steps[current];
    spot.style.left = x / 10 + '%';
    spot.style.top = y / 10 + '%';
    const label = document.createElement('strong');
    label.textContent = title + '. ';
    copy.replaceChildren(label, detail);
    count.textContent = (current + 1) + ' / ' + steps.length;
  }

  function toggle(open) {
    explore.hidden = open;
    controls.hidden = !open;
    spot.hidden = !open;
    explore.setAttribute('aria-expanded', String(open));
    if (open) showStep(0);
    else {
      delete visual.dataset.step;
      copy.textContent = description;
    }
    (open ? next : explore).focus({ preventScroll: true });
  }

  explore.addEventListener('click', () => toggle(true));
  next.addEventListener('click', () => showStep(current + 1));
  previous.addEventListener('click', () => showStep(current - 1));
  close.addEventListener('click', () => toggle(false));
  controls.addEventListener('keydown', event => {
    if (event.key === 'Escape') toggle(false);
  });
  return visual;
}
