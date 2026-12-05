import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { BRAND_CATEGORIES } from '../data/brands';
import { createSpringRebound, prefersReducedMotion } from '../utils/rubberBand';

const SPEED = 42; // px/sec - steady, readable speed
const END_PAUSE_SECONDS = 1.4; // pause at each end (left start and right flush end)

function BrandCategoryRow({ cat }) {
  const { t } = useLanguage();
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const offsetRef = useRef(0);
  const directionRef = useRef(1); // 1 = towards right end, -1 = towards left start
  const pauseTimerRef = useRef(0);
  const lastTimeRef = useRef(null);
  const rafIdRef = useRef(null);
  const maxScrollRef = useRef(0);

  const isHoveredRef = useRef(false);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartOffsetRef = useRef(0);
  const springRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);

  const renderTrack = useCallback((baseOffset, stretchX = 0) => {
    if (!trackRef.current) return;
    trackRef.current.style.transform = `translate3d(${(-baseOffset + stretchX).toFixed(2)}px, 0, 0)`;
  }, []);

  useEffect(() => {
    const spring = createSpringRebound((x) => {
      renderTrack(offsetRef.current, x);
    }, { stiffness: 250, damping: 22 });
    springRef.current = spring;
    return () => spring.destroy();
  }, [renderTrack]);

  const updateMaxScroll = useCallback(() => {
    if (!trackRef.current || !viewportRef.current) return;
    const maxScroll = Math.max(0, trackRef.current.scrollWidth - viewportRef.current.clientWidth);
    maxScrollRef.current = maxScroll;
    if (offsetRef.current > maxScroll) {
      offsetRef.current = maxScroll;
      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(-${maxScroll}px, 0, 0)`;
      }
    }
  }, []);

  useEffect(() => {
    updateMaxScroll();
    window.addEventListener('resize', updateMaxScroll);
    const timer = setTimeout(updateMaxScroll, 350);
    return () => {
      window.removeEventListener('resize', updateMaxScroll);
      clearTimeout(timer);
    };
  }, [updateMaxScroll]);

  // Pendulum auto-scroll: glides from left end to right flush end, pauses, then glides back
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

      if (!isDraggingRef.current && !isHoveredRef.current && trackRef.current && Math.abs(springRef.current?.getOffset() || 0) < 0.25) {
        const maxScroll = maxScrollRef.current;

        if (maxScroll > 0) {
          if (pauseTimerRef.current > 0) {
            pauseTimerRef.current -= dt;
          } else {
            let nextOffset = offsetRef.current + directionRef.current * SPEED * dt;

            if (nextOffset >= maxScroll) {
              nextOffset = maxScroll;
              directionRef.current = -1; // reverse towards left
              pauseTimerRef.current = END_PAUSE_SECONDS; // pause at right flush end
            } else if (nextOffset <= 0) {
              nextOffset = 0;
              directionRef.current = 1; // reverse towards right
              pauseTimerRef.current = END_PAUSE_SECONDS; // pause at left end
            }

            offsetRef.current = nextOffset;
            renderTrack(nextOffset, 0);
          }
        } else {
          renderTrack(0, 0);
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
          updateMaxScroll();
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
  }, [updateMaxScroll]);

  // Directional wheel listener:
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
        const maxScroll = maxScrollRef.current;
        const dx = rawDeltaX * multiplier;
        if (maxScroll > 0) {
          const candidate = offsetRef.current + dx;
          const spring = springRef.current;
          if (!prefersReducedMotion() && spring) {
            if (candidate < 0) {
              offsetRef.current = 0;
              spring.stretchTo(-candidate, 68, 0.45);
              spring.scheduleWheelRelease(110);
              return;
            }
            if (candidate > maxScroll) {
              offsetRef.current = maxScroll;
              spring.stretchTo(maxScroll - candidate, 68, 0.45);
              spring.scheduleWheelRelease(110);
              return;
            }
            if (Math.abs(spring.getOffset()) > 0.25) {
              spring.stretchTo(0, 68, 0.45);
            }
          }
          const newOffset = Math.max(0, Math.min(maxScroll, candidate));
          offsetRef.current = newOffset;
          renderTrack(newOffset, 0);
        }
      }
    };

    vp.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      vp.removeEventListener('wheel', handleWheel);
    };
  }, [renderTrack]);

  // Pointer drag events for holding and dragging with mouse or touch
  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    isDraggingRef.current = true;
    dragStartXRef.current = e.clientX;
    dragStartOffsetRef.current = offsetRef.current;
    springRef.current?.stopAnim();
    setIsDragging(true);

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (_) {}
  };

  const handlePointerMove = (e) => {
    if (!isDraggingRef.current) return;
    const deltaX = e.clientX - dragStartXRef.current;
    const maxScroll = maxScrollRef.current;
    if (maxScroll > 0) {
      const candidate = dragStartOffsetRef.current - deltaX;
      const spring = springRef.current;
      if (!prefersReducedMotion() && spring) {
        if (candidate < 0) {
          offsetRef.current = 0;
          spring.stretchTo(-candidate, 72, 0.45);
          return;
        }
        if (candidate > maxScroll) {
          offsetRef.current = maxScroll;
          spring.stretchTo(maxScroll - candidate, 72, 0.45);
          return;
        }
        if (Math.abs(spring.getOffset()) > 0.25) {
          spring.stretchTo(0, 72, 0.45);
        }
      }
      const newOffset = Math.max(0, Math.min(maxScroll, candidate));
      offsetRef.current = newOffset;
      renderTrack(newOffset, 0);
    }
  };

  const handlePointerUp = (e) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);
    springRef.current?.release();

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

      {/* Draggable Pendulum Carousel Viewport */}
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
          {/* "& many more..." card on the right flush end */}
          <div
            className="brand-deal-card brand-deal-more-card"
            title={t("And many more wholesale brands")}
          >
            <span className="brand-deal-more-text">{t("& many more...")}</span>
          </div>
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

        {/* 3 Pendulum Category Rows */}
        <div className="brands-deal-rows">
          {BRAND_CATEGORIES.map((cat) => (
            <BrandCategoryRow key={cat.id} cat={cat} />
          ))}
        </div>
      </div>
    </section>
  );
}
