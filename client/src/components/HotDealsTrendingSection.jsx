import React, { useRef, useEffect } from 'react';
import { PRODUCTS } from '../data/products';
import ProductCard from './ProductCard';

// Strategic wholesale pricing tiers from actual Chaman Knit catalogue
const HOT_DEALS = [
  {
    product: PRODUCTS.find((p) => p.id === 'ck-1523') || PRODUCTS[0],
    priceLabel: '₹148',
    cutoutPrice: '₹249'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-2300') || PRODUCTS[1],
    priceLabel: '₹183',
    cutoutPrice: '₹299'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-1522') || PRODUCTS[2],
    priceLabel: '₹196',
    cutoutPrice: '₹320'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-1629') || PRODUCTS[3],
    priceLabel: '₹222',
    cutoutPrice: '₹360'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-2019') || PRODUCTS[4],
    priceLabel: '₹230',
    cutoutPrice: '₹380'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-2339') || PRODUCTS[5],
    priceLabel: '₹235',
    cutoutPrice: '₹390'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-1756') || PRODUCTS[6],
    priceLabel: '₹309',
    cutoutPrice: '₹499'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-1770') || PRODUCTS[7],
    priceLabel: '₹440',
    cutoutPrice: '₹690'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-1343') || PRODUCTS[8],
    priceLabel: '₹510',
    cutoutPrice: '₹799'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-1774') || PRODUCTS[9],
    priceLabel: '₹610',
    cutoutPrice: '₹950'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-1575') || PRODUCTS[10],
    priceLabel: '₹680',
    cutoutPrice: '₹1,050'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-1394') || PRODUCTS[11],
    priceLabel: '₹690',
    cutoutPrice: '₹1,090'
  }
];

const TRENDING_NOW = [
  {
    product: PRODUCTS.find((p) => p.id === 'ck-1761') || PRODUCTS[0],
    priceLabel: 'From ₹710'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-1782') || PRODUCTS[1],
    priceLabel: 'From ₹750'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-1381') || PRODUCTS[2],
    priceLabel: 'From ₹760'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-2263') || PRODUCTS[3],
    priceLabel: 'From ₹770'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-2262') || PRODUCTS[4],
    priceLabel: 'From ₹835'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-1404') || PRODUCTS[5],
    priceLabel: 'From ₹895'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-2166') || PRODUCTS[6],
    priceLabel: 'From ₹929'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-2384') || PRODUCTS[7],
    priceLabel: 'From ₹962'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-2385') || PRODUCTS[8],
    priceLabel: 'From ₹962'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-1468') || PRODUCTS[9],
    priceLabel: 'From ₹1030'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-1467') || PRODUCTS[10],
    priceLabel: 'From ₹1035'
  },
  {
    product: PRODUCTS.find((p) => p.id === 'ck-2261') || PRODUCTS[11],
    priceLabel: 'From ₹1054'
  }
];

function DealsCarouselRow({ title, items }) {
  const gridRef = useRef(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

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
