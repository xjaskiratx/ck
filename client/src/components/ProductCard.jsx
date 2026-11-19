import React from 'react';
import { useCart } from '../context/CartContext';

export default function ProductCard({ product }) {
  const { setSelectedProduct } = useCart();

  const handleOpenDetails = (e) => {
    e.stopPropagation();
    setSelectedProduct(product);
  };

  return (
    <article className="product-card">
      <div className="card-img-wrap" onClick={handleOpenDetails}>
        <img src={product.img} alt={product.title} loading="lazy" />
      </div>

      <div className="card-body">
        <h4 className="card-title">{product.title}</h4>
        <p className="card-desc">{product.desc}</p>

        <div className="card-btn-row">
          <button
            className="btn-card-details"
            onClick={handleOpenDetails}
            aria-label={`View wholesale details for ${product.title}`}
          >
            WHOLESALE DETAILS
          </button>
        </div>
      </div>
    </article>
  );
}
