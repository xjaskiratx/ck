import assert from 'node:assert/strict';
import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { connectDB } from '../config/db.js';
import Product from '../models/Product.js';
import Inquiry from '../models/Inquiry.js';
import Visit from '../models/Visit.js';
import BuyerAnalytics from '../models/BuyerAnalytics.js';
import { analyticsExpiry } from '../services/analyticsWindow.js';
import { Session, User } from '../models/Account.js';

test('seeded catalogue, OTP sessions, saved items and inquiries', async (t) => {
  const uri = process.env.CK_TEST_MONGO_URI;
  if (!uri) {
    t.skip('Set CK_TEST_MONGO_URI to an isolated, seeded MongoDB database.');
    return;
  }
  process.env.MONGO_URI = uri;
  process.env.OTP_ALLOW_TEST_CODE = 'true';
  process.env.OTP_SECRET = 'local-integration-test-secret-not-for-deployment';
  t.after(() => mongoose.disconnect());
  await connectDB();
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const request = (path, method = 'GET', body, cookie, headers = {}) => fetch(base + path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  assert.equal((await request('/health')).status, 200);
  for (const path of ['/products', '/products/facets', '/products/suggestions?q=oak', '/products/resolve?path=/brand/men/style', '/products/ck-1254']) {
    const response = await request(path);
    assert.equal(response.status, 401, path);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
  const preview = await request('/products?collection=homepage&limit=1');
  assert.equal(preview.status, 200);
  const [card] = await preview.json();
  assert.ok(card.title && card.url);
  assert.equal(card.rate, undefined);
  assert.equal(card.desc, undefined);

  const catalogueReader = await User.create({ phone: 'catalogue-test:' + randomUUID(), name: 'Catalogue QA', verifiedAt: new Date() });
  const catalogueToken = randomBytes(32).toString('hex');
  const catalogueSession = await Session.create({
    user: catalogueReader._id,
    tokenHash: createHash('sha256').update(catalogueToken).digest('hex'),
    expiresAt: new Date(Date.now() + 60_000),
  });
  t.after(async () => {
    if (mongoose.connection.readyState === 1) {
      await Session.deleteOne({ _id: catalogueSession._id });
      await User.deleteOne({ _id: catalogueReader._id });
    }
  });
  const catalogueRequest = (path) => request(path, 'GET', undefined, 'ck_session=' + catalogueToken);

  const list = await catalogueRequest('/products?category=men&limit=2');
  assert.equal(list.status, 200);
  const products = await list.json();
  assert.equal(products.length, 2);
  assert.ok(products.every(({ category }) => category === 'men'));
  const id = products[0].id;
  assert.equal((await (await catalogueRequest(`/products/${id}`)).json()).id, id);
  const suggestions = await (await catalogueRequest('/products/suggestions?q=Oak%20Berry')).json();
  assert.ok(suggestions.products.length > 0 && suggestions.products.length <= 6);
  assert.ok(suggestions.brands.includes('OAK BERRY'));
  const canonical = await (await catalogueRequest(`/products/resolve?${new URLSearchParams({ path: products[0].url })}`)).json();
  assert.equal(canonical.id, id);
  assert.equal((await catalogueRequest('/products/resolve?path=%2Fmissing%2Fmen%2Funknown')).status, 404);
  const facets = await (await catalogueRequest('/products/facets')).json();
  assert.deepEqual(facets.category, ['kids', 'men', 'women']);
  const subcategory = facets.subcategories.men.find((label) => label === 'Men Sweater');
  assert.equal(subcategory, 'Men Sweater');
  assert.ok(facets.weather.includes('Winter'));
  const filters = new URLSearchParams({ category: 'men', subcategory, weather: 'Winter', limit: '2' });
  const firstPage = await catalogueRequest(`/products?${filters}`);
  assert.ok(Number(firstPage.headers.get('x-total-count')) > 2);
  const firstItems = await firstPage.json();
  const secondItems = await (await catalogueRequest(`/products?${filters}&page=2`)).json();
  assert.equal(firstItems.length, 2);
  assert.equal(secondItems.length, 2);
  assert.ok(secondItems.every((item) => !firstItems.some(({ id }) => id === item.id)));
  const changed = firstItems[0];
  try {
    await Product.updateOne({ id: changed.id }, { rate: '98765' });
    const refreshed = await (await catalogueRequest(`/products?${filters}`)).json();
    assert.equal(refreshed.find(({ id }) => id === changed.id).rate, '98765');
    assert.equal((await (await catalogueRequest(`/products/${changed.id}`)).json()).rate, '98765');
  } finally {
    await Product.updateOne({ id: changed.id }, { rate: changed.rate });
  }
  assert.equal((await catalogueRequest('/products?limit=101')).status, 400);
  assert.deepEqual(await (await catalogueRequest('/products?q=%5B.%2A')).json(), []);
  assert.equal((await request('/wishlist')).status, 401);

  await t.test('production demo OTP is restricted to an isolated Guest session', async () => {
    const env = Object.fromEntries(['NODE_ENV', 'OTP_ALLOW_LIVE_DEMO', 'OTP_WEBHOOK_URL'].map((key) => [key, process.env[key]]));
    process.env.NODE_ENV = 'production';
    process.env.OTP_ALLOW_LIVE_DEMO = 'true';
    delete process.env.OTP_WEBHOOK_URL;
    try {
      const phone = '0000000000';
      const payload = { phone, role: 'guest' };
      assert.equal((await request('/auth/otp/request', 'POST', { phone, role: 'staff' })).status, 403);
      const normal = await request('/auth/otp/request', 'POST', { phone: '9999999999', role: 'guest' });
      assert.equal(normal.status, 503);
      assert.equal((await normal.json()).testCode, undefined);

      async function demoSession() {
        const challenge = await request('/auth/otp/request', 'POST', payload);
        assert.equal(challenge.status, 202);
        const cookie = challenge.headers.get('set-cookie').split(';')[0];
        const { testCode } = await challenge.json();
        const attempt = { ...payload, code: testCode, name: 'Test Buyer' };
        assert.equal((await request('/auth/otp/verify', 'POST', attempt)).status, 400);
        const result = await request('/auth/otp/verify', 'POST', attempt, cookie);
        assert.equal(result.status, 200);
        assert.equal((await result.json()).user.demo, true);
        assert.equal((await request('/auth/otp/verify', 'POST', attempt, cookie)).status, 400);
        return result.headers.getSetCookie().find((header) => header.startsWith('ck_session=')).split(';')[0];
      }

      const first = await demoSession();
      const second = await demoSession();
      assert.equal((await request(`/wishlist/${id}`, 'PUT', undefined, first)).status, 204);
      assert.deepEqual(await (await request('/wishlist', 'GET', undefined, second)).json(), []);
      assert.equal((await request('/inquiries', 'POST', {}, first)).status, 403);
      assert.equal((await request('/staff/inquiries', 'GET', undefined, first)).status, 403);
    } finally {
      for (const [key, value] of Object.entries(env)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });

  async function signIn(phone, role = 'buyer') {
    const challenge = await request('/auth/otp/request', 'POST', { phone });
    assert.equal(challenge.status, 202);
    const { testCode } = await challenge.json();
    const attempt = { phone, code: testCode, name: 'Test Buyer' };
    if (role !== 'buyer') {
      assert.equal((await request('/auth/otp/verify', 'POST', { ...attempt, role: 'guest' })).status, 403);
    }
    assert.equal((await request('/auth/otp/verify', 'POST', { ...attempt, code: testCode === '000000' ? '111111' : '000000' })).status, 400);
    const verified = await request('/auth/otp/verify', 'POST', attempt);
    assert.equal(verified.status, 200);
    assert.equal((await verified.json()).user.role, role);
    assert.equal((await request('/auth/otp/verify', 'POST', attempt)).status, 400);
    const header = verified.headers.get('set-cookie');
    assert.match(header, /HttpOnly/i);
    return header.split(';')[0];
  }

  const phone = `9${String(Date.now()).slice(-9)}`;
  assert.equal((await request('/auth/otp/request', 'POST', { phone, role: 'admin' })).status, 403);
  const cookie = await signIn(phone);
  const other = await signIn(`8${phone.slice(1)}`);
  const demographics = { businessType: 'retailer', city: `Test city ${randomUUID()}`, state: 'Punjab' };
  const oldReportDate = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000);
  const oldReportDay = new Date(oldReportDate.getTime() + 330 * 60 * 1000).toISOString().slice(0, 10);
  const oldReportSource = `report-test-${randomUUID()}`;
  await t.test('first-touch analytics and buyer profiles remain scoped', async () => {
    const visitId = randomUUID();
    const event = { visitId, event: 'page_view', page: 'catalogue', attribution: { source: 'Search', campaign: 'Winter', referrer: 'search.example' } };
    assert.equal((await request('/analytics/events', 'POST', { ...event, event: 'sign_up' })).status, 400);
    const pageViews = await Promise.all([request('/analytics/events', 'POST', event), request('/analytics/events', 'POST', event)]);
    assert.deepEqual(pageViews.map(({ status }) => status), [204, 204]);
    const mobile = `9${randomInt(0, 1_000_000_000).toString().padStart(9, '0')}`;
    const challenge = await request('/auth/otp/request', 'POST', { phone: mobile });
    const { testCode } = await challenge.json();
    const signedIn = await request('/auth/otp/verify', 'POST', {
      phone: mobile, name: 'Test Analytics Buyer', code: testCode, visitId,
      signupAttribution: { source: 'Newsletter', campaign: 'Winter', email: 'skip@example.com' },
    });
    assert.equal(signedIn.status, 200);
    const { user } = await signedIn.json();
    const session = signedIn.headers.get('set-cookie').split(';')[0];
    assert.equal(user.signupAttribution, undefined);
    const stored = await BuyerAnalytics.findById(user.id).lean();
    assert.equal(stored.signupAttribution.source, 'newsletter');
    assert.equal(stored.signupAttribution.email, undefined);
    assert.equal(stored.expiresAt.getTime(), analyticsExpiry(stored.recordedAt).getTime());
    assert.equal((await User.collection.findOne({ _id: stored._id })).signupAttribution, undefined);
    const visit = await Visit.findById(visitId).lean();
    assert.equal(visit.events.page_view, 2);
    assert.equal(visit.events.sign_up, 1);
    assert.equal(visit.attribution.source, 'search');

    await BuyerAnalytics.updateOne({ _id: user.id }, { $set: { buyerProfile: demographics } }, { runValidators: true });
    assert.equal((await (await request('/auth/session', 'GET', undefined, session)).json()).user.buyerProfile, undefined);
    assert.equal((await request('/auth/buyer-profile', 'PATCH', demographics, session)).status, 404);
    assert.equal((await request('/analytics/reports', 'GET', undefined, session)).status, 403);
  });
  assert.equal((await request(`/wishlist/${id}`, 'PUT', undefined, cookie)).status, 204);
  assert.equal((await request(`/wishlist/${id}`, 'PUT', undefined, cookie)).status, 204);
  assert.deepEqual(await (await request('/wishlist', 'GET', undefined, cookie)).json(), [{ productId: id }]);
  assert.deepEqual(await (await request('/wishlist', 'GET', undefined, other)).json(), []);
  assert.equal((await request(`/cart/${id}`, 'PUT', { quantity: 3 }, cookie)).status, 204);
  assert.equal((await request(`/cart/${id}`, 'PUT', { quantity: 2, merge: true }, cookie)).status, 204);
  assert.deepEqual(await (await request('/cart', 'GET', undefined, cookie)).json(), [{ productId: id, quantity: 3 }]);
  assert.equal((await request(`/cart/${id}`, 'PUT', { quantity: 5, merge: true }, cookie)).status, 204);
  assert.equal((await request(`/cart/${id}`, 'PUT', { quantity: 5, merge: true }, cookie)).status, 204);
  const [savedProduct] = await (await request('/cart?include=product', 'GET', undefined, cookie)).json();
  assert.equal(savedProduct.quantity, 5);
  assert.equal(savedProduct.title, products[0].title);
  const mismatched = await fetch(`${base}/wishlist/${id}`, {
    method: 'DELETE',
    headers: { Cookie: cookie, 'X-Account-Id': 'different-buyer' },
  });
  assert.equal(mismatched.status, 409);

  const order = {
    buyer: { name: 'Test Buyer', company: 'Example Store', email: 'buyer@example.com' },
    items: [{ id, quantity: 3, title: 'Untrusted title' }],
  };
  const key = { 'Idempotency-Key': randomUUID() };
  const submissions = await Promise.all([
    request('/inquiries', 'POST', order, cookie, key),
    request('/inquiries', 'POST', order, cookie, key),
  ]);
  assert.deepEqual(submissions.map(({ status }) => status).sort(), [200, 201]);
  const [first, replay] = await Promise.all(submissions.map((response) => response.json()));
  assert.deepEqual(first, replay);
  const { inquiryId, reference } = first;
  assert.match(reference, /^RFQ-[A-F0-9]{24}$/);
  assert.equal((await request('/inquiries', 'POST', { ...order, items: [{ id, quantity: 4 }] }, cookie, key)).status, 409);
  const history = await (await request('/inquiries', 'GET', undefined, cookie)).json();
  assert.equal(history.length, 1);
  assert.equal(history[0]._id, inquiryId);
  assert.equal(history[0].reference, reference);
  assert.equal(history[0].submissionKey, undefined);
  assert.equal(history[0].items[0].title, products[0].title);
  const { user: buyerProfile } = await (await request('/auth/session', 'GET', undefined, cookie)).json();
  const impersonate = { 'X-Account-Id': buyerProfile.id };
  const otherHistory = `/inquiries?user=${buyerProfile.id}&before=${inquiryId}&q=${reference}`;
  assert.deepEqual(await (await request(otherHistory, 'GET', undefined, other)).json(), []);
  assert.equal((await request(otherHistory, 'GET', undefined, other, impersonate)).status, 409);
  assert.deepEqual(await (await request(`/wishlist?user=${buyerProfile.id}`, 'GET', undefined, other)).json(), []);
  assert.deepEqual(await (await request(`/cart?user=${buyerProfile.id}`, 'GET', undefined, other)).json(), []);
  assert.equal((await request(`/cart/${id}?user=${buyerProfile.id}`, 'DELETE', undefined, other, impersonate)).status, 409);
  assert.equal((await request(`/wishlist/${id}?user=${buyerProfile.id}`, 'DELETE', undefined, other)).status, 204);
  assert.equal((await request(`/cart/${id}?user=${buyerProfile.id}`, 'DELETE', undefined, other)).status, 204);
  assert.deepEqual(await (await request('/wishlist', 'GET', undefined, cookie)).json(), [{ productId: id }]);
  assert.deepEqual(await (await request('/cart', 'GET', undefined, cookie)).json(), [{ productId: id, quantity: 5 }]);
  assert.equal((await request(`/inquiries/${inquiryId}`, 'GET', undefined, other)).status, 404);
  assert.equal((await request(`/inquiries/${inquiryId}`, 'PATCH', { status: 'reviewed' }, other)).status, 404);
  const otherOrder = { ...order, user: buyerProfile.id, buyer: { ...order.buyer, company: 'Other buyer sample' } };
  const otherReceipt = await request('/inquiries', 'POST', otherOrder, other, key);
  assert.equal(otherReceipt.status, 201);
  const ownInquiry = await otherReceipt.json();
  assert.notEqual(ownInquiry.inquiryId, inquiryId);
  assert.deepEqual((await (await request('/inquiries', 'GET', undefined, other)).json()).map(({ _id }) => _id), [ownInquiry.inquiryId]);
  const another = await request('/inquiries', 'POST', order, cookie, { 'Idempotency-Key': randomUUID() });
  assert.equal(another.status, 201);
  const newest = await another.json();
  const older = await (await request(`/inquiries?limit=1&before=${newest.inquiryId}`, 'GET', undefined, cookie)).json();
  assert.equal(older[0].reference, reference);
  const queuePath = '/staff/inquiries';
  const reportsPath = '/analytics/reports';
  const staffInquiry = `${queuePath}/${newest.inquiryId}`;
  assert.equal((await request(queuePath)).status, 401);
  assert.equal((await request(reportsPath)).status, 401);
  assert.equal((await request(reportsPath, 'GET', undefined, cookie, { 'X-Role': 'staff' })).status, 403);
  assert.equal((await request(queuePath, 'GET', undefined, cookie)).status, 403);
  assert.equal((await request(staffInquiry, 'PATCH', { revision: 0, status: 'reviewed' }, cookie)).status, 403);
  await User.updateOne({ phone: `+918${phone.slice(1)}` }, { role: 'staff' });
  assert.equal((await request('/auth/otp/request', 'POST', { phone: `8${phone.slice(1)}`, role: 'vendor' })).status, 403);
  const staff = await signIn(`8${phone.slice(1)}`, 'staff');
  const reportResponse = await request(reportsPath, 'GET', undefined, staff);
  assert.equal(reportResponse.status, 200);
  assert.equal(reportResponse.headers.get('cache-control'), 'private, no-store');
  const { days, sources, signupSources, buyerProfiles, buyerLeads } = await reportResponse.json();
  assert.equal(days, 30);
  assert.ok(Array.isArray(sources));
  assert.ok(Array.isArray(signupSources));
  assert.ok(Array.isArray(buyerLeads));
  assert.deepEqual(buyerProfiles.find(({ city }) => city === demographics.city), { ...demographics, buyers: 1 });
  const lead = buyerLeads.find((item) => item.id === buyerProfile.id);
  assert.ok(lead);
  assert.equal(lead.phone, `+91${phone}`);
  assert.equal(lead.businessType, demographics.businessType);
  assert.equal(lead.budgetRange, demographics.budgetRange);
  assert.equal(lead.city, demographics.city);
  assert.equal(lead.state, demographics.state);
  assert.equal(lead.inquiries, 2);
  assert.equal(lead.passwordHash, undefined);
  await Visit.create({
    _id: randomUUID(), startedAt: oldReportDate, expiresAt: analyticsExpiry(oldReportDate),
    attribution: { source: oldReportSource }, events: { page_view: 1 },
  });
  const datedReport = await request(`${reportsPath}?from=${oldReportDay}&to=${oldReportDay}`, 'GET', undefined, staff);
  assert.equal(datedReport.status, 200);
  const dated = await datedReport.json();
  assert.equal(dated.days, 1);
  assert.equal(dated.from, oldReportDay);
  assert.ok(dated.sources.some(({ source, visits }) => source === oldReportSource && visits === 1));
  assert.ok(!dated.buyerProfiles.some(({ city }) => city === demographics.city));
  assert.equal((await request(`${reportsPath}?from=2000-01-01`, 'GET', undefined, staff)).status, 400);
  assert.equal((await request(`${reportsPath}?from=2026-02-30`, 'GET', undefined, staff)).status, 400);
  assert.equal((await request(reportsPath, 'GET', undefined, staff, impersonate)).status, 409);
  const queue = await (await request(`${queuePath}?status=pending`, 'GET', undefined, other)).json();
  assert.deepEqual(queue.items.map(({ _id }) => _id), [ownInquiry.inquiryId]);
  const exact = await (await request(`${queuePath}?q=${newest.reference}`, 'GET', undefined, other)).json();
  assert.deepEqual(exact.items, []);
  const istDay = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
  const ownOnDate = await (await request(`${queuePath}?q=${ownInquiry.reference}&from=${istDay}&to=${istDay}`, 'GET', undefined, other)).json();
  assert.equal(ownOnDate.items[0]._id, ownInquiry.inquiryId);
  const foreignOnDate = await (await request(`${queuePath}?q=${newest.reference}&from=${istDay}&to=${istDay}&user=${buyerProfile.id}`, 'GET', undefined, other)).json();
  assert.deepEqual(foreignOnDate.items, []);
  const olderDates = await (await request(`${queuePath}?q=${ownInquiry.reference}&to=2000-01-01`, 'GET', undefined, other)).json();
  assert.deepEqual(olderDates.items, []);
  assert.equal((await request(`${queuePath}?from=2026-02-30`, 'GET', undefined, other)).status, 400);
  assert.equal((await request(`${queuePath}?from=2026-03-02&to=2026-03-01`, 'GET', undefined, other)).status, 400);
  const companySearch = await (await request(`${queuePath}?q=Example%20Store`, 'GET', undefined, other)).json();
  assert.deepEqual(companySearch.items, []);
  const cursorScope = await (await request(`${queuePath}?before=${newest.inquiryId}`, 'GET', undefined, other)).json();
  assert.deepEqual(cursorScope.items.map(({ _id }) => _id), [ownInquiry.inquiryId]);
  assert.equal((await request(`${queuePath}?q=${reference}`, 'GET', undefined, other, impersonate)).status, 409);
  assert.equal((await request(`${queuePath}?q=Example`, 'GET', undefined, cookie)).status, 403);
  assert.equal((await request(staffInquiry, 'PATCH', { revision: 0, status: 'reviewed' }, other)).status, 403);
  assert.equal((await request('/wishlist', 'GET', undefined, other)).status, 403);
  assert.equal((await request('/inquiries', 'POST', order, other)).status, 403);
  assert.equal((await request('/inquiries', 'POST', order)).status, 401);
  const adminPhone = `7${phone.slice(1)}`;
  await User.create({ phone: `+91${adminPhone}`, role: 'admin', name: 'QA Admin', verifiedAt: new Date() });
  const admin = await signIn(adminPhone, 'admin');
  assert.equal((await request(reportsPath, 'GET', undefined, admin)).status, 200);
  const adminSearch = await (await request(`${queuePath}?q=${newest.reference}`, 'GET', undefined, admin)).json();
  assert.deepEqual(adminSearch.items.map(({ _id }) => _id), [newest.inquiryId]);
  assert.equal((await request(staffInquiry, 'PATCH', { revision: 0, status: 'quoted' }, admin)).status, 409);
  const reviews = await Promise.all([
    request(staffInquiry, 'PATCH', { revision: 0, status: 'reviewed' }, admin),
    request(staffInquiry, 'PATCH', { revision: 0, status: 'reviewed' }, admin),
  ]);
  assert.deepEqual(reviews.map(({ status }) => status).sort(), [200, 409]);
  const quote = { totalPaise: 145050, terms: 'Includes sample pack' };
  assert.equal((await request(staffInquiry, 'PATCH', { revision: 1, status: 'quoted', quote }, admin)).status, 200);
  const quoted = (await (await request('/inquiries', 'GET', undefined, cookie)).json())[0];
  assert.equal(quoted.status, 'quoted');
  assert.equal(quoted.quote.totalPaise, quote.totalPaise);
  assert.equal(quoted.quote.terms, quote.terms);
  assert.equal(quoted.staffUpdates, undefined);
  assert.equal((await request(staffInquiry, 'PATCH', { revision: 2, status: 'samples_dispatched' }, admin)).status, 200);
  const audited = await Inquiry.findById(newest.inquiryId).select('+staffUpdates').lean();
  assert.deepEqual(audited.staffUpdates.map(({ status }) => status), ['reviewed', 'quoted', 'samples_dispatched']);
  await User.updateOne({ phone: `+918${phone.slice(1)}` }, { role: 'buyer' });
  assert.equal((await request(queuePath, 'GET', undefined, other)).status, 403);
  assert.equal((await request(reportsPath, 'GET', undefined, staff)).status, 403);

  const management = '/manage/catalogue';
  const vendorPhone = `6${phone.slice(1)}`;
  await User.create({ phone: `+91${vendorPhone}`, role: 'vendor', name: 'QA Vendor', verifiedAt: new Date() });
  const vendor = await signIn(vendorPhone, 'vendor');
  assert.equal((await request(reportsPath, 'GET', undefined, vendor)).status, 403);
  assert.equal((await request(`${management}/brands`, 'GET', undefined, vendor)).status, 403);
  const create = async (path, data, session = admin) => {
    const response = await request(`${management}${path}`, 'POST', data, session);
    assert.equal(response.status, 201, await response.clone().text());
    return response.json();
  };
  const ownVendor = await create('/vendors', { name: `QA Vendor ${phone}` });
  const otherVendor = await create('/vendors', { name: `Other Vendor ${phone}` });
  assert.equal((await request(`${management}/vendors/${ownVendor._id}/account`, 'PUT', { phone: `+91${vendorPhone}` }, admin)).status, 200);
  const ownBrand = await create('/brands', { name: `Vendor brand A ${phone}`, vendorId: otherVendor._id }, vendor);
  const ownBrand2 = await create('/brands', { name: `Vendor brand B ${phone}` }, vendor);
  const otherBrand = await create('/brands', { name: `Other brand ${phone}`, vendorId: otherVendor._id });
  assert.equal(ownBrand.vendorId, ownVendor._id);
  const ownCategory = await create('/categories', { brandId: ownBrand._id, audience: 'men', name: 'Outerwear' }, vendor);
  const child = await create('/categories', { brandId: ownBrand._id, audience: 'men', name: 'Wool coats', parentId: ownCategory._id }, vendor);
  assert.equal(child.parentId, ownCategory._id);
  const otherCategory = await create('/categories', { brandId: otherBrand._id, audience: 'men', name: 'Outerwear' });
  assert.equal((await request(`${management}/categories`, 'POST', {
    brandId: ownBrand2._id, audience: 'men', name: 'Wrong parent', parentId: ownCategory._id,
  }, vendor)).status, 404);
  assert.equal((await request(`${management}/brands/${otherBrand._id}`, 'PATCH', { description: 'Forbidden' }, vendor)).status, 404);
  assert.equal((await request(`${management}/categories/${otherCategory._id}`, 'PATCH', { description: 'Forbidden' }, vendor)).status, 404);
  const foreignCategories = await (await request(`${management}/categories?brandId=${otherBrand._id}&vendorId=${otherVendor._id}`, 'GET', undefined, vendor)).json();
  assert.deepEqual(foreignCategories.items, []);
  const ownProduct = await create('/products', { title: 'Vendor coat', rate: '1200', categoryId: child._id }, vendor);
  const otherProduct = await create('/products', { title: 'Other coat', categoryId: otherCategory._id });
  assert.equal((await request(`${management}/products/${otherProduct.id}`, 'PATCH', { title: 'Forbidden' }, vendor)).status, 404);
  const patched = await request(`${management}/products/${ownProduct.id}`, 'PATCH', { rate: '1500', hotDealRank: 1 }, vendor);
  assert.equal(patched.status, 200);
  assert.equal((await patched.json()).hotDealRank, undefined);
  assert.equal((await request(`${management}/products/${ownProduct.id}`, 'PATCH', { categoryId: otherCategory._id }, vendor)).status, 404);
  assert.equal((await request(`${management}/products/${id}`, 'PATCH', { rate: products[0].rate }, admin)).status, 200);
  assert.equal((await request(queuePath, 'GET', undefined, vendor)).status, 403);
  assert.equal((await request(otherHistory, 'GET', undefined, vendor)).status, 403);
  const foreignProducts = await (await request(`${management}/products?q=${otherProduct.id}&categoryId=${otherCategory._id}&vendorId=${otherVendor._id}`, 'GET', undefined, vendor)).json();
  assert.deepEqual(foreignProducts.items, []);
  const vendorProducts = await (await request(`${management}/products`, 'GET', undefined, vendor)).json();
  assert.deepEqual(vendorProducts.items.map((item) => item.id), [ownProduct.id]);
  const publicProduct = await (await catalogueRequest(`/products/${ownProduct.id}`)).json();
  assert.equal(publicProduct.rate, '1500');
  assert.equal(publicProduct.vendorId, undefined);
  assert.equal((await request('/auth/logout', 'POST', undefined, cookie)).status, 204);
  assert.equal((await request('/cart', 'GET', undefined, cookie)).status, 401);
});
