import React from 'react';
import ProductCard from './ProductCard';

export default function CategorySection({ category, products }) {
  return (
    <section className="category-section" id={`cat-${category.id}`}>
      <div className="category-title-row">
        <h3 className="category-heading">{category.name}</h3>
      </div>

      <div className="category-cards-grid">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
