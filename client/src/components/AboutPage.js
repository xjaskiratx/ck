import { createElement as h } from 'react';
import { aboutContent, business, collectionUrl, wholesalePages } from '../data/seoPages.js';
import { useLanguage } from '../i18n/LanguageProvider.js';
import { WholesaleLinks } from './WholesalePage.js';

export default function AboutPage({ page = wholesalePages['/about-chaman-knit'] }) {
  const { t } = useLanguage();

  return h('main', { className: 'wholesale-page about-page' },
    h('nav', { className: 'about-breadcrumbs', 'aria-label': t('Breadcrumb') },
      h('a', { href: '/' }, t('Home')),
      h('span', { 'aria-hidden': 'true' }, '/'),
      h('span', null, t('About Chaman Knit')),
    ),

    h('h1', null, t(page.heading)),
    h('p', { className: 'wholesale-lede' }, t(aboutContent.tagline)),

    h('div', { className: 'wholesale-actions' },
      h('a', { className: 'btn btn-primary', href: '/#catalogue' }, t('Browse Collections on Home')),
      h('a', { className: 'btn', href: collectionUrl(page) }, t('Browse catalogue')),
      h('a', { className: 'btn', href: '/#location' }, t('Visit Ludhiana Showroom')),
      h('a', { className: 'btn', href: `tel:${business.phone}` }, `${t('Call')} ${business.displayPhone}`),
    ),

    h('dl', { className: 'about-stats-grid' },
      aboutContent.stats.map(([num, label]) => h('div', { key: num, className: 'about-stat-card' },
        h('dt', null, num),
        h('dd', null, t(label)),
      )),
    ),

    h('section', { id: 'about-story' },
      h('h2', null, t('About Chaman Knit Wear')),
      aboutContent.storyParagraphs.map((para, idx) => h('p', { key: idx, className: 'about-para' }, para)),
    ),

    h('section', { id: 'company-history' },
      h('h2', null, t('Company History & Milestones')),
      aboutContent.historyParagraphs.map((para, idx) => h('p', { key: idx, className: 'about-para' }, para)),
      h('div', { className: 'about-table-wrap' },
        h('table', { className: 'about-table', 'aria-label': t('Company Milestones') },
          h('thead', null,
            h('tr', null,
              h('th', { scope: 'col' }, t('Year')),
              h('th', { scope: 'col' }, t('Milestone')),
            ),
          ),
          h('tbody', null,
            aboutContent.milestones.map(([year, detail]) => h('tr', { key: year },
              h('th', { scope: 'row' }, year),
              h('td', null, detail),
            )),
          ),
        ),
      ),
    ),

    h('section', { id: 'manufacturing-wholesale' },
      h('h2', null, t('Manufacturing & Wholesale Advantage')),
      h('p', { className: 'about-para' }, aboutContent.manufacturingText),
      h('ul', { className: 'about-reasons-list' },
        aboutContent.whyChoose.map(([title, body]) => h('li', { key: title },
          h('strong', null, title, ': '),
          body,
        )),
      ),
    ),

    h('section', { id: 'at-a-glance' },
      h('h2', null, t('Chaman Knit at a Glance')),
      h('div', { className: 'about-table-wrap' },
        h('table', { className: 'about-table', 'aria-label': t('Chaman Knit at a Glance') },
          h('tbody', null,
            aboutContent.atAGlance.map(([label, value]) => h('tr', { key: label },
              h('th', { scope: 'row' }, label),
              h('td', null, value),
            )),
          ),
        ),
      ),
    ),

    h('section', { id: 'home-sections-directory' },
      h('h2', null, t('Explore Home Sections')),
      h('div', { className: 'about-jump-grid' },
        aboutContent.homeSections.map(([href, title, desc]) =>
          h('a', { key: href, href, className: 'about-jump-card' },
            h('strong', null, t(title)),
            h('span', null, t(desc)),
          ),
        ),
      ),
    ),

    h('section', { className: 'wholesale-related' },
      h('h2', null, t('Wholesale guides')),
      h(WholesaleLinks),
    ),
  );
}
