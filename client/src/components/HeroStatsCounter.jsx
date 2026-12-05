import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useState, useEffect, useRef } from 'react';

const STATS = [
  {
    id: 'exp',
    value: 40,
    suffix: '',
    hasComma: false,
    labelLine1: 'Years of',
    labelLine2: 'Experience',
  },
  {
    id: 'brands',
    value: 500,
    suffix: '+',
    hasComma: false,
    labelLine1: 'Partner',
    labelLine2: 'Brands',
  },
  {
    id: 'wholesalers',
    value: 12700,
    suffix: '+',
    hasComma: true,
    labelLine1: 'Wholesalers &',
    labelLine2: 'Retailers Served',
  },
  {
    id: 'states',
    value: 26,
    suffix: '',
    hasComma: false,
    labelLine1: 'States',
    labelLine2: 'Covered',
  },
  {
    id: 'towns',
    value: 664,
    suffix: '',
    hasComma: false,
    labelLine1: 'Cities &',
    labelLine2: 'Towns',
  },
];

export default function HeroStatsCounter() {
  const { t } = useLanguage();
  const [counts, setCounts] = useState({
    exp: 0,
    brands: 0,
    wholesalers: 0,
    states: 0,
    towns: 0,
  });

  const containerRef = useRef(null);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setCounts({
        exp: 40,
        brands: 500,
        wholesalers: 12700,
        states: 26,
        towns: 664,
      });
      return;
    }

    let startTimestamp = null;
    let rafId = null;
    const DURATION = 3800; // 3.8s gradual, steady count-up

    // Smooth cubic ease-out curve for natural, observable climb and gentle deceleration
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const elapsed = timestamp - startTimestamp;
      const progress = Math.min(elapsed / DURATION, 1);
      const eased = easeOutCubic(progress);

      const next = {
        exp: Math.round(eased * 40),
        brands: Math.round(eased * 500),
        wholesalers: Math.round(eased * 12700),
        states: Math.round(eased * 26),
        towns: Math.round(eased * 664),
      };
      setCounts((prev) => (
        prev.exp === next.exp
        && prev.brands === next.brands
        && prev.wholesalers === next.wholesalers
        && prev.states === next.states
        && prev.towns === next.towns
          ? prev
          : next
      ));

      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !hasAnimatedRef.current) {
          hasAnimatedRef.current = true;
          rafId = requestAnimationFrame(step);
        }
      },
      { threshold: 0.1 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    const timer = setTimeout(() => {
      if (!hasAnimatedRef.current) {
        hasAnimatedRef.current = true;
        rafId = requestAnimationFrame(step);
      }
    }, 350);

    return () => {
      observer.disconnect();
      clearTimeout(timer);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className="hero-stats-banner"
      ref={containerRef}
      role="region"
      aria-label={t("Manufacturing & Wholesale Scale Statistics")}
    >
      <div className="hero-stats-grid">
        {STATS.map((stat, idx) => (
          <React.Fragment key={stat.id}>
            <div className={`hero-stat-cell hero-stat-cell--${stat.id}${stat.id === 'wholesalers' ? ' hero-stat-cell--featured' : ''}`}>
              <div className="hero-stat-num-row">
                <span className="hero-stat-number">
                  {stat.hasComma
                    ? counts[stat.id].toLocaleString('en-US')
                    : counts[stat.id]}
                </span>
                {stat.suffix && (
                  <span className="hero-stat-plus">{stat.suffix}</span>
                )}
              </div>
              <div className="hero-stat-label">
                <span>{t(stat.labelLine1)}</span>
                <span>{t(stat.labelLine2)}</span>
              </div>
            </div>
            {idx < STATS.length - 1 && (
              <div className="hero-stat-divider" aria-hidden="true" />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
