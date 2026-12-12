import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useState, useEffect, useRef, useCallback } from 'react';

// Short captions and walk-through order from the old catalogue site's "Our Gallery"
// (catelog.chamanknit.in). The office and collage photos had no old caption.
const GALLERY_IMAGES = [
  ['High-Resolution Clothing Showroom Interior.webp', 'Entry and dispatch'],
  ['Bright Garment Warehouse Aisle.webp', 'Showroom aisle'],
  ['Bright Garment Wholesale Warehouse.webp', 'Men pullover section'],
  ['Bright Ladieswear Wholesale Showroom.webp', 'Ladies section'],
  ['Busy Kids’ Textile Store Interior.webp', 'Kids section'],
  ['Bright Textile Showroom Warehouse.webp', 'Stock floor'],
  ['Busy Textile Shop Packing Scene.webp', 'Customers shopping'],
  ['Bright Modern Open-Plan Office Workspace.webp', 'Our office'],
  ['Bright, Busy Office Workspace.webp', 'Accounts team'],
  ['Bright Knitwear Warehouse Showroom Collage-2.webp', 'Around the showroom'],
].map(([filename, title]) => ({ id: filename, src: `/facility_photos/${encodeURIComponent(filename)}`, title }));

// Tripled array for seamless infinite looping
const SLIDES = [...GALLERY_IMAGES, ...GALLERY_IMAGES, ...GALLERY_IMAGES];
const COUNT = GALLERY_IMAGES.length;

export default function GallerySection({ gallerySectionRef }) {
  const { t } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(COUNT); // Start in middle set
  const [isTransitioning, setIsTransitioning] = useState(true);

  const containerRef = useRef(null);
  const isInViewRef = useRef(false);
  const autoPlayTimerRef = useRef(null);
  const transitionFallbackRef = useRef(null);
  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;

  // Safe boundary normalization function
  const getNormalizedIndex = useCallback((idx) => {
    const mod = ((idx % COUNT) + COUNT) % COUNT;
    return COUNT + mod;
  }, []);

  // Function to advance to next slide safely
  const advanceSlide = useCallback(() => {
    if (document.hidden || !isInViewRef.current) return;

    setIsTransitioning(true);
    setCurrentIndex((prev) => prev + 1);

    // Fallback timer: if transitionend is suppressed or dropped by browser, normalize cleanly
    if (transitionFallbackRef.current) clearTimeout(transitionFallbackRef.current);
    transitionFallbackRef.current = setTimeout(() => {
      const cur = currentIndexRef.current;
      if (cur >= COUNT * 2 || cur < COUNT) {
        setIsTransitioning(false);
        setCurrentIndex(getNormalizedIndex(cur));
      }
    }, 1300);
  }, [getNormalizedIndex]);

  // Restart autoplay timer
  const resetAutoPlay = useCallback(() => {
    if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
    if (document.hidden || !isInViewRef.current) return;

    autoPlayTimerRef.current = setInterval(() => {
      advanceSlide();
    }, 4000);
  }, [advanceSlide]);

  // Manage autoplay interval & handle visibility + viewport intersection change
  useEffect(() => {
    const el = containerRef.current;
    let observer = null;
    if (el) {
      observer = new IntersectionObserver(([entry]) => {
        isInViewRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          resetAutoPlay();
        } else if (autoPlayTimerRef.current) {
          clearInterval(autoPlayTimerRef.current);
          autoPlayTimerRef.current = null;
        }
      }, { threshold: 0.05 });
      observer.observe(el);
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Tab is hidden in background: pause timer immediately so no intervals bundle
        if (autoPlayTimerRef.current) {
          clearInterval(autoPlayTimerRef.current);
          autoPlayTimerRef.current = null;
        }
        if (transitionFallbackRef.current) clearTimeout(transitionFallbackRef.current);
      } else {
        // Tab returned to active: normalize cleanly without transition, then restart fresh timer if in view
        setIsTransitioning(false);
        setCurrentIndex((prev) => getNormalizedIndex(prev));
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setIsTransitioning(true);
            if (isInViewRef.current) resetAutoPlay();
          });
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (observer) observer.disconnect();
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
      if (transitionFallbackRef.current) clearTimeout(transitionFallbackRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [resetAutoPlay, getNormalizedIndex]);

  // Seamless boundary wrap on transition end
  const handleTransitionEnd = useCallback((e) => {
    if (e && e.target !== e.currentTarget) return;
    if (transitionFallbackRef.current) clearTimeout(transitionFallbackRef.current);

    if (currentIndex >= COUNT * 2 || currentIndex < COUNT) {
      setIsTransitioning(false);
      setCurrentIndex((prev) => getNormalizedIndex(prev));
    }
  }, [currentIndex, getNormalizedIndex]);

  useEffect(() => {
    if (!isTransitioning) {
      const frame1 = requestAnimationFrame(() => {
        const frame2 = requestAnimationFrame(() => {
          setIsTransitioning(true);
        });
        return () => cancelAnimationFrame(frame2);
      });
      return () => cancelAnimationFrame(frame1);
    }
  }, [isTransitioning]);

  const handlePrev = () => {
    setIsTransitioning(true);
    setCurrentIndex((prev) => prev - 1);
    resetAutoPlay();
  };

  const handleNext = () => {
    setIsTransitioning(true);
    setCurrentIndex((prev) => prev + 1);
    resetAutoPlay();
  };

  const handleDotClick = (targetIndex) => {
    setIsTransitioning(true);
    const activeDot = ((currentIndex % COUNT) + COUNT) % COUNT;
    const diff = targetIndex - activeDot;
    setCurrentIndex((prev) => prev + diff);
    resetAutoPlay();
  };

  const activeDot = ((currentIndex % COUNT) + COUNT) % COUNT;

  return (
    <section
      className="gallery-overlay gallery-section-wrap"
      id="gallery"
      ref={(el) => {
        containerRef.current = el;
        if (gallerySectionRef) {
          if (typeof gallerySectionRef === 'function') gallerySectionRef(el);
          else gallerySectionRef.current = el;
        }
      }}
      role="region"
      aria-label={t("Inside Chaman Knit")}
    >
      <div className="gallery-container">
        {/* Centered Title row with no line */}
        <div className="category-title-row gallery-title-row">
          <h2 className="category-heading">{t("Inside Chaman Knit")}</h2>
        </div>

        {/* Endless looping wide carousel in the centre */}
        <div className="gallery-carousel-wrapper">
          <div className="gallery-stage">
            <div
              className="gallery-track"
              onTransitionEnd={handleTransitionEnd}
              style={{
                transform: `translateX(calc(50% - (var(--carousel-card-width) / 2) - ${currentIndex} * (var(--carousel-card-width) + var(--carousel-card-gap))))`,
                transition: isTransitioning
                  ? 'transform 1.15s cubic-bezier(0.65, 0, 0.35, 1)'
                  : 'none'
              }}
            >
              {SLIDES.map((slide, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <div
                    key={`${slide.id}-${idx}`}
                    className={`gallery-card ${isActive ? 'is-active' : ''}`}
                    onClick={() => {
                      if (!isActive) {
                        setIsTransitioning(true);
                        setCurrentIndex(idx);
                      }
                    }}
                  >
                    <div className="gallery-card-media">
                      <img
                        src={slide.src}
                        srcSet={`${slide.src.replace(/\.webp$/, '-720.webp')} 720w, ${slide.src} 1200w`}
                        sizes="(max-width: 768px) 90vw, 680px"
                        alt={t(slide.title)}
                        width="1200"
                        height="670"
                        loading="lazy"
                        decoding="async"
                        draggable="false"
                      />
                      <div className="gallery-card-gradient" />
                    </div>
                    <div className="gallery-card-info">
                      <h3 className="gallery-card-title">{t(slide.title)}</h3>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Carousel controls */}
          <div className="gallery-controls">
            <button
              className="gallery-nav-btn prev"
              onClick={handlePrev}
              aria-label={t("Previous photo")}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            {/* Pagination dots (No Glow) */}
            <div className="gallery-dots" role="tablist" aria-label={t("Gallery slides")}>
              {GALLERY_IMAGES.map((_, i) => (
                <button
                  key={i}
                  className={`gallery-dot ${i === activeDot ? 'active' : ''}`}
                  onClick={() => handleDotClick(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  role="tab"
                  aria-selected={i === activeDot}
                />
              ))}
            </div>

            <button
              className="gallery-nav-btn next"
              onClick={handleNext}
              aria-label={t("Next photo")}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
