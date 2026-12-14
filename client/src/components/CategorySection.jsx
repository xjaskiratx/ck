import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useRef, useEffect } from 'react';
import { attachAutoScroll, attachHorizontalWheelLock } from '../utils/carouselWheel';
import { catalogueLabel } from '../i18n/catalogueLanguage';

// One category tile: its title image and name, linking to the catalogue filtered to that category.
function CategoryTile({ gender, tile }) {
  const { t, language } = useLanguage();
  const title = catalogueLabel(tile.title, language);
  const href = `/catalogue?${new URLSearchParams({ category: gender, subcategory: tile.subcategory })}`;
  return (
    <a className="product-card category-tile" href={href} draggable="false">
      <span className="card-img-wrap">
        <img
          src={tile.img}
          alt=""
          width="400"
          height="400"
          loading="lazy"
          decoding="async"
          draggable="false"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = '/men1.webp';
          }}
        />
      </span>
      <span className="category-tile-body">
        <span className="category-tile-title">{title}</span>
        <span className="category-tile-cta">{t("View styles")} <span aria-hidden="true">→</span></span>
      </span>
    </a>
  );
}

function CategorySection({ category, tiles }) {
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
    // Shared helper: pauses off-screen, on a hidden tab, on touch/hover/focus; skips reduced motion.
    // 0.016 px/ms: the category drift speed Jaskirat set in the Android fix (16e7b74).
    return attachAutoScroll(grid, { speed: 0.016 });
  }, [tiles.length]);

  return (
    <section className="category-section" id={`cat-${category.id}`}>
      <div className="category-title-row">
        <h3 className="category-heading">
          {t(category.name)}<span className="category-count">({tiles.length} {t("Categories)")}</span>
        </h3>
      </div>

      <div
        className="category-cards-grid"
        ref={gridRef}
      >
        {tiles.map((tile) => (
          <CategoryTile key={tile.subcategory} gender={category.id} tile={tile} />
        ))}
      </div>
    </section>
  );
}

export default React.memo(CategorySection);
