import React from 'react';
import { CATEGORIES, CATALOGUE_PRODUCTS } from '../data/products';
import CategorySection from './CategorySection';

export default function CatalogueOverlay({ blackSectionRef }) {
  return (
    <section
      className="catalogue-overlay catalogue-section-wrap"
      id="catalogue"
      ref={blackSectionRef}
      role="region"
      aria-label="Product Showcase"
    >
      <div className="catalogue-scroll-container">
        {CATEGORIES.map((cat) => {
          const catProducts = CATALOGUE_PRODUCTS.filter((p) => p.category === cat.id);
          return (
            <CategorySection
              key={cat.id}
              category={cat}
              products={catProducts}
            />
          );
        })}
      </div>
    </section>
  );
}
