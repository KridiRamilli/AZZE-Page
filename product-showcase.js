import { depthFrame, ramp, setDepth } from './product-signal.js';
import { createProductDemo } from './product-demos.js';
import { POSITION_TOLERANCE } from './chapter-scroll.js';
import { contactFrame, createContactSignal } from './contact-signal.js';

export function createProductShowcase(panels, brand, viewport) {
  const faces = panels.map(panel => panel.querySelector('.product-panel__face'));
  const showcase = panels[0].parentElement;
  const contactPanel = showcase.querySelector('.contact');
  const boardPanel = showcase.querySelector('#azze-smart-board');
  const signal = createContactSignal(showcase, boardPanel, contactPanel);
  const visuals = panels.map(panel => panel.matches('.product-story') ? createProductDemo(panel) : null);
  const tide = showcase.querySelector('.product-tide');
  const backdrop = showcase.querySelector('.product-showcase__backdrop');
  const moving = new Set();
  // Decode each illustration one screen before its first animated frame.
  const preload = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const image = entry.target;
      preload.unobserve(image);
      image.loading = 'eager';
      image.decode().catch(() => {});
    }
  }, { rootMargin: '175% 0px' });
  showcase.querySelectorAll('img').forEach(image => preload.observe(image));
  let positions = [];
  let playing = -1;
  let lastY;
  let lastAnimate;
  let lastPortal;

  function resetFace(face) {
    face.removeAttribute('data-product-motion');
    face.style.removeProperty('translate');
    face.style.removeProperty('--caption-focus');
    face.style.removeProperty('--board-scale');
    setDepth(face);
    moving.delete(face);
  }

  function measure() {
    moving.forEach(resetFace);
    const y = scrollY;
    const settled = positions.findIndex(top => Math.abs(top - y) <= POSITION_TOLERANCE);
    positions = panels.map(panel => Math.round(panel.getBoundingClientRect().top + y));
    brand.measure(viewport, contactPanel);
    signal.measure();
    // Resizing at a chapter stop must not leave a partial transition.
    if (settled >= 0 && Math.abs(positions[settled] - y) > POSITION_TOLERANCE) {
      scrollTo({ top: positions[settled], behavior: 'instant' });
    }
    lastY = undefined;
  }

  function play(index) {
    if (playing === index) return;
    visuals[playing]?.classList.remove('is-playing');
    visuals[index]?.classList.add('is-playing');
    playing = index;
  }

  function render(y, portal, animate) {
    if (y === lastY && portal === lastPortal && animate === lastAnimate) return;
    // The settled Everything AI scene and Contact both show the original backdrop.
    const reveal = ramp(portal, .27, .68);
    // Vision has its own network graphic. Fade in the tide with Models.
    const fromVision = (y - positions[0]) / (positions[1] - positions[0]);
    tide.style.opacity = ramp(fromVision, .42, .85);
    const contact = ramp(y, positions.at(-2), positions.at(-1));
    backdrop.style.setProperty('--product-wash', reveal * (1 - contact));
    lastY = y;
    lastPortal = portal;
    lastAnimate = animate;

    const entering = animate && portal > 0 && portal < 1;
    const index = animate && !entering
      ? positions.findIndex((top, i) => y > top + POSITION_TOLERANCE && y < positions[i + 1] - POSITION_TOLERANCE)
      : -1;

    const outgoing = faces[index];
    const incoming = entering ? faces[0] : index >= 0 ? faces[index + 1] : null;
    const flight = panels[index] === boardPanel && panels[index + 1] === contactPanel;
    if (!flight) signal.hide();
    for (const face of moving) {
      if (face !== outgoing && face !== incoming) resetFace(face);
    }
    if (!incoming) {
      brand.hide();
      play(animate ? positions.findIndex(top => Math.abs(y - top) <= POSITION_TOLERANCE) : -1);
      return;
    }

    play(-1);
    const scrollTop = scrollY;
    const progress = entering ? portal : (y - positions[index]) / (positions[index + 1] - positions[index]);
    brand.show(progress, flight);

    function place(i, mode, frame) {
      const face = faces[i];
      moving.add(face);
      if (face.dataset.productMotion !== mode) face.dataset.productMotion = mode;
      face.style.translate = `0 ${scrollTop - positions[i] + (frame.lift ?? 0)}px`;
      face.style.setProperty('--caption-focus', frame.caption);
      if (!flight) face.style.removeProperty('--board-scale');
      setDepth(face, frame);
    }

    if (flight) {
      const { board, contact } = contactFrame(progress);
      place(index, 'leave', board);
      place(index + 1, 'enter', contact);
      outgoing.style.setProperty('--board-scale', .91 + board.opacity * .09);
      signal.render(progress);
      return;
    }
    if (!entering) place(index, 'leave', depthFrame(progress));
    place(index + 1, 'enter', depthFrame(1 - progress));
  }

  return { measure, render, get positions() { return positions; } };
}
