/**
 * Attaches a directional wheel listener to a horizontal carousel element.
 * - Horizontal gestures (and brief diagonal jitter during a horizontal swipe)
 *   scroll only the carousel and prevent Lenis / page vertical scroll.
 * - Deliberate vertical scrolls bubble naturally to scroll the page.
 */
export function attachHorizontalWheelLock(el) {
  if (!el) return () => {};

  let lastHorizontalAt = 0;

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
      el.scrollBy({ left: rawDeltaX * multiplier, behavior: 'auto' });
    }
  };

  el.addEventListener('wheel', handleWheel, { passive: false });
  return () => {
    el.removeEventListener('wheel', handleWheel);
  };
}
