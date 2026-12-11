// The profiles are normalized within the desktop and mobile versions of the
// mockup. The crest at the front crosses the softer pink sheet near the right.
const desktopCurves = [
  [0, .895, .105, .785, .205, .687, .289, .728, .405, .768, .51, .861, .631, .839, .751, .822, .861, .716, 1, .654],
  [0, .899, .085, .815, .158, .793, .245, .822, .343, .866, .424, .934, .526, .919, .671, .907, .849, .674, 1, .662],
  [0, .968, .12, .946, .234, .91, .36, .924, .49, .936, .549, .962, .66, .948, .79, .938, .903, .854, 1, .903],
];
const phoneCurves = [
  [0, .813, .109, .754, .156, .773, .248, .782, .387, .796, .478, .85, .614, .83, .743, .811, .879, .785, 1, .736],
  [0, .835, .089, .823, .154, .838, .237, .85, .373, .873, .471, .885, .565, .859, .704, .825, .88, .779, 1, .743],
  [0, .94, .1, .913, .161, .894, .291, .908, .417, .925, .536, .936, .685, .895, .817, .869, .935, .873, 1, .862],
];
const surfaces = [
  {
    tint: ['#fff2ff83', '#f4a7f8a7', '#cb8bf0a9', '#a895f7ae', '#9ddaf33a', '#b3e1fa0a'],
    rim: ['#fff4fef5', '#fff2ffdb', '#fff1ffdf', '#fff8fd90', '#e6fdff00', '#e6fdff00'],
    // Large light and tint patches sit inside the glass.
    lights: [
      { x: .247, y: .767, rx: .26, ry: .082, color: '#fa91f6a6' },
      { x: .433, y: .878, rx: .245, ry: .127, color: '#966cf1a1' },
      { x: .07, y: .875, rx: .16, ry: .09, color: '#fff3ffbd' },
    ],
  },
  {
    tint: ['#f5d8f83a', '#e0bbf758', '#b39af2ab', '#9c9ff9a0', '#85d8f3aa', '#c5e9fa65'],
    rim: ['#fff5fe00', '#fff6ff82', '#fffaffdf', '#f4fffff7', '#e9fffff5', '#f1ffffa6'],
    lights: [
      { x: .4, y: .921, rx: .32, ry: .094, color: '#8766ed99' },
      { x: .765, y: .838, rx: .22, ry: .096, color: '#36dafaab' },
      { x: .937, y: .811, rx: .15, ry: .104, color: '#f1fcffb0' },
    ],
  },
  {
    tint: ['#f9defa00', '#e7d6f60f', '#b0aff419', '#bbc2fb1c', '#8cdef84d', '#aedeff18'],
    lights: [],
  },
];

function horizontalGradient(context, width, values) {
  const paint = context.createLinearGradient(0, 0, width, 0);
  const stops = [0, .2, .39, .58, .82, 1];
  values.forEach((value, index) => paint.addColorStop(stops[index], value));
  return paint;
}

function glow(context, x, y, rx, ry, color) {
  context.save();
  context.translate(x, y);
  context.scale(rx, ry);
  const paint = context.createRadialGradient(0, 0, 0, 0, 0, 1);
  paint.addColorStop(0, color);
  paint.addColorStop(1, color.slice(0, 7) + '00');
  context.fillStyle = paint;
  context.fillRect(-1, -1, 2, 2);
  context.restore();
}

function homeProfile(centerX, centerY, phone, layer) {
  const depth = phone ? .102 : .186;
  const y = centerY + (.024 * layer - .009);
  return [
    .13, y - .59 * depth, .23, y - 1.53 * depth, .25, y - 1.19 * depth, .36, y - .55 * depth,
    centerX - .08, y + .025 * depth, centerX + .04, y + .23 * depth, .68, y - .08 * depth,
    .775, y - .46 * depth, .81, y - 1.65 * depth, .90, y - .81 * depth,
  ];
}

export function createOverviewWaves(canvas) {
  const context = canvas.getContext('2d');
  let width, height, start, end, paints, fade, mobile;
  let lastPhase = -1;

  function resize(centerX, centerY, phone) {
    if (!context) return;
    width = Math.max(1, canvas.offsetWidth);
    height = Math.max(1, canvas.offsetHeight);
    const ratio = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    mobile = phone;
    end = phone ? phoneCurves : desktopCurves;
    start = end.map((_, layer) => homeProfile(centerX / width, centerY / height, phone, layer));
    paints = surfaces.map(({ tint, rim }) => ({
      tint: horizontalGradient(context, width, tint),
      rim: rim && horizontalGradient(context, width, rim),
    }));
    fade = context.createLinearGradient(0, height * (phone ? .845 : .86), 0, height);
    fade.addColorStop(0, '#fff');
    fade.addColorStop(.28, phone ? '#fffc' : '#fff');
    fade.addColorStop(.58, phone ? '#fff4' : '#fffd');
    fade.addColorStop(.84, phone ? '#fff0' : '#fff6');
    fade.addColorStop(1, '#fff0');
    lastPhase = -1;
  }

  function draw(phase) {
    if (!context || !start || lastPhase === phase) return;
    lastPhase = phase;
    context.clearRect(0, 0, width, height);
    if (phase === 0) return;

    // Soft light goes behind the colored glass, including below its edges.
    const movingBy = (start[1][13] - end[1][13]) * (1 - phase);
    glow(context, .22 * width, (.807 + movingBy) * height, .31 * width, .12 * height, '#ffbbfc49');
    glow(context, .53 * width, ((mobile ? .88 : .934) + movingBy) * height, .42 * width, .09 * height, '#a794fb66');
    glow(context, .897 * width, ((mobile ? .81 : .858) + movingBy) * height, .275 * width, .167 * height, '#a4e3fa5c');

    end.forEach((curve, layer) => {
      const path = new Path2D();
      const points = curve.map((target, i) =>
        (start[layer][i] + (target - start[layer][i]) * phase) * (i % 2 === 0 ? width : height));
      path.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 6) {
        path.bezierCurveTo(points[i], points[i + 1], points[i + 2], points[i + 3], points[i + 4], points[i + 5]);
      }
      const area = new Path2D(path);
      area.lineTo(points.at(-2), height);
      area.lineTo(points[0], height);
      area.closePath();

      context.fillStyle = paints[layer].tint;
      context.fill(area);
      if (!paints[layer].rim) return;
      context.save();
      context.clip(area);
      for (const light of surfaces[layer].lights) {
        const mobileOffset = light.x < .32 ? .035 : -.026;
        glow(context, light.x * width, (light.y + movingBy + (mobile ? mobileOffset : 0)) * height,
          light.rx * width, light.ry * height, light.color);
      }
      if (layer === 1 && !mobile) {
        glow(context, .858 * width, (.889 + movingBy) * height, .18 * width, .05 * height, '#e4fdffb3');
      }
      context.restore();

      // A bright crest with a soft falloff reads as light in the glass.
      context.strokeStyle = paints[layer].rim;
      const scale = Math.max(.7, Math.min(1.5, height / 790));
      for (const [thickness, alpha] of [[23, .06], [13, .10], [6, .19], [2.2, .44], [1.05, .88]]) {
        context.lineWidth = thickness * scale;
        context.globalAlpha = alpha;
        context.stroke(path);
      }
      context.globalAlpha = 1;
    });
    context.globalCompositeOperation = 'destination-in';
    context.fillStyle = fade;
    context.fillRect(0, 0, width, height);
    if (phase < 1) {
      const edge = context.createLinearGradient(0, 0, width, 0);
      const remaining = 1 - phase;
      edge.addColorStop(.13 * remaining, '#fff0');
      edge.addColorStop(.21 * remaining, '#fff');
      edge.addColorStop(1 - .18 * remaining, '#fff');
      edge.addColorStop(1 - .10 * remaining, '#fff0');
      context.fillStyle = edge;
      context.fillRect(0, 0, width, height);
    }
    context.globalCompositeOperation = 'source-over';
  }

  return { resize, draw };
}
