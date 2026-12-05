import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useRef, useEffect } from 'react';
import { attachAutoScroll, attachHorizontalWheelLock } from '../utils/carouselWheel';
import ProductCard from './ProductCard';

function CategorySection({ category, products }) {
  const { t } = useLanguage();
  const gridRef = useRef(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    return attachHorizontalWheelLock(grid, { enableMouseDrag: true });
  }, []);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return undefined;
    return attachAutoScroll(grid);
  }, [products.length]);

  return (
    <section className="category-section" id={`cat-${category.id}`}>
      <div className="category-title-row">
        <h3 className="category-heading">
          {t(category.name)}<span className="category-count">({products.length} {t("Categories)")}</span>
        </h3>
      </div>

      <div
        className="category-cards-grid"
        ref={gridRef}
      >
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            isCategoryCard={true}
          />
        ))}
      </div>
    </section>
  );
}

export default React.memo(CategorySection);
