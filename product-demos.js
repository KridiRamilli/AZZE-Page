import { createModelDemo } from './model-demo.js';
import './model-demo.css';
import { createAktiDemo } from './akti-demo.js';
import './akti-demo.css';
import { createLifeRouteDemo } from './liferoute-demo.js';
import './liferoute-demo.css';
import { createClipDemo } from './clip-demo.js';
import './clip-demo.css';
import { createBoardDemo } from './board-demo.js';
import './board-demo.css';

// Steps: x, y on the 1000 × 1000 artwork, icon, feature, value, example.
const stories = {
  'training-lab': {
    paths: [
      'M170 310 C260 361 272 525 369 565',
      'M175 435 C254 470 284 541 364 569',
      'M179 563 C238 550 296 573 362 573',
      'M179 701 C244 673 291 595 364 579',
      'M177 822 C240 769 285 619 367 585',
      'M660 566 C729 557 749 428 821 407',
      'M660 581 C724 600 771 567 823 567',
      'M677 610 C734 633 762 705 821 730',
    ],
    steps: [
      [132, 565, 'grid', 'Training data', 'Text + images', 'Pair product photos with the descriptions your team has approved.'],
      [510, 562, 'spark', 'Adaptation', 'Fine-tuning', 'Train a vision-language model to describe each item in your brand’s voice.'],
      [605, 342, 'focus', 'Evaluation', 'Unseen photos', 'Compare the captions with expert examples on photos the model hasn’t seen.'],
      [884, 578, 'layers', 'Model types', 'LLM · VLM', 'Use an LLM for text or a VLM for images and text.'],
    ],
  },
  'azze-rag': {
    paths: [
      'M230 374 C285 453 304 534 388 550 H422',
      'M277 605 Q332 554 388 550',
      'M603 533 Q644 539 708 540',
    ],
    steps: [
      [226, 569, 'layers', 'Sources', 'Documents', 'Use your returns policy and store handbook as the sources for answers.'],
      [512, 445, 'search', 'Retrieval', 'RAG', 'AKTI finds the policy for “Can I return an online order in store?”'],
      [815, 516, 'spark', 'AI answers', 'Policy Q&A', '“Yes, with your receipt.”'],
      [871, 628, 'quote', 'Verification', 'Citations', 'Check the answer against the original text in section 2 of the returns policy.'],
    ],
  },
  'liferoute-ai': {
    paths: [
      'M410 228 Q454 179 488 164',
      'M569 155 Q666 137 768 182',
      'M364 646 C455 605 578 587 648 553 C701 526 628 494 747 485',
    ],
    steps: [
      [293, 300, 'focus', 'Call intake', 'AI extraction', 'AI picks out the location and incident as the caller speaks.'],
      [529, 164, 'people', 'Operator', 'AI prompts', 'AI suggests what to ask next based on the caller’s description of the emergency.'],
      [618, 560, 'route', 'AI routing', 'Green wave', 'LifeRoute selects the fastest route and coordinates green lights ahead of the vehicle.'],
      [747, 485, 'clock', 'Arrival', 'ETA updates', 'The dispatcher can follow the crew and see how soon it will arrive.'],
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
      [337, 456, 'play', 'Video input', 'Long form', 'Start with the full video of a city walk and a castle tour.'],
      [450, 647, 'spark', 'AI detection', 'Highlights', 'Find moments where the scene or story changes.'],
      [580, 854, 'cut', 'Editing', 'Scene cuts', 'Set the cuts between the presenter, the city panorama and the castle.'],
      [835, 466, 'layers', 'Output', 'Short clips', 'Review three separate clips and choose the one you want to share.'],
    ],
  },
  'azze-smart-board': {
    paths: [
      'M354 255 L490 266',
      'M359 333 L363 485 L463 475 Z',
      'M414 690 C425 648 430 627 442 627 C466 627 469 714 492 714 S516 584 539 584 S566 670 584 670',
      'M606 641 C641 644 666 589 700 578',
    ],
    steps: [
      [700, 578, 'pen', 'Input', 'Digital pen', 'Write a² + b² = c² on the board with a digital pen.'],
      [395, 430, 'triangle', 'Visuals', 'Geometry', 'Connect each term to its corresponding side of a right triangle.'],
      [410, 504, 'focus', 'Recognition', 'Handwriting', 'Write 3 and 4 beside the two legs. The AI reads the handwritten values.'],
      [524, 491, 'spark', 'Guidance', 'Step by step', 'The squares of 3 and 4 add up to 25, so the hypotenuse is 5.'],
    ],
  },
};

const icons = {
  layers: 'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
  quote: 'M4 7h6v6l-4 5M4 7v6h6M14 7h6v6l-4 5M14 7v6h6',
  play: 'M6 4v16l14-8z',
  cut: 'M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM8 8l12 12M8 16 20 4',
  pen: 'M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4',
  triangle: 'M3 3v17h18zM3 15h5v5',
  route: 'M7 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM7 5h10a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7h13m-3-3 3 3-3 3',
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

  const copy = panel.querySelector('.product-copy p');
  copy.setAttribute('aria-live', 'polite');
  const description = copy.textContent;
  const stage = document.createElement('div');
  stage.className = 'product-stage';
  const features = document.createElement('div');
  features.className = 'product-features';
  features.setAttribute('role', 'group');
  features.setAttribute('aria-label', 'Product features');
  visual.replaceWith(stage);
  stage.append(visual, features);
  const cards = steps.map(([, , icon, label, value], index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.setAttribute('aria-pressed', 'false');
    card.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        ${icons[icon] ? `<path d="${icons[icon]}"/>` : `<use href="#vd-${icon}"/>`}
      </svg>
      <span>${label}</span><strong>${value}</strong>`;
    card.addEventListener('click', () => showStep(index === current ? -1 : index));
    features.append(card);
    return card;
  });
  let current = -1;
  const clearFeature = () => { if (current >= 0) showStep(-1); };
  const demos = {
    'training-lab': () => createModelDemo(visual, copy, paths, clearFeature),
    'azze-rag': () => createAktiDemo(visual, copy, clearFeature),
    'liferoute-ai': () => createLifeRouteDemo(visual, copy, clearFeature),
    'azze-clip': () => createClipDemo(visual, copy, clearFeature),
    'azze-smart-board': () => createBoardDemo(visual, copy, clearFeature),
  };
  const interactive = demos[panel.id]?.();

  function showStep(index) {
    interactive?.reset();
    current = index;
    cards.forEach((card, i) => card.setAttribute('aria-pressed', String(i === current)));
    if (index < 0) delete visual.dataset.step;
    else visual.dataset.step = index;
    spot.hidden = index < 0;
    if (spot.hidden) {
      copy.textContent = description;
      return;
    }

    const [x, y, , title, , detail] = steps[index];
    spot.style.left = x / 10 + '%';
    spot.style.top = y / 10 + '%';
    const label = document.createElement('strong');
    label.textContent = title + '. ';
    copy.replaceChildren(label, detail);
  }

  features.addEventListener('keydown', event => {
    if (event.key === 'Escape') showStep(-1);
  });
  return visual;
}
