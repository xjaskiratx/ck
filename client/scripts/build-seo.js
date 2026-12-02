import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadEnv } from 'vite';
import WholesalePage, { WholesaleLinks } from '../src/components/WholesalePage.js';
import {
  businessSchema, cataloguePage, homeDescription, homeHeading, homePage, siteOrigin, wholesalePages,
} from '../src/data/seoPages.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const output = join(root, 'dist');
const origin = new URL(loadEnv('production', root, 'VITE_').VITE_SITE_URL || siteOrigin).origin;
const template = await readFile(join(output, 'index.html'), 'utf8');
const sitemap = [];

const absolute = (path) => new URL(path, origin).href;
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const structuredData = (value) => `<script type="application/ld+json" data-storefront-schema>${JSON.stringify(value).replaceAll('<', '\\u003c')}</script>`;

async function writePage(path, page, { body, schema, noindex = false, standalone = false } = {}) {
  const url = absolute(path);
  const image = absolute(page.image || '/alt_hero.jpg');
  const tags = [
    `<link rel="canonical" href="${escape(url)}">`,
    ...Object.entries({
      description: page.description,
      robots: noindex ? 'noindex, follow' : 'index, follow',
      'twitter:card': 'summary_large_image',
    }).map(([key, value]) => `<meta name="${key}" content="${escape(value)}">`),
    ...Object.entries({
      title: page.title, description: page.description, image, url, type: page.type || 'website', site_name: 'Chaman Knit Ware',
    }).map(([key, value]) => `<meta property="og:${key}" content="${escape(value)}">`),
    ...(schema ? [structuredData(schema)] : []),
  ];
  const source = path === '/' ? template : template.replace(/\s*<link rel="preload" as="image" href="\/alt_hero\.jpg"[^>]*>/, '');
  const html = source
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(page.title)}</title>`)
    .replace('</head>', () => tags.join('\n    ') + '\n  </head>')
    .replace('<div id="root"></div>', () => `<div id="root">${body ? renderToStaticMarkup(body) : ''}</div>`);
  const file = join(output, path === '/' ? 'index.html' : path.slice(1) + '.html');
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, standalone ? html.replace(/<script type="module"[^>]*><\/script>/g, '') : html);
  if (!noindex) sitemap.push(url);
}

await writePage('/', homePage, {
  body: h('main', { className: 'wholesale-page' },
    h('h1', null, homeHeading.join(' ')),
    h('p', null, homeDescription),
    h('a', { href: '/catalogue' }, 'Browse the wholesale catalogue'),
    h(WholesaleLinks),
  ),
  schema: businessSchema(origin),
});
await writePage('/catalogue', cataloguePage, {
  body: h('main', { className: 'wholesale-page' },
    h('h1', null, 'Sign in to view the catalogue'),
    h(WholesaleLinks),
  ),
  noindex: true,
});

for (const [path, page] of Object.entries(wholesalePages)) {
  await writePage(path, page, {
    body: h(WholesalePage, { page }),
    schema: page.contact ? businessSchema(origin) : undefined,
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
  await writePage(path, { title: title + ' | Chaman Knit Ware', description: title }, { noindex: true });
}
await writePage('/404', { title: 'Page unavailable | Chaman Knit Ware', description: 'This page could not be found.' }, {
  body: h('main', { className: 'wholesale-page' },
    h('h1', null, 'This page could not be found'),
    h('a', { href: '/catalogue' }, 'Browse the wholesale catalogue'),
  ),
  noindex: true,
  standalone: true,
});

await writeFile(join(output, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  sitemap.map((url) => `  <url><loc>${escape(url)}</loc></url>`).join('\n') + '\n</urlset>\n');
await writeFile(join(output, 'robots.txt'), `User-agent: *\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`);
await rm(join(output, 'keywords'), { recursive: true, force: true });
console.log(`Generated crawlable HTML and a sitemap for ${sitemap.length} public pages.`);
