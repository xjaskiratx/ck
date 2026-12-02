import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useState } from 'react';

const SECTIONS = [
  { id: 'hero', label: 'Home' },
  { id: 'introduction', label: 'Introduction' },
  { id: 'brands', label: 'Brands' },
  // { id: 'promo-banner', label: 'Offers' },
  { id: 'deals', label: 'Deals & Trending' },
  { id: 'catalogue', label: 'Catalogue' },
  { id: 'gallery', label: 'Facility' },
  { id: 'testimonials', label: 'Testimonials' },
  { id: 'location', label: 'Location' },
  { id: 'faqs', label: 'FAQs' }
];

export default function SectionDotsTracker({ activeSection = 'introduction', scrollToSection }) {
  const { t, language } = useLanguage();
  const [isHovered, setIsHovered] = useState(false);

  return (
    <nav
      className={`section-dots-tracker ${isHovered ? 'is-expanded' : ''}`}
      aria-label={t("Sections Tracker")}
    >
      <div
        className="section-dots-list"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {SECTIONS.map((sec) => {
          const isActive = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              className={`section-dot-btn ${isActive ? 'active' : ''}`}
              onClick={() => scrollToSection && scrollToSection(sec.id)}
              aria-label={language === 'hi' ? `${t(sec.label)} अनुभाग पर जाएँ` : `Go to ${sec.label} section`}
              aria-current={isActive ? 'true' : undefined}
            >
              <span className="section-dot-indicator" />
              <span className="section-dot-label">{t(sec.label)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
