// Simulated detections in the original 887px square photos, before camera cropping.
const dining = {
  stats: [['Guests', '34'], ['Tables in use', '12/16']],
  zones: [
    ['Guest', [359, 388, 116, 153], 'A guest at T12 is looking for a waiter.', 'Wait time', '2:15', 'Party size', '2'],
    ['Staff', [622, 291, 215, 470], 'A waiter is serving table T12.', 'Performance', '82%', 'Tables served', '18'],
    ['Table T12', [349, 512, 355, 84], 'Two guests have been seated for 28 minutes.', 'Seat usage', '50%', 'Time seated', '28m'],
    ['Table T08', [0, 689, 237, 170], 'Table not cleaned for 5 minutes.', 'Seats', '4', 'Time empty', '5m'],
    ['Window seats', [8, 369, 178, 301], 'The window section is nearly full.', 'Seat usage', '88%', 'Free seats', '1'],
  ],
};
const warehouse = {
  stats: [['Workers', '12'], ['Active bays', '3/4']],
  zones: [
    ['Worker', [230, 312, 127, 342], 'One worker is in the pedestrian lane.', 'People in lane', '1', 'Crossings', '16'],
    ['Forklift', [529, 254, 252, 310], 'A forklift is moving a pallet through Bay 3.', 'Pallets', '1', 'Speed', '4 km/h'],
    ['Loading lane', [413, 531, 445, 261], 'Lane occupied. Keep the crossing clear.', 'Vehicles', '1', 'Time in lane', '0:42', 'heat'],
    ['Storage', [0, 41, 213, 477], 'Two pallet positions are available on this rack.', 'Rack usage', '90%', 'Free slots', '2'],
  ],
};
const shop = {
  stats: [['Shoppers', '23'], ['Queue', '4']],
  zones: [
    ['Customer', [284, 419, 109, 310], 'A shopper has just entered the store.', 'Entries', '182', 'Entry rate', '21/min'],
    ['Display', [600, 420, 94, 224], 'A customer is browsing the front display.', 'Visits', '46', 'Dwell time', '5:18'],
    ['Entrance', [155, 619, 472, 170], 'The busiest area is just inside the doors.', 'Footfall', '182', 'Peak hour', '14:00', 'heat'],
  ],
};
const parking = {
  stats: [['Entries', '72'], ['Queue', '2']],
  zones: [
    ['Entry lane', [127, 419, 238, 188], 'A vehicle is waiting at the entrance barrier.', 'Vehicles', '1', 'Wait time', '0:41'],
    ['Parking', [615, 390, 265, 137], 'The visitor space is occupied.', 'Lot usage', '76%', 'Free spaces', '12'],
    ['Lobby', [116, 191, 264, 183], 'The building entrance is clear.', 'Visitors', '158', 'Access time', '0:24'],
    ['Drop-off', [429, 511, 305, 184], 'Traffic is concentrated beside the gate.', 'Arrivals', '26', 'Stops', '8', 'heat'],
  ],
};
const scenes = { dining, tables: dining, warehouse, loading: warehouse, shop, entrance: shop, access: parking, forecourt: parking };
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// Match the diagonal CSS split and SVG xMidYMid slice on both desktop and mobile.
export function lensPoint(x, y, width, height, pair) {
  const index = x / width < .607 - .103 * y / height ? 0 : 1;
  const [cx, cy, w, h] = pair[index].crop.split(' ').map(Number);
  const paneWidth = width * (index ? .5 : .61);
  const scale = Math.max(paneWidth / w, height / h);
  const origin = cx >= 887 ? 887 : 0;
  return {
    index, origin, scale,
    x: cx - origin + w / 2 + (x - (index ? .75 : .305) * width) / scale,
    y: cy + h / 2 + (y - height / 2) / scale,
  };
}

export function nearestZone(zones, x, y) {
  // Leave a small hit margin around the boxes, without labelling empty space.
  let distance = 48;
  let selected;
  for (const zone of zones) {
    const [left, top, w, h] = zone[1];
    const d = Math.hypot(x - clamp(x, left, left + w), y - clamp(y, top, top + h));
    if (d < distance) {
      distance = d;
      selected = zone;
    }
  }
  return selected;
}

export function createVisionLens(dashboard, onResult) {
  const surface = dashboard.querySelector('.vision-inspector');
  const glass = surface.querySelector('.vision-glass');
  const field = glass.querySelector('.vision-glass__field');
  const image = field.querySelector('image');
  const label = glass.querySelector('span');
  const toggle = dashboard.querySelector('.vision-lens-toggle');
  let pair, targets, current, pinned = false;
  let gesture, frame;

  function close() {
    cancelAnimationFrame(frame);
    gesture = undefined;
    pinned = false;
    toggle.setAttribute('aria-pressed', 'false');
    if (!current) return;
    current = undefined;
    dashboard.removeAttribute('data-inspecting');
    onResult(null);
  }

  function inspect(x, y, target) {
    const width = surface.clientWidth;
    const height = surface.clientHeight;
    const point = lensPoint(x, y, width, height, pair);
    const index = target?.index ?? point.index;
    const scene = pair[index].scene;
    const zone = target?.zone ?? nearestZone(scene.zones, point.x, point.y);
    const size = Math.min(height * .74, width * .36, 244);
    const radius = size / 2;
    const scale = Math.max(point.scale * 1.38, size / 887);
    const half = radius / scale;
    const u = clamp(target?.u ?? point.x, half, 887 - half);
    const v = clamp(target?.v ?? point.y, half, 887 - half);
    const left = clamp(x - radius, 4, width - size - 4);
    const top = clamp(y - radius, 4, height - size - 4);
    glass.style.width = size + 'px';
    glass.style.transform = `translate3d(${left}px,${top}px,0)`;
    field.style.transform = `translate3d(${radius - u * scale}px,${radius - v * scale}px,0) scale(${scale})`;
    if (current?.index === index && current.zone === zone) return;

    if (current?.index !== index) {
      image.setAttribute('href', pair[index].source);
      image.setAttribute('x', -point.origin);
      field.querySelectorAll('i').forEach(node => node.remove());
      for (const [, [x, y, w, h], , , , , , heat] of scene.zones) {
        const box = document.createElement('i');
        box.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
        if (heat) box.className = 'heat';
        field.append(box);
      }
    }
    current = targets.find(t => t.zone === zone && t.index === index) ?? { index };
    const [name, , message, k1, v1, k2, v2] = zone ?? [
      'Overview', null, 'Move the lens over a person or object.', 'Zones', scene.zones.length, 'View', index ? 'Right' : 'Left',
    ];
    field.querySelectorAll('i').forEach((box, i) => box.classList.toggle('selected', scene.zones[i] === zone));
    label.textContent = name;
    dashboard.setAttribute('data-inspecting', '');
    onResult({ name, message, stats: [...scene.stats, [k1, v1], [k2, v2]] });
  }

  function step(delta) {
    cancelAnimationFrame(frame);
    pinned = true;
    toggle.setAttribute('aria-pressed', 'true');
    const target = current?.zone ? targets[(targets.indexOf(current) + delta + targets.length) % targets.length]
      : targets.find(t => t.index === (current?.index ?? 0));
    const w = surface.clientWidth, h = surface.clientHeight;
    const x = (target.index ? .75 : .305) * w;
    const center = lensPoint(x, h / 2, w, h, pair);
    // Keep off-centre subjects accessible even when a narrow camera crop hides them.
    inspect(clamp(x + (target.u - center.x) * center.scale, w * (target.index ? .62 : .08), w * (target.index ? .95 : .49)),
      h / 2 + (target.v - center.y) * center.scale, target);
  }

  function move(event) {
    if (!event.isPrimary || (event.pointerType !== 'mouse' && !gesture)) return;
    const { offsetX, offsetY } = event;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => inspect(offsetX, offsetY));
  }
  surface.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    gesture = { x: event.clientX, y: event.clientY };
    surface.setPointerCapture(event.pointerId);
    move(event);
  });
  surface.addEventListener('pointermove', move);
  surface.addEventListener('pointerup', event => {
    if (!event.isPrimary || !gesture) return;
    gesture = undefined;
    pinned = true;
    toggle.setAttribute('aria-pressed', 'true');
  });
  surface.addEventListener('pointercancel', close);
  surface.addEventListener('pointerleave', () => { if (!pinned) close(); });
  // A horizontal drag owns the gesture. Vertical swipes still turn the page.
  surface.addEventListener('touchmove', event => {
    if (!gesture || event.touches.length !== 1) return;
    const t = event.touches[0];
    const dx = Math.abs(t.clientX - gesture.x), dy = Math.abs(t.clientY - gesture.y);
    if (!gesture.drag && dx > 6 && dx > dy) gesture.drag = true;
    if (gesture.drag) event.stopPropagation();
    else if (dy > 10) close();
  }, { passive: true });
  toggle.addEventListener('click', () => pinned ? close() : step(0));
  toggle.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  document.addEventListener('pointerdown', event => {
    if (current && !event.target.closest('.vision-inspector, .vision-lens-toggle, .vision-dashboard__insights button')) close();
  });
  new ResizeObserver(close).observe(surface);

  function setFeeds(names, views) {
    close();
    pair = names.map(name => ({ ...views[name], scene: scenes[name] }));
    targets = pair.flatMap(({ scene }, index) => scene.zones.map(zone => {
      const [x, y, w, h] = zone[1];
      return { zone, index, u: x + w / 2, v: y + h / 2 };
    }));
  }
  return { setFeeds, close, next: () => step(1), get active() { return !!current; } };
}
