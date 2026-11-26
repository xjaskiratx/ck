import React, { useRef, useEffect } from 'react';
import DEALS_MAP from '../data/dealsMap.json';
import ProductCard from './ProductCard';

// Strategic wholesale pricing tiers from actual Chaman Knit catalogue
const HOT_DEALS = [
  {
    product: DEALS_MAP['ck-1523'],
    priceLabel: '₹148',
    cutoutPrice: '₹249',
    discount: '41%'
  },
  {
    product: DEALS_MAP['ck-2300'],
    priceLabel: '₹183',
    cutoutPrice: '₹299',
    discount: '39%'
  },
  {
    product: DEALS_MAP['ck-1522'],
    priceLabel: '₹196',
    cutoutPrice: '₹320',
    discount: '39%'
  },
  {
    product: DEALS_MAP['ck-1629'],
    priceLabel: '₹222',
    cutoutPrice: '₹360',
    discount: '38%'
  },
  {
    product: DEALS_MAP['ck-2019'],
    priceLabel: '₹230',
    cutoutPrice: '₹380',
    discount: '39%'
  },
  {
    product: DEALS_MAP['ck-2339'],
    priceLabel: '₹235',
    cutoutPrice: '₹390',
    discount: '40%'
  },
  {
    product: DEALS_MAP['ck-1756'],
    priceLabel: '₹309',
    cutoutPrice: '₹499',
    discount: '38%'
  },
  {
    product: DEALS_MAP['ck-1770'],
    priceLabel: '₹440',
    cutoutPrice: '₹690',
    discount: '36%'
  },
  {
    product: DEALS_MAP['ck-1343'],
    priceLabel: '₹510',
    cutoutPrice: '₹799',
    discount: '36%'
  },
  {
    product: DEALS_MAP['ck-1774'],
    priceLabel: '₹610',
    cutoutPrice: '₹950',
    discount: '36%'
  },
  {
    product: DEALS_MAP['ck-1575'],
    priceLabel: '₹680',
    cutoutPrice: '₹1,050',
    discount: '35%'
  },
  {
    product: DEALS_MAP['ck-1394'],
    priceLabel: '₹690',
    cutoutPrice: '₹1,090',
    discount: '37%'
  }
];

const TRENDING_NOW = [
  {
    product: DEALS_MAP['ck-1761'],
    priceLabel: 'From ₹710'
  },
  {
    product: DEALS_MAP['ck-1782'],
    priceLabel: 'From ₹750'
  },
  {
    product: DEALS_MAP['ck-1381'],
    priceLabel: 'From ₹760'
  },
  {
    product: DEALS_MAP['ck-2263'],
    priceLabel: 'From ₹770'
  },
  {
    product: DEALS_MAP['ck-2262'],
    priceLabel: 'From ₹835'
  },
  {
    product: DEALS_MAP['ck-1404'],
    priceLabel: 'From ₹895'
  },
  {
    product: DEALS_MAP['ck-2166'],
    priceLabel: 'From ₹929'
  },
  {
    product: DEALS_MAP['ck-2384'],
    priceLabel: 'From ₹962'
  },
  {
    product: DEALS_MAP['ck-2385'],
    priceLabel: 'From ₹962'
  },
  {
    product: DEALS_MAP['ck-1468'],
    priceLabel: 'From ₹1030'
  },
  {
    product: DEALS_MAP['ck-1467'],
    priceLabel: 'From ₹1035'
  },
  {
    product: DEALS_MAP['ck-2261'],
    priceLabel: 'From ₹1054'
  }
];

function DealsCarouselRow({ title, items }) {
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
            cutoutPrice={item.cutoutPrice}
            discount={item.discount}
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
          <h2 className="deals-main-title">Hot Deals &amp; Trending Now</h2>
        </div>

        <DealsCarouselRow
          title="Hot Deals"
          items={HOT_DEALS}
        />

        <DealsCarouselRow
          title="Trending Now"
          items={TRENDING_NOW}
        />
      </div>
    </section>
  );
}
