import { useLanguage } from '../i18n/LanguageProvider.js';
import React from 'react';
import { CATEGORIES } from '../data/products';
import { HOME_CATEGORIES } from '../data/homeCategories';
import CategorySection from './CategorySection';

export default function CatalogueOverlay({ blackSectionRef }) {
  const { t } = useLanguage();
  return (
    <section className="catalogue-overlay catalogue-section-wrap" id="catalogue" ref={blackSectionRef} role="region" aria-label={t("Shop by Category")}>
      <div className="catalogue-scroll-container">
        <div className="deals-section-header catalogue-section-header"><h2 className="deals-main-title">{t("Shop by Category")}</h2></div>
        {CATEGORIES.map((cat) => <CategorySection key={cat.id} category={cat} tiles={HOME_CATEGORIES[cat.id] || []} />)}
      </div>
    </section>
  );
}
