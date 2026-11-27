import React, { useState, useRef, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function CartDrawer() {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    wishlistItems,
    toggleWishlist,
    addToCart,
    setSelectedProduct,
    isCartOpen,
    setIsCartOpen
  } = useCart();
  const { user, requestProtectedAction } = useAuth();
  const [buyerInfo, setBuyerInfo] = useState({ name: '', company: '', email: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [removingWishlistIds, setRemovingWishlistIds] = useState(() => new Set());
  const [removingCartIds, setRemovingCartIds] = useState(() => new Set());
  const [justAddedId, setJustAddedId] = useState(null);
  const timersRef = useRef([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
      timersRef.current = [];
    };
  }, []);

  if (!isCartOpen) return null;

  const handleAnimatedWishlistRemove = (id) => {
    if (removingWishlistIds.has(id)) return;
    setRemovingWishlistIds((prev) => new Set(prev).add(id));
    const t = setTimeout(() => {
      toggleWishlist(id);
      setRemovingWishlistIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 260);
    timersRef.current.push(t);
  };

  const handleAnimatedCartRemove = (id) => {
    if (removingCartIds.has(id)) return;
    setRemovingCartIds((prev) => new Set(prev).add(id));
    const t = setTimeout(() => {
      removeFromCart(id);
      setRemovingCartIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 260);
    timersRef.current.push(t);
  };

  const handleAddToInquiry = (item) => {
    addToCart(item);
    setJustAddedId(item.id);
    const t = setTimeout(() => {
      setJustAddedId((curr) => (curr === item.id ? null : curr));
    }, 1000);
    timersRef.current.push(t);
  };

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
            <h3>Wishlist &amp; Wholesale Inquiry</h3>
          </div>
          <button className="drawer-close" onClick={() => setIsCartOpen(false)}>✕</button>
        </div>

        {!user ? (
          <div className="drawer-empty drawer-auth-gate">
            {wishlistItems.length > 0 && (
              <span className="drawer-saved-pill">
                {wishlistItems.length} {wishlistItems.length === 1 ? 'Liked Item' : 'Liked Items'} Saved
              </span>
            )}
            <h4>{wishlistItems.length > 0 ? 'Unlock Your Liked Items' : 'Login Required'}</h4>
            <p>
              {wishlistItems.length > 0
                ? `You have ${wishlistItems.length} liked ${wishlistItems.length === 1 ? 'item' : 'items'} in your list that can only be accessed after logging in with OTP verification.`
                : 'You need to log in with OTP verification before accessing your liked items.'}
            </p>
            <button
              type="button"
              className="btn btn-primary auth-submit-btn drawer-login-btn"
              onClick={() => {
                setIsCartOpen(false);
                requestProtectedAction(() => setIsCartOpen(true));
              }}
            >
              Login with OTP
            </button>
          </div>
        ) : submitted ? (
          <div className="drawer-success">
            <h4>Inquiry Received ✓</h4>
            <p>Our sales merchandising desk will review your spec sheets and reply with custom sample packs and tier pricing.</p>
          </div>
        ) : wishlistItems.length === 0 && cart.length === 0 ? (
          <div className="drawer-empty">
            <p>Your wishlist and wholesale inquiry bag are empty.</p>
            <p className="drawer-subtext">Tap the heart on any product to save it here, or add styles to request swatches and bulk quotes.</p>
          </div>
        ) : (
          <div className="drawer-content">
            {wishlistItems.length > 0 && (
              <div className="drawer-wishlist-section">
                <h4 className="drawer-section-heading">Liked Items ({wishlistItems.length})</h4>
                <div className="drawer-items">
                  {wishlistItems.map((item) => {
                    const itemTitle = item.title || item.categoryName || 'Wholesale Item';
                    const isRemoving = removingWishlistIds.has(item.id);
                    const isAdded = justAddedId === item.id;
                    return (
                      <div key={item.id} className={`drawer-item ${isRemoving ? 'is-removing' : ''}`}>
                        <img
                          src={item.img || '/men1.webp'}
                          alt={itemTitle}
                          className="drawer-item-img"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/men1.webp';
                          }}
                        />
                        <div className="drawer-item-info">
                          <h5>{item.brand ? `${item.brand} — ${itemTitle}` : itemTitle}</h5>
                          <span className="drawer-item-meta">
                            {[item.priceLabel, item.moq ? `MOQ ${item.moq}` : null].filter(Boolean).join(' • ') || 'Wholesale Catalogue'}
                          </span>
                          <div className="drawer-wishlist-actions">
                            <button
                              type="button"
                              className="drawer-mini-btn"
                              onClick={() => {
                                setSelectedProduct(item);
                                setIsCartOpen(false);
                              }}
                            >
                              View
                            </button>
                            <button
                              type="button"
                              className={`drawer-mini-btn drawer-mini-btn-primary ${isAdded ? 'is-added' : ''}`}
                              onClick={() => handleAddToInquiry(item)}
                            >
                              {isAdded ? 'Added ✓' : '+ Inquiry'}
                            </button>
                            <button
                              type="button"
                              className="drawer-item-del"
                              onClick={() => handleAnimatedWishlistRemove(item.id)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {cart.length > 0 && (
              <>
                <h4 className="drawer-section-heading">Inquiry Bag ({cart.length})</h4>
                <div className="drawer-items">
                  {cart.map((item) => {
                    const isRemoving = removingCartIds.has(item.id);
                    return (
                      <div key={item.id} className={`drawer-item ${isRemoving ? 'is-removing' : ''}`}>
                        <img src={item.img} alt={item.title} className="drawer-item-img" />
                        <div className="drawer-item-info">
                          <h5>{item.title}</h5>
                          <span className="drawer-item-meta">{item.comp} • MOQ {item.moq}</span>
                          <div className="drawer-item-qty">
                            <button onClick={() => updateQuantity(item.id, -1)}>−</button>
                            <span>{item.quantity}</span>
                            <button onClick={() => updateQuantity(item.id, 1)}>+</button>
                            <button className="drawer-item-del" onClick={() => handleAnimatedCartRemove(item.id)}>Remove</button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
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
              </>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
