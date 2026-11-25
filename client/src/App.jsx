import React, { useEffect, useRef, useState, useCallback } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { CartProvider } from './context/CartContext';
import Header from './components/Header';
import HeroSection from './components/HeroSection';
import PromotionalBanner from './components/PromotionalBanner';
import HotDealsTrendingSection from './components/HotDealsTrendingSection';
import IntroSection from './components/IntroSection';
import HeroStatsCounter from './components/HeroStatsCounter';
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
  const [activeSection, setActiveSection] = useState('promo-banner');
  const lenisRef = useRef(null);
  const bgVidRef = useRef(null);
  const bgCanvasRef = useRef(null);

  useEffect(() => {
    // Reset any legacy theme attribute or storage
    if (typeof document !== 'undefined') {
      document.documentElement.removeAttribute('data-theme');
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('ck_active_theme');
    }

    // Ensure background video plays smoothly
    if (bgVidRef.current) {
      bgVidRef.current.defaultMuted = true;
      bgVidRef.current.muted = true;
      bgVidRef.current.play().catch(() => {});
    }

    // Stop background video when tab is inactive / hidden, resume when active
    const handleVisibilityChange = () => {
      const vid = bgVidRef.current;
      if (!vid) return;
      if (document.hidden) {
        vid.pause();
      } else {
        vid.play().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Responsive, silky-smooth scrolling with zero input-lag
    const lenis = new Lenis({
      duration: 0.85,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.0,
      infinite: false,
    });

    lenisRef.current = lenis;

    // Isolate scroll-linked background properties to bgCanvasRef to avoid global DOM recalculations
    let lastProgress = -1;
    const handleScroll = ({ scroll }) => {
      const heroHeight = typeof window !== 'undefined' ? window.innerHeight : 800;
      const start = heroHeight * 0.12;
      const end = heroHeight * 0.92;
      const progress = Math.min(Math.max((scroll - start) / (end - start), 0), 1);
      const eased = progress * progress * progress * (progress * (progress * 6 - 15) + 10);

      if (Math.abs(eased - lastProgress) > 0.003) {
        lastProgress = eased;
        if (bgCanvasRef.current) {
          bgCanvasRef.current.style.setProperty('--scroll-filter-opacity', eased.toFixed(4));
          bgCanvasRef.current.style.setProperty('--scroll-scale', (1 + eased * 0.04).toFixed(4));
        }
        if (bgVidRef.current) {
          bgVidRef.current.volume = Math.max(0.15, Math.min(1, 1 - eased * 0.85));
        }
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
      'promo-banner',
      'introduction',
      'brands',
      'deals',
      'catalogue',
      'gallery',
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
      lenis.destroy();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      observers.forEach((obs) => obs.disconnect());
    };
  }, []);

  const scrollToSection = useCallback((id) => {
    if (id === 'hero') {
      lenisRef.current?.scrollTo(0, { duration: 0.9 });
      return;
    }
    const el = document.getElementById(id);
    if (el && lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -140, duration: 0.9 });
    }
  }, []);

  const scrollToCategory = useCallback((catId) => {
    const el = document.getElementById(`cat-${catId}`);
    if (el && lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -160, duration: 0.9 });
    } else {
      scrollToSection('catalogue');
    }
  }, [scrollToSection]);

  return (
    <>
      {/* Isolated Ambient Background Container */}
      <div className="bg-canvas-wrapper" ref={bgCanvasRef} aria-hidden="true">
        <video
          className="bg-video"
          id="bgVideo"
          ref={bgVidRef}
          src="/bgVideoNew.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          onCanPlay={(e) => {
            e.currentTarget.muted = true;
            e.currentTarget.play().catch(() => {});
          }}
        >
          <source src="/bgVideoNew.mp4" type="video/mp4" />
        </video>
        <div className="video-overlay video-overlay-base" id="videoOverlay" />
        <div className="video-overlay-color" id="videoOverlayColor" />
        <div className="ambient-color-glow" />
      </div>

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
        {/* Full-Width Promotional Banner Section (Right before Introduction) */}
        <PromotionalBanner scrollToCategory={scrollToCategory} />

        {/* Section 1: Dedicated Introduction Section */}
        <IntroSection scrollToSection={scrollToSection} />

        {/* Section 2: Brands We Deal In */}
        <BrandsSection />

        {/* Section 3: Hot Deals and Trending Now (just before Men's catalogue) */}
        <HotDealsTrendingSection />

        {/* Section 4: Category Showcases */}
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
