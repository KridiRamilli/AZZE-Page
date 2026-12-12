import { createProductSignal, ramp } from './product-signal.js';
import { createProductDemo } from './product-demos.js';

export function createProductShowcase(panels) {
  const faces = panels.map(panel => panel.querySelector('.product-panel__face'));
  const visuals = panels.map(panel => panel.matches('.product-story') ? createProductDemo(panel) : null);
  const captions = faces.map(face => face.querySelectorAll(
    '.product-header, .product-copy, .product-action, .vision-dashboard__intro, .vision-dashboard__sectors, .vision-tour, .contact-bar, .contact-form, .contact-copy > :not(svg)'
  ));
  const showcase = panels[0].parentElement;
  const tide = showcase.querySelector('.product-tide');
  const signal = createProductSignal(showcase, panels);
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
    const index = faces.indexOf(face);
    face.removeAttribute('data-product-motion');
    face.style.removeProperty('transform');
    face.style.removeProperty('opacity');
    visuals[index]?.style.removeProperty('transform');
    for (const item of captions[index]) item.style.removeProperty('opacity');
    moving.delete(face);
  }

  function measure() {
    moving.forEach(resetFace);
    const y = scrollY;
    positions = panels.map(panel => Math.round(panel.getBoundingClientRect().top + y));
    signal.measure();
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
    if (lastPortal !== portal) tide.style.opacity = ramp(portal, .27, .68);
    lastY = y;
    lastPortal = portal;
    lastAnimate = animate;

    const entering = animate && portal > 0 && portal < 1;
    const index = animate && !entering
      ? positions.findIndex((top, i) => y > top + 1 && y < positions[i + 1] - 1)
      : -1;

    const outgoing = faces[index];
    const incoming = entering ? faces[0] : index >= 0 ? faces[index + 1] : null;
    for (const face of moving) {
      if (face !== outgoing && face !== incoming) resetFace(face);
    }
    if (!incoming) {
      signal.hide();
      play(animate ? positions.findIndex(top => Math.abs(y - top) < 2) : -1);
      return;
    }

    play(-1);
    const scrollTop = scrollY;
    function place(i, mode, opacity, lift, captionOpacity) {
      const face = faces[i];
      moving.add(face);
      if (face.dataset.productMotion !== mode) face.dataset.productMotion = mode;
      face.style.transform = `translate3d(0, ${scrollTop - positions[i] + lift}px, 0)`;
      face.style.opacity = opacity;
      if (visuals[i]) visuals[i].style.transform = `scale(${.91 + opacity * .09})`;
      for (const item of captions[i]) item.style.opacity = captionOpacity;
    }

    if (entering) {
      const reveal = ramp(portal, .30, .90);
      place(0, 'portal', reveal, 18 * (1 - reveal), ramp(portal, .42, .72));
      signal.render(-1, portal);
      return;
    }

    const progress = (y - positions[index]) / (positions[index + 1] - positions[index]);
    const fadeOut = ramp(progress, .15, .58);
    const fadeIn = ramp(progress, .42, .85);
    place(index, 'leave', 1 - fadeOut, -12 * fadeOut, 1 - ramp(progress, .13, .45));
    place(index + 1, 'enter', fadeIn, 12 * (1 - fadeIn), ramp(progress, .49, .78));
    signal.render(index, progress);
  }

  return { measure, render, get positions() { return positions; } };
}
