import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useRef, useEffect } from 'react';
import { attachHorizontalWheelLock } from '../utils/carouselWheel';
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
    if (!grid || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let paused = false;
    let previousTime = performance.now();
    let frameId;
    const pause = () => { paused = true; };
    const resume = () => {
      paused = false;
      previousTime = performance.now();
    };
    const tick = (now) => {
      const elapsed = Math.min(now - previousTime, 50);
      previousTime = now;
      if (!paused && grid.scrollWidth > grid.clientWidth) {
        const maxScroll = grid.scrollWidth - grid.clientWidth;
        const nextScroll = grid.scrollLeft + elapsed * 0.012;
        grid.scrollLeft = nextScroll >= maxScroll ? 0 : nextScroll;
      }
      frameId = requestAnimationFrame(tick);
    };

    grid.addEventListener('pointerenter', pause);
    grid.addEventListener('pointerleave', resume);
    grid.addEventListener('pointerdown', pause);
    grid.addEventListener('pointerup', resume);
    grid.addEventListener('focusin', pause);
    grid.addEventListener('focusout', resume);
    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      grid.removeEventListener('pointerenter', pause);
      grid.removeEventListener('pointerleave', resume);
      grid.removeEventListener('pointerdown', pause);
      grid.removeEventListener('pointerup', resume);
      grid.removeEventListener('focusin', pause);
      grid.removeEventListener('focusout', resume);
    };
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
