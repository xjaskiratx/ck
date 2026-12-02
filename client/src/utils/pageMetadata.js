import { useEffect } from 'react';
import { businessSchema, cataloguePage, homePage, productMetadata, productSchema, siteOrigin } from '../data/seoPages.js';

export function usePageMetadata({ product, catalogue = false, locked = false, pending = false, missing = false, page }) {
  useEffect(() => {
    if (pending) return;
    const metadata = product ? productMetadata(product) : page || (catalogue || locked ? cataloguePage : homePage);
    const path = product?.url || (page || locked ? window.location.pathname.replace(/\/$/, '') : catalogue ? '/catalogue' : '/');
    const canonical = new URL(path, siteOrigin).href;
    const image = new URL(metadata.image || '/alt_hero.jpg', siteOrigin).href;
    const robots = product || catalogue || locked || missing ? 'noindex, follow' : 'index, follow';
    document.title = missing ? 'Product unavailable | Chaman Knit Ware' : metadata.title;

    function update(selector, tagName, attributes) {
      let tag = document.head.querySelector(selector);
      if (!tag) {
        tag = document.createElement(tagName);
        document.head.append(tag);
      }
      Object.entries(attributes).forEach(([name, value]) => tag.setAttribute(name, value));
    }

    update('link[rel="canonical"]', 'link', { rel: 'canonical', href: canonical });
    for (const [name, value] of Object.entries({ description: metadata.description, robots, 'twitter:card': 'summary_large_image' })) {
      update(`meta[name="${name}"]`, 'meta', { name, content: value });
    }
    for (const [key, value] of Object.entries({ title: metadata.title, description: metadata.description, image, url: canonical, type: metadata.type || 'website' })) {
      update(`meta[property="og:${key}"]`, 'meta', { property: 'og:' + key, content: value });
    }
    const schema = product?.url ? productSchema(product) : !missing && !locked && !catalogue && (!page || page.contact) ? businessSchema() : null;
    const existingSchema = document.head.querySelector('script[data-storefront-schema]');
    if (schema) {
      const tag = existingSchema || document.createElement('script');
      tag.type = 'application/ld+json';
      tag.dataset.storefrontSchema = '';
      tag.textContent = JSON.stringify(schema);
      if (!existingSchema) document.head.append(tag);
    } else {
      existingSchema?.remove();
    }
  }, [catalogue, locked, missing, page, pending, product]);
}
