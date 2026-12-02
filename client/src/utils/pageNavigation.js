import { flushSync } from 'react-dom';

const duration = 150;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const supportsDocumentTransitions = 'onpageswap' in window && 'onpagereveal' in window;
const pageLocation = () => location.pathname + location.search;
let currentPage = pageLocation();
let pageAnimation;

function fade(from, to, fill = 'none') {
  pageAnimation?.cancel();
  pageAnimation = document.documentElement.animate([{ opacity: from }, { opacity: to }], {
    duration, fill, easing: 'ease-in-out',
  });
  return pageAnimation;
}

export function fadePageChange(change) {
  if (reducedMotion.matches) {
    pageAnimation?.cancel();
    change();
    currentPage = pageLocation();
    return;
  }

  const outgoing = fade(1, 0, 'forwards');
  void outgoing.finished.then(() => {
    flushSync(change);
    currentPage = pageLocation();
    fade(0, 1);
  }, () => {});
}

export function replacePageUrl(state, path) {
  history.replaceState(state, '', path);
  currentPage = pageLocation();
}

export function navigateTo(path, { replace = false } = {}) {
  const navigate = () => replace ? location.replace(path) : location.assign(path);
  if (supportsDocumentTransitions || reducedMotion.matches) {
    navigate();
  } else {
    void fade(1, 0, 'forwards').finished.then(navigate, () => {});
  }
}

export const pageHistoryEvent = 'ck:page-history';

export function installPageNavigation() {
  window.addEventListener('popstate', () => {
    if (pageLocation() !== currentPage) {
      fadePageChange(() => window.dispatchEvent(new Event(pageHistoryEvent)));
    }
  });

  if (supportsDocumentTransitions) return;
  const fadeIn = () => {
    if (!reducedMotion.matches) fade(0, 1);
  };
  fadeIn();
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) fadeIn();
  });
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !['http:', 'https:'].includes(url.protocol)) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    event.preventDefault();
    navigateTo(url.href);
  });
}
