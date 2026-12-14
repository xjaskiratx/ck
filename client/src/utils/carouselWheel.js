import { createSpringRebound, prefersReducedMotion } from './rubberBand';

function applyChildrenTranslateX(el, x) {
  const value = Math.abs(x) < 0.05 ? '' : `${x.toFixed(2)}px 0`;
  const children = el.children;
  for (let i = 0; i < children.length; i += 1) {
    children[i].style.translate = value;
  }
}

/**
 * Attaches a directional wheel listener + edge rubber-band stretch/rebound
 * (desktop wheel, desktop mouse drag optional, and mobile touch swipe)
 * to a horizontal carousel element.
 */
export function attachHorizontalWheelLock(el, { enableMouseDrag = false } = {}) {
  if (!el) return () => {};

  let lastHorizontalAt = 0;

  const spring = createSpringRebound((x) => applyChildrenTranslateX(el, x), {
    stiffness: 250,
    damping: 22,
  });

  const getMaxScroll = () => Math.max(0, el.scrollWidth - el.clientWidth);

  const handleWheel = (e) => {
    const rawDeltaX = e.deltaX || (e.shiftKey ? e.deltaY : 0);
    const rawDeltaY = e.shiftKey ? 0 : e.deltaY;
    const now = performance.now();

    const isHorizontal = Math.abs(rawDeltaX) > Math.abs(rawDeltaY);
    const inHorizontalLock =
      now - lastHorizontalAt < 180 &&
      Math.abs(rawDeltaX) > 0 &&
      Math.abs(rawDeltaY) < 18;

    if (isHorizontal || inHorizontalLock) {
      lastHorizontalAt = now;
      e.preventDefault();
      e.stopPropagation();
      const multiplier =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
      const dx = rawDeltaX * multiplier;
      const maxScroll = getMaxScroll();
      const currentOffset = spring.getOffset();

      if (!prefersReducedMotion()) {
        const atStart = el.scrollLeft <= 1;
        const atEnd = el.scrollLeft >= maxScroll - 1;

        if (atStart && (dx < 0 || currentOffset > 0.25)) {
          const nextPull = Math.max(0, spring.getPull() - dx * 0.7);
          spring.stretchTo(nextPull, 68, 0.45);
          spring.scheduleWheelRelease(110);
          if (nextPull > 0) return;
        } else if (atEnd && (dx > 0 || currentOffset < -0.25)) {
          const nextPull = Math.min(0, spring.getPull() - dx * 0.7);
          spring.stretchTo(nextPull, 68, 0.45);
          spring.scheduleWheelRelease(110);
          if (nextPull < 0) return;
        }
      }

      el.scrollBy({ left: dx, behavior: 'auto' });
    }
  };

  // Touch edge rubber-band for mobile
  const touch = { active: false, startX: 0, startY: 0, lastX: 0, axisLocked: null, pulling: false };

  const handleTouchStart = (e) => {
    if (prefersReducedMotion() || e.touches.length !== 1) return;
    const t = e.touches[0];
    touch.active = true;
    touch.startX = t.clientX;
    touch.startY = t.clientY;
    touch.lastX = t.clientX;
    touch.axisLocked = null;
    touch.pulling = false;
  };

  const handleTouchMove = (e) => {
    if (!touch.active || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dxFromStart = t.clientX - touch.startX;
    const dyFromStart = t.clientY - touch.startY;
    const stepX = t.clientX - touch.lastX;
    touch.lastX = t.clientX;

    if (!touch.axisLocked && (Math.abs(dxFromStart) > 6 || Math.abs(dyFromStart) > 6)) {
      touch.axisLocked = Math.abs(dxFromStart) >= Math.abs(dyFromStart) ? 'x' : 'y';
    }
    if (touch.axisLocked === 'y') return;

    const maxScroll = getMaxScroll();
    const atStart = el.scrollLeft <= 1;
    const atEnd = el.scrollLeft >= maxScroll - 1;
    const currentOffset = spring.getOffset();

    if ((atStart && stepX > 0) || (atStart && currentOffset > 0.25)) {
      touch.pulling = true;
      const nextPull = Math.max(0, spring.getPull() + stepX);
      spring.stretchTo(nextPull, 72, 0.48);
    } else if ((atEnd && stepX < 0) || (atEnd && currentOffset < -0.25)) {
      touch.pulling = true;
      const nextPull = Math.min(0, spring.getPull() + stepX);
      spring.stretchTo(nextPull, 72, 0.48);
    } else if (touch.pulling) {
      touch.pulling = false;
      spring.release();
    }
  };

  const handleTouchEnd = () => {
    if (!touch.active) return;
    touch.active = false;
    if (touch.pulling || Math.abs(spring.getOffset()) > 0.25) {
      touch.pulling = false;
      spring.release();
    }
  };

  // Optional desktop click-and-drag scrolling with edge rubber-band
  let isDown = false;
  let startX = 0;
  let initialScrollLeft = 0;
  let hasDragged = false;

  const handleMouseMove = (e) => {
    if (!isDown) return;
    const x = e.pageX - el.offsetLeft;
    const walk = (x - startX) * 1.35;
    if (Math.abs(walk) > 4) {
      hasDragged = true;
    }
    const maxScroll = getMaxScroll();
    const targetScroll = initialScrollLeft - walk;

    if (!prefersReducedMotion()) {
      if (targetScroll < 0) {
        el.scrollLeft = 0;
        spring.stretchTo(-targetScroll, 72, 0.45);
        return;
      }
      if (targetScroll > maxScroll) {
        el.scrollLeft = maxScroll;
        spring.stretchTo(maxScroll - targetScroll, 72, 0.45);
        return;
      }
      if (Math.abs(spring.getOffset()) > 0.25) {
        spring.stretchTo(0, 72, 0.45);
      }
    }

    el.scrollLeft = targetScroll;
  };

  const handleMouseUp = () => {
    if (!isDown) return;
    isDown = false;
    el.classList.remove('is-dragging');
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
    spring.release();
  };

  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    isDown = true;
    hasDragged = false;
    startX = e.pageX - el.offsetLeft;
    initialScrollLeft = el.scrollLeft;
    el.classList.add('is-dragging');
    spring.stopAnim();

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleClickCapture = (e) => {
    if (hasDragged) {
      e.preventDefault();
      e.stopPropagation();
      hasDragged = false;
    }
  };

  el.addEventListener('wheel', handleWheel, { passive: false });
  el.addEventListener('touchstart', handleTouchStart, { passive: true });
  el.addEventListener('touchmove', handleTouchMove, { passive: true });
  el.addEventListener('touchend', handleTouchEnd, { passive: true });
  el.addEventListener('touchcancel', handleTouchEnd, { passive: true });

  if (enableMouseDrag) {
    el.addEventListener('mousedown', handleMouseDown);
    el.addEventListener('click', handleClickCapture, true);
  }

  return () => {
    el.removeEventListener('wheel', handleWheel);
    el.removeEventListener('touchstart', handleTouchStart);
    el.removeEventListener('touchmove', handleTouchMove);
    el.removeEventListener('touchend', handleTouchEnd);
    el.removeEventListener('touchcancel', handleTouchEnd);
    if (enableMouseDrag) {
      el.removeEventListener('mousedown', handleMouseDown);
      el.removeEventListener('click', handleClickCapture, true);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    }
    spring.destroy();
  };
}

/**
 * Attaches a gentle, continuous auto-scroll loop to a horizontal carousel.
 * Accumulates fractional pixel deltas so sub-pixel speeds still advance
 * smoothly on browsers that round `scrollLeft`, and suspends rAF when
 * off-screen, paused, or in a background tab.
 */
export function attachAutoScroll(el, { speed = 0.022 } = {}) {
  if (!el || prefersReducedMotion()) return () => {};

  let paused = false;
  let visible = typeof IntersectionObserver === 'undefined';
  let tabHidden = typeof document !== 'undefined' && document.hidden;
  let previousTime = performance.now();
  let scrollPos = el.scrollLeft;
  let maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
  let frameId = null;

  const measure = () => {
    maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
  };

  const stopLoop = () => {
    if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
  };

  const startLoop = () => {
    if (frameId !== null || paused || !visible || tabHidden) return;
    measure();
    if (maxScroll <= 0) return;
    previousTime = performance.now();
    scrollPos = el.scrollLeft;
    frameId = requestAnimationFrame(tick);
  };

  // A finger on the carousel holds it still. The browser fires pointercancel as soon as a swipe
  // starts, so pointer events alone would restart the drift mid-swipe and fight the finger
  // (the Android bug from 16e7b74). Wait a moment after the finger lifts so a fling can finish.
  let touching = false;
  let touchResumeTimer = null;

  const pause = () => {
    paused = true;
    stopLoop();
  };
  const pauseOnMouse = (e) => {
    if (e.pointerType === 'mouse') pause();
  };
  const resume = () => {
    if (touching) return;
    paused = false;
    startLoop();
  };
  const handleTouchStart = () => {
    clearTimeout(touchResumeTimer);
    touching = true;
    pause();
  };
  const handleTouchEnd = () => {
    clearTimeout(touchResumeTimer);
    touchResumeTimer = setTimeout(() => {
      touching = false;
      resume();
    }, 1200);
  };

  const tick = (now) => {
    frameId = null;
    if (paused || !visible || tabHidden || maxScroll <= 0) return;

    const elapsed = Math.min(now - previousTime, 50);
    previousTime = now;

    // Sync if the user scrolled manually (e.g. via wheel or touch)
    const currentLeft = el.scrollLeft;
    if (Math.abs(currentLeft - scrollPos) > 1.5) {
      scrollPos = currentLeft;
    }
    scrollPos += elapsed * speed;
    if (scrollPos >= maxScroll) {
      scrollPos = 0;
    }
    el.scrollLeft = scrollPos;

    frameId = requestAnimationFrame(tick);
  };

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(el);
  }

  const handleVisibility = () => {
    tabHidden = document.hidden;
    if (tabHidden) stopLoop();
    else startLoop();
  };

  let observer = null;
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible) startLoop();
        else stopLoop();
      },
      { rootMargin: '120px 0px', threshold: 0 }
    );
    observer.observe(el);
  } else {
    startLoop();
  }

  el.addEventListener('pointerenter', pauseOnMouse);
  el.addEventListener('pointerleave', resume);
  el.addEventListener('pointerdown', pause);
  el.addEventListener('pointerup', resume);
  el.addEventListener('pointercancel', resume);
  el.addEventListener('focusin', pause);
  el.addEventListener('focusout', resume);
  el.addEventListener('touchstart', handleTouchStart, { passive: true });
  el.addEventListener('touchend', handleTouchEnd, { passive: true });
  el.addEventListener('touchcancel', handleTouchEnd, { passive: true });
  document.addEventListener('visibilitychange', handleVisibility);

  return () => {
    stopLoop();
    clearTimeout(touchResumeTimer);
    el.removeEventListener('touchstart', handleTouchStart);
    el.removeEventListener('touchend', handleTouchEnd);
    el.removeEventListener('touchcancel', handleTouchEnd);
    observer?.disconnect();
    resizeObserver?.disconnect();
    el.removeEventListener('pointerenter', pauseOnMouse);
    el.removeEventListener('pointerleave', resume);
    el.removeEventListener('pointerdown', pause);
    el.removeEventListener('pointerup', resume);
    el.removeEventListener('pointercancel', resume);
    el.removeEventListener('focusin', pause);
    el.removeEventListener('focusout', resume);
    document.removeEventListener('visibilitychange', handleVisibility);
  };
}
