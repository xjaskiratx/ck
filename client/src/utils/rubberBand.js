/**
 * Shared physics-based edge rubber-band stretch & spring rebound helpers
 * for both mobile touch and desktop mouse/wheel interactions.
 */

export function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function dampPull(pull, maxStretch = 72, resistance = 0.42) {
  if (!pull) return 0;
  const abs = Math.abs(pull);
  const damped = (abs * maxStretch * resistance) / (maxStretch + abs * resistance);
  return pull > 0 ? damped : -damped;
}

/**
 * Lightweight 1D spring controller that renders a damped offset and smoothly
 * rebounds to 0 on release without fighting mid-flight user gestures.
 */
export function createSpringRebound(applyOffset, { stiffness = 240, damping = 21 } = {}) {
  let offset = 0;
  let velocity = 0;
  let pull = 0;
  let rafId = null;
  let wheelTimer = null;
  let lastTime = 0;

  const stopAnim = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTime = 0;
  };

  const setOffset = (nextOffset) => {
    offset = nextOffset;
    applyOffset(offset);
  };

  const tick = (now) => {
    if (!lastTime) lastTime = now;
    const dt = Math.min((now - lastTime) / 1000, 0.032);
    lastTime = now;

    const force = -stiffness * offset - damping * velocity;
    velocity += force * dt;
    offset += velocity * dt;

    if (Math.abs(offset) < 0.25 && Math.abs(velocity) < 2) {
      offset = 0;
      velocity = 0;
      pull = 0;
      rafId = null;
      lastTime = 0;
      applyOffset(0);
      return;
    }

    applyOffset(offset);
    rafId = requestAnimationFrame(tick);
  };

  const release = () => {
    clearTimeout(wheelTimer);
    if (Math.abs(offset) < 0.25) {
      pull = 0;
      if (offset !== 0) setOffset(0);
      return;
    }
    if (rafId === null) {
      lastTime = 0;
      rafId = requestAnimationFrame(tick);
    }
  };

  const stretchBy = (deltaPull, maxStretch = 72, resistance = 0.42) => {
    if (prefersReducedMotion()) return;
    stopAnim();
    velocity = 0;
    pull += deltaPull;
    setOffset(dampPull(pull, maxStretch, resistance));
  };

  const stretchTo = (rawPull, maxStretch = 72, resistance = 0.42) => {
    if (prefersReducedMotion()) return;
    stopAnim();
    velocity = 0;
    pull = rawPull;
    setOffset(dampPull(pull, maxStretch, resistance));
  };

  const scheduleWheelRelease = (delay = 115) => {
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(release, delay);
  };

  const destroy = () => {
    clearTimeout(wheelTimer);
    stopAnim();
    if (offset !== 0) {
      offset = 0;
      applyOffset(0);
    }
  };

  return {
    getOffset: () => offset,
    getPull: () => pull,
    setPull: (v) => { pull = v; },
    stretchBy,
    stretchTo,
    release,
    scheduleWheelRelease,
    stopAnim,
    destroy,
  };
}

/**
 * Attaches vertical rubber-band stretch & rebound at the top and bottom edges
 * of the active page document for both desktop (wheel/trackpad) and mobile (touch).
 */
export function attachPageVerticalRubberBand() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};

  const getTarget = () =>
    document.getElementById('pageScrollWrapper')
    || document.querySelector('main')
    || document.querySelector('.wholesale-page')
    || document.querySelector('.about-page');

  let currentTarget = null;
  const spring = createSpringRebound((y) => {
    const el = currentTarget || getTarget();
    if (!el) return;
    if (Math.abs(y) < 0.05) {
      el.style.translate = '';
      currentTarget = null;
    } else {
      currentTarget = el;
      el.style.translate = `0 ${y.toFixed(2)}px`;
    }
  }, { stiffness: 220, damping: 20 });

  const isInsideModalOrNestedScroller = (target) => {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(
      target.closest(
        'dialog, .modal-backdrop, .drawer-backdrop, .assistant-panel, .catalogue-sidebar, [data-lenis-prevent]'
      )
    );
  };

  const getBounds = () => {
    const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    return { scrollY, maxScroll };
  };

  const onWheel = (e) => {
    if (prefersReducedMotion()) return;
    if (isInsideModalOrNestedScroller(e.target)) return;

    const absX = Math.abs(e.deltaX || 0);
    const absY = Math.abs(e.deltaY || 0);
    if (absY < absX || absY === 0) return;

    const multiplier = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
    const dy = e.deltaY * multiplier;
    const { scrollY, maxScroll } = getBounds();
    const atTop = scrollY <= 1;
    const atBottom = scrollY >= maxScroll - 1;
    const currentOffset = spring.getOffset();

    // Only stretch when pushing beyond top/bottom edge or returning from active stretch
    if (atTop && (dy < 0 || currentOffset > 0.25)) {
      const nextPull = Math.max(0, spring.getPull() - dy * 0.55);
      spring.stretchTo(nextPull, 76, 0.44);
      spring.scheduleWheelRelease(115);
    } else if (atBottom && (dy > 0 || currentOffset < -0.25)) {
      const nextPull = Math.min(0, spring.getPull() - dy * 0.55);
      spring.stretchTo(nextPull, 76, 0.44);
      spring.scheduleWheelRelease(115);
    } else if (Math.abs(currentOffset) > 0.25) {
      spring.release();
    }
  };

  const touchState = { active: false, startX: 0, startY: 0, lastY: 0, axisLocked: null, pulling: false };

  const onTouchStart = (e) => {
    if (prefersReducedMotion() || e.touches.length !== 1) return;
    if (isInsideModalOrNestedScroller(e.target)) return;
    const t = e.touches[0];
    touchState.active = true;
    touchState.startX = t.clientX;
    touchState.startY = t.clientY;
    touchState.lastY = t.clientY;
    touchState.axisLocked = null;
    touchState.pulling = false;
  };

  const onTouchMove = (e) => {
    if (!touchState.active || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - touchState.startX;
    const dyFromStart = t.clientY - touchState.startY;
    const stepY = t.clientY - touchState.lastY;
    touchState.lastY = t.clientY;

    if (!touchState.axisLocked && (Math.abs(dx) > 6 || Math.abs(dyFromStart) > 6)) {
      touchState.axisLocked = Math.abs(dyFromStart) >= Math.abs(dx) ? 'y' : 'x';
    }
    if (touchState.axisLocked === 'x') return;

    const { scrollY, maxScroll } = getBounds();
    const atTop = scrollY <= 1;
    const atBottom = scrollY >= maxScroll - 1;
    const currentOffset = spring.getOffset();

    if ((atTop && stepY > 0) || (currentOffset > 0.25 && atTop)) {
      touchState.pulling = true;
      const nextPull = Math.max(0, spring.getPull() + stepY);
      spring.stretchTo(nextPull, 84, 0.48);
    } else if ((atBottom && stepY < 0) || (currentOffset < -0.25 && atBottom)) {
      touchState.pulling = true;
      const nextPull = Math.min(0, spring.getPull() + stepY);
      spring.stretchTo(nextPull, 84, 0.48);
    } else if (touchState.pulling) {
      touchState.pulling = false;
      spring.release();
    }
  };

  const onTouchEnd = () => {
    if (!touchState.active) return;
    touchState.active = false;
    if (touchState.pulling || Math.abs(spring.getOffset()) > 0.25) {
      touchState.pulling = false;
      spring.release();
    }
  };

  window.addEventListener('wheel', onWheel, { passive: true });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });
  window.addEventListener('touchend', onTouchEnd, { passive: true });
  window.addEventListener('touchcancel', onTouchEnd, { passive: true });

  return () => {
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('touchend', onTouchEnd);
    window.removeEventListener('touchcancel', onTouchEnd);
    spring.destroy();
  };
}
