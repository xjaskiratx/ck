import { navigateTo } from './pageNavigation';

const CONTEXT_KEY = 'ck_thank_you_context';
const FIRED_KEY = 'ck_thank_you_fired';

function safeSessionGet(key) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function safeSessionSet(key, value) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors in private browsing.
  }
}

/**
 * Normalize return path so we never redirect to external URLs or back to /thank-you.
 */
function safeReturnPath(raw) {
  if (typeof raw !== 'string' || !raw.startsWith('/') || raw.startsWith('//')) return '/';
  if (raw.split('?')[0].replace(/\/$/, '') === '/thank-you') return '/';
  return raw;
}

/**
 * Persist non-PII confirmation details in sessionStorage and navigate to /thank-you.
 * Never puts PII (phone, email, name) in the URL query string (Meta/Google Ads policy).
 */
export function goToThankYou({ event, conversionId, reference = '', itemCount = 0, returnTo = '/' }) {
  const safeEvent = event === 'inquiry' ? 'inquiry' : 'signin';
  const payload = {
    event: safeEvent,
    conversionId: String(conversionId || `${safeEvent}-${Date.now()}`),
    reference: String(reference || ''),
    itemCount: Number(itemCount) || 0,
    returnTo: safeReturnPath(returnTo),
  };
  safeSessionSet(CONTEXT_KEY, payload);
  navigateTo(`/thank-you?event=${safeEvent}`);
}

export function readThankYouContext(search = '') {
  const params = new URLSearchParams(search);
  const queryEvent = params.get('event');
  const stored = safeSessionGet(CONTEXT_KEY);
  const event = queryEvent === 'inquiry' || stored?.event === 'inquiry' ? 'inquiry' : 'signin';
  return {
    event,
    conversionId: stored?.conversionId || '',
    reference: stored?.reference || '',
    itemCount: stored?.itemCount || 0,
    returnTo: safeReturnPath(stored?.returnTo || '/'),
  };
}

/**
 * Fires Google Ads (gtag/dataLayer) and Meta Pixel (fbq) conversion events at most once
 * per unique conversionId so manual page refreshes do not double-count leads.
 */
export function fireAdConversionOnce({ event, conversionId, reference = '' }) {
  if (typeof window === 'undefined' || !conversionId) return false;
  const dedupeKey = `${event}:${conversionId}`;
  const fired = safeSessionGet(FIRED_KEY) || {};
  if (fired[dedupeKey]) return false;

  fired[dedupeKey] = true;
  safeSessionSet(FIRED_KEY, fired);

  const googleEvent = event === 'inquiry' ? 'generate_lead' : 'sign_up';
  const metaEvent = event === 'inquiry' ? 'Lead' : 'CompleteRegistration';

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: googleEvent,
    lead_type: event,
    transaction_id: reference || conversionId,
  });

  if (typeof window.gtag === 'function') {
    window.gtag('event', googleEvent, {
      event_category: 'lead',
      event_label: event,
      transaction_id: reference || conversionId,
    });
  }

  if (typeof window.fbq === 'function') {
    window.fbq('track', metaEvent, { content_category: event }, { eventID: conversionId });
  }

  return true;
}
