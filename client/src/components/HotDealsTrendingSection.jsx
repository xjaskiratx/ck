import React from 'react';

export default function HotDealsTrendingSection({ scrollToCategory }) {
  const handleCategoryNav = (catId) => (e) => {
    e.preventDefault();
    if (scrollToCategory) {
      scrollToCategory(catId);
    } else {
      const el = document.getElementById(`cat-${catId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <section className="deals-trending-section" id="deals">
      <div className="deals-trending-container">
        <div className="deals-section-header">
          <h2 className="deals-main-title">HOT DEALS AND TRENDING NOW</h2>
        </div>

        <div className="deals-banner-card">
          <img
            src="/promotion_banner.jpg"
            alt="The Big Clothing Sale - Men's Wear, Women's Wear, Kids' Wear Up To 50% Off"
            className="deals-promo-banner-img"
            loading="lazy"
          />
          <div className="deals-banner-overlay-links">
            <a
              href="#cat-men"
              onClick={handleCategoryNav('men')}
              className="deals-banner-hotspot"
              aria-label="Shop Men's Wear Sale"
              title="Shop Men's Wear - The Big Clothing Sale"
            />
            <a
              href="#cat-women"
              onClick={handleCategoryNav('women')}
              className="deals-banner-hotspot"
              aria-label="Shop Women's Wear Sale"
              title="Shop Women's Wear - The Big Clothing Sale"
            />
            <a
              href="#cat-kids"
              onClick={handleCategoryNav('kids')}
              className="deals-banner-hotspot"
              aria-label="Shop Kids' Wear Sale"
              title="Shop Kids' Wear - The Big Clothing Sale"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
