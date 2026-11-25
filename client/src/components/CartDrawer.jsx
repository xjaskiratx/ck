import React, { useState } from 'react';
import { useCart } from '../context/CartContext';

export default function CartDrawer() {
  const { cart, removeFromCart, updateQuantity, isCartOpen, setIsCartOpen } = useCart();
  const [buyerInfo, setBuyerInfo] = useState({ name: '', company: '', email: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isCartOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // Connects to Express MERN backend if available, or mock success
      const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5001';
      const res = await fetch(`${apiBase}/api/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ buyer: buyerInfo, items: cart })
      }).catch(() => null);

      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setIsCartOpen(false);
      }, 2500);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="drawer-backdrop" onClick={() => setIsCartOpen(false)}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div className="drawer-title-lockup">
            <img src="/logo-mark.webp" alt="CK Logo" className="drawer-logo-img" />
            <h3>Wholesale Order Inquiry</h3>
          </div>
          <button className="drawer-close" onClick={() => setIsCartOpen(false)}>✕</button>
        </div>

        {submitted ? (
          <div className="drawer-success">
            <h4>Inquiry Received ✓</h4>
            <p>Our sales merchandising desk will review your spec sheets and reply with custom sample packs and tier pricing.</p>
          </div>
        ) : cart.length === 0 ? (
          <div className="drawer-empty">
            <p>Your wholesale inquiry bag is empty.</p>
            <p className="drawer-subtext">Add styles from the catalogue to request swatches, production samples, and bulk FOB quotes.</p>
          </div>
        ) : (
          <div className="drawer-content">
            <div className="drawer-items">
              {cart.map((item) => (
                <div key={item.id} className="drawer-item">
                  <img src={item.img} alt={item.title} className="drawer-item-img" />
                  <div className="drawer-item-info">
                    <h5>{item.title}</h5>
                    <span className="drawer-item-meta">{item.comp} • MOQ {item.moq}</span>
                    <div className="drawer-item-qty">
                      <button onClick={() => updateQuantity(item.id, -1)}>−</button>
                      <span>{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, 1)}>+</button>
                      <button className="drawer-item-del" onClick={() => removeFromCart(item.id)}>Remove</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <form className="drawer-form" onSubmit={handleSubmit}>
              <h4>Buyer Details</h4>
              <input
                type="text"
                placeholder="Buyer / Merchandiser Name"
                required
                value={buyerInfo.name}
                onChange={(e) => setBuyerInfo({ ...buyerInfo, name: e.target.value })}
              />
              <input
                type="text"
                placeholder="Company / Brand / Retailer"
                required
                value={buyerInfo.company}
                onChange={(e) => setBuyerInfo({ ...buyerInfo, company: e.target.value })}
              />
              <input
                type="email"
                placeholder="Corporate Email"
                required
                value={buyerInfo.email}
                onChange={(e) => setBuyerInfo({ ...buyerInfo, email: e.target.value })}
              />
              <textarea
                placeholder="Target Delivery Date, Port (FOB), or Custom Specs"
                rows="3"
                value={buyerInfo.notes}
                onChange={(e) => setBuyerInfo({ ...buyerInfo, notes: e.target.value })}
              ></textarea>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Wholesale Inquiry'}
              </button>
            </form>
          </div>
        )}
      </aside>
    </div>
  );
}
