import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useState, useEffect, useRef } from 'react';

// One line of stats on the light page background: big navy number, two-line label beside it, thin dividers between.
const STATS = [
  { id: 'exp', value: 40, suffix: '', labelLine1: 'Years of', labelLine2: 'Experience' },
  { id: 'brands', value: 500, suffix: '+', labelLine1: 'Partner', labelLine2: 'Brands' },
  { id: 'wholesalers', value: 12700, suffix: '+', labelLine1: 'Wholesalers &', labelLine2: 'Retailers Served', featured: true },
  { id: 'states', value: 26, suffix: '', labelLine1: 'States', labelLine2: 'Covered' },
  { id: 'towns', value: 664, suffix: '', labelLine1: 'Cities &', labelLine2: 'Towns' },
];

const finalCounts = Object.fromEntries(STATS.map((stat) => [stat.id, stat.value]));
const zeroCounts = Object.fromEntries(STATS.map((stat) => [stat.id, 0]));

export default function HeroStatsCounter() {
  const { t } = useLanguage();
  const [counts, setCounts] = useState(zeroCounts);
  const containerRef = useRef(null);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCounts(finalCounts);
      return;
    }

    let startTimestamp = null;
    let rafId = null;
    const DURATION = 3800; // gradual, steady count-up
    const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / DURATION, 1);
      const eased = easeOutCubic(progress);
      const next = Object.fromEntries(STATS.map((stat) => [stat.id, Math.round(eased * stat.value)]));
      // Keep the same object when no number moved this frame, so React skips the re-render.
      setCounts((prev) => (STATS.every((stat) => prev[stat.id] === next[stat.id]) ? prev : next));
      if (progress < 1) rafId = requestAnimationFrame(step);
    };

    const start = () => {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;
      rafId = requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) start();
    }, { threshold: 0.1 });
    if (containerRef.current) observer.observe(containerRef.current);
    const timer = setTimeout(start, 350);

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
      aria-label={t("Chaman Knit in numbers")}
    >
      <div className="hero-stats-grid">
        {STATS.map((stat, idx) => (
          <React.Fragment key={stat.id}>
            <div className={`hero-stat-cell hero-stat-cell--${stat.id}${stat.featured ? ' hero-stat-cell--featured' : ''}`}>
              <div className="hero-stat-num-row">
                <span className="hero-stat-number">{counts[stat.id].toLocaleString('en-US')}</span>
                {stat.suffix && <span className="hero-stat-plus">{stat.suffix}</span>}
              </div>
              <div className="hero-stat-label">
                <span>{t(stat.labelLine1)}</span>
                <span>{t(stat.labelLine2)}</span>
              </div>
            </div>
            {idx < STATS.length - 1 && <div className="hero-stat-divider" aria-hidden="true" />}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
