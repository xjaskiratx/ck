import { createElement as h } from 'react';
import { business, collectionUrl, wholesalePages } from '../data/seoPages.js';
import { useLanguage } from '../i18n/LanguageProvider.js';
import { trackEvent } from '../utils/visitAnalytics.js';

export function WholesaleLinks() {
  const { t } = useLanguage();
  return h('ul', { className: 'footer-links-list' },
    Object.entries(wholesalePages).map(([path, page]) =>
      h('li', { key: path }, h('a', { href: path }, t(page.link)))),
  );
}

export default function WholesalePage({ page }) {
  const { t } = useLanguage();
  return h('main', { className: 'wholesale-page' },
    h('h1', null, t(page.heading)),
    h('p', { className: 'wholesale-lede' }, t(page.description)),
    ...page.sections.map(([heading, description]) => h('section', { key: heading },
      h('h2', null, t(heading)),
      h('p', null, t(description)),
    )),
    h('div', { className: 'wholesale-actions' },
      h('a', { className: 'btn btn-primary', href: collectionUrl(page) }, t('Browse catalogue')),
      h('a', { className: 'btn', href: business.whatsapp, onClick: () => trackEvent('whatsapp_click') }, t('Request catalogue on WhatsApp')),
      page.contact && h('a', { className: 'btn', href: `tel:${business.phone}` }, `${t('Call')} ${business.displayPhone}`),
      page.contact
        ? h('a', { className: 'btn', href: business.directions }, t('Get directions'))
        : h('a', { className: 'btn', href: '/contact' }, t('Contact the wholesale team')),
      h('a', { className: 'btn', href: '/' }, t('Home')),
    ),
    h('section', { className: 'wholesale-related' },
      h('h2', null, t('Wholesale guides')),
      h(WholesaleLinks),
    ),
  );
}
