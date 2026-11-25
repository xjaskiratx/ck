import React from 'react';
import { useCart } from '../context/CartContext';

function ProductCard({
  product,
  priceLabel,
  cutoutPrice,
  isCategoryCard = false
}) {
  const { setSelectedProduct } = useCart();
  const effectivePrice = priceLabel || product?.fromPriceLabel || product?.priceLabel;
  const effectiveCutoutPrice = cutoutPrice || product?.cutoutPrice;
  const cardTitle = product?.categoryName || product?.title;

  const handleOpenDetails = (e) => {
    e.stopPropagation();
    setSelectedProduct({
      ...product,
      ...(effectivePrice ? { priceLabel: effectivePrice } : {}),
      ...(effectiveCutoutPrice ? { cutoutPrice: effectiveCutoutPrice } : {})
    });
  };

  return (
    <article
      className="product-card product-card-category"
      onClick={handleOpenDetails}
      title={`View wholesale specifications for ${cardTitle}`}
      style={{ cursor: 'pointer' }}
    >
      <div className="card-img-wrap">
        <img
          src={product.img}
          alt={cardTitle}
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
        <h4 className="card-title">{cardTitle}</h4>

        {(effectivePrice || effectiveCutoutPrice) && (
          <div className="card-promo-price-row">
            {effectivePrice && (
              <span className="card-promo-price">{effectivePrice}</span>
            )}
            {effectiveCutoutPrice && (
              <span
                className="card-cutout-price"
                aria-label={`Original wholesale price ${effectiveCutoutPrice}`}
              >
                {effectiveCutoutPrice}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export default React.memo(ProductCard);
