import Visit from '../models/Visit.js';
import BuyerAnalytics from '../models/BuyerAnalytics.js';
import { User } from '../models/Account.js';
import Inquiry from '../models/Inquiry.js';
import Meeting from '../models/Meeting.js';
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
  // Staff/admin-only buyer leads: join buyers created in the date window with their
  // BuyerAnalytics (profile + signup source) and inquiry/meeting counts.
  const buyers = await User.find({
    role: 'buyer',
    createdAt: dates,
    $or: [{ demoExpiresAt: { $exists: false } }, { demoExpiresAt: { $gt: now } }],
  })
    .select('_id name phone createdAt lastLoginAt otpVerified')
    .sort({ createdAt: -1, _id: -1 })
    .limit(2000)
    .lean();

  const buyerIds = buyers.map((b) => b._id);
  const [analyticsRows, inquiryAgg, meetingAgg] = buyerIds.length
    ? await Promise.all([
        BuyerAnalytics.find({ _id: { $in: buyerIds } })
          .select('buyerProfile signupAttribution')
          .lean(),
        Inquiry.aggregate([
          { $match: { user: { $in: buyerIds } } },
          { $group: { _id: '$user', count: { $sum: 1 } } },
        ]),
        Meeting.aggregate([
          { $match: { user: { $in: buyerIds } } },
          { $group: { _id: '$user', count: { $sum: 1 } } },
        ]),
      ])
    : [[], [], []];

  const analyticsById = new Map(analyticsRows.map((row) => [String(row._id), row]));
  const inquiriesById = new Map(inquiryAgg.map((row) => [String(row._id), row.count]));
  const meetingsById = new Map(meetingAgg.map((row) => [String(row._id), row.count]));

  const buyerLeads = buyers.map((buyer) => {
    const id = String(buyer._id);
    const analytics = analyticsById.get(id);
    const profile = analytics?.buyerProfile;
    const attr = analytics?.signupAttribution;
    const cats = Array.isArray(profile?.interestedCategories) ? profile.interestedCategories : [];
    return {
      id,
      name: buyer.name,
      phone: buyer.phone,
      signedUpAt: buyer.createdAt ? buyer.createdAt.toISOString() : null,
      lastLoginAt: buyer.lastLoginAt ? buyer.lastLoginAt.toISOString() : null,
      otpVerified: buyer.otpVerified !== false,
      source: attr?.source || null,
      medium: attr?.medium || null,
      campaign: attr?.campaign || null,
      businessType: profile?.businessType || null,
      budgetRange: profile?.budgetRange || null,
      interestedCategories: cats,
      state: profile?.state || null,
      city: profile?.city || null,
      inquiries: inquiriesById.get(id) || 0,
      meetings: meetingsById.get(id) || 0,
    };
  });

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
    buyerLeads,
  };
}
