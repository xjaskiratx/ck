import { useEffect } from 'react';
import { cataloguePage, homePage, siteOrigin } from '../data/siteConfig.js';

export function usePageMetadata({ product, catalogue = false, locked = false, pending = false, missing = false, page, isAbout = false }) {
  useEffect(() => {
    if (pending) return;
    const metadata = product ? productMetadata(product) : page || (catalogue || locked ? cataloguePage : homePage);
    const path = product?.url || (page || locked ? window.location.pathname.replace(/\/$/, '') : catalogue ? '/catalogue' : '/');
    const canonical = new URL(path, siteOrigin).href;
    const image = new URL(metadata.image || '/og-image.jpg', siteOrigin).href;
    const robots = missing ? 'noindex, nofollow' : 'index, follow';
    document.title = missing ? 'Product unavailable | Chaman Knit' : metadata.title;

    async function sync() {
      const seo = await import('../data/seoPages.js');
      if (!active) return;
      const metadata = product ? seo.productMetadata(product) : page || (catalogue || locked ? cataloguePage : homePage);
      const path = product?.url || (page || locked ? window.location.pathname.replace(/\/$/, '') : catalogue ? '/catalogue' : '/');
      const canonical = new URL(path, siteOrigin).href;
      const image = new URL(metadata.image || '/og-image.jpg', siteOrigin).href;
      const robots = missing ? 'noindex, nofollow' : 'index, follow';
      document.title = missing ? 'Product unavailable | Chaman Knit Wear' : metadata.title;

      function update(selector, tagName, attributes) {
        let tag = document.head.querySelector(selector);
        if (!tag) {
          tag = document.createElement(tagName);
          document.head.append(tag);
        }
        Object.entries(attributes).forEach(([name, value]) => tag.setAttribute(name, value));
      }

      update('link[rel="canonical"]', 'link', { rel: 'canonical', href: canonical });
      for (const [name, value] of Object.entries({
        description: metadata.description,
        ...(metadata.keywords ? { keywords: metadata.keywords } : {}),
        robots,
        'twitter:card': 'summary_large_image',
        'twitter:title': metadata.title,
        'twitter:description': metadata.description,
        'twitter:image': image,
      })) {
        update(`meta[name="${name}"]`, 'meta', { name, content: value });
      }
      for (const [key, value] of Object.entries({
        title: metadata.title,
        description: metadata.description,
        image,
        'image:width': '1200',
        'image:height': '630',
        url: canonical,
        type: metadata.type || 'website',
      })) {
        update(`meta[property="og:${key}"]`, 'meta', { property: 'og:' + key, content: value });
      }
      const schemas = product?.url
        ? [seo.productSchema(product)]
        : missing || locked
          ? []
          : page
            ? [seo.breadcrumbSchema(path, page), ...(isAbout ? [seo.aboutPageSchema(), seo.businessSchema()] : page.contact ? [seo.businessSchema()] : [])]
            : catalogue
              ? [seo.breadcrumbSchema('/catalogue', { link: 'Catalogue' })]
              : [seo.businessSchema(), seo.websiteSchema(), seo.faqSchema()];

      document.head.querySelectorAll('script[data-storefront-schema]').forEach((el) => el.remove());
      for (const schema of schemas) {
        const tag = document.createElement('script');
        tag.type = 'application/ld+json';
        tag.dataset.storefrontSchema = '';
        tag.textContent = JSON.stringify(schema);
        document.head.append(tag);
      }
    }

    sync().catch(() => {});
    return () => { active = false; };
  }, [catalogue, isAbout, locked, missing, page, pending, product]);
}
