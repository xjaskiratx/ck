import React from 'react';

const DEMO_CARDS = [
  { id: 1, image: '/model-woman.webp', alt: 'Client Showcase 01' },
  { id: 2, image: '/model-man.webp', alt: 'Client Showcase 02' },
  { id: 3, image: '/model-rack.webp', alt: 'Client Showcase 03' },
  { id: 4, image: '/model-girl.webp', alt: 'Client Showcase 04' },
  { id: 5, image: '/model-boy.webp', alt: 'Client Showcase 05' },
  { id: 6, image: '/men1.webp', alt: 'Client Showcase 06' },
  { id: 7, image: '/men2.webp', alt: 'Client Showcase 07' },
  { id: 8, image: '/men3.webp', alt: 'Client Showcase 08' }
];

export default function VideoTestimonialsSection() {
  return (
    <section className="testimonials-section-wrap" id="testimonials" aria-label="Video Testimonials">
      <div className="testimonials-container">
        {/* Centered Heading */}
        <div className="category-title-row testimonials-title-row">
          <h2 className="category-heading">VIDEO TESTIMONIALS</h2>
        </div>

        {/* 9:16 Portrait Cards Endless Looping Carousel (4 visible at a time) */}
        <div className="testimonials-carousel-wrapper">
          <div className="testimonials-stage">
            <div className="testimonials-track">
              {/* Group 1 */}
              <div className="testimonials-group">
                {DEMO_CARDS.map((item) => (
                  <article key={`g1-${item.id}`} className="vtest-card">
                    <img
                      src={item.image}
                      alt={item.alt}
                      loading="lazy"
                      decoding="async"
                      draggable="false"
                      className="vtest-img"
                    />
                  </article>
                ))}
              </div>

              {/* Seamless Duplicate Group for Infinite Loop */}
              <div className="testimonials-group" aria-hidden="true">
                {DEMO_CARDS.map((item) => (
                  <article key={`g2-${item.id}`} className="vtest-card">
                    <img
                      src={item.image}
                      alt={item.alt}
                      loading="lazy"
                      decoding="async"
                      draggable="false"
                      className="vtest-img"
                    />
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
