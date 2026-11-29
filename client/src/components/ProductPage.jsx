import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useCart } from '../context/CartContext';
import { getFullProducts } from '../data/products';
import { attachHorizontalWheelLock } from '../utils/carouselWheel';
import { getProductUrl } from '../utils/productUrl';
import ProductCard from './ProductCard';

const COLOR_PALETTE = [
  { name: 'Midnight Black', hex: '#111827' },
  { name: 'Navy Blue', hex: '#1e3a8a' },
  { name: 'Burgundy', hex: '#7f1d1d' },
  { name: 'Forest Green', hex: '#14532d' },
  { name: 'Camel', hex: '#92400e' }
];

function formatSentenceCase(str) {
  if (!str) return '';
  const trimmed = String(str).trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

const ALPHA_SCALE = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL'];
const ALPHA_ALIASES = {
  XS: 'XS',
  S: 'S',
  M: 'M',
  L: 'L',
  XL: 'XL',
  XXL: 'XXL',
  '2XL': 'XXL',
  '3XL': '3XL',
  XXXL: '3XL',
  '4XL': '4XL',
  XXXXL: '4XL',
  '5XL': '5XL',
  XXXXXL: '5XL'
};

function normalizeAlphaToken(token) {
  const key = String(token || '').trim().toUpperCase().replace(/[\s.]+/g, '');
  return ALPHA_ALIASES[key] || null;
}

function parseSizes(sizeStr) {
  if (!sizeStr || !String(sizeStr).trim()) return ['S', 'M', 'L', 'XL'];
  const raw = String(sizeStr).trim();

  // Handle alphabetical range like "M to xxl", "M -2XL", "M to 3xl", "M/2xl"
  const alphaRangeMatch = raw.match(/^([A-Za-z0-9.]+)\s*(?:to|-|–|\/)\s*([A-Za-z0-9.]+)$/i);
  if (alphaRangeMatch) {
    const startTok = normalizeAlphaToken(alphaRangeMatch[1]);
    const endTok = normalizeAlphaToken(alphaRangeMatch[2]);
    if (startTok && endTok) {
      const startIdx = ALPHA_SCALE.indexOf(startTok);
      const endIdx = ALPHA_SCALE.indexOf(endTok);
      if (startIdx !== -1 && endIdx !== -1 && startIdx <= endIdx) {
        return ALPHA_SCALE.slice(startIdx, endIdx + 1);
      }
    }
  }

  // Handle explicit alphabetical list like "L-XL-2XL", "M-L-XL", "S-M-L"
  if (/[-–,/]/.test(raw) && raw.toUpperCase() !== 'O/S') {
    const parts = raw.split(/[-–,/]+/).map((s) => s.trim()).filter(Boolean);
    const normalized = parts.map(normalizeAlphaToken);
    if (parts.length > 0 && normalized.every(Boolean)) {
      return normalized;
    }
  }

  // Single alphabetical size token
  const singleAlpha = normalizeAlphaToken(raw);
  if (singleAlpha) {
    return [singleAlpha];
  }

  // Explicit hyphenated numeric list of 3+ numbers like "16-18-20"
  if (/^\d+(?:\s*[-–]\s*\d+){2,}$/.test(raw)) {
    return raw.split(/\s*[-–]\s*/).map((s) => s.trim());
  }

  // Handle numeric range like "16-32" or "24-28"
  const rangeMatch = raw.match(/^(\d+)\s*[-–]\s*(\d+)$/);
  if (rangeMatch) {
    const start = parseInt(rangeMatch[1], 10);
    const end = parseInt(rangeMatch[2], 10);
    if (!isNaN(start) && !isNaN(end) && end >= start && end - start <= 40) {
      const step = (start >= 10 && start % 2 === 0 && end % 2 === 0) || end - start >= 8 ? 2 : 1;
      const list = [];
      for (let s = start; s <= end; s += step) {
        list.push(String(s));
      }
      if (list[list.length - 1] !== String(end)) {
        list.push(String(end));
      }
      return list;
    }
  }

  if (raw.toUpperCase() === 'O/S') {
    return ['O/S'];
  }

  // Handle comma or slash separated sizes
  if (raw.includes(',') || raw.includes('/')) {
    return raw
      .split(/[,/]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  return [raw];
}

function buildPriceRanges(product) {
  const baseRate = parseFloat(String(product?.rate || product?.priceLabel || '').replace(/[^0-9.]/g, ''));
  const maxRate = parseFloat(String(product?.rateMax || '').replace(/[^0-9.]/g, ''));

  const ranges = [];

  if (!isNaN(baseRate) && baseRate > 0) {
    if (!isNaN(maxRate) && maxRate > baseRate) {
      ranges.push({
        label: 'Wholesale Range',
        value: `₹${baseRate.toLocaleString('en-IN')} – ₹${maxRate.toLocaleString('en-IN')}`
      });
    } else {
      ranges.push({
        label: 'Wholesale Price',
        value: `₹${baseRate.toLocaleString('en-IN')}`
      });
    }

    // Tiered bulk price ranges
    ranges.push({
      label: '10+ Boxes',
      value: `₹${Math.round(baseRate * 0.95).toLocaleString('en-IN')} / pc`
    });
    ranges.push({
      label: '25+ Boxes',
      value: `₹${Math.round(baseRate * 0.9).toLocaleString('en-IN')} / pc`
    });
  } else if (product?.priceLabel || product?.fromPriceLabel) {
    ranges.push({
      label: 'Price Range',
      value: product.priceLabel || product.fromPriceLabel
    });
  }

  return ranges;
}

function ProductCarouselRow({ title, products }) {
  const trackRef = useRef(null);
  const bloomTimerRef = useRef(null);
  const [bloomDir, setBloomDir] = useState(null);

  useEffect(() => {
    return () => {
      if (bloomTimerRef.current) clearTimeout(bloomTimerRef.current);
    };
  }, []);

  useEffect(() => {
    return attachHorizontalWheelLock(trackRef.current);
  }, [products]);

  if (!products || products.length === 0) return null;

  const handleScroll = (dir) => {
    if (bloomTimerRef.current) clearTimeout(bloomTimerRef.current);
    setBloomDir(null);
    requestAnimationFrame(() => {
      setBloomDir(dir);
      bloomTimerRef.current = setTimeout(() => {
        setBloomDir((curr) => (curr === dir ? null : curr));
      }, 220);
    });

    const track = trackRef.current;
    if (!track) return;
    const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 16;
    const firstItem = track.querySelector('.product-page-recommended-item');
    const itemWidth = firstItem ? firstItem.getBoundingClientRect().width : 200;
    const step = (itemWidth + gap) * 2;
    track.scrollBy({
      left: dir === 'left' ? -step : step,
      behavior: 'smooth'
    });
  };

  return (
    <section className="product-page-recommended" aria-label={title}>
      <h2 className="product-page-recommended-title">{title}</h2>
      <div className="product-page-carousel">
        <button
          type="button"
          className={`product-page-carousel-btn is-prev ${bloomDir === 'left' ? 'is-blooming' : ''}`}
          aria-label={`Scroll ${title} left`}
          onClick={() => handleScroll('left')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <div className="product-page-recommended-row" ref={trackRef}>
          {products.map((item) => (
            <div key={item.id || item.artNo || item.title} className="product-page-recommended-item">
              <ProductCard product={item} />
            </div>
          ))}
        </div>

        <button
          type="button"
          className={`product-page-carousel-btn is-next ${bloomDir === 'right' ? 'is-blooming' : ''}`}
          aria-label={`Scroll ${title} right`}
          onClick={() => handleScroll('right')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>
    </section>
  );
}

export default function ProductPage({ product, onBack }) {
  const { wishlist, toggleWishlist } = useCart();

  const brandName = (product?.brand || 'CHAMAN KNIT').toUpperCase();
  const rawTitle = product?.categoryName || product?.title || 'Product';
  const productName = formatSentenceCase(rawTitle);
  const productId = product?.id || product?.artNo || rawTitle;
  const isWishlisted = Boolean(wishlist?.has(productId));

  const sizes = useMemo(() => {
    if (Array.isArray(product?.sizes) && product.sizes.length > 0) {
      return product.sizes;
    }
    return parseSizes(product?.size);
  }, [product?.sizes, product?.size]);
  const [selectedSize, setSelectedSize] = useState(() => sizes[0] || '');

  const [selectedColor, setSelectedColor] = useState(COLOR_PALETTE[0].name);

  const priceRanges = useMemo(() => buildPriceRanges(product), [product]);
  const [selectedPriceRange, setSelectedPriceRange] = useState(
    () => priceRanges[0]?.label || ''
  );

  useEffect(() => {
    setSelectedSize(sizes[0] || '');
  }, [sizes]);

  useEffect(() => {
    setSelectedPriceRange(priceRanges[0]?.label || '');
  }, [priceRanges]);

  const description =
    product?.desc ||
    product?.description ||
    'Premium quality knitwear crafted for comfort, durability, and everyday wholesale value.';

  const productImage = product?.img || product?.images?.[0] || '/men1.webp';
  const categoryLabel = formatSentenceCase(product?.gender || product?.category || 'Collection');
  const [shareCopied, setShareCopied] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const burstTimerRef = useRef(null);
  const [recommended, setRecommended] = useState([]);
  const [brandProducts, setBrandProducts] = useState([]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setBurstKey(0);
    const startY = window.scrollY || document.documentElement.scrollTop || 0;
    if (startY <= 0) return;

    const duration = 450;
    const startTime = performance.now();
    let rafId;

    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3); // cubic ease-out
      window.scrollTo(0, Math.round(startY * (1 - eased)));
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [productId]);

  useEffect(() => {
    let active = true;
    const ROW_LIMIT = 12;

    getFullProducts()
      .then((all) => {
        if (!active || !Array.isArray(all)) return;
        const others = all.filter(
          (p) => (p.id || p.artNo || p.title) !== productId
        );

        const sameCategory = others.filter(
          (p) => p.category && product?.category && p.category === product.category
        );
        const sameCategoryIds = new Set(
          sameCategory.map((p) => p.id || p.artNo || p.title)
        );
        const remaining = others.filter(
          (p) => !sameCategoryIds.has(p.id || p.artNo || p.title)
        );
        setRecommended([...sameCategory, ...remaining].slice(0, ROW_LIMIT));

        const currentBrand = String(product?.brand || '').trim().toLowerCase();
        const sameBrand = currentBrand
          ? others.filter(
              (p) => String(p.brand || '').trim().toLowerCase() === currentBrand
            )
          : [];
        setBrandProducts(sameBrand.slice(0, ROW_LIMIT));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [productId, product?.category, product?.brand]);

  // Set OG meta tags with the product's image
  useEffect(() => {
    const setMeta = (property, content) => {
      let tag = document.querySelector(`meta[property="${property}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('property', property);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };
    setMeta('og:title', `${brandName} - ${productName}`);
    setMeta('og:description', description);
    setMeta('og:image', productImage);
  }, [brandName, productName, description, productImage]);

  const handleShare = async () => {
    const shareUrl = getProductUrl(product);

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${brandName} - ${productName}`,
          text: description,
          url: shareUrl
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleToggleWishlist = () => {
    const nextLiked = !isWishlisted;
    toggleWishlist({
      ...product,
      id: productId,
      selectedSize,
      selectedColor,
      selectedPriceRange
    });
    if (nextLiked) {
      setBurstKey((prev) => prev + 1);
      if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
      burstTimerRef.current = setTimeout(() => {
        setBurstKey(0);
      }, 900);
    } else {
      setBurstKey(0);
    }
  };

  return (
    <main className="product-page" aria-label={productName}>
      <div className="product-page-topbar">
        <button
          type="button"
          className="product-page-back"
          aria-label="Back to Catalogue"
          onClick={onBack}
        >
          ←
        </button>

        <nav className="product-page-breadcrumbs" aria-label="Breadcrumb">
          <button type="button" className="breadcrumb-link" onClick={onBack}>
            Home
          </button>
          <span className="breadcrumb-sep">/</span>
          <span className="breadcrumb-item">{brandName}</span>
          <span className="breadcrumb-sep">/</span>
          <span className="breadcrumb-active">{categoryLabel}</span>
          <span className="breadcrumb-sep">/</span>
          <span className="breadcrumb-item">
            {product?.artNo ? `Art. ${product.artNo}` : `${productName.slice(0, 20).trim()}...`}
          </span>
        </nav>
      </div>

      <div className="product-page-layout">
        {/* 1. Left hand side: ~35vw, 9:16 ratio */}
        <div className="product-page-media">
          <div className="product-page-img-frame">
            <img
              src={product?.img || product?.images?.[0] || '/men1.webp'}
              alt={productName}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/men1.webp';
              }}
            />
          </div>
        </div>

        {/* 2-4. Right hand side: remaining area */}
        <div className="product-page-details">
          {/* 2. Brand (ALL CAPS BOLD), Product Name (First letter cap, non-bold), Description */}
          <div className="product-page-header-group">
            <div className="product-page-brand">{brandName}</div>
            <h1 className="product-page-title">{productName}</h1>
          </div>
          <p className="product-page-desc">
            {description.split(/\s*•\s*/).map((part, idx, arr) => (
              <React.Fragment key={idx}>
                {part}
                {idx < arr.length - 1 && (
                  <span className="product-page-desc-dot" aria-hidden="true">•</span>
                )}
              </React.Fragment>
            ))}
          </p>

          {/* Color selection discs */}
          <div className="product-page-colors">
            <div className="product-page-section-label">
              Colour - {selectedColor}
            </div>
            <div className="product-page-color-grid">
              {COLOR_PALETTE.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  aria-label={c.name}
                  title={c.name}
                  className={`product-page-color-disc${
                    selectedColor === c.name ? ' active' : ''
                  }`}
                  style={{ backgroundColor: c.hex }}
                  onClick={() => setSelectedColor(c.name)}
                />
              ))}
            </div>
          </div>

          {/* 3a. Various price ranges */}
          {priceRanges.length > 0 && (
            <div className="product-page-prices">
              <div className="product-page-section-label">
                Price Ranges {selectedPriceRange ? `- Selected: ${selectedPriceRange}` : ''}
              </div>
              <div className="product-page-price-grid">
                {priceRanges.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    className={`product-page-price-card${
                      selectedPriceRange === item.label ? ' active' : ''
                    }`}
                    onClick={() => setSelectedPriceRange(item.label)}
                  >
                    <span className="product-page-price-label">{item.label}</span>
                    <span
                      className={`product-page-price-value${
                        item.isStrike ? ' is-strike' : ''
                      }`}
                    >
                      {item.value}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3b. Various size boxes */}
          <div className="product-page-sizes">
            <div className="product-page-section-label">
              Available Sizes {selectedSize ? `- Selected: ${selectedSize}` : ''}
            </div>
            <div className="product-page-size-grid">
              {sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  className={`product-page-size-box${
                    selectedSize === size ? ' active' : ''
                  }`}
                  onClick={() => setSelectedSize(size)}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Icon-only Share button (box + arrow) & Home-style Wishlist button */}
          <div className="product-page-actions">
            <button
              type="button"
              className={`product-page-share-btn${shareCopied ? ' is-copied' : ''}`}
              onClick={handleShare}
              aria-label={shareCopied ? 'Link copied' : 'Share product'}
              title={shareCopied ? 'Copied!' : 'Share product'}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                <polyline points="16 6 12 2 8 6" />
                <line x1="12" y1="2" x2="12" y2="15" />
              </svg>
            </button>

            <div className="card-wishlist-wrap">
              {burstKey > 0 && (
                <div key={burstKey} className="card-wishlist-bubbles" aria-hidden="true">
                  {[0, 72, 144, 216, 288].map((deg) => (
                    <span
                      key={deg}
                      className="card-wishlist-bubble"
                      style={{ '--bubble-angle': `${deg}deg` }}
                    />
                  ))}
                </div>
              )}
              <button
                type="button"
                className={`card-wishlist-btn product-page-wishlist-icon-btn ${isWishlisted ? 'is-wishlisted' : ''}`}
                onClick={handleToggleWishlist}
                aria-label={isWishlisted ? `Remove ${productName} from wishlist` : `Add ${productName} to wishlist`}
                aria-pressed={isWishlisted}
                title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill={isWishlisted ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      <ProductCarouselRow title="Recommended Products" products={recommended} />

      <ProductCarouselRow title="More from the Similar Brand" products={brandProducts} />
    </main>
  );
}
