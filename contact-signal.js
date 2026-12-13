import { ramp } from './product-signal.js';

function pointOnRoute(points, t) {
  const offset = t < .5 ? 0 : 6;
  const u = t * 2 - offset / 6;
  const v = 1 - u;
  return [offset, offset + 1].map(i =>
    v ** 3 * points[i] + 3 * v * v * u * points[i + 2]
    + 3 * v * u * u * points[i + 4] + u ** 3 * points[i + 6]);
}

function mapPoints(panel, element, points) {
  const frame = panel.getBoundingClientRect();
  const box = element.getBoundingClientRect();
  return points.map((n, i) => i % 2
    ? box.top - frame.top + n * box.height
    : box.left - frame.left + n * box.width);
}

export function contactFrame(progress) {
  const leave = ramp(progress, .15, .58);
  const enter = ramp(progress, .42, .85);
  return {
    board: { opacity: 1 - leave, lift: -12 * leave, caption: 1 - ramp(progress, .13, .45) },
    contact: { opacity: enter, lift: 12 * (1 - enter), caption: ramp(progress, .49, .78) },
  };
}

export function createContactSignal(showcase, board, contact) {
  const layer = showcase.querySelector('.contact-signal');
  const ribbon = layer.querySelector('.signal-ribbon');
  const tip = layer.querySelector('.signal-tip');
  const lines = layer.querySelectorAll('.signal-thread path');
  const flash = showcase.querySelector('.tide-flash');
  const glint = showcase.querySelector('#tide-glint');
  const art = board.querySelector('.product-panel__art');
  const flight = contact.querySelector('.contact-flight');
  const backdrop = showcase.querySelector('.product-showcase__backdrop');
  let pen, trail, crest, width;

  function measure() {
    // The pen stroke and flight-line each contain two connected cubics.
    pen = mapPoints(board, art, [.44,.61, .54,.73, .56,.62, .62,.60, .65,.59, .67,.58, .70,.565]);
    const { width: w, height: h } = flight.viewBox.baseVal;
    const route = [-20,148, 69,197, 219,133, 172,98, 115,56, 112,252, 295,134];
    trail = mapPoints(contact, flight, route.map((n, i) => n / (i % 2 ? h : w)));
    width = backdrop.clientWidth;
    const [cx, cy] = mapPoints(board, art, [.51, .562]);
    const span = Math.min(width * .39, 320, cx * .94, (width - cx) * .94);
    const rise = Math.min(backdrop.offsetHeight * .1, span * .34);
    crest = [cx-span,cy, cx-span*.53,cy-rise, cx-span*.4,cy-rise, cx,cy,
      cx+span*.4,cy+rise, cx+span*.53,cy+rise, cx+span,cy];
  }

  function render(progress) {
    const travel = ramp(progress, .10, .86);
    const unfold = ramp(progress, .12, .50);
    const settle = ramp(progress, .50, .88);
    const peak = unfold - settle;
    const curve = crest.map((value, i) => pen[i] * (1 - unfold)
      + value * peak + trail[i] * settle);
    const [x, y] = pointOnRoute(curve, travel);
    const opacity = ramp(progress, .03, .26) * (1 - ramp(progress, .72, .98));
    glint.setAttribute('gradientTransform', `translate(${1000 * x / width} 0)`);
    flash.style.opacity = opacity;
    layer.style.visibility = 'visible';
    layer.style.opacity = opacity;
    tip.setAttribute('transform', `translate(${x} ${y}) scale(${.8 + .5 * peak})`);
    // Opposite control point offsets give the ribbon a half twist at the pulse.
    const spread = peak * Math.min(width * .05, 36);
    const start = `M${curve[0]} ${curve[1]} C`;
    const edge = offset => {
      const points = curve.slice();
      points[3] += offset;
      points[5] += offset;
      points[9] -= offset;
      points[11] -= offset;
      return points;
    };
    const upper = edge(-spread);
    const lower = edge(spread);
    const reverse = [];
    for (let i = 10; i >= 0; i -= 2) reverse.push(lower[i], lower[i + 1]);
    ribbon.setAttribute('d', start + upper.slice(2).concat(reverse).join(' ') + 'Z');
    ribbon.style.opacity = .27 * peak;
    [curve, upper, lower].forEach((points, i) => {
      lines[i].setAttribute('d', start + points.slice(2).join(' '));
      lines[i].style.opacity = i === 0 ? 1 : .55 * peak;
    });
  }

  function hide() {
    layer.style.visibility = 'hidden';
    flash.style.opacity = 0;
  }

  return { measure, render, hide };
}
