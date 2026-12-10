const CHIP_X = .53;
const CHIP_Y = .57;

function fade(progress, start, end) {
  const t = Math.min(1, Math.max(0, (progress - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function locate(element, face, x, y) {
  const rect = element.getBoundingClientRect();
  const origin = face.getBoundingClientRect();
  return {
    x: rect.left - origin.left + rect.width * x,
    y: rect.top - origin.top + rect.height * y,
  };
}

export function createModelsHandoff(showcase, vision, models) {
  const light = showcase.querySelector('.models-handoff');
  const lens = vision.querySelector('.vision-dashboard__camera');
  const art = models.querySelector('.product-panel__art');
  art.style.setProperty('--models-origin', CHIP_X * 100 + '% ' + CHIP_Y * 100 + '%');
  // Decode before the masked image becomes visible on the first pass.
  art.decode().catch(() => {});
  let from;
  let to;
  let reach;
  let bend;

  function measure() {
    // Align the launch with the lens glint and the landing with the chip in the image.
    from = locate(lens, vision, .26, .63);
    to = locate(art, models, CHIP_X, CHIP_Y);
    reach = Math.hypot(art.offsetWidth * CHIP_X, art.offsetHeight * CHIP_Y) + 2;
    bend = Math.min(46, Math.hypot(to.x - from.x, to.y - from.y) * .15);
    light.style.setProperty('--lens-x', from.x + 'px');
    light.style.setProperty('--lens-y', from.y + 'px');
    light.style.setProperty('--chip-x', to.x + 'px');
    light.style.setProperty('--chip-y', to.y + 'px');
  }

  function render(progress) {
    const travel = fade(progress, .10, .55);
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const arc = 4 * bend * travel * (1 - travel);
    const angle = Math.atan2(dy - 4 * bend * (1 - 2 * travel), dx);
    const x = from.x + dx * travel;
    const y = from.y + dy * travel - arc;

    vision.style.setProperty('--vision-fade', 1 - fade(progress, .16, .58));
    models.style.setProperty('--models-opacity', fade(progress, .35, .63));
    models.style.setProperty('--models-reveal', reach * fade(progress, .41, .94) + 'px');
    models.style.setProperty('--models-heading', fade(progress, .62, .93));
    models.style.setProperty('--models-footer', fade(progress, .72, .98));
    light.style.setProperty('--lens-glow', fade(progress, 0, .11) * (1 - fade(progress, .12, .34)));
    light.style.setProperty('--chip-glow', fade(progress, .46, .59) * (1 - fade(progress, .60, .96)));
    light.style.setProperty('--pulse-opacity', fade(progress, .09, .21) * (1 - fade(progress, .51, .63)));
    light.style.setProperty('--pulse-position', `translate(${x}px, ${y}px) rotate(${angle}rad)`);
    light.hidden = false;
  }

  function hide() {
    if (light.hidden) return;
    light.hidden = true;
    vision.style.removeProperty('--vision-fade');
    for (const property of ['--models-opacity', '--models-reveal', '--models-heading', '--models-footer']) {
      models.style.removeProperty(property);
    }
  }

  return { measure, render, hide };
}
