import { useLanguage } from '../i18n/LanguageProvider.js';
import React from 'react';
import { homeDescription, homeHeading, homeHeadingStruck } from '../data/seoPages';

const iconProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
};

function HouseIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} strokeWidth="2" {...iconProps}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M10 21v-6h4v6" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg width="20" height="20" strokeWidth="2.2" {...iconProps}>
      <circle cx="9" cy="20" r="1.4" />
      <circle cx="18" cy="20" r="1.4" />
      <path d="M2.5 3h3l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.1L21 7H6.4" />
    </svg>
  );
}

// The struck line is cut by an animation (index.css, .hero-strike-text) once per page load.
// The static HTML hero from scripts/build-seo.js starts it before React loads; React then replaces
// that HTML, so carry on from the time it had reached instead of cutting the line twice.
let strikePlayed = false;

function strikeStart() {
  if (strikePlayed || typeof document === 'undefined') return { done: strikePlayed, head: 0 };
  const staticLine = document.querySelector('.static-home-shell .hero-strike-text');
  const time = staticLine?.getAnimations?.()[0]?.currentTime;
  return { done: false, head: typeof time === 'number' ? Math.round(time) : 0 };
}

export default function HeroSection({ scrollToSection, openCataloguePage }) {
  const { t } = useLanguage();
  const [strike] = React.useState(strikeStart);
  // Marked in an effect, not in strikeStart, because StrictMode calls state initialisers twice.
  React.useEffect(() => { strikePlayed = true; }, []);
  return (
    <section className="hero-section" id="hero" aria-label={t("Wholesale winter wear for retailers")}>
      {/* Full-width family photo behind the text; the gradient keeps the text readable.
          Phones get a tighter crop around the family (66 KB). scripts/build-seo.js writes the same
          hero into the static HTML so it shows before the JavaScript loads: keep the two in step. */}
      <div className="hero-bg-wrapper">
        <picture>
          <source media="(max-width: 600px)" srcSet="/hero-retailer-family-mobile.webp" />
          <img
            className="hero-bg-img"
            src="/hero-retailer-family-1600.webp"
            srcSet="/hero-retailer-family.webp 1200w, /hero-retailer-family-1600.webp 1600w"
            sizes="100vw"
            width="1600"
            height="955"
            alt={t("A family looking at the online catalogue on a tablet")}
            fetchpriority="high"
            decoding="async"
          />
        </picture>
        <div className="hero-overlay-gradient" aria-hidden="true" />
      </div>

      <div className="hero-inner">
        <div className="hero-content">
          <p className="hero-pill">
            <HouseIcon size={16} />
            <span>{t("For shop owners who buy stock for their store")}</span>
          </p>

          <h1 className="hero-title">
            <s className="hero-title-line hero-title-struck">
              <span
                className={`hero-strike-text${strike.done ? ' is-done' : ''}`}
                style={strike.head ? { '--strike-head': `${strike.head}ms` } : undefined}
              >
                {t(homeHeadingStruck)}
              </span>
            </s>{' '}
            <span className="hero-title-line">{t(homeHeading[0])}</span>{' '}
            <span className="hero-title-line hero-title-highlight">{t(homeHeading[1])}</span>
          </h1>

          <p className="hero-subtitle">{t(homeDescription)}</p>

          <div className="hero-cta-group">
            <button
              type="button"
              className="hero-btn-primary"
              onClick={() => (openCataloguePage ? openCataloguePage() : scrollToSection?.('catalogue'))}
            >
              <CartIcon />
              <span>{t("Shop online now")}</span>
            </button>
            <button
              type="button"
              className="hero-btn-secondary"
              onClick={() => scrollToSection?.('location')}
            >
              <span>{t("Plan your Ludhiana visit")}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
