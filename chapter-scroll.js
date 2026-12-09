const WHEEL_GAP_MS = 200;
const WHEEL_DISTANCE = 10;
const SWIPE_DISTANCE = 28;
const CHAPTER_TIME_MS = 920;
const POSITION_TOLERANCE = 2;

function hasLocalScroll(target, direction) {
  if (!(target instanceof Element)) return false;
  if (target.closest('input, select, textarea, [contenteditable], .mobile-menu')) return true;
  for (let element = target; element && element !== document.body; element = element.parentElement) {
    const space = element.scrollHeight - element.clientHeight;
    if (space <= POSITION_TOLERANCE || !/^(auto|scroll)$/.test(getComputedStyle(element).overflowY)) continue;
    if (direction > 0 ? element.scrollTop < space : element.scrollTop > 0) return true;
  }
  return false;
}

export function createChapterScroll(getPositions, reducedMotion) {
  let active;
  let frame = 0;
  const pending = [];
  const jump = top => scrollTo({ top, behavior: 'instant' });

  function cancel() {
    cancelAnimationFrame(frame);
    frame = 0;
    active = undefined;
    pending.length = 0;
  }

  function begin(request) {
    active = request;
    const from = scrollY;
    const target = getPositions()[request.index];

    function finish() {
      frame = 0;
      jump(getPositions()[request.index]);
      active = undefined;
      request.onArrival?.();
      const next = pending.shift();
      if (next) begin(next);
    }

    if (reducedMotion.matches || Math.abs(from - target) <= POSITION_TOLERANCE) {
      finish();
      return;
    }

    let startTime;
    function draw(time) {
      startTime ??= time;
      const progress = (time - startTime) / CHAPTER_TIME_MS;
      if (progress >= 1 || reducedMotion.matches) {
        finish();
        return;
      }
      const ease = progress * progress * (3 - 2 * progress);
      jump(from + (target - from) * ease);
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }

  function nextIndex(direction) {
    const positions = getPositions();
    const requested = pending.at(-1) ?? active;
    const from = requested ? positions[requested.index] : scrollY;
    if (from > positions.at(-1) + POSITION_TOLERANCE) return -1;
    return direction > 0
      ? positions.findIndex(top => top > from + POSITION_TOLERANCE)
      : positions.findLastIndex(top => top < from - POSITION_TOLERANCE);
  }

  function advance(index) {
    const request = { index };
    if (active) pending.push(request);
    else begin(request);
  }

  let lastWheel = -Infinity;
  let wheelDistance = 0;
  let wheelConsumed = false;
  addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX) || !event.cancelable) return;

    if (event.timeStamp - lastWheel >= WHEEL_GAP_MS) {
      wheelDistance = 0;
      wheelConsumed = false;
    }
    lastWheel = event.timeStamp;
    if (wheelConsumed) {
      event.preventDefault();
      return;
    }

    const direction = Math.sign(event.deltaY);
    if (hasLocalScroll(event.target, direction)) return;
    const index = nextIndex(direction);
    if (index < 0 && !active) return;

    event.preventDefault();
    if (index < 0) {
      wheelConsumed = true;
      return;
    }
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    wheelDistance += event.deltaY * unit;
    if (wheelDistance * direction < WHEEL_DISTANCE) return;
    wheelConsumed = true;
    advance(index);
  }, { passive: false });

  let swipe;
  addEventListener('touchstart', event => {
    const [touch] = event.touches;
    const magnified = (window.visualViewport?.scale ?? 1) > 1.01;
    swipe = event.touches.length === 1 && !magnified
      ? { x: touch.clientX, y: touch.clientY, consumed: false }
      : undefined;
  }, { passive: true });
  addEventListener('touchmove', event => {
    if (!swipe || event.touches.length !== 1 || !event.cancelable) return;
    if (swipe.consumed) {
      event.preventDefault();
      return;
    }

    const [touch] = event.touches;
    const dy = swipe.y - touch.clientY;
    const dx = swipe.x - touch.clientX;
    if (Math.abs(dx) > Math.abs(dy) || !dy) return;

    const direction = Math.sign(dy);
    if (hasLocalScroll(event.target, direction)) return;
    const index = nextIndex(direction);
    if (index < 0 && !active) return;

    event.preventDefault();
    if (Math.abs(dy) < SWIPE_DISTANCE) return;
    swipe.consumed = true;
    if (index >= 0) advance(index);
  }, { passive: false });
  const endSwipe = () => { swipe = undefined; };
  addEventListener('touchend', endSwipe, { passive: true });
  addEventListener('touchcancel', endSwipe, { passive: true });

  addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const space = event.key === ' ';
    const down = event.key === 'ArrowDown' || event.key === 'PageDown' || (space && !event.shiftKey);
    const up = event.key === 'ArrowUp' || event.key === 'PageUp' || (space && event.shiftKey);
    if (!down && !up) return;
    if (space && event.target instanceof Element && event.target.closest('button, a, summary')) return;
    const direction = down ? 1 : -1;
    if (hasLocalScroll(event.target, direction)) return;
    const index = nextIndex(direction);
    if (index < 0 && !active) return;

    event.preventDefault();
    if (!event.repeat && index >= 0) advance(index);
  });

  addEventListener('popstate', cancel);

  return function goTo(index, onArrival) {
    cancel();
    begin({ index, onArrival });
  };
}
