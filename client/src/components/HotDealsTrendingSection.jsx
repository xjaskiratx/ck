import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useRef, useEffect } from 'react';
import { useCatalogueCollection } from '../data/useCatalogueCollection';
import { attachAutoScroll, attachHorizontalWheelLock } from '../utils/carouselWheel';
import ProductCard from './ProductCard';


function DealsCarouselRow({ title, items }) {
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
  }, [items.length]);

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
