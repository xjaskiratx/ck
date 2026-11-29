export function slugifyProductText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getProductIdentifier(product) {
  if (!product) return '';
  if (product.id) return String(product.id).trim();
  if (product.productId) return `ck-${String(product.productId).trim()}`;
  return slugifyProductText(product.artNo || product.categoryName || product.title || 'item');
}

export function getProductPath(product) {
  if (!product) return '/';
  if (product.url && typeof product.url === 'string' && product.url.startsWith('/')) {
    return product.url;
  }

  const brand = slugifyProductText(product.brand || 'chaman-knit') || 'chaman-knit';
  const category =
    slugifyProductText(product.category || product.gender || 'collection') || 'collection';
  const art =
    slugifyProductText(product.artNo || product.productId || product.id || 'item') || 'item';

  return `/${brand}/${category}/${art}`;
}

export function getProductUrl(product) {
  const path = getProductPath(product);
  if (typeof window === 'undefined') return path;
  return `${window.location.origin}${path}`;
}

export function getProductIdFromLocation(
  loc = typeof window !== 'undefined' ? window.location : null
) {
  if (!loc) return null;

  const decodeSegment = (segment) => {
    try {
      return decodeURIComponent(segment);
    } catch {
      return segment;
    }
  };

  const rawPath = (loc.pathname || '').replace(/\/+$/, '');
  if (rawPath && rawPath !== '/') {
    const legacyMatch = rawPath.match(/^\/product\/([^/]+)/i);
    if (legacyMatch && legacyMatch[1]) {
      const segment = decodeSegment(legacyMatch[1]);
      const ckMatch = segment.match(/^(ck-\d+)(?:-|$)/i);
      return ckMatch ? ckMatch[1].toLowerCase() : segment;
    }

    const parts = rawPath.split('/').filter(Boolean).map(decodeSegment);
    if (parts.length === 3) {
      return `/${parts.map(slugifyProductText).join('/')}`;
    }
  }

  const params = new URLSearchParams(loc.search || '');
  const queryId = params.get('product');
  return queryId ? queryId.trim() : null;
}

export function findProductByIdentifier(products, identifier) {
  if (!Array.isArray(products) || !identifier) return null;
  const target = String(identifier).trim().toLowerCase();

  // Direct match on /brand/category/artNo path
  if (target.startsWith('/')) {
    const exactUrlMatch = products.find(
      (p) => getProductPath(p).toLowerCase() === target
    );
    if (exactUrlMatch) return exactUrlMatch;

    const parts = target.split('/').filter(Boolean);
    if (parts.length === 3) {
      const [brandSlug, catSlug, artSegment] = parts;
      const ckSuffix = artSegment.match(/-(ck-\d+)$/i);
      if (ckSuffix) {
        const ckId = ckSuffix[1].toLowerCase();
        const byCk = products.find((p) => String(p?.id || '').toLowerCase() === ckId);
        if (byCk) return byCk;
      }

      return (
        products.find((p) => {
          const pBrand = slugifyProductText(p?.brand || 'chaman-knit');
          const pCat = slugifyProductText(p?.category || p?.gender || 'collection');
          const pArt = slugifyProductText(p?.artNo || p?.productId || p?.id || 'item');
          return pBrand === brandSlug && pCat === catSlug && pArt === artSegment;
        }) || null
      );
    }
  }

  return (
    products.find((p) => {
      const id = String(p?.id || '').trim().toLowerCase();
      const pid = String(p?.productId || '').trim().toLowerCase();
      const artNo = String(p?.artNo || '').trim().toLowerCase();
      return (
        id === target ||
        pid === target ||
        (pid && `ck-${pid}` === target) ||
        artNo === target
      );
    }) || null
  );
}
