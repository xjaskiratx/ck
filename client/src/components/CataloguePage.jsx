import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useEffect, useState } from 'react';
import { CATEGORIES } from '../data/products';
import { api } from '../utils/api';
import { catalogueLabel, catalogueSearch } from '../i18n/catalogueLanguage';
import ProductCard from './ProductCard';
import { trackEvent } from '../utils/visitAnalytics';

const PAGE_SIZE = 24;

function CatalogueResults({ filters, reset }) {
  const { t } = useLanguage();
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams(filters);
    params.set('page', String(page));
    params.set('limit', String(PAGE_SIZE));
    api(`/products?${params}`, { signal: controller.signal, withHeaders: true })
      .then(({ data, headers }) => {
        if (controller.signal.aborted) return;
        setProducts((previous) => {
          if (page === 1) return data;
          const seen = new Set(previous.map(({ id }) => id));
          return [...previous, ...data.filter(({ id }) => !seen.has(id))];
        });
        setTotal(Number(headers.get('X-Total-Count')));
        setLoading(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setError('Could not load catalogue products.');
        setLoading(false);
      });
    return () => controller.abort();
  }, [filters, page, retry]);

  const requestPage = (nextPage) => {
    setLoading(true);
    setError('');
    if (nextPage === page) setRetry((value) => value + 1);
    else setPage(nextPage);
  };

  return (
    <section className="catalogue-page-results" aria-label={t("Catalogue products")} aria-busy={loading}>
      {products.length > 0 && (
        <div className="catalogue-product-grid">
          {products.map((product) => <ProductCard key={product.id} product={product} isCategoryCard headingTag="h2" />)}
        </div>
      )}
      {loading && page === 1 && <div className="catalogue-loading"><span /><span /><span /><span /></div>}
      {error && (
        <div className="catalogue-empty">
          <p role="alert">{t(error)}</p>
          <button type="button" onClick={() => requestPage(page)}>{t("Retry")}</button>
        </div>
      )}
      {!loading && !error && products.length === 0 && (
        <div className="catalogue-empty">
          <h2>{t("No styles found")}</h2><p>{t("Try another search or category.")}</p><button onClick={reset}>{t("Clear filters")}</button>
        </div>
      )}
      {!error && (loading ? page > 1 : page * PAGE_SIZE < total) && (
        <button className="catalogue-load-more" disabled={loading} onClick={() => requestPage(page + 1)}>
          {loading ? t("Loading styles…") : t("Load more styles")}
          {!loading && <span>{total - products.length} {t("remaining")}</span>}
        </button>
      )}
    </section>
  );
}

export default function CataloguePage({ initialQuery = '', initialCategory, initialSubcategory, initialWeather, initialCollection, initialBrand, onFilterChange }) {
  const { t, language } = useLanguage();
  const startCategory = CATEGORIES.some(({ id }) => id === initialCategory) ? initialCategory : 'all';
  const startSubcategory = startCategory !== 'all' && initialSubcategory ? initialSubcategory : 'all';
  const [category, setCategory] = useState(startCategory);
  const [subcategory, setSubcategory] = useState(startSubcategory);

  useEffect(() => {
    onFilterChange?.({
      category: category === 'all' ? '' : category,
      subcategory: subcategory === 'all' ? '' : subcategory,
    });
  }, [category, subcategory, onFilterChange]);
  const [query, setQuery] = useState(initialQuery);
  const [facets, setFacets] = useState(null);
  const [facetsError, setFacetsError] = useState(false);
  const [facetsRetry, setFacetsRetry] = useState(0);
  const [openCategory, setOpenCategory] = useState(startSubcategory === 'all' ? 'all' : startCategory);
  const [brandFilter, setBrandFilter] = useState(() => initialBrand || 'all');
  const [weatherFilter, setWeatherFilter] = useState(initialWeather === 'Winter' ? 'Winter' : 'all');
  const [collection, setCollection] = useState(() => ['trending', 'hot-deals'].includes(initialCollection) ? initialCollection : 'all');

  useEffect(() => {
    const controller = new AbortController();
    api('/products/facets', { signal: controller.signal })
      .then((data) => { if (!controller.signal.aborted) setFacets(data); })
      .catch(() => { if (!controller.signal.aborted) setFacetsError(true); });
    return () => controller.abort();
  }, [facetsRetry]);

  useEffect(() => setQuery(initialQuery), [initialQuery]);

  const brands = facets?.brand || [];
  const weatherOptions = facets?.weather || [];
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ category, subcategory, brand: brandFilter, weather: weatherFilter, collection })) {
    if (value !== 'all') params.set(key, value);
  }
  if (query.trim()) params.set('q', catalogueSearch(query));
  const filters = params.toString();

  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilterCount = [subcategory !== 'all' || category !== 'all', brandFilter !== 'all', weatherFilter !== 'all', collection !== 'all']
    .filter(Boolean).length;

  const reset = () => { setCategory('all'); setSubcategory('all'); setBrandFilter('all'); setWeatherFilter('all'); setCollection('all'); setQuery(''); setOpenCategory(null); };
  const toggleCategory = (id) => {
    setOpenCategory((current) => current === id ? null : id);
    if (id !== category) setSubcategory('all');
    setCategory(id);
  };
  const categoryItems = CATEGORIES.map((cat) => ({ id: cat.id, name: cat.name }));
  const merchandisingItems = [
    { id: 'trending', name: 'Trending' },
    { id: 'hot-deals', name: 'Hot deals' },
  ];

  return (
    <main className="catalogue-page" id="catalogue-page">
      <h1 className="catalogue-index-heading">{t("Wholesale Clothing Catalogue")}</h1>
      <div className="catalogue-page-layout">
        <aside className={`catalogue-sidebar${filtersOpen ? ' is-open' : ''}`} aria-label={t("Catalogue categories")}>
          <div className="catalogue-sidebar-title">
            <span className="catalogue-sidebar-label">{t("Browse by category")}</span>
            {/* Phones: filters start folded so the products are on the first screen. */}
            <button
              type="button"
              className="catalogue-filters-toggle"
              aria-expanded={filtersOpen}
              aria-controls="catalogue-filter-list"
              onClick={() => setFiltersOpen((open) => !open)}
            >
              <span>{t("Filters")}{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
              <i className="catalogue-chevron" aria-hidden="true" />
            </button>
            <button onClick={reset}>{t("Clear")}</button>
          </div>
          {facetsError && (
            <button type="button" onClick={() => { setFacetsError(false); setFacetsRetry((value) => value + 1); }}>
              {t("Retry loading filters")}
            </button>
          )}
          <div id="catalogue-filter-list" className="catalogue-accordion-list" data-lenis-prevent onClick={(event) => {
            if (event.target.closest('button')) trackEvent('filter_change');
            // Picking a final option folds the phone filter panel so the results show.
            if (event.target.closest('.catalogue-accordion-body button')) setFiltersOpen(false);
          }}>
            {categoryItems.map((item) => {
              const isOpen = openCategory === item.id;
              const itemSubcategories = facets?.subcategories?.[item.id] || [];
              return <div className={`catalogue-accordion ${isOpen ? 'is-open' : ''}`} key={item.id}>
                <button className={`catalogue-accordion-trigger ${category === item.id ? 'is-selected' : ''}`} onClick={() => toggleCategory(item.id)} aria-expanded={isOpen}><span>{t(item.name)}</span><i className="catalogue-chevron" aria-hidden="true" /></button>
                {isOpen && <div className="catalogue-accordion-body">{itemSubcategories.map((name) => <button key={name} className={category === item.id && subcategory === name ? 'is-selected' : ''} onClick={() => { setCategory(item.id); setSubcategory(name); }}>{catalogueLabel(name, language)}</button>)}</div>}
              </div>;
            })}
            {merchandisingItems.map((item) => {
              const isOpen = openCategory === item.id;
              return <div className={`catalogue-accordion ${isOpen ? 'is-open' : ''}`} key={item.id}>
                <button className={`catalogue-accordion-trigger ${collection === item.id ? 'is-selected' : ''}`} onClick={() => {
                  setOpenCategory(isOpen ? null : item.id);
                  setCollection(collection === item.id ? 'all' : item.id);
                }} aria-expanded={isOpen}><span>{t(item.name)}</span><i className="catalogue-chevron" aria-hidden="true" /></button>
                {isOpen && <div className="catalogue-accordion-body">{CATEGORIES.map(({ id, name }) => (
                  <button key={id} type="button" className={category === id ? 'is-selected' : ''} onClick={() => {
                    setCategory(category === id ? 'all' : id);
                    setSubcategory('all');
                    setCollection(item.id);
                  }}>{t(name)}</button>
                ))}</div>}
              </div>;
            })}
            <div className={`catalogue-accordion ${openCategory === 'brand' ? 'is-open' : ''}`}>
              <button className={`catalogue-accordion-trigger ${brandFilter !== 'all' ? 'is-selected' : ''}`} onClick={() => setOpenCategory((current) => current === 'brand' ? null : 'brand')} aria-expanded={openCategory === 'brand'}><span>{t("Shop by brand")}</span><i className="catalogue-chevron" aria-hidden="true" /></button>
              {openCategory === 'brand' && <div className="catalogue-accordion-body"><button className={brandFilter === 'all' ? 'is-selected' : ''} onClick={() => setBrandFilter('all')}>{t("All brands")}</button>{brands.map((brand) => <button key={brand} className={brandFilter === brand ? 'is-selected' : ''} onClick={() => setBrandFilter(brand)}>{brand}</button>)}</div>}
            </div>
            <div className={`catalogue-accordion ${openCategory === 'weather' ? 'is-open' : ''}`}>
              <button className={`catalogue-accordion-trigger ${weatherFilter !== 'all' ? 'is-selected' : ''}`} onClick={() => setOpenCategory((current) => current === 'weather' ? null : 'weather')} aria-expanded={openCategory === 'weather'}><span>{t("Shop by weather")}</span><i className="catalogue-chevron" aria-hidden="true" /></button>
              {openCategory === 'weather' && <div className="catalogue-accordion-body"><button className={weatherFilter === 'all' ? 'is-selected' : ''} onClick={() => setWeatherFilter('all')}>{t("All weather")}</button>{weatherOptions.map((weather) => <button key={weather} className={weatherFilter === weather ? 'is-selected' : ''} onClick={() => setWeatherFilter(weather)}>{t(weather)}</button>)}</div>}
            </div>
          </div>
        </aside>
        <CatalogueResults key={filters} filters={filters} reset={reset} />
      </div>
    </main>
  );
}
