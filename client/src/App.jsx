import React, { useEffect, useRef, useState, useCallback, lazy, Suspense } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { CartProvider, useCart } from './context/CartContext';
import { AuthProvider } from './context/AuthContext';
import Header from './components/Header';
import HeroSection from './components/HeroSection';
import PromotionalBanner from './components/PromotionalBanner';
import HeroStatsCounter from './components/HeroStatsCounter';
import HotDealsTrendingSection from './components/HotDealsTrendingSection';
import IntroSection from './components/IntroSection';
import BrandsSection from './components/BrandsSection';
import CatalogueOverlay from './components/CatalogueOverlay';
import CataloguePage from './components/CataloguePage';
import SectionDotsTracker from './components/SectionDotsTracker';
import WhatsAppWidget from './components/WhatsAppWidget';
import GallerySection from './components/GallerySection';
import VideoTestimonialsSection from './components/VideoTestimonialsSection';
import LocationSection from './components/LocationSection';
import FaqSection from './components/FaqSection';
import Footer from './components/Footer';

// Code-split interaction-only overlays
const ProductPage = lazy(() => import('./components/ProductPage'));
const CartDrawer = lazy(() => import('./components/CartDrawer'));
const AuthModal = lazy(() => import('./components/AuthModal'));
const StaffInquiriesPage = lazy(() => import('./components/StaffInquiriesPage'));
const CatalogueManagementPage = lazy(() => import('./components/CatalogueManagementPage'));

const SECTION_IDS = [
  'hero',
  'introduction',
  'brands',
  // 'promo-banner',
  'deals',
  'catalogue',
  'gallery',
  'testimonials',
  'location',
  'faqs'
];

function MainApp() {
  const { selectedProduct, setSelectedProduct, productStatus, retryProduct } = useCart();
  const [activeSection, setActiveSection] = useState('introduction');
  const [isCataloguePage, setIsCataloguePage] = useState(() => typeof window !== 'undefined' && window.location.pathname === '/catalogue');
  const [catalogueQuery, setCatalogueQuery] = useState(() => typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('q') || '' : '');
  const lenisRef = useRef(null);
  const bgCanvasRef = useRef(null);
  const isScrollingToSectionRef = useRef(false);
  const scrollTimeoutRef = useRef(null);

  useEffect(() => {
    // Reset any legacy theme attribute or storage
    if (typeof document !== 'undefined') {
      document.documentElement.removeAttribute('data-theme');
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('ck_active_theme');
    }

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
      virtualScroll: ({ deltaX, deltaY, event }) => {
        const target = event?.target;
        const inCarousel =
          target &&
          typeof target.closest === 'function' &&
          target.closest('.category-cards-grid, .product-page-recommended-row, .brands-marquee');
        if (inCarousel && Math.abs(deltaX) > Math.abs(deltaY)) {
          return false;
        }
        return true;
      },
    });

    lenisRef.current = lenis;

    // Isolate scroll-linked background properties to bgCanvasRef to avoid global DOM recalculations
    let lastProgress = -1;
    let lastActiveSection = '';

    const updateActiveSection = (scroll) => {
      if (isScrollingToSectionRef.current) return;

      const scrollY = typeof scroll === 'number' ? scroll : (window.scrollY || document.documentElement.scrollTop || 0);
      const windowHeight = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;

      // Bottom of page: activate last section
      if (scrollY + windowHeight >= docHeight - 120) {
        if (lastActiveSection !== 'faqs') {
          lastActiveSection = 'faqs';
          setActiveSection('faqs');
        }
        return;
      }

      // Very top of page: activate hero
      if (scrollY < 180) {
        if (lastActiveSection !== 'hero') {
          lastActiveSection = 'hero';
          setActiveSection('hero');
        }
        return;
      }

      // Focal reading line around upper-middle of viewport
      const focalLine = windowHeight * 0.48;
      let matched = null;

      for (let i = SECTION_IDS.length - 1; i >= 0; i--) {
        const id = SECTION_IDS[i];
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= focalLine) {
          matched = id;
          break;
        }
      }

      if (matched && matched !== lastActiveSection) {
        lastActiveSection = matched;
        setActiveSection(matched);
      }
    };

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
        }
      }

      updateActiveSection(scroll);
    };

    lenis.on('scroll', handleScroll);

    // Initial check after layout settles
    const initialTimer = setTimeout(() => {
      updateActiveSection(window.scrollY);
    }, 100);

    const handleResize = () => {
      updateActiveSection(window.scrollY);
    };
    window.addEventListener('resize', handleResize);

    let rafId;
    function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(initialTimer);
      window.removeEventListener('resize', handleResize);
      lenis.destroy();
    };
  }, []);

  const scrollToSection = useCallback((id) => {
    if (selectedProduct) {
      setSelectedProduct(null);
      setTimeout(() => {
        setActiveSection(id);
        isScrollingToSectionRef.current = true;
        if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
        scrollTimeoutRef.current = setTimeout(() => {
          isScrollingToSectionRef.current = false;
        }, 1000);
        if (id === 'hero') {
          lenisRef.current?.scrollTo(0, { duration: 0.9 });
          return;
        }
        const el = document.getElementById(id);
        if (el && lenisRef.current) {
          lenisRef.current.scrollTo(el, { offset: -140, duration: 0.9 });
        }
      }, 60);
      return;
    }

    setActiveSection(id);
    isScrollingToSectionRef.current = true;
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = setTimeout(() => {
      isScrollingToSectionRef.current = false;
    }, 1000);

    if (id === 'hero') {
      lenisRef.current?.scrollTo(0, { duration: 0.9 });
      return;
    }
    const el = document.getElementById(id);
    if (el && lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -140, duration: 0.9 });
    }
  }, [selectedProduct, setSelectedProduct]);

  const scrollToCategory = useCallback((catId) => {
    if (selectedProduct) {
      setSelectedProduct(null);
      setTimeout(() => {
        const el = document.getElementById(`cat-${catId}`);
        if (el && lenisRef.current) {
          lenisRef.current.scrollTo(el, { offset: -160, duration: 0.9 });
        } else {
          scrollToSection('catalogue');
        }
      }, 60);
      return;
    }

    const el = document.getElementById(`cat-${catId}`);
    if (el && lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -160, duration: 0.9 });
    } else {
      scrollToSection('catalogue');
    }
  }, [selectedProduct, setSelectedProduct, scrollToSection]);

  useEffect(() => {
    const handlePopState = () => {
      setIsCataloguePage(window.location.pathname === '/catalogue');
      setCatalogueQuery(new URLSearchParams(window.location.search).get('q') || '');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const openCataloguePage = useCallback((query = '') => {
    const nextQuery = String(query || '').trim();
    setSelectedProduct(null, { pushHistory: false });
    window.history.pushState({}, '', nextQuery ? `/catalogue?q=${encodeURIComponent(nextQuery)}` : '/catalogue');
    setCatalogueQuery(nextQuery);
    setIsCataloguePage(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [setSelectedProduct]);

  return (
    <>
      {/* Isolated Ambient Background Container */}
      <div className="bg-canvas-wrapper" ref={bgCanvasRef} aria-hidden="true">
        <div className="ambient-color-glow" />
      </div>

      {/* Transparent Frameless Persistent Header (Always on Top) */}
      <Header
        scrollToCategory={scrollToCategory}
        scrollToSection={scrollToSection}
        openCataloguePage={openCataloguePage}
      />

      {/* Vertical Flush-Left Section Dots Tracker */}
      <SectionDotsTracker
        activeSection={activeSection}
        scrollToSection={scrollToSection}
      />

      {/* Continuous Page Document Flow (Continuous scrolling with Lenis) */}
      {selectedProduct ? (
        <Suspense fallback={null}>
          <ProductPage
            product={selectedProduct}
            onBack={() => isCataloguePage ? openCataloguePage(catalogueQuery) : setSelectedProduct(null)}
          />
          <Footer
            scrollToSection={scrollToSection}
            scrollToCategory={scrollToCategory}
          />
        </Suspense>
      ) : productStatus ? (
        <main className="catalogue-page">
          <div className="catalogue-empty" role="status">
            <p>{{
              loading: 'Loading product…',
              missing: 'This product could not be found.',
              error: 'Could not load this product.',
            }[productStatus]}</p>
            {productStatus === 'error' && <button onClick={retryProduct}>Retry</button>}
            {productStatus !== 'loading' && <button onClick={() => openCataloguePage()}>Browse catalogue</button>}
          </div>
        </main>
      ) : isCataloguePage ? (
        <>
          <CataloguePage initialQuery={catalogueQuery} />
          <Footer scrollToSection={scrollToSection} scrollToCategory={scrollToCategory} />
        </>
      ) : (
        <div className="page-scroll-wrapper" id="pageScrollWrapper">
        {/* Hero Section (Before Introduction Video) */}
        <HeroSection
          scrollToSection={scrollToSection}
          scrollToCategory={scrollToCategory}
          openCataloguePage={openCataloguePage}
        />

        {/* Manufacturing & Wholesale Scale Statistics Counter */}
        <HeroStatsCounter />

        {/* Section 1: Dedicated Introduction Section */}
        <IntroSection scrollToSection={scrollToSection} />

        {/* Section 2: Brands We Deal In */}
        <BrandsSection />

        {/* Full-Width Promotional Banner Section (Just before Hot Deals & Trending Now) */}
        {/* <PromotionalBanner scrollToCategory={scrollToCategory} /> */}

        {/* Section 3: Hot Deals and Trending Now (just before Men's catalogue) */}
        <HotDealsTrendingSection />

        {/* Section 4: Category Showcases */}
        <CatalogueOverlay />

        {/* Below-The-Fold Sections */}
        <GallerySection />
        <VideoTestimonialsSection />
        <LocationSection />
        <FaqSection />
        <Footer
          scrollToSection={scrollToSection}
          scrollToCategory={scrollToCategory}
        />
      </div>
      )}

      {/* Lazy-Loaded Modals & Drawers */}
      <Suspense fallback={null}>
        <CartDrawer />
        <AuthModal />
      </Suspense>

      {/* Floating WhatsApp Action Widget (Bottom Right) */}
      <WhatsAppWidget />
    </>
  );
}

export default function App() {
  const isStaffPage = /^\/staff\/inquiries\/?$/.test(window.location.pathname);
  const isManagementPage = /^\/manage\/catalogue\/?$/.test(window.location.pathname);
  return (
    <AuthProvider>
      {isStaffPage || isManagementPage ? (
        <CartProvider>
          <Suspense fallback={<p role="status">Loading…</p>}>
            {isStaffPage ? <StaffInquiriesPage /> : <CatalogueManagementPage />}
            <CartDrawer standaloneLinks />
            <AuthModal staffPortal={isStaffPage} />
          </Suspense>
        </CartProvider>
      ) : <CartProvider><MainApp /></CartProvider>}
    </AuthProvider>
  );
}
