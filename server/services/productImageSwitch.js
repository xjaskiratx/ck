// Plans the move of product photos from the old catalogue site to the local copies.
//
// Live products point at   https://catelog.chamanknit.in/uploads/products/<productId>/<hash>_lg.webp
// data/products.json has   /product_images/<productId>_<hash>.webp   (served from client/dist)
//
// A product is switched only when every one of its photos maps one-to-one, in the same order, to the
// local file products.json names for it, and that file and its card thumbnail exist. Anything else
// (a photo staff changed or added since seeding, a product that is not in products.json) is left alone
// and reported, so a staff edit is never overwritten.

const OLD_PHOTO = /^https:\/\/catelog\.chamanknit\.in\/uploads\/products\/(\d+)\/([0-9a-f]+)_lg\.webp$/;
const LOCAL_PHOTO = /^\/product_images\/(\d+)_([0-9a-f]+)\.webp$/;

export const localThumbPath = (localPath) => localPath.replace('/product_images/', '/product_images/thumbs/');

const photoList = (product) => {
  const images = Array.isArray(product?.images) && product.images.length ? product.images : [];
  return { img: product?.img || '', images };
};

function samePhoto(oldUrl, localPath) {
  const a = OLD_PHOTO.exec(oldUrl || '');
  const b = LOCAL_PHOTO.exec(localPath || '');
  return Boolean(a && b && a[1] === b[1] && a[2] === b[2]);
}

/**
 * @param {Array<{id:string,img?:string,images?:string[]}>} dbProducts  products as they are in the database
 * @param {Array<{id:string,img:string,images:string[]}>} seedProducts  data/products.json
 * @param {(localPath:string) => boolean} fileExists  true if /product_images/... exists in the built site
 * @returns {{ changes: Array<{id:string, from:{img:string,images:string[]}, to:{img:string,images:string[]}}>, skipped: Record<string,string[]>, alreadyLocal: number }}
 */
export function planImageSwitch(dbProducts, seedProducts, fileExists) {
  const seed = new Map(seedProducts.map((p) => [p.id, p]));
  const changes = [];
  const skipped = {};
  let alreadyLocal = 0;
  const skip = (reason, id) => { (skipped[reason] ||= []).push(id); };

  for (const product of dbProducts) {
    const now = photoList(product);
    const target = seed.get(product.id);
    if (!target) { skip('not in products.json (added after seeding)', product.id); continue; }
    const want = photoList(target);
    if (now.img === want.img && now.images.join('\n') === want.images.join('\n')) { alreadyLocal += 1; continue; }
    if (!now.img || !now.images.length) { skip('no photo in the database', product.id); continue; }
    if (now.images.length !== want.images.length) { skip('photo count differs from products.json', product.id); continue; }
    const imgIndex = now.images.indexOf(now.img);
    if (imgIndex < 0 || want.images[imgIndex] !== want.img) { skip('main photo is not the matching gallery photo', product.id); continue; }
    if (!now.images.every((url, i) => samePhoto(url, want.images[i]))) { skip('photos changed since seeding (staff edit?)', product.id); continue; }
    const missing = want.images.flatMap((p) => [p, localThumbPath(p)]).filter((p) => !fileExists(p));
    if (missing.length) { skip('photo or thumbnail missing from the built site', product.id); continue; }
    changes.push({ id: product.id, from: { img: now.img, images: now.images }, to: { img: want.img, images: want.images } });
  }
  return { changes, skipped, alreadyLocal };
}
