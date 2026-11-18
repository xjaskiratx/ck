import React, { useState } from 'react';
import { useCart } from '../context/CartContext';

export default function Header({ scrollToCategory, scrollToSection }) {
  const { cartCount, setIsCartOpen } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleCategoryClick = (e, cat) => {
    e.preventDefault();
    if (scrollToCategory) scrollToCategory(cat);
    setMobileOpen(false);
  };

  const handleLogoClick = (e) => {
    e.preventDefault();
    if (scrollToSection) scrollToSection('hero');
  };

  const handleContactClick = (e) => {
    e.preventDefault();
    setIsCartOpen(true);
    setMobileOpen(false);
  };

  const handleAboutClick = (e) => {
    e.preventDefault();
    if (scrollToSection) scrollToSection('gallery');
    setMobileOpen(false);
  };

  return (
    <header className="header" id="header">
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

      {/* Brand logo in center */}
      <a
        href="#"
        className="logo"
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

      {/* Right side: ABOUT + account + cart */}
      <div className="tools">
        <a href="#about" className="nav-link-right" onClick={handleAboutClick}>
          ABOUT
        </a>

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
