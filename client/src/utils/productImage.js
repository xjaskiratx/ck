// Product photos come in two sizes. Cards and small lists (bag, wishlist, search, chat) use the small copy:
//  - local photos: /product_images/<name>.webp (640px) → /product_images/thumbs/<name>.webp (400px, made by
//    client/scripts/make-product-thumbs.py)
//  - old catalogue: catelog.chamanknit.in …_lg.webp (1086px) → …_th.webp (400px)
// Any other URL (one staff typed in) is used as is.
export function productThumb(src) {
  if (typeof src !== 'string') return src;
  if (/^\/product_images\/[^/]+\.webp$/.test(src)) return src.replace('/product_images/', '/product_images/thumbs/');
  return src.replace(/_lg\.webp$/, '_th.webp');
}

// onError for an <img> showing productThumb(full): try the full photo once, then the placeholder.
export function productImageFallback(full) {
  return (e) => {
    const img = e.currentTarget;
    if (full && img.getAttribute('src') !== full) {
      img.src = full;
      return;
    }
    img.onerror = null;
    img.src = '/men1.webp';
  };
}
