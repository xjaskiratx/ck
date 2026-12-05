import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import express from 'express';
import { createApp } from '../app.js';
import { errorHandler, rateLimit } from '../middleware/http.js';
import dispatch from '../../api/dispatch.mjs';

test('API security headers, origin enforcement, and health cache-control', async (t) => {
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const base = `http://127.0.0.1:${server.address().port}/api`;
  const health = await fetch(`${base}/health`);
  assert.equal(health.status, 503);
  assert.equal(health.headers.get('cache-control'), 'no-store');
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(health.headers.get('x-frame-options'), 'DENY');
  assert.equal(health.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.match(health.headers.get('content-security-policy'), /frame-ancestors 'none'/);

  const badOrigin = await fetch(`${base}/health`, {
    headers: { Origin: 'https://evil.example' },
  });
  assert.equal(badOrigin.status, 403);
});

test('api/dispatch blocks path traversal outside /api/', async (t) => {
  const server = express().use((req, res) => dispatch(req, res)).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const base = `http://127.0.0.1:${server.address().port}`;
  for (const malicious of ['../etc/passwd', '..%2fhealth', '//evil.com/path', 'foo\\bar']) {
    const res = await fetch(`${base}/api/dispatch?ckApiPath=${encodeURIComponent(malicious)}`);
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(res.status === 404 || res.status === 503);
    const body = await res.json();
    assert.equal(typeof body.message, 'string');
  }
});

test('rateLimit blocks bursts above max and sets Retry-After', async (t) => {
  const app = express();
  app.set('trust proxy', 1);
  app.get('/limited', rateLimit(2, 60_000), (req, res) => res.status(204).end());
  app.use(errorHandler);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const url = `http://127.0.0.1:${server.address().port}/limited`;
  assert.equal((await fetch(url)).status, 204);
  assert.equal((await fetch(url)).status, 204);
  const blocked = await fetch(url);
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get('retry-after')) > 0);
});
