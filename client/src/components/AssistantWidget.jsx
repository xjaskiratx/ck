import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../i18n/LanguageProvider.js';
import { api } from '../utils/api';
import { business } from '../data/siteConfig';
import { trackEvent } from '../utils/visitAnalytics';
import { productThumb, productImageFallback } from '../utils/productImage';

const TIME_SLOTS = ['10:00 AM', '11:30 AM', '01:00 PM', '03:00 PM', '05:00 PM', '06:30 PM'];

// Chat buttons may only open pages on this site ("/catalogue?…"), never another site or "//host".
const isSiteLink = (href) => typeof href === 'string' && href.startsWith('/') && !href.startsWith('//');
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

// Chips send questions the WhatsApp bots' training already answers, so replies are instant.
const QUICK_PROMPTS = [
  { id: 'men', label: 'Men’s pullovers', query: 'gents pullover rate' },
  { id: 'moq', label: 'Minimum order', query: 'minimum order kitna hai' },
  { id: 'discount', label: 'Discount', query: 'discount kitna milega' },
  { id: 'delivery', label: 'Delivery', query: 'delivery kitne din me hoti hai' },
  { id: 'bag', label: 'My inquiry bag', query: "What's in my inquiry bag?" },
  { id: 'meeting', label: 'Book a meeting', query: 'Book a meeting' },
];

// Bot replies use WhatsApp-style *bold* and plain links; show them as bold text and real links.
const BOT_TOKEN = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|https?:\/\/[^\s)]+|chamanknit\.com\/catalogue[^\s)]*)/g;
function formatBotText(text) {
  return String(text || '').split(BOT_TOKEN).map((part, i) => {
    if (!part) return null;
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (/^\*[^*]+\*$/.test(part)) return <strong key={i}>{part.slice(1, -1)}</strong>;
    if (/^chamanknit\.com\/catalogue/.test(part)) return <a key={i} href={part.replace(/^chamanknit\.com/, '')}>{part}</a>;
    if (/^https?:\/\//.test(part)) return <a key={i} href={part} target="_blank" rel="noopener noreferrer">{part.replace(/^https?:\/\/(www\.)?/, '')}</a>;
    return part;
  });
}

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
  const isCapped = Boolean(messages.some((m) => m.capped));
  const lastBotWhatsApp = [...messages].reverse().find((m) => m.whatsappUrl);
  const fallbackWhatsAppUrl = lastBotWhatsApp?.whatsappUrl || business.whatsapp;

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
    const nextHistory = [...messages, userMsg]
      .filter((m) => m.id !== 'welcome' && m.text)
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));
    const turnCount = messages.filter((m) => m.role === 'user').length + 1;
    const lastWithProducts = [...messages].reverse().find((m) => Array.isArray(m.products) && m.products.length > 0);

    setMessages((prev) => [...prev, userMsg]);
    setSending(true);

    try {
      const data = await api('/assistant/chat', {
        method: 'POST',
        body: {
          message: text,
          language,
          turnCount,
          history: nextHistory,
          lastProducts: lastWithProducts?.products || [],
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
          links: Array.isArray(data.links) ? data.links : [],
          whatsappUrl: data.whatsappUrl || '',
          whatsappLabel: data.whatsappLabel || '',
          capped: Boolean(data.capped),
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

          {!isCapped && (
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
                      void sendMessage(language === 'hi' ? t(chip.label) : chip.query);
                    }
                  }}
                >
                  {t(chip.label)}
                </button>
              ))}
            </div>
          )}

          <div className="assistant-messages" ref={scrollRef} data-lenis-prevent>
            {messages.map((msg) => (
              <div key={msg.id} className={`assistant-msg is-${msg.role}`}>
                <div className="assistant-bubble">
                  {msg.text && (
                    <p className="assistant-msg-text">
                      {msg.id === 'welcome' ? t(msg.text) : msg.role === 'bot' ? formatBotText(msg.text) : msg.text}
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
                                src={productThumb(prod.img) || '/men1.webp'}
                                alt={`${prod.brand || ''} ${prod.title || ''}`.trim()}
                                width="44"
                                height="56"
                                loading="lazy"
                                onError={productImageFallback(prod.img)}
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
                  {Array.isArray(msg.links) && msg.links.some((link) => isSiteLink(link?.href)) && (
                    <div className="assistant-link-row">
                      {msg.links.filter((link) => isSiteLink(link?.href)).map((link) => (
                        <a key={`${link.href}|${link.label}`} href={link.href} className="assistant-link-chip" onClick={closePanel}>
                          {link.label} →
                        </a>
                      ))}
                    </div>
                  )}
                  {isSiteLink(msg.exploreUrl) && (
                    <a
                      href={msg.exploreUrl}
                      className="assistant-explore-btn"
                      onClick={closePanel}
                    >
                      {msg.exploreLabel || t('Explore more')} →
                    </a>
                  )}
                  {typeof msg.whatsappUrl === 'string' && msg.whatsappUrl.startsWith('https://wa.me/') && (
                    <a
                      href={msg.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="assistant-whatsapp-btn"
                      onClick={() => trackEvent('whatsapp_click')}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" />
                      </svg>
                      <span>{msg.whatsappLabel || t('Continue on WhatsApp (+91 98779 95203)')}</span>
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

          {isCapped ? (
            <div className="assistant-capped-bar">
              <a
                href={fallbackWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="assistant-whatsapp-btn is-primary"
                onClick={() => trackEvent('whatsapp_click')}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" />
                </svg>
                <span>{lastBotWhatsApp?.whatsappLabel || t('Continue on WhatsApp (+91 98779 95203)')}</span>
              </a>
              <button
                type="button"
                className="assistant-reset-btn"
                onClick={() => {
                  setMessages([WELCOME_MESSAGE]);
                  setShowMeetingForm(false);
                  try {
                    sessionStorage.removeItem(CHAT_STORAGE_KEY);
                  } catch {
                    // Ignore storage errors
                  }
                }}
              >
                {t('New chat')}
              </button>
            </div>
          ) : (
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
          )}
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
