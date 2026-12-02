const VISIT_KEY = 'ck_visit';
const FIRST_TOUCH_KEY = 'ck_first_touch';
const IDLE_MS = 30 * 60 * 1000;
const FIRST_TOUCH_MS = 30 * 24 * 60 * 60 * 1000;
let currentVisit;
let lastPage;
let pageType;
let engagementTimer;

function allowsAnalytics() {
  return navigator.globalPrivacyControl !== true && navigator.doNotTrack !== '1' && typeof crypto.randomUUID === 'function';
}

function readStored(storage, key) {
  try {
    return JSON.parse(window[storage].getItem(key));
  } catch {
    return null;
  }
}

function store(storage, key, value) {
  try {
    window[storage].setItem(key, JSON.stringify(value));
  } catch {
    // Tracking remains usable for the current page when storage is unavailable.
  }
}

function readTouch() {
  const params = new URLSearchParams(window.location.search);
  let referrer;
  try {
    const url = new URL(document.referrer);
    if (url.hostname !== window.location.hostname) referrer = url.hostname;
  } catch {
    // A direct visit has no referrer.
  }
  const campaignField = (key) => {
    const value = params.get('utm_' + key)?.trim();
    return value && /^[a-z0-9 _.-]{1,80}$/i.test(value) ? value : undefined;
  };
  return {
    source: campaignField('source') || referrer || 'direct',
    medium: campaignField('medium'),
    campaign: campaignField('campaign'),
    referrer,
  };
}

function getVisit() {
  if (!allowsAnalytics()) return null;
  const now = Date.now();
  const previous = currentVisit || readStored('sessionStorage', VISIT_KEY);
  if (!previous || now - previous.activeAt >= IDLE_MS) {
    const attribution = readTouch();
    currentVisit = { id: crypto.randomUUID(), attribution, activeAt: now, engaged: false };
    const first = readStored('localStorage', FIRST_TOUCH_KEY);
    if (!first || now - first.at >= FIRST_TOUCH_MS) store('localStorage', FIRST_TOUCH_KEY, { attribution, at: now });
    if (pageType) send(currentVisit, 'page_view', pageType);
  } else {
    currentVisit = { ...previous, activeAt: now };
  }
  store('sessionStorage', VISIT_KEY, currentVisit);
  return currentVisit;
}

function send(visit, event, page) {
  void fetch(`${import.meta.env.VITE_API_URL || ''}/api/analytics/events`, {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ visitId: visit.id, event, page, attribution: event === 'page_view' ? visit.attribution : undefined }),
  }).catch(() => {});
}

export function trackEvent(event) {
  const visit = getVisit();
  if (visit) send(visit, event);
}

function scheduleEngagement() {
  clearTimeout(engagementTimer);
  if (document.hidden || !currentVisit || currentVisit.engaged) return;
  engagementTimer = setTimeout(() => {
    const visit = getVisit();
    if (!visit || visit.engaged) return;
    visit.engaged = true;
    store('sessionStorage', VISIT_KEY, visit);
    send(visit, 'engaged');
  }, 10_000);
}

export function trackPage(type) {
  const key = window.location.pathname + window.location.search;
  if (!allowsAnalytics() || key === lastPage) return;
  const previousId = currentVisit?.id || readStored('sessionStorage', VISIT_KEY)?.id;
  lastPage = key;
  pageType = type;
  const visit = getVisit();
  if (visit.id === previousId) send(visit, 'page_view', type);
  document.addEventListener('visibilitychange', scheduleEngagement);
  scheduleEngagement();
}

export function signupTracking() {
  const visit = getVisit();
  if (!visit) return {};
  const first = readStored('localStorage', FIRST_TOUCH_KEY);
  return { visitId: visit.id, signupAttribution: first?.attribution || visit.attribution };
}

export function visitHeaders() {
  const visit = getVisit();
  return visit ? { 'X-Visit-Id': visit.id } : {};
}
