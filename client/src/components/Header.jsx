import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useCart } from '../context/CartContext';
import { PRODUCTS, BRANDS } from '../data/products';
import { BRAND_CATEGORIES } from '../data/brands';

export default function Header({ scrollToCategory, scrollToSection }) {
  const { cartCount, setIsCartOpen, setSelectedProduct } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [slideOffset, setSlideOffset] = useState(0);

  const toolsBtnSlotRef = useRef(null);
  const toolsSearchBtnRef = useRef(null);
  const searchTargetAnchorRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchBarRef = useRef(null);

  const updateSlideOffset = useCallback(() => {
    if (toolsBtnSlotRef.current && searchTargetAnchorRef.current) {
      const slotRect = toolsBtnSlotRef.current.getBoundingClientRect();
      const targetRect = searchTargetAnchorRef.current.getBoundingClientRect();
      const deltaX = targetRect.left - slotRect.left;
      setSlideOffset(deltaX);
    }
  }, []);

  const handleOpenSearch = () => {
    if (isSearchOpen) {
      searchInputRef.current?.focus();
      return;
    }
    updateSlideOffset();
    setIsSearchOpen(true);
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 150);
  };

  const handleCloseSearch = () => {
    setIsSearchOpen(false);
    setSlideOffset(0);
    setSearchQuery('');
  };

  // Recalculate slide offset on window resize if open
  useEffect(() => {
    if (!isSearchOpen) return;
    const handleResize = () => {
      updateSlideOffset();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isSearchOpen, updateSlideOffset]);

  // Support Escape key to dismiss
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if (e.key === 'Escape' && isSearchOpen) {
        handleCloseSearch();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isSearchOpen]);

  const handleCategoryClick = (e, cat) => {
    e.preventDefault();
    if (scrollToCategory) scrollToCategory(cat);
    setMobileOpen(false);
  };

  const handleLogoClick = (e) => {
    e.preventDefault();
    if (scrollToSection) scrollToSection('hero');
  };

  const handleAboutClick = (e) => {
    e.preventDefault();
    if (scrollToSection) scrollToSection('gallery');
    setMobileOpen(false);
  };

  // Filter matching catalogue products & brands
  const trimmed = searchQuery.trim().toLowerCase();

  const matchingProducts = trimmed
    ? PRODUCTS.filter((p) =>
        p.title.toLowerCase().includes(trimmed) ||
        p.category.toLowerCase().includes(trimmed) ||
        p.comp.toLowerCase().includes(trimmed) ||
        p.desc.toLowerCase().includes(trimmed) ||
        p.gauge.toLowerCase().includes(trimmed)
      ).slice(0, 4)
    : [];

  const allBrandNames = Array.from(
    new Set([
      ...BRANDS,
      ...BRAND_CATEGORIES.flatMap((c) => c.brands.map((b) => b.name))
    ])
  );

  const matchingBrands = trimmed
    ? allBrandNames.filter((b) => b.toLowerCase().includes(trimmed)).slice(0, 4)
    : [];

  const hasResults = matchingProducts.length > 0 || matchingBrands.length > 0;

  const handleSelectProduct = (product) => {
    if (setSelectedProduct) {
      setSelectedProduct(product);
    }
    handleCloseSearch();
  };

  const handleSelectBrand = (brandName) => {
    if (scrollToSection) {
      scrollToSection('brands');
    }
    handleCloseSearch();
  };

  return (
    <header className={`header ${isSearchOpen ? 'search-active' : ''}`} id="header">
      {/* Blurred masked backdrop */}
      <div className="header-backdrop" aria-hidden="true" />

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

      {/* Left side nav: MEN, WOMEN, KIDS, CONTACT */}
      <nav className={`nav ${mobileOpen ? 'open' : ''}`} id="nav" aria-label="Main">
        <a href="#men" onClick={(e) => handleCategoryClick(e, 'men')}>
          MEN
        </a>
        <a href="#women" onClick={(e) => handleCategoryClick(e, 'women')}>
          WOMEN
        </a>
        <a href="#kids" onClick={(e) => handleCategoryClick(e, 'kids')}>
          KIDS
        </a>
        <a
          href="#contact"
          onClick={(e) => {
            e.preventDefault();
            if (scrollToSection) scrollToSection('location');
            setMobileOpen(false);
          }}
        >
          CONTACT
        </a>
      </nav>

      {/* Brand logo in center - Fades out during search mode */}
      <a
        href="#"
        className={`logo ${isSearchOpen ? 'logo-hidden' : ''}`}
        id="logoLink"
        aria-label="Chaman Knit – Wholesale Fashion"
        onClick={handleLogoClick}
      >
        <span className="logo-lockup">
          <img
            src="/logo-mark.png"
            alt="CK Logo"
            className="logo-mark-img"
          />
          <span className="logo-text-col">
            <b>CHAMAN KNIT</b>
            <span>WHOLESALE FASHION</span>
          </span>
        </span>
      </a>

      {/* Center Search Bar Overlay */}
      <div
        className={`navbar-search-bar ${isSearchOpen ? 'is-active' : ''}`}
        ref={searchBarRef}
        role="search"
      >
        {/* Docking anchor slot where the sliding magnifying glass lands */}
        <div className="search-target-slot" ref={searchTargetAnchorRef} />

        <input
          ref={searchInputRef}
          type="text"
          className="navbar-search-input"
          placeholder="Search knitwear, GSM, fabrics, brands..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="Search wholesale catalogue"
        />

        {searchQuery && (
          <button
            type="button"
            className="search-clear-query-btn"
            onClick={() => setSearchQuery('')}
            aria-label="Clear query text"
            title="Clear text"
          >
            ✕
          </button>
        )}

        {/* Dedicated Cross (X) Close Button to dismiss search bar */}
        <button
          type="button"
          className="search-close-cross-btn"
          onClick={handleCloseSearch}
          aria-label="Close search bar"
          title="Close search (Esc)"
        >
          <svg
            width="16"
            height="16"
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

        {/* Live Search Results Dropdown */}
        {isSearchOpen && trimmed.length > 0 && (
          <div className="search-results-dropdown" onClick={(e) => e.stopPropagation()}>
            {hasResults ? (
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
                  Try searching for Merino, Cashmere, Waffle, Cardigan, or Men/Women.
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right side: ABOUT + Search + account + cart */}
      <div className="tools">
        <a href="#about" className="nav-link-right" onClick={handleAboutClick}>
          ABOUT
        </a>

        {/* Magnifying Glass Search Button in .tools (slides left-centrish when clicked) */}
        <div className="search-btn-slot" ref={toolsBtnSlotRef}>
          <button
            ref={toolsSearchBtnRef}
            className={`icon-btn search-trigger-btn ${isSearchOpen ? 'is-slid' : ''}`}
            aria-label={isSearchOpen ? 'Search active' : 'Search catalogue & brands'}
            title={isSearchOpen ? 'Search active' : 'Search catalogue & brands'}
            onClick={handleOpenSearch}
            style={
              slideOffset
                ? {
                    transform: `translate3d(${slideOffset}px, 0, 0)`,
                  }
                : undefined
            }
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>
        </div>

        <button
          className="icon-btn"
          aria-label="Account login"
          title="Account / Wholesale Portal"
        >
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
        </button>

        <button
          className="icon-btn"
          id="cartBtn"
          aria-label="Shopping bag"
          title="Wholesale Order Inquiry"
          onClick={() => setIsCartOpen(true)}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <path d="M16 10a4 4 0 01-8 0" />
          </svg>
          {cartCount > 0 && <span className="cart-badge pop">{cartCount}</span>}
        </button>
      </div>
    </header>
  );
}
