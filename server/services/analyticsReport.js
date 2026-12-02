import Visit from '../models/Visit.js';
import BuyerAnalytics from '../models/BuyerAnalytics.js';
import { analyticsWindow } from './analyticsWindow.js';

const seen = (event) => ({ $gt: [{ $ifNull: ['$events.' + event, 0] }, 0] });
const count = (event) => ({ $sum: { $cond: [seen(event), 1, 0] } });

export async function readAnalyticsReport(options) {
  const { now, until, ...range } = analyticsWindow(options);
  const dates = { $gte: range.since, $lt: until };
  const active = { expiresAt: { $gt: now } };
  const rows = await Visit.aggregate([
    { $match: { ...active, startedAt: dates, 'events.page_view': { $gt: 0 } } },
    {
      $group: {
        _id: {
          source: { $ifNull: ['$attribution.source', 'unknown'] },
          medium: { $ifNull: ['$attribution.medium', null] },
          campaign: { $ifNull: ['$attribution.campaign', null] },
        },
        visits: { $sum: 1 },
        pageViews: { $sum: '$events.page_view' },
        bounced: { $sum: { $cond: [{ $and: [
          { $eq: ['$events.page_view', 1] },
          { $not: [{ $or: ['engaged', 'catalogue_search', 'filter_change', 'wishlist_add', 'bag_add', 'whatsapp_click', 'sign_in', 'sign_up', 'inquiry_submit'].map(seen) }] },
        ] }, 1, 0] } },
        searchVisits: count('catalogue_search'),
        wishlistVisits: count('wishlist_add'),
        inquiryBagVisits: count('bag_add'),
        whatsappVisits: count('whatsapp_click'),
        signInVisits: count('sign_in'),
        signUpVisits: count('sign_up'),
        inquiryVisits: count('inquiry_submit'),
      },
    },
    { $sort: { visits: -1, _id: 1 } },
  ]);
  const buyerProfiles = await BuyerAnalytics.aggregate([
    { $match: { ...active, recordedAt: dates, buyerProfile: { $exists: true } } },
    { $group: {
      _id: {
        businessType: { $ifNull: ['$buyerProfile.businessType', null] },
        state: { $ifNull: ['$buyerProfile.state', null] },
        city: { $ifNull: ['$buyerProfile.city', null] },
        budgetRange: { $ifNull: ['$buyerProfile.budgetRange', null] },
        interestedCategories: { $ifNull: ['$buyerProfile.interestedCategories', null] },
      },
      buyers: { $sum: 1 },
    } },
    { $sort: { buyers: -1 } },
  ]);
  const signupSources = await BuyerAnalytics.aggregate([
    { $match: { ...active, recordedAt: dates, signupAttribution: { $exists: true } } },
    { $group: {
      _id: { source: '$signupAttribution.source', medium: '$signupAttribution.medium', campaign: '$signupAttribution.campaign' },
      signups: { $sum: 1 },
    } },
    { $sort: { signups: -1, '_id.source': 1 } },
  ]);
  return {
    ...range,
    sources: rows.map(({ _id, ...metrics }) => ({ ..._id, ...metrics, bounceRate: metrics.bounced / metrics.visits })),
    signupSources: signupSources.map(({ _id, signups }) => ({ ..._id, signups })),
    buyerProfiles: buyerProfiles.map(({ _id: { budgetRange, interestedCategories, ...base }, buyers }) => ({
      ...base,
      ...(budgetRange ? { budgetRange } : {}),
      ...(Array.isArray(interestedCategories) && interestedCategories.length ? { interestedCategories } : {}),
      buyers,
    })),
  };
}
