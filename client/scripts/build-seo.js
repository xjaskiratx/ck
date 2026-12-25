import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement as h, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadEnv } from 'vite';
import WholesalePage, { WholesaleLinks } from '../src/components/WholesalePage.js';
import AboutPage from '../src/components/AboutPage.js';
import PrivacyPolicyPage from '../src/components/PrivacyPolicyPage.js';
import {
  aboutPageSchema, answeredFaqs, breadcrumbSchema, business, businessSchema, cataloguePage, faqSchema, homeDescription,
  homeHeading, homeHeadingStruck, homePage, siteOrigin, websiteSchema, wholesalePages, WHOLESALE_PATHS,
} from '../src/data/seoPages.js';

// App.jsx routes landing pages by WHOLESALE_PATHS (siteConfig.js) before it loads seoPages.js, so a page
// missing from that list would never show. Stop the build instead of shipping that.
const landingPaths = Object.keys(wholesalePages);
if (landingPaths.length !== WHOLESALE_PATHS.size || landingPaths.some((path) => !WHOLESALE_PATHS.has(path))) {
  throw new Error(`WHOLESALE_PATHS in src/data/siteConfig.js must list exactly: ${landingPaths.join(', ')}`);
}

const root = fileURLToPath(new URL('..', import.meta.url));
const output = join(root, 'dist');
const origin = new URL(loadEnv('production', root, 'VITE_').VITE_SITE_URL || siteOrigin).origin.replace(/^http:\/\//i, 'https://');
const template = await readFile(join(output, 'index.html'), 'utf8');
const sitemap = [];
const today = new Date().toISOString().slice(0, 10);

const absolute = (path) => new URL(path, origin).href;
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const structuredData = (value) => `<script type="application/ld+json" data-storefront-schema>${JSON.stringify(value).replaceAll('<', '\\u003c')}</script>`;

async function writePage(path, page, { body, schemas = [], noindex = false, standalone = false, priority = '0.8' } = {}) {
  const url = absolute(path);
  const image = absolute(page.image || '/og-image.jpg');
  const tags = [
    `<link rel="canonical" href="${escape(url)}">`,
    ...Object.entries({
      description: page.description,
      ...(page.keywords ? { keywords: page.keywords } : {}),
      robots: noindex ? 'noindex, nofollow' : 'index, follow',
      'twitter:card': 'summary_large_image',
      'twitter:title': page.title,
      'twitter:description': page.description,
      'twitter:image': image,
    }).map(([key, value]) => `<meta name="${key}" content="${escape(value)}">`),
    ...Object.entries({
      title: page.title,
      description: page.description,
      image,
      'image:width': '1200',
      'image:height': '630',
      url,
      type: page.type || 'website',
      site_name: business.name,
    }).map(([key, value]) => `<meta property="og:${key}" content="${escape(value)}">`),
    ...schemas.filter(Boolean).map(structuredData),
  ];
  const source = path === '/' ? template : template.replace(/\s*<link rel="preload" as="image" href="\/hero-retailer-family[^"]*"[^>]*>/g, '');
  const html = source
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(page.title)}</title>`)
    .replace('</head>', () => tags.join('\n    ') + '\n  </head>')
    .replace('<div id="root"></div>', () => `<div id="root">${body ? renderToStaticMarkup(body) : ''}</div>`);
  const file = join(output, path === '/' ? 'index.html' : path.slice(1) + '.html');
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, standalone ? html.replace(/<script type="module"[^>]*><\/script>/g, '') : html);
  if (!noindex) sitemap.push({ url, priority });
}

// The homepage header and hero as plain HTML, so phones see them as soon as the CSS arrives instead of
// after the JavaScript runs (that wait was ~3.6 s of the 4.3 s mobile LCP). React replaces this on load.
// Mirrors src/components/HeroSection.jsx and BrandLogo.jsx; keep the markup and classes in step.
const homeShell = `
<header class="header" id="header"><div class="header-backdrop" aria-hidden="true"></div>
<a href="/" class="logo" aria-label="Chaman Knit – Don't just buy, buy right!"><div class="logo-lockup"><img src="/chaman_knit_diamond_logo.webp" alt="Chaman Knit Logo" class="logo-mark-img" width="70" height="70" fetchpriority="high"><div class="logo-text-group"><span class="logo-brand-name">CHAMAN KNIT</span><span class="logo-subtext">Don't just buy, buy right!</span></div></div></a></header>
<section class="hero-section" id="hero" aria-label="Wholesale winter wear for retailers">
<div class="hero-bg-wrapper"><picture><source media="(max-width: 600px)" srcset="/hero-retailer-family-mobile.webp"><img class="hero-bg-img" src="/hero-retailer-family-1600.webp" srcset="/hero-retailer-family.webp 1200w, /hero-retailer-family-1600.webp 1600w" sizes="100vw" width="1600" height="955" alt="A family looking at the online catalogue on a tablet" fetchpriority="high" decoding="async"></picture><div class="hero-overlay-gradient" aria-hidden="true"></div></div>
<div class="hero-inner"><div class="hero-content">
<p class="hero-pill"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/></svg><span>For shop owners who buy stock for their store</span></p>
<h1 class="hero-title"><s class="hero-title-line hero-title-struck"><span class="hero-strike-text">${escape(homeHeadingStruck)}</span></s> <span class="hero-title-line">${escape(homeHeading[0])}</span> <span class="hero-title-line hero-title-highlight">${escape(homeHeading[1])}</span></h1>
<p class="hero-subtitle">${escape(homeDescription)}</p>
<div class="hero-cta-group"><a class="hero-btn-primary" href="/catalogue"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3h3l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.1L21 7H6.4"/></svg><span>Shop online now</span></a><a class="hero-btn-secondary" href="/#location"><span>Plan your Ludhiana visit</span></a></div>
</div></div></section>`;

await writePage('/', homePage, {
  body: h(Fragment, null,
    h('div', { className: 'static-home-shell', dangerouslySetInnerHTML: { __html: homeShell } }),
    h('main', { className: 'wholesale-page' },
      h('a', { href: '/catalogue' }, 'Browse the wholesale catalogue'),
      h(WholesaleLinks),
    ),
  ),
  schemas: [businessSchema(origin), websiteSchema(origin), faqSchema()],
  priority: '1.0',
});
await writePage('/catalogue', cataloguePage, {
  body: h('main', { className: 'wholesale-page' },
    h('h1', null, 'Wholesale Clothing Catalogue'),
    h('p', null, cataloguePage.description),
    h(WholesaleLinks),
  ),
  schemas: [breadcrumbSchema('/catalogue', { link: 'Catalogue' }, origin)],
  priority: '0.9',
});

for (const [path, page] of Object.entries(wholesalePages)) {
  const isAbout = path === '/about-chaman-knit';
  const isPrivacy = path === '/privacy-policy';
  await writePage(path, page, {
    body: isAbout ? h(AboutPage, { page }) : isPrivacy ? h(PrivacyPolicyPage, { page }) : h(WholesalePage, { page }),
    schemas: [
      breadcrumbSchema(path, page, origin),
      ...(isAbout ? [aboutPageSchema(origin), businessSchema(origin)] : page.contact ? [businessSchema(origin)] : []),
    ],
    priority: isAbout ? '0.9' : '0.8',
  });
}

for (const [path, title] of [
  ['/staff/sign-in', 'Sign in'],
  ['/admin/sign-in', 'Sign in'],
  ['/staff/inquiries', 'Staff Inquiry Queue'],
  ['/staff/reports', 'Staff Reports'],
  ['/staff/reports/traffic-attribution', 'Traffic Attribution'],
  ['/staff/reports/session-analytics', 'Session Analytics'],
  ['/staff/reports/buyer-demographics', 'Buyer Demographics'],
  ['/staff/reports/buyer-leads', 'Buyer Leads'],
  ['/manage/catalogue', 'Manage Catalogue'],
  ['/thank-you', 'Thank You'],
]) {
  await writePage(path, { title: title + ' | Chaman Knit', description: title }, { noindex: true });
}
await writePage('/404', { title: 'Page unavailable | Chaman Knit', description: 'This page could not be found.' }, {
  body: h('main', { className: 'wholesale-page' },
    h('h1', null, 'This page could not be found'),
    h('a', { href: '/catalogue' }, 'Browse the wholesale catalogue'),
  ),
  noindex: true,
  standalone: true,
});

await writeFile(join(output, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  sitemap.map(({ url, priority }) => `  <url><loc>${escape(url)}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>${priority}</priority></url>`).join('\n') +
  '\n</urlset>\n');
await writeFile(join(output, 'robots.txt'), [
  'User-agent: *',
  'Allow: /',
  'Disallow: /api/',
  'Disallow: /staff/',
  'Disallow: /manage/',
  'Disallow: /admin/',
  `Sitemap: ${origin}/sitemap.xml`,
  '',
].join('\n'));
await writeFile(join(output, 'llms.txt'), [
  `# ${business.name}`,
  '',
  `> ${homeDescription}`,
  '',
  `- Location: ${business.street}, ${business.city}, ${business.region} - ${business.postalCode}, India`,
  `- Phone / WhatsApp: ${business.displayPhone}`,
  '- Minimum wholesale order value: ₹75,000',
  '- Hours: Monday–Saturday 9:00 AM – 8:00 PM, Sunday 7:00 AM – 2:00 PM',
  '',
  '## Public Pages',
  `- [Home](${origin}/): ${homePage.description}`,
  `- [Wholesale Catalogue](${origin}/catalogue): ${cataloguePage.description}`,
  ...Object.entries(wholesalePages).map(([path, page]) => `- [${page.heading}](${origin}${path}): ${page.description}`),
  '',
  '## Frequently Asked Questions',
  ...answeredFaqs.map(([q, a]) => `- **${q}** ${a}`),
  '',
  `## Sitemap`,
  `- ${origin}/sitemap.xml`,
  '',
].join('\n'));
await rm(join(output, 'keywords'), { recursive: true, force: true });
console.log(`Generated crawlable HTML, llms.txt, robots.txt and sitemap for ${sitemap.length} public pages.`);
