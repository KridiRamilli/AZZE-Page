import { createModelsHandoff } from './models-handoff.js';

const CHAPTER_BEARING = 90;

export function createProductShowcase(panels) {
  const faces = panels.map(panel => panel.querySelector('.product-panel__face'));
  const showcase = panels[0].parentElement;
  const modelsHandoff = createModelsHandoff(showcase, faces[0], faces[1]);
  let positions = [];
  let moving = [];
  let lastY;
  let lastAperture;
  let lastAnimate;
  let frameWidth = 0;

  function measure() {
    setMoving([]);
    const y = scrollY;
    positions = panels.map(panel => Math.round(panel.getBoundingClientRect().top + y));
    frameWidth = panels[0].clientWidth;
    showcase.style.setProperty('--view-perspective', frameWidth * 3 + 'px');
    modelsHandoff.measure();
    lastY = undefined;
  }

  function setMoving(next, mode) {
    for (const face of moving) {
      if (next.includes(face)) continue;
      face.removeAttribute('data-product-motion');
      for (const property of ['--face-offset', '--face-x', '--face-angle', '--face-scale']) {
        face.style.removeProperty(property);
      }
    }
    moving = next;
    showcase.toggleAttribute('data-camera-turn', mode === 'turn');
    if (mode !== 'handoff') modelsHandoff.hide();
  }

  function showFace(index, y, mode) {
    const face = faces[index];
    face.dataset.productMotion = mode;
    face.style.setProperty('--face-offset', y - positions[index] + 'px');
    return face;
  }

  function projectFace(index, y, heading) {
    const angle = index * CHAPTER_BEARING - heading;
    const face = showFace(index, y, 'turn');
    // Panoramic projection keeps scene centers at their authored scale during a turn.
    face.style.setProperty('--face-x', frameWidth * angle / CHAPTER_BEARING + 'px');
    face.style.setProperty('--face-angle', -angle * .34 + 'deg');
    return face;
  }

  function render(y, aperture, animate) {
    if (y === lastY && aperture === lastAperture && animate === lastAnimate) return;
    lastY = y;
    lastAperture = aperture;
    lastAnimate = animate;

    if (!animate) {
      setMoving([]);
      return;
    }

    if (aperture > 0 && y < positions[0]) {
      const face = showFace(0, y, 'portal');
      face.style.setProperty('--face-scale', 1 + .1 * (1 - aperture));
      setMoving([face]);
      return;
    }

    const index = positions.findIndex((top, i) => y > top + 1 && y < positions[i + 1] - 1);
    if (index < 0) {
      setMoving([]);
      return;
    }

    const progress = (y - positions[index]) / (positions[index + 1] - positions[index]);
    if (index === 0) {
      setMoving([showFace(0, y, 'handoff-out'), showFace(1, y, 'handoff-in')], 'handoff');
      modelsHandoff.render(progress);
      return;
    }

    const heading = (index + progress) * CHAPTER_BEARING;
    showcase.style.setProperty('--view-pan', frameWidth * .05 * (1 - 2 * progress) + 'px');
    showcase.style.setProperty('--view-pan-weight', Math.sin(progress * Math.PI));
    setMoving([projectFace(index, y, heading), projectFace(index + 1, y, heading)], 'turn');
  }

  return { measure, render, get positions() { return positions; } };
}
