import { catalogueLabel } from '../i18n/catalogueLanguage';
import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useState, useRef, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { getProductPath } from '../utils/productUrl';

// Cards are small, so use the old catalogue's 400px thumbnail (~36 KB) instead of the 1086px photo (~230 KB).
const cardImage = (src) => (typeof src === 'string' ? src.replace(/_lg\.webp$/, '_th.webp') : src);

function formatDiscount(discountVal) {
  if (!discountVal) return null;
  const str = String(discountVal).trim();
  const match = str.match(/(\d+)%/);
  if (match) return `${match[1]}%`;
  const num = parseFloat(str.replace(/[^0-9.]/g, ''));
  if (num && !isNaN(num)) return `${Math.round(num)}%`;
  return str.replace(/\s*off\b/gi, '').trim();
}

function calculateDiscount(price, original) {
  if (!price || !original) return null;
  const numPrice = parseFloat(String(price).replace(/[^0-9.]/g, ''));
  const numOriginal = parseFloat(String(original).replace(/[^0-9.]/g, ''));
  if (!numPrice || !numOriginal || numOriginal <= numPrice) return null;
  const pct = Math.round(((numOriginal - numPrice) / numOriginal) * 100);
  return pct > 0 ? `${pct}%` : null;
}

function ProductCard({
  product,
  priceLabel,
  cutoutPrice,
  discount,
  isCategoryCard = false,
  headingTag: Heading = 'h3'
}) {
  const { t, language } = useLanguage();
  const { setSelectedProduct, wishlist, toggleWishlist, canUseBuyerTools } = useCart();
  const { requestProductView } = useAuth();
  const rate = Number(product?.rate);
  const from = /^from\s/i.test(product?.priceLabel || '') ? 'From ' : '';
  const cataloguePrice = rate > 0 ? `${from}₹${rate.toLocaleString('en-IN')}` : product?.priceLabel;
  const effectivePrice = priceLabel || cataloguePrice || product?.fromPriceLabel;
  const original = Number(product?.cutoutPrice);
  const effectiveCutoutPrice = cutoutPrice || (original > rate ? `₹${original.toLocaleString('en-IN')}` : undefined);
  const rawDiscount = discount || product?.discount || calculateDiscount(effectivePrice, effectiveCutoutPrice);
  const discountPercent = formatDiscount(rawDiscount);
  const brandName = product?.brand || 'CHAMAN KNIT';
  const productName = catalogueLabel(product?.categoryName || product?.title, language);
  const productId = product?.id || product?.artNo || product?.categoryName || product?.title;
  const productPath = getProductPath(product);
  const isWishlisted = Boolean(wishlist?.has(productId));
  const wishlistLabel = language === 'hi'
    ? `${productName} ${t(isWishlisted ? 'Remove from wishlist' : 'Add to wishlist')}`
    : isWishlisted ? `Remove ${productName} from wishlist` : `Add ${productName} to wishlist`;
  const [burstKey, setBurstKey] = useState(0);
  const burstTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
    };
  }, []);

  const handleToggleWishlist = (e) => {
    e.stopPropagation();
    const nextLiked = !isWishlisted;
    toggleWishlist({
      ...product,
      id: productId,
      ...(effectivePrice ? { priceLabel: effectivePrice } : {}),
      ...(discountPercent ? { discount: discountPercent } : {}),
      ...(effectiveCutoutPrice ? { cutoutPrice: effectiveCutoutPrice } : {})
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

  const handleOpenDetails = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    requestProductView(
      {
        ...product,
        ...(effectivePrice ? { priceLabel: effectivePrice } : {}),
        ...(discountPercent ? { discount: discountPercent } : {}),
        ...(effectiveCutoutPrice ? { cutoutPrice: effectiveCutoutPrice } : {})
      },
      setSelectedProduct
    );
  };

  return (
    <article
      className="product-card product-card-category"
      onClick={handleOpenDetails}
      title={`View wholesale specifications for ${brandName} - ${productName}`}
      style={{ cursor: 'pointer' }}
    >
      <div className="card-img-wrap">
        <a
          href={productPath}
          className="card-img-link"
          onClick={handleOpenDetails}
          tabIndex={-1}
          aria-label={`View ${brandName} ${productName}`}
        >
          <img
            src={cardImage(product.img)}
            alt={`${brandName} ${productName}`}
            width="400"
            height="380"
            loading="lazy"
            decoding="async"
            fetchpriority="low"
            draggable="false"
            onError={(e) => {
              const img = e.currentTarget;
              if (product.img && img.getAttribute('src') !== product.img) {
                img.src = product.img;
                return;
              }
              img.onerror = null;
              img.src = '/men1.webp';
            }}
          />
        </a>
      </div>

      <div className="card-body card-body-category">
        <div className="card-title-group">
          {/* Bold brand name */}
          <span className="card-brand-name">{brandName}</span>

          {/* Product name in a lighter font weight */}
          <Heading className="card-product-name">
            <a
              href={productPath}
              className="card-product-link"
              onClick={handleOpenDetails}
            >
              {productName}
            </a>
          </Heading>
        </div>

        {/* Line gap before price, then price in bold with discount beside it and wishlist heart on bottom right */}
        <div className="card-footer-row">
          {(effectivePrice || discountPercent) ? (
            <div className="card-promo-price-row">
              {effectivePrice && (
                <span className="card-promo-price">{effectivePrice}</span>
              )}
              {discountPercent && (
                <span
                  className="card-discount-badge"
                  aria-label={`Wholesale discount ${discountPercent}`}
                >
                  {discountPercent}
                </span>
              )}
            </div>
          ) : <span />}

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
              className={`card-wishlist-btn ${isWishlisted ? 'is-wishlisted' : ''}`}
              onClick={handleToggleWishlist}
              aria-label={wishlistLabel}
              aria-pressed={isWishlisted}
              title={isWishlisted ? t("Remove from wishlist") : t("Add to wishlist")}
            >
              <svg
                width="17"
                height="17"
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
    </article>
  );
}

export default React.memo(ProductCard);
