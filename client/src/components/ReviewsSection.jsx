import React from 'react';

const REVIEWS_ROW_1 = [
  {
    id: 'r1-1',
    author: 'Liam Van Der Berg',
    role: 'Chief Merchandising Officer',
    company: 'Amsler Apparel (Amsterdam)',
    rating: 5,
    text: 'The gauge consistency across 45,000 units of Merino crewnecks exceeded our European QC standards. Zero rejection rate at port.'
  },
  {
    id: 'r1-2',
    author: 'Sophie Laurent',
    role: 'Head of Production',
    company: 'Maison Tricot (Paris)',
    rating: 4.5,
    text: "Chaman Knit's custom yarn development team matched our Pantone shades within 72 hours. Outstanding production agility and yarn luster."
  },
  {
    id: 'r1-3',
    author: 'David Chen',
    role: 'Managing Director',
    company: 'Pacific Knitwear Group (Vancouver)',
    rating: 5,
    text: 'Our winter private label collection sold through in 3 weeks. The hand-feel of their cashmere-wool blends is truly world-class.'
  },
  {
    id: 'r1-4',
    author: 'Elena Rostova',
    role: 'Lead Designer',
    company: 'Nordik Studio (Stockholm)',
    rating: 4,
    text: 'Exceptional craftsmanship on intricate Aran cable knits. Their multi-gauge computerized bays delivered flawless tension and fit.'
  },
  {
    id: 'r1-5',
    author: 'Markus Bauer',
    role: 'VP Global Sourcing',
    company: 'Bauer & Söhne (Munich)',
    rating: 5,
    text: 'From tech pack sample approval to delivery of 80,000 garments at Hamburg, Chaman Knit executed with clinical precision.'
  }
];

const REVIEWS_ROW_2 = [
  {
    id: 'r2-1',
    author: 'Arthur Pendelton',
    role: 'Procurement Director',
    company: 'Heritage Clothiers (London)',
    rating: 4.5,
    text: 'Reliable FOB export logistics and guaranteed sample lead times. Our trusted primary manufacturing partner for six consecutive seasons.'
  },
  {
    id: 'r2-2',
    author: 'Camilla Rossi',
    role: 'Brand Director',
    company: 'Lanificio Moderno (Milan)',
    rating: 5,
    text: 'The combed cotton-wool blends held up impeccably to wash tests and tensile pilling evaluations. Truly remarkable wholesale quality.'
  },
  {
    id: 'r2-3',
    author: 'James Thornton',
    role: 'Head of Sourcing',
    company: 'Melbourne Knitwear Co. (Melbourne)',
    rating: 4,
    text: 'Flexible minimum order quantities paired with genuine volume production capabilities. The sales merchandising desk is second to none.'
  },
  {
    id: 'r2-4',
    author: 'Kavita Mehra',
    role: 'Founder & Creative Lead',
    company: 'Aurelia Living (Mumbai)',
    rating: 4.5,
    text: 'The custom jacquard knitwear sample kit arrived ahead of schedule. Their attention to ribbed seam finishes is truly impressive.'
  },
  {
    id: 'r2-5',
    author: 'Alexander Scott',
    role: 'Director of Apparel',
    company: 'Highland Outfitters (Edinburgh)',
    rating: 5,
    text: 'Outstanding durability on 12-gauge heavy knits. Delivered on time through severe seasonal shipping disruptions without a hitch.'
  }
];

function StarRating({ rating, uid }) {
  const stars = [];
  for (let i = 1; i <= 5; i++) {
    if (rating >= i) {
      stars.push(
        <svg key={i} className="star-svg" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
          <path fill="var(--tan)" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      );
    } else if (rating === i - 0.5) {
      const gradId = `star-half-${uid}-${i}`;
      stars.push(
        <svg key={i} className="star-svg" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" x2="1" y1="0" y2="0">
              <stop offset="50%" stopColor="var(--tan)" />
              <stop offset="50%" stopColor="rgba(212, 172, 138, 0.22)" />
            </linearGradient>
          </defs>
          <path fill={`url(#${gradId})`} d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      );
    } else {
      stars.push(
        <svg key={i} className="star-svg" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
          <path fill="rgba(212, 172, 138, 0.22)" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      );
    }
  }

  return (
    <div className="review-stars-wrap">
      <div className="review-stars">{stars}</div>
      <span className="review-rating-num">{rating.toFixed(1)}</span>
    </div>
  );
}

export default function ReviewsSection({ reviewsSectionRef }) {
  return (
    <section
      className="reviews-overlay reviews-section-wrap"
      id="reviews"
      ref={reviewsSectionRef}
      role="region"
      aria-label="Customer Reviews"
    >
      <div className="reviews-container">
        {/* Centered Title row with no line */}
        <div className="category-title-row reviews-title-row">
          <h2 className="category-heading">CUSTOMER REVIEWS</h2>
        </div>
      </div>

      {/* Two endlessly looping carousels running in opposite directions with increased gap */}
      <div className="reviews-content-wrap">
          {/* Row 1: Leftward scrolling */}
          <div className="reviews-marquee-row row-forward-wrap" aria-label="Customer testimonials row 1">
            <div className="reviews-track track-forward">
              {REVIEWS_ROW_1.map((rev) => (
                <article key={rev.id} className="review-card">
                  <div className="review-card-header">
                    <StarRating rating={rev.rating} uid={rev.id} />
                    <span className="review-verified-badge">VERIFIED BUYER</span>
                  </div>
                  <p className="review-text">“{rev.text}”</p>
                  <div className="review-author-block">
                    <h4 className="review-author-name">{rev.author}</h4>
                    <span className="review-author-role">
                      {rev.role} • <em>{rev.company}</em>
                    </span>
                  </div>
                </article>
              ))}
              {/* Duplicate for seamless infinite loop */}
              {REVIEWS_ROW_1.map((rev) => (
                <article key={`dup-${rev.id}`} className="review-card" aria-hidden="true">
                  <div className="review-card-header">
                    <StarRating rating={rev.rating} uid={`dup-${rev.id}`} />
                    <span className="review-verified-badge">VERIFIED BUYER</span>
                  </div>
                  <p className="review-text">“{rev.text}”</p>
                  <div className="review-author-block">
                    <h4 className="review-author-name">{rev.author}</h4>
                    <span className="review-author-role">
                      {rev.role} • <em>{rev.company}</em>
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Row 2: Rightward scrolling (opposite direction) */}
          <div className="reviews-marquee-row row-reverse-wrap" aria-label="Customer testimonials row 2">
            <div className="reviews-track track-reverse">
              {REVIEWS_ROW_2.map((rev) => (
                <article key={rev.id} className="review-card">
                  <div className="review-card-header">
                    <StarRating rating={rev.rating} uid={rev.id} />
                    <span className="review-verified-badge">VERIFIED BUYER</span>
                  </div>
                  <p className="review-text">“{rev.text}”</p>
                  <div className="review-author-block">
                    <h4 className="review-author-name">{rev.author}</h4>
                    <span className="review-author-role">
                      {rev.role} • <em>{rev.company}</em>
                    </span>
                  </div>
                </article>
              ))}
              {/* Duplicate for seamless infinite loop */}
              {REVIEWS_ROW_2.map((rev) => (
                <article key={`dup-${rev.id}`} className="review-card" aria-hidden="true">
                  <div className="review-card-header">
                    <StarRating rating={rev.rating} uid={`dup-${rev.id}`} />
                    <span className="review-verified-badge">VERIFIED BUYER</span>
                  </div>
                  <p className="review-text">“{rev.text}”</p>
                  <div className="review-author-block">
                    <h4 className="review-author-name">{rev.author}</h4>
                    <span className="review-author-role">
                      {rev.role} • <em>{rev.company}</em>
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }
