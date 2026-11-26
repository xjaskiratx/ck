import React from 'react';
import { useCart } from '../context/CartContext';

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

export default function ProductModal() {
  const { selectedProduct, setSelectedProduct, addToCart } = useCart();

  if (!selectedProduct) return null;

  const rawDiscount = selectedProduct.discount || calculateDiscount(selectedProduct.priceLabel, selectedProduct.cutoutPrice);
  const discountBadge = formatDiscount(rawDiscount);

  return (
    <div
      className="modal-backdrop active"
      id="productModal"
      onClick={() => setSelectedProduct(null)}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          className="modal-close"
          aria-label="Close details"
          onClick={() => setSelectedProduct(null)}
        >
          ✕
        </button>

        <div className="modal-body">
          <div className="modal-img-wrap">
            <img
              src={selectedProduct.img}
              alt={selectedProduct.title}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/men1.webp';
              }}
            />
          </div>

          <div className="modal-info">
            <h3 className="modal-title">{selectedProduct.title}</h3>
            <p className="modal-desc">{selectedProduct.desc}</p>

            <div className="modal-spec-grid">
              {selectedProduct.priceLabel && (
                <div className="modal-spec-item">
                  <span className="spec-label">WHOLESALE RATE</span>
                  <span className="spec-val" style={{ color: '#e5a93c', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <span>{selectedProduct.priceLabel}</span>
                    {discountBadge && (
                      <span className="card-discount-badge">
                        {discountBadge}
                      </span>
                    )}
                  </span>
                </div>
              )}
              <div className="modal-spec-item">
                <span className="spec-label">COMPOSITION</span>
                <span className="spec-val">{selectedProduct.comp}</span>
              </div>
              <div className="modal-spec-item">
                <span className="spec-label">SIZES & PACKING</span>
                <span className="spec-val">{selectedProduct.gauge}</span>
              </div>
              <div className="modal-spec-item">
                <span className="spec-label">MINIMUM ORDER (MOQ)</span>
                <span className="spec-val">{selectedProduct.moq}</span>
              </div>
              <div className="modal-spec-item">
                <span className="spec-label">AVAILABILITY</span>
                <span className="spec-val">{selectedProduct.lead}</span>
              </div>
              {selectedProduct.artNo && (
                <div className="modal-spec-item">
                  <span className="spec-label">ARTICLE NUMBER</span>
                  <span className="spec-val">{selectedProduct.artNo}</span>
                </div>
              )}
            </div>

            <div className="modal-cta-row">
              <button
                className="btn btn-primary"
                onClick={() => {
                  addToCart(selectedProduct);
                  setSelectedProduct(null);
                }}
              >
                Add To Wholesale Inquiry
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
