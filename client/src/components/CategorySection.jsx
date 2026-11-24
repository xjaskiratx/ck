import React, { useRef, useEffect, useState } from 'react';
import ProductCard from './ProductCard';

export default function CategorySection({ category, products }) {
  const gridRef = useRef(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    // Directional wheel listener:
    // - Horizontal scroll: only scroll carousel and lock site scroll
    // - Vertical scroll: only scroll site and do not scroll carousel
    const handleWheel = (e) => {
      const isHorizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (isHorizontal) {
        e.preventDefault();
        e.stopPropagation();
        grid.scrollLeft += e.deltaX;
      }
      // Vertical scroll bubbles naturally to scroll the site
    };

    // Drag-to-scroll implementation for mouse users
    let isDown = false;
    let startX = 0;
    let initialScrollLeft = 0;
    let hasDragged = false;

    const handleMouseDown = (e) => {
      if (e.button !== 0) return;
      isDown = true;
      hasDragged = false;
      startX = e.pageX - grid.offsetLeft;
      initialScrollLeft = grid.scrollLeft;
      grid.classList.add('is-dragging');
    };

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
      isDown = false;
      grid.classList.remove('is-dragging');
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
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    grid.addEventListener('click', handleClickCapture, true);

    return () => {
      grid.removeEventListener('wheel', handleWheel);
      grid.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      grid.removeEventListener('click', handleClickCapture, true);
    };
  }, []);

  return (
    <section className="category-section" id={`cat-${category.id}`}>
      <div className="category-title-row">
        <h3 className="category-heading">{category.name}</h3>
        <div className="category-count-line-wrap">
          <span className="category-count">({products.length} Categories)</span>
          <div className="category-line" aria-hidden="true" />
        </div>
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
