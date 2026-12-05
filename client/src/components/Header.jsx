import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useState, useRef, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { catalogueLabel, catalogueSearch } from '../i18n/catalogueLanguage';
import BrandLogo from './BrandLogo';
import { INQUIRY_STATUS } from '../data/inquiries';

const SEARCH_WORDS = [
  'Merino Wool Sweaters',
  '450 GSM Heavy Fleece',
  'Cashmere Cardigans',
  'Ribbed Crewneck Knits',
  'Cotton Jacquard Pullovers',
  'Oversized Drop-Shoulder Knits',
  'Waffle Knit Thermal Henleys',
];

const MOBILE_SEARCH_WORDS = [
  'Pullovers',
  'Bastion',
  'Cardigans',
  'Cosmo BC9',
  'Sweatshirts',
  'Sweet Teens',
  'Thermals',
  'Free Mind',
  'Track Suits',
  'Anti Culture',
];

const MOBILE_SEARCH_WORDS_HI = [
  'पुलओवर',
  'Bastion',
  'कार्डिगन',
  'Cosmo BC9',
  'स्वेटशर्ट',
  'Sweet Teens',
  'थर्मल',
  'Free Mind',
  'ट्रैक सूट',
  'Anti Culture',
];

const TRENDING_SEARCHES = [
  '100% Merino Wool',
  '450 GSM Heavy Fleece',
  'Cashmere Cardigans',
  'Ribbed Crewnecks',
  'Cotton Jacquards',
  'Oversized Pullovers',
];

// Isolated typewriter text subcomponent to avoid re-rendering entire Header on every character tick
const TypewriterText = React.memo(function TypewriterText({ isMobile = false }) {
  const { t, language } = useLanguage();
  const [wordIndex, setWordIndex] = useState(0);
  const [displayText, setDisplayText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const words = isMobile
    ? (language === 'hi' ? MOBILE_SEARCH_WORDS_HI : MOBILE_SEARCH_WORDS)
    : SEARCH_WORDS;
  const shouldAnimate = isMobile || language === 'en';

  useEffect(() => {
    setDisplayText('');
    setIsDeleting(false);
    setWordIndex(0);
  }, [isMobile, language]);

  useEffect(() => {
    if (!shouldAnimate) return;
    const fullWord = words[wordIndex % words.length];
    let timer;

    if (!isDeleting) {
      if (displayText.length < fullWord.length) {
        timer = setTimeout(() => {
          setDisplayText(fullWord.slice(0, displayText.length + 1));
        }, 75);
      } else {
        timer = setTimeout(() => {
          setIsDeleting(true);
        }, 1800);
      }
    } else {
      if (displayText.length > 0) {
        timer = setTimeout(() => {
          setDisplayText(displayText.slice(0, -1));
        }, 38);
      } else {
        timer = setTimeout(() => {
          setIsDeleting(false);
          setWordIndex((prev) => (prev + 1) % words.length);
        }, 300);
      }
    }

    return () => clearTimeout(timer);
  }, [displayText, isDeleting, shouldAnimate, wordIndex, words]);

  return (
    <div className="search-typewriter-text" aria-hidden="true">
      {!isMobile && <span className="typewriter-prefix">{t("Search")}</span>}
      {shouldAnimate && <>
        {!isMobile && <span className="typewriter-quote">"</span>}
        <span className="typewriter-word">{displayText}</span>
        <span className="typewriter-cursor">|</span>
        {!isMobile && <span className="typewriter-quote">"</span>}
      </>}
    </div>
  );
});

export default function Header({ scrollToCategory, scrollToSection, openCataloguePage, onInquirySearch, inquiryDateParams = '', workspace = false }) {
  const { t, language, setLanguage } = useLanguage();
  const { wishlistItems, openCartDrawer, canUseBuyerTools } = useCart();
  const wishlistCount = wishlistItems?.length || 0;
  const { user, openAuthModal } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileClosing, setMobileClosing] = useState(false);
  const [langSubmenuOpen, setLangSubmenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.matchMedia('(max-width: 768px)').matches : false));
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState(null);
  const drawerRef = useRef(null);
  const drawerSheetRef = useRef(null);
  const drawerCloseTimerRef = useRef(null);
  const drawerDragRef = useRef({ active: false, startY: 0, deltaY: 0 });
  const trimmed = searchQuery.trim();
  const inquiryMode = Boolean(onInquirySearch);
  const canViewQueue = ['staff', 'admin'].includes(user?.role);
  const showSearch = true;
  const accountId = inquiryMode ? (canViewQueue ? user.id : null) : user?.id || null;

  const closeMobileDrawer = React.useCallback(() => {
    const dialog = drawerRef.current;
    if (!dialog || !dialog.open || mobileClosing) {
      setMobileOpen(false);
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dialog.close();
      setMobileOpen(false);
      setMobileClosing(false);
      return;
    }
    setMobileClosing(true);
    clearTimeout(drawerCloseTimerRef.current);
    drawerCloseTimerRef.current = setTimeout(() => {
      if (drawerSheetRef.current) {
        drawerSheetRef.current.style.transform = '';
      }
      if (drawerRef.current?.open) drawerRef.current.close();
      setMobileOpen(false);
      setMobileClosing(false);
    }, 260);
  }, [mobileClosing]);

  const openMobileDrawer = () => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    clearTimeout(drawerCloseTimerRef.current);
    setMobileClosing(false);
    setLangSubmenuOpen(false);
    setIsSearchActive(false);
    if (drawerSheetRef.current) {
      drawerSheetRef.current.style.transform = '';
    }
    if (!dialog.open) {
      dialog.showModal();
    }
    setMobileOpen(true);
  };

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const onChange = (e) => {
      setIsMobile(e.matches);
      if (!e.matches && drawerRef.current?.open) {
        drawerRef.current.close();
        setMobileOpen(false);
        setMobileClosing(false);
      }
    };
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => {
      mq.removeEventListener('change', onChange);
      clearTimeout(drawerCloseTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isSearchActive || !trimmed || !accountId) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      const path = inquiryMode ? '/staff/inquiries' : '/products/suggestions';
      const params = new URLSearchParams(inquiryDateParams);
      params.set('q', inquiryMode ? trimmed : catalogueSearch(trimmed));
      api(`${path}?${params}`, {
        signal: controller.signal,
        headers: accountId ? { 'X-Account-Id': accountId } : undefined,
      })
        .then((result) => { if (!controller.signal.aborted) setSuggestions({ ...result, query: trimmed, accountId, inquiryDateParams }); })
        .catch(() => { if (!controller.signal.aborted) setSuggestions({ query: trimmed, accountId, inquiryDateParams, error: true }); });
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isSearchActive, trimmed, inquiryMode, accountId, inquiryDateParams]);

  const searchInputRef = useRef(null);
  const searchContainerRef = useRef(null);

  // Click outside listener to dismiss the expanded dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setIsSearchActive(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  // Support Escape key to dismiss active search
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if (e.key === 'Escape' && isSearchActive) {
        setIsSearchActive(false);
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isSearchActive]);

  const handleCatalogueClick = (e) => {
    e.preventDefault();
    if (scrollToSection) scrollToSection('catalogue');
    closeMobileDrawer();
    setIsSearchActive(false);
  };

  const handleContactClick = () => {
    closeMobileDrawer();
    setIsSearchActive(false);
  };

  const handleDrawerTouchStart = (e) => {
    const sheet = drawerSheetRef.current;
    if (!sheet || e.touches.length !== 1) return;
    drawerDragRef.current = { active: true, startY: e.touches[0].clientY, deltaY: 0 };
    sheet.style.transition = 'none';
  };

  const handleDrawerTouchMove = (e) => {
    const drag = drawerDragRef.current;
    const sheet = drawerSheetRef.current;
    if (!drag.active || !sheet || e.touches.length !== 1) return;
    const dy = e.touches[0].clientY - drag.startY;
    // Allow upward drag to dismiss, damped downward rubber-band
    const clamped = dy < 0 ? dy : Math.min(28, dy * 0.2);
    drag.deltaY = dy;
    sheet.style.transform = `translateY(${clamped}px)`;
  };

  const handleDrawerTouchEnd = () => {
    const drag = drawerDragRef.current;
    const sheet = drawerSheetRef.current;
    if (!drag.active || !sheet) return;
    drag.active = false;
    sheet.style.transition = '';
    if (drag.deltaY < -48) {
      closeMobileDrawer();
    } else {
      sheet.style.transform = '';
    }
  };

  const handleTrendingClick = (term) => {
    setSearchQuery(term);
    searchInputRef.current?.focus();
  };

  const handleCloseSearch = () => {
    setIsSearchActive(false);
    setSearchQuery('');
  };

  const handleUniversalCrossClick = () => {
    if (searchQuery) {
      setSearchQuery('');
      searchInputRef.current?.focus();
    } else {
      handleCloseSearch();
    }
  };

  const result = suggestions?.query === trimmed && suggestions.accountId === accountId &&
    suggestions.inquiryDateParams === inquiryDateParams ? suggestions : null;
  const matchingProducts = result?.products || [];
  const matchingBrands = result?.brands || [];

  const hasResults = matchingProducts.length > 0 || matchingBrands.length > 0;

  const handleSelectProduct = (product) => {
    if (openCataloguePage) openCataloguePage(product?.title || product?.brand || '');
    handleCloseSearch();
  };

  const handleSelectBrand = (brandName) => {
    if (openCataloguePage) openCataloguePage(brandName);
    handleCloseSearch();
  };

  return (
    <>
      <header className={`header${inquiryMode || workspace ? ' staff-header' : ''}`} id="header">
      {/* Soft feathered backdrop blur */}
      <div className="header-backdrop" aria-hidden="true" />

      {/* Brand logo on the LEFT - always on one line */}
      <BrandLogo />

      {/* Center Search Bar with constant typing animation & combined unified dropdown */}
      {showSearch && <div
        className={`navbar-search-container ${isSearchActive ? 'is-active' : ''}`}
        ref={searchContainerRef}
        role="search"
      >
        <div className="navbar-search-panel">
          <div className="navbar-search-box">
          <span className="search-bar-icon" aria-hidden="true">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>

          <input
            ref={searchInputRef}
            type="text"
            className="navbar-search-input"
            value={searchQuery}
            maxLength={120}
            onFocus={() => setIsSearchActive(true)}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              const submit = inquiryMode ? (accountId ? onInquirySearch : null) : openCataloguePage;
              if (e.key !== 'Enter' || e.nativeEvent.isComposing || !trimmed || !submit) return;
              e.preventDefault();
              submit(trimmed);
              handleCloseSearch();
              searchInputRef.current?.blur();
            }}
            placeholder={inquiryMode ? t("Search inquiries") : isSearchActive ? t("Search knitwear, GSM, fabrics, brands...") : ''}
            aria-label={inquiryMode ? t("Search inquiries") : t("Search wholesale catalogue")}
          />

          {/* Typing and backspacing placeholder animation when inactive & empty */}
          {!inquiryMode && !isSearchActive && !searchQuery && <TypewriterText isMobile={isMobile} />}

          <button
            type="button"
            className={`search-close-cross-btn ${isSearchActive || searchQuery ? 'is-visible' : ''}`}
            onClick={handleUniversalCrossClick}
            aria-label={searchQuery ? t("Clear search text") : t("Close search")}
            title={searchQuery ? t("Clear search text") : t("Close search (Esc)")}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Smooth Collapsible Bottom Section: Slides down and up like an opening/closing div */}
        <div
          className={`search-dropdown-collapsible ${isSearchActive ? 'is-open' : ''}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="search-dropdown-inner">
            <div className="search-results-dropdown">
              {inquiryMode ? (
                <div className="search-dropdown-section">
                  <span className="search-dropdown-header">{t("Inquiries")}</span>
                  {accountId && result?.items?.length > 0 ? result.items.slice(0, 6).map((inquiry) => (
                    <button key={inquiry._id} type="button" className="search-result-item" onClick={() => {
                      onInquirySearch(inquiry.reference);
                      handleCloseSearch();
                      searchInputRef.current?.blur();
                    }}>
                      <span className="search-result-meta">
                        <span className="search-result-title">{inquiry.buyer.company}</span>
                        <span className="search-result-sub">{inquiry.reference} · {t(INQUIRY_STATUS[inquiry.status])}</span>
                      </span>
                    </button>
                  )) : (
                    <div className="search-no-results" role="status">
                      {!accountId ? t("Staff or admin sign-in required.") : !trimmed ? t("Search by reference, buyer, company, or style.") :
                        result?.error ? t("Could not search inquiries.") : !result ? t("Searching inquiries…") : t("No matching inquiries.")}
                    </div>
                  )}
                </div>
              ) : trimmed.length === 0 ? (
                /* Suggestions of Trending Searches when active and query is clear */
                <div className="trending-searches-box">
                  <span className="trending-title">{t("TRENDING SEARCHES")}</span>
                  <div className="trending-tags-grid">
                    {TRENDING_SEARCHES.slice(0, 6).map((term) => (
                      <button
                        key={t(term)}
                        type="button"
                        className="trending-tag-btn"
                        onClick={() => handleTrendingClick(term)}
                      >
                        {t(term)}
                      </button>
                    ))}
                  </div>
                </div>
              ) : !accountId ? (
                <div className="search-no-results" role="status">{t('Sign in to search the catalogue.')}</div>
              ) : !result || result.error ? (
                <div className="search-no-results" role="status">
                  {result?.error ? t("Suggestions are unavailable. Press Enter to search the catalogue.") : t("Searching catalogue…")}
                </div>
              ) : hasResults ? (
                /* Live Filtered Results for user's query */
                <>
                  {matchingProducts.length > 0 && (
                    <div className="search-dropdown-section">
                      <span className="search-dropdown-header">{t("CATALOGUE STYLES")}</span>
                      <div className="search-dropdown-list">
                        {matchingProducts.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            className="search-result-item"
                            onClick={() => handleSelectProduct(p)}
                          >
                            <img
                              src={p.img || '/men1.webp'}
                              alt={catalogueLabel(p.title, language)}
                              className="search-result-thumb"
                              width="48"
                              height="60"
                              loading="lazy"
                              decoding="async"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = '/men1.webp';
                              }}
                            />
                            <div className="search-result-meta">
                              <span className="search-result-title">{catalogueLabel(p.title, language)}</span>
                              <span className="search-result-sub">
                                {p.comp} • {p.gauge}
                              </span>
                            </div>
                            <span className="search-result-badge">{t(p.category)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {matchingBrands.length > 0 && (
                    <div className="search-dropdown-section">
                      <span className="search-dropdown-header">{t("PARTNER BRANDS")}</span>
                      <div className="search-brands-tags">
                        {matchingBrands.map((b) => (
                          <button
                            key={b}
                            type="button"
                            className="search-brand-tag"
                            onClick={() => handleSelectBrand(b)}
                          >
                            <span className="search-brand-dot" />
                            {b}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="search-no-results">
                  <span className="search-no-results-text">{t("No wholesale items matching \"")}{searchQuery}"</span>
                  <span className="search-no-results-hint">
                    {t("Try searching for Merino, Cashmere, Waffle, Cardigan, or 450 GSM.")}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
        </div>
      </div>}

      {/* All Navlinks + Tools on the RIGHT */}
      <div className="header-right-group">
        <nav className="nav" id="nav" aria-label={t("Main")}>
          <a href="/catalogue" onClick={openCataloguePage || scrollToSection ? (e) => { e.preventDefault(); openCataloguePage ? openCataloguePage() : handleCatalogueClick(e); } : undefined}>
            {t("Catalogue")}
          </a>
          <a href="/about-chaman-knit">
            {t("About")}
          </a>
          <a href="/#location" onClick={handleContactClick}>
            {t("Contact")}
          </a>
          {canViewQueue && (
            <a className="staff-queue-link" href="/staff/inquiries" target="_blank" rel="noopener noreferrer">{t("Staff queue")}</a>
          )}
          {canViewQueue && (
            <a className="staff-queue-link" href="/staff/reports" target="_blank" rel="noopener noreferrer">{t("Reports")}</a>
          )}
          {user?.role === 'vendor' && (
            <a className="staff-queue-link" href="/manage/catalogue">{t("Manage catalogue")}</a>
          )}
        </nav>

        <div className="tools">
          <button
            type="button"
            className="language-toggle"
            lang={language === 'en' ? 'hi' : 'en'}
            aria-label={language === 'en' ? 'हिन्दी में देखें' : 'View in English'}
            onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
          >
            {language === 'en' ? 'हिन्दी' : 'English'}
          </button>
          <button
            className={`icon-btn ${user ? 'account-btn-authenticated' : ''}`}
            aria-label={user ? `${t("Account")} (${user.name})` : t("Account login")}
            title={user ? `Signed in as ${user.name}` : t("Account / Wholesale Portal")}
            onClick={openAuthModal}
          >
            {user ? (
              <span className="account-avatar-badge" aria-hidden="true">
                {(user.name?.trim()?.[0] || 'U').toUpperCase()}
              </span>
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
              </svg>
            )}
          </button>

          {canUseBuyerTools && (
            <button type="button" className="icon-btn" id="cartBtn" aria-label={t("Wishlist")} title={t("Wishlist")} onClick={() => openCartDrawer()}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              {wishlistCount > 0 && <span key={wishlistCount} className="cart-badge pop" aria-hidden="true">{wishlistCount}</span>}
            </button>
          )}

          {/* Mobile Burger */}
          <button
            type="button"
            className={`burger${mobileOpen ? ' is-open' : ''}`}
            aria-label={t("Toggle navigation menu")}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => (mobileOpen ? closeMobileDrawer() : openMobileDrawer())}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </div>
    </header>

      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        className={`mobile-top-drawer${mobileClosing ? ' is-closing' : ''}`}
        aria-label={t("Navigation menu")}
        onClick={(e) => {
          if (drawerSheetRef.current && !drawerSheetRef.current.contains(e.target)) {
            closeMobileDrawer();
          }
        }}
        onCancel={(e) => {
          if (e.cancelable) {
            e.preventDefault();
            closeMobileDrawer();
          }
        }}
      >
        <div
          className="mobile-top-drawer-sheet"
          ref={drawerSheetRef}
          onTouchStart={handleDrawerTouchStart}
          onTouchMove={handleDrawerTouchMove}
          onTouchEnd={handleDrawerTouchEnd}
          onTouchCancel={handleDrawerTouchEnd}
        >
          <div className="mobile-top-drawer-head">
            <a href="/" className="mobile-drawer-brand" onClick={closeMobileDrawer}>
              <img
                src="/chaman_knit_diamond_logo.webp"
                alt="Chaman Knit Logo"
                width="36"
                height="36"
                className="mobile-drawer-logo"
              />
              <div className="mobile-drawer-brand-text">
                <span className="mobile-drawer-brand-name">CHAMAN KNIT</span>
                <span className="mobile-drawer-brand-sub">Don't just buy, buy right!</span>
              </div>
            </a>
            <button
              type="button"
              className="mobile-top-drawer-close"
              aria-label={t("Close navigation menu")}
              autoFocus
              onClick={closeMobileDrawer}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <nav className="mobile-top-drawer-nav" aria-label={t("Main")}>
            <a
              href="/catalogue"
              onClick={openCataloguePage || scrollToSection ? (e) => {
                e.preventDefault();
                closeMobileDrawer();
                if (openCataloguePage) openCataloguePage();
                else handleCatalogueClick(e);
              } : closeMobileDrawer}
            >
              <span>{t("Catalogue")}</span>
              <span aria-hidden="true">→</span>
            </a>
            <a href="/about-chaman-knit" onClick={closeMobileDrawer}>
              <span>{t("About")}</span>
              <span aria-hidden="true">→</span>
            </a>
            <a href="/#location" onClick={handleContactClick}>
              <span>{t("Contact")}</span>
              <span aria-hidden="true">→</span>
            </a>
            {canViewQueue && (
              <a className="staff-queue-link" href="/staff/inquiries" target="_blank" rel="noopener noreferrer" onClick={closeMobileDrawer}>
                <span>{t("Staff queue")}</span>
                <span aria-hidden="true">↗</span>
              </a>
            )}
            {canViewQueue && (
              <a className="staff-queue-link" href="/staff/reports" target="_blank" rel="noopener noreferrer" onClick={closeMobileDrawer}>
                <span>{t("Reports")}</span>
                <span aria-hidden="true">↗</span>
              </a>
            )}
            {user?.role === 'vendor' && (
              <a className="staff-queue-link" href="/manage/catalogue" onClick={closeMobileDrawer}>
                <span>{t("Manage catalogue")}</span>
                <span aria-hidden="true">→</span>
              </a>
            )}
            <button
              type="button"
              className="mobile-drawer-list-btn"
              onClick={() => {
                closeMobileDrawer();
                openAuthModal();
              }}
            >
              <span>{user ? `${t("Account")} (${user.name})` : t("Account login")}</span>
              <span aria-hidden="true">→</span>
            </button>
            {canUseBuyerTools && (
              <button
                type="button"
                className="mobile-drawer-list-btn"
                onClick={() => {
                  closeMobileDrawer();
                  openCartDrawer();
                }}
              >
                <span>{t("Wishlist")}{wishlistCount > 0 ? ` (${wishlistCount})` : ''}</span>
                <span aria-hidden="true">→</span>
              </button>
            )}
            <div className="mobile-drawer-submenu-group">
              <button
                type="button"
                className={`mobile-drawer-list-btn${langSubmenuOpen ? ' is-expanded' : ''}`}
                aria-expanded={langSubmenuOpen}
                onClick={() => setLangSubmenuOpen((prev) => !prev)}
              >
                <span>{t("Language")} ({language === 'en' ? 'English' : 'हिन्दी'})</span>
                <span className="mobile-drawer-chevron" aria-hidden="true">{langSubmenuOpen ? '↓' : '→'}</span>
              </button>
              {langSubmenuOpen && (
                <div className="mobile-drawer-submenu" role="group" aria-label={t("Language")}>
                  <button
                    type="button"
                    className={`mobile-drawer-submenu-item${language === 'en' ? ' is-active' : ''}`}
                    lang="en"
                    aria-pressed={language === 'en'}
                    onClick={() => {
                      setLanguage('en');
                      setLangSubmenuOpen(false);
                    }}
                  >
                    <span>English</span>
                    <span aria-hidden="true">{language === 'en' ? '✓' : '→'}</span>
                  </button>
                  <button
                    type="button"
                    className={`mobile-drawer-submenu-item${language === 'hi' ? ' is-active' : ''}`}
                    lang="hi"
                    aria-pressed={language === 'hi'}
                    onClick={() => {
                      setLanguage('hi');
                      setLangSubmenuOpen(false);
                    }}
                  >
                    <span>हिन्दी</span>
                    <span aria-hidden="true">{language === 'hi' ? '✓' : '→'}</span>
                  </button>
                </div>
              )}
            </div>
          </nav>

          <div className="mobile-top-drawer-handle" aria-hidden="true">
            <span />
          </div>
        </div>
      </dialog>
    </>
  );
}
