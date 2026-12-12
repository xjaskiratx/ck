import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useRef, useEffect } from 'react';
import { attachHorizontalWheelLock } from '../utils/carouselWheel';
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
    if (!grid || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let paused = false;
    let previousTime = performance.now();
    let scrollPos = grid.scrollLeft;
    let frameId;
    const pause = () => { paused = true; };
    const resume = () => {
      paused = false;
      scrollPos = grid.scrollLeft;
      previousTime = performance.now();
    };
    const tick = (now) => {
      const elapsed = Math.min(now - previousTime, 50);
      previousTime = now;
      if (!paused && grid.scrollWidth > grid.clientWidth) {
        const maxScroll = grid.scrollWidth - grid.clientWidth;
        scrollPos += elapsed * 0.016;
        if (scrollPos >= maxScroll) scrollPos = 0;
        grid.scrollLeft = scrollPos;
      }
      frameId = requestAnimationFrame(tick);
    };

    grid.addEventListener('pointerenter', pause);
    grid.addEventListener('pointerleave', resume);
    grid.addEventListener('pointerdown', pause);
    grid.addEventListener('pointerup', resume);
    grid.addEventListener('pointercancel', resume);
    grid.addEventListener('touchstart', pause, { passive: true });
    grid.addEventListener('touchend', resume, { passive: true });
    grid.addEventListener('touchcancel', resume, { passive: true });
    grid.addEventListener('focusin', pause);
    grid.addEventListener('focusout', resume);
    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      grid.removeEventListener('pointerenter', pause);
      grid.removeEventListener('pointerleave', resume);
      grid.removeEventListener('pointerdown', pause);
      grid.removeEventListener('pointerup', resume);
      grid.removeEventListener('pointercancel', resume);
      grid.removeEventListener('touchstart', pause);
      grid.removeEventListener('touchend', resume);
      grid.removeEventListener('touchcancel', resume);
      grid.removeEventListener('focusin', pause);
      grid.removeEventListener('focusout', resume);
    };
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
