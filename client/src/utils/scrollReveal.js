// Scroll-reveal: blocks fade and slide up into place the first time they come on screen.
//
// - One IntersectionObserver for the whole site; a MutationObserver tags blocks that React adds
//   later (lazy sections, catalogue pages, filter changes), so components need no changes.
// - Only opacity and transform animate (GPU-composited), so it stays smooth on low-end phones.
// - Blocks that come into view together are staggered by 70 ms each (max 6 steps).
// - After the animation the helper attributes are removed, so each block's own hover/tap
//   transitions work as before.
// - Nothing is hidden without JavaScript, for crawlers, or with "reduce motion" switched on.
// - The hero is not animated: it is the first thing people see and the LCP element.

const TARGETS = [
  '.hero-stat-cell',
  '.intro-header', '.intro-video-theater',
  '.brands-deal-header', '.brands-deal-rows > *',
  '.deals-section-header',
  '.category-title-row', '.category-cards-grid > *',
  '.gallery-carousel-wrapper',
  '.testimonials-carousel-wrapper', '.vtest-carousel-controls',
  '.location-sub', '.location-two-column-card',
  '.faq-sub', '.faq-list > *',
  '.footer-grid > *', '.footer-bottom-row',
  '.catalogue-product-grid > *',
  '.wholesale-page > section',
].join(',');

const STAGGER_MS = 70;
const MAX_STEPS = 6;
const DURATION_MS = 750;

export function installScrollReveal() {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window) || !('MutationObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.getElementById('root');
  if (!root) return;

  const seen = new WeakSet();

  const finish = (el) => {
    el.removeAttribute('data-reveal');
    el.classList.remove('is-revealed');
    el.style.removeProperty('--reveal-delay');
  };

  const observer = new IntersectionObserver((entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => (a.boundingClientRect.top - b.boundingClientRect.top) || (a.boundingClientRect.left - b.boundingClientRect.left));
    visible.forEach((entry, index) => {
      const el = entry.target;
      observer.unobserve(el);
      const delay = Math.min(index, MAX_STEPS) * STAGGER_MS;
      el.style.setProperty('--reveal-delay', `${delay}ms`);
      el.classList.add('is-revealed');
      setTimeout(() => finish(el), delay + DURATION_MS + 150);
    });
    // threshold ~0: carousel cards that only peek in at the edge (the "swipe for more" hint) must show too.
  }, { threshold: 0.01, rootMargin: '80px 0px -2% 0px' });

  let scheduled = false;
  const scan = () => {
    scheduled = false;
    root.querySelectorAll(TARGETS).forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      el.setAttribute('data-reveal', '');
      observer.observe(el);
    });
  };
  // Runs before the next paint, so newly added blocks never flash visible before hiding.
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(scan);
  };

  // Only new elements matter. Text-only changes (e.g. the stats count-up, which rewrites its
  // numbers every frame) must not trigger a scan, or the scan runs 60 times a second.
  const addsElements = (mutations) => mutations.some((m) => {
    for (const node of m.addedNodes) if (node.nodeType === 1) return true;
    return false;
  });

  document.documentElement.classList.add('reveal-ready');
  new MutationObserver((mutations) => { if (addsElements(mutations)) schedule(); })
    .observe(root, { childList: true, subtree: true });
  schedule();
}
