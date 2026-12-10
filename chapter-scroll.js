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

export function createChapterScroll(getPositions, reducedMotion, getDuration = () => CHAPTER_TIME_MS) {
  let active = false;
  let frame = 0;
  let lastArrival = -Infinity;
  const jump = top => scrollTo({ top, behavior: 'instant' });

  function cancel() {
    cancelAnimationFrame(frame);
    frame = 0;
    active = false;
  }

  function begin(request) {
    active = true;
    const from = scrollY;
    const target = getPositions()[request.index];

    function finish() {
      frame = 0;
      jump(getPositions()[request.index]);
      lastArrival = performance.now();
      active = false;
      request.onArrival?.();
    }

    if (reducedMotion.matches || Math.abs(from - target) <= POSITION_TOLERANCE) {
      finish();
      return;
    }

    const duration = getDuration(from, target);
    let startTime;
    function draw(time) {
      startTime ??= time;
      const progress = (time - startTime) / duration;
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
    const from = scrollY;
    if (from > positions.at(-1) + POSITION_TOLERANCE) return -1;
    return direction > 0
      ? positions.findIndex(top => top > from + POSITION_TOLERANCE)
      : positions.findLastIndex(top => top < from - POSITION_TOLERANCE);
  }

  let lastWheel = -Infinity;
  let wheelDistance = 0;
  let wheelConsumed = false;
  addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX) || !event.cancelable) return;

    const direction = Math.sign(event.deltaY);
    if (hasLocalScroll(event.target, direction)) return;
    if (event.timeStamp - lastWheel >= WHEEL_GAP_MS) {
      wheelDistance = 0;
      wheelConsumed = false;
    }
    lastWheel = event.timeStamp;
    // A wheel event can be dispatched before arrival and delivered one frame later.
    if (active || event.timeStamp < lastArrival || wheelConsumed) {
      wheelConsumed = true;
      event.preventDefault();
      return;
    }

    const index = nextIndex(direction);
    if (index < 0) return;

    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    wheelDistance += event.deltaY * unit;
    if (wheelDistance * direction < WHEEL_DISTANCE) return;
    wheelConsumed = true;
    begin({ index });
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
    if (active) {
      swipe.consumed = true;
      event.preventDefault();
      return;
    }
    const index = nextIndex(direction);
    if (index < 0) return;

    event.preventDefault();
    if (Math.abs(dy) < SWIPE_DISTANCE) return;
    swipe.consumed = true;
    begin({ index });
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
    if (active) {
      event.preventDefault();
      return;
    }
    const index = nextIndex(direction);
    if (index < 0) return;

    event.preventDefault();
    if (!event.repeat) begin({ index });
  });

  addEventListener('popstate', cancel);

  return function goTo(index, onArrival) {
    cancel();
    begin({ index, onArrival });
  };
}
