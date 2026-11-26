import catalogueCategories from './catalogueCategories.json';

export const CATEGORIES = [
  { id: 'men', name: 'Men', count: 5 },
  { id: 'women', name: 'Women', count: 15 },
  { id: 'kids', name: 'Kids', count: 27 }
];

// Catalogue categories (1 representative product from each requested category)
export const CATALOGUE_PRODUCTS = catalogueCategories;

// Async loader for full catalogue products (lazy-loaded on search)
export async function getFullProducts() {
  const mod = await import('./products.json');
  return mod.default || mod;
}

export const BRANDS = [
  'MOST',
  'TEACHER',
  'PORTMOR',
  'MA❤️MA',
  'PINK BERRY',
  'HONEY BABY',
  'AIVA',
  'OSTER',
  'MEOW MEOW',
  'JH CLASSIC',
  'LITTLE HORN',
  'OAK BERRY',
  'HELLO GIRL',
  'MODERN GIRL',
  'DIVANSHI',
  'ZIGMA',
  'PRESTON',
  'WINTLEY',
  'FASHION QUEEN',
  'LIBERTY WOMEN',
  'ELLE',
  'SPOKY',
  'AARKAY',
  'TOP GEAR'
];
