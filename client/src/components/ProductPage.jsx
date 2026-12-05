import { catalogueLabel } from '../i18n/catalogueLanguage';
import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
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

const PALETTE_HEX = new Map(COLOR_PALETTE.map((c) => [c.name.toLowerCase(), c.hex]));

function parseColorEntry(entry) {
  const raw = String(entry || '').trim();
  const sep = raw.lastIndexOf('|');
  if (sep > 0) {
    const name = raw.slice(0, sep).trim();
    const hex = raw.slice(sep + 1).trim();
    if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) {
      return { name, hex };
    }
  }
  return {
    name: raw,
    hex: PALETTE_HEX.get(raw.toLowerCase()) || (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw) ? raw : '#4b5563'),
  };
}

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

  if (Array.isArray(product?.priceTiers)) {
    for (const tier of product.priceTiers) {
      if (tier?.label && tier?.value) ranges.push({ label: tier.label, value: tier.value });
    }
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
  const { t, language } = useLanguage();
  const { wishlist, toggleWishlist, canUseBuyerTools, updateSelectedProduct } = useCart();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const brandName = (product?.brand || 'CHAMAN KNIT').toUpperCase();
  const rawTitle = product?.categoryName || product?.title || 'Product';
  const productName = catalogueLabel(formatSentenceCase(rawTitle), language);
  const productId = product?.id || product?.artNo || rawTitle;
  const isWishlisted = Boolean(wishlist?.has(productId));

  const sizes = useMemo(() => {
    if (Array.isArray(product?.sizes) && product.sizes.length > 0) {
      return product.sizes;
    }
    return parseSizes(product?.size);
  }, [product?.sizes, product?.size]);
  const [selectedSize, setSelectedSize] = useState(() => sizes[0] || '');

  const colorList = useMemo(() => {
    if (Array.isArray(product?.colours) && product.colours.length > 0) {
      return product.colours.map(parseColorEntry);
    }
    return COLOR_PALETTE;
  }, [product?.colours]);
  const [selectedColor, setSelectedColor] = useState(() => colorList[0]?.name || COLOR_PALETTE[0].name);

  useEffect(() => {
    setSelectedColor(colorList[0]?.name || COLOR_PALETTE[0].name);
  }, [colorList]);

  const [editing, setEditing] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');
  const [draft, setDraft] = useState({});
  const [newSize, setNewSize] = useState('');
  const [addingSize, setAddingSize] = useState(false);
  const [newColor, setNewColor] = useState('');
  const [newColorHex, setNewColorHex] = useState('#111827');
  const [addingColor, setAddingColor] = useState(false);
  const [newImage, setNewImage] = useState('');
  const [editingPhoto, setEditingPhoto] = useState(false);
  const [addingPrice, setAddingPrice] = useState(false);
  const [newPriceLabel, setNewPriceLabel] = useState('');
  const [newPriceValue, setNewPriceValue] = useState('');

  const startEditing = () => {
    const imgs = Array.isArray(product?.images) && product.images.length
      ? [...product.images]
      : product?.img ? [product.img] : [];
    const cols = Array.isArray(product?.colours) && product.colours.length
      ? [...product.colours]
      : COLOR_PALETTE.map((c) => c.name);
    const tiers = Array.isArray(product?.priceTiers) ? product.priceTiers.map((tItem) => ({ ...tItem })) : [];
    setDraft({
      brand: product?.brand || '',
      displayTitle: product?.categoryName || product?.title || '',
      desc: product?.desc || product?.description || '',
      rate: product?.rate || '',
      rateMax: product?.rateMax || '',
      priceTiers: tiers,
      sizes: [...sizes],
      colours: cols,
      images: imgs,
    });
    setNewSize('');
    setAddingSize(false);
    setNewColor('');
    setNewColorHex('#111827');
    setAddingColor(false);
    setNewImage(imgs[0] || '');
    setEditingPhoto(false);
    setAddingPrice(false);
    setNewPriceLabel('');
    setNewPriceValue('');
    setEditError('');
    setEditing(true);
  };

  useEffect(() => {
    setEditing(false);
    setEditError('');
  }, [productId]);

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
  const categoryLabel = t(formatSentenceCase(product?.gender || product?.category || 'Collection'));
  const [shareCopied, setShareCopied] = useState(false);
  const shareTimerRef = useRef(null);
  const [burstKey, setBurstKey] = useState(0);
  const burstTimerRef = useRef(null);
  const [recommended, setRecommended] = useState([]);
  const [brandProducts, setBrandProducts] = useState([]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setBurstKey(0);
  }, [productId]);

  useEffect(() => {
    const controller = new AbortController();
    const ROW_LIMIT = 12;
    const list = (filters) => api(`/products?${new URLSearchParams({ limit: ROW_LIMIT + 1, ...filters })}`,
      { signal: controller.signal });
    const others = (items) => items.filter(({ id }) => id !== productId);
    setRecommended([]);
    setBrandProducts([]);
    if (product?.brand) {
      list({ brand: product.brand })
        .then((items) => { if (!controller.signal.aborted) setBrandProducts(others(items).slice(0, ROW_LIMIT)); })
        .catch(() => {});
    }
    async function loadRecommendations() {
      const items = others(await list(product?.category ? { category: product.category } : {}));
      if (items.length < ROW_LIMIT && product?.category) {
        const seen = new Set(items.map(({ id }) => id));
        items.push(...others(await list({})).filter(({ id }) => !seen.has(id)));
      }
      if (!controller.signal.aborted) setRecommended(items.slice(0, ROW_LIMIT));
    }
    loadRecommendations().catch(() => {});
    return () => controller.abort();
  }, [productId, product?.category, product?.brand]);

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
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
      shareTimerRef.current = setTimeout(() => setShareCopied(false), 2000);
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

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (editSaving) return;
    const nextTitle = draft.displayTitle.trim();
    if (!nextTitle) {
      setEditError('Product title is required.');
      return;
    }
    setEditSaving(true);
    setEditError('');
    try {
      const rate = draft.rate.trim();
      const rateMax = draft.rateMax.trim();
      const payload = {
        brand: draft.brand.trim(),
        title: nextTitle,
        categoryName: nextTitle,
        desc: draft.desc.trim(),
        rate,
        rateMax,
        priceLabel: rate ? `From ₹${rate}` : '',
        priceTiers: draft.priceTiers || [],
        sizes: draft.sizes,
        size: draft.sizes.join('-'),
        colours: draft.colours,
        images: draft.images,
        img: draft.images[0] || '',
      };
      const updated = await api(`/manage/catalogue/products/${encodeURIComponent(product.id)}`, {
        method: 'PATCH',
        headers: { 'X-Account-Id': user.id },
        body: payload,
      });
      updateSelectedProduct(updated);
      setEditing(false);
    } catch (err) {
      setEditError(err.message || 'Could not save changes.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (editSaving || !window.confirm(`Delete "${productName}" permanently?`)) return;
    setEditSaving(true);
    setEditError('');
    try {
      await api(`/manage/catalogue/products/${encodeURIComponent(product.id)}`, {
        method: 'DELETE',
        headers: { 'X-Account-Id': user.id },
      });
      onBack();
    } catch (err) {
      setEditError(err.message || 'Could not delete product.');
      setEditSaving(false);
    }
  };

  return (
    <main className="product-page" aria-label={productName}>
      <div className="product-page-topbar">
        <button
          type="button"
          className="product-page-back"
          aria-label={t("Back to Catalogue")}
          onClick={onBack}
        >
          ←
        </button>

        <nav className="product-page-breadcrumbs" aria-label={t("Breadcrumb")}>
          <button type="button" className="breadcrumb-link" onClick={onBack}>
            {t("Home")}
          </button>
          <span className="breadcrumb-sep">/</span>
          <span className="breadcrumb-item">{brandName}</span>
          <span className="breadcrumb-sep">/</span>
          <span className="breadcrumb-active">{categoryLabel}</span>
          <span className="breadcrumb-sep">/</span>
          <span className="breadcrumb-item">
            {product?.artNo ? `${t("Art.")} ${product.artNo}` : `${productName.slice(0, 20).trim()}...`}
          </span>
        </nav>

        {isAdmin && (
          <button
            type="button"
            className={`product-admin-edit-btn${editing ? ' active' : ''}`}
            onClick={() => (editing ? setEditing(false) : startEditing())}
            aria-label={editing ? t("Cancel editing") : t("Edit product")}
            aria-pressed={editing}
            title={editing ? t("Cancel editing") : t("Edit product")}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
          </button>
        )}
      </div>

      {editing ? (
        <form className="product-admin-editor" onSubmit={handleSaveEdit}>
          <div className="product-page-layout">
            <div className="product-page-media">
              <div className="product-page-img-frame product-admin-img-frame">
                <img
                  src={draft.images?.[0] || '/men1.webp'}
                  alt={draft.displayTitle || productName}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/men1.webp';
                  }}
                />
              </div>
              <div className="product-admin-photo-actions">
                <button
                  type="button"
                  className={`product-admin-photo-btn${editingPhoto ? ' active' : ''}`}
                  aria-label={t("Change picture")}
                  title={t("Change picture")}
                  onClick={() => {
                    setNewImage(draft.images?.[0] || '');
                    setEditingPhoto((v) => !v);
                  }}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="product-admin-photo-btn is-bin"
                  aria-label={t("Remove picture")}
                  title={t("Remove picture")}
                  disabled={!draft.images?.length}
                  onClick={() => {
                    setDraft((prev) => ({ ...prev, images: prev.images.slice(1) }));
                    setEditingPhoto(false);
                  }}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                    <path d="M10 11v6" />
                    <path d="M14 11v6" />
                    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                  </svg>
                </button>
              </div>
              {editingPhoto && (
                <div className="product-admin-inline-add">
                  <input
                    type="url"
                    className="auth-input"
                    placeholder={t("Paste image link…")}
                    value={newImage}
                    onChange={(e) => setNewImage(e.target.value)}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="drawer-mini-btn"
                    onClick={() => {
                      const val = newImage.trim();
                      if (!val) return;
                      setDraft((prev) => ({ ...prev, images: [val, ...prev.images.slice(1)] }));
                      setEditingPhoto(false);
                    }}
                  >
                    {t("Update")}
                  </button>
                </div>
              )}
            </div>

            <div className="product-page-details">
              <div className="product-page-header-group">
                <input
                  type="text"
                  className="product-admin-inline-input product-admin-brand-input"
                  aria-label={t("Brand")}
                  value={draft.brand}
                  onChange={(e) => setDraft((p) => ({ ...p, brand: e.target.value }))}
                  placeholder={t("Brand")}
                />
                <input
                  type="text"
                  className="product-admin-inline-input product-admin-title-input"
                  aria-label={t("Product title")}
                  value={draft.displayTitle}
                  onChange={(e) => setDraft((p) => ({ ...p, displayTitle: e.target.value }))}
                  placeholder={t("Product title")}
                  required
                />
              </div>

              <textarea
                className="product-admin-inline-input product-admin-desc-input"
                aria-label={t("Description")}
                rows={2}
                value={draft.desc}
                onChange={(e) => setDraft((p) => ({ ...p, desc: e.target.value }))}
                placeholder={t("Description")}
              />

              <div className="product-page-colors">
                <div className="product-page-section-label">{t("Colour -")}</div>
                <div className="product-page-color-grid">
                  {draft.colours.map((col, idx) => {
                    const parsed = parseColorEntry(col);
                    return (
                      <div key={`${col}-${idx}`} className="product-admin-disc-wrap" title={`${parsed.name} (${parsed.hex})`}>
                        <span className="product-page-color-disc" style={{ backgroundColor: parsed.hex }} />
                        <button
                          type="button"
                          className="product-admin-badge-remove"
                          aria-label={`Remove ${parsed.name}`}
                          onClick={() => setDraft((p) => ({ ...p, colours: p.colours.filter((_, i) => i !== idx) }))}
                        >
                          &times;
                        </button>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    className="product-admin-disc-add"
                    aria-label={t("Add colour")}
                    title={t("Add colour")}
                    onClick={() => setAddingColor((v) => !v)}
                  >
                    +
                  </button>
                </div>
                {addingColor && (
                  <div className="product-admin-inline-add product-admin-color-add-form">
                    <input
                      type="color"
                      className="product-admin-color-picker"
                      aria-label={t("Pick colour")}
                      value={/^#[0-9a-f]{6}$/i.test(newColorHex) ? newColorHex : '#111827'}
                      onChange={(e) => setNewColorHex(e.target.value)}
                    />
                    <input
                      type="text"
                      className="auth-input product-admin-hex-input"
                      placeholder="#111827"
                      maxLength={7}
                      value={newColorHex}
                      onChange={(e) => setNewColorHex(e.target.value)}
                    />
                    <input
                      type="text"
                      className="auth-input"
                      placeholder={t("Colour name (e.g. Charcoal)")}
                      value={newColor}
                      onChange={(e) => setNewColor(e.target.value)}
                      autoFocus
                    />
                    <button
                      type="button"
                      className="drawer-mini-btn"
                      onClick={() => {
                        const name = newColor.trim();
                        const hex = newColorHex.trim();
                        if (!name || !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) return;
                        const entry = `${name}|${hex.toLowerCase()}`;
                        if (draft.colours.some((c) => parseColorEntry(c).name.toLowerCase() === name.toLowerCase())) return;
                        setDraft((p) => ({ ...p, colours: [...p.colours, entry] }));
                        setNewColor('');
                        setNewColorHex('#111827');
                        setAddingColor(false);
                      }}
                    >
                      {t("Add")}
                    </button>
                  </div>
                )}
              </div>

              <div className="product-page-prices">
                <div className="product-page-section-label">
                  {t("Price Ranges")}
                  {(draft.rate || draft.rateMax) && (
                    <button
                      type="button"
                      className="product-admin-clear-link"
                      onClick={() => setDraft((p) => ({ ...p, rate: '', rateMax: '' }))}
                    >
                      {t("Remove prices")}
                    </button>
                  )}
                </div>
                <div className="product-admin-price-row">
                  <label className="product-page-price-card product-admin-price-card">
                    <span className="product-page-price-label">{t("Wholesale Price")} (₹)</span>
                    <input
                      type="text"
                      className="product-admin-price-input"
                      value={draft.rate}
                      onChange={(e) => setDraft((p) => ({ ...p, rate: e.target.value }))}
                      placeholder="e.g. 929"
                    />
                  </label>
                  <label className="product-page-price-card product-admin-price-card">
                    <span className="product-page-price-label">{t("Maximum price (INR)")}</span>
                    <input
                      type="text"
                      className="product-admin-price-input"
                      value={draft.rateMax}
                      onChange={(e) => setDraft((p) => ({ ...p, rateMax: e.target.value }))}
                      placeholder={t("Optional")}
                    />
                  </label>
                  {(draft.priceTiers || []).map((tier, idx) => (
                    <div key={`${tier.label}-${idx}`} className="product-page-price-card product-admin-price-card product-admin-tier-card">
                      <span className="product-page-price-label">{tier.label}</span>
                      <span className="product-page-price-value">{tier.value}</span>
                      <button
                        type="button"
                        className="product-admin-badge-remove"
                        aria-label={`Remove ${tier.label}`}
                        onClick={() => setDraft((p) => ({ ...p, priceTiers: p.priceTiers.filter((_, i) => i !== idx) }))}
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="product-page-price-card product-admin-price-add"
                    aria-label={t("Add price option")}
                    title={t("Add price option")}
                    onClick={() => setAddingPrice((v) => !v)}
                  >
                    +
                  </button>
                </div>
                {addingPrice && (
                  <div className="product-admin-inline-add product-admin-price-add-form">
                    <input
                      type="text"
                      className="auth-input"
                      placeholder={t("Label (e.g. 50+ Boxes)")}
                      value={newPriceLabel}
                      onChange={(e) => setNewPriceLabel(e.target.value)}
                      autoFocus
                    />
                    <input
                      type="text"
                      className="auth-input"
                      placeholder={t("Price (e.g. ₹750 / pc)")}
                      value={newPriceValue}
                      onChange={(e) => setNewPriceValue(e.target.value)}
                    />
                    <button
                      type="button"
                      className="drawer-mini-btn"
                      onClick={() => {
                        const label = newPriceLabel.trim();
                        const value = newPriceValue.trim();
                        if (!label || !value) return;
                        setDraft((p) => ({ ...p, priceTiers: [...(p.priceTiers || []), { label, value }] }));
                        setNewPriceLabel('');
                        setNewPriceValue('');
                        setAddingPrice(false);
                      }}
                    >
                      {t("Add")}
                    </button>
                  </div>
                )}
              </div>

              <div className="product-page-sizes">
                <div className="product-page-section-label">{t("Available Sizes")}</div>
                <div className="product-page-size-grid">
                  {draft.sizes.map((sz, idx) => (
                    <div key={`${sz}-${idx}`} className="product-admin-size-wrap">
                      <span className="product-page-size-box">{sz}</span>
                      <button
                        type="button"
                        className="product-admin-badge-remove"
                        aria-label={`Remove ${sz}`}
                        onClick={() => setDraft((p) => ({ ...p, sizes: p.sizes.filter((_, i) => i !== idx) }))}
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="product-page-size-box product-admin-size-add"
                    aria-label={t("Add size")}
                    title={t("Add size")}
                    onClick={() => setAddingSize((v) => !v)}
                  >
                    +
                  </button>
                </div>
                {addingSize && (
                  <div className="product-admin-inline-add">
                    <input
                      type="text"
                      className="auth-input"
                      placeholder={t("Size (e.g. XXL)")}
                      value={newSize}
                      onChange={(e) => setNewSize(e.target.value)}
                      autoFocus
                    />
                    <button
                      type="button"
                      className="drawer-mini-btn"
                      onClick={() => {
                        const val = newSize.trim();
                        if (!val || draft.sizes.includes(val)) return;
                        setDraft((p) => ({ ...p, sizes: [...p.sizes, val] }));
                        setNewSize('');
                        setAddingSize(false);
                      }}
                    >
                      {t("Add")}
                    </button>
                  </div>
                )}
              </div>

              {editError && <p className="auth-error" role="alert">{editError}</p>}

              <div className="product-admin-actions">
                <button type="submit" className="product-admin-pill-btn product-admin-save-btn" disabled={editSaving}>
                  {editSaving ? t("Saving…") : t("Save changes")}
                </button>
                <button type="button" className="product-admin-pill-btn product-admin-cancel-btn" onClick={() => setEditing(false)} disabled={editSaving}>
                  {t("Cancel")}
                </button>
                <button type="button" className="product-admin-pill-btn product-admin-delete-btn" onClick={handleDeleteProduct} disabled={editSaving}>
                  {t("Delete product")}
                </button>
              </div>
            </div>
          </div>
        </form>
      ) : (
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
                {catalogueLabel(t(part), language)}
                {idx < arr.length - 1 && (
                  <span className="product-page-desc-dot" aria-hidden="true">•</span>
                )}
              </React.Fragment>
            ))}
          </p>

          {/* Color selection discs */}
          <div className="product-page-colors">
            <div className="product-page-section-label">
              {t("Colour -")} {catalogueLabel(selectedColor, language)}
            </div>
            <div className="product-page-color-grid">
              {colorList.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  aria-label={catalogueLabel(c.name, language)}
                  title={catalogueLabel(c.name, language)}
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
                {t("Price Ranges")} {selectedPriceRange ? `- ${t("Selected")}: ${t(selectedPriceRange)}` : ''}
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
                    <span className="product-page-price-label">{t(item.label)}</span>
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
              {t("Available Sizes")} {selectedSize ? `- ${t("Selected")}: ${selectedSize}` : ''}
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
              aria-label={shareCopied ? t("Link copied") : t("Share product")}
              title={shareCopied ? t("Copied!") : t("Share product")}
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

            {canUseBuyerTools && <div className="card-wishlist-wrap">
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
                title={isWishlisted ? t("Remove from wishlist") : t("Add to wishlist")}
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
            </div>}
          </div>
        </div>
      </div>
      )}

      <ProductCarouselRow title={t("Recommended Products")} products={recommended} />

      <ProductCarouselRow title={t("More from the Similar Brand")} products={brandProducts} />
    </main>
  );
}
