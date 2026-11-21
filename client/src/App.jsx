import React, { useEffect, useRef, useState, useCallback } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { CartProvider } from './context/CartContext';
import Header from './components/Header';
import HeroSection from './components/HeroSection';
import BrandMarquee from './components/BrandMarquee';
import BrandsSection from './components/BrandsSection';
import CatalogueOverlay from './components/CatalogueOverlay';
import GallerySection from './components/GallerySection';
import ProcessSection from './components/ProcessSection';
import WhoWeServeSection from './components/WhoWeServeSection';
import VideoTestimonialsSection from './components/VideoTestimonialsSection';
import LocationSection from './components/LocationSection';
import FaqSection from './components/FaqSection';
import ReviewsSection from './components/ReviewsSection';
import SectionDotsTracker from './components/SectionDotsTracker';
import ProductModal from './components/ProductModal';
import CartDrawer from './components/CartDrawer';
import Footer from './components/Footer';

function MainApp() {
  const [activeSection, setActiveSection] = useState('hero');
  const lenisRef = useRef(null);
  const bgVidRef = useRef(null);

  useEffect(() => {
    // Reset any legacy theme attribute or storage
    if (typeof document !== 'undefined') {
      document.documentElement.removeAttribute('data-theme');
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('ck_active_theme');
    }

    // Endless looping video fade-out and introductory fade-in controller
    const vid = bgVidRef.current;
    let videoRafId;
    const FADE_DURATION = 2.4; // 2.4s cinematic ease for loop transitions

    const computeLoopFade = () => {
      if (!vid || !vid.duration || isNaN(vid.duration)) {
        return 0;
      }
      const cur = vid.currentTime;
      const dur = vid.duration;

      if (cur < FADE_DURATION) {
        // Introductory seconds of the loop: silky cosine fade-in from 0 to 1
        const p = Math.max(0, Math.min(1, cur / FADE_DURATION));
        return 0.5 * (1 - Math.cos(Math.PI * p));
      } else if (cur > dur - FADE_DURATION) {
        // Nearing end of loop: silky cosine fade-out from 1 to 0
        const rem = Math.max(0, dur - cur);
        const p = Math.max(0, Math.min(1, rem / FADE_DURATION));
        return 0.5 * (1 - Math.cos(Math.PI * p));
      } else {
        return 1.0;
      }
    };

    let lastFade = -1;
    const updateVideoFade = () => {
      const fade = computeLoopFade();
      if (Math.abs(fade - lastFade) > 0.001) {
        lastFade = fade;
        if (vid) {
          vid.style.setProperty('--loop-fade-opacity', fade.toFixed(4));
        }
      }
      videoRafId = requestAnimationFrame(updateVideoFade);
    };

    if (vid) {
      vid.style.setProperty('--loop-fade-opacity', '0');
      vid.defaultMuted = true;
      vid.muted = true;
      vid.play().catch(() => {});
      videoRafId = requestAnimationFrame(updateVideoFade);
    }

    // Heavy, gooey smooth scrolling with ease-out momentum
    const lenis = new Lenis({
      duration: 1.6,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.85,
      touchMultiplier: 1.2,
      infinite: false,
    });

    lenisRef.current = lenis;

    // Continuous, buttery-smooth fade-in scroll listener for video blur and color filter
    let lastProgress = -1;
    const handleScroll = ({ scroll }) => {
      const heroHeight = typeof window !== 'undefined' ? window.innerHeight : 800;
      // Start fading once user begins scrolling past the hero (12% of viewport)
      const start = heroHeight * 0.12;
      // Complete fade right as hero finishes exiting into the next section (92% of viewport)
      const end = heroHeight * 0.92;
      const progress = Math.min(Math.max((scroll - start) / (end - start), 0), 1);

      // Quintic smootherstep curve: zero jerk and zero acceleration at both ends for a cinematic photographic dissolve
      const eased = progress * progress * progress * (progress * (progress * 6 - 15) + 10);

      if (Math.abs(eased - lastProgress) > 0.002) {
        lastProgress = eased;
        document.documentElement.style.setProperty('--scroll-filter-opacity', eased.toFixed(4));
        document.documentElement.style.setProperty('--scroll-blur', (eased * 18).toFixed(1) + 'px');
        document.documentElement.style.setProperty('--scroll-scale', (1 + eased * 0.04).toFixed(4));
      }
    };

    lenis.on('scroll', handleScroll);

    let rafId;
    function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    // Track active section for flush-left tracker
    const sectionIds = [
      'hero',
      'brands',
      'catalogue',
      'gallery',
      // 'process',
      // 'serve',
      // 'reviews',
      'testimonials',
      'location',
      'faqs'
    ];
    const observers = [];

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveSection(id);
            }
          });
        },
        {
          root: null,
          rootMargin: '-20% 0px -40% 0px',
          threshold: 0.1,
        }
      );

      observer.observe(el);
      observers.push(observer);
    });

    return () => {
      cancelAnimationFrame(rafId);
      if (videoRafId) cancelAnimationFrame(videoRafId);
      lenis.destroy();
      observers.forEach((obs) => obs.disconnect());
      if (typeof document !== 'undefined') {
        document.documentElement.style.removeProperty('--scroll-filter-opacity');
        document.documentElement.style.removeProperty('--scroll-blur');
        document.documentElement.style.removeProperty('--scroll-scale');
      }
    };
  }, []);

  const scrollToSection = useCallback((id) => {
    if (id === 'hero') {
      lenisRef.current?.scrollTo(0, { duration: 1.6 });
      return;
    }
    const el = document.getElementById(id);
    if (el && lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -140, duration: 1.6 });
    }
  }, []);

  const scrollToCategory = useCallback((catId) => {
    const el = document.getElementById(`cat-${catId}`);
    if (el && lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -160, duration: 1.6 });
    } else {
      scrollToSection('catalogue');
    }
  }, [scrollToSection]);

  return (
    <>
      {/* Background Video (Playing introVideo with seamless endless loop fading) */}
      <video
        className="bg-video"
        id="bgVideo"
        ref={bgVidRef}
        src="/introVideo.webm"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        onCanPlay={(e) => {
          e.currentTarget.muted = true;
          e.currentTarget.play().catch(() => {});
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (v && v.duration && !isNaN(v.duration)) {
            const cur = v.currentTime;
            const dur = v.duration;
            const FADE_DUR = 2.4;
            let f = 1.0;
            if (cur < FADE_DUR) {
              const p = Math.max(0, Math.min(1, cur / FADE_DUR));
              f = 0.5 * (1 - Math.cos(Math.PI * p));
            } else if (cur > dur - FADE_DUR) {
              const rem = Math.max(0, dur - cur);
              const p = Math.max(0, Math.min(1, rem / FADE_DUR));
              f = 0.5 * (1 - Math.cos(Math.PI * p));
            }
            v.style.setProperty('--loop-fade-opacity', f.toFixed(4));
          }
        }}
        onEnded={(e) => {
          e.currentTarget.currentTime = 0;
          e.currentTarget.play().catch(() => {});
        }}
      >
        <source src="/introVideo.webm" type="video/webm" />
      </video>
      <div className="video-overlay video-overlay-base" id="videoOverlay" />
      <div className="video-overlay-color" id="videoOverlayColor" />
      <div className="ambient-color-glow" aria-hidden="true" />

      {/* Transparent Frameless Persistent Header (Always on Top) */}
      <Header
        scrollToCategory={scrollToCategory}
        scrollToSection={scrollToSection}
      />

      {/* Vertical Flush-Left Section Dots Tracker */}
      <SectionDotsTracker
        activeSection={activeSection}
        scrollToSection={scrollToSection}
      />

      {/* Continuous Page Document Flow (Continuous scrolling with Lenis) */}
      <div className="page-scroll-wrapper" id="pageScrollWrapper">
        {/* Section 1: Hero Landing View */}
        <section className="hero-landing-section" id="hero">
          <main>
            <HeroSection
              openCatalogue={() => scrollToSection('catalogue')}
              openContact={() => scrollToSection('location')}
            />
          </main>
          <BrandMarquee />
        </section>

        {/* Section: Brands We Deal In */}
        <BrandsSection />

        {/* Section 2: Category Showcases */}
        <CatalogueOverlay />

        {/* Section 3: Facility & Production Gallery */}
        <GallerySection />

        {/* Section: 3-Step Process Flow (Commented out for now) */}
        {/* <ProcessSection scrollToSection={scrollToSection} /> */}

        {/* Section 4: Who We Serve (Commented out for now) */}
        {/* <WhoWeServeSection /> */}

        {/* Section 5: Customer Reviews (Commented out for now) */}
        {/* <ReviewsSection /> */}

        {/* Section 6: Video Testimonials */}
        <VideoTestimonialsSection />

        {/* Section 7: Factory Location & Direct Contact */}
        <LocationSection />

        {/* Section 8: Frequently Asked Questions */}
        <FaqSection />

        {/* Section 9: Footer */}
        <Footer
          scrollToSection={scrollToSection}
          scrollToCategory={scrollToCategory}
        />
      </div>

      {/* Modals & Drawers */}
      <ProductModal />
      <CartDrawer />
    </>
  );
}

export default function App() {
  return (
    <CartProvider>
      <MainApp />
    </CartProvider>
  );
}
