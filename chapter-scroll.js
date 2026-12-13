const WHEEL_GAP_MS = 200;
const WHEEL_DISTANCE = 10;
const SWIPE_DISTANCE = 28;
const CHAPTER_TIME_MS = 920;
export const POSITION_TOLERANCE = 2;

function hasLocalScroll(target, direction, keyboard = false) {
  if (!(target instanceof Element)) return false;
  if (target.closest('[contenteditable], .mobile-menu, dialog[open]')) return true;
  // A wheel or swipe over Contact belongs to the chapter unless the field
  // can actually scroll in that direction. Keep editing keys native.
  if (target.closest('input, select, textarea') && (keyboard || !target.closest('#contact'))) return true;
  if (target instanceof HTMLSelectElement && CSS.supports('selector(:open)') && target.matches(':open')) return true;
  for (let element = target; element && element !== document.body; element = element.parentElement) {
    const space = element.scrollHeight - element.clientHeight;
    if (space <= POSITION_TOLERANCE || !/^(auto|scroll)$/.test(getComputedStyle(element).overflowY)) continue;
    if (direction > 0 ? element.scrollTop < space : element.scrollTop > 0) return true;
  }
  return false;
}

export function createChapterScroll(getPositions, reducedMotion, getDuration = () => CHAPTER_TIME_MS, renderStep) {
  let active = false;
  let frame = 0;
  let lastArrival = -Infinity;

  function cancel() {
    cancelAnimationFrame(frame);
    frame = 0;
    active = false;
  }

  function begin(request) {
    active = true;
    const from = scrollY;
    const stops = getPositions();
    const target = stops[request.index];
    // Adjacent products share the same stage. Composite the transition in place
    // and move the document just once, with the final paint.
    const inPlace = renderStep && request.index > 0 &&
      stops.some((top, i) => i > 0 &&
        Math.abs(i - request.index) === 1 && Math.abs(top - from) <= POSITION_TOLERANCE);

    function finish(time = performance.now()) {
      frame = 0;
      scrollTo({ top: getPositions()[request.index], behavior: 'instant' });
      renderStep?.(time, scrollY);
      lastArrival = performance.now();
      active = false;
      request.onArrival?.();
    }

    // A direct menu jump should not flash through every product on the way.
    if (reducedMotion.matches || Math.abs(from - target) <= POSITION_TOLERANCE ||
        (request.onArrival && Math.abs(target - from) > innerHeight * 2)) {
      finish();
      return;
    }

    const duration = getDuration(from, target);
    let previousTime;
    let elapsed = 0;
    function draw(time) {
      const delta = time - (previousTime ?? time);
      previousTime = time;
      elapsed += inPlace ? Math.min(delta, 64) : delta;
      const progress = elapsed / duration;
      if (progress >= 1 || reducedMotion.matches) {
        finish(time);
        return;
      }
      const ease = progress * progress * (3 - 2 * progress);
      const top = from + (target - from) * ease;
      // Commit before the resting-state tolerance can uncover the previous panel.
      if (inPlace && Math.abs(target - top) <= POSITION_TOLERANCE) {
        finish(time);
        return;
      }
      if (!inPlace) scrollTo({ top, behavior: 'instant' });
      renderStep?.(time, inPlace ? top : scrollY);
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
  let lastDirection = 0;
  let wheelDistance = 0;
  let wheelConsumed = false;
  addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX) || !event.cancelable) return;

    const direction = Math.sign(event.deltaY);
    if (hasLocalScroll(event.target, direction)) return;
    const leavingContact = direction < 0 && lastDirection > 0 && !active &&
      Math.abs(scrollY - getPositions().at(-1)) <= POSITION_TOLERANCE;
    if (leavingContact || event.timeStamp - lastWheel >= WHEEL_GAP_MS) {
      wheelDistance = 0;
      wheelConsumed = false;
    }
    lastWheel = event.timeStamp;
    lastDirection = direction;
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
    if (hasLocalScroll(event.target, direction, true)) return;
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
