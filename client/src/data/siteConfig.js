export const siteOrigin = new URL(import.meta.env?.VITE_SITE_URL || 'https://ck-final-demo.vercel.app').origin;

export const business = {
  name: 'Chaman Knit Wear',
  phone: '+919877995203',
  displayPhone: '+91 98779 95203',
  street: 'Near Daresi Ground, Police Station Division No. 4, Purana Bazar',
  city: 'Ludhiana',
  region: 'Punjab',
  whatsapp: 'https://wa.me/919877995203?text=Please%20send%20the%20Chaman%20Knit%20wholesale%20catalogue.',
  directions: 'https://www.google.com/maps/dir/?api=1&destination=Chaman+Knit,+Near+Daresi+Ground,+Police+Station+Division+No.+4,+Purana+Bazar,+Ludhiana,+Punjab',
};

export const homeHeading = ['Wholesale Knitwear', 'Made in Ludhiana'];
export const homeDescription = 'Chaman Knit Wear manufactures and supplies wholesale knitwear and winter wear for men, women and kids. Based in Ludhiana since 1985, we serve retailers and distributors across India.';

export const homePage = {
  title: 'Chaman Knit Ludhiana – Knitwear Wholesale & Manufacturer',
  description: 'Chaman Knit Wear: knitwear manufacturer Ludhiana for men, women & kids. Get the wholesale catalogue on WhatsApp. Bulk orders across India.',
  keywords: 'chaman knit, chaman knit ludhiana, chaman knit wholesale, knitwear manufacturer ludhiana, hosiery manufacturer ludhiana, chaman knit wholesale catalogue, chaman knit wholesale price, chamanknit.in',
  image: '/og-image.jpg',
};

export const cataloguePage = {
  title: 'Wholesale Clothing Catalogue | Chaman Knit Wear',
  description: 'Browse wholesale sweaters, cardigans, hoodies, thermals and more for men, women and children from Chaman Knit Wear in Ludhiana.',
  keywords: 'wholesale clothing catalogue, chaman knit catalogue, chaman knit wholesale catalogue, readymade garments wholesale ludhiana, bulk order garments',
  image: '/og-image.jpg',
};

export const WHOLESALE_PATHS = new Set([
  '/mens-knitwear-wholesale-ludhiana',
  '/womens-knitwear-wholesale-ludhiana',
  '/kids-knitwear-wholesale-ludhiana',
  '/wholesale-knitwear-ludhiana',
  '/about-chaman-knit',
  '/contact-chaman-knit',
]);
