import { useLanguage } from '../i18n/LanguageProvider.js';
import React from 'react';
import { useCart } from '../context/CartContext';
import { WholesaleLinks } from './WholesalePage';

export default function Footer({ scrollToSection, scrollToCategory }) {
  const { t } = useLanguage();
  const { openCartDrawer, canUseBuyerTools } = useCart();

  const handleNav = (e, sectionId) => {
    if (!scrollToSection) return;
    e.preventDefault();
    if (scrollToSection) scrollToSection(sectionId);
  };

  const handleCat = (e, catId) => {
    if (!scrollToCategory) return;
    e.preventDefault();
    if (scrollToCategory) scrollToCategory(catId);
  };

  return (
    <footer className="site-footer" id="footer" aria-label={t("Site Footer")}>
      <div className="footer-container">
        {/* Section-Wise Links in Columns */}
        <div className="footer-grid">
          {/* Column 1: Overall Collections */}
          <div className="footer-col">
            <h3 className="footer-col-title">{t("COLLECTIONS")}</h3>
            <ul className="footer-links-list">
              <li>
                <a href="/#catalogue" onClick={(e) => handleNav(e, 'catalogue')}>
                  {t("All Collections")}
                </a>
              </li>
              <li>
                <a href="/#catalogue" onClick={(e) => handleNav(e, 'catalogue')}>
                  {t("Autumn / Winter '25")}
                </a>
              </li>
              {canUseBuyerTools && <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => openCartDrawer()}
                >
                  {t("Wholesale Cart")}
                </button>
              </li>}
            </ul>
          </div>

          {/* Column 2: Men */}
          <div className="footer-col">
            <h3 className="footer-col-title">{t("MEN")}</h3>
            <ul className="footer-links-list">
              <li>
                <a href="/#cat-men" onClick={(e) => handleCat(e, 'men')}>
                  {t("Men's Knitwear")}
                </a>
              </li>
              <li>
                <a href="/#cat-men" onClick={(e) => handleCat(e, 'men')}>
                  {t("Pullovers & Sweaters")}
                </a>
              </li>
              <li>
                <a href="/#cat-men" onClick={(e) => handleCat(e, 'men')}>
                  {t("Cardigans & Vests")}
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Women */}
          <div className="footer-col">
            <h3 className="footer-col-title">{t("WOMEN")}</h3>
            <ul className="footer-links-list">
              <li>
                <a href="/#cat-women" onClick={(e) => handleCat(e, 'women')}>
                  {t("Women's Knitwear")}
                </a>
              </li>
              <li>
                <a href="/#cat-women" onClick={(e) => handleCat(e, 'women')}>
                  {t("Cardigans & Shrugs")}
                </a>
              </li>
              <li>
                <a href="/#cat-women" onClick={(e) => handleCat(e, 'women')}>
                  {t("Winter Tops & Sets")}
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Kids */}
          <div className="footer-col">
            <h3 className="footer-col-title">{t("KIDS")}</h3>
            <ul className="footer-links-list">
              <li>
                <a href="/#cat-kids" onClick={(e) => handleCat(e, 'kids')}>
                  {t("Kids' Collection")}
                </a>
              </li>
              <li>
                <a href="/#cat-kids" onClick={(e) => handleCat(e, 'kids')}>
                  {t("Junior Sweaters")}
                </a>
              </li>
              <li>
                <a href="/#cat-kids" onClick={(e) => handleCat(e, 'kids')}>
                  {t("School & Winterwear")}
                </a>
              </li>
            </ul>
          </div>

          {/* Column 5: Hot */}
          <div className="footer-col">
            <h3 className="footer-col-title">{t("HOT")}</h3>
            <ul className="footer-links-list">
              <li>
                <a href="/#deals" onClick={(e) => handleNav(e, 'deals')}>
                  {t("Hot Wholesale Deals")}
                </a>
              </li>
              <li>
                <a href="/#deals" onClick={(e) => handleNav(e, 'deals')}>
                  {t("Best Sellers")}
                </a>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3 className="footer-col-title">{t("WHOLESALE GUIDES")}</h3>
            <WholesaleLinks />
          </div>
        </div>

        {/* Separate Bottom Row: Left Business Name | Center Social Icons | Right Developer Name */}
        <div className="footer-bottom-row">
          {/* Left: Business Name & Logo */}
          <div className="footer-bottom-left">
            <div className="footer-brand-lockup">
              <img
                src="/logo-mark.webp"
                alt={t("Chaman Knit Logo")}
                className="footer-logo-img"
                width="36"
                height="36"
                loading="lazy"
                decoding="async"
              />
              <div className="footer-brand-meta">
                <span className="footer-business-name">{t("Chaman Knitwear Ltd.")}</span>
                <span className="footer-copyright">
                  &copy; {new Date().getFullYear()} {t("All Rights Reserved.")}
                </span>
              </div>
            </div>
          </div>

          {/* Center: Social Media Icons (Links) */}
          <div className="footer-bottom-center" aria-label={t("Social Media Links")}>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn"
              aria-label={t("Instagram")}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
              </svg>
            </a>

            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn"
              aria-label={t("LinkedIn")}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                <rect x="2" y="9" width="4" height="12" />
                <circle cx="4" cy="4" r="2" />
              </svg>
            </a>

            <a
              href="https://facebook.com"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn"
              aria-label={t("Facebook")}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
              </svg>
            </a>

            <a
              href="https://twitter.com"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn"
              aria-label={t("X (Twitter)")}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>

            <a
              href="https://youtube.com"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn"
              aria-label={t("YouTube")}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
                <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="currentColor" />
              </svg>
            </a>
          </div>

          {/* Right: Developer Name */}
          <div className="footer-bottom-right">
            <span className="footer-dev-label">{t("Designed & Developed by")}</span>
            <span className="footer-dev-name">JSX Studios</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
