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
      ['Details you give us', 'your name and mobile number when you sign in; your business type, the product categories you deal in and your budget range if you share your buying preferences; your name, company or shop name, email and notes when you send an enquiry; and anything you write when you book a call or visit, or message us on WhatsApp.'],
      ['Your account', 'your name and mobile number, the items in your wishlist and enquiry bag, and your past enquiries.'],
      ['Chat questions', 'what you type into the chat assistant. Questions it cannot answer from our own information may be sent to Google’s Gemini AI service to write a reply. Questions it could not answer are kept for up to 6 months, without your name and with phone numbers masked, so we can improve the answers.'],
      ['Usage information', 'pages viewed; actions such as searches, filters, wishlist and bag adds and WhatsApp clicks; and the link or ad that brought you here (for example UTM campaign tags). This visit record uses a random ID, not your name, mobile number or IP address, and is deleted after 3 months.'],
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
    body: 'We use a cookie to keep you signed in, and your browser’s storage to remember your language, your wishlist and enquiry bag, your chat, and which campaign brought you to us. We also use Google Tag Manager, which runs our Google advertising and measurement tags (such as Google Ads), and the Meta (Facebook) Pixel, to measure visits, sign-ins and enquiries that come from our ads. These services may set their own cookies and collect device and browser information under their own privacy policies. We do not send your name, mobile number or email to these advertising tools. You can block or delete cookies in your browser settings; signing in and the enquiry bag may then not work.',
  },
  {
    id: 'who-we-share-it-with',
    heading: '4. Who we share it with',
    intro: 'We do not sell or rent your personal information. We share it only with:',
    bullets: [
      'our own sales staff, and the brand / vendor whose products you enquire about or order;',
      'transporters and courier companies, to deliver your order;',
      'service providers who run the website for us (hosting, WhatsApp sign-in codes, the AI chat assistant, advertising and analytics);',
      'government or legal authorities, when the law requires it.',
    ],
  },
  {
    id: 'how-long-we-keep-it',
    heading: '5. How long we keep it',
    body: 'We keep your details while you are our customer or prospective customer, and as long as tax and accounting laws require for invoices and orders. Website visit records are deleted after 3 months, and unanswered chat questions after 6 months. You can ask us to delete your details at any time (see section 7); records we must keep by law will be retained.',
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
    h('p', { className: 'privacy-updated' }, t('Last updated: 18 December 2026')),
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
        h('p', null,
          'Email: ',
          h('a', { href: `mailto:${business.email}`, className: 'privacy-inline-link' }, business.email),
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
