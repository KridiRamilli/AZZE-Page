export function ramp(t, start, end) {
  const p = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return p * p * (3 - 2 * p);
}

// The chapter clock is already eased. Move back in depth before losing
// focus, then fade the illustration a little later than its caption.
// Sampling 1 - distance gives the incoming scene the exact reverse motion.
export function depthFrame(distance) {
  const depth = ramp(distance, 0, .76);
  return {
    scale: 1 - .105 * depth,
    blur: 8 * ramp(distance, .08, .69),
    opacity: 1 - ramp(distance, .12, .72),
    caption: 1 - ramp(distance, .22, .5),
  };
}

export function setDepth(element, frame) {
  element.style.opacity = frame?.opacity ?? '';
  element.style.scale = frame?.scale != null && frame.scale !== 1 ? frame.scale : '';
  element.style.filter = frame?.blur && frame.opacity ? `blur(${frame.blur}px)` : '';
}

export function createTransitionBrand(brand) {
  const root = brand.parentElement;
  let contactOffset;

  // Align with Contact's smaller logo before handing back to its header.
  function measure(viewport, contact) {
    const start = viewport.querySelector('.brand').getBoundingClientRect();
    const end = contact.querySelector('.brand').getBoundingClientRect();
    const centre = (rect, parent) => rect.top - parent.getBoundingClientRect().top + rect.height / 2;
    contactOffset = {
      x: end.left - start.left,
      y: centre(end, contact) - centre(start, viewport),
      scale: end.width / start.width,
    };
  }

  function show(progress, contact = false) {
    root.toggleAttribute('data-dissolving', true);
    const align = contact ? ramp(progress, .55, .94) : 0;
    const { x, y, scale } = contactOffset;
    brand.style.transform = align
      ? `translate(${x * align}px, ${y * align}px) scale(${1 + (scale - 1) * align})`
      : '';
  }

  function hide() {
    root.removeAttribute('data-dissolving');
  }

  return { measure, show, hide };
}
