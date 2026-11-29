import React, { useMemo } from 'react';
import { CATEGORIES } from '../data/products';
import { useCatalogueCollection } from '../data/useCatalogueCollection';
import CategorySection from './CategorySection';

export default function CatalogueOverlay({ blackSectionRef }) {
  const { products, error } = useCatalogueCollection('homepage');
  const productsByCategory = useMemo(() => {
    const map = {};
    for (const p of products) {
      if (!map[p.category]) map[p.category] = [];
      map[p.category].push(p);
    }
    return map;
  }, [products]);

  return (
    <section className="catalogue-overlay catalogue-section-wrap" id="catalogue" ref={blackSectionRef} role="region" aria-label="Product Showcase">
      <div className="catalogue-scroll-container">
        <div className="deals-section-header catalogue-section-header"><h2 className="deals-main-title">Shop by Category</h2></div>
        {error && <p role="status">Category previews could not be loaded.</p>}
        {CATEGORIES.map((cat) => <CategorySection key={cat.id} category={cat} products={productsByCategory[cat.id] || []} />)}
      </div>
    </section>
  );
}
