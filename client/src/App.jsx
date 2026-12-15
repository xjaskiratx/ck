import React, { useEffect, useRef, useState, useCallback, lazy, Suspense } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { CartProvider, useCart } from './context/CartContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Header from './components/Header';
import HeroSection from './components/HeroSection';
import HeroStatsCounter from './components/HeroStatsCounter';
import IntroSection from './components/IntroSection';
import BrandsSection from './components/BrandsSection';
import SectionDotsTracker from './components/SectionDotsTracker';
import { WHOLESALE_PATHS } from './data/siteConfig';
import { usePageMetadata } from './utils/pageMetadata';
import { trackEvent, trackPage } from './utils/visitAnalytics';
import { useLanguage } from './i18n/LanguageProvider.js';
import { fadePageChange, navigateTo, pageHistoryEvent } from './utils/pageNavigation.js';
import { reportsRoute, staffDestination } from './utils/staffAccess.js';
import { attachPageVerticalRubberBand } from './utils/rubberBand';

// Code-split routes, below-the-fold sections, and interaction-only overlays
const CataloguePage = lazy(() => import('./components/CataloguePage'));
const WholesalePage = lazy(() => import('./components/WholesalePage'));
const AboutPage = lazy(() => import('./components/AboutPage'));
const PrivacyPolicyPage = lazy(() => import('./components/PrivacyPolicyPage'));
const HotDealsTrendingSection = lazy(() => import('./components/HotDealsTrendingSection'));
const CatalogueOverlay = lazy(() => import('./components/CatalogueOverlay'));
const GallerySection = lazy(() => import('./components/GallerySection'));
const VideoTestimonialsSection = lazy(() => import('./components/VideoTestimonialsSection'));
const LocationSection = lazy(() => import('./components/LocationSection'));
const FaqSection = lazy(() => import('./components/FaqSection'));
const Footer = lazy(() => import('./components/Footer'));
const AssistantWidget = lazy(() => import('./components/AssistantWidget'));
const ProductPage = lazy(() => import('./components/ProductPage'));
const CartDrawer = lazy(() => import('./components/CartDrawer'));
const AuthModal = lazy(() => import('./components/AuthModal'));
const InterestModal = lazy(() => import('./components/InterestModal'));
const StaffInquiriesPage = lazy(() => import('./components/StaffInquiriesPage'));
const StaffReportsPage = lazy(() => import('./components/StaffReportsPage'));
const CatalogueManagementPage = lazy(() => import('./components/CatalogueManagementPage'));
const StaffTeamPage = lazy(() => import('./components/StaffTeamPage'));
const ThankYouPage = lazy(() => import('./components/ThankYouPage'));

function DeferredSection({ id, minHeight = 420, forceLoad = false, children }) {
  const [ready, setReady] = useState(forceLoad);
  const holderRef = useRef(null);

  useEffect(() => {
    if (ready) return;
    if (forceLoad || typeof IntersectionObserver === 'undefined') {
      setReady(true);
      return;
    }
    const el = holderRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setReady(true);
          io.disconnect();
        }
      },
      { rootMargin: '500px 0px', threshold: 0 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ready, forceLoad]);

  if (ready) return children;
  return <section ref={holderRef} id={id} style={{ minHeight }} aria-hidden="true" data-deferred-placeholder="" />;
}

// Jumping to a section (hero buttons, header links, /#location links) must not land on a placeholder:
// the sections above it would load during the scroll and push the target down. So the caller first
// loads every deferred section, and this waits until none is left and the page height has stopped
// changing for a few frames (max ~4 s), then runs `go`.
function whenSectionsSettled(targetId, go) {
  const started = performance.now();
  let lastHeight = -1;
  let steady = 0;
  const step = () => {
    const target = document.getElementById(targetId);
    const pending = document.querySelector('[data-deferred-placeholder]');
    const height = document.documentElement.scrollHeight;
    steady = height === lastHeight ? steady + 1 : 0;
    lastHeight = height;
    if ((target && !pending && steady >= 6) || performance.now() - started > 4000) {
      go(target);
      return;
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function useIdleMount(immediate = false, timeoutMs = 1200) {
  const [mounted, setMounted] = useState(immediate);
  useEffect(() => {
    if (mounted) return;
    if (immediate) {
      setMounted(true);
      return;
    }
    let id;
    if (typeof window.requestIdleCallback === 'function') {
      id = window.requestIdleCallback(() => setMounted(true), { timeout: timeoutMs });
      return () => window.cancelIdleCallback(id);
    }
    id = window.setTimeout(() => setMounted(true), timeoutMs);
    return () => window.clearTimeout(id);
  }, [immediate, mounted, timeoutMs]);
  return mounted;
}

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

const isCataloguePath = () => /^\/catalogue\/?$/.test(window.location.pathname);

function CatalogueAccess({ product }) {
  const { openAuthModal, sessionLoading } = useAuth();
  const { t } = useLanguage();
  return (
    <main className="catalogue-page" id="catalogue-page">
      <div className="catalogue-empty">
        <h1>{t(product ? 'Sign in to view this product' : 'Sign in to view the catalogue')}</h1>
        {sessionLoading
          ? <p role="status">{t('Checking your session…')}</p>
          : <button type="button" onClick={openAuthModal}>{t('Sign in')}</button>}
      </div>
    </main>
  );
}

function MainApp() {
  const { isCartOpen, selectedProduct, setSelectedProduct, productStatus, retryProduct } = useCart();
  const { user, sessionLoading, openAuthModal, isAuthModalOpen } = useAuth();
  const [overlaysReady, setOverlaysReady] = useState(false);
  const idleReady = useIdleMount(isCartOpen || isAuthModalOpen, 1200);
  useEffect(() => {
    if (idleReady) setOverlaysReady(true);
  }, [idleReady]);
  const [activeSection, setActiveSection] = useState('introduction');
  // Set when the visitor jumps to a section: every deferred section then loads at once.
  const [loadAllSections, setLoadAllSections] = useState(false);
  const [isCataloguePage, setIsCataloguePage] = useState(isCataloguePath);
  const [catalogueSearch, setCatalogueSearch] = useState(() => window.location.search);
  const [catalogueFilter, setCatalogueFilter] = useState({ category: '', subcategory: '' });
  useEffect(() => {
    const url = window.location.pathname;
    trackPage(isCataloguePath() ? 'catalogue' : url === '/' && !productStatus && !selectedProduct ? 'home' : 'product');
  }, [isCataloguePage, catalogueSearch, productStatus, selectedProduct]);
  const catalogueParams = new URLSearchParams(catalogueSearch);
  const catalogueQuery = catalogueParams.get('q') || '';
  usePageMetadata({ product: selectedProduct, catalogue: isCataloguePage, locked: productStatus === 'locked', pending: productStatus === 'loading' || productStatus === 'error', missing: productStatus === 'missing' });
  const lenisRef = useRef(null);
  const productRoute = Boolean(selectedProduct || productStatus);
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

    // Phones and tablets scroll natively: Lenis does not smooth touch anyway, and its per-frame loop
    // costs battery and main-thread time on slow phones. Desktop keeps the smooth wheel scrolling.
    const touchDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const lenis = touchDevice ? null : new Lenis({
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

    lenisRef.current = lenis || {
      // Same scrollTo shape as Lenis, using the browser's own smooth scrolling.
      scrollTo(target, { offset = 0, immediate = false } = {}) {
        const top = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY + offset;
        window.scrollTo({ top: Math.max(0, top), behavior: immediate ? 'auto' : 'smooth' });
      },
    };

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

    let lastSectionCheck = 0;
    let headerScrolled = null;
    const handleScroll = ({ scroll }) => {
      // Soft header shadow once the page has scrolled (CSS: html.page-scrolled .header).
      const scrolledNow = scroll > 8;
      if (scrolledNow !== headerScrolled) {
        headerScrolled = scrolledNow;
        document.documentElement.classList.toggle('page-scrolled', scrolledNow);
      }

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

      const now = performance.now();
      if (now - lastSectionCheck >= 80) {
        lastSectionCheck = now;
        updateActiveSection(scroll);
      }
    };

    const handleNativeScroll = () => handleScroll({ scroll: window.scrollY });
    if (lenis) lenis.on('scroll', handleScroll);
    else window.addEventListener('scroll', handleNativeScroll, { passive: true });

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
    if (lenis) rafId = requestAnimationFrame(raf);

    const detachRubberBand = attachPageVerticalRubberBand();

    return () => {
      detachRubberBand();
      cancelAnimationFrame(rafId);
      clearTimeout(initialTimer);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleNativeScroll);
      lenis?.destroy();
    };
  }, []);

  useEffect(() => {
    const home = document.getElementById('pageScrollWrapper');
    if (!home) return;

    const interactionEvents = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    const scrollToAnchor = () => {
      const target = document.getElementById(window.location.hash.slice(1));
      if (!target) return;
      if (lenisRef.current) lenisRef.current.scrollTo(target, { offset: -120, immediate: true });
      else target.scrollIntoView();
    };
    const observer = new ResizeObserver(scrollToAnchor);
    const stopTracking = () => {
      observer.disconnect();
      interactionEvents.forEach((event) => window.removeEventListener(event, stopTracking));
    };
    const followSectionLink = () => {
      stopTracking();
      const section = window.location.hash.slice(1);
      if (!SECTION_IDS.includes(section) && !/^cat-(men|women|kids)$/.test(section)) return;
      setLoadAllSections(true);
      scrollToAnchor();
      // Keep the anchor in place as sections above it load, until the visitor interacts.
      observer.observe(home);
      interactionEvents.forEach((event) => window.addEventListener(event, stopTracking, { passive: true }));
    };

    window.addEventListener('hashchange', followSectionLink);
    followSectionLink();
    return () => {
      window.removeEventListener('hashchange', followSectionLink);
      stopTracking();
    };
  }, [isCataloguePage, productStatus, selectedProduct]);

  const scrollToSection = useCallback((id) => {
    if (productRoute || isCataloguePage) {
      navigateTo(id === 'hero' ? '/' : `/#${id}`);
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
    setLoadAllSections(true);
    whenSectionsSettled(id, (el) => {
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = setTimeout(() => {
        isScrollingToSectionRef.current = false;
      }, 1000);
      if (el && lenisRef.current) lenisRef.current.scrollTo(el, { offset: -140, duration: 0.9 });
      else el?.scrollIntoView({ behavior: 'smooth' });
    });
  }, [productRoute, isCataloguePage]);

  const scrollToCategory = useCallback((catId) => {
    if (productRoute || isCataloguePage) {
      navigateTo(`/#cat-${catId}`);
      return;
    }

    setLoadAllSections(true);
    whenSectionsSettled(`cat-${catId}`, (el) => {
      if (el && lenisRef.current) lenisRef.current.scrollTo(el, { offset: -160, duration: 0.9 });
      else scrollToSection('catalogue');
    });
  }, [productRoute, isCataloguePage, scrollToSection]);

  useEffect(() => {
    const handlePopState = () => {
      setIsCataloguePage(isCataloguePath());
      setCatalogueSearch(window.location.search);
    };
    window.addEventListener(pageHistoryEvent, handlePopState);
    return () => window.removeEventListener(pageHistoryEvent, handlePopState);
  }, []);

  const openCataloguePage = useCallback((query = '') => {
    const nextQuery = String(query || '').trim();
    if (nextQuery) trackEvent('catalogue_search');
    const search = nextQuery ? `?q=${encodeURIComponent(nextQuery)}` : '';
    fadePageChange(() => {
      setSelectedProduct(null, { pushHistory: false });
      if (!isCataloguePath() || window.location.search !== search) {
        window.history.pushState({}, '', '/catalogue' + search);
      }
      setCatalogueSearch(search);
      setIsCataloguePage(true);
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (!user && !sessionLoading) openAuthModal();
    });
  }, [openAuthModal, sessionLoading, setSelectedProduct, user]);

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

      {!isCataloguePage && !productRoute && (
        <SectionDotsTracker
          activeSection={activeSection}
          scrollToSection={scrollToSection}
        />
      )}

      {/* Continuous Page Document Flow (Continuous scrolling with Lenis) */}
      {!user && (isCataloguePage || productRoute) ? (
        <Suspense fallback={null}>
          <CatalogueAccess product={productRoute} />
          <Footer />
        </Suspense>
      ) : selectedProduct ? (
        <Suspense fallback={null}>
          <ProductPage
            product={selectedProduct}
            onBack={() => {
              const backToCatalogue = window.history.state?.catalogueReturn;
              if (!backToCatalogue) {
                setSelectedProduct(null);
                return;
              }
              fadePageChange(() => {
                setSelectedProduct(null, { pushHistory: false });
                window.history.pushState({}, '', backToCatalogue);
                setIsCataloguePage(true);
                setCatalogueSearch(window.location.search);
                window.scrollTo({ top: 0, behavior: 'instant' });
              });
            }}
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
              locked: 'Loading product…',
              missing: 'This product could not be found.',
              error: 'Could not load this product.',
            }[productStatus]}</p>
            {productStatus === 'error' && <button onClick={retryProduct}>Retry</button>}
            {['missing', 'error'].includes(productStatus) && <button onClick={() => openCataloguePage()}>Browse catalogue</button>}
          </div>
        </main>
      ) : isCataloguePage ? (
        <Suspense fallback={null}>
          <CataloguePage
            key={catalogueSearch}
            initialQuery={catalogueQuery}
            initialCategory={catalogueParams.get('category')}
            initialSubcategory={catalogueParams.get('subcategory')}
            initialWeather={catalogueParams.get('weather')}
            initialCollection={catalogueParams.get('collection')}
            initialBrand={catalogueParams.get('brand')}
            onFilterChange={setCatalogueFilter}
          />
          <Footer scrollToSection={scrollToSection} scrollToCategory={scrollToCategory} />
        </Suspense>
      ) : (
        <main className="page-scroll-wrapper" id="pageScrollWrapper">
        {/* Hero Section (Before Introduction Video) */}
        <HeroSection
          scrollToSection={scrollToSection}
          scrollToCategory={scrollToCategory}
          openCataloguePage={openCataloguePage}
        />

        {/* Stats band under the hero */}
        <HeroStatsCounter />

        {/* Section 1: Dedicated Introduction Section */}
        <IntroSection scrollToSection={scrollToSection} />

        {/* Section 2: Brands We Deal In */}
        <BrandsSection />

        {/* Section 3: Trending Now (just before Men's catalogue); loads when the visitor nears it */}
        <DeferredSection id="deals" minHeight={640} forceLoad={loadAllSections}>
          <Suspense fallback={null}>
            <HotDealsTrendingSection />
          </Suspense>
        </DeferredSection>

        {/* Section 4: Category Showcases */}
        <DeferredSection id="catalogue" minHeight={900} forceLoad={loadAllSections}>
          <Suspense fallback={null}>
            <CatalogueOverlay />
          </Suspense>
        </DeferredSection>

        {/* Below-The-Fold Sections (deferred until near viewport) */}
        <DeferredSection id="gallery" minHeight={520} forceLoad={loadAllSections}>
          <Suspense fallback={null}>
            <GallerySection />
          </Suspense>
        </DeferredSection>
        <DeferredSection id="testimonials" minHeight={480} forceLoad={loadAllSections}>
          <Suspense fallback={null}>
            <VideoTestimonialsSection />
          </Suspense>
        </DeferredSection>
        <DeferredSection id="location" minHeight={420} forceLoad={loadAllSections}>
          <Suspense fallback={null}>
            <LocationSection />
          </Suspense>
        </DeferredSection>
        <DeferredSection id="faqs" minHeight={420} forceLoad={loadAllSections}>
          <Suspense fallback={null}>
            <FaqSection />
          </Suspense>
        </DeferredSection>
        <DeferredSection id="footer-anchor" minHeight={260} forceLoad={loadAllSections}>
          <Suspense fallback={null}>
            <Footer
              scrollToSection={scrollToSection}
              scrollToCategory={scrollToCategory}
            />
          </Suspense>
        </DeferredSection>
      </main>
      )}

      {/* Lazy-Loaded Modals & Drawers */}
      {(overlaysReady || isCartOpen || isAuthModalOpen) && (
        <Suspense fallback={null}>
          <CartDrawer />
          <AuthModal />
          <InterestModal
            isCataloguePage={isCataloguePage}
            activeSection={activeSection}
            catalogueCategory={catalogueFilter.category || catalogueParams.get('category') || ''}
            catalogueSubcategory={catalogueFilter.subcategory || catalogueParams.get('subcategory') || ''}
          />
          <AssistantWidget />
        </Suspense>
      )}
    </>
  );
}

function WholesaleLanding({ path, isAbout = false, isPrivacy = false }) {
  const [page, setPage] = useState(null);
  useEffect(() => {
    let active = true;
    import('./data/seoPages.js').then(({ wholesalePages }) => {
      if (active) setPage(wholesalePages[path] || null);
    });
    return () => { active = false; };
  }, [path]);

  usePageMetadata({ page, isAbout, pending: !page });
  useEffect(() => {
    if (page) trackPage(isPrivacy ? 'privacy_policy' : page.contact ? 'contact' : 'wholesale_guide');
  }, [isPrivacy, page]);
  useEffect(() => attachPageVerticalRubberBand(), []);
  const openCataloguePage = (query = '') => {
    const search = query.trim();
    if (search) trackEvent('catalogue_search');
    navigateTo(search ? '/catalogue?' + new URLSearchParams({ q: search }) : '/catalogue');
  };
  return (
    <>
      <Header openCataloguePage={openCataloguePage} />
      {page && (
        <Suspense fallback={null}>
          {isAbout ? <AboutPage page={page} /> : isPrivacy ? <PrivacyPolicyPage page={page} /> : <WholesalePage page={page} />}
          <Footer />
          <CartDrawer standaloneLinks />
          <AuthModal />
          <AssistantWidget />
        </Suspense>
      )}
    </>
  );
}

function LegacyWorkspaceLink({ role }) {
  const destination = staffDestination(role, window.location.search);
  useEffect(() => {
    navigateTo(destination, { replace: true });
  }, [destination]);
  return <a href={destination}>Continue</a>;
}

function AboutRedirect() {
  useEffect(() => {
    navigateTo('/about-chaman-knit', { replace: true });
  }, []);
  return <a href="/about-chaman-knit">About Chaman Knit</a>;
}

const thankYouPageMeta = {
  title: 'Thank You | Chaman Knit',
  description: 'Thank you for connecting with Chaman Knit wholesale knitwear.',
  noindex: true,
};

function ThankYouLanding() {
  usePageMetadata({ page: thankYouPageMeta, missing: true });
  useEffect(() => { trackPage('thank_you'); }, []);
  useEffect(() => attachPageVerticalRubberBand(), []);
  const openCataloguePage = (query = '') => {
    const search = query.trim();
    if (search) trackEvent('catalogue_search');
    navigateTo(search ? '/catalogue?' + new URLSearchParams({ q: search }) : '/catalogue');
  };
  return (
    <>
      <Header openCataloguePage={openCataloguePage} />
      <Suspense fallback={null}>
        <ThankYouPage />
        <Footer />
        <CartDrawer standaloneLinks />
        <AuthModal />
        <AssistantWidget />
      </Suspense>
    </>
  );
}

export default function App() {
  const path = window.location.pathname.replace(/\/$/, '');
  if (path === '/about') return <AboutRedirect />;
  const isThankYou = path === '/thank-you';
  const isAbout = path === '/about-chaman-knit';
  const isPrivacy = path === '/privacy-policy';
  const isWholesaleLanding = WHOLESALE_PATHS.has(path);
  const isStaffPage = path === '/staff/inquiries';
  const reportRoute = reportsRoute.exec(path);
  const isManagementPage = path === '/manage/catalogue';
  const isTeamPage = path === '/staff/team';
  const signInRoute = /^\/(staff|admin)\/sign-in$/.exec(path);
  if (signInRoute) return <LegacyWorkspaceLink role={signInRoute[1]} />;
  const workspace =
    reportRoute ? <StaffReportsPage report={reportRoute[1]} /> :
    isStaffPage ? <StaffInquiriesPage /> :
    isTeamPage ? <StaffTeamPage /> :
    isManagementPage ? <CatalogueManagementPage /> : null;
  return (
    <AuthProvider>
      {workspace ? (
        <CartProvider resolveProductRoute={false}>
          <Suspense fallback={<p role="status">Loading…</p>}>
            {workspace}
            <CartDrawer standaloneLinks />
            <AuthModal />
          </Suspense>
        </CartProvider>
      ) : <CartProvider>{isThankYou ? <ThankYouLanding /> : isWholesaleLanding ? <WholesaleLanding path={path} isAbout={isAbout} isPrivacy={isPrivacy} /> : <MainApp />}</CartProvider>}
    </AuthProvider>
  );
}
