import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../i18n/LanguageProvider.js';
import { api } from '../utils/api';

const TIME_SLOTS = ['10:00 AM', '11:30 AM', '01:00 PM', '03:00 PM', '05:00 PM', '06:30 PM'];
const CHAT_STORAGE_KEY = 'ck_assistant_chat';
const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'bot',
  text: 'Welcome to Chaman Knit! Ask me about any product, ask me to add or remove items from your wishlist or inquiry bag, or book a meeting with our team.',
  products: [],
};

function readStoredMessages() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(CHAT_STORAGE_KEY));
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Ignore storage errors
  }
  return [WELCOME_MESSAGE];
}

const QUICK_PROMPTS = [
  { id: 'men', label: 'Men’s pullovers', query: 'Show men pullovers' },
  { id: 'deals', label: 'Hot deals', query: 'Show hot deals' },
  { id: 'bag', label: 'My inquiry bag', query: "What's in my inquiry bag?" },
  { id: 'meeting', label: 'Book a meeting', query: 'Book a meeting' },
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function AssistantWidget() {
  const { t, language } = useLanguage();
  const { user, requestProductView } = useAuth();
  const {
    cart,
    wishlist,
    wishlistItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    toggleWishlist,
    openCartDrawer,
    canUseBuyerTools,
    setSelectedProduct,
  } = useCart();

  const [isOpen, setIsOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const closeTimerRef = useRef(null);

  const openPanel = () => {
    clearTimeout(closeTimerRef.current);
    setClosing(false);
    setIsOpen(true);
  };

  const closePanel = () => {
    if (!isOpen || closing) return;
    setClosing(true);
    closeTimerRef.current = setTimeout(() => {
      setIsOpen(false);
      setClosing(false);
    }, 192);
  };

  useEffect(() => () => clearTimeout(closeTimerRef.current), []);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showMeetingForm, setShowMeetingForm] = useState(false);
  const [meetingSaving, setMeetingSaving] = useState(false);
  const [meetingError, setMeetingError] = useState('');
  const [meetingForm, setMeetingForm] = useState({
    name: '',
    phone: '',
    company: '',
    preferredDate: todayIso(),
    preferredTime: TIME_SLOTS[1],
    meetingType: 'phone_call',
    notes: '',
  });

  const [messages, setMessages] = useState(readStoredMessages);

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-50)));
    } catch {
      // Ignore storage errors
    }
  }, [messages]);

  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (user) {
      setMeetingForm((prev) => ({
        ...prev,
        name: prev.name || user.name || '',
        phone: prev.phone || (user.phone ? user.phone.replace(/^\+91/, '') : ''),
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!isOpen) return;
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    const timer = setTimeout(() => inputRef.current?.focus(), 120);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closePanel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, messages.length, showMeetingForm]);

  const applyActions = (actions = []) => {
    for (const action of actions) {
      if (action.type === 'open_meeting_form') {
        setShowMeetingForm(true);
        setMeetingError('');
        continue;
      }
      if (!canUseBuyerTools) continue;
      if (action.type === 'open_bag') {
        openCartDrawer('cart');
      } else if (action.type === 'wishlist_add' && action.product?.id) {
        if (!wishlist.has(action.product.id)) toggleWishlist(action.product);
      } else if (action.type === 'wishlist_remove' && action.product?.id) {
        if (wishlist.has(action.product.id)) toggleWishlist(action.product);
      } else if (action.type === 'bag_add' && action.product?.id) {
        const already = cart.find((item) => item.id === action.product.id);
        const qty = Math.max(1, Number(action.quantity) || 1);
        if (already) {
          updateQuantity(action.product.id, qty);
        } else {
          addToCart(action.product);
          if (qty > 1) updateQuantity(action.product.id, qty - 1);
        }
      } else if (action.type === 'bag_remove' && action.product?.id) {
        removeFromCart(action.product.id);
      }
    }
  };

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;
    if (!textOverride) setInput('');

    if (/^(?:please\s+)?(?:clear|reset|empty|wipe|clean)(?:\s+(?:the|this|my))?(?:\s+(?:chat|history|messages|conversation))?$/i.test(text)
      || /चैट\s*(?:साफ|हटा|मिटा)/i.test(text)) {
      setMessages([WELCOME_MESSAGE]);
      setShowMeetingForm(false);
      try {
        sessionStorage.removeItem(CHAT_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      return;
    }

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    setSending(true);

    try {
      const data = await api('/assistant/chat', {
        method: 'POST',
        body: {
          message: text,
          language,
          cart: cart.map(({ id, title, brand, artNo, quantity }) => ({ id, title, brand, artNo, quantity })),
          wishlist: wishlistItems.map(({ id, title, brand, artNo }) => ({ id, title, brand, artNo })),
        },
      });
      applyActions(data.actions);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: 'bot',
          text: data.reply || '',
          products: data.products || [],
          exploreUrl: data.exploreUrl || '',
          exploreLabel: data.exploreLabel || '',
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'bot',
          text: err.message || t('Something went wrong. Please try again.'),
          products: [],
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleBookMeeting = async (e) => {
    e.preventDefault();
    if (meetingSaving) return;
    setMeetingSaving(true);
    setMeetingError('');
    try {
      const result = await api('/assistant/meetings', {
        method: 'POST',
        body: meetingForm,
      });
      setShowMeetingForm(false);
      const confirmText = language === 'hi'
        ? `आपकी मीटिंग बुक हो गई है (${result.reference}) — ${result.preferredDate}, ${result.preferredTime}। हमारी टीम आपसे संपर्क करेगी।`
        : `Meeting confirmed (${result.reference}) for ${result.preferredDate} at ${result.preferredTime}. Our wholesale team will connect with you!`;
      setMessages((prev) => [...prev, { id: `m-${Date.now()}`, role: 'bot', text: confirmText, products: [] }]);
    } catch (err) {
      setMeetingError(err.message || t('Could not schedule meeting. Check your details.'));
    } finally {
      setMeetingSaving(false);
    }
  };

  return (
    <aside className="whatsapp-widget-wrap assistant-widget-wrap" aria-label={t('Chaman Knit AI Assistant')}>
      {isOpen && (
        <section
          className={`assistant-panel${closing ? ' is-closing' : ''}`}
          role="dialog"
          aria-label={t('Chaman Knit AI Assistant')}
        >
          <header className="assistant-header">
            <div className="assistant-header-info">
              <span className="assistant-status-dot" aria-hidden="true" />
              <div>
                <h3 className="assistant-title">{t('Chaman Knit AI')}</h3>
                <p className="assistant-subtitle">{t('Products · Wishlist · Bag · Meetings')}</p>
              </div>
            </div>
            <button
              type="button"
              className="assistant-close-btn"
              onClick={closePanel}
              aria-label={t('Close')}
            >
              ✕
            </button>
          </header>

          <div className="assistant-quick-row">
            {QUICK_PROMPTS.map((chip) => (
              <button
                key={chip.id}
                type="button"
                className="assistant-quick-chip"
                onClick={() => {
                  if (chip.id === 'meeting') {
                    setShowMeetingForm(true);
                    setMeetingError('');
                  } else {
                    void sendMessage(t(chip.label));
                  }
                }}
              >
                {t(chip.label)}
              </button>
            ))}
          </div>

          <div className="assistant-messages" ref={scrollRef} data-lenis-prevent>
            {messages.map((msg) => (
              <div key={msg.id} className={`assistant-msg is-${msg.role}`}>
                <div className="assistant-bubble">
                  {msg.text && (
                    <p className="assistant-msg-text">
                      {msg.id === 'welcome' ? t(msg.text) : msg.text}
                    </p>
                  )}
                  {msg.products?.length > 0 && (
                    <div className="assistant-products">
                      {msg.products.map((prod) => {
                        const liked = wishlist.has(prod.id);
                        const inBag = cart.some((c) => c.id === prod.id);
                        return (
                          <div key={prod.id} className="assistant-product-card">
                            <button
                              type="button"
                              className="assistant-product-link"
                              onClick={() => {
                                requestProductView(prod, (item) => {
                                  setSelectedProduct(item);
                                  closePanel();
                                });
                              }}
                            >
                              <img
                                src={prod.img || '/men1.webp'}
                                alt={`${prod.brand || ''} ${prod.title || ''}`.trim()}
                                width="44"
                                height="56"
                                loading="lazy"
                              />
                              <div className="assistant-product-meta">
                                <span className="assistant-product-brand">{prod.brand}</span>
                                <strong className="assistant-product-title">
                                  {prod.title}
                                </strong>
                                {(prod.rate || prod.moq) && (
                                  <span className="assistant-product-spec">
                                    {prod.rate ? `₹${prod.rate}` : ''}{prod.rate && prod.moq ? ' · ' : ''}{prod.moq || ''}
                                  </span>
                                )}
                              </div>
                            </button>
                            {canUseBuyerTools && (
                              <div className="assistant-product-actions">
                                <button
                                  type="button"
                                  className={`assistant-mini-btn${liked ? ' is-active' : ''}`}
                                  aria-label={liked ? t('Remove from wishlist') : t('Add to wishlist')}
                                  title={liked ? t('Remove from wishlist') : t('Add to wishlist')}
                                  onClick={() => toggleWishlist(prod)}
                                >
                                  ♥
                                </button>
                                <button
                                  type="button"
                                  className={`assistant-mini-btn${inBag ? ' is-active' : ''}`}
                                  aria-label={inBag ? t('Add one more to bag') : t('Add to inquiry bag')}
                                  title={inBag ? t('Add one more to bag') : t('Add to inquiry bag')}
                                  onClick={() => addToCart(prod)}
                                >
                                  + {t('Bag')}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {msg.exploreUrl && (
                    <a
                      href={msg.exploreUrl}
                      className="assistant-explore-btn"
                      onClick={closePanel}
                    >
                      {msg.exploreLabel || t('Explore more')} →
                    </a>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="assistant-msg is-bot">
                <div className="assistant-bubble assistant-typing">
                  <span></span><span></span><span></span>
                </div>
              </div>
            )}

            {showMeetingForm && (
              <form className="assistant-meeting-card" onSubmit={handleBookMeeting}>
                <div className="assistant-meeting-head">
                  <strong>{t('Book a meeting')}</strong>
                  <button
                    type="button"
                    className="assistant-meeting-close"
                    onClick={() => setShowMeetingForm(false)}
                    aria-label={t('Close')}
                  >
                    ✕
                  </button>
                </div>
                <input
                  type="text"
                  className="auth-input"
                  placeholder={t('Full Name')}
                  value={meetingForm.name}
                  onChange={(e) => setMeetingForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
                <input
                  type="tel"
                  className="auth-input"
                  placeholder={t('10-digit mobile number')}
                  value={meetingForm.phone}
                  onChange={(e) => setMeetingForm((p) => ({ ...p, phone: e.target.value }))}
                  required
                />
                <div className="assistant-meeting-row">
                  <input
                    type="date"
                    className="auth-input"
                    min={todayIso()}
                    value={meetingForm.preferredDate}
                    onChange={(e) => setMeetingForm((p) => ({ ...p, preferredDate: e.target.value }))}
                    required
                  />
                  <select
                    className="auth-input"
                    value={meetingForm.preferredTime}
                    onChange={(e) => setMeetingForm((p) => ({ ...p, preferredTime: e.target.value }))}
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>
                <select
                  className="auth-input"
                  value={meetingForm.meetingType}
                  onChange={(e) => setMeetingForm((p) => ({ ...p, meetingType: e.target.value }))}
                >
                  <option value="phone_call">{t('Phone call')}</option>
                  <option value="video_call">{t('Video call')}</option>
                  <option value="showroom_visit">{t('Showroom visit (Ludhiana)')}</option>
                </select>
                <input
                  type="text"
                  className="auth-input"
                  placeholder={t('Company or notes (optional)')}
                  value={meetingForm.notes}
                  onChange={(e) => setMeetingForm((p) => ({ ...p, notes: e.target.value }))}
                />
                {meetingError && <p className="auth-error" role="alert">{meetingError}</p>}
                <button type="submit" className="btn btn-primary assistant-meeting-submit" disabled={meetingSaving}>
                  {meetingSaving ? t('Scheduling…') : t('Confirm meeting')}
                </button>
              </form>
            )}
          </div>

          <form
            className="assistant-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
          >
            <input
              ref={inputRef}
              type="text"
              className="assistant-input"
              placeholder={t('Ask about products, bag, wishlist, or meetings…')}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={500}
            />
            <button
              type="submit"
              className="assistant-send-btn"
              disabled={sending || !input.trim()}
              aria-label={t('Send')}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={`whatsapp-widget-btn assistant-launcher-btn${isOpen && !closing ? ' is-open' : ''}`}
        aria-label={t('Ask AI Assistant')}
        aria-expanded={isOpen && !closing}
        title={t('Ask AI Assistant')}
        onClick={() => (isOpen && !closing ? closePanel() : openPanel())}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <span className="whatsapp-pulse-ring assistant-pulse-ring" aria-hidden="true" />
        <span className="whatsapp-pulse-ring-glow assistant-pulse-ring-glow" aria-hidden="true" />

        {isOpen && !closing ? (
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          <img
            src="/chaman_knit_diamond_logo.webp"
            alt=""
            className="assistant-launcher-logo"
            width="44"
            height="44"
          />
        )}

        {(!isOpen || closing) && (
          <span className={`whatsapp-widget-tooltip assistant-tooltip${isHovered ? ' is-visible' : ''}`}>
            {t('Ask AI Assistant')}
          </span>
        )}
      </button>
    </aside>
  );
}
