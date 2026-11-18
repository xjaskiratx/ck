import { useState, useEffect, useRef, useCallback } from 'react';

export function useSwipeGesture() {
  const [targetProgress, setTargetProgress] = useState(0); // 0 = Hero, 1 = Catalogue, 2 = Gallery, 3 = Reviews
  const [currentProgress, setCurrentProgress] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const blackSectionRef = useRef(null);
  const pageContainerRef = useRef(null);
  const gallerySectionRef = useRef(null);
  const reviewsSectionRef = useRef(null);
  const bgVidRef = useRef(null);

  const snapTimeoutRef = useRef(null);
  const wheelAccumDownRef = useRef(0);
  const wheelAccumUpRef = useRef(0);
  const isTransitioningRef = useRef(false);
  const targetProgressRef = useRef(0);

  // Sync ref with state
  useEffect(() => {
    targetProgressRef.current = targetProgress;
  }, [targetProgress]);

  // Scrub between Hero (0) and Catalogue (1)
  const setScrubProgress01 = useCallback((p) => {
    if (isTransitioningRef.current) return;
    setCurrentProgress(p);

    const blackSection = blackSectionRef.current;
    const pageContainer = pageContainerRef.current;
    const bgVid = bgVidRef.current;

    if (blackSection) blackSection.style.transition = 'none';
    if (pageContainer) pageContainer.style.transition = 'none';
    if (bgVid) bgVid.style.transition = 'none';

    if (pageContainer) {
      pageContainer.style.visibility = '';
      pageContainer.style.pointerEvents = p >= 0.50 ? 'none' : '';
      const heroOpacity = Math.max(0, 1 - p * 1.6);
      const heroBlur = p * 24;
      pageContainer.style.opacity = heroOpacity.toFixed(3);
      pageContainer.style.filter = `blur(${heroBlur.toFixed(1)}px)`;
      pageContainer.style.transform = 'none';
    }

    if (blackSection) {
      const translateY = (1 - p) * 100;
      blackSection.style.transform = `translate3d(0, ${translateY.toFixed(2)}%, 0)`;
      blackSection.style.opacity = '1';
      blackSection.style.filter = 'none';
      blackSection.style.visibility = '';
    }

    if (bgVid) {
      const videoBlur = p * 28;
      const videoBrightness = 1 - p * 0.40;
      const videoScale = 1 + p * 0.08;
      bgVid.style.filter = `blur(${videoBlur.toFixed(1)}px) brightness(${videoBrightness.toFixed(2)})`;
      bgVid.style.transform = `scale(${videoScale.toFixed(3)})`;
      if (p >= 0.4) {
        bgVid.classList.add('is-blurred');
      } else {
        bgVid.classList.remove('is-blurred');
      }
    }
  }, []);

  // Scrub between Catalogue (1) and Gallery (2):
  // Catalogue elements blur to 0 visibility in place without sliding as Gallery comes in
  const setScrubProgress12 = useCallback((p) => {
    if (isTransitioningRef.current) return;
    setCurrentProgress(1 + p);

    const blackSection = blackSectionRef.current;
    const gallerySection = gallerySectionRef.current;

    if (blackSection) blackSection.style.transition = 'none';
    if (gallerySection) gallerySection.style.transition = 'none';

    if (blackSection) {
      blackSection.style.visibility = '';
      blackSection.style.pointerEvents = p >= 0.50 ? 'none' : '';
      const catOpacity = Math.max(0, 1 - p * 1.6);
      const catBlur = p * 24;
      blackSection.style.opacity = catOpacity.toFixed(3);
      blackSection.style.filter = `blur(${catBlur.toFixed(1)}px)`;
      blackSection.style.transform = 'none';
    }

    if (gallerySection) {
      gallerySection.style.visibility = '';
      gallerySection.style.pointerEvents = p >= 0.50 ? '' : 'none';
      const translateY = (1 - p) * 100;
      gallerySection.style.transform = `translate3d(0, ${translateY.toFixed(2)}%, 0)`;
      gallerySection.style.opacity = '1';
      gallerySection.style.filter = 'none';
    }
  }, []);

  // Scrub between Gallery (2) and Reviews (3):
  // Gallery elements blur to 0 visibility in place without sliding as Reviews comes in
  const setScrubProgress23 = useCallback((p) => {
    if (isTransitioningRef.current) return;
    setCurrentProgress(2 + p);

    const gallerySection = gallerySectionRef.current;
    const reviewsSection = reviewsSectionRef.current;

    if (gallerySection) gallerySection.style.transition = 'none';
    if (reviewsSection) reviewsSection.style.transition = 'none';

    if (gallerySection) {
      gallerySection.style.visibility = '';
      gallerySection.style.pointerEvents = p >= 0.50 ? 'none' : '';
      const galOpacity = Math.max(0, 1 - p * 1.6);
      const galBlur = p * 24;
      gallerySection.style.opacity = galOpacity.toFixed(3);
      gallerySection.style.filter = `blur(${galBlur.toFixed(1)}px)`;
      gallerySection.style.transform = 'none';
    }

    if (reviewsSection) {
      reviewsSection.style.visibility = '';
      reviewsSection.style.pointerEvents = p >= 0.50 ? '' : 'none';
      const translateY = (1 - p) * 100;
      reviewsSection.style.transform = `translate3d(0, ${translateY.toFixed(2)}%, 0)`;
      reviewsSection.style.opacity = '1';
      reviewsSection.style.filter = 'none';
    }
  }, []);

  const transitionTo = useCallback((target, duration = 850, customCurve = null) => {
    setTargetProgress(target);
    setCurrentProgress(target);
    targetProgressRef.current = target;
    clearTimeout(snapTimeoutRef.current);
    wheelAccumDownRef.current = 0;
    wheelAccumUpRef.current = 0;
    isTransitioningRef.current = true;
    setIsTransitioning(true);

    const blackSection = blackSectionRef.current;
    const pageContainer = pageContainerRef.current;
    const gallerySection = gallerySectionRef.current;
    const reviewsSection = reviewsSectionRef.current;
    const bgVid = bgVidRef.current;

    const transCurve = customCurve || `${duration}ms cubic-bezier(0.16, 1, 0.3, 1)`;
    if (blackSection)
      blackSection.style.transition = `transform ${transCurve}, opacity ${transCurve}, filter ${transCurve}`;
    if (pageContainer)
      pageContainer.style.transition = `opacity ${transCurve}, filter ${transCurve}`;
    if (gallerySection)
      gallerySection.style.transition = `transform ${transCurve}, opacity ${transCurve}, filter ${transCurve}`;
    if (reviewsSection)
      reviewsSection.style.transition = `transform ${transCurve}, opacity ${transCurve}, filter ${transCurve}`;
    if (bgVid) bgVid.style.transition = `filter ${transCurve}, transform ${transCurve}`;

    if (target === 0) {
      // Return to Hero Landing
      if (pageContainer) {
        pageContainer.style.visibility = '';
        pageContainer.style.pointerEvents = '';
        pageContainer.style.opacity = '1';
        pageContainer.style.filter = 'blur(0px)';
        pageContainer.style.transform = 'none';
      }
      if (blackSection) {
        blackSection.classList.remove('active');
        blackSection.scrollTop = 0;
        blackSection.style.transform = 'translate3d(0, 100%, 0)';
        blackSection.style.opacity = '1';
        blackSection.style.filter = 'none';
      }
      if (gallerySection) {
        gallerySection.classList.remove('active');
        gallerySection.scrollTop = 0;
        gallerySection.style.transform = 'translate3d(0, 100%, 0)';
        gallerySection.style.opacity = '1';
        gallerySection.style.filter = 'none';
      }
      if (reviewsSection) {
        reviewsSection.classList.remove('active');
        reviewsSection.scrollTop = 0;
        reviewsSection.style.transform = 'translate3d(0, 100%, 0)';
        reviewsSection.style.opacity = '1';
        reviewsSection.style.filter = 'none';
      }
      if (bgVid) {
        bgVid.classList.remove('is-blurred');
        bgVid.style.filter = 'blur(0px) brightness(1)';
        bgVid.style.transform = 'scale(1)';
      }

      setTimeout(() => {
        if (targetProgressRef.current === 0) {
          if (pageContainer) {
            pageContainer.style.filter = 'none';
            pageContainer.style.transform = 'none';
            pageContainer.style.transition = '';
          }
          if (blackSection) blackSection.style.transition = '';
          if (gallerySection) gallerySection.style.transition = '';
          if (reviewsSection) reviewsSection.style.transition = '';
          if (bgVid) {
            bgVid.style.filter = '';
            bgVid.style.transform = '';
            bgVid.style.transition = '';
          }
          isTransitioningRef.current = false;
          setIsTransitioning(false);
        }
      }, duration + 20);
    } else if (target === 1) {
      // In Catalogue
      if (pageContainer) {
        pageContainer.style.opacity = '0';
        pageContainer.style.filter = 'blur(24px)';
        pageContainer.style.transform = 'none';
      }
      if (blackSection) {
        blackSection.style.visibility = '';
        blackSection.style.pointerEvents = '';
        blackSection.style.opacity = '1';
        blackSection.style.filter = 'blur(0px)';
        blackSection.style.transform = 'translate3d(0, 0%, 0)';
      }
      if (gallerySection) {
        gallerySection.classList.remove('active');
        gallerySection.style.transform = 'translate3d(0, 100%, 0)';
        gallerySection.style.opacity = '1';
        gallerySection.style.filter = 'none';
      }
      if (reviewsSection) {
        reviewsSection.classList.remove('active');
        reviewsSection.style.transform = 'translate3d(0, 100%, 0)';
        reviewsSection.style.opacity = '1';
        reviewsSection.style.filter = 'none';
      }
      if (bgVid) {
        bgVid.classList.add('is-blurred');
        bgVid.style.filter = 'blur(28px) brightness(0.60)';
        bgVid.style.transform = 'scale(1.08)';
      }

      setTimeout(() => {
        if (targetProgressRef.current === 1) {
          if (pageContainer) {
            pageContainer.style.visibility = 'hidden';
            pageContainer.style.pointerEvents = 'none';
            pageContainer.style.transition = '';
          }
          if (blackSection) {
            blackSection.classList.add('active');
            blackSection.style.transition = '';
          }
          if (gallerySection) gallerySection.style.transition = '';
          if (reviewsSection) reviewsSection.style.transition = '';
          if (bgVid) bgVid.style.transition = '';
          isTransitioningRef.current = false;
          setIsTransitioning(false);
        }
      }, duration + 20);
    } else if (target === 2) {
      // In Gallery: Catalogue blurs out to 0 visibility in the same place as before
      if (pageContainer) {
        pageContainer.style.visibility = 'hidden';
        pageContainer.style.pointerEvents = 'none';
      }
      if (blackSection) {
        blackSection.style.opacity = '0';
        blackSection.style.filter = 'blur(24px)';
        blackSection.style.transform = 'none'; // Stationary in-place blur
        blackSection.style.pointerEvents = 'none';
      }
      if (gallerySection) {
        gallerySection.style.visibility = '';
        gallerySection.style.pointerEvents = '';
        gallerySection.style.opacity = '1';
        gallerySection.style.filter = 'blur(0px)';
        gallerySection.style.transform = 'translate3d(0, 0%, 0)';
      }
      if (reviewsSection) {
        reviewsSection.classList.remove('active');
        reviewsSection.style.transform = 'translate3d(0, 100%, 0)';
        reviewsSection.style.opacity = '1';
        reviewsSection.style.filter = 'none';
      }
      if (bgVid) {
        bgVid.classList.add('is-blurred');
        bgVid.style.filter = 'blur(28px) brightness(0.60)';
        bgVid.style.transform = 'scale(1.08)';
      }

      setTimeout(() => {
        if (targetProgressRef.current === 2) {
          if (blackSection) {
            blackSection.style.visibility = 'hidden';
            blackSection.style.transition = '';
          }
          if (gallerySection) {
            gallerySection.classList.add('active');
            gallerySection.style.transition = '';
          }
          if (reviewsSection) reviewsSection.style.transition = '';
          if (bgVid) bgVid.style.transition = '';
          isTransitioningRef.current = false;
          setIsTransitioning(false);
        }
      }, duration + 20);
    } else if (target === 3) {
      // In Reviews: Gallery blurs out to 0 visibility in the same place as before
      if (pageContainer) {
        pageContainer.style.visibility = 'hidden';
        pageContainer.style.pointerEvents = 'none';
      }
      if (blackSection) {
        blackSection.style.visibility = 'hidden';
        blackSection.style.pointerEvents = 'none';
      }
      if (gallerySection) {
        gallerySection.style.opacity = '0';
        gallerySection.style.filter = 'blur(24px)';
        gallerySection.style.transform = 'none'; // Stationary in-place blur
        gallerySection.style.pointerEvents = 'none';
      }
      if (reviewsSection) {
        reviewsSection.style.visibility = '';
        reviewsSection.style.pointerEvents = '';
        reviewsSection.style.opacity = '1';
        reviewsSection.style.filter = 'blur(0px)';
        reviewsSection.style.transform = 'translate3d(0, 0%, 0)';
      }
      if (bgVid) {
        bgVid.classList.add('is-blurred');
        bgVid.style.filter = 'blur(28px) brightness(0.60)';
        bgVid.style.transform = 'scale(1.08)';
      }

      setTimeout(() => {
        if (targetProgressRef.current === 3) {
          if (gallerySection) {
            gallerySection.style.visibility = 'hidden';
            gallerySection.style.transition = '';
          }
          if (reviewsSection) {
            reviewsSection.classList.add('active');
            reviewsSection.style.transition = '';
          }
          if (bgVid) bgVid.style.transition = '';
          isTransitioningRef.current = false;
          setIsTransitioning(false);
        }
      }, duration + 20);
    }
  }, []);

  const openCatalogue = useCallback(() => transitionTo(1, 850), [transitionTo]);
  const closeCatalogue = useCallback(() => transitionTo(0, 850), [transitionTo]);
  const openGallery = useCallback(() => transitionTo(2, 850), [transitionTo]);
  const openReviews = useCallback(() => transitionTo(3, 850), [transitionTo]);

  const scrollToCategory = useCallback(
    (categoryId) => {
      openCatalogue();
      setTimeout(() => {
        const el = document.getElementById(`cat-${categoryId}`);
        if (el && blackSectionRef.current) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 400);
    },
    [openCatalogue]
  );

  useEffect(() => {
    const handleWheel = (e) => {
      if (isTransitioningRef.current) return;
      const target = targetProgressRef.current;
      const blackSection = blackSectionRef.current;
      const gallerySection = gallerySectionRef.current;
      const reviewsSection = reviewsSectionRef.current;

      const threshold = Math.max(450, window.innerHeight * 0.70);

      if (target === 0) {
        // Hero View: scroll down opens Catalogue
        if (e.deltaY > 0) {
          wheelAccumDownRef.current += e.deltaY;
          const p = Math.min(1, Math.max(0, wheelAccumDownRef.current / threshold));

          if (p >= 0.50) {
            wheelAccumDownRef.current = 0;
            transitionTo(1, 850);
          } else {
            setScrubProgress01(p);
            clearTimeout(snapTimeoutRef.current);
            snapTimeoutRef.current = setTimeout(() => {
              if (targetProgressRef.current === 0 && !isTransitioningRef.current) {
                wheelAccumDownRef.current = 0;
                transitionTo(0, 750);
              }
            }, 240);
          }
        } else if (e.deltaY < 0 && currentProgress > 0) {
          wheelAccumDownRef.current = Math.max(0, wheelAccumDownRef.current + e.deltaY);
          const p = Math.min(1, Math.max(0, wheelAccumDownRef.current / threshold));
          setScrubProgress01(p);
        }
      } else if (target === 1) {
        // Catalogue View:
        // 1. Top return to Hero:
        if (blackSection && blackSection.scrollTop <= 0 && e.deltaY < 0) {
          wheelAccumUpRef.current += Math.abs(e.deltaY);
          const p = Math.max(0, 1 - (wheelAccumUpRef.current / threshold));

          if (p <= 0.50) {
            wheelAccumUpRef.current = 0;
            transitionTo(0, 850);
          } else {
            setScrubProgress01(p);
            clearTimeout(snapTimeoutRef.current);
            snapTimeoutRef.current = setTimeout(() => {
              if (targetProgressRef.current === 1 && !isTransitioningRef.current) {
                wheelAccumUpRef.current = 0;
                transitionTo(1, 750);
              }
            }, 240);
          }
        }
        // 2. Bottom advance to Gallery:
        else if (
          blackSection &&
          blackSection.scrollTop + blackSection.clientHeight >= blackSection.scrollHeight - 16 &&
          e.deltaY > 0
        ) {
          wheelAccumDownRef.current += e.deltaY;
          const p = Math.min(1, Math.max(0, wheelAccumDownRef.current / threshold));

          if (p >= 0.50) {
            wheelAccumDownRef.current = 0;
            transitionTo(2, 850);
          } else {
            setScrubProgress12(p);
            clearTimeout(snapTimeoutRef.current);
            snapTimeoutRef.current = setTimeout(() => {
              if (targetProgressRef.current === 1 && !isTransitioningRef.current) {
                wheelAccumDownRef.current = 0;
                transitionTo(1, 750);
              }
            }, 240);
          }
        } else {
          // Native mouse scrolling through products inside catalogue
          wheelAccumUpRef.current = 0;
          wheelAccumDownRef.current = 0;
        }
      } else if (target === 2) {
        // Gallery View:
        // 1. Return UP to Catalogue:
        if (e.deltaY < 0) {
          wheelAccumUpRef.current += Math.abs(e.deltaY);
          const p = Math.max(0, 1 - (wheelAccumUpRef.current / threshold));

          if (p <= 0.50) {
            wheelAccumUpRef.current = 0;
            transitionTo(1, 850);
          } else {
            setScrubProgress12(p);
            clearTimeout(snapTimeoutRef.current);
            snapTimeoutRef.current = setTimeout(() => {
              if (targetProgressRef.current === 2 && !isTransitioningRef.current) {
                wheelAccumUpRef.current = 0;
                transitionTo(2, 750);
              }
            }, 240);
          }
        }
        // 2. Advance DOWN to Reviews:
        else if (e.deltaY > 0) {
          wheelAccumDownRef.current += e.deltaY;
          const p = Math.min(1, Math.max(0, wheelAccumDownRef.current / threshold));

          if (p >= 0.50) {
            wheelAccumDownRef.current = 0;
            transitionTo(3, 850);
          } else {
            setScrubProgress23(p);
            clearTimeout(snapTimeoutRef.current);
            snapTimeoutRef.current = setTimeout(() => {
              if (targetProgressRef.current === 2 && !isTransitioningRef.current) {
                wheelAccumDownRef.current = 0;
                transitionTo(2, 750);
              }
            }, 240);
          }
        }
      } else if (target === 3) {
        // Reviews View: return UP to Gallery
        if (reviewsSection && (!reviewsSection.scrollTop || reviewsSection.scrollTop <= 0) && e.deltaY < 0) {
          wheelAccumUpRef.current += Math.abs(e.deltaY);
          const p = Math.max(0, 1 - (wheelAccumUpRef.current / threshold));

          if (p <= 0.50) {
            wheelAccumUpRef.current = 0;
            transitionTo(2, 850);
          } else {
            setScrubProgress23(p);
            clearTimeout(snapTimeoutRef.current);
            snapTimeoutRef.current = setTimeout(() => {
              if (targetProgressRef.current === 3 && !isTransitioningRef.current) {
                wheelAccumUpRef.current = 0;
                transitionTo(3, 750);
              }
            }, 240);
          }
        } else {
          wheelAccumUpRef.current = 0;
        }
      }
    };

    let touchStartY = 0;
    let touchDeltaY = 0;
    let isSwiping = false;

    const handleTouchStart = (e) => {
      if (isTransitioningRef.current) return;
      if (e.touches && e.touches.length === 1) {
        touchStartY = e.touches[0].clientY;
        touchDeltaY = 0;
        isSwiping = true;
        clearTimeout(snapTimeoutRef.current);
      }
    };

    const handleTouchMove = (e) => {
      if (!isSwiping || isTransitioningRef.current || !e.touches || e.touches.length !== 1) return;
      touchDeltaY = touchStartY - e.touches[0].clientY;
      const target = targetProgressRef.current;
      const blackSection = blackSectionRef.current;
      const threshold = Math.max(450, window.innerHeight * 0.70);

      if (target === 0 && touchDeltaY > 0) {
        const p = Math.min(1, Math.max(0, touchDeltaY / threshold));
        if (p >= 0.50) {
          isSwiping = false;
          transitionTo(1, 850);
        } else {
          setScrubProgress01(p);
        }
      } else if (target === 1) {
        if (touchDeltaY < 0 && (!blackSection || blackSection.scrollTop <= 0)) {
          const p = Math.max(0, 1 - (Math.abs(touchDeltaY) / threshold));
          if (p <= 0.50) {
            isSwiping = false;
            transitionTo(0, 850);
          } else {
            setScrubProgress01(p);
          }
        } else if (
          touchDeltaY > 0 &&
          blackSection &&
          blackSection.scrollTop + blackSection.clientHeight >= blackSection.scrollHeight - 16
        ) {
          const p = Math.min(1, Math.max(0, touchDeltaY / threshold));
          if (p >= 0.50) {
            isSwiping = false;
            transitionTo(2, 850);
          } else {
            setScrubProgress12(p);
          }
        }
      } else if (target === 2) {
        if (touchDeltaY < 0) {
          const p = Math.max(0, 1 - (Math.abs(touchDeltaY) / threshold));
          if (p <= 0.50) {
            isSwiping = false;
            transitionTo(1, 850);
          } else {
            setScrubProgress12(p);
          }
        } else if (touchDeltaY > 0) {
          const p = Math.min(1, Math.max(0, touchDeltaY / threshold));
          if (p >= 0.50) {
            isSwiping = false;
            transitionTo(3, 850);
          } else {
            setScrubProgress23(p);
          }
        }
      } else if (target === 3 && touchDeltaY < 0) {
        const p = Math.max(0, 1 - (Math.abs(touchDeltaY) / threshold));
        if (p <= 0.50) {
          isSwiping = false;
          transitionTo(2, 850);
        } else {
          setScrubProgress23(p);
        }
      }
    };

    const handleTouchEnd = () => {
      if (!isSwiping || isTransitioningRef.current) return;
      isSwiping = false;
      const target = targetProgressRef.current;
      const blackSection = blackSectionRef.current;
      const threshold = Math.max(450, window.innerHeight * 0.70);

      if (target === 0) {
        const p = Math.min(1, Math.max(0, touchDeltaY / threshold));
        if (p >= 0.50) {
          transitionTo(1, 850);
        } else {
          transitionTo(0, 750);
        }
      } else if (target === 1) {
        if (touchDeltaY < 0 && (!blackSection || blackSection.scrollTop <= 0)) {
          const p = Math.max(0, 1 - (Math.abs(touchDeltaY) / threshold));
          if (p <= 0.50) {
            transitionTo(0, 850);
          } else {
            transitionTo(1, 750);
          }
        } else if (
          touchDeltaY > 0 &&
          blackSection &&
          blackSection.scrollTop + blackSection.clientHeight >= blackSection.scrollHeight - 16
        ) {
          const p = Math.min(1, Math.max(0, touchDeltaY / threshold));
          if (p >= 0.50) {
            transitionTo(2, 850);
          } else {
            transitionTo(1, 750);
          }
        }
      } else if (target === 2) {
        if (touchDeltaY < 0) {
          const p = Math.max(0, 1 - (Math.abs(touchDeltaY) / threshold));
          if (p <= 0.50) {
            transitionTo(1, 850);
          } else {
            transitionTo(2, 750);
          }
        } else if (touchDeltaY > 0) {
          const p = Math.min(1, Math.max(0, touchDeltaY / threshold));
          if (p >= 0.50) {
            transitionTo(3, 850);
          } else {
            transitionTo(2, 750);
          }
        }
      } else if (target === 3) {
        const p = Math.max(0, 1 - (Math.abs(touchDeltaY) / threshold));
        if (p <= 0.50) {
          transitionTo(2, 850);
        } else {
          transitionTo(3, 750);
        }
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (targetProgressRef.current === 3) {
          transitionTo(2, 850);
        } else if (targetProgressRef.current === 2) {
          transitionTo(1, 850);
        } else if (targetProgressRef.current === 1) {
          transitionTo(0, 850);
        }
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [transitionTo, setScrubProgress01, setScrubProgress12, setScrubProgress23, currentProgress]);

  return {
    targetProgress,
    currentProgress,
    isTransitioning,
    blackSectionRef,
    pageContainerRef,
    gallerySectionRef,
    reviewsSectionRef,
    bgVidRef,
    openCatalogue,
    closeCatalogue,
    openGallery,
    openReviews,
    scrollToCategory
  };
}
