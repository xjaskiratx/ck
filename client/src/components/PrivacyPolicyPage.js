import { createElement as h } from 'react';
import { business, wholesalePages } from '../data/seoPages.js';
import { useLanguage } from '../i18n/LanguageProvider.js';
import { trackEvent } from '../utils/visitAnalytics.js';
import { WholesaleLinks } from './WholesalePage.js';

const SECTIONS = [
  {
    id: 'information-we-collect',
    heading: '1. Information we collect',
    items: [
      ['Details you give us', 'name, mobile number, city, shop name, first-order budget, product categories you deal in, whether you visit Ludhiana, and anything you write in an enquiry, order or WhatsApp message.'],
      ['Account details', 'if you create an account: your name, mobile number, address and order history.'],
      ['Usage information', 'pages and products viewed, the link or ad that brought you here (for example UTM campaign tags), device and browser type, and a hashed (scrambled) form of your IP address.'],
    ],
  },
  {
    id: 'how-we-use-it',
    heading: '2. How we use it',
    bullets: [
      'To show you wholesale prices and the catalog.',
      'To call you or message you on WhatsApp about products, prices, orders and offers you asked about.',
      'To process, pack, invoice (GST) and dispatch your orders.',
      'To understand which products and advertisements work, and to improve the website.',
      'To meet legal, tax and accounting requirements.',
    ],
  },
  {
    id: 'cookies-and-analytics',
    heading: '3. Cookies and analytics',
    body: 'We use cookies so you don’t have to fill the form again on every visit, to keep your cart, and to remember which campaign brought you to us. We also use Google Tag Manager / Google Analytics and may use Google Ads and Meta (Facebook) Pixel to measure visits, form submissions and Call / WhatsApp clicks. These services may set their own cookies under their own privacy policies. We do not send your name or mobile number to these analytics tools. You can block or delete cookies in your browser settings; parts of the site may then not work.',
  },
  {
    id: 'who-we-share-it-with',
    heading: '4. Who we share it with',
    intro: 'We do not sell or rent your personal information. We share it only with:',
    bullets: [
      'our own sales staff, and the brand / vendor whose products you enquire about or order;',
      'transporters and courier companies, to deliver your order;',
      'service providers who run the website for us (hosting, SMS / OTP, WhatsApp, analytics);',
      'government or legal authorities, when the law requires it.',
    ],
  },
  {
    id: 'how-long-we-keep-it',
    heading: '5. How long we keep it',
    body: 'We keep your details while you are our customer or prospective customer, and as long as tax and accounting laws require for invoices and orders. You can ask us to delete your details at any time (see section 7); records we must keep by law will be retained.',
  },
  {
    id: 'security',
    heading: '6. Security',
    body: 'We use HTTPS encryption, password / OTP-protected staff access and limited internal access to protect your data. No website is 100% secure, but we take reasonable care as required under the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023.',
  },
  {
    id: 'your-rights',
    heading: '7. Your rights',
    body: 'You can ask us to show, correct or delete the personal details we hold about you, or to stop marketing calls and messages. Just call or WhatsApp us, or email us, using the details below. We will respond within a reasonable time.',
  },
  {
    id: 'grievance-contact',
    heading: '8. Grievance / contact',
    contactCard: true,
  },
  {
    id: 'changes',
    heading: '9. Changes',
    body: 'We may update this policy from time to time. The latest version is always on this page, with the date it was last updated.',
  },
];

export default function PrivacyPolicyPage({ page = wholesalePages['/privacy-policy'] }) {
  const { t } = useLanguage();

  return h('main', { className: 'wholesale-page privacy-page', id: 'privacy-policy-page' },
    h('nav', { className: 'about-breadcrumbs', 'aria-label': t('Breadcrumb') },
      h('a', { href: '/' }, t('Home')),
      h('span', { 'aria-hidden': 'true' }, '/'),
      h('span', null, t('Privacy Policy')),
    ),

    h('h1', null, t(page?.heading || 'Privacy Policy')),
    h('p', { className: 'privacy-updated' }, t('Last updated: 1 October 2026')),
    h('p', { className: 'wholesale-lede' },
      'This website is run by ',
      h('strong', null, business.name),
      ', a Partnership Firm (GSTIN 03AAOFC1105C1ZA), 316, Daresi Road, Street Number 4, near Police Station Div, Ludhiana, Punjab 141008, India ("we", "us"). This policy explains what information we collect when you use our wholesale catalog, and how we use it. By using the website you agree to this policy.',
    ),

    ...SECTIONS.map((sec) => h('section', { key: sec.id, id: sec.id },
      h('h2', null, sec.heading),
      sec.intro && h('p', null, sec.intro),
      sec.body && h('p', null, sec.body),
      sec.items && h('ul', { className: 'about-reasons-list' },
        sec.items.map(([label, desc]) => h('li', { key: label },
          h('strong', null, label),
          ' — ',
          desc,
        )),
      ),
      sec.bullets && h('ul', { className: 'about-reasons-list' },
        sec.bullets.map((line) => h('li', { key: line }, line)),
      ),
      sec.contactCard && h('div', { className: 'privacy-contact-card' },
        h('p', null, h('strong', null, business.name), ' (Partnership Firm)'),
        h('p', null, 'GSTIN: 03AAOFC1105C1ZA'),
        h('p', null, '316, Daresi Road, Street Number 4, near Police Station Div, Ludhiana, Punjab 141008, India'),
        h('p', null,
          'Phone / WhatsApp: ',
          h('a', { href: `tel:${business.phone}`, className: 'privacy-inline-link' }, business.displayPhone),
        ),
      ),
    )),

    h('div', { className: 'wholesale-actions' },
      h('a', { className: 'btn btn-primary', href: '/catalogue' }, t('Browse catalogue')),
      h('a', { className: 'btn', href: business.whatsapp, onClick: () => trackEvent('whatsapp_click') }, t('Request catalogue on WhatsApp')),
      h('a', { className: 'btn', href: '/contact' }, t('Contact the wholesale team')),
      h('a', { className: 'btn', href: '/' }, t('Home')),
    ),

    h('section', { className: 'wholesale-related' },
      h('h2', null, t('Wholesale guides')),
      h(WholesaleLinks),
    ),
  );
}
