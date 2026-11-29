import React, { useState, useRef, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { inquirySubmissionKey } from '../utils/inquirySubmission';
import { getProductPath } from '../utils/productUrl';
import InquiryHistory from './InquiryHistory';
import { INQUIRY_STATUS } from '../data/inquiries';

function SlotQuantity({ value }) {
  const prevRef = useRef(value);
  const [animKey, setAnimKey] = useState(0);
  const [direction, setDirection] = useState('up');

  useEffect(() => {
    if (value !== prevRef.current) {
      setDirection(value > prevRef.current ? 'up' : 'down');
      setAnimKey((k) => k + 1);
      prevRef.current = value;
    }
  }, [value]);

  return (
    <span className="slot-qty-window" aria-live="polite">
      <span key={animKey} className={`slot-qty-num slot-qty-${direction}`}>
        {value}
      </span>
    </span>
  );
}

export default function CartDrawer({ standaloneLinks = false }) {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    wishlistItems,
    drawerListLoading,
    drawerListError,
    retryDrawerList,
    toggleWishlist,
    addToCart,
    setSelectedProduct,
    isCartOpen,
    setIsCartOpen,
    drawerView,
    setDrawerView,
    openCartDrawer,
  } = useCart();
  const { user, requestProtectedAction } = useAuth();
  const [buyerInfo, setBuyerInfo] = useState({ name: '', company: '', email: '', notes: '' });
  const [fieldErrors, setFieldErrors] = useState({ name: '', company: '', email: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const showWishlist = drawerView === 'wishlist';
  const showHistory = drawerView === 'history';
  const drawerTitle = showWishlist ? 'Wishlist' : 'Wholesale inquiries';
  const submissionLock = useRef(false);
  const submissionCache = useRef(null);
  const [removingWishlistIds, setRemovingWishlistIds] = useState(() => new Set());
  const [removingCartIds, setRemovingCartIds] = useState(() => new Set());
  const [justAddedId, setJustAddedId] = useState(null);
  const [bloomingId, setBloomingId] = useState(null);
  const [shouldRender, setShouldRender] = useState(isCartOpen);
  const [isClosing, setIsClosing] = useState(false);
  const [showInquirySection, setShowInquirySection] = useState(cart.length > 0);
  const [isEmptyingInquiry, setIsEmptyingInquiry] = useState(false);
  const timersRef = useRef([]);

  useEffect(() => {
    if (cart.length > 0) {
      setShowInquirySection(true);
      setIsEmptyingInquiry(false);
    } else if (showInquirySection) {
      setIsEmptyingInquiry(true);
      const t = setTimeout(() => {
        setShowInquirySection(false);
        setIsEmptyingInquiry(false);
      }, 380);
      return () => clearTimeout(t);
    }
  }, [cart.length, showInquirySection]);

  useEffect(() => {
    if (isCartOpen) {
      setShouldRender(true);
      setIsClosing(false);
    } else if (shouldRender) {
      setIsClosing(true);
      const t = setTimeout(() => {
        setShouldRender(false);
        setIsClosing(false);
      }, 240);
      return () => clearTimeout(t);
    }
  }, [isCartOpen, shouldRender]);

  useEffect(() => {
    if (!isCartOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [isCartOpen]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
      timersRef.current = [];
    };
  }, []);

  if (!shouldRender) return null;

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
    }, 420);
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
    }, 420);
    timersRef.current.push(t);
  };

  const handleAddToInquiry = (item) => {
    const alreadyInCart = cart.some((c) => c.id === item.id);
    if (alreadyInCart) {
      updateQuantity(item.id, 1);
      setBloomingId(item.id);
      const t = setTimeout(() => {
        setBloomingId((curr) => (curr === item.id ? null : curr));
      }, 220);
      timersRef.current.push(t);
      return;
    }
    addToCart(item);
    setJustAddedId(item.id);
    const t = setTimeout(() => {
      setJustAddedId((curr) => (curr === item.id ? null : curr));
    }, 1000);
    timersRef.current.push(t);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submissionLock.current || !user?.id) return;
    setSubmitError('');
    const errors = {
      name: buyerInfo.name.trim() ? '' : 'Please enter your name.',
      company: buyerInfo.company.trim() ? '' : 'Please enter your company or brand.',
      email: !buyerInfo.email.trim()
        ? 'Please enter your corporate email.'
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerInfo.email.trim())
        ? 'Please enter a valid email address.'
        : '',
    };
    if (errors.name || errors.company || errors.email) {
      setFieldErrors(errors);
      return;
    }
    submissionLock.current = true;
    setSubmitting(true);
    try {
      const body = {
        buyer: {
          name: buyerInfo.name.trim(),
          company: buyerInfo.company.trim(),
          email: buyerInfo.email.trim().toLowerCase(),
          notes: buyerInfo.notes.trim(),
        },
        items: cart.map(({ id, quantity }) => ({ id, quantity })).sort((a, b) => a.id.localeCompare(b.id)),
      };
      const key = await inquirySubmissionKey(user.id, body, submissionCache);
      const saved = await api('/inquiries', {
        method: 'POST',
        headers: { 'Idempotency-Key': key, 'X-Account-Id': user.id },
        body,
      });
      setReceipt({ ...saved, accountId: user.id });
    } catch (error) {
      setSubmitError(error.message);
    } finally {
      submissionLock.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`drawer-backdrop ${isClosing ? 'is-closing' : ''}`}
      data-lenis-prevent
      onClick={() => setIsCartOpen(false)}
    >
      <aside
        className={`drawer-panel ${isClosing ? 'is-closing' : ''}`}
        aria-labelledby="wholesale-drawer-title"
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-header">
          <div className="drawer-title-lockup">
            <img src="/logo-mark.webp" alt="CK Logo" className="drawer-logo-img" />
            <h3 id="wholesale-drawer-title">{drawerTitle}</h3>
          </div>
          <button className="drawer-close" onClick={() => setIsCartOpen(false)}>✕</button>
        </div>

        {user && !showWishlist && (
          <nav className="drawer-inquiry-nav" aria-label="Wholesale inquiries">
            <button type="button" aria-pressed={!showHistory} onClick={() => {
              setReceipt(null);
              setDrawerView('inquiry');
            }}>Inquiry bag</button>
            <button type="button" aria-pressed={showHistory} onClick={() => setDrawerView('history')}>Inquiry history</button>
          </nav>
        )}
        {user && !showHistory && drawerListError && (
          <div className="drawer-empty" role="alert">
            <p>{drawerListError}</p>
            <button type="button" className="btn btn-primary" onClick={retryDrawerList}>Retry sync</button>
          </div>
        )}
        {!user ? (
          <div className="drawer-empty drawer-auth-gate">
            {showWishlist && wishlistItems.length > 0 && (
              <span className="drawer-saved-pill">
                {wishlistItems.length} {wishlistItems.length === 1 ? 'Liked Item' : 'Liked Items'} Saved
              </span>
            )}
            <h4>{showWishlist && wishlistItems.length > 0 ? 'Unlock Your Liked Items' : 'Login Required'}</h4>
            <p>
              {showWishlist && wishlistItems.length > 0
                ? `You have ${wishlistItems.length} liked ${wishlistItems.length === 1 ? 'item' : 'items'} in your list that can only be accessed after logging in with OTP verification.`
                : `Sign in to view your ${showWishlist ? 'wishlist' : 'wholesale inquiries'}.`}
            </p>
            <button
              type="button"
              className="btn btn-primary auth-submit-btn drawer-login-btn"
              onClick={() => {
                setIsCartOpen(false);
                requestProtectedAction(() => openCartDrawer(drawerView));
              }}
            >
              Login with OTP
            </button>
          </div>
        ) : showHistory ? (
          <InquiryHistory key={user.id} accountId={user.id} />
        ) : !showWishlist && receipt?.accountId === user.id ? (
          <div className="drawer-success" role="status">
            <h4>Inquiry received</h4>
            <p className="drawer-inquiry-reference">{receipt.reference}</p>
            <p>{INQUIRY_STATUS[receipt.status] || receipt.status}</p>
            <button type="button" className="drawer-mini-btn" onClick={() => setDrawerView('history')}>View inquiry history</button>
          </div>
        ) : drawerListLoading ? (
          <div className="drawer-empty" role="status">{showWishlist ? 'Loading your wishlist…' : 'Loading your inquiry bag…'}</div>
        ) : (showWishlist ? wishlistItems.length === 0 : !showInquirySection) ? (
          drawerListError ? null : <div className="drawer-empty">
            <p>{showWishlist ? 'Your wishlist is empty.' : 'Your inquiry bag is empty.'}</p>
            <p className="drawer-subtext">{showWishlist ? 'Tap the heart on a product to save it here.' : 'Add styles from your wishlist to request samples or a quote.'}</p>
          </div>
        ) : (
          <div className="drawer-content" data-lenis-prevent>
            {showWishlist && (
              <div className="drawer-wishlist-section">
                <h4 className="drawer-section-heading">Liked Items ({wishlistItems.length})</h4>
                <div className="drawer-items">
                  {wishlistItems.map((item) => {
                    const itemTitle = item.title || item.categoryName || 'Wholesale Item';
                    const displayTitle = item.brand ? `${item.brand} — ${itemTitle}` : itemTitle;
                    const isRemoving = removingWishlistIds.has(item.id);
                    const isInCart = cart.some((c) => c.id === item.id);
                    const isAdded = isInCart || justAddedId === item.id;
                    return (
                      <div key={item.id} className={`drawer-item ${isRemoving ? 'is-removing' : ''}`}>
                        <img
                          src={item.img || '/men1.webp'}
                          alt={displayTitle}
                          className="drawer-item-img"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/men1.webp';
                          }}
                        />
                        <div className="drawer-item-info">
                          <h5>{displayTitle}</h5>
                          <span className="drawer-item-meta">
                            {item.moq ? `MOQ ${item.moq}` : 'Wholesale Catalogue'}
                          </span>
                          <div className="drawer-wishlist-actions">
                            <button
                              type="button"
                              className="drawer-mini-btn"
                              onClick={() => {
                                if (standaloneLinks) window.location.assign(getProductPath(item));
                                else setSelectedProduct(item);
                                setIsCartOpen(false);
                              }}
                            >
                              View
                            </button>
                            <button
                              type="button"
                              className={`drawer-mini-btn drawer-mini-btn-primary ${isAdded ? 'is-added' : ''} ${bloomingId === item.id ? 'is-blooming' : ''}`}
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

            {!showWishlist && showInquirySection && (
              <div className={`drawer-inquiry-section ${isEmptyingInquiry ? 'is-emptying' : ''}`}>
                <h4 className="drawer-section-heading">Inquiry Bag ({cart.length})</h4>
                <div className="drawer-items">
                  {cart.map((item) => {
                    const isRemoving = removingCartIds.has(item.id);
                    const itemTitle = item.title || item.categoryName || 'Wholesale Item';
                    const displayTitle = item.brand ? `${item.brand} — ${itemTitle}` : itemTitle;
                    return (
                      <div key={item.id} className={`drawer-item ${isRemoving ? 'is-removing' : ''}`}>
                        <img src={item.img} alt={displayTitle} className="drawer-item-img" />
                        <div className="drawer-item-info">
                          <h5>{displayTitle}</h5>
                          <span className="drawer-item-meta">
                            {item.moq ? `MOQ ${item.moq}` : 'Wholesale Catalogue'}
                          </span>
                          <div className="drawer-item-qty">
                            <button onClick={() => updateQuantity(item.id, -1)}>−</button>
                            <SlotQuantity value={item.quantity} />
                            <button onClick={() => updateQuantity(item.id, 1)}>+</button>
                            <button className="drawer-item-del" onClick={() => handleAnimatedCartRemove(item.id)}>Remove</button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form className={`drawer-form ${isEmptyingInquiry ? 'is-emptying' : ''}`} onSubmit={handleSubmit} noValidate>
                  <h4>Buyer Details</h4>
                  <div className="drawer-field">
                    <input
                      type="text"
                      placeholder="Buyer / Merchandiser Name"
                      className={fieldErrors.name ? 'auth-input-error' : ''}
                      aria-invalid={Boolean(fieldErrors.name)}
                      value={buyerInfo.name}
                      onChange={(e) => {
                        setBuyerInfo({ ...buyerInfo, name: e.target.value });
                        if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                      }}
                    />
                    <div className={`auth-error-wrap ${fieldErrors.name ? 'is-open' : ''}`}>
                      <div className="auth-error-inner">
                        <p className="auth-error" role="alert">{fieldErrors.name}</p>
                      </div>
                    </div>
                  </div>
                  <div className="drawer-field">
                    <input
                      type="text"
                      placeholder="Company / Brand / Retailer"
                      className={fieldErrors.company ? 'auth-input-error' : ''}
                      aria-invalid={Boolean(fieldErrors.company)}
                      value={buyerInfo.company}
                      onChange={(e) => {
                        setBuyerInfo({ ...buyerInfo, company: e.target.value });
                        if (fieldErrors.company) setFieldErrors((prev) => ({ ...prev, company: '' }));
                      }}
                    />
                    <div className={`auth-error-wrap ${fieldErrors.company ? 'is-open' : ''}`}>
                      <div className="auth-error-inner">
                        <p className="auth-error" role="alert">{fieldErrors.company}</p>
                      </div>
                    </div>
                  </div>
                  <div className="drawer-field">
                    <input
                      type="email"
                      placeholder="Corporate Email"
                      className={fieldErrors.email ? 'auth-input-error' : ''}
                      aria-invalid={Boolean(fieldErrors.email)}
                      value={buyerInfo.email}
                      onChange={(e) => {
                        setBuyerInfo({ ...buyerInfo, email: e.target.value });
                        if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                      }}
                    />
                    <div className={`auth-error-wrap ${fieldErrors.email ? 'is-open' : ''}`}>
                      <div className="auth-error-inner">
                        <p className="auth-error" role="alert">{fieldErrors.email}</p>
                      </div>
                    </div>
                  </div>
                  <textarea
                    placeholder="Target Delivery Date, Port (FOB), or Custom Specs"
                    rows="3"
                    value={buyerInfo.notes}
                    onChange={(e) => setBuyerInfo({ ...buyerInfo, notes: e.target.value })}
                  ></textarea>
                  {submitError && <p className="auth-error" role="alert">{submitError}</p>}
                  <button type="submit" className="btn btn-primary drawer-submit-btn" disabled={submitting}>
                    <span>{submitting ? 'Submitting...' : 'Submit Wholesale Inquiry'}</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
