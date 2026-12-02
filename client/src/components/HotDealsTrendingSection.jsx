import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useRef, useEffect } from 'react';
import { useCatalogueCollection } from '../data/useCatalogueCollection';
import { attachHorizontalWheelLock } from '../utils/carouselWheel';
import ProductCard from './ProductCard';


function DealsCarouselRow({ title, items }) {
  const gridRef = useRef(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const detachWheel = attachHorizontalWheelLock(grid);

    let isDown = false;
    let startX = 0;
    let initialScrollLeft = 0;
    let hasDragged = false;

    const handleMouseMove = (e) => {
      if (!isDown) return;
      const x = e.pageX - grid.offsetLeft;
      const walk = (x - startX) * 1.35;
      if (Math.abs(walk) > 4) {
        hasDragged = true;
      }
      grid.scrollLeft = initialScrollLeft - walk;
    };

    const handleMouseUp = () => {
      if (!isDown) return;
      isDown = false;
      grid.classList.remove('is-dragging');
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    const handleMouseDown = (e) => {
      if (e.button !== 0) return;
      isDown = true;
      hasDragged = false;
      startX = e.pageX - grid.offsetLeft;
      initialScrollLeft = grid.scrollLeft;
      grid.classList.add('is-dragging');

      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    };

    const handleClickCapture = (e) => {
      if (hasDragged) {
        e.preventDefault();
        e.stopPropagation();
        hasDragged = false;
      }
    };

    grid.addEventListener('mousedown', handleMouseDown);
    grid.addEventListener('click', handleClickCapture, true);

    return () => {
      detachWheel();
      grid.removeEventListener('mousedown', handleMouseDown);
      grid.removeEventListener('click', handleClickCapture, true);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  return (
    <div className="deals-row-wrapper">
      {title && (
        <div className="deals-subtitle-row">
          <h3 className="deals-row-title">{title}</h3>
        </div>
      )}
      <div className="category-cards-grid" ref={gridRef}>
        {items.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
          />
        ))}
      </div>
    </div>
  );
}

export default function HotDealsTrendingSection() {
  const { t } = useLanguage();
  const hotDeals = useCatalogueCollection('hot-deals');
  const trending = useCatalogueCollection('trending');
  const unavailable = hotDeals.error || trending.error;
  return (
    <section className="deals-trending-section" id="deals">
      <div className="deals-trending-container">
        <div className="deals-section-header">
          <h2 className="deals-main-title">{t("Hot Deals & Trending Now")}</h2>
        </div>

        <DealsCarouselRow
          title={t("Hot Deals")}
          items={hotDeals.products}
        />

        <DealsCarouselRow
          title={t("Trending Now")}
          items={trending.products}
        />
        {unavailable && <p role="status">{t("Some featured styles could not be loaded.")}</p>}
      </div>
    </section>
  );
}
