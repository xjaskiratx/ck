import Visit from '../models/Visit.js';
import { analyticsExpiry } from './analyticsWindow.js';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const publicEvents = new Set([
  'page_view', 'engaged', 'catalogue_search', 'filter_change', 'wishlist_add', 'bag_add', 'whatsapp_click',
]);
// thank_you: the /thank-you page after a buyer signs in or sends an inquiry (ThankYouPage.jsx).
export const pageTypes = new Set(['home', 'catalogue', 'product', 'wholesale_guide', 'contact', 'thank_you', 'privacy_policy']);

export function readAttribution(input) {
  if (!input || typeof input !== 'object') return undefined;
  const result = {};
  for (const key of ['source', 'medium', 'campaign']) {
    const value = input[key];
    if (typeof value === 'string' && /^[a-z0-9 _.-]{1,80}$/i.test(value.trim())) {
      result[key] = value.trim().toLowerCase();
    }
  }
  const referrer = input.referrer;
  if (typeof referrer === 'string' && referrer.length <= 160 && /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(referrer)) {
    result.referrer = referrer.toLowerCase();
  }
  if (!result.source) result.source = result.referrer || 'direct';
  return result;
}

export async function recordVisit(visitId, event, { page, attribution } = {}) {
  if (typeof visitId !== 'string' || !uuid.test(visitId)) return false;
  const now = new Date();
  const increments = { ['events.' + event]: 1 };
  if (event === 'page_view' && pageTypes.has(page)) increments['pages.' + page] = 1;
  const update = {
    $setOnInsert: { startedAt: now, expiresAt: analyticsExpiry(now) },
    $inc: increments,
  };
  const source = readAttribution(attribution);
  if (source) update.$setOnInsert.attribution = source;
  const filter = { _id: visitId.toLowerCase(), expiresAt: { $gt: now } };
  try {
    await Visit.updateOne(filter, update, { upsert: true });
  } catch (error) {
    if (error.code !== 11000) throw error;
    await Visit.updateOne(filter, { $inc: increments });
  }
  // A conversion can arrive before the first client event. Fill in attribution once it arrives.
  if (source) await Visit.updateOne({ ...filter, attribution: { $exists: false } }, { $set: { attribution: source } });
  return true;
}

export async function recordConversion(visitId, event, options) {
  try {
    await recordVisit(visitId, event, options);
  } catch (error) {
    console.error('Could not record storefront conversion:', error.name);
  }
}
