// Two cubic segments per illustration let the route become the edit timeline,
// then the stroke drawn by the pen, in either scroll direction.
const routes = {
  'training-lab': [.15,.57, .28,.57, .38,.58, .53,.57, .69,.56, .75,.37, .87,.37],
  'azze-rag': [.16,.40, .27,.54, .37,.45, .51,.39, .63,.30, .65,.48, .81,.49],
  'liferoute-ai': [.21,.83, .33,.74, .60,.66, .69,.61, .76,.57, .63,.54, .75,.54],
  'azze-clip': [.21,.90, .29,.90, .37,.90, .50,.901, .61,.90, .7,.90, .79,.90],
  'azze-smart-board': [.44,.61, .54,.73, .56,.62, .62,.60, .65,.59, .67,.58, .70,.565],
  'contact': [0,.70, .14,.93, .46,.63, .36,.46, .24,.26, .23,1.19, .615,.632],
};

export function ramp(t, start, end) {
  const p = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return p * p * (3 - 2 * p);
}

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

export function createProductSignal(showcase, panels) {
  const layer = showcase.querySelector('.product-signal');
  const threads = layer.querySelector('.signal-thread');
  const ribbon = layer.querySelector('.signal-ribbon');
  const tip = layer.querySelector('.signal-tip');
  const lines = [...threads.children];
  const lens = panels[0].querySelector('.vision-dashboard__camera');
  const tide = showcase.querySelector('.product-tide');
  const flash = tide.querySelector('.tide-flash');
  const glint = tide.querySelector('#tide-glint');
  let paths;
  let approach;
  let crest;
  let width;

  function measure() {
    paths = panels.map(panel => {
      const image = panel.querySelector('.product-panel__art, .contact-flight');
      return image && mapPoints(panel, image, routes[panel.id]);
    });
    const [x, y] = mapPoints(panels[0], lens, [.26, .63]);
    width = panels[0].clientWidth;
    const height = showcase.querySelector('.product-showcase__backdrop').offsetHeight;
    const startX = width * .5;
    const startY = height * .89;
    const halfway = (startX + x) / 2;
    approach = [startX,startY, halfway,startY, halfway,startY * .59, halfway,startY * .54,
      halfway,startY * .48, halfway,y + 52, x,y];
    // The lens is a single point. Stretch it into a wave, then settle on the chip.
    paths[0] = Array(7).fill([x, y]).flat();
    const [cx, cy] = paths[1].slice(6, 8);
    const span = Math.min(width * .39, 320, cx * .94, (width - cx) * .94);
    const rise = Math.min(height * .1, span * .34);
    crest = [cx-span,cy, cx-span*.53,cy-rise, cx-span*.4,cy-rise, cx,cy,
      cx+span*.4,cy+rise, cx+span*.53,cy+rise, cx+span,cy];
  }

  function render(index, progress) {
    const entering = index < 0;
    const travel = ramp(progress, .10, .86);
    const unfold = ramp(progress, .12, .50);
    const settle = ramp(progress, .50, .88);
    const peak = unfold - settle;
    let curve = approach;
    if (!entering) {
      curve = crest.map((value, i) => paths[index][i] * (1 - unfold)
        + value * peak + paths[index + 1][i] * settle);
    }
    const [x, y] = pointOnRoute(curve, index === 0 ? .5 * unfold : travel);
    const opacity = ramp(progress, .03, .26) * (1 - ramp(progress, .72, .98));
    glint.setAttribute('gradientTransform', `translate(${1000 * x / width} 0)`);
    flash.style.opacity = opacity;
    layer.style.visibility = 'visible';
    layer.style.opacity = opacity;
    tip.setAttribute('transform', `translate(${x} ${y}) scale(${.8 + .5 * peak})`);
    threads.style.opacity = entering ? .48 : .87;
    threads.style.stroke = entering ? '#56dbfa' : '';
    threads.style.strokeDasharray = entering ? '.22 1' : 'none';
    threads.style.strokeDashoffset = entering ? .15 - travel : 0;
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
