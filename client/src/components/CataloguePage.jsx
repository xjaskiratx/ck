import React, { useEffect, useMemo, useState } from 'react';
import { CATEGORIES, getFullProducts } from '../data/products';
import ProductCard from './ProductCard';

const PAGE_SIZE = 24;

function getSubcategory(product) {
  if (product.categoryName || product.rawCategory) return product.categoryName || product.rawCategory;
  const title = String(product.title || '');
  const brand = String(product.brand || '');
  const withoutBrand = brand && title.toLowerCase().startsWith(brand.toLowerCase()) ? title.slice(brand.length).trim() : title;
  return withoutBrand.replace(/\s*\(Art\..*$/i, '').trim();
}

export default function CataloguePage({ initialQuery = '' }) {
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState('all');
  const [subcategory, setSubcategory] = useState('all');
  const [query, setQuery] = useState(initialQuery);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [openCategory, setOpenCategory] = useState('all');
  const [brandFilter, setBrandFilter] = useState('all');
  const [weatherFilter, setWeatherFilter] = useState('all');

  useEffect(() => {
    let mounted = true;
    getFullProducts().then((data) => { if (mounted) { setProducts(Array.isArray(data) ? data : []); setLoading(false); } }).catch(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, []);

  useEffect(() => setQuery(initialQuery), [initialQuery]);

  const subcategories = useMemo(() => {
    const source = category === 'all' ? products : products.filter((p) => p.category === category);
    return Array.from(new Set(source.map(getSubcategory).filter(Boolean))).sort();
  }, [products, category]);
  const brands = useMemo(() => Array.from(new Set(products.map((p) => p.brand).filter(Boolean))).sort(), [products]);
  const weatherOptions = useMemo(() => Array.from(new Set(products.map((p) => p.weather || p.season).filter(Boolean))).sort(), [products]);

  const filteredProducts = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const next = products.filter((p) => {
      const searchable = [p.title, p.brand, p.artNo, p.categoryName, p.rawCategory, p.desc].filter(Boolean).join(' ').toLowerCase();
      const weather = p.weather || p.season || '';
      return (category === 'all' || p.category === category) && (subcategory === 'all' || getSubcategory(p) === subcategory) && (brandFilter === 'all' || p.brand === brandFilter) && (weatherFilter === 'all' || weather === weatherFilter) && (!needle || searchable.includes(needle));
    });
    return next;
  }, [products, category, subcategory, brandFilter, weatherFilter, query]);

  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [category, subcategory, query]);
  useEffect(() => { setSubcategory('all'); }, [category]);

  const reset = () => { setCategory('all'); setSubcategory('all'); setBrandFilter('all'); setWeatherFilter('all'); setQuery(''); setOpenCategory(null); };
  const toggleCategory = (id) => {
    setOpenCategory((current) => current === id ? null : id);
    setCategory(id);
  };
  const categoryItems = CATEGORIES.map((cat) => ({ id: cat.id, name: cat.name }));
  const merchandisingItems = [
    { id: 'trending', name: 'Trending', items: ['New arrivals', 'Best sellers'] },
    { id: 'hot-deals', name: 'Hot deals', items: ['Clearance picks', 'Value styles'] },
  ];

  return (
    <main className="catalogue-page" id="catalogue-page">
      <div className="catalogue-page-layout">
        <aside className="catalogue-sidebar" aria-label="Catalogue categories">
          <div className="catalogue-sidebar-title"><span>Browse by category</span><button onClick={reset}>Clear</button></div>
          <div className="catalogue-accordion-list">
            {categoryItems.map((item) => {
              const isOpen = openCategory === item.id;
              const itemSubcategories = item.id === category ? subcategories : Array.from(new Set(products.filter((p) => p.category === item.id).map(getSubcategory).filter(Boolean))).sort();
              return <div className={`catalogue-accordion ${isOpen ? 'is-open' : ''}`} key={item.id}>
                <button className={`catalogue-accordion-trigger ${category === item.id ? 'is-selected' : ''}`} onClick={() => toggleCategory(item.id)} aria-expanded={isOpen}><span>{item.name}</span><i className="catalogue-chevron" aria-hidden="true" /></button>
                {isOpen && <div className="catalogue-accordion-body">{itemSubcategories.map((name) => <button key={name} className={category === item.id && subcategory === name ? 'is-selected' : ''} onClick={() => { setCategory(item.id); setSubcategory(name); }}>{name}</button>)}</div>}
              </div>;
            })}
            {merchandisingItems.map((item) => {
              const isOpen = openCategory === item.id;
              return <div className={`catalogue-accordion ${isOpen ? 'is-open' : ''}`} key={item.id}>
                <button className="catalogue-accordion-trigger" onClick={() => setOpenCategory((current) => current === item.id ? null : item.id)} aria-expanded={isOpen}><span>{item.name}</span><i className="catalogue-chevron" aria-hidden="true" /></button>
                {isOpen && <div className="catalogue-accordion-body">{item.items.map((name) => <button key={name} type="button">{name}</button>)}</div>}
              </div>;
            })}
            <div className={`catalogue-accordion ${openCategory === 'brand' ? 'is-open' : ''}`}>
              <button className={`catalogue-accordion-trigger ${brandFilter !== 'all' ? 'is-selected' : ''}`} onClick={() => setOpenCategory((current) => current === 'brand' ? null : 'brand')} aria-expanded={openCategory === 'brand'}><span>Shop by brand</span><i className="catalogue-chevron" aria-hidden="true" /></button>
              {openCategory === 'brand' && <div className="catalogue-accordion-body"><button className={brandFilter === 'all' ? 'is-selected' : ''} onClick={() => setBrandFilter('all')}>All brands</button>{brands.map((brand) => <button key={brand} className={brandFilter === brand ? 'is-selected' : ''} onClick={() => setBrandFilter(brand)}>{brand}</button>)}</div>}
            </div>
            <div className={`catalogue-accordion ${openCategory === 'weather' ? 'is-open' : ''}`}>
              <button className={`catalogue-accordion-trigger ${weatherFilter !== 'all' ? 'is-selected' : ''}`} onClick={() => setOpenCategory((current) => current === 'weather' ? null : 'weather')} aria-expanded={openCategory === 'weather'}><span>Shop by weather</span><i className="catalogue-chevron" aria-hidden="true" /></button>
              {openCategory === 'weather' && <div className="catalogue-accordion-body"><button className={weatherFilter === 'all' ? 'is-selected' : ''} onClick={() => setWeatherFilter('all')}>All weather</button>{weatherOptions.map((weather) => <button key={weather} className={weatherFilter === weather ? 'is-selected' : ''} onClick={() => setWeatherFilter(weather)}>{weather}</button>)}</div>}
            </div>
          </div>
        </aside>
        <section className="catalogue-page-results" aria-label="Catalogue products">
          {loading ? <div className="catalogue-loading"><span /><span /><span /><span /></div> : filteredProducts.length === 0 ? <div className="catalogue-empty"><h2>No styles found</h2><p>Try another search or category.</p><button onClick={reset}>Clear filters</button></div> : <div className="catalogue-product-grid">{filteredProducts.slice(0, visibleCount).map((product) => <ProductCard key={product.id} product={product} isCategoryCard />)}</div>}
          {!loading && visibleCount < filteredProducts.length && <button className="catalogue-load-more" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>Load more styles <span>{filteredProducts.length - visibleCount} remaining</span></button>}
        </section>
      </div>
    </main>
  );
}
