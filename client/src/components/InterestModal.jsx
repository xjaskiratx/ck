import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../i18n/LanguageProvider.js';
import { api } from '../utils/api';

const DWELL_MS = 10_000;
const DISMISS_RETRY_MS = 60_000;

const BUSINESS_TYPES = [
  { id: 'manufacturer', label: 'Manufacturer' },
  { id: 'retailer', label: 'Retailer' },
  { id: 'wholesaler', label: 'Wholesale Trader' },
];

const CATEGORY_OPTIONS = [
  { id: 'men', label: 'Men' },
  { id: 'women', label: 'Women' },
  { id: 'kids', label: 'Kids' },
  { id: 'all', label: 'All' },
];

const BUDGET_OPTIONS = [
  { id: 'below_75k', label: 'Below ₹75,000' },
  { id: '75k_125k', label: '₹75,000 – ₹1,25,000' },
  { id: '125k_175k', label: '₹1,25,000 – ₹1,75,000' },
  { id: '175k_225k', label: '₹1,75,000 – ₹2,25,000' },
  { id: 'above_225k', label: 'Above ₹2,25,000' },
];

function storageKey(userId) {
  return `ck_interest_submitted:${userId}`;
}

function defaultCategories(product, catalogueCategory) {
  const active = (product?.category || catalogueCategory || '').toLowerCase();
  return CATEGORY_OPTIONS.some((item) => item.id === active) ? [active] : [];
}

export default function InterestModal({ isCataloguePage, activeSection, catalogueCategory, catalogueSubcategory }) {
  const { t } = useLanguage();
  const { user, isAuthModalOpen, updateUser } = useAuth();
  const { selectedProduct, isCartOpen } = useCart();

  const isBuyer = Boolean(user && (!user.role || user.role === 'buyer'));
  const userId = isBuyer ? user.id : null;

  const [statusLoaded, setStatusLoaded] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [dismissCount, setDismissCount] = useState(0);
  const dismissedAtRef = useRef(0);

  const [name, setName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [subcategoryMap, setSubcategoryMap] = useState({});
  const [budgetRange, setBudgetRange] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || Object.keys(subcategoryMap).length > 0) return;
    const controller = new AbortController();
    api('/products/facets', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted && data?.subcategories) {
          setSubcategoryMap(data.subcategories);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [isOpen, subcategoryMap]);

  // Check if this buyer already submitted their interest profile
  useEffect(() => {
    setIsOpen(false);
    setDismissCount(0);
    dismissedAtRef.current = 0;
    if (!userId) {
      setSubmitted(false);
      setStatusLoaded(false);
      return;
    }
    try {
      if (localStorage.getItem(storageKey(userId)) === '1') {
        setSubmitted(true);
        setStatusLoaded(true);
        return;
      }
    } catch {
      // Ignore storage errors
    }
    const controller = new AbortController();
    setStatusLoaded(false);
    api('/auth/buyer-profile', { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        const done = Boolean(data?.submitted);
        setSubmitted(done);
        setStatusLoaded(true);
        if (done) {
          try {
            localStorage.setItem(storageKey(userId), '1');
          } catch {
            // Ignore storage errors
          }
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatusLoaded(true);
      });
    return () => controller.abort();
  }, [userId]);

  const activeCategory = selectedProduct?.category || catalogueCategory || '';
  const focusKey = selectedProduct
    ? `kind:${selectedProduct.category || selectedProduct.categoryName || selectedProduct.id}`
    : isCataloguePage
      ? `catalogue:${catalogueCategory || 'all'}:${catalogueSubcategory || 'all'}`
      : activeSection === 'catalogue' || activeSection === 'deals'
        ? `home:${activeSection}`
        : null;
  const latestContextRef = useRef({ selectedProduct, catalogueCategory, userName: user?.name || '' });
  latestContextRef.current = { selectedProduct, catalogueCategory, userName: user?.name || '' };

  // 10s dwell timer (or 60s retry after dismissal)
  useEffect(() => {
    if (!userId || !statusLoaded || submitted || isOpen || isAuthModalOpen || isCartOpen || !focusKey) {
      return;
    }
    let timerId;
    const schedule = () => {
      clearTimeout(timerId);
      if (document.hidden) return;
      const delay = dismissedAtRef.current
        ? Math.max(0, DISMISS_RETRY_MS - (Date.now() - dismissedAtRef.current))
        : DWELL_MS;
      timerId = setTimeout(() => {
        const ctx = latestContextRef.current;
        setName(ctx.userName);
        setCategories((prev) => (prev.length ? prev : defaultCategories(ctx.selectedProduct, ctx.catalogueCategory)));
        setError('');
        setIsOpen(true);
      }, delay);
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      clearTimeout(timerId);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [
    userId,
    statusLoaded,
    submitted,
    isOpen,
    isAuthModalOpen,
    isCartOpen,
    focusKey,
    dismissCount,
  ]);

  const handleDismiss = () => {
    dismissedAtRef.current = Date.now();
    setIsOpen(false);
    setDismissCount((c) => c + 1);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const activeCatsForSubs = categories.includes('all') ? ['men', 'women', 'kids'] : categories;
  const availableSubcategories = [...new Set(
    activeCatsForSubs.flatMap((catId) => subcategoryMap[catId] || [])
  )].sort();

  const toggleCategory = (id) => {
    setCategories((prev) => {
      let next;
      if (id === 'all') {
        next = prev.includes('all') ? [] : ['all'];
      } else {
        const base = prev.filter((item) => item !== 'all');
        next = base.includes(id) ? base.filter((item) => item !== id) : [...base, id];
      }
      const allowedCats = next.includes('all') ? ['men', 'women', 'kids'] : next;
      const allowedSubs = new Set(allowedCats.flatMap((catId) => subcategoryMap[catId] || []));
      setSubcategories((subs) => subs.filter((s) => allowedSubs.has(s)));
      return next;
    });
    setError('');
  };

  const toggleSubcategory = (name) => {
    setSubcategories((prev) => (prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!businessType) {
      setError('Please select who you are.');
      return;
    }
    if (!categories.length) {
      setError('Please choose at least one category.');
      return;
    }
    if (!budgetRange) {
      setError('Please select your budget range.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const combined = [...new Set([...categories, ...subcategories])].slice(0, 20);
      const result = await api('/auth/buyer-profile', {
        method: 'PUT',
        body: {
          name: trimmedName,
          businessType,
          interestedCategories: combined,
          budgetRange,
        },
      });
      if (result?.name) updateUser({ name: result.name });
      setSubmitted(true);
      setIsOpen(false);
      try {
        localStorage.setItem(storageKey(userId), '1');
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      setError(err.message || 'Could not save your preferences. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop open auth-modal-backdrop interest-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="interestModalTitle"
      onClick={handleDismiss}
    >
      <div
        className="modal-card auth-modal-card interest-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close"
          onClick={handleDismiss}
          aria-label={t('Close')}
        >
          ✕
        </button>

        <form className="auth-form auth-step-fade interest-form" onSubmit={handleSubmit} noValidate>
          <div className="interest-header">
            <h3 className="modal-title" id="interestModalTitle">
              {t('Are you interested?')}
            </h3>
            <p className="interest-subtitle">
              {activeCategory
                ? t('Tell us a little about your requirement so we can share the best wholesale options.')
                : t('Share your buying preferences for faster wholesale quotes.')}
            </p>
          </div>

          <div className="interest-scroll-body" data-lenis-prevent>
            <div className="auth-field">
              <label htmlFor="interest-name" className="auth-label">
                {t('Full Name')}
              </label>
              <input
                id="interest-name"
                type="text"
                className="auth-input"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                maxLength={120}
                required
              />
            </div>

            <div className="auth-field">
              <span className="auth-label">{t('I am a')}</span>
              <div className="interest-chip-group" role="radiogroup" aria-label={t('I am a')}>
                {BUSINESS_TYPES.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    role="radio"
                    aria-checked={businessType === type.id}
                    className={`interest-chip${businessType === type.id ? ' active' : ''}`}
                    onClick={() => {
                      setBusinessType(type.id);
                      setError('');
                    }}
                  >
                    {t(type.label)}
                  </button>
                ))}
              </div>
            </div>

            <div className="auth-field">
              <span className="auth-label">{t('Categories most interested in')}</span>
              <div className="interest-chip-group" role="group" aria-label={t('Categories most interested in')}>
                {CATEGORY_OPTIONS.map((cat) => {
                  const selected = categories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={selected}
                      className={`interest-chip${selected ? ' active' : ''}`}
                      onClick={() => toggleCategory(cat.id)}
                    >
                      {t(cat.label)}
                    </button>
                  );
                })}
              </div>
            </div>

            {availableSubcategories.length > 0 && (
              <div className="auth-field">
                <span className="auth-label">{t('Sub-categories')}</span>
                <div className="interest-chip-group" role="group" aria-label={t('Sub-categories')}>
                  {availableSubcategories.map((sub) => {
                    const selected = subcategories.includes(sub);
                    return (
                      <button
                        key={sub}
                        type="button"
                        aria-pressed={selected}
                        className={`interest-chip${selected ? ' active' : ''}`}
                        onClick={() => toggleSubcategory(sub)}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="interest-budget" className="auth-label">
                {t('Budget range')}
              </label>
              <select
                id="interest-budget"
                className="auth-input interest-select"
                value={budgetRange}
                onChange={(e) => {
                  setBudgetRange(e.target.value);
                  setError('');
                }}
                required
              >
                <option value="">{t('Select budget range')}</option>
                {BUDGET_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {t(opt.label)}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <p className="auth-error" role="alert">
                {t(error)}
              </p>
            )}
          </div>

          <div className="interest-actions">
            <button
              type="submit"
              className="btn btn-primary auth-submit-btn"
              disabled={saving}
            >
              {saving ? t('Saving…') : t('Submit Preferences')}
            </button>
            <button
              type="button"
              className="interest-dismiss-btn"
              onClick={handleDismiss}
            >
              {t('Maybe later')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
