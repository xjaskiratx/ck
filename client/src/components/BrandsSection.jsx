import React from 'react';
import { BRAND_CATEGORIES } from '../data/brands';

export default function BrandsSection() {
  return (
    <section className="brands-deal-section" id="brands" aria-label="Brands We Deal In">
      <div className="brands-deal-container">
        {/* Section Header */}
        <div className="brands-deal-header">
          <div className="brands-deal-eyebrow">
            <span>PORTFOLIO & PARTNERSHIPS</span>
          </div>
          <h2 className="brands-deal-title">BRANDS WE DEAL IN</h2>
          <p className="brands-deal-subtitle">
            Trusted manufacturing and wholesale supply partner for leading fashion labels across Men's, Women's, and Kids' apparel.
          </p>
        </div>

        {/* 3 Endlessly Looping Category Rows */}
        <div className="brands-deal-rows">
          {BRAND_CATEGORIES.map((cat) => {
            // Duplicate brands for seamless 50% infinite translation
            const duplicatedBrands = [...cat.brands, ...cat.brands, ...cat.brands];

            return (
              <div key={cat.id} className="brand-deal-row" id={`brands-${cat.id}`}>
                {/* Static Category Heading on Flush Left */}
                <div className="brand-deal-category-col">
                  <span className="brand-deal-category-number">{cat.number}</span>
                  <h3 className="brand-deal-category-name">{cat.title}</h3>
                  <span className="brand-deal-category-count">{cat.count}</span>
                </div>

                {/* Right-to-Left Infinite Scrolling Carousel */}
                <div className="brand-deal-carousel-viewport" aria-label={`${cat.title} Brands Carousel`}>
                  <div
                    className={`brand-deal-carousel-track brand-deal-track-${cat.id}`}
                    style={{ animationDuration: cat.duration }}
                  >
                    {duplicatedBrands.map((brand, idx) => (
                      <div
                        key={`${cat.id}-${brand.name}-${idx}`}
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
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
