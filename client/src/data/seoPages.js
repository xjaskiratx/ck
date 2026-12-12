export const siteOrigin = new URL(import.meta.env?.VITE_SITE_URL || 'https://ck-final-demo.vercel.app').origin;
export const business = {
  name: 'Chaman Knit',
  phone: '+919877995203',
  displayPhone: '+91 98779 95203',
  street: 'Near Daresi Ground, Police Station Division No. 4, Purana Bazar',
  city: 'Ludhiana',
  region: 'Punjab',
  whatsapp: 'https://wa.me/919877995203?text=Please%20send%20the%20Chaman%20Knit%20wholesale%20catalogue.',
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

export const wholesalePages = {
  '/mens-knitwear-wholesale-ludhiana': {
    link: 'Men’s Knitwear',
    title: 'Men’s Knitwear Wholesale Ludhiana – Chaman Knit',
    heading: 'Men’s Knitwear Wholesale in Ludhiana',
    description: 'Men’s sweaters, hoodies, jackets, thermals, track suits and t-shirts at wholesale rates from a direct men’s knitwear manufacturer in Ludhiana.',
    keywords: "men's knitwear wholesale ludhiana, men's sweater wholesale ludhiana, men's hoodie wholesale, men's sweatshirt wholesale, men's jacket wholesale ludhiana, men's cardigan wholesale, men's thermal wholesale, men's track suit wholesale ludhiana, men's lower wholesale, men's t-shirt wholesale ludhiana, men's polo t-shirt manufacturer, men's vest wholesale ludhiana, men's hosiery wholesale, men's knitwear manufacturer ludhiana, men's garments bulk supplier",
    sections: [
      ['Winter layers', 'Choose men’s sweaters, cardigans, hoodies, sweatshirts and jackets for your winter clothing range. Ask about the available colours, size runs and bulk quantities.'],
      ['Thermals and hosiery', 'Order men’s thermal sets, vests and hosiery basics alongside seasonal stock.'],
      ['Casualwear and tracksuits', 'Ask our Ludhiana wholesale team about men’s T-shirts, polo shirts, tracksuits and lowers for casual and activewear ranges.'],
    ],
    category: 'men',
  },
  '/womens-knitwear-wholesale-ludhiana': {
    link: 'Women’s Knitwear',
    title: 'Women’s Knitwear Wholesale Ludhiana – Chaman Knit',
    heading: 'Women’s Knitwear Wholesale in Ludhiana',
    description: 'Ladies sweaters, cardigans, shrugs, hoodies, leggings and tops in bulk. Women’s knitwear wholesale from Chaman Knit, Ludhiana.',
    keywords: "women's knitwear wholesale ludhiana, ladies sweater wholesale ludhiana, ladies cardigan wholesale, ladies pullover wholesale, ladies shrug wholesale, ladies jacket wholesale ludhiana, ladies woolen wear wholesale, ladies hoodie wholesale, ladies sweatshirt wholesale, ladies top wholesale ludhiana, women's t-shirt wholesale, ladies thermal wholesale, ladies legging wholesale ludhiana, women's knitwear manufacturer ludhiana, ladies garments bulk supplier",
    sections: [
      ['Sweaters and woollen wear', 'Browse ladies’ sweaters, cardigans, pullovers, shrugs and winter jackets for your shop’s cold-weather range.'],
      ['Casualwear and basics', 'Request wholesale rates for women’s hoodies, sweatshirts, tops and T-shirts, plus thermal sets and leggings in available sizes and colours.'],
    ],
    category: 'women',
  },
  '/kids-knitwear-wholesale-ludhiana': {
    link: 'Kids’ Knitwear',
    title: 'Kids Knitwear Wholesale Ludhiana – Chaman Knit',
    heading: 'Kids’ Knitwear Wholesale in Ludhiana',
    description: 'Kids and baby sweaters, hoodies, jackets and thermals in bulk from a kids winter wear manufacturer in Ludhiana.',
    keywords: 'kids knitwear wholesale ludhiana, kids sweater wholesale ludhiana, kids hoodie wholesale, kids sweatshirt wholesale, kids jacket wholesale ludhiana, kids thermal wholesale, kids track suit wholesale, kids t-shirt wholesale ludhiana, baby woolen wear wholesale, baby sweater wholesale ludhiana, boys sweater wholesale, girls sweater wholesale, kids winter wear manufacturer ludhiana, children garments wholesale, kids cardigan wholesale',
    sections: [
      ['Baby woollens and children’s sweaters', 'Browse baby sweaters and warm woollen sets, boys’ and girls’ sweaters, and kids’ cardigans. Ask for current newborn and children’s size ranges.'],
      ['Casualwear and warm layers', 'Source kids’ hoodies, sweatshirts, jackets, thermals, tracksuits and T-shirts. Our wholesale team can confirm size packs and stock for your order.'],
    ],
    category: 'kids',
  },
  '/winter-wear-wholesale-ludhiana': {
    link: 'Winter Wear',
    title: 'Winter Wear Wholesale Ludhiana – Chaman Knit',
    heading: 'Winter Wear Wholesale in Ludhiana',
    description: 'Woolen clothes, sweaters and thermal wear wholesale for shopkeepers. New winter collection every season from Ludhiana.',
    keywords: 'winter wear wholesale ludhiana, winter clothes wholesale ludhiana, woolen clothes wholesale ludhiana, woolen garments wholesale, winter wear manufacturer ludhiana, sweater wholesale ludhiana, sweater manufacturer ludhiana, hoodie manufacturer ludhiana, jacket manufacturer ludhiana, thermal wear wholesale ludhiana, winter collection wholesale, winter wear bulk supplier, winter wear for retailers, winter wear wholesale market ludhiana, woolen wear wholesale punjab',
    sections: [
      ['Seasonal stock for retailers', 'Build a winter collection with wholesale sweaters and cardigans, hoodies, jackets and thermal wear. Ask about fits, fabric and stock before placing a bulk order.'],
      ['Visit Ludhiana or order remotely', 'Visit our showroom near Daresi Ground in the Purana Bazar wholesale garment district, or request the winter catalogue on WhatsApp. We supply woollen wear to retailers in Punjab and across India.'],
    ],
    catalogueQuery: 'weather=Winter',
  },
  '/about-chaman-knit': {
    link: 'About Chaman Knit',
    title: 'About Chaman Knit – Hosiery Manufacturer Ludhiana',
    heading: 'Building Trust. Growing Businesses Since 1985.',
    description: 'Know Chaman Knit, a Ludhiana hosiery and knitwear maker supplying dealers in 26 states since 1985.',
    keywords: 'about chaman knit, chaman knit, chaman knit manufacturer, chaman knit hosiery, chaman knit knitwear, chaman knit dealer, chaman knit distributor, readymade garments wholesale ludhiana, garment manufacturers in ludhiana, clothing wholesaler ludhiana, knitwear wholesale ludhiana, knitwear wholesale punjab, knitwear wholesale haryana, knitwear wholesale delhi, knitwear wholesale himachal, knitwear wholesale jammu',
    sections: [
      ['From Ludhiana since 1985', 'Chaman Knit began as a Ludhiana hosiery wholesaler. Today we manufacture our own knitwear and source readymade garments across more than 500 brands for shops and showrooms.'],
      ['Supplying retailers and distributors', 'We have worked with more than 12,700 wholesale customers across 26 states. Our network includes buyers in Punjab, Haryana, Delhi, Himachal Pradesh and Jammu.'],
    ],
  },
  '/wholesale-knitwear-ludhiana': {
    link: 'Wholesale Ordering',
    title: 'Bulk Garment Orders | Chaman Knit Ludhiana',
    heading: 'Order Wholesale Knitwear and Garments',
    description: 'Request the Chaman Knit wholesale catalogue and bulk garment prices. Minimum wholesale order value is ₹75,000.',
    keywords: 'garments wholesale ludhiana, garments distributor ludhiana, wholesale garments supplier, bulk garments supplier, minimum order garments wholesale, wholesale clothing for retailers, wholesale clothes near me, bulk order garments, wholesale catalogue whatsapp',
    sections: [
      ['Request stock and pricing', 'Call or WhatsApp our Ludhiana team for the current wholesale catalogue. Share your styles, sizes and quantities so we can confirm stock, wholesale rates and your dispatch date.'],
      ['Minimum order and dispatch', 'Our minimum wholesale order value is ₹75,000. Confirm dispatch timing with the team when you order, including whether stock can be sent the same day after payment.'],
      ['Dealer and distributor enquiries', 'We supply readymade garments and knitwear in bulk for retailers, wholesalers, dealers and distributors. Contact us to discuss supply and terms for your area. GSTIN 03AAOFC1105C1ZA.'],
    ],
  },
  '/contact': {
    link: 'Contact & Showroom',
    title: 'Chaman Knit Contact Number & WhatsApp – Ludhiana',
    heading: 'Contact Chaman Knit in Ludhiana',
    description: 'Call or WhatsApp Chaman Knit for the wholesale catalogue, rates and dealer enquiries. Visit our Ludhiana showroom.',
    keywords: 'chaman knit contact number, chaman knit whatsapp, chaman knit ludhiana, wholesale clothes near me, chamanknit.in',
    sections: [
      ['Showroom address', 'Near Daresi Ground, Police Station Division No. 4, Purana Bazar, Ludhiana, Punjab.'],
      ['Visiting hours', 'Monday to Saturday, 9 AM to 8 PM. Sunday, 7 AM to 2 PM.'],
    ],
    contact: true,
  },
};

// Answers in [square brackets] are placeholders until Chaman Knit supplies the real text.
export const wholesaleFaqs = [
  ['What does Chaman Knit do?', 'We are a wholesale supplier of winter wear in Ludhiana. We stock 500+ brands for men, women and kids under one roof, and we supply retailers in 26 states. We also manufacture some items ourselves.'],
  ['How do I get the latest wholesale catalogue and prices?', 'Message +91 98779 95203 on WhatsApp. Our team can send the current catalogue and confirm prices, stock and dispatch dates.'],
  ['What is the minimum wholesale order?', 'The minimum order value is ₹75,000.'],
  ['Can you supply my shop outside Punjab?', 'Yes. We supply shops in 26 states and 664 cities across India.'],
  ['Can I order online without visiting Ludhiana?', 'Yes. You can order on this website, on WhatsApp or on a video call with our team.'],
  ['Can I mix different brands to reach the ₹75,000 minimum?', '[ANSWER]'],
  ['How long does delivery take to my city, and what payment options do you accept?', 'We dispatch your goods the same day your payment is confirmed. Delivery takes 1–5 business days after dispatch, depending on your city’s pin code. You can pay by UPI, NEFT/RTGS, or debit or credit card. Cash on delivery and credit are not available.'],
  ['What if pieces arrive damaged or sizes are wrong?', 'We accept returns only for manufacturing defects.'],
];

// Placeholder answers stay out of search-engine FAQ markup and llms.txt.
export const answeredFaqs = wholesaleFaqs.filter(([, answer]) => !answer.startsWith('['));

export function collectionUrl(page) {
  const query = page.category ? 'category=' + page.category : page.catalogueQuery;
  return query ? '/catalogue?' + query : '/catalogue';
}

export function productMetadata(product) {
  const name = String(product.title || product.categoryName || product.artNo).trim();
  const brand = product.brand?.trim();
  const category = { men: 'men’s', women: 'women’s', kids: 'kids’' }[product.category];
  const label = brand && !name.toLowerCase().startsWith(brand.toLowerCase()) ? brand + ' ' + name : name;
  const details = [`Browse ${label}, a ${category ? category + ' ' : ''}wholesale style from Chaman Knit, Ludhiana.`, product.artNo && 'Style ' + product.artNo + '.'].filter(Boolean).join(' ');
  return {
    title: label + ' | Chaman Knit',
    description: details.length > 160 ? details.slice(0, 157).trimEnd() + '…' : details,
    image: product.img || product.images?.[0],
    name: label,
    type: 'product',
  };
}

export function productSchema(product, origin = siteOrigin) {
  const page = productMetadata(product);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: page.name,
    description: product.desc || product.description || page.description,
    url: new URL(product.url, origin).href,
    sku: product.artNo || product.id,
    ...(page.image && { image: new URL(page.image, origin).href }),
    ...(product.brand && { brand: { '@type': 'Brand', name: product.brand } }),
  };
}

export function businessSchema(origin = siteOrigin) {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': origin + '/#business',
    name: business.name,
    url: origin + '/',
    logo: origin + '/logo-mark.webp',
    image: origin + '/og-image.jpg',
    telephone: business.phone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.street,
      addressLocality: business.city,
      addressRegion: business.region,
      addressCountry: 'IN',
    },
    openingHours: ['Mo-Sa 09:00-20:00', 'Su 07:00-14:00'],
    areaServed: 'India',
  };
}

export function websiteSchema(origin = siteOrigin) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: business.name,
    url: origin + '/',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${origin}/catalogue?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function faqSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: answeredFaqs.map(([question, answer]) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
}

export const aboutContent = {
  tagline: 'Chaman Knit – Your Trusted Wholesale Partner Since 1985.',
  stats: [
    ['1985', 'Established in Ludhiana'],
    ['500+', 'Trending Partner Brands'],
    ['12,700+', 'Wholesale Customers'],
    ['26 States', 'Pan-India Supply Network'],
  ],
  storyParagraphs: [
    'Chaman Knit is a trusted readymade garments manufacturer and wholesale supplier based in Ludhiana, Punjab, India, and a leading name in readymade garments wholesale ludhiana. Established in 1985, we have served the garment industry for over 40 years as one of the established garment manufacturers in Ludhiana, with a strong commitment to quality, variety and long-term business relationships.',
    'We specialise in men’s, women’s and kids’ wear. Our men’s knitwear wholesale ludhiana, women’s knitwear wholesale ludhiana and kids knitwear wholesale ludhiana ranges offer fashionable, market-relevant garments to wholesalers, retailers and showroom owners across India. As a clothing wholesaler ludhiana buyers rely on, we welcome every chaman knit dealer and chaman knit distributor who wants to grow with us.',
    'With a diverse collection of 500+ trending brands, Chaman Knit brings together quality, variety and a competitive chaman knit wholesale price. This helps every shop owner looking for wholesale clothing for retailers meet changing customer needs and build a profitable business.',
    'Over the years, 12,700+ customers have joined hands with Chaman Knit, making us a trusted chaman knit wholesale partner for retailers and wholesalers. Our network extends across 26 states of India, from knitwear wholesale punjab buyers to partners nationwide.',
    'Our focus is not just on supplying garments. As a wholesale garments supplier and a complete chaman knit hosiery and chaman knit knitwear house, we understand our partners’ needs and help them grow with the right products, variety and dependable service.',
    'Today, Chaman Knit continues to strengthen its position as a reliable knitwear wholesale ludhiana partner for businesses looking for quality garments, diverse collections and long-term growth.',
  ],
  historyParagraphs: [
    'Chaman Knit was established in 1985 in Ludhiana, Punjab. What began as a hosiery wholesale ludhiana business has grown over 40 years into a trusted chaman knit manufacturer and wholesale house with 500+ trending brands.',
    'Over four decades, we moved from local supply to serving 12,700+ customers in 26 states of India. Along with knitwear wholesale punjab, we supply regular orders for knitwear wholesale haryana, knitwear wholesale delhi, knitwear wholesale himachal and knitwear wholesale jammu, and to partners across the country.',
  ],
  milestones: [
    ['1985', 'Chaman Knit established in Ludhiana'],
    ['Today', '40+ years, 500+ brands, 12,700+ customers in 26 states'],
  ],
  manufacturingText: 'Along with wholesale supply of 500+ trending brands, Chaman Knit is also a knitwear manufacturer ludhiana with its own range of garments. Being both a manufacturer and a wholesaler lets us offer the right mix of quality, variety and competitive rates to our business partners.',
  whyChoose: [
    ['Manufacturer + wholesaler', 'A true wholesale garments supplier that also makes its own range, so you get variety and competitive rates.'],
    ['One stop for all', 'Men’s, women’s and kids’ readymade garments wholesale ludhiana under one roof.'],
    ['Bulk ready', 'A bulk garments supplier that can handle large seasonal orders on time.'],
    ['Easy start', 'Minimum order value of ₹75,000, clear and simple, for minimum order garments wholesale buyers.'],
    ['Fast catalogue', 'Latest wholesale clothing catalogue sent in minutes through our wholesale catalogue whatsapp service.'],
  ],
  atAGlance: [
    ['Established', '1985, Ludhiana – 40+ years as a chaman knit manufacturer'],
    ['Business type', 'Readymade garments manufacturer and chaman knit wholesale supplier'],
    ['Brands', '500+ trending brands – full chaman knit knitwear and garments line'],
    ['Customers', '12,700+ – wholesale clothing for retailers and wholesalers'],
    ['Network', '26 states of India, incl. knitwear wholesale punjab, Haryana, Delhi, Himachal and Jammu'],
    ['Categories', 'Men, women, kids and baby – garments wholesale ludhiana under one roof'],
    ['Ordering', 'Wholesale catalogue whatsapp + phone (+91 98779 95203); ₹75,000 minimum order value for minimum order garments wholesale'],
    ['Dispatch', 'Same-day dispatch after payment, by transport to your city'],
    ['GSTIN', '03AAOFC1105C1ZA'],
    ['Website', 'chamanknit.in'],
  ],
  homeSections: [
    ['/#introduction', 'Factory Introduction', 'Watch our Ludhiana knitting bay and yarn dyeing tour'],
    ['/#brands', '500+ Partner Brands', 'Explore leading labels across men’s, women’s and kids’ lines'],
    ['/#deals', 'Hot Deals & Trending', 'View featured seasonal offers and trending wholesale styles'],
    ['/#cat-men', 'Men’s Showcase', 'Jump directly to men’s sweaters, hoodies, jackets and thermals'],
    ['/#cat-women', 'Women’s Showcase', 'Jump directly to ladies cardigans, pullovers, shrugs and sets'],
    ['/#cat-kids', 'Kids’ Showcase', 'Jump directly to baby sets, kids sweaters, hoodies and jackets'],
    ['/#gallery', 'Showroom & Facility', 'Browse photos of our Ludhiana showroom and wholesale warehouse'],
    ['/#testimonials', 'Buyer Testimonials', 'Hear from shopkeepers and dealers across India'],
    ['/#location', 'Location & Hours', 'Visit our Purana Bazar showroom near Daresi Ground, Ludhiana'],
    ['/#faqs', 'Wholesale FAQs', 'Read answers on bulk orders, dispatch and dealership'],
  ],
};

export function aboutPageSchema(origin = siteOrigin) {
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About Chaman Knit',
    description: wholesalePages['/about-chaman-knit'].description,
    url: origin + '/about-chaman-knit',
    mainEntity: { '@id': origin + '/#business' },
  };
}

export function breadcrumbSchema(path, page, origin = siteOrigin) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: origin + '/' },
      { '@type': 'ListItem', position: 2, name: page.link || page.heading || page.title, item: new URL(path, origin).href },
    ],
  };
}
