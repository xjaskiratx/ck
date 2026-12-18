// Small site facts used on every page. Kept apart from seoPages.js (the long landing-page copy) so the
// main bundle does not have to load that copy. seoPages.js re-exports everything here.
export const siteOrigin = new URL(import.meta.env?.VITE_SITE_URL || 'https://chamanknit.com').origin;

export const business = {
  name: 'Chaman Knit',
  phone: '+919877995203',
  displayPhone: '+91 98779 95203',
  email: 'info@chamanknit.com',
  // Full postal address as Chaman Knit writes it (18-Dec-2026), shown on the location section, contact and
  // privacy pages.
  // Non-breaking spaces (\u00a0) and a word joiner after the hyphen (\u2060) keep "B III 316" and "Punjab - 141008" on one line on phones.
  postalAddress: 'B\u00a0III\u00a0316, Near Daresi Ground, Purana Bazar, Ludhiana, Punjab\u00a0-\u2060\u00a0141008',
  street: 'B III 316, Near Daresi Ground, Purana Bazar',
  postalCode: '141008',
  city: 'Ludhiana',
  region: 'Punjab',
  whatsapp: 'https://wa.me/919877995203?text=Please%20send%20the%20Chaman%20Knit%20wholesale%20catalogue.',
  // The map pin and directions keep the old search text so Google Maps finds the same place.
  directions: 'https://www.google.com/maps/dir/?api=1&destination=Chaman+Knit,+Near+Daresi+Ground,+Police+Station+Division+No.+4,+Purana+Bazar,+Ludhiana,+Punjab',
};

// Struck-through first headline line. "5 days. 6 markets." is an example until Chaman Knit confirms the real numbers.
export const homeHeadingStruck = '5 days. 6 markets. Away from home.';
export const homeHeading = ['Stop running markets,', 'Start running your showroom.'];
export const homeDescription = '500+ brands for men, women and kids, all under one roof. Better prices, quality you can trust, and a team that’s always there for you. Visit us in Ludhiana or order online. Either way, you save time, effort and money while staying close to your business and your family.';

export const homePage = {
  title: 'Chaman Knit – Wholesale Winter Wear for Retailers, Ludhiana',
  description: 'Chaman Knit, Ludhiana: wholesale winter wear for men, women and kids from 500+ brands. Visit our showroom or order online. Supplying retailers in 26 states.',
  keywords: 'chaman knit, chaman knit ludhiana, chaman knit wholesale, winter wear wholesale ludhiana, wholesale winter wear for retailers, woolen clothes wholesale ludhiana, chaman knit wholesale catalogue, chaman knit wholesale price, chamanknit.in',
  image: '/og-image.jpg',
};

export const cataloguePage = {
  title: 'Wholesale Clothing Catalogue | Chaman Knit',
  description: 'Browse wholesale sweaters, cardigans, hoodies, thermals and more for men, women and children from Chaman Knit in Ludhiana.',
  keywords: 'wholesale clothing catalogue, chaman knit catalogue, chaman knit wholesale catalogue, readymade garments wholesale ludhiana, bulk order garments',
  image: '/og-image.jpg',
};

// The landing pages in seoPages.js (wholesalePages keys). App.jsx uses this list to know a path is a
// landing page before it loads seoPages.js. scripts/build-seo.js stops the build if the two lists differ.
export const WHOLESALE_PATHS = new Set([
  '/mens-knitwear-wholesale-ludhiana',
  '/womens-knitwear-wholesale-ludhiana',
  '/kids-knitwear-wholesale-ludhiana',
  '/winter-wear-wholesale-ludhiana',
  '/about-chaman-knit',
  '/wholesale-knitwear-ludhiana',
  '/contact',
  '/privacy-policy',
]);
