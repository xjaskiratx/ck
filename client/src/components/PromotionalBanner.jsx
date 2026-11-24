import React, { useState, useEffect, useRef, useCallback } from 'react';

const BANNERS = [
  {
    id: 'banner-sale',
    src: '/promotion_banner.jpg',
    alt: "The Big Clothing Sale - Men's Wear, Women's Wear, Kids' Wear Up To 50% Off"
  },
  {
    id: 'banner-seasonal',
    src: '/promotion_banner_0.jpg',
    alt: "The Seasonal Sale - Refresh Your Wardrobe - Men's, Women's, Kids' Up To 50% Off"
  },
  {
    id: 'banner-retro',
    src: '/promotional_banner_1.jpg',
    alt: "Refresh Your Wardrobe! - Men's, Women's, Kids' Wear Up To 50% Off"
  }
];

// Slides with clone at head and tail for seamless infinite endless looping:
// [Banner 2 (clone), Banner 0, Banner 1, Banner 2, Banner 0 (clone)]
const EXTENDED_SLIDES = [
  BANNERS[BANNERS.length - 1],
  ...BANNERS,
  BANNERS[0]
];

export default function PromotionalBanner({ scrollToCategory }) {
  // Start at index 1 (Banner 0)
  const [currentIndex, setCurrentIndex] = useState(1);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStartX = useRef(0);
  const hasDraggedRef = useRef(false);
  const autoPlayTimerRef = useRef(null);
  const trackRef = useRef(null);

  const totalOriginal = BANNERS.length;

  const handleNext = useCallback(() => {
    setIsTransitioning(true);
    setCurrentIndex((prev) => prev + 1);
  }, []);

  const handlePrev = useCallback(() => {
    setIsTransitioning(true);
    setCurrentIndex((prev) => prev - 1);
  }, []);

  // Auto-play interval: loop endlessly every 4.5 seconds when not hovered/dragging
  useEffect(() => {
    if (isHovered || isDragging) return;

    autoPlayTimerRef.current = setInterval(() => {
      handleNext();
    }, 4500);

    return () => {
      if (autoPlayTimerRef.current) {
        clearInterval(autoPlayTimerRef.current);
      }
    };
  }, [isHovered, isDragging, handleNext]);

  // Seamless jump when transitioning to cloned slides
  const handleTransitionEnd = () => {
    if (currentIndex >= EXTENDED_SLIDES.length - 1) {
      // Reached cloned first slide -> snap instantly to real first slide
      setIsTransitioning(false);
      setCurrentIndex(1);
    } else if (currentIndex <= 0) {
      // Reached cloned last slide -> snap instantly to real last slide
      setIsTransitioning(false);
      setCurrentIndex(totalOriginal);
    }
  };

  // Re-enable CSS transitions after instantaneous snap
  useEffect(() => {
    if (!isTransitioning) {
      const raf = requestAnimationFrame(() => {
        setIsTransitioning(true);
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [isTransitioning]);

  // Pointer / Mouse drag to swipe
  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    setIsDragging(true);
    hasDraggedRef.current = false;
    dragStartX.current = e.clientX;
    setDragOffset(0);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const delta = e.clientX - dragStartX.current;
    if (Math.abs(delta) > 5) {
      hasDraggedRef.current = true;
    }
    setDragOffset(delta);
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);

    const threshold = 60; // drag threshold in px
    if (dragOffset < -threshold) {
      handleNext();
    } else if (dragOffset > threshold) {
      handlePrev();
    }
    setDragOffset(0);
  };

  const handleCategoryNav = (catId) => (e) => {
    if (hasDraggedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    e.preventDefault();
    if (scrollToCategory) {
      scrollToCategory(catId);
    } else {
      const el = document.getElementById(`cat-${catId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <section
      className="promo-full-banner-section"
      id="promo-banner"
      aria-label="Promotional Banners Carousel"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        if (isDragging) handlePointerUp();
      }}
    >
      <div
        className="promo-carousel-container"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Sliding Infinite Track */}
        <div
          ref={trackRef}
          className="promo-carousel-track"
          style={{
            transform: `translateX(calc(-${currentIndex * 100}% + ${dragOffset}px))`,
            transition: isTransitioning && !isDragging
              ? 'transform 750ms cubic-bezier(0.25, 1, 0.5, 1)'
              : 'none'
          }}
          onTransitionEnd={handleTransitionEnd}
        >
          {EXTENDED_SLIDES.map((banner, index) => (
            <div
              key={`${banner.id}-${index}`}
              className="promo-carousel-slide"
              aria-hidden={index !== currentIndex}
            >
              <img
                src={banner.src}
                alt={banner.alt}
                className="promo-full-banner-img"
                loading={index === 1 ? 'eager' : 'lazy'}
                draggable="false"
              />

              {/* 3 Interactive Hotspot Navigation Zones */}
              <div className="promo-banner-overlay-links">
                <a
                  href="#cat-men"
                  onClick={handleCategoryNav('men')}
                  className="promo-banner-hotspot"
                  aria-label="Shop Men's Wear Sale"
                  title="Shop Men's Wear"
                />
                <a
                  href="#cat-women"
                  onClick={handleCategoryNav('women')}
                  className="promo-banner-hotspot"
                  aria-label="Shop Women's Wear Sale"
                  title="Shop Women's Wear"
                />
                <a
                  href="#cat-kids"
                  onClick={handleCategoryNav('kids')}
                  className="promo-banner-hotspot"
                  aria-label="Shop Kids' Wear Sale"
                  title="Shop Kids' Wear"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Previous Chevron Button */}
        <button
          type="button"
          className="promo-carousel-arrow prev"
          onClick={handlePrev}
          aria-label="Previous promotional banner"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        {/* Next Chevron Button */}
        <button
          type="button"
          className="promo-carousel-arrow next"
          onClick={handleNext}
          aria-label="Next promotional banner"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>
    </section>
  );
}
