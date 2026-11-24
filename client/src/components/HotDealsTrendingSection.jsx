import React, { useRef, useEffect } from 'react';
import { PRODUCTS } from '../data/products';
import ProductCard from './ProductCard';

// Strategic wholesale pricing tiers
const HOT_DEALS = [
  {
    product: PRODUCTS.find((p) => p.id === 'prod-11') || PRODUCTS[0],
    priceLabel: 'From Rs 199'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'prod-9') || PRODUCTS[1],
    priceLabel: 'From Rs 299'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'prod-1') || PRODUCTS[2],
    priceLabel: 'From Rs 399'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'prod-2') || PRODUCTS[3],
    priceLabel: 'From Rs 499'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'prod-8') || PRODUCTS[4],
    priceLabel: 'From Rs 599'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'prod-5') || PRODUCTS[5],
    priceLabel: 'From Rs 699'
  }
];

const TRENDING_NOW = [
  {
    product: PRODUCTS.find((p) => p.id === 'prod-3') || PRODUCTS[6],
    priceLabel: 'From Rs 499'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'prod-6') || PRODUCTS[7],
    priceLabel: 'From Rs 699'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'prod-13') || PRODUCTS[8],
    priceLabel: 'From Rs 799'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'prod-14') || PRODUCTS[9],
    priceLabel: 'From Rs 899'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'prod-4') || PRODUCTS[10],
    priceLabel: 'From Rs 999'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'prod-15') || PRODUCTS[11],
    priceLabel: 'From Rs 1299'
  }
];

function DealsCarouselRow({ title, items }) {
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
    <div className="deals-row-wrapper">
      {title && (
        <div className="deals-subtitle-row">
          <h3 className="deals-row-title">{title}</h3>
        </div>
      )}
      <div className="category-cards-grid" ref={gridRef}>
        {items.map((item) => (
          <ProductCard
            key={item.product.id}
            product={item.product}
            priceLabel={item.priceLabel}
          />
        ))}
      </div>
    </div>
  );
}

export default function HotDealsTrendingSection() {
  return (
    <section className="deals-trending-section" id="deals">
      <div className="deals-trending-container">
        <div className="deals-section-header">
          <h2 className="deals-main-title">HOT DEALS AND TRENDING NOW</h2>
        </div>

        <DealsCarouselRow
          title="HOT DEALS"
          items={HOT_DEALS}
        />

        <DealsCarouselRow
          title="TRENDING NOW"
          items={TRENDING_NOW}
        />
      </div>
    </section>
  );
}
