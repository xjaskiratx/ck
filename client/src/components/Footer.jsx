import React from 'react';
import { useCart } from '../context/CartContext';

export default function Footer({ scrollToSection, scrollToCategory }) {
  const { setIsCartOpen } = useCart();

  const handleNav = (e, sectionId) => {
    e.preventDefault();
    if (scrollToSection) scrollToSection(sectionId);
  };

  const handleCat = (e, catId) => {
    e.preventDefault();
    if (scrollToCategory) scrollToCategory(catId);
  };

  return (
    <footer className="site-footer" id="footer" aria-label="Site Footer">
      <div className="footer-container">
        {/* Section-Wise Links in Columns */}
        <div className="footer-grid">
          {/* Column 1: Collections */}
          <div className="footer-col">
            <h4 className="footer-col-title">COLLECTIONS</h4>
            <ul className="footer-links-list">
              <li>
                <a href="#cat-men" onClick={(e) => handleCat(e, 'men')}>
                  Men's Knitwear
                </a>
              </li>
              <li>
                <a href="#cat-women" onClick={(e) => handleCat(e, 'women')}>
                  Women's Knitwear
                </a>
              </li>
              <li>
                <a href="#cat-kids" onClick={(e) => handleCat(e, 'kids')}>
                  Kids' Collection
                </a>
              </li>
              <li>
                <a href="#catalogue" onClick={(e) => handleNav(e, 'catalogue')}>
                  Autumn / Winter '25
                </a>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => setIsCartOpen(true)}
                >
                  Wholesale Cart
                </button>
              </li>
            </ul>
          </div>

          {/* Column 2: Manufacturing & Facility */}
          <div className="footer-col">
            <h4 className="footer-col-title">MANUFACTURING</h4>
            <ul className="footer-links-list">
              <li>
                <a href="#gallery" onClick={(e) => handleNav(e, 'gallery')}>
                  Circular Knitting Bays
                </a>
              </li>
              <li>
                <a href="#gallery" onClick={(e) => handleNav(e, 'gallery')}>
                  Yarn Lab &amp; Dyeing
                </a>
              </li>
              <li>
                <a href="#gallery" onClick={(e) => handleNav(e, 'gallery')}>
                  Pre-Shrunk Conditioning
                </a>
              </li>
              <li>
                <a href="#gallery" onClick={(e) => handleNav(e, 'gallery')}>
                  Ludhiana Facility Plant
                </a>
              </li>
              <li>
                <a href="#gallery" onClick={(e) => handleNav(e, 'gallery')}>
                  FOB Export Logistics
                </a>
              </li>
              {/* <li>
                <a href="#process" onClick={(e) => handleNav(e, 'process')}>
                  3-Step Process Flow
                </a>
              </li> */}
            </ul>
          </div>

          {/* Column 3: Who We Serve (Commented out for now) */}
          {/* <div className="footer-col">
            <h4 className="footer-col-title">WHO WE SERVE</h4>
            <ul className="footer-links-list">
              <li>
                <a href="#serve" onClick={(e) => handleNav(e, 'serve')}>
                  Business (B2B)
                </a>
              </li>
              <li>
                <a href="#serve" onClick={(e) => handleNav(e, 'serve')}>
                  Retail Stores
                </a>
              </li>
              <li>
                <a href="#serve" onClick={(e) => handleNav(e, 'serve')}>
                  Wholesalers &amp; Distributors
                </a>
              </li>
              <li>
                <a href="#serve" onClick={(e) => handleNav(e, 'serve')}>
                  E-Commerce Brands
                </a>
              </li>
              <li>
                <a href="#serve" onClick={(e) => handleNav(e, 'serve')}>
                  Interactive Gravity Tags
                </a>
              </li>
            </ul>
          </div> */}

          {/* Column 4: Feedback & Media (Customer Reviews commented out, Video active) */}
          <div className="footer-col">
            <h4 className="footer-col-title">MEDIA &amp; PRODUCTION</h4>
            <ul className="footer-links-list">
              {/* <li>
                <a href="#reviews" onClick={(e) => handleNav(e, 'reviews')}>
                  Customer Reviews
                </a>
              </li> */}
              <li>
                <a href="#testimonials" onClick={(e) => handleNav(e, 'testimonials')}>
                  Video Testimonials
                </a>
              </li>
              {/* <li>
                <a href="#reviews" onClick={(e) => handleNav(e, 'reviews')}>
                  Verified Buyer Ratings
                </a>
              </li> */}
              <li>
                <a href="#testimonials" onClick={(e) => handleNav(e, 'testimonials')}>
                  Showcase Carousel
                </a>
              </li>
              <li>
                <a href="#faqs" onClick={(e) => handleNav(e, 'faqs')}>
                  Quality Protocols
                </a>
              </li>
            </ul>
          </div>

          {/* Column 5: Location & FAQs */}
          <div className="footer-col">
            <h4 className="footer-col-title">LOCATION &amp; FAQS</h4>
            <ul className="footer-links-list">
              <li>
                <a href="#location" onClick={(e) => handleNav(e, 'location')}>
                  Focal Point Plant Map
                </a>
              </li>
              <li>
                <a href="#location" onClick={(e) => handleNav(e, 'location')}>
                  Merchandising Contact
                </a>
              </li>
              <li>
                <a href="#location" onClick={(e) => handleNav(e, 'location')}>
                  WhatsApp Buyer Line
                </a>
              </li>
              <li>
                <a href="#faqs" onClick={(e) => handleNav(e, 'faqs')}>
                  Frequently Asked Questions
                </a>
              </li>
              <li>
                <a href="#faqs" onClick={(e) => handleNav(e, 'faqs')}>
                  MOQ &amp; Export Inquiries
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Separate Bottom Row: Left Business Name | Center Social Icons | Right Developer Name */}
        <div className="footer-bottom-row">
          {/* Left: Business Name & Logo */}
          <div className="footer-bottom-left">
            <div className="footer-brand-lockup">
              <img
                src="/logo-mark.png"
                alt="Chaman Knit Logo"
                className="footer-logo-img"
              />
              <div className="footer-brand-meta">
                <span className="footer-business-name">Chaman Knitwear Ltd.</span>
                <span className="footer-copyright">
                  &copy; {new Date().getFullYear()} All Rights Reserved.
                </span>
              </div>
            </div>
          </div>

          {/* Center: Social Media Icons (Links) */}
          <div className="footer-bottom-center" aria-label="Social Media Links">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn"
              aria-label="Instagram"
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
              aria-label="LinkedIn"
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
              aria-label="Facebook"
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
              aria-label="X (Twitter)"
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
              aria-label="YouTube"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
                <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="currentColor" />
              </svg>
            </a>
          </div>

          {/* Right: Developer Name */}
          <div className="footer-bottom-right">
            <span className="footer-dev-label">Designed &amp; Developed by</span>
            <span className="footer-dev-name">Jaskirat Singh</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
