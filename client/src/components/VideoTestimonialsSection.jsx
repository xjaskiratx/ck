import React, { useRef, useEffect, useState, useCallback } from 'react';

const TESTIMONIALS = [
  {
    id: 1,
    image: '/testimonial1.webp',
    name: 'Rajesh Singhal',
    location: 'Wholesale Buyer, Delhi',
    stars: 5
  },
  {
    id: 2,
    image: '/testimonial2.webp',
    name: 'Pooja Mehta',
    location: 'Retail Chain Owner, Mumbai',
    stars: 5
  },
  {
    id: 3,
    image: '/testimonial3.webp',
    name: 'Vikram Malhotra',
    location: 'Garment Distributor, Ludhiana',
    stars: 5
  },
  {
    id: 4,
    image: '/testimonial4.webp',
    name: 'Ananya Sharma',
    location: 'Boutique Curator, Jaipur',
    stars: 5
  },
  {
    id: 5,
    image: '/testimonial5.webp',
    name: 'Harpreet Singh',
    location: 'Wholesale Dealer, Amritsar',
    stars: 5
  },
  {
    id: 6,
    image: '/testimonial6.webp',
    name: 'Sunita Agarwal',
    location: 'Textile Agency, Kolkata',
    stars: 5
  },
  {
    id: 7,
    image: '/testimonial7.webp',
    name: 'Amit Patel',
    location: 'Retail Merchant, Ahmedabad',
    stars: 5
  }
];

const SPEED = 24; // px/sec - slower, steady glide
const END_PAUSE_SECONDS = 1.5; // pause at left and right flush ends

export default function VideoTestimonialsSection() {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const offsetRef = useRef(0);
  const directionRef = useRef(1); // 1 = rightward, -1 = leftward
  const pauseTimerRef = useRef(0);
  const lastTimeRef = useRef(null);
  const rafIdRef = useRef(null);
  const maxScrollRef = useRef(0);

  const isHoveredRef = useRef(false);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartOffsetRef = useRef(0);

  const [isDragging, setIsDragging] = useState(false);

  const updateMaxScroll = useCallback(() => {
    if (!trackRef.current || !viewportRef.current) return;
    const maxScroll = Math.max(0, trackRef.current.scrollWidth - viewportRef.current.clientWidth);
    maxScrollRef.current = maxScroll;
    if (offsetRef.current > maxScroll) {
      offsetRef.current = maxScroll;
      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(-${maxScroll}px, 0, 0)`;
      }
    }
  }, []);

  useEffect(() => {
    updateMaxScroll();
    window.addEventListener('resize', updateMaxScroll);
    const timer = setTimeout(updateMaxScroll, 350);
    return () => {
      window.removeEventListener('resize', updateMaxScroll);
      clearTimeout(timer);
    };
  }, [updateMaxScroll]);

  // Pendulum auto-scroll: glides from start to right flush end, pauses, and glides back
  useEffect(() => {
    const animate = (timestamp) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = timestamp;
      }
      const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = timestamp;

      if (!isDraggingRef.current && !isHoveredRef.current && trackRef.current && viewportRef.current) {
        const maxScroll = Math.max(0, trackRef.current.scrollWidth - viewportRef.current.clientWidth);
        maxScrollRef.current = maxScroll;

        if (maxScroll > 0) {
          if (pauseTimerRef.current > 0) {
            pauseTimerRef.current -= dt;
          } else {
            let nextOffset = offsetRef.current + directionRef.current * SPEED * dt;

            if (nextOffset >= maxScroll) {
              nextOffset = maxScroll;
              directionRef.current = -1; // reverse towards left
              pauseTimerRef.current = END_PAUSE_SECONDS;
            } else if (nextOffset <= 0) {
              nextOffset = 0;
              directionRef.current = 1; // reverse towards right
              pauseTimerRef.current = END_PAUSE_SECONDS;
            }

            offsetRef.current = nextOffset;
            trackRef.current.style.transform = `translate3d(-${nextOffset}px, 0, 0)`;
          }
        } else {
          trackRef.current.style.transform = 'translate3d(0, 0, 0)';
        }
      }

      rafIdRef.current = requestAnimationFrame(animate);
    };

    rafIdRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  // Directional wheel listener:
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;

    const handleWheel = (e) => {
      const rawDeltaX = e.deltaX || (e.shiftKey ? e.deltaY : 0);
      const rawDeltaY = e.shiftKey ? 0 : e.deltaY;
      const isHorizontal = Math.abs(rawDeltaX) > Math.abs(rawDeltaY);

      if (isHorizontal) {
        e.preventDefault();
        e.stopPropagation();
        const multiplier = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
        const maxScroll = maxScrollRef.current;
        if (maxScroll > 0) {
          let newOffset = offsetRef.current + rawDeltaX * multiplier;
          newOffset = Math.max(0, Math.min(maxScroll, newOffset));
          offsetRef.current = newOffset;
          if (rawDeltaX > 0) directionRef.current = 1;
          else if (rawDeltaX < 0) directionRef.current = -1;
          if (trackRef.current) {
            trackRef.current.style.transform = `translate3d(-${newOffset}px, 0, 0)`;
          }
        }
      }
    };

    vp.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      vp.removeEventListener('wheel', handleWheel);
    };
  }, []);

  // Pointer drag events for holding and dragging with mouse or touch
  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    isDraggingRef.current = true;
    dragStartXRef.current = e.clientX;
    dragStartOffsetRef.current = offsetRef.current;
    setIsDragging(true);

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (_) {}
  };

  const handlePointerMove = (e) => {
    if (!isDraggingRef.current) return;
    const deltaX = e.clientX - dragStartXRef.current;
    const maxScroll = maxScrollRef.current;
    if (maxScroll > 0) {
      let newOffset = dragStartOffsetRef.current - deltaX;
      newOffset = Math.max(0, Math.min(maxScroll, newOffset));
      offsetRef.current = newOffset;
      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(-${newOffset}px, 0, 0)`;
      }
    }
  };

  const handlePointerUp = (e) => {
    if (!isDraggingRef.current) return;
    const deltaX = e.clientX - dragStartXRef.current;
    if (Math.abs(deltaX) > 5) {
      directionRef.current = deltaX < 0 ? 1 : -1;
    }
    isDraggingRef.current = false;
    setIsDragging(false);

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch (_) {}
  };

  return (
    <section className="testimonials-section-wrap" id="testimonials" aria-label="Customer Testimonials">
      <div className="testimonials-container">
        {/* Centered Heading */}
        <div className="category-title-row testimonials-title-row">
          <h2 className="category-heading">TESTIMONIALS</h2>
        </div>

        {/* 9:16 Vertical Cards Pendulum Carousel */}
        <div className="testimonials-carousel-wrapper">
          <div
            className={`testimonials-stage ${isDragging ? 'is-dragging' : ''}`}
            ref={viewportRef}
            aria-label="Customer Testimonials Carousel"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onMouseEnter={() => {
              isHoveredRef.current = true;
            }}
            onMouseLeave={() => {
              isHoveredRef.current = false;
            }}
          >
            <div className="testimonials-track" ref={trackRef}>
              {TESTIMONIALS.map((item) => (
                <article key={item.id} className="vtest-card">
                  {/* Vertical 9:16 Ratio Media Box */}
                  <div className="vtest-media-box">
                    <img
                      src={item.image}
                      alt={item.name}
                      width="720"
                      height="1280"
                      loading="lazy"
                      decoding="async"
                      draggable="false"
                      className="vtest-img"
                    />
                  </div>

                  {/* Space Below: 5 Stars and Customer Name */}
                  <div className="vtest-info">
                    <div className="vtest-stars" aria-label="5 out of 5 stars">
                      {Array.from({ length: item.stars }).map((_, i) => (
                        <svg
                          key={i}
                          className="vtest-star-icon"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                      ))}
                    </div>
                    <span className="vtest-customer-name">{item.name}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
