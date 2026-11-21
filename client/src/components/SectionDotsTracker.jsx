import React, { useState } from 'react';

const SECTIONS = [
  { id: 'hero', label: 'Hero' },
  { id: 'brands', label: 'Brands' },
  { id: 'catalogue', label: 'Catalogue' },
  { id: 'gallery', label: 'Facility' },
  // { id: 'process', label: 'Process' },
  // { id: 'serve', label: 'Who We Serve' },
  // { id: 'reviews', label: 'Customer Reviews' },
  { id: 'testimonials', label: 'Testimonials' },
  { id: 'location', label: 'Location' },
  { id: 'faqs', label: 'FAQs' }
];

export default function SectionDotsTracker({ activeSection = 'hero', scrollToSection }) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <nav
      className={`section-dots-tracker ${isHovered ? 'is-expanded' : ''}`}
      aria-label="Sections Tracker"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="section-dots-list">
        {SECTIONS.map((sec) => {
          const isActive = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              className={`section-dot-btn ${isActive ? 'active' : ''}`}
              onClick={() => scrollToSection && scrollToSection(sec.id)}
              aria-label={`Go to ${sec.label} section`}
              aria-current={isActive ? 'true' : undefined}
            >
              <span className="section-dot-indicator" />
              <span className="section-dot-label">{sec.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
