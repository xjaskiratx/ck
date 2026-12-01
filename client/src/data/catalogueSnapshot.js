import products from './products.json';
import { homepageIds, hotDeals, trendingIds } from '../../../server/data/merchandising.js';
import { findProductByIdentifier } from '../utils/productUrl.js';

const compare = (a, b) => (a < b ? -1 : Number(a > b));
const collectionIds = new Map([
  ['homepage', homepageIds], ['trending', trendingIds], ['hot-deals', hotDeals.map(([id]) => id)],
]);
const comparisonPrices = new Map(hotDeals);
const items = products.map((product) => {
  const cutoutPrice = comparisonPrices.get(Number(product.productId));
  return cutoutPrice === undefined ? product : { ...product, cutoutPrice };
}).sort((a, b) => compare(a.id, b.id));
const byId = new Map(items.map((item) => [item.id, item]));
const facetFields = ['category', 'brand', 'season', 'categoryName'];
const searchFields = [...facetFields, 'title', 'artNo', 'desc', 'rawCategory', 'comp', 'gauge', 'fabric'];
const distinct = (values) => [...new Set(values.filter(Boolean))].sort();
const weather = (item) => item.weather ?? item.season ?? '';
const subcategory = ({ categoryName, rawCategory, title = '', brand = '' }) => {
  const label = title.toLowerCase().startsWith(brand.toLowerCase()) ? title.slice(brand.length) : title;
  return categoryName ?? rawCategory ?? label.replace(/\s*\(Art\..*$/i, '').trim();
};

function catalogueFacets() {
  const facets = Object.fromEntries(facetFields.map((field) => [field, distinct(items.map((item) => item[field]))]));
  return {
    ...facets,
    subcategories: Object.fromEntries(facets.category.map((category) => [category,
      distinct(items.filter((item) => item.category === category).map(subcategory)),
    ])),
    weather: distinct(items.map(weather)),
  };
}

function catalogueError(status, message) {
  return Object.assign(new Error(message), { status });
}

export function readCatalogueSnapshot(path, withHeaders) {
  const url = new URL(path, 'https://catalogue.invalid');
  const params = url.searchParams;
  const endpoint = url.pathname.slice('/products'.length).replace(/^\//, '');
  const query = (params.get('q') || '').trim().toLowerCase();
  const matches = (value) => String(value ?? '').toLowerCase().includes(query);
  const matchesSearch = (item) => searchFields.some((field) => matches(item[field]));
  const headers = new Headers();
  let data;

  switch (endpoint) {
    case '': {
      const collection = params.get('collection');
      const ids = collectionIds.get(collection);
      if (collection !== null && !ids) throw catalogueError(400, 'Unknown catalogue collection.');
      const source = ids ? ids.map((id) => byId.get(`ck-${id}`)).filter(Boolean) : items;
      const filtered = source.filter((item) =>
        facetFields.every((field) => !params.has(field) || item[field] === params.get(field).trim()) &&
        (!params.has('subcategory') || subcategory(item) === params.get('subcategory').trim()) &&
        (!params.has('weather') || weather(item) === params.get('weather').trim()) && matchesSearch(item));
      const limit = Number(params.get('limit') ?? 24);
      const page = Number(params.get('page') ?? 1);
      if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(page) || page < 1 || page > 10000) {
        throw catalogueError(400, 'Invalid page or limit.');
      }
      data = filtered.slice((page - 1) * limit, page * limit);
      headers.set('X-Total-Count', filtered.length);
      headers.set('X-Page', page);
      headers.set('X-Page-Size', limit);
      break;
    }
    case 'facets':
      data = catalogueFacets();
      break;
    case 'suggestions':
      data = { products: items.filter(matchesSearch).slice(0, 6), brands: distinct(items.map(({ brand }) => brand).filter(matches)).slice(0, 4) };
      break;
    default: {
      const identifier = endpoint === 'resolve' ? params.get('path') : decodeURIComponent(endpoint);
      data = findProductByIdentifier(items, identifier);
      if (!data) throw catalogueError(404, 'Product not found.');
    }
  }

  return withHeaders ? { data, headers } : data;
}
