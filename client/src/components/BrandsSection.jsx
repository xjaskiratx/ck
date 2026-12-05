import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { BRAND_CATEGORIES } from '../data/brands';

const SPEED = 42; // px/sec - steady, readable speed

function wrapOffset(offset, loopWidth) {
  if (!loopWidth || loopWidth <= 0) return 0;
  return ((offset % loopWidth) + loopWidth) % loopWidth;
}

function BrandCategoryRow({ cat }) {
  const { t } = useLanguage();
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const offsetRef = useRef(0);
  const lastTimeRef = useRef(null);
  const rafIdRef = useRef(null);
  const loopWidthRef = useRef(0);

  const isHoveredRef = useRef(false);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartOffsetRef = useRef(0);

  const [isDragging, setIsDragging] = useState(false);

  const renderTrack = useCallback((offset) => {
    if (!trackRef.current) return;
    trackRef.current.style.transform = `translate3d(-${offset.toFixed(2)}px, 0, 0)`;
  }, []);

  const updateLoopWidth = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const secondSetStart = track.children[cat.brands.length];
    const loopWidth = secondSetStart ? secondSetStart.offsetLeft : track.scrollWidth / 2;
    loopWidthRef.current = Math.max(0, loopWidth);
    if (loopWidthRef.current > 0) {
      offsetRef.current = wrapOffset(offsetRef.current, loopWidthRef.current);
      renderTrack(offsetRef.current);
    }
  }, [cat.brands.length, renderTrack]);

  useEffect(() => {
    updateLoopWidth();
    window.addEventListener('resize', updateLoopWidth);
    const timer = setTimeout(updateLoopWidth, 350);
    return () => {
      window.removeEventListener('resize', updateLoopWidth);
      clearTimeout(timer);
    };
  }, [updateLoopWidth]);

  // Continuous infinite marquee auto-scroll
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    let isVisible = false;

    const animate = (timestamp) => {
      if (!isVisible || document.hidden) {
        rafIdRef.current = null;
        return;
      }
      if (lastTimeRef.current === null) {
        lastTimeRef.current = timestamp;
      }
      const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = timestamp;

      if (!isDraggingRef.current && !isHoveredRef.current && trackRef.current) {
        const loopWidth = loopWidthRef.current;
        if (loopWidth > 0) {
          const nextOffset = wrapOffset(offsetRef.current + SPEED * dt, loopWidth);
          offsetRef.current = nextOffset;
          renderTrack(nextOffset);
        }
      }

      rafIdRef.current = requestAnimationFrame(animate);
    };

    const startLoop = () => {
      if (rafIdRef.current === null && isVisible && !document.hidden) {
        lastTimeRef.current = null;
        rafIdRef.current = requestAnimationFrame(animate);
      }
    };

    const stopLoop = () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible) {
          updateLoopWidth();
          startLoop();
        } else {
          stopLoop();
        }
      },
      { rootMargin: '100px 0px' }
    );
    io.observe(vp);

    const onVisChange = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener('visibilitychange', onVisChange);

    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
      stopLoop();
    };
  }, [renderTrack, updateLoopWidth]);

  // Directional wheel listener with infinite wrap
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
        const loopWidth = loopWidthRef.current;
        const dx = rawDeltaX * multiplier;
        if (loopWidth > 0) {
          const nextOffset = wrapOffset(offsetRef.current + dx, loopWidth);
          offsetRef.current = nextOffset;
          renderTrack(nextOffset);
        }
      }
    };

    vp.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      vp.removeEventListener('wheel', handleWheel);
    };
  }, [renderTrack]);

  // Pointer drag events with infinite wrap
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
    const loopWidth = loopWidthRef.current;
    if (loopWidth > 0) {
      const nextOffset = wrapOffset(dragStartOffsetRef.current - deltaX, loopWidth);
      offsetRef.current = nextOffset;
      renderTrack(nextOffset);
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
      {/* Static Category Heading */}
      <div className="brand-deal-category-col">
        <h3 className="brand-deal-category-name">{t(cat.title)}</h3>
      </div>

      {/* Infinite Looping Brand Carousel Viewport */}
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
          {cat.brands.map((brand, bIdx) => (
            <div
              key={`${cat.id}-${brand.name}-${bIdx}`}
              className="brand-deal-card"
              title={brand.name}
            >
              <img
                src={brand.logo}
                alt={brand.name}
                className="brand-deal-logo"
                width="140"
                height="70"
                loading="lazy"
                decoding="async"
                draggable="false"
              />
            </div>
          ))}
          {cat.brands.map((brand, bIdx) => (
            <div
              key={`${cat.id}-dup-${brand.name}-${bIdx}`}
              className="brand-deal-card"
              aria-hidden="true"
            >
              <img
                src={brand.logo}
                alt=""
                className="brand-deal-logo"
                width="140"
                height="70"
                loading="lazy"
                decoding="async"
                draggable="false"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function BrandsSection() {
  const { t } = useLanguage();
  return (
    <section className="brands-deal-section" id="brands" aria-label={t("Brands We Deal In")}>
      <div className="brands-deal-container">
        {/* Section Header */}
        <div className="brands-deal-header">
          <h2 className="brands-deal-title">{t("BRANDS WE DEAL IN")}</h2>
          <p className="brands-deal-subtitle">
            {t("Trusted manufacturing and wholesale supply partner for leading fashion labels across Men's, Women's, and Kids' apparel.")}
          </p>
        </div>

        {/* 3 Infinite Category Rows */}
        <div className="brands-deal-rows">
          {BRAND_CATEGORIES.map((cat) => (
            <BrandCategoryRow key={cat.id} cat={cat} />
          ))}
        </div>
      </div>
    </section>
  );
}
