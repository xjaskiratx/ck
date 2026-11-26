import React, { useRef, useEffect, useState, useCallback } from 'react';
import { BRAND_CATEGORIES } from '../data/brands';

const SPEED = 28; // Exact same constant speed (px/sec) across all 3 carousels
const SETS_COUNT = 3; // Seamless endless wrapping

function BrandCategoryRow({ cat }) {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const offsetRef = useRef(0);
  const lastTimeRef = useRef(null);
  const rafIdRef = useRef(null);
  const singleSetWidthRef = useRef(0);

  const isHoveredRef = useRef(false);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartOffsetRef = useRef(0);

  const [isDragging, setIsDragging] = useState(false);

  // Measure 1 complete set width accurately (brands + "& many more..." cell)
  const measureSetWidth = useCallback(() => {
    if (!trackRef.current) return;
    const cards = trackRef.current.querySelectorAll('.brand-deal-card');
    const itemsPerSet = cat.brands.length + 1;
    if (cards.length > itemsPerSet) {
      const setWidth = cards[itemsPerSet].offsetLeft - cards[0].offsetLeft;
      if (setWidth > 0) {
        singleSetWidthRef.current = setWidth;
      }
    }
  }, [cat.brands.length]);

  useEffect(() => {
    measureSetWidth();
    window.addEventListener('resize', measureSetWidth);
    const timer = setTimeout(measureSetWidth, 300);
    return () => {
      window.removeEventListener('resize', measureSetWidth);
      clearTimeout(timer);
    };
  }, [measureSetWidth]);

  // Synchronized continuous auto-scroll at exact same speed & direction
  useEffect(() => {
    const animate = (timestamp) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = timestamp;
      }
      const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = timestamp;

      const setWidth = singleSetWidthRef.current;
      if (!isDraggingRef.current && !isHoveredRef.current && setWidth > 0) {
        offsetRef.current += SPEED * dt;
        if (offsetRef.current >= setWidth) {
          offsetRef.current -= setWidth;
        }
        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(-${offsetRef.current}px, 0, 0)`;
        }
      }

      rafIdRef.current = requestAnimationFrame(animate);
    };

    rafIdRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  // Directional wheel listener on brand carousel:
  // - Horizontal scroll: scroll carousel offset and lock site scroll
  // - Vertical scroll: allow site scroll to naturally pass through
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;

    const handleWheel = (e) => {
      const rawDeltaX = e.deltaX || (e.shiftKey ? e.deltaY : 0);
      const rawDeltaY = e.shiftKey ? 0 : e.deltaY;
      const isHorizontal = Math.abs(rawDeltaX) > Math.abs(rawDeltaY);

      if (isHorizontal) {
        e.preventDefault();
        e.stopPropagation();
        const multiplier = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
        const setWidth = singleSetWidthRef.current;
        if (setWidth > 0) {
          let newOffset = offsetRef.current + rawDeltaX * multiplier;
          newOffset = ((newOffset % setWidth) + setWidth) % setWidth;
          offsetRef.current = newOffset;
          if (trackRef.current) {
            trackRef.current.style.transform = `translate3d(-${newOffset}px, 0, 0)`;
          }
        }
      }
    };

    vp.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      vp.removeEventListener('wheel', handleWheel);
    };
  }, []);

  // Pointer drag events for holding and dragging with mouse or touch
  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    isDraggingRef.current = true;
    dragStartXRef.current = e.clientX;
    dragStartOffsetRef.current = offsetRef.current;
    setIsDragging(true);

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (_) {}
  };

  const handlePointerMove = (e) => {
    if (!isDraggingRef.current) return;
    const deltaX = e.clientX - dragStartXRef.current;
    let newOffset = dragStartOffsetRef.current - deltaX;

    const setWidth = singleSetWidthRef.current;
    if (setWidth > 0) {
      newOffset = ((newOffset % setWidth) + setWidth) % setWidth;
    }

    offsetRef.current = newOffset;
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(-${newOffset}px, 0, 0)`;
    }
  };

  const handlePointerUp = (e) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch (_) {}
  };

  return (
    <div className="brand-deal-row" id={`brands-${cat.id}`}>
      {/* Static Category Heading on Flush Left */}
      <div className="brand-deal-category-col">
        <h3 className="brand-deal-category-name">{cat.title}</h3>
      </div>

      {/* Synchronized & Draggable Carousel Viewport */}
      <div
        className={`brand-deal-carousel-viewport ${isDragging ? 'is-dragging' : ''}`}
        ref={viewportRef}
        aria-label={`${cat.title} Brands Carousel`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onMouseEnter={() => {
          isHoveredRef.current = true;
        }}
        onMouseLeave={() => {
          isHoveredRef.current = false;
        }}
      >
        <div
          ref={trackRef}
          className={`brand-deal-carousel-track brand-deal-track-${cat.id}`}
        >
          {Array.from({ length: SETS_COUNT }).map((_, setIdx) => (
            <React.Fragment key={`set-${setIdx}`}>
              {cat.brands.map((brand, bIdx) => (
                <div
                  key={`${cat.id}-${setIdx}-${brand.name}-${bIdx}`}
                  className="brand-deal-card"
                  title={brand.name}
                >
                  <img
                    src={brand.logo}
                    alt={brand.name}
                    className="brand-deal-logo"
                    loading="lazy"
                    draggable="false"
                  />
                </div>
              ))}
              <div
                key={`${cat.id}-${setIdx}-more`}
                className="brand-deal-card brand-deal-more-card"
                title="And many more wholesale brands"
              >
                <span className="brand-deal-more-text">&amp; many more...</span>
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function BrandsSection() {
  return (
    <section className="brands-deal-section" id="brands" aria-label="Brands We Deal In">
      <div className="brands-deal-container">
        {/* Section Header */}
        <div className="brands-deal-header">
          <h2 className="brands-deal-title">BRANDS WE DEAL IN</h2>
          <p className="brands-deal-subtitle">
            Trusted manufacturing and wholesale supply partner for leading fashion labels across Men's, Women's, and Kids' apparel.
          </p>
        </div>

        {/* 3 Scrolling Category Rows */}
        <div className="brands-deal-rows">
          {BRAND_CATEGORIES.map((cat) => (
            <BrandCategoryRow key={cat.id} cat={cat} />
          ))}
        </div>
      </div>
    </section>
  );
}
