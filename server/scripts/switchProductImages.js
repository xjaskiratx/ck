// Point product photos at the local copies in client/dist/product_images instead of catelog.chamanknit.in.
// Only `img` and `images` change; prices, ranks and staff edits stay as they are (unlike scripts/seedCatalogue.js,
// which overwrites every field from products.json and must not be used on the live database for this).
//
//   node scripts/switchProductImages.js --dist ../client/dist                 # dry run: report only
//   node scripts/switchProductImages.js --dist ../client/dist --apply --backup-dir /srv/chamanknit/backups
//   node scripts/switchProductImages.js --rollback /srv/chamanknit/backups/product-images-before-<time>.json
//
// --apply first writes the old values to a backup file, then updates each product only if its photo
// is still the one that was planned (so an edit made meanwhile is not overwritten).
// --rollback puts the old URLs back, again only where the photo is still the local one this script set.
import 'dotenv/config';
import { existsSync } from 'node:fs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { connectDB } from '../config/db.js';
import { planImageSwitch } from '../services/productImageSwitch.js';

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };

async function rollback(file) {
  const backup = JSON.parse(await readFile(file, 'utf8'));
  const result = await Product.bulkWrite(backup.changes.map((c) => ({
    updateOne: { filter: { id: c.id, img: c.to.img }, update: { $set: { img: c.from.img, images: c.from.images } } },
  })));
  console.log(`Rollback from ${file}: ${result.modifiedCount} of ${backup.changes.length} products put back.`);
}

async function switchImages() {
  const dist = option('--dist');
  if (!dist) throw new Error('Pass --dist <path to the built client, e.g. ../client/dist> so the files can be checked.');
  const distDir = resolve(dist);
  const fileExists = (localPath) => existsSync(join(distDir, ...localPath.split('/').filter(Boolean)));

  const seed = JSON.parse(await readFile(new URL('../data/products.json', import.meta.url), 'utf8'));
  const inDb = await Product.find({}, { _id: 0, id: 1, img: 1, images: 1 }).lean();
  const { changes, skipped, alreadyLocal } = planImageSwitch(inDb, seed, fileExists);

  console.log(`Products in the database: ${inDb.length}`);
  console.log(`  to switch to local photos: ${changes.length}`);
  console.log(`  already local: ${alreadyLocal}`);
  for (const [reason, ids] of Object.entries(skipped)) {
    console.log(`  left alone, ${reason}: ${ids.length} (${ids.slice(0, 8).join(', ')}${ids.length > 8 ? ', …' : ''})`);
  }
  if (changes[0]) console.log(`  e.g. ${changes[0].id}: ${changes[0].from.img} -> ${changes[0].to.img}`);

  if (!flag('--apply')) {
    console.log('Dry run: nothing changed. Add --apply (and --backup-dir) to switch.');
    return;
  }
  if (!changes.length) return;
  const backupDir = resolve(option('--backup-dir') || '.');
  await mkdir(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const backupFile = join(backupDir, `product-images-before-${stamp}.json`);
  await writeFile(backupFile, JSON.stringify({ createdAt: new Date().toISOString(), changes }, null, 1));
  console.log(`Backup of the old photo URLs: ${backupFile}`);

  const result = await Product.bulkWrite(changes.map((c) => ({
    updateOne: { filter: { id: c.id, img: c.from.img }, update: { $set: { img: c.to.img, images: c.to.images } } },
  })));
  console.log(`Switched ${result.modifiedCount} of ${changes.length} products to local photos.`);
  console.log(`To undo: node scripts/switchProductImages.js --rollback ${backupFile}`);
}

try {
  await connectDB();
  const rollbackFile = option('--rollback');
  if (rollbackFile) await rollback(rollbackFile);
  else await switchImages();
} finally {
  await mongoose.disconnect();
}
