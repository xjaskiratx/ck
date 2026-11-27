import React from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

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
  isCategoryCard = false
}) {
  const { setSelectedProduct } = useCart();
  const { requestProductView } = useAuth();
  const effectivePrice = priceLabel || product?.fromPriceLabel || product?.priceLabel;
  const effectiveCutoutPrice = cutoutPrice || product?.cutoutPrice;
  const rawDiscount = discount || product?.discount || calculateDiscount(effectivePrice, effectiveCutoutPrice);
  const discountPercent = formatDiscount(rawDiscount);
  const brandName = product?.brand || 'CHAMAN KNIT';
  const productName = product?.categoryName || product?.title;

  const handleOpenDetails = (e) => {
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
        <img
          src={product.img}
          alt={`${brandName} ${productName}`}
          width="400"
          height="380"
          loading="lazy"
          decoding="async"
          draggable="false"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = '/men1.webp';
          }}
        />
      </div>

      <div className="card-body card-body-category">
        <div className="card-title-group">
          {/* Bold brand name */}
          <span className="card-brand-name">{brandName}</span>

          {/* Product name in a lighter font weight */}
          <h4 className="card-product-name">{productName}</h4>
        </div>

        {/* Line gap before price, then price in bold with discount in lighter font weight beside it */}
        {(effectivePrice || discountPercent) && (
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
        )}
      </div>
    </article>
  );
}

export default React.memo(ProductCard);
