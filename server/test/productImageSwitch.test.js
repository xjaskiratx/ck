import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planImageSwitch, localThumbPath } from '../services/productImageSwitch.js';

const OLD = (pid, hash) => `https://catelog.chamanknit.in/uploads/products/${pid}/${hash}_lg.webp`;
const LOCAL = (pid, hash) => `/product_images/${pid}_${hash}.webp`;

test('product photo switch: only exact, complete matches are planned', () => {
  const seed = [
    { id: 'ck-1', img: LOCAL(1, 'aa'), images: [LOCAL(1, 'aa'), LOCAL(1, 'bb')] },
    { id: 'ck-2', img: LOCAL(2, 'cc'), images: [LOCAL(2, 'cc')] },
    { id: 'ck-3', img: LOCAL(3, 'dd'), images: [LOCAL(3, 'dd')] },
    { id: 'ck-4', img: LOCAL(4, 'ee'), images: [LOCAL(4, 'ee')] },
    { id: 'ck-5', img: LOCAL(5, 'ff'), images: [LOCAL(5, 'ff')] },
    { id: 'ck-6', img: LOCAL(6, '11'), images: [LOCAL(6, '11')] },
  ];
  const db = [
    { id: 'ck-1', img: OLD(1, 'aa'), images: [OLD(1, 'aa'), OLD(1, 'bb')] }, // switch
    { id: 'ck-2', img: LOCAL(2, 'cc'), images: [LOCAL(2, 'cc')] }, // already local
    { id: 'ck-3', img: 'https://example.com/new.jpg', images: ['https://example.com/new.jpg'] }, // staff edit
    { id: 'ck-4', img: OLD(4, '99'), images: [OLD(4, '99')] }, // different photo hash
    { id: 'ck-5', img: OLD(5, 'ff'), images: [OLD(5, 'ff')] }, // thumbnail missing
    { id: 'ck-6', img: OLD(6, '11'), images: [OLD(6, '11'), OLD(6, '22')] }, // photo added by staff
    { id: 'ck-new', img: OLD(9, '00'), images: [OLD(9, '00')] }, // not in products.json
  ];
  const files = new Set(seed.flatMap((p) => p.images.flatMap((x) => [x, localThumbPath(x)])));
  files.delete(localThumbPath(LOCAL(5, 'ff')));
  const { changes, skipped, alreadyLocal } = planImageSwitch(db, seed, (p) => files.has(p));

  assert.deepEqual(changes.map((c) => c.id), ['ck-1']);
  assert.deepEqual(changes[0].to, { img: LOCAL(1, 'aa'), images: [LOCAL(1, 'aa'), LOCAL(1, 'bb')] });
  assert.deepEqual(changes[0].from.img, OLD(1, 'aa'));
  assert.equal(alreadyLocal, 1);
  const skippedIds = Object.values(skipped).flat().sort();
  assert.deepEqual(skippedIds, ['ck-3', 'ck-4', 'ck-5', 'ck-6', 'ck-new']);
  assert.equal(localThumbPath(LOCAL(1, 'aa')), '/product_images/thumbs/1_aa.webp');
});
