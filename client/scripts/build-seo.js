import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadEnv } from 'vite';
import WholesalePage, { WholesaleLinks } from '../src/components/WholesalePage.js';
import AboutPage from '../src/components/AboutPage.js';
import {
  aboutPageSchema, breadcrumbSchema, business, businessSchema, cataloguePage, faqSchema, homeDescription,
  homeHeading, homePage, siteOrigin, websiteSchema, wholesaleFaqs, wholesalePages,
} from '../src/data/seoPages.js';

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
      site_name: 'Chaman Knit Wear',
    }).map(([key, value]) => `<meta property="og:${key}" content="${escape(value)}">`),
    ...schemas.filter(Boolean).map(structuredData),
  ];
  const source = path === '/' ? template : template.replace(/\s*<link rel="preload" as="image" href="\/alt_hero\.webp"[^>]*>/, '');
  const html = source
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(page.title)}</title>`)
    .replace('</head>', () => tags.join('\n    ') + '\n  </head>')
    .replace('<div id="root"></div>', () => `<div id="root">${body ? renderToStaticMarkup(body) : ''}</div>`);
  const file = join(output, path === '/' ? 'index.html' : path.slice(1) + '.html');
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, standalone ? html.replace(/<script type="module"[^>]*><\/script>/g, '') : html);
  if (!noindex) sitemap.push({ url, priority });
}

await writePage('/', homePage, {
  body: h('main', { className: 'wholesale-page' },
    h('h1', null, homeHeading.join(' ')),
    h('p', null, homeDescription),
    h('a', { href: '/catalogue' }, 'Browse the wholesale catalogue'),
    h(WholesaleLinks),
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
  await writePage(path, page, {
    body: isAbout ? h(AboutPage, { page }) : h(WholesalePage, { page }),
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
  ['/manage/catalogue', 'Manage Catalogue'],
]) {
  await writePage(path, { title: title + ' | Chaman Knit Wear', description: title }, { noindex: true });
}
await writePage('/404', { title: 'Page unavailable | Chaman Knit Wear', description: 'This page could not be found.' }, {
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
  `- Location: ${business.street}, ${business.city}, ${business.region}, India`,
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
  ...wholesaleFaqs.map(([q, a]) => `- **${q}** ${a}`),
  '',
  `## Sitemap`,
  `- ${origin}/sitemap.xml`,
  '',
].join('\n'));
await rm(join(output, 'keywords'), { recursive: true, force: true });
console.log(`Generated crawlable HTML, llms.txt, robots.txt and sitemap for ${sitemap.length} public pages.`);
