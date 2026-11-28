const base = import.meta.env.BASE_URL + 'lab-media/';
const stillUrl = (name, kind) => base + name + '-' + kind + '.webp';
const mobileLayout = matchMedia('(max-width: 720px), (max-width: 1100px) and (orientation: portrait)');
const frameUrl = (name, frame) => base + name + '/' + String(frame).padStart(2, '0') + '.webp';

function canvasSize(canvas, width, height) {
  const ratio = Math.min(devicePixelRatio, 1.75);
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  return ratio;
}

function signals(context, layout, time) {
  const fit = Math.max(context.canvas.width / layout.width, context.canvas.height / layout.height);
  const width = layout.width * fit;
  const height = layout.height * fit;
  const offsetX = (context.canvas.width - width) / 2;
  const offsetY = (context.canvas.height - height) / 2;
  const project = (corners, u, v) => {
    const [tl, tr, br, bl] = corners;
    const x = (tl[0] * (1 - u) + tr[0] * u) * (1 - v) + (bl[0] * (1 - u) + br[0] * u) * v;
    const y = (tl[1] * (1 - u) + tr[1] * u) * (1 - v) + (bl[1] * (1 - u) + br[1] * u) * v;
    return [offsetX + x * width, offsetY + y * height];
  };
  const phase = (time % 5.2) / 5.2;
  const x = -.95 + .918 * phase;
  const z = .62;
  const u = (432 + x * (249 + 51 * z) + 21 * z) / 1024;
  const v = (512 - x * x * (145 + 25 * z) + 53 * z - 18 * x) / 672;
  const [px, py] = project(layout.screens.gradient, u, v);
  const radius = width * .0059;
  const glow = context.createRadialGradient(px, py, 0, px, py, radius);
  glow.addColorStop(0, '#f5ffff');
  glow.addColorStop(.22, '#cafffff0');
  glow.addColorStop(.54, '#7fe8fa8c');
  glow.addColorStop(1, '#9cdaff00');
  context.fillStyle = glow;
  context.fillRect(px - radius, py - radius, radius * 2, radius * 2);

  const groups = [[.15, .46], [.37, .45], [.55, .43], [.71, .42], [.88, .43]];
  const stage = Math.floor(time / .68) % groups.length;
  const [gx, gy] = project(layout.screens.cnn, ...groups[stage]);
  const highlight = context.createRadialGradient(gx, gy, 0, gx, gy, radius * 2.1);
  highlight.addColorStop(0, '#ddf4ff7d');
  highlight.addColorStop(1, '#bbdcff00');
  context.fillStyle = highlight;
  context.fillRect(gx - radius * 2.1, gy - radius * 2.1, radius * 4.2, radius * 4.2);
}

export function createRenderedLab(container, invalidate) {
  const poster = container.querySelector('.lab-poster img');
  const motion = container.querySelector('.lab-motion');
  const motionContext = motion.getContext('2d', { alpha: false });
  const overlay = container.querySelector('.lab-signals');
  const overlayContext = overlay.getContext('2d');
  const endpoint = container.querySelector('.lab-processor');
  const plate = endpoint.querySelector('img');
  const images = new Map();
  let layouts;
  let width = 1;
  let height = 1;
  let name = 'desktop';
  let paintedFrame;
  let processor;
  let processorRequested = false;
  let processorDirty = true;

  function readImage(url) {
    if (!images.has(url)) {
      const image = new Image();
      const record = { image, ready: false };
      images.set(url, record);
      image.src = url;
      image.decode().then(() => {
        record.ready = true;
        invalidate();
      }).catch(() => {});
    }
    return images.get(url);
  }

  function prepareProcessor() {
    if (processorRequested) return;
    processorRequested = true;
    import('./processor-view.js')
      .then(({ createProcessorView }) => createProcessorView(base + 'processor.glb'))
      .then(view => {
        if (!view) return;
        processor = view;
        endpoint.append(processor.canvas);
        processor.canvas.addEventListener('webglcontextlost', event => {
          event.preventDefault();
          processor.dispose();
          processor.canvas.remove();
          processor = undefined;
          container.classList.remove('has-live-processor');
        }, { once: true });
        invalidate();
      }).catch(() => {});
  }

  function drawFrame(first, second, opacity, key) {
    if (paintedFrame === key) return;
    const paint = image => {
      const scale = Math.max(motion.width / image.naturalWidth, motion.height / image.naturalHeight);
      const w = image.naturalWidth * scale;
      const h = image.naturalHeight * scale;
      motionContext.drawImage(image, (motion.width - w) / 2, (motion.height - h) / 2, w, h);
    };
    paint(first);
    if (second && opacity > 0) {
      motionContext.globalAlpha = opacity;
      paint(second);
      motionContext.globalAlpha = 1;
    }
    paintedFrame = key;
    container.classList.add('has-motion-frame');
  }

  function resize(w, h) {
    const next = mobileLayout.matches ? 'mobile' : 'desktop';
    if (w === width && h === height && next === name) return;
    if (next !== name) container.classList.remove('has-motion-frame', 'has-live-processor');
    width = w;
    height = h;
    name = next;
    canvasSize(motion, w, h);
    canvasSize(overlay, w, h);
    paintedFrame = undefined;
    processorDirty = true;
  }

  function render(progress, time, animate) {
    const layout = layouts?.[name];
    overlayContext.clearRect(0, 0, overlay.width, overlay.height);
    if (!layout) return;
    const position = progress * layout.frames;
    if (position > 0) {
      const first = Math.floor(position);
      const last = Math.ceil(position);
      const opacity = position - first;
      const imageAt = frame => frame === 0
        ? { image: poster, ready: poster.complete && poster.naturalWidth > 0 }
        : readImage(frameUrl(name, frame));
      const a = imageAt(first);
      const b = imageAt(last);
      if (last < layout.frames) readImage(frameUrl(name, last + 1));
      if (first > 1) readImage(frameUrl(name, first - 1));
      if (a.ready && b.ready) {
        drawFrame(a.image, first === last ? null : b.image, opacity,
          name + ':' + position.toFixed(3));
      } else if (b.ready || a.ready) {
        const chosen = a.ready ? a : b;
        if (chosen.image !== poster) drawFrame(chosen.image, null, 0,
          name + ':' + (a.ready ? first : last));
      }
      if (progress > .37) readImage(stillUrl(name, 'cleared'));
      if (progress > .47) prepareProcessor();
    } else {
      container.classList.remove('has-motion-frame');
      paintedFrame = undefined;
      if (animate) signals(overlayContext, layout, time);
    }

    const cleared = progress >= .999 && processor && images.get(stillUrl(name, 'cleared'));
    const finalFrame = images.get(frameUrl(name, layout.frames));
    if (cleared?.ready && finalFrame?.ready) {
      if (plate.src !== cleared.image.src) plate.src = cleared.image.src;
      if (processorDirty) {
        processor.draw(width, height, layout, finalFrame.image);
        processorDirty = false;
      }
      container.classList.add('has-live-processor');
    } else {
      container.classList.remove('has-live-processor');
    }
  }

  poster.addEventListener('error', () => {
    container.classList.add('has-media-error');
    invalidate();
  });
  poster.addEventListener('load', () => container.classList.remove('has-media-error'));
  if (poster.complete && !poster.naturalWidth) container.classList.add('has-media-error');
  fetch(base + 'layout.json')
    .then(response => {
      if (!response.ok) throw Error('Laboratory layout unavailable');
      return response.json();
    })
    .then(data => {
      layouts = data;
      invalidate();
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const warmStart = () => {
          for (let frame = 1; frame <= 3; frame++) readImage(frameUrl(name, frame));
        };
        if (poster.complete) window.setTimeout(warmStart, 350);
        else poster.addEventListener('load', warmStart, { once: true });
      }
    })
    .catch(() => {});

  return { resize, render };
}
