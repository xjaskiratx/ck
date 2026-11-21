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
  const [isVideoBlurred, setIsVideoBlurred] = useState(false);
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

    // Ensure background video plays smoothly
    if (bgVidRef.current) {
      bgVidRef.current.defaultMuted = true;
      bgVidRef.current.muted = true;
      bgVidRef.current.play().catch(() => {});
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

    // Scroll listener for video blur and lightened color effect past hero
    const handleScroll = ({ scroll }) => {
      const threshold = typeof window !== 'undefined' ? Math.min(window.innerHeight * 0.25, 180) : 120;
      setIsVideoBlurred(scroll > threshold);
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
      lenis.destroy();
      observers.forEach((obs) => obs.disconnect());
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
      {/* Background Video (Lightened blur with color effect on scroll past hero) */}
      <video
        className={`bg-video ${isVideoBlurred ? 'is-blurred' : ''}`}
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
      <div className={`video-overlay ${isVideoBlurred ? 'is-lightened' : ''}`} id="videoOverlay" />
      <div className={`ambient-color-glow ${isVideoBlurred ? 'is-active' : ''}`} aria-hidden="true" />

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
