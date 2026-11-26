import React, { useRef, useEffect } from 'react';
import ProductCard from './ProductCard';

function CategorySection({ category, products }) {
  const gridRef = useRef(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    // Directional wheel listener:
    // - Horizontal scroll: only scroll carousel and lock site scroll
    // - Vertical scroll: allow site scroll to naturally pass through (scroll in and out of carousels)
    const handleWheel = (e) => {
      const rawDeltaX = e.deltaX || (e.shiftKey ? e.deltaY : 0);
      const rawDeltaY = e.shiftKey ? 0 : e.deltaY;
      const isHorizontal = Math.abs(rawDeltaX) > Math.abs(rawDeltaY);

      if (isHorizontal) {
        e.preventDefault();
        e.stopPropagation();
        const multiplier = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
        grid.scrollLeft += rawDeltaX * multiplier;
      }
      // Vertical scroll bubbles naturally to scroll the site in and out of carousels
    };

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

      // Only listen to window mouse events while actively dragging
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

    grid.addEventListener('wheel', handleWheel, { passive: false });
    grid.addEventListener('mousedown', handleMouseDown);
    grid.addEventListener('click', handleClickCapture, true);

    return () => {
      grid.removeEventListener('wheel', handleWheel);
      grid.removeEventListener('mousedown', handleMouseDown);
      grid.removeEventListener('click', handleClickCapture, true);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  return (
    <section className="category-section" id={`cat-${category.id}`}>
      <div className="category-title-row">
        <h3 className="category-heading">
          {category.name}<span className="category-count">({products.length} Categories)</span>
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
