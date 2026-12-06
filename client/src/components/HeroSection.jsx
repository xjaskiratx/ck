import { useLanguage } from '../i18n/LanguageProvider.js';
import React from 'react';
import { homeDescription, homeHeading } from '../data/siteConfig';

export default function HeroSection({ scrollToSection, scrollToCategory, openCataloguePage }) {
  const { t } = useLanguage();
  return (
    <section
      className="hero-section"
      id="hero"
      aria-label={t("Chaman Knitwear Wholesale Collection")}
    >
      {/* Background Hero Imagery with Gradient Overlays */}
      <div className="hero-bg-wrapper" aria-hidden="true">
        <img
          src="/alt_hero.webp"
          alt={t("Chaman Knitwear Wholesale Collection")}
          className="hero-bg-img"
          width="1920"
          height="1071"
          fetchpriority="high"
          decoding="sync"
        />
        <div className="hero-overlay-gradient" />
      </div>

      {/* Main Content Container */}
      <div className="hero-inner">
        <div className="hero-content">
          {/* Headline with Lora Serif Accent */}
          <h1 className="hero-title">
            <span className="hero-title-line">{t(homeHeading[0])}</span>{' '}
            <span className="hero-title-line hero-title-highlight">{t(homeHeading[1])}</span>
          </h1>

          {/* Subtitle / Paragraph */}
          <p className="hero-subtitle">
            {t(homeDescription)}
          </p>

          {/* CTA Buttons in Navbar Color (#fcb800) */}
          <div className="hero-cta-group">
            <button
              type="button"
              className="hero-btn-primary"
              onClick={() => openCataloguePage ? openCataloguePage() : scrollToSection && scrollToSection('catalogue')}
              aria-label={t("Browse Full Catalogue")}
            >
              <span>{t("Browse Full Catalogue")}</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>

            <button
              type="button"
              className="hero-btn-secondary"
              onClick={() => (scrollToCategory ? scrollToCategory('men') : scrollToSection && scrollToSection('catalogue'))}
              aria-label={t("Shop by Category")}
            >
              <span>{t("Shop by Category")}</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
          </div>

          {/* Wholesale Perks & Credentials */}
          <div className="hero-perks-row">
            <div className="hero-perk-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>{t("500+ Partner Brands")}</span>
            </div>
            <div className="hero-perk-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>{t("Direct Mill Pricing")}</span>
            </div>
            <div className="hero-perk-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>{t("Pan-India Wholesale Supply")}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
