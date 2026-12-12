import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useRef, useEffect, useState, useCallback } from 'react';

import { TESTIMONIALS } from '../data/testimonialMedia';

const SPEED = 24; // px/sec - slower, steady glide
const END_PAUSE_SECONDS = 1.5; // pause at left and right flush ends

export default function VideoTestimonialsSection() {
  const { t } = useLanguage();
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
  const draggedRef = useRef(false);
  const hasFocusRef = useRef(false);
  const dialogRef = useRef(null);
  const playButtonRef = useRef(null);
  const dialogVideoRef = useRef(null);

  // Skip back/forward in the site's own player (YouTube videos use YouTube's controls).
  const seekBy = (seconds) => {
    const video = dialogVideoRef.current;
    if (!video) return;
    const end = Number.isFinite(video.duration) ? video.duration : video.currentTime + Math.max(0, seconds);
    video.currentTime = Math.min(Math.max(0, video.currentTime + seconds), end);
  };

  const [isDragging, setIsDragging] = useState(false);
  const [activeVideo, setActiveVideo] = useState(null);

  useEffect(() => {
    if (activeVideo && !dialogRef.current.open) dialogRef.current.showModal();
  }, [activeVideo]);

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
    const vp = viewportRef.current;
    if (!vp) return;
    let isVisible = false;

    const animate = (timestamp) => {
      if (!isVisible || document.hidden) {
        rafIdRef.current = null;
        return;
      }
      if (lastTimeRef.current === null) {
        lastTimeRef.current = timestamp;
      }
      const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = timestamp;

      if (!isDraggingRef.current && !isHoveredRef.current && !hasFocusRef.current &&
          !dialogRef.current?.open && trackRef.current) {
        const maxScroll = maxScrollRef.current;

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

    const startLoop = () => {
      if (rafIdRef.current === null && isVisible && !document.hidden) {
        lastTimeRef.current = null;
        rafIdRef.current = requestAnimationFrame(animate);
      }
    };

    const stopLoop = () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible) {
          updateMaxScroll();
          startLoop();
        } else {
          stopLoop();
        }
      },
      { rootMargin: '100px 0px' }
    );
    io.observe(vp);

    const onVisChange = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener('visibilitychange', onVisChange);

    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
      stopLoop();
    };
  }, [updateMaxScroll]);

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
    draggedRef.current = false;
    dragStartXRef.current = e.clientX;
    dragStartOffsetRef.current = offsetRef.current;
  };

  const handlePointerMove = (e) => {
    if (!isDraggingRef.current) return;
    const deltaX = e.clientX - dragStartXRef.current;
    if (!draggedRef.current) {
      if (Math.abs(deltaX) <= 5) return;
      draggedRef.current = true;
      setIsDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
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

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const moveCarousel = (direction) => {
    const track = trackRef.current;
    const card = track?.querySelector('.vtest-card');
    if (!card) return;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = card.getBoundingClientRect().width + gap;
    offsetRef.current = Math.max(0, Math.min(maxScrollRef.current, offsetRef.current + step * direction));
    track.style.transform = `translate3d(-${offsetRef.current}px, 0, 0)`;
    pauseTimerRef.current = END_PAUSE_SECONDS;
  };

  const backdropVideoRef = useRef(null);
  const syncBackdrop = (action, mainEl) => {
    const bg = backdropVideoRef.current;
    if (!bg || !mainEl) return;
    if (Math.abs(bg.currentTime - mainEl.currentTime) > 0.25) {
      bg.currentTime = mainEl.currentTime;
    }
    if (action === 'play') bg.play().catch(() => {});
    else if (action === 'pause') bg.pause();
    else if (action === 'rate') bg.playbackRate = mainEl.playbackRate;
  };

  return (
    <section className="testimonials-section-wrap" id="testimonials" aria-label={t("Customer Testimonials")}>
      <div className="testimonials-container">
        {/* Centered Heading */}
        <div className="category-title-row testimonials-title-row">
          <h2 className="category-heading">{t("Hear it from retailers like you")}</h2>
        </div>

        {/* 9:16 Vertical Cards Pendulum Carousel */}
        <div className="testimonials-carousel-wrapper">
          <div
            className={`testimonials-stage ${isDragging ? 'is-dragging' : ''}`}
            ref={viewportRef}
            aria-label={t("Customer Testimonials Carousel")}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={(event) => {
              if (!draggedRef.current) handlePointerUp(event);
            }}
            onFocus={() => { hasFocusRef.current = true; }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) hasFocusRef.current = false;
            }}
            onMouseEnter={() => {
              isHoveredRef.current = true;
            }}
            onMouseLeave={() => {
              isHoveredRef.current = false;
            }}
          >
            <div className="testimonials-track" ref={trackRef}>
              {TESTIMONIALS.map((item) => (
                <article key={item.youtubeId || item.src} className="vtest-card">
                  <button
                    type="button"
                    className="vtest-media-box vtest-play-button"
                    aria-label={`Play ${t(item.title)}`}
                    onClick={(event) => {
                      if (draggedRef.current && event.detail !== 0) return;
                      playButtonRef.current = event.currentTarget;
                      setActiveVideo(item);
                    }}
                  >
                    <img
                      src={item.poster}
                      alt={t(item.title)}
                      width="720"
                      height="1280"
                      loading="lazy"
                      decoding="async"
                      draggable="false"
                      className="vtest-img"
                    />
                    <span className="vtest-play-icon" aria-hidden="true">▶</span>
                  </button>
                  <div className="vtest-info">
                    <span className="vtest-customer-name">{t(item.title)}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
        <div className="vtest-carousel-controls">
          <button type="button" className="gallery-nav-btn" onClick={() => moveCarousel(-1)} aria-label={t("Previous testimonial")}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><polyline points="15 18 9 12 15 6" /></svg>
          </button>
          <button type="button" className="gallery-nav-btn" onClick={() => moveCarousel(1)} aria-label={t("Next testimonial")}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><polyline points="9 18 15 12 9 6" /></svg>
          </button>
        </div>
      </div>
      <dialog ref={dialogRef} className="vtest-dialog" aria-labelledby="testimonial-video-title" onKeyDown={(event) => {
        // ← / → skip 10 seconds in the site's own player; a focused <video> keeps the browser's own keys.
        if (!activeVideo || activeVideo.youtubeId || event.target === dialogVideoRef.current) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        seekBy(event.key === 'ArrowLeft' ? -10 : 10);
      }} onClose={() => {
        setActiveVideo(null);
        playButtonRef.current?.focus({ preventScroll: true });
      }}>
        {activeVideo && (
          <>
            <div className="vtest-dialog-header">
              <h3 id="testimonial-video-title">{t(activeVideo.title)}</h3>
              <button type="button" className="drawer-mini-btn" onClick={() => dialogRef.current.close()}>{t("Close")}</button>
            </div>
            {activeVideo.youtubeId ? (
              <iframe
                className="vtest-dialog-player"
                src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtubeId}?autoplay=1&rel=0&playsinline=1`}
                title={t(activeVideo.title)}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              <>
                <video ref={dialogVideoRef} className="vtest-dialog-player" src={activeVideo.src} poster={activeVideo.poster} controls playsInline autoPlay preload="metadata" />
                <div className="vtest-seek-row">
                  <button type="button" className="vtest-seek-btn" onClick={() => seekBy(-10)} aria-label={t("Back 10 seconds")}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 12a9 9 0 1 0 2.64-6.36L3 8" />
                      <polyline points="3 3 3 8 8 8" />
                    </svg>
                    <span aria-hidden="true">10s</span>
                  </button>
                  <button type="button" className="vtest-seek-btn" onClick={() => seekBy(10)} aria-label={t("Forward 10 seconds")}>
                    <span aria-hidden="true">10s</span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
                      <polyline points="21 3 21 8 16 8" />
                    </svg>
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </dialog>
    </section>
  );
}
