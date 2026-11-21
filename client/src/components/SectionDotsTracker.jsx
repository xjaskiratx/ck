import React, { useState, useRef, useEffect, useCallback } from 'react';

const SECTIONS = [
  { id: 'hero', label: 'Home Page' },
  { id: 'introduction', label: 'Introduction' },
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
  const itemRefs = useRef([]);
  const rafRef = useRef(null);

  const resetFisheye = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    itemRefs.current.forEach((el) => {
      if (!el) return;
      el.style.setProperty('--fisheye-scale', '1');
      el.style.setProperty('--fisheye-x', '0px');
      el.style.setProperty('--fisheye-factor', '0');
    });
  }, []);

  const handleMouseMove = useCallback((e) => {
    const clientY = e.clientY;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    rafRef.current = requestAnimationFrame(() => {
      const maxDist = 95; // Fisheye influence radius in px
      const maxScale = 1.55; // Peak magnification on directly hovered item
      const maxTranslateX = 8; // Outward convex arc bulge in px

      itemRefs.current.forEach((el) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const centerY = rect.top + rect.height / 2;
        const dist = Math.abs(clientY - centerY);

        if (dist < maxDist) {
          const norm = dist / maxDist;
          // Smooth cosine-squared bell curve for optical lens magnification
          const cosVal = Math.cos((norm * Math.PI) / 2);
          const factor = cosVal * cosVal;
          const scale = 1 + factor * (maxScale - 1);
          const transX = factor * maxTranslateX;

          el.style.setProperty('--fisheye-scale', scale.toFixed(3));
          el.style.setProperty('--fisheye-x', `${transX.toFixed(1)}px`);
          el.style.setProperty('--fisheye-factor', factor.toFixed(3));
        } else {
          el.style.setProperty('--fisheye-scale', '1');
          el.style.setProperty('--fisheye-x', '0px');
          el.style.setProperty('--fisheye-factor', '0');
        }
      });
    });
  }, []);

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    resetFisheye();
  };

  useEffect(() => {
    const handleBlur = () => {
      setIsHovered(false);
      resetFisheye();
    };

    window.addEventListener('blur', handleBlur);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener('blur', handleBlur);
    };
  }, [resetFisheye]);

  return (
    <nav
      className={`section-dots-tracker ${isHovered ? 'is-expanded' : ''}`}
      aria-label="Sections Tracker"
    >
      <div
        className="section-dots-list"
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {SECTIONS.map((sec, idx) => {
          const isActive = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              ref={(el) => (itemRefs.current[idx] = el)}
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
