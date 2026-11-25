import React, { useMemo } from 'react';
import { CATEGORIES, CATALOGUE_PRODUCTS } from '../data/products';
import CategorySection from './CategorySection';

export default function CatalogueOverlay({ blackSectionRef }) {
  const productsByCategory = useMemo(() => {
    const map = {};
    for (const p of CATALOGUE_PRODUCTS) {
      if (!map[p.category]) map[p.category] = [];
      map[p.category].push(p);
    }
    return map;
  }, []);

  return (
    <section
      className="catalogue-overlay catalogue-section-wrap"
      id="catalogue"
      ref={blackSectionRef}
      role="region"
      aria-label="Product Showcase"
    >
      <div className="catalogue-scroll-container">
        {CATEGORIES.map((cat) => (
          <CategorySection
            key={cat.id}
            category={cat}
            products={productsByCategory[cat.id] || []}
          />
        ))}
      </div>
    </section>
  );
}
