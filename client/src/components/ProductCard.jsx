import React from 'react';
import { useCart } from '../context/CartContext';

export default function ProductCard({ product, priceLabel }) {
  const { setSelectedProduct } = useCart();
  const effectivePrice = priceLabel || product?.priceLabel;

  const handleOpenDetails = (e) => {
    e.stopPropagation();
    setSelectedProduct(product);
  };

  return (
    <article className="product-card">
      <div className="card-img-wrap" onClick={handleOpenDetails}>
        <img src={product.img} alt={product.title} loading="lazy" draggable="false" />
      </div>

      <div className="card-body">
        <h4 className="card-title">{product.title}</h4>
        <p className="card-desc">{product.desc}</p>

        {effectivePrice && (
          <div className="card-promo-price-row">
            <span className="card-promo-price">{effectivePrice}</span>
          </div>
        )}

        <div className="card-btn-row">
          <button
            className="btn-card-details"
            onClick={handleOpenDetails}
            aria-label={`View wholesale details for ${product.title}`}
          >
            Wholesale Details
          </button>
        </div>
      </div>
    </article>
  );
}
