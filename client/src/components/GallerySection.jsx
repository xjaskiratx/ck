import React, { useState, useEffect, useRef, useCallback } from 'react';

const GALLERY_IMAGES = [
  {
    id: 1,
    src: '/facility.webp',
    title: 'Main Manufacturing Complex & Facility',
    subtitle: 'High-Capacity Automated Knitting Plant – Ludhiana Facility'
  },
  {
    id: 2,
    src: '/facility.webp',
    title: 'Circular Knitting Machinery Bays',
    subtitle: 'Precision Multi-Gauge Production Line'
  },
  {
    id: 3,
    src: '/facility.webp',
    title: 'Yarn Lab & Color Development Center',
    subtitle: 'In-House Dyeing, Spectrophotometry & Shade Matching'
  },
  {
    id: 4,
    src: '/facility.webp',
    title: 'Industrial Finishing & Steaming Plant',
    subtitle: 'Pre-Shrunk Conditioning & Continuous Quality Inspection'
  },
  {
    id: 5,
    src: '/facility.webp',
    title: 'Corporate Headquarters & Facade',
    subtitle: 'Administrative & Merchandising Executive Offices'
  },
  {
    id: 6,
    src: '/facility.webp',
    title: 'Design Studio & Client Showroom',
    subtitle: 'Buyer Presentation Floor & Seasonal Knitwear Range'
  },
  {
    id: 7,
    src: '/facility.webp',
    title: 'Master Showroom & Swatch Archive',
    subtitle: 'Comprehensive Knitwear Library & Prototype Hub'
  },
  {
    id: 8,
    src: '/facility.webp',
    title: 'Logistics, Warehouse & FOB Staging Area',
    subtitle: 'Bulk Packaging, Palletizing & Global Export Despatch'
  }
];

// Tripled array for seamless infinite looping
const SLIDES = [...GALLERY_IMAGES, ...GALLERY_IMAGES, ...GALLERY_IMAGES];
const COUNT = GALLERY_IMAGES.length;

export default function GallerySection({ gallerySectionRef }) {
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
      aria-label="Facility Gallery"
    >
      <div className="gallery-container">
        {/* Centered Title row with no line */}
        <div className="category-title-row gallery-title-row">
          <h2 className="category-heading">FACILITY & PRODUCTION</h2>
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
                        alt={slide.title}
                        width="1600"
                        height="893"
                        loading="lazy"
                        decoding="async"
                        draggable="false"
                      />
                      <div className="gallery-card-gradient" />
                    </div>
                    <div className="gallery-card-info">
                      <span className="gallery-card-badge">
                        AREA {String(((idx % COUNT) + 1)).padStart(2, '0')}
                      </span>
                      <h3 className="gallery-card-title">{slide.title}</h3>
                      <p className="gallery-card-sub">{slide.subtitle}</p>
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
              aria-label="Previous facility photo"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            {/* Pagination dots (No Glow) */}
            <div className="gallery-dots" role="tablist" aria-label="Facility slides">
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
              aria-label="Next facility photo"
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
