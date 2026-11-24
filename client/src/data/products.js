import productsData from './products.json';
import catalogueCategories from './catalogueCategories.json';

export const CATEGORIES = [
  { id: 'men', name: 'MEN', count: 5 },
  { id: 'women', name: 'WOMEN', count: 15 },
  { id: 'kids', name: 'KIDS', count: 27 }
];

// Catalogue categories (1 representative product from each requested category)
export const CATALOGUE_PRODUCTS = catalogueCategories;

// All products available for global search, cart, and fallback lookups
export const PRODUCTS = productsData;
export const ALL_PRODUCTS = productsData;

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
