import React from 'react';
import { BRANDS } from '../data/products';

export default function BrandMarquee() {
  return (
    <div className="brands-marquee" aria-label="Partner Brands">
      <div className="marquee-track">
        {/* First set */}
        {BRANDS.map((brand, i) => (
          <span key={`b1-${i}`} className="marquee-item">
            {brand}
          </span>
        ))}
        {/* Seamless duplicate */}
        {BRANDS.map((brand, i) => (
          <span key={`b2-${i}`} className="marquee-item">
            {brand}
          </span>
        ))}
      </div>
    </div>
  );
}
