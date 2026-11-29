import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { CATALOGUE_PRODUCTS, getFullProducts, BRANDS } from '../data/products';
import { BRAND_CATEGORIES } from '../data/brands';

const SEARCH_WORDS = [
  'Merino Wool Sweaters',
  '450 GSM Heavy Fleece',
  'Cashmere Cardigans',
  'Ribbed Crewneck Knits',
  'Cotton Jacquard Pullovers',
  'Oversized Drop-Shoulder Knits',
  'Waffle Knit Thermal Henleys',
];

const TRENDING_SEARCHES = [
  '100% Merino Wool',
  '450 GSM Heavy Fleece',
  'Cashmere Cardigans',
  'Ribbed Crewnecks',
  'Cotton Jacquards',
  'Oversized Pullovers',
];

// Pre-computed static brand names to avoid recalculating on each render
const ALL_BRAND_NAMES = Array.from(
  new Set([
    ...BRANDS,
    ...BRAND_CATEGORIES.flatMap((c) => c.brands.map((b) => b.name))
  ])
);

// Isolated typewriter text subcomponent to avoid re-rendering entire Header on every character tick
const TypewriterText = React.memo(function TypewriterText() {
  const [wordIndex, setWordIndex] = useState(0);
  const [displayText, setDisplayText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const fullWord = SEARCH_WORDS[wordIndex];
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
          setWordIndex((prev) => (prev + 1) % SEARCH_WORDS.length);
        }, 300);
      }
    }

    return () => clearTimeout(timer);
  }, [displayText, isDeleting, wordIndex]);

  return (
    <div className="search-typewriter-text" aria-hidden="true">
      <span className="typewriter-prefix">Search</span>
      <span className="typewriter-quote">"</span>
      <span className="typewriter-word">{displayText}</span>
      <span className="typewriter-cursor">|</span>
      <span className="typewriter-quote">"</span>
    </div>
  );
});

export default function Header({ scrollToCategory, scrollToSection, openCataloguePage }) {
  const { cartCount, wishlistCount, setIsCartOpen, setSelectedProduct } = useCart();
  const { user, openAuthModal, requestProductView, requestProtectedAction } = useAuth();
  const totalSavedCount = wishlistCount + cartCount;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [allSearchProducts, setAllSearchProducts] = useState(CATALOGUE_PRODUCTS);
  const productsLoadedRef = useRef(false);

  const loadFullProducts = useCallback(() => {
    if (productsLoadedRef.current) return;
    productsLoadedRef.current = true;
    getFullProducts()
      .then((data) => {
        if (Array.isArray(data)) setAllSearchProducts(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isSearchActive) {
      loadFullProducts();
    }
  }, [isSearchActive, loadFullProducts]);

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

  const handleCategoryClick = (e, cat) => {
    e.preventDefault();
    if (scrollToCategory) scrollToCategory(cat);
    setMobileOpen(false);
    setIsSearchActive(false);
  };

  const handleCatalogueClick = (e) => {
    e.preventDefault();
    if (scrollToSection) scrollToSection('catalogue');
    setMobileOpen(false);
    setIsSearchActive(false);
  };

  const handleLogoClick = (e) => {
    e.preventDefault();
    if (scrollToSection) scrollToSection('promo-banner');
    setIsSearchActive(false);
  };

  const handleAboutClick = (e) => {
    e.preventDefault();
    if (scrollToSection) scrollToSection('gallery');
    setMobileOpen(false);
    setIsSearchActive(false);
  };

  const handleContactClick = (e) => {
    e.preventDefault();
    if (scrollToSection) scrollToSection('location');
    setMobileOpen(false);
    setIsSearchActive(false);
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

  // Filter matching catalogue products & brands with early termination and useMemo
  const trimmed = searchQuery.trim().toLowerCase();

  const matchingProducts = useMemo(() => {
    if (!trimmed) return [];
    const results = [];
    for (let i = 0; i < allSearchProducts.length; i++) {
      const p = allSearchProducts[i];
      if (
        (p.title && p.title.toLowerCase().includes(trimmed)) ||
        (p.brand && p.brand.toLowerCase().includes(trimmed)) ||
        (p.artNo && p.artNo.toLowerCase().includes(trimmed)) ||
        (p.category && p.category.toLowerCase().includes(trimmed)) ||
        (p.desc && p.desc.toLowerCase().includes(trimmed)) ||
        (p.comp && p.comp.toLowerCase().includes(trimmed)) ||
        (p.gauge && p.gauge.toLowerCase().includes(trimmed))
      ) {
        results.push(p);
        if (results.length === 6) break;
      }
    }
    return results;
  }, [allSearchProducts, trimmed]);

  const matchingBrands = useMemo(() => {
    if (!trimmed) return [];
    const results = [];
    for (let i = 0; i < ALL_BRAND_NAMES.length; i++) {
      const b = ALL_BRAND_NAMES[i];
      if (b.toLowerCase().includes(trimmed)) {
        results.push(b);
        if (results.length === 4) break;
      }
    }
    return results;
  }, [trimmed]);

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
    <header className="header" id="header">
      {/* Soft feathered backdrop blur */}
      <div className="header-backdrop" aria-hidden="true" />

      {/* Brand logo on the LEFT - always on one line */}
      <a
        href="#"
        className="logo"
        id="logoLink"
        aria-label="Chaman Knit – Don't just buy, buy right!"
        onClick={handleLogoClick}
      >
        <div className="logo-lockup">
          <img
            src="/chaman_knit_diamond_logo.webp"
            alt="Chaman Knit Logo"
            className="logo-mark-img"
            width="70"
            height="70"
            fetchPriority="high"
          />
          <div className="logo-text-group">
            <span className="logo-brand-name">CHAMAN KNIT</span>
            <span className="logo-subtext">Don't just buy, buy right!</span>
          </div>
        </div>
      </a>

      {/* Center Search Bar with constant typing animation & combined unified dropdown */}
      <div
        className={`navbar-search-container ${isSearchActive ? 'is-active' : ''}`}
        ref={searchContainerRef}
        role="search"
      >
        <div className="navbar-search-panel" onMouseEnter={loadFullProducts}>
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
            onFocus={() => setIsSearchActive(true)}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isSearchActive ? "Search knitwear, GSM, fabrics, brands..." : ""}
            aria-label="Search wholesale catalogue"
          />

          {/* Typing and backspacing placeholder animation when inactive & empty */}
          {!isSearchActive && !searchQuery && <TypewriterText />}

          <button
            type="button"
            className={`search-close-cross-btn ${isSearchActive || searchQuery ? 'is-visible' : ''}`}
            onClick={handleUniversalCrossClick}
            aria-label={searchQuery ? 'Clear search text' : 'Close search'}
            title={searchQuery ? 'Clear search text' : 'Close search (Esc)'}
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
              {trimmed.length === 0 ? (
                /* Suggestions of Trending Searches when active and query is clear */
                <div className="trending-searches-box">
                  <span className="trending-title">TRENDING SEARCHES</span>
                  <div className="trending-tags-grid">
                    {TRENDING_SEARCHES.slice(0, 6).map((term) => (
                      <button
                        key={term}
                        type="button"
                        className="trending-tag-btn"
                        onClick={() => handleTrendingClick(term)}
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              ) : hasResults ? (
                /* Live Filtered Results for user's query */
                <>
                  {matchingProducts.length > 0 && (
                    <div className="search-dropdown-section">
                      <span className="search-dropdown-header">CATALOGUE STYLES</span>
                      <div className="search-dropdown-list">
                        {matchingProducts.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            className="search-result-item"
                            onClick={() => handleSelectProduct(p)}
                          >
                            <img src={p.img} alt={p.title} className="search-result-thumb" />
                            <div className="search-result-meta">
                              <span className="search-result-title">{p.title}</span>
                              <span className="search-result-sub">
                                {p.comp} • {p.gauge}
                              </span>
                            </div>
                            <span className="search-result-badge">{p.category}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {matchingBrands.length > 0 && (
                    <div className="search-dropdown-section">
                      <span className="search-dropdown-header">PARTNER BRANDS</span>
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
                  <span className="search-no-results-text">No wholesale items matching "{searchQuery}"</span>
                  <span className="search-no-results-hint">
                    Try searching for Merino, Cashmere, Waffle, Cardigan, or 450 GSM.
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
        </div>
      </div>

      {/* All Navlinks + Tools on the RIGHT */}
      <div className="header-right-group">
        <nav className={`nav ${mobileOpen ? 'open' : ''}`} id="nav" aria-label="Main">
          <a href="/catalogue" onClick={(e) => { e.preventDefault(); openCataloguePage ? openCataloguePage() : handleCatalogueClick(e); }}>
            Catalogue
          </a>
          <a href="#contact" onClick={handleContactClick}>
            Contact
          </a>
        </nav>

        <div className="tools">
          <button
            className={`icon-btn ${user ? 'account-btn-authenticated' : ''}`}
            aria-label={user ? `Account (${user.name})` : 'Account login'}
            title={user ? `Signed in as ${user.name}` : 'Account / Wholesale Portal'}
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

          <button
            className="icon-btn"
            id="cartBtn"
            aria-label="Wishlist and Saved Inquiries"
            title="Wishlist & Wholesale Inquiry"
            onClick={() => setIsCartOpen(true)}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill={wishlistCount > 0 ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            {totalSavedCount > 0 && (
              <span key={totalSavedCount} className="cart-badge pop">
                {totalSavedCount}
              </span>
            )}
          </button>

          {/* Mobile Burger */}
          <button
            className="burger"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </div>
    </header>
  );
}
