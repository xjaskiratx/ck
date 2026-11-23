import React, { useRef, useEffect, useState } from 'react';
import { BRAND_CATEGORIES } from '../data/brands';

function BrandCategoryRow({ cat }) {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const [maxScroll, setMaxScroll] = useState(0);

  useEffect(() => {
    const updateScroll = () => {
      if (trackRef.current && viewportRef.current) {
        const overflow = trackRef.current.scrollWidth - viewportRef.current.clientWidth;
        setMaxScroll(Math.max(0, overflow));
      }
    };

    updateScroll();
    window.addEventListener('resize', updateScroll);
    const timer = setTimeout(updateScroll, 500);
    return () => {
      window.removeEventListener('resize', updateScroll);
      clearTimeout(timer);
    };
  }, [cat]);

  // Constant linear speed across all rows regardless of item count:
  // Active scroll is 84% of cycle (8% to 92%). For a constant linear speed of ~25 px/s:
  // duration = maxScroll / (0.84 * 25) ≈ maxScroll / 21
  const SPEED_FACTOR = 21;
  const scrollDurationSec = maxScroll > 0 ? Math.max(12, Math.round(maxScroll / SPEED_FACTOR)) : 24;

  return (
    <div className="brand-deal-row" id={`brands-${cat.id}`}>
      {/* Static Category Heading on Flush Left */}
      <div className="brand-deal-category-col">
        <h3 className="brand-deal-category-name">{cat.title}</h3>
      </div>

      {/* Ping-Pong Carousel Viewport */}
      <div
        className="brand-deal-carousel-viewport"
        ref={viewportRef}
        aria-label={`${cat.title} Brands Carousel`}
      >
        <div
          ref={trackRef}
          className={`brand-deal-carousel-track brand-deal-track-${cat.id}`}
          style={{
            '--scroll-end': `-${maxScroll}px`,
            animationDuration: `${scrollDurationSec}s`
          }}
        >
          {cat.brands.map((brand) => (
            <div
              key={`${cat.id}-${brand.name}`}
              className="brand-deal-card"
              title={brand.name}
            >
              <img
                src={brand.logo}
                alt={brand.name}
                className="brand-deal-logo"
                loading="lazy"
              />
            </div>
          ))}

          {/* Ending Tile: & many more... */}
          <div className="brand-deal-card brand-deal-more-card" title="And many more wholesale brands">
            <span className="brand-deal-more-text">&amp; many more...</span>
          </div>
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
